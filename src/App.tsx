import { useCallback, useEffect, useRef, useState } from 'react';
import { AchievementsModal } from './components/AchievementsModal';
import { ConfessionRewardModal } from './components/ConfessionRewardModal';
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
  SettingsModal,
  ShopModal,
  type TouchControlsMode,
} from './components/IntroScreens';
import { MenuOverlay, type MenuView } from './components/MenuOverlay';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PauseOverlay, ResultOverlay } from './components/ResultOverlay';
import { TouchControls } from './components/TouchControls';
import {
  ACHIEVEMENT_TRACKS,
  DIFFICULTIES,
  getTrackStatValue,
  HOUSEMATE_PROFILES,
  PROFILE_STORAGE_KEY,
  SKINS_STORAGE_KEY,
  STATS_STORAGE_KEY,
  STORAGE_KEY,
} from './game/config';
import { GameEngine } from './game/engine';
import { GAMEPAD_BINDINGS_CHANGED_EVENT, GamepadManager } from './game/gamepad';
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
  const engineRef = useRef<GameEngine | null>(null);

  const [difficulty, setDifficulty] = useState<DifficultyId>('classic');
  const [hud, setHud] = useState<HudSnapshot>(() => initialHud('classic'));
  const [result, setResult] = useState<GameResult | null>(null);
  const [bestRecords, setBestRecords] = useState<BestRecordsMap>(() => loadBestRecords());
  const bestRecordsRef = useRef<BestRecordsMap>(bestRecords);
  const [careerStats, setCareerStats] = useState<CareerStats>(() => loadCareerStats());
  const careerStatsRef = useRef<CareerStats>(careerStats);

  const [playerProfile, setPlayerProfile] = useState<PlayerProfile>(() => loadPlayerProfile());
  const playerProfileRef = useRef<PlayerProfile>(playerProfile);
  const [skinInventory, setSkinInventory] = useState<SkinInventory>(() => loadSkinInventory());
  const skinInventoryRef = useRef<SkinInventory>(skinInventory);

  const [isTouchClient] = useState<boolean>(() => detectTouchClient());
  const [mobileUnlocked, setMobileUnlocked] = useState<boolean>(() => !detectTouchClient());
  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false,
  );
  const [loadingDone, setLoadingDone] = useState<boolean>(false);

  const [menuView, setMenuView] = useState<MenuView>('menu');
  const [showAchievements, setShowAchievements] = useState<boolean>(false);
  const [housematesModal, setHousematesModal] = useState<{ open: boolean; initialId: string }>({
    open: false,
    initialId: 'gehlee',
  });
  const [showHowToPlay, setShowHowToPlay] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [showShop, setShowShop] = useState<boolean>(false);
  const [mpNotice, setMpNotice] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(() => sound.isMuted());
  const [touchControlsMode, setTouchControlsMode] = useState<TouchControlsMode>(() => loadTouchControlsMode());
  const touchControlsModeRef = useRef<TouchControlsMode>(touchControlsMode);
  const touchActivityRef = useRef<boolean>(false);
  const [showTouchPad, setShowTouchPad] = useState<boolean>(false);
  const [gamepadConnected, setGamepadConnected] = useState<boolean>(false);
  const [confessionRewards, setConfessionRewards] = useState<AchievementTier[]>([]);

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
      equippedByHousemate: {
        ...currentInv.equippedByHousemate,
        [skin.housemateId]: skin.id,
      },
    };
    skinInventoryRef.current = nextInv;
    setSkinInventory(nextInv);
    saveSkinInventory(nextInv);
    engineRef.current?.syncEquippedSkins(nextInv.equippedByHousemate);
    sound.playPickup();
  }, []);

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
    sound.playClick();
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
      };
      careerStatsRef.current = nextStats;
      setCareerStats(nextStats);
      try {
        localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(nextStats));
      } catch {
        // ignore storage quota errors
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
    [],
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

  // Keyboard & window-blur listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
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
      engineRef.current?.setKey(e.code, false);
    };

    const onBlur = () => {
      engineRef.current?.clearInputs();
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
      onMove: (x, y) => engineRef.current?.setJoystick(x, y),
      onSprint: (held) => engineRef.current?.setSprintTouch(held),
      onHug: () => engineRef.current?.triggerHug(),
      onPause: () => {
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
    setMpNotice(true);
    window.setTimeout(() => setMpNotice(false), 2400);
  }, []);

  const inSession = hud.phase !== 'TITLE_MENU';
  const showNamePrompt = mobileUnlocked && loadingDone && !playerProfile.name;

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

        {/* Floating HUD */}
        {inSession && (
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
        {hud.phase === 'PLAYING' && hud.comboBanner && (
          <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-20 animate-pop-in">
            <span className="font-display text-2xl sm:text-3xl font-bold text-[#E83663] title-stroke whitespace-nowrap">
              {hud.comboBanner}
            </span>
          </div>
        )}

        {/* Touch controls on mobile/tablet/touch devices */}
        {hud.phase === 'PLAYING' && showTouchPad && (
          <TouchControls
            canHugNow={hud.canHugNow}
            onJoystick={handleJoystick}
            onSprintChange={handleSprintChange}
            onHug={handleHug}
          />
        )}

        {/* Menu Overlay */}
        {hud.phase === 'TITLE_MENU' && mobileUnlocked && loadingDone && playerProfile.name && (
          <MenuOverlay
            menuView={menuView}
            playerName={playerProfile.name}
            coins={playerProfile.coins}
            difficulty={difficulty}
            bestRecords={bestRecords}
            careerStats={careerStats}
            equippedSkins={skinInventory.equippedByHousemate}
            ownedSkinsCount={skinInventory.ownedSkinIds.length}
            mpNotice={mpNotice}
            onSetMenuView={(view) => {
              sound.playClick();
              setMenuView(view);
            }}
            onSelectDifficulty={handleSelectDifficulty}
            onStart={handleStart}
            onOpenAchievements={() => {
              sound.playClick();
              setShowAchievements(true);
            }}
            onOpenHousemates={(initialId = 'gehlee') => {
              sound.playClick();
              setHousematesModal({ open: true, initialId });
            }}
            onOpenShop={() => {
              sound.playClick();
              setShowShop(true);
            }}
            onOpenHowToPlay={() => {
              sound.playClick();
              setShowHowToPlay(true);
            }}
            onOpenSettings={() => {
              sound.playClick();
              setShowSettings(true);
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

        <AchievementsModal
          open={showAchievements}
          playerName={playerProfile.name || 'Ronnie'}
          coins={playerProfile.coins}
          bestRecords={bestRecords}
          careerStats={careerStats}
          onClaimRewards={handleStartConfessionClaim}
          onClose={() => setShowAchievements(false)}
        />

        <ConfessionRewardModal
          rewards={confessionRewards}
          playerName={playerProfile.name || 'Ronnie'}
          ronnieSkinId={skinInventory.equippedByHousemate.ronnie}
          onCompleteClaim={handleCompleteConfessionClaim}
        />

        <HowToPlayModal
          open={showHowToPlay}
          jeoSkinId={skinInventory.equippedByHousemate.jeo}
          onClose={() => setShowHowToPlay(false)}
        />

        <SettingsModal
          open={showSettings}
          playerName={playerProfile.name || 'Ronnie'}
          muted={muted}
          touchControlsMode={touchControlsMode}
          onChangeTouchControlsMode={handleChangeTouchControlsMode}
          onSaveName={handleUpdatePlayerName}
          onToggleMute={handleToggleMute}
          onClose={() => setShowSettings(false)}
        />

        <ShopModal
          open={showShop}
          coins={playerProfile.coins}
          skinInventory={skinInventory}
          onBuySkin={handleBuySkin}
          onEquipSkin={handleEquipSkin}
          onClose={() => setShowShop(false)}
        />

        <HousematesInfoModal
          open={housematesModal.open}
          initialId={housematesModal.initialId}
          equippedSkins={skinInventory.equippedByHousemate}
          onClose={() => setHousematesModal((prev) => ({ ...prev, open: false }))}
        />

        <OfflineIndicator />
      </main>
    </div>
  );
}

export default App;
