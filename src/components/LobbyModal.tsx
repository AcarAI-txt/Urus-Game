import { useState } from "react";
import { Bot, Check, Copy, Dices, Globe, LogOut, Play, RefreshCw, ShieldAlert, Sparkles, Swords, Users, X } from "lucide-react";
import { AI_ROSTER, pickRandomAiProfiles } from "../aiEngine";
import { getAvatarById, TURKISH_AVATARS } from "../avatarsData";
import { pickRandomKhanName, validatePlayerName } from "../nameFilter";
import type { GameMode, PublicLobbySummary, RoomInfo } from "../multiplayer";
import { AvatarPickerModal } from "./AvatarPickerModal";
import type { CapacityOption, CreateRoomOptions } from "./HomeScreen";

interface LobbyModalProps {
  initialName: string;
  selectedAvatarId?: string;
  onChangeAvatar?: (avatarId: string) => void;
  initialMode: "ai" | "multi";
  wsUrl: string;
  onChangeWsUrl: (url: string) => void;
  connected: boolean;
  connecting: boolean;
  errorMsg: string | null;
  room: RoomInfo | null;
  mySeat: number | null;
  publicLobbies: PublicLobbySummary[];
  onRefreshLobbies: () => void;
  onCreateRoom: (opts: CreateRoomOptions) => void;
  onJoinRoom: (code: string, playerName: string, avatarId?: string) => void;
  onSpectateRoom?: (code: string) => void;
  onToggleAiFill: (fillWithAi: boolean) => void;
  onShuffleRoomAi?: () => void;
  onStartMultiplayer: () => void;
  onLeaveRoom: () => void;
  onStartAiSolo: (playerName: string, selectedAiIds?: string[], avatarId?: string) => void;
  onReturnHome?: () => void;
  onClose: () => void;
}

const SEAT_COLORS = [
  "oklch(0.62 0.24 25)",
  "oklch(0.72 0.19 155)",
  "oklch(0.65 0.22 255)",
  "oklch(0.78 0.18 85)",
  "oklch(0.68 0.22 305)",
];

const SEAT_AI_DEFAULTS = ["Börü Han", "Tomris Hatun", "Alp Er Tunga", "Bilge Kağan", "Mete Han"];

