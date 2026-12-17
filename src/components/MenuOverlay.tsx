import {
  ArrowLeft,
  Award,
  BookOpen,
  Coins,
  HelpCircle,
  Lock,
  Play,
  Settings,
  ShoppingBag,
  Trophy,
  Users,
} from 'lucide-react';
import {
  applyEquippedSkinToProfile,
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  formatClearTime,
  formatDuration,
  getClaimableTiers,
  getHighestUnlockedBadgeTitle,
  HOUSEMATE_PROFILES,
  SHOP_SKINS,
} from '../game/config';
import type { BestRecordsMap, CareerStats, DifficultyId } from '../game/types';
import { HousematePortrait, JeoPortrait, RonnieFigure } from './CharacterAvatar';
import { PWAInstallButton } from './PWAInstallButton';

export type MenuView = 'menu' | 'singleplayer';

const DIFFICULTY_SUBTITLES: Record<DifficultyId, string> = {
  chill: 'Calmer Jeo · relaxed pace',
  classic: 'Standard house pace & Jeo guard',
  rush: 'Same pace · intense 2:00 clock',
};

interface MenuOverlayProps {
  menuView: MenuView;
  playerName: string;
  coins: number;
  difficulty: DifficultyId;
  bestRecords: BestRecordsMap;
  careerStats: CareerStats;
  equippedSkins?: Record<string, string>;
  ownedSkinsCount?: number;
  mpNotice: boolean;
  onSetMenuView: (view: MenuView) => void;
  onSelectDifficulty: (id: DifficultyId) => void;
  onStart: () => void;
  onOpenAchievements: () => void;
  onOpenHousemates: (initialId?: string) => void;
  onOpenShop: () => void;
  onOpenHowToPlay: () => void;
  onOpenSettings: () => void;
  onClickMultiplayer: () => void;
}

