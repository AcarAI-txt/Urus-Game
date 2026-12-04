import { Fragment, memo, useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, Castle, Coins, Crown, Flame, Mountain, Scroll, Shield, Skull, Snowflake, Star, Swords, Users, X } from "lucide-react";
import { DOCTRINE_COLORS, getAiProfile } from "../aiEngine";
import { getSeatAvatar } from "../avatarsData";
import { boardData, cityIds, HOLY_WIN_GOAL, MAX_HAND, type CityState, type Player } from "../boardData";
import { ALL_CARDS, cardById } from "../cardsData";
import type { LogEntry } from "../gameTypes";
import { CardBack, FaceUpCard } from "./CardVisual";
import { WarriorPawn } from "./WarriorPawn";

const PORTRAITS: Record<number, string> = {
  0: "/portraits/boruhan.jpg",
  1: "/portraits/tomris.jpg",
  2: "/portraits/alpertunga.jpg",
  3: "/portraits/bilgekagan.jpg",
};

const NAME_TO_ID = new Map(ALL_CARDS.map((c) => [c.name, c.id]));
const SORTED_CARD_NAMES = [...ALL_CARDS]
  .map((c) => c.name)
  .sort((a, b) => b.length - a.length)
  .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
const CARD_NAME_REGEX = new RegExp(`(${SORTED_CARD_NAMES.join("|")})`, "g");

type SidebarTab = "hanlar" | "vakayiname" | "kutsal";

function renderLogWithCardLinks(text: string, onPreviewCard: (cardId: string) => void) {
  const parts = text.split(CARD_NAME_REGEX);
  return parts.map((part, idx) => {
    const cid = NAME_TO_ID.get(part);
    if (!cid) return <Fragment key={idx}>{part}</Fragment>;
    const card = cardById(cid);
    return (
      <button
        key={`${cid}-${idx}`}
        type="button"
        onClick={() => onPreviewCard(cid)}
        title={card ? `${card.name}: ${card.text}` : part}
        className="inline cursor-pointer font-bold text-[#6f1a07] underline decoration-dotted underline-offset-2 hover:text-[#a8240b]"
      >
        {part}
      </button>
    );
  });
}

export function PlayerAvatar({
  player,
  size = "md",
  className = "",
}: {
  player: Pick<Player, "id" | "name" | "color" | "avatarId">;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);
  const av = player.avatarId ? getSeatAvatar(player.id, player.avatarId) : null;
  const imgSrc = av?.img || PORTRAITS[player.id] || "/portraits/boruhan.jpg";
  const sz =
    size === "sm" ? "w-8 h-8 rounded" : size === "lg" ? "w-14 h-14 rounded-md" : "portrait-frame";

  return (
    <div
      className={`${sz} relative shrink-0 overflow-hidden border-2 bg-stone-900 ${className}`}
      style={{ borderColor: player.color }}
      title={player.name}
    >
      {!imgError ? (
        <img
          src={imgSrc}
          alt={player.name}
          decoding="async"
          loading="lazy"
          className="h-full w-full object-cover object-top"
          onError={() => setImgError(true)}
        />
      ) : (
        <span
          className="flex h-full w-full items-center justify-center font-display text-sm font-bold text-gold"
          style={{ textShadow: `0 0 8px ${player.color}` }}
        >
          {player.name.slice(0, 2).toUpperCase()}
        </span>
      )}
    </div>
  );
}

export function LeaderPortrait({ player }: { player: Player }) {
  return <PlayerAvatar player={player} size="md" />;
}

