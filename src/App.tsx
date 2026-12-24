import type { User } from 'firebase/auth';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BagModal } from './components/BagModal';
import { DailyQuestsModal } from './components/DailyQuestsModal';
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
  type CrateRewardOutcome,
  type InfoModalSection,
  type ShopCharacterTab,
  type TouchControlsMode,
} from './components/IntroScreens';
import { BangkaRaceGame, type BangkaCompleteMeta } from './components/BangkaRaceGame';
import { type SagaStageId } from './components/HousemateSagaGame';
import { HOUSE_ANNOUNCEMENT_MAILS, MailModal, type HouseMailItem } from './components/MailModal';
import { FanDisclaimerModal, RoletaPromoModal } from './components/LaunchPopups';
import { MenuOverlay, type MenuView } from './components/MenuOverlay';
import { MiniGameOverlay } from './components/MiniGameOverlay';
import { MultiplayerGameOverlay } from './components/MultiplayerGameOverlay';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PauseOverlay, ResultOverlay } from './components/ResultOverlay';
import { TouchControls } from './components/TouchControls';

/** Retry a dynamic import once before surfacing an error (prevents transient chunk/dev-restart fetch glitches). */
function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
) {
  return lazy(async () => {
    try {
      return await factory();
    } catch (firstErr) {
      await new Promise((r) => window.setTimeout(r, 350));
      try {
        return await factory();
      } catch {
        throw firstErr;
      }
    }
  });
}

const AchievementsModal = lazyWithRetry(() =>
  import('./components/AchievementsModal').then((m) => ({ default: m.AchievementsModal })),
);
const ConfessionRewardModal = lazyWithRetry(() =>
  import('./components/ConfessionRewardModal').then((m) => ({ default: m.ConfessionRewardModal })),
);
const CustomizationModal = lazyWithRetry(() =>
  import('./components/CustomizationModal').then((m) => ({ default: m.CustomizationModal })),
);
const MultiplayerHubModal = lazyWithRetry(() =>
  import('./components/MultiplayerHubModal').then((m) => ({ default: m.MultiplayerHubModal })),
);
const LeaderboardModal = lazyWithRetry(() =>
  import('./components/LeaderboardModal').then((m) => ({ default: m.LeaderboardModal })),
);
const SingleMiniGameModal = lazyWithRetry(() =>
  import('./components/SingleMiniGameModal').then((m) => ({ default: m.SingleMiniGameModal })),
);
const ArmWrestlingGame = lazyWithRetry(() =>
  import('./components/ArmWrestlingGame').then((m) => ({ default: m.ArmWrestlingGame })),
);
const HousemateSagaGame = lazyWithRetry(() =>
  import('./components/HousemateSagaGame').then((m) => ({ default: m.HousemateSagaGame })),
);
const JigsawPuzzleGame = lazyWithRetry(() =>
  import('./components/JigsawPuzzleGame').then((m) => ({ default: m.JigsawPuzzleGame })),
);
const ShipVotingModal = lazyWithRetry(() =>
  import('./components/ShipVotingModal').then((m) => ({ default: m.ShipVotingModal })),
);
import type { CustomJigsawUpload, JigsawPuzzleResult } from './components/JigsawPuzzleGame';
import type { BangkaSubMode } from './game/bangkaCourse';
import {
  ACHIEVEMENT_TRACKS,
  DIFFICULTIES,
  getTrackStatValue,
  HOUSEMATE_PROFILES,
  NPC_PROFILES,
  PROFILE_STORAGE_KEY,
  SHOP_SKINS,
  SKINS_STORAGE_KEY,
  STATS_STORAGE_KEY,
  STORAGE_KEY,
} from './game/config';
import {
  applyRosterToProfiles,
  emptyHousemateRoster,
  equipShopHousemateInRoster,
  HOUSEMATE_ROSTER_STORAGE_KEY,
  loadHousemateRoster,
  mergeHousemateRoster,
  sanitizeHousemateRoster,
  saveHousemateRoster,
  unequipShopHousemateInRoster,
  type HousemateRosterState,
  type ShopHousemateDef,
} from './game/newHousemates';
import {
  createDefaultCustomConfig,
  CUSTOM_CHARS_STORAGE_KEY,
  getNextCustomSlotCost,
  isCustomCharacterId,
  loadCustomCharacterInventory,
  saveCustomCharacterInventory,
  type CustomCharacterConfig,
  type CustomCharacterInventory,
} from './game/customCharacter';
import {
  claimDailyQuest,
  DAILY_QUESTS_STORAGE_KEY,
  getDailyQuestClaimableCount,
  loadDailyQuestsState,
  recordDailyQuestProgress,
  saveDailyQuestsState,
  type DailyQuestId,
  type DailyQuestsState,
} from './game/dailyQuests';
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
import { getMultiplayerServerUrl, MultiplayerClient } from './game/multiplayerClient';
import {
  BAG_ITEMS_STORAGE_KEY,
  emptyBagInventory,
  EQUIP_MOP_STORAGE_KEY,
  EQUIP_SHIELD_STORAGE_KEY,
  EQUIP_SPEED_SODA_STORAGE_KEY,
  loadBagInventory,
  loadEquipMopForHug,
  loadEquipShieldForHug,
  loadEquipSpeedSodaForTag,
  loadEquipSummonSheaForHug,
  mergeBagInventory,
  sanitizeBagInventory,
  saveBagInventory,
  saveEquipMopForHug,
  saveEquipShieldForHug,
  saveEquipSpeedSodaForTag,
  saveEquipSummonSheaForHug,
  type BagInventory,
  type HouseShopItem,
} from './game/bagItems';
import {
  emptySagaBoosters,
  loadSagaBoosters,
  mergeSagaBoosters,
  SAGA_BOOSTERS_STORAGE_KEY,
  sanitizeSagaBoosters,
  saveSagaBoosters,
  type SagaBoosterId,
  type SagaBoosterInventory,
  type SagaBoosterShopItem,
} from './game/sagaBoosters';
import type {
  InteractiveSpotPrompt,
  MultiplayerMatchResult,
  MultiplayerMode,
  MultiplayerSnapshot,
  PublicRoomSummary,
  RoomChatMessage,
} from './game/multiplayerTypes';
import {
  appendMatchHistory,
  loadMatchHistory,
  MATCH_HISTORY_STORAGE_KEY,
  type MatchHistoryEntry,
  type MatchHistoryMode,
} from './game/matchHistory';
import {
  applyRankedMatchOutcome,
  createDefaultRankState,
  getStarsForActivityResult,
  getStarsForHugRound,
  loadRankState,
  RANK_STORAGE_KEY,
  saveRankState,
  type RankedOutcomeSummary,
  type RankState,
} from './game/rank';
import { sound, type BgmTrack } from './game/sound';
import type {
  AchievementTier,
  BestRecordsMap,
  CareerStats,
  DifficultyId,
  EmoteKind,
  GameResult,
  HousemateSkin,
  HudSnapshot,
  HugPlayerRole,
  PlayerProfile,
  RoundStatsSummary,
  SkinInventory,
} from './game/types';
import {
  claimBroadcastMailReward,
  ensureCloudAccountSync,
  fetchClaimedMailIds,
  fetchCloudPlayerProfile,
  fetchMailBroadcasts,
  invalidateLeaderboardCache,
  recordMatchStatsToFirestore,
  saveCloudUserSave,
  signInWithGooglePopup,
  signOutFirebase,
  subscribeCloudPlayerProfile,
  subscribeCloudUserSave,
  subscribeInboxMails,
  subscribeToAuth,
  updateCloudPlayerProfile,
  type CloudPlayerProfile,
  type CloudUserSave,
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
    tagRescues: 0,
    tagNoSaveWins: 0,
    pasaPichaPlayed: 0,
    pasaPichaWins: 0,
    pasaPichaDeliveries: 0,
    pasaPichaTags: 0,
    donutPlayed: 0,
    donutWins: 0,
    donutCaptures: 0,
    donutKings: 0,
    jeoDefenderPlayed: 0,
    jeoDefenderWins: 0,
    jeoEasyWins: 0,
    jeoMediumWins: 0,
    jeoHardWins: 0,
    jeoDefenderBonks: 0,
    jeoDefenderSaved: 0,
    armWrestlingPlayed: 0,
    armWrestlingWins: 0,
    armWrestlingBossWins: 0,
    armWrestlingBestCombo: 0,
    sagaPlayed: 0,
    sagaWins: 0,
    sagaBestScore: 0,
    sagaStarsEarned: 0,
    sagaMovesLevel: 1,
    sagaTimedLevel: 1,
    bangkaPlayed: 0,
    bangkaWins: 0,
    bangkaBestScore: 0,
    bangkaBestDist: 0,
    roletaSpins: 0,
    roletaGrandPrizes: 0,
    shipVotesCast: 0,
    mpMatchesPlayed: 0,
    mpWins: 0,
    totalStarsEarned: 0,
    summonSheaCount: 0,
    dailyQuestsCompleted: 0,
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
      tagRescues: nonNegInt(parsed.tagRescues),
      tagNoSaveWins: nonNegInt(parsed.tagNoSaveWins),
      pasaPichaPlayed: nonNegInt(parsed.pasaPichaPlayed),
      pasaPichaWins: nonNegInt(parsed.pasaPichaWins),
      pasaPichaDeliveries: nonNegInt(parsed.pasaPichaDeliveries),
      pasaPichaTags: nonNegInt(parsed.pasaPichaTags),
      donutPlayed: nonNegInt(parsed.donutPlayed),
      donutWins: nonNegInt(parsed.donutWins),
      donutCaptures: nonNegInt(parsed.donutCaptures),
      donutKings: nonNegInt(parsed.donutKings),
      jeoDefenderPlayed: nonNegInt(parsed.jeoDefenderPlayed),
      jeoDefenderWins: nonNegInt(parsed.jeoDefenderWins),
      jeoEasyWins: nonNegInt(parsed.jeoEasyWins),
      jeoMediumWins: nonNegInt(parsed.jeoMediumWins),
      jeoHardWins: nonNegInt(parsed.jeoHardWins),
      jeoDefenderBonks: nonNegInt(parsed.jeoDefenderBonks),
      jeoDefenderSaved: nonNegInt(parsed.jeoDefenderSaved),
      armWrestlingPlayed: nonNegInt(parsed.armWrestlingPlayed),
      armWrestlingWins: nonNegInt(parsed.armWrestlingWins),
      armWrestlingBossWins: nonNegInt(parsed.armWrestlingBossWins),
      armWrestlingBestCombo: nonNegInt(parsed.armWrestlingBestCombo),
      sagaPlayed: nonNegInt(parsed.sagaPlayed),
      sagaWins: nonNegInt(parsed.sagaWins),
      sagaBestScore: nonNegInt(parsed.sagaBestScore),
      sagaStarsEarned: nonNegInt(parsed.sagaStarsEarned),
      sagaMovesLevel: Math.max(1, nonNegInt(parsed.sagaMovesLevel)),
      sagaTimedLevel: Math.max(1, nonNegInt(parsed.sagaTimedLevel)),
      bangkaPlayed: nonNegInt(parsed.bangkaPlayed),
      bangkaWins: nonNegInt(parsed.bangkaWins),
      bangkaBestScore: nonNegInt(parsed.bangkaBestScore),
      bangkaBestDist: nonNegInt(parsed.bangkaBestDist),
      roletaSpins: nonNegInt(parsed.roletaSpins),
      roletaGrandPrizes: nonNegInt(parsed.roletaGrandPrizes),
      shipVotesCast: nonNegInt(parsed.shipVotesCast),
      mpMatchesPlayed: nonNegInt(parsed.mpMatchesPlayed),
      mpWins: nonNegInt(parsed.mpWins),
      totalStarsEarned: nonNegInt(parsed.totalStarsEarned),
      summonSheaCount: nonNegInt(parsed.summonSheaCount),
      dailyQuestsCompleted: nonNegInt(parsed.dailyQuestsCompleted),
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
    kuyaEvent: null,
    activeEmote: null,
  };
}

const TOUCH_MODE_STORAGE_KEY = 'hah-touch-controls-mode';
const FAV_CHAR_STORAGE_KEY = 'hah-fav-char-v1';
const MULTIPLAYER_MAINTENANCE_MESSAGE: string | null = null;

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

const SESSION_MODE_STORAGE_KEY = 'hah-session-mode-v1';
type SessionMode = 'guest' | 'google' | '';

function loadSessionMode(): SessionMode {
  try {
    const raw = window.localStorage.getItem(SESSION_MODE_STORAGE_KEY);
    if (raw === 'guest' || raw === 'google') return raw;
    // Legacy local player who played before login gate existed -> treat as guest so data merges to Google
    const legacyProfile = loadPlayerProfile();
    if (legacyProfile.name) return 'guest';
  } catch {
    // ignore storage errors
  }
  return '';
}

function saveSessionMode(mode: SessionMode) {
  try {
    if (!mode) {
      window.localStorage.removeItem(SESSION_MODE_STORAGE_KEY);
    } else {
      window.localStorage.setItem(SESSION_MODE_STORAGE_KEY, mode);
    }
  } catch {
    // ignore storage errors
  }
}

const PINNED_BADGES_STORAGE_KEY = 'pbb-pinned-badges-v1';

function loadPinnedBadgeIds(): string[] {
  try {
    const raw = window.localStorage.getItem(PINNED_BADGES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(parsed.filter((id): id is string => typeof id === 'string' && id.length > 0)),
    ).slice(0, 3);
  } catch {
    return [];
  }
}

function savePinnedBadgeIds(ids: string[]) {
  try {
    window.localStorage.setItem(PINNED_BADGES_STORAGE_KEY, JSON.stringify(ids.slice(0, 3)));
  } catch {
    // ignore storage errors
  }
}

function clearAllPlayerLocalStorage() {
  const keys = [
    PROFILE_STORAGE_KEY,
    STATS_STORAGE_KEY,
    STORAGE_KEY,
    SKINS_STORAGE_KEY,
    CUSTOM_CHARS_STORAGE_KEY,
    RANK_STORAGE_KEY,
    FAV_CHAR_STORAGE_KEY,
    MAIL_READ_STORAGE_KEY,
    MAIL_REWARD_CLAIMED_KEY,
    DAILY_QUESTS_STORAGE_KEY,
    SAGA_BOOSTERS_STORAGE_KEY,
    BAG_ITEMS_STORAGE_KEY,
    EQUIP_MOP_STORAGE_KEY,
    EQUIP_SHIELD_STORAGE_KEY,
    EQUIP_SPEED_SODA_STORAGE_KEY,
    HOUSEMATE_ROSTER_STORAGE_KEY,
    MATCH_HISTORY_STORAGE_KEY,
    PINNED_BADGES_STORAGE_KEY,
    SESSION_MODE_STORAGE_KEY,
  ];
  try {
    for (const k of keys) {
      window.localStorage.removeItem(k);
    }
  } catch {
    // ignore storage errors
  }
}

