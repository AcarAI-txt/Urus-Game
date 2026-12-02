import { MAX_HAND, squareDistance, type CityState, type Player } from "./boardData";
import { cardById, hasEffect, isAkinCancelCard, isAkinStartCard, type CardDef } from "./cardsData";
import {
  getOwnedCities,
  getOwnCitiesWithout,
  getRivalCities,
  getUnownedCities,
  type DuelConfig,
} from "./gameTypes";

export type AiPersonality = "aggressive" | "defensive" | "schemer";

export interface AiProfile {
  id: number;
  personality: AiPersonality;
  title: string;
  badge: string;
  reserveMin: number;
  holyBuyReserve: number;
  fortifyReserve: number;
  drawCardReserve: number;
  maxCardsPerTurn: number;
  prefersCards: boolean;
}

export const DEFAULT_AI_PLAYERS: Record<number, boolean> = {
  0: true, // Börü Han
  1: true, // Tomris Hatun
  2: true, // Alp Er Tunga
  3: false, // Bilge Kağan (İnsan Oyuncu)
  4: false, // Mete Han (5. Koltuk)
};

export const AI_PROFILES: Record<number, AiProfile> = {
  0: {
    id: 0,
    personality: "aggressive",
    title: "Kurt Akıncısı",
    badge: "Saldırgan",
    reserveMin: 180,
    holyBuyReserve: 50,
    fortifyReserve: 550,
    drawCardReserve: 550,
    maxCardsPerTurn: 3,
    prefersCards: false,
  },
  1: {
    id: 1,
    personality: "defensive",
    title: "Bozkır Kraliçesi",
    badge: "Savunmacı",
    reserveMin: 600,
    holyBuyReserve: 200,
    fortifyReserve: 350,
    drawCardReserve: 450,
    maxCardsPerTurn: 2,
    prefersCards: true,
  },
  2: {
    id: 2,
    personality: "schemer",
    title: "Turan Kurnazı",
    badge: "Entrikacı",
    reserveMin: 350,
    holyBuyReserve: 120,
    fortifyReserve: 480,
    drawCardReserve: 320,
    maxCardsPerTurn: 4,
    prefersCards: true,
  },
  3: {
    id: 3,
    personality: "aggressive",
    title: "Kağan YZ",
    badge: "Dengeli",
    reserveMin: 400,
    holyBuyReserve: 120,
    fortifyReserve: 450,
    drawCardReserve: 420,
    maxCardsPerTurn: 3,
    prefersCards: true,
  },
  4: {
    id: 4,
    personality: "schemer",
    title: "Hun İmparatoru",
    badge: "Yayılmacı",
    reserveMin: 300,
    holyBuyReserve: 100,
    fortifyReserve: 420,
    drawCardReserve: 380,
    maxCardsPerTurn: 3,
    prefersCards: true,
  },
};

