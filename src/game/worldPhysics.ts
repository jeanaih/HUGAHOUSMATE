import {
  ACTIVITY_SPOTS,
  HOUSE_OBSTACLES,
  HOUSE_WALLS,
  INITIAL_DOORS,
  ROOM_ZONES,
  WALL_BOTTOM,
  WALL_LEFT,
  WALL_RIGHT,
  WALL_TOP,
} from './config';
import type { ActivitySpot, Direction, DoorEntity, HouseActivityKind } from './types';

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function pointInBox(
  x: number,
  y: number,
  box: { x: number; y: number; w: number; h: number },
): boolean {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}

export function getPrivateZoneAt(
  x: number,
  y: number,
): 'cr1' | 'cr2' | 'confession' | 'activity' | null {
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

export function getCurrentRoomLabel(x: number, y: number): string {
  const priv = getPrivateZoneAt(x, y);
  if (priv === 'activity') return 'Activity Area';
  if (priv === 'confession') return 'Confession Room';
  if (priv === 'cr1') return 'Bath 1 (CR)';
  if (priv === 'cr2') return 'Bath 2 (CR)';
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

export function directionFromVec(vx: number, vy: number, fallback: Direction): Direction {
  const speed = Math.hypot(vx, vy);
  if (speed < 14) return fallback;
  const ax = Math.abs(vx);
  const ay = Math.abs(vy);
  const horiz = fallback === 'left' || fallback === 'right';
  if (horiz) {
    if (ay > ax * 1.48 && ay > 22) return vy < 0 ? 'back' : 'front';
    if (ax > 16) return vx < 0 ? 'left' : 'right';
    return fallback;
  }
  if (ax > ay * 1.48 && ax > 22) return vx < 0 ? 'left' : 'right';
  if (ay > 16) {
    if (fallback === 'front' && vy < -20) return 'back';
    if (fallback === 'back' && vy > 20) return 'front';
    return fallback;
  }
  return fallback;
}

export function resolveCircleVsBox(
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

export function resolveCircleVsOrientedBox(
  entity: { x: number; y: number; radius: number },
  box: { x: number; y: number; w: number; h: number },
  rotation = 0,
): boolean {
  if (!rotation) return resolveCircleVsBox(entity, box);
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

export function resolveWorldAndObstacles(
  entity: { x: number; y: number; radius: number },
  doors: DoorEntity[],
  ignoreObstacleId?: string,
  forbiddenRoom: 'boys' | 'girls' | null = null,
): DoorEntity | null {
  let hitLockedDoor: DoorEntity | null = null;
  const r = entity.radius;

  entity.x = clamp(entity.x, WALL_LEFT + r, WALL_RIGHT - r);
  entity.y = clamp(entity.y, WALL_TOP + r, WALL_BOTTOM - r);

  for (let pass = 0; pass < 2; pass++) {
    for (const wall of HOUSE_WALLS) {
      resolveCircleVsBox(entity, wall);
    }

    for (const door of doors) {
      const blockedByRoom =
        (forbiddenRoom === 'boys' && door.id === 'door-boys') ||
        (forbiddenRoom === 'girls' && door.id === 'door-girls');
      if (!door.lockedForPlayer && !blockedByRoom) continue;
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

  entity.x = clamp(entity.x, WALL_LEFT + r, WALL_RIGHT - r);
  entity.y = clamp(entity.y, WALL_TOP + r, WALL_BOTTOM - r);
  return hitLockedDoor;
}

export function createMultiplayerDoors(
  mode: 'tambay' | 'classic' | 'tag' | 'pasa_picha' | 'dowee_donut' | 'arm_wrestling' | 'bangka_race',
  activityEventUnlocked: boolean,
): DoorEntity[] {
  return INITIAL_DOORS.map((door) => {
    let lockedForPlayer = door.lockedForPlayer;
    if (mode === 'tambay') {
      if (door.id === 'door-cr1' || door.id === 'door-cr2' || door.id === 'door-confession') {
        lockedForPlayer = false;
      } else if (door.id === 'door-activity') {
        lockedForPlayer = !activityEventUnlocked;
      }
    } else if (mode === 'tag') {
      if (door.id === 'door-cr1' || door.id === 'door-cr2') {
        lockedForPlayer = false;
      }
    }
    return { ...door, lockedForPlayer, openAmount: 0, blockedToastCooldown: 0 };
  });
}

const INTERACTIVE_KINDS = new Set<HouseActivityKind>([
  'bed',
  'sofa',
  'lounge',
  'dining',
  'treadmill',
  'dumbbell',
  'cook',
  'wash',
  'laundry',
  'sauna',
]);

export function getActionLabelForActivity(kind: HouseActivityKind): string {
  switch (kind) {
    case 'bed':
      return 'Sleep';
    case 'sofa':
      return 'Sit';
    case 'lounge':
      return 'Lie Down';
    case 'dining':
      return 'Dine';
    case 'treadmill':
      return 'Treadmill';
    case 'dumbbell':
      return 'Lift Weights';
    case 'cook':
      return 'Cook';
    case 'wash':
      return 'Wash Dishes';
    case 'laundry':
      return 'Laundry';
    case 'sauna':
      return 'Sauna Chill';
    default:
      return 'Use';
  }
}

export function findNearestInteractiveSpot(
  x: number,
  y: number,
  maxDist = 66,
): { spot: ActivitySpot; actionLabel: string } | null {
  let best: ActivitySpot | null = null;
  let bestDist = Infinity;

  for (const spot of ACTIVITY_SPOTS) {
    if (!INTERACTIVE_KINDS.has(spot.kind)) continue;
    const anchorX = spot.exitX ?? spot.x;
    const anchorY = spot.exitY ?? spot.y;
    const d1 = Math.hypot(x - spot.x, y - spot.y);
    const d2 = Math.hypot(x - anchorX, y - anchorY);
    const dist = Math.min(d1, d2);
    if (dist <= maxDist && dist < bestDist) {
      bestDist = dist;
      best = spot;
    }
  }
  if (!best) return null;
  return { spot: best, actionLabel: getActionLabelForActivity(best.kind) };
}

// Connecting thresholds & open corridors between ROOM_ZONES (matches HOUSE_WALLS inner faces)
const CONNECTOR_ZONES: Array<{ x: number; y: number; w: number; h: number }> = [
  { x: 1106, y: 1340, w: 150, h: 162 }, // Laundry / CR2 east passage down into Living
  { x: 430, y: 466, w: 236, h: 30 }, // Storage inner south margin
  { x: 340, y: 946, w: 326, h: 30 }, // Boys' inner south margin
  { x: 340, y: 1418, w: 326, h: 28 }, // Girls' inner south margin
  { x: 340, y: 2016, w: 1170, h: 22 }, // Kitchen / Living / Gym inner south margin up to y=2036 wall
  { x: 660, y: 396, w: 28, h: 78 }, // Storage doorway
  { x: 660, y: 836, w: 28, h: 86 }, // Boys' doorway
  { x: 660, y: 998, w: 28, h: 86 }, // Girls' doorway
  { x: 784, y: 1218, w: 28, h: 82 }, // Bath hall doorway
  { x: 850, y: 1308, w: 72, h: 36 }, // CR1 doorway
  { x: 1002, y: 1308, w: 72, h: 36 }, // CR2 doorway
  { x: 320, y: 1702, w: 28, h: 126 }, // Den / Kitchen dual patio doorway
  { x: 116, y: 1424, w: 72, h: 48 }, // Sauna doorway
  { x: 688, y: 100, w: 94, h: 30 }, // Activity doorway
  { x: 798, y: 122, w: 28, h: 82 }, // Confession doorway
];

export function isInsideWalkableHouseZone(
  x: number,
  y: number,
  opts?: { allowActivity?: boolean; allowConfession?: boolean },
): boolean {
  if (
    pointInBox(x, y, ROOM_ZONES.storage) ||
    pointInBox(x, y, ROOM_ZONES.boys) ||
    pointInBox(x, y, ROOM_ZONES.girls) ||
    pointInBox(x, y, ROOM_ZONES.hallway) ||
    pointInBox(x, y, ROOM_ZONES.bathHall) ||
    pointInBox(x, y, ROOM_ZONES.cr1) ||
    pointInBox(x, y, ROOM_ZONES.cr2) ||
    pointInBox(x, y, ROOM_ZONES.sauna) ||
    pointInBox(x, y, ROOM_ZONES.den) ||
    pointInBox(x, y, ROOM_ZONES.kitchen) ||
    pointInBox(x, y, ROOM_ZONES.living) ||
    pointInBox(x, y, ROOM_ZONES.elevator) ||
    pointInBox(x, y, ROOM_ZONES.gym)
  ) {
    return true;
  }
  for (const z of CONNECTOR_ZONES) {
    if (pointInBox(x, y, z)) return true;
  }
  if (opts?.allowActivity) {
    if (
      pointInBox(x, y, ROOM_ZONES.activityTop) ||
      pointInBox(x, y, ROOM_ZONES.activityMain) ||
      pointInBox(x, y, ROOM_ZONES.activitySouthLeft)
    ) {
      return true;
    }
  }
  if (opts?.allowConfession) {
    if (pointInBox(x, y, ROOM_ZONES.confession) || pointInBox(x, y, ROOM_ZONES.confessionAlcove)) {
      return true;
    }
  }
  return false;
}

export function segmentIntersectsBox(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  box: { x: number; y: number; w: number; h: number },
  pad = 0,
): boolean {
  const minX = box.x - pad;
  const maxX = box.x + box.w + pad;
  const minY = box.y - pad;
  const maxY = box.y + box.h + pad;
  const dx = x2 - x1;
  const dy = y2 - y1;
  let tMin = 0;
  let tMax = 1;

  if (Math.abs(dx) < 1e-6) {
    if (x1 < minX || x1 > maxX) return false;
  } else {
    let t1 = (minX - x1) / dx;
    let t2 = (maxX - x1) / dx;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }

  if (Math.abs(dy) < 1e-6) {
    if (y1 < minY || y1 > maxY) return false;
  } else {
    let t1 = (minY - y1) / dy;
    let t2 = (maxY - y1) / dy;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }
  return true;
}

export function hasLineOfSight(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  doors: DoorEntity[],
  pad = 4,
): boolean {
  for (const wall of HOUSE_WALLS) {
    if (segmentIntersectsBox(x1, y1, x2, y2, wall, pad)) return false;
  }
  for (const door of doors) {
    if (!door.lockedForPlayer) continue;
    if (segmentIntersectsBox(x1, y1, x2, y2, door, pad)) return false;
  }
  return true;
}

