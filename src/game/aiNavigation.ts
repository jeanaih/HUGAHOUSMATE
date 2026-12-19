import {
  ACTIVITY_SPOTS,
  HOUSE_OBSTACLES,
  HOUSE_WALLS,
  NAV_EDGES,
  NAV_NODES,
  NPC_PROFILES,
  WALL_BOTTOM,
  WALL_LEFT,
  WALL_RIGHT,
  WALL_TOP,
} from './config';
import type { ActivitySpot, DoorEntity, NavNode, Vec2 } from './types';
import { clamp, getPrivateZoneAt } from './worldPhysics';

export type ForbiddenBedroom = 'boys' | 'girls' | null;

const MALE_CAST_IDS = new Set<string>([
  'ronnie',
  'jeo',
  ...NPC_PROFILES.map((n) => n.id),
]);

const NAV_MAP = new Map<string, NavNode>(NAV_NODES.map((n) => [n.id, n]));
const NAV_ADJ = new Map<string, string[]>();
for (const n of NAV_NODES) NAV_ADJ.set(n.id, []);
for (const [a, b] of NAV_EDGES) {
  if (NAV_MAP.has(a) && NAV_MAP.has(b)) {
    NAV_ADJ.get(a)!.push(b);
    NAV_ADJ.get(b)!.push(a);
  }
}

/**
 * Matches Single Player bedroom rules:
 * - Boys/NPCs/Jeo/Ronnie stay out of the Girls' Bedroom ('girls')
 * - Female housemates stay out of the Boys' Bedroom ('boys')
 */
export function getForbiddenBedroomForCast(characterId: string): ForbiddenBedroom {
  return MALE_CAST_IDS.has(characterId) ? 'girls' : 'boys';
}

export function isDoorBlockedFor(
  door: DoorEntity,
  allowPrivate: boolean,
  forbiddenRoom: ForbiddenBedroom = null,
): boolean {
  if (!allowPrivate && door.lockedForPlayer) return true;
  if (forbiddenRoom === 'boys' && door.id === 'door-boys') return true;
  if (forbiddenRoom === 'girls' && door.id === 'door-girls') return true;
  return false;
}

export function isNavNodeForbidden(node: NavNode, forbiddenRoom: ForbiddenBedroom): boolean {
  if (forbiddenRoom === 'boys' && (node.id === 'boys-in' || node.id === 'boys-north')) return true;
  if (forbiddenRoom === 'girls' && (node.id === 'girls-in' || node.id === 'girls-south')) return true;
  return false;
}

export function pointHitsObstacle(
  px: number,
  py: number,
  pad: number,
  ignoreObstacleId?: string,
): boolean {
  for (const obs of HOUSE_OBSTACLES) {
    if (obs.walkOver || obs.id === ignoreObstacleId) continue;
    if (obs.hitboxes && obs.hitboxes.length > 0) {
      for (const hb of obs.hitboxes) {
        if (
          px >= hb.x - pad &&
          px <= hb.x + hb.w + pad &&
          py >= hb.y - pad &&
          py <= hb.y + hb.h + pad
        ) {
          return true;
        }
      }
      continue;
    }
    const rot = obs.rotation ?? 0;
    if (!rot) {
      if (
        px >= obs.x - pad &&
        px <= obs.x + obs.w + pad &&
        py >= obs.y - pad &&
        py <= obs.y + obs.h + pad
      ) {
        return true;
      }
    } else {
      const cx = obs.x + obs.w / 2;
      const cy = obs.y + obs.h / 2;
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);
      const dx = px - cx;
      const dy = py - cy;
      const lx = dx * cos + dy * sin;
      const ly = -dx * sin + dy * cos;
      if (
        lx >= -obs.w / 2 - pad &&
        lx <= obs.w / 2 + pad &&
        ly >= -obs.h / 2 - pad &&
        ly <= obs.h / 2 + pad
      ) {
        return true;
      }
    }
  }
  return false;
}