interface PlayerSidebarProps {
  players: Player[];
  aiPlayers: Record<number, boolean>;
  owners: Record<number, CityState>;
  holy: number[];
  turn: number;
  bankPool: number;
  deckSize: number;
  grave: string[];
  log: LogEntry[];
  handPlayable: boolean;
  canBuyCard: boolean;
  onBuyCard: () => void;
  onPayDebt: (debtIndex: number) => void;
  onOpenCatalog: () => void;
  onOpenGraveyard: () => void;
  onPreviewCard: (cardId: string) => void;
  onOpenLobby: () => void;
  isMultiplayer?: boolean;
  roomCode?: string | null;
  mySeat?: number;
  activeSeats?: Record<number, boolean>;
  hideAiBadges?: boolean;
  maskedAiSeats?: Record<number, boolean>;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const PlayerSidebar = memo(function PlayerSidebar({
  players,
  aiPlayers,
  owners,
  holy,
  turn,
  bankPool,
  deckSize,
  grave,
  log,
  handPlayable,
  canBuyCard,
  onBuyCard,
  onPayDebt,
  onOpenCatalog,
  onOpenGraveyard,
  onPreviewCard,
  onOpenLobby,
  isMultiplayer = false,
  roomCode = null,
  mySeat = 3,
  activeSeats,
  hideAiBadges = false,
  maskedAiSeats,
  mobileOpen = false,
  onCloseMobile,
}: PlayerSidebarProps) {
  const [activeTab, setActiveTab] = useState<SidebarTab>("hanlar");
  const prevSoldiersRef = useRef<Record<number, number>>({});
  const [soldierDeltas, setSoldierDeltas] = useState<Record<number, { delta: number; tick: number }>>({});
  const [isDesktopViewport, setIsDesktopViewport] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.matchMedia("(min-width: 1024px)").matches : true,
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => setIsDesktopViewport(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const updates: Record<number, { delta: number; tick: number }> = {};
    const now = Date.now();
    for (const p of players) {
      const prev = prevSoldiersRef.current[p.id];
      if (prev !== undefined && prev !== p.soldiers) {
        updates[p.id] = { delta: p.soldiers - prev, tick: now + p.id };
      }
      prevSoldiersRef.current[p.id] = p.soldiers;
    }
    if (Object.keys(updates).length > 0) {
      setSoldierDeltas((cur) => ({ ...cur, ...updates }));
      const tid = window.setTimeout(() => {
        setSoldierDeltas((cur) => {
          const next = { ...cur };
          for (const k of Object.keys(updates)) {
            if (next[Number(k)]?.tick === updates[Number(k)].tick) delete next[Number(k)];
          }
          return next;
        });
      }, 1350);
      return () => window.clearTimeout(tid);
    }
  }, [players]);

  const shouldRenderSidebar = isDesktopViewport || mobileOpen;
  const visibleLogs = useMemo(() => {
    if (!shouldRenderSidebar || activeTab !== "vakayiname") return [];
    return log.slice(0, 50).map((l, i) => ({
      id: l.id,
      opacity: Math.max(0.62, 1 - i * 0.04),
      content: renderLogWithCardLinks(l.text, onPreviewCard),
    }));
  }, [shouldRenderSidebar, activeTab, log, onPreviewCard]);

  if (!shouldRenderSidebar) {
    return null;
  }

  const topGraveId = grave.length > 0 ? grave[grave.length - 1] : null;
  const topGraveCard = topGraveId ? cardById(topGraveId) : undefined;
  const isAiMode = Object.values(aiPlayers).some(Boolean);
  const myHolyCount = holy.filter((id) => owners[id]?.owner === mySeat).length;
  const activePlayerList = players.filter((p) => !activeSeats || activeSeats[p.id] !== false);

  const sidebarContent = (
    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
      {/* Sticky Üst Başlık — Yatay Taşma Yok */}
      <div className="sticky top-0 z-10 flex shrink-0 flex-col gap-2 border-b border-amber-500/25 pb-2">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-1.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <h2 className="flex shrink-0 items-center gap-1 font-display text-xs font-bold tracking-[0.12em] text-gold uppercase">
              <Skull className="h-3.5 w-3.5 shrink-0" /> Hanlar
            </h2>
            <span
              className="inline-flex shrink-0 items-center gap-1 rounded border border-amber-500/40 bg-black/60 px-1.5 py-0.5 text-[0.62rem] text-gold"
              title="Banka Hazinesi (Böl ve Yönet ve ödemeler için)"
            >
              <Coins className="h-3 w-3" /> {bankPool}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              className="btn-rune press-feedback px-1.5 py-1 text-[0.58rem]"
              onClick={() => {
                onCloseMobile?.();
                onOpenLobby();
              }}
              title={roomCode ? `Oda Kodu: ${roomCode}` : "Çok Oyunculu Oda / Yapay Zeka Modu"}
            >
              <Users className="h-3 w-3" />
              <span>{isMultiplayer ? "Oda" : isAiMode ? "Çoklu" : "Lobi"}</span>
            </button>
            <button
              type="button"
              className="btn-rune press-feedback px-1.5 py-1 text-[0.58rem]"
              onClick={() => {
                onCloseMobile?.();
                onOpenCatalog();
              }}
              title="Tüm Kart Kataloğunu İncele"
            >
              <BookOpen className="h-3 w-3" /> Katalog
            </button>
            {onCloseMobile && (
              <button
                type="button"
                onClick={onCloseMobile}
                className="press-feedback flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-rose-500/70 bg-rose-950/85 text-rose-100 hover:bg-rose-900 lg:hidden"
                aria-label="Paneli Kapat"
                title="Kapat"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* 3'lü Sekme Çubuğu: Hanlar | Vakayiname | Kutsal */}
        <div className="grid grid-cols-3 gap-1" role="tablist" aria-label="Oyun Bilgi Sekmeleri">
          {[
            { id: "hanlar" as const, label: `Hanlar (${activePlayerList.length})`, icon: Users },
            { id: "vakayiname" as const, label: `Kayıt (${log.length})`, icon: Scroll },
            { id: "kutsal" as const, label: `Kutsal ${myHolyCount}/${HOLY_WIN_GOAL}`, icon: Star },
          ].map((tabItem) => {
            const active = activeTab === tabItem.id;
            const IconComp = tabItem.icon;
            return (
              <button
                key={tabItem.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tabItem.id)}
                className={`press-feedback flex min-w-0 items-center justify-center gap-1 rounded-md border px-1 py-1.5 font-display text-[0.58rem] font-bold tracking-normal transition ${
                  active
                    ? "border-amber-400/80 bg-amber-950/75 text-amber-100 shadow-[0_0_12px_rgba(245,158,11,0.2)]"
                    : "border-stone-800 bg-stone-900/70 text-stone-400 hover:border-amber-500/40 hover:text-stone-200"
                }`}
              >
                <IconComp className={`h-3 w-3 shrink-0 ${active ? "text-amber-300" : "text-stone-500"}`} />
                <span className="truncate">{tabItem.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sekme 1: Hanlar & Deste / Kurgan */}
      {activeTab === "hanlar" && (
        <div className="view-enter flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overflow-x-hidden pr-0.5">
          {players.map((p, i) => {
            if (activeSeats && activeSeats[p.id] === false) return null;
            const cityCount = cityIds.filter((id) => owners[id].owner === p.id).length;
            const holyCount = holy.filter((id) => owners[id].owner === p.id).length;
            const isMe = p.id === mySeat;
            return (
              <div key={p.id} className={`player-card ${i === turn ? "player-active" : ""}`}>
                <div className="flex items-center gap-2.5">
                  <LeaderPortrait player={p} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <WarriorPawn seat={p.id} color={p.color} name={p.name} size="badge" isMe={isMe} />
                        <span className="truncate font-display text-sm font-bold text-parchment">{p.name}</span>
                        {!(hideAiBadges || maskedAiSeats?.[p.id]) && aiPlayers[p.id] ? (
                          (() => {
                            const prof = getAiProfile(p);
                            const docClr = DOCTRINE_COLORS[prof.doctrine];
                            return (
                              <span
                                className={`inline-flex shrink-0 items-center gap-1 rounded border px-1 py-0.5 text-[0.52rem] font-semibold ${docClr.colorClass}`}
                                title={prof.title}
                              >
                                <span className="h-1.5 w-1.5 rounded-full" style={{ background: docClr.dotColor }} />
                                YZ
                              </span>
                            );
                          })()
                        ) : !hideAiBadges && isMe && (isAiMode || isMultiplayer) ? (
                          <span className="shrink-0 rounded border border-emerald-400/50 bg-emerald-950/75 px-1 py-0.5 text-[0.52rem] font-semibold text-emerald-200">
                            SEN
                          </span>
                        ) : isMultiplayer || maskedAiSeats?.[p.id] ? (
                          <span className="shrink-0 rounded border border-amber-400/45 bg-amber-950/70 px-1 py-0.5 text-[0.52rem] font-semibold text-amber-200">
                            RAKİP
                          </span>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {p.fermanToken && (
                          <span
                            className="rounded border border-rose-500/50 bg-rose-950/60 px-1 py-0.5 text-[0.55rem] text-rose-300"
                            title="Ölüm Fermanı: İlk yenene +300 Banka ödülü"
                          >
                            Ferman
                          </span>
                        )}
                        {p.nextAkinBuff.count > 0 && (
                          <span
                            className="inline-flex items-center gap-0.5 rounded border border-orange-500/50 bg-orange-950/60 px-1 py-0.5 text-[0.55rem] text-orange-300"
                            title={`Erlik Han: Sonraki ${p.nextAkinBuff.count} akına +${p.nextAkinBuff.amount} zar`}
                          >
                            <Flame className="h-2.5 w-2.5" />+{p.nextAkinBuff.amount} ({p.nextAkinBuff.count})
                          </span>
                        )}
                        {(p.rollBonus > 0 || p.piriReisBuff || p.paraliAskerBuff || p.kizaganBuff || p.sahiTopuBuff || p.pazarlikDiscount > 0 || p.discountThisTurn > 0) && (
                          <span
                            className="inline-flex items-center gap-0.5 rounded border border-amber-400/50 bg-amber-950/70 px-1 py-0.5 text-[0.52rem] text-amber-200"
                            title="Bu tur aktif kart etkileri"
                          >
                            {[
                              p.rollBonus > 0 ? `+${p.rollBonus}Z` : "",
                              p.piriReisBuff ? "Piri" : "",
                              p.paraliAskerBuff ? "Paralı" : "",
                              p.kizaganBuff ? "Kızağan" : "",
                              p.sahiTopuBuff ? "Şahi" : "",
                              p.pazarlikDiscount > 0 ? `Kira-%${p.pazarlikDiscount}` : "",
                              p.discountThisTurn > 0 ? `Fetih-%${p.discountThisTurn}` : "",
                            ]
                              .filter(Boolean)
                              .join("·")}
                          </span>
                        )}
                        {(p.skipTurns > 0 || p.frozenByAyaz) && (
                          <span
                            className="inline-flex items-center gap-0.5 rounded border border-sky-400/50 bg-sky-950/60 px-1 py-0.5 text-[0.55rem] text-sky-300"
                            title={p.frozenByAyaz ? "Ayaz Ata: Buz kırılmazsa sıra kaybı" : "Kara Kış: Sıra atlar"}
                          >
                            <Snowflake className="h-2.5 w-2.5" /> {p.frozenByAyaz ? "Buz" : `-${p.skipTurns}`}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="mt-1 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[0.7rem] text-muted-foreground">
                      <span className="relative flex items-center gap-1">
                        <Shield className="h-3 w-3 text-gold" />
                        <span>{p.soldiers} Asker</span>
                        {soldierDeltas[p.id] && (
                          <span
                            key={soldierDeltas[p.id].tick}
                            className={`stat-delta-float ml-0.5 rounded px-1 py-px font-display text-[0.58rem] font-bold ${
                              soldierDeltas[p.id].delta > 0
                                ? "bg-emerald-950/90 text-emerald-300"
                                : "bg-rose-950/90 text-rose-300"
                            }`}
                          >
                            {soldierDeltas[p.id].delta > 0 ? `+${soldierDeltas[p.id].delta}` : soldierDeltas[p.id].delta}
                          </span>
                        )}
                      </span>
                      <span className="flex items-center justify-end gap-1" title="Elindeki kapalı kart sayısı">
                        <Scroll className="h-3 w-3 text-gold" />
                        {p.hand.length}/{MAX_HAND} Kart
                      </span>
                      <span className="flex items-center gap-1">
                        <Castle className="h-3 w-3 text-gold" />
                        {cityCount} Şehir
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab("kutsal")}
                        className="flex items-center justify-end gap-1 rounded px-1 -mr-1 text-right hover:bg-amber-950/60 hover:text-amber-200 transition"
                        title="Kutsal Şehir dağılımını aç"
                      >
                        <Star className="h-3 w-3 text-gold" />
                        {holyCount}/{HOLY_WIN_GOAL} Kutsal
                      </button>
                    </div>
                  </div>
                </div>
                {p.pacts.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1 text-[0.62rem] text-emerald-300">
                    {p.pacts.map((pc, pi) => (
                      <span key={pi} className="inline-flex items-center gap-0.5 rounded border border-emerald-500/30 bg-emerald-950/40 px-1 py-0.5">
                        <Swords className="h-2.5 w-2.5" /> Ahit: {players[pc.withPlayer]?.name.split(" ")[0]} ({pc.turnsLeft}t)
                      </span>
                    ))}
                  </div>
                )}
                {p.debts.length > 0 && (
                  <div className="mt-1.5 flex flex-col gap-1 border-t border-amber-500/20 pt-1">
                    {p.debts.map((d, di) => (
                      <div key={di} className="flex items-center justify-between text-[0.68rem] text-amber-300">
                        <span className="flex items-center gap-1">
                          <Coins className="h-3 w-3" /> Borç: {d.amount} ({d.turnsLeft} tur)
                        </span>
                        {i === turn && handPlayable && p.soldiers >= d.amount && (
                          <button
                            type="button"
                            className="press-feedback rounded border border-amber-400/60 bg-amber-900/40 px-1.5 py-0.5 text-[0.6rem] text-amber-200 hover:bg-amber-800/60"
                            onClick={() => onPayDebt(di)}
                          >
                            Öde
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Fiziksel Deste ve Kurgan Mezarlığı Kart Yuvaları */}
          <div className="mt-auto grid grid-cols-2 gap-2 pt-1">
            <div className={canBuyCard ? "deck-pulse-ready rounded-md" : ""}>
              <CardBack
                count={deckSize}
                disabled={!canBuyCard}
                onClick={canBuyCard ? onBuyCard : undefined}
                title={canBuyCard ? "Tıkla: 100 Asker ödeyip 1 Kader Kartı çek" : `Kalan Deste: ${deckSize} kart`}
              />
            </div>

            <button
              type="button"
              onClick={onOpenGraveyard}
              title="Kurgan Mezarlığı'ndaki tüm kartları incele"
              className="press-feedback group relative flex h-24 w-full flex-col items-center justify-center overflow-hidden rounded-md border-2 border-amber-500/45 bg-black/55 p-1 shadow-lg transition hover:border-amber-400"
            >
              {topGraveCard ? (
                <div className="relative h-full w-full">
                  <FaceUpCard card={topGraveCard} variant="slot" />
                  <span className="absolute right-0.5 top-0.5 rounded-full border border-amber-400/70 bg-black/85 px-1.5 py-px font-display text-[0.62rem] font-bold text-gold">
                    {grave.length}
                  </span>
                </div>
              ) : (
                <>
                  <Mountain className="h-5 w-5 text-amber-400/50" />
                  <span className="mt-1 font-display text-[0.58rem] tracking-wider text-amber-200/70 uppercase">Kurgan</span>
                  <span className="text-[0.6rem] text-muted-foreground">0 Kart</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Sekme 2: Vakayiname */}
      {activeTab === "vakayiname" && (
        <div className="view-enter ferman-scroll flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
          <h2 className="ferman-heading flex shrink-0 items-center justify-between font-display text-xs font-bold tracking-[0.18em] uppercase">
            <span className="flex items-center gap-1.5">
              <Scroll className="h-3.5 w-3.5" /> Vakayiname
            </span>
            <span className="text-[0.62rem] opacity-75">{log.length} Kayıt</span>
          </h2>
          {log.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#5b3d21]">Henüz sefer kaydı düşülmedi.</p>
          ) : (
            <ul className="min-h-0 flex-1 space-y-1.5 overflow-y-auto overflow-x-hidden pr-1 text-[0.74rem] leading-snug text-[#2c190a]">
              {visibleLogs.map((entry) => (
                <li
                  key={entry.id}
                  className="border-b border-[#8c6a34]/20 pb-1 last:border-b-0"
                  style={{ opacity: entry.opacity }}
                >
                  • {entry.content}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Sekme 3: Kutsal Şehirler */}
      {activeTab === "kutsal" && (
        <div className="view-enter flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto overflow-x-hidden pr-0.5">
          <div className="rounded-lg border border-amber-500/35 bg-black/55 p-2.5">
            <div className="mb-2 flex items-center justify-between text-[0.65rem] font-display font-bold tracking-wider text-amber-300 uppercase">
              <span className="flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-300" /> Zafer Hedefi: {HOLY_WIN_GOAL} Kutsal Şehir
              </span>
              <span className="text-stone-400">Toplam {holy.length}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {activePlayerList.map((p) => {
                const count = holy.filter((id) => owners[id]?.owner === p.id).length;
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-1.5 rounded border border-stone-800 bg-stone-900/80 px-2 py-1 text-[0.66rem]"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: p.color }} />
                      <span className="truncate font-semibold text-stone-200">{p.name.split(" ")[0]}</span>
                    </span>
                    <span className="shrink-0 font-display font-bold text-amber-300">
                      {count}/{HOLY_WIN_GOAL}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            {holy.map((id) => {
              const cityState = owners[id];
              const ownerIdx = cityState?.owner ?? null;
              const ownerPlayer = ownerIdx !== null ? players[ownerIdx] : null;
              return (
                <div
                  key={id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-stone-900/75 px-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full border border-black/60 shadow"
                      style={{ background: ownerPlayer ? ownerPlayer.color : "rgba(120, 113, 108, 0.35)" }}
                    />
                    <div className="min-w-0">
                      <div className="truncate font-display text-xs font-bold text-amber-100">{boardData[id].name}</div>
                      <div className="text-[0.62rem] text-stone-400">
                        {ownerPlayer ? (
                          <span style={{ color: ownerPlayer.color }} className="font-semibold">
                            {ownerPlayer.name}
                          </span>
                        ) : (
                          "Sahipsiz Kutsal Toprak"
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1 text-[0.6rem]">
                    {cityState?.taht && (
                      <span className="inline-flex items-center gap-0.5 rounded border border-amber-400/50 bg-amber-950/60 px-1.5 py-0.5 text-amber-200">
                        <Crown className="h-2.5 w-2.5" /> Taht
                      </span>
                    )}
                    {cityState?.kale && (
                      <span className="inline-flex items-center gap-0.5 rounded border border-amber-500/40 bg-stone-800 px-1.5 py-0.5 text-amber-200">
                        <Shield className="h-2.5 w-2.5" /> Kale
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {isDesktopViewport && (
        <aside className="sidebar-leather relative z-[2] hidden h-full w-80 shrink-0 flex-col gap-2 overflow-hidden lg:flex">
          {sidebarContent}
        </aside>
      )}

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end overflow-hidden bg-black/80 lg:hidden"
          onClick={onCloseMobile}
        >
          <aside
            className="sidebar-leather modal-slide relative flex h-[100dvh] w-full max-w-[min(100vw,24rem)] flex-col gap-2 overflow-hidden shadow-[0_8px_24px_rgba(0,0,0,0.9)]"
            style={{
              paddingTop: "max(0.75rem, env(safe-area-inset-top))",
              paddingBottom: "max(1.1rem, env(safe-area-inset-bottom))",
              paddingLeft: "max(0.75rem, env(safe-area-inset-left))",
              paddingRight: "max(0.75rem, env(safe-area-inset-right))",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
});
