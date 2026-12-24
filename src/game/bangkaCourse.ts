// ============================================================================
// BANGKA SEA RACE — Shared Deterministic Palawan Course & 2.5D Physics Engine
// Used identically by Single Player (BangkaRaceGame.tsx) & Online 2P Co-op (server.ts)
// ============================================================================

export type BangkaSubMode = 'race' | 'infinite';

export const BANGKA_COURSE_LENGTH = 10400;
export const BANGKA_BASE_HALF_WIDTH = 440;
export const BANGKA_MAX_LIVES = 3;
export const BANGKA_CHUNK_SIZE = 1800;

export interface BangkaMountain {
  id: string;
  x: number;
  y: number;
  r: number;
  h: number;
  label: string;
  seed: number;
  variant: 0 | 1 | 2;
  hasBeach: boolean;
  palmCount: number;
  inCourse: boolean;
}

export type BangkaObstacleType = 'log' | 'rock' | 'reef';

export interface BangkaObstacle {
  id: string;
  x: number;
  y: number;
  type: BangkaObstacleType;
  r: number;
  w: number;
  h: number;
  seed: number;
}

export interface BangkaCollectible {
  id: string;
  x: number;
  y: number;
  type: 'coin' | 'star';
  r: number;
  phase: number;
}

export interface BangkaRapid {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BangkaChunk {
  index: number;
  yStart: number;
  yEnd: number;
  mountains: BangkaMountain[];
  obstacles: BangkaObstacle[];
  collectibles: BangkaCollectible[];
  rapids: BangkaRapid[];
}

export interface BangkaBoatPhysicsState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  angVel: number;
  leftOarAnim: number;
  rightOarAnim: number;
  leftCooldown: number;
  rightCooldown: number;
  lastLeftPressMs: number;
  lastRightPressMs: number;
  leftStreak: number;
  rightStreak: number;
  hitFlash: number;
  invulnTimer: number;
  bobPhase: number;
  lives: number;
  maxLives: number;
  stamina: number;
  boostTimer: number;
  score: number;
  coins: number;
  syncCount: number;
  elapsedTime: number;
  distanceMeters: number;
}

export interface BangkaSimEvent {
  type:
    | 'splash_left'
    | 'splash_right'
    | 'sync'
    | 'boost'
    | 'coin'
    | 'star'
    | 'smash'
    | 'hit_obstacle'
    | 'hit_mountain'
    | 'bump_lane'
    | 'milestone'
    | 'finish'
    | 'sunk';
  x: number;
  y: number;
  text?: string;
  color?: string;
  streak?: number;
  livesLeft?: number;
  id?: string;
}

