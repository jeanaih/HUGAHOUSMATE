import { ChevronLeft, ChevronRight, Crown, RotateCcw, Trophy, Users, Wifi, X, Zap } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { applyEquippedSkinToProfile, HOUSEMATE_PROFILES, NPC_PROFILES } from '../game/config';
import { SHOP_HOUSEMATE_PROFILES } from '../game/newHousemates';
import type { ArmWrestlingOnlineState } from '../game/multiplayerTypes';
import { sound } from '../game/sound';
import { CastAvatar } from './CastAvatar';
import { HousemateFigure, JeoFigure, RonnieFigure } from './CharacterAvatar';

export interface ArmWrestlerDef {
  id: string;
  name: string;
  title: string;
  skinTone: string;
  sleeveColor: string;
  wristColor: string;
  powerRank: number; // 1 (easiest) .. 8 (strongest)
}

export interface ArmOpponentDef {
  id: string;
  name: string;
  title: string;
  difficultyLabel: string;
  isFinalBoss: boolean;
  baseSpeed: number;
  sweetHalfWidth: number;
  minSweetHalfWidth: number;
  opponentPullPerSec: number;
  coinReward: number;
  skinTone: string;
  sleeveColor: string;
  wristColor: string;
  taunt: string;
}

export const ARM_ROSTER: ArmWrestlerDef[] = [
  { id: 'eugene', name: 'Eugene', title: 'Chill Sleeper', skinTone: '#F6CFAF', sleeveColor: '#8B5A2B', wristColor: '#059669', powerRank: 1 },
  { id: 'allen', name: 'Allen', title: 'Calm Tactician', skinTone: '#F3C7A3', sleeveColor: '#1E293B', wristColor: '#0EA5E9', powerRank: 2 },
  { id: 'race', name: 'Race', title: 'Tulala Power', skinTone: '#F1C29B', sleeveColor: '#E2E8F0', wristColor: '#6366F1', powerRank: 3 },
  { id: 'primo', name: 'Primo', title: 'Gym Regular', skinTone: '#E8B68A', sleeveColor: '#1F2937', wristColor: '#F59E0B', powerRank: 4 },
  { id: 'nathan', name: 'Nathan', title: 'Geng Geng Grip', skinTone: '#F5CCA8', sleeveColor: '#DC2626', wristColor: '#EF4444', powerRank: 5 },
  { id: 'ronnie', name: 'Ronnie', title: 'Hug Sprinter', skinTone: '#FED7AA', sleeveColor: '#1D4ED8', wristColor: '#2563EB', powerRank: 6 },
  { id: 'anthony', name: 'Anthony', title: 'Iron Titan', skinTone: '#E5B084', sleeveColor: '#111827', wristColor: '#DC2626', powerRank: 7 },
  { id: 'jeo', name: 'Jeo', title: 'Mop Champion', skinTone: '#FAD3B6', sleeveColor: '#FFFFFF', wristColor: '#3B82F6', powerRank: 8 },
];

const TAUNT_BY_ID: Record<string, string> = {
  eugene: 'Wait bro, let me stretch first…',
  allen: 'Steady breath. Ready?',
  race: 'Wait… we started already?',
  primo: 'Warm-up lang sa gym!',
  nathan: 'Eyyy! Geng geng power!',
  ronnie: 'Hug power vs arm power!',
  anthony: 'Show me your strongest grip.',
  jeo: 'Walang tatalo sa mop grip ko!',
};

/**
 * Dynamic 7-opponent ladder:
 * - If player picks JEO -> Final Boss is ANTHONY!
 * - If player picks anyone else -> Final Boss is JEO!
 */
export function getArmOpponentLadder(playerId: string): ArmOpponentDef[] {
  const finalBossId = playerId === 'jeo' ? 'anthony' : 'jeo';
  const others = ARM_ROSTER.filter((w) => w.id !== playerId && w.id !== finalBossId).sort(
    (a, b) => a.powerRank - b.powerRank,
  );
  const boss = ARM_ROSTER.find((w) => w.id === finalBossId)!;
  const ordered = [...others, boss];

  // Progressive difficulty curve: generous starting sweet spot on Easy, progressively narrower per opponent & per tap
  const TIER_SPECS = [
    { label: 'Tier 1 · Easy', speed: 0.88, sweet: 0.25, minSweet: 0.125, pull: 9.2, coins: 35 },
    { label: 'Tier 2 · Easy+', speed: 1.0, sweet: 0.225, minSweet: 0.112, pull: 11.2, coins: 45 },
    { label: 'Tier 3 · Medium', speed: 1.14, sweet: 0.205, minSweet: 0.10, pull: 13.4, coins: 55 },
    { label: 'Tier 4 · Medium+', speed: 1.28, sweet: 0.185, minSweet: 0.09, pull: 15.6, coins: 70 },
    { label: 'Tier 5 · Hard', speed: 1.44, sweet: 0.168, minSweet: 0.082, pull: 18.0, coins: 90 },
    { label: 'Tier 6 · Pro', speed: 1.6, sweet: 0.152, minSweet: 0.075, pull: 20.6, coins: 115 },
    { label: 'FINAL BOSS', speed: 1.78, sweet: 0.14, minSweet: 0.068, pull: 23.2, coins: 165 },
  ];

  return ordered.map((w, idx) => {
    const spec = TIER_SPECS[Math.min(idx, TIER_SPECS.length - 1)];
    const isFinalBoss = idx === ordered.length - 1;
    return {
      id: w.id,
      name: w.name,
      title: isFinalBoss ? 'Final Boss' : w.title,
      difficultyLabel: spec.label,
      isFinalBoss,
      baseSpeed: spec.speed,
      sweetHalfWidth: spec.sweet,
      minSweetHalfWidth: spec.minSweet,
      opponentPullPerSec: spec.pull,
      coinReward: spec.coins,
      skinTone: w.skinTone,
      sleeveColor: w.sleeveColor,
      wristColor: w.wristColor,
      taunt: TAUNT_BY_ID[w.id] ?? 'Game on!',
    };
  });
}

// Backwards-compatible default export for Menu previews
export const ARM_OPPONENTS = getArmOpponentLadder('jeo');

export interface ArmWrestlingOnlineSession {
  state: ArmWrestlingOnlineState;
  myUid: string;
  isHost: boolean;
  roomCode: string;
  onStrike: (accuracy: 'perfect' | 'good' | 'miss') => void;
  onReturnToLobby: () => void;
  onStartRematch: () => void;
}

interface ArmWrestlingGameProps {
  initialPlayerId?: string;
  initialOpponentId?: string;
  equippedSkins?: Record<string, string>;
  onlineSession?: ArmWrestlingOnlineSession;
  onClose: () => void;
  onCompleteMatch: (
    won: boolean,
    coinsEarned: number,
    meta?: { bestCombo?: number; isBoss?: boolean },
  ) => void;
}

type MatchPhase = 'countdown' | 'playing' | 'won' | 'lost';

