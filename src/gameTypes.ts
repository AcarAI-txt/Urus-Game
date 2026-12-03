import { cityIds, squareDistance, type CityState, type Player } from "./boardData";

export type Phase = "roll" | "rolling" | "moving" | "modal" | "end" | "over";

export interface DuelConfig {
  atk: number;
  def: number;
  sq: number;
  kale: boolean;
  kaleBonus: number;
  atkBonus: number;
  defBonus: number;
  defCardLimit: number | null;
  defCardsUsed: number;
  forbidDefDiceCards: boolean;
  forbidDefSupport: boolean;
  forbidRedX: boolean;          // Kanuni Sultan Süleyman, Uzuh, Demir Dağ
  forbidPeaceful: boolean;      // Gök Gürültüsü
  forbidDefAfterDice: boolean;  // Albıs / Defans
  forbidAtkAfterDice?: boolean; // Albıs: saldıran zar sonrası kart oynayamaz
  forbidAtkCards?: boolean;     // Minotaur: saldıran kart oynayamaz
  ignoreTrapCards?: boolean;    // Tulumba: tuzak/yıkım iptal
  ignoreCounterCards?: boolean; // Demir Kazık Stratejisi: kontra kart boşa
  defCounterAkinOnWin?: boolean; // Sultan Alparslan'ın Pususu
  onDefWinAtkPayBank?: number;  // Kör Eden Kum Fırtınası (400)
  onDefLoseAtkPayBank?: number; // Turan Taktiği (300)
  forbidDefClosed: boolean;     // Islıklı Ok
  openDefHand: boolean;         // Gün Han
  reverseWinner: boolean;       // Ters Pusat
  tieWinsAtk: boolean;          // Karabinalar
  repeatOnTie: boolean;         // Saka Sistemi
  doubleDiceLoot: number;       // Yatağan Kılıcı
  noRentOnLoseTurns: number;    // Humbaracılar
  extraRollOnWin: boolean;      // Sipahi
  winBankBonus: number;         // Kadırga, Bumin Kağan, Ayıhılar, Paralı Askerler
  winKeepCityBonus: number;     // Mete Han
  winPunishBoth: number;        // Hükümdar Şu
  winStealSoldiers: number;     // Dracula, Meçkey, Kızağan
  winRichestTribute: number;    // Ubır
  winRansom: number;            // Alp Arslan
  winFreeTaht: boolean;         // Osman Gazi
  winFreeKale: boolean;         // Ergenekon
  winEmptyCity: boolean;        // Gök Tengri'nin Kudreti, Yelbegen
  winReturnToPrevOwner: number; // Enver Paşa
  winAdjacentAttack: boolean;   // Öksökö
  winDiscardChoiceFromDef: number; // Bayanay
  winPargaliEvenChain: boolean; // Pargalı'nın Kibri
  winFarkPerPoint: number;      // Alp Er Tunga (+/- 50 per diff)
  winFetihHalfBank: boolean;    // Savaş Ganimeti
  winPayBankOnTake: number;     // Timur (250)
  stealCardOnWin: number;       // Alpamış
  compensationInsteadOfCity: number; // Kanuni'nin Tuğrası (450)
  noLosePenalty: boolean;       // Tarkan, Tonyukuk, Islıklı Ok, Mehter
  losePenaltyAmount: number;
  losePenaltyToBank: boolean;
  loseRetreatSquares: number;   // Abra (2)
  atkRollMinMaxMode?: "3dropLow" | "2pickHigh" | "2pickLow";
  defRollMinMaxMode?: "2pickHigh" | "2pickLow" | "3pickHigh2";
  defForced12?: boolean;        // Kürşad'ın Yemini
  atkKurtAdam12?: boolean;      // Kurt Adam (çift -> 12)
  defIronWill?: boolean;        // Çelik İrade (fark <= 2 ise savunan kazanır)
  losePenaltyMultiplier?: number; // Hınkır Munkur (ceza x2)
  gumusChecked?: boolean;       // Gümüş Akçe yönlendirme kontrolü
  subedeyStep?: 1 | 2;
  subedeyFirstLost?: boolean;
  subedeyFirstCity?: number;
  canRepeatOnWin?: boolean;     // Kan Sarhoşluğu
  retryCostOnLose?: number;     // Kan Sarhoşluğu (500)
  atillaOptOut?: boolean;       // Atilla
  kurtKapaniBonus?: number;     // Kurt Kapanı
  kanDoluFici?: boolean;        // Kan Dolu Fıçı
  cardId?: string;
}

export interface BattleResultBanner {
  id: number;
  atkId: number;
  atkName: string;
  atkColor: string;
  atkAvatarId?: string;
  defId: number;
  defName: string;
  defColor: string;
  defAvatarId?: string;
  sqName: string;
  won: boolean;
  scoreText: string;
  headline: string;
  subline?: string;
  blockerId?: number;
  blockerName?: string;
  blockerAvatarId?: string;
  blockerCardId?: string;
  blockerCardName?: string;
}

