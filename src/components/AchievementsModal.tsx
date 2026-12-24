import {
  AlertTriangle,
  Award,
  Check,
  ChevronRight,
  ClipboardPaste,
  Clock,
  Copy,
  Crown,
  Flame,
  Gamepad2,
  Gift,
  Globe,
  Heart,
  History,
  ListChecks,
  Lock,
  LogOut,
  Mail,
  Maximize2,
  Pencil,
  Pin,
  Pizza,
  Save,
  Settings,
  Shield,
  Sparkles,
  Star,
  Trophy,
  User as UserIcon,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { type FormEvent, type PointerEvent as ReactPointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  redeemGiftCode,
  type CloudPlayerProfile,
  type RedeemGiftCodeResult,
} from '../lib/firebase';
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
  isSecretTrackVisible,
  JEO_DIFFICULTY_DURATIONS,
  JEO_DIFFICULTY_LABELS,
  SHOP_SKINS,
} from '../game/config';
import type { CustomCharacterConfig } from '../game/customCharacter';
import {
  formatMatchRelativeTime,
  type MatchHistoryEntry,
  type MatchHistoryMode,
} from '../game/matchHistory';
import type { HousemateRosterState } from '../game/newHousemates';
import {
  computeRankProgress,
  GRANDMASTER_START_STARS,
  MAX_RANK_SHIELDS,
  RANK_TIERS,
  TIER_PROMOTION_REWARDS,
  type RankState,
  type RankTierDefinition,
} from '../game/rank';
import { sound } from '../game/sound';
import type {
  AchievementTier,
  AchievementTrack,
  BestRecordsMap,
  CareerStats,
} from '../game/types';
import { BadgeCrest } from './BadgeCrest';
import { buildPlayableCastList, CastAvatar } from './CastAvatar';
import { CoinBadge } from './CoinBadge';
import { GamepadSettingsPanel } from './GamepadSettings';
import { enterFullscreenLandscape, type TouchControlsMode } from './IntroScreens';
import { RankTierIcon } from './RankBadgeCard';

interface RankTrailNode {
  key: string;
  tier: RankTierDefinition;
  level: number;
  shortLabel: string;
  title: string;
  requiredStars: number;
  endStars: number;
  isGrandmaster: boolean;
}

function buildRankTrailNodes(): RankTrailNode[] {
  const nodes: RankTrailNode[] = [];
  let cursor = 0;
  for (let i = 0; i < RANK_TIERS.length - 1; i++) {
    const tier = RANK_TIERS[i];
    for (let lv = 1; lv <= tier.levels; lv++) {
      nodes.push({
        key: `${tier.id}-${lv}`,
        tier,
        level: lv,
        shortLabel: `${tier.label[0]}${lv}`,
        title: `${tier.label} ${lv}`,
        requiredStars: cursor,
        endStars: cursor + tier.starsPerLevel,
        isGrandmaster: false,
      });
      cursor += tier.starsPerLevel;
    }
  }
  const gm = RANK_TIERS[RANK_TIERS.length - 1];
  nodes.push({
    key: 'grandmaster',
    tier: gm,
    level: 1,
    shortLabel: 'GM',
    title: 'Grandmaster',
    requiredStars: GRANDMASTER_START_STARS,
    endStars: GRANDMASTER_START_STARS,
    isGrandmaster: true,
  });
  return nodes;
}

interface AchievementsModalProps {
  open: boolean;
  playerName: string;
  coins: number;
  bestRecords: BestRecordsMap;
  careerStats: CareerStats;
  rankState: RankState;
  rankWins?: number;
  muted?: boolean;
  touchControlsMode?: TouchControlsMode;
  user?: User | null;
  authLoading?: boolean;
  authError?: string | null;
  cloudProfile?: CloudPlayerProfile | null;
  equippedSkins?: Record<string, string>;
  customCharacters?: CustomCharacterConfig[];
  housemateRoster?: HousemateRosterState;
  favoriteCharacter?: string;
  matchHistory?: MatchHistoryEntry[];
  pinnedBadgeIds?: string[];
  onTogglePinBadge?: (trackId: string) => void;
  onToggleMute?: () => void;
  onChangeTouchControlsMode?: (mode: TouchControlsMode) => void;
  onGoogleSignIn?: () => void;
  onSignOut?: () => void;
  onSaveProfile?: (patch: { displayName: string; favoriteCharacter: string }) => Promise<void> | void;
  onClaimRewards: (tiers: AchievementTier[]) => void;
  onOpenMail?: () => void;
  onClose: () => void;
}

type ProfileTabId = 'profile' | 'tasks' | 'settings';
type BadgeCategory = 'all' | 'hug' | 'tag' | 'pizza' | 'donut' | 'arm' | 'saga' | 'arcade' | 'rank';
type BadgeStatusFilter = 'all' | 'claimable' | 'in_progress' | 'maxed';

const MATCH_MODE_LABELS: Record<MatchHistoryMode, { label: string; bg: string; text: string }> = {
  'Hug (Ronnie)': { label: 'Hug · Ronnie', bg: '#FFE4EC', text: '#BE123C' },
  'Hug (Jeo)': { label: 'Hug · Jeo Guard', bg: '#F3E8FF', text: '#6D28D9' },
  'Tag / Habulan': { label: 'Habulan', bg: '#DBEAFE', text: '#1D4ED8' },
  'Pasa-Picha': { label: 'Pasa Picha', bg: '#FFEDD5', text: '#C2410C' },
  'Donut Dama': { label: 'Donut Dama', bg: '#FCE7F3', text: '#BE185D' },
  'Arm Wrestling': { label: 'Arm Wrestle', bg: '#FEF3C7', text: '#B45309' },
  'Housemate Saga': { label: 'Housemate Saga', bg: '#E0E7FF', text: '#4338CA' },
  'Jigsaw Puzzle': { label: 'Jigsaw', bg: '#CCFBF1', text: '#0F766E' },
  'Bangka Sea Race': { label: 'Trip to Palawan', bg: '#E0F2FE', text: '#0369A1' },
  'Bangka Infinite': { label: 'Palawan Sea', bg: '#CFFAFE', text: '#0E7490' },
  Multiplayer: { label: 'Multiplayer', bg: '#DCFCE7', text: '#047857' },
};

const CATEGORY_OPTIONS: Array<{ id: BadgeCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'hug', label: 'Hug' },
  { id: 'tag', label: 'Habulan' },
  { id: 'pizza', label: 'Pizza' },
  { id: 'donut', label: 'Donut' },
  { id: 'arm', label: 'Arm Wrestle' },
  { id: 'saga', label: 'Saga' },
  { id: 'arcade', label: 'Arcade' },
  { id: 'rank', label: 'Rank & MP' },
];

const TAB_TITLES: Record<ProfileTabId, string> = {
  profile: 'Profile',
  tasks: 'Badges & Tasks',
  settings: 'Settings',
};

function formatCompactNum(value: number): string {
  if (value >= 1000) {
    const k = value / 1000;
    return Number.isInteger(k) ? `${k}k` : `${k.toFixed(1)}k`;
  }
  return String(value);
}

