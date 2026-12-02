import { MAX_HAND, squareDistance, type CityState, type Player } from "./boardData";
import { cardById, hasEffect, isAkinCancelCard, isAkinStartCard, type CardDef } from "./cardsData";
import {
  getOwnedCities,
  getOwnCitiesWithout,
  getRivalCities,
  getUnownedCities,
  type DuelConfig,
} from "./gameTypes";

export type AiDoctrine =
  | "ultra_aggressive"
  | "machiavellian"
  | "staller"
  | "bankruptor"
  | "clueless"
  | "otk_hoarder"
  | "master_strategist"
  | "fortress_master";

export type AiPersonality = "aggressive" | "defensive" | "schemer";

export interface AiProfile {
  id: string;
  avatarId: string;
  name: string;
  doctrine: AiDoctrine;
  personality: AiPersonality;
  title: string;
  badge: string;
  description: string;
  reserveMin: number;
  holyBuyReserve: number;
  fortifyReserve: number;
  drawCardReserve: number;
  maxCardsPerTurn: number;
  prefersCards: boolean;
}

export const DOCTRINE_COLORS: Record<AiDoctrine, { colorName: string; dotColor: string; colorClass: string }> = {
  ultra_aggressive: { colorName: "Kızıl", dotColor: "#ef4444", colorClass: "border-rose-500/70 bg-rose-950/65 text-rose-200" },
  machiavellian: { colorName: "Mor", dotColor: "#a855f7", colorClass: "border-purple-500/70 bg-purple-950/65 text-purple-200" },
  staller: { colorName: "Kehribar", dotColor: "#f59e0b", colorClass: "border-amber-500/70 bg-amber-950/65 text-amber-200" },
  bankruptor: { colorName: "Turuncu", dotColor: "#f97316", colorClass: "border-orange-500/70 bg-orange-950/65 text-orange-200" },
  clueless: { colorName: "Gri", dotColor: "#9ca3af", colorClass: "border-stone-500/70 bg-stone-800/80 text-stone-200" },
  otk_hoarder: { colorName: "Yakut", dotColor: "#e11d48", colorClass: "border-red-500/70 bg-red-950/65 text-red-200" },
  master_strategist: { colorName: "Camgöbeği", dotColor: "#06b6d4", colorClass: "border-cyan-500/70 bg-cyan-950/65 text-cyan-200" },
  fortress_master: { colorName: "Zümrüt", dotColor: "#10b981", colorClass: "border-emerald-500/70 bg-emerald-950/65 text-emerald-200" },
};

// Geriye dönük uyumluluk için yalnızca renk adı ve stili döner (strateji metni gizlenir)
export const DOCTRINE_LABELS = DOCTRINE_COLORS;

export const DEFAULT_AI_PLAYERS: Record<number, boolean> = {
  0: true,
  1: true,
  2: true,
  3: false,
  4: true,
};

function makeProfile(
  id: string,
  name: string,
  doctrine: AiDoctrine,
  title: string,
  badge: string,
  description: string,
  overrides?: Partial<AiProfile>,
): AiProfile {
  const defaults: Record<AiDoctrine, Omit<AiProfile, "id" | "avatarId" | "name" | "doctrine" | "title" | "badge" | "description">> = {
    ultra_aggressive: {
      personality: "aggressive",
      reserveMin: 140,
      holyBuyReserve: 40,
      fortifyReserve: 620,
      drawCardReserve: 520,
      maxCardsPerTurn: 4,
      prefersCards: false,
    },
    machiavellian: {
      personality: "schemer",
      reserveMin: 340,
      holyBuyReserve: 110,
      fortifyReserve: 500,
      drawCardReserve: 300,
      maxCardsPerTurn: 5,
      prefersCards: true,
    },
    staller: {
      personality: "defensive",
      reserveMin: 460,
      holyBuyReserve: 140,
      fortifyReserve: 360,
      drawCardReserve: 340,
      maxCardsPerTurn: 4,
      prefersCards: true,
    },
    bankruptor: {
      personality: "aggressive",
      reserveMin: 260,
      holyBuyReserve: 120,
      fortifyReserve: 520,
      drawCardReserve: 360,
      maxCardsPerTurn: 4,
      prefersCards: true,
    },
    clueless: {
      personality: "aggressive",
      reserveMin: 90,
      holyBuyReserve: 90,
      fortifyReserve: 250,
      drawCardReserve: 700,
      maxCardsPerTurn: 1,
      prefersCards: false,
    },
    otk_hoarder: {
      personality: "schemer",
      reserveMin: 420,
      holyBuyReserve: 150,
      fortifyReserve: 550,
      drawCardReserve: 240,
      maxCardsPerTurn: 5,
      prefersCards: true,
    },
    master_strategist: {
      personality: "schemer",
      reserveMin: 380,
      holyBuyReserve: 80,
      fortifyReserve: 390,
      drawCardReserve: 310,
      maxCardsPerTurn: 4,
      prefersCards: true,
    },
    fortress_master: {
      personality: "defensive",
      reserveMin: 640,
      holyBuyReserve: 180,
      fortifyReserve: 280,
      drawCardReserve: 420,
      maxCardsPerTurn: 3,
      prefersCards: true,
    },
  };

  return {
    id,
    avatarId: id,
    name,
    doctrine,
    title,
    badge,
    description,
    ...defaults[doctrine],
    ...overrides,
  };
}

