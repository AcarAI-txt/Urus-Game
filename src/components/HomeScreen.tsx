import { useState } from "react";
import { ArrowLeft, Bot, Crown, Download, GraduationCap, Layers, Lock, LogOut, MessageSquarePlus, Pencil, ScrollText, Settings, Shield, ShieldAlert, ShoppingBag, Sparkles, Star, Swords, Trophy, Users, VolumeX, Zap } from "lucide-react";
import type { QuickMatchOpponentSlot } from "../ambientLobbies";
import { AI_ROSTER } from "../aiEngine";
import { getAvatarById } from "../avatarsData";
import { validatePlayerName } from "../nameFilter";
import { readLocalStats } from "../playerStats";
import { getInstallPlatformHint, usePwaInstall } from "../pwaInstall";
import { getAudioPrefs, type AudioPrefs } from "../sound";
import type { GameMode, PublicLobbySummary, RoomInfo } from "../multiplayer";
import { AvatarPickerModal } from "./AvatarPickerModal";
import { FeedbackModal, ModalShell, ProfileModal, SettingsModal } from "./home/HomeModals";
import { LobbiesSubView } from "./home/LobbiesSubView";
import { AiKurultaySubView, QuickMatchSubView, ShopLockedContent } from "./home/ModeSubViews";
import { WaitingRoomView } from "./home/WaitingRoomView";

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
  onQuickMatchSimulated?: (
    playerName: string,
    maxPlayers: CapacityOption,
    avatarId: string,
    roster: QuickMatchOpponentSlot[],
  ) => void;
  onToggleAiFill: (fillWithAi: boolean) => void;
  onShuffleRoomAi?: () => void;
  onStartMultiplayer: () => void;
  onLeaveRoom: () => void;
  onStartAiSolo: (playerName: string, selectedAiIds?: string[], avatarId?: string) => void;
  onStartTutorial?: (playerName: string, avatarId?: string) => void;
  onOpenCatalog?: () => void;
}

type HomeView = "hub" | "lobbies" | "ranked" | "ai" | "quick";
type InfoModalKind = "leaderboard" | "howto" | "rules" | "shop" | null;

const VIEW_LABELS: Record<Exclude<HomeView, "hub">, string> = {
  lobbies: "Lobiler",
  ranked: "Dereceli Sefer",
  ai: "Yapay Zeka Kurultayı",
  quick: "Hızlı Maç",
};

