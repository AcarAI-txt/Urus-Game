// URUŞ — 36 kareli tahta. İndeks 0..35, SOL ALT köşeden (Er Meydanı) başlayıp SAAT YÖNÜNDE ilerler.
export type SquareType =
  | "baslangic"
  | "sehir"
  | "akin"
  | "kader"
  | "kader2"
  | "tapu"
  | "manipulator"
  | "goc"
  | "kitlik"
  | "kurgan"
  | "kale"
  | "taht";

export interface Square {
  id: number;
  name: string;
  type: SquareType;
}

const raw: [string, SquareType][] = [
  ["Er Meydanı", "baslangic"], // 0
  ["Ötüken", "sehir"], // 1
  ["Ordu-Balık", "sehir"], // 2
  ["Turfan", "sehir"], // 3
  ["Akın", "akin"], // 4
  ["Kaşgar", "sehir"], // 5
  ["Kader", "kader"], // 6
  ["Balasagun", "sehir"], // 7
  ["Semerkant", "sehir"], // 8
  ["Tapu", "tapu"], // 9
  ["Kader +2", "kader2"], // 10
  ["İsfahan", "sehir"], // 11
  ["Merv", "sehir"], // 12
  ["Manipülatör", "manipulator"], // 13
  ["Ahlat", "sehir"], // 14
  ["Kader", "kader"], // 15
  ["Göç", "goc"], // 16
  ["Konya", "sehir"], // 17
  ["Kıtlık", "kitlik"], // 18
  ["Söğüt", "sehir"], // 19
  ["Kader", "kader"], // 20
  ["Bursa", "sehir"], // 21
  ["Kurgan", "kurgan"], // 22
  ["Akın", "akin"], // 23
  ["Belgrad", "sehir"], // 24
  ["Kader +2", "kader2"], // 25
  ["Kale", "kale"], // 26
  ["Viyana", "sehir"], // 27
  ["Kurgan", "kurgan"], // 28
  ["Sivas", "sehir"], // 29
  ["İzmir", "sehir"], // 30
  ["Akın", "akin"], // 31
  ["Taht", "taht"], // 32
  ["İstanbul", "sehir"], // 33
  ["Manipülatör", "manipulator"], // 34
  ["Ankara", "sehir"], // 35
];

export const boardData: Square[] = raw.map(([name, type], id) => ({ id, name, type }));

export const BOARD_SIZE = boardData.length; // 36

/** Grid row/col (1-based). 0 sol alt köşe, saat yönünde: sol kenar ↑, üst kenar →, sağ kenar ↓, alt kenar ←. */
export function squarePosition(i: number): { row: number; col: number } {
  if (i <= 9) return { row: 10 - i, col: 1 };
  if (i <= 18) return { row: 1, col: i - 8 };
  if (i <= 27) return { row: i - 17, col: 10 };
  return { row: 10, col: 37 - i };
}

/** İki kare arasındaki en kısa halka mesafesi (ileri veya geri adım sayısı). */
export function squareDistance(a: number, b: number): number {
  const fwd = (b - a + BOARD_SIZE) % BOARD_SIZE;
  const bwd = (a - b + BOARD_SIZE) % BOARD_SIZE;
  return Math.min(fwd, bwd);
}

export const isCorner = (i: number) => i === 0 || i === 9 || i === 18 || i === 27;

// ---------- Şehirler ----------
export interface CityState {
  owner: number | null;
  taht: boolean;
  kale: boolean;
  kaleBonus: number;
  vebaTurns: number;
  noRentTurns: number;
  destroyed: boolean;
  lastCapturedRound: number | null;
  prevOwner: number | null;
  haltijaProtected: boolean;
  bjornProtected: boolean;
  alamutProtected: boolean;
  corCursed: boolean;
  kacisProtectedTurns: number;
}

export const cityIds: number[] = boardData.filter((s) => s.type === "sehir").map((s) => s.id); // 18 şehir

export const freshOwners = (): Record<number, CityState> =>
  Object.fromEntries(
    cityIds.map((id) => [
      id,
      {
        owner: null,
        taht: false,
        kale: false,
        kaleBonus: 2,
        vebaTurns: 0,
        noRentTurns: 0,
        destroyed: false,
        lastCapturedRound: null,
        prevOwner: null,
        haltijaProtected: false,
        bjornProtected: false,
        alamutProtected: false,
        corCursed: false,
        kacisProtectedTurns: 0,
      },
    ]),
  ) as Record<number, CityState>;

export const HOLY_COUNT = 10;
export const HOLY_WIN_GOAL = 4;

/** 18 şehirden rastgele n tanesi Kutsal Şehir olur. */
export function pickHoly(n = HOLY_COUNT): number[] {
  const pool = [...cityIds];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, n).sort((a, b) => a - b);
}