/**
 * En az 30 (36 adet) özgün Türk savaşçı/lider Yapay Zeka profili.
 */
export const AI_ROSTER: AiProfile[] = [
  makeProfile("boru-han", "Börü Han", "ultra_aggressive", "Kurt Akıncısı", "Çok Saldırgan", "Nefessiz akın yapar, düşük askerle bile şehirlere saldırır."),
  makeProfile("tomris-hatun", "Tomris Hatun", "fortress_master", "Bozkır Kraliçesi", "Savunma Hakimi", "Kale, Taht ve savunma tuzaklarıyla geçit vermez duvar kurar."),
  makeProfile("alp-er-tunga", "Alp Er Tunga", "machiavellian", "Turan Kurnazı", "Makyevelist", "Kumpas, suikast, ihanet ve sahte fermanla rakipleri birbirine düşürür."),
  makeProfile("bilge-kagan", "Bilge Kağan", "master_strategist", "Orhun Bilgesi", "Üstün Stratejist", "Kutsal şehir ekonomisi ve olasılık hesabıyla hatasız zafere yürür."),
  makeProfile("mete-han", "Mete Han", "otk_hoarder", "Tümenbaşı", "Tekde Bitirici", "Elinde akın ve zar kartlarını biriktirip tek turda art arda saldırır."),
  makeProfile("kursad", "Kürşad", "ultra_aggressive", "40 Çeri'nin Başbuğu", "Çok Saldırgan", "Kale dinlemeden her akın fırsatında en güçlü şehre yürür."),
  makeProfile("atilla-han", "Atilla Han", "ultra_aggressive", "Tanrının Kırbacı", "Çok Saldırgan", "Kasasını düşünmeden sürekli akın ve yıkım kartlarıyla baskı kurar."),
  makeProfile("timur-han", "Emir Timur", "ultra_aggressive", "Sahibkıran", "Çok Saldırgan", "Büyük ordularla rakiplerin kutsal şehirlerini ardı ardına ezer."),
  makeProfile("sultan-alparslan", "Sultan Alparslan", "ultra_aggressive", "Malazgirt Fatihi", "Çok Saldırgan", "Akın ve pusu kartlarını çekinmeden açarak bozkırı fetheder."),
  makeProfile("oruc-reis", "Oruç Reis", "ultra_aggressive", "Kızıl Sakal", "Çok Saldırgan", "Ganimet ve yüksek zar kartlarıyla riskli düellolara atılır."),
  makeProfile("deli-dumrul", "Deli Dumrul", "ultra_aggressive", "Köprü Beyi", "Gözü Kara", "Kim olduğuna bakmadan önündeki her hedefe kafa atar."),
  makeProfile("balamir-han", "Balamir Han", "bankruptor", "Kavim Sürücüsü", "İflas Avcısı", "Seçtiği bir rakibi sıfırlayana kadar tüm vergi ve baskınları ona yükler."),
  makeProfile("vezir-tonyukuk", "Vezir Tonyukuk", "machiavellian", "Bilge Siyasetçi", "Makyevelist", "Tepki zinciri, ayna ve kumpas kartlarını ölümcül anda kullanır."),
  makeProfile("nizamulmulk", "Nizamülmülk", "machiavellian", "Siyasetname", "Makyevelist", "İhanet, sabotaj ve lider devirme kartlarıyla masayı yönetir."),
  makeProfile("fatih-sultan-mehmed", "Fatih Sultan Mehmed", "machiavellian", "Ebül Feth", "Makyevelist", "Şahi Topu ve stratejik kumpaslarla kale savunmalarını parçalar."),
  makeProfile("yildirim-bayezid", "Yıldırım Bayezid", "machiavellian", "Yıldırım", "Makyevelist", "Hızlı akın manevraları ve ani kart oyunlarıyla rakipleri şaşırtır."),
  makeProfile("piri-reis", "Piri Reis", "staller", "Bahrî Stratejist", "Oyun Uzatıcı", "Lider 3 kutsal şehre yaklaştığında oyunu kilitleyip süreyi uzatır."),
  makeProfile("tugrul-bey", "Tuğrul Bey", "staller", "Selçuklu Sultanı", "Oyun Uzatıcı", "Veba, kıtlık ve savunma kartlarıyla kimsenin erken bitirmesine izin vermez."),
  makeProfile("teoman-han", "Teoman Han", "staller", "İlk Hun Tanhusu", "Oyun Uzatıcı", "Sürekli şehir koruma ve iptal kartlarıyla masadaki dengeyi uzatır."),
  makeProfile("enver-pasa", "Enver Paşa", "staller", "Türkistan Serdarı", "Oyun Uzatıcı", "Öne çıkan rakiplerin şehirlerini iade edip bozarak zaferi geciktirir."),
  makeProfile("yavuz-sultan-selim", "Yavuz Sultan Selim", "bankruptor", "Hazine Hakimi", "İflas Avcısı", "Zayıf veya hedef seçtiği tek bir kağanı iflasa sürüklemeye odaklanır."),
  makeProfile("hukumdar-su", "Hükümdar Şu", "bankruptor", "Saka Hükümdarı", "İflas Avcısı", "Harç, fidye ve kan senetleriyle hedefindeki oyuncunun kasasını kurutur."),
  makeProfile("gun-han", "Gün Han", "bankruptor", "Oğuz Töre Beyi", "İflas Avcısı", "Gözüne kestirdiği rakibin askerlerini ve şehirlerini sistematik eritir."),
  makeProfile("caka-bey", "Çaka Bey", "clueless", "Toy Kaptan", "Acemi", "Oyunu yeni öğreniyor; rastgele şehirler alır ve bazen güçlü kartları kaçırır."),
  makeProfile("tarkan", "Tarkan", "clueless", "Acemi Akıncı", "Acemi", "Düşünmeden kale basar, avantajlı akınlardan bazen çekinir."),
  makeProfile("salur-kazan", "Salur Kazan", "clueless", "Toy Bey", "Acemi", "Kartonların zamanlamasını karıştırır, karambole hamle yapar."),
  makeProfile("bumin-kagan", "Bumin Kağan", "clueless", "Çaylak Kurucu", "Acemi", "Kutsal şehirleri bazen gözden kaçırıp normal karelere harcar."),
  makeProfile("kanuni-sultan-suleyman", "Kanuni S. Süleyman", "otk_hoarder", "Cihan Hükümdarı", "Tekde Bitirici", "Elinde akın kartlarını biriktirip altın vuruş turunu bekler."),
  makeProfile("alpamis", "Alpâmış Han", "otk_hoarder", "Kongırat Alpı", "Tekde Bitirici", "Başta sessizce asker ve kart yığar, son vuruşta ardı ardına saldırır."),
  makeProfile("bamsi-beyrek", "Bamsı Beyrek", "otk_hoarder", "Boz Ayıgırlı", "Tekde Bitirici", "Elini akın kartlarıyla doldurup rakip savunmasızken tek seferde bitirir."),
  makeProfile("sultan-baybars", "Sultan Baybars", "master_strategist", "Ayn Calut Galibi", "Üstün Stratejist", "Düello olasılıklarını tartarak en kârlı kutsal şehir hamlesini seçer."),
  makeProfile("barbaros-hayreddin", "Barbaros Hayreddin", "master_strategist", "Kaptan-ı Derya", "Üstün Stratejist", "Ekonomi, kart çekişi ve akın zamanlamasını ustaca dengeler."),
  makeProfile("kilic-arslan", "II. Kılıç Arslan", "master_strategist", "Miryokefalon Beyi", "Üstün Stratejist", "Tuzak ve zar avantajlarını hesaplayıp zayıf kaleleri avlar."),
  makeProfile("osman-gazi", "Osman Gazi", "fortress_master", "Kayı Boyu Beyi", "Savunma Hakimi", "Her şehrine kale ve taht kurarak güvenli imparatorluk büyütür."),
  makeProfile("mimar-sinan", "Mimar Sinan", "fortress_master", "Başmimar", "Savunma Hakimi", "Tüm şehirlerini kalelerle donatıp rakiplere kira tuzağı kurar."),
  makeProfile("seyit-onbasi", "Seyit Onbaşı", "fortress_master", "Boğaz Muhafızı", "Savunma Hakimi", "Son kalesine kadar asla pes etmez, ağır savunma kartları saklar."),
];