function mergeCareerStats(base: CareerStats, incoming?: Partial<CareerStats> | null): CareerStats {
  if (!incoming) return { ...base };
  const mergedBadges = Array.from(
    new Set([
      ...(base.claimedBadgeIds ?? []),
      ...(Array.isArray(incoming.claimedBadgeIds)
        ? incoming.claimedBadgeIds.filter((id): id is string => typeof id === 'string')
        : []),
    ]),
  );
  return {
    totalHugs: Math.max(base.totalHugs, nonNegInt(incoming.totalHugs)),
    gehleeHugs: Math.max(base.gehleeHugs, nonNegInt(incoming.gehleeHugs)),
    gamesPlayed: Math.max(base.gamesPlayed, nonNegInt(incoming.gamesPlayed)),
    gamesWon: Math.max(base.gamesWon, nonNegInt(incoming.gamesWon)),
    dodgerWins: Math.max(base.dodgerWins, nonNegInt(incoming.dodgerWins)),
    threeStarWins: Math.max(base.threeStarWins, nonNegInt(incoming.threeStarWins)),
    comboHugs: Math.max(base.comboHugs, nonNegInt(incoming.comboHugs)),
    powerupsCollected: Math.max(base.powerupsCollected, nonNegInt(incoming.powerupsCollected)),
    tagGamesPlayed: Math.max(base.tagGamesPlayed, nonNegInt(incoming.tagGamesPlayed)),
    tagWins: Math.max(base.tagWins, nonNegInt(incoming.tagWins)),
    tagTagsMade: Math.max(base.tagTagsMade, nonNegInt(incoming.tagTagsMade)),
    tagRescues: Math.max(base.tagRescues, nonNegInt(incoming.tagRescues)),
    tagNoSaveWins: Math.max(base.tagNoSaveWins, nonNegInt(incoming.tagNoSaveWins)),
    pasaPichaPlayed: Math.max(base.pasaPichaPlayed, nonNegInt(incoming.pasaPichaPlayed)),
    pasaPichaWins: Math.max(base.pasaPichaWins, nonNegInt(incoming.pasaPichaWins)),
    pasaPichaDeliveries: Math.max(base.pasaPichaDeliveries, nonNegInt(incoming.pasaPichaDeliveries)),
    pasaPichaTags: Math.max(base.pasaPichaTags, nonNegInt(incoming.pasaPichaTags)),
    donutPlayed: Math.max(base.donutPlayed, nonNegInt(incoming.donutPlayed)),
    donutWins: Math.max(base.donutWins, nonNegInt(incoming.donutWins)),
    donutCaptures: Math.max(base.donutCaptures, nonNegInt(incoming.donutCaptures)),
    donutKings: Math.max(base.donutKings, nonNegInt(incoming.donutKings)),
    jeoDefenderPlayed: Math.max(base.jeoDefenderPlayed, nonNegInt(incoming.jeoDefenderPlayed)),
    jeoDefenderWins: Math.max(base.jeoDefenderWins, nonNegInt(incoming.jeoDefenderWins)),
    jeoEasyWins: Math.max(base.jeoEasyWins, nonNegInt(incoming.jeoEasyWins)),
    jeoMediumWins: Math.max(base.jeoMediumWins, nonNegInt(incoming.jeoMediumWins)),
    jeoHardWins: Math.max(base.jeoHardWins, nonNegInt(incoming.jeoHardWins)),
    jeoDefenderBonks: Math.max(base.jeoDefenderBonks, nonNegInt(incoming.jeoDefenderBonks)),
    jeoDefenderSaved: Math.max(base.jeoDefenderSaved, nonNegInt(incoming.jeoDefenderSaved)),
    armWrestlingPlayed: Math.max(base.armWrestlingPlayed, nonNegInt(incoming.armWrestlingPlayed)),
    armWrestlingWins: Math.max(base.armWrestlingWins, nonNegInt(incoming.armWrestlingWins)),
    armWrestlingBossWins: Math.max(base.armWrestlingBossWins, nonNegInt(incoming.armWrestlingBossWins)),
    armWrestlingBestCombo: Math.max(base.armWrestlingBestCombo, nonNegInt(incoming.armWrestlingBestCombo)),
    sagaPlayed: Math.max(base.sagaPlayed, nonNegInt(incoming.sagaPlayed)),
    sagaWins: Math.max(base.sagaWins, nonNegInt(incoming.sagaWins)),
    sagaBestScore: Math.max(base.sagaBestScore, nonNegInt(incoming.sagaBestScore)),
    sagaStarsEarned: Math.max(base.sagaStarsEarned, nonNegInt(incoming.sagaStarsEarned)),
    sagaMovesLevel: Math.max(1, base.sagaMovesLevel ?? 1, nonNegInt(incoming.sagaMovesLevel)),
    sagaTimedLevel: Math.max(1, base.sagaTimedLevel ?? 1, nonNegInt(incoming.sagaTimedLevel)),
    bangkaPlayed: Math.max(base.bangkaPlayed ?? 0, nonNegInt(incoming.bangkaPlayed)),
    bangkaWins: Math.max(base.bangkaWins ?? 0, nonNegInt(incoming.bangkaWins)),
    bangkaBestScore: Math.max(base.bangkaBestScore ?? 0, nonNegInt(incoming.bangkaBestScore)),
    bangkaBestDist: Math.max(base.bangkaBestDist ?? 0, nonNegInt(incoming.bangkaBestDist)),
    roletaSpins: Math.max(base.roletaSpins, nonNegInt(incoming.roletaSpins)),
    roletaGrandPrizes: Math.max(base.roletaGrandPrizes, nonNegInt(incoming.roletaGrandPrizes)),
    shipVotesCast: Math.max(base.shipVotesCast, nonNegInt(incoming.shipVotesCast)),
    mpMatchesPlayed: Math.max(base.mpMatchesPlayed, nonNegInt(incoming.mpMatchesPlayed)),
    mpWins: Math.max(base.mpWins, nonNegInt(incoming.mpWins)),
    totalStarsEarned: Math.max(base.totalStarsEarned, nonNegInt(incoming.totalStarsEarned)),
    summonSheaCount: Math.max(base.summonSheaCount, nonNegInt(incoming.summonSheaCount)),
    dailyQuestsCompleted: Math.max(
      base.dailyQuestsCompleted ?? 0,
      nonNegInt(incoming.dailyQuestsCompleted),
    ),
    claimedBadgeIds: mergedBadges,
  };
}

function mergeBestRecords(
  base: BestRecordsMap,
  incoming?: Partial<BestRecordsMap> | null,
): BestRecordsMap {
  const out: BestRecordsMap = {
    chill: { ...base.chill },
    classic: { ...base.classic },
    rush: { ...base.rush },
  };
  if (!incoming) return out;
  for (const key of ['chill', 'classic', 'rush'] as DifficultyId[]) {
    const inc = incoming[key];
    if (!inc || typeof inc !== 'object') continue;
    const prevSec = out[key].bestElapsedSec;
    const incSec =
      typeof inc.bestElapsedSec === 'number' && Number.isFinite(inc.bestElapsedSec)
        ? inc.bestElapsedSec
        : null;
    out[key] = {
      bestElapsedSec:
        prevSec !== null && incSec !== null
          ? Math.min(prevSec, incSec)
          : (prevSec ?? incSec),
      bestHugs: Math.max(out[key].bestHugs, nonNegInt(inc.bestHugs)),
    };
  }
  return out;
}