export function segmentHitsBarrier(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  doors: DoorEntity[],
  allowPrivate: boolean,
  ignoreObstacleId?: string,
  forbiddenRoom: ForbiddenBedroom = null,
): boolean {
  const steps = Math.max(4, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 14));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = x1 + (x2 - x1) * t;
    const py = y1 + (y2 - y1) * t;
    for (const w of HOUSE_WALLS) {
      if (px >= w.x - 11 && px <= w.x + w.w + 11 && py >= w.y - 11 && py <= w.y + w.h + 11) {
        return true;
      }
    }
    for (const d of doors) {
      if (!isDoorBlockedFor(d, allowPrivate, forbiddenRoom)) continue;
      if (px >= d.x - 9 && px <= d.x + d.w + 9 && py >= d.y - 9 && py <= d.y + d.h + 9) {
        return true;
      }
    }
    if (pointHitsObstacle(px, py, 10, ignoreObstacleId)) {
      return true;
    }
  }
  return false;
}

export function measureRayClearance(
  x: number,
  y: number,
  nx: number,
  ny: number,
  doors: DoorEntity[],
  allowPrivate: boolean,
  ignoreObstacleId?: string,
  forbiddenRoom: ForbiddenBedroom = null,
): number {
  for (const d of [20, 34, 52, 74, 100]) {
    const px = x + nx * d;
    const py = y + ny * d;
    if (px <= WALL_LEFT + 14 || px >= WALL_RIGHT - 14 || py <= WALL_TOP + 14 || py >= WALL_BOTTOM - 14) {
      return d - 16;
    }
    for (const w of HOUSE_WALLS) {
      if (px >= w.x - 12 && px <= w.x + w.w + 12 && py >= w.y - 12 && py <= w.y + w.h + 12) {
        return d - 16;
      }
    }
    for (const door of doors) {
      if (!isDoorBlockedFor(door, allowPrivate, forbiddenRoom)) continue;
      if (
        px >= door.x - 10 &&
        px <= door.x + door.w + 10 &&
        py >= door.y - 10 &&
        py <= door.y + door.h + 10
      ) {
        return d - 16;
      }
    }
    if (pointHitsObstacle(px, py, 11, ignoreObstacleId)) return d - 16;
  }
  return 100;
}

function pointToSegmentDist(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 0.0001) return Math.hypot(px - ax, py - ay);
  const t = clamp(((px - ax) * vx + (py - ay) * vy) / lenSq, 0, 1);
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

export function obstacleRepulsion(
  x: number,
  y: number,
  obs: {
    x: number;
    y: number;
    w: number;
    h: number;
    rotation?: number;
    hitboxes?: Array<{ x: number; y: number; w: number; h: number }>;
  },
): { dx: number; dy: number; dist: number } {
  if (obs.hitboxes && obs.hitboxes.length > 0) {
    let best = { dx: 0, dy: 0, dist: Infinity };
    for (const hb of obs.hitboxes) {
      const cx = clamp(x, hb.x, hb.x + hb.w);
      const cy = clamp(y, hb.y, hb.y + hb.h);
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < best.dist) best = { dx, dy, dist };
    }
    return best;
  }
  const rot = obs.rotation ?? 0;
  if (!rot) {
    const cx = clamp(x, obs.x, obs.x + obs.w);
    const cy = clamp(y, obs.y, obs.y + obs.h);
    const dx = x - cx;
    const dy = y - cy;
    return { dx, dy, dist: Math.hypot(dx, dy) };
  }
  const cx = obs.x + obs.w / 2;
  const cy = obs.y + obs.h / 2;
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  const rx = x - cx;
  const ry = y - cy;
  const lx = rx * cos + ry * sin;
  const ly = -rx * sin + ry * cos;
  const clx = clamp(lx, -obs.w / 2, obs.w / 2);
  const cly = clamp(ly, -obs.h / 2, obs.h / 2);
  const ldx = lx - clx;
  const ldy = ly - cly;
  return {
    dx: ldx * cos - ldy * sin,
    dy: ldx * sin + ldy * cos,
    dist: Math.hypot(ldx, ldy),
  };
}