export function MenuOverlay({
  menuView,
  playerName,
  coins,
  difficulty,
  bestRecords,
  careerStats,
  equippedSkins,
  ownedSkinsCount = 0,
  mpNotice,
  onSetMenuView,
  onSelectDifficulty,
  onStart,
  onOpenAchievements,
  onOpenHousemates,
  onOpenShop,
  onOpenHowToPlay,
  onOpenSettings,
  onClickMultiplayer,
}: MenuOverlayProps) {
  const topBadgeTitle = getHighestUnlockedBadgeTitle(careerStats);
  const claimableCount = getClaimableTiers(careerStats).length;

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center lg:p-4 bg-[#221710]/55 backdrop-blur-[2px] animate-backdrop-in">
      <div className="relative w-full h-full lg:h-auto lg:max-w-[900px] lg:max-h-[calc(100dvh-1.5rem)] rounded-none lg:rounded-3xl bg-[#FFF9EE] border-0 lg:border-[3px] border-[#2B1B12] lg:shadow-[0_10px_0_#2B1B12,0_24px_48px_rgba(0,0,0,0.45)] px-3.5 py-2 sm:px-5 sm:py-2.5 lg:px-7 lg:py-5 flex flex-col justify-between overflow-hidden lg:overflow-y-auto animate-pop-in">
        {/* Top Utility Bar: Back/Greeting + Transparent Coins, ? & Settings */}
        <div className="flex items-center justify-between gap-2 pb-1.5 lg:pb-2.5 border-b border-[#E5CFA9] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {menuView === 'singleplayer' && (
              <button
                type="button"
                onClick={() => onSetMenuView('menu')}
                className="inline-flex items-center gap-1 px-2.5 py-1 lg:px-3 lg:py-1.5 rounded-xl bg-[#F3E5CA] hover:bg-[#E7D0A5] border-2 border-[#2B1B12] text-xs lg:text-sm font-extrabold text-[#2B1B12] cursor-pointer whitespace-nowrap ui-btn animate-tab-switch"
              >
                <ArrowLeft className="w-3.5 h-3.5 lg:w-4 lg:h-4 shrink-0" aria-hidden="true" />
                <span>Back</span>
              </button>
            )}
            <p
              key={menuView}
              className="text-[11px] lg:text-xs font-extrabold uppercase tracking-wider text-[#9A4B16] truncate animate-tab-switch"
            >
              {menuView === 'menu' ? `Hi, ${playerName}!` : 'Single Player Setup'}
            </p>
          </div>

          <div className="flex items-center gap-2 lg:gap-3 shrink-0">
            <PWAInstallButton />

            {/* Coin Wallet (icon + value, no background) */}
            <div
              className="inline-flex items-center gap-1 text-xs lg:text-sm font-extrabold text-[#92400E] tabular-nums"
              aria-label={`Wallet balance ${coins} coins`}
            >
              <Coins className="w-4 h-4 lg:w-5 lg:h-5 text-[#D97706] shrink-0" aria-hidden="true" />
              <span>{coins.toLocaleString()}</span>
            </div>

            {/* ? About & How to Play (icon only, no background) */}
            <button
              type="button"
              onClick={onOpenHowToPlay}
              aria-label="About and how to play"
              title="About & How to play"
              className="w-7 h-7 lg:w-9 lg:h-9 flex items-center justify-center text-[#244EC2] hover:opacity-80 cursor-pointer ui-icon-btn"
            >
              <HelpCircle className="w-5 h-5 lg:w-6 lg:h-6" />
            </button>

            {/* Settings (icon only, no background) */}
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Settings"
              title="Settings"
              className="w-7 h-7 lg:w-9 lg:h-9 flex items-center justify-center text-[#2B1B12] hover:opacity-80 cursor-pointer ui-icon-btn"
            >
              <Settings className="w-5 h-5 lg:w-6 lg:h-6" />
            </button>
          </div>
        </div>

        {/* SCREEN 1: MAIN MENU */}
        {menuView === 'menu' ? (
          <div
            key="menu-home"
            className="my-auto py-1 lg:py-3 grid grid-cols-1 sm:grid-cols-[1fr_1.06fr] lg:grid-cols-[1fr_350px] gap-3 sm:gap-5 lg:gap-7 items-center animate-tab-switch"
          >
            {/* Left Showcase: Title + Ronnie */}
            <div className="flex flex-col items-center sm:items-start text-center sm:text-left">
              <h1 className="font-display text-3xl sm:text-[32px] lg:text-5xl font-bold leading-[1.02] tracking-tight text-balance">
                <span className="text-[#E83663] title-stroke block">Hug a</span>
                <span className="text-[#244EC2] title-stroke block">Housemate</span>
              </h1>

              <p className="mt-1.5 lg:mt-2.5 text-[11px] lg:text-sm font-bold text-[#4A3222] max-w-[36ch] leading-snug">
                Hug all {HOUSEMATE_PROFILES.length} housemates before time runs out, collect power-ups, and dodge Jeo!
              </p>

              <div className="mt-2.5 lg:mt-4 flex items-center justify-center sm:justify-start gap-4 sm:gap-5 lg:gap-6">
                <div className="relative flex flex-col items-center shrink-0">
                  <div
                    className="w-20 sm:w-24 lg:w-32 h-4 sm:h-4.5 lg:h-5.5 rounded-full bg-[#E5C17B]/65 border-2 border-[#D4A34F] absolute -bottom-0.5 animate-soft-ring"
                    aria-hidden="true"
                  />
                  <RonnieFigure
                    pose="wave"
                    skinId={equippedSkins?.ronnie}
                    className="w-20 h-24 sm:w-24 sm:h-28 lg:w-32 lg:h-36 relative z-10 animate-gentle-bob"
                  />
                </div>

                <div className="text-left text-xs sm:text-sm lg:text-[15px] font-bold text-[#6E513E] space-y-1 lg:space-y-1.5 tabular-nums">
                  <p>Total Hugs: {careerStats.totalHugs.toLocaleString()}</p>
                  <p>Wins: {careerStats.gamesWon.toLocaleString()} / {careerStats.gamesPlayed.toLocaleString()}</p>
                  {topBadgeTitle && <p className="text-[#9A4B16] font-extrabold">{topBadgeTitle}</p>}
                </div>
              </div>
            </div>

            {/* Right Menu Stack */}
            <div className="flex flex-col gap-1.5 lg:gap-2.5">
              <button
                type="button"
                onClick={() => onSetMenuView('singleplayer')}
                className="w-full inline-flex items-center justify-between gap-2.5 px-4 py-2 lg:px-5 lg:py-3.5 rounded-2xl bg-[#D92654] hover:bg-[#C41E49] text-white border-[2.5px] lg:border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] lg:shadow-[0_5px_0_#2B1B12] cursor-pointer text-left ui-btn"
              >
                <div className="flex items-center gap-2.5 lg:gap-3">
                  <Play className="w-5 h-5 lg:w-6 lg:h-6 fill-white shrink-0" aria-hidden="true" />
                  <div>
                    <div className="font-display text-lg lg:text-2xl font-bold leading-none">
                      Single Player
                    </div>
                    <div className="text-[10px] lg:text-[11px] font-bold text-[#FFE4EC] mt-0.5">
                      Chill · Classic · Rush
                    </div>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={onClickMultiplayer}
                className="w-full inline-flex items-center justify-between gap-2.5 px-4 py-1.5 lg:px-5 lg:py-3 rounded-2xl bg-[#EDE1C8] hover:bg-[#E5D5B4] text-[#6E513E] border-2 border-[#C7B089] cursor-pointer text-left ui-btn"
              >
                <div className="flex items-center gap-2.5 lg:gap-3">
                  <Users className="w-4 h-4 lg:w-5 lg:h-5 shrink-0" aria-hidden="true" />
                  <div>
                    <div className="font-display text-base lg:text-lg font-bold leading-none">Multiplayer</div>
                    <div
                      className={`text-[10px] lg:text-[11px] font-extrabold mt-0.5 transition-colors duration-200 ${
                        mpNotice ? 'text-[#D92654]' : 'text-[#9A4B16]'
                      }`}
                    >
                      {mpNotice ? 'Multiplayer is launching soon!' : 'Coming Soon'}
                    </div>
                  </div>
                </div>
                <Lock className="w-4 h-4 shrink-0 text-[#8D6E53]" aria-hidden="true" />
              </button>

              <div className="grid grid-cols-3 gap-1.5 lg:gap-2">
                <button
                  type="button"
                  onClick={() => onOpenHousemates('gehlee')}
                  className="inline-flex flex-col items-start justify-center gap-0.5 px-2.5 py-1.5 lg:px-3 lg:py-2.5 rounded-xl lg:rounded-2xl bg-[#FFE4EC] hover:bg-[#FECDD3] text-[#2B1B12] border-2 lg:border-[2.5px] border-[#2B1B12] shadow-[0_3px_0_#2B1B12] lg:shadow-[0_4px_0_#2B1B12] cursor-pointer ui-btn"
                >
                  <div className="flex items-center gap-1 font-display text-xs sm:text-sm lg:text-base font-bold">
                    <BookOpen className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-[#D92654] shrink-0" aria-hidden="true" />
                    <span>Cast</span>
                  </div>
                  <span className="text-[9.5px] lg:text-[11px] font-bold text-[#6E513E]">Chibis &amp; Info</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenAchievements}
                  className="inline-flex flex-col items-start justify-center gap-0.5 px-2.5 py-1.5 lg:px-3 lg:py-2.5 rounded-xl lg:rounded-2xl bg-[#F3E5CA] hover:bg-[#E7D0A5] text-[#2B1B12] border-2 lg:border-[2.5px] border-[#2B1B12] shadow-[0_3px_0_#2B1B12] lg:shadow-[0_4px_0_#2B1B12] cursor-pointer ui-btn"
                >
                  <div className="flex items-center gap-1 font-display text-xs sm:text-sm lg:text-base font-bold">
                    <Award className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-[#9A4B16] shrink-0" aria-hidden="true" />
                    <span>Badges</span>
                  </div>
                  <span
                    className={`text-[9.5px] lg:text-[11px] font-extrabold tabular-nums ${
                      claimableCount > 0 ? 'text-[#059669]' : 'text-[#6E513E]'
                    }`}
                  >
                    {claimableCount > 0 ? `${claimableCount} Ready to Claim` : 'Tasks & Records'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onOpenShop}
                  className="inline-flex flex-col items-start justify-center gap-0.5 px-2.5 py-1.5 lg:px-3 lg:py-2.5 rounded-xl lg:rounded-2xl bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#2B1B12] border-2 lg:border-[2.5px] border-[#2B1B12] shadow-[0_3px_0_#2B1B12] lg:shadow-[0_4px_0_#2B1B12] cursor-pointer ui-btn"
                >
                  <div className="flex items-center gap-1 font-display text-xs sm:text-sm lg:text-base font-bold">
                    <ShoppingBag className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-[#D97706] shrink-0" aria-hidden="true" />
                    <span>Shop</span>
                  </div>
                  <span className="text-[9.5px] lg:text-[11px] font-extrabold text-[#9A4B16]">
                    {ownedSkinsCount > 0 ? `${ownedSkinsCount}/${SHOP_SKINS.length} Skins` : 'House Skins'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* SCREEN 2: SINGLE PLAYER SETUP (Left: Ronnie + 10 Housemates w/ Gold Gehlee + Jeo | Right: 1-Col Stacked Difficulty + Start) */
          <div
            key="menu-singleplayer"
            className="my-auto py-1 lg:py-2.5 grid grid-cols-1 sm:grid-cols-[265px_1fr] lg:grid-cols-[295px_1fr] gap-3 lg:gap-6 items-center animate-tab-switch"
          >
            {/* Left Focal Stage */}
            <div className="flex flex-col items-center justify-center rounded-2xl bg-[#F6E8CC] border-2 border-[#DEC498] py-2 px-3 lg:py-3 lg:px-3.5">
              <div className="relative flex flex-col items-center">
                <div
                  className="w-16 lg:w-24 h-4 lg:h-6 rounded-full bg-[#E5C17B]/65 border-2 border-[#D4A34F] absolute -bottom-0.5 animate-soft-ring"
                  aria-hidden="true"
                />
                <RonnieFigure
                  pose="wave"
                  skinId={equippedSkins?.ronnie}
                  className="w-14 h-16 sm:w-16 sm:h-18 lg:w-24 lg:h-28 relative z-10 animate-gentle-bob"
                />
              </div>

              <div className="mt-1.5 lg:mt-2.5 w-full pt-1.5 lg:pt-2.5 border-t border-[#DEC498]">
                <div className="grid grid-cols-5 gap-1 lg:gap-1.5 justify-items-center">
                  {HOUSEMATE_PROFILES.map((baseHm) => {
                    const hm = applyEquippedSkinToProfile(baseHm, equippedSkins);
                    const isGehlee = hm.id === 'gehlee';
                    return (
                      <button
                        key={hm.id}
                        type="button"
                        onClick={() => onOpenHousemates(hm.id)}
                        title={`View ${hm.name} info`}
                        className="flex flex-col items-center cursor-pointer ui-icon-btn"
                      >
                        <HousematePortrait
                          profile={hm}
                          goldOutline={isGehlee}
                          className={`w-6 h-6 sm:w-7 sm:h-7 lg:w-9 lg:h-9 ${
                            isGehlee ? 'drop-shadow-[0_0_5px_rgba(245,158,11,0.55)]' : ''
                          }`}
                        />
                        <span
                          className={`mt-0.5 text-[8.5px] lg:text-[9.5px] font-extrabold leading-tight ${
                            isGehlee ? 'text-[#B45309]' : 'text-[#5A3F2D]'
                          }`}
                        >
                          {hm.name}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => onOpenHousemates('jeo')}
                  className="mt-1.5 pt-1.5 lg:mt-2 lg:pt-2 w-full border-t border-[#DEC498] flex items-center justify-center gap-2 cursor-pointer hover:opacity-90 ui-btn"
                >
                  <JeoPortrait alert skinId={equippedSkins?.jeo} className="w-6 h-6 lg:w-8 lg:h-8 shrink-0" />
                  <p className="text-[10px] lg:text-[11px] font-extrabold text-[#7C2332] text-left leading-tight">
                    Jeo guards Gehlee (tap any portrait for info).
                  </p>
                </button>
              </div>
            </div>

            {/* Right Column: 1-Column Stacked Difficulty Selector + Start Game */}
            <div className="flex flex-col gap-1.5 lg:gap-2.5">
              <div>
                <h2 className="font-display text-lg lg:text-2xl font-bold text-[#2B1B12]">
                  Choose Difficulty
                </h2>
              </div>

              <div role="radiogroup" aria-label="Choose difficulty" className="flex flex-col gap-1.5 lg:gap-2">
                {DIFFICULTY_ORDER.map((id) => {
                  const cfg = DIFFICULTIES[id];
                  const active = id === difficulty;
                  const rec = bestRecords[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onSelectDifficulty(id)}
                      className={`w-full flex items-center justify-between gap-2.5 px-3 py-1.5 lg:px-4 lg:py-2.5 rounded-xl lg:rounded-2xl border-2 lg:border-[2.5px] text-left cursor-pointer ui-btn ${
                        active
                          ? 'bg-[#2B1B12] text-[#FFF9EE] border-[#2B1B12] shadow-[0_3px_0_#D92654] lg:shadow-[0_4px_0_#D92654] scale-[1.01]'
                          : 'bg-[#F6E8CC] hover:bg-[#EFE0C3] text-[#2B1B12] border-[#D7BD8E]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-display text-base lg:text-lg font-bold leading-none">
                            {cfg.label}
                          </span>
                          <span
                            className={`text-[11px] lg:text-xs font-extrabold tabular-nums transition-colors duration-200 ${
                              active ? 'text-[#FDE68A]' : 'text-[#9A4B16]'
                            }`}
                          >
                            {formatDuration(cfg.durationSec)}
                          </span>
                        </div>
                        <p
                          className={`mt-0.5 text-[10px] lg:text-[11px] font-bold truncate transition-colors duration-200 ${
                            active ? 'text-[#E7D5BA]' : 'text-[#6E513E]'
                          }`}
                        >
                          {DIFFICULTY_SUBTITLES[id]}
                        </p>
                      </div>

                      <div className="shrink-0 text-right tabular-nums">
                        {rec.bestElapsedSec !== null ? (
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] lg:text-xs font-extrabold transition-colors duration-200 ${
                              active ? 'text-[#6EE7B7]' : 'text-[#059669]'
                            }`}
                          >
                            <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                            {formatClearTime(rec.bestElapsedSec)}
                          </span>
                        ) : (
                          <span
                            className={`text-[10px] lg:text-[11px] font-bold transition-colors duration-200 ${
                              active ? 'text-[#C9B39B]' : 'text-[#8D6E53]'
                            }`}
                          >
                            No record
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onStart}
                className="mt-0.5 lg:mt-1 w-full inline-flex items-center justify-center gap-2 px-6 py-2 lg:px-7 lg:py-3.5 rounded-2xl bg-[#D92654] hover:bg-[#C41E49] text-white font-display text-lg lg:text-2xl font-bold border-[2.5px] lg:border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] lg:shadow-[0_6px_0_#2B1B12] active:shadow-[0_2px_0_#2B1B12] cursor-pointer whitespace-nowrap ui-btn"
              >
                <Play className="w-5 h-5 lg:w-6 lg:h-6 fill-white shrink-0" aria-hidden="true" />
                <span>Start Game</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