/** 10 Kutsal Şehirden en az goal (4) tanesine sahip olan oyuncunun id'sini döndürür. */
export function checkWin(owners: Record<number, CityState>, holy: number[], goal = HOLY_WIN_GOAL): number | null {
  if (holy.length === 0) return null;
  const counts = new Map<number, number>();
  for (const id of holy) {
    const st = owners[id];
    if (!st || st.destroyed || st.owner === null) continue;
    const next = (counts.get(st.owner) ?? 0) + 1;
    if (next >= goal) return st.owner;
    counts.set(st.owner, next);
  }
  return null;
}

// ---------- Oyuncular ----------
export interface Debt {
  amount: number;
  turnsLeft: number;
}

export interface Player {
  id: number;
  name: string;
  color: string;
  avatarId?: string;
  aiProfileId?: string;
  soldiers: number;
  hand: string[]; // elindeki kart id'leri (cardsData.ts)
  position: number;
  skipTurns: number;
  frozenByAyaz: boolean;
  debts: Debt[];
  lockedCards: string[]; // Arakne ağına sarılı kart id'leri (1 tur kullanılamaz)
  fermanToken: boolean; // Ölüm Fermanı pulu
  nextAkinBuff: { amount: number; count: number }; // Erlik Han
  discountThisTurn: number; // Büyük İskender (%)
  pazarlikDiscount: number; // Pazarlık (%)
  rollBonus: number; // Zar A tur zar bonusu
  piriReisBuff: boolean; // Piri Reis pusula hakkı
  paraliAskerBuff: boolean; // Paralı Askerler akın bonusu
  kizaganBuff: boolean; // Kızağan'ın Hiddeti
  sahiTopuBuff: boolean; // Şahi Topu (kale yok say)
  brutusTargets: number[]; // Sende mi Brutus (gelecek kira x2)
  pacts: { withPlayer: number; turnsLeft: number }[]; // Ahit antlaşması
  noCardPlayTurns: number; // Neme
  hedefOkBuff: boolean; // Hedef/Ok sonraki zar cezası
  salaryRedirect: { toPlayer: number; turnsLeft: number } | null; // Kan Senetleri maaş haczi
  devsirmeTarget: number | null; // Devşirme Sistemi hedefi (<100 otomatik fetih)
}

const emptyPlayerExtras = {
  skipTurns: 0,
  frozenByAyaz: false,
  debts: [] as Debt[],
  lockedCards: [] as string[],
  fermanToken: false,
  nextAkinBuff: { amount: 0, count: 0 },
  discountThisTurn: 0,
  pazarlikDiscount: 0,
  rollBonus: 0,
  piriReisBuff: false,
  paraliAskerBuff: false,
  kizaganBuff: false,
  sahiTopuBuff: false,
  brutusTargets: [] as number[],
  pacts: [] as { withPlayer: number; turnsLeft: number }[],
  noCardPlayTurns: 0,
  hedefOkBuff: false,
  salaryRedirect: null as { toPlayer: number; turnsLeft: number } | null,
  devsirmeTarget: null as number | null,
};

export const initialPlayers: Player[] = [
  { id: 0, name: "Börü Han", color: "var(--pawn-1)", avatarId: "boru-han", aiProfileId: "boru-han", soldiers: 2500, hand: [], position: 0, ...emptyPlayerExtras },
  { id: 1, name: "Tomris Hatun", color: "var(--pawn-2)", avatarId: "tomris-hatun", aiProfileId: "tomris-hatun", soldiers: 2500, hand: [], position: 0, ...emptyPlayerExtras },
  { id: 2, name: "Alp Er Tunga", color: "var(--pawn-3)", avatarId: "alp-er-tunga", aiProfileId: "alp-er-tunga", soldiers: 2500, hand: [], position: 0, ...emptyPlayerExtras },
  { id: 3, name: "Bilge Kağan", color: "var(--pawn-4)", avatarId: "bilge-kagan", aiProfileId: "bilge-kagan", soldiers: 2500, hand: [], position: 0, ...emptyPlayerExtras },
  { id: 4, name: "Mete Han", color: "var(--pawn-5)", avatarId: "mete-han", aiProfileId: "mete-han", soldiers: 2500, hand: [], position: 0, ...emptyPlayerExtras },
];

export const freshPlayers = (): Player[] =>
  initialPlayers.map((p) => ({
    ...p,
    hand: [],
    debts: [],
    lockedCards: [],
    nextAkinBuff: { amount: 0, count: 0 },
    brutusTargets: [],
    pacts: [],
  }));

export const MAX_HAND = 5;

export const nextSquare = (i: number) => (i + 1) % BOARD_SIZE;
