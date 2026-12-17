import type {
  AchievementBadge,
  AchievementTier,
  AchievementTrack,
  ActivitySpot,
  CareerStats,
  DifficultyConfig,
  DifficultyId,
  DoorEntity,
  HousemateProfile,
  HousemateSkin,
  NavNode,
  Obstacle,
  Vec2,
  WallRect,
} from './types';

export const WORLD_WIDTH = 1600;
export const WORLD_HEIGHT = 2160;

// Legacy safe fallback bounds for world clamping
export const WALL_TOP = 120;
export const WALL_BOTTOM = 2106;
export const WALL_LEFT = 50;
export const WALL_RIGHT = 1510;

export const PLAYER_SPAWN: Vec2 = { x: 970, y: 1855 };
export const PLAYER_RADIUS = 19;
export const HOUSEMATE_RADIUS = 18;
export const JEO_RADIUS = 20;

export const DEPLOY_COUNT = 10;

export const PLAYER_WALK_SPEED = 264;
export const PLAYER_RUN_SPEED = 420;
export const PLAYER_TURBO_MULT = 1.24;
export const HUG_RANGE = 50;
export const HUG_LUNGE_SPEED = 110;
export const HUG_DURATION = 0.34;
export const HUG_CATCH_DURATION = 1.05;
export const HUG_COOLDOWN = 0.3;
export const COMBO_WINDOW = 3.6;

export const STAMINA_DRAIN_PER_SEC = 28;
export const STAMINA_REGEN_IDLE = 44;
export const STAMINA_REGEN_WALK = 32;
export const STAMINA_HUG_REFILL = 40;
export const TURBO_DURATION = 5.5;
export const TURBO_BONUS_TIME = 5;

// Jeo guard, sprint & mop tuning
export const JEO_MOP_SPEED = 104;
export const JEO_CHASE_SPEED = 290;
export const JEO_SPRINT_SPEED = 368;
export const JEO_GUARD_GEHLEE_RADIUS = 285;
export const JEO_AGGRO_MAX_GEHLEE_DIST = 410;
export const JEO_STRIKE_RANGE = 74;
export const JEO_WINDUP_SEC = 0.21;
export const JEO_STRIKE_SEC = 0.22;
export const JEO_COOLDOWN_SEC = 0.65;
export const JEO_STUN_SEC = 0.68;

export const PIZZA_CALM_DURATION = 5;
export const DONUT_INVISIBLE_DURATION = 5;
export const TUMBLER_FREEZE_DURATION = 3;
export const CLOCK_BONUS_TIME = 10;

export const COIN_PER_HUG = 5;
export const COIN_GEHLEE_HUG = 20;
export const JEO_HITS_PER_COIN_PENALTY = 3;

// Housemate autonomous activity tuning (strictly 3-5 seconds per activity)
export const ACTIVITY_MIN_SEC = 3.0;
export const ACTIVITY_MAX_SEC = 5.0;

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  chill: {
    id: 'chill',
    label: 'Chill',
    durationSec: 600, // 10:00
    housemateSpeedMult: 0.86,
    fleeRadius: 230,
    coffeeIntervalSec: 15,
    jeoSpeedMult: 0.72,
    jeoGuardRadiusMult: 0.65,
    jeoAttackCooldownMult: 1.6,
    threeStarRemaining: 360,
    twoStarRemaining: 180,
  },
  classic: {
    id: 'classic',
    label: 'Classic',
    durationSec: 300, // 5:00
    housemateSpeedMult: 1.0,
    fleeRadius: 255,
    coffeeIntervalSec: 16,
    jeoSpeedMult: 1.0,
    jeoGuardRadiusMult: 1.0,
    jeoAttackCooldownMult: 1.0,
    threeStarRemaining: 135,
    twoStarRemaining: 60,
  },
  rush: {
    id: 'rush',
    label: 'Rush',
    durationSec: 120, // 2:00
    housemateSpeedMult: 1.0,
    fleeRadius: 255,
    coffeeIntervalSec: 14,
    jeoSpeedMult: 1.0,
    jeoGuardRadiusMult: 1.0,
    jeoAttackCooldownMult: 1.0,
    threeStarRemaining: 45,
    twoStarRemaining: 15,
  },
};

export const DIFFICULTY_ORDER: DifficultyId[] = ['chill', 'classic', 'rush'];

// Room zone bounding boxes for UI labels, private-room checks, and dark overlays
export const ROOM_ZONES = {
  confession: { id: 'confession', label: 'Confession Room', x: 820, y: 120, w: 420, h: 190 },
  confessionAlcove: { id: 'confessionAlcove', label: 'Confession Room', x: 920, y: 310, w: 270, h: 50 },
  storage: { id: 'storage', label: 'Storage Room', x: 430, y: 340, w: 236, h: 128 },
  boys: { id: 'boys', label: "Boys' Bedroom", x: 340, y: 482, w: 326, h: 468 },
  girls: { id: 'girls', label: "Girls' Bedroom", x: 340, y: 964, w: 326, h: 456 },
  hallway: { id: 'hallway', label: 'Hallway', x: 680, y: 120, w: 110, h: 1374 },
  bathHall: { id: 'bathHall', label: 'Bath & Laundry', x: 804, y: 1186, w: 450, h: 166 },
  cr1: { id: 'cr1', label: 'Bath 1 (CR)', x: 804, y: 1312, w: 150, h: 122 },
  cr2: { id: 'cr2', label: 'Bath 2 (CR)', x: 968, y: 1312, w: 138, h: 122 },
  sauna: { id: 'sauna', label: 'Sauna', x: 50, y: 1275, w: 156, h: 159 },
  den: { id: 'den', label: 'External Den', x: 50, y: 1275, w: 276, h: 815 },
  kitchen: { id: 'kitchen', label: 'Kitchen & Dining', x: 340, y: 1434, w: 450, h: 586 },
  living: { id: 'living', label: 'Living Area', x: 790, y: 1494, w: 465, h: 526 },
  elevator: { id: 'elevator', label: 'Elevator Lobby', x: 1254, y: 1494, w: 256, h: 90 },
  gym: { id: 'gym', label: 'Gym Area', x: 1255, y: 1584, w: 255, h: 436 },
} as const;

export const TREADMILL_ZONE = { x: 1316, y: 1894, w: 126, h: 68 };

// Architectural solid walls matching the exact blueprint silhouette
export const HOUSE_WALLS: WallRect[] = [
  // Top Confession & Hallway cap
  { x: 666, y: 106, w: 588, h: 14 },
  { x: 790, y: 206, w: 30, h: 14 },
  { x: 1240, y: 106, w: 14, h: 218 },
  { x: 806, y: 198, w: 14, h: 126 }, // below confession door
  { x: 806, y: 310, w: 114, h: 14 },
  { x: 906, y: 310, w: 14, h: 64 },
  { x: 906, y: 360, w: 298, h: 14 },
  { x: 1190, y: 310, w: 14, h: 64 },
  { x: 1190, y: 310, w: 64, h: 14 },

  // Long Hallway Right Wall (gap at y:1222..1294 for Bath Hall door)
  { x: 790, y: 206, w: 14, h: 1016 },
  { x: 790, y: 1294, w: 14, h: 200 },

  // Long Hallway Left Wall + Storage / Boys' / Girls' outer walls
  { x: 666, y: 106, w: 14, h: 234 },
  { x: 416, y: 326, w: 264, h: 14 }, // Storage top
  { x: 416, y: 326, w: 14, h: 156 }, // Storage left
  { x: 666, y: 340, w: 14, h: 60 }, // Storage door top jamb
  { x: 326, y: 494, w: 354, h: 16 }, // Storage / Boys' 2.5D divider wall base
  { x: 326, y: 468, w: 14, h: 966 }, // Boys' & Girls' outer left wall
  { x: 666, y: 468, w: 14, h: 374 }, // Boys' wall above door
  { x: 326, y: 974, w: 354, h: 16 }, // Boys' / Girls' 2.5D divider wall base
  { x: 666, y: 916, w: 14, h: 88 }, // Wall between Boys' door & Girls' door
  { x: 666, y: 1078, w: 14, h: 356 }, // Girls' wall below door
  { x: 326, y: 1444, w: 354, h: 22 }, // Girls' / Kitchen 2.5D divider wall base

  // External Den & Sauna
  { x: 36, y: 1261, w: 304, h: 14 }, // Den top
  { x: 36, y: 1261, w: 14, h: 845 }, // Den left
  { x: 36, y: 2116, w: 304, h: 22 }, // Den bottom 2.5D wall base
  { x: 206, y: 1275, w: 14, h: 195 }, // Sauna right wall
  { x: 50, y: 1456, w: 72, h: 14 }, // Sauna 2.5D bottom-left wall base
  { x: 180, y: 1456, w: 40, h: 14 }, // Sauna 2.5D bottom-right wall base
  { x: 326, y: 1420, w: 14, h: 290 }, // Den / Kitchen wall above dual patio door
  { x: 326, y: 1820, w: 14, h: 286 }, // Den / Dining wall below dual patio door

  // Bath Rooms & Laundry (open passage on bottom-right into Living & Elevator)
  { x: 790, y: 1172, w: 478, h: 14 }, // Bath & Laundry top wall
  { x: 1254, y: 1172, w: 14, h: 276 }, // Laundry right wall
  { x: 804, y: 1324, w: 52, h: 18 }, // CR 1 top-left base
  { x: 916, y: 1324, w: 92, h: 18 }, // CR 1 - CR 2 top middle base
  { x: 1068, y: 1324, w: 52, h: 18 }, // CR 2 top-right base
  { x: 954, y: 1298, w: 14, h: 196 }, // CR divider
  { x: 1106, y: 1298, w: 14, h: 196 }, // CR 2 right
  { x: 790, y: 1466, w: 330, h: 28 }, // Baths 2.5D bottom wall base (flush with Elevator wall y:1434..1494)

  // Elevator Wall (bottom flush with Bath 2 bottom corner y=1494), Gym Area, Bottom Main Wall
  { x: 1254, y: 1434, w: 270, h: 60 }, // Elevator upright wall (sill at y=1494, wooden floor below)
  { x: 1510, y: 1434, w: 14, h: 600 }, // Gym / Elevator outer right wall
  { x: 326, y: 2036, w: 1198, h: 32 }, // Bottom wall Kitchen -> Dining -> Living -> Gym base
];