function WrestlerChibi({
  characterId,
  side,
  equippedSkins,
  straining,
  winning,
}: {
  characterId: string;
  side: 'left' | 'right';
  equippedSkins?: Record<string, string>;
  straining: boolean;
  winning: boolean;
}) {
  // Left-side wrestler hides their inner (right) chibi arm; right-side wrestler hides their inner (left) chibi arm
  const hideRightArm = side === 'left';
  const hideLeftArm = side === 'right';

  const baseProfile = useMemo(() => {
    const raw =
      NPC_PROFILES.find((p) => p.id === characterId) ??
      HOUSEMATE_PROFILES.find((p) => p.id === characterId) ??
      SHOP_HOUSEMATE_PROFILES.find((p) => p.id === characterId) ??
      null;
    if (!raw) return null;
    return applyEquippedSkinToProfile(raw, equippedSkins);
  }, [characterId, equippedSkins]);

  const sizeCls = 'w-[175px] h-[195px] sm:w-[235px] sm:h-[260px] md:w-[275px] md:h-[305px]';

  return (
    <div className="relative flex flex-col items-center">
      {characterId === 'jeo' ? (
        <JeoFigure
          pose={winning ? 'bonk' : 'guard'}
          skinId={equippedSkins?.jeo}
          hideMop
          hideLeftArm={hideLeftArm}
          hideRightArm={hideRightArm}
          className={sizeCls}
        />
      ) : characterId === 'ronnie' ? (
        <RonnieFigure
          pose="stand"
          skinId={equippedSkins?.ronnie}
          hideLeftArm={hideLeftArm}
          hideRightArm={hideRightArm}
          className={sizeCls}
        />
      ) : baseProfile ? (
        <HousemateFigure
          profile={baseProfile}
          pose="idle"
          hideLeftArm={hideLeftArm}
          hideRightArm={hideRightArm}
          className={sizeCls}
        />
      ) : null}

      {/* Subtle anime effort sweat drop when straining */}
      {straining && (
        <svg
          viewBox="0 0 24 30"
          className={`absolute top-[16%] ${side === 'left' ? 'left-[18%]' : 'right-[18%]'} w-5 h-6 animate-bounce`}
        >
          <path
            d="M12 2 Q22 14 12 26 Q2 14 12 2 Z"
            fill="#7DD3FC"
            stroke="#0284C7"
            strokeWidth="2.4"
          />
          <ellipse cx="9.5" cy="14" rx="2" ry="3.5" fill="#FFFFFF" opacity="0.85" />
        </svg>
      )}
    </div>
  );
}