export function wallRepulsion(
  x: number,
  y: number,
  doors: DoorEntity[],
  allowPrivate: boolean,
  forbiddenRoom: ForbiddenBedroom = null,
): { rx: number; ry: number } {
  let rx = 0;
  let ry = 0;
  const wallMargin = 26;

  for (const w of HOUSE_WALLS) {
    const cx = clamp(x, w.x, w.x + w.w);
    const cy = clamp(y, w.y, w.y + w.h);
    const dx = x - cx;
    const dy = y - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.01 && dist < wallMargin) {
      const push = ((wallMargin - dist) / wallMargin) * 2.2;
      rx += (dx / dist) * push;
      ry += (dy / dist) * push;
    }
  }

  for (const d of doors) {
    if (!isDoorBlockedFor(d, allowPrivate, forbiddenRoom)) continue;
    const cx = clamp(x, d.x, d.x + d.w);
    const cy = clamp(y, d.y, d.y + d.h);
    const dx = x - cx;
    const dy = y - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.01 && dist < wallMargin) {
      const push = ((wallMargin - dist) / wallMargin) * 2.2;
      rx += (dx / dist) * push;
      ry += (dy / dist) * push;
    }
  }

  return { rx, ry };
}

export function applyBarrierRepulsion(
  x: number,
  y: number,
  steerX: number,
  steerY: number,
  doors: DoorEntity[],
  allowPrivate: boolean,
  forbiddenRoom: ForbiddenBedroom = null,
  ignoreObstacleId?: string,
  obsRadius = 40,
  obsWeight = 1.45,
  wallWeight = 0.65,
): Vec2 {
  let sx = steerX;
  let sy = steerY;
  for (const obs of HOUSE_OBSTACLES) {
    if (obs.walkOver || obs.id === ignoreObstacleId) continue;
    const { dx: odx, dy: ody, dist: od } = obstacleRepulsion(x, y, obs);
    if (od > 0.01 && od < obsRadius) {
      const strength = ((obsRadius - od) / obsRadius) * obsWeight;
      sx += (odx / od) * strength;
      sy += (ody / od) * strength;
    }
  }
  const { rx, ry } = wallRepulsion(x, y, doors, allowPrivate, forbiddenRoom);
  sx += rx * wallWeight;
  sy += ry * wallWeight;
  return { x: sx, y: sy };
}

