import type { CityState, Player } from "./boardData";
import type { BattleResultBanner, LogEntry, Modal, Phase, StagedCardEntry } from "./gameTypes";

export type GameMode = "normal" | "ranked";

export interface PublicLobbySummary {
  code: string;
  title?: string;
  hostName: string;
  mode: GameMode;
  isPublic: boolean;
  fillWithAi: boolean;
  playerCount: number;
  maxPlayers: number;
  started?: boolean;
  spectatorCount?: number;
  createdAt: number;
}

export interface RoomSeatInfo {
  seat: number;
  name: string | null;
  avatarId?: string;
  aiName?: string;
  aiAvatarId?: string;
  aiProfileId?: string;
  aiDotColor?: string;
  occupied: boolean;
  online?: boolean;
}

export interface RoomInfo {
  code: string;
  title?: string;
  hostSeat: number;
  mode: GameMode;
  isPublic: boolean;
  fillWithAi: boolean;
  maxPlayers: number;
  started: boolean;
  seats: RoomSeatInfo[];
}

export interface GameRosterEntry {
  seat: number;
  name: string;
  avatarId?: string;
  aiProfileId?: string;
  isAi: boolean;
  active: boolean;
}

export interface GameSnapshot {
  players: Player[];
  owners: Record<number, CityState>;
  holy: number[];
  turn: number;
  round: number;
  bankPool: number;
  phase: Phase;
  modal: Modal | null;
  winner: number | null;
  dice: [number, number];
  rots: { x: number; y: number }[];
  dRot: { x: number; y: number };
  dRolling: boolean;
  log: LogEntry[];
  deckSize: number;
  grave: string[];
  lastRollSum: number;
  korKinState: { target: number; caster: number } | null;
  boughtCardThisTurn: boolean;
  clashActive: boolean;
  stagedCards: StagedCardEntry[];
  flashSq: number | null;
  aiPlayers: Record<number, boolean>;
  activeSeats: Record<number, boolean>;
  turnSeconds?: number;
  turnTimerPaused?: boolean;
  akinTimerSec?: number | null;
  battleBanner?: BattleResultBanner | null;
  mode?: GameMode;
}

const CUSTOM_WS_KEY = "urus_custom_ws_url_v1";

export function saveCustomWsUrl(url: string): void {
  try {
    const trimmed = url.trim();
    if (!trimmed) localStorage.removeItem(CUSTOM_WS_KEY);
    else localStorage.setItem(CUSTOM_WS_KEY, trimmed);
  } catch {
    // ignore storage quota
  }
}

export function getDefaultWsUrl(): string {
  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem(CUSTOM_WS_KEY);
      if (saved && (saved.startsWith("ws://") || saved.startsWith("wss://"))) {
        return saved;
      }
    } catch {
      // ignore
    }
  }
  const envUrl = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_MP_SERVER_URL;
  if (envUrl) return envUrl;
  if (typeof window === "undefined") return "ws://localhost:3001/ws";
  // Capacitor Android/iOS icinde dogrudan kalici Railway canli sunucusuna baglan
  const isCapacitorNative =
    window.location.protocol === "capacitor:" ||
    (window.location.hostname === "localhost" && window.location.port === "");
  if (isCapacitorNative) {
    return "wss://urus-server-production.up.railway.app/ws";
  }
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}/ws`;
}
