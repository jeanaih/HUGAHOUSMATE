import { type ComponentType, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  Coffee,
  Crown,
  Dices,
  FastForward,
  Gamepad2,
  HelpCircle,
  Heart,
  Loader2,
  Lock,
  Maximize2,
  Pizza,
  Puzzle,
  RotateCw,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { FlexedArmIcon } from './ArmWrestleIcon';
import {
  applyEquippedSkinToProfile,
  COIN_GEHLEE_HUG,
  COIN_PER_HUG,
  HOUSEMATE_PROFILES,
  isSecretSkinVisible,
  JEO_HITS_PER_COIN_PENALTY,
  NPC_PROFILES,
  SHOP_SKINS,
  SKIN_RARITY_META,
} from '../game/config';
import {
  emptyBagInventory,
  HOUSE_SHOP_ITEMS,
  type BagInventory,
  type BagItemId,
  type HouseShopItem,
} from '../game/bagItems';
import {
  emptySagaBoosters,
  SAGA_BOOSTER_SHOP_ITEMS,
  type SagaBoosterId,
  type SagaBoosterInventory,
  type SagaBoosterShopItem,
} from '../game/sagaBoosters';
import {
  emptyHousemateRoster,
  SHOP_HOUSEMATE_PROFILES,
  SHOP_HOUSEMATES,
  type HousemateRosterState,
  type ShopHousemateDef,
} from '../game/newHousemates';
import { sound } from '../game/sound';
import type { HousemateSkin, SkinInventory } from '../game/types';
import { CoinBadge, GameCoinIcon } from './CoinBadge';
import {
  HousemateFigure,
  HousematePortrait,
  JeoFigure,
  JeoPortrait,
  RonnieFigure,
  RonniePortrait,
} from './CharacterAvatar';
import { GamepadSettingsPanel } from './GamepadSettings';
import { RANK_TIERS } from '../game/rank';
import { RankTierIcon } from './RankBadgeCard';
import { BagItemIcon, SagaBoosterIcon } from './SagaBoosterIcons';
import { ItemPreviewModal, type PreviewModalPayload } from './CharacterPreviewModal';

function isIOSBrowser(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent.toLowerCase();
  return (
    /iphone|ipad|ipod/.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1)
  );
}

function isStandaloneDisplay(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

type FullscreenDoc = Document & {
  webkitFullscreenElement?: Element | null;
  mozFullScreenElement?: Element | null;
  msFullscreenElement?: Element | null;
};

type FullscreenEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
  mozRequestFullScreen?: () => Promise<void> | void;
  msRequestFullscreen?: () => Promise<void> | void;
};

type LegacyScreen = Screen & {
  lockOrientation?: (orientation: string | string[]) => boolean;
  webkitLockOrientation?: (orientation: string | string[]) => boolean;
  mozLockOrientation?: (orientation: string | string[]) => boolean;
  msLockOrientation?: (orientation: string | string[]) => boolean;
};

export function isFullscreenActive(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDoc;
  return Boolean(
    doc.fullscreenElement ||
    doc.webkitFullscreenElement ||
    doc.mozFullScreenElement ||
    doc.msFullscreenElement,
  );
}

export async function lockDeviceLandscape(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const orientation = screen.orientation as
      | (ScreenOrientation & { lock?: (orientation: string) => Promise<void> })
      | undefined;
    if (orientation?.lock) {
      try {
        await orientation.lock('landscape');
        return true;
      } catch {
        try {
          await orientation.lock('landscape-primary');
          return true;
        } catch {
          // continue to legacy fallbacks
        }
      }
    }
    const legacy = screen as LegacyScreen;
    const legacyLock =
      legacy.lockOrientation ||
      legacy.webkitLockOrientation ||
      legacy.mozLockOrientation ||
      legacy.msLockOrientation;
    if (typeof legacyLock === 'function') {
      return Boolean(legacyLock.call(screen, ['landscape-primary', 'landscape-secondary']));
    }
  } catch {
    // OS/browser blocked programmatic orientation lock (e.g. iOS Safari)
  }
  return false;
}

function waitForFullscreenReady(timeoutMs = 450): Promise<void> {
  if (isFullscreenActive() || typeof document === 'undefined') {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange);
      window.clearTimeout(timer);
      resolve();
    };
    const onChange = () => {
      if (isFullscreenActive()) finish();
    };
    const timer = window.setTimeout(finish, timeoutMs);
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
  });
}

export async function enterFullscreenLandscape(): Promise<boolean> {
  try {
    const docEl = document.documentElement as FullscreenEl;
    if (!isFullscreenActive()) {
      const waitReady = waitForFullscreenReady(450);
      if (docEl.requestFullscreen) {
        try {
          await docEl.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
        } catch {
          await docEl.requestFullscreen();
        }
      } else if (docEl.webkitRequestFullscreen) {
        await docEl.webkitRequestFullscreen();
      } else if (docEl.mozRequestFullScreen) {
        await docEl.mozRequestFullScreen();
      } else if (docEl.msRequestFullscreen) {
        await docEl.msRequestFullscreen();
      }
      await waitReady;
    }

    const locked = await lockDeviceLandscape();
    if (!locked && isFullscreenActive()) {
      // Android tablets/phones sometimes finish resizing ~60ms after fullscreenchange
      window.setTimeout(() => {
        void lockDeviceLandscape();
      }, 80);
    }
    return isFullscreenActive() || locked;
  } catch {
    return false;
  }
}

interface MobileFullscreenGateProps {
  isPortrait: boolean;
  onUnlocked: () => void;
}

export function MobileFullscreenGate({ isPortrait, onUnlocked }: MobileFullscreenGateProps) {
  const [trying, setTrying] = useState(false);
  const ios = isIOSBrowser();
  const standalone = isStandaloneDisplay();

  const handleEnter = async () => {
    setTrying(true);
    // Unlock audio synchronously within the user tap before any await (critical for iOS Safari)
    sound.unlockAll();
    await enterFullscreenLandscape();
    setTrying(false);
    onUnlocked();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#221710] px-6 text-center text-[#FFF9EE] select-none animate-backdrop-in">
      <div className="w-full max-w-md rounded-3xl bg-[#FFF9EE] text-[#2B1B12] border-[3.5px] border-[#2B1B12] shadow-[0_8px_0_#2B1B12,0_24px_48px_rgba(0,0,0,0.55)] p-6 sm:p-7 animate-pop-in">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#FDE68A] border-2 border-[#2B1B12] flex items-center justify-center text-[#9A4B16] shadow-[0_2px_0_#2B1B12]">
          {isPortrait ? <RotateCw className="w-7 h-7" /> : <Maximize2 className="w-7 h-7" />}
        </div>

        <h1 className="mt-3 font-display text-3xl sm:text-4xl font-bold leading-tight tracking-tight uppercase title-stroke">
          <span className="text-[#E83663]">THE</span>{' '}
          <span className="text-[#244EC2]">HOUSEMATES</span>
        </h1>

        <p className="mt-2 text-sm font-bold text-[#5A3F2D] leading-snug">
          {ios
            ? isPortrait
              ? standalone
                ? 'Turn off Portrait Lock in iOS Control Center, rotate your iPhone/iPad sideways, then tap below.'
                : 'Open in Safari, turn off Portrait Orientation Lock, and rotate sideways. (iOS blocks auto-landscape.)'
              : 'Tap below to enable game audio and enter the PBB House!'
            : isPortrait
              ? 'Rotate your phone to Landscape and tap below to play in fullscreen.'
              : 'Tap below to enter Fullscreen Landscape mode for the best controls.'}
        </p>

        <p className="mt-2 text-[10px] sm:text-xs font-bold text-[#6E513E] px-2">
          {ios
            ? '💡 Tip: Avoid in-app browsers (TikTok/Messenger) — open in Safari to rotate sideways'
            : '💡 Open in Chrome browser for better experience (not third-party browser)'}
        </p>

        <button
          type="button"
          onClick={handleEnter}
          disabled={trying}
          className="mt-4 sm:mt-5 w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-[#D92654] hover:bg-[#C41E49] text-white font-display text-xl font-bold border-[3px] border-[#2B1B12] shadow-[0_5px_0_#2B1B12] cursor-pointer whitespace-nowrap ui-btn"
        >
          <Maximize2 className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>
            {trying
              ? 'Opening...'
              : ios
                ? 'Tap to Play & Enable Sound'
                : 'Click to Fullscreen Landscape'}
          </span>
        </button>
      </div>
    </div>
  );
}

interface LoadingScreenProps {
  equippedSkins?: Record<string, string>;
  onComplete: () => void;
}

