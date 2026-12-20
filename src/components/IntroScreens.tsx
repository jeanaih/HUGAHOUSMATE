import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Coffee,
  Coins,
  Gamepad2,
  HelpCircle,
  Heart,
  Maximize2,
  Pizza,
  RotateCw,
  Settings,
  ShieldAlert,
  Sparkles,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  applyEquippedSkinToProfile,
  COIN_GEHLEE_HUG,
  COIN_PER_HUG,
  HOUSEMATE_PROFILES,
  JEO_HITS_PER_COIN_PENALTY,
  NPC_PROFILES,
  SHOP_SKINS,
} from '../game/config';
import { sound } from '../game/sound';
import type { HousemateSkin, SkinInventory } from '../game/types';
import { CoinBadge } from './CoinBadge';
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
          <span className="text-[#244EC2]">HOUSEMATE</span>
        </h1>

        <p className="mt-2 text-sm font-bold text-[#5A3F2D] leading-snug">
          {ios
            ? isPortrait
              ? standalone
                ? 'Rotate your iPhone/iPad to Landscape, then tap below to start audio & play.'
                : 'Rotate to Landscape for the best view. For true fullscreen on iOS, use Share → Add to Home Screen.'
              : 'Tap below to enable game audio and enter the PBB House!'
            : isPortrait
              ? 'Rotate your phone to Landscape and tap below to play in fullscreen.'
              : 'Tap below to enter Fullscreen Landscape mode for the best controls.'}
        </p>

        <p className="mt-2 text-[10px] sm:text-xs font-bold text-[#6E513E] px-2">
          💡 Open in Chrome browser for better experience (not third-party browser)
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
}

export function NamePromptModal({ onSubmitName }: NamePromptModalProps) {
  const [nameInput, setNameInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim() || 'Ronnie';
    onSubmitName(cleaned.slice(0, 18));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#221710]/80 backdrop-blur-[3px] animate-backdrop-in">
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="name-prompt-title"
        className="w-full max-w-md rounded-3xl bg-[#FFF9EE] border-[3px] border-[#2B1B12] shadow-[0_10px_0_#2B1B12,0_24px_48px_rgba(0,0,0,0.48)] p-6 sm:p-7 text-center animate-pop-in"
      >
        <div className="mx-auto w-12 h-12 rounded-2xl bg-[#FFE4EC] border-2 border-[#2B1B12] flex items-center justify-center text-[#D92654]">
          <User className="w-6 h-6" aria-hidden="true" />
        </div>

        <h2 id="name-prompt-title" className="mt-3 font-display text-3xl font-bold text-[#2B1B12]">
          Welcome Housemate!
        </h2>
        <p className="mt-1 text-sm font-bold text-[#5A3F2D]">
          Enter your player name before stepping inside.
        </p>

        <input
          type="text"
          value={nameInput}
          onChange={(e) => setNameInput(e.target.value)}
          placeholder="Your name (e.g. Ronnie)"
          maxLength={18}
          autoFocus
          className="mt-4 w-full px-4 py-3 rounded-2xl bg-white border-[2.5px] border-[#2B1B12] text-center font-display text-xl font-bold text-[#2B1B12] placeholder:text-[#A68B70] focus:outline-none focus:ring-2 focus:ring-[#244EC2] transition-shadow"
        />

        <button
          type="submit"
          className="mt-4 w-full px-6 py-3 rounded-2xl bg-[#D92654] hover:bg-[#C41E49] text-white font-display text-xl font-bold border-[3px] border-[#2B1B12] shadow-[0_5px_0_#2B1B12] cursor-pointer whitespace-nowrap ui-btn"
        >
          Enter House
        </button>
      </form>
    </div>
  );
}

