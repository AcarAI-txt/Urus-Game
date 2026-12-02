import { useState } from "react";
import {
  BarChart3,
  Bot,
  Check,
  Copy,
  Crown,
  Dices,
  Globe,
  Layers,
  Lock,
  LogOut,
  Play,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import { AI_PROFILE_BY_ID, AI_ROSTER, DOCTRINE_COLORS, pickRandomAiProfiles, type AiDoctrine } from "../aiEngine";
import { getAvatarById, getSeatAvatar, TURKISH_AVATARS } from "../avatarsData";
import { pickRandomKhanName, validatePlayerName } from "../nameFilter";
import { getAudioPrefs, setAudioMuted, setMusicVolume, setSfxVolume, type AudioPrefs } from "../sound";
import type { GameMode, PublicLobbySummary, RoomInfo } from "../multiplayer";
import { AvatarPickerModal } from "./AvatarPickerModal";

export type HomeTab = "lobbies" | "ranked" | "ai" | "shop";
export type CapacityOption = 3 | 4 | 5;

export interface CreateRoomOptions {
  playerName: string;
  avatarId?: string;
  fillWithAi: boolean;
  mode: GameMode;
  isPublic: boolean;
  maxPlayers: CapacityOption;
  title?: string;
}

interface HomeScreenProps {
  initialName: string;
  selectedAvatarId: string;
  onChangeAvatar: (avatarId: string) => void;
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
  onQuickMatch: (playerName: string, mode: GameMode, maxPlayers?: CapacityOption, avatarId?: string) => void;
  onToggleAiFill: (fillWithAi: boolean) => void;
  onShuffleRoomAi?: () => void;
  onStartMultiplayer: () => void;
  onLeaveRoom: () => void;
  onStartAiSolo: (playerName: string, selectedAiIds?: string[], avatarId?: string) => void;
  onOpenCatalog?: () => void;
}

const SEAT_COLORS = [
  "oklch(0.62 0.24 25)",
  "oklch(0.72 0.19 155)",
  "oklch(0.65 0.22 255)",
  "oklch(0.78 0.18 85)",
  "oklch(0.68 0.22 305)",
];

const SEAT_AI_DEFAULTS = ["Börü Han", "Tomris Hatun", "Alp Er Tunga", "Bilge Kağan", "Mete Han"];

const SHOP_PREVIEW_ITEMS = [
  {
    id: "skin-altin-kurt",
    title: "Altın Bozkurt Piyon Seti",
    category: "Savaşçı Figürü",
    price: "1.200 Kut Akçesi",
    desc: "Haritada parlayan altın zırhlı özel Türk beyi savaşçı figürleri.",
  },
  {
    id: "board-otuken",
    title: "Ötüken Gece Tahtası",
    category: "Harita Teması",
    price: "1.800 Kut Akçesi",
    desc: "Ay ışığında parlayan taş oymalar ve köz bozkır haritası.",
  },
  {
    id: "dice-yildirim",
    title: "Kızıl Şimşek Zarları",
    category: "Zar Efekti",
    price: "750 Kut Akçesi",
    desc: "Akın düellolarında kıvılcım saçan çift zar efekti.",
  },
  {
    id: "frame-baskagan",
    title: "Başkağan Otağı Çerçevesi",
    category: "Zırh & Unvan",
    price: "950 Kut Akçesi",
    desc: "Lobide ve sıralamada altın tuğ çerçevesi görünümü.",
  },
];

function readLocalStats(): { games: number; wins: number; holyCaptures: number } {
  try {
    const raw = localStorage.getItem("urus_stats_v1");
    if (!raw) return { games: 0, wins: 0, holyCaptures: 0 };
    const parsed = JSON.parse(raw) as Partial<{ games: number; wins: number; holyCaptures: number }>;
    return {
      games: Number(parsed.games || 0),
      wins: Number(parsed.wins || 0),
      holyCaptures: Number(parsed.holyCaptures || 0),
    };
  } catch {
    return { games: 0, wins: 0, holyCaptures: 0 };
  }
}

export function HomeScreen({
  initialName,
  selectedAvatarId,
  onChangeAvatar,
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
  onQuickMatch,
  onToggleAiFill,
  onShuffleRoomAi,
  onStartMultiplayer,
  onLeaveRoom,
  onStartAiSolo,
  onOpenCatalog,
}: HomeScreenProps) {
  const [tab, setTab] = useState<HomeTab>("lobbies");
  const [name, setName] = useState(initialName || "Bilge Kağan");
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [selectedAiIds, setSelectedAiIds] = useState<string[]>(["boru-han", "tomris-hatun", "alp-er-tunga"]);
  const [aiDoctrineFilter, setAiDoctrineFilter] = useState<"all" | AiDoctrine>("all");
  const myAvatar = getAvatarById(selectedAvatarId);
  const toggleAiSelection = (aiId: string) => {
    setSelectedAiIds((prev) => {
      if (prev.includes(aiId)) {
        return prev;
      }
      return [...prev.slice(1), aiId];
    });
  };
  const randomizeAiOpponents = () => {
    const picks = pickRandomAiProfiles(3, [selectedAvatarId]);
    if (picks.length === 3) setSelectedAiIds(picks.map((p) => p.id));
  };
  const [lobbyFilter, setLobbyFilter] = useState<"all" | GameMode | "live">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [createMode, setCreateMode] = useState<GameMode>("normal");
  const [lobbyTitle, setLobbyTitle] = useState("");
  const [capacity, setCapacity] = useState<CapacityOption>(4);
  const [createPublic, setCreatePublic] = useState(true);
  const [createFillAi, setCreateFillAi] = useState(true);
  const [joinCode, setJoinCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [showServerCfg, setShowServerCfg] = useState(false);
  const [showAudioCfg, setShowAudioCfg] = useState(false);
  const [audioPrefs, setAudioPrefs] = useState<AudioPrefs>(() => getAudioPrefs());
  const [infoPopup, setInfoPopup] = useState<"leaderboard" | "howto" | "rules" | null>(null);

  const stats = readLocalStats();
  const winRate = stats.games > 0 ? Math.round((stats.wins / stats.games) * 100) : 0;

  const nameCheck = validatePlayerName(name);
  const isHost = room !== null && mySeat === room.hostSeat;
  const maxSeatsInRoom = room?.maxPlayers ?? 4;
  const visibleSeats = room ? room.seats.slice(0, maxSeatsInRoom) : [];
  const occupiedCount = visibleSeats.filter((s) => s.occupied).length;

  const normalLobbies = publicLobbies.filter((r) => r.mode === "normal" && !r.started);
  const rankedLobbies = publicLobbies.filter((r) => r.mode === "ranked" && !r.started);
  const liveLobbies = publicLobbies.filter((r) => r.started);
  const filteredLobbies = publicLobbies.filter((r) => {
    if (lobbyFilter === "live") {
      if (!r.started) return false;
    } else if (lobbyFilter !== "all" && r.mode !== lobbyFilter) {
      return false;
    }
    const q = searchQuery.trim().toLocaleLowerCase("tr-TR");
    if (!q) return true;
    const label = `${r.title ?? ""} ${r.hostName} ${r.code}`.toLocaleLowerCase("tr-TR");
    return label.includes(q);
  });

  const resolvedLobbyTitle = lobbyTitle.trim() || `${nameCheck.ok ? nameCheck.name : "Kağan"}'ın Zafer Seferi`;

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
      className="fixed inset-0 z-30 overflow-y-auto bg-black text-stone-200 font-sans select-none"
      role="main"
      aria-label="URUŞ Ana Giriş Ekranı"
    >
      {/* Sinematik Bozkır Gökyüzü Arka Planı */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <img
          src="/bg-steppe.jpg"
          alt="URUŞ Kadim Bozkır Arka Planı"
          className="h-full w-full scale-105 object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/75 to-stone-950/45 mix-blend-multiply" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_transparent,_rgba(12,10,9,0.68)_55%,_rgba(0,0,0,0.92)_100%)]" />
      </div>

      {/* Ana Konteyner */}
      <div className="relative z-10 mx-auto flex min-h-full max-w-[1640px] flex-col justify-between gap-3.5 p-3 md:p-5">
        <div className="flex flex-col gap-3.5">
          {/* ÜST BAŞLIK (TopHeader) */}
          <header className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-stone-950/85 px-4 py-3 backdrop-blur-md gilded-border">
            <div className="flex items-center gap-3.5">
              <div className="relative flex h-12 w-12 items-center justify-center rounded border border-amber-500/50 bg-gradient-to-b from-stone-900 to-black shadow-inner-carved">
                <svg
                  className="h-7 w-7 text-tengri-gold drop-shadow-[0_0_8px_rgba(230,190,101,0.6)]"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.8"
                  viewBox="0 0 24 24"
                >
                  <polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5" />
                  <line x1="13" x2="19" y1="19" y2="13" />
                  <line x1="16" x2="20" y1="16" y2="20" />
                  <line x1="19" x2="21" y1="21" y2="19" />
                  <polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5" />
                  <line x1="5" x2="9" y1="14" y2="18" />
                  <line x1="7" x2="4" y1="17" y2="20" />
                  <line x1="3" x2="5" y1="19" y2="21" />
                </svg>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-cinzelDeco text-2xl font-extrabold tracking-widest gold-gradient-text drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] md:text-3xl">
                    URUŞ
                  </h1>
                  <span
                    className="rounded border border-amber-500/40 bg-amber-950/40 px-2 py-0.5 text-xs tracking-wider text-amber-300"
                    style={{ fontFamily: "'Noto Sans Old Turkic', Cinzel, serif" }}
                    title="Orhun Damgası: URUŞ"
                  >
                    𐰆𐰺𐰆𐱁
                  </span>
                </div>
                <p className="font-marcellus text-[11px] tracking-wider text-amber-200/80 uppercase">
                  BOZKIRIN CANLI TAHTI • 4 KUTSAL ŞEHİR ZAFERİ
                </p>
              </div>
            </div>

            {/* Ağ ve Canlı Sunucu Durumu */}
            <div
              className={`hidden xl:flex items-center gap-2.5 rounded-full border px-4 py-1.5 text-xs ${
                connected
                  ? "border-emerald-500/35 bg-emerald-950/45 text-emerald-300"
                  : connecting
                    ? "border-amber-500/35 bg-amber-950/45 text-amber-300"
                    : "border-rose-500/35 bg-rose-950/45 text-rose-300"
              }`}
            >
              <span className="relative flex h-2.5 w-2.5">
                {connected && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                    connected ? "bg-emerald-500" : connecting ? "bg-amber-400 animate-pulse" : "bg-rose-500"
                  }`}
                />
              </span>
              <span className="font-medium tracking-wide">
                {connected
                  ? `SUNUCU ÇEVRİMİÇİ • ÖTÜKEN-1 • ${publicLobbies.length} AÇIK LOBİ`
                  : connecting
                    ? "SUNUCUYA BAĞLANIYOR..."
                    : "SUNUCU ÇEVRİMDIŞI"}
              </span>
            </div>

            {/* Üst Sağ Aksiyon Butonları */}
            <div className="flex flex-wrap items-center gap-2 md:gap-2.5">
              {onOpenCatalog && (
                <button
                  type="button"
                  onClick={onOpenCatalog}
                  className="flex items-center gap-2 rounded bg-stone-900/90 px-3.5 py-1.5 font-cinzel text-xs font-semibold tracking-wider text-amber-100 transition hover:bg-stone-800 hover:text-white gilded-border gold-glow-hover"
                >
                  <Layers className="h-4 w-4 text-tengri-gold" />
                  KART KATALOĞU
                </button>
              )}

              <button
                type="button"
                onClick={() => setInfoPopup("leaderboard")}
                className="flex items-center gap-2 rounded bg-stone-900/90 px-3.5 py-1.5 font-cinzel text-xs font-semibold tracking-wider text-amber-100 transition hover:bg-stone-800 hover:text-white gilded-border gold-glow-hover"
              >
                <BarChart3 className="h-4 w-4 text-tengri-gold" />
                BOZKIR SIRALAMASI
              </button>

              <button
                type="button"
                onClick={() => setShowAudioCfg((v) => !v)}
                className={`flex items-center gap-1.5 rounded px-2.5 py-2 text-xs font-cinzel font-semibold transition gilded-border ${
                  audioPrefs.muted
                    ? "bg-red-950/50 text-red-200 border-red-700/50"
                    : "bg-stone-900/90 text-amber-200 hover:bg-stone-800 hover:text-amber-100"
                }`}
                title="Müzik ve Efekt Ses Ayarları"
                aria-label="Ses Ayarları"
              >
                {audioPrefs.muted ? <VolumeX className="h-4 w-4 text-rose-300" /> : <Volume2 className="h-4 w-4 text-tengri-gold" />}
                <span className="hidden sm:inline">{audioPrefs.muted ? "SESSİZ" : `SES %${Math.round(audioPrefs.musicVolume * 100)}`}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowServerCfg((v) => !v)}
                className="rounded bg-stone-900/90 p-2 text-amber-200/80 transition hover:bg-stone-800 hover:text-amber-100 gilded-border"
                title="Sunucu / Ayarlar"
                aria-label="Sunucu Ayarları"
              >
                <Settings className="h-4 w-4" />
              </button>

              {room && (
                <button
                  type="button"
                  onClick={onLeaveRoom}
                  className="rounded border border-red-700/50 bg-red-950/50 px-3 py-1.5 font-cinzel text-xs font-semibold text-red-200 transition hover:bg-red-900/70"
                >
                  ÇIKIŞ
                </button>
              )}
            </div>
          </header>

          {/* Ses ve Müzik Ayar Çubuğu */}
          {showAudioCfg && (
            <div className="rounded-lg bg-stone-950/90 p-3.5 text-xs gilded-border">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-cinzel font-semibold tracking-wider text-amber-300">
                  {audioPrefs.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />} LOBİ SAVAŞ MÜZİĞİ &amp; SES AYARLARI
                </span>
                <button
                  type="button"
                  onClick={() => setAudioPrefs(setAudioMuted(!audioPrefs.muted))}
                  className={`rounded border px-3 py-1 font-cinzel text-[11px] font-bold transition ${
                    audioPrefs.muted
                      ? "border-emerald-500/50 bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900/60"
                      : "border-red-600/50 bg-red-950/50 text-red-200 hover:bg-red-900/60"
                  }`}
                >
                  {audioPrefs.muted ? "SESİ AÇ" : "TÜMÜNÜ SESSİZE AL"}
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 rounded border border-amber-900/35 bg-stone-900/70 px-3 py-2">
                  <div className="flex items-center justify-between font-cinzel text-[11px] text-amber-200">
                    <span>🥁 Savaş Müziği</span>
                    <span className="font-bold text-amber-300">%{Math.round(audioPrefs.musicVolume * 100)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(audioPrefs.musicVolume * 100)}
                    onChange={(e) => setAudioPrefs(setMusicVolume(Number(e.target.value) / 100))}
                    className="h-1.5 w-full cursor-pointer accent-amber-400"
                  />
                </label>

                <label className="flex flex-col gap-1.5 rounded border border-amber-900/35 bg-stone-900/70 px-3 py-2">
                  <div className="flex items-center justify-between font-cinzel text-[11px] text-amber-200">
                    <span>🎲 Zar &amp; Hamle Efektleri</span>
                    <span className="font-bold text-amber-300">%{Math.round(audioPrefs.sfxVolume * 100)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(audioPrefs.sfxVolume * 100)}
                    onChange={(e) => setAudioPrefs(setSfxVolume(Number(e.target.value) / 100))}
                    className="h-1.5 w-full cursor-pointer accent-amber-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Sunucu Adresi Ayar Çubuğu */}
          {showServerCfg && (
            <div className="rounded-lg bg-stone-950/90 p-3 text-xs gilded-border">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-cinzel font-semibold tracking-wider text-amber-300">
                  <Globe className="h-3.5 w-3.5" /> SUNUCU ADRESİ (WSS / WS)
                </span>
                <span className="text-[11px] text-stone-400">
                  Railway / Render sunucu adresini (`wss://.../ws`) Android veya uzak bağlantı için buraya kaydedebilirsin.
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={wsUrl}
                  onChange={(e) => onChangeWsUrl(e.target.value)}
                  placeholder="wss://sunucu-adresin/ws"
                  className="min-w-[220px] flex-1 rounded border border-amber-600/45 bg-stone-900 px-3 py-1.5 text-xs text-amber-100 focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={onRefreshLobbies}
                  className="flex items-center gap-1.5 rounded border border-amber-500/50 bg-amber-950/60 px-3 py-1.5 font-cinzel text-xs font-semibold text-amber-200 hover:bg-amber-900/60"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> BAĞLAN & YENİLE
                </button>
              </div>
            </div>
          )}

          {/* KAĞAN PROFİL ÇUBUĞU */}
          {!room && (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-stone-950/85 p-3 backdrop-blur-md gilded-border">
              <div className="flex min-w-[260px] flex-1 flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowAvatarPicker(true)}
                  className="group flex items-center gap-2 rounded-lg border border-amber-500/55 bg-stone-900/90 px-2.5 py-1.5 text-left transition hover:border-amber-300 gold-glow-hover"
                  title="36 Türk Lideri & Savaşçısı arasından avatar seç"
                >
                  <img
                    src={myAvatar.img}
                    alt={myAvatar.name}
                    className="h-9 w-9 shrink-0 rounded border border-amber-400/70 object-cover object-top"
                  />
                  <div className="min-w-0">
                    <div className="text-[10px] font-cinzel font-bold text-amber-300 uppercase">AVATAR ({TURKISH_AVATARS.length})</div>
                    <div className="max-w-[105px] truncate text-xs font-semibold text-amber-100">{myAvatar.name}</div>
                  </div>
                </button>

                <label
                  htmlFor="kagan-name-input"
                  className="whitespace-nowrap font-cinzel text-xs font-bold tracking-wider text-amber-300"
                >
                  KAĞAN TAKMA ADIN:
                </label>
                <div className="relative min-w-[190px] max-w-md flex-1">
                  <input
                    id="kagan-name-input"
                    type="text"
                    maxLength={18}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Örn: Bilge Kağan"
                    style={{ backgroundColor: "#0c0a09", color: "#ffffff" }}
                    className="w-full rounded border border-amber-600/60 bg-stone-950 py-1.5 pl-3.5 pr-28 font-cinzel text-sm tracking-wide text-white placeholder-stone-500 shadow-inner focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
                  />
                  {nameCheck.ok ? (
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-cinzel text-[11px] font-semibold text-amber-500">
                      ✓ KAYDEDİLDİ
                    </span>
                  ) : (
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-cinzel text-[11px] font-semibold text-rose-400">
                      ! GEÇERSİZ
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setName(pickRandomKhanName([name]))}
                  className="flex items-center gap-1.5 rounded border border-amber-600/40 bg-stone-900 px-3 py-1.5 font-cinzel text-xs font-semibold text-amber-300 transition hover:bg-amber-950/60 hover:text-amber-200 gold-glow-hover"
                >
                  <Dices className="h-3.5 w-3.5" />
                  RASTGELE
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-4 font-cinzel text-xs">
                {!nameCheck.ok ? (
                  <div className="flex items-center gap-1.5 rounded border border-rose-500/40 bg-rose-950/50 px-3 py-1 text-rose-300">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                    <span>{nameCheck.error}</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 rounded border border-teal-500/40 bg-teal-950/50 px-3 py-1 text-teal-300 shadow-rune-glow">
                    <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                    <span className="tracking-wide">
                      SEFERE HAZIR: <span className="font-bold text-white uppercase">{nameCheck.name}</span>
                    </span>
                  </div>
                )}

                <div className="hidden lg:flex items-center gap-4 text-stone-300">
                  <div className="flex items-center gap-1">
                    <span className="text-amber-400">⚔️</span>
                    <span>
                      Zafer Oranı: <span className="font-bold text-amber-200">%{winRate}</span>
                    </span>
                  </div>
                  <div className="h-3 w-[1px] bg-stone-700" />
                  <div className="flex items-center gap-1">
                    <span className="text-amber-400">🏛️</span>
                    <span>
                      Kutsal Şehir Fethi: <span className="font-bold text-amber-200">{stats.holyCaptures}</span>
                    </span>
                  </div>
                  <div className="h-3 w-[1px] bg-stone-700" />
                  <div className="flex items-center gap-1">
                    <span className="text-amber-400">🪙</span>
                    <span>
                      Kut Akçesi: <span className="font-bold text-amber-300">0</span>
                    </span>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* AKTİF ODA BEKLEME EKRANI (Odadaysan gösterilir) */}
          {room ? (
            <section className="flex flex-col gap-4 rounded-lg bg-stone-950/90 p-5 backdrop-blur-md gilded-border-active shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-900/40 pb-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="rounded border border-amber-500/50 bg-black/60 px-3.5 py-1.5">
                    <div className="font-cinzel text-[10px] tracking-widest text-amber-300/80 uppercase">Oda Kodu</div>
                    <div className="font-cinzel text-2xl font-bold tracking-[0.22em] gold-gradient-text">{room.code}</div>
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-cinzel text-lg font-bold text-amber-100">
                        {room.title || `${room.seats[room.hostSeat]?.name ?? "Kağan"}'ın Seferi`}
                      </h2>
                      <span
                        className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${
                          room.mode === "ranked"
                            ? "border-amber-500/50 bg-amber-500/20 text-amber-300"
                            : "border-amber-600/40 bg-amber-950/70 text-amber-200"
                        }`}
                      >
                        {room.mode === "ranked" ? "Dereceli" : "Normal Sefer"}
                      </span>
                      <span className="rounded border border-stone-700 bg-stone-900 px-2 py-0.5 text-[10px] text-stone-300">
                        {room.isPublic ? "Açık Lobi" : "Özel Oda"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-stone-400">
                      Kapasite: <span className="font-semibold text-amber-300">{occupiedCount} / {maxSeatsInRoom} KAĞAN</span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="flex items-center gap-1.5 rounded border border-amber-600/45 bg-stone-900 px-3.5 py-2 font-cinzel text-xs font-semibold text-amber-200 hover:bg-stone-800 gold-glow-hover"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "KOPYALANDI" : "KODU KOPYALA"}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {visibleSeats.map((s) => {
                  const isMe = s.seat === mySeat;
                  const isRoomHost = s.seat === room.hostSeat;
                  const willBeAi = !s.occupied && room.fillWithAi;
                  const label = s.occupied
                    ? s.name
                    : willBeAi
                      ? `${s.aiName ?? SEAT_AI_DEFAULTS[s.seat]} (Tengri YZ)`
                      : "Kağan Bekleniyor...";
                  const seatAv = s.occupied ? getSeatAvatar(s.seat, s.avatarId) : getSeatAvatar(s.seat, s.aiAvatarId);
                  return (
                    <div
                      key={s.seat}
                      className={`flex items-center gap-3 rounded-lg border px-3.5 py-2.5 ${
                        s.occupied
                          ? "border-amber-500/50 bg-stone-900/90"
                          : "border-stone-800 bg-stone-950/75 opacity-90"
                      }`}
                    >
                      <img
                        src={seatAv.img}
                        alt={label ?? ""}
                        className="h-10 w-10 shrink-0 rounded border object-cover object-top"
                        style={{ borderColor: SEAT_COLORS[s.seat] }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-cinzel text-xs font-bold text-amber-100">{label}</div>
                        <div className="mt-0.5 flex flex-wrap gap-1.5 text-[11px] text-stone-400">
                          {isMe && <span className="font-bold text-emerald-400">SEN</span>}
                          {isRoomHost && <span className="text-amber-300">· Oda Kurucusu</span>}
                          {s.occupied && s.online === false && <span className="text-amber-300">· Bağlanıyor (2 dk)</span>}
                          {willBeAi && (
                            <span className="inline-flex items-center gap-1 rounded border border-amber-500/35 bg-stone-900/90 px-1.5 py-0.2 text-[10px] font-semibold text-stone-200">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ background: s.aiDotColor ?? "#06b6d4" }}
                              />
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
                <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-amber-900/40 bg-stone-900/60 px-3 py-2 text-xs text-stone-300">
                  <label className="flex cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={room.fillWithAi}
                      onChange={(e) => onToggleAiFill(e.target.checked)}
                      className="h-4 w-4 rounded border-amber-600/60 bg-stone-900 text-amber-600 focus:ring-0"
                    />
                    Boş Kalan Koltukları Tengri Yapay Zekası Doldursun ({maxSeatsInRoom} Kişiye Tamamla)
                  </label>
                  {room.fillWithAi && onShuffleRoomAi && (
                    <button
                      type="button"
                      onClick={onShuffleRoomAi}
                      className="flex items-center gap-1.5 rounded border border-cyan-500/50 bg-cyan-950/55 px-2.5 py-1 font-cinzel text-[11px] font-bold text-cyan-200 hover:bg-cyan-900/65"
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
                    className="amber-gradient-btn flex flex-1 items-center justify-center gap-2 rounded py-2.5 font-cinzel text-sm font-bold tracking-wider text-black shadow-lg transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-45 gold-glow-hover"
                  >
                    <Play className="h-4 w-4" />
                    SEFERİ BAŞLAT ({occupiedCount} KİŞİ{room.fillWithAi && occupiedCount < maxSeatsInRoom ? ` + ${maxSeatsInRoom - occupiedCount} YZ` : ""})
                  </button>
                ) : (
                  <div className="flex flex-1 items-center justify-center rounded border border-amber-600/30 bg-stone-900/70 px-4 py-2.5 font-cinzel text-xs text-amber-200">
                    Oda kurucusunun seferi başlatması bekleniyor...
                  </div>
                )}

                <button
                  type="button"
                  onClick={onLeaveRoom}
                  className="flex items-center gap-1.5 rounded border border-red-700/50 bg-red-950/60 px-4 py-2.5 font-cinzel text-xs font-bold text-red-200 transition hover:bg-red-900/75"
                >
                  <LogOut className="h-4 w-4" /> LOBİDEN AYRIL
                </button>
              </div>
            </section>
          ) : (
            <>
              {/* 4 OYUN MODU NAVİGASYON KARTLARI */}
              <nav className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Oyun Modları">
                <button
                  type="button"
                  onClick={() => setTab("lobbies")}
                  className={`relative flex flex-col justify-between rounded-lg p-3.5 text-left transition-all duration-200 ${
                    tab === "lobbies"
                      ? "bg-gradient-to-b from-stone-900/95 to-stone-950/95 gilded-border-active"
                      : "bg-stone-950/75 hover:bg-stone-900/85 gilded-border hover:border-amber-500/50"
                  }`}
                >
                  <div className="flex w-full items-start justify-between">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded border ${
                        tab === "lobbies"
                          ? "border-amber-400/40 bg-amber-950/30 text-amber-300"
                          : "border-stone-700 bg-stone-900 text-amber-400"
                      }`}
                    >
                      <Users className="h-4 w-4" />
                    </div>
                    <span className="rounded border border-emerald-600/50 bg-emerald-950 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                      {publicLobbies.length} AÇIK LOBİ
                    </span>
                  </div>
                  <div className="mt-3">
                    <h2 className={`font-cinzel text-sm font-bold tracking-wider ${tab === "lobbies" ? "text-amber-200" : "text-stone-300"}`}>
                      LOBİLER
                    </h2>
                    <p className="mt-0.5 text-[11px] leading-tight text-stone-400">
                      Aktif Bozkır odalarına katıl veya oda aç
                    </p>
                  </div>
                  {tab === "lobbies" && (
                    <div className="absolute bottom-0 left-4 right-4 h-[2px] bg-gradient-to-r from-transparent via-amber-400 to-transparent" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setTab("ranked")}
                  className={`relative flex flex-col justify-between rounded-lg p-3.5 text-left transition-all duration-200 ${
                    tab === "ranked"
                      ? "bg-gradient-to-b from-stone-900/95 to-stone-950/95 gilded-border-active"
                      : "bg-stone-950/75 hover:bg-stone-900/85 gilded-border hover:border-amber-500/50"
                  }`}
                >
                  <div className="flex w-full items-start justify-between">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded border ${
                        tab === "ranked"
                          ? "border-amber-400/40 bg-amber-950/30 text-amber-300"
                          : "border-stone-700 bg-stone-900 text-amber-400"
                      }`}
                    >
                      <Trophy className="h-4 w-4" />
                    </div>
                    <span className="rounded border border-amber-600/40 bg-amber-950/60 px-2 py-0.5 text-[10px] font-bold text-amber-400">
                      {rankedLobbies.length} DERECELİ
                    </span>
                  </div>
                  <div className="mt-3">
                    <h2 className={`font-cinzel text-sm font-bold tracking-wider ${tab === "ranked" ? "text-amber-200" : "text-stone-300"}`}>
                      DERECELİ SEFER
                    </h2>
                    <p className="mt-0.5 text-[11px] leading-tight text-stone-400">
                      Lig puanlı Kağanlık tahtı rekabeti
                    </p>
                  </div>
                  {tab === "ranked" && (
                    <div className="absolute bottom-0 left-4 right-4 h-[2px] bg-gradient-to-r from-transparent via-amber-400 to-transparent" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setTab("ai")}
                  className={`relative flex flex-col justify-between rounded-lg p-3.5 text-left transition-all duration-200 ${
                    tab === "ai"
                      ? "bg-gradient-to-b from-stone-900/95 to-stone-950/95 gilded-border-active"
                      : "bg-stone-950/75 hover:bg-stone-900/85 gilded-border hover:border-amber-500/50"
                  }`}
                >
                  <div className="flex w-full items-start justify-between">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded border ${
                        tab === "ai"
                          ? "border-cyan-400/50 bg-cyan-950/40 text-cyan-300"
                          : "border-stone-700 bg-stone-900 text-cyan-400"
                      }`}
                    >
                      <Bot className="h-4 w-4" />
                    </div>
                    <span className="rounded border border-cyan-600/40 bg-cyan-950/60 px-2 py-0.5 text-[10px] font-bold text-cyan-300">
                      IV ZORLUK
                    </span>
                  </div>
                  <div className="mt-3">
                    <h2 className={`font-cinzel text-sm font-bold tracking-wider ${tab === "ai" ? "text-cyan-200" : "text-stone-300"}`}>
                      YAPAY ZEKA KURULTAYI
                    </h2>
                    <p className="mt-0.5 text-[11px] leading-tight text-stone-400">
                      Tek kişilik solo akın ve talim
                    </p>
                  </div>
                  {tab === "ai" && (
                    <div className="absolute bottom-0 left-4 right-4 h-[2px] bg-gradient-to-r from-transparent via-amber-400 to-transparent" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setTab("shop")}
                  className={`relative flex flex-col justify-between rounded-lg p-3.5 text-left transition-all duration-200 ${
                    tab === "shop"
                      ? "bg-gradient-to-b from-stone-900/95 to-stone-950/95 gilded-border-active"
                      : "bg-stone-950/75 hover:bg-stone-900/85 gilded-border hover:border-amber-500/50"
                  }`}
                >
                  <div className="flex w-full items-start justify-between">
                    <div className="flex h-8 w-8 items-center justify-center rounded border border-stone-700 bg-stone-900 text-stone-400">
                      <ShoppingBag className="h-4 w-4" />
                    </div>
                    <span className="inline-flex items-center gap-1 rounded border border-stone-700 bg-stone-900 px-2 py-0.5 text-[10px] font-bold text-stone-400">
                      🔒 YAKINDA
                    </span>
                  </div>
                  <div className="mt-3">
                    <h2 className={`font-cinzel text-sm font-bold tracking-wider ${tab === "shop" ? "text-amber-200" : "text-stone-300"}`}>
                      BOZKIR PAZARI
                    </h2>
                    <p className="mt-0.5 text-[11px] leading-tight text-stone-400">
                      Kağan minyatürleri, zar ve zırh derileri
                    </p>
                  </div>
                  {tab === "shop" && (
                    <div className="absolute bottom-0 left-4 right-4 h-[2px] bg-gradient-to-r from-transparent via-amber-400 to-transparent" />
                  )}
                </button>
              </nav>

              {/* SEKME 1: LOBİLER (BİREBİR EŞLEŞEN 8+4 DÜZEN) */}
              {tab === "lobbies" && (
                <main className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
                  {/* SOL PANEL: AKTİF AÇIK LOBİLER */}
                  <section className="flex flex-col justify-between rounded-lg bg-stone-950/85 p-4 backdrop-blur-md gilded-border shadow-2xl lg:col-span-8">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-900/40 pb-3">
                        <div>
                          <h2 className="flex items-center gap-2 font-cinzel text-lg font-bold tracking-wider text-amber-200">
                            AKTİF AÇIK LOBİLER
                            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                          </h2>
                          <p className="text-xs text-stone-400">
                            İstediğin açık sefere tek tıkla katıl veya otomatik eşleş.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={onRefreshLobbies}
                          className="flex items-center gap-2 rounded border border-amber-600/40 bg-stone-900 px-3 py-1.5 font-cinzel text-xs font-semibold text-amber-300 transition hover:bg-stone-800 gold-glow-hover"
                        >
                          <RefreshCw className={`h-3.5 w-3.5 ${connecting ? "animate-spin" : ""}`} />
                          YENİLE
                        </button>
                      </div>

                      {/* Filtreler ve Arama */}
                      <div className="my-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setLobbyFilter("all")}
                            className={`rounded px-3 py-1 font-cinzel text-xs font-bold transition ${
                              lobbyFilter === "all"
                                ? "border border-amber-500/70 bg-amber-950/80 text-amber-200"
                                : "border border-stone-700 bg-stone-900/80 text-stone-300 hover:bg-stone-800/80"
                            }`}
                          >
                            TÜMÜ ({publicLobbies.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setLobbyFilter("normal")}
                            className={`rounded px-3 py-1 font-cinzel text-xs font-semibold transition ${
                              lobbyFilter === "normal"
                                ? "border border-amber-500/70 bg-amber-950/80 text-amber-200"
                                : "border border-stone-700 bg-stone-900/80 text-stone-300 hover:bg-stone-800/80"
                            }`}
                          >
                            NORMAL ({normalLobbies.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setLobbyFilter("ranked")}
                            className={`rounded px-3 py-1 font-cinzel text-xs font-semibold transition ${
                              lobbyFilter === "ranked"
                                ? "border border-amber-500/70 bg-amber-950/80 text-amber-200"
                                : "border border-stone-700 bg-stone-900/80 text-stone-300 hover:bg-stone-800/80"
                            }`}
                          >
                            DERECELİ ({rankedLobbies.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setLobbyFilter("live")}
                            className={`rounded px-3 py-1 font-cinzel text-xs font-semibold transition ${
                              lobbyFilter === "live"
                                ? "border border-sky-400/75 bg-sky-950/80 text-sky-200"
                                : "border border-stone-700 bg-stone-900/80 text-stone-300 hover:bg-stone-800/80"
                            }`}
                          >
                            👁️ CANLI İZLE ({liveLobbies.length})
                          </button>
                        </div>

                        <div className="relative w-48 sm:w-60">
                          <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Lobi veya Kağan ara..."
                            className="w-full rounded border border-stone-700 bg-stone-900/70 py-1 pl-2.5 pr-8 font-sans text-xs text-stone-300 placeholder-stone-500 focus:border-amber-500 focus:outline-none"
                          />
                          <Search className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-500" />
                        </div>
                      </div>

                      {/* Açık Lobiler Listesi */}
                      {filteredLobbies.length === 0 ? (
                        <div className="flex min-h-[260px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-amber-700/35 bg-stone-900/45 px-4 py-8 text-center">
                          <Users className="h-9 w-9 text-amber-400/50" />
                          <div className="font-cinzel text-sm font-bold text-amber-200">
                            Şu anda eşleşen açık lobi yok
                          </div>
                          <p className="max-w-sm text-xs text-stone-400">
                            Sağ taraftan 3, 4 veya 5 kişilik yeni bir lobi kurabilir ya da alttaki Hızlı Katıl ile anında lobi başlatabilirsin.
                          </p>
                        </div>
                      ) : (
                        <div className="max-h-[360px] space-y-2.5 overflow-y-auto pr-1">
                          {filteredLobbies.map((item) => {
                            const maxP = item.maxPlayers || 4;
                            const isRanked = item.mode === "ranked";
                            const isAiSupported = !isRanked && item.fillWithAi;
                            return (
                              <article
                                key={item.code}
                                className="group flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-600/30 bg-gradient-to-r from-stone-900/90 to-stone-950/80 p-3 transition hover:border-amber-500/70"
                              >
                                <div className="flex items-center gap-3">
                                  <div
                                    className={`flex h-10 w-10 items-center justify-center rounded border bg-black/60 font-cinzel text-base font-bold ${
                                      isAiSupported
                                        ? "border-cyan-500/40 text-cyan-400"
                                        : "border-amber-500/40 text-amber-400"
                                    }`}
                                  >
                                    {isRanked ? "🏆" : isAiSupported ? "🐺" : "⚔️"}
                                  </div>
                                  <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h3 className="font-cinzel text-sm font-bold text-amber-100 transition group-hover:text-amber-300">
                                        {item.title || `${item.hostName}'ın Seferi`}
                                      </h3>
                                      <span
                                        className={`rounded border px-1.5 py-0.5 text-[10px] ${
                                          isRanked
                                            ? "border-amber-500/40 bg-amber-500/20 text-amber-300"
                                            : isAiSupported
                                              ? "border-cyan-600/40 bg-cyan-950/70 text-cyan-300"
                                              : "border-amber-600/40 bg-amber-950/70 text-amber-300"
                                        }`}
                                      >
                                        {isRanked ? "Dereceli" : isAiSupported ? "Yapay Zeka Destekli" : "Normal Sefer"}
                                      </span>
                                      <span className="font-mono text-[10px] text-stone-500">#{item.code}</span>
                                      {item.started && (
                                        <span className="inline-flex items-center gap-1 rounded border border-emerald-500/50 bg-emerald-950/80 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                                          CANLI{(item.spectatorCount ?? 0) > 0 ? ` · ${item.spectatorCount} İzleyici` : ""}
                                        </span>
                                      )}
                                    </div>
                                    <p className="mt-0.5 text-xs text-stone-400">
                                      Kağan: <span className="font-semibold text-stone-300">{item.hostName}</span> • Kural:{" "}
                                      <span className="text-stone-300">4 Kutsal Şehir Zaferi · Hızlı Tur (25 sn)</span>
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-4">
                                  <div className="text-right">
                                    <div className="font-cinzel text-xs font-bold text-amber-300">
                                      {item.playerCount} / {maxP} KAĞAN
                                    </div>
                                    <div className="mt-1 flex items-center justify-end gap-1">
                                      {Array.from({ length: maxP }).map((_, dotIdx) => (
                                        <span
                                          key={dotIdx}
                                          className={`h-2 w-2 rounded-full ${
                                            dotIdx < item.playerCount ? "bg-amber-400" : "bg-stone-700"
                                          }`}
                                        />
                                      ))}
                                    </div>
                                  </div>

                                  {item.started ? (
                                    <button
                                      type="button"
                                      disabled={connecting || !onSpectateRoom}
                                      onClick={() => onSpectateRoom?.(item.code)}
                                      className="rounded border border-sky-400/70 bg-sky-950/85 px-4 py-1.5 font-cinzel text-xs font-bold tracking-wider text-sky-100 shadow-md transition hover:bg-sky-900 disabled:cursor-not-allowed disabled:opacity-45"
                                    >
                                      👁️ İZLE
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={!nameCheck.ok || connecting}
                                      onClick={() => nameCheck.ok && onJoinRoom(item.code, nameCheck.name)}
                                      className="amber-gradient-btn rounded px-4 py-1.5 font-cinzel text-xs font-bold tracking-wider text-black shadow-md transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
                                    >
                                      KATIL
                                    </button>
                                  )}
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Alt: Hızlı Sefer Bul */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/20 bg-stone-900/70 p-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full border border-amber-400/50 bg-amber-500/20 text-amber-300">
                          <Zap className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="font-cinzel text-xs font-bold text-amber-200">
                            HIZLI SEFER BUL (OTOMATİK EŞLEŞME)
                          </div>
                          <div className="text-[11px] text-stone-400">
                            Uygun açık normal odaya doğrudan sokar, yoksa anında yeni lobi kurar.
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!nameCheck.ok || connecting}
                        onClick={() => nameCheck.ok && onQuickMatch(nameCheck.name, "normal", capacity)}
                        className="amber-gradient-btn flex items-center gap-2 rounded px-5 py-2 font-cinzel text-xs font-bold tracking-wider text-black shadow-lg transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <span>⚡</span> HIZLI KATIL
                      </button>
                    </div>
                  </section>

                  {/* SAĞ PANEL: YENİ LOBİ KUR & ÖZEL ODA */}
                  <section className="flex flex-col justify-between rounded-lg bg-stone-950/85 p-4 backdrop-blur-md gilded-border shadow-2xl lg:col-span-4">
                    <div className="space-y-3.5">
                      <div className="border-b border-amber-900/40 pb-3">
                        <h2 className="font-cinzel text-lg font-bold tracking-wider text-amber-200">
                          YENİ LOBİ KUR
                        </h2>
                        <p className="text-xs text-stone-400">
                          Bozkırın kurallarını sen belirle, Kağanları davet et.
                        </p>
                      </div>

                      {/* Oyun Kural Modu */}
                      <div>
                        <label className="mb-1.5 block font-cinzel text-xs font-semibold text-amber-300">
                          OYUN KURAL MODU
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setCreateMode("normal");
                              setCreateFillAi(true);
                            }}
                            className={`flex items-center justify-center gap-1.5 rounded border px-3 py-2 font-cinzel text-xs transition ${
                              createMode === "normal"
                                ? "border-amber-500 bg-amber-950/70 font-bold text-amber-200 shadow-inner"
                                : "border-stone-700 bg-stone-900/90 font-semibold text-stone-400 hover:border-amber-600/40 hover:text-stone-200"
                            }`}
                          >
                            <span>⚔️</span> NORMAL MOD
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCreateMode("ranked");
                              setCreateFillAi(false);
                            }}
                            className={`flex items-center justify-center gap-1.5 rounded border px-3 py-2 font-cinzel text-xs transition ${
                              createMode === "ranked"
                                ? "border-amber-500 bg-amber-950/70 font-bold text-amber-200 shadow-inner"
                                : "border-stone-700 bg-stone-900/90 font-semibold text-stone-400 hover:border-amber-600/40 hover:text-stone-200"
                            }`}
                          >
                            <span>🏆</span> DERECELİ
                          </button>
                        </div>
                      </div>

                      {/* Lobi Adı */}
                      <div>
                        <label htmlFor="new-lobby-title" className="mb-1 block font-cinzel text-xs font-semibold text-amber-300">
                          LOBİ ADI
                        </label>
                        <input
                          id="new-lobby-title"
                          type="text"
                          maxLength={38}
                          value={lobbyTitle}
                          onChange={(e) => setLobbyTitle(e.target.value)}
                          placeholder={`${nameCheck.ok ? nameCheck.name : "Bilge Kağan"}'ın Zafer Seferi`}
                          style={{ backgroundColor: "#0c0a09", color: "#ffffff" }}
                          className="w-full rounded border border-amber-600/50 bg-stone-950 px-3 py-2 font-sans text-xs text-white placeholder-stone-500 focus:border-amber-400 focus:outline-none"
                        />
                      </div>

                      {/* Kağan Kapasitesi: 3-4-5 Kişi */}
                      <div>
                        <label className="mb-1.5 block font-cinzel text-xs font-semibold text-amber-300">
                          KAĞAN KAPASİTESİ
                        </label>
                        <div className="grid grid-cols-3 gap-2 text-center font-cinzel text-xs font-semibold">
                          {([3, 4, 5] as CapacityOption[]).map((cap) => (
                            <button
                              key={cap}
                              type="button"
                              onClick={() => setCapacity(cap)}
                              className={`rounded border py-1.5 transition ${
                                capacity === cap
                                  ? "border-amber-400 bg-amber-950/60 text-amber-200"
                                  : "border-stone-700 bg-stone-900 text-stone-400 hover:border-amber-600/40 hover:text-stone-200"
                              }`}
                            >
                              {cap === 4 ? "4 Kişilik (Tam)" : `${cap} Kişilik`}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Lobi Seçenekleri (Kader Kartları Çifte Zar Modu KALDIRILDI) */}
                      <div className="space-y-2.5 pt-1 text-xs">
                        <label className="flex cursor-pointer items-center gap-2.5 text-stone-300">
                          <input
                            type="checkbox"
                            checked={createPublic}
                            onChange={(e) => setCreatePublic(e.target.checked)}
                            className="h-4 w-4 rounded border-amber-600/60 bg-stone-900 text-amber-600 focus:ring-0"
                          />
                          <span>Aktif Lobiler Listesinde Herkese Açık Göster</span>
                        </label>
                        <label className="flex cursor-pointer items-center gap-2.5 text-stone-300">
                          <input
                            type="checkbox"
                            checked={createFillAi}
                            onChange={(e) => setCreateFillAi(e.target.checked)}
                            className="h-4 w-4 rounded border-amber-600/60 bg-stone-900 text-amber-600 focus:ring-0"
                          />
                          <span>Boş Kalan Koltukları Tengri Yapay Zekası Doldursun</span>
                        </label>
                      </div>

                      <button
                        type="button"
                        disabled={!nameCheck.ok || connecting}
                        onClick={() =>
                          nameCheck.ok &&
                          onCreateRoom({
                            playerName: nameCheck.name,
                            fillWithAi: createFillAi,
                            mode: createMode,
                            isPublic: createPublic,
                            maxPlayers: capacity,
                            title: resolvedLobbyTitle,
                          })
                        }
                        className="amber-gradient-btn flex w-full items-center justify-center gap-2 rounded py-2.5 font-cinzel text-sm font-bold tracking-wider text-black shadow-lg transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-45 gold-glow-hover"
                      >
                        <Plus className="h-4 w-4" />
                        LOBİYİ KUR VE SEFERİ BAŞLAT
                      </button>
                    </div>

                    {/* Özel Oda Kodu İle Katıl */}
                    <div className="mt-4 border-t border-amber-900/40 pt-3">
                      <label htmlFor="room-code-input" className="mb-1 block font-cinzel text-xs font-semibold text-amber-300">
                        ÖZEL ODA KODU İLE KATIL
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="room-code-input"
                          type="text"
                          maxLength={6}
                          value={joinCode}
                          onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                          placeholder="ODA KODU (ÖRN: A7K9P2)"
                          style={{ backgroundColor: "#0c0a09", color: "#fde68a" }}
                          className="w-full rounded border border-stone-700 bg-stone-950 px-3 py-2 font-cinzel text-xs tracking-wider text-amber-200 placeholder-stone-600 uppercase focus:border-amber-400 focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={!nameCheck.ok || joinCode.trim().length < 4 || connecting}
                          onClick={() => nameCheck.ok && onJoinRoom(joinCode.trim(), nameCheck.name)}
                          className="shrink-0 rounded border border-amber-600/50 bg-stone-900 px-4 py-2 font-cinzel text-xs font-bold tracking-wider text-amber-300 transition hover:bg-amber-950/60 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          KATIL
                        </button>
                      </div>
                    </div>
                  </section>
                </main>
              )}

              {/* SEKME 2: DERECELİ SEFER */}
              {tab === "ranked" && (
                <section className="grid grid-cols-1 gap-4 rounded-lg bg-stone-950/85 p-5 backdrop-blur-md gilded-border shadow-2xl lg:grid-cols-12">
                  <div className="flex flex-col justify-between gap-4 lg:col-span-6">
                    <div className="space-y-3">
                      <div className="flex items-center gap-2.5">
                        <Crown className="h-6 w-6 text-amber-400" />
                        <h2 className="font-cinzel text-lg font-bold tracking-wider text-amber-200">
                          DERECELİ KAĞANLIK SEFERİ
                        </h2>
                      </div>
                      <p className="text-xs leading-relaxed text-stone-300">
                        Dereceli modda amaç <strong className="text-amber-300">4 Kutsal Şehir</strong> fethederek Bozkır lig basamaklarını tırmanmaktır. Kurallar tüm masada kilitlidir: 45 sn akıllı tur süresi, gizli tepki zinciri ve gerçek oyuncularla rekabet.
                      </p>

                      <div className="grid grid-cols-4 gap-2 rounded-lg border border-amber-900/40 bg-stone-900/70 p-3 text-center font-cinzel text-xs">
                        <div className="rounded bg-stone-950/80 p-2">
                          <Shield className="mx-auto mb-1 h-4 w-4 text-amber-700" />
                          <div className="font-bold text-amber-500">Çaylak</div>
                        </div>
                        <div className="rounded bg-stone-950/80 p-2">
                          <Shield className="mx-auto mb-1 h-4 w-4 text-slate-300" />
                          <div className="font-bold text-slate-200">Yiğit</div>
                        </div>
                        <div className="rounded bg-stone-950/80 p-2">
                          <Shield className="mx-auto mb-1 h-4 w-4 text-amber-300" />
                          <div className="font-bold text-amber-300">Noyan</div>
                        </div>
                        <div className="rounded bg-stone-950/80 p-2">
                          <Crown className="mx-auto mb-1 h-4 w-4 text-rose-400" />
                          <div className="font-bold text-rose-300">Başkağan</div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        disabled={!nameCheck.ok || connecting}
                        onClick={() => nameCheck.ok && onQuickMatch(nameCheck.name, "ranked", capacity)}
                        className="amber-gradient-btn flex flex-1 items-center justify-center gap-2 rounded px-4 py-2.5 font-cinzel text-xs font-bold tracking-wider text-black shadow-lg sm:text-sm disabled:cursor-not-allowed disabled:opacity-45 gold-glow-hover"
                      >
                        <Zap className="h-4 w-4" /> DERECELİ EŞLEŞ / LOBİ AÇ
                      </button>
                      <button
                        type="button"
                        disabled={!nameCheck.ok || connecting}
                        onClick={() =>
                          nameCheck.ok &&
                          onCreateRoom({
                            playerName: nameCheck.name,
                            fillWithAi: false,
                            mode: "ranked",
                            isPublic: true,
                            maxPlayers: capacity,
                            title: `${nameCheck.name} · Dereceli`,
                          })
                        }
                        className="rounded border border-amber-500/50 bg-stone-900 px-4 py-2.5 font-cinzel text-xs font-bold text-amber-200 transition hover:bg-amber-950/60 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        + DERECELİ LOBİ KUR
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2.5 rounded-lg border border-amber-900/40 bg-stone-900/60 p-3.5 lg:col-span-6">
                    <div className="flex items-center justify-between border-b border-amber-900/35 pb-2">
                      <span className="font-cinzel text-xs font-bold tracking-wider text-amber-300">
                        AÇIK DERECELİ LOBİLER ({rankedLobbies.length})
                      </span>
                      <button
                        type="button"
                        onClick={onRefreshLobbies}
                        className="flex items-center gap-1 rounded border border-amber-600/40 bg-stone-950 px-2.5 py-1 font-cinzel text-[11px] text-amber-300 hover:bg-stone-800"
                      >
                        <RefreshCw className="h-3 w-3" /> Yenile
                      </button>
                    </div>
                    {rankedLobbies.length === 0 ? (
                      <div className="flex flex-1 items-center justify-center py-10 text-center text-xs text-stone-400">
                        Şu an açık dereceli lobi yok. Soldan &ldquo;Dereceli Eşleş&rdquo; diyerek ilk odayı açabilirsin.
                      </div>
                    ) : (
                      <div className="max-h-64 space-y-2 overflow-y-auto">
                        {rankedLobbies.map((item) => (
                          <div
                            key={item.code}
                            className="flex items-center justify-between gap-3 rounded border border-amber-600/35 bg-stone-950/85 px-3 py-2.5"
                          >
                            <div>
                              <div className="font-cinzel text-xs font-bold text-amber-200">
                                🏆 {item.title || item.hostName} <span className="font-mono text-stone-500">#{item.code}</span>
                              </div>
                              <div className="text-[11px] text-stone-400">
                                {item.playerCount} / {item.maxPlayers} Kağan
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={!nameCheck.ok || connecting}
                              onClick={() => nameCheck.ok && onJoinRoom(item.code, nameCheck.name)}
                              className="amber-gradient-btn rounded px-3.5 py-1.5 font-cinzel text-xs font-bold text-black"
                            >
                              KATIL
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* SEKME 3: YAPAY ZEKA KURULTAYI (36 KARAKTER & 8 STRATEJİ DOKTRİNİ) */}
              {tab === "ai" && (
                <section className="flex flex-col gap-4 rounded-lg bg-stone-950/85 p-4 sm:p-5 backdrop-blur-md gilded-border shadow-2xl">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-900/40 pb-3">
                    <div className="flex items-center gap-2.5">
                      <Bot className="h-6 w-6 text-cyan-400" />
                      <div>
                        <h2 className="font-cinzel text-base sm:text-lg font-bold tracking-wider text-amber-200">
                          YAPAY ZEKA KURULTAYI (1v3 · {AI_ROSTER.length} ÖZGÜN KAĞAN)
                        </h2>
                        <p className="text-xs text-stone-400">
                          {AI_ROSTER.length} Türk komutanından 3 gizemli rakip seç veya rastgele karıştır — her rengin stratejisi sürprizdir!
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={randomizeAiOpponents}
                      className="flex items-center gap-1.5 rounded border border-cyan-500/50 bg-cyan-950/50 px-3 py-1.5 font-cinzel text-xs font-bold text-cyan-200 hover:bg-cyan-900/60"
                    >
                      <Dices className="h-3.5 w-3.5" /> RASTGELE 3 RAKİP SEÇ
                    </button>
                  </div>

                  {/* Seçili 3 Rakip Özet Kartları */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {selectedAiIds.map((aiId, slotIdx) => {
                      const prof = AI_PROFILE_BY_ID[aiId] ?? AI_ROSTER[slotIdx];
                      const av = getAvatarById(prof.avatarId);
                      const docClr = DOCTRINE_COLORS[prof.doctrine];
                      return (
                        <div key={`${prof.id}-${slotIdx}`} className="flex items-center gap-3 rounded-lg border border-amber-500/45 bg-stone-900/85 p-2.5">
                          <img src={av.img} alt={prof.name} className="h-12 w-12 shrink-0 rounded border border-amber-400/70 object-cover object-top" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="truncate font-cinzel text-xs font-bold text-amber-100">{prof.name}</span>
                              <span className={`inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 text-[9px] font-bold ${docClr.colorClass}`}>
                                <span className="h-1.5 w-1.5 rounded-full" style={{ background: docClr.dotColor }} />
                                {docClr.colorName}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-[11px] text-amber-300/85">{prof.title}</p>
                            <p className="text-[10px] text-stone-400">Gizli YZ Mizaç · Oyun İçi Keşfedilir</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Renk Mühürü Filtreleri (Strateji Metni Gizli) */}
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAiDoctrineFilter("all")}
                      className={`rounded border px-2 py-1 font-cinzel text-[10px] font-bold transition ${
                        aiDoctrineFilter === "all"
                          ? "border-amber-400 bg-amber-950/75 text-amber-200"
                          : "border-stone-700 bg-stone-900/80 text-stone-400 hover:text-stone-200"
                      }`}
                    >
                      Tümü ({AI_ROSTER.length})
                    </button>
                    {(Object.keys(DOCTRINE_COLORS) as AiDoctrine[]).map((doc) => (
                      <button
                        key={doc}
                        type="button"
                        onClick={() => setAiDoctrineFilter(doc)}
                        className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-cinzel text-[10px] font-bold transition ${
                          aiDoctrineFilter === doc
                            ? "border-amber-400 bg-amber-950/75 text-amber-200"
                            : "border-stone-700 bg-stone-900/80 text-stone-400 hover:text-stone-200"
                        }`}
                      >
                        <span className="h-2 w-2 rounded-full" style={{ background: DOCTRINE_COLORS[doc].dotColor }} />
                        {DOCTRINE_COLORS[doc].colorName}
                      </button>
                    ))}
                  </div>

                  {/* 36 Yapay Zeka Seçim Izgarası */}
                  <div className="grid max-h-[260px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-4">
                    {AI_ROSTER.filter((p) => aiDoctrineFilter === "all" || p.doctrine === aiDoctrineFilter).map((prof) => {
                      const av = getAvatarById(prof.avatarId);
                      const isPicked = selectedAiIds.includes(prof.id);
                      const docClr = DOCTRINE_COLORS[prof.doctrine];
                      return (
                        <button
                          key={prof.id}
                          type="button"
                          onClick={() => toggleAiSelection(prof.id)}
                          className={`flex items-center gap-2 rounded-lg border p-2 text-left transition ${
                            isPicked
                              ? "border-amber-400 bg-amber-950/55 ring-1 ring-amber-400/70"
                              : "border-stone-700/70 bg-stone-900/65 hover:border-amber-500/50"
                          }`}
                        >
                          <img src={av.img} alt={prof.name} className="h-10 w-10 shrink-0 rounded border border-amber-500/40 object-cover object-top" loading="lazy" />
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

                  <div>
                    <button
                      type="button"
                      disabled={!nameCheck.ok}
                      onClick={() => nameCheck.ok && onStartAiSolo(nameCheck.name, selectedAiIds, selectedAvatarId)}
                      className="amber-gradient-btn flex items-center gap-2 rounded px-6 py-2.5 font-cinzel text-sm font-bold tracking-wider text-black shadow-lg transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-45 gold-glow-hover"
                    >
                      <Play className="h-4 w-4" /> SEÇİLİ 3 KAĞANA KARŞI SEFERİ BAŞLAT
                    </button>
                  </div>
                </section>
              )}

              {/* SEKME 4: BOZKIR PAZARI / MAĞAZA (TAMAMEN KİLİTLİ / TIKLANAMAZ) */}
              {tab === "shop" && (
                <section
                  aria-disabled="true"
                  className="flex flex-col gap-4 rounded-lg bg-stone-950/85 p-5 backdrop-blur-md gilded-border shadow-2xl"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/45 bg-amber-950/40 px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <Lock className="h-5 w-5 shrink-0 text-amber-300" />
                      <div>
                        <div className="font-cinzel text-sm font-bold tracking-wider text-amber-200">
                          BOZKIR PAZARI (MAĞAZA) ŞU ANDA KAPALIDIR
                        </div>
                        <div className="text-xs text-stone-300">
                          Kozmetik figürler, harita temaları ve zar efektleri yakında açılacaktır. Şu an hiçbir ürün satın alınamaz.
                        </div>
                      </div>
                    </div>
                    <span className="rounded-full border border-amber-400/40 bg-black/60 px-3 py-1 font-cinzel text-[11px] font-bold text-amber-200">
                      🔒 YAKINDA
                    </span>
                  </div>

                  <div className="pointer-events-none grid grid-cols-1 gap-3 opacity-70 sm:grid-cols-2 lg:grid-cols-4">
                    {SHOP_PREVIEW_ITEMS.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between gap-3 rounded-lg border border-amber-600/25 bg-stone-900/80 p-3.5"
                      >
                        <div>
                          <div className="mb-2 flex items-center justify-between">
                            <span className="rounded border border-amber-600/35 bg-amber-950/60 px-2 py-0.5 text-[10px] font-semibold text-amber-200/80">
                              {item.category}
                            </span>
                            <Lock className="h-3.5 w-3.5 text-stone-500" />
                          </div>
                          <h3 className="font-cinzel text-sm font-bold text-amber-200">{item.title}</h3>
                          <p className="mt-1 text-xs leading-relaxed text-stone-400">{item.desc}</p>
                        </div>
                        <div className="flex items-center justify-between border-t border-amber-900/35 pt-2.5">
                          <span className="font-cinzel text-xs font-bold text-amber-300/80">{item.price}</span>
                          <button
                            type="button"
                            disabled
                            tabIndex={-1}
                            aria-disabled="true"
                            className="flex cursor-not-allowed items-center gap-1 rounded border border-stone-700 bg-stone-800 px-2.5 py-1 font-cinzel text-[10px] font-bold text-stone-400"
                          >
                            <Lock className="h-3 w-3" /> KİLİTLİ
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}

          {errorMsg && (
            <div className="rounded-lg border border-rose-500/60 bg-rose-950/80 px-4 py-2.5 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}
        </div>

        {/* ALT BİLGİ ŞERİDİ (FooterStatus) */}
        <footer className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-amber-900/20 px-2 pt-2 font-cinzel text-[11px] text-stone-500">
          <div className="flex flex-wrap items-center gap-3">
            <span>URUŞ © 2025 TÜM HAKLARI SAKLIDIR</span>
            <span>•</span>
            <span className="text-amber-400/80">
              {connected ? "KUT TENGRİ SUNUCULARI AKTİF" : "YEREL & BULUT HAZIR"}
            </span>
            <span>•</span>
            <span>SÜRÜM 1.4.2-BOZKIR</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-stone-400">
            <button type="button" onClick={() => setInfoPopup("howto")} className="transition hover:text-amber-300">
              Nasıl Oynanır?
            </button>
            <button type="button" onClick={() => setInfoPopup("rules")} className="transition hover:text-amber-300">
              Kutsal Şehir Kuralları
            </button>
            {onOpenCatalog && (
              <button type="button" onClick={onOpenCatalog} className="transition hover:text-amber-300">
                Kurultay Kartları
              </button>
            )}
          </div>
        </footer>
      </div>

      {/* Bilgi / Sıralama Açılır Penceresi */}
      {infoPopup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          onClick={() => setInfoPopup(null)}
        >
          <div
            className="w-full max-w-md rounded-lg bg-stone-950/95 p-5 text-stone-200 gilded-border-active shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between border-b border-amber-900/40 pb-2">
              <h3 className="font-cinzel text-base font-bold text-amber-200">
                {infoPopup === "leaderboard"
                  ? "BOZKIR SIRALAMASI"
                  : infoPopup === "rules"
                    ? "KUTSAL ŞEHİR KURALLARI"
                    : "NASIL OYNANIR?"}
              </h3>
              <button
                type="button"
                onClick={() => setInfoPopup(null)}
                className="rounded border border-stone-700 bg-stone-900 p-1 text-stone-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {infoPopup === "leaderboard" && (
              <p className="text-xs leading-relaxed text-stone-300">
                Küresel Bozkır Dereceli Sıralaması yakında aktif olacak. Şimdilik Dereceli lobilerde 4 Kutsal Şehir zaferi toplayarak pratik yapabilirsin; kendi yerel istatistiklerin üst çubukta tutulur.
              </p>
            )}
            {infoPopup === "rules" && (
              <ul className="list-disc space-y-1.5 pl-4 text-xs text-stone-300">
                <li>Haritada bulunan Kutsal Şehirlerden <strong className="text-amber-300">4 tanesini</strong> ele geçiren Kağan oyunu kazanır.</li>
                <li>3 normal şehrini feda edip sahipsiz 1 Kutsal Şehir ile takas edebilirsin.</li>
                <li>Akınlar zar düellosu ve müdahale / iptal kartı zinciriyle çözülür.</li>
              </ul>
            )}
            {infoPopup === "howto" && (
              <ul className="list-disc space-y-1.5 pl-4 text-xs text-stone-300">
                <li>Takma adını belirle, ardından <strong className="text-amber-300">Lobiler</strong> sekmesinden açık bir odaya katıl veya 3–5 kişilik lobi kur.</li>
                <li>Sıran geldiğinde zar atıp toprak fethedebilir, kale/taht kurabilir ve elindeki kartları oynayabilirsin.</li>
                <li>Rakipler kart oynadığında elindeki <strong className="text-rose-300">Red, X, Yasak Ferman</strong> gibi tepki kartlarıyla müdahale edebilirsin.</li>
              </ul>
            )}
          </div>
        </div>
      )}
      {showAvatarPicker && (
        <AvatarPickerModal
          selectedId={selectedAvatarId}
          onSelect={(avId) => onChangeAvatar(avId)}
          onClose={() => setShowAvatarPicker(false)}
        />
      )}
    </div>
  );
}