export function LoadingScreen({ equippedSkins, onComplete }: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const start = performance.now();
    const durationMs = 2600;
    let raf = 0;
    let doneTimer = 0;
    let finished = false;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / durationMs);
      // Smooth cubic ease-out so the bar & percentage glide naturally to 100%
      const eased = 1 - Math.pow(1 - t, 2.2);
      const pct = t >= 1 ? 100 : eased * 100;
      setProgress(pct);

      if (t >= 1) {
        if (!finished) {
          finished = true;
          doneTimer = window.setTimeout(() => {
            onCompleteRef.current();
          }, 180);
        }
      } else {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      if (doneTimer) window.clearTimeout(doneTimer);
    };
  }, []);

  // All 18 cast members peeking inward from all 4 sides of the screen
  const allProfiles = [...HOUSEMATE_PROFILES, ...NPC_PROFILES];
  const byId = (id: string) => {
    const found = allProfiles.find((p) => p.id === id);
    return found ? applyEquippedSkinToProfile(found, equippedSkins) : null;
  };

  const renderPeekFigure = (id: string, pose: 'wave' | 'idle' | 'hug' | 'walk' | 'mop', className: string) => {
    if (id === 'ronnie') {
      const ronniePose = pose === 'mop' || pose === 'idle' ? 'wave' : pose;
      return <RonnieFigure pose={ronniePose} skinId={equippedSkins?.ronnie} className={className} />;
    }
    if (id === 'jeo') {
      const jeoPose = pose === 'mop' ? 'mop' : 'guard';
      return <JeoFigure pose={jeoPose} skinId={equippedSkins?.jeo} className={className} />;
    }
    const prof = byId(id);
    if (!prof) return null;
    return <HousemateFigure profile={prof} pose={pose === 'walk' ? 'walk' : 'idle'} className={className} />;
  };

  // Group all 18 unique IDs: Jeo, Gehlee, Primo, Victoria, Nathan on BOTTOM edge!
  const bottomCast = ['jeo', 'gehlee', 'primo', 'victoria', 'nathan'];
  const bottomSet = new Set(bottomCast);
  const otherIds: string[] = [
    'ronnie',
    ...HOUSEMATE_PROFILES.map((p) => p.id),
    ...NPC_PROFILES.map((p) => p.id),
  ].filter((id) => !bottomSet.has(id));

  const topCast = otherIds.slice(0, 5);
  const leftCast = otherIds.slice(5, 9);
  const rightCast = otherIds.slice(9, 13);

  const figSize =
    'w-24 h-28 sm:w-32 sm:h-36 lg:w-40 lg:h-48 xl:w-48 xl:h-56 drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)]';

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-br from-[#3A261A] via-[#2B1F17] to-[#1F1510] px-4 py-3 text-center select-none overflow-hidden">
      {/* Warm radial glow + subtle halftone rays behind center title */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(251,191,36,0.22)_0%,rgba(217,38,84,0.1)_38%,transparent_72%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-[560px] h-[560px] rounded-full bg-[#F59E0B]/15 blur-3xl"
      />

      {/* TOP EDGE — 5 Big Cast Peeking Downward */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 sm:-top-14 lg:-top-16 inset-x-0 flex items-start justify-around px-6 sm:px-14 lg:px-24 z-10"
      >
        {topCast.map((id, i) => {
          const rot = [-12, -5, 0, 6, 13][i] ?? 0;
          return (
            <div
              key={`top-${id}`}
              style={{ transform: `rotate(${180 + rot}deg)` }}
            >
              <div
                className="animate-bounce"
                style={{
                  animationDuration: `${2.4 + (i % 3) * 0.45}s`,
                  animationDelay: `${i * 0.14}s`,
                }}
              >
                {renderPeekFigure(id, 'wave', figSize)}
              </div>
            </div>
          );
        })}
      </div>

      {/* BOTTOM EDGE — Jeo, Gehlee, Primo, Victoria, Nathan Peeking Upward */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 sm:-bottom-14 lg:-bottom-16 inset-x-0 flex items-end justify-around px-6 sm:px-14 lg:px-24 z-10"
      >
        {bottomCast.map((id, i) => {
          const rot = [-10, -4, 0, 4, 10][i] ?? 0;
          return (
            <div
              key={`bot-${id}`}
              style={{ transform: `rotate(${rot}deg)` }}
            >
              <div
                className="animate-bounce"
                style={{
                  animationDuration: `${2.6 + (i % 3) * 0.4}s`,
                  animationDelay: `${i * 0.16}s`,
                }}
              >
                {renderPeekFigure(id, id === 'jeo' ? 'mop' : 'walk', figSize)}
              </div>
            </div>
          );
        })}
      </div>

      {/* LEFT EDGE — 4 Big Cast Peeking Inward */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-10 sm:-left-14 lg:-left-16 inset-y-0 flex flex-col items-start justify-around py-14 sm:py-20 z-10"
      >
        {leftCast.map((id, i) => {
          const rot = [78, 86, 94, 102][i] ?? 90;
          return (
            <div
              key={`left-${id}`}
              style={{ transform: `rotate(${rot}deg)` }}
            >
              <div
                className="animate-pulse"
                style={{
                  animationDuration: `${2.8 + (i % 2) * 0.6}s`,
                }}
              >
                {renderPeekFigure(id, 'idle', figSize)}
              </div>
            </div>
          );
        })}
      </div>

      {/* RIGHT EDGE — 4 Big Cast Peeking Inward */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 sm:-right-14 lg:-right-16 inset-y-0 flex flex-col items-end justify-around py-14 sm:py-20 z-10"
      >
        {rightCast.map((id, i) => {
          const rot = [-78, -86, -94, -102][i] ?? -90;
          return (
            <div
              key={`right-${id}`}
              style={{ transform: `rotate(${rot}deg)` }}
            >
              <div
                className="animate-pulse"
                style={{
                  animationDuration: `${2.8 + (i % 2) * 0.6}s`,
                }}
              >
                {renderPeekFigure(id, 'idle', figSize)}
              </div>
            </div>
          );
        })}
      </div>

      {/* CENTER STAGE — Frameless Title & Loading Bar */}
      <div className="relative z-20 w-full max-w-md sm:max-w-lg px-4 flex flex-col items-center">
        <img
          src="/assets/aistudio/Gemini_Generated_Image_177ecb806b1c870b_22fab84b.png"
          alt="CappyDev Studio"
          className="-my-3 sm:-my-4 h-16 sm:h-24 w-auto object-contain [filter:drop-shadow(0_1px_0_#FFF9EE)_drop-shadow(0_-1px_0_#FFF9EE)_drop-shadow(1px_0_0_#FFF9EE)_drop-shadow(-1px_0_0_#FFF9EE)_drop-shadow(0_0_12px_rgba(255,249,238,0.65))]"
          draggable={false}
        />

        <div className="mt-2 font-display text-sm sm:text-base font-extrabold uppercase tracking-[0.32em] text-[#FDE68A] drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]">
          THE
        </div>
        <h1 className="-mt-1 font-display text-5xl sm:text-7xl font-bold leading-none tracking-tight drop-shadow-[0_6px_16px_rgba(0,0,0,0.55)]">
          <span className="text-[#E83663] title-stroke">HOUSE</span>
          <span className="text-[#244EC2] title-stroke">MATES</span>
        </h1>

        {/* Loading Progress Bar */}
        <div className="mt-5 sm:mt-6 w-full max-w-xs sm:max-w-sm">
          <div className="flex items-center justify-between text-xs font-extrabold text-[#F3E5CA] mb-1.5 tabular-nums drop-shadow-[0_1px_3px_rgba(0,0,0,0.75)]">
            <span>{progress >= 100 ? 'Ready!' : 'Opening the House...'}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="h-4 sm:h-[18px] w-full rounded-full bg-[#1C130E]/92 border-2 border-[#FDE68A]/70 overflow-hidden p-0.5 shadow-[0_4px_12px_rgba(0,0,0,0.45)]">
            <div
              className="relative h-full rounded-full bg-gradient-to-r from-[#E83663] via-[#F59E0B] to-[#34D399] overflow-hidden"
              style={{ width: `${progress}%` }}
            >
              <div className="loading-bar-shimmer absolute inset-0" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface NamePromptModalProps {
  onSubmitName: (name: string) => void;
  onGoogleSignIn?: () => void;
  authLoading?: boolean;
  authError?: string | null;
  wasSignedOut?: boolean;
}

function GoogleLogoSvg({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.54-5.17 3.54-8.89Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.88-3.02c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.11-6.7-4.95H1.29v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.28A7.22 7.22 0 0 1 4.92 12c0-.79.14-1.56.38-2.28V6.61H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l4.01-3.11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.59 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.61l4.01 3.11c.94-2.84 3.58-4.95 6.7-4.95Z"
      />
    </svg>
  );
}

export function NamePromptModal({
  onSubmitName,
  onGoogleSignIn,
  authLoading = false,
  authError = null,
  wasSignedOut = false,
}: NamePromptModalProps) {
  const [nameInput, setNameInput] = useState('');
  const [fullscreenOn, setFullscreenOn] = useState<boolean>(() => isFullscreenActive());

  useEffect(() => {
    const syncFs = () => setFullscreenOn(isFullscreenActive());
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs);
    };
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim() || 'Housemate';
    onSubmitName(cleaned.slice(0, 18));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#221710]/82 backdrop-blur-[3px] animate-backdrop-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="name-prompt-title"
        className="w-full max-w-[340px] sm:max-w-sm max-h-[94dvh] overflow-y-auto rounded-3xl bg-[#FFF9EE] border-[3px] border-[#2B1B12] shadow-[0_8px_0_#2B1B12,0_20px_40px_rgba(0,0,0,0.48)] p-4 sm:p-5 [@media(max-height:500px)]:p-3 text-center animate-pop-in"
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="inline-flex items-center gap-1.5 min-w-0">
            <span className="w-7 h-7 rounded-xl bg-[#FFE4EC] border-2 border-[#2B1B12] flex items-center justify-center text-[#D92654] shrink-0">
              <User className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <h2
              id="name-prompt-title"
              className="font-display text-lg sm:text-xl font-bold text-[#2B1B12] leading-tight truncate"
            >
              {wasSignedOut ? 'Sign In' : 'Welcome Housemate!'}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              void enterFullscreenLandscape();
            }}
            className="shrink-0 h-7 px-2.5 rounded-lg bg-[#244EC2] hover:bg-[#1D40A6] text-white border-[1.5px] border-[#2B1B12] shadow-[0_2px_0_#2B1B12] text-[10.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer ui-btn"
          >
            <Maximize2 className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>{fullscreenOn ? 'Fullscreen ✓' : 'Enter Fullscreen'}</span>
          </button>
        </div>

        <p className="text-[11px] sm:text-xs font-bold text-[#5A3F2D] leading-snug text-left">
          {wasSignedOut
            ? 'Sign in with Google to restore coins, skins & rank — or continue as Guest.'
            : 'Sign in with Google to sync progress across devices, or play as Guest.'}
        </p>

        {/* Primary Option: Google Sign-In */}
        {onGoogleSignIn && (
          <div className="mt-3">
            <button
              type="button"
              disabled={authLoading}
              onClick={onGoogleSignIn}
              className="w-full h-9 sm:h-10 px-4 rounded-xl bg-white hover:bg-[#FFFBEB] text-[#2B1B12] font-display text-sm sm:text-base font-bold border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 ui-btn"
            >
              {authLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#244EC2]" aria-hidden="true" />
              ) : (
                <GoogleLogoSvg className="w-4 h-4 shrink-0" />
              )}
              <span>{authLoading ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>

            {authError && (
              <div
                role="alert"
                className="mt-2 rounded-xl bg-[#FEF2F2] border-2 border-[#DC2626]/60 px-2.5 py-1.5 text-left flex items-start gap-1.5 text-[11px] font-bold text-[#991B1B]"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#DC2626]" aria-hidden="true" />
                <span>{authError}</span>
              </div>
            )}
          </div>
        )}

        {/* Divider */}
        <div className="my-2.5 flex items-center gap-2.5">
          <div className="h-[1.5px] flex-1 bg-[#E5CFA9]" />
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#8A6D55]">
            or play as guest
          </span>
          <div className="h-[1.5px] flex-1 bg-[#E5CFA9]" />
        </div>

        {/* Secondary Option: Guest Nickname */}
        <form onSubmit={handleSubmit} className="space-y-2">
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Guest nickname (e.g. Ronnie)"
            maxLength={18}
            className="w-full h-9 sm:h-10 px-3 rounded-xl bg-white border-2 border-[#2B1B12] text-center font-display text-sm sm:text-base font-bold text-[#2B1B12] placeholder:text-[#A68B70] focus:outline-none focus:ring-2 focus:ring-[#244EC2] transition-shadow"
          />

          <button
            type="submit"
            disabled={authLoading}
            className="w-full h-9 sm:h-10 px-4 rounded-xl bg-[#D92654] hover:bg-[#C41E49] text-white font-display text-sm sm:text-base font-bold border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] cursor-pointer whitespace-nowrap disabled:opacity-60 ui-btn"
          >
            Continue as Guest
          </button>

          <p className="text-[10px] font-bold text-[#7A5B44] leading-tight">
            Guest progress syncs automatically when you sign in with Google later.
          </p>
        </form>
      </div>
    </div>
  );
}

export type InfoModalSection =
  | 'hug'
  | 'tag'
  | 'pizza'
  | 'donut'
  | 'arm_wrestling'
  | 'housemate_saga'
  | 'jigsaw_puzzle'
  | 'ranks'
  | 'cast';

interface HowToPlayModalProps {
  open: boolean;
  jeoSkinId?: string;
  equippedSkins?: Record<string, string>;
  initialSection?: InfoModalSection;
  initialHousemateId?: string;
  onClose: () => void;
}

export function HowToPlayModal({
  open,
  jeoSkinId,
  equippedSkins,
  initialSection = 'hug',
  initialHousemateId = 'gehlee',
  onClose,
}: HowToPlayModalProps) {
  const [section, setSection] = useState<InfoModalSection>(initialSection);
  const [selectedCastId, setSelectedCastId] = useState<string>(initialHousemateId);

  useEffect(() => {
    if (open) {
      setSection(initialSection);
      if (initialHousemateId) setSelectedCastId(initialHousemateId);
    }
  }, [open, initialSection, initialHousemateId]);

  if (!open) return null;

  const huggableProfiles = HOUSEMATE_PROFILES.map((p) =>
    applyEquippedSkinToProfile(p, equippedSkins),
  );
  const npcProfiles = NPC_PROFILES.map((p) =>
    applyEquippedSkinToProfile(p, equippedSkins),
  );
  const shopCastProfiles = SHOP_HOUSEMATE_PROFILES.map((p) =>
    applyEquippedSkinToProfile(p, equippedSkins),
  );
  const allCastProfiles = [...huggableProfiles, ...npcProfiles, ...shopCastProfiles];
  const selectedProfile = allCastProfiles.find((p) => p.id === selectedCastId);
  const castInfo = HOUSEMATE_HABITS[selectedCastId] ?? HOUSEMATE_HABITS.gehlee;
  const isRonnie = selectedCastId === 'ronnie';
  const isJeo = selectedCastId === 'jeo';

  const navItems: Array<{
    id: InfoModalSection;
    label: string;
    sub: string;
    accent: string;
    icon: ComponentType<{ className?: string }>;
  }> = [
      { id: 'hug', label: 'Hug Game', sub: 'Ronnie vs Housemates', accent: '#D92654', icon: Heart },
      { id: 'tag', label: 'Tag / Habulan', sub: 'Taya vs Runners', accent: '#2563EB', icon: ShieldAlert },
      { id: 'pizza', label: 'Pasa-Picha', sub: '2×3 Pizza Patintero', accent: '#EA580C', icon: Pizza },
      { id: 'donut', label: 'Donut Dama', sub: '8×8 Choco Dama', accent: '#DB2777', icon: Gamepad2 },
      { id: 'arm_wrestling', label: 'Arm Wrestling', sub: 'Solo Boss & Online 1v1', accent: '#B45309', icon: FlexedArmIcon },
      { id: 'housemate_saga', label: 'Housemate Saga', sub: 'Match-3 · Snack Boosters', accent: '#7C3AED', icon: Sparkles },
      { id: 'jigsaw_puzzle', label: 'Jigsaw Puzzle', sub: 'Activity Area · Photo Mode', accent: '#0D9488', icon: Puzzle },
      { id: 'cast', label: 'Cast Info', sub: 'All 27 Housemates', accent: '#059669', icon: Users },
      { id: 'ranks', label: 'Ranks & Info', sub: 'Bag, Roleta & Ship Vote', accent: '#D97706', icon: Sparkles },
    ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center lg:p-4 bg-[#221710]/72 backdrop-blur-[2px] animate-backdrop-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="howto-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full h-dvh lg:h-[min(86dvh,640px)] lg:max-w-4xl rounded-none lg:rounded-3xl bg-[#FFF9EE] border-0 lg:border-[3px] border-[#2B1B12] lg:shadow-[0_10px_0_#2B1B12] pl-[max(0.95rem,env(safe-area-inset-left))] pr-[max(0.95rem,env(safe-area-inset-right))] pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:p-5 flex flex-col overflow-hidden animate-pop-in"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E5CFA9] shrink-0">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-[#244EC2]" aria-hidden="true" />
            <h2 id="howto-title" className="font-display text-lg sm:text-2xl font-bold text-[#2B1B12]">
              Game Info &amp; Cast Guide
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close game info"
            className="w-8 h-8 lg:w-9 lg:h-9 rounded-xl bg-[#F3E5CA] hover:bg-[#E7D0A5] border-2 border-[#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer shrink-0 ui-icon-btn"
          >
            <X className="w-4 h-4 lg:w-5 lg:h-5" />
          </button>
        </div>

        {/* Left Sidebar Nav + Right Content */}
        <div className="flex-1 min-h-0 pt-2.5 grid grid-cols-[135px_1fr] sm:grid-cols-[175px_1fr] gap-2.5 sm:gap-4 overflow-hidden">
          {/* Left Navigation */}
          <nav className="flex flex-col gap-1.5 overflow-y-auto pr-1" aria-label="Game guides">
            {navItems.map(({ id, label, sub, accent, icon: Icon }) => {
              const active = section === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSection(id)}
                  className={`w-full flex items-center gap-2 px-2 py-2 rounded-xl border-2 text-left cursor-pointer transition-all ${active
                      ? 'bg-[#2B1B12] text-[#FFF9EE] border-[#2B1B12] shadow-[0_3px_0_#D92654]'
                      : 'bg-[#F6E8CC] hover:bg-[#EFE0C3] text-[#2B1B12] border-[#DEC498]'
                    }`}
                >
                  <span
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: accent }}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="font-display text-xs font-bold leading-tight truncate">
                      {label}
                    </div>
                    <div
                      className={`text-[9px] font-bold truncate hidden sm:block ${active ? 'text-[#E7D5BA]' : 'text-[#6E513E]'
                        }`}
                    >
                      {sub}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Right Guide Panel */}
          <div className="min-h-0 overflow-y-auto pr-1 space-y-2.5 text-left">
            {section === 'hug' && (
              <>
                <div className="rounded-2xl bg-[#FEF2F2] border-2 border-[#DC2626]/55 px-3 py-2.5 flex items-center gap-3">
                  <div className="relative shrink-0 w-16 h-20 rounded-2xl bg-[#FFFDF8] border-2 border-[#2B1B12] flex items-center justify-center overflow-hidden">
                    <JeoFigure pose="mop" skinId={jeoSkinId} className="w-16 h-20" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="font-display text-sm sm:text-base font-bold text-[#991B1B]">
                      Hug a Housemate (Solo)
                    </h3>
                    <p className="text-[11px] sm:text-xs font-bold text-[#4A3222] leading-snug">
                      Play as a <strong>Hugger</strong> (hug all 10 housemates while dodging Jeo) or switch to <strong>Guard Mode</strong> and play as Jeo protecting Gehlee!
                    </p>
                    <p className="text-[10.5px] font-extrabold text-[#991B1B]">
                      • +{COIN_PER_HUG}c per hug · +{COIN_GEHLEE_HUG}c Gold Gehlee · <strong>Golden Hour = 2× Coins!</strong> · -1c per {JEO_HITS_PER_COIN_PENALTY} bonks
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#FBF2E1] border-2 border-[#DEC498] p-3 space-y-2">
                  <h4 className="font-display text-sm font-bold text-[#2B1B12]">Controls &amp; New Mop Mechanics</h4>
                  <ul className="text-[11px] sm:text-xs font-bold text-[#4A3222] space-y-0.5">
                    <li>• <strong>PC:</strong> WASD / Arrows move · Shift Run · Space / E Hug or Pick Up/Bonk · <strong>F</strong> Bonk with Mop · <strong>1 / E</strong> Summon Shea</li>
                    <li>• <strong>Mobile &amp; Tablet:</strong> Touch left side for joystick · Run, Hug &amp; <strong>Summon Shea</strong> buttons on screen</li>
                    <li>• <strong>Steal, Drop &amp; Bonk Mop:</strong> Grab Jeo&apos;s dropped mop (or buy your own!) to <strong>bonk &amp; stun Jeo</strong>! <strong>You automatically drop the mop when you hug</strong> a housemate — pick it back up fast! <strong>Beware of Jeo:</strong> he guards/watches the dropped mop and sprints to reclaim it!</li>
                    <li>• <strong>Golden Hour &amp; Brownout:</strong> Golden Hour grants <strong>2× Coins</strong> on hugs; Brownout dims the house lights!</li>
                  </ul>
                  <h4 className="font-display text-sm font-bold text-[#2B1B12] pt-1.5 border-t border-[#E5CFA9]">
                    Shop &amp; Bag Items (1 Match Each)
                  </h4>
                  <ul className="text-[11px] font-bold text-[#4A3222] space-y-0.5">
                    <li>• <strong>House Mop (4,000c):</strong> Start Hug holding your own mop to bonk &amp; stun Jeo (drops when you hug!).</li>
                    <li>• <strong>Shield Charm (1,000c):</strong> Blocks 2 Jeo mop hits before getting stunned or penalized.</li>
                    <li>• <strong>Summon Shea (2,500c):</strong> Press <strong>1</strong>, <strong>E</strong>, or tap the <strong>Summon Shea</strong> button — Shea interrupts &amp; talks to Jeo for <strong>30s</strong> so Jeo completely ignores you and dropped mops!</li>
                    <li>• <strong>Speed Soda (3,000c · Tag):</strong> Tap the <strong>Soda</strong> button or press <strong>2</strong> during Tag / Habulan for <strong>12s Turbo</strong> &amp; infinite stamina!</li>
                  </ul>
                  <h4 className="font-display text-sm font-bold text-[#2B1B12] pt-1.5 border-t border-[#E5CFA9] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#D97706]" /> House Power-Ups
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] font-bold text-[#4A3222]">
                    <div className="flex items-center gap-1.5"><Coffee className="w-3.5 h-3.5 text-[#9A4B16] shrink-0" /><span><strong>Cappycinno:</strong> Turbo + stamina +5s</span></div>
                    <div className="flex items-center gap-1.5"><Pizza className="w-3.5 h-3.5 text-[#EA580C] shrink-0" /><span><strong>Pizza:</strong> Calm housemates 5s</span></div>
                    <div className="flex items-center gap-1.5"><span>🍩</span><span><strong>Donut:</strong> Invisible to Jeo 5s</span></div>
                    <div className="flex items-center gap-1.5"><span>🧊</span><span><strong>Tumbler:</strong> Freeze timer 3s</span></div>
                    <div className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-[#2563EB] shrink-0" /><span><strong>Clock:</strong> +10s extra time</span></div>
                  </div>
                </div>
              </>
            )}

            {section === 'tag' && (
              <div className="rounded-2xl bg-[#EFF6FF] border-2 border-[#3B82F6] p-3.5 space-y-2.5">
                <h3 className="font-display text-lg font-bold text-[#1E3A8A]">
                  Tag / Habulan (Solo vs AI &amp; Multiplayer)
                </h3>
                <p className="text-xs font-bold text-[#1E40AF] leading-relaxed">
                  Classic Filipino habulan inside the PBB House! Choose your role (<strong>Taya</strong> or <strong>Hero</strong>), cast size (up to <strong>18 housemates</strong>), number of Chasers, and match mode (<strong>Rescue Mode</strong> or <strong>No-Save Mode</strong>).
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-bold text-[#2B1B12]">
                  <div className="rounded-xl bg-white border border-[#BFDBFE] p-2.5">
                    <div className="font-display text-sm text-[#DC2626] mb-1">As Taya (Chaser)</div>
                    <p>Tag &amp; freeze all Runners before time expires! Press <strong>Space</strong> (PC) or <strong>Tag</strong> when close. Manage your sprint—both players and AI Taya drain stamina and get winded (<em>Hingal!</em>) until recovered.</p>
                  </div>
                  <div className="rounded-xl bg-white border border-[#BFDBFE] p-2.5">
                    <div className="font-display text-sm text-[#2563EB] mb-1">As Hero (Runner)</div>
                    <p>Dodge Taya using rooms and doorways! In <strong>Rescue Mode</strong>, up to <strong>3 random Heroes</strong> can unfreeze allies with <strong>3 rapid taps</strong> (0.0s CD). In <strong>No-Save Mode</strong>, tagged players stay frozen out!</p>
                  </div>
                </div>
                <p className="text-[11px] font-extrabold text-[#1E3A8A]">
                  • Controls: WASD / Arrows or Joystick · Shift / Run to sprint (watch the <strong>vertical stamina bar</strong> on the right!) · Tap <strong>Speed Soda</strong> button or press <strong>2</strong> for 12s Turbo! · Grab <strong>Cappycinno</strong> for 5.5s Turbo!
                </p>
              </div>
            )}

            {section === 'pizza' && (
              <div className="rounded-2xl bg-[#FFF7ED] border-2 border-[#EA580C] p-3.5 space-y-2.5">
                <h3 className="font-display text-lg font-bold text-[#9A3412]">
                  Housemates Pasa-Picha (2×3 Patintero)
                </h3>
                <p className="text-xs font-bold text-[#7C2D12] leading-relaxed">
                  An indoor Patintero pizza delivery challenge! Play solo vs AI or up to 3v3 online.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-bold text-[#2B1B12]">
                  <div className="rounded-xl bg-white border border-[#FDBA74] p-2.5">
                    <div className="font-display text-sm text-[#1D4ED8] mb-1">Team Runners (Blue)</div>
                    <p>Cross the grid to reach the <strong>Top Oven</strong>, grab your delivery check, then weave <strong>back down to START</strong> to bank 1 point! First to 10 deliveries (or highest score) wins.</p>
                  </div>
                  <div className="rounded-xl bg-white border border-[#FDBA74] p-2.5">
                    <div className="font-display text-sm text-[#DC2626] mb-1">Team Defenders (Red)</div>
                    <p>Patrol <strong>Line 1</strong> (horizontal), <strong>Center</strong> (vertical), or <strong>Line 2</strong> (horizontal). Press <strong>1 / 2 / 3</strong> to switch lines instantly — and hold <strong>Shift / Run button</strong> to sprint along your line!</p>
                  </div>
                </div>
                <div className="rounded-xl bg-[#FEF3C7] border border-[#D97706] p-2 text-[11px] font-extrabold text-[#92400E]">
                  Controls: Runners use WASD / Joystick + Shift Run · Defenders use A/D (L1/L2), W/S (CTR), Shift Sprint, and 1/2/3 Line Switch!
                </div>
              </div>
            )}

            {section === 'donut' && (
              <div className="rounded-2xl bg-[#FDF2F8] border-2 border-[#DB2777] p-3.5 space-y-2.5">
                <h3 className="font-display text-lg font-bold text-[#9D174D]">
                  Housemates Donut Dama (8×8 Board Game)
                </h3>
                <p className="text-xs font-bold text-[#831843] leading-relaxed">
                  Classic Filipino <strong>Dama</strong> starring Team <strong>Choco</strong> vs Team <strong>Strawberry</strong> donuts! Supports solo vs AI and 1v1–3v3 rotating team turns online.
                </p>
                <ul className="space-y-1 text-[11px] sm:text-xs font-bold text-[#2B1B12] bg-white rounded-xl border border-[#F9A8D4] p-3">
                  <li>• <strong>Movement:</strong> Tap/click a donut, then tap a highlighted dark square to move diagonally.</li>
                  <li>• <strong>Forced Capture:</strong> If a jump capture is available, you must take it! Multi-jumps chain automatically.</li>
                  <li>• <strong>Dama King:</strong> Reach the far back row to crown your donut—Kings fly diagonally across any open distance!</li>
                  <li>• <strong>2-POV Flip:</strong> Use the top-right Flip button anytime to switch the board perspective.</li>
                </ul>
              </div>
            )}

            {section === 'cast' && (
              <div className="space-y-2.5">
                <div className="rounded-2xl bg-[#ECFDF5] border-2 border-[#059669] p-3 flex items-center gap-3">
                  <div className="relative shrink-0 w-18 h-22 rounded-2xl bg-[#FFFDF8] border-2 border-[#2B1B12] flex items-center justify-center overflow-hidden">
                    {isJeo ? (
                      <JeoFigure pose="mop" skinId={equippedSkins?.jeo ?? jeoSkinId} className="w-16 h-20" />
                    ) : selectedProfile ? (
                      <HousemateFigure profile={selectedProfile} pose="walk" className="w-16 h-20" />
                    ) : (
                      <RonnieFigure pose="wave" skinId={equippedSkins?.ronnie} className="w-16 h-20" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#047857]">
                      {castInfo.role}
                    </p>
                    <h3 className="font-display text-lg sm:text-xl font-bold text-[#2B1B12] leading-tight">
                      {isRonnie ? 'Ronnie' : isJeo ? 'Jeo' : selectedProfile?.name}
                    </h3>
                    <p className="text-[11px] font-bold text-[#2B1B12] leading-snug">
                      {castInfo.madalasGawin}
                    </p>
                    <p className="text-[10.5px] font-bold text-[#065F46]">
                      Spots: {castInfo.favoriteSpots} · <span className="italic">{castInfo.quote}</span>
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#F6E8CC] border-2 border-[#DEC498] p-2.5 space-y-2">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#9A4B16]">
                    Original Housemates (18)
                  </p>
                  <div className="grid grid-cols-5 sm:grid-cols-6 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedCastId('ronnie')}
                      className={`p-1 rounded-xl border-2 flex flex-col items-center cursor-pointer ${selectedCastId === 'ronnie' ? 'bg-[#EFF6FF] border-[#244EC2]' : 'bg-[#FFFDF8] border-[#DEC498]'
                        }`}
                    >
                      <RonniePortrait skinId={equippedSkins?.ronnie} className="w-8 h-8" />
                      <span className="text-[9.5px] font-extrabold truncate w-full text-center">Ronnie</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedCastId('jeo')}
                      className={`p-1 rounded-xl border-2 flex flex-col items-center cursor-pointer ${selectedCastId === 'jeo' ? 'bg-[#FEF2F2] border-[#DC2626]' : 'bg-[#FFFDF8] border-[#DEC498]'
                        }`}
                    >
                      <JeoPortrait skinId={equippedSkins?.jeo ?? jeoSkinId} className="w-8 h-8" />
                      <span className="text-[9.5px] font-extrabold truncate w-full text-center">Jeo</span>
                    </button>
                    {[...huggableProfiles, ...npcProfiles].map((hm) => (
                      <button
                        key={hm.id}
                        type="button"
                        onClick={() => setSelectedCastId(hm.id)}
                        className={`p-1 rounded-xl border-2 flex flex-col items-center cursor-pointer ${selectedCastId === hm.id ? 'bg-[#FFFBEB] border-[#D97706]' : 'bg-[#FFFDF8] border-[#DEC498]'
                          }`}
                      >
                        <HousematePortrait profile={hm} className="w-8 h-8" />
                        <span className="text-[9.5px] font-extrabold truncate w-full text-center">{hm.name}</span>
                      </button>
                    ))}
                  </div>

                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#1D4ED8] pt-1 border-t border-[#DEC498]">
                    New Shop Housemates (9)
                  </p>
                  <div className="grid grid-cols-5 sm:grid-cols-9 gap-1.5">
                    {shopCastProfiles.map((hm) => (
                      <button
                        key={hm.id}
                        type="button"
                        onClick={() => setSelectedCastId(hm.id)}
                        className={`p-1 rounded-xl border-2 flex flex-col items-center cursor-pointer ${selectedCastId === hm.id ? 'bg-[#EFF6FF] border-[#2563EB]' : 'bg-[#FFFDF8] border-[#DEC498]'
                          }`}
                      >
                        <HousematePortrait profile={hm} className="w-8 h-8" />
                        <span className="text-[9.5px] font-extrabold truncate w-full text-center">{hm.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {section === 'arm_wrestling' && (
              <div className="space-y-3 animate-tab-switch">
                <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#DEC498] p-3.5 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-xl bg-[#B45309] text-white border-2 border-[#2B1B12] flex items-center justify-center">
                      <FlexedArmIcon className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="font-display text-base sm:text-lg font-bold text-[#2B1B12] leading-tight">
                        Arm Wrestling · Bunong Braso Arena
                      </h3>
                      <p className="text-[11px] font-bold text-[#9A4B16]">
                        Choose your fighter &amp; climb the ladder to the Final Boss!
                      </p>
                    </div>
                  </div>
                  <ul className="space-y-1.5 text-xs font-bold text-[#4A3222] pl-1">
                    <li>• <strong>Solo Ladder &amp; Online 1v1:</strong> Play Solo as Jeo or any Boy Housemate (climb to Final Boss Anthony or Jeo), OR host a live <strong>Online 1v1 Arm Wrestling</strong> room in Multiplayer!</li>
                    <li>• <strong>Shifting &amp; Thinning Sweet Spot:</strong> Tap <strong>PUSH!</strong> or press <strong>SPACE / ENTER</strong> when the needle hits the glowing <strong>GOLD ZONE</strong>. As tension builds, the needle speeds up and the gold zone shifts &amp; narrows!</li>
                    <li>• <strong>Chain Your Wins:</strong> Slam your rival&apos;s arm to +100% to earn up to <strong>+115 Coins</strong>, then jump straight into the <strong>Next Opponent</strong> or Rematch online.</li>
                  </ul>
                </div>
              </div>
            )}

            {section === 'housemate_saga' && (
              <div className="space-y-3 animate-tab-switch">
                <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#DEC498] p-3.5 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-xl bg-[#7C3AED] text-white border-2 border-[#2B1B12] flex items-center justify-center">
                      <Sparkles className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="font-display text-base sm:text-lg font-bold text-[#2B1B12] leading-tight">
                        Housemate Saga · Chibi Match-3
                      </h3>
                      <p className="text-[11px] font-bold text-[#6D28D9]">
                        Swap 7 frameless chibi heads &amp; equip Shop Snack Power-Ups!
                      </p>
                    </div>
                  </div>
                  <ul className="space-y-1.5 text-xs font-bold text-[#4A3222] pl-1">
                    <li>• <strong>2 Game Modes:</strong> Play <strong>Moves Mode</strong> (no timer, pure strategy moves varying per level) or <strong>Timed Mode</strong> (both countdown timer &amp; moves per level with bigger coin rewards!).</li>
                    <li>• <strong>Level Objectives &amp; Ice Blocks:</strong> Each level features unique goals — break <strong>1- and 2-layer Frost/Glacier Ice blocks</strong> by matching heads on top of them, collect target <strong>Housemate heads</strong>, and hit target scores to advance to the <strong>Next Level</strong>!</li>
                    <li>• <strong>Controls:</strong> Tap or swipe two adjacent Housemate heads (Gehlee, Jeo, Nathan, Ronnie, Victoria, Primo &amp; Mikee) to match 3 or more.</li>
                    <li>• <strong>Skill Forging (Match 4 / L-T / Match 5):</strong> Match 4 for a <strong>Fudgee Barr Line Zap</strong>, L/T-shape for a <strong>Pizza 3×3 Bomb</strong>, or Match 5 for a <strong>Housemates Chain Zap</strong>!</li>
                    <li>• <strong>Shop Power-Ups (500–1,000 Coins):</strong> Buy <strong>Fudgee Barr (500c)</strong>, <strong>Pizza Bomb (650c)</strong>, <strong>Housemates Donut Cross Zap (800c)</strong>, and <strong>Housemates Chain Zap (1,000c)</strong> inside <strong>Shop → Power-Ups</strong>. Tap an owned power-up, then tap ANY head to upgrade it (0 moves!).</li>
                    <li>• <strong>Smart 5s Idle Hint:</strong> Stuck for 5 seconds? The nearest valid swap automatically pulses gold!</li>
                  </ul>
                </div>
              </div>
            )}

            {section === 'jigsaw_puzzle' && (
              <div className="space-y-3 animate-tab-switch">
                <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#DEC498] p-3.5 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-xl bg-[#0D9488] text-white border-2 border-[#2B1B12] flex items-center justify-center">
                      <Puzzle className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="font-display text-base sm:text-lg font-bold text-[#2B1B12] leading-tight">
                        Activity Area · Jigsaw Puzzle
                      </h3>
                      <p className="text-[11px] font-bold text-[#0F766E]">
                        Snap Housemates snapshots or upload your own photo!
                      </p>
                    </div>
                  </div>
                  <ul className="space-y-1.5 text-xs font-bold text-[#4A3222] pl-1">
                    <li>• <strong>Random &amp; Custom Full-Size Photos:</strong> Plays a random Housemate photo automatically, or tap <strong>Upload</strong> to turn any image into a full uncropped jigsaw puzzle!</li>
                    <li>• <strong>Auto-Sized True Jigsaw Pieces:</strong> Piece count scales automatically to each photo&apos;s dimensions (minimum 4+ pieces per side) with real interlocking jigsaw cutout outlines — no ghost preview or hints.</li>
                    <li>• <strong>Save &amp; Continue Later:</strong> Drag pieces from the tray (or tap a piece then tap its matching cutout slot). Progress auto-saves so you can exit anytime and resume later!</li>
                  </ul>
                </div>
              </div>
            )}

            {section === 'ranks' && (
              <div className="space-y-2.5">
                <div className="rounded-2xl bg-[#F6E8CC] border-2 border-[#DEC498] p-3 space-y-2">
                  <h3 className="font-display text-base font-bold text-[#9A4B16]">
                    Unified House Rank Ladder (SP + MP)
                  </h3>
                  <p className="text-[11px] font-bold text-[#4A3222]">
                    Earn wins &amp; coins across <strong>all 7 game modes</strong> (Hug, Tag/Habulan, Pasa-Picha, Housemates Donut Dama, Arm Wrestling Solo &amp; 1v1, Housemate Saga &amp; Jigsaw Puzzle)! Watch out: losing a round deducts <strong>-1 ★</strong> from your rank! Stock up on <strong>House Mop</strong>, <strong>Shield Charm</strong> &amp; <strong>Speed Soda</strong> in the Shop + Bag, spin <strong>Roleta</strong>, vote live in <strong>Ship Vote</strong> (1 vote per Google account), and sign in with <strong>Google</strong> to sync across devices!
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {RANK_TIERS.map((tier) => (
                      <div
                        key={tier.id}
                        className="rounded-xl border-2 px-2 py-1.5 flex items-center gap-2"
                        style={{ backgroundColor: tier.bg, borderColor: tier.border }}
                      >
                        <RankTierIcon tierId={tier.id} className="w-8 h-8 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-display text-xs font-bold leading-tight" style={{ color: tier.text }}>
                            {tier.label}
                          </div>
                          <div className="text-[9.5px] font-extrabold text-[#5A3F2D]">
                            {Number.isFinite(tier.levels) ? `Lv 1–${tier.levels} · ${tier.starsPerLevel}★/lv` : 'Unlimited xN ★'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl bg-[#F6E8CC] border-2 border-[#DEC498] px-3.5 py-2 flex items-center justify-between gap-3">
                  <div className="min-w-0 overflow-hidden">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#9A4B16]">
                      Studio &amp; Credits
                    </p>
                    <img
                      src="/assets/aistudio/Gemini_Generated_Image_177ecb806b1c870b_22fab84b.png"
                      alt="CappyDev Studio"
                      className="-my-2 -ml-2 h-14 w-auto object-contain"
                      draggable={false}
                    />
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href="https://www.tiktok.com/@jeanaih"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Follow on TikTok (@jeanaih)"
                      title="TikTok (@jeanaih)"
                      className="w-9 h-9 rounded-xl bg-[#2B1B12] hover:bg-[#3F291C] text-[#FFF9EE] border-2 border-[#2B1B12] flex items-center justify-center"
                    >
                      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2 6.34 6.34 0 0 0 9.49 21.5a6.34 6.34 0 0 0 6.34-6.34V8.85a8.22 8.22 0 0 0 4.76 1.52V6.93a4.83 4.83 0 0 1-1-.24Z" />
                      </svg>
                    </a>
                    <a
                      href="https://x.com/Jeanaih1"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Follow on X (@Jeanaih1)"
                      title="X (@Jeanaih1)"
                      className="w-9 h-9 rounded-xl bg-[#2B1B12] hover:bg-[#3F291C] text-[#FFF9EE] border-2 border-[#2B1B12] flex items-center justify-center"
                    >
                      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                      </svg>
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export type TouchControlsMode = 'auto' | 'on' | 'off';

interface SettingsModalProps {
  open: boolean;
  playerName: string;
  muted: boolean;
  touchControlsMode: TouchControlsMode;
  onChangeTouchControlsMode: (mode: TouchControlsMode) => void;
  onSaveName: (name: string) => void;
  onToggleMute: () => void;
  onClose: () => void;
}

export function SettingsModal({
  open,
  playerName,
  muted,
  touchControlsMode,
  onChangeTouchControlsMode,
  onSaveName,
  onToggleMute,
  onClose,
}: SettingsModalProps) {
  const [draftName, setDraftName] = useState(playerName);

  useEffect(() => {
    if (open) setDraftName(playerName);
  }, [open, playerName]);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftName.trim();
    if (cleaned) {
      onSaveName(cleaned.slice(0, 18));
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 lg:p-4 bg-[#221710]/72 backdrop-blur-[2px] animate-backdrop-in"
      onClick={onClose}
    >
      <form
        onSubmit={handleSave}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full h-dvh sm:h-auto sm:max-w-lg sm:max-h-[calc(100dvh-1rem)] overflow-y-auto rounded-none sm:rounded-3xl bg-[#FFF9EE] border-0 sm:border-[3px] border-[#2B1B12] sm:shadow-[0_10px_0_#2B1B12] pl-[max(0.9rem,env(safe-area-inset-left))] pr-[max(0.9rem,env(safe-area-inset-right))] pt-[max(0.6rem,env(safe-area-inset-top))] pb-[max(0.6rem,env(safe-area-inset-bottom))] sm:p-5 animate-pop-in"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#2B1B12]" aria-hidden="true" />
            <h2 id="settings-title" className="font-display text-xl lg:text-2xl font-bold text-[#2B1B12]">
              Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-8 h-8 lg:w-10 lg:h-10 rounded-xl bg-[#F3E5CA] hover:bg-[#E7D0A5] border-2 border-[#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer ui-icon-btn"
          >
            <X className="w-4 h-4 lg:w-5 lg:h-5" />
          </button>
        </div>

        <div className="mt-2.5 lg:mt-4 space-y-2.5 lg:space-y-4 text-left">
          <div>
            <label htmlFor="player-name-edit" className="block text-[11px] font-extrabold uppercase tracking-wide text-[#7A5B44]">
              Player Name
            </label>
            <input
              id="player-name-edit"
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              maxLength={18}
              className="mt-1 w-full px-3 py-2 lg:px-3.5 lg:py-2.5 rounded-xl bg-white border-2 border-[#2B1B12] font-bold text-sm lg:text-base text-[#2B1B12] focus:outline-none focus:ring-2 focus:ring-[#244EC2] transition-shadow"
            />
          </div>

          <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#FBF2E1] border-2 border-[#DEC498] px-3.5 py-2 lg:px-4 lg:py-3">
            <div className="flex items-center gap-2">
              {muted ? (
                <VolumeX className="w-4 h-4 lg:w-5 lg:h-5 text-[#9A4B16]" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4 lg:w-5 lg:h-5 text-[#059669]" aria-hidden="true" />
              )}
              <span className="text-xs lg:text-sm font-extrabold text-[#2B1B12]">Sound Effects</span>
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              className={`px-3.5 py-1 lg:px-4 lg:py-1.5 rounded-xl font-extrabold text-xs border-2 border-[#2B1B12] cursor-pointer ui-btn ${muted ? 'bg-[#EFE0C3] text-[#5A3F2D]' : 'bg-[#059669] text-white'
                }`}
            >
              {muted ? 'Muted' : 'On'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#FBF2E1] border-2 border-[#DEC498] px-3.5 py-2 lg:px-4 lg:py-3">
            <div className="flex items-center gap-2 min-w-0">
              <Gamepad2 className="w-4 h-4 lg:w-5 lg:h-5 text-[#244EC2] shrink-0" aria-hidden="true" />
              <span className="text-xs lg:text-sm font-extrabold text-[#2B1B12] truncate">
                Joystick &amp; Buttons
              </span>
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
                    className={`px-2.5 py-1 rounded-lg text-[11px] lg:text-xs font-extrabold capitalize cursor-pointer transition-colors duration-200 ${active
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

          <GamepadSettingsPanel />

          <button
            type="button"
            onClick={() => void enterFullscreenLandscape()}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 lg:py-2.5 rounded-xl bg-[#F3E5CA] hover:bg-[#E7D0A5] border-2 border-[#2B1B12] text-xs lg:text-sm font-extrabold text-[#2B1B12] cursor-pointer ui-btn"
          >
            <Maximize2 className="w-4 h-4" aria-hidden="true" />
            <span>Enter Fullscreen Landscape</span>
          </button>
        </div>

        <button
          type="submit"
          className="mt-3 lg:mt-5 w-full px-6 py-2.5 lg:py-3 rounded-2xl bg-[#244EC2] hover:bg-[#1E40AF] text-white font-display text-base lg:text-lg font-bold border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] cursor-pointer ui-btn"
        >
          Save Settings
        </button>
      </form>
    </div>
  );
}

export type ShopCharacterTab =
  | 'crates'
  | 'powerups'
  | 'all'
  | 'gehlee'
  | 'mikee'
  | 'ronnie'
  | 'allen'
  | 'primo'
  | 'nathan'
  | 'jeo'
  | 'race'
  | 'lorelaine'
  | 'eugene'
  | 'nicole'
  | 'anthony'
  | 'daniela'
  | 'ethan'
  | 'calix'
  | 'shea'
  | 'raheel';

export interface CrateRewardOutcome {
  tier: 'common' | 'rare' | 'epic' | 'jackpot';
  crateName: string;
  label: string;
  coinsWon: number;
  skinUnlocked?: HousemateSkin;
  bagItemWon?: BagItemId;
  sagaBoosterWon?: SagaBoosterId;
  duplicateRefund?: boolean;
}

function RoletaWheelIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
      <circle cx="14" cy="14" r="12.5" fill="#F59E0B" stroke="#2B1B12" strokeWidth="2.2" />
      <path d="M14 14 L14 3.5 A10.5 10.5 0 0 1 24.5 14 Z" fill="#FACC15" stroke="#2B1B12" strokeWidth="1.2" />
      <path d="M14 14 L24.5 14 A10.5 10.5 0 0 1 14 24.5 Z" fill="#E83663" stroke="#2B1B12" strokeWidth="1.2" />
      <path d="M14 14 L14 24.5 A10.5 10.5 0 0 1 3.5 14 Z" fill="#38BDF8" stroke="#2B1B12" strokeWidth="1.2" />
      <path d="M14 14 L3.5 14 A10.5 10.5 0 0 1 14 3.5 Z" fill="#34D399" stroke="#2B1B12" strokeWidth="1.2" />
      <circle cx="14" cy="14" r="3.4" fill="#FFF9EE" stroke="#2B1B12" strokeWidth="1.8" />
      <path d="M14 0.5 L11.5 4.2 L16.5 4.2 Z" fill="#D92654" stroke="#2B1B12" strokeWidth="1" strokeLinejoin="round" />
    </svg>
  );
}

interface RouletteSegment {
  id: string;
  shortLabel: string;
  fullLabel: string;
  weight: number; // out of 100
  coins: number;
  bagItemId?: BagItemId;
  isSagaRandom?: boolean;
  isGrandPrize?: boolean;
  tier: 'common' | 'rare' | 'epic' | 'jackpot';
  fill: string;
  textColor: string;
}

const ROLETA_SPIN_COST = 1000;
// Daily 8:00 AM Philippine Time (UTC+8 = 00:00 UTC) Grand Prize rotation:
// Anthony Ending Fairy -> Gehlee Ball Night -> Gehlee Unicorn -> Gehlee Princess -> Mikee Mermaid -> Eugene Salmon -> Jeo Batman -> Ronnie HTTPS -> Lans Divine Savior
export const ROLETA_GRAND_ROTATION = [
  'anthony-ending-fairy',
  'gehlee-ball-night',
  'gehlee-unicorn',
  'gehlee-princess',
  'mikee-mermaid',
  'eugene-salmon',
  'jeo-batman',
  'ronnie-https',
  'lans-divine-savior',
] as const;
// Anchor: Dec 22, 2026 08:00 AM PHT (= Dec 22, 2026 00:00:00 UTC)
const ROLETA_ROTATION_ANCHOR_UTC_MS = Date.UTC(2026, 11, 22, 0, 0, 0);
const ROLETA_DAY_MS = 24 * 60 * 60 * 1000;

export function getRoletaGrandRotation(nowMs: number) {
  const len = ROLETA_GRAND_ROTATION.length;
  const elapsedDays = Math.floor((nowMs - ROLETA_ROTATION_ANCHOR_UTC_MS) / ROLETA_DAY_MS);
  const index = ((elapsedDays % len) + len) % len;
  const nextIndex = (index + 1) % len;
  const nextResetMs = ROLETA_ROTATION_ANCHOR_UTC_MS + (elapsedDays + 1) * ROLETA_DAY_MS;
  return {
    index,
    activeSkinId: ROLETA_GRAND_ROTATION[index],
    nextSkinId: ROLETA_GRAND_ROTATION[nextIndex],
    msUntilNext: Math.max(0, nextResetMs - nowMs),
  };
}

export function formatRoletaCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

// Total weight = 100% (Common 39%: 14% / 13% / 12% · Rare Saga 36%: 9% each · Epic Items 24%: 8% each · Grand 1%)
const ROLETA_SEGMENTS: RouletteSegment[] = [
  {
    id: 'grand',
    shortLabel: 'GRAND',
    fullLabel: 'Grand Prize',
    weight: 1,
    coins: 100,
    isGrandPrize: true,
    tier: 'jackpot',
    fill: '#FACC15',
    textColor: '#2B1B12',
  },
  {
    id: 'c500',
    shortLabel: '500',
    fullLabel: '500 Coins',
    weight: 14,
    coins: 500,
    tier: 'common',
    fill: '#FFF3D6',
    textColor: '#5A3F2D',
  },
  {
    id: 'rare_a',
    shortLabel: 'SAGA',
    fullLabel: 'Saga Power-Up',
    weight: 18,
    coins: 0,
    isSagaRandom: true,
    tier: 'rare',
    fill: '#BAE6FD',
    textColor: '#0C4A6E',
  },
  {
    id: 'epic_mop',
    shortLabel: 'MOP',
    fullLabel: 'House Mop',
    weight: 8,
    coins: 0,
    bagItemId: 'mop',
    tier: 'epic',
    fill: '#DDD6FE',
    textColor: '#4C1D95',
  },
  {
    id: 'c750',
    shortLabel: '750',
    fullLabel: '750 Coins',
    weight: 13,
    coins: 750,
    tier: 'common',
    fill: '#BBF7D0',
    textColor: '#064E3B',
  },
  {
    id: 'epic_shea',
    shortLabel: 'SHEA',
    fullLabel: 'Summon Shea',
    weight: 8,
    coins: 0,
    bagItemId: 'summon_shea',
    tier: 'epic',
    fill: '#F5D0FE',
    textColor: '#701A75',
  },
  {
    id: 'rare_b',
    shortLabel: 'SAGA',
    fullLabel: 'Saga Power-Up',
    weight: 18,
    coins: 0,
    isSagaRandom: true,
    tier: 'rare',
    fill: '#DBEAFE',
    textColor: '#1E3A8A',
  },
  {
    id: 'epic_shield',
    shortLabel: 'SHIELD',
    fullLabel: 'Shield Charm',
    weight: 8,
    coins: 0,
    bagItemId: 'shield_charm',
    tier: 'epic',
    fill: '#E9D5FF',
    textColor: '#581C87',
  },
  {
    id: 'c1000',
    shortLabel: '1K',
    fullLabel: '1,000 Coins',
    weight: 12,
    coins: 1000,
    tier: 'common',
    fill: '#FBCFE8',
    textColor: '#831843',
  },
];

const ROLETA_OUTCOME_TIER_STYLE: Record<
  CrateRewardOutcome['tier'],
  { label: string; color: string; border: string; bg: string }
> = {
  jackpot: {
    label: 'LEGEND LIMITED · GRAND PRIZE',
    color: '#92400E',
    border: '#D97706',
    bg: 'linear-gradient(165deg, #FEF08A 0%, #FDE68A 48%, #FFFBEB 100%)',
  },
  epic: {
    label: 'EPIC ITEM',
    color: '#6B21A8',
    border: '#9333EA',
    bg: 'linear-gradient(165deg, #E9D5FF 0%, #F3E8FF 52%, #FAF5FF 100%)',
  },
  rare: {
    label: 'RARE POWER-UP',
    color: '#075985',
    border: '#0284C7',
    bg: 'linear-gradient(165deg, #BAE6FD 0%, #E0F2FE 52%, #F0F9FF 100%)',
  },
  common: {
    label: 'COMMON COINS',
    color: '#065F46',
    border: '#10B981',
    bg: 'linear-gradient(165deg, #A7F3D0 0%, #D1FAE5 52%, #ECFDF5 100%)',
  },
};

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function buildWedgePath(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const p1 = polarToCartesian(cx, cy, r, startAngle);
  const p2 = polarToCartesian(cx, cy, r, endAngle);
  return `M ${cx} ${cy} L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${r} ${r} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} Z`;
}

export const CLASSIC_SKIN_META: Record<
  Exclude<ShopCharacterTab, 'all' | 'crates' | 'powerups'>,
  { name: string; subtitle: string; description: string }
> = {
  gehlee: {
    name: 'Classic Gehlee',
    subtitle: 'Gehlee · Classic Fit',
    description: 'Original red cardigan & dark denim jeans.',
  },
  mikee: {
    name: 'Classic Mikee',
    subtitle: 'Mikee · Classic Fit',
    description: 'Pixie hair, patchwork halter top & denim jeans.',
  },
  ronnie: {
    name: 'Classic Ronnie',
    subtitle: 'Ronnie · Classic Fit',
    description: 'Blue striped polo & dark denim jeans.',
  },
  allen: {
    name: 'Classic Allen',
    subtitle: 'Allen · Classic Fit',
    description: 'Dark curly hair & casual housemate tee.',
  },
  primo: {
    name: 'Classic Primo',
    subtitle: 'Primo · Classic Fit',
    description: 'Shaggy curtain hair & crisp collar fit.',
  },
  nathan: {
    name: 'Classic Nathan',
    subtitle: 'Nathan · Classic Fit',
    description: 'Yellow sweatband, blue Rams tee & denim jeans.',
  },
  jeo: {
    name: 'Classic Jeo',
    subtitle: 'Jeo · Classic Fit',
    description: 'White tee, red neckerchief, apron & mop.',
  },
  race: {
    name: 'Classic Race',
    subtitle: 'Race · Classic Fit',
    description: 'Spiky fade hair, white cross sweatshirt & dark pants.',
  },
  lorelaine: {
    name: 'Classic Lorelaine',
    subtitle: 'Lorelaine · Classic Fit',
    description: 'Braided wavy hair, crisp white shirt & dark tie.',
  },
  eugene: {
    name: 'Classic Eugene',
    subtitle: 'Eugene · Classic Fit',
    description: 'Wolfcut hair, white ringer tee & denim jeans.',
  },
  nicole: {
    name: 'Classic Nicole',
    subtitle: 'Nicole · Classic Fit',
    description: 'Half-up wavy hair, pink tie-dye top & white skirt.',
  },
  anthony: {
    name: 'Classic Anthony',
    subtitle: 'Anthony · Classic Fit',
    description: 'Side-part hair, white gym tank & dark pants.',
  },
  daniela: {
    name: 'Classic Daniela',
    subtitle: 'Daniela · Classic Fit',
    description: 'Wavy long hair, deep teal tunic & dark pants.',
  },
  ethan: {
    name: 'Classic Ethan',
    subtitle: 'Ethan · Classic Fit',
    description: 'Wavy part hair, maroon #7 jersey & dark pants.',
  },
  calix: {
    name: 'Classic Calix',
    subtitle: 'Calix · Classic Fit',
    description: 'Parted hair, brown pageant suit & green sash.',
  },
  shea: {
    name: 'Classic Shea',
    subtitle: 'Shea · Classic Fit',
    description: 'Sleek straight dark hair, silver corset & denim skirt.',
  },
  raheel: {
    name: 'Classic Raheel',
    subtitle: 'Raheel · Classic Fit',
    description: 'Tousled dark hair, black boxing tank & red boxing gloves.',
  },
};

interface ShopModalProps {
  open: boolean;
  coins: number;
  skinInventory: SkinInventory;
  sagaBoosters?: SagaBoosterInventory;
  bagItems?: BagInventory;
  housemateRoster?: HousemateRosterState;
  summonSheaCount?: number;
  initialTab?: ShopCharacterTab;
  onBuySkin: (skin: HousemateSkin) => void;
  onBuySagaBooster?: (item: SagaBoosterShopItem) => void;
  onBuyBagItem?: (item: HouseShopItem) => void;
  onBuyHousemate?: (hm: ShopHousemateDef) => void;
  onOpenBadges?: () => void;
  onOpenCustomize?: () => void;
  onSpendRoletaCoins?: (cost: number) => boolean;
  onOpenCrate?: (cost: number, outcome: CrateRewardOutcome) => void;
  onOpenCrates?: (cost: number, outcomes: CrateRewardOutcome[]) => void;
  onClose: () => void;
}

export function ShopModal({
  open,
  coins,
  skinInventory,
  sagaBoosters,
  bagItems,
  housemateRoster,
  summonSheaCount = 0,
  initialTab = 'all',
  onBuySkin,
  onBuySagaBooster,
  onBuyBagItem,
  onBuyHousemate,
  onOpenBadges,
  onOpenCustomize,
  onSpendRoletaCoins,
  onOpenCrate,
  onOpenCrates,
  onClose,
}: ShopModalProps) {
  const ownedSagaBoosters = sagaBoosters ?? emptySagaBoosters();
  const ownedBagItems = bagItems ?? emptyBagInventory();
  const ownedHousemateSet = new Set((housemateRoster ?? emptyHousemateRoster()).ownedIds);
  const [isSpinning, setIsSpinning] = useState(false);
  const [lastSpinCost, setLastSpinCost] = useState(0);
  const [spinStepInfo, setSpinStepInfo] = useState<{ current: number; total: number } | null>(null);
  const [landedBatchOutcomes, setLandedBatchOutcomes] = useState<CrateRewardOutcome[]>([]);
  const [latestStepOutcome, setLatestStepOutcome] = useState<CrateRewardOutcome | null>(null);
  const [crateReveals, setCrateReveals] = useState<CrateRewardOutcome[] | null>(null);
  const [previewPayload, setPreviewPayload] = useState<PreviewModalPayload | null>(null);
  const [buyLockKey, setBuyLockKey] = useState<string | null>(null);
  const [prizeCycleIdx, setPrizeCycleIdx] = useState(0);
  const [roletaNowMs, setRoletaNowMs] = useState(() => Date.now());
  const buyLockTimerRef = useRef<number | null>(null);
  const spinTimersRef = useRef<number[]>([]);
  const wheelElRef = useRef<HTMLDivElement | null>(null);
  const wheelAngleRef = useRef<number>(0);
  const isSpinningRef = useRef<boolean>(false);
  const activeBatchRef = useRef<{
    rolled: Array<{ segIdx: number; outcome: CrateRewardOutcome }>;
    showcase: { segIdx: number; outcome: CrateRewardOutcome };
  } | null>(null);
  const pendingSpinGrantRef = useRef<{
    costToDeduct: number;
    outcomes: CrateRewardOutcome[];
  } | null>(null);
  const onOpenCratesRef = useRef(onOpenCrates);
  const onOpenCrateRef = useRef(onOpenCrate);
  onOpenCratesRef.current = onOpenCrates;
  onOpenCrateRef.current = onOpenCrate;
  const roletaSectionRef = useRef<HTMLElement | null>(null);
  const powerupsSectionRef = useRef<HTMLElement | null>(null);
  const skinsSectionRef = useRef<HTMLElement | null>(null);

  const flushPendingSpinGrant = () => {
    const pending = pendingSpinGrantRef.current;
    if (!pending) return;
    pendingSpinGrantRef.current = null;
    if (onOpenCratesRef.current) {
      onOpenCratesRef.current(pending.costToDeduct, pending.outcomes);
    } else if (onOpenCrateRef.current && pending.outcomes[0]) {
      onOpenCrateRef.current(pending.costToDeduct, pending.outcomes[0]);
    }
  };

  const triggerGuardedBuy = (key: string, action: () => void) => {
    if (buyLockKey !== null) return;
    setBuyLockKey(key);
    action();
    if (buyLockTimerRef.current !== null) {
      window.clearTimeout(buyLockTimerRef.current);
    }
    buyLockTimerRef.current = window.setTimeout(() => {
      setBuyLockKey(null);
      buyLockTimerRef.current = null;
    }, 380);
  };

  useEffect(() => {
    if (!open) return;
    const id = window.setInterval(() => {
      setPrizeCycleIdx((prev) => (prev + 1) % 12);
    }, 1250);
    return () => window.clearInterval(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setRoletaNowMs(Date.now());
    const id = window.setInterval(() => {
      setRoletaNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [open]);

  // Continuous smooth slow idle spin whenever the Roleta wheel is resting
  useEffect(() => {
    if (!open || isSpinning || crateReveals) return;
    const el = wheelElRef.current;
    if (el) {
      el.style.transition = 'none';
      el.style.transform = `rotate(${wheelAngleRef.current}deg)`;
    }
    let rafId = 0;
    let lastTime = performance.now();
    const IDLE_DEG_PER_SEC = 12;
    const tick = (now: number) => {
      if (isSpinningRef.current) return;
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      wheelAngleRef.current = (wheelAngleRef.current + dt * IDLE_DEG_PER_SEC) % 360;
      const wheelEl = wheelElRef.current;
      if (wheelEl) {
        wheelEl.style.transition = 'none';
        wheelEl.style.transform = `rotate(${wheelAngleRef.current}deg)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [open, isSpinning, crateReveals]);

  useEffect(() => {
    if (open) {
      isSpinningRef.current = false;
      activeBatchRef.current = null;
      setIsSpinning(false);
      setSpinStepInfo(null);
      setLandedBatchOutcomes([]);
      setLatestStepOutcome(null);
      setCrateReveals(null);
      setPreviewPayload(null);
      setBuyLockKey(null);
      window.setTimeout(() => {
        if (initialTab === 'crates') {
          roletaSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (initialTab === 'powerups') {
          powerupsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (initialTab !== 'all') {
          skinsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    }
    return () => {
      spinTimersRef.current.forEach((t) => window.clearTimeout(t));
      spinTimersRef.current = [];
      activeBatchRef.current = null;
      // If player already paid upfront and closed Shop mid-spin, never lose their rewards
      flushPendingSpinGrant();
      if (buyLockTimerRef.current !== null) {
        window.clearTimeout(buyLockTimerRef.current);
        buyLockTimerRef.current = null;
      }
    };
  }, [open, initialTab]);

  if (!open) return null;

  const ownedSet = new Set(skinInventory.ownedSkinIds);
  const allBaseProfiles = [...HOUSEMATE_PROFILES, ...NPC_PROFILES, ...SHOP_HOUSEMATE_PROFILES];
  const roletaRotation = getRoletaGrandRotation(roletaNowMs);
  const activeGrandSkinId = roletaRotation.activeSkinId;
  const grandSkin = SHOP_SKINS.find((s) => s.id === activeGrandSkinId);
  const nextGrandSkin = SHOP_SKINS.find((s) => s.id === roletaRotation.nextSkinId);
  const roletaCountdown = formatRoletaCountdown(roletaRotation.msUntilNext);

  const getDaysUntilSkinInRoleta = (skinId: string): number => {
    const pos = ROLETA_GRAND_ROTATION.indexOf(skinId as (typeof ROLETA_GRAND_ROTATION)[number]);
    if (pos === -1) return -1;
    return (pos - roletaRotation.index + ROLETA_GRAND_ROTATION.length) % ROLETA_GRAND_ROTATION.length;
  };

  const rollSingleOutcome = (alreadyOwnedGrand: boolean): { segIdx: number; outcome: CrateRewardOutcome } => {
    const roll = Math.random() * 100;
    let acc = 0;
    let targetIdx = 1;
    for (let i = 0; i < ROLETA_SEGMENTS.length; i++) {
      acc += ROLETA_SEGMENTS[i].weight;
      if (roll < acc) {
        targetIdx = i;
        break;
      }
    }
    const seg = ROLETA_SEGMENTS[targetIdx];
    let outcome: CrateRewardOutcome;

    if (seg.isGrandPrize) {
      if (grandSkin && !alreadyOwnedGrand) {
        outcome = {
          tier: 'jackpot',
          crateName: 'Kuya Roleta',
          label: grandSkin.name,
          coinsWon: 100,
          skinUnlocked: grandSkin,
        };
      } else {
        outcome = {
          tier: 'jackpot',
          crateName: 'Kuya Roleta',
          label: '5,000 Coins Jackpot',
          coinsWon: 5000,
          duplicateRefund: true,
        };
      }
    } else if (seg.bagItemId) {
      const def = HOUSE_SHOP_ITEMS.find((i) => i.id === seg.bagItemId);
      outcome = {
        tier: 'epic',
        crateName: 'Kuya Roleta',
        label: def?.name ?? seg.fullLabel,
        coinsWon: 0,
        bagItemWon: seg.bagItemId,
      };
    } else if (seg.isSagaRandom) {
      const pick =
        SAGA_BOOSTER_SHOP_ITEMS[Math.floor(Math.random() * SAGA_BOOSTER_SHOP_ITEMS.length)];
      outcome = {
        tier: 'rare',
        crateName: 'Kuya Roleta',
        label: pick.name,
        coinsWon: 0,
        sagaBoosterWon: pick.id,
      };
    } else {
      outcome = {
        tier: 'common',
        crateName: 'Kuya Roleta',
        label: `${seg.coins.toLocaleString()} Coins`,
        coinsWon: seg.coins,
      };
    }
    return { segIdx: targetIdx, outcome };
  };

  const finishRoletaBatch = (snapToShowcase: boolean) => {
    spinTimersRef.current.forEach((t) => window.clearTimeout(t));
    spinTimersRef.current = [];

    const batch = activeBatchRef.current;
    activeBatchRef.current = null;

    let finalAngle = ((wheelAngleRef.current % 360) + 360) % 360;
    if (snapToShowcase && batch) {
      const segAngle = 360 / ROLETA_SEGMENTS.length;
      const targetCenter = batch.showcase.segIdx * segAngle + segAngle / 2;
      finalAngle = (360 - (targetCenter % 360) + 360) % 360;
    }
    wheelAngleRef.current = finalAngle;
    const wheelEl = wheelElRef.current;
    if (wheelEl) {
      wheelEl.style.transition = 'none';
      wheelEl.style.transform = `rotate(${finalAngle}deg)`;
    }

    flushPendingSpinGrant();
    isSpinningRef.current = false;
    setIsSpinning(false);
    setSpinStepInfo(null);
    setLatestStepOutcome(null);

    if (batch) {
      const outcomes = batch.rolled.map((r) => r.outcome);
      setLandedBatchOutcomes(outcomes);
      setCrateReveals(outcomes);
      if (batch.showcase.outcome.tier === 'jackpot') {
        sound.playVictory();
      } else if (batch.showcase.outcome.tier === 'epic' || batch.showcase.outcome.tier === 'rare') {
        sound.playHug(4, true);
      } else {
        sound.playPickup();
      }
    }
  };

  const handleSkipRoletaSpin = () => {
    if (!isSpinningRef.current) return;
    sound.playClick();
    finishRoletaBatch(true);
  };

  const handleSpinRoleta = (count: 1 | 5 = 1) => {
    const totalCost = ROLETA_SPIN_COST * count;
    if (coins < totalCost || isSpinning) return;

    // Deduct the full spin cost immediately on click so 1x (1,000c) / 5x (5,000c) is crystal clear
    let costToDeductOnFinish = totalCost;
    if (onSpendRoletaCoins) {
      const paid = onSpendRoletaCoins(totalCost);
      if (!paid) return;
      costToDeductOnFinish = 0;
    }

    setLastSpinCost(totalCost);
    isSpinningRef.current = true;
    setIsSpinning(true);
    setCrateReveals(null);
    setLandedBatchOutcomes([]);
    setLatestStepOutcome(null);
    setSpinStepInfo({ current: 1, total: count });
    sound.playClick();

    // Pre-roll outcomes (if today's Grand Prize is pulled mid-batch, later pulls convert to 5k jackpot)
    let hasGrand = ownedSet.has(activeGrandSkinId);
    const rolled: Array<{ segIdx: number; outcome: CrateRewardOutcome }> = [];
    for (let i = 0; i < count; i++) {
      const res = rollSingleOutcome(hasGrand);
      if (res.outcome.skinUnlocked?.id === activeGrandSkinId) {
        hasGrand = true;
      }
      rolled.push(res);
    }

    const rankOrder: Record<CrateRewardOutcome['tier'], number> = {
      jackpot: 0,
      epic: 1,
      rare: 2,
      common: 3,
    };
    const showcase = rolled.reduce((best, cur) =>
      rankOrder[cur.outcome.tier] < rankOrder[best.outcome.tier] ? cur : best,
    );

    const outcomes = rolled.map((r) => r.outcome);
    pendingSpinGrantRef.current = { costToDeduct: costToDeductOnFinish, outcomes };
    activeBatchRef.current = { rolled, showcase };

    const segAngle = 360 / ROLETA_SEGMENTS.length; // 45 deg
    const isMulti = count > 1;

    const runPullStep = (stepIdx: number) => {
      if (!isSpinningRef.current || !activeBatchRef.current) return;
      const step = rolled[stepIdx];
      if (!step) {
        finishRoletaBatch(false);
        return;
      }

      setSpinStepInfo({ current: stepIdx + 1, total: count });
      setLatestStepOutcome(null);

      const fullTurns = isMulti ? 3 : 6;
      const durationMs = isMulti ? 1550 : 4200;
      const jitter = (Math.random() - 0.5) * 16;
      const targetCenter = step.segIdx * segAngle + segAngle / 2 + jitter;
      const desiredMod = (360 - (targetCenter % 360) + 360) % 360;
      const startAngle = wheelAngleRef.current;
      const currentMod = ((startAngle % 360) + 360) % 360;
      const deltaToAlign = (desiredMod - currentMod + 360) % 360;
      const nextRotation = startAngle + fullTurns * 360 + deltaToAlign;
      wheelAngleRef.current = nextRotation;

      const el = wheelElRef.current;
      if (el) {
        el.style.transition = 'none';
        el.style.transform = `rotate(${startAngle}deg)`;
        void el.offsetWidth;
        el.style.transition = `transform ${durationMs}ms cubic-bezier(0.12, 0.85, 0.16, 1)`;
        el.style.transform = `rotate(${nextRotation}deg)`;
      }

      spinTimersRef.current.forEach((t) => window.clearTimeout(t));
      spinTimersRef.current = [];

      const tickDelays = isMulti
        ? [90, 210, 360, 540, 760, 1020, 1300]
        : [120, 260, 420, 600, 810, 1050, 1340, 1680, 2080, 2550, 3100, 3680];
      for (const ms of tickDelays) {
        spinTimersRef.current.push(
          window.setTimeout(() => {
            sound.playClick();
          }, ms),
        );
      }

      spinTimersRef.current.push(
        window.setTimeout(() => {
          if (!isSpinningRef.current || !activeBatchRef.current) return;
          const normalized = ((nextRotation % 360) + 360) % 360;
          wheelAngleRef.current = normalized;
          const wheelEl = wheelElRef.current;
          if (wheelEl) {
            wheelEl.style.transition = 'none';
            wheelEl.style.transform = `rotate(${normalized}deg)`;
          }

          if (!isMulti) {
            finishRoletaBatch(false);
            return;
          }

          // Multi-spin (5x): reveal this individual pull briefly before starting the next spin
          if (step.outcome.tier === 'jackpot') {
            sound.playVictory();
          } else if (step.outcome.tier === 'epic' || step.outcome.tier === 'rare') {
            sound.playHug(4, true);
          } else {
            sound.playPickup();
          }
          setLatestStepOutcome(step.outcome);
          setLandedBatchOutcomes((prev) => [...prev, step.outcome]);

          const pauseMs = step.outcome.tier === 'jackpot' ? 920 : 620;
          spinTimersRef.current.push(
            window.setTimeout(() => {
              if (!isSpinningRef.current || !activeBatchRef.current) return;
              if (stepIdx + 1 < rolled.length) {
                runPullStep(stepIdx + 1);
              } else {
                finishRoletaBatch(false);
              }
            }, pauseMs),
          );
        }, durationMs + 45),
      );
    };

    runPullStep(0);
  };

  const renderSkinPreview = (housemateId: string, skinId: string | null, sizeClass = 'w-16 h-20 sm:w-20 sm:h-24 lg:w-24 lg:h-28') => {
    const figureClass = `${sizeClass} relative z-10`;
    if (housemateId === 'ronnie') {
      return <RonnieFigure pose="walk" skinId={skinId ?? undefined} className={figureClass} />;
    }
    if (housemateId === 'jeo') {
      return <JeoFigure pose="mop" skinId={skinId ?? undefined} className={figureClass} />;
    }
    const baseProfile =
      allBaseProfiles.find((p) => p.id === housemateId) ?? HOUSEMATE_PROFILES[0];
    const previewProfile = skinId
      ? applyEquippedSkinToProfile(baseProfile, { [housemateId]: skinId })
      : baseProfile;
    return <HousemateFigure profile={previewProfile} pose="walk" className={figureClass} />;
  };

  const scrollToRoleta = () => {
    roletaSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const visibleShopSkins = SHOP_SKINS.filter((skin) =>
    isSecretSkinVisible(skin, ownedSet, summonSheaCount),
  );
  const availableSkins = visibleShopSkins.filter((skin) => !ownedSet.has(skin.id));
  const purchasedSkins = visibleShopSkins.filter((skin) => ownedSet.has(skin.id));

  // Profile for Ending Fairy head inside the Roleta wheel & Grand rarity box
  const grandBaseProfile = grandSkin
    ? allBaseProfiles.find((p) => p.id === grandSkin.housemateId) ?? null
    : null;
  const grandPreviewProfile =
    grandSkin && grandBaseProfile
      ? applyEquippedSkinToProfile(grandBaseProfile, { [grandSkin.housemateId]: grandSkin.id })
      : null;

  // 4 compact minimal rarity boxes placed above the Spin buttons (auto-cycling icons, zero item text!)
  const commonCycleAmounts = [500, 750, 1000] as const;
  const commonCycleVal = commonCycleAmounts[prizeCycleIdx % commonCycleAmounts.length];
  const rareCycleBooster =
    SAGA_BOOSTER_SHOP_ITEMS[prizeCycleIdx % SAGA_BOOSTER_SHOP_ITEMS.length];
  const epicCycleIds: BagItemId[] = ['mop', 'shield_charm', 'summon_shea'];
  const epicCycleId = epicCycleIds[prizeCycleIdx % epicCycleIds.length];

  const roletaRarityBoxes: Array<{
    key: string;
    odds: string;
    border: string;
    bg: string;
    labelColor: string;
    ariaLabel: string;
    icon: React.ReactNode;
    onClick: () => void;
  }> = [
    {
      key: 'tier-common',
      odds: '39%',
      border: '#10B981',
      bg: 'linear-gradient(160deg, #A7F3D0 0%, #D1FAE5 55%, #ECFDF5 100%)',
      labelColor: '#047857',
      ariaLabel: 'Preview Common coin prizes (39%)',
      icon: (
        <div key={`c-${commonCycleVal}`} className="flex flex-col items-center justify-center animate-pop-in">
          <GameCoinIcon size="md" />
          <span className="mt-0.5 text-[9px] font-black text-[#047857] tabular-nums leading-none">
            {commonCycleVal.toLocaleString()}
          </span>
        </div>
      ),
      onClick: () =>
        setPreviewPayload({
          kind: 'roletaGroup',
          title: 'Common Coins',
          rarityLabel: 'COMMON',
          totalOdds: '39%',
          borderColor: '#10B981',
          labelColor: '#047857',
          cardBg: 'linear-gradient(180deg, #D1FAE5 0%, #ECFDF5 60%, #FFFFFF 100%)',
          items: [
            { label: '500 Coins', odds: '14%', icon: <GameCoinIcon size="sm" /> },
            { label: '750 Coins', odds: '13%', icon: <GameCoinIcon size="sm" /> },
            { label: '1,000 Coins', odds: '12%', icon: <GameCoinIcon size="sm" /> },
          ],
        }),
    },
    {
      key: 'tier-rare',
      odds: '36%',
      border: '#0284C7',
      bg: 'linear-gradient(160deg, #7DD3FC 0%, #BAE6FD 55%, #E0F2FE 100%)',
      labelColor: '#0369A1',
      ariaLabel: 'Preview Rare Saga Power-Up prizes (36%)',
      icon: (
        <div key={`r-${rareCycleBooster.id}`} className="animate-pop-in">
          <SagaBoosterIcon id={rareCycleBooster.id} className="w-8 h-8" />
        </div>
      ),
      onClick: () =>
        setPreviewPayload({
          kind: 'roletaGroup',
          title: 'Saga Power-Ups',
          rarityLabel: 'RARE',
          totalOdds: '36%',
          borderColor: '#0284C7',
          labelColor: '#0369A1',
          cardBg: 'linear-gradient(180deg, #BAE6FD 0%, #E0F2FE 60%, #FFFFFF 100%)',
          items: SAGA_BOOSTER_SHOP_ITEMS.map((b) => ({
            label: b.name,
            odds: '9%',
            icon: <SagaBoosterIcon id={b.id} className="w-7 h-7" />,
          })),
        }),
    },
    {
      key: 'tier-epic',
      odds: '24%',
      border: '#9333EA',
      bg: 'linear-gradient(160deg, #D8B4FE 0%, #E9D5FF 55%, #F3E8FF 100%)',
      labelColor: '#6B21A8',
      ariaLabel: 'Preview Epic House Item prizes (24%)',
      icon: (
        <div key={`e-${epicCycleId}`} className="animate-pop-in">
          <BagItemIcon id={epicCycleId} className="w-8 h-8" />
        </div>
      ),
      onClick: () =>
        setPreviewPayload({
          kind: 'roletaGroup',
          title: 'House Items',
          rarityLabel: 'EPIC',
          totalOdds: '24%',
          borderColor: '#9333EA',
          labelColor: '#6B21A8',
          cardBg: 'linear-gradient(180deg, #E9D5FF 0%, #F3E8FF 60%, #FFFFFF 100%)',
          items: [
            { label: 'House Mop', odds: '8%', icon: <BagItemIcon id="mop" className="w-7 h-7" /> },
            {
              label: 'Shield Charm',
              odds: '8%',
              icon: <BagItemIcon id="shield_charm" className="w-7 h-7" />,
            },
            {
              label: 'Summon Shea',
              odds: '8%',
              icon: <BagItemIcon id="summon_shea" className="w-7 h-7" />,
            },
          ],
        }),
    },
    ...(grandSkin
      ? [
          {
            key: 'tier-grand',
            odds: '1%',
            border: '#D97706',
            bg: 'linear-gradient(155deg, #FDE047 0%, #FDE68A 50%, #FECDD3 100%)',
            labelColor: '#92400E',
            ariaLabel: `Preview Grand Prize ${grandSkin.name} skin (1%)`,
            icon: grandPreviewProfile ? (
              <div className="relative flex items-center justify-center">
                <Crown className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-3.5 h-3.5 text-[#B45309] fill-[#FACC15] z-10" />
                <HousematePortrait profile={grandPreviewProfile} className="w-9 h-9" />
              </div>
            ) : (
              renderSkinPreview(grandSkin.housemateId, grandSkin.id, 'w-9 h-10')
            ),
            onClick: () =>
              setPreviewPayload({
                kind: 'skin',
                skin: grandSkin,
                owned: ownedSet.has(grandSkin.id),
                equipped: skinInventory.equippedByHousemate[grandSkin.housemateId] === grandSkin.id,
                canAfford: false,
                oddsText: '1% · Today’s Grand Prize (Refreshes 8 AM)',
              }),
          },
        ]
      : []),
  ];

  const renderSkinCard = (skin: HousemateSkin, isPurchased: boolean) => {
    const meta = SKIN_RARITY_META[skin.rarity];
    const isAchievementLocked = Boolean(skin.achievementTrackId);
    const achTarget = skin.achievementThreshold ?? 100;
    const achProgress = Math.min(summonSheaCount, achTarget);
    const achReady = summonSheaCount >= achTarget;
    const isLimitedEvent =
      skin.rarity === 'limited' && !skin.spinOnly && !isAchievementLocked;
    const canAfford =
      coins >= skin.price && !skin.spinOnly && !isLimitedEvent && !isAchievementLocked;
    const roletaDaysWait = getDaysUntilSkinInRoleta(skin.id);
    const isTodayRoleta = roletaDaysWait === 0;
    const roletaOddsText = skin.spinOnly
      ? isTodayRoleta
        ? '1% · Today’s Roleta Grand Prize'
        : roletaDaysWait === 1
          ? '1% · Roleta Grand Prize (Tomorrow 8 AM)'
          : roletaDaysWait > 1
            ? `1% · Roleta Grand Prize (In ${roletaDaysWait} days · 8 AM)`
            : '1% · Roleta Spin Only'
      : undefined;
    return (
      <div
        key={skin.id}
        role="button"
        tabIndex={0}
        onClick={() => {
          sound.playClick();
          setPreviewPayload({
            kind: 'skin',
            skin,
            owned: isPurchased,
            equipped: skinInventory.equippedByHousemate[skin.housemateId] === skin.id,
            canAfford: coins >= skin.price && !isLimitedEvent,
            oddsText: roletaOddsText,
          });
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            sound.playClick();
            setPreviewPayload({
              kind: 'skin',
              skin,
              owned: isPurchased,
              equipped: skinInventory.equippedByHousemate[skin.housemateId] === skin.id,
              canAfford: coins >= skin.price && !isLimitedEvent,
              oddsText: roletaOddsText,
            });
          }
        }}
        className={`group relative rounded-2xl border-[2.5px] p-2.5 flex flex-col items-center justify-between text-center cursor-pointer transition-transform hover:-translate-y-0.5 active:translate-y-0 ${
          isPurchased ? 'opacity-90' : ''
        }`}
        style={{
          borderColor: isPurchased ? '#C7B089' : meta.borderColor,
          background: isPurchased
            ? 'linear-gradient(180deg, #F4E7CF 0%, #ECE0C6 100%)'
            : meta.cardBg,
          boxShadow: isPurchased ? '0 3px 0 #C7B089' : `0 4px 0 ${meta.borderColor}66`,
        }}
      >
        <div className="w-full flex flex-col items-center">
          {/* Colored Rarity Label */}
          <span
            className="inline-flex items-center justify-center gap-1 text-[9px] lg:text-[9.5px] font-black uppercase tracking-[0.07em] max-w-full truncate"
            style={{ color: meta.labelColor }}
          >
            {(skin.rarity === 'limited' || skin.rarity === 'legend') && (
              <Crown className="w-3 h-3 shrink-0" />
            )}
            <span className="truncate">{skin.subtitle}</span>
          </span>

          {/* Direct full-card character preview (NO inner box!) */}
          <div className="mt-1 relative w-full h-24 sm:h-28 flex items-center justify-center">
            {skin.spinOnly && !isPurchased && (
              <span className="absolute top-0.5 right-0 px-1.5 py-0.5 rounded-full bg-[#FEF3C7] border border-[#D97706] text-[8px] font-black uppercase tracking-wider text-[#92400E] z-20">
                {isTodayRoleta ? 'Today' : 'Roleta'}
              </span>
            )}
            {isAchievementLocked && !isPurchased && (
              <span className="absolute top-0.5 right-0 px-1.5 py-0.5 rounded-full bg-[#E0F2FE] border border-[#0284C7] text-[8px] font-black uppercase tracking-wider text-[#0369A1] inline-flex items-center gap-0.5 z-20">
                <Lock className="w-2.5 h-2.5" />
                <span>{achReady ? 'Ready!' : `${achProgress}/${achTarget}`}</span>
              </span>
            )}
            {renderSkinPreview(skin.housemateId, skin.id, 'w-16 h-20 sm:w-20 sm:h-24')}
          </div>

          {/* Skin Name ONLY */}
          <h4 className="mt-1 font-display text-xs sm:text-sm font-bold text-[#2B1B12] leading-tight line-clamp-1">
            {skin.name}
          </h4>
        </div>

        {/* Action Button */}
        {isPurchased ? (
          <div className="mt-2 w-full h-8 rounded-xl bg-[#ECFDF5] text-[#047857] text-[11px] font-black border-2 border-[#10B981] inline-flex items-center justify-center gap-1">
            <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
            <span>Owned</span>
          </div>
        ) : skin.spinOnly ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              sound.playClick();
              scrollToRoleta();
            }}
            className={`mt-2 w-full h-8 rounded-xl text-[10.5px] font-black border-2 inline-flex items-center justify-center gap-1 cursor-pointer hover:brightness-105 ${
              isTodayRoleta
                ? 'border-[#B45309] bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-[#451A03] shadow-[0_2px_0_#B45309]'
                : 'border-[#D97706] bg-[#FEF3C7] text-[#92400E] shadow-[0_2px_0_#D9770666]'
            }`}
          >
            {isTodayRoleta ? (
              <>
                <Dices className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Spin Only</span>
              </>
            ) : (
              <>
                <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {roletaDaysWait === 1 ? 'Tomorrow 8 AM' : `In ${roletaDaysWait}d · 8 AM`}
                </span>
              </>
            )}
          </button>
        ) : isAchievementLocked ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              sound.playClick();
              onOpenBadges?.();
            }}
            className={`mt-2 w-full h-8 rounded-xl text-[10px] font-black border-2 inline-flex items-center justify-center gap-1 cursor-pointer tabular-nums ${
              achReady
                ? 'border-[#075985] bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white shadow-[0_2px_0_#075985]'
                : 'border-[#0284C7] bg-[#E0F2FE] text-[#0369A1] shadow-[0_2px_0_#0284C744]'
            }`}
          >
            {achReady ? (
              <>
                <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span className="truncate">Claim in Badges</span>
              </>
            ) : (
              <>
                <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span className="truncate">Summon {achProgress}/{achTarget}</span>
              </>
            )}
          </button>
        ) : isLimitedEvent ? (
          <div className="mt-2 w-full h-8 rounded-xl bg-gradient-to-b from-[#FEF3C7] to-[#FDE68A] text-[#92400E] text-[11px] font-black border-2 border-[#D97706] shadow-[0_2px_0_#B4530966] inline-flex items-center justify-center gap-1 tracking-wider">
            <Crown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>EVENT</span>
          </div>
        ) : (
          <button
            type="button"
            disabled={!canAfford || buyLockKey !== null}
            onClick={(e) => {
              e.stopPropagation();
              triggerGuardedBuy(`skin:${skin.id}`, () => onBuySkin(skin));
            }}
            className={`mt-2 w-full h-8 rounded-xl inline-flex items-center justify-center gap-1.5 px-2 text-[11px] font-black border-2 tabular-nums transition-all ${
              canAfford && buyLockKey === null
                ? 'text-white border-[#2B1B12]/15 cursor-pointer active:translate-y-[1px] hover:brightness-105'
                : 'bg-[#EDE1C8] text-[#8D6E53] border-[#D2BD96] cursor-not-allowed'
            }`}
            style={
              canAfford && buyLockKey === null
                ? {
                    background: meta.buttonBg,
                    boxShadow: `0 2.5px 0 ${meta.buttonShadow}`,
                  }
                : undefined
            }
          >
            <GameCoinIcon size="xs" />
            <span>{skin.price.toLocaleString()}</span>
          </button>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center lg:p-5 bg-[#221710]/72 backdrop-blur-[2px] animate-backdrop-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shop-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full h-dvh lg:h-auto lg:max-w-4xl lg:max-h-[calc(100dvh-1.25rem)] rounded-none lg:rounded-3xl bg-[#FFF9EE] border-0 lg:border-[3px] border-[#2B1B12] lg:shadow-[0_10px_0_#2B1B12,0_24px_48px_rgba(0,0,0,0.45)] pl-[max(0.9rem,env(safe-area-inset-left))] pr-[max(0.9rem,env(safe-area-inset-right))] pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:p-6 flex flex-col overflow-hidden animate-pop-in"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E5CFA9] shrink-0">
          <h2 id="shop-title" className="font-display text-xl sm:text-2xl lg:text-3xl font-bold text-[#2B1B12] truncate">
            Housemate Shop
          </h2>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <CoinBadge coins={coins} />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close shop"
              className="w-9 h-9 lg:w-10 lg:h-10 rounded-xl bg-[#F3E5CA] hover:bg-[#E7D0A5] border-2 border-[#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer ui-icon-btn"
            >
              <X className="w-4 h-4 lg:w-5 lg:h-5" />
            </button>
          </div>
        </div>

        {/* Single-Scroll Storefront */}
        <div className="flex-1 min-h-0 overflow-y-auto py-3 pr-0.5 space-y-5">
          {/* ROW 1: ROLETA SPIN */}
          <section ref={roletaSectionRef} className="space-y-2 scroll-mt-2">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <h3 className="font-display text-base sm:text-lg font-bold text-[#2B1B12] inline-flex items-center gap-1.5">
                <RoletaWheelIcon className="w-5 h-5 shrink-0" />
                <span>Roleta Spin</span>
              </h3>
              <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-[#B45309] tabular-nums">
                <GameCoinIcon size="xs" />
                <span>{ROLETA_SPIN_COST.toLocaleString()} / spin</span>
              </span>
            </div>

            <div className="rounded-3xl bg-gradient-to-br from-[#FFFDF8] via-[#FEF3C7]/70 to-[#F6E8CC] border-[2.5px] border-[#2B1B12] shadow-[0_5px_0_#2B1B12] p-3 sm:p-4">
              <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-3 sm:gap-5 items-center">
                {/* Wheel with crisp icon wedges & Ending Fairy head on GRAND wedge */}
                <div className="flex flex-col items-center justify-center relative shrink-0">
                  <div className="relative z-20 -mb-2.5">
                    <svg viewBox="0 0 36 30" className="w-6 h-5 sm:w-7 sm:h-6 drop-shadow-[0_2px_0_#2B1B12]" aria-hidden="true">
                      <path
                        d="M18 28 L3 4 Q18 0 33 4 Z"
                        fill="#E83663"
                        stroke="#2B1B12"
                        strokeWidth="2.8"
                        strokeLinejoin="round"
                      />
                      <circle cx="18" cy="8" r="3.2" fill="#FEF08A" stroke="#2B1B12" strokeWidth="1.6" />
                    </svg>
                  </div>

                  <div className="relative w-[178px] h-[178px] sm:w-[202px] sm:h-[202px] rounded-full p-1.5 bg-[#2B1B12] shadow-[0_6px_0_#1A100A,0_12px_20px_rgba(43,27,18,0.24)]">
                    <div
                      ref={wheelElRef}
                      className="relative w-full h-full rounded-full overflow-hidden will-change-transform"
                    >
                      <svg viewBox="0 0 260 260" className="w-full h-full block">
                        <circle cx="130" cy="130" r="127" fill="#D97706" stroke="#2B1B12" strokeWidth="4" />

                        {ROLETA_SEGMENTS.map((seg, i) => {
                          const segDeg = 360 / ROLETA_SEGMENTS.length;
                          const start = i * segDeg;
                          const end = start + segDeg;
                          return (
                            <path
                              key={seg.id}
                              d={buildWedgePath(130, 130, 118, start, end)}
                              fill={seg.fill}
                              stroke="#2B1B12"
                              strokeWidth="2.4"
                            />
                          );
                        })}

                        {Array.from({ length: 18 }).map((_, i) => {
                          const pt = polarToCartesian(130, 130, 121, i * 20);
                          return (
                            <circle
                              key={i}
                              cx={pt.x}
                              cy={pt.y}
                              r="3.2"
                              fill={i % 2 === 0 ? '#FEF08A' : '#FFFFFF'}
                              stroke="#2B1B12"
                              strokeWidth="1.3"
                            />
                          );
                        })}

                        <circle cx="130" cy="130" r="26" fill="#2B1B12" />
                        <circle cx="130" cy="130" r="21" fill="#E83663" stroke="#FEF08A" strokeWidth="2.5" />
                        <text
                          x="130"
                          y="131"
                          fill="#FFFDF8"
                          fontSize="11.5"
                          fontWeight="900"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          style={{ fontFamily: 'var(--font-display)' }}
                        >
                          SPIN
                        </text>
                      </svg>

                      {/* Crisp HTML icon overlays rotating identically with the wheel */}
                      {ROLETA_SEGMENTS.map((seg, i) => {
                        const segDeg = 360 / ROLETA_SEGMENTS.length;
                        const mid = i * segDeg + segDeg / 2;
                        const rad = ((mid - 90) * Math.PI) / 180;
                        const distPct = 31.5;
                        const leftPct = 50 + distPct * Math.cos(rad);
                        const topPct = 50 + distPct * Math.sin(rad);
                        return (
                          <div
                            key={`icon-${seg.id}`}
                            className="pointer-events-none absolute flex flex-col items-center justify-center"
                            style={{
                              left: `${leftPct}%`,
                              top: `${topPct}%`,
                              transform: `translate(-50%, -50%) rotate(${mid}deg)`,
                            }}
                          >
                            {seg.isGrandPrize ? (
                              <div className="relative flex items-center justify-center">
                                <Crown className="absolute -top-2 left-1/2 -translate-x-1/2 w-3 h-3 text-[#B45309] fill-[#FEF08A] z-10" />
                                {grandPreviewProfile ? (
                                  <HousematePortrait
                                    profile={grandPreviewProfile}
                                    className="w-8 h-8 sm:w-9 sm:h-9 drop-shadow-[0_1px_1px_rgba(43,27,18,0.45)]"
                                  />
                                ) : (
                                  <Sparkles className="w-5 h-5 text-[#92400E]" />
                                )}
                              </div>
                            ) : seg.bagItemId ? (
                              <BagItemIcon
                                id={seg.bagItemId}
                                className="w-6 h-6 sm:w-7 sm:h-7 drop-shadow-[0_1px_1px_rgba(0,0,0,0.2)]"
                              />
                            ) : seg.isSagaRandom ? (
                              <SagaBoosterIcon
                                id={seg.id === 'rare_a' ? 'pizza' : 'donut'}
                                className="w-6 h-6 sm:w-7 sm:h-7 drop-shadow-[0_1px_1px_rgba(0,0,0,0.2)]"
                              />
                            ) : (
                              <div className="flex flex-col items-center leading-none">
                                <GameCoinIcon size="xs" />
                                <span
                                  className="mt-0.5 text-[8.5px] font-black tabular-nums leading-none"
                                  style={{ color: seg.textColor }}
                                >
                                  {seg.shortLabel}
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right: Daily Grand Prize Banner + 4 Compact Rarity Boxes + Spin Buttons */}
                <div className="flex flex-col gap-2 min-w-0">
                  {grandSkin && (
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 px-1 text-[11px] font-bold text-[#5A3F2D]">
                      <div className="inline-flex items-center gap-1.5 min-w-0">
                        <Crown className="w-3.5 h-3.5 text-[#D97706] fill-[#FACC15] shrink-0" />
                        <span className="font-display font-bold text-[#2B1B12] truncate">
                          {grandSkin.name}
                        </span>
                        {nextGrandSkin && (
                          <span className="text-[10.5px] font-bold text-[#7A5E4B] truncate hidden sm:inline">
                            · Next: {nextGrandSkin.name}
                          </span>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-[#B45309] tabular-nums whitespace-nowrap">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>8 AM · {roletaCountdown}</span>
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-4 gap-2">
                    {roletaRarityBoxes.map((box) => (
                      <button
                        key={box.key}
                        type="button"
                        aria-label={box.ariaLabel}
                        onClick={() => {
                          sound.playClick();
                          box.onClick();
                        }}
                        className="rounded-2xl border-[2.5px] h-[74px] sm:h-[82px] px-1 py-1.5 flex flex-col items-center justify-between cursor-pointer transition-transform hover:-translate-y-0.5 active:translate-y-0"
                        style={{
                          borderColor: box.border,
                          background: box.bg,
                          boxShadow: `0 3px 0 ${box.border}66`,
                        }}
                      >
                        <div className="flex-1 flex items-center justify-center">
                          {box.icon}
                        </div>
                        <span
                          className="text-[9.5px] font-black tabular-nums leading-none"
                          style={{ color: box.labelColor }}
                        >
                          {box.odds}
                        </span>
                      </button>
                    ))}
                  </div>

                  {isSpinning ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 min-w-0 h-11 rounded-2xl border-2 border-[#2B1B12] bg-[#FFFDF8] px-3 flex items-center justify-between gap-2 shadow-[0_2px_0_rgba(43,27,18,0.2)]">
                          <div className="inline-flex items-center gap-1.5 min-w-0">
                            <RotateCw className="w-4 h-4 shrink-0 animate-spin text-[#D97706]" />
                            <span className="font-display text-xs sm:text-sm font-black text-[#2B1B12] truncate tabular-nums">
                              {spinStepInfo && spinStepInfo.total > 1
                                ? `Spin ${spinStepInfo.current} / ${spinStepInfo.total}`
                                : 'Spinning...'}
                            </span>
                          </div>
                          {latestStepOutcome && (
                            <span
                              className="text-[10.5px] sm:text-xs font-black truncate max-w-[130px] sm:max-w-[170px] animate-pop-in"
                              style={{
                                color: ROLETA_OUTCOME_TIER_STYLE[latestStepOutcome.tier].color,
                              }}
                            >
                              {latestStepOutcome.label}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={handleSkipRoletaSpin}
                          aria-label="Skip spin animation"
                          className="ui-btn h-11 px-3.5 sm:px-4 shrink-0 rounded-2xl bg-[#2B1B12] hover:bg-[#3F291C] text-[#FEF08A] font-display text-xs sm:text-sm font-bold border-2 border-[#2B1B12] shadow-[0_3px_0_#B45309] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <FastForward className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Skip</span>
                        </button>
                      </div>

                      {spinStepInfo && spinStepInfo.total > 1 && (
                        <div className="grid grid-cols-5 gap-1.5">
                          {Array.from({ length: spinStepInfo.total }, (_, idx) => {
                            const landed = landedBatchOutcomes[idx];
                            const isActive = idx + 1 === spinStepInfo.current && !landed;
                            const st = landed ? ROLETA_OUTCOME_TIER_STYLE[landed.tier] : null;
                            const compactText = landed
                              ? landed.skinUnlocked
                                ? 'GRAND'
                                : landed.duplicateRefund
                                  ? '5,000c'
                                  : landed.bagItemWon
                                    ? landed.label.split(' ')[0]
                                    : landed.sagaBoosterWon
                                      ? landed.label.split(' ')[0]
                                      : `${landed.coinsWon}c`
                              : `#${idx + 1}`;
                            return (
                              <div
                                key={idx}
                                className={`h-6 rounded-lg border-[1.5px] px-1 flex items-center justify-center text-[9.5px] font-black tabular-nums truncate transition-all ${
                                  landed
                                    ? 'animate-pop-in'
                                    : isActive
                                      ? 'border-[#D97706] bg-[#FEF3C7] text-[#B45309]'
                                      : 'border-[#E2CDA7] bg-[#FBF4E4] text-[#9A7F63]'
                                }`}
                                style={
                                  st
                                    ? {
                                        borderColor: st.border,
                                        background: st.bg,
                                        color: st.color,
                                      }
                                    : undefined
                                }
                              >
                                {compactText}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={coins < ROLETA_SPIN_COST}
                        onClick={() => handleSpinRoleta(1)}
                        className={`ui-btn h-11 rounded-2xl font-display text-xs sm:text-sm font-bold border-2 border-[#2B1B12] inline-flex items-center justify-center gap-1.5 whitespace-nowrap tabular-nums ${
                          coins >= ROLETA_SPIN_COST
                            ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white shadow-[0_3px_0_#2B1B12] cursor-pointer'
                            : 'bg-[#EDE1C8] text-[#8D6E53] border-[#C9AF82] cursor-not-allowed'
                        }`}
                      >
                        <GameCoinIcon size="xs" />
                        <span>Spin 1× · 1,000</span>
                      </button>

                      <button
                        type="button"
                        disabled={coins < ROLETA_SPIN_COST * 5}
                        onClick={() => handleSpinRoleta(5)}
                        className={`ui-btn h-11 rounded-2xl font-display text-xs sm:text-sm font-bold border-2 border-[#2B1B12] inline-flex items-center justify-center gap-1.5 whitespace-nowrap tabular-nums ${
                          coins >= ROLETA_SPIN_COST * 5
                            ? 'bg-gradient-to-r from-[#E83663] to-[#9333EA] hover:brightness-105 text-white shadow-[0_3px_0_#2B1B12] cursor-pointer'
                            : 'bg-[#EDE1C8] text-[#8D6E53] border-[#C9AF82] cursor-not-allowed'
                        }`}
                      >
                        <GameCoinIcon size="xs" />
                        <span>Spin 5× · 5,000</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* ROW 2: HOUSEMATE SAGA POWER-UPS */}
          <section ref={powerupsSectionRef} className="space-y-2 scroll-mt-2">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <h3 className="font-display text-base sm:text-lg font-bold text-[#2B1B12] inline-flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-[#7C3AED] shrink-0" aria-hidden="true" />
                <span>Saga Power-Ups</span>
              </h3>
              <span className="text-[10.5px] font-bold text-[#6E513E]">
                For Housemate Saga · Stored in Bag
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5">
              {SAGA_BOOSTER_SHOP_ITEMS.map((item) => {
                const ownedCount = ownedSagaBoosters[item.id] ?? 0;
                const canAfford = coins >= item.price && ownedCount < 99;
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border-[2.5px] p-2.5 flex flex-col justify-between gap-2"
                    style={{
                      borderColor: item.accent,
                      background: `linear-gradient(160deg, ${item.badgeBg} 0%, #FFFDF8 100%)`,
                      boxShadow: `0 3px 0 ${item.accent}44`,
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <div className="relative w-11 h-11 flex items-center justify-center shrink-0">
                        <SagaBoosterIcon id={item.id} className="w-9 h-9" />
                        <span
                          className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full text-[9px] font-black text-white border-[1.5px] border-[#2B1B12] tabular-nums leading-none"
                          style={{ backgroundColor: ownedCount > 0 ? item.accent : '#6E513E' }}
                        >
                          ×{ownedCount}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-display text-xs sm:text-sm font-black text-[#2B1B12] leading-tight truncate">
                          {item.name}
                        </h4>
                        <span
                          className="text-[9.5px] font-black uppercase tracking-wider block leading-tight"
                          style={{ color: item.accent }}
                        >
                          {item.effectLabel}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford || buyLockKey !== null}
                      onClick={() => triggerGuardedBuy(`saga:${item.id}`, () => onBuySagaBooster?.(item))}
                      className={`w-full h-8 rounded-xl font-display text-xs font-bold border-2 inline-flex items-center justify-center gap-1.5 cursor-pointer ui-btn ${
                        buyLockKey === `saga:${item.id}`
                          ? 'bg-[#059669] text-white border-[#2B1B12] shadow-[0_2px_0_#2B1B12]'
                          : canAfford && buyLockKey === null
                            ? 'bg-[#D97706] hover:bg-[#B45309] text-white border-[#2B1B12] shadow-[0_2px_0_#2B1B12]'
                            : 'bg-[#EFE2C6] text-[#8A6D55] border-[#C9B38C] cursor-not-allowed'
                      }`}
                    >
                      <GameCoinIcon size="xs" />
                      <span className="tabular-nums">
                        {buyLockKey === `saga:${item.id}`
                          ? '+1 Added!'
                          : ownedCount >= 99
                            ? 'Max (99)'
                            : item.price.toLocaleString()}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* ROW 3: HOUSE ITEMS (Mop 4,000 · Shield 1,000 · Soda 3,000) */}
          <section className="space-y-2">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <h3 className="font-display text-base sm:text-lg font-bold text-[#2B1B12] inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#0284C7] shrink-0" aria-hidden="true" />
                <span>House Items</span>
              </h3>
              <span className="text-[10.5px] font-bold text-[#6E513E]">
                Equip in Bag or Game Setup
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {HOUSE_SHOP_ITEMS.map((item) => {
                const ownedCount = ownedBagItems[item.id] ?? 0;
                const canAfford = coins >= item.price && ownedCount < 99;
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      sound.playClick();
                      setPreviewPayload({
                        kind: 'bagItem',
                        itemId: item.id,
                        ownedCount,
                        price: item.price,
                        canAfford,
                        showBuy: true,
                      });
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        sound.playClick();
                        setPreviewPayload({
                          kind: 'bagItem',
                          itemId: item.id,
                          ownedCount,
                          price: item.price,
                          canAfford,
                          showBuy: true,
                        });
                      }
                    }}
                    className="rounded-2xl border-[2.5px] p-3 flex flex-col justify-between gap-2.5 cursor-pointer transition-transform hover:-translate-y-0.5"
                    style={{
                      borderColor: item.accent,
                      background: `linear-gradient(160deg, ${item.badgeBg} 0%, #FFFDF8 100%)`,
                      boxShadow: `0 4px 0 ${item.accent}55`,
                    }}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
                        <BagItemIcon id={item.id} className="w-10 h-10" />
                        <span
                          className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full text-[10px] font-black text-white border-2 border-[#2B1B12] tabular-nums leading-none"
                          style={{ backgroundColor: ownedCount > 0 ? item.accent : '#6E513E' }}
                        >
                          ×{ownedCount}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <h4 className="font-display text-sm font-black text-[#2B1B12] leading-tight truncate">
                          {item.name}
                        </h4>
                        <span
                          className="text-[9.5px] font-black uppercase tracking-wider block leading-tight mt-0.5"
                          style={{ color: item.accent }}
                        >
                          {item.effectLabel}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford || buyLockKey !== null}
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerGuardedBuy(`bag:${item.id}`, () => onBuyBagItem?.(item));
                      }}
                      style={
                        buyLockKey === `bag:${item.id}`
                          ? undefined
                          : canAfford && buyLockKey === null
                            ? { backgroundColor: item.accent }
                            : undefined
                      }
                      className={`w-full h-9 rounded-xl font-display text-xs sm:text-sm font-bold border-2 inline-flex items-center justify-center gap-1.5 cursor-pointer ui-btn ${
                        buyLockKey === `bag:${item.id}`
                          ? 'bg-[#059669] text-white border-[#2B1B12] shadow-[0_2px_0_#2B1B12]'
                          : canAfford && buyLockKey === null
                            ? 'text-white border-[#2B1B12]/20 shadow-[0_2.5px_0_rgba(0,0,0,0.28)] hover:brightness-105'
                            : 'bg-[#EFE2C6] text-[#8A6D55] border-[#C9B38C] cursor-not-allowed'
                      }`}
                    >
                      <GameCoinIcon size="xs" />
                      <span className="tabular-nums">
                        {buyLockKey === `bag:${item.id}`
                          ? '+1 Added!'
                          : ownedCount >= 99
                            ? 'Max (99)'
                            : item.price.toLocaleString()}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* ROW 4: ALL SKINS */}
          <section ref={skinsSectionRef} className="space-y-2.5 scroll-mt-2">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <h3 className="font-display text-base sm:text-lg font-bold text-[#2B1B12] inline-flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4 text-[#D92654] shrink-0" aria-hidden="true" />
                <span>Skins ({visibleShopSkins.length})</span>
              </h3>
              <span className="text-[10.5px] font-bold text-[#6E513E]">
                Tap any card to rotate POV
              </span>
            </div>

            {availableSkins.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 items-stretch">
                {availableSkins.map((skin) => renderSkinCard(skin, false))}
              </div>
            ) : (
              <div className="rounded-2xl bg-[#ECFDF5] border-2 border-dashed border-[#059669]/50 p-4 text-center">
                <p className="font-display text-base font-bold text-[#065F46]">
                  All skins collected!
                </p>
                <p className="mt-0.5 text-xs font-bold text-[#047857]">
                  Open Customize to equip any of your owned skins.
                </p>
              </div>
            )}

            {purchasedSkins.length > 0 && (
              <div className="space-y-2 pt-2 border-t-2 border-dashed border-[#DEC498]">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E513E]">
                    Owned ({purchasedSkins.length})
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onOpenCustomize?.();
                    }}
                    className="text-[10.5px] font-black text-[#B45309] hover:underline cursor-pointer"
                  >
                    Open Customize →
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 items-stretch">
                  {purchasedSkins.map((skin) => renderSkinCard(skin, true))}
                </div>
              </div>
            )}
          </section>

          {/* ROW 5: OTHER HOUSEMATES (below Skins shop, full-card color, NO inner box!) */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <h3 className="font-display text-base sm:text-lg font-bold text-[#2B1B12] inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#7C3AED] shrink-0" aria-hidden="true" />
                <span>Other Housemates ({ownedHousemateSet.size}/{SHOP_HOUSEMATES.length})</span>
              </h3>
              <span className="text-[10.5px] font-bold text-[#6E513E]">
                Tap card to rotate preview
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 items-stretch">
              {SHOP_HOUSEMATES.map((hm) => {
                const isOwned = ownedHousemateSet.has(hm.id);
                const canAfford = coins >= hm.price && !isOwned;
                const activeRoster = housemateRoster ?? emptyHousemateRoster();
                const isActive = Object.values(activeRoster.replacements).includes(hm.id);
                return (
                  <div
                    key={hm.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      sound.playClick();
                      setPreviewPayload({
                        kind: 'housemate',
                        housemate: hm,
                        owned: isOwned,
                        active: isActive,
                        canAfford: coins >= hm.price,
                      });
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        sound.playClick();
                        setPreviewPayload({
                          kind: 'housemate',
                          housemate: hm,
                          owned: isOwned,
                          active: isActive,
                          canAfford: coins >= hm.price,
                        });
                      }
                    }}
                    className="rounded-2xl border-[2.5px] p-2.5 flex flex-col items-center justify-between text-center cursor-pointer transition-transform hover:-translate-y-0.5"
                    style={{
                      borderColor: isOwned ? '#10B981' : hm.accent,
                      background: isOwned
                        ? 'linear-gradient(180deg, #D1FAE5 0%, #ECFDF5 65%, #FFFFFF 100%)'
                        : `linear-gradient(180deg, ${hm.badgeBg} 0%, ${hm.badgeBg}99 58%, #FFFFFF 100%)`,
                      boxShadow: isOwned ? '0 4px 0 #10B98155' : `0 4px 0 ${hm.accent}55`,
                    }}
                  >
                    <div className="w-full flex flex-col items-center">
                      <span
                        className="text-[9px] font-black uppercase tracking-[0.07em]"
                        style={{ color: isOwned ? '#047857' : hm.accent }}
                      >
                        {hm.gender === 'boy' ? 'BOY HMS' : 'GIRL HMS'}
                      </span>

                      <div className="mt-1 relative w-full h-24 sm:h-28 flex items-center justify-center">
                        <HousemateFigure
                          profile={hm.profile}
                          pose="walk"
                          className="w-16 h-20 sm:w-20 sm:h-24 relative z-10"
                        />
                      </div>

                      <h4 className="mt-1 font-display text-xs sm:text-sm font-bold text-[#2B1B12] leading-tight line-clamp-1">
                        {hm.name}
                      </h4>
                    </div>

                    {isOwned ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          sound.playClick();
                          onOpenCustomize?.();
                        }}
                        className="mt-2 w-full h-8 inline-flex items-center justify-center gap-1 rounded-xl text-[11px] font-black border-2 border-[#059669] bg-[#10B981] hover:bg-[#059669] text-white shadow-[0_2px_0_#047857] cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3] shrink-0" aria-hidden="true" />
                        <span>{isActive ? 'In House' : 'Equip'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford || buyLockKey !== null}
                        onClick={(e) => {
                          e.stopPropagation();
                          triggerGuardedBuy(`hm:${hm.id}`, () => onBuyHousemate?.(hm));
                        }}
                        className={`mt-2 w-full h-8 inline-flex items-center justify-center gap-1.5 rounded-xl text-[11px] font-black border-2 tabular-nums ${
                          buyLockKey === `hm:${hm.id}`
                            ? 'bg-[#059669] text-white border-[#047857]'
                            : canAfford && buyLockKey === null
                              ? 'text-white border-[#2B1B12]/15 cursor-pointer hover:brightness-105'
                              : 'bg-[#EDE1C8] text-[#8D6E53] border-[#D2BD96] cursor-not-allowed'
                        }`}
                        style={
                          buyLockKey !== `hm:${hm.id}` && canAfford && buyLockKey === null
                            ? { backgroundColor: hm.accent, boxShadow: '0 2.5px 0 rgba(0,0,0,0.28)' }
                            : undefined
                        }
                      >
                        <GameCoinIcon size="xs" />
                        <span>
                          {buyLockKey === `hm:${hm.id}` ? 'Unlocked!' : hm.price.toLocaleString()}
                        </span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Rarity-Colored Roleta Reward Modal (frameless integrated prize icons, NO nested inner box!) */}
        {crateReveals &&
          crateReveals.length > 0 &&
          (() => {
            const tierRank: Record<CrateRewardOutcome['tier'], number> = {
              jackpot: 4,
              epic: 3,
              rare: 2,
              common: 1,
            };
            const topTier = crateReveals.reduce<CrateRewardOutcome['tier']>(
              (best, r) => (tierRank[r.tier] > tierRank[best] ? r.tier : best),
              crateReveals[0].tier,
            );
            const modalStyle = ROLETA_OUTCOME_TIER_STYLE[topTier];
            const isSingle = crateReveals.length === 1;
            const singleReward = isSingle ? crateReveals[0] : null;

            return (
              <div
                className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 backdrop-blur-[3px] p-3 sm:p-4 animate-backdrop-in"
                onClick={() => setCrateReveals(null)}
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className={`relative w-full ${
                    isSingle ? 'max-w-[340px]' : 'max-w-lg'
                  } max-h-[90dvh] overflow-y-auto rounded-[28px] border-[3px] p-5 sm:p-6 text-center animate-pop-in`}
                  style={{
                    borderColor: modalStyle.border,
                    background: modalStyle.bg,
                    boxShadow: `0 10px 0 ${modalStyle.border}88, 0 24px 56px rgba(0,0,0,0.5)`,
                  }}
                >
                  {isSingle && singleReward ? (
                    <div className="flex flex-col items-center">
                      <p
                        className="text-[10.5px] font-black uppercase tracking-[0.14em] inline-flex items-center gap-1"
                        style={{ color: modalStyle.color }}
                      >
                        {singleReward.tier === 'jackpot' && (
                          <Crown className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>Roleta Reward · {modalStyle.label}</span>
                      </p>

                      {/* Frameless prize visual floating directly on rarity modal */}
                      <div className="relative my-5 w-full flex items-center justify-center">
                        <div
                          className="absolute w-36 h-36 rounded-full pointer-events-none"
                          style={{
                            background:
                              'radial-gradient(circle, rgba(255,255,255,0.82) 0%, rgba(255,255,255,0) 70%)',
                          }}
                        />
                        <div className="relative z-10 flex items-center justify-center">
                          {singleReward.skinUnlocked ? (
                            renderSkinPreview(
                              singleReward.skinUnlocked.housemateId,
                              singleReward.skinUnlocked.id,
                              'w-28 h-32',
                            )
                          ) : singleReward.bagItemWon ? (
                            <BagItemIcon id={singleReward.bagItemWon} className="w-24 h-24 drop-shadow-md" />
                          ) : singleReward.sagaBoosterWon ? (
                            <SagaBoosterIcon
                              id={singleReward.sagaBoosterWon}
                              className="w-24 h-24 drop-shadow-md"
                            />
                          ) : (
                            <GameCoinIcon size="xl" className="w-20 h-20 text-[38px] shadow-lg" />
                          )}
                        </div>
                      </div>

                      <h4 className="font-display text-2xl sm:text-[26px] font-black text-[#2B1B12] leading-tight">
                        {singleReward.label}
                      </h4>
                      {singleReward.coinsWon > 0 && singleReward.skinUnlocked && (
                        <p
                          className="text-xs font-black tabular-nums mt-1"
                          style={{ color: modalStyle.color }}
                        >
                          +{singleReward.coinsWon.toLocaleString()} Coins
                        </p>
                      )}
                      {singleReward.duplicateRefund && (
                        <p className="text-xs font-bold text-[#92400E] mt-1">
                          Already owned → 5,000 Coins!
                        </p>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="mb-4">
                        <p
                          className="text-[10.5px] font-black uppercase tracking-[0.14em]"
                          style={{ color: modalStyle.color }}
                        >
                          Roleta {crateReveals.length}× Results
                        </p>
                        <h4 className="font-display text-2xl font-black text-[#2B1B12]">
                          {crateReveals.some((r) => r.tier === 'jackpot')
                            ? 'GRAND PRIZE!'
                            : 'You Won!'}
                        </h4>
                        {lastSpinCost > 0 && (() => {
                          const totalWon = crateReveals.reduce((sum, r) => sum + Math.max(0, r.coinsWon), 0);
                          return (
                            <p className="mt-1 text-[11px] font-bold text-[#6E4F39] tabular-nums">
                              Spent {lastSpinCost.toLocaleString()}c
                              {totalWon > 0 ? ` · Won +${totalWon.toLocaleString()}c back` : ''}
                            </p>
                          );
                        })()}
                      </div>

                      {/* Frameless floating prize grid directly on rarity modal */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-2 gap-y-4">
                        {crateReveals.map((r, idx) => {
                          const st = ROLETA_OUTCOME_TIER_STYLE[r.tier];
                          return (
                            <div
                              key={`${r.label}-${idx}`}
                              className="flex flex-col items-center justify-between text-center px-1"
                            >
                              <span
                                className="text-[8.5px] font-black uppercase tracking-wider inline-flex items-center gap-0.5"
                                style={{ color: st.color }}
                              >
                                {r.tier === 'jackpot' && <Crown className="w-3 h-3 shrink-0" />}
                                {st.label}
                              </span>

                              <div className="relative my-2 h-20 w-20 flex items-center justify-center">
                                <div
                                  className="absolute inset-0 rounded-full pointer-events-none"
                                  style={{
                                    background:
                                      'radial-gradient(circle, rgba(255,255,255,0.78) 0%, rgba(255,255,255,0) 72%)',
                                  }}
                                />
                                <div className="relative z-10 flex items-center justify-center">
                                  {r.skinUnlocked ? (
                                    renderSkinPreview(
                                      r.skinUnlocked.housemateId,
                                      r.skinUnlocked.id,
                                      'w-16 h-20',
                                    )
                                  ) : r.bagItemWon ? (
                                    <BagItemIcon id={r.bagItemWon} className="w-14 h-14 drop-shadow-sm" />
                                  ) : r.sagaBoosterWon ? (
                                    <SagaBoosterIcon
                                      id={r.sagaBoosterWon}
                                      className="w-14 h-14 drop-shadow-sm"
                                    />
                                  ) : (
                                    <GameCoinIcon size="xl" />
                                  )}
                                </div>
                              </div>

                              <div className="w-full">
                                <p className="font-display text-sm font-black text-[#2B1B12] leading-tight">
                                  {r.label}
                                </p>
                                {r.coinsWon > 0 && r.skinUnlocked && (
                                  <p
                                    className="text-[10.5px] font-black tabular-nums mt-0.5"
                                    style={{ color: st.color }}
                                  >
                                    +{r.coinsWon.toLocaleString()} Coins
                                  </p>
                                )}
                                {r.duplicateRefund && (
                                  <p className="text-[10px] font-bold text-[#92400E] mt-0.5">
                                    Already owned → 5k Coins!
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}

                  <div className="mt-5 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setCrateReveals(null);
                      }}
                      className="ui-btn h-11 rounded-2xl bg-white/90 hover:bg-white text-[#2B1B12] font-display text-sm font-bold border-2 border-[#2B1B12]/25 shadow-[0_3px_0_rgba(43,27,18,0.2)] cursor-pointer"
                    >
                      Claim
                    </button>
                    <button
                      type="button"
                      disabled={coins < ROLETA_SPIN_COST * (crateReveals.length > 1 ? 5 : 1)}
                      onClick={() => {
                        const n = crateReveals.length > 1 ? 5 : 1;
                        setCrateReveals(null);
                        handleSpinRoleta(n);
                      }}
                      className="ui-btn h-11 rounded-2xl bg-gradient-to-r from-[#E83663] to-[#F59E0B] text-white font-display text-sm font-bold border-2 border-[#2B1B12]/30 shadow-[0_3px_0_rgba(43,27,18,0.28)] cursor-pointer disabled:opacity-50"
                    >
                      {crateReveals.length > 1 ? 'Spin 5× Again' : 'Spin Again'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

        {/* Unified Individual Preview Modal with integrated < > POV arrows */}
        <ItemPreviewModal
          payload={previewPayload}
          onClose={() => setPreviewPayload(null)}
          onBuySkin={(skin) => triggerGuardedBuy(`skin:${skin.id}`, () => onBuySkin(skin))}
          onGoToRoleta={scrollToRoleta}
          onOpenBadges={onOpenBadges}
          summonSheaCount={summonSheaCount}
          onBuyHousemate={(hm) => triggerGuardedBuy(`hm:${hm.id}`, () => onBuyHousemate?.(hm))}
          onBuyBagItem={(itemId) => {
            const def = HOUSE_SHOP_ITEMS.find((i) => i.id === itemId);
            if (def) triggerGuardedBuy(`bag:${def.id}`, () => onBuyBagItem?.(def));
          }}
        />
      </div>
    </div>
  );
}

interface HousemateHabitInfo {
  role: string;
  rewardTag: string;
  madalasGawin: string;
  favoriteSpots: string;
  quote: string;
}

const HOUSEMATE_HABITS: Record<string, HousemateHabitInfo> = {
  ronnie: {
    role: 'Main Player · Ang House Hugger',
    rewardTag: 'Playable Protagonist · Hug & Sprint',
    madalasGawin:
      'Sprints across the PBB House chugging iced coffee, sneaking up to hug every housemate goodnight, and dodging Jeo’s mop bonks!',
    favoriteSpots: 'Everywhere in the PBB House · Coffee Drops',
    quote: '"Goodnight kiss? Hug lang muna! 💙"',
  },
  gehlee: {
    role: 'Gold Special Housemate',
    rewardTag: '+20 Coins · Guarded by Jeo',
    madalasGawin:
      'Loves singing "Dito na nanaman ang araw na ayaw~", practicing choreo, and resting in her Girls\' Bedroom bed. Jeo follows and guards her closely!',
    favoriteSpots: "Girls' Bedroom · Living Area · Sauna",
    quote: '"Dito na nanaman ang araw na ayaw~ 🎶"',
  },
  mikee: {
    role: 'Huggable Housemate',
    rewardTag: '+5 Coins',
    madalasGawin:
      'Super energetic and quick to bolt! Often caught sunbathing in the External Den loungers, vibing in the Living Room, or grabbing kitchen snacks.',
    favoriteSpots: 'External Den · Living Area · Kitchen',
    quote: '"Takbooo! Too slow!"',
  },
  lorelaine: {
    role: 'Huggable Housemate',
    rewardTag: '+5 Coins',
    madalasGawin:
      'Loves taking power naps in her bed, inviting housemates to sing duets, and checking the washing machines in the Laundry Area.',
    favoriteSpots: "Girls' Bedroom · Laundry Area · Living TV",
    quote: '"Charge social battery~"',
  },
  daniela: {
    role: 'Huggable Housemate',
    rewardTag: '+5 Coins',
    madalasGawin:
      'Calm and easygoing—reminds everyone to stay hydrated while chilling on the Living Sofa, Dining Table, or External Den.',
    favoriteSpots: 'Living Sofa · Dining Area · Sauna',
    quote: '"Stay hydrated guys!"',
  },
  lexi: {
    role: 'Huggable Housemate',
    rewardTag: '+5 Coins',
    madalasGawin:
      'Fast and playful juker! Loves raiding snacks at the Kitchen Island, chatting at the Dining Table, and dodging Ronnie with sharp turns.',
    favoriteSpots: 'Kitchen Island · Dining Area · Hallway',
    quote: '"Asan snacks? Wait lang!"',
  },
  bela: {
    role: 'Huggable Housemate',
    rewardTag: '+5 Coins',
    madalasGawin:
      'Always in task mode! Frequently jogs on the Gym Treadmill, checks supplies in the Storage Room, and dashes down the Hallway.',
    favoriteSpots: 'Gym Area · Storage Room · Hallway',
    quote: '"Game on! Task time!"',
  },
  lans: {
    role: 'Huggable Housemate',
    rewardTag: '+5 Coins',
    madalasGawin:
      'Sweet and cheerful housemate who relaxes on the External Den wooden chairs, watches TV in the Living Area, and naps in Girls\' Bedroom.',
    favoriteSpots: 'External Den · Living TV · Girls\' Bedroom',
    quote: '"Smile lang lagi!"',
  },
  winwyn: {
    role: 'Huggable Housemate · Mama Wyn',
    rewardTag: '+5 Coins',
    madalasGawin:
      'The house mom! Regularly cooks at the Kitchen Stove, washes dishes at the Kitchen Sink, and checks if everyone has eaten.',
    favoriteSpots: 'Kitchen Stove · Kitchen Sink · Dining Area',
    quote: '"Luto muna si Mama Wyn! 🍳"',
  },
  victoria: {
    role: 'Huggable Housemate',
    rewardTag: '+5 Coins',
    madalasGawin:
      'Loves cozy sofa chika on the Living loveseat or Elevator blue couch, singing with housemates, and keeping good vibes.',
    favoriteSpots: 'Living Sofa · Elevator Couch · External Den',
    quote: '"Sing tayo mamaya~ 🎶"',
  },
  yza: {
    role: 'Huggable Housemate',
    rewardTag: '+5 Coins',
    madalasGawin:
      'Enjoys steam sessions in the Sauna, relaxing outdoors in the External Den, and taking cozy naps under her pink blanket.',
    favoriteSpots: "Sauna · External Den · Girls' Bedroom",
    quote: '"Chill lang~ So cozy!"',
  },
  jeo: {
    role: 'House Guardian & Cleaner',
    rewardTag: '-1 Coin per 3 Bonks',
    madalasGawin:
      'Constantly mops the house floor, sings duets with Gehlee, takes short sofa breaks, and chases Ronnie with his mop or punch if he gets near Gehlee!',
    favoriteSpots: 'Near Gehlee · Living Area · Hallways',
    quote: '"Hoy! Layo kay Gehlee!"',
  },
  nathan: {
    role: 'Boy Housemate (NPC)',
    rewardTag: 'House Regular',
    madalasGawin:
      'Greets everyone with "Eyyy geng geng!", playfully teases Allen ("Allen kalbo!"), hangs out in group chika, and naps in Boys\' Bedroom.',
    favoriteSpots: "Boys' Bedroom · Living Area · Dining",
    quote: '"Eyyy geng geng! 🤙"',
  },
  primo: {
    role: 'Boy Housemate (NPC)',
    rewardTag: 'House Regular',
    madalasGawin:
      'Checks house rules and content vibes, chats in group tambayan around the Living Sofa, and relaxes in Boys\' Bedroom.',
    favoriteSpots: "Living Sofa · Kitchen · Boys' Bedroom",
    quote: '"Kwela lang tayo bro!"',
  },
  race: {
    role: 'Boy Housemate (NPC)',
    rewardTag: 'House Regular',
    madalasGawin:
      'Famous for zoning out ("tulala mode") staring at the ceiling, wandering slowly through rooms, and resting in his Boys\' Bedroom bunk.',
    favoriteSpots: "Boys' Bedroom · Hallway · External Den",
    quote: '"Wait... what was I thinking?"',
  },
  eugene: {
    role: 'Boy Housemate (NPC)',
    rewardTag: 'House Regular',
    madalasGawin:
      'Chills outdoors for fresh air in the External Den, mingles during group conversations, and takes quick power naps.',
    favoriteSpots: "External Den · Living Area · Boys' Bedroom",
    quote: '"Need some fresh air outside."',
  },
  allen: {
    role: 'Boy Housemate (NPC)',
    rewardTag: 'House Regular',
    madalasGawin:
      'Drops corny pun jokes for the whole house ("Tsunano!", "De-kape-nated!") and playfully argues back whenever Nathan teases him.',
    favoriteSpots: 'Living Area · Dining Table · Kitchen',
    quote: '"Anong tawag sa puyat na kape? De-kape-nated! 🤣"',
  },
  anthony: {
    role: 'Boy Housemate (NPC)',
    rewardTag: 'House Regular',
    madalasGawin:
      'Lives in the Gym Area! Regularly lifts dumbbells at the weight rack, runs on the treadmill, and chats about fitness gains.',
    favoriteSpots: "Gym Area · Kitchen · Boys' Bedroom",
    quote: '"Time to hit the weights, bro! 💪"',
  },
  robbie: {
    role: 'Shop Boy Housemate · Ang Dedicated Son ng Pasig',
    rewardTag: 'Unlockable in Shop · 1,500 Coins',
    madalasGawin:
      'Brings positive Pasig energy to every weekly task, helps keep the Living Area lively, and swaps in for any Boy Housemate once unlocked.',
    favoriteSpots: "Living Area · Boys' Bedroom · Kitchen",
    quote: '"Dedicated sa task! Pasig represent!"',
  },
  ethan: {
    role: 'Shop Boy Housemate · Ang Sporty Palangga ng Bacolod',
    rewardTag: 'Unlockable in Shop · 1,500 Coins',
    madalasGawin:
      'Always warm-up ready in his #7 maroon jersey! Loves sprinting through the hallway, hitting the Gym treadmill, and sharing Bacolod charm.',
    favoriteSpots: 'Gym Area · Hallway · External Den',
    quote: '"Sporty palangga! Jersey #7 ready!"',
  },
  calix: {
    role: 'Shop Boy Housemate · Ang Rampanalong Apo ng Pampanga',
    rewardTag: 'Unlockable in Shop · 1,800 Coins',
    madalasGawin:
      'Walks the PBB hallways like a pageant runway in his tailored brown suit & sash, bringing polite gentleman energy to group tambayan.',
    favoriteSpots: 'Living Sofa · Hallway · Dining Area',
    quote: '"Rampa walk muna! Pampanga pride!"',
  },
  nicole: {
    role: 'Shop Girl Housemate · Ang Pretty Dependable Ate ng Bohol',
    rewardTag: 'Unlockable in Shop · 1,800 Coins · +5 Coins Hug',
    madalasGawin:
      'Looks after fellow housemates like a reliable big sister while rocking her bright pink tie-dye look and signature floral earrings.',
    favoriteSpots: "Girls' Bedroom · Kitchen · Dining Area",
    quote: '"Dependable Ate ng Bohol! Floral earrings check! 🌸"',
  },
  raheel: {
    role: 'Shop Boy Housemate · Ang Brusko Boksingero ng Las Piñas',
    rewardTag: 'Unlockable in Shop · 2,000 Coins',
    madalasGawin:
      'Never takes off his iconic red boxing gloves! Shadowboxes around the Gym and External Den, bobs and weaves fast, and pumps up everyone.',
    favoriteSpots: 'Gym Area · External Den · Living Area',
    quote: '"Shadowboxing muna! Gloves on, ready! 🥊"',
  },
  cianne: {
    role: 'Shop Girl Housemate · Ang Madlang Babe ng Antipolo',
    rewardTag: 'Unlockable in Shop · 2,000 Coins · +5 Coins Hug',
    madalasGawin:
      'Lights up the room in her bold red ruffled dress, hyping up the house with "What’s up madlang housemates!" energy and quick jukes.',
    favoriteSpots: 'Living TV · External Den · Kitchen Island',
    quote: '"What’s up madlang housemates! Red glam check! ❤️"',
  },
  shea: {
    role: 'Shop Girl Housemate · Ang Miss Ma-beauting Anak ng Rizal',
    rewardTag: 'Unlockable in Shop · 2,200 Coins · +5 Coins Hug',
    madalasGawin:
      'Glides gracefully around the PBB House in her sparkling silver corset gown, spreading sweet Rizal queen energy across every room.',
    favoriteSpots: "Living Sofa · Girls' Bedroom · Sauna",
    quote: '"Miss Ma-beauting Anak ng Rizal! Sparkle lang! ✨"',
  },
  ahtisa: {
    role: 'Shop Girl Housemate · Miss Universe Philippines Queen',
    rewardTag: 'Unlockable in Shop · 2,500 Coins · +5 Coins Hug',
    madalasGawin:
      'Brings signature pasarela poise in her sleek black dress, gold cuffs, and MUPH sash—turning even a midnight hug chase into a runway moment.',
    favoriteSpots: 'Living Area · External Den · Elevator Couch',
    quote: '"Pasarela dash! Confidence is key! 👑"',
  },
  andrei: {
    role: 'Shop Boy Housemate · Converge FiberXers #9 Baller',
    rewardTag: 'Unlockable in Shop · 2,200 Coins',
    madalasGawin:
      'Fastest crossover in the house wearing his purple-and-teal #9 Converge jersey! Loves shootaround drills in the External Den and Gym.',
    favoriteSpots: "Gym Area · External Den · Boys' Bedroom",
    quote: '"Fast break! Converge #9 ready! 🏀"',
  },
};

interface HousematesInfoModalProps {
  open: boolean;
  initialId?: string;
  equippedSkins?: Record<string, string>;
  onClose: () => void;
}

export function HousematesInfoModal({
  open,
  initialId = 'gehlee',
  equippedSkins,
  onClose,
}: HousematesInfoModalProps) {
  const [selectedId, setSelectedId] = useState<string>(initialId);

  useEffect(() => {
    if (open && initialId) {
      setSelectedId(initialId);
    }
  }, [open, initialId]);

  if (!open) return null;

  const huggableProfiles = HOUSEMATE_PROFILES.map((p) =>
    applyEquippedSkinToProfile(p, equippedSkins),
  );
  const npcProfiles = NPC_PROFILES.map((p) =>
    applyEquippedSkinToProfile(p, equippedSkins),
  );
  const shopProfiles = SHOP_HOUSEMATE_PROFILES.map((p) =>
    applyEquippedSkinToProfile(p, equippedSkins),
  );
  const allProfiles = [...huggableProfiles, ...npcProfiles, ...shopProfiles];
  const selectedProfile = allProfiles.find((p) => p.id === selectedId);
  const info = HOUSEMATE_HABITS[selectedId] ?? HOUSEMATE_HABITS.gehlee;
  const isRonnie = selectedId === 'ronnie';
  const isGehlee = selectedId === 'gehlee';
  const isJeo = selectedId === 'jeo';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center lg:p-5 bg-[#221710]/74 backdrop-blur-[2px] animate-backdrop-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="housemates-info-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full h-dvh lg:h-auto lg:max-w-4xl lg:max-h-[calc(100dvh-1.25rem)] rounded-none lg:rounded-3xl bg-[#FFF9EE] border-0 lg:border-[3px] border-[#2B1B12] lg:shadow-[0_10px_0_#2B1B12,0_24px_48px_rgba(0,0,0,0.48)] pl-[max(0.9rem,env(safe-area-inset-left))] pr-[max(0.9rem,env(safe-area-inset-right))] pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:p-6 flex flex-col justify-between overflow-hidden lg:overflow-y-auto animate-pop-in"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-1.5 lg:pb-2.5 border-b border-[#E2CDA7] shrink-0">
          <div>
            <p className="text-[10px] lg:text-[11px] font-extrabold uppercase tracking-wider text-[#9A4B16]">
              Housemate Roster &amp; Daily Habits
            </p>
            <h2
              id="housemates-info-title"
              className="font-display text-xl sm:text-2xl lg:text-3xl font-bold text-[#2B1B12]"
            >
              Housemates Info
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close housemates info"
            className="w-8 h-8 lg:w-10 lg:h-10 shrink-0 rounded-xl bg-[#F3E5CA] hover:bg-[#E7D0A5] border-2 border-[#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer ui-icon-btn"
          >
            <X className="w-4 h-4 lg:w-5 lg:h-5" />
          </button>
        </div>

        {/* Landscape 2-Column Layout: Chibi & Details Spotlight (LEFT) + Selectable Picker (RIGHT) */}
        <div className="my-auto py-1.5 lg:py-3 grid grid-cols-1 sm:grid-cols-[1.02fr_1fr] gap-2.5 lg:gap-4 items-stretch">
          {/* LEFT: Full-Body Chibi Showcase + Detailed Info (glides smoothly on switch) */}
          <div
            key={selectedId}
            className={`rounded-2xl border-2 px-3 py-2.5 lg:p-4 flex flex-col justify-between transition-colors duration-200 animate-tab-switch ${isRonnie
              ? 'bg-[#EFF6FF] border-[#244EC2]'
              : isGehlee
                ? 'bg-[#FFFBEB] border-[#D97706]'
                : isJeo
                  ? 'bg-[#FEF2F2] border-[#DC2626]'
                  : 'bg-[#F6E8CC] border-[#DEC498]'
              }`}
          >
            <div className="flex items-center gap-2.5 lg:gap-3.5">
              {/* Full-Body Chibi Pedestal */}
              <div className="relative shrink-0 w-18 h-22 sm:w-20 sm:h-24 lg:w-24 lg:h-28 rounded-2xl bg-[#FFFDF8] border-2 border-[#2B1B12] flex items-center justify-center overflow-hidden shadow-inner">
                <div
                  aria-hidden="true"
                  className="absolute bottom-1.5 lg:bottom-2 w-12 lg:w-14 h-3 lg:h-3.5 rounded-full bg-[#D6A66D]/70"
                />
                {isJeo ? (
                  <JeoFigure pose="mop" skinId={equippedSkins?.jeo} className="w-18 h-22 sm:w-20 sm:h-24 lg:w-24 lg:h-28 relative z-10" />
                ) : selectedProfile ? (
                  <HousemateFigure
                    profile={selectedProfile}
                    pose="walk"
                    className="w-18 h-22 sm:w-20 sm:h-24 lg:w-24 lg:h-28 relative z-10"
                  />
                ) : (
                  <RonnieFigure pose="wave" skinId={equippedSkins?.ronnie} className="w-18 h-22 sm:w-20 sm:h-24 lg:w-24 lg:h-28 relative z-10" />
                )}
              </div>

              <div className="min-w-0 flex-1 text-left">
                <p
                  className={`text-[10px] lg:text-[11px] font-extrabold uppercase tracking-wide truncate ${isRonnie
                    ? 'text-[#1D4ED8]'
                    : isGehlee
                      ? 'text-[#B45309]'
                      : isJeo
                        ? 'text-[#B91C1C]'
                        : 'text-[#9A4B16]'
                    }`}
                >
                  {info.role}
                </p>
                <h3 className="font-display text-xl sm:text-2xl lg:text-3xl font-bold text-[#2B1B12] leading-tight">
                  {isRonnie ? 'Ronnie' : isJeo ? 'Jeo' : selectedProfile?.name}
                </h3>
                <p className="mt-0.5 lg:mt-1 inline-block px-2 py-0.5 rounded-lg bg-[#FFFDF8] border border-[#2B1B12]/25 text-[10px] lg:text-[11px] font-extrabold text-[#2B1B12]">
                  {info.rewardTag}
                </p>
              </div>
            </div>

            <div className="mt-2 lg:mt-3 pt-2 lg:pt-3 border-t border-[#2B1B12]/12 space-y-1 lg:space-y-2 text-left">
              <div>
                <p className="text-[10px] lg:text-[11px] font-extrabold uppercase tracking-wide text-[#7A5B44]">
                  Madalas Gawin / Behavior
                </p>
                <p className="mt-0.5 text-[11px] lg:text-sm font-bold text-[#2B1B12] leading-snug">
                  {info.madalasGawin}
                </p>
              </div>

              <p className="text-[10.5px] lg:text-xs font-bold text-[#5A3F2D]">
                <strong className="text-[#2B1B12]">Spots:</strong> {info.favoriteSpots}
              </p>

              <p className="text-[11px] lg:text-xs italic font-extrabold text-[#9A4B16]">{info.quote}</p>
            </div>
          </div>

          {/* RIGHT: Selectable Chibi Picker */}
          <div className="flex flex-col justify-start space-y-2 lg:space-y-2.5 overflow-y-auto max-h-[48dvh] sm:max-h-[62dvh] pr-0.5">
            <div>
              <p className="text-[10px] lg:text-[11px] font-extrabold uppercase tracking-wide text-[#9A4B16] mb-1">
                Huggable Housemates (10)
              </p>
              <div className="grid grid-cols-5 gap-1 lg:gap-1.5">
                {huggableProfiles.map((hm) => {
                  const active = selectedId === hm.id;
                  const gold = hm.id === 'gehlee';
                  return (
                    <button
                      key={hm.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setSelectedId(hm.id);
                      }}
                      className={`flex flex-col items-center p-1 lg:p-1.5 rounded-xl border-2 cursor-pointer ui-btn ${active
                        ? gold
                          ? 'bg-[#FEF3C7] border-[#D97706] shadow-[0_2px_0_#D97706] lg:shadow-[0_3px_0_#D97706] scale-[1.04]'
                          : 'bg-[#FFE4EC] border-[#D92654] shadow-[0_2px_0_#D92654] lg:shadow-[0_3px_0_#D92654] scale-[1.04]'
                        : 'bg-[#FBF2E1] hover:bg-[#F3E5CA] border-[#DEC498]'
                        }`}
                    >
                      <HousematePortrait
                        profile={hm}
                        goldOutline={gold}
                        className="w-6 h-6 sm:w-7 sm:h-7 lg:w-9 lg:h-9"
                      />
                      <span
                        className={`mt-0.5 text-[9px] lg:text-[10px] font-extrabold truncate max-w-full ${gold ? 'text-[#B45309]' : 'text-[#2B1B12]'
                          }`}
                      >
                        {hm.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-[10px] lg:text-[11px] font-extrabold uppercase tracking-wide text-[#7A5B44] mb-1">
                Player, Guardian &amp; Boy Housemates (8)
              </p>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-1 lg:gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setSelectedId('ronnie');
                  }}
                  className={`flex flex-col items-center p-1 lg:p-1.5 rounded-xl border-2 cursor-pointer ui-btn ${selectedId === 'ronnie'
                    ? 'bg-[#DBEAFE] border-[#244EC2] shadow-[0_2px_0_#244EC2] lg:shadow-[0_3px_0_#244EC2] scale-[1.04]'
                    : 'bg-[#FBF2E1] hover:bg-[#F3E5CA] border-[#DEC498]'
                    }`}
                >
                  <RonniePortrait skinId={equippedSkins?.ronnie} className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8" />
                  <span className="mt-0.5 text-[9px] lg:text-[10px] font-extrabold text-[#1D4ED8] truncate max-w-full">
                    Ronnie
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setSelectedId('jeo');
                  }}
                  className={`flex flex-col items-center p-1 lg:p-1.5 rounded-xl border-2 cursor-pointer ui-btn ${selectedId === 'jeo'
                    ? 'bg-[#FEE2E2] border-[#DC2626] shadow-[0_2px_0_#DC2626] lg:shadow-[0_3px_0_#DC2626] scale-[1.04]'
                    : 'bg-[#FBF2E1] hover:bg-[#F3E5CA] border-[#DEC498]'
                    }`}
                >
                  <JeoPortrait alert skinId={equippedSkins?.jeo} className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8" />
                  <span className="mt-0.5 text-[9px] lg:text-[10px] font-extrabold text-[#7C2332]">Jeo</span>
                </button>

                {npcProfiles.map((npc) => {
                  const active = selectedId === npc.id;
                  return (
                    <button
                      key={npc.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setSelectedId(npc.id);
                      }}
                      className={`flex flex-col items-center p-1 lg:p-1.5 rounded-xl border-2 cursor-pointer ui-btn ${active
                        ? 'bg-[#DBEAFE] border-[#244EC2] shadow-[0_2px_0_#244EC2] lg:shadow-[0_3px_0_#244EC2] scale-[1.04]'
                        : 'bg-[#FBF2E1] hover:bg-[#F3E5CA] border-[#DEC498]'
                        }`}
                    >
                      <HousematePortrait profile={npc} className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8" />
                      <span className="mt-0.5 text-[9px] lg:text-[10px] font-extrabold text-[#2B1B12] truncate max-w-full">
                        {npc.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-[10px] lg:text-[11px] font-extrabold uppercase tracking-wide text-[#1D4ED8] mb-1">
                New Shop Housemates (9)
              </p>
              <div className="grid grid-cols-5 sm:grid-cols-9 gap-1 lg:gap-1.5">
                {shopProfiles.map((hm) => {
                  const active = selectedId === hm.id;
                  return (
                    <button
                      key={hm.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setSelectedId(hm.id);
                      }}
                      className={`flex flex-col items-center p-1 lg:p-1.5 rounded-xl border-2 cursor-pointer ui-btn ${active
                        ? 'bg-[#DBEAFE] border-[#2563EB] shadow-[0_2px_0_#2563EB] lg:shadow-[0_3px_0_#2563EB] scale-[1.04]'
                        : 'bg-[#FBF2E1] hover:bg-[#F3E5CA] border-[#DEC498]'
                        }`}
                    >
                      <HousematePortrait profile={hm} className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8" />
                      <span className="mt-0.5 text-[9px] lg:text-[10px] font-extrabold text-[#2B1B12] truncate max-w-full">
                        {hm.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

