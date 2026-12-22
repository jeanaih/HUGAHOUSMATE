import {
  ArrowLeft,
  Backpack,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Flame,
  Gamepad2,
  Gift,
  HelpCircle,
  Heart,
  HeartHandshake,
  ImagePlus,
  Mail,
  Megaphone,
  Palette,
  Pizza,
  Play,
  Puzzle,
  Ship,
  ShoppingBag,
  Snowflake,
  Sparkles,
  Trophy,
  User,
  Users,
  X,
} from 'lucide-react';
import { type ChangeEvent, type ComponentType, useRef, useState } from 'react';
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
import type { HousemateRosterState } from '../game/newHousemates';
import type { RankState } from '../game/rank';
import type { BestRecordsMap, CareerStats, DifficultyId, HugPlayerRole } from '../game/types';
import { ARM_ROSTER, getArmOpponentLadder } from './ArmWrestlingGame';
import { FlexedArmIcon } from './ArmWrestleIcon';
import { buildPlayableCastList, CastAvatar } from './CastAvatar';
import { GroupPhotoCanvas } from './GroupPhotoCanvas';
import { SAGA_STAGES, type SagaStageId } from './HousemateSagaGame';
import type { InfoModalSection } from './IntroScreens';
import {
  compressUploadedFileToDataUrl,
  type CustomJigsawUpload,
  JIGSAW_PRESETS,
  loadSavedJigsaw,
} from './JigsawPuzzleGame';
import { PWAInstallButton } from './PWAInstallButton';
import { BagItemIcon, MopItemSvg, ShieldCharmSvg, SpeedSodaSvg } from './SagaBoosterIcons';
import { UpdateNoticeModal } from './UpdateNoticeModal';

const UPDATE_NOTICE_SEEN_KEY = 'hh_seen_update_notice_dec2026';

const TIKTOK_URL = 'https://www.tiktok.com/@urcreep';
const DONATION_PHONE = '09632596261';

type DonationChannelId = 'gcash' | 'maribank' | 'maya';

interface DonationChannel {
  id: DonationChannelId;
  label: string;
  qrSrc: string;
  hint: string;
  phone?: string;
  activeTabClass: string;
  badgeClass: string;
  frameBorderClass: string;
}

const DONATION_CHANNELS: DonationChannel[] = [
  {
    id: 'gcash',
    label: 'GCash',
    qrSrc: '/assets/aistudio/image_a22217ac.png',
    hint: 'Scan the GCash QR (InstaPay / QRPh) or copy the number below.',
    phone: DONATION_PHONE,
    activeTabClass: 'bg-[#007DFE] text-white border-[#0056B3] shadow-[0_2px_0_#004799]',
    badgeClass: 'bg-[#007DFE] text-white border-white/60',
    frameBorderClass: 'border-[#007DFE]',
  },
  {
    id: 'maribank',
    label: 'MariBank',
    qrSrc: '/assets/aistudio/image_7cfdcbae.png',
    hint: 'Scan the MariBank QR (works via InstaPay / QRPh from any bank or e-wallet).',
    activeTabClass: 'bg-[#EA580C] text-white border-[#9A3412] shadow-[0_2px_0_#9A3412]',
    badgeClass: 'bg-[#EA580C] text-white border-[#FDE68A]/70',
    frameBorderClass: 'border-[#EA580C]',
  },
  {
    id: 'maya',
    label: 'Maya',
    qrSrc: '/assets/aistudio/image_2c364632.png',
    hint: 'Scan the Maya QR (InstaPay / QRPh) or copy the number below.',
    phone: DONATION_PHONE,
    activeTabClass: 'bg-[#059669] text-white border-[#065F46] shadow-[0_2px_0_#065F46]',
    badgeClass: 'bg-[#059669] text-white border-[#A7F3D0]/70',
    frameBorderClass: 'border-[#059669]',
  },
];

function TikTokIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}

const TITLE_SNOW_PARTICLES = [
  { left: '4%', top: '8%', size: 5, delay: '0s', duration: '4.4s', alt: false, flake: false },
  { left: '12%', top: '-4%', size: 11, delay: '-1.8s', duration: '5.6s', alt: true, flake: true },
  { left: '21%', top: '2%', size: 4, delay: '-0.9s', duration: '4.1s', alt: false, flake: false },
  { left: '31%', top: '-6%', size: 5, delay: '-2.7s', duration: '4.9s', alt: true, flake: false },
  { left: '42%', top: '0%', size: 4, delay: '-1.3s', duration: '4.3s', alt: false, flake: false },
  { left: '53%', top: '-8%', size: 10, delay: '-3.4s', duration: '5.8s', alt: true, flake: true },
  { left: '63%', top: '4%', size: 4.5, delay: '-0.5s', duration: '4.5s', alt: false, flake: false },
  { left: '74%', top: '-5%', size: 5, delay: '-2.1s', duration: '4.7s', alt: true, flake: false },
  { left: '84%', top: '-2%', size: 11, delay: '-3.9s', duration: '5.5s', alt: false, flake: true },
  { left: '93%', top: '6%', size: 4.5, delay: '-1.4s', duration: '4.2s', alt: true, flake: false },
  { left: '16%', top: '26%', size: 4, delay: '-3.1s', duration: '5.0s', alt: false, flake: false },
  { left: '89%', top: '24%', size: 4, delay: '-2.4s', duration: '4.8s', alt: true, flake: false },
];

