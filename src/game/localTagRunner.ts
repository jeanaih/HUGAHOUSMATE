import {
  HOUSEMATE_PROFILES,
  NAV_EDGES,
  NAV_NODES,
  NPC_PROFILES,
  PLAYER_RADIUS,
  PLAYER_RUN_SPEED,
  PLAYER_WALK_SPEED,
  STAMINA_DRAIN_PER_SEC,
  STAMINA_REGEN_IDLE,
  STAMINA_REGEN_WALK,
} from './config';
import type { CustomCharacterConfig } from './customCharacter';
import type {
  MultiplayerMatchResult,
  MultiplayerPlayerState,
  MultiplayerRole,
  MultiplayerSnapshot,
  SpecialAbilityKind,
} from './multiplayerTypes';
import { computeCamera, HouseRenderer, type CameraState } from './renderer';
import { sound } from './sound';
import type { DoorEntity, NavNode, Vec2 } from './types';
import {
  clamp,
  createMultiplayerDoors,
  directionFromVec,
  getCurrentRoomLabel,
  hasLineOfSight,
  isInsideWalkableHouseZone,
  resolveWorldAndObstacles,
} from './worldPhysics';

export const LOCAL_TAG_UID = 'local-tag-player';

export interface LocalTagStartOptions {
  characterId: string;
  customAvatar?: CustomCharacterConfig;
  displayName: string;
  equippedSkins: Record<string, string>;
  totalPlayers: number; // 4..18 (default 18 = all housemates present)
  chaserCount: number; // 1..4
  playerRole: 'tag_runner' | 'tag_chaser';
  durationSec: number; // 60 | 120 | 180 | 300
}

interface BotMemory {
  thinkTimer: number;
  targetNodeId: string | null;
  nextNodeId: string | null;
  lastX: number;
  lastY: number;
  stuckTimer: number;
  escapeTimer: number;
  escapeAngle: number;
  wanderBiasAngle: number;
}

const ALL_CAST_IDS: string[] = [
  'ronnie',
  'jeo',
  ...HOUSEMATE_PROFILES.map((h) => h.id),
  ...NPC_PROFILES.map((n) => n.id),
];

const CAST_NAMES: Record<string, string> = {
  ronnie: 'Ronnie',
  jeo: 'Jeo',
  ...Object.fromEntries(HOUSEMATE_PROFILES.map((h) => [h.id, h.name])),
  ...Object.fromEntries(NPC_PROFILES.map((n) => [n.id, n.name])),
};

// Exclude Activity & Confession rooms in Tag mode because those doors stay locked
const TAG_NAV_NODES: NavNode[] = NAV_NODES.filter(
  (n) => n.privateZone !== 'activity' && n.privateZone !== 'confession',
);
const TAG_NAV_MAP = new Map<string, NavNode>(TAG_NAV_NODES.map((n) => [n.id, n]));
const TAG_NAV_ADJ = new Map<string, string[]>();
for (const n of TAG_NAV_NODES) TAG_NAV_ADJ.set(n.id, []);
for (const [a, b] of NAV_EDGES) {
  if (TAG_NAV_MAP.has(a) && TAG_NAV_MAP.has(b)) {
    TAG_NAV_ADJ.get(a)!.push(b);
    TAG_NAV_ADJ.get(b)!.push(a);
  }
}

// 18 verified 100% indoor walkable spawn slots spread cleanly across the real house rooms
const SPAWN_SLOTS: Vec2[] = [
  { x: 1000, y: 1865 }, // Living Area South (player default open spot)
  { x: 735, y: 650 }, // Long Hallway Mid
  { x: 505, y: 635 }, // Boys' Bedroom North
  { x: 505, y: 865 }, // Boys' Bedroom South
  { x: 505, y: 1055 }, // Girls' Bedroom North
  { x: 505, y: 1260 }, // Girls' Bedroom South
  { x: 560, y: 420 }, // Storage Room
  { x: 735, y: 434 }, // Hallway Upper
  { x: 735, y: 1040 }, // Hallway Mid-Lower
  { x: 886, y: 1262 }, // Bath Hallway West
  { x: 1168, y: 1280 }, // Laundry Top
  { x: 1212, y: 1420 }, // Laundry Passage
  { x: 1345, y: 1620 }, // Gym Upper
  { x: 1345, y: 1840 }, // Gym Lower
  { x: 1160, y: 1525 }, // Living North
  { x: 520, y: 1525 }, // Kitchen Mid
  { x: 395, y: 1745 }, // Dining Mid
  { x: 155, y: 1765 }, // External Den Center
];

const FALLBACK_INDOOR_SPAWN: Vec2 = { x: 1000, y: 1865 };

