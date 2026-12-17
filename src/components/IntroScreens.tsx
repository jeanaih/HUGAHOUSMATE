import { useEffect, useState } from 'react';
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
import {
  HousemateFigure,
  HousematePortrait,
  JeoFigure,
  JeoPortrait,
  RonnieFigure,
} from './CharacterAvatar';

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
      <div className="w-full max-w-md rounded-3xl bg-[#FFF9EE] text-[#2B1B12] border-[3px] border-[#2B1B12] shadow-[0_10px_0_#140C07,0_24px_48px_rgba(0,0,0,0.55)] p-6 sm:p-7 animate-pop-in">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#FDE68A] border-2 border-[#2B1B12] flex items-center justify-center text-[#9A4B16]">
          {isPortrait ? <RotateCw className="w-7 h-7" /> : <Maximize2 className="w-7 h-7" />}
        </div>

        <h1 className="mt-3 font-display text-3xl font-bold leading-tight">
          <span className="text-[#E83663]">Hug a</span>{' '}
          <span className="text-[#244EC2]">Housemate</span>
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

        <button
          type="button"
          onClick={handleEnter}
          disabled={trying}
          className="mt-5 w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-[#D92654] hover:bg-[#C41E49] text-white font-display text-xl font-bold border-[3px] border-[#2B1B12] shadow-[0_5px_0_#2B1B12] cursor-pointer whitespace-nowrap ui-btn"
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
  const baseGehlee =
    HOUSEMATE_PROFILES.find((p) => p.id === 'gehlee') ?? HOUSEMATE_PROFILES[0];
  const gehleeProfile = applyEquippedSkinToProfile(baseGehlee, equippedSkins);

  useEffect(() => {
    const start = performance.now();
    const durationMs = 2800;
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, (elapsed / durationMs) * 100);
      setProgress(pct);
      if (pct >= 100) {
        onComplete();
      } else {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#2B1F17] px-4 py-3 text-center select-none overflow-hidden">
      {/* Subtle warm radial glow behind stage */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-[520px] h-[520px] rounded-full bg-[#F59E0B]/12 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-xl flex flex-col items-center">
        <img
          src="/assets/aistudio/Gemini_Generated_Image_177ecb806b1c870b_22fab84b.png"
          alt="CappyDev Studio"
          className="-my-3 sm:-my-4 h-16 sm:h-20 w-auto object-contain [filter:drop-shadow(0_1px_0_#FFF9EE)_drop-shadow(0_-1px_0_#FFF9EE)_drop-shadow(1px_0_0_#FFF9EE)_drop-shadow(-1px_0_0_#FFF9EE)_drop-shadow(0_0_10px_rgba(255,249,238,0.6))]"
          draggable={false}
        />

        <h1 className="mt-1.5 font-display text-3xl sm:text-5xl lg:text-6xl font-bold leading-none tracking-tight">
          <span className="text-[#E83663] title-stroke">Hug a </span>
          <span className="text-[#244EC2] title-stroke">Housemate</span>
        </h1>

        {/* Animated Scenario: Full-body Gehlee walking, Ronnie chasing to hug, full-body Jeo mopping & bonking */}
        <div
          aria-label="Animated preview: Ronnie tries to hug walking Gehlee while mopping Jeo intercepts"
          className="relative mt-3 sm:mt-5 w-full max-w-md h-36 sm:h-44 lg:h-48 rounded-3xl bg-[#FFF9EE] border-[3px] border-[#2B1B12] shadow-[0_8px_0_#140C07] overflow-hidden flex items-end justify-center pb-2 sm:pb-3"
        >
          {/* Wooden floor strip */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-10 sm:h-12 bg-[#D6A66D] border-t-2 border-[#B38148]"
          />

          {/* Heart cue between Ronnie and Gehlee */}
          <div
            aria-hidden="true"
            className="absolute top-3 left-1/2 -translate-x-10 flex items-center gap-1 text-[#E83663] font-display text-xs font-bold"
          >
            <Heart className="w-4 h-4 fill-[#E83663] animate-pulse" />
            <span>Hug time?</span>
          </div>

          {/* Ronnie chasing towards Gehlee */}
          <div className="animate-loading-ronnie absolute bottom-1.5 sm:bottom-2 z-10 flex flex-col items-center">
            <RonnieFigure pose="hug" skinId={equippedSkins?.ronnie} className="w-20 h-24 sm:w-28 sm:h-32" />
          </div>

          {/* Full-body Jeo mopping the floor & bonking Ronnie */}
          <div className="animate-loading-jeo absolute bottom-1.5 sm:bottom-2 z-20 flex flex-col items-center">
            <JeoFigure pose="mop" skinId={equippedSkins?.jeo} flipX className="w-20 h-24 sm:w-28 sm:h-32" />
          </div>

          {/* BONK comic burst */}
          <div
            aria-hidden="true"
            className="animate-loading-bonk absolute z-30 top-5 left-1/2 -translate-x-12 px-2.5 py-1 rounded-xl bg-[#FEF08A] border-2 border-[#2B1B12] font-display text-sm font-bold text-[#DC2626] shadow-sm"
          >
            BONK!
          </div>

          {/* Full-body Gehlee walking with her signature gold aura */}
          <div className="animate-loading-gehlee absolute bottom-1.5 sm:bottom-2 z-10 flex flex-col items-center">
            <HousemateFigure
              profile={gehleeProfile}
              pose="walk"
              className="w-20 h-24 sm:w-28 sm:h-32 drop-shadow-[0_4px_10px_rgba(245,158,11,0.45)]"
            />
            <span className="-mt-1 px-1.5 py-0.5 rounded-md bg-[#FEF3C7] border border-[#D97706] text-[10px] font-extrabold text-[#92400E]">
              Gehlee
            </span>
          </div>
        </div>

        {/* Loading Progress Bar */}
        <div className="mt-3 sm:mt-5 w-full max-w-sm">
          <div className="flex items-center justify-between text-xs font-extrabold text-[#F3E5CA] mb-1 tabular-nums">
            <span>Opening the House...</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="h-3.5 w-full rounded-full bg-[#1C130E] border-2 border-[#5A402E] overflow-hidden p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#E83663] via-[#F59E0B] to-[#34D399] transition-[width] duration-75"
              style={{ width: `${progress}%` }}
            />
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

interface HowToPlayModalProps {
  open: boolean;
  jeoSkinId?: string;
  onClose: () => void;
}

export function HowToPlayModal({ open, jeoSkinId, onClose }: HowToPlayModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center lg:p-5 bg-[#221710]/72 backdrop-blur-[2px] animate-backdrop-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="howto-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full h-full lg:h-auto lg:max-w-4xl lg:max-h-[calc(100dvh-1.5rem)] rounded-none lg:rounded-3xl bg-[#FFF9EE] border-0 lg:border-[3px] border-[#2B1B12] lg:shadow-[0_10px_0_#2B1B12] px-3.5 py-2.5 sm:px-5 sm:py-3 lg:p-6 flex flex-col justify-between overflow-hidden lg:overflow-y-auto animate-pop-in"
      >
        <div className="flex items-center justify-between gap-2 pb-1.5 lg:pb-2.5 border-b border-[#E5CFA9] shrink-0">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 lg:w-6 lg:h-6 text-[#244EC2]" aria-hidden="true" />
            <h2 id="howto-title" className="font-display text-xl sm:text-2xl lg:text-3xl font-bold text-[#2B1B12]">
              About &amp; How to Play
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close about and how to play"
            className="w-8 h-8 lg:w-10 lg:h-10 rounded-xl bg-[#F3E5CA] hover:bg-[#E7D0A5] border-2 border-[#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer shrink-0 ui-icon-btn"
          >
            <X className="w-4 h-4 lg:w-5 lg:h-5" />
          </button>
        </div>

        <div className="my-auto py-1.5 lg:py-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 lg:gap-4 text-left overflow-y-auto">
          {/* Left Column: Studio Logo, Social Icons & Jeo Guardian Guide */}
          <div className="flex flex-col gap-2 lg:gap-3">
            <div className="rounded-2xl bg-[#F6E8CC] border-2 border-[#DEC498] px-3.5 py-2 lg:px-4 lg:py-3 flex items-center justify-between gap-3">
              <div className="min-w-0 overflow-hidden">
                <p className="text-[10px] lg:text-[11px] font-extrabold uppercase tracking-wider text-[#9A4B16]">
                  Studio &amp; Credits
                </p>
                <img
                  src="/assets/aistudio/Gemini_Generated_Image_177ecb806b1c870b_22fab84b.png"
                  alt="CappyDev Studio"
                  className="-my-2.5 -ml-2 h-14 lg:h-16 w-auto object-contain"
                  draggable={false}
                />
              </div>

              <div className="shrink-0 text-right">
                <p className="text-[10px] lg:text-[11px] font-extrabold uppercase tracking-wider text-[#7A5B44] mb-1">
                  Follow
                </p>
                <div className="flex items-center justify-end gap-2">
                  <a
                    href="https://www.tiktok.com/@urcreep"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Follow on TikTok (@urcreep)"
                    title="TikTok"
                    className="w-9 h-9 lg:w-10 lg:h-10 rounded-xl bg-[#2B1B12] hover:bg-[#3F2A1D] text-[#FFF9EE] border-2 border-[#2B1B12] flex items-center justify-center transition-colors"
                  >
                    <svg className="w-4 h-4 lg:w-5 lg:h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2 6.34 6.34 0 0 0 9.49 21.5a6.34 6.34 0 0 0 6.34-6.34V8.85a8.22 8.22 0 0 0 4.76 1.52V6.93a4.83 4.83 0 0 1-1-.24Z" />
                    </svg>
                  </a>

                  <a
                    href="https://www.instagram.com/naihsocute"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Follow on Instagram (@naihsocute)"
                    title="Instagram"
                    className="w-9 h-9 lg:w-10 lg:h-10 rounded-xl bg-[#FFE4EC] hover:bg-[#FECDD3] text-[#9D174D] border-2 border-[#D92654]/70 flex items-center justify-center transition-colors"
                  >
                    <svg className="w-4 h-4 lg:w-5 lg:h-5 stroke-current" fill="none" strokeWidth="2.2" viewBox="0 0 24 24" aria-hidden="true">
                      <rect width="18" height="18" x="3" y="3" rx="5" />
                      <circle cx="12" cy="12" r="4" />
                      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                    </svg>
                  </a>
                </div>
              </div>
            </div>

            {/* Watch Out for Jeo Guide + Mopping Jeo Chibi */}
            <div className="rounded-2xl bg-[#FEF2F2] border-2 border-[#DC2626]/55 px-3 py-2 lg:px-4 lg:py-3 flex items-center gap-2.5 lg:gap-3">
              <div className="relative shrink-0 w-16 h-20 lg:w-20 lg:h-24 rounded-2xl bg-[#FFFDF8] border-2 border-[#2B1B12] flex items-center justify-center overflow-hidden">
                <div
                  aria-hidden="true"
                  className="absolute bottom-1 w-11 lg:w-14 h-2.5 rounded-full bg-[#D6A66D]/70"
                />
                <JeoFigure pose="mop" skinId={jeoSkinId} className="w-16 h-20 lg:w-20 lg:h-24 relative z-10" />
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <h3 className="font-display text-sm lg:text-base font-bold text-[#991B1B] leading-tight">
                  Watch Out for Jeo!
                </h3>
                <ul className="text-[10.5px] lg:text-xs font-bold text-[#4A3222] space-y-0.5 leading-snug">
                  <li>• <strong className="text-[#2B1B12]">Gehlee&apos;s Guard:</strong> Mops around the house &amp; rushes in when you near Gold Gehlee.</li>
                  <li>• <strong className="text-[#2B1B12]">Mop &amp; Punch Bonk:</strong> Stuns Ronnie, costs -1 coin per {JEO_HITS_PER_COIN_PENALTY} hits, and breaks Dodger King.</li>
                  <li>• <strong className="text-[#2B1B12]">Outsmart Him:</strong> Hide behind walls/furniture or grab a 🍩 Donut!</li>
                </ul>
              </div>
            </div>

            <div className="rounded-2xl bg-[#FBF2E1] border-2 border-[#DEC498] px-3.5 py-2 lg:p-3">
              <h3 className="font-display text-sm lg:text-base font-bold text-[#9A4B16] flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                Coin Rewards
              </h3>
              <ul className="mt-1 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10.5px] lg:text-xs font-bold text-[#4A3222] tabular-nums">
                <li>• +{COIN_PER_HUG} per housemate</li>
                <li>• +{COIN_GEHLEE_HUG} Gold Gehlee</li>
                <li>• +Speed Bonus Coins</li>
                <li>• -1 per {JEO_HITS_PER_COIN_PENALTY} Jeo bonks</li>
              </ul>
            </div>
          </div>

          {/* Right Column: Controls & House Power-Ups */}
          <div className="rounded-2xl bg-[#FBF2E1] border-2 border-[#DEC498] px-3.5 py-2.5 lg:p-4 flex flex-col justify-between gap-2">
            <div>
              <h3 className="font-display text-sm lg:text-base font-bold text-[#2B1B12]">Goal &amp; Controls</h3>
              <p className="text-[11px] lg:text-xs font-bold text-[#4A3222] leading-snug">
                Hug all 10 housemates before time runs out! Duck behind walls or furniture to hide from Jeo.
              </p>
              <ul className="mt-1 text-[10.5px] lg:text-xs font-bold text-[#5A3F2D] space-y-0.5">
                <li>• <strong className="text-[#2B1B12]">PC:</strong> WASD/Arrows move · Shift Run · Space/E Hug</li>
                <li>• <strong className="text-[#2B1B12]">Mobile &amp; Tablet:</strong> Left Joystick · Run &amp; Hug on right</li>
              </ul>
            </div>

            <div className="pt-1.5 border-t border-[#E5CFA9]">
              <h4 className="font-display text-sm lg:text-base font-bold text-[#2B1B12] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                House Power-Ups
              </h4>
              <div className="mt-1.5 space-y-1 text-[10.5px] lg:text-xs font-bold text-[#4A3222]">
                <div className="flex items-start gap-2">
                  <Coffee className="w-3.5 h-3.5 text-[#9A4B16] shrink-0 mt-0.5" aria-hidden="true" />
                  <span><strong className="text-[#2B1B12]">Cappycinno:</strong> Unlimited stamina + speed + +5s.</span>
                </div>
                <div className="flex items-start gap-2">
                  <Pizza className="w-3.5 h-3.5 text-[#EA580C] shrink-0 mt-0.5" aria-hidden="true" />
                  <span><strong className="text-[#2B1B12]">Pizza:</strong> Housemates stay calm for 5s.</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-xs leading-none shrink-0 mt-0.5" aria-hidden="true">🍩</span>
                  <span><strong className="text-[#2B1B12]">Donut:</strong> Invisible to Jeo for 5s.</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-xs leading-none shrink-0 mt-0.5" aria-hidden="true">🧊</span>
                  <span><strong className="text-[#2B1B12]">Tumbler:</strong> Freezes timer for 3s.</span>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
                  <span><strong className="text-[#2B1B12]">Clock:</strong> Adds +10 seconds to timer!</span>
                </div>
              </div>
            </div>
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
        className="w-full max-w-md max-h-[calc(100dvh-1rem)] overflow-y-auto rounded-2xl lg:rounded-3xl bg-[#FFF9EE] border-[3px] border-[#2B1B12] shadow-[0_10px_0_#2B1B12] p-4 lg:p-6 animate-pop-in"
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
              className={`px-3.5 py-1 lg:px-4 lg:py-1.5 rounded-xl font-extrabold text-xs border-2 border-[#2B1B12] cursor-pointer ui-btn ${
                muted ? 'bg-[#EFE0C3] text-[#5A3F2D]' : 'bg-[#059669] text-white'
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
                    className={`px-2.5 py-1 rounded-lg text-[11px] lg:text-xs font-extrabold capitalize cursor-pointer transition-colors duration-200 ${
                      active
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

type ShopCharacterTab = 'all' | 'gehlee' | 'mikee' | 'ronnie' | 'allen' | 'primo' | 'nathan' | 'jeo';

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

const CLASSIC_SKIN_META: Record<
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
  onBuySkin: (skin: HousemateSkin) => void;
  onEquipSkin: (housemateId: string, skinId: string | null) => void;
  onClose: () => void;
}

export function ShopModal({
  open,
  coins,
  skinInventory,
  onBuySkin,
  onEquipSkin,
  onClose,
}: ShopModalProps) {
  const [activeTab, setActiveTab] = useState<ShopCharacterTab>('all');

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

  const classicMeta = activeTab === 'all' ? null : CLASSIC_SKIN_META[activeTab];
  const classicEquipped =
    activeTab !== 'all' && !(skinInventory.equippedByHousemate[activeTab] ?? null);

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
        className="w-full h-full lg:h-auto lg:max-w-4xl lg:max-h-[calc(100dvh-1.25rem)] rounded-none lg:rounded-3xl bg-[#FFF9EE] border-0 lg:border-[3px] border-[#2B1B12] lg:shadow-[0_10px_0_#2B1B12,0_24px_48px_rgba(0,0,0,0.45)] px-3.5 py-2 sm:px-5 sm:py-2.5 lg:p-6 flex flex-col overflow-hidden animate-pop-in"
      >
        <div className="flex items-center justify-between gap-2 pb-1.5 lg:pb-2.5 border-b border-[#E5CFA9] shrink-0">
          <div className="min-w-0">
            <p className="text-[10px] lg:text-xs font-extrabold uppercase tracking-wider text-[#9A4B16] truncate">
              Housemate Skins · Buy &amp; Equip to Spawn
            </p>
            <h2 id="shop-title" className="font-display text-xl sm:text-2xl lg:text-3xl font-bold text-[#2B1B12]">
              Housemate Shop
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1 px-2.5 py-1 lg:px-3 lg:py-1.5 rounded-xl bg-[#FEF3C7] border-2 border-[#D97706] text-xs lg:text-sm font-extrabold text-[#92400E] tabular-nums">
              <Coins className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-[#D97706]" aria-hidden="true" />
              <span>{coins.toLocaleString()}</span>
            </div>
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
                className={`px-2.5 py-1 lg:px-3 lg:py-1.5 rounded-xl text-[11px] lg:text-xs font-extrabold border-2 whitespace-nowrap cursor-pointer ui-btn ${
                  active
                    ? 'bg-[#2B1B12] text-[#FFF9EE] border-[#2B1B12] shadow-[0_2px_0_#D92654] scale-[1.03]'
                    : 'bg-[#F6E8CC] hover:bg-[#EFE0C3] text-[#5A3F2D] border-[#DEC498]'
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto py-1.5 lg:py-3 pr-0.5">
          <div
            key={activeTab}
            className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3 lg:gap-3.5 items-stretch animate-tab-switch"
          >
            {/* Classic Default Card when viewing a specific character tab */}
            {activeTab !== 'all' && classicMeta && (
              <div
                className={`rounded-2xl border-[2.5px] p-2 sm:p-2.5 lg:p-3 flex flex-col items-center justify-between text-center ui-card ${
                  classicEquipped
                    ? 'bg-[#ECFDF5] border-[#059669] shadow-[0_3px_0_#059669] lg:shadow-[0_4px_0_#059669]'
                    : 'bg-[#FBF2E1] border-[#DEC498]'
                }`}
              >
                <div className="w-full flex flex-col items-center">
                  <span className="text-[9px] lg:text-[10px] font-extrabold uppercase tracking-wider text-[#9A4B16]">
                    {classicMeta.subtitle}
                  </span>
                  <div className="mt-1 relative w-16 h-20 sm:w-20 sm:h-24 lg:w-24 lg:h-28 flex items-center justify-center">
                    <div
                      aria-hidden="true"
                      className="absolute bottom-1.5 w-11 lg:w-14 h-2.5 lg:h-3 rounded-full bg-[#D6A66D]/55"
                    />
                    {renderSkinPreview(activeTab, null)}
                  </div>
                  <h3 className="mt-1.5 font-display text-xs sm:text-sm lg:text-base font-bold text-[#2B1B12] leading-tight">
                    {classicMeta.name}
                  </h3>
                  <p className="hidden lg:block mt-0.5 text-[11px] font-bold text-[#6E513E] leading-snug">
                    {classicMeta.description}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={classicEquipped}
                  onClick={() => onEquipSkin(activeTab, null)}
                  className={`mt-1.5 lg:mt-2 w-full inline-flex items-center justify-center gap-1 px-2 py-1.5 lg:py-2 rounded-xl text-[11px] lg:text-xs font-extrabold border-2 border-[#2B1B12] ${
                    classicEquipped
                      ? 'bg-[#059669] text-white cursor-default'
                      : 'bg-[#F3E5CA] hover:bg-[#E7D0A5] text-[#2B1B12] shadow-[0_2px_0_#2B1B12] cursor-pointer ui-btn'
                  }`}
                >
                  {classicEquipped ? (
                    <>
                      <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
                      <span>Equipped</span>
                    </>
                  ) : (
                    <span>Equip Classic</span>
                  )}
                </button>
              </div>
            )}

            {/* Purchasable Housemate Skin Cards */}
            {visibleSkins.map((skin) => {
              const owned = ownedSet.has(skin.id);
              const isEquipped =
                (skinInventory.equippedByHousemate[skin.housemateId] ?? null) === skin.id;
              const canAfford = coins >= skin.price;

              return (
                <div
                  key={skin.id}
                  className={`rounded-2xl border-[2.5px] p-2 sm:p-2.5 lg:p-3 flex flex-col items-center justify-between text-center ui-card ${
                    isEquipped
                      ? 'bg-[#ECFDF5] border-[#059669] shadow-[0_3px_0_#059669] lg:shadow-[0_4px_0_#059669]'
                      : owned
                        ? 'bg-[#FFFBEB] border-[#D97706]'
                        : 'bg-[#FFFDF8] border-[#DEC498]'
                  }`}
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

                  {isEquipped ? (
                    <div className="mt-1.5 lg:mt-2 w-full flex items-center gap-1">
                      <div className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 lg:py-2 rounded-xl bg-[#059669] text-white text-[11px] lg:text-xs font-extrabold border-2 border-[#2B1B12]">
                        <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
                        <span>Equipped</span>
                      </div>
                      {activeTab === 'all' && (
                        <button
                          type="button"
                          onClick={() => onEquipSkin(skin.housemateId, null)}
                          title="Switch back to Classic"
                          className="px-2 py-1.5 lg:py-2 rounded-xl bg-[#F3E5CA] hover:bg-[#E7D0A5] text-[#2B1B12] text-[10px] lg:text-[11px] font-extrabold border-2 border-[#2B1B12] cursor-pointer ui-btn"
                        >
                          Classic
                        </button>
                      )}
                    </div>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => onEquipSkin(skin.housemateId, skin.id)}
                      className="mt-1.5 lg:mt-2 w-full inline-flex items-center justify-center gap-1 px-2 py-1.5 lg:py-2 rounded-xl bg-[#244EC2] hover:bg-[#1E40AF] text-white text-[11px] lg:text-xs font-extrabold border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] cursor-pointer ui-btn"
                    >
                      <span>Equip</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuySkin(skin)}
                      className={`mt-1.5 lg:mt-2 w-full inline-flex items-center justify-center gap-1 px-2 py-1.5 lg:py-2 rounded-xl text-[11px] lg:text-xs font-extrabold border-2 border-[#2B1B12] tabular-nums ${
                        canAfford
                          ? 'bg-[#F59E0B] hover:bg-[#D97706] text-[#2B1B12] shadow-[0_2px_0_#2B1B12] cursor-pointer ui-btn'
                          : 'bg-[#EDE1C8] text-[#8D6E53] border-[#C9AF82] cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{skin.price}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="pt-1.5 border-t border-[#E5CFA9] flex items-center justify-between gap-2 text-[10.5px] lg:text-xs font-bold text-[#7A5B44] shrink-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <Sparkles className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-[#D97706] shrink-0" aria-hidden="true" />
            <span className="truncate">
              Bought skins auto-equip right away across gameplay, menus &amp; portraits!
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
        className="w-full h-full lg:h-auto lg:max-w-4xl lg:max-h-[calc(100dvh-1.25rem)] rounded-none lg:rounded-3xl bg-[#FFF9EE] border-0 lg:border-[3px] border-[#2B1B12] lg:shadow-[0_10px_0_#2B1B12,0_24px_48px_rgba(0,0,0,0.48)] px-3.5 py-2 sm:px-5 sm:py-2.5 lg:p-6 flex flex-col justify-between overflow-hidden lg:overflow-y-auto animate-pop-in"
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
            className={`rounded-2xl border-2 px-3 py-2.5 lg:p-4 flex flex-col justify-between transition-colors duration-200 animate-tab-switch ${
              isGehlee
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
                  className={`text-[10px] lg:text-[11px] font-extrabold uppercase tracking-wide truncate ${
                    isGehlee ? 'text-[#B45309]' : isJeo ? 'text-[#B91C1C]' : 'text-[#9A4B16]'
                  }`}
                >
                  {info.role}
                </p>
                <h3 className="font-display text-xl sm:text-2xl lg:text-3xl font-bold text-[#2B1B12] leading-tight">
                  {isJeo ? 'Jeo' : selectedProfile?.name}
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
                      className={`flex flex-col items-center p-1 lg:p-1.5 rounded-xl border-2 cursor-pointer ui-btn ${
                        active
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
                        className={`mt-0.5 text-[9px] lg:text-[10px] font-extrabold truncate max-w-full ${
                          gold ? 'text-[#B45309]' : 'text-[#2B1B12]'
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
                Guardian &amp; Boy Housemates
              </p>
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-1 lg:gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setSelectedId('jeo');
                  }}
                  className={`flex flex-col items-center p-1 lg:p-1.5 rounded-xl border-2 cursor-pointer ui-btn ${
                    selectedId === 'jeo'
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
                      className={`flex flex-col items-center p-1 lg:p-1.5 rounded-xl border-2 cursor-pointer ui-btn ${
                        active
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

