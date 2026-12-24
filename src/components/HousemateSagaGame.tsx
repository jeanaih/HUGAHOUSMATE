import { ArrowLeft, Check, ChevronRight, Clock, Coins, Play, RotateCcw, Snowflake, Star, Trophy, Zap } from 'lucide-react';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import {
  emptySagaBoosters,
  type SagaBoosterId,
  type SagaBoosterInventory,
} from '../game/sagaBoosters';
import { sound } from '../game/sound';
import { CastAvatar } from './CastAvatar';
import {
  DominoZapSvg,
  DoweeDonutSvg,
  FudgeeBarrSvg,
  PizzaBombSvg,
} from './SagaBoosterIcons';

const GRID_SIZE = 8;
const CAST_KINDS = ['gehlee', 'jeo', 'nathan', 'ronnie', 'victoria', 'primo', 'mikee'] as const;
type CastKind = (typeof CAST_KINDS)[number];
type SpecialKind =
  | 'none'
  | 'fudgee_h'
  | 'fudgee_v'
  | 'pizza_bomb'
  | 'donut_cross'
  | 'domino_zap';

type BoosterId = SagaBoosterId;

export type SagaStageId = 'moves' | 'timed';

export interface SagaStageDef {
  id: SagaStageId;
  label: string;
  subtitle: string;
  hasTimer: boolean;
  baseCoinReward: number;
  accent: string;
}

export const SAGA_STAGES: SagaStageDef[] = [
  {
    id: 'moves',
    label: 'Moves Mode',
    subtitle: 'No Timer · Varies per Level',
    hasTimer: false,
    baseCoinReward: 55,
    accent: '#7C3AED',
  },
  {
    id: 'timed',
    label: 'Timed Mode',
    subtitle: 'Timer + Moves · Varies per Level',
    hasTimer: true,
    baseCoinReward: 95,
    accent: '#D92654',
  },
];

export interface CollectGoalDef {
  kind: CastKind;
  target: number;
}

export interface SagaLevelDef {
  level: number;
  title: string;
  tagline: string;
  baseMoves: number;
  timeLimitSec: number | null;
  minScore: number;
  iceLayout: number[][]; // 8x8 matrix: 0 = clear, 1 = frost ice, 2 = thick glacier ice
  collectGoals: CollectGoalDef[];
}

function formatSagaClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function emptyIceGrid(): number[][] {
  return Array.from({ length: GRID_SIZE }, () => Array.from({ length: GRID_SIZE }, () => 0));
}

function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates a fresh RANDOM 8x8 ice layout per level that scales progressively harder:
 * - Level 1 starts easy (6–8 thin 1-layer frost tiles in the inner board).
 * - Higher levels increase total ice tile count (up to 44/64), unlock tougher outer edges/corners,
 *   and upgrade an increasing share of tiles into thick 2-layer Glacier Ice.
 */
function buildRandomIcePattern(level: number): number[][] {
  const lv = Math.max(1, Math.floor(level));
  const g = emptyIceGrid();

  // Progressive total ice tiles: 6–8 on LV.1 -> ~14 on LV.5 -> ~24 on LV.10 -> ~34 on LV.18 -> max 44
  const baseCount = Math.min(42, 6 + Math.round((lv - 1) * 1.9));
  const variance = lv <= 2 ? 2 : 3;
  const targetCount = Math.min(
    44,
    Math.max(6, baseCount + Math.floor(Math.random() * (variance + 1))),
  );

  // Progressive thick 2-layer Glacier Ice count (0 on LV.1, climbs smoothly up to ~68% of ice)
  let thickRatio = 0;
  if (lv === 2) thickRatio = 0.12;
  else if (lv === 3) thickRatio = 0.2;
  else if (lv <= 6) thickRatio = 0.25 + (lv - 4) * 0.06;
  else if (lv <= 12) thickRatio = 0.4 + (lv - 7) * 0.035;
  else thickRatio = Math.min(0.68, 0.58 + (lv - 13) * 0.015);
  const thickTarget =
    lv === 1 ? 0 : Math.min(targetCount, Math.max(1, Math.round(targetCount * thickRatio)));

  // Early levels stay inside the easier inner 6x6; LV.4+ increasingly include tougher edges & corners
  const allowOuterEdges = lv >= 4;
  const allowCorners = lv >= 7;

  const isCellAllowed = (r: number, c: number): boolean => {
    const onEdge = r === 0 || r === GRID_SIZE - 1 || c === 0 || c === GRID_SIZE - 1;
    const isCorner = (r === 0 || r === GRID_SIZE - 1) && (c === 0 || c === GRID_SIZE - 1);
    if (isCorner && !allowCorners) return false;
    if (onEdge && !allowOuterEdges) return false;
    return true;
  };

  const picked: Array<{ r: number; c: number }> = [];
  const pickedKeys = new Set<string>();
  const addCell = (r: number, c: number): boolean => {
    if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return false;
    if (!isCellAllowed(r, c)) return false;
    const key = `${r},${c}`;
    if (pickedKeys.has(key)) return false;
    pickedKeys.add(key);
    picked.push({ r, c });
    return true;
  };

  // Pick one of 4 distinct random layout styles so every level feels fresh
  const styleRoll = Math.floor(Math.random() * 4);

  if (styleRoll === 0) {
    // Style 0: Symmetric Mirror Puzzle (pick random cells on half/quadrant and mirror cleanly)
    const mirrorMode = Math.floor(Math.random() * 3); // 0 = H-mirror, 1 = V-mirror, 2 = 4-way
    const pool: Array<{ r: number; c: number }> = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (!isCellAllowed(r, c)) continue;
        if (mirrorMode === 0 && c < GRID_SIZE / 2) pool.push({ r, c });
        else if (mirrorMode === 1 && r < GRID_SIZE / 2) pool.push({ r, c });
        else if (mirrorMode === 2 && r < GRID_SIZE / 2 && c < GRID_SIZE / 2) pool.push({ r, c });
      }
    }
    shuffleInPlace(pool);
    for (const cell of pool) {
      if (picked.length >= targetCount) break;
      const group: Array<{ r: number; c: number }> = [cell];
      if (mirrorMode === 0) group.push({ r: cell.r, c: GRID_SIZE - 1 - cell.c });
      else if (mirrorMode === 1) group.push({ r: GRID_SIZE - 1 - cell.r, c: cell.c });
      else {
        group.push(
          { r: cell.r, c: GRID_SIZE - 1 - cell.c },
          { r: GRID_SIZE - 1 - cell.r, c: cell.c },
          { r: GRID_SIZE - 1 - cell.r, c: GRID_SIZE - 1 - cell.c },
        );
      }
      for (const pt of group) {
        if (picked.length < targetCount) addCell(pt.r, pt.c);
      }
    }
  } else if (styleRoll === 1) {
    // Style 1: Organic Connected Glacier Cluster (random seed + random neighbor growth)
    const seedR = 2 + Math.floor(Math.random() * 4);
    const seedC = 2 + Math.floor(Math.random() * 4);
    addCell(seedR, seedC);
    const frontier: Array<{ r: number; c: number }> = [{ r: seedR, c: seedC }];
    while (picked.length < targetCount && frontier.length > 0) {
      const idx = Math.floor(Math.random() * frontier.length);
      const cur = frontier[idx];
      const dirs = shuffleInPlace([
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ]);
      let grew = false;
      for (const [dr, dc] of dirs) {
        if (addCell(cur.r + dr, cur.c + dc)) {
          frontier.push({ r: cur.r + dr, c: cur.c + dc });
          grew = true;
          break;
        }
      }
      if (!grew) frontier.splice(idx, 1);
    }
  } else if (styleRoll === 2) {
    // Style 2: Scattered Frost Islands (2–4 random pockets growing independently)
    const islandCount = lv <= 3 ? 2 : lv <= 8 ? 3 : 4;
    const seeds: Array<{ r: number; c: number }> = [];
    for (let i = 0; i < islandCount * 4 && seeds.length < islandCount; i++) {
      const r = allowOuterEdges ? Math.floor(Math.random() * GRID_SIZE) : 1 + Math.floor(Math.random() * 6);
      const c = allowOuterEdges ? Math.floor(Math.random() * GRID_SIZE) : 1 + Math.floor(Math.random() * 6);
      if (addCell(r, c)) seeds.push({ r, c });
    }
    const frontier = [...seeds];
    while (picked.length < targetCount && frontier.length > 0) {
      const idx = Math.floor(Math.random() * frontier.length);
      const cur = frontier[idx];
      const dirs = shuffleInPlace([
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ]);
      let grew = false;
      for (const [dr, dc] of dirs) {
        if (addCell(cur.r + dr, cur.c + dc)) {
          frontier.push({ r: cur.r + dr, c: cur.c + dc });
          grew = true;
          break;
        }
      }
      if (!grew) frontier.splice(idx, 1);
    }
  } else {
    // Style 3: Random Frost Bands / Diagonals (random rows, cols, or diagonal ribbons with gaps)
    const bandMode = Math.floor(Math.random() * 3);
    const candidates: Array<{ r: number; c: number }> = [];
    if (bandMode === 0) {
      const rows = shuffleInPlace(allowOuterEdges ? [0, 1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5, 6]);
      for (const r of rows) {
        const cols = shuffleInPlace([0, 1, 2, 3, 4, 5, 6, 7]);
        for (const c of cols) {
          if (isCellAllowed(r, c)) candidates.push({ r, c });
        }
      }
    } else if (bandMode === 1) {
      const cols = shuffleInPlace(allowOuterEdges ? [0, 1, 2, 3, 4, 5, 6, 7] : [1, 2, 3, 4, 5, 6]);
      for (const c of cols) {
        const rows = shuffleInPlace([0, 1, 2, 3, 4, 5, 6, 7]);
        for (const r of rows) {
          if (isCellAllowed(r, c)) candidates.push({ r, c });
        }
      }
    } else {
      const flip = Math.random() < 0.5;
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (!isCellAllowed(r, c)) continue;
          const diagVal = flip ? r + c : r - c + 7;
          if (diagVal % 2 === 0 || lv >= 6) candidates.push({ r, c });
        }
      }
      shuffleInPlace(candidates);
    }
    for (const cell of candidates) {
      if (picked.length >= targetCount) break;
      addCell(cell.r, cell.c);
    }
  }

  // Fallback fill if any style stopped shy of targetCount
  if (picked.length < targetCount) {
    const rest: Array<{ r: number; c: number }> = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (isCellAllowed(r, c) && !pickedKeys.has(`${r},${c}`)) rest.push({ r, c });
      }
    }
    shuffleInPlace(rest);
    for (const pt of rest) {
      if (picked.length >= targetCount) break;
      addCell(pt.r, pt.c);
    }
  }

  // Assign base 1-layer frost to all picked cells
  for (const { r, c } of picked) {
    g[r][c] = 1;
  }

  // Upgrade thickTarget tiles to 2-layer Glacier Ice (on higher levels bias slightly toward harder outer/core spots)
  const upgradeOrder = shuffleInPlace([...picked]);
  if (lv >= 6) {
    upgradeOrder.sort((a, b) => {
      const aDist = Math.abs(a.r - 3.5) + Math.abs(a.c - 3.5) + Math.random() * 2.2;
      const bDist = Math.abs(b.r - 3.5) + Math.abs(b.c - 3.5) + Math.random() * 2.2;
      return bDist - aDist;
    });
  }
  for (let i = 0; i < Math.min(thickTarget, upgradeOrder.length); i++) {
    const { r, c } = upgradeOrder[i];
    g[r][c] = 2;
  }

  return g;
}