export function getAiProfile(id: number): AiProfile {
  return AI_PROFILES[id] ?? AI_PROFILES[0];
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

export function scoreCityToAcquire(sq: number, holy: number[], pos: number, profile: AiProfile): number {
  let score = holy.includes(sq) ? 100 : 30;
  const dist = squareDistance(pos, sq);
  score += Math.max(0, 12 - dist);
  if (profile.personality === "defensive" && holy.includes(sq)) score += 30;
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
  const prof = getAiProfile(actorId);
  if (!pl || pl.soldiers < cost) return false;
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
  const prof = getAiProfile(actorId);
  const pos = players[actorId].position;
  return [...candidates].sort((a, b) => scoreCityToAcquire(b, holy, pos, prof) - scoreCityToAcquire(a, holy, pos, prof))[0];
}

export function pickBestOwnCityToFortify(
  actorId: number,
  kind: "taht" | "kale",
  owners: Record<number, CityState>,
  holy: number[],
): number | null {
  const list = getOwnCitiesWithout(actorId, kind, owners);
  if (list.length === 0) return null;
  return [...list].sort((a, b) => {
    const scoreA = (holy.includes(a) ? 50 : 0) + (owners[a].taht ? 15 : 0) + (owners[a].kale ? 10 : 0);
    const scoreB = (holy.includes(b) ? 50 : 0) + (owners[b].taht ? 15 : 0) + (owners[b].kale ? 10 : 0);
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
  const prof = getAiProfile(actorId);
  const leader = pickLeadingRival(actorId, players, owners, holy);

  const scoreTarget = (sq: number) => {
    const st = owners[sq];
    const owner = st.owner;
    const isHoly = holy.includes(sq);
    let s = isHoly ? 120 : 35;

    if (st.taht) s += prof.personality === "schemer" ? 55 : 25;
    if (st.kale) s -= prof.personality === "defensive" ? 75 : 30;
    if (owner !== null && owner === leader) s += prof.personality === "schemer" ? 70 : 40;
    if (owner !== null && players[owner]?.fermanToken) s += 45;

    const myPact = players[actorId].pacts.some((p) => p.withPlayer === owner);
    if (myPact) s -= 90;

    if (prof.personality === "aggressive" && owner !== null) {
      s += Math.max(0, 2000 - players[owner].soldiers) * 0.02;
    }
    if (prof.personality === "defensive" && !st.kale && !st.taht) {
      s += 45;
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
  const prof = getAiProfile(actorId);

  if (pl.soldiers < 220) return false;
  if (prof.personality === "aggressive") return true;
  if (prof.personality === "schemer") {
    return pl.soldiers >= 350 || targets.some((sq) => holy.includes(sq));
  }
  // Defensive Tomris attacks if strong or sees undefended Holy city
  const hasGoodTarget = targets.some((sq) => !owners[sq].kale && (holy.includes(sq) || pl.soldiers >= 750));
  return hasGoodTarget || pl.soldiers >= 1100;
}

export function cardValueForKeep(cid: string, profile: AiProfile): number {
  const c = cardById(cid);
  if (!c) return 0;
  if (cid === "iptal-x") return 100;
  if (cid === "iptal-red" || cid === "yeni-cerberus" || cid === "savunma-orada-dur") return 90;
  if (isAkinCancelCard(c)) return profile.personality === "defensive" ? 88 : 75;
  if (isAkinStartCard(c)) return profile.personality === "aggressive" ? 86 : 64;
  if (c.set === "Müdahale") return profile.personality === "schemer" ? 78 : 55;
  if (c.set === "Zar A") return 68;
  return 50;
}

export function pickAiDiscardIndex(actorId: number, hand: string[]): number {
  if (hand.length <= 1) return 0;
  const prof = getAiProfile(actorId);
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
  const prof = getAiProfile(actorId);
  if (!pl || pl.hand.length === 0 || pl.noCardPlayTurns > 0) return null;

  const leader = pickLeadingRival(actorId, players, owners, holy);
  let bestIdx: number | null = null;
  let bestPriority = 0;

  pl.hand.forEach((cid, idx) => {
    if (!canPlay(cid, curPhase)) return;
    const c = cardById(cid);
    if (!c) return;
    let priority = 0;

    // Post-win bonus cards (always grab right away in end phase!)
    if (
      (cid === "yeni-parali-askerler" || cid === "yeni-savas-ganimet" || cid === "tepki-ganimet-paylasimi" || cid === "yeni-kizil-tug") &&
      lastWonTurn === actorId
    ) {
      priority = 98;
    } else if (cid === "yeni-oruc-reis" || cid === "tepki-bayulgen-merhameti" || cid === "yeni-ragnar-lothbrok") {
      priority = 95;
    } else if (cid === "eko-kahraman" || cid === "kendi-hibe" || cid === "eko-dugun" || cid === "yeni-kostebek") {
      priority = 88;
    } else if (cid === "yeni-alamut" || cid === "yeni-akin-kacis") {
      priority = getOwnedCities(actorId, owners).length > 0 ? 86 : 0;
    } else if (cid === "yeni-pusu-desen" || cid === "yeni-hedef-ok") {
      priority = 75;
    } else if (cid === "eko-kitlik" || cid === "eko-vergi") {
      priority = pl.soldiers <= players[leader].soldiers ? 62 : 20;
    } else if (cid === "kendi-toy-kurultay") {
      const minS = Math.min(...players.map((p) => p.soldiers));
      priority = pl.soldiers === minS ? 90 : 0;
    } else if (hasEffect(c, "kart_cek") && pl.hand.length <= 3) {
      priority = prof.prefersCards ? 84 : 70;
    } else if (curPhase === "roll") {
      if (cid === "viyana-savunmasi" && pl.soldiers >= 750 && prof.personality === "defensive") priority = 82;
      else if (cid === "yeni-kavim-gocu" && getUnownedCities(owners).some((id) => holy.includes(id))) priority = 86;
      else if (cid === "yeni-piri-reis" && prof.personality === "schemer") priority = 72;
      else if (c.trigger === "sira_bende_zar_oncesi" && !hasEffect(c, "akin_baslat")) {
        priority = prof.personality === "aggressive" ? 76 : 60;
      } else if (cid === "kendi-pazarlik" || cid === "yeni-buyuk-iskender") {
        priority = 74;
      } else if (cid === "kendi-erlik-han" && pl.soldiers >= 1100 && prof.personality === "aggressive") {
        priority = 70;
      }
    } else if (curPhase === "end") {
      if (cid === "eko-napolyon") {
        const hasHolyEmpty = getUnownedCities(owners).some((id) => holy.includes(id));
        if ((hasHolyEmpty && pl.soldiers >= 650) || pl.soldiers >= 950) priority = 85;
      } else if (cid === "ekn-imparatorluk-fermani" && pl.soldiers >= 1200) {
        priority = 78;
      } else if (cid === "eko-iskan") {
        priority = 76;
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
        priority = prof.personality === "schemer" ? 89 : prof.personality === "aggressive" ? 68 : 62;
      } else if (cid === "yeni-rest") {
        priority = prof.personality !== "aggressive" || pl.soldiers < players[leader].soldiers ? 74 : 25;
      } else if (cid === "yeni-cengizhan" && getRivalCities(actorId, owners).length > 0 && pl.soldiers >= 350) {
        priority = prof.personality === "aggressive" ? 84 : 68;
      } else if (cid === "yeni-goklerin-sadik-kanadi" && getRivalCities(actorId, owners).length > 0 && pl.soldiers >= 400) {
        priority = 76;
      } else if (cid === "kendi-ahit" && prof.personality === "defensive") {
        priority = 72;
      } else if (isAkinStartCard(c)) {
        const rivals = getRivalCities(actorId, owners);
        if (rivals.length > 0 && pl.soldiers >= 300) {
          if (prof.personality === "aggressive") priority = 83;
          else if (prof.personality === "schemer") priority = 73;
          else if (
            prof.personality === "defensive" &&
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
  const prof = getAiProfile(actorId);
  if (pl.hand.length >= MAX_HAND) return false;
  if (prof.personality === "schemer") return pl.soldiers >= prof.drawCardReserve && pl.hand.length < 4;
  if (prof.personality === "defensive") return pl.soldiers >= prof.drawCardReserve && pl.hand.length < 4;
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
  const prof = getAiProfile(rid);
  const c = cardById(cardId);
  if (!pl || !c) return null;

  const casterScore = playerThreatScore(caster, players, owners, holy);
  const myScore = playerThreatScore(rid, players, owners, holy);
  const isDangerous = casterScore >= myScore || isAkinStartCard(c) || cardId === "veba" || cardId === "ekn-buyuk-kumpas";

  if (cardId === "kan-sarhosluğu") {
    return pl.soldiers >= 1100 && prof.personality === "defensive" ? "kan-sarhoslugu-800" : null;
  }

  const isZarCard = Boolean(c.effect.some((e) => e.t === "zar" || e.t === "zar_kendi" || e.t === "zar_rakip"));
  if (isZarCard && pl.hand.includes("karanlik-tilsim") && prof.personality !== "aggressive") {
    return "karanlik-tilsim";
  }
  if (isDangerous && pl.hand.includes("celik-ayna") && prof.personality === "schemer") {
    return "celik-ayna";
  }
  if (isDangerous && prof.personality === "defensive") {
    if (pl.hand.includes("iptal-red")) return "iptal-red";
    if (pl.hand.includes("tepki-yasak-ferman")) return "tepki-yasak-ferman";
  }
  if (isDangerous && (isAkinStartCard(c) || cardId === "ekn-buyuk-kumpas") && prof.personality === "schemer") {
    if (pl.hand.includes("iptal-red")) return "iptal-red";
  }
  return null;
}

export function pickAiCancelDefenseCard(
  cfg: DuelConfig,
  uniqueIds: string[],
  owners: Record<number, CityState>,
  holy: number[],
): string | null {
  if (uniqueIds.length === 0) return null;
  const prof = getAiProfile(cfg.def);
  const isHighValue = holy.includes(cfg.sq) || owners[cfg.sq]?.taht;

  // Prefer non-canceling / trap cards or Cerberus if defensive/aggressive, save X for Holy/Taht
  const order =
    prof.personality === "defensive" || isHighValue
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
  return prof.personality === "defensive" || isHighValue ? uniqueIds[0] : null;
}

export function pickAiLoseReactionCard(
  cfg: DuelConfig,
  eligible: string[],
  players: Player[],
  owners: Record<number, CityState>,
  holy: number[],
): string | null {
  if (eligible.length === 0) return null;
  const prof = getAiProfile(cfg.def);
  const isValuable = holy.includes(cfg.sq) || owners[cfg.sq]?.taht || getOwnedCities(cfg.def, owners).length === 1;
  if (!isValuable && prof.personality === "aggressive") return null;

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
): number | null {
  if (duelCards.length === 0) return null;
  const prof = getAiProfile(actor);
  const done = rolls.length === 4;
  const isAtk = actor === cfg.atk;

  // 1. Pre-dice / mid-dice cards
  if (!done) {
    // Flip terrible 1st die with Ceren Taktiği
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
    // Any Zar A boost when aggressive/defensive
    const zarMod = duelCards.find((x) => x.card.set === "Zar A" || x.card.id === "yeni-bukrek");
    if (zarMod && prof.personality !== "defensive") return zarMod.idx;
    return null;
  }

  // 2. Post-dice save / finish cards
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
  const prof = getAiProfile(actor);
  const atkThreat = playerThreatScore(atk, players, owners, holy);
  const defThreat = playerThreatScore(def, players, owners, holy);
  const card = cardById(cardId);
  const isDebuff = Boolean(card && hasEffect(card, "zar_rakip") && !hasEffect(card, "zar_destek"));

  if (cardId === "tepki-truva-ati") {
    // Hurt the bigger threat (or boost underdog)
    if (atkThreat >= defThreat) return { side: "atk", delta: -2 };
    return forbidDefSupport ? { side: "atk", delta: 2 } : { side: "def", delta: 2 };
  }

  if (isDebuff) {
    return atkThreat >= defThreat ? { side: "atk" } : { side: "def" };
  }
  if (prof.personality === "aggressive") {
    return atkThreat <= defThreat || forbidDefSupport ? { side: "atk" } : { side: "def" };
  }
  // Schemer/defensive helps whoever is behind
  return atkThreat < defThreat || forbidDefSupport ? { side: "atk" } : { side: "def" };
}