export function AchievementsModal({
  open,
  playerName,
  coins,
  bestRecords,
  careerStats,
  rankState,
  rankWins: rankWinsProp,
  muted = false,
  touchControlsMode = 'auto',
  user = null,
  authLoading = false,
  authError = null,
  cloudProfile = null,
  equippedSkins = {},
  customCharacters = [],
  housemateRoster,
  favoriteCharacter = 'ronnie',
  matchHistory = [],
  pinnedBadgeIds = [],
  onTogglePinBadge,
  onToggleMute,
  onChangeTouchControlsMode,
  onGoogleSignIn,
  onSignOut,
  onSaveProfile,
  onClaimRewards,
  onOpenMail,
  onClose,
}: AchievementsModalProps) {
  const [activeTab, setActiveTab] = useState<ProfileTabId>('profile');
  const [category, setCategory] = useState<BadgeCategory>('all');
  const [badgeStatusFilter, setBadgeStatusFilter] = useState<BadgeStatusFilter>('all');
  const [roadmapTrack, setRoadmapTrack] = useState<AchievementTrack | null>(null);
  const [editingProfile, setEditingProfile] = useState<boolean>(false);
  const [showRankTrailModal, setShowRankTrailModal] = useState<boolean>(false);
  const [isDraggingTrail, setIsDraggingTrail] = useState(false);
  const [editName, setEditName] = useState<string>(cloudProfile?.displayName || playerName);
  const [editFavChar, setEditFavChar] = useState<string>(
    cloudProfile?.favoriteCharacter || favoriteCharacter || 'ronnie',
  );
  const [savingProfile, setSavingProfile] = useState<boolean>(false);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  // Redeem Code state
  const [redeemInput, setRedeemInput] = useState<string>('');
  const [redeeming, setRedeeming] = useState<boolean>(false);
  const [redeemResult, setRedeemResult] = useState<RedeemGiftCodeResult | null>(null);

  const trailRef = useRef<HTMLDivElement | null>(null);
  const activeNodeRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef({ active: false, startX: 0, startScrollLeft: 0 });

  useEffect(() => {
    if (!open) {
      setShowRankTrailModal(false);
      setRoadmapTrack(null);
      setEditingProfile(false);
      setRedeemResult(null);
      return;
    }
    setEditName(cloudProfile?.displayName || playerName);
    setEditFavChar(cloudProfile?.favoriteCharacter || favoriteCharacter || 'ronnie');
  }, [open, cloudProfile, playerName, favoriteCharacter]);

  const handleRedeemSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || redeeming) return;
    const trimmed = redeemInput.trim().toUpperCase();
    if (!trimmed) {
      setRedeemResult({ ok: false, error: 'Mag-type o mag-paste muna ng redeem code.' });
      return;
    }
    sound.playClick();
    setRedeeming(true);
    setRedeemResult(null);
    try {
      const res = await redeemGiftCode(user.uid, trimmed);
      setRedeemResult(res);
      if (res.ok) {
        setRedeemInput('');
      }
    } finally {
      setRedeeming(false);
    }
  };

  const handlePasteCode = async () => {
    sound.playClick();
    try {
      const clip = await navigator.clipboard?.readText();
      if (clip) {
        setRedeemInput(clip.trim().toUpperCase().slice(0, 32));
        setRedeemResult(null);
      }
    } catch {
      setRedeemResult({
        ok: false,
        error: 'I-long press o Ctrl+V sa box para i-paste ang code.',
      });
    }
  };

  const trailNodes = useMemo(() => buildRankTrailNodes(), []);
  // Live synced Rank Stars across Menu, Profile, Hub & Leaderboard
  const rankWins = rankWinsProp ?? rankState.stars;
  const rank = computeRankProgress(rankWins);
  // Keep Grandmaster star readout strictly in sync with live Rank Stars
  const actualStars = rankWins;

  // Convert vertical mouse-wheel scrolling cleanly into horizontal trail scroll
  useEffect(() => {
    const el = trailRef.current;
    if (!el || !open || !showRankTrailModal) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && el.scrollWidth > el.clientWidth) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [open, showRankTrailModal]);

  // Smoothly auto-center the player's current rank milestone when the Rank Road modal opens
  useEffect(() => {
    if (!open || !showRankTrailModal) return;
    const id = requestAnimationFrame(() => {
      const container = trailRef.current;
      const node = activeNodeRef.current;
      if (!container || !node) return;
      const targetLeft = node.offsetLeft - (container.clientWidth - node.offsetWidth) / 2;
      container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    });
    return () => cancelAnimationFrame(id);
  }, [open, showRankTrailModal, rank.label]);

  const handleTrailPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const el = trailRef.current;
    if (!el) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
    };
    setIsDraggingTrail(true);
    el.setPointerCapture(e.pointerId);
  };

  const handleTrailPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const el = trailRef.current;
    if (!el) return;
    const dx = e.clientX - dragStateRef.current.startX;
    el.scrollLeft = dragStateRef.current.startScrollLeft - dx;
  };

  const handleTrailPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    setIsDraggingTrail(false);
    const el = trailRef.current;
    if (el && el.hasPointerCapture(e.pointerId)) {
      el.releasePointerCapture(e.pointerId);
    }
  };

  if (!open) return null;

  const claimedSet = new Set(careerStats.claimedBadgeIds);
  const claimableTiers = getClaimableTiers(careerStats);
  const claimableCoins = claimableTiers.reduce((sum, t) => sum + t.coinReward, 0);

  const visibleTracks = ACHIEVEMENT_TRACKS.filter((t) =>
    isSecretTrackVisible(t, careerStats),
  );
  const visibleTotalTiers = visibleTracks.reduce((sum, t) => sum + t.tiers.length, 0);

  const totalUnlockedTiers = visibleTracks.reduce((sum, track) => {
    const val = getTrackStatValue(careerStats, track);
    return sum + track.tiers.filter((t) => val >= t.threshold).length;
  }, 0);

  const filteredTracks =
    category === 'all'
      ? visibleTracks
      : visibleTracks.filter((t) => (t.category ?? 'hug') === category);

  // Claimable badge tracks float to the front; once claimed they settle back
  // into their original config order (stable sort keeps relative order).
  const trackHasClaimable = (track: (typeof ACHIEVEMENT_TRACKS)[number]) => {
    const statVal = getTrackStatValue(careerStats, track);
    return track.tiers.some((t) => statVal >= t.threshold && !claimedSet.has(t.id));
  };
  const trackIsMaxed = (track: (typeof ACHIEVEMENT_TRACKS)[number]) => {
    const statVal = getTrackStatValue(careerStats, track);
    return (
      track.tiers.every((t) => statVal >= t.threshold) &&
      track.tiers.every((t) => claimedSet.has(t.id))
    );
  };
  const statusCounts = {
    all: filteredTracks.length,
    claimable: filteredTracks.filter((t) => trackHasClaimable(t)).length,
    in_progress: filteredTracks.filter((t) => !trackHasClaimable(t) && !trackIsMaxed(t)).length,
    maxed: filteredTracks.filter((t) => trackIsMaxed(t)).length,
  };
  const statusFilteredTracks = filteredTracks.filter((track) => {
    if (badgeStatusFilter === 'claimable') return trackHasClaimable(track);
    if (badgeStatusFilter === 'maxed') return trackIsMaxed(track);
    if (badgeStatusFilter === 'in_progress') return !trackHasClaimable(track) && !trackIsMaxed(track);
    return true;
  });
  const displayTracks = [...statusFilteredTracks].sort(
    (a, b) => Number(trackHasClaimable(b)) - Number(trackHasClaimable(a)),
  );

  const pinnedSet = new Set(pinnedBadgeIds);
  const pinnedShowcaseTracks = pinnedBadgeIds
    .map((id) => visibleTracks.find((t) => t.id === id))
    .filter((t): t is AchievementTrack => Boolean(t))
    .slice(0, 3);

  const playableCast = buildPlayableCastList(customCharacters, housemateRoster);
  const displayName = cloudProfile?.displayName || playerName || 'Housemate';
  // Live local coins already hydrate from cloud on sign-in and update immediately on spend/earn
  const displayCoins = coins;
  const activeCharName =
    playableCast.find((c) => c.id === editFavChar)?.name ?? editFavChar;

  const totalHugsVal = Math.max(careerStats.totalHugs, cloudProfile?.totalHugs ?? 0);
  const gehleeHugsVal = Math.max(careerStats.gehleeHugs, cloudProfile?.gehleeHugs ?? 0);
  const tagsMadeVal = Math.max(careerStats.tagTagsMade, cloudProfile?.tagsMade ?? 0);
  const mpWinsVal = careerStats.mpWins;
  const localTotalWins =
    careerStats.gamesWon +
    careerStats.mpWins +
    careerStats.tagWins +
    careerStats.pasaPichaWins +
    careerStats.donutWins +
    careerStats.jeoDefenderWins +
    (careerStats.armWrestlingWins ?? 0) +
    (careerStats.sagaWins ?? 0);
  const localTotalMatches =
    careerStats.gamesPlayed +
    careerStats.mpMatchesPlayed +
    careerStats.tagGamesPlayed +
    careerStats.pasaPichaPlayed +
    careerStats.donutPlayed +
    careerStats.jeoDefenderPlayed +
    (careerStats.armWrestlingPlayed ?? 0) +
    (careerStats.sagaPlayed ?? 0);
  const totalWinsVal = Math.max(localTotalWins, cloudProfile?.wins ?? 0);
  const totalMatchesVal = Math.max(localTotalMatches, cloudProfile?.matchesPlayed ?? 0, totalWinsVal);
  const overallWinRatePct =
    totalMatchesVal > 0 ? Math.min(100, Math.round((totalWinsVal / totalMatchesVal) * 100)) : 0;
  const mpMatchesVal = careerStats.mpMatchesPlayed;
  const bonksVal = Math.max(careerStats.jeoDefenderBonks, cloudProfile?.bonksLanded ?? 0);

  const isDemotionRisk =
    !rank.isGrandmaster &&
    rank.starsInLevel === 0 &&
    rank.totalStars > 0 &&
    (rankState.rankShields ?? 0) === 0;
  const nextMajorTier = !rank.isGrandmaster
    ? RANK_TIERS[Math.min(RANK_TIERS.length - 1, rank.tierIndex + 1)]
    : null;
  const nextTierPromoCoins =
    nextMajorTier && !rankState.claimedTierRewards?.includes(nextMajorTier.id)
      ? (TIER_PROMOTION_REWARDS[nextMajorTier.id] ?? 0)
      : 0;

  return (
    <div
      className="fixed inset-0 z-[45] flex items-center justify-center lg:p-4 bg-[#221710]/72 backdrop-blur-[2px] animate-backdrop-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full h-dvh lg:h-[min(88dvh,720px)] lg:max-w-5xl rounded-none lg:rounded-3xl bg-[#FFF9EE] border-0 lg:border-[3px] border-[#2B1B12] lg:shadow-[0_10px_0_#2B1B12,0_24px_48px_rgba(0,0,0,0.48)] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:p-5 flex flex-col overflow-hidden animate-pop-in"
      >
        {/* Clean Top Bar (No Profile Avatar / Player Name here) */}
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#E2CDA7] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <h2
              id="profile-modal-title"
              className="font-display text-xl sm:text-2xl font-bold text-[#2B1B12] leading-tight truncate"
            >
              {TAB_TITLES[activeTab]}
            </h2>
            <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-[#F3E5CA] border border-[#DEC498] text-[10.5px] font-extrabold text-[#6E513E] tabular-nums">
              {totalUnlockedTiers}/{visibleTotalTiers} Badges
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <CoinBadge coins={displayCoins} compact />
            {claimableTiers.length > 0 && (
              <button
                type="button"
                onClick={() => onClaimRewards(claimableTiers)}
                className="ui-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 lg:px-3.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] text-xs font-extrabold cursor-pointer whitespace-nowrap tabular-nums"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Claim (+{claimableCoins}c)</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close profile"
              className="ui-icon-btn w-8 h-8 lg:w-9 lg:h-9 shrink-0 rounded-xl bg-[#F3E5CA] hover:bg-[#E7D0A5] border-2 border-[#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer"
            >
              <X className="w-4 h-4 lg:w-5 lg:h-5" />
            </button>
          </div>
        </div>

        {/* Left Icon-Only Side Nav + Right Content */}
        <div className="flex-1 min-h-0 flex gap-2.5 sm:gap-4 pt-3 overflow-hidden">
          {/* Icon-Only Left Sidebar Nav */}
          <nav
            aria-label="Profile sections"
            className="w-12 sm:w-14 shrink-0 flex flex-col items-center gap-2 py-2 px-1 rounded-2xl bg-[#F3E5CA] border-2 border-[#DEC498]"
          >
            {(
              [
                { id: 'profile', label: 'Profile & Stats', icon: UserIcon },
                { id: 'tasks', label: 'Badges & Tasks', icon: Award, badge: claimableTiers.length },
                { id: 'settings', label: 'Settings', icon: Settings },
              ] as Array<{
                id: ProfileTabId;
                label: string;
                icon: typeof UserIcon;
                badge?: number;
              }>
            ).map(({ id, label, icon: Icon, badge }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  title={label}
                  aria-label={label}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    if (activeTab !== id) {
                      sound.playClick();
                      setActiveTab(id);
                    }
                  }}
                  className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl border-2 flex items-center justify-center transition-all cursor-pointer ${active
                    ? 'bg-[#2B1B12] text-[#FFF9EE] border-[#2B1B12] shadow-[0_3px_0_#D92654]'
                    : 'bg-[#FFFDF8] hover:bg-[#EFE0C3] text-[#5A3F2D] border-[#DEC498]'
                    }`}
                >
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
                  {badge && badge > 0 ? (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#059669] text-white border-[1.5px] border-[#2B1B12] text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                      {badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Right Main Content */}
          <div className="flex-1 min-w-0 min-h-0 overflow-y-auto pr-0.5 pb-1">
            {activeTab === 'profile' && (
              <div className="space-y-3 animate-tab-switch">
                {/* Top Grid: Profile Div (Left Avatar, Right Name + Pen Edit) + Compact Clickable Rank Card */}
                <div className="grid grid-cols-1 md:grid-cols-[1.25fr_1fr] gap-3 items-stretch">
                  {/* Profile Identity Div */}
                  <div className="rounded-3xl bg-[#FFFDF8] border-[2.5px] border-[#DEC498] shadow-[0_4px_0_rgba(43,27,18,0.12)] p-3.5 sm:p-4 flex flex-col justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <CastAvatar
                        characterId={editFavChar}
                        equippedSkins={equippedSkins}
                        customCharacters={customCharacters}
                        className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 drop-shadow-[0_3px_0_rgba(43,27,18,0.22)]"
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9.5px] font-extrabold ${user
                              ? 'bg-[#DCFCE7] border-[#059669] text-[#065F46]'
                              : 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]'
                              }`}
                          >
                            <Globe className="w-2.5 h-2.5" />
                            <span>{user ? 'Cloud Synced' : 'Local Save'}</span>
                          </span>
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#9A4B16]">
                            {activeCharName}
                          </span>
                        </div>

                        <h3 className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#2B1B12] leading-tight truncate">
                          {displayName}
                        </h3>

                        {cloudProfile?.playerCode && (
                          <button
                            type="button"
                            title="Copy Player Code"
                            onClick={() => {
                              void navigator.clipboard
                                ?.writeText(cloudProfile.playerCode ?? '')
                                .then(() => sound.playClick())
                                .catch(() => { });
                            }}
                            className="mt-1.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-[#2B1B12] text-[#FDE68A] border border-[#FDE68A]/50 text-[11px] font-extrabold tracking-wider cursor-pointer hover:bg-[#3d2a1c]"
                          >
                            <span>{cloudProfile.playerCode}</span>
                            <Copy className="w-3 h-3" aria-hidden="true" />
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setEditingProfile((prev) => !prev);
                        }}
                        aria-label={editingProfile ? 'Close edit profile' : 'Edit profile'}
                        title={editingProfile ? 'Close Edit Profile' : 'Edit Profile'}
                        className={`w-9 h-9 shrink-0 rounded-xl border-2 flex items-center justify-center cursor-pointer transition-colors ${editingProfile
                          ? 'bg-[#2B1B12] text-[#FFF9EE] border-[#2B1B12]'
                          : 'bg-[#F3E5CA] hover:bg-[#E7D0A5] text-[#2B1B12] border-[#2B1B12] shadow-[0_2px_0_#2B1B12]'
                          }`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Pinned Showcase Badges Row (up to 3) */}
                    {!editingProfile && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-1.5 border-t border-[#EFE0C3]">
                        {pinnedShowcaseTracks.length > 0 ? (
                          pinnedShowcaseTracks.map((track) => {
                            const val = getTrackStatValue(careerStats, track);
                            const unlocked = track.tiers.filter((t) => val >= t.threshold);
                            const highestTier = unlocked[unlocked.length - 1] ?? track.tiers[0];
                            return (
                              <button
                                key={track.id}
                                type="button"
                                onClick={() => {
                                  sound.playClick();
                                  setRoadmapTrack(track);
                                }}
                                title={`${track.trackTitle} · Lv.${unlocked.length}/${track.tiers.length}`}
                                className="inline-flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-xl bg-[#FBF2E1] hover:bg-[#F3E5CA] border border-[#DEC498] text-[10.5px] font-extrabold text-[#2B1B12] cursor-pointer max-w-[160px]"
                              >
                                <BadgeCrest
                                  trackId={track.id}
                                  level={highestTier.level}
                                  unlocked={unlocked.length > 0}
                                  accent={highestTier.accent}
                                  className="w-5 h-5 shrink-0"
                                />
                                <span className="truncate">{track.trackTitle}</span>
                              </button>
                            );
                          })
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              setActiveTab('tasks');
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FBF2E1] hover:bg-[#F3E5CA] border border-dashed border-[#CCA974] text-[10px] font-extrabold text-[#7A5B44] cursor-pointer"
                          >
                            <Pin className="w-3 h-3 text-[#D97706]" aria-hidden="true" />
                            <span>Pin up to 3 Showcase Badges in Badges tab</span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Google Account Quick Action (when not editing inline) */}
                    {!editingProfile && (
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EFE0C3]">
                        <span className="text-[11px] font-bold text-[#6E513E] truncate">
                          {user
                            ? 'Progress synced to Google Cloud'
                            : 'Sign in with Google to backup stars & coins'}
                        </span>
                        {user ? (
                          onSignOut && (
                            <button
                              type="button"
                              onClick={onSignOut}
                              className="px-2.5 py-1 rounded-lg bg-[#FFF9EE] hover:bg-[#FEE2E2] text-[#991B1B] border border-[#2B1B12] text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                            >
                              <LogOut className="w-3 h-3" />
                              <span>Sign Out</span>
                            </button>
                          )
                        ) : (
                          onGoogleSignIn && (
                            <button
                              type="button"
                              disabled={authLoading}
                              onClick={onGoogleSignIn}
                              className="px-2.5 py-1 rounded-lg bg-[#D92654] hover:bg-[#C41E49] disabled:opacity-60 text-white border border-[#2B1B12] text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                            >
                              <Globe className="w-3 h-3" />
                              <span>{authLoading ? 'Signing In...' : 'Sync Cloud'}</span>
                            </button>
                          )
                        )}
                      </div>
                    )}

                    {/* Expandable Inline Edit Profile Drawer */}
                    {editingProfile && (
                      <div className="pt-2.5 border-t border-[#E2CDA7] space-y-3 animate-tab-switch">
                        {authError && (
                          <div className="px-3 py-1.5 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] text-[11px] font-extrabold text-[#991B1B]">
                            {authError}
                          </div>
                        )}

                        <div>
                          <label
                            htmlFor="unified-profile-name"
                            className="block text-[10.5px] font-extrabold uppercase tracking-wider text-[#6E513E] mb-1"
                          >
                            Display Name
                          </label>
                          <input
                            id="unified-profile-name"
                            type="text"
                            maxLength={24}
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            placeholder="Housemate Name"
                            className="w-full px-3 py-2 rounded-xl bg-white border-2 border-[#2B1B12] text-sm font-bold text-[#2B1B12] focus:outline-none focus:ring-2 focus:ring-[#D92654]"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-[10.5px] font-extrabold uppercase tracking-wider text-[#6E513E] mb-1.5">
                            <span>Default Housemate</span>
                            <span className="text-[#D92654]">{activeCharName}</span>
                          </div>
                          <div className="grid grid-cols-6 sm:grid-cols-9 gap-1.5 place-items-center py-0.5">
                            {playableCast.map((c) => {
                              const selected = editFavChar === c.id;
                              return (
                                <button
                                  key={c.id}
                                  type="button"
                                  onClick={() => {
                                    sound.playClick();
                                    setEditFavChar(c.id);
                                  }}
                                  title={c.name}
                                  className={`w-9 h-9 aspect-square shrink-0 rounded-full flex items-center justify-center transition-transform cursor-pointer bg-transparent p-0 focus:outline-none ${selected
                                    ? 'scale-110'
                                    : 'hover:scale-105 opacity-90 hover:opacity-100'
                                    }`}
                                  style={
                                    selected
                                      ? {
                                        boxShadow:
                                          '0 0 0 2.5px #FFFDF8, 0 0 0 5px #D92654, 0 3px 8px rgba(43,27,18,0.28)',
                                      }
                                      : undefined
                                  }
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

                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          {onSaveProfile && (
                            <button
                              type="button"
                              disabled={savingProfile}
                              onClick={async () => {
                                setSavingProfile(true);
                                setSavedNotice(false);
                                sound.playClick();
                                try {
                                  await onSaveProfile({
                                    displayName: editName.trim() || 'Housemate',
                                    favoriteCharacter: editFavChar,
                                  });
                                  setSavedNotice(true);
                                  setTimeout(() => {
                                    setSavedNotice(false);
                                    setEditingProfile(false);
                                  }, 800);
                                } finally {
                                  setSavingProfile(false);
                                }
                              }}
                              className="flex-1 min-w-[120px] py-2 px-3 rounded-xl bg-[#059669] hover:bg-[#047857] disabled:opacity-60 text-white font-display text-sm font-bold border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] inline-flex items-center justify-center gap-1.5 cursor-pointer ui-btn"
                            >
                              {savedNotice ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                              <span>
                                {savingProfile ? 'Saving...' : savedNotice ? 'Saved!' : 'Save Profile'}
                              </span>
                            </button>
                          )}

                          {user ? (
                            onSignOut && (
                              <button
                                type="button"
                                onClick={onSignOut}
                                className="py-2 px-3 rounded-xl bg-[#FFF9EE] hover:bg-[#FEE2E2] text-[#991B1B] border-2 border-[#2B1B12] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <LogOut className="w-3.5 h-3.5" />
                                <span>Sign Out</span>
                              </button>
                            )
                          ) : (
                            onGoogleSignIn && (
                              <button
                                type="button"
                                disabled={authLoading}
                                onClick={onGoogleSignIn}
                                className="py-2 px-3 rounded-xl bg-[#D92654] hover:bg-[#C41E49] disabled:opacity-60 text-white font-display text-sm font-bold border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] inline-flex items-center justify-center gap-1.5 cursor-pointer ui-btn"
                              >
                                <Globe className="w-4 h-4" />
                                <span>{authLoading ? 'Signing In...' : 'Sign In Google'}</span>
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Compact Clickable Rank Card (Tap to open Rank Progression Trail) */}
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setShowRankTrailModal(true);
                    }}
                    className="group text-left rounded-3xl border-[2.5px] p-3.5 sm:p-4 shadow-[0_4px_0_rgba(43,27,18,0.16)] flex flex-col justify-between gap-2.5 cursor-pointer transition-transform hover:-translate-y-0.5 active:translate-y-0"
                    style={{ backgroundColor: rank.tier.bg, borderColor: rank.tier.border }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <RankTierIcon
                          tierId={rank.tier.id}
                          className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 drop-shadow-[0_3px_0_rgba(43,27,18,0.25)]"
                        />
                        <div className="min-w-0">
                          <div
                            className="text-[10px] font-extrabold uppercase tracking-wider opacity-75"
                            style={{ color: rank.tier.text }}
                          >
                            House Rank
                          </div>
                          <div
                            className="font-display text-xl sm:text-2xl font-bold leading-tight truncate"
                            style={{ color: rank.tier.text }}
                          >
                            {rank.label}
                          </div>
                          <div
                            className="text-[11px] font-extrabold tabular-nums"
                            style={{ color: rank.tier.text }}
                          >
                            {rank.isGrandmaster
                              ? `${actualStars} ★ Total`
                              : `${rank.totalStars} ★ · ${rank.starsToNextRank} ★ to ${rank.nextLabel}`}
                          </div>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-0.5 px-2 py-1 rounded-xl bg-white/75 border border-[#2B1B12]/20 text-[10px] font-extrabold text-[#2B1B12] shrink-0 group-hover:bg-white transition-colors">
                        <span>Trail</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>

                    {rank.isGrandmaster ? (
                      <div className="h-2.5 w-full rounded-full bg-black/15 overflow-hidden border border-[#2B1B12]/25">
                        <div className="h-full w-full" style={{ backgroundColor: rank.tier.accent }} />
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1">
                            {Array.from({ length: rank.starsRequired }).map((_, idx) => (
                              <Star
                                key={idx}
                                className={`w-4 h-4 ${idx < rank.starsInLevel ? 'fill-current' : 'opacity-25'}`}
                                style={{ color: rank.tier.accent }}
                              />
                            ))}
                          </div>
                          {nextTierPromoCoins > 0 && nextMajorTier && (
                            <span
                              className="text-[10px] font-extrabold tabular-nums opacity-85"
                              style={{ color: rank.tier.text }}
                            >
                              {nextMajorTier.label}: +{nextTierPromoCoins}c
                            </span>
                          )}
                        </div>
                        <div className="h-2 w-full rounded-full bg-black/15 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${rank.progressPct}%`, backgroundColor: rank.tier.accent }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Rank Shields, Win Streak & Demotion Warning Strip */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span
                        title="Rank Protection Shield absorbs a -1 ★ loss automatically. Earned on tier promotion!"
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-extrabold tabular-nums ${
                          (rankState.rankShields ?? 0) > 0
                            ? 'bg-[#DBEAFE]/90 border-[#2563EB]/60 text-[#1E3A8A]'
                            : 'bg-white/60 border-[#2B1B12]/20 text-[#6E513E]'
                        }`}
                      >
                        <Shield className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>
                          Shield {rankState.rankShields ?? 0}/{MAX_RANK_SHIELDS}
                        </span>
                      </span>

                      {(rankState.winStreak ?? 0) > 0 && (
                        <span
                          title="Win 3 matches in a row for a +1 ★ Streak Bonus!"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FEF3C7] border border-[#D97706] text-[#92400E] text-[10px] font-extrabold tabular-nums"
                        >
                          <Flame className="w-3 h-3 text-[#EA580C] shrink-0" aria-hidden="true" />
                          <span>
                            {rankState.winStreak} Streak
                            {rankState.bestWinStreak >= 2 ? ` · Best ${rankState.bestWinStreak}` : ''}
                          </span>
                        </span>
                      )}

                      {isDemotionRisk && (
                        <span
                          title="0 stars in current rank & no Shield — next loss drops 1 division"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FEE2E2] border border-[#DC2626] text-[#991B1B] text-[10px] font-extrabold"
                        >
                          <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>Demotion Risk</span>
                        </span>
                      )}
                    </div>
                  </button>
                </div>

                {/* Redeem Code Card — rewards go directly to House Mail */}
                <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#DEC498] shadow-[0_3px_0_rgba(43,27,18,0.1)] p-3 sm:p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-xl bg-[#FFE4EC] border border-[#F472B6] text-[#BE185D] flex items-center justify-center shrink-0">
                        <Gift className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display text-sm font-bold text-[#2B1B12] leading-tight">
                          Redeem Code
                        </h3>
                        <p className="text-[10.5px] font-bold text-[#7A5B44] leading-tight">
                          Paste a gift code — rewards go straight to your House Mail
                        </p>
                      </div>
                    </div>
                  </div>

                  {user ? (
                    <form
                      onSubmit={(e) => void handleRedeemSubmit(e)}
                      className="flex flex-wrap sm:flex-nowrap items-center gap-2"
                    >
                      <div className="relative flex-1 min-w-[170px]">
                        <input
                          type="text"
                          value={redeemInput}
                          onChange={(e) => {
                            setRedeemInput(e.target.value.toUpperCase());
                            if (redeemResult) setRedeemResult(null);
                          }}
                          maxLength={32}
                          autoComplete="off"
                          spellCheck={false}
                          placeholder="PASTE OR TYPE CODE"
                          aria-label="Redeem code"
                          className="w-full pl-3 pr-10 py-2 rounded-xl bg-white border-2 border-[#2B1B12] text-xs sm:text-sm font-extrabold tracking-wider uppercase text-[#2B1B12] placeholder:text-[#A89078] placeholder:font-bold placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-[#D92654]"
                        />
                        <button
                          type="button"
                          onClick={() => void handlePasteCode()}
                          title="Paste code from clipboard"
                          aria-label="Paste code from clipboard"
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-[#F3E5CA] hover:bg-[#E7D0A5] border border-[#DEC498] text-[#5A3F2D] flex items-center justify-center cursor-pointer"
                        >
                          <ClipboardPaste className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <button
                        type="submit"
                        disabled={redeeming || !redeemInput.trim()}
                        className="ui-btn px-4 py-2 rounded-xl bg-[#D92654] hover:bg-[#C41E49] disabled:opacity-50 text-white font-display text-xs sm:text-sm font-bold border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <Gift className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{redeeming ? 'Checking...' : 'Redeem'}</span>
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-center justify-between gap-2 flex-wrap rounded-xl bg-[#FBF2E1] border border-[#E2CDA7] px-3 py-2">
                      <span className="text-[11px] font-bold text-[#6E513E]">
                        Sign in with Google first to redeem codes and claim rewards in Mail.
                      </span>
                      {onGoogleSignIn && (
                        <button
                          type="button"
                          disabled={authLoading}
                          onClick={onGoogleSignIn}
                          className="px-3 py-1 rounded-lg bg-[#D92654] hover:bg-[#C41E49] disabled:opacity-60 text-white border border-[#2B1B12] text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Globe className="w-3 h-3" aria-hidden="true" />
                          <span>{authLoading ? 'Signing In...' : 'Sign In Google'}</span>
                        </button>
                      )}
                    </div>
                  )}

                  {redeemResult && (
                    <div
                      role="status"
                      className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 flex-wrap text-xs font-extrabold ${
                        redeemResult.ok
                          ? 'bg-[#ECFDF5] border-[#059669] text-[#065F46]'
                          : 'bg-[#FEE2E2] border-[#FCA5A5] text-[#991B1B]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        {redeemResult.ok ? (
                          <span>
                            Code <span className="underline">{redeemResult.code}</span> redeemed!{' '}
                            {redeemResult.rewardSkinName
                              ? `${redeemResult.rewardSkinName} `
                              : ''}
                            {redeemResult.rewardCoins && redeemResult.rewardCoins > 0
                              ? `+${redeemResult.rewardCoins.toLocaleString()} coins `
                              : ''}
                            sent to your House Mail.
                          </span>
                        ) : (
                          <span>{redeemResult.error}</span>
                        )}
                      </div>
                      {redeemResult.ok && onOpenMail && (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            onOpenMail();
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#059669] hover:bg-[#047857] text-white border border-[#2B1B12] text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Mail className="w-3 h-3" aria-hidden="true" />
                          <span>Open Mail</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Organized Stats: 4 Key Highlights */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    {
                      label: 'Total Hugs',
                      val: totalHugsVal.toLocaleString(),
                      icon: Heart,
                      bg: '#FFE4EC',
                      border: '#F472B6',
                      accent: '#BE185D',
                    },
                    {
                      label: 'Tags Made',
                      val: tagsMadeVal.toLocaleString(),
                      icon: Sparkles,
                      bg: '#EFF6FF',
                      border: '#60A5FA',
                      accent: '#1D4ED8',
                    },
                    {
                      label: 'Pizza Deliveries',
                      val: careerStats.pasaPichaDeliveries.toLocaleString(),
                      icon: Pizza,
                      bg: '#FFF7ED',
                      border: '#FB923C',
                      accent: '#C2410C',
                    },
                    {
                      label: 'Total Wins',
                      val: totalWinsVal.toLocaleString(),
                      icon: Trophy,
                      bg: '#ECFDF5',
                      border: '#34D399',
                      accent: '#047857',
                    },
                  ].map(({ label, val, icon: StatIcon, bg, border, accent }) => (
                    <div
                      key={label}
                      className="rounded-2xl border-2 px-3 py-2.5 flex items-center gap-2.5"
                      style={{ backgroundColor: bg, borderColor: border }}
                    >
                      <div
                        className="w-8 h-8 rounded-xl bg-white/85 border flex items-center justify-center shrink-0"
                        style={{ borderColor: border, color: accent }}
                      >
                        <StatIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-display text-lg font-bold text-[#2B1B12] leading-none tabular-nums">
                          {val}
                        </div>
                        <div className="mt-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#5A3F2D] truncate">
                          {label}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Overall Win Rate & Streak Strip */}
                <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#DEC498] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="px-2.5 py-1 rounded-xl bg-[#ECFDF5] border border-[#34D399] text-center shrink-0">
                      <div className="font-display text-lg font-bold text-[#047857] leading-none tabular-nums">
                        {overallWinRatePct}%
                      </div>
                      <div className="text-[9px] font-extrabold uppercase tracking-wider text-[#065F46]">
                        Win Rate
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold text-[#2B1B12] tabular-nums">
                        <span>
                          {totalWinsVal.toLocaleString()} Wins / {totalMatchesVal.toLocaleString()} Matches
                        </span>
                        <span className="text-[#EA580C] inline-flex items-center gap-0.5 shrink-0">
                          <Flame className="w-3 h-3" aria-hidden="true" />
                          Best Streak: {rankState.bestWinStreak ?? 0}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full rounded-full bg-[#EFE0C3] overflow-hidden border border-[#DEC498]">
                        <div
                          className="h-full rounded-full bg-[#059669] transition-all duration-300"
                          style={{ width: `${overallWinRatePct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Mode Breakdown & Hug Clear Times */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {/* Hug a Housemate Best Clear Times (Ronnie & Jeo Modes) */}
                  <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#DEC498] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-sm font-bold text-[#2B1B12] flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-[#D92654]" />
                        <span>Hug Mode Records</span>
                      </h3>
                      <span className="text-[10.5px] font-extrabold text-[#9A4B16]">
                        Gehlee Hugs: {gehleeHugsVal.toLocaleString()}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6E513E]">
                        Ronnie Mode · Best Clear Times
                      </div>
                      {DIFFICULTY_ORDER.map((id) => {
                        const cfg = DIFFICULTIES[id];
                        const rec = bestRecords[id];
                        return (
                          <div
                            key={id}
                            className="rounded-xl bg-[#FBF2E1] border border-[#E2CDA7] px-3 py-1.5 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-display font-bold text-[#2B1B12]">
                                {cfg.label}
                              </span>
                              <span className="text-[10px] font-bold text-[#8C7056] tabular-nums">
                                ({formatDuration(cfg.durationSec)})
                              </span>
                            </div>
                            <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                              <span className="text-[10.5px] font-extrabold text-[#6E513E]">
                                {rec.bestHugs}/{HOUSEMATE_PROFILES.length}
                              </span>
                              <span className="font-display font-bold text-[#059669]">
                                {rec.bestElapsedSec !== null
                                  ? formatClearTime(rec.bestElapsedSec)
                                  : '--'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-1 border-t border-[#E8D5B2] space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-[#6E513E]">
                        <span>Jeo Defender Mode · Survivals</span>
                        <span className="text-[#7C3AED] tabular-nums">
                          {careerStats.jeoDefenderWins.toLocaleString()} Total Wins
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {DIFFICULTY_ORDER.map((id) => {
                          const label = JEO_DIFFICULTY_LABELS[id];
                          const dur = JEO_DIFFICULTY_DURATIONS[id];
                          const wins =
                            id === 'chill'
                              ? (careerStats.jeoEasyWins ?? 0)
                              : id === 'classic'
                                ? (careerStats.jeoMediumWins ?? 0)
                                : (careerStats.jeoHardWins ?? 0);
                          return (
                            <div
                              key={`jeo-${id}`}
                              className="rounded-xl bg-[#F3E8FF]/70 border border-[#D8B4FE] px-2 py-1.5 text-center"
                            >
                              <div className="font-display text-xs font-bold text-[#2B1B12]">
                                {label}
                              </div>
                              <div className="text-[9.5px] font-bold text-[#6E513E] tabular-nums">
                                {formatDuration(dur)}
                              </div>
                              <div className="mt-0.5 font-display text-xs font-bold text-[#6D28D9] tabular-nums">
                                {wins.toLocaleString()} {wins === 1 ? 'win' : 'wins'}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* All-Mode Activity Counters */}
                  <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#DEC498] p-3.5 space-y-2">
                    <h3 className="font-display text-sm font-bold text-[#2B1B12] flex items-center gap-1.5">
                      <Trophy className="w-4 h-4 text-[#D97706]" />
                      <span>Activity Records</span>
                    </h3>

                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 sm:gap-2">
                      {[
                        { label: 'Tag Wins', val: careerStats.tagWins.toLocaleString() },
                        { label: 'Tag Rescues', val: (careerStats.tagRescues ?? 0).toLocaleString() },
                        { label: 'No-Save Wins', val: (careerStats.tagNoSaveWins ?? 0).toLocaleString() },
                        { label: 'Arm Wins', val: (careerStats.armWrestlingWins ?? 0).toLocaleString() },
                        { label: 'Boss Wins', val: (careerStats.armWrestlingBossWins ?? 0).toLocaleString() },
                        { label: 'Arm Streak', val: `${careerStats.armWrestlingBestCombo ?? 0}×` },
                        { label: 'Saga Wins', val: (careerStats.sagaWins ?? 0).toLocaleString() },
                        { label: 'Saga Best', val: formatCompactNum(careerStats.sagaBestScore ?? 0) },
                        { label: 'Saga Stars', val: (careerStats.sagaStarsEarned ?? 0).toLocaleString() },
                        { label: 'Pizza Wins', val: careerStats.pasaPichaWins.toLocaleString() },
                        { label: 'Donut Wins', val: careerStats.donutWins.toLocaleString() },
                        { label: 'Donut Kings', val: careerStats.donutKings.toLocaleString() },
                        { label: 'Roleta Spins', val: (careerStats.roletaSpins ?? 0).toLocaleString() },
                        { label: 'Grand Prizes', val: (careerStats.roletaGrandPrizes ?? 0).toLocaleString() },
                        { label: 'Ship Votes', val: (careerStats.shipVotesCast ?? 0).toLocaleString() },
                        { label: 'Def. Wins', val: careerStats.jeoDefenderWins.toLocaleString() },
                        { label: 'Girls Saved', val: careerStats.jeoDefenderSaved.toLocaleString() },
                        { label: 'MP Wins', val: mpWinsVal.toLocaleString() },
                        { label: 'MP Matches', val: mpMatchesVal.toLocaleString() },
                        { label: 'Jeo Bonks', val: bonksVal.toLocaleString() },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="rounded-xl bg-[#F6E8CC]/80 border border-[#DEC498] px-2 py-1.5 text-center"
                        >
                          <div className="font-display text-sm sm:text-base font-bold text-[#2B1B12] tabular-nums leading-tight">
                            {item.val}
                          </div>
                          <div className="mt-0.5 text-[9px] font-extrabold uppercase tracking-wide text-[#6E513E] truncate">
                            {item.label}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Recent Match History (Last 10 Matches) */}
                <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#DEC498] p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-[#2B1B12] flex items-center gap-1.5">
                      <History className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                      <span>Recent Matches</span>
                    </h3>
                    <span className="text-[10px] font-extrabold text-[#7A5B44] tabular-nums">
                      Last {matchHistory.length} / 10
                    </span>
                  </div>

                  {matchHistory.length === 0 ? (
                    <div className="rounded-xl bg-[#FBF2E1] border border-dashed border-[#DEC498] px-3 py-3 text-center text-xs font-bold text-[#7A5B44]">
                      No matches recorded yet — finish any round to track your wins, stars, and streak here!
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {matchHistory.slice(0, 10).map((entry) => {
                        const modeStyle = MATCH_MODE_LABELS[entry.mode];
                        return (
                          <div
                            key={entry.id}
                            className="rounded-xl bg-[#FBF2E1]/85 border border-[#E2CDA7] px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-black uppercase shrink-0 border ${
                                  entry.isDraw
                                    ? 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]'
                                    : entry.won
                                      ? 'bg-[#DCFCE7] text-[#065F46] border-[#10B981]'
                                      : 'bg-[#FEE2E2] text-[#991B1B] border-[#F87171]'
                                }`}
                              >
                                {entry.isDraw ? 'DRAW' : entry.won ? 'WIN' : 'LOSS'}
                              </span>
                              <span
                                className="px-1.5 py-0.5 rounded-md text-[10px] font-extrabold shrink-0"
                                style={{ backgroundColor: modeStyle.bg, color: modeStyle.text }}
                              >
                                {modeStyle.label}
                              </span>
                              {entry.detail && (
                                <span className="text-[10.5px] font-bold text-[#5A3F2D] truncate hidden sm:inline">
                                  {entry.detail}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                              {entry.shieldSaved ? (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#DBEAFE] border border-[#60A5FA] text-[#1E40AF] text-[10px] font-extrabold">
                                  <Shield className="w-2.5 h-2.5" aria-hidden="true" />
                                  Saved
                                </span>
                              ) : entry.starDelta !== 0 ? (
                                <span
                                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold ${
                                    entry.starDelta > 0
                                      ? 'bg-[#FEF3C7] text-[#B45309]'
                                      : 'bg-[#FEE2E2] text-[#B91C1C]'
                                  }`}
                                >
                                  {entry.starDelta > 0 ? `+${entry.starDelta}` : entry.starDelta} ★
                                </span>
                              ) : null}

                              {entry.streakBonus && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#FFEDD5] text-[#C2410C] text-[9.5px] font-extrabold">
                                  <Flame className="w-2.5 h-2.5" aria-hidden="true" />
                                  +1★
                                </span>
                              )}

                              {entry.coinsEarned > 0 && (
                                <span className="text-[10.5px] font-extrabold text-[#B45309]">
                                  +{entry.coinsEarned}c
                                </span>
                              )}

                              <span className="text-[9.5px] font-bold text-[#8C7056] w-11 text-right">
                                {formatMatchRelativeTime(entry.timestampMs)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'tasks' && (
              <div className="space-y-2.5 animate-tab-switch">
                {/* Sticky/Top Claim All Ready Banner */}
                {claimableTiers.length > 0 && (
                  <div className="rounded-2xl bg-[#ECFDF5] border-2 border-[#059669] px-3 py-2 flex items-center justify-between gap-2 flex-wrap shadow-[0_2px_0_rgba(5,150,105,0.2)]">
                    <div className="flex items-center gap-2 min-w-0">
                      <Sparkles className="w-4 h-4 text-[#059669] shrink-0" aria-hidden="true" />
                      <span className="text-xs font-extrabold text-[#065F46]">
                        {claimableTiers.length} badge {claimableTiers.length === 1 ? 'reward' : 'rewards'} ready to claim!
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onClaimRewards(claimableTiers)}
                      className="ui-btn inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#059669] hover:bg-[#047857] text-white border-2 border-[#2B1B12] text-xs font-extrabold cursor-pointer whitespace-nowrap tabular-nums"
                    >
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Claim All (+{claimableCoins}c)</span>
                    </button>
                  </div>
                )}

                {/* Category Filter Row */}
                <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                  {CATEGORY_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setCategory(opt.id);
                      }}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold whitespace-nowrap cursor-pointer ${category === opt.id
                        ? 'bg-[#D92654] text-white border-[#2B1B12]'
                        : 'bg-[#FFFDF8] text-[#5A3F2D] border-[#D4B887] hover:bg-[#F3E5CA]'
                        }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {/* Status Filter Chips + Showcase Pin Counter */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1 flex-wrap">
                    {(
                      [
                        { id: 'all', label: `All (${statusCounts.all})` },
                        { id: 'claimable', label: `Claimable (${statusCounts.claimable})` },
                        { id: 'in_progress', label: `In Progress (${statusCounts.in_progress})` },
                        { id: 'maxed', label: `Maxed (${statusCounts.maxed})` },
                      ] as Array<{ id: BadgeStatusFilter; label: string }>
                    ).map((chip) => (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setBadgeStatusFilter(chip.id);
                        }}
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold whitespace-nowrap cursor-pointer tabular-nums ${
                          badgeStatusFilter === chip.id
                            ? 'bg-[#2B1B12] text-[#FDE68A] border-[#2B1B12]'
                            : 'bg-[#FBF2E1] text-[#6E513E] border-[#DEC498] hover:bg-[#F3E5CA]'
                        }`}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                  {onTogglePinBadge && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-[#7A5B44] tabular-nums">
                      <Pin className="w-3 h-3 text-[#D97706]" aria-hidden="true" />
                      <span>Showcase: {pinnedBadgeIds.length}/3 pinned</span>
                    </span>
                  )}
                </div>

                {/* Badges Grid */}
                {displayTracks.length === 0 ? (
                  <div className="rounded-2xl bg-[#FBF2E1] border-2 border-dashed border-[#DEC498] px-4 py-8 text-center text-xs font-extrabold text-[#7A5B44]">
                    No badges match this filter right now. Try switching back to &ldquo;All&rdquo;!
                  </div>
                ) : (
                  <div
                    key={`tasks-${category}-${badgeStatusFilter}`}
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2"
                  >
                    {displayTracks.map((track) => {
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
                      const isPinned = pinnedSet.has(track.id);
                      const canPin = Boolean(onTogglePinBadge) && unlockedTiers.length > 0;

                      return (
                        <div
                          key={track.id}
                          className={`ui-card rounded-2xl border-2 px-3 py-2 flex flex-col justify-between gap-1.5 ${claimableTier
                            ? 'bg-[#FFFDF6] border-[#059669] shadow-[0_3px_0_#059669]'
                            : unlockedTiers.length > 0
                              ? 'bg-[#FFFDF8] border-[#2B1B12] shadow-[0_2px_0_#2B1B12]'
                              : 'bg-[#F5E8D0]/80 border-[#DEC498]'
                            }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setRoadmapTrack(track);
                              }}
                              title={`View ${track.trackTitle} tier roadmap`}
                              className="shrink-0 cursor-pointer hover:scale-105 transition-transform"
                            >
                              <BadgeCrest
                                trackId={track.id}
                                level={focusTier.level}
                                unlocked={unlockedTiers.length > 0}
                                accent={focusTier.accent}
                                className="w-10 h-10"
                              />
                            </button>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#9A4B16] truncate">
                                  {track.trackTitle} · Lv. {unlockedTiers.length}/{track.tiers.length}
                                </span>
                                <div className="flex items-center gap-1 shrink-0">
                                  {canPin && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        sound.playClick();
                                        onTogglePinBadge?.(track.id);
                                      }}
                                      title={
                                        isPinned
                                          ? 'Unpin from Profile Showcase'
                                          : 'Pin to Profile & Leaderboard Showcase (max 3)'
                                      }
                                      aria-label={
                                        isPinned
                                          ? `Unpin ${track.trackTitle}`
                                          : `Pin ${track.trackTitle} to showcase`
                                      }
                                      className={`w-5 h-5 rounded-md border flex items-center justify-center cursor-pointer transition-colors ${
                                        isPinned
                                          ? 'bg-[#FEF3C7] border-[#D97706] text-[#B45309]'
                                          : 'bg-[#FBF2E1] border-[#DEC498] text-[#8C7056] hover:text-[#2B1B12]'
                                      }`}
                                    >
                                      <Pin className="w-3 h-3" aria-hidden="true" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      sound.playClick();
                                      setRoadmapTrack(track);
                                    }}
                                    title="View all tiers & rewards"
                                    aria-label={`View ${track.trackTitle} roadmap`}
                                    className="w-5 h-5 rounded-md bg-[#FBF2E1] hover:bg-[#EFE0C3] border border-[#DEC498] text-[#6E513E] flex items-center justify-center cursor-pointer"
                                  >
                                    <ListChecks className="w-3 h-3" aria-hidden="true" />
                                  </button>
                                  {allClaimed ? (
                                    <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-[#059669] whitespace-nowrap">
                                      <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />
                                      Max
                                    </span>
                                  ) : claimableTier ? (
                                    <span className="text-[10px] font-extrabold text-[#059669] whitespace-nowrap">
                                      Claim!
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-extrabold text-[#7A5B44] inline-flex items-center gap-0.5 whitespace-nowrap">
                                      <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                                      Lv.{focusTier.level}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <h3 className="font-display text-sm font-bold text-[#2B1B12] leading-tight truncate">
                                {focusTier.title}
                              </h3>

                              <p className="text-[10.5px] font-bold text-[#6E513E] leading-tight truncate">
                                {focusTier.description}
                              </p>

                              {focusTier.skinRewardId && (() => {
                                const rwSkin = SHOP_SKINS.find((s) => s.id === focusTier.skinRewardId);
                                if (!rwSkin) return null;
                                return (
                                  <div className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#E0F2FE] border border-[#0284C7] text-[9.5px] font-black text-[#0369A1] max-w-full">
                                    <Crown className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                                    <span className="truncate">
                                      Skin Reward: {rwSkin.name}
                                    </span>
                                  </div>
                                );
                              })()}
                            </div>
                          </div>

                          {claimableTier ? (
                            <div className="flex items-center justify-between gap-2 pt-0.5">
                              <span className="text-[10.5px] font-extrabold text-[#047857] tabular-nums">
                                {formatCompactNum(progressVal)} / {formatCompactNum(progressCap)} ready
                              </span>
                              <button
                                type="button"
                                onClick={() => onClaimRewards([claimableTier])}
                                className="ui-btn inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#059669] hover:bg-[#047857] text-white border border-[#2B1B12] text-[10.5px] font-extrabold cursor-pointer whitespace-nowrap tabular-nums"
                              >
                                <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
                                <span>
                                  {claimableTier.skinRewardId ? 'Claim Skin!' : `+${claimableTier.coinReward}c`}
                                </span>
                              </button>
                            </div>
                          ) : (
                            <div className="space-y-0.5">
                              <div className="flex items-center justify-between text-[10px] font-extrabold text-[#5A3F2D] tabular-nums">
                                <span>
                                  {formatCompactNum(progressVal)} / {formatCompactNum(progressCap)}
                                </span>
                                <span>
                                  {allClaimed ? 'Completed' : `+${focusTier.coinReward}c`}
                                </span>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-[#E3D1B1] overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-300"
                                  style={{
                                    width: `${allClaimed ? 100 : pct}%`,
                                    backgroundColor: allClaimed
                                      ? '#059669'
                                      : unlockedTiers.length > 0
                                        ? focusTier.accent
                                        : '#9A7C58',
                                  }}
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="space-y-3 animate-tab-switch max-w-2xl">
                {/* Sound Effects */}
                {onToggleMute && (
                  <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#FFFDF8] border-2 border-[#DEC498] px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      {muted ? (
                        <VolumeX className="w-5 h-5 text-[#9A4B16]" aria-hidden="true" />
                      ) : (
                        <Volume2 className="w-5 h-5 text-[#059669]" aria-hidden="true" />
                      )}
                      <div>
                        <div className="text-xs sm:text-sm font-extrabold text-[#2B1B12]">
                          Sound Effects
                        </div>
                        <div className="text-[10.5px] font-bold text-[#6E513E]">
                          Toggle game sound effects &amp; alerts
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleMute}
                      className={`px-4 py-1.5 rounded-xl font-extrabold text-xs border-2 border-[#2B1B12] cursor-pointer ui-btn ${muted ? 'bg-[#EFE0C3] text-[#5A3F2D]' : 'bg-[#059669] text-white'
                        }`}
                    >
                      {muted ? 'Muted' : 'On'}
                    </button>
                  </div>
                )}

                {/* Touch Controls */}
                {onChangeTouchControlsMode && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#FFFDF8] border-2 border-[#DEC498] px-4 py-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Gamepad2 className="w-5 h-5 text-[#244EC2] shrink-0" aria-hidden="true" />
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-extrabold text-[#2B1B12]">
                          Joystick &amp; Touch Buttons
                        </div>
                        <div className="text-[10.5px] font-bold text-[#6E513E]">
                          On-screen touch controls mode
                        </div>
                      </div>
                    </div>
                    <div className="inline-grid grid-cols-3 rounded-xl bg-[#EFE0C3] p-0.5 border border-[#D4B887] shrink-0">
                      {(['auto', 'on', 'off'] as const).map((mode) => {
                        const active = touchControlsMode === mode;
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              onChangeTouchControlsMode(mode);
                            }}
                            className={`px-3 py-1 rounded-lg text-xs font-extrabold capitalize cursor-pointer transition-colors duration-200 ${active
                              ? 'bg-[#2B1B12] text-[#FFF9EE]'
                              : 'text-[#5A3F2D] hover:text-[#2B1B12]'
                              }`}
                          >
                            {mode}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Gamepad Custom Bindings */}
                <GamepadSettingsPanel />

                {/* Fullscreen Landscape */}
                <button
                  type="button"
                  onClick={() => void enterFullscreenLandscape()}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#F3E5CA] hover:bg-[#E7D0A5] border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] text-xs sm:text-sm font-extrabold text-[#2B1B12] cursor-pointer ui-btn"
                >
                  <Maximize2 className="w-4 h-4" aria-hidden="true" />
                  <span>Enter Fullscreen Landscape</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Click-to-Open Rank Progression Trail Modal */}
        {showRankTrailModal && (
          <div
            onClick={() => setShowRankTrailModal(false)}
            className="absolute inset-0 z-30 flex items-center justify-center bg-[#221710]/60 backdrop-blur-[2px] p-3 sm:p-5 animate-backdrop-in"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl rounded-3xl border-[3px] shadow-[0_10px_0_rgba(43,27,18,0.35),0_20px_40px_rgba(0,0,0,0.45)] p-4 sm:p-5 space-y-3 animate-pop-in"
              style={{ backgroundColor: rank.tier.bg, borderColor: '#2B1B12' }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <RankTierIcon tierId={rank.tier.id} className="w-10 h-10 shrink-0" />
                  <div className="min-w-0">
                    <h3
                      className="font-display text-lg sm:text-xl font-bold leading-tight truncate"
                      style={{ color: rank.tier.text }}
                    >
                      Rank Progression Road
                    </h3>
                    <p
                      className="text-[11px] font-extrabold opacity-80"
                      style={{ color: rank.tier.text }}
                    >
                      {rank.label} · {rank.totalStars} Total ★ · Drag or scroll horizontally
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowRankTrailModal(false)}
                  aria-label="Close rank road"
                  className="w-8 h-8 rounded-xl bg-white/80 hover:bg-white border-2 border-[#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="h-px w-full bg-[#2B1B12]/12" />

              {/* Draggable Borderless Rank Progression Trail (NOW in normal flow slot so ZERO clipping!) */}
              <div
                ref={trailRef}
                onPointerDown={handleTrailPointerDown}
                onPointerMove={handleTrailPointerMove}
                onPointerUp={handleTrailPointerUp}
                onPointerCancel={handleTrailPointerUp}
                onPointerLeave={handleTrailPointerUp}
                className={`overflow-x-auto py-2 px-3 select-none touch-pan-x [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden ${isDraggingTrail ? 'cursor-grabbing' : 'cursor-grab'
                  }`}
              >
                <div className="inline-flex items-start min-w-max">
                  {trailNodes.map((node, idx) => {
                    const isCompleted = node.isGrandmaster
                      ? rank.isGrandmaster
                      : rank.totalStars >= node.endStars;
                    const isCurrent = node.isGrandmaster
                      ? rank.isGrandmaster
                      : !rank.isGrandmaster &&
                      rank.totalStars >= node.requiredStars &&
                      rank.totalStars < node.endStars;
                    const isLast = idx === trailNodes.length - 1;

                    let connectorPct = 0;
                    if (rank.totalStars >= node.endStars) {
                      connectorPct = 100;
                    } else if (isCurrent && !node.isGrandmaster) {
                      const span = Math.max(1, node.endStars - node.requiredStars);
                      connectorPct = Math.max(
                        0,
                        Math.min(100, ((rank.totalStars - node.requiredStars) / span) * 100),
                      );
                    }

                    return (
                      <div
                        key={node.key}
                        ref={isCurrent ? activeNodeRef : null}
                        className={`relative flex items-start ${isCurrent ? 'z-20' : 'z-0'}`}
                      >
                        <div
                          title={`${node.title} · ${node.requiredStars}${node.isGrandmaster ? '+' : ''} ★`}
                          className="flex flex-col items-center w-[72px] sm:w-[82px] shrink-0"
                        >
                          {/* Dedicated Top Flow Slot for NOW badge (never clipped!) */}
                          <div className="h-6 flex items-center justify-center mb-1">
                            {isCurrent && (
                              <span className="z-20 px-2 py-[2px] rounded-full bg-[#2B1B12] text-[#FDE68A] border border-[#FDE68A]/60 text-[9px] font-extrabold uppercase leading-none whitespace-nowrap shadow-[0_2px_0_rgba(0,0,0,0.3)]">
                                Now
                              </span>
                            )}
                          </div>

                          <div
                            className={`relative h-14 sm:h-16 flex items-center justify-center transition-transform ${isCurrent
                              ? 'scale-[1.2] drop-shadow-[0_5px_8px_rgba(43,27,18,0.38)]'
                              : isCompleted
                                ? 'drop-shadow-[0_3px_4px_rgba(43,27,18,0.22)]'
                                : 'opacity-45 grayscale-[60%]'
                              }`}
                          >
                            <RankTierIcon
                              tierId={node.tier.id}
                              className="w-12 h-12 sm:w-14 sm:h-14 pointer-events-none"
                            />
                            {isCompleted && !isCurrent && (
                              <span
                                className="absolute bottom-0 right-0 w-4 h-4 rounded-full bg-[#059669] border-[1.5px] border-white flex items-center justify-center text-white shadow-sm z-10"
                                aria-hidden="true"
                              >
                                <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                              </span>
                            )}
                          </div>

                          <span
                            className={`mt-2.5 text-[11px] font-extrabold leading-none ${isCurrent
                              ? 'text-[#2B1B12]'
                              : isCompleted
                                ? 'text-[#5A3F2D]'
                                : 'text-[#8C7056]'
                              }`}
                          >
                            {node.shortLabel}
                          </span>
                          <span className="mt-1 pb-1 text-[9.5px] font-bold text-[#7A5B44] tabular-nums leading-none">
                            {node.requiredStars}
                            {node.isGrandmaster ? '+★' : '★'}
                          </span>
                        </div>

                        {!isLast && (
                          <div className="w-5 sm:w-8 mt-7 h-14 sm:h-16 flex items-center shrink-0">
                            <div className="relative w-full h-1.5 rounded-full bg-[#2B1B12]/12 overflow-hidden">
                              {connectorPct > 0 && (
                                <div
                                  className="h-full rounded-full transition-all duration-300"
                                  style={{
                                    width: `${connectorPct}%`,
                                    backgroundColor: node.tier.accent,
                                  }}
                                />
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Badge Track Milestone Roadmap Modal */}
        {roadmapTrack && (() => {
          const statVal = getTrackStatValue(careerStats, roadmapTrack);
          const unlockedCount = roadmapTrack.tiers.filter((t) => statVal >= t.threshold).length;
          const isPinned = pinnedSet.has(roadmapTrack.id);
          return (
            <div
              onClick={() => setRoadmapTrack(null)}
              className="absolute inset-0 z-30 flex items-center justify-center bg-[#221710]/60 backdrop-blur-[2px] p-3 sm:p-5 animate-backdrop-in"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md max-h-[85dvh] rounded-3xl bg-[#FFF9EE] border-[3px] border-[#2B1B12] shadow-[0_10px_0_#2B1B12,0_20px_40px_rgba(0,0,0,0.45)] p-4 sm:p-5 flex flex-col gap-3 overflow-hidden animate-pop-in"
              >
                <div className="flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BadgeCrest
                      trackId={roadmapTrack.id}
                      level={Math.max(1, unlockedCount)}
                      unlocked={unlockedCount > 0}
                      accent={roadmapTrack.tiers[Math.max(0, unlockedCount - 1)]?.accent ?? '#D97706'}
                      className="w-11 h-11 shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-bold text-[#2B1B12] leading-tight truncate">
                        {roadmapTrack.trackTitle}
                      </h3>
                      <p className="text-[11px] font-extrabold text-[#6E513E] tabular-nums">
                        Current Progress: {statVal.toLocaleString()} · {unlockedCount}/{roadmapTrack.tiers.length} Tiers
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onTogglePinBadge && unlockedCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          onTogglePinBadge(roadmapTrack.id);
                        }}
                        className={`px-2 py-1 rounded-xl border-2 text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer ${
                          isPinned
                            ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]'
                            : 'bg-[#F3E5CA] border-[#2B1B12] text-[#2B1B12]'
                        }`}
                      >
                        <Pin className="w-3 h-3" aria-hidden="true" />
                        <span>{isPinned ? 'Pinned' : 'Pin'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setRoadmapTrack(null)}
                      aria-label="Close roadmap"
                      className="w-8 h-8 rounded-xl bg-[#F3E5CA] hover:bg-[#E7D0A5] border-2 border-[#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 space-y-2">
                  {roadmapTrack.tiers.map((tier) => {
                    const unlocked = statVal >= tier.threshold;
                    const claimed = claimedSet.has(tier.id);
                    const claimable = unlocked && !claimed;
                    const skinReward = tier.skinRewardId
                      ? SHOP_SKINS.find((s) => s.id === tier.skinRewardId)
                      : null;
                    return (
                      <div
                        key={tier.id}
                        className={`rounded-2xl border-2 px-3 py-2 flex items-center justify-between gap-2.5 ${
                          claimable
                            ? 'bg-[#ECFDF5] border-[#059669]'
                            : claimed
                              ? 'bg-[#FFFDF8] border-[#DEC498]'
                              : 'bg-[#F5E8D0]/70 border-[#E2CDA7] opacity-85'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <BadgeCrest
                            trackId={roadmapTrack.id}
                            level={tier.level}
                            unlocked={unlocked}
                            accent={tier.accent}
                            className="w-9 h-9 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[9.5px] font-black uppercase tracking-wider text-[#9A4B16]">
                                Lv.{tier.level}
                              </span>
                              <span className="font-display text-sm font-bold text-[#2B1B12] truncate">
                                {tier.title}
                              </span>
                            </div>
                            <p className="text-[10.5px] font-bold text-[#6E513E] leading-tight">
                              {tier.description}
                            </p>
                            {skinReward && (
                              <span className="mt-0.5 inline-flex items-center gap-1 text-[9.5px] font-black text-[#0369A1]">
                                <Crown className="w-2.5 h-2.5" aria-hidden="true" />
                                Skin: {skinReward.name}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          {claimable ? (
                            <button
                              type="button"
                              onClick={() => onClaimRewards([tier])}
                              className="ui-btn px-2.5 py-1 rounded-lg bg-[#059669] hover:bg-[#047857] text-white border border-[#2B1B12] text-[10.5px] font-extrabold cursor-pointer whitespace-nowrap tabular-nums"
                            >
                              {skinReward ? 'Claim!' : `+${tier.coinReward}c`}
                            </button>
                          ) : claimed ? (
                            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#DCFCE7] border border-[#34D399] text-[#065F46] text-[10px] font-extrabold">
                              <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />
                              Claimed
                            </span>
                          ) : (
                            <div className="text-[10px] font-extrabold text-[#7A5B44] tabular-nums">
                              <div>+{tier.coinReward}c</div>
                              <div className="text-[9px] opacity-80">
                                {Math.min(statVal, tier.threshold).toLocaleString()}/{tier.threshold.toLocaleString()}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