export const AI_PROFILE_BY_ID: Record<string, AiProfile> = Object.fromEntries(AI_ROSTER.map((p) => [p.id, p]));

export const SEAT_DEFAULT_PROFILE_IDS = ["boru-han", "tomris-hatun", "alp-er-tunga", "bilge-kagan", "mete-han"];

export function pickRandomAiProfiles(count: number, excludeIds: string[] = []): AiProfile[] {
  const excluded = new Set(excludeIds);
  const pool = AI_ROSTER.filter((p) => !excluded.has(p.id));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

export function getAiProfile(actor: number | Pick<Player, "id" | "aiProfileId">): AiProfile {
  if (typeof actor === "number") {
    const defaultId = SEAT_DEFAULT_PROFILE_IDS[actor] ?? AI_ROSTER[actor % AI_ROSTER.length].id;
    return AI_PROFILE_BY_ID[defaultId] ?? AI_ROSTER[0];
  }
  if (actor.aiProfileId && AI_PROFILE_BY_ID[actor.aiProfileId]) {
    return AI_PROFILE_BY_ID[actor.aiProfileId];
  }
  const defaultId = SEAT_DEFAULT_PROFILE_IDS[actor.id] ?? AI_ROSTER[actor.id % AI_ROSTER.length].id;
  return AI_PROFILE_BY_ID[defaultId] ?? AI_ROSTER[0];
}

export function playerThreatScore(pid: number, players: Player[], owners: Record<number, CityState>, holy: number[]): number {
  const holyCount = holy.filter((id) => owners[id]?.owner === pid && !owners[id]?.destroyed).length;
  const cityCount = getOwnedCities(pid, owners).length;
  return holyCount * 1000 + cityCount * 220 + (players[pid]?.soldiers ?? 0) * 0.25;
}

export function pickLeadingRival(
  actorId: number,
  players: Player[],
  owners: Record<number, CityState>,
  holy: number[],
): number {
  const rivals = players.filter((p) => p.id !== actorId);
  rivals.sort((a, b) => playerThreatScore(b.id, players, owners, holy) - playerThreatScore(a.id, players, owners, holy));
  return rivals[0]?.id ?? ((actorId + 1) % players.length);
}

/** İflas Avcısı için tek bir kurban belirler (en kırılgan / en az askeri kalan aktif rakip). */
function pickBankruptVictim(actorId: number, players: Player[], owners: Record<number, CityState>): number | null {
  const candidates = players.filter((p) => p.id !== actorId && p.soldiers > 0);
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => {
    const netA = a.soldiers + getOwnedCities(a.id, owners).length * 260;
    const netB = b.soldiers + getOwnedCities(b.id, owners).length * 260;
    return netA - netB;
  });
  return candidates[0].id;
}

