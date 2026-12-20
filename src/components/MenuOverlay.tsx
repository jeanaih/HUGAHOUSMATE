import {
  ArrowLeft,
  Flame,
  Gamepad2,
  HelpCircle,
  Heart,
  HeartHandshake,
  Mail,
  Palette,
  Pizza,
  Play,
  ShoppingBag,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import previewDonut from '../assets/images/preview_dowee_donut_1797657211934.jpg';
import previewHug from '../assets/images/preview_hug_game_1797657211517.jpg';
import previewPizza from '../assets/images/preview_pasa_picha_1797657212342.jpg';
import previewTag from '../assets/images/preview_tag_habulan_1797657211530.jpg';
import {
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  formatClearTime,
  formatDuration,
  getClaimableTiers,
} from '../game/config';
import type { CustomCharacterConfig } from '../game/customCharacter';
import type { LocalMiniGameConfig } from '../game/localMiniGameRunner';
import type { LocalTagStartOptions } from '../game/localTagRunner';
import { computeRankProgress, type RankState } from '../game/rank';
import type { BestRecordsMap, CareerStats, DifficultyId } from '../game/types';
import { buildPlayableCastList, CastAvatar } from './CastAvatar';
import { GroupPhotoCanvas } from './GroupPhotoCanvas';
import { PWAInstallButton } from './PWAInstallButton';
import { RankTierIcon } from './RankBadgeCard';

const TIKTOK_URL = 'https://www.tiktok.com/@urcreep';
const DONATION_PHONE = '09632596261';
const DONATION_QR_SRC = '/assets/GCash-MyQR-20122026104446.PNG.jpg';

function TikTokIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}

export type MenuView = 'menu' | 'singleplayer';
type SingleModeId = 'hug' | 'tag' | 'pasa_picha' | 'dowee_donut';

interface MenuOverlayProps {
  menuView: MenuView;
  playerName: string;
  difficulty: DifficultyId;
  bestRecords: BestRecordsMap;
  careerStats: CareerStats;
  rankState: RankState;
  equippedSkins?: Record<string, string>;
  customCharacters?: CustomCharacterConfig[];
  hugAvatarId?: string;
  unreadMailCount?: number;
  showNewbieInfoTip?: boolean;
  onDismissNewbieTip?: () => void;
  onSetMenuView: (view: MenuView) => void;
  onSelectDifficulty: (id: DifficultyId) => void;
  onSelectHugAvatar?: (id: string) => void;
  onStart: () => void;
  onStartSoloTag: (opts: Omit<LocalTagStartOptions, 'displayName' | 'equippedSkins'>) => void;
  onStartMiniGame: (
    opts: Omit<LocalMiniGameConfig, 'displayName' | 'equippedSkins'>,
  ) => void;
  onOpenProfile: () => void;
  onOpenInfo: (section?: 'hug' | 'tag' | 'pizza' | 'donut' | 'ranks' | 'cast', castId?: string) => void;
  onOpenShop: () => void;
  onOpenLeaderboard?: () => void;
  onOpenCustomize?: () => void;
  onOpenMail?: () => void;
  onClickMultiplayer: () => void;
}

