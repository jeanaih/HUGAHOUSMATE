import {
  ACTIVITY_MAX_SEC,
  ACTIVITY_MIN_SEC,
  ACTIVITY_SPOTS,
  ALLEN_JOKE_PROMPTS,
  ALLEN_TEASE_REPLY_LINES,
  applyEquippedSkinToProfile,
  CLOCK_BONUS_TIME,
  COFFEE_SPAWN_SPOTS,
  COIN_GEHLEE_HUG,
  COIN_PER_HUG,
  COMBO_WINDOW,
  DEPLOY_COUNT,
  DIFFICULTIES,
  DONUT_INVISIBLE_DURATION,
  GEHLEE_BOTHERED_LINES,
  GEHLEE_SING_LINES,
  GROUP_TAMBAYAN_LINES,
  HOUSE_JOKE_REACTIONS,
  HOUSE_OBSTACLES,
  HOUSE_WALLS,
  HOUSEMATE_BOTHERED_DIST,
  HOUSEMATE_BOTHERED_LINES,
  HOUSEMATE_FAKE_SMILE_LINES,
  HOUSEMATE_PROFILES,
  HOUSEMATE_RADIUS,
  HOUSEMATE_RECONCILE_DIST,
  HOUSEMATE_SPAWN_SLOTS,
  HUG_CATCH_DURATION,
  HUG_COOLDOWN,
  HUG_DURATION,
  HUG_LUNGE_SPEED,
  HUG_RANGE,
  INITIAL_DOORS,
  JEO_AGGRO_MAX_GEHLEE_DIST,
  JEO_CHASE_SPEED,
  JEO_COOLDOWN_SEC,
  JEO_GUARD_GEHLEE_RADIUS,
  JEO_GUARD_LINES,
  JEO_HIT_LINES,
  JEO_HITS_PER_COIN_PENALTY,
  JEO_IDLE_LINES,
  JEO_MAD_IDLE_LINES,
  JEO_MOP_SPEED,
  JEO_RADIUS,
  JEO_SING_LINES,
  JEO_SPRINT_SPEED,
  JEO_STRIKE_RANGE,
  JEO_STRIKE_SEC,
  JEO_STUN_SEC,
  JEO_WINDUP_SEC,
  NATHAN_ALLEN_TEASE_LINES,
  NAV_EDGES,
  NAV_NODES,
  NPC_PROFILES,
  PIZZA_CALM_DURATION,
  PLAYER_RADIUS,
  PLAYER_RUN_SPEED,
  PLAYER_SPAWN,
  PLAYER_TURBO_MULT,
  PLAYER_WALK_SPEED,
  RONNIE_BONK_LINES,
  RONNIE_MISS_LINES,
  RONNIE_START_LINES,
  ROOM_ZONES,
  STAMINA_DRAIN_PER_SEC,
  STAMINA_HUG_REFILL,
  STAMINA_REGEN_IDLE,
  STAMINA_REGEN_WALK,
  TREADMILL_ZONE,
  TUMBLER_FREEZE_DURATION,
  TURBO_BONUS_TIME,
  TURBO_DURATION,
  WALL_BOTTOM,
  WALL_LEFT,
  WALL_RIGHT,
  WALL_TOP,
} from './config';
import type { CustomCharacterConfig } from './customCharacter';
import { computeCamera, HouseRenderer, type CameraState } from './renderer';
import { sound } from './sound';
import type {
  AchievementTier,
  ActivitySpot,
  BestRecordsMap,
  CoffeePickup,
  DifficultyId,
  Direction,
  DoorEntity,
  GamePhase,
  GameResult,
  HouseActivityKind,
  HousemateEntity,
  HousemateProfile,
  HudSnapshot,
  JeoEntity,
  NavNode,
  Particle,
  PlayerEntity,
  PowerUpKind,
  PowerUpPickup,
  RoundStatsSummary,
  SpeechBubble,
  Vec2,
} from './types';

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function pointInBox(
  x: number,
  y: number,
  box: { x: number; y: number; w: number; h: number },
): boolean {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}

function directionFromVec(vx: number, vy: number, fallback: Direction): Direction {
  const speed = Math.hypot(vx, vy);
  if (speed < 16) return fallback;
  const ax = Math.abs(vx);
  const ay = Math.abs(vy);
  const horiz = fallback === 'left' || fallback === 'right';
  if (horiz) {
    if (ay > ax * 1.45 && ay > 22) {
      return vy < 0 ? 'back' : 'front';
    }
    if (ax > 16) {
      return vx < 0 ? 'left' : 'right';
    }
    return fallback;
  }
  if (ax > ay * 1.45 && ax > 22) {
    return vx < 0 ? 'left' : 'right';
  }
  if (ay > 16) {
    if (fallback === 'front' && vy < -22) return 'back';
    if (fallback === 'back' && vy > 22) return 'front';
    return fallback;
  }
  return fallback;
}

function getPrivateZoneAt(x: number, y: number): 'cr1' | 'cr2' | 'confession' | 'activity' | null {
  if (pointInBox(x, y, ROOM_ZONES.cr1)) return 'cr1';
  if (pointInBox(x, y, ROOM_ZONES.cr2)) return 'cr2';
  if (pointInBox(x, y, ROOM_ZONES.confession) || pointInBox(x, y, ROOM_ZONES.confessionAlcove)) {
    return 'confession';
  }
  if (
    pointInBox(x, y, ROOM_ZONES.activityMain) ||
    pointInBox(x, y, ROOM_ZONES.activityTop) ||
    pointInBox(x, y, ROOM_ZONES.activitySouthLeft)
  ) {
    return 'activity';
  }
  return null;
}

type ForbiddenBedroom = 'boys' | 'girls' | null;

function getForbiddenBedroom(hm: { isNpc: boolean }): ForbiddenBedroom {
  return hm.isNpc ? 'girls' : 'boys';
}

function isDoorBlockedFor(
  door: DoorEntity,
  allowPrivate: boolean,
  forbiddenRoom: ForbiddenBedroom = null,
): boolean {
  if (!allowPrivate && door.lockedForPlayer) return true;
  if (forbiddenRoom === 'boys' && door.id === 'door-boys') return true;
  if (forbiddenRoom === 'girls' && door.id === 'door-girls') return true;
  return false;
}

function isNavNodeForbidden(node: NavNode, forbiddenRoom: ForbiddenBedroom): boolean {
  if (forbiddenRoom === 'boys' && (node.id === 'boys-in' || node.id === 'boys-north')) return true;
  if (forbiddenRoom === 'girls' && (node.id === 'girls-in' || node.id === 'girls-south')) return true;
  return false;
}

function getCurrentRoomLabel(x: number, y: number): string {
  if (getPrivateZoneAt(x, y) === 'activity') return 'Activity Area';
  if (pointInBox(x, y, ROOM_ZONES.sauna)) return ROOM_ZONES.sauna.label;
  if (pointInBox(x, y, ROOM_ZONES.den)) return ROOM_ZONES.den.label;
  if (pointInBox(x, y, ROOM_ZONES.storage)) return ROOM_ZONES.storage.label;
  if (pointInBox(x, y, ROOM_ZONES.boys)) return ROOM_ZONES.boys.label;
  if (pointInBox(x, y, ROOM_ZONES.girls)) return ROOM_ZONES.girls.label;
  if (pointInBox(x, y, ROOM_ZONES.bathHall)) return ROOM_ZONES.bathHall.label;
  if (pointInBox(x, y, ROOM_ZONES.hallway)) return ROOM_ZONES.hallway.label;
  if (pointInBox(x, y, ROOM_ZONES.kitchen)) return ROOM_ZONES.kitchen.label;
  if (pointInBox(x, y, ROOM_ZONES.elevator)) return ROOM_ZONES.elevator.label;
  if (pointInBox(x, y, ROOM_ZONES.gym)) return ROOM_ZONES.gym.label;
  if (pointInBox(x, y, ROOM_ZONES.living)) return ROOM_ZONES.living.label;
  return 'House';
}

// Precomputed Navigation Graph lookup
const NAV_MAP = new Map<string, NavNode>(NAV_NODES.map((n) => [n.id, n]));
const NAV_ADJ = new Map<string, string[]>();
for (const n of NAV_NODES) NAV_ADJ.set(n.id, []);
for (const [a, b] of NAV_EDGES) {
  NAV_ADJ.get(a)?.push(b);
  NAV_ADJ.get(b)?.push(a);
}

