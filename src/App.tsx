import type { User } from 'firebase/auth';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import {
  enterFullscreenLandscape,
  HousematesInfoModal,
  HowToPlayModal,
  isFullscreenActive,
  LoadingScreen,
  lockDeviceLandscape,
  MobileFullscreenGate,
  NamePromptModal,
  ShopModal,
  type InfoModalSection,
  type ShopCharacterTab,
  type TouchControlsMode,
} from './components/IntroScreens';
import { HOUSE_ANNOUNCEMENT_MAILS, MailModal, type HouseMailItem } from './components/MailModal';
import { MenuOverlay, type MenuView } from './components/MenuOverlay';
import { MiniGameOverlay } from './components/MiniGameOverlay';
import { MultiplayerGameOverlay } from './components/MultiplayerGameOverlay';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PauseOverlay, ResultOverlay } from './components/ResultOverlay';
import { TouchControls } from './components/TouchControls';

const AchievementsModal = lazy(() =>
  import('./components/AchievementsModal').then((m) => ({ default: m.AchievementsModal })),
);
const ConfessionRewardModal = lazy(() =>
  import('./components/ConfessionRewardModal').then((m) => ({ default: m.ConfessionRewardModal })),
);
const CustomizationModal = lazy(() =>
  import('./components/CustomizationModal').then((m) => ({ default: m.CustomizationModal })),
);
const MultiplayerHubModal = lazy(() =>
  import('./components/MultiplayerHubModal').then((m) => ({ default: m.MultiplayerHubModal })),
);
const LeaderboardModal = lazy(() =>
  import('./components/LeaderboardModal').then((m) => ({ default: m.LeaderboardModal })),
);
const SingleMiniGameModal = lazy(() =>
  import('./components/SingleMiniGameModal').then((m) => ({ default: m.SingleMiniGameModal })),
);
import {
  ACHIEVEMENT_TRACKS,
  DIFFICULTIES,
  getTrackStatValue,
  HOUSEMATE_PROFILES,
  PROFILE_STORAGE_KEY,
  SHOP_SKINS,
  SKINS_STORAGE_KEY,
  STATS_STORAGE_KEY,
  STORAGE_KEY,
} from './game/config';
import {
  createDefaultCustomConfig,
  getNextCustomSlotCost,
  isCustomCharacterId,
  loadCustomCharacterInventory,
  saveCustomCharacterInventory,
  type CustomCharacterConfig,
  type CustomCharacterInventory,
} from './game/customCharacter';
import { GameEngine } from './game/engine';
import { GAMEPAD_BINDINGS_CHANGED_EVENT, GamepadManager } from './game/gamepad';
import {
  LocalMiniGameRunner,
  type LocalMiniGameMode,
  type LocalMiniGameSide,
} from './game/localMiniGameRunner';
import {
  LOCAL_TAG_UID,
  LocalTagRunner,
  type LocalTagStartOptions,
} from './game/localTagRunner';
import { MultiplayerClient } from './game/multiplayerClient';
import type {
  InteractiveSpotPrompt,
  MultiplayerMatchResult,
  MultiplayerMode,
  MultiplayerSnapshot,
  PublicRoomSummary,
  RoomChatMessage,
} from './game/multiplayerTypes';
import {
  getStarsForActivityResult,
  getStarsForHugRound,
  loadRankState,
  saveRankState,
  type RankState,
} from './game/rank';
import { sound } from './game/sound';
import type {
  AchievementTier,
  BestRecordsMap,
  CareerStats,
  DifficultyId,
  GameResult,
  HousemateSkin,
  HudSnapshot,
  PlayerProfile,
  RoundStatsSummary,
  SkinInventory,
} from './game/types';
import {
  claimBroadcastMailReward,
  ensureCloudPlayerProfile,
  fetchClaimedMailIds,
  fetchCloudPlayerProfile,
  fetchMailBroadcasts,
  recordMatchStatsToFirestore,
  signInWithGooglePopup,
  signOutFirebase,
  subscribeInboxMails,
  subscribeToAuth,
  updateCloudPlayerProfile,
  type CloudPlayerProfile,
} from './lib/firebase';

function emptyRecords(): BestRecordsMap {
  return {
    chill: { bestElapsedSec: null, bestHugs: 0 },
    classic: { bestElapsedSec: null, bestHugs: 0 },
    rush: { bestElapsedSec: null, bestHugs: 0 },
  };
}

function emptyStats(): CareerStats {
  return {
    totalHugs: 0,
    gehleeHugs: 0,
    gamesPlayed: 0,
    gamesWon: 0,
    dodgerWins: 0,
    threeStarWins: 0,
    comboHugs: 0,
    powerupsCollected: 0,
    tagGamesPlayed: 0,
    tagWins: 0,
    tagTagsMade: 0,
    pasaPichaPlayed: 0,
    pasaPichaWins: 0,
    pasaPichaDeliveries: 0,
    pasaPichaTags: 0,
    donutPlayed: 0,
    donutWins: 0,
    donutCaptures: 0,
    donutKings: 0,
    mpMatchesPlayed: 0,
    mpWins: 0,
    totalStarsEarned: 0,
    claimedBadgeIds: [],
  };
}

function nonNegInt(val: unknown): number {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0 ? val : 0;
}

function loadCareerStats(): CareerStats {
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return emptyStats();
    const parsed = JSON.parse(raw) as Partial<CareerStats>;
    return {
      totalHugs: nonNegInt(parsed.totalHugs),
      gehleeHugs: nonNegInt(parsed.gehleeHugs),
      gamesPlayed: nonNegInt(parsed.gamesPlayed),
      gamesWon: nonNegInt(parsed.gamesWon),
      dodgerWins: nonNegInt(parsed.dodgerWins),
      threeStarWins: nonNegInt(parsed.threeStarWins),
      comboHugs: nonNegInt(parsed.comboHugs),
      powerupsCollected: nonNegInt(parsed.powerupsCollected),
      tagGamesPlayed: nonNegInt(parsed.tagGamesPlayed),
      tagWins: nonNegInt(parsed.tagWins),
      tagTagsMade: nonNegInt(parsed.tagTagsMade),
      pasaPichaPlayed: nonNegInt(parsed.pasaPichaPlayed),
      pasaPichaWins: nonNegInt(parsed.pasaPichaWins),
      pasaPichaDeliveries: nonNegInt(parsed.pasaPichaDeliveries),
      pasaPichaTags: nonNegInt(parsed.pasaPichaTags),
      donutPlayed: nonNegInt(parsed.donutPlayed),
      donutWins: nonNegInt(parsed.donutWins),
      donutCaptures: nonNegInt(parsed.donutCaptures),
      donutKings: nonNegInt(parsed.donutKings),
      mpMatchesPlayed: nonNegInt(parsed.mpMatchesPlayed),
      mpWins: nonNegInt(parsed.mpWins),
      totalStarsEarned: nonNegInt(parsed.totalStarsEarned),
      claimedBadgeIds: Array.isArray(parsed.claimedBadgeIds)
        ? parsed.claimedBadgeIds.filter((id): id is string => typeof id === 'string')
        : [],
    };
  } catch {
    return emptyStats();
  }
}

function loadBestRecords(): BestRecordsMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyRecords();
    const parsed = JSON.parse(raw) as Partial<BestRecordsMap>;
    const base = emptyRecords();
    for (const key of ['chill', 'classic', 'rush'] as DifficultyId[]) {
      const entry = parsed[key];
      if (entry && typeof entry === 'object') {
        base[key] = {
          bestElapsedSec:
            typeof entry.bestElapsedSec === 'number' && Number.isFinite(entry.bestElapsedSec)
              ? entry.bestElapsedSec
              : null,
          bestHugs: typeof entry.bestHugs === 'number' ? entry.bestHugs : 0,
        };
      }
    }
    return base;
  } catch {
    return emptyRecords();
  }
}

function loadPlayerProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return { name: '', coins: 0 };
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    return {
      name: typeof parsed.name === 'string' ? parsed.name.trim().slice(0, 18) : '',
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) && parsed.coins >= 0 ? parsed.coins : 0,
    };
  } catch {
    return { name: '', coins: 0 };
  }
}

function savePlayerProfile(profile: PlayerProfile) {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors
  }
}

function emptySkinInventory(): SkinInventory {
  return {
    ownedSkinIds: [],
    equippedByHousemate: {},
  };
}

function loadSkinInventory(): SkinInventory {
  try {
    const raw = localStorage.getItem(SKINS_STORAGE_KEY);
    if (!raw) return emptySkinInventory();
    const parsed = JSON.parse(raw) as Partial<SkinInventory>;
    const ownedSkinIds = Array.isArray(parsed.ownedSkinIds)
      ? parsed.ownedSkinIds.filter((id): id is string => typeof id === 'string')
      : [];
    const equippedByHousemate: Record<string, string> = {};
    if (parsed.equippedByHousemate && typeof parsed.equippedByHousemate === 'object') {
      for (const [hmId, skinId] of Object.entries(parsed.equippedByHousemate)) {
        if (typeof hmId === 'string' && typeof skinId === 'string' && ownedSkinIds.includes(skinId)) {
          equippedByHousemate[hmId] = skinId;
        }
      }
    }
    return { ownedSkinIds, equippedByHousemate };
  } catch {
    return emptySkinInventory();
  }
}

function saveSkinInventory(inventory: SkinInventory) {
  try {
    localStorage.setItem(SKINS_STORAGE_KEY, JSON.stringify(inventory));
  } catch {
    // ignore storage quota errors
  }
}

function initialHud(difficulty: DifficultyId): HudSnapshot {
  const cfg = DIFFICULTIES[difficulty];
  return {
    phase: 'TITLE_MENU',
    difficulty,
    huggedCount: 0,
    totalHousemates: HOUSEMATE_PROFILES.length,
    deployedIds: HOUSEMATE_PROFILES.map((p) => p.id),
    huggedIds: [],
    timeLeft: cfg.durationSec,
    durationSec: cfg.durationSec,
    stamina: 100,
    staminaExhausted: false,
    turboActive: false,
    calmTimer: 0,
    invisibleTimer: 0,
    timeFreezeTimer: 0,
    stunned: false,
    jeoAlert: false,
    canHugNow: false,
    comboCount: 0,
    comboBanner: null,
    currentRoom: 'Living Area',
    roundCoins: 0,
    jeoHits: 0,
  };
}

const TOUCH_MODE_STORAGE_KEY = 'hah-touch-controls-mode';
const FAV_CHAR_STORAGE_KEY = 'hah-fav-char-v1';
const MULTIPLAYER_MAINTENANCE_MESSAGE =
  'Ang multiplayer mode ay pansamantalang naka-lock habang ino-optimize ng dev team. Balik soon — enjoy Single Player in the meantime!';

function loadFavoriteCharacter(): string {
  try {
    const raw = window.localStorage.getItem(FAV_CHAR_STORAGE_KEY);
    if (raw && raw.trim()) return raw.trim();
  } catch {
    // ignore storage errors
  }
  return 'ronnie';
}

function saveFavoriteCharacter(charId: string) {
  try {
    window.localStorage.setItem(FAV_CHAR_STORAGE_KEY, charId);
  } catch {
    // ignore storage errors
  }
}

const MAIL_READ_STORAGE_KEY = 'pbb-mail-read-v1';