export const INITIAL_DOORS: DoorEntity[] = [
  {
    id: 'door-confession',
    label: 'Confession Room',
    orientation: 'vertical',
    x: 806,
    y: 126,
    w: 14,
    h: 72,
    hinge: 'top',
    swingDir: 1,
    lockedForPlayer: true,
    style: 'confession',
    openAmount: 0,
    blockedToastCooldown: 0,
  },
  {
    id: 'door-storage',
    label: 'Storage Room',
    orientation: 'vertical',
    x: 666,
    y: 400,
    w: 14,
    h: 68,
    hinge: 'top',
    swingDir: -1,
    lockedForPlayer: false,
    style: 'wood',
    openAmount: 0,
    blockedToastCooldown: 0,
  },
  {
    id: 'door-boys',
    label: "Boys' Bedroom",
    orientation: 'vertical',
    x: 666,
    y: 842,
    w: 14,
    h: 74,
    hinge: 'top',
    swingDir: -1,
    lockedForPlayer: false,
    style: 'wood',
    openAmount: 0,
    blockedToastCooldown: 0,
  },
  {
    id: 'door-girls',
    label: "Girls' Bedroom",
    orientation: 'vertical',
    x: 666,
    y: 1004,
    w: 14,
    h: 74,
    hinge: 'top',
    swingDir: -1,
    lockedForPlayer: false,
    style: 'wood',
    openAmount: 0,
    blockedToastCooldown: 0,
  },
  {
    id: 'door-cr1',
    label: 'Bath 1 (CR)',
    orientation: 'horizontal',
    x: 856,
    y: 1324,
    w: 60,
    h: 18,
    hinge: 'left',
    swingDir: 1,
    lockedForPlayer: true,
    style: 'bath',
    openAmount: 0,
    blockedToastCooldown: 0,
  },
  {
    id: 'door-cr2',
    label: 'Bath 2 (CR)',
    orientation: 'horizontal',
    x: 1008,
    y: 1324,
    w: 60,
    h: 18,
    hinge: 'right',
    swingDir: 1,
    lockedForPlayer: true,
    style: 'bath',
    openAmount: 0,
    blockedToastCooldown: 0,
  },
  {
    id: 'door-sauna',
    label: 'Sauna',
    orientation: 'horizontal',
    x: 122,
    y: 1456,
    w: 58,
    h: 14,
    hinge: 'left',
    swingDir: -1,
    lockedForPlayer: false,
    style: 'sauna',
    openAmount: 0,
    blockedToastCooldown: 0,
  },
  {
    id: 'door-den',
    label: 'External Den',
    orientation: 'vertical',
    x: 326,
    y: 1710,
    w: 14,
    h: 110,
    hinge: 'top',
    swingDir: -1,
    isDual: true,
    lockedForPlayer: false,
    style: 'glass',
    openAmount: 0,
    blockedToastCooldown: 0,
  },
];

// Walkable obstacles & furniture matching the blueprint room-by-room
export const HOUSE_OBSTACLES: Obstacle[] = [
  // Storage Room
  { id: 'storage-shelf', kind: 'storage-shelf', x: 438, y: 344, w: 204, h: 38, radius: 10 },

  // Boys' Bedroom (navy beds on left & right walls with wide center aisle 420..586)
  { id: 'boy-wardrobe', kind: 'wardrobe', x: 462, y: 512, w: 80, h: 36, radius: 10 },
  { id: 'boy-bed-l1', kind: 'bed-boy', x: 348, y: 556, w: 72, h: 48, radius: 10 },
  { id: 'boy-bed-l2', kind: 'bed-boy', x: 348, y: 632, w: 72, h: 48, radius: 10 },
  { id: 'boy-bed-l3', kind: 'bed-boy', x: 348, y: 708, w: 72, h: 48, radius: 10 },
  { id: 'boy-bed-r1', kind: 'bed-boy', x: 586, y: 526, w: 72, h: 48, radius: 10 },
  { id: 'boy-bed-r2', kind: 'bed-boy', x: 586, y: 602, w: 72, h: 48, radius: 10 },
  { id: 'boy-bed-r3', kind: 'bed-boy', x: 586, y: 678, w: 72, h: 48, radius: 10 },
  { id: 'boy-bed-r4', kind: 'bed-boy', x: 586, y: 754, w: 72, h: 48, radius: 10 },

  // Girls' Bedroom (pink vanity top, 10 pink beds left & right with wide center aisle 420..586)
  { id: 'girl-wardrobe', kind: 'vanity', x: 452, y: 992, w: 112, h: 38, radius: 10 },
  { id: 'girl-bed-l1', kind: 'bed-girl', x: 348, y: 1030, w: 72, h: 46, radius: 10 },
  { id: 'girl-bed-l2', kind: 'bed-girl', x: 348, y: 1106, w: 72, h: 46, radius: 10 },
  { id: 'girl-bed-l3', kind: 'bed-girl', x: 348, y: 1182, w: 72, h: 46, radius: 10 },
  { id: 'girl-bed-l4', kind: 'bed-girl', x: 348, y: 1258, w: 72, h: 46, radius: 10 },
  { id: 'girl-bed-l5', kind: 'bed-girl', x: 348, y: 1334, w: 72, h: 46, radius: 10 },
  { id: 'girl-bed-r1', kind: 'bed-girl', x: 586, y: 1104, w: 72, h: 46, radius: 10 },
  { id: 'girl-bed-r2', kind: 'bed-girl', x: 586, y: 1166, w: 72, h: 46, radius: 10 },
  { id: 'girl-bed-r3', kind: 'bed-girl', x: 586, y: 1228, w: 72, h: 46, radius: 10 },
  { id: 'girl-bed-r4', kind: 'bed-girl', x: 586, y: 1290, w: 72, h: 46, radius: 10 },
  { id: 'girl-bed-r5', kind: 'bed-girl', x: 586, y: 1352, w: 72, h: 46, radius: 10 },

  // Bath / Laundry top fixtures & right-side washing machine
  { id: 'laundry-washers', kind: 'washer', x: 816, y: 1190, w: 392, h: 42, radius: 10 },
  { id: 'laundry-washer-right', kind: 'washer', x: 1206, y: 1244, w: 42, h: 58, radius: 8 },

  // Sauna benches & heater (inside Sauna x:50..206, y:1275..1434)
  { id: 'sauna-bench-top', kind: 'sauna-bench', x: 56, y: 1280, w: 144, h: 36, radius: 8 },
  { id: 'sauna-heater', kind: 'sauna-heater', x: 56, y: 1350, w: 36, h: 38, radius: 8, hitboxes: [{ x: 56, y: 1362, w: 36, h: 26 }] },

  // External Den
  {
    id: 'den-sauna-bench',
    kind: 'den-l-bench',
    x: 228,
    y: 1282,
    w: 92,
    h: 108,
    radius: 10,
    hitboxes: [
      { x: 228, y: 1282, w: 92, h: 34 },
      { x: 286, y: 1282, w: 34, h: 108 },
    ],
  },
  { id: 'den-planters-top', kind: 'planter-box', x: 58, y: 1510, w: 36, h: 170, radius: 10, hitboxes: [{ x: 58, y: 1524, w: 36, h: 156 }] },
  { id: 'den-lounge-1', kind: 'lounge-chair', x: 222, y: 1515, w: 72, h: 36, radius: 10, hitboxes: [{ x: 222, y: 1527, w: 72, h: 24 }] },
  { id: 'den-lounge-2', kind: 'lounge-chair', x: 222, y: 1574, w: 72, h: 36, radius: 10, hitboxes: [{ x: 222, y: 1586, w: 72, h: 24 }] },
  { id: 'den-lounge-3', kind: 'lounge-chair', x: 222, y: 1633, w: 72, h: 36, radius: 10, hitboxes: [{ x: 222, y: 1645, w: 72, h: 24 }] },
  { id: 'den-planters-bot', kind: 'planter-box', x: 58, y: 1785, w: 36, h: 168, radius: 10, hitboxes: [{ x: 58, y: 1799, w: 36, h: 154 }] },
  {
    id: 'den-outdoor-sofa',
    kind: 'outdoor-sofa',
    x: 184,
    y: 1858,
    w: 118,
    h: 112,
    radius: 14,
    hitboxes: [
      { x: 184, y: 1940, w: 118, h: 30 },
      { x: 260, y: 1874, w: 42, h: 96 },
      { x: 196, y: 1886, w: 46, h: 28 },
    ],
  },
  {
    id: 'den-chair-nw',
    kind: 'wood-chair',
    x: 96,
    y: 2010,
    w: 40,
    h: 40,
    radius: 10,
    rotation: Math.PI / 3,
    hitboxes: [{ x: 96, y: 2020, w: 40, h: 30 }],
  },
  {
    id: 'den-chair-ne',
    kind: 'wood-chair',
    x: 234,
    y: 2010,
    w: 40,
    h: 40,
    radius: 10,
    rotation: -Math.PI / 3,
    hitboxes: [{ x: 234, y: 2020, w: 40, h: 30 }],
  },

  // Kitchen & Dining Area
  { id: 'kitchen-top-counter', kind: 'kitchen-counter', x: 356, y: 1438, w: 298, h: 52, radius: 12 },
  { id: 'kitchen-fridge-left', kind: 'fridge', x: 344, y: 1506, w: 46, h: 68, radius: 8, hitboxes: [{ x: 344, y: 1522, w: 46, h: 52 }] },
  { id: 'kitchen-island', kind: 'kitchen-island', x: 462, y: 1560, w: 168, h: 58, radius: 14, hitboxes: [{ x: 462, y: 1578, w: 168, h: 40 }] },
  {
    id: 'dining-table',
    kind: 'dining-table',
    x: 452,
    y: 1762,
    w: 204,
    h: 104,
    radius: 16,
    rotation: -0.54,
  },
  { id: 'plant-dining', kind: 'plant', x: 356, y: 1945, w: 44, h: 44, radius: 21, hitboxes: [{ x: 358, y: 1959, w: 40, h: 30 }] },

  // Living Area
  {
    id: 'living-yellow-sofa',
    kind: 'yellow-l-sofa',
    x: 800,
    y: 1608,
    w: 166,
    h: 146,
    radius: 16,
    hitboxes: [
      { x: 800, y: 1624, w: 166, h: 38 },
      { x: 800, y: 1624, w: 54, h: 130 },
    ],
  },
  { id: 'living-blue-loveseat', kind: 'blue-loveseat', x: 988, y: 1606, w: 118, h: 56, radius: 16, hitboxes: [{ x: 988, y: 1622, w: 118, h: 40 }] },
  { id: 'living-blue-chair', kind: 'blue-armchair', x: 1124, y: 1688, w: 58, h: 86, radius: 14, hitboxes: [{ x: 1124, y: 1704, w: 58, h: 70 }] },
  { id: 'living-coffee-table', kind: 'coffee-table', x: 934, y: 1720, w: 112, h: 62, radius: 14, hitboxes: [{ x: 934, y: 1738, w: 112, h: 44 }] },
  { id: 'living-tv', kind: 'tv-console', x: 924, y: 1954, w: 132, h: 48, radius: 10, hitboxes: [{ x: 924, y: 1974, w: 132, h: 28 }] },
  { id: 'plant-living-l', kind: 'plant', x: 868, y: 1954, w: 42, h: 42, radius: 20, hitboxes: [{ x: 870, y: 1968, w: 38, h: 28 }] },
  { id: 'plant-living-r', kind: 'plant', x: 1068, y: 1954, w: 42, h: 42, radius: 20, hitboxes: [{ x: 1070, y: 1968, w: 38, h: 28 }] },

  // Elevator corner plant (on wooden floor beside welcome mat)
  { id: 'plant-elevator', kind: 'plant', x: 1462, y: 1502, w: 38, h: 38, radius: 18, hitboxes: [{ x: 1464, y: 1516, w: 34, h: 24 }] },

  // Elevator Blue Couch & Gym Area
  { id: 'elevator-blue-couch', kind: 'blue-couch-up', x: 1304, y: 1716, w: 118, h: 56, radius: 14, hitboxes: [{ x: 1304, y: 1732, w: 118, h: 40 }] },
  { id: 'gym-rack', kind: 'gym-rack', x: 1452, y: 1610, w: 48, h: 210, radius: 10, hitboxes: [{ x: 1452, y: 1624, w: 48, h: 196 }] },
  { id: 'gym-treadmill', kind: 'treadmill', x: 1316, y: 1894, w: 126, h: 68, radius: 12, walkOver: true },
];