export function LobbyModal({
  initialName,
  selectedAvatarId = "bilge-kagan",
  onChangeAvatar,
  initialMode,
  wsUrl,
  onChangeWsUrl,
  connected,
  connecting,
  errorMsg,
  room,
  mySeat,
  publicLobbies,
  onRefreshLobbies,
  onCreateRoom,
  onJoinRoom,
  onSpectateRoom,
  onToggleAiFill,
  onShuffleRoomAi,
  onStartMultiplayer,
  onLeaveRoom,
  onStartAiSolo,
  onReturnHome,
  onClose,
}: LobbyModalProps) {
  const [tab, setTab] = useState<"ai" | "multi">(room ? "multi" : initialMode);
  const [name, setName] = useState(initialName || "Bilge Kağan");
  const [joinCode, setJoinCode] = useState("");
  const [roomMode, setRoomMode] = useState<GameMode>("normal");
  const [capacity, setCapacity] = useState<CapacityOption>(4);
  const [isPublic, setIsPublic] = useState(true);
  const [fillWithAi, setFillWithAi] = useState(true);
  const [copied, setCopied] = useState(false);
  const [showServerCfg, setShowServerCfg] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const activeAvatar = getAvatarById(selectedAvatarId);

  const nameCheck = validatePlayerName(name);
  const isHost = room !== null && mySeat === room.hostSeat;
  const maxSeatsInRoom = room?.maxPlayers ?? 4;
  const visibleSeats = room ? room.seats.slice(0, maxSeatsInRoom) : [];
  const occupiedCount = visibleSeats.filter((s) => s.occupied).length;

  const handleRandomName = () => {
    setName(pickRandomKhanName([name]));
  };

  const handleCopyCode = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Sefer Modu ve Çok Oyunculu Lobi"
    >
      <div className="relative flex max-h-[92dvh] w-full max-w-lg flex-col gap-3 overflow-y-auto rounded-xl border-2 border-amber-500/70 bg-gradient-to-b from-[#1e150e] via-[#130d09] to-[#0a0705] p-4 sm:p-5 text-parchment shadow-[0_0_50px_rgba(0,0,0,0.95)]">
        <div className="flex items-center justify-between border-b border-amber-500/25 pb-2">
          <div className="flex items-center gap-2">
            <Swords className="h-5 w-5 text-gold" />
            <h2 className="font-display text-base sm:text-lg font-bold tracking-[0.16em] text-gold uppercase">
              Oyun Modu & Lobi
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            {onReturnHome && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReturnHome();
                }}
                className="btn-rune px-2.5 py-1 text-[0.68rem]"
              >
                Ana Menü
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="btn-rune px-2 py-1 text-xs"
              aria-label="Kapat"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mod Seçimi (Odada değilken değiştirilebilir) */}
        {!room && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTab("ai")}
              className={`btn-rune py-2 text-xs sm:text-sm ${tab === "ai" ? "btn-selected border-amber-400" : "opacity-75"}`}
            >
              <Bot className="h-4 w-4" /> Yapay Zeka (1v3)
            </button>
            <button
              type="button"
              onClick={() => setTab("multi")}
              className={`btn-rune py-2 text-xs sm:text-sm ${tab === "multi" ? "btn-selected border-amber-400" : "opacity-75"}`}
            >
              <Users className="h-4 w-4" /> Çok Oyunculu
            </button>
          </div>
        )}

        {/* Takma Ad + Avatar Seçimi + Rastgele İsim */}
        {!room && (
          <div className="rounded-lg border border-amber-500/30 bg-black/45 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <label className="font-display text-xs tracking-wider text-gold uppercase">
                Kağan Takma Adın & Avatar
              </label>
              <button
                type="button"
                onClick={() => setShowAvatarPicker(true)}
                className="flex items-center gap-1.5 rounded border border-amber-500/50 bg-stone-900 px-2 py-1 text-[11px] font-semibold text-amber-200 hover:border-amber-300"
              >
                <img src={activeAvatar.img} alt={activeAvatar.name} className="h-5 w-5 rounded object-cover object-top" />
                {activeAvatar.name} ({TURKISH_AVATARS.length})
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={name}
                maxLength={18}
                onChange={(e) => setName(e.target.value)}
                placeholder="Örn: Kürşad, Gökçe..."
                style={{ backgroundColor: "#0c0a09", color: "#ffffff" }}
                className="min-w-0 flex-1 rounded border border-amber-500/45 bg-stone-950 px-3 py-2 text-sm text-white placeholder:text-stone-500 focus:border-amber-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleRandomName}
                className="btn-rune shrink-0 px-3 py-2 text-xs"
                title="Rastgele Temiz Kağan İsmi Seç"
              >
                <Dices className="h-4 w-4" /> Rastgele
              </button>
            </div>
            {!nameCheck.ok ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-400">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                {nameCheck.error}
              </p>
            ) : (
              <p className="mt-1.5 flex items-center gap-1.5 text-[0.68rem] text-emerald-300/90">
                <Sparkles className="h-3 w-3 shrink-0" />
                Hazır isim: <strong className="text-gold">{nameCheck.name}</strong> (Argo ve uygunsuz isim filtresi aktif)
              </p>
            )}
          </div>
        )}

        {/* TEK KİŞİLİK YAPAY ZEKA MODU */}
        {!room && tab === "ai" && (
          <div className="flex flex-col gap-3 rounded-lg border border-amber-500/25 bg-black/35 p-3">
            <p className="text-xs leading-relaxed text-parchment/90">
              {AI_ROSTER.length} Türk liderinden rastgele <strong className="text-gold">3 gizemli Yapay Zeka Kağanına</strong> karşı hemen sefere çıkarsın — her birinin stratejisi oyun içinde açığa çıkar.
            </p>
            <button
              type="button"
              disabled={!nameCheck.ok}
              onClick={() => {
                if (!nameCheck.ok) return;
                const picks = pickRandomAiProfiles(3, [selectedAvatarId]).map((p) => p.id);
                onStartAiSolo(nameCheck.name, picks, selectedAvatarId);
              }}
              className="btn-rune w-full py-2.5 text-sm font-bold"
            >
              <Play className="h-4 w-4" /> Rastgele 3 YZ'ye Karşı Başlat
            </button>
          </div>
        )}

        {/* ÇOK OYUNCULU MOD (ODA KUR / AÇIK LOBİLER / KODLA KATIL) */}
        {!room && tab === "multi" && (
          <div className="flex flex-col gap-3">
            {publicLobbies.length > 0 && (
              <div className="flex flex-col gap-2 rounded-lg border border-amber-500/30 bg-black/45 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-display text-xs tracking-wider text-gold uppercase">Açık Lobiler ({publicLobbies.length})</span>
                  <button type="button" onClick={onRefreshLobbies} className="btn-rune px-2 py-0.5 text-[0.65rem]">
                    <RefreshCw className="h-3 w-3" /> Yenile
                  </button>
                </div>
                <div className="flex max-h-36 flex-col gap-1.5 overflow-y-auto">
                  {publicLobbies.map((item) => (
                    <div key={item.code} className="flex items-center justify-between gap-2 rounded border border-amber-500/25 bg-stone-950/75 px-2.5 py-1.5 text-xs">
                      <div className="min-w-0 flex-1 truncate">
                        <span className="font-bold text-gold">{item.title || item.hostName}</span>{" "}
                        <span className="text-[0.65rem] text-amber-200/80">[{item.mode === "ranked" ? "Dereceli" : "Normal"}]</span>{" "}
                        <span className="text-[0.65rem] text-muted-foreground">{item.playerCount}/{item.maxPlayers}</span>
                        {item.started && (
                          <span className="ml-1.5 rounded bg-emerald-950/90 px-1 py-0.5 text-[0.6rem] font-bold text-emerald-300 border border-emerald-500/40">
                            CANLI
                          </span>
                        )}
                      </div>
                      {item.started ? (
                        <button
                          type="button"
                          disabled={connecting || !onSpectateRoom}
                          onClick={() => onSpectateRoom?.(item.code)}
                          className="rounded border border-sky-400/65 bg-sky-950/85 px-2.5 py-1 text-[0.68rem] font-bold text-sky-100 hover:bg-sky-900 disabled:opacity-45"
                        >
                          👁️ İzle
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!nameCheck.ok || connecting}
                          onClick={() => nameCheck.ok && onJoinRoom(item.code, nameCheck.name)}
                          className="btn-rune px-2.5 py-1 text-[0.68rem]"
                        >
                          Katıl
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2.5 rounded-lg border border-amber-500/30 bg-black/40 p-3">
              <div className="flex items-center justify-between">
                <span className="font-display text-xs tracking-wider text-gold uppercase">Yeni Oda Kur</span>
                <span className={`text-[0.65rem] ${connected ? "text-emerald-300" : connecting ? "text-amber-300" : "text-stone-400"}`}>
                  {connected ? "● Sunucuya Bağlı" : connecting ? "● Bağlanıyor..." : "○ Çevrimdışı"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setRoomMode("normal");
                    setFillWithAi(true);
                  }}
                  className={`rounded border py-1.5 text-xs font-semibold ${
                    roomMode === "normal" ? "border-sky-400 bg-sky-950/55 text-sky-100" : "border-amber-500/25 bg-black/40 text-parchment/75"
                  }`}
                >
                  Normal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRoomMode("ranked");
                    setFillWithAi(false);
                  }}
                  className={`rounded border py-1.5 text-xs font-semibold ${
                    roomMode === "ranked" ? "border-amber-400 bg-amber-500/20 text-gold" : "border-amber-500/25 bg-black/40 text-parchment/75"
                  }`}
                >
                  Dereceli
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {([3, 4, 5] as CapacityOption[]).map((cap) => (
                  <button
                    key={cap}
                    type="button"
                    onClick={() => setCapacity(cap)}
                    className={`rounded border py-1 text-xs font-semibold ${
                      capacity === cap ? "border-amber-400 bg-amber-950/70 text-gold" : "border-amber-500/25 bg-black/40 text-parchment/75"
                    }`}
                  >
                    {cap} Kişilik
                  </button>
                ))}
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-parchment/90">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="h-4 w-4 accent-amber-500"
                />
                Açık lobi listesinde herkese göster
              </label>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-parchment/90">
                <input
                  type="checkbox"
                  checked={fillWithAi}
                  onChange={(e) => setFillWithAi(e.target.checked)}
                  className="h-4 w-4 accent-amber-500"
                />
                Boş kalan koltukları Tengri Yapay Zekası doldursun
              </label>

              <button
                type="button"
                disabled={!nameCheck.ok || connecting}
                onClick={() =>
                  nameCheck.ok &&
                  onCreateRoom({
                    playerName: nameCheck.name,
                    fillWithAi,
                    mode: roomMode,
                    isPublic,
                    maxPlayers: capacity,
                  })
                }
                className="btn-rune w-full py-2 text-xs sm:text-sm font-bold"
              >
                <Users className="h-4 w-4" /> Oda Kur ({capacity} Kişilik)
              </button>
            </div>

            <div className="flex flex-col gap-2 rounded-lg border border-amber-500/30 bg-black/40 p-3">
              <span className="font-display text-xs tracking-wider text-gold uppercase">Var Olan Odaya Katıl</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinCode}
                  maxLength={6}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                  placeholder="ODA KODU (ÖRN: A7K9P2)"
                  className="min-w-0 flex-1 rounded border border-amber-500/45 bg-stone-950/90 px-3 py-2 font-display text-sm tracking-widest text-gold uppercase placeholder:text-stone-500 focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!nameCheck.ok || joinCode.trim().length < 4 || connecting}
                  onClick={() => nameCheck.ok && onJoinRoom(joinCode.trim(), nameCheck.name)}
                  className="btn-rune shrink-0 px-4 py-2 text-xs sm:text-sm"
                >
                  Katıl
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowServerCfg((v) => !v)}
              className="self-start text-[0.68rem] text-amber-300/80 underline hover:text-gold"
            >
              <Globe className="mr-1 inline h-3 w-3" />
              {showServerCfg ? "Sunucu ayarını gizle" : "Sunucu adresi ayarı (Android / Uzak Sunucu)"}
            </button>

            {showServerCfg && (
              <div className="rounded border border-amber-500/25 bg-black/50 p-2.5 text-xs">
                <label className="mb-1 block text-[0.68rem] text-muted-foreground">
                  WebSocket Sunucu URL (`ws://...` veya `wss://...`)
                </label>
                <input
                  type="text"
                  value={wsUrl}
                  onChange={(e) => onChangeWsUrl(e.target.value)}
                  className="w-full rounded border border-amber-500/35 bg-stone-950 px-2 py-1.5 text-xs text-parchment focus:border-amber-400 focus:outline-none"
                />
              </div>
            )}
          </div>
        )}

        {/* AKTİF ODA BEKLEME EKRANI */}
        {room && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between rounded-lg border border-amber-400/55 bg-amber-950/35 px-3 py-2.5">
              <div>
                <div className="flex items-center gap-2 text-[0.65rem] tracking-wider text-amber-200/80 uppercase">
                  <span>{room.title || "Oda Kodu"}</span>
                  <span className="rounded bg-black/50 px-1.5 py-0.5 text-[0.6rem] text-gold">
                    {room.mode === "ranked" ? "Dereceli" : "Normal"} · {maxSeatsInRoom} Kişi
                  </span>
                </div>
                <div className="font-display text-2xl font-bold tracking-[0.24em] text-gold">{room.code}</div>
              </div>
              <button type="button" onClick={handleCopyCode} className="btn-rune px-3 py-1.5 text-xs">
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Kopyalandı" : "Kodu Kopyala"}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {visibleSeats.map((s) => {
                const isMe = s.seat === mySeat;
                const isRoomHost = s.seat === room.hostSeat;
                const willBeAi = !s.occupied && room.fillWithAi;
                const label = s.occupied
                  ? s.name
                  : willBeAi
                    ? `${s.aiName ?? SEAT_AI_DEFAULTS[s.seat]} (YZ)`
                    : "Oyuncu Bekleniyor...";
                return (
                  <div
                    key={s.seat}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 ${
                      s.occupied
                        ? "border-amber-400/60 bg-black/55"
                        : "border-amber-500/20 bg-black/30 opacity-90"
                    }`}
                  >
                    <span
                      className="h-3 w-3 shrink-0 rounded-full border border-white/70"
                      style={{ background: SEAT_COLORS[s.seat] }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-display text-xs font-bold text-parchment">{label}</div>
                      <div className="flex gap-1 text-[0.58rem] text-muted-foreground">
                        {isMe && <span className="font-semibold text-emerald-300">SEN</span>}
                        {isRoomHost && <span className="text-gold">· Oda Kurucusu</span>}
                        {s.occupied && s.online === false && <span className="text-amber-300">· Bağlanıyor (2 dk)</span>}
                        {willBeAi && (
                          <span className="inline-flex items-center gap-1 text-stone-200">
                            <span className="h-1.5 w-1.5 rounded-full" style={{ background: s.aiDotColor ?? "#06b6d4" }} />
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
              <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-amber-500/20 bg-black/35 px-2.5 py-2 text-xs text-parchment/90">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={room.fillWithAi}
                    onChange={(e) => onToggleAiFill(e.target.checked)}
                    className="h-4 w-4 accent-amber-500"
                  />
                  Boş koltukları Yapay Zeka doldursun
                </label>
                {room.fillWithAi && onShuffleRoomAi && (
                  <button
                    type="button"
                    onClick={onShuffleRoomAi}
                    className="btn-rune px-2 py-1 text-[0.65rem]"
                  >
                    <Dices className="h-3.5 w-3.5" /> YZ Değiştir
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {isHost ? (
                <button
                  type="button"
                  disabled={!room.fillWithAi && occupiedCount < 2}
                  onClick={onStartMultiplayer}
                  className="btn-rune flex-1 py-2.5 text-sm font-bold"
                >
                  <Play className="h-4 w-4" /> Seferi Başlat ({occupiedCount} Kişi{room.fillWithAi && occupiedCount < maxSeatsInRoom ? ` + ${maxSeatsInRoom - occupiedCount} YZ` : ""})
                </button>
              ) : (
                <div className="flex flex-1 items-center justify-center rounded border border-amber-500/30 bg-black/45 px-3 py-2 text-xs text-amber-200">
                  Oda kurucusunun oyunu başlatması bekleniyor...
                </div>
              )}

              <button type="button" onClick={onLeaveRoom} className="btn-rune btn-blood px-3 py-2 text-xs">
                <LogOut className="h-4 w-4" /> Ayrıl
              </button>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="rounded border border-rose-500/60 bg-rose-950/60 px-3 py-2 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}
      </div>
      {showAvatarPicker && (
        <AvatarPickerModal
          selectedId={selectedAvatarId}
          onSelect={(avId) => onChangeAvatar?.(avId)}
          onClose={() => setShowAvatarPicker(false)}
        />
      )}
    </div>
  );
}