function findNearestNavNode(x: number, y: number): NavNode {
  let best = TAG_NAV_NODES[0];
  let bestDist = Infinity;
  for (const n of TAG_NAV_NODES) {
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = n;
    }
  }
  return best;
}

function findNextNodeBFS(startId: string, goalId: string): string | null {
  if (startId === goalId) return goalId;
  const visited = new Set<string>([startId]);
  const parent = new Map<string, string>();
  const queue: string[] = [startId];
  let found = false;

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr === goalId) {
      found = true;
      break;
    }
    const nbrs = TAG_NAV_ADJ.get(curr) ?? [];
    for (const next of nbrs) {
      if (visited.has(next)) continue;
      visited.add(next);
      parent.set(next, curr);
      queue.push(next);
    }
  }
  if (!found) return null;

  let step = goalId;
  while (parent.has(step) && parent.get(step) !== startId) {
    step = parent.get(step)!;
  }
  return step;
}

function ensureInsideHouse(p: { x: number; y: number; radius: number }, doors: DoorEntity[]): void {
  resolveWorldAndObstacles(p, doors);
  if (!isInsideWalkableHouseZone(p.x, p.y)) {
    const nearest = findNearestNavNode(p.x, p.y);
    p.x = nearest.x;
    p.y = nearest.y;
    resolveWorldAndObstacles(p, doors);
  }
}

function createEmptyPlayer(opts: {
  uid: string;
  displayName: string;
  characterId: string;
  customAvatar?: CustomCharacterConfig;
  equippedSkins: Record<string, string>;
  role: MultiplayerRole;
  spawn: Vec2;
  isHost?: boolean;
}): MultiplayerPlayerState {
  return {
    uid: opts.uid,
    displayName: opts.displayName,
    characterId: opts.characterId,
    customAvatar: opts.customAvatar,
    equippedSkins: opts.equippedSkins,
    ready: true,
    isHost: Boolean(opts.isHost),
    x: opts.spawn.x,
    y: opts.spawn.y,
    vx: 0,
    vy: 0,
    radius: PLAYER_RADIUS,
    direction: 'front',
    animTime: 0,
    isMoving: false,
    isRunning: false,
    stamina: 100,
    staminaExhausted: false,
    role: opts.role,
    hugged: false,
    huggedByName: null,
    isOut: false,
    stunTimer: 0,
    hugTimer: 0,
    hugCooldown: 0,
    pushCooldown: 0,
    turboTimer: 0,
    activeSpotId: null,
    activityKind: null,
    isSeated: false,
    isLying: false,
    inBed: false,
    isSleeping: false,
    isCooking: false,
    isEating: false,
    isWashingDishes: false,
    isDoingLaundry: false,
    isLiftingDumbbell: false,
    onTreadmill: false,
    inSauna: false,
    isMopping: false,
    matchHugs: 0,
    matchGehleeHugs: 0,
    matchBonks: 0,
    matchTags: 0,
    bubble:
      opts.role === 'tag_chaser'
        ? { text: 'Ako ang TAYA! 🔥', ttl: 2.5, maxTtl: 2.5, tone: 'danger' }
        : { text: 'Takbo na! 🏃', ttl: 2.2, maxTtl: 2.2, tone: 'neutral' },
  };
}

export class LocalTagRunner {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private renderer = new HouseRenderer();
  private viewW = 1280;
  private viewH = 720;
  private dpr = 1;
  private rafId: number | null = null;
  private lastFrameMs = 0;
  private worldTime = 0;
  private snapTimer = 0;

  private players: MultiplayerPlayerState[] = [];
  private botMemory = new Map<string, BotMemory>();
  private doors: DoorEntity[] = [];
  private status: 'playing' | 'ended' = 'playing';
  private durationSec = 120;
  private timeLeft = 120;
  private announcement: string | null = null;
  private announcementTimer = 0;
  private lastOpts: LocalTagStartOptions | null = null;
  private camera: CameraState | null = null;

  private keys = new Set<string>();
  private joystickX = 0;
  private joystickY = 0;
  private sprintTouch = false;
  private lastRoomLabel = '';

  constructor(
    private callbacks: {
      onState: (snap: MultiplayerSnapshot | null) => void;
      onEnded: (result: MultiplayerMatchResult) => void;
      onRoomLabel?: (label: string) => void;
    },
  ) {}