function loadReadMailIds(): string[] {
  try {
    const raw = window.localStorage.getItem(MAIL_READ_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function saveReadMailIds(ids: string[]) {
  try {
    window.localStorage.setItem(MAIL_READ_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

const MAIL_REWARD_CLAIMED_KEY = 'pbb-mail-reward-claimed-v1';
const PP_CAMERA_KEY = 'hah-pp-camera-follow';

function loadPpCameraFollow(): boolean {
  try {
    return window.localStorage.getItem(PP_CAMERA_KEY) !== '0';
  } catch {
    return true;
  }
}

function loadClaimedMailRewardIds(): string[] {
  try {
    const raw = window.localStorage.getItem(MAIL_REWARD_CLAIMED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function saveClaimedMailRewardIds(ids: string[]) {
  try {
    window.localStorage.setItem(MAIL_REWARD_CLAIMED_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

function hasPlayedBefore(stats: CareerStats): boolean {
  return (
    stats.gamesPlayed > 0 ||
    stats.totalHugs > 0 ||
    stats.tagGamesPlayed > 0 ||
    stats.pasaPichaPlayed > 0 ||
    stats.donutPlayed > 0 ||
    stats.mpMatchesPlayed > 0
  );
}

function loadTouchControlsMode(): TouchControlsMode {
  try {
    const raw = window.localStorage.getItem(TOUCH_MODE_STORAGE_KEY);
    if (raw === 'on' || raw === 'off' || raw === 'auto') return raw;
  } catch {
    // ignore storage errors
  }
  return 'auto';
}

function detectTouchClient(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  const isTabletOrMobileUA =
    /iphone|ipad|ipod|android|tablet|playbook|silk|kindle|sm-t|lenovo.*tab|matepad|mipad/i.test(ua) ||
    (window.navigator.platform === 'MacIntel' && (window.navigator.maxTouchPoints ?? 0) > 1);
  return (
    isTabletOrMobileUA ||
    window.matchMedia('(pointer: coarse)').matches ||
    window.matchMedia('(any-pointer: coarse)').matches ||
    window.matchMedia('(any-hover: none)').matches ||
    'ontouchstart' in window ||
    (window.navigator.maxTouchPoints ?? 0) > 0
  );
}

function isTabletOrCompactViewport(width: number, height: number): boolean {
  if (width <= 0 || height <= 0) return false;
  if (width < 1024) return true;
  const aspect = width / height;
  return width <= 1366 && aspect <= 1.56;
}

export function App() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mpCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const singleMiniCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const singleTagCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const mpClientRef = useRef<MultiplayerClient | null>(null);
  const localMiniRef = useRef<LocalMiniGameRunner | null>(null);
  const localTagRef = useRef<LocalTagRunner | null>(null);
  const inSingleMiniRef = useRef<boolean>(false);
  const inSingleTagRef = useRef<boolean>(false);

  const [difficulty, setDifficulty] = useState<DifficultyId>('classic');
  const [hud, setHud] = useState<HudSnapshot>(() => initialHud('classic'));
  const [result, setResult] = useState<GameResult | null>(null);
  const [bestRecords, setBestRecords] = useState<BestRecordsMap>(() => loadBestRecords());
  const bestRecordsRef = useRef<BestRecordsMap>(bestRecords);
  const [careerStats, setCareerStats] = useState<CareerStats>(() => loadCareerStats());
  const careerStatsRef = useRef<CareerStats>(careerStats);
  const [rankState, setRankState] = useState<RankState>(() => loadRankState());
  const rankStateRef = useRef<RankState>(rankState);

  const [playerProfile, setPlayerProfile] = useState<PlayerProfile>(() => loadPlayerProfile());
  const playerProfileRef = useRef<PlayerProfile>(playerProfile);
  const [favoriteCharacter, setFavoriteCharacter] = useState<string>(() => loadFavoriteCharacter());
  const [skinInventory, setSkinInventory] = useState<SkinInventory>(() => loadSkinInventory());
  const skinInventoryRef = useRef<SkinInventory>(skinInventory);
  const [customInventory, setCustomInventory] = useState<CustomCharacterInventory>(() =>
    loadCustomCharacterInventory(),
  );
  const customInventoryRef = useRef<CustomCharacterInventory>(customInventory);
  const [hugAvatarId, setHugAvatarId] = useState<string>(
    () => loadCustomCharacterInventory().activeCustomId || 'ronnie',
  );
  const hugAvatarIdRef = useRef<string>(hugAvatarId);

  const [isTouchClient] = useState<boolean>(() => detectTouchClient());
  const [mobileUnlocked, setMobileUnlocked] = useState<boolean>(() => !detectTouchClient());
  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false,
  );
  const [loadingDone, setLoadingDone] = useState<boolean>(false);

  const [menuView, setMenuView] = useState<MenuView>('menu');
  const [showAchievements, setShowAchievements] = useState<boolean>(false);
  const [showCustomization, setShowCustomization] = useState<boolean>(false);
  const [housematesModal, setHousematesModal] = useState<{ open: boolean; initialId: string }>({
    open: false,
    initialId: 'gehlee',
  });
  const [showHowToPlay, setShowHowToPlay] = useState<boolean>(false);
  const [infoSection, setInfoSection] = useState<InfoModalSection>('hug');
  const [infoCastId, setInfoCastId] = useState<string>('gehlee');
  const [showNewbieInfoTip, setShowNewbieInfoTip] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('pbb-seen-info-tip-v1') !== '1';
    } catch {
      return false;
    }
  });
  const [showShop, setShowShop] = useState<boolean>(false);
  const [shopInitialTab, setShopInitialTab] = useState<ShopCharacterTab>('all');
  const [showMail, setShowMail] = useState<boolean>(false);
  const [showLeaderboard, setShowLeaderboard] = useState<boolean>(false);
  const [readMailIds, setReadMailIds] = useState<string[]>(() => loadReadMailIds());
  const [claimedMailRewardIds, setClaimedMailRewardIds] = useState<string[]>(() => loadClaimedMailRewardIds());
  const [broadcastMailItems, setBroadcastMailItems] = useState<HouseMailItem[]>([]);
  const [inboxMailItems, setInboxMailItems] = useState<HouseMailItem[]>([]);
  const [claimedBroadcastIds, setClaimedBroadcastIds] = useState<string[]>([]);
  const [showSingleMiniModal, setShowSingleMiniModal] = useState<boolean>(false);
  const [singleMiniInitialMode, setSingleMiniInitialMode] = useState<LocalMiniGameMode>('pasa_picha');
  const [singleMiniSnapshot, setSingleMiniSnapshot] = useState<MultiplayerSnapshot | null>(null);
  const [singleMiniResult, setSingleMiniResult] = useState<MultiplayerMatchResult | null>(null);
  const [singleDonutFlipOverride, setSingleDonutFlipOverride] = useState<boolean | null>(null);
  const [ppCameraFollow, setPpCameraFollow] = useState<boolean>(loadPpCameraFollow);
  const [singleTagSnapshot, setSingleTagSnapshot] = useState<MultiplayerSnapshot | null>(null);
  const [singleTagResult, setSingleTagResult] = useState<MultiplayerMatchResult | null>(null);
  const [singleTagRoomLabel, setSingleTagRoomLabel] = useState<string>('Living Area');
  const [muted, setMuted] = useState<boolean>(() => sound.isMuted());
  const [touchControlsMode, setTouchControlsMode] = useState<TouchControlsMode>(() => loadTouchControlsMode());
  const touchControlsModeRef = useRef<TouchControlsMode>(touchControlsMode);
  const touchActivityRef = useRef<boolean>(false);
  const [showTouchPad, setShowTouchPad] = useState<boolean>(false);
  const [gamepadConnected, setGamepadConnected] = useState<boolean>(false);
  const [confessionRewards, setConfessionRewards] = useState<AchievementTier[]>([]);

  // Firebase Auth & Wireless Multiplayer State (Real Socket.IO Server: Same Wi-Fi LAN & Online)
  const [mpUser, setMpUser] = useState<User | null>(null);
  const mpUserRef = useRef<User | null>(null);
  const [guestUid] = useState<string>(() => {
    try {
      const key = 'hugahousemate_guest_uid_v1';
      const existing = window.localStorage.getItem(key);
      if (existing && /^guest-[a-zA-Z0-9_-]{8,48}$/.test(existing)) return existing;
      const fresh = `guest-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
      window.localStorage.setItem(key, fresh);
      return fresh;
    } catch {
      return `guest-${Math.random().toString(36).slice(2, 14)}`;
    }
  });
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudProfile, setCloudProfile] = useState<CloudPlayerProfile | null>(null);

  const [showMultiplayer, setShowMultiplayer] = useState<boolean>(false);
  const [mpConnected, setMpConnected] = useState<boolean>(false);
  const [lanUrls, setLanUrls] = useState<string[]>([]);
  const [onlineRooms, setOnlineRooms] = useState<PublicRoomSummary[]>([]);
  const [onlineSnapshot, setOnlineSnapshot] = useState<MultiplayerSnapshot | null>(null);
  const [onlineChatMessages, setOnlineChatMessages] = useState<RoomChatMessage[]>([]);
  const [onlineMatchResult, setOnlineMatchResult] = useState<MultiplayerMatchResult | null>(null);
  const [donutFlipOverride, setDonutFlipOverride] = useState<boolean | null>(null);
  const [onlinePrompt, setOnlinePrompt] = useState<InteractiveSpotPrompt | null>(null);
  const [onlineRoomLabel, setOnlineRoomLabel] = useState<string>('Living Area');
  const [mpErrorToast, setMpErrorToast] = useState<string | null>(null);
  const mpToastTimerRef = useRef<number | null>(null);
  const inMultiplayerMatchRef = useRef<boolean>(false);

  useEffect(() => {
    sound.startBgm();
  }, []);

  useEffect(() => {
    sound.setBgmDucked(hud.phase === 'PAUSED');
  }, [hud.phase]);

  useEffect(() => {
    const updateOrientation = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    const handleFullscreenChange = () => {
      updateOrientation();
      if (isTouchClient && isFullscreenActive()) {
        void lockDeviceLandscape();
        window.setTimeout(() => {
          void lockDeviceLandscape();
        }, 100);
      }
    };
    window.addEventListener('resize', updateOrientation);
    window.addEventListener('orientationchange', updateOrientation);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    screen.orientation?.addEventListener?.('change', updateOrientation);
    return () => {
      window.removeEventListener('resize', updateOrientation);
      window.removeEventListener('orientationchange', updateOrientation);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      screen.orientation?.removeEventListener?.('change', updateOrientation);
    };
  }, [isTouchClient]);

  // Anti right-click (PC) & anti pinch/browser zoom (Mobile & PC)
  useEffect(() => {
    const blockContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };
    const blockMultiTouch = (e: TouchEvent) => {
      if (e.touches.length <= 1) return;
      const target = e.target as Element | null;
      if (target?.closest('[data-touch-controls="true"]') && e.touches.length <= 3) {
        return;
      }
      e.preventDefault();
    };
    const blockGesture = (e: Event) => {
      e.preventDefault();
    };
    const blockWheelZoom = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
      }
    };
    const blockKeyZoom = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && ['=', '+', '-', '_', '0'].includes(e.key)) {
        e.preventDefault();
      }
    };

    document.addEventListener('contextmenu', blockContextMenu);
    document.addEventListener('touchstart', blockMultiTouch, { passive: false });
    document.addEventListener('touchmove', blockMultiTouch, { passive: false });
    document.addEventListener('gesturestart', blockGesture, { passive: false });
    document.addEventListener('gesturechange', blockGesture, { passive: false });
    document.addEventListener('gestureend', blockGesture, { passive: false });
    window.addEventListener('wheel', blockWheelZoom, { passive: false });
    window.addEventListener('keydown', blockKeyZoom, { passive: false });

    return () => {
      document.removeEventListener('contextmenu', blockContextMenu);
      document.removeEventListener('touchstart', blockMultiTouch);
      document.removeEventListener('touchmove', blockMultiTouch);
      document.removeEventListener('gesturestart', blockGesture);
      document.removeEventListener('gesturechange', blockGesture);
      document.removeEventListener('gestureend', blockGesture);
      window.removeEventListener('wheel', blockWheelZoom);
      window.removeEventListener('keydown', blockKeyZoom);
    };
  }, []);

  const handleUpdatePlayerName = useCallback((name: string) => {
    const cleaned = name.trim().slice(0, 18) || 'Ronnie';
    const next: PlayerProfile = {
      ...playerProfileRef.current,
      name: cleaned,
    };
    playerProfileRef.current = next;
    setPlayerProfile(next);
    savePlayerProfile(next);
    if (mpUserRef.current) {
      void updateCloudPlayerProfile(mpUserRef.current.uid, { displayName: cleaned })
        .then((prof) => setCloudProfile(prof))
        .catch(() => { });
    }
  }, []);

  const handleBuySkin = useCallback((skin: HousemateSkin) => {
    const currentInv = skinInventoryRef.current;
    const ownedSet = new Set(currentInv.ownedSkinIds);
    const currentProfile = playerProfileRef.current;
    if (ownedSet.has(skin.id) || currentProfile.coins < skin.price) return;

    const nextProfile: PlayerProfile = {
      ...currentProfile,
      coins: Math.max(0, currentProfile.coins - skin.price),
    };
    playerProfileRef.current = nextProfile;
    setPlayerProfile(nextProfile);
    savePlayerProfile(nextProfile);

    ownedSet.add(skin.id);
    const nextInv: SkinInventory = {
      ownedSkinIds: Array.from(ownedSet),
      equippedByHousemate: { ...currentInv.equippedByHousemate },
    };
    skinInventoryRef.current = nextInv;
    setSkinInventory(nextInv);
    saveSkinInventory(nextInv);
    if (mpUserRef.current) {
      void updateCloudPlayerProfile(mpUserRef.current.uid, {
        equippedSkins: nextInv.equippedByHousemate,
        coins: nextProfile.coins,
      })
        .then((prof) => setCloudProfile(prof))
        .catch(() => { });
    }
    sound.playPickup();
  }, []);

  const claimMailReward = useCallback((mailId: string) => {
    const mailItem = HOUSE_ANNOUNCEMENT_MAILS.find((m) => m.id === mailId);
    const rewardCoins = mailItem?.rewardCoins ?? 0;
    if (rewardCoins <= 0) return;

    const claimed = loadClaimedMailRewardIds();
    if (claimed.includes(mailId)) return;
    if (!hasPlayedBefore(careerStatsRef.current)) return;

    const prevProfile = playerProfileRef.current;
    const nextProfile: PlayerProfile = {
      ...prevProfile,
      coins: prevProfile.coins + rewardCoins,
    };
    playerProfileRef.current = nextProfile;
    setPlayerProfile(nextProfile);
    savePlayerProfile(nextProfile);
    if (mpUserRef.current) {
      void updateCloudPlayerProfile(mpUserRef.current.uid, {
        coins: nextProfile.coins,
      })
        .then((prof) => setCloudProfile(prof))
        .catch(() => { });
    }

    const nextClaimed = [...claimed, mailId];
    saveClaimedMailRewardIds(nextClaimed);
    setClaimedMailRewardIds(nextClaimed);
    sound.playPickup();
  }, []);

  const mapRemoteMail = useCallback((prefix: 'bc' | 'im') => (b: {
    id: string;
    title: string;
    body: string;
    tag: string;
    rewardCoins: number;
    rewardSkinId?: string;
    rewardSkinName?: string;
    createdAtMs: number;
  }): HouseMailItem => {
    const rewardHint = b.rewardSkinName
      ? `Skin: ${b.rewardSkinName}`
      : b.rewardCoins > 0
        ? `${b.rewardCoins.toLocaleString()} Coins`
        : undefined;
    return {
      id: `${prefix}-${b.id}`,
      tag: b.tag || 'Kuya',
      title: b.title,
      dateLabel: b.createdAtMs ? new Date(b.createdAtMs).toLocaleDateString() : 'Mail',
      body: b.body,
      rewardHint,
      rewardCoins: b.rewardCoins,
      rewardSkinId: b.rewardSkinId,
      rewardSkinName: b.rewardSkinName,
    };
  }, []);

  // Load admin-sent broadcast mails + this user's claim receipts (signed-in only)
  useEffect(() => {
    const uid = mpUser?.uid;
    if (!uid) {
      setBroadcastMailItems([]);
      setInboxMailItems([]);
      setClaimedBroadcastIds([]);
      return;
    }
    let cancelled = false;
    void Promise.all([fetchMailBroadcasts(), fetchClaimedMailIds(uid)])
      .then(([broadcasts, claimedIds]) => {
        if (cancelled) return;
        setBroadcastMailItems(broadcasts.map(mapRemoteMail('bc')));
        setClaimedBroadcastIds(claimedIds.map((id) => `bc-${id}`));
      })
      .catch(() => { });

    // Live-subscribe to the targeted inbox — new admin mail/gifts arrive in real time
    const seenInboxIds = new Set<string>();
    let inboxPrimed = false;
    const unsubInbox = subscribeInboxMails(uid, (mails) => {
      if (cancelled) return;
      const hasNew = inboxPrimed && mails.some((m) => !seenInboxIds.has(m.id));
      mails.forEach((m) => seenInboxIds.add(m.id));
      inboxPrimed = true;
      setInboxMailItems(mails.map(mapRemoteMail('im')));
      if (hasNew) {
        setMpErrorToast('May bago kang mail galing kay Kuya!');
        if (mpToastTimerRef.current !== null) {
          window.clearTimeout(mpToastTimerRef.current);
        }
        mpToastTimerRef.current = window.setTimeout(() => {
          setMpErrorToast(null);
        }, 3600);
        sound.playPickup();
      }
    });

    return () => {
      cancelled = true;
      unsubInbox();
    };
  }, [mpUser?.uid, mapRemoteMail]);

  const allMailItems = useMemo(
    () => [...inboxMailItems, ...broadcastMailItems, ...HOUSE_ANNOUNCEMENT_MAILS],
    [inboxMailItems, broadcastMailItems],
  );

  const claimMailItem = useCallback(
    (item: HouseMailItem) => {
      sound.playClick();
      if (!item.id.startsWith('bc-') && !item.id.startsWith('im-')) {
        claimMailReward(item.id);
        return;
      }
      const uid = mpUserRef.current?.uid;
      const coins = item.rewardCoins ?? 0;
      const skinId = item.rewardSkinId;
      if (!uid || (coins <= 0 && !skinId)) return;
      const docId = item.id.slice(3);
      void claimBroadcastMailReward(uid, docId, coins)
        .then(async (granted) => {
          if (!granted) return;
          const prev = playerProfileRef.current;
          const next: PlayerProfile = { ...prev, coins: prev.coins + coins };
          playerProfileRef.current = next;
          setPlayerProfile(next);
          savePlayerProfile(next);
          setClaimedBroadcastIds((prevIds) =>
            prevIds.includes(item.id) ? prevIds : [...prevIds, item.id],
          );
          sound.playPickup();

          // Grant skin gift into the local skin inventory (same store as shop purchases)
          const skin = skinId ? SHOP_SKINS.find((s) => s.id === skinId) : undefined;
          if (skin) {
            const curInv = skinInventoryRef.current;
            if (!curInv.ownedSkinIds.includes(skin.id)) {
              const ownedSet = new Set(curInv.ownedSkinIds);
              ownedSet.add(skin.id);
              const nextEquipped = { ...curInv.equippedByHousemate };
              if (!nextEquipped[skin.housemateId]) {
                nextEquipped[skin.housemateId] = skin.id;
              }
              const nextInv: SkinInventory = {
                ownedSkinIds: Array.from(ownedSet),
                equippedByHousemate: nextEquipped,
              };
              skinInventoryRef.current = nextInv;
              setSkinInventory(nextInv);
              saveSkinInventory(nextInv);
              engineRef.current?.syncEquippedSkins(nextInv.equippedByHousemate);
              void updateCloudPlayerProfile(uid, {
                equippedSkins: nextInv.equippedByHousemate,
              })
                .then((prof) => setCloudProfile(prof))
                .catch(() => { });
            }
          }

          try {
            const prof = await fetchCloudPlayerProfile(uid);
            if (prof) setCloudProfile(prof);
          } catch {
            // ignore
          }
        })
        .catch(() => { });
    },
    [claimMailReward],
  );

  const handleEquipSkin = useCallback((housemateId: string, skinId: string | null) => {
    const currentInv = skinInventoryRef.current;
    if (skinId !== null && !currentInv.ownedSkinIds.includes(skinId)) return;

    const nextEquipped = { ...currentInv.equippedByHousemate };
    if (skinId === null) {
      delete nextEquipped[housemateId];
    } else {
      nextEquipped[housemateId] = skinId;
    }

    const nextInv: SkinInventory = {
      ...currentInv,
      equippedByHousemate: nextEquipped,
    };
    skinInventoryRef.current = nextInv;
    setSkinInventory(nextInv);
    saveSkinInventory(nextInv);
    engineRef.current?.syncEquippedSkins(nextInv.equippedByHousemate);
    if (mpUserRef.current) {
      void updateCloudPlayerProfile(mpUserRef.current.uid, {
        equippedSkins: nextInv.equippedByHousemate,
      })
        .then((prof) => setCloudProfile(prof))
        .catch(() => { });
    }
    sound.playClick();
  }, []);

  const resolveCustomAvatar = useCallback(
    (charId: string): CustomCharacterConfig | undefined => {
      if (!isCustomCharacterId(charId)) return undefined;
      return customInventoryRef.current.characters.find((c) => c.id === charId);
    },
    [],
  );

  const handleBuyCustomSlot = useCallback((): boolean => {
    const inv = customInventoryRef.current;
    const cost = getNextCustomSlotCost(inv.unlockedSlots);
    const prof = playerProfileRef.current;
    if (prof.coins < cost) return false;

    const nextProfile: PlayerProfile = {
      ...prof,
      coins: Math.max(0, prof.coins - cost),
    };
    playerProfileRef.current = nextProfile;
    setPlayerProfile(nextProfile);
    savePlayerProfile(nextProfile);

    const freshChar = createDefaultCustomConfig(inv.unlockedSlots);
    const nextInv: CustomCharacterInventory = {
      unlockedSlots: inv.unlockedSlots + 1,
      characters: [...inv.characters, freshChar],
      activeCustomId: inv.activeCustomId ?? freshChar.id,
    };
    customInventoryRef.current = nextInv;
    setCustomInventory(nextInv);
    saveCustomCharacterInventory(nextInv);

    if (!inv.activeCustomId) {
      hugAvatarIdRef.current = freshChar.id;
      setHugAvatarId(freshChar.id);
    }

    if (mpUserRef.current) {
      void updateCloudPlayerProfile(mpUserRef.current.uid, {
        coins: nextProfile.coins,
        customCharacters: nextInv,
      })
        .then((p) => setCloudProfile(p))
        .catch(() => { });
    }
    sound.playPickup();
    return true;
  }, []);

  const handleSaveCustomCharacter = useCallback((cfg: CustomCharacterConfig) => {
    const inv = customInventoryRef.current;
    const exists = inv.characters.some((c) => c.id === cfg.id);
    const nextChars = exists
      ? inv.characters.map((c) => (c.id === cfg.id ? cfg : c))
      : [...inv.characters, cfg];
    const nextInv: CustomCharacterInventory = {
      ...inv,
      characters: nextChars,
    };
    customInventoryRef.current = nextInv;
    setCustomInventory(nextInv);
    saveCustomCharacterInventory(nextInv);
    if (mpUserRef.current) {
      void updateCloudPlayerProfile(mpUserRef.current.uid, {
        customCharacters: nextInv,
      })
        .then((p) => setCloudProfile(p))
        .catch(() => { });
    }
  }, []);

  const handleSelectActiveCustom = useCallback((id: string | null) => {
    const inv = customInventoryRef.current;
    const valid = id && inv.characters.some((c) => c.id === id) ? id : null;
    const nextInv: CustomCharacterInventory = {
      ...inv,
      activeCustomId: valid,
    };
    customInventoryRef.current = nextInv;
    setCustomInventory(nextInv);
    saveCustomCharacterInventory(nextInv);
    if (mpUserRef.current) {
      void updateCloudPlayerProfile(mpUserRef.current.uid, {
        customCharacters: nextInv,
      })
        .then((p) => setCloudProfile(p))
        .catch(() => { });
    }

    const nextHugId = valid ?? 'ronnie';
    hugAvatarIdRef.current = nextHugId;
    setHugAvatarId(nextHugId);
  }, []);

  const handleSelectHugAvatar = useCallback((id: string) => {
    sound.playClick();
    hugAvatarIdRef.current = id;
    setHugAvatarId(id);
    const inv = customInventoryRef.current;
    const activeCustomId =
      isCustomCharacterId(id) && inv.characters.some((c) => c.id === id) ? id : null;
    const nextInv: CustomCharacterInventory = {
      ...inv,
      activeCustomId,
    };
    customInventoryRef.current = nextInv;
    setCustomInventory(nextInv);
    saveCustomCharacterInventory(nextInv);
  }, []);

  const handleStartConfessionClaim = useCallback((tiers: AchievementTier[]) => {
    const claimedSet = new Set(careerStatsRef.current.claimedBadgeIds);
    const pending = tiers.filter((t) => !claimedSet.has(t.id));
    if (pending.length === 0) return;
    setConfessionRewards(pending);
  }, []);

  const handleCompleteConfessionClaim = useCallback((claimedTiers: AchievementTier[]) => {
    const prevStats = careerStatsRef.current;
    const claimedSet = new Set(prevStats.claimedBadgeIds);
    const freshTiers = claimedTiers.filter((t) => !claimedSet.has(t.id));
    const bonusCoins = freshTiers.reduce((sum, t) => sum + t.coinReward, 0);

    if (freshTiers.length > 0) {
      for (const tier of freshTiers) {
        claimedSet.add(tier.id);
      }
      const nextStats: CareerStats = {
        ...prevStats,
        claimedBadgeIds: Array.from(claimedSet),
      };
      careerStatsRef.current = nextStats;
      setCareerStats(nextStats);
      try {
        localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(nextStats));
      } catch {
        // ignore storage quota errors
      }

      if (bonusCoins > 0) {
        const prevProfile = playerProfileRef.current;
        const nextProfile: PlayerProfile = {
          ...prevProfile,
          coins: prevProfile.coins + bonusCoins,
        };
        playerProfileRef.current = nextProfile;
        setPlayerProfile(nextProfile);
        savePlayerProfile(nextProfile);
      }
    }

    setConfessionRewards([]);
  }, []);

  const persistCareerStats = useCallback((nextStats: CareerStats) => {
    careerStatsRef.current = nextStats;
    setCareerStats(nextStats);
    try {
      localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(nextStats));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const awardStars = useCallback((stars: number) => {
    if (stars <= 0) return;
    const prevRank = rankStateRef.current;
    const nextRank: RankState = { stars: prevRank.stars + stars };
    rankStateRef.current = nextRank;
    setRankState(nextRank);
    saveRankState(nextRank);
  }, []);

  const applyActivityStats = useCallback(
    (res: MultiplayerMatchResult, localUid: string, isMultiplayer: boolean) => {
      const me = res.players.find((p) => p.uid === localUid);
      if (!me) return;

      const isDraw = res.winningSide === 'draw';
      const starsEarned = getStarsForActivityResult({
        won: me.won,
        isDraw,
        performanceBonus: me.hugs >= 2 || me.tags >= 2 || me.bonks >= 2,
      });

      if (starsEarned > 0) {
        awardStars(starsEarned);
      }

      if (me.coinsEarned > 0) {
        const prev = playerProfileRef.current;
        const next: PlayerProfile = {
          ...prev,
          coins: Math.max(0, prev.coins + me.coinsEarned),
        };
        playerProfileRef.current = next;
        setPlayerProfile(next);
        savePlayerProfile(next);
      }

      const prevStats = careerStatsRef.current;
      const nextStats: CareerStats = {
        ...prevStats,
        totalHugs: prevStats.totalHugs + (res.mode === 'classic' ? me.hugs : 0),
        gehleeHugs: prevStats.gehleeHugs + (res.mode === 'classic' ? me.gehleeHugs : 0),
        tagGamesPlayed: prevStats.tagGamesPlayed + (res.mode === 'tag' ? 1 : 0),
        tagWins: prevStats.tagWins + (res.mode === 'tag' && me.won ? 1 : 0),
        tagTagsMade: prevStats.tagTagsMade + (res.mode === 'tag' ? me.tags : 0),
        pasaPichaPlayed: prevStats.pasaPichaPlayed + (res.mode === 'pasa_picha' ? 1 : 0),
        pasaPichaWins: prevStats.pasaPichaWins + (res.mode === 'pasa_picha' && me.won ? 1 : 0),
        pasaPichaDeliveries:
          prevStats.pasaPichaDeliveries + (res.mode === 'pasa_picha' ? me.hugs : 0),
        pasaPichaTags: prevStats.pasaPichaTags + (res.mode === 'pasa_picha' ? me.tags : 0),
        donutPlayed: prevStats.donutPlayed + (res.mode === 'dowee_donut' ? 1 : 0),
        donutWins: prevStats.donutWins + (res.mode === 'dowee_donut' && me.won ? 1 : 0),
        donutCaptures: prevStats.donutCaptures + (res.mode === 'dowee_donut' ? me.tags : 0),
        donutKings: prevStats.donutKings + (res.mode === 'dowee_donut' ? me.bonks : 0),
        mpMatchesPlayed: prevStats.mpMatchesPlayed + (isMultiplayer ? 1 : 0),
        mpWins: prevStats.mpWins + (isMultiplayer && me.won ? 1 : 0),
        totalStarsEarned: prevStats.totalStarsEarned + starsEarned,
      };
      persistCareerStats(nextStats);
    },
    [awardStars, persistCareerStats],
  );

  const syncMatchStatsToCloud = useCallback(
    (res: MultiplayerMatchResult, localUid: string) => {
      const signedInUid = mpUserRef.current?.uid ?? null;
      if (!signedInUid) return;
      const me = res.players.find((p) => p.uid === localUid);
      if (!me) return;
      void recordMatchStatsToFirestore(signedInUid, {
        coins: me.coinsEarned,
        totalHugs: me.hugs,
        gehleeHugs: me.gehleeHugs,
        wins: me.won ? 1 : 0,
        matchesPlayed: 1,
        // In donut mode `bonks` carries dama-king promotions, not Jeo bonks —
        // keep those out of the Jeo Bonks leaderboard metric.
        bonksLanded: res.mode === 'dowee_donut' ? 0 : me.bonks,
        tagsMade: me.tags,
        pizzaDeliveries: res.mode === 'pasa_picha' ? me.hugs : 0,
        donutCaptures: res.mode === 'dowee_donut' ? me.tags : 0,
        donutKings: res.mode === 'dowee_donut' ? me.bonks : 0,
      })
        .then((prof) => {
          if (prof) setCloudProfile(prof);
        })
        .catch(() => { });
    },
    [],
  );

  const saveBestRecord = useCallback(
    (
      summary: RoundStatsSummary,
    ): { isNewBest: boolean; newlyUnlockedBadges: AchievementTier[] } => {
      const {
        difficulty: diff,
        elapsedSec,
        huggedCount,
        gehleeHugged,
        jeoHits,
        stars,
        comboHugs,
        powerupsCollected,
        coinsEarned,
      } = summary;

      const prevProfile = playerProfileRef.current;
      const nextProfile: PlayerProfile = {
        ...prevProfile,
        coins: Math.max(0, prevProfile.coins + Math.max(0, coinsEarned)),
      };
      playerProfileRef.current = nextProfile;
      setPlayerProfile(nextProfile);
      savePlayerProfile(nextProfile);

      const won = elapsedSec !== null;
      const spRankStars = getStarsForHugRound(won, stars);
      if (spRankStars > 0) {
        awardStars(spRankStars);
      }

      const prevStats = careerStatsRef.current;
      const nextStats: CareerStats = {
        ...prevStats,
        totalHugs: prevStats.totalHugs + huggedCount,
        gehleeHugs: prevStats.gehleeHugs + (gehleeHugged ? 1 : 0),
        gamesPlayed: prevStats.gamesPlayed + 1,
        gamesWon: prevStats.gamesWon + (won ? 1 : 0),
        dodgerWins: prevStats.dodgerWins + (won && jeoHits === 0 ? 1 : 0),
        threeStarWins: prevStats.threeStarWins + (won && stars >= 3 ? 1 : 0),
        comboHugs: prevStats.comboHugs + comboHugs,
        powerupsCollected: prevStats.powerupsCollected + powerupsCollected,
        totalStarsEarned: prevStats.totalStarsEarned + spRankStars,
      };
      persistCareerStats(nextStats);

      // Sync single-player stats to Firestore (if signed in)
      const signedInUid = mpUserRef.current?.uid ?? null;
      if (signedInUid) {
        void recordMatchStatsToFirestore(signedInUid, {
          coins: Math.max(0, coinsEarned),
          totalHugs: huggedCount,
          gehleeHugs: gehleeHugged ? 1 : 0,
          wins: won ? 1 : 0,
          matchesPlayed: 1,
          bonksLanded: jeoHits,
          tagsMade: 0,
          pizzaDeliveries: 0,
          donutCaptures: 0,
          donutKings: 0,
        }).catch(() => { });
      }

      const newlyUnlockedBadges: AchievementTier[] = [];
      for (const track of ACHIEVEMENT_TRACKS) {
        const beforeVal = getTrackStatValue(prevStats, track);
        const afterVal = getTrackStatValue(nextStats, track);
        for (const tier of track.tiers) {
          if (beforeVal < tier.threshold && afterVal >= tier.threshold) {
            newlyUnlockedBadges.push(tier);
          }
        }
      }

      const current = bestRecordsRef.current;
      const prev = current[diff];
      let isNewBest = false;

      let nextElapsed = prev.bestElapsedSec;
      if (elapsedSec !== null) {
        if (prev.bestElapsedSec === null || elapsedSec < prev.bestElapsedSec) {
          nextElapsed = elapsedSec;
          isNewBest = true;
        }
      }
      const nextHugs = Math.max(prev.bestHugs, huggedCount);

      if (nextElapsed !== prev.bestElapsedSec || nextHugs !== prev.bestHugs) {
        const updated: BestRecordsMap = {
          ...current,
          [diff]: { bestElapsedSec: nextElapsed, bestHugs: nextHugs },
        };
        bestRecordsRef.current = updated;
        setBestRecords(updated);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // ignore storage quota errors
        }
      }
      return { isNewBest, newlyUnlockedBadges };
    },
    [awardStars, persistCareerStats],
  );

  // Initialize Canvas 2D GameEngine
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const engine = new GameEngine(canvas, {
      onHudChange: (snapshot) => setHud(snapshot),
      onFinish: (gameResult) => setResult(gameResult),
      getBestRecords: () => bestRecordsRef.current,
      saveBestRecord,
      getEquippedSkins: () => skinInventoryRef.current.equippedByHousemate,
      getPlayerCustomAvatar: () => resolveCustomAvatar(hugAvatarIdRef.current),
    });
    engineRef.current = engine;

    const handleResize = () => {
      const rect = stage.getBoundingClientRect();
      const mode = touchControlsModeRef.current;
      const hasTouch = touchActivityRef.current || detectTouchClient();
      const useTouch =
        mode === 'on'
          ? true
          : mode === 'off'
            ? false
            : hasTouch || isTabletOrCompactViewport(rect.width, rect.height);
      setShowTouchPad(useTouch);
      engine.resize(rect.width, rect.height, useTouch);
    };

    const onTouchActivity = () => {
      if (!touchActivityRef.current) {
        touchActivityRef.current = true;
        handleResize();
      }
    };

    const onPointerActivity = (e: PointerEvent) => {
      if (e.pointerType === 'touch' && !touchActivityRef.current) {
        touchActivityRef.current = true;
        handleResize();
      }
    };

    handleResize();
    const observer = new ResizeObserver(handleResize);
    observer.observe(stage);
    window.addEventListener('touchstart', onTouchActivity, { passive: true, capture: true });
    window.addEventListener('pointerdown', onPointerActivity, { passive: true, capture: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('touchstart', onTouchActivity, true);
      window.removeEventListener('pointerdown', onPointerActivity, true);
      engine.destroy();
      engineRef.current = null;
    };
  }, [saveBestRecord]);

  const handleChangeTouchControlsMode = useCallback((mode: TouchControlsMode) => {
    touchControlsModeRef.current = mode;
    setTouchControlsMode(mode);
    try {
      window.localStorage.setItem(TOUCH_MODE_STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }
    const stage = stageRef.current;
    const engine = engineRef.current;
    if (stage && engine) {
      const rect = stage.getBoundingClientRect();
      const hasTouch = touchActivityRef.current || detectTouchClient();
      const useTouch =
        mode === 'on'
          ? true
          : mode === 'off'
            ? false
            : hasTouch || isTabletOrCompactViewport(rect.width, rect.height);
      setShowTouchPad(useTouch);
      engine.resize(rect.width, rect.height, useTouch);
    }
  }, []);

  // Initialize Socket.IO MultiplayerClient, LocalMultiplayerRunner & Firebase Auth subscription
  useEffect(() => {
    const showToast = (msg: string) => {
      setMpErrorToast(msg);
      if (mpToastTimerRef.current !== null) {
        window.clearTimeout(mpToastTimerRef.current);
      }
      mpToastTimerRef.current = window.setTimeout(() => {
        setMpErrorToast(null);
      }, 3600);
    };

    const client = new MultiplayerClient({
      onConnectionChange: (connected, err) => {
        setMpConnected(connected);
        if (err) showToast(err);
      },
      onRoomsList: (rooms) => setOnlineRooms(rooms),
      onRoomState: (snap) => {
        setOnlineSnapshot(snap);
        if (!snap || snap.status !== 'ended') {
          setOnlineMatchResult(null);
        }
      },
      onChatSync: (messages) => setOnlineChatMessages(messages),
      onMatchEnded: (res) => {
        setOnlineMatchResult(res);
        const signedInUid = mpUserRef.current?.uid ?? null;
        const activeUid = signedInUid ?? guestUid;
        const me = res.players.find((p) => p.uid === activeUid);
        if (!me) return;

        applyActivityStats(res, activeUid, true);
        syncMatchStatsToCloud(res, activeUid);
      },
      onErrorToast: (msg) => showToast(msg),
      onPromptChange: (prompt, roomLabel) => {
        setOnlinePrompt(prompt);
        setOnlineRoomLabel(roomLabel);
      },
    });
    mpClientRef.current = client;
    client.setCameraFollow(loadPpCameraFollow());

    // Fetch Wi-Fi LAN URLs from server for wireless phone/tablet play
    fetch('/api/network-info')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { lanUrls?: string[] } | null) => {
        if (Array.isArray(data?.lanUrls)) setLanUrls(data.lanUrls);
      })
      .catch(() => { });

    // Connect right away as Guest so Same-Wi-Fi LAN devices don't need Google login
    client.connectGuest(guestUid, playerProfileRef.current.name || 'Housemate');

    const unsubAuth = subscribeToAuth(async (user) => {
      mpUserRef.current = user;
      setMpUser(user);
      setAuthError(null);
      if (!user) {
        setCloudProfile(null);
        client.connectGuest(guestUid, playerProfileRef.current.name || 'Housemate');
        return;
      }

      try {
        const profile = await ensureCloudPlayerProfile(user, {
          displayName: playerProfileRef.current.name || user.displayName || 'Housemate',
          coins: playerProfileRef.current.coins,
          totalHugs: careerStatsRef.current.totalHugs,
          gehleeHugs: careerStatsRef.current.gehleeHugs,
          wins: careerStatsRef.current.mpWins,
          matchesPlayed: careerStatsRef.current.mpMatchesPlayed,
          pizzaDeliveries: careerStatsRef.current.pasaPichaDeliveries,
          donutCaptures: careerStatsRef.current.donutCaptures,
          donutKings: careerStatsRef.current.donutKings,
          tagsMade: careerStatsRef.current.tagTagsMade,
          equippedSkins: skinInventoryRef.current.equippedByHousemate,
          customInventory: customInventoryRef.current,
        });
        setCloudProfile(profile);

        // Adopt cloud-ahead values into local state (covers guest→cloud merge & cross-device sync)
        const cs = careerStatsRef.current;
        const nextStats: CareerStats = { ...cs };
        let statsDirty = false;
        if (profile.totalHugs > cs.totalHugs) {
          nextStats.totalHugs = profile.totalHugs;
          statsDirty = true;
        }
        if (profile.gehleeHugs > cs.gehleeHugs) {
          nextStats.gehleeHugs = profile.gehleeHugs;
          statsDirty = true;
        }
        if (profile.wins > cs.mpWins) {
          nextStats.mpWins = profile.wins;
          statsDirty = true;
        }
        if (profile.matchesPlayed > cs.mpMatchesPlayed) {
          nextStats.mpMatchesPlayed = profile.matchesPlayed;
          statsDirty = true;
        }
        if (statsDirty) persistCareerStats(nextStats);

        const pp = playerProfileRef.current;
        if (profile.coins > pp.coins) {
          const nextProfile: PlayerProfile = { ...pp, coins: profile.coins };
          playerProfileRef.current = nextProfile;
          setPlayerProfile(nextProfile);
          savePlayerProfile(nextProfile);
        }

        if (profile.customCharacters) {
          const cloudInv = profile.customCharacters;
          const localInv = customInventoryRef.current;
          const cloudIds = new Set(cloudInv.characters.map((c) => c.id));
          const mergedChars = [
            ...cloudInv.characters,
            ...localInv.characters.filter((c) => !cloudIds.has(c.id)),
          ];
          const mergedInv: CustomCharacterInventory = {
            unlockedSlots: Math.max(cloudInv.unlockedSlots, localInv.unlockedSlots, mergedChars.length),
            characters: mergedChars,
            activeCustomId:
              cloudInv.activeCustomId && mergedChars.some((c) => c.id === cloudInv.activeCustomId)
                ? cloudInv.activeCustomId
                : localInv.activeCustomId && mergedChars.some((c) => c.id === localInv.activeCustomId)
                  ? localInv.activeCustomId
                  : mergedChars[0]?.id ?? null,
          };
          const invChanged =
            mergedInv.characters.length !== localInv.characters.length ||
            mergedInv.unlockedSlots !== localInv.unlockedSlots ||
            mergedInv.activeCustomId !== localInv.activeCustomId;
          if (invChanged) {
            customInventoryRef.current = mergedInv;
            setCustomInventory(mergedInv);
            saveCustomCharacterInventory(mergedInv);
            if (
              mergedInv.activeCustomId &&
              isCustomCharacterId(hugAvatarIdRef.current) &&
              !mergedInv.characters.some((c) => c.id === hugAvatarIdRef.current)
            ) {
              hugAvatarIdRef.current = mergedInv.activeCustomId;
              setHugAvatarId(mergedInv.activeCustomId);
            }
          }
        }
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Unable to sync profile');
      }

      try {
        await client.connect(user);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to connect to multiplayer server');
      }
    });

    return () => {
      if (mpToastTimerRef.current !== null) {
        window.clearTimeout(mpToastTimerRef.current);
      }
      unsubAuth();
      client.disconnect();
      mpClientRef.current = null;
    };
  }, [applyActivityStats, guestUid, syncMatchStatsToCloud]);

  const roomSnapshot = onlineSnapshot;
  const chatMessages = onlineChatMessages;
  const matchResult = onlineMatchResult;
  const nearestPrompt = onlinePrompt;
  const currentRoomLabel = onlineRoomLabel;
  const publicRooms = onlineRooms;
  const mpLocalUid = mpUser?.uid || guestUid;

  const inMultiplayerMatch = Boolean(
    roomSnapshot && (roomSnapshot.status === 'playing' || roomSnapshot.status === 'ended'),
  );
  inMultiplayerMatchRef.current = inMultiplayerMatch;

  // Attach/detach dedicated multiplayer canvas while in live MP game/scoreboard
  useEffect(() => {
    const client = mpClientRef.current;
    const canvas = mpCanvasRef.current;
    const stage = stageRef.current;
    if (!inMultiplayerMatch || !canvas || !stage || !client) {
      client?.detachCanvas();
      return;
    }

    engineRef.current?.clearInputs();
    const syncSize = () => {
      const rect = stage.getBoundingClientRect();
      client.resize(rect.width, rect.height);
    };
    const rect = stage.getBoundingClientRect();
    client.attachCanvas(canvas, rect.width, rect.height);
    const observer = new ResizeObserver(syncSize);
    observer.observe(stage);

    return () => {
      observer.disconnect();
      client.detachCanvas();
    };
  }, [inMultiplayerMatch]);

  const inSingleMiniMatch = Boolean(singleMiniSnapshot);
  inSingleMiniRef.current = inSingleMiniMatch;

  // Initialize LocalMiniGameRunner once
  useEffect(() => {
    let toastTimer: number | null = null;
    const runner = new LocalMiniGameRunner({
      onState: (snap) => setSingleMiniSnapshot(snap),
      onEnded: (res) => {
        setSingleMiniResult(res);
        applyActivityStats(res, runner.getLocalUid(), false);
        syncMatchStatsToCloud(res, runner.getLocalUid());
      },
      onToast: (msg) => {
        setMpErrorToast(msg);
        if (toastTimer !== null) window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => {
          setMpErrorToast(null);
          toastTimer = null;
        }, 3200);
      },
    });
    localMiniRef.current = runner;
    runner.setCameraFollow(loadPpCameraFollow());
    return () => {
      if (toastTimer !== null) window.clearTimeout(toastTimer);
      runner.detachCanvas();
      localMiniRef.current = null;
    };
  }, [applyActivityStats, syncMatchStatsToCloud]);

  // Attach/detach dedicated canvas while in Single Player Activity Game
  useEffect(() => {
    const runner = localMiniRef.current;
    const canvas = singleMiniCanvasRef.current;
    const stage = stageRef.current;
    if (!inSingleMiniMatch || !runner || !canvas || !stage) {
      runner?.detachCanvas();
      return;
    }
    engineRef.current?.clearInputs();
    const syncSize = () => {
      const rect = stage.getBoundingClientRect();
      runner.resize(rect.width, rect.height);
    };
    const rect = stage.getBoundingClientRect();
    runner.attachCanvas(canvas, rect.width, rect.height);
    const observer = new ResizeObserver(syncSize);
    observer.observe(stage);
    return () => {
      observer.disconnect();
      runner.detachCanvas();
    };
  }, [inSingleMiniMatch]);

  const inSingleTagMatch = Boolean(singleTagSnapshot);
  inSingleTagRef.current = inSingleTagMatch;

  // Initialize LocalTagRunner once
  useEffect(() => {
    const runner = new LocalTagRunner({
      onState: (snap) => setSingleTagSnapshot(snap),
      onEnded: (res) => {
        setSingleTagResult(res);
        applyActivityStats(res, LOCAL_TAG_UID, false);
        syncMatchStatsToCloud(res, LOCAL_TAG_UID);
      },
      onRoomLabel: (label) => setSingleTagRoomLabel(label),
    });
    localTagRef.current = runner;
    return () => {
      runner.detachCanvas();
      localTagRef.current = null;
    };
  }, [applyActivityStats, syncMatchStatsToCloud]);

  // Attach/detach dedicated canvas while in Single Player Tag / Habulan
  useEffect(() => {
    const runner = localTagRef.current;
    const canvas = singleTagCanvasRef.current;
    const stage = stageRef.current;
    if (!inSingleTagMatch || !runner || !canvas || !stage) {
      runner?.detachCanvas();
      return;
    }
    engineRef.current?.clearInputs();
    const syncSize = () => {
      const rect = stage.getBoundingClientRect();
      runner.resize(rect.width, rect.height);
    };
    const rect = stage.getBoundingClientRect();
    runner.attachCanvas(canvas, rect.width, rect.height);
    const observer = new ResizeObserver(syncSize);
    observer.observe(stage);
    return () => {
      observer.disconnect();
      runner.detachCanvas();
    };
  }, [inSingleTagMatch]);

  // Keyboard & window-blur listeners (routes to SP engine, MP client, or Solo Activity runner)
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      return Boolean(el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable));
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;

      if (inSingleMiniRef.current) {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
          e.preventDefault();
        }
        localMiniRef.current?.setKey(e.code, true);
        return;
      }

      if (inSingleTagRef.current) {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
          e.preventDefault();
        }
        if ((e.code === 'Space' || e.code === 'KeyE') && !e.repeat) {
          localTagRef.current?.triggerTagAction();
        }
        if (e.code === 'KeyQ' && !e.repeat) {
          localTagRef.current?.triggerSpecial('jeo_clean');
        }
        if (e.code === 'KeyG' && !e.repeat) {
          localTagRef.current?.triggerSpecial('gehlee_voice');
        }
        localTagRef.current?.setKey(e.code, true);
        return;
      }

      if (inMultiplayerMatchRef.current) {
        const activeMp = mpClientRef.current;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
          e.preventDefault();
        }
        if ((e.code === 'Space' || e.code === 'KeyE') && !e.repeat) {
          activeMp?.triggerAction();
        }
        if (e.code === 'KeyF' && !e.repeat) {
          activeMp?.triggerPush();
        }
        if (e.code === 'KeyQ' && !e.repeat) {
          activeMp?.triggerSpecial('jeo_clean');
        }
        if (e.code === 'KeyG' && !e.repeat) {
          activeMp?.triggerSpecial('gehlee_voice');
        }
        activeMp?.setKey(e.code, true);
        return;
      }

      const engine = engineRef.current;
      if (!engine) return;
      const phase = engine.getPhase();

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        if (phase === 'PLAYING') {
          e.preventDefault();
        }
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (phase === 'PLAYING') {
          engine.pause();
          return;
        }
        if (phase === 'PAUSED') {
          engine.resume();
          return;
        }
      }

      if (phase === 'PLAYING') {
        if ((e.code === 'Space' || e.code === 'KeyE') && !e.repeat) {
          engine.triggerHug();
        }
        engine.setKey(e.code, true);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (inSingleMiniRef.current) {
        localMiniRef.current?.setKey(e.code, false);
        return;
      }
      if (inSingleTagRef.current) {
        localTagRef.current?.setKey(e.code, false);
        return;
      }
      if (inMultiplayerMatchRef.current) {
        mpClientRef.current?.setKey(e.code, false);
        return;
      }
      engineRef.current?.setKey(e.code, false);
    };

    const onBlur = () => {
      engineRef.current?.clearInputs();
      mpClientRef.current?.clearInputs();
      localMiniRef.current?.clearInputs();
      localTagRef.current?.clearInputs();
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Gamepad (PS/Xbox/etc.) polling loop
  useEffect(() => {
    const manager = new GamepadManager({
      onMove: (x, y) => {
        if (inSingleTagRef.current) localTagRef.current?.setJoystick(x, y);
        else if (inSingleMiniRef.current) localMiniRef.current?.setJoystick(x, y);
        else if (inMultiplayerMatchRef.current) {
          mpClientRef.current?.setJoystick(x, y);
        } else engineRef.current?.setJoystick(x, y);
      },
      onSprint: (held) => {
        if (inSingleTagRef.current) localTagRef.current?.setSprintTouch(held);
        else if (inSingleMiniRef.current) localMiniRef.current?.setSprintTouch(held);
        else if (inMultiplayerMatchRef.current) {
          mpClientRef.current?.setSprintTouch(held);
        } else engineRef.current?.setSprintTouch(held);
      },
      onHug: () => {
        if (inSingleTagRef.current) localTagRef.current?.triggerTagAction();
        else if (inMultiplayerMatchRef.current) {
          mpClientRef.current?.triggerAction();
        } else engineRef.current?.triggerHug();
      },
      onPause: () => {
        if (inMultiplayerMatchRef.current || inSingleTagRef.current || inSingleMiniRef.current) return;
        const engine = engineRef.current;
        if (!engine) return;
        const phase = engine.getPhase();
        if (phase === 'PLAYING') engine.pause();
        else if (phase === 'PAUSED') engine.resume();
      },
      onConnectedChange: (connected) => setGamepadConnected(connected),
    });
    manager.start();

    const reloadBindings = () => manager.reloadBindings();
    window.addEventListener(GAMEPAD_BINDINGS_CHANGED_EVENT, reloadBindings);
    window.addEventListener('storage', reloadBindings);

    return () => {
      window.removeEventListener(GAMEPAD_BINDINGS_CHANGED_EVENT, reloadBindings);
      window.removeEventListener('storage', reloadBindings);
      manager.stop();
      engineRef.current?.setJoystick(0, 0);
      engineRef.current?.setSprintTouch(false);
    };
  }, []);

  const handleSelectDifficulty = useCallback((id: DifficultyId) => {
    sound.playClick();
    setDifficulty(id);
    engineRef.current?.setDifficulty(id);
  }, []);

  const handleStart = useCallback(() => {
    if (isTouchClient && (!isFullscreenActive() || window.innerHeight > window.innerWidth)) {
      void enterFullscreenLandscape();
    }
    setResult(null);
    engineRef.current?.startGame(difficulty);
  }, [difficulty, isTouchClient]);

  const handleToggleMute = useCallback(() => {
    setMuted(sound.toggleMute());
  }, []);

  const handleTogglePpCamera = useCallback(() => {
    sound.playClick();
    setPpCameraFollow((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(PP_CAMERA_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      localMiniRef.current?.setCameraFollow(next);
      mpClientRef.current?.setCameraFollow(next);
      return next;
    });
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.pause();
  }, []);

  const handleResume = useCallback(() => {
    engineRef.current?.resume();
  }, []);

  const handleMainMenu = useCallback(() => {
    setResult(null);
    setMenuView('menu');
    engineRef.current?.returnToMenu();
  }, []);

  const handleJoystick = useCallback((dx: number, dy: number) => {
    engineRef.current?.setJoystick(dx, dy);
  }, []);

  const handleSprintChange = useCallback((held: boolean) => {
    engineRef.current?.setSprintTouch(held);
  }, []);

  const handleHug = useCallback(() => {
    engineRef.current?.triggerHug();
  }, []);

  const handleClickMultiplayer = useCallback(() => {
    sound.playClick();
    setShowMultiplayer(true);
  }, []);

  const handleRefreshRooms = useCallback(() => {
    mpClientRef.current?.requestRooms();
  }, []);

  const handleGoogleSignIn = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithGooglePopup();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOutFirebase();
    setShowMultiplayer(false);
  }, []);

  const handleSaveProfile = useCallback(
    async (patch: { displayName: string; favoriteCharacter: string }) => {
      const cleanedName = patch.displayName.trim().slice(0, 24) || 'Housemate';
      const cleanedChar = patch.favoriteCharacter || 'ronnie';
      setFavoriteCharacter(cleanedChar);
      saveFavoriteCharacter(cleanedChar);

      const nextLocal: PlayerProfile = {
        ...playerProfileRef.current,
        name: cleanedName.slice(0, 18),
      };
      playerProfileRef.current = nextLocal;
      setPlayerProfile(nextLocal);
      savePlayerProfile(nextLocal);

      const user = mpUserRef.current;
      if (!user) return;
      const updated = await updateCloudPlayerProfile(user.uid, {
        displayName: cleanedName,
        favoriteCharacter: cleanedChar,
      });
      setCloudProfile(updated);
      try {
        const idToken = await user.getIdToken();
        void fetch('/api/profile', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            displayName: cleanedName,
            favoriteCharacter: cleanedChar,
            equippedSkins: updated.equippedSkins ?? {},
          }),
        }).catch(() => { });
      } catch {
        // optional live-standings sync
      }
    },
    [],
  );

  const inSession = hud.phase !== 'TITLE_MENU';
  const showNamePrompt = mobileUnlocked && loadingDone && !playerProfile.name;
  const resolvedFavoriteChar = isCustomCharacterId(favoriteCharacter)
    ? favoriteCharacter
    : cloudProfile?.favoriteCharacter || favoriteCharacter;

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className="w-screen h-dvh overflow-hidden flex flex-col bg-[#221710] select-none"
    >
      {/* Mobile Fullscreen Landscape Gate */}
      {isTouchClient && !mobileUnlocked && (
        <MobileFullscreenGate
          isPortrait={isPortrait}
          onUnlocked={() => setMobileUnlocked(true)}
        />
      )}

      {/* Fullscreen Animated Loading Screen */}
      {mobileUnlocked && !loadingDone && (
        <LoadingScreen
          equippedSkins={skinInventory.equippedByHousemate}
          onComplete={() => setLoadingDone(true)}
        />
      )}

      {/* First-Time Player Name Prompt */}
      {showNamePrompt && (
        <NamePromptModal onSubmitName={handleUpdatePlayerName} />
      )}

      {/* Full-viewport Game Stage (no top brown bar, no bottom footer bar) */}
      <main ref={stageRef} className="relative flex-1 min-h-0 w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          className="block w-full h-full"
          aria-label="Hug a Housemate play arena"
        />

        {/* Dedicated Multiplayer 2.5D Canvas */}
        {inMultiplayerMatch && (
          <canvas
            ref={mpCanvasRef}
            onPointerDown={(e) => {
              const activeMp = mpClientRef.current;
              if (
                roomSnapshot?.mode === 'pasa_picha' &&
                e.pointerType === 'mouse' &&
                e.button === 0
              ) {
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // Ignore pointer capture errors
                }
                activeMp?.setSprintTouch(true);
                return;
              }
              activeMp?.handleMiniGameTap(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              if (roomSnapshot?.mode === 'pasa_picha' && e.pointerType === 'mouse') {
                mpClientRef.current?.setSprintTouch(false);
              }
            }}
            onPointerCancel={(e) => {
              if (roomSnapshot?.mode === 'pasa_picha' && e.pointerType === 'mouse') {
                mpClientRef.current?.setSprintTouch(false);
              }
            }}
            onPointerLeave={(e) => {
              if (roomSnapshot?.mode === 'pasa_picha' && e.pointerType === 'mouse') {
                mpClientRef.current?.setSprintTouch(false);
              }
            }}
            className="absolute inset-0 z-20 block w-full h-full touch-none"
            aria-label="Multiplayer PBB House arena"
          />
        )}

        {/* Dedicated Single Player Activity Game Canvas */}
        {inSingleMiniMatch && (
          <canvas
            ref={singleMiniCanvasRef}
            onPointerDown={(e) => {
              if (
                singleMiniSnapshot?.mode === 'pasa_picha' &&
                e.pointerType === 'mouse' &&
                e.button === 0
              ) {
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // Ignore pointer capture errors
                }
                localMiniRef.current?.setSprintTouch(true);
                return;
              }
              localMiniRef.current?.handleTap(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              if (singleMiniSnapshot?.mode === 'pasa_picha' && e.pointerType === 'mouse') {
                localMiniRef.current?.setSprintTouch(false);
              }
            }}
            onPointerCancel={(e) => {
              if (singleMiniSnapshot?.mode === 'pasa_picha' && e.pointerType === 'mouse') {
                localMiniRef.current?.setSprintTouch(false);
              }
            }}
            onPointerLeave={(e) => {
              if (singleMiniSnapshot?.mode === 'pasa_picha' && e.pointerType === 'mouse') {
                localMiniRef.current?.setSprintTouch(false);
              }
            }}
            className="absolute inset-0 z-20 block w-full h-full touch-none"
            aria-label="Single player activity arena"
          />
        )}

        {/* Dedicated Single Player Tag / Habulan Canvas */}
        {inSingleTagMatch && (
          <canvas
            ref={singleTagCanvasRef}
            className="absolute inset-0 z-20 block w-full h-full touch-none"
            aria-label="Single player habulan arena"
          />
        )}

        {/* Single Player Tag / Habulan HUD & Scoreboard */}
        {inSingleTagMatch && singleTagSnapshot && (
          <MultiplayerGameOverlay
            snapshot={singleTagSnapshot}
            localUid={LOCAL_TAG_UID}
            currentRoomLabel={singleTagRoomLabel}
            nearestPrompt={null}
            chatMessages={[]}
            matchResult={singleTagResult}
            showTouchPad={showTouchPad}
            equippedSkins={skinInventory.equippedByHousemate}
            customCharacters={customInventory.characters}
            muted={muted}
            isSinglePlayer={true}
            onToggleMute={handleToggleMute}
            onAction={() => localTagRef.current?.triggerTagAction()}
            onPush={() => { }}
            onTriggerSpecial={(kind) => localTagRef.current?.triggerSpecial(kind)}
            onJoystick={(dx, dy) => localTagRef.current?.setJoystick(dx, dy)}
            onSprintChange={(held) => localTagRef.current?.setSprintTouch(held)}
            onSendChat={() => { }}
            onToggleActivityEvent={() => { }}
            onSelectCharacter={() => { }}
            onReturnToLobby={() => {
              localTagRef.current?.stop();
              setSingleTagResult(null);
            }}
            onStartAgain={() => {
              setSingleTagResult(null);
              localTagRef.current?.restart();
            }}
            onLeaveRoom={() => {
              localTagRef.current?.stop();
              setSingleTagResult(null);
            }}
          />
        )}

        {/* Single Player Activity Game HUD & Scoreboard */}
        {inSingleMiniMatch && singleMiniSnapshot && (
          <MiniGameOverlay
            snapshot={singleMiniSnapshot}
            localUid={localMiniRef.current?.getLocalUid() ?? 'local-solo-player'}
            chatMessages={[]}
            matchResult={singleMiniResult}
            equippedSkins={skinInventory.equippedByHousemate}
            customCharacters={customInventory.characters}
            muted={muted}
            isSinglePlayer={true}
            showTouchPad={showTouchPad}
            cameraFollow={ppCameraFollow}
            onToggleMute={handleToggleMute}
            onToggleCameraFollow={handleTogglePpCamera}
            donutFlipped={
              singleDonutFlipOverride !== null
                ? singleDonutFlipOverride
                : (localMiniRef.current?.getEffectiveDonutFlipped() ?? false)
            }
            onToggleDonutFlip={() => {
              const flipped = localMiniRef.current?.toggleDonutFlip() ?? false;
              setSingleDonutFlipOverride(flipped);
            }}
            onSwitchLine={(lineId) => localMiniRef.current?.switchLine(lineId)}
            onJoystick={(dx, dy) => localMiniRef.current?.setJoystick(dx, dy)}
            onSprintChange={(held) => localMiniRef.current?.setSprintTouch(held)}
            onSendChat={() => { }}
            onReturnToLobby={() => {
              setSingleMiniSnapshot(null);
              setSingleMiniResult(null);
              setSingleDonutFlipOverride(null);
              setShowSingleMiniModal(true);
            }}
            onStartAgain={() => {
              setSingleMiniResult(null);
              setSingleDonutFlipOverride(null);
              localMiniRef.current?.restart();
            }}
            onLeaveRoom={() => {
              setSingleMiniSnapshot(null);
              setSingleMiniResult(null);
              setSingleDonutFlipOverride(null);
            }}
          />
        )}

        {/* Multiplayer Live HUD, Chat & Scoreboard (Wireless Same-Wi-Fi LAN / Online Server) */}
        {inMultiplayerMatch &&
          roomSnapshot &&
          (() => {
            const activeMp = mpClientRef.current;
            if (roomSnapshot.mode === 'pasa_picha' || roomSnapshot.mode === 'dowee_donut') {
              return (
                <MiniGameOverlay
                  snapshot={roomSnapshot}
                  localUid={mpLocalUid}
                  chatMessages={chatMessages}
                  matchResult={matchResult}
                  equippedSkins={skinInventory.equippedByHousemate}
                  customCharacters={customInventory.characters}
                  muted={muted}
                  isSinglePlayer={false}
                  showTouchPad={showTouchPad}
                  cameraFollow={ppCameraFollow}
                  onToggleMute={handleToggleMute}
                  onToggleCameraFollow={handleTogglePpCamera}
                  donutFlipped={
                    donutFlipOverride !== null
                      ? donutFlipOverride
                      : Boolean(
                        roomSnapshot.doweeDonut?.strawberryRoster.some(
                          (r) => r.uid === mpLocalUid,
                        ) &&
                        !roomSnapshot.doweeDonut?.chocoRoster.some(
                          (r) => r.uid === mpLocalUid,
                        ),
                      )
                  }
                  onToggleDonutFlip={() => {
                    const flipped = activeMp?.toggleDonutFlip() ?? false;
                    setDonutFlipOverride(flipped);
                  }}
                  onSwitchLine={(lineId) => activeMp?.switchPasaPichaLine(lineId)}
                  onJoystick={(dx, dy) => activeMp?.setJoystick(dx, dy)}
                  onSprintChange={(held) => activeMp?.setSprintTouch(held)}
                  onSendChat={(text) => activeMp?.sendChat(text)}
                  onReturnToLobby={() => {
                    setDonutFlipOverride(null);
                    activeMp?.returnToLobby();
                  }}
                  onStartAgain={() => {
                    setDonutFlipOverride(null);
                    activeMp?.startMatch();
                  }}
                  onLeaveRoom={() => {
                    setDonutFlipOverride(null);
                    activeMp?.leaveRoom();
                    setOnlineMatchResult(null);
                  }}
                />
              );
            }
            return (
              <MultiplayerGameOverlay
                snapshot={roomSnapshot}
                localUid={mpLocalUid}
                currentRoomLabel={currentRoomLabel}
                nearestPrompt={nearestPrompt}
                chatMessages={chatMessages}
                matchResult={matchResult}
                showTouchPad={showTouchPad}
                equippedSkins={skinInventory.equippedByHousemate}
                customCharacters={customInventory.characters}
                isLocalMode={false}
                muted={muted}
                onToggleMute={handleToggleMute}
                onAction={() => activeMp?.triggerAction()}
                onPush={() => activeMp?.triggerPush()}
                onTriggerSpecial={(kind) => activeMp?.triggerSpecial(kind)}
                onJoystick={(dx, dy) => activeMp?.setJoystick(dx, dy)}
                onSprintChange={(held) => activeMp?.setSprintTouch(held)}
                onSendChat={(text) => activeMp?.sendChat(text)}
                onToggleActivityEvent={() => activeMp?.toggleActivityEvent()}
                onLaunchMiniGame={(mode) => {
                  setDonutFlipOverride(null);
                  activeMp?.launchMiniGame(mode);
                }}
                onSelectCharacter={(characterId) =>
                  activeMp?.selectCharacter(
                    characterId,
                    skinInventory.equippedByHousemate,
                    resolveCustomAvatar(characterId),
                  )
                }
                onReturnToLobby={() => activeMp?.returnToLobby()}
                onStartAgain={() => activeMp?.startMatch()}
                onLeaveRoom={() => {
                  activeMp?.leaveRoom();
                  setOnlineMatchResult(null);
                }}
              />
            );
          })()}

        {/* Floating HUD */}
        {!inMultiplayerMatch && !inSingleMiniMatch && !inSingleTagMatch && inSession && (
          <GameHud
            hud={hud}
            muted={muted}
            equippedSkins={skinInventory.equippedByHousemate}
            gamepadConnected={gamepadConnected}
            onToggleMute={handleToggleMute}
            onPause={handlePause}
          />
        )}

        {/* Floating combo callout */}
        {!inMultiplayerMatch && !inSingleMiniMatch && !inSingleTagMatch && hud.phase === 'PLAYING' && hud.comboBanner && (
          <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-20 animate-pop-in">
            <span className="font-display text-2xl sm:text-3xl font-bold text-[#E83663] title-stroke whitespace-nowrap">
              {hud.comboBanner}
            </span>
          </div>
        )}

        {/* Touch controls on mobile/tablet/touch devices */}
        {!inMultiplayerMatch && !inSingleMiniMatch && !inSingleTagMatch && hud.phase === 'PLAYING' && showTouchPad && (
          <TouchControls
            canHugNow={hud.canHugNow}
            onJoystick={handleJoystick}
            onSprintChange={handleSprintChange}
            onHug={handleHug}
          />
        )}

        {/* Menu Overlay */}
        {!inMultiplayerMatch && !inSingleMiniMatch && !inSingleTagMatch && hud.phase === 'TITLE_MENU' && mobileUnlocked && loadingDone && playerProfile.name && (
          <MenuOverlay
            menuView={menuView}
            playerName={playerProfile.name}
            difficulty={difficulty}
            bestRecords={bestRecords}
            careerStats={careerStats}
            rankState={rankState}
            equippedSkins={skinInventory.equippedByHousemate}
            customCharacters={customInventory.characters}
            hugAvatarId={hugAvatarId}
            unreadMailCount={
              allMailItems.filter((m) => !readMailIds.includes(m.id)).length
            }
            showNewbieInfoTip={showNewbieInfoTip}
            onDismissNewbieTip={() => {
              setShowNewbieInfoTip(false);
              try {
                window.localStorage.setItem('pbb-seen-info-tip-v1', '1');
              } catch {
                // ignore storage errors
              }
            }}
            onSetMenuView={(view) => {
              sound.playClick();
              setMenuView(view);
            }}
            onSelectDifficulty={handleSelectDifficulty}
            onSelectHugAvatar={handleSelectHugAvatar}
            onStart={handleStart}
            onStartSoloTag={(opts: Omit<LocalTagStartOptions, 'displayName' | 'equippedSkins'>) => {
              sound.playClick();
              if (isTouchClient && (!isFullscreenActive() || window.innerHeight > window.innerWidth)) {
                void enterFullscreenLandscape();
              }
              setSingleTagResult(null);
              setSingleTagRoomLabel('Living Area');
              localTagRef.current?.start({
                ...opts,
                customAvatar: resolveCustomAvatar(opts.characterId),
                displayName: playerProfile.name || 'You',
                equippedSkins: skinInventory.equippedByHousemate,
              });
            }}
            onStartMiniGame={(opts) => {
              sound.playClick();
              if (isTouchClient && (!isFullscreenActive() || window.innerHeight > window.innerWidth)) {
                void enterFullscreenLandscape();
              }
              setSingleMiniResult(null);
              setSingleDonutFlipOverride(null);
              localMiniRef.current?.start({
                ...opts,
                customAvatar: resolveCustomAvatar(opts.characterId),
                displayName: playerProfile.name || 'You',
                equippedSkins: skinInventory.equippedByHousemate,
              });
            }}
            onOpenProfile={() => {
              sound.playClick();
              setShowAchievements(true);
            }}
            onOpenInfo={(section = 'hug', castId) => {
              sound.playClick();
              setInfoSection(section);
              if (castId) setInfoCastId(castId);
              setShowNewbieInfoTip(false);
              try {
                window.localStorage.setItem('pbb-seen-info-tip-v1', '1');
              } catch {
                // ignore storage errors
              }
              setShowHowToPlay(true);
            }}
            onOpenShop={() => {
              sound.playClick();
              setShopInitialTab('all');
              setShowShop(true);
            }}
            onOpenLeaderboard={() => {
              sound.playClick();
              setShowLeaderboard(true);
            }}
            onOpenCustomize={() => {
              sound.playClick();
              setShowCustomization(true);
            }}
            onOpenMail={() => {
              sound.playClick();
              setShowMail(true);
            }}
            onClickMultiplayer={handleClickMultiplayer}
          />
        )}

        {hud.phase === 'PAUSED' && (
          <PauseOverlay
            onResume={handleResume}
            onRestart={handleStart}
            onMainMenu={handleMainMenu}
          />
        )}

        {(hud.phase === 'VICTORY' || hud.phase === 'TIME_UP') && result && (
          <ResultOverlay
            result={result}
            claimedBadgeIds={careerStats.claimedBadgeIds}
            equippedSkins={skinInventory.equippedByHousemate}
            onPlayAgain={handleStart}
            onMainMenu={handleMainMenu}
            onOpenAchievements={() => setShowAchievements(true)}
            onClaimUnlocked={() => handleStartConfessionClaim(result.newlyUnlockedBadges)}
          />
        )}

        <Suspense fallback={null}>
          {showAchievements && (
            <AchievementsModal
              open={showAchievements}
              playerName={playerProfile.name || 'Ronnie'}
              coins={playerProfile.coins}
              bestRecords={bestRecords}
              careerStats={careerStats}
              rankState={rankState}
              muted={muted}
              touchControlsMode={touchControlsMode}
              user={mpUser}
              authLoading={authLoading}
              authError={authError}
              cloudProfile={cloudProfile}
              equippedSkins={skinInventory.equippedByHousemate}
              customCharacters={customInventory.characters}
              favoriteCharacter={resolvedFavoriteChar}
              onToggleMute={handleToggleMute}
              onChangeTouchControlsMode={handleChangeTouchControlsMode}
              onGoogleSignIn={() => void handleGoogleSignIn()}
              onSignOut={() => void handleSignOut()}
              onSaveProfile={handleSaveProfile}
              onClaimRewards={handleStartConfessionClaim}
              onClose={() => setShowAchievements(false)}
            />
          )}

          {showCustomization && (
            <CustomizationModal
              open={showCustomization}
              coins={playerProfile.coins}
              inventory={customInventory}
              skinInventory={skinInventory}
              onClose={() => setShowCustomization(false)}
              onBuySlot={handleBuyCustomSlot}
              onSaveCharacter={handleSaveCustomCharacter}
              onSelectActiveCustom={handleSelectActiveCustom}
              onEquipSkin={handleEquipSkin}
              onOpenShop={(tab = 'all') => {
                setShowCustomization(false);
                setShopInitialTab(tab);
                setShowShop(true);
              }}
            />
          )}

          {confessionRewards.length > 0 && (
            <ConfessionRewardModal
              rewards={confessionRewards}
              playerName={playerProfile.name || 'Ronnie'}
              characterId={resolvedFavoriteChar}
              customAvatar={resolveCustomAvatar(resolvedFavoriteChar)}
              equippedSkins={skinInventory.equippedByHousemate}
              ronnieSkinId={skinInventory.equippedByHousemate.ronnie}
              onCompleteClaim={handleCompleteConfessionClaim}
            />
          )}
        </Suspense>

        <MailModal
          open={showMail}
          readIds={readMailIds}
          claimedRewardIds={[...claimedMailRewardIds, ...claimedBroadcastIds]}
          items={allMailItems}
          onClaimItem={claimMailItem}
          onMarkRead={(id) => {
            sound.playClick();
            claimMailReward(id);
            setReadMailIds((prev) => {
              if (prev.includes(id)) return prev;
              const next = [...prev, id];
              saveReadMailIds(next);
              return next;
            });
          }}
          onMarkAllRead={() => {
            sound.playClick();
            for (const m of allMailItems) {
              claimMailReward(m.id);
            }
            const allIds = allMailItems.map((m) => m.id);
            setReadMailIds(allIds);
            saveReadMailIds(allIds);
          }}
          onClose={() => setShowMail(false)}
        />

        <Suspense fallback={null}>
          <LeaderboardModal
            open={showLeaderboard}
            user={mpUser}
            localUid={mpLocalUid}
            authLoading={authLoading}
            cloudProfile={cloudProfile}
            localName={playerProfile.name || 'Housemate'}
            favoriteCharacter={resolvedFavoriteChar}
            equippedSkins={skinInventory.equippedByHousemate}
            customCharacters={customInventory.characters}
            onClose={() => setShowLeaderboard(false)}
            onOpenProfile={() => {
              sound.playClick();
              setShowLeaderboard(false);
              setShowAchievements(true);
            }}
            onGoogleSignIn={() => void handleGoogleSignIn()}
          />
        </Suspense>

        <HowToPlayModal
          open={showHowToPlay}
          jeoSkinId={skinInventory.equippedByHousemate.jeo}
          equippedSkins={skinInventory.equippedByHousemate}
          initialSection={infoSection}
          initialHousemateId={infoCastId}
          onClose={() => setShowHowToPlay(false)}
        />

        <ShopModal
          open={showShop}
          coins={playerProfile.coins}
          skinInventory={skinInventory}
          initialTab={shopInitialTab}
          onBuySkin={handleBuySkin}
          onClose={() => setShowShop(false)}
        />

        <HousematesInfoModal
          open={housematesModal.open}
          initialId={housematesModal.initialId}
          equippedSkins={skinInventory.equippedByHousemate}
          onClose={() => setHousematesModal((prev) => ({ ...prev, open: false }))}
        />

        <Suspense fallback={null}>
          {showMultiplayer && !inMultiplayerMatch && (
            <MultiplayerHubModal
              open={showMultiplayer && !inMultiplayerMatch}
              user={mpUser}
              localUid={mpLocalUid}
              authLoading={authLoading}
              authError={authError}
              cloudProfile={cloudProfile}
              localName={playerProfile.name || 'Housemate'}
              localCoins={playerProfile.coins}
              favoriteCharacter={resolvedFavoriteChar}
              rankStars={rankState.stars}
              equippedSkins={skinInventory.equippedByHousemate}
              customCharacters={customInventory.characters}
              sessionTransport="online"
              serverConnected={mpConnected}
              lanUrls={lanUrls}
              publicRooms={publicRooms}
              roomSnapshot={roomSnapshot}
              errorToast={mpErrorToast}
              maintenanceMessage={MULTIPLAYER_MAINTENANCE_MESSAGE}
              onClose={() => setShowMultiplayer(false)}
              onOpenProfile={() => {
                sound.playClick();
                setShowAchievements(true);
              }}
              onGoogleSignIn={() => void handleGoogleSignIn()}
              onRefreshRooms={handleRefreshRooms}
              onCreateRoom={(opts: {
                name: string;
                mode: MultiplayerMode;
                isPrivate: boolean;
                durationSec: number;
                maxPlayers: number;
                tagTargetPlayers?: number;
                tagChaserCount?: number;
                characterId: string;
                transport: 'local' | 'online';
              }) => {
                const displayName =
                  cloudProfile?.displayName || playerProfile.name || mpUser?.displayName || 'Housemate';
                const customAvatar = resolveCustomAvatar(opts.characterId);
                mpClientRef.current?.createRoom({
                  ...opts,
                  customAvatar,
                  displayName,
                  equippedSkins: skinInventory.equippedByHousemate,
                });
              }}
              onJoinRoom={(code, characterId) => {
                const displayName =
                  cloudProfile?.displayName || playerProfile.name || mpUser?.displayName || 'Housemate';
                const customAvatar = resolveCustomAvatar(characterId);
                mpClientRef.current?.joinRoom({
                  code,
                  characterId,
                  customAvatar,
                  displayName,
                  equippedSkins: skinInventory.equippedByHousemate,
                });
              }}
              onLeaveRoom={() => {
                mpClientRef.current?.leaveRoom();
              }}
              onSelectCharacter={(characterId) => {
                const customAvatar = resolveCustomAvatar(characterId);
                mpClientRef.current?.selectCharacter(
                  characterId,
                  skinInventory.equippedByHousemate,
                  customAvatar,
                );
              }}
              onUpdateRoomConfig={(patch) => {
                mpClientRef.current?.updateRoomConfig(patch);
              }}
              onToggleReady={() => {
                mpClientRef.current?.toggleReady();
              }}
              onStartMatch={() => {
                mpClientRef.current?.startMatch();
              }}
              onSwapTeam={() => {
                mpClientRef.current?.swapTeam();
              }}
              onSetTeam={(team) => {
                mpClientRef.current?.setTeam(team);
              }}
            />
          )}

          {showSingleMiniModal && !inSingleMiniMatch && !inSingleTagMatch && !inMultiplayerMatch && (
            <SingleMiniGameModal
              open={showSingleMiniModal && !inSingleMiniMatch && !inSingleTagMatch && !inMultiplayerMatch}
              initialMode={singleMiniInitialMode}
              equippedSkins={skinInventory.equippedByHousemate}
              customCharacters={customInventory.characters}
              onClose={() => setShowSingleMiniModal(false)}
              onStart={({
                mode,
                side,
                characterId,
              }: {
                mode: LocalMiniGameMode;
                side: LocalMiniGameSide;
                characterId: string;
              }) => {
                sound.playClick();
                setShowSingleMiniModal(false);
                setSingleMiniResult(null);
                setSingleDonutFlipOverride(null);
                localMiniRef.current?.start({
                  mode,
                  side,
                  characterId,
                  customAvatar: resolveCustomAvatar(characterId),
                  displayName: playerProfile.name || 'You',
                  equippedSkins: skinInventory.equippedByHousemate,
                });
              }}
            />
          )}
        </Suspense>

        <OfflineIndicator />
      </main>
    </div>
  );
}

export default App;