export type DuelModal = {
  kind: "duel";
  cfg: DuelConfig;
  rolls: number[];
  intervenedBy: number[];
  atkRerolled?: boolean;
  defRerolled?: boolean;
  atkFlipped?: boolean;
  defFlipped?: boolean;
  atkPiriReis?: boolean;
  defPiriReis?: boolean;
  piriPendingRoll?: { actor: "atk" | "def"; step: number; val: number };
  cerenPickFor?: "atk" | "def";
  bamsiDice?: number[];
  bamsiPicked?: number[];
  cerberusDice?: number[];
  cerberusPicked?: number[];
  defThreeDiceSource?: "cerberus" | "alparslan";
};

export type WendigoModal = {
  kind: "wendigo";
  cfg: DuelConfig;
  step: number;
  currentActor: "atk" | "def";
  burnedAtk: number;
  burnedDef: number;
};

export type AkinTargetKind =
  | "board"
  | "card"
  | "nearest"
  | "farthest"
  | "lowestSoldiers"
  | "highestSoldiers"
  | "strongCity"
  | "noTaht"
  | "highestRent"
  | "recentCaptured"
  | "subedey2"
  | "bayezid"
  | "adjacent"
  | "kanSarhoslugu"
  | "nonHoly";

export type Modal =
  | { kind: "conquer"; sq: number }
  | { kind: "tapu" }
  | { kind: "kitlik" }
  | { kind: "taht" }
  | { kind: "kale" }
  | { kind: "goc" }
  | { kind: "manip"; a: number | null; b: number | null }
  | { kind: "kurgan" }
  | DuelModal
  | WendigoModal
  | {
      kind: "akinTarget";
      mode: AkinTargetKind;
      actor: number;
      cardIdx?: number;
      cardId?: string;
      excludeCity?: number;
      allowedCities?: number[];
      subedeyFirstLost?: boolean;
    }
  | { kind: "napolyon"; idx: number }
  | { kind: "imparatorluk"; idx: number }
  | { kind: "kavimGocu"; idx: number }
  | { kind: "iskan"; tiedPlayers: number[]; chosenPlayer: number | null; idx: number }
  | { kind: "veba"; idx: number }
  | { kind: "deprem"; idx: number }
  | { kind: "yeniceri"; idx: number }
  | { kind: "kuyu"; idx: number }
  | { kind: "viyana"; idx: number; selected: number[] }
  | { kind: "tahtKavgasiTarget"; idx: number }
  | { kind: "tahtKavgasiPay"; sq: number; owner: number; amount: number }
  | { kind: "pickPlayer"; idx: number; cardId: string; title: string; text: string }
  | { kind: "seytanTakas"; idx: number; ownCity: number | null }
  | { kind: "gokboruTakas"; idx: number; p1: number | null }
  | { kind: "kanDavasi"; idx: number; p1: number | null; p2: number | null; rolls1: number[]; rolls2: number[] }
  | { kind: "salginMove"; idx: number; fromCity: number | null }
  | { kind: "deliDumrul"; idx: number }
  | { kind: "suikast"; idx: number; target: number; targetRolls: number[]; atkRoll: number | null }
  | { kind: "kanKardesligiAsk"; caster: number; target: number }
  | { kind: "geceBaskini"; idx: number; rolls: number[] }
  | { kind: "bolVeYonetSplit"; caster: number; half: number }
  | { kind: "mergenPick"; caster: number; target: number; cardIdx: number }
  | { kind: "ayazAtaPay"; player: number }
  | { kind: "hirtikOffer"; cfg: DuelConfig }
  | { kind: "buminHibe"; cfg: DuelConfig; asked: number[]; currentIdx: number }
  | { kind: "discardPick"; targetPlayer: number; count: number; reason: string }
  | { kind: "handLimit"; player: number; forDraw?: boolean; returnPhase: "roll" | "end" }
  | { kind: "cardReaction"; caster: number; cardId: string; eligibleRivals: number[]; targetHint?: string }
  | { kind: "kervanReaction"; earner: number; eligibleRivals: number[] }
  | { kind: "sahteFermanReaction"; payer: number; creditor: number; amount: number; reason: string }
  | { kind: "akinCancelReaction"; cfg: DuelConfig }
  | { kind: "akinLoseReaction"; cfg: DuelConfig; eligible: string[] }
  | { kind: "golgeOyunlariPick"; cfg: DuelConfig }
  | { kind: "oradaDurPick"; cfg: DuelConfig }
  | { kind: "bayezidReaction"; finisher: number; eligibleRivals: number[] }
  | { kind: "mudahaleSide"; actor: number; cardIdx: number; cardId: string; duel: DuelModal }
  | { kind: "babaYagaPick"; idx: number }
  | { kind: "piriReisChoice"; a: number; b: number; bonus: number }
  | { kind: "ocuFearTest"; duel: DuelModal; cardIdx: number }
  | { kind: "gulyabaniOffer"; duel: DuelModal; cardIdx: number }
  | { kind: "sonSahneOffer"; actor: number }
  | { kind: "rolloOffer"; visitor: number; owner: number; sq: number; cardIdx: number }
  | { kind: "spartacusReaction"; buyer: number; sq: number; cost: number; verb: string; holders: number[] }
  | { kind: "yikilanKibirPick"; def: number; atk: number; cfg: DuelConfig }
  | { kind: "kutsalIttifakOffer"; leader: number; holders: number[] }
  | {
      kind: "gumusAkceRedirect";
      caster: number;
      victim: number;
      cardId: string;
      cardIdx: number;
      kindMode: "player" | "akin";
      duelCfg?: DuelConfig;
      altCities?: number[];
    }
  | { kind: "bayanayPick"; atk: number; def: number; revealedIndices: number[] }
  | { kind: "luraRedirectPick"; cfg: DuelConfig; cardName: string; altCities: number[] }
  | { kind: "holyTrade"; selectedNormal: number[]; targetHoly: number | null }
  | { kind: "alamutPick"; idx: number; mode: "alamut" | "kacis" }
  | { kind: "corPick"; idx: number }
  | { kind: "restPick"; idx: number; p1: number | null }
  | { kind: "akinSqPick"; idx: number }
  | { kind: "milisOffer"; duel: DuelModal; cardIdx: number }
  | { kind: "kiralikOffer"; duel: DuelModal; cardIdx: number; actor: number }
  | { kind: "optionalCardOffer"; actor: number; cardId: string; title: string; text: string }
  | { kind: "graveyardView" }
  | { kind: "catalog" };

