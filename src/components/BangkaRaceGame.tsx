import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Anchor,
  Compass,
  Flag,
  Heart,
  Infinity as InfinityIcon,
  LogOut,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  activateBangkaBoost,
  applyBangkaOarStroke,
  BANGKA_COURSE_LENGTH,
  BANGKA_MAX_LIVES,
  BangkaWorldCache,
  courseCenterX,
  courseHalfWidth,
  createInitialBoatState,
  stepBangkaPhysics,
  type BangkaBoatPhysicsState,
  type BangkaCollectible,
  type BangkaMountain,
  type BangkaObstacle,
  type BangkaSimEvent,
  type BangkaSubMode,
} from '../game/bangkaCourse';
import { getOptimalCanvasDpr } from '../game/config';
import type { CustomCharacterConfig } from '../game/customCharacter';
import type { BangkaRaceOnlineState } from '../game/multiplayerTypes';
import { findShopHousemateProfile } from '../game/newHousemates';
import { HouseRenderer } from '../game/renderer';
import { ALL_PLAYABLE_CAST, CastAvatar } from './CastAvatar';
import { GameCoinIcon } from './CoinBadge';

export interface BangkaOnlineSession {
  state: BangkaRaceOnlineState;
  myUid: string;
  isHost: boolean;
  roomCode: string;
  onRow: () => void;
  onBoost: () => void;
  onReturnToLobby: () => void;
  onStartRematch: () => void;
}

export interface BangkaCompleteMeta {
  subMode: BangkaSubMode;
  score: number;
  distanceMeters: number;
  elapsedTime: number;
  syncCount: number;
  livesRemaining: number;
  partnerId: string;
}

interface BangkaRaceGameProps {
  subMode?: BangkaSubMode;
  partnerId?: string;
  equippedSkins?: Record<string, string>;
  customCharacters?: CustomCharacterConfig[];
  onlineSession?: BangkaOnlineSession;
  onCompleteMatch: (won: boolean, coinsEarned: number, meta?: BangkaCompleteMeta) => void;
  onClose: () => void;
}

interface WaterParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

interface WaveStreak {
  xOffset: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

interface HudSnapshot {
  score: number;
  coins: number;
  elapsedTime: number;
  distanceMeters: number;
  progressPct: number;
  stamina: number;
  boostTimer: number;
  lives: number;
  maxLives: number;
  syncCount: number;
  hitPulse: number;
}

const BEST_TIME_KEY = 'housemates_bangka_best_time_v1';
const BEST_DIST_KEY = 'housemates_bangka_best_dist_v1';

const CAM_FOV = 540;
const CAM_DIST_BACK = 265;
const CAM_HEIGHT = 258;

function formatRaceTime(t: number): string {
  const safe = Math.max(0, t);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const cs = Math.floor((safe % 1) * 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function resolveCastName(
  charId: string,
  customCharacters?: CustomCharacterConfig[],
  customAvatar?: CustomCharacterConfig,
): string {
  if (customAvatar?.name) return customAvatar.name;
  const fromCustom = customCharacters?.find((c) => c.id === charId);
  if (fromCustom?.name) return fromCustom.name;
  const fromBase = ALL_PLAYABLE_CAST.find((c) => c.id === charId);
  if (fromBase?.name) return fromBase.name;
  const fromShop = findShopHousemateProfile(charId);
  if (fromShop?.name) return fromShop.name;
  return charId.charAt(0).toUpperCase() + charId.slice(1);
}

// ============================================================================
// Synthesized Web Audio SFX (Splash, Sync, Coin, Smash, Hit, Boost, Victory)
// ============================================================================
class BangkaAudio {
  private ctx: AudioContext | null = null;
  public muted = false;

  public ensure(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => { });
    }
    return this.ctx;
  }

  public splash(pitch = 1): void {
    const ac = this.ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const dur = 0.19;
    const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * 0.072));
    }
    const src = ac.createBufferSource();
    src.buffer = buf;

    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520 * pitch, now);
    filter.frequency.exponentialRampToValueAtTime(1060 * pitch, now + dur);
    filter.Q.value = 1.4;

    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(now);
  }

  public tone(
    freq: number,
    type: OscillatorType,
    dur: number,
    vol = 0.12,
    slideTo: number | null = null,
  ): void {
    const ac = this.ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  public coin(isStar = false): void {
    if (isStar) {
      this.tone(660, 'triangle', 0.1, 0.13);
      setTimeout(() => this.tone(880, 'triangle', 0.1, 0.13), 55);
      setTimeout(() => this.tone(1174, 'triangle', 0.18, 0.15), 115);
    } else {
      this.tone(784, 'sine', 0.08, 0.1);
      setTimeout(() => this.tone(1046, 'sine', 0.12, 0.1), 48);
    }
  }

  public sync(): void {
    this.tone(523, 'triangle', 0.11, 0.13);
    setTimeout(() => this.tone(784, 'triangle', 0.16, 0.14), 50);
  }

  public bump(heavy = false): void {
    this.tone(heavy ? 125 : 155, 'sawtooth', heavy ? 0.24 : 0.14, heavy ? 0.18 : 0.12, 46);
  }

  public boost(): void {
    this.tone(240, 'sawtooth', 0.3, 0.11, 860);
    this.splash(1.45);
  }

  public victory(): void {
    [523, 659, 784, 1046].forEach((n, idx) => {
      setTimeout(() => this.tone(n, 'triangle', 0.28, 0.15), idx * 105);
    });
  }

  public defeat(): void {
    [330, 277, 220, 165].forEach((n, idx) => {
      setTimeout(() => this.tone(n, 'sawtooth', 0.24, 0.12), idx * 115);
    });
  }
}

