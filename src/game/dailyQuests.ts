export type DailyQuestId =
  | 'hug_housemates'
  | 'win_match'
  | 'kuya_or_tag'
  | 'arcade_play'
  | 'rescue_or_bonk';

export interface DailyQuestItem {
  id: DailyQuestId;
  title: string;
  subtitle: string;
  target: number;
  progress: number;
  rewardCoins: number;
  claimed: boolean;
}

export interface DailyQuestsState {
  dateKey: string;
  quests: DailyQuestItem[];
}

export const DAILY_QUESTS_STORAGE_KEY = 'pbb-daily-quests-v1';

interface QuestTemplate {
  id: DailyQuestId;
  title: string;
  subtitle: string;
  target: number;
  rewardCoins: number;
}

const QUEST_POOL: QuestTemplate[] = [
  {
    id: 'hug_housemates',
    title: 'Housemate Hugger',
    subtitle: 'Hug 8 housemates in Hug a Housemate',
    target: 8,
    rewardCoins: 30,
  },
  {
    id: 'win_match',
    title: 'Victory Star',
    subtitle: 'Win 1 match in any mode',
    target: 1,
    rewardCoins: 40,
  },
  {
    id: 'kuya_or_tag',
    title: 'Kuya Challenge',
    subtitle: 'Survive Kuya Surprise Events or Tag in Habulan',
    target: 2,
    rewardCoins: 35,
  },
  {
    id: 'arcade_play',
    title: 'Arcade Star',
    subtitle: 'Finish 1 Arm Wrestling, Saga, or Mini-Game round',
    target: 1,
    rewardCoins: 30,
  },
  {
    id: 'rescue_or_bonk',
    title: 'Clutch Hero',
    subtitle: 'Rescue frozen allies or land Jeo mop bonks',
    target: 2,
    rewardCoins: 35,
  },
];

const PHT_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Daily Quests date key in Philippine Time (UTC+8, resets at 12:00 AM PHT)
 * so it matches Ship Voting's midnight PHT reset cycle.
 */
export function getLocalDateKey(now: Date | number = Date.now()): string {
  const ms = typeof now === 'number' ? now : now.getTime();
  const pht = new Date(ms + PHT_OFFSET_MS);
  const y = pht.getUTCFullYear();
  const m = String(pht.getUTCMonth() + 1).padStart(2, '0');
  const d = String(pht.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMsUntilNextDailyQuestReset(nowMs = Date.now()): number {
  const phtMs = nowMs + PHT_OFFSET_MS;
  const elapsedInDay = ((phtMs % DAY_MS) + DAY_MS) % DAY_MS;
  return Math.max(0, DAY_MS - elapsedInDay);
}

export function formatDailyQuestCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function hashDateKey(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildDailyQuestsForDate(dateKey: string): DailyQuestsState {
  const seed = hashDateKey(dateKey);
  const pool = [...QUEST_POOL];
  // Always keep 'win_match' plus 2 deterministically picked quests for variety
  const winTpl = pool.find((q) => q.id === 'win_match')!;
  const others = pool.filter((q) => q.id !== 'win_match');
  const idxA = seed % others.length;
  const firstOther = others[idxA];
  const remaining = others.filter((_, i) => i !== idxA);
  const idxB = Math.floor(seed / 7) % remaining.length;
  const secondOther = remaining[idxB];

  const chosen = [firstOther, secondOther, winTpl];
  return {
    dateKey,
    quests: chosen.map((q) => ({
      ...q,
      progress: 0,
      claimed: false,
    })),
  };
}

export function loadDailyQuestsState(): DailyQuestsState {
  const todayKey = getLocalDateKey();
  try {
    const raw = window.localStorage.getItem(DAILY_QUESTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyQuestsState> | null;
      if (parsed && parsed.dateKey === todayKey && Array.isArray(parsed.quests) && parsed.quests.length > 0) {
        const sanitized: DailyQuestItem[] = parsed.quests
          .map((q) => {
            const tpl = QUEST_POOL.find((t) => t.id === q.id);
            if (!tpl) return null;
            const prog = Math.max(0, Math.min(tpl.target, Number(q.progress) || 0));
            return {
              ...tpl,
              progress: prog,
              claimed: Boolean(q.claimed),
            };
          })
          .filter((item): item is DailyQuestItem => Boolean(item));
        if (sanitized.length === 3) {
          return { dateKey: todayKey, quests: sanitized };
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  const fresh = buildDailyQuestsForDate(todayKey);
  saveDailyQuestsState(fresh);
  return fresh;
}

export function saveDailyQuestsState(state: DailyQuestsState): void {
  try {
    window.localStorage.setItem(DAILY_QUESTS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function recordDailyQuestProgress(
  kind: DailyQuestId,
  amount = 1,
): DailyQuestsState {
  const current = loadDailyQuestsState();
  if (amount <= 0) return current;
  let changed = false;
  const quests = current.quests.map((q) => {
    if (q.id !== kind || q.progress >= q.target) return q;
    changed = true;
    return {
      ...q,
      progress: Math.min(q.target, q.progress + amount),
    };
  });
  if (!changed) return current;
  const next: DailyQuestsState = { ...current, quests };
  saveDailyQuestsState(next);
  return next;
}

export function claimDailyQuest(questId: DailyQuestId): {
  coins: number;
  state: DailyQuestsState;
} {
  const current = loadDailyQuestsState();
  let coins = 0;
  const quests = current.quests.map((q) => {
    if (q.id !== questId || q.claimed || q.progress < q.target) return q;
    coins = q.rewardCoins;
    return { ...q, claimed: true };
  });
  const next: DailyQuestsState = { ...current, quests };
  if (coins > 0) {
    saveDailyQuestsState(next);
  }
  return { coins, state: next };
}

export function getDailyQuestClaimableCount(state: DailyQuestsState): number {
  return state.quests.filter((q) => !q.claimed && q.progress >= q.target).length;
}