export function findNextNavWaypoint(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  doors: DoorEntity[],
  allowPrivate: boolean,
  ignoreObstacleId?: string,
  forbiddenRoom: ForbiddenBedroom = null,
): Vec2 {
  if (
    !segmentHitsBarrier(
      fromX,
      fromY,
      toX,
      toY,
      doors,
      allowPrivate,
      ignoreObstacleId,
      forbiddenRoom,
    )
  ) {
    return { x: toX, y: toY };
  }

  const fromZone = allowPrivate ? getPrivateZoneAt(fromX, fromY) : null;

  let startNode: NavNode | null = null;
  let startBest = Infinity;
  let goalNode: NavNode | null = null;
  let goalBest = Infinity;

  for (const node of NAV_NODES) {
    if (!allowPrivate && node.privateZone) continue;
    if (isNavNodeForbidden(node, forbiddenRoom)) continue;

    if (!fromZone || node.privateZone === fromZone) {
      const sd = Math.hypot(node.x - fromX, node.y - fromY);
      const sClear = !segmentHitsBarrier(
        fromX,
        fromY,
        node.x,
        node.y,
        doors,
        allowPrivate,
        ignoreObstacleId,
        forbiddenRoom,
      );
      const sScore = sd + (sClear ? 0 : 1200);
      if (sScore < startBest) {
        startBest = sScore;
        startNode = node;
      }
    }

    const gd = Math.hypot(node.x - toX, node.y - toY);
    const gClear = !segmentHitsBarrier(
      node.x,
      node.y,
      toX,
      toY,
      doors,
      allowPrivate,
      ignoreObstacleId,
      forbiddenRoom,
    );
    const gScore = gd + (gClear ? 0 : 1200);
    if (gScore < goalBest) {
      goalBest = gScore;
      goalNode = node;
    }
  }

  if (!startNode || !goalNode || startNode.id === goalNode.id) {
    if (
      startNode &&
      startNode.id === goalNode?.id &&
      !segmentHitsBarrier(
        fromX,
        fromY,
        startNode.x,
        startNode.y,
        doors,
        allowPrivate,
        ignoreObstacleId,
        forbiddenRoom,
      ) &&
      Math.hypot(startNode.x - fromX, startNode.y - fromY) > 22
    ) {
      return { x: startNode.x, y: startNode.y };
    }
    return { x: toX, y: toY };
  }

  const dist = new Map<string, number>([[startNode.id, 0]]);
  const parent = new Map<string, string | null>([[startNode.id, null]]);
  const unvisited = new Set<string>([startNode.id]);

  while (unvisited.size > 0) {
    let curr: string | null = null;
    let bestD = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id) ?? Infinity;
      if (d < bestD) {
        bestD = d;
        curr = id;
      }
    }
    if (!curr) break;
    unvisited.delete(curr);
    if (curr === goalNode.id) break;

    const currNode = NAV_MAP.get(curr)!;
    for (const nextId of NAV_ADJ.get(curr) ?? []) {
      const nextNode = NAV_MAP.get(nextId);
      if (!nextNode) continue;
      if (!allowPrivate && nextNode.privateZone) continue;
      if (isNavNodeForbidden(nextNode, forbiddenRoom)) continue;
      const alt = bestD + Math.hypot(nextNode.x - currNode.x, nextNode.y - currNode.y);
      if (alt < (dist.get(nextId) ?? Infinity)) {
        dist.set(nextId, alt);
        parent.set(nextId, curr);
        unvisited.add(nextId);
      }
    }
  }

  if (!parent.has(goalNode.id)) return { x: toX, y: toY };

  const path: NavNode[] = [];
  let cursor: string | null = goalNode.id;
  while (cursor) {
    const node = NAV_MAP.get(cursor);
    if (node) path.unshift(node);
    cursor = parent.get(cursor) ?? null;
  }

  for (let k = Math.min(3, path.length - 1); k >= 1; k--) {
    if (
      !segmentHitsBarrier(
        fromX,
        fromY,
        path[k].x,
        path[k].y,
        doors,
        allowPrivate,
        ignoreObstacleId,
        forbiddenRoom,
      )
    ) {
      return { x: path[k].x, y: path[k].y };
    }
  }
  return path[0] ? { x: path[0].x, y: path[0].y } : { x: toX, y: toY };
}

/**
 * Single-Player-parity smart fleeing:
 * Threat-weighted Dijkstra graph escape + 16-ray open-floor clearance selector
 * so housemates & runners NEVER get corner-trapped!
 */
