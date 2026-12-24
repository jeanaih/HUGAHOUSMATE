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
  getDifficultyDurationSec,
  GEHLEE_BOTHERED_LINES,
  GEHLEE_SING_LINES,
  getOptimalCanvasDpr,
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
  JEO_GEHLEE_HUG_SCRIPT,
  JEO_GEHLEE_POST_HUG_LINES,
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
import {
  applyRosterToProfiles,
  SHOP_HOUSEMATE_PROFILES,
  type HousemateRosterState,
} from './newHousemates';
import { computeCamera, HouseRenderer, type CameraState } from './renderer';
import { sound } from './sound';
import type {
  AchievementTier,
  ActiveKuyaEvent,
  ActivitySpot,
  BestRecordsMap,
  CoffeePickup,
  DifficultyId,
  Direction,
  DoorEntity,
  EmoteKind,
  GamePhase,
  GameResult,
  HouseActivityKind,
  HousemateEntity,
  HousemateProfile,
  HudSnapshot,
  HugPlayerRole,
  JeoEntity,
  KuyaEventKind,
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
    if (pointHitsObstacle(px, py, 14, ignoreObstacleId)) {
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

  if (!allowPrivateRooms) {
    for (const door of doors) {
      if (!door.lockedForPlayer) continue;
      if (door.id === 'door-confession') {
        if (
          pointInBox(entity.x, entity.y, ROOM_ZONES.confession) ||
          pointInBox(entity.x, entity.y, ROOM_ZONES.confessionAlcove)
        ) {
          entity.x = Math.min(entity.x, 806 - r);
          entity.y = clamp(entity.y, 120 + r, 198 - r);
          hitLockedDoor = door;
        }
      } else if (door.id === 'door-activity') {
        if (
          pointInBox(entity.x, entity.y, ROOM_ZONES.activityMain) ||
          pointInBox(entity.x, entity.y, ROOM_ZONES.activityTop) ||
          pointInBox(entity.x, entity.y, ROOM_ZONES.activitySouthLeft)
        ) {
          entity.y = Math.max(entity.y, 120 + r);
          entity.x = clamp(entity.x, 680 + r, 790 - r);
          hitLockedDoor = door;
        }
      } else if (door.id === 'door-cr1') {
        if (pointInBox(entity.x, entity.y, ROOM_ZONES.cr1)) {
          entity.y = Math.min(entity.y, 1324 - r);
          hitLockedDoor = door;
        }
      } else if (door.id === 'door-cr2') {
        if (pointInBox(entity.x, entity.y, ROOM_ZONES.cr2)) {
          entity.y = Math.min(entity.y, 1324 - r);
          hitLockedDoor = door;
        }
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

function deployRandomRoster(roster?: HousemateRosterState | null): HousemateProfile[] {
  const effectiveProfiles = applyRosterToProfiles(HOUSEMATE_PROFILES, roster);
  const gehlee = effectiveProfiles.find((p) => p.id === 'gehlee') ?? effectiveProfiles[0];
  const others = shuffle(effectiveProfiles.filter((p) => p.id !== gehlee.id)).slice(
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
  getHousemateRoster?: () => HousemateRosterState | undefined;
  getPlayerCustomAvatar?: () => CustomCharacterConfig | undefined;
  onEmoteUsed?: (kind: EmoteKind) => void;
  onKuyaEventSurvived?: () => void;
  onSummonShea?: () => void;
  saveBestRecord: (
    summary: RoundStatsSummary,
  ) => { isNewBest: boolean; newlyUnlockedBadges: AchievementTier[] };
}

const JEO_SHEA_CONVO_SCRIPT: Array<{ speaker: 'shea' | 'jeo'; text: string }> = [
  { speaker: 'shea', text: "'Di ka na nag-good morning sa'kin, no?" },
  { speaker: 'shea', text: 'Walang tingin, walang ngiti kanina.' },
  { speaker: 'shea', text: "Aminin mo—crush mo 'ko, no?" },
  { speaker: 'jeo', text: 'Uy, hindi ah!' },
  { speaker: 'jeo', text: "Ikaw nga 'tong umamin kay Kuya" },
  { speaker: 'jeo', text: 'na crush MO ko.' },
  { speaker: 'jeo', text: 'Dumidistansya lang ako' },
  { speaker: 'jeo', text: 'para walang ma-misinterpret dito.' },
  { speaker: 'shea', text: 'Grabe, biglang cold?' },
];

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
  private playerRole: HugPlayerRole = 'ronnie';
  private jeoStamina = 100;
  private jeoStaminaExhausted = false;
  private jeoAttackCooldown = 0;
  private playerMopCooldown = 0;
  private playerMopHitDone = false;
  private mopDropGraceTimer = 0;
  private jeoReclaimedProtective = false;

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
  private kuyaEvent: ActiveKuyaEvent | null = null;
  private kuyaEventCooldown = 16;
  private kuyaEventsSurvived = 0;
  private lastKuyaEventKind: KuyaEventKind | null = null;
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
  private jeoGehleeHugPhase: 'none' | 'approach' | 'hugging' | 'walk_away' | 'done' = 'none';
  private jeoGehleeHugTimer = 0;
  private jeoGehleeLineIdx = -1;
  private jeoGehleeHeartTimer = 0;
  private jeoSheaPhase: 'none' | 'active' | 'done' = 'none';
  private jeoSheaTimer = 0;
  private jeoSheaLineIdx = -1;
  private summonSheaCharges = 0;
  private jeoSheaSpawnedId: string | null = null;
  private jeoApproachTimer = 0;
  private jeoSprainCooldown = 0;
  private jeoNextDiningBreak = 14;
  private jeoEscapeTimer = 0;
  private jeoEscapeAngle = 0;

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
      hasMop: false,
      mopAttackTimer: 0,
      mopAttackDuration: 0.34,
      mopAttackAngle: 0,
      emoteKind: null,
      emoteTimer: 0,
      bubble: null,
    };
  }

  private createHousemates(): HousemateEntity[] {
    const equippedSkins = this.callbacks.getEquippedSkins?.() ?? {};
    const houseRoster = this.callbacks.getHousemateRoster?.();
    const effectiveNpcs = applyRosterToProfiles(NPC_PROFILES, houseRoster);
    const roster = [...deployRandomRoster(houseRoster), ...effectiveNpcs].map((base) =>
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
        isFoldingClothes: false,
        isDancing: false,
        isHuggingJeo: false,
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
      isHuggingGehlee: false,
      mopStolen: false,
      sprainTimer: 0,
      stunTimer: 0,
      knockVx: 0,
      knockVy: 0,
      droppedMopPos: null,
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
    hm.isFoldingClothes = false;
    hm.isDancing = false;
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
    hm.isFoldingClothes = false;
    hm.isDancing = false;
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
      if (spot.kind === 'fold_clothes' && hm.profile.id !== 'anthony') return false;
      if (spot.kind === 'eugene_floor_sleep' && hm.profile.id !== 'eugene') return false;
      if (spot.kind === 'dance' && hm.profile.id !== 'lorelaine' && hm.profile.id !== 'race') {
        return false;
      }
      if (spot.kind === excludeKind) return false;
      if (
        (spot.kind === 'cr1' ||
          spot.kind === 'cr2' ||
          spot.kind === 'treadmill' ||
          spot.kind === 'dumbbell' ||
          spot.kind === 'cook' ||
          spot.kind === 'wash' ||
          spot.kind === 'laundry' ||
          spot.kind === 'fold_clothes' ||
          spot.kind === 'eugene_floor_sleep' ||
          spot.kind === 'dance' ||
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
      const foldSpot = available.find((s) => s.kind === 'fold_clothes');
      if (foldSpot && Math.random() < 0.55) {
        preferred = [foldSpot];
      } else {
        preferred = available.filter(
          (s) => s.kind === 'dumbbell' || s.kind === 'treadmill' || s.kind === 'fold_clothes',
        );
      }
    } else if (id === 'lorelaine') {
      const danceSpots = available.filter((s) => s.kind === 'dance');
      if (danceSpots.length > 0 && Math.random() < 0.58) {
        preferred = danceSpots;
      } else {
        preferred = available.filter((s) => s.kind === 'bed' || s.kind === 'lounge' || s.kind === 'dance');
      }
    } else if (id === 'eugene') {
      const floorSleep = available.find((s) => s.kind === 'eugene_floor_sleep');
      if (floorSleep && Math.random() < 0.58) {
        preferred = [floorSleep];
      }
    } else if (id === 'race') {
      const danceSpots = available.filter((s) => s.kind === 'dance');
      if (danceSpots.length > 0 && Math.random() < 0.58) {
        preferred = danceSpots;
      } else {
        preferred = available.filter((s) => s.kind === 'sofa' || s.kind === 'dining' || s.kind === 'dance');
      }
    } else if (id === 'victoria') {
      preferred = available.filter((s) => s.kind === 'sofa' || s.kind === 'dining');
    } else if (id === 'winwyn') {
      preferred = available.filter(
        (s) =>
          s.kind === 'cook' ||
          s.kind === 'wash' ||
          s.id === 'spot-kitchen-snack' ||
          s.kind === 'dining',
      );
    } else if (id === 'gehlee') {
      if (this.jeo?.isSeated) {
        preferred = available.filter((s) => s.kind === 'sofa' || s.kind === 'dining');
      } else if (this.jeoNextDiningBreak <= 0) {
        preferred = available.filter((s) => s.kind === 'dining');
        this.jeoNextDiningBreak = 18 + Math.random() * 8;
      }
    }

    const usePreferred =
      preferred.length > 0 &&
      Math.random() <
        (id === 'gehlee' && (this.jeo?.isSeated || preferred[0]?.kind === 'dining')
          ? 0.85
          : (id === 'anthony' && preferred[0]?.kind === 'fold_clothes') ||
              (id === 'eugene' && preferred[0]?.kind === 'eugene_floor_sleep') ||
              ((id === 'lorelaine' || id === 'race') && preferred[0]?.kind === 'dance')
            ? 0.9
            : 0.44);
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
    const dpr = getOptimalCanvasDpr();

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
      this.timeLeft = getDifficultyDurationSec(difficulty, this.playerRole);
      this.emitHud(true);
    }
  }

  public syncEquippedSkins(equippedSkins: Record<string, string>): void {
    const baseAll = [...HOUSEMATE_PROFILES, ...NPC_PROFILES, ...SHOP_HOUSEMATE_PROFILES];
    for (const hm of this.housemates) {
      const base = baseAll.find((p) => p.id === hm.profile.id);
      if (base) {
        hm.profile = applyEquippedSkinToProfile(base, equippedSkins);
      }
    }
  }

  public syncHousemateRoster(): void {
    if (this.phase === 'TITLE_MENU') {
      this.housemates = this.createHousemates();
    }
  }

  public getPhase(): GamePhase {
    return this.phase;
  }

  public startGame(
    difficulty?: DifficultyId,
    role?: HugPlayerRole,
    opts?: { startWithMop?: boolean; startWithShield?: boolean; startWithSummonShea?: boolean },
  ): void {
    if (difficulty) this.difficulty = difficulty;
    if (role) this.playerRole = role;
    const cfg = DIFFICULTIES[this.difficulty];

    this.phase = 'PLAYING';
    this.doors = this.createDoors();
    this.player = this.createPlayer();
    this.housemates = this.createHousemates();
    this.jeo = this.createJeo();
    this.jeoStamina = 100;
    this.jeoStaminaExhausted = false;
    this.jeoAttackCooldown = 0;
    this.playerMopCooldown = 0;
    this.playerMopHitDone = false;
    this.mopDropGraceTimer = 0;
    this.jeoReclaimedProtective = false;
    this.summonSheaCharges = role !== 'jeo' && opts?.startWithSummonShea ? 1 : 0;

    if (this.playerRole === 'jeo') {
      this.player.bubble = {
        text: 'Hahabulan ng hug!',
        ttl: 1.5,
        maxTtl: 1.5,
        tone: 'alert',
      };
      this.jeo.bubble = {
        text: 'Protektahan ang girls!',
        ttl: 1.8,
        maxTtl: 1.8,
        tone: 'boost',
      };
      this.jeo.foreverFrowning = true;
    } else {
      if (opts?.startWithMop) {
        this.player.hasMop = true;
        this.player.hasOwnMop = true;
      }
      if (opts?.startWithShield) {
        this.player.shieldCharges = 2;
      }
      if (opts?.startWithSummonShea) {
        this.player.bubble = {
          text: 'Summon Shea ready! [1 / E] 👑',
          ttl: 2.0,
          maxTtl: 2.0,
          tone: 'boost',
        };
      } else if (opts?.startWithMop && opts?.startWithShield) {
        this.player.bubble = {
          text: 'Mop + Shield ready! 🛡️🧹',
          ttl: 2.0,
          maxTtl: 2.0,
          tone: 'boost',
        };
      } else if (opts?.startWithMop) {
        this.player.bubble = {
          text: 'May sariling Mop ako! 🧹',
          ttl: 1.8,
          maxTtl: 1.8,
          tone: 'boost',
        };
      } else if (opts?.startWithShield) {
        this.player.bubble = {
          text: 'Shield Charm active! (2 hits) 🛡️',
          ttl: 2.0,
          maxTtl: 2.0,
          tone: 'boost',
        };
      } else {
        this.player.bubble = {
          text: pick(RONNIE_START_LINES),
          ttl: 1.5,
          maxTtl: 1.5,
          tone: 'love',
        };
      }
      this.jeo.bubble = {
        text: 'Linis muna...',
        ttl: 1.6,
        maxTtl: 1.6,
        tone: 'neutral',
      };
    }

    this.particles = [];
    this.coffee = { active: false, x: 0, y: 0, ttl: 0, bobTime: 0 };
    this.coffeeCooldown = Math.max(7, cfg.coffeeIntervalSec * 0.65);
    this.rarePickup = { active: false, kind: 'pizza', x: 0, y: 0, ttl: 0, bobTime: 0 };
    this.rarePickupCooldown = 14 + Math.random() * 6;
    this.timeFreezeTimer = 0;
    this.kuyaEvent = null;
    this.kuyaEventCooldown = 15 + Math.random() * 5;
    this.kuyaEventsSurvived = 0;
    this.lastKuyaEventKind = null;

    const activeDurationSec = getDifficultyDurationSec(this.difficulty, this.playerRole);
    this.timeLeft = activeDurationSec;
    this.elapsedSec = 0;
    this.lastWholeSecond = activeDurationSec;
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
    this.jeoGehleeHugPhase = 'none';
    this.jeoGehleeHugTimer = 0;
    this.jeoGehleeLineIdx = -1;
    this.jeoGehleeHeartTimer = 0;
    this.jeoSheaPhase = 'none';
    this.jeoSheaTimer = 0;
    this.jeoSheaLineIdx = -1;
    this.jeoSheaSpawnedId = null;
    this.jeoApproachTimer = 0;
    this.jeoSprainCooldown = 0;
    this.jeoNextDiningBreak = 14;
    const focus = this.playerRole === 'jeo' ? this.jeo : this.player;
    this.camera = computeCamera(this.viewW, this.viewH, focus.x, focus.y, null, 0.016);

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
    this.jeoGehleeHugPhase = 'none';
    this.jeoGehleeHugTimer = 0;
    this.jeoGehleeLineIdx = -1;
    this.jeoSheaPhase = 'none';
    this.jeoSheaTimer = 0;
    this.jeoSheaLineIdx = -1;
    this.summonSheaCharges = 0;
    this.jeoSheaSpawnedId = null;
    this.jeoSprainCooldown = 0;
    this.jeoNextDiningBreak = 14;
    this.mopDropGraceTimer = 0;
    this.jeoReclaimedProtective = false;
    this.particles = [];
    this.coffee.active = false;
    this.rarePickup.active = false;
    this.timeFreezeTimer = 0;
    this.kuyaEvent = null;
    this.kuyaEventCooldown = 16;
    this.kuyaEventsSurvived = 0;
    this.timeLeft = getDifficultyDurationSec(this.difficulty, this.playerRole);
    this.huggedCount = 0;
    this.hugCoins = 0;
    this.jeoPenaltyCoins = 0;
    this.comboBanner = null;
    sound.stopVoiceLines();
    sound.playClick();
    this.emitHud(true);
  }

  public triggerEmote(kind: EmoteKind): void {
    if (this.phase !== 'PLAYING') return;
    const isDefender = this.playerRole === 'jeo';
    const actor = isDefender ? this.jeo : this.player;
    actor.emoteKind = kind;
    actor.emoteTimer = 2.6;

    const emoteLabels: Record<EmoteKind, string> = {
      dance: 'Sayaw time! 💃',
      wave: 'Hi housemates! 👋',
      heart: 'Spread love! 💖',
      flex: 'PBB Flex! 💪',
      bonk: 'Humanda kayo! 😜',
    };
    actor.bubble = {
      text: emoteLabels[kind],
      ttl: 1.6,
      maxTtl: 1.6,
      tone: kind === 'heart' ? 'love' : kind === 'bonk' ? 'alert' : 'boost',
    };
    sound.playClick();
    if (kind === 'heart') {
      this.spawnHugBurst(actor.x, actor.y - 26);
    } else if (kind === 'dance' || kind === 'flex') {
      this.spawnDust(actor.x, actor.y, 5);
    }

    if (kind === 'dance') {
      for (const hm of this.housemates) {
        if (hm.inPrivateRoom !== null) continue;
        if (Math.hypot(hm.x - actor.x, hm.y - actor.y) <= 175) {
          const isDancer = hm.profile.id === 'lorelaine' || hm.profile.id === 'race';
          hm.bubble = {
            text: isDancer ? 'Hataw kung hataw! 💃✨' : 'Vibe check! 🕺',
            ttl: 1.8,
            maxTtl: 1.8,
            tone: 'love',
          };
          hm.bubbleCooldown = 3.0;
        }
      }
    }

    this.callbacks.onEmoteUsed?.(kind);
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

  private canStealDroppedMop(maxDist = 78): boolean {
    if (this.playerRole === 'jeo' || this.player.hasMop || this.player.hugTimer > 0) return false;
    if (!this.jeo.droppedMopPos) return false;
    if (
      (this.jeo.isHuggingGehlee && !this.jeo.mopStolen) ||
      (this.jeo.mopStolen && this.mopDropGraceTimer <= 0)
    ) {
      return (
        Math.hypot(this.player.x - this.jeo.droppedMopPos.x, this.player.y - this.jeo.droppedMopPos.y) <=
        maxDist
      );
    }
    return false;
  }

  private stealJeoMop(): boolean {
    if (!this.canStealDroppedMop(96)) return false;
    const dm = this.jeo.droppedMopPos!;
    const wasRePick = Boolean(this.jeo.mopStolen);
    this.player.hasMop = true;
    this.playerMopCooldown = 0;
    this.jeo.mopStolen = true;
    this.jeo.hideMop = true;
    this.jeo.sprainTimer = 0;
    this.jeo.droppedMopPos = null;
    this.jeoReclaimedProtective = false;
    this.spawnHugBurst(dm.x, dm.y - 10);
    sound.playPickup();
    this.player.bubble = {
      text: wasRePick ? 'NAKUHA KO ULI MOP KO! 🧹' : 'AKIN NA MOP MO! 😈',
      ttl: 1.9,
      maxTtl: 1.9,
      tone: 'boost',
    };
    this.emitHud(true);
    return true;
  }

  public triggerMopAttack(): void {
    if (this.phase !== 'PLAYING' || this.playerRole === 'jeo') return;
    const p = this.player;
    if (!p.hasMop || this.playerMopCooldown > 0 || (p.mopAttackTimer ?? 0) > 0) return;
    const dxJ = this.jeo.x - p.x;
    const dyJ = this.jeo.y - p.y;
    const distJ = Math.hypot(dxJ, dyJ);
    let ang = 0;
    if (distJ <= 185) {
      ang = Math.atan2(dyJ, dxJ);
    } else if (Math.hypot(p.vx, p.vy) > 15) {
      ang = Math.atan2(p.vy, p.vx);
    } else if (p.direction === 'left') {
      ang = Math.PI;
    } else if (p.direction === 'right') {
      ang = 0;
    } else if (p.direction === 'back') {
      ang = -Math.PI / 2;
    } else {
      ang = Math.PI / 2;
    }
    p.mopAttackAngle = ang;
    p.mopAttackDuration = 0.34;
    p.mopAttackTimer = 0.34;
    this.playerMopCooldown = 1.5;
    this.playerMopHitDone = false;
    p.direction = directionFromVec(Math.cos(ang) * 100, Math.sin(ang) * 100, p.direction);
    this.emitHud(true);
  }

  public triggerHug(): void {
    if (this.phase !== 'PLAYING') return;
    if (this.playerRole === 'jeo') {
      this.triggerJeoAttack();
      return;
    }
    if (this.canStealDroppedMop(78)) {
      this.stealJeoMop();
      return;
    }
    if (this.player.hasMop) {
      const hasHousemateInRange = this.housemates.some(
        (h) =>
          !h.isNpc &&
          !h.hugged &&
          h.inPrivateRoom === null &&
          Math.hypot(h.x - this.player.x, h.y - this.player.y) <= (h.inBed ? HUG_RANGE + 14 : HUG_RANGE),
      );
      if (!hasHousemateInRange && this.playerMopCooldown <= 0) {
        this.triggerMopAttack();
        return;
      }
    }
    this.performHugAttempt();
  }

  public triggerKeyE(): void {
    if (this.phase !== 'PLAYING') return;
    if (this.playerRole !== 'jeo' && this.summonSheaCharges > 0 && this.jeoSheaPhase !== 'active') {
      const hasHousemateInRange = this.housemates.some(
        (h) =>
          !h.isNpc &&
          !h.hugged &&
          h.inPrivateRoom === null &&
          Math.hypot(h.x - this.player.x, h.y - this.player.y) <= (h.inBed ? HUG_RANGE + 14 : HUG_RANGE),
      );
      if (!hasHousemateInRange && !this.canStealDroppedMop(78) && !this.player.hasMop) {
        this.summonShea();
        return;
      }
    }
    this.triggerHug();
  }

  private triggerJeoAttack(): void {
    const jeo = this.jeo;
    if (
      this.jeoGehleeHugPhase === 'approach' ||
      this.jeoGehleeHugPhase === 'hugging' ||
      this.jeoGehleeHugPhase === 'walk_away'
    ) {
      return;
    }
    if (this.jeoAttackCooldown > 0 || jeo.state === 'WINDUP' || jeo.state === 'STRIKING') return;
    this.standUpJeo();
    const dxP = this.player.x - jeo.x;
    const dyP = this.player.y - jeo.y;
    const distP = Math.hypot(dxP, dyP);
    let ang = 0;
    if (distP <= 165 && this.player.invisibleTimer <= 0) {
      ang = Math.atan2(dyP, dxP);
    } else if (Math.hypot(jeo.vx, jeo.vy) > 15) {
      ang = Math.atan2(jeo.vy, jeo.vx);
    } else if (jeo.direction === 'left') {
      ang = Math.PI;
    } else if (jeo.direction === 'right') {
      ang = 0;
    } else if (jeo.direction === 'back') {
      ang = -Math.PI / 2;
    } else {
      ang = Math.PI / 2;
    }
    jeo.state = 'WINDUP';
    jeo.stateTimer = 0.08;
    jeo.attackKind = 'mop';
    jeo.attackAngle = ang;
    jeo.attackProgress = 0;
    jeo.attackHitDone = false;
    this.jeoAttackCooldown = 1.5;
    jeo.direction = directionFromVec(Math.cos(ang) * 100, Math.sin(ang) * 100, jeo.direction);
  }

  private performHugAttempt(): void {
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
      target.isFoldingClothes = false;
      target.isDancing = false;
      target.isHuggingJeo = false;
      target.isLiftingDumbbell = false;
      target.onTreadmill = false;
      target.isBothered = false;
      target.hadBeenBothered = false;
      target.inHugRange = false;
      target.vx = 0;
      target.vy = 0;
      this.huggedCount += 1;
      const isDefenderMode = this.playerRole === 'jeo';
      const baseCoinGain = target.profile.id === 'gehlee' ? COIN_GEHLEE_HUG : COIN_PER_HUG;
      const isGoldenHour = this.kuyaEvent?.kind === 'golden_hour' && this.kuyaEvent.phase === 'active';
      const coinGain = isGoldenHour ? baseCoinGain * 2 : baseCoinGain;
      if (!isDefenderMode) {
        this.hugCoins += coinGain;
      }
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

      if (!isDefenderMode && p.hasMop && !p.hasOwnMop) {
        p.hasMop = false;
        p.mopAttackTimer = 0;
        this.mopDropGraceTimer = 0.65;
        this.jeo.mopStolen = true;
        this.jeo.hideMop = true;
        // Toss the mop ~96-124px away from Ronnie (sliding safely along walls/furniture) so retrieving it has real chase thrill!
        const hugAwayAngle = Math.atan2(p.y - target.y, p.x - target.x);
        const sideSign = Math.random() < 0.5 ? 1 : -1;
        const scatterAngle = hugAwayAngle + sideSign * (0.35 + Math.random() * 0.45);
        const desiredDist = 96 + Math.random() * 28;
        const dropProbe = { x: p.x, y: p.y, radius: 11 };
        const stepCount = 6;
        const stepDist = desiredDist / stepCount;
        for (let s = 0; s < stepCount; s++) {
          dropProbe.x += Math.cos(scatterAngle) * stepDist;
          dropProbe.y += Math.sin(scatterAngle) * stepDist;
          resolveWorldAndObstacles(dropProbe, this.doors, false, undefined, 'girls');
        }
        const dropPos = { x: dropProbe.x, y: dropProbe.y };
        this.jeo.droppedMopPos = dropPos;
        if (!this.jeo.isHuggingGehlee && (this.jeo.stunTimer ?? 0) <= 0) {
          this.jeo.bubble = {
            text: 'NA-DROP NYA YUNG MOP!! AKIN NA YAN!',
            ttl: 2.0,
            maxTtl: 2.0,
            tone: 'danger',
          };
          this.jeo.bubbleCooldown = 2.0;
          sound.playJeoAlert();
        }
      }

      if (target.profile.id === 'gehlee') {
        this.jeo.foreverFrowning = false;
        this.jeo.state = 'MOPPING';
        this.jeo.stateTimer = 0;
        this.jeo.attackHitDone = true;
        this.jeo.isSprinting = false;
        this.standUpJeo();
        if (this.jeoGehleeHugPhase === 'none') {
          this.jeoGehleeHugPhase = 'approach';
          this.jeoGehleeHugTimer = 18.5;
          this.jeoGehleeLineIdx = -1;
          this.jeoGehleeHeartTimer = 0.25;
          this.jeoApproachTimer = 0;
        }
        this.jeo.bubble = {
          text: 'Gehlee! Tabihan kita',
          ttl: 1.4,
          maxTtl: 1.4,
          tone: 'love',
        };
        this.jeo.bubbleCooldown = 1.4;
        p.bubble = {
          text: isDefenderMode
            ? 'Na-hug ko si Gehlee!'
            : `+${coinGain} Coins! (Gehlee${isGoldenHour ? ' · 2×!' : ''})`,
          ttl: 1.6,
          maxTtl: 1.6,
          tone: isDefenderMode ? 'alert' : 'boost',
        };
        sound.playJeoAlert();
      } else {
        p.bubble = {
          text: isDefenderMode ? 'Hugged!' : `+${coinGain} Coins${isGoldenHour ? ' (2×!)' : ''}`,
          ttl: 1.1,
          maxTtl: 1.1,
          tone: isDefenderMode ? 'alert' : 'boost',
        };
      }
      if (!isDefenderMode && isGoldenHour) {
        for (let k = 0; k < 8; k += 1) {
          const ang = (Math.PI * 2 * k) / 8 + Math.random() * 0.3;
          this.particles.push({
            kind: 'sparkle',
            x: (p.x + target.x) / 2,
            y: (p.y + target.y) / 2 - 22,
            vx: Math.cos(ang) * (50 + Math.random() * 45),
            vy: Math.sin(ang) * (50 + Math.random() * 45) - 18,
            size: 8,
            color: '#FACC15',
            alpha: 1,
            life: 0,
            maxLife: 0.72,
            rotation: Math.random() * Math.PI,
            vRot: 4,
          });
        }
      }

      if (!isDefenderMode) {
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
      }

      sound.playHug(this.huggedCount, !isDefenderMode && this.comboCount >= 2);
      this.shakeTimer = 0.14;
      this.shakeMagnitude = 3.5;

      const targetCount = this.housemates.filter((h) => !h.isNpc).length;
      if (isDefenderMode && target.profile.id === 'gehlee') {
        this.finishGame(false);
      } else if (this.huggedCount >= targetCount) {
        if (isDefenderMode) {
          this.finishGame(false);
        } else {
          this.spawnVictoryConfetti();
          this.finishGame(true);
        }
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
    const activeDurationSec = getDifficultyDurationSec(this.difficulty, this.playerRole);
    const remaining = Math.max(0, this.timeLeft);
    const elapsed = Math.min(activeDurationSec, Math.max(0.1, this.elapsedSec));
    const isDefenderMode = this.playerRole === 'jeo';

    const targets = this.housemates.filter((h) => !h.isNpc);
    const huggedIds = targets.filter((h) => h.hugged).map((h) => h.profile.id);
    const savedCount = Math.max(0, targets.length - this.huggedCount);
    const gehleeHugged = huggedIds.includes('gehlee');

    let stars = 0;
    if (won) {
      if (isDefenderMode) {
        stars = savedCount >= targets.length ? 3 : savedCount >= 7 ? 2 : 1;
        this.spawnVictoryConfetti();
      } else if (remaining >= cfg.threeStarRemaining) {
        stars = 3;
      } else if (remaining >= cfg.twoStarRemaining) {
        stars = 2;
      } else {
        stars = 1;
      }
      sound.playVictory();
    } else {
      sound.playTimeUp();
    }

    const speedBonusCoins = isDefenderMode
      ? won
        ? savedCount * 5
        : 0
      : won
        ? 10 + Math.round((remaining / Math.max(1, activeDurationSec)) * 30)
        : 0;
    const penalty = isDefenderMode ? 0 : this.jeoPenaltyCoins;
    const netCoins = Math.max(won ? 15 : 10, this.hugCoins + speedBonusCoins - penalty);
    const powerupsCollected = this.coffeesCollected + this.rarePickupsCollected;

    const { isNewBest, newlyUnlockedBadges } = this.callbacks.saveBestRecord({
      difficulty: this.difficulty,
      elapsedSec: won && !isDefenderMode ? elapsed : null,
      huggedCount: isDefenderMode ? 0 : this.huggedCount,
      gehleeHugged: isDefenderMode ? false : gehleeHugged,
      jeoHits: this.jeoHits,
      stars,
      comboHugs: isDefenderMode ? 0 : this.comboHugs,
      powerupsCollected: isDefenderMode ? 0 : powerupsCollected,
      coinsEarned: netCoins,
      role: this.playerRole,
      savedCount,
      kuyaEventsSurvived: this.kuyaEventsSurvived,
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
      jeoPenaltyCoins: penalty,
      netCoins,
      isNewBest,
      bestElapsedSec: record.bestElapsedSec,
      newlyUnlockedBadges,
      role: this.playerRole,
      savedCount,
      kuyaEventsSurvived: this.kuyaEventsSurvived,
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
      if (
        this.phase === 'VICTORY' &&
        this.jeoGehleeHugPhase !== 'none' &&
        this.jeoGehleeHugPhase !== 'done'
      ) {
        this.updateJeoGehleeSequence(dt);
      }
      this.updateDoors(dt);
      const gehleeVictory =
        this.phase === 'VICTORY' &&
        (this.jeoGehleeHugPhase === 'approach' ||
          this.jeoGehleeHugPhase === 'hugging' ||
          this.jeoGehleeHugPhase === 'walk_away')
          ? this.jeo
          : null;
      const endFocus = gehleeVictory ?? (this.playerRole === 'jeo' ? this.jeo : this.player);
      this.camera = computeCamera(this.viewW, this.viewH, endFocus.x, endFocus.y, this.camera, dt);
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

    if (this.playerRole === 'jeo') {
      this.updatePlayerAsJeo(dt);
      this.updateAiRonnie(dt);
    } else {
      this.updatePlayer(dt);
    }
    this.updateKuyaEvent(dt);
    this.updateHousemates(dt);
    this.updateSocialInteractions(dt);
    if (this.playerRole !== 'jeo') {
      this.updateJeo(dt);
    }
    this.updateDoors(dt);
    this.updateCoffee(dt);
    this.updateRarePickup(dt);

    const focus = this.playerRole === 'jeo' ? this.jeo : this.player;
    this.camera = computeCamera(this.viewW, this.viewH, focus.x, focus.y, this.camera, dt);

    if (this.timeLeft <= 0) {
      this.finishGame(this.playerRole === 'jeo');
      return;
    }

    this.emitHud(false);
  }

  private updateKuyaEvent(dt: number): void {
    const actor = this.playerRole === 'jeo' ? this.jeo : this.player;

    if (!this.kuyaEvent) {
      this.kuyaEventCooldown -= dt;
      if (this.kuyaEventCooldown <= 0 && this.timeLeft > 14) {
        const pool: KuyaEventKind[] = (['brownout', 'freeze_statues', 'golden_hour'] as KuyaEventKind[]).filter(
          (k) => k !== this.lastKuyaEventKind,
        );
        const kind = pick(pool.length > 0 ? pool : ['brownout', 'freeze_statues', 'golden_hour'] as KuyaEventKind[]);
        this.lastKuyaEventKind = kind;
        if (kind === 'brownout') {
          this.kuyaEvent = {
            kind,
            phase: 'active',
            title: '⚡ Brownout sa Bahay!',
            subtitle: 'Flashlight mode — hanapin ang housemates!',
            timer: 9,
            maxTimer: 9,
          };
          sound.playJeoAlert();
        } else if (kind === 'freeze_statues') {
          this.kuyaEvent = {
            kind,
            phase: 'warning',
            title: '🗿 Freeze! Statues!',
            subtitle: 'Humanda... Tigil galaw in 2s!',
            timer: 2.3,
            maxTimer: 2.3,
            frozenMovingViolated: false,
          };
          sound.playJeoAlert();
        } else {
          this.kuyaEvent = {
            kind,
            phase: 'active',
            title: '✨ Golden Hour!',
            subtitle: '2× Hug Coins + Infinite Stamina!',
            timer: 10,
            maxTimer: 10,
          };
          sound.playPickup();
        }
        this.emitHud(true);
      }
      return;
    }

    const ev = this.kuyaEvent;
    ev.timer = Math.max(0, ev.timer - dt);

    if (ev.kind === 'golden_hour' && ev.phase === 'active') {
      if (this.playerRole === 'jeo') {
        this.jeoStamina = 100;
        this.jeoStaminaExhausted = false;
      } else {
        this.player.stamina = 100;
        this.player.staminaExhausted = false;
      }
    }

    if (ev.kind === 'freeze_statues') {
      if (ev.phase === 'warning') {
        if (ev.timer <= 0) {
          ev.phase = 'active';
          ev.timer = 3.6;
          ev.maxTimer = 3.6;
          ev.title = '🗿 FREEZE! WAG GUMALAW!';
          ev.subtitle = 'Hold still = +15 Coins! Move = -5c Zap!';
          sound.playTick(true);
          this.emitHud(true);
        }
        return;
      }

      // Active statue check after 0.4s grace window
      const elapsedActive = ev.maxTimer - ev.timer;
      if (elapsedActive > 0.4 && !ev.frozenMovingViolated) {
        const speed = Math.hypot(actor.vx, actor.vy);
        if (speed > 42) {
          ev.frozenMovingViolated = true;
          actor.stunTimer = 1.0;
          if (this.playerRole === 'jeo') {
            this.hugCoins = Math.max(0, this.hugCoins - 5);
          } else {
            this.jeoPenaltyCoins += 5;
          }
          actor.bubble = {
            text: 'ZAP! Gumalaw ka! -5c ⚡',
            ttl: 1.8,
            maxTtl: 1.8,
            tone: 'danger',
          };
          sound.playBonk(false);
          this.shakeTimer = 0.2;
          this.shakeMagnitude = 6;
          this.spawnBonkBurst(actor.x, actor.y - 24);
          this.emitHud(true);
        }
      }
    }

    if (ev.timer <= 0) {
      if (ev.kind === 'freeze_statues' && ev.phase === 'active' && !ev.frozenMovingViolated) {
        this.hugCoins += 15;
        this.kuyaEventsSurvived += 1;
        this.callbacks.onKuyaEventSurvived?.();
        actor.bubble = {
          text: 'Passed Statues! +15c 🎉',
          ttl: 2.0,
          maxTtl: 2.0,
          tone: 'boost',
        };
        sound.playPickup();
        this.spawnHugBurst(actor.x, actor.y - 26);
      } else if (ev.kind === 'brownout' || ev.kind === 'golden_hour') {
        this.kuyaEventsSurvived += 1;
        this.callbacks.onKuyaEventSurvived?.();
      }
      this.kuyaEvent = null;
      this.kuyaEventCooldown = 19 + Math.random() * 7;
      this.emitHud(true);
    }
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
        if (door.id !== 'door-girls' || this.playerRole === 'jeo') {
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

  private updatePlayerAsJeo(dt: number): void {
    const jeo = this.jeo;
    const p = this.player;

    this.jeoAttackCooldown = Math.max(0, this.jeoAttackCooldown - dt);
    jeo.mopPhase += dt;
    jeo.stunTimer = Math.max(0, (jeo.stunTimer ?? 0) - dt);
    jeo.emoteTimer = Math.max(0, (jeo.emoteTimer ?? 0) - dt);
    if ((jeo.emoteTimer ?? 0) <= 0) jeo.emoteKind = null;
    jeo.bubble = tickBubble(jeo.bubble, dt);
    jeo.bubbleCooldown = Math.max(0, jeo.bubbleCooldown - dt);
    jeo.cleanSparkleTimer = Math.max(0, jeo.cleanSparkleTimer - dt);

    if (this.updateJeoGehleeSequence(dt)) {
      return;
    }

    if (jeo.state === 'WINDUP') {
      jeo.stateTimer -= dt;
      jeo.vx *= 0.8;
      jeo.vy *= 0.8;
      if (jeo.stateTimer <= 0) {
        jeo.state = 'STRIKING';
        jeo.stateTimer = JEO_STRIKE_SEC;
        jeo.attackProgress = 0;
        jeo.attackHitDone = false;
      }
      return;
    }

    if (jeo.state === 'STRIKING') {
      jeo.stateTimer -= dt;
      jeo.attackProgress = clamp(1 - jeo.stateTimer / JEO_STRIKE_SEC, 0, 1);
      jeo.vx = Math.cos(jeo.attackAngle) * 210;
      jeo.vy = Math.sin(jeo.attackAngle) * 210;
      jeo.x += jeo.vx * dt;
      jeo.y += jeo.vy * dt;
      resolveWorldAndObstacles(jeo, this.doors, false, undefined, null);

      if (!jeo.attackHitDone && jeo.attackProgress >= 0.28) {
        jeo.attackHitDone = true;
        const hitDist = Math.hypot(p.x - jeo.x, p.y - jeo.y);
        if (hitDist <= JEO_STRIKE_RANGE + 22 && p.stunTimer <= 0) {
          const nx = hitDist > 0.01 ? (p.x - jeo.x) / hitDist : Math.cos(jeo.attackAngle);
          const ny = hitDist > 0.01 ? (p.y - jeo.y) / hitDist : Math.sin(jeo.attackAngle);
          p.knockVx = nx * 520;
          p.knockVy = ny * 520;
          p.stunTimer = 1.35;
          p.hugTimer = 0;
          p.hugTargetId = null;
          for (const hm of this.housemates) {
            hm.huggingNow = false;
          }
          p.stamina = Math.max(0, p.stamina - 30);
          this.jeoHits += 1;
          const isGoldenHour =
            this.kuyaEvent?.kind === 'golden_hour' && this.kuyaEvent.phase === 'active';
          const bonkCoinGain = isGoldenHour ? 10 : 5;
          this.hugCoins += bonkCoinGain;
          jeo.bubble = {
            text: isGoldenHour ? `+${bonkCoinGain} Coins! (2×!)` : pick(JEO_HIT_LINES),
            ttl: 1.25,
            maxTtl: 1.25,
            tone: 'boost',
          };
          p.bubble = {
            text: pick(RONNIE_BONK_LINES),
            ttl: 1.15,
            maxTtl: 1.15,
            tone: 'danger',
          };
          sound.playBonk(true);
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
        jeo.stateTimer = 0.14;
      }
      return;
    }

    if (jeo.state === 'COOLDOWN') {
      jeo.stateTimer -= dt;
      if (jeo.stateTimer <= 0) {
        jeo.state = 'GUARDING';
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
    const isMoving = mag > 0.08;
    const wantsSprint =
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.sprintHeldTouch) &&
      isMoving;

    if (wantsSprint && !this.jeoStaminaExhausted && this.jeoStamina > 0) {
      jeo.isSprinting = true;
      this.jeoStamina = Math.max(0, this.jeoStamina - STAMINA_DRAIN_PER_SEC * 0.9 * dt);
      if (this.jeoStamina <= 0) {
        this.jeoStaminaExhausted = true;
        jeo.isSprinting = false;
      }
    } else {
      jeo.isSprinting = false;
      const regen = isMoving ? STAMINA_REGEN_WALK : STAMINA_REGEN_IDLE;
      this.jeoStamina = Math.min(100, this.jeoStamina + regen * dt);
      if (this.jeoStaminaExhausted && this.jeoStamina >= 25) {
        this.jeoStaminaExhausted = false;
      }
    }

    const speed = jeo.isSprinting ? JEO_SPRINT_SPEED : PLAYER_WALK_SPEED * 0.96;
    jeo.vx = ix * speed;
    jeo.vy = iy * speed;
    jeo.x += jeo.vx * dt;
    jeo.y += jeo.vy * dt;

    const hitLockedDoor = resolveWorldAndObstacles(jeo, this.doors, false, undefined, null);
    if (hitLockedDoor && hitLockedDoor.blockedToastCooldown <= 0) {
      hitLockedDoor.blockedToastCooldown = 2.4;
      const msg =
        hitLockedDoor.id === 'door-confession'
          ? 'Confession Room locked!'
          : hitLockedDoor.id === 'door-activity'
            ? 'Activity Area closed!'
            : 'Locked room!';
      jeo.bubble = { text: msg, ttl: 1.4, maxTtl: 1.4, tone: 'neutral' };
    }

    if (isMoving) {
      jeo.direction = directionFromVec(jeo.vx, jeo.vy, jeo.direction);
      jeo.animTime += dt * (jeo.isSprinting ? 1.55 : 1.05);
      if (jeo.isSprinting && Math.random() < 0.28) {
        this.spawnDust(jeo.x, jeo.y, 1);
      }
    }
  }

  private updateAiRonnie(dt: number): void {
    const cfg = DIFFICULTIES[this.difficulty];
    const p = this.player;
    const jeo = this.jeo;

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

    if (p.stunTimer > 0) {
      p.vx *= 0.85;
      p.vy *= 0.85;
      p.isMoving = false;
      p.isRunning = false;
      return;
    }

    // Choose nearest unhugged girl outside private rooms (slight priority for Gehlee!)
    let targetGirl: HousemateEntity | null = null;
    let bestScore = Infinity;
    for (const hm of this.housemates) {
      if (hm.isNpc || hm.hugged || hm.inPrivateRoom !== null) continue;
      const d = Math.hypot(hm.x - p.x, hm.y - p.y);
      const score = hm.profile.id === 'gehlee' ? d - 90 : d;
      if (score < bestScore) {
        bestScore = score;
        targetGirl = hm;
      }
    }

    let goalX = 735;
    let goalY = 1600;
    let chasingCoffee = false;
    if (this.coffee.active && Math.hypot(this.coffee.x - p.x, this.coffee.y - p.y) < 220) {
      goalX = this.coffee.x;
      goalY = this.coffee.y;
      chasingCoffee = true;
    } else if (targetGirl) {
      goalX = targetGirl.x;
      goalY = targetGirl.y;
    }

    const wp = findNextNavWaypoint(p.x, p.y, goalX, goalY, this.doors, false, undefined, null);
    let sx = wp.x - p.x;
    let sy = wp.y - p.y;
    const sd = Math.hypot(sx, sy) || 1;
    sx /= sd;
    sy /= sd;

    // Slight dodge away from Jeo when Jeo gets close (unless about to land a hug)
    const dxJ = p.x - jeo.x;
    const dyJ = p.y - jeo.y;
    const distJ = Math.hypot(dxJ, dyJ);
    const distGoal = Math.hypot(goalX - p.x, goalY - p.y);
    const jeoComforting =
      this.jeoGehleeHugPhase === 'approach' || this.jeoGehleeHugPhase === 'hugging';
    if (distJ > 0.01 && (distJ < 105 || (jeoComforting && distJ < 140)) && distGoal > 60) {
      const dodgeRange = jeoComforting ? 140 : 105;
      const dodgeW = ((dodgeRange - distJ) / dodgeRange) * (jeoComforting ? 1.85 : 1.15);
      sx += (dxJ / distJ) * dodgeW;
      sy += (dyJ / distJ) * dodgeW;
    }

    const smag = Math.hypot(sx, sy) || 1;
    sx /= smag;
    sy /= smag;

    p.isRunning = chasingCoffee || p.turboTimer > 0 || distGoal < 190 || distJ < 120;
    let speed = (p.isRunning ? PLAYER_RUN_SPEED * 0.72 : PLAYER_WALK_SPEED * 0.86) * cfg.housemateSpeedMult;
    if (p.turboTimer > 0) speed *= PLAYER_TURBO_MULT * 0.88;

    p.vx += (sx * speed - p.vx) * (1 - Math.exp(-8 * dt));
    p.vy += (sy * speed - p.vy) * (1 - Math.exp(-8 * dt));
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    resolveWorldAndObstacles(p, this.doors, false);

    p.isMoving = Math.hypot(p.vx, p.vy) > 10;
    if (p.isMoving) {
      p.direction = directionFromVec(p.vx, p.vy, p.direction);
      p.animTime += dt * (p.isRunning ? 1.45 : 1.0);
    }

    if (targetGirl && p.hugCooldown <= 0 && !p.hugTargetId) {
      const dTarget = Math.hypot(targetGirl.x - p.x, targetGirl.y - p.y);
      const maxDist = targetGirl.inBed ? HUG_RANGE + 10 : HUG_RANGE - 4;
      if (dTarget <= maxDist) {
        this.performHugAttempt();
      }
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
    p.emoteTimer = Math.max(0, (p.emoteTimer ?? 0) - dt);
    if ((p.emoteTimer ?? 0) <= 0) p.emoteKind = null;
    p.bubble = tickBubble(p.bubble, dt);
    this.playerMopCooldown = Math.max(0, this.playerMopCooldown - dt);
    this.mopDropGraceTimer = Math.max(0, this.mopDropGraceTimer - dt);

    // Auto-steal / auto-pick-up dropped mop if Ronnie walks right over it
    if (this.canStealDroppedMop(48)) {
      this.stealJeoMop();
    }

    // Stolen mop swing & stun hit (affects ONLY Jeo!)
    if ((p.mopAttackTimer ?? 0) > 0) {
      const dur = Math.max(0.01, p.mopAttackDuration ?? 0.34);
      p.mopAttackTimer = Math.max(0, (p.mopAttackTimer ?? 0) - dt);
      const progress = clamp(1 - (p.mopAttackTimer ?? 0) / dur, 0, 1);
      if (!this.playerMopHitDone && progress >= 0.28) {
        this.playerMopHitDone = true;
        const jeo = this.jeo;
        const hitDist = Math.hypot(jeo.x - p.x, jeo.y - p.y);
        if (hitDist <= JEO_STRIKE_RANGE + 26) {
          const ang = p.mopAttackAngle ?? 0;
          const nx = hitDist > 0.01 ? (jeo.x - p.x) / hitDist : Math.cos(ang);
          const ny = hitDist > 0.01 ? (jeo.y - p.y) / hitDist : Math.sin(ang);
          if (!jeo.isHuggingGehlee) {
            jeo.knockVx = nx * 460;
            jeo.knockVy = ny * 460;
          }
          jeo.stunTimer = 1.8;
          jeo.state = 'MOPPING';
          jeo.stateTimer = 0;
          jeo.attackHitDone = true;
          jeo.isSprinting = false;
          const jeoStunLines = p.hasOwnMop
            ? ['ARAY! May sarili kang mop?!', 'Aray ko! Ang sakit!', 'Wait lang naman!']
            : jeo.isHuggingGehlee
              ? ['ARAY! HUWAG MUNA!!', 'HOY! MOP KO YAN!!', 'Wait lang nag-uusap kami!']
              : ['ARAY! MOP KO YAN!!', 'HOY! Ibalik mo yan!', 'Aray ko! Ang sakit!', 'Wait lang naman!'];
          jeo.bubble = {
            text: pick(jeoStunLines),
            ttl: 1.7,
            maxTtl: 1.7,
            tone: 'danger',
          };
          p.bubble = {
            text: pick(['BONK! Akin na yan! 😈', 'Sino ngayon ang boss!', 'Take that!']),
            ttl: 1.35,
            maxTtl: 1.35,
            tone: 'boost',
          };
          sound.playBonk(true);
          this.shakeTimer = 0.22;
          this.shakeMagnitude = 7.0;
          this.spawnBonkBurst((p.x + jeo.x) / 2, (p.y + jeo.y) / 2 - 26);
          this.emitHud(true);
        } else {
          sound.playWhoosh();
        }
      }
    }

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
      } else if (hm.isFoldingClothes) {
        hm.animTime += dt * 1.4;
      } else if (hm.isDancing) {
        hm.animTime += dt * 1.85;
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
      // Activity lasts 3 to 5 seconds (longer cozy sessions for signature traits)
      hm.activityTimer =
        spot.kind === 'fold_clothes'
          ? 8.5 + Math.random() * 3.5
          : spot.kind === 'eugene_floor_sleep'
            ? 8.0 + Math.random() * 3.5
            : spot.kind === 'dance'
              ? 6.5 + Math.random() * 3.0
              : ACTIVITY_MIN_SEC + Math.random() * (ACTIVITY_MAX_SEC - ACTIVITY_MIN_SEC);
      hm.direction = spot.facing;
      hm.isSeated = spot.kind === 'sofa' || spot.kind === 'dining' || spot.kind === 'fold_clothes';
      hm.inBed = spot.kind === 'bed';
      hm.isLying =
        spot.kind === 'lounge' || spot.kind === 'bed' || spot.kind === 'eugene_floor_sleep';
      hm.isSleeping =
        spot.kind === 'bed' ||
        spot.kind === 'eugene_floor_sleep' ||
        (spot.kind === 'lounge' && hm.profile.id === 'nathan');
      hm.isCooking = spot.kind === 'cook';
      hm.isEating = spot.kind === 'dining';
      hm.isWashingDishes = spot.kind === 'wash';
      hm.isDoingLaundry = spot.kind === 'laundry';
      hm.isFoldingClothes = spot.kind === 'fold_clothes';
      hm.isDancing = spot.kind === 'dance';
      hm.isLiftingDumbbell = spot.kind === 'dumbbell';
      hm.onTreadmill = spot.kind === 'treadmill';
      hm.inSauna = spot.kind === 'sauna';
      hm.inPrivateRoom = getPrivateZoneAt(hm.x, hm.y);
      hm.stuckTimer = 0;
      hm.lastProgressX = hm.x;
      hm.lastProgressY = hm.y;

      if (hm.inPrivateRoom === null && hm.bubbleCooldown <= 0 && !hm.hugged) {
        const eugeneEnglishLines: Record<string, string[]> = {
          eugene_floor_sleep: ['Zzz... floor nap mode', 'Floor nap hits different!', 'Just five more minutes...'],
          sofa: ['Comfy spot!', 'Chilling on the couch.', 'Taking a quick breather.'],
          lounge: ['So relaxing out here~', 'Catching some breeze.'],
          bed: ['Zzz... quick power nap.', 'So cozy...'],
          cook: ['Cooking something tasty!', 'Smells awesome in here!'],
          dining: ['Time to eat!', 'This food is so good!'],
          wash: ['Keeping the sink clean!', 'Doing my share of dishes.'],
          laundry: ['Fresh laundry vibes!', 'Folding time soon~'],
          fold_clothes: ['Nice and neat!', 'Laundry duty!'],
          dance: ['Feel the groove! ♪', 'Nice beat!'],
          dumbbell: ['Getting a light pump!', 'Stay active! 💪'],
          treadmill: ['Cardio check!', 'Keeping the pace!'],
          sauna: ['Nice and warm in here~', 'Sauna recharge!'],
        };
        const linePool =
          hm.profile.id === 'eugene'
            ? (eugeneEnglishLines[spot.kind] ?? [
                'Just chilling around the house.',
                'Love the vibe today!',
                'Taking it easy~',
              ])
            : hm.isSleeping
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

    const statuesActive =
      this.kuyaEvent?.kind === 'freeze_statues' && this.kuyaEvent.phase === 'active';

    for (const hm of this.housemates) {
      hm.hugPopTimer = Math.max(0, hm.hugPopTimer - dt);
      hm.bubble = tickBubble(hm.bubble, dt);
      hm.bubbleCooldown = Math.max(0, hm.bubbleCooldown - dt);
      hm.inPrivateRoom = getPrivateZoneAt(hm.x, hm.y);

      if (statuesActive && !hm.huggingNow && !hm.isHuggingJeo) {
        hm.vx = 0;
        hm.vy = 0;
        hm.isRunning = false;
        continue;
      }

      if (this.jeoSheaPhase === 'active' && hm.profile.id === 'shea') {
        hm.vx = 0;
        hm.vy = 0;
        hm.isRunning = false;
        hm.inHugRange = false;
        hm.isScared = false;
        hm.direction = this.jeo.x < hm.x ? 'left' : 'right';
        continue;
      }

      if (hm.isNpc) {
        hm.inHugRange = false;
        hm.isScared = false;
        const distPlayer = Math.hypot(hm.x - p.x, hm.y - p.y);
        const isAwake = !hm.isSleeping && !hm.inBed && !hm.isLying;
        if (
          hm.inPrivateRoom === null &&
          hm.bubbleCooldown <= 0 &&
          !hm.bubble &&
          (distPlayer < 140 || Math.random() < 0.006)
        ) {
          const isNathanMeet = hm.profile.id === 'nathan' && isAwake && distPlayer < 130;
          const line = isNathanMeet ? 'PST HUY!' : pick(hm.profile.idleLines);
          if (isNathanMeet) {
            sound.playNathanPstHuy();
          }
          hm.bubble = {
            text: line,
            ttl: isNathanMeet ? 2.0 : 1.8,
            maxTtl: isNathanMeet ? 2.0 : 1.8,
            tone: isNathanMeet ? 'alert' : 'neutral',
          };
          hm.bubbleCooldown = isNathanMeet ? 4.2 + Math.random() * 1.8 : 4.0 + Math.random() * 2.4;
        }
        this.stepHousemateActivity(hm, dt, cfg.housemateSpeedMult * 0.92);
        continue;
      }

      if (hm.hugged) {
        if (hm.huggingNow) {
          if (hm.hugPopTimer <= 0 || p.hugTimer <= 0 || p.hugTargetId !== hm.profile.id) {
            hm.huggingNow = false;
            hm.isBothered = false;
            if (hm.profile.id === 'gehlee' && this.jeoGehleeHugPhase === 'none') {
              this.jeoGehleeHugPhase = 'approach';
              this.jeoGehleeHugTimer = 30;
              this.jeoGehleeLineIdx = -1;
              this.jeoGehleeHeartTimer = 0.25;
              this.jeoApproachTimer = 0;
              this.standUpJeo();
              this.jeo.state = 'MOPPING';
              this.jeo.attackHitDone = true;
              this.jeo.stateTimer = 0;
              this.jeo.isSprinting = false;
            }
            if (hm.profile.id !== 'gehlee') {
              this.assignNextActivity(hm, undefined, true);
            }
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

        // Freeze Gehlee while Jeo approaches / hugs her for the 30s heart-to-heart
        if (
          hm.profile.id === 'gehlee' &&
          (this.jeoGehleeHugPhase === 'approach' || this.jeoGehleeHugPhase === 'hugging')
        ) {
          hm.vx = 0;
          hm.vy = 0;
          hm.isRunning = false;
          hm.isScared = false;
          hm.isBothered = false;
          hm.inHugRange = false;
          hm.isSeated = false;
          hm.isLying = false;
          hm.isDancing = false;
          hm.isHuggingJeo = this.jeoGehleeHugPhase === 'hugging';
          if (this.jeoGehleeHugPhase === 'hugging') {
            hm.direction = 'left';
          }
          continue;
        }
        if (hm.profile.id === 'gehlee') {
          hm.isHuggingJeo = false;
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
        hm.isFoldingClothes = false;
        hm.isDancing = false;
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
            if (this.playerRole !== 'jeo' && (this.jeo.state === 'MOPPING' || this.jeo.state === 'COOLDOWN')) {
              this.jeo.state = 'GUARDING';
            }
            sound.playGehleeJeyowah();
            if (this.playerRole !== 'jeo' || this.jeo.bubbleCooldown <= 0) {
              this.jeo.bubble = {
                text: this.playerRole === 'jeo' ? 'Protect Gehlee!' : 'GEHLEEYAHH!',
                ttl: 1.75,
                maxTtl: 1.75,
                tone: 'danger',
              };
              this.jeo.bubbleCooldown = 2.5;
            }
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
        sound.playNathanAllenKalbo();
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
            text:
              listener.profile.id === 'eugene'
                ? pick(['Haha, classic one!', 'Wait, what? 😂', 'Good one, bro!'])
                : pick(HOUSE_JOKE_REACTIONS),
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
              text:
                hm.profile.id === 'eugene'
                  ? pick(['Hey guys, what is up?', 'Chill hangout time!', 'Good vibes everyone!'])
                  : pick(GROUP_TAMBAYAN_LINES),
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

  private steerJeoWithAvoidance(
    targetX: number,
    targetY: number,
    speed: number,
    dt: number,
    turnResponsiveness = 12,
  ): void {
    const jeo = this.jeo;
    this.jeoEscapeTimer = Math.max(0, this.jeoEscapeTimer - dt);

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
    const wx = wp.x - jeo.x;
    const wy = wp.y - jeo.y;
    const wd = Math.hypot(wx, wy) || 1;
    const desiredAngle = Math.atan2(wy, wx);

    const forwardBlocked = rayHitsBarrier(
      jeo.x,
      jeo.y,
      wx / wd,
      wy / wd,
      38,
      this.doors,
      false,
      undefined,
      'girls',
    );

    let steerX = (wx / wd) * 2.5;
    let steerY = (wy / wd) * 2.5;

    if (this.jeoEscapeTimer > 0) {
      steerX = Math.cos(this.jeoEscapeAngle) * 2.8 + (wx / wd) * 0.45;
      steerY = Math.sin(this.jeoEscapeAngle) * 2.8 + (wy / wd) * 0.45;
    } else if (jeo.stuckTimer > 0.18 || forwardBlocked) {
      // Sample open detour angles around the L-sofa / furniture corners and commit briefly
      const offsets = [0.65, -0.65, 1.2, -1.2, 1.75, -1.75, 2.35, -2.35];
      let bestAngle = desiredAngle;
      let bestScore = -Infinity;
      for (const off of offsets) {
        const cand = desiredAngle + off;
        const cx = Math.cos(cand);
        const cy = Math.sin(cand);
        const clearance = measureRayClearance(
          jeo.x,
          jeo.y,
          cx,
          cy,
          this.doors,
          false,
          undefined,
          'girls',
        );
        // Prefer rays with large open clearance that still make progress around the corner
        const align = Math.cos(off);
        const score = clearance * 1.45 + align * 28;
        if (score > bestScore) {
          bestScore = score;
          bestAngle = cand;
        }
      }
      steerX = Math.cos(bestAngle) * 2.8;
      steerY = Math.sin(bestAngle) * 2.8;
      if (jeo.stuckTimer > 0.22) {
        this.jeoEscapeAngle = bestAngle;
        this.jeoEscapeTimer = 0.44;
        jeo.stuckTimer = 0;
      }
    }

    for (const obs of HOUSE_OBSTACLES) {
      if (obs.walkOver) continue;
      const { dx: odx, dy: ody, dist: od } = obstacleRepulsion(jeo.x, jeo.y, obs);
      if (od > 0.01 && od < 48) {
        const push = ((48 - od) / 48) * 2.45;
        steerX += (odx / od) * push;
        steerY += (ody / od) * push;
      }
    }
    const { rx, ry } = wallRepulsion(jeo.x, jeo.y, this.doors, false, 'girls');
    steerX += rx * 0.85;
    steerY += ry * 0.85;

    const mag = Math.hypot(steerX, steerY) || 1;
    const smooth = 1 - Math.exp(-turnResponsiveness * dt);
    jeo.vx += ((steerX / mag) * speed - jeo.vx) * smooth;
    jeo.vy += ((steerY / mag) * speed - jeo.vy) * smooth;
    jeo.x += jeo.vx * dt;
    jeo.y += jeo.vy * dt;
    resolveWorldAndObstacles(jeo, this.doors, false, undefined, 'girls');

    if (Math.hypot(jeo.x - jeo.lastProgressX, jeo.y - jeo.lastProgressY) > 10) {
      jeo.lastProgressX = jeo.x;
      jeo.lastProgressY = jeo.y;
      jeo.stuckTimer = 0;
    } else {
      jeo.stuckTimer += dt;
    }
  }

  private getJeoCompanionSeat(spot: ActivitySpot): {
    x: number;
    y: number;
    exitX: number;
    exitY: number;
    ignoreObs?: string;
    facing?: Direction;
  } {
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
        return {
          x: 254,
          y: 2030,
          exitX: 212,
          exitY: 2026,
          ignoreObs: 'den-chair-ne',
          facing: 'left',
        };
      case 'spot-den-chair-ne':
        return {
          x: 116,
          y: 2030,
          exitX: 158,
          exitY: 2026,
          ignoreObs: 'den-chair-nw',
          facing: 'right',
        };
      case 'spot-dining-top-l':
        return { x: 585, y: 1718, exitX: 572, exitY: 1682, ignoreObs: 'dining-table' };
      case 'spot-dining-top-r':
        return { x: 462, y: 1792, exitX: 416, exitY: 1746, ignoreObs: 'dining-table' };
      case 'spot-dining-bot-l':
        return { x: 653, y: 1832, exitX: 696, exitY: 1852, ignoreObs: 'dining-table' };
      case 'spot-dining-bot-r':
        return { x: 571, y: 1881, exitX: 582, exitY: 1932, ignoreObs: 'dining-table' };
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
    if (spot) {
      const seat = this.getJeoCompanionSeat(spot);
      this.jeo.x = seat.exitX;
      this.jeo.y = seat.exitY;
    }
    this.jeo.isSeated = false;
    this.jeo.isEating = false;
    this.jeo.sitTimer = 0;
    this.jeoSofaSpotId = null;
    resolveWorldAndObstacles(this.jeo, this.doors, false, undefined, 'girls');
  }

  private updateJeoGehleeSequence(dt: number): boolean {
    if (this.jeoGehleeHugPhase === 'none' || this.jeoGehleeHugPhase === 'done') {
      return false;
    }
    const jeo = this.jeo;
    const gehlee = this.housemates.find((h) => h.profile.id === 'gehlee');
    if (!gehlee) {
      this.jeoGehleeHugPhase = 'done';
      jeo.isHuggingGehlee = false;
      jeo.hideMop = false;
      jeo.droppedMopPos = null;
      return false;
    }

    jeo.state = 'MOPPING';
    jeo.stateTimer = 0;
    jeo.attackHitDone = true;
    jeo.isSprinting = false;
    jeo.foreverFrowning = false;
    this.standUpJeo();

    if (this.jeoGehleeHugPhase === 'approach') {
      this.jeoApproachTimer += dt;
      const gehleeInGirlsRoom = pointInBox(gehlee.x, gehlee.y, ROOM_ZONES.girls);
      const gehleeBlocked = gehleeInGirlsRoom || gehlee.inPrivateRoom !== null;
      const waitingOnRonnie = Boolean(gehlee.huggingNow && this.player.hugTargetId === 'gehlee');
      const offsetX = waitingOnRonnie ? -42 : -19;
      const tx = gehleeBlocked ? 742 : gehlee.x + offsetX;
      const ty = gehleeBlocked ? 1040 : gehlee.y;
      const distHug = Math.hypot(tx - jeo.x, ty - jeo.y);

      if (!waitingOnRonnie && (distHug <= 44 || this.jeoApproachTimer >= 1.1)) {
        if (gehleeBlocked) {
          // Bring Gehlee right outside the doorway so the hug animation is clearly visible
          gehlee.inPrivateRoom = null;
          gehlee.x = 761;
          gehlee.y = 1040;
        }
        gehlee.isSeated = false;
        gehlee.isLying = false;
        gehlee.inBed = false;
        gehlee.isSleeping = false;
        gehlee.isDancing = false;
        gehlee.isFoldingClothes = false;
        gehlee.isCooking = false;
        gehlee.isEating = false;
        gehlee.isWashingDishes = false;
        gehlee.isDoingLaundry = false;
        gehlee.isLiftingDumbbell = false;
        gehlee.onTreadmill = false;
        gehlee.vx = 0;
        gehlee.vy = 0;
        jeo.x = gehlee.x - 19;
        jeo.y = gehlee.y;
        jeo.vx = 0;
        jeo.vy = 0;
        jeo.direction = 'right';
        gehlee.direction = 'left';
        jeo.isHuggingGehlee = true;
        jeo.hideMop = true;
        jeo.droppedMopPos = { x: jeo.x - 24, y: jeo.y + 8 };
        gehlee.isHuggingJeo = true;
        this.jeoGehleeHugPhase = 'hugging';
        this.jeoGehleeHugTimer = 18.5;
        this.jeoGehleeLineIdx = 0;
        this.jeoGehleeHeartTimer = 0.8;
        this.jeoApproachTimer = 0;
        // Immediately show line 0 right as the embrace begins
        const firstLine = JEO_GEHLEE_HUG_SCRIPT[0];
        if (firstLine) {
          if (firstLine.speaker === 'jeo') {
            jeo.bubble = { text: firstLine.text, ttl: 2.25, maxTtl: 2.25, tone: 'love' };
            gehlee.bubble = null;
          } else {
            gehlee.bubble = { text: firstLine.text, ttl: 2.25, maxTtl: 2.25, tone: 'love' };
            jeo.bubble = null;
          }
        }
        this.spawnHugBurst((jeo.x + gehlee.x) / 2, jeo.y - 30);
        return true;
      }

      if (distHug > 8) {
        const wp = findNextNavWaypoint(jeo.x, jeo.y, tx, ty, this.doors, false, undefined, 'girls');
        const gx = wp.x - jeo.x;
        const gy = wp.y - jeo.y;
        const gd = Math.hypot(gx, gy) || 1;
        const spd = distHug > 160 ? 360 : 240;
        jeo.vx = (gx / gd) * spd;
        jeo.vy = (gy / gd) * spd;
        jeo.x += jeo.vx * dt;
        jeo.y += jeo.vy * dt;
        resolveWorldAndObstacles(jeo, this.doors, false, undefined, 'girls');
        jeo.direction = directionFromVec(jeo.vx, jeo.vy, jeo.direction);
        jeo.animTime += dt * 1.45;
      } else {
        jeo.vx = 0;
        jeo.vy = 0;
        jeo.direction = 'right';
      }
      return true;
    }

    if (this.jeoGehleeHugPhase === 'hugging') {
      jeo.x = gehlee.x - 19;
      jeo.y = gehlee.y;
      jeo.vx = 0;
      jeo.vy = 0;
      jeo.direction = 'right';
      gehlee.direction = 'left';
      jeo.isHuggingGehlee = true;
      jeo.hideMop = true;
      gehlee.isHuggingJeo = true;
      gehlee.vx = 0;
      gehlee.vy = 0;
      this.jeoGehleeHugTimer -= dt;
      this.jeoGehleeHeartTimer -= dt;
      if (this.jeoGehleeHeartTimer <= 0) {
        this.jeoGehleeHeartTimer = 1.1;
        this.particles.push({
          kind: 'heart',
          x: (jeo.x + gehlee.x) / 2 + (Math.random() - 0.5) * 14,
          y: jeo.y - 42,
          vx: (Math.random() - 0.5) * 14,
          vy: -24 - Math.random() * 14,
          size: 11,
          color: '#F43F5E',
          alpha: 1,
          life: 0,
          maxLife: 1.4,
          rotation: 0,
          vRot: 0,
        });
      }
      const elapsed = clamp(18.5 - this.jeoGehleeHugTimer, 0, 18.5);
      const lineStep = 18.5 / JEO_GEHLEE_HUG_SCRIPT.length;
      const lineIdx = Math.min(JEO_GEHLEE_HUG_SCRIPT.length - 1, Math.floor(elapsed / lineStep));
      if (lineIdx > this.jeoGehleeLineIdx) {
        this.jeoGehleeLineIdx = lineIdx;
        const entry = JEO_GEHLEE_HUG_SCRIPT[lineIdx];
        if (entry.speaker === 'jeo') {
          jeo.bubble = { text: entry.text, ttl: 2.25, maxTtl: 2.25, tone: 'love' };
          gehlee.bubble = null;
        } else {
          gehlee.bubble = { text: entry.text, ttl: 2.25, maxTtl: 2.25, tone: 'love' };
          jeo.bubble = null;
        }
      }
      if (this.jeoGehleeHugTimer <= 0) {
        this.jeoGehleeHugPhase = 'walk_away';
        this.jeoGehleeHugTimer = 5.4;
        this.jeoGehleeLineIdx = -1;
        jeo.isHuggingGehlee = false;
        if (!jeo.mopStolen) {
          jeo.hideMop = false;
          jeo.droppedMopPos = null;
        } else {
          jeo.hideMop = true;
        }
        gehlee.isHuggingJeo = false;
        // Have Gehlee gently step a short distance away
        gehlee.activity = 'wander';
        gehlee.activityPhase = 'moving';
        gehlee.activitySpotId = null;
        gehlee.activityTarget = { x: Math.min(WALL_RIGHT - 60, gehlee.x + 92), y: gehlee.y + 12 };
      }
      return true;
    }

    if (this.jeoGehleeHugPhase === 'walk_away') {
      jeo.vx = 0;
      jeo.vy = 0;
      this.jeoGehleeHugTimer -= dt;
      const elapsed = clamp(5.4 - this.jeoGehleeHugTimer, 0, 5.4);
      if (elapsed >= 0.45 && this.jeoGehleeLineIdx < 0) {
        this.jeoGehleeLineIdx = 0;
        jeo.bubble = {
          text: JEO_GEHLEE_POST_HUG_LINES[0].text,
          ttl: 2.5,
          maxTtl: 2.5,
          tone: 'love',
        };
      } else if (elapsed >= 2.95 && this.jeoGehleeLineIdx < 1) {
        this.jeoGehleeLineIdx = 1;
        gehlee.bubble = {
          text: JEO_GEHLEE_POST_HUG_LINES[1].text,
          ttl: 2.4,
          maxTtl: 2.4,
          tone: 'love',
        };
      }
      if (this.jeoGehleeHugTimer <= 0) {
        this.jeoGehleeHugPhase = 'done';
        this.jeoSprainCooldown = 2.0;
        if (jeo.mopStolen) {
          jeo.bubble = {
            text: 'HA?! ASAN YUNG MOP KO?!',
            ttl: 2.4,
            maxTtl: 2.4,
            tone: 'danger',
          };
        }
      }
      return true;
    }

    return false;
  }

  public summonShea(): boolean {
    if (this.phase !== 'PLAYING' || this.playerRole === 'jeo') return false;
    if (this.summonSheaCharges <= 0 || this.jeoSheaPhase === 'active') return false;

    const sheaProfileBase = SHOP_HOUSEMATE_PROFILES.find((p) => p.id === 'shea');
    if (!sheaProfileBase) return false;

    const equippedSkins = this.callbacks.getEquippedSkins?.() ?? {};
    const jeo = this.jeo;
    this.summonSheaCharges = Math.max(0, this.summonSheaCharges - 1);
    this.standUpJeo();
    jeo.state = 'MOPPING';
    jeo.stateTimer = 0;
    jeo.attackHitDone = true;
    jeo.isSprinting = false;
    jeo.isHuggingGehlee = false;
    jeo.vx = 0;
    jeo.vy = 0;

    let shea = this.housemates.find((h) => h.profile.id === 'shea');
    const distGap = 112;
    const placeRight = jeo.x + distGap <= WALL_RIGHT - 42;
    const targetSheaX = clamp(
      placeRight ? jeo.x + distGap : jeo.x - distGap,
      WALL_LEFT + 36,
      WALL_RIGHT - 36,
    );
    const targetSheaY = clamp(jeo.y, WALL_TOP + 36, WALL_BOTTOM - 36);
    if (!shea) {
      const profile = applyEquippedSkinToProfile(sheaProfileBase, equippedSkins);
      const sx = targetSheaX;
      const sy = targetSheaY;
      shea = {
        index: this.housemates.length,
        profile,
        isNpc: true,
        x: sx,
        y: sy,
        vx: 0,
        vy: 0,
        radius: HOUSEMATE_RADIUS,
        direction: 'left',
        dirHoldTimer: 0,
        animTime: 0,
        isRunning: false,
        isScared: false,
        hugged: false,
        hugOrder: 0,
        hugPopTimer: 0,
        huggingNow: false,
        isBothered: false,
        hadBeenBothered: false,
        inHugRange: false,
        wanderAngle: 0,
        wanderTimer: 99,
        jukePhase: 0,
        bubbleCooldown: 99,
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
        isFoldingClothes: false,
        isDancing: false,
        isHuggingJeo: false,
        needsDishWash: false,
        isLiftingDumbbell: false,
        onTreadmill: false,
        inSauna: false,
        inPrivateRoom: null,
        steamCooldown: 0.3,
        stuckTimer: 0,
        lastProgressX: sx,
        lastProgressY: sy,
      };
      this.housemates.push(shea);
      this.jeoSheaSpawnedId = 'shea';
    } else {
      shea.x = targetSheaX;
      shea.y = targetSheaY;
      shea.inPrivateRoom = null;
      shea.isSeated = false;
      shea.isLying = false;
      shea.inBed = false;
      shea.isSleeping = false;
      shea.isCooking = false;
      shea.isEating = false;
      shea.isWashingDishes = false;
      shea.isDoingLaundry = false;
      shea.isLiftingDumbbell = false;
      shea.onTreadmill = false;
      this.jeoSheaSpawnedId = null;
    }

    resolveWorldAndObstacles(shea, this.doors, false, undefined, 'boys');
    shea.vx = 0;
    shea.vy = 0;
    shea.direction = jeo.x <= shea.x ? 'left' : 'right';
    jeo.direction = shea.x >= jeo.x ? 'right' : 'left';

    this.jeoSheaPhase = 'active';
    this.jeoSheaTimer = 30;
    this.jeoSheaLineIdx = 0;

    const first = JEO_SHEA_CONVO_SCRIPT[0];
    shea.bubble = { text: first.text, ttl: 3.4, maxTtl: 3.4, tone: 'neutral' };
    jeo.bubble = null;
    this.player.bubble = {
      text: 'Shea summoned! 30s distract!',
      ttl: 2.2,
      maxTtl: 2.2,
      tone: 'boost',
    };
    sound.playPickup();
    this.callbacks.onSummonShea?.();
    this.emitHud(true);
    return true;
  }

  private updateJeoSheaSequence(dt: number): boolean {
    if (this.jeoSheaPhase !== 'active') return false;
    const jeo = this.jeo;
    const shea = this.housemates.find((h) => h.profile.id === 'shea');
    if (!shea) {
      this.jeoSheaPhase = 'done';
      this.jeoSheaTimer = 0;
      return false;
    }

    this.standUpJeo();
    jeo.state = 'MOPPING';
    jeo.stateTimer = 0;
    jeo.attackHitDone = true;
    jeo.isSprinting = false;
    jeo.vx = 0;
    jeo.vy = 0;
    // Keep a respectful personal-space gap between Jeo and Shea (no crowding, no heart effects)
    const gapNow = Math.hypot(shea.x - jeo.x, shea.y - jeo.y);
    if (gapNow < 98) {
      const sign = shea.x >= jeo.x ? 1 : -1;
      const desiredX = clamp(jeo.x + sign * 112, WALL_LEFT + 36, WALL_RIGHT - 36);
      shea.x = desiredX;
      resolveWorldAndObstacles(shea, this.doors, false, undefined, 'boys');
    }

    jeo.direction = shea.x >= jeo.x ? 'right' : 'left';
    shea.vx = 0;
    shea.vy = 0;
    shea.direction = jeo.x <= shea.x ? 'left' : 'right';

    this.jeoSheaTimer -= dt;

    const totalSec = 30;
    const elapsed = clamp(totalSec - this.jeoSheaTimer, 0, totalSec);
    const step = totalSec / JEO_SHEA_CONVO_SCRIPT.length;
    const idx = Math.min(JEO_SHEA_CONVO_SCRIPT.length - 1, Math.floor(elapsed / step));
    if (idx > this.jeoSheaLineIdx) {
      this.jeoSheaLineIdx = idx;
      const line = JEO_SHEA_CONVO_SCRIPT[idx];
      const lineTtl = Math.max(2.0, step - 0.15);
      if (line.speaker === 'shea') {
        shea.bubble = { text: line.text, ttl: lineTtl, maxTtl: lineTtl, tone: 'neutral' };
        jeo.bubble = null;
      } else {
        jeo.bubble = { text: line.text, ttl: lineTtl, maxTtl: lineTtl, tone: 'neutral' };
        shea.bubble = null;
      }
    }

    if (this.jeoSheaTimer <= 0) {
      this.jeoSheaPhase = 'done';
      this.jeoSheaTimer = 0;
      if (this.jeoSheaSpawnedId === 'shea') {
        this.housemates = this.housemates.filter((h) => h.profile.id !== 'shea');
        this.jeoSheaSpawnedId = null;
      }
      jeo.bubble = {
        text: 'Teka... asan na si Ronnie?!',
        ttl: 2.0,
        maxTtl: 2.0,
        tone: 'alert',
      };
      this.emitHud(true);
    }
    return true;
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

    jeo.foreverFrowning = this.jeoReclaimedProtective;
    if (gehleeHugged && !this.jeoReclaimedProtective && jeo.state !== 'MOPPING') {
      jeo.state = 'MOPPING';
      jeo.stateTimer = 0;
      jeo.attackHitDone = true;
      jeo.isSprinting = false;
    }
    jeo.bubble = tickBubble(jeo.bubble, dt);
    jeo.bubbleCooldown = Math.max(0, jeo.bubbleCooldown - dt);
    jeo.mopPhase += dt;
    this.jeoNextSeatBreak = Math.max(0, this.jeoNextSeatBreak - dt);
    this.jeoNextDiningBreak = Math.max(0, this.jeoNextDiningBreak - dt);
    this.jeoSprainCooldown = Math.max(0, this.jeoSprainCooldown - dt);

    // Tick stun timer & knockback when hit by Ronnie's stolen mop
    if (jeo.mopStolen) {
      jeo.hideMop = true;
    }
    const jkvx = jeo.knockVx ?? 0;
    const jkvy = jeo.knockVy ?? 0;
    if (Math.hypot(jkvx, jkvy) > 8 && !jeo.isHuggingGehlee) {
      jeo.x += jkvx * dt;
      jeo.y += jkvy * dt;
      const decay = Math.exp(-9.5 * dt);
      jeo.knockVx = jkvx * decay;
      jeo.knockVy = jkvy * decay;
      resolveWorldAndObstacles(jeo, this.doors, false, undefined, 'girls');
    } else {
      jeo.knockVx = 0;
      jeo.knockVy = 0;
    }
    if ((jeo.stunTimer ?? 0) > 0) {
      jeo.stunTimer = Math.max(0, (jeo.stunTimer ?? 0) - dt);
      if (!jeo.isHuggingGehlee) {
        jeo.vx = 0;
        jeo.vy = 0;
        return;
      }
    }

    // Sprain timer recovery (pick mop back up after gag, unless stolen by Ronnie)
    if ((jeo.sprainTimer ?? 0) > 0) {
      jeo.sprainTimer = Math.max(0, (jeo.sprainTimer ?? 0) - dt);
      jeo.vx *= 0.78;
      jeo.vy *= 0.78;
      if ((jeo.sprainTimer ?? 0) <= 0) {
        if (!jeo.mopStolen) {
          jeo.hideMop = false;
          jeo.droppedMopPos = null;
        }
      }
      return;
    }

    // Post-hug Gehlee + Jeo 30s heart-to-heart conversation & walk-away exchange
    if (this.updateJeoGehleeSequence(dt)) {
      return;
    }

    // Summon Shea 30s distraction conversation (ignores player & dropped mop!)
    if (this.updateJeoSheaSequence(dt)) {
      return;
    }

    // Race to pick up dropped mop if Ronnie dropped it after hugging someone!
    if (jeo.mopStolen && jeo.droppedMopPos && !jeo.isHuggingGehlee) {
      this.standUpJeo();
      const dm = jeo.droppedMopPos;
      const distMop = Math.hypot(dm.x - jeo.x, dm.y - jeo.y);
      if (distMop <= 34 && this.mopDropGraceTimer <= 0) {
        jeo.mopStolen = false;
        jeo.hideMop = false;
        jeo.droppedMopPos = null;
        this.jeoReclaimedProtective = true;
        jeo.foreverFrowning = true;
        jeo.state = 'GUARDING';
        jeo.stateTimer = 0;
        jeo.isSprinting = true;
        jeo.bubble = {
          text: 'NAKUHA KO ULI MOP KO! LAGOT KA!! 😈🧹',
          ttl: 2.3,
          maxTtl: 2.3,
          tone: 'danger',
        };
        jeo.bubbleCooldown = 2.6;
        p.bubble = {
          text: 'HALA NAKUHA NYA ULI!! 😱',
          ttl: 1.8,
          maxTtl: 1.8,
          tone: 'danger',
        };
        this.spawnHugBurst(jeo.x, jeo.y - 18);
        sound.playJeoAlert();
        return;
      }

      const spd = JEO_SPRINT_SPEED * 1.2 * cfg.jeoSpeedMult;
      jeo.isSprinting = true;
      this.steerJeoWithAvoidance(dm.x, dm.y, spd, dt, 15);
      jeo.direction = directionFromVec(jeo.vx, jeo.vy, jeo.direction);
      jeo.animTime += dt * 2.15;
      if (Math.random() < 0.42) {
        this.spawnDust(jeo.x, jeo.y, 1);
      }
      return;
    }

    const dxP = p.x - jeo.x;
    const dyP = p.y - jeo.y;
    const distToPlayer = Math.hypot(dxP, dyP);
    const distPlayerToGehlee = gehlee ? Math.hypot(p.x - gehlee.x, p.y - gehlee.y) : Infinity;

    // Random post-hug sprain gag whenever Gehlee walks near Jeo again (only if Jeo holds his mop!)
    if (
      gehlee &&
      this.jeoGehleeHugPhase === 'done' &&
      this.jeoSprainCooldown <= 0 &&
      !jeo.mopStolen &&
      !jeo.hideMop &&
      !jeo.droppedMopPos &&
      !p.hasMop &&
      Math.hypot(jeo.x - gehlee.x, jeo.y - gehlee.y) < 88 &&
      gehlee.inPrivateRoom === null
    ) {
      if (Math.random() < 0.48) {
        jeo.sprainTimer = 3.2;
        jeo.hideMop = true;
        jeo.droppedMopPos = jeo.mopStolen
          ? null
          : {
              x: jeo.x + (jeo.direction === 'left' ? -24 : 24),
              y: jeo.y + 8,
            };
        jeo.bubble = {
          text: 'ARAY NA SPRAIN AKO!',
          ttl: 2.8,
          maxTtl: 2.8,
          tone: 'danger',
        };
        jeo.bubbleCooldown = 4.0;
        this.shakeTimer = 0.14;
        this.shakeMagnitude = 3.2;
        sound.playBonk(false);
        this.jeoSprainCooldown = 9.5;
        return;
      }
      this.jeoSprainCooldown = 2.2;
    }

    const guardRadius = JEO_GUARD_GEHLEE_RADIUS * cfg.jeoGuardRadiusMult;
    const aggroMaxGehleeDist = JEO_AGGRO_MAX_GEHLEE_DIST * cfg.jeoGuardRadiusMult;

    // Normally Jeo stops harassing Ronnie after Gehlee is hugged, UNLESS Jeo reclaimed his stolen mop!
    const shouldProtect =
      p.invisibleTimer <= 0 &&
      (this.jeoReclaimedProtective
        ? distToPlayer <= 290 * cfg.jeoGuardRadiusMult ||
          distPlayerToGehlee <= guardRadius + 40 ||
          (jeo.state !== 'MOPPING' && distToPlayer <= 350 * cfg.jeoGuardRadiusMult)
        : !gehleeHugged &&
          gehleeOutside &&
          (distPlayerToGehlee <= guardRadius ||
            Boolean(gehlee?.isScared) ||
            (jeo.state !== 'MOPPING' &&
              (distPlayerToGehlee <= aggroMaxGehleeDist || distToPlayer <= 260 * cfg.jeoGuardRadiusMult))));

    if (!shouldProtect && (jeo.state === 'GUARDING' || jeo.state === 'WINDUP')) {
      jeo.state = 'MOPPING';
      jeo.stateTimer = 0;
      jeo.isSprinting = false;
    }

    if (shouldProtect || jeo.state !== 'MOPPING' || (!gehleeOutside && !gehleeHugged)) {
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
          if ((p.shieldCharges ?? 0) > 0) {
            p.shieldCharges = Math.max(0, (p.shieldCharges ?? 0) - 1);
            p.bubble = {
              text:
                p.shieldCharges > 0
                  ? `Shield Blocked! (${p.shieldCharges} left) 🛡️`
                  : 'Shield Shattered! Safe! ✨',
              ttl: 1.5,
              maxTtl: 1.5,
              tone: 'boost',
            };
            jeo.bubble = {
              text: 'May shield pala?!',
              ttl: 1.2,
              maxTtl: 1.2,
              tone: 'alert',
            };
            sound.playPickup();
            this.shakeTimer = 0.12;
            this.shakeMagnitude = 3.5;
            this.spawnBonkBurst(p.x, p.y - 24);
            this.emitHud(true);
          } else {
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
          }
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
      jeo.attackKind = jeo.mopStolen ? 'punch' : Math.random() < 0.56 ? 'mop' : 'punch';
      jeo.attackAngle = Math.atan2(dyP, dxP);
      jeo.bubble = {
        text: jeo.attackKind === 'mop' ? 'Hampas ng mop!' : 'Suntok ka!',
        ttl: 0.9,
        maxTtl: 0.9,
        tone: 'danger',
      };
      return;
    }

    // Mutual sitting & dining for Jeo & Gehlee:
    // Case A: Gehlee is seated / eating -> Jeo sits right beside her (and eats together at Dining!)
    // Case B: Jeo takes a seat break -> Gehlee notices and heads to sit too
    const gehleeCanSitTogether = Boolean(
      gehlee && gehlee.inPrivateRoom === null && !gehleeInGirlsRoom,
    );
    if (jeo.state === 'MOPPING' && gehleeCanSitTogether && gehlee) {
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
          jeo.isEating = gehleeSpot.kind === 'dining';
          jeo.direction = seat.facing ?? gehlee.direction;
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
          jeo.direction = seat.facing ?? nearestSofa.facing;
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
      this.steerJeoWithAvoidance(chaseX, chaseY, targetSpeed, dt, 11);
      jeo.direction = directionFromVec(jeo.vx, jeo.vy, jeo.direction);
      jeo.animTime += dt * (jeo.isSprinting ? 2.0 : 1.45);
      if (jeo.isSprinting && Math.random() < 0.25) {
        this.spawnDust(jeo.x, jeo.y, 1);
      }
      return;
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

      if (gehlee && (this.jeoGehleeHugPhase === 'done' || !gehlee.hugged)) {
        // Keep Jeo sticking close beside Gehlee (also permanently after hug!)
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
      if (!jeo.mopStolen && jeo.cleanSparkleTimer <= 0) {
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
      jeo.animTime += dt * (jeo.isSprinting ? 1.85 : 0.85);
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
          const activeDur = getDifficultyDurationSec(this.difficulty, this.playerRole);
          this.timeLeft = Math.min(activeDur + 30, this.timeLeft + CLOCK_BONUS_TIME);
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
        const activeDur = getDifficultyDurationSec(this.difficulty, this.playerRole);
        this.timeLeft = Math.min(activeDur + 15, this.timeLeft + TURBO_BONUS_TIME);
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
      kuyaEvent: this.kuyaEvent,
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
    const isDefenderMode = this.playerRole === 'jeo';
    const canHugNow = isDefenderMode
      ? this.jeoAttackCooldown <= 0 &&
        Math.hypot(this.player.x - this.jeo.x, this.player.y - this.jeo.y) <= JEO_STRIKE_RANGE + 32
      : targets.some((h) => !h.hugged && h.inHugRange && h.inPrivateRoom === null);
    const roundedTime = Math.ceil(this.timeLeft * 10) / 10;
    const activeStamina = isDefenderMode ? this.jeoStamina : this.player.stamina;
    const activeExhausted = isDefenderMode ? this.jeoStaminaExhausted : this.player.staminaExhausted;
    const roundedStamina = Math.round(activeStamina / 5) * 5;
    const turboActive = !isDefenderMode && this.player.turboTimer > 0;
    const calmTimer = isDefenderMode ? 0 : Math.ceil(this.player.calmTimer * 10) / 10;
    const invisibleTimer = isDefenderMode ? 0 : Math.ceil(this.player.invisibleTimer * 10) / 10;
    const timeFreezeTimer = Math.ceil(this.timeFreezeTimer * 10) / 10;
    const stunned = !isDefenderMode && this.player.stunTimer > 0;
    const jeoAlert =
      !isDefenderMode &&
      (this.jeo.state === 'GUARDING' || this.jeo.state === 'WINDUP' || this.jeo.state === 'STRIKING');
    const currentRoom = isDefenderMode
      ? getCurrentRoomLabel(this.jeo.x, this.jeo.y)
      : getCurrentRoomLabel(this.player.x, this.player.y);
    const roundCoins = isDefenderMode
      ? Math.max(0, this.hugCoins)
      : Math.max(0, this.hugCoins - this.jeoPenaltyCoins);
    const jeoActionCooldown = Math.ceil(this.jeoAttackCooldown * 10) / 10;
    const hasStolenMop = !isDefenderMode && Boolean(this.player.hasMop);
    const shieldCharges = !isDefenderMode ? (this.player.shieldCharges ?? 0) : 0;
    const mopAttackCooldown = Math.ceil(this.playerMopCooldown * 10) / 10;
    const canPickUpMop = this.canStealDroppedMop(78);
    const summonSheaCharges = !isDefenderMode ? this.summonSheaCharges : 0;
    const sheaDistractTimer = this.jeoSheaPhase === 'active' ? Math.max(0, Math.ceil(this.jeoSheaTimer)) : 0;
    const activeEmote = isDefenderMode ? (this.jeo.emoteKind ?? null) : (this.player.emoteKind ?? null);
    const kuyaEventKey = this.kuyaEvent
      ? `${this.kuyaEvent.kind}:${this.kuyaEvent.phase}:${Math.ceil(this.kuyaEvent.timer)}:${this.kuyaEvent.frozenMovingViolated ? 1 : 0}`
      : '';

    const key = [
      this.phase,
      this.difficulty,
      this.playerRole,
      this.huggedCount,
      deployedIds.join(','),
      huggedIds.join(','),
      roundedTime.toFixed(1),
      roundedStamina,
      activeExhausted ? 1 : 0,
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
      jeoActionCooldown.toFixed(1),
      hasStolenMop ? 1 : 0,
      shieldCharges,
      mopAttackCooldown.toFixed(1),
      canPickUpMop ? 1 : 0,
      summonSheaCharges,
      sheaDistractTimer,
      kuyaEventKey,
      activeEmote ?? '',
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
      durationSec: getDifficultyDurationSec(this.difficulty, this.playerRole),
      stamina: activeStamina,
      staminaExhausted: activeExhausted,
      turboActive,
      calmTimer,
      invisibleTimer,
      timeFreezeTimer,
      stunned,
      jeoAlert,
      canHugNow,
      comboCount: isDefenderMode ? 0 : this.comboCount,
      comboBanner: isDefenderMode ? null : this.comboBanner,
      currentRoom,
      roundCoins,
      jeoHits: this.jeoHits,
      role: this.playerRole,
      jeoActionCooldown,
      hasStolenMop,
      shieldCharges,
      mopAttackCooldown,
      canPickUpMop,
      summonSheaCharges,
      sheaDistractTimer,
      kuyaEvent: this.kuyaEvent ? { ...this.kuyaEvent } : null,
      activeEmote,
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