function ChristmasMenuTitle() {
  return (
    <h1
      aria-label="THE HOUSEMATES"
      className="relative inline-flex items-center justify-center select-none px-3 sm:px-5 pt-1"
    >
      {/* Subtle animated snow particles drifting around the title */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-4 -inset-y-2 overflow-visible z-20"
      >
        {TITLE_SNOW_PARTICLES.map((p, idx) =>
          p.flake ? (
            <svg
              key={idx}
              viewBox="0 0 16 16"
              className={`absolute ${p.alt ? 'xmas-snow-dot-alt' : 'xmas-snow-dot'} drop-shadow-[0_1px_2px_rgba(66,39,25,0.22)]`}
              style={{
                left: p.left,
                top: p.top,
                width: `${p.size}px`,
                height: `${p.size}px`,
                animationDelay: p.delay,
                animationDuration: p.duration,
              }}
              fill="none"
            >
              <g stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round">
                <line x1="8" y1="1.5" x2="8" y2="14.5" />
                <line x1="2.4" y1="4.75" x2="13.6" y2="11.25" />
                <line x1="13.6" y1="4.75" x2="2.4" y2="11.25" />
              </g>
            </svg>
          ) : (
            <span
              key={idx}
              className={`absolute rounded-full bg-white shadow-[0_0_5px_rgba(255,255,255,0.95)] ${
                p.alt ? 'xmas-snow-dot-alt' : 'xmas-snow-dot'
              }`}
              style={{
                left: p.left,
                top: p.top,
                width: `${p.size}px`,
                height: `${p.size}px`,
                animationDelay: p.delay,
                animationDuration: p.duration,
              }}
            />
          ),
        )}
      </div>

      {/* Main Christmas Title Wordmark with Santa Hat, Snow Caps & Holly Sprig */}
      <svg
        viewBox="0 0 760 124"
        className="relative z-10 w-[min(92vw,340px)] sm:w-[min(86vw,540px)] lg:w-[640px] h-auto overflow-visible"
        role="img"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="xmasRedGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E63935" />
            <stop offset="55%" stopColor="#D62828" />
            <stop offset="100%" stopColor="#B91C1C" />
          </linearGradient>
          <linearGradient id="xmasGreenGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1E7B42" />
            <stop offset="58%" stopColor="#166534" />
            <stop offset="100%" stopColor="#114C28" />
          </linearGradient>
          <linearGradient id="xmasHatGrad" x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#EF4444" />
            <stop offset="65%" stopColor="#D62828" />
            <stop offset="100%" stopColor="#991B1B" />
          </linearGradient>
          <filter id="xmasDropShadow" x="-8%" y="-10%" width="116%" height="135%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.5" floodColor="#422719" floodOpacity="0.22" />
          </filter>
          {/* Exact text silhouette clipPath so snow caps hug every letter cleanly */}
          <clipPath id="xmasLettersClip">
            <text
              x="380"
              y="97"
              textAnchor="middle"
              fontFamily="'Fredoka', ui-rounded, 'Hiragino Maru Gothic ProN', system-ui, sans-serif"
              fontWeight="700"
              fontSize="68"
              letterSpacing="1.2"
            >
              THE HOUSEMATES
            </text>
          </clipPath>
        </defs>

        {/* Gold 4-point sparkles & delicate snowflakes flanking the wordmark */}
        <g className="xmas-sparkle" style={{ transformOrigin: '132px 26px' }}>
          <path
            d="M132 14 L134.5 23.5 L144 26 L134.5 28.5 L132 38 L129.5 28.5 L120 26 L129.5 23.5 Z"
            fill="#F3C14B"
          />
        </g>
        <g className="xmas-sparkle" style={{ transformOrigin: '146px 40px', animationDelay: '-1.2s' }}>
          <path
            d="M146 34 L147.3 38.7 L152 40 L147.3 41.3 L146 46 L144.7 41.3 L140 40 L144.7 38.7 Z"
            fill="#F5CE67"
          />
        </g>
        <g className="xmas-sparkle" style={{ transformOrigin: '718px 90px', animationDelay: '-0.7s' }}>
          <path
            d="M718 82 L719.8 88.2 L726 90 L719.8 91.8 L718 98 L716.2 91.8 L710 90 L716.2 88.2 Z"
            fill="#F3C14B"
          />
        </g>
        {/* Crisp decorative snowflakes */}
        <g stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.92">
          <g transform="translate(58, 92)">
            <line x1="0" y1="-9" x2="0" y2="9" />
            <line x1="-7.8" y1="-4.5" x2="7.8" y2="4.5" />
            <line x1="7.8" y1="-4.5" x2="-7.8" y2="4.5" />
            <circle cx="0" cy="0" r="1.5" fill="#FFFFFF" stroke="none" />
          </g>
          <g transform="translate(652, 26) scale(0.85)">
            <line x1="0" y1="-9" x2="0" y2="9" />
            <line x1="-7.8" y1="-4.5" x2="7.8" y2="4.5" />
            <line x1="7.8" y1="-4.5" x2="-7.8" y2="4.5" />
          </g>
        </g>

        {/* Wordmark layers: Brown 3D base -> White sticker outline -> Red & Green fill -> Snow caps */}
        <g filter="url(#xmasDropShadow)">
          {/* Warm brown 3D drop-shadow base */}
          <text
            x="380"
            y="102"
            textAnchor="middle"
            fontFamily="'Fredoka', ui-rounded, 'Hiragino Maru Gothic ProN', system-ui, sans-serif"
            fontWeight="700"
            fontSize="68"
            letterSpacing="1.2"
            fill="#422719"
            stroke="#422719"
            strokeWidth="12"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          >
            THE HOUSEMATES
          </text>

          {/* Crisp white sticker outline */}
          <text
            x="380"
            y="97"
            textAnchor="middle"
            fontFamily="'Fredoka', ui-rounded, 'Hiragino Maru Gothic ProN', system-ui, sans-serif"
            fontWeight="700"
            fontSize="68"
            letterSpacing="1.2"
            fill="#FFFFFF"
            stroke="#FFFFFF"
            strokeWidth="11.5"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          >
            THE HOUSEMATES
          </text>

          {/* Festive Red "THE" + Forest Green "HOUSEMATES" */}
          <text
            x="380"
            y="97"
            textAnchor="middle"
            fontFamily="'Fredoka', ui-rounded, 'Hiragino Maru Gothic ProN', system-ui, sans-serif"
            fontWeight="700"
            fontSize="68"
            letterSpacing="1.2"
          >
            <tspan fill="url(#xmasRedGrad)">THE</tspan>
            <tspan fill="url(#xmasGreenGrad)"> HOUSEMATES</tspan>
          </text>

          {/* Scalloped Snow Frosting Caps clipped cleanly to top of every letter */}
          <g clipPath="url(#xmasLettersClip)">
            {/* Soft ice-blue snow shadow rim */}
            <path
              d="M40 34 L720 34 L720 58 Q696 63 676 55 Q654 64 632 56 Q608 63 586 55 Q560 64 536 55 Q510 63 486 56 Q460 64 434 55 Q410 63 386 56 Q362 64 336 55 Q310 63 286 56 Q260 64 236 55 Q212 62 188 55 Q162 63 136 55 Q110 63 86 56 Q62 62 40 55 Z"
              fill="#CFE8FA"
            />
            {/* Bright crisp white snow cap frosting */}
            <path
              d="M40 32 L720 32 L720 55 Q696 60 676 52 Q654 61 632 53 Q608 60 586 52 Q560 61 536 52 Q510 60 486 53 Q460 61 434 52 Q410 60 386 53 Q362 61 336 52 Q310 60 286 53 Q260 61 236 52 Q212 59 188 52 Q162 60 136 52 Q110 60 86 53 Q62 59 40 52 Z"
              fill="#FFFFFF"
            />
          </g>
        </g>

        {/* Cute Santa Hat perched on the top-left of "T" */}
        <g transform="translate(46, 8) rotate(-14 48 34)">
          {/* Hat main red felt body */}
          <path
            d="M15 44 C12 20, 32 4, 52 5 C65 6, 75 18, 78 36 C56 32, 34 35, 15 44 Z"
            fill="url(#xmasHatGrad)"
            stroke="#422719"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Subtle fabric fold shadow */}
          <path
            d="M23 36 C27 22, 40 15, 53 16"
            fill="none"
            stroke="#991B1B"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.45"
          />
          {/* Soft red highlight */}
          <path
            d="M36 12 C44 10, 53 11, 60 16"
            fill="none"
            stroke="#FCA5A5"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.6"
          />
          {/* Fluffy white fur brim */}
          <path
            d="M19 42 C18 35, 27 32, 34 34 C40 30, 52 30, 58 34 C66 31, 78 34, 80 41 C82 47, 73 51, 65 48 C58 52, 46 52, 39 48 C30 51, 20 48, 19 42 Z"
            fill="#FFFFFF"
            stroke="#422719"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {/* Ice-blue bottom shading on fur brim */}
          <path
            d="M25 45 C36 47, 56 47, 73 44"
            fill="none"
            stroke="#DCEEFB"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          {/* Fluffy white pom-pom hanging on the left */}
          <circle
            cx="12"
            cy="46"
            r="9.5"
            fill="#FFFFFF"
            stroke="#422719"
            strokeWidth="2.6"
          />
          <path
            d="M7 49 C10 52, 15 52, 18 49"
            fill="none"
            stroke="#DCEEFB"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>

        {/* Holly Leaves & Crimson Berries perched on top-right of final "S" */}
        <g transform="translate(668, 16)">
          {/* Left holly leaf */}
          <path
            d="M18 22 C8 18, 2 10, 4 2 C11 5, 17 4, 21 9 C22 14, 21 18, 18 22 Z"
            fill="#15803D"
            stroke="#2B1B12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M17 20 L8 7" stroke="#4ADE80" strokeWidth="1.2" strokeLinecap="round" opacity="0.65" />
          {/* Right upper holly leaf */}
          <path
            d="M22 22 C24 12, 31 5, 40 4 C38 11, 41 16, 35 21 C30 23, 25 23, 22 22 Z"
            fill="#166534"
            stroke="#2B1B12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M23 20 L35 9" stroke="#4ADE80" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
          {/* Lower right holly leaf */}
          <path
            d="M24 26 C32 23, 40 24, 46 31 C39 33, 36 38, 29 36 C25 34, 23 30, 24 26 Z"
            fill="#15803D"
            stroke="#2B1B12"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M26 28 L40 31" stroke="#4ADE80" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
          {/* Trio of glossy red holly berries */}
          <circle cx="17" cy="24" r="5" fill="#DC2626" stroke="#2B1B12" strokeWidth="2" />
          <circle cx="25" cy="24" r="5" fill="#EF4444" stroke="#2B1B12" strokeWidth="2" />
          <circle cx="21" cy="30" r="5" fill="#B91C1C" stroke="#2B1B12" strokeWidth="2" />
          {/* Berry specular glints */}
          <circle cx="15.6" cy="22.4" r="1.3" fill="#FFFFFF" />
          <circle cx="23.6" cy="22.4" r="1.3" fill="#FFFFFF" />
          <circle cx="19.6" cy="28.4" r="1.3" fill="#FFFFFF" />
        </g>
      </svg>
    </h1>
  );
}

export type MenuView = 'menu' | 'singleplayer';
type SingleModeId =
  | 'hug'
  | 'tag'
  | 'pasa_picha'
  | 'dowee_donut'
  | 'arm_wrestling'
  | 'housemate_saga'
  | 'jigsaw_puzzle';

