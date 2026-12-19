import type { DonutMove, DonutPiece, DonutTeam } from './multiplayerTypes';

// ============================================================================
// 1. DOMINO'S PASA-PICHA CHALLENGE (2x3 DOMINO GRID PATINTERO) CONSTANTS
// ============================================================================
export const PP_WORLD_W = 840;
export const PP_WORLD_H = 760;

export const PP_COURT = {
  x: 150,
  y: 120,
  w: 540,
  h: 530,
};

export const PP_START_ZONE_Y = 588; // Bottom start / pickup line
export const PP_FINISH_ZONE_Y = 182; // Top delivery / finish line
export const PP_LINE_Y1 = 452; // Horizontal Line 1 (bottom dividing line)
export const PP_LINE_Y2 = 318; // Horizontal Line 2 (top dividing line)
export const PP_CENTER_X = PP_COURT.x + PP_COURT.w / 2; // 420
export const PP_MIN_X = PP_COURT.x + 26;
export const PP_MAX_X = PP_COURT.x + PP_COURT.w - 26;
export const PP_MIN_Y = PP_COURT.y + 34;
export const PP_MAX_Y = PP_COURT.y + PP_COURT.h - 28;

export const PP_UNIT_RADIUS = 19;
export const PP_TAG_DIST = 34;
export const PP_RUNNER_WALK_SPEED = 158;
export const PP_RUNNER_SPRINT_SPEED = 248;
export const PP_DEFENDER_SPEED = 200;
export const PP_DEFENDER_SPRINT_SPEED = 268;
export const PP_DEFENDER_AI_SPEED = 166;
export const PP_DEFENDER_AI_SPRINT_SPEED = 212;
export const PP_CHARGE_MAX_SEC = 0.95;
export const PP_CHARGE_WALK_MULT = 0.84;
export const PP_DASH_MIN_SEC = 0.14;
export const PP_DASH_MAX_SEC = 0.72;
export const PP_DASH_MIN_SPEED = 260;
export const PP_DASH_MAX_SPEED = 440;
export const PP_DASH_COOLDOWN_SEC = 0.72;
export const PP_DEFAULT_DURATION_SEC = 180;
export const PP_TARGET_DELIVERIES = 10;

/** Safe left/right runner spawn X positions avoiding the center patintero line. */
export function getSafeRunnerSpawnXs(count: number): number[] {
  const safePool = [
    PP_CENTER_X - 155, // left inner-safe
    PP_CENTER_X + 155, // right inner-safe
    PP_CENTER_X - 208, // left outer-safe
    PP_CENTER_X + 208, // right outer-safe
  ];
  return Array.from({ length: Math.max(1, count) }, (_, i) => safePool[i % safePool.length]);
}

// ============================================================================
// 2. DOWEE DONUT SPECIAL TASK (8x8 CHOCO VS STRAWBERRY DAMA)
// ============================================================================
export const DONUT_WORLD_W = 840;
export const DONUT_WORLD_H = 760;

export const DONUT_BOARD = {
  x: 164,
  y: 132,
  size: 512,
  cell: 64,
};

export const DONUT_TURN_SEC = 25;
export const DONUT_DEFAULT_DURATION_SEC = 480;

export function isDarkDonutSquare(row: number, col: number): boolean {
  return (row + col) % 2 === 1;
}

export function createInitialDonutBoard(): DonutPiece[] {
  const pieces: DonutPiece[] = [];
  let sIdx = 1;
  let cIdx = 1;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 8; col++) {
      if (isDarkDonutSquare(row, col)) {
        pieces.push({
          id: `s-${sIdx++}`,
          team: 'strawberry',
          row,
          col,
          isKing: false,
        });
      }
    }
  }
  for (let row = 5; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      if (isDarkDonutSquare(row, col)) {
        pieces.push({
          id: `c-${cIdx++}`,
          team: 'choco',
          row,
          col,
          isKing: false,
        });
      }
    }
  }
  return pieces;
}

function getPieceAt(pieces: DonutPiece[], row: number, col: number): DonutPiece | undefined {
  return pieces.find((p) => p.row === row && p.col === col);
}