  public start(opts: LocalTagStartOptions): void {
    this.lastOpts = opts;
    const total = clamp(Math.floor(opts.totalPlayers || 18), 4, ALL_CAST_IDS.length);
    const chasersWanted = clamp(Math.floor(opts.chaserCount || 2), 1, Math.max(1, total - 1));

    this.doors = createMultiplayerDoors('tag', false);
    this.botMemory.clear();
    this.players = [];
    this.status = 'playing';
    this.durationSec = clamp(opts.durationSec || 120, 60, 300);
    this.timeLeft = this.durationSec;

    // Shuffle spawn slots so matches feel varied while player always gets a clear indoor spot
    const shuffledSpawns = [...SPAWN_SLOTS];
    for (let i = shuffledSpawns.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledSpawns[i], shuffledSpawns[j]] = [shuffledSpawns[j], shuffledSpawns[i]];
    }

    const playerSpawn = shuffledSpawns[0] ?? FALLBACK_INDOOR_SPAWN;
    const localPlayer = createEmptyPlayer({
      uid: LOCAL_TAG_UID,
      displayName: opts.displayName || 'You',
      characterId: opts.characterId,
      customAvatar: opts.customAvatar,
      equippedSkins: opts.equippedSkins,
      role: opts.playerRole,
      spawn: playerSpawn,
      isHost: true,
    });
    ensureInsideHouse(localPlayer, this.doors);
    this.players.push(localPlayer);
    this.camera = computeCamera(this.viewW, this.viewH, localPlayer.x, localPlayer.y, null, 1);

    // Shuffle cast and pick remaining AI participants
    const others = ALL_CAST_IDS.filter((id) => id !== opts.characterId);
    for (let i = others.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [others[i], others[j]] = [others[j], others[i]];
    }
    const chosenIds = others.slice(0, total - 1);

    // Keep AI chasers from spawning immediately on top of a runner player
    const availableBotSpawns = shuffledSpawns.slice(1).sort((a, b) => {
      const da = Math.hypot(a.x - localPlayer.x, a.y - localPlayer.y);
      const db = Math.hypot(b.x - localPlayer.x, b.y - localPlayer.y);
      return db - da;
    });

    const aiChasersNeeded = opts.playerRole === 'tag_chaser' ? chasersWanted - 1 : chasersWanted;
    chosenIds.forEach((cid, i) => {
      const isChaser = i < aiChasersNeeded;
      const spawnPoolIndex = isChaser
        ? i % availableBotSpawns.length
        : (availableBotSpawns.length - 1 - (i % availableBotSpawns.length) + availableBotSpawns.length) %
          availableBotSpawns.length;
      const spawn = availableBotSpawns[spawnPoolIndex] ?? FALLBACK_INDOOR_SPAWN;
      const botUid = `bot-tag-${cid}-${i}`;
      const bot = createEmptyPlayer({
        uid: botUid,
        displayName: `${CAST_NAMES[cid] ?? cid} (AI)`,
        characterId: cid,
        equippedSkins: { ...opts.equippedSkins },
        role: isChaser ? 'tag_chaser' : 'tag_runner',
        spawn: { x: spawn.x, y: spawn.y },
      });
      ensureInsideHouse(bot, this.doors);
      this.players.push(bot);
      const ang = Math.random() * Math.PI * 2;
      this.botMemory.set(botUid, {
        thinkTimer: 0.2 + Math.random() * 0.5,
        targetNodeId: null,
        nextNodeId: null,
        lastX: bot.x,
        lastY: bot.y,
        stuckTimer: 0,
        escapeTimer: 0,
        escapeAngle: ang,
        wanderBiasAngle: ang,
      });
    });

    this.announcement =
      opts.playerRole === 'tag_chaser'
        ? `Solo Habulan! Tag all ${total - chasersWanted} Runners!`
        : `Solo Habulan! Survive ${chasersWanted} Taya Chaser${chasersWanted > 1 ? 's' : ''}!`;
    this.announcementTimer = 4;