export function MenuOverlay({
  menuView,
  playerName,
  difficulty,
  bestRecords,
  careerStats,
  rankState,
  equippedSkins,
  customCharacters = [],
  hugAvatarId = 'ronnie',
  unreadMailCount = 0,
  showNewbieInfoTip = false,
  onDismissNewbieTip,
  onSetMenuView,
  onSelectDifficulty,
  onSelectHugAvatar,
  onStart,
  onStartSoloTag,
  onStartMiniGame,
  onOpenProfile,
  onOpenInfo,
  onOpenShop,
  onOpenLeaderboard,
  onOpenCustomize,
  onOpenMail,
  onClickMultiplayer,
}: MenuOverlayProps) {
  const [selectedMode, setSelectedMode] = useState<SingleModeId>('hug');

  // Solo Tag / Habulan setup state
  const [tagTotal, setTagTotal] = useState<number>(18);
  const [tagChasers, setTagChasers] = useState<number>(2);
  const [tagRole, setTagRole] = useState<'tag_runner' | 'tag_chaser'>('tag_runner');
  const [tagDuration, setTagDuration] = useState<number>(120);
  const [tagChar, setTagChar] = useState<string>('ronnie');

  // Individual Domino's Pasa-Picha setup state
  const [ppSide, setPpSide] = useState<'a' | 'b'>('b'); // a = Defenders, b = Runners
  const [ppRunnerSize, setPpRunnerSize] = useState<2 | 3>(3);
  const [ppChar, setPpChar] = useState<string>('gehlee');

  // Individual Dowee Donut Dama setup state
  const [donutSide, setDonutSide] = useState<'a' | 'b'>('a'); // a = Choco, b = Strawberry
  const [donutChar, setDonutChar] = useState<string>('mikee');

  const [showDonation, setShowDonation] = useState<boolean>(false);
  const [donationCopied, setDonationCopied] = useState<boolean>(false);

  const playableCast = buildPlayableCastList(customCharacters);
  const claimableCount = getClaimableTiers(careerStats).length;
  const rank = computeRankProgress(rankState.stars);

  const safeAreaStyle =
    'pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[max(0.6rem,env(safe-area-inset-top))] pb-[max(0.6rem,env(safe-area-inset-bottom))]';

  // ---------------------------------------------------------------------------
  // VIEW 1: MAIN MENU (Clean group photo, unified Profile top-right, no coins)
  // ---------------------------------------------------------------------------
  if (menuView === 'menu') {
    return (
      <div
        className={`fixed inset-0 z-30 flex flex-col justify-between bg-gradient-to-b from-[#FDF5E3]/92 via-[#F8EBD0]/90 to-[#ECD6AC]/92 backdrop-blur-[4px] overflow-hidden ${safeAreaStyle}`}
      >
        {/* Top Bar: Profile button top-right (Settings stays in bottom row) */}
        <header className="w-full max-w-6xl mx-auto flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenProfile}
            className="relative ui-btn inline-flex items-center gap-1.5 pl-1.5 pr-3 py-1 rounded-2xl border-2 shadow-[0_3px_0_#2B1B12] cursor-pointer"
            style={{
              backgroundColor: rank.tier.bg,
              borderColor: '#2B1B12',
              color: rank.tier.text,
            }}
            aria-label={`Open Profile (${rank.label})`}
          >
            <RankTierIcon tierId={rank.tier.id} className="w-7 h-7 shrink-0" />
            <div className="text-left leading-none">
              <div className="text-[9px] font-extrabold uppercase tracking-wider opacity-75">
                Profile
              </div>
              <div className="font-display text-xs sm:text-sm font-bold whitespace-nowrap">
                {rank.shortLabel}
              </div>
            </div>
            {claimableCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#059669] text-white border-2 border-[#2B1B12] text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                {claimableCount}
              </span>
            )}
          </button>
        </header>

        {/* Center: Title + Hi, Name + Full-Body 18-Cast Group Photo */}
        <section className="w-full max-w-5xl mx-auto flex-1 min-h-0 flex flex-col items-center justify-center text-center gap-1 sm:gap-2 py-1">
          <div className="shrink-0">
            <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold leading-none tracking-tight uppercase title-stroke">
              <span className="text-[#E83663]">THE</span>{' '}
              <span className="text-[#244EC2]">HOUSEMATE</span>
            </h1>
            <p className="mt-1 sm:mt-1.5 font-display text-sm sm:text-lg font-bold text-[#5A3F2D]">
              Hi, <span className="text-[#2B1B12]">{playerName}</span>!
            </p>
            <p className="mt-1 sm:mt-2 text-[10px] sm:text-xs font-bold text-[#6E513E] px-2">
              💡 Tap to fullscreen • Open in Chrome for better experience
            </p>
          </div>

          {/* Full-Body 18-Cast Group Photo (No circles, no names, Jeo beside Gehlee, Primo beside Victoria) */}
          <div className="w-full max-w-[820px] flex items-center justify-center min-h-0 shrink">
            <GroupPhotoCanvas
              equippedSkins={equippedSkins}
              onSelectHousemate={(id) => onOpenInfo('cast', id)}
              className="max-h-[34dvh] sm:max-h-[38dvh] lg:max-h-[42dvh] w-auto max-w-full object-contain"
            />
          </div>

          {/* Primary CTAs + Secondary Row */}
          <div className="w-full max-w-md flex flex-col items-center gap-2 shrink-0">
            <div className="w-full grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onSetMenuView('singleplayer')}
                className="ui-btn h-11 sm:h-12 rounded-2xl bg-[#D92654] hover:bg-[#C41E49] text-white font-display text-base sm:text-lg font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-white" />
                <span>Single Player</span>
              </button>

              <button
                type="button"
                onClick={onClickMultiplayer}
                className="relative ui-btn h-11 sm:h-12 rounded-2xl bg-[#244EC2] hover:bg-[#1D40A6] text-white font-display text-base sm:text-lg font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Users className="w-4 h-4 sm:w-5 sm:h-5" />
                <span>Multiplayer</span>
                <span className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-full bg-[#F59E0B] text-[#2B1B12] text-[9px] font-extrabold uppercase tracking-wide border border-[#2B1B12] shadow-sm">
                  Maintenance
                </span>
              </button>
            </div>

            {/* Bottom Utility Row: Shop · Customize · Leaderboard · Mail (equal size) */}
            <div className="relative flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={onOpenShop}
                className="ui-btn inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl bg-[#FFF9EE] hover:bg-[#F3E5CA] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] font-display text-xs sm:text-sm font-bold text-[#2B1B12] cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 text-[#D97706]" />
                <span>Shop</span>
              </button>

              {onOpenCustomize && (
                <button
                  type="button"
                  onClick={onOpenCustomize}
                  className="relative ui-btn inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl bg-[#FFF9EE] hover:bg-[#F3E5CA] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] font-display text-xs sm:text-sm font-bold text-[#2B1B12] cursor-pointer"
                >
                  <Palette className="w-4 h-4 text-[#7C3AED]" />
                  <span>Customize</span>
                  {customCharacters.length > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#7C3AED] text-white border-2 border-[#2B1B12] text-[9.5px] font-extrabold flex items-center justify-center tabular-nums">
                      {customCharacters.length}
                    </span>
                  )}
                </button>
              )}

              {onOpenLeaderboard && (
                <button
                  type="button"
                  onClick={onOpenLeaderboard}
                  className="ui-btn inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl bg-[#FFF9EE] hover:bg-[#F3E5CA] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] font-display text-xs sm:text-sm font-bold text-[#2B1B12] cursor-pointer"
                >
                  <Trophy className="w-4 h-4 text-[#D97706]" />
                  <span>Leaderboard</span>
                </button>
              )}

              {onOpenMail && (
                <button
                  type="button"
                  onClick={onOpenMail}
                  className="relative ui-btn inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl bg-[#FFF9EE] hover:bg-[#F3E5CA] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] font-display text-xs sm:text-sm font-bold text-[#2B1B12] cursor-pointer"
                >
                  <Mail className="w-4 h-4 text-[#D92654]" />
                  <span>Mail</span>
                  {unreadMailCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D92654] text-white border-2 border-[#2B1B12] text-[9.5px] font-extrabold flex items-center justify-center tabular-nums">
                      {unreadMailCount}
                    </span>
                  )}
                </button>
              )}

              <PWAInstallButton />
            </div>
          </div>
        </section>

        <footer className="h-1 shrink-0" />

        {/* Bottom-right floating icons: Info + TikTok (no bg) */}
        <div className="absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] right-[max(0.75rem,env(safe-area-inset-right))] z-30 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              onDismissNewbieTip?.();
              onOpenInfo('hug');
            }}
            aria-label="Info"
            title="Info"
            className="ui-btn cursor-pointer bg-transparent border-none p-0 text-[#244EC2] drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]"
          >
            <HelpCircle className={`w-7 h-7 ${showNewbieInfoTip ? 'animate-pulse' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setShowDonation(true)}
            aria-label="Support the dev"
            title="Support the dev"
            className="ui-btn cursor-pointer bg-transparent border-none p-0 text-[#059669] drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]"
          >
            <HeartHandshake className="w-6 h-6" />
          </button>
          <a
            href={TIKTOK_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="TikTok"
            title="TikTok"
            className="ui-btn cursor-pointer text-[#2B1B12] drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]"
          >
            <TikTokIcon className="w-6 h-6" />
          </a>
        </div>

        {/* Donation / GCash QR Modal */}
        {showDonation && (
          <div
            className="absolute inset-0 z-40 flex items-center justify-center bg-[#18110C]/70 backdrop-blur-[3px] p-4 animate-backdrop-in"
            onClick={() => setShowDonation(false)}
          >
            <div
              className="w-full max-w-xs max-h-[calc(100dvh-1.5rem)] rounded-3xl bg-[#FFF9EE] border-[3.5px] border-[#2B1B12] shadow-[0_8px_0_#2B1B12,0_24px_48px_rgba(0,0,0,0.5)] overflow-y-auto animate-pop-in flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* QR image as the modal's main body */}
              <div className="relative bg-white shrink-0">
                <img
                  src={DONATION_QR_SRC}
                  alt="GCash QR Code"
                  className="w-full h-[clamp(12rem,48dvh,24rem)] object-contain"
                />
                <div className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#059669] text-white text-[10px] font-extrabold border border-[#2B1B12]">
                  <HeartHandshake className="w-3 h-3" />
                  <span>GCash</span>
                </div>
              </div>

              <div className="p-4 text-center">
                <h2 className="font-display text-xl font-bold text-[#2B1B12] leading-tight">
                  Support the Dev! 💚
                </h2>
                <p className="mt-1 text-xs font-bold text-[#5A3F2D] leading-relaxed">
                  Scan the QR or send via GCash. Salamat sa suporta!
                </p>

                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard
                        ?.writeText(DONATION_PHONE)
                        .then(() => {
                          setDonationCopied(true);
                          window.setTimeout(() => setDonationCopied(false), 1600);
                        })
                        .catch(() => { });
                    }}
                    className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white font-display text-xs sm:text-sm font-bold border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] cursor-pointer"
                  >
                    <span className="tabular-nums truncate">{DONATION_PHONE}</span>
                    <span className="shrink-0 text-[10px] font-extrabold opacity-90">
                      {donationCopied ? '✓ Copied!' : 'Tap to copy'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowDonation(false)}
                    className="shrink-0 px-3 py-1.5 rounded-xl bg-[#F3E5CA] hover:bg-[#E7D0A5] text-[#2B1B12] font-display text-xs sm:text-sm font-bold border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* New Player Welcome / How-to-Play Modal */}
        {showNewbieInfoTip && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#18110C]/70 backdrop-blur-[3px] p-4 animate-backdrop-in">
            <div className="w-full max-w-md rounded-3xl bg-[#FFF9EE] border-[3.5px] border-[#2B1B12] shadow-[0_8px_0_#2B1B12,0_24px_48px_rgba(0,0,0,0.5)] p-5 sm:p-6 text-center animate-pop-in">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-[#244EC2] border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] flex items-center justify-center text-white">
                <Sparkles className="w-7 h-7" />
              </div>
              <h2 className="mt-3 font-display text-2xl sm:text-3xl font-bold text-[#2B1B12] leading-tight">
                New here? Welcome to <span className="text-[#D92654]">THE HOUSEMATES!</span>
              </h2>
              <p className="mt-2 text-xs sm:text-sm font-bold text-[#5A3F2D] leading-relaxed">
                Quick gameplay guide para makuha mo agad ang flow ng laro:
              </p>
              <ul className="mt-3 space-y-1.5 text-left">
                <li className="flex items-start gap-2 text-xs sm:text-sm font-bold text-[#2B1B12]">
                  <span className="mt-0.5 w-5 h-5 rounded-md bg-[#D92654] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 border border-[#2B1B12]">1</span>
                  <span>Move around the house at your own pace — hug as many housemates as you can!</span>
                </li>
                <li className="flex items-start gap-2 text-xs sm:text-sm font-bold text-[#2B1B12]">
                  <span className="mt-0.5 w-5 h-5 rounded-md bg-[#2563EB] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 border border-[#2B1B12]">2</span>
                  <span>Watch out for <span className="text-[#D97706]">Jeo</span> — he'll bonk you if he catches you!</span>
                </li>
                <li className="flex items-start gap-2 text-xs sm:text-sm font-bold text-[#2B1B12]">
                  <span className="mt-0.5 w-5 h-5 rounded-md bg-[#059669] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 border border-[#2B1B12]">3</span>
                  <span>Grab power-ups like Turbo, Freeze, and Ghost to get an edge!</span>
                </li>
                <li className="flex items-start gap-2 text-xs sm:text-sm font-bold text-[#2B1B12]">
                  <span className="mt-0.5 w-5 h-5 rounded-md bg-[#7C3AED] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 border border-[#2B1B12]">4</span>
                  <span>Earn coins, unlock skins, and climb the ranks!</span>
                </li>
              </ul>
              <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onDismissNewbieTip?.();
                    onOpenInfo('hug');
                  }}
                  className="ui-btn w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-2xl bg-[#244EC2] hover:bg-[#1D40A6] text-white font-display text-sm font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span>Full How to Play</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDismissNewbieTip?.()}
                  className="ui-btn w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-2xl bg-[#FFFDF8] hover:bg-[#F3E5CA] text-[#2B1B12] font-display text-sm font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] cursor-pointer"
                >
                  <span>Got it!</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // VIEW 2: SINGLE PLAYER — COLUMN CHOOSE GAME MODE + INDIVIDUAL PREVIEWS & SETUPS
  // ---------------------------------------------------------------------------
  const modeCards: Array<{
    id: SingleModeId;
    title: string;
    tag: string;
    accent: string;
    icon: typeof Heart;
  }> = [
      { id: 'hug', title: 'Hug a Housemate', tag: 'Ronnie vs Housemates', accent: '#D92654', icon: Heart },
      { id: 'tag', title: 'Tag / Habulan', tag: 'All 18 Cast · AI Bots', accent: '#2563EB', icon: Flame },
      { id: 'pasa_picha', title: "Domino's Pasa-Picha", tag: '2×3 Pizza Patintero', accent: '#EA580C', icon: Pizza },
      { id: 'dowee_donut', title: 'Dowee Donut Dama', tag: '8×8 Choco Dama', accent: '#DB2777', icon: Gamepad2 },
    ];

  const modePreviewSrc: Record<SingleModeId, string> = {
    hug: previewHug,
    tag: previewTag,
    pasa_picha: previewPizza,
    dowee_donut: previewDonut,
  };

  return (
    <div
      className={`fixed inset-0 z-30 flex flex-col bg-gradient-to-b from-[#FDF5E3]/95 via-[#F8EBD0]/94 to-[#ECD6AC]/94 backdrop-blur-[4px] overflow-hidden ${safeAreaStyle}`}
    >
      {/* Top Bar */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between gap-2 pb-2 border-b border-[#D7BD8E] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => onSetMenuView('menu')}
            className="ui-btn inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FFF9EE] hover:bg-[#F3E5CA] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] font-display text-xs sm:text-sm font-bold text-[#2B1B12] cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#9A4B16] truncate">
            Single Player · Choose Game Mode
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onOpenInfo(selectedMode === 'pasa_picha' ? 'pizza' : selectedMode === 'dowee_donut' ? 'donut' : selectedMode)}
            aria-label="Mode info"
            className="w-8 h-8 rounded-xl bg-[#FFF9EE] hover:bg-[#F3E5CA] border-2 border-[#2B1B12] flex items-center justify-center text-[#244EC2] cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Column Split */}
      <div className="w-full max-w-5xl mx-auto flex-1 min-h-0 pt-2.5 pb-3 grid grid-cols-[155px_1fr] sm:grid-cols-[225px_1fr] gap-2.5 sm:gap-4 items-start overflow-hidden">
        {/* Left Column: Choose Game Mode */}
        <nav className="flex flex-col gap-2 overflow-y-auto pr-1" aria-label="Single player game modes">
          {modeCards.map(({ id, title, tag, accent, icon: Icon }) => {
            const active = selectedMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedMode(id)}
                className={`w-full rounded-2xl border-2 px-2.5 py-2.5 text-left flex items-center gap-2 transition-all cursor-pointer ${active
                  ? 'bg-[#2B1B12] text-[#FFF9EE] border-[#2B1B12] shadow-[0_4px_0_#D92654]'
                  : 'bg-[#FFF9EE] hover:bg-[#F3E5CA] text-[#2B1B12] border-[#C9AF82]'
                  }`}
              >
                <span
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl border-2 border-[#2B1B12] flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: accent }}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="font-display text-xs sm:text-sm font-bold leading-tight truncate">
                    {title}
                  </div>
                  <div
                    className={`text-[9.5px] font-bold truncate hidden sm:block ${active ? 'text-[#E7D5BA]' : 'text-[#6E513E]'
                      }`}
                  >
                    {tag}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Right Column: Selected Mode Preview Image + Direct Individual Setup (Frameless) */}
        <div className="max-h-full min-h-0 overflow-y-auto px-0.5 pb-1 flex flex-col gap-3">
          {/* Preview Banner Image */}
          <div className="relative w-full h-28 sm:h-36 lg:h-40 rounded-2xl overflow-hidden border-2 border-[#2B1B12] shrink-0 bg-[#2B1B12]">
            <img
              src={modePreviewSrc[selectedMode]}
              alt={modeCards.find((m) => m.id === selectedMode)?.title ?? 'Mode preview'}
              className="w-full h-full object-cover"
              draggable={false}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#221710]/75 via-transparent to-transparent" />
            <div className="absolute bottom-2 left-3 right-3 flex items-end justify-between gap-2">
              <h2 className="font-display text-lg sm:text-2xl font-bold text-white drop-shadow-[0_2px_0_#2B1B12] leading-none">
                {modeCards.find((m) => m.id === selectedMode)?.title}
              </h2>
              <span className="px-2 py-0.5 rounded-lg bg-[#FFF9EE]/95 border border-[#2B1B12] text-[10px] font-extrabold text-[#2B1B12] shrink-0">
                {modeCards.find((m) => m.id === selectedMode)?.tag}
              </span>
            </div>
          </div>

          {/* MODE 1: HUG A HOUSEMATE — Minimal compact cards (Name, Time, Record ONLY) */}
          {selectedMode === 'hug' && (
            <div className="flex flex-col gap-2.5">
              <div className="grid grid-cols-3 gap-2">
                {DIFFICULTY_ORDER.map((id) => {
                  const cfg = DIFFICULTIES[id];
                  const active = difficulty === id;
                  const rec = bestRecords[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSelectDifficulty(id)}
                      className={`rounded-2xl border-2 px-2.5 py-2.5 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${active
                        ? 'bg-[#2B1B12] text-[#FFF9EE] border-[#2B1B12] shadow-[0_3px_0_#D92654]'
                        : 'bg-[#FFFDF8] hover:bg-[#F6E8CC] text-[#2B1B12] border-[#DEC498]'
                        }`}
                    >
                      <span className="font-display text-sm sm:text-base font-bold leading-none">
                        {cfg.label}
                      </span>
                      <span
                        className={`text-xs font-extrabold tabular-nums ${active ? 'text-[#FDE68A]' : 'text-[#9A4B16]'
                          }`}
                      >
                        {formatDuration(cfg.durationSec)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-extrabold tabular-nums ${rec.bestElapsedSec !== null
                          ? active
                            ? 'text-[#6EE7B7]'
                            : 'text-[#059669]'
                          : active
                            ? 'text-[#D6C3A5]'
                            : 'text-[#7A5B44]'
                          }`}
                      >
                        {rec.bestElapsedSec !== null ? (
                          <>
                            <Trophy className="w-3 h-3 shrink-0" />
                            <span>{formatClearTime(rec.bestElapsedSec)}</span>
                          </>
                        ) : (
                          <span>No record</span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              {customCharacters.length > 0 && onSelectHugAvatar && (
                <div className="pt-0.5">
                  <div className="flex items-center justify-between text-[11px] font-extrabold text-[#5A3F2D] mb-1.5 px-0.5">
                    <span className="uppercase tracking-wider">Hugger Character</span>
                    <span className="text-[#D92654]">
                      {hugAvatarId === 'ronnie'
                        ? 'Ronnie'
                        : customCharacters.find((c) => c.id === hugAvatarId)?.name ?? 'Ronnie'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 py-0.5">
                    {[{ id: 'ronnie', name: 'Ronnie', customConfig: undefined }, ...customCharacters.map((c) => ({ id: c.id, name: c.name, customConfig: c }))].map((opt) => {
                      const active = hugAvatarId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onSelectHugAvatar(opt.id)}
                          title={opt.name}
                          className={`w-10 h-10 sm:w-11 sm:h-11 aspect-square shrink-0 rounded-full flex items-center justify-center transition-transform cursor-pointer bg-transparent p-0 focus:outline-none ${active
                            ? 'scale-110 ring-[3px] ring-[#D92654] ring-offset-2 ring-offset-[#F8EBD0]'
                            : 'hover:scale-105 opacity-90 hover:opacity-100'
                            }`}
                        >
                          <CastAvatar
                            characterId={opt.id}
                            equippedSkins={equippedSkins}
                            customAvatar={opt.customConfig}
                            customCharacters={customCharacters}
                            className="w-full h-full"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={onStart}
                className="ui-btn w-full h-11 sm:h-12 rounded-2xl bg-[#D92654] hover:bg-[#C41E49] text-white font-display text-base sm:text-lg font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-5 h-5 fill-white" />
                <span>Play Hug a Housemate</span>
              </button>
            </div>
          )}

          {/* MODE 2: SOLO TAG / HABULAN */}
          {selectedMode === 'tag' && (
            <div className="flex flex-col gap-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="rounded-xl bg-[#F6E8CC] border border-[#DEC498] p-2">
                  <div className="flex justify-between text-[11px] font-extrabold text-[#2B1B12]">
                    <span>Total Cast (AI Fill)</span>
                    <span className="text-[#2563EB]">{tagTotal}</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={18}
                    value={tagTotal}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setTagTotal(next);
                      if (tagChasers >= next) setTagChasers(Math.max(1, next - 1));
                    }}
                    className="w-full accent-[#2563EB] mt-1"
                  />
                </div>

                <div className="rounded-xl bg-[#F6E8CC] border border-[#DEC498] p-2">
                  <div className="flex justify-between text-[11px] font-extrabold text-[#2B1B12]">
                    <span>Taya Chasers</span>
                    <span className="text-[#DC2626]">{tagChasers}</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={Math.min(4, Math.max(1, tagTotal - 1))}
                    value={tagChasers}
                    onChange={(e) => setTagChasers(Number(e.target.value))}
                    className="w-full accent-[#DC2626] mt-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTagRole('tag_runner')}
                    className={`flex-1 py-1.5 rounded-xl border-2 text-xs font-extrabold cursor-pointer ${tagRole === 'tag_runner' ? 'bg-[#059669] text-white border-[#2B1B12] shadow-[0_2px_0_#2B1B12]' : 'bg-[#FFFDF8] border-[#DEC498]'
                      }`}
                  >
                    Runner
                  </button>
                  <button
                    type="button"
                    onClick={() => setTagRole('tag_chaser')}
                    className={`flex-1 py-1.5 rounded-xl border-2 text-xs font-extrabold cursor-pointer ${tagRole === 'tag_chaser' ? 'bg-[#DC2626] text-white border-[#2B1B12] shadow-[0_2px_0_#2B1B12]' : 'bg-[#FFFDF8] border-[#DEC498]'
                      }`}
                  >
                    Taya
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {[60, 120, 180].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setTagDuration(sec)}
                      className={`flex-1 py-1.5 rounded-xl border-2 text-[11px] font-extrabold cursor-pointer ${tagDuration === sec ? 'bg-[#2B1B12] text-[#FDE68A] border-[#2B1B12]' : 'bg-[#FFFDF8] border-[#DEC498]'
                        }`}
                    >
                      {sec / 60}m
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-0.5">
                <div className="flex items-center justify-between text-[11px] font-extrabold text-[#5A3F2D] mb-1.5 px-0.5">
                  <span className="uppercase tracking-wider">Pick Housemate</span>
                  <span className="text-[#2563EB]">
                    {playableCast.find((c) => c.id === tagChar)?.name ?? tagChar}
                  </span>
                </div>
                <div className="grid grid-cols-6 sm:grid-cols-9 gap-2 sm:gap-2.5 place-items-center">
                  {playableCast.map((c) => {
                    const selected = tagChar === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setTagChar(c.id)}
                        title={c.name}
                        className={`w-10 h-10 sm:w-11 sm:h-11 lg:w-12 lg:h-12 aspect-square shrink-0 rounded-full flex items-center justify-center transition-transform cursor-pointer bg-transparent p-0 focus:outline-none ${selected
                          ? 'scale-110 ring-[3px] ring-[#2563EB] ring-offset-2 ring-offset-[#F8EBD0] drop-shadow-[0_3px_6px_rgba(37,99,235,0.4)]'
                          : 'hover:scale-105 opacity-90 hover:opacity-100'
                          }`}
                      >
                        <CastAvatar
                          characterId={c.id}
                          equippedSkins={equippedSkins}
                          customAvatar={c.customConfig}
                          customCharacters={customCharacters}
                          className="w-full h-full"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onStartSoloTag({
                    characterId: tagChar,
                    totalPlayers: tagTotal,
                    chaserCount: tagChasers,
                    playerRole: tagRole,
                    durationSec: tagDuration,
                  })
                }
                className="mt-0.5 ui-btn w-full h-11 sm:h-12 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-display text-base sm:text-lg font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <Play className="w-5 h-5 fill-white" />
                <span>Play Solo Habulan</span>
              </button>
            </div>
          )}

          {/* MODE 3: DOMINO'S PASA-PICHA (Direct individual setup!) */}
          {selectedMode === 'pasa_picha' && (
            <div className="flex flex-col gap-2.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPpSide('b')}
                  className={`py-2 px-2 rounded-xl border-2 text-xs sm:text-sm font-extrabold cursor-pointer ${ppSide === 'b'
                    ? 'bg-[#2563EB] text-white border-[#2B1B12] shadow-[0_3px_0_#2B1B12]'
                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                    }`}
                >
                  Runners (Deliver Pizza)
                </button>
                <button
                  type="button"
                  onClick={() => setPpSide('a')}
                  className={`py-2 px-2 rounded-xl border-2 text-xs sm:text-sm font-extrabold cursor-pointer ${ppSide === 'a'
                    ? 'bg-[#DC2626] text-white border-[#2B1B12] shadow-[0_3px_0_#2B1B12]'
                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                    }`}
                >
                  Defenders (L1 / CTR / L2)
                </button>
              </div>

              {ppSide === 'b' && (
                <div className="rounded-xl bg-[#F6E8CC] border border-[#DEC498] p-2">
                  <div className="flex items-center justify-between text-[10.5px] font-extrabold text-[#5A3F2D] mb-1">
                    <span>Runner Team Size (Min. 2 w/ AI Ally)</span>
                    <span className="text-[#EA580C]">Charge Dash</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {([2, 3] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setPpRunnerSize(sz)}
                        className={`py-1.5 rounded-lg border-2 text-[11px] font-extrabold cursor-pointer ${ppRunnerSize === sz
                          ? 'bg-[#2B1B12] text-[#FDE68A] border-[#2B1B12]'
                          : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                          }`}
                      >
                        {sz === 2 ? 'Duo (You + 1 AI)' : 'Trio (You + 2 AI)'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-0.5">
                <div className="flex items-center justify-between text-[11px] font-extrabold text-[#5A3F2D] mb-1.5 px-0.5">
                  <span className="uppercase tracking-wider">Pick Housemate</span>
                  <span className="text-[#EA580C]">
                    {playableCast.find((c) => c.id === ppChar)?.name ?? ppChar}
                  </span>
                </div>
                <div className="grid grid-cols-6 sm:grid-cols-9 gap-2 sm:gap-2.5 place-items-center">
                  {playableCast.map((c) => {
                    const selected = ppChar === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setPpChar(c.id)}
                        title={c.name}
                        className={`w-10 h-10 sm:w-11 sm:h-11 lg:w-12 lg:h-12 aspect-square shrink-0 rounded-full flex items-center justify-center transition-transform cursor-pointer bg-transparent p-0 focus:outline-none ${selected
                          ? 'scale-110 ring-[3px] ring-[#EA580C] ring-offset-2 ring-offset-[#F8EBD0] drop-shadow-[0_3px_6px_rgba(234,88,12,0.4)]'
                          : 'hover:scale-105 opacity-90 hover:opacity-100'
                          }`}
                      >
                        <CastAvatar
                          characterId={c.id}
                          equippedSkins={equippedSkins}
                          customAvatar={c.customConfig}
                          customCharacters={customCharacters}
                          className="w-full h-full"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onStartMiniGame({
                    mode: 'pasa_picha',
                    side: ppSide,
                    characterId: ppChar,
                    runnerTeamSize: ppRunnerSize,
                  })
                }
                className="mt-0.5 ui-btn w-full h-11 sm:h-12 rounded-2xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-display text-base sm:text-lg font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <Play className="w-5 h-5 fill-white" />
                <span>Play Pasa-Picha vs AI</span>
              </button>
            </div>
          )}

          {/* MODE 4: DOWEE DONUT DAMA (Direct individual setup!) */}
          {selectedMode === 'dowee_donut' && (
            <div className="flex flex-col gap-2.5">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDonutSide('a')}
                  className={`py-2.5 px-2 rounded-xl border-2 text-xs sm:text-sm font-extrabold cursor-pointer ${donutSide === 'a'
                    ? 'bg-[#6B3A1E] text-[#FDE68A] border-[#2B1B12] shadow-[0_3px_0_#2B1B12]'
                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                    }`}
                >
                  Choco Donuts
                </button>
                <button
                  type="button"
                  onClick={() => setDonutSide('b')}
                  className={`py-2.5 px-2 rounded-xl border-2 text-xs sm:text-sm font-extrabold cursor-pointer ${donutSide === 'b'
                    ? 'bg-[#DB2777] text-white border-[#2B1B12] shadow-[0_3px_0_#2B1B12]'
                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                    }`}
                >
                  Strawberry Donuts
                </button>
              </div>

              <div className="pt-0.5">
                <div className="flex items-center justify-between text-[11px] font-extrabold text-[#5A3F2D] mb-1.5 px-0.5">
                  <span className="uppercase tracking-wider">Pick Housemate</span>
                  <span className="text-[#DB2777]">
                    {playableCast.find((c) => c.id === donutChar)?.name ?? donutChar}
                  </span>
                </div>
                <div className="grid grid-cols-6 sm:grid-cols-9 gap-2 sm:gap-2.5 place-items-center">
                  {playableCast.map((c) => {
                    const selected = donutChar === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setDonutChar(c.id)}
                        title={c.name}
                        className={`w-10 h-10 sm:w-11 sm:h-11 lg:w-12 lg:h-12 aspect-square shrink-0 rounded-full flex items-center justify-center transition-transform cursor-pointer bg-transparent p-0 focus:outline-none ${selected
                          ? 'scale-110 ring-[3px] ring-[#DB2777] ring-offset-2 ring-offset-[#F8EBD0] drop-shadow-[0_3px_6px_rgba(219,39,119,0.4)]'
                          : 'hover:scale-105 opacity-90 hover:opacity-100'
                          }`}
                      >
                        <CastAvatar
                          characterId={c.id}
                          equippedSkins={equippedSkins}
                          customAvatar={c.customConfig}
                          customCharacters={customCharacters}
                          className="w-full h-full"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onStartMiniGame({
                    mode: 'dowee_donut',
                    side: donutSide,
                    characterId: donutChar,
                  })
                }
                className="mt-0.5 ui-btn w-full h-11 sm:h-12 rounded-2xl bg-[#DB2777] hover:bg-[#BE185D] text-white font-display text-base sm:text-lg font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <Play className="w-5 h-5 fill-white" />
                <span>Play Donut Dama vs AI</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