export function findSmartFleeDir(
  x: number,
  y: number,
  vx: number,
  vy: number,
  threatX: number,
  threatY: number,
  doors: DoorEntity[],
  juke: number,
  forbiddenRoom: ForbiddenBedroom = null,
  allowPrivate = false,
): Vec2 {
  const dxAway = x - threatX;
  const dyAway = y - threatY;
  const dPlayer = Math.hypot(dxAway, dyAway) || 1;
  const nx = dxAway / dPlayer;
  const ny = dyAway / dPlayer;

  let startNode: NavNode | null = null;
  let startBest = Infinity;
  for (const node of NAV_NODES) {
    if (!allowPrivate && node.privateZone) continue;
    if (isNavNodeForbidden(node, forbiddenRoom)) continue;
    const sd = Math.hypot(node.x - x, node.y - y);
    const sClear = !segmentHitsBarrier(
      x,
      y,
      node.x,
      node.y,
      doors,
      allowPrivate,
      undefined,
      forbiddenRoom,
    );
    const sScore = sd + (sClear ? 0 : 1200);
    if (sScore < startBest) {
      startBest = sScore;
      startNode = node;
    }
  }

  let escapeX = nx;
  let escapeY = ny;
  let escapeRouteSafe = false;

  if (startNode) {
    const cost = new Map<string, number>([[startNode.id, 0]]);
    const physDist = new Map<string, number>([[startNode.id, 0]]);
    const minSafety = new Map<string, number>([
      [startNode.id, Math.hypot(startNode.x - threatX, startNode.y - threatY)],
    ]);
    const parent = new Map<string, string | null>([[startNode.id, null]]);
    const unvisited = new Set<string>([startNode.id]);

    while (unvisited.size > 0) {
      let curr: string | null = null;
      let bestC = Infinity;
      for (const id of unvisited) {
        const c = cost.get(id) ?? Infinity;
        if (c < bestC) {
          bestC = c;
          curr = id;
        }
      }
      if (!curr) break;
      unvisited.delete(curr);

      const currNode = NAV_MAP.get(curr)!;
      const currPhys = physDist.get(curr) ?? 0;
      const currSafe = minSafety.get(curr) ?? Infinity;

      for (const nextId of NAV_ADJ.get(curr) ?? []) {
        const nextNode = NAV_MAP.get(nextId);
        if (!nextNode || (!allowPrivate && nextNode.privateZone) || isNavNodeForbidden(nextNode, forbiddenRoom)) {
          continue;
        }
        const stepLen = Math.hypot(nextNode.x - currNode.x, nextNode.y - currNode.y);
        const segSafe = pointToSegmentDist(threatX, threatY, currNode.x, currNode.y, nextNode.x, nextNode.y);
        const dangerPenalty = segSafe < 120 ? (120 - segSafe) * 14 : 0;
        const altCost = bestC + stepLen + dangerPenalty;
        if (altCost < (cost.get(nextId) ?? Infinity)) {
          cost.set(nextId, altCost);
          physDist.set(nextId, currPhys + stepLen);
          minSafety.set(nextId, Math.min(currSafe, segSafe));
          parent.set(nextId, curr);
          unvisited.add(nextId);
        }
      }
    }

    let bestGoal: NavNode | null = null;
    let bestGoalScore = -Infinity;
    for (const node of NAV_NODES) {
      if ((!allowPrivate && node.privateZone) || isNavNodeForbidden(node, forbiddenRoom) || node.id === startNode.id) {
        continue;
      }
      const gPhys = physDist.get(node.id);
      if (gPhys === undefined || gPhys > 650) continue;
      const dP = Math.hypot(node.x - threatX, node.y - threatY);
      const safe = minSafety.get(node.id) ?? 0;
      const score = dP * 1.35 + safe * 1.15 - gPhys * 0.28;
      if (score > bestGoalScore) {
        bestGoalScore = score;
        bestGoal = node;
      }
    }

    if (bestGoal) {
      const path: NavNode[] = [];
      let cursor: string | null = bestGoal.id;
      while (cursor) {
        const n = NAV_MAP.get(cursor);
        if (n) path.unshift(n);
        cursor = parent.get(cursor) ?? null;
      }
      let nextWp: NavNode = path[0];
      for (let k = Math.min(3, path.length - 1); k >= 1; k--) {
        if (
          !segmentHitsBarrier(
            x,
            y,
            path[k].x,
            path[k].y,
            doors,
            allowPrivate,
            undefined,
            forbiddenRoom,
          )
        ) {
          nextWp = path[k];
          break;
        }
      }
      const ex = nextWp.x - x;
      const ey = nextWp.y - y;
      const ed = Math.hypot(ex, ey) || 1;
      escapeX = ex / ed;
      escapeY = ey / ed;
      escapeRouteSafe = (minSafety.get(bestGoal.id) ?? 0) > 105;
    }
  }

  const jukedAwayX = nx - ny * juke * 0.7;
  const jukedAwayY = ny + nx * juke * 0.7;
  const jMag = Math.hypot(jukedAwayX, jukedAwayY) || 1;
  const awX = jukedAwayX / jMag;
  const awY = jukedAwayY / jMag;

  const vMag = Math.hypot(vx, vy);
  const momX = vMag > 20 ? vx / vMag : escapeX;
  const momY = vMag > 20 ? vy / vMag : escapeY;

  const escapeDotAway = escapeX * nx + escapeY * ny;
  const awayWeight = escapeRouteSafe && escapeDotAway < -0.2 ? 0.35 : 1.15;
  const escapeWeight = escapeRouteSafe ? 1.85 : 1.15;

  let bestDirX = escapeX;
  let bestDirY = escapeY;
  let bestDirScore = -Infinity;

  for (let i = 0; i < 16; i++) {
    const ang = (Math.PI * 2 * i) / 16;
    const rx = Math.cos(ang);
    const ry = Math.sin(ang);
    const clear = measureRayClearance(x, y, rx, ry, doors, allowPrivate, undefined, forbiddenRoom);
    if (clear < 12) continue;

    const clearBonus = clear >= 75 ? 1.0 : (clear / 75) * 1.0 - (clear < 34 ? 2.4 : 0.6);
    const alignEscape = rx * escapeX + ry * escapeY;
    const alignAway = rx * awX + ry * awY;
    const alignMom = rx * momX + ry * momY;

    const score =
      clearBonus * 1.65 +
      alignEscape * escapeWeight +
      alignAway * awayWeight +
      alignMom * 0.28;
    if (score > bestDirScore) {
      bestDirScore = score;
      bestDirX = rx;
      bestDirY = ry;
    }
  }

  return { x: bestDirX, y: bestDirY };
}