    this.emitSnapshot();
  }

  public restart(): void {
    if (this.lastOpts) this.start(this.lastOpts);
  }

  public stop(): void {
    this.detachCanvas();
    this.players = [];
    this.callbacks.onState(null);
  }

  public attachCanvas(canvas: HTMLCanvasElement, width: number, height: number): void {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resize(width, height);
    if (this.rafId === null) {
      this.lastFrameMs = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  public detachCanvas(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.canvas = null;
    this.ctx = null;
  }

  public resize(width: number, height: number): void {
    this.viewW = Math.max(320, Math.floor(width));
    this.viewH = Math.max(240, Math.floor(height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!this.canvas) return;
    this.canvas.width = Math.floor(this.viewW * this.dpr);
    this.canvas.height = Math.floor(this.viewH * this.dpr);
    this.canvas.style.width = `${this.viewW}px`;
    this.canvas.style.height = `${this.viewH}px`;
  }

  public setKey(code: string, down: boolean): void {
    if (down) this.keys.add(code);
    else this.keys.delete(code);
  }

  public setJoystick(dx: number, dy: number): void {
    this.joystickX = clamp(dx, -1, 1);
    this.joystickY = clamp(dy, -1, 1);
  }

  public setSprintTouch(held: boolean): void {
    this.sprintTouch = held;
  }

  public clearInputs(): void {
    this.keys.clear();
    this.joystickX = 0;
    this.joystickY = 0;
    this.sprintTouch = false;
  }

  public triggerTagAction(): void {
    if (this.status !== 'playing') return;
    const local = this.players.find((p) => p.uid === LOCAL_TAG_UID);
    if (!local || local.role !== 'tag_chaser' || local.hugCooldown > 0) return;
    this.tryPerformTag(local);
  }

  public triggerSpecial(kind: SpecialAbilityKind): void {
    if (this.status !== 'playing') return;
    const local = this.players.find((p) => p.uid === LOCAL_TAG_UID);
    if (!local || local.isOut) return;

    if (kind === 'jeo_clean' && local.characterId === 'jeo') {
      local.isMopping = !local.isMopping;
      if (local.isMopping) {
        sound.playMopClean();
        local.bubble = { text: 'Linis mode! 🧹✨', ttl: 1.8, maxTtl: 1.8, tone: 'boost' };
      } else {
        local.bubble = { text: 'Done cleaning!', ttl: 1.2, maxTtl: 1.2, tone: 'neutral' };
      }
      this.emitSnapshot();
      return;
    }

    if (kind === 'gehlee_voice' && local.characterId === 'gehlee') {
      const jeo = this.players.find(
        (p) =>
          p.uid !== local.uid &&
          p.characterId === 'jeo' &&
          !p.isOut &&
          Math.hypot(p.x - local.x, p.y - local.y) <= 185,
      );
      if (!jeo) return;
      sound.playGehleeJeyowah();
      local.bubble = { text: 'GEHLEEYAH! 💗', ttl: 2.2, maxTtl: 2.2, tone: 'love' };
      jeo.bubble = { text: 'Po?! Gehlee?! 🧹😳', ttl: 2.0, maxTtl: 2.0, tone: 'alert' };
      this.emitSnapshot();
    }
  }

  private tryPerformTag(chaser: MultiplayerPlayerState): boolean {
    if (this.status !== 'playing') return false;
    chaser.hugCooldown = 0.55;
    let best: MultiplayerPlayerState | null = null;
    let bestDist = chaser.uid === LOCAL_TAG_UID ? 62 : 52;
    for (const p of this.players) {
      if (p.uid === chaser.uid || p.role !== 'tag_runner' || p.isOut) continue;
      const d = Math.hypot(p.x - chaser.x, p.y - chaser.y);
      if (d <= bestDist) {
        bestDist = d;
        best = p;
      }
    }
    if (!best) return false;
    best.isOut = true;
    best.role = 'tag_out';
    best.hugged = true;
    best.huggedByName = chaser.displayName;
    best.stunTimer = 0.65;
    best.bubble = { text: 'Huli! OUT! 😱', ttl: 2.2, maxTtl: 2.2, tone: 'danger' };
    chaser.matchTags += 1;
    chaser.hugTimer = 0.25;
    chaser.bubble = {
      text: `Tagged ${best.displayName.replace(' (AI)', '')}! 🔥`,
      ttl: 1.6,
      maxTtl: 1.6,
      tone: 'boost',
    };

    const remainingRunners = this.players.filter((p) => p.role === 'tag_runner' && !p.isOut);
    if (remainingRunners.length === 0) {
      this.finishMatch(
        'chasers',
        'Chasers Caught Everyone!',
        'All runners were tagged out before time ran out!',
      );
    }
    return true;
  }

  private readPlayerInput(): { mx: number; my: number; sprint: boolean } {
    let mx = this.joystickX;
    let my = this.joystickY;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;
    const mag = Math.hypot(mx, my);
    if (mag > 1) {
      mx /= mag;
      my /= mag;
    }
    const sprint =
      this.sprintTouch || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    return { mx, my, sprint };
  }

  private steerWithFeelers(
    bot: MultiplayerPlayerState,
    dirX: number,
    dirY: number,
    lookDist = 34,
  ): { x: number; y: number } {
    const baseLen = Math.hypot(dirX, dirY);
    if (baseLen < 0.01) return { x: 0, y: 0 };
    const nx = dirX / baseLen;
    const ny = dirY / baseLen;
    const baseAngle = Math.atan2(ny, nx);
    const offsets = [0, 0.55, -0.55, 1.05, -1.05, 1.57, -1.57, 2.2, -2.2];

    for (const off of offsets) {
      const a = baseAngle + off;
      const tx = bot.x + Math.cos(a) * lookDist;
      const ty = bot.y + Math.sin(a) * lookDist;
      if (
        isInsideWalkableHouseZone(tx, ty) &&
        hasLineOfSight(bot.x, bot.y, tx, ty, this.doors, bot.radius * 0.55)
      ) {
        return { x: Math.cos(a), y: Math.sin(a) };
      }
    }
    // Fallback toward closest known indoor node
    const safe = findNearestNavNode(bot.x, bot.y);
    const sx = safe.x - bot.x;
    const sy = safe.y - bot.y;
    const sl = Math.hypot(sx, sy) || 1;
    return { x: sx / sl, y: sy / sl };
  }

  private pickFleeNode(bot: MultiplayerPlayerState, chasers: MultiplayerPlayerState[]): NavNode {
    const myNode = findNearestNavNode(bot.x, bot.y);
    const nbrs = TAG_NAV_ADJ.get(myNode.id) ?? [];
    let bestNode: NavNode = myNode;
    let bestScore = -Infinity;

    // Evaluate all indoor nodes favoring open well-connected rooms far from chasers
    for (const node of TAG_NAV_NODES) {
      const degree = (TAG_NAV_ADJ.get(node.id) ?? []).length;
      const myDist = Math.hypot(node.x - bot.x, node.y - bot.y);
      let minChaserDist = Infinity;
      let chaserPenalty = 0;
      for (const c of chasers) {
        const d = Math.hypot(node.x - c.x, node.y - c.y);
        if (d < minChaserDist) minChaserDist = d;
        chaserPenalty += 180 / Math.max(60, d);
      }
      // Prefer adjacent nodes when fleeing immediately, and penalize dead-ends when cornered
      const isImmediateAdj = nbrs.includes(node.id) ? 45 : 0;
      const opennessBonus = degree * 28;
      const travelBias = myDist > 60 && myDist < 680 ? 35 : -myDist * 0.08;
      const score = minChaserDist + opennessBonus + isImmediateAdj + travelBias - chaserPenalty * 140;
      if (score > bestScore) {
        bestScore = score;
        bestNode = node;
      }
    }
    return bestNode;
  }

  private computeNavDirection(bot: MultiplayerPlayerState, goalNodeId: string, mem: BotMemory): Vec2 {
    const startNode = findNearestNavNode(bot.x, bot.y);
    if (startNode.id === goalNodeId) {
      const goal = TAG_NAV_MAP.get(goalNodeId);
      if (!goal) return { x: 0, y: 0 };
      const dx = goal.x - bot.x;
      const dy = goal.y - bot.y;
      const l = Math.hypot(dx, dy) || 1;
      return { x: dx / l, y: dy / l };
    }
    const nextId = findNextNodeBFS(startNode.id, goalNodeId);
    mem.nextNodeId = nextId;
    const nextNode = nextId ? TAG_NAV_MAP.get(nextId) : null;
    if (!nextNode) return { x: 0, y: 0 };
    const dx = nextNode.x - bot.x;
    const dy = nextNode.y - bot.y;
    const d = Math.hypot(dx, dy) || 1;
    // If very close to intermediate waypoint, smoothly aim ahead toward start's neighbor or goal
    if (d < 22 && nextId !== goalNodeId) {
      const afterId = findNextNodeBFS(nextId!, goalNodeId);
      const after = afterId ? TAG_NAV_MAP.get(afterId) : null;
      if (after && hasLineOfSight(bot.x, bot.y, after.x, after.y, this.doors, bot.radius * 0.4)) {
        const ax = after.x - bot.x;
        const ay = after.y - bot.y;
        const al = Math.hypot(ax, ay) || 1;
        return { x: ax / al, y: ay / al };
      }
    }
    return { x: dx / d, y: dy / d };
  }

  private stepBot(bot: MultiplayerPlayerState, dt: number): { mx: number; my: number; sprint: boolean } {
    let mem = this.botMemory.get(bot.uid);
    if (!mem) {
      mem = {
        thinkTimer: 0.4,
        targetNodeId: null,
        nextNodeId: null,
        lastX: bot.x,
        lastY: bot.y,
        stuckTimer: 0,
        escapeTimer: 0,
        escapeAngle: Math.random() * Math.PI * 2,
        wanderBiasAngle: Math.random() * Math.PI * 2,
      };
      this.botMemory.set(bot.uid, mem);
    }

    // Track real movement to detect & unstick bots pinned on corners/furniture
    const moved = Math.hypot(bot.x - mem.lastX, bot.y - mem.lastY);
    if (bot.isMoving && moved < 16 * dt) {
      mem.stuckTimer += dt;
    } else {
      mem.stuckTimer = Math.max(0, mem.stuckTimer - dt * 1.5);
    }
    mem.lastX = bot.x;
    mem.lastY = bot.y;

    if (mem.stuckTimer > 0.45) {
      mem.stuckTimer = 0;
      mem.escapeTimer = 0.5;
      const myNode = findNearestNavNode(bot.x, bot.y);
      const nbrs = TAG_NAV_ADJ.get(myNode.id) ?? [];
      if (nbrs.length > 0) {
        mem.targetNodeId = nbrs[Math.floor(Math.random() * nbrs.length)];
      }
      mem.escapeAngle = Math.atan2(myNode.y - bot.y, myNode.x - bot.x) + (Math.random() - 0.5) * 0.9;
    }

    mem.thinkTimer -= dt;
    if (mem.escapeTimer > 0) {
      mem.escapeTimer -= dt;
      const steered = this.steerWithFeelers(bot, Math.cos(mem.escapeAngle), Math.sin(mem.escapeAngle), 36);
      return { mx: steered.x, my: steered.y, sprint: false };
    }

    let rawX = 0;
    let rawY = 0;
    let sprint = false;

    if (bot.role === 'tag_chaser') {
      let target: MultiplayerPlayerState | null = null;
      let bestScore = Infinity;
      for (const other of this.players) {
        if (other.role !== 'tag_runner' || other.isOut) continue;
        const d = Math.hypot(other.x - bot.x, other.y - bot.y);
        const los = hasLineOfSight(bot.x, bot.y, other.x, other.y, this.doors, 3);
        const score = d * (los ? 0.78 : 1.0);
        if (score < bestScore) {
          bestScore = score;
          target = other;
        }
      }

      if (target) {
        const directDist = Math.hypot(target.x - bot.x, target.y - bot.y);
        if (directDist <= 50 && bot.hugCooldown <= 0) {
          this.tryPerformTag(bot);
        }

        const hasLOS =
          directDist < 360 && hasLineOfSight(bot.x, bot.y, target.x, target.y, this.doors, 3);

        if (hasLOS) {
          // Intercept moving runner slightly ahead
          const leadT = clamp(directDist / 290, 0, 0.35);
          const tx = target.x + target.vx * leadT;
          const ty = target.y + target.vy * leadT;
          const dx = tx - bot.x;
          const dy = ty - bot.y;
          const dl = Math.hypot(dx, dy) || 1;
          rawX = dx / dl;
          rawY = dy / dl;
          sprint = directDist < 260 && bot.stamina > 24;
        } else {
          // Route through real doorways via BFS!
          if (mem.thinkTimer <= 0 || !mem.targetNodeId) {
            const targetNode = findNearestNavNode(target.x, target.y);
            mem.targetNodeId = targetNode.id;
            mem.thinkTimer = 0.45 + Math.random() * 0.25;
          }
          const nav = this.computeNavDirection(bot, mem.targetNodeId, mem);
          rawX = nav.x;
          rawY = nav.y;
          sprint = directDist < 300 && bot.stamina > 36;
        }
      }
    } else if (bot.role === 'tag_runner' && !bot.isOut) {
      const chasers = this.players.filter((o) => o.role === 'tag_chaser');
      let closestChaser: MultiplayerPlayerState | null = null;
      let closestDist = Infinity;
      let threatX = 0;
      let threatY = 0;

      for (const c of chasers) {
        const dx = bot.x - c.x;
        const dy = bot.y - c.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < closestDist) {
          closestDist = d;
          closestChaser = c;
        }
        if (d < 360) {
          const los = hasLineOfSight(bot.x, bot.y, c.x, c.y, this.doors, 3);
          const weight = (los ? 1.35 : 0.6) * Math.pow((360 - d) / 360, 1.4);
          threatX += (dx / d) * weight;
          threatY += (dy / d) * weight;
        }
      }

      if (closestChaser && closestDist < 300) {
        const closestLOS = hasLineOfSight(bot.x, bot.y, closestChaser.x, closestChaser.y, this.doors, 3);
        if (mem.thinkTimer <= 0 || !mem.targetNodeId) {
          mem.targetNodeId = this.pickFleeNode(bot, chasers).id;
          mem.thinkTimer = 0.55 + Math.random() * 0.25;
        }
        const nav = this.computeNavDirection(bot, mem.targetNodeId, mem);
        if (closestLOS && closestDist < 190) {
          // Close threat: blend direct evasion with doorway path
          const tl = Math.hypot(threatX, threatY) || 1;
          rawX = (threatX / tl) * 0.68 + nav.x * 0.32;
          rawY = (threatY / tl) * 0.68 + nav.y * 0.32;
        } else {
          // Outrun cleanly through open rooms & doorways
          rawX = nav.x * 0.8 + threatX * 0.2;
          rawY = nav.y * 0.8 + threatY * 0.2;
        }
        sprint = closestDist < 205 && bot.stamina > 18;
      } else {
        // Calm roaming across the house
        if (mem.thinkTimer <= 0 || !mem.targetNodeId) {
          const pick = TAG_NAV_NODES[Math.floor(Math.random() * TAG_NAV_NODES.length)];
          mem.targetNodeId = pick.id;
          mem.thinkTimer = 2.6 + Math.random() * 2.2;
        }
        const nav = this.computeNavDirection(bot, mem.targetNodeId, mem);
        rawX = nav.x * 0.58;
        rawY = nav.y * 0.58;
      }
    } else {
      // Tagged-out ghosts drift gently inside Living / Bedroom rooms
      if (mem.thinkTimer <= 0 || !mem.targetNodeId) {
        const pick = TAG_NAV_NODES[Math.floor(Math.random() * TAG_NAV_NODES.length)];
        mem.targetNodeId = pick.id;
        mem.thinkTimer = 3.5 + Math.random() * 2;
      }
      const nav = this.computeNavDirection(bot, mem.targetNodeId, mem);
      rawX = nav.x * 0.42;
      rawY = nav.y * 0.42;
    }

    // Soft separation from other alive bots so everyone spreads out naturally
    if (!bot.isOut) {
      let sepX = 0;
      let sepY = 0;
      for (const other of this.players) {
        if (other.uid === bot.uid || other.isOut) continue;
        // Chasers shouldn't repel away from runners they're trying to tag!
        if (bot.role === 'tag_chaser' && other.role === 'tag_runner') continue;
        const dx = bot.x - other.x;
        const dy = bot.y - other.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.1 && d < 42) {
          const push = ((42 - d) / 42) * 0.65;
          sepX += (dx / d) * push;
          sepY += (dy / d) * push;
        }
      }
      rawX += sepX;
      rawY += sepY;
    }

    const steered = this.steerWithFeelers(bot, rawX, rawY, 34);
    const mag = Math.hypot(steered.x, steered.y);
    if (mag > 1) {
      return { mx: steered.x / mag, my: steered.y / mag, sprint };
    }
    // Preserve calm wander speed instead of normalizing everything to 1.0
    const rawMag = Math.min(1, Math.hypot(rawX, rawY));
    return { mx: steered.x * rawMag, my: steered.y * rawMag, sprint };
  }

  private finishMatch(winningSide: 'chasers' | 'runners', headline: string, summary: string): void {
    if (this.status === 'ended') return;
    this.status = 'ended';
    const result: MultiplayerMatchResult = {
      mode: 'tag',
      winningSide,
      headline,
      summary,
      durationSec: this.durationSec,
      players: this.players.map((p) => {
        const won =
          winningSide === 'chasers'
            ? p.role === 'tag_chaser'
            : p.role === 'tag_runner' && !p.isOut;
        return {
          uid: p.uid,
          displayName: p.displayName,
          characterId: p.characterId,
          role: p.role,
          hugs: p.matchHugs,
          gehleeHugs: p.matchGehleeHugs,
          bonks: p.matchBonks,
          tags: p.matchTags,
          coinsEarned: won ? 40 : 12,
          won,
        };
      }),
    };
    this.emitSnapshot();
    this.callbacks.onEnded(result);
  }

  private toSnapshot(): MultiplayerSnapshot {
    return {
      code: 'SOLO',
      name: 'Solo Habulan',
      mode: 'tag',
      isPrivate: true,
      status: this.status,
      hostUid: LOCAL_TAG_UID,
      maxPlayers: this.players.length,
      durationSec: this.durationSec,
      timeLeft: Math.max(0, Math.round(this.timeLeft * 10) / 10),
      activityEventUnlocked: false,
      announcement: this.announcement,
      players: this.players,
      doors: this.doors.map((d) => ({
        id: d.id,
        openAmount: d.openAmount,
        lockedForPlayer: d.lockedForPlayer,
      })),
      coffee: { active: false, x: 0, y: 0 },
    };
  }

  private emitSnapshot(): void {
    this.callbacks.onState(this.toSnapshot());
  }

  private step(dt: number): void {
    this.worldTime += dt;
    if (this.announcementTimer > 0) {
      this.announcementTimer -= dt;
      if (this.announcementTimer <= 0) this.announcement = null;
    }

    if (this.status === 'playing') {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 0) {
        this.finishMatch(
          'runners',
          'Time Up — Runners Win!',
          'Surviving housemates escaped the Taya Chasers!',
        );
        return;
      }

      for (const p of this.players) {
        if (this.status !== 'playing') return;
        p.stunTimer = Math.max(0, p.stunTimer - dt);
        p.hugCooldown = Math.max(0, p.hugCooldown - dt);
        p.hugTimer = Math.max(0, p.hugTimer - dt);
        if (p.bubble) {
          p.bubble.ttl -= dt;
          if (p.bubble.ttl <= 0) p.bubble = null;
        }

        const isLocal = p.uid === LOCAL_TAG_UID;
        const inp = isLocal ? this.readPlayerInput() : this.stepBot(p, dt);
        if (this.status !== 'playing') return;
        const mag = Math.hypot(inp.mx, inp.my);

        if (p.stunTimer > 0) {
          p.isMoving = false;
          p.isRunning = false;
          p.vx = 0;
          p.vy = 0;
          continue;
        }

        const wantsSprint = inp.sprint && mag > 0.1 && !p.staminaExhausted;
        if (wantsSprint) {
          p.stamina = Math.max(0, p.stamina - STAMINA_DRAIN_PER_SEC * dt);
          if (p.stamina <= 0.5) p.staminaExhausted = true;
        } else {
          const regen = mag > 0.1 ? STAMINA_REGEN_WALK : STAMINA_REGEN_IDLE;
          p.stamina = Math.min(100, p.stamina + regen * dt);
          if (p.stamina >= 25) p.staminaExhausted = false;
        }

        let speed = wantsSprint ? PLAYER_RUN_SPEED : PLAYER_WALK_SPEED;
        if (p.role === 'tag_chaser') speed *= isLocal ? 1.07 : 0.99;
        if (!isLocal && p.role === 'tag_runner') speed *= 0.95;
        if (p.isOut) speed *= 0.85;

        p.vx = inp.mx * speed;
        p.vy = inp.my * speed;

        // Sub-step fast movement so no player or bot can ever tunnel through a 14px wall
        const moveDist = Math.hypot(p.vx * dt, p.vy * dt);
        const subSteps = Math.max(1, Math.ceil(moveDist / 7));
        const subDt = dt / subSteps;
        for (let s = 0; s < subSteps; s++) {
          p.x += p.vx * subDt;
          p.y += p.vy * subDt;
          resolveWorldAndObstacles(p, this.doors);
        }
        ensureInsideHouse(p, this.doors);

        p.isMoving = mag > 0.1;
        p.isRunning = wantsSprint;
        if (p.isMoving) {
          p.direction = directionFromVec(p.vx, p.vy, p.direction);
          p.animTime += dt * (wantsSprint ? 1.45 : 1);
        }
      }

      // Spacebar tag action for local chaser
      const local = this.players.find((p) => p.uid === LOCAL_TAG_UID);
      if (local && local.role === 'tag_chaser' && this.keys.has('Space') && local.hugCooldown <= 0) {
        this.tryPerformTag(local);
        if (this.status !== 'playing') return;
      }

      // Doors swing open cleanly when players pass near
      for (const door of this.doors) {
        if (door.lockedForPlayer) continue;
        const cx = door.x + door.w / 2;
        const cy = door.y + door.h / 2;
        const near = this.players.some((p) => Math.hypot(p.x - cx, p.y - cy) < 88);
        door.openAmount = clamp(door.openAmount + (near ? 1 : -1) * dt * 6, 0, 1);
      }

      if (local) {
        this.camera = computeCamera(this.viewW, this.viewH, local.x, local.y, this.camera, dt);

        const roomLabel = getCurrentRoomLabel(local.x, local.y);
        if (roomLabel !== this.lastRoomLabel) {
          this.lastRoomLabel = roomLabel;
          this.callbacks.onRoomLabel?.(roomLabel);
        }
      }
    }

    this.snapTimer += dt;
    if (this.snapTimer >= 0.08) {
      this.snapTimer = 0;
      this.emitSnapshot();
    }
  }

  private loop = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameMs) / 1000));
    this.lastFrameMs = now;
    this.step(dt);

    if (this.ctx) {
      const local = this.players.find((p) => p.uid === LOCAL_TAG_UID);
      const cam =
        this.camera ??
        computeCamera(this.viewW, this.viewH, local?.x ?? 1000, local?.y ?? 1865, null, dt);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.renderer.renderMultiplayer(this.ctx, this.viewW, this.viewH, {
        snapshot: this.toSnapshot(),
        localUid: LOCAL_TAG_UID,
        time: this.worldTime,
        camera: cam,
        nearestPrompt: null,
      });
    }
    this.rafId = requestAnimationFrame(this.loop);
  };
}