function isOtkReady(pl: Player, prof: AiProfile, players: Player[], owners: Record<number, CityState>, holy: number[]): boolean {
  if (prof.doctrine !== "otk_hoarder") return true;
  const akinCount = pl.hand.filter((cid) => {
    const c = cardById(cid);
    return Boolean(c && isAkinStartCard(c));
  }).length;
  const myHoly = holy.filter((id) => owners[id]?.owner === pl.id).length;
  const leaderHoly = Math.max(...players.filter((p) => p.id !== pl.id).map((p) => holy.filter((id) => owners[id]?.owner === p.id).length), 0);
  return akinCount >= 2 || (akinCount >= 1 && pl.soldiers >= 1350 && pl.hand.length >= 4) || myHoly >= 3 || leaderHoly >= 3;
}

export function scoreCityToAcquire(sq: number, holy: number[], pos: number, profile: AiProfile): number {
  if (profile.doctrine === "clueless") {
    return (holy.includes(sq) ? 20 : 40) + Math.floor(Math.random() * 60);
  }
  let score = holy.includes(sq) ? 105 : 28;
  const dist = squareDistance(pos, sq);
  score += Math.max(0, 12 - dist);
  if (profile.doctrine === "fortress_master" || profile.doctrine === "staller") score += holy.includes(sq) ? 35 : 5;
  if (profile.doctrine === "master_strategist") score += holy.includes(sq) ? 45 : 0;
  return score;
}

export function shouldAiAcquireCity(
  actorId: number,
  sq: number,
  cost: number,
  players: Player[],
  holy: number[],
): boolean {
  const pl = players[actorId];
  const prof = getAiProfile(pl ?? actorId);
  if (!pl || pl.soldiers < cost) return false;
  if (prof.doctrine === "clueless") {
    return pl.soldiers - cost >= prof.reserveMin && Math.random() > 0.25;
  }
  const minAfter = holy.includes(sq) ? prof.holyBuyReserve : prof.reserveMin;
  return pl.soldiers - cost >= minAfter;
}

export function pickBestEmptyCity(
  actorId: number,
  candidates: number[],
  players: Player[],
  holy: number[],
): number | null {
  if (candidates.length === 0) return null;
  const pl = players[actorId];
  const prof = getAiProfile(pl ?? actorId);
  const pos = pl.position;
  return [...candidates].sort((a, b) => scoreCityToAcquire(b, holy, pos, prof) - scoreCityToAcquire(a, holy, pos, prof))[0];
}

export function pickBestOwnCityToFortify(
  actorId: number,
  kind: "taht" | "kale",
  owners: Record<number, CityState>,
  holy: number[],
  players?: Player[],
): number | null {
  const list = getOwnCitiesWithout(actorId, kind, owners);
  if (list.length === 0) return null;
  const prof = getAiProfile(players?.[actorId] ?? actorId);
  if (prof.doctrine === "clueless") {
    return list[Math.floor(Math.random() * list.length)];
  }
  return [...list].sort((a, b) => {
    const scoreA = (holy.includes(a) ? 60 : 0) + (owners[a].taht ? 18 : 0) + (owners[a].kale ? 12 : 0);
    const scoreB = (holy.includes(b) ? 60 : 0) + (owners[b].taht ? 18 : 0) + (owners[b].kale ? 12 : 0);
    return scoreB - scoreA;
  })[0];
}

export function pickBestAttackTarget(
  actorId: number,
  targets: number[],
  owners: Record<number, CityState>,
  players: Player[],
  holy: number[],
): number {
  const prof = getAiProfile(players[actorId] ?? actorId);
  if (prof.doctrine === "clueless") {
    return targets[Math.floor(Math.random() * targets.length)];
  }
  const leader = pickLeadingRival(actorId, players, owners, holy);
  const bankruptVictim = prof.doctrine === "bankruptor" ? pickBankruptVictim(actorId, players, owners) : null;

  const scoreTarget = (sq: number) => {
    const st = owners[sq];
    const owner = st.owner;
    const isHoly = holy.includes(sq);
    let s = isHoly ? 125 : 32;

    if (st.taht) s += prof.doctrine === "machiavellian" ? 65 : 25;
    if (st.kale) {
      if (prof.doctrine === "master_strategist" || prof.doctrine === "fortress_master") s -= 85;
      else if (prof.doctrine === "ultra_aggressive") s -= 10;
      else s -= 35;
    }
    if (owner !== null && owner === leader) {
      s += prof.doctrine === "staller" ? 130 : prof.doctrine === "machiavellian" ? 75 : 42;
    }
    if (bankruptVictim !== null && owner === bankruptVictim) {
      s += 150;
    }
    if (owner !== null && players[owner]?.fermanToken) s += 55;

    const myPact = players[actorId].pacts.some((p) => p.withPlayer === owner);
    if (myPact) s -= 95;

    if (prof.doctrine === "ultra_aggressive" && owner !== null) {
      s += Math.max(0, 2200 - players[owner].soldiers) * 0.03;
    }
    if ((prof.doctrine === "fortress_master" || prof.doctrine === "master_strategist") && !st.kale && !st.taht) {
      s += 55;
    }
    return s;
  };

  return [...targets].sort((a, b) => scoreTarget(b) - scoreTarget(a))[0];
}