function inBoard(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

/**
 * Generates legal moves for a single piece following Filipino Dama rules:
 * - Normal donuts move 1 step diagonally forward; capture 1 jump in ALL 4 diagonals.
 * - Dama Kings fly any number of squares diagonally and capture over a single enemy.
 */
export function getLegalMovesForPiece(pieces: DonutPiece[], piece: DonutPiece): {
  captures: DonutMove[];
  steps: DonutMove[];
} {
  const captures: DonutMove[] = [];
  const steps: DonutMove[] = [];
  const dirs: Array<[number, number]> = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];
  const forwardDr = piece.team === 'choco' ? -1 : 1;

  if (piece.isKing) {
    for (const [dr, dc] of dirs) {
      let r = piece.row + dr;
      let c = piece.col + dc;
      let enemy: DonutPiece | null = null;
      while (inBoard(r, c)) {
        const occ = getPieceAt(pieces, r, c);
        if (!occ) {
          if (!enemy) {
            steps.push({
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: r,
              toCol: c,
              captureId: null,
              captureRow: null,
              captureCol: null,
            });
          } else {
            captures.push({
              pieceId: piece.id,
              fromRow: piece.row,
              fromCol: piece.col,
              toRow: r,
              toCol: c,
              captureId: enemy.id,
              captureRow: enemy.row,
              captureCol: enemy.col,
            });
          }
        } else if (occ.team === piece.team) {
          break;
        } else {
          if (enemy) break; // cannot jump two enemies at once
          enemy = occ;
        }
        r += dr;
        c += dc;
      }
    }
  } else {
    // Non-king diagonal steps (forward only)
    for (const dc of [-1, 1]) {
      const nr = piece.row + forwardDr;
      const nc = piece.col + dc;
      if (inBoard(nr, nc) && !getPieceAt(pieces, nr, nc)) {
        steps.push({
          pieceId: piece.id,
          fromRow: piece.row,
          fromCol: piece.col,
          toRow: nr,
          toCol: nc,
          captureId: null,
          captureRow: null,
          captureCol: null,
        });
      }
    }
    // Non-king captures (all 4 diagonals — classic Filipino Dama rule)
    for (const [dr, dc] of dirs) {
      const mr = piece.row + dr;
      const mc = piece.col + dc;
      const lr = piece.row + dr * 2;
      const lc = piece.col + dc * 2;
      if (!inBoard(lr, lc)) continue;
      const mid = getPieceAt(pieces, mr, mc);
      if (mid && mid.team !== piece.team && !getPieceAt(pieces, lr, lc)) {
        captures.push({
          pieceId: piece.id,
          fromRow: piece.row,
          fromCol: piece.col,
          toRow: lr,
          toCol: lc,
          captureId: mid.id,
          captureRow: mid.row,
          captureCol: mid.col,
        });
      }
    }
  }

  return { captures, steps };
}

/**
 * Returns all legal moves for a team (enforcing mandatory capture & forced multi-jump chaining).
 */
export function getLegalDonutMovesForSide(
  pieces: DonutPiece[],
  team: DonutTeam,
  forcedPieceId: string | null = null,
): DonutMove[] {
  const candidates = forcedPieceId
    ? pieces.filter((p) => p.id === forcedPieceId && p.team === team)
    : pieces.filter((p) => p.team === team);

  const allCaptures: DonutMove[] = [];
  const allSteps: DonutMove[] = [];

  for (const piece of candidates) {
    const { captures, steps } = getLegalMovesForPiece(pieces, piece);
    allCaptures.push(...captures);
    if (!forcedPieceId) allSteps.push(...steps);
  }

  if (forcedPieceId) return allCaptures;
  return allCaptures.length > 0 ? allCaptures : allSteps;
}