export function BangkaRaceGame({
  subMode: initialSubMode = 'race',
  partnerId = 'gehlee',
  equippedSkins = {},
  customCharacters = [],
  onlineSession,
  onCompleteMatch,
  onClose,
}: BangkaRaceGameProps) {
  const isOnline = Boolean(onlineSession);
  const [activeSubMode, setActiveSubMode] = useState<BangkaSubMode>(
    onlineSession?.state.subMode ?? initialSubMode,
  );
  const [phase, setPhase] = useState<'briefing' | 'playing' | 'won' | 'lost'>(
    isOnline ? 'playing' : 'briefing',
  );
  const [muted, setMuted] = useState(false);
  const [leftBtnFlash, setLeftBtnFlash] = useState(false);
  const [rightBtnFlash, setRightBtnFlash] = useState(false);
  const [isNewBest, setIsNewBest] = useState(false);
  const [finalRewardCoins, setFinalRewardCoins] = useState(0);
  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    coins: 0,
    elapsedTime: 0,
    distanceMeters: 0,
    progressPct: 0,
    stamina: 0,
    boostTimer: 0,
    lives: BANGKA_MAX_LIVES,
    maxLives: BANGKA_MAX_LIVES,
    syncCount: 0,
    hitPulse: 0,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<HouseRenderer | null>(null);
  const audioRef = useRef<BangkaAudio>(new BangkaAudio());

  // Mutable simulation refs for crisp 60fps rendering
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const subModeRef = useRef<BangkaSubMode>(activeSubMode);
  subModeRef.current = onlineSession?.state.subMode ?? activeSubMode;

  const onlineSessionRef = useRef(onlineSession);
  onlineSessionRef.current = onlineSession;
  const equippedSkinsRef = useRef(equippedSkins);
  equippedSkinsRef.current = equippedSkins;
  const customCharsRef = useRef(customCharacters);
  customCharsRef.current = customCharacters;
  const partnerIdRef = useRef(partnerId);
  partnerIdRef.current = partnerId;
  const onCompleteRef = useRef(onCompleteMatch);
  onCompleteRef.current = onCompleteMatch;

  const worldRef = useRef<BangkaWorldCache>(
    new BangkaWorldCache(
      onlineSession?.state.seed ?? Math.floor(Math.random() * 999999) + 1,
      onlineSession?.state.subMode ?? initialSubMode,
    ),
  );
  const boatRef = useRef<BangkaBoatPhysicsState>(
    createInitialBoatState(worldRef.current.seed, worldRef.current.subMode),
  );
  const collectedRef = useRef<Set<string>>(new Set());
  const smashedRef = useRef<Set<string>>(new Set());
  const particlesRef = useRef<WaterParticle[]>([]);
  const floatTextsRef = useRef<FloatText[]>([]);
  const waveLinesRef = useRef<WaveStreak[]>([]);
  const cameraRef = useRef({ x: 0, y: 135 });
  // Responsive camera — pulls back & lowers horizon on small/portrait screens
  // so the bangka stays centered & visible above the bottom HUD.
  const camDistRef = useRef(CAM_DIST_BACK);
  const horizonFracRef = useRef(0.17);
  const screenShakeRef = useRef(0);
  const damageVignetteRef = useRef(0);
  const lastOnlineEventSeqRef = useRef(0);
  const lastOnlineLeftRowRef = useRef(0);
  const lastOnlineRightRowRef = useRef(0);
  const onlineReportedEndRef = useRef(false);

  // Sync subMode prop when online state changes
  useEffect(() => {
    if (onlineSession?.state.subMode) {
      setActiveSubMode(onlineSession.state.subMode);
    }
  }, [onlineSession?.state.subMode]);

  // Identify online player side (strictly Left OR Right in 2P co-op!)
  const myOnlineSide: 'left' | 'right' | null = useMemo(() => {
    if (!onlineSession) return null;
    if (onlineSession.state.left.uid === onlineSession.myUid) return 'left';
    if (onlineSession.state.right.uid === onlineSession.myUid) return 'right';
    return null;
  }, [onlineSession]);

  // Rower metadata for seats:
  // Single Player: LEFT = chosen partner, RIGHT = Jeo (Main Character!)
  // Multiplayer:   LEFT = Player 1 (Host / Left Oar), RIGHT = Player 2 (Right Oar)
  const leftSeatInfo = useMemo(() => {
    if (onlineSession) {
      const r = onlineSession.state.left;
      return {
        charId: r.characterId,
        name: r.displayName,
        charName: resolveCastName(r.characterId, customCharacters, r.customAvatar),
        skins: r.equippedSkins ?? {},
        customAvatar: r.customAvatar,
        isAi: r.isAi,
      };
    }
    const customCfg = customCharacters.find((c) => c.id === partnerId);
    return {
      charId: partnerId,
      name: resolveCastName(partnerId, customCharacters, customCfg),
      charName: resolveCastName(partnerId, customCharacters, customCfg),
      skins: equippedSkins,
      customAvatar: customCfg,
      isAi: false,
    };
  }, [onlineSession, partnerId, customCharacters, equippedSkins]);

  const rightSeatInfo = useMemo(() => {
    if (onlineSession) {
      const r = onlineSession.state.right;
      return {
        charId: r.characterId,
        name: r.displayName,
        charName: resolveCastName(r.characterId, customCharacters, r.customAvatar),
        skins: r.equippedSkins ?? {},
        customAvatar: r.customAvatar,
        isAi: r.isAi,
      };
    }
    return {
      charId: 'jeo',
      name: 'Jeo',
      charName: 'Jeo',
      skins: equippedSkins,
      customAvatar: undefined,
      isAi: false,
    };
  }, [onlineSession, customCharacters, equippedSkins]);

  const leftSeatRef = useRef(leftSeatInfo);
  leftSeatRef.current = leftSeatInfo;
  const rightSeatRef = useRef(rightSeatInfo);
  rightSeatRef.current = rightSeatInfo;

  // Initialize HouseRenderer & wave lines once
  useEffect(() => {
    rendererRef.current = new HouseRenderer();
    const lines: WaveStreak[] = [];
    for (let i = 0; i < 72; i++) {
      lines.push({
        xOffset: (Math.random() - 0.5) * 2500,
        y: Math.random() * 1900,
        len: 36 + Math.random() * 68,
        speed: 85 + Math.random() * 60,
        alpha: 0.14 + Math.random() * 0.2,
      });
    }
    waveLinesRef.current = lines;
  }, []);

  const spawnSplash = useCallback(
    (x: number, y: number, count = 6, color = 'rgba(255,255,255,0.9)', speed = 95) => {
      const list = particlesRef.current;
      if (list.length > 110) return;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = (0.35 + Math.random() * 0.8) * speed;
        list.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          r: 3 + Math.random() * 4,
          color,
          life: 0.32 + Math.random() * 0.26,
          maxLife: 0.58,
        });
      }
    },
    [],
  );

  const addFloatText = useCallback(
    (x: number, y: number, text: string, color = '#FDE047', size = 20) => {
      floatTextsRef.current.push({
        x,
        y,
        text,
        color,
        size,
        life: 0.95,
        maxLife: 0.95,
      });
    },
    [],
  );

  const handleSimEvents = useCallback(
    (events: BangkaSimEvent[], modeForEnd: BangkaSubMode) => {
      const audio = audioRef.current;
      for (const ev of events) {
        switch (ev.type) {
          case 'splash_left':
            spawnSplash(ev.x, ev.y, 5 + (ev.streak ?? 1), 'rgba(255,255,255,0.92)', 90);
            audio.splash(0.95 + (ev.streak ?? 1) * 0.04);
            break;
          case 'splash_right':
            spawnSplash(ev.x, ev.y, 5 + (ev.streak ?? 1), 'rgba(255,255,255,0.92)', 90);
            audio.splash(1.08 + (ev.streak ?? 1) * 0.04);
            break;
          case 'sync':
            spawnSplash(ev.x, ev.y - 35, 11, '#FEF08A', 128);
            addFloatText(ev.x, ev.y, ev.text ?? 'SYNC! +120', ev.color ?? '#FDE047', 20);
            audio.sync();
            break;
          case 'boost':
            spawnSplash(ev.x, ev.y - 45, 18, '#FDE047', 185);
            addFloatText(ev.x, ev.y, ev.text ?? 'TURBO SAGWAN!', ev.color ?? '#FB923C', 23);
            screenShakeRef.current = 4;
            audio.boost();
            break;
          case 'coin':
            spawnSplash(ev.x, ev.y, 5, '#FEF08A', 80);
            addFloatText(ev.x, ev.y, ev.text ?? '+100', '#FDE047', 17);
            audio.coin(false);
            break;
          case 'star':
            spawnSplash(ev.x, ev.y, 10, '#FEF08A', 112);
            addFloatText(ev.x, ev.y, ev.text ?? '+300 ★', '#FDE047', 21);
            audio.coin(true);
            break;
          case 'smash':
            spawnSplash(ev.x, ev.y, 13, '#92400E', 150);
            addFloatText(ev.x, ev.y, ev.text ?? 'SMASH! +200', '#FB923C', 20);
            screenShakeRef.current = 5;
            audio.bump(false);
            break;
          case 'bump_lane':
            spawnSplash(ev.x, ev.y, 5, 'rgba(255,255,255,0.88)', 72);
            audio.bump(false);
            break;
          case 'hit_obstacle':
          case 'hit_mountain':
            spawnSplash(ev.x, ev.y, 14, '#FCA5A5', 135);
            addFloatText(ev.x, ev.y, ev.text ?? 'ARAY! -1 ❤️', '#F87171', 21);
            screenShakeRef.current = 9;
            damageVignetteRef.current = 1.0;
            audio.bump(true);
            break;
          case 'milestone':
            spawnSplash(ev.x, ev.y - 30, 14, '#6EE7B7', 140);
            addFloatText(ev.x, ev.y, ev.text ?? 'MILESTONE!', '#34D399', 22);
            audio.coin(true);
            break;
          case 'finish': {
            audio.victory();
            phaseRef.current = 'won';
            setPhase('won');
            const b = boatRef.current;
            let best = false;
            try {
              const prev = parseFloat(localStorage.getItem(BEST_TIME_KEY) ?? '');
              if (Number.isNaN(prev) || b.elapsedTime < prev) {
                localStorage.setItem(BEST_TIME_KEY, String(b.elapsedTime));
                best = true;
              }
            } catch {
              // ignore storage errors
            }
            setIsNewBest(best);
            const rewardCoins = Math.max(
              35,
              Math.round(35 + b.coins * 3 + Math.floor(b.score / 180) + b.lives * 10),
            );
            setFinalRewardCoins(rewardCoins);
            onCompleteRef.current(true, rewardCoins, {
              subMode: modeForEnd,
              score: b.score,
              distanceMeters: b.distanceMeters,
              elapsedTime: b.elapsedTime,
              syncCount: b.syncCount,
              livesRemaining: b.lives,
              partnerId: partnerIdRef.current,
            });
            break;
          }
          case 'sunk': {
            audio.defeat();
            const b = boatRef.current;
            const infiniteWin = modeForEnd === 'infinite' && b.distanceMeters >= 1000;
            phaseRef.current = infiniteWin ? 'won' : 'lost';
            setPhase(infiniteWin ? 'won' : 'lost');
            let best = false;
            if (modeForEnd === 'infinite') {
              try {
                const prev = parseInt(localStorage.getItem(BEST_DIST_KEY) ?? '0', 10);
                if (!prev || b.distanceMeters > prev) {
                  localStorage.setItem(BEST_DIST_KEY, String(b.distanceMeters));
                  best = true;
                }
              } catch {
                // ignore storage errors
              }
            }
            setIsNewBest(best);
            const rewardCoins = Math.max(
              10,
              Math.round(
                (infiniteWin ? 35 : 10) + b.coins * 2 + Math.floor(b.distanceMeters / 60),
              ),
            );
            setFinalRewardCoins(rewardCoins);
            onCompleteRef.current(infiniteWin, rewardCoins, {
              subMode: modeForEnd,
              score: b.score,
              distanceMeters: b.distanceMeters,
              elapsedTime: b.elapsedTime,
              syncCount: b.syncCount,
              livesRemaining: 0,
              partnerId: partnerIdRef.current,
            });
            break;
          }
        }
      }
    },
    [addFloatText, spawnSplash],
  );

  // Reset Single Player match
  const resetSinglePlayer = useCallback((modeToUse: BangkaSubMode, autoStart: boolean) => {
    const seed = Math.floor(Math.random() * 999999) + 1;
    const world = new BangkaWorldCache(seed, modeToUse);
    worldRef.current = world;
    const freshBoat = createInitialBoatState(seed, modeToUse);
    boatRef.current = freshBoat;
    collectedRef.current = new Set();
    smashedRef.current = new Set();
    particlesRef.current = [];
    floatTextsRef.current = [];
    screenShakeRef.current = 0;
    damageVignetteRef.current = 0;
    cameraRef.current = { x: freshBoat.x, y: freshBoat.y + 135 };
    setIsNewBest(false);
    setFinalRewardCoins(0);
    setActiveSubMode(modeToUse);
    subModeRef.current = modeToUse;
    const nextPhase = autoStart ? 'playing' : 'briefing';
    phaseRef.current = nextPhase;
    setPhase(nextPhase);
    setHud({
      score: 0,
      coins: 0,
      elapsedTime: 0,
      distanceMeters: 0,
      progressPct: 0,
      stamina: 0,
      boostTimer: 0,
      lives: BANGKA_MAX_LIVES,
      maxLives: BANGKA_MAX_LIVES,
      syncCount: 0,
      hitPulse: 0,
    });
  }, []);

  // Sync incoming online state into world cache + SFX/particle reactions
  useEffect(() => {
    if (!onlineSession) return;
    const st = onlineSession.state;
    if (worldRef.current.seed !== st.seed || worldRef.current.subMode !== st.subMode) {
      worldRef.current = new BangkaWorldCache(st.seed, st.subMode);
      cameraRef.current = { x: st.x, y: st.y + 135 };
      particlesRef.current = [];
      floatTextsRef.current = [];
      lastOnlineEventSeqRef.current = 0;
      lastOnlineLeftRowRef.current = st.left.lastRowAt;
      lastOnlineRightRowRef.current = st.right.lastRowAt;
      onlineReportedEndRef.current = false;
    }

    collectedRef.current = new Set(st.collectedIds);
    smashedRef.current = new Set(st.smashedIds);

    // Trigger local splash + button glow when either player rows online
    if (st.left.lastRowAt > lastOnlineLeftRowRef.current) {
      lastOnlineLeftRowRef.current = st.left.lastRowAt;
      const tipX = st.x - Math.cos(st.angle) * 44;
      const tipY = st.y + Math.sin(st.angle) * 44;
      spawnSplash(tipX, tipY, 6, 'rgba(255,255,255,0.92)', 90);
      audioRef.current.splash(0.96);
    }
    if (st.right.lastRowAt > lastOnlineRightRowRef.current) {
      lastOnlineRightRowRef.current = st.right.lastRowAt;
      const tipX = st.x + Math.cos(st.angle) * 44;
      const tipY = st.y - Math.sin(st.angle) * 44;
      spawnSplash(tipX, tipY, 6, 'rgba(255,255,255,0.92)', 1.08);
      audioRef.current.splash(1.08);
    }

    // Trigger local VFX/SFX for authoritative server events
    if (st.lastEvent && st.lastEvent.seq > lastOnlineEventSeqRef.current) {
      lastOnlineEventSeqRef.current = st.lastEvent.seq;
      const ev = st.lastEvent;
      if (ev.type === 'sync') {
        spawnSplash(ev.x, ev.y - 35, 11, '#FEF08A', 128);
        addFloatText(ev.x, ev.y, ev.text ?? 'TEAM SYNC! +120', '#FDE047', 21);
        audioRef.current.sync();
      } else if (ev.type === 'boost') {
        spawnSplash(ev.x, ev.y - 40, 18, '#FDE047', 185);
        addFloatText(ev.x, ev.y, ev.text ?? 'TURBO SAGWAN!', '#FB923C', 23);
        screenShakeRef.current = 4;
        audioRef.current.boost();
      } else if (ev.type === 'coin') {
        spawnSplash(ev.x, ev.y, 5, '#FEF08A', 80);
        addFloatText(ev.x, ev.y, ev.text ?? '+100', '#FDE047', 17);
        audioRef.current.coin(false);
      } else if (ev.type === 'star') {
        spawnSplash(ev.x, ev.y, 10, '#FEF08A', 112);
        addFloatText(ev.x, ev.y, ev.text ?? '+300 ★', '#FDE047', 21);
        audioRef.current.coin(true);
      } else if (ev.type === 'smash') {
        spawnSplash(ev.x, ev.y, 13, '#92400E', 150);
        addFloatText(ev.x, ev.y, ev.text ?? 'SMASH! +200', '#FB923C', 20);
        screenShakeRef.current = 5;
        audioRef.current.bump(false);
      } else if (ev.type === 'hit_obstacle' || ev.type === 'hit_mountain') {
        spawnSplash(ev.x, ev.y, 14, '#FCA5A5', 135);
        addFloatText(ev.x, ev.y, ev.text ?? 'ARAY! -1 ❤️', '#F87171', 21);
        screenShakeRef.current = 9;
        damageVignetteRef.current = 1.0;
        audioRef.current.bump(true);
      } else if (ev.type === 'milestone') {
        spawnSplash(ev.x, ev.y - 30, 14, '#6EE7B7', 140);
        addFloatText(ev.x, ev.y, ev.text ?? 'MILESTONE!', '#34D399', 22);
        audioRef.current.coin(true);
      } else if (ev.type === 'bump_lane') {
        spawnSplash(ev.x, ev.y, 5, 'rgba(255,255,255,0.88)', 72);
        audioRef.current.bump(false);
      }
    }

    if (st.phase === 'ended' && !onlineReportedEndRef.current) {
      onlineReportedEndRef.current = true;
      if (st.outcome === 'won') audioRef.current.victory();
      else audioRef.current.defeat();
    }

    setHud({
      score: st.score,
      coins: st.coins,
      elapsedTime: st.elapsedTime,
      distanceMeters: st.distanceMeters,
      progressPct:
        st.subMode === 'race'
          ? Math.max(0, Math.min(100, (st.y / BANGKA_COURSE_LENGTH) * 100))
          : Math.min(100, ((st.distanceMeters % 500) / 500) * 100),
      stamina: st.stamina,
      boostTimer: st.boostTimer,
      lives: st.lives,
      maxLives: st.maxLives,
      syncCount: st.syncCount,
      hitPulse: st.hitFlash,
    });
  }, [onlineSession, addFloatText, spawnSplash]);

  // Trigger oar pull (Single Player OR role-locked Online 2P Co-op)
  const triggerOar = useCallback(
    (side: 'left' | 'right') => {
      audioRef.current.ensure();
      const online = onlineSessionRef.current;
      if (online) {
        if (online.state.phase !== 'playing') return;
        const mySide =
          online.state.left.uid === online.myUid
            ? 'left'
            : online.state.right.uid === online.myUid
              ? 'right'
              : null;
        // Strict 2-player teamwork rule: Left player ONLY rows Left; Right player ONLY rows Right!
        if (!mySide || mySide !== side) return;
        online.onRow();
        if (side === 'left') {
          setLeftBtnFlash(true);
          setTimeout(() => setLeftBtnFlash(false), 110);
        } else {
          setRightBtnFlash(true);
          setTimeout(() => setRightBtnFlash(false), 110);
        }
        return;
      }

      if (phaseRef.current !== 'playing') return;
      const events = applyBangkaOarStroke(boatRef.current, side, performance.now(), 190);
      if (events.length > 0) {
        handleSimEvents(events, subModeRef.current);
        if (side === 'left') {
          setLeftBtnFlash(true);
          setTimeout(() => setLeftBtnFlash(false), 110);
        } else {
          setRightBtnFlash(true);
          setTimeout(() => setRightBtnFlash(false), 110);
        }
      }
    },
    [handleSimEvents],
  );

  const triggerBoost = useCallback(() => {
    audioRef.current.ensure();
    const online = onlineSessionRef.current;
    if (online) {
      if (online.state.phase !== 'playing') return;
      if (online.state.stamina < 100 || online.state.boostTimer > 0) return;
      online.onBoost();
      return;
    }

    if (phaseRef.current !== 'playing') return;
    const ev = activateBangkaBoost(boatRef.current);
    if (ev) {
      handleSimEvents([ev], subModeRef.current);
    }
  }, [handleSimEvents]);

  // Hold-to-row auto-repeat refs for touch/mouse buttons
  const holdIntervalsRef = useRef<{ left: number | null; right: number | null }>({
    left: null,
    right: null,
  });

  const stopButtonHold = useCallback((side?: 'left' | 'right') => {
    const map = holdIntervalsRef.current;
    if (!side || side === 'left') {
      if (map.left !== null) {
        window.clearInterval(map.left);
        map.left = null;
      }
    }
    if (!side || side === 'right') {
      if (map.right !== null) {
        window.clearInterval(map.right);
        map.right = null;
      }
    }
  }, []);

  const startButtonHold = useCallback(
    (side: 'left' | 'right') => {
      triggerOar(side);
      stopButtonHold(side);
      holdIntervalsRef.current[side] = window.setInterval(() => {
        triggerOar(side);
      }, 145);
    },
    [stopButtonHold, triggerOar],
  );

  useEffect(() => {
    const clearAll = () => stopButtonHold();
    window.addEventListener('pointerup', clearAll);
    window.addEventListener('pointercancel', clearAll);
    window.addEventListener('blur', clearAll);
    return () => {
      clearAll();
      window.removeEventListener('pointerup', clearAll);
      window.removeEventListener('pointercancel', clearAll);
      window.removeEventListener('blur', clearAll);
    };
  }, [stopButtonHold]);

  // Keyboard Controls (supports both fast tapping and press-and-hold steering!)
  useEffect(() => {
    const held = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (['ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      if (held.has(code)) return;
      held.add(code);

      if (code === 'KeyQ' || code === 'ArrowLeft' || code === 'KeyA') {
        triggerOar('left');
      } else if (code === 'KeyE' || code === 'ArrowRight' || code === 'KeyD') {
        triggerOar('right');
      } else if (code === 'Space') {
        if (!onlineSessionRef.current && phaseRef.current === 'briefing') {
          audioRef.current.ensure();
          resetSinglePlayer(subModeRef.current, true);
        } else {
          triggerBoost();
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => held.delete(e.code);
    const onBlur = () => held.clear();
    const holdTick = window.setInterval(() => {
      if (held.has('KeyQ') || held.has('ArrowLeft') || held.has('KeyA')) {
        triggerOar('left');
      }
      if (held.has('KeyE') || held.has('ArrowRight') || held.has('KeyD')) {
        triggerOar('right');
      }
    }, 145);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.clearInterval(holdTick);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [resetSinglePlayer, triggerBoost, triggerOar]);

  // Main 60 FPS Canvas 2.5D Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let W = window.innerWidth;
    let H = window.innerHeight;

    const resize = () => {
      const dpr = getOptimalCanvasDpr();
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Zoom out on small screens (landscape phones, tablets, portrait phones)
      // so the boat sits higher & fully visible above the HUD
      const aspect = W / Math.max(1, H);
      let distMul = 1.0;
      let horizonFrac = 0.17;
      if (H < 500) {
        // Landscape phones — very short viewport, needs strong pull-back
        distMul = 2.2;
        horizonFrac = 0.08;
      } else if (aspect < 0.75) {
        // Portrait phones
        distMul = 1.5;
        horizonFrac = 0.15;
      } else if (aspect < 1.0) {
        // Portrait tablets / narrow windows
        distMul = 1.3;
        horizonFrac = 0.16;
      } else if (aspect < 1.4) {
        // Small landscape tablets
        distMul = 1.15;
      }
      camDistRef.current = CAM_DIST_BACK * distMul;
      horizonFracRef.current = horizonFrac;
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastFrame = performance.now();
    let hudAccum = 0;

    const getHorizonY = () => H * horizonFracRef.current;

    const project = (worldX: number, worldY: number, worldZ = 0) => {
      const cam = cameraRef.current;
      const relY = worldY - (cam.y - 140) + camDistRef.current;
      if (relY < 48) return null;
      const scale = CAM_FOV / relY;
      const sx = W * 0.5 + (worldX - cam.x) * scale;
      const sy = getHorizonY() + (CAM_HEIGHT - worldZ) * scale;
      return { x: sx, y: sy, s: scale, depth: relY };
    };

    const drawStarPath = (
      cx: number,
      cy: number,
      spikes: number,
      outerR: number,
      innerR: number,
    ) => {
      let rot = (Math.PI / 2) * 3;
      const step = Math.PI / spikes;
      ctx.beginPath();
      ctx.moveTo(cx, cy - outerR);
      for (let i = 0; i < spikes; i++) {
        ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
        rot += step;
        ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
        rot += step;
      }
      ctx.closePath();
    };

    // =========================================================================
    // UPGRADED PALAWAN SKY, DUAL PARALLAX HORIZON & CRYSTAL LAGOON SEA
    // =========================================================================
    const drawSkyAndSea = (nowMs: number) => {
      const cam = cameraRef.current;
      const world = worldRef.current;
      const seedOffset = world.subMode === 'race' ? 0 : world.seed;
      const hY = getHorizonY() + 10;

      // Golden tropical sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, hY);
      sky.addColorStop(0, '#0284C7');
      sky.addColorStop(0.55, '#7DD3FC');
      sky.addColorStop(0.88, '#FEF3C7');
      sky.addColorStop(1, '#FDE68A');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, hY + 6);

      // Radiant warm sun + gentle shimmer rays
      const sunX = W * 0.52 - cam.x * 0.028;
      const sunY = hY - 36;
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 130);
      sunGlow.addColorStop(0, 'rgba(255, 251, 235, 0.96)');
      sunGlow.addColorStop(0.32, 'rgba(253, 224, 71, 0.55)');
      sunGlow.addColorStop(0.7, 'rgba(251, 191, 36, 0.16)');
      sunGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 130, 0, Math.PI * 2);
      ctx.fill();

      // Sun disc
      ctx.fillStyle = '#FFFBEB';
      ctx.beginPath();
      ctx.arc(sunX, sunY, 20, 0, Math.PI * 2);
      ctx.fill();

      // Fluffy drifting tropical clouds
      const cloudDrift = nowMs * 0.008;
      for (let i = 0; i < 5; i++) {
        const span = W + 280;
        const cx =
          (((i * 270 + cloudDrift * (0.6 + (i % 2) * 0.35) - cam.x * 0.045) % span) + span) %
          span -
          140;
        const cy = 20 + (i % 3) * 18;
        ctx.fillStyle = 'rgba(255, 253, 246, 0.88)';
        ctx.beginPath();
        ctx.arc(cx, cy, 17, 0, Math.PI * 2);
        ctx.arc(cx + 18, cy - 7, 22, 0, Math.PI * 2);
        ctx.arc(cx + 42, cy - 2, 18, 0, Math.PI * 2);
        ctx.arc(cx + 58, cy + 3, 13, 0, Math.PI * 2);
        ctx.fill();
      }

      // Distant gliding seabirds
      ctx.strokeStyle = 'rgba(43, 27, 18, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      for (let b = 0; b < 3; b++) {
        const bx = (((nowMs * 0.025 + b * 240 - cam.x * 0.04) % (W + 160)) + (W + 160)) % (W + 160) - 80;
        const by = hY - 46 - (b % 2) * 18 + Math.sin(nowMs * 0.004 + b * 2) * 4;
        const wing = Math.sin(nowMs * 0.011 + b * 1.9) * 3.5;
        ctx.beginPath();
        ctx.moveTo(bx - 7, by + wing);
        ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
        ctx.quadraticCurveTo(bx + 3, by - 4, bx + 7, by + wing);
        ctx.stroke();
      }

      // FAR Parallax Palawan Mountain Range (Misty slate-indigo peaks)
      const shiftFar = -cam.x * 0.05;
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(0, hY + 6);
      for (let x = -40; x <= W + 60; x += 38) {
        const h =
          18 +
          Math.max(0, Math.sin((x - shiftFar) * 0.0068)) * 38 +
          Math.abs(Math.cos((x - shiftFar) * 0.017)) * 12;
        ctx.lineTo(x, hY - h);
      }
      ctx.lineTo(W, hY + 6);
      ctx.closePath();
      ctx.fill();

      // MID Parallax Emerald Palawan Karst Ridge (Rich teal-green ridges with warm mist rim)
      const shiftMid = -cam.x * 0.11;
      const midGrad = ctx.createLinearGradient(0, hY - 36, 0, hY + 6);
      midGrad.addColorStop(0, '#0F766E');
      midGrad.addColorStop(0.65, '#115E59');
      midGrad.addColorStop(1, '#134E4A');
      ctx.fillStyle = midGrad;
      ctx.beginPath();
      ctx.moveTo(0, hY + 6);
      for (let x = -40; x <= W + 60; x += 30) {
        const ridge =
          8 +
          Math.max(0, Math.sin((x - shiftMid) * 0.011 + 1.4)) * 24 +
          Math.max(0, Math.cos((x - shiftMid) * 0.029)) * 11;
        ctx.lineTo(x, hY - ridge);
      }
      ctx.lineTo(W, hY + 6);
      ctx.closePath();
      ctx.fill();

      // Vast turquoise-cobalt Palawan open sea
      const seaGrad = ctx.createLinearGradient(0, hY, 0, H);
      seaGrad.addColorStop(0, '#0369A1');
      seaGrad.addColorStop(0.18, '#0284C7');
      seaGrad.addColorStop(0.45, '#06B6D4');
      seaGrad.addColorStop(0.78, '#0EA5E9');
      seaGrad.addColorStop(1, '#075985');
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, hY, W, H - hY);

      // Sunlit shimmer path across horizon water
      const shimmerGrad = ctx.createLinearGradient(sunX, hY, sunX, hY + 130);
      shimmerGrad.addColorStop(0, 'rgba(254, 249, 195, 0.42)');
      shimmerGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = shimmerGrad;
      ctx.beginPath();
      ctx.moveTo(sunX - 24, hY);
      ctx.lineTo(sunX + 24, hY);
      ctx.lineTo(sunX + 95, hY + 130);
      ctx.lineTo(sunX - 95, hY + 130);
      ctx.closePath();
      ctx.fill();

      // Sparkling ocean wave streaks
      const nearY = cam.y - 140 - camDistRef.current + 60;
      const farY = cam.y + 1850;
      ctx.lineCap = 'round';
      for (const s of waveLinesRef.current) {
        const syWorld = nearY + (((s.y - cam.y * 0.45) % 1800) + 1800) % 1800;
        const p1 = project(cam.x + s.xOffset, syWorld, 0);
        const p2 = project(cam.x + s.xOffset + s.len, syWorld, 0);
        if (p1 && p2) {
          ctx.strokeStyle = `rgba(255,255,255,${s.alpha * Math.min(1, p1.s * 1.15)})`;
          ctx.lineWidth = Math.max(1.2, 2.8 * p1.s);
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
        }
      }

      // Highlighted turquoise race corridor + buoy ropes
      const step = 55;
      const slices: Array<{
        y: number;
        cx: number;
        hw: number;
        pL: { x: number; y: number; s: number };
        pR: { x: number; y: number; s: number };
      }> = [];
      for (let y = farY; y >= nearY; y -= step) {
        const cx = courseCenterX(y, seedOffset);
        const hw = courseHalfWidth(y, world.subMode);
        const pL = project(cx - hw, y, 0);
        const pR = project(cx + hw, y, 0);
        if (pL && pR) slices.push({ y, cx, hw, pL, pR });
      }

      if (slices.length >= 2) {
        ctx.beginPath();
        for (let i = 0; i < slices.length; i++) {
          if (i === 0) ctx.moveTo(slices[i].pL.x, slices[i].pL.y);
          else ctx.lineTo(slices[i].pL.x, slices[i].pL.y);
        }
        for (let i = slices.length - 1; i >= 0; i--) {
          ctx.lineTo(slices[i].pR.x, slices[i].pR.y);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(103, 232, 249, 0.19)';
        ctx.fill();

        // Dashed center guide
        ctx.save();
        ctx.setLineDash([12, 16]);
        ctx.strokeStyle = 'rgba(255, 249, 238, 0.38)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i < slices.length; i++) {
          const pm = project(slices[i].cx, slices[i].y, 0);
          if (!pm) continue;
          if (i === 0) ctx.moveTo(pm.x, pm.y);
          else ctx.lineTo(pm.x, pm.y);
        }
        ctx.stroke();
        ctx.restore();

        // Warm gold buoy ropes
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.88)';
        ctx.beginPath();
        for (let i = 0; i < slices.length; i++) {
          if (i === 0) ctx.moveTo(slices[i].pL.x, slices[i].pL.y);
          else ctx.lineTo(slices[i].pL.x, slices[i].pL.y);
        }
        ctx.stroke();
        ctx.beginPath();
        for (let i = 0; i < slices.length; i++) {
          if (i === 0) ctx.moveTo(slices[i].pR.x, slices[i].pR.y);
          else ctx.lineTo(slices[i].pR.x, slices[i].pR.y);
        }
        ctx.stroke();

        // Bobbing berry/gold buoys along corridor walls
        const buoyStep = 140;
        const startB = Math.floor(nearY / buoyStep) * buoyStep;
        for (let by = startB; by <= farY; by += buoyStep) {
          const bcx = courseCenterX(by, seedOffset);
          const bhw = courseHalfWidth(by, world.subMode);
          const isBerry = Math.floor(by / buoyStep) % 2 === 0;
          const bob = Math.sin(nowMs * 0.004 + by * 0.02) * 3;
          [bcx - bhw, bcx + bhw].forEach((bx) => {
            const bp = project(bx, by, bob + 3);
            if (!bp || bp.x < -30 || bp.x > W + 30) return;
            const r = Math.max(2.6, 9.5 * bp.s);
            ctx.fillStyle = isBerry ? '#D92654' : '#FACC15';
            ctx.strokeStyle = '#2B1B12';
            ctx.lineWidth = Math.max(1, 2.3 * bp.s);
            ctx.beginPath();
            ctx.arc(bp.x, bp.y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#FFF9EE';
            ctx.beginPath();
            ctx.arc(bp.x - r * 0.26, bp.y - r * 0.26, r * 0.32, 0, Math.PI * 2);
            ctx.fill();
          });
        }
      }

      // Sea current boost pads (Rapids)
      const pulse = (nowMs * 0.004) % 1;
      const chunks = world.getChunksInRange(nearY - 100, farY + 100);
      for (const chunk of chunks) {
        for (const r of chunk.rapids) {
          if (r.y < nearY - 60 || r.y > farY) continue;
          for (let i = -1; i <= 1; i++) {
            const cy = r.y + i * 36 + pulse * 26;
            const pL = project(r.x - 24, cy - 10, 0);
            const pM = project(r.x, cy + 12, 0);
            const pR = project(r.x + 24, cy - 10, 0);
            if (pL && pM && pR) {
              ctx.strokeStyle = 'rgba(254, 240, 138, 0.94)';
              ctx.lineWidth = Math.max(2, 5.5 * pM.s);
              ctx.lineJoin = 'round';
              ctx.beginPath();
              ctx.moveTo(pL.x, pL.y);
              ctx.lineTo(pM.x, pM.y);
              ctx.lineTo(pR.x, pR.y);
              ctx.stroke();
            }
          }
        }
      }
    };

    // =========================================================================
    // UPGRADED 2.5D PALAWAN LIMESTONE KARST MOUNTAINS (Undercuts, Vines, Palms!)
    // =========================================================================
    const drawKarstMountain = (m: BangkaMountain, nowMs: number) => {
      const pBase = project(m.x, m.y, 0);
      if (!pBase || pBase.x < -420 || pBase.x > W + 420) return;
      const s = pBase.s;
      const r = m.r * s;
      const h = m.h * s;

      // 1. Shallow glowing turquoise reef halo
      const reefGrad = ctx.createRadialGradient(
        pBase.x,
        pBase.y + 4 * s,
        r * 0.55,
        pBase.x,
        pBase.y + 4 * s,
        r * 1.44,
      );
      reefGrad.addColorStop(0, 'rgba(45, 212, 191, 0.44)');
      reefGrad.addColorStop(0.65, 'rgba(34, 211, 238, 0.24)');
      reefGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = reefGrad;
      ctx.beginPath();
      ctx.ellipse(pBase.x, pBase.y + 4 * s, r * 1.42, r * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();

      // 2. Animated lapping white surf foam rings
      const foamPulse = 1.07 + Math.sin(nowMs * 0.0032 + m.seed) * 0.055;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.lineWidth = Math.max(1.5, 4.5 * s);
      ctx.beginPath();
      ctx.ellipse(pBase.x, pBase.y + 2 * s, r * foamPulse, r * 0.42 * foamPulse, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 3. Optional warm white-gold Palawan sandbar cove
      if (m.hasBeach) {
        ctx.fillStyle = '#FDE68A';
        ctx.strokeStyle = '#92400E';
        ctx.lineWidth = Math.max(1, 2 * s);
        ctx.beginPath();
        ctx.ellipse(pBase.x + r * 0.14, pBase.y + r * 0.13, r * 0.52, r * 0.2, 0.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // 4. Sculpted Palawan Karst Cliff Body with authentic undercut sea-notch
      const cliffGrad = ctx.createLinearGradient(pBase.x - r, pBase.y - h, pBase.x + r, pBase.y);
      cliffGrad.addColorStop(0, '#3B4A59');
      cliffGrad.addColorStop(0.32, '#57697A');
      cliffGrad.addColorStop(0.66, '#8496A6');
      cliffGrad.addColorStop(1, '#43515F');

      ctx.fillStyle = cliffGrad;
      ctx.strokeStyle = '#2B1B12';
      ctx.lineWidth = Math.max(1.6, 3.2 * s);
      ctx.beginPath();
      // Undercut left base
      ctx.moveTo(pBase.x - r * 0.9, pBase.y + r * 0.05);
      ctx.quadraticCurveTo(pBase.x - r * 1.06, pBase.y - h * 0.24, pBase.x - r * 0.96, pBase.y - h * 0.56);
      if (m.variant === 0) {
        ctx.lineTo(pBase.x - r * 0.62, pBase.y - h * 0.88);
        ctx.lineTo(pBase.x - r * 0.22, pBase.y - h * 1.04);
        ctx.lineTo(pBase.x + r * 0.12, pBase.y - h * 0.86);
        ctx.lineTo(pBase.x + r * 0.44, pBase.y - h * 0.96);
        ctx.lineTo(pBase.x + r * 0.72, pBase.y - h * 0.78);
      } else if (m.variant === 1) {
        ctx.lineTo(pBase.x - r * 0.55, pBase.y - h * 0.94);
        ctx.lineTo(pBase.x, pBase.y - h * 1.06);
        ctx.lineTo(pBase.x + r * 0.54, pBase.y - h * 0.88);
        ctx.lineTo(pBase.x + r * 0.8, pBase.y - h * 0.68);
      } else {
        ctx.lineTo(pBase.x - r * 0.7, pBase.y - h * 0.82);
        ctx.lineTo(pBase.x - r * 0.34, pBase.y - h * 0.98);
        ctx.lineTo(pBase.x + r * 0.26, pBase.y - h * 0.92);
        ctx.lineTo(pBase.x + r * 0.66, pBase.y - h * 0.84);
      }
      ctx.quadraticCurveTo(pBase.x + r * 1.05, pBase.y - h * 0.3, pBase.x + r * 0.9, pBase.y + r * 0.05);
      ctx.quadraticCurveTo(pBase.x, pBase.y + r * 0.36, pBase.x - r * 0.9, pBase.y + r * 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sunlit right-side limestone highlight facet
      ctx.fillStyle = 'rgba(226, 232, 240, 0.24)';
      ctx.beginPath();
      ctx.moveTo(pBase.x + r * 0.05, pBase.y - h * 0.86);
      ctx.lineTo(pBase.x + r * 0.66, pBase.y - h * 0.74);
      ctx.lineTo(pBase.x + r * 0.86, pBase.y - h * 0.15);
      ctx.lineTo(pBase.x + r * 0.16, pBase.y + r * 0.14);
      ctx.closePath();
      ctx.fill();

      // Vertical limestone strata cracks
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.32)';
      ctx.lineWidth = Math.max(1, 2.2 * s);
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(pBase.x + i * r * 0.27, pBase.y - h * 0.08);
        ctx.lineTo(pBase.x + i * r * 0.21, pBase.y - h * 0.74);
        ctx.stroke();
      }

      // Hanging jungle vines draping down cliff face
      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = Math.max(1.2, 2.8 * s);
      for (let v = -1; v <= 1; v++) {
        const vx = pBase.x + v * r * 0.34;
        const vyTop = pBase.y - h * 0.74;
        const vLen = h * (0.24 + ((v + 2) % 2) * 0.12);
        ctx.beginPath();
        ctx.moveTo(vx, vyTop);
        ctx.quadraticCurveTo(vx + Math.sin(nowMs * 0.002 + v) * 4 * s, vyTop + vLen * 0.5, vx - 2 * s, vyTop + vLen);
        ctx.stroke();
      }

      // 5. Lush layered tropical emerald canopy crown
      ctx.fillStyle = '#166534';
      ctx.strokeStyle = '#14532D';
      ctx.lineWidth = Math.max(1.3, 2.6 * s);
      ctx.beginPath();
      ctx.arc(pBase.x - r * 0.44, pBase.y - h * 0.76, r * 0.35, 0, Math.PI * 2);
      ctx.arc(pBase.x - r * 0.1, pBase.y - h * 0.94, r * 0.44, 0, Math.PI * 2);
      ctx.arc(pBase.x + r * 0.34, pBase.y - h * 0.84, r * 0.38, 0, Math.PI * 2);
      ctx.arc(pBase.x + r * 0.56, pBase.y - h * 0.68, r * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Sunlit bright-green foliage highlights
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.arc(pBase.x - r * 0.14, pBase.y - h * 0.98, r * 0.24, 0, Math.PI * 2);
      ctx.arc(pBase.x + r * 0.26, pBase.y - h * 0.88, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#86EFAC';
      ctx.beginPath();
      ctx.arc(pBase.x - r * 0.08, pBase.y - h * 1.02, r * 0.11, 0, Math.PI * 2);
      ctx.fill();

      // 6. Swaying tropical coconut palm trees on top / sandy cove
      if (s > 0.28) {
        const sway = Math.sin(nowMs * 0.0028 + m.seed) * 4 * s;
        for (let pi = 0; pi < Math.min(2, m.palmCount); pi++) {
          const px = pBase.x + (pi === 0 ? -r * 0.28 : r * 0.32);
          const py = pBase.y - h * (pi === 0 ? 0.96 : 0.84);
          const lean = (pi === 0 ? -12 : 14) * s + sway;
          const topX = px + lean;
          const topY = py - 24 * s;

          ctx.strokeStyle = '#78350F';
          ctx.lineWidth = Math.max(1.5, 4 * s);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.quadraticCurveTo(px + lean * 0.35, py - 14 * s, topX, topY);
          ctx.stroke();

          // Palm fronds
          ctx.strokeStyle = '#15803D';
          ctx.lineWidth = Math.max(1.3, 3.2 * s);
          for (let f = -2; f <= 2; f++) {
            const ang = -Math.PI * 0.5 + f * 0.58 + sway * 0.01;
            const fx = topX + Math.cos(ang) * 16 * s;
            const fy = topY + Math.sin(ang) * 12 * s + 5 * s;
            ctx.beginPath();
            ctx.moveTo(topX, topY);
            ctx.quadraticCurveTo(
              (topX + fx) * 0.5,
              topY - 6 * s,
              fx,
              fy,
            );
            ctx.stroke();
          }
        }
      }
    };

    // =========================================================================
    // UPGRADED 2.5D OBSTACLES (Wood-grain Logs, Volcanic Rocks, Hazard Reef Buoys)
    // =========================================================================
    const drawObstacle25D = (o: BangkaObstacle, nowMs: number) => {
      const p = project(o.x, o.y, 0);
      if (!p) return;
      const s = p.s;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(s, s);

      const waveBob = Math.sin(nowMs * 0.0045 + o.seed) * 2.2;

      if (o.type === 'log') {
        // Foaming wake halo
        ctx.strokeStyle = 'rgba(255,255,255,0.78)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(0, 4, o.w * 0.58, o.h * 0.56, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.translate(0, waveBob);
        // Dark submerged lower bark
        ctx.fillStyle = '#5C2709';
        ctx.strokeStyle = '#2B1B12';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-o.w / 2, -o.h * 0.34, o.w, o.h * 0.88, 10);
        ctx.fill();
        ctx.stroke();

        // Warm upper driftwood cylinder
        const logGrad = ctx.createLinearGradient(0, -o.h * 0.75, 0, o.h * 0.1);
        logGrad.addColorStop(0, '#D97706');
        logGrad.addColorStop(0.55, '#92400E');
        logGrad.addColorStop(1, '#78350F');
        ctx.fillStyle = logGrad;
        ctx.beginPath();
        ctx.roundRect(-o.w / 2, -o.h * 0.74, o.w, o.h * 0.72, 10);
        ctx.fill();
        ctx.stroke();

        // Wood bark grain lines & knot stub
        ctx.strokeStyle = 'rgba(43, 27, 18, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-o.w * 0.34, -o.h * 0.44);
        ctx.lineTo(o.w * 0.14, -o.h * 0.44);
        ctx.moveTo(-o.w * 0.18, -o.h * 0.22);
        ctx.lineTo(o.w * 0.22, -o.h * 0.22);
        ctx.stroke();

        // Green moss tuft on driftwood
        ctx.fillStyle = '#22C55E';
        ctx.beginPath();
        ctx.ellipse(-o.w * 0.18, -o.h * 0.62, 10, 4.5, -0.1, 0, Math.PI * 2);
        ctx.fill();

        // Ringed golden cut end-cap
        ctx.fillStyle = '#FDE68A';
        ctx.strokeStyle = '#2B1B12';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(o.w / 2 - 4, -o.h * 0.24, 6.5, o.h * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#B45309';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(o.w / 2 - 4, -o.h * 0.24, 3, o.h * 0.18, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (o.type === 'rock') {
        // Crashing white surf foam ring
        const pulse = 1 + Math.sin(nowMs * 0.005 + o.seed) * 0.08;
        ctx.strokeStyle = 'rgba(255,255,255,0.82)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(0, 4, 27 * pulse, 14 * pulse, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Jagged dual-peak volcanic sea rock
        const rockGrad = ctx.createLinearGradient(-22, -30, 22, 10);
        rockGrad.addColorStop(0, '#64748B');
        rockGrad.addColorStop(0.55, '#475569');
        rockGrad.addColorStop(1, '#334155');
        ctx.fillStyle = rockGrad;
        ctx.strokeStyle = '#2B1B12';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-24, 4);
        ctx.lineTo(-20, -16);
        ctx.lineTo(-8, -28);
        ctx.lineTo(4, -22);
        ctx.lineTo(13, -30);
        ctx.lineTo(23, -12);
        ctx.lineTo(24, 4);
        ctx.quadraticCurveTo(0, 13, -24, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Highlight rock facet
        ctx.fillStyle = 'rgba(203, 213, 225, 0.45)';
        ctx.beginPath();
        ctx.moveTo(-8, -26);
        ctx.lineTo(3, -20);
        ctx.lineTo(12, -28);
        ctx.lineTo(18, -11);
        ctx.lineTo(0, -10);
        ctx.closePath();
        ctx.fill();

        // Sea moss patch
        ctx.fillStyle = '#15803D';
        ctx.beginPath();
        ctx.ellipse(-10, -8, 7, 4, 0.25, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 'reef': Striped Crimson & Cream Sea Hazard Buoy / Floating Barrel Reef
        const pulse = 1 + Math.sin(nowMs * 0.006 + o.seed) * 0.09;
        ctx.strokeStyle = 'rgba(254, 202, 202, 0.85)';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(0, 5, 24 * pulse, 12 * pulse, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.translate(0, waveBob * 1.3);
        ctx.rotate(Math.sin(nowMs * 0.004 + o.seed) * 0.14);

        // Striped conical buoy hull
        ctx.fillStyle = '#D92654';
        ctx.strokeStyle = '#2B1B12';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-19, 4);
        ctx.lineTo(-14, -24);
        ctx.quadraticCurveTo(0, -34, 14, -24);
        ctx.lineTo(19, 4);
        ctx.quadraticCurveTo(0, 12, -19, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Cream hazard stripe
        ctx.fillStyle = '#FFF9EE';
        ctx.beginPath();
        ctx.moveTo(-16, -8);
        ctx.quadraticCurveTo(0, -4, 16, -8);
        ctx.lineTo(14.5, -17);
        ctx.quadraticCurveTo(0, -13, -14.5, -17);
        ctx.closePath();
        ctx.fill();

        // Top warning beacon cap
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#2B1B12';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, -29, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    };

    // =========================================================================
    // COLLECTIBLES (Spinning Housemates Coins & Glowing Gold Stars)
    // =========================================================================
    const drawCollectible25D = (c: BangkaCollectible, nowMs: number) => {
      const phaseAnim = c.phase + nowMs * 0.004;
      const hoverZ = 20 + Math.sin(phaseAnim) * 8;
      const pShadow = project(c.x, c.y, 0);
      const pObj = project(c.x, c.y, hoverZ);
      if (!pShadow || !pObj) return;

      ctx.fillStyle = 'rgba(43, 27, 18, 0.24)';
      ctx.beginPath();
      ctx.ellipse(pShadow.x, pShadow.y, 12 * pShadow.s, 5.5 * pShadow.s, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(pObj.x, pObj.y);
      ctx.scale(pObj.s, pObj.s);

      if (c.type === 'star') {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.38)';
        ctx.beginPath();
        ctx.arc(0, 0, 24 + Math.sin(phaseAnim * 2) * 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#2B1B12';
        ctx.lineWidth = 3;
        drawStarPath(0, 0, 5, 18.5, 8.5);
        ctx.fill();
        ctx.stroke();
      } else {
        const stretch = 0.72 + Math.abs(Math.cos(phaseAnim * 0.9)) * 0.28;
        ctx.scale(stretch, 1);
        ctx.fillStyle = '#F59E0B';
        ctx.strokeStyle = '#2B1B12';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 14.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFBEB';
        ctx.beginPath();
        ctx.arc(-3.5, -3.5, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    // =========================================================================
    // FINISH LINE ARCH (Housemates Palawan Regatta Arch)
    // =========================================================================
    const drawFinishLineObject = (nowMs: number) => {
      const world = worldRef.current;
      if (world.subMode !== 'race') return;
      const cx = courseCenterX(BANGKA_COURSE_LENGTH, 0);
      const hw = courseHalfWidth(BANGKA_COURSE_LENGTH, 'race');
      const pL = project(cx - hw, BANGKA_COURSE_LENGTH, 0);
      const pR = project(cx + hw, BANGKA_COURSE_LENGTH, 0);
      const pTopL = project(cx - hw, BANGKA_COURSE_LENGTH, 152);
      const pTopR = project(cx + hw, BANGKA_COURSE_LENGTH, 152);
      if (!pL || !pR || !pTopL || !pTopR) return;

      const s = pL.s;
      const width = pR.x - pL.x;
      const sq = Math.max(6, width / 22);

      // Checkered water banner
      for (let row = 0; row < 2; row++) {
        const yBase = pL.y + row * (sq * 0.45);
        for (let c = 0; c < 22; c++) {
          ctx.fillStyle = (row + c) % 2 === 0 ? '#FFF9EE' : '#2B1B12';
          ctx.fillRect(pL.x + c * sq, yBase - sq * 0.45, sq + 0.5, sq * 0.48);
        }
      }

      // Twin bamboo-and-mahogany towers
      ctx.strokeStyle = '#2B1B12';
      ctx.lineWidth = Math.max(2, 3.2 * s);
      ctx.fillStyle = '#92400E';
      const poleW = Math.max(4, 15 * s);
      ctx.fillRect(pL.x - poleW / 2, pTopL.y, poleW, pL.y - pTopL.y);
      ctx.strokeRect(pL.x - poleW / 2, pTopL.y, poleW, pL.y - pTopL.y);
      ctx.fillRect(pR.x - poleW / 2, pTopR.y, poleW, pR.y - pTopR.y);
      ctx.strokeRect(pR.x - poleW / 2, pTopR.y, poleW, pR.y - pTopR.y);

      // Overhead fiesta bunting rope + fluttering triangles
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = Math.max(2, 5.5 * s);
      ctx.beginPath();
      ctx.moveTo(pTopL.x, pTopL.y + 8 * s);
      ctx.quadraticCurveTo((pTopL.x + pTopR.x) * 0.5, pTopL.y + 24 * s, pTopR.x, pTopR.y + 8 * s);
      ctx.stroke();

      const flagColors = ['#D92654', '#FACC15', '#0284C7', '#22C55E'];
      for (let i = 1; i < 12; i++) {
        const t = i / 12;
        const fx = pTopL.x + (pTopR.x - pTopL.x) * t;
        const sag = 4 * t * (1 - t) * 16 * s;
        const fy = pTopL.y + 8 * s + sag;
        const flutter = Math.sin(nowMs * 0.008 + i) * 3 * s;
        ctx.fillStyle = flagColors[i % flagColors.length];
        ctx.strokeStyle = '#2B1B12';
        ctx.lineWidth = Math.max(1, 1.5 * s);
        ctx.beginPath();
        ctx.moveTo(fx - 7 * s, fy);
        ctx.lineTo(fx + 7 * s, fy);
        ctx.lineTo(fx + flutter, fy + 16 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Housemates Finish Crest Banner
      const pBanner = project(cx, BANGKA_COURSE_LENGTH, 162);
      if (pBanner) {
        ctx.save();
        ctx.translate(pBanner.x, pBanner.y);
        ctx.scale(s * 0.95, s * 0.95);
        ctx.fillStyle = '#FFF9EE';
        ctx.strokeStyle = '#2B1B12';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(-84, -22, 168, 44, 16);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#D92654';
        ctx.font = '800 20px Fredoka, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('FINISH LINE!', 0, 1);
        ctx.restore();
      }
    };

    // =========================================================================
    // UPGRADED 2.5D PINOY BANGKA + REAL HOUSEMATE SPRITES SEATED INSIDE!
    // =========================================================================
    const drawBoat = (nowMs: number) => {
      const b = boatRef.current;
      const bobZ = Math.sin(b.bobPhase) * 3;
      const p = project(b.x, b.y, bobZ);
      if (!p) return;
      const s = p.s * 0.84;

      ctx.save();
      const oarSurgeY = -(b.leftOarAnim + b.rightOarAnim) * 2.4;
      ctx.translate(p.x, p.y + oarSurgeY * s);
      ctx.scale(s, s);
      const hullBank = b.angle * 0.38 + (b.leftOarAnim - b.rightOarAnim) * 0.06 + b.angVel * 0.035;
      ctx.rotate(hullBank);

      // Blink cleanly during invulnerability frames after losing a heart
      if (b.invulnTimer > 0 && Math.floor(nowMs / 85) % 2 === 0) {
        ctx.globalAlpha = 0.56;
      }

      // Waterline shadow + V-wake foam behind stern
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 46, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      const speed = Math.hypot(b.vx, b.vy);
      if (speed > 65) {
        const wakeAlpha = Math.min(0.65, (speed - 65) / 360);
        ctx.strokeStyle = `rgba(255, 255, 255, ${wakeAlpha})`;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-22, 22);
        ctx.lineTo(-42 - speed * 0.04, 46 + speed * 0.05);
        ctx.moveTo(22, 22);
        ctx.lineTo(42 + speed * 0.04, 46 + speed * 0.05);
        ctx.stroke();
      }

      // Blazing Turbo Sagwan aura
      if (b.boostTimer > 0) {
        const auraGrad = ctx.createRadialGradient(0, 10, 12, 0, 14, 62);
        auraGrad.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
        auraGrad.addColorStop(0.55, 'rgba(249, 115, 22, 0.45)');
        auraGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.ellipse(0, 14, 58, 36 + Math.sin(nowMs * 0.025) * 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 1. Bamboo Katig Outriggers (with bamboo node joints & rope lashings)
      ctx.strokeStyle = '#2B1B12';
      ctx.lineWidth = 3;
      const bambooGrad = ctx.createLinearGradient(-86, 0, -73, 0);
      bambooGrad.addColorStop(0, '#C28E56');
      bambooGrad.addColorStop(0.5, '#E9C89B');
      bambooGrad.addColorStop(1, '#A6723E');
      ctx.fillStyle = bambooGrad;
      ctx.beginPath();
      ctx.roundRect(-86, -20, 12, 56, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#DFB786';
      ctx.beginPath();
      ctx.roundRect(74, -20, 12, 56, 6);
      ctx.fill();
      ctx.stroke();

      // Bamboo joint rings on floats
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 2;
      [-8, 8, 22].forEach((jy) => {
        ctx.beginPath();
        ctx.moveTo(-85, jy);
        ctx.lineTo(-75, jy);
        ctx.moveTo(75, jy);
        ctx.lineTo(85, jy);
        ctx.stroke();
      });

      // Curved cross-arms (tarik)
      ctx.beginPath();
      ctx.moveTo(-80, -5);
      ctx.quadraticCurveTo(-55, -16, -30, -14);
      ctx.moveTo(-80, 18);
      ctx.quadraticCurveTo(-56, 8, -32, 4);
      ctx.moveTo(80, -5);
      ctx.quadraticCurveTo(55, -16, 30, -14);
      ctx.moveTo(80, 18);
      ctx.quadraticCurveTo(56, 8, 32, 4);
      ctx.lineWidth = 6.5;
      ctx.strokeStyle = '#2B1B12';
      ctx.stroke();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#E6C298';
      ctx.stroke();

      // Rope lashings at joints
      ctx.fillStyle = '#5C2709';
      [
        [-80, -5],
        [-80, 18],
        [80, -5],
        [80, 18],
      ].forEach(([lx, ly]) => {
        ctx.fillRect(lx - 4, ly - 3, 8, 6);
      });

      // 2. Animated Wooden Paddles (Sagwan)
      const leftDip = b.leftOarAnim;
      ctx.save();
      ctx.translate(-30, -14);
      ctx.rotate(-0.18 + leftDip * 0.74);
      ctx.fillStyle = '#92400E';
      ctx.strokeStyle = '#2B1B12';
      ctx.lineWidth = 2.8;
      ctx.fillRect(-54, -3, 54, 6);
      ctx.strokeRect(-54, -3, 54, 6);
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.roundRect(-68, -8.5, 19, 17, 5);
      ctx.fill();
      ctx.stroke();
      if (leftDip > 0.25) {
        ctx.strokeStyle = `rgba(255,255,255,${leftDip * 0.85})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(-60, 0, 14 * leftDip, 8 * leftDip, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      const rightDip = b.rightOarAnim;
      ctx.save();
      ctx.translate(30, -14);
      ctx.rotate(0.18 - rightDip * 0.74);
      ctx.fillStyle = '#92400E';
      ctx.strokeStyle = '#2B1B12';
      ctx.lineWidth = 2.8;
      ctx.fillRect(0, -3, 54, 6);
      ctx.strokeRect(0, -3, 54, 6);
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.roundRect(49, -8.5, 19, 17, 5);
      ctx.fill();
      ctx.stroke();
      if (rightDip > 0.25) {
        ctx.strokeStyle = `rgba(255,255,255,${rightDip * 0.85})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(60, 0, 14 * rightDip, 8 * rightDip, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // 3. Upgraded Wooden Bangka Bow & Deck Interior
      ctx.beginPath();
      ctx.moveTo(-27, -18);
      ctx.quadraticCurveTo(0, -60, 27, -18);
      ctx.lineTo(36, 4);
      ctx.lineTo(-36, 4);
      ctx.closePath();
      ctx.fillStyle = '#FFF9EE';
      ctx.fill();
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = '#D92654';
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#2B1B12';
      ctx.stroke();

      // Warm wooden interior cockpit planks
      ctx.beginPath();
      ctx.moveTo(-21, -17);
      ctx.quadraticCurveTo(0, -44, 21, -17);
      ctx.lineTo(28, 0);
      ctx.lineTo(-28, 0);
      ctx.closePath();
      ctx.fillStyle = '#D99B58';
      ctx.fill();
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Wooden seat bench plank
      ctx.fillStyle = '#B45309';
      ctx.strokeStyle = '#2B1B12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-27, -11, 54, 7, 3);
      ctx.fill();
      ctx.stroke();

      // Glossy gold bow emblem crest
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#2B1B12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -37, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 4. REAL HOUSEMATE BACK-VIEW SPRITES SEATED CLEANLY INSIDE THE BANGKA!
      const hr = rendererRef.current;
      const animT = nowMs * 0.001;
      const leftSeat = leftSeatRef.current;
      const rightSeat = rightSeatRef.current;

      if (hr) {
        // Clip cleanly at the top edge of the raised stern wall so legs tuck naturally inside the boat!
        ctx.save();
        ctx.beginPath();
        ctx.rect(-75, -105, 150, 102);
        ctx.clip();

        // LEFT SEAT ROWER (Partner in Single Player / Player 1 Host in Multiplayer)
        ctx.save();
        ctx.translate(-14.5, -17 + leftDip * 3.8);
        ctx.rotate(-leftDip * 0.12);
        hr.drawCastChibi(
          ctx,
          leftSeat.charId,
          0,
          0,
          'back',
          animT,
          leftDip > 0.1,
          0.66,
          leftSeat.skins[leftSeat.charId],
          false,
          leftSeat.customAvatar,
        );
        ctx.restore();

        // RIGHT SEAT ROWER (Jeo in Single Player / Player 2 in Multiplayer)
        ctx.save();
        ctx.translate(14.5, -17 + rightDip * 3.8);
        ctx.rotate(rightDip * 0.12);
        hr.drawCastChibi(
          ctx,
          rightSeat.charId,
          0,
          0,
          'back',
          animT + 0.5,
          rightDip > 0.1,
          0.66,
          rightSeat.skins[rightSeat.charId],
          false,
          rightSeat.customAvatar,
        );
        ctx.restore();

        ctx.restore();
      }

      // 5. Raised Painted Stern Wall (draws cleanly in front of rowers' waists!)
      ctx.beginPath();
      ctx.moveTo(-36, -4);
      ctx.quadraticCurveTo(0, -10, 36, -4);
      ctx.lineTo(31, 21);
      ctx.quadraticCurveTo(0, 28, -31, 21);
      ctx.closePath();
      ctx.fillStyle = '#FFF9EE';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#2B1B12';
      ctx.stroke();

      // Housemates Berry top trim stripe
      ctx.strokeStyle = '#D92654';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(-34, -3);
      ctx.quadraticCurveTo(0, -9, 34, -3);
      ctx.stroke();

      // Gold stern accent band
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.moveTo(-30, 19);
      ctx.quadraticCurveTo(0, 26, 30, 19);
      ctx.stroke();

      // Tiny stern emblem pill ("HM")
      ctx.fillStyle = '#2B1B12';
      ctx.beginPath();
      ctx.roundRect(-14, 3, 28, 13, 6);
      ctx.fill();
      ctx.fillStyle = '#FDE047';
      ctx.font = '800 8.5px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BANGKA', 0, 9.8);

      ctx.restore();
    };

    const drawParticles = () => {
      for (const p of particlesRef.current) {
        const pr = project(p.x, p.y, 4);
        if (!pr) continue;
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, Math.max(1.2, p.r * pr.s * (0.6 + alpha * 0.4)), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    const drawFloatTexts = () => {
      ctx.textAlign = 'center';
      for (const f of floatTextsRef.current) {
        const pr = project(f.x, f.y, 54 + (1 - f.life / f.maxLife) * 30);
        if (!pr) continue;
        const alpha = Math.max(0, f.life / f.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `800 ${Math.max(12, Math.round(f.size * Math.min(1.15, pr.s * 1.12)))}px Fredoka, sans-serif`;
        ctx.lineWidth = 4.2;
        ctx.strokeStyle = '#2B1B12';
        ctx.strokeText(f.text, pr.x, pr.y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, pr.x, pr.y);
        ctx.restore();
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - lastFrame) / 1000);
      lastFrame = now;

      const online = onlineSessionRef.current;
      const world = worldRef.current;
      const boat = boatRef.current;
      const seedOffset = world.subMode === 'race' ? 0 : world.seed;

      if (online) {
        // Smooth client-side interpolation toward 25Hz authoritative server state
        const st = online.state;
        const lerp = Math.min(1, dt * 15);
        boat.x += (st.x - boat.x) * lerp;
        boat.y += (st.y - boat.y) * lerp;
        boat.vx = st.vx;
        boat.vy = st.vy;
        boat.angle += (st.angle - boat.angle) * lerp;
        boat.angVel = st.angVel;
        boat.leftOarAnim = st.leftOarAnim;
        boat.rightOarAnim = st.rightOarAnim;
        boat.hitFlash = st.hitFlash;
        boat.invulnTimer = st.invulnTimer;
        boat.lives = st.lives;
        boat.maxLives = st.maxLives;
        boat.stamina = st.stamina;
        boat.boostTimer = st.boostTimer;
        boat.score = st.score;
        boat.coins = st.coins;
        boat.syncCount = st.syncCount;
        boat.elapsedTime = st.elapsedTime;
        boat.distanceMeters = st.distanceMeters;
        boat.bobPhase += dt * 3.8;

        if (st.phase === 'playing') {
          const speed = Math.hypot(boat.vx, boat.vy);
          if (speed > 95 && Math.random() < 0.45) {
            particlesRef.current.push({
              x: boat.x - Math.sin(boat.angle) * 24 + (Math.random() - 0.5) * 18,
              y: boat.y - Math.cos(boat.angle) * 24,
              vx: (Math.random() - 0.5) * 20,
              vy: -24,
              r: 3 + Math.random() * 3.5,
              color: 'rgba(255,255,255,0.62)',
              life: 0.36,
              maxLife: 0.36,
            });
          }
          if (boat.boostTimer > 0 && Math.random() < 0.6) {
            spawnSplash(
              boat.x + (Math.random() - 0.5) * 20,
              boat.y - 26,
              1,
              Math.random() < 0.5 ? '#FDE047' : '#7DD3FC',
              65,
            );
          }
        }
      } else if (phaseRef.current === 'playing') {
        const events = stepBangkaPhysics(
          boat,
          world,
          collectedRef.current,
          smashedRef.current,
          dt,
        );
        if (events.length > 0) {
          handleSimEvents(events, world.subMode);
        }

        const forwardVel = boat.vx * Math.sin(boat.angle) + boat.vy * Math.cos(boat.angle);
        if (forwardVel > 95 && Math.random() < 0.5) {
          particlesRef.current.push({
            x: boat.x - Math.sin(boat.angle) * 24 + (Math.random() - 0.5) * 18,
            y: boat.y - Math.cos(boat.angle) * 24,
            vx: (Math.random() - 0.5) * 20,
            vy: -24,
            r: 3 + Math.random() * 3.5,
            color: 'rgba(255,255,255,0.62)',
            life: 0.38,
            maxLife: 0.38,
          });
        }
        if (boat.boostTimer > 0 && Math.random() < 0.65) {
          spawnSplash(
            boat.x + (Math.random() - 0.5) * 20,
            boat.y - 26,
            1,
            Math.random() < 0.5 ? '#FDE047' : '#7DD3FC',
            65,
          );
        }

        // Throttle React HUD updates to ~20Hz for ultra-smooth 60fps canvas
        hudAccum += dt;
        if (hudAccum >= 0.05) {
          hudAccum = 0;
          setHud({
            score: boat.score,
            coins: boat.coins,
            elapsedTime: boat.elapsedTime,
            distanceMeters: boat.distanceMeters,
            progressPct:
              world.subMode === 'race'
                ? Math.max(0, Math.min(100, (boat.y / BANGKA_COURSE_LENGTH) * 100))
                : Math.min(100, ((boat.distanceMeters % 500) / 500) * 100),
            stamina: boat.stamina,
            boostTimer: boat.boostTimer,
            lives: boat.lives,
            maxLives: boat.maxLives,
            syncCount: boat.syncCount,
            hitPulse: boat.hitFlash,
          });
        }
      } else {
        // Gentle idle bob on briefing/end screen
        boat.bobPhase += dt * 3.2;
        for (const s of waveLinesRef.current) {
          s.y -= s.speed * dt * 0.4;
          if (s.y < -120) s.y += 1800;
        }
      }

      // Decay screen shake & damage vignette
      if (screenShakeRef.current > 0) {
        screenShakeRef.current = Math.max(0, screenShakeRef.current - dt * 20);
      }
      if (damageVignetteRef.current > 0) {
        damageVignetteRef.current = Math.max(0, damageVignetteRef.current - dt * 2.2);
      }

      // Update particles & floating texts
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const pt = particlesRef.current[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) particlesRef.current.splice(i, 1);
      }
      for (let i = floatTextsRef.current.length - 1; i >= 0; i--) {
        const ft = floatTextsRef.current[i];
        ft.y += 62 * dt;
        ft.life -= dt;
        if (ft.life <= 0) floatTextsRef.current.splice(i, 1);
      }

      // Smooth camera tracking
      const cam = cameraRef.current;
      const targetCamX = boat.x * 0.72 + courseCenterX(boat.y + 150, seedOffset) * 0.28;
      const targetCamY = boat.y + Math.min(H * 0.24, 175);
      cam.x += (targetCamX - cam.x) * Math.min(1, dt * 5.6);
      cam.y += (targetCamY - cam.y) * Math.min(1, dt * 7.8);

      // Render 2.5D scene
      ctx.save();
      if (screenShakeRef.current > 0) {
        ctx.translate(
          (Math.random() - 0.5) * screenShakeRef.current * 2,
          (Math.random() - 0.5) * screenShakeRef.current * 2,
        );
      }

      drawSkyAndSea(now);

      const nearY = cam.y - 140 - camDistRef.current + 50;
      const farY = cam.y + 1850;
      const drawList: Array<{ y: number; fn: () => void }> = [];

      if (
        world.subMode === 'race' &&
        BANGKA_COURSE_LENGTH >= nearY &&
        BANGKA_COURSE_LENGTH <= farY
      ) {
        drawList.push({ y: BANGKA_COURSE_LENGTH, fn: () => drawFinishLineObject(now) });
      }

      const visibleChunks = world.getChunksInRange(nearY - 220, farY + 220);
      for (const chunk of visibleChunks) {
        for (const m of chunk.mountains) {
          if (m.y >= nearY - 180 && m.y <= farY + 180) {
            drawList.push({ y: m.y, fn: () => drawKarstMountain(m, now) });
          }
        }
        for (const o of chunk.obstacles) {
          if (!smashedRef.current.has(o.id) && o.y >= nearY && o.y <= farY) {
            drawList.push({ y: o.y, fn: () => drawObstacle25D(o, now) });
          }
        }
        for (const c of chunk.collectibles) {
          if (!collectedRef.current.has(c.id) && c.y >= nearY && c.y <= farY) {
            drawList.push({ y: c.y, fn: () => drawCollectible25D(c, now) });
          }
        }
      }

      drawList.push({ y: boat.y, fn: () => drawBoat(now) });
      drawList.sort((a, b) => b.y - a.y);
      for (const item of drawList) item.fn();

      drawParticles();
      drawFloatTexts();
      ctx.restore();

      // Crisp red vignette flash on losing a life
      if (damageVignetteRef.current > 0.01) {
        const vg = ctx.createRadialGradient(
          W * 0.5,
          H * 0.5,
          Math.min(W, H) * 0.28,
          W * 0.5,
          H * 0.5,
          Math.max(W, H) * 0.72,
        );
        vg.addColorStop(0, 'rgba(220, 38, 38, 0)');
        vg.addColorStop(1, `rgba(220, 38, 38, ${damageVignetteRef.current * 0.45})`);
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, W, H);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [handleSimEvents, spawnSplash]);

  const toggleMute = () => {
    const next = !muted;
    audioRef.current.muted = next;
    setMuted(next);
  };

  const boostReady = hud.stamina >= 100 && hud.boostTimer <= 0;
  const onlineCountdown =
    onlineSession && onlineSession.state.phase === 'countdown'
      ? Math.max(1, Math.ceil(onlineSession.state.countdownSec))
      : 0;
  const onlineEnded = onlineSession?.state.phase === 'ended';
  const showResults = onlineEnded || (!isOnline && (phase === 'won' || phase === 'lost'));
  const didWin = onlineSession ? onlineSession.state.outcome === 'won' : phase === 'won';

  // Partner rowing pulse indicator in 2-player online co-op
  const partnerRecentlyRowed = Boolean(
    onlineSession &&
    myOnlineSide &&
    Date.now() -
    (myOnlineSide === 'left'
      ? onlineSession.state.right.lastRowAt
      : onlineSession.state.left.lastRowAt) <
    320,
  );

  return (
    <div className="fixed inset-0 z-50 bg-[#0369A1] overflow-hidden select-none touch-none">
      <canvas ref={canvasRef} className="block w-full h-full" />

      {/* ================================================================ */}
      {/* TOP & BOTTOM HUD — Adapted to The Housemates Cream/Ink Theme     */}
      {/* ================================================================ */}
      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-2.5 sm:p-3.5">
        {/* TOP BAR */}
        <div className="flex items-start justify-between gap-2">
          {/* Left: Score + Coins */}
          <div className="flex flex-col gap-1.5 min-w-[104px] sm:min-w-[132px]">
            <div className="bg-[#FFF9EE]/95 border-[2.5px] border-[#2B1B12] rounded-2xl shadow-[0_3px_0_#2B1B12] px-2.5 py-1.5 flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#FDE047] to-[#F59E0B] border-2 border-[#2B1B12] flex items-center justify-center shrink-0">
                <Trophy className="w-3.5 h-3.5 text-[#2B1B12]" />
              </div>
              <div className="min-w-0">
                <div className="text-[9px] font-extrabold uppercase tracking-wider text-[#B45309] leading-none">
                  Score
                </div>
                <div className="font-display text-base sm:text-lg font-bold text-[#2B1B12] leading-tight tabular-nums">
                  {hud.score.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="bg-[#FFF9EE]/95 border-2 border-[#2B1B12] rounded-xl shadow-[0_2px_0_#2B1B12] px-2 py-0.5 inline-flex items-center gap-1 text-xs font-extrabold text-[#2B1B12]">
                <GameCoinIcon size="xs" />
                <span className="tabular-nums">×{hud.coins}</span>
              </div>
              {isOnline && (
                <div className="bg-[#2B1B12] border-2 border-[#FFF9EE]/80 rounded-xl px-2 py-0.5 inline-flex items-center gap-1 text-[10px] font-extrabold text-[#FDE047]">
                  <Users className="w-3 h-3" />
                  <span>CO-OP</span>
                </div>
              )}
            </div>
          </div>

          {/* Center: Finish Line Progress OR Infinite Distance + Timer */}
          <div className="flex-1 max-w-[340px] min-w-[116px] flex flex-col items-center gap-1.5 mx-auto">
            {activeSubMode === 'race' ? (
              <div className="relative w-full h-4 sm:h-[18px] bg-[#F6E8CC] border-[2.5px] border-[#2B1B12] rounded-full shadow-[0_3px_0_#2B1B12]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#FACC15] via-[#F59E0B] to-[#D92654] transition-[width] duration-75"
                  style={{ width: `${hud.progressPct}%` }}
                />
                <div
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-[#FFF9EE] border-2 border-[#2B1B12] shadow-sm flex items-center justify-center transition-[left] duration-75"
                  style={{ left: `${hud.progressPct}%` }}
                >
                  <Anchor className="w-3 h-3 text-[#D92654]" />
                </div>
                <div className="absolute -right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#2B1B12] text-[#FDE047] border-2 border-[#FFF9EE] flex items-center justify-center">
                  <Flag className="w-3 h-3" />
                </div>
              </div>
            ) : (
              <div className="bg-[#FFF9EE]/95 border-[2.5px] border-[#2B1B12] rounded-2xl shadow-[0_3px_0_#2B1B12] px-3 py-1 flex items-center gap-2">
                <InfinityIcon className="w-4 h-4 text-[#D92654] shrink-0" />
                <span className="font-display text-sm sm:text-base font-bold text-[#2B1B12] tabular-nums">
                  {hud.distanceMeters.toLocaleString()}m
                </span>
                <span className="hidden sm:inline text-[10px] font-extrabold uppercase tracking-wider text-[#9A4B16] bg-[#FEF3C7] border border-[#2B1B12]/25 rounded-md px-1.5 py-0.5">
                  Goal 1,000m
                </span>
              </div>
            )}

            <div className="bg-[#FFF9EE]/95 border-2 border-[#2B1B12] rounded-xl shadow-[0_2px_0_#2B1B12] px-2.5 py-0.5 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#2B1B12] tabular-nums">
              <Timer className="w-3.5 h-3.5 text-[#D92654]" />
              <span>{formatRaceTime(hud.elapsedTime)}</span>
            </div>
          </div>

          {/* Right: 3 LIVES HEARTS + Audio/Restart/Exit Actions */}
          <div className="flex flex-col items-end gap-1.5">
            <div className="flex items-center gap-1.5 pointer-events-auto">
              {/* 3 Lives Hearts Pill */}
              <div
                className={`bg-[#FFF9EE]/95 border-[2.5px] border-[#2B1B12] rounded-2xl shadow-[0_3px_0_#2B1B12] px-2.5 py-1.5 flex items-center gap-1 transition-transform ${hud.hitPulse > 0.2 ? 'scale-110 bg-[#FFE4EC]' : ''
                  }`}
                title="Boat Hull Lives (3 Hits = Sunk!)"
              >
                {Array.from({ length: hud.maxLives }).map((_, i) => {
                  const alive = i < hud.lives;
                  return (
                    <Heart
                      key={i}
                      className={`w-4 h-4 sm:w-5 sm:h-5 transition-all ${alive
                        ? 'text-[#D92654] fill-[#D92654] drop-shadow-[0_1px_0_#2B1B12]'
                        : 'text-[#2B1B12]/25 fill-[#2B1B12]/10 scale-90'
                        }`}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                onClick={toggleMute}
                aria-label="Toggle Sound"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#FFF9EE] hover:bg-[#F3E5CA] border-[2.5px] border-[#2B1B12] shadow-[0_3px_0_#2B1B12] active:translate-y-0.5 flex items-center justify-center text-[#2B1B12] cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              {!isOnline && (
                <button
                  type="button"
                  onClick={() => {
                    audioRef.current.ensure();
                    resetSinglePlayer(activeSubMode, true);
                  }}
                  aria-label="Restart"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#FFF9EE] hover:bg-[#F3E5CA] border-[2.5px] border-[#2B1B12] shadow-[0_3px_0_#2B1B12] active:translate-y-0.5 flex items-center justify-center text-[#2B1B12] cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Exit Trip to Palawan"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#FFE4EC] hover:bg-[#FECDD3] border-[2.5px] border-[#2B1B12] shadow-[0_3px_0_#2B1B12] active:translate-y-0.5 flex items-center justify-center text-[#D92654] cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

            {/* Compact Crew Badge */}
            <div className="hidden sm:flex items-center gap-1.5 bg-[#FFF9EE]/90 border-2 border-[#2B1B12] rounded-xl px-2 py-0.5 text-[10px] font-extrabold text-[#5A4030]">
              <span>L: {leftSeatInfo.name}</span>
              <span className="text-[#D92654]">•</span>
              <span>R: {rightSeatInfo.name}</span>
            </div>
          </div>
        </div>

        {/* CENTER-RIGHT STAMINA BAR — Clean vertical gauge, NO background box & NO text */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed right-3 sm:right-4 top-1/2 -translate-y-1/2 z-10 flex flex-col items-center"
        >
          <div
            className={`w-3.5 sm:w-4 h-32 sm:h-40 rounded-full border-[2.5px] border-[#2B1B12] bg-[#2B1B12]/35 overflow-hidden p-[2px] flex flex-col justify-end transition-shadow ${boostReady
              ? 'shadow-[0_0_14px_rgba(250,204,21,0.95)] ring-2 ring-[#FDE047]'
              : hud.boostTimer > 0
                ? 'shadow-[0_0_16px_rgba(217,38,84,0.95)] ring-2 ring-[#D92654]'
                : 'shadow-[0_2px_0_rgba(43,27,18,0.45)]'
              }`}
          >
            <div
              className={`w-full rounded-full transition-[height] duration-75 ${hud.boostTimer > 0
                ? 'bg-gradient-to-t from-[#D92654] via-[#F97316] to-[#FDE047]'
                : 'bg-gradient-to-t from-[#F59E0B] via-[#FACC15] to-[#FEF08A]'
                }`}
              style={{
                height: `${hud.boostTimer > 0
                  ? Math.min(100, Math.max(0, (hud.boostTimer / 5.0) * 100))
                  : Math.min(100, Math.max(0, hud.stamina))
                  }%`,
              }}
            />
          </div>
        </div>

        {/* BOTTOM CONTROLS: LEFT OAR (Bottom-Left) & BOOST + RIGHT OAR (Bottom-Right) */}
        <div className="flex items-end justify-between w-full px-0.5 pb-1 sm:px-2 sm:pb-1.5">
          {/* BOTTOM-LEFT: Left Oar (Single Player & Online Left Player) OR Partner Indicator */}
          <div className="pointer-events-auto">
            {isOnline && myOnlineSide === 'right' ? (
              <div
                className={`px-3 py-2.5 rounded-2xl border-[2.5px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] text-center transition-all ${partnerRecentlyRowed
                  ? 'bg-[#FEF08A] scale-105'
                  : 'bg-[#FFF9EE]/95'
                  }`}
              >
                <div className="text-[9px] font-extrabold uppercase tracking-wider text-[#6E513E]">
                  Partner (Left)
                </div>
                <div className="font-display text-xs font-bold text-[#2B1B12] max-w-[86px] truncate">
                  {leftSeatInfo.name}
                </div>
                <div className="text-[10px] font-extrabold text-[#D92654]">
                  {partnerRecentlyRowed ? 'ROWED!' : 'Sync Ready'}
                </div>
              </div>
            ) : (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  startButtonHold('left');
                }}
                onPointerUp={() => stopButtonHold('left')}
                onPointerLeave={() => stopButtonHold('left')}
                onPointerCancel={() => stopButtonHold('left')}
                aria-label="Row Left Oar (Q or Left Arrow)"
                className={`w-[80px] h-[80px] sm:w-[92px] sm:h-[88px] rounded-2xl border-[3px] border-[#2B1B12] flex flex-col items-center justify-center gap-0.5 font-display text-[#2B1B12] cursor-pointer transition-transform ${leftBtnFlash
                  ? 'translate-y-1 shadow-[0_1px_0_#2B1B12] bg-gradient-to-b from-[#FDE047] to-[#F59E0B]'
                  : 'shadow-[0_5px_0_#2B1B12] bg-gradient-to-b from-[#FFF9EE] to-[#F6E8CC] hover:bg-[#FEF3C7]'
                  }`}
              >
                <span className="text-[10px] font-extrabold bg-[#2B1B12] text-[#FFF9EE] px-1.5 py-0.5 rounded-md leading-none">
                  Q / ←
                </span>
                <span className="text-xs sm:text-sm font-bold leading-tight">LEFT ROW</span>
                <span className="text-[9px] font-bold text-[#6E513E] leading-none">↪ steer R</span>
              </button>
            )}
          </div>

          {/* BOTTOM-RIGHT STACK: 1-Click 5s BOOST directly above RIGHT ROW */}
          <div className="flex flex-col items-end gap-2 pointer-events-auto">
            {/* 1-CLICK 5-SECOND BOOST BUTTON */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                triggerBoost();
              }}
              disabled={!boostReady && hud.boostTimer <= 0}
              aria-label="Turbo Boost (5 seconds, Space)"
              className={`w-[64px] h-[64px] sm:w-[70px] sm:h-[70px] rounded-full border-[3px] border-[#2B1B12] flex flex-col items-center justify-center font-display transition-all ${hud.boostTimer > 0
                ? 'bg-gradient-to-b from-[#D92654] to-[#9F1239] text-[#FFF9EE] shadow-[0_3px_0_#2B1B12] scale-105'
                : boostReady
                  ? 'bg-gradient-to-b from-[#FDE047] via-[#F59E0B] to-[#D92654] text-white shadow-[0_5px_0_#2B1B12] active:translate-y-1 active:shadow-[0_1px_0_#2B1B12] scale-105 animate-pulse cursor-pointer'
                  : 'bg-[#FFF9EE]/85 text-[#8C6A4A] shadow-[0_3px_0_#2B1B12] opacity-80 cursor-default'
                }`}
            >
              <Zap
                className={`w-4 h-4 sm:w-5 sm:h-5 ${boostReady || hud.boostTimer > 0 ? 'fill-current' : ''
                  }`}
              />
              <span className="text-[10px] sm:text-[11px] font-bold leading-none mt-0.5 tabular-nums">
                {hud.boostTimer > 0
                  ? `${hud.boostTimer.toFixed(1)}s`
                  : boostReady
                    ? 'BOOST!'
                    : 'BOOST'}
              </span>
            </button>

            {/* RIGHT OAR BUTTON (Bottom-Right) OR Partner Indicator */}
            {isOnline && myOnlineSide === 'left' ? (
              <div
                className={`px-3 py-2.5 rounded-2xl border-[2.5px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] text-center transition-all ${partnerRecentlyRowed
                  ? 'bg-[#FEF08A] scale-105'
                  : 'bg-[#FFF9EE]/95'
                  }`}
              >
                <div className="text-[9px] font-extrabold uppercase tracking-wider text-[#6E513E]">
                  Partner (Right)
                </div>
                <div className="font-display text-xs font-bold text-[#2B1B12] max-w-[86px] truncate">
                  {rightSeatInfo.name}
                </div>
                <div className="text-[10px] font-extrabold text-[#D92654]">
                  {partnerRecentlyRowed ? 'ROWED!' : 'Sync Ready'}
                </div>
              </div>
            ) : (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  startButtonHold('right');
                }}
                onPointerUp={() => stopButtonHold('right')}
                onPointerLeave={() => stopButtonHold('right')}
                onPointerCancel={() => stopButtonHold('right')}
                aria-label="Row Right Oar (E or Right Arrow)"
                className={`w-[80px] h-[80px] sm:w-[92px] sm:h-[88px] rounded-2xl border-[3px] border-[#2B1B12] flex flex-col items-center justify-center gap-0.5 font-display text-[#2B1B12] cursor-pointer transition-transform ${rightBtnFlash
                  ? 'translate-y-1 shadow-[0_1px_0_#2B1B12] bg-gradient-to-b from-[#FDE047] to-[#F59E0B]'
                  : 'shadow-[0_5px_0_#2B1B12] bg-gradient-to-b from-[#FFF9EE] to-[#F6E8CC] hover:bg-[#FEF3C7]'
                  }`}
              >
                <span className="text-[10px] font-extrabold bg-[#2B1B12] text-[#FFF9EE] px-1.5 py-0.5 rounded-md leading-none">
                  E / →
                </span>
                <span className="text-xs sm:text-sm font-bold leading-tight">RIGHT ROW</span>
                <span className="text-[9px] font-bold text-[#6E513E] leading-none">↩ steer L</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ================================================================ */}
      {/* ONLINE CO-OP 3-2-1 COUNTDOWN OVERLAY                             */}
      {/* ================================================================ */}
      {onlineCountdown > 0 && onlineSession && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#2B1B12]/35 backdrop-blur-[2px] p-4">
          <div className="bg-[#FFF9EE] border-[3.5px] border-[#2B1B12] rounded-3xl shadow-[0_8px_0_#2B1B12] px-7 py-5 text-center max-w-sm w-full">
            <div className="text-xs font-extrabold uppercase tracking-widest text-[#D92654] mb-1">
              2P Co-op Trip to Palawan • Room {onlineSession.roomCode}
            </div>
            <div className="font-display text-6xl font-bold text-[#2B1B12] leading-none my-1">
              {onlineCountdown}
            </div>
            <p className="text-xs sm:text-sm font-extrabold text-[#5A4030] mt-2">
              {myOnlineSide === 'left'
                ? 'You are LEFT OAR (Q / ←)! Hold or tap to steer & sync!'
                : 'You are RIGHT OAR (E / →)! Hold or tap to steer & sync!'}
            </p>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* SINGLE PLAYER BRIEFING OVERLAY (The Housemates Theme)            */}
      {/* ================================================================ */}
      {!isOnline && phase === 'briefing' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#2B1B12]/50 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
          <div className="bg-[#FFF9EE] border-[3.5px] border-[#2B1B12] rounded-3xl shadow-[0_10px_0_#2B1B12] max-w-[460px] w-full p-4 sm:p-5 text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF3C7] border-2 border-[#2B1B12] text-[11px] font-extrabold uppercase tracking-wider text-[#B45309] mb-2">
              <Compass className="w-3.5 h-3.5" />
              <span>Palawan Boat Race</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#2B1B12] leading-tight">
              Trip to Palawan
            </h1>

            {/* Crew Preview: Partner (Left Seat) + Jeo (Right Seat) */}
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-[#F6E8CC] border-2 border-[#2B1B12] p-2 flex items-center gap-2 text-left">
                <CastAvatar
                  characterId={leftSeatInfo.charId}
                  equippedSkins={leftSeatInfo.skins}
                  customAvatar={leftSeatInfo.customAvatar}
                  customCharacters={customCharacters}
                  className="w-11 h-11 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-[9px] font-extrabold uppercase tracking-wider text-[#9A4B16]">
                    Left Seat • Partner
                  </div>
                  <div className="font-display text-sm font-bold text-[#2B1B12] truncate">
                    {leftSeatInfo.name}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-[#F6E8CC] border-2 border-[#2B1B12] p-2 flex items-center gap-2 text-left">
                <CastAvatar
                  characterId="jeo"
                  equippedSkins={equippedSkins}
                  className="w-11 h-11 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-[9px] font-extrabold uppercase tracking-wider text-[#D92654]">
                    Right Seat • Main
                  </div>
                  <div className="font-display text-sm font-bold text-[#2B1B12] truncate">
                    Jeo
                  </div>
                </div>
              </div>
            </div>

            {/* Mode Switcher */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => resetSinglePlayer('race', false)}
                className={`py-2 px-2.5 rounded-xl border-2 border-[#2B1B12] font-display text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${activeSubMode === 'race'
                  ? 'bg-[#D92654] text-white shadow-[0_3px_0_#2B1B12]'
                  : 'bg-[#FFFDF8] text-[#2B1B12] hover:bg-[#FEF3C7]'
                  }`}
              >
                <Flag className="w-3.5 h-3.5 shrink-0" />
                <span>Finish Line</span>
              </button>
              <button
                type="button"
                onClick={() => resetSinglePlayer('infinite', false)}
                className={`py-2 px-2.5 rounded-xl border-2 border-[#2B1B12] font-display text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${activeSubMode === 'infinite'
                  ? 'bg-[#2B1B12] text-[#FDE047] shadow-[0_3px_0_#D92654]'
                  : 'bg-[#FFFDF8] text-[#2B1B12] hover:bg-[#FEF3C7]'
                  }`}
              >
                <InfinityIcon className="w-3.5 h-3.5 shrink-0" />
                <span>Infinite Sea</span>
              </button>
            </div>

            {/* Compact Controls & 3 Lives Info */}
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-bold text-[#2B1B12]">
              <div className="rounded-xl bg-[#FEF9C3] border-2 border-[#2B1B12] p-2">
                <span className="inline-block bg-[#2B1B12] text-[#FFF9EE] px-2 py-0.5 rounded-md text-[11px] font-extrabold mb-1">
                  Q / ←
                </span>
                <div className="leading-snug">Left Row (turns Right)</div>
              </div>
              <div className="rounded-xl bg-[#FEF9C3] border-2 border-[#2B1B12] p-2">
                <span className="inline-block bg-[#2B1B12] text-[#FFF9EE] px-2 py-0.5 rounded-md text-[11px] font-extrabold mb-1">
                  E / →
                </span>
                <div className="leading-snug">Right Row (turns Left)</div>
              </div>
            </div>

            <div className="mt-2.5 rounded-xl bg-[#FFE4EC] border-2 border-[#D92654]/40 px-3 py-2 text-[11.5px] font-bold text-[#7F1D1D] flex items-center justify-center gap-2">
              <Heart className="w-4 h-4 text-[#D92654] fill-[#D92654] shrink-0" />
              <span>
                You have <strong>3 Lives</strong>! Dodge rocks, logs &amp; cliffs — 3 crashes sink the boat. Tap <strong>BOOST</strong> when full for 5s Turbo!
              </span>
            </div>

            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-2xl bg-[#F6E8CC] hover:bg-[#EED9B3] border-[2.5px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] font-display text-sm font-bold text-[#2B1B12] cursor-pointer shrink-0"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  audioRef.current.ensure();
                  resetSinglePlayer(activeSubMode, true);
                }}
                className="flex-1 py-2.5 px-4 rounded-2xl bg-gradient-to-b from-[#FDE047] to-[#F59E0B] hover:brightness-105 border-[3px] border-[#2B1B12] shadow-[0_5px_0_#2B1B12] active:translate-y-0.5 font-display text-base sm:text-lg font-bold text-[#2B1B12] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-[#2B1B12]" />
                <span>START RACE</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* RESULTS MODAL (FINISH LINE WIN OR 0-LIVES CAPSIZED LOSS)         */}
      {/* ================================================================ */}
      {showResults && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#2B1B12]/55 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
          <div className="bg-[#FFF9EE] border-[3.5px] border-[#2B1B12] rounded-3xl shadow-[0_10px_0_#2B1B12] max-w-[440px] w-full p-5 text-center">
            {isNewBest && (
              <div className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-[#FEF3C7] border-2 border-[#2B1B12] text-[#9A4B16] text-xs font-extrabold mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{activeSubMode === 'race' ? 'NEW BEST TIME!' : 'NEW BEST DISTANCE!'}</span>
              </div>
            )}

            <h2
              className={`font-display text-2xl sm:text-3xl font-bold leading-tight ${didWin ? 'text-[#059669]' : 'text-[#D92654]'
                }`}
            >
              {didWin
                ? activeSubMode === 'race'
                  ? 'FINISH LINE!'
                  : 'PALAWAN LEGEND!'
                : 'BOAT SUNK!'}
            </h2>
            <p className="text-xs sm:text-sm font-bold text-[#5A4030] mt-1">
              {didWin
                ? `${leftSeatInfo.name} & ${rightSeatInfo.name} conquered the Palawan sea!`
                : '3 crashes drained all hearts! Try carving wider around rocks & cliffs.'}
            </p>

            {/* Crew Portraits */}
            <div className="mt-3 flex items-center justify-center gap-3">
              <div className="flex items-center gap-1.5 bg-[#F6E8CC] border-2 border-[#2B1B12] rounded-xl px-2.5 py-1.5">
                <CastAvatar
                  characterId={leftSeatInfo.charId}
                  equippedSkins={leftSeatInfo.skins}
                  customAvatar={leftSeatInfo.customAvatar}
                  customCharacters={customCharacters}
                  className="w-8 h-8"
                />
                <span className="text-xs font-extrabold text-[#2B1B12] max-w-[85px] truncate">
                  {leftSeatInfo.name}
                </span>
              </div>
              <div className="flex items-center gap-1.5 bg-[#F6E8CC] border-2 border-[#2B1B12] rounded-xl px-2.5 py-1.5">
                <CastAvatar
                  characterId={rightSeatInfo.charId}
                  equippedSkins={rightSeatInfo.skins}
                  customAvatar={rightSeatInfo.customAvatar}
                  customCharacters={customCharacters}
                  className="w-8 h-8"
                />
                <span className="text-xs font-extrabold text-[#2B1B12] max-w-[85px] truncate">
                  {rightSeatInfo.name}
                </span>
              </div>
            </div>

            {/* Stats Grid */}
            <div className="mt-3.5 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-[#F6E8CC] border-2 border-[#2B1B12] p-2.5">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6E513E]">
                  {activeSubMode === 'race' ? 'Time' : 'Distance'}
                </div>
                <div className="font-display text-lg font-bold text-[#2B1B12] tabular-nums">
                  {activeSubMode === 'race'
                    ? formatRaceTime(hud.elapsedTime)
                    : `${hud.distanceMeters.toLocaleString()}m`}
                </div>
              </div>
              <div className="rounded-xl bg-[#F6E8CC] border-2 border-[#2B1B12] p-2.5">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6E513E]">
                  Score
                </div>
                <div className="font-display text-lg font-bold text-[#2B1B12] tabular-nums">
                  {hud.score.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl bg-[#F6E8CC] border-2 border-[#2B1B12] p-2.5">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6E513E]">
                  Sync Strokes
                </div>
                <div className="font-display text-lg font-bold text-[#0284C7] tabular-nums">
                  {hud.syncCount}
                </div>
              </div>
              <div className="rounded-xl bg-[#F6E8CC] border-2 border-[#2B1B12] p-2.5">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6E513E]">
                  {isOnline ? 'Sea Coins' : 'Reward'}
                </div>
                <div className="font-display text-lg font-bold text-[#B45309] inline-flex items-center justify-center gap-1 tabular-nums">
                  <GameCoinIcon size="sm" />
                  <span>+{isOnline ? hud.coins : finalRewardCoins}</span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {onlineSession ? (
                <>
                  {onlineSession.isHost ? (
                    <>
                      <button
                        type="button"
                        onClick={onlineSession.onStartRematch}
                        className="flex-1 min-w-[130px] py-2.5 px-4 rounded-2xl bg-gradient-to-b from-[#FDE047] to-[#F59E0B] border-[2.5px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] font-display text-sm sm:text-base font-bold text-[#2B1B12] cursor-pointer"
                      >
                        Play Again
                      </button>
                      <button
                        type="button"
                        onClick={onlineSession.onReturnToLobby}
                        className="py-2.5 px-4 rounded-2xl bg-[#FFFDF8] hover:bg-[#FEF3C7] border-[2.5px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] font-display text-sm font-bold text-[#2B1B12] cursor-pointer"
                      >
                        Lobby
                      </button>
                    </>
                  ) : (
                    <div className="w-full text-xs font-extrabold text-[#6E513E] mb-1">
                      Waiting for Host to play again or return to lobby...
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    className="py-2.5 px-4 rounded-2xl bg-[#FFE4EC] hover:bg-[#FECDD3] border-[2.5px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] font-display text-sm font-bold text-[#D92654] cursor-pointer"
                  >
                    Leave
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-2xl bg-[#F6E8CC] hover:bg-[#EED9B3] border-[2.5px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] font-display text-sm font-bold text-[#2B1B12] cursor-pointer"
                  >
                    Menu
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioRef.current.ensure();
                      resetSinglePlayer(activeSubMode, true);
                    }}
                    className="flex-1 py-2.5 px-4 rounded-2xl bg-gradient-to-b from-[#FDE047] to-[#F59E0B] hover:brightness-105 border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] font-display text-base font-bold text-[#2B1B12] cursor-pointer"
                  >
                    PLAY AGAIN
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