// Activity spots around the house (each visited for 3-5 seconds; never inside bedroom beds)
export const ACTIVITY_SPOTS: ActivitySpot[] = [
  {
    id: 'spot-sauna',
    kind: 'sauna',
    x: 148,
    y: 1356,
    facing: 'front',
    label: 'Sauna',
    lines: ['Mainit sa sauna!', 'Relaxing~', 'Steam time!', 'Fresh glow!'],
  },
  {
    id: 'spot-bench-sauna',
    kind: 'sofa',
    x: 262,
    y: 1300,
    exitX: 256,
    exitY: 1358,
    facing: 'front',
    label: 'External Den',
    lines: ['Fresh air~', 'Chill muna!', 'Cool breeze!'],
    obstacleId: 'den-sauna-bench',
  },
  {
    id: 'spot-lounge-1',
    kind: 'lounge',
    x: 242,
    y: 1534,
    exitX: 184,
    exitY: 1534,
    facing: 'left',
    label: 'External Den',
    lines: ['Sunbathing~', 'Higa muna!', 'Sarap humiga!'],
    obstacleId: 'den-lounge-1',
  },
  {
    id: 'spot-lounge-2',
    kind: 'lounge',
    x: 242,
    y: 1593,
    exitX: 184,
    exitY: 1593,
    facing: 'left',
    label: 'External Den',
    lines: ['Rest saglit~', 'Cozy lounge!', 'Chill lang!'],
    obstacleId: 'den-lounge-2',
  },
  {
    id: 'spot-lounge-3',
    kind: 'lounge',
    x: 242,
    y: 1652,
    exitX: 184,
    exitY: 1652,
    facing: 'left',
    label: 'External Den',
    lines: ['Nap time~', 'Sarap magpahinga!', 'Sunny vibes!'],
    obstacleId: 'den-lounge-3',
  },
  {
    id: 'spot-sofa-outdoor',
    kind: 'sofa',
    x: 214,
    y: 1948,
    exitX: 154,
    exitY: 1916,
    facing: 'left',
    label: 'External Den',
    lines: ['Tambay sa labas~', 'Garden vibes!', 'Comfy dito!'],
    obstacleId: 'den-outdoor-sofa',
  },
  {
    id: 'spot-den-chair-nw',
    kind: 'sofa',
    x: 116,
    y: 2030,
    exitX: 185,
    exitY: 2022,
    facing: 'right',
    label: 'External Den',
    lines: ['Presko dito~', 'Wood chair vibes!', 'Chill sa labas!'],
    obstacleId: 'den-chair-nw',
  },
  {
    id: 'spot-den-chair-ne',
    kind: 'sofa',
    x: 254,
    y: 2030,
    exitX: 185,
    exitY: 2022,
    facing: 'left',
    label: 'External Den',
    lines: ['Sarap umupo~', 'Garden chill!', 'Fresh air~'],
    obstacleId: 'den-chair-ne',
  },
  {
    id: 'spot-dining-top-l',
    kind: 'dining',
    x: 462,
    y: 1792,
    exitX: 416,
    exitY: 1746,
    facing: 'front',
    label: 'Dining Area',
    lines: ['Kain muna!', 'Sarap nito!', 'Snack break!'],
    obstacleId: 'dining-table',
  },
  {
    id: 'spot-dining-top-r',
    kind: 'dining',
    x: 585,
    y: 1718,
    exitX: 572,
    exitY: 1682,
    facing: 'front',
    label: 'Dining Area',
    lines: ['Yum!', 'Kain tayo!', 'Chika sa dining!'],
    obstacleId: 'dining-table',
  },
  {
    id: 'spot-dining-bot-l',
    kind: 'dining',
    x: 571,
    y: 1881,
    exitX: 582,
    exitY: 1932,
    facing: 'back',
    label: 'Dining Area',
    lines: ['Luto ni Kuya?', 'Lunch time!', 'Sarap!'],
    obstacleId: 'dining-table',
  },
  {
    id: 'spot-dining-bot-r',
    kind: 'dining',
    x: 653,
    y: 1832,
    exitX: 696,
    exitY: 1852,
    facing: 'back',
    label: 'Dining Area',
    lines: ['Meryenda time!', 'Water break!', 'Kain muna!'],
    obstacleId: 'dining-table',
  },
  {
    id: 'spot-sofa-yellow',
    kind: 'sofa',
    x: 882,
    y: 1644,
    exitX: 882,
    exitY: 1580,
    facing: 'front',
    label: 'Living Sofa',
    lines: ['Tambay muna~', 'So comfy!', 'Chika time!'],
    obstacleId: 'living-yellow-sofa',
  },
  {
    id: 'spot-sofa-yellow-side',
    kind: 'sofa',
    x: 834,
    y: 1712,
    exitX: 874,
    exitY: 1712,
    facing: 'right',
    label: 'Living Sofa',
    lines: ['Chill lang!', 'Upo muna!', 'Cozy sofa~'],
    obstacleId: 'living-yellow-sofa',
  },
  {
    id: 'spot-sofa-blue',
    kind: 'sofa',
    x: 1046,
    y: 1644,
    exitX: 1046,
    exitY: 1580,
    facing: 'front',
    label: 'Living Sofa',
    lines: ['Nood TV muna!', 'Rest saglit!', 'Sofa vibes~'],
    obstacleId: 'living-blue-loveseat',
  },
  {
    id: 'spot-sofa-armchair',
    kind: 'sofa',
    x: 1146,
    y: 1742,
    exitX: 1094,
    exitY: 1742,
    facing: 'left',
    label: 'Living Sofa',
    lines: ['Solo chair~', 'Comfy nito!', 'Chill muna!'],
    obstacleId: 'living-blue-chair',
  },
  {
    id: 'spot-sofa-elevator',
    kind: 'sofa',
    x: 1363,
    y: 1744,
    exitX: 1363,
    exitY: 1682,
    facing: 'back',
    label: 'Elevator Couch',
    lines: ['Waiting sa lift~', 'Upo muna!', 'Elevator couch!'],
    obstacleId: 'elevator-blue-couch',
  },
  {
    id: 'spot-cr1',
    kind: 'cr1',
    x: 886,
    y: 1372,
    facing: 'front',
    label: 'Bath 1 (CR)',
    lines: ['CR muna...', 'Wash hands!', 'Occupied!'],
  },
  {
    id: 'spot-cr2',
    kind: 'cr2',
    x: 1038,
    y: 1372,
    facing: 'front',
    label: 'Bath 2 (CR)',
    lines: ['CR muna...', 'Quick freshen up!', 'Occupied!'],
  },
  {
    id: 'spot-confession',
    kind: 'confession',
    x: 1015,
    y: 220,
    facing: 'front',
    label: 'Confession Room',
    lines: ['Hello Kuya!', 'Talking to Kuya...', 'Secret time!'],
  },
  {
    id: 'spot-treadmill',
    kind: 'treadmill',
    x: 1394,
    y: 1930,
    facing: 'left',
    label: 'Gym Treadmill',
    lines: ['Cardio time!', 'Takbooo!', 'Gym mode!', 'Sweat it out!'],
    obstacleId: 'gym-treadmill',
  },
  // Dedicated Personal Beds (Boys' Bedroom — each male housemate sleeps in his own bed)
  {
    id: 'spot-bed-nathan',
    kind: 'bed',
    x: 384,
    y: 580,
    exitX: 446,
    exitY: 580,
    facing: 'left',
    label: "Boys' Bedroom",
    lines: ['Zzz... 😴', 'Power nap muna, geng!', 'Tulog muna...'],
    obstacleId: 'boy-bed-l1',
    bedOwnerId: 'nathan',
  },
  {
    id: 'spot-bed-primo',
    kind: 'bed',
    x: 384,
    y: 656,
    exitX: 446,
    exitY: 656,
    facing: 'left',
    label: "Boys' Bedroom",
    lines: ['Zzz... 😴', 'Higa saglit bro!', 'Rest muna~'],
    obstacleId: 'boy-bed-l2',
    bedOwnerId: 'primo',
  },
  {
    id: 'spot-bed-race',
    kind: 'bed',
    x: 384,
    y: 732,
    exitX: 446,
    exitY: 732,
    facing: 'left',
    label: "Boys' Bedroom",
    lines: ['Zzz... 😴', 'Just resting a bit...', '*tulala sa ceiling*'],
    obstacleId: 'boy-bed-l3',
    bedOwnerId: 'race',
  },
  {
    id: 'spot-bed-eugene',
    kind: 'bed',
    x: 622,
    y: 550,
    exitX: 564,
    exitY: 554,
    facing: 'right',
    label: "Boys' Bedroom",
    lines: ['Zzz... 😴', 'Quick power nap!', 'Comfy bed~'],
    obstacleId: 'boy-bed-r1',
    bedOwnerId: 'eugene',
  },
  {
    id: 'spot-bed-allen',
    kind: 'bed',
    x: 622,
    y: 626,
    exitX: 560,
    exitY: 626,
    facing: 'right',
    label: "Boys' Bedroom",
    lines: ['Zzz... 😴', 'Tulog muna, no jokes yet!', 'Goodnight~'],
    obstacleId: 'boy-bed-r2',
    bedOwnerId: 'allen',
  },
  {
    id: 'spot-bed-anthony',
    kind: 'bed',
    x: 622,
    y: 702,
    exitX: 560,
    exitY: 702,
    facing: 'right',
    label: "Boys' Bedroom",
    lines: ['Zzz... 😴', 'Recovery rest, bro!', 'Sleep gains!'],
    obstacleId: 'boy-bed-r3',
    bedOwnerId: 'anthony',
  },

  // Dedicated Personal Beds (Girls' Bedroom — each girl sleeps in her own bed)
  {
    id: 'spot-bed-gehlee',
    kind: 'bed',
    x: 384,
    y: 1053,
    exitX: 446,
    exitY: 1053,
    facing: 'left',
    label: "Girls' Bedroom",
    lines: ['Zzz... 😴', 'Beauty sleep muna~', 'Cozy kumot! 💕'],
    obstacleId: 'girl-bed-l1',
    bedOwnerId: 'gehlee',
  },
  {
    id: 'spot-bed-mikee',
    kind: 'bed',
    x: 384,
    y: 1129,
    exitX: 446,
    exitY: 1129,
    facing: 'left',
    label: "Girls' Bedroom",
    lines: ['Zzz... 😴', 'Higa saglit~', 'Nap time!'],
    obstacleId: 'girl-bed-l2',
    bedOwnerId: 'mikee',
  },
  {
    id: 'spot-bed-lorelaine',
    kind: 'bed',
    x: 384,
    y: 1205,
    exitX: 446,
    exitY: 1205,
    facing: 'left',
    label: "Girls' Bedroom",
    lines: ['Zzz... 😴', 'Higa muna sa bed ko~', 'Charge battery...'],
    obstacleId: 'girl-bed-l3',
    bedOwnerId: 'lorelaine',
  },
  {
    id: 'spot-bed-daniela',
    kind: 'bed',
    x: 384,
    y: 1281,
    exitX: 446,
    exitY: 1281,
    facing: 'left',
    label: "Girls' Bedroom",
    lines: ['Zzz... 😴', 'So peaceful...', 'Rest muna~'],
    obstacleId: 'girl-bed-l4',
    bedOwnerId: 'daniela',
  },
  {
    id: 'spot-bed-lexi',
    kind: 'bed',
    x: 384,
    y: 1357,
    exitX: 446,
    exitY: 1357,
    facing: 'left',
    label: "Girls' Bedroom",
    lines: ['Zzz... 😴', 'Comfy ng kumot!', 'Nap muna~'],
    obstacleId: 'girl-bed-l5',
    bedOwnerId: 'lexi',
  },
  {
    id: 'spot-bed-bela',
    kind: 'bed',
    x: 622,
    y: 1127,
    exitX: 560,
    exitY: 1127,
    facing: 'right',
    label: "Girls' Bedroom",
    lines: ['Zzz... 😴', 'Quick rest!', 'Sarap humiga~'],
    obstacleId: 'girl-bed-r1',
    bedOwnerId: 'bela',
  },
  {
    id: 'spot-bed-lans',
    kind: 'bed',
    x: 622,
    y: 1189,
    exitX: 560,
    exitY: 1189,
    facing: 'right',
    label: "Girls' Bedroom",
    lines: ['Zzz... 😴', 'Sweet dreams~', 'Rest saglit!'],
    obstacleId: 'girl-bed-r2',
    bedOwnerId: 'lans',
  },
  {
    id: 'spot-bed-winwyn',
    kind: 'bed',
    x: 622,
    y: 1251,
    exitX: 560,
    exitY: 1251,
    facing: 'right',
    label: "Girls' Bedroom",
    lines: ['Zzz... 😴', 'Pahinga muna si Mama Wyn~', 'Antok mode!'],
    obstacleId: 'girl-bed-r3',
    bedOwnerId: 'winwyn',
  },
  {
    id: 'spot-bed-victoria',
    kind: 'bed',
    x: 622,
    y: 1313,
    exitX: 560,
    exitY: 1313,
    facing: 'right',
    label: "Girls' Bedroom",
    lines: ['Zzz... 😴', 'Cozy under the blanket~', 'Rest muna!'],
    obstacleId: 'girl-bed-r4',
    bedOwnerId: 'victoria',
  },
  {
    id: 'spot-bed-yza',
    kind: 'bed',
    x: 622,
    y: 1375,
    exitX: 560,
    exitY: 1375,
    facing: 'right',
    label: "Girls' Bedroom",
    lines: ['Zzz... 😴', 'Snuggly kumot~', 'Nap time!'],
    obstacleId: 'girl-bed-r5',
    bedOwnerId: 'yza',
  },
  {
    id: 'spot-kitchen-cook',
    kind: 'cook',
    x: 482,
    y: 1514,
    facing: 'back',
    label: 'Kitchen Stove',
    lines: ['Luto muna! 🍳', 'Bango ng ulam!', 'Sizzle time~', 'Chef mode!'],
  },
  {
    id: 'spot-kitchen-sink',
    kind: 'wash',
    x: 546,
    y: 1554,
    facing: 'front',
    label: 'Kitchen Sink',
    lines: ['Hugas ng plato! 🫧', 'Kuskos ng plate~', 'Linis ng sink!', 'Tapos na kumain!'],
  },
  {
    id: 'spot-kitchen-snack',
    kind: 'wander',
    x: 545,
    y: 1648,
    facing: 'back',
    label: 'Kitchen Island',
    lines: ['Kape muna~', 'May snacks ba?', 'Kuha lang tubig!'],
  },
  {
    id: 'spot-gym-weights',
    kind: 'dumbbell',
    x: 1420,
    y: 1802,
    facing: 'right',
    label: 'Gym Rack',
    lines: ['Buhat ng dumbbell! 💪', 'Easy reps!', 'Getting that pump!', 'No days off!'],
  },
  {
    id: 'spot-gym-weights-2',
    kind: 'dumbbell',
    x: 1420,
    y: 1648,
    facing: 'right',
    label: 'Gym Rack',
    lines: ['Curl time! 💪', 'Gym gains!', 'Light weight!'],
  },
  {
    id: 'spot-living-tv',
    kind: 'wander',
    x: 990,
    y: 1912,
    facing: 'front',
    label: 'Living TV',
    lines: ['Nood TV lang~', 'Chill muna!', 'Ano palabas?'],
  },
  {
    id: 'spot-laundry-check',
    kind: 'laundry',
    x: 954,
    y: 1262,
    facing: 'back',
    label: 'Laundry Area',
    lines: ['Labada muna~ 🫧', 'Ikot ng washing machine!', 'Bango ng sabon!'],
  },
  {
    id: 'spot-laundry-right',
    kind: 'laundry',
    x: 1172,
    y: 1273,
    facing: 'right',
    label: 'Laundry Area',
    lines: ['Spin dry muna~ 🫧', 'Salang ng damit!', 'Bango ng labada!'],
  },
  {
    id: 'spot-boys-chill',
    kind: 'wander',
    x: 504,
    y: 725,
    facing: 'front',
    label: "Boys' Bedroom",
    lines: ['Tambay sa room~', 'Ayos ng gamit!', 'Chika bro!'],
  },
  {
    id: 'spot-girls-vanity',
    kind: 'wander',
    x: 505,
    y: 1055,
    facing: 'back',
    label: "Girls' Bedroom",
    lines: ['Ayos ng hair~', 'Mirror check!', 'Chika sa room!'],
  },
  {
    id: 'spot-girls-chill',
    kind: 'wander',
    x: 505,
    y: 1245,
    facing: 'front',
    label: "Girls' Bedroom",
    lines: ['Tambay sa room~', 'Cozy dito!', 'Rest saglit!'],
  },
  {
    id: 'spot-storage-check',
    kind: 'wander',
    x: 550,
    y: 422,
    facing: 'back',
    label: 'Storage Room',
    lines: ['May task ba?', 'Check ng supplies!', 'Ano kaya laman?'],
  },
  {
    id: 'spot-hallway-walk',
    kind: 'wander',
    x: 735,
    y: 740,
    facing: 'front',
    label: 'Hallway',
    lines: ['Lakad-lakad lang~', 'Hello Kuya!', 'Tahimik sa hall!'],
  },
  {
    id: 'spot-elevator-wait',
    kind: 'wander',
    x: 1350,
    y: 1545,
    facing: 'back',
    label: 'Elevator Lobby',
    lines: ['Bukas na ba lift?', 'Wait lang~', 'Check ng lobby!'],
  },
];