interface MenuOverlayProps {
  menuView: MenuView;
  playerName: string;
  difficulty: DifficultyId;
  bestRecords: BestRecordsMap;
  careerStats: CareerStats;
  rankState: RankState;
  rankWins?: number;
  dailyQuestClaimableCount?: number;
  equippedSkins?: Record<string, string>;
  customCharacters?: CustomCharacterConfig[];
  housemateRoster?: HousemateRosterState;
  hugAvatarId?: string;
  hugRole?: HugPlayerRole;
  mopCount?: number;
  equipMopForHug?: boolean;
  onToggleEquipMop?: () => void;
  shieldCount?: number;
  equipShieldForHug?: boolean;
  onToggleEquipShield?: () => void;
  summonSheaCount?: number;
  equipSummonSheaForHug?: boolean;
  onToggleEquipSummonShea?: () => void;
  speedSodaCount?: number;
  equipSpeedSodaForTag?: boolean;
  onToggleEquipSpeedSoda?: () => void;
  bagItemCount?: number;
  unreadMailCount?: number;
  showNewbieInfoTip?: boolean;
  onDismissNewbieTip?: () => void;
  onSetMenuView: (view: MenuView) => void;
  onSelectDifficulty: (id: DifficultyId) => void;
  onSelectHugAvatar?: (id: string) => void;
  onSelectHugRole?: (role: HugPlayerRole) => void;
  onStart: () => void;
  onStartSoloTag: (opts: Omit<LocalTagStartOptions, 'displayName' | 'equippedSkins'>) => void;
  onStartMiniGame: (
    opts: Omit<LocalMiniGameConfig, 'displayName' | 'equippedSkins'>,
  ) => void;
  onStartArmWrestling?: (playerId: string, opponentId: string) => void;
  onStartHousemateSaga?: (stageId: SagaStageId) => void;
  onStartJigsawPuzzle?: (opts?: {
    forceNewRandom?: boolean;
    customPhoto?: CustomJigsawUpload;
  }) => void;
  onOpenProfile: () => void;
  onOpenInfo: (section?: InfoModalSection, castId?: string) => void;
  onOpenShop: () => void;
  onOpenBag?: () => void;
  onOpenShipVoting?: () => void;
  onOpenLeaderboard?: () => void;
  onOpenCustomize?: () => void;
  onOpenMail?: () => void;
  onOpenDailyQuests?: () => void;
  onClickMultiplayer: () => void;
}