export function shouldAiAttackBoardSquare(
  actorId: number,
  owners: Record<number, CityState>,
  players: Player[],
  holy: number[],
): boolean {
  const targets = getRivalCities(actorId, owners);
  if (targets.length === 0) return false;
  const pl = players[actorId];
  const prof = getAiProfile(pl ?? actorId);

  if (pl.soldiers < 180) return false;
  if (prof.doctrine === "clueless") return Math.random() < 0.5;
  if (prof.doctrine === "ultra_aggressive" || prof.doctrine === "bankruptor") return true;
  if (prof.doctrine === "machiavellian") return pl.soldiers >= 320 || targets.some((sq) => holy.includes(sq));
  if (prof.doctrine === "staller") {
    const leader = pickLeadingRival(actorId, players, owners, holy);
    const leaderHoly = holy.filter((id) => owners[id]?.owner === leader).length;
    return leaderHoly >= 2 || pl.soldiers >= 650;
  }
  if (prof.doctrine === "otk_hoarder") {
    return isOtkReady(pl, prof, players, owners, holy) || targets.some((sq) => holy.includes(sq) && !owners[sq].kale && pl.soldiers >= 600);
  }
  const hasGoodTarget = targets.some((sq) => !owners[sq].kale && (holy.includes(sq) || pl.soldiers >= 700));
  return hasGoodTarget || pl.soldiers >= 1050;
}

export function cardValueForKeep(cid: string, profile: AiProfile): number {
  const c = cardById(cid);
  if (!c) return 0;
  if (profile.doctrine === "clueless") return 40 + (c.name.length % 20);
  if (cid === "iptal-x") return profile.doctrine === "staller" || profile.doctrine === "fortress_master" ? 110 : 100;
  if (cid === "iptal-red" || cid === "yeni-cerberus" || cid === "savunma-orada-dur") {
    return profile.doctrine === "fortress_master" || profile.doctrine === "staller" ? 105 : 90;
  }
  if (isAkinCancelCard(c)) return profile.doctrine === "fortress_master" || profile.doctrine === "staller" ? 96 : 74;
  if (isAkinStartCard(c)) {
    if (profile.doctrine === "otk_hoarder") return 115;
    if (profile.doctrine === "ultra_aggressive") return 95;
    return 66;
  }
  if (c.set === "Müdahale") return profile.doctrine === "machiavellian" ? 84 : 58;
  if (c.set === "Zar A") return profile.doctrine === "otk_hoarder" || profile.doctrine === "master_strategist" ? 82 : 68;
  return 50;
}

export function pickAiDiscardIndex(actorId: number, hand: string[], player?: Player): number {
  if (hand.length <= 1) return 0;
  const prof = getAiProfile(player ?? actorId);
  if (prof.doctrine === "clueless") return Math.floor(Math.random() * hand.length);
  let bestIdx = 0;
  let minVal = Infinity;
  hand.forEach((cid, i) => {
    const val = cardValueForKeep(cid, prof);
    if (val < minVal) {
      minVal = val;
      bestIdx = i;
    }
  });
  return bestIdx;
}