export type InfoModalSection = 'hug' | 'tag' | 'pizza' | 'donut' | 'ranks' | 'cast';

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
  const allCastProfiles = [...huggableProfiles, ...npcProfiles];
  const selectedProfile = allCastProfiles.find((p) => p.id === selectedCastId);
  const castInfo = HOUSEMATE_HABITS[selectedCastId] ?? HOUSEMATE_HABITS.gehlee;
  const isRonnie = selectedCastId === 'ronnie';
  const isJeo = selectedCastId === 'jeo';

  const navItems: Array<{
    id: InfoModalSection;
    label: string;
    sub: string;
    accent: string;
    icon: typeof Heart;
  }> = [
      { id: 'hug', label: 'Hug Game', sub: 'Ronnie vs Housemates', accent: '#D92654', icon: Heart },
      { id: 'tag', label: 'Tag / Habulan', sub: 'Taya vs Runners', accent: '#2563EB', icon: ShieldAlert },
      { id: 'pizza', label: 'Pasa-Picha', sub: '2×3 Pizza Patintero', accent: '#EA580C', icon: Pizza },
      { id: 'donut', label: 'Dowee Donut', sub: '8×8 Choco Dama', accent: '#DB2777', icon: Gamepad2 },
      { id: 'cast', label: 'Cast Info', sub: 'All 18 Housemates', accent: '#059669', icon: Users },
      { id: 'ranks', label: 'Ranks & Info', sub: 'Badges & Studio', accent: '#D97706', icon: Sparkles },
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
                      Play as Ronnie and hug all 10 housemates before time expires! Duck behind furniture to dodge Jeo guarding Gold Gehlee.
                    </p>
                    <p className="text-[10.5px] font-extrabold text-[#991B1B]">
                      • -1 coin per {JEO_HITS_PER_COIN_PENALTY} Jeo bonks · +{COIN_PER_HUG}c per hug · +{COIN_GEHLEE_HUG}c Gold Gehlee
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#FBF2E1] border-2 border-[#DEC498] p-3 space-y-2">
                  <h4 className="font-display text-sm font-bold text-[#2B1B12]">Controls</h4>
                  <ul className="text-[11px] sm:text-xs font-bold text-[#4A3222] space-y-0.5">
                    <li>• <strong>PC:</strong> WASD / Arrows move · Shift Run · Space / E Hug</li>
                    <li>• <strong>Mobile &amp; Tablet:</strong> Touch left side for dynamic joystick · Run &amp; Hug buttons right</li>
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
                  Classic Filipino habulan inside the PBB House! Customize the total cast size (up to all <strong>18 housemates</strong>) and number of <strong>Taya Chasers</strong>. Empty multiplayer slots are automatically filled by smart AI housemates!
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-bold text-[#2B1B12]">
                  <div className="rounded-xl bg-white border border-[#BFDBFE] p-2.5">
                    <div className="font-display text-sm text-[#DC2626] mb-1">As Taya (Chaser)</div>
                    <p>Tag all Runners before time ends! Slightly faster base speed. Press <strong>Space</strong> (PC) or the <strong>Tag</strong> button when close.</p>
                  </div>
                  <div className="rounded-xl bg-white border border-[#BFDBFE] p-2.5">
                    <div className="font-display text-sm text-[#2563EB] mb-1">As Runner (Takbo)</div>
                    <p>Use rooms, sofas, and doors to juke the Taya! Conserve stamina and survive until the timer hits zero to win.</p>
                  </div>
                </div>
                <p className="text-[11px] font-extrabold text-[#1E3A8A]">
                  • Controls: WASD / Arrows or Dynamic Joystick · Shift / Run button to sprint!
                </p>
              </div>
            )}

            {section === 'pizza' && (
              <div className="rounded-2xl bg-[#FFF7ED] border-2 border-[#EA580C] p-3.5 space-y-2.5">
                <h3 className="font-display text-lg font-bold text-[#9A3412]">
                  Domino&apos;s Pasa-Picha (2×3 Patintero)
                </h3>
                <p className="text-xs font-bold text-[#7C2D12] leading-relaxed">
                  A PBB-style indoor Patintero pizza delivery challenge! Play solo vs AI or up to 3v3 online.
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
                  Dowee Donut Dama (8×8 Board Game)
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

                <div className="rounded-2xl bg-[#F6E8CC] border-2 border-[#DEC498] p-2.5 space-y-1.5">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#9A4B16]">
                    Tap Any Housemate (18 Total)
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
                    {allCastProfiles.map((hm) => (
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
                    Earn stars by winning across <strong>all 4 game modes</strong> in both Single Player and Multiplayer! One shared Rank keeps progression fast and lightweight.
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
                      href="https://www.tiktok.com/@urcreep"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Follow on TikTok (@urcreep)"
                      className="w-9 h-9 rounded-xl bg-[#2B1B12] text-[#FFF9EE] border-2 border-[#2B1B12] flex items-center justify-center"
                    >
                      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2 6.34 6.34 0 0 0 9.49 21.5a6.34 6.34 0 0 0 6.34-6.34V8.85a8.22 8.22 0 0 0 4.76 1.52V6.93a4.83 4.83 0 0 1-1-.24Z" />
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

export type ShopCharacterTab = 'all' | 'gehlee' | 'mikee' | 'ronnie' | 'allen' | 'primo' | 'nathan' | 'jeo';

const SHOP_TABS: Array<{ id: ShopCharacterTab; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'gehlee', label: 'Gehlee' },
  { id: 'mikee', label: 'Mikee' },
  { id: 'ronnie', label: 'Ronnie' },
  { id: 'allen', label: 'Allen' },
  { id: 'primo', label: 'Primo' },
  { id: 'nathan', label: 'Nathan' },
  { id: 'jeo', label: 'Jeo' },
];

export const CLASSIC_SKIN_META: Record<
  Exclude<ShopCharacterTab, 'all'>,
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
};

interface ShopModalProps {
  open: boolean;
  coins: number;
  skinInventory: SkinInventory;
  initialTab?: ShopCharacterTab;
  onBuySkin: (skin: HousemateSkin) => void;
  onClose: () => void;
}

export function ShopModal({
  open,
  coins,
  skinInventory,
  initialTab = 'all',
  onBuySkin,
  onClose,
}: ShopModalProps) {
  const [activeTab, setActiveTab] = useState<ShopCharacterTab>(initialTab);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  if (!open) return null;

  const ownedSet = new Set(skinInventory.ownedSkinIds);
  const allBaseProfiles = [...HOUSEMATE_PROFILES, ...NPC_PROFILES];

  const renderSkinPreview = (housemateId: string, skinId: string | null) => {
    const figureClass = 'w-16 h-20 sm:w-20 sm:h-24 lg:w-24 lg:h-28 relative z-10';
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

  const visibleSkins =
    activeTab === 'all'
      ? SHOP_SKINS
      : SHOP_SKINS.filter((skin) => skin.housemateId === activeTab);

  const availableSkins = visibleSkins.filter((skin) => !ownedSet.has(skin.id));
  const purchasedSkins = visibleSkins.filter((skin) => ownedSet.has(skin.id));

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
        <div className="flex items-center justify-between gap-2 pb-1.5 lg:pb-2.5 border-b border-[#E5CFA9] shrink-0">
          <div className="min-w-0">
            <p className="text-[10px] lg:text-xs font-extrabold uppercase tracking-wider text-[#9A4B16] truncate">
              Skin Store · Equip Owned Skins in Customize
            </p>
            <h2 id="shop-title" className="font-display text-xl sm:text-2xl lg:text-3xl font-bold text-[#2B1B12]">
              Housemate Shop
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <CoinBadge coins={coins} />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close shop"
              className="w-8 h-8 lg:w-10 lg:h-10 rounded-xl bg-[#F3E5CA] hover:bg-[#E7D0A5] border-2 border-[#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer ui-icon-btn"
            >
              <X className="w-4 h-4 lg:w-5 lg:h-5" />
            </button>
          </div>
        </div>

        {/* Character Filter Bar */}
        <div
          role="tablist"
          aria-label="Filter shop skins by character"
          className="flex items-center gap-1.5 py-1.5 lg:py-2 border-b border-[#E5CFA9]/70 overflow-x-auto shrink-0"
        >
          {SHOP_TABS.map((tab) => {
            const active = activeTab === tab.id;
            const count =
              tab.id === 'all'
                ? SHOP_SKINS.length
                : SHOP_SKINS.filter((s) => s.housemateId === tab.id).length;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  sound.playClick();
                  setActiveTab(tab.id);
                }}
                className={`px-2.5 py-1 lg:px-3 lg:py-1.5 rounded-xl text-[11px] lg:text-xs font-extrabold border-2 whitespace-nowrap cursor-pointer ui-btn ${active
                  ? 'bg-[#2B1B12] text-[#FFF9EE] border-[#2B1B12] shadow-[0_2px_0_#D92654] scale-[1.03]'
                  : 'bg-[#F6E8CC] hover:bg-[#EFE0C3] text-[#5A3F2D] border-[#DEC498]'
                  }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto py-2 lg:py-3 pr-0.5 space-y-4">
          {/* Available to Buy (Always on top) */}
          {availableSkins.length > 0 && (
            <div
              key={`avail-${activeTab}`}
              className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3 lg:gap-3.5 items-stretch animate-tab-switch"
            >
              {availableSkins.map((skin) => {
                const canAfford = coins >= skin.price;
                return (
                  <div
                    key={skin.id}
                    className="rounded-2xl border-[2.5px] p-2 sm:p-2.5 lg:p-3 flex flex-col items-center justify-between text-center bg-[#FFFDF8] border-[#DEC498] ui-card"
                  >
                    <div className="w-full flex flex-col items-center">
                      <span
                        className="text-[9px] lg:text-[10px] font-extrabold uppercase tracking-wider truncate max-w-full"
                        style={{ color: skin.accent }}
                      >
                        {skin.subtitle}
                      </span>
                      <div className="mt-1 relative w-16 h-20 sm:w-20 sm:h-24 lg:w-24 lg:h-28 flex items-center justify-center">
                        <div
                          aria-hidden="true"
                          className="absolute bottom-1.5 w-11 lg:w-14 h-2.5 lg:h-3 rounded-full bg-[#D6A66D]/55"
                        />
                        {renderSkinPreview(skin.housemateId, skin.id)}
                      </div>
                      <h3 className="mt-1.5 font-display text-xs sm:text-sm lg:text-base font-bold text-[#2B1B12] leading-tight">
                        {skin.name}
                      </h3>
                      <p className="hidden lg:block mt-0.5 text-[11px] font-bold text-[#6E513E] leading-snug">
                        {skin.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuySkin(skin)}
                      className={`mt-1.5 lg:mt-2 w-full inline-flex items-center justify-center gap-1 px-2 py-1.5 lg:py-2 rounded-xl text-[11px] lg:text-xs font-extrabold border-2 border-[#2B1B12] tabular-nums ${canAfford
                        ? 'bg-[#F59E0B] hover:bg-[#D97706] text-[#2B1B12] shadow-[0_2px_0_#2B1B12] cursor-pointer ui-btn'
                        : 'bg-[#EDE1C8] text-[#8D6E53] border-[#C9AF82] cursor-not-allowed'
                        }`}
                    >
                      <Coins className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{skin.price.toLocaleString()}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {availableSkins.length === 0 && (
            <div className="rounded-2xl bg-[#ECFDF5] border-2 border-dashed border-[#059669]/50 p-5 text-center">
              <p className="font-display text-base sm:text-lg font-bold text-[#065F46]">
                All skins purchased here!
              </p>
              <p className="mt-0.5 text-xs font-bold text-[#047857]">
                Open Customize to equip any of your owned skins.
              </p>
            </div>
          )}

          {/* Purchased Skins (Always sink to the bottom, marked Purchased — NO Equip button) */}
          {purchasedSkins.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t-2 border-dashed border-[#DEC498]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E513E]">
                  Purchased ({purchasedSkins.length})
                </p>
                <span className="text-[10.5px] font-bold text-[#8A6D55]">
                  Equip inside Customize
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3 lg:gap-3.5 items-stretch">
                {purchasedSkins.map((skin) => (
                  <div
                    key={skin.id}
                    className="rounded-2xl border-2 p-2 sm:p-2.5 lg:p-3 flex flex-col items-center justify-between text-center bg-[#F6EBD4]/75 border-[#C7B089] opacity-85"
                  >
                    <div className="w-full flex flex-col items-center">
                      <span
                        className="text-[9px] lg:text-[10px] font-extrabold uppercase tracking-wider truncate max-w-full"
                        style={{ color: skin.accent }}
                      >
                        {skin.subtitle}
                      </span>
                      <div className="mt-1 relative w-16 h-20 sm:w-20 sm:h-24 lg:w-24 lg:h-28 flex items-center justify-center">
                        <div
                          aria-hidden="true"
                          className="absolute bottom-1.5 w-11 lg:w-14 h-2.5 lg:h-3 rounded-full bg-[#D6A66D]/45"
                        />
                        {renderSkinPreview(skin.housemateId, skin.id)}
                      </div>
                      <h3 className="mt-1.5 font-display text-xs sm:text-sm lg:text-base font-bold text-[#4A3222] leading-tight">
                        {skin.name}
                      </h3>
                      <p className="hidden lg:block mt-0.5 text-[11px] font-bold text-[#7A5B44] leading-snug">
                        {skin.description}
                      </p>
                    </div>

                    <div className="mt-1.5 lg:mt-2 w-full inline-flex items-center justify-center gap-1 px-2 py-1.5 lg:py-2 rounded-xl bg-[#E7D8B9] text-[#5A3F2D] text-[11px] lg:text-xs font-extrabold border-2 border-[#BFA477]">
                      <Check className="w-3.5 h-3.5 stroke-[3] text-[#059669]" aria-hidden="true" />
                      <span>Purchased</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="pt-1.5 border-t border-[#E5CFA9] flex items-center justify-between gap-2 text-[10.5px] lg:text-xs font-bold text-[#7A5B44] shrink-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <Sparkles className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-[#D97706] shrink-0" aria-hidden="true" />
            <span className="truncate">
              Buy skins here, then head to Customize to equip them on your housemates!
            </span>
          </div>
        </div>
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
  const allProfiles = [...huggableProfiles, ...npcProfiles];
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
          <div className="flex flex-col justify-center space-y-2 lg:space-y-3">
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
                Player, Guardian &amp; Boy Housemates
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
          </div>
        </div>
      </div>
    </div>
  );
}