export function MenuOverlay({
  menuView,
  playerName,
  difficulty,
  bestRecords,
  careerStats,
  rankState: _rankState,
  rankWins: _rankWins,
  dailyQuestClaimableCount = 0,
  equippedSkins,
  customCharacters = [],
  housemateRoster,
  hugAvatarId = 'ronnie',
  hugRole = 'ronnie',
  mopCount = 0,
  equipMopForHug = false,
  onToggleEquipMop,
  shieldCount = 0,
  equipShieldForHug = false,
  onToggleEquipShield,
  summonSheaCount = 0,
  equipSummonSheaForHug = false,
  onToggleEquipSummonShea,
  speedSodaCount = 0,
  equipSpeedSodaForTag = false,
  onToggleEquipSpeedSoda,
  bagItemCount = 0,
  unreadMailCount = 0,
  showNewbieInfoTip = false,
  onDismissNewbieTip,
  onSetMenuView,
  onSelectDifficulty,
  onSelectHugAvatar,
  onSelectHugRole,
  onStart,
  onStartSoloTag,
  onStartMiniGame,
  onStartArmWrestling,
  onStartHousemateSaga,
  onStartJigsawPuzzle,
  onOpenProfile,
  onOpenInfo,
  onOpenShop,
  onOpenBag,
  onOpenShipVoting,
  onOpenLeaderboard,
  onOpenCustomize,
  onOpenMail,
  onOpenDailyQuests,
  onClickMultiplayer,
}: MenuOverlayProps) {
  const [selectedMode, setSelectedMode] = useState<SingleModeId>('hug');
  const [topDockOpen, setTopDockOpen] = useState<boolean>(false);
  const [uploadingJigsaw, setUploadingJigsaw] = useState<boolean>(false);
  const jigsawUploadInputRef = useRef<HTMLInputElement | null>(null);

  const handleChooseCustomJigsawFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingJigsaw(true);
    try {
      const dataUrl = await compressUploadedFileToDataUrl(file);
      const label = file.name.replace(/\.[^.]+$/, '').slice(0, 22) || 'My Photo';
      onStartJigsawPuzzle?.({ customPhoto: { dataUrl, label } });
    } finally {
      setUploadingJigsaw(false);
    }
  };

  // Solo Tag / Habulan setup state
  const [tagTotal, setTagTotal] = useState<number>(18);
  const [tagChasers, setTagChasers] = useState<number>(2);
  const [tagRole, setTagRole] = useState<'tag_runner' | 'tag_chaser'>('tag_runner');
  const [tagMode, setTagMode] = useState<'rescue' | 'no_save'>('rescue');
  const [tagDuration, setTagDuration] = useState<number>(120);
  const [tagChar, setTagChar] = useState<string>('ronnie');

  // Individual Domino's Pasa-Picha setup state
  const [ppSide, setPpSide] = useState<'a' | 'b'>('b'); // a = Defenders, b = Runners
  const [ppRunnerSize, setPpRunnerSize] = useState<2 | 3>(3);
  const [ppChar, setPpChar] = useState<string>('gehlee');

  // Individual Dowee Donut Dama setup state
  const [donutSide, setDonutSide] = useState<'a' | 'b'>('a'); // a = Choco, b = Strawberry
  const [donutChar, setDonutChar] = useState<string>('mikee');

  // Arm Wrestling player & dynamic rival setup state
  const [armPlayerId, setArmPlayerId] = useState<string>('jeo');
  const armLadder = getArmOpponentLadder(armPlayerId);
  const [armOppId, setArmOppId] = useState<string>(() => getArmOpponentLadder('jeo')[0].id);
  const activeArmOpp = armLadder.find((o) => o.id === armOppId) ?? armLadder[0];
  const activeArmPlayer = ARM_ROSTER.find((p) => p.id === armPlayerId) ?? ARM_ROSTER[0];

  // Housemate Saga stage setup state
  const [sagaStage, setSagaStage] = useState<SagaStageId>('moves');

  const [showDonation, setShowDonation] = useState<boolean>(false);
  const [donationChannel, setDonationChannel] = useState<DonationChannelId>('gcash');
  const [donationCopied, setDonationCopied] = useState<boolean>(false);
  const activeDonation =
    DONATION_CHANNELS.find((c) => c.id === donationChannel) ?? DONATION_CHANNELS[0];
  const [showUpdateNotice, setShowUpdateNotice] = useState<boolean>(false);
  const [hasSeenUpdateNotice, setHasSeenUpdateNotice] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(UPDATE_NOTICE_SEEN_KEY) === '1';
    } catch {
      return false;
    }
  });

  const handleOpenUpdateNotice = () => {
    setShowUpdateNotice(true);
    if (!hasSeenUpdateNotice) {
      setHasSeenUpdateNotice(true);
      try {
        window.localStorage.setItem(UPDATE_NOTICE_SEEN_KEY, '1');
      } catch {
        // Ignore storage errors in restricted contexts
      }
    }
  };

  const playableCast = buildPlayableCastList(customCharacters, housemateRoster);
  const claimableCount = getClaimableTiers(careerStats).length;
  const dockAlertCount = dailyQuestClaimableCount + unreadMailCount;

  const safeAreaStyle =
    'pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[max(0.6rem,env(safe-area-inset-top))] pb-[max(0.6rem,env(safe-area-inset-bottom))]';

  // ---------------------------------------------------------------------------
  // VIEW 1: MAIN MENU (Clean group photo, collapsible top-right utility dock + icon-only Profile)
  // ---------------------------------------------------------------------------
  if (menuView === 'menu') {
    return (
      <div
        className={`fixed inset-0 z-30 flex flex-col justify-between bg-gradient-to-b from-[#FDF5E3]/92 via-[#F8EBD0]/90 to-[#ECD6AC]/92 backdrop-blur-[4px] overflow-y-auto overscroll-contain ${safeAreaStyle}`}
      >
        {/* Top Bar Spacer so title stays vertically balanced */}
        <div className="h-9 shrink-0" aria-hidden="true" />

        {/* Top-Left Update Notice Trigger ("Read All") — hides once read */}
        {!hasSeenUpdateNotice && (
          <div className="fixed top-[max(0.45rem,env(safe-area-inset-top))] left-[max(0.45rem,env(safe-area-inset-left))] z-40">
            <button
              type="button"
              onClick={handleOpenUpdateNotice}
              aria-label="Read all recent game updates"
              title="View Major Update Summary"
              className="relative ui-btn h-9 px-2.5 sm:px-3 rounded-xl bg-[#FFF9EE] hover:bg-[#FEF3C7] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] inline-flex items-center gap-1.5 sm:gap-2 cursor-pointer"
            >
              <Megaphone className="w-4 h-4 text-[#D62828] shrink-0" />
              <span className="hidden sm:inline text-xs font-bold text-[#5A3F2D] whitespace-nowrap">
                Holiday Update
              </span>
              <span className="sm:hidden text-[11px] font-bold text-[#5A3F2D] whitespace-nowrap">
                Update
              </span>
              <span aria-hidden="true" className="text-[#8A6D57] text-xs font-bold">
                ·
              </span>
              <span className="font-display text-xs font-bold text-[#D62828] underline decoration-2 underline-offset-2 whitespace-nowrap">
                Read All
              </span>
              <span className="absolute -top-1.5 -right-1.5 px-1.5 h-[16px] rounded-full bg-[#D62828] text-white border-[1.5px] border-[#2B1B12] text-[8.5px] font-extrabold flex items-center justify-center leading-none">
                NEW
              </span>
            </button>
          </div>
        )}

        {/* Top-Right Flush Dock: Collapsible Slide-Out Utility Icons (<) + Icon-Only Profile */}
        <header className="fixed top-[max(0.45rem,env(safe-area-inset-top))] right-[max(0.4rem,env(safe-area-inset-right))] z-40 flex items-center justify-end gap-1.5">
          <div className="flex items-center gap-1.5">
            {/* Slide-out utility icons (Daily Quests, Leaderboard, Mail) */}
            <div
              className={`flex items-center gap-1.5 overflow-hidden transition-all duration-200 ease-out ${
                topDockOpen
                  ? 'max-w-[200px] opacity-100 translate-x-0 py-1 px-0.5'
                  : 'max-w-0 opacity-0 translate-x-3 pointer-events-none'
              }`}
              aria-hidden={!topDockOpen}
            >
              {onOpenDailyQuests && (
                <button
                  type="button"
                  onClick={onOpenDailyQuests}
                  title="Daily Quests"
                  aria-label="Open Daily Quests"
                  tabIndex={topDockOpen ? 0 : -1}
                  className="relative ui-icon-btn w-9 h-9 shrink-0 rounded-xl bg-[#FFF9EE] hover:bg-[#ECFDF5] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] flex items-center justify-center text-[#059669] cursor-pointer"
                >
                  <CalendarCheck className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                  {dailyQuestClaimableCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#059669] text-white border-[1.5px] border-[#2B1B12] text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                      {dailyQuestClaimableCount}
                    </span>
                  )}
                </button>
              )}

              {onOpenLeaderboard && (
                <button
                  type="button"
                  onClick={onOpenLeaderboard}
                  title="Leaderboard"
                  aria-label="Open Leaderboard"
                  tabIndex={topDockOpen ? 0 : -1}
                  className="relative ui-icon-btn w-9 h-9 shrink-0 rounded-xl bg-[#FFF9EE] hover:bg-[#FEF3C7] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] flex items-center justify-center text-[#D97706] cursor-pointer"
                >
                  <Trophy className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                </button>
              )}

              {onOpenMail && (
                <button
                  type="button"
                  onClick={onOpenMail}
                  title="Mail"
                  aria-label="Open Mail"
                  tabIndex={topDockOpen ? 0 : -1}
                  className="relative ui-icon-btn w-9 h-9 shrink-0 rounded-xl bg-[#FFF9EE] hover:bg-[#FFE4E6] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] flex items-center justify-center text-[#D92654] cursor-pointer"
                >
                  <Mail className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                  {unreadMailCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#D92654] text-white border-[1.5px] border-[#2B1B12] text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                      {unreadMailCount}
                    </span>
                  )}
                </button>
              )}
            </div>

            {/* Slide Toggle Button (< / >) */}
            <button
              type="button"
              onClick={() => setTopDockOpen((v) => !v)}
              aria-expanded={topDockOpen}
              aria-label={topDockOpen ? 'Hide quick menu' : 'Show Daily Quests, Leaderboard & Mail'}
              title={topDockOpen ? 'Close menu' : 'Daily Quests · Leaderboard · Mail'}
              className="relative ui-icon-btn w-7 h-9 shrink-0 rounded-xl bg-[#F3E5CA] hover:bg-[#E7D0A5] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer"
            >
              {topDockOpen ? (
                <ChevronRight className="w-4 h-4 stroke-[2.8]" />
              ) : (
                <ChevronLeft className="w-4 h-4 stroke-[2.8]" />
              )}
              {!topDockOpen && dockAlertCount > 0 && (
                <span className="absolute -top-1.5 -left-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#D92654] text-white border-[1.5px] border-[#2B1B12] text-[9px] font-extrabold flex items-center justify-center tabular-nums animate-pulse">
                  {dockAlertCount}
                </span>
              )}
            </button>

            {/* Icon-Only Profile Button (No rank icon/label) */}
            <button
              type="button"
              onClick={onOpenProfile}
              title="Profile & Bag"
              aria-label="Open Profile"
              className="relative ui-icon-btn w-9 h-9 shrink-0 rounded-xl bg-[#FFF9EE] hover:bg-[#F3E5CA] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer"
            >
              <User className="w-[18px] h-[18px] stroke-[2.5]" />
              {claimableCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#059669] text-white border-[1.5px] border-[#2B1B12] text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                  {claimableCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Center: Title + Hi, Name + Full-Body 18-Cast Group Photo */}
        <section className="w-full max-w-5xl mx-auto flex-1 min-h-0 flex flex-col items-center justify-center text-center gap-1 sm:gap-2 py-1">
          <div className="shrink-0">
            <ChristmasMenuTitle />
            <p className="mt-0.5 sm:mt-1 font-display text-sm sm:text-lg font-bold text-[#5A3F2D]">
              Hi, <span className="text-[#2B1B12]">{playerName}</span>!
            </p>
          </div>

          {/* Full-Body 18-Cast Group Photo (No circles, no names, Jeo beside Gehlee, Primo beside Victoria) */}
          <div className="w-full max-w-[820px] flex items-center justify-center min-h-0 shrink">
            <GroupPhotoCanvas
              equippedSkins={equippedSkins}
              housemateRoster={housemateRoster}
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
              </button>
            </div>

            {/* Bottom Utility Row: Shop · Bag · Customize · Ship Vote · Install */}
            <div className="relative flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={onOpenShop}
                className="ui-btn inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl bg-[#FFF9EE] hover:bg-[#F3E5CA] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] font-display text-xs sm:text-sm font-bold text-[#2B1B12] cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 text-[#D97706]" />
                <span>Shop</span>
              </button>

              {onOpenBag && (
                <button
                  type="button"
                  onClick={onOpenBag}
                  className="relative ui-btn inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl bg-[#FFF9EE] hover:bg-[#E0F2FE] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] font-display text-xs sm:text-sm font-bold text-[#2B1B12] cursor-pointer"
                >
                  <Backpack className="w-4 h-4 text-[#0284C7]" />
                  <span>Bag</span>
                  {bagItemCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0284C7] text-white border-2 border-[#2B1B12] text-[9.5px] font-extrabold flex items-center justify-center tabular-nums">
                      {bagItemCount > 99 ? '99+' : bagItemCount}
                    </span>
                  )}
                </button>
              )}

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

              {onOpenShipVoting && (
                <button
                  type="button"
                  onClick={onOpenShipVoting}
                  className="ui-btn inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl bg-[#FFF9EE] hover:bg-[#E0F2FE] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] font-display text-xs sm:text-sm font-bold text-[#2B1B12] cursor-pointer"
                >
                  <Ship className="w-4 h-4 text-[#0284C7]" />
                  <span>Ship Vote</span>
                </button>
              )}

              <PWAInstallButton />
            </div>
          </div>
        </section>

        <footer className="h-1 shrink-0" />

        {/* Bottom-right floating icons: Info + Support + TikTok (no bg) */}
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

        {/* Donation / QR Modal (GCash · MariBank · Maya) — Full Screen Mobile & Left-QR Landscape UI */}
        {showDonation && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2218]/80 backdrop-blur-[3px] p-0 [@media(min-width:768px)_and_(min-height:540px)]:p-4 animate-backdrop-in"
            onClick={() => setShowDonation(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="support-dev-title"
              className="relative w-full h-dvh [@media(min-width:768px)_and_(min-height:540px)]:h-auto [@media(min-width:768px)_and_(min-height:540px)]:max-h-[90dvh] [@media(min-width:768px)_and_(min-height:540px)]:max-w-2xl rounded-none [@media(min-width:768px)_and_(min-height:540px)]:rounded-3xl border-0 [@media(min-width:768px)_and_(min-height:540px)]:border-[3.5px] border-[#14532D] bg-[#FFFDF7] shadow-[0_8px_0_#0D3A1F,0_24px_48px_rgba(0,0,0,0.55)] overflow-hidden animate-pop-in flex flex-col [@media(orientation:landscape)]:grid [@media(orientation:landscape)]:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] [@media(orientation:landscape)]:grid-rows-[minmax(0,1fr)]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Portrait Top Ribbon Header (hidden in landscape where header sits cleanly in right column) */}
              <div className="[@media(orientation:landscape)]:hidden relative shrink-0 bg-gradient-to-r from-[#B91C1C] via-[#DC2626] to-[#B91C1C] px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2.5 border-b-[3px] border-[#14532D] flex items-center justify-between overflow-hidden">
                <Snowflake className="pointer-events-none w-5 h-5 text-white/30 absolute -left-1 top-1 rotate-12" />
                <Snowflake className="pointer-events-none w-4 h-4 text-[#FDE68A]/45 absolute right-14 top-1" />
                <div className="relative flex items-center gap-2 text-[#FFF9EE]">
                  <Gift className="w-4 h-4 text-[#FDE047]" />
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-black border ${activeDonation.badgeClass}`}
                  >
                    <Sparkles className="w-2.5 h-2.5" />
                    <span>{activeDonation.label} · QRPh</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDonation(false)}
                  aria-label="Close support modal"
                  className="relative p-1 bg-transparent border-0 text-[#FFF9EE]/90 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5 stroke-[2.75]" />
                </button>
              </div>

              {/* LEFT PANEL (Landscape) / CENTER TOP (Portrait): Active QR Code */}
              <div className="relative flex-1 min-h-0 flex flex-col items-center justify-center bg-gradient-to-br from-[#ECFDF5] via-[#FFFDF7] to-[#FEF2F2] p-4 pl-[max(1rem,env(safe-area-inset-left))] [@media(orientation:landscape)]:p-3 [@media(orientation:landscape)]:pl-[max(0.85rem,env(safe-area-inset-left))] sm:p-5 border-b-[3px] [@media(orientation:landscape)]:border-b-0 [@media(orientation:landscape)]:border-r-[3px] border-[#14532D]/20 overflow-hidden">
                <Snowflake className="pointer-events-none w-7 h-7 text-[#14532D]/10 absolute top-3 left-3 rotate-12" />
                <Snowflake className="pointer-events-none w-6 h-6 text-[#DC2626]/10 absolute bottom-3 right-3 -rotate-12" />
                <div
                  className={`relative h-full max-h-[290px] [@media(orientation:landscape)]:max-h-full aspect-square max-w-full rounded-2xl bg-white p-2 sm:p-2.5 border-2 border-dashed shadow-inner flex items-center justify-center transition-colors ${activeDonation.frameBorderClass}`}
                >
                  <img
                    key={activeDonation.id}
                    src={activeDonation.qrSrc}
                    alt={`${activeDonation.label} InstaPay QR Code`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain rounded-xl select-none"
                  />
                </div>
              </div>

              {/* RIGHT PANEL (Landscape) / BOTTOM (Portrait): Header + Filter Tabs + Message + Actions */}
              <div className="shrink-0 [@media(orientation:landscape)]:flex-1 [@media(orientation:landscape)]:min-h-0 [@media(orientation:landscape)]:flex [@media(orientation:landscape)]:flex-col bg-[#FFFDF7] overflow-y-auto overscroll-contain">
                {/* Landscape Right-Side Festive Header */}
                <div className="hidden [@media(orientation:landscape)]:flex relative shrink-0 bg-gradient-to-r from-[#B91C1C] via-[#DC2626] to-[#B91C1C] px-4 py-2.5 pr-[max(1rem,env(safe-area-inset-right))] border-b-[3px] border-[#14532D] items-center justify-between overflow-hidden">
                  <Snowflake className="pointer-events-none w-5 h-5 text-white/30 absolute -left-1 top-1 rotate-12" />
                  <Snowflake className="pointer-events-none w-4 h-4 text-[#FDE68A]/45 absolute right-14 top-1" />
                  <div className="relative flex items-center gap-2 text-[#FFF9EE]">
                    <Gift className="w-4 h-4 text-[#FDE047]" />
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-black border ${activeDonation.badgeClass}`}
                    >
                      <Sparkles className="w-2.5 h-2.5" />
                      <span>{activeDonation.label} · QRPh</span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowDonation(false)}
                    aria-label="Close support modal"
                    className="relative p-1 bg-transparent border-0 text-[#FFF9EE]/90 hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5 stroke-[2.75]" />
                  </button>
                </div>

                {/* Warm Christmas Copy + Payment Channel Filter + Actions */}
                <div className="flex-1 flex flex-col justify-center px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] [@media(orientation:landscape)]:py-3 [@media(orientation:landscape)]:pr-[max(1rem,env(safe-area-inset-right))] sm:p-5 text-center">
                  <h2
                    id="support-dev-title"
                    className="font-display text-lg sm:text-xl [@media(max-height:420px)]:text-base font-black text-[#14532D] leading-tight"
                  >
                    Merry Christmas! Support the Dev
                  </h2>

                  {/* Channel Filter Tabs: GCash · MariBank · Maya */}
                  <div
                    role="tablist"
                    aria-label="Select payment channel"
                    className="mt-2.5 grid grid-cols-3 gap-1.5"
                  >
                    {DONATION_CHANNELS.map((ch) => {
                      const active = ch.id === activeDonation.id;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            setDonationChannel(ch.id);
                            setDonationCopied(false);
                          }}
                          className={`py-1.5 px-2 rounded-xl font-display text-xs sm:text-[13px] font-bold border-2 transition-all cursor-pointer whitespace-nowrap ${
                            active
                              ? ch.activeTabClass
                              : 'bg-[#FFF9EE] text-[#5A3F2D] border-[#2B1B12]/20 hover:border-[#2B1B12]/50 hover:text-[#2B1B12]'
                          }`}
                        >
                          {ch.label}
                        </button>
                      );
                    })}
                  </div>

                  <p className="mt-2 text-xs sm:text-[13px] [@media(max-height:420px)]:text-[11px] font-bold text-[#5A3F2D] leading-relaxed">
                    {activeDonation.hint} Salamat sa suporta ngayong Pasko!
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                    {activeDonation.phone && (
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard
                            ?.writeText(activeDonation.phone!)
                            .then(() => {
                              setDonationCopied(true);
                              window.setTimeout(() => setDonationCopied(false), 1600);
                            })
                            .catch(() => { });
                        }}
                        className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-b from-[#15803D] to-[#14532D] hover:brightness-110 text-white font-display text-xs sm:text-sm font-bold border-2 border-[#0D3A1F] shadow-[0_3px_0_#0D3A1F] cursor-pointer active:translate-y-0.5 whitespace-nowrap"
                      >
                        <span className="tabular-nums">{activeDonation.phone}</span>
                        <span className="shrink-0 text-[10px] font-extrabold text-[#FDE68A]">
                          {donationCopied ? '✓ Copied!' : 'Copy'}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setShowDonation(false)}
                      className="shrink-0 px-4 py-2 rounded-xl bg-gradient-to-b from-[#DC2626] to-[#B91C1C] hover:brightness-110 text-white font-display text-xs sm:text-sm font-bold border-2 border-[#7F1D1D] shadow-[0_3px_0_#7F1D1D] cursor-pointer active:translate-y-0.5 whitespace-nowrap"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Major Update Summary Modal */}
        {showUpdateNotice && (
          <UpdateNoticeModal onClose={() => setShowUpdateNotice(false)} />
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
    icon: ComponentType<{ className?: string }>;
  }> = [
      { id: 'hug', title: 'Hug a Housemate', tag: 'Ronnie vs Housemates', accent: '#D92654', icon: Heart },
      { id: 'tag', title: 'Tag / Habulan', tag: 'All 18 Cast · AI Bots', accent: '#2563EB', icon: Flame },
      { id: 'pasa_picha', title: "Domino's Pasa-Picha", tag: '2×3 Pizza Patintero', accent: '#EA580C', icon: Pizza },
      { id: 'dowee_donut', title: 'Dowee Donut Dama', tag: '8×8 Choco Dama', accent: '#DB2777', icon: Gamepad2 },
      { id: 'arm_wrestling', title: 'Arm Wrestling', tag: 'Choose Hero · Boss Ladder', accent: '#B45309', icon: FlexedArmIcon },
      { id: 'housemate_saga', title: 'Housemate Saga', tag: 'Match-3 · Rare Boosters', accent: '#7C3AED', icon: Sparkles },
      { id: 'jigsaw_puzzle', title: 'Jigsaw Puzzle', tag: 'Random Photo · Auto-Save', accent: '#0D9488', icon: Puzzle },
    ];

  const savedJigsaw = selectedMode === 'jigsaw_puzzle' ? loadSavedJigsaw() : null;

  const modePreviewSrc: Partial<Record<SingleModeId, string>> = {
    hug: previewHug,
    tag: previewTag,
    pasa_picha: previewPizza,
    dowee_donut: previewDonut,
    jigsaw_puzzle: savedJigsaw?.photoSrc ?? JIGSAW_PRESETS[3].src,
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
            onClick={() =>
              onOpenInfo(
                selectedMode === 'pasa_picha'
                  ? 'pizza'
                  : selectedMode === 'dowee_donut'
                    ? 'donut'
                    : selectedMode === 'arm_wrestling'
                      ? 'arm_wrestling'
                      : selectedMode === 'housemate_saga'
                        ? 'housemate_saga'
                        : selectedMode === 'jigsaw_puzzle'
                          ? 'jigsaw_puzzle'
                          : selectedMode,
              )
            }
            aria-label="Mode info"
            className="w-8 h-8 rounded-xl bg-[#FFF9EE] hover:bg-[#F3E5CA] border-2 border-[#2B1B12] flex items-center justify-center text-[#244EC2] cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Responsive Split: Horizontal Mode Tabs on narrow screens, Independent Dual-Scroll Columns on sm+ */}
      <div className="w-full max-w-5xl mx-auto flex-1 min-h-0 pt-2.5 pb-2 flex flex-col sm:grid sm:grid-cols-[215px_1fr] sm:grid-rows-[minmax(0,1fr)] gap-2.5 sm:gap-4 overflow-hidden">
        {/* Left Column (or Top Scrollable Strip on Mobile Portrait): Choose Game Mode */}
        <nav
          className="flex flex-row sm:flex-col gap-1.5 sm:gap-2 overflow-x-auto sm:overflow-x-hidden sm:overflow-y-auto overscroll-contain shrink-0 sm:h-full sm:min-h-0 pb-1 sm:pb-3 sm:pr-1"
          aria-label="Single player game modes"
        >
          {modeCards.map(({ id, title, tag, accent, icon: Icon }) => {
            const active = selectedMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedMode(id)}
                className={`shrink-0 sm:w-full rounded-2xl border-2 px-2.5 py-2 sm:py-2.5 text-left flex items-center gap-2 transition-all cursor-pointer ${active
                  ? 'bg-[#2B1B12] text-[#FFF9EE] border-[#2B1B12] shadow-[0_3px_0_#D92654]'
                  : 'bg-[#FFF9EE] hover:bg-[#F3E5CA] text-[#2B1B12] border-[#C9AF82]'
                  }`}
              >
                <span
                  className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl border-2 border-[#2B1B12] flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: accent }}
                >
                  <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </span>
                <div className="min-w-0">
                  <div className="font-display text-xs sm:text-sm font-bold leading-tight whitespace-nowrap sm:truncate">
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

        {/* Right Column: Selected Mode Preview Image + Direct Individual Setup (Always Scrollable) */}
        <div className="flex-1 min-h-0 sm:h-full overflow-y-auto overscroll-contain px-0.5 pb-4 flex flex-col gap-3">
          {/* Preview Banner Image / Custom Illustrated Arcade Hero */}
          <div className="relative w-full h-24 sm:h-32 lg:h-36 rounded-2xl overflow-hidden border-2 border-[#2B1B12] shrink-0 bg-[#2B1B12]">
            {modePreviewSrc[selectedMode] ? (
              <img
                src={modePreviewSrc[selectedMode]}
                alt={modeCards.find((m) => m.id === selectedMode)?.title ?? 'Mode preview'}
                className="w-full h-full object-cover"
                draggable={false}
              />
            ) : selectedMode === 'arm_wrestling' ? (
              <div className="w-full h-full bg-gradient-to-r from-[#1E3A8A] via-[#7C4720] to-[#991B1B] flex items-center justify-center gap-5 sm:gap-8 px-4">
                <CastAvatar
                  characterId={armPlayerId}
                  equippedSkins={equippedSkins}
                  className="w-14 h-14 sm:w-18 sm:h-18 drop-shadow-[0_4px_0_#2B1B12]"
                />
                <span className="font-display text-2xl sm:text-4xl font-bold text-[#FEF08A] title-stroke">VS</span>
                <CastAvatar
                  characterId={activeArmOpp.id}
                  equippedSkins={equippedSkins}
                  className="w-14 h-14 sm:w-18 sm:h-18 drop-shadow-[0_4px_0_#2B1B12]"
                />
              </div>
            ) : (
              <div className="w-full h-full bg-gradient-to-r from-[#DB2777] via-[#7C3AED] to-[#2563EB] flex items-center justify-center gap-1.5 sm:gap-2.5 px-3">
                {(['gehlee', 'jeo', 'nathan', 'ronnie', 'victoria', 'primo', 'mikee'] as const).map((id) => (
                  <CastAvatar
                    key={id}
                    characterId={id}
                    equippedSkins={equippedSkins}
                    frameless
                    className="w-10 h-10 sm:w-14 sm:h-14 drop-shadow-[0_4px_2px_rgba(43,27,18,0.45)]"
                  />
                ))}
              </div>
            )}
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

              {onSelectHugRole && (
                <div>
                  <div className="flex items-center justify-between text-[11px] font-extrabold text-[#5A3F2D] mb-1 px-0.5">
                    <span className="uppercase tracking-wider">Play As</span>
                    <span className={hugRole === 'jeo' ? 'text-[#244EC2]' : 'text-[#D92654]'}>
                      {hugRole === 'jeo' ? 'Jeo · Defender (Mop)' : 'Ronnie · Hugger'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectHugRole('ronnie')}
                      className={`rounded-2xl border-2 px-2.5 py-2 flex items-center gap-2 transition-all cursor-pointer ${hugRole === 'ronnie'
                        ? 'bg-[#D92654] text-white border-[#2B1B12] shadow-[0_3px_0_#2B1B12]'
                        : 'bg-[#FFFDF8] hover:bg-[#F6E8CC] text-[#2B1B12] border-[#DEC498]'
                        }`}
                    >
                      <CastAvatar
                        characterId="ronnie"
                        equippedSkins={equippedSkins}
                        customCharacters={customCharacters}
                        className="w-8 h-8 shrink-0"
                      />
                      <div className="min-w-0 text-left">
                        <div className="font-display text-sm font-bold leading-tight truncate">Ronnie</div>
                        <div className={`text-[10px] font-bold leading-tight ${hugRole === 'ronnie' ? 'text-white/90' : 'text-[#7A5B44]'}`}>
                          Hug all 10
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectHugRole('jeo')}
                      className={`rounded-2xl border-2 px-2.5 py-2 flex items-center gap-2 transition-all cursor-pointer ${hugRole === 'jeo'
                        ? 'bg-[#244EC2] text-white border-[#2B1B12] shadow-[0_3px_0_#2B1B12]'
                        : 'bg-[#FFFDF8] hover:bg-[#F6E8CC] text-[#2B1B12] border-[#DEC498]'
                        }`}
                    >
                      <CastAvatar
                        characterId="jeo"
                        equippedSkins={equippedSkins}
                        customCharacters={customCharacters}
                        className="w-8 h-8 shrink-0"
                      />
                      <div className="min-w-0 text-left">
                        <div className="font-display text-sm font-bold leading-tight truncate">Jeo</div>
                        <div className={`text-[10px] font-bold leading-tight ${hugRole === 'jeo' ? 'text-white/90' : 'text-[#7A5B44]'}`}>
                          Protect &amp; Bonk
                        </div>
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {hugRole === 'ronnie' && customCharacters.length > 0 && onSelectHugAvatar && (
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

              {hugRole === 'ronnie' && (mopCount > 0 || shieldCount > 0 || summonSheaCount > 0) && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between px-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#6E513E]">
                    <span>House Item Loadout</span>
                    <span className="text-[#0284C7]">1 item max per game</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {mopCount > 0 && onToggleEquipMop && (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={equipMopForHug}
                      onClick={onToggleEquipMop}
                      className={`w-full rounded-2xl border-2 px-3 py-2 flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        equipMopForHug
                          ? 'bg-[#E0F2FE] border-[#0284C7] shadow-[0_2px_0_#0284C7]'
                          : 'bg-[#FFFDF8] hover:bg-[#F6E8CC] border-[#DEC498]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <MopItemSvg className="w-7 h-7 shrink-0" />
                        <div className="text-left min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display text-xs sm:text-sm font-bold text-[#2B1B12] leading-tight truncate">
                              Use House Mop
                            </span>
                            <span className="px-1.5 py-0.5 rounded-full bg-[#0284C7] text-white text-[9.5px] font-extrabold tabular-nums leading-none">
                              ×{mopCount}
                            </span>
                          </div>
                          <p className="text-[10px] font-bold text-[#5A3F2D] leading-tight truncate">
                            Bonk &amp; stun Jeo (1 use)
                          </p>
                        </div>
                      </div>
                      <div
                        className={`w-9 h-5.5 rounded-full border-2 border-[#2B1B12] p-0.5 flex items-center transition-colors shrink-0 ${
                          equipMopForHug ? 'bg-[#0284C7] justify-end' : 'bg-[#E6D6B7] justify-start'
                        }`}
                      >
                        <span className="w-3.5 h-3.5 rounded-full bg-white border border-[#2B1B12] shadow-sm" />
                      </div>
                    </button>
                  )}

                  {shieldCount > 0 && onToggleEquipShield && (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={equipShieldForHug}
                      onClick={onToggleEquipShield}
                      className={`w-full rounded-2xl border-2 px-3 py-2 flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        equipShieldForHug
                          ? 'bg-[#FEF3C7] border-[#D97706] shadow-[0_2px_0_#D97706]'
                          : 'bg-[#FFFDF8] hover:bg-[#F6E8CC] border-[#DEC498]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <ShieldCharmSvg className="w-7 h-7 shrink-0" />
                        <div className="text-left min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display text-xs sm:text-sm font-bold text-[#2B1B12] leading-tight truncate">
                              Shield Charm
                            </span>
                            <span className="px-1.5 py-0.5 rounded-full bg-[#D97706] text-white text-[9.5px] font-extrabold tabular-nums leading-none">
                              ×{shieldCount}
                            </span>
                          </div>
                          <p className="text-[10px] font-bold text-[#5A3F2D] leading-tight truncate">
                            Blocks 2 Jeo hits (1 use)
                          </p>
                        </div>
                      </div>
                      <div
                        className={`w-9 h-5.5 rounded-full border-2 border-[#2B1B12] p-0.5 flex items-center transition-colors shrink-0 ${
                          equipShieldForHug ? 'bg-[#D97706] justify-end' : 'bg-[#E6D6B7] justify-start'
                        }`}
                      >
                        <span className="w-3.5 h-3.5 rounded-full bg-white border border-[#2B1B12] shadow-sm" />
                      </div>
                    </button>
                  )}

                  {summonSheaCount > 0 && onToggleEquipSummonShea && (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={equipSummonSheaForHug}
                      onClick={onToggleEquipSummonShea}
                      className={`w-full rounded-2xl border-2 px-3 py-2 flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        equipSummonSheaForHug
                          ? 'bg-[#FCE7F3] border-[#EC4899] shadow-[0_2px_0_#EC4899]'
                          : 'bg-[#FFFDF8] hover:bg-[#F6E8CC] border-[#DEC498]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <BagItemIcon id="summon_shea" className="w-7 h-7 shrink-0" />
                        <div className="text-left min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display text-xs sm:text-sm font-bold text-[#2B1B12] leading-tight truncate">
                              Summon Shea
                            </span>
                            <span className="px-1.5 py-0.5 rounded-full bg-[#EC4899] text-white text-[9.5px] font-extrabold tabular-nums leading-none">
                              ×{summonSheaCount}
                            </span>
                          </div>
                          <p className="text-[10px] font-bold text-[#5A3F2D] leading-tight truncate">
                            30s Jeo distract ([1 / E] or tap)
                          </p>
                        </div>
                      </div>
                      <div
                        className={`w-9 h-5.5 rounded-full border-2 border-[#2B1B12] p-0.5 flex items-center transition-colors shrink-0 ${
                          equipSummonSheaForHug ? 'bg-[#EC4899] justify-end' : 'bg-[#E6D6B7] justify-start'
                        }`}
                      >
                        <span className="w-3.5 h-3.5 rounded-full bg-white border border-[#2B1B12] shadow-sm" />
                      </div>
                    </button>
                  )}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={onStart}
                className={`ui-btn w-full h-11 sm:h-12 rounded-2xl text-white font-display text-base sm:text-lg font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer ${
                  hugRole === 'jeo'
                    ? 'bg-[#244EC2] hover:bg-[#1E40AF]'
                    : 'bg-[#D92654] hover:bg-[#C41E49]'
                }`}
              >
                <Play className="w-5 h-5 fill-white" />
                <span>{hugRole === 'jeo' ? 'Play as Jeo (Defender)' : 'Play Hug a Housemate'}</span>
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

              {/* Mode Toggle: Rescue (3 Heroes, 3-Click Crack) vs No-Save */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTagMode('rescue')}
                  className={`py-2 px-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${tagMode === 'rescue'
                    ? 'bg-[#059669] text-white border-[#2B1B12] shadow-[0_2px_0_#2B1B12]'
                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                    }`}
                >
                  <div className="text-xs font-extrabold leading-tight">Rescue Mode</div>
                  <div className={`text-[9.5px] font-bold leading-tight mt-0.5 ${tagMode === 'rescue' ? 'text-white/90' : 'text-[#6E513E]'}`}>
                    3 Heroes · 3 Clicks Crack
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setTagMode('no_save')}
                  className={`py-2 px-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${tagMode === 'no_save'
                    ? 'bg-[#7C3AED] text-white border-[#2B1B12] shadow-[0_2px_0_#2B1B12]'
                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                    }`}
                >
                  <div className="text-xs font-extrabold leading-tight">No-Save Mode</div>
                  <div className={`text-[9.5px] font-bold leading-tight mt-0.5 ${tagMode === 'no_save' ? 'text-white/90' : 'text-[#6E513E]'}`}>
                    Walang Save · Freeze Out!
                  </div>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTagRole('tag_runner')}
                    className={`flex-1 py-1.5 px-2 rounded-xl border-2 text-xs font-extrabold cursor-pointer ${tagRole === 'tag_runner' ? 'bg-[#059669] text-white border-[#2B1B12] shadow-[0_2px_0_#2B1B12]' : 'bg-[#FFFDF8] border-[#DEC498]'
                      }`}
                  >
                    {tagMode === 'rescue' ? 'Hero' : 'Survivor'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTagRole('tag_chaser')}
                    className={`flex-1 py-1.5 px-2 rounded-xl border-2 text-xs font-extrabold cursor-pointer ${tagRole === 'tag_chaser' ? 'bg-[#DC2626] text-white border-[#2B1B12] shadow-[0_2px_0_#2B1B12]' : 'bg-[#FFFDF8] border-[#DEC498]'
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

              {speedSodaCount > 0 && onToggleEquipSpeedSoda && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={equipSpeedSodaForTag}
                  onClick={onToggleEquipSpeedSoda}
                  className={`w-full rounded-2xl border-2 px-3 py-2 flex items-center justify-between gap-2.5 transition-all cursor-pointer ${
                    equipSpeedSodaForTag
                      ? 'bg-[#D1FAE5] border-[#059669] shadow-[0_2px_0_#059669]'
                      : 'bg-[#FFFDF8] hover:bg-[#F6E8CC] border-[#DEC498]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <SpeedSodaSvg className="w-7 h-7 shrink-0" />
                    <div className="text-left min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-display text-xs sm:text-sm font-bold text-[#2B1B12] leading-tight truncate">
                          Use Speed Soda
                        </span>
                        <span className="px-1.5 py-0.5 rounded-full bg-[#059669] text-white text-[9.5px] font-extrabold tabular-nums leading-none">
                          ×{speedSodaCount}
                        </span>
                      </div>
                          <p className="text-[10px] font-bold text-[#5A3F2D] leading-tight truncate">
                            Tap Soda button or [2] for 12s Turbo (consumes 1)
                          </p>
                    </div>
                  </div>
                  <div
                    className={`w-10 h-6 rounded-full border-2 border-[#2B1B12] p-0.5 flex items-center transition-colors shrink-0 ${
                      equipSpeedSodaForTag ? 'bg-[#059669] justify-end' : 'bg-[#E6D6B7] justify-start'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-white border border-[#2B1B12] shadow-sm" />
                  </div>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  onStartSoloTag({
                    characterId: tagChar,
                    totalPlayers: tagTotal,
                    chaserCount: tagChasers,
                    playerRole: tagRole,
                    tagMode,
                    durationSec: tagDuration,
                  })
                }
                className="mt-0.5 ui-btn w-full h-11 sm:h-12 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-display text-base sm:text-lg font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <Play className="w-5 h-5 fill-white" />
                <span>{tagMode === 'no_save' ? 'Play No-Save Habulan' : 'Play Habulan'}</span>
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

          {/* MODE 5: ARM WRESTLING (Circular Profiles Only — Choose Your Player + Choose Opponent w/ Dynamic Final Boss!) */}
          {selectedMode === 'arm_wrestling' && (
            <div className="flex flex-col gap-3">
              {/* Choose Your Player — Circular Avatars Only (Zero Boxy Backgrounds) */}
              <div>
                <div className="flex items-center justify-between text-[11px] font-extrabold text-[#5A3F2D] mb-1.5 px-0.5">
                  <span className="uppercase tracking-wider">Choose Your Player</span>
                  <span className="text-[#2563EB]">
                    {activeArmPlayer.name} {armPlayerId === 'jeo' ? '· Boss: Anthony' : '· Boss: Jeo'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 py-0.5">
                  {ARM_ROSTER.map((hero) => {
                    const selected = hero.id === armPlayerId;
                    return (
                      <button
                        key={hero.id}
                        type="button"
                        onClick={() => {
                          setArmPlayerId(hero.id);
                          const nextLadder = getArmOpponentLadder(hero.id);
                          if (!nextLadder.some((o) => o.id === armOppId)) {
                            setArmOppId(nextLadder[0].id);
                          }
                        }}
                        title={hero.name}
                        className="flex flex-col items-center gap-1 bg-transparent border-0 p-0 cursor-pointer group focus:outline-none"
                      >
                        <div
                          className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-transform ${
                            selected
                              ? 'scale-110 ring-[3px] ring-[#2563EB] ring-offset-2 ring-offset-[#F8EBD0] drop-shadow-[0_3px_6px_rgba(37,99,235,0.45)]'
                              : 'opacity-85 group-hover:opacity-100 group-hover:scale-105'
                          }`}
                        >
                          <CastAvatar
                            characterId={hero.id}
                            equippedSkins={equippedSkins}
                            className="w-full h-full"
                          />
                        </div>
                        <span
                          className={`text-[10px] font-extrabold leading-none ${
                            selected ? 'text-[#2563EB]' : 'text-[#5A3F2D]'
                          }`}
                        >
                          {hero.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Choose Opponent Ladder — Circular Avatars Only (Dynamic Final Boss Crown) */}
              <div>
                <div className="flex items-center justify-between text-[11px] font-extrabold text-[#5A3F2D] mb-1.5 px-0.5">
                  <span className="uppercase tracking-wider">Choose Opponent</span>
                  <span className="text-[#B45309]">
                    {activeArmOpp.isFinalBoss ? '👑 FINAL BOSS · ' : ''}
                    {activeArmOpp.name} · +{activeArmOpp.coinReward}c
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 py-0.5">
                  {armLadder.map((opp) => {
                    const selected = opp.id === activeArmOpp.id;
                    return (
                      <button
                        key={opp.id}
                        type="button"
                        onClick={() => setArmOppId(opp.id)}
                        title={`${opp.name} (${opp.difficultyLabel})`}
                        className="relative flex flex-col items-center gap-1 bg-transparent border-0 p-0 cursor-pointer group focus:outline-none"
                      >
                        <div
                          className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-transform ${
                            selected
                              ? 'scale-110 ring-[3px] ring-[#D97706] ring-offset-2 ring-offset-[#F8EBD0] drop-shadow-[0_3px_6px_rgba(217,119,6,0.45)]'
                              : 'opacity-85 group-hover:opacity-100 group-hover:scale-105'
                          }`}
                        >
                          <CastAvatar
                            characterId={opp.id}
                            equippedSkins={equippedSkins}
                            className="w-full h-full"
                          />
                          {opp.isFinalBoss && (
                            <span className="absolute -top-1.5 -right-1 text-[11px] leading-none drop-shadow">
                              👑
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-[10px] font-extrabold leading-none ${
                            selected ? 'text-[#B45309]' : 'text-[#5A3F2D]'
                          }`}
                        >
                          {opp.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onStartArmWrestling?.(armPlayerId, activeArmOpp.id)}
                className="ui-btn w-full h-11 sm:h-12 rounded-2xl bg-[#B45309] hover:bg-[#92400E] text-white font-display text-base sm:text-lg font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <FlexedArmIcon className="w-5 h-5" />
                <span>
                  {activeArmPlayer.name} vs {activeArmOpp.name}
                  {activeArmOpp.isFinalBoss ? ' (BOSS)' : ''}
                </span>
              </button>
            </div>
          )}

          {/* MODE 6: HOUSEMATE SAGA MATCH-3 (2 Distinct Modes: Moves Only vs Timed + Moves) */}
          {selectedMode === 'housemate_saga' && (
            <div className="flex flex-col gap-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                {SAGA_STAGES.map((st) => {
                  const active = sagaStage === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setSagaStage(st.id)}
                      className={`rounded-2xl border-2 px-3 py-3 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                        active
                          ? 'bg-[#2B1B12] text-[#FFF9EE] border-[#2B1B12] shadow-[0_3px_0_#7C3AED]'
                          : 'bg-[#FFFDF8] hover:bg-[#F6E8CC] text-[#2B1B12] border-[#DEC498]'
                      }`}
                    >
                      <span className="font-display text-sm sm:text-base font-bold leading-tight">
                        {st.label}
                      </span>
                      <span
                        className={`text-[11px] font-extrabold leading-tight ${
                          active ? 'text-[#FDE68A]' : st.hasTimer ? 'text-[#D92654]' : 'text-[#7C3AED]'
                        }`}
                      >
                        {st.hasTimer ? 'Timer + Moves' : 'Moves Only · No Timer'}
                      </span>
                      <span
                        className={`text-[10px] font-extrabold tabular-nums ${
                          active ? 'text-[#6EE7B7]' : 'text-[#059669]'
                        }`}
                      >
                        Varies / Level · +{st.baseCoinReward}c+
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => onStartHousemateSaga?.(sagaStage)}
                className="ui-btn w-full h-11 sm:h-12 rounded-2xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-display text-base sm:text-lg font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <Sparkles className="w-5 h-5" />
                <span>Play Housemate Saga</span>
              </button>
            </div>
          )}

          {/* MODE 7: JIGSAW PUZZLE (Random Full-Size Photo · Custom Upload · Auto-Save) */}
          {selectedMode === 'jigsaw_puzzle' && (
            <div className="flex flex-col gap-2.5">
              <input
                ref={jigsawUploadInputRef}
                type="file"
                accept="image/*"
                onChange={handleChooseCustomJigsawFile}
                className="hidden"
              />
              <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#DEC498] p-3 text-center space-y-1">
                <p className="font-display text-sm sm:text-base font-bold text-[#2B1B12]">
                  {savedJigsaw
                    ? `Unfinished Puzzle Saved (${savedJigsaw.placedIds.length}/${savedJigsaw.cols * savedJigsaw.rows})`
                    : 'Random Full-Size Jigsaw'}
                </p>
                <p className="text-[11px] font-bold text-[#6E513E]">
                  True interlocking piece shapes · auto piece count by image size · play random or upload your own
                </p>
              </div>

              {savedJigsaw ? (
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => onStartJigsawPuzzle?.({ forceNewRandom: false })}
                    className="ui-btn h-11 sm:h-12 rounded-2xl bg-[#0D9488] hover:bg-[#0F766E] text-white font-display text-xs sm:text-sm font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Puzzle className="w-4 h-4 shrink-0" />
                    <span>Continue</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartJigsawPuzzle?.({ forceNewRandom: true })}
                    className="ui-btn h-11 sm:h-12 rounded-2xl bg-[#FDE68A] hover:bg-[#FCD34D] text-[#2B1B12] font-display text-xs sm:text-sm font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>New Random</span>
                  </button>
                  <button
                    type="button"
                    disabled={uploadingJigsaw}
                    onClick={() => jigsawUploadInputRef.current?.click()}
                    className="ui-btn h-11 sm:h-12 rounded-2xl bg-[#FFF7ED] hover:bg-[#FFEDD5] text-[#9A3412] font-display text-xs sm:text-sm font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                  >
                    <ImagePlus className="w-4 h-4 shrink-0" />
                    <span>{uploadingJigsaw ? '...' : 'Custom'}</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onStartJigsawPuzzle?.({ forceNewRandom: false })}
                    className="ui-btn h-11 sm:h-12 rounded-2xl bg-[#0D9488] hover:bg-[#0F766E] text-white font-display text-sm sm:text-base font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Puzzle className="w-4 h-4 shrink-0" />
                    <span>Random Puzzle</span>
                  </button>
                  <button
                    type="button"
                    disabled={uploadingJigsaw}
                    onClick={() => jigsawUploadInputRef.current?.click()}
                    className="ui-btn h-11 sm:h-12 rounded-2xl bg-[#FFF7ED] hover:bg-[#FFEDD5] text-[#9A3412] font-display text-sm sm:text-base font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <ImagePlus className="w-4 h-4 shrink-0" />
                    <span>{uploadingJigsaw ? 'Loading...' : 'Custom Upload'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