export function pickAiTurnCard(
  actorId: number,
  curPhase: "roll" | "end",
  players: Player[],
  owners: Record<number, CityState>,
  holy: number[],
  canPlay: (cid: string, phaseOverride?: "roll" | "end") => boolean,
  lastWonTurn: number | null,
): number | null {
  const pl = players[actorId];
  const prof = getAiProfile(pl ?? actorId);
  if (!pl || pl.hand.length === 0 || pl.noCardPlayTurns > 0) return null;

  if (prof.doctrine === "clueless" && Math.random() < 0.35) {
    const playable = pl.hand.map((cid, idx) => ({ cid, idx })).filter((x) => canPlay(x.cid, curPhase));
    return playable.length > 0 ? playable[Math.floor(Math.random() * playable.length)].idx : null;
  }

  const leader = pickLeadingRival(actorId, players, owners, holy);
  const otkUnleashed = isOtkReady(pl, prof, players, owners, holy);
  let bestIdx: number | null = null;
  let bestPriority = 0;

  pl.hand.forEach((cid, idx) => {
    if (!canPlay(cid, curPhase)) return;
    const c = cardById(cid);
    if (!c) return;
    let priority = 0;

    if (
      (cid === "yeni-parali-askerler" || cid === "yeni-savas-ganimet" || cid === "tepki-ganimet-paylasimi" || cid === "yeni-kizil-tug") &&
      lastWonTurn === actorId
    ) {
      priority = 99;
    } else if (cid === "yeni-oruc-reis" || cid === "tepki-bayulgen-merhameti" || cid === "yeni-ragnar-lothbrok") {
      priority = 95;
    } else if (cid === "eko-kahraman" || cid === "kendi-hibe" || cid === "eko-dugun" || cid === "yeni-kostebek") {
      priority = prof.doctrine === "master_strategist" ? 93 : 88;
    } else if (cid === "yeni-alamut" || cid === "yeni-akin-kacis") {
      priority = getOwnedCities(actorId, owners).length > 0 ? (prof.doctrine === "fortress_master" ? 96 : 84) : 0;
    } else if (cid === "yeni-pusu-desen" || cid === "yeni-hedef-ok") {
      priority = prof.doctrine === "machiavellian" ? 86 : 75;
    } else if (cid === "eko-kitlik" || cid === "eko-vergi") {
      priority = prof.doctrine === "bankruptor" || prof.doctrine === "staller" || pl.soldiers <= players[leader].soldiers ? 80 : 24;
    } else if (cid === "kendi-toy-kurultay") {
      const minS = Math.min(...players.map((p) => p.soldiers));
      priority = pl.soldiers === minS ? 92 : 0;
    } else if (hasEffect(c, "kart_cek") && pl.hand.length <= (prof.doctrine === "otk_hoarder" ? 4 : 3)) {
      priority = prof.doctrine === "otk_hoarder" ? 92 : prof.prefersCards ? 85 : 70;
    } else if (curPhase === "roll") {
      if (cid === "viyana-savunmasi" && pl.soldiers >= 700 && (prof.doctrine === "fortress_master" || prof.doctrine === "staller")) priority = 90;
      else if (cid === "yeni-kavim-gocu" && getUnownedCities(owners).some((id) => holy.includes(id))) priority = 89;
      else if (cid === "yeni-piri-reis" && (prof.doctrine === "machiavellian" || prof.doctrine === "master_strategist")) priority = 76;
      else if (c.trigger === "sira_bende_zar_oncesi" && !hasEffect(c, "akin_baslat")) {
        priority = prof.doctrine === "ultra_aggressive" ? 78 : 62;
      } else if (cid === "kendi-pazarlik" || cid === "yeni-buyuk-iskender") {
        priority = 76;
      } else if (cid === "kendi-erlik-han" && pl.soldiers >= 1000 && (prof.doctrine === "ultra_aggressive" || otkUnleashed)) {
        priority = 80;
      }
    } else if (curPhase === "end") {
      if (cid === "eko-napolyon") {
        const hasHolyEmpty = getUnownedCities(owners).some((id) => holy.includes(id));
        if ((hasHolyEmpty && pl.soldiers >= 650) || pl.soldiers >= 950) priority = 87;
      } else if (cid === "ekn-imparatorluk-fermani" && pl.soldiers >= 1150) {
        priority = 82;
      } else if (cid === "eko-iskan") {
        priority = prof.doctrine === "master_strategist" ? 86 : 76;
      } else if (
        cid === "veba" ||
        cid === "yeni-cor" ||
        cid === "kendi-kuyu-zehirlenmesi" ||
        cid === "kendi-yenicer-isyani" ||
        cid === "kendi-deprem" ||
        cid === "taht-kavgasi" ||
        cid === "kara-kis-dondur" ||
        cid === "yeni-ayaz-ata" ||
        cid === "kendi-saman-ongorusu" ||
        cid === "kendi-biat-et" ||
        cid === "kendi-bozkir-firtinasi" ||
        cid === "kendi-olum-fermani" ||
        cid === "yeni-floki" ||
        cid === "yeni-arakne" ||
        cid === "etki-devsirme" ||
        cid === "tepki-mergen-oku" ||
        cid === "ekn-buyuk-kumpas" ||
        cid === "kendi-suikast"
      ) {
        if (prof.doctrine === "machiavellian" || prof.doctrine === "bankruptor" || prof.doctrine === "staller") priority = 91;
        else priority = 68;
      } else if (cid === "yeni-rest") {
        priority = prof.doctrine !== "ultra_aggressive" || pl.soldiers < players[leader].soldiers ? 76 : 25;
      } else if (cid === "yeni-cengizhan" && getRivalCities(actorId, owners).length > 0 && pl.soldiers >= 300) {
        if (prof.doctrine === "otk_hoarder" && !otkUnleashed) priority = 0;
        else priority = prof.doctrine === "ultra_aggressive" ? 90 : 78;
      } else if (cid === "yeni-goklerin-sadik-kanadi" && getRivalCities(actorId, owners).length > 0 && pl.soldiers >= 360) {
        if (prof.doctrine === "otk_hoarder" && !otkUnleashed) priority = 0;
        else priority = 80;
      } else if (cid === "kendi-ahit" && (prof.doctrine === "fortress_master" || prof.doctrine === "staller")) {
        priority = 78;
      } else if (isAkinStartCard(c)) {
        const rivals = getRivalCities(actorId, owners);
        if (rivals.length > 0 && pl.soldiers >= 260) {
          if (prof.doctrine === "otk_hoarder") {
            priority = otkUnleashed ? 94 : 0; // Tekde bitirici hazır değilse akın kartını sakla!
          } else if (prof.doctrine === "ultra_aggressive" || prof.doctrine === "bankruptor") {
            priority = 90;
          } else if (prof.doctrine === "machiavellian" || prof.doctrine === "master_strategist") {
            priority = 78;
          } else if (prof.doctrine === "staller") {
            const leaderHoly = holy.filter((id) => owners[id]?.owner === leader).length;
            priority = leaderHoly >= 2 ? 86 : 45;
          } else if (
            prof.doctrine === "fortress_master" &&
            (pl.soldiers >= 950 || rivals.some((sq) => holy.includes(sq) && !owners[sq].kale))
          ) {
            priority = 66;
          }
        }
      }
    }

    if (priority > bestPriority) {
      bestPriority = priority;
      bestIdx = idx;
    }
  });

  return bestIdx;
}