export function applyDonutMove(
  pieces: DonutPiece[],
  move: DonutMove,
): {
  nextPieces: DonutPiece[];
  captured: boolean;
  promoted: boolean;
  canContinueJump: boolean;
} {
  let nextPieces = pieces
    .filter((p) => p.id !== move.captureId)
    .map((p) => ({ ...p }));

  const mover = nextPieces.find((p) => p.id === move.pieceId);
  if (!mover) {
    return { nextPieces: pieces, captured: false, promoted: false, canContinueJump: false };
  }

  mover.row = move.toRow;
  mover.col = move.toCol;
  const captured = Boolean(move.captureId);

  let canContinueJump = false;
  if (captured) {
    const followUp = getLegalMovesForPiece(nextPieces, mover).captures;
    if (followUp.length > 0) {
      canContinueJump = true;
    }
  }

  let promoted = false;
  if (!canContinueJump && !mover.isKing) {
    if (mover.team === 'choco' && mover.row === 0) {
      mover.isKing = true;
      promoted = true;
    } else if (mover.team === 'strawberry' && mover.row === 7) {
      mover.isKing = true;
      promoted = true;
    }
  }

  return { nextPieces, captured, promoted, canContinueJump };
}

export function pickAiDonutMove(
  pieces: DonutPiece[],
  team: DonutTeam,
  forcedPieceId: string | null = null,
): DonutMove | null {
  const legal = getLegalDonutMovesForSide(pieces, team, forcedPieceId);
  if (legal.length === 0) return null;

  let bestScore = -Infinity;
  let bestMoves: DonutMove[] = [];

  for (const m of legal) {
    let score = Math.random() * 1.2;
    if (m.captureId) score += 12;
    const mover = pieces.find((p) => p.id === m.pieceId);
    if (mover && !mover.isKing) {
      const targetRow = team === 'choco' ? 0 : 7;
      if (m.toRow === targetRow) score += 9;
      score += (team === 'choco' ? 7 - m.toRow : m.toRow) * 0.45;
    }
    // Center control bonus
    score += (3.5 - Math.abs(m.toCol - 3.5)) * 0.3;

    // Slight penalty if landing on an unsafe square next to opponent jump
    const sim = applyDonutMove(pieces, m);
    if (sim.canContinueJump) score += 8;
    const opp: DonutTeam = team === 'choco' ? 'strawberry' : 'choco';
    const oppCaps = getLegalDonutMovesForSide(sim.nextPieces, opp, null).filter((om) => om.captureId);
    if (oppCaps.some((om) => om.captureId === m.pieceId)) {
      score -= 6.5;
    }

    if (score > bestScore + 0.01) {
      bestScore = score;
      bestMoves = [m];
    } else if (Math.abs(score - bestScore) <= 0.01) {
      bestMoves.push(m);
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)] ?? legal[0];
}

export function countDonuts(pieces: DonutPiece[]): { choco: number; strawberry: number } {
  let choco = 0;
  let strawberry = 0;
  for (const p of pieces) {
    if (p.team === 'choco') choco++;
    else strawberry++;
  }
  return { choco, strawberry };
}

/** Compute uniform letterbox transform so the 2.5D arena fits cleanly on mobile, iPad & desktop */
export function getArenaFit(
  viewW: number,
  viewH: number,
  worldW: number,
  worldH: number,
): { scale: number; offsetX: number; offsetY: number } {
  const scale = Math.min(viewW / worldW, viewH / worldH);
  const offsetX = (viewW - worldW * scale) / 2;
  const offsetY = (viewH - worldH * scale) / 2;
  return { scale, offsetX, offsetY };
}

/** Convert screen/canvas CSS coordinates to Donut board (row, col), respecting 2-POV 180° flip */
export function screenToDonutCell(
  cssX: number,
  cssY: number,
  viewW: number,
  viewH: number,
  flipped: boolean,
): { row: number; col: number } | null {
  const { scale, offsetX, offsetY } = getArenaFit(viewW, viewH, DONUT_WORLD_W, DONUT_WORLD_H);
  const wx = (cssX - offsetX) / scale;
  const wy = (cssY - offsetY) / scale;
  const bx = wx - DONUT_BOARD.x;
  const by = wy - DONUT_BOARD.y;
  if (bx < 0 || by < 0 || bx >= DONUT_BOARD.size || by >= DONUT_BOARD.size) {
    return null;
  }
  const vCol = Math.floor(bx / DONUT_BOARD.cell);
  const vRow = Math.floor(by / DONUT_BOARD.cell);
  if (vRow < 0 || vRow > 7 || vCol < 0 || vCol > 7) return null;
  return flipped ? { row: 7 - vRow, col: 7 - vCol } : { row: vRow, col: vCol };
}
