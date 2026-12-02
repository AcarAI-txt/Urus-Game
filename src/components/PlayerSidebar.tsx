import { Fragment, useState } from "react";
import { BookOpen, Castle, Coins, Flame, Mountain, Scroll, Shield, Skull, Snowflake, Star, Swords, Users, X } from "lucide-react";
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
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const resolved = getSeatAvatar(player.id, player.avatarId);
  const src = resolved.img || PORTRAITS[player.id];
  const sizeClass =
    size === "sm"
      ? "h-8 w-8"
      : size === "lg"
        ? "h-12 w-12 sm:h-16 sm:w-16"
        : size === "xl"
          ? "h-14 w-14 sm:h-20 sm:w-20"
          : "";
  return (
    <div className={`portrait-frame ${sizeClass} ${className}`} style={{ borderColor: player.color }}>
      {!failed && src ? (
        <img
          src={src}
          alt={player.name}
          className="h-full w-full object-cover object-top"
          onError={() => setFailed(true)}
        />
      ) : (
        <div
          className="flex h-full w-full items-center justify-center font-display text-sm font-bold text-gold"
          style={{ background: `radial-gradient(circle, color-mix(in oklch, ${player.color} 35%, #1a1008), #100905)` }}
        >
          {player.name.charAt(0)}
        </div>
      )}
    </div>
  );
}