function countIceLayers(iceGrid: number[][]): { tiles: number; thick: number; totalHp: number } {
  let tiles = 0;
  let thick = 0;
  let totalHp = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const v = iceGrid[r]?.[c] ?? 0;
      if (v > 0) {
        tiles += 1;
        totalHp += v;
        if (v >= 2) thick += 1;
      }
    }
  }
  return { tiles, thick, totalHp };
}

function getLevelDef(level: number, stageId: SagaStageId): SagaLevelDef {
  const lv = Math.max(1, Math.floor(level));
  const isTimed = stageId === 'timed';
  const iceLayout = buildRandomIcePattern(lv);
  const { tiles: iceTiles, thick: thickTiles, totalHp } = countIceLayers(iceLayout);

  // Pick randomized optional side goals as levels climb (while ALWAYS keeping escalating random ice!)
  const shuffledKinds = shuffleInPlace([...CAST_KINDS]);
  const collectGoals: CollectGoalDef[] = [];
  let minScore = 0;

  if (lv >= 2 && lv % 3 === 2) {
    // Ice + 1 random Housemate Collect goal
    const amt = Math.min(34, 10 + Math.floor(lv * 1.4) + (isTimed ? 2 : 0));
    collectGoals.push({ kind: shuffledKinds[0], target: amt });
  } else if (lv >= 5 && lv % 5 === 0) {
    // Boss Frost Vault: Heavy Ice + Target Score!
    minScore = 1800 + (lv - 1) * 320;
  } else if (lv >= 6 && lv % 4 === 0) {
    // Ice + 2 random Housemate Collect goals
    const amt = Math.min(28, 8 + Math.floor(lv * 1.1) + (isTimed ? 2 : 0));
    collectGoals.push(
      { kind: shuffledKinds[0], target: amt },
      { kind: shuffledKinds[1], target: amt },
    );
  }

  // Fair but escalating move budget: higher levels demand tighter combos as ice HP rises
  const difficultyTighten = Math.min(7, Math.floor((lv - 1) / 3));
  const iceMoveAllowance = Math.min(10, Math.floor(totalHp / 7));
  const rawMoves = 22 + iceMoveAllowance - difficultyTighten - (isTimed ? 2 : 0);
  const baseMoves = Math.max(16, Math.min(29, rawMoves));

  // Timed Mode gets tighter as levels rise while still giving enough time for heavy glacier boards
  const timeLimitSec = isTimed
    ? Math.max(60, Math.min(110, 88 + Math.floor(iceTiles / 6) * 4 - Math.min(28, (lv - 1) * 2)))
    : null;

  const isBoss = lv % 5 === 0;
  const titlePool = isBoss
    ? ['Kuya Frozen Vault', 'Blizzard Boss Room', 'Deep Freeze Finale', 'Absolute Zero Vault']
    : lv <= 2
      ? ['Frosty Living Room', 'Chilly Morning Warm-Up', 'Snowy Sofa Match']
      : lv <= 6
        ? ['Glacier Hallway', 'Frozen Kitchen Chill', 'Ice & Housemates', 'Frosty Task Room']
        : ['Permafrost Den', 'Glacier Storm', 'Sub-Zero Confession', 'Crystal Frost Maze'];
  const title = titlePool[Math.floor(Math.random() * titlePool.length)];

  const tagline =
    thickTiles > 0 && collectGoals.length > 0
      ? `Crack ${thickTiles} thick glacier blocks and collect target housemates!`
      : minScore > 0
        ? `Boss stage! Break every ice block and reach ${minScore.toLocaleString()} pts!`
        : thickTiles > 0
          ? `Thick blue glacier ice takes 2 hits to shatter — combo up!`
          : 'Match over the ice blocks to shatter every frost tile!';

  return {
    level: lv,
    title,
    tagline,
    baseMoves,
    timeLimitSec,
    minScore,
    iceLayout,
    collectGoals,
  };
}

function countRemainingIce(iceGrid: number[][]): number {
  let total = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if ((iceGrid[r]?.[c] ?? 0) > 0) total += 1;
    }
  }
  return total;
}

interface TileCell {
  uid: number;
  kind: CastKind;
  special: SpecialKind;
  isNew?: boolean;
}

interface SwapAnim {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
  reversing: boolean;
}

interface BeamEffect {
  id: number;
  type: 'row' | 'col' | 'cross' | 'bomb' | 'prism';
  r: number;
  c: number;
  color: string;
}

interface LightningArc {
  id: number;
  fromR: number;
  fromC: number;
  toR: number;
  toC: number;
  color: string;
}

interface PopRing {
  id: number;
  r: number;
  c: number;
  color: string;
}

interface ScorePopup {
  id: number;
  text: string;
  sub?: string;
  color: string;
}

const CAST_COLORS: Record<CastKind, string> = {
  gehlee: '#F59E0B',
  jeo: '#E83663',
  nathan: '#DC2626',
  ronnie: '#2563EB',
  victoria: '#EC4899',
  primo: '#8B5CF6',
  mikee: '#10B981',
};

let nextTileUid = 1;
let nextFxId = 1;

function randomKind(exclude?: CastKind[]): CastKind {
  const pool = exclude
    ? CAST_KINDS.filter((k) => !exclude.includes(k))
    : [...CAST_KINDS];
  return pool[Math.floor(Math.random() * pool.length)] ?? CAST_KINDS[0];
}

function createInitialBoard(): TileCell[][] {
  const grid: TileCell[][] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    const row: TileCell[] = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      const forbidden: CastKind[] = [];
      if (c >= 2 && row[c - 1].kind === row[c - 2].kind) forbidden.push(row[c - 1].kind);
      if (r >= 2 && grid[r - 1][c].kind === grid[r - 2][c].kind) forbidden.push(grid[r - 1][c].kind);
      row.push({ uid: nextTileUid++, kind: randomKind(forbidden), special: 'none', isNew: false });
    }
    grid.push(row);
  }
  return grid;
}

interface MatchRun {
  cells: Array<{ r: number; c: number }>;
  kind: CastKind;
  orientation: 'h' | 'v';
}

function findMatchRuns(grid: (TileCell | null)[][]): MatchRun[] {
  const runs: MatchRun[] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    let c = 0;
    while (c < GRID_SIZE) {
      const cell = grid[r][c];
      if (!cell) {
        c++;
        continue;
      }
      let end = c + 1;
      while (end < GRID_SIZE && grid[r][end]?.kind === cell.kind) end++;
      if (end - c >= 3) {
        const cells: Array<{ r: number; c: number }> = [];
        for (let k = c; k < end; k++) cells.push({ r, c: k });
        runs.push({ cells, kind: cell.kind, orientation: 'h' });
      }
      c = end;
    }
  }
  for (let c = 0; c < GRID_SIZE; c++) {
    let r = 0;
    while (r < GRID_SIZE) {
      const cell = grid[r][c];
      if (!cell) {
        r++;
        continue;
      }
      let end = r + 1;
      while (end < GRID_SIZE && grid[end][c]?.kind === cell.kind) end++;
      if (end - r >= 3) {
        const cells: Array<{ r: number; c: number }> = [];
        for (let k = r; k < end; k++) cells.push({ r: k, c });
        runs.push({ cells, kind: cell.kind, orientation: 'v' });
      }
      r = end;
    }
  }
  return runs;
}

function findBestHintMove(
  grid: TileCell[][],
): [{ r: number; c: number }, { r: number; c: number }] | null {
  let bestPair: [{ r: number; c: number }, { r: number; c: number }] | null = null;
  let bestScore = -1;

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      for (const [dr, dc] of [
        [0, 1],
        [1, 0],
      ]) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= GRID_SIZE || nc >= GRID_SIZE) continue;
        const a = grid[r][c];
        const b = grid[nr][nc];
        const centerDist = Math.hypot((r + nr) / 2 - 3.5, (c + nc) / 2 - 3.5);
        const proximityBonus = Math.max(0, 6 - centerDist);

        if (a.special === 'domino_zap' || b.special === 'domino_zap') {
          const score = 120 + proximityBonus;
          if (score > bestScore) {
            bestScore = score;
            bestPair = [
              { r, c },
              { r: nr, c: nc },
            ];
          }
          continue;
        }
        if (a.special !== 'none' && b.special !== 'none') {
          const score = 110 + proximityBonus;
          if (score > bestScore) {
            bestScore = score;
            bestPair = [
              { r, c },
              { r: nr, c: nc },
            ];
          }
          continue;
        }

        const copy = grid.map((row) => [...row]);
        copy[r][c] = b;
        copy[nr][nc] = a;
        const runs = findMatchRuns(copy);
        if (runs.length > 0) {
          const totalMatched = runs.reduce((acc, run) => acc + run.cells.length, 0);
          const hasSpecial = a.special !== 'none' || b.special !== 'none' ? 20 : 0;
          const score = totalMatched * 10 + hasSpecial + proximityBonus;
          if (score > bestScore) {
            bestScore = score;
            bestPair = [
              { r, c },
              { r: nr, c: nc },
            ];
          }
        }
      }
    }
  }
  return bestPair;
}

function hasAnyValidMove(grid: TileCell[][]): boolean {
  return findBestHintMove(grid) !== null;
}

function SpecialTileIcon({
  special,
  className = 'w-6 h-6',
}: {
  special: SpecialKind;
  className?: string;
}) {
  if (special === 'pizza_bomb') return <PizzaBombSvg className={className} />;
  if (special === 'fudgee_h') return <FudgeeBarrSvg orientation="h" className={className} />;
  if (special === 'fudgee_v') return <FudgeeBarrSvg orientation="v" className={className} />;
  if (special === 'donut_cross') return <DoweeDonutSvg className={className} />;
  if (special === 'domino_zap') return <DominoZapSvg className={className} />;
  return null;
}

/** Build a jagged lightning SVG polyline between two percentage coords (0..100). */
function buildJaggedBoltPoints(x1: number, y1: number, x2: number, y2: number, segments = 6): string {
  const pts: string[] = [`${x1.toFixed(1)},${y1.toFixed(1)}`];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const jitter = (i % 2 === 0 ? 1 : -1) * Math.min(4.2, len * 0.08);
    const px = x1 + dx * t + nx * jitter;
    const py = y1 + dy * t + ny * jitter;
    pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
  }
  pts.push(`${x2.toFixed(1)},${y2.toFixed(1)}`);
  return pts.join(' ');
}

interface HousemateSagaGameProps {
  initialStageId?: SagaStageId;
  initialLevel?: number;
  equippedSkins?: Record<string, string>;
  boosterInventory?: SagaBoosterInventory;
  onConsumeBooster?: (id: SagaBoosterId) => void;
  onClose: () => void;
  onCompleteMatch: (
    won: boolean,
    coinsEarned: number,
    meta?: { score?: number; stars?: number; stageId?: SagaStageId; clearedLevel?: number },
  ) => void;
}

