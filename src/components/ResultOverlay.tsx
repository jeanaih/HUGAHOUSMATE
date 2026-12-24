import { Award, Check, Coins, Home, Play, RotateCcw, Star } from 'lucide-react';
import {
  applyEquippedSkinToProfile,
  DIFFICULTIES,
  formatClearTime,
  formatDuration,
  getDifficultyDurationSec,
  getDifficultyLabel,
  HOUSEMATE_PROFILES,
} from '../game/config';
import { getStarsForHugRound } from '../game/rank';
import type { GameResult } from '../game/types';
import { HousematePortrait, JeoFigure, RonnieFigure } from './CharacterAvatar';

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
  const isDefender = result.role === 'jeo';
  const activeDiffLabel = getDifficultyLabel(result.difficulty, result.role ?? 'ronnie');
  const activeDurationSec = getDifficultyDurationSec(result.difficulty, result.role ?? 'ronnie');
  const gehleeHuggedInJeo = isDefender && !result.won && huggedSet.has('gehlee');
  const rankStarDelta = getStarsForHugRound(result.won, result.stars);
  const deployedProfiles = result.deployedIds
    .map((id) => HOUSEMATE_PROFILES.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => applyEquippedSkinToProfile(p, equippedSkins));

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-2 sm:p-4 bg-[#221710]/72 backdrop-blur-[3px] animate-backdrop-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="result-title"
        className="w-full max-w-2xl max-h-[calc(100dvh-1rem)] rounded-2xl sm:rounded-3xl bg-[#FFF9EE] border-[3px] border-[#2B1B12] shadow-[0_8px_0_#2B1B12,0_20px_40px_rgba(0,0,0,0.48)] overflow-hidden flex flex-col animate-pop-in"
      >
        {/* Top Banner Strip */}
        <div
          className={`shrink-0 px-4 py-2.5 sm:px-6 sm:py-3.5 border-b-[3px] border-[#2B1B12] flex items-center justify-between gap-3 ${
            result.won
              ? 'bg-gradient-to-r from-[#FCE7F3] via-[#FEF3C7] to-[#DCFCE7]'
              : 'bg-gradient-to-r from-[#F3E5CA] to-[#EFE0C3]'
          }`}
        >
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-[#9A4B16]">
              {isDefender
                ? `${activeDiffLabel} (${formatDuration(activeDurationSec)}) · Jeo Mode`
                : `${cfg.label} Mode ${result.isNewBest ? '· New Best!' : ''}`}
            </p>
            <h2
              id="result-title"
              className={`font-display text-xl sm:text-2xl font-bold leading-tight truncate ${
                result.won ? 'text-[#D92654]' : 'text-[#2B1B12]'
              }`}
            >
              {isDefender
                ? result.won
                  ? 'Housemates Safe!'
                  : gehleeHuggedInJeo
                    ? 'Gehlee Got Hugged!'
                    : 'Ronnie Won!'
                : result.won
                  ? 'Mission Accomplished!'
                  : "Time's Up!"}
            </h2>
          </div>

          <div
            className="flex items-center gap-1 shrink-0"
            aria-label={result.won ? `Earned ${result.stars} out of 3 stars` : '0 out of 3 stars'}
          >
            {[1, 2, 3].map((idx) => {
              const filled = idx <= result.stars;
              return (
                <Star
                  key={idx}
                  style={filled ? { animationDelay: `${idx * 110}ms` } : undefined}
                  className={`${idx === 2 ? 'w-7 h-7 sm:w-8 sm:h-8 -translate-y-0.5' : 'w-6 h-6 sm:w-7 sm:h-7'} ${
                    filled
                      ? 'text-[#D97706] fill-[#FBBF24] animate-star-pop drop-shadow-[0_2px_0_#2B1B12]'
                      : 'text-[#C8B498] fill-[#EFE3CE]'
                  }`}
                  aria-hidden="true"
                />
              );
            })}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 p-3 sm:p-5 overflow-y-auto flex flex-col gap-2.5 sm:gap-3.5">
          {/* Character + Coins & Stats Row */}
          <div className="grid grid-cols-1 sm:grid-cols-[175px_minmax(0,1fr)] gap-3 items-stretch">
            {/* Character + Coin Card */}
            <div className="rounded-2xl bg-[#F6E8CC] border-2 border-[#DEC498] p-2.5 sm:p-3 flex sm:flex-col items-center justify-between sm:justify-center gap-2.5 text-center">
              <div className="shrink-0">
                {result.role === 'jeo' ? (
                  <JeoFigure
                    pose={result.won ? 'bonk' : 'guard'}
                    skinId={equippedSkins?.jeo}
                    className="w-16 h-16 sm:w-20 sm:h-24 animate-gentle-bob"
                  />
                ) : (
                  <RonnieFigure
                    pose={result.won ? 'hug' : 'tired'}
                    skinId={equippedSkins?.ronnie}
                    className="w-14 h-16 sm:w-20 sm:h-24 animate-gentle-bob"
                  />
                )}
              </div>

              <div className="flex-1 sm:flex-none sm:w-full rounded-xl bg-[#FFFDF8] border-2 border-[#D97706] px-2.5 py-1.5 text-[11px] font-bold text-[#4A3222] tabular-nums">
                <div className="flex items-center justify-between font-extrabold text-[#92400E]">
                  <span className="inline-flex items-center gap-1">
                    <Coins className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
                    Coins
                  </span>
                  <span className="font-display text-sm sm:text-base text-[#B45309]">
                    +{result.netCoins}
                  </span>
                </div>
                <div className="mt-0.5 pt-0.5 border-t border-[#F3E5CA] flex flex-wrap items-center justify-center gap-x-1.5 text-[10px] text-[#6E513E]">
                  <span>{result.role === 'jeo' ? `Bonks +${result.hugCoins}` : `Hugs +${result.hugCoins}`}</span>
                  {result.speedBonusCoins > 0 && (
                    <span className="text-[#059669]">
                      · {result.role === 'jeo' ? `Saved +${result.speedBonusCoins}` : `Speed +${result.speedBonusCoins}`}
                    </span>
                  )}
                  {result.jeoPenaltyCoins > 0 && (
                    <span className="text-[#DC2626]">· Jeo -{result.jeoPenaltyCoins}</span>
                  )}
                </div>
              </div>
              <div
                className={`mt-1.5 flex-1 sm:flex-none sm:w-full rounded-xl border-2 px-2.5 py-1 text-[11px] font-extrabold flex items-center justify-between gap-1.5 tabular-nums ${
                  rankStarDelta > 0
                    ? 'bg-[#FEF9C3] border-[#CA8A04] text-[#854D0E]'
                    : 'bg-[#FEE2E2] border-[#DC2626] text-[#991B1B]'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <Star
                    className={`w-3.5 h-3.5 ${
                      rankStarDelta > 0 ? 'fill-[#FACC15] text-[#B45309]' : 'text-[#DC2626]'
                    }`}
                    aria-hidden="true"
                  />
                  Rank
                </span>
                <span className="font-display text-sm sm:text-base">
                  {rankStarDelta > 0 ? `+${rankStarDelta} ★` : `${rankStarDelta} ★`}
                </span>
              </div>
            </div>

            {/* Right Stats + Housemate Grid */}
            <div className="min-w-0 flex flex-col justify-between gap-2.5">
              <p className="text-xs sm:text-sm font-bold text-[#4A3222] text-center sm:text-left leading-snug">
                {isDefender
                  ? result.won
                    ? `Jeo protected ${result.savedCount ?? 0} of ${result.totalHousemates} housemates with ${result.jeoHits} mop bonk${result.jeoHits === 1 ? '' : 's'}!`
                    : gehleeHuggedInJeo
                      ? 'Ronnie hugged Gehlee! Instant defeat — protect Gehlee at all costs!'
                      : `Ronnie hugged all ${result.totalHousemates} housemates before time ran out.`
                  : result.won
                    ? result.jeoHits === 0
                      ? 'Ronnie dodged Jeo cleanly and hugged everyone!'
                      : `Ronnie hugged all ${result.totalHousemates} housemates (${result.jeoHits} Jeo bonk${result.jeoHits > 1 ? 's' : ''} survived)!`
                    : result.huggedCount === 0
                      ? 'They were quick this time — try baiting Jeo away from Gehlee!'
                      : `So close! Ronnie caught ${result.huggedCount} of ${result.totalHousemates} housemates.`}
              </p>

              {/* Uniform Stat Boxes */}
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 text-center">
                <div className="rounded-xl bg-[#F6E8CC] border border-[#DEC498] py-1.5 px-1">
                  <div className="font-display text-base sm:text-lg font-bold text-[#D92654] tabular-nums leading-tight">
                    {result.role === 'jeo'
                      ? `${result.savedCount ?? Math.max(0, result.totalHousemates - result.huggedCount)}/${result.totalHousemates}`
                      : `${result.huggedCount}/${result.totalHousemates}`}
                  </div>
                  <div className="text-[10px] font-extrabold text-[#6E513E]">
                    {result.role === 'jeo' ? 'Saved' : 'Hugs'}
                  </div>
                </div>
                <div className="rounded-xl bg-[#F6E8CC] border border-[#DEC498] py-1.5 px-1">
                  <div className="font-display text-base sm:text-lg font-bold text-[#244EC2] tabular-nums leading-tight">
                    {result.won ? formatClearTime(result.elapsedSec) : '0.0s'}
                  </div>
                  <div className="text-[10px] font-extrabold text-[#6E513E]">
                    {result.role === 'jeo' ? 'Defended' : 'Time'}
                  </div>
                </div>
                {result.role !== 'jeo' && result.bestElapsedSec !== null && (
                  <div className="hidden sm:block rounded-xl bg-[#F6E8CC] border border-[#DEC498] py-1.5 px-1">
                    <div className="font-display text-base sm:text-lg font-bold text-[#2B1B12] tabular-nums leading-tight">
                      {formatClearTime(result.bestElapsedSec)}
                    </div>
                    <div className="text-[10px] font-extrabold text-[#6E513E]">Best</div>
                  </div>
                )}
                <div className="rounded-xl bg-[#F6E8CC] border border-[#DEC498] py-1.5 px-1">
                  <div className="font-display text-base sm:text-lg font-bold text-[#9A4B16] tabular-nums leading-tight">
                    {result.jeoHits}
                  </div>
                  <div className="text-[10px] font-extrabold text-[#6E513E]">
                    {result.role === 'jeo' ? 'Bonks' : 'Jeo Hits'}
                  </div>
                </div>
              </div>

              {/* Housemate Roster */}
              <div className="grid grid-cols-5 gap-1.5">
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
            </div>
          </div>

          {/* Newly Unlocked Badges Banner */}
          {result.newlyUnlockedBadges.length > 0 && (
            <div className="rounded-2xl bg-[#FEF3C7] border-2 border-[#D97706] px-3 py-2 flex items-center justify-between gap-2.5">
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
                  className="ui-btn h-9 shrink-0 px-3 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-extrabold border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] cursor-pointer whitespace-nowrap"
                >
                  Claim Reward
                </button>
              ) : (
                <span className="shrink-0 inline-flex items-center gap-1 text-xs font-extrabold text-[#059669] whitespace-nowrap">
                  <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
                  Claimed
                </span>
              )}
            </div>
          )}

        </div>

        {/* Pinned Uniform Action Buttons */}
        <div className="shrink-0 px-3 py-2.5 sm:px-5 sm:py-3 border-t-2 border-[#E6D4B3] bg-[#FFF4DC] grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onPlayAgain}
            className="ui-btn h-10 sm:h-12 w-full inline-flex items-center justify-center gap-1.5 px-2.5 rounded-xl sm:rounded-2xl bg-[#059669] hover:bg-[#047857] text-white font-display text-xs sm:text-base font-bold border-[2.5px] border-[#2B1B12] shadow-[0_3px_0_#2B1B12] cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
            <span>Play Again</span>
          </button>

          <button
            type="button"
            onClick={onOpenAchievements}
            className="ui-btn h-10 sm:h-12 w-full inline-flex items-center justify-center gap-1.5 px-2.5 rounded-xl sm:rounded-2xl bg-[#FDE68A] hover:bg-[#FCD34D] text-[#2B1B12] font-display text-xs sm:text-base font-bold border-[2.5px] border-[#2B1B12] shadow-[0_3px_0_#2B1B12] cursor-pointer whitespace-nowrap"
          >
            <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#9A4B16] shrink-0" aria-hidden="true" />
            <span>Badges</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="ui-btn h-10 sm:h-12 w-full inline-flex items-center justify-center gap-1.5 px-2.5 rounded-xl sm:rounded-2xl bg-[#F3E5CA] hover:bg-[#E7D0A5] text-[#2B1B12] font-display text-xs sm:text-base font-bold border-[2.5px] border-[#2B1B12] shadow-[0_3px_0_#2B1B12] cursor-pointer whitespace-nowrap"
          >
            <Home className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
            <span>Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
}
