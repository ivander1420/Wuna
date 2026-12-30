// Safe localStorage persistence for WUNA cultural game records & progress.

export interface GameStats {
  kaghatiBest: number;
  catchBest: number;
  bhetaBest: number;
  scrambleBest: number;
  memoryBestMoves: number; // 0 means not completed yet
  visualBest: number;
  storiesCompleted: string[];
}

const STATS_KEY = 'wuna_game_stats_v2';

const DEFAULT_STATS: GameStats = {
  kaghatiBest: 0,
  catchBest: 0,
  bhetaBest: 0,
  scrambleBest: 0,
  memoryBestMoves: 0,
  visualBest: 0,
  storiesCompleted: [],
};

export function loadGameStats(): GameStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<GameStats>) : {};
    const legacyKaghati = Number(localStorage.getItem('wuna_kaghati_best') || 0);
    return {
      kaghatiBest: Math.max(
        Number(parsed.kaghatiBest) || 0,
        Number.isFinite(legacyKaghati) ? legacyKaghati : 0
      ),
      catchBest: Number(parsed.catchBest) || 0,
      bhetaBest: Number(parsed.bhetaBest) || 0,
      scrambleBest: Number(parsed.scrambleBest) || 0,
      memoryBestMoves: Number(parsed.memoryBestMoves) || 0,
      visualBest: Number(parsed.visualBest) || 0,
      storiesCompleted: Array.isArray(parsed.storiesCompleted)
        ? parsed.storiesCompleted.filter((x): x is string => typeof x === 'string')
        : [],
    };
  } catch {
    return {...DEFAULT_STATS};
  }
}

export function saveGameStats(next: GameStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(next));
    localStorage.setItem('wuna_kaghati_best', String(next.kaghatiBest));
  } catch {
    // ignore storage errors
  }
}

export function updateHighScore(
  key: 'kaghatiBest' | 'catchBest' | 'bhetaBest' | 'scrambleBest' | 'visualBest',
  value: number
): {stats: GameStats; isNewRecord: boolean} {
  const current = loadGameStats();
  const safeVal = Math.max(0, Math.floor(value));
  const isNewRecord = safeVal > current[key];
  const updated: GameStats = {
    ...current,
    [key]: isNewRecord ? safeVal : current[key],
  };
  if (isNewRecord) saveGameStats(updated);
  return {stats: updated, isNewRecord};
}

export function updateBestMoves(moves: number): {stats: GameStats; isNewRecord: boolean} {
  const current = loadGameStats();
  const safeMoves = Math.max(1, Math.floor(moves));
  const isNewRecord = current.memoryBestMoves === 0 || safeMoves < current.memoryBestMoves;
  const updated: GameStats = {
    ...current,
    memoryBestMoves: isNewRecord ? safeMoves : current.memoryBestMoves,
  };
  if (isNewRecord) saveGameStats(updated);
  return {stats: updated, isNewRecord};
}

export function markStoryCompleted(storyId: string): GameStats {
  const current = loadGameStats();
  if (current.storiesCompleted.includes(storyId)) return current;
  const updated: GameStats = {
    ...current,
    storiesCompleted: [...current.storiesCompleted, storyId],
  };
  saveGameStats(updated);
  return updated;
}