// Waypoint Navigation Graph covering all rooms and doorways (100% obstacle-free edges)
export const NAV_NODES: NavNode[] = [
  { id: 'confession-in', x: 960, y: 175, privateZone: 'confession' },
  { id: 'confession-door', x: 755, y: 162 },
  { id: 'hall-storage', x: 735, y: 434 },
  { id: 'storage-in', x: 560, y: 420 },
  { id: 'hall-boys', x: 735, y: 878 },
  { id: 'boys-in', x: 505, y: 865 },
  { id: 'boys-north', x: 505, y: 635 },
  { id: 'hall-girls', x: 735, y: 1040 },
  { id: 'girls-in', x: 505, y: 1055 },
  { id: 'girls-south', x: 505, y: 1260 },
  { id: 'hall-bath', x: 735, y: 1258 },
  { id: 'bath-vestibule', x: 886, y: 1262 },
  { id: 'bath-vestibule-2', x: 1038, y: 1262 },
  { id: 'laundry-top', x: 1168, y: 1280 },
  { id: 'cr1-door', x: 886, y: 1305, privateZone: 'cr1' },
  { id: 'cr2-door', x: 1038, y: 1305, privateZone: 'cr2' },
  { id: 'cr1-in', x: 886, y: 1372, privateZone: 'cr1' },
  { id: 'cr2-in', x: 1038, y: 1372, privateZone: 'cr2' },
  { id: 'hall-south', x: 735, y: 1500 },
  { id: 'kitchen-mid', x: 520, y: 1525 },
  { id: 'kitchen-west', x: 424, y: 1525 },
  { id: 'kitchen-nw', x: 424, y: 1650 },
  { id: 'kitchen-east', x: 695, y: 1530 },
  { id: 'dining-mid', x: 395, y: 1745 },
  { id: 'dining-east', x: 710, y: 1740 },
  { id: 'dining-sw', x: 432, y: 1945 },
  { id: 'dining-south', x: 545, y: 1965 },
  { id: 'dining-se', x: 710, y: 1920 },
  { id: 'den-door', x: 275, y: 1765 },
  { id: 'den-center', x: 155, y: 1765 },
  { id: 'den-north', x: 152, y: 1495 },
  { id: 'sauna-in', x: 150, y: 1368 },
  { id: 'den-south', x: 152, y: 1920 },
  { id: 'living-west', x: 825, y: 1545 },
  { id: 'living-mid-w', x: 758, y: 1595 },
  { id: 'living-sw', x: 758, y: 1825 },
  { id: 'living-north', x: 1160, y: 1525 },
  { id: 'living-east', x: 1222, y: 1720 },
  { id: 'living-se', x: 1215, y: 1850 },
  { id: 'elevator-in', x: 1212, y: 1420 },
  { id: 'living-south', x: 1000, y: 1865 },
  { id: 'gym-mid', x: 1345, y: 1620 },
  { id: 'gym-pass', x: 1264, y: 1840 },
  { id: 'gym-treadmill', x: 1345, y: 1840 },
];

