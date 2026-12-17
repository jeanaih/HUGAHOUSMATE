import { Award, Check, Coins, Lock, Sparkles, Trophy, X } from 'lucide-react';
import { useState } from 'react';
import {
  ACHIEVEMENT_TRACKS,
  ALL_ACHIEVEMENT_TIERS,
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  formatClearTime,
  formatDuration,
  getClaimableTiers,
  getTrackStatValue,
  HOUSEMATE_PROFILES,
} from '../game/config';
import { sound } from '../game/sound';
import type { AchievementTier, BestRecordsMap, CareerStats } from '../game/types';
import { BadgeCrest } from './BadgeCrest';

interface AchievementsModalProps {
  open: boolean;
  playerName: string;
  coins: number;
  bestRecords: BestRecordsMap;
  careerStats: CareerStats;
  onClaimRewards: (tiers: AchievementTier[]) => void;
  onClose: () => void;
}

function formatCompactNum(value: number): string {
  if (value >= 1000) return `${value / 1000}k`;
  return String(value);
}

export function AchievementsModal({
  open,
  playerName,
  coins,
  bestRecords,
  careerStats,
  onClaimRewards,
  onClose,
}: AchievementsModalProps) {
  const [activeTab, setActiveTab] = useState<'tasks' | 'records'>('tasks');

  if (!open) return null;

  const claimedSet = new Set(careerStats.claimedBadgeIds);
  const claimableTiers = getClaimableTiers(careerStats);
  const claimableCoins = claimableTiers.reduce((sum, t) => sum + t.coinReward, 0);

  const totalUnlockedTiers = ACHIEVEMENT_TRACKS.reduce((sum, track) => {
    const val = getTrackStatValue(careerStats, track);
    return sum + track.tiers.filter((t) => val >= t.threshold).length;
  }, 0);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center lg:p-5 bg-[#221710]/72 backdrop-blur-[2px] animate-backdrop-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="badges-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full h-full lg:h-[min(86dvh,680px)] lg:max-w-4xl rounded-none lg:rounded-3xl bg-[#FFF9EE] border-0 lg:border-[3px] border-[#2B1B12] lg:shadow-[0_10px_0_#2B1B12,0_24px_48px_rgba(0,0,0,0.48)] px-3.5 py-2 sm:px-5 sm:py-2.5 lg:p-6 flex flex-col overflow-hidden animate-pop-in"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between gap-2 pb-1.5 lg:pb-2.5 border-b border-[#E2CDA7] shrink-0">
          <div className="min-w-0">
            <p className="text-[10px] lg:text-[11px] font-extrabold uppercase tracking-wider text-[#9A4B16] truncate tabular-nums">
              {playerName} · {totalUnlockedTiers} / {ALL_ACHIEVEMENT_TIERS.length} Tiers Unlocked
            </p>
            <h2
              id="badges-modal-title"
              className="font-display text-lg sm:text-2xl lg:text-3xl font-bold text-[#2B1B12] leading-tight"
            >
              Tasks, Badges &amp; Records
            </h2>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {claimableTiers.length > 0 && (
              <button
                type="button"
                onClick={() => onClaimRewards(claimableTiers)}
                className="ui-btn inline-flex items-center gap-1.5 px-2.5 py-1 lg:px-3.5 lg:py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] text-xs lg:text-sm font-extrabold cursor-pointer whitespace-nowrap tabular-nums"
              >
                <Sparkles className="w-3.5 h-3.5 lg:w-4 lg:h-4 shrink-0" aria-hidden="true" />
                <span>Claim All (+{claimableCoins})</span>
              </button>
            )}

            <div className="inline-flex items-center gap-1 px-2.5 py-1 lg:px-3 lg:py-1.5 rounded-xl bg-[#FEF3C7] border-2 border-[#D97706] text-xs lg:text-sm font-extrabold text-[#92400E] tabular-nums">
              <Coins className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-[#D97706]" aria-hidden="true" />
              <span>{coins.toLocaleString()}</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close achievements and records"
              className="ui-icon-btn w-8 h-8 lg:w-10 lg:h-10 shrink-0 rounded-xl bg-[#F3E5CA] hover:bg-[#E7D0A5] border-2 border-[#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer"
            >
              <X className="w-4 h-4 lg:w-5 lg:h-5" />
            </button>
          </div>
        </div>

        {/* Clean Segmented Switch with Sliding Indicator */}
        <div className="pt-1.5 lg:pt-2.5 pb-1.5 shrink-0 flex items-center justify-between gap-2">
          <div className="relative inline-grid grid-cols-2 rounded-xl bg-[#EFE0C3] p-0.5 border-2 border-[#D4B887]">
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-lg bg-[#2B1B12] shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                activeTab === 'records' ? 'translate-x-full' : 'translate-x-0'
              }`}
            />
            <button
              type="button"
              onClick={() => {
                if (activeTab !== 'tasks') {
                  sound.playClick();
                  setActiveTab('tasks');
                }
              }}
              className={`relative z-10 inline-flex items-center justify-center gap-1.5 px-3 py-1 lg:px-4 lg:py-1.5 rounded-lg text-xs lg:text-sm font-extrabold cursor-pointer transition-colors duration-200 whitespace-nowrap ${
                activeTab === 'tasks'
                  ? 'text-[#FFF9EE]'
                  : 'text-[#5A3F2D] hover:text-[#2B1B12]'
              }`}
            >
              <Award className="w-3.5 h-3.5 lg:w-4 lg:h-4" aria-hidden="true" />
              <span>Task Badges ({ACHIEVEMENT_TRACKS.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeTab !== 'records') {
                  sound.playClick();
                  setActiveTab('records');
                }
              }}
              className={`relative z-10 inline-flex items-center justify-center gap-1.5 px-3 py-1 lg:px-4 lg:py-1.5 rounded-lg text-xs lg:text-sm font-extrabold cursor-pointer transition-colors duration-200 whitespace-nowrap ${
                activeTab === 'records'
                  ? 'text-[#FFF9EE]'
                  : 'text-[#5A3F2D] hover:text-[#2B1B12]'
              }`}
            >
              <Trophy className="w-3.5 h-3.5 lg:w-4 lg:h-4" aria-hidden="true" />
              <span>Best Times &amp; Stats</span>
            </button>
          </div>

          <p className="hidden sm:block text-[11px] lg:text-xs font-bold text-[#7A5B44]">
            Claim completed badges inside the Confession Room!
          </p>
        </div>

        {/* Scrollable Content Region */}
        <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 pb-1">
          {activeTab === 'tasks' ? (
            <div key="tasks" className="grid grid-cols-1 sm:grid-cols-2 gap-2 lg:gap-3 animate-tab-switch">
              {ACHIEVEMENT_TRACKS.map((track) => {
                const statVal = getTrackStatValue(careerStats, track);
                const unlockedTiers = track.tiers.filter((t) => statVal >= t.threshold);
                const claimableTier = track.tiers.find(
                  (t) => statVal >= t.threshold && !claimedSet.has(t.id),
                );
                const nextLockedTier = track.tiers.find((t) => statVal < t.threshold);
                const finalTier = track.tiers[track.tiers.length - 1];
                const focusTier = claimableTier ?? nextLockedTier ?? finalTier;

                const allClaimed =
                  unlockedTiers.length === track.tiers.length && !claimableTier;
                const progressCap = focusTier.threshold;
                const progressVal = Math.min(statVal, progressCap);
                const pct = Math.min(100, Math.round((progressVal / progressCap) * 100));

                return (
                  <div
                    key={track.id}
                    className={`ui-card rounded-2xl border-2 px-3 py-2 lg:px-3.5 lg:py-2.5 flex flex-col justify-between gap-1.5 ${
                      claimableTier
                        ? 'bg-[#FFFDF6] border-[#059669] shadow-[0_3px_0_#059669]'
                        : unlockedTiers.length > 0
                          ? 'bg-[#FFFDF8] border-[#2B1B12] shadow-[0_2px_0_#2B1B12]'
                          : 'bg-[#F5E8D0]/80 border-[#DEC498]'
                    }`}
                  >
                    {/* Top Row: Crest + Title + Action/Status */}
                    <div className="flex items-center gap-2.5">
                      <BadgeCrest
                        trackId={track.id}
                        level={focusTier.level}
                        unlocked={unlockedTiers.length > 0}
                        accent={focusTier.accent}
                        className="w-10 h-10 lg:w-11 lg:h-11"
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#9A4B16] truncate">
                            {track.trackTitle} · Lv. {unlockedTiers.length}/{track.tiers.length}
                          </span>
                          {allClaimed ? (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-[#059669] whitespace-nowrap">
                              <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />
                              Mastered
                            </span>
                          ) : claimableTier ? (
                            <span className="text-[10px] font-extrabold text-[#059669] whitespace-nowrap">
                              Ready to Claim!
                            </span>
                          ) : (
                            <Lock className="w-3 h-3 text-[#9B856E] shrink-0" aria-hidden="true" />
                          )}
                        </div>

                        <h3 className="font-display text-sm lg:text-base font-bold text-[#2B1B12] leading-tight truncate">
                          {focusTier.title}
                        </h3>
                        <p className="text-[10px] lg:text-[11px] font-bold text-[#6E513E] truncate">
                          {focusTier.description}
                        </p>
                      </div>
                    </div>

                    {/* Progress Bar + Claim Button Row */}
                    <div className="flex items-center gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between text-[10px] font-extrabold text-[#5A3F2D] tabular-nums mb-0.5">
                          <div className="flex items-center gap-1 overflow-hidden">
                            {track.tiers.map((tier) => {
                              const done = statVal >= tier.threshold;
                              const claimed = claimedSet.has(tier.id);
                              return (
                                <span
                                  key={tier.id}
                                  title={`${tier.title} (${tier.threshold})`}
                                  className={`px-1 rounded text-[9px] leading-tight ${
                                    claimed
                                      ? 'bg-[#D1FAE5] text-[#065F46]'
                                      : done
                                        ? 'bg-[#FEF3C7] text-[#92400E]'
                                        : 'bg-[#E9D7B7] text-[#7A5B44]'
                                  }`}
                                >
                                  {formatCompactNum(tier.threshold)}
                                </span>
                              );
                            })}
                          </div>
                          <span className="shrink-0 ml-1 text-[#2B1B12]">
                            {progressVal.toLocaleString()} / {progressCap.toLocaleString()}
                          </span>
                        </div>

                        <div className="h-2 w-full rounded-full bg-[#EFE0C3] border border-[#D4B887] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500 ease-out"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: claimableTier ? '#059669' : focusTier.accent,
                            }}
                          />
                        </div>
                      </div>

                      {claimableTier ? (
                        <button
                          type="button"
                          onClick={() => onClaimRewards([claimableTier])}
                          className="ui-btn shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-[11px] lg:text-xs font-extrabold border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] cursor-pointer whitespace-nowrap tabular-nums"
                        >
                          <Coins className="w-3 h-3 text-[#FDE68A]" aria-hidden="true" />
                          <span>Claim +{claimableTier.coinReward}</span>
                        </button>
                      ) : (
                        <span className="shrink-0 inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-[#F3E5CA] text-[10px] font-extrabold text-[#92400E] tabular-nums whitespace-nowrap">
                          +{focusTier.coinReward}c
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div key="records" className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:gap-4 items-start pt-0.5 animate-tab-switch">
              {/* Left: Career Stats Grid */}
              <div className="rounded-2xl bg-[#FBF2E1] border-2 border-[#DEC498] p-3 lg:p-4">
                <h3 className="font-display text-base lg:text-lg font-bold text-[#2B1B12] mb-2">
                  House Career Stats
                </h3>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="ui-card rounded-xl bg-[#FFFDF8] border border-[#E2CDA7] p-2">
                    <div className="font-display text-lg lg:text-2xl font-bold text-[#D92654] tabular-nums">
                      {careerStats.totalHugs.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-extrabold text-[#6E513E]">Total Hugs</div>
                  </div>
                  <div className="ui-card rounded-xl bg-[#FFFDF8] border border-[#E2CDA7] p-2">
                    <div className="font-display text-lg lg:text-2xl font-bold text-[#D97706] tabular-nums">
                      {careerStats.gehleeHugs.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-extrabold text-[#6E513E]">Gehlee Hugs</div>
                  </div>
                  <div className="ui-card rounded-xl bg-[#FFFDF8] border border-[#E2CDA7] p-2">
                    <div className="font-display text-lg lg:text-2xl font-bold text-[#059669] tabular-nums">
                      {careerStats.dodgerWins.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-extrabold text-[#6E513E]">0-Hit Wins</div>
                  </div>
                  <div className="ui-card rounded-xl bg-[#FFFDF8] border border-[#E2CDA7] p-2">
                    <div className="font-display text-lg lg:text-2xl font-bold text-[#244EC2] tabular-nums">
                      {careerStats.gamesWon.toLocaleString()}/{careerStats.gamesPlayed.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-extrabold text-[#6E513E]">Wins / Played</div>
                  </div>
                  <div className="ui-card rounded-xl bg-[#FFFDF8] border border-[#E2CDA7] p-2">
                    <div className="font-display text-lg lg:text-2xl font-bold text-[#E11D48] tabular-nums">
                      {careerStats.comboHugs.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-extrabold text-[#6E513E]">Combo Hugs</div>
                  </div>
                  <div className="ui-card rounded-xl bg-[#FFFDF8] border border-[#E2CDA7] p-2">
                    <div className="font-display text-lg lg:text-2xl font-bold text-[#7C3AED] tabular-nums">
                      {careerStats.threeStarWins.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-extrabold text-[#6E513E]">3-Star Clears</div>
                  </div>
                </div>
              </div>

              {/* Right: Personal Best Leaderboard */}
              <div className="rounded-2xl bg-[#FBF2E1] border-2 border-[#DEC498] p-3 lg:p-4">
                <div className="flex items-center gap-1.5 mb-2">
                  <Trophy className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                  <h3 className="font-display text-base lg:text-lg font-bold text-[#2B1B12]">
                    Personal Best Leaderboard
                  </h3>
                </div>

                <div className="overflow-hidden rounded-xl border border-[#DEC498] bg-[#FFFDF8]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E5CFA9] text-[10px] lg:text-[11px] font-extrabold uppercase tracking-wide text-[#7A5B44]">
                        <th className="py-1.5 px-3">Mode</th>
                        <th className="py-1.5 px-3 text-right">Best Time</th>
                        <th className="py-1.5 px-3 text-right">Best Hugs</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EBDCB8] text-xs lg:text-sm font-bold text-[#2B1B12]">
                      {DIFFICULTY_ORDER.map((diffId) => {
                        const cfg = DIFFICULTIES[diffId];
                        const rec = bestRecords[diffId];
                        return (
                          <tr key={diffId}>
                            <td className="py-2 px-3">
                              <span className="font-extrabold">{cfg.label}</span>
                              <span className="ml-1 text-[10px] lg:text-[11px] font-bold text-[#7A5B44] tabular-nums">
                                ({formatDuration(cfg.durationSec)})
                              </span>
                            </td>
                            <td className="py-2 px-3 text-right tabular-nums font-extrabold text-[#244EC2]">
                              {rec.bestElapsedSec !== null ? formatClearTime(rec.bestElapsedSec) : '—'}
                            </td>
                            <td className="py-2 px-3 text-right tabular-nums text-[#5A3F2D]">
                              {rec.bestHugs > 0 ? `${rec.bestHugs}/${HOUSEMATE_PROFILES.length}` : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