export function shouldAiBuyCard(actorId: number, players: Player[], canBuyCard: boolean): boolean {
  if (!canBuyCard) return false;
  const pl = players[actorId];
  const prof = getAiProfile(pl ?? actorId);
  if (pl.hand.length >= MAX_HAND) return false;
  if (prof.doctrine === "clueless") return pl.soldiers >= 900 && Math.random() < 0.3;
  if (prof.doctrine === "otk_hoarder") return pl.soldiers >= prof.drawCardReserve && pl.hand.length < MAX_HAND;
  if (prof.personality === "schemer" || prof.personality === "defensive") {
    return pl.soldiers >= prof.drawCardReserve && pl.hand.length < 4;
  }
  return pl.soldiers >= prof.drawCardReserve && pl.hand.length < 3;
}

export function pickAiCounterReaction(
  rid: number,
  caster: number,
  cardId: string,
  players: Player[],
  owners: Record<number, CityState>,
  holy: number[],
): "iptal-red" | "iptal-x" | "tepki-yasak-ferman" | "celik-ayna" | "karanlik-tilsim" | "kan-sarhoslugu-800" | null {
  const pl = players[rid];
  const prof = getAiProfile(pl ?? rid);
  const c = cardById(cardId);
  if (!pl || !c) return null;

  if (prof.doctrine === "clueless") return null;

  const casterScore = playerThreatScore(caster, players, owners, holy);
  const myScore = playerThreatScore(rid, players, owners, holy);
  const casterHoly = holy.filter((id) => owners[id]?.owner === caster).length;
  const isDangerous =
    casterScore >= myScore ||
    casterHoly >= 3 ||
    isAkinStartCard(c) ||
    cardId === "veba" ||
    cardId === "ekn-buyuk-kumpas";

  if (cardId === "kan-sarhosluğu") {
    return pl.soldiers >= 1050 && (prof.doctrine === "fortress_master" || prof.doctrine === "staller")
      ? "kan-sarhoslugu-800"
      : null;
  }

  const isZarCard = Boolean(c.effect.some((e) => e.t === "zar" || e.t === "zar_kendi" || e.t === "zar_rakip"));
  if (isZarCard && pl.hand.includes("karanlik-tilsim") && prof.doctrine !== "ultra_aggressive") {
    return "karanlik-tilsim";
  }
  if (isDangerous && pl.hand.includes("celik-ayna") && (prof.doctrine === "machiavellian" || prof.doctrine === "master_strategist")) {
    return "celik-ayna";
  }
  if (isDangerous && (prof.doctrine === "fortress_master" || prof.doctrine === "staller")) {
    if (pl.hand.includes("iptal-red")) return "iptal-red";
    if (pl.hand.includes("tepki-yasak-ferman")) return "tepki-yasak-ferman";
    if (casterHoly >= 3 && pl.hand.includes("iptal-x")) return "iptal-x";
  }
  if (isDangerous && (isAkinStartCard(c) || cardId === "ekn-buyuk-kumpas") && prof.doctrine === "machiavellian") {
    if (pl.hand.includes("iptal-red")) return "iptal-red";
  }
  return null;
}

export function pickAiCancelDefenseCard(
  cfg: DuelConfig,
  uniqueIds: string[],
  owners: Record<number, CityState>,
  holy: number[],
  players?: Player[],
): string | null {
  if (uniqueIds.length === 0) return null;
  const prof = getAiProfile(players?.[cfg.def] ?? cfg.def);
  if (prof.doctrine === "clueless") {
    return Math.random() < 0.45 ? uniqueIds[0] : null;
  }
  const isHighValue = holy.includes(cfg.sq) || owners[cfg.sq]?.taht;

  const order =
    prof.doctrine === "fortress_master" || prof.doctrine === "staller" || isHighValue
      ? [
          "yeni-elbis-han",
          "tepki-seyit-onbasi",
          "yeni-cerberus",
          "savunma-kurt-kapani",
          "yeni-lura",
          "tepki-arcura-kahkahasi",
          "tepki-fitne-atesi",
          "iptal-red",
          "iptal-bilgenin-ogudu",
          "iptal-saman-gozu",
          "yeni-turan-taktigi",
          "savunma-plevne-ruhu",
          "iptal-x",
        ]
      : [
          "savunma-kurt-kapani",
          "yeni-cerberus",
          "yeni-lura",
          "yeni-turan-taktigi",
          "iptal-red",
          "iptal-bilgenin-ogudu",
        ];

  for (const cid of order) {
    if (uniqueIds.includes(cid)) return cid;
  }
  return prof.doctrine === "fortress_master" || prof.doctrine === "staller" || isHighValue ? uniqueIds[0] : null;
}