export interface LogEntry {
  id: number;
  text: string;
}

export interface StagedCardEntry {
  uid: number;
  cardId: string;
  playerId: number;
  role: "primary" | "reaction";
  status: "entering" | "active" | "toGrave";
  negated?: boolean;
  warPinned?: boolean;
  note?: string;
}

export function defaultDuelConfig(
  atk: number,
  def: number,
  sq: number,
  city: CityState,
  isCard = false,
): DuelConfig {
  return {
    atk,
    def,
    sq,
    kale: city.kale,
    kaleBonus: city.kaleBonus || 2,
    atkBonus: 0,
    defBonus: 0,
    defCardLimit: null,
    defCardsUsed: 0,
    forbidDefDiceCards: false,
    forbidDefSupport: false,
    forbidRedX: false,
    forbidPeaceful: false,
    forbidDefAfterDice: false,
    forbidDefClosed: false,
    openDefHand: false,
    reverseWinner: false,
    tieWinsAtk: false,
    repeatOnTie: false,
    doubleDiceLoot: 0,
    noRentOnLoseTurns: 0,
    extraRollOnWin: false,
    winBankBonus: 0,
    winKeepCityBonus: 0,
    winPunishBoth: 0,
    winStealSoldiers: 0,
    winRichestTribute: 0,
    winRansom: 0,
    winFreeTaht: false,
    winFreeKale: false,
    winEmptyCity: false,
    winReturnToPrevOwner: 0,
    winAdjacentAttack: false,
    winDiscardChoiceFromDef: 0,
    winPargaliEvenChain: false,
    winFarkPerPoint: 0,
    winFetihHalfBank: false,
    winPayBankOnTake: 0,
    stealCardOnWin: 0,
    compensationInsteadOfCity: 0,
    noLosePenalty: false,
    losePenaltyAmount: 200,
    losePenaltyToBank: false,
    loseRetreatSquares: 0,
  };
}

export const isProtectedFromAkin = (c: CityState): boolean =>
  Boolean(c.alamutProtected || c.kacisProtectedTurns > 0);

export const getRivalCities = (pi: number, owners: Record<number, CityState>): number[] =>
  cityIds.filter((id) => !owners[id].destroyed && owners[id].owner !== null && owners[id].owner !== pi);

export const getAttackableRivalCities = (pi: number, owners: Record<number, CityState>): number[] =>
  getRivalCities(pi, owners).filter((id) => !isProtectedFromAkin(owners[id]));

export const getUnownedCities = (owners: Record<number, CityState>): number[] =>
  cityIds.filter((id) => !owners[id].destroyed && owners[id].owner === null);

export const getOwnedCities = (pi: number, owners: Record<number, CityState>): number[] =>
  cityIds.filter((id) => !owners[id].destroyed && owners[id].owner === pi);