/** Deterministic fast PRNG (Mulberry32) so server & clients generate identical Palawan worlds */
export function createSeededRng(seed: number): () => number {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Broad sweeping Palawan sea corridor centerline */
export function courseCenterX(worldY: number, seedOffset = 0): number {
  const s1 = (seedOffset % 97) * 0.065;
  const s2 = ((seedOffset * 7) % 83) * 0.075;
  return (
    Math.sin(worldY * 0.00055 + s1) * 280 +
    Math.sin(worldY * 0.00115 + 0.8 + s2) * 110
  );
}

/** Corridor half-width with subtle scenic breathing */
export function courseHalfWidth(worldY: number, subMode: BangkaSubMode = 'race'): number {
  const difficultyTighten =
    subMode === 'infinite' ? Math.min(64, Math.max(0, worldY / 380)) : 0;
  return BANGKA_BASE_HALF_WIDTH - difficultyTighten + Math.sin(worldY * 0.0009) * 36;
}

const RACE_MOUNTAIN_DEFS: Array<{
  y: number;
  side: number;
  r: number;
  h: number;
  label: string;
  variant: 0 | 1 | 2;
}> = [
  { y: 1750, side: -0.26, r: 118, h: 172, label: 'BIG LAGOON', variant: 0 },
  { y: 3650, side: 0.3, r: 132, h: 196, label: 'LIMESTONE ROCK', variant: 1 },
  { y: 5600, side: -0.28, r: 126, h: 190, label: 'SECRET ISLE', variant: 2 },
  { y: 7450, side: 0.26, r: 138, h: 210, label: 'CORON PEAK', variant: 0 },
  { y: 9050, side: 0.0, r: 112, h: 180, label: 'TWIN KARST', variant: 1 },
];

const INFINITE_MOUNTAIN_NAMES = [
  'EL NIDO SPIRE',
  'BIG LAGOON',
  'CORON PEAK',
  'SECRET COVE',
  'MINILOC CRAG',
  'KAYANGAN ROCK',
  'BACUIT ISLE',
  'MATINLOC CLIFF',
];

function isClearOfMountains(
  x: number,
  y: number,
  mountains: BangkaMountain[],
  pad = 65,
): boolean {
  for (const m of mountains) {
    const dx = x - m.x;
    const dy = y - m.y;
    const minD = m.r + pad;
    if (dx * dx + dy * dy < minD * minD) return false;
  }
  return true;
}

/**
 * Deterministically builds a chunk of Palawan ocean [chunkIndex * 1800, (chunkIndex + 1) * 1800).
 * Works identically for finite 'race' and endless 'infinite' modes!
 */
export function generateBangkaChunk(
  seed: number,
  subMode: BangkaSubMode,
  chunkIndex: number,
): BangkaChunk {
  const yStart = chunkIndex * BANGKA_CHUNK_SIZE;
  const yEnd = yStart + BANGKA_CHUNK_SIZE;
  const rng = createSeededRng((seed ^ Math.imul(chunkIndex + 1, 2654435761)) >>> 0);
  const seedOffset = subMode === 'race' ? 0 : seed;

  const mountains: BangkaMountain[] = [];
  const obstacles: BangkaObstacle[] = [];
  const collectibles: BangkaCollectible[] = [];
  const rapids: BangkaRapid[] = [];

  if (subMode === 'race') {
    for (let idx = 0; idx < RACE_MOUNTAIN_DEFS.length; idx++) {
      const def = RACE_MOUNTAIN_DEFS[idx];
      if (def.y >= yStart && def.y < yEnd) {
        const cx = courseCenterX(def.y, seedOffset);
        const hw = courseHalfWidth(def.y, subMode);
        mountains.push({
          id: `m_race_${idx}`,
          x: cx + def.side * hw,
          y: def.y,
          r: def.r,
          h: def.h,
          label: def.label,
          seed: def.y * 0.013,
          variant: def.variant,
          hasBeach: idx % 2 === 0,
          palmCount: 2 + (idx % 3),
          inCourse: true,
        });
      }
    }
    // Scenic backdrop karst islands outside the buoy corridor for richer Palawan atmosphere
    for (let sIdx = 0; sIdx < 2; sIdx++) {
      const sy = yStart + 420 + sIdx * 880 + rng() * 240;
      if (sy > BANGKA_COURSE_LENGTH + 400) continue;
      const sideSign = (chunkIndex + sIdx) % 2 === 0 ? -1 : 1;
      const cx = courseCenterX(sy, seedOffset);
      const hw = courseHalfWidth(sy, subMode);
      const r = 105 + rng() * 55;
      mountains.push({
        id: `m_scenic_${chunkIndex}_${sIdx}`,
        x: cx + sideSign * (hw + r + 150 + rng() * 140),
        y: sy,
        r,
        h: 155 + rng() * 85,
        label: '',
        seed: sy * 0.017 + sIdx,
        variant: ((chunkIndex + sIdx) % 3) as 0 | 1 | 2,
        hasBeach: rng() < 0.45,
        palmCount: 1 + Math.floor(rng() * 3),
        inCourse: false,
      });
    }
  } else {
    // Infinite Sea: 1 iconic in-course karst per chunk (starting from y >= 1350) + 2 scenic horizon karsts
    const mY = yStart + (chunkIndex === 0 ? 1480 : 620 + rng() * 720);
    if (mY >= 1200) {
      const cx = courseCenterX(mY, seedOffset);
      const hw = courseHalfWidth(mY, subMode);
      const sideChoices = [-0.32, -0.24, 0.0, 0.24, 0.32];
      const side = sideChoices[Math.floor(rng() * sideChoices.length)];
      const r = 106 + rng() * 34;
      const h = 165 + rng() * 55;
      mountains.push({
        id: `m_inf_${chunkIndex}`,
        x: cx + side * hw,
        y: mY,
        r,
        h,
        label: INFINITE_MOUNTAIN_NAMES[chunkIndex % INFINITE_MOUNTAIN_NAMES.length],
        seed: mY * 0.013 + chunkIndex,
        variant: (chunkIndex % 3) as 0 | 1 | 2,
        hasBeach: rng() < 0.55,
        palmCount: 2 + Math.floor(rng() * 3),
        inCourse: true,
      });
    }
    for (let sIdx = 0; sIdx < 2; sIdx++) {
      const sy = yStart + 350 + sIdx * 860 + rng() * 240;
      const sideSign = (chunkIndex + sIdx) % 2 === 0 ? -1 : 1;
      const cx = courseCenterX(sy, seedOffset);
      const hw = courseHalfWidth(sy, subMode);
      const r = 105 + rng() * 55;
      mountains.push({
        id: `m_inf_scenic_${chunkIndex}_${sIdx}`,
        x: cx + sideSign * (hw + r + 150 + rng() * 140),
        y: sy,
        r,
        h: 155 + rng() * 90,
        label: '',
        seed: sy * 0.019 + sIdx,
        variant: ((chunkIndex + sIdx + 1) % 3) as 0 | 1 | 2,
        hasBeach: rng() < 0.4,
        palmCount: 1 + Math.floor(rng() * 3),
        inCourse: false,
      });
    }
  }

  // Row spacing tightens subtly in Infinite mode for escalating excitement
  const stepY =
    subMode === 'infinite'
      ? Math.max(215, 310 - Math.min(95, chunkIndex * 12))
      : 310;
  const firstY = Math.max(520, yStart + 120);
  const lastY =
    subMode === 'race' ? Math.min(yEnd, BANGKA_COURSE_LENGTH - 420) : yEnd;

  let rowIdx = 0;
  for (let y = firstY; y < lastY; y += stepY) {
    rowIdx++;
    const cx = courseCenterX(y, seedOffset);
    const hw = courseHalfWidth(y, subMode);
    const safeSpan = Math.max(180, hw - 95);

    // Sea current boost pad
    if (rng() < 0.28) {
      const rx = cx + (rng() - 0.5) * (safeSpan * 1.1);
      if (isClearOfMountains(rx, y, mountains, 78)) {
        rapids.push({
          id: `rap_${chunkIndex}_${rowIdx}`,
          x: rx,
          y: y - 36,
          w: 74,
          h: 132,
        });
      }
    }

    // Obstacles: 1 primary + occasional 2nd offset obstacle in deeper Infinite chunks
    const obsCount =
      subMode === 'infinite' && chunkIndex >= 2 && rng() < Math.min(0.42, 0.14 + chunkIndex * 0.05)
        ? 2
        : 1;
    for (let oi = 0; oi < obsCount; oi++) {
      const ox =
        oi === 0
          ? cx + (rng() - 0.5) * (safeSpan * 1.42)
          : cx + (rng() < 0.5 ? -1 : 1) * (safeSpan * (0.45 + rng() * 0.35));
      const oy = y + (rng() - 0.5) * 54 + oi * 70;
      if (isClearOfMountains(ox, oy, mountains, 84)) {
        const roll = rng();
        const type: BangkaObstacleType =
          roll < 0.48 ? 'log' : roll < 0.8 ? 'rock' : 'reef';
        obstacles.push({
          id: `obs_${chunkIndex}_${rowIdx}_${oi}`,
          x: ox,
          y: oy,
          type,
          r: type === 'log' ? 21 : type === 'rock' ? 20 : 19,
          w: type === 'log' ? 70 : type === 'rock' ? 44 : 40,
          h: type === 'log' ? 24 : type === 'rock' ? 36 : 36,
          seed: rng() * 100,
        });
      }
    }

    // Guiding coins & stars arcing smoothly around karst mountains
    let targetX = cx + (rng() - 0.5) * (safeSpan * 0.82);
    for (const m of mountains) {
      if (!m.inCourse) continue;
      if (Math.abs(y - m.y) < m.r + 220) {
        const mcx = courseCenterX(m.y, seedOffset);
        targetX = m.x >= mcx ? mcx - hw * 0.52 : mcx + hw * 0.52;
        break;
      }
    }
    if (isClearOfMountains(targetX, y, mountains, 60)) {
      if (rng() < 0.28) {
        collectibles.push({
          id: `col_${chunkIndex}_${rowIdx}_star`,
          x: targetX,
          y: y + 70,
          type: 'star',
          r: 19,
          phase: rng() * 6,
        });
      } else {
        for (let c = 0; c < 3; c++) {
          const cy = y + 34 + c * 52;
          if (isClearOfMountains(targetX, cy, mountains, 50)) {
            collectibles.push({
              id: `col_${chunkIndex}_${rowIdx}_${c}`,
              x: targetX + Math.sin(c * 0.7) * 14,
              y: cy,
              type: 'coin',
              r: 15,
              phase: c * 0.6,
            });
          }
        }
      }
    }
  }

  return { index: chunkIndex, yStart, yEnd, mountains, obstacles, collectibles, rapids };
}

/** Chunk cache manager so both client and server efficiently stream finite or infinite chunks */
export class BangkaWorldCache {
  public readonly seed: number;
  public readonly subMode: BangkaSubMode;
  private chunks = new Map<number, BangkaChunk>();

  constructor(seed: number, subMode: BangkaSubMode) {
    this.seed = seed;
    this.subMode = subMode;
  }

  public getChunk(chunkIndex: number): BangkaChunk | null {
    if (chunkIndex < 0) return null;
    if (
      this.subMode === 'race' &&
      chunkIndex * BANGKA_CHUNK_SIZE > BANGKA_COURSE_LENGTH + BANGKA_CHUNK_SIZE
    ) {
      return null;
    }
    let chunk = this.chunks.get(chunkIndex);
    if (!chunk) {
      chunk = generateBangkaChunk(this.seed, this.subMode, chunkIndex);
      this.chunks.set(chunkIndex, chunk);
      // Prune very old chunks far behind boat in Infinite mode to keep memory tiny
      if (this.chunks.size > 10) {
        const minKeep = chunkIndex - 3;
        for (const k of this.chunks.keys()) {
          if (k < minKeep) this.chunks.delete(k);
        }
      }
    }
    return chunk;
  }

  public getChunksInRange(minY: number, maxY: number): BangkaChunk[] {
    const startIdx = Math.max(0, Math.floor(minY / BANGKA_CHUNK_SIZE));
    const endIdx = Math.max(startIdx, Math.floor(maxY / BANGKA_CHUNK_SIZE));
    const result: BangkaChunk[] = [];
    for (let i = startIdx; i <= endIdx; i++) {
      const c = this.getChunk(i);
      if (c) result.push(c);
    }
    return result;
  }
}

export function createInitialBoatState(
  seed: number,
  subMode: BangkaSubMode,
): BangkaBoatPhysicsState {
  const seedOffset = subMode === 'race' ? 0 : seed;
  return {
    x: courseCenterX(0, seedOffset),
    y: 0,
    vx: 0,
    vy: 0,
    angle: 0,
    angVel: 0,
    leftOarAnim: 0,
    rightOarAnim: 0,
    leftCooldown: 0,
    rightCooldown: 0,
    lastLeftPressMs: -9999,
    lastRightPressMs: -9999,
    leftStreak: 0,
    rightStreak: 0,
    hitFlash: 0,
    invulnTimer: 0,
    bobPhase: 0,
    lives: BANGKA_MAX_LIVES,
    maxLives: BANGKA_MAX_LIVES,
    stamina: 0,
    boostTimer: 0,
    score: 0,
    coins: 0,
    syncCount: 0,
    elapsedTime: 0,
    distanceMeters: 0,
  };
}

/** Apply a realistic hydrodynamic oar stroke on either side ('left' or 'right') */
export function applyBangkaOarStroke(
  boat: BangkaBoatPhysicsState,
  side: 'left' | 'right',
  nowMs: number,
  syncWindowMs = 190,
): BangkaSimEvent[] {
  const events: BangkaSimEvent[] = [];
  const isBoost = boat.boostTimer > 0;
  const thrust = isBoost ? 235 : 196;
  const baseYawTorque = 1.18;

  if (side === 'left') {
    if (boat.leftCooldown > 0) return events;
    boat.leftCooldown = 0.085;
    boat.leftOarAnim = 1.0;

    if (nowMs - boat.lastLeftPressMs < 480) {
      boat.leftStreak = Math.min(5, boat.leftStreak + 1);
    } else {
      boat.leftStreak = 1;
    }
    boat.rightStreak = 0;
    boat.lastLeftPressMs = nowMs;

    // Realistic water catch: opposite oar stroke brakes counter-spin cleanly and pivots the bow
    if (boat.angVel < 0) boat.angVel *= 0.14;
    const counterLeverage = boat.angle < -0.06 ? 1.28 : 1.0;
    const turnMult = (1 + (boat.leftStreak - 1) * 0.28) * counterLeverage;

    boat.angVel = Math.min(3.1, boat.angVel + baseYawTorque * turnMult);
    // Hull propulsion along current heading (keel smoothly channels momentum into the arc)
    const fx = Math.sin(boat.angle);
    const fy = Math.cos(boat.angle);
    boat.vx += fx * thrust;
    boat.vy += fy * thrust;
    if (!isBoost) {
      boat.stamina = Math.min(100, boat.stamina + 6.0);
    }

    const tipX = boat.x - Math.cos(boat.angle) * 44;
    const tipY = boat.y + Math.sin(boat.angle) * 44;
    events.push({ type: 'splash_left', x: tipX, y: tipY, streak: boat.leftStreak });

    if (nowMs - boat.lastRightPressMs < syncWindowMs) {
      boat.lastLeftPressMs = -9999;
      boat.lastRightPressMs = -9999;
      boat.syncCount++;
      boat.score += 120;
      if (!isBoost) {
        boat.stamina = Math.min(100, boat.stamina + 9);
      }
      // Tandem stroke balances yaw torque and drives the hull straight ahead
      boat.angVel *= 0.12;
      boat.vx += Math.sin(boat.angle) * 155;
      boat.vy += Math.cos(boat.angle) * 155;
      events.push({
        type: 'sync',
        x: boat.x,
        y: boat.y + 48,
        text: 'SYNC! +120',
        color: '#FDE047',
      });
    }
  } else {
    if (boat.rightCooldown > 0) return events;
    boat.rightCooldown = 0.085;
    boat.rightOarAnim = 1.0;

    if (nowMs - boat.lastRightPressMs < 480) {
      boat.rightStreak = Math.min(5, boat.rightStreak + 1);
    } else {
      boat.rightStreak = 1;
    }
    boat.leftStreak = 0;
    boat.lastRightPressMs = nowMs;

    // Realistic water catch: opposite oar stroke brakes counter-spin cleanly and pivots the bow
    if (boat.angVel > 0) boat.angVel *= 0.14;
    const counterLeverage = boat.angle > 0.06 ? 1.28 : 1.0;
    const turnMult = (1 + (boat.rightStreak - 1) * 0.28) * counterLeverage;

    boat.angVel = Math.max(-3.1, boat.angVel - baseYawTorque * turnMult);
    const fx = Math.sin(boat.angle);
    const fy = Math.cos(boat.angle);
    boat.vx += fx * thrust;
    boat.vy += fy * thrust;
    if (!isBoost) {
      boat.stamina = Math.min(100, boat.stamina + 6.0);
    }

    const tipX = boat.x + Math.cos(boat.angle) * 44;
    const tipY = boat.y - Math.sin(boat.angle) * 44;
    events.push({ type: 'splash_right', x: tipX, y: tipY, streak: boat.rightStreak });

    if (nowMs - boat.lastLeftPressMs < syncWindowMs) {
      boat.lastLeftPressMs = -9999;
      boat.lastRightPressMs = -9999;
      boat.syncCount++;
      boat.score += 120;
      if (!isBoost) {
        boat.stamina = Math.min(100, boat.stamina + 9);
      }
      boat.angVel *= 0.12;
      boat.vx += Math.sin(boat.angle) * 155;
      boat.vy += Math.cos(boat.angle) * 155;
      events.push({
        type: 'sync',
        x: boat.x,
        y: boat.y + 48,
        text: 'SYNC! +120',
        color: '#FDE047',
      });
    }
  }

  return events;
}

/** Activate 1-click 5-second Turbo Boost at 100% Stamina */
export function activateBangkaBoost(boat: BangkaBoatPhysicsState): BangkaSimEvent | null {
  if (boat.stamina < 100 || boat.boostTimer > 0) return null;
  boat.stamina = 0;
  boat.boostTimer = 5.0;
  boat.score += 250;
  return {
    type: 'boost',
    x: boat.x,
    y: boat.y + 56,
    text: 'TURBO BOOST!',
    color: '#FACC15',
  };
}

/**
 * Shared physics tick used by both Single Player (60Hz) and Server Multiplayer (25Hz).
 * Enforces the 3-life crash rule with brief invulnerability cooldown so 1 hit = 1 life lost.
 */
export function stepBangkaPhysics(
  boat: BangkaBoatPhysicsState,
  world: BangkaWorldCache,
  collectedIds: Set<string>,
  smashedIds: Set<string>,
  dt: number,
): BangkaSimEvent[] {
  const events: BangkaSimEvent[] = [];
  const seedOffset = world.subMode === 'race' ? 0 : world.seed;
  const prevMilestone = Math.floor(boat.distanceMeters / 500);

  boat.bobPhase += dt * 3.8;
  boat.elapsedTime += dt;
  if (boat.leftCooldown > 0) boat.leftCooldown = Math.max(0, boat.leftCooldown - dt);
  if (boat.rightCooldown > 0) boat.rightCooldown = Math.max(0, boat.rightCooldown - dt);
  if (boat.leftOarAnim > 0) boat.leftOarAnim = Math.max(0, boat.leftOarAnim - dt * 3.6);
  if (boat.rightOarAnim > 0) boat.rightOarAnim = Math.max(0, boat.rightOarAnim - dt * 3.6);
  if (boat.hitFlash > 0) boat.hitFlash = Math.max(0, boat.hitFlash - dt * 2.5);
  if (boat.invulnTimer > 0) boat.invulnTimer = Math.max(0, boat.invulnTimer - dt);

  // Gentle ocean swell forward (subtle speed ramp in Infinite Sea)
  const infiniteSwellBonus =
    world.subMode === 'infinite' ? Math.min(72, boat.y / 280) : 0;
  boat.vy += (32 + infiniteSwellBonus * 0.45) * dt;

  // Turbo boost thrust (5 seconds of smooth high-speed surge)
  if (boat.boostTimer > 0) {
    boat.boostTimer = Math.max(0, boat.boostTimer - dt);
    boat.vx += Math.sin(boat.angle) * 435 * dt;
    boat.vy += Math.cos(boat.angle) * 435 * dt;
  }

  // Real outrigger hydrodynamics: update heading first, then let the keel carve velocity along the bow
  boat.angVel *= Math.pow(0.085, dt);
  boat.angle += boat.angVel * dt;
  const maxAngle = 1.28;
  if (boat.angle > maxAngle) {
    boat.angle = maxAngle;
    boat.angVel *= -0.15;
  }
  if (boat.angle < -maxAngle) {
    boat.angle = -maxAngle;
    boat.angVel *= -0.15;
  }

  const fx = Math.sin(boat.angle);
  const fy = Math.cos(boat.angle);
  const rx = Math.cos(boat.angle);
  const ry = -Math.sin(boat.angle);

  // Decompose hull velocity into bow-aligned forward speed and sideways leeway
  const rawForward = boat.vx * fx + boat.vy * fy;
  const rawLateral = boat.vx * rx + boat.vy * ry;
  const speedMag = Math.hypot(boat.vx, boat.vy);

  // Keel carving: redirect most forward momentum along the new bow heading so turns carve real water arcs
  let forwardVel = rawForward >= 0 ? rawForward * 0.42 + speedMag * 0.58 : rawForward;
  let lateralVel = rawLateral * Math.pow(0.018, dt);

  // Gentle hydrodynamic weathervaning when gliding straight without active turning
  if (Math.abs(boat.angVel) < 0.12 && boat.leftOarAnim <= 0 && boat.rightOarAnim <= 0) {
    boat.angle *= Math.pow(0.72, dt);
  }

  const maxSpeed =
    (boat.boostTimer > 0 ? 590 : 420) +
    (world.subMode === 'infinite' ? Math.min(115, boat.y / 210) : 0);
  // Realistic water glide drag (heavier drag at higher speed)
  const glideDrag = Math.pow(0.36, dt) * (1 - Math.min(0.22, (Math.abs(forwardVel) / 1400) * dt));
  forwardVel *= glideDrag;
  if (forwardVel > maxSpeed) forwardVel = maxSpeed;
  if (forwardVel < -90) forwardVel = -90;

  boat.vx = fx * forwardVel + rx * lateralVel;
  boat.vy = fy * forwardVel + ry * lateralVel;

  boat.x += boat.vx * dt;
  boat.y += boat.vy * dt;
  if (boat.y < 0) boat.y = 0;

  // Distance & subtle survival score in Infinite mode
  const nextDist = Math.max(boat.distanceMeters, Math.floor(boat.y / 10));
  if (nextDist > boat.distanceMeters) {
    if (world.subMode === 'infinite') {
      boat.score += (nextDist - boat.distanceMeters) * 2;
    }
    boat.distanceMeters = nextDist;
  }
  const nextMilestone = Math.floor(boat.distanceMeters / 500);
  if (world.subMode === 'infinite' && nextMilestone > prevMilestone && nextMilestone > 0) {
    const bonus = 300;
    boat.score += bonus;
    events.push({
      type: 'milestone',
      x: boat.x,
      y: boat.y + 60,
      text: `${nextMilestone * 500}m! +${bonus}`,
      color: '#34D399',
    });
  }

  // Keep smoothly inside the wide buoy sea lane lines (soft bounce, does NOT cost a life)
  const cx = courseCenterX(boat.y, seedOffset);
  const hw = courseHalfWidth(boat.y, world.subMode);
  const laneMargin = 38;
  if (boat.x < cx - hw + laneMargin) {
    boat.x = cx - hw + laneMargin;
    boat.vx = Math.abs(boat.vx) * 0.35 + 46;
    boat.angVel += 0.34;
    if (boat.hitFlash <= 0) {
      boat.hitFlash = 0.25;
      events.push({ type: 'bump_lane', x: boat.x - 18, y: boat.y });
    }
  } else if (boat.x > cx + hw - laneMargin) {
    boat.x = cx + hw - laneMargin;
    boat.vx = -Math.abs(boat.vx) * 0.35 - 46;
    boat.angVel -= 0.34;
    if (boat.hitFlash <= 0) {
      boat.hitFlash = 0.25;
      events.push({ type: 'bump_lane', x: boat.x + 18, y: boat.y });
    }
  }

  // Active nearby chunks for collision checks
  const chunks = world.getChunksInRange(boat.y - 320, boat.y + 320);

  // Collide with Palawan karst mountains — costs 1 LIFE if not invulnerable!
  for (const chunk of chunks) {
    for (const m of chunk.mountains) {
      if (!m.inCourse) continue;
      if (Math.abs(m.y - boat.y) > m.r + 60) continue;
      const dx = boat.x - m.x;
      const dy = boat.y - m.y;
      const minDist = m.r + 20;
      const dSq = dx * dx + dy * dy;
      if (dSq < minDist * minDist && dSq > 0.001) {
        const d = Math.sqrt(dSq);
        const nx = dx / d;
        const ny = dy / d;
        boat.x = m.x + nx * minDist;
        boat.y = m.y + ny * minDist;
        boat.vx = nx * 155;
        boat.vy = Math.min(boat.vy, 45) + ny * 55;
        boat.angVel += nx > 0 ? 0.42 : -0.42;

        if (boat.invulnTimer <= 0) {
          boat.lives = Math.max(0, boat.lives - 1);
          boat.invulnTimer = 1.35;
          boat.hitFlash = 1.0;
          boat.stamina = Math.max(0, boat.stamina - 12);
          events.push({
            type: 'hit_mountain',
            x: boat.x - nx * 14,
            y: boat.y - ny * 14,
            text: boat.lives > 0 ? `CRASH! -1 ❤️` : 'BOAT SUNK!',
            color: '#F87171',
            livesLeft: boat.lives,
          });
          if (boat.lives <= 0) {
            events.push({ type: 'sunk', x: boat.x, y: boat.y });
            return events;
          }
        }
      }
    }
  }

  // Sea current boost pads
  for (const chunk of chunks) {
    for (const r of chunk.rapids) {
      if (Math.abs(boat.x - r.x) < r.w * 0.72 && Math.abs(boat.y - r.y) < r.h * 0.58) {
        boat.vy += 420 * dt;
        boat.stamina = Math.min(100, boat.stamina + 18 * dt);
      }
    }
  }

  // Obstacle collisions — Turbo smashes logs; otherwise costs 1 LIFE (3 hits = sunk!)
  for (const chunk of chunks) {
    for (const o of chunk.obstacles) {
      if (smashedIds.has(o.id) || Math.abs(o.y - boat.y) > 66) continue;
      const dx = boat.x - o.x;
      const dy = boat.y - o.y;
      const hitDist = o.type === 'log' ? 30 : 28;
      if (dx * dx + dy * dy < hitDist * hitDist) {
        if (boat.boostTimer > 0 && o.type === 'log') {
          smashedIds.add(o.id);
          boat.score += 200;
          events.push({
            type: 'smash',
            x: o.x,
            y: o.y + 18,
            text: 'SMASH! +200',
            color: '#FB923C',
            id: o.id,
          });
        } else if (boat.invulnTimer <= 0) {
          smashedIds.add(o.id);
          boat.lives = Math.max(0, boat.lives - 1);
          boat.invulnTimer = 1.35;
          boat.hitFlash = 1.0;
          boat.vy = Math.min(boat.vy, 70) - 65;
          boat.vx += dx >= 0 ? 95 : -95;
          boat.stamina = Math.max(0, boat.stamina - 10);
          events.push({
            type: 'hit_obstacle',
            x: boat.x,
            y: boat.y + 36,
            text: boat.lives > 0 ? `HIT! -1 ❤️` : 'BOAT SUNK!',
            color: '#F87171',
            livesLeft: boat.lives,
            id: o.id,
          });
          if (boat.lives <= 0) {
            events.push({ type: 'sunk', x: boat.x, y: boat.y });
            return events;
          }
        }
      }
    }
  }

  // Collectibles
  for (const chunk of chunks) {
    for (const c of chunk.collectibles) {
      if (collectedIds.has(c.id)) continue;
      const dx = boat.x - c.x;
      const dy = boat.y - c.y;
      if (dx * dx + dy * dy < (c.r + 28) * (c.r + 28)) {
        collectedIds.add(c.id);
        if (c.type === 'star') {
          boat.score += 300;
          boat.stamina = Math.min(100, boat.stamina + 18);
          events.push({
            type: 'star',
            x: c.x,
            y: c.y + 18,
            text: '+300 ★',
            color: '#FDE047',
            id: c.id,
          });
        } else {
          boat.coins += 1;
          boat.score += 100;
          boat.stamina = Math.min(100, boat.stamina + 6);
          events.push({
            type: 'coin',
            x: c.x,
            y: c.y + 14,
            text: '+100',
            color: '#FDE047',
            id: c.id,
          });
        }
      }
    }
  }

  // Finish Line check in Race mode
  if (world.subMode === 'race' && boat.y >= BANGKA_COURSE_LENGTH) {
    boat.y = BANGKA_COURSE_LENGTH;
    boat.distanceMeters = Math.floor(BANGKA_COURSE_LENGTH / 10);
    events.push({ type: 'finish', x: boat.x, y: boat.y });
  }

  return events;
}
