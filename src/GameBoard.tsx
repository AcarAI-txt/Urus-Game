import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  Ban,
  Biohazard,
  BookOpen,
  Castle,
  Clock,
  Coins,
  Compass,
  Crown,
  Dices,
  Flame,
  Flag,
  Landmark,
  Maximize2,
  Menu,
  Minimize2,
  Mountain,
  Pause,
  Scroll,
  Shield,
  Shuffle,
  Sparkles,
  Star,
  Swords,
  Trophy,
  Users,
  Wheat,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  boardData,
  BOARD_SIZE,
  checkWin,
  cityIds,
  freshOwners,
  freshPlayers,
  HOLY_COUNT,
  HOLY_WIN_GOAL,
  isCorner,
  MAX_HAND,
  pickHoly,
  squareDistance,
  squarePosition,
  type CityState,
  type Player,
  type SquareType,
} from "./boardData";
import {
  ALL_CARDS,
  buildDeck,
  cardById,
  getCardRoleMeta,
  getEffect,
  getZarDeltas,
  hasEffect,
  isAkinCancelCard,
  isAkinStartCard,
  isMudahaleCard,
  isZarModCard,
  shuffle,
  type CardDef,
} from "./cardsData";
import { CatalogModal } from "./components/CatalogModal";
import { CardSetBadge, CardThumb, FaceUpCard } from "./components/CardVisual";
import { CardPreviewModal, GraveyardModal } from "./components/GraveyardModal";
import { HandDock } from "./components/HandDock";
import { HomeScreen, type CapacityOption, type CreateRoomOptions } from "./components/HomeScreen";
import { LobbyModal } from "./components/LobbyModal";
import { PlayerAvatar, PlayerSidebar } from "./components/PlayerSidebar";
import { TutorialCoach } from "./components/TutorialCoach";
import { WarriorPawn } from "./components/WarriorPawn";
import {
  applyAmbientMatchStageSnapshot,
  createAmbientRng,
  refreshAmbientLobbies,
  type AmbientLobbyEntry,
  type QuickMatchOpponentSlot,
} from "./ambientLobbies";
import { recordLocalCardPlay } from "./playerStats";
import { getInstallPlatformHint, usePwaInstall } from "./pwaInstall";
import { Die, faceRotation } from "./Dice";
import {
  getDefaultWsUrl,
  saveCustomWsUrl,
  type GameMode,
  type GameRosterEntry,
  type GameSnapshot,
  type PublicLobbySummary,
  type RoomInfo,
} from "./multiplayer";
import { buildDuelConfigFromCard } from "./duelHelpers";
import {
  AI_PROFILE_BY_ID,
  DEFAULT_AI_PLAYERS,
  getAiProfile,
  pickAiCancelDefenseCard,
  pickAiCounterReaction,
  pickAiDiscardIndex,
  pickAiDuelCardIndex,
  pickAiLoseReactionCard,
  pickAiMudahaleChoice,
  pickAiTurnCard,
  pickBestAttackTarget,
  pickBestEmptyCity,
  pickBestOwnCityToFortify,
  pickLeadingRival,
  pickRandomAiProfiles,
  shouldAiAcquireCity,
  shouldAiAttackBoardSquare,
  shouldAiBuyCard,
} from "./aiEngine";
import { loadSavedAvatarId, saveAvatarId } from "./avatarsData";
import {
  defaultDuelConfig,
  findAdjacentRivalCities,
  findCheapestOwnedCities,
  findFarthestRivalCities,
  findHighestRentRivalCities,
  findHighestSoldierRivalCities,
  findLeastCityPlayers,
  findLowestSoldierRivalCities,
  findMostValuableOwnedCities,
  findNearestRivalCities,
  findStrongRivalCities,
  getAttackableRivalCities,
  getOwnedCities,
  getOwnCitiesWithout,
  getRivalCities,
  getUnownedCities,
  isProtectedFromAkin,
  type AkinTargetKind,
  type BattleResultBanner,
  type DuelConfig,
  type DuelModal,
  type LogEntry,
  type Modal,
  type Phase,
  type StagedCardEntry,
  type WendigoModal,
} from "./gameTypes";
import {
  playDiceRoll,
  playStep,
  startLobbyMusic,
  stopLobbyMusic,
  unlockAndStartMusicIfWanted,
} from "./sound";

const STEP_MS = 280;
const ROLL_MS = 1300;
const START_BONUS = 200;
const CONQUER_COST = 300;
const TAX = 250;
const TAX_TAHT = 500;
const GOC_BONUS_MAX_INDEX = 15;

const typeIcon: Record<SquareType, LucideIcon> = {
  baslangic: Flag,
  sehir: Castle,
  akin: Swords,
  kader: Scroll,
  kader2: Sparkles,
  tapu: Landmark,
  manipulator: Shuffle,
  goc: Compass,
  kitlik: Wheat,
  kurgan: Mountain,
  kale: Shield,
  taht: Crown,
};

const DUEL_STEPS = [
  "Saldıran 1. zarını atıyor",
  "Savunan 1. zarını atıyor",
  "Saldıran 2. zarını atıyor",
  "Savunan 2. zarını atıyor",
];

interface ReactionLayer {
  caster: number;
  cardId: string;
  onAllow: () => void;
  onNegated: (deletedByX: boolean) => void;
  onReflect?: (reflectorId: number) => void;
}

const EMBER_SPARKS = [
  { left: "6%", dur: "5.2s", delay: "0s", drift: "18px" },
  { left: "14%", dur: "6.4s", delay: "1.1s", drift: "-14px" },
  { left: "22%", dur: "4.9s", delay: "2.3s", drift: "22px" },
  { left: "30%", dur: "5.8s", delay: "0.6s", drift: "-16px" },
  { left: "38%", dur: "6.9s", delay: "1.9s", drift: "14px" },
  { left: "46%", dur: "5.1s", delay: "2.8s", drift: "-20px" },
  { left: "54%", dur: "4.7s", delay: "0.4s", drift: "16px" },
  { left: "62%", dur: "6.3s", delay: "1.5s", drift: "-18px" },
  { left: "70%", dur: "5.4s", delay: "3.1s", drift: "20px" },
  { left: "78%", dur: "6.7s", delay: "0.9s", drift: "-22px" },
  { left: "86%", dur: "5.0s", delay: "2.1s", drift: "14px" },
  { left: "93%", dur: "5.9s", delay: "1.3s", drift: "-15px" },
];

function BoardCornerOrnament({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={`board-corner-ornament ${className}`} aria-hidden="true">
      <path d="M2 22V6C2 3.8 3.8 2 6 2H22" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M6 16V8C6 6.9 6.9 6 8 6H16" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.65" />
      <circle cx="6.5" cy="6.5" r="2.2" fill="currentColor" />
    </svg>
  );
}

function WarClashEmblem() {
  return (
    <div className="war-clash-emblem" aria-hidden="true">
      <span className="war-shockwave" />
      <svg viewBox="0 0 24 24" className="war-sword-left h-5 w-5 text-rose-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M4 20L19 5M14 4h6v6M7 13l4 4" />
      </svg>
      <svg viewBox="0 0 24 24" className="war-sword-right -ml-3 h-5 w-5 text-amber-300" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M4 20L19 5M14 4h6v6M7 13l4 4" />
      </svg>
    </div>
  );
}

function WolfHeadRelief({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`h-11 w-11 shrink-0 text-amber-400/75 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] ${flip ? "-scale-x-100" : ""}`}
    >
      <path
        d="M10 48L14 26L10 14L22 20L32 10L38 22L54 27L52 34L42 36L46 41L36 44L24 52Z"
        fill="url(#wolfGrad)"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M22 25L30 22L36 27" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.6" />
      <circle cx="33" cy="27" r="1.8" fill="#fbbf24" />
      <defs>
        <linearGradient id="wolfGrad" x1="10" y1="10" x2="54" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6b4b28" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#26170b" stopOpacity="0.95" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function GameBoard() {
  const [players, setPlayers] = useState<Player[]>(freshPlayers);
  const [aiPlayers, setAiPlayers] = useState<Record<number, boolean>>(() => ({ ...DEFAULT_AI_PLAYERS }));
  const [owners, setOwners] = useState<Record<number, CityState>>(freshOwners);
  const [holy, setHoly] = useState<number[]>([]);
  const [turn, setTurn] = useState(0);
  const [round, setRound] = useState(1);
  const [bankPool, setBankPool] = useState(3000);
  const [phase, setPhase] = useState<Phase>("roll");
  const [modal, setModal] = useState<Modal | null>(null);
  const [winner, setWinner] = useState<number | null>(null);
  const winnerRef = useRef<number | null>(winner);
  winnerRef.current = winner;
  const [stayAsEliminatedViewer, setStayAsEliminatedViewer] = useState(false);
  const [dice, setDice] = useState<[number, number]>([1, 1]);
  const [rots, setRots] = useState([{ x: 0, y: 0 }, { x: 0, y: 0 }]);
  const [dRot, setDRot] = useState({ x: 0, y: 0 });
  const [dRolling, setDRolling] = useState(false);
  const [log, setLog] = useState<LogEntry[]>([{ id: 0, text: "Kurultay toplandı. Sefer başlıyor." }]);
  const [hop, setHop] = useState(0);
  const [deckSize, setDeckSize] = useState(0);
  const [grave, setGrave] = useState<string[]>([]);
  const [lastRollSum, setLastRollSum] = useState(0);
  const [korKinState, setKorKinState] = useState<{ target: number; caster: number } | null>(null);
  const [kervanAmbushOwner, setKervanAmbushOwner] = useState<number | null>(null);
  const [boughtCardThisTurn, setBoughtCardThisTurn] = useState(false);
  const [clashActive, setClashActive] = useState(false);
  const [stagedCards, setStagedCards] = useState<StagedCardEntry[]>([]);
  const stagedCardsRef = useRef<StagedCardEntry[]>(stagedCards);
  stagedCardsRef.current = stagedCards;
  const pendingStageNoteRef = useRef<{ uid: number; at: number } | null>(null);
  const [cornerCards, setCornerCards] = useState<(StagedCardEntry & { expiresAt: number })[]>([]);
  const [dismissedCardUids, setDismissedCardUids] = useState<number[]>([]);
  const prevStagedUidsRef = useRef<Map<number, StagedCardEntry>>(new Map());

  useEffect(() => {
    const prevMap = prevStagedUidsRef.current;
    const curIds = new Set(stagedCards.map((c) => c.uid));
    const newlyRemoved: StagedCardEntry[] = [];
    for (const [uid, entry] of prevMap.entries()) {
      if (!curIds.has(uid)) newlyRemoved.push(entry);
    }
    const nextMap = new Map<number, StagedCardEntry>();
    for (const sc of stagedCards) nextMap.set(sc.uid, sc);
    prevStagedUidsRef.current = nextMap;

    if (newlyRemoved.length > 0) {
      const now = Date.now();
      setCornerCards((prev) => {
        const filtered = prev.filter((c) => c.expiresAt > now && !curIds.has(c.uid));
        const added = newlyRemoved.map((c) => ({ ...c, expiresAt: now + 4000 }));
        return [...filtered, ...added].slice(-2);
      });
      const tid = window.setTimeout(() => {
        const checkNow = Date.now();
        setCornerCards((prev) => prev.filter((c) => c.expiresAt > checkNow));
      }, 4050);
      return () => window.clearTimeout(tid);
    }
  }, [stagedCards]);
  const [cardHold, setCardHold] = useState(false);
  const [previewCardId, setPreviewCardId] = useState<string | null>(null);
  const [flashSq, setFlashSq] = useState<number | null>(null);
  const [battleBanner, setBattleBanner] = useState<BattleResultBanner | null>(null);
  const [dismissedBannerId, setDismissedBannerId] = useState<number | null>(null);
  const battleBannerSeqRef = useRef(0);
  useEffect(() => {
    if (!battleBanner) return;
    const bid = battleBanner.id;
    const stayMs = battleBanner.blockerCardId ? 4800 : 3400;
    const tid = window.setTimeout(() => {
      setBattleBanner((cur) => (cur?.id === bid ? null : cur));
    }, stayMs);
    return () => window.clearTimeout(tid);
  }, [battleBanner?.id]);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [holyHudOpen, setHolyHudOpen] = useState(false);
  const [boardPickListOpen, setBoardPickListOpen] = useState(false);
  const [tutorialStep, setTutorialStep] = useState<number | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [iosFsHint, setIosFsHint] = useState(false);
  const pwa = usePwaInstall();

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      const el = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
      };
      if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
      } else if (pwa.hasPrompt) {
        await pwa.triggerInstall();
      } else {
        setIosFsHint((v) => !v);
      }
    } catch {
      if (pwa.hasPrompt) {
        await pwa.triggerInstall();
      } else {
        setIosFsHint((v) => !v);
      }
    }
  }

  const [mpRole, setMpRole] = useState<"solo" | "host" | "guest" | "spectator">("solo");
  const [mpSeat, setMpSeat] = useState<number>(3);
  const [activeSeats, setActiveSeats] = useState<Record<number, boolean>>({ 0: true, 1: true, 2: true, 3: true, 4: false });
  const [localOverlay, setLocalOverlay] = useState<"catalog" | "graveyardView" | null>(null);
  const [showHome, setShowHome] = useState(true);
  const [lobbyOpen, setLobbyOpen] = useState(false);
  const [gameMode, setGameMode] = useState<GameMode>("normal");
  const [publicLobbies, setPublicLobbies] = useState<PublicLobbySummary[]>([]);
  const [ambientLobbies, setAmbientLobbies] = useState<AmbientLobbyEntry[]>(() => refreshAmbientLobbies([]));
  const [ambientRoomCode, setAmbientRoomCode] = useState<string | null>(null);
  const ambientRoomCodeRef = useRef<string | null>(null);
  ambientRoomCodeRef.current = ambientRoomCode;
  const ambientWatchRngRef = useRef<(() => number) | null>(null);
  const [retiredAmbientCodes, setRetiredAmbientCodes] = useState<string[]>([]);
  const [quickMaskedSeats, setQuickMaskedSeats] = useState<Record<number, boolean>>({});
  const [wsUrl, setWsUrl] = useState<string>(() => getDefaultWsUrl());
  const [mpConnected, setMpConnected] = useState(false);
  const [mpConnecting, setMpConnecting] = useState(false);
  const [mpError, setMpError] = useState<string | null>(null);
  const [roomInfo, setRoomInfo] = useState<RoomInfo | null>(null);
  const [myPreferredName, setMyPreferredName] = useState(() => {
    try {
      return localStorage.getItem("urus_player_name_v1") || "Bilge Kağan";
    } catch {
      return "Bilge Kağan";
    }
  });
  const [preferredAvatarId, setPreferredAvatarId] = useState<string>(() => loadSavedAvatarId());
  const TURN_TIME_SECONDS = 25;
  const [turnSeconds, setTurnSeconds] = useState<number>(TURN_TIME_SECONDS);
  const [syncedTimerPaused, setSyncedTimerPaused] = useState<boolean>(false);
  const wasTimerPausedRef = useRef<boolean>(false);
  const [duelUnlockAt, setDuelUnlockAt] = useState<number>(0);
  const [duelLockNow, setDuelLockNow] = useState<number>(0);
  const [akinTimerSec, setAkinTimerSec] = useState<number | null>(null);
  const [syncedAkinTimer, setSyncedAkinTimer] = useState<number | null>(null);

  useEffect(() => {
    if (modal?.kind !== "duel" || duelUnlockAt <= Date.now()) return;
    setDuelLockNow(Date.now());
    const iv = window.setInterval(() => {
      const now = Date.now();
      setDuelLockNow(now);
      if (now >= duelUnlockAt) window.clearInterval(iv);
    }, 250);
    return () => window.clearInterval(iv);
  }, [modal?.kind, duelUnlockAt]);

  const wsRef = useRef<WebSocket | null>(null);
  const mpRoleRef = useRef<"solo" | "host" | "guest" | "spectator">(mpRole);
  const mpSeatRef = useRef<number>(mpSeat);
  const activeSeatsRef = useRef<Record<number, boolean>>(activeSeats);
  const mpModalActsRef = useRef<Record<string, () => void>>({});
  const modalDomRef = useRef<HTMLDivElement | null>(null);
  const bypassTrustRef = useRef(false);
  const intentionalLeaveRef = useRef(false);
  const reconnectTimerRef = useRef<number | null>(null);
  const mpCodeRef = useRef<string | null>(null);
  const onRemoteActRef = useRef<(fromSeat: number, key: string) => void>(() => {});
  mpRoleRef.current = mpRole;
  mpSeatRef.current = mpSeat;
  activeSeatsRef.current = activeSeats;
  mpCodeRef.current = roomInfo?.code ?? null;

  const MP_SESSION_KEY = "urus_mp_session_v1";
  const saveMpSession = (code: string, seat: number, token: string, name: string, serverUrl: string) => {
    try {
      localStorage.setItem(MP_SESSION_KEY, JSON.stringify({ code, seat, token, name, wsUrl: serverUrl }));
    } catch {
      // ignore storage quota errors
    }
  };
  const loadMpSession = (): { code: string; seat: number; token: string; name: string; wsUrl: string } | null => {
    try {
      const raw = localStorage.getItem(MP_SESSION_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as { code: string; seat: number; token: string; name: string; wsUrl: string };
    } catch {
      return null;
    }
  };
  const clearMpSession = () => {
    try {
      localStorage.removeItem(MP_SESSION_KEY);
    } catch {
      // ignore
    }
  };
  const modalRef = useRef<Modal | null>(modal);
  modalRef.current = modal;
  const [lastWonAkin, setLastWonAkin] = useState<{
    turn: number;
    def: number;
    conquered: boolean;
    usedLoot: boolean;
    usedBounty: boolean;
    usedParali: boolean;
    usedKizilTug?: boolean;
  } | null>(null);

  const playersRef = useRef<Player[]>(players);
  const ownersRef = useRef<Record<number, CityState>>(owners);
  const holyRef = useRef<number[]>(holy);
  const turnRef = useRef(turn);
  const roundRef = useRef(round);
  const bankRef = useRef(bankPool);
  const korKinRef = useRef(korKinState);
  const kervanAmbushRef = useRef(kervanAmbushOwner);
  holyRef.current = holy;
  turnRef.current = turn;
  roundRef.current = round;
  bankRef.current = bankPool;
  korKinRef.current = korKinState;
  kervanAmbushRef.current = kervanAmbushOwner;

  const timers = useRef<number[]>([]);
  const aiTurnCardsRef = useRef(0);
  const aiDuelCardsRef = useRef(0);
  const logId = useRef(0);
  const stageUidRef = useRef(0);
  const deckRef = useRef<string[]>([]);
  const graveRef = useRef<string[]>([]);
  const afterRef = useRef<Phase>("end");
  const akinVsCountRef = useRef<Record<string, number>>({});
  const spartacusContRef = useRef<(() => void) | null>(null);
  const sonSahneContRef = useRef<(() => void) | null>(null);

  const reactionStackRef = useRef<ReactionLayer[]>([]);
  const kervanContRef = useRef<((interceptedBy: number | null, ipek: boolean) => void) | null>(null);
  const sahteContRef = useRef<(() => void) | null>(null);
  const discardContRef = useRef<(() => void) | null>(null);
  const bayezidContRef = useRef<(() => void) | null>(null);
  const duelTempRef = useRef<DuelModal | null>(null);
  const postDuelHookRef = useRef<(() => void) | null>(null);
  const akinLoseContRef = useRef<((saved: boolean, savedByCardId?: string) => void) | null>(null);
  const bolVeYonetContRef = useRef<(() => void) | null>(null);
  const optionalOfferContRef = useRef<((useIt: boolean) => void) | null>(null);

  const updatePlayers = (fn: (ps: Player[]) => Player[]): Player[] => {
    const next = fn(playersRef.current);
    playersRef.current = next;
    setPlayers(next);
    return next;
  };

  const updateOwners = (fn: (own: Record<number, CityState>) => Record<number, CityState>): Record<number, CityState> => {
    const next = fn(ownersRef.current);
    ownersRef.current = next;
    setOwners(next);
    return next;
  };

  const addToBank = (amount: number) => {
    const next = Math.max(0, bankRef.current + amount);
    bankRef.current = next;
    setBankPool(next);
    return next;
  };

  useEffect(() => {
    const h = pickHoly();
    holyRef.current = h;
    setHoly(h);
    deckRef.current = buildDeck(1);
    graveRef.current = [];
    syncPiles();
    return () => timers.current.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    if ((phase !== "roll" && phase !== "end") || modal !== null || winner !== null) return;
    const over = players.find((p) => p.hand.length > MAX_HAND);
    if (!over) return;
    afterRef.current = phase;
    openModal({ kind: "handLimit", player: over.id, forDraw: false, returnPhase: phase });
  }, [players, phase, modal, winner]);

  const duelTriggerKey =
    modal?.kind === "duel"
      ? `d-${modal.cfg.sq}-${modal.rolls.length}`
      : modal?.kind === "wendigo"
        ? `w-${modal.cfg.sq}-${modal.burnedAtk}-${modal.burnedDef}`
        : "";

  useEffect(() => {
    if (!duelTriggerKey) return;
    setClashActive(true);
    const id = window.setTimeout(() => setClashActive(false), 380);
    return () => clearTimeout(id);
  }, [duelTriggerKey]);

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  const triggerFlashSquare = (sq: number) => {
    setFlashSq(sq);
    later(() => setFlashSq((cur) => (cur === sq ? null : cur)), 2200);
  };
  const triggerBattleBanner = (
    cfg: Pick<DuelConfig, "atk" | "def" | "sq" | "compensationInsteadOfCity" | "winEmptyCity">,
    won: boolean,
    scoreText: string,
    customSubline?: string,
    blocker?: { playerId: number; cardId: string; customHeadline?: string },
  ) => {
    const atkP = playersRef.current[cfg.atk];
    const defP = playersRef.current[cfg.def];
    const sqName = boardData[cfg.sq]?.name ?? "Şehir";
    if (!atkP || !defP) return;
    const blockerP = blocker ? playersRef.current[blocker.playerId] : undefined;
    const blockerCard = blocker ? cardById(blocker.cardId) : undefined;
    const headline =
      blocker?.customHeadline ??
      (won
        ? cfg.compensationInsteadOfCity > 0
          ? `${atkP.name.toUpperCase()} ZAFER KAZANDI!`
          : cfg.winEmptyCity
            ? `${sqName.toUpperCase()} YERLE BİR OLDU!`
            : `${sqName.toUpperCase()} FETHEDİLDİ!`
        : `${sqName.toUpperCase()} ${defP.name.toUpperCase()} ELİNDE KALDI!`);
    const subline =
      customSubline ??
      (won ? `${atkP.name} (${scoreText}) savunmayı kırdı` : `${defP.name} (${scoreText}) akını püskürttü`);
    const nextId = Date.now() * 100 + (++battleBannerSeqRef.current % 100);
    setBattleBanner({
      id: nextId,
      atkId: atkP.id,
      atkName: atkP.name,
      atkColor: atkP.color,
      atkAvatarId: atkP.avatarId,
      defId: defP.id,
      defName: defP.name,
      defColor: defP.color,
      defAvatarId: defP.avatarId,
      sqName,
      won,
      scoreText,
      headline,
      subline,
      blockerId: blockerP?.id,
      blockerName: blockerP?.name,
      blockerAvatarId: blockerP?.avatarId,
      blockerCardId: blocker?.cardId,
      blockerCardName: blockerCard?.name,
    });
  };
  const addLog = (text: string) => {
    setLog((l) => [{ id: ++logId.current, text }, ...l].slice(0, 18));
    const pending = pendingStageNoteRef.current;
    if (
      pending &&
      Date.now() - pending.at < 6000 &&
      !/^(⏱️|🎲|📢|🔄 Tur |Sıra )/.test(text) &&
      !text.includes("süresi doldu") &&
      !text.includes("zar attı:") &&
      !text.includes("zar seçiyor")
    ) {
      pendingStageNoteRef.current = null;
      const uid = pending.uid;
      setStagedCards((prev) => prev.map((c) => (c.uid === uid ? { ...c, note: text } : c)));
      setCornerCards((prev) => prev.map((c) => (c.uid === uid ? { ...c, note: text } : c)));
    }
  };
  const syncPiles = () => {
    setDeckSize(deckRef.current.length);
    setGrave([...graveRef.current]);
  };

  const active = players[turn];

  function eliminateBankruptPlayer(pi: number) {
    const targetP = playersRef.current[pi];
    if (!targetP || targetP.soldiers > 0 || activeSeatsRef.current[pi] === false || winnerRef.current !== null) return;
    targetP.hand.forEach((cid) => sendToGrave(cid));
    updateOwners((own) => {
      const copy = { ...own };
      for (const id of cityIds) {
        if (copy[id].owner === pi) {
          copy[id] = { ...copy[id], owner: null, taht: false, kale: false, kaleBonus: 2 };
        }
      }
      return copy;
    });
    updatePlayers((ps) =>
      ps.map((p, i) => (i === pi ? { ...p, soldiers: 0, hand: [], position: -1, debts: [] } : p)),
    );
    const nextSeats = { ...activeSeatsRef.current, [pi]: false };
    activeSeatsRef.current = nextSeats;
    setActiveSeats(nextSeats);
    addLog(`💀 ${targetP.name} ordusu sıfırlandığı için seferden elendi!`);

    const survivors = playersRef.current.filter((p) => nextSeats[p.id] !== false);
    if (survivors.length === 1) {
      declareWinner(survivors[0].id);
      return;
    }
    if (turnRef.current === pi && winnerRef.current === null) {
      setModal(null);
      advanceTurnFrom(pi);
    }
  }

  // ---------- İflas & Sıfır Asker Koruması (Asena, Umay Ana, Çöl Kaplanı) ----------
  function checkZeroSoldierRescue(pi: number) {
    const p = playersRef.current[pi];
    if (!p || p.soldiers > 0 || activeSeatsRef.current[pi] === false) return;

    if (p.hand.includes("yeni-asena")) {
      const idx = p.hand.indexOf("yeni-asena");
      removeCardFromHand(pi, idx);
      sendToGrave("yeni-asena");
      addToBank(-300);
      updatePlayers((ps) => ps.map((pl, i) => (i === pi ? { ...pl, soldiers: 300, position: 0 } : pl)));
      addLog(`🐺 Asena! ${p.name} iflastan kurtuldu (+300 Asker) ve Er Meydanı'na ışınlandı.`);
      return;
    }

    if (p.hand.includes("etki-umay-ana")) {
      const idx = p.hand.indexOf("etki-umay-ana");
      removeCardFromHand(pi, idx);
      sendToGrave("etki-umay-ana");
      addToBank(-400);
      updatePlayers((ps) => ps.map((pl, i) => (i === pi ? { ...pl, soldiers: pl.soldiers + 400 } : pl)));
      addLog(`✨ Umay Ana'nın Şefkati: ${p.name} bankadan 400 Asker aldı.`);
      return;
    }

    if (p.hand.includes("yeni-oruc-reis")) {
      const idx = p.hand.indexOf("yeni-oruc-reis");
      removeCardFromHand(pi, idx);
      sendToGrave("yeni-oruc-reis");
      addToBank(-250);
      updatePlayers((ps) => ps.map((pl, i) => (i === pi ? { ...pl, soldiers: pl.soldiers + 250 } : pl)));
      addLog(`⛵ Oruç Reis'in Kızıl Sakalı: ${p.name} (<200) bankadan +250 Asker aldı!`);
      return;
    }

    if (p.hand.includes("savunma-col-kaplani")) {
      const idx = p.hand.indexOf("savunma-col-kaplani");
      removeCardFromHand(pi, idx);
      sendToGrave("savunma-col-kaplani");
      let total = 0;
      updatePlayers((ps) => {
        const next = ps.map((pl, i) => {
          if (i === pi) return pl;
          const gift = Math.min(200, pl.soldiers);
          total += gift;
          return { ...pl, soldiers: pl.soldiers - gift };
        });
        return next.map((pl, i) => (i === pi ? { ...pl, soldiers: pl.soldiers + total } : pl));
      });
      addLog(`🦁 Çöl Kaplanı: ${p.name} için herkes yardım etti (+${total} Asker).`);
      return;
    }

    const senetLender = playersRef.current.find(
      (pl) => pl.id !== pi && pl.soldiers >= 500 && pl.hand.includes("yeni-kan-senetleri") && activeSeatsRef.current[pl.id] !== false,
    );
    if (senetLender) {
      askOptionalCard(
        senetLender.id,
        "yeni-kan-senetleri",
        "Kan Senetleri",
        `${p.name} iflas etmek üzere! 500 Asker borç verip sonraki 3 Er Meydanı maaşına el koymak ister misin?`,
        (useIt) => {
          if (useIt) {
            const sIdx = playersRef.current[senetLender.id].hand.indexOf("yeni-kan-senetleri");
            if (sIdx !== -1 && playersRef.current[senetLender.id].soldiers >= 500) {
              playWithReaction(
                senetLender.id,
                sIdx,
                () => {
                  updatePlayers((ps) =>
                    ps.map((pl, i) =>
                      i === senetLender.id
                        ? { ...pl, soldiers: pl.soldiers - 500 }
                        : i === pi
                          ? { ...pl, soldiers: pl.soldiers + 500, salaryRedirect: { toPlayer: senetLender.id, turnsLeft: 3 } }
                          : pl,
                    ),
                  );
                  addLog(`📜 Kan Senetleri! ${senetLender.name}, ${p.name}'e 500 Asker borç verdi (3 tur maaş haczi)!`);
                  setModal(null);
                  setPhase(afterRef.current);
                },
                () => {
                  setModal(null);
                  eliminateBankruptPlayer(pi);
                },
              );
              return;
            }
          }
          eliminateBankruptPlayer(pi);
        },
      );
      return;
    }
    eliminateBankruptPlayer(pi);
  }

  /** Asker kaybında Bjorn Ironside koruması (%50) uygular. */
  function effectiveLoss(pi: number, rawAmount: number): number {
    if (rawAmount <= 0) return 0;
    const hasBjorn =
      playersRef.current[pi].hand.includes("yeni-bjorn-ironside") &&
      getOwnedCities(pi, ownersRef.current).length > 0;
    return hasBjorn ? Math.floor(rawAmount / 2) : rawAmount;
  }

  // ---------- Kart motoru & Anında Tetiklenen Kartlar ----------
  function stageCard(
    playerId: number,
    cardId: string,
    role: "primary" | "reaction" = "primary",
    autoClearMs = 4200,
    note?: string,
  ) {
    const uid = ++stageUidRef.current;
    const cardDef = cardById(cardId);
    const curM = modalRef.current;
    const isDefenseOrReaction =
      role === "reaction" ||
      curM?.kind === "akinCancelReaction" ||
      curM?.kind === "akinLoseReaction" ||
      curM?.kind === "spartacusReaction" ||
      curM?.kind === "mudahaleSide" ||
      Boolean(cardDef && (isAkinCancelCard(cardDef) || isMudahaleCard(cardDef) || cardDef.set === "Savunma" || cardDef.trigger === "rakip_hamlesi"));
    const effectiveRole: "primary" | "reaction" = isDefenseOrReaction ? "reaction" : role;
    const warPinned =
      curM?.kind === "akinTarget" ||
      curM?.kind === "akinCancelReaction" ||
      curM?.kind === "duel" ||
      curM?.kind === "wendigo" ||
      curM?.kind === "akinLoseReaction" ||
      Boolean(cardDef && (isAkinStartCard(cardDef) || isAkinCancelCard(cardDef) || isMudahaleCard(cardDef) || cardDef.trigger === "akin_icinde"));

    setCardHold(true);
    later(() => setCardHold(false), 900);

    if (!note || note.startsWith("⚔️ Savaş İçi Kart:") || note.startsWith("🎯 ")) {
      pendingStageNoteRef.current = { uid, at: Date.now() };
    } else {
      pendingStageNoteRef.current = null;
    }

    setStagedCards((prev) => [...prev, { uid, cardId, playerId, role: effectiveRole, status: "entering", warPinned, note }]);
    later(() => {
      setStagedCards((prev) => prev.map((c) => (c.uid === uid && c.status === "entering" ? { ...c, status: "active" } : c)));
    }, 220);
    if (autoClearMs > 0) {
      later(() => {
        setStagedCards((prev) => prev.map((c) => (c.uid === uid ? { ...c, status: "toGrave" } : c)));
        later(() => {
          setStagedCards((prev) => prev.filter((c) => c.uid !== uid));
        }, 320);
      }, autoClearMs);
    }
    return uid;
  }

  function flushNonWarStagedCardsToGrave() {
    setStagedCards((prev) => prev.map((c) => (c.warPinned ? c : { ...c, status: "toGrave" })));
    later(() => {
      setStagedCards((prev) => prev.filter((c) => c.warPinned || c.status !== "toGrave"));
    }, 320);
  }

  function flushStagedCardsToGrave(graceMs = 2600) {
    const uidsToClear = stagedCardsRef.current.map((c) => c.uid);
    if (uidsToClear.length === 0) return;
    const clearSet = new Set(uidsToClear);
    const runFlush = () => {
      setStagedCards((prev) => prev.map((c) => (clearSet.has(c.uid) ? { ...c, status: "toGrave" } : c)));
      later(() => {
        setStagedCards((prev) => prev.filter((c) => !clearSet.has(c.uid) || c.status !== "toGrave"));
      }, 320);
    };
    if (graceMs <= 0) runFlush();
    else later(runFlush, graceMs);
  }

  function triggerInstantCard(pi: number, cid: string): boolean {
    const card = cardById(cid);
    if (!card || card.trigger !== "aninda") return false;
    stageCard(pi, cid, "primary", 3000);

    if (cid === "ekn-kut-kaybi") {
      const activeList = playersRef.current.filter((p) => activeSeatsRef.current[p.id] !== false);
      const maxS = Math.max(...activeList.map((p) => p.soldiers));
      updatePlayers((ps) =>
        ps.map((p) => {
          if (activeSeatsRef.current[p.id] === false || p.soldiers !== maxS) return p;
          const lost = Math.floor(p.soldiers * 0.25);
          addToBank(lost);
          addLog(`⚡ Kut'un Kaybı! ${p.name} askerlerinin %25'ini (${lost}) bankaya kaybetti.`);
          return { ...p, soldiers: p.soldiers - lost };
        }),
      );
      sendToGrave(cid);
      return true;
    }

    if (cid === "tepki-itbarak-istilasi") {
      addLog(`⚡ İtbarak İstilası! Herkes her şehri için bankaya 50 Asker ödüyor.`);
      updatePlayers((ps) =>
        ps.map((p) => {
          if (activeSeatsRef.current[p.id] === false) return p;
          const owned = getOwnedCities(p.id, ownersRef.current);
          const cost = owned.length * 50;
          if (p.soldiers >= cost) {
            addToBank(cost);
            return { ...p, soldiers: p.soldiers - cost };
          }
          // Ödeyemediği şehirleri sahipsiz bırak
          const canKeep = Math.floor(p.soldiers / 50);
          const paid = canKeep * 50;
          addToBank(paid);
          const drop = owned.slice(canKeep);
          if (drop.length > 0) {
            updateOwners((own) => {
              const copy = { ...own };
              for (const sq of drop) copy[sq] = { ...copy[sq], owner: null, taht: false, kale: false };
              return copy;
            });
            addLog(`${p.name} ${drop.length} şehrini İtbarak'a bıraktı!`);
          }
          return { ...p, soldiers: p.soldiers - paid };
        }),
      );
      sendToGrave(cid);
      return true;
    }

    if (cid === "tepki-abasi-surusu") {
      const activeList = playersRef.current.filter((p) => activeSeatsRef.current[p.id] !== false);
      const maxS = Math.max(...activeList.map((p) => p.soldiers));
      const target = activeList.find((p) => p.soldiers === maxS);
      if (target) {
        if (target.soldiers >= 400) {
          updatePlayers((ps) => ps.map((p) => (p.id === target.id ? { ...p, soldiers: p.soldiers - 400 } : p)));
          addToBank(400);
          addLog(`👹 Abası Sürüsü! En zengin ${target.name} bankaya 400 Asker ödedi.`);
        } else {
          const val = findMostValuableOwnedCities(target.id, ownersRef.current);
          if (val.length > 0) {
            updateOwners((own) => ({ ...own, [val[0]]: { ...own[val[0]], owner: null, taht: false, kale: false } }));
            addLog(`👹 Abası Sürüsü! ${target.name} 400 ödeyemediği için ${boardData[val[0]].name} şehrini kaybetti!`);
          }
        }
      }
      sendToGrave(cid);
      return true;
    }

    if (cid === "tepki-gok-tanri-lutfu") {
      let total = 0;
      updatePlayers((ps) => {
        const next = ps.map((p) => {
          if (p.id === pi || activeSeatsRef.current[p.id] === false) return p;
          const gift = Math.min(100, p.soldiers);
          total += gift;
          return { ...p, soldiers: p.soldiers - gift };
        });
        return next.map((p) => (p.id === pi ? { ...p, soldiers: p.soldiers + total } : p));
      });
      addLog(`☀️ Gök Tanrı'nın Lütfu (Kut)! ${playersRef.current[pi].name} herkesten +${total} Asker aldı!`);
      sendToGrave(cid);
      return true;
    }

    if (cid === "yeni-selahaddin-eyyubi") {
      updatePlayers((ps) =>
        ps.map((p) => {
          if (p.hand.length === 0) return p;
          const rIdx = Math.floor(Math.random() * p.hand.length);
          const dropped = p.hand[rIdx];
          sendToGrave(dropped);
          return { ...p, hand: p.hand.filter((_, i) => i !== rIdx) };
        }),
      );
      addLog(`⚔️ Selahaddin Eyyubi! Her oyuncu elinden rastgele 1 kart attı.`);
      sendToGrave(cid);
      return true;
    }

    if (cid === "kendi-saray-darbesi") {
      const activeList = playersRef.current.filter((p) => activeSeatsRef.current[p.id] !== false);
      const counts = activeList.map((p) => ({ id: p.id, count: getOwnedCities(p.id, ownersRef.current).length }));
      const maxC = Math.max(...counts.map((c) => c.count));
      if (maxC > 0 && activeList.length > 1) {
        const posInActive = counts.findIndex((c) => c.count === maxC);
        const idx = counts[posInActive].id;
        const val = findMostValuableOwnedCities(idx, ownersRef.current);
        const nextPlayer = counts[(posInActive + 1) % counts.length].id;
        if (val.length > 0 && nextPlayer !== idx) {
          const nextOwn = updateOwners((own) => ({ ...own, [val[0]]: { ...own[val[0]], owner: nextPlayer } }));
          addLog(
            `👑 Saray Darbesi! ${playersRef.current[idx].name}, ${boardData[val[0]].name} şehrini ${playersRef.current[nextPlayer].name}'e devretti!`,
          );
          const w = checkWin(nextOwn, holyRef.current);
          if (w !== null) declareWinner(w);
        }
      }
      sendToGrave(cid);
      return true;
    }

    if (cid === "yeni-oruc-reis") {
      if (playersRef.current[pi].soldiers < 200) {
        addToBank(-250);
        updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, soldiers: p.soldiers + 250 } : p)));
        addLog(`⛵ Oruç Reis'in Kızıl Sakalı: ${playersRef.current[pi].name} (<200) bankadan +250 Asker aldı!`);
        sendToGrave(cid);
        return true;
      }
      return false; // elde bekler
    }

    if (cid === "kendi-bol-ve-yonet") {
      const half = Math.floor(bankRef.current / 2);
      if (half > 0) {
        addToBank(-(half * 2));
        updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, soldiers: p.soldiers + half } : p)));
        addLog(`⚖️ Böl ve Yönet: ${playersRef.current[pi].name} bankadan ${half} Asker aldı, diğer ${half} askeri birine verecek.`);
        sendToGrave(cid);
        if (!bolVeYonetContRef.current) {
          bolVeYonetContRef.current = () => {
            setModal(null);
            setPhase(afterRef.current);
          };
        }
        setModal({ kind: "bolVeYonetSplit", caster: pi, half });
        setPhase("modal");
        return true;
      }
      sendToGrave(cid);
      return true;
    }

    return false;
  }

  function drawCards(pi: number, n: number): string[] {
    const drawn: string[] = [];
    for (let k = 0; k < n; k++) {
      if (deckRef.current.length === 0) {
        if (graveRef.current.length === 0) break;
        deckRef.current = shuffle(graveRef.current);
        graveRef.current = [];
        addLog("Deste bitti: Kurgan Mezarlığı karıştırılıp desteye döndü.");
      }
      const cid = deckRef.current.pop() as string;
      drawn.push(cid);
      const triggered = triggerInstantCard(pi, cid);
      if (!triggered) {
        updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, hand: [...p.hand, cid] } : p)));
      }
    }
    syncPiles();
    return drawn;
  }

  function removeCardFromHand(pi: number, idx: number): string | undefined {
    const cid = playersRef.current[pi]?.hand[idx];
    if (!cid) return undefined;
    updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, hand: p.hand.filter((_, j) => j !== idx) } : p)));
    return cid;
  }

  function sendToGrave(cid: string) {
    graveRef.current.push(cid);
    syncPiles();
  }

  function returnCardToHand(pi: number, cid: string) {
    updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, hand: [...p.hand, cid] } : p)));
  }

  const isDiceReactableCard = (card: CardDef | undefined): boolean => {
    if (!card) return false;
    return (
      isZarModCard(card) ||
      hasEffect(card, "zar") ||
      hasEffect(card, "zar_kendi") ||
      hasEffect(card, "zar_rakip") ||
      hasEffect(card, "savunan_zar_kayip") ||
      card.id === "yeni-tata-duende" ||
      card.id === "yeni-hinkir-munkur" ||
      card.id === "yeni-ayihilar" ||
      card.id === "ekn-gok-tengri-kudreti" ||
      card.id === "yeni-cengizhan"
    );
  };

  // ---------- Red / X / Yasak Ferman / Çelik Ayna Tepki Zinciri ----------
  function pushCardReaction(
    caster: number,
    cardId: string,
    onAllow: () => void,
    onNegated: (deletedByX: boolean) => void,
    forbidRedX = false,
    onReflect?: (reflectorId: number) => void,
    targetHint?: string,
    blockedSeat?: number,
  ) {
    const role = reactionStackRef.current.length > 0 ? "reaction" : "primary";

    if (forbidRedX) {
      stageCard(caster, cardId, role, 3000, targetHint);
      onAllow();
      return;
    }

    const playedCardDef = cardById(cardId);
    const allowTilsim = isDiceReactableCard(playedCardDef);
    const resolvedHint =
      targetHint ??
      (duelTempRef.current
        ? `⚔️ Savaş İçi Kart: ${playersRef.current[duelTempRef.current.cfg.atk].name} vs ${playersRef.current[duelTempRef.current.cfg.def].name}`
        : undefined);

    const eligibleRivals =
      cardId === "kan-sarhosluğu"
        ? playersRef.current
            .filter((p) => p.id !== caster && p.id !== blockedSeat && activeSeatsRef.current[p.id] !== false && p.soldiers >= 800 && p.noCardPlayTurns === 0)
            .map((p) => p.id)
        : playersRef.current
            .filter(
              (p) =>
                p.id !== caster &&
                p.id !== blockedSeat &&
                activeSeatsRef.current[p.id] !== false &&
                p.noCardPlayTurns === 0 &&
                p.hand.some(
                  (h) =>
                    h === "iptal-red" ||
                    h === "iptal-x" ||
                    h === "tepki-yasak-ferman" ||
                    h === "celik-ayna" ||
                    (h === "karanlik-tilsim" && allowTilsim),
                ),
            )
            .map((p) => p.id);

    if (eligibleRivals.length === 0) {
      stageCard(caster, cardId, role, 3000, resolvedHint);
      onAllow();
      return;
    }

    stageCard(caster, cardId, role, 3000, resolvedHint);
    reactionStackRef.current.push({ caster, cardId, onAllow, onNegated, onReflect });
    setModal({ kind: "cardReaction", caster, cardId, eligibleRivals, targetHint: resolvedHint });
    setPhase("modal");
  }

  function playWithReaction(
    caster: number,
    cardIdx: number,
    onAllow: (card: CardDef) => void,
    onCancelFinish?: () => void,
    forbidRedX = false,
    onReflect?: (reflectorId: number) => void,
    targetHint?: string,
    blockedSeat?: number,
  ) {
    const cid = removeCardFromHand(caster, cardIdx);
    if (!cid) return;
    const card = cardById(cid);
    if (!card) return;

    pushCardReaction(
      caster,
      cid,
      () => {
        sendToGrave(cid);
        onAllow(card);
      },
      (deletedByX) => {
        if (!deletedByX) sendToGrave(cid);
        addLog(`“${card.name}” ${deletedByX ? "X ile tamamen silindi" : "iptal edildi"}!`);
        const finishCancel = () => {
          if (onCancelFinish) {
            onCancelFinish();
          } else {
            setModal(null);
            setPhase(afterRef.current);
          }
        };
        // Son Sahne kontrolü (iptal anında akın başlatan kart)
        const sonSahneHolder = playersRef.current.find(
          (p) => p.id !== caster && activeSeatsRef.current[p.id] !== false && p.hand.includes("son-sahne") && getRivalCities(p.id, ownersRef.current).length > 0,
        );
        if (sonSahneHolder && cid !== "son-sahne") {
          sonSahneContRef.current = finishCancel;
          openModal({ kind: "sonSahneOffer", actor: sonSahneHolder.id });
          return;
        }
        finishCancel();
      },
      forbidRedX,
      onReflect,
      targetHint,
      blockedSeat,
    );
  }

  function allowTopCardReaction(passingSeat?: number) {
    const cur = modalRef.current;
    if (passingSeat !== undefined && cur?.kind === "cardReaction") {
      const remaining = cur.eligibleRivals.filter((r) => r !== passingSeat);
      if (remaining.length > 0) {
        setModal({ ...cur, eligibleRivals: remaining });
        return;
      }
    }
    const layer = reactionStackRef.current.pop();
    if (!layer) {
      setModal(null);
      setPhase(afterRef.current);
      return;
    }
    layer.onAllow();
  }

  function counterTopCardReaction(
    rivalId: number,
    counterCardId: "iptal-red" | "iptal-x" | "tepki-yasak-ferman" | "celik-ayna" | "karanlik-tilsim" | "kan-sarhoslugu-800",
  ) {
    const layer = reactionStackRef.current.pop();
    if (!layer) return;

    if (counterCardId === "kan-sarhoslugu-800") {
      if (playersRef.current[rivalId].soldiers < 800) {
        reactionStackRef.current.push(layer);
        return;
      }
      addToBank(800);
      updatePlayers((ps) => ps.map((p, i) => (i === rivalId ? { ...p, soldiers: p.soldiers - 800 } : p)));
      addLog(`🩸 ${playersRef.current[rivalId].name} 800 Asker ödeyip Kan Sarhoşluğu'nu durdurdu!`);
      layer.onNegated(false);
      return;
    }

    const idx = playersRef.current[rivalId].hand.indexOf(counterCardId);
    if (idx === -1) {
      reactionStackRef.current.push(layer);
      return;
    }
    removeCardFromHand(rivalId, idx);
    const counterName = cardById(counterCardId)?.name ?? counterCardId;
    addLog(`${playersRef.current[rivalId].name} “${counterName}” oynadı!`);

    if (counterCardId === "celik-ayna") {
      sendToGrave(counterCardId);
      stageCard(rivalId, counterCardId, "reaction", 3000);
      addLog(`🪞 Çelik Ayna! ${playersRef.current[layer.caster].name}'in “${cardById(layer.cardId)?.name}” etkisi kendine yönlendirildi!`);
      if (duelTempRef.current) {
        const prev = duelTempRef.current;
        const orig = cardById(layer.cardId);
        if (orig) {
          const deltas = getZarDeltas(orig);
          if (deltas.self !== 0 || deltas.enemy !== 0) {
            duelTempRef.current = null;
            const nextCfg = { ...prev.cfg };
            if (layer.caster === nextCfg.atk) {
              nextCfg.defBonus += deltas.self;
              nextCfg.atkBonus += deltas.enemy;
            } else {
              nextCfg.atkBonus += deltas.self;
              nextCfg.defBonus += deltas.enemy;
            }
            if (prev.rolls.length === 4) setDuelUnlockAt(Date.now() + 7000);
            setModal({ ...prev, cfg: nextCfg });
            setPhase("modal");
            return;
          }
        }
      }
      if (layer.onReflect) {
        sendToGrave(layer.cardId);
        layer.onReflect(rivalId);
        return;
      }
      layer.onNegated(false);
      return;
    }

    if (counterCardId === "karanlik-tilsim") {
      sendToGrave(counterCardId);
      stageCard(rivalId, counterCardId, "reaction", 3000);
      addLog(`🔮 Karanlık Tılsım! ${playersRef.current[layer.caster].name}'in zar kartı tersine çevrildi!`);
      if (duelTempRef.current) {
        const prev = duelTempRef.current;
        const orig = cardById(layer.cardId);
        if (orig) {
          const deltas = getZarDeltas(orig);
          if (deltas.self !== 0 || deltas.enemy !== 0) {
            duelTempRef.current = null;
            const nextCfg = { ...prev.cfg };
            // Etki tersine döner: + puanlar rakibe, - puanlar oyuncuya gider
            if (layer.caster === nextCfg.atk) {
              nextCfg.defBonus += deltas.self;
              nextCfg.atkBonus += deltas.enemy;
            } else {
              nextCfg.atkBonus += deltas.self;
              nextCfg.defBonus += deltas.enemy;
            }
            if (prev.rolls.length === 4) setDuelUnlockAt(Date.now() + 7000);
            setModal({ ...prev, cfg: nextCfg });
            setPhase("modal");
            return;
          }
        }
      }
      layer.onNegated(false);
      return;
    }

    pushCardReaction(
      rivalId,
      counterCardId,
      () => {
        sendToGrave(counterCardId);
        layer.onNegated(counterCardId === "iptal-x");
      },
      (counterDeleted) => {
        if (!counterDeleted) sendToGrave(counterCardId);
        addLog(`“${counterName}” ${counterDeleted ? "silindi" : "iptal edildi"}!`);
        layer.onAllow();
      },
    );
  }

  // ---------- Maaş (Er Meydanı) + Kervan Soygunu + İpek Yolu ----------
  function grantStartBonusWithKervan(pi: number, onDone: () => void) {
    let pausedByBol = false;
    bolVeYonetContRef.current = () => {
      setModal(null);
      finishBonus();
    };
    const d = drawCards(pi, 1);
    if (d.includes("kendi-bol-ve-yonet")) {
      pausedByBol = true;
    } else {
      bolVeYonetContRef.current = null;
    }
    const cardNote = d.length ? "+1 Kart" : "kart çekilemedi";

    const finishBonus = () => {
      const ambushOwner = kervanAmbushRef.current;
      if (ambushOwner !== null && ambushOwner !== pi && activeSeatsRef.current[ambushOwner] !== false) {
        setKervanAmbushOwner(null);
        const take = Math.min(100, playersRef.current[pi].soldiers);
        updatePlayers((ps) =>
          ps.map((p, i) =>
            i === pi ? { ...p, soldiers: p.soldiers - take } : i === ambushOwner ? { ...p, soldiers: p.soldiers + take } : p,
          ),
        );
        addLog(`🏹 Pusu / Desen! ${playersRef.current[ambushOwner].name}, kervana gelen ${playersRef.current[pi].name}'den ${take} Asker aldı!`);
      }

      const redir = playersRef.current[pi].salaryRedirect;
      const grantSalaryToRecipient = (baseRecipient: number, amt: number, noteText: string) => {
        let actualRec = baseRecipient;
        if (redir && redir.turnsLeft > 0) {
          actualRec = redir.toPlayer;
          updatePlayers((ps) =>
            ps.map((p, i) =>
              i === pi
                ? {
                    ...p,
                    salaryRedirect:
                      redir.turnsLeft <= 1 ? null : { toPlayer: redir.toPlayer, turnsLeft: redir.turnsLeft - 1 },
                  }
                : p,
            ),
          );
          addLog(`📜 Kan Senetleri: ${playersRef.current[pi].name}'in +${amt} Asker maaşı ${playersRef.current[actualRec].name}'e aktarıldı!`);
        } else {
          addLog(noteText);
        }
        updatePlayers((ps) => ps.map((p, i) => (i === actualRec ? { ...p, soldiers: p.soldiers + amt } : p)));
      };

      const hasIpek = playersRef.current[pi].hand.includes("tepki-ipek-yolu");
      const eligibleRivals = playersRef.current
        .filter((p) => p.id !== pi && p.hand.includes("eko-kervan-soygunu"))
        .map((p) => p.id);

      if (eligibleRivals.length === 0 && !hasIpek) {
        addToBank(-START_BONUS);
        grantSalaryToRecipient(
          pi,
          START_BONUS,
          `${playersRef.current[pi].name} Er Meydanı'ndan geçti: +${START_BONUS} Asker, ${cardNote}`,
        );
        onDone();
        return;
      }

      kervanContRef.current = (thief, ipek) => {
        const amt = ipek ? 350 : START_BONUS;
        addToBank(-amt);
        if (thief === null) {
          grantSalaryToRecipient(
            pi,
            amt,
            `${playersRef.current[pi].name} Er Meydanı'ndan geçti: +${amt} Asker${ipek ? " (İpek Yolu)" : ""}, ${cardNote}`,
          );
        } else {
          updatePlayers((ps) => ps.map((p, i) => (i === thief ? { ...p, soldiers: p.soldiers + amt } : p)));
          addLog(
            `${playersRef.current[thief].name} Kervan Soygunu ile ${playersRef.current[pi].name}'in +${amt} Asker maaşını çaldı! (${cardNote})`,
          );
        }
        onDone();
      };

      setModal({ kind: "kervanReaction", earner: pi, eligibleRivals });
      setPhase("modal");
    };

    if (!pausedByBol) finishBonus();
  }

  function resolveKervan(thiefId: number | null, useIpek = false) {
    const cont = kervanContRef.current;
    if (!cont) return;

    if (useIpek) {
      const earner = (modal as { earner: number }).earner;
      const idx = playersRef.current[earner].hand.indexOf("tepki-ipek-yolu");
      if (idx === -1) return;
      kervanContRef.current = null;
      playWithReaction(
        earner,
        idx,
        () => {
          setModal(null);
          cont(null, true);
        },
        () => {
          setModal(null);
          cont(null, false);
        },
      );
      return;
    }

    if (thiefId === null) {
      kervanContRef.current = null;
      setModal(null);
      cont(null, false);
      return;
    }

    const idx = playersRef.current[thiefId].hand.indexOf("eko-kervan-soygunu");
    if (idx === -1) return;
    kervanContRef.current = null;
    playWithReaction(
      thiefId,
      idx,
      () => {
        setModal(null);
        cont(thiefId, false);
      },
      () => {
        setModal(null);
        cont(null, false);
      },
    );
  }

  // ---------- Ödeme + Sahte Ferman ----------
  function chargeWithSahteFerman(
    payer: number,
    creditor: number,
    amount: number,
    reason: string,
    onDone: () => void,
  ) {
    if (payer === creditor || amount <= 0) {
      onDone();
      return;
    }
    const finalAmt = effectiveLoss(payer, amount);
    const hasSahte = playersRef.current[payer].hand.includes("eko-sahte-ferman");
    const owned = findCheapestOwnedCities(payer, ownersRef.current);

    if (hasSahte && owned.length > 0) {
      sahteContRef.current = () => {
        const paid = Math.min(finalAmt, playersRef.current[payer].soldiers);
        updatePlayers((ps) =>
          ps.map((p, i) =>
            i === payer ? { ...p, soldiers: p.soldiers - paid } : i === creditor ? { ...p, soldiers: p.soldiers + paid } : p,
          ),
        );
        addLog(`${playersRef.current[payer].name}, ${playersRef.current[creditor].name}'e ${paid} Asker ödedi (${reason}).`);
        checkZeroSoldierRescue(payer);
        onDone();
      };
      setModal({ kind: "sahteFermanReaction", payer, creditor, amount: finalAmt, reason });
      setPhase("modal");
      return;
    }

    const paid = Math.min(finalAmt, playersRef.current[payer].soldiers);
    updatePlayers((ps) =>
      ps.map((p, i) =>
        i === payer ? { ...p, soldiers: p.soldiers - paid } : i === creditor ? { ...p, soldiers: p.soldiers + paid } : p,
      ),
    );
    addLog(`${playersRef.current[payer].name}, ${playersRef.current[creditor].name}'e ${paid} Asker ödedi (${reason}).`);
    checkZeroSoldierRescue(payer);
    onDone();
  }

  function applySahteFermanCity(payer: number, creditor: number, sq: number) {
    const idx = playersRef.current[payer].hand.indexOf("eko-sahte-ferman");
    const fallback = sahteContRef.current;
    if (idx === -1 || !fallback) return;
    sahteContRef.current = null;

    playWithReaction(
      payer,
      idx,
      () => {
        const nextOwners = updateOwners((own) => ({
          ...own,
          [sq]: { ...own[sq], owner: creditor },
        }));
        addLog(
          `${playersRef.current[payer].name} Sahte Ferman ile borcunu sildi ve ${boardData[sq].name} şehrini ${playersRef.current[creditor].name}'e devretti!`,
        );
        const w = checkWin(nextOwners, holyRef.current);
        if (w !== null) {
          declareWinner(w);
        } else {
          setModal(null);
          setPhase(afterRef.current);
        }
      },
      () => {
        setModal(null);
        fallback();
      },
    );
  }

  function declineSahteFerman() {
    const fallback = sahteContRef.current;
    sahteContRef.current = null;
    setModal(null);
    if (fallback) fallback();
  }

  // ---------- Kart Oynanabilirlik ----------
  const handPlayable = (phase === "roll" || phase === "end") && winner === null;

  function canPlay(cid: string, phaseOverride?: "roll" | "end"): boolean {
    const card = cardById(cid);
    if (!card) return false;
    const curPhase = phaseOverride ?? phase;
    const pi = turn;
    const own = owners;
    const ps = players;
    if (ps[pi].noCardPlayTurns > 0) return false;
    if (ps[pi].lockedCards.includes(cid)) return false;

    if (card.id === "tepki-bayulgen-merhameti") return ps[pi].debts.length > 0 || ps[pi].soldiers < 400;
    if (card.id === "tepki-salgin-2") return cityIds.some((id) => own[id].vebaTurns > 0);
    if (card.id === "kendi-kan-davasi") return ps.filter((p) => p.id !== pi && activeSeats[p.id] !== false).length >= 2;
    if (card.id === "kendi-ulak" || card.id === "yeni-ragnar-lothbrok") return true;
    if (card.id === "tepki-ganimet-paylasimi") {
      return (
        lastWonAkin !== null &&
        lastWonAkin.turn === pi &&
        lastWonAkin.conquered &&
        !lastWonAkin.usedLoot &&
        ps[lastWonAkin.def].hand.length > 0
      );
    }
    if (card.id === "yeni-savas-ganimet") {
      return lastWonAkin !== null && lastWonAkin.turn === pi && lastWonAkin.conquered && !lastWonAkin.usedBounty;
    }
    if (card.id === "yeni-parali-askerler") {
      return lastWonAkin !== null && lastWonAkin.turn === pi && !lastWonAkin.usedParali;
    }
    if (card.id === "yeni-kizil-tug") {
      return lastWonAkin !== null && lastWonAkin.turn === pi && lastWonAkin.conquered && !lastWonAkin.usedKizilTug && getAttackableRivalCities(pi, own).length > 0;
    }
    if (
      card.id === "yeni-yagma-ve-talan" ||
      card.id === "ekn-gok-tengri-kudreti" ||
      card.id === "yeni-ayihilar" ||
      card.id === "yeni-cengizhan" ||
      card.id === "yeni-elbis-han" ||
      card.id === "yeni-normandiyali-rollo" ||
      card.id === "yeni-spartacus" ||
      card.id === "karanlik-tilsim" ||
      card.id === "yikilan-kibir" ||
      card.id === "celik-ayna" ||
      card.id === "ekn-gumus-akce" ||
      card.id === "kutsal-ittifak" ||
      card.id === "yeni-neme" ||
      card.id === "son-sahne" ||
      card.id === "yeni-celik-irade" ||
      card.id === "yeni-kiralik-kiliclar"
    ) {
      return false;
    }
    if (card.id === "yeni-alamut" || card.id === "yeni-akin-kacis") return getOwnedCities(pi, own).length > 0;
    if (card.id === "yeni-cor") return getRivalCities(pi, own).length > 0;
    if (card.id === "yeni-rest") return ps.filter((p) => p.id !== pi && activeSeats[p.id] !== false).length >= 2;
    if (card.id === "yeni-kan-parasi") return ps[pi].soldiers >= 200;
    if (card.id === "yeni-hedef-ok" || card.id === "yeni-pusu-desen" || card.id === "yeni-goklerin-sadik-kanadi") return true;
    if (card.id === "tepki-kizagan-hiddeti") return !ps[pi].kizaganBuff && getRivalCities(pi, own).length > 0;
    if (card.id === "yeni-sahi-topu") return !ps[pi].sahiTopuBuff && getRivalCities(pi, own).some((id) => own[id].kale);
    if (card.id === "yeni-piri-reis") return curPhase === "roll" && !ps[pi].piriReisBuff;
    if (card.id === "yeni-baba-yaga" || card.id === "ekn-kor-kin") return true;

    if (card.set === "Zar A") return false;
    if (card.trigger === "rakip_hamlesi" || card.trigger === "pasif") return false;
    if (card.trigger === "akin_icinde") return false;
    if (card.id === "akin-yildirim-baskini") {
      return curPhase === "end" && lastRollSum > 7 && getRivalCities(pi, own).length > 0;
    }

    if (card.trigger === "sira_bende_zar_oncesi") {
      const hasEnemyPenalty = card.effect.some((e) => e.t === "zar" && e.hedef === "rakip");
      const isAkin = hasEffect(card, "akin_baslat");
      if (!isAkin) return curPhase === "roll" && !hasEnemyPenalty;
    }

    if (card.id === "yeni-oruc-reis") return ps[pi].soldiers < 200;
    if (card.id === "yeni-kavim-gocu") return curPhase === "roll" && getUnownedCities(own).length > 0 && ps[pi].soldiers >= CONQUER_COST;
    if (card.id === "yeni-gece-baskini") return curPhase === "roll" && getRivalCities(pi, own).length > 0;
    if (card.id === "kendi-deli-dumrul") return curPhase === "roll";
    if (card.id === "eko-napolyon") {
      const canBuyEmpty = getUnownedCities(own).length > 0 && ps[pi].soldiers >= 300;
      const canBuyRival = getRivalCities(pi, own).length > 0 && ps[pi].soldiers >= 600;
      return canBuyEmpty || canBuyRival;
    }
    if (card.id === "ekn-imparatorluk-fermani") return ps[pi].soldiers >= 1000 && getUnownedCities(own).length > 0;
    if (card.id === "eko-iskan") return getUnownedCities(own).length > 0;
    if (card.id === "veba" || card.id === "kendi-yenicer-isyani" || card.id === "kendi-deprem" || card.id === "kendi-kuyu-zehirlenmesi") {
      return cityIds.some((id) => !own[id].destroyed && own[id].owner !== null);
    }
    if (card.id === "taht-kavgasi") return getRivalCities(pi, own).some((id) => own[id].taht);
    if (card.id === "ekn-seytanin-pazarligi") {
      return ps[pi].soldiers >= 300 && getOwnedCities(pi, own).length > 0 && getRivalCities(pi, own).length > 0;
    }
    if (card.id === "viyana-savunmasi") {
      const cost = ps[pi].hand.includes("pasif-mimar-sinan") ? 280 : 300;
      return ps[pi].soldiers >= cost && getOwnedCities(pi, own).length > 0;
    }
    if (card.id === "ekn-kaderin-bedeli" || card.id === "kendi-erlik-han") return ps[pi].soldiers >= 300;
    if (card.id === "ekn-kulleriden-dogus") return ps[pi].hand.length > 1;
    if (card.id === "kan-sarhosluğu") return ps[pi].soldiers >= 400 && getRivalCities(pi, own).length > 0;

    if (isAkinStartCard(card)) {
      if (card.id === "akin-jack-the-ripper" && ps[pi].soldiers < 200) return false;
      if (card.id === "yeni-ergenekon" && ps[pi].soldiers > 500) return false;
      if (card.id === "akin-bozkir-atesi") return findLowestSoldierRivalCities(pi, ps, own).length > 0;
      if (card.id === "akin-kanuni-tugra") return findHighestSoldierRivalCities(pi, ps, own).length > 0;
      if (card.id === "akin-huma") return findStrongRivalCities(pi, own).length > 0;
      if (card.id === "akin-osman-gazi") return getRivalCities(pi, own).some((id) => !own[id].taht);
      if (card.id === "ekn-enver-pasa") return getRivalCities(pi, own).some((id) => own[id].lastCapturedRound !== null);
      if (card.id === "yeni-yelbegen") return getRivalCities(pi, own).some((id) => !holy.includes(id));
      return getRivalCities(pi, own).length > 0;
    }

    return true;
  }

  function playCard(idx: number, phaseOverride?: "roll" | "end") {
    const curPhase = phaseOverride ?? phase;
    if ((curPhase !== "roll" && curPhase !== "end") || winner !== null) return;
    const pi = turn;
    const cid = playersRef.current[pi].hand[idx];
    const card = cardById(cid);
    if (!card || !canPlay(cid, phaseOverride)) return;
    afterRef.current = curPhase;

    // 1. Zar öncesi kendi zarına ekleme
    if (card.trigger === "sira_bende_zar_oncesi" && !hasEffect(card, "akin_baslat")) {
      if (card.id === "yeni-piri-reis") {
        playWithReaction(pi, idx, () => {
          updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, piriReisBuff: true } : p)));
          addLog(`🧭 ${playersRef.current[pi].name} Piri Reis'in Pusulası'nı açtı (zarın tersini seçebilir)!`);
          setModal(null);
          setPhase(afterRef.current);
        });
        return;
      }
      const deltas = getZarDeltas(card);
      playWithReaction(pi, idx, () => {
        updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, rollBonus: p.rollBonus + deltas.self } : p)));
        addLog(`${playersRef.current[pi].name} “${card.name}” oynadı: bir sonraki zarına +${deltas.self}!`);
        setModal(null);
        setPhase(afterRef.current);
      });
      return;
    }

    if (card.id === "yeni-parali-askerler" && lastWonAkin && lastWonAkin.turn === pi && !lastWonAkin.usedParali) {
      playWithReaction(pi, idx, () => {
        const amt = Math.min(150, bankRef.current);
        addToBank(-amt);
        updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, soldiers: p.soldiers + amt } : p)));
        setLastWonAkin((prev) => (prev ? { ...prev, usedParali: true } : prev));
        addLog(`💰 Paralı Askerler: ${playersRef.current[pi].name} kazandığı akından +${amt} Asker bonus aldı!`);
        setModal(null);
        setPhase(afterRef.current);
      });
      return;
    }

    if (card.id === "tepki-kizagan-hiddeti") {
      playWithReaction(pi, idx, () => {
        updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, kizaganBuff: true } : p)));
        addLog(`⚔️ Kızağan'ın Hiddeti: ${playersRef.current[pi].name} Ölümüne Savaş ilan etti (Kazan: +200 ganimet / Kaybet: 400 ceza)!`);
        setModal(null);
        setPhase(afterRef.current);
      });
      return;
    }

    if (card.id === "yeni-sahi-topu") {
      playWithReaction(pi, idx, () => {
        updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, sahiTopuBuff: true } : p)));
        addLog(`💣 Şahi Topu hazır (${playersRef.current[pi].name}): sonraki akında Kale savunması yok sayılacak!`);
        setModal(null);
        setPhase(afterRef.current);
      });
      return;
    }

    if (card.id === "tepki-ganimet-paylasimi" && lastWonAkin && lastWonAkin.turn === pi && lastWonAkin.conquered) {
      const targetDef = lastWonAkin.def;
      playWithReaction(pi, idx, () => {
        const dHand = playersRef.current[targetDef].hand;
        if (dHand.length > 0) {
          const r = Math.floor(Math.random() * dHand.length);
          const stolen = dHand[r];
          updatePlayers((ps) =>
            ps.map((p, i) =>
              i === targetDef
                ? { ...p, hand: p.hand.filter((_, j) => j !== r) }
                : i === pi
                  ? { ...p, hand: [...p.hand, stolen] }
                  : p,
            ),
          );
          addLog(`🎁 Ganimet Paylaşımı! ${playersRef.current[pi].name}, ${playersRef.current[targetDef].name}'den kapalı 1 kart aldı!`);
        }
        setLastWonAkin((prev) => (prev ? { ...prev, usedLoot: true } : prev));
        setModal(null);
        setPhase(afterRef.current);
      });
      return;
    }

    if (card.id === "yeni-savas-ganimet" && lastWonAkin && lastWonAkin.turn === pi && lastWonAkin.conquered) {
      playWithReaction(pi, idx, () => {
        const amt = Math.floor(CONQUER_COST / 2);
        addToBank(-amt);
        updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, soldiers: p.soldiers + amt } : p)));
        setLastWonAkin((prev) => (prev ? { ...prev, usedBounty: true } : prev));
        addLog(`🪙 Savaş Ganimeti: ${playersRef.current[pi].name} bankadan +${amt} Asker aldı!`);
        setModal(null);
        setPhase(afterRef.current);
      });
      return;
    }

    // 2. +2 Kart Çekenler (Parti 9) & Kaderin Bedeli
    if (hasEffect(card, "kart_cek")) {
      const amt = Number(getEffect(card, "kart_cek")?.miktar ?? 2);
      const cost = Number(getEffect(card, "asker_ode")?.miktar ?? 0);
      if (playersRef.current[pi].soldiers < cost) return;
      playWithReaction(pi, idx, () => {
        if (cost > 0) {
          addToBank(cost);
          updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, soldiers: p.soldiers - cost } : p)));
        }
        const drawn = drawCards(pi, amt);
        addLog(`${playersRef.current[pi].name} “${card.name}” oynadı → ${drawn.length} kart çekti.`);
        if (drawn.includes("kendi-bol-ve-yonet") && bolVeYonetContRef.current) return;
        setModal(null);
        setPhase(afterRef.current);
      });
      return;
    }

    // 3. Anlık Basit Ekonomi / Etki / Ek Kartları
    if (card.id === "eko-kahraman" || card.id === "kendi-hibe" || card.id === "yeni-oruc-reis" || card.id === "yeni-ragnar-lothbrok") {
      const amt = card.id === "eko-kahraman" ? 200 : card.id === "kendi-hibe" ? 300 : card.id === "yeni-oruc-reis" ? 250 : 400;
      playWithReaction(pi, idx, () => {
        addToBank(-amt);
        updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, soldiers: p.soldiers + amt } : p)));
        addLog(`${playersRef.current[pi].name} “${card.name}” oynadı: +${amt} Asker.`);
        setModal(null);
        setPhase(afterRef.current);
      });
      return;
    }

    if (card.id === "tepki-bayulgen-merhameti") {
      playWithReaction(pi, idx, () => {
        addToBank(-600);
        updatePlayers((ps) =>
          ps.map((p, i) =>
            i === pi
              ? {
                  ...p,
                  soldiers: p.soldiers + 600,
                  debts: p.debts.map((d) => ({ ...d, amount: Math.floor(d.amount / 2) })),
                }
              : p,
          ),
        );
        addLog(`✨ Bayülgen'in Merhameti: ${playersRef.current[pi].name} bankadan +600 Asker İlahi Yardım aldı!`);
        setModal(null);
        setPhase(afterRef.current);
      });
      return;
    }

    if (card.id === "yeni-kizil-tug" && lastWonAkin && lastWonAkin.turn === pi && lastWonAkin.conquered) {
      setLastWonAkin((prev) => (prev ? { ...prev, usedKizilTug: true } : prev));
      openModal({ kind: "akinTarget", mode: "card", actor: pi, cardIdx: idx, cardId: card.id });
      return;
    }

    if (card.id === "yeni-alamut" || card.id === "yeni-akin-kacis") {
      openModal({ kind: "alamutPick", idx, mode: card.id === "yeni-alamut" ? "alamut" : "kacis" });
      return;
    }

    if (card.id === "yeni-cor") {
      openModal({ kind: "corPick", idx });
      return;
    }

    if (card.id === "yeni-rest") {
      openModal({ kind: "restPick", idx, p1: null });
      return;
    }

    if (card.id === "yeni-goklerin-sadik-kanadi") {
      openModal({ kind: "akinSqPick", idx });
      return;
    }

    if (card.id === "yeni-kan-parasi") {
      playWithReaction(pi, idx, () => {
        const pay = Math.min(200, playersRef.current[pi].soldiers);
        addToBank(pay);
        updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, soldiers: p.soldiers - pay } : p)));
        addLog(`🩸 Kan Parası: ${playersRef.current[pi].name} bankaya ${pay} Asker ödedi.`);
        setModal(null);
        setPhase(afterRef.current);
      });
      return;
    }

    if (card.id === "yeni-hedef-ok") {
      playWithReaction(pi, idx, () => {
        updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, hedefOkBuff: true } : p)));
        addLog(`🎯 Hedef / Ok: ${playersRef.current[pi].name} bir sonraki zarda basacağı şehrin sahibine kapalı kartı başına 100 Asker ceza kesecek!`);
        setModal(null);
        setPhase(afterRef.current);
      });
      return;
    }

    if (card.id === "yeni-pusu-desen") {
      playWithReaction(pi, idx, () => {
        setKervanAmbushOwner(pi);
        addLog(`🏹 Pusu / Desen! ${playersRef.current[pi].name} kervan yoluna pusu kurdu!`);
        setModal(null);
        setPhase(afterRef.current);
      });
      return;
    }

    if (card.id === "eko-dugun" || card.id === "yeni-kostebek") {
      const eachTake = card.id === "yeni-kostebek" ? 50 : 100;
      playWithReaction(pi, idx, () => {
        let total = 0;
        updatePlayers((ps) => {
          const next = ps.map((p, i) => {
            if (i === pi || activeSeatsRef.current[i] === false) return p;
            const take = Math.min(eachTake, p.soldiers);
            total += take;
            return { ...p, soldiers: p.soldiers - take };
          });
          return next.map((p, i) => (i === pi ? { ...p, soldiers: p.soldiers + total } : p));
        });
        addLog(`${playersRef.current[pi].name} “${card.name}” oynadı: rakiplerden +${total} Asker.`);
        setModal(null);
        setPhase(afterRef.current);
      });
      return;
    }

    if (card.id === "eko-hukumdar") {
      playWithReaction(pi, idx, () => {
        addToBank(-400);
        updatePlayers((ps) =>
          ps.map((p, i) =>
            i === pi ? { ...p, soldiers: p.soldiers + 400, debts: [...p.debts, { amount: 600, turnsLeft: 4 }] } : p,
          ),
        );
        addLog(`${playersRef.current[pi].name} “Hükümdar” ile 400 Asker borç aldı (4 tur içinde 600 ödenecek).`);
        setModal(null);
        setPhase(afterRef.current);
      });
      return;
    }

    if (card.id === "eko-kitlik") {
      playWithReaction(pi, idx, () => {
        let bankGain = 0;
        updatePlayers((ps) =>
          ps.map((p) => {
            const pay = Math.min(50, p.soldiers);
            bankGain += pay;
            return { ...p, soldiers: p.soldiers - pay };
          }),
        );
        addToBank(bankGain);
        addLog(`“Kıtlık”: Tüm oyuncular bankaya 50 Asker ödedi.`);
        setModal(null);
        setPhase(afterRef.current);
      });
      return;
    }

    if (card.id === "eko-vergi") {
      playWithReaction(pi, idx, () => {
        let bankGain = 0;
        updatePlayers((ps) =>
          ps.map((p) => {
            const pay = Math.floor(p.soldiers * 0.1);
            bankGain += pay;
            return { ...p, soldiers: p.soldiers - pay };
          }),
        );
        addToBank(bankGain);
        addLog(`“Vergi”: Tüm oyuncuların askerlerinin %10'u bankaya aktarıldı.`);
        setModal(null);
        setPhase(afterRef.current);
      });
      return;
    }

    if (card.id === "kendi-pazarlik") {
      playWithReaction(pi, idx, () => {
        updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, pazarlikDiscount: 50 } : p)));
        addLog(`${playersRef.current[pi].name} “Pazarlık” oynadı: bu tur kirası %50 indirimli!`);
        setModal(null);
        setPhase(afterRef.current);
      });
      return;
    }

    if (card.id === "yeni-buyuk-iskender") {
      playWithReaction(pi, idx, () => {
        updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, discountThisTurn: 50 } : p)));
        addLog(`👑 Büyük İskender: bu tur ilk boş şehir %50 indirimli!`);
        setModal(null);
        setPhase(afterRef.current);
      });
      return;
    }

    if (card.id === "kendi-erlik-han") {
      playWithReaction(pi, idx, () => {
        addToBank(300);
        updatePlayers((ps) =>
          ps.map((p, i) =>
            i === pi ? { ...p, soldiers: p.soldiers - 300, nextAkinBuff: { amount: 2, count: 2 } } : p,
          ),
        );
        addLog(`🔥 Erlik Han: 300 Asker kurban edildi; sonraki 2 akına +2 zar!`);
        setModal(null);
        setPhase(afterRef.current);
      });
      return;
    }

    if (card.id === "ekn-kulleriden-dogus") {
      playWithReaction(pi, idx, () => {
        const count = playersRef.current[pi].hand.length;
        for (const h of playersRef.current[pi].hand) sendToGrave(h);
        updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, hand: [] } : p)));
        const drawn = drawCards(pi, count);
        addLog(`🔥 Küllerinden Doğuş: ${count} kart atıldı, ${drawn.length} yeni kart çekildi!`);
        if (drawn.includes("kendi-bol-ve-yonet") && bolVeYonetContRef.current) return;
        setModal(null);
        setPhase(afterRef.current);
      });
      return;
    }

    if (card.id === "kendi-toy-kurultay") {
      playWithReaction(pi, idx, () => {
        const activeList = playersRef.current.filter((p) => activeSeatsRef.current[p.id] !== false);
        const minS = Math.min(...activeList.map((p) => p.soldiers));
        const needy = activeList.find((p) => p.soldiers === minS)!.id;
        let total = 0;
        updatePlayers((ps) => {
          const next = ps.map((p) => {
            if (p.id === needy || activeSeatsRef.current[p.id] === false) return p;
            const give = Math.min(150, p.soldiers);
            total += give;
            return { ...p, soldiers: p.soldiers - give };
          });
          return next.map((p) => (p.id === needy ? { ...p, soldiers: p.soldiers + total } : p));
        });
        addLog(`🎪 Toy / Kurultay Çağrısı: En az asker ${playersRef.current[needy].name}'e +${total} Asker verildi.`);
        setModal(null);
        setPhase(afterRef.current);
      });
      return;
    }

    // 4. Hedef Seçmeli Özel Kartlar
    if (card.id === "eko-napolyon") return openModal({ kind: "napolyon", idx });
    if (card.id === "ekn-imparatorluk-fermani") return openModal({ kind: "imparatorluk", idx });
    if (card.id === "yeni-kavim-gocu") return openModal({ kind: "kavimGocu", idx });
    if (card.id === "yeni-baba-yaga") return openModal({ kind: "babaYagaPick", idx });
    if (card.id === "eko-iskan") {
      const tiedPlayers = findLeastCityPlayers(playersRef.current, ownersRef.current, activeSeatsRef.current);
      return openModal({
        kind: "iskan",
        tiedPlayers,
        chosenPlayer: tiedPlayers.length === 1 ? tiedPlayers[0] : null,
        idx,
      });
    }
    if (card.id === "veba") return openModal({ kind: "veba", idx });
    if (card.id === "kendi-deprem") return openModal({ kind: "deprem", idx });
    if (card.id === "kendi-yenicer-isyani") return openModal({ kind: "yeniceri", idx });
    if (card.id === "kendi-kuyu-zehirlenmesi") return openModal({ kind: "kuyu", idx });
    if (card.id === "viyana-savunmasi") return openModal({ kind: "viyana", idx, selected: [] });
    if (card.id === "taht-kavgasi") return openModal({ kind: "tahtKavgasiTarget", idx });
    if (card.id === "ekn-seytanin-pazarligi") return openModal({ kind: "seytanTakas", idx, ownCity: null });
    if (card.id === "kendi-gokborunun-izi") return openModal({ kind: "gokboruTakas", idx, p1: null });
    if (card.id === "kendi-deli-dumrul") return openModal({ kind: "deliDumrul", idx });
    if (card.id === "yeni-gece-baskini") return openModal({ kind: "geceBaskini", idx, rolls: [] });
    if (card.id === "kendi-kan-davasi") return openModal({ kind: "kanDavasi", idx, p1: null, p2: null, rolls1: [], rolls2: [] });
    if (card.id === "tepki-salgin-2") return openModal({ kind: "salginMove", idx, fromCity: null });

    // Oyuncu hedefleyen kartlar
    const playerPickConfigs: Record<string, { title: string; text: string }> = {
      "kara-kis-dondur": { title: "Kara Kış", text: "1 tur dondurulacak oyuncuyu seç:" },
      "yeni-ayaz-ata": { title: "Ayaz Ata", text: "Piyonu buz tutacak oyuncuyu seç:" },
      "degis-tokus": { title: "Değiş Tokuş", text: "Elindeki tüm kartları takas edeceğin oyuncuyu seç:" },
      "ekn-buyuk-kumpas": { title: "Büyük Kumpas", text: "Tüm elini çöpe atacak oyuncuyu seç:" },
      "kendi-biat-et": { title: "Biat Et", text: "Rastgele 1 kartı atılacak oyuncuyu seç:" },
      "kendi-saman-ongorusu": { title: "Şamanın Öngörüsü", text: "Rastgele 1 kart alacağın oyuncuyu seç:" },
      "ekn-kor-kin": { title: "Kör Kin", text: "Bu tur tüm akınların yönlendirileceği oyuncuyu seç:" },
      "kendi-bozkir-firtinasi": { title: "Bozkırın Fırtınası", text: "Er Meydanı'na gönderilecek oyuncuyu seç:" },
      "kendi-olum-fermani": { title: "Ölüm Fermanı", text: "Üzerine Ferman pulu konacak oyuncuyu seç:" },
      "kendi-ahit": { title: "Ahit", text: "2 tur saldırmazlık antlaşması yapacağın oyuncuyu seç:" },
      "yeni-floki": { title: "Floki", text: "Tahtanın karşı tarafına ışınlanacak oyuncuyu seç:" },
      "yeni-arakne": { title: "Arakne", text: "2 kartı 1 tur kilitlenecek oyuncuyu seç:" },
      "kendi-suikast": { title: "Suikast", text: "Suikast düzenlenecek hedef oyuncuyu seç:" },
      "kendi-kan-kardesligi": { title: "Kan Kardeşliği", text: "Asker havuzunu paylaşacağın oyuncuyu seç:" },
      "tepki-mergen-oku": { title: "Mergen'in Oku", text: "Elinden 1 kapalı kart seçeceğin oyuncuyu seç:" },
      "etki-devsirme": { title: "Devşirme Sistemi", text: "200 Asker çekeceğin hedef oyuncuyu seç:" },
      "kendi-ulak": { title: "Ulak", text: "En değerli şehrine (veya 2 tur beklemeye) gönderilecek rakibi seç:" },
      "tepki-yel-ana-nefesi": { title: "Yel Ana'nın Nefesi", text: "Fırtınayla en yakın Akın meydanına fırlatılacak rakibi seç:" },
    };

    if (playerPickConfigs[card.id]) {
      return openModal({
        kind: "pickPlayer",
        idx,
        cardId: card.id,
        ...playerPickConfigs[card.id],
      });
    }

    // 5. Akın başlatan kartlar
    if (isAkinStartCard(card)) {
      let mode: AkinTargetKind = "card";
      if (card.id === "akin-tepegoz-magarasi" || card.id === "akin-mete-han") mode = "nearest";
      else if (card.id === "akin-caka-bey") mode = "farthest";
      else if (card.id === "akin-bozkir-atesi") mode = "lowestSoldiers";
      else if (card.id === "akin-kanuni-tugra" || card.id === "ekn-mutlak-kudret-attila") mode = "highestSoldiers";
      else if (card.id === "akin-huma") mode = "strongCity";
      else if (card.id === "akin-osman-gazi") mode = "noTaht";
      else if (card.id === "akin-kanuni-sultan") mode = "highestRent";
      else if (card.id === "ekn-enver-pasa") mode = "recentCaptured";
      else if (card.id === "yeni-yelbegen") mode = "nonHoly";

      return openModal({ kind: "akinTarget", mode, actor: pi, cardIdx: idx, cardId: card.id });
    }
  }

  function openModal(m: Modal) {
    setBoardPickListOpen(false);
    setModal(m);
    setPhase("modal");
  }

  // ---------- Zar & Hareket ----------
  function roll() {
    if (phase !== "roll") return;
    setLastWonAkin(null);
    const pi = turnRef.current;
    const rng = ambientWatchRngRef.current ?? Math.random;
    const a = 1 + Math.floor(rng() * 6);
    const b = 1 + Math.floor(rng() * 6);
    const curPl = playersRef.current[pi];
    const bonus = curPl.rollBonus;
    const hasPiri = curPl.piriReisBuff;
    updatePlayers((ps) =>
      ps.map((p, i) => (i === pi ? { ...p, rollBonus: 0, piriReisBuff: false } : p)),
    );
    setDice([a, b]);
    setPhase("rolling");
    playDiceRoll();
    setRots((prev) =>
      [a, b].map((v, i) => {
        const base = faceRotation[v];
        const spinX = Math.ceil(prev[i].x / 360) * 360 + 720 + (i ? 360 : 0);
        const spinY = Math.ceil(prev[i].y / 360) * 360 + 1080;
        return { x: spinX + base.x, y: spinY + base.y };
      }),
    );
    later(() => {
      if (hasPiri) {
        openModal({ kind: "piriReisChoice", a, b, bonus });
        return;
      }
      const total = a + b + bonus;
      setLastRollSum(a + b);
      addLog(`${playersRef.current[pi].name} zar attı: ${a} + ${b}${bonus ? ` (+${bonus})` : ""} = ${total}`);
      if (a + b > 7 && playersRef.current[pi].hand.includes("akin-yildirim-baskini")) {
        addLog("⚡ Zar toplamı 7'den büyük: “Yıldırım Baskını” oynanabilir!");
      }
      stepMove(pi, total);
    }, ROLL_MS);
  }

  function stepMove(pi: number, remaining: number) {
    if (remaining <= 0) {
      const sq = playersRef.current[pi].position;
      later(() => land(sq, pi), 120);
      return;
    }
    setPhase("moving");
    later(() => {
      const nextSq = (playersRef.current[pi].position + 1) % BOARD_SIZE;
      updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, position: nextSq } : p)));
      setHop((h) => h + 1);
      playStep();

      if (nextSq === 0) {
        grantStartBonusWithKervan(pi, () => stepMove(pi, remaining - 1));
      } else {
        stepMove(pi, remaining - 1);
      }
    }, STEP_MS);
  }

  // ---------- Kareye Varış ----------
  function land(sq: number, pi: number) {
    const own = ownersRef.current;
    const ps = playersRef.current;
    const square = boardData[sq];
    const name = ps[pi].name;
    afterRef.current = "end";
    addLog(`${name} → ${square.name}`);

    const skip = (msg: string) => {
      addLog(msg);
      setPhase("end");
    };

    switch (square.type) {
      case "baslangic":
        return setPhase("end");

      case "sehir": {
        const c = own[sq];
        if (c.destroyed) return skip(`${boardData[sq].name} Deprem'de yıkıldı (boş arazi).`);
        if (c.owner === null) return openModal({ kind: "conquer", sq });
        if (c.owner === pi) return skip(`${name} kendi şehrinde konaklıyor.`);

        if (playersRef.current[pi].hedefOkBuff) {
          const ownerId = c.owner;
          const cardCount = playersRef.current[ownerId].hand.length;
          const fine = Math.min(cardCount * 100, playersRef.current[ownerId].soldiers);
          updatePlayers((all) =>
            all.map((p, i) =>
              i === pi
                ? { ...p, hedefOkBuff: false, soldiers: p.soldiers + fine }
                : i === ownerId
                  ? { ...p, soldiers: p.soldiers - fine }
                  : p,
            ),
          );
          addLog(`🎯 Hedef / Ok! ${playersRef.current[ownerId].name} elindeki ${cardCount} kart için ${name}'e ${fine} Asker ödedi!`);
        }

        // Normandiyalı Rollo: başkasının şehrine basınca 500 Askerle zorla satın al
        const rolloIdx = playersRef.current[pi].hand.indexOf("yeni-normandiyali-rollo");
        if (rolloIdx !== -1 && playersRef.current[pi].soldiers >= CONQUER_COST) {
          openModal({ kind: "rolloOffer", visitor: pi, owner: c.owner, sq, cardIdx: rolloIdx });
          return;
        }

        const finishLandAfterPitsen = () => {
          if (c.noRentTurns > 0) return skip(`${boardData[sq].name} kira yasağı altında: bu tur kira yok!`);

          const ownerPlayer = playersRef.current[c.owner!];
          const runRentAndAvci = () => {
            let owed = c.taht ? TAX_TAHT : TAX;
            if (c.vebaTurns > 0) owed = Math.floor(owed / 2);
            if (playersRef.current[pi].pazarlikDiscount > 0) {
              owed = Math.floor((owed * (100 - playersRef.current[pi].pazarlikDiscount)) / 100);
              updatePlayers((all) => all.map((p, i) => (i === pi ? { ...p, pazarlikDiscount: 0 } : p)));
            }
            const finishRent = () => {
              const reason = `${boardData[sq].name} kirası${c.taht ? " · Taht" : ""}${c.vebaTurns > 0 ? " · Veba ½" : ""}`;
              chargeWithSahteFerman(pi, c.owner!, owed, reason, () => setPhase("end"));
            };
            const avci = playersRef.current.find(
              (p) => p.id !== pi && p.id !== c.owner && activeSeatsRef.current[p.id] !== false && p.hand.includes("tepki-ganimet-avcisi"),
            );
            if (avci && owed >= 100) {
              askOptionalCard(
                avci.id,
                "tepki-ganimet-avcisi",
                "Ganimet Avcısı",
                `${name}, ${boardData[sq].name} için ${owed} Asker kira ödemek üzere! Kiranın yarısını almak ister misin?`,
                (useIt) => {
                  if (useIt) {
                    const aIdx = playersRef.current[avci.id].hand.indexOf("tepki-ganimet-avcisi");
                    if (aIdx !== -1) {
                      playWithReaction(
                        avci.id,
                        aIdx,
                        () => {
                          const paid = Math.min(owed, playersRef.current[pi].soldiers);
                          const half = Math.floor(paid / 2);
                          updatePlayers((all) =>
                            all.map((p, i) =>
                              i === pi
                                ? { ...p, soldiers: p.soldiers - paid }
                                : i === c.owner
                                  ? { ...p, soldiers: p.soldiers + (paid - half) }
                                  : i === avci.id
                                    ? { ...p, soldiers: p.soldiers + half }
                                    : p,
                            ),
                          );
                          checkZeroSoldierRescue(pi);
                          skip(`🏹 Ganimet Avcısı! ${avci.name} kiranın yarısını (${half}) kaptı, ${playersRef.current[c.owner!].name} ${paid - half} aldı.`);
                        },
                        finishRent,
                      );
                      return;
                    }
                  }
                  finishRent();
                },
              );
              return;
            }
            finishRent();
          };

          if (ownerPlayer.brutusTargets.includes(pi)) {
            updatePlayers((all) =>
              all.map((p, i) =>
                i === c.owner ? { ...p, brutusTargets: p.brutusTargets.filter((t) => t !== pi) } : p,
              ),
            );
            const baseTax = c.taht ? TAX_TAHT : TAX;
            const owed = (c.vebaTurns > 0 ? Math.floor(baseTax / 2) : baseTax) * 2;
            chargeWithSahteFerman(pi, c.owner!, owed, `${boardData[sq].name} · Brutus x2`, () => setPhase("end"));
            return;
          }
          if (ownerPlayer.hand.includes("etki-brutus") && (c.taht || c.kale || holyRef.current.includes(sq))) {
            askOptionalCard(
              c.owner!,
              "etki-brutus",
              "Sende mi Brütüs?",
              `${name}, ${boardData[sq].name} şehrinde kira ödeyecek. Şimdi pas geçip bir sonraki gelişinde 2 kat kira almak ister misin?`,
              (useIt) => {
                if (useIt) {
                  const bIdx = playersRef.current[c.owner!].hand.indexOf("etki-brutus");
                  if (bIdx !== -1) {
                    playWithReaction(
                      c.owner!,
                      bIdx,
                      () => {
                        updatePlayers((all) =>
                          all.map((p, i) => (i === c.owner ? { ...p, brutusTargets: [...p.brutusTargets, pi] } : p)),
                        );
                        skip(`🗡️ Sende mi Brutus! ${name} şimdi kira ödemedi; bir dahaki sefere 2 kat ödeyecek!`);
                      },
                      runRentAndAvci,
                    );
                    return;
                  }
                }
                runRentAndAvci();
              },
            );
            return;
          }
          runRentAndAvci();
        };

        // Pitsen kontrolü (şehir sahibi isterse oynar)
        if (playersRef.current[c.owner].hand.includes("yeni-pitsen")) {
          askOptionalCard(
            c.owner,
            "yeni-pitsen",
            "Pitsen Tuzağı",
            `${name}, ${boardData[sq].name} şehrine geldi! Pitsen açıp 1 tur hareketsiz bırakmak ister misin?`,
            (useIt) => {
              if (useIt) {
                const pIdx = playersRef.current[c.owner!].hand.indexOf("yeni-pitsen");
                if (pIdx !== -1) {
                  playWithReaction(
                    c.owner!,
                    pIdx,
                    () => {
                      updatePlayers((all) => all.map((p, i) => (i === pi ? { ...p, skipTurns: p.skipTurns + 1 } : p)));
                      addLog(`🕸️ Pitsen! ${playersRef.current[c.owner!].name}, ${name}'i tuzağa düşürdü (1 tur hareketsiz).`);
                      finishLandAfterPitsen();
                    },
                    finishLandAfterPitsen,
                  );
                  return;
                }
              }
              finishLandAfterPitsen();
            },
          );
          return;
        }

        finishLandAfterPitsen();
        return;
      }

      case "tapu":
        if (getUnownedCities(own).length === 0) return skip("Tapu: sahipsiz şehir kalmadı.");
        return openModal({ kind: "tapu" });

      case "kitlik":
        if (!cityIds.some((id) => own[id].owner !== null)) return skip("Kıtlık: elinden düşecek şehir yok.");
        return openModal({ kind: "kitlik" });

      case "taht":
        if (getOwnCitiesWithout(pi, "taht", own).length === 0) return skip(`${name} Taht kuracak şehir bulamadı.`);
        return openModal({ kind: "taht" });

      case "kale":
        if (getOwnCitiesWithout(pi, "kale", own).length === 0) return skip(`${name} Kale kuracak şehir bulamadı.`);
        return openModal({ kind: "kale" });

      case "goc":
        return openModal({ kind: "goc" });

      case "akin": {
        const triggerBoardAkin = () => {
          const rivals = getRivalCities(pi, ownersRef.current);
          if (rivals.length === 0) return skip("Akın: saldırılacak rakip şehri yok.");
          openModal({ kind: "akinTarget", mode: "board", actor: pi });
        };
        const cikeHolder = playersRef.current.find(
          (p) => p.id !== pi && activeSeatsRef.current[p.id] !== false && p.hand.includes("yeni-cike"),
        );
        if (cikeHolder) {
          askOptionalCard(
            cikeHolder.id,
            "yeni-cike",
            "Çike",
            `${name} Akın karesine geldi! Çike kullanıp akını iptal etmek ve rakibi 2 kare kaydırmak ister misin?`,
            (useIt) => {
              if (useIt) {
                const cIdx = playersRef.current[cikeHolder.id].hand.indexOf("yeni-cike");
                if (cIdx !== -1) {
                  playWithReaction(
                    cikeHolder.id,
                    cIdx,
                    () => {
                      const pushed = (sq + 2) % BOARD_SIZE;
                      updatePlayers((all) => all.map((p, i) => (i === pi ? { ...p, position: pushed } : p)));
                      setHop((h) => h + 1);
                      addLog(`🌀 Çike! ${cikeHolder.name} akın karesini iptal edip ${name}'i ${boardData[pushed].name} karesine kaydırdı!`);
                      later(() => land(pushed, pi), 250);
                    },
                    triggerBoardAkin,
                  );
                  return;
                }
              }
              triggerBoardAkin();
            },
          );
          return;
        }
        triggerBoardAkin();
        return;
      }

      case "manipulator":
        if (!cityIds.some((id) => own[id].owner !== null)) return skip("Manipülatör: henüz sahipli şehir yok.");
        return openModal({ kind: "manip", a: null, b: null });

      case "kader":
      case "kader2": {
        const n = square.type === "kader" ? 1 : 2;
        const d = drawCards(pi, n);
        addLog(
          d.length
            ? `${name} Kader'den ${d.length} kart çekti.`
            : "Kader: deste ve mezarlık boş, kart çekilemedi.",
        );
        if (d.includes("kendi-bol-ve-yonet") && bolVeYonetContRef.current) return;
        return setPhase("end");
      }

      case "kurgan":
        if (graveRef.current.length === 0) return skip("Kurgan Mezarlığı boş.");
        return openModal({ kind: "kurgan" });

      default:
        return setPhase("end");
    }
  }

  // ---------- Şehir Alma / Yapı / Kurgan ----------
  function closeAndEnd(msg?: string) {
    if (msg) addLog(msg);
    setModal(null);
    setPhase(afterRef.current);
  }

  function declareWinner(w: number) {
    flushStagedCardsToGrave(0);
    setModal(null);
    setWinner(w);
    setPhase("over");
    if (ambientRoomCodeRef.current) {
      const doneCode = ambientRoomCodeRef.current;
      setRetiredAmbientCodes((prev) => (prev.includes(doneCode) ? prev : [...prev, doneCode]));
      setAmbientLobbies((prev) => refreshAmbientLobbies(prev));
    }
    addLog(`🏆 ${playersRef.current[w].name} 10 Kutsal Şehirden ${HOLY_WIN_GOAL} tanesini ele geçirdi!`);
    try {
      const myCurSeat = mpRoleRef.current === "solo" ? 3 : mpSeatRef.current;
      const myHoly = holyRef.current.filter((id) => ownersRef.current[id]?.owner === myCurSeat).length;
      const raw = localStorage.getItem("urus_stats_v1");
      const prev = raw ? (JSON.parse(raw) as { games?: number; wins?: number; holyCaptures?: number }) : {};
      localStorage.setItem(
        "urus_stats_v1",
        JSON.stringify({
          games: Number(prev.games || 0) + 1,
          wins: Number(prev.wins || 0) + (w === myCurSeat ? 1 : 0),
          holyCaptures: Number(prev.holyCaptures || 0) + myHoly,
        }),
      );
    } catch {
      // ignore storage error
    }
  }

  function maybeTriggerKutsalIttifak(leaderId: number, nextOwn: Record<number, CityState>, onDone: () => void) {
    const holyCount = holyRef.current.filter((id) => !nextOwn[id].destroyed && nextOwn[id].owner === leaderId).length;
    if (holyCount === HOLY_WIN_GOAL - 1) {
      const holders = playersRef.current
        .filter((p) => p.id !== leaderId && p.noCardPlayTurns === 0 && p.hand.includes("kutsal-ittifak") && getRivalCities(p.id, nextOwn).some((id) => nextOwn[id].owner === leaderId))
        .map((p) => p.id);
      if (holders.length > 0) {
        postDuelHookRef.current = onDone;
        openModal({ kind: "kutsalIttifakOffer", leader: leaderId, holders });
        return true;
      }
    }
    return false;
  }

  function askOptionalCard(
    actor: number,
    cardId: string,
    title: string,
    text: string,
    onDecide: (useIt: boolean) => void,
  ) {
    optionalOfferContRef.current = onDecide;
    openModal({ kind: "optionalCardOffer", actor, cardId, title, text });
  }

  function completeAcquire(sq: number, verb: string, cost: number) {
    const pi = turnRef.current;
    if (playersRef.current[pi].soldiers < cost) return;

    addToBank(cost);
    updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, soldiers: p.soldiers - cost } : p)));

    const finishAcquire = (finalOwner: number) => {
      const next = updateOwners((own) => ({
        ...own,
        [sq]: { ...own[sq], owner: finalOwner, lastCapturedRound: roundRef.current, prevOwner: own[sq].owner },
      }));
      triggerFlashSquare(sq);
      addLog(`${playersRef.current[pi].name}, ${boardData[sq].name} şehrini ${verb} (−${cost} Asker).`);
      const w = checkWin(next, holyRef.current);
      if (w !== null) {
        declareWinner(w);
        return;
      }
      if (holyRef.current.includes(sq) && maybeTriggerKutsalIttifak(finalOwner, next, () => closeAndEnd())) return;
      closeAndEnd();
    };

    const banaMi = playersRef.current.find(
      (p) => p.id !== pi && activeSeatsRef.current[p.id] !== false && p.hand.includes("bana-mi-aldin"),
    );
    if (banaMi) {
      askOptionalCard(
        banaMi.id,
        "bana-mi-aldin",
        "Bana mı Aldın?",
        `${playersRef.current[pi].name}, ${boardData[sq].name} şehrini almak üzere! Kartı oynayıp şehri kapmak ister misin?`,
        (useIt) => {
          if (useIt) {
            const bIdx = playersRef.current[banaMi.id].hand.indexOf("bana-mi-aldin");
            if (bIdx !== -1) {
              playWithReaction(
                banaMi.id,
                bIdx,
                () => {
                  const stealNote = `${banaMi.name} “Bana mı Aldın?” kartını oynadı → ${boardData[sq].name} şehri ${banaMi.name} adlı oyuncuya geçti!`;
                  addLog(`🎭 ${stealNote}`);
                  stageCard(banaMi.id, "bana-mi-aldin", "reaction", 5000, stealNote);
                  triggerBattleBanner(
                    { atk: pi, def: banaMi.id, sq, compensationInsteadOfCity: 0, winEmptyCity: false },
                    true,
                    "TAHT GASPI",
                    stealNote,
                    {
                      playerId: banaMi.id,
                      cardId: "bana-mi-aldin",
                      customHeadline: `${boardData[sq].name.toUpperCase()} → ${banaMi.name.toUpperCase()}!`,
                    },
                  );
                  finishAcquire(banaMi.id);
                },
                () => finishAcquire(pi),
              );
              return;
            }
          }
          finishAcquire(pi);
        },
      );
      return;
    }

    finishAcquire(pi);
  }

  function askSpartacusOrProceed(buyer: number, sq: number, cost: number, verb: string, proceed: () => void) {
    const holders = playersRef.current
      .filter((p) => p.id !== buyer && activeSeatsRef.current[p.id] !== false && p.noCardPlayTurns === 0 && p.hand.includes("yeni-spartacus"))
      .map((p) => p.id);
    if (holders.length > 0) {
      spartacusContRef.current = proceed;
      openModal({ kind: "spartacusReaction", buyer, sq, cost, verb, holders });
      return;
    }
    proceed();
  }

  function acquire(sq: number, verb: string, customCost?: number) {
    const pi = turn;
    let cost = customCost ?? CONQUER_COST;
    if (customCost === undefined && playersRef.current[pi].discountThisTurn > 0) {
      cost = Math.floor((cost * (100 - playersRef.current[pi].discountThisTurn)) / 100);
      updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, discountThisTurn: 0 } : p)));
    }
    if (playersRef.current[pi].soldiers < cost) return;

    askSpartacusOrProceed(pi, sq, cost, verb, () => completeAcquire(sq, verb, cost));
  }

  function executeHolyTrade(pi: number, selectedNormal: number[], targetHoly: number) {
    if (selectedNormal.length !== 3) return;
    const validNormal = selectedNormal.every(
      (id) => !ownersRef.current[id]?.destroyed && ownersRef.current[id]?.owner === pi && !holyRef.current.includes(id),
    );
    if (
      !validNormal ||
      ownersRef.current[targetHoly]?.destroyed ||
      ownersRef.current[targetHoly]?.owner !== null ||
      !holyRef.current.includes(targetHoly)
    ) {
      return;
    }

    const next = updateOwners((own) => {
      const copy = { ...own };
      for (const nId of selectedNormal) {
        copy[nId] = { ...copy[nId], owner: null, taht: false, kale: false, kaleBonus: 2, vebaTurns: 0, noRentTurns: 0 };
      }
      copy[targetHoly] = { ...copy[targetHoly], owner: pi, lastCapturedRound: roundRef.current, prevOwner: null };
      return copy;
    });
    triggerFlashSquare(targetHoly);
    addLog(
      `⭐ ${playersRef.current[pi].name}, 3 normal şehrini (${selectedNormal.map((s) => boardData[s].name).join(", ")}) verip Kutsal Şehir ${boardData[targetHoly].name}'i aldı!`,
    );
    const w = checkWin(next, holyRef.current);
    if (w !== null) {
      declareWinner(w);
      return;
    }
    if (maybeTriggerKutsalIttifak(pi, next, () => closeAndEnd())) return;
    closeAndEnd();
  }

  function famine(sq: number) {
    const prev = ownersRef.current[sq].owner;
    triggerFlashSquare(sq);
    updateOwners((own) => ({
      ...own,
      [sq]: { ...own[sq], owner: null, taht: false, kale: false, kaleBonus: 2, vebaTurns: 0, noRentTurns: 0 },
    }));
    closeAndEnd(
      `Kıtlık: ${boardData[sq].name} ${prev !== null ? playersRef.current[prev].name + "'in elinden düştü" : "sahipsiz kaldı"}; Taht/Kale yıkıldı.`,
    );
  }

  function build(sq: number, what: "taht" | "kale") {
    const pi = turn;
    const finishBuild = (finalOwner: number) => {
      const nextOwn = updateOwners((own) => ({
        ...own,
        [sq]: { ...own[sq], owner: finalOwner, [what]: true },
      }));
      triggerFlashSquare(sq);
      addLog(`${playersRef.current[pi].name}, ${boardData[sq].name} şehrine ${what === "taht" ? "Taht" : "Kale"} kurdu.`);
      const w = checkWin(nextOwn, holyRef.current);
      if (w !== null) declareWinner(w);
      else closeAndEnd();
    };
    const ihanet = playersRef.current.find(
      (p) => p.id !== pi && activeSeatsRef.current[p.id] !== false && p.hand.includes("ekn-ihanet-cemberi"),
    );
    if (ihanet) {
      askOptionalCard(
        ihanet.id,
        "ekn-ihanet-cemberi",
        "İhanet Çemberi",
        `${playersRef.current[pi].name}, ${boardData[sq].name} şehrine ${what === "taht" ? "Taht" : "Kale"} kuruyor! Kartı açıp şehri ve yapıyı devralmak ister misin?`,
        (useIt) => {
          if (useIt) {
            const idx = playersRef.current[ihanet.id].hand.indexOf("ekn-ihanet-cemberi");
            if (idx !== -1) {
              playWithReaction(
                ihanet.id,
                idx,
                () => {
                  addLog(`🕸️ İhanet Çemberi! ${ihanet.name}, ${boardData[sq].name} üzerindeki yapıyı ve şehri devraldı!`);
                  finishBuild(ihanet.id);
                },
                () => finishBuild(pi),
              );
              return;
            }
          }
          finishBuild(pi);
        },
      );
      return;
    }
    finishBuild(pi);
  }

  function teleport(target: number) {
    const pi = turn;
    const bonus = target <= GOC_BONUS_MAX_INDEX;
    setModal(null);
    setPhase("moving");
    playStep();
    updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, position: target } : p)));
    setHop((h) => h + 1);
    addLog(`${playersRef.current[pi].name} Göç ile ${boardData[target].name} karesine ışınlandı.`);
    if (bonus) {
      grantStartBonusWithKervan(pi, () => later(() => land(target, pi), 250));
    } else {
      later(() => land(target, pi), 400);
    }
  }

  function takeFromGrave(i: number) {
    const pi = turn;
    if (playersRef.current[pi].hand.length >= MAX_HAND) return;
    const cid = graveRef.current[i];
    if (!cid) return;
    graveRef.current.splice(i, 1);
    syncPiles();
    returnCardToHand(pi, cid);
    closeAndEnd(`${playersRef.current[pi].name} Kurgan'dan “${cardById(cid)?.name}” kartını geri aldı.`);
  }

  // ---------- Özel Kart Hedef Aksiyonları ----------
  function confirmNapolyon(sq: number, cardIdx: number) {
    const pi = turn;
    const prevOwner = ownersRef.current[sq].owner;
    const cost = prevOwner === null ? 300 : 600;
    if (playersRef.current[pi].soldiers < cost) return;

    playWithReaction(pi, cardIdx, () => {
      askSpartacusOrProceed(pi, sq, cost, prevOwner === null ? "satın aldı" : "zorla aldı", () => {
        if (prevOwner === null) addToBank(cost);
        updatePlayers((ps) =>
          ps.map((p, i) => {
            if (i === pi) return { ...p, soldiers: p.soldiers - cost };
            if (prevOwner !== null && i === prevOwner) return { ...p, soldiers: p.soldiers + cost };
            return p;
          }),
        );
        const next = updateOwners((own) => ({
          ...own,
          [sq]: { ...own[sq], owner: pi, lastCapturedRound: roundRef.current, prevOwner },
        }));
        addLog(
          `${playersRef.current[pi].name} Napolyon ile ${boardData[sq].name} şehrini ${prevOwner === null ? "300 Askere satın aldı" : `${playersRef.current[prevOwner].name}'den 600 Askerle zorla aldı`}.`,
        );
        const w = checkWin(next, holyRef.current);
        if (w !== null) declareWinner(w);
        else closeAndEnd();
      });
    }, undefined, false, undefined, `🎯 Hedef: ${boardData[sq].name}${prevOwner !== null ? ` (${playersRef.current[prevOwner].name})` : ""}`);
  }

  function confirmIskan(sq: number, recipientId: number, cardIdx: number) {
    const pi = turn;
    playWithReaction(pi, cardIdx, () => {
      askSpartacusOrProceed(recipientId, sq, 0, "İskan ile aldı", () => {
        const next = updateOwners((own) => ({ ...own, [sq]: { ...own[sq], owner: recipientId } }));
        addLog(`İskan Politikası: ${playersRef.current[recipientId].name}, ${boardData[sq].name} şehrini bedavaya aldı.`);
        const w = checkWin(next, holyRef.current);
        if (w !== null) declareWinner(w);
        else closeAndEnd();
      });
    }, undefined, false, undefined, `🎯 ${playersRef.current[recipientId].name} → ${boardData[sq].name} (Bedava Alım)`);
  }

  function confirmVeba(sq: number, cardIdx: number) {
    playWithReaction(turn, cardIdx, () => {
      updateOwners((own) => ({ ...own, [sq]: { ...own[sq], vebaTurns: 3 } }));
      closeAndEnd(`Veba salgını! ${boardData[sq].name} şehrinin kirası 3 tur yarıya düştü.`);
    }, undefined, false, undefined, `🎯 Hedef: ${boardData[sq].name} (3 tur yarı kira)`);
  }

  function confirmDeprem(sq: number, cardIdx: number) {
    playWithReaction(turn, cardIdx, () => {
      updateOwners((own) => ({
        ...own,
        [sq]: { ...own[sq], owner: null, taht: false, kale: false, kaleBonus: 2, destroyed: true },
      }));
      closeAndEnd(`🌋 Deprem! ${boardData[sq].name} yıkıldı ve oyun sonuna kadar alınamaz!`);
    }, undefined, false, undefined, `🎯 Hedef: ${boardData[sq].name} (Kalıcı Yıkım)`);
  }

  function confirmYeniceri(sq: number, cardIdx: number) {
    playWithReaction(turn, cardIdx, () => {
      updateOwners((own) => ({
        ...own,
        [sq]: { ...own[sq], owner: null, taht: false, kale: false, kaleBonus: 2 },
      }));
      closeAndEnd(`🔥 Yeniçeri İsyanı! ${boardData[sq].name} sahipsiz kaldı, Taht/Kale yıkıldı.`);
    }, undefined, false, undefined, `🎯 Hedef: ${boardData[sq].name}`);
  }

  function confirmKuyu(sq: number, cardIdx: number) {
    playWithReaction(turn, cardIdx, () => {
      updateOwners((own) => ({ ...own, [sq]: { ...own[sq], noRentTurns: 2 } }));
      closeAndEnd(`☠️ Kuyu Zehirlenmesi: ${boardData[sq].name} 2 tur kazanç sağlayamaz.`);
    }, undefined, false, undefined, `🎯 Hedef: ${boardData[sq].name}`);
  }

  function confirmViyana(selected: number[], cardIdx: number) {
    const pi = turnRef.current;
    const cost = playersRef.current[pi].hand.includes("pasif-mimar-sinan") ? 280 : 300;
    if (playersRef.current[pi].soldiers < cost || selected.length === 0) return;
    playWithReaction(pi, cardIdx, () => {
      addToBank(cost);
      updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, soldiers: p.soldiers - cost } : p)));
      updateOwners((own) => {
        const copy = { ...own };
        for (const sq of selected) {
          copy[sq] = { ...copy[sq], kale: true, kaleBonus: 3 };
        }
        return copy;
      });
      closeAndEnd(`🏰 Viyana Savunması: ${selected.map((s) => boardData[s].name).join(" ve ")} +3 Kaleye yükseltildi (−${cost} Asker).`);
    }, undefined, false, undefined, `🎯 Kale (+3): ${selected.map((s) => boardData[s].name).join(" & ")}`);
  }

  function confirmTahtKavgasiTarget(sq: number, cardIdx: number) {
    const owner = ownersRef.current[sq].owner;
    if (owner === null) return;
    playWithReaction(turn, cardIdx, () => {
      openModal({ kind: "tahtKavgasiPay", sq, owner, amount: 400 });
    }, undefined, false, undefined, `🎯 Hedef Taht: ${boardData[sq].name} (${playersRef.current[owner].name})`);
  }

  function resolveTahtKavgasi(sq: number, owner: number, pay: boolean) {
    if (pay && playersRef.current[owner].soldiers >= 400) {
      addToBank(400);
      updatePlayers((ps) => ps.map((p, i) => (i === owner ? { ...p, soldiers: p.soldiers - 400 } : p)));
      closeAndEnd(`${playersRef.current[owner].name} bankaya 400 Asker ödeyip ${boardData[sq].name} Taht'ını korudu.`);
    } else {
      updateOwners((own) => ({ ...own, [sq]: { ...own[sq], taht: false } }));
      closeAndEnd(`Taht Kavgası: ${boardData[sq].name} şehrindeki Taht yıkıldı!`);
    }
  }

  function confirmSeytanTakas(ownCity: number, rivalCity: number, cardIdx: number) {
    const pi = turn;
    const rivalOwner = ownersRef.current[rivalCity].owner;
    if (rivalOwner === null || playersRef.current[pi].soldiers < 300) return;
    playWithReaction(pi, cardIdx, () => {
      addToBank(300);
      updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, soldiers: p.soldiers - 300 } : p)));
      const next = updateOwners((own) => ({
        ...own,
        [ownCity]: { ...own[ownCity], owner: rivalOwner },
        [rivalCity]: { ...own[rivalCity], owner: pi },
      }));
      addLog(`😈 Şeytanın Pazarlığı: ${boardData[ownCity].name} ↔ ${boardData[rivalCity].name} takas edildi!`);
      const w = checkWin(next, holyRef.current);
      if (w !== null) declareWinner(w);
      else closeAndEnd();
    });
  }

  function confirmPlayerPickAction(targetId: number, cardId: string, cardIdx: number, skipGumusCheck = false) {
    const pi = turn;
    const card = cardById(cardId);
    if (!card) return;

    if (
      !skipGumusCheck &&
      targetId !== pi &&
      cardId !== "ekn-kor-kin" &&
      playersRef.current[targetId].noCardPlayTurns === 0 &&
      playersRef.current[targetId].soldiers >= 150 &&
      playersRef.current[targetId].hand.includes("ekn-gumus-akce") &&
      playersRef.current.filter((p) => activeSeatsRef.current[p.id] !== false).length > 2
    ) {
      openModal({ kind: "gumusAkceRedirect", caster: pi, victim: targetId, cardId, cardIdx, kindMode: "player" });
      return;
    }

    if (cardId === "kendi-suikast") {
      playWithReaction(pi, cardIdx, () => {
        openModal({ kind: "suikast", idx: cardIdx, target: targetId, targetRolls: [], atkRoll: null });
      });
      return;
    }

    if (cardId === "kendi-kan-kardesligi") {
      playWithReaction(pi, cardIdx, () => {
        openModal({ kind: "kanKardesligiAsk", caster: pi, target: targetId });
      });
      return;
    }

    if (cardId === "tepki-mergen-oku") {
      if (playersRef.current[targetId].hand.length === 0) return closeAndEnd(`${playersRef.current[targetId].name}'in eli boş.`);
      playWithReaction(pi, cardIdx, () => {
        const randIdx = Math.floor(Math.random() * playersRef.current[targetId].hand.length);
        openModal({ kind: "mergenPick", caster: pi, target: targetId, cardIdx: randIdx });
      });
      return;
    }

    if (cardId === "etki-devsirme") {
      playWithReaction(pi, cardIdx, () => {
        const hadBelow100 = playersRef.current[targetId].soldiers < 100;
        const attackableCities = getAttackableRivalCities(pi, ownersRef.current).filter(
          (id) => ownersRef.current[id].owner === targetId,
        );
        const stolen = Math.min(200, playersRef.current[targetId].soldiers);
        updatePlayers((ps) =>
          ps.map((p, i) =>
            i === targetId
              ? { ...p, soldiers: p.soldiers - stolen }
              : i === pi
                ? { ...p, soldiers: p.soldiers + stolen, devsirmeTarget: targetId }
                : p,
          ),
        );
        addLog(`Devşirme Sistemi: ${playersRef.current[targetId].name}'den ${stolen} Asker alındı.`);
        if (hadBelow100 && attackableCities.length > 0) {
          const sq =
            attackableCities.find((id) => holyRef.current.includes(id)) ??
            attackableCities.find((id) => ownersRef.current[id].taht) ??
            attackableCities[0];
          const next = updateOwners((own) => ({
            ...own,
            [sq]: { ...own[sq], owner: pi, taht: false, kale: false, kaleBonus: 2 },
          }));
          addLog(`⚔️ Rakipte 100 asker olmadığı için ${boardData[sq].name} otomatik fethedildi!`);
          const w = checkWin(next, holyRef.current);
          if (w !== null) return declareWinner(w);
        } else if (!hadBelow100 && playersRef.current[targetId].soldiers < 100) {
          addLog(
            `⚔️ Devşirme sonrası ${playersRef.current[targetId].name}'in askeri 100'ün altına düştü — bu tur ona yapacağın akın otomatik kazanılır!`,
          );
        }
        checkZeroSoldierRescue(targetId);
        if (modalRef.current?.kind !== "optionalCardOffer") {
          closeAndEnd();
        }
      });
      return;
    }

    const applyTargetedEffect = (casterId: number, victimId: number) => {
      if (cardId === "kara-kis-dondur") {
        updatePlayers((ps) => ps.map((p, i) => (i === victimId ? { ...p, skipTurns: p.skipTurns + 1 } : p)));
        closeAndEnd(`❄️ Kara Kış: ${playersRef.current[victimId].name} 1 tur donduruldu.`);
      } else if (cardId === "yeni-ayaz-ata") {
        updatePlayers((ps) => ps.map((p, i) => (i === victimId ? { ...p, frozenByAyaz: true } : p)));
        closeAndEnd(`🧊 Ayaz Ata: ${playersRef.current[victimId].name}'in piyonu buz tuttu!`);
      } else if (cardId === "degis-tokus") {
        const myHand = [...playersRef.current[casterId].hand];
        const theirHand = [...playersRef.current[victimId].hand];
        updatePlayers((ps) =>
          ps.map((p, i) => (i === casterId ? { ...p, hand: theirHand } : i === victimId ? { ...p, hand: myHand } : p)),
        );
        closeAndEnd(`🔄 Değiş Tokuş: ${playersRef.current[casterId].name} ile ${playersRef.current[victimId].name} ellerini takas etti!`);
      } else if (cardId === "ekn-buyuk-kumpas") {
        for (const h of playersRef.current[victimId].hand) sendToGrave(h);
        updatePlayers((ps) => ps.map((p, i) => (i === victimId ? { ...p, hand: [] } : p)));
        const taken: string[] = [];
        updatePlayers((ps) =>
          ps.map((p, i) => {
            if (i === victimId || p.hand.length === 0) return p;
            const r = Math.floor(Math.random() * p.hand.length);
            taken.push(p.hand[r]);
            return { ...p, hand: p.hand.filter((_, j) => j !== r) };
          }),
        );
        if (taken.length > 0) {
          updatePlayers((ps) => ps.map((p, i) => (i === victimId ? { ...p, hand: [...p.hand, ...taken] } : p)));
        }
        closeAndEnd(`🕸️ Büyük Kumpas: ${playersRef.current[victimId].name}'in eli boşaltıldı ve rakiplerden ${taken.length} kart aldı.`);
      } else if (cardId === "kendi-biat-et") {
        const tHand = playersRef.current[victimId].hand;
        if (tHand.length > 0) {
          const r = Math.floor(Math.random() * tHand.length);
          sendToGrave(tHand[r]);
          updatePlayers((ps) => ps.map((p, i) => (i === victimId ? { ...p, hand: p.hand.filter((_, j) => j !== r) } : p)));
          closeAndEnd(`Biat Et: ${playersRef.current[victimId].name}'in 1 kartı çöpe atıldı.`);
        } else {
          closeAndEnd(`${playersRef.current[victimId].name}'in eli zaten boş.`);
        }
      } else if (cardId === "kendi-saman-ongorusu" || cardId === "tepki-ganimet-paylasimi") {
        const tHand = playersRef.current[victimId].hand;
        if (tHand.length > 0) {
          const r = Math.floor(Math.random() * tHand.length);
          const stolen = tHand[r];
          updatePlayers((ps) =>
            ps.map((p, i) =>
              i === victimId
                ? { ...p, hand: p.hand.filter((_, j) => j !== r) }
                : i === casterId
                  ? { ...p, hand: [...p.hand, stolen] }
                  : p,
            ),
          );
          closeAndEnd(`${card.name}: ${playersRef.current[victimId].name}'den “${cardById(stolen)?.name}” alındı!`);
        } else {
          closeAndEnd(`${playersRef.current[victimId].name}'in eli boş.`);
        }
      } else if (cardId === "kendi-bozkir-firtinasi") {
        updatePlayers((ps) => ps.map((p, i) => (i === victimId ? { ...p, position: 0 } : p)));
        closeAndEnd(`🌪️ Bozkırın Fırtınası: ${playersRef.current[victimId].name} ödülsüz Er Meydanı'na gönderildi.`);
      } else if (cardId === "kendi-olum-fermani") {
        updatePlayers((ps) => ps.map((p, i) => (i === victimId ? { ...p, fermanToken: true } : p)));
        closeAndEnd(`📜 Ölüm Fermanı: ${playersRef.current[victimId].name} üzerine Ferman pulu kondu (+300 ödül)!`);
      } else if (cardId === "kendi-ahit") {
        updatePlayers((ps) =>
          ps.map((p, i) => {
            if (i === casterId) return { ...p, pacts: [...p.pacts, { withPlayer: victimId, turnsLeft: 2 }] };
            if (i === victimId) return { ...p, pacts: [...p.pacts, { withPlayer: casterId, turnsLeft: 2 }] };
            return p;
          }),
        );
        closeAndEnd(`🤝 Ahit: ${playersRef.current[casterId].name} ile ${playersRef.current[victimId].name} 2 turluk saldırmazlık imzaladı.`);
      } else if (cardId === "yeni-floki") {
        const opp = (playersRef.current[victimId].position + 18) % BOARD_SIZE;
        updatePlayers((ps) => ps.map((p, i) => (i === victimId ? { ...p, position: opp } : p)));
        closeAndEnd(`⚓ Floki: ${playersRef.current[victimId].name} ${boardData[opp].name} karesine ışınlandı!`);
      } else if (cardId === "yeni-arakne") {
        const tHand = playersRef.current[victimId].hand;
        const picked = shuffle(tHand).slice(0, 2);
        updatePlayers((ps) =>
          ps.map((p, i) => (i === victimId ? { ...p, lockedCards: Array.from(new Set([...p.lockedCards, ...picked])) } : p)),
        );
        closeAndEnd(`🕷️ Arakne: ${playersRef.current[victimId].name}'in ${picked.length} kartı 1 tur kilitlendi!`);
      } else if (cardId === "kendi-ulak") {
        const val = findMostValuableOwnedCities(casterId, ownersRef.current);
        if (val.length > 0) {
          const dest = val[0];
          updatePlayers((ps) => ps.map((p, i) => (i === victimId ? { ...p, position: dest } : p)));
          setModal(null);
          addLog(`📯 Ulak: ${playersRef.current[victimId].name}, ${boardData[dest].name} şehrine sürüldü!`);
          land(dest, victimId);
        } else {
          updatePlayers((ps) => ps.map((p, i) => (i === victimId ? { ...p, skipTurns: p.skipTurns + 2 } : p)));
          closeAndEnd(`📯 Ulak: ${playersRef.current[victimId].name} 2 tur beklemeye gönderildi.`);
        }
      } else if (cardId === "tepki-yel-ana-nefesi") {
        const akinSquares = boardData.filter((s) => s.type === "akin").map((s) => s.id);
        const pos = playersRef.current[victimId].position;
        const nearestAkin = akinSquares.reduce((best, sq) =>
          squareDistance(pos, sq) < squareDistance(pos, best) ? sq : best,
        );
        updatePlayers((ps) => ps.map((p, i) => (i === victimId ? { ...p, position: nearestAkin } : p)));
        closeAndEnd(`🌪️ Yel Ana'nın Nefesi: ${playersRef.current[victimId].name} ${boardData[nearestAkin].name} meydanına fırlatıldı!`);
      } else if (cardId === "ekn-kor-kin") {
        setKorKinState({ target: victimId, caster: casterId });
        closeAndEnd(`🔥 Kör Kin: 1 tur boyunca masadaki tüm akınlar ${playersRef.current[victimId].name}'e yönlendirilecek!`);
      }
    };

    playWithReaction(
      pi,
      cardIdx,
      () => applyTargetedEffect(pi, targetId),
      undefined,
      false,
      (reflectorId) => applyTargetedEffect(reflectorId, pi),
      `🎯 Hedef: ${playersRef.current[targetId].name}`,
    );
  }

  // ---------- Akın Başlatma & Savunma Tepkileri ----------
  function startAkinFromTarget(
    atk: number,
    sq: number,
    mode: AkinTargetKind,
    cardIdx?: number,
    cardId?: string,
    subedeyFirstLost?: boolean,
  ) {
    // Kör Kin yönlendirmesi varsa
    const effectiveSq =
      korKinRef.current !== null && ownersRef.current[sq].owner !== korKinRef.current.target && atk !== korKinRef.current.target
        ? (getRivalCities(atk, ownersRef.current).find((id) => ownersRef.current[id].owner === korKinRef.current!.target) ?? sq)
        : sq;

    const def = ownersRef.current[effectiveSq].owner;
    if (def === null || def === atk) {
      closeAndEnd();
      return;
    }

    // Ahit bozma kontrolü (300 asker borç)
    const pact = playersRef.current[atk].pacts.find((p) => p.withPlayer === def);
    if (pact) {
      updatePlayers((ps) =>
        ps.map((p, i) => {
          if (i === atk) {
            const paid = Math.min(300, p.soldiers);
            return {
              ...p,
              soldiers: p.soldiers - paid,
              pacts: p.pacts.filter((x) => x.withPlayer !== def),
            };
          }
          if (i === def) {
            const paid = Math.min(300, playersRef.current[atk].soldiers);
            return {
              ...p,
              soldiers: p.soldiers + paid,
              pacts: p.pacts.filter((x) => x.withPlayer !== atk),
            };
          }
          return p;
        }),
      );
      addLog(`💔 Ahit bozuldu! ${playersRef.current[atk].name}, ${playersRef.current[def].name}'e 300 Asker ödedi.`);
    }

    // Ebû'l-Feth pasifi (+50 tüm elinde bulunduranlara)
    for (const p of playersRef.current) {
      if (p.hand.includes("ekn-ebul-feth")) {
        addToBank(-50);
        updatePlayers((ps) => ps.map((pl) => (pl.id === p.id ? { ...pl, soldiers: pl.soldiers + 50 } : pl)));
        addLog(`⚔️ Ebû'l-Feth pasifi: ${p.name} akından +50 Asker kazandı.`);
      }
    }

    const vsKey = `${atk}-${def}`;
    akinVsCountRef.current[vsKey] = (akinVsCountRef.current[vsKey] ?? 0) + 1;

    const launchWithCfg = (cfg: DuelConfig) => {
      const card = cfg.cardId ? cardById(cfg.cardId) : undefined;
      const atkPlayer = playersRef.current[atk];

      // Saldıran oyuncunun kendi tur Akın buff tüketimleri (Kızağan, Şahi Topu)
      if (atkPlayer.kizaganBuff || atkPlayer.sahiTopuBuff) {
        if (atkPlayer.kizaganBuff) {
          cfg.winStealSoldiers += 200;
          cfg.losePenaltyAmount = 400;
          cfg.losePenaltyToBank = true;
        }
        if (atkPlayer.sahiTopuBuff) cfg.kale = false;
        updatePlayers((ps) =>
          ps.map((p, i) =>
            i === atk ? { ...p, paraliAskerBuff: false, kizaganBuff: false, sahiTopuBuff: false } : p,
          ),
        );
      }

      // Erlik Han buff tüketimi
      if (playersRef.current[atk].nextAkinBuff.count > 0) {
        updatePlayers((ps) =>
          ps.map((p, i) =>
            i === atk
              ? { ...p, nextAkinBuff: { ...p.nextAkinBuff, count: Math.max(0, p.nextAkinBuff.count - 1) } }
              : p,
          ),
        );
      }

      // Tahtada kurulu Haltija koruması (ilk saldırı kalkanı)
      if (ownersRef.current[cfg.sq].haltijaProtected) {
        updateOwners((own) => ({ ...own, [cfg.sq]: { ...own[cfg.sq], haltijaProtected: false } }));
        addLog(`🌲 Haltija (Kutsal Bekçi)! ${boardData[cfg.sq].name} üzerindeki ilk saldırı iptal edildi!`);
        finishInterruptedAkin();
        return;
      }

      // Tulpar & Mete Han ışınlama
      if (card && (card.id === "akin-tulpar" || card.id === "akin-mete-han")) {
        updatePlayers((ps) => ps.map((p, i) => (i === atk ? { ...p, position: cfg.sq } : p)));
        setHop((h) => h + 1);
        playStep();
        addLog(`${playersRef.current[atk].name}, ${boardData[cfg.sq].name} karesine ilerledi.`);
      }

      // Ön ödemeler (Jack the Ripper, Kan Sarhoşluğu, Teoman, Karabinalar, Deliler Ocağı, Çalkaloz Topu)
      if (card && (card.id === "akin-jack-the-ripper" || (card.id === "kan-sarhosluğu" && mode !== "kanSarhoslugu"))) {
        const pay = card.id === "kan-sarhosluğu" ? 400 : 200;
        addToBank(pay);
        updatePlayers((ps) => ps.map((p, i) => (i === atk ? { ...p, soldiers: Math.max(0, p.soldiers - pay) } : p)));
        addLog(`${playersRef.current[atk].name} ${card.name} için bankaya ${pay} Asker ödedi.`);
      }
      if (card && card.id === "akin-teoman") {
        const pay = Math.min(100, playersRef.current[def].soldiers);
        updatePlayers((ps) =>
          ps.map((p, i) =>
            i === def ? { ...p, soldiers: p.soldiers - pay } : i === atk ? { ...p, soldiers: p.soldiers + pay } : p,
          ),
        );
        addLog(`Teoman: ${playersRef.current[def].name}, ${playersRef.current[atk].name}'e ${pay} Asker haraç ödedi.`);
      }
      if (card && (card.id === "akin-karabinalar" || (card.id === "akin-deliler-ocagi" && !ownersRef.current[cfg.sq].kale))) {
        const pay = Math.min(100, playersRef.current[def].soldiers);
        addToBank(pay);
        updatePlayers((ps) => ps.map((p, i) => (i === def ? { ...p, soldiers: p.soldiers - pay } : p)));
        addLog(`${card.name}: ${playersRef.current[def].name} bankaya ${pay} Asker ödedi.`);
      }
      if (card && card.id === "akin-calkaloz-topu") {
        if (playersRef.current[def].soldiers < 100) {
          const next = updateOwners((own) => ({
            ...own,
            [cfg.sq]: { ...own[cfg.sq], owner: atk, taht: false, kale: false, kaleBonus: 2 },
          }));
          addLog(`Çalkaloz Topu! ${playersRef.current[def].name} 100 ödeyemediği için ${boardData[cfg.sq].name} teslim oldu!`);
          const w = checkWin(next, holyRef.current);
          if (w !== null) declareWinner(w);
          else finishInterruptedAkin();
          return;
        }
        addToBank(100);
        updatePlayers((ps) => ps.map((p, i) => (i === def ? { ...p, soldiers: p.soldiers - 100 } : p)));
        addLog(`Çalkaloz Topu: ${playersRef.current[def].name} bankaya 100 Asker ödedi.`);
      }

      // Börü Ritüeli (1 zar at: tek ise kale/taht yık)
      if (card && card.id === "yeni-bori-ritueli") {
        const r = 1 + Math.floor(Math.random() * 6);
        if (r % 2 === 1) {
          updateOwners((own) => ({ ...own, [cfg.sq]: { ...own[cfg.sq], taht: false, kale: false, kaleBonus: 2 } }));
          cfg.kale = false;
          addLog(`🐺 Börü Ritüeli (${r} - tek): ${boardData[cfg.sq].name} Kale ve Tahtı savaş öncesi yıkıldı!`);
        } else {
          addLog(`🐺 Börü Ritüeli (${r} - çift): Yapılar yıkılmadı.`);
        }
      }

      // Kurt Başlı Savaşçılar (savunan rastgele 1 kart atar)
      if (card && card.id === "yeni-kurt-basli-savascilar" && playersRef.current[def].hand.length > 0) {
        const rIdx = Math.floor(Math.random() * playersRef.current[def].hand.length);
        const dropped = removeCardFromHand(def, rIdx);
        if (dropped) {
          sendToGrave(dropped);
          addLog(`🐺 Kurt Başlı Savaşçılar: ${playersRef.current[def].name}'in “${cardById(dropped)?.name}” kartı çöpe atıldı.`);
        }
      }

      // Kürşad'ın Yemini artık savunan tarafından düelloda isteğe bağlı oynanır.

      // Hırtık teklifi
      if (card && card.id === "akin-hirtik") {
        openModal({ kind: "hirtikOffer", cfg });
        return;
      }

      // Bumin Kağan gönüllü hibe
      if (card && card.id === "akin-bumin-kagan") {
        const others = playersRef.current.filter((p) => p.id !== atk && activeSeatsRef.current[p.id] !== false && p.soldiers >= 100).map((p) => p.id);
        if (others.length > 0) {
          openModal({ kind: "buminHibe", cfg, asked: others, currentIdx: 0 });
          return;
        }
      }

      proceedAkinWithCancelCheck(cfg);
    };

    if ((mode === "subedey2" || mode === "adjacent" || mode === "kanSarhoslugu") && cardIdx === undefined) {
      if (cardId) {
        const cfg = buildDuelConfigFromCard(atk, effectiveSq, cardId, ownersRef.current, playersRef.current, subedeyFirstLost);
        launchWithCfg(cfg);
      } else {
        launchWithCfg(defaultDuelConfig(atk, def, effectiveSq, ownersRef.current[effectiveSq], false));
      }
      return;
    }

    if (cardIdx !== undefined && cardId) {
      const sourceCard = cardById(cardId);
      const fullBlockRedX = sourceCard ? hasEffect(sourceCard, "red_x_yasak") : false;
      const defOnlyBlock = sourceCard && hasEffect(sourceCard, "savunan_red_x_yasak") ? def : undefined;
      playWithReaction(
        atk,
        cardIdx,
        (card) => {
          addLog(`${playersRef.current[atk].name} “${card.name}” ile akın başlattı!`);
          const cfg = buildDuelConfigFromCard(atk, effectiveSq, cardId, ownersRef.current, playersRef.current);
          launchWithCfg(cfg);
        },
        () => finishInterruptedAkin(),
        fullBlockRedX,
        undefined,
        `🎯 Saldırı Hedefi: ${playersRef.current[def].name} (${boardData[effectiveSq].name})`,
        defOnlyBlock,
      );
      return;
    }

    launchWithCfg(defaultDuelConfig(atk, def, effectiveSq, ownersRef.current[effectiveSq], false));
  }

  function finishInterruptedAkin() {
    flushStagedCardsToGrave();
    if (postDuelHookRef.current) {
      const h = postDuelHookRef.current;
      postDuelHookRef.current = null;
      setModal(null);
      h();
    } else {
      setModal(null);
      setPhase(afterRef.current);
    }
  }

  function proceedAkinWithCancelCheck(cfg: DuelConfig) {
    if (playersRef.current[cfg.atk].devsirmeTarget === cfg.def && playersRef.current[cfg.def].soldiers < 100) {
      updatePlayers((ps) => ps.map((p, i) => (i === cfg.atk ? { ...p, devsirmeTarget: null } : p)));
      resolveAkinOutcome(cfg, true, "Devşirme Otomatik Zaferi (<100 Asker)");
      return;
    }

    if (cfg.ignoreTrapCards) {
      addLog(`🔥 Tulumba! Düşmanın tuzak/iptal kartları bu akında etkisiz kaldı!`);
      enterDuelEngine(cfg);
      return;
    }

    const def = cfg.def;
    const atk = cfg.atk;
    const activeList = playersRef.current.filter((p) => activeSeatsRef.current[p.id] !== false);

    // Gümüş Akçe: Akın (ve kader kartı) 150 Asker karşılığında masadaki başka bir oyuncuya yönlendirilebilir
    if (
      !cfg.gumusChecked &&
      !cfg.forbidDefClosed &&
      playersRef.current[def].noCardPlayTurns === 0 &&
      playersRef.current[def].soldiers >= 150 &&
      playersRef.current[def].hand.includes("ekn-gumus-akce")
    ) {
      const altCities = getAttackableRivalCities(atk, ownersRef.current).filter((id) => {
        const ow = ownersRef.current[id].owner;
        return ow !== null && ow !== def && ow !== atk;
      });
      if (altCities.length > 0) {
        openModal({
          kind: "gumusAkceRedirect",
          caster: atk,
          victim: def,
          cardId: cfg.cardId ?? "akin",
          cardIdx: -1,
          kindMode: "akin",
          duelCfg: cfg,
          altCities,
        });
        return;
      }
    }

    const maxS = Math.max(...activeList.map((p) => p.soldiers));
    const maxC = Math.max(...activeList.map((p) => getOwnedCities(p.id, ownersRef.current).length));
    const atkIsTop =
      playersRef.current[atk].soldiers === maxS || getOwnedCities(atk, ownersRef.current).length === maxC;
    const elbisReady = (akinVsCountRef.current[`${atk}-${def}`] ?? 0) >= 3;

    const continueDefenderCancelCheck = () => {
      const defCancelCards = playersRef.current[def].hand.filter((cid) => {
        const c = cardById(cid);
        if (!c) return false;
        if (cfg.forbidDefClosed) return false;
        if (cfg.forbidPeaceful && (c.id === "etki-ricat" || c.id === "kendi-ahit")) return false;
        if (c.id === "tepki-seyit-onbasi") return atkIsTop;
        if (c.id === "yeni-elbis-han") return elbisReady;
        if (c.id === "yeni-emegenler") return ownersRef.current[cfg.sq].taht || ownersRef.current[cfg.sq].kaleBonus >= 3;
        return (
          isAkinCancelCard(c) ||
          c.id === "yeni-haltija" ||
          c.id === "savunma-plevne-ruhu" ||
          c.id === "savunma-kurt-kapani" ||
          c.id === "yeni-turan-taktigi" ||
          c.id === "yeni-cerberus"
        );
      });

      const canUseCancel =
        defCancelCards.length > 0 && (cfg.defCardLimit === null || cfg.defCardsUsed < cfg.defCardLimit);

      if (canUseCancel) {
        openModal({ kind: "akinCancelReaction", cfg });
        return;
      }

      enterDuelEngine(cfg);
    };

    const spartacusHolders = !cfg.forbidDefClosed
      ? activeList
          .filter((p) => p.id !== atk && p.noCardPlayTurns === 0 && p.hand.includes("yeni-spartacus"))
          .map((p) => p.id)
      : [];
    if (spartacusHolders.length > 0) {
      spartacusContRef.current = continueDefenderCancelCheck;
      openModal({ kind: "spartacusReaction", buyer: atk, sq: cfg.sq, cost: 0, verb: "akına hedef oldu", holders: spartacusHolders });
      return;
    }

    continueDefenderCancelCheck();
  }

  function applyAkinCancel(cfg: DuelConfig, cancelCardId: string) {
    const def = cfg.def;
    const atk = cfg.atk;
    const idx = playersRef.current[def].hand.indexOf(cancelCardId);
    if (idx === -1) return;

    playWithReaction(
      def,
      idx,
      (card) => {
        const announceBlocked = (reason: string) => {
          addLog(reason);
          stageCard(def, card.id, "reaction", 5000, reason);
          triggerBattleBanner(cfg, false, "İPTAL EDİLDİ", reason, { playerId: def, cardId: card.id });
          finishInterruptedAkin();
        };

        if (card.id === "savunma-kurt-kapani") {
          addLog(`🪤 Kurt Kapanı kuruldu: Savunan kazanırsa saldıran +200 Asker ödeyecek!`);
          enterDuelEngine({ ...cfg, defCardsUsed: cfg.defCardsUsed + 1, kurtKapaniBonus: 200 });
          return;
        }
        if (card.id === "yeni-turan-taktigi") {
          addLog(`🏹 Turan Taktiği kuruldu: Saldıran şehri alsa bile bankaya 300 Asker ödeyecek!`);
          enterDuelEngine({ ...cfg, defCardsUsed: cfg.defCardsUsed + 1, onDefLoseAtkPayBank: 300 });
          return;
        }
        if (card.id === "yeni-cerberus") {
          addLog(`🐺 Cerberus uyandı: Savunan 3 zar atıp en yüksek 2'sini seçecek!`);
          enterDuelEngine({ ...cfg, defCardsUsed: cfg.defCardsUsed + 1, defRollMinMaxMode: "3pickHigh2" });
          return;
        }
        if (card.id === "yeni-elbis-han" || card.id === "yeni-spartacus" || card.id === "yeni-haltija" || card.id === "yeni-emegenler") {
          announceBlocked(`⚔️ ${playersRef.current[def].name} “${card.name}” kartını oynadı — ${boardData[cfg.sq].name} akını durduruldu!`);
          return;
        }
        if (card.id === "tepki-seyit-onbasi") {
          updatePlayers((ps) => ps.map((p, i) => (i === atk ? { ...p, position: 0 } : p)));
          announceBlocked(`💥 ${playersRef.current[def].name} “Seyit Onbaşı'nın Mermisi” oynadı — akın püskürtüldü!`);
          return;
        }

        if (card.id === "savunma-plevne-ruhu") {
          if (playersRef.current[atk].soldiers >= 300) {
            addToBank(300);
            updatePlayers((ps) => ps.map((p, i) => (i === atk ? { ...p, soldiers: p.soldiers - 300 } : p)));
            addLog(`🛡️ Plevne Ruhu! ${playersRef.current[atk].name} bankaya 300 Asker ödeyip akına devam ediyor!`);
            enterDuelEngine({ ...cfg, defCardsUsed: cfg.defCardsUsed + 1 });
          } else {
            announceBlocked(`🛡️ ${playersRef.current[def].name} “Plevne Ruhu” oynadı — ${playersRef.current[atk].name} 300 ödeyemedi, akın başarısız!`);
          }
          return;
        }

        if (card.id === "yeni-kemiksiz-ivar") {
          const back = (playersRef.current[atk].position - 3 + BOARD_SIZE) % BOARD_SIZE;
          const comp = Math.min(150, playersRef.current[atk].soldiers);
          updatePlayers((ps) =>
            ps.map((p, i) =>
              i === atk ? { ...p, position: back, soldiers: p.soldiers - comp } : i === def ? { ...p, soldiers: p.soldiers + comp } : p,
            ),
          );
          announceBlocked(`🪓 ${playersRef.current[def].name} “Kemiksiz Ivar” oynadı — akın iptal edildi (${comp} Asker tazminat)!`);
          return;
        }

        if (card.id === "tepki-fitne-atesi" || card.id === "tepki-arcura-kahkahasi" || card.id === "yeni-lura") {
          const allAlt = getAttackableRivalCities(atk, ownersRef.current).filter((id) => id !== cfg.sq);
          const otherAlt = allAlt.filter((id) => ownersRef.current[id].owner !== def);
          const sortForRedirect = (list: number[]) =>
            [...list].sort((a, b) => {
              const aOwn = ownersRef.current[a].owner === def ? 1 : 0;
              const bOwn = ownersRef.current[b].owner === def ? 1 : 0;
              if (aOwn !== bOwn) return aOwn - bOwn; // Başka rakiplerin şehirleri en üste
              const aHoly = holyRef.current.includes(a) ? 1 : 0;
              const bHoly = holyRef.current.includes(b) ? 1 : 0;
              return aHoly - bHoly;
            });
          const altCities =
            card.id === "tepki-arcura-kahkahasi" || card.id === "tepki-fitne-atesi"
              ? otherAlt.length > 0
                ? sortForRedirect(otherAlt)
                : sortForRedirect(allAlt)
              : sortForRedirect(allAlt);
          if (altCities.length > 0) {
            openModal({
              kind: "luraRedirectPick",
              cfg: { ...cfg, defCardsUsed: cfg.defCardsUsed + 1 },
              cardName: card.name,
              altCities,
            });
            return;
          }
          announceBlocked(`🎭 ${playersRef.current[def].name} “${card.name}” oynadı — başka hedef kalmadığı için akın iptal!`);
          return;
        }
        if (card.id === "yeni-sazakan") {
          addLog(`🌪️ Sazakan (Bulut Ejderi)! ${boardData[cfg.sq].name} üzerindeki Kale savunma bonusları bu savaşta yok sayıldı!`);
          enterDuelEngine({ ...cfg, kale: false, defCardsUsed: cfg.defCardsUsed + 1 });
          return;
        }

        const eff = getEffect(card, "akin_iptal");
        const blockText = `${playersRef.current[def].name} “${card.name}” kartını oynayarak ${boardData[cfg.sq].name} akınını iptal etti!`;
        addLog(blockText);
        stageCard(def, card.id, "reaction", 5000, blockText);
        triggerBattleBanner(cfg, false, "İPTAL EDİLDİ", blockText, { playerId: def, cardId: card.id });

        if (eff?.saldiran_sira_kaybi) {
          updatePlayers((ps) =>
            ps.map((p, i) => (i === atk ? { ...p, skipTurns: p.skipTurns + Number(eff.saldiran_sira_kaybi) } : p)),
          );
          addLog(`${playersRef.current[atk].name} Kara Kış nedeniyle bir sonraki sırasını kaybetti!`);
        } else if (eff?.kendine_kart) {
          const drawn = drawCards(def, Number(eff.kendine_kart));
          addLog(`${playersRef.current[def].name} +${drawn.length} kart çekti.`);
          if (drawn.includes("kendi-bol-ve-yonet") && bolVeYonetContRef.current) {
            bolVeYonetContRef.current = finishInterruptedAkin;
            return;
          }
        } else if (eff?.saldiran_kart_at && playersRef.current[atk].hand.length > 0) {
          discardContRef.current = finishInterruptedAkin;
          openModal({
            kind: "discardPick",
            targetPlayer: atk,
            count: Number(eff.saldiran_kart_at),
            reason: "Şamanın Gözü: çöpe atacağın kartı seç",
          });
          return;
        } else if (eff?.saldiran_oder) {
          const amt = Number(eff.saldiran_oder);
          const paid = Math.min(amt, playersRef.current[atk].soldiers);
          addToBank(paid);
          updatePlayers((ps) => ps.map((p, i) => (i === atk ? { ...p, soldiers: p.soldiers - paid } : p)));
          addLog(`${playersRef.current[atk].name} bankaya ${paid} Asker ödedi.`);
        }

        finishInterruptedAkin();
      },
      () => {
        enterDuelEngine({ ...cfg, defCardsUsed: cfg.defCardsUsed + 1 });
      },
      cfg.forbidRedX,
    );
  }

  function enterDuelEngine(cfg: DuelConfig) {
    const card = cfg.cardId ? cardById(cfg.cardId) : undefined;
    if (card && hasEffect(card, "aclik_oyunlari")) {
      openModal({
        kind: "wendigo",
        cfg,
        step: Number(getEffect(card, "aclik_oyunlari")?.adim ?? 50),
        currentActor: "atk",
        burnedAtk: 0,
        burnedDef: 0,
      });
      addLog(`Wendigo (Açlık Oyunları)! ${playersRef.current[cfg.atk].name} ve ${playersRef.current[cfg.def].name} sırayla 50'şer asker yakacak!`);
      return;
    }

    openModal({ kind: "duel", cfg, rolls: [], intervenedBy: [] });
    addLog(
      `Akın! ${playersRef.current[cfg.atk].name}, ${playersRef.current[cfg.def].name}'in ${boardData[cfg.sq].name} şehrine saldırıyor.${
        cfg.defCardLimit !== null ? ` (Zemberek: Savunan en fazla ${cfg.defCardLimit} kart oynayabilir)` : ""
      }`,
    );
  }

  // ---------- Düello Zarları & Düello İçi Kartlar ----------
  function duelRoll() {
    if (
      modal?.kind !== "duel" ||
      dRolling ||
      modal.rolls.length >= 4 ||
      modal.cerberusDice ||
      modal.bamsiDice ||
      modal.piriPendingRoll ||
      modal.cerenPickFor
    ) {
      return;
    }
    const step = modal.rolls.length;
    const rng = ambientWatchRngRef.current ?? Math.random;
    const v = 1 + Math.floor(rng() * 6);
    setDRolling(true);
    playDiceRoll();
    setDRot((prev) => {
      const base = faceRotation[v];
      return { x: Math.ceil(prev.x / 360) * 360 + 720 + base.x, y: Math.ceil(prev.y / 360) * 360 + 1080 + base.y };
    });
    later(() => {
      setDRolling(false);
      if (step === 3 && modal.cfg.defRollMinMaxMode !== "3pickHigh2" && !modal.defPiriReis) {
        setDuelUnlockAt(Date.now() + 7000);
      }
      setModal((m) => {
        if (!m || m.kind !== "duel") return m;
        const { cfg, rolls } = m;
        if (step === 2 && cfg.atkRollMinMaxMode === "3dropLow") {
          const v3 = 1 + Math.floor(rng() * 6);
          const all3 = [rolls[0], v, v3];
          const top2Idx = [0, 1, 2].sort((a, b) => all3[b] - all3[a]).slice(0, 2);
          addLog(`⚔️ Bamsı Beyrek 3 zar attı: [${all3.join(", ")}] — en düşüğünü atmak için 2 zar seç!`);
          return { ...m, bamsiDice: all3, bamsiPicked: top2Idx };
        }
        if (step === 3 && cfg.defRollMinMaxMode === "3pickHigh2") {
          const v3 = 1 + Math.floor(rng() * 6);
          const all3 = [rolls[1], v, v3];
          const top2Idx = [0, 1, 2].sort((a, b) => all3[b] - all3[a]).slice(0, 2);
          const src = m.defThreeDiceSource ?? (cfg.defCounterAkinOnWin ? "alparslan" : "cerberus");
          addLog(
            src === "alparslan"
              ? `🦁 Sultan Alparslan'ın Pususu 3 zar attı: [${all3.join(", ")}] — 2 zar seç!`
              : `🐺 Cerberus 3 zar attı: [${all3.join(", ")}] — 2 zar seç!`,
          );
          return { ...m, cerberusDice: all3, cerberusPicked: top2Idx, defThreeDiceSource: src };
        }
        if (step === 3 && cfg.defRollMinMaxMode === "2pickHigh") {
          const extra = 1 + Math.floor(rng() * 6);
          const chosen = Math.max(v, extra);
          addLog(`🛡️ Alparslan'ın Pususu (${v} / ${extra}) → yüksek zar ${chosen} seçildi`);
          return { ...m, rolls: [...rolls, chosen] };
        }
        if (step === 3 && cfg.defRollMinMaxMode === "2pickLow") {
          const extra = 1 + Math.floor(rng() * 6);
          const chosen = Math.min(v, extra);
          addLog(`😴 Şeb Hun (${v} / ${extra}) → düşük zar ${chosen} kabul edildi`);
          return { ...m, rolls: [...rolls, chosen] };
        }
        if ((step === 0 || step === 2) && m.atkPiriReis) {
          return { ...m, piriPendingRoll: { actor: "atk", step, val: v } };
        }
        if ((step === 1 || step === 3) && m.defPiriReis) {
          return { ...m, piriPendingRoll: { actor: "def", step, val: v } };
        }
        return { ...m, rolls: [...rolls, v] };
      });
    }, ROLL_MS);
  }

  function playDuelSpecialCard(actor: number, cardIdx: number) {
    if (modal?.kind !== "duel") return;
    const duelSnapshot = modal;
    const { cfg, rolls } = duelSnapshot;
    const cid = playersRef.current[actor].hand[cardIdx];
    const card = cardById(cid);
    if (!card) return;

    const isDef = actor === cfg.def;
    if (!isDef && cfg.forbidAtkCards) return;
    if (!isDef && cfg.forbidAtkAfterDice && rolls.length === 4) return;
    if (isDef && cfg.forbidDefAfterDice && rolls.length === 4) return;
    if (isDef && cfg.forbidDefDiceCards) return;
    if (isDef && cfg.defCardLimit !== null && cfg.defCardsUsed >= cfg.defCardLimit) return;

    // Tuğrul Bey: kendi zarlarını yeniden at (Saldıran veya Savunan)
    if (
      cid === "yeni-tugrul-bey" &&
      rolls.length === 4 &&
      ((actor === cfg.atk && !duelSnapshot.atkRerolled) || (actor === cfg.def && !duelSnapshot.defRerolled))
    ) {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const r1 = 1 + Math.floor(Math.random() * 6);
        const r2 = 1 + Math.floor(Math.random() * 6);
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        addLog(`🦅 Tuğrul Bey! ${playersRef.current[actor].name} zarlarını yeniden attı: ${r1} + ${r2}!`);
        if (actor === prev.cfg.atk) {
          setModal({ ...prev, rolls: [r1, prev.rolls[1], r2, prev.rolls[3]], atkRerolled: true });
        } else {
          setModal({
            ...prev,
            rolls: [prev.rolls[0], r1, prev.rolls[2], r2],
            defRerolled: true,
            cfg: { ...prev.cfg, defCardsUsed: prev.cfg.defCardsUsed + 1 },
          });
        }
        setPhase("modal");
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Ceren Taktiği: attığı zarın birini tam ters yüzüne çevir (7 - v) — Saldıran veya Savunan, 1. zardan hemen sonra veya 2 zar sonrası
    if (
      cid === "yeni-ceren-taktigi" &&
      ((actor === cfg.atk && rolls.length >= 1 && !duelSnapshot.atkFlipped) ||
        (actor === cfg.def && rolls.length >= 2 && !duelSnapshot.defFlipped))
    ) {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        if (actor === prev.cfg.atk) {
          if (prev.rolls.length < 3) {
            const oldA1 = prev.rolls[0];
            const newA1 = 7 - oldA1;
            const nextRolls = [...prev.rolls];
            nextRolls[0] = newA1;
            addLog(`🔄 Ceren Taktiği! ${playersRef.current[actor].name} 1. zarını çevirdi: ${oldA1} → ${newA1}!`);
            setModal({ ...prev, rolls: nextRolls, atkFlipped: true });
          } else {
            setModal({ ...prev, cerenPickFor: "atk" });
          }
        } else {
          const nextCfg = { ...prev.cfg, defCardsUsed: prev.cfg.defCardsUsed + 1 };
          if (prev.rolls.length < 4) {
            const oldD1 = prev.rolls[1];
            const newD1 = 7 - oldD1;
            const nextRolls = [...prev.rolls];
            nextRolls[1] = newD1;
            addLog(`🔄 Ceren Taktiği! ${playersRef.current[actor].name} 1. savunma zarını çevirdi: ${oldD1} → ${newD1}!`);
            setModal({ ...prev, cfg: nextCfg, rolls: nextRolls, defFlipped: true });
          } else {
            setModal({ ...prev, cfg: nextCfg, cerenPickFor: "def" });
          }
        }
        setPhase("modal");
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Piri Reis'in Pusulası: Düelloda zar atmadan önce oyna -> gelen zarın tersini seçebilir
    if (
      cid === "yeni-piri-reis" &&
      ((actor === cfg.atk && rolls.length <= 2 && !duelSnapshot.atkPiriReis) ||
        (actor === cfg.def && rolls.length <= 3 && !duelSnapshot.defPiriReis))
    ) {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        addLog(`🧭 Piri Reis! ${playersRef.current[actor].name} düelloda atacağı zarın tam tersini seçebilecek!`);
        if (actor === prev.cfg.atk) {
          setModal({ ...prev, atkPiriReis: true });
        } else {
          setModal({
            ...prev,
            defPiriReis: true,
            cfg: { ...prev.cfg, defCardsUsed: prev.cfg.defCardsUsed + 1 },
          });
        }
        setPhase("modal");
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Ters Pusat: düşük atan kazanır
    if (cid === "tepki-ters-pusat") {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        addLog(`🔀 Ters Pusat! Bu akında DÜŞÜK zar atan kazanacak!`);
        setModal({
          ...prev,
          cfg: {
            ...prev.cfg,
            reverseWinner: !prev.cfg.reverseWinner,
            defCardsUsed: actor === prev.cfg.def ? prev.cfg.defCardsUsed + 1 : prev.cfg.defCardsUsed,
          },
        });
        setPhase("modal");
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Kürşad'ın Yemini: rakibin askeri >= +500 ise savunan zarı 12 sayılır
    if (
      cid === "savunma-kursad-yemini" &&
      actor === cfg.def &&
      !cfg.defForced12 &&
      playersRef.current[cfg.atk].soldiers >= playersRef.current[cfg.def].soldiers + 500
    ) {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        addLog(`⚔️ Kürşad'ın Yemini! ${playersRef.current[actor].name}'in zarı 12 sayılacak!`);
        setDuelUnlockAt(Date.now() + 7000);
        setModal({
          ...prev,
          cfg: { ...prev.cfg, defForced12: true, defCardsUsed: prev.cfg.defCardsUsed + 1 },
        });
        setPhase("modal");
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Kurt Adam: çift attıysa toplam 12
    if (cid === "yeni-kurt-adam" && actor === cfg.atk && rolls.length === 4 && rolls[0] === rolls[2]) {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        addLog(`🌕 Kurt Adam! Çift zar (${rolls[0]}-${rolls[2]}) 12'ye dönüştü!`);
        setModal({ ...prev, cfg: { ...prev.cfg, atkKurtAdam12: true } });
        setPhase("modal");
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Mohaç Tuzağı: rakip 10+ attıysa akını iptal et & en yakın şehrini boşalt
    if (cid === "savunma-mohac-tuzagi" && actor === cfg.def && rolls.length === 4 && rolls[0] + rolls[2] >= 10) {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        duelTempRef.current = null;
        const ownC = getOwnedCities(cfg.atk, ownersRef.current);
        if (ownC.length > 0) {
          const minD = Math.min(...ownC.map((id) => squareDistance(playersRef.current[cfg.def].position, id)));
          const lostSq = ownC.find((id) => squareDistance(playersRef.current[cfg.def].position, id) === minD)!;
          updateOwners((own) => ({ ...own, [lostSq]: { ...own[lostSq], owner: null, taht: false, kale: false, kaleBonus: 2 } }));
          addLog(`⚡ Mohaç Tuzağı! Akın iptal oldu ve ${playersRef.current[cfg.atk].name}'in ${boardData[lostSq].name} şehri boşa düştü!`);
        } else {
          addLog(`⚡ Mohaç Tuzağı! Akın iptal oldu!`);
        }
        finishInterruptedAkin();
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Lağımcılar / Şahi Topu / Sazakan: Kale bonusunu yok say
    if (cid === "yeni-lagimcilar" || cid === "yeni-sahi-topu" || cid === "yeni-sazakan") {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        addLog(`💥 ${card.name}! Hedef şehrin Kale savunma bonusu yok sayıldı.`);
        setModal({
          ...prev,
          cfg: {
            ...prev.cfg,
            kale: false,
            defCardsUsed: actor === prev.cfg.def ? prev.cfg.defCardsUsed + 1 : prev.cfg.defCardsUsed,
          },
        });
        setPhase("modal");
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Eşitlik: saf eşit 2 zar düellosu
    if (cid === "kendi-esitlik") {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        addLog(`⚖️ Eşitlik! Tüm zar bonus/cezaları sıfırlandı: eşit 2 zar düellosu!`);
        setModal({
          ...prev,
          cfg: {
            ...prev.cfg,
            atkBonus: 0,
            defBonus: 0,
            kale: false,
            atkKurtAdam12: false,
            defForced12: false,
            atkRollMinMaxMode: undefined,
            defRollMinMaxMode: undefined,
            defCardsUsed: actor === prev.cfg.def ? prev.cfg.defCardsUsed + 1 : prev.cfg.defCardsUsed,
          },
        });
        setPhase("modal");
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Albıs: saldıran zar sonrası kart oynayamaz
    if (cid === "yeni-albis") {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        addLog(`👹 Albıs! Saldıran zarlar atıldıktan sonra kart oynayamayacak!`);
        setModal({ ...prev, cfg: { ...prev.cfg, forbidAtkAfterDice: true, defCardsUsed: prev.cfg.defCardsUsed + 1 } });
        setPhase("modal");
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Minotaur: saldıran kart oynayamaz; kale yoksa savunana +2
    if (cid === "yeni-minotaur") {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        const extra = prev.cfg.kale ? 0 : 2;
        addLog(`🐂 Minotaur! Saldıran bu savaşta kart oynayamaz${extra ? " (+2 Kale Yok Savunma)" : ""}!`);
        setModal({
          ...prev,
          cfg: {
            ...prev.cfg,
            forbidAtkCards: true,
            defBonus: prev.cfg.defBonus + extra,
            defCardsUsed: prev.cfg.defCardsUsed + 1,
          },
        });
        setPhase("modal");
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Gulyabani: saldıran 200 Korku Bedeli ödemezse akın iptal
    if (cid === "yeni-gulyabani") {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        if (playersRef.current[prev.cfg.atk].soldiers < 200) {
          addLog(`👻 Gulyabani! ${playersRef.current[prev.cfg.atk].name} 200 Asker ödeyemedi; akın iptal oldu!`);
          finishInterruptedAkin();
          return;
        }
        openModal({ kind: "gulyabaniOffer", duel: prev, cardIdx });
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Öcü: korku testi (savunan 1 kart atar veya -2 zar yer)
    if (cid === "yeni-ocu") {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        if (playersRef.current[prev.cfg.def].hand.length === 0) {
          addLog(`👁️ Öcü! ${playersRef.current[prev.cfg.def].name}'in eli boş olduğundan zarına −2 uygulandı!`);
          setModal({ ...prev, cfg: { ...prev.cfg, defBonus: prev.cfg.defBonus - 2 } });
          setPhase("modal");
          return;
        }
        openModal({ kind: "ocuFearTest", duel: prev, cardIdx });
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Cerberus: düello içinde 3 zar atıp 2'sini seç
    if (cid === "yeni-cerberus" && actor === cfg.def && rolls.length <= 3 && !duelSnapshot.cerberusDice) {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        addLog(`🐺 Cerberus uyandı: Savunan 3 zar atıp en yüksek 2'sini seçecek!`);
        setModal({
          ...prev,
          defThreeDiceSource: "cerberus",
          cfg: { ...prev.cfg, defRollMinMaxMode: "3pickHigh2", defCardsUsed: prev.cfg.defCardsUsed + 1 },
        });
        setPhase("modal");
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Bamsı Beyrek: 3 zar atıp 2 tanesini seç (en düşük atılır), kaybederse ceza 400
    if (cid === "yeni-bamsi-beyrek" && actor === cfg.atk && !duelSnapshot.bamsiDice && cfg.atkRollMinMaxMode !== "3dropLow") {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        const nextCfg = { ...prev.cfg, atkRollMinMaxMode: "3dropLow" as const, losePenaltyAmount: 400, losePenaltyToBank: true };
        if (prev.rolls.length >= 3) {
          const v3 = 1 + Math.floor(Math.random() * 6);
          const all3 = [prev.rolls[0], prev.rolls[2], v3];
          const top2Idx = [0, 1, 2].sort((a, b) => all3[b] - all3[a]).slice(0, 2);
          addLog(`⚔️ Bamsı Beyrek 3 zar attı: [${all3.join(", ")}] — en düşüğünü atmak için 2 zar seç!`);
          setModal({ ...prev, cfg: nextCfg, bamsiDice: all3, bamsiPicked: top2Idx });
        } else {
          addLog(`⚔️ Bamsı Beyrek! 3 zar atıp 2'sini seçeceksin (yenilgi cezası 400).`);
          setModal({ ...prev, cfg: nextCfg });
        }
        setPhase("modal");
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Sultan Alparslan'ın Pususu: savunan 3 zar atıp yüksek 2'sini seçer + kazanırsa karşı akın
    if (cid === "yeni-alparslan-pususu" && actor === cfg.def && rolls.length <= 3 && !duelSnapshot.cerberusDice) {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        addLog(`🦁 Sultan Alparslan'ın Pususu! Savunan 3 zar atıp en yüksek 2'sini seçecek ve kazanırsa Karşı Akın başlatacak!`);
        setModal({
          ...prev,
          defThreeDiceSource: prev.defThreeDiceSource ?? "alparslan",
          cfg: { ...prev.cfg, defRollMinMaxMode: "3pickHigh2", defCounterAkinOnWin: true, defCardsUsed: prev.cfg.defCardsUsed + 1 },
        });
        setPhase("modal");
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Yuvha: saldıranın ön destek bonuslarını iptal et
    if (cid === "yeni-yuvha") {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        addLog(`🌊 Yuvha! Saldıranın destek bonusları silindi; saf zarlarla devam!`);
        setModal({
          ...prev,
          cfg: {
            ...prev.cfg,
            atkBonus: 0,
            kale: ownersRef.current[prev.cfg.sq].kale,
            doubleDiceLoot: 0,
            winBankBonus: 0,
            defCardsUsed: prev.cfg.defCardsUsed + 1,
          },
        });
        setPhase("modal");
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Yağma ve Talan: şehri almak yerine 300 Asker çal
    if (cid === "yeni-yagma-ve-talan" && actor === cfg.atk && rolls.length === 4) {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        const loot = Math.min(300, playersRef.current[prev.cfg.def].soldiers);
        updatePlayers((ps) =>
          ps.map((p, i) =>
            i === prev.cfg.atk ? { ...p, soldiers: p.soldiers + loot } : i === prev.cfg.def ? { ...p, soldiers: p.soldiers - loot } : p,
          ),
        );
        addLog(`💰 Yağma ve Talan! ${playersRef.current[prev.cfg.atk].name} şehir yerine ${loot} Asker çaldı!`);
        finishInterruptedAkin();
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Gök Tengri'nin Kudreti: +3 zar, kazanırsa şehir sahipsiz & Taht/Kale yıkılır
    if (cid === "ekn-gok-tengri-kudreti" && actor === cfg.atk) {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        addLog(`⚡ Gök Tengri'nin Kudreti (+3 zar)! Kazanılırsa şehir sahipsiz kalacak.`);
        setModal({ ...prev, cfg: { ...prev.cfg, atkBonus: prev.cfg.atkBonus + 3, winEmptyCity: true } });
        setPhase("modal");
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Cengizhan: kale savunması yok sayılır + 3 zar
    if (cid === "yeni-cengizhan" && actor === cfg.atk) {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        addLog(`🦅 Cengizhan! Kale savunmaları aşıldı ve zarına +3 eklendi!`);
        setModal({ ...prev, cfg: { ...prev.cfg, kale: false, atkBonus: prev.cfg.atkBonus + 3 } });
        setPhase("modal");
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Çelik İrade: zar farkı <= 2 ise savunan kazanır
    if (cid === "yeni-celik-irade" && isDef && rolls.length === 4) {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        addLog(`🛡️ Çelik İrade! Fark 2'yi geçmediği için ${playersRef.current[actor].name} şehri koruyor!`);
        setDuelUnlockAt(Date.now() + 7000);
        setModal({
          ...prev,
          cfg: { ...prev.cfg, defIronWill: true, defCardsUsed: prev.cfg.defCardsUsed + 1 },
        });
        setPhase("modal");
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Milis Kuvvetleri: sunağa ödediğin her 100 asker için +1 (en fazla 3)
    if (cid === "yeni-milis-kuvvetleri" && isDef && rolls.length < 4 && cfg.kale) {
      openModal({ kind: "milisOffer", duel: duelSnapshot, cardIdx });
      return;
    }

    // Hınkır Munkur: +1 savunma bonusu + kaybedince 2x ceza
    if (cid === "yeni-hinkir-munkur" && isDef && rolls.length < 4) {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        addLog(`👹 Hınkır Munkur! Savunmaya +1 eklendi; kaybederse 2x ceza!`);
        setModal({
          ...prev,
          cfg: {
            ...prev.cfg,
            defBonus: prev.cfg.defBonus + 1,
            losePenaltyMultiplier: 2,
            losePenaltyToBank: true,
            defCardsUsed: prev.cfg.defCardsUsed + 1,
          },
        });
        setPhase("modal");
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Ayıhılar: +1 zar ve kazanırsa +100 bankadan
    if (cid === "yeni-ayihilar" && actor === cfg.atk) {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        addLog(`✨ Ayıhılar (+1 zar)! Kazanılırsa bankadan +100 Asker.`);
        setModal({
          ...prev,
          cfg: { ...prev.cfg, atkBonus: prev.cfg.atkBonus + 1, winBankBonus: prev.cfg.winBankBonus + 100 },
        });
        setPhase("modal");
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Şahmeran: kaybedince berabere
    if (cid === "yeni-sahmeran" && rolls.length === 4) {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        duelTempRef.current = null;
        addLog(`🐍 Şahmeran! Savaş berabere ilan edildi; herkes yerinde kaldı.`);
        finishInterruptedAkin();
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Fillerin Yürüyüşü (Timur): kaybederken zarları iptal et & kazan, 250 öde
    if (cid === "etki-timur-fil" && actor === cfg.atk && rolls.length === 4) {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        addLog(`🐘 Fillerin Yürüyüşü (Timur)! Zarlar iptal edildi, akın kazanıldı!`);
        resolveAkinOutcome({ ...prev.cfg, winPayBankOnTake: 250 }, true, "Timur Zaferi");
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Meçkey: kazanınca rakipten 200 Asker çal (kalan askeri koru / sadece zaferde)
    if (cid === "yeni-meckey" && actor === cfg.atk && rolls.length === 4) {
      duelTempRef.current = duelSnapshot;
      playWithReaction(actor, cardIdx, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        addLog(`🩸 Meçkey! ${playersRef.current[actor].name} zafere ek olarak 200 Asker çalacak!`);
        setModal({ ...prev, cfg: { ...prev.cfg, winStealSoldiers: prev.cfg.winStealSoldiers + 200 } });
        setPhase("modal");
      }, () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      });
      return;
    }

    // Standart Zar A / Ağır Kış / Şürele / Demirkıynak / Bükrek / Fatihin Rüyası / Tata Duende
    duelTempRef.current = duelSnapshot;
    playWithReaction(
      actor,
      cardIdx,
      (played) => {
        const deltas = getZarDeltas(played);
        let selfD = deltas.self;
        let enemyD = deltas.enemy;
        if (played.id === "yeni-tata-duende") {
          selfD = 1;
          enemyD = -1;
        }
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        const nextCfg = { ...prev.cfg };
        if (actor === nextCfg.atk) {
          nextCfg.atkBonus += selfD;
          nextCfg.defBonus += enemyD;
        } else {
          nextCfg.defBonus += selfD;
          nextCfg.atkBonus += enemyD;
          nextCfg.defCardsUsed += 1;
        }
        if (played.id === "ekn-kor-eden-kum") {
          nextCfg.onDefWinAtkPayBank = 400;
        }
        addLog(`${playersRef.current[actor].name} düelloda “${played.name}” oynadı!`);
        if (prev.rolls.length === 4) setDuelUnlockAt(Date.now() + 7000);
        setModal({ ...prev, cfg: nextCfg });
        setPhase("modal");
      },
      () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      },
    );
  }

  function startMudahaleCard(actor: number, cardIdx: number) {
    if (modal?.kind !== "duel") return;
    const cid = playersRef.current[actor].hand[cardIdx];
    const card = cardById(cid);
    if (!card) return;

    if (cid === "yeni-neme") {
      duelTempRef.current = modal;
      playWithReaction(
        actor,
        cardIdx,
        () => {
          const prev = duelTempRef.current!;
          duelTempRef.current = null;
          updatePlayers((ps) =>
            ps.map((p, i) =>
              i === prev.cfg.atk || i === prev.cfg.def ? { ...p, noCardPlayTurns: Math.max(p.noCardPlayTurns, 1) } : p,
            ),
          );
          addLog(`🌑 Neme (Görünmez El)! Düellodaki kart özellikleri iptal edildi; rakipler bu tur kart kullanamayacak!`);
          setModal({
            ...prev,
            intervenedBy: [...prev.intervenedBy, actor],
            cfg: {
              ...prev.cfg,
              atkBonus: 0,
              defBonus: 0,
              atkKurtAdam12: false,
              defForced12: false,
              reverseWinner: false,
              forbidAtkCards: true,
              forbidDefDiceCards: true,
            },
          });
          setPhase("modal");
        },
        () => {
          const prev = duelTempRef.current!;
          duelTempRef.current = null;
          setModal(prev);
          setPhase("modal");
        },
      );
      return;
    }

    if (cid === "yeni-kiralik-kiliclar") {
      openModal({ kind: "kiralikOffer", duel: modal, cardIdx, actor });
      return;
    }

    const rakipEff = getEffect(card, "zar_rakip");
    if (rakipEff?.hedef_saldiran) {
      applyMudahaleEffect(actor, cardIdx, modal, "def");
      return;
    }
    if (rakipEff?.hedef_savunan) {
      applyMudahaleEffect(actor, cardIdx, modal, "atk");
      return;
    }

    openModal({ kind: "mudahaleSide", actor, cardIdx, cardId: cid, duel: modal });
  }

  function applyMudahaleEffect(
    actor: number,
    cardIdx: number,
    duelSnapshot: DuelModal,
    targetSide: "atk" | "def",
    deltaOverride?: number,
  ) {
    duelTempRef.current = duelSnapshot;
    playWithReaction(
      actor,
      cardIdx,
      (card) => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        const nextCfg = { ...prev.cfg };
        const destek = getEffect(card, "zar_destek") ?? getEffect(card, "zar_tarafa_ekle");
        const rakip = getEffect(card, "zar_rakip") ?? getEffect(card, "zar_tarafa_dus");

        if (card.id === "tepki-truva-ati") {
          const amt = deltaOverride ?? 2;
          if (targetSide === "atk") nextCfg.atkBonus += amt;
          else nextCfg.defBonus += amt;
        } else {
          if (destek) {
            const amt = Number(destek.miktar ?? 0);
            if (targetSide === "atk") nextCfg.atkBonus += amt;
            else nextCfg.defBonus += amt;
          }
          if (rakip) {
            const amt = Number(rakip.miktar ?? 0);
            if (rakip.hedef_saldiran) nextCfg.atkBonus += amt;
            else if (rakip.hedef_savunan) nextCfg.defBonus += amt;
            else if (destek) {
              if (targetSide === "atk") nextCfg.defBonus += amt;
              else nextCfg.atkBonus += amt;
            } else {
              if (targetSide === "atk") nextCfg.atkBonus += amt;
              else nextCfg.defBonus += amt;
            }
          }
        }

        addLog(`${playersRef.current[actor].name} savaşa “${card.name}” ile müdahale etti!`);
        setModal({
          ...prev,
          cfg: nextCfg,
          intervenedBy: [...prev.intervenedBy, actor],
        });
        setPhase("modal");
      },
      () => {
        const prev = duelTempRef.current!;
        duelTempRef.current = null;
        setModal(prev);
        setPhase("modal");
      },
    );
  }

  // ---------- Düello & Wendigo Sonuçlandırma ----------
  function finishDuel(m: DuelModal, optOut = false) {
    const { cfg, rolls } = m;
    if (optOut && cfg.atillaOptOut) {
      addLog(`⚔️ Atilla: ${playersRef.current[cfg.atk].name} zar sonucunu beğenmeyip cezasız çekildi.`);
      finishInterruptedAkin();
      return;
    }

    const rawAtk = cfg.atkKurtAdam12 ? 12 : rolls[0] + rolls[2];
    const rawDef = cfg.defForced12 ? 12 : rolls[1] + rolls[3];
    const aTot = rawAtk + cfg.atkBonus;
    const dTot = rawDef + (cfg.kale ? cfg.kaleBonus : 0) + cfg.defBonus;

    // Saka Sistemi: eşitlikte zarları sıfırla ve tekrar at
    if (cfg.repeatOnTie && aTot === dTot) {
      addLog(`⚔️ Saka Sistemi! Zarlar berabere (${aTot} – ${dTot}), taraflar tekrar zar atıyor!`);
      setModal({ ...m, rolls: [] });
      return;
    }

    const doubleDiceHit = cfg.doubleDiceLoot > 0 && rolls[0] === rolls[2];
    let won = doubleDiceHit || (cfg.tieWinsAtk ? aTot >= dTot : aTot > dTot);
    if (cfg.reverseWinner && !doubleDiceHit) {
      won = aTot < dTot;
    }
    if (cfg.defIronWill && !doubleDiceHit && won && aTot - dTot <= 2) {
      won = false;
    }

    if (doubleDiceHit) {
      const loot = Math.min(cfg.doubleDiceLoot, playersRef.current[cfg.def].soldiers);
      updatePlayers((ps) =>
        ps.map((p, i) =>
          i === cfg.atk ? { ...p, soldiers: p.soldiers + loot } : i === cfg.def ? { ...p, soldiers: p.soldiers - loot } : p,
        ),
      );
      addLog(`Yatağan Kılıcı ÇİFT ZAR (${rolls[0]}-${rolls[2]})! ${playersRef.current[cfg.atk].name} ${loot} Asker ganimet aldı!`);
    }

    if (cfg.winFarkPerPoint > 0) {
      const diff = Math.abs(aTot - dTot);
      const amt = diff * cfg.winFarkPerPoint;
      if (won) {
        addToBank(-amt);
        updatePlayers((ps) => ps.map((p, i) => (i === cfg.atk ? { ...p, soldiers: p.soldiers + amt } : p)));
        addLog(`Alp Er Tunga: ${diff} zar farkıyla +${amt} Asker kazandı!`);
      } else if (diff > 0) {
        const pay = Math.min(amt, playersRef.current[cfg.atk].soldiers);
        addToBank(pay);
        updatePlayers((ps) => ps.map((p, i) => (i === cfg.atk ? { ...p, soldiers: p.soldiers - pay } : p)));
        addLog(`Alp Er Tunga: ${diff} zar farkıyla bankaya ${pay} Asker ödedi!`);
      }
    }

    if (cfg.winPargaliEvenChain && won && (rolls[0] + rolls[2]) % 2 === 0) {
      addLog(`🔥 Pargalı'nın Kibri (Çift toplam ${rolls[0] + rolls[2]})! Peş peşe bir akın hakkı daha!`);
      cfg.canRepeatOnWin = true;
    }

    // Akın kaybında savunma tepkileri (Orada Dur, Lagertha, Taktiksel Ricat, Umay Ana, Bigfoot, Gölge Oyunları)
    if (won) {
      const defHand = playersRef.current[cfg.def].hand;
      const isLastCity = getOwnedCities(cfg.def, ownersRef.current).length === 1;
      const loseReactions = defHand.filter(
        (cid) =>
          cid === "savunma-orada-dur" ||
          cid === "savunma-lagertha" ||
          cid === "etki-ricat" ||
          (isLastCity && cid === "etki-umay-ana") ||
          cid === "yeni-bigfoot" ||
          cid === "ekn-golge-oyunlari" ||
          cid === "savunma-yakip-yikma" ||
          cid === "yeni-bilge-kagan-ogudu" ||
          cid === "yeni-ya-istiklal",
      );
      if (
        loseReactions.length > 0 &&
        !cfg.forbidDefClosed &&
        !cfg.ignoreTrapCards &&
        (cfg.defCardLimit === null || cfg.defCardsUsed < cfg.defCardLimit)
      ) {
        akinLoseContRef.current = (saved, savedByCardId) => {
          if (saved) {
            const blockerCardName = savedByCardId ? cardById(savedByCardId)?.name : undefined;
            const note = blockerCardName
              ? `${playersRef.current[cfg.def].name} “${blockerCardName}” kartını oynadı — ${boardData[cfg.sq].name} korundu, akın başarısız!`
              : `${playersRef.current[cfg.def].name} savunma kartıyla şehri korudu!`;
            if (savedByCardId) stageCard(cfg.def, savedByCardId, "reaction", 5000, note);
            triggerBattleBanner(
              cfg,
              false,
              `${aTot} – ${dTot}`,
              note,
              savedByCardId ? { playerId: cfg.def, cardId: savedByCardId } : undefined,
            );
            finishInterruptedAkin();
          } else {
            resolveAkinOutcome(cfg, true, `${aTot} – ${dTot}`);
          }
        };
        openModal({ kind: "akinLoseReaction", cfg, eligible: Array.from(new Set(loseReactions)) });
        return;
      }
    } else if (cfg.atkBonus > 0 && playersRef.current[cfg.def].hand.includes("yikilan-kibir")) {
      openModal({ kind: "yikilanKibirPick", def: cfg.def, atk: cfg.atk, cfg });
      return;
    }

    resolveAkinOutcome(cfg, won, `${aTot} – ${dTot}`);
  }

  function resolveAkinLoseReaction(cfg: DuelConfig, cid: string) {
    const def = cfg.def;
    const atk = cfg.atk;
    const idx = playersRef.current[def].hand.indexOf(cid);
    const cont = akinLoseContRef.current;
    if (idx === -1 || !cont) return;
    akinLoseContRef.current = null;

    playWithReaction(
      def,
      idx,
      () => {
        if (cid === "savunma-lagertha") {
          addLog(`🛡️ Lagertha (Kalkan Duvarı)! Savaş berabere sayıldı; ${boardData[cfg.sq].name} korundu!`);
          cont(true, cid);
          return;
        }
        if (cid === "yeni-ya-istiklal") {
          addLog(`🇹🇷 Ya İstiklal Ya Ölüm! Halk direndi, akın başarısız sayıldı ve ${boardData[cfg.sq].name} korundu!`);
          cont(true, cid);
          return;
        }
        if (cid === "etki-umay-ana") {
          addToBank(-400);
          updatePlayers((ps) => ps.map((p, i) => (i === def ? { ...p, soldiers: p.soldiers + 400 } : p)));
          addLog(`✨ Umay Ana'nın Şefkati! ${playersRef.current[def].name} son şehrini korudu ve bankadan +400 Asker aldı!`);
          cont(true, cid);
          return;
        }
        if (cid === "etki-ricat") {
          const comp = Math.min(200, playersRef.current[atk].soldiers);
          updatePlayers((ps) =>
            ps.map((p, i) =>
              i === atk ? { ...p, soldiers: p.soldiers - comp } : i === def ? { ...p, soldiers: p.soldiers + comp } : p,
            ),
          );
          addLog(`🏃 Taktiksel Ricat! ${playersRef.current[def].name} şehri korudu ve ${comp} Asker tazminat aldı!`);
          cont(true, cid);
          return;
        }
        if (cid === "savunma-yakip-yikma") {
          cfg.noRentOnLoseTurns = 1;
          addLog(`🔥 Yakıp Yıkma! Şehir devredilse bile 1 tur kira alınamayacak!`);
          cont(false);
          return;
        }
        if (cid === "yeni-bilge-kagan-ogudu") {
          const defHand = playersRef.current[def].hand;
          const takeCount = Math.min(2, defHand.length);
          const stolenIndices = shuffle(defHand.map((_, i) => i)).slice(0, takeCount);
          const stolenCards = stolenIndices.map((i) => defHand[i]);
          if (stolenCards.length > 0) {
            const dropSet = new Set(stolenIndices);
            updatePlayers((ps) =>
              ps.map((p, i) =>
                i === def
                  ? { ...p, hand: p.hand.filter((_, j) => !dropSet.has(j)) }
                  : i === atk
                    ? { ...p, hand: [...p.hand, ...stolenCards] }
                    : p,
              ),
            );
          }
          addLog(
            `📜 Bilge Kağan'ın Öğüdü: Şehir korundu, ${playersRef.current[atk].name} savunandan ${stolenCards.length} kart çekti!`,
          );
          cont(true, cid);
          return;
        }
        if (cid === "yeni-bigfoot") {
          const rndSq = Math.floor(Math.random() * BOARD_SIZE);
          updateOwners((own) => ({ ...own, [cfg.sq]: { ...own[cfg.sq], owner: atk, taht: false, kale: false } }));
          updatePlayers((ps) => ps.map((p, i) => (i === def ? { ...p, position: rndSq } : p)));
          addLog(`👣 Bigfoot! ${playersRef.current[def].name} şehri bırakıp ${boardData[rndSq].name} karesine ışınlandı.`);
          const w = checkWin(ownersRef.current, holyRef.current);
          if (w !== null) declareWinner(w);
          else cont(true);
          return;
        }
        if (cid === "savunma-orada-dur") {
          openModal({ kind: "oradaDurPick", cfg });
          return;
        }
        if (cid === "ekn-golge-oyunlari") {
          openModal({ kind: "golgeOyunlariPick", cfg });
        }
      },
      () => cont(false),
      cfg.forbidRedX,
    );
  }

  function stepWendigo(wModal: WendigoModal, action: "burn" | "withdraw") {
    const { cfg, step, currentActor, burnedAtk, burnedDef } = wModal;
    const actorId = currentActor === "atk" ? cfg.atk : cfg.def;

    if (action === "withdraw" || playersRef.current[actorId].soldiers < step) {
      const atkWon = currentActor === "def";
      addLog(`Wendigo: ${playersRef.current[actorId].name} ${action === "withdraw" ? "savaştan çekildi" : "askeri tükendi"}!`);
      resolveAkinOutcome(cfg, atkWon, `Yakılan: ${burnedAtk} – ${burnedDef}`);
      return;
    }

    addToBank(step);
    updatePlayers((ps) => ps.map((p, i) => (i === actorId ? { ...p, soldiers: p.soldiers - step } : p)));
    setModal({
      ...wModal,
      currentActor: currentActor === "atk" ? "def" : "atk",
      burnedAtk: currentActor === "atk" ? burnedAtk + step : burnedAtk,
      burnedDef: currentActor === "def" ? burnedDef + step : burnedDef,
    });
  }

  function resolveAkinOutcome(cfg: DuelConfig, won: boolean, scoreText: string) {
    triggerBattleBanner(cfg, won, scoreText);
    const prev = ownersRef.current[cfg.sq];
    const razed = prev.taht || prev.kale;
    const city = boardData[cfg.sq].name;

    let nextOwners = ownersRef.current;
    if (won) {
      if (cfg.winEmptyCity) {
        nextOwners = updateOwners((own) => ({
          ...own,
          [cfg.sq]: { ...own[cfg.sq], owner: null, taht: false, kale: false, kaleBonus: 2 },
        }));
        addLog(`⚡ ${cardById(cfg.cardId ?? "")?.name}: ${city} sahipsiz kaldı, Taht ve Kale yıkıldı!`);
      } else if (cfg.winReturnToPrevOwner > 0 && prev.prevOwner !== null && prev.prevOwner !== cfg.def) {
        const retOwner = prev.prevOwner;
        const pay = Math.min(cfg.winReturnToPrevOwner, playersRef.current[retOwner].soldiers);
        nextOwners = updateOwners((own) => ({
          ...own,
          [cfg.sq]: { ...own[cfg.sq], owner: retOwner },
        }));
        updatePlayers((ps) =>
          ps.map((p, i) =>
            i === retOwner ? { ...p, soldiers: p.soldiers - pay } : i === cfg.atk ? { ...p, soldiers: p.soldiers + pay } : p,
          ),
        );
        addLog(`🕊️ Enver Paşa: ${city} eski sahibi ${playersRef.current[retOwner].name}'e iade edildi (+${pay} Asker)!`);
      } else if (cfg.compensationInsteadOfCity > 0) {
        const comp = Math.min(cfg.compensationInsteadOfCity, playersRef.current[cfg.def].soldiers);
        updatePlayers((ps) =>
          ps.map((p, i) =>
            i === cfg.atk ? { ...p, soldiers: p.soldiers + comp } : i === cfg.def ? { ...p, soldiers: p.soldiers - comp } : p,
          ),
        );
        addLog(`Kanuni'nin Tuğrası: ${playersRef.current[cfg.atk].name} (${scoreText}) kazandı ve ${comp} Asker tazminat aldı!`);
      } else if (cfg.compensationInsteadOfCity === -1) {
        addLog(`🏹 Bayanay: ${playersRef.current[cfg.atk].name} (${scoreText}) kazandı!`);
      } else {
        nextOwners = updateOwners((own) => ({
          ...own,
          [cfg.sq]: {
            ...own[cfg.sq],
            owner: cfg.atk,
            taht: cfg.winFreeTaht,
            kale: cfg.winFreeKale,
            kaleBonus: 2,
            noRentTurns: Math.max(own[cfg.sq].noRentTurns, cfg.noRentOnLoseTurns),
            lastCapturedRound: roundRef.current,
            prevOwner: prev.owner,
          },
        }));
        triggerFlashSquare(cfg.sq);
        addLog(
          `Akın: ${playersRef.current[cfg.atk].name} ${scoreText} ${playersRef.current[cfg.def].name}. ${city} fethedildi${razed ? "; Taht/Kale yıkıldı" : ""}${cfg.winFreeTaht ? " (+Bedava Taht)" : ""}${cfg.winFreeKale ? " (+Bedava Kale)" : ""}.`,
        );
      }

      // Ölüm Fermanı ödülü
      if (playersRef.current[cfg.def].fermanToken) {
        addToBank(-300);
        updatePlayers((ps) =>
          ps.map((p, i) =>
            i === cfg.atk ? { ...p, soldiers: p.soldiers + 300 } : i === cfg.def ? { ...p, fermanToken: false } : p,
          ),
        );
        addLog(`📜 Ölüm Fermanı tahsil edildi: ${playersRef.current[cfg.atk].name} bankadan +300 Asker aldı!`);
      }

      if (cfg.winPayBankOnTake > 0) {
        const pay = Math.min(cfg.winPayBankOnTake, playersRef.current[cfg.atk].soldiers);
        addToBank(pay);
        updatePlayers((ps) => ps.map((p, i) => (i === cfg.atk ? { ...p, soldiers: p.soldiers - pay } : p)));
      }
      if (cfg.winBankBonus > 0) {
        addToBank(-cfg.winBankBonus);
        updatePlayers((ps) => ps.map((p, i) => (i === cfg.atk ? { ...p, soldiers: p.soldiers + cfg.winBankBonus } : p)));
        addLog(`${playersRef.current[cfg.atk].name} bankadan +${cfg.winBankBonus} Asker ganimet aldı.`);
      }
      if (cfg.winFetihHalfBank) {
        addToBank(-250);
        updatePlayers((ps) => ps.map((p, i) => (i === cfg.atk ? { ...p, soldiers: p.soldiers + 250 } : p)));
        addLog(`Savaş Ganimeti: +250 Asker bankadan alındı.`);
      }
      if (cfg.winKeepCityBonus > 0) {
        addToBank(-cfg.winKeepCityBonus);
        updatePlayers((ps) => ps.map((p, i) => (i === cfg.atk ? { ...p, soldiers: p.soldiers + cfg.winKeepCityBonus } : p)));
        addLog(`${playersRef.current[cfg.atk].name} ordusuna +${cfg.winKeepCityBonus} Asker kattı.`);
      }
      if (cfg.winStealSoldiers > 0) {
        const stolen = Math.min(cfg.winStealSoldiers, playersRef.current[cfg.def].soldiers);
        updatePlayers((ps) =>
          ps.map((p, i) =>
            i === cfg.atk ? { ...p, soldiers: p.soldiers + stolen } : i === cfg.def ? { ...p, soldiers: p.soldiers - stolen } : p,
          ),
        );
        addLog(`${playersRef.current[cfg.atk].name} rakip kasasından ${stolen} Asker çaldı!`);
      }
      if (cfg.winRichestTribute > 0) {
        const activeList = playersRef.current.filter((p) => activeSeatsRef.current[p.id] !== false);
        const maxS = Math.max(...activeList.map((p) => p.soldiers));
        const rich = activeList.find((p) => p.soldiers === maxS && p.id !== cfg.atk);
        if (rich) {
          const trib = Math.min(cfg.winRichestTribute, rich.soldiers);
          updatePlayers((ps) =>
            ps.map((p) => (p.id === rich.id ? { ...p, soldiers: p.soldiers - trib } : p.id === cfg.atk ? { ...p, soldiers: p.soldiers + trib } : p)),
          );
          addLog(`Ubır: En zengin ${rich.name}, ${playersRef.current[cfg.atk].name}'e ${trib} Asker verdi.`);
        }
      }
      if (cfg.winRansom > 0) {
        const r = Math.min(cfg.winRansom, playersRef.current[cfg.def].soldiers);
        updatePlayers((ps) =>
          ps.map((p, i) => (i === cfg.def ? { ...p, soldiers: p.soldiers - r } : i === cfg.atk ? { ...p, soldiers: p.soldiers + r } : p)),
        );
        addLog(`Alp Arslan: ${playersRef.current[cfg.def].name} ${r} Asker esir fidyesi ödedi!`);
      }
      if (cfg.winPunishBoth > 0) {
        const dS = playersRef.current[cfg.def].soldiers;
        const toBank = Math.min(cfg.winPunishBoth, dS);
        const toAtk = Math.min(cfg.winPunishBoth, Math.max(0, dS - toBank));
        addToBank(toBank);
        updatePlayers((ps) =>
          ps.map((p, i) =>
            i === cfg.def ? { ...p, soldiers: p.soldiers - toBank - toAtk } : i === cfg.atk ? { ...p, soldiers: p.soldiers + toAtk } : p,
          ),
        );
        addLog(`Hükümdar Şu: ${playersRef.current[cfg.def].name} bankaya ${toBank} ve ${playersRef.current[cfg.atk].name}'e ${toAtk} ödedi.`);
      }
      if (cfg.stealCardOnWin > 0 && playersRef.current[cfg.def].hand.length > 0) {
        const defHand = playersRef.current[cfg.def].hand;
        const randIdx = Math.floor(Math.random() * defHand.length);
        const stolen = defHand[randIdx];
        updatePlayers((ps) =>
          ps.map((p, i) =>
            i === cfg.def ? { ...p, hand: p.hand.filter((_, j) => j !== randIdx) } : i === cfg.atk ? { ...p, hand: [...p.hand, stolen] } : p,
          ),
        );
        addLog(`Alpamış: ${playersRef.current[cfg.atk].name} rakipten kapalı 1 kart aldı!`);
      }
      if (cfg.winDiscardChoiceFromDef > 0 && playersRef.current[cfg.def].hand.length > 0) {
        const defHand = playersRef.current[cfg.def].hand;
        const indices = shuffle(defHand.map((_, idx) => idx)).slice(0, Math.min(2, defHand.length));
        openModal({ kind: "bayanayPick", atk: cfg.atk, def: cfg.def, revealedIndices: indices });
        return;
      }
    } else {
      nextOwners = updateOwners((own) => ({
        ...own,
        [cfg.sq]: {
          ...own[cfg.sq],
          taht: false,
          kale: false,
          kaleBonus: 2,
          noRentTurns: Math.max(own[cfg.sq].noRentTurns, cfg.noRentOnLoseTurns),
        },
      }));
      addLog(
        `Akın: ${playersRef.current[cfg.atk].name} ${scoreText} ${playersRef.current[cfg.def].name}. ${city} savunuldu${razed ? "; Taht/Kale yıkıldı" : ""}${cfg.noRentOnLoseTurns > 0 ? "; 1 tur kira yok" : ""}.`,
      );
    }

    const finishResolveAfterDef = () => {
      if (!won && cfg.kurtKapaniBonus && cfg.kurtKapaniBonus > 0) {
        const pay = Math.min(cfg.kurtKapaniBonus, playersRef.current[cfg.atk].soldiers);
        updatePlayers((ps) =>
          ps.map((p, i) =>
            i === cfg.atk ? { ...p, soldiers: p.soldiers - pay } : i === cfg.def ? { ...p, soldiers: p.soldiers + pay } : p,
          ),
        );
        addLog(`🪤 Kurt Kapanı: ${playersRef.current[cfg.atk].name}, ${playersRef.current[cfg.def].name}'e ${pay} Asker ödedi!`);
      }

      if (!won && cfg.onDefWinAtkPayBank && cfg.onDefWinAtkPayBank > 0) {
        const pay = Math.min(cfg.onDefWinAtkPayBank, playersRef.current[cfg.atk].soldiers);
        addToBank(pay);
        updatePlayers((ps) => ps.map((p, i) => (i === cfg.atk ? { ...p, soldiers: p.soldiers - pay } : p)));
        addLog(`🌪️ Kör Eden Kum Fırtınası cezası: ${playersRef.current[cfg.atk].name} bankaya ${pay} Asker ödedi!`);
      }

      if (cfg.loseRetreatSquares > 0) {
        const retreated = (playersRef.current[cfg.atk].position - cfg.loseRetreatSquares + BOARD_SIZE) % BOARD_SIZE;
        updatePlayers((ps) => ps.map((p, i) => (i === cfg.atk ? { ...p, position: retreated } : p)));
        addLog(`Abra: ${playersRef.current[cfg.atk].name} 2 kare geri (${boardData[retreated].name}) çekildi.`);
      }

      if (won && cfg.atk === turnRef.current) {
        setLastWonAkin({
          turn: cfg.atk,
          def: cfg.def,
          conquered: cfg.compensationInsteadOfCity === 0 && !cfg.winEmptyCity && cfg.winReturnToPrevOwner === 0,
          usedLoot: false,
          usedBounty: false,
          usedParali: false,
        });
      }

      if (won && cfg.onDefLoseAtkPayBank && cfg.onDefLoseAtkPayBank > 0) {
        const pay = Math.min(cfg.onDefLoseAtkPayBank, playersRef.current[cfg.atk].soldiers);
        addToBank(pay);
        updatePlayers((ps) => ps.map((p, i) => (i === cfg.atk ? { ...p, soldiers: p.soldiers - pay } : p)));
        addLog(`🏹 Turan Taktiği: ${playersRef.current[cfg.atk].name} bankaya ${pay} Asker ödedi!`);
      }

      const w = won ? checkWin(nextOwners, holyRef.current) : null;
      if (w !== null) {
        declareWinner(w);
        return;
      }

      const finishAfterPenalty = () => {
        if (won && cfg.extraRollOnWin) {
          afterRef.current = "roll";
          addLog(`Sipahi: ${playersRef.current[cfg.atk].name} bir kez daha zar atacak!`);
        }

        // Alparslan'ın Pususu: savunan kazandıysa bedava Karşı Akın
        if (!won && cfg.defCounterAkinOnWin && !cfg.ignoreCounterCards) {
          const atkCities = getOwnedCities(cfg.atk, ownersRef.current);
          if (atkCities.length > 0) {
            addLog(`🦁 Sultan Alparslan'ın Pususu! ${playersRef.current[cfg.def].name} Karşı Akın başlatıyor!`);
            openModal({ kind: "akinTarget", mode: "adjacent", actor: cfg.def, allowedCities: atkCities });
            return;
          }
        }

        // Öksökö komşu şehre ücretsiz akın
        if (won && cfg.winAdjacentAttack) {
          const adj = findAdjacentRivalCities(cfg.sq, cfg.atk, ownersRef.current);
          if (adj.length > 0) {
            openModal({ kind: "akinTarget", mode: "adjacent", actor: cfg.atk, allowedCities: adj });
            return;
          }
        }

        // Pargalı / Kan Sarhoşluğu zincirleme akın
        if (won && cfg.canRepeatOnWin) {
          const others = getRivalCities(cfg.atk, ownersRef.current);
          if (others.length > 0) {
            openModal({ kind: "akinTarget", mode: "kanSarhoslugu", actor: cfg.atk, cardId: cfg.cardId });
            return;
          }
        }

        // Sübedey 2. Akın
        if (cfg.subedeyStep === 1 && cfg.cardId) {
          const others = getRivalCities(cfg.atk, ownersRef.current).filter((id) => id !== cfg.sq);
          if (others.length > 0) {
            openModal({
              kind: "akinTarget",
              mode: "subedey2",
              actor: cfg.atk,
              cardId: cfg.cardId,
              excludeCity: cfg.sq,
              subedeyFirstLost: !won,
            });
            return;
          }
          if (!won) {
            const pay = Math.min(250, playersRef.current[cfg.atk].soldiers);
            addToBank(pay);
            updatePlayers((ps) => ps.map((p, i) => (i === cfg.atk ? { ...p, soldiers: p.soldiers - pay } : p)));
            addLog(`Sübedey: ${playersRef.current[cfg.atk].name} tek akın kaybı için bankaya ${pay} Asker ödedi.`);
          }
        }

        if (holy && cfg && won && holyRef.current.includes(cfg.sq) && cfg.compensationInsteadOfCity === 0 && !cfg.winEmptyCity) {
          if (maybeTriggerKutsalIttifak(cfg.atk, nextOwners, () => finishInterruptedAkin())) return;
        }

        const finishFinalAkin = () => finishInterruptedAkin();

        if (won && cfg.compensationInsteadOfCity === 0 && !cfg.winEmptyCity && cfg.winReturnToPrevOwner === 0 && nextOwners[cfg.sq]?.owner === cfg.atk) {
          const banaMi = playersRef.current.find(
            (p) => p.id !== cfg.atk && activeSeatsRef.current[p.id] !== false && p.hand.includes("bana-mi-aldin"),
          );
          if (banaMi) {
            askOptionalCard(
              banaMi.id,
              "bana-mi-aldin",
              "Bana mı Aldın?",
              `${playersRef.current[cfg.atk].name}, ${city} şehrini fethetti! Kartı oynayıp şehri anında kendi üstüne almak ister misin?`,
              (useIt) => {
                if (useIt) {
                  const bIdx = playersRef.current[banaMi.id].hand.indexOf("bana-mi-aldin");
                  if (bIdx !== -1) {
                    playWithReaction(
                      banaMi.id,
                      bIdx,
                      () => {
                        const nextBanaOwners = updateOwners((own) => ({
                          ...own,
                          [cfg.sq]: { ...own[cfg.sq], owner: banaMi.id, lastCapturedRound: roundRef.current, prevOwner: cfg.atk },
                        }));
                        const hijackNote = `${banaMi.name} “Bana mı Aldın?” kartını oynadı → ${city} şehri ${banaMi.name} adlı oyuncuya geçti!`;
                        addLog(`🎭 ${hijackNote}`);
                        stageCard(banaMi.id, "bana-mi-aldin", "reaction", 5000, hijackNote);
                        triggerFlashSquare(cfg.sq);
                        triggerBattleBanner(cfg, true, scoreText, hijackNote, {
                          playerId: banaMi.id,
                          cardId: "bana-mi-aldin",
                          customHeadline: `${city.toUpperCase()} → ${banaMi.name.toUpperCase()} GASP ETTİ!`,
                        });
                        const bw = checkWin(nextBanaOwners, holyRef.current);
                        if (bw !== null) declareWinner(bw);
                        else finishFinalAkin();
                      },
                      finishFinalAkin,
                    );
                    return;
                  }
                }
                finishFinalAkin();
              },
            );
            return;
          }
        }

        finishFinalAkin();
      };

      if (cfg.subedeyStep === 2) {
        const lostCount = (cfg.subedeyFirstLost ? 1 : 0) + (!won ? 1 : 0);
        if (lostCount > 0) {
          const fine = lostCount === 2 ? 700 : 250;
          const paid = Math.min(fine, playersRef.current[cfg.atk].soldiers);
          addToBank(paid);
          updatePlayers((ps) => ps.map((p, i) => (i === cfg.atk ? { ...p, soldiers: p.soldiers - paid } : p)));
          addLog(`Sübedey cezası (${lostCount} kayıp): ${playersRef.current[cfg.atk].name} bankaya ${paid} Asker ödedi.`);
        }
        finishAfterPenalty();
        return;
      }

      if (!won && !cfg.noLosePenalty && cfg.losePenaltyAmount > 0 && cfg.subedeyStep !== 1) {
        const penaltyTotal = cfg.losePenaltyAmount * (cfg.losePenaltyMultiplier ?? 1);
        if (cfg.losePenaltyToBank) {
          const paid = Math.min(effectiveLoss(cfg.atk, penaltyTotal), playersRef.current[cfg.atk].soldiers);
          addToBank(paid);
          updatePlayers((ps) => ps.map((p, i) => (i === cfg.atk ? { ...p, soldiers: p.soldiers - paid } : p)));
          addLog(`${playersRef.current[cfg.atk].name} başarısız akın için bankaya ${paid} Asker ödedi.`);
          checkZeroSoldierRescue(cfg.atk);
          if (winnerRef.current !== null || activeSeatsRef.current[cfg.atk] === false) return;
          finishAfterPenalty();
        } else {
          chargeWithSahteFerman(cfg.atk, cfg.def, penaltyTotal, "Akın cezası", () => {
            if (winnerRef.current !== null || activeSeatsRef.current[cfg.atk] === false) return;
            if (playersRef.current[cfg.atk].hand.includes("tepki-yel-ana-nefesi")) {
              askOptionalCard(
                cfg.atk,
                "tepki-yel-ana-nefesi",
                "Yel Ana'nın Nefesi",
                `Akını kaybedip ${playersRef.current[cfg.def].name}'e akın cezası ödedin! Kartı oynayıp ${playersRef.current[cfg.def].name}'i en yakın Akın meydanına fırlatmak ister misin?`,
                (useIt) => {
                  if (useIt) {
                    const yIdx = playersRef.current[cfg.atk].hand.indexOf("tepki-yel-ana-nefesi");
                    if (yIdx !== -1) {
                      playWithReaction(
                        cfg.atk,
                        yIdx,
                        () => {
                          const akinSquares = boardData.filter((s) => s.type === "akin").map((s) => s.id);
                          const pos = playersRef.current[cfg.def].position;
                          const nearestAkin = akinSquares.reduce((best, sq) =>
                            squareDistance(pos, sq) < squareDistance(pos, best) ? sq : best,
                          );
                          updatePlayers((ps) => ps.map((p, i) => (i === cfg.def ? { ...p, position: nearestAkin } : p)));
                          setHop((h) => h + 1);
                          addLog(
                            `🌪️ Yel Ana'nın Nefesi! ${playersRef.current[cfg.def].name} ${boardData[nearestAkin].name} meydanına fırlatıldı!`,
                          );
                          finishAfterPenalty();
                        },
                        finishAfterPenalty,
                      );
                      return;
                    }
                  }
                  finishAfterPenalty();
                },
              );
              return;
            }
            finishAfterPenalty();
          });
        }
        return;
      }

      finishAfterPenalty();
    };

    if (!won && playersRef.current[cfg.def].hand.includes("etki-kan-dolu-fici")) {
      askOptionalCard(
        cfg.def,
        "etki-kan-dolu-fici",
        "Kan Dolu Fıçı",
        `${boardData[cfg.sq].name} savunmasını kazandın! Saldıranın 400 Asker (150 Banka / 250 Sana) ödemesi için Kan Dolu Fıçı'yı açmak ister misin?`,
        (useIt) => {
          if (useIt) {
            const fIdx = playersRef.current[cfg.def].hand.indexOf("etki-kan-dolu-fici");
            if (fIdx !== -1) {
              playWithReaction(
                cfg.def,
                fIdx,
                () => {
                  const paid = Math.min(400, playersRef.current[cfg.atk].soldiers);
                  const toBank = Math.min(150, paid);
                  const toDef = paid - toBank;
                  addToBank(toBank);
                  updatePlayers((ps) =>
                    ps.map((p, i) =>
                      i === cfg.atk ? { ...p, soldiers: p.soldiers - paid } : i === cfg.def ? { ...p, soldiers: p.soldiers + toDef } : p,
                    ),
                  );
                  cfg.noLosePenalty = true;
                  addLog(`🩸 Kan Dolu Fıçı! ${playersRef.current[cfg.atk].name} ${toBank} bankaya + ${toDef} savunana ödedi!`);
                  finishResolveAfterDef();
                },
                finishResolveAfterDef,
              );
              return;
            }
          }
          finishResolveAfterDef();
        },
      );
      return;
    }

    finishResolveAfterDef();
  }

  function executeBuyCard(pi: number) {
    const pl = playersRef.current[pi];
    if (!pl || pl.soldiers < 100) return;
    if (deckRef.current.length === 0 && graveRef.current.length === 0) return;

    updatePlayers((ps) => ps.map((p, i) => (i === pi ? { ...p, soldiers: p.soldiers - 100 } : p)));
    addToBank(100);
    setBoughtCardThisTurn(true);
    const drawn = drawCards(pi, 1);
    addLog(`📜 ${pl.name} 100 Asker karşılığı ${drawn.length} kart çekti.`);
  }

  function buyCard() {
    if (!handPlayable || boughtCardThisTurn) return;
    const pi = turnRef.current;
    const pl = playersRef.current[pi];
    if (!pl || pl.soldiers < 100) return;
    if (deckRef.current.length === 0 && graveRef.current.length === 0) return;

    if (pl.hand.length >= MAX_HAND) {
      const ret = phase === "roll" ? "roll" : "end";
      afterRef.current = ret;
      openModal({ kind: "handLimit", player: pi, forDraw: true, returnPhase: ret });
      return;
    }

    executeBuyCard(pi);
  }

  function discardFromHand(idx: number) {
    if (!handPlayable) return;
    const pi = turnRef.current;
    const cid = removeCardFromHand(pi, idx);
    if (!cid) return;
    sendToGrave(cid);
    addLog(`🗑️ ${playersRef.current[pi].name} “${cardById(cid)?.name ?? cid}” kartını Kurgan Mezarlığına attı.`);
  }

  // ---------- Sıra Devri ----------
  function endTurn() {
    if (phase !== "end") return;
    const finisher = turn;
    const eligibleRivals = playersRef.current
      .filter((p) => p.id !== finisher && p.hand.includes("akin-yildirim-bayezid") && getRivalCities(p.id, ownersRef.current).length > 0)
      .map((p) => p.id);

    if (eligibleRivals.length > 0) {
      bayezidContRef.current = () => advanceTurnFrom(finisher);
      openModal({ kind: "bayezidReaction", finisher, eligibleRivals });
      return;
    }

    advanceTurnFrom(finisher);
  }

  function triggerBayezid(actorId: number | null) {
    const cont = bayezidContRef.current;
    if (!cont) return;
    if (actorId === null) {
      bayezidContRef.current = null;
      setModal(null);
      cont();
      return;
    }
    const idx = playersRef.current[actorId].hand.indexOf("akin-yildirim-bayezid");
    if (idx === -1) return;
    bayezidContRef.current = null;
    postDuelHookRef.current = cont;
    openModal({ kind: "akinTarget", mode: "bayezid", actor: actorId, cardIdx: idx, cardId: "akin-yildirim-bayezid" });
  }

  function advanceTurnFrom(fromTurn: number) {
    let next = (fromTurn + 1) % playersRef.current.length;
    let nextRound = roundRef.current;

    updatePlayers((ps) =>
      ps.map((p, i) =>
        i === fromTurn
          ? {
              ...p,
              rollBonus: 0,
              piriReisBuff: false,
              paraliAskerBuff: false,
              kizaganBuff: false,
              sahiTopuBuff: false,
              pazarlikDiscount: 0,
              discountThisTurn: 0,
              devsirmeTarget: null,
            }
          : p,
      ),
    );

    if (korKinRef.current && next === korKinRef.current.caster) {
      setKorKinState(null);
    }

    for (let guard = 0; guard < playersRef.current.length; guard++) {
      if (next <= fromTurn && guard === 0) nextRound += 1;

      if (activeSeatsRef.current[next] === false) {
        const prev = next;
        next = (next + 1) % playersRef.current.length;
        if (next <= prev) nextRound += 1;
        if (korKinRef.current && next === korKinRef.current.caster) {
          setKorKinState(null);
        }
        continue;
      }

      updateOwners((own) => {
        const copy = { ...own };
        for (const id of cityIds) {
          if (copy[id].owner === next && (copy[id].vebaTurns > 0 || copy[id].noRentTurns > 0 || copy[id].kacisProtectedTurns > 0)) {
            copy[id] = {
              ...copy[id],
              vebaTurns: Math.max(0, copy[id].vebaTurns - 1),
              noRentTurns: Math.max(0, copy[id].noRentTurns - 1),
              kacisProtectedTurns: Math.max(0, copy[id].kacisProtectedTurns - 1),
            };
          }
        }
        return copy;
      });

      const corCities = cityIds.filter((id) => !ownersRef.current[id].destroyed && ownersRef.current[id].owner === next && ownersRef.current[id].corCursed);
      const corTax = corCities.length * 100;

      // Kilitli kartları aç, antlaşmaları düşür, borçları + Çor tedavisini kontrol et
      const pDebts = playersRef.current[next].debts;
      let collected = 0;
      const remainingDebts = pDebts.filter((d) => {
        if (d.turnsLeft <= 1) {
          collected += d.amount;
          return false;
        }
        return true;
      }).map((d) => ({ ...d, turnsLeft: d.turnsLeft - 1 }));

      updatePlayers((ps) =>
        ps.map((p, i) => {
          if (i !== next) return p;
          const totalBankPay = collected + corTax;
          const paid = Math.min(totalBankPay, p.soldiers);
          if (totalBankPay > 0) {
            addToBank(paid);
            if (collected > 0) addLog(`Hükümdar vadesi doldu: ${p.name} bankaya borç ödedi!`);
            if (corTax > 0) addLog(`☣️ Çor Tedavi Masrafı: ${p.name}, ${corCities.length} hastalıklı şehir için ${Math.min(corTax, p.soldiers)} Asker ödedi!`);
          }
          return {
            ...p,
            soldiers: p.soldiers - paid,
            debts: remainingDebts,
            lockedCards: [],
            discountThisTurn: 0,
            noCardPlayTurns: Math.max(0, p.noCardPlayTurns - 1),
            pacts: p.pacts.map((pc) => ({ ...pc, turnsLeft: pc.turnsLeft - 1 })).filter((pc) => pc.turnsLeft > 0),
          };
        }),
      );

      if (playersRef.current[next].soldiers <= 0) {
        checkZeroSoldierRescue(next);
        if (winnerRef.current !== null) return;
        if (activeSeatsRef.current[next] === false) {
          const prev = next;
          next = (next + 1) % playersRef.current.length;
          if (next <= prev) nextRound += 1;
          if (korKinRef.current && next === korKinRef.current.caster) {
            setKorKinState(null);
          }
          continue;
        }
      }

      if (playersRef.current[next].skipTurns > 0) {
        const skippedName = playersRef.current[next].name;
        updatePlayers((ps) => ps.map((p, i) => (i === next ? { ...p, skipTurns: p.skipTurns - 1 } : p)));
        addLog(`❄️ ${skippedName} sırasını atladı.`);
        const prev = next;
        next = (next + 1) % playersRef.current.length;
        if (next <= prev) nextRound += 1;
        if (korKinRef.current && next === korKinRef.current.caster) {
          setKorKinState(null);
        }
        continue;
      }
      break;
    }

    while (activeSeatsRef.current[next] === false) {
      const prev = next;
      next = (next + 1) % playersRef.current.length;
      if (next <= prev) nextRound += 1;
    }

    setRound(nextRound);
    setTurn(next);
    setLastRollSum(0);
    setBoughtCardThisTurn(false);
    setLastWonAkin(null);
    setTurnSeconds(TURN_TIME_SECONDS);
    aiTurnCardsRef.current = 0;

    // Ayaz Ata buz kontrolü
    if (playersRef.current[next].frozenByAyaz) {
      openModal({ kind: "ayazAtaPay", player: next });
      return;
    }

    setPhase("roll");
  }

  function payDebtEarly(debtIdx: number) {
    if (!handPlayable) return;
    const p = playersRef.current[turn];
    const debt = p.debts[debtIdx];
    if (!debt || p.soldiers < debt.amount) return;
    addToBank(debt.amount);
    updatePlayers((ps) =>
      ps.map((pl, i) =>
        i === turn
          ? { ...pl, soldiers: pl.soldiers - debt.amount, debts: pl.debts.filter((_, di) => di !== debtIdx) }
          : pl,
      ),
    );
    addLog(`${p.name} Hükümdar borcunu (${debt.amount} Asker) erken ödedi.`);
  }

  function newGame(opts?: {
    names?: Record<number, string>;
    avatarIds?: Record<number, string>;
    aiProfileIds?: Record<number, string>;
    activeMap?: Record<number, boolean>;
    aiMap?: Record<number, boolean>;
    initialLog?: string;
    ambientLobby?: AmbientLobbyEntry;
    tutorialHand?: string[];
    tutorialStartTurn?: number;
    tutorialSetup?: boolean;
  }) {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    reactionStackRef.current = [];
    kervanContRef.current = null;
    sahteContRef.current = null;
    discardContRef.current = null;
    bayezidContRef.current = null;
    postDuelHookRef.current = null;
    akinLoseContRef.current = null;
    bolVeYonetContRef.current = null;
    spartacusContRef.current = null;
    sonSahneContRef.current = null;
    akinVsCountRef.current = {};
    aiTurnCardsRef.current = 0;
    aiDuelCardsRef.current = 0;

    const seatMap = opts?.activeMap ?? activeSeatsRef.current;
    const pFresh = freshPlayers().map((p) => {
      const customName = opts?.names?.[p.id];
      const customAvatar = opts?.avatarIds?.[p.id];
      const customAiProfile = opts?.aiProfileIds?.[p.id];
      const isAct = seatMap[p.id] !== false;
      return {
        ...p,
        name: customName ?? playersRef.current[p.id]?.name ?? p.name,
        avatarId: customAvatar ?? playersRef.current[p.id]?.avatarId ?? p.avatarId,
        aiProfileId: customAiProfile ?? playersRef.current[p.id]?.aiProfileId ?? p.aiProfileId,
        position: isAct ? 0 : -1,
        soldiers: isAct ? p.soldiers : 0,
        hand: isAct ? p.hand : [],
      };
    });
    const oFresh = freshOwners();
    const amb = opts?.ambientLobby;
    let hFresh: number[];
    if (amb) {
      const hRng = createAmbientRng((amb.seed ^ 0x51f29d1) >>> 0);
      const hPool = [...cityIds];
      for (let i = hPool.length - 1; i > 0; i--) {
        const j = Math.floor(hRng() * (i + 1));
        [hPool[i], hPool[j]] = [hPool[j], hPool[i]];
      }
      hFresh = hPool.slice(0, HOLY_COUNT).sort((a, b) => a - b);
      ambientWatchRngRef.current = createAmbientRng((amb.seed ^ ((amb.matchRound + 1) * 0x85ebca6b)) >>> 0);
    } else {
      hFresh = pickHoly();
      ambientWatchRngRef.current = null;
    }
    playersRef.current = pFresh;
    ownersRef.current = oFresh;
    holyRef.current = hFresh;
    bankRef.current = 3000;

    if (opts?.activeMap) {
      activeSeatsRef.current = opts.activeMap;
      setActiveSeats(opts.activeMap);
    }
    if (opts?.aiMap) {
      setAiPlayers(opts.aiMap);
    }

    const firstTurn = [0, 1, 2, 3].find((s) => seatMap[s] !== false) ?? 0;

    if (amb) {
      const dRng = createAmbientRng((amb.seed ^ 0x9e3779b9) >>> 0);
      const dPool = ALL_CARDS.map((c) => c.id);
      for (let i = dPool.length - 1; i > 0; i--) {
        const j = Math.floor(dRng() * (i + 1));
        [dPool[i], dPool[j]] = [dPool[j], dPool[i]];
      }
      deckRef.current = dPool;
    } else {
      deckRef.current = buildDeck(1);
    }
    graveRef.current = [];

    let initRound = 1;
    let initBank = 3000;
    let initTurn = firstTurn;
    let initLogs: string[] = [opts?.initialLog ?? "Yeni sefer başlıyor."];

    if (opts?.ambientLobby) {
      const snap = applyAmbientMatchStageSnapshot(opts.ambientLobby, pFresh, oFresh, hFresh, deckRef.current);
      initRound = snap.round;
      initBank = snap.bankPool;
      initTurn = snap.turn;
      bankRef.current = initBank;
      initLogs = [...snap.logs, opts?.initialLog ?? "Canlı maç izleniyor."];
    } else if (opts?.tutorialHand && typeof opts.tutorialStartTurn === "number") {
      const targetP = pFresh[opts.tutorialStartTurn];
      if (targetP) {
        targetP.hand = [...opts.tutorialHand];
      }
      if (opts.tutorialSetup) {
        const normalPool = cityIds.filter((id) => !hFresh.includes(id));
        if (hFresh[0] !== undefined) oFresh[hFresh[0]].owner = opts.tutorialStartTurn;
        if (normalPool[1] !== undefined) oFresh[normalPool[1]].owner = opts.tutorialStartTurn;
        if (normalPool[2] !== undefined) oFresh[normalPool[2]].owner = opts.tutorialStartTurn;
        if (hFresh[1] !== undefined) oFresh[hFresh[1]].owner = 0;
        if (normalPool[0] !== undefined) oFresh[normalPool[0]].owner = 0;
      }
      initTurn = opts.tutorialStartTurn;
    }

    setPlayers(pFresh);
    setOwners(oFresh);
    setHoly(hFresh);
    setBankPool(initBank);
    syncPiles();
    afterRef.current = "end";
    setTurn(initTurn);
    setRound(initRound);
    setLastRollSum(0);
    setKorKinState(null);
    setKervanAmbushOwner(null);
    setBoughtCardThisTurn(false);
    setLastWonAkin(null);
    setStagedCards([]);
    setCardHold(false);
    setPreviewCardId(null);
    setBattleBanner(null);
    setDismissedBannerId(null);
    optionalOfferContRef.current = null;
    setDuelUnlockAt(0);
    setPhase("roll");
    setModal(null);
    setWinner(null);
    setStayAsEliminatedViewer(false);
    setDRolling(false);
    setHop(0);
    setTurnSeconds(TURN_TIME_SECONDS);
    setLog(initLogs.map((text) => ({ id: ++logId.current, text })));
  }

  // ---------- Modal Yardımcıları ----------
  const cityBtn = (id: number, onClick: () => void, disabled = false, selected = false, extra = "", mpAct?: string) => {
    const c = owners[id];
    if (mpAct) mpModalActsRef.current[mpAct] = onClick;
    return (
      <button
        key={id}
        type="button"
        className={`btn-rune btn-city ${selected ? "btn-selected" : ""}`}
        data-mp-act={mpAct}
        onClick={onClick}
        disabled={disabled}
      >
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ background: c.owner === null ? "transparent" : players[c.owner].color, border: "1px solid var(--gold-dim)" }}
        />
        <span className="truncate">{boardData[id].name}</span>
        {extra && <span className="text-[0.65rem] opacity-75">{extra}</span>}
        {holy.includes(id) && <Star className="h-3 w-3 shrink-0 fill-gold text-gold" />}
        {c.taht && <Crown className="h-3 w-3 shrink-0 text-gold" />}
        {c.kale && <Shield className="h-3 w-3 shrink-0 text-gold" />}
      </button>
    );
  };

  const playerBtn = (id: number, onClick: () => void, selected = false, extra = "", mpAct?: string) => {
    if (mpAct) mpModalActsRef.current[mpAct] = onClick;
    return (
      <button
        key={id}
        type="button"
        className={`btn-rune btn-city ${selected ? "btn-selected" : ""}`}
        data-mp-act={mpAct}
        onClick={onClick}
      >
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: players[id].color, border: "1px solid var(--gold-dim)" }} />
        <span className="truncate">{players[id].name}</span>
        {extra && <span className="text-[0.7rem] opacity-70">{extra}</span>}
      </button>
    );
  };

  const isSeatAllowedInModal = (m: Modal | null, curTurn: number, seat: number, actKey?: string): boolean => {
    if (!m) return false;
    switch (m.kind) {
      case "ayazAtaPay":
        return seat === m.player;
      case "bolVeYonetSplit":
        return seat === m.caster;
      case "cardReaction":
        if (actKey?.startsWith("react-pass-")) return seat === Number(actKey.slice("react-pass-".length)) && m.eligibleRivals.includes(seat);
        if (actKey?.startsWith("react-") && actKey !== "react-pass") {
          const rid = Number(actKey.split("-")[1]);
          if (!Number.isNaN(rid)) return seat === rid && m.eligibleRivals.includes(seat);
        }
        return m.eligibleRivals.includes(seat);
      case "kervanReaction":
        if (actKey === "kervan-ipek") return seat === m.earner;
        if (actKey?.startsWith("kervan-take-")) return seat === Number(actKey.slice("kervan-take-".length));
        return seat === m.earner || m.eligibleRivals.includes(seat);
      case "sahteFermanReaction":
        return seat === m.payer;
      case "akinCancelReaction":
      case "akinLoseReaction":
      case "oradaDurPick":
      case "golgeOyunlariPick":
      case "hirtikOffer":
      case "yikilanKibirPick":
        return seat === m.cfg.def;
      case "buminHibe":
        return seat === m.asked[m.currentIdx];
      case "bayezidReaction":
        return m.eligibleRivals.includes(seat);
      case "discardPick":
        return seat === m.targetPlayer;
      case "handLimit":
        return seat === m.player;
      case "ocuFearTest":
        return seat === m.duel.cfg.def;
      case "gulyabaniOffer":
        return seat === m.duel.cfg.atk;
      case "sonSahneOffer":
      case "mudahaleSide":
      case "optionalCardOffer":
      case "kiralikOffer":
        return seat === m.actor;
      case "milisOffer":
        return seat === m.duel.cfg.def;
      case "rolloOffer":
        return seat === m.visitor;
      case "spartacusReaction":
        if (actKey?.startsWith("spartacus-use-")) return seat === Number(actKey.slice("spartacus-use-".length)) && m.holders.includes(seat);
        if (actKey?.startsWith("spartacus-pass-")) return seat === Number(actKey.slice("spartacus-pass-".length)) && m.holders.includes(seat);
        return m.holders.includes(seat);
      case "kutsalIttifakOffer":
        return m.holders.includes(seat);
      case "bayanayPick":
        return seat === m.atk;
      case "luraRedirectPick":
        return seat === m.cfg.def;
      case "mergenPick":
        return seat === m.caster;
      case "gumusAkceRedirect":
        return seat === m.victim;
      case "kanKardesligiAsk":
        return seat === m.target;
      case "akinTarget":
        return seat === m.actor;
      case "wendigo":
        return seat === (m.currentActor === "atk" ? m.cfg.atk : m.cfg.def);
      case "duel": {
        const curR = m.rolls.length === 0 || m.rolls.length === 2 ? m.cfg.atk : m.cfg.def;
        if (!actKey) return seat === m.cfg.atk || seat === m.cfg.def || seat === curR;
        if (actKey === "duel-roll") return seat === curR;
        if (actKey.startsWith("duel-atk-") || actKey === "duel-retry" || actKey === "duel-atilla") return seat === m.cfg.atk;
        if (actKey.startsWith("duel-def-")) return seat === m.cfg.def;
        if (actKey.startsWith("duel-mid-")) return Number(actKey.split("-")[2]) === seat;
        if (actKey.startsWith("duel-piri-")) return m.piriPendingRoll ? seat === (m.piriPendingRoll.actor === "atk" ? m.cfg.atk : m.cfg.def) : false;
        if (actKey.startsWith("duel-ceren-")) return m.cerenPickFor ? seat === (m.cerenPickFor === "atk" ? m.cfg.atk : m.cfg.def) : false;
        if (actKey.startsWith("duel-bamsi-")) return seat === m.cfg.atk;
        if (actKey.startsWith("duel-cerberus-")) return seat === m.cfg.def;
        if (actKey === "duel-finish") {
          return (
            seat === m.cfg.atk ||
            seat === m.cfg.def ||
            (Boolean(aiPlayers[m.cfg.atk]) && Boolean(aiPlayers[m.cfg.def]) && !aiPlayers[seat])
          );
        }
        return seat === m.cfg.atk || seat === m.cfg.def;
      }
      default:
        return seat === curTurn;
    }
  };

  const broke = active.soldiers < CONQUER_COST;

  const isMultiplayer = mpRole !== "solo";
  const isAmbientWatch = ambientRoomCode !== null && mpRole === "solo";
  const isSpectator = mpRole === "spectator" || isAmbientWatch;
  const myOwnSeatId = isMultiplayer ? mpSeat : (!aiPlayers[3] || activeSeats[3] === false ? 3 : -1);
  const amEliminated =
    myOwnSeatId >= 0 && activeSeats[myOwnSeatId] === false && winner === null && !showHome && !lobbyOpen;
  const isViewerOnly = isSpectator || amEliminated;
  const canControlSeat = (seatId: number) =>
    !isViewerOnly && !aiPlayers[seatId] && (!isMultiplayer || seatId === mpSeat);

  function renderModal() {
    mpModalActsRef.current = {};
    if (!modal || modal.kind === "catalog" || modal.kind === "graveyardView") return null;

    const mpBtn = (key: string, fn: () => void) => {
      mpModalActsRef.current[key] = fn;
      return fn;
    };

    if (modal.kind === "ayazAtaPay") {
      const p = players[modal.player];
      const payAyazAct = mpBtn("ayaz-pay", () => {
        if (playersRef.current[modal.player].soldiers < 150) return;
        addToBank(150);
        updatePlayers((ps) =>
          ps.map((pl, i) => (i === modal.player ? { ...pl, soldiers: pl.soldiers - 150, frozenByAyaz: false } : pl)),
        );
        addLog(`🧊 ${p.name} 150 Asker ödeyip buzları kırdı!`);
        setModal(null);
        setPhase("roll");
      });
      const passAyazAct = mpBtn("ayaz-pass", () => {
        updatePlayers((ps) => ps.map((pl, i) => (i === modal.player ? { ...pl, frozenByAyaz: false } : pl)));
        addLog(`🧊 ${p.name} buzları kırmadı ve turunu kaybetti.`);
        setModal(null);
        advanceTurnFrom(modal.player);
      });
      const canSee = canControlSeat(modal.player);
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Ayaz Ata">
          <h2 className="font-display text-lg tracking-widest text-gold">Ayaz Ata · Buzul Nefesi</h2>
          <p className="text-xs text-parchment">{p.name} donmuş durumda! Buzu kırmak için bankaya 150 Asker öde:</p>
          {!canSee ? (
            <p className="text-xs italic text-muted-foreground">⏳ {p.name} karar veriyor...</p>
          ) : (
            <div className="flex gap-3">
              <button
                type="button"
                className="btn-rune"
                data-mp-act="ayaz-pay"
                disabled={p.soldiers < 150}
                onClick={payAyazAct}
              >
                150 Asker Öde (Oyna)
              </button>
              <button
                type="button"
                className="btn-rune btn-blood"
                data-mp-act="ayaz-pass"
                onClick={passAyazAct}
              >
                Pas Geç (Turu Kaybet)
              </button>
            </div>
          )}
        </div>
      );
    }

    if (modal.kind === "bolVeYonetSplit") {
      const candidates = players.filter((p) => p.id !== modal.caster && activeSeats[p.id] !== false);
      candidates.forEach((p) => {
        mpBtn(`bol-pick-${p.id}`, () => {
          updatePlayers((ps) => ps.map((pl, i) => (i === p.id ? { ...pl, soldiers: pl.soldiers + modal.half } : pl)));
          addLog(`⚖️ Böl ve Yönet: ${p.name} diğer yarıyı (+${modal.half} Asker) aldı!`);
          const c = bolVeYonetContRef.current;
          bolVeYonetContRef.current = null;
          if (c) c();
        });
      });
      const canSee = canControlSeat(modal.caster);
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Böl ve Yönet">
          <h2 className="font-display text-lg tracking-widest text-gold">Böl ve Yönet</h2>
          <p className="text-xs text-parchment">Bankadaki diğer yarıyı (+{modal.half} Asker) vereceğin oyuncuyu seç:</p>
          {!canSee ? (
            <p className="text-xs italic text-muted-foreground">⏳ {players[modal.caster].name} karar veriyor...</p>
          ) : (
            <div className="flex flex-wrap justify-center gap-2">
              {candidates.map((p) =>
                playerBtn(
                  p.id,
                  mpModalActsRef.current[`bol-pick-${p.id}`],
                  false,
                  "",
                  `bol-pick-${p.id}`,
                ),
              )}
            </div>
          )}
        </div>
      );
    }

    if (modal.kind === "optionalCardOffer") {
      const c = cardById(modal.cardId);
      const useAct = mpBtn("opt-use", () => {
        const cont = optionalOfferContRef.current;
        optionalOfferContRef.current = null;
        setModal(null);
        if (cont) cont(true);
      });
      const passAct = mpBtn("opt-pass", () => {
        const cont = optionalOfferContRef.current;
        optionalOfferContRef.current = null;
        setModal(null);
        if (cont) cont(false);
      });
      const canSee = canControlSeat(modal.actor);
      if (!canSee) {
        return (
          <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Tepki Kararı">
            <h2 className="font-display text-lg tracking-widest text-gold">Bekleniyor</h2>
            <p className="text-xs italic text-muted-foreground">⏳ Diğer oyuncular karar veriyor...</p>
          </div>
        );
      }
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label={modal.title}>
          <h2 className="font-display text-lg tracking-widest text-gold">{modal.title}</h2>
          {c && <FaceUpCard card={c} variant="stage" glow="crimson" />}
          <p className="text-center text-xs text-parchment">{modal.text}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" className="btn-rune" data-mp-act="opt-use" onClick={useAct}>
              Kullan
            </button>
            <button type="button" className="btn-rune btn-blood" data-mp-act="opt-pass" onClick={passAct}>
              Pas Geç (Sakla)
            </button>
          </div>
        </div>
      );
    }

    if (modal.kind === "cardReaction") {
      const c = cardById(modal.cardId);
      const canActInReaction =
        !isViewerOnly &&
        (isMultiplayer
          ? !aiPlayers[mpSeat] && modal.eligibleRivals.includes(mpSeat)
          : modal.eligibleRivals.some((rid) => !aiPlayers[rid]));
      const visibleRivals = modal.eligibleRivals.filter((rid) => canControlSeat(rid));

      modal.eligibleRivals.forEach((rid) => {
        mpBtn(`react-pass-${rid}`, () => allowTopCardReaction(rid));
        if (aiPlayers[rid]) return;
        const isSarhosluk = modal.cardId === "kan-sarhosluğu";
        const isZarCard = isDiceReactableCard(c);
        mpBtn(`react-${rid}-kan-sarhoslugu-800`, () => counterTopCardReaction(rid, "kan-sarhoslugu-800"));
        if (!isSarhosluk) {
          mpBtn(`react-${rid}-iptal-red`, () => counterTopCardReaction(rid, "iptal-red"));
          mpBtn(`react-${rid}-iptal-x`, () => counterTopCardReaction(rid, "iptal-x"));
          mpBtn(`react-${rid}-tepki-yasak-ferman`, () => counterTopCardReaction(rid, "tepki-yasak-ferman"));
          mpBtn(`react-${rid}-celik-ayna`, () => counterTopCardReaction(rid, "celik-ayna"));
          if (isZarCard) mpBtn(`react-${rid}-karanlik-tilsim`, () => counterTopCardReaction(rid, "karanlik-tilsim"));
        }
      });
      const fallbackPassAct = mpBtn("react-pass", () => allowTopCardReaction(isMultiplayer ? mpSeat : undefined));

      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Kart Tepkisi">
          <div className="flex flex-wrap items-center justify-center gap-2 shrink-0">
            <h2 className="font-display text-base sm:text-lg tracking-widest text-gold">Tepki Zinciri</h2>
            {displayedAkinTimer !== null && (
              <span className={`rounded border px-2 py-0.5 text-[0.68rem] font-bold ${displayedAkinTimer <= 3 ? "animate-pulse border-rose-400 bg-rose-950/90 text-rose-200" : "border-amber-400/60 bg-amber-950/80 text-amber-200"}`}>
                ⏱️ {displayedAkinTimer} sn
              </span>
            )}
          </div>
          {modal.targetHint && (
            <div className="shrink-0 rounded border border-amber-400/50 bg-amber-950/70 px-2.5 py-1 text-center text-xs font-semibold text-amber-100">
              {modal.targetHint}
            </div>
          )}
          {stagedCards.length > 0 ? (
            <div className="flex max-h-[38dvh] w-full flex-wrap items-center justify-center gap-2 overflow-y-auto py-0.5">
              {stagedCards.map((sc, sIdx) => {
                const scCard = cardById(sc.cardId);
                if (!scCard) return null;
                return (
                  <div key={sc.uid} className="flex items-center gap-2">
                    {sIdx > 0 && <Swords className="h-5 w-5 text-rose-400 animate-pulse" />}
                    <div className={sc.status === "toGrave" ? "stage-card-to-grave" : "stage-card-enter"}>
                      <FaceUpCard
                        card={scCard}
                        variant="stage"
                        glow={sc.role === "reaction" ? "crimson" : "gold"}
                        ownerLabel={`${players[sc.playerId].name}${sc.role === "reaction" ? " · Tepki" : ""}`}
                        ownerColor={players[sc.playerId].color}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            c && (
              <div className="max-h-[38dvh] shrink-0 overflow-y-auto py-0.5">
                <FaceUpCard card={c} variant="stage" glow="gold" />
              </div>
            )
          )}

          {visibleRivals.length > 0 ? (
            <div className="flex w-full max-w-xs shrink-0 flex-col gap-1.5">
              {visibleRivals.map((rid) => {
                const isSarhosluk = modal.cardId === "kan-sarhosluğu";
                const hasRed = !isSarhosluk && players[rid].hand.includes("iptal-red");
                const hasX = !isSarhosluk && players[rid].hand.includes("iptal-x");
                const hasYasak = !isSarhosluk && players[rid].hand.includes("tepki-yasak-ferman");
                const hasAyna = !isSarhosluk && players[rid].hand.includes("celik-ayna");
                const isZarCard = isDiceReactableCard(c);
                const hasTilsim = !isSarhosluk && isZarCard && players[rid].hand.includes("karanlik-tilsim");

                return (
                  <div key={rid} className="flex items-center justify-between gap-2 rounded border border-amber-500/20 bg-black/40 px-2.5 py-1.5">
                    <span className="flex items-center gap-1.5 text-xs font-display text-parchment">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: players[rid].color }} />
                      {players[rid].name}
                    </span>
                    <div className="flex flex-wrap justify-end gap-1">
                      {isSarhosluk && (
                        <button
                          type="button"
                          className="btn-rune btn-blood px-2 py-1 text-xs"
                          disabled={players[rid].soldiers < 800}
                          data-mp-act={`react-${rid}-kan-sarhoslugu-800`}
                          onClick={mpModalActsRef.current[`react-${rid}-kan-sarhoslugu-800`]}
                        >
                          800 Öde İptal Et
                        </button>
                      )}
                      {hasRed && (
                        <button
                          type="button"
                          className="btn-rune px-2 py-1 text-xs"
                          data-mp-act={`react-${rid}-iptal-red`}
                          onClick={mpModalActsRef.current[`react-${rid}-iptal-red`]}
                        >
                          Red (İptal)
                        </button>
                      )}
                      {hasX && (
                        <button
                          type="button"
                          className="btn-rune btn-blood px-2 py-1 text-xs"
                          data-mp-act={`react-${rid}-iptal-x`}
                          onClick={mpModalActsRef.current[`react-${rid}-iptal-x`]}
                        >
                          X (Yok Et)
                        </button>
                      )}
                      {hasYasak && (
                        <button
                          type="button"
                          className="btn-rune btn-blood px-2 py-1 text-xs"
                          data-mp-act={`react-${rid}-tepki-yasak-ferman`}
                          onClick={mpModalActsRef.current[`react-${rid}-tepki-yasak-ferman`]}
                        >
                          Yasak (Engelle)
                        </button>
                      )}
                      {hasAyna && (
                        <button
                          type="button"
                          className="btn-rune px-2 py-1 text-xs"
                          data-mp-act={`react-${rid}-celik-ayna`}
                          onClick={mpModalActsRef.current[`react-${rid}-celik-ayna`]}
                        >
                          Çelik Ayna (Yansıt)
                        </button>
                      )}
                      {hasTilsim && (
                        <button
                          type="button"
                          className="btn-rune px-2 py-1 text-xs"
                          data-mp-act={`react-${rid}-karanlik-tilsim`}
                          onClick={mpModalActsRef.current[`react-${rid}-karanlik-tilsim`]}
                        >
                          Karanlık Tılsım (Yansıt)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs italic text-muted-foreground">⏳ Diğer oyuncular karar veriyor...</p>
          )}

          {canActInReaction && (
            <button
              type="button"
              className="btn-rune"
              data-mp-act={isMultiplayer ? `react-pass-${mpSeat}` : "react-pass"}
              onClick={isMultiplayer ? mpModalActsRef.current[`react-pass-${mpSeat}`] : fallbackPassAct}
            >
              Müdahale Etme (Devam)
            </button>
          )}
        </div>
      );
    }

    if (modal.kind === "kervanReaction") {
      const hasIpek = players[modal.earner].hand.includes("tepki-ipek-yolu");
      const ipekAct = mpBtn("kervan-ipek", () => resolveKervan(null, true));
      const passAct = mpBtn("kervan-pass", () => resolveKervan(null));
      modal.eligibleRivals.forEach((rid) => {
        if (!aiPlayers[rid]) mpBtn(`kervan-take-${rid}`, () => resolveKervan(rid));
      });
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Er Meydanı Tepkisi">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <h2 className="font-display text-lg tracking-widest text-gold">Er Meydanı Maaşı</h2>
            {displayedAkinTimer !== null && (
              <span className={`rounded border px-2 py-0.5 text-xs font-bold ${displayedAkinTimer <= 3 ? "animate-pulse border-rose-400 bg-rose-950/90 text-rose-200" : "border-amber-400/60 bg-amber-950/80 text-amber-200"}`}>
                ⏱️ {displayedAkinTimer} sn
              </span>
            )}
          </div>
          <p className="text-xs text-parchment">
            {players[modal.earner].name} Er Meydanı'ndan +200 Asker maaşı almak üzere!
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {hasIpek && canControlSeat(modal.earner) && (
              <button className="btn-rune" data-mp-act="kervan-ipek" onClick={ipekAct}>
                {players[modal.earner].name}: İpek Yolu (+350 Al)
              </button>
            )}
            {modal.eligibleRivals
              .filter((rid) => canControlSeat(rid))
              .map((rid) => (
                <button key={rid} className="btn-rune btn-blood" data-mp-act={`kervan-take-${rid}`} onClick={mpBtn(`kervan-take-${rid}`, () => resolveKervan(rid))}>
                  {players[rid].name}: Kervan Soygunu (Çal)
                </button>
              ))}
          </div>
          {canControlSeat(modal.earner) || modal.eligibleRivals.some((rid) => canControlSeat(rid)) ? (
            <button type="button" className="btn-rune" data-mp-act="kervan-pass" onClick={passAct}>
              Normal Maaşı Al (+200)
            </button>
          ) : (
            <p className="text-xs italic text-muted-foreground">⏳ Diğer oyuncular karar veriyor...</p>
          )}
        </div>
      );
    }

    if (modal.kind === "sahteFermanReaction") {
      const cheapest = findCheapestOwnedCities(modal.payer, owners);
      cheapest.forEach((id) => mpBtn(`sahte-city-${id}`, () => applySahteFermanCity(modal.payer, modal.creditor, id)));
      const declineFerman = mpBtn("sahte-decline", declineSahteFerman);
      const canSee = canControlSeat(modal.payer);
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Sahte Ferman">
          <h2 className="font-display text-lg tracking-widest text-gold">Sahte Ferman</h2>
          <p className="text-xs text-parchment">
            {players[modal.payer].name}, {players[modal.creditor].name}'e {modal.amount} Asker ({modal.reason}) ödemek üzere. En ucuz şehrini devredip borcu silebilirsin:
          </p>
          {!canSee ? (
            <p className="text-xs italic text-muted-foreground">⏳ Diğer oyuncular karar veriyor...</p>
          ) : (
            <>
              <div className="city-list">
                {cheapest.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className="btn-city"
                    data-mp-act={`sahte-city-${id}`}
                    onClick={mpModalActsRef.current[`sahte-city-${id}`]}
                  >
                    {boardData[id].name}
                  </button>
                ))}
              </div>
              <button type="button" className="btn-rune btn-blood" data-mp-act="sahte-decline" onClick={declineFerman}>
                Kullanma ({modal.amount} Asker Öde)
              </button>
            </>
          )}
        </div>
      );
    }

    if (modal.kind === "akinCancelReaction") {
      const { cfg } = modal;
      const activeList = players.filter((p) => activeSeats[p.id] !== false);
      const maxS = Math.max(...activeList.map((p) => p.soldiers));
      const maxC = Math.max(...activeList.map((p) => getOwnedCities(p.id, owners).length));
      const atkIsTop = players[cfg.atk].soldiers === maxS || getOwnedCities(cfg.atk, owners).length === maxC;
      const elbisReady = (akinVsCountRef.current[`${cfg.atk}-${cfg.def}`] ?? 0) >= 3;
      const cancelCards = players[cfg.def].hand.filter((cid) => {
        const c = cardById(cid);
        if (!c) return false;
        if (cfg.forbidDefClosed) return false;
        if (cfg.forbidPeaceful && (c.id === "etki-ricat" || c.id === "kendi-ahit")) return false;
        if (c.id === "tepki-seyit-onbasi") return atkIsTop;
        if (c.id === "yeni-elbis-han") return elbisReady;
        if (c.id === "yeni-emegenler") return owners[cfg.sq].taht || owners[cfg.sq].kaleBonus >= 3;
        return (
          isAkinCancelCard(c) ||
          c.id === "savunma-plevne-ruhu" ||
          c.id === "savunma-kurt-kapani" ||
          c.id === "yeni-turan-taktigi" ||
          c.id === "yeni-cerberus" ||
          c.id === "yeni-sazakan" ||
          c.id === "yeni-haltija"
        );
      });
      const uniqueIds = Array.from(new Set(cancelCards));
      uniqueIds.forEach((cid) => mpBtn(`akincancel-${cid}`, () => applyAkinCancel(cfg, cid)));
      const passCancelAct = mpBtn("akincancel-pass", () => enterDuelEngine(cfg));
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Akın Savunması">
          <div className="flex flex-wrap items-center justify-center gap-2 shrink-0">
            <h2 className="font-display text-base sm:text-lg tracking-widest text-gold">Akın Savunması</h2>
            {displayedAkinTimer !== null && (
              <span className={`rounded border px-2 py-0.5 text-[0.68rem] font-bold ${displayedAkinTimer <= 3 ? "animate-pulse border-rose-400 bg-rose-950/90 text-rose-200" : "border-amber-400/60 bg-amber-950/80 text-amber-200"}`}>
                ⏱️ {displayedAkinTimer} sn
              </span>
            )}
          </div>
          <p className="text-xs text-parchment shrink-0">
            {players[cfg.atk].name}, {players[cfg.def].name}'in <span className="font-display">{boardData[cfg.sq].name}</span> şehrine saldırıyor!
          </p>
          {!canControlSeat(cfg.def) ? (
            <p className="text-xs italic text-muted-foreground">⏳ Diğer oyuncular karar veriyor...</p>
          ) : (
            <>
              <div className="text-[0.66rem] font-display tracking-wider text-amber-300 uppercase shrink-0">
                Savunmak için karta dokun
              </div>
              <div className="flex w-full max-w-md max-h-[45dvh] flex-wrap items-center justify-center gap-2 overflow-y-auto py-1">
                {uniqueIds.map((cid) => {
                  const c = cardById(cid)!;
                  return (
                    <button
                      key={cid}
                      type="button"
                      title={c.name}
                      data-mp-act={`akincancel-${cid}`}
                      className="transition-transform hover:-translate-y-1 focus:outline-none"
                      onClick={mpBtn(`akincancel-${cid}`, () => applyAkinCancel(cfg, cid))}
                    >
                      <FaceUpCard card={c} variant="dock" glow="crimson" />
                    </button>
                  );
                })}
              </div>
              <button type="button" className="btn-rune btn-blood shrink-0 px-4 py-2 text-xs sm:text-sm font-bold" data-mp-act="akincancel-pass" onClick={passCancelAct}>
                İptal Etme (Düelloya Geç)
              </button>
            </>
          )}
        </div>
      );
    }

    if (modal.kind === "akinLoseReaction") {
      const { cfg, eligible } = modal;
      eligible.forEach((cid) => mpBtn(`akinlose-${cid}`, () => resolveAkinLoseReaction(cfg, cid)));
      const passLoseAct = mpBtn("akinlose-pass", () => {
        const c = akinLoseContRef.current;
        akinLoseContRef.current = null;
        if (c) c(false);
      });
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Son Savunma Tepkisi">
          <div className="flex flex-wrap items-center justify-center gap-2 shrink-0">
            <h2 className="font-display text-base sm:text-lg tracking-widest text-gold">Yenilgi Anı Tepkisi</h2>
            {displayedAkinTimer !== null && (
              <span className={`rounded border px-2 py-0.5 text-[0.68rem] font-bold ${displayedAkinTimer <= 3 ? "animate-pulse border-rose-400 bg-rose-950/90 text-rose-200" : "border-amber-400/60 bg-amber-950/80 text-amber-200"}`}>
                ⏱️ {displayedAkinTimer} sn
              </span>
            )}
          </div>
          <p className="text-xs text-parchment shrink-0">
            {boardData[cfg.sq].name} akını sonuçlanıyor...
          </p>
          {!canControlSeat(cfg.def) ? (
            <p className="text-xs italic text-muted-foreground">⏳ Diğer oyuncular karar veriyor...</p>
          ) : (
            <>
              <div className="text-[0.66rem] font-display tracking-wider text-amber-300 uppercase shrink-0">
                Kurtarmak için karta dokun
              </div>
              <div className="flex w-full max-w-md max-h-[45dvh] flex-wrap items-center justify-center gap-2 overflow-y-auto py-1">
                {eligible.map((cid) => {
                  const c = cardById(cid)!;
                  return (
                    <button
                      key={cid}
                      type="button"
                      title={c.name}
                      data-mp-act={`akinlose-${cid}`}
                      className="transition-transform hover:-translate-y-1 focus:outline-none"
                      onClick={mpBtn(`akinlose-${cid}`, () => resolveAkinLoseReaction(cfg, cid))}
                    >
                      <FaceUpCard card={c} variant="dock" glow="crimson" />
                    </button>
                  );
                })}
              </div>
              <button className="btn-rune btn-blood shrink-0 px-4 py-2 text-xs sm:text-sm font-bold" data-mp-act="akinlose-pass" onClick={passLoseAct}>
                Kullanma (Şehri Teslim Et)
              </button>
            </>
          )}
        </div>
      );
    }

    if (modal.kind === "oradaDurPick") {
      const { cfg } = modal;
      const oradaPayAct = mpBtn("orada-pay", () => {
        if (playersRef.current[cfg.def].soldiers < 500) return;
        addToBank(500);
        updatePlayers((ps) => ps.map((p, i) => (i === cfg.def ? { ...p, soldiers: p.soldiers - 500 } : p)));
        const msg = `${playersRef.current[cfg.def].name} “Orada Dur!” oynayıp 500 ödedi — ${boardData[cfg.sq].name} korundu!`;
        addLog(`🛡️ ${msg}`);
        stageCard(cfg.def, "savunma-orada-dur", "reaction", 5000, msg);
        triggerBattleBanner(cfg, false, "SAVUNULDU", msg, { playerId: cfg.def, cardId: "savunma-orada-dur" });
        finishInterruptedAkin();
      });
      const oradaSellAct = mpBtn("orada-sell", () => {
        addToBank(-250);
        updatePlayers((ps) => ps.map((p, i) => (i === cfg.def ? { ...p, soldiers: p.soldiers + 250 } : p)));
        updateOwners((own) => ({ ...own, [cfg.sq]: { ...own[cfg.sq], owner: null, taht: false, kale: false } }));
        const msg = `${playersRef.current[cfg.def].name} “Orada Dur!” oynayıp ${boardData[cfg.sq].name} şehrini bankaya sattı — akın başarısız!`;
        addLog(`🏛️ ${msg}`);
        stageCard(cfg.def, "savunma-orada-dur", "reaction", 5000, msg);
        triggerBattleBanner(cfg, false, "İPTAL EDİLDİ", msg, { playerId: cfg.def, cardId: "savunma-orada-dur" });
        finishInterruptedAkin();
      });
      const canSee = canControlSeat(cfg.def);
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Orada Dur">
          <h2 className="font-display text-lg tracking-widest text-gold">Orada Dur!</h2>
          <p className="text-xs text-parchment">{boardData[cfg.sq].name} rakibe verilmeyecek. Seçimini yap:</p>
          {!canSee ? (
            <p className="text-xs italic text-muted-foreground">⏳ Diğer oyuncular karar veriyor...</p>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-rune"
                data-mp-act="orada-pay"
                disabled={players[cfg.def].soldiers < 500}
                onClick={oradaPayAct}
              >
                500 Asker Öde (Şehri Tut)
              </button>
              <button type="button" className="btn-rune btn-blood" data-mp-act="orada-sell" onClick={oradaSellAct}>
                250'ye Bankaya Sat
              </button>
            </div>
          )}
        </div>
      );
    }

    if (modal.kind === "golgeOyunlariPick") {
      const { cfg } = modal;
      const others = getOwnedCities(cfg.def, owners).filter((id) => id !== cfg.sq);
      const list = others.length > 0 ? others : [cfg.sq];
      list.forEach((id) =>
        mpBtn(`golge-city-${id}`, () => {
          const next = updateOwners((own) => ({ ...own, [id]: { ...own[id], owner: cfg.atk, taht: false, kale: false } }));
          addLog(`🌑 Gölge Oyunları: ${boardData[id].name} şehri ${playersRef.current[cfg.atk].name}'e verildi!`);
          const w = checkWin(next, holyRef.current);
          if (w !== null) declareWinner(w);
          else finishInterruptedAkin();
        }),
      );
      const canSee = canControlSeat(cfg.def);
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Gölge Oyunları">
          <h2 className="font-display text-lg tracking-widest text-gold">Gölge Oyunları</h2>
          <p className="text-xs text-parchment">{boardData[cfg.sq].name} yerine rakibe vereceğin diğer şehrini seç:</p>
          {!canSee ? (
            <p className="text-xs italic text-muted-foreground">⏳ Diğer oyuncular karar veriyor...</p>
          ) : (
            <div className="city-list">
              {list.map((id) => (
                <button
                  key={id}
                  type="button"
                  className="btn-city"
                  data-mp-act={`golge-city-${id}`}
                  onClick={mpModalActsRef.current[`golge-city-${id}`]}
                >
                  {boardData[id].name}
                </button>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (modal.kind === "hirtikOffer") {
      const { cfg } = modal;
      const hirtikPayAct = mpBtn("hirtik-pay", () => {
        if (playersRef.current[cfg.def].soldiers < 400) return;
        updatePlayers((ps) =>
          ps.map((p, i) =>
            i === cfg.def ? { ...p, soldiers: p.soldiers - 400 } : i === cfg.atk ? { ...p, soldiers: p.soldiers + 400 } : p,
          ),
        );
        addLog(`Hırtık: ${playersRef.current[cfg.def].name} 400 Asker ödeyerek akından kurtuldu.`);
        finishInterruptedAkin();
      });
      const hirtikRefuseAct = mpBtn("hirtik-refuse", () => {
        const pay = Math.min(100, playersRef.current[cfg.def].soldiers);
        updatePlayers((ps) =>
          ps.map((p, i) =>
            i === cfg.def ? { ...p, soldiers: p.soldiers - pay } : i === cfg.atk ? { ...p, soldiers: p.soldiers + pay } : p,
          ),
        );
        addLog(`Hırtık reddedildi (-${pay} Asker), düello başlıyor!`);
        proceedAkinWithCancelCheck(cfg);
      });
      const canSee = canControlSeat(cfg.def);
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Hırtık">
          <h2 className="font-display text-lg tracking-widest text-gold">Hırtık Teklifi</h2>
          <p className="text-xs text-parchment">
            {players[cfg.def].name}: 400 Asker ödeyip akını durdurabilirsin. Reddedersen 100 Asker kaybedip düelloya girersin!
          </p>
          {!canSee ? (
            <p className="text-xs italic text-muted-foreground">⏳ Diğer oyuncular karar veriyor...</p>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-rune"
                data-mp-act="hirtik-pay"
                disabled={players[cfg.def].soldiers < 400}
                onClick={hirtikPayAct}
              >
                400 Öde (Vazgeçsin)
              </button>
              <button type="button" className="btn-rune btn-blood" data-mp-act="hirtik-refuse" onClick={hirtikRefuseAct}>
                Reddet (-100 & Savaş)
              </button>
            </div>
          )}
        </div>
      );
    }

    if (modal.kind === "buminHibe") {
      const donorId = modal.asked[modal.currentIdx];
      const advance = () => {
        if (modal.currentIdx + 1 < modal.asked.length) {
          setModal({ ...modal, currentIdx: modal.currentIdx + 1 });
        } else {
          proceedAkinWithCancelCheck(modal.cfg);
        }
      };
      const buminGiveAct = mpBtn("bumin-give", () => {
        updatePlayers((ps) =>
          ps.map((p, i) =>
            i === donorId ? { ...p, soldiers: p.soldiers - 100 } : i === modal.cfg.atk ? { ...p, soldiers: p.soldiers + 100 } : p,
          ),
        );
        addLog(`Bumin Kağan: ${playersRef.current[donorId].name} +100 Asker hibe etti!`);
        advance();
      });
      const buminPassAct = mpBtn("bumin-pass", advance);
      const canSee = canControlSeat(donorId);
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Bumin Kağan">
          <h2 className="font-display text-lg tracking-widest text-gold">Bumin Kağan · Gönüllü Hibe</h2>
          <p className="text-xs text-parchment">
            {players[donorId].name}, {players[modal.cfg.atk].name}'in akınına 100 Asker hibe etmek ister misin?
          </p>
          {!canSee ? (
            <p className="text-xs italic text-muted-foreground">⏳ Diğer oyuncular karar veriyor...</p>
          ) : (
            <div className="flex gap-2">
              <button type="button" className="btn-rune" data-mp-act="bumin-give" onClick={buminGiveAct}>
                100 Asker Hibe Et
              </button>
              <button type="button" className="btn-rune btn-blood" data-mp-act="bumin-pass" onClick={buminPassAct}>
                Etme
              </button>
            </div>
          )}
        </div>
      );
    }

    if (modal.kind === "bayezidReaction") {
      modal.eligibleRivals.forEach((rid) => {
        if (!aiPlayers[rid]) mpBtn(`bayezid-${rid}`, () => triggerBayezid(rid));
      });
      const passBay = mpBtn("bayezid-pass", () => triggerBayezid(null));
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Yıldırım Bayezid">
          <h2 className="font-display text-lg tracking-widest text-gold">Yıldırım Bayezid'in Sürati</h2>
          <p className="text-xs text-parchment">
            {players[modal.finisher].name} turunu bitirdi! Araya girip anında akın başlatmak isteyen var mı?
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {modal.eligibleRivals
              .filter((rid) => canControlSeat(rid))
              .map((rid) => (
                <button key={rid} className="btn-rune" data-mp-act={`bayezid-${rid}`} onClick={mpBtn(`bayezid-${rid}`, () => triggerBayezid(rid))}>
                  <Swords className="h-4 w-4" /> {players[rid].name} Saldırsın
                </button>
              ))}
          </div>
          {modal.eligibleRivals.some((rid) => canControlSeat(rid)) ? (
            <button type="button" className="btn-rune btn-blood" data-mp-act="bayezid-pass" onClick={passBay}>
              Pas Geç (Sırayı Devret)
            </button>
          ) : (
            <p className="text-xs italic text-muted-foreground">⏳ Diğer oyuncular karar veriyor...</p>
          )}
        </div>
      );
    }

    if (modal.kind === "discardPick") {
      const hand = players[modal.targetPlayer].hand;
      hand.forEach((cid, i) => {
        const c = cardById(cid);
        if (!c) return;
        mpBtn(`discard-${i}`, () => {
          removeCardFromHand(modal.targetPlayer, i);
          sendToGrave(cid);
          addLog(`${players[modal.targetPlayer].name} “${c.name}” kartını Kurgan'a attı.`);
          const cont = discardContRef.current;
          discardContRef.current = null;
          setModal(null);
          if (cont) cont();
        });
      });
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Kart At">
          <h2 className="font-display text-lg tracking-widest text-gold">{players[modal.targetPlayer].name}</h2>
          <p className="text-xs text-parchment">{modal.reason}</p>
          {!canControlSeat(modal.targetPlayer) ? (
            <p className="text-xs italic text-muted-foreground">{players[modal.targetPlayer].name} kart seçiyor...</p>
          ) : (
            <div className="flex w-full max-w-xs flex-col gap-1.5">
              {hand.map((cid, i) => {
                const c = cardById(cid);
                if (!c) return null;
                return (
                  <button
                    key={`${cid}-${i}`}
                    className="hand-card flex-row items-center gap-2"
                    data-mp-act={`discard-${i}`}
                    onClick={mpModalActsRef.current[`discard-${i}`]}
                  >
                    <CardThumb card={c} size="sm" />
                    <span className="font-display text-parchment">{c.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    if (modal.kind === "handLimit") {
      const pl = players[modal.player];
      const hand = pl.hand;
      const isTurnOwner = modal.player === turn;
      hand.forEach((cid, i) => {
        const c = cardById(cid);
        if (!c) return;
        mpBtn(`hlim-play-${i}`, () => playCard(i, modal.returnPhase));
        mpBtn(`hlim-drop-${i}`, () => {
          removeCardFromHand(modal.player, i);
          sendToGrave(cid);
          addLog(`🗑️ ${pl.name} “${c.name}” kartını Kurgan Mezarlığına attı.`);
          if (modal.forDraw) {
            setModal(null);
            setPhase(modal.returnPhase);
            executeBuyCard(modal.player);
          } else if (playersRef.current[modal.player].hand.length <= MAX_HAND) {
            setModal(null);
            setPhase(modal.returnPhase);
          }
        });
      });
      const cancelHlim = mpBtn("hlim-cancel", () => {
        setModal(null);
        setPhase(modal.returnPhase);
      });
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="El Limiti">
          <h2 className="font-display text-lg tracking-widest text-gold">
            {pl.name} · El Limiti ({hand.length}/{MAX_HAND})
          </h2>
          <p className="max-w-xs text-center text-xs text-parchment">
            {modal.forDraw
              ? `Elinde en fazla ${MAX_HAND} kart tutabilirsin. 100 Asker ile yeni kart çekmek için bir kartı kullan ya da mezarlığa at.`
              : `Bir oyuncu elinde en fazla ${MAX_HAND} kart tutabilir. Fazla kartı kullan ya da mezarlığa at.`}
          </p>
          {!canControlSeat(modal.player) ? (
            <p className="text-xs italic text-muted-foreground">{pl.name} el limitini düzenliyor...</p>
          ) : (
            <>
              <div className="flex w-full max-w-sm flex-col gap-1.5">
                {hand.map((cid, i) => {
                  const c = cardById(cid);
                  if (!c) return null;
                  const locked = pl.lockedCards.includes(cid);
                  const playable = isTurnOwner && !locked && canPlay(cid, modal.returnPhase);
                  return (
                    <div
                      key={`${cid}-${i}`}
                      className="flex items-center justify-between gap-2 rounded border border-amber-500/20 bg-black/45 p-2"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <CardThumb card={c} size="sm" />
                        <div className="min-w-0">
                          <div className="truncate font-display text-xs text-parchment">{c.name}</div>
                          <CardSetBadge card={c} />
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        {isTurnOwner && (
                          <button
                            className="btn-rune px-2 py-1 text-xs"
                            disabled={!playable}
                            data-mp-act={`hlim-play-${i}`}
                            onClick={mpModalActsRef.current[`hlim-play-${i}`]}
                            title={playable ? c.text : "Bu kart şu aşamada oynanamaz"}
                          >
                            Kullan
                          </button>
                        )}
                        <button
                          className="btn-rune btn-blood px-2 py-1 text-xs"
                          data-mp-act={`hlim-drop-${i}`}
                          onClick={mpModalActsRef.current[`hlim-drop-${i}`]}
                        >
                          Mezarlığa At
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              {modal.forDraw && (
                <button className="btn-rune" data-mp-act="hlim-cancel" onClick={cancelHlim}>
                  Vazgeç
                </button>
              )}
            </>
          )}
        </div>
      );
    }

    if (modal.kind === "babaYagaPick") {
      const canActHere = canControlSeat(turn);
      const destSquares = boardData.filter((sqObj) => sqObj.id !== active.position);
      destSquares.forEach((sqObj) => {
        mpBtn(`sqpick-${sqObj.id}`, () => pickSquare(sqObj.id));
      });
      const cancelBabaYaga = mpBtn("babayaga-cancel", () => {
        setBoardPickListOpen(false);
        setModal(null);
        setPhase(afterRef.current);
      });
      return (
        <div className="modal-panel modal-panel-board-pick" role="dialog" aria-modal="true" aria-label="Baba Yaga">
          <h2 className="font-display text-sm sm:text-lg tracking-widest text-gold">Baba Yaga · Gezen Kulübe</h2>
          <p className="text-[11px] sm:text-xs text-parchment leading-snug">
            {canActHere
              ? "Tahtada gitmek istediğin herhangi bir kareye doğrudan tıkla!"
              : `⏳ ${active.name} gideceği kareyi seçiyor...`}
          </p>
          {canActHere && boardPickListOpen && (
            <div className="grid max-h-[26vh] w-full max-w-xs grid-cols-2 gap-1 overflow-y-auto px-1">
              {destSquares.map((sqObj) => (
                <button
                  key={sqObj.id}
                  type="button"
                  className="btn-city text-[0.62rem] py-1"
                  data-mp-act={`sqpick-${sqObj.id}`}
                  onClick={mpModalActsRef.current[`sqpick-${sqObj.id}`]}
                >
                  {sqObj.name}
                </button>
              ))}
            </div>
          )}
          {canActHere && (
            <div className="flex flex-wrap justify-center gap-1.5">
              <button
                type="button"
                className="btn-rune text-[0.66rem] sm:text-xs px-2.5 py-1"
                onClick={() => setBoardPickListOpen((v) => !v)}
              >
                {boardPickListOpen ? "Listeyi Gizle" : "Listeden Seç"}
              </button>
              <button
                type="button"
                className="btn-rune btn-blood text-[0.66rem] sm:text-xs px-2.5 py-1"
                data-mp-act="babayaga-cancel"
                onClick={cancelBabaYaga}
              >
                Vazgeç
              </button>
            </div>
          )}
        </div>
      );
    }

    if (modal.kind === "piriReisChoice") {
      const normalSum = modal.a + modal.b;
      const flipA = 7 - modal.a;
      const flipB = 7 - modal.b;
      const flipOneSum = flipA + modal.b;
      const flipTwoSum = modal.a + flipB;
      const flipBothSum = flipA + flipB;
      const chooseMove = (sum: number, label: string) => {
        const total = sum + modal.bonus;
        setLastRollSum(sum);
        setModal(null);
        addLog(`🧭 Piri Reis (${label}): ${playersRef.current[turnRef.current].name} toplam ${total} kare ilerliyor!`);
        stepMove(turnRef.current, total);
      };
      const piriNormalAct = mpBtn("piri-normal", () => chooseMove(normalSum, `${modal.a}+${modal.b}`));
      const piriFlip1Act = mpBtn("piri-flip1", () => chooseMove(flipOneSum, `${flipA}+${modal.b}`));
      const piriFlip2Act = mpBtn("piri-flip2", () => chooseMove(flipTwoSum, `${modal.a}+${flipB}`));
      const piriBothAct = mpBtn("piri-both", () => chooseMove(flipBothSum, `${flipA}+${flipB}`));
      const canSee = canControlSeat(turn);
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Piri Reis">
          <h2 className="font-display text-lg tracking-widest text-gold">Piri Reis&apos;in Pusulası</h2>
          <p className="text-xs text-parchment">
            Gelen zarlar: {modal.a} + {modal.b} = {normalSum}. Ters yüzleri: {flipA} ve {flipB}.
          </p>
          {!canSee ? (
            <p className="text-xs italic text-muted-foreground">⏳ {players[turn].name} karar veriyor...</p>
          ) : (
            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" className="btn-rune" data-mp-act="piri-normal" onClick={piriNormalAct}>
                Normal ({normalSum + modal.bonus})
              </button>
              <button type="button" className="btn-rune" data-mp-act="piri-flip1" onClick={piriFlip1Act}>
                1. Zar Ters ({flipOneSum + modal.bonus})
              </button>
              <button type="button" className="btn-rune" data-mp-act="piri-flip2" onClick={piriFlip2Act}>
                2. Zar Ters ({flipTwoSum + modal.bonus})
              </button>
              <button type="button" className="btn-rune" data-mp-act="piri-both" onClick={piriBothAct}>
                İkisi de Ters ({flipBothSum + modal.bonus})
              </button>
            </div>
          )}
        </div>
      );
    }

    if (modal.kind === "ocuFearTest") {
      const def = modal.duel.cfg.def;
      players[def].hand.forEach((cid, i) => {
        const c = cardById(cid);
        if (!c) return;
        mpBtn(`ocu-drop-${i}`, () => {
          removeCardFromHand(def, i);
          sendToGrave(cid);
          addLog(`👁️ Öcü Korku Testi: ${players[def].name} “${c.name}” kartını çöpe attı.`);
          setModal(modal.duel);
        });
      });
      const skipOcu = mpBtn("ocu-skip", () => {
        addLog(`👁️ Öcü Korku Testi: ${players[def].name} kart atmadı (−2 Zar)!`);
        setModal({ ...modal.duel, cfg: { ...modal.duel.cfg, defBonus: modal.duel.cfg.defBonus - 2 } });
      });
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Öcü">
          <h2 className="font-display text-lg tracking-widest text-gold">Öcü · Korku Testi</h2>
          <p className="text-xs text-parchment">
            {players[def].name}: Elinden 1 kartı çöpe at, yoksa zarından −2 puan düşer!
          </p>
          {!canControlSeat(def) ? (
            <p className="text-xs italic text-muted-foreground">{players[def].name} korku testi kararı veriyor...</p>
          ) : (
            <>
              <div className="flex w-full max-w-xs flex-col gap-1.5">
                {players[def].hand.map((cid, i) => {
                  const c = cardById(cid);
                  if (!c) return null;
                  return (
                    <button
                      key={`${cid}-${i}`}
                      className="hand-card flex-row items-center gap-2"
                      data-mp-act={`ocu-drop-${i}`}
                      onClick={mpModalActsRef.current[`ocu-drop-${i}`]}
                    >
                      <CardThumb card={c} size="sm" />
                      <span className="font-display text-parchment">{c.name}</span>
                    </button>
                  );
                })}
              </div>
              <button className="btn-rune btn-blood" data-mp-act="ocu-skip" onClick={skipOcu}>
                Kart Atma (−2 Zar Al)
              </button>
            </>
          )}
        </div>
      );
    }

    if (modal.kind === "gulyabaniOffer") {
      const atk = modal.duel.cfg.atk;
      const gulyabaniPayAct = mpBtn("gulyabani-pay", () => {
        if (playersRef.current[atk].soldiers < 200) return;
        addToBank(200);
        updatePlayers((ps) => ps.map((p, i) => (i === atk ? { ...p, soldiers: p.soldiers - 200 } : p)));
        addLog(`👻 Gulyabani: ${playersRef.current[atk].name} 200 Asker ödeyip savaşa devam etti.`);
        setModal({
          ...modal.duel,
          cfg: { ...modal.duel.cfg, defCardsUsed: modal.duel.cfg.defCardsUsed + 1 },
        });
      });
      const gulyabaniRefuseAct = mpBtn("gulyabani-refuse", () => {
        addLog(`👻 Gulyabani! ${playersRef.current[atk].name} ödemedi; saldırı iptal oldu!`);
        finishInterruptedAkin();
      });
      const canSee = canControlSeat(atk);
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Gulyabani">
          <h2 className="font-display text-lg tracking-widest text-gold">Gulyabani · Korku Bedeli</h2>
          <p className="text-xs text-parchment">
            {players[atk].name}: Bankaya 200 Asker Korku Bedeli öde, aksi halde akın iptal olur!
          </p>
          {!canSee ? (
            <p className="text-xs italic text-muted-foreground">⏳ {players[atk].name} karar veriyor...</p>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-rune"
                data-mp-act="gulyabani-pay"
                disabled={players[atk].soldiers < 200}
                onClick={gulyabaniPayAct}
              >
                200 Asker Öde (Devam)
              </button>
              <button
                type="button"
                className="btn-rune btn-blood"
                data-mp-act="gulyabani-refuse"
                onClick={gulyabaniRefuseAct}
              >
                Ödeme (Akın İptal)
              </button>
            </div>
          )}
        </div>
      );
    }

    if (modal.kind === "sonSahneOffer") {
      const actor = modal.actor;
      const idx = players[actor].hand.indexOf("son-sahne");
      const useSonSahneAct = mpBtn("son-sahne-use", () => {
        const curIdx = playersRef.current[actor].hand.indexOf("son-sahne");
        if (curIdx === -1) return;
        const finish = sonSahneContRef.current;
        sonSahneContRef.current = null;
        postDuelHookRef.current = finish;
        openModal({ kind: "akinTarget", mode: "bayezid", actor, cardIdx: curIdx, cardId: "son-sahne" });
      });
      const passSonSahneAct = mpBtn("son-sahne-pass", () => {
        const finish = sonSahneContRef.current;
        sonSahneContRef.current = null;
        if (finish) finish();
        else setModal(null);
      });
      const canSee = canControlSeat(actor);
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Son Sahne">
          <h2 className="font-display text-lg tracking-widest text-gold">Son Sahne · Pusudan Çıkış</h2>
          <p className="text-xs text-parchment">
            Bir kart iptal edildi! “Son Sahne”yi açıp anında akın başlatabilirsin.
          </p>
          {!canSee ? (
            <p className="text-xs italic text-muted-foreground">⏳ Diğer oyuncular karar veriyor...</p>
          ) : (
            <div className="flex gap-2">
              {idx !== -1 && (
                <button type="button" className="btn-rune" data-mp-act="son-sahne-use" onClick={useSonSahneAct}>
                  <Swords className="h-4 w-4" /> Akın Başlat
                </button>
              )}
              <button type="button" className="btn-rune btn-blood" data-mp-act="son-sahne-pass" onClick={passSonSahneAct}>
                Pas Geç
              </button>
            </div>
          )}
        </div>
      );
    }

    if (modal.kind === "rolloOffer") {
      const { visitor, owner, sq, cardIdx } = modal;
      const continueNormalRent = () => {
        const c = ownersRef.current[sq];
        if (c.noRentTurns > 0) {
          setModal(null);
          setPhase("end");
          return;
        }
        let owed = c.taht ? TAX_TAHT : TAX;
        if (c.vebaTurns > 0) owed = Math.floor(owed / 2);
        if (playersRef.current[visitor].pazarlikDiscount > 0) {
          owed = Math.floor((owed * (100 - playersRef.current[visitor].pazarlikDiscount)) / 100);
          updatePlayers((all) => all.map((p, i) => (i === visitor ? { ...p, pazarlikDiscount: 0 } : p)));
        }
        setModal(null);

        const proceedBrutusOrRent = () => {
          const ownerPl = playersRef.current[owner];
          if (ownerPl.brutusTargets.includes(visitor)) {
            updatePlayers((all) =>
              all.map((p, i) =>
                i === owner ? { ...p, brutusTargets: p.brutusTargets.filter((t) => t !== visitor) } : p,
              ),
            );
            owed *= 2;
            chargeWithSahteFerman(visitor, owner, owed, `${boardData[sq].name} kirası`, () => setPhase("end"));
            return;
          }
          if (ownerPl.hand.includes("etki-brutus") && (c.taht || c.kale || holyRef.current.includes(sq))) {
            askOptionalCard(
              owner,
              "etki-brutus",
              "Sende mi Brütüs?",
              `${playersRef.current[visitor].name} şehrinden şimdi kira ödemezsin, bir sonraki sefer 2 kat öder. Kullanmak ister misin?`,
              (useCard) => {
                if (useCard) {
                  const bIdx = playersRef.current[owner].hand.indexOf("etki-brutus");
                  if (bIdx !== -1) {
                    playWithReaction(
                      owner,
                      bIdx,
                      () => {
                        updatePlayers((all) =>
                          all.map((p, i) => (i === owner ? { ...p, brutusTargets: [...p.brutusTargets, visitor] } : p)),
                        );
                        addLog(`🗡️ Sende mi Brutus! ${playersRef.current[visitor].name} şimdi kira ödemedi; bir dahaki sefere 2 kat ödeyecek!`);
                        setPhase("end");
                      },
                      () => chargeWithSahteFerman(visitor, owner, owed, `${boardData[sq].name} kirası`, () => setPhase("end")),
                    );
                    return;
                  }
                }
                chargeWithSahteFerman(visitor, owner, owed, `${boardData[sq].name} kirası`, () => setPhase("end"));
              },
            );
            return;
          }
          chargeWithSahteFerman(visitor, owner, owed, `${boardData[sq].name} kirası`, () => setPhase("end"));
        };

        if (playersRef.current[owner].hand.includes("yeni-pitsen")) {
          askOptionalCard(
            owner,
            "yeni-pitsen",
            "Pitsen",
            `${playersRef.current[visitor].name} şehrinden geçti. 1 tur bekletmek için Pitsen kullanılsın mı?`,
            (useCard) => {
              if (useCard) {
                const pIdx = playersRef.current[owner].hand.indexOf("yeni-pitsen");
                if (pIdx !== -1) {
                  playWithReaction(
                    owner,
                    pIdx,
                    () => {
                      updatePlayers((all) => all.map((p, i) => (i === visitor ? { ...p, skipTurns: p.skipTurns + 1 } : p)));
                      addLog(`🕸️ Pitsen! ${playersRef.current[owner].name}, ${playersRef.current[visitor].name}'i tuzağa düşürdü.`);
                      proceedBrutusOrRent();
                    },
                    proceedBrutusOrRent,
                  );
                  return;
                }
              }
              proceedBrutusOrRent();
            },
          );
          return;
        }
        proceedBrutusOrRent();
      };
      const buyRolloAct = mpBtn("rollo-buy", () => {
        playWithReaction(
          visitor,
          cardIdx,
          () => {
            updatePlayers((ps) =>
              ps.map((p, i) =>
                i === visitor
                  ? { ...p, soldiers: p.soldiers - CONQUER_COST }
                  : i === owner
                    ? { ...p, soldiers: p.soldiers + CONQUER_COST }
                    : p,
              ),
            );
            const nextOwn = updateOwners((own) => ({
              ...own,
              [sq]: { ...own[sq], owner: visitor, lastCapturedRound: roundRef.current, prevOwner: owner },
            }));
            addLog(`⚓ Normandiyalı Rollo: ${players[visitor].name}, ${boardData[sq].name} şehrini ${CONQUER_COST} Askerle zorla aldı!`);
            const w = checkWin(nextOwn, holyRef.current);
            if (w !== null) declareWinner(w);
            else closeAndEnd();
          },
          continueNormalRent,
        );
      });
      const skipRolloAct = mpBtn("rollo-normal", continueNormalRent);
      const canSee = canControlSeat(visitor);
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Normandiyalı Rollo">
          <h2 className="font-display text-lg tracking-widest text-gold">Normandiyalı Rollo</h2>
          <p className="text-xs text-parchment">
            {players[visitor].name}: {boardData[sq].name} şehrini {CONQUER_COST} Asker karşılığında {players[owner].name}'den zorla satın almak ister misin?
          </p>
          {!canSee ? (
            <p className="text-xs italic text-muted-foreground">⏳ {players[visitor].name} karar veriyor...</p>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-rune"
                data-mp-act="rollo-buy"
                disabled={players[visitor].soldiers < CONQUER_COST}
                onClick={buyRolloAct}
              >
                {CONQUER_COST} Askerle Zorla Al
              </button>
              <button type="button" className="btn-rune btn-blood" data-mp-act="rollo-normal" onClick={skipRolloAct}>
                Normal Kira Öde
              </button>
            </div>
          )}
        </div>
      );
    }

    if (modal.kind === "spartacusReaction") {
      modal.holders.forEach((hid) => {
        if (aiPlayers[hid]) return;
        mpBtn(`spartacus-use-${hid}`, () => {
          const sIdx = playersRef.current[hid].hand.indexOf("yeni-spartacus");
          if (sIdx === -1) return;
          const cont = spartacusContRef.current;
          spartacusContRef.current = null;
          const isAkinVerb = modal.verb === "akına hedef oldu";
          playWithReaction(
            hid,
            sIdx,
            () => {
              const sMsg = `${playersRef.current[hid].name} “Spartacus (İsyanı)” kartını oynadı — ${boardData[modal.sq].name} ${isAkinVerb ? "akını durduruldu" : "fethi engellendi"}!`;
              addLog(`🔥 ${sMsg}`);
              stageCard(hid, "yeni-spartacus", "reaction", 5000, sMsg);
              if (isAkinVerb) {
                const sqDef = ownersRef.current[modal.sq]?.owner ?? hid;
                triggerBattleBanner(
                  { atk: modal.buyer, def: sqDef, sq: modal.sq, compensationInsteadOfCity: 0, winEmptyCity: false },
                  false,
                  "ENGELLENDİ",
                  sMsg,
                  { playerId: hid, cardId: "yeni-spartacus" },
                );
                finishInterruptedAkin();
              } else {
                closeAndEnd();
              }
            },
            () => {
              if (cont) cont();
              else closeAndEnd();
            },
          );
        });
        mpBtn(`spartacus-pass-${hid}`, () => {
          const remaining = modal.holders.filter((h) => h !== hid);
          if (remaining.length > 0) {
            setModal({ ...modal, holders: remaining });
            return;
          }
          const cont = spartacusContRef.current;
          spartacusContRef.current = null;
          if (cont) cont();
        });
      });
      const passSpart = mpBtn("spartacus-pass", () => {
        const cont = spartacusContRef.current;
        spartacusContRef.current = null;
        if (cont) cont();
      });
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Spartacus">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <h2 className="font-display text-lg tracking-widest text-gold">Spartacus · İsyan</h2>
            {displayedAkinTimer !== null && (
              <span className={`rounded border px-2 py-0.5 text-[0.68rem] font-bold ${displayedAkinTimer <= 3 ? "animate-pulse border-rose-400 bg-rose-950/90 text-rose-200" : "border-amber-400/60 bg-amber-950/80 text-amber-200"}`}>
                ⏱️ {displayedAkinTimer} sn
              </span>
            )}
          </div>
          <p className="text-xs text-parchment">
            {players[modal.buyer].name}, {boardData[modal.sq].name} {modal.verb === "akına hedef oldu" ? "şehrine akın başlatmak" : "şehrini almak"} üzere! Spartacus ile engellemek isteyen var mı?
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {modal.holders
              .filter((hid) => canControlSeat(hid))
              .map((hid) => (
                <button
                  key={hid}
                  type="button"
                  className="btn-rune btn-blood"
                  data-mp-act={`spartacus-use-${hid}`}
                  onClick={mpModalActsRef.current[`spartacus-use-${hid}`]}
                >
                  {players[hid].name}: Spartacus Aç
                </button>
              ))}
          </div>
          {modal.holders.some((hid) => canControlSeat(hid)) ? (
            <button
              type="button"
              className="btn-rune"
              data-mp-act={isMultiplayer ? `spartacus-pass-${mpSeat}` : "spartacus-pass"}
              onClick={isMultiplayer ? mpModalActsRef.current[`spartacus-pass-${mpSeat}`] : passSpart}
            >
              Müdahale Etme (Devam)
            </button>
          ) : (
            <p className="text-xs italic text-muted-foreground">⏳ Diğer oyuncular karar veriyor...</p>
          )}
        </div>
      );
    }

    if (modal.kind === "yikilanKibirPick") {
      const { def, atk, cfg } = modal;
      const yIdx = players[def].hand.indexOf("yikilan-kibir");
      players[atk].hand.forEach((cid, i) => {
        const c = cardById(cid);
        if (!c) return;
        mpBtn(`yikilan-${i}`, () => {
          if (yIdx !== -1) {
            removeCardFromHand(def, yIdx);
            sendToGrave("yikilan-kibir");
          }
          const stolen = removeCardFromHand(atk, i);
          if (stolen) returnCardToHand(def, stolen);
          addLog(`💔 Yıkılan Kibir! ${players[def].name}, ${players[atk].name}'ten kapalı 1 kart aldı!`);
          resolveAkinOutcome(cfg, false, "Savunma Zaferi");
        });
      });
      const skipYikilan = mpBtn("yikilan-skip", () => resolveAkinOutcome(cfg, false, "Savunma Zaferi"));
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Yıkılan Kibir">
          <h2 className="font-display text-lg tracking-widest text-gold">Yıkılan Kibir · Utanç Yürüyüşü</h2>
          <p className="text-xs text-parchment">
            {players[atk].name} zar avantajına rağmen akını kaybetti! {players[def].name}, rakibin elinden 1 kart seçebilirsin:
          </p>
          {!canControlSeat(def) ? (
            <p className="text-xs italic text-muted-foreground">{players[def].name} kart seçiyor...</p>
          ) : (
            <>
              <div className="flex w-full max-w-xs flex-col gap-1.5">
                {players[atk].hand.map((cid, i) => {
                  const c = cardById(cid);
                  if (!c) return null;
                  return (
                    <button
                      key={`${cid}-${i}`}
                      className="hand-card flex-row items-center gap-2"
                      data-mp-act={`yikilan-${i}`}
                      onClick={mpModalActsRef.current[`yikilan-${i}`]}
                    >
                      <CardThumb card={c} size="sm" />
                      <span className="font-display text-parchment">{c.name}</span>
                    </button>
                  );
                })}
              </div>
              <button className="btn-rune btn-blood" data-mp-act="yikilan-skip" onClick={skipYikilan}>
                Kullanma
              </button>
            </>
          )}
        </div>
      );
    }

    if (modal.kind === "kutsalIttifakOffer") {
      const { leader, holders } = modal;
      holders.forEach((hid) => {
        if (aiPlayers[hid]) return;
        mpBtn(`kutsal-use-${hid}`, () => {
          const kIdx = playersRef.current[hid].hand.indexOf("kutsal-ittifak");
          if (kIdx === -1) return;
          const leaderCities = getOwnedCities(leader, ownersRef.current);
          openModal({
            kind: "akinTarget",
            mode: "adjacent",
            actor: hid,
            cardIdx: kIdx,
            cardId: "kutsal-ittifak",
            allowedCities: leaderCities,
          });
        });
      });
      const passKutsal = mpBtn("kutsal-pass", () => {
        const cont = postDuelHookRef.current;
        postDuelHookRef.current = null;
        if (cont) cont();
        else finishInterruptedAkin();
      });
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Kutsal İttifak">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <h2 className="font-display text-lg tracking-widest text-gold">Kutsal İttifak · Haçlı Seferi</h2>
            {displayedAkinTimer !== null && (
              <span className={`rounded border px-2 py-0.5 text-xs font-bold ${displayedAkinTimer <= 3 ? "animate-pulse border-rose-400 bg-rose-950/90 text-rose-200" : "border-amber-400/60 bg-amber-950/80 text-amber-200"}`}>
                ⏱️ {displayedAkinTimer} sn
              </span>
            )}
          </div>
          <p className="text-xs text-parchment">
            {players[leader].name} {HOLY_WIN_GOAL - 1} Kutsal Şehre ulaştı (zafere 1 kaldı)! “Kutsal İttifak” ile +2 zarlı akın başlatmak isteyen var mı?
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {modal.holders
              .filter((hid) => canControlSeat(hid))
              .map((hid) => (
                <button
                  key={hid}
                  className="btn-rune"
                  data-mp-act={`kutsal-use-${hid}`}
                  onClick={mpModalActsRef.current[`kutsal-use-${hid}`]}
                >
                  <Swords className="h-4 w-4" /> {players[hid].name} (+2 Zar Akın)
                </button>
              ))}
          </div>
          {modal.holders.some((hid) => canControlSeat(hid)) ? (
            <button type="button" className="btn-rune btn-blood" data-mp-act="kutsal-pass" onClick={passKutsal}>
              Pas Geç
            </button>
          ) : (
            <p className="text-xs italic text-muted-foreground">⏳ Diğer oyuncular karar veriyor...</p>
          )}
        </div>
      );
    }

    if (modal.kind === "gumusAkceRedirect") {
      const { caster, victim, cardId, cardIdx, kindMode, duelCfg, altCities } = modal;
      const gIdx = players[victim].hand.indexOf("ekn-gumus-akce");
      const redirectTargets = players.filter((p) => p.id !== victim && p.id !== caster && activeSeats[p.id] !== false);
      const validAltCities = altCities ?? [];

      const payGumusAkce = () => {
        if (gIdx !== -1) {
          removeCardFromHand(victim, gIdx);
          sendToGrave("ekn-gumus-akce");
          stageCard(victim, "ekn-gumus-akce", "reaction", 3000);
        }
        addToBank(150);
        updatePlayers((ps) => ps.map((pl, i) => (i === victim ? { ...pl, soldiers: pl.soldiers - 150 } : pl)));
      };

      if (kindMode === "akin" && duelCfg) {
        validAltCities.forEach((sqId) =>
          mpBtn(`gumus-akin-${sqId}`, () => {
            const newDef = ownersRef.current[sqId].owner;
            if (newDef === null || newDef === duelCfg.atk) return;
            payGumusAkce();
            const sourceCard = duelCfg.cardId ? cardById(duelCfg.cardId) : undefined;
            const ignoresKale =
              Boolean(playersRef.current[duelCfg.atk].sahiTopuBuff) ||
              (sourceCard ? hasEffect(sourceCard, "kale_iptal") : false);
            const nextCfg: DuelConfig = {
              ...duelCfg,
              sq: sqId,
              def: newDef,
              kale: Boolean(ownersRef.current[sqId].kale) && !ignoresKale,
              kaleBonus: ownersRef.current[sqId].kaleBonus,
              gumusChecked: true,
            };
            addLog(
              `🪙 Gümüş Akçe! ${playersRef.current[victim].name} 150 Asker ödeyip ${playersRef.current[caster].name}'in akınını ${playersRef.current[newDef].name} (${boardData[sqId].name}) şehrine yönlendirdi!`,
            );
            proceedAkinWithCancelCheck(nextCfg);
          }),
        );
      } else {
        redirectTargets.forEach((p) =>
          mpBtn(`gumus-target-${p.id}`, () => {
            payGumusAkce();
            addLog(`🪙 Gümüş Akçe! ${playersRef.current[victim].name} 150 ödeyip kartı ${p.name}'e yönlendirdi!`);
            confirmPlayerPickAction(p.id, cardId, cardIdx, true);
          }),
        );
      }

      const keepAct = mpBtn("gumus-keep", () => {
        if (kindMode === "akin" && duelCfg) {
          proceedAkinWithCancelCheck({ ...duelCfg, gumusChecked: true });
        } else {
          confirmPlayerPickAction(victim, cardId, cardIdx, true);
        }
      });

      const canSee = canControlSeat(victim);
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Gümüş Akçe">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <h2 className="font-display text-lg tracking-widest text-gold">Gümüş Akçe</h2>
            {displayedAkinTimer !== null && (
              <span
                className={`rounded border px-2 py-0.5 text-[0.68rem] font-bold ${
                  displayedAkinTimer <= 3
                    ? "animate-pulse border-rose-400 bg-rose-950/90 text-rose-200"
                    : "border-amber-400/60 bg-amber-950/80 text-amber-200"
                }`}
              >
                ⏱️ {displayedAkinTimer} sn
              </span>
            )}
          </div>
          <p className="text-xs text-parchment">
            {kindMode === "akin" && duelCfg ? (
              <>
                {players[victim].name}: {players[caster].name} senin <span className="font-display">{boardData[duelCfg.sq].name}</span> şehrine akın başlattı! 150 Asker ödeyip akını başka bir oyuncunun şehrine yönlendirebilirsin:
              </>
            ) : (
              <>
                {players[victim].name}: {players[caster].name} sana “{cardById(cardId)?.name}” oynuyor. 150 Asker ödeyip bunu başka bir oyuncuya yönlendirebilirsin:
              </>
            )}
          </p>
          {!canSee ? (
            <p className="text-xs italic text-muted-foreground">⏳ {players[victim].name} Gümüş Akçe kararı veriyor...</p>
          ) : (
            <>
              <div className="flex flex-wrap justify-center gap-2">
                {kindMode === "akin" && duelCfg
                  ? validAltCities.map((sqId) => {
                      const sqOwnerId = owners[sqId].owner;
                      if (sqOwnerId === null) return null;
                      return (
                        <button
                          key={sqId}
                          type="button"
                          className="btn-rune btn-city flex items-center gap-1.5"
                          data-mp-act={`gumus-akin-${sqId}`}
                          onClick={mpModalActsRef.current[`gumus-akin-${sqId}`]}
                        >
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: players[sqOwnerId].color }} />
                          <span>{players[sqOwnerId].name.split(" ")[0]} · {boardData[sqId].name}</span>
                        </button>
                      );
                    })
                  : redirectTargets.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        className="btn-city flex items-center gap-1.5"
                        data-mp-act={`gumus-target-${p.id}`}
                        onClick={mpModalActsRef.current[`gumus-target-${p.id}`]}
                      >
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
                        {p.name}
                      </button>
                    ))}
              </div>
              <button type="button" className="btn-rune btn-blood" data-mp-act="gumus-keep" onClick={keepAct}>
                Kullanma (Hedef Ben Kalayım)
              </button>
            </>
          )}
        </div>
      );
    }

    if (modal.kind === "mudahaleSide") {
      const card = cardById(modal.cardId)!;
      const { atk, def, forbidDefSupport } = modal.duel.cfg;
      const isDebuff = hasEffect(card, "zar_rakip") && !hasEffect(card, "zar_destek");
      const truvaAtkPlus = mpBtn("mudahale-truva-atk-p2", () => applyMudahaleEffect(modal.actor, modal.cardIdx, modal.duel, "atk", 2));
      const truvaDefPlus = mpBtn("mudahale-truva-def-p2", () => applyMudahaleEffect(modal.actor, modal.cardIdx, modal.duel, "def", 2));
      const truvaAtkMinus = mpBtn("mudahale-truva-atk-m2", () => applyMudahaleEffect(modal.actor, modal.cardIdx, modal.duel, "atk", -2));
      const truvaDefMinus = mpBtn("mudahale-truva-def-m2", () => applyMudahaleEffect(modal.actor, modal.cardIdx, modal.duel, "def", -2));
      const sideAtkAct = mpBtn("mudahale-side-atk", () => applyMudahaleEffect(modal.actor, modal.cardIdx, modal.duel, "atk"));
      const sideDefAct = mpBtn("mudahale-side-def", () => applyMudahaleEffect(modal.actor, modal.cardIdx, modal.duel, "def"));
      const cancelMudahaleAct = mpBtn("mudahale-cancel", () => setModal(modal.duel));
      const canSee = canControlSeat(modal.actor);
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label={card.name}>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <h2 className="font-display text-lg tracking-widest text-gold">{card.name}</h2>
            {displayedAkinTimer !== null && (
              <span className={`rounded border px-2 py-0.5 text-[0.68rem] font-bold ${displayedAkinTimer <= 3 ? "animate-pulse border-rose-400 bg-rose-950/90 text-rose-200" : "border-amber-400/60 bg-amber-950/80 text-amber-200"}`}>
                ⏱️ {displayedAkinTimer} sn
              </span>
            )}
          </div>
          <p className="text-xs text-parchment">{card.text}</p>
          {!canSee ? (
            <p className="text-xs italic text-muted-foreground">⏳ {players[modal.actor].name} karar veriyor...</p>
          ) : (
            <>
              {card.id === "tepki-truva-ati" ? (
                <div className="flex flex-wrap justify-center gap-2">
                  <button type="button" className="btn-rune" data-mp-act="mudahale-truva-atk-p2" onClick={truvaAtkPlus}>
                    {players[atk].name}&apos;e +2 Ekle
                  </button>
                  <button
                    type="button"
                    className="btn-rune"
                    data-mp-act="mudahale-truva-def-p2"
                    disabled={forbidDefSupport}
                    onClick={truvaDefPlus}
                  >
                    {players[def].name}&apos;e +2 Ekle
                  </button>
                  <button
                    type="button"
                    className="btn-rune"
                    data-mp-act="mudahale-truva-atk-m2"
                    disabled={forbidDefSupport}
                    onClick={truvaAtkMinus}
                  >
                    {players[atk].name}&apos;den -2 Düşür
                  </button>
                  <button type="button" className="btn-rune" data-mp-act="mudahale-truva-def-m2" onClick={truvaDefMinus}>
                    {players[def].name}&apos;den -2 Düşür
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap justify-center gap-2">
                  <button type="button" className="btn-rune" data-mp-act="mudahale-side-atk" onClick={sideAtkAct}>
                    {isDebuff ? `${players[atk].name}'i Düşür` : `${players[atk].name}'i Destekle`}
                  </button>
                  <button
                    type="button"
                    className="btn-rune"
                    data-mp-act="mudahale-side-def"
                    disabled={!isDebuff && forbidDefSupport}
                    onClick={sideDefAct}
                  >
                    {isDebuff ? `${players[def].name}'i Düşür` : `${players[def].name}'i Destekle`}
                  </button>
                </div>
              )}
              <button type="button" className="btn-rune btn-blood" data-mp-act="mudahale-cancel" onClick={cancelMudahaleAct}>
                Vazgeç
              </button>
            </>
          )}
        </div>
      );
    }

    if (modal.kind === "milisOffer") {
      const { duel: dModal, cardIdx } = modal;
      const defId = dModal.cfg.def;
      const tiers = [1, 2, 3];
      tiers.forEach((lvl) => {
        mpBtn(`milis-tier-${lvl}`, () => {
          const cost = lvl * 100;
          if (playersRef.current[defId].soldiers < cost) return;
          duelTempRef.current = dModal;
          playWithReaction(
            defId,
            cardIdx,
            () => {
              const prev = duelTempRef.current!;
              duelTempRef.current = null;
              addToBank(cost);
              updatePlayers((ps) => ps.map((p, i) => (i === defId ? { ...p, soldiers: p.soldiers - cost } : p)));
              addLog(`🛡️ Milis Kuvvetleri: ${playersRef.current[defId].name} bankaya ${cost} Asker ödeyip +${lvl} savunma zarı aldı!`);
              setModal({
                ...prev,
                cfg: { ...prev.cfg, defBonus: prev.cfg.defBonus + lvl, defCardsUsed: prev.cfg.defCardsUsed + 1 },
              });
              setPhase("modal");
            },
            () => {
              const prev = duelTempRef.current!;
              duelTempRef.current = null;
              setModal(prev);
              setPhase("modal");
            },
          );
        });
      });
      const cancelMilis = mpBtn("milis-cancel", () => setModal(dModal));
      const canSee = canControlSeat(defId);
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Milis Kuvvetleri">
          <h2 className="font-display text-lg tracking-widest text-gold">Milis Kuvvetleri</h2>
          <p className="text-xs text-parchment">
            Sunağa ödediğin her 100 Asker karşılığında zarına +1 savunma bonusu ekle (en fazla +3):
          </p>
          {!canSee ? (
            <p className="text-xs italic text-muted-foreground">⏳ {players[defId].name} karar veriyor...</p>
          ) : (
            <>
              <div className="flex flex-wrap justify-center gap-2">
                {tiers.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    className="btn-rune"
                    data-mp-act={`milis-tier-${lvl}`}
                    disabled={players[defId].soldiers < lvl * 100}
                    onClick={mpModalActsRef.current[`milis-tier-${lvl}`]}
                  >
                    +{lvl} Zar ({lvl * 100} Asker)
                  </button>
                ))}
              </div>
              <button type="button" className="btn-rune btn-blood" data-mp-act="milis-cancel" onClick={cancelMilis}>
                Vazgeç
              </button>
            </>
          )}
        </div>
      );
    }

    if (modal.kind === "kiralikOffer") {
      const { duel: dModal, cardIdx, actor } = modal;
      const { atk, def, forbidDefSupport } = dModal.cfg;
      const tiers = [1, 2, 3];
      (["atk", "def"] as const).forEach((side) => {
        tiers.forEach((lvl) => {
          mpBtn(`kiralik-${side}-${lvl}`, () => {
            const cost = lvl * 200;
            const receiver = side === "atk" ? atk : def;
            if (playersRef.current[actor].soldiers < cost) return;
            duelTempRef.current = dModal;
            playWithReaction(
              actor,
              cardIdx,
              () => {
                const prev = duelTempRef.current!;
                duelTempRef.current = null;
                updatePlayers((ps) =>
                  ps.map((p, i) =>
                    i === actor ? { ...p, soldiers: p.soldiers - cost } : i === receiver ? { ...p, soldiers: p.soldiers + cost } : p,
                  ),
                );
                addLog(
                  `⚔️ Kiralık Kılıçlar! ${playersRef.current[actor].name}, ${playersRef.current[receiver].name}'e ${cost} Asker vererek +${lvl} zar kazandırdı!`,
                );
                const nextCfg = { ...prev.cfg };
                if (side === "atk") nextCfg.atkBonus += lvl;
                else nextCfg.defBonus += lvl;
                setModal({ ...prev, cfg: nextCfg, intervenedBy: [...prev.intervenedBy, actor] });
                setPhase("modal");
              },
              () => {
                const prev = duelTempRef.current!;
                duelTempRef.current = null;
                setModal(prev);
                setPhase("modal");
              },
            );
          });
        });
      });
      const cancelKiralik = mpBtn("kiralik-cancel", () => setModal(dModal));
      const canSee = canControlSeat(actor);
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Kiralık Kılıçlar">
          <h2 className="font-display text-lg tracking-widest text-gold">Kiralık Kılıçlar</h2>
          <p className="text-xs text-parchment">
            Desteklediğin oyuncuya verdiğin her 200 Asker karşılığında zarına +1 eklenir:
          </p>
          {!canSee ? (
            <p className="text-xs italic text-muted-foreground">⏳ {players[actor].name} karar veriyor...</p>
          ) : (
            <>
              <div className="flex w-full max-w-sm flex-col gap-2">
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <span className="text-xs font-display text-gold">{players[atk].name}:</span>
                  {tiers.map((lvl) => (
                    <button
                      key={`a-${lvl}`}
                      type="button"
                      className="btn-rune px-2 py-1 text-xs"
                      data-mp-act={`kiralik-atk-${lvl}`}
                      disabled={players[actor].soldiers < lvl * 200}
                      onClick={mpModalActsRef.current[`kiralik-atk-${lvl}`]}
                    >
                      +{lvl} ({lvl * 200}A)
                    </button>
                  ))}
                </div>
                {!forbidDefSupport && (
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <span className="text-xs font-display text-gold">{players[def].name}:</span>
                    {tiers.map((lvl) => (
                      <button
                        key={`d-${lvl}`}
                        type="button"
                        className="btn-rune px-2 py-1 text-xs"
                        data-mp-act={`kiralik-def-${lvl}`}
                        disabled={players[actor].soldiers < lvl * 200}
                        onClick={mpModalActsRef.current[`kiralik-def-${lvl}`]}
                      >
                        +{lvl} ({lvl * 200}A)
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button type="button" className="btn-rune btn-blood" data-mp-act="kiralik-cancel" onClick={cancelKiralik}>
                Vazgeç
              </button>
            </>
          )}
        </div>
      );
    }

    if (modal.kind === "wendigo") {
      const { cfg, step, currentActor, burnedAtk, burnedDef } = modal;
      const actorId = currentActor === "atk" ? cfg.atk : cfg.def;
      const canBurn = players[actorId].soldiers >= step;
      const burnAct = mpBtn("wendigo-burn", () => stepWendigo(modal, "burn"));
      const withdrawAct = mpBtn("wendigo-withdraw", () => stepWendigo(modal, "withdraw"));
      const canSee = canControlSeat(actorId);
      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Wendigo">
          <h2 className="font-display text-xl tracking-widest text-gold">Wendigo · Açlık Oyunları</h2>
          <p className="text-xs text-parchment">
            Hedef: <span className="font-display">{boardData[cfg.sq].name}</span> (Zarsız düello — sırayla 50'şer asker yakılır)
          </p>
          <div className="flex w-full max-w-md items-stretch justify-between gap-2">
            <div className={`duel-col duel-col-atk ${currentActor === "atk" ? "duel-col-turn border-amber-400" : ""}`}>
              <span className="rounded bg-rose-700/85 px-1.5 py-0.5 text-[0.55rem] font-bold tracking-wider text-rose-100 uppercase">
                Saldıran
              </span>
              <PlayerAvatar player={players[cfg.atk]} size="lg" />
              <div className="font-display text-xs sm:text-sm text-parchment truncate max-w-full">{players[cfg.atk].name}</div>
              <div className="text-[0.68rem] text-muted-foreground">Kalan: {players[cfg.atk].soldiers}A</div>
              <div className="text-[0.7rem] text-ember">Yakılan: {burnedAtk}</div>
            </div>
            <WarClashEmblem />
            <div className={`duel-col duel-col-def ${currentActor === "def" ? "duel-col-turn border-amber-400" : ""}`}>
              <span className="rounded bg-sky-700/85 px-1.5 py-0.5 text-[0.55rem] font-bold tracking-wider text-sky-100 uppercase">
                Savunan
              </span>
              <PlayerAvatar player={players[cfg.def]} size="lg" />
              <div className="font-display text-xs sm:text-sm text-parchment truncate max-w-full">{players[cfg.def].name}</div>
              <div className="text-[0.68rem] text-muted-foreground">Kalan: {players[cfg.def].soldiers}A</div>
              <div className="text-[0.7rem] text-ember">Yakılan: {burnedDef}</div>
            </div>
          </div>
          <p className="font-display text-sm text-gold">Sıra: {players[actorId].name}</p>
          {!canSee ? (
            <p className="text-xs italic text-muted-foreground">⏳ {players[actorId].name} karar veriyor...</p>
          ) : (
            <div className="flex gap-3">
              <button type="button" className="btn-rune" data-mp-act="wendigo-burn" disabled={!canBurn} onClick={burnAct}>
                <Flame className="h-4 w-4" /> 50 Asker Yak
              </button>
              <button type="button" className="btn-rune btn-blood" data-mp-act="wendigo-withdraw" onClick={withdrawAct}>
                Savaştan Çekil
              </button>
            </div>
          )}
        </div>
      );
    }

    if (modal.kind === "duel") {
      const { cfg, rolls, intervenedBy } = modal;
      const { atk, def, sq, kale } = cfg;
      const step = rolls.length;
      const done = step === 4;
      const rawA = cfg.atkKurtAdam12 ? 12 : (rolls[0] ?? 0) + (rolls[2] ?? 0);
      const rawD = cfg.defForced12 ? 12 : (rolls[1] ?? 0) + (rolls[3] ?? 0);
      const aTot = rawA + cfg.atkBonus;
      const dTot = rawD + (kale ? cfg.kaleBonus : 0) + cfg.defBonus;
      const doubleHit = done && cfg.doubleDiceLoot > 0 && rolls[0] === rolls[2];
      let won = doubleHit || (cfg.tieWinsAtk ? aTot >= dTot : aTot > dTot);
      if (cfg.reverseWinner && !doubleHit) won = aTot < dTot;
      if (cfg.defIronWill && !doubleHit && won && aTot - dTot <= 2) won = false;
      const razed = owners[sq].taht || owners[sq].kale;

      const isDuelPlayableCard = (c: CardDef, actor: number) => {
        if (!c || players[actor].lockedCards.includes(c.id)) return false;
        if (isMudahaleCard(c) || c.id === "yeni-neme") return false;
        if (actor === atk && cfg.forbidAtkCards) return false;
        if (actor === atk && cfg.forbidAtkAfterDice && done) return false;
        if (actor === def && cfg.forbidDefAfterDice && done) return false;

        if (c.id === "yeni-tugrul-bey") {
          return done && ((actor === atk && !modal.atkRerolled) || (actor === def && !modal.defRerolled));
        }
        if (c.id === "yeni-ceren-taktigi") {
          return (
            !modal.bamsiDice &&
            !modal.cerberusDice &&
            ((actor === atk && rolls.length >= 1 && !modal.atkFlipped) ||
              (actor === def && rolls.length >= 2 && !modal.defFlipped))
          );
        }
        if (c.id === "yeni-piri-reis") {
          return (
            (actor === atk && rolls.length <= 2 && !modal.atkPiriReis) ||
            (actor === def && rolls.length <= 3 && !modal.defPiriReis)
          );
        }
        if (c.id === "yeni-bamsi-beyrek") {
          return actor === atk && !done && !modal.bamsiDice && cfg.atkRollMinMaxMode !== "3dropLow";
        }
        if (c.id === "yeni-kurt-adam") return actor === atk && done && rolls[0] === rolls[2] && !cfg.atkKurtAdam12;
        if (c.id === "etki-timur-fil") return actor === atk && done && !won;
        if (c.id === "yeni-sahmeran") return done && ((actor === atk && !won) || (actor === def && won));
        if (c.id === "yeni-yagma-ve-talan") return actor === atk && done && won;
        if (c.id === "yeni-meckey") return actor === atk && done && won;
        if (c.id === "savunma-kursad-yemini") {
          return actor === def && !cfg.defForced12 && players[atk].soldiers >= players[def].soldiers + 500;
        }
        if (c.id === "savunma-mohac-tuzagi") return actor === def && done && rolls[0] + rolls[2] >= 10;
        if (c.id === "yeni-lagimcilar" || c.id === "yeni-sahi-topu" || c.id === "yeni-sazakan") return !done && kale;
        if (c.id === "tepki-ters-pusat" || c.id === "kendi-esitlik") return !done;
        if (c.id === "ekn-gok-tengri-kudreti" || c.id === "yeni-ayihilar" || c.id === "yeni-ocu" || c.id === "yeni-surele" || c.id === "yeni-cengizhan") {
          return !done && actor === atk;
        }
        if (c.id === "yeni-celik-irade") {
          return done && actor === def && won && aTot - dTot <= 2;
        }
        if (c.id === "yeni-milis-kuvvetleri") {
          return !done && actor === def && kale && players[def].soldiers >= 100;
        }
        if (c.id === "yeni-hinkir-munkur") {
          return !done && actor === def;
        }
        if (c.id === "yeni-cerberus") return actor === def && !done && !modal.cerberusDice && cfg.defRollMinMaxMode !== "3pickHigh2";
        if (c.id === "yeni-alparslan-pususu") return actor === def && !done && !modal.cerberusDice && !cfg.defCounterAkinOnWin;
        if (c.id === "yeni-albis" || c.id === "yeni-minotaur" || c.id === "yeni-demirkiynak") {
          return !done && actor === def;
        }
        if (c.id === "yeni-gulyabani") return rolls.length === 0 && actor === def;
        if (c.id === "yeni-yuvha") {
          return (
            !done &&
            actor === def &&
            (cfg.atkBonus > 0 ||
              !kale ||
              Boolean(cfg.cardId) ||
              cfg.atkRollMinMaxMode !== undefined ||
              cfg.winStealSoldiers > 0 ||
              cfg.winBankBonus > 0)
          );
        }
        if (c.olay === "zar_oncesi") return !done;
        if (c.olay === "zar_sonrasi") return done;
        if (c.set === "Zar A") return true;
        return isZarModCard(c);
      };

      const atkDuelCards = players[atk].hand
        .map((cid, idx) => ({ cid, idx, card: cardById(cid)! }))
        .filter((x) => x.card && isDuelPlayableCard(x.card, atk));

      const defAllowed = !cfg.forbidDefDiceCards && !cfg.forbidDefClosed && (cfg.defCardLimit === null || cfg.defCardsUsed < cfg.defCardLimit);
      const defDuelCards = defAllowed
        ? players[def].hand
            .map((cid, idx) => ({ cid, idx, card: cardById(cid)! }))
            .filter((x) => x.card && isDuelPlayableCard(x.card, def))
        : [];

      const bystanders = players
        .filter((p) => p.id !== atk && p.id !== def && !intervenedBy.includes(p.id) && p.noCardPlayTurns === 0)
        .flatMap((p) =>
          p.hand
            .map((cid, idx) => ({ pid: p.id, cid, idx, card: cardById(cid)! }))
            .filter((x) => {
              if (!x.card || p.lockedCards.includes(x.card.id)) return false;
              if (x.card.id === "yeni-neme") return true;
              if (x.card.id === "yeni-kiralik-kiliclar") return !done && p.soldiers >= 200;
              if (!isMudahaleCard(x.card)) return false;
              if (x.card.olay === "zar_oncesi" && done) return false;
              if (x.card.olay === "zar_sonrasi" && !done) return false;
              if (cfg.forbidDefSupport && getEffect(x.card, "zar_rakip")?.hedef_saldiran) return false;
              return true;
            }),
        );

      atkDuelCards.forEach((x) => mpBtn(`duel-atk-${x.idx}`, () => playDuelSpecialCard(atk, x.idx)));
      defDuelCards.forEach((x) => mpBtn(`duel-def-${x.idx}`, () => playDuelSpecialCard(def, x.idx)));
      bystanders.forEach((x) => mpBtn(`duel-mid-${x.pid}-${x.idx}`, () => startMudahaleCard(x.pid, x.idx)));

      const visibleAtkCards = canControlSeat(atk) ? atkDuelCards : [];
      const visibleDefCards = canControlSeat(def) ? defDuelCards : [];
      const visibleBystanders = bystanders.filter((x) => canControlSeat(x.pid));
      const duelPlayableItems = [
        ...visibleAtkCards.map((x) => ({
          key: `az-${x.idx}`,
          act: `duel-atk-${x.idx}`,
          ownerId: atk,
          card: x.card,
          isBlood: false,
        })),
        ...visibleDefCards.map((x) => ({
          key: `dz-${x.idx}`,
          act: `duel-def-${x.idx}`,
          ownerId: def,
          card: x.card,
          isBlood: false,
        })),
        ...visibleBystanders.map((x) => ({
          key: `m-${x.pid}-${x.idx}`,
          act: `duel-mid-${x.pid}-${x.idx}`,
          ownerId: x.pid,
          card: x.card,
          isBlood: true,
        })),
      ];
      const curRoller = step === 0 || step === 2 ? atk : def;

      const column = (pi: number, label: string, vals: (number | undefined)[], bonus: number, total: number, isDef: boolean) => {
        const isActingNow = !done && curRoller === pi;
        return (
          <div className={`duel-col ${isDef ? "duel-col-def" : "duel-col-atk"} ${isActingNow ? "duel-col-turn" : ""}`}>
            <span
              className={`rounded px-1.5 py-0.5 text-[0.55rem] font-bold tracking-wider uppercase ${
                isDef ? "bg-sky-700/85 text-sky-100" : "bg-rose-700/85 text-rose-100"
              }`}
            >
              {label}
            </span>
            <PlayerAvatar player={players[pi]} size="lg" />
            <div className="flex max-w-full items-center justify-center gap-1 font-display text-xs sm:text-sm text-parchment">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: players[pi].color }} />
              <span className="truncate">{players[pi].name}</span>
            </div>
            <div className="duel-rolls">
              {vals.map((v, i) => (
                <span key={i} className={`duel-slot ${v !== undefined ? "duel-slot-filled" : ""}`}>
                  {v ?? "–"}
                </span>
              ))}
            </div>
            {isDef && kale && <div className="text-[0.68rem] text-gold">+{cfg.kaleBonus} Kale</div>}
            {isDef && cfg.defForced12 && <div className="text-[0.68rem] text-amber-300">Kürşad: 12</div>}
            {!isDef && cfg.atkKurtAdam12 && <div className="text-[0.68rem] text-amber-300">Kurt Adam: 12</div>}
            {bonus !== 0 && (
              <div className={`text-[0.68rem] ${bonus > 0 ? "text-emerald-300" : "text-rose-400"}`}>
                {bonus > 0 ? `+${bonus}` : bonus} Kart/Etki
              </div>
            )}
            <div className="font-display text-base sm:text-lg font-bold text-gold">Toplam: {total}</div>
          </div>
        );
      };

      return (
        <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Akın Düellosu">
          <div className="flex flex-wrap items-center justify-center gap-2 shrink-0">
            <h2 className="font-display text-base sm:text-xl tracking-widest text-gold">
              Akın Düellosu{cfg.subedeyStep ? ` (${cfg.subedeyStep}/2)` : ""}
            </h2>
            {displayedAkinTimer !== null && (
              <span
                className={`rounded border px-2 py-0.5 text-xs font-bold ${
                  displayedAkinTimer <= 3
                    ? "animate-pulse border-rose-400 bg-rose-950/90 text-rose-200"
                    : "border-amber-400/60 bg-amber-950/80 text-amber-200"
                }`}
              >
                ⏱️ {displayedAkinTimer} sn
              </span>
            )}
          </div>
          <p className="text-[0.72rem] sm:text-xs text-parchment shrink-0">
            Hedef: <span className="font-display">{boardData[sq].name}</span>
            {owners[sq].taht && " · Taht"}
            {owners[sq].kale && (kale ? ` · Kale (+${cfg.kaleBonus})` : " · Kale (Aşıldı)")}
            {cfg.tieWinsAtk && " · Eşitlikte Saldıran"}
            {cfg.reverseWinner && " · Ters Pusat (Düşük Kazanır)"}
            {cfg.defCardLimit !== null && ` · Zemberek (Savunma ${cfg.defCardsUsed}/${cfg.defCardLimit})`}
          </p>
          <div className="flex w-full max-w-md shrink-0 items-stretch justify-between gap-1.5 sm:gap-2">
            {column(atk, "Saldıran", [rolls[0], rolls[2]], cfg.atkBonus, aTot, false)}
            <WarClashEmblem />
            {column(def, "Savunan", [rolls[1], rolls[3]], cfg.defBonus, dTot, true)}
          </div>

          {cfg.openDefHand && canControlSeat(atk) && (
            <div className="w-full max-w-md shrink-0 rounded border border-amber-500/20 bg-black/30 px-2 py-1 text-[0.65rem] text-amber-200">
              ☀️ Gün Han (Açık El — Yalnızca Saldıran Görür): {players[def].hand.map((id) => cardById(id)?.name).join(", ") || "Boş"}
            </div>
          )}

          <div aria-live="polite" className="shrink-0 text-xs sm:text-sm font-semibold text-parchment">
            {done
              ? won
                ? `${players[atk].name} ${doubleHit ? "Çift Zar ile " : ""}kazandı!`
                : `${boardData[sq].name} ${players[def].name} elinde kaldı.`
              : DUEL_STEPS[step]}
            {done && razed && <span className="ml-1.5 text-[0.7rem] font-normal text-muted-foreground">(Taht ve Kale yıkılacak)</span>}
          </div>

          <div className="flex w-full max-w-md shrink-0 flex-wrap items-center justify-center gap-3">
            <Die rot={dRot} rolling={dRolling} />
            <div className="flex flex-col items-center gap-1.5">
              {modal.piriPendingRoll ? (
                (() => {
                  const pending = modal.piriPendingRoll!;
                  const actorId = pending.actor === "atk" ? atk : def;
                  const piriNormalAct = mpBtn("duel-piri-normal", () => {
                    const nextPiri =
                      pending.actor === "atk"
                        ? { atkPiriReis: pending.step >= 2 ? false : modal.atkPiriReis }
                        : { defPiriReis: pending.step >= 3 ? false : modal.defPiriReis };
                    addLog(`🧭 Piri Reis: ${players[actorId].name} gelen zarı (${pending.val}) kullandı.`);
                    if (rolls.length === 3) setDuelUnlockAt(Date.now() + 7000);
                    setModal({
                      ...modal,
                      rolls: [...rolls, pending.val],
                      piriPendingRoll: undefined,
                      ...nextPiri,
                    });
                  });
                  const piriFlipAct = mpBtn("duel-piri-flip", () => {
                    const flippedVal = 7 - pending.val;
                    const nextPiri = pending.actor === "atk" ? { atkPiriReis: false } : { defPiriReis: false };
                    addLog(`🧭 Piri Reis! ${players[actorId].name} zarını ters çevirdi: ${pending.val} → ${flippedVal}!`);
                    if (rolls.length === 3) setDuelUnlockAt(Date.now() + 7000);
                    setModal({
                      ...modal,
                      rolls: [...rolls, flippedVal],
                      piriPendingRoll: undefined,
                      ...nextPiri,
                    });
                  });
                  return (
                    <div className="flex w-full max-w-md flex-col items-center gap-1.5 rounded border border-amber-400/50 bg-black/55 p-2">
                      <div className="font-display text-xs tracking-wider text-gold">
                        🧭 Piri Reis&apos;in Pusulası — {players[actorId].name} (Gelen: {pending.val}, Ters: {7 - pending.val})
                      </div>
                      {!canControlSeat(actorId) ? (
                        <p className="text-xs italic text-muted-foreground">Pusula seçimi bekleniyor...</p>
                      ) : (
                        <div className="flex flex-wrap justify-center gap-2">
                          <button type="button" className="btn-rune px-3 py-1 text-xs" data-mp-act="duel-piri-normal" onClick={piriNormalAct}>
                            Normal Kullan ({pending.val})
                          </button>
                          <button type="button" className="btn-rune px-3 py-1 text-xs" data-mp-act="duel-piri-flip" onClick={piriFlipAct}>
                            Ters Yüz Kullan ({7 - pending.val})
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()
              ) : modal.cerenPickFor ? (
                (() => {
                  const isAtkPick = modal.cerenPickFor === "atk";
                  const actorId = isAtkPick ? atk : def;
                  const i1 = isAtkPick ? 0 : 1;
                  const i2 = isAtkPick ? 2 : 3;
                  const v1 = rolls[i1];
                  const v2 = rolls[i2];
                  const applyFlip = (rollIdx: number, oldVal: number) => {
                    const newVal = 7 - oldVal;
                    const nextRolls = [...rolls];
                    nextRolls[rollIdx] = newVal;
                    addLog(`🔄 Ceren Taktiği! ${players[actorId].name} zarını çevirdi: ${oldVal} → ${newVal}!`);
                    setModal({
                      ...modal,
                      rolls: nextRolls,
                      cerenPickFor: undefined,
                      ...(isAtkPick ? { atkFlipped: true } : { defFlipped: true }),
                    });
                  };
                  const ceren1 = mpBtn("duel-ceren-1", () => applyFlip(i1, v1));
                  const ceren2 = mpBtn("duel-ceren-2", () => applyFlip(i2, v2));
                  return (
                    <div className="flex w-full max-w-md flex-col items-center gap-1.5 rounded border border-amber-400/50 bg-black/55 p-2">
                      <div className="font-display text-xs tracking-wider text-gold">
                        🔄 Ceren Taktiği — Hangi zarını ters çevireceksin? ({players[actorId].name})
                      </div>
                      {!canControlSeat(actorId) ? (
                        <p className="text-xs italic text-muted-foreground">Zar çevirme seçimi bekleniyor...</p>
                      ) : (
                        <div className="flex flex-wrap justify-center gap-2">
                          <button type="button" className="btn-rune px-3 py-1 text-xs" data-mp-act="duel-ceren-1" onClick={ceren1}>
                            1. Zar: {v1} → {7 - v1}
                          </button>
                          <button type="button" className="btn-rune px-3 py-1 text-xs" data-mp-act="duel-ceren-2" onClick={ceren2}>
                            2. Zar: {v2} → {7 - v2}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()
              ) : modal.bamsiDice && !done ? (
                (() => {
                  modal.bamsiDice.forEach((_, dIdx) => {
                    mpBtn(`duel-bamsi-pick-${dIdx}`, () => {
                      const cur = modal.bamsiPicked ?? [];
                      const next = cur.includes(dIdx)
                        ? cur.filter((x) => x !== dIdx)
                        : cur.length < 2
                          ? [...cur, dIdx]
                          : [cur[1], dIdx];
                      setModal({ ...modal, bamsiPicked: next });
                    });
                  });
                  const bamsiConfirm = mpBtn("duel-bamsi-confirm", () => {
                    const picks = modal.bamsiPicked ?? [];
                    if (picks.length !== 2 || !modal.bamsiDice) return;
                    const vA = modal.bamsiDice[picks[0]];
                    const vB = modal.bamsiDice[picks[1]];
                    addLog(`⚔️ Bamsı Beyrek (3 zar: ${modal.bamsiDice.join(", ")}) → seçilenler: ${vA} + ${vB}`);
                    setModal({
                      ...modal,
                      rolls: [vA, rolls[1], vB],
                      bamsiDice: undefined,
                      bamsiPicked: undefined,
                    });
                  });
                  return (
                    <div className="flex w-full max-w-md flex-col items-center gap-1.5 rounded border border-amber-400/50 bg-black/55 p-2">
                      <div className="font-display text-xs tracking-wider text-gold">
                        ⚔️ Bamsı Beyrek (3 Zardan 2&apos;sini Seç — {players[atk].name})
                      </div>
                      <div className="flex items-center gap-2.5">
                        {modal.bamsiDice.map((val, dIdx) => {
                          const selected = (modal.bamsiPicked ?? []).includes(dIdx);
                          return (
                            <button
                              key={dIdx}
                              type="button"
                              disabled={!canControlSeat(atk)}
                              data-mp-act={`duel-bamsi-pick-${dIdx}`}
                              onClick={mpModalActsRef.current[`duel-bamsi-pick-${dIdx}`]}
                              className={`flex h-10 w-10 items-center justify-center rounded-md border-2 font-display text-base font-bold transition ${
                                selected
                                  ? "border-amber-300 bg-amber-900/75 text-amber-100 shadow-[0_0_12px_rgba(251,191,36,0.6)] scale-105"
                                  : "border-stone-600 bg-stone-900/80 text-stone-400 hover:border-amber-500/60"
                              }`}
                            >
                              {val}
                            </button>
                          );
                        })}
                      </div>
                      {!canControlSeat(atk) ? (
                        <p className="text-xs italic text-muted-foreground">{players[atk].name} zar seçiyor...</p>
                      ) : (
                        <button
                          type="button"
                          disabled={(modal.bamsiPicked ?? []).length !== 2}
                          data-mp-act="duel-bamsi-confirm"
                          onClick={bamsiConfirm}
                          className="btn-rune px-3 py-1 text-xs disabled:opacity-45"
                        >
                          Seçili 2 Zarı Onayla ({(modal.bamsiPicked ?? []).map((i) => modal.bamsiDice![i]).join(" + ")})
                        </button>
                      )}
                    </div>
                  );
                })()
              ) : modal.cerberusDice && !done ? (
                (() => {
                  modal.cerberusDice.forEach((_, dIdx) => {
                    mpBtn(`duel-cerberus-pick-${dIdx}`, () => {
                      const cur = modal.cerberusPicked ?? [];
                      const next = cur.includes(dIdx)
                        ? cur.filter((x) => x !== dIdx)
                        : cur.length < 2
                          ? [...cur, dIdx]
                          : [cur[1], dIdx];
                      setModal({ ...modal, cerberusPicked: next });
                    });
                  });
                  const threeDiceLabel =
                    (modal.defThreeDiceSource ?? (cfg.defCounterAkinOnWin ? "alparslan" : "cerberus")) === "alparslan"
                      ? "🦁 Sultan Alparslan'ın Pususu"
                      : "🐺 Cerberus";
                  const cerbConfirm = mpBtn("duel-cerberus-confirm", () => {
                    const picks = modal.cerberusPicked ?? [];
                    if (picks.length !== 2 || !modal.cerberusDice) return;
                    const vA = modal.cerberusDice[picks[0]];
                    const vB = modal.cerberusDice[picks[1]];
                    addLog(`${threeDiceLabel} (3 zar: ${modal.cerberusDice.join(", ")}) → seçilenler: ${vA} + ${vB}`);
                    setDuelUnlockAt(Date.now() + 7000);
                    setModal({
                      ...modal,
                      rolls: [rolls[0], vA, rolls[2], vB],
                      cerberusDice: undefined,
                      cerberusPicked: undefined,
                    });
                  });
                  return (
                    <div className="flex w-full max-w-md flex-col items-center gap-1.5 rounded border border-amber-400/50 bg-black/55 p-2">
                      <div className="font-display text-xs tracking-wider text-gold">
                        {threeDiceLabel} (3 Zardan 2&apos;sini Seç — {players[def].name})
                      </div>
                      <div className="flex items-center gap-2.5">
                        {modal.cerberusDice.map((val, dIdx) => {
                          const selected = (modal.cerberusPicked ?? []).includes(dIdx);
                          return (
                            <button
                              key={dIdx}
                              type="button"
                              disabled={!canControlSeat(def)}
                              data-mp-act={`duel-cerberus-pick-${dIdx}`}
                              onClick={mpModalActsRef.current[`duel-cerberus-pick-${dIdx}`]}
                              className={`flex h-10 w-10 items-center justify-center rounded-md border-2 font-display text-base font-bold transition ${
                                selected
                                  ? "border-amber-300 bg-amber-900/75 text-amber-100 shadow-[0_0_12px_rgba(251,191,36,0.6)] scale-105"
                                  : "border-stone-600 bg-stone-900/80 text-stone-400 hover:border-amber-500/60"
                              }`}
                            >
                              {val}
                            </button>
                          );
                        })}
                      </div>
                      {!canControlSeat(def) ? (
                        <p className="text-xs italic text-muted-foreground">{players[def].name} zar seçiyor...</p>
                      ) : (
                        <button
                          type="button"
                          disabled={(modal.cerberusPicked ?? []).length !== 2}
                          data-mp-act="duel-cerberus-confirm"
                          onClick={cerbConfirm}
                          className="btn-rune px-3 py-1 text-xs disabled:opacity-45"
                        >
                          Seçili 2 Zarı Onayla ({(modal.cerberusPicked ?? []).map((i) => modal.cerberusDice![i]).join(" + ")})
                        </button>
                      )}
                    </div>
                  );
                })()
              ) : done ? (
                (() => {
                  const lockRemainMs = Math.max(0, duelUnlockAt - Math.max(duelLockNow, Date.now()));
                  const lockSec = Math.ceil(lockRemainMs / 1000);
                  const locked = lockRemainMs > 0;
                  const finishAct = mpBtn("duel-finish", () => finishDuel(modal));
                  const retryAct = mpBtn("duel-retry", () => {
                    const retryCost = cfg.retryCostOnLose!;
                    addToBank(retryCost);
                    updatePlayers((ps) => ps.map((p, i) => (i === atk ? { ...p, soldiers: p.soldiers - retryCost } : p)));
                    addLog(`🩸 Kan Sarhoşluğu! ${players[atk].name} ${retryCost} Asker ödeyip yeniden zar atıyor!`);
                    setDuelUnlockAt(0);
                    setModal({ ...modal, rolls: [] });
                  });
                  const atillaAct = mpBtn("duel-atilla", () => finishDuel(modal, true));
                  const canFinishDuel =
                    !isViewerOnly && (canControlSeat(atk) || canControlSeat(def) || visibleBystanders.length > 0);
                  return (
                    <div className="flex flex-col items-center gap-1.5">
                      {locked && (
                        <span className="text-[0.68rem] text-amber-300/90">
                          ⏳ Kart / müdahale süresi: {lockSec} sn
                        </span>
                      )}
                      {!canFinishDuel ? (
                        <p className="text-xs italic text-muted-foreground">⏳ Düello sonuçlanıyor...</p>
                      ) : (
                        <div className="flex flex-wrap justify-center gap-2">
                          <button
                            type="button"
                            className="btn-rune px-4 py-2 text-xs sm:text-sm font-bold"
                            disabled={locked}
                            data-mp-act="duel-finish"
                            onClick={finishAct}
                          >
                            {locked ? `Devam (${lockSec}sn)` : "Devam"}
                          </button>
                          {cfg.retryCostOnLose && !won && players[atk].soldiers >= cfg.retryCostOnLose && canControlSeat(atk) && (
                            <button
                              type="button"
                              className="btn-rune"
                              data-mp-act="duel-retry"
                              onClick={retryAct}
                            >
                              {cfg.retryCostOnLose} Öde & Tekrar Dene
                            </button>
                          )}
                          {cfg.atillaOptOut && !won && canControlSeat(atk) && (
                            <button
                              type="button"
                              className="btn-rune btn-blood"
                              data-mp-act="duel-atilla"
                              onClick={atillaAct}
                            >
                              Atilla: Cezasız Çekil
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()
              ) : (
                <button
                  className="btn-rune px-4 py-2 text-xs sm:text-sm font-bold"
                  data-mp-act="duel-roll"
                  onClick={mpBtn("duel-roll", duelRoll)}
                  disabled={dRolling || !canControlSeat(curRoller)}
                >
                  <Dices className="h-4 w-4" />{" "}
                  {!canControlSeat(curRoller)
                    ? `${players[curRoller].name} zar atıyor...`
                    : "Zar At"}
                </button>
              )}
            </div>
          </div>

          {!dRolling &&
            !modal.bamsiDice &&
            !modal.cerberusDice &&
            !modal.piriPendingRoll &&
            !modal.cerenPickFor &&
            duelPlayableItems.length > 0 && (
            <div className="flex w-full max-w-md max-h-[30dvh] shrink-0 flex-col gap-1.5 overflow-y-auto rounded-lg border border-amber-500/40 bg-black/55 p-2 text-left">
              <div className="font-display text-[0.65rem] tracking-wider text-gold uppercase">
                Oynanabilir Kartlar ({duelPlayableItems.length})
              </div>
              <div className="flex flex-col gap-1.5">
                {duelPlayableItems.map((item) => (
                  <div
                    key={item.key}
                    className={`flex items-center gap-2 rounded-md border p-1.5 shadow ${
                      item.isBlood
                        ? "border-rose-500/45 bg-rose-950/35"
                        : "border-amber-500/35 bg-stone-950/90"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setPreviewCardId(item.card.id)}
                      className="shrink-0 focus:outline-none"
                      title="Kartı büyütmek için dokun"
                    >
                      <CardThumb card={item.card} size="sm" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1 font-display text-[0.72rem] font-bold text-amber-100">
                        <span>{item.card.name}</span>
                        <span
                          className="rounded px-1 py-px text-[0.54rem] font-semibold text-stone-100"
                          style={{ background: players[item.ownerId]?.color ? `${players[item.ownerId].color}40` : "rgba(120,113,108,0.4)" }}
                        >
                          {players[item.ownerId].name.split(" ")[0]}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[0.62rem] sm:text-[0.66rem] leading-snug text-parchment/90">
                        {item.card.text}
                      </p>
                    </div>
                    <button
                      type="button"
                      className={`btn-rune shrink-0 px-2.5 py-1.5 text-[0.68rem] font-bold ${item.isBlood ? "btn-blood" : ""}`}
                      data-mp-act={item.act}
                      onClick={mpModalActsRef.current[item.act]}
                    >
                      Oyna
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }

    let title = "";
    let text = "";
    let body: ReactNode = null;
    const passBtn = (msg: string) => {
      const act = mpBtn("modal-pass", () => closeAndEnd(msg));
      return (
        <button type="button" className="btn-rune btn-blood" data-mp-act="modal-pass" onClick={act}>
          Pas Geç
        </button>
      );
    };
    const cancelBtn = (() => {
      const act = mpBtn("modal-cancel", () => closeAndEnd());
      return (
        <button type="button" className="btn-rune btn-blood" data-mp-act="modal-cancel" onClick={act}>
          Vazgeç
        </button>
      );
    })();

    let modalOwnerSeat = turn;

    switch (modal.kind) {
      case "conquer": {
        const sq = modal.sq;
        const cost = active.discountThisTurn > 0 ? Math.floor((CONQUER_COST * (100 - active.discountThisTurn)) / 100) : CONQUER_COST;
        const conquerAct = mpBtn("conquer-buy", () => acquire(sq, "fethetti"));
        title = boardData[sq].name;
        text = holy.includes(sq) ? "Sahipsiz bir Kutsal Şehir." : "Bu şehir sahipsiz.";
        body = (
          <div className="flex gap-3">
            <button type="button" className="btn-rune" data-mp-act="conquer-buy" disabled={active.soldiers < cost} onClick={conquerAct}>
              <Swords className="h-4 w-4" /> {cost} Asker ile Fethet
            </button>
            {passBtn(`${active.name} ${boardData[sq].name} şehrini pas geçti.`)}
          </div>
        );
        break;
      }

      case "tapu":
        title = "Tapu";
        text = `Sahipsiz bir şehri ${CONQUER_COST} Askere satın al.`;
        body = (
          <>
            <div className="city-list">
              {getUnownedCities(owners).map((id) => cityBtn(id, () => acquire(id, "satın aldı"), broke, false, "", `tapu-${id}`))}
            </div>
            {passBtn(`${active.name} Tapu'yu pas geçti.`)}
          </>
        );
        break;

      case "kitlik":
        title = "Kıtlık";
        text = "Bir şehri sahibinin elinden düşür.";
        body = (
          <div className="city-list">
            {cityIds.filter((id) => owners[id].owner !== null).map((id) => cityBtn(id, () => famine(id), false, false, "", `kitlik-${id}`))}
          </div>
        );
        break;

      case "taht":
        title = "Taht";
        text = "Şehrine ücretsiz Taht kur: vergi 500 Asker olur.";
        body = (
          <>
            <div className="city-list">
              {getOwnCitiesWithout(turn, "taht", owners).map((id) => cityBtn(id, () => build(id, "taht"), false, false, "", `taht-${id}`))}
            </div>
            {passBtn(`${active.name} Taht kurmayı pas geçti.`)}
          </>
        );
        break;

      case "kale":
        title = "Kale";
        text = "Şehrine ücretsiz Kale kur.";
        body = (
          <>
            <div className="city-list">
              {getOwnCitiesWithout(turn, "kale", owners).map((id) => cityBtn(id, () => build(id, "kale"), false, false, "", `kale-${id}`))}
            </div>
            {passBtn(`${active.name} Kale kurmayı pas geçti.`)}
          </>
        );
        break;

      case "goc": {
        const canActHere = canControlSeat(turn);
        const destSquares = boardData.filter((sqObj) => sqObj.id !== active.position);
        destSquares.forEach((sqObj) => {
          mpBtn(`sqpick-${sqObj.id}`, () => pickSquare(sqObj.id));
        });
        title = "Göç";
        text = canActHere
          ? "Tahtada ışınlanmak istediğin kareye tıkla (veya listeden seç):"
          : `⏳ ${active.name} gideceği kareyi seçiyor...`;
        body = canActHere ? (
          <>
            {boardPickListOpen && (
              <div className="grid max-h-[26vh] w-full max-w-xs grid-cols-2 gap-1 overflow-y-auto px-1">
                {destSquares.map((sqObj) => (
                  <button
                    key={sqObj.id}
                    type="button"
                    className="btn-city text-[0.62rem] py-1"
                    data-mp-act={`sqpick-${sqObj.id}`}
                    onClick={mpModalActsRef.current[`sqpick-${sqObj.id}`]}
                  >
                    {sqObj.name}
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              className="btn-rune text-[0.66rem] sm:text-xs px-2.5 py-1"
              onClick={() => setBoardPickListOpen((v) => !v)}
            >
              {boardPickListOpen ? "Listeyi Gizle" : "Listeden Seç"}
            </button>
          </>
        ) : null;
        break;
      }

      case "manip": {
        const { a, b } = modal;
        title = "Manipülatör";
        text = "1) Saldıranı (sen hariç) seç, ardından 2) Hedef şehri seç:";
        const cities = a === null ? [] : getRivalCities(a, owners);
        const startManipAct = mpBtn("manip-start", () => startAkinFromTarget(a as number, b as number, "board"));
        body = (
          <>
            <div className="flex flex-wrap justify-center gap-2 shrink-0">
              {players
                .filter((p) => p.id !== turn && activeSeats[p.id] !== false)
                .map((p) => playerBtn(p.id, () => setModal({ kind: "manip", a: p.id, b: null }), a === p.id, "", `manip-a-${p.id}`))}
            </div>
            {a !== null &&
              (cities.length ? (
                <div className="city-list">
                  {cities.map((id) => cityBtn(id, () => setModal({ kind: "manip", a, b: id }), false, b === id, "", `manip-b-${id}`))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">{players[a].name} için saldırılabilecek şehir yok.</p>
              ))}
            <div className="flex shrink-0 flex-wrap justify-center gap-3 pt-1">
              <button type="button" className="btn-rune" data-mp-act="manip-start" disabled={a === null || b === null} onClick={startManipAct}>
                <Swords className="h-4 w-4" /> Düelloyu Başlat
              </button>
              {passBtn(`${active.name} Manipülatör'ü pas geçti.`)}
            </div>
          </>
        );
        break;
      }

      case "kurgan": {
        const handFull = players[turn].hand.length >= MAX_HAND;
        title = "Kurgan";
        text = handFull
          ? `Elin dolu (${players[turn].hand.length}/${MAX_HAND})! Kurgan'dan kart almak için önce elinden bir kart mezarlığa at.`
          : "Mezarlıktan bir kartı görsellerine bakarak geri al.";
        players[turn].hand.forEach((hcid, hi) => {
          const hc = cardById(hcid);
          mpBtn(`kurgan-drop-${hi}`, () => {
            removeCardFromHand(turn, hi);
            sendToGrave(hcid);
            addLog(`🗑️ ${players[turn].name} “${hc?.name ?? hcid}” kartını Kurgan'a attı.`);
          });
        });
        grave.forEach((_, i) => mpBtn(`kurgan-take-${i}`, () => takeFromGrave(i)));
        const kurganPass = mpBtn("kurgan-pass", () => closeAndEnd(`${active.name} Kurgan'dan kart almadı.`));
        body = (
          <>
            {handFull && canControlSeat(turn) && (
              <div className="flex w-full max-w-sm flex-col gap-1 border-b border-amber-500/20 pb-2">
                <div className="text-[0.7rem] font-display text-amber-300">Elinden Atılacak Kartı Seç:</div>
                {players[turn].hand.map((hcid, hi) => {
                  const hc = cardById(hcid);
                  return (
                    <button
                      key={`${hcid}-${hi}`}
                      type="button"
                      className="hand-card flex-row items-center gap-2 py-1"
                      data-mp-act={`kurgan-drop-${hi}`}
                      onClick={mpModalActsRef.current[`kurgan-drop-${hi}`]}
                    >
                      {hc && <CardThumb card={hc} size="sm" />}
                      <span className="truncate font-display text-xs text-parchment">At: {hc?.name ?? hcid}</span>
                    </button>
                  );
                })}
              </div>
            )}
            <div className="grid max-h-[48vh] w-full max-w-md grid-cols-2 gap-2 overflow-y-auto px-1 sm:grid-cols-3">
              {grave.map((cid, i) => {
                const c = cardById(cid);
                if (!c) return null;
                return (
                  <button
                    key={`${cid}-${i}`}
                    type="button"
                    disabled={handFull}
                    data-mp-act={`kurgan-take-${i}`}
                    onClick={mpModalActsRef.current[`kurgan-take-${i}`]}
                    className={`flex justify-center transition-transform focus:outline-none ${handFull ? "opacity-40 cursor-not-allowed" : "hover:-translate-y-1 cursor-pointer"}`}
                    title={c.text}
                  >
                    <FaceUpCard card={c} variant="dock" glow="gold" />
                  </button>
                );
              })}
            </div>
            <button type="button" className="btn-rune btn-blood" data-mp-act="kurgan-pass" onClick={kurganPass}>
              Pas Geç
            </button>
          </>
        );
        break;
      }

      case "napolyon":
        title = "Napolyon";
        text = "Sahipsiz şehri 300 Askerle satın al, sahipli şehri 600 Askerle sahibinden zorla al.";
        body = (
          <>
            <div className="city-list">
              {cityIds
                .filter((id) => !owners[id].destroyed && owners[id].owner !== turn && (owners[id].owner === null || !isProtectedFromAkin(owners[id])))
                .map((id) => {
                  const cost = owners[id].owner === null ? 300 : 600;
                  return cityBtn(id, () => confirmNapolyon(id, modal.idx), active.soldiers < cost, false, `${cost}`, `napolyon-${id}`);
                })}
            </div>
            {cancelBtn}
          </>
        );
        break;

      case "imparatorluk":
        title = "İmparatorluk Fermanı";
        text = "Boştaki bir şehri 800 Askerle doğrudan satın al.";
        body = (
          <>
            <div className="city-list">
              {getUnownedCities(owners).map((id) =>
                cityBtn(
                  id,
                  () => {
                    playWithReaction(turn, modal.idx, () => acquire(id, "Ferman ile satın aldı", 800));
                  },
                  false,
                  false,
                  "",
                  `imp-${id}`,
                ),
              )}
            </div>
            {cancelBtn}
          </>
        );
        break;

      case "kavimGocu":
        title = "Kavim Göçü";
        text = `Zar atmak yerine sahipsiz bir şehre uçup ${CONQUER_COST} Askerle satın al:`;
        body = (
          <>
            <div className="city-list">
              {getUnownedCities(owners).map((id) =>
                cityBtn(
                  id,
                  () => {
                    playWithReaction(turn, modal.idx, () => {
                      updatePlayers((ps) => ps.map((p, i) => (i === turn ? { ...p, position: id } : p)));
                      afterRef.current = "end";
                      acquire(id, "Kavim Göçü ile aldı", CONQUER_COST);
                    });
                  },
                  false,
                  false,
                  "",
                  `kavim-${id}`,
                ),
              )}
            </div>
            {cancelBtn}
          </>
        );
        break;

      case "iskan": {
        title = "İskan Politikası";
        const { tiedPlayers, chosenPlayer } = modal;
        if (chosenPlayer === null) {
          text = "En az şehri olan oyuncular eşit; sahipsiz şehri kimin alacağını seç:";
          body = (
            <>
              <div className="flex flex-wrap justify-center gap-2">
                {tiedPlayers.map((pid) => playerBtn(pid, () => setModal({ ...modal, chosenPlayer: pid }), false, "", `iskan-p-${pid}`))}
              </div>
              {cancelBtn}
            </>
          );
        } else {
          text = `${players[chosenPlayer].name} için bedava alınacak sahipsiz şehri seç:`;
          body = (
            <>
              <div className="city-list">
                {getUnownedCities(owners).map((id) => cityBtn(id, () => confirmIskan(id, chosenPlayer, modal.idx), false, false, "", `iskan-c-${id}`))}
              </div>
              {cancelBtn}
            </>
          );
        }
        break;
      }

      case "veba":
        title = "Veba";
        text = "Kirası 3 tur yarıya düşecek şehri seç.";
        body = (
          <>
            <div className="city-list">
              {cityIds.filter((id) => !owners[id].destroyed && owners[id].owner !== null).map((id) => cityBtn(id, () => confirmVeba(id, modal.idx), false, false, "", `veba-${id}`))}
            </div>
            {cancelBtn}
          </>
        );
        break;

      case "deprem":
        title = "Deprem";
        text = "Oyun sonuna kadar yok edilecek şehri seç:";
        body = (
          <>
            <div className="city-list">
              {cityIds.filter((id) => !owners[id].destroyed).map((id) => cityBtn(id, () => confirmDeprem(id, modal.idx), false, false, "", `deprem-${id}`))}
            </div>
            {cancelBtn}
          </>
        );
        break;

      case "yeniceri":
        title = "Yeniçeri İsyanı";
        text = "İsyan çıkıp sahipsiz kalacak şehri seç:";
        body = (
          <>
            <div className="city-list">
              {cityIds.filter((id) => owners[id].owner !== null).map((id) => cityBtn(id, () => confirmYeniceri(id, modal.idx), false, false, "", `yeniceri-${id}`))}
            </div>
            {cancelBtn}
          </>
        );
        break;

      case "kuyu":
        title = "Kuyu Zehirlenmesi";
        text = "2 tur kazanç sağlayamayacak şehri seç:";
        body = (
          <>
            <div className="city-list">
              {cityIds.filter((id) => owners[id].owner !== null).map((id) => cityBtn(id, () => confirmKuyu(id, modal.idx), false, false, "", `kuyu-${id}`))}
            </div>
            {cancelBtn}
          </>
        );
        break;

      case "viyana": {
        title = "Viyana Savunması";
        text = "En fazla 2 şehrini seç (+3 Kale savunması):";
        const own = getOwnedCities(turn, owners);
        const confirmViyanaAct = mpBtn("viyana-ok", () => confirmViyana(modal.selected, modal.idx));
        body = (
          <>
            <div className="city-list">
              {own.map((id) => {
                const isSel = modal.selected.includes(id);
                return cityBtn(
                  id,
                  () => {
                    if (isSel) setModal({ ...modal, selected: modal.selected.filter((x) => x !== id) });
                    else if (modal.selected.length < 2) setModal({ ...modal, selected: [...modal.selected, id] });
                  },
                  false,
                  isSel,
                  "",
                  `viyana-sel-${id}`,
                );
              })}
            </div>
            <div className="flex gap-2">
              <button type="button" className="btn-rune" data-mp-act="viyana-ok" disabled={modal.selected.length === 0} onClick={confirmViyanaAct}>
                Onayla
              </button>
              {cancelBtn}
            </div>
          </>
        );
        break;
      }

      case "seytanTakas": {
        title = "Şeytanın Pazarlığı";
        const ownC = getOwnedCities(turn, owners);
        const rivalC = getRivalCities(turn, owners);
        if (modal.ownCity === null) {
          text = "Takas edeceğin kendi şehrini seç:";
          body = (
            <>
              <div className="city-list">{ownC.map((id) => cityBtn(id, () => setModal({ ...modal, ownCity: id }), false, false, "", `seytan-own-${id}`))}</div>
              {cancelBtn}
            </>
          );
        } else {
          text = `${boardData[modal.ownCity].name} karşılığında alacağın rakip şehrini seç:`;
          body = (
            <>
              <div className="city-list">{rivalC.map((id) => cityBtn(id, () => confirmSeytanTakas(modal.ownCity!, id, modal.idx), false, false, "", `seytan-riv-${id}`))}</div>
              {cancelBtn}
            </>
          );
        }
        break;
      }

      case "gokboruTakas": {
        title = "Gökbörü'nün İzi";
        const activeList = players.filter((p) => activeSeats[p.id] !== false);
        if (modal.p1 === null) {
          text = "Yer değiştirecek 1. oyuncuyu seç:";
          body = (
            <>
              <div className="flex flex-wrap justify-center gap-2">
                {activeList.map((p) => playerBtn(p.id, () => setModal({ ...modal, p1: p.id }), false, "", `gokboru-p1-${p.id}`))}
              </div>
              {cancelBtn}
            </>
          );
        } else {
          text = `${players[modal.p1].name} ile yer değiştirecek 2. oyuncuyu seç:`;
          body = (
            <>
              <div className="flex flex-wrap justify-center gap-2">
                {activeList
                  .filter((p) => p.id !== modal.p1)
                  .map((p) =>
                    playerBtn(
                      p.id,
                      () => {
                        playWithReaction(turn, modal.idx, () => {
                          const pos1 = playersRef.current[modal.p1!].position;
                          const pos2 = playersRef.current[p.id].position;
                          updatePlayers((ps) =>
                            ps.map((pl, i) => (i === modal.p1 ? { ...pl, position: pos2 } : i === p.id ? { ...pl, position: pos1 } : pl)),
                          );
                          closeAndEnd(`🐺 Gökbörü'nün İzi: ${players[modal.p1!].name} ↔ ${p.name} yer değiştirdi (kirasız).`);
                        });
                      },
                      false,
                      "",
                      `gokboru-p2-${p.id}`,
                    ),
                  )}
              </div>
              {cancelBtn}
            </>
          );
        }
        break;
      }

      case "kanDavasi": {
        title = "Kan Davası";
        if (modal.p1 === null || modal.p2 === null) {
          const candPlayers = players.filter((p) => p.id !== turn && p.id !== modal.p1 && activeSeats[p.id] !== false);
          text = modal.p1 === null ? "Düelloya girecek 1. rakibi seç:" : `${players[modal.p1].name} ile savaşacak 2. rakibi seç:`;
          body = (
            <>
              {candPlayers.length > 0 ? (
                <div className="flex flex-wrap justify-center gap-2">
                  {candPlayers.map((p) =>
                    playerBtn(
                      p.id,
                      () => (modal.p1 === null ? setModal({ ...modal, p1: p.id }) : setModal({ ...modal, p2: p.id })),
                      false,
                      "",
                      modal.p1 === null ? `kandavasi-p1-${p.id}` : `kandavasi-p2-${p.id}`,
                    ),
                  )}
                </div>
              ) : (
                <p className="text-xs text-amber-200/80">Bu kart için en az 2 aktif rakip gerekli.</p>
              )}
              {cancelBtn}
            </>
          );
        } else {
          const sum1 = modal.rolls1.reduce((a, b) => a + b, 0);
          const sum2 = modal.rolls2.reduce((a, b) => a + b, 0);
          const done1 = modal.rolls1.length === 2;
          const done2 = modal.rolls2.length === 2;
          const r1Act = mpBtn("kandavasi-r1", () => setModal({ ...modal, rolls1: [...modal.rolls1, 1 + Math.floor(Math.random() * 6)] }));
          const r2Act = mpBtn("kandavasi-r2", () => setModal({ ...modal, rolls2: [...modal.rolls2, 1 + Math.floor(Math.random() * 6)] }));
          const resAct = mpBtn("kandavasi-res", () => {
            if (sum1 === sum2) {
              setModal({ ...modal, rolls1: [], rolls2: [] });
              return;
            }
            const winId = sum1 > sum2 ? modal.p1! : modal.p2!;
            const loseId = sum1 > sum2 ? modal.p2! : modal.p1!;
            playWithReaction(turn, modal.idx, () => {
              const amt = Math.min(200, playersRef.current[loseId].soldiers);
              updatePlayers((ps) =>
                ps.map((p, i) =>
                  i === loseId ? { ...p, soldiers: p.soldiers - amt } : i === winId ? { ...p, soldiers: p.soldiers + amt } : p,
                ),
              );
              closeAndEnd(`⚔️ Kan Davası: ${players[winId].name} (${Math.max(sum1, sum2)}-${Math.min(sum1, sum2)}) kazanıp ${amt} Asker aldı!`);
            });
          });
          text = `${players[modal.p1].name} (${sum1}) vs ${players[modal.p2].name} (${sum2}) — Kazanan 200 Asker alır!`;
          body = (
            <div className="flex flex-col items-center gap-2">
              {!done1 ? (
                <button type="button" className="btn-rune" data-mp-act="kandavasi-r1" onClick={r1Act}>
                  {players[modal.p1].name} Zar At ({modal.rolls1.length + 1}/2)
                </button>
              ) : !done2 ? (
                <button type="button" className="btn-rune" data-mp-act="kandavasi-r2" onClick={r2Act}>
                  {players[modal.p2].name} Zar At ({modal.rolls2.length + 1}/2)
                </button>
              ) : (
                <button type="button" className="btn-rune" data-mp-act="kandavasi-res" onClick={resAct}>
                  {sum1 === sum2 ? "Berabere — Tekrar At" : "Sonuçlandır"}
                </button>
              )}
            </div>
          );
        }
        break;
      }

      case "salginMove": {
        title = "Salgın 2";
        const afflicted = cityIds.filter((id) => owners[id].vebaTurns > 0);
        if (modal.fromCity === null) {
          text = "Vebalı şehri seç:";
          body = (
            <>
              {afflicted.length > 0 ? (
                <div className="city-list">{afflicted.map((id) => cityBtn(id, () => setModal({ ...modal, fromCity: id }), false, false, "", `salgin-from-${id}`))}</div>
              ) : (
                <p className="text-xs text-amber-200/80">Şu anda vebalı şehir yok.</p>
              )}
              {cancelBtn}
            </>
          );
        } else {
          const cureAct = mpBtn("salgin-cure", () => {
            playWithReaction(turn, modal.idx, () => {
              updateOwners((own) => ({ ...own, [modal.fromCity!]: { ...own[modal.fromCity!], vebaTurns: 0 } }));
              closeAndEnd(`💊 Salgın 2: ${boardData[modal.fromCity!].name} vebası iyileştirildi.`);
            });
          });
          text = `${boardData[modal.fromCity].name} vebasını kaldır veya başka şehre taşı:`;
          body = (
            <>
              <button type="button" className="btn-rune" data-mp-act="salgin-cure" onClick={cureAct}>
                Vebayı İptal Et
              </button>
              <div className="city-list">
                {cityIds
                  .filter((id) => !owners[id].destroyed && owners[id].owner !== null && id !== modal.fromCity)
                  .map((id) =>
                    cityBtn(
                      id,
                      () => {
                        playWithReaction(turn, modal.idx, () => {
                          const turns = ownersRef.current[modal.fromCity!].vebaTurns;
                          updateOwners((own) => ({
                            ...own,
                            [modal.fromCity!]: { ...own[modal.fromCity!], vebaTurns: 0 },
                            [id]: { ...own[id], vebaTurns: turns },
                          }));
                          closeAndEnd(`☣️ Salgın 2: Veba ${boardData[modal.fromCity!].name} → ${boardData[id].name} şehrine taşındı!`);
                        });
                      },
                      false,
                      false,
                      "",
                      `salgin-to-${id}`,
                    ),
                  )}
              </div>
              {cancelBtn}
            </>
          );
        }
        break;
      }

      case "deliDumrul": {
        title = "Deli Dumrul";
        text = "Zar yerine 2 kare ileri veya geri git:";
        const fwdAct = mpBtn("dumrul-fwd", () => {
          playWithReaction(turn, modal.idx, () => {
            const target = (playersRef.current[turn].position + 2) % BOARD_SIZE;
            updatePlayers((ps) => ps.map((p, i) => (i === turn ? { ...p, position: target } : p)));
            setModal(null);
            land(target, turn);
          });
        });
        const backAct = mpBtn("dumrul-back", () => {
          playWithReaction(turn, modal.idx, () => {
            const target = (playersRef.current[turn].position - 2 + BOARD_SIZE) % BOARD_SIZE;
            updatePlayers((ps) => ps.map((p, i) => (i === turn ? { ...p, position: target } : p)));
            setModal(null);
            land(target, turn);
          });
        });
        body = (
          <div className="flex gap-2">
            <button type="button" className="btn-rune" data-mp-act="dumrul-fwd" onClick={fwdAct}>
              2 Kare İleri
            </button>
            <button type="button" className="btn-rune" data-mp-act="dumrul-back" onClick={backAct}>
              2 Kare Geri
            </button>
            {cancelBtn}
          </div>
        );
        break;
      }

      case "pickPlayer":
        title = modal.title;
        text = modal.text;
        body = (
          <>
            <div className="flex flex-wrap justify-center gap-2">
              {players
                .filter((p) => p.id !== turn && activeSeats[p.id] !== false)
                .map((p) => playerBtn(p.id, () => confirmPlayerPickAction(p.id, modal.cardId, modal.idx), false, `${p.soldiers} Asker`, `pickpl-${p.id}`))}
            </div>
            {cancelBtn}
          </>
        );
        break;

      case "suikast": {
        const { target, targetRolls, atkRoll } = modal;
        const doneT = targetRolls.length === 3;
        const tSum = targetRolls.reduce((a, b) => a + b, 0);
        const suikastTAct = mpBtn("suikast-t", () => setModal({ ...modal, targetRolls: [...targetRolls, 1 + Math.floor(Math.random() * 6)] }));
        const suikastAAct = mpBtn("suikast-a", () => setModal({ ...modal, atkRoll: 1 + Math.floor(Math.random() * 6) }));
        const suikastResAct = mpBtn("suikast-res", () => {
          if (atkRoll !== null && atkRoll > tSum) {
            const take = Math.floor(playersRef.current[target].soldiers / 2);
            updatePlayers((ps) =>
              ps.map((p, i) => (i === target ? { ...p, soldiers: p.soldiers - take } : i === turn ? { ...p, soldiers: p.soldiers + take } : p)),
            );
            closeAndEnd(`🗡️ Suikast Başarılı (${atkRoll} > ${tSum})! ${players[target].name}'in ${take} askeri alındı!`);
          } else {
            closeAndEnd(`Suikast Başarısız (${atkRoll} ≤ ${tSum}).`);
          }
        });
        title = "Suikast";
        text = `${players[target].name} 3 zar (${tSum}) atar, ${active.name} 1 zar atar (${atkRoll ?? "–"}).`;
        body = (
          <div className="flex flex-col items-center gap-2">
            {!doneT ? (
              <button type="button" className="btn-rune" data-mp-act="suikast-t" onClick={suikastTAct}>
                {players[target].name} Zarı At ({targetRolls.length + 1}/3)
              </button>
            ) : atkRoll === null ? (
              <button type="button" className="btn-rune btn-blood" data-mp-act="suikast-a" onClick={suikastAAct}>
                {active.name} Suikast Zarı At!
              </button>
            ) : (
              <button type="button" className="btn-rune" data-mp-act="suikast-res" onClick={suikastResAct}>
                Sonuçlandır
              </button>
            )}
          </div>
        );
        break;
      }

      case "kanKardesligiAsk": {
        modalOwnerSeat = modal.target;
        const kanAcceptAct = mpBtn("kan-accept", () => {
          const s1 = playersRef.current[modal.caster].soldiers;
          const s2 = playersRef.current[modal.target].soldiers;
          const each = Math.floor((s1 + s2) / 2);
          updatePlayers((ps) => ps.map((p, i) => (i === modal.caster || i === modal.target ? { ...p, soldiers: each } : p)));
          closeAndEnd(`🤝 Kan Kardeşliği kabul edildi: Her ikisi ${each} Asker oldu!`);
        });
        const kanRefuseAct = mpBtn("kan-refuse", () => {
          const pay = Math.min(400, playersRef.current[modal.target].soldiers);
          addToBank(pay);
          updatePlayers((ps) => ps.map((p, i) => (i === modal.target ? { ...p, soldiers: p.soldiers - pay } : p)));
          closeAndEnd(`Kan Kardeşliği reddedildi: ${playersRef.current[modal.target].name} bankaya ${pay} Asker ödedi.`);
        });
        const canSee = canControlSeat(modal.target);
        title = "Kan Kardeşliği";
        text = `${players[modal.target].name}: Askerleri ortak havuzda yarı yarıya paylaşmayı kabul ediyor musun?`;
        body = !canSee ? (
          <p className="text-xs italic text-muted-foreground">⏳ {players[modal.target].name} karar veriyor...</p>
        ) : (
          <div className="flex gap-2">
            <button type="button" className="btn-rune" data-mp-act="kan-accept" onClick={kanAcceptAct}>
              Kabul Et
            </button>
            <button type="button" className="btn-rune btn-blood" data-mp-act="kan-refuse" onClick={kanRefuseAct}>
              Reddet (400 Öde)
            </button>
          </div>
        );
        break;
      }

      case "geceBaskini": {
        const activeList = players.filter((p) => activeSeats[p.id] !== false);
        const done = modal.rolls.length === activeList.length;
        const geceRollAct = mpBtn("gece-roll", () => setModal({ ...modal, rolls: [...modal.rolls, 1 + Math.floor(Math.random() * 6)] }));
        const geceResAct = mpBtn("gece-res", () => {
          playWithReaction(turn, modal.idx, () => {
            const rollBySeat = new Map<number, number>();
            activeList.forEach((p, idx) => rollBySeat.set(p.id, modal.rolls[idx]));
            const rivals = activeList.filter((p) => p.id !== turn);
            if (rivals.length > 0) {
              const minR = Math.min(...rivals.map((p) => rollBySeat.get(p.id) ?? 6));
              const loser = rivals.find((p) => (rollBySeat.get(p.id) ?? 6) === minR);
              const lCities = loser ? getOwnedCities(loser.id, ownersRef.current) : [];
              if (loser && lCities.length > 0) {
                const c = ownersRef.current[lCities[0]];
                const halfRent = Math.floor((c.taht ? TAX_TAHT : TAX) / 2);
                const paid = Math.min(halfRent, playersRef.current[loser.id].soldiers);
                updatePlayers((ps) =>
                  ps.map((p, i) => (i === loser.id ? { ...p, soldiers: p.soldiers - paid } : i === turn ? { ...p, soldiers: p.soldiers + paid } : p)),
                );
                addLog(`🌙 Gece Baskını: En düşük ${loser.name} (${minR}) → ${paid} Asker alındı!`);
              }
            }
            afterRef.current = "end";
            closeAndEnd();
          });
        });
        title = "Gece Baskını";
        text = "Her oyuncu 1 zar atar; en az atan rakibin seçilen şehrinin yarım kirası alınır.";
        body = (
          <div className="flex flex-col items-center gap-2">
            <div className="flex flex-wrap justify-center gap-2 text-xs">
              {activeList.map((p, idx) => (
                <span key={p.id} className="rounded border border-amber-500/30 px-2 py-1">
                  {p.name.split(" ")[0]}: {modal.rolls[idx] ?? "–"}
                </span>
              ))}
            </div>
            {!done ? (
              <button type="button" className="btn-rune" data-mp-act="gece-roll" onClick={geceRollAct}>
                {activeList[modal.rolls.length].name} Zarı At
              </button>
            ) : (
              <button type="button" className="btn-rune" data-mp-act="gece-res" onClick={geceResAct}>
                Baskını Tamamla
              </button>
            )}
          </div>
        );
        break;
      }

      case "mergenPick": {
        modalOwnerSeat = modal.caster;
        const cid = players[modal.target]?.hand[modal.cardIdx];
        const card = cid ? cardById(cid) : undefined;
        if (!cid || !card) {
          title = "Mergen'in Oku";
          text = `${players[modal.target]?.name ?? "Rakip"}'in seçilebilecek kartı kalmadı.`;
          body = cancelBtn;
          break;
        }
        const isValuable = cid === "iptal-red" || cid === "iptal-x" || cid === "kendi-suikast" || cid === "tepki-yasak-ferman";
        const mergenOkAct = mpBtn("mergen-ok", () => {
          if (isValuable) {
            const pay = Math.min(100, playersRef.current[modal.target].soldiers);
            updatePlayers((ps) =>
              ps.map((p, i) =>
                i === modal.target ? { ...p, soldiers: p.soldiers - pay } : i === modal.caster ? { ...p, soldiers: p.soldiers + pay } : p,
              ),
            );
            closeAndEnd(`🏹 Mergen'in Oku (${card.name}): ${players[modal.target].name} ${pay} Asker ödedi!`);
          } else {
            removeCardFromHand(modal.target, modal.cardIdx);
            sendToGrave(cid);
            closeAndEnd(`🏹 Mergen'in Oku: “${card.name}” çöpe atıldı!`);
          }
        });
        title = "Mergen'in Oku";
        text = `${players[modal.target].name}'in seçilen kartı: “${card.name}”`;
        body = (
          <button type="button" className="btn-rune" data-mp-act="mergen-ok" onClick={mergenOkAct}>
            {isValuable ? "Değerli Kart! (+100 Asker Al)" : "Kartı Çöpe At"}
          </button>
        );
        break;
      }

      case "tahtKavgasiTarget": {
        const tahtCities = getRivalCities(turn, owners).filter((id) => owners[id].taht);
        title = "Taht Kavgası";
        text = "Tahtına el atılacak rakip şehrini seç.";
        body = (
          <>
            {tahtCities.length > 0 ? (
              <div className="city-list">
                {tahtCities.map((id) => cityBtn(id, () => confirmTahtKavgasiTarget(id, modal.idx), false, false, "", `tahtkavga-t-${id}`))}
              </div>
            ) : (
              <p className="text-xs text-amber-200/80">Taht kurulmuş rakip şehri yok.</p>
            )}
            {cancelBtn}
          </>
        );
        break;
      }

      case "tahtKavgasiPay": {
        modalOwnerSeat = modal.owner;
        const canAfford = players[modal.owner].soldiers >= modal.amount;
        const payTahtAct = mpBtn("taht-kavga-pay", () => resolveTahtKavgasi(modal.sq, modal.owner, true));
        const dropTahtAct = mpBtn("taht-kavga-pass", () => resolveTahtKavgasi(modal.sq, modal.owner, false));
        const canSee = canControlSeat(modal.owner);
        title = "Taht Kavgası!";
        text = `${players[modal.owner].name}: ${boardData[modal.sq].name} Taht'ını korumak için bankaya ${modal.amount} Asker öde.`;
        body = !canSee ? (
          <p className="text-xs italic text-muted-foreground">⏳ {players[modal.owner].name} karar veriyor...</p>
        ) : (
          <div className="flex gap-3">
            <button type="button" className="btn-rune" data-mp-act="taht-kavga-pay" disabled={!canAfford} onClick={payTahtAct}>
              {modal.amount} Asker Öde
            </button>
            <button type="button" className="btn-rune btn-blood" data-mp-act="taht-kavga-pass" onClick={dropTahtAct}>
              Ödeme (Taht Yıkılsın)
            </button>
          </div>
        );
        break;
      }

      case "bayanayPick": {
        modalOwnerSeat = modal.atk;
        modal.revealedIndices.forEach((hIdx) => {
          const cid = players[modal.def].hand[hIdx];
          const c = cid ? cardById(cid) : undefined;
          if (!c) return;
          mpBtn(`bayanay-${hIdx}`, () => {
            const dropped = removeCardFromHand(modal.def, hIdx);
            if (dropped) {
              sendToGrave(dropped);
              addLog(`🏹 Bayanay: ${playersRef.current[modal.def].name}'in “${c.name}” kartı çöpe atıldı!`);
            }
            finishInterruptedAkin();
          });
        });
        const canSee = canControlSeat(modal.atk);
        title = "Bayanay · Kusursuz Avcı";
        text = `${players[modal.def].name}'in elinden açılan kartlardan çöpe atılacak 1 tanesini seç:`;
        body = !canSee ? (
          <p className="text-xs italic text-muted-foreground">⏳ Diğer oyuncular karar veriyor...</p>
        ) : (
          <div className="flex flex-wrap justify-center gap-2.5">
            {modal.revealedIndices.map((hIdx) => {
              const cid = players[modal.def].hand[hIdx];
              const c = cid ? cardById(cid) : undefined;
              if (!c) return null;
              return (
                <button
                  key={`${cid}-${hIdx}`}
                  type="button"
                  data-mp-act={`bayanay-${hIdx}`}
                  onClick={mpModalActsRef.current[`bayanay-${hIdx}`]}
                  className="transition-transform hover:-translate-y-1 focus:outline-none"
                >
                  <FaceUpCard card={c} variant="dock" glow="crimson" />
                </button>
              );
            })}
          </div>
        );
        break;
      }

      case "luraRedirectPick": {
        modalOwnerSeat = modal.cfg.def;
        const launchRedirect = (newSq: number) => {
          const newDef = ownersRef.current[newSq].owner as number;
          const srcCard = modal.cfg.cardId ? cardById(modal.cfg.cardId) : undefined;
          const ignoresKale =
            Boolean(playersRef.current[modal.cfg.atk].sahiTopuBuff) ||
            (srcCard ? hasEffect(srcCard, "kale_iptal") : false);
          addLog(`🎭 ${modal.cardName}! Akın ${boardData[newSq].name} (${playersRef.current[newDef]?.name ?? ""}) şehrine yönlendirildi!`);
          enterDuelEngine({
            ...modal.cfg,
            sq: newSq,
            def: newDef,
            kale: Boolean(ownersRef.current[newSq].kale) && !ignoresKale,
            kaleBonus: ownersRef.current[newSq].kaleBonus,
          });
        };
        modal.altCities.forEach((newSq) => mpBtn(`lura-${newSq}`, () => launchRedirect(newSq)));
        const canSee = canControlSeat(modal.cfg.def);
        title = modal.cardName;
        text = `${boardData[modal.cfg.sq].name} akınını yönlendireceğin şehri seç (başka oyuncunun şehrini seçebilirsin):`;
        body = !canSee ? (
          <p className="text-xs italic text-muted-foreground">⏳ Diğer oyuncular karar veriyor...</p>
        ) : (
          <div className="city-list">
            {modal.altCities.map((newSq) => {
              const cState = owners[newSq];
              const ownId = cState?.owner;
              const ownPl = ownId !== null && ownId !== undefined ? players[ownId] : null;
              const isOwn = ownId === modal.cfg.def;
              const isHolySq = holy.includes(newSq);
              const badge = [
                isHolySq ? "★" : "",
                cState?.taht ? "Taht" : cState?.kale ? "Kale" : "",
              ]
                .filter(Boolean)
                .join(" ");
              return (
                <button
                  key={newSq}
                  type="button"
                  className={`btn-city ${isOwn ? "opacity-80" : "ring-1 ring-amber-400/50"}`}
                  data-mp-act={`lura-${newSq}`}
                  onClick={mpModalActsRef.current[`lura-${newSq}`]}
                >
                  <span className="inline-flex items-center gap-1 min-w-0 truncate">
                    {ownPl && (
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ background: ownPl.color }}
                      />
                    )}
                    <span className="truncate">{boardData[newSq].name}</span>
                    {badge && <span className="shrink-0 text-[0.58rem] text-amber-300">{badge}</span>}
                  </span>
                  <span className={`shrink-0 text-[0.58rem] ${isOwn ? "text-stone-400" : "text-emerald-300 font-semibold"}`}>
                    {isOwn ? "Senin" : ownPl?.name.split(" ")[0] ?? "Rakip"}
                  </span>
                </button>
              );
            })}
          </div>
        );
        break;
      }

      case "akinTarget": {
        const actor = modal.actor;
        modalOwnerSeat = actor;
        const card = modal.cardId ? cardById(modal.cardId) : undefined;
        title = card ? card.name : "Akın";
        let targets: number[] = [];
        if (modal.allowedCities) {
          targets = modal.allowedCities.filter((id) => !isProtectedFromAkin(owners[id]));
          text = "Komşu rakip şehrini seç:";
        } else if (modal.mode === "nearest") {
          targets = findNearestRivalCities(players[actor].position, actor, owners);
          text = "En yakın rakip şehir(ler)inden hedef seç:";
        } else if (modal.mode === "farthest") {
          targets = findFarthestRivalCities(players[actor].position, actor, owners);
          text = "Sana en uzak rakip şehir(ler)inden hedef seç:";
        } else if (modal.mode === "lowestSoldiers") {
          targets = findLowestSoldierRivalCities(actor, players, owners);
          text = "En az askeri olan rakibin bir şehrini seç:";
        } else if (modal.mode === "highestSoldiers") {
          targets = findHighestSoldierRivalCities(actor, players, owners);
          text = "En çok askeri olan rakibin bir şehrini seç:";
        } else if (modal.mode === "strongCity") {
          targets = findStrongRivalCities(actor, owners);
          text = "Taht veya Kale kurulu güçlü bir şehir seç:";
        } else if (modal.mode === "noTaht") {
          targets = getAttackableRivalCities(actor, owners).filter((id) => !owners[id].taht);
          text = "Taht kurulmamış rakip şehrini seç:";
        } else if (modal.mode === "highestRent") {
          targets = findHighestRentRivalCities(actor, owners);
          text = "Kirası en yüksek rakip şehir(ler)inden seç:";
        } else if (modal.mode === "recentCaptured") {
          targets = getAttackableRivalCities(actor, owners).filter((id) => owners[id].lastCapturedRound !== null);
          text = "Yakın zamanda fethedilmiş şehri seç:";
        } else if (modal.mode === "nonHoly") {
          targets = getAttackableRivalCities(actor, owners).filter((id) => !holy.includes(id));
          text = "Kızıl Elma (Kutsal) olmayan rakip şehrini seç:";
        } else if (modal.mode === "subedey2") {
          targets = getAttackableRivalCities(actor, owners).filter((id) => id !== modal.excludeCity);
          text = "Sübedey 2. Akın: farklı bir rakip şehri seç!";
        } else if (modal.mode === "kanSarhoslugu") {
          targets = getAttackableRivalCities(actor, owners);
          text = "Zincirleme Akın devam ediyor! Sonraki hedefi seç:";
        } else {
          targets = getAttackableRivalCities(actor, owners);
          text = "Saldıracağın rakip şehri seç.";
        }

        const stopInterruptedAct = mpBtn("akin-stop", finishInterruptedAkin);
        const bayezidCancelAct = mpBtn("akin-bayezid-cancel", finishInterruptedAkin);
        body = (
          <>
            {targets.length > 0 ? (
              <div className="city-list">
                {targets.map((id) =>
                  cityBtn(
                    id,
                    () =>
                      startAkinFromTarget(
                        actor,
                        id,
                        modal.mode,
                        modal.cardIdx,
                        modal.cardId,
                        modal.subedeyFirstLost,
                      ),
                    false,
                    false,
                    `${squareDistance(players[actor].position, id)} kr`,
                    `akin-target-${id}`,
                  ),
                )}
              </div>
            ) : (
              <p className="text-xs text-amber-200/80">Bu koşula uygun hedef rakip şehri yok.</p>
            )}
            {modal.mode === "board" && passBtn(`${active.name} Akın'ı pas geçti.`)}
            {(modal.mode === "card" ||
              modal.mode === "nearest" ||
              modal.mode === "farthest" ||
              modal.mode === "lowestSoldiers" ||
              modal.mode === "highestSoldiers" ||
              modal.mode === "strongCity" ||
              modal.mode === "noTaht" ||
              modal.mode === "highestRent" ||
              modal.mode === "recentCaptured" ||
              modal.mode === "nonHoly") &&
              cancelBtn}
            {(modal.mode === "adjacent" || modal.mode === "kanSarhoslugu") && (
              <button type="button" className="btn-rune btn-blood" data-mp-act="akin-stop" onClick={stopInterruptedAct}>
                Durdur
              </button>
            )}
            {modal.mode === "bayezid" && (
              <button type="button" className="btn-rune btn-blood" data-mp-act="akin-bayezid-cancel" onClick={bayezidCancelAct}>
                Vazgeç
              </button>
            )}
          </>
        );
        break;
      }

      case "alamutPick": {
        const isPerm = modal.mode === "alamut";
        title = isPerm ? "Alamut" : "Akın (Kaçış Yolu)";
        text = isPerm
          ? "Oyun sonuna kadar akınla fethedilemez olacak kendi şehrini seç:"
          : "2 tur boyunca akınlardan korunacak kendi şehrini seç:";
        const own = getOwnedCities(turn, owners);
        body = (
          <>
            <div className="city-list">
              {own.map((id) =>
                cityBtn(
                  id,
                  () => {
                    playWithReaction(turn, modal.idx, () => {
                      updateOwners((o) => ({
                        ...o,
                        [id]: isPerm ? { ...o[id], alamutProtected: true } : { ...o[id], kacisProtectedTurns: 2 },
                      }));
                      closeAndEnd(
                        isPerm
                          ? `🏰 Alamut! ${boardData[id].name} artık fethedilemez!`
                          : `🛡️ Akın (Kaçış Yolu): ${boardData[id].name} 2 tur koruma altında!`,
                      );
                    });
                  },
                  false,
                  false,
                  "",
                  `alamut-${id}`,
                ),
              )}
            </div>
            {cancelBtn}
          </>
        );
        break;
      }

      case "corPick": {
        title = "Çor (Görünmez İllet)";
        text = "Lanetlenecek (sahibi her tur 100 Asker ödeyecek) rakip şehrini seç:";
        const rivals = getRivalCities(turn, owners).filter((id) => !owners[id].corCursed);
        body = (
          <>
            <div className="city-list">
              {rivals.map((id) =>
                cityBtn(
                  id,
                  () => {
                    playWithReaction(turn, modal.idx, () => {
                      updateOwners((o) => ({ ...o, [id]: { ...o[id], corCursed: true } }));
                      closeAndEnd(`☣️ Çor Laneti! ${boardData[id].name} hastalığa yakalandı (tur başı 100 Asker tedavi)!`);
                    });
                  },
                  false,
                  false,
                  "",
                  `cor-${id}`,
                ),
              )}
            </div>
            {cancelBtn}
          </>
        );
        break;
      }

      case "restPick": {
        title = "Rest";
        if (modal.p1 === null) {
          text = "Askerleri değiştirilecek 1. oyuncuyu seç (sen hariç):";
          body = (
            <>
              <div className="flex flex-wrap justify-center gap-2">
                {players
                  .filter((p) => p.id !== turn && activeSeats[p.id] !== false)
                  .map((p) => playerBtn(p.id, () => setModal({ ...modal, p1: p.id }), false, "", `rest-p1-${p.id}`))}
              </div>
              {cancelBtn}
            </>
          );
        } else {
          const secondCands = players.filter((p) => p.id !== turn && p.id !== modal.p1 && activeSeats[p.id] !== false);
          text = `${players[modal.p1].name} (${players[modal.p1].soldiers}A) ile askeri takas edilecek 2. oyuncuyu seç:`;
          body = (
            <>
              {secondCands.length > 0 ? (
                <div className="flex flex-wrap justify-center gap-2">
                  {secondCands.map((p) =>
                    playerBtn(
                      p.id,
                      () => {
                        playWithReaction(turn, modal.idx, () => {
                          const p1Id = modal.p1!;
                          const s1 = playersRef.current[p1Id].soldiers;
                          const s2 = playersRef.current[p.id].soldiers;
                          updatePlayers((ps) =>
                            ps.map((pl, i) => (i === p1Id ? { ...pl, soldiers: s2 } : i === p.id ? { ...pl, soldiers: s1 } : pl)),
                          );
                          closeAndEnd(`🔄 Rest! ${players[p1Id].name} (${s1}) ↔ ${p.name} (${s2}) askerlerini değiştirdi!`);
                        });
                      },
                      false,
                      `${p.soldiers}A`,
                      `rest-p2-${p.id}`,
                    ),
                  )}
                </div>
              ) : (
                <p className="text-xs text-amber-200/80">Takas için en az 2 aktif rakip gerekli.</p>
              )}
              {cancelBtn}
            </>
          );
        }
        break;
      }

      case "akinSqPick": {
        title = "Göklerin Sadık Kanadı (Tulpar)";
        text = "Piyonunu uçuracağın Akın karesini seç:";
        const akinSquares = boardData.filter((s) => s.type === "akin");
        akinSquares.forEach((sqObj) => {
          mpBtn(`akinsq-${sqObj.id}`, () => {
            playWithReaction(turn, modal.idx, () => {
              updatePlayers((ps) => ps.map((p, i) => (i === turn ? { ...p, position: sqObj.id } : p)));
              setHop((h) => h + 1);
              setModal(null);
              addLog(`🪽 Göklerin Sadık Kanadı! ${playersRef.current[turn].name} Akın karesine (${sqObj.id}) uçtu!`);
              land(sqObj.id, turn);
            });
          });
        });
        body = (
          <>
            <div className="flex flex-wrap justify-center gap-2">
              {akinSquares.map((sqObj) => (
                <button
                  key={sqObj.id}
                  type="button"
                  className="btn-rune"
                  data-mp-act={`akinsq-${sqObj.id}`}
                  onClick={mpModalActsRef.current[`akinsq-${sqObj.id}`]}
                >
                  <Swords className="h-4 w-4" /> Akın Karesi #{sqObj.id}
                </button>
              ))}
            </div>
            {cancelBtn}
          </>
        );
        break;
      }

      case "holyTrade": {
        const normalOwn = cityIds.filter((id) => !owners[id].destroyed && owners[id].owner === turn && !holy.includes(id));
        const emptyHoly = holy.filter((id) => !owners[id].destroyed && owners[id].owner === null);
        const holyOkAct = mpBtn("holy-ok", () => executeHolyTrade(turn, modal.selectedNormal, modal.targetHoly!));
        title = "Kutsal Şehir Takası (3 → 1)";
        text = `Sahip olduğun 3 normal şehri seç (${modal.selectedNormal.length}/3) ve boşta olan 1 Kutsal Şehirle takas et:`;
        body = (
          <>
            <div className="w-full max-w-md space-y-2 text-left">
              <div className="text-[0.7rem] font-display text-amber-300">Verilecek Normal Şehirlerin ({modal.selectedNormal.length}/3):</div>
              <div className="city-list">
                {normalOwn.map((id) => {
                  const sel = modal.selectedNormal.includes(id);
                  return cityBtn(
                    id,
                    () => {
                      const nextSel = sel
                        ? modal.selectedNormal.filter((x) => x !== id)
                        : modal.selectedNormal.length < 3
                          ? [...modal.selectedNormal, id]
                          : modal.selectedNormal;
                      setModal({ ...modal, selectedNormal: nextSel });
                    },
                    false,
                    sel,
                    owners[id].taht ? "Taht" : owners[id].kale ? "Kale" : undefined,
                    `holy-norm-${id}`,
                  );
                })}
              </div>
              <div className="text-[0.7rem] font-display text-gold">Alınacak Boş Kutsal Şehir:</div>
              <div className="city-list">
                {emptyHoly.map((id) =>
                  cityBtn(
                    id,
                    () => setModal({ ...modal, targetHoly: id }),
                    false,
                    modal.targetHoly === id,
                    "",
                    `holy-targ-${id}`,
                  ),
                )}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-rune"
                data-mp-act="holy-ok"
                disabled={modal.selectedNormal.length !== 3 || modal.targetHoly === null}
                onClick={holyOkAct}
              >
                <Star className="h-4 w-4 text-gold" /> Takası Tamamla (3 → 1)
              </button>
              {cancelBtn}
            </div>
          </>
        );
        break;
      }
    }

    const canSeeSwitchModal = canControlSeat(modalOwnerSeat);
    if (!canSeeSwitchModal && modal.kind !== "goc") {
      body = <p className="text-xs italic text-muted-foreground">⏳ {players[modalOwnerSeat]?.name ?? "Oyuncu"} karar veriyor...</p>;
    }

    return (
      <div
        className={`modal-panel ${modal.kind === "goc" ? "modal-panel-board-pick" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex flex-wrap items-center justify-center gap-2">
          <h2 className="font-display text-xl tracking-widest text-gold">{title}</h2>
          {displayedAkinTimer !== null && (
            <span
              className={`rounded border px-2 py-0.5 text-xs font-bold ${
                displayedAkinTimer <= 3
                  ? "animate-pulse border-rose-400 bg-rose-950/90 text-rose-200"
                  : "border-amber-400/60 bg-amber-950/80 text-amber-200"
              }`}
            >
              ⏱️ {displayedAkinTimer} sn
            </span>
          )}
        </div>
        <p className="text-sm text-parchment">{text}</p>
        {body}
        {(modal.kind === "conquer" || modal.kind === "tapu") && broke && canSeeSwitchModal && (
          <p className="text-xs text-muted-foreground">Yeterli askerin yok ({CONQUER_COST} gerekli).</p>
        )}
      </div>
    );
  }

  const goc = modal?.kind === "goc" || modal?.kind === "babaYagaPick";
  const pickSquare = (target: number) => {
    if (mpRole === "guest") {
      sendRemoteAct(`square:pick:${target}`);
      return;
    }
    if (modal?.kind === "babaYagaPick") {
      const cIdx = modal.idx;
      playWithReaction(turn, cIdx, () => {
        updatePlayers((ps) => ps.map((p, i) => (i === turn ? { ...p, position: target } : p)));
        setHop((h) => h + 1);
        playStep();
        setModal(null);
        addLog(`🏚️ Baba Yaga: ${playersRef.current[turn].name} ${boardData[target].name} karesine uçtu!`);
        later(() => land(target, turn), 250);
      });
    } else {
      teleport(target);
    }
  };
  const inWar =
    modal?.kind === "duel" ||
    modal?.kind === "wendigo" ||
    modal?.kind === "akinTarget" ||
    modal?.kind === "akinCancelReaction" ||
    modal?.kind === "akinLoseReaction";
  const battleSq = modal?.kind === "duel" || modal?.kind === "wendigo" ? modal.cfg.sq : null;

  const isReactionWindow =
    modal?.kind === "cardReaction" ||
    modal?.kind === "akinCancelReaction" ||
    modal?.kind === "akinLoseReaction" ||
    modal?.kind === "duel" ||
    modal?.kind === "kervanReaction" ||
    modal?.kind === "sahteFermanReaction" ||
    modal?.kind === "bayezidReaction" ||
    modal?.kind === "sonSahneOffer" ||
    modal?.kind === "rolloOffer" ||
    modal?.kind === "spartacusReaction" ||
    modal?.kind === "kutsalIttifakOffer" ||
    modal?.kind === "gumusAkceRedirect";

  useEffect(() => {
    if (!showHome || roomInfo) return;
    const tid = window.setInterval(() => {
      setAmbientLobbies((prev) => refreshAmbientLobbies(prev));
    }, 20000);
    return () => window.clearInterval(tid);
  }, [showHome, roomInfo]);

  const humanHandIds = players.filter((p) => activeSeats[p.id] !== false && !aiPlayers[p.id]).map((p) => p.id);
  const safeSoloHumanId = humanHandIds.length >= 1 ? (humanHandIds.includes(turn) ? turn : humanHandIds[0]) : null;
  const mySeat = isMultiplayer ? mpSeat : (safeSoloHumanId ?? 3);
  const normalCitiesOwned = cityIds.filter((id) => !owners[id].destroyed && owners[id].owner === turn && !holy.includes(id));
  const emptyHolyCities = holy.filter((id) => !owners[id].destroyed && owners[id].owner === null);
  const canBuyCardNow =
    handPlayable && !boughtCardThisTurn && active.soldiers >= 100 && (deckSize > 0 || grave.length > 0);
  const humanTurn = isViewerOnly ? false : isMultiplayer ? turn === mpSeat && !aiPlayers[turn] : !aiPlayers[turn];
  const canHolyTradeNow = handPlayable && humanTurn && normalCitiesOwned.length >= 3 && emptyHolyCities.length > 0;
  const dockPlayer = isMultiplayer
    ? (players[mpSeat] ?? players[0])
    : safeSoloHumanId !== null
      ? players[safeSoloHumanId]
      : players[0];
  const hideDockHand = isViewerOnly || (isMultiplayer ? Boolean(aiPlayers[mpSeat]) : safeSoloHumanId === null);
  const isTurnTimerPaused =
    showHome ||
    lobbyOpen ||
    tutorialStep !== null ||
    winner !== null ||
    Boolean(aiPlayers[turn]) ||
    phase === "rolling" ||
    phase === "moving" ||
    dRolling ||
    cardHold ||
    stagedCards.length > 0 ||
    modal !== null;
  const displayedTimerPaused = mpRole === "guest" || mpRole === "spectator" ? syncedTimerPaused : isTurnTimerPaused;
  const displayedAkinTimer = mpRole === "guest" || mpRole === "spectator" ? syncedAkinTimer : akinTimerSec;
  const dockHandPlayable = !isSpectator && handPlayable && dockPlayer.id === turn && humanTurn;

  function sendRemoteAct(key: string) {
    if (mpRoleRef.current === "spectator") return;
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "GAME_ACT", key }));
    }
  }

  function closeWs() {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore close error
      }
      wsRef.current = null;
    }
    setMpConnected(false);
    setMpConnecting(false);
  }

  function applySyncedSnapshot(st: GameSnapshot) {
    playersRef.current = st.players;
    ownersRef.current = st.owners;
    holyRef.current = st.holy;
    bankRef.current = st.bankPool;
    korKinRef.current = st.korKinState;
    activeSeatsRef.current = st.activeSeats;
    setPlayers(st.players);
    setOwners(st.owners);
    setHoly(st.holy);
    setTurn(st.turn);
    setRound(st.round);
    setBankPool(st.bankPool);
    setPhase(st.phase);
    setModal(st.modal);
    setWinner(st.winner);
    setDice(st.dice);
    setRots(st.rots);
    setDRot(st.dRot);
    setDRolling(st.dRolling);
    setLog(st.log);
    setDeckSize(st.deckSize);
    setGrave(st.grave);
    setLastRollSum(st.lastRollSum);
    setKorKinState(st.korKinState);
    setBoughtCardThisTurn(st.boughtCardThisTurn);
    setClashActive(st.clashActive);
    setStagedCards(st.stagedCards);
    setFlashSq(st.flashSq);
    if (st.battleBanner !== undefined) setBattleBanner(st.battleBanner ?? null);
    setAiPlayers(st.aiPlayers);
    setActiveSeats(st.activeSeats);
    if (typeof st.turnSeconds === "number") setTurnSeconds(st.turnSeconds);
    if (typeof st.turnTimerPaused === "boolean") setSyncedTimerPaused(st.turnTimerPaused);
    setSyncedAkinTimer(typeof st.akinTimerSec === "number" ? st.akinTimerSec : null);
    if (st.mode) setGameMode(st.mode);
  }

  function buildHostSnapshot(): GameSnapshot {
    return {
      players,
      owners,
      holy,
      turn,
      round,
      bankPool,
      phase,
      modal,
      winner,
      dice,
      rots,
      dRot,
      dRolling,
      log,
      deckSize,
      grave,
      lastRollSum,
      korKinState,
      boughtCardThisTurn,
      clashActive,
      stagedCards,
      flashSq,
      battleBanner,
      aiPlayers,
      activeSeats,
      turnSeconds,
      turnTimerPaused: isTurnTimerPaused,
      akinTimerSec,
      mode: gameMode,
    };
  }

  const hostSnapRef = useRef<() => GameSnapshot>(buildHostSnapshot);
  hostSnapRef.current = buildHostSnapshot;

  function ensureWs(overrideUrl?: string, silent = false): Promise<WebSocket> {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      return Promise.resolve(wsRef.current);
    }
    closeWs();
    setMpConnecting(true);
    if (!silent) setMpError(null);
    return new Promise((resolve, reject) => {
      let settled = false;
      const targetUrl = overrideUrl ?? wsUrl;
      const ws = new WebSocket(targetUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setMpConnected(true);
        setMpConnecting(false);
        setMpError(null);
        if (!settled) {
          settled = true;
          resolve(ws);
        }
      };

      ws.onerror = () => {
        setMpConnected(false);
        setMpConnecting(false);
        if (!silent) {
          setMpError("Sunucuya bağlanılamadı. Çok oyunculu sunucusunun çalıştığını ve adresi kontrol et.");
        }
        if (!settled) {
          settled = true;
          reject(new Error("WebSocket bağlantı hatası"));
        }
      };

      ws.onclose = () => {
        wsRef.current = null;
        setMpConnected(false);
        setMpConnecting(false);
        const saved = loadMpSession();
        if (!intentionalLeaveRef.current && saved) {
          if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
          reconnectTimerRef.current = window.setTimeout(() => {
            void attemptRejoin();
          }, 1800);
        }
      };

      ws.onmessage = (ev) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
        } catch {
          return;
        }
        if (msg.type === "PONG") return;
        if (msg.type === "ERROR") {
          setMpError(String(msg.error ?? "Bir hata oluştu."));
          return;
        }
        if (msg.type === "SESSION_EXPIRED") {
          clearMpSession();
          setRoomInfo(null);
          setMpRole("solo");
          return;
        }
        if (msg.type === "JOINED") {
          const seat = Number(msg.seat ?? 0);
          const isHost = Boolean(msg.isHost);
          const code = String(msg.code ?? "");
          const token = String(msg.token ?? "");
          intentionalLeaveRef.current = false;
          setMpSeat(seat);
          setMpRole(isHost ? "host" : "guest");
          setMpError(null);
          if (code && token) {
            saveMpSession(code, seat, token, myPreferredName, targetUrl);
          }
          return;
        }
        if (msg.type === "REJOINED") {
          const seat = Number(msg.seat ?? 0);
          const isHost = Boolean(msg.isHost);
          const code = String(msg.code ?? "");
          const token = String(msg.token ?? "");
          const started = Boolean(msg.started);
          intentionalLeaveRef.current = false;
          setMpSeat(seat);
          setMpRole(isHost ? "host" : "guest");
          setMpError(null);
          if (msg.room) {
            const rInfo = msg.room as RoomInfo;
            setRoomInfo(rInfo);
            if (rInfo.mode) setGameMode(rInfo.mode);
          }
          if (started) {
            setLobbyOpen(false);
            setShowHome(false);
          }
          if (code && token) {
            saveMpSession(code, seat, token, myPreferredName, targetUrl);
          }
          if (msg.state) {
            applySyncedSnapshot(msg.state as GameSnapshot);
            if (isHost && Array.isArray(msg.hostDeck)) {
              deckRef.current = msg.hostDeck as string[];
              graveRef.current = (msg.state as GameSnapshot).grave ?? [];
              syncPiles();
            }
          }
          return;
        }
        if (msg.type === "ROOM_LIST") {
          setPublicLobbies(Array.isArray(msg.rooms) ? (msg.rooms as PublicLobbySummary[]) : []);
          return;
        }
        if (msg.type === "NEED_SNAPSHOT" && mpRoleRef.current === "host") {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: "SNAPSHOT", state: hostSnapRef.current(), deck: deckRef.current }));
          }
          return;
        }
        if (msg.type === "SEAT_CONNECTION_STATUS" && mpRoleRef.current === "host") {
          const seat = Number(msg.seat);
          const online = Boolean(msg.online);
          const pName = String(msg.name ?? playersRef.current[seat]?.name ?? "Oyuncu");
          addLog(
            online
              ? `📶 ${pName} oyuna yeniden bağlandı!`
              : `📶 ${pName} geçici olarak ayrıldı (2 dakika içinde dönmezse Yapay Zeka devralacak).`,
          );
          return;
        }
        if (msg.type === "SEAT_AI_TAKEOVER" && mpRoleRef.current === "host") {
          const seat = Number(msg.seat);
          const isAi = Boolean(msg.isAi);
          const reason = String(msg.reason ?? "");
          setAiPlayers((prev) => ({ ...prev, [seat]: isAi }));
          const pName = playersRef.current[seat]?.name ?? "Oyuncu";
          if (isAi) {
            addLog(
              reason === "left"
                ? `🤖 ${pName} odadan ayrıldığı için Yapay Zeka devraldı.`
                : `🤖 ${pName} 2 dakikadır dönmediği için Yapay Zeka geçici olarak devraldı.`,
            );
          } else {
            addLog(`🎮 ${pName} kontrolü geri aldı!`);
          }
          return;
        }
        if (msg.type === "ROOM_STATE") {
          const rInfo = msg.room as RoomInfo;
          setRoomInfo(rInfo);
          if (rInfo?.mode) setGameMode(rInfo.mode);
          return;
        }
        if (msg.type === "GAME_STARTED") {
          const hostSeat = Number(msg.hostSeat ?? 0);
          const startedMode: GameMode = msg.mode === "ranked" ? "ranked" : "normal";
          const roster = (msg.roster as GameRosterEntry[]) ?? [];
          const namesMap: Record<number, string> = {};
          const avatarIdsMap: Record<number, string> = {};
          const aiProfileIdsMap: Record<number, string> = {};
          const aiMap: Record<number, boolean> = {};
          const activeMap: Record<number, boolean> = {};
          for (const r of roster) {
            namesMap[r.seat] = r.name;
            if (r.avatarId) avatarIdsMap[r.seat] = r.avatarId;
            if (r.aiProfileId) aiProfileIdsMap[r.seat] = r.aiProfileId;
            aiMap[r.seat] = r.isAi;
            activeMap[r.seat] = r.active;
          }
          setGameMode(startedMode);
          setLobbyOpen(false);
          setShowHome(false);
          if (mpSeatRef.current === hostSeat) {
            setMpRole("host");
            newGame({
              names: namesMap,
              avatarIds: avatarIdsMap,
              aiProfileIds: aiProfileIdsMap,
              aiMap,
              activeMap,
              initialLog:
                startedMode === "ranked"
                  ? "🏆 Dereceli çok oyunculu sefer başladı!"
                  : "⚔️ Çok oyunculu sefer başladı!",
            });
          } else {
            setMpRole("guest");
            activeSeatsRef.current = activeMap;
            setActiveSeats(activeMap);
            setAiPlayers(aiMap);
          }
          return;
        }
        if (msg.type === "SPECTATED") {
          intentionalLeaveRef.current = true;
          clearMpSession();
          setMpSeat(-1);
          setMpRole("spectator");
          setMpError(null);
          if (msg.room) {
            const rInfo = msg.room as RoomInfo;
            setRoomInfo(rInfo);
            if (rInfo.mode) setGameMode(rInfo.mode);
          }
          setLobbyOpen(false);
          setShowHome(false);
          if (msg.state) applySyncedSnapshot(msg.state as GameSnapshot);
          return;
        }
        if (msg.type === "ROOM_CLOSED") {
          setMpError("İzlenen oda kapandı.");
          setRoomInfo(null);
          setMpRole("solo");
          setMpSeat(3);
          setLobbyOpen(false);
          setShowHome(true);
          return;
        }
        if (msg.type === "SNAPSHOT" && (mpRoleRef.current === "guest" || mpRoleRef.current === "spectator")) {
          applySyncedSnapshot(msg.state as GameSnapshot);
          return;
        }
        if (msg.type === "GAME_ACT" && mpRoleRef.current === "host") {
          onRemoteActRef.current(Number(msg.fromSeat), String(msg.key ?? ""));
          return;
        }
        if (msg.type === "HOST_CHANGED") {
          const newHost = Number(msg.newHostSeat ?? 0);
          if (mpSeatRef.current === newHost) {
            setMpRole("host");
            addLog("⚠️ Oda kurucusu ayrıldığı için yetki sana geçti.");
          }
        }
      };
    });
  }

  async function attemptRejoin() {
    const saved = loadMpSession();
    if (!saved || intentionalLeaveRef.current) return;
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) return;
    try {
      if (saved.name) setMyPreferredName(saved.name);
      const targetWsUrl = saved.wsUrl || wsUrl;
      if (saved.wsUrl && saved.wsUrl !== wsUrl) setWsUrl(saved.wsUrl);
      const ws = await ensureWs(targetWsUrl);
      ws.send(JSON.stringify({ type: "REJOIN_ROOM", code: saved.code, token: saved.token }));
    } catch {
      // retry timer handled by onclose
    }
  }

  function persistPreferredName(playerName: string) {
    setMyPreferredName(playerName);
    try {
      localStorage.setItem("urus_player_name_v1", playerName);
    } catch {
      // ignore storage error
    }
  }

  function handleChangeAvatar(nextAvatarId: string) {
    setPreferredAvatarId(nextAvatarId);
    saveAvatarId(nextAvatarId);
  }

  function handleChangeWsUrl(nextUrl: string) {
    setWsUrl(nextUrl);
    saveCustomWsUrl(nextUrl);
    if (wsRef.current && mpRole === "solo" && !roomInfo) {
      closeWs();
    }
  }

  async function handleRefreshLobbies() {
    setAmbientLobbies((prev) => refreshAmbientLobbies(prev));
    try {
      const ws = await ensureWs(wsUrl, false);
      ws.send(JSON.stringify({ type: "LIST_ROOMS" }));
    } catch {
      // error shown by ensureWs
    }
  }

  async function handleCreateRoom(opts: CreateRoomOptions) {
    setAmbientRoomCode(null);
    setQuickMaskedSeats({});
    const { playerName, fillWithAi, mode = "normal", isPublic = true, maxPlayers = 4, title, avatarId } = opts;
    const chosenAvatar = avatarId ?? preferredAvatarId;
    intentionalLeaveRef.current = false;
    persistPreferredName(playerName);
    if (avatarId) handleChangeAvatar(avatarId);
    setGameMode(mode);
    try {
      const ws = await ensureWs();
      ws.send(
        JSON.stringify({
          type: "CREATE_ROOM",
          name: playerName,
          avatarId: chosenAvatar,
          fillWithAi,
          mode,
          isPublic,
          maxPlayers,
          title,
        }),
      );
    } catch {
      // error already shown
    }
  }

  async function handleJoinRoom(code: string, playerName: string, avatarId?: string) {
    setAmbientRoomCode(null);
    setQuickMaskedSeats({});
    const chosenAvatar = avatarId ?? preferredAvatarId;
    intentionalLeaveRef.current = false;
    persistPreferredName(playerName);
    if (avatarId) handleChangeAvatar(avatarId);
    try {
      const ws = await ensureWs();
      ws.send(JSON.stringify({ type: "JOIN_ROOM", code, name: playerName, avatarId: chosenAvatar }));
    } catch {
      // error already shown
    }
  }

  function startAmbientSpectate(ambient: AmbientLobbyEntry) {
    intentionalLeaveRef.current = true;
    clearMpSession();
    if (roomInfo) handleLeaveRoom();
    setMpRole("solo");
    setMpSeat(3);
    setGameMode(ambient.mode);
    setLobbyOpen(false);
    setShowHome(false);
    setAmbientRoomCode(ambient.code);
    setQuickMaskedSeats({});

    const activeMap: Record<number, boolean> = { 0: false, 1: false, 2: false, 3: false, 4: false };
    const aiMap: Record<number, boolean> = { 0: false, 1: false, 2: false, 3: false, 4: false };
    const names: Record<number, string> = {};
    const avatarIds: Record<number, string> = {};
    const aiProfileIds: Record<number, string> = {};

    for (const slot of ambient.players) {
      activeMap[slot.seat] = true;
      aiMap[slot.seat] = true;
      names[slot.seat] = slot.name;
      avatarIds[slot.seat] = slot.avatarId;
      aiProfileIds[slot.seat] = slot.aiProfileId;
    }

    const rosterText = ambient.players.map((p) => p.name).join(" · ");
    newGame({
      names,
      avatarIds,
      aiProfileIds,
      activeMap,
      aiMap,
      ambientLobby: ambient,
      initialLog: `⚔️ Canlı Maç (#${ambient.code}) · ${rosterText}`,
    });
  }

  async function handleSpectateRoom(code: string) {
    const ambientMatch = ambientLobbies.find((a) => a.code === code);
    if (ambientMatch) {
      if (ambientMatch.spectateLocked) return;
      startAmbientSpectate(ambientMatch);
      return;
    }
    setAmbientRoomCode(null);
    intentionalLeaveRef.current = true;
    clearMpSession();
    try {
      const ws = await ensureWs();
      ws.send(JSON.stringify({ type: "SPECTATE_ROOM", code }));
    } catch {
      // error already shown
    }
  }

  async function handleQuickMatch(playerName: string, mode: GameMode, maxPlayers: CapacityOption = 4, avatarId?: string) {
    setAmbientRoomCode(null);
    setQuickMaskedSeats({});
    const chosenAvatar = avatarId ?? preferredAvatarId;
    intentionalLeaveRef.current = false;
    persistPreferredName(playerName);
    if (avatarId) handleChangeAvatar(avatarId);
    setGameMode(mode);
    try {
      const ws = await ensureWs();
      ws.send(
        JSON.stringify({
          type: "QUICK_MATCH",
          name: playerName,
          avatarId: chosenAvatar,
          mode,
          maxPlayers,
          fillWithAi: mode === "normal",
        }),
      );
    } catch {
      // error already shown
    }
  }

  function handleToggleAiFill(fillWithAi: boolean) {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "TOGGLE_AI_FILL", fillWithAi }));
    }
  }

  function handleShuffleRoomAi() {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "SHUFFLE_AI" }));
    }
  }

  function handleStartMultiplayer() {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "START_GAME" }));
    }
  }

  function handleStartQuickAmbientMatch(
    playerName: string,
    maxPlayers: CapacityOption,
    avatarId: string,
    roster: QuickMatchOpponentSlot[],
  ) {
    setTutorialStep(null);
    setAmbientRoomCode(null);
    intentionalLeaveRef.current = true;
    clearMpSession();
    persistPreferredName(playerName);
    if (avatarId) handleChangeAvatar(avatarId);
    if (roomInfo) handleLeaveRoom();
    setMpRole("solo");
    setMpSeat(3);
    setGameMode("normal");
    setLobbyOpen(false);
    setShowHome(false);

    const activeMap: Record<number, boolean> = { 0: false, 1: false, 2: false, 3: true, 4: false };
    const aiMap: Record<number, boolean> = { 0: false, 1: false, 2: false, 3: false, 4: false };
    const maskedMap: Record<number, boolean> = {};
    const names: Record<number, string> = { 3: playerName };
    const avatarIds: Record<number, string> = { 3: avatarId || preferredAvatarId };
    const aiProfileIds: Record<number, string> = { 3: avatarId || preferredAvatarId };

    for (const slot of roster) {
      activeMap[slot.seat] = true;
      aiMap[slot.seat] = true;
      names[slot.seat] = slot.name;
      avatarIds[slot.seat] = slot.avatarId;
      aiProfileIds[slot.seat] = slot.aiProfileId;
      if (!slot.isVisibleAi) {
        maskedMap[slot.seat] = true;
      }
    }

    setQuickMaskedSeats(maskedMap);
    const rivalNames = roster.map((s) => s.name).join(" · ");
    newGame({
      names,
      avatarIds,
      aiProfileIds,
      activeMap,
      aiMap,
      initialLog: `⚡ Hızlı Maç (${maxPlayers} Kişi) başladı! Oyuncular: ${playerName} · ${rivalNames}`,
    });
  }

  function handleLeaveRoom() {
    setAmbientRoomCode(null);
    setQuickMaskedSeats({});
    intentionalLeaveRef.current = true;
    clearMpSession();
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "LEAVE_ROOM" }));
    }
    setRoomInfo(null);
    setMpRole("solo");
    setMpSeat(3);
    setGameMode("normal");
    closeWs();
  }

  function handleReturnHome() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setWinner(null);
    setModal(null);
    setPhase("roll");
    setAmbientRoomCode(null);
    setQuickMaskedSeats({});
    setTutorialStep(null);
    if (mpRole === "spectator") {
      intentionalLeaveRef.current = true;
      clearMpSession();
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "LEAVE_SPECTATE" }));
      }
      setRoomInfo(null);
      setMpRole("solo");
      setMpSeat(3);
      setGameMode("normal");
      closeWs();
    } else if (roomInfo) {
      handleLeaveRoom();
    } else {
      intentionalLeaveRef.current = true;
      clearMpSession();
      setMpRole("solo");
      setMpSeat(3);
    }
    setLobbyOpen(false);
    setShowHome(true);
  }

  function handleStartTutorial(playerName: string, avatarId?: string) {
    const chosenAvatar = avatarId ?? preferredAvatarId;
    setAmbientRoomCode(null);
    setQuickMaskedSeats({});
    intentionalLeaveRef.current = true;
    clearMpSession();
    persistPreferredName(playerName);
    if (avatarId) handleChangeAvatar(avatarId);
    if (roomInfo) handleLeaveRoom();
    setMpRole("solo");
    setMpSeat(3);
    setGameMode("normal");
    setLobbyOpen(false);
    setShowHome(false);
    setTutorialStep(0);

    newGame({
      names: {
        0: "Börü Han (Eğitmen)",
        1: "Tomris Hatun",
        2: "Alp Er Tunga",
        3: playerName,
        4: "Mete Han",
      },
      avatarIds: {
        0: "boru-han",
        1: "tomris-hatun",
        2: "alp-er-tunga",
        3: chosenAvatar,
        4: "mete-han",
      },
      aiProfileIds: {
        0: "boru-han",
        3: chosenAvatar,
      },
      activeMap: { 0: true, 1: false, 2: false, 3: true, 4: false },
      aiMap: { 0: true, 1: false, 2: false, 3: false, 4: false },
      tutorialHand: [
        "akin-kusatma-kuleleri",
        "zar-ak-ana",
        "eko-kahraman",
        "iptal-red",
        "iptal-gok-demir",
      ],
      tutorialStartTurn: 3,
      tutorialSetup: true,
      initialLog: `🎓 Öğretici Seferi başladı! Hedef: 4 Kutsal Şehri fethetmek. Kartlarını inceleyebilir veya ZAR ATabilirsin.`,
    });
  }

  function handleStartAiSolo(playerName: string, selectedAiIds?: string[], avatarId?: string) {
    setTutorialStep(null);
    setAmbientRoomCode(null);
    setQuickMaskedSeats({});
    const chosenAvatar = avatarId ?? preferredAvatarId;
    intentionalLeaveRef.current = true;
    clearMpSession();
    persistPreferredName(playerName);
    if (avatarId) handleChangeAvatar(avatarId);
    if (roomInfo) handleLeaveRoom();
    setMpRole("solo");
    setMpSeat(3);
    setGameMode("normal");
    setLobbyOpen(false);
    setShowHome(false);

    const lowName = playerName.trim().toLowerCase();
    const randomPicks = pickRandomAiProfiles(4, [chosenAvatar]);
    const ai0 = (selectedAiIds?.[0] && AI_PROFILE_BY_ID[selectedAiIds[0]]) || randomPicks[0];
    const ai1 = (selectedAiIds?.[1] && AI_PROFILE_BY_ID[selectedAiIds[1]]) || randomPicks[1];
    const ai2 = (selectedAiIds?.[2] && AI_PROFILE_BY_ID[selectedAiIds[2]]) || randomPicks[2];
    const ai4 = randomPicks[3];

    const ensureUniqueAiName = (aiName: string, seatFallback: string) =>
      aiName.trim().toLowerCase() === lowName ? seatFallback : aiName;

    newGame({
      names: {
        0: ensureUniqueAiName(ai0.name, "Kürşad"),
        1: ensureUniqueAiName(ai1.name, "Tomris Hatun"),
        2: ensureUniqueAiName(ai2.name, "Alp Er Tunga"),
        3: playerName,
        4: ensureUniqueAiName(ai4.name, "Mete Han"),
      },
      avatarIds: {
        0: ai0.avatarId,
        1: ai1.avatarId,
        2: ai2.avatarId,
        3: chosenAvatar,
        4: ai4.avatarId,
      },
      aiProfileIds: {
        0: ai0.id,
        1: ai1.id,
        2: ai2.id,
        3: chosenAvatar,
        4: ai4.id,
      },
      activeMap: { 0: true, 1: true, 2: true, 3: true, 4: false },
      aiMap: { ...DEFAULT_AI_PLAYERS },
      initialLog: `🤖 Yapay Zeka Seferi: ${playerName} vs ${ai0.name}, ${ai1.name}, ${ai2.name}!`,
    });
  }

  function reclaimMySeat() {
    if (mpRole === "host") {
      setAiPlayers((prev) => ({ ...prev, [mpSeat]: false }));
      addLog(`🎮 ${playersRef.current[mpSeat]?.name ?? "Oyuncu"} kontrolü geri aldı!`);
    }
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "RECLAIM_SEAT" }));
    }
  }

  onRemoteActRef.current = (fromSeat: number, key: string) => {
    if (mpRole !== "host") return;
    if (key === "top:roll") {
      if (turnRef.current === fromSeat && phase === "roll" && !dRolling) roll();
      return;
    }
    if (key === "top:buyCard") {
      if (turnRef.current === fromSeat && canBuyCardNow) buyCard();
      return;
    }
    if (key === "top:holyTrade") {
      if (turnRef.current === fromSeat && (phase === "roll" || phase === "end")) {
        const ownNorm = cityIds.filter((id) => !ownersRef.current[id].destroyed && ownersRef.current[id].owner === fromSeat && !holyRef.current.includes(id));
        const empH = holyRef.current.filter((id) => !ownersRef.current[id].destroyed && ownersRef.current[id].owner === null);
        if (ownNorm.length >= 3 && empH.length > 0) {
          afterRef.current = phase;
          openModal({
            kind: "holyTrade",
            selectedNormal: ownNorm.length === 3 ? ownNorm : [],
            targetHoly: empH.length === 1 ? empH[0] : null,
          });
        }
      }
      return;
    }
    if (key === "top:endTurn") {
      if (turnRef.current === fromSeat && phase === "end") endTurn();
      return;
    }
    if (key.startsWith("hand:play:")) {
      const idx = Number(key.slice("hand:play:".length));
      if (turnRef.current === fromSeat && Number.isFinite(idx)) playCard(idx);
      return;
    }
    if (key.startsWith("hand:discard:")) {
      const idx = Number(key.slice("hand:discard:".length));
      if (turnRef.current === fromSeat && Number.isFinite(idx)) discardFromHand(idx);
      return;
    }
    if (key.startsWith("sidebar:payDebt:")) {
      const di = Number(key.slice("sidebar:payDebt:".length));
      if (turnRef.current === fromSeat && Number.isFinite(di)) payDebtEarly(di);
      return;
    }
    if (key.startsWith("square:pick:")) {
      const sqId = Number(key.slice("square:pick:".length));
      if (turnRef.current === fromSeat && !aiPlayers[fromSeat] && Number.isFinite(sqId)) pickSquare(sqId);
      return;
    }
    if (key.startsWith("m:")) {
      const actKey = key.slice(2);
      if (!isSeatAllowedInModal(modalRef.current, turnRef.current, fromSeat, actKey)) return;
      mpModalActsRef.current[actKey]?.();
      return;
    }
    if (key.startsWith("midx:")) {
      const rest = key.slice("midx:".length);
      const sep = rest.indexOf(":");
      if (sep === -1) return;
      const expectedKind = rest.slice(0, sep);
      const bIdx = Number(rest.slice(sep + 1));
      if (modalRef.current?.kind !== expectedKind) return;
      if (!isSeatAllowedInModal(modalRef.current, turnRef.current, fromSeat)) return;
      const btns = modalDomRef.current?.querySelectorAll("button");
      const targetBtn = btns?.[bIdx];
      if (targetBtn && !targetBtn.disabled) {
        bypassTrustRef.current = true;
        try {
          targetBtn.click();
        } finally {
          bypassTrustRef.current = false;
        }
      }
    }
  };

  const handleModalClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (bypassTrustRef.current) return;
    const btn = (e.target as HTMLElement | null)?.closest("button");
    if (!btn || !modalDomRef.current || btn.disabled) return;

    const actKey = btn.dataset.mpAct;
    const localSeatForModal = isMultiplayer
      ? mpSeat
      : modalRef.current && !isViewerOnly
        ? (playersRef.current.find(
            (p) =>
              !aiPlayers[p.id] &&
              activeSeatsRef.current[p.id] !== false &&
              isSeatAllowedInModal(modalRef.current, turnRef.current, p.id, actKey),
          )?.id ?? -1)
        : -1;
    const allowed =
      !isViewerOnly &&
      localSeatForModal >= 0 &&
      !aiPlayers[localSeatForModal] &&
      isSeatAllowedInModal(modalRef.current, turnRef.current, localSeatForModal, actKey);
    if (!allowed) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (!isMultiplayer) return;
    if (mpRole === "guest") {
      e.preventDefault();
      e.stopPropagation();
      if (actKey) {
        sendRemoteAct(`m:${actKey}`);
      } else {
        const idx = Array.from(modalDomRef.current.querySelectorAll("button")).indexOf(btn);
        if (idx >= 0 && modalRef.current) {
          sendRemoteAct(`midx:${modalRef.current.kind}:${idx}`);
        }
      }
    }
  };

  useEffect(() => {
    if (mpRole !== "host" || wsRef.current?.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ type: "SNAPSHOT", state: buildHostSnapshot(), deck: deckRef.current }));
  }, [
    mpRole,
    players,
    owners,
    holy,
    turn,
    round,
    bankPool,
    phase,
    modal,
    winner,
    dice,
    rots,
    dRot,
    dRolling,
    log,
    deckSize,
    grave,
    lastRollSum,
    korKinState,
    boughtCardThisTurn,
    clashActive,
    stagedCards,
    flashSq,
    aiPlayers,
    activeSeats,
    turnSeconds,
    isTurnTimerPaused,
    akinTimerSec,
  ]);

  // Giris ekrani veya lobi acikken aktif acik odalari canli cek
  useEffect(() => {
    if (!showHome && !lobbyOpen) return;
    let active = true;
    const loadLobbies = async () => {
      try {
        const ws = await ensureWs(wsUrl, true);
        if (active && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: "LIST_ROOMS" }));
        }
      } catch {
        // silent background check
      }
    };
    void loadLobbies();
    const iv = window.setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "LIST_ROOMS" }));
      }
    }, 8000);
    return () => {
      active = false;
      clearInterval(iv);
    };
  }, [showHome, lobbyOpen, wsUrl]);

  // Mobil tarayicida ana ekrana donulup geri gelindiginde odaya otomatik yeniden baglan + heartbeat
  useEffect(() => {
    void attemptRejoin();
    const wakeHandler = () => {
      if (document.visibilityState === "hidden") return;
      void attemptRejoin();
    };
    document.addEventListener("visibilitychange", wakeHandler);
    window.addEventListener("focus", wakeHandler);
    window.addEventListener("online", wakeHandler);
    window.addEventListener("pageshow", wakeHandler);
    const pingTimer = window.setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "PING" }));
      }
    }, 20000);
    return () => {
      document.removeEventListener("visibilitychange", wakeHandler);
      window.removeEventListener("focus", wakeHandler);
      window.removeEventListener("online", wakeHandler);
      window.removeEventListener("pageshow", wakeHandler);
      clearInterval(pingTimer);
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  // Lobi (ana ekran) acikken telifsiz savas muzigi cal ve ilk dokunusta tarayici ses kilidini ac
  useEffect(() => {
    if (showHome) {
      startLobbyMusic();
    } else {
      stopLobbyMusic();
    }
    const unlock = () => unlockAndStartMusicIfWanted();
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [showHome]);

  // Cok oyunculuda aktif oyuncu 2 dakika hamle yapmazsa gecici olarak YZ devralir
  useEffect(() => {
    if (showHome || lobbyOpen || mpRole !== "host" || winner !== null || phase === "rolling" || phase === "moving" || dRolling) return;
    let waitSeat: number | null = null;
    if (!modal) {
      if (!aiPlayers[turn] && activeSeats[turn] !== false) waitSeat = turn;
    } else if (modal.kind === "duel") {
      const curRoller = modal.rolls.length === 0 || modal.rolls.length === 2 ? modal.cfg.atk : modal.cfg.def;
      if (!aiPlayers[curRoller]) waitSeat = curRoller;
    } else {
      const singleActors = players.filter((p) => !aiPlayers[p.id] && activeSeats[p.id] !== false && isSeatAllowedInModal(modal, turn, p.id));
      if (singleActors.length === 1) waitSeat = singleActors[0].id;
    }
    if (waitSeat === null) return;

    const timer = window.setTimeout(() => {
      const targetName = playersRef.current[waitSeat]?.name ?? "Oyuncu";
      setAiPlayers((prev) => ({ ...prev, [waitSeat]: true }));
      addLog(`⏳ ${targetName} 2 dakikadır hamle yapmadığı için Yapay Zeka geçici olarak devraldı.`);
    }, 120000);

    return () => clearTimeout(timer);
  }, [showHome, lobbyOpen, mpRole, winner, phase, dRolling, turn, modal, players, aiPlayers, activeSeats, lastRollSum, log.length]);

  // 45 saniyelik akıllı tur süresi: savaş, kart, zar ve kombo anlarında durur; sadece boşta beklenirken azalır
  useEffect(() => {
    if (showHome || lobbyOpen || mpRole === "guest" || mpRole === "spectator") return;
    if (wasTimerPausedRef.current && !isTurnTimerPaused && (phase === "roll" || phase === "end") && winner === null) {
      // Hamle / savaş / kombo az önce bittiyse süre tekrar 45 saniyeye tazelenir
      setTurnSeconds(TURN_TIME_SECONDS);
    }
    wasTimerPausedRef.current = isTurnTimerPaused;
  }, [showHome, lobbyOpen, mpRole, isTurnTimerPaused, phase, winner]);

  useEffect(() => {
    if (showHome || lobbyOpen || mpRole === "guest" || mpRole === "spectator" || isTurnTimerPaused) return;
    if (phase !== "roll" && phase !== "end") return;
    const iv = window.setInterval(() => {
      setTurnSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(iv);
  }, [showHome, lobbyOpen, mpRole, isTurnTimerPaused, phase, turn]);

  useEffect(() => {
    if (showHome || lobbyOpen || mpRole === "guest" || mpRole === "spectator" || isTurnTimerPaused || turnSeconds > 0) return;
    if (phase === "roll") {
      addLog(`⏱️ ${playersRef.current[turn].name} 25 sn hamle yapmadı — zar otomatik atıldı!`);
      roll();
    } else if (phase === "end") {
      addLog(`⏱️ ${playersRef.current[turn].name} tur süresi doldu — sıra geçiyor.`);
      endTurn();
    }
  }, [showHome, lobbyOpen, mpRole, isTurnTimerPaused, turnSeconds, phase, turn]);

  // Akın içi hızlı zamanlayıcılar (hedef seçimi 10s, kart/müdahale penceresi 7s, zar atma 3s)
  const runAkinTimeoutActionRef = useRef<() => void>(() => {});
  runAkinTimeoutActionRef.current = () => {
    const m = modalRef.current;
    if (!m || dRolling || winner !== null) return;
    const ps = playersRef.current;
    const ow = ownersRef.current;
    const hl = holyRef.current;

    if (m.kind === "akinTarget") {
      const actor = m.actor;
      let targets: number[] = [];
      if (m.allowedCities) targets = m.allowedCities.filter((id) => !isProtectedFromAkin(ow[id]));
      else if (m.mode === "nearest") targets = findNearestRivalCities(ps[actor].position, actor, ow);
      else if (m.mode === "farthest") targets = findFarthestRivalCities(ps[actor].position, actor, ow);
      else if (m.mode === "lowestSoldiers") targets = findLowestSoldierRivalCities(actor, ps, ow);
      else if (m.mode === "highestSoldiers") targets = findHighestSoldierRivalCities(actor, ps, ow);
      else if (m.mode === "strongCity") targets = findStrongRivalCities(actor, ow);
      else if (m.mode === "noTaht") targets = getAttackableRivalCities(actor, ow).filter((id) => !ow[id].taht);
      else if (m.mode === "highestRent") targets = findHighestRentRivalCities(actor, ow);
      else if (m.mode === "recentCaptured") targets = getAttackableRivalCities(actor, ow).filter((id) => ow[id].lastCapturedRound !== null);
      else if (m.mode === "nonHoly") targets = getAttackableRivalCities(actor, ow).filter((id) => !hl.includes(id));
      else if (m.mode === "subedey2") targets = getAttackableRivalCities(actor, ow).filter((id) => id !== m.excludeCity);
      else targets = getAttackableRivalCities(actor, ow);

      if (targets.length === 0) {
        if (m.mode === "adjacent" || m.mode === "kanSarhoslugu" || m.mode === "bayezid") finishInterruptedAkin();
        else closeAndEnd();
        return;
      }
      const chosenSq = targets[0];
      addLog(`⏱️ 10 sn doldu — ${ps[actor].name} için hedef otomatik seçildi (${boardData[chosenSq].name}).`);
      startAkinFromTarget(actor, chosenSq, m.mode, m.cardIdx, m.cardId, m.subedeyFirstLost);
      return;
    }

    if (m.kind === "akinCancelReaction") {
      addLog("⏱️ 7 sn doldu — savunma kartı oynanmadı, düello başlıyor!");
      enterDuelEngine(m.cfg);
      return;
    }

    if (m.kind === "spartacusReaction") {
      const cont = spartacusContRef.current;
      spartacusContRef.current = null;
      addLog("⏱️ 7 sn Spartacus müdahale süresi doldu.");
      if (cont) cont();
      else closeAndEnd();
      return;
    }

    if (m.kind === "cardReaction") {
      addLog("⏱️ 7 sn kart tepkisi süresi doldu.");
      allowTopCardReaction();
      return;
    }

    if (m.kind === "akinLoseReaction") {
      const cont = akinLoseContRef.current;
      akinLoseContRef.current = null;
      addLog("⏱️ 7 sn son savunma süresi doldu.");
      if (cont) cont(false);
      else closeAndEnd();
      return;
    }

    if (m.kind === "mudahaleSide") {
      addLog("⏱️ 7 sn müdahale hedefi seçimi doldu.");
      setModal(m.duel);
      return;
    }

    if (m.kind === "gumusAkceRedirect") {
      addLog("⏱️ 7 sn Gümüş Akçe süresi doldu — hedef değişmedi.");
      if (m.kindMode === "akin" && m.duelCfg) {
        proceedAkinWithCancelCheck({ ...m.duelCfg, gumusChecked: true });
      } else {
        confirmPlayerPickAction(m.victim, m.cardId, m.cardIdx, true);
      }
      return;
    }

    if (m.kind === "duel") {
      if (m.piriPendingRoll) {
        const pending = m.piriPendingRoll;
        const actorId = pending.actor === "atk" ? m.cfg.atk : m.cfg.def;
        const nextPiri =
          pending.actor === "atk"
            ? { atkPiriReis: pending.step >= 2 ? false : m.atkPiriReis }
            : { defPiriReis: pending.step >= 3 ? false : m.defPiriReis };
        addLog(`⏱️ 7 sn doldu — ${ps[actorId].name} gelen zarı (${pending.val}) kullandı.`);
        if (m.rolls.length === 3) setDuelUnlockAt(Date.now() + 7000);
        setModal({ ...m, rolls: [...m.rolls, pending.val], piriPendingRoll: undefined, ...nextPiri });
        return;
      }
      if (m.cerenPickFor) {
        const isAtkPick = m.cerenPickFor === "atk";
        const cActor = isAtkPick ? m.cfg.atk : m.cfg.def;
        const idx = isAtkPick ? 0 : 1;
        const oldV = m.rolls[idx] ?? 1;
        const nextRolls = [...m.rolls];
        nextRolls[idx] = 7 - oldV;
        addLog(`⏱️ 7 sn doldu — Ceren Taktiği ${ps[cActor].name} zarını çevirdi: ${oldV} → ${7 - oldV}.`);
        setModal({
          ...m,
          rolls: nextRolls,
          cerenPickFor: undefined,
          ...(isAtkPick ? { atkFlipped: true } : { defFlipped: true }),
        });
        return;
      }
      if (m.bamsiDice) {
        const picks = m.bamsiPicked ?? [0, 1];
        const vA = m.bamsiDice[picks[0]];
        const vB = m.bamsiDice[picks[1]];
        addLog(`⏱️ 7 sn doldu — Bamsı Beyrek zarları onaylandı: ${vA} + ${vB}`);
        setModal({ ...m, rolls: [vA, m.rolls[1], vB], bamsiDice: undefined, bamsiPicked: undefined });
        return;
      }
      if (m.cerberusDice) {
        const picks = m.cerberusPicked ?? [0, 1];
        const vA = m.cerberusDice[picks[0]];
        const vB = m.cerberusDice[picks[1]];
        const label =
          (m.defThreeDiceSource ?? (m.cfg.defCounterAkinOnWin ? "alparslan" : "cerberus")) === "alparslan"
            ? "Sultan Alparslan'ın Pususu"
            : "Cerberus";
        addLog(`⏱️ 7 sn doldu — ${label} zarları onaylandı: ${vA} + ${vB}`);
        setDuelUnlockAt(Date.now() + 7000);
        setModal({ ...m, rolls: [m.rolls[0], vA, m.rolls[2], vB], cerberusDice: undefined, cerberusPicked: undefined });
        return;
      }
      if (m.rolls.length < 4) {
        const curRoller = m.rolls.length === 0 || m.rolls.length === 2 ? m.cfg.atk : m.cfg.def;
        addLog(`⏱️ 3 sn zar süresi doldu — ${ps[curRoller].name} için zar otomatik atıldı!`);
        duelRoll();
        return;
      }
      addLog("⏱️ Kart ve devam süresi doldu — düello sonuçlandırılıyor.");
      finishDuel(m);
      return;
    }

    // Dondurma / suistimal önleme: Manipülatör, Tapu, Kurgan ve diğer karar modalları için 12 sn otomatik çözüm
    if (m.kind === "kitlik") {
      const owned = cityIds.filter((id) => ow[id].owner !== null);
      const pick = owned.find((id) => ow[id].owner !== turnRef.current) ?? owned[0];
      addLog("⏱️ 12 sn Kıtlık süresi doldu — hedef otomatik seçildi.");
      if (pick !== undefined) famine(pick);
      else closeAndEnd();
      return;
    }

    if (m.kind === "handLimit") {
      const curPl = playersRef.current[m.player];
      if (curPl && curPl.hand.length > MAX_HAND) {
        const dropIdx = pickAiDiscardIndex(m.player, curPl.hand, curPl);
        const droppedCid = removeCardFromHand(m.player, dropIdx);
        if (droppedCid) {
          sendToGrave(droppedCid);
          addLog(`⏱️ 12 sn doldu — ${curPl.name} el limitinden “${cardById(droppedCid)?.name ?? droppedCid}” kartını attı.`);
        }
      }
      if ((playersRef.current[m.player]?.hand.length ?? 0) <= MAX_HAND) {
        setModal(null);
        setPhase(m.returnPhase);
      }
      return;
    }

    if (m.kind === "discardPick") {
      const tPl = playersRef.current[m.targetPlayer];
      if (tPl && tPl.hand.length > 0) {
        const dropIdx = pickAiDiscardIndex(m.targetPlayer, tPl.hand, tPl);
        const cid = removeCardFromHand(m.targetPlayer, dropIdx);
        if (cid) {
          sendToGrave(cid);
          addLog(`⏱️ 12 sn doldu — ${tPl.name} “${cardById(cid)?.name ?? cid}” kartını Kurgan'a attı.`);
        }
      }
      if (m.count > 1 && (playersRef.current[m.targetPlayer]?.hand.length ?? 0) > 0) {
        setModal({ ...m, count: m.count - 1 });
        return;
      }
      const c = discardContRef.current;
      discardContRef.current = null;
      if (c) c();
      else closeAndEnd();
      return;
    }

    if (m.kind === "sahteFermanReaction") {
      addLog("⏱️ 12 sn Sahte Ferman süresi doldu.");
      declineSahteFerman();
      return;
    }

    if (m.kind === "optionalCardOffer") {
      const cont = optionalOfferContRef.current;
      optionalOfferContRef.current = null;
      setModal(null);
      addLog("⏱️ 12 sn kart tepki süresi doldu.");
      if (cont) cont(false);
      else closeAndEnd();
      return;
    }

    if (m.kind === "kervanReaction") {
      addLog("⏱️ 12 sn Er Meydanı maaş tepkisi doldu.");
      resolveKervan(null);
      return;
    }

    if (m.kind === "bayezidReaction") {
      addLog("⏱️ 12 sn Yıldırım Bayezid tepkisi doldu.");
      triggerBayezid(null);
      return;
    }

    if (m.kind === "kutsalIttifakOffer") {
      const cont = postDuelHookRef.current;
      postDuelHookRef.current = null;
      addLog("⏱️ 12 sn Kutsal İttifak süresi doldu.");
      if (cont) cont();
      else finishInterruptedAkin();
      return;
    }

    if (m.kind === "oradaDurPick") {
      addToBank(-250);
      updatePlayers((ps) => ps.map((p, i) => (i === m.cfg.def ? { ...p, soldiers: p.soldiers + 250 } : p)));
      updateOwners((own) => ({ ...own, [m.cfg.sq]: { ...own[m.cfg.sq], owner: null, taht: false, kale: false } }));
      addLog(`⏱️ 12 sn Orada Dur süresi doldu — ${boardData[m.cfg.sq].name} bankaya satıldı.`);
      finishInterruptedAkin();
      return;
    }

    if (m.kind === "luraRedirectPick") {
      const targetSq = m.altCities[0];
      if (targetSq !== undefined && ownersRef.current[targetSq]?.owner !== null && ownersRef.current[targetSq]?.owner !== undefined) {
        const newDef = ownersRef.current[targetSq].owner as number;
        const srcCard = m.cfg.cardId ? cardById(m.cfg.cardId) : undefined;
        const ignoresKale =
          Boolean(playersRef.current[m.cfg.atk].sahiTopuBuff) ||
          (srcCard ? hasEffect(srcCard, "kale_iptal") : false);
        addLog(`⏱️ Süre doldu — ${m.cardName} akını otomatik ${boardData[targetSq].name} şehrine yönlendirdi!`);
        enterDuelEngine({
          ...m.cfg,
          sq: targetSq,
          def: newDef,
          kale: Boolean(ownersRef.current[targetSq].kale) && !ignoresKale,
          kaleBonus: ownersRef.current[targetSq].kaleBonus,
        });
      } else {
        finishInterruptedAkin();
      }
      return;
    }

    if (m.kind === "golgeOyunlariPick" || m.kind === "bayanayPick" || m.kind === "mergenPick" || m.kind === "kiralikOffer" || m.kind === "milisOffer" || m.kind === "hirtikOffer" || m.kind === "buminHibe" || m.kind === "rolloOffer" || m.kind === "sonSahneOffer" || m.kind === "ocuFearTest" || m.kind === "gulyabaniOffer" || m.kind === "yikilanKibirPick") {
      addLog("⏱️ 12 sn karar süresi doldu — pas geçildi.");
      if ("duel" in m && m.duel) {
        setModal(m.duel);
        return;
      }
      if (m.kind === "buminHibe") {
        proceedAkinWithCancelCheck(m.cfg);
        return;
      }
      if (m.kind === "hirtikOffer") {
        proceedAkinWithCancelCheck(m.cfg);
        return;
      }
      finishInterruptedAkin();
      return;
    }

    if (m.kind === "wendigo") {
      addLog("⏱️ 12 sn Wendigo karar süresi doldu.");
      stepWendigo(m, "withdraw");
      return;
    }

    if (m.kind === "tahtKavgasiPay") {
      addLog("⏱️ 12 sn Taht Kavgası süresi doldu.");
      resolveTahtKavgasi(m.sq, m.owner, false);
      return;
    }

    if (m.kind === "ayazAtaPay") {
      updatePlayers((ps) => ps.map((pl, i) => (i === m.player ? { ...pl, frozenByAyaz: false } : pl)));
      addLog(`⏱️ 12 sn Ayaz Ata süresi doldu — ${ps[m.player].name} turunu kaybetti.`);
      setModal(null);
      advanceTurnFrom(m.player);
      return;
    }

    closeAndEnd("⏱️ 12 sn bekleme süresi doldu — hamle pas geçildi.");
  };

  let akinStageKey: string | null = null;
  let akinStageDuration = 0;
  if (!showHome && !lobbyOpen && (mpRole === "solo" || mpRole === "host") && winner === null && !dRolling && phase !== "rolling" && phase !== "moving" && modal) {
    if (modal.kind === "akinTarget" && !aiPlayers[modal.actor]) {
      akinStageKey = `akinTarget:${modal.actor}:${modal.mode}:${modal.cardId ?? ""}`;
      akinStageDuration = 10;
    } else if (modal.kind === "akinCancelReaction" && !aiPlayers[modal.cfg.def]) {
      akinStageKey = `akinCancel:${modal.cfg.atk}:${modal.cfg.def}:${modal.cfg.sq}`;
      akinStageDuration = 7;
    } else if (modal.kind === "spartacusReaction" && modal.holders.some((h) => !aiPlayers[h])) {
      akinStageKey = `spartacus:${modal.buyer}:${modal.sq}:${modal.holders.join(",")}`;
      akinStageDuration = 7;
    } else if (modal.kind === "cardReaction" && modal.eligibleRivals.some((h) => !aiPlayers[h])) {
      akinStageKey = `cardReact:${modal.caster}:${modal.cardId}:${modal.eligibleRivals.join(",")}`;
      akinStageDuration = 7;
    } else if (modal.kind === "akinLoseReaction" && !aiPlayers[modal.cfg.def]) {
      akinStageKey = `akinLose:${modal.cfg.def}:${modal.cfg.sq}`;
      akinStageDuration = 7;
    } else if (modal.kind === "mudahaleSide" && !aiPlayers[modal.actor]) {
      akinStageKey = `mudahale:${modal.actor}:${modal.cardId}`;
      akinStageDuration = 7;
    } else if (modal.kind === "gumusAkceRedirect" && !aiPlayers[modal.victim]) {
      akinStageKey = `gumus:${modal.victim}:${modal.caster}:${modal.cardId}`;
      akinStageDuration = 7;
    } else if (modal.kind === "duel") {
      if (modal.piriPendingRoll) {
        const pActor = modal.piriPendingRoll.actor === "atk" ? modal.cfg.atk : modal.cfg.def;
        if (!aiPlayers[pActor]) {
          akinStageKey = `duelPiri:${modal.rolls.length}:${modal.piriPendingRoll.val}`;
          akinStageDuration = 7;
        }
      } else if (modal.cerenPickFor) {
        const cActor = modal.cerenPickFor === "atk" ? modal.cfg.atk : modal.cfg.def;
        if (!aiPlayers[cActor]) {
          akinStageKey = `duelCeren:${modal.cerenPickFor}:${modal.rolls.length}`;
          akinStageDuration = 7;
        }
      } else if (modal.bamsiDice && !aiPlayers[modal.cfg.atk]) {
        akinStageKey = `duelBamsi:${modal.bamsiDice.join(",")}`;
        akinStageDuration = 7;
      } else if (modal.cerberusDice && !aiPlayers[modal.cfg.def]) {
        akinStageKey = `duelCerb:${modal.cerberusDice.join(",")}`;
        akinStageDuration = 7;
      } else if (modal.rolls.length < 4) {
        const curRoller = modal.rolls.length === 0 || modal.rolls.length === 2 ? modal.cfg.atk : modal.cfg.def;
        if (!aiPlayers[curRoller]) {
          akinStageKey = `duelRoll:${modal.cfg.atk}:${modal.cfg.def}:${modal.cfg.sq}:${modal.rolls.length}`;
          akinStageDuration = 3;
        }
      } else {
        const remLockSec = duelUnlockAt > Date.now() ? Math.ceil((duelUnlockAt - Date.now()) / 1000) : 0;
        akinStageKey = `duelDone:${modal.cfg.atk}:${modal.cfg.def}:${modal.cfg.sq}:${modal.rolls.join(",")}:${duelUnlockAt}`;
        akinStageDuration = Math.max(4, remLockSec > 0 ? remLockSec + 3 : 7);
      }
    } else if (
      modal.kind !== "catalog" &&
      modal.kind !== "graveyardView" &&
      players.some((p) => !aiPlayers[p.id] && activeSeats[p.id] !== false && isSeatAllowedInModal(modal, turn, p.id))
    ) {
      // Manipülatör, Tapu, Kurgan ve diğer karar modalları için 12 saniyelik anti-dondurma zamanlayıcısı
      akinStageKey = `modal12:${modal.kind}:${turn}:${grave.length}`;
      akinStageDuration = 12;
    }
  }

  useEffect(() => {
    if (!akinStageKey || akinStageDuration <= 0) {
      setAkinTimerSec(null);
      return;
    }
    let rem = akinStageDuration;
    setAkinTimerSec(rem);
    const iv = window.setInterval(() => {
      rem -= 1;
      if (rem <= 0) {
        window.clearInterval(iv);
        setAkinTimerSec(0);
        runAkinTimeoutActionRef.current();
      } else {
        setAkinTimerSec(rem);
      }
    }, 1000);
    return () => window.clearInterval(iv);
  }, [akinStageKey]);

  useEffect(() => {
    if (showHome || lobbyOpen) return;
    if (mpRole === "guest" || mpRole === "spectator") return;
    if (winner !== null) return;
    if (phase === "rolling" || phase === "moving" || dRolling) return;
    if (modal?.kind === "catalog" || modal?.kind === "graveyardView") return;
    if (cardHold && modal?.kind !== "cardReaction") return;

    const isHumanPacedMatch = isAmbientWatch || (mpRole === "solo" && Object.keys(quickMaskedSeats).length > 0);
    const paceHash =
      Math.abs(
        (turn * 977 +
          round * 131 +
          (phase === "end" ? 53 : 17) +
          (modal?.kind?.length ?? 0) * 37 +
          (modal?.kind === "duel" ? modal.rolls.length * 19 : 0)) %
          100,
      ) / 100;

    const aiDelayMs = isHumanPacedMatch
      ? modal?.kind === "duel"
        ? modal.rolls.length === 4
          ? Math.max(3000, duelUnlockAt > Date.now() ? duelUnlockAt - Date.now() + 300 : 0)
          : 1750 + Math.floor(paceHash * 1150)
        : modal?.kind === "conquer" ||
            modal?.kind === "tapu" ||
            modal?.kind === "taht" ||
            modal?.kind === "kale" ||
            modal?.kind === "goc" ||
            modal?.kind === "manip" ||
            modal?.kind === "kurgan" ||
            modal?.kind === "akinCancelReaction" ||
            modal?.kind === "akinLoseReaction" ||
            modal?.kind === "cardReaction" ||
            modal?.kind === "kervanReaction" ||
            modal?.kind === "akinTarget" ||
            modal?.kind === "luraRedirectPick"
          ? 2200 + Math.floor(paceHash * 2100)
          : !modal && phase === "end"
            ? 2200 + Math.floor(paceHash * 2000)
            : 2500 + Math.floor(paceHash * 2600)
      : modal?.kind === "duel"
        ? modal.rolls.length === 4
          ? Math.max(2800, duelUnlockAt > Date.now() ? duelUnlockAt - Date.now() + 200 : 0)
          : 1150
        : modal?.kind === "conquer" ||
            modal?.kind === "tapu" ||
            modal?.kind === "taht" ||
            modal?.kind === "kale" ||
            modal?.kind === "goc" ||
            modal?.kind === "manip" ||
            modal?.kind === "kurgan" ||
            modal?.kind === "akinCancelReaction" ||
            modal?.kind === "akinLoseReaction" ||
            modal?.kind === "cardReaction" ||
            modal?.kind === "kervanReaction" ||
            modal?.kind === "akinTarget" ||
            modal?.kind === "luraRedirectPick"
          ? 1650
          : !modal && phase === "end"
            ? 1650
            : 1250;

    const timer = window.setTimeout(() => {
      // 1. Tur Fazları (Modal açık değilken)
      if (!modal) {
        if (!aiPlayers[turn]) return;
        const prof = getAiProfile(players[turn] ?? turn);

        if (phase === "roll") {
          if (aiTurnCardsRef.current < prof.maxCardsPerTurn) {
            const cIdx = pickAiTurnCard(turn, "roll", players, owners, holy, canPlay, lastWonAkin?.turn ?? null);
            if (cIdx !== null) {
              aiTurnCardsRef.current += 1;
              playCard(cIdx, "roll");
              return;
            }
          }
          roll();
          return;
        }

        if (phase === "end") {
          const aiNormal = cityIds.filter((id) => !owners[id].destroyed && owners[id].owner === turn && !holy.includes(id));
          const aiEmptyHoly = holy.filter((id) => !owners[id].destroyed && owners[id].owner === null);
          if (aiNormal.length >= 3 && aiEmptyHoly.length > 0) {
            const give3 = [...aiNormal]
              .sort((a, b) => (owners[a].taht ? 2 : owners[a].kale ? 1 : 0) - (owners[b].taht ? 2 : owners[b].kale ? 1 : 0))
              .slice(0, 3);
            afterRef.current = "end";
            executeHolyTrade(turn, give3, aiEmptyHoly[0]);
            return;
          }
          if (aiTurnCardsRef.current < prof.maxCardsPerTurn) {
            const cIdx = pickAiTurnCard(turn, "end", players, owners, holy, canPlay, lastWonAkin?.turn ?? null);
            if (cIdx !== null) {
              aiTurnCardsRef.current += 1;
              playCard(cIdx, "end");
              return;
            }
          }
          if (shouldAiBuyCard(turn, players, canBuyCardNow)) {
            buyCard();
            return;
          }
          endTurn();
          return;
        }
        return;
      }

      // 2. Çoklu Oyuncu Tepki Pencereleri
      if (modal.kind === "cardReaction") {
        const aiRivals = modal.eligibleRivals.filter((rid) => aiPlayers[rid]);
        for (const rid of aiRivals) {
          const counter = pickAiCounterReaction(rid, modal.caster, modal.cardId, players, owners, holy);
          if (counter) {
            counterTopCardReaction(rid, counter);
            return;
          }
        }
        if (aiRivals.length > 0) {
          allowTopCardReaction(aiRivals[0]);
          return;
        }
        if (modal.eligibleRivals.some((rid) => !aiPlayers[rid])) return;
        allowTopCardReaction();
        return;
      }

      if (modal.kind === "kervanReaction") {
        const earnerIsAi = aiPlayers[modal.earner];
        if (earnerIsAi && players[modal.earner].hand.includes("tepki-ipek-yolu")) {
          resolveKervan(null, true);
          return;
        }
        for (const rid of modal.eligibleRivals) {
          if (!aiPlayers[rid]) continue;
          if (getAiProfile(players[rid] ?? rid).personality !== "defensive" || players[modal.earner].soldiers >= 1500) {
            resolveKervan(rid);
            return;
          }
        }
        if (!earnerIsAi || modal.eligibleRivals.some((rid) => !aiPlayers[rid])) return;
        resolveKervan(null);
        return;
      }

      if (modal.kind === "bayezidReaction") {
        for (const rid of modal.eligibleRivals) {
          if (!aiPlayers[rid]) continue;
          const prof = getAiProfile(players[rid] ?? rid);
          if (prof.personality === "aggressive" && players[rid].soldiers >= 400) {
            triggerBayezid(rid);
            return;
          }
        }
        if (modal.eligibleRivals.some((rid) => !aiPlayers[rid])) return;
        triggerBayezid(null);
        return;
      }

      if (modal.kind === "spartacusReaction") {
        for (const hid of modal.holders) {
          if (!aiPlayers[hid]) continue;
          const buyerLeader = pickLeadingRival(hid, players, owners, holy);
          if (holy.includes(modal.sq) || modal.buyer === buyerLeader || modal.verb === "akına hedef oldu") {
            const sIdx = playersRef.current[hid].hand.indexOf("yeni-spartacus");
            if (sIdx !== -1) {
              const cont = spartacusContRef.current;
              spartacusContRef.current = null;
              const isAkinVerb = modal.verb === "akına hedef oldu";
              playWithReaction(
                hid,
                sIdx,
                () => {
                  const sMsg = `${playersRef.current[hid].name} “Spartacus (İsyanı)” kartını oynadı — ${boardData[modal.sq].name} ${isAkinVerb ? "akını durduruldu" : "fethi engellendi"}!`;
                  addLog(`🔥 ${sMsg}`);
                  stageCard(hid, "yeni-spartacus", "reaction", 5000, sMsg);
                  if (isAkinVerb) {
                    const sqDef = ownersRef.current[modal.sq]?.owner ?? hid;
                    triggerBattleBanner(
                      { atk: modal.buyer, def: sqDef, sq: modal.sq, compensationInsteadOfCity: 0, winEmptyCity: false },
                      false,
                      "ENGELLENDİ",
                      sMsg,
                      { playerId: hid, cardId: "yeni-spartacus" },
                    );
                    finishInterruptedAkin();
                  } else {
                    closeAndEnd();
                  }
                },
                () => {
                  if (cont) cont();
                  else closeAndEnd();
                },
              );
              return;
            }
          }
        }
        if (modal.holders.some((hid) => !aiPlayers[hid])) return;
        const cont = spartacusContRef.current;
        spartacusContRef.current = null;
        if (cont) cont();
        return;
      }

      if (modal.kind === "kutsalIttifakOffer") {
        for (const hid of modal.holders) {
          if (!aiPlayers[hid]) continue;
          if (players[hid].soldiers >= 500) {
            const kIdx = playersRef.current[hid].hand.indexOf("kutsal-ittifak");
            if (kIdx !== -1) {
              const leaderCities = getOwnedCities(modal.leader, ownersRef.current);
              if (leaderCities.length > 0) {
                openModal({
                  kind: "akinTarget",
                  mode: "adjacent",
                  actor: hid,
                  cardIdx: kIdx,
                  cardId: "kutsal-ittifak",
                  allowedCities: leaderCities,
                });
                return;
              }
            }
          }
        }
        if (modal.holders.some((hid) => !aiPlayers[hid])) return;
        const cont = postDuelHookRef.current;
        postDuelHookRef.current = null;
        if (cont) cont();
        else finishInterruptedAkin();
        return;
      }

      // 3. Düello Motoru
      if (modal.kind === "duel") {
        const { cfg, rolls, intervenedBy } = modal;
        const { atk, def, sq } = cfg;
        const kale = cfg.kale;
        const step = rolls.length;
        const done = step === 4;
        const rawA = cfg.atkKurtAdam12 ? 12 : (rolls[0] ?? 0) + (rolls[2] ?? 0);
        const rawD = cfg.defForced12 ? 12 : (rolls[1] ?? 0) + (rolls[3] ?? 0);
        const aTot = rawA + cfg.atkBonus;
        const dTot = rawD + (kale ? cfg.kaleBonus : 0) + cfg.defBonus;
        const doubleHit = done && cfg.doubleDiceLoot > 0 && rolls[0] === rolls[2];
        let won = doubleHit || (cfg.tieWinsAtk ? aTot >= dTot : aTot > dTot);
        if (cfg.reverseWinner && !doubleHit) won = aTot < dTot;
        if (cfg.defIronWill && !doubleHit && won && aTot - dTot <= 2) won = false;

        if (modal.piriPendingRoll) {
          const pActor = modal.piriPendingRoll.actor === "atk" ? atk : def;
          if (!aiPlayers[pActor]) return;
          const v = modal.piriPendingRoll.val;
          const flipped = 7 - v;
          const useFlip = cfg.reverseWinner ? flipped < v : flipped > v;
          const finalV = useFlip ? flipped : v;
          const nextPiri =
            modal.piriPendingRoll.actor === "atk"
              ? { atkPiriReis: useFlip || modal.piriPendingRoll.step >= 2 ? false : modal.atkPiriReis }
              : { defPiriReis: useFlip || modal.piriPendingRoll.step >= 3 ? false : modal.defPiriReis };
          addLog(`🧭 Piri Reis: ${players[pActor].name} ${useFlip ? `${v} → ${flipped} seçti` : `${v} zarı korudu`}.`);
          if (rolls.length === 3) setDuelUnlockAt(Date.now() + 7000);
          setModal({ ...modal, rolls: [...rolls, finalV], piriPendingRoll: undefined, ...nextPiri });
          return;
        }

        if (modal.cerenPickFor) {
          const isAtkPick = modal.cerenPickFor === "atk";
          const cActor = isAtkPick ? atk : def;
          if (!aiPlayers[cActor]) return;
          const i1 = isAtkPick ? 0 : 1;
          const i2 = isAtkPick ? 2 : 3;
          const d1 = 7 - rolls[i1] - rolls[i1];
          const d2 = 7 - rolls[i2] - rolls[i2];
          const pickIdx = cfg.reverseWinner ? (d1 < d2 ? i1 : i2) : d1 >= d2 ? i1 : i2;
          const oldV = rolls[pickIdx];
          const nextRolls = [...rolls];
          nextRolls[pickIdx] = 7 - oldV;
          addLog(`🔄 Ceren Taktiği! ${players[cActor].name} zarını çevirdi: ${oldV} → ${7 - oldV}!`);
          setModal({
            ...modal,
            rolls: nextRolls,
            cerenPickFor: undefined,
            ...(isAtkPick ? { atkFlipped: true } : { defFlipped: true }),
          });
          return;
        }

        if (modal.bamsiDice && !done) {
          if (!aiPlayers[atk]) return;
          const picks = modal.bamsiPicked ?? [0, 1];
          const vA = modal.bamsiDice[picks[0]];
          const vB = modal.bamsiDice[picks[1]];
          addLog(`⚔️ Bamsı Beyrek (3 zar: ${modal.bamsiDice.join(", ")}) → seçilenler: ${vA} + ${vB}`);
          setModal({ ...modal, rolls: [vA, rolls[1], vB], bamsiDice: undefined, bamsiPicked: undefined });
          return;
        }

        if (modal.cerberusDice && !done) {
          if (!aiPlayers[def]) return;
          const picks = modal.cerberusPicked ?? [0, 1];
          const vA = modal.cerberusDice[picks[0]];
          const vB = modal.cerberusDice[picks[1]];
          const threeDiceLabel =
            (modal.defThreeDiceSource ?? (cfg.defCounterAkinOnWin ? "alparslan" : "cerberus")) === "alparslan"
              ? "🦁 Sultan Alparslan'ın Pususu"
              : "🐺 Cerberus";
          addLog(`${threeDiceLabel} (3 zar: ${modal.cerberusDice.join(", ")}) → seçilenler: ${vA} + ${vB}`);
          setDuelUnlockAt(Date.now() + 7000);
          setModal({ ...modal, rolls: [rolls[0], vA, rolls[2], vB], cerberusDice: undefined, cerberusPicked: undefined });
          return;
        }

        const isDuelPlayableAi = (c: CardDef, actor: number) => {
          if (!c || players[actor].lockedCards.includes(c.id)) return false;
          if (isMudahaleCard(c) || c.id === "yeni-neme") return false;
          if (actor === atk && cfg.forbidAtkCards) return false;
          if (actor === atk && cfg.forbidAtkAfterDice && done) return false;
          if (actor === def && cfg.forbidDefAfterDice && done) return false;
          if (c.id === "yeni-tugrul-bey") return done && ((actor === atk && !modal.atkRerolled) || (actor === def && !modal.defRerolled));
          if (c.id === "yeni-ceren-taktigi") {
            return (actor === atk && rolls.length >= 1 && !modal.atkFlipped) || (actor === def && rolls.length >= 2 && !modal.defFlipped);
          }
          if (c.id === "yeni-piri-reis") {
            return (actor === atk && rolls.length <= 2 && !modal.atkPiriReis) || (actor === def && rolls.length <= 3 && !modal.defPiriReis);
          }
          if (c.id === "yeni-bamsi-beyrek") return actor === atk && !done && !modal.bamsiDice && cfg.atkRollMinMaxMode !== "3dropLow";
          if (c.id === "yeni-kurt-adam") return actor === atk && done && rolls[0] === rolls[2] && !cfg.atkKurtAdam12;
          if (c.id === "etki-timur-fil") return actor === atk && done && !won;
          if (c.id === "yeni-sahmeran") return done && ((actor === atk && !won) || (actor === def && won));
          if (c.id === "yeni-yagma-ve-talan") return actor === atk && done && won;
          if (c.id === "yeni-meckey") return actor === atk && done && won;
          if (c.id === "savunma-kursad-yemini") return actor === def && !cfg.defForced12 && players[atk].soldiers >= players[def].soldiers + 500;
          if (c.id === "savunma-mohac-tuzagi") return actor === def && done && rolls[0] + rolls[2] >= 10;
          if (c.id === "yeni-lagimcilar" || c.id === "yeni-sahi-topu" || c.id === "yeni-sazakan") return !done && kale;
          if (c.id === "tepki-ters-pusat" || c.id === "kendi-esitlik") return !done;
          if (c.id === "ekn-gok-tengri-kudreti" || c.id === "yeni-ayihilar" || c.id === "yeni-ocu" || c.id === "yeni-surele" || c.id === "yeni-cengizhan") return !done && actor === atk;
          if (c.id === "yeni-celik-irade") return done && actor === def && won && aTot - dTot <= 2;
          if (c.id === "yeni-milis-kuvvetleri") return !done && actor === def && kale && players[def].soldiers >= 100;
          if (c.id === "yeni-hinkir-munkur") return !done && actor === def;
          if (c.id === "yeni-cerberus") return actor === def && !done && !modal.cerberusDice && cfg.defRollMinMaxMode !== "3pickHigh2";
          if (c.id === "yeni-alparslan-pususu") return actor === def && !done && !modal.cerberusDice && !cfg.defCounterAkinOnWin;
          if (c.id === "yeni-albis" || c.id === "yeni-minotaur" || c.id === "yeni-demirkiynak") return !done && actor === def;
          if (c.id === "yeni-gulyabani") return rolls.length === 0 && actor === def;
          if (c.id === "yeni-yuvha") {
          return (
            !done &&
            actor === def &&
            (cfg.atkBonus > 0 ||
              !kale ||
              Boolean(cfg.cardId) ||
              cfg.atkRollMinMaxMode !== undefined ||
              cfg.winStealSoldiers > 0 ||
              cfg.winBankBonus > 0)
          );
        }
          if (c.olay === "zar_oncesi") return !done;
          if (c.olay === "zar_sonrasi") return done;
          if (c.set === "Zar A") return true;
          return isZarModCard(c);
        };

        const atkDuelCards = players[atk].hand
          .map((cid, idx) => ({ cid, idx, card: cardById(cid)! }))
          .filter((x) => x.card && isDuelPlayableAi(x.card, atk));
        const defAllowed = !cfg.forbidDefDiceCards && !cfg.forbidDefClosed && (cfg.defCardLimit === null || cfg.defCardsUsed < cfg.defCardLimit);
        const defDuelCards = defAllowed
          ? players[def].hand
              .map((cid, idx) => ({ cid, idx, card: cardById(cid)! }))
              .filter((x) => x.card && isDuelPlayableAi(x.card, def))
          : [];
        const bystanders = players
          .filter((p) => p.id !== atk && p.id !== def && !intervenedBy.includes(p.id) && p.noCardPlayTurns === 0)
          .flatMap((p) =>
            p.hand
              .map((cid, idx) => ({ pid: p.id, cid, idx, card: cardById(cid)! }))
              .filter((x) => {
                if (!x.card || p.lockedCards.includes(x.card.id)) return false;
                if (x.card.id === "yeni-neme") return true;
                if (!isMudahaleCard(x.card)) return false;
                if (x.card.olay === "zar_oncesi" && done) return false;
                if (x.card.olay === "zar_sonrasi" && !done) return false;
                if (cfg.forbidDefSupport && getEffect(x.card, "zar_rakip")?.hedef_saldiran) return false;
                return true;
              }),
          );

        if (!done) {
          const curRoller = step === 0 || step === 2 ? atk : def;
          if (!aiPlayers[curRoller]) return;
          const cards = curRoller === atk ? atkDuelCards : defDuelCards;
          if (aiDuelCardsRef.current < 3) {
            const pickIdx = pickAiDuelCardIndex(curRoller, cards, cfg, rolls, aTot, dTot, won, players);
            if (pickIdx !== null) {
              aiDuelCardsRef.current += 1;
              playDuelSpecialCard(curRoller, pickIdx);
              return;
            }
          }
          duelRoll();
          return;
        }

        // done === true
        if (aiPlayers[atk] && aiDuelCardsRef.current < 4) {
          const pIdx = pickAiDuelCardIndex(atk, atkDuelCards, cfg, rolls, aTot, dTot, won, players);
          if (pIdx !== null) {
            aiDuelCardsRef.current += 1;
            playDuelSpecialCard(atk, pIdx);
            return;
          }
        }
        if (aiPlayers[def] && aiDuelCardsRef.current < 4) {
          const pIdx = pickAiDuelCardIndex(def, defDuelCards, cfg, rolls, aTot, dTot, won, players);
          if (pIdx !== null) {
            aiDuelCardsRef.current += 1;
            playDuelSpecialCard(def, pIdx);
            return;
          }
        }
        for (const b of bystanders) {
          if (!aiPlayers[b.pid]) continue;
          const prof = getAiProfile(players[b.pid] ?? b.pid);
          if (prof.personality === "schemer" || holy.includes(sq) || prof.personality === "aggressive") {
            startMudahaleCard(b.pid, b.idx);
            return;
          }
        }

        // Eğer insan oyuncu savaşta veya elinde müdahale kartı varsa "Devam"a otomatik basma!
        const humanInDuel = !aiPlayers[atk] || !aiPlayers[def] || bystanders.some((b) => !aiPlayers[b.pid]);
        if (humanInDuel) return;
        if (Date.now() < duelUnlockAt) return;

        aiDuelCardsRef.current = 0;
        if (cfg.atillaOptOut && !won) {
          finishDuel(modal, true);
        } else {
          finishDuel(modal);
        }
        return;
      }

      // 4. Tekil Karar Modalları (sahibini bul ve YZ ise çöz)
      switch (modal.kind) {
        case "ayazAtaPay": {
          if (!aiPlayers[modal.player]) return;
          if (players[modal.player].soldiers >= 250) {
            addToBank(150);
            updatePlayers((ps) =>
              ps.map((pl, i) => (i === modal.player ? { ...pl, soldiers: pl.soldiers - 150, frozenByAyaz: false } : pl)),
            );
            addLog(`🧊 ${players[modal.player].name} 150 Asker ödeyip buzları kırdı!`);
            setModal(null);
            setPhase("roll");
          } else {
            updatePlayers((ps) => ps.map((pl, i) => (i === modal.player ? { ...pl, frozenByAyaz: false } : pl)));
            addLog(`🧊 ${players[modal.player].name} buzları kırmadı ve turunu kaybetti.`);
            setModal(null);
            advanceTurnFrom(modal.player);
          }
          break;
        }
        case "handLimit": {
          if (!aiPlayers[modal.player]) return;
          const dropIdx = pickAiDiscardIndex(modal.player, players[modal.player].hand, players[modal.player]);
          const droppedCid = players[modal.player].hand[dropIdx];
          removeCardFromHand(modal.player, dropIdx);
          if (droppedCid) {
            sendToGrave(droppedCid);
            addLog(`🗑️ ${players[modal.player].name} el limiti için “${cardById(droppedCid)?.name}” kartını mezarlığa attı.`);
          }
          if (playersRef.current[modal.player].hand.length <= MAX_HAND) {
            setModal(null);
            setPhase(modal.returnPhase);
          }
          break;
        }
        case "discardPick": {
          if (!aiPlayers[modal.targetPlayer]) return;
          const dropIdx = pickAiDiscardIndex(modal.targetPlayer, players[modal.targetPlayer].hand, players[modal.targetPlayer]);
          const cid = players[modal.targetPlayer].hand[dropIdx];
          if (cid) {
            removeCardFromHand(modal.targetPlayer, dropIdx);
            sendToGrave(cid);
            addLog(`${players[modal.targetPlayer].name} “${cardById(cid)?.name}” kartını Kurgan'a attı.`);
          }
          const cont = discardContRef.current;
          discardContRef.current = null;
          setModal(null);
          if (cont) cont();
          break;
        }
        case "bolVeYonetSplit": {
          if (!aiPlayers[modal.caster]) return;
          const rivals = players.filter((p) => p.id !== modal.caster && activeSeats[p.id] !== false).sort((a, b) => a.soldiers - b.soldiers);
          const rec = rivals[0];
          if (rec) {
            updatePlayers((ps) => ps.map((pl, i) => (i === rec.id ? { ...pl, soldiers: pl.soldiers + modal.half } : pl)));
            addLog(`⚖️ Böl ve Yönet: ${rec.name} diğer yarıyı (+${modal.half} Asker) aldı!`);
          }
          const c = bolVeYonetContRef.current;
          bolVeYonetContRef.current = null;
          if (c) c();
          break;
        }
        case "piriReisChoice": {
          if (!aiPlayers[turn]) return;
          const sum = 7 - modal.a + (7 - modal.b) > modal.a + modal.b ? 7 - modal.a + (7 - modal.b) : modal.a + modal.b;
          const total = sum + modal.bonus;
          setLastRollSum(sum);
          setModal(null);
          addLog(`🧭 Piri Reis: ${players[turn].name} toplam ${total} kare ilerliyor!`);
          stepMove(turn, total);
          break;
        }
        case "conquer": {
          if (!aiPlayers[turn]) return;
          const cost = active.discountThisTurn > 0 ? Math.floor((CONQUER_COST * (100 - active.discountThisTurn)) / 100) : CONQUER_COST;
          if (shouldAiAcquireCity(turn, modal.sq, cost, players, holy)) {
            acquire(modal.sq, "fethetti");
          } else {
            closeAndEnd(`${active.name} ${boardData[modal.sq].name} şehrini pas geçti.`);
          }
          break;
        }
        case "tapu": {
          if (!aiPlayers[turn]) return;
          const empty = getUnownedCities(owners);
          const pick = pickBestEmptyCity(turn, empty, players, holy);
          if (pick !== null && shouldAiAcquireCity(turn, pick, CONQUER_COST, players, holy)) {
            acquire(pick, "satın aldı");
          } else {
            closeAndEnd(`${active.name} Tapu'yu pas geçti.`);
          }
          break;
        }
        case "kitlik": {
          if (!aiPlayers[turn]) return;
          const owned = cityIds.filter((id) => owners[id].owner !== null);
          const rivalOwned = owned.filter((id) => owners[id].owner !== turn);
          const pick = rivalOwned.length > 0 ? pickBestAttackTarget(turn, rivalOwned, owners, players, holy) : owned[0];
          if (pick !== undefined) famine(pick);
          else closeAndEnd();
          break;
        }
        case "taht":
        case "kale": {
          if (!aiPlayers[turn]) return;
          const pick = pickBestOwnCityToFortify(turn, modal.kind, owners, holy, players);
          if (pick !== null) build(pick, modal.kind);
          else closeAndEnd(`${active.name} ${modal.kind === "taht" ? "Taht" : "Kale"} kurmayı pas geçti.`);
          break;
        }
        case "goc": {
          if (!aiPlayers[turn]) return;
          const empty = getUnownedCities(owners).filter((id) => id !== active.position);
          const emptyPick = pickBestEmptyCity(turn, empty, players, holy);
          if (emptyPick !== null && shouldAiAcquireCity(turn, emptyPick, CONQUER_COST, players, holy)) {
            teleport(emptyPick);
          } else {
            const ownPick = pickBestOwnCityToFortify(turn, "taht", owners, holy, players);
            const fallback = boardData.find((s) => s.type === "tapu" && s.id !== active.position)?.id ?? (active.position + 1) % BOARD_SIZE;
            teleport(ownPick !== null && Math.random() < 0.4 ? fallback : (boardData.find((s) => s.type === "taht" && s.id !== active.position)?.id ?? fallback));
          }
          break;
        }
        case "manip": {
          if (!aiPlayers[turn]) return;
          const rivals = players.filter((p) => p.id !== turn && activeSeats[p.id] !== false);
          const atkPick = rivals.find((p) => getRivalCities(p.id, owners).length > 0);
          if (atkPick) {
            const targets = getRivalCities(atkPick.id, owners);
            const tSq = pickBestAttackTarget(atkPick.id, targets, owners, players, holy);
            startAkinFromTarget(atkPick.id, tSq, "board");
          } else {
            closeAndEnd(`${active.name} Manipülatör'ü pas geçti.`);
          }
          break;
        }
        case "kurgan": {
          if (!aiPlayers[turn]) return;
          if (grave.length > 0 && players[turn].hand.length < MAX_HAND) {
            takeFromGrave(grave.length - 1);
          } else {
            closeAndEnd(`${active.name} Kurgan'dan kart almadı.`);
          }
          break;
        }
        case "akinTarget": {
          if (!aiPlayers[modal.actor]) return;
          let targets: number[] = [];
          if (modal.allowedCities) targets = modal.allowedCities.filter((id) => !isProtectedFromAkin(owners[id]));
          else if (modal.mode === "nearest") targets = findNearestRivalCities(players[modal.actor].position, modal.actor, owners);
          else if (modal.mode === "farthest") targets = findFarthestRivalCities(players[modal.actor].position, modal.actor, owners);
          else if (modal.mode === "lowestSoldiers") targets = findLowestSoldierRivalCities(modal.actor, players, owners);
          else if (modal.mode === "highestSoldiers") targets = findHighestSoldierRivalCities(modal.actor, players, owners);
          else if (modal.mode === "strongCity") targets = findStrongRivalCities(modal.actor, owners);
          else if (modal.mode === "noTaht") targets = getAttackableRivalCities(modal.actor, owners).filter((id) => !owners[id].taht);
          else if (modal.mode === "highestRent") targets = findHighestRentRivalCities(modal.actor, owners);
          else if (modal.mode === "recentCaptured") targets = getAttackableRivalCities(modal.actor, owners).filter((id) => owners[id].lastCapturedRound !== null);
          else if (modal.mode === "nonHoly") targets = getAttackableRivalCities(modal.actor, owners).filter((id) => !holy.includes(id));
          else if (modal.mode === "subedey2") targets = getAttackableRivalCities(modal.actor, owners).filter((id) => id !== modal.excludeCity);
          else targets = getAttackableRivalCities(modal.actor, owners);

          if (modal.mode === "board" && !shouldAiAttackBoardSquare(modal.actor, owners, players, holy)) {
            closeAndEnd(`${players[modal.actor].name} Akın'ı pas geçti.`);
            break;
          }
          if (targets.length === 0) {
            if (modal.mode === "adjacent" || modal.mode === "kanSarhoslugu" || modal.mode === "bayezid") finishInterruptedAkin();
            else closeAndEnd();
            break;
          }
          const pick = pickBestAttackTarget(modal.actor, targets, owners, players, holy);
          startAkinFromTarget(modal.actor, pick, modal.mode, modal.cardIdx, modal.cardId, modal.subedeyFirstLost);
          break;
        }
        case "akinCancelReaction": {
          if (!aiPlayers[modal.cfg.def]) return;
          const { cfg } = modal;
          const activeList = players.filter((p) => activeSeats[p.id] !== false);
          const maxS = Math.max(...activeList.map((p) => p.soldiers));
          const maxC = Math.max(...activeList.map((p) => getOwnedCities(p.id, owners).length));
          const atkIsTop = players[cfg.atk].soldiers === maxS || getOwnedCities(cfg.atk, owners).length === maxC;
          const elbisReady = (akinVsCountRef.current[`${cfg.atk}-${cfg.def}`] ?? 0) >= 3;
          const cancelCards = players[cfg.def].hand.filter((cid) => {
            const c = cardById(cid);
            if (!c || cfg.forbidDefClosed) return false;
            if (cfg.forbidPeaceful && (c.id === "etki-ricat" || c.id === "kendi-ahit")) return false;
            if (c.id === "tepki-seyit-onbasi") return atkIsTop;
            if (c.id === "yeni-elbis-han") return elbisReady;
            if (c.id === "yeni-emegenler") return owners[cfg.sq].taht || owners[cfg.sq].kaleBonus >= 3;
            return (
              isAkinCancelCard(c) ||
              c.id === "savunma-plevne-ruhu" ||
              c.id === "savunma-kurt-kapani" ||
              c.id === "yeni-turan-taktigi" ||
              c.id === "yeni-cerberus" ||
              c.id === "yeni-sazakan" ||
              c.id === "yeni-haltija"
            );
          });
          const uniqueIds = Array.from(new Set(cancelCards));
          const chosen = pickAiCancelDefenseCard(cfg, uniqueIds, owners, holy, players);
          if (chosen) applyAkinCancel(cfg, chosen);
          else enterDuelEngine(cfg);
          break;
        }
        case "akinLoseReaction": {
          if (!aiPlayers[modal.cfg.def]) return;
          const chosen = pickAiLoseReactionCard(modal.cfg, modal.eligible, players, owners, holy);
          if (chosen) {
            resolveAkinLoseReaction(modal.cfg, chosen);
          } else {
            const c = akinLoseContRef.current;
            akinLoseContRef.current = null;
            if (c) c(false);
          }
          break;
        }
        case "oradaDurPick": {
          if (!aiPlayers[modal.cfg.def]) return;
          const { cfg } = modal;
          let msg = "";
          if (players[cfg.def].soldiers >= 700 && holy.includes(cfg.sq)) {
            addToBank(500);
            updatePlayers((ps) => ps.map((p, i) => (i === cfg.def ? { ...p, soldiers: p.soldiers - 500 } : p)));
            msg = `${players[cfg.def].name} “Orada Dur!” oynayıp 500 ödedi — ${boardData[cfg.sq].name} korundu!`;
            addLog(`🛡️ ${msg}`);
          } else {
            addToBank(-250);
            updatePlayers((ps) => ps.map((p, i) => (i === cfg.def ? { ...p, soldiers: p.soldiers + 250 } : p)));
            updateOwners((own) => ({ ...own, [cfg.sq]: { ...own[cfg.sq], owner: null, taht: false, kale: false } }));
            msg = `${players[cfg.def].name} “Orada Dur!” oynayıp ${boardData[cfg.sq].name} şehrini bankaya sattı — akın başarısız!`;
            addLog(`🏛️ ${msg}`);
          }
          stageCard(cfg.def, "savunma-orada-dur", "reaction", 5000, msg);
          triggerBattleBanner(cfg, false, "SAVUNULDU", msg, { playerId: cfg.def, cardId: "savunma-orada-dur" });
          finishInterruptedAkin();
          break;
        }
        case "golgeOyunlariPick": {
          if (!aiPlayers[modal.cfg.def]) return;
          const others = getOwnedCities(modal.cfg.def, owners).filter((id) => id !== modal.cfg.sq);
          const pick = others.find((id) => !holy.includes(id)) ?? others[0] ?? modal.cfg.sq;
          const next = updateOwners((own) => ({ ...own, [pick]: { ...own[pick], owner: modal.cfg.atk, taht: false, kale: false } }));
          addLog(`🌑 Gölge Oyunları: ${boardData[pick].name} şehri ${players[modal.cfg.atk].name}'e verildi!`);
          const w = checkWin(next, holyRef.current);
          if (w !== null) declareWinner(w);
          else finishInterruptedAkin();
          break;
        }
        case "yikilanKibirPick": {
          if (!aiPlayers[modal.def]) return;
          const yIdx = players[modal.def].hand.indexOf("yikilan-kibir");
          if (players[modal.atk].hand.length > 0) {
            if (yIdx !== -1) {
              removeCardFromHand(modal.def, yIdx);
              sendToGrave("yikilan-kibir");
            }
            const stolen = removeCardFromHand(modal.atk, 0);
            if (stolen) returnCardToHand(modal.def, stolen);
            addLog(`💔 Yıkılan Kibir! ${players[modal.def].name}, ${players[modal.atk].name}'ten kapalı 1 kart aldı!`);
          }
          resolveAkinOutcome(modal.cfg, false, "Savunma Zaferi");
          break;
        }
        case "bayanayPick": {
          if (!aiPlayers[modal.atk]) return;
          const hIdx = modal.revealedIndices[0];
          if (hIdx !== undefined) {
            const c = cardById(players[modal.def].hand[hIdx] ?? "");
            const dropped = removeCardFromHand(modal.def, hIdx);
            if (dropped) {
              sendToGrave(dropped);
              addLog(`🏹 Bayanay: ${playersRef.current[modal.def].name}'in “${c?.name ?? dropped}” kartı çöpe atıldı!`);
            }
          }
          finishInterruptedAkin();
          break;
        }
        case "luraRedirectPick": {
          if (!aiPlayers[modal.cfg.def]) return;
          const newSq = modal.altCities.find((id) => !holy.includes(id) && !owners[id].taht) ?? modal.altCities[0];
          const srcCard = modal.cfg.cardId ? cardById(modal.cfg.cardId) : undefined;
          const ignoresKale =
            Boolean(playersRef.current[modal.cfg.atk].sahiTopuBuff) ||
            (srcCard ? hasEffect(srcCard, "kale_iptal") : false);
          addLog(`🎭 ${modal.cardName}! Akın ${boardData[newSq].name} şehrine yönlendirildi!`);
          enterDuelEngine({
            ...modal.cfg,
            sq: newSq,
            def: ownersRef.current[newSq].owner as number,
            kale: Boolean(ownersRef.current[newSq].kale) && !ignoresKale,
            kaleBonus: ownersRef.current[newSq].kaleBonus,
          });
          break;
        }
        case "mudahaleSide": {
          if (!aiPlayers[modal.actor]) return;
          const choice = pickAiMudahaleChoice(
            modal.actor,
            modal.cardId,
            modal.duel.cfg.atk,
            modal.duel.cfg.def,
            modal.duel.cfg.forbidDefSupport,
            players,
            owners,
            holy,
          );
          applyMudahaleEffect(modal.actor, modal.cardIdx, modal.duel, choice.side, choice.delta);
          break;
        }
        case "sahteFermanReaction": {
          if (!aiPlayers[modal.payer]) return;
          const cheapest = findCheapestOwnedCities(modal.payer, owners);
          const pick = cheapest.find((id) => !holy.includes(id));
          if (pick !== undefined && modal.amount >= 400) {
            applySahteFermanCity(modal.payer, modal.creditor, pick);
          } else {
            declineSahteFerman();
          }
          break;
        }
        case "ocuFearTest": {
          if (!aiPlayers[modal.duel.cfg.def]) return;
          const defId = modal.duel.cfg.def;
          if (players[defId].hand.length > 0) {
            const dropIdx = pickAiDiscardIndex(defId, players[defId].hand, players[defId]);
            const dropped = removeCardFromHand(defId, dropIdx);
            if (dropped) {
              sendToGrave(dropped);
              addLog(`👁️ Öcü! ${players[defId].name} “${cardById(dropped)?.name}” kartını atarak −2 cezasından kurtuldu.`);
            }
            setModal(modal.duel);
          } else {
            addLog(`👁️ Öcü! ${players[defId].name} zarına −2 uygulandı!`);
            setModal({ ...modal.duel, cfg: { ...modal.duel.cfg, defBonus: modal.duel.cfg.defBonus - 2 } });
          }
          break;
        }
        case "gulyabaniOffer": {
          if (!aiPlayers[modal.duel.cfg.atk]) return;
          const atkId = modal.duel.cfg.atk;
          if (players[atkId].soldiers >= 350 && (holy.includes(modal.duel.cfg.sq) || players[atkId].soldiers >= 700)) {
            addToBank(200);
            updatePlayers((ps) => ps.map((p, i) => (i === atkId ? { ...p, soldiers: p.soldiers - 200 } : p)));
            addLog(`👻 Gulyabani: ${players[atkId].name} 200 Asker ödeyip savaşa devam etti.`);
            setModal({ ...modal.duel, cfg: { ...modal.duel.cfg, defCardsUsed: modal.duel.cfg.defCardsUsed + 1 } });
          } else {
            addLog(`👻 Gulyabani! ${players[atkId].name} ödemedi; saldırı iptal oldu!`);
            finishInterruptedAkin();
          }
          break;
        }
        case "sonSahneOffer": {
          if (!aiPlayers[modal.actor]) return;
          const idx = players[modal.actor].hand.indexOf("son-sahne");
          if (idx !== -1 && players[modal.actor].soldiers >= 500) {
            const finish = sonSahneContRef.current;
            sonSahneContRef.current = null;
            postDuelHookRef.current = finish;
            openModal({ kind: "akinTarget", mode: "bayezid", actor: modal.actor, cardIdx: idx, cardId: "son-sahne" });
          } else {
            const finish = sonSahneContRef.current;
            sonSahneContRef.current = null;
            if (finish) finish();
            else setModal(null);
          }
          break;
        }
        case "rolloOffer": {
          if (!aiPlayers[modal.visitor]) return;
          const { visitor, owner, sq, cardIdx } = modal;
          if (shouldAiAcquireCity(visitor, sq, CONQUER_COST, players, holy)) {
            playWithReaction(visitor, cardIdx, () => {
              updatePlayers((ps) =>
                ps.map((p, i) =>
                  i === visitor ? { ...p, soldiers: p.soldiers - CONQUER_COST } : i === owner ? { ...p, soldiers: p.soldiers + CONQUER_COST } : p,
                ),
              );
              const nextOwn = updateOwners((own) => ({
                ...own,
                [sq]: { ...own[sq], owner: visitor, lastCapturedRound: roundRef.current, prevOwner: owner },
              }));
              addLog(`⚓ Normandiyalı Rollo: ${players[visitor].name}, ${boardData[sq].name} şehrini ${CONQUER_COST} Askerle zorla aldı!`);
              const w = checkWin(nextOwn, holyRef.current);
              if (w !== null) declareWinner(w);
              else closeAndEnd();
            }, () => closeAndEnd());
          } else {
            closeAndEnd();
          }
          break;
        }
        case "hirtikOffer": {
          if (!aiPlayers[modal.cfg.def]) return;
          const { cfg } = modal;
          if (players[cfg.def].soldiers >= 600 && holy.includes(cfg.sq)) {
            updatePlayers((ps) =>
              ps.map((p, i) =>
                i === cfg.def ? { ...p, soldiers: p.soldiers - 400 } : i === cfg.atk ? { ...p, soldiers: p.soldiers + 400 } : p,
              ),
            );
            addLog(`Hırtık: ${players[cfg.def].name} 400 Asker ödeyerek akından kurtuldu.`);
            finishInterruptedAkin();
          } else {
            const pay = Math.min(100, playersRef.current[cfg.def].soldiers);
            updatePlayers((ps) =>
              ps.map((p, i) =>
                i === cfg.def ? { ...p, soldiers: p.soldiers - pay } : i === cfg.atk ? { ...p, soldiers: p.soldiers + pay } : p,
              ),
            );
            addLog(`Hırtık reddedildi (-${pay} Asker), düello başlıyor!`);
            proceedAkinWithCancelCheck(cfg);
          }
          break;
        }
        case "buminHibe": {
          const donorId = modal.asked[modal.currentIdx];
          if (!aiPlayers[donorId]) return;
          if (modal.currentIdx + 1 < modal.asked.length) setModal({ ...modal, currentIdx: modal.currentIdx + 1 });
          else proceedAkinWithCancelCheck(modal.cfg);
          break;
        }
        case "wendigo": {
          const actorId = modal.currentActor === "atk" ? modal.cfg.atk : modal.cfg.def;
          if (!aiPlayers[actorId]) return;
          const canBurn = players[actorId].soldiers >= modal.step && players[actorId].soldiers >= 250;
          stepWendigo(modal, canBurn ? "burn" : "withdraw");
          break;
        }
        case "tahtKavgasiPay": {
          if (!aiPlayers[modal.owner]) return;
          resolveTahtKavgasi(modal.sq, modal.owner, players[modal.owner].soldiers >= 500 && holy.includes(modal.sq));
          break;
        }
        case "kanKardesligiAsk": {
          if (!aiPlayers[modal.target]) return;
          if (players[modal.caster].soldiers > players[modal.target].soldiers) {
            const each = Math.floor((players[modal.caster].soldiers + players[modal.target].soldiers) / 2);
            updatePlayers((ps) => ps.map((p, i) => (i === modal.caster || i === modal.target ? { ...p, soldiers: each } : p)));
            closeAndEnd(`🤝 Kan Kardeşliği kabul edildi: Her ikisi ${each} Asker oldu!`);
          } else {
            const pay = Math.min(400, playersRef.current[modal.target].soldiers);
            addToBank(pay);
            updatePlayers((ps) => ps.map((p, i) => (i === modal.target ? { ...p, soldiers: p.soldiers - pay } : p)));
            closeAndEnd(`Kan Kardeşliği reddedildi: ${players[modal.target].name} bankaya ${pay} Asker ödedi.`);
          }
          break;
        }
        case "gumusAkceRedirect": {
          if (!aiPlayers[modal.victim]) return;
          if (modal.kindMode === "akin" && modal.duelCfg) {
            const altList = modal.altCities ?? [];
            const targetSq = altList[0];
            if (targetSq !== undefined && players[modal.victim].soldiers >= 250) {
              const newDef = ownersRef.current[targetSq].owner;
              if (newDef !== null && newDef !== modal.duelCfg.atk) {
                const gIdx = players[modal.victim].hand.indexOf("ekn-gumus-akce");
                if (gIdx !== -1) {
                  removeCardFromHand(modal.victim, gIdx);
                  sendToGrave("ekn-gumus-akce");
                  stageCard(modal.victim, "ekn-gumus-akce", "reaction", 3000);
                }
                addToBank(150);
                updatePlayers((ps) => ps.map((pl, i) => (i === modal.victim ? { ...pl, soldiers: pl.soldiers - 150 } : pl)));
                const sourceCard = modal.duelCfg.cardId ? cardById(modal.duelCfg.cardId) : undefined;
                const ignoresKale =
                  Boolean(playersRef.current[modal.duelCfg.atk].sahiTopuBuff) ||
                  (sourceCard ? hasEffect(sourceCard, "kale_iptal") : false);
                const nextCfg: DuelConfig = {
                  ...modal.duelCfg,
                  sq: targetSq,
                  def: newDef,
                  kale: Boolean(ownersRef.current[targetSq].kale) && !ignoresKale,
                  kaleBonus: ownersRef.current[targetSq].kaleBonus,
                  gumusChecked: true,
                };
                addLog(
                  `🪙 Gümüş Akçe! ${players[modal.victim].name} 150 ödeyip akını ${players[newDef].name} (${boardData[targetSq].name}) şehrine yönlendirdi!`,
                );
                proceedAkinWithCancelCheck(nextCfg);
                break;
              }
            }
            proceedAkinWithCancelCheck({ ...modal.duelCfg, gumusChecked: true });
            break;
          }
          const others = players.filter((p) => p.id !== modal.victim && p.id !== modal.caster && activeSeats[p.id] !== false);
          const target = others[0];
          if (target && players[modal.victim].soldiers >= 250) {
            const gIdx = players[modal.victim].hand.indexOf("ekn-gumus-akce");
            if (gIdx !== -1) {
              removeCardFromHand(modal.victim, gIdx);
              sendToGrave("ekn-gumus-akce");
              stageCard(modal.victim, "ekn-gumus-akce", "reaction", 3000);
            }
            addToBank(150);
            updatePlayers((ps) => ps.map((pl, i) => (i === modal.victim ? { ...pl, soldiers: pl.soldiers - 150 } : pl)));
            addLog(`🪙 Gümüş Akçe! ${players[modal.victim].name} 150 ödeyip kartı ${target.name}'e yönlendirdi!`);
            confirmPlayerPickAction(target.id, modal.cardId, modal.cardIdx, true);
          } else {
            confirmPlayerPickAction(modal.victim, modal.cardId, modal.cardIdx, true);
          }
          break;
        }
        case "napolyon": {
          if (!aiPlayers[turn]) return;
          const empty = getUnownedCities(owners);
          const pickE = pickBestEmptyCity(turn, empty, players, holy);
          if (pickE !== null && players[turn].soldiers >= 300) confirmNapolyon(pickE, modal.idx);
          else {
            const rivalC = getRivalCities(turn, owners);
            if (rivalC.length > 0 && players[turn].soldiers >= 600) {
              confirmNapolyon(pickBestAttackTarget(turn, rivalC, owners, players, holy), modal.idx);
            } else closeAndEnd();
          }
          break;
        }
        case "imparatorluk": {
          if (!aiPlayers[turn]) return;
          const pick = pickBestEmptyCity(turn, getUnownedCities(owners), players, holy);
          if (pick !== null) playWithReaction(turn, modal.idx, () => acquire(pick, "Ferman ile satın aldı", 800));
          else closeAndEnd();
          break;
        }
        case "kavimGocu": {
          if (!aiPlayers[turn]) return;
          const pick = pickBestEmptyCity(turn, getUnownedCities(owners), players, holy);
          if (pick !== null) {
            playWithReaction(turn, modal.idx, () => {
              updatePlayers((ps) => ps.map((p, i) => (i === turn ? { ...p, position: pick } : p)));
              afterRef.current = "end";
              acquire(pick, "Kavim Göçü ile aldı", CONQUER_COST);
            });
          } else closeAndEnd();
          break;
        }
        case "iskan": {
          if (!aiPlayers[turn]) return;
          if (modal.chosenPlayer === null) {
            setModal({ ...modal, chosenPlayer: modal.tiedPlayers[0] });
          } else {
            const pick = pickBestEmptyCity(turn, getUnownedCities(owners), players, holy);
            if (pick !== null) confirmIskan(pick, modal.chosenPlayer, modal.idx);
            else closeAndEnd();
          }
          break;
        }
        case "veba": {
          if (!aiPlayers[turn]) return;
          const targets = getRivalCities(turn, owners);
          const allTargets = targets.length > 0 ? targets : cityIds.filter((id) => !owners[id].destroyed && owners[id].owner !== null);
          if (allTargets.length > 0) confirmVeba(pickBestAttackTarget(turn, allTargets, owners, players, holy), modal.idx);
          else closeAndEnd();
          break;
        }
        case "deprem": {
          if (!aiPlayers[turn]) return;
          const targets = getRivalCities(turn, owners);
          const allTargets = targets.length > 0 ? targets : cityIds.filter((id) => !owners[id].destroyed);
          if (allTargets.length > 0) confirmDeprem(pickBestAttackTarget(turn, allTargets, owners, players, holy), modal.idx);
          else closeAndEnd();
          break;
        }
        case "yeniceri": {
          if (!aiPlayers[turn]) return;
          const targets = getRivalCities(turn, owners);
          if (targets.length > 0) confirmYeniceri(pickBestAttackTarget(turn, targets, owners, players, holy), modal.idx);
          else closeAndEnd();
          break;
        }
        case "kuyu": {
          if (!aiPlayers[turn]) return;
          const targets = getRivalCities(turn, owners);
          if (targets.length > 0) confirmKuyu(pickBestAttackTarget(turn, targets, owners, players, holy), modal.idx);
          else closeAndEnd();
          break;
        }
        case "viyana": {
          if (!aiPlayers[turn]) return;
          const own = getOwnedCities(turn, owners).sort((a, b) => (holy.includes(b) ? 1 : 0) - (holy.includes(a) ? 1 : 0)).slice(0, 2);
          if (own.length > 0) confirmViyana(own, modal.idx);
          else closeAndEnd();
          break;
        }
        case "tahtKavgasiTarget": {
          if (!aiPlayers[turn]) return;
          const tList = getRivalCities(turn, owners).filter((id) => owners[id].taht);
          if (tList.length > 0) confirmTahtKavgasiTarget(pickBestAttackTarget(turn, tList, owners, players, holy), modal.idx);
          else closeAndEnd();
          break;
        }
        case "pickPlayer": {
          if (!aiPlayers[turn]) return;
          const leader = pickLeadingRival(turn, players, owners, holy);
          confirmPlayerPickAction(leader, modal.cardId, modal.idx);
          break;
        }
        case "babaYagaPick": {
          if (!aiPlayers[turn]) return;
          const empty = pickBestEmptyCity(turn, getUnownedCities(owners), players, holy);
          const target = empty ?? (turn + 7) % BOARD_SIZE;
          pickSquare(target);
          break;
        }
        case "seytanTakas": {
          if (!aiPlayers[turn]) return;
          const ownC = getOwnedCities(turn, owners).filter((id) => !holy.includes(id));
          const rivalC = getRivalCities(turn, owners).filter((id) => holy.includes(id));
          if (ownC.length > 0 && rivalC.length > 0) confirmSeytanTakas(ownC[0], rivalC[0], modal.idx);
          else closeAndEnd();
          break;
        }
        case "gokboruTakas": {
          if (!aiPlayers[turn]) return;
          const activeList = players.filter((p) => activeSeats[p.id] !== false);
          const p1 = modal.p1 ?? turn;
          const p2 = activeList.find((p) => p.id !== p1)?.id ?? activeList[0]?.id ?? p1;
          playWithReaction(turn, modal.idx, () => {
            const pos1 = playersRef.current[p1].position;
            const pos2 = playersRef.current[p2].position;
            updatePlayers((ps) => ps.map((pl, i) => (i === p1 ? { ...pl, position: pos2 } : i === p2 ? { ...pl, position: pos1 } : pl)));
            closeAndEnd(`🐺 Gökbörü'nün İzi: ${players[p1].name} ↔ ${players[p2].name} yer değiştirdi.`);
          });
          break;
        }
        case "kanDavasi": {
          if (!aiPlayers[turn]) return;
          const rivals = players.filter((p) => p.id !== turn && activeSeats[p.id] !== false);
          if (modal.p1 === null) setModal({ ...modal, p1: rivals[0].id });
          else if (modal.p2 === null) setModal({ ...modal, p2: rivals[1]?.id ?? rivals[0].id });
          else if (modal.rolls1.length < 2) setModal({ ...modal, rolls1: [...modal.rolls1, 1 + Math.floor(Math.random() * 6)] });
          else if (modal.rolls2.length < 2) setModal({ ...modal, rolls2: [...modal.rolls2, 1 + Math.floor(Math.random() * 6)] });
          else {
            const s1 = modal.rolls1.reduce((a, b) => a + b, 0);
            const s2 = modal.rolls2.reduce((a, b) => a + b, 0);
            if (s1 === s2) setModal({ ...modal, rolls1: [], rolls2: [] });
            else {
              const winId = s1 > s2 ? modal.p1 : modal.p2;
              const loseId = s1 > s2 ? modal.p2 : modal.p1;
              playWithReaction(turn, modal.idx, () => {
                const amt = Math.min(200, playersRef.current[loseId].soldiers);
                updatePlayers((ps) => ps.map((p, i) => (i === loseId ? { ...p, soldiers: p.soldiers - amt } : i === winId ? { ...p, soldiers: p.soldiers + amt } : p)));
                closeAndEnd(`⚔️ Kan Davası: ${players[winId].name} kazanıp ${amt} Asker aldı!`);
              });
            }
          }
          break;
        }
        case "salginMove": {
          if (!aiPlayers[turn]) return;
          const afflicted = cityIds.filter((id) => owners[id].vebaTurns > 0);
          if (afflicted.length === 0) closeAndEnd();
          else {
            const fromSq = modal.fromCity ?? afflicted[0];
            playWithReaction(turn, modal.idx, () => {
              updateOwners((own) => ({ ...own, [fromSq]: { ...own[fromSq], vebaTurns: 0 } }));
              closeAndEnd(`💊 Salgın 2: ${boardData[fromSq].name} vebası iyileştirildi.`);
            });
          }
          break;
        }
        case "deliDumrul": {
          if (!aiPlayers[turn]) return;
          const target = (players[turn].position + 2) % BOARD_SIZE;
          playWithReaction(turn, modal.idx, () => {
            updatePlayers((ps) => ps.map((p, i) => (i === turn ? { ...p, position: target } : p)));
            setModal(null);
            land(target, turn);
          });
          break;
        }
        case "suikast": {
          if (!aiPlayers[turn]) return;
          if (modal.targetRolls.length < 3) setModal({ ...modal, targetRolls: [...modal.targetRolls, 1 + Math.floor(Math.random() * 6)] });
          else if (modal.atkRoll === null) setModal({ ...modal, atkRoll: 1 + Math.floor(Math.random() * 6) });
          else {
            const tSum = modal.targetRolls.reduce((a, b) => a + b, 0);
            if (modal.atkRoll > tSum) {
              const take = Math.floor(playersRef.current[modal.target].soldiers / 2);
              updatePlayers((ps) => ps.map((p, i) => (i === modal.target ? { ...p, soldiers: p.soldiers - take } : i === turn ? { ...p, soldiers: p.soldiers + take } : p)));
              closeAndEnd(`🗡️ Suikast Başarılı (${modal.atkRoll} > ${tSum})! ${players[modal.target].name}'in ${take} askeri alındı!`);
            } else {
              closeAndEnd(`Suikast Başarısız (${modal.atkRoll} ≤ ${tSum}).`);
            }
          }
          break;
        }
        case "geceBaskini": {
          if (!aiPlayers[turn]) return;
          const activeList = players.filter((p) => activeSeats[p.id] !== false);
          if (modal.rolls.length < activeList.length) {
            setModal({ ...modal, rolls: [...modal.rolls, 1 + Math.floor(Math.random() * 6)] });
          } else {
            playWithReaction(turn, modal.idx, () => {
              const rollBySeat = new Map<number, number>();
              activeList.forEach((p, idx) => rollBySeat.set(p.id, modal.rolls[idx]));
              const rivals = activeList.filter((p) => p.id !== turn);
              const minR = Math.min(...rivals.map((p) => rollBySeat.get(p.id) ?? 6));
              const loser = rivals.find((p) => (rollBySeat.get(p.id) ?? 6) === minR)!;
              const lCities = getOwnedCities(loser.id, ownersRef.current);
              if (lCities.length > 0) {
                const c = ownersRef.current[lCities[0]];
                const halfRent = Math.floor((c.taht ? TAX_TAHT : TAX) / 2);
                const paid = Math.min(halfRent, playersRef.current[loser.id].soldiers);
                updatePlayers((ps) => ps.map((p, i) => (i === loser.id ? { ...p, soldiers: p.soldiers - paid } : i === turn ? { ...p, soldiers: p.soldiers + paid } : p)));
                addLog(`🌙 Gece Baskını: En düşük ${loser.name} (${minR}) → ${paid} Asker alındı!`);
              }
              afterRef.current = "end";
              closeAndEnd();
            });
          }
          break;
        }
        case "mergenPick": {
          if (!aiPlayers[modal.caster]) return;
          const cid = players[modal.target].hand[modal.cardIdx];
          if (!cid) {
            closeAndEnd();
            break;
          }
          const card = cardById(cid)!;
          const isVal = cid === "iptal-red" || cid === "iptal-x" || cid === "kendi-suikast" || cid === "tepki-yasak-ferman";
          if (isVal) {
            const pay = Math.min(100, playersRef.current[modal.target].soldiers);
            updatePlayers((ps) => ps.map((p, i) => (i === modal.target ? { ...p, soldiers: p.soldiers - pay } : i === modal.caster ? { ...p, soldiers: p.soldiers + pay } : p)));
            closeAndEnd(`🏹 Mergen'in Oku (${card.name}): ${players[modal.target].name} ${pay} Asker ödedi!`);
          } else {
            removeCardFromHand(modal.target, modal.cardIdx);
            sendToGrave(cid);
            closeAndEnd(`🏹 Mergen'in Oku: “${card.name}” çöpe atıldı!`);
          }
          break;
        }
        case "optionalCardOffer": {
          if (!aiPlayers[modal.actor]) return;
          const prof = getAiProfile(players[modal.actor] ?? modal.actor);
          const cid = modal.cardId;
          const shouldUse =
            cid === "bana-mi-aldin" ||
            cid === "ekn-ihanet-cemberi" ||
            cid === "yeni-cike" ||
            cid === "etki-kan-dolu-fici" ||
            cid === "yeni-pitsen" ||
            cid === "etki-brutus" ||
            (cid === "yeni-kan-senetleri" && players[modal.actor].soldiers >= 750) ||
            (cid === "tepki-ganimet-avcisi" && prof.personality !== "defensive");
          const cont = optionalOfferContRef.current;
          optionalOfferContRef.current = null;
          setModal(null);
          if (cont) cont(shouldUse);
          break;
        }
        case "alamutPick": {
          if (!aiPlayers[turn]) return;
          const own = getOwnedCities(turn, owners);
          const pick = own.find((id) => holy.includes(id)) ?? own[0];
          if (pick === undefined) {
            closeAndEnd();
            break;
          }
          const isPerm = modal.mode === "alamut";
          playWithReaction(turn, modal.idx, () => {
            updateOwners((o) => ({
              ...o,
              [pick]: isPerm ? { ...o[pick], alamutProtected: true } : { ...o[pick], kacisProtectedTurns: 2 },
            }));
            closeAndEnd(
              isPerm
                ? `🏰 Alamut! ${boardData[pick].name} artık fethedilemez!`
                : `🛡️ Akın (Kaçış Yolu): ${boardData[pick].name} 2 tur koruma altında!`,
            );
          });
          break;
        }
        case "corPick": {
          if (!aiPlayers[turn]) return;
          const rivals = getRivalCities(turn, owners).filter((id) => !owners[id].corCursed);
          if (rivals.length === 0) {
            closeAndEnd();
            break;
          }
          const pick = pickBestAttackTarget(turn, rivals, owners, players, holy);
          playWithReaction(turn, modal.idx, () => {
            updateOwners((o) => ({ ...o, [pick]: { ...o[pick], corCursed: true } }));
            closeAndEnd(`☣️ Çor Laneti! ${boardData[pick].name} hastalığa yakalandı!`);
          });
          break;
        }
        case "restPick": {
          if (!aiPlayers[turn]) return;
          const others = players.filter((p) => p.id !== turn && activeSeats[p.id] !== false).sort((a, b) => b.soldiers - a.soldiers);
          if (others.length < 2) {
            closeAndEnd();
            break;
          }
          const topId = others[0].id;
          const lowId = others[others.length - 1].id;
          playWithReaction(turn, modal.idx, () => {
            const s1 = playersRef.current[topId].soldiers;
            const s2 = playersRef.current[lowId].soldiers;
            updatePlayers((ps) =>
              ps.map((pl, i) => (i === topId ? { ...pl, soldiers: s2 } : i === lowId ? { ...pl, soldiers: s1 } : pl)),
            );
            closeAndEnd(`🔄 Rest! ${players[topId].name} (${s1}) ↔ ${players[lowId].name} (${s2}) askerlerini değiştirdi!`);
          });
          break;
        }
        case "akinSqPick": {
          if (!aiPlayers[turn]) return;
          const akinSq = boardData.find((s) => s.type === "akin")?.id ?? 4;
          playWithReaction(turn, modal.idx, () => {
            updatePlayers((ps) => ps.map((p, i) => (i === turn ? { ...p, position: akinSq } : p)));
            setModal(null);
            land(akinSq, turn);
          });
          break;
        }
        case "milisOffer": {
          if (!aiPlayers[modal.duel.cfg.def]) return;
          const defId = modal.duel.cfg.def;
          const lvl = players[defId].soldiers >= 700 ? 3 : players[defId].soldiers >= 400 ? 2 : 1;
          const cost = lvl * 100;
          if (players[defId].soldiers < cost) {
            setModal(modal.duel);
            break;
          }
          duelTempRef.current = modal.duel;
          playWithReaction(
            defId,
            modal.cardIdx,
            () => {
              const prev = duelTempRef.current!;
              duelTempRef.current = null;
              addToBank(cost);
              updatePlayers((ps) => ps.map((p, i) => (i === defId ? { ...p, soldiers: p.soldiers - cost } : p)));
              addLog(`🛡️ Milis Kuvvetleri: ${playersRef.current[defId].name} bankaya ${cost} Asker ödeyip +${lvl} savunma zarı aldı!`);
              setModal({ ...prev, cfg: { ...prev.cfg, defBonus: prev.cfg.defBonus + lvl, defCardsUsed: prev.cfg.defCardsUsed + 1 } });
              setPhase("modal");
            },
            () => {
              const prev = duelTempRef.current!;
              duelTempRef.current = null;
              setModal(prev);
              setPhase("modal");
            },
          );
          break;
        }
        case "kiralikOffer": {
          if (!aiPlayers[modal.actor]) return;
          const { duel: dModal, cardIdx, actor } = modal;
          if (players[actor].soldiers < 400) {
            setModal(dModal);
            break;
          }
          const side = !dModal.cfg.forbidDefSupport && holy.includes(dModal.cfg.sq) ? "def" : "atk";
          const receiver = side === "atk" ? dModal.cfg.atk : dModal.cfg.def;
          duelTempRef.current = dModal;
          playWithReaction(
            actor,
            cardIdx,
            () => {
              const prev = duelTempRef.current!;
              duelTempRef.current = null;
              updatePlayers((ps) =>
                ps.map((p, i) =>
                  i === actor ? { ...p, soldiers: p.soldiers - 200 } : i === receiver ? { ...p, soldiers: p.soldiers + 200 } : p,
                ),
              );
              addLog(`⚔️ Kiralık Kılıçlar! ${playersRef.current[actor].name}, ${playersRef.current[receiver].name}'e 200 Asker vererek +1 zar kazandırdı!`);
              const nextCfg = { ...prev.cfg };
              if (side === "atk") nextCfg.atkBonus += 1;
              else nextCfg.defBonus += 1;
              setModal({ ...prev, cfg: nextCfg, intervenedBy: [...prev.intervenedBy, actor] });
              setPhase("modal");
            },
            () => {
              const prev = duelTempRef.current!;
              duelTempRef.current = null;
              setModal(prev);
              setPhase("modal");
            },
          );
          break;
        }
        case "holyTrade": {
          if (!aiPlayers[turn]) return;
          const aiNormal = cityIds.filter((id) => !owners[id].destroyed && owners[id].owner === turn && !holy.includes(id));
          const aiEmptyHoly = holy.filter((id) => !owners[id].destroyed && owners[id].owner === null);
          if (aiNormal.length >= 3 && aiEmptyHoly.length > 0) {
            const give3 = [...aiNormal]
              .sort((a, b) => (owners[a].taht ? 2 : owners[a].kale ? 1 : 0) - (owners[b].taht ? 2 : owners[b].kale ? 1 : 0))
              .slice(0, 3);
            executeHolyTrade(turn, give3, aiEmptyHoly[0]);
          } else {
            closeAndEnd();
          }
          break;
        }
      }
    }, aiDelayMs);

    return () => clearTimeout(timer);
  }, [showHome, lobbyOpen, phase, turn, modal, winner, dRolling, players, owners, holy, aiPlayers, boughtCardThisTurn, lastRollSum, bankPool, cardHold, duelUnlockAt]);

  return (
    <div className="app-shell relative flex items-stretch justify-between gap-2 lg:gap-3 overflow-hidden p-1.5 lg:p-2.5 obsidian-bg">
      <div className="candle-stage hidden xl:flex" aria-hidden="true">
        <div className="flex flex-col items-center">
          <span className="candle-glow-orb" />
          <div className="h-10 w-3.5 rounded-t bg-gradient-to-b from-amber-100/80 to-amber-900/70 border border-amber-500/40" />
          <div className="h-1.5 w-7 rounded-full bg-amber-900/90 border border-amber-500/50" />
        </div>
        <div className="ml-5 flex flex-col items-center">
          <span className="candle-glow-orb" style={{ animationDelay: "0.9s" }} />
          <div className="h-7 w-3 rounded-t bg-gradient-to-b from-amber-100/75 to-amber-900/70 border border-amber-500/40" />
          <div className="h-1.5 w-6 rounded-full bg-amber-900/90 border border-amber-500/50" />
        </div>
      </div>

      {/* Sol Alan: Mobilde Üst Kompakt HUD + Kare Tahta + Altta El Destesi (Yatay modda yan yana) */}
      <div className="mobile-landscape-shell relative z-[2] flex min-w-0 flex-1 flex-col items-center justify-between gap-1">
        {(isSpectator || (amEliminated && stayAsEliminatedViewer)) && (
          <div className="z-40 flex w-full max-w-[600px] items-center justify-between gap-2 rounded-md border border-sky-400/70 bg-sky-950/90 px-3 py-1.5 text-[0.7rem] text-sky-100 shadow lg:hidden">
            <span>
              {amEliminated
                ? "💀 Ordun tükendi — Maçı İzliyorsun"
                : `👁️ Canlı Maç İzleniyor (${roomInfo?.code ?? ambientRoomCode ?? "Oda"}) — Sadece İzleme Modu`}
            </span>
            <button
              type="button"
              onClick={handleReturnHome}
              className="rounded border border-rose-400/60 bg-rose-950/85 px-2.5 py-0.5 text-[0.65rem] font-bold text-rose-100 hover:bg-rose-900"
            >
              Çık / Ana Menü
            </button>
          </div>
        )}
        {isMultiplayer && !isSpectator && (!mpConnected || aiPlayers[mpSeat]) && (
          <div className="z-40 flex w-full max-w-[600px] items-center justify-between gap-2 rounded-md border border-amber-400/70 bg-amber-950/90 px-2.5 py-1 text-[0.65rem] text-amber-100 shadow">
            <span>
              {!mpConnected
                ? "🔄 Bağlantı yeniden kuruluyor (oyun durumun korunuyor)..."
                : "🤖 2 dakika işlem yapılmadığı için Yapay Zeka geçici olarak yerine oynuyor."}
            </span>
            {mpConnected && aiPlayers[mpSeat] && (
              <button
                type="button"
                onClick={reclaimMySeat}
                className="btn-rune shrink-0 px-2 py-0.5 text-[0.62rem]"
              >
                Kontrolü Geri Al
              </button>
            )}
          </div>
        )}
        {/* Masaüstü Kompakt Kutsal Şehirler HUD Pill (≥ 1024px) */}
        <button
          type="button"
          onClick={() => setHolyHudOpen((v) => !v)}
          className={`press-feedback hidden lg:flex absolute right-2 top-2 z-[40] items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-display font-bold shadow-lg backdrop-blur-sm transition ${
            holyHudOpen
              ? "border-amber-300 bg-amber-950/90 text-amber-100"
              : "border-amber-500/45 bg-black/80 text-amber-200 hover:border-amber-300"
          }`}
          title="Kutsal Şehir Sahipliğini Görüntüle"
        >
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-300" />
          <span>
            Kutsal {holy.filter((id) => owners[id]?.owner === mySeat).length}/{HOLY_WIN_GOAL}
          </span>
          <span className="flex items-center gap-1 border-l border-amber-500/30 pl-1.5">
            {players
              .filter((p) => activeSeats[p.id] !== false)
              .map((p) => {
                const cnt = holy.filter((id) => owners[id]?.owner === p.id).length;
                return (
                  <span key={p.id} className="inline-flex items-center gap-0.5 text-[0.65rem] text-stone-200" title={`${p.name}: ${cnt}`}>
                    <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
                    {cnt}
                  </span>
                );
              })}
          </span>
        </button>

        {/* Mobil Kompakt Üst Çubuk & 4 Han Özeti (< 1024px) */}
        <header className="mobile-landscape-header flex w-full max-w-[600px] shrink-0 flex-col gap-1 lg:hidden">
          <div className="flex flex-wrap items-center justify-between gap-1 rounded-md border border-amber-500/30 bg-black/75 px-2 py-1 shadow">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-display text-xs font-bold tracking-[0.18em] text-gold">URUŞ</span>
              {gameMode === "ranked" && (
                <span className="rounded border border-amber-400/60 bg-amber-500/20 px-1 py-0.5 text-[0.52rem] font-bold text-gold uppercase">
                  Der
                </span>
              )}
              <span className="inline-flex items-center gap-0.5 rounded border border-amber-500/35 bg-amber-950/50 px-1 py-0.5 text-[0.58rem] text-gold">
                <Coins className="h-2.5 w-2.5" /> {bankPool}
              </span>
              <span className="text-[0.56rem] text-parchment/80">
                D:{deckSize}
              </span>
              {(() => {
                const myHoly = holy.filter((id) => owners[id]?.owner === mySeat).length;
                const leader = players
                  .filter((p) => activeSeats[p.id] !== false)
                  .map((p) => ({ p, cnt: holy.filter((id) => owners[id]?.owner === p.id).length }))
                  .sort((a, b) => b.cnt - a.cnt)[0];
                return (
                  <button
                    type="button"
                    onClick={() => setHolyHudOpen((v) => !v)}
                    className={`press-feedback inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[0.56rem] font-bold transition ${
                      holyHudOpen
                        ? "border-amber-300 bg-amber-900/80 text-amber-100"
                        : "border-amber-500/45 bg-amber-950/60 text-amber-200 hover:border-amber-300"
                    }`}
                    title="Kutsal Şehir özetini aç"
                  >
                    <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-300" />
                    <span>{myHoly}/{HOLY_WIN_GOAL}</span>
                    {leader && leader.cnt > myHoly && leader.p.id !== mySeat && (
                      <span className="inline-flex items-center gap-0.5 text-[0.5rem] text-stone-300">
                        · <span className="h-1.5 w-1.5 rounded-full" style={{ background: leader.p.color }} />{leader.cnt}
                      </span>
                    )}
                  </button>
                );
              })()}
              {!aiPlayers[turn] && winner === null && (
                <span
                  className={`inline-flex items-center gap-0.5 rounded border px-1 py-0.5 text-[0.56rem] font-bold ${
                    displayedTimerPaused
                      ? "border-amber-500/45 bg-amber-950/60 text-amber-200"
                      : turnSeconds <= 8
                        ? "animate-pulse border-rose-400/80 bg-rose-950/80 text-rose-200"
                        : "border-emerald-500/45 bg-emerald-950/55 text-emerald-200"
                  }`}
                >
                  {displayedTimerPaused ? <Pause className="h-2.5 w-2.5" /> : <Clock className="h-2.5 w-2.5" />}
                  {displayedTimerPaused ? "Savaş" : `${turnSeconds}s`}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={toggleFullscreen}
                className="btn-rune px-1.5 py-0.5 text-[0.56rem] min-h-[28px]"
                title={isFullscreen ? "Tam Ekrandan Çık" : "Tam Ekran"}
                aria-label={isFullscreen ? "Tam Ekrandan Çık" : "Tam Ekran"}
              >
                {isFullscreen ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
              </button>
              <button
                type="button"
                onClick={() => setLobbyOpen(true)}
                className="btn-rune px-1.5 py-0.5 text-[0.56rem] min-h-[28px]"
                title="Çok Oyunculu / Yapay Zeka Modu"
              >
                <Users className="h-3 w-3" /> {isMultiplayer ? roomInfo?.code ?? "Oda" : "Lobi"}
              </button>
              <button
                type="button"
                onClick={() => setLocalOverlay("graveyardView")}
                className="btn-rune px-1.5 py-0.5 text-[0.56rem] min-h-[28px]"
                title="Kurgan Mezarlığı"
              >
                <Mountain className="h-3 w-3" /> {grave.length}
              </button>
              <button
                type="button"
                onClick={() => setLocalOverlay("catalog")}
                className="btn-rune px-1.5 py-0.5 text-[0.56rem] min-h-[28px]"
                title="Kart Kataloğu"
              >
                <BookOpen className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className="btn-rune px-2 py-0.5 text-[0.58rem] min-h-[28px]"
                aria-label="Hanlar ve Vakayiname Menüsünü Aç"
              >
                <Menu className="h-3.5 w-3.5" /> Hanlar
              </button>
            </div>
          </div>
          {iosFsHint && (
            <div className="flex items-center justify-between gap-2 rounded border border-amber-400/50 bg-stone-950/95 px-2.5 py-1 text-[0.6rem] text-amber-100">
              <span>📱 {getInstallPlatformHint()} Yatay mod için cihazını yan çevirebilirsin.</span>
              <button type="button" onClick={() => setIosFsHint(false)} className="shrink-0 text-stone-400 hover:text-white" aria-label="İpucunu Kapat">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className={`grid gap-1 ${players.filter((p) => activeSeats[p.id] !== false).length >= 5 ? "grid-cols-5" : "grid-cols-4"}`}>
            {players.map((p, i) => {
              if (activeSeats[p.id] === false) return null;
              const pCityCount = cityIds.filter((id) => owners[id].owner === p.id).length;
              const pHolyCount = holy.filter((id) => owners[id].owner === p.id).length;
              const isCurrent = i === turn;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setMobileDrawerOpen(true)}
                  className={`mobile-landscape-player-chip flex flex-col items-start rounded border px-1.5 py-0.5 text-left transition ${
                    isCurrent
                      ? "border-amber-400/85 bg-amber-950/60 shadow-[0_0_10px_rgba(212,175,90,0.35)]"
                      : "border-amber-500/25 bg-black/65"
                  }`}
                >
                  <div className="flex w-full items-center gap-1 min-w-0">
                    <WarriorPawn seat={p.id} color={p.color} name={p.name} isCurrent={isCurrent} isMe={p.id === mySeat} size="badge" />
                    <span className="truncate font-display text-[0.58rem] font-bold text-parchment">
                      {p.name.split(" ")[0]}
                    </span>
                    <span className="mobile-landscape-player-role ml-auto shrink-0 text-[0.48rem] text-stone-400">
                      {isAmbientWatch ? "OYN" : aiPlayers[p.id] ? (quickMaskedSeats[p.id] ? "RKP" : "YZ") : p.id === mySeat ? "SEN" : "RKP"}
                    </span>
                  </div>
                  <div className="mt-0.5 flex w-full items-center justify-between text-[0.52rem] text-amber-200/90">
                    <span>{p.soldiers}A</span>
                    <span className="text-stone-300">
                      {pCityCount}Ş·{pHolyCount}★
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </header>

        {/* Boş Köşe Kart Gösterimi (3 sn ana sahne + 2 sn sakin köşe kartı · tıkla oku · X ile kapat) */}
        {(() => {
          const activeUids = new Set(stagedCards.map((c) => c.uid));
          const dismissedSet = new Set(dismissedCardUids);
          const cornerFeed: Array<{ entry: StagedCardEntry; phaseType: "stage" | "lingering" }> = [
            ...stagedCards.filter((c) => !dismissedSet.has(c.uid)).map((entry) => ({ entry, phaseType: "stage" as const })),
            ...cornerCards
              .filter((c) => !activeUids.has(c.uid) && !dismissedSet.has(c.uid))
              .map((entry) => ({ entry, phaseType: "lingering" as const })),
          ].slice(-2);

          if (cornerFeed.length === 0) return null;

          const dismissCornerCard = (uid: number) => {
            setDismissedCardUids((prev) => (prev.includes(uid) ? prev : [...prev.slice(-20), uid]));
            setCornerCards((prev) => prev.filter((c) => c.uid !== uid));
          };

          return (
            <>
              {/* Mobil Üst Kart Bildirimi (z-[60]: Modal açıkken bile tüm oyuncular görsün!) */}
              <div
                className="mobile-landscape-card-strip pointer-events-none fixed inset-x-2 top-[max(0.35rem,env(safe-area-inset-top))] z-[60] flex flex-wrap items-center justify-center gap-1.5 lg:hidden"
                aria-live="polite"
                aria-label="Son Oynanan Kartlar"
              >
                {cornerFeed.map(({ entry: sc, phaseType }) => {
                  const scCard = cardById(sc.cardId);
                  if (!scCard) return null;
                  const roleMeta = getCardRoleMeta(scCard);
                  const fullPlayerName = players[sc.playerId]?.name ?? "Kağan";
                  return (
                    <div
                      key={sc.uid}
                      className={`pointer-events-auto relative flex min-w-0 flex-1 max-w-[330px] items-center gap-1.5 rounded-lg border bg-black/95 pr-6 pl-1.5 py-1 shadow-[0_8px_24px_rgba(0,0,0,0.92)] transition-opacity ${
                        sc.role === "reaction" ? "border-rose-400/90 ring-1 ring-rose-500/45" : roleMeta.borderClass
                      } ${phaseType === "lingering" ? "opacity-90" : "opacity-100"}`}
                    >
                      <button
                        type="button"
                        onClick={() => setPreviewCardId(sc.cardId)}
                        className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                        title="Kartı açıp okumak için dokun"
                      >
                        <CardThumb card={scCard} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1 truncate font-display text-[0.64rem] font-bold text-amber-100">
                            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: players[sc.playerId]?.color }} />
                            <span className="truncate">{fullPlayerName} · {scCard.name}</span>
                          </div>
                          {sc.note ? (
                            <div className="line-clamp-3 text-[0.58rem] font-medium leading-tight text-amber-200">
                              {sc.note}
                            </div>
                          ) : (
                            <div className="truncate text-[0.52rem] text-stone-300">
                              <span className={sc.role === "reaction" ? "text-rose-300 font-semibold" : "text-amber-300"}>
                                {sc.role === "reaction" ? "Savunma/Tepki Kartı" : roleMeta.shortLabel}
                              </span>{" "}
                              · Dokun Oku
                            </div>
                          )}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => dismissCornerCard(sc.uid)}
                        className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full border border-stone-600/60 bg-stone-900 p-0.5 text-stone-300 hover:text-white"
                        aria-label="Kart bildirimini kapat"
                        title="Kapat"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Masaüstü Sol Üst Boş Köşe (z-[49]: Modal açıkken de net görünür) */}
              <aside
                className="pointer-events-auto hidden lg:flex absolute left-2 top-2 z-[49] max-w-[285px] flex-col items-start gap-1.5"
                aria-live="polite"
                aria-label="Son Oynanan Kartlar"
              >
                {cornerFeed.map(({ entry: sc, phaseType }) => {
                  const scCard = cardById(sc.cardId);
                  if (!scCard) return null;
                  const roleMeta = getCardRoleMeta(scCard);
                  const isStage = phaseType === "stage";
                  const fullPlayerName = players[sc.playerId]?.name ?? "Kağan";
                  return (
                    <div
                      key={sc.uid}
                      className={`group relative rounded-lg border bg-black/95 shadow-[0_10px_28px_rgba(0,0,0,0.92)] backdrop-blur-sm transition-all ${
                        sc.role === "reaction" ? "border-rose-400/85 ring-1 ring-rose-500/35" : "border-amber-500/50"
                      } ${isStage ? "p-2 opacity-100" : "px-2.5 py-1.5 opacity-92"}`}
                    >
                      <button
                        type="button"
                        onClick={() => dismissCornerCard(sc.uid)}
                        className="absolute right-1.5 top-1.5 z-10 rounded-full border border-stone-600/70 bg-stone-900/90 p-0.5 text-stone-300 transition hover:border-rose-400 hover:text-white"
                        aria-label="Kapat"
                        title="Kapat"
                      >
                        <X className="h-3 w-3" />
                      </button>
                      {isStage ? (
                        <button
                          type="button"
                          onClick={() => setPreviewCardId(sc.cardId)}
                          className={`block cursor-pointer pr-3 text-left transition-transform hover:scale-[1.02] focus:outline-none ${
                            sc.status === "toGrave" ? "stage-card-to-grave" : "stage-card-enter"
                          }`}
                          title="Tam boyutta okumak için tıkla"
                        >
                          <FaceUpCard
                            card={scCard}
                            variant="dock"
                            glow={sc.role === "reaction" ? "crimson" : "gold"}
                            ownerLabel={`${fullPlayerName}${sc.role === "reaction" ? " · Savunma/Tepki" : " · Oynadı"}`}
                            ownerColor={players[sc.playerId]?.color}
                          />
                          {sc.note && (
                            <div className="mt-1 max-w-[240px] rounded border border-amber-500/30 bg-amber-950/55 px-1.5 py-0.5 text-[0.62rem] font-semibold leading-snug text-amber-100">
                              {sc.note}
                            </div>
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPreviewCardId(sc.cardId)}
                          className="flex items-center gap-2 pr-5 text-left"
                          title="Kartı açıp okumak için tıkla"
                        >
                          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: players[sc.playerId]?.color }} />
                          <div className="min-w-0">
                            <div className="max-w-[205px] truncate font-display text-xs font-bold text-amber-100">
                              {scCard.name}
                            </div>
                            <div className="flex flex-wrap items-center gap-1 text-[0.58rem] text-stone-300">
                              <span className="font-bold text-amber-200">{fullPlayerName}</span>
                              <span>·</span>
                              <span className={`rounded border px-1 py-0.2 text-[0.52rem] ${roleMeta.badgeClass}`}>
                                {sc.role === "reaction" ? "SAVUNMA/TEPKİ" : roleMeta.shortLabel}
                              </span>
                              <span className="text-amber-300 underline">Oku</span>
                            </div>
                            {sc.note && (
                              <div className="mt-0.5 max-w-[220px] text-[0.56rem] leading-tight text-amber-200/90">
                                {sc.note}
                              </div>
                            )}
                          </div>
                        </button>
                      )}
                    </div>
                  );
                })}
              </aside>
            </>
          );
        })()}
        <div className="mobile-landscape-board flex min-h-0 w-full flex-1 items-center justify-center">
          <div className={`board-frame board-responsive ${inWar ? "board-war" : ""} ${clashActive ? "board-clash" : ""}`}>
        <BoardCornerOrnament className="left-1.5 top-1.5" />
        <BoardCornerOrnament className="right-1.5 top-1.5 rotate-90" />
        <BoardCornerOrnament className="bottom-1.5 right-1.5 rotate-180" />
        <BoardCornerOrnament className="bottom-1.5 left-1.5 -rotate-90" />
        <div className="board-grid h-full w-full">
          {boardData.map((sq) => {
            const { row, col } = squarePosition(sq.id);
            const corner = isCorner(sq.id);
            const Icon = typeIcon[sq.type];
            const here = players.filter((p) => activeSeats[p.id] !== false && p.position === sq.id);
            const top = row === 1, bottom = row === 10, left = col === 1;
            const stripe = top ? "border-b-2 sm:border-b-4" : bottom ? "border-t-2 sm:border-t-4" : left ? "border-r-2 sm:border-r-4" : "border-l-2 sm:border-l-4";
            const city = sq.type === "sehir" ? owners[sq.id] : null;
            const ownerColor = city && city.owner !== null ? players[city.owner].color : null;
            const isHoly = holy.includes(sq.id);
            const isAkin = sq.type === "akin";
            const isBattle = sq.id === battleSq;
            const isFlashed = sq.id === flashSq;
            const pickable = goc && sq.id !== active.position && canControlSeat(turn);

            return (
              <div
                key={sq.id}
                data-testid={`square-${sq.id}`}
                style={{
                  gridRow: row,
                  gridColumn: col,
                  borderColor: city && !corner ? (ownerColor ?? "oklch(0.5 0.08 75 / 0.25)") : undefined,
                  backgroundColor: ownerColor ? "rgba(24, 17, 13, 0.96)" : undefined,
                  opacity: city?.destroyed ? 0.35 : undefined,
                }}
                onClick={pickable ? () => pickSquare(sq.id) : undefined}
                onKeyDown={pickable ? (e) => (e.key === "Enter" || e.key === " ") && pickSquare(sq.id) : undefined}
                role={pickable ? "button" : undefined}
                tabIndex={pickable ? 0 : undefined}
                aria-label={pickable ? `${sq.name} karesine ışınlan` : undefined}
                className={`square relative flex min-h-0 min-w-0 flex-col items-center justify-center overflow-hidden ${corner ? "square-corner" : city ? stripe : ""} ${isAkin ? "square-akin" : ""} ${sq.id === active.position && phase !== "rolling" ? "square-active" : ""} ${isHoly ? "holy-glow" : ""} ${isBattle ? "square-battle" : ""} ${isFlashed ? "ring-2 ring-amber-300 shadow-[0_0_22px_rgba(251,191,36,0.95)] animate-pulse" : ""} ${pickable ? "square-pick" : ""}`}
              >
                {ownerColor && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-[0.14]"
                    style={{ backgroundColor: ownerColor }}
                  />
                )}
                {corner && ownerColor && (
                  <div className="pointer-events-none absolute inset-0 border-2 sm:border-4" style={{ borderColor: ownerColor }} />
                )}
                {isBattle && <Swords className="absolute right-0.5 bottom-0.5 z-10 h-2 w-2 sm:h-3 sm:w-3 animate-pulse text-rose-400" strokeWidth={2} />}
                {isHoly && (
                  <span
                    className="holy-star absolute left-0.5 top-0.5 z-[5] flex items-center justify-center rounded-full bg-black/80 p-[1.5px] ring-1 ring-amber-400/85 shadow-[0_0_8px_rgba(251,191,36,0.5)]"
                    title="Kutsal Şehir"
                  >
                    <Star className="h-2 w-2 sm:h-2.5 sm:w-2.5 fill-gold text-gold" strokeWidth={1.6} />
                  </span>
                )}
                {city && city.owner !== null && !corner && ownerColor && (
                  <span
                    key={`own-${sq.id}-${city.owner}`}
                    className="city-conquer-pop pointer-events-none absolute bottom-0.5 left-0.5 z-[5] inline-flex items-center gap-0.5 rounded-full border border-black/85 bg-black/85 px-1 py-px shadow"
                    title={`Sahip: ${players[city.owner].name}`}
                  >
                    <span className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full" style={{ background: ownerColor }} />
                    <span className="hidden sm:inline font-display text-[0.44rem] font-bold leading-none text-stone-100">
                      {players[city.owner].name.slice(0, 1).toUpperCase()}
                    </span>
                  </span>
                )}
                {city && (city.taht || city.kale || city.vebaTurns > 0 || city.noRentTurns > 0 || city.alamutProtected || city.kacisProtectedTurns > 0 || city.corCursed) && (
                  <div className="absolute right-0.5 top-0.5 flex gap-0.5">
                    {city.taht && <Crown className="h-2 w-2 sm:h-3 sm:w-3 text-gold" strokeWidth={2} />}
                    {city.kale && (
                      <span title={`Kale (+${city.kaleBonus})`}>
                        <Shield className="h-2 w-2 sm:h-3 sm:w-3 text-gold" strokeWidth={2} />
                      </span>
                    )}
                    {(city.alamutProtected || city.kacisProtectedTurns > 0) && (
                      <span title={city.alamutProtected ? "Alamut (Fethedilemez)" : `Akın Koruması (${city.kacisProtectedTurns} tur)`}>
                        <Shield className="h-2 w-2 sm:h-3 sm:w-3 text-cyan-300" strokeWidth={2.2} />
                      </span>
                    )}
                    {city.corCursed && (
                      <span title="Çor Laneti (Tur başı 100A)">
                        <Biohazard className="h-2 w-2 sm:h-3 sm:w-3 text-violet-400" strokeWidth={2} />
                      </span>
                    )}
                    {city.vebaTurns > 0 && (
                      <span title={`Veba (${city.vebaTurns} tur)`}>
                        <Biohazard className="h-2 w-2 sm:h-3 sm:w-3 text-emerald-400" strokeWidth={2} />
                      </span>
                    )}
                    {city.noRentTurns > 0 && (
                      <span title="Kira Yasaklı">
                        <Ban className="h-2 w-2 sm:h-3 sm:w-3 text-rose-400" strokeWidth={2} />
                      </span>
                    )}
                  </div>
                )}
                <Icon className={`${corner ? "h-4 w-4 sm:h-6 sm:w-6" : "h-2.5 w-2.5 sm:h-3.5 sm:w-3.5"} shrink-0 text-ember`} strokeWidth={1.5} />
                <span className={`mt-px sm:mt-0.5 w-full px-px sm:px-0.5 text-center leading-none sm:leading-tight font-display ${corner ? "text-[0.48rem] sm:text-[0.8rem]" : "text-[0.36rem] sm:text-[0.58rem] truncate sm:whitespace-normal"}`}>
                  {sq.name}
                </span>
                {here.length > 0 && (
                  <div className="pawn-tray">
                    {here.map((p) => (
                      <WarriorPawn
                        key={p.id + (p.id === turn ? `-${hop}` : "")}
                        seat={p.id}
                        color={p.color}
                        name={p.name}
                        isCurrent={p.id === turn}
                        isMe={p.id === mySeat}
                        hopping={p.id === turn && phase === "moving"}
                        size="board"
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          <div className="center-stage" style={{ gridRow: "2 / 10", gridColumn: "2 / 10" }}>
            <div className="ember-field" aria-hidden="true">
              {EMBER_SPARKS.map((sp, i) => (
                <span
                  key={i}
                  className="ember-spark"
                  style={{ left: sp.left, "--dur": sp.dur, "--delay": sp.delay, "--drift": sp.drift } as CSSProperties}
                />
              ))}
            </div>
            <div className="center-crest" aria-hidden="true">
              <svg viewBox="0 0 240 240" className="h-[88%] w-[88%] text-gold" fill="none">
                <g className="center-ring-spin">
                  <circle cx="120" cy="120" r="102" stroke="currentColor" strokeWidth="1.2" strokeDasharray="6 6" />
                  <circle cx="120" cy="120" r="88" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.65" />
                  <polygon points="120,10 124,26 116,26" fill="currentColor" />
                  <polygon points="120,230 124,214 116,214" fill="currentColor" />
                  <polygon points="10,120 26,116 26,124" fill="currentColor" />
                  <polygon points="230,120 214,116 214,124" fill="currentColor" />
                </g>
                <circle cx="120" cy="120" r="56" stroke="currentColor" strokeWidth="1" strokeOpacity="0.45" />
                <path d="M72 168L168 72M148 68H172V92M82 142L98 158" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeOpacity="0.55" />
                <path d="M168 168L72 72M92 68H68V92M158 142L142 158" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeOpacity="0.55" />
              </svg>
            </div>

            <div className="shield-medallion">
              <svg viewBox="0 0 260 260" className="runic-ring-svg pointer-events-none absolute inset-0 h-full w-full text-amber-400/55" aria-hidden="true">
                <defs>
                  <path id="runicCirclePath" d="M 130, 130 m -114, 0 a 114,114 0 1,1 228,0 a 114,114 0 1,1 -228,0" />
                </defs>
                <circle cx="130" cy="130" r="102" fill="none" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.45" />
                <text fontSize="8.5" fill="currentColor" letterSpacing="4.5" opacity="0.78">
                  <textPath href="#runicCirclePath">
                    𐰋𐰇𐰼𐰇 · 𐱅𐰇𐰼𐰰 · 𐰴𐰣 · 𐰉𐰆𐰔𐰴𐰃𐰺 · 𐰴𐰆𐱃 · 𐱃𐰀𐰭𐰼𐰃 · 𐰋𐰇𐰼𐰇 · 𐱅𐰇𐰼𐰰 ·
                  </textPath>
                </text>
              </svg>

              <div className="relative z-[1] text-center">
                <h1 className="font-display text-lg sm:text-3xl font-bold tracking-[0.22em] text-gold">
                  URUŞ
                </h1>
                <p className="text-[0.48rem] sm:text-[0.68rem] tracking-[0.22em] sm:tracking-[0.28em] text-parchment/85 uppercase">Bozkırın Kanlı Tahtı</p>
                <div className="title-ornament" aria-hidden="true">
                  <Star className="h-2 w-2 sm:h-2.5 sm:w-2.5 fill-gold text-gold" />
                  <Swords className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 text-gold" />
                  <Star className="h-2 w-2 sm:h-2.5 sm:w-2.5 fill-gold text-gold" />
                </div>
              </div>

              <div className="war-banner relative z-[1] font-display">
                <span className="text-[0.56rem] sm:text-xs tracking-wider text-amber-200/85 uppercase">Tur {round} ·</span>
                <span className="h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full border border-white/60" style={{ background: active.color }} />
                <span className="text-[0.65rem] sm:text-sm font-bold tracking-wider text-parchment uppercase truncate max-w-[110px] sm:max-w-none">{active.name}</span>
                {active.rollBonus > 0 && (
                  <span className="rounded border border-amber-400/60 bg-amber-950/70 px-1 py-0.5 text-[0.52rem] sm:text-[0.65rem] text-amber-200">
                    +{active.rollBonus} Zar
                  </span>
                )}
              </div>

              {!aiPlayers[turn] && winner === null && (
                <div className="relative z-[1] flex flex-col items-center gap-0.5">
                  <div
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.55rem] sm:text-[0.66rem] font-display font-bold tracking-wider ${
                      displayedTimerPaused
                        ? "border-amber-500/50 bg-black/60 text-amber-300"
                        : turnSeconds <= 10
                          ? "animate-pulse border-rose-400/85 bg-rose-950/75 text-rose-200"
                          : "border-amber-500/45 bg-black/55 text-parchment"
                    }`}
                  >
                    {displayedTimerPaused ? <Pause className="h-2.5 w-2.5 sm:h-3 sm:w-3" /> : <Clock className="h-2.5 w-2.5 sm:h-3 sm:w-3" />}
                    {displayedTimerPaused ? `Süre Duraklatıldı (${turnSeconds}sn)` : `Süre: ${turnSeconds}sn`}
                  </div>
                  <div className="h-1 w-24 sm:w-32 overflow-hidden rounded-full bg-black/70 border border-amber-500/25">
                    <div
                      className={`h-full transition-all duration-300 ${
                        displayedTimerPaused ? "bg-amber-400/75" : turnSeconds <= 10 ? "bg-rose-500" : "bg-emerald-400"
                      }`}
                      style={{ width: `${Math.max(0, Math.min(100, (turnSeconds / TURN_TIME_SECONDS) * 100))}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="relative z-[1] flex items-center justify-center gap-1.5 sm:gap-3 py-0.5 sm:py-1">
                <WolfHeadRelief />
                <div className="flex gap-2.5 sm:gap-6">
                  <Die rot={rots[0]} rolling={phase === "rolling"} />
                  <Die rot={rots[1]} rolling={phase === "rolling"} delay={80} />
                </div>
                <WolfHeadRelief flip />
              </div>
              <div className="relative z-[1] h-3.5 sm:h-4 font-display text-[0.62rem] sm:text-xs tracking-wider text-gold" aria-live="polite">
                {phase !== "roll" && phase !== "rolling" && lastRollSum > 0 ? `Zar Toplamı: ${lastRollSum}` : ""}
              </div>
            </div>

            <div className="center-action-row relative z-[1] flex flex-wrap justify-center gap-1 sm:gap-2 px-1">
              <button
                className="btn-rune"
                onClick={mpRole === "guest" ? () => sendRemoteAct("top:roll") : roll}
                disabled={phase !== "roll" || !humanTurn}
              >
                <Dices className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Zar At
              </button>
              <button
                className="btn-rune"
                onClick={mpRole === "guest" ? () => sendRemoteAct("top:buyCard") : buyCard}
                disabled={!canBuyCardNow || !humanTurn}
                title={boughtCardThisTurn ? "Bu tur zaten kart çektin" : "100 Askeri kasaya yollayıp 1 Kader Kartı çek"}
              >
                <Scroll className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Kart Çek (100)
              </button>
              {normalCitiesOwned.length >= 3 && emptyHolyCities.length > 0 && (
                <button
                  className="btn-rune"
                  disabled={!canHolyTradeNow}
                  onClick={() => {
                    if (mpRole === "guest") {
                      sendRemoteAct("top:holyTrade");
                      return;
                    }
                    afterRef.current = phase === "roll" ? "roll" : "end";
                    openModal({
                      kind: "holyTrade",
                      selectedNormal: normalCitiesOwned.length === 3 ? normalCitiesOwned : [],
                      targetHoly: emptyHolyCities.length === 1 ? emptyHolyCities[0] : null,
                    });
                  }}
                  title="3 normal şehrini verip 1 sahipsiz Kutsal Şehir al"
                >
                  <Star className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-gold" /> Kutsal Takas (3→1)
                </button>
              )}
              <button
                className="btn-rune btn-blood"
                onClick={mpRole === "guest" ? () => sendRemoteAct("top:endTurn") : endTurn}
                disabled={phase !== "end" || !humanTurn}
              >
                <Swords className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Turu Bitir
              </button>
            </div>
            {log[0] && (
              <div className="center-log-box relative z-[1] max-w-[95%] sm:max-w-md rounded border border-amber-500/35 bg-black/60 px-2 sm:px-3 py-0.5 sm:py-1 text-center text-[0.58rem] sm:text-[0.72rem] text-parchment shadow line-clamp-2">
                {log[0].text}
              </div>
            )}

            <div ref={modalDomRef} onClickCapture={handleModalClickCapture} className="contents">
              {renderModal()}
            </div>
          </div>
        </div>
        {battleBanner && battleBanner.id !== dismissedBannerId && winner === null && (
          <div
            className="pointer-events-none absolute inset-0 z-[48] flex items-center justify-center p-2 sm:p-4"
            role="status"
            aria-live="polite"
          >
            <div className="battle-banner-in w-full max-w-[min(92%,26rem)]">
              <div className="battle-banner-card pointer-events-auto relative flex flex-col items-center gap-2 rounded-xl px-3 py-3 sm:px-5 sm:py-4 text-center">
                <button
                  type="button"
                  onClick={() => setDismissedBannerId(battleBanner.id)}
                  className="absolute right-2 top-2 rounded-full border border-amber-500/40 bg-black/70 p-1 text-stone-300 hover:border-gold hover:text-white"
                  aria-label="Savaş sonucunu kapat"
                  title="Kapat"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                <span
                  className={`rounded-full border px-2.5 py-0.5 font-display text-[0.6rem] sm:text-[0.68rem] font-bold tracking-widest uppercase ${
                    battleBanner.blockerCardId === "bana-mi-aldin"
                      ? "border-purple-400/80 bg-purple-950/85 text-purple-200"
                      : battleBanner.won
                        ? "border-emerald-400/80 bg-emerald-950/85 text-emerald-200"
                        : "border-rose-400/85 bg-rose-950/85 text-rose-200"
                  }`}
                >
                  {battleBanner.blockerCardId === "bana-mi-aldin"
                    ? "🎭 TAHT GASPI"
                    : battleBanner.won
                      ? "✓ AKIN BAŞARILI"
                      : "✕ AKIN BAŞARISIZ"}
                </span>
                <div className="flex w-full items-center justify-center gap-3 sm:gap-5">
                  <div className={`flex min-w-0 flex-1 flex-col items-center gap-1 transition-opacity ${battleBanner.won ? "opacity-100" : "opacity-65"}`}>
                    <div className="relative">
                      <PlayerAvatar player={{ id: battleBanner.atkId, name: battleBanner.atkName, color: battleBanner.atkColor, avatarId: battleBanner.atkAvatarId }} size="lg" />
                      {battleBanner.won && !battleBanner.blockerCardId && (
                        <Crown className="absolute -right-1.5 -top-1.5 h-4 w-4 fill-gold text-gold drop-shadow" />
                      )}
                    </div>
                    <span className="rounded bg-rose-700/85 px-1.5 py-0.5 text-[0.52rem] font-bold tracking-wider text-rose-100 uppercase">
                      Saldıran
                    </span>
                    <span className="truncate max-w-full font-display text-[0.68rem] sm:text-xs font-bold text-parchment">
                      {battleBanner.atkName}
                    </span>
                  </div>

                  <div className="flex shrink-0 flex-col items-center gap-1">
                    <Swords className="h-5 w-5 sm:h-6 sm:w-6 text-gold animate-pulse" />
                    <span className="rounded border border-amber-500/50 bg-black/80 px-2 py-0.5 font-display text-xs sm:text-sm font-bold text-gold">
                      {battleBanner.scoreText}
                    </span>
                  </div>

                  <div className={`flex min-w-0 flex-1 flex-col items-center gap-1 transition-opacity ${!battleBanner.won ? "opacity-100" : "opacity-65"}`}>
                    <div className="relative">
                      <PlayerAvatar player={{ id: battleBanner.defId, name: battleBanner.defName, color: battleBanner.defColor, avatarId: battleBanner.defAvatarId }} size="lg" />
                      {!battleBanner.won && (
                        <Shield className="absolute -right-1.5 -top-1.5 h-4 w-4 fill-sky-400 text-sky-100 drop-shadow" />
                      )}
                    </div>
                    <span className="rounded bg-sky-700/85 px-1.5 py-0.5 text-[0.52rem] font-bold tracking-wider text-sky-100 uppercase">
                      Savunan
                    </span>
                    <span className="truncate max-w-full font-display text-[0.68rem] sm:text-xs font-bold text-parchment">
                      {battleBanner.defName}
                    </span>
                  </div>
                </div>
                {battleBanner.blockerCardId && cardById(battleBanner.blockerCardId) && (
                  <button
                    type="button"
                    onClick={() => setPreviewCardId(battleBanner.blockerCardId!)}
                    className="flex w-full items-center gap-2 rounded-lg border border-rose-400/55 bg-black/75 px-2.5 py-1.5 text-left transition hover:border-amber-400"
                    title="Kartı büyütmek için dokun"
                  >
                    <CardThumb card={cardById(battleBanner.blockerCardId)!} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[0.6rem] font-bold tracking-wider text-rose-300 uppercase">
                        {battleBanner.blockerName} bu kartı oynadı
                      </div>
                      <div className="truncate font-display text-xs font-bold text-amber-100">
                        {battleBanner.blockerCardName}
                      </div>
                    </div>
                  </button>
                )}
                <div className="border-t border-amber-500/25 pt-1.5 w-full">
                  <div className="font-display text-sm sm:text-base font-bold tracking-wider text-gold drop-shadow">
                    {battleBanner.headline}
                  </div>
                  {battleBanner.subline && (
                    <div className="text-[0.65rem] sm:text-xs text-parchment/85">{battleBanner.subline}</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      </div>

        {(() => {
          const resolveReactActKey = (cid: string): string | null => {
            if (!modal || isViewerOnly || aiPlayers[dockPlayer.id]) return null;
            const seat = dockPlayer.id;
            const acts = mpModalActsRef.current;
            if (modal.kind === "cardReaction" && modal.eligibleRivals.includes(seat)) {
              const k = `react-${seat}-${cid}`;
              return acts[k] ? k : null;
            }
            if (modal.kind === "akinCancelReaction" && modal.cfg.def === seat) {
              const k = `akincancel-${cid}`;
              return acts[k] ? k : null;
            }
            if (modal.kind === "akinLoseReaction" && modal.cfg.def === seat) {
              const k = `akinlose-${cid}`;
              return acts[k] ? k : null;
            }
            if (modal.kind === "spartacusReaction" && modal.holders.includes(seat) && cid === "yeni-spartacus") {
              const k = `spartacus-use-${seat}`;
              return acts[k] ? k : null;
            }
            if (modal.kind === "kutsalIttifakOffer" && modal.holders.includes(seat) && cid === "kutsal-ittifak") {
              const k = `kutsal-use-${seat}`;
              return acts[k] ? k : null;
            }
            if (modal.kind === "bayezidReaction" && modal.eligibleRivals.includes(seat) && cid === "akin-yildirim-bayezid") {
              const k = `bayezid-${seat}`;
              return acts[k] ? k : null;
            }
            if (modal.kind === "kervanReaction") {
              if (cid === "tepki-ipek-yolu" && seat === modal.earner && acts["kervan-ipek"]) return "kervan-ipek";
              if (cid === "eko-kervan-soygunu" && modal.eligibleRivals.includes(seat)) {
                const k = `kervan-take-${seat}`;
                return acts[k] ? k : null;
              }
            }
            if (modal.kind === "duel") {
              const idx = dockPlayer.hand.indexOf(cid);
              if (idx === -1) return null;
              if (seat === modal.cfg.atk && acts[`duel-atk-${idx}`]) return `duel-atk-${idx}`;
              if (seat === modal.cfg.def && acts[`duel-def-${idx}`]) return `duel-def-${idx}`;
              if (seat !== modal.cfg.atk && seat !== modal.cfg.def && acts[`duel-mid-${seat}-${idx}`]) {
                return `duel-mid-${seat}-${idx}`;
              }
            }
            return null;
          };
          const canReactCard = (cid: string) => resolveReactActKey(cid) !== null;
          const handleReactCard = (cid: string) => {
            const key = resolveReactActKey(cid);
            if (!key) return;
            if (mpRole === "guest") sendRemoteAct(`m:${key}`);
            else mpModalActsRef.current[key]?.();
          };
          return (
            <div className="mobile-landscape-dock flex w-full flex-col items-center gap-1">
              {/* Yatay Mobilde Sağ Panelde Aksiyon Butonları & Son Hamle (Sol tahtayı boğmaz) */}
              <div className="mobile-landscape-actions hidden w-full flex-col items-center gap-1">
                <div className="flex flex-wrap items-center justify-center gap-1">
                  <button
                    className="btn-rune px-2 py-1 text-[0.64rem]"
                    onClick={mpRole === "guest" ? () => sendRemoteAct("top:roll") : roll}
                    disabled={phase !== "roll" || !humanTurn}
                  >
                    <Dices className="h-3 w-3" /> Zar At
                  </button>
                  <button
                    className="btn-rune px-2 py-1 text-[0.64rem]"
                    onClick={mpRole === "guest" ? () => sendRemoteAct("top:buyCard") : buyCard}
                    disabled={!canBuyCardNow || !humanTurn}
                  >
                    <Scroll className="h-3 w-3" /> Kart (100)
                  </button>
                  {normalCitiesOwned.length >= 3 && emptyHolyCities.length > 0 && (
                    <button
                      className="btn-rune px-2 py-1 text-[0.64rem]"
                      disabled={!canHolyTradeNow}
                      onClick={() => {
                        if (mpRole === "guest") {
                          sendRemoteAct("top:holyTrade");
                          return;
                        }
                        afterRef.current = phase === "roll" ? "roll" : "end";
                        openModal({
                          kind: "holyTrade",
                          selectedNormal: normalCitiesOwned.length === 3 ? normalCitiesOwned : [],
                          targetHoly: emptyHolyCities.length === 1 ? emptyHolyCities[0] : null,
                        });
                      }}
                    >
                      <Star className="h-3 w-3 text-gold" /> Takas
                    </button>
                  )}
                  <button
                    className="btn-rune btn-blood px-2 py-1 text-[0.64rem]"
                    onClick={mpRole === "guest" ? () => sendRemoteAct("top:endTurn") : endTurn}
                    disabled={phase !== "end" || !humanTurn}
                  >
                    <Swords className="h-3 w-3" /> Bitir
                  </button>
                </div>
                {log[0] && (
                  <div className="w-full truncate rounded border border-amber-500/30 bg-black/60 px-2 py-0.5 text-center text-[0.58rem] text-parchment">
                    {log[0].text}
                  </div>
                )}
              </div>
              <HandDock
                player={dockPlayer}
                handPlayable={dockHandPlayable}
                isReactionWindow={isReactionWindow}
                isSpectator={isViewerOnly}
                isHandHidden={hideDockHand}
                onLeaveSpectate={handleReturnHome}
                canPlay={canPlay}
                canReact={canReactCard}
                onPlayCard={(idx) => {
                  const cid = dockPlayer.hand[idx];
                  if (cid) recordLocalCardPlay(cid);
                  if (mpRole === "guest") sendRemoteAct(`hand:play:${idx}`);
                  else playCard(idx);
                }}
                onReactCard={(cid) => {
                  recordLocalCardPlay(cid);
                  handleReactCard(cid);
                }}
                onDiscardCard={mpRole === "guest" ? (idx) => sendRemoteAct(`hand:discard:${idx}`) : discardFromHand}
                onPreviewCard={setPreviewCardId}
              />
            </div>
          );
        })()}
      </div>

      <PlayerSidebar
        players={players}
        aiPlayers={aiPlayers}
        owners={owners}
        holy={holy}
        turn={turn}
        bankPool={bankPool}
        deckSize={deckSize}
        grave={grave}
        log={log}
        handPlayable={dockHandPlayable}
        canBuyCard={canBuyCardNow && humanTurn}
        onBuyCard={mpRole === "guest" ? () => sendRemoteAct("top:buyCard") : buyCard}
        onPayDebt={mpRole === "guest" ? (di) => sendRemoteAct(`sidebar:payDebt:${di}`) : payDebtEarly}
        onOpenLobby={() => setLobbyOpen(true)}
        isMultiplayer={isMultiplayer}
        roomCode={roomInfo?.code ?? null}
        mySeat={mySeat}
        activeSeats={activeSeats}
        hideAiBadges={isAmbientWatch}
        maskedAiSeats={quickMaskedSeats}
        onOpenCatalog={() => setLocalOverlay("catalog")}
        onOpenGraveyard={() => setLocalOverlay("graveyardView")}
        onPreviewCard={setPreviewCardId}
        mobileOpen={mobileDrawerOpen}
        onCloseMobile={() => setMobileDrawerOpen(false)}
      />

      {holyHudOpen && (
        <>
          <div className="fixed inset-0 z-[80] bg-black/40" onClick={() => setHolyHudOpen(false)} />
          <div
            className="modal-slide fixed inset-x-3 top-14 z-[85] mx-auto max-w-sm rounded-xl border border-amber-400/75 bg-stone-950/95 p-3 shadow-[0_14px_44px_rgba(0,0,0,0.96)] backdrop-blur-md lg:inset-x-auto lg:right-[21.25rem] lg:top-12 lg:w-80"
            role="dialog"
            aria-label="Kutsal Şehirler Özeti"
          >
            <div className="mb-2 flex items-center justify-between border-b border-amber-500/30 pb-1.5">
              <div className="flex items-center gap-1.5 font-display text-xs font-bold tracking-wider text-amber-200 uppercase">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-300" />
                Kutsal Şehirler ({HOLY_WIN_GOAL} Zafer)
              </div>
              <button
                type="button"
                onClick={() => setHolyHudOpen(false)}
                className="press-feedback flex h-7 w-7 items-center justify-center rounded-md border border-stone-700 bg-stone-900 text-stone-300 hover:text-white"
                aria-label="Kutsal Şehir Özetini Kapat"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {players
                .filter((p) => activeSeats[p.id] !== false)
                .map((p) => {
                  const cnt = holy.filter((id) => owners[id]?.owner === p.id).length;
                  return (
                    <span
                      key={p.id}
                      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[0.65rem] ${
                        p.id === mySeat
                          ? "border-amber-400/65 bg-amber-950/60 text-amber-100"
                          : "border-stone-800 bg-stone-900/80 text-stone-300"
                      }`}
                    >
                      <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
                      <span className="font-semibold">{p.name.split(" ")[0]}:</span>
                      <span className="font-bold text-amber-300">{cnt}/{HOLY_WIN_GOAL}</span>
                    </span>
                  );
                })}
            </div>
            <div className="grid max-h-56 grid-cols-1 gap-1.5 overflow-y-auto pr-0.5">
              {holy.map((id) => {
                const cs = owners[id];
                const ownerIdx = cs?.owner ?? null;
                const ownerPl = ownerIdx !== null ? players[ownerIdx] : null;
                return (
                  <div
                    key={id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-stone-800 bg-stone-900/75 px-2.5 py-1.5 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/60"
                        style={{ background: ownerPl ? ownerPl.color : "rgba(120,113,108,0.4)" }}
                      />
                      <span className="truncate font-display font-bold text-amber-100">{boardData[id].name}</span>
                    </div>
                    <span
                      className="shrink-0 text-[0.65rem] font-semibold"
                      style={ownerPl ? { color: ownerPl.color } : undefined}
                    >
                      {ownerPl ? ownerPl.name.split(" ")[0] : "Sahipsiz"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {localOverlay === "catalog" && (
        <CatalogModal onClose={() => setLocalOverlay(null)} />
      )}

      {localOverlay === "graveyardView" && (
        <GraveyardModal
          grave={grave}
          onClose={() => setLocalOverlay(null)}
          onPreviewCard={setPreviewCardId}
        />
      )}

      {showHome && (
        <HomeScreen
          initialName={myPreferredName}
          selectedAvatarId={preferredAvatarId}
          onChangeAvatar={handleChangeAvatar}
          wsUrl={wsUrl}
          onChangeWsUrl={handleChangeWsUrl}
          connected={mpConnected}
          connecting={mpConnecting}
          errorMsg={mpError}
          room={roomInfo}
          mySeat={isMultiplayer ? mpSeat : null}
          publicLobbies={[...publicLobbies, ...ambientLobbies.filter((a) => !retiredAmbientCodes.includes(a.code))]}
          onRefreshLobbies={handleRefreshLobbies}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onSpectateRoom={handleSpectateRoom}
          onQuickMatch={handleQuickMatch}
          onQuickMatchSimulated={handleStartQuickAmbientMatch}
          onToggleAiFill={handleToggleAiFill}
          onShuffleRoomAi={handleShuffleRoomAi}
          onStartMultiplayer={handleStartMultiplayer}
          onLeaveRoom={handleLeaveRoom}
          onStartAiSolo={handleStartAiSolo}
          onStartTutorial={handleStartTutorial}
          onOpenCatalog={() => setLocalOverlay("catalog")}
        />
      )}

      {!showHome && tutorialStep !== null && (() => {
        const tutMe = players[mySeat] ?? players[3];
        const tutOpp = players.find((p) => p.id !== tutMe.id && activeSeats[p.id] !== false) ?? players[0];
        const tutMyHoly = holy.filter((cid) => owners[cid]?.owner === tutMe.id).length;
        const tutMyNormal = cityIds.filter((cid) => !holy.includes(cid) && owners[cid]?.owner === tutMe.id).length;
        const tutOppHoly = holy.filter((cid) => owners[cid]?.owner === tutOpp.id).length;
        return (
          <TutorialCoach
            step={tutorialStep}
            onStepChange={(next) => setTutorialStep(next)}
            onExitToMenu={handleReturnHome}
            onFinishContinue={() => setTutorialStep(null)}
            player={tutMe}
            opponent={tutOpp}
            myHolyCount={tutMyHoly}
            myNormalCount={tutMyNormal}
            oppHolyCount={tutOppHoly}
            phase={phase}
            isMyTurn={humanTurn}
            onPreviewCard={setPreviewCardId}
          />
        );
      })()}

      {lobbyOpen && (
        <LobbyModal
          initialName={myPreferredName}
          selectedAvatarId={preferredAvatarId}
          onChangeAvatar={handleChangeAvatar}
          initialMode={isMultiplayer ? "multi" : "ai"}
          wsUrl={wsUrl}
          onChangeWsUrl={handleChangeWsUrl}
          connected={mpConnected}
          connecting={mpConnecting}
          errorMsg={mpError}
          room={roomInfo}
          mySeat={isMultiplayer ? mpSeat : null}
          publicLobbies={[...publicLobbies, ...ambientLobbies.filter((a) => !retiredAmbientCodes.includes(a.code))]}
          onRefreshLobbies={handleRefreshLobbies}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onSpectateRoom={handleSpectateRoom}
          onToggleAiFill={handleToggleAiFill}
          onShuffleRoomAi={handleShuffleRoomAi}
          onStartMultiplayer={handleStartMultiplayer}
          onLeaveRoom={handleLeaveRoom}
          onStartAiSolo={handleStartAiSolo}
          onReturnHome={handleReturnHome}
          onClose={() => setLobbyOpen(false)}
        />
      )}

      {previewCardId && (
        <CardPreviewModal cardId={previewCardId} onClose={() => setPreviewCardId(null)} />
      )}

      {amEliminated && !stayAsEliminatedViewer && (
        <div className="fixed inset-0 z-[65] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs" role="dialog" aria-modal="true" aria-label="Ordun Tükendi">
          <div className="flex max-w-sm flex-col items-center gap-3 rounded-xl border-2 border-rose-500/80 bg-gradient-to-b from-[#231010] to-[#0b0606] p-5 text-center shadow-[0_0_50px_rgba(0,0,0,0.95)]">
            <h2 className="font-display text-2xl font-bold tracking-wider text-rose-300">ORDUN TÜKENDİ</h2>
            <p className="text-xs leading-relaxed text-parchment/90">
              Askerin sıfıra düştüğü için seferden elendin. Dilersen oyunu izlemeye devam edebilir ya da ana menüye dönebilirsin.
            </p>
            <div className="flex w-full flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => setStayAsEliminatedViewer(true)}
                className="btn-rune w-full py-2 text-xs font-bold"
              >
                👁️ Oyunu İzlemeye Devam Et
              </button>
              <button
                type="button"
                onClick={handleReturnHome}
                className="btn-rune btn-blood w-full py-2 text-xs font-bold"
              >
                Oyundan Ayrıl (Ana Menü)
              </button>
            </div>
          </div>
        </div>
      )}

      {winner !== null && (
        <div className="victory-overlay" role="dialog" aria-modal="true" aria-label="Zafer">
          <div className="victory-panel">
            <Trophy className="h-12 w-12 text-gold" strokeWidth={1.25} />
            <h2 className="font-display text-4xl tracking-[0.2em] text-gold">ZAFER</h2>
            <div className="flex items-center gap-2 font-display text-xl text-parchment">
              <span className="h-4 w-4 rounded-full" style={{ background: players[winner].color }} />
              {players[winner].name}
            </div>
            <p className="max-w-xs text-center text-sm text-muted-foreground">
              {holy.length} Kutsal Şehirden {HOLY_WIN_GOAL} tanesi ele geçirildi:{" "}
              {holy
                .filter((id) => owners[id].owner === winner)
                .map((id) => boardData[id].name)
                .join(", ")}
              .
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {mpRole === "guest" ? (
                <p className="text-xs text-amber-200">Oda kurucusunun yeni sefer başlatması bekleniyor.</p>
              ) : isSpectator ? (
                <p className="text-xs text-amber-200">Bu sefer tamamlandı ve oda kapandı.</p>
              ) : (
                <button className="btn-rune" onClick={() => newGame()}>
                  <Dices className="h-4 w-4" /> Yeni Oyun
                </button>
              )}
              <button type="button" className="btn-rune btn-blood" onClick={handleReturnHome}>
                Ana Menü
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