export const getOwnCitiesWithout = (pi: number, what: "taht" | "kale", owners: Record<number, CityState>): number[] =>
  cityIds.filter((id) => !owners[id].destroyed && owners[id].owner === pi && !owners[id][what]);

export function findNearestRivalCities(pos: number, pi: number, owners: Record<number, CityState>): number[] {
  const rivals = getAttackableRivalCities(pi, owners);
  if (rivals.length === 0) return [];
  const minD = Math.min(...rivals.map((id) => squareDistance(pos, id)));
  return rivals.filter((id) => squareDistance(pos, id) === minD);
}

export function findFarthestRivalCities(pos: number, pi: number, owners: Record<number, CityState>): number[] {
  const rivals = getAttackableRivalCities(pi, owners);
  if (rivals.length === 0) return [];
  const maxD = Math.max(...rivals.map((id) => squareDistance(pos, id)));
  return rivals.filter((id) => squareDistance(pos, id) === maxD);
}

export function findLowestSoldierRivalCities(
  pi: number,
  players: Player[],
  owners: Record<number, CityState>,
): number[] {
  const rivals = getAttackableRivalCities(pi, owners);
  const rivalIdsWithCities = Array.from(
    new Set(rivals.map((id) => owners[id].owner as number)),
  );
  if (rivalIdsWithCities.length === 0) return [];
  const minSoldiers = Math.min(...rivalIdsWithCities.map((id) => players[id].soldiers));
  const targetOwners = new Set(rivalIdsWithCities.filter((id) => players[id].soldiers === minSoldiers));
  return rivals.filter((id) => targetOwners.has(owners[id].owner as number));
}

export function findHighestSoldierRivalCities(
  pi: number,
  players: Player[],
  owners: Record<number, CityState>,
): number[] {
  const rivals = getAttackableRivalCities(pi, owners);
  const rivalIdsWithCities = Array.from(
    new Set(rivals.map((id) => owners[id].owner as number)),
  );
  if (rivalIdsWithCities.length === 0) return [];
  const maxSoldiers = Math.max(...rivalIdsWithCities.map((id) => players[id].soldiers));
  const targetOwners = new Set(rivalIdsWithCities.filter((id) => players[id].soldiers === maxSoldiers));
  return rivals.filter((id) => targetOwners.has(owners[id].owner as number));
}

export function findStrongRivalCities(pi: number, owners: Record<number, CityState>): number[] {
  return getAttackableRivalCities(pi, owners).filter((id) => owners[id].taht || owners[id].kale);
}

export function findHighestRentRivalCities(pi: number, owners: Record<number, CityState>): number[] {
  const rivals = getAttackableRivalCities(pi, owners);
  if (rivals.length === 0) return [];
  const rent = (id: number) => (owners[id].taht ? 500 : 250);
  const maxR = Math.max(...rivals.map(rent));
  return rivals.filter((id) => rent(id) === maxR);
}

export function findAdjacentRivalCities(sq: number, pi: number, owners: Record<number, CityState>): number[] {
  const idx = cityIds.indexOf(sq);
  const neighbors: number[] = [];
  if (idx > 0) neighbors.push(cityIds[idx - 1]);
  if (idx < cityIds.length - 1) neighbors.push(cityIds[idx + 1]);
  return neighbors.filter((id) => !owners[id].destroyed && owners[id].owner !== null && owners[id].owner !== pi && !isProtectedFromAkin(owners[id]));
}

export function findCheapestOwnedCities(pi: number, owners: Record<number, CityState>): number[] {
  const owned = getOwnedCities(pi, owners);
  if (owned.length === 0) return [];
  const score = (id: number) => (owners[id].taht ? 1 : 0) + (owners[id].kale ? 1 : 0);
  const minScore = Math.min(...owned.map(score));
  return owned.filter((id) => score(id) === minScore);
}

export function findMostValuableOwnedCities(pi: number, owners: Record<number, CityState>): number[] {
  const owned = getOwnedCities(pi, owners);
  if (owned.length === 0) return [];
  const score = (id: number) => (owners[id].taht ? 2 : 0) + (owners[id].kale ? 1 : 0);
  const maxScore = Math.max(...owned.map(score));
  return owned.filter((id) => score(id) === maxScore);
}

export function findLeastCityPlayers(
  players: Player[],
  owners: Record<number, CityState>,
  activeSeats?: Record<number, boolean>,
): number[] {
  const activeList = activeSeats ? players.filter((p) => activeSeats[p.id] !== false) : players;
  const pool = activeList.length > 0 ? activeList : players;
  const counts = pool.map((p) => ({
    id: p.id,
    count: getOwnedCities(p.id, owners).length,
  }));
  const minCount = Math.min(...counts.map((c) => c.count));
  return counts.filter((c) => c.count === minCount).map((c) => c.id);
}