export function HousemateSagaGame({
  initialStageId = 'moves',
  initialLevel = 1,
  equippedSkins,
  boosterInventory,
  onConsumeBooster,
  onClose,
  onCompleteMatch,
}: HousemateSagaGameProps) {
  const startStageId: SagaStageId = initialStageId === 'timed' ? 'timed' : 'moves';
  const startLevel = Math.max(1, Math.floor(initialLevel || 1));

  const [stageId, setStageId] = useState<SagaStageId>(startStageId);
  const stage = SAGA_STAGES.find((s) => s.id === stageId) ?? SAGA_STAGES[0];
  const ownedBoosters = boosterInventory ?? emptySagaBoosters();

  const [levelNum, setLevelNum] = useState<number>(startLevel);
  const [levelDef, setLevelDef] = useState<SagaLevelDef>(() => getLevelDef(startLevel, startStageId));

  const [showPreStart, setShowPreStart] = useState(true);
  const [board, setBoard] = useState<TileCell[][]>(() => createInitialBoard());
  const [iceGrid, setIceGrid] = useState<number[][]>(() => levelDef.iceLayout.map((row) => [...row]));
  const [collectCounts, setCollectCounts] = useState<Record<string, number>>({});
  const [crackingKeys, setCrackingKeys] = useState<Set<string>>(() => new Set());
  const [selected, setSelected] = useState<{ r: number; c: number } | null>(null);
  const [armedBooster, setArmedBooster] = useState<BoosterId | null>(null);
  const [usedBoosters, setUsedBoosters] = useState<Set<BoosterId>>(() => new Set());
  const [swapping, setSwapping] = useState<SwapAnim | null>(null);
  const [busy, setBusy] = useState(false);
  const [boardShake, setBoardShake] = useState(false);

  const [score, setScore] = useState(0);
  const [movesLeft, setMovesLeft] = useState(levelDef.baseMoves);
  const [timeLeft, setTimeLeft] = useState<number | null>(levelDef.timeLimitSec);
  const [lossReason, setLossReason] = useState<'moves' | 'time' | null>(null);
  const [bestCombo, setBestCombo] = useState(1);
  const [poppingKeys, setPoppingKeys] = useState<Set<string>>(() => new Set());
  const [beams, setBeams] = useState<BeamEffect[]>([]);
  const [lightningArcs, setLightningArcs] = useState<LightningArc[]>([]);
  const [popRings, setPopRings] = useState<PopRing[]>([]);
  const [popup, setPopup] = useState<ScorePopup | null>(null);
  const [gameOver, setGameOver] = useState<'won' | 'lost' | null>(null);
  const [earnedCoins, setEarnedCoins] = useState(0);
  const [hintPair, setHintPair] = useState<
    [{ r: number; c: number }, { r: number; c: number }] | null
  >(null);
  const [idleNonce, setIdleNonce] = useState(0);

  const swipeStartRef = useRef<{ r: number; c: number; x: number; y: number; pointerId: number } | null>(null);
  const suppressNextClickRef = useRef(false);
  const reportedRef = useRef(false);
  const scoreRef = useRef(0);
  scoreRef.current = score;
  const iceGridRef = useRef<number[][]>(iceGrid);
  iceGridRef.current = iceGrid;
  const collectCountsRef = useRef<Record<string, number>>(collectCounts);
  collectCountsRef.current = collectCounts;

  const markPlayerActive = useCallback(() => {
    setHintPair(null);
    setIdleNonce((n) => n + 1);
  }, []);

  // Show nearest valid swap hint after 5 seconds of player idle
  useEffect(() => {
    if (showPreStart || gameOver || busy || armedBooster) {
      setHintPair(null);
      return;
    }
    const timer = window.setTimeout(() => {
      const pair = findBestHintMove(board);
      if (pair) setHintPair(pair);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [board, showPreStart, gameOver, busy, armedBooster, idleNonce]);

  const triggerShake = useCallback(() => {
    setBoardShake(true);
    window.setTimeout(() => setBoardShake(false), 320);
  }, []);

  const resetGame = useCallback(
    (nextStageId?: SagaStageId, skipSplash = false, nextLevelNum?: number) => {
      const chosenId = nextStageId ?? stageId;
      const chosenLevel = nextLevelNum ?? levelNum;
      const nextDef = getLevelDef(chosenLevel, chosenId);
      if (nextStageId) setStageId(nextStageId);
      if (nextLevelNum !== undefined) setLevelNum(chosenLevel);
      setLevelDef(nextDef);
      const nextIce = nextDef.iceLayout.map((row) => [...row]);
      setBoard(createInitialBoard());
      setIceGrid(nextIce);
      iceGridRef.current = nextIce;
      setCollectCounts({});
      collectCountsRef.current = {};
      setCrackingKeys(new Set());
      setSelected(null);
      setArmedBooster(null);
      setUsedBoosters(new Set());
      setSwapping(null);
      setBusy(false);
      setBoardShake(false);
      setHintPair(null);
      setIdleNonce((n) => n + 1);
      setScore(0);
      scoreRef.current = 0;
      setMovesLeft(nextDef.baseMoves);
      setTimeLeft(nextDef.timeLimitSec);
      setLossReason(null);
      setBestCombo(1);
      setPoppingKeys(new Set());
      setBeams([]);
      setLightningArcs([]);
      setPopRings([]);
      setPopup(null);
      setGameOver(null);
      setEarnedCoins(0);
      reportedRef.current = false;
      setShowPreStart(!skipSplash);
      sound.playClick();
    },
    [stageId, levelNum],
  );

  const showBanner = useCallback((text: string, color: string, sub?: string) => {
    const id = nextFxId++;
    setPopup({ id, text, sub, color });
    window.setTimeout(() => {
      setPopup((prev) => (prev?.id === id ? null : prev));
    }, 980);
  }, []);

  const spawnBeams = useCallback((nextBeams: BeamEffect[]) => {
    if (nextBeams.length === 0) return;
    setBeams((prev) => [...prev, ...nextBeams]);
    window.setTimeout(() => {
      const ids = new Set(nextBeams.map((b) => b.id));
      setBeams((prev) => prev.filter((b) => !ids.has(b.id)));
    }, 520);
  }, []);

  const spawnLightningArcs = useCallback((arcs: LightningArc[]) => {
    if (arcs.length === 0) return;
    setLightningArcs((prev) => [...prev, ...arcs]);
    window.setTimeout(() => {
      const ids = new Set(arcs.map((a) => a.id));
      setLightningArcs((prev) => prev.filter((a) => !ids.has(a.id)));
    }, 540);
  }, []);

  const spawnPopRings = useCallback((rings: PopRing[]) => {
    if (rings.length === 0) return;
    setPopRings((prev) => [...prev, ...rings]);
    window.setTimeout(() => {
      const ids = new Set(rings.map((r) => r.id));
      setPopRings((prev) => prev.filter((r) => !ids.has(r.id)));
    }, 450);
  }, []);

  const finishSaga = useCallback(
    (won: boolean, finalScore: number, remainingMoves: number, reason?: 'moves' | 'time') => {
      if (reportedRef.current) return;
      reportedRef.current = true;
      const moveBonus = won ? remainingMoves * 5 : 0;
      const timeBonus = won && timeLeft !== null ? Math.min(35, Math.floor(timeLeft / 2)) : 0;
      const scoreCoins = Math.floor(finalScore / 130);
      const levelBonus = won ? Math.min(40, (levelNum - 1) * 8) : 0;
      const totalCoins = won
        ? Math.min(220, stage.baseCoinReward + moveBonus + timeBonus + scoreCoins + levelBonus)
        : Math.max(15, Math.floor(finalScore / 200));
      const starsEarned = won
        ? remainingMoves >= 8
          ? 3
          : remainingMoves >= 4
            ? 2
            : 1
        : 0;
      setLossReason(won ? null : reason ?? 'moves');
      setEarnedCoins(totalCoins);
      setGameOver(won ? 'won' : 'lost');
      if (won) sound.playVictory();
      else sound.playBonk(true);
      onCompleteMatch(won, totalCoins, {
        score: finalScore,
        stars: starsEarned,
        stageId,
        clearedLevel: levelNum,
      });
    },
    [stage.baseCoinReward, stageId, levelNum, timeLeft, onCompleteMatch],
  );

  // Countdown timer for Timed Mode
  useEffect(() => {
    if (!stage.hasTimer || showPreStart || gameOver || busy) return;
    if (timeLeft === null) return;
    if (timeLeft <= 0) {
      finishSaga(false, scoreRef.current, movesLeft, 'time');
      return;
    }
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) return 0;
        if (prev <= 10) sound.playTick(true);
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [stage.hasTimer, showPreStart, gameOver, busy, timeLeft, movesLeft, finishSaga]);

  const areLevelGoalsComplete = useCallback(
    (ice: number[][], collected: Record<string, number>, curScore: number): boolean => {
      const iceLeft = countRemainingIce(ice);
      const collectOk = levelDef.collectGoals.every(
        (g) => (collected[g.kind] ?? 0) >= g.target,
      );
      const scoreOk = levelDef.minScore <= 0 || curScore >= levelDef.minScore;
      return iceLeft === 0 && collectOk && scoreOk;
    },
    [levelDef.collectGoals, levelDef.minScore],
  );

  const applyClearSideEffects = useCallback(
    (
      grid: (TileCell | null)[][],
      clearSet: Set<string>,
      extraRings: PopRing[],
    ): { brokeAnyIce: boolean } => {
      let brokeAnyIce = false;
      const nextIce = iceGridRef.current.map((row) => [...row]);
      const nextCollected = { ...collectCountsRef.current };
      const cracked = new Set<string>();

      for (const key of clearSet) {
        const [rs, cs] = key.split(',');
        const r = Number(rs);
        const c = Number(cs);
        const cell = grid[r]?.[c];
        if (cell) {
          nextCollected[cell.kind] = (nextCollected[cell.kind] ?? 0) + 1;
        }
        if ((nextIce[r]?.[c] ?? 0) > 0) {
          nextIce[r][c] = Math.max(0, nextIce[r][c] - 1);
          cracked.add(key);
          brokeAnyIce = true;
          extraRings.push({ id: nextFxId++, r, c, color: '#38BDF8' });
        }
      }

      if (brokeAnyIce) {
        iceGridRef.current = nextIce;
        setIceGrid(nextIce);
        setCrackingKeys(cracked);
        window.setTimeout(() => setCrackingKeys(new Set()), 280);
      }
      collectCountsRef.current = nextCollected;
      setCollectCounts(nextCollected);
      return { brokeAnyIce };
    },
    [],
  );

  /** Expand any special cells inside `clearSet` via BFS chain detonation. */
  const expandSpecialDetonations = useCallback(
    (
      grid: (TileCell | null)[][],
      clearSet: Set<string>,
      newBeams: BeamEffect[],
      newArcs: LightningArc[],
    ) => {
      const queue = Array.from(clearSet);
      const detonated = new Set<string>();
      while (queue.length > 0) {
        const key = queue.shift()!;
        if (detonated.has(key)) continue;
        detonated.add(key);
        const [rStr, cStr] = key.split(',');
        const r = Number(rStr);
        const c = Number(cStr);
        const cell = grid[r]?.[c];
        if (!cell || cell.special === 'none') continue;

        if (cell.special === 'fudgee_h') {
          newBeams.push({ id: nextFxId++, type: 'row', r, c, color: '#38BDF8' });
          for (let col = 0; col < GRID_SIZE; col++) {
            const k = `${r},${col}`;
            if (!clearSet.has(k)) {
              clearSet.add(k);
              queue.push(k);
            }
          }
        } else if (cell.special === 'fudgee_v') {
          newBeams.push({ id: nextFxId++, type: 'col', r, c, color: '#38BDF8' });
          for (let row = 0; row < GRID_SIZE; row++) {
            const k = `${row},${c}`;
            if (!clearSet.has(k)) {
              clearSet.add(k);
              queue.push(k);
            }
          }
        } else if (cell.special === 'donut_cross') {
          newBeams.push({ id: nextFxId++, type: 'cross', r, c, color: '#EC4899' });
          for (let col = 0; col < GRID_SIZE; col++) {
            const k = `${r},${col}`;
            if (!clearSet.has(k)) {
              clearSet.add(k);
              queue.push(k);
            }
          }
          for (let row = 0; row < GRID_SIZE; row++) {
            const k = `${row},${c}`;
            if (!clearSet.has(k)) {
              clearSet.add(k);
              queue.push(k);
            }
          }
        } else if (cell.special === 'pizza_bomb') {
          newBeams.push({ id: nextFxId++, type: 'bomb', r, c, color: '#F97316' });
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = r + dr;
              const nc = c + dc;
              if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
                const k = `${nr},${nc}`;
                if (!clearSet.has(k)) {
                  clearSet.add(k);
                  queue.push(k);
                }
              }
            }
          }
        } else if (cell.special === 'domino_zap') {
          newBeams.push({ id: nextFxId++, type: 'prism', r, c, color: '#FACC15' });
          const targetKind = cell.kind;
          for (let rr = 0; rr < GRID_SIZE; rr++) {
            for (let cc = 0; cc < GRID_SIZE; cc++) {
              if (grid[rr][cc]?.kind === targetKind) {
                const k = `${rr},${cc}`;
                newArcs.push({
                  id: nextFxId++,
                  fromR: r,
                  fromC: c,
                  toR: rr,
                  toC: cc,
                  color: '#FACC15',
                });
                if (!clearSet.has(k)) {
                  clearSet.add(k);
                  queue.push(k);
                }
              }
            }
          }
        }
      }
    },
    [],
  );

  const dropAndRefill = useCallback(
    (grid: (TileCell | null)[][], _allowRareDrop = false): boolean => {
      for (let c = 0; c < GRID_SIZE; c++) {
        let writeRow = GRID_SIZE - 1;
        for (let r = GRID_SIZE - 1; r >= 0; r--) {
          if (grid[r][c] !== null) {
            grid[writeRow][c] = { ...grid[r][c]!, isNew: writeRow !== r };
            if (writeRow !== r) grid[r][c] = null;
            writeRow--;
          }
        }
        for (let r = writeRow; r >= 0; r--) {
          grid[r][c] = {
            uid: nextTileUid++,
            kind: randomKind(),
            special: 'none',
            isNew: true,
          };
        }
      }
      return false;
    },
    [],
  );

  const resolveBoardCascades = useCallback(
    async (
      workingGrid: TileCell[][],
      focusPos: { r: number; c: number },
      movesAfterMove: number,
    ) => {
      let grid: (TileCell | null)[][] = workingGrid.map((row) =>
        row.map((cell) => ({ ...cell, isNew: false })),
      );
      let comboDepth = 0;
      let gainedTotal = 0;

      while (true) {
        const runs = findMatchRuns(grid);
        if (runs.length === 0) break;
        comboDepth += 1;
        setBestCombo((b) => Math.max(b, comboDepth));

        const clearSet = new Set<string>();
        const upgrades = new Map<string, { kind: CastKind; special: SpecialKind }>();
        const newBeams: BeamEffect[] = [];
        const newArcs: LightningArc[] = [];

        // Detect L / T intersections -> Pizza Bomb!
        const cellRunCounts = new Map<string, { h: boolean; v: boolean; kind: CastKind }>();
        for (const run of runs) {
          for (const pos of run.cells) {
            const key = `${pos.r},${pos.c}`;
            const cur = cellRunCounts.get(key) ?? { h: false, v: false, kind: run.kind };
            if (run.orientation === 'h') cur.h = true;
            else cur.v = true;
            cellRunCounts.set(key, cur);
          }
        }

        for (const run of runs) {
          for (const pos of run.cells) clearSet.add(`${pos.r},${pos.c}`);
          if (run.cells.length >= 4) {
            const anchor =
              run.cells.find((p) => p.r === focusPos.r && p.c === focusPos.c) ??
              run.cells[Math.floor(run.cells.length / 2)];
            const special: SpecialKind =
              run.cells.length >= 5
                ? 'domino_zap'
                : run.orientation === 'h'
                  ? 'fudgee_h'
                  : 'fudgee_v';
            upgrades.set(`${anchor.r},${anchor.c}`, { kind: run.kind, special });
          }
        }

        for (const [key, info] of cellRunCounts.entries()) {
          if (info.h && info.v && !upgrades.has(key)) {
            upgrades.set(key, { kind: info.kind, special: 'pizza_bomb' });
          }
        }

        expandSpecialDetonations(grid, clearSet, newBeams, newArcs);

        const rings: PopRing[] = [];
        for (const key of clearSet) {
          const [rs, cs] = key.split(',');
          const r = Number(rs);
          const c = Number(cs);
          const cell = grid[r]?.[c];
          if (cell) {
            rings.push({ id: nextFxId++, r, c, color: CAST_COLORS[cell.kind] });
          }
        }
        const { brokeAnyIce } = applyClearSideEffects(grid, clearSet, rings);
        spawnBeams(newBeams);
        spawnLightningArcs(newArcs);
        spawnPopRings(rings);
        if (newBeams.length > 0 || newArcs.length > 0) {
          triggerShake();
        }

        const stepPoints = clearSet.size * 35 * comboDepth + upgrades.size * 95;
        gainedTotal += stepPoints;
        setScore((s) => s + stepPoints);

        if (upgrades.size > 0) {
          const first = Array.from(upgrades.values())[0];
          const msg =
            first.special === 'domino_zap'
              ? 'HOUSEMATES CHAIN ZAP!'
              : first.special === 'pizza_bomb'
                ? 'PIZZA BOMB FORGED!'
                : 'FUDGEE BARR LINE!';
          showBanner(msg, '#F59E0B', `+${stepPoints}`);
          sound.playHug(Math.min(5, comboDepth + 2), true);
        } else if (newBeams.length > 0 || newArcs.length > 0) {
          showBanner('LIGHTNING BLAST!', '#38BDF8', `+${stepPoints}`);
          sound.playHug(Math.min(5, comboDepth + 2), true);
        } else if (comboDepth >= 2) {
          showBanner(`COMBO ×${comboDepth}!`, '#EC4899', `+${stepPoints}`);
          sound.playHug(Math.min(5, comboDepth + 1), false);
        } else if (brokeAnyIce) {
          showBanner('ICE CRACK!', '#0284C7', `+${stepPoints}`);
          sound.playPickup();
        } else {
          sound.playPickup();
        }

        setPoppingKeys(new Set(clearSet));
        await new Promise((res) => window.setTimeout(res, 230));

        for (const key of clearSet) {
          const [rs, cs] = key.split(',');
          const r = Number(rs);
          const c = Number(cs);
          const up = upgrades.get(key);
          if (up) {
            grid[r][c] = { uid: nextTileUid++, kind: up.kind, special: up.special, isNew: false };
          } else {
            grid[r][c] = null;
          }
        }
        setPoppingKeys(new Set());

        const droppedRare = dropAndRefill(grid, comboDepth >= 2);
        if (droppedRare) {
          showBanner('RARE SNACK DROP!', '#F59E0B');
        }

        setBoard(grid.map((row) => row.map((c) => c!)));
        await new Promise((res) => window.setTimeout(res, 255));
      }

      let finalGrid: TileCell[][] = grid.map((row) =>
        row.map((cell) => ({ ...cell!, isNew: false })),
      );
      if (!hasAnyValidMove(finalGrid)) {
        finalGrid = createInitialBoard();
        showBanner('SHUFFLING BOARD!', '#7C3AED');
      }
      setBoard(finalGrid);

      const finalScore = scoreRef.current + gainedTotal;
      if (areLevelGoalsComplete(iceGridRef.current, collectCountsRef.current, finalScore)) {
        finishSaga(true, finalScore, movesAfterMove);
      } else if (movesAfterMove <= 0) {
        finishSaga(false, finalScore, 0);
      }
    },
    [
      areLevelGoalsComplete,
      applyClearSideEffects,
      finishSaga,
      showBanner,
      spawnBeams,
      spawnLightningArcs,
      spawnPopRings,
      expandSpecialDetonations,
      dropAndRefill,
      triggerShake,
    ],
  );

  /** Click Shop Booster -> Click any Head to UPGRADE that Head with the power-up (0 moves)! */
  const applyArmedBoosterToTile = useCallback(
    (boosterId: BoosterId, r: number, c: number) => {
      if (busy || gameOver || showPreStart) return;
      if (usedBoosters.has(boosterId)) {
        setArmedBooster(null);
        showBanner('1× PER GAME ONLY!', '#B45309', 'Already used this match');
        return;
      }
      const ownedCount = ownedBoosters[boosterId] ?? 0;
      if (ownedCount <= 0) {
        setArmedBooster(null);
        return;
      }

      const targetSpecial: SpecialKind =
        boosterId === 'pizza'
          ? 'pizza_bomb'
          : boosterId === 'fudgee'
            ? 'fudgee_h'
            : boosterId === 'donut'
              ? 'donut_cross'
              : 'domino_zap';

      const currentTile = board[r]?.[c];
      if (!currentTile) return;
      if (currentTile.special === targetSpecial) {
        sound.playClick();
        setArmedBooster(null);
        return;
      }

      markPlayerActive();
      setArmedBooster(null);
      setSelected(null);
      setUsedBoosters((prev) => {
        const next = new Set(prev);
        next.add(boosterId);
        return next;
      });

      // Consume 1 purchased booster from persistent Shop inventory
      onConsumeBooster?.(boosterId);

      // Upgrade the clicked Housemate head with the selected sponsor power-up!
      setBoard((prev) =>
        prev.map((row, rr) =>
          row.map((cell, cc) =>
            rr === r && cc === c ? { ...cell, special: targetSpecial, isNew: false } : cell,
          ),
        ),
      );

      const labelMap: Record<BoosterId, { text: string; color: string }> = {
        fudgee: { text: 'FUDGEE UPGRADED!', color: '#0284C7' },
        pizza: { text: 'PIZZA BOMB READY!', color: '#EA580C' },
        donut: { text: 'DONUT CROSS READY!', color: '#DB2777' },
        domino: { text: 'CHAIN ZAP READY!', color: '#D97706' },
      };
      const fx = labelMap[boosterId];
      spawnPopRings([{ id: nextFxId++, r, c, color: fx.color }]);
      showBanner(fx.text, fx.color, 'Swap to unleash!');
      sound.playHug(4, true);
    },
    [
      busy,
      gameOver,
      showPreStart,
      usedBoosters,
      ownedBoosters,
      onConsumeBooster,
      board,
      markPlayerActive,
      spawnPopRings,
      showBanner,
    ],
  );

  const attemptSwap = useCallback(
    async (r1: number, c1: number, r2: number, c2: number) => {
      if (busy || gameOver || showPreStart) return;
      if (r2 < 0 || r2 >= GRID_SIZE || c2 < 0 || c2 >= GRID_SIZE) return;
      if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;

      setBusy(true);
      setSelected(null);
      setArmedBooster(null);
      markPlayerActive();
      sound.playClick();

      // Animated slide transition
      setSwapping({ r1, c1, r2, c2, reversing: false });
      await new Promise((res) => window.setTimeout(res, 170));

      const cellA = board[r1][c1];
      const cellB = board[r2][c2];

      // Special Case 1: Domino Tile swapped with ANY head -> Forked Chain Lightning wipes all of that housemate!
      if (cellA.special === 'domino_zap' || cellB.special === 'domino_zap') {
        setSwapping(null);
        const targetKind = cellA.special === 'domino_zap' ? cellB.kind : cellA.kind;
        const origin = cellA.special === 'domino_zap' ? { r: r2, c: c2 } : { r: r1, c: c1 };
        const nextMoves = Math.max(0, movesLeft - 1);
        setMovesLeft(nextMoves);

        const nextGrid: (TileCell | null)[][] = board.map((row) =>
          row.map((cell) => ({ ...cell, isNew: false })),
        );
        const clearSet = new Set<string>([`${r1},${c1}`, `${r2},${c2}`]);
        const newBeams: BeamEffect[] = [
          { id: nextFxId++, type: 'prism', r: origin.r, c: origin.c, color: '#FACC15' },
        ];
        const newArcs: LightningArc[] = [];
        const rings: PopRing[] = [];
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            if (nextGrid[r][c]?.kind === targetKind) {
              clearSet.add(`${r},${c}`);
              rings.push({ id: nextFxId++, r, c, color: '#FACC15' });
              newArcs.push({
                id: nextFxId++,
                fromR: origin.r,
                fromC: origin.c,
                toR: r,
                toC: c,
                color: '#FACC15',
              });
            }
          }
        }
        expandSpecialDetonations(nextGrid, clearSet, newBeams, newArcs);
        applyClearSideEffects(nextGrid, clearSet, rings);
        spawnBeams(newBeams);
        spawnLightningArcs(newArcs);
        spawnPopRings(rings);
        triggerShake();

        const pts = clearSet.size * 70;
        setScore((s) => s + pts);
        showBanner('HOUSEMATES CHAIN ZAP!', '#F59E0B', `+${pts}`);
        sound.playHug(5, true);
        setPoppingKeys(clearSet);
        await new Promise((res) => window.setTimeout(res, 290));

        for (const key of clearSet) {
          const [rs, cs] = key.split(',');
          nextGrid[Number(rs)][Number(cs)] = null;
        }
        setPoppingKeys(new Set());
        dropAndRefill(nextGrid, true);
        const filled = nextGrid.map((row) => row.map((c) => c!));
        setBoard(filled);
        await new Promise((res) => window.setTimeout(res, 240));
        await resolveBoardCascades(filled, { r: r2, c: c2 }, nextMoves);
        setBusy(false);
        return;
      }

      // Special Case 2: Swapping ANY two adjacent Special Power-Up tiles -> Mega Cross/Bomb Fusion!
      if (cellA.special !== 'none' && cellB.special !== 'none') {
        setSwapping(null);
        const nextMoves = Math.max(0, movesLeft - 1);
        setMovesLeft(nextMoves);

        const nextGrid: (TileCell | null)[][] = board.map((row) =>
          row.map((cell) => ({ ...cell, isNew: false })),
        );
        const clearSet = new Set<string>([`${r1},${c1}`, `${r2},${c2}`]);
        const newBeams: BeamEffect[] = [
          { id: nextFxId++, type: 'cross', r: r2, c: c2, color: '#EC4899' },
          { id: nextFxId++, type: 'bomb', r: r2, c: c2, color: '#F97316' },
        ];
        const newArcs: LightningArc[] = [];
        for (let col = 0; col < GRID_SIZE; col++) clearSet.add(`${r2},${col}`);
        for (let row = 0; row < GRID_SIZE; row++) clearSet.add(`${row},${c2}`);
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r2 + dr;
            const nc = c2 + dc;
            if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
              clearSet.add(`${nr},${nc}`);
            }
          }
        }
        expandSpecialDetonations(nextGrid, clearSet, newBeams, newArcs);
        const rings: PopRing[] = [];
        for (const key of clearSet) {
          const [rs, cs] = key.split(',');
          rings.push({ id: nextFxId++, r: Number(rs), c: Number(cs), color: '#F97316' });
        }
        applyClearSideEffects(nextGrid, clearSet, rings);

        spawnBeams(newBeams);
        spawnLightningArcs(newArcs);
        spawnPopRings(rings);
        triggerShake();

        const pts = clearSet.size * 75;
        setScore((s) => s + pts);
        showBanner('MEGA SNACK FUSION!', '#EA580C', `+${pts}`);
        sound.playHug(5, true);
        setPoppingKeys(clearSet);
        await new Promise((res) => window.setTimeout(res, 290));

        for (const key of clearSet) {
          const [rs, cs] = key.split(',');
          nextGrid[Number(rs)][Number(cs)] = null;
        }
        setPoppingKeys(new Set());
        dropAndRefill(nextGrid, true);
        const filled = nextGrid.map((row) => row.map((c) => c!));
        setBoard(filled);
        await new Promise((res) => window.setTimeout(res, 240));
        await resolveBoardCascades(filled, { r: r2, c: c2 }, nextMoves);
        setBusy(false);
        return;
      }

      // Standard swap check
      const swapped = board.map((row) => [...row]);
      swapped[r1][c1] = cellB;
      swapped[r2][c2] = cellA;

      if (findMatchRuns(swapped).length === 0) {
        sound.playBonk(false);
        setSwapping({ r1, c1, r2, c2, reversing: true });
        await new Promise((res) => window.setTimeout(res, 170));
        setSwapping(null);
        setBusy(false);
        return;
      }

      setSwapping(null);
      const nextMoves = Math.max(0, movesLeft - 1);
      setMovesLeft(nextMoves);
      setBoard(swapped);
      await resolveBoardCascades(swapped, { r: r2, c: c2 }, nextMoves);
      setBusy(false);
    },
    [
      busy,
      gameOver,
      showPreStart,
      board,
      movesLeft,
      resolveBoardCascades,
      showBanner,
      spawnBeams,
      spawnLightningArcs,
      spawnPopRings,
      expandSpecialDetonations,
      dropAndRefill,
      triggerShake,
      markPlayerActive,
      applyClearSideEffects,
    ],
  );

  const handleTileTap = (r: number, c: number) => {
    if (busy || gameOver || showPreStart) return;
    markPlayerActive();
    if (armedBooster) {
      applyArmedBoosterToTile(armedBooster, r, c);
      return;
    }
    if (!selected) {
      sound.playClick();
      setSelected({ r, c });
      return;
    }
    if (selected.r === r && selected.c === c) {
      setSelected(null);
      return;
    }
    if (Math.abs(selected.r - r) + Math.abs(selected.c - c) === 1) {
      void attemptSwap(selected.r, selected.c, r, c);
    } else {
      sound.playClick();
      setSelected({ r, c });
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (armedBooster) {
          setArmedBooster(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, armedBooster]);

  const iceRemaining = countRemainingIce(iceGrid);
  const hasIceGoal = levelDef.iceLayout.some((row) => row.some((v) => v > 0));
  const progressPct =
    levelDef.minScore > 0
      ? Math.min(100, Math.round((score / levelDef.minScore) * 100))
      : 100;

  const getTileSwapTransform = (r: number, c: number): string | undefined => {
    if (!swapping || swapping.reversing) return undefined;
    if (swapping.r1 === r && swapping.c1 === c) {
      return `translate(${(swapping.c2 - swapping.c1) * 100}%, ${(swapping.r2 - swapping.r1) * 100}%) scale(1.06)`;
    }
    if (swapping.r2 === r && swapping.c2 === c) {
      return `translate(${(swapping.c1 - swapping.c2) * 100}%, ${(swapping.r1 - swapping.r2) * 100}%) scale(1.06)`;
    }
    return undefined;
  };

  const boosterDefs: Array<{
    id: BoosterId;
    name: string;
    effect: string;
    accent: string;
    icon: ReactNode;
  }> = [
    {
      id: 'fudgee',
      name: 'Fudgee Barr',
      effect: 'Line Lightning',
      accent: '#0284C7',
      icon: <FudgeeBarrSvg className="w-7 h-7 sm:w-8 sm:h-8" />,
    },
    {
      id: 'pizza',
      name: 'Pizza',
      effect: '3×3 Bomb',
      accent: '#EA580C',
      icon: <PizzaBombSvg className="w-7 h-7 sm:w-8 sm:h-8" />,
    },
    {
      id: 'donut',
      name: 'Housemates Donut',
      effect: 'Cross Zap',
      accent: '#DB2777',
      icon: <DoweeDonutSvg className="w-7 h-7 sm:w-8 sm:h-8" />,
    },
    {
      id: 'domino',
      name: 'Housemates Zap',
      effect: 'Chain Zap',
      accent: '#D97706',
      icon: <DominoZapSvg className="w-7 h-7 sm:w-8 sm:h-8" />,
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Housemate Saga Match-3 Room"
      className="fixed inset-0 z-50 w-screen h-dvh flex flex-col landscape:flex-row landscape:items-center landscape:justify-between landscape:gap-2 lg:gap-4 overflow-hidden select-none bg-[#F3DFBC] animate-backdrop-in"
    >
      {/* ===================== DEDICATED PBB HOUSE WARM LOUNGE BACKDROP ===================== */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, #FFFBF0 0%, #F7E4C1 54%, #E3C18B 100%)',
          }}
        />
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, #B5854B 0px, #B5854B 1.5px, transparent 1.5px, transparent 38px), repeating-linear-gradient(90deg, rgba(181,133,75,0.4) 0px, rgba(181,133,75,0.4) 1px, transparent 1px, transparent 110px)',
          }}
        />
      </div>

      {/* ===================== EXIT + HUD (Top Bar in Portrait · Left Side Column in Landscape) ===================== */}
      <header className="relative z-20 flex items-center justify-between gap-2 px-3 sm:px-5 pt-[max(0.45rem,env(safe-area-inset-top))] pb-1 landscape:w-[124px] sm:landscape:w-[144px] lg:landscape:w-[196px] landscape:h-full landscape:flex-col landscape:justify-center landscape:items-stretch landscape:gap-2.5 landscape:px-2 lg:landscape:px-4 landscape:pl-[max(0.5rem,env(safe-area-inset-left))] landscape:py-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          className="ui-btn inline-flex items-center justify-center gap-1 h-8 sm:h-9 px-2.5 sm:px-3 rounded-xl bg-[#FFF9EE] hover:bg-[#F3E5CA] border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] font-display text-xs sm:text-sm font-bold text-[#2B1B12] cursor-pointer shrink-0 landscape:self-start"
        >
          <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>Exit</span>
        </button>

        {/* Single-Line Top HUD in Portrait · Stacked Side Card in Landscape */}
        <div className="flex items-center gap-2 sm:gap-3 px-2.5 sm:px-4 h-9 sm:h-10 rounded-2xl bg-[#FFF9EE]/95 border-[2.5px] border-[#2B1B12] shadow-[0_3px_0_#2B1B12] min-w-0 max-w-[min(86vw,580px)] landscape:flex-col landscape:h-auto landscape:max-w-none landscape:py-2.5 lg:landscape:py-4 landscape:px-2 lg:landscape:px-3 landscape:gap-2 landscape:items-center landscape:text-center">
          <span className="text-[10px] sm:text-xs lg:text-sm font-black uppercase tracking-wide text-[#7C3AED] shrink-0">
            LV.{levelNum}
          </span>

          <div className="flex items-center gap-1.5 landscape:flex-wrap landscape:justify-center">
            {hasIceGoal && (
              <div
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg border text-[11px] font-black tabular-nums shrink-0 ${
                  iceRemaining === 0
                    ? 'bg-[#DCFCE7] border-[#16A34A] text-[#15803D]'
                    : 'bg-[#E0F2FE] border-[#0284C7] text-[#0369A1]'
                }`}
                title="Ice blocks left to break"
              >
                {iceRemaining === 0 ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Snowflake className="w-3.5 h-3.5" />
                )}
                <span>{iceRemaining}</span>
              </div>
            )}

            {levelDef.collectGoals.map((g) => {
              const left = Math.max(0, g.target - (collectCounts[g.kind] ?? 0));
              return (
                <div
                  key={g.kind}
                  className={`inline-flex items-center gap-1 pr-1.5 pl-0.5 py-0.5 rounded-lg border text-[11px] font-black tabular-nums shrink-0 ${
                    left === 0
                      ? 'bg-[#DCFCE7] border-[#16A34A] text-[#15803D]'
                      : 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]'
                  }`}
                >
                  <CastAvatar
                    characterId={g.kind}
                    equippedSkins={equippedSkins}
                    frameless
                    className="w-5 h-5"
                  />
                  <span>{left === 0 ? '✓' : left}</span>
                </div>
              );
            })}
          </div>

          {levelDef.minScore > 0 ? (
            <div className="flex items-center gap-1.5 shrink-0 tabular-nums landscape:flex-col landscape:w-full landscape:gap-1">
              <span className="font-display text-xs sm:text-sm font-black text-[#2B1B12] leading-none">
                {score.toLocaleString()}/{levelDef.minScore.toLocaleString()}
              </span>
              <div className="hidden sm:block landscape:block w-14 landscape:w-full h-2 rounded-full bg-[#2B1B12]/12 border border-[#2B1B12] overflow-hidden p-[1px]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#EC4899] via-[#8B5CF6] to-[#F59E0B] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          ) : (
            <span className="hidden sm:inline landscape:inline font-display text-[11px] lg:text-xs font-black text-[#7A5B44] tabular-nums shrink-0">
              {score.toLocaleString()} pts
            </span>
          )}

          <div className="h-4 w-px bg-[#2B1B12]/20 shrink-0 landscape:h-px landscape:w-full" aria-hidden="true" />

          <div className="flex items-center gap-2 landscape:flex-col landscape:gap-1">
            {stage.hasTimer && timeLeft !== null && (
              <div
                className={`inline-flex items-center gap-0.5 font-display text-xs sm:text-sm lg:text-base font-black tabular-nums leading-none shrink-0 ${
                  timeLeft <= 15 ? 'text-[#DC2626] animate-pulse' : 'text-[#D92654]'
                }`}
                title="Time remaining"
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>{formatSagaClock(timeLeft)}</span>
              </div>
            )}

            <div className="flex items-baseline gap-0.5 shrink-0 tabular-nums landscape:flex-col landscape:items-center landscape:gap-0">
              <span
                className={`font-display text-sm sm:text-base lg:text-2xl font-black leading-none ${
                  movesLeft <= 5 ? 'text-[#DC2626] animate-pulse' : 'text-[#2B1B12]'
                }`}
              >
                {movesLeft}
              </span>
              <span className="text-[9.5px] font-extrabold text-[#7A5B44] leading-none hidden sm:inline landscape:inline">
                Moves
              </span>
            </div>

            <span className="font-display text-xs sm:text-sm font-black text-[#D92654] tabular-nums leading-none shrink-0">
              ×{bestCombo}
            </span>
          </div>
        </div>

        {/* Right spacer to keep HUD dead-center in portrait only */}
        <div className="w-14 sm:w-16 shrink-0 landscape:hidden" aria-hidden="true" />
      </header>

      {/* ===================== CENTERED ZOOMED-IN 8×8 BOARD STAGE ===================== */}
      <main className="relative z-10 flex-1 min-h-0 min-w-0 flex flex-col items-center justify-center px-2 py-1 landscape:py-0.5">
        {/* Subtle Armed Upgrade Instruction */}
        {armedBooster && (
          <div className="mb-1 px-3 py-0.5 rounded-full bg-[#2B1B12] text-[#FEF08A] font-display text-[11px] sm:text-xs font-bold shadow-md animate-pop-in flex items-center gap-2">
            <span>
              Tap any head to upgrade with {boosterDefs.find((b) => b.id === armedBooster)?.name}!
            </span>
            <button
              type="button"
              onClick={() => setArmedBooster(null)}
              className="underline text-white cursor-pointer bg-transparent border-0 p-0 text-[10px] font-extrabold"
            >
              Cancel
            </button>
          </div>
        )}

        {/* CENTERED WOODEN-FRAMED 8×8 BOARD — MAXIMIZED WITH SIDE COLUMNS IN LANDSCAPE */}
        <div
          className={`relative w-[min(94vw,66dvh,560px)] landscape:w-[min(92dvh,calc(100vw-220px),620px)] lg:landscape:w-[min(88dvh,calc(100vw-340px),680px)] aspect-square rounded-[24px] sm:rounded-[30px] p-1.5 sm:p-2.5 bg-gradient-to-b from-[#9E6234] via-[#7C4720] to-[#5D3315] border-[3.5px] sm:border-[4px] border-[#2B1B12] shadow-[0_8px_0_#2B1B12,0_18px_40px_rgba(43,27,18,0.34)] shrink-0 ${
            boardShake ? 'saga-board-shake' : ''
          } ${armedBooster ? 'ring-4 ring-[#FACC15]/85' : ''}`}
        >
          {/* Warm Inner PBB Board Surface */}
          <div className="relative w-full h-full rounded-[17px] sm:rounded-[22px] bg-gradient-to-b from-[#FFF9EE] to-[#F7E7C8] border-2 border-[#3E2414]/60 p-1 sm:p-1.5 overflow-hidden">
            {/* Subtle Checkerboard + Frosted Crystal Ice Layer Underlay */}
            <div className="pointer-events-none absolute inset-1 sm:inset-1.5 grid grid-cols-8 grid-rows-8 rounded-[13px] overflow-hidden">
              {Array.from({ length: 64 }).map((_, i) => {
                const r = Math.floor(i / 8);
                const c = i % 8;
                const iceLv = iceGrid[r]?.[c] ?? 0;
                const isCracking = crackingKeys.has(`${r},${c}`);
                return (
                  <div
                    key={i}
                    className={`relative transition-all duration-200 ${
                      iceLv >= 2
                        ? 'bg-gradient-to-br from-[#38BDF8]/80 via-[#0284C7]/65 to-[#7DD3FC]/80 ring-inset ring-2 ring-[#E0F2FE] shadow-[inset_0_0_10px_rgba(255,255,255,0.85)]'
                        : iceLv === 1
                          ? 'bg-gradient-to-br from-[#E0F2FE]/88 via-[#7DD3FC]/65 to-[#BAE6FD]/82 ring-inset ring-1 ring-[#0EA5E9]/70'
                          : (r + c) % 2 === 0
                            ? 'bg-[#F5E2BD]/45'
                            : 'bg-[#FFFDF8]/35'
                    } ${isCracking ? 'scale-95 brightness-125' : ''}`}
                  >
                    {iceLv > 0 && (
                      <svg
                        viewBox="0 0 40 40"
                        className="absolute inset-0 w-full h-full opacity-75"
                        aria-hidden="true"
                      >
                        {/* Glossy ice diagonal sheen */}
                        <path d="M5 18L18 5M12 34L34 12" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
                        {iceLv >= 2 ? (
                          <path
                            d="M4 4H36V36H4Z"
                            fill="none"
                            stroke="#E0F2FE"
                            strokeWidth="3.5"
                            opacity="0.9"
                          />
                        ) : (
                          /* Cracked frost line on 1-layer ice */
                          <path
                            d="M8 28L18 22L22 27L32 16"
                            fill="none"
                            stroke="#0369A1"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            opacity="0.55"
                          />
                        )}
                      </svg>
                    )}
                  </div>
                );
              })}
            </div>

            {/* 8×8 Frameless Chibi Heads + Upgraded Sponsor Power-Ups Layer */}
            <div className="relative z-10 w-full h-full grid grid-cols-8 grid-rows-8 touch-none select-none">
              {board.map((row, r) =>
                row.map((cell, c) => {
                  const key = `${r},${c}`;
                  const isSel = selected?.r === r && selected?.c === c;
                  const isPopping = poppingKeys.has(key);
                  const isShiny = cell.special !== 'none';
                  const isHint = Boolean(
                    hintPair &&
                      ((hintPair[0].r === r && hintPair[0].c === c) ||
                        (hintPair[1].r === r && hintPair[1].c === c)),
                  );
                  const swapTransform = getTileSwapTransform(r, c);
                  const isReversingTile =
                    swapping?.reversing &&
                    ((swapping.r1 === r && swapping.c1 === c) ||
                      (swapping.r2 === r && swapping.c2 === c));

                  return (
                    <button
                      key={cell.uid}
                      type="button"
                      onClick={() => {
                        if (suppressNextClickRef.current) {
                          suppressNextClickRef.current = false;
                          return;
                        }
                        handleTileTap(r, c);
                      }}
                      onPointerDown={(e) => {
                        markPlayerActive();
                        suppressNextClickRef.current = false;
                        if (busy || gameOver || showPreStart || armedBooster) return;
                        swipeStartRef.current = {
                          r,
                          c,
                          x: e.clientX,
                          y: e.clientY,
                          pointerId: e.pointerId,
                        };
                        try {
                          e.currentTarget.setPointerCapture(e.pointerId);
                        } catch {
                          // ignore unsupported capture
                        }
                      }}
                      onPointerMove={(e) => {
                        const start = swipeStartRef.current;
                        if (
                          !start ||
                          start.pointerId !== e.pointerId ||
                          start.r !== r ||
                          start.c !== c ||
                          busy ||
                          showPreStart ||
                          armedBooster
                        ) {
                          return;
                        }
                        const dx = e.clientX - start.x;
                        const dy = e.clientY - start.y;
                        if (Math.hypot(dx, dy) < 16) return;
                        swipeStartRef.current = null;
                        suppressNextClickRef.current = true;
                        if (Math.abs(dx) >= Math.abs(dy)) {
                          void attemptSwap(r, c, r, c + (dx > 0 ? 1 : -1));
                        } else {
                          void attemptSwap(r, c, r + (dy > 0 ? 1 : -1), c);
                        }
                      }}
                      onPointerUp={(e) => {
                        if (swipeStartRef.current?.pointerId === e.pointerId) {
                          swipeStartRef.current = null;
                        }
                      }}
                      onPointerCancel={(e) => {
                        if (swipeStartRef.current?.pointerId === e.pointerId) {
                          swipeStartRef.current = null;
                        }
                      }}
                      className={`relative w-full h-full flex items-center justify-center p-0.5 bg-transparent border-0 focus:outline-none cursor-pointer touch-none transition-transform duration-150 ${
                        cell.isNew ? 'saga-fall-in' : ''
                      } ${isReversingTile ? 'saga-invalid-shake' : ''} ${
                        isPopping
                          ? 'scale-125 opacity-0'
                          : isSel
                            ? 'scale-115 z-20'
                            : isHint
                              ? 'saga-hint-pulse z-20'
                              : 'hover:scale-105'
                      }`}
                      style={{
                        transform: swapTransform,
                        zIndex: swapTransform ? 30 : isSel || isHint ? 20 : undefined,
                      }}
                    >
                      {/* 5s Idle Hint Golden Ring */}
                      {isHint && !isSel && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0.5 rounded-full border-[2.5px] border-[#F59E0B] bg-[#FDE047]/30 animate-pulse"
                        />
                      )}

                      {/* Selected soft golden glow */}
                      {isSel && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0.5 rounded-full bg-[#FACC15]/40 blur-[4px] animate-pulse"
                        />
                      )}

                      {/* Radiant Aura for Upgraded / Rare Sponsor Tiles */}
                      {isShiny && (
                        <>
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 rounded-full blur-[5px] animate-pulse"
                            style={{
                              background:
                                cell.special === 'domino_zap'
                                  ? 'conic-gradient(from 0deg, #F472B6, #FACC15, #34D399, #38BDF8, #A855F7, #F472B6)'
                                  : cell.special === 'pizza_bomb'
                                    ? 'radial-gradient(circle, rgba(249,115,22,0.88) 0%, rgba(239,68,68,0.18) 76%)'
                                    : cell.special === 'donut_cross'
                                      ? 'radial-gradient(circle, rgba(236,72,153,0.88) 0%, rgba(250,204,21,0.2) 76%)'
                                      : 'radial-gradient(circle, rgba(56,189,248,0.9) 0%, rgba(250,204,21,0.22) 76%)',
                            }}
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 saga-shiny-orbit"
                          >
                            <span className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#FEF08A] shadow-[0_0_6px_#FACC15]" />
                            <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#38BDF8] shadow-[0_0_6px_#38BDF8]" />
                          </span>
                        </>
                      )}

                      {/* Frameless Chibi Head + Attached Sponsor Upgrade Badge on corner */}
                      <CastAvatar
                        characterId={cell.kind}
                        equippedSkins={equippedSkins}
                        frameless
                        className={`relative z-10 w-[92%] h-[92%] pointer-events-none ${
                          isShiny
                            ? 'drop-shadow-[0_0_6px_rgba(250,204,21,0.95)]'
                            : 'drop-shadow-[0_3px_2px_rgba(43,27,18,0.28)]'
                        }`}
                      />
                      {isShiny && (
                        <span className="pointer-events-none absolute -bottom-0.5 -right-0.5 z-20 w-[56%] h-[56%] drop-shadow-[0_2px_3px_rgba(43,27,18,0.65)]">
                          <SpecialTileIcon special={cell.special} className="w-full h-full" />
                        </span>
                      )}
                    </button>
                  );
                }),
              )}
            </div>

            {/* ===================== LIGHTNING, LINE POP BEAMS & BOMB SHOCKWAVES LAYER ===================== */}
            <div className="pointer-events-none absolute inset-1 sm:inset-1.5 z-30 overflow-hidden">
              {/* Pop Starburst Rings */}
              {popRings.map((ring) => (
                <div
                  key={ring.id}
                  className="absolute w-[12.5%] h-[12.5%] flex items-center justify-center"
                  style={{ left: `${ring.c * 12.5}%`, top: `${ring.r * 12.5}%` }}
                >
                  <div
                    className="w-full h-full rounded-full border-[3.5px] saga-pop-ring"
                    style={{
                      borderColor: ring.color,
                      boxShadow: `0 0 12px ${ring.color}`,
                    }}
                  />
                </div>
              ))}

              {/* Row / Col / Cross Jagged Electric Lightning Beams & 3×3 Fireball Bomb Shockwaves */}
              {beams.map((beam) => {
                const rowY = (beam.r + 0.5) * 12.5;
                const colX = (beam.c + 0.5) * 12.5;
                if (beam.type === 'row') {
                  return (
                    <div key={beam.id} className="absolute inset-0 saga-lightning-flash">
                      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
                        <polyline
                          points={buildJaggedBoltPoints(0, rowY, 100, rowY, 10)}
                          fill="none"
                          stroke={beam.color}
                          strokeWidth="4.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          opacity="0.7"
                        />
                        <polyline
                          points={buildJaggedBoltPoints(0, rowY, 100, rowY, 10)}
                          fill="none"
                          stroke="#FFFFFF"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  );
                }
                if (beam.type === 'col') {
                  return (
                    <div key={beam.id} className="absolute inset-0 saga-lightning-flash">
                      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
                        <polyline
                          points={buildJaggedBoltPoints(colX, 0, colX, 100, 10)}
                          fill="none"
                          stroke={beam.color}
                          strokeWidth="4.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          opacity="0.7"
                        />
                        <polyline
                          points={buildJaggedBoltPoints(colX, 0, colX, 100, 10)}
                          fill="none"
                          stroke="#FFFFFF"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  );
                }
                if (beam.type === 'cross') {
                  return (
                    <div key={beam.id} className="absolute inset-0 saga-lightning-flash">
                      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
                        <polyline
                          points={buildJaggedBoltPoints(0, rowY, 100, rowY, 10)}
                          fill="none"
                          stroke="#EC4899"
                          strokeWidth="5"
                          strokeLinecap="round"
                          opacity="0.78"
                        />
                        <polyline
                          points={buildJaggedBoltPoints(colX, 0, colX, 100, 10)}
                          fill="none"
                          stroke="#FACC15"
                          strokeWidth="5"
                          strokeLinecap="round"
                          opacity="0.78"
                        />
                        <polyline
                          points={buildJaggedBoltPoints(0, rowY, 100, rowY, 10)}
                          fill="none"
                          stroke="#FFFFFF"
                          strokeWidth="1.9"
                        />
                        <polyline
                          points={buildJaggedBoltPoints(colX, 0, colX, 100, 10)}
                          fill="none"
                          stroke="#FFFFFF"
                          strokeWidth="1.9"
                        />
                      </svg>
                    </div>
                  );
                }
                if (beam.type === 'bomb') {
                  return (
                    <div
                      key={beam.id}
                      className="absolute w-[39%] h-[39%] -translate-x-1/2 -translate-y-1/2 rounded-full border-[5px] border-[#EA580C] bg-radial from-[#FEF08A]/85 via-[#F97316]/55 to-transparent saga-pop-ring"
                      style={{
                        left: `${colX}%`,
                        top: `${rowY}%`,
                        boxShadow: '0 0 32px 12px rgba(249,115,22,0.85)',
                      }}
                    />
                  );
                }
                return (
                  <div
                    key={beam.id}
                    className="absolute inset-0 bg-gradient-to-tr from-[#F472B6]/35 via-[#FACC15]/45 to-[#38BDF8]/35 saga-pop-ring"
                  />
                );
              })}

              {/* Domino Forked Chain-Lightning Arcs shooting to every zapped tile */}
              {lightningArcs.length > 0 && (
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full saga-lightning-flash"
                >
                  {lightningArcs.map((arc) => {
                    const x1 = (arc.fromC + 0.5) * 12.5;
                    const y1 = (arc.fromR + 0.5) * 12.5;
                    const x2 = (arc.toC + 0.5) * 12.5;
                    const y2 = (arc.toR + 0.5) * 12.5;
                    const pts = buildJaggedBoltPoints(x1, y1, x2, y2, 6);
                    return (
                      <g key={arc.id}>
                        <polyline
                          points={pts}
                          fill="none"
                          stroke={arc.color}
                          strokeWidth="3.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          opacity="0.8"
                        />
                        <polyline
                          points={pts}
                          fill="none"
                          stroke="#FFFFFF"
                          strokeWidth="1.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </g>
                    );
                  })}
                </svg>
              )}
            </div>

            {/* Floating Combo / Upgrade Callout */}
            {popup && (
              <div
                key={popup.id}
                className="pointer-events-none absolute inset-x-0 top-1/3 z-40 flex flex-col items-center animate-pop-in"
              >
                <span
                  className="font-display text-2xl sm:text-4xl font-black title-stroke text-center px-2"
                  style={{ color: popup.color }}
                >
                  {popup.text}
                </span>
                {popup.sub && (
                  <span className="font-display text-sm sm:text-lg font-black text-[#FFFDF8] drop-shadow-[0_2px_0_#2B1B12]">
                    {popup.sub}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* ===================== POWER-UPS DOCK (Bottom Row in Portrait · Right Vertical Column in Landscape) ===================== */}
      <footer className="relative z-20 flex items-center justify-center gap-4 sm:gap-6 px-3 pb-[max(0.45rem,env(safe-area-inset-bottom))] pt-0.5 landscape:flex-col landscape:justify-center landscape:w-[74px] lg:landscape:w-[96px] landscape:h-full landscape:gap-2.5 lg:landscape:gap-4 landscape:px-1 landscape:pr-[max(0.5rem,env(safe-area-inset-right))] landscape:py-2 shrink-0">
        {boosterDefs.map((b) => {
          const count = ownedBoosters[b.id] ?? 0;
          const alreadyUsed = usedBoosters.has(b.id);
          const ready = count > 0 && !alreadyUsed;
          const isArmed = armedBooster === b.id;
          return (
            <button
              key={b.id}
              type="button"
              disabled={busy || Boolean(gameOver)}
              onClick={() => {
                sound.playClick();
                markPlayerActive();
                if (alreadyUsed) {
                  showBanner('1× PER GAME ONLY!', '#B45309', `${b.name} already used`);
                  return;
                }
                if (count <= 0) {
                  showBanner('BUY IN SHOP!', b.accent, 'Power-Ups Tab (500–1,000c)');
                  return;
                }
                setSelected(null);
                setArmedBooster((prev) => (prev === b.id ? null : b.id));
              }}
              title={
                alreadyUsed
                  ? `${b.name} — Used (1× per match limit)`
                  : ready
                    ? `${b.name} (${b.effect}) — Tap then tap a head to upgrade! (1× per match)`
                    : `${b.name} — Out of stock! Buy in Shop > Power-Ups.`
              }
              className={`relative bg-transparent border-0 p-1 flex flex-col items-center justify-center gap-0.5 focus:outline-none transition-transform ${
                isArmed
                  ? 'scale-125 -translate-y-1 cursor-pointer drop-shadow-[0_0_12px_rgba(250,204,21,0.95)]'
                  : ready
                    ? 'hover:scale-115 active:scale-95 cursor-pointer drop-shadow-[0_3px_4px_rgba(43,27,18,0.35)]'
                    : alreadyUsed
                      ? 'opacity-35 grayscale cursor-not-allowed'
                      : 'opacity-45 grayscale-[40%] hover:opacity-70 cursor-pointer'
              }`}
            >
              <div className="relative flex items-center justify-center">
                {b.icon}
                <span
                  className="absolute -top-1 -right-2 px-1 rounded-full text-[9px] font-black text-white leading-tight tabular-nums border border-[#2B1B12] shadow-sm"
                  style={{ backgroundColor: alreadyUsed ? '#4B3A2E' : ready ? b.accent : '#6E513E' }}
                >
                  {alreadyUsed ? '1/1' : `×${count}`}
                </span>
              </div>
              <span
                className={`text-[10px] font-black leading-none tabular-nums ${
                  isArmed ? 'text-[#B45309]' : ready ? 'text-[#2B1B12]' : 'text-[#6E513E]'
                }`}
              >
                {alreadyUsed ? 'Used' : isArmed ? 'Tap Head' : b.name.split(' ')[0]}
              </span>
            </button>
          );
        })}
      </footer>

      {/* ===================== PRE-START ANIMATED STAGE SPLASH UI (Compact on Mobile Landscape!) ===================== */}
      {showPreStart && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 bg-[#221710]/65 backdrop-blur-[3px] animate-backdrop-in">
          <div className="w-full max-w-md max-h-[calc(100dvh-1rem)] flex flex-col overflow-hidden rounded-2xl sm:rounded-3xl bg-[#FFF9EE] border-[3.5px] border-[#2B1B12] shadow-[0_8px_0_#2B1B12,0_20px_40px_rgba(0,0,0,0.5)] text-center animate-pop-in">
            <div className="flex-1 min-h-0 overflow-y-auto px-4 pt-3.5 pb-2 sm:px-6 sm:pt-5 sm:pb-3 [@media(max-height:520px)]:px-3.5 [@media(max-height:520px)]:pt-2.5 [@media(max-height:520px)]:pb-1.5">
              <div
                className="text-[10.5px] sm:text-xs font-black uppercase tracking-wider"
                style={{ color: stage.accent }}
              >
                {stage.label} · LV.{levelNum} · {levelDef.baseMoves} Moves
                {levelDef.timeLimitSec !== null ? ` · ${formatSagaClock(levelDef.timeLimitSec)}` : ''}
              </div>

              <h2 className="mt-0.5 font-display text-xl sm:text-3xl [@media(max-height:520px)]:text-lg font-black text-[#2B1B12] leading-tight">
                {levelDef.title}
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#6E513E] [@media(max-height:520px)]:hidden">
                {levelDef.tagline}
              </p>

              {/* Level Objective Badges */}
              <div className="mt-2 [@media(max-height:520px)]:mt-1.5 flex flex-wrap items-center justify-center gap-1.5">
                {hasIceGoal && (() => {
                  const { tiles, thick } = countIceLayers(levelDef.iceLayout);
                  return (
                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-xl bg-[#E0F2FE] border-2 border-[#0284C7] text-[#0369A1] text-[11px] sm:text-xs font-black">
                      <Snowflake className="w-3.5 h-3.5" />
                      <span>
                        Break {tiles} Ice{thick > 0 ? ` (${thick} Thick)` : ''}
                      </span>
                    </div>
                  );
                })()}
                {levelDef.collectGoals.map((g) => (
                  <div
                    key={g.kind}
                    className="inline-flex items-center gap-1 pr-2.5 pl-1 py-0.5 rounded-xl bg-[#FEF3C7] border-2 border-[#D97706] text-[#92400E] text-[11px] sm:text-xs font-black"
                  >
                    <CastAvatar characterId={g.kind} equippedSkins={equippedSkins} frameless className="w-5 h-5" />
                    <span>×{g.target}</span>
                  </div>
                ))}
                {levelDef.minScore > 0 && (
                  <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-xl bg-[#FCE7F3] border-2 border-[#DB2777] text-[#9D174D] text-[11px] sm:text-xs font-black">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    <span>{levelDef.minScore.toLocaleString()} pts</span>
                  </div>
                )}
              </div>

              {/* Bouncing Frameless Chibi Cast Row — hidden on short mobile landscape so START stays above the fold */}
              <div className="mt-3 flex items-center justify-center gap-1 sm:gap-1.5 [@media(max-height:520px)]:hidden">
                {CAST_KINDS.map((id, i) => (
                  <div
                    key={id}
                    className="animate-bounce"
                    style={{
                      animationDuration: '1.8s',
                      animationDelay: `${i * 0.09}s`,
                    }}
                  >
                    <CastAvatar
                      characterId={id}
                      equippedSkins={equippedSkins}
                      frameless
                      className="w-10 h-10 sm:w-12 sm:h-12 drop-shadow-[0_3px_2px_rgba(43,27,18,0.3)]"
                    />
                  </div>
                ))}
              </div>

              {/* 4 Shop Snack Power-Ups Inventory Preview */}
              <div className="mt-3 [@media(max-height:520px)]:mt-2 grid grid-cols-4 gap-1.5">
                {boosterDefs.map((b) => {
                  const count = ownedBoosters[b.id] ?? 0;
                  return (
                    <div
                      key={b.id}
                      className="rounded-xl bg-[#FFFDF8] border border-[#DEC498] px-1 py-1.5 [@media(max-height:520px)]:py-1 flex flex-col items-center gap-0.5"
                    >
                      <div className="relative">
                        {b.icon}
                        <span
                          className="absolute -top-1 -right-2 px-1 rounded-full text-[8.5px] font-black text-white leading-tight tabular-nums border border-[#2B1B12]"
                          style={{ backgroundColor: count > 0 ? b.accent : '#6E513E' }}
                        >
                          ×{count}
                        </span>
                      </div>
                      <div className="text-[9px] font-black text-[#2B1B12] leading-none truncate w-full">
                        {b.name.split(' ')[0]}
                      </div>
                      <div className="text-[8px] font-bold text-[#6E513E] leading-none truncate w-full [@media(max-height:520px)]:hidden">
                        {b.effect}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-2.5 [@media(max-height:520px)]:mt-1.5 flex items-center justify-center gap-3 text-[11px] sm:text-xs font-extrabold text-[#5A3F2D] tabular-nums flex-wrap">
                <span>Moves: <strong className="text-[#2B1B12]">{levelDef.baseMoves}</strong></span>
                {levelDef.timeLimitSec !== null && (
                  <>
                    <span>·</span>
                    <span>Time: <strong className="text-[#D92654]">{formatSagaClock(levelDef.timeLimitSec)}</strong></span>
                  </>
                )}
                <span>·</span>
                <span>Reward: <strong className="text-[#D97706]">+{stage.baseCoinReward}c+</strong></span>
              </div>
            </div>

            <div className="shrink-0 px-4 pb-3.5 pt-2 sm:px-6 sm:pb-5 [@media(max-height:520px)]:px-3.5 [@media(max-height:520px)]:pb-2.5 [@media(max-height:520px)]:pt-1.5">
              <button
                type="button"
                onClick={() => {
                  sound.playPickup();
                  setShowPreStart(false);
                }}
                className="ui-btn w-full h-11 sm:h-12 [@media(max-height:520px)]:h-10 rounded-2xl bg-gradient-to-r from-[#7C3AED] via-[#DB2777] to-[#F59E0B] hover:brightness-105 text-white font-display text-lg sm:text-xl [@media(max-height:520px)]:text-base font-black border-[3px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-white" />
                <span>START LEVEL {levelNum}!</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== STAGE COMPLETE / OUT OF MOVES MODAL (Mobile Landscape Safe) ===================== */}
      {gameOver && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-[#18110C]/72 backdrop-blur-[3px] animate-backdrop-in">
          <div className="w-full max-w-md max-h-[calc(100dvh-1rem)] flex flex-col overflow-hidden rounded-2xl sm:rounded-3xl bg-[#FFF9EE] border-[3.5px] border-[#2B1B12] shadow-[0_8px_0_#2B1B12,0_20px_40px_rgba(0,0,0,0.5)] text-center animate-pop-in">
            <div className="flex-1 min-h-0 overflow-y-auto px-4 pt-3.5 pb-2.5 sm:px-6 sm:pt-5 sm:pb-3">
              <div className="mx-auto w-11 h-11 sm:w-14 sm:h-14 rounded-2xl bg-[#FEF3C7] border-[2.5px] border-[#2B1B12] shadow-[0_3px_0_#2B1B12] flex items-center justify-center">
                {gameOver === 'won' ? (
                  <Trophy className="w-6 h-6 sm:w-8 sm:h-8 text-[#D97706]" />
                ) : (
                  <Zap className="w-6 h-6 sm:w-8 sm:h-8 text-[#7C3AED]" />
                )}
              </div>

              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-black text-[#2B1B12] leading-tight">
                {gameOver === 'won'
                  ? `LEVEL ${levelNum} CLEAR!`
                  : lossReason === 'time'
                    ? 'TIME IS UP!'
                    : 'OUT OF MOVES!'}
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#6E513E]">
                {gameOver === 'won'
                  ? 'Grabe yung combos! Kuya awarded your bonus coins!'
                  : 'Tip: Buy Fudgee, Pizza, Donut & Chain Zap Power-Ups in Shop!'}
              </p>

              {/* 3 Stars Display */}
              <div className="mt-2 flex items-center justify-center gap-2">
                {[1, 2, 3].map((n) => {
                  const lit =
                    gameOver === 'won' &&
                    (n === 1 || (n === 2 && movesLeft >= 4) || (n === 3 && movesLeft >= 8));
                  return (
                    <Star
                      key={n}
                      className={`w-7 h-7 sm:w-8 sm:h-8 ${
                        lit
                          ? 'text-[#F59E0B] fill-[#FACC15] animate-star-pop'
                          : 'text-[#DEC498] fill-[#F3E5CA]'
                      }`}
                    />
                  );
                })}
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2">
                <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#DEC498] p-2">
                  <div className="text-[10px] font-extrabold uppercase text-[#7A5B44]">Score</div>
                  <div className="mt-0.5 font-display text-base sm:text-lg font-black text-[#2B1B12] tabular-nums">
                    {score.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#DEC498] p-2">
                  <div className="text-[10px] font-extrabold uppercase text-[#7A5B44]">Coins</div>
                  <div className="mt-0.5 font-display text-base sm:text-lg font-black text-[#D97706] inline-flex items-center gap-0.5 tabular-nums">
                    <Coins className="w-4 h-4" />+{earnedCoins}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#DEC498] p-2">
                  <div className="text-[10px] font-extrabold uppercase text-[#7A5B44]">Combo</div>
                  <div className="mt-0.5 font-display text-base sm:text-lg font-black text-[#7C3AED] tabular-nums">
                    ×{bestCombo}
                  </div>
                </div>
              </div>
            </div>

            <div className="shrink-0 px-4 py-2.5 sm:px-6 sm:py-3.5 border-t-2 border-[#E6D4B3] bg-[#FFF4DC] flex flex-col gap-2">
              {gameOver === 'won' && (
                <button
                  type="button"
                  onClick={() => resetGame(stageId, false, levelNum + 1)}
                  className="ui-btn h-10 sm:h-12 w-full rounded-xl sm:rounded-2xl bg-gradient-to-r from-[#10B981] to-[#059669] hover:brightness-105 text-white font-display text-sm sm:text-lg font-black border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Next Level (LV.{levelNum + 1})</span>
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => resetGame(stageId, true, levelNum)}
                  className="ui-btn h-9 sm:h-11 rounded-xl sm:rounded-2xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-display text-xs sm:text-base font-bold border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{gameOver === 'won' ? 'Replay' : 'Try Again'}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="ui-btn h-9 sm:h-11 rounded-xl sm:rounded-2xl bg-[#FFFDF8] hover:bg-[#F3E5CA] text-[#2B1B12] font-display text-xs sm:text-base font-bold border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Main Menu</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