export function pickAiLoseReactionCard(
  cfg: DuelConfig,
  eligible: string[],
  players: Player[],
  owners: Record<number, CityState>,
  holy: number[],
): string | null {
  if (eligible.length === 0) return null;
  const prof = getAiProfile(players[cfg.def] ?? cfg.def);
  if (prof.doctrine === "clueless" && Math.random() < 0.5) return null;
  const isValuable = holy.includes(cfg.sq) || owners[cfg.sq]?.taht || getOwnedCities(cfg.def, owners).length === 1;
  if (!isValuable && prof.doctrine === "ultra_aggressive") return null;

  const pref = [
    "etki-umay-ana",
    "yeni-ya-istiklal",
    "yeni-bilge-kagan-ogudu",
    "savunma-lagertha",
    "yeni-bigfoot",
    "etki-ricat",
    "ekn-golge-oyunlari",
    "savunma-orada-dur",
    "savunma-yakip-yikma",
  ];
  for (const cid of pref) {
    if (eligible.includes(cid)) {
      if (cid === "savunma-orada-dur" && players[cfg.def].soldiers < 300) continue;
      return cid;
    }
  }
  return eligible[0];
}

export function pickAiDuelCardIndex(
  actor: number,
  duelCards: { cid: string; idx: number; card: CardDef }[],
  cfg: DuelConfig,
  rolls: number[],
  aTot: number,
  dTot: number,
  won: boolean,
  players?: Player[],
): number | null {
  if (duelCards.length === 0) return null;
  const prof = getAiProfile(players?.[actor] ?? actor);
  if (prof.doctrine === "clueless" && Math.random() < 0.45) return null;

  const done = rolls.length === 4;
  const isAtk = actor === cfg.atk;

  if (!done) {
    const ceren = duelCards.find((x) => x.cid === "yeni-ceren-taktigi");
    if (ceren) {
      const firstDie = isAtk ? rolls[0] : rolls[1];
      if (firstDie !== undefined && (cfg.reverseWinner ? firstDie >= 5 : firstDie <= 2)) {
        return ceren.idx;
      }
    }
    const prio = isAtk
      ? ["yeni-cengizhan", "yeni-sahi-topu", "yeni-lagimcilar", "yeni-bamsi-beyrek", "yeni-piri-reis", "yeni-ayihilar", "ekn-gok-tengri-kudreti", "yeni-surele"]
      : ["yeni-cerberus", "yeni-alparslan-pususu", "yeni-minotaur", "yeni-hinkir-munkur", "yeni-milis-kuvvetleri", "yeni-albis", "yeni-demirkiynak", "yeni-gulyabani", "yeni-yuvha", "yeni-piri-reis"];
    for (const pid of prio) {
      const found = duelCards.find((x) => x.cid === pid);
      if (found) return found.idx;
    }
    const zarMod = duelCards.find((x) => x.card.set === "Zar A" || x.card.id === "yeni-bukrek");
    if (zarMod && prof.doctrine !== "fortress_master") return zarMod.idx;
    return null;
  }

  const actorLosing = isAtk ? !won : won;
  if (actorLosing) {
    const saveOrder = isAtk
      ? ["yeni-kurt-adam", "yeni-ceren-taktigi", "yeni-tugrul-bey", "tepki-ters-pusat", "yeni-sahmeran", "etki-timur-fil"]
      : ["yeni-celik-irade", "savunma-mohac-tuzagi", "yeni-ceren-taktigi", "yeni-tugrul-bey", "tepki-ters-pusat", "yeni-sahmeran"];
    for (const sid of saveOrder) {
      const found = duelCards.find((x) => x.cid === sid);
      if (found) {
        if (sid === "tepki-ters-pusat" && (cfg.reverseWinner ? aTot < dTot : aTot === dTot)) continue;
        return found.idx;
      }
    }
    const postBoost = duelCards.find((x) => x.card.olay === "zar_sonrasi" && x.cid !== "yeni-yagma-ve-talan" && x.cid !== "yeni-meckey");
    if (postBoost) return postBoost.idx;
  } else if (isAtk && won) {
    const meckey = duelCards.find((x) => x.cid === "yeni-meckey");
    if (meckey) return meckey.idx;
  }

  return null;
}

export function pickAiMudahaleChoice(
  actor: number,
  cardId: string,
  atk: number,
  def: number,
  forbidDefSupport: boolean,
  players: Player[],
  owners: Record<number, CityState>,
  holy: number[],
): { side: "atk" | "def"; delta?: number } {
  const prof = getAiProfile(players[actor] ?? actor);
  if (prof.doctrine === "clueless") {
    return forbidDefSupport ? { side: "atk", delta: 1 } : { side: Math.random() < 0.5 ? "atk" : "def", delta: 2 };
  }
  const atkThreat = playerThreatScore(atk, players, owners, holy);
  const defThreat = playerThreatScore(def, players, owners, holy);
  const card = cardById(cardId);
  const isDebuff = Boolean(card && hasEffect(card, "zar_rakip") && !hasEffect(card, "zar_destek"));

  if (cardId === "tepki-truva-ati") {
    if (atkThreat >= defThreat) return { side: "atk", delta: -2 };
    return forbidDefSupport ? { side: "atk", delta: 2 } : { side: "def", delta: 2 };
  }

  if (isDebuff) {
    return atkThreat >= defThreat ? { side: "atk" } : { side: "def" };
  }
  if (prof.doctrine === "ultra_aggressive" || prof.doctrine === "bankruptor") {
    return atkThreat <= defThreat || forbidDefSupport ? { side: "atk" } : { side: "def" };
  }
  return atkThreat < defThreat || forbidDefSupport ? { side: "atk" } : { side: "def" };
}