export const NAV_EDGES: Array<[string, string]> = [
  ['confession-in', 'confession-door'],
  ['confession-door', 'hall-storage'],
  ['hall-storage', 'storage-in'],
  ['hall-storage', 'hall-boys'],
  ['hall-boys', 'boys-in'],
  ['boys-in', 'boys-north'],
  ['hall-boys', 'hall-girls'],
  ['hall-girls', 'girls-in'],
  ['girls-in', 'girls-south'],
  ['hall-girls', 'hall-bath'],
  ['hall-bath', 'bath-vestibule'],
  ['hall-bath', 'hall-south'],
  ['bath-vestibule', 'cr1-door'],
  ['cr1-door', 'cr1-in'],
  ['bath-vestibule', 'bath-vestibule-2'],
  ['bath-vestibule-2', 'cr2-door'],
  ['cr2-door', 'cr2-in'],
  ['bath-vestibule-2', 'laundry-top'],
  ['laundry-top', 'elevator-in'],
  ['elevator-in', 'living-north'],
  ['hall-south', 'kitchen-mid'],
  ['hall-south', 'kitchen-east'],
  ['hall-south', 'living-west'],
  ['kitchen-mid', 'kitchen-west'],
  ['kitchen-mid', 'kitchen-east'],
  ['kitchen-west', 'kitchen-nw'],
  ['kitchen-nw', 'dining-mid'],
  ['kitchen-east', 'dining-east'],
  ['dining-mid', 'dining-sw'],
  ['dining-sw', 'dining-south'],
  ['dining-south', 'dining-se'],
  ['dining-se', 'dining-east'],
  ['dining-east', 'living-sw'],
  ['dining-se', 'living-south'],
  ['dining-mid', 'den-door'],
  ['den-door', 'den-center'],
  ['den-center', 'den-north'],
  ['den-center', 'den-south'],
  ['den-north', 'sauna-in'],
  ['living-west', 'living-north'],
  ['living-west', 'living-mid-w'],
  ['living-mid-w', 'living-sw'],
  ['living-sw', 'living-south'],
  ['living-north', 'living-east'],
  ['living-east', 'living-se'],
  ['living-se', 'living-south'],
  ['living-se', 'gym-pass'],
  ['living-east', 'gym-mid'],
  ['gym-pass', 'gym-treadmill'],
  ['living-north', 'gym-mid'],
];

export const HOUSEMATE_SPAWN_SLOTS: Vec2[] = [
  { x: 505, y: 690 }, // Boys' Bedroom
  { x: 505, y: 1190 }, // Girls' Bedroom
  { x: 160, y: 1740 }, // External Den
  { x: 690, y: 1715 }, // Dining / Kitchen
  { x: 1365, y: 1615 }, // Gym / Elevator Lobby
  { x: 1125, y: 1555 }, // Living Area
  { x: 735, y: 650 }, // Long Hallway
  { x: 550, y: 425 }, // Storage Room
  { x: 1180, y: 1410 }, // Laundry Passage
  { x: 895, y: 1265 }, // Bath Hallway
  { x: 545, y: 1665 }, // Kitchen Island
  { x: 1395, y: 1815 }, // Gym Floor
  { x: 990, y: 1875 }, // Living TV Area
  { x: 155, y: 1495 }, // Den North
  { x: 735, y: 1350 }, // South Hallway
  { x: 505, y: 810 }, // Boys' Bedroom South
];

export const COFFEE_SPAWN_SPOTS: Vec2[] = [
  { x: 735, y: 740 },
  { x: 735, y: 1360 },
  { x: 505, y: 800 },
  { x: 505, y: 1260 },
  { x: 165, y: 1670 },
  { x: 690, y: 1680 },
  { x: 1090, y: 1555 },
  { x: 1350, y: 1630 },
  { x: 1195, y: 1415 },
];

export const HOUSEMATE_PROFILES: HousemateProfile[] = [
  {
    id: 'gehlee',
    name: 'Gehlee',
    primary: '#E12D39',
    stripe: '#B91C1C',
    pants: '#3E5C82',
    hair: '#4A3123',
    skin: '#FAD2B4',
    accent: '#E2E8F0',
    hairStyle: 'wavy-long',
    outfitStyle: 'cardigan-jeans',
    bedId: 'girl-bed-l1',
    baseSpeed: 112,
    fleeSpeed: 248,
    jukeStrength: 0.34,
    jukeFreq: 2.2,
    fleeLines: ['JEOWAHH'],
    idleLines: [
      'Dito na nanaman ang araw na ayaw~ 🎶',
      'Annyeong! 💕',
      'Practice ng choreo!',
      'Good vibes!',
    ],
    hugLines: ['So sweet, Ronnie!', 'Goodnight! 💕', 'Aww, thank you!'],
  },
  {
    id: 'mikee',
    name: 'Mikee',
    primary: '#F97316',
    stripe: '#C084FC',
    pants: '#4B6B94',
    hair: '#3A2820',
    skin: '#F9CFAF',
    accent: '#FDE047',
    hairStyle: 'pixie-part',
    outfitStyle: 'patchwork-halter',
    bedId: 'girl-bed-l2',
    baseSpeed: 122,
    fleeSpeed: 262,
    jukeStrength: 0.38,
    jukeFreq: 2.5,
    fleeLines: ['Ayan na sya!', 'Takbooo!', 'Too slow!'],
    idleLines: ['Chill muna', 'Vibing lang', 'Chika time!'],
    hugLines: ['So sweet naman!', 'Goodnight, Ronnie!', 'Sweet hug! 💕'],
  },
  {
    id: 'lorelaine',
    name: 'Lorelaine',
    primary: '#F8FAFC',
    stripe: '#334155',
    pants: '#374151',
    hair: '#4B3222',
    skin: '#FAD3B6',
    accent: '#CBD5E1',
    hairStyle: 'braid-waves',
    outfitStyle: 'shirt-tie',
    bedId: 'girl-bed-l3',
    baseSpeed: 116,
    fleeSpeed: 254,
    jukeStrength: 0.42,
    jukeFreq: 2.7,
    fleeLines: ['Ayan na sya!', 'Wait lang!', 'Oh nooo!'],
    idleLines: [
      'Higa muna saglit~',
      'Nap mode muna!',
      'Duet tayo mamaya? 🎶',
      'Charge social battery~',
    ],
    hugLines: ['Goodnight! 💕', 'So sweet mo!', 'Aww, hug back!'],
  },
  {
    id: 'daniela',
    name: 'Daniela',
    primary: '#0F4C4C',
    stripe: '#146B6B',
    pants: '#27272A',
    hair: '#4A3123',
    skin: '#F8CFAF',
    accent: '#5EEAD4',
    hairStyle: 'wavy-long',
    outfitStyle: 'teal-tunic',
    bedId: 'girl-bed-l4',
    baseSpeed: 112,
    fleeSpeed: 244,
    jukeStrength: 0.28,
    jukeFreq: 1.9,
    fleeLines: ['Ayan na sya!', 'Huy, wait!', 'Ayoko pa!'],
    idleLines: ['Lovely day!', 'So peaceful', 'Stay hydrated guys!'],
    hugLines: ['So sweet!', 'Goodnight, Ronnie!', 'Ang warm ng hug!'],
  },
  {
    id: 'lexi',
    name: 'Lexi',
    primary: '#FBCFE8',
    stripe: '#F9A8D4',
    pants: '#FBCFE8',
    hair: '#4E3424',
    skin: '#FCE0CB',
    accent: '#FFFFFF',
    hairStyle: 'wavy-long',
    outfitStyle: 'pink-dress',
    bedId: 'girl-bed-l5',
    baseSpeed: 118,
    fleeSpeed: 256,
    jukeStrength: 0.48,
    jukeFreq: 2.9,
    fleeLines: ["You're too young for me!", "I'm too old for you!"],
    idleLines: ['Asan snacks?', 'So pretty!', 'Chika sa kitchen!'],
    hugLines: ['Aww, so sweet!', 'Goodnight! 💕', 'Thank you, Ronnie!'],
  },
  {
    id: 'bela',
    name: 'Bela',
    primary: '#F8FAFC',
    stripe: '#CBD5E1',
    pants: '#F1F5F9',
    hair: '#78563A',
    skin: '#FAD3B6',
    accent: '#FDE68A',
    hairStyle: 'blonde-ponytail',
    outfitStyle: 'white-jumpsuit',
    bedId: 'girl-bed-r1',
    baseSpeed: 115,
    fleeSpeed: 252,
    jukeStrength: 0.36,
    jukeFreq: 2.3,
    fleeLines: ['Ayan na sya!', 'No hugs yet!', 'Speed run!'],
    idleLines: ['Game on!', 'Tara!', 'Task time!'],
    hugLines: ['So sweet!', 'Goodnight, Ronnie!', 'Sweet naman!'],
  },
  {
    id: 'lans',
    name: 'Lans',
    primary: '#FFFFFF',
    stripe: '#E2E8F0',
    pants: '#D6C3A5',
    hair: '#2E221D',
    skin: '#F9D1B4',
    accent: '#FDE68A',
    hairStyle: 'straight-long',
    outfitStyle: 'tee-khaki',
    bedId: 'girl-bed-r2',
    baseSpeed: 114,
    fleeSpeed: 248,
    jukeStrength: 0.3,
    jukeFreq: 2.0,
    fleeLines: ['Ayan na sya!', 'Wag po!', 'Wait lang!'],
    idleLines: ['This is Lans', 'Smile lang lagi!'],
    hugLines: ['Goodnight! 💕', 'So sweet mo!', 'Aww, thanks!'],
  },
  {
    id: 'winwyn',
    name: 'Winwyn',
    primary: '#D4A738',
    stripe: '#B88921',
    pants: '#D4A738',
    hair: '#35251E',
    skin: '#F7CCA9',
    accent: '#FEF3C7',
    hairStyle: 'bob',
    outfitStyle: 'gold-coord',
    bedId: 'girl-bed-r3',
    baseSpeed: 120,
    fleeSpeed: 258,
    jukeStrength: 0.44,
    jukeFreq: 2.6,
    fleeLines: ['Ayan na sya!', 'Too fast!', 'Wooooh!'],
    idleLines: [
      'Luto muna si Mama Wyn! 🍳',
      'Kumain na ba lahat?',
      'Kitchen check!',
      'Kain na mga anak!',
    ],
    hugLines: ['So sweet, Ronnie!', 'Goodnight!', 'Love the hug! 💕'],
  },
  {
    id: 'victoria',
    name: 'Victoria',
    primary: '#FFFFFF',
    stripe: '#E2E8F0',
    pants: '#FFFFFF',
    hair: '#2D2320',
    skin: '#EAA874',
    accent: '#FBBF24',
    hairStyle: 'high-side-ponytail',
    outfitStyle: 'white-halter-dress',
    bedId: 'girl-bed-r4',
    baseSpeed: 117,
    fleeSpeed: 254,
    jukeStrength: 0.37,
    jukeFreq: 2.4,
    fleeLines: ['Ayan na sya!', 'Catch me first!', 'Wait lang!'],
    idleLines: [
      'Upo muna dito~',
      'Chika time sa sofa!',
      'Sing tayo mamaya~ 🎶',
      'Good vibes~',
    ],
    hugLines: ['Aray ko poh!'],
  },
  {
    id: 'yza',
    name: 'Yza',
    primary: '#DDA5AA',
    stripe: '#C78A90',
    pants: '#DDA5AA',
    hair: '#2D2320',
    skin: '#F3BA8C',
    accent: '#F9A8D4',
    hairStyle: 'parted-wavy-long',
    outfitStyle: 'pink-tube-dress',
    bedId: 'girl-bed-r5',
    baseSpeed: 115,
    fleeSpeed: 250,
    jukeStrength: 0.35,
    jukeFreq: 2.2,
    fleeLines: ['Ayan na sya!', 'Hala wait!', 'Takbooo!'],
    idleLines: ['Chill lang~', 'So cozy!'],
    hugLines: ['Goodnight! 💕', 'So sweet naman!', 'Aww, thanks Ronnie!'],
  },
];