function LoreAndRulesCodex({ isModal = false }: { isModal?: boolean }) {
  const pillars = [
    {
      icon: Star,
      title: "1. Kutsal Şehirler Her El Değişir",
      accent: "text-amber-300 border-amber-500/35",
      body: "Haritadaki Ötüken'den Viyana'ya uzanan 18 tarihî şehirden her maçın başında rastgele 10 tanesi altın yıldızla Kutsal Şehir ilan edilir.",
    },
    {
      icon: Crown,
      title: "2. 10 Şehirden 4'ünü Alan Kazanır",
      accent: "text-yellow-300 border-yellow-500/35",
      body: "Altın yıldızlı 10 Kutsal Şehirden 4 tanesini elinde toplayan Kağan anında tahta çıkar. Alternatif olarak 3 normal şehrini sahipsiz 1 Kutsal Şehir ile takas (3→1) edebilirsin.",
    },
    {
      icon: Shield,
      title: "3. 2500 Asker, Kira & Tahkimat",
      accent: "text-emerald-300 border-emerald-500/35",
      body: "Her Kağan 2500 Asker ile sefere başlar; boş şehir 300 Askere alınır, Er Meydanı geçişi +200 maaş verir. Kale (+2 savunma zarı) ve Taht kirayı artırır; askeri biten elenir.",
    },
    {
      icon: Swords,
      title: "4. Akın Düellosu (2 Zar Savaşı)",
      accent: "text-rose-300 border-rose-500/35",
      body: "Akın karesinden veya Akın kartıyla rakip şehre saldırırsın. Saldıran ve Savunan 2'şer zar atar; kazanan şehri alır, kaybeden saldıran 200 Asker ceza öder.",
    },
    {
      icon: Layers,
      title: "5. Kader Kartları (Tur Başı 100 Asker)",
      accent: "text-cyan-300 border-cyan-500/35",
      body: "El sınırı 5 karttır; zar sonrası her tur 100 Askerle yeni Kader kartı çekebilirsin. Akın içinde +Zar ve Kurgan'dan özel hamleler kaderi çevirir.",
    },
    {
      icon: ScrollText,
      title: "6. Tepki Zinciri & 3. Şahıs",
      accent: "text-purple-300 border-purple-500/35",
      body: "Sıra rakipteyken bile Red, X, Yasak Ferman, Çelik Ayna ile kritik kartları iptal edebilir veya geri yansıtabilir; 3. Şahıs kartlarıyla başkalarının düellosuna müdahale edebilirsin.",
    },
  ];

  return (
    <div className={isModal ? "space-y-4" : "rounded-2xl bg-stone-950/92 p-4 sm:p-5 gilded-border"}>
      <div className="flex flex-col gap-3 border-b border-amber-500/20 pb-3.5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/45 bg-amber-950/65 px-2.5 py-0.5 font-cinzel text-[10px] font-bold tracking-[0.18em] text-amber-300 uppercase">
              <ScrollText className="h-3 w-3" /> Bozkır Destanı · Kurultay Kanunnamesi
            </span>
            <span
              className="text-[11px] text-amber-400/80"
              style={{ fontFamily: "'Noto Sans Old Turkic', Cinzel, serif" }}
            >
              𐰆𐰺𐰆𐱁 · 𐱅𐰇𐰼𐰰
            </span>
          </div>
          <h3 className="mt-1.5 font-cinzelDeco text-base font-extrabold tracking-wider text-amber-100 sm:text-lg">
            Kadim Türk Şehirlerinin Bitmeyen Taht Kavgası
          </h3>
          <div className="mt-1.5 space-y-1.5 text-xs leading-relaxed text-stone-300 sm:text-[13px]">
            <p>
              Zamanların ötesinde Gök Tengri&apos;nin gölgesinde kadim bir Kurultay kuruldu. Ötüken&apos;in taş yazıtlarından Kaşgar ve Semerkant&apos;a, Konya ve Söğüt&apos;ten İstanbul, Belgrad ve Viyana kapılarına uzanan <strong className="text-amber-200">18 tarihî şehir</strong> tek bir bozkır haritasında mühürlendi. Tomris Hatun, Bilge Kağan, Alp Er Tunga ve Mete Han gibi kudretli Kağanlar, <strong className="text-amber-200">2500 Askerlik</strong> ordularıyla büyük taht için karşı karşıya gelir.
            </p>
            <p>
              Ancak bozkırda hiçbir fetih sıradan kalmaz: <strong className="text-amber-300">her yeni maçın başında bu 18 tarihî şehirden rastgele 10 tanesi Kutsal Şehir ilan edilir.</strong> Dün sıradan olan bir sınır kalesi bugün altın sancaklı kutsal bir hedefe dönüşebilir. Düellolarda zarlar çarpışır, Kurgan&apos;dan ruhlar uyanır ve <strong className="text-amber-300">10 Kutsal Şehirden 4&apos;ünü ele geçiren Kağan anında oyunu kazanır!</strong>
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 self-start rounded-xl border border-amber-500/40 bg-amber-950/45 px-3.5 py-2 text-center sm:flex-col sm:gap-0.5">
          <div className="flex items-center gap-1 font-cinzelDeco text-lg font-extrabold text-amber-300">
            <Star className="h-4 w-4 fill-amber-400 text-amber-300" />
            <span>4 / 10</span>
          </div>
          <span className="font-cinzel text-[10px] tracking-wider text-amber-200/85 uppercase">
            Kutsal Şehir = Zafer
          </span>
        </div>
      </div>

      <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {pillars.map((p) => {
          const Icon = p.icon;
          return (
            <div key={p.title} className={`rounded-xl border bg-black/45 p-3 ${p.accent.split(" ")[1]}`}>
              <div className={`flex items-center gap-1.5 font-cinzel text-xs font-bold ${p.accent.split(" ")[0]}`}>
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{p.title}</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-stone-300">
                {p.body}
              </p>
            </div>
          );
        })}
      </div>

      {/* EVREN ÖLÇEĞİNDE İHTİMAL HESAPLAMASI NOTU */}
      <div className="mt-3.5 rounded-xl border border-amber-400/35 bg-gradient-to-r from-amber-950/45 via-stone-950/90 to-rose-950/35 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-cinzel text-xs font-bold tracking-wider text-amber-300 uppercase">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" /> Sonsuz Tekrar Oynanabilirlik (Matematiksel Gerçek)
          </span>
          <span className="rounded-full border border-amber-400/50 bg-black/60 px-2.5 py-0.5 font-cinzel text-[10px] font-bold text-amber-200">
            10⁵⁸⁵+ Olası Maç (Satranç: 10¹²⁰)
          </span>
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-stone-200">
          Her el <strong className="text-amber-200">43.758 farklı Kutsal Şehir haritasından</strong> biriyle (<span className="text-stone-400">18&apos;in 10&apos;lu kombinasyonu</span>) ve <strong className="text-amber-200">248 kartlık destenin 248! (≈ 10⁴⁸⁷) farklı sıralamasıyla</strong> başlar. Tek bir zar atılmadan bile <strong className="text-amber-300">10⁴⁹²</strong>&apos;den fazla açılış dizilimi vardır; 60+ zar atışı ve düello kararları eklendiğinde toplam olası maç sayısı <strong className="text-amber-300">10⁵⁸⁵</strong>&apos;i (1&apos;in yanında 585 sıfır!) aşar. Evrenin yaşı yalnızca ~4,35 × 10¹⁷ saniyedir — yani <strong className="text-amber-100">evrenin başlangıcından beri her saniye yeni bir URUŞ eli oynansa bile, bir el asla diğeriyle aynı olmaz!</strong>
        </p>
      </div>
    </div>
  );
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
  onQuickMatch: _onQuickMatch,
  onQuickMatchSimulated,
  onToggleAiFill,
  onShuffleRoomAi,
  onStartMultiplayer,
  onLeaveRoom,
  onStartAiSolo,
  onStartTutorial,
  onOpenCatalog,
}: HomeScreenProps) {
  const [view, setView] = useState<HomeView>("hub");
  const [name, setName] = useState(initialName || "Bilge Kağan");
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [infoPopup, setInfoPopup] = useState<InfoModalKind>(null);
  const [installHintText, setInstallHintText] = useState<string | null>(null);
  const [audioPrefs, setAudioPrefs] = useState<AudioPrefs>(() => getAudioPrefs());
  const pwa = usePwaInstall();

  const handleInstallClick = async () => {
    const res = await pwa.triggerInstall();
    if (res === "manual") {
      setInstallHintText(getInstallPlatformHint());
    } else if (res === "accepted") {
      setInstallHintText(null);
    }
  };

  const stats = readLocalStats();
  const nameCheck = validatePlayerName(name);
  const myAvatar = getAvatarById(selectedAvatarId);

  const openMode = (target: Exclude<HomeView, "hub">) => {
    setView(target);
    if (target === "lobbies") onRefreshLobbies();
  };

  return (
    <div
      className="fixed inset-0 z-30 overflow-y-auto overflow-x-hidden bg-black font-sans text-stone-200 select-none"
      role="main"
      aria-label="URUŞ Ana Giriş Ekranı"
    >
      {/* Bozkır Arka Plan (mobil/tablet GPU dostu tek katman) */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-stone-950">
        <img
          src="/bg-steppe.jpg"
          alt="URUŞ Kadim Bozkır Arka Planı"
          decoding="async"
          className="h-full w-full object-cover object-center opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-stone-950/60 to-black/95" />
      </div>

      {/* Ana Konteyner */}
      <div
        className="relative z-10 mx-auto flex min-h-dvh w-full max-w-6xl flex-col justify-between gap-4 px-3 py-3 sm:px-6 sm:py-5"
        style={{
          paddingTop: "max(0.75rem, env(safe-area-inset-top))",
          paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
        }}
      >
        {/* SADE ÜST BAR */}
        <header className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl bg-stone-950/92 px-3.5 py-2.5 gilded-border">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/45 bg-gradient-to-b from-stone-900 to-black shadow-inner">
              <svg
                className="h-5 w-5 text-tengri-gold"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.9"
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
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-cinzelDeco text-xl font-extrabold tracking-widest gold-gradient-text sm:text-2xl">
                  URUŞ
                </h1>
                <span
                  className="hidden rounded border border-amber-500/35 bg-amber-950/40 px-1.5 py-0.5 text-[11px] text-amber-300 sm:inline-block"
                  style={{ fontFamily: "'Noto Sans Old Turkic', Cinzel, serif" }}
                >
                  𐰆𐰺𐰆𐱁
                </span>
                <span
                  className="inline-flex items-center gap-1 rounded-full border border-stone-800 bg-stone-900/80 px-2 py-0.5 text-[10px] font-medium"
                  title={connected ? "Sunucu Çevrimiçi" : connecting ? "Bağlanıyor" : "Çevrimdışı"}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      connected ? "bg-emerald-500" : connecting ? "animate-pulse bg-amber-400" : "bg-rose-500"
                    }`}
                  />
                  <span className="hidden text-stone-300 md:inline">
                    {connected ? "Çevrimiçi" : connecting ? "Bağlanıyor..." : "Çevrimdışı"}
                  </span>
                </span>
              </div>
              <p className="hidden font-marcellus text-[10px] tracking-wider text-amber-200/70 uppercase sm:block">
                4 Kutsal Şehir Zaferi
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Kompakt Profil & Nick Özeti */}
            <button
              type="button"
              onClick={() => setShowProfileModal(true)}
              className={`press-feedback group flex max-w-[205px] items-center gap-2 rounded-xl border px-2 py-1.5 text-left transition sm:max-w-[250px] ${
                nameCheck.ok
                  ? "border-amber-500/45 bg-stone-900/90 hover:border-amber-300"
                  : "border-rose-500/70 bg-rose-950/60"
              }`}
              title="Profili aç, istatistikleri gör ve takma adını düzenle"
            >
              <img
                src={myAvatar.img}
                alt={myAvatar.name}
                decoding="async"
                className="h-8 w-8 shrink-0 rounded-lg border border-amber-400/60 object-cover object-top"
              />
              <div className="min-w-0 flex-1 pr-0.5">
                <div className="flex items-center gap-1 font-cinzel text-xs font-bold text-amber-100">
                  <span className="truncate">{name.trim() || "İsimsiz Kağan"}</span>
                  <Pencil className="h-3 w-3 shrink-0 text-amber-400/80 group-hover:text-amber-200" />
                </div>
                <div className="truncate text-[10px] text-amber-300/80">
                  {nameCheck.ok ? "Profil · Nick & İstatistik" : "Geçersiz Ad!"}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setInfoPopup("shop")}
              className="press-feedback flex h-10 items-center gap-1.5 rounded-xl border border-amber-500/35 bg-stone-900/90 px-2.5 font-cinzel text-xs font-semibold text-amber-200/90 hover:border-amber-400"
              title="Bozkır Pazarı (Yakında)"
            >
              <ShoppingBag className="h-4 w-4 text-amber-300" />
              <span className="hidden md:inline">Bozkır Pazarı</span>
              <span className="inline-flex items-center gap-0.5 rounded bg-amber-950/80 px-1.5 py-0.5 text-[9px] font-bold text-amber-300 border border-amber-500/35">
                <Lock className="h-2.5 w-2.5" /> Yakında
              </span>
            </button>

            {onOpenCatalog && (
              <button
                type="button"
                onClick={onOpenCatalog}
                className="press-feedback flex h-10 items-center gap-1.5 rounded-xl border border-amber-500/35 bg-stone-900/90 px-3 font-cinzel text-xs font-semibold text-amber-100 hover:border-amber-400"
                title="Kart Kataloğu"
              >
                <Layers className="h-4 w-4 text-tengri-gold" />
                <span className="hidden sm:inline">Katalog</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowFeedbackModal(true)}
              className="press-feedback flex h-10 items-center gap-1.5 rounded-xl border border-amber-500/35 bg-stone-900/90 px-2.5 font-cinzel text-xs font-semibold text-amber-200 hover:border-amber-400"
              title="Hata bildir veya fikir yolla"
            >
              <MessageSquarePlus className="h-4 w-4 text-amber-300" />
              <span className="hidden lg:inline">Geri Bildirim</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSettingsModal(true)}
              className="press-feedback relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-stone-700 bg-stone-900/90 text-amber-200 hover:border-amber-400"
              aria-label="Ses ve Sunucu Ayarları"
              title="Ses & Sunucu Ayarları"
            >
              {audioPrefs.muted ? <VolumeX className="h-4 w-4 text-rose-300" /> : <Settings className="h-4 w-4" />}
            </button>

            {room && (
              <button
                type="button"
                onClick={onLeaveRoom}
                className="press-feedback flex h-10 items-center gap-1.5 rounded-xl border border-red-700/60 bg-red-950/75 px-3 font-cinzel text-xs font-bold text-red-200 hover:bg-red-900"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">ÇIKIŞ</span>
              </button>
            )}
          </div>
        </header>

        {/* ORTA İÇERİK */}
        <main className="my-auto flex flex-1 flex-col justify-center gap-4 py-2">
          {!nameCheck.ok && (
            <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/60 bg-rose-950/80 px-4 py-2.5 text-xs text-rose-100">
              <span className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 shrink-0 text-rose-300" />
                {nameCheck.error}
              </span>
              <button
                type="button"
                onClick={() => setShowProfileModal(true)}
                className="rounded-lg border border-rose-300/50 bg-rose-900/80 px-3 py-1 font-cinzel text-[11px] font-bold text-white"
              >
                Profili Düzenle
              </button>
            </div>
          )}

          {room ? (
            <WaitingRoomView
              room={room}
              mySeat={mySeat}
              onToggleAiFill={onToggleAiFill}
              onShuffleRoomAi={onShuffleRoomAi}
              onStartMultiplayer={onStartMultiplayer}
              onLeaveRoom={onLeaveRoom}
            />
          ) : view === "hub" ? (
            <section className="view-enter mx-auto flex w-full max-w-5xl flex-col gap-4 sm:gap-5">
              <div className="text-center">
                <span className="inline-block rounded-full border border-amber-500/35 bg-stone-950/80 px-3.5 py-1 font-cinzel text-[10px] font-bold tracking-[0.22em] text-amber-300 uppercase">
                  Bozkırın Canlı Tahtı
                </span>
                <h2 className="mt-2 font-cinzelDeco text-2xl font-extrabold tracking-wider text-amber-100 sm:text-3xl">
                  Seferini Seç, <span className="gold-gradient-text">{nameCheck.ok ? nameCheck.name : "Kağan"}</span>
                </h2>
                <p className="mt-1 text-xs text-stone-400 sm:text-sm">
                  4 Kutsal Şehri fetheden Bozkırın tek hâkimi olur.
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5">
                  {onStartTutorial && (
                    <button
                      type="button"
                      disabled={!nameCheck.ok}
                      onClick={() => nameCheck.ok && onStartTutorial(nameCheck.name, selectedAvatarId)}
                      className="press-feedback inline-flex items-center gap-2 rounded-full border border-amber-400/55 bg-amber-950/55 px-4 py-2 font-cinzel text-xs font-bold tracking-wider text-amber-200 shadow-lg hover:border-amber-300 hover:bg-amber-900/65 disabled:opacity-45"
                    >
                      <GraduationCap className="h-4 w-4 text-amber-300" />
                      ÖĞRETİCİYİ OYNA (REHBERLİ EĞİTİM)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setInfoPopup("rules")}
                    className="press-feedback inline-flex items-center gap-2 rounded-full border border-rose-400/55 bg-rose-950/50 px-4 py-2 font-cinzel text-xs font-bold tracking-wider text-amber-100 shadow-lg hover:border-amber-300 hover:bg-rose-900/60"
                  >
                    <ScrollText className="h-4 w-4 text-amber-300" />
                    DESTAN &amp; KURALLAR (4/10 KUTSAL ŞEHİR)
                  </button>
                </div>
              </div>

              {/* 4 TEMEL OYUN MODU KARTI (Hızlı Maç Ana Mod Olarak İlk Sırada) */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                <button
                  type="button"
                  onClick={() => openMode("quick")}
                  className="mode-card flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-b from-amber-950/45 to-stone-950/95 p-5 text-left gilded-border-active"
                >
                  <div className="flex w-full items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-400/60 bg-amber-500/20 text-amber-200">
                      <Zap className="h-5 w-5" />
                    </div>
                    <span className="rounded-full border border-amber-400/50 bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
                      3–5 KİŞİ
                    </span>
                  </div>
                  <div>
                    <h3 className="font-cinzel text-base font-bold tracking-wider text-amber-200">Hızlı Maç</h3>
                    <p className="mt-1 text-xs leading-relaxed text-stone-300">
                      Kişi sayısını seç ve doğrudan canlı eşleşme sırasına gir.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="flex cursor-not-allowed flex-col justify-between gap-4 rounded-2xl border border-stone-800/85 bg-stone-950/90 p-5 text-left opacity-75"
                >
                  <div className="flex w-full items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-stone-700 bg-stone-900 text-stone-400">
                      <Trophy className="h-5 w-5" />
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-950/65 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                      <Lock className="h-2.5 w-2.5" /> YAKINDA
                    </span>
                  </div>
                  <div>
                    <h3 className="font-cinzel text-base font-bold tracking-wider text-stone-300">Dereceli</h3>
                    <p className="mt-1 text-xs leading-relaxed text-stone-400">
                      Dereceli sezon yakında açılıyor. Şimdilik kurulum ve eşleşme kapalıdır.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openMode("ai")}
                  className="mode-card flex flex-col justify-between gap-4 rounded-2xl bg-stone-950/92 p-5 text-left gilded-border"
                >
                  <div className="flex w-full items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-500/45 bg-cyan-950/45 text-cyan-300">
                      <Bot className="h-5 w-5" />
                    </div>
                    <span className="rounded-full border border-cyan-500/45 bg-cyan-950/75 px-2.5 py-0.5 text-[10px] font-bold text-cyan-300">
                      {AI_ROSTER.length} RAKİP
                    </span>
                  </div>
                  <div>
                    <h3 className="font-cinzel text-base font-bold tracking-wider text-amber-100">Yapay Zeka Kurultayı</h3>
                    <p className="mt-1 text-xs leading-relaxed text-stone-400">
                      Farklı huylara sahip Türk kumandanlarına karşı tek kişilik talim seferi.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openMode("lobbies")}
                  className="mode-card flex flex-col justify-between gap-4 rounded-2xl bg-stone-950/92 p-5 text-left gilded-border"
                >
                  <div className="flex w-full items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-950/45 text-emerald-300">
                      <Users className="h-5 w-5" />
                    </div>
                    <span className="rounded-full border border-emerald-500/45 bg-emerald-950/75 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                      {publicLobbies.length} AÇIK
                    </span>
                  </div>
                  <div>
                    <h3 className="font-cinzel text-base font-bold tracking-wider text-amber-100">Lobiler</h3>
                    <p className="mt-1 text-xs leading-relaxed text-stone-400">
                      Açık odalara katıl, yeni lobi kur veya özel kodla arkadaşının masasına otur.
                    </p>
                  </div>
                </button>
              </div>

              {/* EVREN ÖLÇEĞİ İHTİMAL VİTRİNİ (Kompakt, Tıklayınca Destan & Kurallar Kitabını Açar) */}
              <button
                type="button"
                onClick={() => setInfoPopup("rules")}
                className="press-feedback group mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-stone-950/85 px-4 py-2.5 text-left transition hover:border-amber-400/65"
                title="Detaylı Destan, Kurallar ve Matematiksel Hesabı Gör"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/45 bg-amber-950/60 text-amber-300">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <p className="text-xs leading-snug text-stone-300">
                    <strong className="font-cinzel text-amber-200">10⁵⁸⁵+ Olasılık · Satrançtan (10¹²⁰) Katbekat Fazla:</strong>{" "}
                    Evrenin başlangıcından beri her saniye oynansa bile iki URUŞ eli asla aynı olmaz (43.758 Kutsal Harita · 248 Kader Kartı).
                  </p>
                </div>
                <span className="shrink-0 font-cinzel text-[11px] font-bold tracking-wider text-amber-300 group-hover:text-amber-200">
                  Kuralları Aç →
                </span>
              </button>
            </section>
          ) : (
            <div className="mx-auto flex w-full max-w-5xl flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setView("hub")}
                  className="press-feedback inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-stone-950/85 px-3.5 py-2 font-cinzel text-xs font-bold text-amber-200 hover:border-amber-400"
                >
                  <ArrowLeft className="h-4 w-4" /> Ana Menü
                </button>
                <span className="font-cinzel text-xs font-bold tracking-widest text-amber-300/85 uppercase">
                  {VIEW_LABELS[view]}
                </span>
              </div>

              {view === "lobbies" && (
                <LobbiesSubView
                  playerName={nameCheck.ok ? nameCheck.name : name}
                  nameOk={nameCheck.ok}
                  avatarId={selectedAvatarId}
                  connecting={connecting}
                  publicLobbies={publicLobbies}
                  onRefreshLobbies={onRefreshLobbies}
                  onJoinRoom={onJoinRoom}
                  onSpectateRoom={onSpectateRoom}
                  onCreateRoom={onCreateRoom}
                />
              )}

              {view === "ai" && (
                <AiKurultaySubView
                  playerName={nameCheck.ok ? nameCheck.name : name}
                  nameOk={nameCheck.ok}
                  avatarId={selectedAvatarId}
                  onStartAiSolo={onStartAiSolo}
                />
              )}

              {view === "quick" && (
                <QuickMatchSubView
                  playerName={nameCheck.ok ? nameCheck.name : name}
                  nameOk={nameCheck.ok}
                  avatarId={selectedAvatarId}
                  connecting={connecting}
                  realWaitingRooms={publicLobbies.filter((r) => !("isAmbient" in r))}
                  onJoinRoom={onJoinRoom}
                  onQuickMatchSimulated={(pName, cap, avId, roster) =>
                    onQuickMatchSimulated
                      ? onQuickMatchSimulated(pName, cap, avId, roster)
                      : _onQuickMatch(pName, "normal", cap, avId)
                  }
                />
              )}
            </div>
          )}

          {errorMsg && (
            <div className="mx-auto w-full max-w-4xl rounded-xl border border-rose-500/60 bg-rose-950/85 px-4 py-2.5 text-xs text-rose-100">
              {errorMsg}
            </div>
          )}
        </main>

        {/* ALT BİLGİ ÇUBUĞU */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-900/25 px-1 pt-2 font-cinzel text-[11px] text-stone-500">
          <span>URUŞ • BOZKIRIN CANLI TAHTI</span>
          <div className="flex flex-wrap items-center gap-4 text-stone-400">
            <button type="button" onClick={() => setInfoPopup("howto")} className="hover:text-amber-300">
              Nasıl Oynanır?
            </button>
            <button type="button" onClick={() => setInfoPopup("rules")} className="hover:text-amber-300">
              Kurallar
            </button>
            <button type="button" onClick={() => setInfoPopup("leaderboard")} className="hover:text-amber-300">
              Sıralama
            </button>
            <button type="button" onClick={() => setInfoPopup("shop")} className="hover:text-amber-300">
              Bozkır Pazarı
            </button>
            {!pwa.standalone && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="inline-flex items-center gap-1 rounded border border-emerald-500/45 bg-emerald-950/50 px-2 py-0.5 font-semibold text-emerald-200 hover:border-emerald-300"
                title="Tam ekran uygulama olarak ana ekrana ekle"
              >
                <Download className="h-3 w-3" /> Ana Ekrana Ekle
              </button>
            )}
            <button type="button" onClick={() => setShowFeedbackModal(true)} className="font-semibold text-amber-300 hover:text-amber-200">
              Geri Bildirim Yolla
            </button>
          </div>
        </footer>
        {installHintText && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/45 bg-stone-950 px-3 py-2 text-xs text-emerald-100">
            <span>📱 {installHintText}</span>
            <button type="button" onClick={() => setInstallHintText(null)} className="shrink-0 font-bold text-stone-400 hover:text-white">
              ✕
            </button>
          </div>
        )}
      </div>

      {showProfileModal && (
        <ProfileModal
          name={name}
          onNameChange={setName}
          avatarId={selectedAvatarId}
          onPickAvatar={() => setShowAvatarPicker(true)}
          stats={stats}
          onClose={() => setShowProfileModal(false)}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          audioPrefs={audioPrefs}
          onAudioPrefs={setAudioPrefs}
          wsUrl={wsUrl}
          onChangeWsUrl={onChangeWsUrl}
          onReconnect={onRefreshLobbies}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {showFeedbackModal && (
        <FeedbackModal
          defaultName={nameCheck.ok ? nameCheck.name : name}
          wsUrl={wsUrl}
          onClose={() => setShowFeedbackModal(false)}
        />
      )}

      {infoPopup && (
        <ModalShell
          title={
            infoPopup === "leaderboard"
              ? "Bozkır Sıralaması"
              : infoPopup === "rules"
                ? "Bozkır Destanı & Oyun Kuralları"
                : infoPopup === "shop"
                  ? "Bozkır Pazarı (Yakında)"
                  : "Nasıl Oynanır?"
          }
          maxWidth={infoPopup === "rules" ? "max-w-3xl" : "max-w-md"}
          onClose={() => setInfoPopup(null)}
        >
          {infoPopup === "leaderboard" && (
            <p className="text-xs leading-relaxed text-stone-300">
              Küresel Bozkır Dereceli Sıralaması yakında aktif olacak. Şimdilik Dereceli lobilerde 4 Kutsal Şehir zaferi toplayarak pratik yapabilirsin; kendi yerel istatistiklerin Profil penceresinde tutulur.
            </p>
          )}
          {infoPopup === "rules" && <LoreAndRulesCodex isModal />}
          {infoPopup === "howto" && (
            <ul className="list-disc space-y-2 pl-4 text-xs text-stone-300">
              <li>Sağ üstten profilini düzenle, ardından <strong className="text-amber-300">Hızlı Maç</strong> veya <strong className="text-amber-300">Lobiler</strong> üzerinden oyuna katıl.</li>
              <li>Sıran geldiğinde zar atıp toprak fethedebilir, kale/taht kurabilir ve elindeki kartları oynayabilirsin.</li>
              <li>Rakipler kart oynadığında elindeki <strong className="text-rose-300">Red, X, Yasak Ferman</strong> gibi tepki kartlarıyla müdahale edebilirsin.</li>
            </ul>
          )}
          {infoPopup === "shop" && <ShopLockedContent />}
        </ModalShell>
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