function LeaderPortrait({ player }: { player: Player }) {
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
  onPayDebt: (debtIdx: number) => void;
  onOpenCatalog: () => void;
  onOpenGraveyard: () => void;
  onPreviewCard: (cardId: string) => void;
  onOpenLobby: () => void;
  isMultiplayer?: boolean;
  roomCode?: string | null;
  mySeat?: number;
  activeSeats?: Record<number, boolean>;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function PlayerSidebar({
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
  mobileOpen = false,
  onCloseMobile,
}: PlayerSidebarProps) {
  const topGraveId = grave.length > 0 ? grave[grave.length - 1] : null;
  const topGraveCard = topGraveId ? cardById(topGraveId) : undefined;
  const isAiMode = Object.values(aiPlayers).some(Boolean);

  const sidebarContent = (
    <>
      <div className="flex items-center justify-between gap-2 border-b border-amber-500/20 pb-1.5">
        <h2 className="flex items-center gap-2 font-display text-sm tracking-[0.25em] text-gold uppercase">
          <Skull className="h-4 w-4" /> Hanlar
        </h2>
        <div className="flex items-center gap-1">
          <span
            className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-black/60 px-1.5 py-0.5 text-[0.65rem] text-gold"
            title="Banka Hazinesi (Böl ve Yönet ve ödemeler için)"
          >
            <Coins className="h-3 w-3" /> {bankPool}
          </span>
          <button
            className="btn-rune px-1.5 py-1 text-[0.6rem]"
            onClick={() => {
              onCloseMobile?.();
              onOpenLobby();
            }}
            title="Çok Oyunculu Oda / Yapay Zeka Modu"
          >
            <Users className="h-3 w-3" />
            {isMultiplayer ? `Oda${roomCode ? `·${roomCode}` : ""}` : isAiMode ? "Çok Oyunculu" : "Lobi"}
          </button>
          <button
            className="btn-rune px-1.5 py-1 text-[0.6rem]"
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
              className="btn-rune btn-blood px-1.5 py-1 text-[0.65rem] lg:hidden"
              aria-label="Paneli Kapat"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 4 Lider Profil Kartı (Rakipler sadece kapalı kart sayısı gösterir) */}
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
                    {aiPlayers[p.id] ? (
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
                    ) : isMe && (isAiMode || isMultiplayer) ? (
                      <span className="shrink-0 rounded border border-emerald-400/50 bg-emerald-950/75 px-1 py-0.5 text-[0.52rem] font-semibold text-emerald-200">
                        SEN
                      </span>
                    ) : isMultiplayer ? (
                      <span className="shrink-0 rounded border border-amber-400/45 bg-amber-950/70 px-1 py-0.5 text-[0.52rem] font-semibold text-amber-200">
                        RAKİP
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1">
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
                  <span className="flex items-center gap-1">
                    <Shield className="h-3 w-3 text-gold" />
                    {p.soldiers} Asker
                  </span>
                  <span className="flex items-center justify-end gap-1" title="Elindeki kapalı kart sayısı">
                    <Scroll className="h-3 w-3 text-gold" />
                    {p.hand.length}/{MAX_HAND} Kart
                  </span>
                  <span className="flex items-center gap-1">
                    <Castle className="h-3 w-3 text-gold" />
                    {cityCount} Şehir
                  </span>
                  <span className="flex items-center justify-end gap-1">
                    <Star className="h-3 w-3 text-gold" />
                    {holyCount}/{HOLY_WIN_GOAL} Kutsal
                  </span>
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
                        className="rounded border border-amber-400/60 bg-amber-900/40 px-1.5 py-0.5 text-[0.6rem] text-amber-200 hover:bg-amber-800/60"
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
      <div className="grid grid-cols-2 gap-2 pt-0.5">
        <CardBack
          count={deckSize}
          disabled={!canBuyCard}
          onClick={canBuyCard ? onBuyCard : undefined}
          title={canBuyCard ? "Tıkla: 100 Asker ödeyip 1 Kader Kartı çek" : `Kalan Deste: ${deckSize} kart`}
        />

        <button
          type="button"
          onClick={onOpenGraveyard}
          title="Kurgan Mezarlığı'ndaki tüm kartları incele"
          className="group relative flex h-24 w-full flex-col items-center justify-center overflow-hidden rounded-md border-2 border-amber-500/45 bg-black/55 p-1 shadow-lg transition hover:border-amber-400"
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

      {/* Alt Ferman: Kompakt Kronolojik Vakayiname + Kutsal Şehirler */}
      <div className="ferman-scroll flex shrink-0 flex-col gap-2">
        <h2 className="ferman-heading flex items-center gap-1.5 font-display text-xs font-bold tracking-[0.18em] uppercase">
          <Scroll className="h-3.5 w-3.5" /> Vakayiname
        </h2>
        <ul className="max-h-28 space-y-1 overflow-y-auto pr-1 text-[0.71rem] leading-snug text-[#2c190a]">
          {log.map((l, i) => (
            <li key={l.id} style={{ opacity: Math.max(0.55, 1 - i * 0.08) }}>
              • {renderLogWithCardLinks(l.text, onPreviewCard)}
            </li>
          ))}
        </ul>

        <h2 className="ferman-heading mt-1 flex items-center gap-1.5 font-display text-xs font-bold tracking-[0.18em] uppercase">
          <Star className="h-3.5 w-3.5 fill-[#8b5a14] text-[#4f1c0b]" /> Kutsal Şehirler ({holy.length})
        </h2>
        <ul className="grid grid-cols-2 gap-1 text-xs pb-1">
          {holy.map((id) => {
            const o = owners[id].owner;
            return (
              <li key={id} className="flex items-center gap-1.5 font-display font-semibold text-[#291607]">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    background: o === null ? "rgba(79, 28, 11, 0.14)" : players[o].color,
                    border: "1px solid #6b451c",
                  }}
                />
                <span className="truncate">{boardData[id].name}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );

  return (
    <>
      <aside className="sidebar-leather relative z-[2] hidden h-full w-80 shrink-0 flex-col gap-2 overflow-y-auto lg:flex">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        >
          <aside
            className="sidebar-leather relative flex h-[100dvh] w-[min(92vw,23rem)] flex-col gap-2 overflow-y-auto shadow-[0_0_40px_rgba(0,0,0,0.95)]"
            style={{
              paddingTop: "max(0.85rem, env(safe-area-inset-top))",
              paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