// Non-huggable male NPC housemates who wander, do random activities, and chat
export const NPC_PROFILES: HousemateProfile[] = [
  {
    id: 'nathan',
    name: 'Nathan',
    primary: '#2563EB',
    stripe: '#FACC15',
    pants: '#3B5B8C',
    hair: '#2B2320',
    skin: '#E9A876',
    accent: '#FACC15',
    hairStyle: 'nathan-headband',
    outfitStyle: 'rams-tee-jeans',
    isNpc: true,
    bedId: 'boy-bed-l1',
    baseSpeed: 106,
    fleeSpeed: 106,
    jukeStrength: 0,
    jukeFreq: 1,
    fleeLines: [],
    idleLines: [
      'Eyyy geng geng! 🤙',
      'Zzz... antok na ko 😴',
      'Pahinga muna, geng!',
      'Sheeesh, good vibes!',
    ],
    hugLines: [],
  },
  {
    id: 'primo',
    name: 'Primo',
    primary: '#B9504D',
    stripe: '#993D3A',
    pants: '#33353A',
    hair: '#2D2421',
    skin: '#EAA977',
    accent: '#CBD5E1',
    hairStyle: 'primo-shaggy',
    outfitStyle: 'red-hoodie-cross',
    isNpc: true,
    bedId: 'boy-bed-l2',
    baseSpeed: 104,
    fleeSpeed: 104,
    jukeStrength: 0,
    jukeFreq: 1,
    fleeLines: [],
    idleLines: [
      'Kwela lang tayo bro!',
      'Content check muna!',
      'Ingat sa rules ah!',
      'Sup Ronnie! Kamusta?',
    ],
    hugLines: [],
  },
  {
    id: 'race',
    name: 'Race',
    primary: '#F8FAFC',
    stripe: '#E2E8F0',
    pants: '#33353A',
    hair: '#2D2522',
    skin: '#ECA978',
    accent: '#CBD5E1',
    hairStyle: 'race-spiky-fade',
    outfitStyle: 'white-sweatshirt-cross',
    isNpc: true,
    bedId: 'boy-bed-l3',
    baseSpeed: 102,
    fleeSpeed: 102,
    jukeStrength: 0,
    jukeFreq: 1,
    fleeLines: [],
    idleLines: [
      'Wait... what was I thinking?',
      '*tulala mode* ...oh hey!',
      'Just zoning out for a bit.',
      'Bro, I totally spaced out.',
    ],
    hugLines: [],
  },
  {
    id: 'eugene',
    name: 'Eugene',
    primary: '#FFFFFF',
    stripe: '#2B1B12',
    pants: '#314B6E',
    hair: '#2E2623',
    skin: '#F3BA8E',
    accent: '#4A6FA5',
    hairStyle: 'eugene-wolfcut',
    outfitStyle: 'ringer-tee-denim',
    isNpc: true,
    bedId: 'boy-bed-r1',
    baseSpeed: 108,
    fleeSpeed: 108,
    jukeStrength: 0,
    jukeFreq: 1,
    fleeLines: [],
    idleLines: [
      'Just chilling around the house.',
      'Hey man, how is it going?',
      'Need some fresh air outside.',
      'Love the vibe today!',
    ],
    hugLines: [],
  },
  {
    id: 'allen',
    name: 'Allen',
    primary: '#9C6B49',
    stripe: '#262629',
    pants: '#33353A',
    hair: '#2F2724',
    skin: '#F3BC92',
    accent: '#262629',
    hairStyle: 'allen-curtain',
    outfitStyle: 'brown-bomber-tee',
    isNpc: true,
    bedId: 'boy-bed-r2',
    baseSpeed: 110,
    fleeSpeed: 110,
    jukeStrength: 0,
    jukeFreq: 1,
    fleeLines: [],
    idleLines: [
      'Anong tawag sa maliit na tsunami? Tsunano! 😆',
      'Anong tawag sa puyat na kape? De-kape-nated! 🤣',
      'Anong tawag sa gulay na galit? Bad-ong! 😂',
      'Anong tawag sa isdang rapper? Lapu-lapu-lapu!',
    ],
    hugLines: [],
  },
  {
    id: 'anthony',
    name: 'Anthony',
    primary: '#F8FAFC',
    stripe: '#CBD5E1',
    pants: '#2D333F',
    hair: '#2B2320',
    skin: '#E5A170',
    accent: '#FFFFFF',
    hairStyle: 'anthony-part',
    outfitStyle: 'white-tank-pants',
    isNpc: true,
    bedId: 'boy-bed-r3',
    baseSpeed: 114,
    fleeSpeed: 114,
    jukeStrength: 0,
    jukeFreq: 1,
    fleeLines: [],
    idleLines: [
      'Time to hit the weights, bro! 💪',
      "No days off, let's get a pump!",
      "What's good, Ronnie?",
      'Easy reps today, man!',
    ],
    hugLines: [],
  },
];

export const JEO_IDLE_LINES = ['Linis muna...', 'Kintab ng floor!', 'Mop mop mop!'];
export const JEO_SING_LINES = [
  "🎵 Pag lumapit na sa'yo~ 🎶",
  '🎶 Pag lumapit na sayo~ 🎵',
];
export const GEHLEE_SING_LINES = [
  '🎵 Dito na nanaman ang araw na ayaw~ 🎶',
  '🎶 Dito na nanaman ang araw na ayaw~ 🎵',
];
export const NATHAN_ALLEN_TEASE_LINES = [
  'ALLEN KALBO! 😂',
  'Uy Allen kalbo! 🤣',
  'Eyyy Allen kalbo! 🤙',
];
export const ALLEN_TEASE_REPLY_LINES = [
  'Hoy di ako kalbo! 😭',
  'Grabe ka Nathan! 😂',
  'May buhok ako uy! 😆',
];
export const ALLEN_JOKE_PROMPTS = [
  'Anong tawag sa maliit na tsunami? Tsunano! 😆',
  'Anong tawag sa kape na puyat? De-kape-nated! 🤣',
  'Anong tawag sa asong malamig? Chili dog! 😂',
  'Anong tawag sa gulay na matapang? Bad-ong! 😆',
];
export const HOUSE_JOKE_REACTIONS = [
  'Haha benta! 😂',
  'Corny mo Allen! 😆',
  'Laughtrip ka talaga! 🤣',
  'Wait... benta yun! 😅',
];
export const GROUP_TAMBAYAN_LINES = [
  'Kwentuhan muna guys!',
  'Sino kaya safe sa nomination?',
  'Anong ulam mamaya?',
  'Haha grabe tawa ko!',
  'Solid ng batch natin!',
  'Group chika muna~',
];
export const JEO_MAD_IDLE_LINES = ['Hmph, kainis!', 'Bantay pa rin!', 'Lagot ka sakin!'];
export const JEO_GUARD_LINES = ['Hoy! Bawal lumapit!', 'Bantay ko si Gehlee!', 'Layo kay Gehlee!'];
export const JEO_HIT_LINES = ['BONK!', 'Alis ka dyan!', 'Layuan si Gehlee!'];

