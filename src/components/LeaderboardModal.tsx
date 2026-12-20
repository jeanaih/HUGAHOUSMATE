import type { User } from 'firebase/auth';
import {
  Globe,
  Heart,
  Pencil,
  RefreshCw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { fetchGlobalLeaderboard, type CloudPlayerProfile } from '../lib/firebase';
import type { CustomCharacterConfig } from '../game/customCharacter';
import { computeRankProgress } from '../game/rank';
import { buildPlayableCastList, CastAvatar } from './CastAvatar';
import { RankTierIcon } from './RankBadgeCard';

type LeaderboardMetric = 'wins' | 'totalHugs' | 'gehleeHugs';
type LeaderboardSource = 'global' | 'live';

interface LeaderboardModalProps {
  open: boolean;
  user: User | null;
  localUid: string;
  authLoading: boolean;
  cloudProfile: CloudPlayerProfile | null;
  localName: string;
  favoriteCharacter?: string;
  equippedSkins: Record<string, string>;
  customCharacters?: CustomCharacterConfig[];
  onClose: () => void;
  onOpenProfile?: () => void;
  onGoogleSignIn: () => void;
}

function getServerUrl(): string {
  const configuredUrl = (
    import.meta.env.VITE_MULTIPLAYER_SERVER_URL as string | undefined
  )?.trim();
  return configuredUrl ? configuredUrl.replace(/\/+$/, '') : window.location.origin;
}

export function LeaderboardModal({
  open,
  user,
  localUid,
  authLoading,
  cloudProfile,
  localName,
  favoriteCharacter = 'ronnie',
  equippedSkins,
  customCharacters = [],
  onClose,
  onOpenProfile,
  onGoogleSignIn,
}: LeaderboardModalProps) {
  const [lbMetric, setLbMetric] = useState<LeaderboardMetric>('wins');
  const [lbSource, setLbSource] = useState<LeaderboardSource>(() => (user ? 'global' : 'live'));
  const [leaderboard, setLeaderboard] = useState<CloudPlayerProfile[]>([]);
  const [lbLoading, setLbLoading] = useState<boolean>(false);
  const [inspectedProfile, setInspectedProfile] = useState<CloudPlayerProfile | null>(null);

  const playableCast = buildPlayableCastList(customCharacters);

  useEffect(() => {
    if (user && lbSource === 'live') {
      setLbSource('global');
    } else if (!user && lbSource === 'global') {
      setLbSource('live');
    }
  }, [user, lbSource]);

  const loadLeaderboard = useCallback(
    async (
      metric: LeaderboardMetric,
      source: LeaderboardSource = user ? 'global' : 'live',
      forceRefresh = false,
    ) => {
      setLbLoading(true);
      try {
        if (source === 'global' && user) {
          const rows = await fetchGlobalLeaderboard(metric, 50, forceRefresh);
          setLeaderboard(rows);
        } else {
          const res = await fetch(
            `${getServerUrl()}/api/leaderboard?metric=${encodeURIComponent(metric)}&limit=50`,
            { cache: 'no-store' },
          );
          if (!res.ok) throw new Error('Leaderboard unavailable');
          const data = (await res.json()) as {
            rows?: Array<{
              uid: string;
              displayName: string;
              favoriteCharacter: string;
              equippedSkins?: Record<string, string>;
              wins: number;
              totalHugs: number;
              gehleeHugs: number;
              matchesPlayed: number;
              tagsMade: number;
              bonksLanded: number;
            }>;
          };
          const mapped: CloudPlayerProfile[] = (data.rows ?? []).map((r) => ({
            uid: r.uid,
            displayName: r.displayName,
            favoriteCharacter: r.favoriteCharacter,
            equippedSkinsJson: JSON.stringify(r.equippedSkins ?? {}),
            equippedSkins: r.equippedSkins ?? {},
            coins: 0,
            totalHugs: r.totalHugs,
            gehleeHugs: r.gehleeHugs,
            wins: r.wins,
            matchesPlayed: r.matchesPlayed,
            bonksLanded: r.bonksLanded,
            tagsMade: r.tagsMade,
          }));
          setLeaderboard(mapped);
        }
      } catch {
        setLeaderboard([]);
      } finally {
        setLbLoading(false);
      }
    },
    [user],
  );

  useEffect(() => {
    if (open) {
      void loadLeaderboard(lbMetric, user ? lbSource : 'live');
    }
  }, [open, user, lbMetric, lbSource, loadLeaderboard]);

  if (!open) return null;

  const effectiveSource: LeaderboardSource = user ? lbSource : 'live';
  const callerUid = user?.uid || localUid;
  const callerIdx = leaderboard.findIndex((r) => r.uid === callerUid);
  const callerRankLabel = callerIdx >= 0 ? `#${callerIdx + 1}` : 'Top 50+';
  const callerRow = callerIdx >= 0 ? leaderboard[callerIdx] : null;
  const callerDisplayName =
    callerRow?.displayName || cloudProfile?.displayName || localName || 'Housemate';
  const callerChar =
    callerRow?.favoriteCharacter ||
    cloudProfile?.favoriteCharacter ||
    favoriteCharacter ||
    'ronnie';
  const callerSkins = callerRow?.equippedSkins || equippedSkins;
  const callerWins = callerRow?.wins ?? cloudProfile?.wins ?? 0;
  const callerTotalHugs = callerRow?.totalHugs ?? cloudProfile?.totalHugs ?? 0;
  const callerGehleeHugs = callerRow?.gehleeHugs ?? cloudProfile?.gehleeHugs ?? 0;
  const callerMatches = callerRow?.matchesPlayed ?? cloudProfile?.matchesPlayed ?? 0;
  const callerMetricValue =
    lbMetric === 'wins'
      ? callerWins
      : lbMetric === 'totalHugs'
        ? callerTotalHugs
        : callerGehleeHugs;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18110C]/65 backdrop-blur-[3px] p-3 sm:p-5 animate-backdrop-in"
    >
      <div className="w-full max-w-xl max-h-[90dvh] rounded-3xl bg-[#FFF9EE] border-[3.5px] border-[#2B1B12] shadow-[0_8px_0_#2B1B12,0_24px_48px_rgba(0,0,0,0.45)] flex flex-col overflow-hidden animate-pop-in">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#F5E6CA] border-b-[2.5px] border-[#2B1B12] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#D97706] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] flex items-center justify-center text-white shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="leaderboard-modal-title"
                className="font-display text-lg sm:text-xl font-bold text-[#2B1B12] leading-tight truncate"
              >
                Top 50 Leaderboard
              </h2>
              <p className="text-[11px] font-bold text-[#6E513E]">
                {effectiveSource === 'global' ? 'Global Housemate Ranks' : 'Live Server Standings'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Leaderboard"
            className="w-9 h-9 rounded-full bg-[#FFFDF8] hover:bg-[#FEE2E2] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setLbMetric('wins')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-display text-xs sm:text-sm font-bold border-2 cursor-pointer ${lbMetric === 'wins'
                    ? 'bg-[#2B1B12] text-[#FDE68A] border-[#2B1B12]'
                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#D7BD8E]'
                    }`}
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Wins</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLbMetric('totalHugs')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-display text-xs sm:text-sm font-bold border-2 cursor-pointer ${lbMetric === 'totalHugs'
                    ? 'bg-[#D92654] text-white border-[#2B1B12]'
                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#D7BD8E]'
                    }`}
                >
                  <Heart className="w-3.5 h-3.5" />
                  <span>Most Hugs</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLbMetric('gehleeHugs')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-display text-xs sm:text-sm font-bold border-2 cursor-pointer ${lbMetric === 'gehleeHugs'
                    ? 'bg-[#D97706] text-white border-[#2B1B12]'
                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#D7BD8E]'
                    }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Gehlee Hugs</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {user && (
                  <div className="inline-flex rounded-xl border-2 border-[#D7BD8E] bg-[#FFFDF8] p-0.5 text-[11px] font-extrabold">
                    <button
                      type="button"
                      onClick={() => setLbSource('global')}
                      className={`px-2.5 py-1 rounded-lg cursor-pointer ${effectiveSource === 'global'
                        ? 'bg-[#2B1B12] text-[#FDE68A]'
                        : 'text-[#6E513E]'
                        }`}
                    >
                      Top 50 Global
                    </button>
                    <button
                      type="button"
                      onClick={() => setLbSource('live')}
                      className={`px-2.5 py-1 rounded-lg cursor-pointer ${effectiveSource === 'live'
                        ? 'bg-[#244EC2] text-white'
                        : 'text-[#6E513E]'
                        }`}
                    >
                      Live Server
                    </button>
                  </div>
                )}
                {!user && (
                  <span className="px-2.5 py-1 rounded-full bg-[#DBEAFE] border border-[#3B82F6] text-[10.5px] font-extrabold uppercase tracking-wider text-[#1E40AF]">
                    Live Standings · Top 50
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => void loadLeaderboard(lbMetric, effectiveSource, true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F3E5CA] border-2 border-[#2B1B12] text-xs font-extrabold cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${lbLoading ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            {!user && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[#FFFBEB] border-2 border-[#F59E0B]">
                <div className="text-xs font-bold text-[#92400E]">
                  Sign in with Google to view the persistent Top 50 Global Leaderboard and save your career rank.
                </div>
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={onGoogleSignIn}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#D92654] hover:bg-[#C41E49] text-white font-display text-xs font-bold border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] cursor-pointer shrink-0"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>{authLoading ? 'Signing In...' : 'Sign In'}</span>
                </button>
              </div>
            )}

            {lbLoading ? (
              <div className="py-10 text-center text-sm font-bold text-[#6E513E]">
                {effectiveSource === 'global'
                  ? 'Loading Top 50 Global Housemates...'
                  : 'Loading Live Server Standings...'}
              </div>
            ) : leaderboard.length === 0 ? (
              <div className="py-10 text-center text-sm font-bold text-[#6E513E]">
                {effectiveSource === 'global'
                  ? 'No leaderboard records yet. Play a match to claim #1 in the Top 50!'
                  : 'No completed live matches on this server yet. Start a round to appear here!'}
              </div>
            ) : (
              <div className="max-h-[44vh] overflow-y-auto pr-1 space-y-1.5">
                {leaderboard.slice(0, 50).map((row, idx) => (
                  <button
                    key={row.uid}
                    type="button"
                    onClick={() => setInspectedProfile(row)}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl border-2 text-left cursor-pointer transition-colors ${row.uid === callerUid
                      ? 'bg-[#ECFDF5] border-[#059669]'
                      : idx === 0
                        ? 'bg-[#FFFBEB] hover:bg-[#FEF3C7] border-[#D97706]'
                        : 'bg-[#FFFDF8] hover:bg-[#F6E8CC] border-[#DEC498]'
                      }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center font-display font-bold text-xs sm:text-sm border-2 border-[#2B1B12] shadow-[0_2px_0_rgba(43,27,18,0.22)] shrink-0 ${idx === 0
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
                        className="w-9 h-9 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-display text-sm sm:text-base font-bold text-[#2B1B12] truncate">
                            {row.displayName}
                          </span>
                          {row.uid === callerUid && (
                            <span className="px-1.5 py-0.2 rounded-full bg-[#059669] text-white text-[9px] font-extrabold shrink-0">
                              YOU
                            </span>
                          )}
                        </div>
                        <div className="text-[10.5px] font-bold text-[#6E513E]">
                          Wins: {row.wins} · Matches: {row.matchesPlayed}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      {lbMetric === 'wins' ? (
                        (() => {
                          const r = computeRankProgress(row.wins);
                          return (
                            <div className="flex items-center gap-1.5">
                              <RankTierIcon tierId={r.tier.id} className="w-8 h-8 shrink-0" />
                              <div className="text-right leading-tight">
                                <div className="font-display text-xs sm:text-sm font-bold" style={{ color: r.tier.text }}>
                                  {r.shortLabel}
                                </div>
                                <div className="text-[10px] font-extrabold text-[#6E513E] tabular-nums">
                                  {row.wins} {row.wins === 1 ? 'win' : 'wins'}
                                </div>
                              </div>
                            </div>
                          );
                        })()
                      ) : (
                        <>
                          <div className="font-display text-lg font-bold text-[#D92654] tabular-nums">
                            {(lbMetric === 'totalHugs' ? row.totalHugs : row.gehleeHugs).toLocaleString()}
                          </div>
                          <div className="text-[10px] font-extrabold uppercase text-[#6E513E]">
                            {lbMetric === 'totalHugs' ? 'Total Hugs' : 'Gehlee Hugs'}
                          </div>
                        </>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Pinned Caller Rank Card */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[#ECFDF5] border-2 border-[#059669] shadow-[0_3px_0_rgba(5,150,105,0.22)]">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="px-2.5 h-8 rounded-full flex items-center justify-center font-display font-bold text-xs bg-[#059669] text-white border-2 border-[#2B1B12] shrink-0">
                  {callerRankLabel}
                </span>
                <CastAvatar
                  characterId={callerChar}
                  equippedSkins={callerSkins}
                  customCharacters={customCharacters}
                  className="w-9 h-9 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-sm font-bold text-[#064E3B] truncate">
                      {callerDisplayName}
                    </span>
                    <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#047857]">
                      Your Rank
                    </span>
                  </div>
                  <div className="text-[10.5px] font-bold text-[#047857] tabular-nums">
                    {lbMetric === 'wins'
                      ? `${callerMetricValue.toLocaleString()} ${callerMetricValue === 1 ? 'win' : 'wins'}`
                      : lbMetric === 'totalHugs'
                        ? `${callerMetricValue.toLocaleString()} Total Hugs`
                        : `${callerMetricValue.toLocaleString()} Gehlee Hugs`}{' '}
                    · Matches: {callerMatches}
                  </div>
                </div>
              </div>

              {onOpenProfile && (
                <button
                  type="button"
                  onClick={onOpenProfile}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFDF8] hover:bg-[#FEF3C7] text-[#2B1B12] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] text-xs font-extrabold cursor-pointer shrink-0"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Profile</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Inspect Other Player Card Modal */}
      {inspectedProfile && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/55">
          <div className="max-w-sm w-full rounded-3xl bg-[#FFF9EE] border-[3px] border-[#2B1B12] shadow-[0_8px_0_#2B1B12] p-5 text-center relative animate-pop-in">
            <button
              type="button"
              onClick={() => setInspectedProfile(null)}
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
            <p className="text-xs font-extrabold text-[#9A4B16]">
              Main: {playableCast.find((c) => c.id === inspectedProfile.favoriteCharacter)?.name ?? 'Housemate'}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2 text-xs font-bold">
              <div className="p-2 rounded-xl bg-[#FFE4EC] border border-[#F9A8D4]">
                <div className="font-display text-lg text-[#BE123C]">{inspectedProfile.totalHugs}</div>
                <div>Total Hugs</div>
              </div>
              <div className="p-2 rounded-xl bg-[#FEF3C7] border border-[#FCD34D]">
                <div className="font-display text-lg text-[#B45309]">{inspectedProfile.gehleeHugs}</div>
                <div>Gehlee Hugs</div>
              </div>
              <div className="p-2 rounded-xl bg-[#ECFDF5] border border-[#6EE7B7]">
                <div className="font-display text-lg text-[#047857]">{inspectedProfile.wins}</div>
                <div>Wins</div>
              </div>
              <div className="p-2 rounded-xl bg-[#DBEAFE] border border-[#93C5FD]">
                <div className="font-display text-lg text-[#1D4ED8]">{inspectedProfile.tagsMade}</div>
                <div>Tags Made</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
