export type RankTierId =
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'platinum'
  | 'diamond'
  | 'grandmaster';

export interface RankTierDefinition {
  id: RankTierId;
  label: string;
  levels: number;
  starsPerLevel: number;
  accent: string;
  secondary: string;
  bg: string;
  border: string;
  text: string;
}

export const RANK_TIERS: RankTierDefinition[] = [
  {
    id: 'bronze',
    label: 'Bronze',
    levels: 5,
    starsPerLevel: 3,
    accent: '#B45309',
    secondary: '#F59E0B',
    bg: '#FEF3C7',
    border: '#92400E',
    text: '#78350F',
  },
  {
    id: 'silver',
    label: 'Silver',
    levels: 5,
    starsPerLevel: 4,
    accent: '#64748B',
    secondary: '#CBD5E1',
    bg: '#F1F5F9',
    border: '#475569',
    text: '#1E293B',
  },
  {
    id: 'gold',
    label: 'Gold',
    levels: 5,
    starsPerLevel: 5,
    accent: '#D97706',
    secondary: '#FDE047',
    bg: '#FEF9C3',
    border: '#B45309',
    text: '#713F12',
  },
  {
    id: 'platinum',
    label: 'Platinum',
    levels: 5,
    starsPerLevel: 5,
    accent: '#0891B2',
    secondary: '#67E8F9',
    bg: '#ECFEFF',
    border: '#0E7490',
    text: '#155E75',
  },
  {
    id: 'diamond',
    label: 'Diamond',
    levels: 5,
    starsPerLevel: 5,
    accent: '#7C3AED',
    secondary: '#C4B5FD',
    bg: '#F5F3FF',
    border: '#5B21B6',
    text: '#3B0764',
  },
  {
    id: 'grandmaster',
    label: 'Grandmaster',
    levels: Infinity,
    starsPerLevel: 1,
    accent: '#DC2626',
    secondary: '#FBBF24',
    bg: '#FEE2E2',
    border: '#991B1B',
    text: '#7F1D1D',
  },
];

// Bronze (15) + Silver (20) + Gold (25) + Platinum (25) + Diamond (25) = 110
export const GRANDMASTER_START_STARS = RANK_TIERS.slice(0, -1).reduce(
  (sum, t) => sum + t.levels * t.starsPerLevel,
  0,
);

export interface RankProgress {
  tier: RankTierDefinition;
  tierIndex: number;
  level: number;
  isGrandmaster: boolean;
  totalStars: number;
  starsInLevel: number;
  starsRequired: number;
  starsToNextRank: number;
  nextLabel: string;
  label: string;
  shortLabel: string;
  progressPct: number;
}

export function getTierStartStars(tierId: RankTierId): number {
  let sum = 0;
  for (const t of RANK_TIERS) {
    if (t.id === tierId) return sum;
    if (Number.isFinite(t.levels)) sum += t.levels * t.starsPerLevel;
  }
  return GRANDMASTER_START_STARS;
}

export function computeRankProgress(rawStars: number): RankProgress {
  const totalStars = Math.max(0, Math.floor(rawStars || 0));
  let remaining = totalStars;

  for (let i = 0; i < RANK_TIERS.length - 1; i++) {
    const tier = RANK_TIERS[i];
    const tierSpan = tier.levels * tier.starsPerLevel;
    if (remaining < tierSpan) {
      const levelIdx = Math.floor(remaining / tier.starsPerLevel);
      const level = levelIdx + 1;
      const starsInLevel = remaining % tier.starsPerLevel;
      const starsToNextRank = tier.starsPerLevel - starsInLevel;
      const nextLabel =
        level < tier.levels
          ? `${tier.label} ${level + 1}`
          : i + 1 < RANK_TIERS.length - 1
            ? `${RANK_TIERS[i + 1].label} 1`
            : 'Grandmaster';

      return {
        tier,
        tierIndex: i,
        level,
        isGrandmaster: false,
        totalStars,
        starsInLevel,
        starsRequired: tier.starsPerLevel,
        starsToNextRank,
        nextLabel,
        label: `${tier.label} ${level}`,
        shortLabel: `${tier.label} ${level}`,
        progressPct: Math.round((starsInLevel / tier.starsPerLevel) * 100),
      };
    }
    remaining -= tierSpan;
  }

  const gmTier = RANK_TIERS[RANK_TIERS.length - 1];
  return {
    tier: gmTier,
    tierIndex: RANK_TIERS.length - 1,
    level: 1,
    isGrandmaster: true,
    totalStars,
    starsInLevel: remaining,
    starsRequired: 1,
    starsToNextRank: 1,
    nextLabel: `Grandmaster x${remaining + 1} ★`,
    label: `Grandmaster x${remaining} ★`,
    shortLabel: `GM x${remaining}`,
    progressPct: 100,
  };
}

// Unified single rank shared across Single Player & Multiplayer (saves DB reads/writes)
export interface RankState {
  stars: number;
}

export const RANK_STORAGE_KEY = 'pbb-house-ranks-v1';

export function createDefaultRankState(): RankState {
  return { stars: 0 };
}

export function loadRankState(): RankState {
  try {
    const raw = localStorage.getItem(RANK_STORAGE_KEY);
    if (!raw) return createDefaultRankState();
    const parsed = JSON.parse(raw) as Partial<
      RankState & { singlePlayerStars?: number; multiplayerStars?: number }
    >;
    if (typeof parsed.stars === 'number' && Number.isFinite(parsed.stars)) {
      return { stars: Math.max(0, Math.floor(parsed.stars)) };
    }
    // Migrate legacy separate SP + MP stars into one unified Rank total
    const legacyTotal =
      (Number(parsed.singlePlayerStars) || 0) + (Number(parsed.multiplayerStars) || 0);
    return { stars: Math.max(0, Math.floor(legacyTotal)) };
  } catch {
    return createDefaultRankState();
  }
}

export function saveRankState(state: RankState): void {
  try {
    localStorage.setItem(RANK_STORAGE_KEY, JSON.stringify({ stars: Math.max(0, Math.floor(state.stars)) }));
  } catch {
    // ignore storage quota errors
  }
}

export function getStarsForHugRound(won: boolean, roundStars: number): number {
  if (!won) return 0;
  return roundStars >= 3 ? 2 : 1;
}

export function getStarsForActivityResult(opts: {
  won: boolean;
  isDraw?: boolean;
  performanceBonus?: boolean;
}): number {
  if (opts.isDraw) return 1;
  if (!opts.won) return 0;
  return opts.performanceBonus ? 2 : 1;
}
