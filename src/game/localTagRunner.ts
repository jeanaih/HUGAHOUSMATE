import {
  getOptimalCanvasDpr,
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
import { SHOP_HOUSEMATE_PROFILES } from './newHousemates';
import type {
  MultiplayerMatchResult,
  MultiplayerPlayerState,
  MultiplayerRole,
  MultiplayerSnapshot,
  SpecialAbilityKind,
} from './multiplayerTypes';
import { computeCamera, HouseRenderer, type CameraState } from './renderer';
import { sound } from './sound';
import type { DoorEntity, EmoteKind, NavNode, Vec2 } from './types';
import {
  clamp,
  createMultiplayerDoors,
  directionFromVec,
  getCurrentRoomLabel,
  getPrivateZoneAt,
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
  tagMode?: 'rescue' | 'no_save';
  durationSec: number; // 60 | 120 | 180 | 300
  useSpeedSoda?: boolean;
  activeCastIds?: string[];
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
  dirHoldTimer: number;
  steerTimer: number;
  steerX: number;
  steerY: number;
  steerSprint: boolean;
  sprintCommitted: boolean;
  sprintRestTimer: number;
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
  ...Object.fromEntries(SHOP_HOUSEMATE_PROFILES.map((s) => [s.id, s.name])),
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

// Precomputed O(1) next-hop table for all walkable Tag nav nodes (zero per-frame BFS allocations)
const TAG_NEXT_HOP = new Map<string, Map<string, string>>();
for (const start of TAG_NAV_NODES) {
  const table = new Map<string, string>();
  const visited = new Set<string>([start.id]);
  const queue: Array<{ id: string; firstHop: string | null }> = [{ id: start.id, firstHop: null }];
  let head = 0;
  while (head < queue.length) {
    const { id, firstHop } = queue[head++];
    if (firstHop) table.set(id, firstHop);
    const nbrs = TAG_NAV_ADJ.get(id) ?? [];
    for (const next of nbrs) {
      if (visited.has(next)) continue;
      visited.add(next);
      queue.push({ id: next, firstHop: firstHop ?? next });
    }
  }
  table.set(start.id, start.id);
  TAG_NEXT_HOP.set(start.id, table);
}

function findNextNodeFast(startId: string, goalId: string): string | null {
  if (startId === goalId) return goalId;
  return TAG_NEXT_HOP.get(startId)?.get(goalId) ?? null;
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
    isFrozen: false,
    frozenTimer: 0,
    freezeCracks: 0,
    isRescuer: false,
    rescuesMade: 0,
    hasTagMop: false,
    emoteKind: null,
    emoteTimer: 0,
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
  private tagMode: 'rescue' | 'no_save' = 'rescue';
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
  private localDirHoldTimer = 0;
  private tagPowerUps: Array<{ id: string; kind: 'coffee'; x: number; y: number; ttl: number }> = [];
  private powerUpCooldown = 4.5;
  private nextPowerUpId = 1;

  constructor(
    private callbacks: {
      onState: (snap: MultiplayerSnapshot | null) => void;
      onEnded: (result: MultiplayerMatchResult) => void;
      onRoomLabel?: (label: string) => void;
      onRescueMade?: () => void;
      onTagMade?: () => void;
      onEmoteUsed?: (kind: EmoteKind) => void;
    },
  ) {}

  public start(opts: LocalTagStartOptions): void {
    // Store restart options without useSpeedSoda so pressing Play Again doesn't grant a free soda
    this.lastOpts = { ...opts, useSpeedSoda: false };
    const total = clamp(Math.floor(opts.totalPlayers || 18), 4, ALL_CAST_IDS.length);
    const chasersWanted = clamp(Math.floor(opts.chaserCount || 2), 1, Math.max(1, total - 1));

    this.doors = createMultiplayerDoors('tag', false);
    this.botMemory.clear();
    this.players = [];
    this.localDirHoldTimer = 0;
    this.tagPowerUps = [];
    this.powerUpCooldown = 4.0;
    this.status = 'playing';
    this.tagMode = opts.tagMode ?? 'rescue';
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

    // Shuffle active house roster and pick remaining AI participants
    const castPool =
      opts.activeCastIds && opts.activeCastIds.length >= 4 ? opts.activeCastIds : ALL_CAST_IDS;
    const others = castPool.filter((id) => id !== opts.characterId);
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
        dirHoldTimer: 0,
        steerTimer: Math.random() * 0.08,
        steerX: Math.cos(ang) * 0.5,
        steerY: Math.sin(ang) * 0.5,
        steerSprint: false,
        sprintCommitted: false,
        sprintRestTimer: 0,
      });
    });

    // Assign at most 3 random Heroes (Rescuers) in Rescue mode; 0 in No-Save mode
    if (this.tagMode === 'rescue') {
      const runnerPlayers = this.players.filter((p) => p.role === 'tag_runner');
      if (opts.playerRole === 'tag_runner') {
        // Player chose Hero: player is guaranteed rescuer + up to 2 random AI allies
        localPlayer.isRescuer = true;
        localPlayer.bubble = { text: 'Ako ang Hero! 🛡️', ttl: 2.4, maxTtl: 2.4, tone: 'boost' };
        const aiRunners = runnerPlayers.filter((p) => p.uid !== LOCAL_TAG_UID);
        for (let i = aiRunners.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [aiRunners[i], aiRunners[j]] = [aiRunners[j], aiRunners[i]];
        }
        aiRunners.slice(0, 2).forEach((r) => {
          r.isRescuer = true;
        });
      } else {
        // Player is Taya: 3 random AI runners become Heroes
        const pool = [...runnerPlayers];
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        pool.slice(0, 3).forEach((r) => {
          r.isRescuer = true;
        });
      }
    }

    // Speed Soda is now click-to-trigger (button or key [2]) during the match!

    this.announcement =
      this.tagMode === 'no_save'
        ? opts.playerRole === 'tag_chaser'
          ? `No-Save Tag! Freeze all ${total - chasersWanted} housemates — walang save!`
          : `No-Save Tag! Dodge ${chasersWanted} Taya — once frozen, no saves!`
        : opts.playerRole === 'tag_chaser'
          ? `Freeze Tag! Only 3 Heroes can rescue (3 cracks to free)!`
          : `Hero! Tap 3× to crack frozen allies (0.0s CD)!`;
    this.announcementTimer = 4.2;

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
    this.dpr = getOptimalCanvasDpr();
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

  public triggerEmote(kind: EmoteKind): void {
    if (this.status !== 'playing') return;
    const local = this.players.find((p) => p.uid === LOCAL_TAG_UID);
    if (!local) return;
    local.emoteKind = kind;
    local.emoteTimer = 2.6;
    const lines: Record<EmoteKind, string> = {
      dance: 'Sayaw muna! 💃',
      wave: 'Habulin nyo ko! 👋',
      heart: 'Save me bestie! 💖',
      flex: 'Bilis ng paa! 💪',
      bonk: 'Watch out! 😜',
    };
    local.bubble = {
      text: lines[kind],
      ttl: 1.5,
      maxTtl: 1.5,
      tone: kind === 'heart' ? 'love' : 'boost',
    };
    sound.playClick();
    this.callbacks.onEmoteUsed?.(kind);
    this.emitSnapshot();
  }

  public triggerTagAction(): void {
    if (this.status !== 'playing') return;
    const local = this.players.find((p) => p.uid === LOCAL_TAG_UID);
    if (!local || local.isOut || local.stunTimer > 0) return;

    if (local.role === 'tag_runner') {
      if (this.tagMode === 'rescue' && local.isRescuer) {
        this.tryRescueAlly(local);
      }
      return;
    }

    if (local.role === 'tag_chaser') {
      if (local.hugCooldown <= 0) {
        this.tryPerformTag(local);
      }
    }
  }

  private tryRescueAlly(rescuer: MultiplayerPlayerState): boolean {
    if (
      this.status !== 'playing' ||
      this.tagMode === 'no_save' ||
      rescuer.role !== 'tag_runner' ||
      !rescuer.isRescuer ||
      rescuer.isOut
    ) {
      return false;
    }
    let best: MultiplayerPlayerState | null = null;
    let bestDist = rescuer.uid === LOCAL_TAG_UID ? 84 : 58;
    for (const p of this.players) {
      if (p.uid === rescuer.uid || p.role !== 'tag_runner' || !p.isOut || !p.isFrozen) continue;
      const d = Math.hypot(p.x - rescuer.x, p.y - rescuer.y);
      if (d <= bestDist) {
        bestDist = d;
        best = p;
      }
    }
    if (!best) return false;

    const nextCracks = (best.freezeCracks ?? 0) + 1;
    best.freezeCracks = nextCracks;
    rescuer.hugTimer = 0.14;
    // 0.0s cooldown for local player so 3 rapid clicks feel instant; bots take 0.78s per crack hit
    rescuer.hugCooldown = rescuer.uid === LOCAL_TAG_UID ? 0 : 0.78;

    if (nextCracks < 3) {
      best.bubble = {
        text: `Cracking Ice! ${nextCracks}/3 🧊`,
        ttl: 1.2,
        maxTtl: 1.2,
        tone: 'boost',
      };
      if (rescuer.uid === LOCAL_TAG_UID) {
        sound.playClick();
      }
      this.emitSnapshot();
      return true;
    }

    // 3/3 Cracks -> Ice Shattered & Free!
    best.isOut = false;
    best.isFrozen = false;
    best.frozenTimer = 0;
    best.freezeCracks = 0;
    best.stunTimer = 0;
    best.bubble = { text: 'Saved! Takbo! 💙', ttl: 1.8, maxTtl: 1.8, tone: 'love' };
    rescuer.rescuesMade = (rescuer.rescuesMade ?? 0) + 1;
    rescuer.bubble = {
      text: `Rescued ${best.displayName.replace(' (AI)', '')}! ✨`,
      ttl: 1.6,
      maxTtl: 1.6,
      tone: 'boost',
    };
    sound.playHug(1, false);
    if (rescuer.uid === LOCAL_TAG_UID) {
      this.callbacks.onRescueMade?.();
    }
    this.emitSnapshot();
    return true;
  }

  public activateSpeedSoda(): boolean {
    if (this.status !== 'playing') return false;
    const local = this.players.find((p) => p.uid === LOCAL_TAG_UID);
    if (!local || local.isOut || local.isFrozen) return false;
    local.turboTimer = Math.max(local.turboTimer, 12);
    local.stamina = 100;
    local.staminaExhausted = false;
    local.bubble = {
      text: 'Speed Soda Turbo! 12s ⚡',
      ttl: 2.5,
      maxTtl: 2.5,
      tone: 'boost',
    };
    sound.playPickup();
    this.emitSnapshot();
    return true;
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
    best.isFrozen = true;
    best.frozenTimer = 0;
    best.freezeCracks = 0;
    best.hugged = true;
    best.huggedByName = chaser.displayName;
    best.stunTimer = 0.5;
    best.bubble = {
      text: this.tagMode === 'no_save' ? 'ELIMINATED! 🧊' : 'FROZEN! Tulong! 🧊',
      ttl: 2.4,
      maxTtl: 2.4,
      tone: 'danger',
    };
    chaser.matchTags += 1;
    chaser.hugTimer = 0.25;
    chaser.bubble = {
      text: `Froze ${best.displayName.replace(' (AI)', '')}! 🧊`,
      ttl: 1.6,
      maxTtl: 1.6,
      tone: 'boost',
    };
    sound.playBonk(false);
    if (chaser.uid === LOCAL_TAG_UID) {
      this.callbacks.onTagMade?.();
    }

    const remainingRunners = this.players.filter((p) => p.role === 'tag_runner' && !p.isOut);
    if (remainingRunners.length === 0) {
      this.finishMatch(
        'chasers',
        'Chasers Froze Everyone!',
        'All runners were frozen simultaneously before time ran out!',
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
    const nextId = findNextNodeFast(startNode.id, goalNodeId);
    mem.nextNodeId = nextId;
    const nextNode = nextId ? TAG_NAV_MAP.get(nextId) : null;
    if (!nextNode) return { x: 0, y: 0 };
    const dx = nextNode.x - bot.x;
    const dy = nextNode.y - bot.y;
    const d = Math.hypot(dx, dy) || 1;
    // If very close to intermediate waypoint, smoothly aim ahead toward next node when clear
    if (d < 24 && nextId !== goalNodeId) {
      const afterId = findNextNodeFast(nextId!, goalNodeId);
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

  private stepBot(
    bot: MultiplayerPlayerState,
    dt: number,
    chasers: MultiplayerPlayerState[],
  ): { mx: number; my: number; sprint: boolean } {
    let mem = this.botMemory.get(bot.uid);
    if (!mem) {
      const ang = Math.random() * Math.PI * 2;
      mem = {
        thinkTimer: 0.4,
        targetNodeId: null,
        nextNodeId: null,
        lastX: bot.x,
        lastY: bot.y,
        stuckTimer: 0,
        escapeTimer: 0,
        escapeAngle: ang,
        wanderBiasAngle: ang,
        dirHoldTimer: 0,
        steerTimer: 0,
        steerX: 0,
        steerY: 0,
        steerSprint: false,
        sprintCommitted: false,
        sprintRestTimer: 0,
      };
      this.botMemory.set(bot.uid, mem);
    }

    if (mem.sprintRestTimer > 0) {
      mem.sprintRestTimer = Math.max(0, mem.sprintRestTimer - dt);
    }
    if (bot.staminaExhausted || bot.stamina <= 1) {
      if (mem.sprintCommitted && bot.role === 'tag_chaser') {
        mem.sprintRestTimer = Math.max(mem.sprintRestTimer, 2.2);
      }
      mem.sprintCommitted = false;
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

    let forceSteer = false;
    if (mem.stuckTimer > 0.45) {
      mem.stuckTimer = 0;
      mem.escapeTimer = 0.5;
      const myNode = findNearestNavNode(bot.x, bot.y);
      const nbrs = TAG_NAV_ADJ.get(myNode.id) ?? [];
      if (nbrs.length > 0) {
        mem.targetNodeId = nbrs[Math.floor(Math.random() * nbrs.length)];
      }
      mem.escapeAngle = Math.atan2(myNode.y - bot.y, myNode.x - bot.x) + (Math.random() - 0.5) * 0.9;
      forceSteer = true;
    }

    mem.thinkTimer -= dt;
    mem.steerTimer -= dt;

    // Immediate tag trigger for AI chasers (checked every tick so tags stay crisp)
    if (bot.role === 'tag_chaser' && bot.hugCooldown <= 0 && bot.stunTimer <= 0) {
      for (const other of this.players) {
        if (other.role !== 'tag_runner' || other.isOut) continue;
        if (Math.hypot(other.x - bot.x, other.y - bot.y) <= 50) {
          this.tryPerformTag(bot);
          break;
        }
      }
    }

    // Rescue crack check ONLY for designated AI Heroes in Rescue mode
    if (
      this.tagMode === 'rescue' &&
      bot.role === 'tag_runner' &&
      bot.isRescuer &&
      !bot.isOut &&
      bot.stunTimer <= 0 &&
      bot.hugCooldown <= 0
    ) {
      this.tryRescueAlly(bot);
    }

    if (mem.escapeTimer > 0) {
      mem.escapeTimer -= dt;
      if (forceSteer || mem.steerTimer <= 0) {
        const steered = this.steerWithFeelers(
          bot,
          Math.cos(mem.escapeAngle),
          Math.sin(mem.escapeAngle),
          36,
        );
        mem.steerX = steered.x;
        mem.steerY = steered.y;
        mem.steerSprint = false;
        mem.steerTimer = 0.09;
      }
      return { mx: mem.steerX, my: mem.steerY, sprint: false };
    }

    if (!forceSteer && mem.steerTimer > 0) {
      return { mx: mem.steerX, my: mem.steerY, sprint: mem.steerSprint };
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
        const los = d < 420 && hasLineOfSight(bot.x, bot.y, other.x, other.y, this.doors, 3);
        const score = d * (los ? 0.78 : 1.0);
        if (score < bestScore) {
          bestScore = score;
          target = other;
        }
      }

      if (target) {
        const directDist = Math.hypot(target.x - bot.x, target.y - bot.y);
        const hasLOS =
          directDist < 360 && hasLineOfSight(bot.x, bot.y, target.x, target.y, this.doors, 3);

        if (hasLOS) {
          const leadT = clamp(directDist / 290, 0, 0.35);
          const tx = target.x + target.vx * leadT;
          const ty = target.y + target.vy * leadT;
          const dx = tx - bot.x;
          const dy = ty - bot.y;
          const dl = Math.hypot(dx, dy) || 1;
          rawX = dx / dl;
          rawY = dy / dl;
        } else {
          if (mem.thinkTimer <= 0 || !mem.targetNodeId) {
            mem.targetNodeId = findNearestNavNode(target.x, target.y).id;
            mem.thinkTimer = 0.45 + Math.random() * 0.25;
          }
          const nav = this.computeNavDirection(bot, mem.targetNodeId, mem);
          rawX = nav.x;
          rawY = nav.y;
        }

        // Fair stamina burst-and-exhaustion cycle: commit to sprint until winded, then walk & recover
        if (bot.staminaExhausted || mem.sprintRestTimer > 0) {
          mem.sprintCommitted = false;
        } else if (!mem.sprintCommitted) {
          const triggerDist = hasLOS ? 235 : 185;
          if (directDist < triggerDist && bot.stamina >= 62) {
            mem.sprintCommitted = true;
          }
        } else if (directDist > 315) {
          mem.sprintCommitted = false;
        }
        sprint = mem.sprintCommitted && !bot.staminaExhausted;
      } else {
        mem.sprintCommitted = false;
      }
    } else if (bot.role === 'tag_runner' && !bot.isOut) {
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

      // Only the 3 designated Hero bots go out of their way to rescue frozen allies
      let rescueTarget: MultiplayerPlayerState | null = null;
      let rescueDist = 300;
      if (this.tagMode === 'rescue' && bot.isRescuer) {
        for (const other of this.players) {
          if (other.uid === bot.uid || other.role !== 'tag_runner' || !other.isOut || !other.isFrozen) continue;
          const d = Math.hypot(other.x - bot.x, other.y - bot.y);
          if (d < rescueDist) {
            rescueDist = d;
            rescueTarget = other;
          }
        }
      }

      if (rescueTarget && closestDist > 135) {
        const hasLOS = hasLineOfSight(bot.x, bot.y, rescueTarget.x, rescueTarget.y, this.doors, 3);
        if (hasLOS) {
          const dx = rescueTarget.x - bot.x;
          const dy = rescueTarget.y - bot.y;
          const dl = Math.hypot(dx, dy) || 1;
          rawX = dx / dl;
          rawY = dy / dl;
        } else {
          if (mem.thinkTimer <= 0 || !mem.targetNodeId) {
            mem.targetNodeId = findNearestNavNode(rescueTarget.x, rescueTarget.y).id;
            mem.thinkTimer = 0.55;
          }
          const nav = this.computeNavDirection(bot, mem.targetNodeId, mem);
          rawX = nav.x;
          rawY = nav.y;
        }
        if (bot.staminaExhausted) {
          mem.sprintCommitted = false;
        } else if (!mem.sprintCommitted && bot.stamina >= 52) {
          mem.sprintCommitted = true;
        }
        sprint = mem.sprintCommitted && !bot.staminaExhausted;
      } else if (closestChaser && closestDist < 300) {
        const closestLOS = hasLineOfSight(bot.x, bot.y, closestChaser.x, closestChaser.y, this.doors, 3);
        if (mem.thinkTimer <= 0 || !mem.targetNodeId) {
          mem.targetNodeId = this.pickFleeNode(bot, chasers).id;
          mem.thinkTimer = 0.55 + Math.random() * 0.25;
        }
        const nav = this.computeNavDirection(bot, mem.targetNodeId, mem);
        if (closestLOS && closestDist < 190) {
          const tl = Math.hypot(threatX, threatY) || 1;
          rawX = (threatX / tl) * 0.68 + nav.x * 0.32;
          rawY = (threatY / tl) * 0.68 + nav.y * 0.32;
        } else {
          rawX = nav.x * 0.8 + threatX * 0.2;
          rawY = nav.y * 0.8 + threatY * 0.2;
        }
        if (bot.staminaExhausted) {
          mem.sprintCommitted = false;
        } else if (!mem.sprintCommitted && closestDist < 195 && bot.stamina >= 48) {
          mem.sprintCommitted = true;
        } else if (closestDist > 260) {
          mem.sprintCommitted = false;
        }
        sprint = mem.sprintCommitted && !bot.staminaExhausted;
      } else {
        mem.sprintCommitted = false;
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
    const rawMag = Math.min(1, Math.hypot(rawX, rawY));
    mem.steerX = mag > 1 ? steered.x / mag : steered.x * rawMag;
    mem.steerY = mag > 1 ? steered.y / mag : steered.y * rawMag;
    mem.steerSprint = sprint;
    mem.steerTimer = 0.08 + Math.random() * 0.03;
    return { mx: mem.steerX, my: mem.steerY, sprint };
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
      tagMode: this.tagMode,
      players: this.players.map((p) => {
        const won =
          winningSide === 'chasers'
            ? p.role === 'tag_chaser'
            : p.role === 'tag_runner';
        return {
          uid: p.uid,
          displayName: p.displayName,
          characterId: p.characterId,
          role: p.role,
          hugs: p.rescuesMade ?? p.matchHugs,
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
      tagMode: this.tagMode,
      activityEventUnlocked: false,
      announcement: this.announcement,
      players: this.players.map((p) => ({
        ...p,
        bubble: p.bubble ? { ...p.bubble } : null,
      })),
      doors: this.doors.map((d) => ({
        id: d.id,
        openAmount: d.openAmount,
        lockedForPlayer: d.lockedForPlayer,
      })),
      coffee: { active: false, x: 0, y: 0 },
      tagPowerUps: this.tagPowerUps.map(({ id, kind, x, y }) => ({ id, kind, x, y })),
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

      this.updateTagPowerUps(dt);

      const chasers = this.players.filter((o) => o.role === 'tag_chaser');
      const moveSmooth = 1 - Math.exp(-16 * dt);

      for (const p of this.players) {
        if (this.status !== 'playing') return;
        p.stunTimer = Math.max(0, p.stunTimer - dt);
        p.hugCooldown = Math.max(0, p.hugCooldown - dt);
        p.hugTimer = Math.max(0, p.hugTimer - dt);
        p.turboTimer = Math.max(0, p.turboTimer - dt);
        p.emoteTimer = Math.max(0, (p.emoteTimer ?? 0) - dt);
        if ((p.emoteTimer ?? 0) <= 0) p.emoteKind = null;
        if (p.bubble) {
          p.bubble.ttl -= dt;
          if (p.bubble.ttl <= 0) p.bubble = null;
        }

        if (p.isFrozen) {
          p.frozenTimer = (p.frozenTimer ?? 0) + dt;
          p.isMoving = false;
          p.isRunning = false;
          p.vx = 0;
          p.vy = 0;
          continue;
        }

        const isLocal = p.uid === LOCAL_TAG_UID;
        const inp = isLocal ? this.readPlayerInput() : this.stepBot(p, dt, chasers);
        if (this.status !== 'playing') return;
        const mag = Math.hypot(inp.mx, inp.my);

        if (p.stunTimer > 0) {
          p.isMoving = false;
          p.isRunning = false;
          p.vx = 0;
          p.vy = 0;
          continue;
        }

        const wantsSprint =
          (p.turboTimer > 0 || inp.sprint) && mag > 0.1 && !p.staminaExhausted;
        if (p.turboTimer > 0) {
          p.stamina = 100;
          p.staminaExhausted = false;
        } else if (wantsSprint) {
          const drainRate =
            !isLocal && p.role === 'tag_chaser'
              ? STAMINA_DRAIN_PER_SEC * 1.25
              : STAMINA_DRAIN_PER_SEC * 1.15;
          p.stamina = Math.max(0, p.stamina - drainRate * dt);
          if (p.stamina <= 0.5) {
            p.staminaExhausted = true;
            if (!p.bubble) {
              p.bubble = { text: 'Hingal! 😮‍💨', ttl: 1.5, maxTtl: 1.5, tone: 'neutral' };
            }
          }
        } else {
          const regen =
            mag > 0.1 ? STAMINA_REGEN_WALK * 0.52 : STAMINA_REGEN_IDLE * 0.7;
          p.stamina = Math.min(100, p.stamina + regen * dt);
          const recoverThreshold = !isLocal ? 48 : 42;
          if (p.stamina >= recoverThreshold) p.staminaExhausted = false;
        }

        let speed = wantsSprint ? PLAYER_RUN_SPEED : PLAYER_WALK_SPEED;
        if (p.staminaExhausted && p.turboTimer <= 0) speed *= 0.72;
        if (p.turboTimer > 0) speed *= 1.32;
        if (p.role === 'tag_chaser') {
          speed *= isLocal ? 1.07 : p.staminaExhausted ? 0.94 : 0.99;
        }
        if (!isLocal && p.role === 'tag_runner') speed *= 0.95;
        if (p.isOut) speed *= 0.85;

        const targetVx = inp.mx * speed;
        const targetVy = inp.my * speed;
        p.vx += (targetVx - p.vx) * moveSmooth;
        p.vy += (targetVy - p.vy) * moveSmooth;
        if (mag <= 0.1 && Math.hypot(p.vx, p.vy) < 8) {
          p.vx = 0;
          p.vy = 0;
        }

        // Sub-step fast movement cleanly without snap-teleporting across walkable room seams
        const prevX = p.x;
        const prevY = p.y;
        const moveDist = Math.hypot(p.vx * dt, p.vy * dt);
        const subSteps = Math.max(1, Math.ceil(moveDist / 7));
        const subDt = dt / subSteps;
        for (let s = 0; s < subSteps; s++) {
          p.x += p.vx * subDt;
          p.y += p.vy * subDt;
          resolveWorldAndObstacles(p, this.doors);
        }

        const privZone = getPrivateZoneAt(p.x, p.y);
        if (
          p.x < 35 ||
          p.x > 1530 ||
          p.y < -150 ||
          p.y > 2145 ||
          privZone === 'activity' ||
          privZone === 'confession'
        ) {
          const safe = findNearestNavNode(p.x, p.y);
          p.x = safe.x;
          p.y = safe.y;
          resolveWorldAndObstacles(p, this.doors);
        }

        const movedDist = Math.hypot(p.x - prevX, p.y - prevY);
        if (moveDist > 1 && movedDist < moveDist * 0.35) {
          p.vx = (p.x - prevX) / Math.max(dt, 0.001);
          p.vy = (p.y - prevY) / Math.max(dt, 0.001);
        }

        const actualSpeed = movedDist / Math.max(dt, 0.001);
        const actuallyMoving = mag > 0.1 && actualSpeed > 18;
        p.isMoving = actuallyMoving;
        p.isRunning = actuallyMoving && wantsSprint;

        const rawNextDir = isLocal
          ? directionFromVec(inp.mx * speed, inp.my * speed, p.direction)
          : directionFromVec(p.vx, p.vy, p.direction);

        if (isLocal) {
          this.localDirHoldTimer = Math.max(0, this.localDirHoldTimer - dt);
          if (mag > 0.1 && rawNextDir !== p.direction && this.localDirHoldTimer <= 0) {
            p.direction = rawNextDir;
            this.localDirHoldTimer = 0.04;
          }
        } else {
          const mem = this.botMemory.get(p.uid);
          if (mem) {
            mem.dirHoldTimer = Math.max(0, mem.dirHoldTimer - dt);
            if (actuallyMoving && rawNextDir !== p.direction && mem.dirHoldTimer <= 0) {
              p.direction = rawNextDir;
              mem.dirHoldTimer = 0.22;
            }
          } else if (actuallyMoving) {
            p.direction = rawNextDir;
          }
        }

        if (actuallyMoving) {
          p.animTime += dt * (wantsSprint ? 1.45 : 1);
        }
      }

      // Hold-space convenience for Chaser tagging only; Runner 3-click ice cracking fires per press via triggerTagAction()
      const local = this.players.find((p) => p.uid === LOCAL_TAG_UID);
      if (local && !local.isOut && local.stunTimer <= 0 && this.keys.has('Space')) {
        if (local.role === 'tag_chaser' && local.hugCooldown <= 0) {
          this.tryPerformTag(local);
          if (this.status !== 'playing') return;
        }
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
    if (this.snapTimer >= 0.05) {
      this.snapTimer = 0;
      this.emitSnapshot();
    }
  }

  private updateTagPowerUps(dt: number): void {
    for (let i = this.tagPowerUps.length - 1; i >= 0; i--) {
      const pu = this.tagPowerUps[i];
      pu.ttl -= dt;
      if (pu.ttl <= 0) {
        this.tagPowerUps.splice(i, 1);
        continue;
      }
      for (const p of this.players) {
        if (p.isOut || p.isFrozen || p.stunTimer > 0) continue;
        if (Math.hypot(p.x - pu.x, p.y - pu.y) <= 34) {
          p.turboTimer = 5.5;
          p.stamina = 100;
          p.staminaExhausted = false;
          p.bubble = { text: 'Coffee Boost! ⚡', ttl: 1.6, maxTtl: 1.6, tone: 'boost' };
          if (p.uid === LOCAL_TAG_UID) sound.playPickup();
          this.tagPowerUps.splice(i, 1);
          break;
        }
      }
    }

    if (this.tagPowerUps.length < 2) {
      this.powerUpCooldown -= dt;
      if (this.powerUpCooldown <= 0) {
        this.powerUpCooldown = 7 + Math.random() * 4;
        const spot = SPAWN_SLOTS[Math.floor(Math.random() * SPAWN_SLOTS.length)];
        this.tagPowerUps.push({
          id: `tpu-${this.nextPowerUpId++}`,
          kind: 'coffee',
          x: spot.x,
          y: spot.y,
          ttl: 22,
        });
      }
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