function hasPlayedBefore(stats: CareerStats): boolean {
  return (
    stats.gamesPlayed > 0 ||
    stats.totalHugs > 0 ||
    stats.tagGamesPlayed > 0 ||
    stats.pasaPichaPlayed > 0 ||
    stats.donutPlayed > 0 ||
    stats.armWrestlingPlayed > 0 ||
    stats.sagaPlayed > 0 ||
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
  const [matchHistory, setMatchHistory] = useState<MatchHistoryEntry[]>(() => loadMatchHistory());
  const [pinnedBadgeIds, setPinnedBadgeIds] = useState<string[]>(() => loadPinnedBadgeIds());
  const pinnedBadgeIdsRef = useRef<string[]>(pinnedBadgeIds);
  const [rankEventToast, setRankEventToast] = useState<{
    id: number;
    title: string;
    subtitle: string;
    tone: 'shield' | 'streak' | 'promo';
  } | null>(null);
  const rankToastTimerRef = useRef<number | null>(null);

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
  const [hugRole, setHugRole] = useState<HugPlayerRole>('ronnie');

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
  const [showBagModal, setShowBagModal] = useState<boolean>(false);
  const [shopInitialTab, setShopInitialTab] = useState<ShopCharacterTab>('all');
  const [launchPopupStep, setLaunchPopupStep] = useState<'disclaimer' | 'promo' | 'done'>('disclaimer');
  const [showMail, setShowMail] = useState<boolean>(false);
  const [showDailyQuests, setShowDailyQuests] = useState<boolean>(false);
  const [dailyQuests, setDailyQuests] = useState<DailyQuestsState>(() => loadDailyQuestsState());
  const [showArmWrestling, setShowArmWrestling] = useState<boolean>(false);
  const [armPlayerId, setArmPlayerId] = useState<string>('jeo');
  const [armOpponentId, setArmOpponentId] = useState<string>('eugene');
  const [showHousemateSaga, setShowHousemateSaga] = useState<boolean>(false);
  const [sagaStageId, setSagaStageId] = useState<SagaStageId>('moves');
  const [sagaBoosters, setSagaBoosters] = useState<SagaBoosterInventory>(() => loadSagaBoosters());
  const sagaBoostersRef = useRef<SagaBoosterInventory>(sagaBoosters);
  sagaBoostersRef.current = sagaBoosters;
  const [bagItems, setBagItems] = useState<BagInventory>(() => loadBagInventory());
  const bagItemsRef = useRef<BagInventory>(bagItems);
  bagItemsRef.current = bagItems;
  const [housemateRoster, setHousemateRoster] = useState<HousemateRosterState>(() =>
    loadHousemateRoster(),
  );
  const housemateRosterRef = useRef<HousemateRosterState>(housemateRoster);
  housemateRosterRef.current = housemateRoster;
  const [equipMopForHug, setEquipMopForHug] = useState<boolean>(() => {
    const inv = loadBagInventory();
    return inv.mop > 0 && loadEquipMopForHug();
  });
  const equipMopForHugRef = useRef<boolean>(equipMopForHug);
  equipMopForHugRef.current = equipMopForHug;
  const [equipShieldForHug, setEquipShieldForHug] = useState<boolean>(() => {
    const inv = loadBagInventory();
    // Strict 1-item-per-game rule for Hug a Housemate: Mop takes precedence if both were saved
    if (inv.mop > 0 && loadEquipMopForHug()) return false;
    return inv.shield_charm > 0 && loadEquipShieldForHug();
  });
  const equipShieldForHugRef = useRef<boolean>(equipShieldForHug);
  equipShieldForHugRef.current = equipShieldForHug;
  const [equipSummonSheaForHug, setEquipSummonSheaForHug] = useState<boolean>(() => {
    const inv = loadBagInventory();
    if (inv.mop > 0 && loadEquipMopForHug()) return false;
    if (inv.shield_charm > 0 && loadEquipShieldForHug()) return false;
    return inv.summon_shea > 0 && loadEquipSummonSheaForHug();
  });
  const equipSummonSheaForHugRef = useRef<boolean>(equipSummonSheaForHug);
  equipSummonSheaForHugRef.current = equipSummonSheaForHug;
  const [equipSpeedSodaForTag, setEquipSpeedSodaForTag] = useState<boolean>(() => {
    const inv = loadBagInventory();
    return inv.speed_soda > 0 && loadEquipSpeedSodaForTag();
  });
  const equipSpeedSodaForTagRef = useRef<boolean>(equipSpeedSodaForTag);
  equipSpeedSodaForTagRef.current = equipSpeedSodaForTag;
  const [tagSpeedSodaReady, setTagSpeedSodaReady] = useState<boolean>(false);
  const tagSpeedSodaReadyRef = useRef<boolean>(false);
  tagSpeedSodaReadyRef.current = tagSpeedSodaReady;
  const [jigsawModal, setJigsawModal] = useState<{
    open: boolean;
    forceNewRandom: boolean;
    customPhoto: CustomJigsawUpload | null;
  }>({ open: false, forceNewRandom: false, customPhoto: null });
  const [bangkaModal, setBangkaModal] = useState<{
    open: boolean;
    subMode: BangkaSubMode;
    partnerId: string;
  }>({ open: false, subMode: 'race', partnerId: 'gehlee' });
  const lastMpTagSodaMatchKeyRef = useRef<string>('');
  const [showShipVoting, setShowShipVoting] = useState<boolean>(false);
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
  const [authInitialized, setAuthInitialized] = useState<boolean>(false);
  const [wasSignedOut, setWasSignedOut] = useState<boolean>(false);
  const [cloudProfile, setCloudProfile] = useState<CloudPlayerProfile | null>(null);
  const hydratingCloudRef = useRef<boolean>(false);
  const lastSavedCloudHashRef = useRef<string>('');
  const favoriteCharacterRef = useRef<string>(favoriteCharacter);
  favoriteCharacterRef.current = favoriteCharacter;
  const dailyQuestsRef = useRef<DailyQuestsState>(dailyQuests);
  dailyQuestsRef.current = dailyQuests;
  const readMailIdsRef = useRef<string[]>(readMailIds);
  readMailIdsRef.current = readMailIds;
  const claimedMailRewardIdsRef = useRef<string[]>(claimedMailRewardIds);
  claimedMailRewardIdsRef.current = claimedMailRewardIds;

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
  const lastShopBuyAtRef = useRef<number>(0);
  const localCoinMutationUntilRef = useRef<number>(0);
  const coinSyncTimerRef = useRef<number | null>(null);
  const coinSyncInFlightRef = useRef<boolean>(false);
  const coinSyncDirtyRef = useRef<boolean>(false);
  const coinSyncIncludeSkinsRef = useRef<boolean>(false);

  const scheduleCloudCoinsSync = useCallback((includeEquippedSkins = false) => {
    // Protect local coins from stale Firestore onSnapshot bounce-backs while syncing
    localCoinMutationUntilRef.current = Date.now() + 6000;
    if (includeEquippedSkins) {
      coinSyncIncludeSkinsRef.current = true;
    }
    const uid = mpUserRef.current?.uid;
    if (!uid) return;

    const flush = () => {
      coinSyncTimerRef.current = null;
      const activeUid = mpUserRef.current?.uid;
      if (!activeUid) return;
      if (coinSyncInFlightRef.current) {
        coinSyncDirtyRef.current = true;
        return;
      }
      coinSyncInFlightRef.current = true;
      coinSyncDirtyRef.current = false;
      const sendSkins = coinSyncIncludeSkinsRef.current;
      coinSyncIncludeSkinsRef.current = false;
      const patch: { coins: number; equippedSkins?: Record<string, string> } = {
        coins: Math.max(0, Math.floor(playerProfileRef.current.coins)),
      };
      if (sendSkins) {
        patch.equippedSkins = skinInventoryRef.current.equippedByHousemate;
      }
      void updateCloudPlayerProfile(activeUid, patch)
        .then((prof) => {
          setCloudProfile(prof);
        })
        .catch(() => { })
        .finally(() => {
          coinSyncInFlightRef.current = false;
          if (coinSyncDirtyRef.current) {
            localCoinMutationUntilRef.current = Date.now() + 6000;
            flush();
          } else {
            // Keep brief settle window after commit so out-of-order snapshots cannot revert coins
            localCoinMutationUntilRef.current = Date.now() + 2500;
          }
        });
    };

    if (coinSyncInFlightRef.current) {
      coinSyncDirtyRef.current = true;
      return;
    }
    if (coinSyncTimerRef.current !== null) {
      window.clearTimeout(coinSyncTimerRef.current);
    }
    coinSyncTimerRef.current = window.setTimeout(flush, 260);
  }, []);

  // Immediate flush for critical claim actions (badges, daily quests, mail rewards)
  // so switching devices right after claiming can NEVER allow re-claiming.
  const flushCloudUserSaveNow = useCallback((override?: Partial<CloudUserSave>) => {
    const uid = mpUserRef.current?.uid;
    if (!uid || hydratingCloudRef.current) return;
    const payload: CloudUserSave = {
      ownedSkinIds: skinInventoryRef.current.ownedSkinIds,
      equippedSkins: skinInventoryRef.current.equippedByHousemate,
      careerStats: careerStatsRef.current,
      bestRecords: bestRecordsRef.current,
      rankStars: rankStateRef.current.stars,
      favoriteCharacter: favoriteCharacterRef.current,
      claimedMailIds: claimedMailRewardIdsRef.current,
      readMailIds: readMailIdsRef.current,
      dailyQuests: dailyQuestsRef.current,
      sagaBoosters: sagaBoostersRef.current,
      bagItems: bagItemsRef.current,
      housemateRoster: housemateRosterRef.current,
      pinnedBadgeIds: pinnedBadgeIdsRef.current,
      ...override,
    };
    const nextHash = JSON.stringify(payload);
    if (nextHash === lastSavedCloudHashRef.current) return;
    lastSavedCloudHashRef.current = nextHash;
    void saveCloudUserSave(uid, payload).catch(() => {
      if (lastSavedCloudHashRef.current === nextHash) {
        lastSavedCloudHashRef.current = '';
      }
    });
  }, []);

  // Debounced cross-device cloud save of private player progress (/users/{uid})
  useEffect(() => {
    const uid = mpUser?.uid;
    if (!uid || !authInitialized || hydratingCloudRef.current) return;
    const payload: CloudUserSave = {
      ownedSkinIds: skinInventory.ownedSkinIds,
      equippedSkins: skinInventory.equippedByHousemate,
      careerStats,
      bestRecords,
      rankStars: rankState.stars,
      favoriteCharacter,
      claimedMailIds: claimedMailRewardIds,
      readMailIds,
      dailyQuests,
      sagaBoosters,
      bagItems,
      housemateRoster,
      pinnedBadgeIds,
    };
    const nextHash = JSON.stringify(payload);
    if (nextHash === lastSavedCloudHashRef.current) return;

    const timer = window.setTimeout(() => {
      if (mpUserRef.current?.uid !== uid || hydratingCloudRef.current) return;
      lastSavedCloudHashRef.current = nextHash;
      void saveCloudUserSave(uid, payload).catch(() => {
        // Allow retry on next state change if write failed
        if (lastSavedCloudHashRef.current === nextHash) {
          lastSavedCloudHashRef.current = '';
        }
      });
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [
    mpUser?.uid,
    authInitialized,
    skinInventory,
    careerStats,
    bestRecords,
    rankState.stars,
    favoriteCharacter,
    claimedMailRewardIds,
    readMailIds,
    dailyQuests,
    sagaBoosters,
    bagItems,
    housemateRoster,
    pinnedBadgeIds,
  ]);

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
    const now = Date.now();
    if (now - lastShopBuyAtRef.current < 340) return;
    const currentInv = skinInventoryRef.current;
    const ownedSet = new Set(currentInv.ownedSkinIds);
    const currentProfile = playerProfileRef.current;
    if (
      skin.spinOnly ||
      skin.rarity === 'limited' ||
      Boolean(skin.achievementTrackId) ||
      ownedSet.has(skin.id) ||
      currentProfile.coins < skin.price
    )
      return;
    lastShopBuyAtRef.current = now;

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
    scheduleCloudCoinsSync(true);
    sound.playPickup();
  }, [scheduleCloudCoinsSync]);

  const handleBuySagaBooster = useCallback((item: SagaBoosterShopItem) => {
    const now = Date.now();
    if (now - lastShopBuyAtRef.current < 340) return;
    const currentProfile = playerProfileRef.current;
    const cur = sagaBoostersRef.current;
    if (currentProfile.coins < item.price || (cur[item.id] ?? 0) >= 99) return;
    lastShopBuyAtRef.current = now;

    const nextProfile: PlayerProfile = {
      ...currentProfile,
      coins: Math.max(0, currentProfile.coins - item.price),
    };
    playerProfileRef.current = nextProfile;
    setPlayerProfile(nextProfile);
    savePlayerProfile(nextProfile);

    const nextBoosters: SagaBoosterInventory = {
      ...cur,
      [item.id]: Math.min(99, (cur[item.id] ?? 0) + 1),
    };
    sagaBoostersRef.current = nextBoosters;
    setSagaBoosters(nextBoosters);
    saveSagaBoosters(nextBoosters);

    scheduleCloudCoinsSync(false);
    sound.playPickup();
  }, [scheduleCloudCoinsSync]);

  const handleConsumeSagaBooster = useCallback((id: SagaBoosterId) => {
    const cur = sagaBoostersRef.current;
    if ((cur[id] ?? 0) <= 0) return;
    const nextBoosters: SagaBoosterInventory = {
      ...cur,
      [id]: Math.max(0, (cur[id] ?? 0) - 1),
    };
    sagaBoostersRef.current = nextBoosters;
    setSagaBoosters(nextBoosters);
    saveSagaBoosters(nextBoosters);
  }, []);

  const handleBuyBagItem = useCallback((item: HouseShopItem) => {
    const now = Date.now();
    if (now - lastShopBuyAtRef.current < 340) return;
    const currentProfile = playerProfileRef.current;
    const curBag = bagItemsRef.current;
    if (currentProfile.coins < item.price || (curBag[item.id] ?? 0) >= 99) return;
    lastShopBuyAtRef.current = now;

    const nextProfile: PlayerProfile = {
      ...currentProfile,
      coins: Math.max(0, currentProfile.coins - item.price),
    };
    playerProfileRef.current = nextProfile;
    setPlayerProfile(nextProfile);
    savePlayerProfile(nextProfile);

    const nextBag: BagInventory = {
      ...curBag,
      [item.id]: Math.min(99, (curBag[item.id] ?? 0) + 1),
    };
    bagItemsRef.current = nextBag;
    setBagItems(nextBag);
    saveBagInventory(nextBag);

    scheduleCloudCoinsSync(false);
    sound.playPickup();
  }, [scheduleCloudCoinsSync]);

  const handleToggleEquipMop = useCallback(() => {
    if ((bagItemsRef.current.mop ?? 0) <= 0) {
      equipMopForHugRef.current = false;
      setEquipMopForHug(false);
      saveEquipMopForHug(false);
      return;
    }
    sound.playClick();
    const next = !equipMopForHugRef.current;
    equipMopForHugRef.current = next;
    setEquipMopForHug(next);
    saveEquipMopForHug(next);
    // Strict 1-item-per-game rule for Hug a Housemate
    if (next && equipShieldForHugRef.current) {
      equipShieldForHugRef.current = false;
      setEquipShieldForHug(false);
      saveEquipShieldForHug(false);
    }
    if (next && equipSummonSheaForHugRef.current) {
      equipSummonSheaForHugRef.current = false;
      setEquipSummonSheaForHug(false);
      saveEquipSummonSheaForHug(false);
    }
  }, []);

  const handleToggleEquipShield = useCallback(() => {
    if ((bagItemsRef.current.shield_charm ?? 0) <= 0) {
      equipShieldForHugRef.current = false;
      setEquipShieldForHug(false);
      saveEquipShieldForHug(false);
      return;
    }
    sound.playClick();
    const next = !equipShieldForHugRef.current;
    equipShieldForHugRef.current = next;
    setEquipShieldForHug(next);
    saveEquipShieldForHug(next);
    // Strict 1-item-per-game rule for Hug a Housemate
    if (next && equipMopForHugRef.current) {
      equipMopForHugRef.current = false;
      setEquipMopForHug(false);
      saveEquipMopForHug(false);
    }
    if (next && equipSummonSheaForHugRef.current) {
      equipSummonSheaForHugRef.current = false;
      setEquipSummonSheaForHug(false);
      saveEquipSummonSheaForHug(false);
    }
  }, []);

  const handleToggleEquipSummonShea = useCallback(() => {
    if ((bagItemsRef.current.summon_shea ?? 0) <= 0) {
      equipSummonSheaForHugRef.current = false;
      setEquipSummonSheaForHug(false);
      saveEquipSummonSheaForHug(false);
      return;
    }
    sound.playClick();
    const next = !equipSummonSheaForHugRef.current;
    equipSummonSheaForHugRef.current = next;
    setEquipSummonSheaForHug(next);
    saveEquipSummonSheaForHug(next);
    // Strict 1-item-per-game rule for Hug a Housemate
    if (next && equipMopForHugRef.current) {
      equipMopForHugRef.current = false;
      setEquipMopForHug(false);
      saveEquipMopForHug(false);
    }
    if (next && equipShieldForHugRef.current) {
      equipShieldForHugRef.current = false;
      setEquipShieldForHug(false);
      saveEquipShieldForHug(false);
    }
  }, []);

  const handleToggleEquipSpeedSoda = useCallback(() => {
    if ((bagItemsRef.current.speed_soda ?? 0) <= 0) {
      equipSpeedSodaForTagRef.current = false;
      setEquipSpeedSodaForTag(false);
      saveEquipSpeedSodaForTag(false);
      return;
    }
    sound.playClick();
    const next = !equipSpeedSodaForTagRef.current;
    equipSpeedSodaForTagRef.current = next;
    setEquipSpeedSodaForTag(next);
    saveEquipSpeedSodaForTag(next);
  }, []);

  const handleTriggerSpeedSoda = useCallback(() => {
    if (!tagSpeedSodaReadyRef.current || (bagItemsRef.current.speed_soda ?? 0) <= 0) return;
    let activated = false;
    if (inSingleTagRef.current) {
      activated = localTagRef.current?.activateSpeedSoda() ?? false;
    } else if (inMultiplayerMatchRef.current && mpClientRef.current) {
      mpClientRef.current.emitUseSpeedSoda();
      sound.playPickup();
      activated = true;
    }
    if (!activated) return;
    tagSpeedSodaReadyRef.current = false;
    setTagSpeedSodaReady(false);
    const nextCount = Math.max(0, (bagItemsRef.current.speed_soda ?? 0) - 1);
    const nextBag: BagInventory = { ...bagItemsRef.current, speed_soda: nextCount };
    bagItemsRef.current = nextBag;
    setBagItems(nextBag);
    saveBagInventory(nextBag);
    if (nextCount <= 0) {
      equipSpeedSodaForTagRef.current = false;
      setEquipSpeedSodaForTag(false);
      saveEquipSpeedSodaForTag(false);
    }
  }, []);

  const handleBuyHousemate = useCallback((hm: ShopHousemateDef) => {
    const now = Date.now();
    if (now - lastShopBuyAtRef.current < 340) return;
    const currentProfile = playerProfileRef.current;
    const curRoster = housemateRosterRef.current;
    if (curRoster.ownedIds.includes(hm.id) || currentProfile.coins < hm.price) return;
    lastShopBuyAtRef.current = now;

    const nextProfile: PlayerProfile = {
      ...currentProfile,
      coins: Math.max(0, currentProfile.coins - hm.price),
    };
    playerProfileRef.current = nextProfile;
    setPlayerProfile(nextProfile);
    savePlayerProfile(nextProfile);

    const nextRoster: HousemateRosterState = sanitizeHousemateRoster({
      ownedIds: [...curRoster.ownedIds, hm.id],
      replacements: { ...curRoster.replacements },
    });
    housemateRosterRef.current = nextRoster;
    setHousemateRoster(nextRoster);
    saveHousemateRoster(nextRoster);

    scheduleCloudCoinsSync(false);
    const uid = mpUserRef.current?.uid;
    if (uid) {
      void saveCloudUserSave(uid, { housemateRoster: nextRoster }).catch(() => { });
    }
    sound.playPickup();
  }, [scheduleCloudCoinsSync]);

  const handleEquipShopHousemate = useCallback((shopHousemateId: string, replaceDefaultId: string) => {
    const nextRoster = equipShopHousemateInRoster(
      housemateRosterRef.current,
      shopHousemateId,
      replaceDefaultId,
    );
    housemateRosterRef.current = nextRoster;
    setHousemateRoster(nextRoster);
    saveHousemateRoster(nextRoster);
    engineRef.current?.syncHousemateRoster();
    const uid = mpUserRef.current?.uid;
    if (uid) {
      void saveCloudUserSave(uid, { housemateRoster: nextRoster }).catch(() => { });
    }
  }, []);

  const handleUnequipShopHousemate = useCallback((shopHousemateId: string) => {
    const nextRoster = unequipShopHousemateInRoster(
      housemateRosterRef.current,
      shopHousemateId,
    );
    housemateRosterRef.current = nextRoster;
    setHousemateRoster(nextRoster);
    saveHousemateRoster(nextRoster);
    engineRef.current?.syncHousemateRoster();
    if (hugAvatarIdRef.current === shopHousemateId) {
      hugAvatarIdRef.current = 'ronnie';
      setHugAvatarId('ronnie');
    }
    if (favoriteCharacterRef.current === shopHousemateId) {
      favoriteCharacterRef.current = 'ronnie';
      setFavoriteCharacter('ronnie');
      saveFavoriteCharacter('ronnie');
    }
    const uid = mpUserRef.current?.uid;
    if (uid) {
      void saveCloudUserSave(uid, {
        housemateRoster: nextRoster,
        favoriteCharacter: favoriteCharacterRef.current,
      }).catch(() => { });
    }
  }, []);

  const handleSpendRoletaCoins = useCallback((cost: number): boolean => {
    if (cost <= 0) return true;
    const currentProfile = playerProfileRef.current;
    if (currentProfile.coins < cost) return false;
    const nextProfile: PlayerProfile = {
      ...currentProfile,
      coins: Math.max(0, currentProfile.coins - cost),
    };
    playerProfileRef.current = nextProfile;
    setPlayerProfile(nextProfile);
    savePlayerProfile(nextProfile);
    scheduleCloudCoinsSync(false);
    return true;
  }, [scheduleCloudCoinsSync]);

  const handleOpenCrates = useCallback((cost: number, outcomes: CrateRewardOutcome[]) => {
    if (outcomes.length === 0) return;
    const currentProfile = playerProfileRef.current;
    if (cost > 0 && currentProfile.coins < cost) return;

    const totalCoinsWon = outcomes.reduce((sum, o) => sum + Math.max(0, o.coinsWon), 0);
    const nextCoins = Math.max(0, currentProfile.coins - cost + totalCoinsWon);
    const nextProfile: PlayerProfile = {
      ...currentProfile,
      coins: nextCoins,
    };
    playerProfileRef.current = nextProfile;
    setPlayerProfile(nextProfile);
    savePlayerProfile(nextProfile);

    let unlockedAnySkin = false;
    let nextInv = skinInventoryRef.current;
    const ownedSet = new Set(nextInv.ownedSkinIds);
    for (const o of outcomes) {
      if (o.skinUnlocked && !ownedSet.has(o.skinUnlocked.id)) {
        ownedSet.add(o.skinUnlocked.id);
        unlockedAnySkin = true;
      }
    }
    if (unlockedAnySkin) {
      nextInv = {
        ownedSkinIds: Array.from(ownedSet),
        equippedByHousemate: { ...nextInv.equippedByHousemate },
      };
      skinInventoryRef.current = nextInv;
      setSkinInventory(nextInv);
      saveSkinInventory(nextInv);
    }

    let grantedBag = false;
    const nextBag: BagInventory = { ...bagItemsRef.current };
    for (const o of outcomes) {
      if (o.bagItemWon) {
        nextBag[o.bagItemWon] = Math.min(99, (nextBag[o.bagItemWon] ?? 0) + 1);
        grantedBag = true;
      }
    }
    if (grantedBag) {
      bagItemsRef.current = nextBag;
      setBagItems(nextBag);
      saveBagInventory(nextBag);
    }

    let grantedSaga = false;
    const nextSaga: SagaBoosterInventory = { ...sagaBoostersRef.current };
    for (const o of outcomes) {
      if (o.sagaBoosterWon) {
        nextSaga[o.sagaBoosterWon] = Math.min(99, (nextSaga[o.sagaBoosterWon] ?? 0) + 1);
        grantedSaga = true;
      }
    }
    if (grantedSaga) {
      sagaBoostersRef.current = nextSaga;
      setSagaBoosters(nextSaga);
      saveSagaBoosters(nextSaga);
    }

    const grandCount = outcomes.filter((o) => o.tier === 'jackpot').length;
    const prevStats = careerStatsRef.current;
    const nextStats: CareerStats = {
      ...prevStats,
      roletaSpins: (prevStats.roletaSpins ?? 0) + outcomes.length,
      roletaGrandPrizes: (prevStats.roletaGrandPrizes ?? 0) + grandCount,
    };
    careerStatsRef.current = nextStats;
    setCareerStats(nextStats);
    try {
      localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(nextStats));
    } catch {
      // ignore storage quota errors
    }

    scheduleCloudCoinsSync(unlockedAnySkin);
  }, [scheduleCloudCoinsSync]);

  const handleOpenCrate = useCallback((cost: number, outcome: CrateRewardOutcome) => {
    handleOpenCrates(cost, [outcome]);
  }, [handleOpenCrates]);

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
    scheduleCloudCoinsSync(false);

    const nextClaimed = Array.from(new Set([...claimedMailRewardIdsRef.current, ...claimed, mailId]));
    claimedMailRewardIdsRef.current = nextClaimed;
    saveClaimedMailRewardIds(nextClaimed);
    setClaimedMailRewardIds(nextClaimed);
    flushCloudUserSaveNow({ claimedMailIds: nextClaimed });
    sound.playPickup();
  }, [scheduleCloudCoinsSync, flushCloudUserSaveNow]);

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
        if (mpUserRef.current) {
          void updateCloudPlayerProfile(mpUserRef.current.uid, {
            coins: nextProfile.coins,
          })
            .then((prof) => setCloudProfile(prof))
            .catch(() => { });
        }
      }

      const rewardSkinIds = freshTiers
        .map((t) => t.skinRewardId)
        .filter((id): id is string => typeof id === 'string' && id.length > 0);
      let nextSkinInv: SkinInventory | undefined;
      if (rewardSkinIds.length > 0) {
        const curInv = skinInventoryRef.current;
        const ownedSet = new Set(curInv.ownedSkinIds);
        let added = false;
        for (const sid of rewardSkinIds) {
          if (!ownedSet.has(sid)) {
            ownedSet.add(sid);
            added = true;
          }
        }
        if (added) {
          nextSkinInv = {
            ownedSkinIds: Array.from(ownedSet),
            equippedByHousemate: { ...curInv.equippedByHousemate },
          };
          skinInventoryRef.current = nextSkinInv;
          setSkinInventory(nextSkinInv);
          saveSkinInventory(nextSkinInv);
        }
      }

      flushCloudUserSaveNow({
        careerStats: nextStats,
        ...(nextSkinInv ? { skinInventory: nextSkinInv } : {}),
      });
    }

    setConfessionRewards([]);
  }, [flushCloudUserSaveNow]);

  const persistCareerStats = useCallback((nextStats: CareerStats) => {
    careerStatsRef.current = nextStats;
    setCareerStats(nextStats);
    try {
      localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(nextStats));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const showRankToast = useCallback(
    (title: string, subtitle: string, tone: 'shield' | 'streak' | 'promo') => {
      if (rankToastTimerRef.current !== null) {
        window.clearTimeout(rankToastTimerRef.current);
      }
      setRankEventToast({ id: Date.now(), title, subtitle, tone });
      rankToastTimerRef.current = window.setTimeout(() => {
        setRankEventToast(null);
        rankToastTimerRef.current = null;
      }, 4200);
    },
    [],
  );

  const recordMatchHistory = useCallback(
    (entry: {
      mode: MatchHistoryMode;
      won: boolean;
      isDraw?: boolean;
      outcome?: RankedOutcomeSummary | null;
      coinsEarned: number;
      detail?: string;
    }) => {
      setMatchHistory((prev) =>
        appendMatchHistory(prev, {
          mode: entry.mode,
          won: entry.won,
          isDraw: entry.isDraw,
          starDelta: entry.outcome?.effectiveStarDelta ?? 0,
          shieldSaved: entry.outcome?.shieldSaved ?? false,
          streakBonus: entry.outcome?.streakBonus ?? false,
          coinsEarned: Math.max(0, Math.floor(entry.coinsEarned)),
          detail: entry.detail,
        }),
      );
    },
    [],
  );

  const handleTogglePinBadge = useCallback(
    (trackId: string) => {
      const prev = pinnedBadgeIdsRef.current;
      let next: string[];
      if (prev.includes(trackId)) {
        next = prev.filter((id) => id !== trackId);
      } else if (prev.length >= 3) {
        // Replace oldest pinned badge so tapping Pin always feels responsive
        next = [...prev.slice(1), trackId];
      } else {
        next = [...prev, trackId];
      }
      pinnedBadgeIdsRef.current = next;
      setPinnedBadgeIds(next);
      savePinnedBadgeIds(next);

      const uid = mpUserRef.current?.uid;
      if (uid) {
        void updateCloudPlayerProfile(uid, { pinnedBadgeIds: next })
          .then((prof) => setCloudProfile(prof))
          .catch(() => { });
        flushCloudUserSaveNow({ pinnedBadgeIds: next });
      }
    },
    [flushCloudUserSaveNow],
  );

  const awardStars = useCallback(
    (stars: number): RankedOutcomeSummary | null => {
      if (stars === 0) return null;
      const prevRank = rankStateRef.current;
      const outcome = applyRankedMatchOutcome(prevRank, stars);
      rankStateRef.current = outcome.nextState;
      setRankState(outcome.nextState);
      saveRankState(outcome.nextState);

      if (outcome.promotionRewardCoins > 0) {
        const prevProfile = playerProfileRef.current;
        const nextProfile: PlayerProfile = {
          ...prevProfile,
          coins: Math.max(0, prevProfile.coins + outcome.promotionRewardCoins),
        };
        playerProfileRef.current = nextProfile;
        setPlayerProfile(nextProfile);
        savePlayerProfile(nextProfile);
        scheduleCloudCoinsSync();
      }

      if (outcome.promotedTier) {
        const tierName = outcome.promotedTier.label;
        const parts: string[] = [];
        if (outcome.promotionRewardCoins > 0) {
          parts.push(`+${outcome.promotionRewardCoins} Coins`);
        }
        if (outcome.nextState.rankShields > prevRank.rankShields) {
          parts.push('+1 Rank Shield');
        }
        showRankToast(
          `Promoted to ${tierName}!`,
          parts.length > 0 ? parts.join(' · ') : 'New House Rank tier unlocked!',
          'promo',
        );
      } else if (outcome.shieldSaved) {
        showRankToast(
          'Rank Shield Activated!',
          `Star loss blocked · ${outcome.nextState.rankShields} Shield left`,
          'shield',
        );
      } else if (outcome.streakBonus) {
        showRankToast(
          `${outcome.nextState.winStreak}-Win Streak!`,
          'Hot streak bonus: +1 extra Rank ★ awarded!',
          'streak',
        );
      }

      return outcome;
    },
    [scheduleCloudCoinsSync, showRankToast],
  );

  const trackDailyQuest = useCallback((kind: DailyQuestId, amount = 1) => {
    if (amount <= 0) return;
    setDailyQuests(recordDailyQuestProgress(kind, amount));
  }, []);

  const handleCompleteArmWrestling = useCallback(
    (won: boolean, coinsEarned: number, meta?: { bestCombo?: number; isBoss?: boolean }) => {
      const gain = Math.max(0, Math.floor(coinsEarned));
      if (gain > 0) {
        const prevProfile = playerProfileRef.current;
        const nextProfile: PlayerProfile = {
          ...prevProfile,
          coins: prevProfile.coins + gain,
        };
        playerProfileRef.current = nextProfile;
        setPlayerProfile(nextProfile);
        savePlayerProfile(nextProfile);
      }

      const starsEarned = won ? (meta?.isBoss ? 2 : 1) : -1;
      const rankOutcome = awardStars(starsEarned);

      recordMatchHistory({
        mode: 'Arm Wrestling',
        won,
        outcome: rankOutcome,
        coinsEarned: gain + (rankOutcome?.promotionRewardCoins ?? 0),
        detail: meta?.isBoss ? 'Boss Match' : meta?.bestCombo ? `${meta.bestCombo}× Combo` : undefined,
      });

      const prevStats = careerStatsRef.current;
      const nextStats: CareerStats = {
        ...prevStats,
        armWrestlingPlayed: (prevStats.armWrestlingPlayed ?? 0) + 1,
        armWrestlingWins: (prevStats.armWrestlingWins ?? 0) + (won ? 1 : 0),
        armWrestlingBossWins:
          (prevStats.armWrestlingBossWins ?? 0) + (won && meta?.isBoss ? 1 : 0),
        armWrestlingBestCombo: Math.max(
          prevStats.armWrestlingBestCombo ?? 0,
          meta?.bestCombo ?? 0,
        ),
        totalStarsEarned: rankStateRef.current.stars,
      };
      persistCareerStats(nextStats);

      trackDailyQuest('arcade_play', 1);
      if (won) {
        trackDailyQuest('win_match', 1);
      }
      if (mpUserRef.current) {
        void recordMatchStatsToFirestore(mpUserRef.current.uid, {
          coins: gain,
          wins: won ? 1 : 0,
          matchesPlayed: 1,
          totalStarsEarnedAbsolute: rankStateRef.current.stars,
        })
          .then((prof) => {
            if (prof) setCloudProfile(prof);
          })
          .catch(() => { });
      }
    },
    [awardStars, persistCareerStats, recordMatchHistory, trackDailyQuest],
  );

  const handleCompleteBangka = useCallback(
    (won: boolean, coinsEarned: number, meta?: BangkaCompleteMeta) => {
      const gain = Math.max(0, Math.floor(coinsEarned));
      if (gain > 0) {
        const prevProfile = playerProfileRef.current;
        const nextProfile: PlayerProfile = {
          ...prevProfile,
          coins: prevProfile.coins + gain,
        };
        playerProfileRef.current = nextProfile;
        setPlayerProfile(nextProfile);
        savePlayerProfile(nextProfile);
      }

      const bonusTwoStar =
        won &&
        ((meta?.subMode === 'race' && (meta.livesRemaining ?? 0) >= 3) ||
          (meta?.subMode === 'infinite' && (meta.distanceMeters ?? 0) >= 2000));
      const starsEarned = won ? (bonusTwoStar ? 2 : 1) : -1;
      const rankOutcome = awardStars(starsEarned);

      recordMatchHistory({
        mode: meta?.subMode === 'infinite' ? 'Bangka Infinite' : 'Bangka Sea Race',
        won,
        outcome: rankOutcome,
        coinsEarned: gain + (rankOutcome?.promotionRewardCoins ?? 0),
        detail:
          meta?.subMode === 'infinite'
            ? `${meta.distanceMeters.toLocaleString()}m`
            : meta?.elapsedTime
              ? `${meta.elapsedTime.toFixed(1)}s`
              : undefined,
      });

      const prevStats = careerStatsRef.current;
      const nextStats: CareerStats = {
        ...prevStats,
        bangkaPlayed: (prevStats.bangkaPlayed ?? 0) + 1,
        bangkaWins: (prevStats.bangkaWins ?? 0) + (won ? 1 : 0),
        bangkaBestScore: Math.max(prevStats.bangkaBestScore ?? 0, meta?.score ?? 0),
        bangkaBestDist: Math.max(prevStats.bangkaBestDist ?? 0, meta?.distanceMeters ?? 0),
        totalStarsEarned: rankStateRef.current.stars,
      };
      persistCareerStats(nextStats);

      trackDailyQuest('arcade_play', 1);
      if (won) {
        trackDailyQuest('win_match', 1);
      }
      if (mpUserRef.current) {
        void recordMatchStatsToFirestore(mpUserRef.current.uid, {
          coins: gain,
          wins: won ? 1 : 0,
          matchesPlayed: 1,
          totalStarsEarnedAbsolute: rankStateRef.current.stars,
        })
          .then((prof) => {
            if (prof) setCloudProfile(prof);
          })
          .catch(() => { });
      }
    },
    [awardStars, persistCareerStats, recordMatchHistory, trackDailyQuest],
  );

  const handleCompleteSaga = useCallback(
    (
      won: boolean,
      coinsEarned: number,
      meta?: { score?: number; stars?: number; stageId?: SagaStageId; clearedLevel?: number },
    ) => {
      const gain = Math.max(0, Math.floor(coinsEarned));
      if (gain > 0) {
        const prevProfile = playerProfileRef.current;
        const nextProfile: PlayerProfile = {
          ...prevProfile,
          coins: prevProfile.coins + gain,
        };
        playerProfileRef.current = nextProfile;
        setPlayerProfile(nextProfile);
        savePlayerProfile(nextProfile);
      }

      const sagaStars = Math.max(0, Math.floor(meta?.stars ?? (won ? 1 : 0)));
      const rankStarsEarned = won ? (sagaStars >= 3 ? 2 : 1) : -1;
      const rankOutcome = awardStars(rankStarsEarned);

      recordMatchHistory({
        mode: 'Housemate Saga',
        won,
        outcome: rankOutcome,
        coinsEarned: gain + (rankOutcome?.promotionRewardCoins ?? 0),
        detail: meta?.clearedLevel
          ? `LV.${meta.clearedLevel}${meta.score ? ` · ${meta.score.toLocaleString()} pts` : ''}`
          : meta?.score
            ? `Score ${meta.score.toLocaleString()}`
            : undefined,
      });

      const prevStats = careerStatsRef.current;
      const resolvedStage: SagaStageId = meta?.stageId === 'timed' ? 'timed' : 'moves';
      const clearedLv = Math.max(1, Math.floor(meta?.clearedLevel ?? 1));
      const nextMovesLevel =
        won && resolvedStage === 'moves'
          ? Math.max(prevStats.sagaMovesLevel ?? 1, clearedLv + 1)
          : Math.max(1, prevStats.sagaMovesLevel ?? 1);
      const nextTimedLevel =
        won && resolvedStage === 'timed'
          ? Math.max(prevStats.sagaTimedLevel ?? 1, clearedLv + 1)
          : Math.max(1, prevStats.sagaTimedLevel ?? 1);

      const nextStats: CareerStats = {
        ...prevStats,
        sagaPlayed: (prevStats.sagaPlayed ?? 0) + 1,
        sagaWins: (prevStats.sagaWins ?? 0) + (won ? 1 : 0),
        sagaBestScore: Math.max(prevStats.sagaBestScore ?? 0, Math.floor(meta?.score ?? 0)),
        sagaStarsEarned: (prevStats.sagaStarsEarned ?? 0) + sagaStars,
        sagaMovesLevel: nextMovesLevel,
        sagaTimedLevel: nextTimedLevel,
        totalStarsEarned: rankStateRef.current.stars,
      };
      persistCareerStats(nextStats);

      trackDailyQuest('arcade_play', 1);
      if (won) {
        trackDailyQuest('win_match', 1);
      }
      if (mpUserRef.current) {
        void recordMatchStatsToFirestore(mpUserRef.current.uid, {
          coins: gain,
          wins: won ? 1 : 0,
          matchesPlayed: 1,
          totalStarsEarnedAbsolute: rankStateRef.current.stars,
        })
          .then((prof) => {
            if (prof) setCloudProfile(prof);
          })
          .catch(() => { });
      }
    },
    [awardStars, persistCareerStats, recordMatchHistory, trackDailyQuest],
  );

  const handleCompleteJigsaw = useCallback(
    (res: JigsawPuzzleResult) => {
      const gain = Math.max(0, Math.floor(res.coinsEarned));
      if (gain > 0) {
        const prevProfile = playerProfileRef.current;
        const nextProfile: PlayerProfile = {
          ...prevProfile,
          coins: prevProfile.coins + gain,
        };
        playerProfileRef.current = nextProfile;
        setPlayerProfile(nextProfile);
        savePlayerProfile(nextProfile);
      }
      const starsEarned = res.totalPieces >= 24 ? 2 : 1;
      const rankOutcome = awardStars(starsEarned);

      recordMatchHistory({
        mode: 'Jigsaw Puzzle',
        won: true,
        outcome: rankOutcome,
        coinsEarned: gain + (rankOutcome?.promotionRewardCoins ?? 0),
        detail: `${res.totalPieces} Pieces`,
      });

      const prevStats = careerStatsRef.current;
      persistCareerStats({
        ...prevStats,
        totalStarsEarned: rankStateRef.current.stars,
      });

      trackDailyQuest('arcade_play', 1);
      trackDailyQuest('win_match', 1);

      if (mpUserRef.current) {
        void recordMatchStatsToFirestore(mpUserRef.current.uid, {
          coins: gain,
          wins: 1,
          matchesPlayed: 1,
          totalStarsEarnedAbsolute: rankStateRef.current.stars,
        })
          .then((prof) => {
            if (prof) setCloudProfile(prof);
          })
          .catch(() => { });
      }
    },
    [awardStars, persistCareerStats, recordMatchHistory, trackDailyQuest],
  );

  // Auto-consume equipped Speed Soda at the start of an online Multiplayer Tag / Habulan match
  useEffect(() => {
    if (!onlineSnapshot || onlineSnapshot.mode !== 'tag' || onlineSnapshot.status !== 'playing') {
      lastMpTagSodaMatchKeyRef.current = '';
      if (!inSingleTagRef.current) {
        tagSpeedSodaReadyRef.current = false;
        setTagSpeedSodaReady(false);
      }
      return;
    }
    const matchKey = `${onlineSnapshot.code}:${onlineSnapshot.durationSec}`;
    if (lastMpTagSodaMatchKeyRef.current === matchKey) return;
    lastMpTagSodaMatchKeyRef.current = matchKey;

    if (equipSpeedSodaForTagRef.current && (bagItemsRef.current.speed_soda ?? 0) > 0) {
      tagSpeedSodaReadyRef.current = true;
      setTagSpeedSodaReady(true);
    } else {
      tagSpeedSodaReadyRef.current = false;
      setTagSpeedSodaReady(false);
    }
  }, [onlineSnapshot?.code, onlineSnapshot?.mode, onlineSnapshot?.status, onlineSnapshot?.durationSec]);

  const handleShipVoteCast = useCallback(() => {
    const prevStats = careerStatsRef.current;
    persistCareerStats({
      ...prevStats,
      shipVotesCast: (prevStats.shipVotesCast ?? 0) + 1,
    });
  }, [persistCareerStats]);

  const handleClaimDailyQuest = useCallback(
    (questId: DailyQuestId) => {
      const { coins, state } = claimDailyQuest(questId);
      dailyQuestsRef.current = state;
      setDailyQuests(state);
      if (coins <= 0) return;

      const prev = playerProfileRef.current;
      const nextProfile: PlayerProfile = {
        ...prev,
        coins: Math.max(0, prev.coins + coins),
      };
      playerProfileRef.current = nextProfile;
      setPlayerProfile(nextProfile);
      savePlayerProfile(nextProfile);

      const prevStats = careerStatsRef.current;
      const nextStats: CareerStats = {
        ...prevStats,
        dailyQuestsCompleted: (prevStats.dailyQuestsCompleted ?? 0) + 1,
      };
      persistCareerStats(nextStats);

      if (mpUserRef.current) {
        void updateCloudPlayerProfile(mpUserRef.current.uid, {
          coins: nextProfile.coins,
        })
          .then((prof) => setCloudProfile(prof))
          .catch(() => { });
      }
      flushCloudUserSaveNow({ dailyQuests: state, careerStats: nextStats });
      sound.playPickup();
    },
    [flushCloudUserSaveNow, persistCareerStats],
  );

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

      const rankOutcome = starsEarned !== 0 ? awardStars(starsEarned) : null;

      const historyMode: MatchHistoryMode = isMultiplayer
        ? 'Multiplayer'
        : res.mode === 'tag'
          ? 'Tag / Habulan'
          : res.mode === 'pasa_picha'
            ? 'Pasa-Picha'
            : res.mode === 'dowee_donut'
              ? 'Donut Dama'
              : 'Multiplayer';
      recordMatchHistory({
        mode: historyMode,
        won: me.won,
        isDraw,
        outcome: rankOutcome,
        coinsEarned: me.coinsEarned + (rankOutcome?.promotionRewardCoins ?? 0),
        detail:
          res.mode === 'tag'
            ? `${me.tags} tags`
            : res.mode === 'pasa_picha'
              ? `${me.hugs} pizzas`
              : res.mode === 'dowee_donut'
                ? `${me.tags} captures`
                : res.mode === 'bangka_race'
                  ? `Bangka 2P · ${me.hugs}m`
                  : undefined,
      });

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
        tagNoSaveWins:
          (prevStats.tagNoSaveWins ?? 0) +
          (res.mode === 'tag' && res.tagMode === 'no_save' && me.won ? 1 : 0),
        pasaPichaPlayed: prevStats.pasaPichaPlayed + (res.mode === 'pasa_picha' ? 1 : 0),
        pasaPichaWins: prevStats.pasaPichaWins + (res.mode === 'pasa_picha' && me.won ? 1 : 0),
        pasaPichaDeliveries:
          prevStats.pasaPichaDeliveries + (res.mode === 'pasa_picha' ? me.hugs : 0),
        pasaPichaTags: prevStats.pasaPichaTags + (res.mode === 'pasa_picha' ? me.tags : 0),
        donutPlayed: prevStats.donutPlayed + (res.mode === 'dowee_donut' ? 1 : 0),
        donutWins: prevStats.donutWins + (res.mode === 'dowee_donut' && me.won ? 1 : 0),
        donutCaptures: prevStats.donutCaptures + (res.mode === 'dowee_donut' ? me.tags : 0),
        donutKings: prevStats.donutKings + (res.mode === 'dowee_donut' ? me.bonks : 0),
        bangkaPlayed: (prevStats.bangkaPlayed ?? 0) + (res.mode === 'bangka_race' ? 1 : 0),
        bangkaWins: (prevStats.bangkaWins ?? 0) + (res.mode === 'bangka_race' && me.won ? 1 : 0),
        bangkaBestDist:
          res.mode === 'bangka_race'
            ? Math.max(prevStats.bangkaBestDist ?? 0, me.hugs)
            : (prevStats.bangkaBestDist ?? 0),
        jeoDefenderPlayed:
          prevStats.jeoDefenderPlayed + (res.mode === 'classic' && me.role === 'jeo_guard' ? 1 : 0),
        jeoDefenderWins:
          prevStats.jeoDefenderWins +
          (res.mode === 'classic' && me.role === 'jeo_guard' && me.won ? 1 : 0),
        jeoDefenderBonks:
          prevStats.jeoDefenderBonks +
          (res.mode === 'classic' && me.role === 'jeo_guard' ? me.bonks : 0),
        mpMatchesPlayed: prevStats.mpMatchesPlayed + (isMultiplayer ? 1 : 0),
        mpWins: prevStats.mpWins + (isMultiplayer && me.won ? 1 : 0),
        totalStarsEarned: rankStateRef.current.stars,
      };
      persistCareerStats(nextStats);
    },
    [awardStars, persistCareerStats, recordMatchHistory],
  );

  const syncMatchStatsToCloud = useCallback(
    (res: MultiplayerMatchResult, localUid: string) => {
      const signedInUid = mpUserRef.current?.uid ?? null;
      if (!signedInUid) return;
      const me = res.players.find((p) => p.uid === localUid);
      if (!me) return;
      if (me.won) {
        setCloudProfile((prev) => (prev ? { ...prev, wins: prev.wins + 1 } : prev));
        invalidateLeaderboardCache();
      }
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
        totalStarsEarnedAbsolute: rankStateRef.current.stars,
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

      const isDefender = summary.role === 'jeo';
      const won = isDefender ? stars > 0 : elapsedSec !== null;
      const spRankStars = getStarsForHugRound(won, stars);
      const rankOutcome = spRankStars !== 0 ? awardStars(spRankStars) : null;

      recordMatchHistory({
        mode: isDefender ? 'Hug (Jeo)' : 'Hug (Ronnie)',
        won,
        outcome: rankOutcome,
        coinsEarned: Math.max(0, coinsEarned) + (rankOutcome?.promotionRewardCoins ?? 0),
        detail: isDefender
          ? `${jeoHits} bonks · ${diff === 'chill' ? 'Easy' : diff === 'classic' ? 'Medium' : 'Hard'}`
          : `${huggedCount}/${HOUSEMATE_PROFILES.length} hugs`,
      });

      const prevStats = careerStatsRef.current;
      const nextStats: CareerStats = {
        ...prevStats,
        totalHugs: prevStats.totalHugs + (isDefender ? 0 : huggedCount),
        gehleeHugs: prevStats.gehleeHugs + (!isDefender && gehleeHugged ? 1 : 0),
        gamesPlayed: prevStats.gamesPlayed + (isDefender ? 0 : 1),
        gamesWon: prevStats.gamesWon + (!isDefender && won ? 1 : 0),
        dodgerWins: prevStats.dodgerWins + (!isDefender && won && jeoHits === 0 ? 1 : 0),
        threeStarWins: prevStats.threeStarWins + (!isDefender && won && stars >= 3 ? 1 : 0),
        comboHugs: prevStats.comboHugs + (isDefender ? 0 : comboHugs),
        powerupsCollected: prevStats.powerupsCollected + (isDefender ? 0 : powerupsCollected),
        jeoDefenderPlayed: prevStats.jeoDefenderPlayed + (isDefender ? 1 : 0),
        jeoDefenderWins: prevStats.jeoDefenderWins + (isDefender && won ? 1 : 0),
        jeoEasyWins: (prevStats.jeoEasyWins ?? 0) + (isDefender && won && diff === 'chill' ? 1 : 0),
        jeoMediumWins: (prevStats.jeoMediumWins ?? 0) + (isDefender && won && diff === 'classic' ? 1 : 0),
        jeoHardWins: (prevStats.jeoHardWins ?? 0) + (isDefender && won && diff === 'rush' ? 1 : 0),
        jeoDefenderBonks: prevStats.jeoDefenderBonks + (isDefender ? jeoHits : 0),
        jeoDefenderSaved: prevStats.jeoDefenderSaved + (isDefender ? (summary.savedCount ?? 0) : 0),
        totalStarsEarned: rankStateRef.current.stars,
      };
      persistCareerStats(nextStats);

      if (!isDefender && huggedCount > 0) {
        trackDailyQuest('hug_housemates', huggedCount);
      }
      if (won) {
        trackDailyQuest('win_match', 1);
      }
      if ((summary.kuyaEventsSurvived ?? 0) > 0) {
        trackDailyQuest('kuya_or_tag', summary.kuyaEventsSurvived ?? 0);
      }
      if (isDefender && jeoHits > 0) {
        trackDailyQuest('rescue_or_bonk', jeoHits);
      }

      // Sync single-player stats to Firestore (if signed in)
      // IMPORTANT: bonksLanded only counts bonks landed AS Jeo (Defender mode),
      // never times Ronnie got bonked by AI Jeo.
      const signedInUid = mpUserRef.current?.uid ?? null;
      if (signedInUid) {
        if (won) {
          setCloudProfile((prev) => (prev ? { ...prev, wins: prev.wins + 1 } : prev));
          invalidateLeaderboardCache();
        }
        const defenderBonks = isDefender ? jeoHits : 0;
        void recordMatchStatsToFirestore(signedInUid, {
          coins: Math.max(0, coinsEarned),
          totalHugs: isDefender ? 0 : huggedCount,
          gehleeHugs: !isDefender && gehleeHugged ? 1 : 0,
          wins: won ? 1 : 0,
          matchesPlayed: 1,
          bonksLanded: defenderBonks,
          tagsMade: 0,
          pizzaDeliveries: 0,
          donutCaptures: 0,
          donutKings: 0,
          totalStarsEarnedAbsolute: rankStateRef.current.stars,
        })
          .then((prof) => {
            if (prof) setCloudProfile(prof);
            if (defenderBonks > 0) invalidateLeaderboardCache();
          })
          .catch(() => { });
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

      let isNewBest = false;
      if (!isDefender) {
        const current = bestRecordsRef.current;
        const prev = current[diff];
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
      }
      return { isNewBest, newlyUnlockedBadges };
    },
    [awardStars, persistCareerStats, recordMatchHistory, trackDailyQuest],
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
      getHousemateRoster: () => housemateRosterRef.current,
      getPlayerCustomAvatar: () => resolveCustomAvatar(hugAvatarIdRef.current),
      onKuyaEventSurvived: () => trackDailyQuest('kuya_or_tag', 1),
      onSummonShea: () => {
        const prev = careerStatsRef.current;
        const next: CareerStats = {
          ...prev,
          summonSheaCount: (prev.summonSheaCount ?? 0) + 1,
        };
        careerStatsRef.current = next;
        setCareerStats(next);
        try {
          localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        flushCloudUserSaveNow({ careerStats: next });
      },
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
  }, [saveBestRecord, trackDailyQuest, flushCloudUserSaveNow]);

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
        if (me.won) trackDailyQuest('win_match', 1);
        if (res.mode === 'tag' && me.tags > 0) trackDailyQuest('kuya_or_tag', me.tags);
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
    const mpServerBase = getMultiplayerServerUrl();
    fetch(`${mpServerBase}/api/network-info`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { lanUrls?: string[] } | null) => {
        if (Array.isArray(data?.lanUrls)) setLanUrls(data.lanUrls);
      })
      .catch(() => { });

    // Connect right away as Guest so Same-Wi-Fi LAN devices don't need Google login
    client.connectGuest(guestUid, playerProfileRef.current.name || 'Housemate');

    let unsubCloudProfile: (() => void) | null = null;
    let unsubCloudUserSave: (() => void) | null = null;

    const applyLiveCloudUserSave = (userSave: CloudUserSave) => {
      if (hydratingCloudRef.current) return;
      hydratingCloudRef.current = true;
      try {
        // Monotonic merge for claimed badges (union so another device's claim sticks immediately)
        if (userSave.careerStats?.claimedBadgeIds?.length) {
          const prevStats = careerStatsRef.current;
          const merged = Array.from(
            new Set([
              ...prevStats.claimedBadgeIds,
              ...userSave.careerStats.claimedBadgeIds.filter((id): id is string => typeof id === 'string'),
            ]),
          );
          if (merged.length > prevStats.claimedBadgeIds.length) {
            const nextStats = mergeCareerStats(prevStats, userSave.careerStats);
            nextStats.claimedBadgeIds = merged;
            persistCareerStats(nextStats);
          }
        }

        // Monotonic merge for claimed/read built-in mails
        if (userSave.claimedMailIds?.length) {
          const prev = claimedMailRewardIdsRef.current;
          const merged = Array.from(new Set([...prev, ...userSave.claimedMailIds]));
          if (merged.length > prev.length) {
            claimedMailRewardIdsRef.current = merged;
            setClaimedMailRewardIds(merged);
            saveClaimedMailRewardIds(merged);
          }
        }
        if (userSave.readMailIds?.length) {
          const prev = readMailIdsRef.current;
          const merged = Array.from(new Set([...prev, ...userSave.readMailIds]));
          if (merged.length > prev.length) {
            readMailIdsRef.current = merged;
            setReadMailIds(merged);
            saveReadMailIds(merged);
          }
        }

        // Monotonic merge for same-day Daily Quests (claimed: local || cloud)
        if (userSave.dailyQuests && userSave.dailyQuests.dateKey === dailyQuestsRef.current.dateKey) {
          const cur = dailyQuestsRef.current;
          let changed = false;
          const nextQuests = cur.quests.map((lq) => {
            const cq = userSave.dailyQuests?.quests.find((q) => q.id === lq.id);
            if (!cq) return lq;
            const nextProgress = Math.min(lq.target, Math.max(lq.progress, cq.progress));
            const nextClaimed = lq.claimed || cq.claimed;
            if (nextProgress !== lq.progress || nextClaimed !== lq.claimed) {
              changed = true;
            }
            return { ...lq, progress: nextProgress, claimed: nextClaimed };
          });
          if (changed) {
            const nextDaily = { dateKey: cur.dateKey, quests: nextQuests };
            dailyQuestsRef.current = nextDaily;
            setDailyQuests(nextDaily);
            saveDailyQuestsState(nextDaily);
          }
        }

        // Union owned skins if unlocked on another device
        if (userSave.ownedSkinIds?.length) {
          const cur = skinInventoryRef.current;
          const mergedOwned = Array.from(new Set([...cur.ownedSkinIds, ...userSave.ownedSkinIds]));
          if (mergedOwned.length > cur.ownedSkinIds.length) {
            const nextInv: SkinInventory = {
              ownedSkinIds: mergedOwned,
              equippedByHousemate: cur.equippedByHousemate,
            };
            skinInventoryRef.current = nextInv;
            setSkinInventory(nextInv);
            saveSkinInventory(nextInv);
          }
        }
      } finally {
        window.setTimeout(() => {
          hydratingCloudRef.current = false;
        }, 0);
      }
    };

    const applyLiveCloudProfile = (profile: CloudPlayerProfile) => {
      setCloudProfile(profile);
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
      if (profile.wins > cs.mpWins + cs.gamesWon) {
        nextStats.mpWins = Math.max(cs.mpWins, profile.wins - nextStats.gamesWon);
        statsDirty = true;
      }
      if (profile.matchesPlayed > cs.mpMatchesPlayed) {
        nextStats.mpMatchesPlayed = profile.matchesPlayed;
        statsDirty = true;
      }
      if (profile.bonksLanded > cs.jeoDefenderBonks) {
        nextStats.jeoDefenderBonks = profile.bonksLanded;
        statsDirty = true;
      }
      if (profile.tagsMade > cs.tagTagsMade) {
        nextStats.tagTagsMade = profile.tagsMade;
        statsDirty = true;
      }
      if (profile.pizzaDeliveries > cs.pasaPichaDeliveries) {
        nextStats.pasaPichaDeliveries = profile.pizzaDeliveries;
        statsDirty = true;
      }
      if (profile.donutCaptures > cs.donutCaptures) {
        nextStats.donutCaptures = profile.donutCaptures;
        statsDirty = true;
      }
      if (profile.donutKings > cs.donutKings) {
        nextStats.donutKings = profile.donutKings;
        statsDirty = true;
      }
      if (statsDirty) persistCareerStats(nextStats);

      const pp = playerProfileRef.current;
      const localCoinsLocked =
        Date.now() < localCoinMutationUntilRef.current ||
        coinSyncInFlightRef.current ||
        coinSyncDirtyRef.current ||
        coinSyncTimerRef.current !== null;
      if (!localCoinsLocked && profile.coins > pp.coins) {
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
    };

    const hydrateLocalFromCloud = (
      profile: CloudPlayerProfile,
      userSave: CloudUserSave | null,
      mergeGuest: boolean,
    ): CloudUserSave => {
      hydratingCloudRef.current = true;
      setCloudProfile(profile);

      // 1. Player Profile (name + coins)
      const nextProfile: PlayerProfile = {
        name: (profile.displayName || playerProfileRef.current.name || 'Housemate').slice(0, 18),
        coins: Math.max(0, Math.floor(profile.coins)),
      };
      playerProfileRef.current = nextProfile;
      setPlayerProfile(nextProfile);
      savePlayerProfile(nextProfile);

      // 2. Owned & Equipped Skins
      const cloudOwned = new Set<string>([
        ...(userSave?.ownedSkinIds ?? []),
        ...Object.values(profile.equippedSkins ?? {}),
        ...Object.values(userSave?.equippedSkins ?? {}),
      ]);
      if (mergeGuest) {
        for (const id of skinInventoryRef.current.ownedSkinIds) {
          cloudOwned.add(id);
        }
      }
      const rawEquipped: Record<string, string> = mergeGuest
        ? {
            ...skinInventoryRef.current.equippedByHousemate,
            ...(profile.equippedSkins ?? {}),
            ...(userSave?.equippedSkins ?? {}),
          }
        : {
            ...(profile.equippedSkins ?? {}),
            ...(userSave?.equippedSkins ?? {}),
          };
      const cleanEquipped: Record<string, string> = {};
      for (const [hmId, skinId] of Object.entries(rawEquipped)) {
        if (cloudOwned.has(skinId)) cleanEquipped[hmId] = skinId;
      }
      const nextSkinInv: SkinInventory = {
        ownedSkinIds: Array.from(cloudOwned),
        equippedByHousemate: cleanEquipped,
      };
      skinInventoryRef.current = nextSkinInv;
      setSkinInventory(nextSkinInv);
      saveSkinInventory(nextSkinInv);
      engineRef.current?.syncEquippedSkins(nextSkinInv.equippedByHousemate);

      // 3. Full Career Stats & Claimed Achievement Badges
      const baseStats = mergeGuest ? careerStatsRef.current : emptyStats();
      const nextStats = mergeCareerStats(baseStats, userSave?.careerStats);
      nextStats.totalHugs = Math.max(nextStats.totalHugs, profile.totalHugs);
      nextStats.gehleeHugs = Math.max(nextStats.gehleeHugs, profile.gehleeHugs);
      nextStats.mpMatchesPlayed = Math.max(nextStats.mpMatchesPlayed, profile.matchesPlayed);
      nextStats.jeoDefenderBonks = Math.max(nextStats.jeoDefenderBonks, profile.bonksLanded);
      nextStats.tagTagsMade = Math.max(nextStats.tagTagsMade, profile.tagsMade);
      nextStats.pasaPichaDeliveries = Math.max(nextStats.pasaPichaDeliveries, profile.pizzaDeliveries);
      nextStats.donutCaptures = Math.max(nextStats.donutCaptures, profile.donutCaptures);
      nextStats.donutKings = Math.max(nextStats.donutKings, profile.donutKings);
      nextStats.totalStarsEarned = Math.max(
        nextStats.totalStarsEarned,
        profile.totalStarsEarned,
        userSave?.rankStars ?? 0,
      );
      if (profile.wins > nextStats.mpWins + nextStats.gamesWon) {
        nextStats.mpWins = Math.max(nextStats.mpWins, profile.wins - nextStats.gamesWon);
      }
      persistCareerStats(nextStats);

      // 4. Best Records
      const nextRecords = mergeBestRecords(
        mergeGuest ? bestRecordsRef.current : emptyRecords(),
        userSave?.bestRecords,
      );
      bestRecordsRef.current = nextRecords;
      setBestRecords(nextRecords);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextRecords));
      } catch {
        // ignore storage quota errors
      }

      // 5. Rank Stars (use authoritative cloud rankStars when present so -1 deductions persist cleanly)
      const cloudRankStars =
        userSave?.rankStars !== undefined
          ? userSave.rankStars
          : profile.totalStarsEarned > 0
            ? profile.totalStarsEarned
            : profile.wins;
      const nextRank: RankState = {
        ...(mergeGuest ? rankStateRef.current : createDefaultRankState()),
        stars: mergeGuest
          ? Math.max(cloudRankStars, rankStateRef.current.stars)
          : cloudRankStars,
      };
      nextStats.totalStarsEarned = nextRank.stars;
      persistCareerStats(nextStats);
      rankStateRef.current = nextRank;
      setRankState(nextRank);
      saveRankState(nextRank);

      // 5b. Pinned Showcase Badges
      const cloudPinned = profile.pinnedBadgeIds ?? userSave?.pinnedBadgeIds;
      const resolvedPinned = mergeGuest
        ? Array.from(new Set([...(cloudPinned ?? []), ...pinnedBadgeIdsRef.current])).slice(0, 3)
        : (cloudPinned ?? []).slice(0, 3);
      pinnedBadgeIdsRef.current = resolvedPinned;
      setPinnedBadgeIds(resolvedPinned);
      savePinnedBadgeIds(resolvedPinned);

      // 6. Favorite Character
      const nextFav =
        userSave?.favoriteCharacter ||
        profile.favoriteCharacter ||
        (mergeGuest ? favoriteCharacterRef.current : 'ronnie');
      favoriteCharacterRef.current = nextFav;
      setFavoriteCharacter(nextFav);
      saveFavoriteCharacter(nextFav);

      // 7. Custom Characters
      if (profile.customCharacters) {
        const cloudInv = profile.customCharacters;
        const localInv = customInventoryRef.current;
        const nextCustomInv: CustomCharacterInventory = mergeGuest
          ? (() => {
              const cloudIds = new Set(cloudInv.characters.map((c) => c.id));
              const mergedChars = [
                ...cloudInv.characters,
                ...localInv.characters.filter((c) => !cloudIds.has(c.id)),
              ];
              return {
                unlockedSlots: Math.max(cloudInv.unlockedSlots, localInv.unlockedSlots, mergedChars.length),
                characters: mergedChars,
                activeCustomId:
                  cloudInv.activeCustomId && mergedChars.some((c) => c.id === cloudInv.activeCustomId)
                    ? cloudInv.activeCustomId
                    : localInv.activeCustomId && mergedChars.some((c) => c.id === localInv.activeCustomId)
                      ? localInv.activeCustomId
                      : mergedChars[0]?.id ?? null,
              };
            })()
          : cloudInv;
        customInventoryRef.current = nextCustomInv;
        setCustomInventory(nextCustomInv);
        saveCustomCharacterInventory(nextCustomInv);
      } else if (!mergeGuest) {
        const emptyCustom: CustomCharacterInventory = {
          unlockedSlots: 0,
          characters: [],
          activeCustomId: null,
        };
        customInventoryRef.current = emptyCustom;
        setCustomInventory(emptyCustom);
        saveCustomCharacterInventory(emptyCustom);
      }

      // 8. Mail read/claimed & Daily Quests
      const nextClaimedMails = mergeGuest
        ? Array.from(new Set([...claimedMailRewardIdsRef.current, ...(userSave?.claimedMailIds ?? [])]))
        : Array.from(new Set(userSave?.claimedMailIds ?? []));
      claimedMailRewardIdsRef.current = nextClaimedMails;
      setClaimedMailRewardIds(nextClaimedMails);
      saveClaimedMailRewardIds(nextClaimedMails);

      const nextReadMails = mergeGuest
        ? Array.from(new Set([...readMailIdsRef.current, ...(userSave?.readMailIds ?? [])]))
        : Array.from(new Set(userSave?.readMailIds ?? []));
      readMailIdsRef.current = nextReadMails;
      setReadMailIds(nextReadMails);
      saveReadMailIds(nextReadMails);

      const localDaily = loadDailyQuestsState();
      let resolvedDaily = localDaily;
      if (userSave?.dailyQuests && userSave.dailyQuests.dateKey === localDaily.dateKey) {
        resolvedDaily = mergeGuest
          ? {
              dateKey: localDaily.dateKey,
              quests: localDaily.quests.map((lq) => {
                const cq = userSave.dailyQuests?.quests.find((q) => q.id === lq.id);
                if (!cq) return lq;
                return {
                  ...lq,
                  progress: Math.min(lq.target, Math.max(lq.progress, cq.progress)),
                  claimed: lq.claimed || cq.claimed,
                };
              }),
            }
          : userSave.dailyQuests;
      }
      dailyQuestsRef.current = resolvedDaily;
      setDailyQuests(resolvedDaily);
      saveDailyQuestsState(resolvedDaily);

      const resolvedBoosters = mergeGuest
        ? mergeSagaBoosters(sagaBoostersRef.current, userSave?.sagaBoosters)
        : sanitizeSagaBoosters(userSave?.sagaBoosters);
      sagaBoostersRef.current = resolvedBoosters;
      setSagaBoosters(resolvedBoosters);
      saveSagaBoosters(resolvedBoosters);

      const resolvedBagItems = mergeGuest
        ? mergeBagInventory(bagItemsRef.current, userSave?.bagItems)
        : sanitizeBagInventory(userSave?.bagItems);
      bagItemsRef.current = resolvedBagItems;
      setBagItems(resolvedBagItems);
      saveBagInventory(resolvedBagItems);
      if (resolvedBagItems.mop <= 0 && equipMopForHugRef.current) {
        equipMopForHugRef.current = false;
        setEquipMopForHug(false);
        saveEquipMopForHug(false);
      }
      if (resolvedBagItems.shield_charm <= 0 && equipShieldForHugRef.current) {
        equipShieldForHugRef.current = false;
        setEquipShieldForHug(false);
        saveEquipShieldForHug(false);
      }
      if ((resolvedBagItems.summon_shea ?? 0) <= 0 && equipSummonSheaForHugRef.current) {
        equipSummonSheaForHugRef.current = false;
        setEquipSummonSheaForHug(false);
        saveEquipSummonSheaForHug(false);
      }
      if (resolvedBagItems.speed_soda <= 0 && equipSpeedSodaForTagRef.current) {
        equipSpeedSodaForTagRef.current = false;
        setEquipSpeedSodaForTag(false);
        saveEquipSpeedSodaForTag(false);
      }

      const resolvedRoster = mergeGuest
        ? mergeHousemateRoster(housemateRosterRef.current, userSave?.housemateRoster)
        : sanitizeHousemateRoster(userSave?.housemateRoster);
      housemateRosterRef.current = resolvedRoster;
      setHousemateRoster(resolvedRoster);
      saveHousemateRoster(resolvedRoster);
      engineRef.current?.syncHousemateRoster();

      const resolvedSave: CloudUserSave = {
        ownedSkinIds: nextSkinInv.ownedSkinIds,
        equippedSkins: nextSkinInv.equippedByHousemate,
        careerStats: nextStats,
        bestRecords: nextRecords,
        rankStars: nextRank.stars,
        favoriteCharacter: nextFav,
        claimedMailIds: nextClaimedMails,
        readMailIds: nextReadMails,
        dailyQuests: resolvedDaily,
        sagaBoosters: resolvedBoosters,
        bagItems: resolvedBagItems,
        housemateRoster: resolvedRoster,
      };
      lastSavedCloudHashRef.current = JSON.stringify(resolvedSave);
      window.setTimeout(() => {
        hydratingCloudRef.current = false;
      }, 0);
      return resolvedSave;
    };

    const unsubAuth = subscribeToAuth(async (user) => {
      unsubCloudProfile?.();
      unsubCloudProfile = null;
      unsubCloudUserSave?.();
      unsubCloudUserSave = null;
      mpUserRef.current = user;
      setMpUser(user);
      setAuthError(null);
      if (!user) {
        setCloudProfile(null);
        setAuthInitialized(true);
        client.connectGuest(guestUid, playerProfileRef.current.name || 'Housemate');
        return;
      }

      const currentSessionMode = loadSessionMode();
      const shouldMergeGuest = currentSessionMode === 'guest';

      try {
        const localSaveSnapshot: CloudUserSave = {
          ownedSkinIds: skinInventoryRef.current.ownedSkinIds,
          equippedSkins: skinInventoryRef.current.equippedByHousemate,
          careerStats: careerStatsRef.current,
          bestRecords: bestRecordsRef.current,
          rankStars: rankStateRef.current.stars,
          favoriteCharacter: favoriteCharacterRef.current,
          claimedMailIds: claimedMailRewardIdsRef.current,
          readMailIds: readMailIdsRef.current,
          dailyQuests: dailyQuestsRef.current,
          sagaBoosters: sagaBoostersRef.current,
          bagItems: bagItemsRef.current,
          housemateRoster: housemateRosterRef.current,
          pinnedBadgeIds: pinnedBadgeIdsRef.current,
        };

        const { profile, userSave, isNewAccount } = await ensureCloudAccountSync(
          user,
          {
            displayName: playerProfileRef.current.name || user.displayName || 'Housemate',
            coins: playerProfileRef.current.coins,
            totalHugs: careerStatsRef.current.totalHugs,
            gehleeHugs: careerStatsRef.current.gehleeHugs,
            wins: careerStatsRef.current.mpWins + careerStatsRef.current.gamesWon,
            matchesPlayed: careerStatsRef.current.mpMatchesPlayed,
            pizzaDeliveries: careerStatsRef.current.pasaPichaDeliveries,
            donutCaptures: careerStatsRef.current.donutCaptures,
            donutKings: careerStatsRef.current.donutKings,
            bonksLanded: careerStatsRef.current.jeoDefenderBonks,
            tagsMade: careerStatsRef.current.tagTagsMade,
            totalStarsEarned: rankStateRef.current.stars,
            equippedSkins: skinInventoryRef.current.equippedByHousemate,
            favoriteCharacter: favoriteCharacterRef.current,
            customInventory: customInventoryRef.current,
            userSave: shouldMergeGuest ? localSaveSnapshot : undefined,
          },
          { mergeLocalGuest: shouldMergeGuest },
        );

        const resolvedSave = hydrateLocalFromCloud(profile, userSave, shouldMergeGuest);
        saveSessionMode('google');
        setWasSignedOut(false);

        // Push full cross-device save immediately if upgrading from Guest or migrating an existing Google account without userSave yet
        if (shouldMergeGuest || !userSave || isNewAccount) {
          void saveCloudUserSave(user.uid, resolvedSave).catch(() => { });
          if (shouldMergeGuest && Object.keys(resolvedSave.equippedSkins ?? {}).length > 0) {
            void updateCloudPlayerProfile(user.uid, {
              equippedSkins: resolvedSave.equippedSkins,
            }).catch(() => { });
          }
          if (shouldMergeGuest) {
            showToast('Guest progress synced to your Google account!');
          }
        }

        unsubCloudProfile = subscribeCloudPlayerProfile(user.uid, (liveProfile) => {
          if (liveProfile) applyLiveCloudProfile(liveProfile);
        });
        unsubCloudUserSave = subscribeCloudUserSave(user.uid, (liveSave) => {
          if (liveSave) applyLiveCloudUserSave(liveSave);
        });
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Unable to sync profile');
      } finally {
        setAuthInitialized(true);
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
      unsubCloudProfile?.();
      unsubCloudUserSave?.();
      unsubAuth();
      client.disconnect();
      mpClientRef.current = null;
    };
  }, [applyActivityStats, guestUid, persistCareerStats, syncMatchStatsToCloud, trackDailyQuest]);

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
        const me = res.players.find((p) => p.uid === runner.getLocalUid());
        if (me?.won) trackDailyQuest('win_match', 1);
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
  }, [applyActivityStats, syncMatchStatsToCloud, trackDailyQuest]);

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
        const me = res.players.find((p) => p.uid === LOCAL_TAG_UID);
        if (me?.won) trackDailyQuest('win_match', 1);
      },
      onRoomLabel: (label) => setSingleTagRoomLabel(label),
      onRescueMade: () => {
        trackDailyQuest('rescue_or_bonk', 1);
        const prev = careerStatsRef.current;
        persistCareerStats({
          ...prev,
          tagRescues: (prev.tagRescues ?? 0) + 1,
        });
      },
      onTagMade: () => trackDailyQuest('kuya_or_tag', 1),
    });
    localTagRef.current = runner;
    return () => {
      runner.detachCanvas();
      localTagRef.current = null;
    };
  }, [applyActivityStats, persistCareerStats, syncMatchStatsToCloud, trackDailyQuest]);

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

  const mpMode = roomSnapshot?.mode;
  const singleMiniMode = singleMiniSnapshot?.mode;
  useEffect(() => {
    let nextTrack: BgmTrack = 'menu';
    if (inMultiplayerMatch) {
      if (mpMode === 'pasa_picha') nextTrack = 'pizza';
      else if (mpMode === 'arm_wrestling') nextTrack = 'arm';
      else if (mpMode === 'dowee_donut') nextTrack = 'donut_saga';
      else nextTrack = 'hug_tag';
    } else if (inSingleMiniMatch) {
      nextTrack = singleMiniMode === 'pasa_picha' ? 'pizza' : 'donut_saga';
    } else if (inSingleTagMatch) {
      nextTrack = 'hug_tag';
    } else if (showArmWrestling) {
      nextTrack = 'arm';
    } else if (showHousemateSaga) {
      nextTrack = 'donut_saga';
    } else if (jigsawModal.open) {
      nextTrack = 'hug_tag';
    } else if (bangkaModal.open) {
      nextTrack = 'pizza';
    } else if (hud.phase !== 'TITLE_MENU') {
      nextTrack = 'hug_tag';
    } else {
      nextTrack = 'menu';
    }
    sound.setBgmTrack(nextTrack);
  }, [
    inMultiplayerMatch,
    mpMode,
    inSingleMiniMatch,
    singleMiniMode,
    inSingleTagMatch,
    showArmWrestling,
    showHousemateSaga,
    jigsawModal.open,
    bangkaModal.open,
    hud.phase,
  ]);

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
        if (e.code === 'Digit2' && !e.repeat) {
          handleTriggerSpeedSoda();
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
        if (e.code === 'Digit2' && !e.repeat) {
          handleTriggerSpeedSoda();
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
        if (e.code === 'Space' && !e.repeat) {
          engine.triggerHug();
        }
        if (e.code === 'KeyE' && !e.repeat) {
          engine.triggerKeyE();
        }
        if (e.code === 'Digit1' && !e.repeat) {
          engine.summonShea();
        }
        if (e.code === 'KeyF' && !e.repeat) {
          engine.triggerMopAttack();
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

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      if (isTypingTarget(e.target)) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest('[role="dialog"], [data-touch-controls="true"], header, button, a, select')) return;

      if (inSingleTagRef.current) {
        e.preventDefault();
        localTagRef.current?.triggerTagAction();
        return;
      }
      if (inMultiplayerMatchRef.current) {
        e.preventDefault();
        mpClientRef.current?.triggerAction();
        return;
      }
      const engine = engineRef.current;
      if (engine && engine.getPhase() === 'PLAYING') {
        e.preventDefault();
        engine.triggerHug();
      }
    };

    const onBlur = () => {
      engineRef.current?.clearInputs();
      mpClientRef.current?.clearInputs();
      localMiniRef.current?.clearInputs();
      localTagRef.current?.clearInputs();
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousedown', onMouseDown);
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
    const shouldUseMop =
      hugRole === 'ronnie' &&
      equipMopForHugRef.current &&
      (bagItemsRef.current.mop ?? 0) > 0;
    const shouldUseShield =
      !shouldUseMop &&
      hugRole === 'ronnie' &&
      equipShieldForHugRef.current &&
      (bagItemsRef.current.shield_charm ?? 0) > 0;
    const shouldUseSummonShea =
      !shouldUseMop &&
      !shouldUseShield &&
      hugRole === 'ronnie' &&
      equipSummonSheaForHugRef.current &&
      (bagItemsRef.current.summon_shea ?? 0) > 0;
    if (shouldUseMop || shouldUseShield || shouldUseSummonShea) {
      const nextMop = shouldUseMop
        ? Math.max(0, (bagItemsRef.current.mop ?? 0) - 1)
        : bagItemsRef.current.mop ?? 0;
      const nextShield = shouldUseShield
        ? Math.max(0, (bagItemsRef.current.shield_charm ?? 0) - 1)
        : bagItemsRef.current.shield_charm ?? 0;
      const nextShea = shouldUseSummonShea
        ? Math.max(0, (bagItemsRef.current.summon_shea ?? 0) - 1)
        : bagItemsRef.current.summon_shea ?? 0;
      const nextBag: BagInventory = {
        ...bagItemsRef.current,
        mop: nextMop,
        shield_charm: nextShield,
        summon_shea: nextShea,
      };
      bagItemsRef.current = nextBag;
      setBagItems(nextBag);
      saveBagInventory(nextBag);
      if (nextMop <= 0 && equipMopForHugRef.current) {
        equipMopForHugRef.current = false;
        setEquipMopForHug(false);
        saveEquipMopForHug(false);
      }
      if (nextShield <= 0 && equipShieldForHugRef.current) {
        equipShieldForHugRef.current = false;
        setEquipShieldForHug(false);
        saveEquipShieldForHug(false);
      }
      if (nextShea <= 0 && equipSummonSheaForHugRef.current) {
        equipSummonSheaForHugRef.current = false;
        setEquipSummonSheaForHug(false);
        saveEquipSummonSheaForHug(false);
      }
    }
    engineRef.current?.startGame(difficulty, hugRole, {
      startWithMop: shouldUseMop,
      startWithShield: shouldUseShield,
      startWithSummonShea: shouldUseSummonShea,
    });
  }, [difficulty, hugRole, isTouchClient]);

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
    const uid = mpUserRef.current?.uid;
    // Flush latest private cloud save before signing out so nothing is lost across devices
    if (uid) {
      const finalSave: CloudUserSave = {
        ownedSkinIds: skinInventoryRef.current.ownedSkinIds,
        equippedSkins: skinInventoryRef.current.equippedByHousemate,
        careerStats: careerStatsRef.current,
        bestRecords: bestRecordsRef.current,
        rankStars: rankStateRef.current.stars,
        favoriteCharacter: favoriteCharacterRef.current,
        claimedMailIds: claimedMailRewardIdsRef.current,
        readMailIds: readMailIdsRef.current,
        dailyQuests: dailyQuestsRef.current,
        sagaBoosters: sagaBoostersRef.current,
        bagItems: bagItemsRef.current,
        housemateRoster: housemateRosterRef.current,
        pinnedBadgeIds: pinnedBadgeIdsRef.current,
      };
      try {
        await saveCloudUserSave(uid, finalSave);
      } catch {
        // best-effort flush before sign out
      }
    }

    await signOutFirebase();

    // Cleanly reset local session storage & state so the next login starts fresh (no account bleed!)
    clearAllPlayerLocalStorage();
    lastSavedCloudHashRef.current = '';

    const cleanProfile: PlayerProfile = { name: '', coins: 0 };
    playerProfileRef.current = cleanProfile;
    setPlayerProfile(cleanProfile);

    const cleanStats = emptyStats();
    careerStatsRef.current = cleanStats;
    setCareerStats(cleanStats);

    const cleanRecords = emptyRecords();
    bestRecordsRef.current = cleanRecords;
    setBestRecords(cleanRecords);

    const cleanSkins = emptySkinInventory();
    skinInventoryRef.current = cleanSkins;
    setSkinInventory(cleanSkins);
    engineRef.current?.syncEquippedSkins({});

    const cleanCustom: CustomCharacterInventory = {
      unlockedSlots: 0,
      characters: [],
      activeCustomId: null,
    };
    customInventoryRef.current = cleanCustom;
    setCustomInventory(cleanCustom);
    hugAvatarIdRef.current = 'ronnie';
    setHugAvatarId('ronnie');

    const cleanRank: RankState = createDefaultRankState();
    rankStateRef.current = cleanRank;
    setRankState(cleanRank);
    setMatchHistory([]);
    pinnedBadgeIdsRef.current = [];
    setPinnedBadgeIds([]);

    favoriteCharacterRef.current = 'ronnie';
    setFavoriteCharacter('ronnie');
    readMailIdsRef.current = [];
    setReadMailIds([]);
    claimedMailRewardIdsRef.current = [];
    setClaimedMailRewardIds([]);
    setDailyQuests(loadDailyQuestsState());

    const cleanBoosters = emptySagaBoosters();
    sagaBoostersRef.current = cleanBoosters;
    setSagaBoosters(cleanBoosters);

    const cleanBag = emptyBagInventory();
    bagItemsRef.current = cleanBag;
    setBagItems(cleanBag);
    equipMopForHugRef.current = false;
    setEquipMopForHug(false);
    equipShieldForHugRef.current = false;
    setEquipShieldForHug(false);
    equipSummonSheaForHugRef.current = false;
    setEquipSummonSheaForHug(false);
    equipSpeedSodaForTagRef.current = false;
    setEquipSpeedSodaForTag(false);
    tagSpeedSodaReadyRef.current = false;
    setTagSpeedSodaReady(false);

    const cleanRoster = emptyHousemateRoster();
    housemateRosterRef.current = cleanRoster;
    setHousemateRoster(cleanRoster);
    engineRef.current?.syncHousemateRoster();

    setCloudProfile(null);
    setShowAchievements(false);
    setShowMultiplayer(false);
    setShowShop(false);
    setShowBagModal(false);
    setShowCustomization(false);
    setShowShipVoting(false);
    setShowLeaderboard(false);
    setShowMail(false);
    setShowDailyQuests(false);
    setMenuView('menu');
    setAuthError(null);
    setWasSignedOut(true);
  }, []);

  const handleEnterAsGuest = useCallback(
    (name: string) => {
      saveSessionMode('guest');
      setWasSignedOut(false);
      setAuthError(null);
      handleUpdatePlayerName(name);
    },
    [handleUpdatePlayerName],
  );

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
        const mpServerBase = getMultiplayerServerUrl();
        void fetch(`${mpServerBase}/api/profile`, {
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
  const showNamePrompt =
    mobileUnlocked && loadingDone && authInitialized && !mpUser && !playerProfile.name;
  const resolvedFavoriteChar = isCustomCharacterId(favoriteCharacter)
    ? favoriteCharacter
    : cloudProfile?.favoriteCharacter || favoriteCharacter;
  const syncedRankWins = useMemo(
    () => rankState.stars,
    [rankState.stars],
  );
  const dailyQuestClaimableCount = useMemo(
    () => getDailyQuestClaimableCount(dailyQuests),
    [dailyQuests],
  );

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

      {/* Login / Guest Gate Modal (New players & Post-Logout) */}
      {showNamePrompt && (
        <NamePromptModal
          onSubmitName={handleEnterAsGuest}
          onGoogleSignIn={() => void handleGoogleSignIn()}
          authLoading={authLoading}
          authError={authError}
          wasSignedOut={wasSignedOut}
        />
      )}

      {/* Full-viewport Game Stage (no top brown bar, no bottom footer bar) */}
      <main ref={stageRef} className="relative flex-1 min-h-0 w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          className="block w-full h-full"
          aria-label="The Housemates play arena"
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
            speedSodaReady={tagSpeedSodaReady}
            onTriggerSpeedSoda={handleTriggerSpeedSoda}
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
              tagSpeedSodaReadyRef.current = false;
              setTagSpeedSodaReady(false);
              localTagRef.current?.stop();
              setSingleTagResult(null);
            }}
            onStartAgain={() => {
              setSingleTagResult(null);
              tagSpeedSodaReadyRef.current = false;
              setTagSpeedSodaReady(false);
              localTagRef.current?.restart();
            }}
            onLeaveRoom={() => {
              tagSpeedSodaReadyRef.current = false;
              setTagSpeedSodaReady(false);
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
            if (roomSnapshot.mode === 'arm_wrestling' && roomSnapshot.armWrestling) {
              return (
                <Suspense fallback={null}>
                  <ArmWrestlingGame
                    equippedSkins={skinInventory.equippedByHousemate}
                    onlineSession={{
                      state: roomSnapshot.armWrestling,
                      myUid: mpLocalUid,
                      isHost: roomSnapshot.hostUid === mpLocalUid,
                      roomCode: roomSnapshot.code,
                      onStrike: (acc) => activeMp?.emitArmStrike(acc),
                      onReturnToLobby: () => {
                        setOnlineMatchResult(null);
                        activeMp?.returnToLobby();
                      },
                      onStartRematch: () => {
                        setOnlineMatchResult(null);
                        activeMp?.startMatch();
                      },
                    }}
                    onClose={() => {
                      activeMp?.leaveRoom();
                      setOnlineMatchResult(null);
                    }}
                    onCompleteMatch={() => {
                      // Coin rewards and stats are already recorded via the authoritative match:ended event
                    }}
                  />
                </Suspense>
              );
            }
            if (roomSnapshot.mode === 'bangka_race' && roomSnapshot.bangkaRace) {
              return (
                <Suspense fallback={null}>
                  <BangkaRaceGame
                    equippedSkins={skinInventory.equippedByHousemate}
                    customCharacters={customInventory.characters}
                    onlineSession={{
                      state: roomSnapshot.bangkaRace,
                      myUid: mpLocalUid,
                      isHost: roomSnapshot.hostUid === mpLocalUid,
                      roomCode: roomSnapshot.code,
                      onRow: () => activeMp?.emitBangkaRow(),
                      onBoost: () => activeMp?.emitBangkaBoost(),
                      onReturnToLobby: () => {
                        setOnlineMatchResult(null);
                        activeMp?.returnToLobby();
                      },
                      onStartRematch: () => {
                        setOnlineMatchResult(null);
                        activeMp?.startMatch();
                      },
                    }}
                    onClose={() => {
                      activeMp?.leaveRoom();
                      setOnlineMatchResult(null);
                    }}
                    onCompleteMatch={() => {
                      // Coin rewards and stats are recorded via the authoritative match:ended event
                    }}
                  />
                </Suspense>
              );
            }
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
                speedSodaReady={tagSpeedSodaReady}
                onTriggerSpeedSoda={handleTriggerSpeedSoda}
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
            hideSummonSheaButton={showTouchPad}
            onToggleMute={handleToggleMute}
            onPause={handlePause}
            onSummonShea={() => engineRef.current?.summonShea()}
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
            canHugNow={hud.canHugNow || Boolean(hud.canPickUpMop)}
            actionLabel={
              hud.role === 'jeo'
                ? 'Bonk'
                : hud.canPickUpMop
                  ? 'Grab'
                  : hud.hasStolenMop && !hud.canHugNow
                    ? 'Bonk'
                    : 'Hug'
            }
            actionKind={
              hud.role === 'jeo' || (hud.hasStolenMop && !hud.canHugNow && !hud.canPickUpMop)
                ? 'bonk'
                : 'hug'
            }
            actionCooldown={
              hud.role === 'jeo'
                ? hud.jeoActionCooldown ?? 0
                : hud.hasStolenMop && !hud.canHugNow
                  ? hud.mopAttackCooldown ?? 0
                  : 0
            }
            showSummonShea={hud.role !== 'jeo' && (hud.summonSheaCharges ?? 0) > 0}
            onSummonShea={() => engineRef.current?.summonShea()}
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
            coins={playerProfile.coins}
            difficulty={difficulty}
            bestRecords={bestRecords}
            careerStats={careerStats}
            rankState={rankState}
            rankWins={syncedRankWins}
            dailyQuestClaimableCount={dailyQuestClaimableCount}
            equippedSkins={skinInventory.equippedByHousemate}
            customCharacters={customInventory.characters}
            housemateRoster={housemateRoster}
            hugAvatarId={hugAvatarId}
            hugRole={hugRole}
            bagItemCount={
              (bagItems.mop ?? 0) +
              (bagItems.shield_charm ?? 0) +
              (bagItems.summon_shea ?? 0) +
              (bagItems.speed_soda ?? 0) +
              (sagaBoosters.fudgee ?? 0) +
              (sagaBoosters.pizza ?? 0) +
              (sagaBoosters.donut ?? 0) +
              (sagaBoosters.domino ?? 0)
            }
            mopCount={bagItems.mop}
            equipMopForHug={equipMopForHug}
            onToggleEquipMop={handleToggleEquipMop}
            shieldCount={bagItems.shield_charm}
            equipShieldForHug={equipShieldForHug}
            onToggleEquipShield={handleToggleEquipShield}
            summonSheaCount={bagItems.summon_shea}
            equipSummonSheaForHug={equipSummonSheaForHug}
            onToggleEquipSummonShea={handleToggleEquipSummonShea}
            speedSodaCount={bagItems.speed_soda}
            equipSpeedSodaForTag={equipSpeedSodaForTag}
            onToggleEquipSpeedSoda={handleToggleEquipSpeedSoda}
            unreadMailCount={
              allMailItems.filter((m) => !readMailIds.includes(m.id)).length
            }
            showNewbieInfoTip={showNewbieInfoTip && launchPopupStep === 'done'}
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
            onSelectHugRole={(nextRole) => {
              sound.playClick();
              setHugRole(nextRole);
            }}
            onStart={handleStart}
            onStartSoloTag={(opts: Omit<LocalTagStartOptions, 'displayName' | 'equippedSkins'>) => {
              sound.playClick();
              if (isTouchClient && (!isFullscreenActive() || window.innerHeight > window.innerWidth)) {
                void enterFullscreenLandscape();
              }
              setSingleTagResult(null);
              setSingleTagRoomLabel('Living Area');
              // Speed Soda is click-to-trigger (button or key [2]) during the match — do NOT consume at start
              const sodaReady =
                equipSpeedSodaForTagRef.current &&
                (bagItemsRef.current.speed_soda ?? 0) > 0;
              tagSpeedSodaReadyRef.current = sodaReady;
              setTagSpeedSodaReady(sodaReady);
              const activeCastIds = [
                'ronnie',
                'jeo',
                ...applyRosterToProfiles(HOUSEMATE_PROFILES, housemateRosterRef.current).map((p) => p.id),
                ...applyRosterToProfiles(NPC_PROFILES, housemateRosterRef.current).map((p) => p.id),
              ];
              localTagRef.current?.start({
                ...opts,
                activeCastIds,
                useSpeedSoda: false,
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
            onStartArmWrestling={(playerId, opponentId) => {
              sound.playClick();
              setArmPlayerId(playerId);
              setArmOpponentId(opponentId);
              setShowArmWrestling(true);
            }}
            onStartHousemateSaga={(stageId) => {
              sound.playClick();
              setSagaStageId(stageId);
              setShowHousemateSaga(true);
            }}
            onStartJigsawPuzzle={(opts) => {
              sound.playClick();
              setJigsawModal({
                open: true,
                forceNewRandom: Boolean(opts?.forceNewRandom),
                customPhoto: opts?.customPhoto ?? null,
              });
            }}
            onStartBangkaRace={(subMode, partnerId) => {
              sound.playClick();
              setBangkaModal({ open: true, subMode, partnerId });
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
            onOpenBag={() => {
              sound.playClick();
              setShowBagModal(true);
            }}
            onOpenShipVoting={() => {
              sound.playClick();
              setShowShipVoting(true);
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
            onOpenDailyQuests={() => {
              sound.playClick();
              setDailyQuests(loadDailyQuestsState());
              setShowDailyQuests(true);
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
              rankWins={syncedRankWins}
              muted={muted}
              touchControlsMode={touchControlsMode}
              user={mpUser}
              authLoading={authLoading}
              authError={authError}
              cloudProfile={cloudProfile}
              equippedSkins={skinInventory.equippedByHousemate}
              customCharacters={customInventory.characters}
              housemateRoster={housemateRoster}
              favoriteCharacter={resolvedFavoriteChar}
              matchHistory={matchHistory}
              pinnedBadgeIds={pinnedBadgeIds}
              onTogglePinBadge={handleTogglePinBadge}
              onToggleMute={handleToggleMute}
              onChangeTouchControlsMode={handleChangeTouchControlsMode}
              onGoogleSignIn={() => void handleGoogleSignIn()}
              onSignOut={() => void handleSignOut()}
              onSaveProfile={handleSaveProfile}
              onClaimRewards={handleStartConfessionClaim}
              onOpenMail={() => {
                setShowAchievements(false);
                setShowMail(true);
              }}
              onClose={() => setShowAchievements(false)}
            />
          )}

          {showCustomization && (
            <CustomizationModal
              open={showCustomization}
              coins={playerProfile.coins}
              inventory={customInventory}
              skinInventory={skinInventory}
              housemateRoster={housemateRoster}
              summonSheaCount={careerStats.summonSheaCount}
              onClose={() => setShowCustomization(false)}
              onBuySlot={handleBuyCustomSlot}
              onSaveCharacter={handleSaveCustomCharacter}
              onSelectActiveCustom={handleSelectActiveCustom}
              onEquipSkin={handleEquipSkin}
              onEquipShopHousemate={handleEquipShopHousemate}
              onUnequipShopHousemate={handleUnequipShopHousemate}
              onOpenBadges={() => {
                setShowCustomization(false);
                setShowAchievements(true);
              }}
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

        <DailyQuestsModal
          open={showDailyQuests}
          state={dailyQuests}
          onClaimQuest={handleClaimDailyQuest}
          onRefreshRollover={() => {
            const fresh = loadDailyQuestsState();
            dailyQuestsRef.current = fresh;
            setDailyQuests(fresh);
          }}
          onClose={() => setShowDailyQuests(false)}
        />

        <Suspense fallback={null}>
          <LeaderboardModal
            open={showLeaderboard}
            user={mpUser}
            localUid={mpLocalUid}
            authLoading={authLoading}
            cloudProfile={cloudProfile}
            rankWins={syncedRankWins}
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
          sagaBoosters={sagaBoosters}
          bagItems={bagItems}
          housemateRoster={housemateRoster}
          summonSheaCount={careerStats.summonSheaCount}
          initialTab={shopInitialTab}
          onBuySkin={handleBuySkin}
          onBuySagaBooster={handleBuySagaBooster}
          onBuyBagItem={handleBuyBagItem}
          onBuyHousemate={handleBuyHousemate}
          onOpenBadges={() => {
            setShowShop(false);
            setShowAchievements(true);
          }}
          onOpenCustomize={() => {
            setShowShop(false);
            setShowCustomization(true);
          }}
          onSpendRoletaCoins={handleSpendRoletaCoins}
          onOpenCrate={handleOpenCrate}
          onOpenCrates={handleOpenCrates}
          onClose={() => setShowShop(false)}
        />

        <BagModal
          open={showBagModal}
          bagItems={bagItems}
          sagaBoosters={sagaBoosters}
          equipMopForHug={equipMopForHug}
          equipShieldForHug={equipShieldForHug}
          equipSummonSheaForHug={equipSummonSheaForHug}
          equipSpeedSodaForTag={equipSpeedSodaForTag}
          onToggleEquipMop={handleToggleEquipMop}
          onToggleEquipShield={handleToggleEquipShield}
          onToggleEquipSummonShea={handleToggleEquipSummonShea}
          onToggleEquipSpeedSoda={handleToggleEquipSpeedSoda}
          onOpenShop={() => {
            setShowBagModal(false);
            setShopInitialTab('all');
            setShowShop(true);
          }}
          onClose={() => setShowBagModal(false)}
        />

        <Suspense fallback={null}>
          {showArmWrestling && (
            <ArmWrestlingGame
              initialPlayerId={armPlayerId}
              initialOpponentId={armOpponentId}
              equippedSkins={skinInventory.equippedByHousemate}
              onClose={() => setShowArmWrestling(false)}
              onCompleteMatch={handleCompleteArmWrestling}
            />
          )}
        </Suspense>

        <Suspense fallback={null}>
          {showHousemateSaga && (
            <HousemateSagaGame
              initialStageId={sagaStageId}
              initialLevel={
                sagaStageId === 'timed'
                  ? Math.max(1, careerStats.sagaTimedLevel ?? 1)
                  : Math.max(1, careerStats.sagaMovesLevel ?? 1)
              }
              equippedSkins={skinInventory.equippedByHousemate}
              boosterInventory={sagaBoosters}
              onConsumeBooster={handleConsumeSagaBooster}
              onClose={() => setShowHousemateSaga(false)}
              onCompleteMatch={handleCompleteSaga}
            />
          )}
        </Suspense>

        <Suspense fallback={null}>
          {jigsawModal.open && (
            <JigsawPuzzleGame
              open={jigsawModal.open}
              coins={playerProfile.coins}
              forceNewRandom={jigsawModal.forceNewRandom}
              initialCustomPhoto={jigsawModal.customPhoto}
              onComplete={handleCompleteJigsaw}
              onClose={() =>
                setJigsawModal({ open: false, forceNewRandom: false, customPhoto: null })
              }
            />
          )}
        </Suspense>

        <Suspense fallback={null}>
          {bangkaModal.open && (
            <BangkaRaceGame
              subMode={bangkaModal.subMode}
              partnerId={bangkaModal.partnerId}
              equippedSkins={skinInventory.equippedByHousemate}
              customCharacters={customInventory.characters}
              onCompleteMatch={handleCompleteBangka}
              onClose={() => setBangkaModal((prev) => ({ ...prev, open: false }))}
            />
          )}
        </Suspense>

        <Suspense fallback={null}>
          {showShipVoting && (
            <ShipVotingModal
              open={showShipVoting}
              uid={mpUser?.uid ?? null}
              equippedSkins={skinInventory.equippedByHousemate}
              onVoteCast={handleShipVoteCast}
              onRequireSignIn={() => {
                setShowShipVoting(false);
                void handleGoogleSignIn();
              }}
              onClose={() => setShowShipVoting(false)}
            />
          )}
        </Suspense>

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
              rankStars={syncedRankWins}
              equippedSkins={skinInventory.equippedByHousemate}
              customCharacters={customInventory.characters}
              housemateRoster={housemateRoster}
              sessionTransport="online"
              serverConnected={mpConnected}
              lanUrls={lanUrls}
              publicRooms={publicRooms}
              roomSnapshot={roomSnapshot}
              errorToast={mpErrorToast}
              maintenanceMessage={MULTIPLAYER_MAINTENANCE_MESSAGE}
              speedSodaCount={bagItems.speed_soda}
              equipSpeedSodaForTag={equipSpeedSodaForTag}
              onToggleEquipSpeedSoda={handleToggleEquipSpeedSoda}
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
                tagMode?: 'rescue' | 'no_save';
                bangkaSubMode?: 'race' | 'infinite';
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
              onSetTagRole={(role) => {
                mpClientRef.current?.setTagRole(role);
              }}
            />
          )}

          {showSingleMiniModal && !inSingleMiniMatch && !inSingleTagMatch && !inMultiplayerMatch && (
            <SingleMiniGameModal
              open={showSingleMiniModal && !inSingleMiniMatch && !inSingleTagMatch && !inMultiplayerMatch}
              initialMode={singleMiniInitialMode}
              equippedSkins={skinInventory.equippedByHousemate}
              customCharacters={customInventory.characters}
              housemateRoster={housemateRoster}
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

        {mobileUnlocked &&
          loadingDone &&
          !showNamePrompt &&
          Boolean(playerProfile.name) &&
          hud.phase === 'TITLE_MENU' &&
          !inMultiplayerMatch &&
          !inSingleMiniMatch &&
          !inSingleTagMatch &&
          !showShop &&
          launchPopupStep === 'disclaimer' && (
            <FanDisclaimerModal
              onContinue={() => {
                sound.playClick();
                setLaunchPopupStep('promo');
              }}
            />
          )}

        {mobileUnlocked &&
          loadingDone &&
          !showNamePrompt &&
          Boolean(playerProfile.name) &&
          hud.phase === 'TITLE_MENU' &&
          !inMultiplayerMatch &&
          !inSingleMiniMatch &&
          !inSingleTagMatch &&
          !showShop &&
          launchPopupStep === 'promo' && (
            <RoletaPromoModal
              ownedSkinIds={skinInventory.ownedSkinIds}
              onDrawNow={() => {
                sound.playClick();
                setLaunchPopupStep('done');
                setShopInitialTab('crates');
                setShowShop(true);
              }}
              onClose={() => {
                sound.playClick();
                setLaunchPopupStep('done');
              }}
            />
          )}

        {rankEventToast && (
          <div
            key={rankEventToast.id}
            role="status"
            className="fixed top-[max(0.75rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-[75] pointer-events-none px-3 w-full max-w-sm flex justify-center animate-pop-in"
          >
            <div
              className={`px-4 py-2 rounded-2xl border-2 border-[#2B1B12] shadow-[0_4px_0_#2B1B12,0_12px_28px_rgba(0,0,0,0.35)] text-center ${
                rankEventToast.tone === 'shield'
                  ? 'bg-[#DBEAFE] text-[#1E3A8A]'
                  : rankEventToast.tone === 'promo'
                    ? 'bg-[#FEF3C7] text-[#78350F]'
                    : 'bg-[#FFEDD5] text-[#9A3412]'
              }`}
            >
              <div className="font-display text-sm font-bold leading-tight">
                {rankEventToast.title}
              </div>
              <div className="text-[11px] font-extrabold opacity-90">
                {rankEventToast.subtitle}
              </div>
            </div>
          </div>
        )}

        <OfflineIndicator />
      </main>
    </div>
  );
}

export default App;
