export type MatchHistoryMode =
  | 'Hug (Ronnie)'
  | 'Hug (Jeo)'
  | 'Tag / Habulan'
  | 'Pasa-Picha'
  | 'Donut Dama'
  | 'Arm Wrestling'
  | 'Housemate Saga'
  | 'Jigsaw Puzzle'
  | 'Bangka Sea Race'
  | 'Bangka Infinite'
  | 'Multiplayer';

export interface MatchHistoryEntry {
  id: string;
  mode: MatchHistoryMode;
  won: boolean;
  isDraw?: boolean;
  starDelta: number;
  shieldSaved?: boolean;
  streakBonus?: boolean;
  coinsEarned: number;
  detail?: string;
  timestampMs: number;
}

export const MATCH_HISTORY_STORAGE_KEY = 'pbb-match-history-v1';
const MAX_MATCH_HISTORY = 10;

export function loadMatchHistory(): MatchHistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(MATCH_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is MatchHistoryEntry => {
        if (!item || typeof item !== 'object') return false;
        const r = item as Partial<MatchHistoryEntry>;
        return (
          typeof r.id === 'string' &&
          typeof r.mode === 'string' &&
          typeof r.won === 'boolean' &&
          typeof r.starDelta === 'number' &&
          typeof r.coinsEarned === 'number' &&
          typeof r.timestampMs === 'number'
        );
      })
      .slice(0, MAX_MATCH_HISTORY);
  } catch {
    return [];
  }
}

export function appendMatchHistory(
  prev: MatchHistoryEntry[],
  entry: Omit<MatchHistoryEntry, 'id' | 'timestampMs'>,
): MatchHistoryEntry[] {
  const nextEntry: MatchHistoryEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestampMs: Date.now(),
  };
  const updated = [nextEntry, ...prev].slice(0, MAX_MATCH_HISTORY);
  try {
    window.localStorage.setItem(MATCH_HISTORY_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota errors
  }
  return updated;
}

export function formatMatchRelativeTime(timestampMs: number, nowMs = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 45) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}