export const HOUSEMATE_BOTHERED_DIST = 145;
export const HOUSEMATE_RECONCILE_DIST = 128;
export const HOUSEMATE_BOTHERED_LINES = [
  'Ugh, weird naman!',
  'Finally umalis!',
  'Ew, layo na!',
  'Wag ka na bumalik!',
  'Ang creepy nun!',
];
export const GEHLEE_BOTHERED_LINES = ['Bothered ako!', 'Ugh, alis ka na!', 'Hmph, kainis!'];
export const HOUSEMATE_FAKE_SMILE_LINES = [
  'Hehe... goodnight ulit!',
  'So sweet... hehe',
  'Okay na yun... hehe',
  'Alis ka na pls~',
];

export const STORAGE_KEY = 'hug-a-housemate-best-v1';
export const STATS_STORAGE_KEY = 'hug-a-housemate-stats-v1';
export const PROFILE_STORAGE_KEY = 'hug-a-housemate-profile-v1';
export const SKINS_STORAGE_KEY = 'hug-a-housemate-skins-v1';

export const SHOP_SKINS: HousemateSkin[] = [
  {
    id: 'gehlee-kpop-idol',
    housemateId: 'gehlee',
    name: 'Gehlee Kpop Idol',
    subtitle: 'Gehlee · Gold Skin',
    description: 'Light yellow-white blonde buns, pink crop hoodie & cat-paw mittens.',
    price: 10000,
    accent: '#EC4899',
    hair: '#FCF7D5',
    primary: '#FCE7F3',
    stripe: '#F9A8D4',
    pants: '#FCE7F3',
    outfitAccent: '#E0F2FE',
    hairStyle: 'gehlee-kpop-buns',
    outfitStyle: 'gehlee-kpop-idol',
  },
  {
    id: 'gehlee-princess-pareh',
    housemateId: 'gehlee',
    name: 'Gehlee Princess Pareh',
    subtitle: 'Gehlee · Gold Skin',
    description: 'Blue backwards cap, open plaid flannel, GEHLEE tee & denim jeans.',
    price: 10000,
    accent: '#2563EB',
    hair: '#4A3123',
    primary: '#93C5FD',
    stripe: '#FFFFFF',
    pants: '#3E5C82',
    outfitAccent: '#1D4ED8',
    hairStyle: 'gehlee-princess-cap',
    outfitStyle: 'gehlee-princess-pareh',
  },
  {
    id: 'gehlee-ball-night',
    housemateId: 'gehlee',
    name: 'Gehlee Ball Night',
    subtitle: 'Gehlee · Gold Gala Skin',
    description: 'Sheer bow updo, sparkly silver gown, rainbow shawl & open-back blue drape.',
    price: 10000,
    accent: '#0284C7',
    hair: '#272220',
    primary: '#F1F5F9',
    stripe: '#BAE6FD',
    pants: '#7094B8',
    outfitAccent: '#FBCFE8',
    hairStyle: 'gehlee-ball-night',
    outfitStyle: 'gehlee-ball-night',
  },
  {
    id: 'mikee-christmas-yoga',
    housemateId: 'mikee',
    name: 'Christmas Yoga',
    subtitle: 'Mikee · Epic Skin',
    description: 'Santa hat, fur-trimmed red tank, festive patterned leggings & signature squat-walk.',
    price: 10000,
    accent: '#9333EA',
    hair: '#3A2820',
    primary: '#DC2626',
    stripe: '#FFFFFF',
    pants: '#2E7D4F',
    outfitAccent: '#FFFFFF',
    hairStyle: 'mikee-christmas-yoga',
    outfitStyle: 'mikee-christmas-yoga',
  },
  {
    id: 'ronnie-mang-kanor',
    housemateId: 'ronnie',
    name: 'Mang Kanor',
    subtitle: 'Ronnie · Player Skin',
    description: 'Shirtless bare-chest summer look with dark blue pants & white sneakers.',
    price: 7000,
    accent: '#D92654',
    hair: '#231E1C',
    primary: '#FED7AA',
    stripe: '#D49A6A',
    pants: '#254275',
    outfitAccent: '#FFFFFF',
    hairStyle: 'wavy-long',
    outfitStyle: 'white-tank-pants',
  },
  {
    id: 'allen-kalbo',
    housemateId: 'allen',
    name: 'Allen Kalbo',
    subtitle: 'Allen · Housemate Skin',
    description: 'Clean bald head shine with crisp black t-shirt & dark trousers.',
    price: 8000,
    accent: '#1F2024',
    hair: '#F3BC92',
    primary: '#1F2024',
    stripe: '#111215',
    pants: '#33353A',
    outfitAccent: '#FFFFFF',
    hairStyle: 'allen-bald',
    outfitStyle: 'black-tee-pants',
  },
  {
    id: 'primo-direk',
    housemateId: 'primo',
    name: 'Direk Primo',
    subtitle: 'Primo · Housemate Skin',
    description: 'Director fit: sleek black long-sleeve shirt & crisp white pants.',
    price: 5000,
    accent: '#334155',
    hair: '#2D2421',
    primary: '#1F2024',
    stripe: '#3F3F46',
    pants: '#F8FAFC',
    outfitAccent: '#FFFFFF',
    hairStyle: 'primo-shaggy',
    outfitStyle: 'black-longsleeve-white-pants',
  },
  {
    id: 'nathan-papa-geng-geng',
    housemateId: 'nathan',
    name: 'Papa Geng Geng',
    subtitle: 'Nathan · Housemate Skin',
    description: 'Flowing white draped robe, rope sash belt, sandals & long middle-part hair.',
    price: 10000,
    accent: '#B45309',
    hair: '#231E1C',
    primary: '#F8F5EE',
    stripe: '#C8A878',
    pants: '#F8F5EE',
    outfitAccent: '#7C4A26',
    hairStyle: 'nathan-papa-geng-geng',
    outfitStyle: 'nathan-papa-geng-geng',
  },
  {
    id: 'jeo-ipis',
    housemateId: 'jeo',
    name: 'Ipis Skin',
    subtitle: 'Jeo · Guardian Skin',
    description: 'Full red paisley bandana headwrap with white tee, brown belt & mop.',
    price: 10000,
    accent: '#DC2626',
    hair: '#25211F',
    primary: '#FFFFFF',
    stripe: '#DC2626',
    pants: '#3E5C82',
    outfitAccent: '#DC2626',
    hairStyle: 'wavy-long',
    outfitStyle: 'tee-khaki',
  },
  {
    id: 'jeo-ball-night',
    housemateId: 'jeo',
    name: 'Jeo Ball Night',
    subtitle: 'Jeo · Guardian Gala Skin',
    description: 'Crisp white tuxedo blazer, low ponytail, black dress shoes & gala mop.',
    price: 10000,
    accent: '#0F172A',
    hair: '#25211F',
    primary: '#FFFFFF',
    stripe: '#E2E8F0',
    pants: '#FFFFFF',
    outfitAccent: '#1F2024',
    hairStyle: 'wavy-long',
    outfitStyle: 'tee-khaki',
  },
];

export function applyEquippedSkinToProfile(
  profile: HousemateProfile,
  equippedByHousemate?: Record<string, string>,
): HousemateProfile {
  if (!equippedByHousemate) return profile;
  const skinId = equippedByHousemate[profile.id];
  if (!skinId) return profile;
  const skin = SHOP_SKINS.find((s) => s.id === skinId && s.housemateId === profile.id);
  if (!skin) return profile;
  return {
    ...profile,
    hair: skin.hair,
    primary: skin.primary,
    stripe: skin.stripe,
    pants: skin.pants,
    accent: skin.outfitAccent,
    hairStyle: skin.hairStyle,
    outfitStyle: skin.outfitStyle,
  };
}

