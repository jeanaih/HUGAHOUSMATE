import { Award, Check, Coins, Home, Play, RotateCcw, Star } from 'lucide-react';
import { applyEquippedSkinToProfile, DIFFICULTIES, formatClearTime, HOUSEMATE_PROFILES } from '../game/config';
import type { GameResult } from '../game/types';
import { HousematePortrait, RonnieFigure } from './CharacterAvatar';

interface PauseOverlayProps {
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
}

export function PauseOverlay({ onResume, onRestart, onMainMenu }: PauseOverlayProps) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-[#221710]/60 backdrop-blur-[2px] animate-backdrop-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-title"
        className="w-full max-w-sm rounded-3xl bg-[#FFF9EE] border-[3px] border-[#2B1B12] shadow-[0_10px_0_#2B1B12] p-6 sm:p-7 text-center animate-pop-in"
      >
        <h2 id="pause-title" className="font-display text-3xl font-bold text-[#2B1B12]">
          Game Paused
        </h2>
        <p className="mt-1.5 text-sm font-bold text-[#664B3A]">
          Take a breather — the housemates will wait.
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="ui-btn w-full inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-2xl bg-[#D92654] hover:bg-[#C41E49] text-white font-display text-xl font-bold border-[3px] border-[#2B1B12] shadow-[0_5px_0_#2B1B12] cursor-pointer whitespace-nowrap"
          >
            <Play className="w-5 h-5 fill-white" aria-hidden="true" />
            <span>Resume</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="ui-btn w-full inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#F3E5CA] hover:bg-[#E8D2A9] text-[#2B1B12] font-extrabold text-sm border-2 border-[#2B1B12] cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Restart Round</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="ui-btn w-full inline-flex items-center justify-center gap-2 px-6 py-2 rounded-xl text-[#664B3A] hover:text-[#2B1B12] font-extrabold text-sm cursor-pointer whitespace-nowrap"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface ResultOverlayProps {
  result: GameResult;
  claimedBadgeIds: string[];
  equippedSkins?: Record<string, string>;
  onPlayAgain: () => void;
  onMainMenu: () => void;
  onOpenAchievements: () => void;
  onClaimUnlocked: () => void;
}

export function ResultOverlay({
  result,
  claimedBadgeIds,
  equippedSkins,
  onPlayAgain,
  onMainMenu,
  onOpenAchievements,
  onClaimUnlocked,
}: ResultOverlayProps) {
  const huggedSet = new Set(result.huggedIds);
  const claimedSet = new Set(claimedBadgeIds);
  const hasUnclaimed = result.newlyUnlockedBadges.some((b) => !claimedSet.has(b.id));
  const cfg = DIFFICULTIES[result.difficulty];
  const deployedProfiles = result.deployedIds
    .map((id) => HOUSEMATE_PROFILES.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => applyEquippedSkinToProfile(p, equippedSkins));

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center lg:p-5 bg-[#221710]/68 backdrop-blur-[2px] animate-backdrop-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="result-title"
        className="w-full h-full lg:h-auto lg:max-w-3xl lg:max-h-[calc(100dvh-1.25rem)] rounded-none lg:rounded-3xl bg-[#FFF9EE] border-0 lg:border-[3px] border-[#2B1B12] lg:shadow-[0_10px_0_#2B1B12,0_24px_48px_rgba(0,0,0,0.45)] px-3.5 py-2 sm:px-5 sm:py-3 lg:p-6 flex items-center justify-center overflow-y-auto animate-pop-in"
      >
        <div className="w-full grid grid-cols-1 sm:grid-cols-[225px_minmax(0,1fr)] lg:grid-cols-[270px_minmax(0,1fr)] gap-3 sm:gap-4 lg:gap-6 items-center">
          {/* Left Landscape Column: Verdict, Stars, Ronnie & Coin Breakdown */}
          <div className="flex flex-col items-center text-center rounded-2xl bg-[#F6E8CC] border-2 border-[#DEC498] p-2.5 lg:p-4">
            <p className="text-[10px] lg:text-[11px] font-extrabold uppercase tracking-wider text-[#9A4B16]">
              {cfg.label} Mode {result.isNewBest ? '· New Best!' : ''}
            </p>

            <h2
              id="result-title"
              className={`mt-0.5 font-display text-xl sm:text-2xl lg:text-3xl font-bold leading-tight text-balance ${
                result.won ? 'text-[#D92654]' : 'text-[#2B1B12]'
              }`}
            >
              {result.won ? 'Mission Accomplished!' : "Time's Up!"}
            </h2>

            {/* Star rating */}
            <div
              className="mt-1 lg:mt-2 flex items-center justify-center gap-1"
              aria-label={result.won ? `Earned ${result.stars} out of 3 stars` : '0 out of 3 stars'}
            >
              {[1, 2, 3].map((idx) => {
                const filled = idx <= result.stars;
                return (
                  <Star
                    key={idx}
                    style={filled ? { animationDelay: `${idx * 110}ms` } : undefined}
                    className={`w-5 h-5 lg:w-7 lg:h-7 ${idx === 2 ? '-translate-y-0.5 w-6 h-6 lg:w-8 lg:h-8' : ''} ${
                      filled
                        ? 'text-[#D97706] fill-[#FBBF24] animate-star-pop'
                        : 'text-[#C8B498] fill-[#EFE3CE]'
                    }`}
                    aria-hidden="true"
                  />
                );
              })}
            </div>

            <div className="mt-0.5 flex justify-center">
              <RonnieFigure
                pose={result.won ? 'hug' : 'tired'}
                skinId={equippedSkins?.ronnie}
                className="w-14 h-16 lg:w-24 lg:h-28 animate-gentle-bob"
              />
            </div>

            {/* Coins Earned Card */}
            <div className="mt-1.5 w-full rounded-xl bg-[#FFFDF8] border-2 border-[#D97706] px-2.5 py-1.5 lg:px-3 lg:py-2 text-[11px] lg:text-xs font-bold text-[#4A3222] tabular-nums">
              <div className="flex items-center justify-between font-extrabold text-[#92400E]">
                <span className="inline-flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-[#D97706]" aria-hidden="true" />
                  Coins Earned
                </span>
                <span className="font-display text-sm lg:text-base text-[#B45309]">
                  +{result.netCoins}
                </span>
              </div>
              <div className="mt-0.5 pt-0.5 lg:mt-1 lg:pt-1 border-t border-[#F3E5CA] flex flex-wrap items-center justify-center gap-x-2 text-[10px] lg:text-[11px] text-[#6E513E]">
                <span>Hugs +{result.hugCoins}</span>
                {result.speedBonusCoins > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#059669]">Speed +{result.speedBonusCoins}</span>
                  </>
                )}
                {result.jeoPenaltyCoins > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#DC2626]">Jeo -{result.jeoPenaltyCoins}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right Landscape Column: Summary, Stats, Roster, Badges & Actions */}
          <div className="min-w-0 flex flex-col justify-between gap-1.5 sm:gap-2 lg:gap-3">
            <p className="text-[11px] lg:text-sm font-bold text-[#4A3222] text-center sm:text-left">
              {result.won
                ? result.jeoHits === 0
                  ? 'Ronnie dodged Jeo cleanly and hugged everyone!'
                  : `Ronnie hugged all ${result.totalHousemates} housemates (${result.jeoHits} Jeo bonk${result.jeoHits > 1 ? 's' : ''} survived)!`
                : result.huggedCount === 0
                  ? 'They were quick this time — try baiting Jeo away from Gehlee!'
                  : `So close! Ronnie caught ${result.huggedCount} of ${result.totalHousemates} housemates.`}
            </p>

            {/* Clean tabular stat strip */}
            <div className="py-2 border-y border-[#E2CDA7] flex items-center justify-around gap-1.5 sm:gap-2 text-center">
              <div className="min-w-0">
                <div className="font-display text-lg sm:text-xl lg:text-2xl font-bold text-[#D92654] tabular-nums">
                  {result.huggedCount}/{result.totalHousemates}
                </div>
                <div className="text-[10px] sm:text-[11px] font-bold text-[#6E513E]">Hugs</div>
              </div>
              <div className="h-7 w-px bg-[#E2CDA7] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="font-display text-lg sm:text-xl lg:text-2xl font-bold text-[#244EC2] tabular-nums">
                  {result.won ? formatClearTime(result.elapsedSec) : '0.0s'}
                </div>
                <div className="text-[10px] sm:text-[11px] font-bold text-[#6E513E]">
                  {result.won ? 'Clear time' : 'Time left'}
                </div>
              </div>
              {result.bestElapsedSec !== null && (
                <>
                  <div className="h-7 w-px bg-[#E2CDA7] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="font-display text-lg sm:text-xl lg:text-2xl font-bold text-[#2B1B12] tabular-nums">
                      {formatClearTime(result.bestElapsedSec)}
                    </div>
                    <div className="text-[10px] sm:text-[11px] font-bold text-[#6E513E]">Best</div>
                  </div>
                </>
              )}
              <div className="h-7 w-px bg-[#E2CDA7] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="font-display text-lg sm:text-xl lg:text-2xl font-bold text-[#9A4B16] tabular-nums">
                  {result.jeoHits}
                </div>
                <div className="text-[10px] sm:text-[11px] font-bold text-[#6E513E]">Jeo Hits</div>
              </div>
            </div>

            {/* Deployed housemate roster summary (Gehlee turns GOLD when hugged) */}
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
              {deployedProfiles.map((profile) => {
                const isHugged = huggedSet.has(profile.id);
                const isGehlee = profile.id === 'gehlee';
                return (
                  <div key={profile.id} className="flex flex-col items-center gap-0.5 min-w-0">
                    <div
                      className={`relative transition-all duration-300 ${
                        isHugged
                          ? isGehlee
                            ? 'opacity-100 drop-shadow-[0_0_6px_rgba(245,158,11,0.75)]'
                            : 'opacity-100'
                          : 'opacity-45 grayscale'
                      }`}
                    >
                      <HousematePortrait
                        profile={profile}
                        hugged={isHugged}
                        goldOutline={isGehlee}
                        className="w-8 h-8 sm:w-9 sm:h-9"
                      />
                      {isHugged && (
                        <span
                          className={`animate-pop-in absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-[#FFF9EE] flex items-center justify-center ${
                            isGehlee ? 'bg-[#D97706]' : 'bg-[#E83663]'
                          }`}
                          aria-hidden="true"
                        >
                          <Check className="w-2.5 h-2.5 text-white stroke-[3.5]" />
                        </span>
                      )}
                    </div>
                    <span
                      className={`text-[10px] font-extrabold truncate max-w-full ${
                        isGehlee && isHugged ? 'text-[#B45309]' : 'text-[#4A3222]'
                      }`}
                    >
                      {profile.name}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Newly unlocked achievement badges */}
            {result.newlyUnlockedBadges.length > 0 && (
              <div className="min-w-0 rounded-xl bg-[#FEF3C7] border-2 border-[#D97706] px-2.5 py-1.5 flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide text-[#92400E]">
                    <Award className="w-3.5 h-3.5 text-[#D97706] shrink-0" aria-hidden="true" />
                    Badge Unlocked!
                  </span>
                  <p className="font-display text-xs sm:text-sm font-bold text-[#2B1B12] truncate">
                    {result.newlyUnlockedBadges.map((b) => b.title).join(' · ')}
                  </p>
                </div>

                {hasUnclaimed ? (
                  <button
                    type="button"
                    onClick={onClaimUnlocked}
                    className="ui-btn shrink-0 px-2.5 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-[11px] font-extrabold border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] cursor-pointer whitespace-nowrap"
                  >
                    Claim Reward
                  </button>
                ) : (
                  <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-extrabold text-[#059669] whitespace-nowrap">
                    <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
                    Claimed
                  </span>
                )}
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-row items-center justify-center gap-1.5 sm:gap-2 pt-0.5">
              <button
                type="button"
                onClick={onPlayAgain}
                className="ui-btn flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-2.5 rounded-2xl bg-[#059669] hover:bg-[#047857] text-white font-display text-base sm:text-lg lg:text-xl font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" aria-hidden="true" />
                <span>Play Again</span>
              </button>

              <button
                type="button"
                onClick={onOpenAchievements}
                className="ui-btn shrink-0 inline-flex items-center justify-center gap-1 px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-2xl bg-[#FDE68A] hover:bg-[#FCD34D] text-[#2B1B12] font-extrabold text-xs sm:text-sm border-[3px] border-[#2B1B12] cursor-pointer whitespace-nowrap"
              >
                <Award className="w-4 h-4 text-[#9A4B16] shrink-0" aria-hidden="true" />
                <span>Badges</span>
              </button>

              <button
                type="button"
                onClick={onMainMenu}
                className="ui-btn shrink-0 inline-flex items-center justify-center gap-1 px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-2xl bg-[#F3E5CA] hover:bg-[#E7D0A5] text-[#2B1B12] font-extrabold text-xs sm:text-sm border-[3px] border-[#2B1B12] cursor-pointer whitespace-nowrap"
              >
                <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Menu</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