/**
 * 12-ray open-floor escape vector when a bot is stuck against a wall/bed corner.
 */
export function pickUnstuckDir(
  x: number,
  y: number,
  preferX: number,
  preferY: number,
  doors: DoorEntity[],
  allowPrivate: boolean,
  ignoreObstacleId?: string,
  forbiddenRoom: ForbiddenBedroom = null,
): Vec2 {
  const pm = Math.hypot(preferX, preferY) || 1;
  const px = preferX / pm;
  const py = preferY / pm;
  let bestX = px;
  let bestY = py;
  let bestScore = -Infinity;
  for (let i = 0; i < 12; i++) {
    const ang = (Math.PI * 2 * i) / 12;
    const rx = Math.cos(ang);
    const ry = Math.sin(ang);
    const clear = measureRayClearance(x, y, rx, ry, doors, allowPrivate, ignoreObstacleId, forbiddenRoom);
    const align = rx * px + ry * py;
    const score = clear * 1.8 + align * 35;
    if (score > bestScore) {
      bestScore = score;
      bestX = rx;
      bestY = ry;
    }
  }
  return { x: bestX, y: bestY };
}

export function pickRandomNavNode(allowPrivate: boolean, forbiddenRoom: ForbiddenBedroom = null): NavNode {
  const pool = NAV_NODES.filter(
    (n) => (allowPrivate || !n.privateZone) && !isNavNodeForbidden(n, forbiddenRoom),
  );
  if (pool.length === 0) return NAV_NODES[0];
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Picks an open-floor activity spot for idle housemate bots in Hug a Housemate multiplayer,
 * respecting bedroom segregation and avoiding private locked zones.
 */
export function pickClassicBotActivitySpot(
  characterId: string,
  occupiedSpotIds: Set<string>,
): ActivitySpot | null {
  const forbidden = getForbiddenBedroomForCast(characterId);
  const candidates = ACTIVITY_SPOTS.filter((spot) => {
    if (occupiedSpotIds.has(spot.id)) return false;
    // Skip locked private zones during Classic chase so bots stay reachable
    const zone = getPrivateZoneAt(spot.x, spot.y);
    if (zone === 'activity' || zone === 'confession' || zone === 'cr1' || zone === 'cr2') {
      return false;
    }
    if (spot.kind === 'bed') {
      if (forbidden === 'boys' && spot.id.includes('boy')) return false;
      if (forbidden === 'girls' && spot.id.includes('girl')) return false;
    }
    if (spot.bedOwnerId && spot.bedOwnerId !== characterId) return false;
    return true;
  });
  if (candidates.length === 0) return null;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

/**
 * Open-floor spawn indices for Tag / Habulan so bots & players never start wedged inside bedrooms.
 */
export const OPEN_TAG_SPAWN_INDICES = [5, 6, 3, 4, 8, 9, 10, 11, 12, 13, 14, 2, 7];

/**
 * Check if a position sits inside the forbidden bedroom using the same ROOM_ZONES check as SP doors.
 */
export function getBlockedDoorTargetOutside(
  characterId: string,
  targetX: number,
  targetY: number,
  targetInGirlsRoom: boolean,
): Vec2 {
  if (getForbiddenBedroomForCast(characterId) === 'girls' && targetInGirlsRoom) {
    return { x: 735, y: 1040 };
  }
  return { x: targetX, y: targetY };
}
