import { useState } from "react";
import { Check, Copy, Dices, LogOut, Play } from "lucide-react";
import { getSeatAvatar } from "../../avatarsData";
import type { RoomInfo } from "../../multiplayer";

const SEAT_COLORS = [
  "oklch(0.62 0.24 25)",
  "oklch(0.72 0.19 155)",
  "oklch(0.65 0.22 255)",
  "oklch(0.78 0.18 85)",
  "oklch(0.68 0.22 305)",
];

const SEAT_AI_DEFAULTS = ["Börü Han", "Tomris Hatun", "Alp Er Tunga", "Bilge Kağan", "Mete Han"];

interface WaitingRoomViewProps {
  room: RoomInfo;
  mySeat: number | null;
  onToggleAiFill: (fillWithAi: boolean) => void;
  onShuffleRoomAi?: () => void;
  onStartMultiplayer: () => void;
  onLeaveRoom: () => void;
}

export function WaitingRoomView({
  room,
  mySeat,
  onToggleAiFill,
  onShuffleRoomAi,
  onStartMultiplayer,
  onLeaveRoom,
}: WaitingRoomViewProps) {
  const [copied, setCopied] = useState(false);

  const isHost = mySeat === room.hostSeat;
  const maxSeatsInRoom = room.maxPlayers ?? 4;
  const visibleSeats = room.seats.slice(0, maxSeatsInRoom);
  const occupiedCount = visibleSeats.filter((s) => s.occupied).length;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="view-enter mx-auto flex w-full max-w-4xl flex-col gap-4 rounded-2xl bg-stone-950/90 p-4 backdrop-blur-md gilded-border shadow-2xl sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-900/40 pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="shrink-0 rounded-xl border border-amber-500/45 bg-stone-900/90 px-3.5 py-2 text-center shadow-inner">
            <div className="text-[9px] font-bold tracking-widest text-amber-400/80 uppercase">Oda Kodu</div>
            <div className="font-cinzel text-lg font-extrabold tracking-[0.22em] text-amber-200">{room.code}</div>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="truncate font-cinzel text-base font-bold tracking-wider text-amber-100 sm:text-lg">
                {room.title || "Otağ Bekleme Salonu"}
              </h2>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                  room.mode === "ranked"
                    ? "border-amber-500/50 bg-amber-500/20 text-amber-300"
                    : "border-amber-600/40 bg-amber-950/70 text-amber-200"
                }`}
              >
                {room.mode === "ranked" ? "Dereceli" : "Normal Sefer"}
              </span>
              <span className="rounded-full border border-stone-700 bg-stone-900 px-2 py-0.5 text-[10px] text-stone-300">
                {room.isPublic ? "Açık Lobi" : "Özel Oda"}
              </span>
            </div>
            <p className="mt-1 text-xs text-stone-400">
              Kapasite: <span className="font-semibold text-amber-300">{occupiedCount} / {maxSeatsInRoom} Kağan</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopyCode}
          className="press-feedback flex items-center gap-1.5 rounded-lg border border-amber-600/45 bg-stone-900 px-3.5 py-2 font-cinzel text-xs font-semibold text-amber-200 hover:bg-stone-800"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "KOPYALANDI" : "KODU KOPYALA"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {visibleSeats.map((s) => {
          const isMe = s.seat === mySeat;
          const isRoomHost = s.seat === room.hostSeat;
          const willBeAi = !s.occupied && room.fillWithAi;
          const label = s.occupied
            ? s.name
            : willBeAi
              ? `${s.aiName ?? SEAT_AI_DEFAULTS[s.seat]} (Tengrî YZ)`
              : "Kağan Bekleniyor...";
          const seatAv = s.occupied ? getSeatAvatar(s.seat, s.avatarId) : getSeatAvatar(s.seat, s.aiAvatarId);

          return (
            <div
              key={s.seat}
              className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 transition ${
                s.occupied
                  ? "border-amber-500/50 bg-stone-900/90"
                  : "border-stone-800 bg-stone-950/75 opacity-90"
              }`}
            >
              <img
                src={seatAv.img}
                alt={label ?? ""}
                className="h-11 w-11 shrink-0 rounded-lg border-2 object-cover object-top"
                style={{ borderColor: SEAT_COLORS[s.seat] }}
              />
              <div className="min-w-0 flex-1">
                <div className="truncate font-cinzel text-xs font-bold text-amber-100">{label}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-stone-400">
                  {isMe && <span className="font-bold text-emerald-400">SEN</span>}
                  {isRoomHost && <span className="text-amber-300">· Oda Kurucusu</span>}
                  {s.occupied && s.online === false && <span className="text-amber-300">· Bağlanıyor (2 dk)</span>}
                  {willBeAi && (
                    <span className="inline-flex items-center gap-1 rounded border border-amber-500/35 bg-stone-900/90 px-1.5 py-0.5 text-[10px] font-semibold text-stone-200">
                      <span className="h-2 w-2 rounded-full" style={{ background: s.aiDotColor ?? "#06b6d4" }} />
                      Tengrî YZ
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {isHost && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-900/40 bg-stone-900/60 px-3.5 py-2.5 text-xs text-stone-300">
          <label className="flex cursor-pointer items-center gap-2.5">
            <input
              type="checkbox"
              checked={room.fillWithAi}
              onChange={(e) => onToggleAiFill(e.target.checked)}
              className="h-4 w-4 rounded border-amber-600/60 bg-stone-900 text-amber-600 focus:ring-0"
            />
            <span>Boş koltukları Tengrî Yapay Zekası doldursun ({maxSeatsInRoom} kişiye tamamla)</span>
          </label>
          {room.fillWithAi && onShuffleRoomAi && (
            <button
              type="button"
              onClick={onShuffleRoomAi}
              className="press-feedback flex items-center gap-1.5 rounded-lg border border-cyan-500/50 bg-cyan-950/55 px-3 py-1.5 font-cinzel text-[11px] font-bold text-cyan-200 hover:bg-cyan-900/65"
            >
              <Dices className="h-3.5 w-3.5" /> YZ Rakipleri Değiştir
            </button>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {isHost ? (
          <button
            type="button"
            disabled={!room.fillWithAi && occupiedCount < 2}
            onClick={onStartMultiplayer}
            className="amber-gradient-btn press-feedback flex min-w-[200px] flex-1 items-center justify-center gap-2 rounded-xl py-3 font-cinzel text-sm font-bold tracking-wider text-black shadow-lg disabled:cursor-not-allowed disabled:opacity-45 gold-glow-hover"
          >
            <Play className="h-4 w-4" />
            SEFERİ BAŞLAT ({occupiedCount} KİŞİ
            {room.fillWithAi && occupiedCount < maxSeatsInRoom ? ` + ${maxSeatsInRoom - occupiedCount} YZ` : ""})
          </button>
        ) : (
          <div className="flex min-w-[200px] flex-1 items-center justify-center rounded-xl border border-amber-600/30 bg-stone-900/70 px-4 py-3 font-cinzel text-xs text-amber-200">
            Oda kurucusunun seferi başlatması bekleniyor...
          </div>
        )}

        <button
          type="button"
          onClick={onLeaveRoom}
          className="press-feedback flex items-center justify-center gap-1.5 rounded-xl border border-red-700/50 bg-red-950/60 px-4 py-3 font-cinzel text-xs font-bold text-red-200 hover:bg-red-900/75"
        >
          <LogOut className="h-4 w-4" /> LOBİDEN AYRIL
        </button>
      </div>
    </section>
  );
}
