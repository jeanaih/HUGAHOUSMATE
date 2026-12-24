import type { User } from 'firebase/auth';
import {
  Donut,
  Globe,
  Hand,
  Heart,
  Pencil,
  Pizza,
  RefreshCw,
  Sparkles,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { fetchGlobalLeaderboard, type CloudPlayerProfile } from '../lib/firebase';
import { ACHIEVEMENT_TRACKS } from '../game/config';
import type { CustomCharacterConfig } from '../game/customCharacter';
import { computeRankProgress } from '../game/rank';
import { BadgeCrest } from './BadgeCrest';
import { buildPlayableCastList, CastAvatar } from './CastAvatar';
import { RankTierIcon } from './RankBadgeCard';

type LeaderboardMetric =
  | 'totalStarsEarned'
  | 'wins'
  | 'totalHugs'
  | 'gehleeHugs'
  | 'pizzaDeliveries'
  | 'donutCaptures'
  | 'bonksLanded';

interface LeaderboardModalProps {
  open: boolean;
  user: User | null;
  localUid: string;
  authLoading: boolean;
  cloudProfile: CloudPlayerProfile | null;
  localName: string;
  /** Current synced Rank Stars (from rankState.stars) */
  rankWins?: number;
  favoriteCharacter?: string;
  equippedSkins: Record<string, string>;
  customCharacters?: CustomCharacterConfig[];
  onClose: () => void;
  onOpenProfile?: () => void;
  onGoogleSignIn: () => void;
}

function getRowMetricValue(row: CloudPlayerProfile, metric: LeaderboardMetric): number {
  switch (metric) {
    case 'totalStarsEarned':
      return row.totalStarsEarned ?? 0;
    case 'wins':
      return row.wins ?? 0;
    case 'totalHugs':
      return row.totalHugs ?? 0;
    case 'gehleeHugs':
      return row.gehleeHugs ?? 0;
    case 'pizzaDeliveries':
      return row.pizzaDeliveries ?? 0;
    case 'donutCaptures':
      return row.donutCaptures ?? 0;
    case 'bonksLanded':
      return row.bonksLanded ?? 0;
  }
}

export function LeaderboardModal({
  open,
  user,
  localUid,
  authLoading,
  cloudProfile,
  localName,
  rankWins,
  favoriteCharacter = 'ronnie',
  equippedSkins,
  customCharacters = [],
  onClose,
  onOpenProfile,
  onGoogleSignIn,
}: LeaderboardModalProps) {
  const [lbMetric, setLbMetric] = useState<LeaderboardMetric>('totalStarsEarned');
  const [leaderboard, setLeaderboard] = useState<CloudPlayerProfile[]>([]);
  const [lbLoading, setLbLoading] = useState<boolean>(false);
  const [inspectedProfile, setInspectedProfile] = useState<CloudPlayerProfile | null>(null);

  const playableCast = buildPlayableCastList(customCharacters);

  const loadLeaderboard = useCallback(
    async (metric: LeaderboardMetric, forceRefresh = false) => {
      if (!user) {
        setLeaderboard([]);
        return;
      }
      setLbLoading(true);
      try {
        const rows = await fetchGlobalLeaderboard(metric, 20, forceRefresh);
        setLeaderboard(rows);
      } catch {
        setLeaderboard([]);
      } finally {
        setLbLoading(false);
      }
    },
    [user],
  );

  useEffect(() => {
    if (open && user) {
      void loadLeaderboard(lbMetric);
    } else if (open) {
      setLeaderboard([]);
    }
  }, [open, user, lbMetric, loadLeaderboard]);

  if (!open) return null;

  const callerUid = user?.uid || localUid;
  const callerIdx = leaderboard.findIndex((r) => r.uid === callerUid);
  const callerRankLabel = callerIdx >= 0 ? `#${callerIdx + 1}` : 'Top 20+';
  const callerRow = callerIdx >= 0 ? leaderboard[callerIdx] : null;
  const callerDisplayName =
    callerRow?.displayName || cloudProfile?.displayName || localName || 'Housemate';
  const callerChar =
    callerRow?.favoriteCharacter ||
    cloudProfile?.favoriteCharacter ||
    favoriteCharacter ||
    'ronnie';
  const callerSkins = callerRow?.equippedSkins || equippedSkins;

  // Separate Competitive Rank Stars from Total Wins so -1 ★ losses & +2 ★ wins stay accurate
  const callerStars = rankWins ?? callerRow?.totalStarsEarned ?? cloudProfile?.totalStarsEarned ?? 0;
  const callerTotalWins = callerRow?.wins ?? cloudProfile?.wins ?? 0;
  const callerTotalHugs = callerRow?.totalHugs ?? cloudProfile?.totalHugs ?? 0;
  const callerGehleeHugs = callerRow?.gehleeHugs ?? cloudProfile?.gehleeHugs ?? 0;
  const callerPizza = callerRow?.pizzaDeliveries ?? cloudProfile?.pizzaDeliveries ?? 0;
  const callerDonutCaps = callerRow?.donutCaptures ?? cloudProfile?.donutCaptures ?? 0;
  const callerBonks = callerRow?.bonksLanded ?? cloudProfile?.bonksLanded ?? 0;

  const callerRankProgress = computeRankProgress(callerStars);
  const callerRankDisplay = callerRankProgress.isGrandmaster
    ? `Grandmaster x${callerStars} ★`
    : `${callerRankProgress.label} (${callerStars} ★)`;

  const callerMetricValue =
    lbMetric === 'totalStarsEarned'
      ? callerStars
      : lbMetric === 'wins'
        ? callerTotalWins
        : lbMetric === 'totalHugs'
          ? callerTotalHugs
          : lbMetric === 'gehleeHugs'
            ? callerGehleeHugs
            : lbMetric === 'pizzaDeliveries'
              ? callerPizza
              : lbMetric === 'donutCaptures'
                ? callerDonutCaps
                : callerBonks;

  const twentiethRow = leaderboard.length >= 20 ? leaderboard[19] : null;
  const twentiethVal = twentiethRow ? getRowMetricValue(twentiethRow, lbMetric) : 0;
  const gapToTop20 =
    callerIdx < 0 && twentiethRow ? Math.max(1, twentiethVal - callerMetricValue + 1) : null;

  const metricUnitShort =
    lbMetric === 'totalStarsEarned'
      ? '★'
      : lbMetric === 'wins'
        ? 'wins'
        : lbMetric === 'totalHugs'
          ? 'hugs'
          : lbMetric === 'gehleeHugs'
            ? 'Gehlee hugs'
            : lbMetric === 'pizzaDeliveries'
              ? 'pizzas'
              : lbMetric === 'donutCaptures'
                ? 'donuts'
                : 'bonks';

  const callerMetricLabel =
    lbMetric === 'totalStarsEarned'
      ? callerRankDisplay
      : lbMetric === 'wins'
        ? `${callerTotalWins.toLocaleString()} Total Wins`
        : lbMetric === 'totalHugs'
          ? `${callerMetricValue.toLocaleString()} Total Hugs`
          : lbMetric === 'gehleeHugs'
            ? `${callerMetricValue.toLocaleString()} Gehlee Hugs`
            : lbMetric === 'pizzaDeliveries'
              ? `${callerMetricValue.toLocaleString()} Pizza Deliveries`
              : lbMetric === 'donutCaptures'
                ? `${callerMetricValue.toLocaleString()} Donut Captures`
                : `${callerMetricValue.toLocaleString()} Jeo Bonks`;

  const inspectedRank = inspectedProfile
    ? computeRankProgress(inspectedProfile.totalStarsEarned ?? 0)
    : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18110C]/65 backdrop-blur-[3px] p-0 [@media(min-width:1024px)_and_(min-height:540px)]:p-5 animate-backdrop-in"
    >
      <div className="w-full max-w-xl h-dvh max-h-none rounded-none border-0 bg-[#FFF9EE] flex flex-col overflow-hidden animate-pop-in [@media(min-width:1024px)_and_(min-height:540px)]:h-auto [@media(min-width:1024px)_and_(min-height:540px)]:max-h-[90dvh] [@media(min-width:1024px)_and_(min-height:540px)]:rounded-3xl [@media(min-width:1024px)_and_(min-height:540px)]:border-[3.5px] [@media(min-width:1024px)_and_(min-height:540px)]:border-[#2B1B12] [@media(min-width:1024px)_and_(min-height:540px)]:shadow-[0_8px_0_#2B1B12,0_24px_48px_rgba(0,0,0,0.45)]">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3 [@media(max-height:540px)]:py-1.5 bg-[#F5E6CA] border-b-[2.5px] border-[#2B1B12] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-10 h-10 [@media(max-height:540px)]:w-8 [@media(max-height:540px)]:h-8 rounded-2xl bg-[#D97706] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] flex items-center justify-center text-white shrink-0">
              <Trophy className="w-5 h-5 [@media(max-height:540px)]:w-4 [@media(max-height:540px)]:h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="leaderboard-modal-title"
                className="font-display text-lg [@media(max-height:540px)]:text-base sm:text-xl font-bold text-[#2B1B12] leading-tight truncate"
              >
                Top 20 Leaderboard
              </h2>
              <p className="text-[11px] [@media(max-height:540px)]:text-[9.5px] font-bold text-[#6E513E]">
                Global Competitive Rank &amp; Top Housemates
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 [@media(max-height:540px)]:gap-1 shrink-0">
            <button
              type="button"
              onClick={() => void loadLeaderboard(lbMetric, true)}
              aria-label="Refresh Leaderboard"
              title="Refresh Leaderboard"
              className="w-9 h-9 [@media(max-height:540px)]:w-8 [@media(max-height:540px)]:h-8 rounded-full bg-[#FFFDF8] hover:bg-[#FEF3C7] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${lbLoading ? 'animate-spin' : ''}`} />
            </button>
            {onOpenProfile && (
              <button
                type="button"
                onClick={onOpenProfile}
                aria-label="Edit Profile"
                title="Edit Profile"
                className="w-9 h-9 [@media(max-height:540px)]:w-8 [@media(max-height:540px)]:h-8 rounded-full bg-[#FFFDF8] hover:bg-[#FEF3C7] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Leaderboard"
              className="w-9 h-9 [@media(max-height:540px)]:w-8 [@media(max-height:540px)]:h-8 rounded-full bg-[#FFFDF8] hover:bg-[#FEE2E2] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 pt-3 sm:pt-4 [@media(max-height:540px)]:pt-1.5 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-2 [@media(max-height:540px)]:space-y-1.5">
          <div className="space-y-3">
            {/* Scrollable / Wrapped Metric Filter Tabs with Always-Visible Labels */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 sm:flex-wrap sm:overflow-visible">
              {(
                [
                  { m: 'totalStarsEarned', label: 'Rank', icon: Star, active: 'bg-[#B45309] text-[#FEF3C7] border-[#2B1B12]' },
                  { m: 'wins', label: 'Wins', icon: Trophy, active: 'bg-[#2B1B12] text-[#FDE68A] border-[#2B1B12]' },
                  { m: 'totalHugs', label: 'Hugs', icon: Heart, active: 'bg-[#D92654] text-white border-[#2B1B12]' },
                  { m: 'gehleeHugs', label: 'Gehlee', icon: Sparkles, active: 'bg-[#D97706] text-white border-[#2B1B12]' },
                  { m: 'pizzaDeliveries', label: 'Pizza', icon: Pizza, active: 'bg-[#EA580C] text-white border-[#2B1B12]' },
                  { m: 'donutCaptures', label: 'Donut', icon: Donut, active: 'bg-[#EC4899] text-white border-[#2B1B12]' },
                  { m: 'bonksLanded', label: 'Bonks', icon: Hand, active: 'bg-[#7C3AED] text-white border-[#2B1B12]' },
                ] as Array<{ m: LeaderboardMetric; label: string; icon: typeof Trophy; active: string }>
              ).map(({ m, label, icon: Icon, active }) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setLbMetric(m)}
                  title={label}
                  aria-label={label}
                  className={`inline-flex items-center justify-center gap-1 min-h-[34px] px-2.5 py-1.5 rounded-2xl font-display text-[11px] font-bold border-2 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${lbMetric === m
                    ? active
                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#D7BD8E] hover:bg-[#F6E8CC]'
                    }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {!user && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-3xl bg-[#FFFBEB] border-2 border-[#F59E0B]">
                <div className="text-xs font-bold text-[#92400E]">
                  Sign in with Google to view the persistent Top 20 Global Leaderboard and save your career rank.
                </div>
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={onGoogleSignIn}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-[#D92654] hover:bg-[#C41E49] text-white font-display text-xs font-bold border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] cursor-pointer shrink-0"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>{authLoading ? 'Signing In...' : 'Sign In'}</span>
                </button>
              </div>
            )}

            {lbLoading ? (
              <div className="py-10 text-center text-sm font-bold text-[#6E513E]">
                Loading Top 20 Global Housemates...
              </div>
            ) : !user ? (
              <div className="py-10 text-center text-sm font-bold text-[#6E513E]">
                Sign in with Google to view the Top 20 Global Leaderboard!
              </div>
            ) : leaderboard.length === 0 ? (
              <div className="py-10 text-center text-sm font-bold text-[#6E513E]">
                No leaderboard records yet. Play a match to claim #1 in the Top 20!
              </div>
            ) : (
              <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-1.5">
                {leaderboard.slice(0, 20).map((row, idx) => {
                  const rowStars = row.totalStarsEarned ?? 0;
                  const rowRank = computeRankProgress(rowStars);
                  const rowRankText = rowRank.isGrandmaster
                    ? `Grandmaster x${rowStars} ★`
                    : rowRank.label;
                  return (
                    <button
                      key={row.uid}
                      type="button"
                      onClick={() => setInspectedProfile(row)}
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 [@media(max-height:540px)]:py-1.5 rounded-3xl border-2 text-left cursor-pointer transition-colors ${row.uid === callerUid
                        ? 'bg-[#ECFDF5] border-[#059669]'
                        : idx === 0
                          ? 'bg-[#FFFBEB] hover:bg-[#FEF3C7] border-[#D97706]'
                          : 'bg-[#FFFDF8] hover:bg-[#F6E8CC] border-[#DEC498]'
                        }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-8 h-8 [@media(max-height:540px)]:w-7 [@media(max-height:540px)]:h-7 rounded-full flex items-center justify-center font-display font-bold text-xs sm:text-sm border-2 border-[#2B1B12] shadow-[0_2px_0_rgba(43,27,18,0.22)] shrink-0 ${idx === 0
                            ? 'bg-[#FACC15] text-[#2B1B12]'
                            : idx === 1
                              ? 'bg-[#E2E8F0] text-[#2B1B12]'
                              : idx === 2
                                ? 'bg-[#FDBA74] text-[#2B1B12]'
                                : 'bg-[#FFF9EE] text-[#6E513E]'
                            }`}
                        >
                          #{idx + 1}
                        </span>
                        <CastAvatar
                          characterId={row.favoriteCharacter}
                          equippedSkins={row.equippedSkins}
                          className="w-9 h-9 [@media(max-height:540px)]:w-8 [@media(max-height:540px)]:h-8 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display text-sm [@media(max-height:540px)]:text-xs sm:text-base font-bold text-[#2B1B12] truncate">
                              {row.displayName}
                            </span>
                            {row.uid === callerUid && (
                              <span className="px-1.5 py-0.2 rounded-full bg-[#059669] text-white text-[9px] font-extrabold shrink-0">
                                YOU
                              </span>
                            )}
                          </div>
                          <div className="text-[10.5px] [@media(max-height:540px)]:text-[9.5px] font-bold text-[#6E513E] truncate">
                            {lbMetric === 'totalStarsEarned'
                              ? `Wins: ${row.wins.toLocaleString()} · Matches: ${row.matchesPlayed.toLocaleString()}`
                              : lbMetric === 'wins'
                                ? `${rowRankText} · Matches: ${row.matchesPlayed.toLocaleString()}`
                                : lbMetric === 'bonksLanded'
                                  ? `Defender mode bonks · Matches: ${row.matchesPlayed.toLocaleString()}`
                                  : `Wins: ${row.wins.toLocaleString()} · Matches: ${row.matchesPlayed.toLocaleString()}`}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        {lbMetric === 'totalStarsEarned' ? (
                          <div className="flex items-center gap-1.5">
                            <RankTierIcon
                              tierId={rowRank.tier.id}
                              className="w-8 h-8 [@media(max-height:540px)]:w-7 [@media(max-height:540px)]:h-7 shrink-0"
                            />
                            <div className="text-right leading-tight">
                              <div
                                className="font-display text-xs sm:text-sm font-bold"
                                style={{ color: rowRank.tier.text }}
                              >
                                {rowRankText}
                              </div>
                              <div className="text-[10px] font-extrabold text-[#6E513E] tabular-nums">
                                {rowStars.toLocaleString()} ★
                              </div>
                            </div>
                          </div>
                        ) : lbMetric === 'wins' ? (
                          <div className="flex items-center gap-1.5">
                            <RankTierIcon
                              tierId={rowRank.tier.id}
                              className="w-7 h-7 [@media(max-height:540px)]:w-6 [@media(max-height:540px)]:h-6 shrink-0"
                            />
                            <div className="text-right leading-tight">
                              <div className="font-display text-base sm:text-lg [@media(max-height:540px)]:text-sm font-bold text-[#2B1B12] tabular-nums">
                                {row.wins.toLocaleString()}
                              </div>
                              <div className="text-[10px] font-extrabold uppercase text-[#6E513E]">
                                Wins
                              </div>
                            </div>
                          </div>
                        ) : (
                          (() => {
                            const val = getRowMetricValue(row, lbMetric);
                            const label =
                              lbMetric === 'totalHugs'
                                ? 'Total Hugs'
                                : lbMetric === 'gehleeHugs'
                                  ? 'Gehlee Hugs'
                                  : lbMetric === 'pizzaDeliveries'
                                    ? 'Pizza'
                                    : lbMetric === 'donutCaptures'
                                      ? 'Donuts'
                                      : 'Jeo Bonks';
                            return (
                              <>
                                <div className="font-display text-lg [@media(max-height:540px)]:text-base font-bold text-[#D92654] tabular-nums">
                                  {val.toLocaleString()}
                                </div>
                                <div className="text-[10px] font-extrabold uppercase text-[#6E513E]">
                                  {label}
                                </div>
                              </>
                            );
                          })()
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Pinned Caller Rank Footer — always visible, even on fullscreen mobile */}
        <div className="shrink-0 px-3 sm:px-5 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t-2 border-[#DEC498] bg-[#F7E8CC]">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 [@media(max-height:540px)]:px-2.5 [@media(max-height:540px)]:py-1 rounded-3xl bg-[#ECFDF5] border-2 border-[#059669] shadow-[0_3px_0_rgba(5,150,105,0.22)]">
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-2.5 h-7 [@media(max-height:540px)]:h-6 rounded-full flex items-center justify-center font-display font-bold text-[11px] [@media(max-height:540px)]:text-[10px] bg-[#059669] text-white border-2 border-[#2B1B12] shrink-0">
                {callerRankLabel}
              </span>
              <CastAvatar
                characterId={callerChar}
                equippedSkins={callerSkins}
                customCharacters={customCharacters}
                className="w-8 h-8 [@media(max-height:540px)]:w-7 [@media(max-height:540px)]:h-7 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-display text-sm [@media(max-height:540px)]:text-xs font-bold text-[#064E3B] truncate">
                    {callerDisplayName}
                  </span>
                  <span className="text-[9.5px] [@media(max-height:540px)]:text-[8.5px] font-extrabold uppercase tracking-wider text-[#047857]">
                    Your Rank
                  </span>
                </div>
                <div className="text-[10.5px] [@media(max-height:540px)]:text-[9.5px] font-bold text-[#047857] tabular-nums">
                  {callerMetricLabel}
                  {gapToTop20 !== null && (
                    <span className="text-[#065F46]/80">
                      {' '}· Need {gapToTop20.toLocaleString()} {metricUnitShort} for #20
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <RankTierIcon
                tierId={callerRankProgress.tier.id}
                className="w-7 h-7 [@media(max-height:540px)]:w-6 [@media(max-height:540px)]:h-6"
              />
              <span
                className="font-display text-xs [@media(max-height:540px)]:text-[10px] font-bold"
                style={{ color: callerRankProgress.tier.text }}
              >
                {callerRankProgress.isGrandmaster
                  ? `GM x${callerStars} ★`
                  : callerRankProgress.label}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Inspect Other Player Card Modal */}
      {inspectedProfile && inspectedRank && (() => {
        const inspectedMatches = Math.max(inspectedProfile.matchesPlayed, inspectedProfile.wins);
        const inspectedWinRate =
          inspectedMatches > 0
            ? Math.min(100, Math.round((inspectedProfile.wins / inspectedMatches) * 100))
            : 0;
        const pinnedTracks = (inspectedProfile.pinnedBadgeIds ?? [])
          .map((id) => ACHIEVEMENT_TRACKS.find((t) => t.id === id))
          .filter((t): t is (typeof ACHIEVEMENT_TRACKS)[number] => Boolean(t))
          .slice(0, 3);
        return (
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 bg-black/55"
            onClick={() => setInspectedProfile(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-w-sm w-full max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#FFF9EE] border-[3px] border-[#2B1B12] shadow-[0_8px_0_#2B1B12] p-4 sm:p-5 text-center relative animate-pop-in"
            >
              <button
                type="button"
                onClick={() => setInspectedProfile(null)}
                aria-label="Close player card"
                className="absolute top-3 right-3 w-8 h-8 rounded-xl bg-[#F3E5CA] border-2 border-[#2B1B12] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="flex justify-center">
                <CastAvatar
                  characterId={inspectedProfile.favoriteCharacter}
                  equippedSkins={inspectedProfile.equippedSkins}
                  className="w-16 h-16"
                />
              </div>
              <h4 className="mt-2 font-display text-xl font-bold text-[#2B1B12]">
                {inspectedProfile.displayName}
              </h4>
              <div className="mt-1 flex items-center justify-center gap-1.5 flex-wrap">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FEF3C7] border border-[#F59E0B]">
                  <RankTierIcon tierId={inspectedRank.tier.id} className="w-5 h-5" />
                  <span
                    className="font-display text-xs font-bold"
                    style={{ color: inspectedRank.tier.text }}
                  >
                    {inspectedRank.isGrandmaster
                      ? `Grandmaster x${inspectedProfile.totalStarsEarned ?? 0} ★`
                      : `${inspectedRank.label} · ${inspectedProfile.totalStarsEarned ?? 0} ★`}
                  </span>
                </div>
                {inspectedProfile.playerCode && (
                  <span className="px-2 py-0.5 rounded-lg bg-[#2B1B12] text-[#FDE68A] text-[10px] font-extrabold tracking-wider">
                    {inspectedProfile.playerCode}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs font-extrabold text-[#9A4B16]">
                Main: {playableCast.find((c) => c.id === inspectedProfile.favoriteCharacter)?.name ?? 'Housemate'}
                {' · '}
                Win Rate: {inspectedWinRate}% ({inspectedMatches.toLocaleString()} matches)
              </p>

              {/* Top 3 Pinned Showcase Badges */}
              {pinnedTracks.length > 0 && (
                <div className="mt-2.5 flex items-center justify-center gap-1.5 flex-wrap">
                  {pinnedTracks.map((track) => {
                    const lastTier = track.tiers[track.tiers.length - 1];
                    return (
                      <div
                        key={track.id}
                        className="inline-flex items-center gap-1 pl-1 pr-2 py-0.5 rounded-xl bg-[#FBF2E1] border border-[#DEC498] text-[10px] font-extrabold text-[#2B1B12]"
                      >
                        <BadgeCrest
                          trackId={track.id}
                          level={lastTier.level}
                          unlocked
                          accent={lastTier.accent}
                          className="w-5 h-5 shrink-0"
                        />
                        <span>{track.trackTitle}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-3.5 grid grid-cols-2 gap-2 text-xs font-bold">
                <div className="p-2 rounded-xl bg-[#ECFDF5] border border-[#6EE7B7]">
                  <div className="font-display text-lg text-[#047857] tabular-nums">
                    {inspectedProfile.wins.toLocaleString()}
                  </div>
                  <div>Total Wins ({inspectedWinRate}%)</div>
                </div>
                <div className="p-2 rounded-xl bg-[#FFE4EC] border border-[#F9A8D4]">
                  <div className="font-display text-lg text-[#BE123C] tabular-nums">
                    {inspectedProfile.totalHugs.toLocaleString()}
                  </div>
                  <div>Total Hugs</div>
                </div>
                <div className="p-2 rounded-xl bg-[#FEF3C7] border border-[#FCD34D]">
                  <div className="font-display text-lg text-[#B45309] tabular-nums">
                    {inspectedProfile.gehleeHugs.toLocaleString()}
                  </div>
                  <div>Gehlee Hugs</div>
                </div>
                <div className="p-2 rounded-xl bg-[#DBEAFE] border border-[#93C5FD]">
                  <div className="font-display text-lg text-[#1D4ED8] tabular-nums">
                    {inspectedProfile.tagsMade.toLocaleString()}
                  </div>
                  <div>Tags Made</div>
                </div>
                <div className="p-2 rounded-xl bg-[#FFEDD5] border border-[#FDBA74]">
                  <div className="font-display text-lg text-[#C2410C] tabular-nums">
                    {(inspectedProfile.pizzaDeliveries ?? 0).toLocaleString()}
                  </div>
                  <div>Pizza Deliveries</div>
                </div>
                <div className="p-2 rounded-xl bg-[#FCE7F3] border border-[#F9A8D4]">
                  <div className="font-display text-lg text-[#BE185D] tabular-nums">
                    {(inspectedProfile.donutCaptures ?? 0).toLocaleString()}
                  </div>
                  <div>Donut Captures</div>
                </div>
                <div className="col-span-2 p-2 rounded-xl bg-[#EDE9FE] border border-[#C4B5FD]">
                  <div className="font-display text-lg text-[#6D28D9] tabular-nums">
                    {inspectedProfile.bonksLanded.toLocaleString()}
                  </div>
                  <div>Jeo Bonks (Defender)</div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