export function ArmWrestlingGame({
  initialPlayerId = 'jeo',
  initialOpponentId,
  equippedSkins,
  onlineSession,
  onClose,
  onCompleteMatch,
}: ArmWrestlingGameProps) {
  const isOnline = Boolean(onlineSession);
  const onlineState = onlineSession?.state ?? null;
  const isOnlineRight = Boolean(
    onlineState && onlineSession && onlineState.right.uid === onlineSession.myUid,
  );
  const onlineMyFighter = onlineState ? (isOnlineRight ? onlineState.right : onlineState.left) : null;
  const onlineRivalFighter = onlineState ? (isOnlineRight ? onlineState.left : onlineState.right) : null;

  const [playerId, setPlayerId] = useState<string>(initialPlayerId);
  const ladder = useMemo(() => getArmOpponentLadder(playerId), [playerId]);

  const [opponentIdx, setOpponentIdx] = useState<number>(() => {
    const initLadder = getArmOpponentLadder(initialPlayerId);
    if (!initialOpponentId) return 0;
    const found = initLadder.findIndex((o) => o.id === initialOpponentId);
    return found >= 0 ? found : 0;
  });

  const soloPlayerDef = useMemo(
    () => ARM_ROSTER.find((w) => w.id === playerId) ?? ARM_ROSTER[7],
    [playerId],
  );
  const soloOpponent = ladder[Math.min(opponentIdx, ladder.length - 1)] ?? ladder[0];
  const nextOpponent = !isOnline && opponentIdx + 1 < ladder.length ? ladder[opponentIdx + 1] : null;

  // Resolve visual fighters (in Online 1v1, always orient local player on LEFT pushing RIGHT!)
  const playerDef = useMemo(() => {
    if (onlineMyFighter) {
      const base = ARM_ROSTER.find((w) => w.id === onlineMyFighter.characterId) ?? ARM_ROSTER[7];
      return { ...base, name: onlineMyFighter.displayName || base.name };
    }
    return soloPlayerDef;
  }, [onlineMyFighter, soloPlayerDef]);

  const opponent = useMemo(() => {
    if (onlineRivalFighter) {
      const base = ARM_ROSTER.find((w) => w.id === onlineRivalFighter.characterId) ?? ARM_ROSTER[6];
      return {
        ...soloOpponent,
        id: base.id,
        name: onlineRivalFighter.displayName || base.name,
        title: onlineRivalFighter.isAi ? 'Online Bot Rival' : 'Online Challenger',
        difficultyLabel: 'LIVE 1v1',
        isFinalBoss: false,
        skinTone: base.skinTone,
        sleeveColor: base.sleeveColor,
        wristColor: base.wristColor,
        taunt: onlineRivalFighter.isAi ? 'Online Warmup Boss!' : 'Ready to wrestle!',
      };
    }
    return soloOpponent;
  }, [onlineRivalFighter, soloOpponent]);

  const [phase, setPhase] = useState<MatchPhase>('countdown');
  const [countdownNum, setCountdownNum] = useState<number>(3);
  const [showRosterModal, setShowRosterModal] = useState<boolean>(false);

  // Leverage: -100 (opponent pins you) .. 0 (center) .. +100 (you pin opponent)
  const [leverage, setLeverage] = useState<number>(0);
  const [sweetCenter, setSweetCenter] = useState<number>(0.5); // dynamically relocates!
  const [sweetHalfWidth, setSweetHalfWidth] = useState<number>(soloOpponent.sweetHalfWidth);
  const [combo, setCombo] = useState<number>(0);
  const [bestCombo, setBestCombo] = useState<number>(0);
  const [perfectHits, setPerfectHits] = useState<number>(0);
  const [feedback, setFeedback] = useState<{
    id: number;
    text: string;
    color: string;
    big?: boolean;
  } | null>(null);
  const [isShaking, setIsShaking] = useState<boolean>(false);
  const [earnedCoins, setEarnedCoins] = useState<number>(0);
  const [impactFlash, setImpactFlash] = useState<'player' | 'opp' | null>(null);

  const opponentRef = useRef(opponent);
  opponentRef.current = opponent;
  const cursorNeedleRef = useRef<HTMLDivElement | null>(null);
  const leverageRef = useRef<number>(0);
  const targetLeverageRef = useRef<number>(0);
  const lastRenderedLevRef = useRef<number>(0);
  const cursorRef = useRef<number>(0.15);
  const sweetCenterRef = useRef<number>(0.5);
  const sweetHalfRef = useRef<number>(soloOpponent.sweetHalfWidth);
  const dirRef = useRef<1 | -1>(1);
  const speedMultRef = useRef<number>(1);
  const comboRef = useRef<number>(0);
  const bestComboRef = useRef<number>(0);
  const hitsMadeRef = useRef<number>(0);
  const driftTimerRef = useRef<number>(0);
  const phaseRef = useRef<MatchPhase>('countdown');
  const reportedRef = useRef<boolean>(false);
  const shakeTimerRef = useRef<number | null>(null);
  const impactTimerRef = useRef<number | null>(null);
  const lastOnlineImpactRef = useRef<number>(0);
  const lastOnlineStrikeAtRef = useRef<number>(0);
  const lastOnlinePhaseRef = useRef<string>('');

  const triggerShake = useCallback(() => {
    setIsShaking(false);
    if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
    // Double-rAF toggles CSS animation cleanly without remounting the DOM tree
    requestAnimationFrame(() => {
      setIsShaking(true);
      shakeTimerRef.current = window.setTimeout(() => {
        setIsShaking(false);
      }, 240);
    });
  }, []);

  const triggerImpact = useCallback((who: 'player' | 'opp') => {
    setImpactFlash(who);
    if (impactTimerRef.current) window.clearTimeout(impactTimerRef.current);
    impactTimerRef.current = window.setTimeout(() => {
      setImpactFlash(null);
    }, 210);
  }, []);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current) window.clearTimeout(shakeTimerRef.current);
      if (impactTimerRef.current) window.clearTimeout(impactTimerRef.current);
    };
  }, []);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  // Synchronize live server state when playing Online 1v1 Arm Wrestling
  useEffect(() => {
    if (!onlineState) return;
    const orientedLev = isOnlineRight ? -onlineState.leverage : onlineState.leverage;
    targetLeverageRef.current = orientedLev;

    // Only snap leverage immediately during countdown or match end; during active play
    // the 60fps rAF loop interpolates leverage smoothly so the bar & arm never jump.
    if (onlineState.phase !== 'playing') {
      leverageRef.current = orientedLev;
      setLeverage(orientedLev);
    }

    const clampedHalf = Math.max(0.105, Math.min(0.22, onlineState.sweetHalfWidth));
    sweetHalfRef.current = clampedHalf;
    setSweetHalfWidth(clampedHalf);
    speedMultRef.current = Math.max(0.95, Math.min(1.48, onlineState.speedMult));
    setCountdownNum(Math.max(1, Math.ceil(onlineState.countdownSec)));

    if (onlineMyFighter) {
      comboRef.current = onlineMyFighter.combo;
      bestComboRef.current = onlineMyFighter.bestCombo;
      setCombo(onlineMyFighter.combo);
      setBestCombo(onlineMyFighter.bestCombo);
      setPerfectHits(onlineMyFighter.perfectHits);
    }

    if (onlineState.lastImpactAt && onlineState.lastImpactAt !== lastOnlineImpactRef.current) {
      lastOnlineImpactRef.current = onlineState.lastImpactAt;
      const mySide = isOnlineRight ? 'right' : 'left';
      const playerHit = onlineState.lastImpactSide === mySide;
      triggerImpact(playerHit ? 'player' : 'opp');
      triggerShake();
    }

    if (onlineState.phase === 'countdown') {
      if (lastOnlinePhaseRef.current !== 'countdown') {
        lastOnlinePhaseRef.current = 'countdown';
        reportedRef.current = false;
        cursorRef.current = 0.15;
        dirRef.current = 1;
        driftTimerRef.current = 0;
        sweetCenterRef.current = 0.5;
        lastRenderedLevRef.current = 0;
        if (cursorNeedleRef.current) {
          cursorNeedleRef.current.style.left = '15%';
        }
        setSweetCenter(0.5);
        setFeedback(null);
      }
      setPhase('countdown');
    } else if (onlineState.phase === 'playing') {
      lastOnlinePhaseRef.current = 'playing';
      setPhase('playing');
    } else if (onlineState.phase === 'ended') {
      lastOnlinePhaseRef.current = 'ended';
      const mySide = isOnlineRight ? 'right' : 'left';
      const won = onlineState.winnerSide === mySide;
      setPhase(won ? 'won' : 'lost');
      if (!reportedRef.current) {
        reportedRef.current = true;
        const coinsReward = won ? 85 + Math.min(30, (onlineMyFighter?.bestCombo ?? 0) * 3) : 20;
        setEarnedCoins(coinsReward);
        if (won) sound.playVictory();
        else sound.playBonk(true);
      }
    }
  }, [isOnlineRight, onlineMyFighter, onlineState, triggerImpact, triggerShake]);

  const pickNextSweetCenter = useCallback((current: number) => {
    // Keep entire sweet spot cleanly inside the bar while jumping meaningfully away from last spot
    const margin = Math.min(0.32, Math.max(0.18, sweetHalfRef.current + 0.04));
    const span = Math.max(0.12, 1 - margin * 2);
    let next = 0.5;
    for (let tries = 0; tries < 6; tries++) {
      const cand = margin + Math.random() * span;
      if (Math.abs(cand - current) >= 0.14) {
        next = cand;
        break;
      }
      next = cand;
    }
    sweetCenterRef.current = next;
    setSweetCenter(next);
  }, []);

  const resetMatch = useCallback(
    (oppDef: ArmOpponentDef) => {
      leverageRef.current = 0;
      targetLeverageRef.current = 0;
      lastRenderedLevRef.current = 0;
      cursorRef.current = 0.12;
      dirRef.current = 1;
      speedMultRef.current = 1;
      comboRef.current = 0;
      bestComboRef.current = 0;
      hitsMadeRef.current = 0;
      driftTimerRef.current = 0;
      sweetCenterRef.current = 0.5;
      sweetHalfRef.current = oppDef.sweetHalfWidth;
      reportedRef.current = false;

      if (cursorNeedleRef.current) {
        cursorNeedleRef.current.style.left = '12%';
      }
      setLeverage(0);
      setSweetCenter(0.5);
      setSweetHalfWidth(oppDef.sweetHalfWidth);
      setCombo(0);
      setBestCombo(0);
      setPerfectHits(0);
      setFeedback(null);
      setEarnedCoins(0);
      setImpactFlash(null);
      setCountdownNum(3);
      setPhase('countdown');
    },
    [],
  );

  // Countdown 3 -> 2 -> 1 -> GO (Solo mode only; Online uses server countdown)
  useEffect(() => {
    if (isOnline || phase !== 'countdown') return;
    sound.playClick();
    const t1 = window.setTimeout(() => {
      setCountdownNum(2);
      sound.playClick();
    }, 520);
    const t2 = window.setTimeout(() => {
      setCountdownNum(1);
      sound.playClick();
    }, 1040);
    const t3 = window.setTimeout(() => {
      sound.playPickup();
      setPhase('playing');
    }, 1520);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [isOnline, phase, opponentIdx, playerId]);

  const finishMatch = useCallback(
    (won: boolean) => {
      if (reportedRef.current) return;
      reportedRef.current = true;
      const bonus = won ? opponent.coinReward + Math.min(30, bestComboRef.current * 4) : 10;
      setEarnedCoins(bonus);
      triggerShake();
      triggerImpact(won ? 'player' : 'opp');
      setPhase(won ? 'won' : 'lost');
      if (won) sound.playVictory();
      else sound.playBonk(true);
      onCompleteMatch(won, bonus, {
        bestCombo: bestComboRef.current,
        isBoss: opponent.isFinalBoss,
      });
    },
    [opponent.coinReward, opponent.isFinalBoss, onCompleteMatch, triggerImpact, triggerShake],
  );

  const finishMatchRef = useRef(finishMatch);
  finishMatchRef.current = finishMatch;

  // Main 60fps loop: completely isolated from 25Hz Socket.IO snapshots so the white cursor
  // glides at pure native frame rate without ever restarting or stuttering.
  useEffect(() => {
    if (phase !== 'playing') return;
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (phaseRef.current !== 'playing') return;

      const curOpp = opponentRef.current;
      // Online 1v1 uses a rock-steady cursor speed (no sudden tension jumps when opponent hits)
      const speed = isOnline
        ? 1.08 * Math.min(1.48, speedMultRef.current)
        : curOpp.baseSpeed * speedMultRef.current * (1 + (Math.abs(leverageRef.current) / 100) * 0.4);
      let nextCursor = cursorRef.current + dirRef.current * speed * dt;
      if (nextCursor >= 1) {
        nextCursor = Math.max(0, 1 - (nextCursor - 1));
        dirRef.current = -1;
      } else if (nextCursor <= 0) {
        nextCursor = Math.min(1, -nextCursor);
        dirRef.current = 1;
      }
      cursorRef.current = nextCursor;
      // Direct DOM update = zero React re-renders per frame!
      if (cursorNeedleRef.current) {
        cursorNeedleRef.current.style.left = `${nextCursor * 100}%`;
      }

      if (isOnline) {
        // Smoothly interpolate leverage & arm angle toward server snapshot at 60fps
        const diff = targetLeverageRef.current - leverageRef.current;
        if (Math.abs(diff) > 0.04) {
          const nextLev = leverageRef.current + diff * Math.min(1, dt * 14);
          leverageRef.current = nextLev;
          if (Math.abs(nextLev - lastRenderedLevRef.current) >= 0.25) {
            lastRenderedLevRef.current = nextLev;
            setLeverage(nextLev);
          }
        }
        // Calm idle drift only if player hasn't struck for 3.6s (never yanked by opponent!)
        driftTimerRef.current += dt;
        if (driftTimerRef.current >= 3.6) {
          driftTimerRef.current = 0;
          pickNextSweetCenter(sweetCenterRef.current);
        }
      } else {
        const shiftInterval = curOpp.isFinalBoss ? 2.2 : opponentIdx >= 3 ? 2.9 : 3.8;
        driftTimerRef.current += dt;
        if (driftTimerRef.current >= shiftInterval) {
          driftTimerRef.current = 0;
          pickNextSweetCenter(sweetCenterRef.current);
        }

        const nextLev = Math.max(-100, leverageRef.current - curOpp.opponentPullPerSec * dt);
        leverageRef.current = nextLev;
        if (Math.abs(nextLev - lastRenderedLevRef.current) >= 0.2 || nextLev <= -100) {
          lastRenderedLevRef.current = nextLev;
          setLeverage(nextLev);
        }

        if (nextLev <= -100) {
          finishMatchRef.current(false);
          return;
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isOnline, phase, opponentIdx, pickNextSweetCenter]);

  const handleStrike = useCallback(() => {
    if (phaseRef.current !== 'playing') return;

    const dist = Math.abs(cursorRef.current - sweetCenterRef.current);
    const curHalf = sweetHalfRef.current;
    const perfectBand = curHalf * 0.58;
    const goodBand = curHalf;

    // Online 1v1: send authoritative strike accuracy to server (230ms client throttle matching server)
    if (onlineSession) {
      const now = performance.now();
      if (now - lastOnlineStrikeAtRef.current < 230) return;
      lastOnlineStrikeAtRef.current = now;
      driftTimerRef.current = 0;

      if (dist <= perfectBand) {
        onlineSession.onStrike('perfect');
        setFeedback({ id: Date.now(), text: comboRef.current >= 2 ? `SLAM ×${comboRef.current + 1}!` : 'PERFECT!', color: '#F59E0B', big: true });
        triggerShake();
        triggerImpact('player');
        sound.playHug(Math.min(5, comboRef.current + 1), true);
        pickNextSweetCenter(sweetCenterRef.current);
      } else if (dist <= goodBand) {
        onlineSession.onStrike('good');
        setFeedback({ id: Date.now(), text: 'PUSH!', color: '#10B981' });
        triggerImpact('player');
        sound.playPickup();
        pickNextSweetCenter(sweetCenterRef.current);
      } else {
        onlineSession.onStrike('miss');
        setFeedback({ id: Date.now(), text: 'MISS!', color: '#EF4444' });
        triggerShake();
        triggerImpact('opp');
        sound.playBonk(false);
      }
      return;
    }

    let delta = 0;
    let label = '';
    let color = '#2B1B12';
    let big = false;

    if (dist <= perfectBand) {
      comboRef.current += 1;
      bestComboRef.current = Math.max(bestComboRef.current, comboRef.current);
      hitsMadeRef.current += 1;
      setCombo(comboRef.current);
      setBestCombo(bestComboRef.current);
      setPerfectHits((p) => p + 1);

      delta = 23 + Math.min(10, comboRef.current * 2);
      speedMultRef.current = Math.min(2.05, speedMultRef.current + 0.09);
      const nextHalf = Math.max(opponent.minSweetHalfWidth, curHalf * 0.9);
      sweetHalfRef.current = nextHalf;
      setSweetHalfWidth(nextHalf);

      label = comboRef.current >= 3 ? `SLAM ×${comboRef.current}!` : 'PERFECT!';
      color = '#F59E0B';
      big = true;
      triggerShake();
      triggerImpact('player');
      sound.playHug(Math.min(5, comboRef.current + 1), true);
      driftTimerRef.current = 0;
      pickNextSweetCenter(sweetCenterRef.current);
    } else if (dist <= goodBand) {
      comboRef.current += 1;
      bestComboRef.current = Math.max(bestComboRef.current, comboRef.current);
      hitsMadeRef.current += 1;
      setCombo(comboRef.current);
      setBestCombo(bestComboRef.current);

      delta = 13 + Math.min(5, comboRef.current);
      speedMultRef.current = Math.min(1.9, speedMultRef.current + 0.055);
      const nextHalf = Math.max(opponent.minSweetHalfWidth, curHalf * 0.94);
      sweetHalfRef.current = nextHalf;
      setSweetHalfWidth(nextHalf);

      label = 'PUSH!';
      color = '#10B981';
      triggerImpact('player');
      sound.playPickup();
      driftTimerRef.current = 0;
      pickNextSweetCenter(sweetCenterRef.current);
    } else {
      comboRef.current = 0;
      setCombo(0);
      delta = -16;
      speedMultRef.current = Math.max(1.0, speedMultRef.current - 0.06);
      label = 'MISS!';
      color = '#EF4444';
      triggerShake();
      triggerImpact('opp');
      sound.playBonk(false);
    }

    setFeedback({ id: Date.now(), text: label, color, big });

    const nextLev = Math.max(-100, Math.min(100, leverageRef.current + delta));
    leverageRef.current = nextLev;
    setLeverage(nextLev);

    if (nextLev >= 100) {
      finishMatch(true);
    } else if (nextLev <= -100) {
      finishMatch(false);
    }
  }, [
    onlineSession,
    opponent.minSweetHalfWidth,
    finishMatch,
    pickNextSweetCenter,
    triggerImpact,
    triggerShake,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showRosterModal) return;
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        if (phaseRef.current === 'playing') handleStrike();
      } else if (e.code === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleStrike, onClose, showRosterModal]);

  const handleSelectPlayer = (newPlayerId: string) => {
    sound.playClick();
    setPlayerId(newPlayerId);
    const nextLadder = getArmOpponentLadder(newPlayerId);
    setOpponentIdx(0);
    setShowRosterModal(false);
    resetMatch(nextLadder[0]);
  };

  const handleSelectOpponent = (idx: number) => {
    sound.playClick();
    setOpponentIdx(idx);
    setShowRosterModal(false);
    resetMatch(ladder[idx]);
  };

  const handleProceedNextOpponent = () => {
    if (!nextOpponent) return;
    sound.playClick();
    const nextIdx = opponentIdx + 1;
    setOpponentIdx(nextIdx);
    resetMatch(ladder[nextIdx]);
  };

  // === Arm Wrestling Kinematics ===
  // Clasp pivot sits right on top of the table between the two large seated chibis
  const armTiltDeg = (leverage / 100) * 56;
  const rad = (armTiltDeg * Math.PI) / 180;
  const pivotX = 270;
  const pivotY = 175;
  const forearmLen = 112;
  const handX = pivotX + Math.sin(rad) * forearmLen;
  const handY = pivotY - Math.cos(rad) * forearmLen;

  // Player & opponent slight upper-body strain lean (zero walking!)
  const playerLeanDeg = 3 + (leverage / 100) * 5;
  const oppLeanDeg = -3 + (leverage / 100) * 5;

  const progressPct = ((leverage + 100) / 200) * 100;
  const goodLeftPct = Math.max(1, (sweetCenter - sweetHalfWidth) * 100);
  const goodWidthPct = Math.min(98 - goodLeftPct, sweetHalfWidth * 2 * 100);
  const perfectLeftPct = Math.max(1, (sweetCenter - sweetHalfWidth * 0.58) * 100);
  const perfectWidthPct = Math.min(98 - perfectLeftPct, sweetHalfWidth * 1.16 * 100);

  return (
    <div className="fixed inset-0 z-50 w-screen h-dvh overflow-hidden flex flex-col bg-[#2D1A10] select-none">
      {/* === PBB WARM DINING / ACTIVITY ROOM BACKDROP === */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute inset-x-0 top-0 h-[66%]"
          style={{
            background:
              'repeating-linear-gradient(90deg, #6E472D 0px, #6E472D 46px, #603C24 46px, #603C24 50px)',
          }}
        />
        <div
          className="absolute inset-x-0 top-0 h-[66%]"
          style={{
            background:
              'radial-gradient(ellipse 75% 85% at 50% 25%, rgba(254, 240, 138, 0.2), rgba(20, 10, 5, 0.56))',
          }}
        />
        <div className="absolute inset-x-0 top-[65%] h-3 bg-[#3E2414] border-y-2 border-[#2B1B12]" />
        <div
          className="absolute inset-x-0 top-[66%] bottom-0"
          style={{
            background:
              'repeating-linear-gradient(180deg, #C78C55 0px, #C78C55 24px, #B47843 24px, #B47843 27px)',
          }}
        />
        {/* Impact flash */}
        {impactFlash && (
          <div
            className="absolute inset-0 transition-opacity duration-150"
            style={{
              background:
                impactFlash === 'player'
                  ? 'radial-gradient(circle at 50% 56%, rgba(250,204,21,0.28), transparent 62%)'
                  : 'radial-gradient(circle at 50% 56%, rgba(239,68,68,0.26), transparent 62%)',
            }}
          />
        )}
      </div>

      {/* === MINIMAL TOP HUD (Same PBB Cream/Espresso Art Style) === */}
      <header className="relative z-20 flex items-center justify-between gap-2 px-3 sm:px-5 pt-2 sm:pt-3.5 [@media(max-height:500px)]:pt-1.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-2xl bg-[#FFF8EE] hover:bg-white border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] font-display text-xs sm:text-sm font-bold text-[#2B1B12] cursor-pointer active:translate-y-0.5 shrink-0"
        >
          <ChevronLeft className="w-4 h-4" />
          Exit
        </button>

        {/* Tug-of-War Power Meter */}
        <div className="flex-1 max-w-md mx-auto">
          <div className="flex items-center justify-between text-[10px] sm:text-xs font-extrabold mb-1 px-0.5">
            <span className="text-[#93C5FD] drop-shadow-sm truncate max-w-[34%]">
              {playerDef.name}
              {combo >= 2 ? ` ×${combo}` : ''}
            </span>
            <span className="text-[#FDE68A] tabular-nums shrink-0 mx-1">
              {isOnline
                ? `LIVE 1v1 · ${onlineSession?.roomCode}`
                : opponent.isFinalBoss
                  ? '👑 FINAL BOSS'
                  : `Stage ${opponentIdx + 1}/${ladder.length}`}
            </span>
            <span className="text-[#FCA5A5] drop-shadow-sm truncate max-w-[34%] text-right">
              {opponent.name}
            </span>
          </div>
          <div className="relative h-3 sm:h-4 rounded-full bg-[#1C110B] border-2 border-[#FFF8EE]/90 overflow-visible shadow-[0_3px_10px_rgba(0,0,0,0.45)]">
            <div className="absolute inset-0 rounded-full overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#60A5FA] transition-all duration-75"
                style={{ width: `${progressPct}%` }}
              />
              <div
                className="absolute inset-y-0 right-0 bg-gradient-to-l from-[#B91C1C] via-[#DC2626] to-[#F87171] transition-all duration-75"
                style={{ width: `${100 - progressPct}%` }}
              />
              <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-0.5 bg-[#FFF8EE]/80" />
            </div>
            {/* Moving Clash Emblem Indicator */}
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#FACC15] border-2 border-[#2B1B12] shadow-[0_2px_6px_rgba(0,0,0,0.5)] flex items-center justify-center transition-all duration-75"
              style={{ left: `${Math.max(4, Math.min(96, progressPct))}%` }}
            >
              <Zap className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#2B1B12] fill-[#2B1B12]" />
            </div>
          </div>
        </div>

        {isOnline ? (
          <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-2xl bg-[#10B981] border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] font-display text-xs sm:text-sm font-bold text-white shrink-0">
            <Wifi className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Online</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setShowRosterModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-2xl bg-[#FFF8EE] hover:bg-white border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] font-display text-xs sm:text-sm font-bold text-[#2B1B12] cursor-pointer active:translate-y-0.5 shrink-0"
          >
            <Users className="w-4 h-4 text-[#B45309]" />
            <span className="hidden sm:inline">Switch</span>
          </button>
        )}
      </header>

      {/* === MAIN FULL-SCREEN ARENA STAGE (Non-remounting shake — zero flicker!) === */}
      <main
        onPointerDown={(e) => {
          if (phase === 'playing') {
            e.preventDefault();
            handleStrike();
          }
        }}
        className={`relative z-10 flex-1 min-h-0 flex flex-col items-center justify-end pb-1 sm:pb-3 [@media(max-height:500px)]:pb-0.5 px-2 cursor-pointer touch-manipulation ${
          isShaking ? 'animate-arm-slam-shake' : ''
        }`}
      >
        {/* Crisp Floating Hit Feedback */}
        {feedback && (
          <div
            key={feedback.id}
            className={`pointer-events-none absolute top-2 sm:top-6 [@media(max-height:500px)]:top-1 left-1/2 -translate-x-1/2 z-30 font-display font-black tracking-wide animate-pop-in drop-shadow-[0_3px_0_#2B1B12] ${
              feedback.big ? 'text-2xl sm:text-4xl [@media(max-height:500px)]:text-xl' : 'text-xl sm:text-3xl [@media(max-height:500px)]:text-lg'
            }`}
            style={{ color: feedback.color, WebkitTextStroke: '1.5px #FFF8EE' }}
          >
            {feedback.text}
          </div>
        )}

        {/* Stage Wrapper */}
        <div className="relative w-full max-w-[780px] flex flex-col items-center justify-end min-h-0">
          {/* DESKTOP / TALL TABLET: Full-Body Chibis behind the table */}
          <div className="hidden md:flex [@media(max-height:560px)]:hidden relative z-10 w-full max-w-[660px] items-end justify-between px-4 -mb-[142px] pointer-events-none">
            <div
              className="transition-transform duration-100 origin-bottom"
              style={{ transform: `rotate(${playerLeanDeg}deg)` }}
            >
              <WrestlerChibi
                characterId={playerDef.id}
                side="left"
                equippedSkins={equippedSkins}
                straining={phase === 'playing' && leverage < -12}
                winning={leverage > 30}
              />
            </div>

            <div
              className="transition-transform duration-100 origin-bottom"
              style={{ transform: `rotate(${oppLeanDeg}deg)` }}
            >
              <WrestlerChibi
                characterId={opponent.id}
                side="right"
                equippedSkins={equippedSkins}
                straining={phase === 'playing' && leverage > 12}
                winning={leverage < -30}
              />
            </div>
          </div>

          {/* MOBILE (Portrait & Short Landscape): Frameless Chibi HEADS ONLY paired directly with zoomed muscular arms */}
          <div className="flex md:hidden [@media(max-height:560px)]:flex relative z-10 w-full max-w-[440px] [@media(max-height:500px)]:max-w-[370px] items-end justify-between px-3 sm:px-6 -mb-5 [@media(max-height:500px)]:-mb-7 pointer-events-none">
            {/* Left Player Head */}
            <div
              className="relative transition-transform duration-100 origin-bottom"
              style={{ transform: `rotate(${playerLeanDeg * 1.15}deg)` }}
            >
              <div className="w-[96px] h-[96px] sm:w-[112px] sm:h-[112px] [@media(max-height:500px)]:w-[74px] [@media(max-height:500px)]:h-[74px] drop-shadow-[0_6px_8px_rgba(0,0,0,0.42)]">
                <CastAvatar
                  characterId={playerDef.id}
                  equippedSkins={equippedSkins}
                  className="w-full h-full"
                  frameless
                />
              </div>
              {phase === 'playing' && leverage < -12 && (
                <svg viewBox="0 0 24 30" className="absolute top-1 left-0 w-4 h-5 animate-bounce">
                  <path d="M12 2 Q22 14 12 26 Q2 14 12 2 Z" fill="#7DD3FC" stroke="#0284C7" strokeWidth="2.4" />
                  <ellipse cx="9.5" cy="14" rx="2" ry="3.5" fill="#FFFFFF" opacity="0.85" />
                </svg>
              )}
            </div>

            {/* Right Opponent Head */}
            <div
              className="relative transition-transform duration-100 origin-bottom"
              style={{ transform: `rotate(${oppLeanDeg * 1.15}deg)` }}
            >
              <div className="w-[96px] h-[96px] sm:w-[112px] sm:h-[112px] [@media(max-height:500px)]:w-[74px] [@media(max-height:500px)]:h-[74px] drop-shadow-[0_6px_8px_rgba(0,0,0,0.42)]">
                <CastAvatar
                  characterId={opponent.id}
                  equippedSkins={equippedSkins}
                  className="w-full h-full"
                  frameless
                />
              </div>
              {phase === 'playing' && leverage > 12 && (
                <svg viewBox="0 0 24 30" className="absolute top-1 right-0 w-4 h-5 animate-bounce">
                  <path d="M12 2 Q22 14 12 26 Q2 14 12 2 Z" fill="#7DD3FC" stroke="#0284C7" strokeWidth="2.4" />
                  <ellipse cx="9.5" cy="14" rx="2" ry="3.5" fill="#FFFFFF" opacity="0.85" />
                </svg>
              )}
            </div>
          </div>

          {/* 2.5D Wooden Arm-Wrestling Table + Thick Muscular Connected Arms SVG */}
          <svg
            viewBox="0 0 540 245"
            className="relative z-20 w-full max-w-[460px] md:max-w-[680px] [@media(max-height:560px)]:max-w-[390px] [@media(max-height:430px)]:max-w-[320px] h-auto overflow-visible drop-shadow-[0_12px_18px_rgba(0,0,0,0.45)]"
          >
            {/* Floor shadow & Table legs — shown on desktop, hidden on mobile close-up */}
            <g className="hidden md:inline [@media(max-height:560px)]:hidden">
              <ellipse cx="270" cy="233" rx="225" ry="13" fill="#2B1B12" opacity="0.4" />
              <rect x="116" y="192" width="22" height="40" rx="5" fill="#5C3A21" stroke="#2B1B12" strokeWidth="3.5" />
              <rect x="402" y="192" width="22" height="40" rx="5" fill="#5C3A21" stroke="#2B1B12" strokeWidth="3.5" />
            </g>

            {/* Wooden tabletop */}
            <polygon
              points="76,142 464,142 486,192 54,192"
              fill="#B97A42"
              stroke="#2B1B12"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <polygon points="88,150 452,150 468,184 72,184" fill="#CE9058" opacity="0.55" />
            <rect x="54" y="192" width="432" height="14" rx="4" fill="#6F4423" stroke="#2B1B12" strokeWidth="3.8" />

            {/* Left & Right cushioned pin pads */}
            <rect x="108" y="160" width="76" height="22" rx="9" fill="#EF4444" stroke="#2B1B12" strokeWidth="3" />
            <rect x="356" y="160" width="76" height="22" rx="9" fill="#2563EB" stroke="#2B1B12" strokeWidth="3" />
            {/* Center elbow cushion */}
            <ellipse cx="270" cy="175" rx="54" ry="14" fill="#3E2723" stroke="#2B1B12" strokeWidth="3" />

            {/* === LEFT WRESTLER (PLAYER) MUSCULAR ARM — Anchored directly from left chibi shoulder === */}
            <g>
              {/* Shoulder sleeve emerging from left chibi torso */}
              <path
                d="M 104 128 L 154 140 L 144 176 L 96 164 Z"
                fill={playerDef.sleeveColor}
                stroke="#2B1B12"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              {/* Thick muscular upper arm & flexed bicep */}
              <path
                d="M 142 138 C 174 118, 212 132, 240 160 L 225 186 C 194 176, 162 174, 136 170 Z"
                fill={playerDef.skinTone}
                stroke="#2B1B12"
                strokeWidth="4.2"
                strokeLinejoin="round"
              />
              <path d="M 162 140 Q 186 131 206 146" fill="none" stroke="#B77D55" strokeWidth="2.8" strokeLinecap="round" />

              {/* Forearm pivoting smoothly from elbow cushion to clasped hand */}
              <line
                x1="238"
                y1="175"
                x2={handX - 10}
                y2={handY + 6}
                stroke="#2B1B12"
                strokeWidth="36"
                strokeLinecap="round"
              />
              <line
                x1="238"
                y1="175"
                x2={handX - 10}
                y2={handY + 6}
                stroke={playerDef.skinTone}
                strokeWidth="28"
                strokeLinecap="round"
              />
              {/* Sport wristband with athletic stripe */}
              <line
                x1={238 + (handX - 10 - 238) * 0.7}
                y1={175 + (handY + 6 - 175) * 0.7}
                x2={238 + (handX - 10 - 238) * 0.86}
                y2={175 + (handY + 6 - 175) * 0.86}
                stroke="#2B1B12"
                strokeWidth="33"
                strokeLinecap="butt"
              />
              <line
                x1={238 + (handX - 10 - 238) * 0.72}
                y1={175 + (handY + 6 - 175) * 0.72}
                x2={238 + (handX - 10 - 238) * 0.84}
                y2={175 + (handY + 6 - 175) * 0.84}
                stroke={playerDef.wristColor}
                strokeWidth="29"
                strokeLinecap="butt"
              />
              <line
                x1={238 + (handX - 10 - 238) * 0.76}
                y1={175 + (handY + 6 - 175) * 0.76}
                x2={238 + (handX - 10 - 238) * 0.8}
                y2={175 + (handY + 6 - 175) * 0.8}
                stroke="#FFFDF8"
                strokeWidth="27"
                strokeLinecap="butt"
                opacity="0.7"
              />
            </g>

            {/* === RIGHT WRESTLER (OPPONENT) MUSCULAR ARM — Anchored directly from right chibi shoulder === */}
            <g>
              {/* Shoulder sleeve emerging from right chibi torso */}
              <path
                d="M 436 128 L 386 140 L 396 176 L 444 164 Z"
                fill={opponent.sleeveColor}
                stroke="#2B1B12"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              {/* Thick muscular upper arm & flexed bicep */}
              <path
                d="M 398 138 C 366 118, 328 132, 300 160 L 315 186 C 346 176, 378 174, 404 170 Z"
                fill={opponent.skinTone}
                stroke="#2B1B12"
                strokeWidth="4.2"
                strokeLinejoin="round"
              />
              <path d="M 378 140 Q 354 131 334 146" fill="none" stroke="#A66D48" strokeWidth="2.8" strokeLinecap="round" />

              {/* Forearm pivoting smoothly from elbow cushion to clasped hand */}
              <line
                x1="302"
                y1="175"
                x2={handX + 10}
                y2={handY + 6}
                stroke="#2B1B12"
                strokeWidth="36"
                strokeLinecap="round"
              />
              <line
                x1="302"
                y1="175"
                x2={handX + 10}
                y2={handY + 6}
                stroke={opponent.skinTone}
                strokeWidth="28"
                strokeLinecap="round"
              />
              {/* Opponent wristband with athletic stripe */}
              <line
                x1={302 + (handX + 10 - 302) * 0.7}
                y1={175 + (handY + 6 - 175) * 0.7}
                x2={302 + (handX + 10 - 302) * 0.86}
                y2={175 + (handY + 6 - 175) * 0.86}
                stroke="#2B1B12"
                strokeWidth="33"
                strokeLinecap="butt"
              />
              <line
                x1={302 + (handX + 10 - 302) * 0.72}
                y1={175 + (handY + 6 - 175) * 0.72}
                x2={302 + (handX + 10 - 302) * 0.84}
                y2={175 + (handY + 6 - 175) * 0.84}
                stroke={opponent.wristColor}
                strokeWidth="29"
                strokeLinecap="butt"
              />
              <line
                x1={302 + (handX + 10 - 302) * 0.76}
                y1={175 + (handY + 6 - 175) * 0.76}
                x2={302 + (handX + 10 - 302) * 0.8}
                y2={175 + (handY + 6 - 175) * 0.8}
                stroke="#FFFDF8"
                strokeWidth="27"
                strokeLinecap="butt"
                opacity="0.7"
              />
            </g>

            {/* === SCULPTED INTERLOCKED CLASPED HANDS + KINETIC TENSION FX === */}
            <g transform={`translate(${handX}, ${handY}) rotate(${armTiltDeg * 0.62})`}>
              {/* High-tension radial aura */}
              <circle
                cx="0"
                cy="-2"
                r={Math.abs(leverage) > 55 ? 36 : 29}
                fill="#FACC15"
                opacity={Math.abs(leverage) > 55 ? 0.34 : 0.14}
              />

              {/* Back layer: Right wrestler's palm heel & wrist base */}
              <path
                d="M 2 18 C 14 20, 26 11, 25 -4 C 24 -16, 15 -24, 3 -23 C -6 -22, -10 -12, -9 2 C -8 12, -4 17, 2 18 Z"
                fill={opponent.skinTone}
                stroke="#2B1B12"
                strokeWidth="3.6"
                strokeLinejoin="round"
              />

              {/* Left wrestler's palm heel & outer hand contour */}
              <path
                d="M -4 18 C -16 19, -26 10, -25 -5 C -24 -17, -14 -23, -3 -21 C 5 -19, 8 -10, 7 3 C 6 12, 2 17, -4 18 Z"
                fill={playerDef.skinTone}
                stroke="#2B1B12"
                strokeWidth="3.6"
                strokeLinejoin="round"
              />

              {/* Right wrestler's 4 curled fingers gripping over the left knuckles */}
              <g>
                <rect x="-13" y="-20" width="18" height="8.5" rx="4.2" fill={opponent.skinTone} stroke="#2B1B12" strokeWidth="2.8" />
                <rect x="-15" y="-12" width="20" height="8.8" rx="4.4" fill={opponent.skinTone} stroke="#2B1B12" strokeWidth="2.8" />
                <rect x="-14" y="-3.5" width="19" height="8.6" rx="4.3" fill={opponent.skinTone} stroke="#2B1B12" strokeWidth="2.8" />
                <rect x="-11" y="4.8" width="16" height="8" rx="4" fill={opponent.skinTone} stroke="#2B1B12" strokeWidth="2.8" />
                {/* Knuckle specular highlights */}
                <line x1="-8" y1="-16.5" x2="-3" y2="-16.5" stroke="#FFFDF8" strokeWidth="1.5" strokeLinecap="round" opacity="0.55" />
                <line x1="-10" y1="-8.2" x2="-4" y2="-8.2" stroke="#FFFDF8" strokeWidth="1.5" strokeLinecap="round" opacity="0.55" />
                <line x1="-9" y1="0.2" x2="-3.5" y2="0.2" stroke="#FFFDF8" strokeWidth="1.5" strokeLinecap="round" opacity="0.5" />
              </g>

              {/* Left wrestler's opposing thumb locked firmly over the top of right hand */}
              <path
                d="M -18 5 C -17 -5, -9 -14, 3 -15 C 12 -16, 17 -10, 14 -4 C 11 1, 2 1, -4 5 C -9 8, -16 11, -18 5 Z"
                fill={playerDef.skinTone}
                stroke="#2B1B12"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              {/* Thumb knuckle crease & fingernail hint */}
              <path d="M 3 -11 C 7 -11, 10 -9, 10 -6" fill="none" stroke="#FFFDF8" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
              <path d="M -5 -3 Q -1 -5 2 -2" fill="none" stroke="#8C583A" strokeWidth="1.8" strokeLinecap="round" opacity="0.65" />

              {/* Right wrestler's opposing thumb peeking from top-right */}
              <path
                d="M 19 -2 C 20 -12, 13 -21, 3 -22 C -3 -22, -6 -18, -3 -14 C 1 -11, 8 -10, 12 -5 C 15 -2, 18 1, 19 -2 Z"
                fill={opponent.skinTone}
                stroke="#2B1B12"
                strokeWidth="3"
                strokeLinejoin="round"
              />

              {/* Kinetic shock sparks & effort lines */}
              {phase === 'playing' && (
                <g stroke="#FDE047" strokeWidth="3.2" strokeLinecap="round">
                  <line x1="0" y1="-35" x2="0" y2="-47" />
                  <line x1="-24" y1="-26" x2="-34" y2="-35" />
                  <line x1="24" y1="-26" x2="34" y2="-35" />
                  {Math.abs(leverage) > 45 && (
                    <>
                      <line x1="-32" y1="-4" x2="-43" y2="-6" stroke="#FB923C" strokeWidth="2.6" />
                      <line x1="32" y1="-4" x2="43" y2="-6" stroke="#FB923C" strokeWidth="2.6" />
                    </>
                  )}
                </g>
              )}
            </g>
          </svg>
        </div>
      </main>

      {/* === CALIBRATED BOTTOM TIMING BAR (Dynamic Moving & Shrinking Gold Sweet Spot) === */}
      <footer className="relative z-20 px-3 sm:px-6 pb-2.5 sm:pb-4 [@media(max-height:500px)]:pb-1.5 pt-0.5 shrink-0">
        <div className="max-w-lg mx-auto flex flex-col gap-1.5 sm:gap-2">
          <div className="relative h-9 sm:h-11 [@media(max-height:500px)]:h-7 rounded-2xl bg-[#1A0F09] border-[3px] border-[#FFF8EE] shadow-[0_4px_0_#111] overflow-hidden">
            {/* Subtle calibration ticks */}
            <div className="pointer-events-none absolute inset-y-0 left-1/4 w-px bg-white/15" />
            <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-white/25" />
            <div className="pointer-events-none absolute inset-y-0 left-3/4 w-px bg-white/15" />

            {/* Green outer zone (relocates smoothly!) */}
            <div
              className="absolute inset-y-0 bg-[#10B981]/65 border-x border-[#34D399]/80 transition-all duration-200 ease-out"
              style={{ left: `${goodLeftPct}%`, width: `${goodWidthPct}%` }}
            />
            {/* Gold sweet-spot zone (wide on Easy, moves & gets thinner!) */}
            <div
              className="absolute inset-y-0 bg-gradient-to-b from-[#FEF9C3] via-[#FACC15] to-[#EA580C] border-x-2 border-white shadow-[0_0_18px_rgba(250,204,21,0.85)] transition-all duration-200 ease-out"
              style={{ left: `${perfectLeftPct}%`, width: `${perfectWidthPct}%` }}
            />
            {/* High-speed oscillating needle (DOM-ref driven for rock-solid 60fps) */}
            <div
              ref={cursorNeedleRef}
              className="absolute top-0.5 bottom-0.5 w-3.5 -ml-[7px] rounded-full bg-white border-2 border-[#2B1B12] shadow-[0_0_12px_rgba(255,255,255,0.98)] will-change-[left]"
              style={{ left: `${cursorRef.current * 100}%` }}
            />
          </div>

          <button
            type="button"
            disabled={phase !== 'playing'}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              if (phase === 'playing') handleStrike();
            }}
            className="w-full py-2 sm:py-3 [@media(max-height:500px)]:py-1.5 rounded-2xl bg-gradient-to-r from-[#F59E0B] via-[#F97316] to-[#EC4899] hover:brightness-105 text-white border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] font-display text-sm sm:text-lg font-black tracking-wide active:translate-y-0.5 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 touch-manipulation"
          >
            <Zap className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
            PUSH! {combo >= 2 ? `· ×${combo}` : ''}
          </button>
        </div>
      </footer>

      {/* === 3-2-1 COUNTDOWN SPLASH (NO BACKGROUND BOX) === */}
      {phase === 'countdown' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center pointer-events-none p-3">
          <div
            key={countdownNum}
            className="flex flex-col items-center animate-pop-in text-center"
          >
            <div
              className="font-display text-8xl sm:text-9xl font-black leading-none tracking-tight select-none"
              style={{
                color: '#FDE047',
                WebkitTextStroke: '5px #2B1B12',
                paintOrder: 'stroke fill',
                filter: 'drop-shadow(0 8px 0 #2B1B12) drop-shadow(0 14px 24px rgba(0,0,0,0.45))',
              }}
            >
              {countdownNum}
            </div>
          </div>
        </div>
      )}

      {/* === VICTORY / DEFEAT MODAL (Mobile Landscape Safe) === */}
      {(phase === 'won' || phase === 'lost') && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/62 backdrop-blur-[2px] p-2 sm:p-4">
          <div className="w-full max-w-sm max-h-[calc(100dvh-1rem)] flex flex-col overflow-hidden rounded-2xl sm:rounded-3xl bg-[#FFF8EE] border-[3px] border-[#2B1B12] shadow-[0_8px_0_#2B1B12] text-center animate-pop-in">
            <div className="flex-1 min-h-0 overflow-y-auto px-4 pt-3.5 pb-2.5 sm:p-5">
              <div className="flex items-center justify-center gap-3.5 mb-2">
                <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full overflow-hidden border-[3px] border-[#2B1B12] bg-[#FEF3C7] shadow-sm">
                  <CastAvatar characterId={playerDef.id} equippedSkins={equippedSkins} className="w-full h-full" />
                </div>
                <div className="font-display text-sm font-black text-[#9A5B25]">VS</div>
                <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full overflow-hidden border-[3px] border-[#2B1B12] bg-[#F3EADF] shadow-sm opacity-85">
                  <CastAvatar characterId={opponent.id} equippedSkins={equippedSkins} className="w-full h-full" />
                </div>
              </div>

              {phase === 'won' ? (
                <>
                  <div className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#B45309]">
                    {opponent.isFinalBoss ? (
                      <>
                        <Crown className="w-4 h-4 text-[#F59E0B]" />
                        Arm Wrestling Champion!
                      </>
                    ) : (
                      <>
                        <Trophy className="w-4 h-4 text-[#F59E0B]" />
                        Stage {opponentIdx + 1} Cleared
                      </>
                    )}
                  </div>
                  <h3 className="font-display text-xl sm:text-3xl font-black text-[#2B1B12] mt-0.5 leading-tight">
                    {opponent.isFinalBoss ? `${playerDef.name} Wins It All!` : `${opponent.name} Pinned!`}
                  </h3>
                  <p className="text-xs font-bold text-[#6E513E] mt-1">
                    +{earnedCoins} Coins · {perfectHits} Perfects · Best ×{bestCombo}
                  </p>
                </>
              ) : (
                <>
                  <div className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#DC2626]">
                    Match Over
                  </div>
                  <h3 className="font-display text-xl sm:text-3xl font-black text-[#2B1B12] mt-0.5 leading-tight">
                    {opponent.name} Won!
                  </h3>
                  <p className="text-xs font-bold text-[#6E513E] mt-1">
                    +{earnedCoins} Coins · Watch the shifting gold zone!
                  </p>
                </>
              )}
            </div>

            <div className="shrink-0 px-4 py-2.5 sm:px-5 sm:py-3.5 border-t-2 border-[#E6D4B3] bg-[#FFF4DC] flex flex-col gap-2">
              {!isOnline && phase === 'won' && nextOpponent && (
                <button
                  type="button"
                  onClick={handleProceedNextOpponent}
                  className="w-full py-2.5 sm:py-3 rounded-xl sm:rounded-2xl bg-gradient-to-r from-[#10B981] to-[#059669] hover:brightness-105 text-white border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] font-display text-xs sm:text-base font-black flex items-center justify-center gap-1.5 cursor-pointer active:translate-y-0.5"
                >
                  Next Opponent: {nextOpponent.name}
                  {nextOpponent.isFinalBoss ? ' (BOSS)' : ''}
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}

              {isOnline && onlineSession ? (
                <div className="flex flex-col gap-2">
                  {onlineSession.isHost ? (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          onlineSession.onStartRematch();
                        }}
                        className="py-2 sm:py-2.5 rounded-xl sm:rounded-2xl bg-[#10B981] hover:bg-[#059669] text-white border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] font-display text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Rematch
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          onlineSession.onReturnToLobby();
                        }}
                        className="py-2 sm:py-2.5 rounded-xl sm:rounded-2xl bg-[#F59E0B] hover:bg-[#D97706] text-[#2B1B12] border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] font-display text-xs sm:text-sm font-black cursor-pointer"
                      >
                        Lobby
                      </button>
                    </div>
                  ) : (
                    <p className="text-[11px] font-extrabold text-[#6E513E]">
                      Waiting for Host to Rematch or return to Lobby…
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onClose();
                    }}
                    className="w-full py-2 sm:py-2.5 rounded-xl sm:rounded-2xl bg-white hover:bg-[#F3EADF] text-[#2B1B12] border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] font-display text-xs sm:text-sm font-black cursor-pointer"
                  >
                    Leave Room
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      resetMatch(soloOpponent);
                    }}
                    className="py-2 sm:py-2.5 rounded-xl sm:rounded-2xl bg-[#F59E0B] hover:bg-[#D97706] text-[#2B1B12] border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] font-display text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Rematch
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onClose();
                    }}
                    className="py-2 sm:py-2.5 rounded-xl sm:rounded-2xl bg-white hover:bg-[#F3EADF] text-[#2B1B12] border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] font-display text-xs sm:text-sm font-black cursor-pointer"
                  >
                    Exit
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* === CIRCULAR PROFILE SWITCHER MODAL (NO BOXY CARDS!) === */}
      {showRosterModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4"
          onClick={() => setShowRosterModal(false)}
        >
          <div
            className="w-full max-w-md max-h-[86dvh] flex flex-col rounded-[28px] bg-[#FFF8EE] border-[3px] border-[#2B1B12] shadow-[0_10px_0_#2B1B12] overflow-hidden animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 bg-[#FFE8CC] border-b-2 border-[#2B1B12]">
              <span className="font-display text-base font-bold text-[#2B1B12]">
                Choose Player & Opponent
              </span>
              <button
                type="button"
                onClick={() => setShowRosterModal(false)}
                className="w-8 h-8 rounded-xl bg-white border-2 border-[#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-4">
              {/* Circular Player Picker — zero boxy backgrounds */}
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E513E] mb-2">
                  Your Wrestler
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  {ARM_ROSTER.map((w) => {
                    const active = w.id === playerId;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => handleSelectPlayer(w.id)}
                        className="group flex flex-col items-center gap-1 cursor-pointer focus:outline-none"
                      >
                        <div
                          className={`w-[46px] h-[46px] rounded-full overflow-hidden transition-transform group-hover:scale-105 ${
                            active
                              ? 'ring-[3px] ring-[#F59E0B] ring-offset-2 ring-offset-[#FFF8EE] scale-105'
                              : 'opacity-80 hover:opacity-100'
                          }`}
                        >
                          <CastAvatar characterId={w.id} equippedSkins={equippedSkins} className="w-full h-full" />
                        </div>
                        <span
                          className={`text-[10px] font-extrabold ${
                            active ? 'text-[#B45309]' : 'text-[#5C4433]'
                          }`}
                        >
                          {w.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Circular Opponent Ladder Picker */}
              <div className="pt-2 border-t border-[#E6D6C2]">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E513E] mb-2">
                  Opponent Ladder · Final Boss: {ladder[ladder.length - 1]?.name}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  {ladder.map((opp, idx) => {
                    const active = idx === opponentIdx;
                    return (
                      <button
                        key={opp.id}
                        type="button"
                        onClick={() => handleSelectOpponent(idx)}
                        className="group flex flex-col items-center gap-1 cursor-pointer focus:outline-none"
                      >
                        <div className="relative">
                          <div
                            className={`w-[46px] h-[46px] rounded-full overflow-hidden transition-transform group-hover:scale-105 ${
                              active
                                ? 'ring-[3px] ring-[#DC2626] ring-offset-2 ring-offset-[#FFF8EE] scale-105'
                                : 'opacity-85 hover:opacity-100'
                            }`}
                          >
                            <CastAvatar characterId={opp.id} equippedSkins={equippedSkins} className="w-full h-full" />
                          </div>
                          {opp.isFinalBoss && (
                            <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#F59E0B] border border-[#2B1B12] flex items-center justify-center text-[10px]">
                              👑
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-[10px] font-extrabold ${
                            active ? 'text-[#DC2626]' : 'text-[#5C4433]'
                          }`}
                        >
                          {opp.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