export const ACHIEVEMENT_TRACKS: AchievementTrack[] = [
  {
    id: 'hug-mastery',
    trackTitle: 'Hug Mastery',
    taskSummary: 'Land total hugs across rounds',
    statKey: 'totalHugs',
    accent: '#D92654',
    tiers: [
      {
        id: 'hug-lv1',
        trackId: 'hug-mastery',
        level: 1,
        title: 'First Contact',
        threshold: 1,
        coinReward: 10,
        description: 'Land your very first housemate hug',
        accent: '#3B82F6',
        kuyaLine: 'Magaling! Una mong yakap sa bahay ay naitala na.',
      },
      {
        id: 'hug-lv2',
        trackId: 'hug-mastery',
        level: 2,
        title: 'Mr. Hugger',
        threshold: 10,
        coinReward: 20,
        description: 'Reach 10 total hugs',
        accent: '#2563EB',
        kuyaLine: 'Ikaw na nga si Mr. Hugger ng bahay ni Kuya!',
      },
      {
        id: 'hug-lv3',
        trackId: 'hug-mastery',
        level: 3,
        title: 'Huggerist',
        threshold: 50,
        coinReward: 40,
        description: 'Reach 50 total hugs',
        accent: '#EA580C',
        kuyaLine: 'Limampung yakap na! Isa ka nang tunay na Huggerist.',
      },
      {
        id: 'hug-lv4',
        trackId: 'hug-mastery',
        level: 4,
        title: 'Master of Touchy',
        threshold: 100,
        coinReward: 75,
        description: 'Reach 100 total hugs',
        accent: '#E11D48',
        kuyaLine: 'Isang daang yakap! Master of Touchy na ang tawag sa iyo.',
      },
      {
        id: 'hug-lv5',
        trackId: 'hug-mastery',
        level: 5,
        title: 'Mr. Clingy',
        threshold: 300,
        coinReward: 130,
        description: 'Reach 300 total hugs',
        accent: '#7C3AED',
        kuyaLine: 'Hindi ka na mapigilan—ikaw na si Mr. Clingy!',
      },
      {
        id: 'hug-lv6',
        trackId: 'hug-mastery',
        level: 6,
        title: 'Grandmaster of the Unwanted Hug',
        threshold: 1000,
        coinReward: 300,
        description: 'Reach 1,000 total hugs',
        accent: '#D97706',
        kuyaLine: 'Isa libong yakap! Opisyal kang Grandmaster of the Unwanted Hug!',
      },
    ],
  },
  {
    id: 'ship-gehlee',
    trackTitle: 'Ship Hunter & Gehlee',
    taskSummary: 'Hug Gold Gehlee past Jeo',
    statKey: 'gehleeHugs',
    accent: '#D97706',
    tiers: [
      {
        id: 'ship-lv1',
        trackId: 'ship-gehlee',
        level: 1,
        title: 'Hug Gehlee',
        threshold: 1,
        coinReward: 20,
        description: 'Hug Gold Gehlee 1 time',
        accent: '#F59E0B',
        kuyaLine: 'Nalusutan mo si Jeo at nayakap si Gehlee!',
      },
      {
        id: 'ship-lv2',
        trackId: 'ship-gehlee',
        level: 2,
        title: 'Ship Hunter',
        threshold: 5,
        coinReward: 45,
        description: 'Hug Gold Gehlee 5 times',
        accent: '#D97706',
        kuyaLine: 'Saktong diskarte, Ship Hunter! Kilig moments unlocked.',
      },
      {
        id: 'ship-lv3',
        trackId: 'ship-gehlee',
        level: 3,
        title: 'Touchy Shipper',
        threshold: 15,
        coinReward: 90,
        description: 'Hug Gold Gehlee 15 times',
        accent: '#E83663',
        kuyaLine: 'Labinlimang beses nang nahuli ang Gold moment!',
      },
      {
        id: 'ship-lv4',
        trackId: 'ship-gehlee',
        level: 4,
        title: 'Zero Boundaries Unlocked',
        threshold: 50,
        coinReward: 200,
        description: 'Hug Gold Gehlee 50 times',
        accent: '#B45309',
        kuyaLine: 'Zero Boundaries Unlocked! Kahit bantay sarado, panalo ka pa rin!',
      },
    ],
  },
  {
    id: 'dodger-king',
    trackTitle: 'Dodger King',
    taskSummary: 'Win a round with 0 Jeo hits',
    statKey: 'dodgerWins',
    accent: '#059669',
    tiers: [
      {
        id: 'dodger-lv1',
        trackId: 'dodger-king',
        level: 1,
        title: 'Dodger King I',
        threshold: 1,
        coinReward: 30,
        description: 'Finish 1 round without getting bonked by Jeo',
        accent: '#10B981',
        kuyaLine: 'Walang sapak mula kay Jeo! Malinis ang takbo mo sa bahay.',
      },
      {
        id: 'dodger-lv2',
        trackId: 'dodger-king',
        level: 2,
        title: 'Dodger King II',
        threshold: 5,
        coinReward: 65,
        description: 'Finish 5 rounds with 0 Jeo hits',
        accent: '#059669',
        kuyaLine: 'Limang malinis na panalo! Bihasa ka na sa pag-iwas kay Jeo.',
      },
      {
        id: 'dodger-lv3',
        trackId: 'dodger-king',
        level: 3,
        title: 'Dodger King III',
        threshold: 10,
        coinReward: 120,
        description: 'Finish 10 rounds with 0 Jeo hits',
        accent: '#047857',
        kuyaLine: 'Sampung beses nang nakatakas nang walang galos—Dodger King!',
      },
      {
        id: 'dodger-lv4',
        trackId: 'dodger-king',
        level: 4,
        title: 'Untouchable Dodger King',
        threshold: 50,
        coinReward: 260,
        description: 'Finish 50 rounds with 0 Jeo hits',
        accent: '#065F46',
        kuyaLine: 'Limampung panalong walang sapak ni Jeo! Alamat ka sa pag-iwas!',
      },
    ],
  },
  {
    id: 'touchy-streak',
    trackTitle: 'Touchy Streak',
    taskSummary: 'Chain quick back-to-back hugs (2x+)',
    statKey: 'comboHugs',
    accent: '#E11D48',
    tiers: [
      {
        id: 'touchy-lv1',
        trackId: 'touchy-streak',
        level: 1,
        title: 'Touchy',
        threshold: 5,
        coinReward: 15,
        description: 'Land 5 combo hugs',
        accent: '#F43F5E',
        kuyaLine: 'Ang bilis ng kamay! Touchy badge ay para sa iyo.',
      },
      {
        id: 'touchy-lv2',
        trackId: 'touchy-streak',
        level: 2,
        title: 'Combo Clinger',
        threshold: 25,
        coinReward: 40,
        description: 'Land 25 combo hugs',
        accent: '#E11D48',
        kuyaLine: 'Sunod-sunod ang yakap! Tuloy-tuloy ang magandang ritmo.',
      },
      {
        id: 'touchy-lv3',
        trackId: 'touchy-streak',
        level: 3,
        title: 'Hug Tornado',
        threshold: 100,
        coinReward: 110,
        description: 'Land 100 combo hugs',
        accent: '#9F1239',
        kuyaLine: 'Parang ipu-ipo sa bilis ng yakap—kamangha-mangha!',
      },
    ],
  },
  {
    id: 'house-sweeper',
    trackTitle: 'House Sweeper',
    taskSummary: 'Clear full 10-housemate rounds',
    statKey: 'gamesWon',
    accent: '#244EC2',
    tiers: [
      {
        id: 'sweep-lv1',
        trackId: 'house-sweeper',
        level: 1,
        title: 'House Sweeper',
        threshold: 1,
        coinReward: 20,
        description: 'Win 1 full round',
        accent: '#3B82F6',
        kuyaLine: 'Matagumpay mong nayakap ang lahat ng housemates!',
      },
      {
        id: 'sweep-lv2',
        trackId: 'house-sweeper',
        level: 2,
        title: 'Big Winner Vibes',
        threshold: 10,
        coinReward: 65,
        description: 'Win 10 full rounds',
        accent: '#244EC2',
        kuyaLine: 'Sampung panalo sa loob ng bahay—Big Winner energy!',
      },
      {
        id: 'sweep-lv3',
        trackId: 'house-sweeper',
        level: 3,
        title: 'House Legend',
        threshold: 50,
        coinReward: 175,
        description: 'Win 50 full rounds',
        accent: '#1E3A8A',
        kuyaLine: 'Limampung panalo! Ikaw ang hari ng Confession Room.',
      },
    ],
  },
  {
    id: 'speed-hugger',
    trackTitle: '3-Star Rush',
    taskSummary: 'Finish rounds fast for 3 stars',
    statKey: 'threeStarWins',
    accent: '#7C3AED',
    tiers: [
      {
        id: 'speed-lv1',
        trackId: 'speed-hugger',
        level: 1,
        title: 'Quick Hands',
        threshold: 1,
        coinReward: 25,
        description: 'Earn 1 three-star clear',
        accent: '#8B5CF6',
        kuyaLine: 'Napakabilis mong natapos ang task para sa tatlong bituin!',
      },
      {
        id: 'speed-lv2',
        trackId: 'speed-hugger',
        level: 2,
        title: 'Speed Clinger',
        threshold: 10,
        coinReward: 85,
        description: 'Earn 10 three-star clears',
        accent: '#7C3AED',
        kuyaLine: 'Walang sinasayang na segundo! Napakahusay ng iyong bilis.',
      },
      {
        id: 'speed-lv3',
        trackId: 'speed-hugger',
        level: 3,
        title: 'Flash of Kuya',
        threshold: 50,
        coinReward: 200,
        description: 'Earn 50 three-star clears',
        accent: '#5B21B6',
        kuyaLine: 'Parang kidlat sa loob ng bahay—saludo ako sa bilis mo!',
      },
    ],
  },
  {
    id: 'pantry-raider',
    trackTitle: 'Pantry Raider',
    taskSummary: 'Collect Coffee & house power-ups',
    statKey: 'powerupsCollected',
    accent: '#B45309',
    tiers: [
      {
        id: 'pantry-lv1',
        trackId: 'pantry-raider',
        level: 1,
        title: 'Cappy Sipper',
        threshold: 10,
        coinReward: 15,
        description: 'Collect 10 house power-ups',
        accent: '#F59E0B',
        kuyaLine: 'Mukhang nagustuhan mo ang kape at snacks sa bahay!',
      },
      {
        id: 'pantry-lv2',
        trackId: 'pantry-raider',
        level: 2,
        title: 'Snack Hunter',
        threshold: 50,
        coinReward: 50,
        description: 'Collect 50 house power-ups',
        accent: '#D97706',
        kuyaLine: 'Limampung power-ups na ang nakuha mo—matinding diskarte!',
      },
      {
        id: 'pantry-lv3',
        trackId: 'pantry-raider',
        level: 3,
        title: 'Pantry VIP',
        threshold: 150,
        coinReward: 130,
        description: 'Collect 150 house power-ups',
        accent: '#92400E',
        kuyaLine: 'Lahat ng kape, pizza, at donut ay sa iyo na—Pantry VIP!',
      },
    ],
  },
];

export const ALL_ACHIEVEMENT_TIERS: AchievementTier[] = ACHIEVEMENT_TRACKS.flatMap(
  (t) => t.tiers,
);

export function getTrackStatValue(stats: CareerStats, track: AchievementTrack): number {
  return stats[track.statKey] ?? 0;
}

export function getClaimableTiers(stats: CareerStats): AchievementTier[] {
  const claimed = new Set(stats.claimedBadgeIds);
  const ready: AchievementTier[] = [];
  for (const track of ACHIEVEMENT_TRACKS) {
    const val = getTrackStatValue(stats, track);
    for (const tier of track.tiers) {
      if (val >= tier.threshold && !claimed.has(tier.id)) {
        ready.push(tier);
      }
    }
  }
  return ready;
}

export function getHighestUnlockedBadgeTitle(stats: CareerStats): string | null {
  let best: AchievementTier | null = null;
  for (const track of ACHIEVEMENT_TRACKS) {
    const val = getTrackStatValue(stats, track);
    for (const tier of track.tiers) {
      if (val >= tier.threshold && (!best || tier.level >= best.level)) {
        best = tier;
      }
    }
  }
  return best ? best.title : null;
}

// Legacy list kept for compatibility
export const ACHIEVEMENT_BADGES: AchievementBadge[] = ACHIEVEMENT_TRACKS[0].tiers.map((t) => ({
  id: t.id,
  title: t.title,
  threshold: t.threshold,
  subtitle: t.description,
  accent: t.accent,
}));

export const RONNIE_START_LINES = ['Hug time!', 'Ready na!', 'Here I come!'];
export const RONNIE_MISS_LINES = ['Whoa!', 'Almost!', 'Missed!'];
export const RONNIE_BONK_LINES = ['Aray!', 'Ouch, Jeo!', 'Whoa!'];

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, seconds);
  if (safe < 10) return `${safe.toFixed(1)}s`;
  if (safe < 60) return `${Math.ceil(safe)}s`;
  const totalSec = Math.ceil(safe);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatClearTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  if (safe < 60) return `${safe.toFixed(1)}s`;
  const mins = Math.floor(safe / 60);
  const rem = safe - mins * 60;
  const whole = Math.floor(rem);
  const tenths = Math.floor((rem - whole) * 10);
  return `${mins}:${whole.toString().padStart(2, '0')}.${tenths}`;
}