function pointHitsObstacle(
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

function segmentHitsBarrier(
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

function rayHitsBarrier(
  x: number,
  y: number,
  nx: number,
  ny: number,
  maxDist: number,
  doors: DoorEntity[],
  allowPrivate: boolean,
  ignoreObstacleId?: string,
  forbiddenRoom: ForbiddenBedroom = null,
): boolean {
  const steps = [16, 30, 46, maxDist].filter((d, idx, arr) => d <= maxDist && arr.indexOf(d) === idx);
  for (const d of steps) {
    const px = x + nx * d;
    const py = y + ny * d;
    if (px <= WALL_LEFT + 14 || px >= WALL_RIGHT - 14 || py <= WALL_TOP + 14 || py >= WALL_BOTTOM - 14) {
      return true;
    }
    for (const w of HOUSE_WALLS) {
      if (px >= w.x - 11 && px <= w.x + w.w + 11 && py >= w.y - 11 && py <= w.y + w.h + 11) {
        return true;
      }
    }
    for (const door of doors) {
      if (!isDoorBlockedFor(door, allowPrivate, forbiddenRoom)) continue;
      if (
        px >= door.x - 9 &&
        px <= door.x + door.w + 9 &&
        py >= door.y - 9 &&
        py <= door.y + door.h + 9
      ) {
        return true;
      }
    }
    if (pointHitsObstacle(px, py, 10, ignoreObstacleId)) return true;
  }
  return false;
}

function measureRayClearance(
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

function findNextNavWaypoint(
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

  // Dijkstra shortest physical path on room/doorway graph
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

  // Smoothly skip ahead to the furthest visible node on the path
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

function findSmartFleeDir(
  hm: HousemateEntity,
  pX: number,
  pY: number,
  doors: DoorEntity[],
  juke: number,
): Vec2 {
  const dxAway = hm.x - pX;
  const dyAway = hm.y - pY;
  const dPlayer = Math.hypot(dxAway, dyAway) || 1;
  const nx = dxAway / dPlayer;
  const ny = dyAway / dPlayer;
  const forbidden = getForbiddenBedroom(hm);

  // 1. Find nearest visible non-private start node (respecting bedroom segregation)
  let startNode: NavNode | null = null;
  let startBest = Infinity;
  for (const node of NAV_NODES) {
    if (node.privateZone || isNavNodeForbidden(node, forbidden)) continue;
    const sd = Math.hypot(node.x - hm.x, node.y - hm.y);
    const sClear = !segmentHitsBarrier(
      hm.x,
      hm.y,
      node.x,
      node.y,
      doors,
      false,
      undefined,
      forbidden,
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
    // Ronnie-weighted Dijkstra: avoid graph edges that pass near Ronnie
    const cost = new Map<string, number>([[startNode.id, 0]]);
    const physDist = new Map<string, number>([[startNode.id, 0]]);
    const minSafety = new Map<string, number>([
      [startNode.id, Math.hypot(startNode.x - pX, startNode.y - pY)],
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
        if (!nextNode || nextNode.privateZone || isNavNodeForbidden(nextNode, forbidden)) continue;
        const stepLen = Math.hypot(nextNode.x - currNode.x, nextNode.y - currNode.y);
        const segSafe = pointToSegmentDist(pX, pY, currNode.x, currNode.y, nextNode.x, nextNode.y);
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
      if (node.privateZone || isNavNodeForbidden(node, forbidden) || node.id === startNode.id) {
        continue;
      }
      const gPhys = physDist.get(node.id);
      if (gPhys === undefined || gPhys > 650) continue;
      const dP = Math.hypot(node.x - pX, node.y - pY);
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
            hm.x,
            hm.y,
            path[k].x,
            path[k].y,
            doors,
            false,
            undefined,
            forbidden,
          )
        ) {
          nextWp = path[k];
          break;
        }
      }
      const ex = nextWp.x - hm.x;
      const ey = nextWp.y - hm.y;
      const ed = Math.hypot(ex, ey) || 1;
      escapeX = ex / ed;
      escapeY = ey / ed;
      escapeRouteSafe = (minSafety.get(bestGoal.id) ?? 0) > 105;
    }
  }

  // 2. 16-ray open-floor direction selector so housemates NEVER run head-first into walls/furniture
  const jukedAwayX = nx - ny * juke * 0.7;
  const jukedAwayY = ny + nx * juke * 0.7;
  const jMag = Math.hypot(jukedAwayX, jukedAwayY) || 1;
  const awX = jukedAwayX / jMag;
  const awY = jukedAwayY / jMag;

  const vMag = Math.hypot(hm.vx, hm.vy);
  const momX = vMag > 20 ? hm.vx / vMag : escapeX;
  const momY = vMag > 20 ? hm.vy / vMag : escapeY;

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
    const clear = measureRayClearance(hm.x, hm.y, rx, ry, doors, false, undefined, forbidden);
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

function resolveCircleVsBox(
  entity: { x: number; y: number; radius: number },
  box: { x: number; y: number; w: number; h: number },
): boolean {
  const r = entity.radius;
  const closestX = clamp(entity.x, box.x, box.x + box.w);
  const closestY = clamp(entity.y, box.y, box.y + box.h);
  const dx = entity.x - closestX;
  const dy = entity.y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq < r * r) {
    const dist = Math.sqrt(distSq);
    if (dist > 0.0001) {
      const push = r - dist;
      entity.x += (dx / dist) * push;
      entity.y += (dy / dist) * push;
    } else {
      const leftPen = Math.abs(entity.x - box.x);
      const rightPen = Math.abs(box.x + box.w - entity.x);
      const topPen = Math.abs(entity.y - box.y);
      const botPen = Math.abs(box.y + box.h - entity.y);
      const minPen = Math.min(leftPen, rightPen, topPen, botPen);
      if (minPen === leftPen) entity.x = box.x - r;
      else if (minPen === rightPen) entity.x = box.x + box.w + r;
      else if (minPen === topPen) entity.y = box.y - r;
      else entity.y = box.y + box.h + r;
    }
    return true;
  }
  return false;
}

function resolveCircleVsOrientedBox(
  entity: { x: number; y: number; radius: number },
  box: { x: number; y: number; w: number; h: number },
  rotation = 0,
): boolean {
  if (!rotation) {
    return resolveCircleVsBox(entity, box);
  }
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  const dx = entity.x - cx;
  const dy = entity.y - cy;
  const lx = dx * cos + dy * sin;
  const ly = -dx * sin + dy * cos;

  const localEntity = { x: lx, y: ly, radius: entity.radius };
  const localBox = { x: -box.w / 2, y: -box.h / 2, w: box.w, h: box.h };
  const hit = resolveCircleVsBox(localEntity, localBox);
  if (hit) {
    entity.x = cx + localEntity.x * cos - localEntity.y * sin;
    entity.y = cy + localEntity.x * sin + localEntity.y * cos;
  }
  return hit;
}

function obstacleRepulsion(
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

function wallRepulsion(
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

function resolveWorldAndObstacles(
  entity: { x: number; y: number; radius: number },
  doors: DoorEntity[],
  allowPrivateRooms: boolean,
  ignoreObstacleId?: string,
  forbiddenRoom: ForbiddenBedroom = null,
): DoorEntity | null {
  let hitLockedDoor: DoorEntity | null = null;
  const r = entity.radius;

  entity.x = clamp(entity.x, WALL_LEFT + r, WALL_RIGHT - r);
  entity.y = clamp(entity.y, WALL_TOP + r, WALL_BOTTOM - r);

  // Two passes prevent corner clipping at wall junctions
  for (let pass = 0; pass < 2; pass++) {
    for (const wall of HOUSE_WALLS) {
      resolveCircleVsBox(entity, wall);
    }

    for (const door of doors) {
      if (!isDoorBlockedFor(door, allowPrivateRooms, forbiddenRoom)) continue;
      if (resolveCircleVsBox(entity, door)) {
        hitLockedDoor = door;
      }
    }

    for (const obs of HOUSE_OBSTACLES) {
      if (obs.walkOver || obs.id === ignoreObstacleId) continue;
      if (obs.hitboxes && obs.hitboxes.length > 0) {
        for (const hb of obs.hitboxes) {
          resolveCircleVsBox(entity, hb);
        }
      } else {
        resolveCircleVsOrientedBox(entity, obs, obs.rotation);
      }
    }
  }

  entity.x = clamp(entity.x, WALL_LEFT + r, WALL_RIGHT - r);
  entity.y = clamp(entity.y, WALL_TOP + r, WALL_BOTTOM - r);
  return hitLockedDoor;
}

function tickBubble(bubble: SpeechBubble | null, dt: number): SpeechBubble | null {
  if (!bubble) return null;
  bubble.ttl -= dt;
  return bubble.ttl <= 0 ? null : bubble;
}

function deployRandomRoster(): HousemateProfile[] {
  const gehlee = HOUSEMATE_PROFILES.find((p) => p.id === 'gehlee') ?? HOUSEMATE_PROFILES[0];
  const others = shuffle(HOUSEMATE_PROFILES.filter((p) => p.id !== gehlee.id)).slice(
    0,
    DEPLOY_COUNT - 1,
  );
  return shuffle([gehlee, ...others]);
}

export interface EngineCallbacks {
  onHudChange: (snapshot: HudSnapshot) => void;
  onFinish: (result: GameResult) => void;
  getBestRecords: () => BestRecordsMap;
  getEquippedSkins?: () => Record<string, string>;
  getPlayerCustomAvatar?: () => CustomCharacterConfig | undefined;
  saveBestRecord: (
    summary: RoundStatsSummary,
  ) => { isNewBest: boolean; newlyUnlockedBadges: AchievementTier[] };
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderer = new HouseRenderer();
  private callbacks: EngineCallbacks;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private worldTime = 0;
  private viewW = 1160;
  private viewH = 700;
  private camera: CameraState | null = null;
  private isTouch = false;

  private phase: GamePhase = 'TITLE_MENU';
  private difficulty: DifficultyId = 'classic';

  private player: PlayerEntity;
  private housemates: HousemateEntity[] = [];
  private jeo: JeoEntity;
  private doors: DoorEntity[] = [];
  private coffee: CoffeePickup = { active: false, x: 0, y: 0, ttl: 0, bobTime: 0 };
  private coffeeCooldown = 9;
  private rarePickup: PowerUpPickup = {
    active: false,
    kind: 'pizza',
    x: 0,
    y: 0,
    ttl: 0,
    bobTime: 0,
  };
  private rarePickupCooldown = 16;
  private timeFreezeTimer = 0;
  private particles: Particle[] = [];

  private timeLeft = 300;
  private elapsedSec = 0;
  private lastWholeSecond = 300;
  private huggedCount = 0;
  private comboCount = 0;
  private comboTimer = 0;
  private maxCombo = 0;
  private comboBanner: string | null = null;
  private comboBannerTimer = 0;
  private coffeesCollected = 0;
  private rarePickupsCollected = 0;
  private comboHugs = 0;
  private jeoHits = 0;
  private hugCoins = 0;
  private jeoPenaltyCoins = 0;

  private dustTimer = 0;
  private playerSaunaSteamTimer = 0;
  private hitStopTimer = 0;
  private shakeTimer = 0;
  private shakeMagnitude = 0;
  private socialCooldown = 2.5;
  private gatheringCooldown = 9.5;
  private jeoSofaSpotId: string | null = null;
  private jeoNextSeatBreak = 12;

  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private sprintHeldTouch = false;

  private lastHudKey = '';
  private destroyed = false;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = context;
    this.callbacks = callbacks;

    this.doors = this.createDoors();
    this.player = this.createPlayer();
    this.housemates = this.createHousemates();
    this.jeo = this.createJeo();
    this.emitHud(true);
    this.startLoop();
  }

  private createDoors(): DoorEntity[] {
    return INITIAL_DOORS.map((d) => ({ ...d, openAmount: 0, blockedToastCooldown: 0 }));
  }

  private createPlayer(): PlayerEntity {
    return {
      x: PLAYER_SPAWN.x,
      y: PLAYER_SPAWN.y,
      vx: 0,
      vy: 0,
      radius: PLAYER_RADIUS,
      direction: 'front',
      animTime: 0,
      isMoving: false,
      isRunning: false,
      inSauna: false,
      onTreadmill: false,
      stamina: 100,
      staminaExhausted: false,
      hugTimer: 0,
      hugDuration: HUG_DURATION,
      hugTargetId: null,
      hugCooldown: 0,
      hugWave: 0,
      hugDirX: 0,
      hugDirY: 1,
      turboTimer: 0,
      calmTimer: 0,
      invisibleTimer: 0,
      stunTimer: 0,
      knockVx: 0,
      knockVy: 0,
      bubble: null,
    };
  }

  private createHousemates(): HousemateEntity[] {
    const equippedSkins = this.callbacks.getEquippedSkins?.() ?? {};
    const roster = [...deployRandomRoster(), ...NPC_PROFILES].map((base) =>
      applyEquippedSkinToProfile(base, equippedSkins),
    );
    const shuffledSlots = shuffle(HOUSEMATE_SPAWN_SLOTS);
    const usedIndices = new Set<number>();

    return roster.map((profile, index) => {
      const isNpc = Boolean(profile.isNpc);
      const forbiddenBox = isNpc ? ROOM_ZONES.girls : ROOM_ZONES.boys;
      let slotIdx = shuffledSlots.findIndex(
        (s, idx) => !usedIndices.has(idx) && !pointInBox(s.x, s.y, forbiddenBox),
      );
      if (slotIdx === -1) {
        slotIdx = shuffledSlots.findIndex((s) => !pointInBox(s.x, s.y, forbiddenBox));
      }
      if (slotIdx === -1) slotIdx = index % shuffledSlots.length;
      usedIndices.add(slotIdx);
      const spot = shuffledSlots[slotIdx];

      const hm: HousemateEntity = {
        index,
        profile,
        isNpc,
        x: spot.x,
        y: spot.y,
        vx: 0,
        vy: 0,
        radius: HOUSEMATE_RADIUS,
        direction: 'front',
        dirHoldTimer: 0,
        animTime: index * 1.1,
        isRunning: false,
        isScared: false,
        hugged: false,
        hugOrder: 0,
        hugPopTimer: 0,
        huggingNow: false,
        isBothered: false,
        hadBeenBothered: false,
        inHugRange: false,
        wanderAngle: (Math.PI * 2 * index) / Math.max(1, roster.length),
        wanderTimer: 0.8 + index * 0.45,
        jukePhase: index * 1.7,
        bubbleCooldown: 2 + index * 1.2,
        bubble: null,
        activity: 'wander',
        activityPhase: 'moving',
        activitySpotId: null,
        activityTarget: null,
        activityTimer: 0,
        isSeated: false,
        isLying: false,
        inBed: false,
        isSleeping: false,
        isCooking: false,
        isEating: false,
        isWashingDishes: false,
        isDoingLaundry: false,
        needsDishWash: false,
        isLiftingDumbbell: false,
        onTreadmill: false,
        inSauna: false,
        inPrivateRoom: null,
        steamCooldown: 0.3,
        stuckTimer: 0,
        lastProgressX: spot.x,
        lastProgressY: spot.y,
      };
      this.assignNextActivity(hm);
      return hm;
    });
  }

  private createJeo(): JeoEntity {
    const gehlee = this.housemates.find((h) => h.profile.id === 'gehlee');
    const gehleeInGirlsRoom = Boolean(gehlee && pointInBox(gehlee.x, gehlee.y, ROOM_ZONES.girls));
    const sx = gehlee && !gehleeInGirlsRoom ? gehlee.x + 52 : 735;
    const sy = gehlee && !gehleeInGirlsRoom ? gehlee.y + 18 : 1040;
    const entity: JeoEntity = {
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      radius: JEO_RADIUS,
      direction: 'front',
      animTime: 0,
      mopPhase: 0,
      isSeated: false,
      sitTimer: 0,
      duetReplyTimer: 0,
      state: 'MOPPING',
      stateTimer: 0,
      isSprinting: false,
      foreverFrowning: false,
      attackKind: 'mop',
      attackProgress: 0,
      attackHitDone: false,
      attackAngle: 0,
      wanderAngle: 0.6,
      wanderTimer: 1.5,
      cleanSparkleTimer: 0.4,
      bubbleCooldown: 2.5,
      bubble: null,
      stuckTimer: 0,
      lastProgressX: sx,
      lastProgressY: sy,
    };
    resolveWorldAndObstacles(entity, this.doors, false, undefined, 'girls');
    return entity;
  }

  private exitActivitySpot(hm: HousemateEntity): void {
    const spot = hm.activitySpotId
      ? ACTIVITY_SPOTS.find((s) => s.id === hm.activitySpotId)
      : undefined;
    if ((hm.isSeated || hm.isLying || hm.inBed) && spot?.exitX !== undefined && spot?.exitY !== undefined) {
      hm.x = spot.exitX;
      hm.y = spot.exitY;
    }
    hm.isSeated = false;
    hm.isLying = false;
    hm.inBed = false;
    hm.isSleeping = false;
    hm.isCooking = false;
    hm.isEating = false;
    hm.isWashingDishes = false;
    hm.isDoingLaundry = false;
    hm.isLiftingDumbbell = false;
    hm.onTreadmill = false;
    hm.inSauna = false;
    resolveWorldAndObstacles(hm, this.doors, true, undefined, getForbiddenBedroom(hm));
  }

  private assignNextActivity(
    hm: HousemateEntity,
    excludeKind?: HouseActivityKind,
    avoidNearPlayer = false,
  ): void {
    hm.isSeated = false;
    hm.isLying = false;
    hm.inBed = false;
    hm.isSleeping = false;
    hm.isCooking = false;
    hm.isEating = false;
    hm.isWashingDishes = false;
    hm.isDoingLaundry = false;
    hm.isLiftingDumbbell = false;
    hm.onTreadmill = false;
    hm.inSauna = false;
    hm.stuckTimer = 0;
    hm.lastProgressX = hm.x;
    hm.lastProgressY = hm.y;

    const forbidden = getForbiddenBedroom(hm);
    const busySpotIds = new Set(
      this.housemates
        .filter((other) => other !== hm && other.activitySpotId)
        .map((other) => other.activitySpotId as string),
    );

    // Enforce gender bedroom segregation, personal bed ownership, and single-occupancy spots
    let available = ACTIVITY_SPOTS.filter((spot) => {
      if (forbidden === 'boys' && pointInBox(spot.x, spot.y, ROOM_ZONES.boys)) return false;
      if (forbidden === 'girls' && pointInBox(spot.x, spot.y, ROOM_ZONES.girls)) return false;
      if (spot.kind === 'bed' && spot.bedOwnerId !== hm.profile.id) return false;
      if (spot.kind === excludeKind) return false;
      if (
        (spot.kind === 'cr1' ||
          spot.kind === 'cr2' ||
          spot.kind === 'treadmill' ||
          spot.kind === 'dumbbell' ||
          spot.kind === 'cook' ||
          spot.kind === 'wash' ||
          spot.kind === 'laundry' ||
          spot.kind === 'confession' ||
          spot.kind === 'activity' ||
          spot.kind === 'lounge' ||
          spot.kind === 'bed' ||
          spot.kind === 'sofa' ||
          spot.kind === 'dining' ||
          spot.kind === 'wander') &&
        busySpotIds.has(spot.id)
      ) {
        return false;
      }
      return true;
    });

    // After finishing a meal at the dining table, strongly prefer washing plates at the island center sink
    if (hm.needsDishWash) {
      hm.needsDishWash = false;
      const sinkSpot = available.find((s) => s.id === 'spot-kitchen-sink');
      if (
        sinkSpot &&
        (!avoidNearPlayer || Math.hypot(sinkSpot.x - this.player.x, sinkSpot.y - this.player.y) > 170) &&
        Math.random() < 0.9
      ) {
        hm.activity = sinkSpot.kind;
        hm.activityPhase = 'moving';
        hm.activitySpotId = sinkSpot.id;
        hm.activityTarget = { x: sinkSpot.x, y: sinkSpot.y };
        hm.activityTimer = 0;
        return;
      }
    }

    if (avoidNearPlayer) {
      const far = available.filter(
        (spot) => Math.hypot(spot.x - this.player.x, spot.y - this.player.y) > 260,
      );
      if (far.length > 0) available = far;
    }

    // Encourage housemates to tour different rooms across the house while keeping signature habits
    const currentRoom = getCurrentRoomLabel(hm.x, hm.y);
    const elsewhere = available.filter((s) => s.label !== currentRoom);
    const wanderPool = elsewhere.length > 0 && Math.random() < 0.72 ? elsewhere : available;

    let preferred: ActivitySpot[] = [];
    const id = hm.profile.id;
    if (id === 'nathan') {
      preferred = available.filter((s) => s.kind === 'bed' || s.kind === 'lounge');
    } else if (id === 'anthony') {
      preferred = available.filter((s) => s.kind === 'dumbbell' || s.kind === 'treadmill');
    } else if (id === 'lorelaine') {
      preferred = available.filter((s) => s.kind === 'bed' || s.kind === 'lounge');
    } else if (id === 'victoria' || id === 'race') {
      preferred = available.filter((s) => s.kind === 'sofa' || s.kind === 'dining');
    } else if (id === 'winwyn') {
      preferred = available.filter(
        (s) =>
          s.kind === 'cook' ||
          s.kind === 'wash' ||
          s.id === 'spot-kitchen-snack' ||
          s.kind === 'dining',
      );
    } else if (id === 'gehlee' && this.jeo?.isSeated) {
      preferred = available.filter((s) => s.kind === 'sofa');
    }

    const usePreferred =
      preferred.length > 0 && Math.random() < (id === 'gehlee' && this.jeo?.isSeated ? 0.85 : 0.44);
    const fallbackPool = available.length > 0 ? available : ACTIVITY_SPOTS.filter((s) => {
      if (forbidden === 'boys' && pointInBox(s.x, s.y, ROOM_ZONES.boys)) return false;
      if (forbidden === 'girls' && pointInBox(s.x, s.y, ROOM_ZONES.girls)) return false;
      if (s.kind === 'bed' && s.bedOwnerId !== hm.profile.id) return false;
      return true;
    });
    const pool = usePreferred ? preferred : wanderPool.length > 0 ? wanderPool : fallbackPool;
    const chosen: ActivitySpot = pick(pool);
    hm.activity = chosen.kind;
    hm.activityPhase = 'moving';
    hm.activitySpotId = chosen.id;
    hm.activityTarget = { x: chosen.x, y: chosen.y };
    hm.activityTimer = 0;
  }

  public resize(width: number, height: number, isTouch: boolean): void {
    const safeW = Math.max(240, Math.floor(width));
    const safeH = Math.max(240, Math.floor(height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.viewW = safeW;
    this.viewH = safeH;
    this.isTouch = isTouch;

    this.canvas.width = Math.floor(safeW * dpr);
    this.canvas.height = Math.floor(safeH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.camera = computeCamera(safeW, safeH, this.player.x, this.player.y, null, 0.016);
  }

  public setDifficulty(difficulty: DifficultyId): void {
    this.difficulty = difficulty;
    if (this.phase === 'TITLE_MENU') {
      this.timeLeft = DIFFICULTIES[difficulty].durationSec;
      this.emitHud(true);
    }
  }

  public syncEquippedSkins(equippedSkins: Record<string, string>): void {
    const baseAll = [...HOUSEMATE_PROFILES, ...NPC_PROFILES];
    for (const hm of this.housemates) {
      const base = baseAll.find((p) => p.id === hm.profile.id);
      if (base) {
        hm.profile = applyEquippedSkinToProfile(base, equippedSkins);
      }
    }
  }

  public getPhase(): GamePhase {
    return this.phase;
  }

  public startGame(difficulty?: DifficultyId): void {
    if (difficulty) this.difficulty = difficulty;
    const cfg = DIFFICULTIES[this.difficulty];

    this.phase = 'PLAYING';
    this.doors = this.createDoors();
    this.player = this.createPlayer();
    this.player.bubble = {
      text: pick(RONNIE_START_LINES),
      ttl: 1.5,
      maxTtl: 1.5,
      tone: 'love',
    };
    this.housemates = this.createHousemates();
    this.jeo = this.createJeo();
    this.jeo.bubble = {
      text: 'Linis muna...',
      ttl: 1.6,
      maxTtl: 1.6,
      tone: 'neutral',
    };

    this.particles = [];
    this.coffee = { active: false, x: 0, y: 0, ttl: 0, bobTime: 0 };
    this.coffeeCooldown = Math.max(7, cfg.coffeeIntervalSec * 0.65);
    this.rarePickup = { active: false, kind: 'pizza', x: 0, y: 0, ttl: 0, bobTime: 0 };
    this.rarePickupCooldown = 14 + Math.random() * 6;
    this.timeFreezeTimer = 0;

    this.timeLeft = cfg.durationSec;
    this.elapsedSec = 0;
    this.lastWholeSecond = cfg.durationSec;
    this.huggedCount = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.maxCombo = 0;
    this.comboBanner = null;
    this.comboBannerTimer = 0;
    this.coffeesCollected = 0;
    this.rarePickupsCollected = 0;
    this.comboHugs = 0;
    this.jeoHits = 0;
    this.hugCoins = 0;
    this.jeoPenaltyCoins = 0;
    this.hitStopTimer = 0;
    this.shakeTimer = 0;
    this.socialCooldown = 2.5;
    this.gatheringCooldown = 9.5;
    this.jeoSofaSpotId = null;
    this.jeoNextSeatBreak = 12;
    this.camera = computeCamera(this.viewW, this.viewH, this.player.x, this.player.y, null, 0.016);

    sound.playStart();
    this.emitHud(true);
  }

  public pause(): void {
    if (this.phase !== 'PLAYING') return;
    this.phase = 'PAUSED';
    this.clearInputs();
    sound.stopVoiceLines();
    sound.playClick();
    this.emitHud(true);
  }

  public resume(): void {
    if (this.phase !== 'PAUSED') return;
    this.phase = 'PLAYING';
    this.lastTimestamp = performance.now();
    sound.playClick();
    this.emitHud(true);
  }

  public returnToMenu(): void {
    this.phase = 'TITLE_MENU';
    this.clearInputs();
    this.doors = this.createDoors();
    this.player = this.createPlayer();
    this.housemates = this.createHousemates();
    this.jeo = this.createJeo();
    this.particles = [];
    this.coffee.active = false;
    this.rarePickup.active = false;
    this.timeFreezeTimer = 0;
    this.timeLeft = DIFFICULTIES[this.difficulty].durationSec;
    this.huggedCount = 0;
    this.hugCoins = 0;
    this.jeoPenaltyCoins = 0;
    this.comboBanner = null;
    sound.stopVoiceLines();
    sound.playClick();
    this.emitHud(true);
  }

  public setKey(code: string, down: boolean): void {
    if (down) this.keys.add(code);
    else this.keys.delete(code);
  }

  public clearInputs(): void {
    this.keys.clear();
    this.joyX = 0;
    this.joyY = 0;
    this.sprintHeldTouch = false;
  }

  public setJoystick(dx: number, dy: number): void {
    const mag = Math.hypot(dx, dy);
    if (mag > 1) {
      this.joyX = dx / mag;
      this.joyY = dy / mag;
    } else {
      this.joyX = dx;
      this.joyY = dy;
    }
  }

  public setSprintTouch(held: boolean): void {
    this.sprintHeldTouch = held;
  }

  public triggerHug(): void {
    if (this.phase !== 'PLAYING') return;
    const p = this.player;
    if (p.hugCooldown > 0 || p.stunTimer > 0) return;

    let lx = 0;
    let ly = 0;
    const moveMag = Math.hypot(p.vx, p.vy);
    if (moveMag > 20) {
      lx = p.vx / moveMag;
      ly = p.vy / moveMag;
    } else if (p.direction === 'left') lx = -1;
    else if (p.direction === 'right') lx = 1;
    else if (p.direction === 'back') ly = -1;
    else ly = 1;
    p.hugDirX = lx;
    p.hugDirY = ly;
    p.hugWave = 1;

    const findClosestTarget = (): HousemateEntity | null => {
      let best: HousemateEntity | null = null;
      let bestDist = Infinity;
      for (const hm of this.housemates) {
        if (hm.isNpc || hm.hugged || hm.inPrivateRoom !== null) continue;
        const dist = Math.hypot(hm.x - p.x, hm.y - p.y);
        const maxDist = hm.inBed ? HUG_RANGE + 14 : HUG_RANGE;
        if (dist <= maxDist && dist < bestDist) {
          bestDist = dist;
          best = hm;
        }
      }
      return best;
    };

    let target = findClosestTarget();
    if (!target) {
      p.x += lx * 5;
      p.y += ly * 5;
      resolveWorldAndObstacles(p, this.doors, false);
      target = findClosestTarget();
    }

    if (target) {
      for (const hm of this.housemates) {
        hm.inHugRange = false;
      }

      if (target.inBed || target.isSeated || target.isLying) {
        this.exitActivitySpot(target);
      }
      target.hugged = true;
      target.isScared = false;
      target.isRunning = false;
      target.isSeated = false;
      target.isLying = false;
      target.inBed = false;
      target.isSleeping = false;
      target.isCooking = false;
      target.isEating = false;
      target.isWashingDishes = false;
      target.isDoingLaundry = false;
      target.isLiftingDumbbell = false;
      target.onTreadmill = false;
      target.isBothered = false;
      target.hadBeenBothered = false;
      target.inHugRange = false;
      target.vx = 0;
      target.vy = 0;
      this.huggedCount += 1;
      const coinGain = target.profile.id === 'gehlee' ? COIN_GEHLEE_HUG : COIN_PER_HUG;
      this.hugCoins += coinGain;
      target.hugOrder = this.huggedCount;
      target.hugPopTimer = HUG_CATCH_DURATION;
      target.huggingNow = true;
      target.bubble = {
        text: pick(target.profile.hugLines),
        ttl: 2.6,
        maxTtl: 2.6,
        tone: 'love',
      };
      target.bubbleCooldown = 1.9;

      const ronnieOnLeft = p.x <= target.x;
      p.direction = ronnieOnLeft ? 'right' : 'left';
      target.direction = ronnieOnLeft ? 'left' : 'right';
      p.hugDirX = ronnieOnLeft ? 1 : -1;
      p.hugDirY = 0;

      p.hugTimer = HUG_CATCH_DURATION;
      p.hugDuration = HUG_CATCH_DURATION;
      p.hugTargetId = target.profile.id;
      p.hugCooldown = HUG_CATCH_DURATION;
      p.vx = 0;
      p.vy = 0;
      p.isMoving = false;
      p.isRunning = false;

      this.spawnHugBurst((p.x + target.x) / 2, (p.y + target.y) / 2 - 28);

      if (target.profile.id === 'gehlee') {
        this.jeo.foreverFrowning = true;
        this.jeo.state = 'GUARDING';
        this.jeo.stateTimer = 0;
        this.jeo.bubble = {
          text: 'GEHLEEYAHH! Lagot ka!',
          ttl: 1.9,
          maxTtl: 1.9,
          tone: 'danger',
        };
        this.jeo.bubbleCooldown = 2.0;
        p.bubble = {
          text: '+20 Coins! (Gehlee)',
          ttl: 1.6,
          maxTtl: 1.6,
          tone: 'boost',
        };
        sound.playJeoAlert();
      } else {
        p.bubble = {
          text: `+${coinGain} Coins`,
          ttl: 1.1,
          maxTtl: 1.1,
          tone: 'boost',
        };
      }

      p.stamina = Math.min(100, p.stamina + STAMINA_HUG_REFILL);
      p.staminaExhausted = false;

      this.comboCount = this.comboTimer > 0 ? this.comboCount + 1 : 1;
      this.comboTimer = COMBO_WINDOW;
      if (this.comboCount >= 2) this.comboHugs += 1;
      if (this.comboCount > this.maxCombo) this.maxCombo = this.comboCount;

      if (this.comboCount >= 3) {
        this.comboBanner = `${this.comboCount}× Hug Streak!`;
        this.comboBannerTimer = 1.6;
      }

      sound.playHug(this.huggedCount, this.comboCount >= 2);
      this.shakeTimer = 0.14;
      this.shakeMagnitude = 3.5;

      const targetCount = this.housemates.filter((h) => !h.isNpc).length;
      if (this.huggedCount >= targetCount) {
        this.spawnVictoryConfetti();
        this.finishGame(true);
      } else {
        this.emitHud(true);
      }
    } else {
      p.hugTimer = HUG_DURATION;
      p.hugDuration = HUG_DURATION;
      p.hugTargetId = null;
      p.hugCooldown = HUG_COOLDOWN;
      sound.playWhoosh();
      const nearbyNpc = this.housemates.find(
        (h) =>
          h.isNpc &&
          h.inPrivateRoom === null &&
          Math.hypot(h.x - p.x, h.y - p.y) <= HUG_RANGE + 22,
      );
      if (nearbyNpc) {
        nearbyNpc.bubble = {
          text: pick(nearbyNpc.profile.idleLines),
          ttl: 1.8,
          maxTtl: 1.8,
          tone: 'neutral',
        };
        nearbyNpc.bubbleCooldown = 3.2;
      } else {
        p.bubble = {
          text: pick(RONNIE_MISS_LINES),
          ttl: 0.75,
          maxTtl: 0.75,
          tone: 'neutral',
        };
      }
      this.spawnDust(p.x, p.y - 6, 4);
    }
  }

  private spawnHugBurst(cx: number, cy: number): void {
    const heartColors = ['#E83663', '#FB7185', '#F43F5E', '#FF4D79', '#FBBF24'];
    for (let i = 0; i < 12; i++) {
      const ang = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.4;
      const spd = 70 + Math.random() * 120;
      this.particles.push({
        kind: i % 3 === 0 ? 'sparkle' : 'heart',
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 65,
        size: i % 3 === 0 ? 7 + Math.random() * 5 : 13 + Math.random() * 9,
        color: heartColors[i % heartColors.length],
        alpha: 1,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.4,
        rotation: (Math.random() - 0.5) * 0.5,
        vRot: (Math.random() - 0.5) * 2.4,
      });
    }
  }

  private spawnBonkBurst(cx: number, cy: number): void {
    const colors = ['#EF4444', '#FBBF24', '#FFFFFF', '#FB923C'];
    for (let i = 0; i < 10; i++) {
      const ang = (Math.PI * 2 * i) / 10 + (Math.random() - 0.5) * 0.35;
      const spd = 90 + Math.random() * 110;
      this.particles.push({
        kind: i % 2 === 0 ? 'bonk' : 'sparkle',
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        size: i % 2 === 0 ? 11 + Math.random() * 5 : 8 + Math.random() * 4,
        color: colors[i % colors.length],
        alpha: 1,
        life: 0,
        maxLife: 0.48 + Math.random() * 0.25,
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 6,
      });
    }
  }

  private spawnDust(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'dust',
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 6,
        vx: (Math.random() - 0.5) * 45,
        vy: -12 - Math.random() * 25,
        size: 4 + Math.random() * 4,
        color: this.player.turboTimer > 0 ? '#FDE68A' : 'rgba(214, 185, 140, 0.9)',
        alpha: 0.75,
        life: 0,
        maxLife: 0.34 + Math.random() * 0.16,
        rotation: 0,
        vRot: 0,
      });
    }
  }

  private spawnSaunaSteam(x: number, y: number): void {
    this.particles.push({
      kind: 'steam',
      x: x + (Math.random() - 0.5) * 26,
      y: y - 24 + (Math.random() - 0.5) * 12,
      vx: (Math.random() - 0.5) * 16,
      vy: -24 - Math.random() * 22,
      size: 7 + Math.random() * 5,
      color: 'rgba(255, 255, 255, 0.72)',
      alpha: 0.65,
      life: 0,
      maxLife: 0.75 + Math.random() * 0.35,
      rotation: 0,
      vRot: 0,
    });
  }

  private spawnCookingSteam(x: number, y: number): void {
    this.particles.push({
      kind: 'steam',
      x: x + (Math.random() - 0.5) * 14,
      y: y + (Math.random() - 0.5) * 6,
      vx: (Math.random() - 0.5) * 10,
      vy: -28 - Math.random() * 18,
      size: 5 + Math.random() * 3.5,
      color: 'rgba(255, 247, 237, 0.8)',
      alpha: 0.68,
      life: 0,
      maxLife: 0.62 + Math.random() * 0.25,
      rotation: 0,
      vRot: 0,
    });
  }

  private spawnSoapBubble(x: number, y: number): void {
    this.particles.push({
      kind: 'bubble',
      x: x + (Math.random() - 0.5) * 22,
      y: y + (Math.random() - 0.5) * 8,
      vx: (Math.random() - 0.5) * 16,
      vy: -22 - Math.random() * 18,
      size: 4 + Math.random() * 3.8,
      color: '#BAE6FD',
      alpha: 0.9,
      life: 0,
      maxLife: 0.75 + Math.random() * 0.35,
      rotation: 0,
      vRot: 0,
    });
  }

  private spawnVictoryConfetti(): void {
    const colors = ['#E83663', '#2558D4', '#FBBF24', '#10B981', '#8B5CF6', '#FB923C'];
    for (let i = 0; i < 65; i++) {
      this.particles.push({
        kind: i % 5 === 0 ? 'heart' : 'confetti',
        x: this.player.x + (Math.random() - 0.5) * 520,
        y: this.player.y - 120 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 190,
        vy: -140 - Math.random() * 190,
        size: i % 5 === 0 ? 15 : 8 + Math.random() * 6,
        color: colors[i % colors.length],
        alpha: 1,
        life: 0,
        maxLife: 1.8 + Math.random() * 1.1,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 8,
      });
    }
  }

  private finishGame(won: boolean): void {
    this.phase = won ? 'VICTORY' : 'TIME_UP';
    const cfg = DIFFICULTIES[this.difficulty];
    const remaining = Math.max(0, this.timeLeft);
    const elapsed = Math.min(cfg.durationSec, Math.max(0.1, this.elapsedSec));

    let stars = 0;
    if (won) {
      if (remaining >= cfg.threeStarRemaining) stars = 3;
      else if (remaining >= cfg.twoStarRemaining) stars = 2;
      else stars = 1;
      sound.playVictory();
    } else {
      sound.playTimeUp();
    }

    const speedBonusCoins = won
      ? 10 + Math.round((remaining / Math.max(1, cfg.durationSec)) * 30)
      : 0;
    const netCoins = Math.max(0, this.hugCoins + speedBonusCoins - this.jeoPenaltyCoins);

    const targets = this.housemates.filter((h) => !h.isNpc);
    const huggedIds = targets.filter((h) => h.hugged).map((h) => h.profile.id);
    const gehleeHugged = huggedIds.includes('gehlee');
    const powerupsCollected = this.coffeesCollected + this.rarePickupsCollected;

    const { isNewBest, newlyUnlockedBadges } = this.callbacks.saveBestRecord({
      difficulty: this.difficulty,
      elapsedSec: won ? elapsed : null,
      huggedCount: this.huggedCount,
      gehleeHugged,
      jeoHits: this.jeoHits,
      stars,
      comboHugs: this.comboHugs,
      powerupsCollected,
      coinsEarned: netCoins,
    });
    const record = this.callbacks.getBestRecords()[this.difficulty];

    const result: GameResult = {
      won,
      difficulty: this.difficulty,
      huggedCount: this.huggedCount,
      totalHousemates: targets.length,
      deployedIds: targets.map((h) => h.profile.id),
      huggedIds,
      timeLeft: remaining,
      elapsedSec: elapsed,
      stars,
      maxCombo: this.maxCombo,
      coffeesCollected: this.coffeesCollected,
      comboHugs: this.comboHugs,
      powerupsCollected,
      jeoHits: this.jeoHits,
      hugCoins: this.hugCoins,
      speedBonusCoins,
      jeoPenaltyCoins: this.jeoPenaltyCoins,
      netCoins,
      isNewBest,
      bestElapsedSec: record.bestElapsedSec,
      newlyUnlockedBadges,
    };

    this.clearInputs();
    this.emitHud(true);
    this.callbacks.onFinish(result);
  }

  private startLoop(): void {
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      if (this.destroyed) return;
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      this.update(dt);
      this.draw();
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private update(dt: number): void {
    if (this.phase === 'PAUSED') return;

    this.worldTime += dt;

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    this.updateParticles(dt);

    if (this.phase === 'TITLE_MENU') {
      this.updateAttract(dt);
      this.updateDoors(dt);
      this.camera = computeCamera(this.viewW, this.viewH, 860, 1740, this.camera, dt);
      return;
    }

    if (this.phase === 'VICTORY' || this.phase === 'TIME_UP') {
      this.player.hugTimer = Math.max(0, this.player.hugTimer - dt);
      if (this.player.hugTimer > 0 && this.player.hugTargetId) {
        const target = this.housemates.find((h) => h.profile.id === this.player.hugTargetId);
        if (target) {
          const offsetX = this.player.direction === 'right' ? -20 : 20;
          const snap = 1 - Math.exp(-22 * dt);
          this.player.x += (target.x + offsetX - this.player.x) * snap;
          this.player.y += (target.y + 1 - this.player.y) * snap;
          resolveWorldAndObstacles(this.player, this.doors, false);
        }
      } else if (this.player.hugTimer <= 0) {
        this.player.hugTargetId = null;
      }

      for (const hm of this.housemates) {
        hm.hugPopTimer = Math.max(0, hm.hugPopTimer - dt);
        if (hm.hugPopTimer <= 0 || this.player.hugTargetId !== hm.profile.id) {
          hm.huggingNow = false;
        }
        hm.animTime += dt * 0.6;
        hm.bubble = tickBubble(hm.bubble, dt);
      }
      this.jeo.mopPhase += dt * 0.6;
      this.jeo.bubble = tickBubble(this.jeo.bubble, dt);
      this.player.hugWave = Math.max(0, this.player.hugWave - dt * 2.8);
      this.player.bubble = tickBubble(this.player.bubble, dt);
      this.updateDoors(dt);
      this.camera = computeCamera(this.viewW, this.viewH, this.player.x, this.player.y, this.camera, dt);
      return;
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return;
    }

    if (this.timeFreezeTimer > 0) {
      this.timeFreezeTimer = Math.max(0, this.timeFreezeTimer - dt);
    } else {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
    }
    this.elapsedSec += dt;

    const wholeSec = Math.ceil(this.timeLeft);
    if (wholeSec < this.lastWholeSecond && wholeSec > 0 && wholeSec <= 5) {
      sound.playTick(wholeSec <= 3);
    }
    this.lastWholeSecond = wholeSec;

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }
    if (this.comboBannerTimer > 0) {
      this.comboBannerTimer -= dt;
      if (this.comboBannerTimer <= 0) this.comboBanner = null;
    }

    this.updatePlayer(dt);
    this.updateHousemates(dt);
    this.updateSocialInteractions(dt);
    this.updateJeo(dt);
    this.updateDoors(dt);
    this.updateCoffee(dt);
    this.updateRarePickup(dt);

    this.camera = computeCamera(this.viewW, this.viewH, this.player.x, this.player.y, this.camera, dt);

    if (this.timeLeft <= 0) {
      this.finishGame(false);
      return;
    }

    this.emitHud(false);
  }

  private updateAttract(dt: number): void {
    const p = this.player;
    p.x = 970 + Math.sin(this.worldTime * 0.6) * 55;
    p.y = 1855 + Math.cos(this.worldTime * 0.8) * 20;
    p.isMoving = false;
    p.direction = 'front';
    p.animTime += dt * 0.5;

    for (const hm of this.housemates) {
      hm.bubble = tickBubble(hm.bubble, dt);
      this.stepHousemateActivity(hm, dt, 1);
    }

    this.jeo.mopPhase += dt;
    this.jeo.wanderTimer -= dt;
    if (this.jeo.wanderTimer <= 0) {
      this.jeo.wanderAngle += (Math.random() - 0.5) * 2;
      this.jeo.wanderTimer = 1.8 + Math.random() * 1.4;
    }
    this.jeo.vx = Math.cos(this.jeo.wanderAngle) * 52;
    this.jeo.vy = Math.sin(this.jeo.wanderAngle) * 52;
    this.jeo.x += this.jeo.vx * dt;
    this.jeo.y += this.jeo.vy * dt;
    resolveWorldAndObstacles(this.jeo, this.doors, false);
    this.jeo.direction = directionFromVec(this.jeo.vx, this.jeo.vy, this.jeo.direction);
    this.jeo.animTime += dt * 0.7;
  }

  private updateDoors(dt: number): void {
    const p = this.player;
    const jeo = this.jeo;

    const getDesiredSide = (
      door: DoorEntity,
      dcx: number,
      dcy: number,
      ent: { x: number; y: number; vx: number; vy: number; direction: Direction },
    ): 1 | -1 => {
      if (door.orientation === 'vertical') {
        if (Math.abs(ent.vx) > 20) return ent.vx > 0 ? 1 : -1;
        if (ent.direction === 'right') return 1;
        if (ent.direction === 'left') return -1;
        return ent.x < dcx ? 1 : -1;
      }
      if (Math.abs(ent.vy) > 20) return ent.vy > 0 ? 1 : -1;
      if (ent.direction === 'front') return 1;
      if (ent.direction === 'back') return -1;
      return ent.y < dcy ? 1 : -1;
    };

    for (const door of this.doors) {
      door.blockedToastCooldown = Math.max(0, door.blockedToastCooldown - dt);
      const dcx = door.x + door.w / 2;
      const dcy = door.y + door.h / 2;
      let shouldOpen = false;
      let bestDist = Infinity;
      let desiredSide: 1 | -1 | null = null;

      if (!door.lockedForPlayer) {
        const dp = Math.hypot(p.x - dcx, p.y - dcy);
        if (dp < 82) {
          shouldOpen = true;
          bestDist = dp;
          desiredSide = getDesiredSide(door, dcx, dcy, p);
        }
        if (door.id !== 'door-girls') {
          const dj = Math.hypot(jeo.x - dcx, jeo.y - dcy);
          if (dj < 78 && dj < bestDist) {
            shouldOpen = true;
            bestDist = dj;
            desiredSide = getDesiredSide(door, dcx, dcy, jeo);
          }
        }
      }

      for (const hm of this.housemates) {
        if (door.id === 'door-boys' && !hm.isNpc) continue;
        if (door.id === 'door-girls' && hm.isNpc) continue;
        const dist = Math.hypot(hm.x - dcx, hm.y - dcy);
        if (door.style === 'bath' || door.style === 'confession' || door.style === 'activity') {
          // Open while housemate is walking through doorway, shut once settled inside for privacy/darkness
          const settledInside = hm.inPrivateRoom !== null && hm.activityPhase === 'performing';
          if (!settledInside && dist < 66 && dist < bestDist) {
            shouldOpen = true;
            bestDist = dist;
            desiredSide = getDesiredSide(door, dcx, dcy, hm);
          }
        } else if (dist < 78 && dist < bestDist) {
          shouldOpen = true;
          bestDist = dist;
          desiredSide = getDesiredSide(door, dcx, dcy, hm);
        }
      }

      if (shouldOpen && desiredSide !== null && door.openAmount < 0.2) {
        door.swingDir = desiredSide;
      }

      const target = shouldOpen ? 1 : 0;
      const rate = shouldOpen ? 10 : 7;
      door.openAmount += (target - door.openAmount) * Math.min(1, rate * dt);
      if (Math.abs(target - door.openAmount) < 0.01) door.openAmount = target;
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.player;

    p.hugTimer = Math.max(0, p.hugTimer - dt);
    p.hugCooldown = Math.max(0, p.hugCooldown - dt);
    p.hugWave = Math.max(0, p.hugWave - dt * 3.6);
    p.turboTimer = Math.max(0, p.turboTimer - dt);
    p.calmTimer = Math.max(0, p.calmTimer - dt);
    p.invisibleTimer = Math.max(0, p.invisibleTimer - dt);
    p.stunTimer = Math.max(0, p.stunTimer - dt);
    p.bubble = tickBubble(p.bubble, dt);

    if (p.hugTimer <= 0 && p.hugTargetId) {
      p.hugTargetId = null;
      for (const hm of this.housemates) {
        hm.huggingNow = false;
      }
    }

    if (Math.hypot(p.knockVx, p.knockVy) > 8) {
      p.x += p.knockVx * dt;
      p.y += p.knockVy * dt;
      const decay = Math.exp(-9.5 * dt);
      p.knockVx *= decay;
      p.knockVy *= decay;
      resolveWorldAndObstacles(p, this.doors, false);
    } else {
      p.knockVx = 0;
      p.knockVy = 0;
    }

    if (p.hugTimer > 0 && p.hugTargetId) {
      const target = this.housemates.find((h) => h.profile.id === p.hugTargetId);
      if (target) {
        const ronnieOnLeft = p.x <= target.x;
        p.direction = ronnieOnLeft ? 'right' : 'left';
        target.direction = ronnieOnLeft ? 'left' : 'right';
        const goalX = target.x + (ronnieOnLeft ? -20 : 20);
        const goalY = target.y + 1;
        const snap = 1 - Math.exp(-22 * dt);
        p.x += (goalX - p.x) * snap;
        p.y += (goalY - p.y) * snap;
        resolveWorldAndObstacles(p, this.doors, false);
        p.vx = 0;
        p.vy = 0;
        p.isMoving = false;
        p.isRunning = false;
        return;
      }
    }

    let ix = this.joyX;
    let iy = this.joyY;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) ix -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) ix += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) iy -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) iy += 1;

    const mag = Math.hypot(ix, iy);
    if (mag > 1) {
      ix /= mag;
      iy /= mag;
    }

    const controlScale = p.stunTimer > 0 ? 0.32 : 1;
    p.isMoving = mag > 0.08;

    const wantsSprint =
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.sprintHeldTouch) &&
      p.isMoving &&
      p.stunTimer <= 0;

    if (p.turboTimer > 0) {
      p.stamina = 100;
      p.staminaExhausted = false;
      p.isRunning = wantsSprint || p.isMoving;
    } else if (wantsSprint && !p.staminaExhausted && p.stamina > 0) {
      p.isRunning = true;
      p.stamina = Math.max(0, p.stamina - STAMINA_DRAIN_PER_SEC * dt);
      if (p.stamina <= 0) {
        p.staminaExhausted = true;
        p.isRunning = false;
      }
    } else {
      p.isRunning = false;
      const regen = p.isMoving ? STAMINA_REGEN_WALK : STAMINA_REGEN_IDLE;
      p.stamina = Math.min(100, p.stamina + regen * dt);
      if (p.staminaExhausted && p.stamina >= 28) {
        p.staminaExhausted = false;
      }
    }

    let speed = (p.isRunning ? PLAYER_RUN_SPEED : PLAYER_WALK_SPEED) * controlScale;
    if (p.turboTimer > 0) speed *= PLAYER_TURBO_MULT;

    let vx = ix * speed;
    let vy = iy * speed;

    if (!p.hugTargetId && p.hugTimer > HUG_DURATION * 0.45) {
      const ratio = (p.hugTimer - HUG_DURATION * 0.45) / (HUG_DURATION * 0.55);
      vx += p.hugDirX * HUG_LUNGE_SPEED * ratio;
      vy += p.hugDirY * HUG_LUNGE_SPEED * ratio;
    }

    p.vx = vx;
    p.vy = vy;
    p.x += vx * dt;
    p.y += vy * dt;
    const hitLockedDoor = resolveWorldAndObstacles(p, this.doors, false);

    if (hitLockedDoor && hitLockedDoor.blockedToastCooldown <= 0) {
      hitLockedDoor.blockedToastCooldown = 1.8;
      p.bubble = {
        text:
          hitLockedDoor.id === 'door-confession'
            ? 'Bawal sa Confession Room!'
            : hitLockedDoor.id === 'door-activity'
              ? 'Bawal sa Activity Room!'
              : 'Bawal pumasok sa CR!',
        ttl: 1.4,
        maxTtl: 1.4,
        tone: 'alert',
      };
    }

    const wasSauna = p.inSauna;
    p.inSauna = pointInBox(p.x, p.y, ROOM_ZONES.sauna);
    if (p.inSauna) {
      if (!wasSauna && !p.bubble) {
        p.bubble = { text: 'Init sa sauna!', ttl: 1.3, maxTtl: 1.3, tone: 'neutral' };
      }
      this.playerSaunaSteamTimer -= dt;
      if (this.playerSaunaSteamTimer <= 0) {
        this.spawnSaunaSteam(p.x, p.y);
        this.playerSaunaSteamTimer = 0.34;
      }
    }

    const wasTreadmill = p.onTreadmill;
    p.onTreadmill = pointInBox(p.x, p.y, TREADMILL_ZONE);
    if (p.onTreadmill) {
      if (!wasTreadmill && !p.bubble) {
        p.bubble = { text: 'Cardio muna!', ttl: 1.2, maxTtl: 1.2, tone: 'neutral' };
      }
      if (!p.isMoving) {
        p.direction = 'left';
        p.animTime += dt * 1.45;
      }
    }

    if (p.isMoving) {
      p.direction = directionFromVec(ix * 100, iy * 100, p.direction);
      p.animTime += dt * (p.isRunning ? 1.45 : 1.0);

      if ((p.isRunning || p.turboTimer > 0) && p.stunTimer <= 0) {
        this.dustTimer -= dt;
        if (this.dustTimer <= 0) {
          this.spawnDust(p.x, p.y, 1);
          this.dustTimer = 0.085;
        }
      }
    }
  }

  private stepHousemateActivity(
    hm: HousemateEntity,
    dt: number,
    speedMult: number,
  ): void {
    const spot: ActivitySpot =
      (hm.activitySpotId ? ACTIVITY_SPOTS.find((s) => s.id === hm.activitySpotId) : undefined) ?? {
        id: 'spot-group-wander',
        kind: 'wander',
        x: hm.activityTarget?.x ?? hm.x,
        y: hm.activityTarget?.y ?? hm.y,
        facing: 'front',
        label: 'Living Area',
        lines: GROUP_TAMBAYAN_LINES,
      };
    if (!hm.activityTarget) {
      this.assignNextActivity(hm);
      return;
    }

    hm.inPrivateRoom = getPrivateZoneAt(hm.x, hm.y);

    if (hm.activityPhase === 'performing') {
      hm.vx = 0;
      hm.vy = 0;
      hm.isRunning = false;
      hm.isScared = false;
      hm.direction = spot.facing;
      hm.activityTimer -= dt;

      if (hm.inSauna) {
        hm.steamCooldown -= dt;
        if (hm.steamCooldown <= 0) {
          this.spawnSaunaSteam(hm.x, hm.y);
          hm.steamCooldown = 0.38;
        }
      } else if (hm.isCooking) {
        hm.animTime += dt * 1.45;
        hm.steamCooldown -= dt;
        if (hm.steamCooldown <= 0) {
          this.spawnCookingSteam(482, 1462);
          hm.steamCooldown = 0.32;
        }
      } else if (hm.isWashingDishes) {
        hm.animTime += dt * 1.5;
        hm.steamCooldown -= dt;
        if (hm.steamCooldown <= 0) {
          this.spawnSoapBubble(546, 1582);
          hm.steamCooldown = 0.28;
        }
      } else if (hm.isDoingLaundry) {
        hm.animTime += dt * 1.45;
        hm.steamCooldown -= dt;
        if (hm.steamCooldown <= 0) {
          const isRight = hm.activitySpotId === 'spot-laundry-right';
          this.spawnSoapBubble(isRight ? 1226 : 954, isRight ? 1265 : 1206);
          hm.steamCooldown = 0.3;
        }
      } else if (hm.onTreadmill) {
        hm.animTime += dt * 1.65;
      } else if (hm.isLiftingDumbbell) {
        hm.animTime += dt * 1.35;
      } else {
        hm.animTime += dt * 0.45;
      }

      if (hm.activityTimer <= 0) {
        const finishedKind = hm.activity;
        if (finishedKind === 'dining') {
          hm.needsDishWash = true;
        }
        this.exitActivitySpot(hm);
        this.assignNextActivity(hm, finishedKind, hm.hugged);
      }
      return;
    }

    // Moving toward chosen activity spot through open doorways
    const distToSpot = Math.hypot(hm.activityTarget.x - hm.x, hm.activityTarget.y - hm.y);
    if (distToSpot <= 22) {
      hm.x = hm.activityTarget.x;
      hm.y = hm.activityTarget.y;
      hm.vx = 0;
      hm.vy = 0;
      hm.activityPhase = 'performing';
      // Activity lasts 3 to 5 seconds
      hm.activityTimer =
        ACTIVITY_MIN_SEC + Math.random() * (ACTIVITY_MAX_SEC - ACTIVITY_MIN_SEC);
      hm.direction = spot.facing;
      hm.isSeated = spot.kind === 'sofa' || spot.kind === 'dining';
      hm.inBed = spot.kind === 'bed';
      hm.isLying = spot.kind === 'lounge' || spot.kind === 'bed';
      hm.isSleeping = spot.kind === 'bed' || (spot.kind === 'lounge' && hm.profile.id === 'nathan');
      hm.isCooking = spot.kind === 'cook';
      hm.isEating = spot.kind === 'dining';
      hm.isWashingDishes = spot.kind === 'wash';
      hm.isDoingLaundry = spot.kind === 'laundry';
      hm.isLiftingDumbbell = spot.kind === 'dumbbell';
      hm.onTreadmill = spot.kind === 'treadmill';
      hm.inSauna = spot.kind === 'sauna';
      hm.inPrivateRoom = getPrivateZoneAt(hm.x, hm.y);
      hm.stuckTimer = 0;
      hm.lastProgressX = hm.x;
      hm.lastProgressY = hm.y;

      if (hm.inPrivateRoom === null && hm.bubbleCooldown <= 0 && !hm.hugged) {
        const linePool =
          hm.isSleeping
            ? spot.lines
            : spot.kind === 'dumbbell' && hm.profile.id === 'anthony'
              ? ['Easy reps, bro! 💪', 'Getting that pump!', 'No days off!']
              : hm.profile.id === 'race' && spot.kind === 'sofa'
                ? ['*tulala mode*', 'Just spacing out...']
                : spot.lines;
        hm.bubble = {
          text: pick(linePool),
          ttl: 1.7,
          maxTtl: 1.7,
          tone: 'neutral',
        };
        hm.bubbleCooldown = 3.2;
      }
      return;
    }

    const leavingPrivateRoom =
      hm.inPrivateRoom !== null && getPrivateZoneAt(hm.activityTarget.x, hm.activityTarget.y) !== hm.inPrivateRoom;
    const forbidden = getForbiddenBedroom(hm);

    const ignoreObs =
      spot.kind === 'sofa' ||
      spot.kind === 'lounge' ||
      spot.kind === 'bed' ||
      spot.kind === 'dining' ||
      spot.kind === 'treadmill'
        ? spot.obstacleId
        : undefined;

    const wp = findNextNavWaypoint(
      hm.x,
      hm.y,
      hm.activityTarget.x,
      hm.activityTarget.y,
      this.doors,
      true,
      ignoreObs,
      forbidden,
    );
    const dx = wp.x - hm.x;
    const dy = wp.y - hm.y;
    const mag = Math.hypot(dx, dy) || 1;
    let steerX = (dx / mag) * 2.2;
    let steerY = (dy / mag) * 2.2;

    if (!leavingPrivateRoom) {
      for (const obs of HOUSE_OBSTACLES) {
        if (obs.walkOver || obs.id === ignoreObs) continue;
        const { dx: odx, dy: ody, dist: od } = obstacleRepulsion(hm.x, hm.y, obs);
        if (od > 0.01 && od < 38) {
          const strength = ((38 - od) / 38) * 1.45;
          steerX += (odx / od) * strength;
          steerY += (ody / od) * strength;
        }
      }
      const { rx, ry } = wallRepulsion(hm.x, hm.y, this.doors, true, forbidden);
      steerX += rx * 0.55;
      steerY += ry * 0.55;
    }

    if (hm.stuckTimer > 0.4) {
      if (leavingPrivateRoom) {
        const doorCenterX =
          hm.inPrivateRoom === 'cr1'
            ? 886
            : hm.inPrivateRoom === 'cr2'
              ? 1038
              : hm.inPrivateRoom === 'activity'
                ? 735
                : 813;
        const doorCenterY =
          hm.inPrivateRoom === 'confession'
            ? 162
            : hm.inPrivateRoom === 'activity'
              ? 113
              : 1266;
        const toDoorX = doorCenterX - hm.x;
        const toDoorY = doorCenterY - hm.y;
        const dd = Math.hypot(toDoorX, toDoorY) || 1;
        steerX = (toDoorX / dd) * 3;
        steerY = (toDoorY / dd) * 3;
      } else {
        // Choose the clearest open direction biased toward the target waypoint
        let bestSlideX = steerX;
        let bestSlideY = steerY;
        let bestScore = -Infinity;
        for (let i = 0; i < 12; i++) {
          const ang = (Math.PI * 2 * i) / 12;
          const rx = Math.cos(ang);
          const ry = Math.sin(ang);
          const clear = measureRayClearance(
            hm.x,
            hm.y,
            rx,
            ry,
            this.doors,
            true,
            ignoreObs,
            forbidden,
          );
          const align = rx * (dx / mag) + ry * (dy / mag);
          const score = (clear >= 52 ? 1.4 : clear / 52 - 1.5) + align * 1.2;
          if (score > bestScore) {
            bestScore = score;
            bestSlideX = rx;
            bestSlideY = ry;
          }
        }
        steerX = bestSlideX;
        steerY = bestSlideY;
      }
    }

    const steerMag = Math.hypot(steerX, steerY) || 1;
    const speed = hm.profile.baseSpeed * 1.15 * speedMult;
    const desiredVx = (steerX / steerMag) * speed;
    const desiredVy = (steerY / steerMag) * speed;
    const smooth = 1 - Math.exp(-9 * dt);
    hm.vx += (desiredVx - hm.vx) * smooth;
    hm.vy += (desiredVy - hm.vy) * smooth;
    hm.x += hm.vx * dt;
    hm.y += hm.vy * dt;

    resolveWorldAndObstacles(hm, this.doors, true, ignoreObs, forbidden);
    hm.inPrivateRoom = getPrivateZoneAt(hm.x, hm.y);

    // Require genuine >28px progress to reset stuckTimer so wall-oscillations are caught immediately
    if (Math.hypot(hm.x - hm.lastProgressX, hm.y - hm.lastProgressY) > 28) {
      hm.lastProgressX = hm.x;
      hm.lastProgressY = hm.y;
      hm.stuckTimer = 0;
    } else {
      hm.stuckTimer += dt;
      if (hm.stuckTimer > 1.25) {
        hm.stuckTimer = 0;
        hm.lastProgressX = hm.x;
        hm.lastProgressY = hm.y;
        if (leavingPrivateRoom) {
          if (hm.inPrivateRoom === 'cr1') {
            hm.x = 886;
            hm.y = 1266;
          } else if (hm.inPrivateRoom === 'cr2') {
            hm.x = 1038;
            hm.y = 1266;
          } else if (hm.inPrivateRoom === 'confession') {
            hm.x = 755;
            hm.y = 162;
          } else if (hm.inPrivateRoom === 'activity') {
            hm.x = 735;
            hm.y = 152;
          }
          hm.inPrivateRoom = getPrivateZoneAt(hm.x, hm.y);
        } else {
          this.assignNextActivity(hm, hm.activity, hm.hugged);
        }
      }
    }

    hm.isRunning = false;
    hm.isScared = false;
    hm.dirHoldTimer = Math.max(0, hm.dirHoldTimer - dt);
    const nextDir = directionFromVec(hm.vx, hm.vy, hm.direction);
    if (nextDir !== hm.direction && hm.dirHoldTimer <= 0) {
      hm.direction = nextDir;
      hm.dirHoldTimer = 0.22;
    }
    hm.animTime += dt * 0.9;
  }

  private updateHousemates(dt: number): void {
    const cfg = DIFFICULTIES[this.difficulty];
    const p = this.player;

    let closestTargetId: string | null = null;
    let closestTargetDist = Infinity;
    if (p.hugCooldown <= 0 && !p.hugTargetId) {
      for (const candidate of this.housemates) {
        if (candidate.isNpc || candidate.hugged || candidate.inPrivateRoom !== null) continue;
        const dist = Math.hypot(candidate.x - p.x, candidate.y - p.y);
        const maxDist = candidate.inBed ? HUG_RANGE + 14 : HUG_RANGE;
        if (dist <= maxDist && dist < closestTargetDist) {
          closestTargetDist = dist;
          closestTargetId = candidate.profile.id;
        }
      }
    }

    for (const hm of this.housemates) {
      hm.hugPopTimer = Math.max(0, hm.hugPopTimer - dt);
      hm.bubble = tickBubble(hm.bubble, dt);
      hm.bubbleCooldown = Math.max(0, hm.bubbleCooldown - dt);
      hm.inPrivateRoom = getPrivateZoneAt(hm.x, hm.y);

      if (hm.isNpc) {
        hm.inHugRange = false;
        hm.isScared = false;
        const distPlayer = Math.hypot(hm.x - p.x, hm.y - p.y);
        if (
          hm.inPrivateRoom === null &&
          hm.bubbleCooldown <= 0 &&
          !hm.bubble &&
          (distPlayer < 140 || Math.random() < 0.006)
        ) {
          hm.bubble = {
            text: pick(hm.profile.idleLines),
            ttl: 1.8,
            maxTtl: 1.8,
            tone: 'neutral',
          };
          hm.bubbleCooldown = 4.0 + Math.random() * 2.4;
        }
        this.stepHousemateActivity(hm, dt, cfg.housemateSpeedMult * 0.92);
        continue;
      }

      if (hm.hugged) {
        if (hm.huggingNow) {
          if (hm.hugPopTimer <= 0 || p.hugTimer <= 0 || p.hugTargetId !== hm.profile.id) {
            hm.huggingNow = false;
            hm.isBothered = false;
            this.assignNextActivity(hm, undefined, true);
          } else {
            hm.vx = 0;
            hm.vy = 0;
            hm.isRunning = false;
            hm.isScared = false;
            hm.isBothered = false;
            hm.inHugRange = false;
            continue;
          }
        }

        const distPlayer = Math.hypot(hm.x - p.x, hm.y - p.y);
        if (!hm.isBothered && distPlayer > HOUSEMATE_BOTHERED_DIST) {
          hm.isBothered = true;
          hm.hadBeenBothered = true;
          hm.bubble = {
            text:
              hm.profile.id === 'gehlee'
                ? pick(GEHLEE_BOTHERED_LINES)
                : pick(HOUSEMATE_BOTHERED_LINES),
            ttl: 1.7,
            maxTtl: 1.7,
            tone: 'alert',
          };
          hm.bubbleCooldown = 2.4;
        } else if (hm.isBothered && distPlayer <= HOUSEMATE_RECONCILE_DIST) {
          hm.isBothered = false;
          if (hm.bubbleCooldown <= 0) {
            hm.bubble = {
              text: pick(HOUSEMATE_FAKE_SMILE_LINES),
              ttl: 1.4,
              maxTtl: 1.4,
              tone: 'love',
            };
            hm.bubbleCooldown = 2.4;
          }
        }

        // Hugged housemates actively walk away from Ronnie instead of lingering
        this.stepHousemateActivity(hm, dt, 0.95);
        hm.isRunning = false;
        hm.isScared = false;
        hm.inHugRange = false;
        continue;
      }

      // Unhugged housemates: finish short 3-5s private room stay if inside CR/Confession, else flee Ronnie if nearby
      const dxFromPlayer = hm.x - p.x;
      const dyFromPlayer = hm.y - p.y;
      const distPlayer = Math.hypot(dxFromPlayer, dyFromPlayer);
      hm.inHugRange = hm.profile.id === closestTargetId;

      if (hm.inPrivateRoom === null && distPlayer < cfg.fleeRadius && p.calmTimer <= 0) {
        if (hm.activityPhase === 'performing' && (hm.isSeated || hm.isLying || hm.inBed)) {
          this.exitActivitySpot(hm);
        }
        hm.isSeated = false;
        hm.isLying = false;
        hm.inBed = false;
        hm.isSleeping = false;
        hm.isCooking = false;
        hm.isEating = false;
        hm.isWashingDishes = false;
        hm.isDoingLaundry = false;
        hm.isLiftingDumbbell = false;
        hm.onTreadmill = false;
        hm.inSauna = false;
        const wasScared = hm.isScared;
        hm.isScared = true;
        hm.isRunning = true;

        if (!wasScared) {
          if (hm.profile.id === 'gehlee') {
            hm.bubble = {
              text: 'JEOWAHH',
              ttl: 1.65,
              maxTtl: 1.65,
              tone: 'danger',
            };
            hm.bubbleCooldown = 3.2;
            if (this.jeo.state === 'MOPPING' || this.jeo.state === 'COOLDOWN') {
              this.jeo.state = 'GUARDING';
            }
            sound.playGehleeJeyowah();
            this.jeo.bubble = {
              text: 'GEHLEEYAHH!',
              ttl: 1.75,
              maxTtl: 1.75,
              tone: 'danger',
            };
            this.jeo.bubbleCooldown = 2.5;
          } else if (hm.bubbleCooldown <= 0) {
            hm.bubble = {
              text: pick(hm.profile.fleeLines),
              ttl: 1.35,
              maxTtl: 1.35,
              tone: 'alert',
            };
            hm.bubbleCooldown = 3.8 + Math.random() * 2.2;
          }
        }

        hm.jukePhase += dt * hm.profile.jukeFreq;
        const juke = Math.sin(hm.jukePhase) * hm.profile.jukeStrength;
        const forbidden = getForbiddenBedroom(hm);

        const fleeDir = findSmartFleeDir(hm, p.x, p.y, this.doors, juke);
        let steerX = fleeDir.x * 2.4;
        let steerY = fleeDir.y * 2.4;

        for (const obs of HOUSE_OBSTACLES) {
          if (obs.walkOver) continue;
          const { dx: odx, dy: ody, dist: od } = obstacleRepulsion(hm.x, hm.y, obs);
          if (od > 0.01 && od < 40) {
            const strength = ((40 - od) / 40) * 1.4;
            steerX += (odx / od) * strength;
            steerY += (ody / od) * strength;
          }
        }
        const { rx, ry } = wallRepulsion(hm.x, hm.y, this.doors, false, forbidden);
        steerX += rx * 0.65;
        steerY += ry * 0.65;

        const steerMag = Math.hypot(steerX, steerY) || 1;
        const targetSpeed = hm.profile.fleeSpeed * cfg.housemateSpeedMult;
        const desiredVx = (steerX / steerMag) * targetSpeed;
        const desiredVy = (steerY / steerMag) * targetSpeed;
        const turnSmooth = 1 - Math.exp(-11 * dt);
        hm.vx += (desiredVx - hm.vx) * turnSmooth;
        hm.vy += (desiredVy - hm.vy) * turnSmooth;
        hm.x += hm.vx * dt;
        hm.y += hm.vy * dt;
        resolveWorldAndObstacles(hm, this.doors, false, undefined, forbidden);
        hm.inPrivateRoom = getPrivateZoneAt(hm.x, hm.y);

        if (Math.hypot(hm.x - hm.lastProgressX, hm.y - hm.lastProgressY) > 26) {
          hm.lastProgressX = hm.x;
          hm.lastProgressY = hm.y;
          hm.stuckTimer = 0;
        } else {
          hm.stuckTimer += dt;
          if (hm.stuckTimer > 0.45) {
            hm.jukePhase += Math.PI * 0.7;
            hm.lastProgressX = hm.x;
            hm.lastProgressY = hm.y;
            hm.stuckTimer = 0;
          }
        }

        if (Math.hypot(hm.vx, hm.vy) > 16) {
          hm.dirHoldTimer = Math.max(0, hm.dirHoldTimer - dt);
          const nextDir = directionFromVec(hm.vx, hm.vy, hm.direction);
          if (nextDir !== hm.direction && hm.dirHoldTimer <= 0) {
            hm.direction = nextDir;
            hm.dirHoldTimer = 0.22;
          }
          hm.animTime += dt * 1.4;
        }
      } else {
        if (hm.isScared) {
          hm.isScared = false;
          hm.isRunning = false;
          this.assignNextActivity(hm);
        }
        this.stepHousemateActivity(hm, dt, cfg.housemateSpeedMult);
      }
    }
  }

  private updateSocialInteractions(dt: number): void {
    this.socialCooldown = Math.max(0, this.socialCooldown - dt);
    this.gatheringCooldown -= dt;

    // 1. Nathan teasing "ALLEN KALBO" whenever Allen approaches him
    if (this.socialCooldown <= 0) {
      const nathan = this.housemates.find((h) => h.profile.id === 'nathan');
      const allen = this.housemates.find((h) => h.profile.id === 'allen');
      if (
        nathan &&
        allen &&
        nathan.inPrivateRoom === null &&
        allen.inPrivateRoom === null &&
        nathan.bubbleCooldown <= 0 &&
        !nathan.bubble &&
        Math.hypot(nathan.x - allen.x, nathan.y - allen.y) < 140
      ) {
        nathan.bubble = {
          text: pick(NATHAN_ALLEN_TEASE_LINES),
          ttl: 2.2,
          maxTtl: 2.2,
          tone: 'alert',
        };
        nathan.bubbleCooldown = 6.2;
        allen.bubble = {
          text: pick(ALLEN_TEASE_REPLY_LINES),
          ttl: 2.1,
          maxTtl: 2.1,
          tone: 'neutral',
        };
        allen.bubbleCooldown = 6.0;
        this.socialCooldown = 3.6;
        return;
      }

      // 2. Allen telling "Anong tawag sa..." jokes to nearby housemates
      if (
        allen &&
        allen.inPrivateRoom === null &&
        allen.bubbleCooldown <= 0 &&
        !allen.bubble
      ) {
        const listener = this.housemates.find(
          (h) =>
            h !== allen &&
            h.profile.id !== 'nathan' &&
            h.inPrivateRoom === null &&
            !h.isScared &&
            !h.huggingNow &&
            Math.hypot(h.x - allen.x, h.y - allen.y) < 135,
        );
        if (listener) {
          allen.bubble = {
            text: pick(ALLEN_JOKE_PROMPTS),
            ttl: 2.6,
            maxTtl: 2.6,
            tone: 'neutral',
          };
          allen.bubbleCooldown = 7.0;
          listener.bubble = {
            text: pick(HOUSE_JOKE_REACTIONS),
            ttl: 2.1,
            maxTtl: 2.1,
            tone: 'neutral',
          };
          listener.bubbleCooldown = 5.5;
          this.socialCooldown = 4.0;
          return;
        }
      }
    }

    // 3. Random house group tambayan / gatherings in open rooms around the house
    if (this.gatheringCooldown <= 0) {
      this.gatheringCooldown = 14 + Math.random() * 6;
      const hubs: Vec2[][] = [
        [
          { x: 945, y: 1825 },
          { x: 990, y: 1810 },
          { x: 1035, y: 1825 },
          { x: 995, y: 1858 },
        ],
        [
          { x: 690, y: 1620 },
          { x: 725, y: 1650 },
          { x: 685, y: 1685 },
          { x: 725, y: 1585 },
        ],
        [
          { x: 1320, y: 1595 },
          { x: 1365, y: 1610 },
          { x: 1395, y: 1575 },
          { x: 1295, y: 1630 },
        ],
      ];
      const groupOffsets = pick(hubs);
      const hubCenter = groupOffsets[1];
      const eligible = shuffle(
        this.housemates.filter(
          (h) =>
            h.inPrivateRoom === null &&
            !h.isScared &&
            !h.huggingNow &&
            !h.isSeated &&
            !h.isLying &&
            !h.isCooking &&
            !h.isEating &&
            !h.isWashingDishes &&
            !h.isDoingLaundry &&
            !h.isLiftingDumbbell &&
            !h.onTreadmill &&
            Math.hypot(this.player.x - hubCenter.x, this.player.y - hubCenter.y) > 220,
        ),
      ).slice(0, 4);

      if (eligible.length >= 2) {
        eligible.forEach((hm, idx) => {
          const targetPt = groupOffsets[idx % groupOffsets.length];
          hm.activity = 'wander';
          hm.activityPhase = 'moving';
          hm.activitySpotId = null;
          hm.activityTarget = { x: targetPt.x, y: targetPt.y };
          hm.activityTimer = 0;
          if (!hm.bubble && hm.bubbleCooldown <= 0 && idx < 2) {
            hm.bubble = {
              text: pick(GROUP_TAMBAYAN_LINES),
              ttl: 2.0,
              maxTtl: 2.0,
              tone: 'neutral',
            };
            hm.bubbleCooldown = 4.8;
          }
        });
      }
    }
  }

  private getJeoCompanionSeat(spot: ActivitySpot): { x: number; y: number; exitX: number; exitY: number; ignoreObs?: string } {
    switch (spot.id) {
      case 'spot-sofa-yellow':
        return { x: 916, y: 1644, exitX: 916, exitY: 1580, ignoreObs: spot.obstacleId };
      case 'spot-sofa-yellow-side':
        return { x: 834, y: 1680, exitX: 874, exitY: 1680, ignoreObs: spot.obstacleId };
      case 'spot-sofa-blue':
        return { x: 1016, y: 1644, exitX: 1016, exitY: 1580, ignoreObs: spot.obstacleId };
      case 'spot-sofa-elevator':
        return { x: 1332, y: 1744, exitX: 1332, exitY: 1682, ignoreObs: spot.obstacleId };
      case 'spot-sofa-outdoor':
        return { x: 244, y: 1948, exitX: 154, exitY: 1916, ignoreObs: spot.obstacleId };
      case 'spot-bench-sauna':
        return { x: 238, y: 1300, exitX: 256, exitY: 1358, ignoreObs: spot.obstacleId };
      case 'spot-sofa-armchair':
        return { x: 1092, y: 1742, exitX: 1092, exitY: 1742 };
      case 'spot-den-chair-nw':
        return { x: 164, y: 2030, exitX: 164, exitY: 2030 };
      case 'spot-den-chair-ne':
        return { x: 206, y: 2030, exitX: 206, exitY: 2030 };
      default:
        return {
          x: spot.x + (spot.x > 960 ? -32 : 32),
          y: spot.y,
          exitX: spot.exitX ?? spot.x,
          exitY: spot.exitY ?? spot.y,
        };
    }
  }

  private standUpJeo(): void {
    if (!this.jeo.isSeated) return;
    const spot = this.jeoSofaSpotId
      ? ACTIVITY_SPOTS.find((s) => s.id === this.jeoSofaSpotId)
      : undefined;
    if (spot?.exitX !== undefined && spot?.exitY !== undefined) {
      this.jeo.x = spot.exitX;
      this.jeo.y = spot.exitY;
    }
    this.jeo.isSeated = false;
    this.jeo.sitTimer = 0;
    this.jeoSofaSpotId = null;
    resolveWorldAndObstacles(this.jeo, this.doors, false, undefined, 'girls');
  }

  private updateJeo(dt: number): void {
    const jeo = this.jeo;
    const p = this.player;
    const cfg = DIFFICULTIES[this.difficulty];
    const gehlee = this.housemates.find((h) => h.profile.id === 'gehlee');
    const gehleeHugged = Boolean(gehlee?.hugged);
    const gehleeInGirlsRoom = Boolean(gehlee && pointInBox(gehlee.x, gehlee.y, ROOM_ZONES.girls));
    const playerInGirlsRoom = pointInBox(p.x, p.y, ROOM_ZONES.girls);
    const gehleeOutside = Boolean(
      gehlee && !gehlee.hugged && gehlee.inPrivateRoom === null && !gehleeInGirlsRoom,
    );

    jeo.foreverFrowning = gehleeHugged;
    jeo.bubble = tickBubble(jeo.bubble, dt);
    jeo.bubbleCooldown = Math.max(0, jeo.bubbleCooldown - dt);
    jeo.mopPhase += dt;
    this.jeoNextSeatBreak = Math.max(0, this.jeoNextSeatBreak - dt);

    const dxP = p.x - jeo.x;
    const dyP = p.y - jeo.y;
    const distToPlayer = Math.hypot(dxP, dyP);
    const distPlayerToGehlee = gehlee ? Math.hypot(p.x - gehlee.x, p.y - gehlee.y) : Infinity;

    const guardRadius = JEO_GUARD_GEHLEE_RADIUS * cfg.jeoGuardRadiusMult;
    const aggroMaxGehleeDist = JEO_AGGRO_MAX_GEHLEE_DIST * cfg.jeoGuardRadiusMult;

    const staysProtectivePostHug =
      gehleeHugged &&
      distPlayerToGehlee <= aggroMaxGehleeDist &&
      (jeo.state !== 'MOPPING' || distPlayerToGehlee <= 265 * cfg.jeoGuardRadiusMult || distToPlayer <= 215 * cfg.jeoGuardRadiusMult);
    const shouldProtect =
      p.invisibleTimer <= 0 &&
      ((gehleeOutside &&
        (distPlayerToGehlee <= guardRadius ||
          Boolean(gehlee?.isScared) ||
          (jeo.state !== 'MOPPING' &&
            (distPlayerToGehlee <= aggroMaxGehleeDist || distToPlayer <= 260 * cfg.jeoGuardRadiusMult)))) ||
        staysProtectivePostHug);

    if (!shouldProtect && (jeo.state === 'GUARDING' || jeo.state === 'WINDUP')) {
      jeo.state = 'MOPPING';
      jeo.stateTimer = 0;
      jeo.isSprinting = false;
    }

    if (shouldProtect || jeo.state !== 'MOPPING' || !gehleeOutside) {
      this.standUpJeo();
    }

    // Jeo & Gehlee (#JeoLee) singing lyric interaction when close together
    if (
      gehleeOutside &&
      Math.hypot(jeo.x - gehlee!.x, jeo.y - gehlee!.y) < 128
    ) {
      if (jeo.duetReplyTimer > 0) {
        jeo.duetReplyTimer -= dt;
        if (jeo.duetReplyTimer <= 0 && !gehlee!.isScared) {
          gehlee!.bubble = {
            text: pick(GEHLEE_SING_LINES),
            ttl: 2.3,
            maxTtl: 2.3,
            tone: 'love',
          };
          gehlee!.bubbleCooldown = 4.5;
        }
      } else if (
        jeo.state === 'MOPPING' &&
        jeo.bubbleCooldown <= 0 &&
        !jeo.bubble &&
        Math.random() < 0.028
      ) {
        jeo.bubble = {
          text: pick(JEO_SING_LINES),
          ttl: 2.3,
          maxTtl: 2.3,
          tone: 'love',
        };
        jeo.bubbleCooldown = 7.8;
        jeo.duetReplyTimer = 1.25;
      }
    } else {
      jeo.duetReplyTimer = 0;
    }

    if (jeo.state === 'WINDUP') {
      jeo.isSprinting = false;
      jeo.vx *= 0.82;
      jeo.vy *= 0.82;
      jeo.direction = directionFromVec(dxP, dyP, jeo.direction);
      jeo.stateTimer -= dt;
      if (jeo.stateTimer <= 0) {
        jeo.state = 'STRIKING';
        jeo.stateTimer = JEO_STRIKE_SEC;
        jeo.attackProgress = 0;
        jeo.attackHitDone = false;
        jeo.attackAngle = Math.atan2(dyP, dxP);
      }
      return;
    }

    if (jeo.state === 'STRIKING') {
      jeo.isSprinting = false;
      jeo.stateTimer -= dt;
      jeo.attackProgress = clamp(1 - jeo.stateTimer / JEO_STRIKE_SEC, 0, 1);
      jeo.direction = directionFromVec(
        Math.cos(jeo.attackAngle) * 100,
        Math.sin(jeo.attackAngle) * 100,
        jeo.direction,
      );
      jeo.vx = Math.cos(jeo.attackAngle) * 165;
      jeo.vy = Math.sin(jeo.attackAngle) * 165;
      jeo.x += jeo.vx * dt;
      jeo.y += jeo.vy * dt;
      resolveWorldAndObstacles(jeo, this.doors, false, undefined, 'girls');

      if (!jeo.attackHitDone && jeo.attackProgress >= 0.32) {
        jeo.attackHitDone = true;
        const hitDist = Math.hypot(p.x - jeo.x, p.y - jeo.y);
        if (hitDist <= JEO_STRIKE_RANGE + 14 && p.stunTimer <= 0 && p.invisibleTimer <= 0) {
          const nx = hitDist > 0.01 ? (p.x - jeo.x) / hitDist : Math.cos(jeo.attackAngle);
          const ny = hitDist > 0.01 ? (p.y - jeo.y) / hitDist : Math.sin(jeo.attackAngle);
          p.knockVx = nx * 460;
          p.knockVy = ny * 460;
          p.stunTimer = JEO_STUN_SEC;
          p.hugTimer = 0;
          p.hugTargetId = null;
          for (const hm of this.housemates) {
            hm.huggingNow = false;
          }
          p.stamina = Math.max(0, p.stamina - 24);
          this.jeoHits += 1;
          const hitPenalty = this.jeoHits % JEO_HITS_PER_COIN_PENALTY === 0;
          if (hitPenalty) {
            this.jeoPenaltyCoins += 1;
          }

          jeo.bubble = {
            text: pick(JEO_HIT_LINES),
            ttl: 1.35,
            maxTtl: 1.35,
            tone: 'danger',
          };
          p.bubble = {
            text: hitPenalty ? '-1 Coin! (3 hits)' : pick(RONNIE_BONK_LINES),
            ttl: hitPenalty ? 1.4 : 1.05,
            maxTtl: hitPenalty ? 1.4 : 1.05,
            tone: 'danger',
          };
          sound.playBonk(jeo.attackKind === 'mop');
          this.shakeTimer = 0.22;
          this.shakeMagnitude = 7.5;
          this.spawnBonkBurst((p.x + jeo.x) / 2, (p.y + jeo.y) / 2 - 26);
          this.emitHud(true);
        } else {
          sound.playWhoosh();
        }
      }

      if (jeo.stateTimer <= 0) {
        jeo.state = 'COOLDOWN';
        jeo.stateTimer = JEO_COOLDOWN_SEC * cfg.jeoAttackCooldownMult;
      }
      return;
    }

    if (jeo.state === 'COOLDOWN') {
      jeo.stateTimer -= dt;
      if (jeo.stateTimer <= 0) {
        jeo.state = shouldProtect ? 'GUARDING' : 'MOPPING';
      }
    } else if (shouldProtect) {
      if (jeo.state === 'MOPPING') {
        jeo.state = 'GUARDING';
        if (jeo.bubbleCooldown <= 0) {
          jeo.bubble = {
            text: gehleeHugged ? 'GEHLEEYAHH! Alis dyan!' : pick(JEO_GUARD_LINES),
            ttl: 1.5,
            maxTtl: 1.5,
            tone: 'danger',
          };
          jeo.bubbleCooldown = 3.0;
        }
        sound.playJeoAlert();
      }
    }

    if (
      jeo.state === 'GUARDING' &&
      shouldProtect &&
      distToPlayer <= JEO_STRIKE_RANGE &&
      p.stunTimer <= 0 &&
      p.invisibleTimer <= 0
    ) {
      jeo.state = 'WINDUP';
      jeo.stateTimer = JEO_WINDUP_SEC * cfg.jeoAttackCooldownMult;
      jeo.isSprinting = false;
      jeo.attackKind = Math.random() < 0.56 ? 'mop' : 'punch';
      jeo.attackAngle = Math.atan2(dyP, dxP);
      jeo.bubble = {
        text: jeo.attackKind === 'mop' ? 'Hampas ng mop!' : 'Suntok ka!',
        ttl: 0.9,
        maxTtl: 0.9,
        tone: 'danger',
      };
      return;
    }

    // Mutual sitting for Jeo & Gehlee:
    // Case A: Gehlee is seated -> Jeo walks right next to her & sits too
    // Case B: Jeo takes a seat break -> Gehlee notices and heads to sit too
    if (jeo.state === 'MOPPING' && gehleeOutside && gehlee) {
      const gehleeSpot = gehlee.activitySpotId
        ? ACTIVITY_SPOTS.find((s) => s.id === gehlee.activitySpotId)
        : undefined;

      if (gehlee.isSeated && gehlee.activityPhase === 'performing' && gehleeSpot) {
        const seat = this.getJeoCompanionSeat(gehleeSpot);
        const distSeat = Math.hypot(seat.x - jeo.x, seat.y - jeo.y);
        if (distSeat <= 20 || jeo.isSeated) {
          jeo.x = seat.x;
          jeo.y = seat.y;
          jeo.vx = 0;
          jeo.vy = 0;
          jeo.isSeated = true;
          jeo.direction = gehlee.direction;
          this.jeoSofaSpotId = gehleeSpot.id;
          return;
        }
        // Walk directly onto companion seat beside Gehlee
        const wp = findNextNavWaypoint(
          jeo.x,
          jeo.y,
          seat.x,
          seat.y,
          this.doors,
          false,
          seat.ignoreObs,
          'girls',
        );
        const gx = wp.x - jeo.x;
        const gy = wp.y - jeo.y;
        const gd = Math.hypot(gx, gy) || 1;
        const spd = distSeat > 160 ? 210 : JEO_MOP_SPEED * 1.45;
        jeo.vx += ((gx / gd) * spd - jeo.vx) * (1 - Math.exp(-9 * dt));
        jeo.vy += ((gy / gd) * spd - jeo.vy) * (1 - Math.exp(-9 * dt));
        jeo.x += jeo.vx * dt;
        jeo.y += jeo.vy * dt;
        resolveWorldAndObstacles(jeo, this.doors, false, seat.ignoreObs, 'girls');
        jeo.direction =
          Math.hypot(jeo.vx, jeo.vy) > 12
            ? directionFromVec(jeo.vx, jeo.vy, jeo.direction)
            : gehlee.direction;
        jeo.animTime += dt * 0.95;
        return;
      }

      if (jeo.isSeated) {
        jeo.sitTimer -= dt;
        jeo.vx = 0;
        jeo.vy = 0;
        if (jeo.sitTimer <= 0) {
          this.standUpJeo();
          this.jeoNextSeatBreak = 11 + Math.random() * 6;
        } else {
          return;
        }
      } else if (
        this.jeoNextSeatBreak <= 0 &&
        !gehlee.isScared &&
        Math.hypot(jeo.x - gehlee.x, jeo.y - gehlee.y) < 175
      ) {
        const nearestSofa = ACTIVITY_SPOTS.find(
          (s) =>
            s.kind === 'sofa' &&
            s.id !== 'spot-sofa-armchair' &&
            Math.hypot(s.x - jeo.x, s.y - jeo.y) < 115,
        );
        if (nearestSofa) {
          const seat = this.getJeoCompanionSeat(nearestSofa);
          jeo.x = seat.x;
          jeo.y = seat.y;
          jeo.vx = 0;
          jeo.vy = 0;
          jeo.isSeated = true;
          jeo.sitTimer = 4.5;
          jeo.direction = nearestSofa.facing;
          this.jeoSofaSpotId = nearestSofa.id;
          if (!gehlee.isSeated && !gehlee.isLying && !gehlee.onTreadmill && !gehlee.inSauna) {
            gehlee.activity = 'sofa';
            gehlee.activityPhase = 'moving';
            gehlee.activitySpotId = nearestSofa.id;
            gehlee.activityTarget = { x: nearestSofa.x, y: nearestSofa.y };
            gehlee.activityTimer = 0;
          }
          return;
        }
        this.jeoNextSeatBreak = 8 + Math.random() * 5;
      }
    }

    let steerX = 0;
    let steerY = 0;
    let targetSpeed = JEO_MOP_SPEED;
    jeo.isSprinting = false;

    if (jeo.state === 'GUARDING') {
      jeo.isSprinting = distToPlayer > 68;
      targetSpeed =
        (jeo.isSprinting ? JEO_SPRINT_SPEED : JEO_CHASE_SPEED) *
        cfg.housemateSpeedMult *
        cfg.jeoSpeedMult;
      const chaseX = playerInGirlsRoom ? 735 : p.x;
      const chaseY = playerInGirlsRoom ? 1040 : p.y;
      const wp = findNextNavWaypoint(jeo.x, jeo.y, chaseX, chaseY, this.doors, false, undefined, 'girls');
      const wx = wp.x - jeo.x;
      const wy = wp.y - jeo.y;
      const wd = Math.hypot(wx, wy) || 1;
      steerX += (wx / wd) * 2.6;
      steerY += (wy / wd) * 2.6;
      if (jeo.stuckTimer > 0.35) {
        steerX += (-wy / wd) * 1.6;
        steerY += (wx / wd) * 1.6;
      }
      if (jeo.isSprinting && Math.random() < 0.25) {
        this.spawnDust(jeo.x, jeo.y, 1);
      }
    } else if (jeo.state === 'COOLDOWN') {
      targetSpeed = JEO_MOP_SPEED * 1.1;
      const chaseX = playerInGirlsRoom ? 735 : p.x;
      const chaseY = playerInGirlsRoom ? 1040 : p.y;
      const wp = findNextNavWaypoint(jeo.x, jeo.y, chaseX, chaseY, this.doors, false, undefined, 'girls');
      const gx = wp.x - jeo.x;
      const gy = wp.y - jeo.y;
      const gd = Math.hypot(gx, gy) || 1;
      steerX += gx / gd;
      steerY += gy / gd;
    } else {
      jeo.wanderTimer -= dt;
      if (jeo.wanderTimer <= 0) {
        jeo.wanderAngle += (Math.random() - 0.5) * 2.1;
        jeo.wanderTimer = 1.4 + Math.random() * 1.4;
      }
      steerX += Math.cos(jeo.wanderAngle);
      steerY += Math.sin(jeo.wanderAngle);

      if (gehlee && !gehlee.hugged) {
        // Keep Jeo and Gehlee together across rooms (wait outside vestibule/door if she's in CR/Confession/Activity/Girls' Room)
        const targetX =
          gehlee.inPrivateRoom === 'confession'
            ? 740
            : gehlee.inPrivateRoom === 'activity'
              ? 735
              : gehlee.inPrivateRoom === 'cr1' || gehlee.inPrivateRoom === 'cr2'
                ? 960
                : gehleeInGirlsRoom
                  ? 735
                  : gehlee.x;
        const targetY =
          gehlee.inPrivateRoom === 'confession'
            ? 162
            : gehlee.inPrivateRoom === 'activity'
              ? 155
              : gehlee.inPrivateRoom === 'cr1' || gehlee.inPrivateRoom === 'cr2'
                ? 1268
                : gehleeInGirlsRoom
                  ? 1040
                  : gehlee.y;
        const distG = Math.hypot(targetX - jeo.x, targetY - jeo.y);
        if (distG > 78) {
          const wp = findNextNavWaypoint(
            jeo.x,
            jeo.y,
            targetX,
            targetY,
            this.doors,
            false,
            undefined,
            'girls',
          );
          const gx = wp.x - jeo.x;
          const gy = wp.y - jeo.y;
          const gd = Math.hypot(gx, gy) || 1;
          targetSpeed = distG > 220 ? 225 : JEO_MOP_SPEED * 1.35;
          steerX += (gx / gd) * 2.7;
          steerY += (gy / gd) * 2.7;
        }
      }

      jeo.cleanSparkleTimer -= dt;
      if (jeo.cleanSparkleTimer <= 0) {
        jeo.cleanSparkleTimer = 0.55;
        this.particles.push({
          kind: 'sparkle',
          x: jeo.x + (jeo.direction === 'left' ? -14 : 14),
          y: jeo.y + 4,
          vx: (Math.random() - 0.5) * 18,
          vy: -16 - Math.random() * 14,
          size: 6,
          color: '#BAE6FD',
          alpha: 0.9,
          life: 0,
          maxLife: 0.5,
          rotation: 0,
          vRot: 2,
        });
      }

      if (jeo.bubbleCooldown <= 0 && !jeo.bubble && Math.random() < 0.008) {
        jeo.bubble = {
          text: pick(jeo.foreverFrowning ? JEO_MAD_IDLE_LINES : JEO_IDLE_LINES),
          ttl: 1.4,
          maxTtl: 1.4,
          tone: jeo.foreverFrowning ? 'alert' : 'neutral',
        };
        jeo.bubbleCooldown = 5.2 + Math.random() * 3.0;
      }
    }

    for (const obs of HOUSE_OBSTACLES) {
      if (obs.walkOver) continue;
      const { dx: odx, dy: ody, dist: od } = obstacleRepulsion(jeo.x, jeo.y, obs);
      if (od > 0.01 && od < 48) {
        const push = ((48 - od) / 48) * 2.3;
        steerX += (odx / od) * push;
        steerY += (ody / od) * push;
      }
    }
    const { rx, ry } = wallRepulsion(jeo.x, jeo.y, this.doors, false, 'girls');
    steerX += rx * 0.8;
    steerY += ry * 0.8;

    const steerMag = Math.hypot(steerX, steerY) || 1;
    const desiredVx = (steerX / steerMag) * targetSpeed;
    const desiredVy = (steerY / steerMag) * targetSpeed;
    const smooth = 1 - Math.exp(-9 * dt);
    jeo.vx += (desiredVx - jeo.vx) * smooth;
    jeo.vy += (desiredVy - jeo.vy) * smooth;
    jeo.x += jeo.vx * dt;
    jeo.y += jeo.vy * dt;
    resolveWorldAndObstacles(jeo, this.doors, false, undefined, 'girls');

    if (Math.hypot(jeo.x - jeo.lastProgressX, jeo.y - jeo.lastProgressY) > 12) {
      jeo.lastProgressX = jeo.x;
      jeo.lastProgressY = jeo.y;
      jeo.stuckTimer = 0;
    } else {
      jeo.stuckTimer += dt;
      if (jeo.stuckTimer > 0.5) {
        jeo.wanderAngle += Math.PI * 0.65;
      }
    }

    if (Math.hypot(jeo.vx, jeo.vy) > 12) {
      jeo.wanderAngle = Math.atan2(jeo.vy, jeo.vx);
      jeo.direction = directionFromVec(jeo.vx, jeo.vy, jeo.direction);
      jeo.animTime += dt * (jeo.isSprinting ? 1.85 : jeo.state === 'GUARDING' ? 1.45 : 0.85);
    }
  }

  private updateRarePickup(dt: number): void {
    const cfg = DIFFICULTIES[this.difficulty];
    if (this.rarePickup.active) {
      this.rarePickup.bobTime += dt;
      this.rarePickup.ttl -= dt;

      const dist = Math.hypot(
        this.player.x - this.rarePickup.x,
        this.player.y - this.rarePickup.y,
      );
      if (dist <= 38) {
        const pickedKind = this.rarePickup.kind;
        this.rarePickup.active = false;
        this.rarePickupCooldown = 24 + Math.random() * 10;
        this.rarePickupsCollected += 1;

        let sparkleColor = '#FBBF24';
        let bubbleText = 'Rare Boost!';
        if (pickedKind === 'pizza') {
          this.player.calmTimer = PIZZA_CALM_DURATION;
          sparkleColor = '#FB923C';
          bubbleText = 'Pizza! Housemates calm 5s!';
        } else if (pickedKind === 'donut') {
          this.player.invisibleTimer = DONUT_INVISIBLE_DURATION;
          sparkleColor = '#F472B6';
          bubbleText = 'Donut! Invisible to Jeo 5s!';
        } else if (pickedKind === 'tumbler') {
          this.timeFreezeTimer = TUMBLER_FREEZE_DURATION;
          sparkleColor = '#38BDF8';
          bubbleText = 'Tumbler! Time frozen 3s!';
        } else {
          this.timeLeft = Math.min(cfg.durationSec + 30, this.timeLeft + CLOCK_BONUS_TIME);
          sparkleColor = '#10B981';
          bubbleText = 'Clock! +10s Time!';
        }

        this.player.bubble = {
          text: bubbleText,
          ttl: 1.8,
          maxTtl: 1.8,
          tone: 'boost',
        };
        sound.playPickup();
        for (let i = 0; i < 12; i++) {
          const ang = (Math.PI * 2 * i) / 12;
          this.particles.push({
            kind: 'sparkle',
            x: this.rarePickup.x,
            y: this.rarePickup.y - 12,
            vx: Math.cos(ang) * 105,
            vy: Math.sin(ang) * 105 - 32,
            size: 10,
            color: i % 2 === 0 ? sparkleColor : '#FFF8EE',
            alpha: 1,
            life: 0,
            maxLife: 0.58,
            rotation: 0,
            vRot: 3,
          });
        }
        this.emitHud(true);
      } else if (this.rarePickup.ttl <= 0) {
        this.rarePickup.active = false;
        this.rarePickupCooldown = 20 + Math.random() * 8;
      }
    } else if (this.huggedCount < this.housemates.filter((h) => !h.isNpc).length) {
      this.rarePickupCooldown -= dt;
      if (this.rarePickupCooldown <= 0) {
        const candidates = COFFEE_SPAWN_SPOTS.filter(
          (s) =>
            Math.hypot(s.x - this.player.x, s.y - this.player.y) > 260 &&
            (!this.coffee.active || Math.hypot(s.x - this.coffee.x, s.y - this.coffee.y) > 120),
        );
        const spot = pick(candidates.length > 0 ? candidates : COFFEE_SPAWN_SPOTS);
        const kinds: PowerUpKind[] = ['pizza', 'donut', 'tumbler', 'clock'];
        this.rarePickup = {
          active: true,
          kind: pick(kinds),
          x: spot.x,
          y: spot.y,
          ttl: 14,
          bobTime: 0,
        };
      }
    }
  }

  private updateCoffee(dt: number): void {
    const cfg = DIFFICULTIES[this.difficulty];
    if (this.coffee.active) {
      this.coffee.bobTime += dt;
      this.coffee.ttl -= dt;

      const dist = Math.hypot(this.player.x - this.coffee.x, this.player.y - this.coffee.y);
      if (dist <= 38) {
        this.coffee.active = false;
        this.coffeeCooldown = cfg.coffeeIntervalSec;
        this.player.turboTimer = TURBO_DURATION;
        this.player.stamina = 100;
        this.player.staminaExhausted = false;
        this.timeLeft = Math.min(cfg.durationSec + 15, this.timeLeft + TURBO_BONUS_TIME);
        this.coffeesCollected += 1;
        this.player.bubble = {
          text: 'Cappycinno boost!',
          ttl: 1.5,
          maxTtl: 1.5,
          tone: 'boost',
        };
        sound.playPickup();
        for (let i = 0; i < 10; i++) {
          const ang = (Math.PI * 2 * i) / 10;
          this.particles.push({
            kind: 'sparkle',
            x: this.coffee.x,
            y: this.coffee.y - 12,
            vx: Math.cos(ang) * 95,
            vy: Math.sin(ang) * 95 - 30,
            size: 10,
            color: i % 2 === 0 ? '#FBBF24' : '#FFF8EE',
            alpha: 1,
            life: 0,
            maxLife: 0.55,
            rotation: 0,
            vRot: 3,
          });
        }
        this.emitHud(true);
      } else if (this.coffee.ttl <= 0) {
        this.coffee.active = false;
        this.coffeeCooldown = cfg.coffeeIntervalSec * 0.75;
      }
    } else if (this.huggedCount < this.housemates.filter((h) => !h.isNpc).length) {
      this.coffeeCooldown -= dt;
      if (this.coffeeCooldown <= 0) {
        const candidates = COFFEE_SPAWN_SPOTS.filter(
          (s) => Math.hypot(s.x - this.player.x, s.y - this.player.y) > 220,
        );
        const spot = pick(candidates.length > 0 ? candidates : COFFEE_SPAWN_SPOTS);
        this.coffee = { active: true, x: spot.x, y: spot.y, ttl: 12, bobTime: 0 };
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.kind === 'confetti') {
        pt.vy += 320 * dt;
        pt.vx *= 0.99;
      } else if (pt.kind === 'heart') {
        pt.vy += 40 * dt;
        pt.vx *= 0.96;
      } else if (pt.kind === 'bubble') {
        pt.vx += Math.sin(pt.life * 10) * 22 * dt;
      }
      pt.rotation += pt.vRot * dt;
    }
  }

  private draw(): void {
    const cam =
      this.camera ??
      computeCamera(this.viewW, this.viewH, this.player.x, this.player.y, null, 0.016);
    this.camera = cam;

    const shakeRatio = this.shakeTimer > 0 ? this.shakeTimer / 0.22 : 0;
    const shakeX = shakeRatio > 0 ? (Math.random() - 0.5) * 2 * this.shakeMagnitude * shakeRatio : 0;
    const shakeY = shakeRatio > 0 ? (Math.random() - 0.5) * 2 * this.shakeMagnitude * shakeRatio : 0;

    const cr1Occupied = this.housemates.some((hm) => hm.inPrivateRoom === 'cr1');
    const cr2Occupied = this.housemates.some((hm) => hm.inPrivateRoom === 'cr2');
    const treadmillRunning =
      this.player.onTreadmill || this.housemates.some((hm) => hm.onTreadmill);

    const equippedSkins = this.callbacks.getEquippedSkins?.() ?? {};
    const playerCustomAvatar = this.callbacks.getPlayerCustomAvatar?.();

    this.renderer.render(this.ctx, this.viewW, this.viewH, {
      time: this.worldTime,
      player: this.player,
      housemates: this.housemates,
      jeo: this.jeo,
      doors: this.doors,
      cr1Occupied,
      cr2Occupied,
      treadmillRunning,
      coffee: this.coffee,
      rarePickup: this.rarePickup,
      timeFreezeTimer: this.timeFreezeTimer,
      particles: this.particles,
      shakeX,
      shakeY,
      camera: cam,
      isAttract: this.phase === 'TITLE_MENU',
      isTouch: this.isTouch,
      playerSkinId: equippedSkins.ronnie,
      playerCustomAvatar,
      jeoSkinId: equippedSkins.jeo,
    });
  }

  private emitHud(force: boolean): void {
    const cfg = DIFFICULTIES[this.difficulty];
    const targets = this.housemates.filter((h) => !h.isNpc);
    const deployedIds = targets.map((h) => h.profile.id);
    const huggedIds = targets.filter((h) => h.hugged).map((h) => h.profile.id);
    const canHugNow = targets.some(
      (h) => !h.hugged && h.inHugRange && h.inPrivateRoom === null,
    );
    const roundedTime = Math.ceil(this.timeLeft * 10) / 10;
    const roundedStamina = Math.round(this.player.stamina / 5) * 5;
    const turboActive = this.player.turboTimer > 0;
    const calmTimer = Math.ceil(this.player.calmTimer * 10) / 10;
    const invisibleTimer = Math.ceil(this.player.invisibleTimer * 10) / 10;
    const timeFreezeTimer = Math.ceil(this.timeFreezeTimer * 10) / 10;
    const stunned = this.player.stunTimer > 0;
    const jeoAlert =
      this.jeo.state === 'GUARDING' || this.jeo.state === 'WINDUP' || this.jeo.state === 'STRIKING';
    const currentRoom = getCurrentRoomLabel(this.player.x, this.player.y);
    const roundCoins = Math.max(0, this.hugCoins - this.jeoPenaltyCoins);

    const key = [
      this.phase,
      this.difficulty,
      this.huggedCount,
      deployedIds.join(','),
      huggedIds.join(','),
      roundedTime.toFixed(1),
      roundedStamina,
      this.player.staminaExhausted ? 1 : 0,
      turboActive ? 1 : 0,
      calmTimer.toFixed(1),
      invisibleTimer.toFixed(1),
      timeFreezeTimer.toFixed(1),
      stunned ? 1 : 0,
      jeoAlert ? 1 : 0,
      canHugNow ? 1 : 0,
      this.comboCount,
      this.comboBanner ?? '',
      currentRoom,
      roundCoins,
      this.jeoHits,
    ].join('|');

    if (!force && key === this.lastHudKey) return;
    this.lastHudKey = key;

    this.callbacks.onHudChange({
      phase: this.phase,
      difficulty: this.difficulty,
      huggedCount: this.huggedCount,
      totalHousemates: targets.length,
      deployedIds,
      huggedIds,
      timeLeft: roundedTime,
      durationSec: cfg.durationSec,
      stamina: this.player.stamina,
      staminaExhausted: this.player.staminaExhausted,
      turboActive,
      calmTimer,
      invisibleTimer,
      timeFreezeTimer,
      stunned,
      jeoAlert,
      canHugNow,
      comboCount: this.comboCount,
      comboBanner: this.comboBanner,
      currentRoom,
      roundCoins,
      jeoHits: this.jeoHits,
    });
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
