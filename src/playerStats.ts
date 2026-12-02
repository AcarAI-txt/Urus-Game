import { cardById } from "./cardsData";

export interface LocalPlayerStats {
  games: number;
  wins: number;
  holyCaptures: number;
  cardPlays: Record<string, number>;
  categoryPlays: Record<string, number>;
}

const STATS_KEY = "urus_stats_v1";

export function readLocalStats(): LocalPlayerStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return { games: 0, wins: 0, holyCaptures: 0, cardPlays: {}, categoryPlays: {} };
    const parsed = JSON.parse(raw) as Partial<LocalPlayerStats>;
    return {
      games: Number(parsed.games || 0),
      wins: Number(parsed.wins || 0),
      holyCaptures: Number(parsed.holyCaptures || 0),
      cardPlays: parsed.cardPlays && typeof parsed.cardPlays === "object" ? parsed.cardPlays : {},
      categoryPlays: parsed.categoryPlays && typeof parsed.categoryPlays === "object" ? parsed.categoryPlays : {},
    };
  } catch {
    return { games: 0, wins: 0, holyCaptures: 0, cardPlays: {}, categoryPlays: {} };
  }
}

export function recordLocalCardPlay(cardId: string) {
  try {
    const cur = readLocalStats();
    const card = cardById(cardId);
    const nextCardPlays = {
      ...cur.cardPlays,
      [cardId]: (cur.cardPlays[cardId] || 0) + 1,
    };
    const nextCategoryPlays = { ...cur.categoryPlays };
    if (card?.set) {
      nextCategoryPlays[card.set] = (nextCategoryPlays[card.set] || 0) + 1;
    }
    localStorage.setItem(
      STATS_KEY,
      JSON.stringify({
        ...cur,
        cardPlays: nextCardPlays,
        categoryPlays: nextCategoryPlays,
      }),
    );
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

export function getTopFavoriteCard(stats: LocalPlayerStats): { cardId: string; count: number } | null {
  let bestId: string | null = null;
  let bestCount = 0;
  for (const [id, count] of Object.entries(stats.cardPlays)) {
    if (count > bestCount && cardById(id)) {
      bestId = id;
      bestCount = count;
    }
  }
  return bestId ? { cardId: bestId, count: bestCount } : null;
}

export function getTopCardStyle(stats: LocalPlayerStats): { set: string; count: number } | null {
  let bestSet: string | null = null;
  let bestCount = 0;
  for (const [set, count] of Object.entries(stats.categoryPlays)) {
    if (count > bestCount) {
      bestSet = set;
      bestCount = count;
    }
  }
  return bestSet ? { set: bestSet, count: bestCount } : null;
}
