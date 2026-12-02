import { useEffect, useState } from "react";
import { Check, Clock, Dices, Loader2, Lock, Play, Plus, RefreshCw, Shield, Trophy, Users, X, Zap } from "lucide-react";
import { generateQuickMatchRoster, type QuickMatchOpponentSlot } from "../../ambientLobbies";
import { AI_PROFILE_BY_ID, AI_ROSTER, DOCTRINE_COLORS, pickRandomAiProfiles, type AiDoctrine } from "../../aiEngine";
import { getAvatarById } from "../../avatarsData";
import type { PublicLobbySummary } from "../../multiplayer";
import type { CapacityOption, CreateRoomOptions } from "../HomeScreen";

export function RankedSubView({
  playerName,
  nameOk,
  avatarId,
  connecting,
  rankedLobbies,
  onRefreshLobbies,
  onJoinRoom,
  onSpectateRoom,
  onCreateRoom,
  onQuickMatch,
}: {
  playerName: string;
  nameOk: boolean;
  avatarId: string;
  connecting: boolean;
  rankedLobbies: PublicLobbySummary[];
  onRefreshLobbies: () => void;
  onJoinRoom: (code: string, playerName: string, avatarId?: string) => void;
  onSpectateRoom?: (code: string) => void;
  onCreateRoom: (opts: CreateRoomOptions) => void;
  onQuickMatch: (playerName: string, mode: "ranked", maxPlayers?: CapacityOption, avatarId?: string) => void;
}) {
  const [capacity, setCapacity] = useState<CapacityOption>(4);
  const [fillAi, setFillAi] = useState(true);

  return (
    <section className="view-enter mx-auto grid w-full max-w-5xl grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="flex flex-col gap-4 rounded-2xl bg-stone-950/90 p-5 backdrop-blur-md gilded-border shadow-2xl lg:col-span-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-400/50 bg-amber-950/40 text-amber-300">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-cinzel text-base font-bold text-amber-100">Dereceli Sefer</h2>
            <p className="text-[11px] text-stone-400">4 Kutsal Şehir zaferi · Lig puanlı rekabet</p>
          </div>
        </div>

        <div>
          <span className="mb-1.5 block font-cinzel text-[11px] font-bold tracking-wider text-amber-300 uppercase">
            Masa Boyutu
          </span>
          <div className="grid grid-cols-3 gap-2">
            {([3, 4, 5] as CapacityOption[]).map((cap) => (
              <button
                key={cap}
                type="button"
                onClick={() => setCapacity(cap)}
                className={`press-feedback rounded-lg border py-2 font-cinzel text-xs font-bold ${
                  capacity === cap
                    ? "border-amber-400 bg-amber-950/60 text-amber-200"
                    : "border-stone-800 bg-stone-900 text-stone-400"
                }`}
              >
                {cap} Kişi
              </button>
            ))}
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-stone-800 bg-stone-900/60 px-3 py-2.5 text-xs text-stone-300">
          <input
            type="checkbox"
            checked={fillAi}
            onChange={(e) => setFillAi(e.target.checked)}
            className="h-4 w-4 rounded border-amber-600/60 bg-stone-900 text-amber-600 focus:ring-0"
          />
          <span>Boş koltukları Tengrî YZ doldursun</span>
        </label>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            disabled={!nameOk || connecting}
            onClick={() => nameOk && onQuickMatch(playerName, "ranked", capacity, avatarId)}
            className="amber-gradient-btn press-feedback flex items-center justify-center gap-2 rounded-xl py-3 font-cinzel text-xs font-bold tracking-wider text-black shadow-lg disabled:opacity-45"
          >
            <Zap className="h-4 w-4" /> HIZLI DERECELİ EŞLEŞ ({capacity} KİŞİ)
          </button>
          <button
            type="button"
            disabled={!nameOk || connecting}
            onClick={() =>
              nameOk &&
              onCreateRoom({
                playerName,
                avatarId,
                fillWithAi: fillAi,
                mode: "ranked",
                isPublic: true,
                maxPlayers: capacity,
                title: `${playerName}'ın Dereceli Seferi`,
              })
            }
            className="press-feedback flex items-center justify-center gap-2 rounded-xl border border-amber-500/45 bg-stone-900 py-2.5 font-cinzel text-xs font-bold tracking-wider text-amber-200 hover:bg-stone-800 disabled:opacity-45"
          >
            <Plus className="h-4 w-4" /> DERECELİ ODA KUR
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl bg-stone-950/90 p-5 backdrop-blur-md gilded-border shadow-2xl lg:col-span-7">
        <div className="flex items-center justify-between gap-2 border-b border-amber-900/35 pb-2.5">
          <h3 className="font-cinzel text-sm font-bold text-amber-200">
            Açık Dereceli Odalar ({rankedLobbies.length})
          </h3>
          <button
            type="button"
            onClick={onRefreshLobbies}
            className="press-feedback flex items-center gap-1.5 rounded-lg border border-amber-500/35 bg-stone-900 px-3 py-1.5 font-cinzel text-[11px] font-semibold text-amber-200 hover:bg-stone-800"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Yenile
          </button>
        </div>

        {rankedLobbies.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-stone-800 bg-stone-900/35 py-10 text-center">
            <Shield className="h-6 w-6 text-stone-600" />
            <p className="text-xs text-stone-400">Şu an bekleyen dereceli oda yok. Soldan hızlı eşleşebilir veya oda kurabilirsin.</p>
          </div>
        ) : (
          <div className="flex max-h-[48dvh] flex-col gap-2 overflow-y-auto pr-1">
            {rankedLobbies.map((item) => {
              const maxP = item.maxPlayers || 4;
              return (
                <article
                  key={item.code}
                  className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-stone-900/80 p-3"
                >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <div className="truncate font-cinzel text-sm font-bold text-amber-100">
                          {item.title || `${item.hostName}'ın Dereceli Seferi`}
                        </div>
                        {item.started && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/45 bg-emerald-950/75 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                            Canlı{(item.spectatorCount ?? 0) > 0 ? ` · ${item.spectatorCount}` : ""}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-stone-400">
                        Kurucu: {item.hostName} · <span className="font-mono">#{item.code}</span> ·{" "}
                        <span className="font-semibold text-amber-300">{item.playerCount}/{maxP} Kağan</span>
                      </div>
                    </div>
                    {item.started ? (
                      <button
                        type="button"
                        disabled={connecting || !onSpectateRoom}
                        onClick={() => onSpectateRoom?.(item.code)}
                        className="press-feedback shrink-0 rounded-lg border border-sky-400/60 bg-sky-950/80 px-3.5 py-2 font-cinzel text-xs font-bold text-sky-100 hover:bg-sky-900 disabled:opacity-45"
                      >
                        İZLE
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!nameOk || connecting}
                        onClick={() => nameOk && onJoinRoom(item.code, playerName, avatarId)}
                        className="amber-gradient-btn press-feedback shrink-0 rounded-lg px-4 py-2 font-cinzel text-xs font-bold text-black disabled:opacity-45"
                      >
                        KATIL
                      </button>
                    )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export function AiKurultaySubView({
  playerName,
  nameOk,
  avatarId,
  onStartAiSolo,
}: {
  playerName: string;
  nameOk: boolean;
  avatarId: string;
  onStartAiSolo: (playerName: string, selectedAiIds?: string[], avatarId?: string) => void;
}) {
  const [selectedAiIds, setSelectedAiIds] = useState<string[]>(["boru-han", "tomris-hatun", "alp-er-tunga"]);
  const [aiDoctrineFilter, setAiDoctrineFilter] = useState<"all" | AiDoctrine>("all");

  const toggleAiSelection = (aiId: string) => {
    setSelectedAiIds((prev) => (prev.includes(aiId) ? prev : [...prev.slice(1), aiId]));
  };

  const randomizeAiOpponents = () => {
    const picks = pickRandomAiProfiles(3, [avatarId]);
    if (picks.length === 3) setSelectedAiIds(picks.map((p) => p.id));
  };

  return (
    <section className="view-enter mx-auto flex w-full max-w-5xl flex-col gap-4 rounded-2xl bg-stone-950/90 p-4 backdrop-blur-md gilded-border shadow-2xl sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/35 pb-3">
        <div>
          <h2 className="font-cinzel text-base font-bold text-amber-100">Yapay Zeka Kurultayı · 1v3 Solo</h2>
          <p className="text-[11px] text-stone-400">
            {AI_ROSTER.length} kumandandan 3 rakip seç; her renk farklı bir huy taşır.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={randomizeAiOpponents}
            className="press-feedback flex items-center gap-1.5 rounded-lg border border-cyan-500/45 bg-cyan-950/50 px-3 py-2 font-cinzel text-xs font-bold text-cyan-200 hover:bg-cyan-900/60"
          >
            <Dices className="h-3.5 w-3.5" /> Rastgele 3 Rakip
          </button>
          <button
            type="button"
            disabled={!nameOk}
            onClick={() => nameOk && onStartAiSolo(playerName, selectedAiIds, avatarId)}
            className="amber-gradient-btn press-feedback flex items-center gap-1.5 rounded-lg px-4 py-2 font-cinzel text-xs font-bold tracking-wider text-black shadow disabled:opacity-45"
          >
            <Play className="h-3.5 w-3.5" /> SEFERİ BAŞLAT
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {selectedAiIds.map((id, idx) => {
          const prof = AI_PROFILE_BY_ID[id] ?? AI_ROSTER[idx];
          const av = getAvatarById(prof.avatarId);
          const docClr = DOCTRINE_COLORS[prof.doctrine];
          return (
            <div
              key={`${prof.id}-${idx}`}
              className="flex items-center gap-2.5 rounded-xl border border-amber-500/45 bg-stone-900/85 p-2.5"
            >
              <img
                src={av.img}
                alt={prof.name}
                className="h-11 w-11 shrink-0 rounded-lg border border-amber-400/50 object-cover object-top"
              />
              <div className="min-w-0 flex-1">
                <div className="truncate font-cinzel text-xs font-bold text-amber-100">{prof.name}</div>
                <span className={`mt-0.5 inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[9px] font-semibold ${docClr.colorClass}`}>
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: docClr.dotColor }} />
                  {docClr.colorName}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setAiDoctrineFilter("all")}
          className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${
            aiDoctrineFilter === "all"
              ? "border-amber-400 bg-amber-950/60 text-amber-200"
              : "border-stone-800 bg-stone-900 text-stone-400"
          }`}
        >
          Tümü ({AI_ROSTER.length})
        </button>
        {(Object.keys(DOCTRINE_COLORS) as AiDoctrine[]).map((doc) => {
          const cfg = DOCTRINE_COLORS[doc];
          return (
            <button
              key={doc}
              type="button"
              onClick={() => setAiDoctrineFilter(doc)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                aiDoctrineFilter === doc ? cfg.colorClass : "border-stone-800 bg-stone-900 text-stone-400"
              }`}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: cfg.dotColor }} />
              {cfg.colorName}
            </button>
          );
        })}
      </div>

      <div className="grid max-h-[42dvh] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-4">
        {AI_ROSTER.filter((p) => aiDoctrineFilter === "all" || p.doctrine === aiDoctrineFilter).map((prof) => {
          const av = getAvatarById(prof.avatarId);
          const isPicked = selectedAiIds.includes(prof.id);
          const docClr = DOCTRINE_COLORS[prof.doctrine];
          return (
            <button
              key={prof.id}
              type="button"
              onClick={() => toggleAiSelection(prof.id)}
              className={`press-feedback flex items-center gap-2 rounded-xl border p-2 text-left transition ${
                isPicked
                  ? "border-amber-400 bg-amber-950/55 ring-1 ring-amber-400/70"
                  : "border-stone-800 bg-stone-900/70 hover:border-amber-500/45"
              }`}
            >
              <img
                src={av.img}
                alt={prof.name}
                className="h-10 w-10 shrink-0 rounded-lg border border-amber-500/35 object-cover object-top"
                loading="lazy"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate font-cinzel text-[11px] font-bold text-amber-100">{prof.name}</span>
                  {isPicked && <Check className="h-3.5 w-3.5 shrink-0 text-amber-300" />}
                </div>
                <span className={`inline-flex items-center gap-1 rounded border px-1 py-0.5 text-[9px] font-semibold ${docClr.colorClass}`}>
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: docClr.dotColor }} />
                  {docClr.colorName}
                </span>
                <p className="mt-0.5 truncate text-[10px] text-stone-400">{prof.title}</p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function QuickMatchSubView({
  playerName,
  nameOk,
  avatarId,
  connecting,
  realWaitingRooms,
  onJoinRoom,
  onQuickMatchSimulated,
}: {
  playerName: string;
  nameOk: boolean;
  avatarId: string;
  connecting: boolean;
  realWaitingRooms: PublicLobbySummary[];
  onJoinRoom: (code: string, playerName: string, avatarId?: string) => void;
  onQuickMatchSimulated: (
    playerName: string,
    maxPlayers: CapacityOption,
    avatarId: string,
    roster: QuickMatchOpponentSlot[],
  ) => void;
}) {
  const [capacity, setCapacity] = useState<CapacityOption>(4);
  const [queue, setQueue] = useState<{
    cap: CapacityOption;
    roster: QuickMatchOpponentSlot[];
    totalWaitSec: number;
    estLabel: string;
    elapsedSec: number;
    joinThresholds: number[];
    matched: boolean;
  } | null>(null);

  useEffect(() => {
    if (!queue) return;
    if (queue.matched) {
      const enterTid = window.setTimeout(() => {
        onQuickMatchSimulated(playerName, queue.cap, avatarId, queue.roster);
      }, 1100);
      return () => window.clearTimeout(enterTid);
    }
    const tickTid = window.setInterval(() => {
      setQueue((prev) => {
        if (!prev) return null;
        const nextElapsed = prev.elapsedSec + 1;
        if (nextElapsed >= prev.totalWaitSec) {
          return { ...prev, elapsedSec: nextElapsed, matched: true };
        }
        return { ...prev, elapsedSec: nextElapsed };
      });
    }, 1000);
    return () => window.clearInterval(tickTid);
  }, [queue, playerName, avatarId, onQuickMatchSimulated]);

  const startQueue = () => {
    if (!nameOk || connecting) return;
    // Eğer sunucuda bekleyen gerçek bir açık lobi varsa doğrudan ona bağlan
    const realMatch = realWaitingRooms.find(
      (r) => !r.started && r.mode === "normal" && r.maxPlayers === capacity && r.playerCount < r.maxPlayers,
    );
    if (realMatch) {
      onJoinRoom(realMatch.code, playerName, avatarId);
      return;
    }

    const roster = generateQuickMatchRoster(capacity, playerName, avatarId);
    // Değişken gerçekçi bekleme süresi: genelde 20-45 sn, bazen 55-82 sn (maks 1.30 dk)
    const r = Math.random();
    const totalWaitSec =
      r < 0.25
        ? 16 + Math.floor(Math.random() * 8) // 16-23 sn
        : r < 0.78
          ? 24 + Math.floor(Math.random() * 20) // 24-43 sn
          : 46 + Math.floor(Math.random() * 34); // 46-79 sn (< 90 sn)

    const estLabel =
      totalWaitSec <= 28 ? "30–40 sn" : totalWaitSec <= 48 ? "30–50 sn" : "45–75 sn";

    // Oyuncuların kuyruğa parça parça katılma zamanları
    const joinThresholds = roster.map((_, idx) =>
      Math.max(2, Math.round(((idx + 1) / (roster.length + 0.4)) * totalWaitSec)),
    );

    setQueue({
      cap: capacity,
      roster,
      totalWaitSec,
      estLabel,
      elapsedSec: 0,
      joinThresholds,
      matched: false,
    });
  };

  const options: { cap: CapacityOption; title: string; desc: string; recommended?: boolean }[] = [
    { cap: 3, title: "3 Kişilik", desc: "Hızlı tempolu, yakın düellolu sefer" },
    { cap: 4, title: "4 Kişilik", desc: "Klasik dengeli URUŞ kurultayı", recommended: true },
    { cap: 5, title: "5 Kişilik", desc: "Geniş harita, kalabalık ittifak ve ihanet" },
  ];

  if (queue) {
    const joinedRivals = queue.roster.filter((_, idx) => queue.elapsedSec >= queue.joinThresholds[idx]);
    const filledCount = Math.min(queue.cap, 1 + joinedRivals.length);
    const myAv = getAvatarById(avatarId);
    const mins = String(Math.floor(queue.elapsedSec / 60)).padStart(2, "0");
    const secs = String(queue.elapsedSec % 60).padStart(2, "0");

    return (
      <section className="view-enter mx-auto flex w-full max-w-2xl flex-col gap-4 rounded-2xl bg-stone-950/90 p-5 backdrop-blur-md gilded-border-active shadow-2xl sm:p-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="relative flex h-14 w-14 items-center justify-center rounded-full border border-amber-400/60 bg-amber-950/60 text-amber-300 shadow-[0_0_25px_rgba(245,158,11,0.28)]">
            {queue.matched ? <Check className="h-7 w-7 text-emerald-400" /> : <Loader2 className="h-7 w-7 animate-spin" />}
          </div>
          <h2 className="font-cinzel text-lg font-bold tracking-wider text-amber-100">
            {queue.matched ? "Eşleşme Bulundu! Masaya Geçiliyor..." : `${queue.cap} Kişilik Oyun Aranıyor...`}
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-stone-300">
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-stone-900 px-3 py-1">
              <Clock className="h-3.5 w-3.5 text-amber-300" />
              Geçen: <strong className="font-mono text-amber-200">{mins}:{secs}</strong>
            </span>
            <span className="rounded-full border border-stone-800 bg-stone-900 px-3 py-1 text-stone-400">
              Tahmini Süre: <strong className="text-stone-200">{queue.estLabel}</strong>
            </span>
            <span className="rounded-full border border-emerald-500/40 bg-emerald-950/50 px-3 py-1 font-bold text-emerald-300">
              {filledCount} / {queue.cap} Kağan
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {/* Kendi koltuğun */}
          <div className="flex items-center gap-2.5 rounded-xl border border-amber-400/70 bg-amber-950/35 p-2.5">
            <img src={myAv.img} alt={playerName} className="h-10 w-10 shrink-0 rounded-lg border border-amber-400 object-cover object-top" />
            <div className="min-w-0 flex-1">
              <div className="truncate font-cinzel text-xs font-bold text-amber-100">{playerName}</div>
              <div className="text-[10px] font-bold text-emerald-400">SEN · Hazır</div>
            </div>
          </div>

          {queue.roster.map((slot, idx) => {
            const joined = queue.matched || queue.elapsedSec >= queue.joinThresholds[idx];
            if (!joined) {
              return (
                <div
                  key={slot.seat}
                  className="flex items-center gap-2.5 rounded-xl border border-dashed border-stone-800 bg-stone-900/40 p-2.5"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-800 bg-stone-900 text-stone-600">
                    <Loader2 className="h-4 w-4 animate-spin" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-cinzel text-xs font-semibold text-stone-500">Oyuncu Aranıyor...</div>
                    <div className="text-[10px] text-stone-600">Masa koltuğu bekleniyor</div>
                  </div>
                </div>
              );
            }
            const av = getAvatarById(slot.avatarId);
            return (
              <div
                key={slot.seat}
                className="view-enter flex items-center gap-2.5 rounded-xl border border-emerald-500/45 bg-stone-900/85 p-2.5"
              >
                <img src={av.img} alt={slot.name} className="h-10 w-10 shrink-0 rounded-lg border border-amber-500/40 object-cover object-top" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-cinzel text-xs font-bold text-amber-100">{slot.name}</span>
                    {slot.isVisibleAi && (
                      <span className="rounded border border-cyan-500/45 bg-cyan-950/70 px-1 py-0.2 text-[9px] font-bold text-cyan-200">
                        Tengrî YZ
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-emerald-300">Masaya Katıldı</div>
                </div>
              </div>
            );
          })}
        </div>

        {!queue.matched && (
          <button
            type="button"
            onClick={() => setQueue(null)}
            className="press-feedback flex items-center justify-center gap-1.5 rounded-xl border border-rose-600/50 bg-rose-950/55 py-2.5 font-cinzel text-xs font-bold text-rose-200 hover:bg-rose-900/75"
          >
            <X className="h-4 w-4" /> Aramayı İptal Et
          </button>
        )}
      </section>
    );
  }

  return (
    <section className="view-enter mx-auto flex w-full max-w-2xl flex-col gap-5 rounded-2xl bg-stone-950/90 p-5 backdrop-blur-md gilded-border shadow-2xl sm:p-6">
      <div className="text-center">
        <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl border border-amber-400/50 bg-amber-950/50 text-amber-300">
          <Zap className="h-5 w-5" />
        </div>
        <h2 className="font-cinzel text-lg font-bold text-amber-100">Hızlı Maç • Kağan Sayısını Seç</h2>
        <p className="mt-1 text-xs text-stone-400">
          Önce masanın kaç kişilik olacağını seç, ardından eşleşme sırasına katıl.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {options.map((opt) => {
          const active = capacity === opt.cap;
          return (
            <button
              key={opt.cap}
              type="button"
              onClick={() => setCapacity(opt.cap)}
              className={`press-feedback relative flex flex-col items-center gap-1.5 rounded-xl border p-4 text-center transition ${
                active
                  ? "border-amber-400 bg-amber-950/55 shadow-[0_0_20px_rgba(245,158,11,0.18)]"
                  : "border-stone-800 bg-stone-900/75 hover:border-amber-500/45"
              }`}
            >
              {opt.recommended && (
                <span className="rounded-full border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 text-[9px] font-bold tracking-wider text-amber-200 uppercase">
                  Önerilen
                </span>
              )}
              <Users className={`h-5 w-5 ${active ? "text-amber-300" : "text-stone-400"}`} />
              <div className="font-cinzel text-base font-extrabold text-amber-100">{opt.title}</div>
              <p className="text-[11px] leading-snug text-stone-400">{opt.desc}</p>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        disabled={!nameOk || connecting}
        onClick={startQueue}
        className="amber-gradient-btn press-feedback flex items-center justify-center gap-2 rounded-xl py-3.5 font-cinzel text-sm font-bold tracking-wider text-black shadow-lg disabled:cursor-not-allowed disabled:opacity-45 gold-glow-hover"
      >
        <Zap className="h-4 w-4" />
        {connecting ? "BAĞLANILIYOR..." : `${capacity} KİŞİLİK HIZLI EŞLEŞMEYİ BAŞLAT`}
      </button>
    </section>
  );
}

const SHOP_PREVIEW_ITEMS = [
  { id: "skin-altin-kurt", title: "Altın Bozkurt Piyon Seti", category: "Savaşçı Figürü", price: "1.200 Kut Akçesi" },
  { id: "board-otuken", title: "Ötüken Gece Tahtası", category: "Harita Teması", price: "1.800 Kut Akçesi" },
  { id: "dice-yildirim", title: "Kızıl Şimşek Zarları", category: "Zar Efekti", price: "750 Kut Akçesi" },
  { id: "frame-baskagan", title: "Başkağan Otağı Çerçevesi", category: "Zırh & Unvan", price: "950 Kut Akçesi" },
];

export function ShopLockedContent() {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2.5 rounded-xl border border-amber-500/40 bg-amber-950/35 px-3.5 py-2.5 text-xs text-amber-100">
        <Lock className="h-4 w-4 shrink-0 text-amber-300" />
        <span>Kozmetik figürler ve harita temaları yakında açılacaktır.</span>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {SHOP_PREVIEW_ITEMS.map((item) => (
          <div key={item.id} className="rounded-xl border border-stone-800 bg-stone-900/75 p-3 opacity-80">
            <div className="text-[10px] font-semibold text-amber-300/80 uppercase">{item.category}</div>
            <div className="mt-0.5 font-cinzel text-xs font-bold text-amber-100">{item.title}</div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-stone-400">
              <span>{item.price}</span>
              <span className="inline-flex items-center gap-1 text-stone-500"><Lock className="h-3 w-3" /> Yakında</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
