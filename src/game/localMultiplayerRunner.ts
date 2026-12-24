import {
  ACTIVITY_SPOTS,
  COFFEE_SPAWN_SPOTS,
  COIN_GEHLEE_HUG,
  COIN_PER_HUG,
  getOptimalCanvasDpr,
  HOUSEMATE_PROFILES,
  HOUSEMATE_SPAWN_SLOTS,
  HUG_CATCH_DURATION,
  HUG_RANGE,
  JEO_COOLDOWN_SEC,
  JEO_GEHLEE_HUG_SCRIPT,
  JEO_GEHLEE_POST_HUG_LINES,
  JEO_GUARD_GEHLEE_RADIUS,
  JEO_STRIKE_RANGE,
  JEO_STRIKE_SEC,
  JEO_STUN_SEC,
  JEO_WINDUP_SEC,
  NPC_PROFILES,
  PLAYER_RADIUS,
  PLAYER_RUN_SPEED,
  PLAYER_SPAWN,
  PLAYER_TURBO_MULT,
  PLAYER_WALK_SPEED,
  ROOM_ZONES,
  STAMINA_DRAIN_PER_SEC,
  STAMINA_REGEN_IDLE,
  STAMINA_REGEN_WALK,
  TREADMILL_ZONE,
  TURBO_DURATION,
} from './config';
import {
  applyBarrierRepulsion,
  findNextNavWaypoint,
  findSmartFleeDir,
  getBlockedDoorTargetOutside,
  getForbiddenBedroomForCast,
  OPEN_TAG_SPAWN_INDICES,
  pickClassicBotActivitySpot,
  pickRandomNavNode,
  pickUnstuckDir,
} from './aiNavigation';
import {
  isCustomCharacterId,
  sanitizeCustomAvatar,
  type CustomCharacterConfig,
} from './customCharacter';
import {
  applyDonutMove,
  countDonuts,
  createInitialDonutBoard,
  DONUT_DEFAULT_DURATION_SEC,
  DONUT_TURN_SEC,
  getLegalDonutMovesForSide,
  getSafeRunnerSpawnXs,
  pickAiDonutMove,
  PP_CENTER_X,
  PP_CHARGE_MAX_SEC,
  PP_CHARGE_WALK_MULT,
  PP_DASH_COOLDOWN_SEC,
  PP_DASH_MAX_SEC,
  PP_DASH_MAX_SPEED,
  PP_DASH_MIN_SEC,
  PP_DASH_MIN_SPEED,
  PP_DEFAULT_DURATION_SEC,
  PP_DEFENDER_AI_SPEED,
  PP_DEFENDER_AI_SPRINT_SPEED,
  PP_DEFENDER_SPEED,
  PP_DEFENDER_SPRINT_SPEED,
  PP_FINISH_ZONE_Y,
  PP_LINE_Y1,
  PP_LINE_Y2,
  PP_MAX_X,
  PP_MAX_Y,
  PP_MIN_X,
  PP_MIN_Y,
  PP_RUNNER_SPRINT_SPEED,
  PP_RUNNER_WALK_SPEED,
  PP_START_ZONE_Y,
  PP_TAG_DIST,
  PP_TARGET_DELIVERIES,
  screenToDonutCell,
} from './miniGameLogic';
import {
  renderDoweeDonutArena,
  renderPasaPichaArena,
} from './miniGameRenderer';
import type {
  DonutMove,
  DonutRosterEntry,
  DonutTeam,
  DoweeDonutState,
  InteractiveSpotPrompt,
  MultiplayerMatchResult,
  MultiplayerMatchResultPlayer,
  MultiplayerMode,
  MultiplayerPlayerState,
  MultiplayerRole,
  MultiplayerSnapshot,
  PasaPichaLineId,
  PasaPichaState,
  PasaPichaUnit,
  PublicRoomSummary,
  RoomChatMessage,
  SpecialAbilityKind,
} from './multiplayerTypes';
import { computeCamera, HouseRenderer, type CameraState } from './renderer';
import { sound } from './sound';
import type { DoorEntity, HouseActivityKind, Vec2 } from './types';
import {
  clamp,
  createMultiplayerDoors,
  directionFromVec,
  findNearestInteractiveSpot,
  getCurrentRoomLabel,
  hasLineOfSight,
  isInsideWalkableHouseZone,
  pointInBox,
  resolveWorldAndObstacles,
} from './worldPhysics';

const LOCAL_UID_KEY = 'pbb-local-mp-uid-v1';
const CHANNEL_NAME = 'hah-local-mp-v1';

export function getOrCreateLocalMpUid(): string {
  try {
    const existing = window.localStorage.getItem(LOCAL_UID_KEY);
    if (existing && existing.trim()) return existing.trim();
    const fresh = `local-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(LOCAL_UID_KEY, fresh);
    return fresh;
  } catch {
    return `local-${Math.random().toString(36).slice(2, 10)}`;
  }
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

function pickValidClassicSpawn(characterId: string, preferredIdx: number): Vec2 {
  const forbidden = getForbiddenBedroomForCast(characterId);
  for (let offset = 0; offset < HOUSEMATE_SPAWN_SLOTS.length; offset++) {
    const slot = HOUSEMATE_SPAWN_SLOTS[(preferredIdx + offset) % HOUSEMATE_SPAWN_SLOTS.length];
    if (!slot) continue;
    if (forbidden === 'boys' && pointInBox(slot.x, slot.y, ROOM_ZONES.boys)) continue;
    if (forbidden === 'girls' && pointInBox(slot.x, slot.y, ROOM_ZONES.girls)) continue;
    return slot;
  }
  return HOUSEMATE_SPAWN_SLOTS[5] ?? PLAYER_SPAWN;
}

function pickOpenTagSpawn(idx: number): Vec2 {
  const mapped = OPEN_TAG_SPAWN_INDICES[idx % OPEN_TAG_SPAWN_INDICES.length];
  return HOUSEMATE_SPAWN_SLOTS[mapped] ?? HOUSEMATE_SPAWN_SLOTS[5] ?? PLAYER_SPAWN;
}

interface LocalPlayerRuntime {
  state: MultiplayerPlayerState;
  isBot: boolean;
  inputX: number;
  inputY: number;
  inputSprint: boolean;
  knockVx: number;
  knockVy: number;
  bonkInvulnTimer?: number;
  jeoAttackHitDone?: boolean;
  jeoAttackAngle?: number;
  spotExitX?: number;
  spotExitY?: number;
  botThinkTimer: number;
  botWanderX: number;
  botWanderY: number;
  botTargetX?: number;
  botTargetY?: number;
  botStuckTimer?: number;
  botLastProgressX?: number;
  botLastProgressY?: number;
  botJukePhase?: number;
  botDirHoldTimer?: number;
  botActivitySpotId?: string | null;
  botActivityPhase?: 'moving' | 'performing';
  botActivityTimer?: number;
  botIdleCooldown?: number;
  botSprintCommitted?: boolean;
  botSprintRestTimer?: number;
}

interface LocalPeerInputMsg {
  type: 'input' | 'action' | 'push' | 'special' | 'chat' | 'selectChar' | 'ready' | 'swapTeam' | 'setTeam' | 'switchLine' | 'donutMove' | 'leave';
  roomCode: string;
  uid: string;
  payload?: unknown;
}

export interface LocalMultiplayerCallbacks {
  onRoomsList: (rooms: PublicRoomSummary[]) => void;
  onRoomState: (snapshot: MultiplayerSnapshot | null) => void;
  onChatSync: (messages: RoomChatMessage[]) => void;
  onMatchEnded: (result: MultiplayerMatchResult) => void;
  onErrorToast: (message: string) => void;
  onPromptChange: (prompt: InteractiveSpotPrompt | null, roomLabel: string) => void;
}

export class LocalMultiplayerRunner {
  private renderer = new HouseRenderer();
  private callbacks: LocalMultiplayerCallbacks;
  private localUid: string;
  private channel: BroadcastChannel | null = null;

  private isHost = false;
  private joinedRemoteLocalCode: string | null = null;
  private advertisedRooms = new Map<string, { summary: PublicRoomSummary; seenAt: number }>();

  // Host state
  private code = '';
  private name = '';
  private mode: MultiplayerMode = 'tambay';
  private isPrivate = false;
  private status: 'lobby' | 'playing' | 'ended' = 'lobby';
  private hostUid = '';
  private maxPlayers = 20;
  private durationSec = 300;
  private timeLeft = 300;
  private tagTargetPlayers = 18;
  private tagChaserCount = 1;
  private activityEventUnlocked = false;
  private announcement: string | null = null;
  private announcementTimer = 0;
  private doors: DoorEntity[] = [];
  private coffee = { active: false, x: 0, y: 0, ttl: 0 };
  private coffeeCooldown = 6;
  private jeoAlert: {
    targetUid: string;
    x: number;
    y: number;
    ttl: number;
    maxTtl: number;
    label: string;
  } | null = null;
  private gehleeAlertCooldown = 0;
  private jeoGehleeHugPhase: 'none' | 'approach' | 'hugging' | 'walk_away' | 'done' = 'none';
  private jeoGehleeHugTimer = 0;
  private jeoGehleeLineIdx = -1;
  private jeoApproachTimer = 0;
  private players = new Map<string, LocalPlayerRuntime>();
  private chatMessages: RoomChatMessage[] = [];
  private preferredTeams = new Map<string, 'a' | 'b'>();
  private pasaPicha?: PasaPichaState;
  private doweeDonut?: DoweeDonutState;
  private burstSeq = 1;
  private donutAiTimer = 0;
  private runnerChargeState = new Map<string, { isCharging: boolean; ratio: number }>();
  private hostEquippedSkins: Record<string, string> = {};

  // Client mirror state (when joined another tab's local room)
  private remoteSnapshot: MultiplayerSnapshot | null = null;

  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private viewW = 1280;
  private viewH = 720;
  private camera: CameraState | null = null;
  private rafId: number | null = null;
  private lastTs = 0;
  private worldTime = 0;
  private broadcastAcc = 0;
  private advAcc = 0;

  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private sprintTouch = false;
  private selectedDonutId: string | null = null;
  private donutManualFlip: boolean | null = null;
  private lastPromptKey = '';
  private lastRoomLabel = '';

  constructor(callbacks: LocalMultiplayerCallbacks, uid?: string) {
    this.callbacks = callbacks;
    this.localUid = uid || getOrCreateLocalMpUid();
    this.initBroadcastChannel();
  }

  public setLocalUid(uid: string): void {
    this.localUid = uid || getOrCreateLocalMpUid();
  }

  public getLocalUid(): string {
    return this.localUid;
  }

  private initBroadcastChannel(): void {
    if (typeof BroadcastChannel === 'undefined') return;
    try {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.onmessage = (ev) => {
        const msg = ev.data as Record<string, unknown> | null;
        if (!msg || typeof msg.type !== 'string') return;
        this.handleChannelMessage(msg);
      };
      this.channel = ch;
    } catch {
      this.channel = null;
    }
  }

  private handleChannelMessage(msg: Record<string, unknown>): void {
    const type = msg.type as string;
    if (type === 'rooms:ping') {
      if (this.isHost && this.code) {
        this.advertiseRoom();
      }
      return;
    }
    if (type === 'rooms:adv') {
      const summary = msg.summary as PublicRoomSummary | undefined;
      if (summary && summary.code && summary.code !== this.code) {
        this.advertisedRooms.set(summary.code, {
          summary: { ...summary, isLocal: true },
          seenAt: Date.now(),
        });
        this.emitRoomsList();
      }
      return;
    }
    if (type === 'rooms:closed') {
      const closedCode = String(msg.code ?? '');
      if (closedCode) {
        this.advertisedRooms.delete(closedCode);
        this.emitRoomsList();
        if (this.joinedRemoteLocalCode === closedCode) {
          this.callbacks.onErrorToast('Host closed the local room.');
          this.leaveRoom();
        }
      }
      return;
    }
    if (type === 'room:joinReq' && this.isHost && String(msg.roomCode) === this.code) {
      const uid = String(msg.uid ?? '');
      const charId = String(msg.characterId ?? 'ronnie');
      const displayName = String(msg.displayName ?? 'Guest').slice(0, 22);
      const equippedSkins = (msg.equippedSkins as Record<string, string>) ?? {};
      const customAvatar = sanitizeCustomAvatar(msg.customAvatar) ?? undefined;
      if (!uid) return;
      if (this.players.size >= this.maxPlayers && !this.players.has(uid)) {
        this.channel?.postMessage({
          type: 'room:joinErr',
          roomCode: this.code,
          uid,
          message: 'Room is full.',
        });
        return;
      }
      this.addHumanPlayer(uid, displayName, charId, equippedSkins, false, customAvatar);
      this.broadcastHostState();
      this.advertiseRoom();
      return;
    }
    if (
      type === 'room:joinErr' &&
      String(msg.uid) === this.localUid &&
      String(msg.roomCode) === this.joinedRemoteLocalCode
    ) {
      this.joinedRemoteLocalCode = null;
      this.callbacks.onErrorToast(String(msg.message ?? 'Could not join local room.'));
      return;
    }
    if (type === 'room:state' && !this.isHost && String(msg.roomCode) === this.joinedRemoteLocalCode) {
      const snap = msg.snapshot as MultiplayerSnapshot | undefined;
      if (snap) {
        this.remoteSnapshot = snap;
        this.callbacks.onRoomState(snap);
      }
      return;
    }
    if (type === 'chat:sync' && !this.isHost && String(msg.roomCode) === this.joinedRemoteLocalCode) {
      const list = Array.isArray(msg.messages) ? (msg.messages as RoomChatMessage[]) : [];
      this.chatMessages = list;
      this.callbacks.onChatSync(list);
      return;
    }
    if (type === 'room:voice' && !this.isHost && String(msg.roomCode) === this.joinedRemoteLocalCode) {
      if (msg.kind === 'gehleeyah') {
        const local = this.remoteSnapshot?.players.find((p) => p.uid === this.localUid);
        if (
          !local ||
          local.uid === msg.uid ||
          local.role === 'jeo_guard' ||
          Math.hypot(local.x - Number(msg.x ?? 0), local.y - Number(msg.y ?? 0)) <= 320
        ) {
          sound.playGehleeJeyowah();
        }
      }
      return;
    }
    if (type === 'match:ended' && !this.isHost && String(msg.roomCode) === this.joinedRemoteLocalCode) {
      const result = msg.result as MultiplayerMatchResult | undefined;
      if (result) {
        this.callbacks.onMatchEnded(result);
      }
      return;
    }
    if (type === 'peer:cmd' && this.isHost) {
      const cmd = msg.cmd as LocalPeerInputMsg | undefined;
      if (cmd && cmd.roomCode === this.code) {
        this.handlePeerCommand(cmd);
      }
    }
  }

  private handlePeerCommand(cmd: LocalPeerInputMsg): void {
    const rt = this.players.get(cmd.uid);
    if (cmd.type === 'leave') {
      this.players.delete(cmd.uid);
      this.broadcastHostState();
      return;
    }
    if (!rt) return;
    const p = (cmd.payload ?? {}) as Record<string, unknown>;
    switch (cmd.type) {
      case 'input':
        rt.inputX = clamp(Number(p.moveX ?? 0), -1, 1);
        rt.inputY = clamp(Number(p.moveY ?? 0), -1, 1);
        rt.inputSprint = Boolean(p.sprint);
        break;
      case 'action':
        this.performPlayerAction(rt);
        break;
      case 'push':
        this.performPlayerPush(rt);
        break;
      case 'special':
        this.performPlayerSpecial(rt, p.kind as SpecialAbilityKind);
        break;
      case 'chat':
        this.addChatMessage(rt.state.uid, rt.state.displayName, String(p.text ?? ''));
        break;
      case 'selectChar':
        this.applyCharacterSelection(
          rt,
          String(p.characterId ?? 'ronnie'),
          (p.equippedSkins as Record<string, string>) ?? {},
          sanitizeCustomAvatar(p.customAvatar) ?? undefined,
        );
        break;
      case 'ready':
        rt.state.ready = !rt.state.ready;
        this.broadcastHostState();
        break;
      case 'setTeam':
        this.preferredTeams.set(rt.state.uid, p.team === 'a' ? 'a' : 'b');
        this.broadcastHostState();
        break;
      case 'swapTeam': {
        const cur = this.preferredTeams.get(rt.state.uid) ?? 'a';
        this.preferredTeams.set(rt.state.uid, cur === 'a' ? 'b' : 'a');
        this.broadcastHostState();
        break;
      }
      case 'switchLine':
        this.applySwitchPasaPichaLine(rt.state.uid, p.lineId as PasaPichaLineId);
        break;
      case 'donutMove':
        this.applyDonutMoveForUid(rt.state.uid, p as unknown as DonutMove);
        break;
    }
  }

  public requestRooms(): void {
    this.channel?.postMessage({ type: 'rooms:ping' });
    this.emitRoomsList();
  }

  private emitRoomsList(): void {
    const now = Date.now();
    const list: PublicRoomSummary[] = [];
    for (const [c, entry] of this.advertisedRooms.entries()) {
      if (now - entry.seenAt > 6000) {
        this.advertisedRooms.delete(c);
        continue;
      }
      if (!entry.summary.isPrivate) {
        list.push(entry.summary);
      }
    }
    this.callbacks.onRoomsList(list);
  }

  private advertiseRoom(): void {
    if (!this.isHost || !this.code || !this.channel) return;
    const hostPlayer = this.players.get(this.hostUid);
    const summary: PublicRoomSummary = {
      code: this.code,
      name: this.name,
      mode: this.mode,
      isPrivate: this.isPrivate,
      status: this.status,
      hostUid: this.hostUid,
      hostName: hostPlayer?.state.displayName || 'Local Host',
      playerCount: Array.from(this.players.values()).filter((r) => !r.isBot).length,
      maxPlayers: this.maxPlayers,
      durationSec: this.durationSec,
      isLocal: true,
    };
    this.channel.postMessage({ type: 'rooms:adv', summary });
  }

  private randomCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = 'L';
    for (let i = 0; i < 5; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  }

  public createRoom(opts: {
    name: string;
    mode: MultiplayerMode;
    isPrivate: boolean;
    durationSec: number;
    maxPlayers: number;
    tagTargetPlayers?: number;
    tagChaserCount?: number;
    characterId: string;
    customAvatar?: CustomCharacterConfig;
    displayName: string;
    equippedSkins: Record<string, string>;
  }): void {
    this.leaveRoom();
    this.isHost = true;
    this.joinedRemoteLocalCode = null;
    this.code = this.randomCode();
    this.name = (opts.name || 'Local House').trim().slice(0, 28);
    this.mode = opts.mode;
    this.isPrivate = Boolean(opts.isPrivate);
    this.status = 'lobby';
    this.hostUid = this.localUid;
    this.maxPlayers = clamp(opts.maxPlayers || 20, 2, 20);
    this.durationSec =
      opts.mode === 'tambay'
        ? 0
        : opts.mode === 'pasa_picha'
          ? clamp(opts.durationSec || PP_DEFAULT_DURATION_SEC, 60, 300)
          : opts.mode === 'dowee_donut'
            ? clamp(opts.durationSec || DONUT_DEFAULT_DURATION_SEC, 180, 900)
            : clamp(opts.durationSec || 300, 120, 600);
    this.timeLeft = this.durationSec;
    this.tagTargetPlayers = clamp(opts.tagTargetPlayers ?? 18, 4, 18);
    this.tagChaserCount = clamp(opts.tagChaserCount ?? 2, 1, 4);
    this.activityEventUnlocked = false;
    this.announcement = null;
    this.announcementTimer = 0;
    this.doors = createMultiplayerDoors(this.mode, false);
    this.coffee = { active: false, x: 0, y: 0, ttl: 0 };
    this.players.clear();
    this.chatMessages = [];
    this.preferredTeams.clear();
    this.pasaPicha = undefined;
    this.doweeDonut = undefined;
    this.selectedDonutId = null;
    this.donutManualFlip = null;
    this.hostEquippedSkins = { ...(opts.equippedSkins || {}) };

    this.addHumanPlayer(
      this.localUid,
      opts.displayName || 'Housemate',
      opts.characterId,
      opts.equippedSkins || {},
      true,
      sanitizeCustomAvatar(opts.customAvatar) ?? undefined,
    );
    this.ensureLoop();
    this.broadcastHostState();
    this.advertiseRoom();
    this.callbacks.onChatSync([]);
  }

  public joinRoom(opts: {
    code: string;
    characterId: string;
    customAvatar?: CustomCharacterConfig;
    displayName: string;
    equippedSkins: Record<string, string>;
  }): void {
    const cleanCode = opts.code.trim().toUpperCase();
    if (!cleanCode) return;
    if (this.isHost && this.code === cleanCode) {
      this.broadcastHostState();
      return;
    }
    this.leaveRoom();
    this.isHost = false;
    this.joinedRemoteLocalCode = cleanCode;
    this.ensureLoop();
    this.channel?.postMessage({
      type: 'room:joinReq',
      roomCode: cleanCode,
      uid: this.localUid,
      characterId: opts.characterId,
      customAvatar: opts.customAvatar,
      displayName: opts.displayName || 'Guest',
      equippedSkins: opts.equippedSkins || {},
    });
  }

  public leaveRoom(): void {
    if (this.isHost && this.code) {
      this.channel?.postMessage({ type: 'rooms:closed', code: this.code });
    } else if (this.joinedRemoteLocalCode) {
      this.sendPeerCmd('leave');
    }
    this.isHost = false;
    this.joinedRemoteLocalCode = null;
    this.code = '';
    this.remoteSnapshot = null;
    this.players.clear();
    this.chatMessages = [];
    this.selectedDonutId = null;
    this.donutManualFlip = null;
    this.callbacks.onRoomState(null);
    this.callbacks.onChatSync([]);
  }

  private sendPeerCmd(type: LocalPeerInputMsg['type'], payload?: unknown): void {
    if (!this.joinedRemoteLocalCode || !this.channel) return;
    const cmd: LocalPeerInputMsg = {
      type,
      roomCode: this.joinedRemoteLocalCode,
      uid: this.localUid,
      payload,
    };
    this.channel.postMessage({ type: 'peer:cmd', cmd });
  }

  private addHumanPlayer(
    uid: string,
    displayName: string,
    preferredCharId: string,
    equippedSkins: Record<string, string>,
    isHost: boolean,
    customAvatar?: CustomCharacterConfig,
  ): void {
    const taken = new Set(Array.from(this.players.values()).map((r) => r.state.characterId));
    let charId = preferredCharId || 'ronnie';
    if (!isCustomCharacterId(charId)) {
      if (!ALL_CAST_IDS.includes(charId)) charId = 'ronnie';
      if (taken.has(charId)) {
        charId = ALL_CAST_IDS.find((id) => !taken.has(id)) ?? charId;
      }
    }

    const spawn = HOUSEMATE_SPAWN_SLOTS[this.players.size % HOUSEMATE_SPAWN_SLOTS.length] ?? PLAYER_SPAWN;
    const state: MultiplayerPlayerState = {
      uid,
      displayName: displayName.slice(0, 22) || 'Housemate',
      characterId: charId,
      customAvatar: isCustomCharacterId(charId) ? customAvatar : undefined,
      equippedSkins: { ...equippedSkins },
      ready: true,
      isHost,
      x: spawn.x,
      y: spawn.y,
      vx: 0,
      vy: 0,
      radius: PLAYER_RADIUS,
      direction: 'front',
      animTime: 0,
      isMoving: false,
      isRunning: false,
      stamina: 100,
      staminaExhausted: false,
      role: 'resident',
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
      bubble: null,
    };

    this.players.set(uid, {
      state,
      isBot: false,
      inputX: 0,
      inputY: 0,
      inputSprint: false,
      knockVx: 0,
      knockVy: 0,
      botThinkTimer: 0,
      botWanderX: 0,
      botWanderY: 0,
    });

    const humansCount = Array.from(this.players.values()).filter((p) => !p.isBot).length;
    if (!this.preferredTeams.has(uid)) {
      this.preferredTeams.set(uid, humansCount % 2 === 1 ? 'a' : 'b');
    }
  }

  private applyCharacterSelection(
    rt: LocalPlayerRuntime,
    charId: string,
    equippedSkins: Record<string, string>,
    customAvatar?: CustomCharacterConfig,
  ): void {
    if (this.mode === 'classic') return; // Roles & characters are randomly assigned in Hug a Housemate
    const custom = isCustomCharacterId(charId);
    if (!custom && !ALL_CAST_IDS.includes(charId)) return;
    if (!custom) {
      for (const other of this.players.values()) {
        if (other.state.uid !== rt.state.uid && other.state.characterId === charId && !other.isBot) {
          return;
        }
      }
    }
    rt.state.characterId = charId;
    rt.state.customAvatar = custom ? customAvatar : undefined;
    rt.state.equippedSkins = { ...equippedSkins };
    if (rt.state.characterId !== 'jeo') rt.state.isMopping = false;
    this.broadcastHostState();
  }

  public selectCharacter(
    characterId: string,
    equippedSkins: Record<string, string>,
    customAvatar?: CustomCharacterConfig,
  ): void {
    if (!this.isHost) {
      this.sendPeerCmd('selectChar', { characterId, equippedSkins, customAvatar });
      return;
    }
    const rt = this.players.get(this.localUid);
    if (rt) {
      if (this.isHost) {
        this.hostEquippedSkins = { ...(equippedSkins || {}) };
        for (const p of this.players.values()) {
          if (p.isBot) p.state.equippedSkins = { ...this.hostEquippedSkins };
        }
      }
      this.applyCharacterSelection(
        rt,
        characterId,
        equippedSkins,
        sanitizeCustomAvatar(customAvatar) ?? undefined,
      );
    }
  }

  public updateRoomConfig(patch: {
    mode?: MultiplayerMode;
    durationSec?: number;
    isPrivate?: boolean;
    tagTargetPlayers?: number;
    tagChaserCount?: number;
  }): void {
    if (!this.isHost || this.status !== 'lobby') return;
    if (patch.isPrivate !== undefined) this.isPrivate = Boolean(patch.isPrivate);
    if (patch.durationSec !== undefined && this.mode !== 'tambay') {
      this.durationSec = clamp(patch.durationSec, 60, 900);
      this.timeLeft = this.durationSec;
    }
    if (patch.tagTargetPlayers !== undefined) {
      this.tagTargetPlayers = clamp(patch.tagTargetPlayers, 4, 18);
    }
    if (patch.tagChaserCount !== undefined) {
      this.tagChaserCount = clamp(patch.tagChaserCount, 1, 4);
    }
    this.broadcastHostState();
    this.advertiseRoom();
  }

  public toggleReady(): void {
    if (!this.isHost) {
      this.sendPeerCmd('ready');
      return;
    }
    const rt = this.players.get(this.localUid);
    if (rt) {
      rt.state.ready = !rt.state.ready;
      this.broadcastHostState();
    }
  }

  public swapTeam(): void {
    if (!this.isHost) {
      this.sendPeerCmd('swapTeam');
      return;
    }
    const cur = this.preferredTeams.get(this.localUid) ?? 'a';
    this.preferredTeams.set(this.localUid, cur === 'a' ? 'b' : 'a');
    this.broadcastHostState();
  }

  public setTeam(team: 'a' | 'b'): void {
    if (!this.isHost) {
      this.sendPeerCmd('setTeam', { team });
      return;
    }
    this.preferredTeams.set(this.localUid, team);
    this.broadcastHostState();
  }

  public startMatch(): void {
    if (!this.isHost) return;
    // Remove previous bots before re-populating
    for (const [uid, rt] of this.players.entries()) {
      if (rt.isBot) this.players.delete(uid);
    }

    this.status = 'playing';
    this.timeLeft = this.mode === 'tambay' ? 0 : this.durationSec;
    this.activityEventUnlocked = false;
    this.jeoAlert = null;
    this.gehleeAlertCooldown = 0;
    this.jeoGehleeHugPhase = 'none';
    this.jeoGehleeHugTimer = 0;
    this.jeoGehleeLineIdx = -1;
    this.jeoApproachTimer = 0;
    for (const rt of this.players.values()) {
      rt.state.isHuggingJeo = false;
      rt.state.isHuggingGehlee = false;
    }
    this.doors = createMultiplayerDoors(this.mode, false);
    this.pasaPicha = undefined;
    this.doweeDonut = undefined;
    this.selectedDonutId = null;
    this.donutManualFlip = null;

    if (this.mode === 'pasa_picha') {
      this.setupPasaPichaMatch();
      this.broadcastHostState();
      this.advertiseRoom();
      return;
    }
    if (this.mode === 'dowee_donut') {
      this.setupDoweeDonutMatch();
      this.broadcastHostState();
      this.advertiseRoom();
      return;
    }

    const humans = Array.from(this.players.values());
    humans.forEach((rt, idx) => {
      const sp = HOUSEMATE_SPAWN_SLOTS[idx % HOUSEMATE_SPAWN_SLOTS.length] ?? PLAYER_SPAWN;
      rt.state.x = sp.x;
      rt.state.y = sp.y;
      rt.state.vx = 0;
      rt.state.vy = 0;
      rt.state.stamina = 100;
      rt.state.staminaExhausted = false;
      rt.state.hugged = false;
      rt.state.huggedByName = null;
      rt.state.isOut = false;
      rt.state.stunTimer = 0;
      rt.state.hugTimer = 0;
      rt.state.hugCooldown = 0;
      rt.state.pushCooldown = 0;
      rt.state.turboTimer = 0;
      rt.state.matchHugs = 0;
      rt.state.matchGehleeHugs = 0;
      rt.state.matchBonks = 0;
      rt.state.matchTags = 0;
      rt.state.activeSpotId = null;
      rt.state.activityKind = null;
      this.clearPoseFlags(rt.state);
    });

    if (this.mode === 'tambay') {
      humans.forEach((rt) => (rt.state.role = 'resident'));
      // Add a few friendly housemate AI roommates so the house feels warm & lively!
      this.spawnAiFillBots(Math.max(4, humans.length + 5), 'resident', new Set());
      this.announcement = 'Local Tambay Room! Zero-lag hangout & furniture poses.';
      this.announcementTimer = 4;
    } else if (this.mode === 'classic') {
      this.setupClassicMatch(humans);
    } else if (this.mode === 'tag') {
      this.setupTagMatch(humans);
    }

    this.broadcastHostState();
    this.advertiseRoom();
  }

  private spawnAiFillBots(
    targetTotal: number,
    defaultRole: MultiplayerRole,
    excludedChars: Set<string>,
  ): void {
    const usedChars = new Set<string>(excludedChars);
    for (const rt of this.players.values()) usedChars.add(rt.state.characterId);
    const pool = ALL_CAST_IDS.filter((id) => !usedChars.has(id));
    let idx = 0;
    while (this.players.size < targetTotal && idx < pool.length) {
      const cid = pool[idx++];
      const sp = HOUSEMATE_SPAWN_SLOTS[this.players.size % HOUSEMATE_SPAWN_SLOTS.length] ?? PLAYER_SPAWN;
      const uid = `bot-local-${cid}-${idx}`;
      this.players.set(uid, {
        state: {
          uid,
          displayName: `${CAST_NAMES[cid] ?? cid} (AI)`,
          characterId: cid,
          equippedSkins: { ...this.hostEquippedSkins },
          ready: true,
          isHost: false,
          x: sp.x,
          y: sp.y,
          vx: 0,
          vy: 0,
          radius: PLAYER_RADIUS,
          direction: 'front',
          animTime: 0,
          isMoving: false,
          isRunning: false,
          stamina: 100,
          staminaExhausted: false,
          role: defaultRole,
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
          bubble: null,
        },
        isBot: true,
        inputX: 0,
        inputY: 0,
        inputSprint: false,
        knockVx: 0,
        knockVy: 0,
        botThinkTimer: 0.3 + Math.random(),
        botWanderX: 0,
        botWanderY: 0,
      });
    }
  }

  private setupClassicMatch(humans: LocalPlayerRuntime[]): void {
    // Shuffle humans randomly for fair role assignment
    const shuffledHumans = [...humans];
    for (let i = shuffledHumans.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledHumans[i], shuffledHumans[j]] = [shuffledHumans[j], shuffledHumans[i]];
    }

    const coreRoles: Array<{ role: MultiplayerRole; cid: string }> = [
      { role: 'ronnie_hugger', cid: 'ronnie' },
      { role: 'jeo_guard', cid: 'jeo' },
      { role: 'gehlee_target', cid: 'gehlee' },
    ];
    // Shuffle core roles so if 1-2 humans play, they randomly get Ronnie, Gehlee, or Jeo!
    for (let i = coreRoles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [coreRoles[i], coreRoles[j]] = [coreRoles[j], coreRoles[i]];
    }

    const remainingCast = ALL_CAST_IDS.filter(
      (id) => id !== 'ronnie' && id !== 'jeo' && id !== 'gehlee',
    );
    for (let i = remainingCast.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [remainingCast[i], remainingCast[j]] = [remainingCast[j], remainingCast[i]];
    }

    const assignedCastIds = new Set<string>();
    const assignedCoreRoles = new Set<MultiplayerRole>();
    let remIdx = 0;

    shuffledHumans.forEach((h, idx) => {
      h.state.customAvatar = undefined;
      if (idx < coreRoles.length) {
        h.state.role = coreRoles[idx].role;
        h.state.characterId = coreRoles[idx].cid;
        assignedCastIds.add(coreRoles[idx].cid);
        assignedCoreRoles.add(coreRoles[idx].role);
      } else {
        const cid = remainingCast[remIdx++ % remainingCast.length];
        h.state.role = 'housemate';
        h.state.characterId = cid;
        assignedCastIds.add(cid);
      }
    });

    // Helper to spawn an AI cast member
    const spawnClassicBot = (cid: string, role: MultiplayerRole, slotIdx: number) => {
      const sp = HOUSEMATE_SPAWN_SLOTS[slotIdx % HOUSEMATE_SPAWN_SLOTS.length] ?? PLAYER_SPAWN;
      const uid = `bot-classic-${cid}`;
      this.players.set(uid, {
        state: {
          uid,
          displayName: `${CAST_NAMES[cid] ?? cid} (AI)`,
          characterId: cid,
          equippedSkins: { ...this.hostEquippedSkins },
          ready: true,
          isHost: false,
          x: sp.x,
          y: sp.y,
          vx: 0,
          vy: 0,
          radius: PLAYER_RADIUS,
          direction: 'front',
          animTime: 0,
          isMoving: false,
          isRunning: false,
          stamina: 100,
          staminaExhausted: false,
          role,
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
          isMopping: role === 'jeo_guard',
          jeoState: role === 'jeo_guard' ? 'MOPPING' : undefined,
          jeoAttackKind: role === 'jeo_guard' ? 'mop' : undefined,
          jeoAttackProgress: 0,
          jeoStateTimer: 0,
          jeoMopPhase: 0,
          jeoForeverFrowning: false,
          matchHugs: 0,
          matchGehleeHugs: 0,
          matchBonks: 0,
          matchTags: 0,
          bubble: null,
        },
        isBot: true,
        inputX: 0,
        inputY: 0,
        inputSprint: false,
        knockVx: 0,
        knockVy: 0,
        bonkInvulnTimer: 0,
        jeoAttackHitDone: false,
        botThinkTimer: 0.4 + Math.random() * 1.2,
        botWanderX: 0,
        botWanderY: 0,
      });
    };

    // Spawn ALL missing core roles + ALL remaining housemates & NPCs (18 total cast parity!)
    let slotIdx = 0;
    for (const roleSpec of coreRoles) {
      if (!assignedCoreRoles.has(roleSpec.role)) {
        spawnClassicBot(roleSpec.cid, roleSpec.role, slotIdx++);
        assignedCastIds.add(roleSpec.cid);
      }
    }
    for (const cid of ALL_CAST_IDS) {
      if (!assignedCastIds.has(cid)) {
        spawnClassicBot(cid, 'housemate', slotIdx++);
        assignedCastIds.add(cid);
      }
    }

    // Place everyone cleanly matching server.ts (respecting bedroom segregation!)
    let pIdx = 0;
    for (const rt of this.players.values()) {
      const s = rt.state;
      rt.knockVx = 0;
      rt.knockVy = 0;
      rt.bonkInvulnTimer = 0;
      rt.jeoAttackHitDone = false;
      rt.botStuckTimer = 0;
      rt.botLastProgressX = s.x;
      rt.botLastProgressY = s.y;
      rt.botJukePhase = Math.random() * Math.PI * 2;
      rt.botDirHoldTimer = 0;
      rt.botActivitySpotId = null;
      rt.botActivityPhase = undefined;
      rt.botActivityTimer = 0;
      rt.botIdleCooldown = 1.5 + Math.random() * 3.0;
      rt.botTargetX = undefined;
      rt.botTargetY = undefined;
      s.isOut = false;
      s.hugged = false;
      s.huggedByName = null;
      s.activeSpotId = null;
      s.activityKind = null;
      this.clearPoseFlags(s);
      if (s.role === 'ronnie_hugger') {
        s.x = PLAYER_SPAWN.x;
        s.y = PLAYER_SPAWN.y;
        s.bubble = { text: 'Hug time! 😈', ttl: 2.5, maxTtl: 2.5, tone: 'love' };
      } else if (s.role === 'jeo_guard') {
        s.x = 735;
        s.y = 1040;
        s.isMopping = true;
        s.jeoState = 'MOPPING';
        s.jeoAttackKind = 'mop';
        s.jeoAttackProgress = 0;
        s.jeoStateTimer = 0;
        s.jeoMopPhase = 0;
        s.jeoForeverFrowning = false;
        s.bubble = { text: 'Linis & bantay! 🧹', ttl: 2.5, maxTtl: 2.5, tone: 'alert' };
      } else if (s.role === 'gehlee_target') {
        const sp = pickValidClassicSpawn(s.characterId, 2);
        s.x = sp.x;
        s.y = sp.y;
        s.bubble = { text: 'JEOWAHH protect me!', ttl: 2.5, maxTtl: 2.5, tone: 'boost' };
      } else {
        const sp = pickValidClassicSpawn(s.characterId, pIdx + 1);
        s.x = sp.x;
        s.y = sp.y;
        s.bubble = { text: 'Takbo guys!', ttl: 2.2, maxTtl: 2.2, tone: 'neutral' };
      }
      resolveWorldAndObstacles(s, this.doors, undefined, rt.isBot ? getForbiddenBedroomForCast(s.characterId) : null);
      rt.botLastProgressX = s.x;
      rt.botLastProgressY = s.y;
      pIdx++;
    }

    this.announcement = 'Hug a Housemate Started! Random Roles & Full Cast!';
    this.announcementTimer = 4.5;
  }

  private setupTagMatch(humans: LocalPlayerRuntime[]): void {
    const chasersNeeded = clamp(this.tagChaserCount, 1, Math.max(1, this.tagTargetPlayers - 1));
    humans.forEach((h, i) => {
      h.state.role = i < chasersNeeded ? 'tag_chaser' : 'tag_runner';
    });
    const currentChasers = humans.filter((h) => h.state.role === 'tag_chaser').length;
    this.spawnAiFillBots(this.tagTargetPlayers, 'tag_runner', new Set());

    // Randomly shuffle AI bots before assigning extra Taya roles so it isn't always Jeo!
    const botList = Array.from(this.players.values()).filter((r) => r.isBot);
    for (let i = botList.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [botList[i], botList[j]] = [botList[j], botList[i]];
    }
    let assignedBots = 0;
    for (const rt of botList) {
      if (currentChasers + assignedBots < chasersNeeded) {
        rt.state.role = 'tag_chaser';
        assignedBots++;
      }
    }

    // Place every Tag player & bot on open-floor spots so nobody starts wedged in a bedroom corner!
    let tIdx = 0;
    for (const rt of this.players.values()) {
      const sp = pickOpenTagSpawn(tIdx++);
      rt.state.x = sp.x;
      rt.state.y = sp.y;
      rt.state.vx = 0;
      rt.state.vy = 0;
      rt.botStuckTimer = 0;
      rt.botLastProgressX = sp.x;
      rt.botLastProgressY = sp.y;
      rt.botJukePhase = Math.random() * Math.PI * 2;
      rt.botDirHoldTimer = 0;
      rt.botTargetX = undefined;
      rt.botTargetY = undefined;
      rt.botActivitySpotId = null;
      rt.botActivityPhase = undefined;
      rt.state.bubble =
        rt.state.role === 'tag_chaser'
          ? { text: 'Ako ang TAYA! 🔥', ttl: 2.2, maxTtl: 2.2, tone: 'danger' }
          : { text: 'Habulan na! 🏃', ttl: 2.0, maxTtl: 2.0, tone: 'neutral' };
      resolveWorldAndObstacles(rt.state, this.doors);
      rt.botLastProgressX = rt.state.x;
      rt.botLastProgressY = rt.state.y;
    }

    this.announcement = `Local Habulan! ${chasersNeeded} Taya Chaser${chasersNeeded > 1 ? 's' : ''} loose!`;
    this.announcementTimer = 4;
  }

  private setupPasaPichaMatch(): void {
    const allHumans = Array.from(this.players.values());
    const defendersHumans = allHumans.filter(
      (p, idx) => (this.preferredTeams.get(p.state.uid) ?? (idx % 2 === 0 ? 'a' : 'b')) === 'a',
    );
    const runnerHumans = allHumans.filter(
      (p, idx) => (this.preferredTeams.get(p.state.uid) ?? (idx % 2 === 0 ? 'a' : 'b')) === 'b',
    );

    const usedChars = new Set(allHumans.map((h) => h.state.characterId));
    const pickBotChar = () => {
      const c = ALL_CAST_IDS.find((id) => !usedChars.has(id)) ?? 'miguel';
      usedChars.add(c);
      return c;
    };

    const units: PasaPichaUnit[] = [];
    const lines: Array<{ lineId: PasaPichaLineId; y: number }> = [
      { lineId: 'line1', y: PP_LINE_Y1 },
      { lineId: 'center', y: (PP_LINE_Y1 + PP_LINE_Y2) / 2 },
      { lineId: 'line2', y: PP_LINE_Y2 },
    ];
    const isSwitchableDefender = defendersHumans.length <= 1;

    lines.forEach((line, idx) => {
      const human = isSwitchableDefender ? defendersHumans[0] : defendersHumans[idx];
      const controlled = isSwitchableDefender ? idx === 0 && Boolean(human) : Boolean(human);
      const cid = human ? human.state.characterId : pickBotChar();
      units.push({
        id: `def-${line.lineId}`,
        team: 'defender',
        slotIndex: idx as 0 | 1 | 2,
        lineId: line.lineId,
        controllerUid: controlled && human ? human.state.uid : null,
        controllerName: human ? human.state.displayName : `${CAST_NAMES[cid] ?? cid} (AI)`,
        characterId: cid,
        customAvatar: human?.state.customAvatar,
        isAi: !controlled,
        x: line.lineId === 'center' ? PP_CENTER_X : PP_CENTER_X + (idx === 0 ? -90 : 90),
        y: line.y,
        vx: 0,
        vy: 0,
        facing: 1,
        direction: 'front',
        animTime: 0,
        stamina: 100,
        staminaExhausted: false,
        isRunning: false,
        hasPizza: false,
        stunTimer: 0,
        invulnTimer: 0,
        deliveries: 0,
        tags: 0,
      });
    });

    const runnerSpawns = getSafeRunnerSpawnXs(3);
    for (let i = 0; i < 3; i++) {
      const human = runnerHumans[i];
      const cid = human ? human.state.characterId : pickBotChar();
      units.push({
        id: `run-${i}`,
        team: 'runner',
        slotIndex: i as 0 | 1 | 2,
        lineId: null,
        controllerUid: human ? human.state.uid : null,
        controllerName: human ? human.state.displayName : `${CAST_NAMES[cid] ?? cid} (AI)`,
        characterId: cid,
        customAvatar: human?.state.customAvatar,
        isAi: !human,
        x: runnerSpawns[i],
        y: PP_START_ZONE_Y,
        vx: 0,
        vy: 0,
        facing: 1,
        direction: 'back',
        animTime: 0,
        stamina: 100,
        staminaExhausted: false,
        isRunning: false,
        hasPizza: true,
        stunTimer: 0,
        invulnTimer: 0,
        deliveries: 0,
        tags: 0,
        chargeRatio: 0,
        dashTimer: 0,
        dashCooldown: 0,
        isCharging: false,
      });
    }

    this.runnerChargeState.clear();
    this.pasaPicha = {
      runnersScore: 0,
      defendersScore: 0,
      runnerTargetScore: PP_TARGET_DELIVERIES,
      units,
      bursts: [],
      lastEventText: 'Local Zero-Lag Housemates Pasa-Picha! Hold sprint to charge dash!',
      isSwitchableDefender,
    };
  }

  private setupDoweeDonutMatch(): void {
    const allHumans = Array.from(this.players.values());
    const chocoHumans = allHumans.filter(
      (p, idx) => (this.preferredTeams.get(p.state.uid) ?? (idx % 2 === 0 ? 'a' : 'b')) === 'a',
    );
    const berryHumans = allHumans.filter(
      (p, idx) => (this.preferredTeams.get(p.state.uid) ?? (idx % 2 === 0 ? 'a' : 'b')) === 'b',
    );
    const usedChars = new Set(allHumans.map((h) => h.state.characterId));
    const pickBotChar = () => {
      const c = ALL_CAST_IDS.find((id) => !usedChars.has(id)) ?? 'gehlee';
      usedChars.add(c);
      return c;
    };

    const buildRoster = (list: LocalPlayerRuntime[], prefix: string): DonutRosterEntry[] => {
      const out: DonutRosterEntry[] = list.slice(0, 3).map((h) => ({
        uid: h.state.uid,
        displayName: h.state.displayName,
        characterId: h.state.characterId,
        customAvatar: h.state.customAvatar,
        isAi: false,
      }));
      while (out.length < 3) {
        const cid = pickBotChar();
        out.push({
          uid: `ai-${prefix}-${out.length}`,
          displayName: `${CAST_NAMES[cid] ?? cid} (AI)`,
          characterId: cid,
          isAi: true,
        });
      }
      return out;
    };

    const chocoRoster = buildRoster(chocoHumans, 'choco');
    const strawberryRoster = buildRoster(berryHumans, 'berry');

    this.doweeDonut = {
      boardSize: 8,
      pieces: createInitialDonutBoard(),
      activeTeam: 'choco',
      activePlayerUid: chocoRoster[0].uid,
      activePlayerName: chocoRoster[0].displayName,
      forcedPieceId: null,
      chocoRoster,
      strawberryRoster,
      chocoTurnIdx: 0,
      strawberryTurnIdx: 0,
      chocoScore: 0,
      strawberryScore: 0,
      turnTimeLeft: DONUT_TURN_SEC,
      maxTurnSec: DONUT_TURN_SEC,
      lastMove: null,
      lastEventText: `${chocoRoster[0].displayName} opens for Choco Donuts!`,
    };
    this.donutAiTimer = 0.65;
  }

  public returnToLobby(): void {
    if (!this.isHost) return;
    this.status = 'lobby';
    for (const [uid, rt] of this.players.entries()) {
      if (rt.isBot) this.players.delete(uid);
    }
    this.pasaPicha = undefined;
    this.doweeDonut = undefined;
    this.broadcastHostState();
    this.advertiseRoom();
  }

  public toggleActivityEvent(): void {
    if (!this.isHost || this.mode !== 'tambay') return;
    this.activityEventUnlocked = !this.activityEventUnlocked;
    const actDoor = this.doors.find((d) => d.id === 'door-activity');
    if (actDoor) actDoor.lockedForPlayer = !this.activityEventUnlocked;
    this.announcement = this.activityEventUnlocked
      ? 'Kuya unlocked the Activity Area!'
      : 'Activity Area door closed.';
    this.announcementTimer = 3.2;
    this.broadcastHostState();
  }

  public launchMiniGame(mode: 'pasa_picha' | 'dowee_donut'): void {
    if (!this.isHost) return;
    this.mode = mode;
    this.durationSec = mode === 'pasa_picha' ? PP_DEFAULT_DURATION_SEC : DONUT_DEFAULT_DURATION_SEC;
    this.startMatch();
  }

  public switchPasaPichaLine(lineId: PasaPichaLineId): void {
    if (!this.isHost) {
      this.sendPeerCmd('switchLine', { lineId });
      return;
    }
    this.applySwitchPasaPichaLine(this.localUid, lineId);
  }

  private applySwitchPasaPichaLine(uid: string, lineId: PasaPichaLineId): void {
    const pp = this.pasaPicha;
    if (!pp || !pp.isSwitchableDefender) return;
    const target = pp.units.find((u) => u.team === 'defender' && u.lineId === lineId);
    const current = pp.units.find((u) => u.team === 'defender' && u.controllerUid === uid);
    if (!target || !current || target.id === current.id) return;

    const myRt = this.players.get(uid);
    const humanChar = myRt?.state.characterId ?? current.characterId;
    const humanCustom = myRt?.state.customAvatar ?? current.customAvatar;
    const humanName = myRt?.state.displayName ?? current.controllerName;
    const swappedAiChar = target.characterId;
    const swappedAiCustom = target.customAvatar;
    const swappedAiName = target.controllerName;

    current.controllerUid = null;
    current.isAi = true;
    current.characterId = swappedAiChar;
    current.customAvatar = swappedAiCustom;
    current.controllerName = swappedAiName;

    target.controllerUid = uid;
    target.isAi = false;
    target.characterId = humanChar;
    target.customAvatar = humanCustom;
    target.controllerName = humanName;
    this.broadcastHostState();
  }

  public getEffectiveDonutFlipped(): boolean {
    if (this.donutManualFlip !== null) return this.donutManualFlip;
    const snap = this.getActiveSnapshot();
    const dd = snap?.doweeDonut;
    if (!dd) return false;
    const isStraw = dd.strawberryRoster.some((r) => r.uid === this.localUid);
    const isChoco = dd.chocoRoster.some((r) => r.uid === this.localUid);
    return isStraw && !isChoco;
  }

  public toggleDonutFlip(): boolean {
    const next = !this.getEffectiveDonutFlipped();
    this.donutManualFlip = next;
    return next;
  }

  public handleMiniGameTap(clientX: number, clientY: number): void {
    const snap = this.getActiveSnapshot();
    if (!this.canvas || !snap || snap.status !== 'playing') return;
    if (snap.mode !== 'dowee_donut' || !snap.doweeDonut) return;
    const dd = snap.doweeDonut;
    if (dd.activePlayerUid !== this.localUid) return;

    const rect = this.canvas.getBoundingClientRect();
    const cell = screenToDonutCell(
      clientX - rect.left,
      clientY - rect.top,
      rect.width,
      rect.height,
      this.getEffectiveDonutFlipped(),
    );
    if (!cell) {
      if (!dd.forcedPieceId) this.selectedDonutId = null;
      return;
    }

    const allLegal = getLegalDonutMovesForSide(dd.pieces, dd.activeTeam, dd.forcedPieceId);
    if (this.selectedDonutId) {
      const move = allLegal.find(
        (m) => m.pieceId === this.selectedDonutId && m.toRow === cell.row && m.toCol === cell.col,
      );
      if (move) {
        if (this.isHost) {
          this.applyDonutMoveForUid(this.localUid, move);
        } else {
          this.sendPeerCmd('donutMove', move);
        }
        this.selectedDonutId = null;
        return;
      }
    }
    const clicked = dd.pieces.find(
      (p) => p.row === cell.row && p.col === cell.col && p.team === dd.activeTeam,
    );
    if (clicked && allLegal.some((m) => m.pieceId === clicked.id)) {
      this.selectedDonutId = clicked.id;
    } else if (!dd.forcedPieceId) {
      this.selectedDonutId = null;
    }
  }

  private applyDonutMoveForUid(uid: string, move: DonutMove): void {
    const dd = this.doweeDonut;
    if (!dd || this.status !== 'playing' || dd.activePlayerUid !== uid) return;
    const legal = getLegalDonutMovesForSide(dd.pieces, dd.activeTeam, dd.forcedPieceId);
    const valid = legal.find(
      (m) => m.pieceId === move.pieceId && m.toRow === move.toRow && m.toCol === move.toCol,
    );
    if (!valid) return;
    this.executeDonutMove(valid, uid);
  }

  private executeDonutMove(move: DonutMove, actorUid: string): void {
    const dd = this.doweeDonut;
    if (!dd) return;
    const actorRt = this.players.get(actorUid);
    const prevTeam = dd.activeTeam;
    const applied = applyDonutMove(dd.pieces, move);
    dd.pieces = applied.nextPieces;
    dd.lastMove = {
      pieceId: move.pieceId,
      team: prevTeam,
      fromRow: move.fromRow,
      fromCol: move.fromCol,
      toRow: move.toRow,
      toCol: move.toCol,
      captured: Boolean(move.captureId),
      promoted: applied.promoted,
      atMs: Date.now(),
    };
    if (move.captureId) {
      if (prevTeam === 'choco') dd.chocoScore += 1;
      else dd.strawberryScore += 1;
      if (actorRt) actorRt.state.matchTags += 1;
    }
    if (applied.promoted && actorRt) actorRt.state.matchBonks += 1;

    // Multi-jump check
    if (move.captureId && !applied.promoted) {
      const followUps = getLegalDonutMovesForSide(dd.pieces, prevTeam, move.pieceId).filter(
        (m) => m.captureId !== null,
      );
      if (followUps.length > 0) {
        dd.forcedPieceId = move.pieceId;
        dd.turnTimeLeft = DONUT_TURN_SEC;
        dd.lastEventText = `${dd.activePlayerName} double-jump ready!`;
        this.donutAiTimer = 0.45;
        this.broadcastHostState();
        return;
      }
    }

    dd.forcedPieceId = null;
    const counts = countDonuts(dd.pieces);
    if (counts.choco === 0 || getLegalDonutMovesForSide(dd.pieces, 'choco', null).length === 0) {
      this.finishDonutMatch('strawberry', 'Team Strawberry Wins Housemates Donut Dama!');
      return;
    }
    if (
      counts.strawberry === 0 ||
      getLegalDonutMovesForSide(dd.pieces, 'strawberry', null).length === 0
    ) {
      this.finishDonutMatch('choco', 'Team Choco Wins Housemates Donut Dama!');
      return;
    }

    this.advanceDonutTurn();
    this.broadcastHostState();
  }

  private advanceDonutTurn(): void {
    const dd = this.doweeDonut;
    if (!dd) return;
    if (dd.activeTeam === 'choco') {
      dd.activeTeam = 'strawberry';
      dd.strawberryTurnIdx = (dd.strawberryTurnIdx + 1) % dd.strawberryRoster.length;
      const next = dd.strawberryRoster[dd.strawberryTurnIdx];
      dd.activePlayerUid = next.uid;
      dd.activePlayerName = next.displayName;
    } else {
      dd.activeTeam = 'choco';
      dd.chocoTurnIdx = (dd.chocoTurnIdx + 1) % dd.chocoRoster.length;
      const next = dd.chocoRoster[dd.chocoTurnIdx];
      dd.activePlayerUid = next.uid;
      dd.activePlayerName = next.displayName;
    }
    dd.turnTimeLeft = DONUT_TURN_SEC;
    dd.forcedPieceId = null;
    this.donutAiTimer = 0.65;
  }

  private finishDonutMatch(winningSide: DonutTeam | 'draw', headline: string): void {
    if (this.status === 'ended') return;
    this.status = 'ended';
    const dd = this.doweeDonut;
    const players: MultiplayerMatchResultPlayer[] = Array.from(this.players.values())
      .filter((r) => !r.isBot)
      .map((r) => {
        const isChoco = dd?.chocoRoster.some((e) => e.uid === r.state.uid);
        const won = winningSide === 'draw' ? false : (winningSide === 'choco' && Boolean(isChoco)) || (winningSide === 'strawberry' && !isChoco);
        return {
          uid: r.state.uid,
          displayName: r.state.displayName,
          characterId: r.state.characterId,
          role: isChoco ? 'donut_choco' : 'donut_strawberry',
          hugs: 0,
          gehleeHugs: 0,
          bonks: r.state.matchBonks,
          tags: r.state.matchTags,
          coinsEarned: won ? 45 : 15,
          won,
        };
      });
    const res: MultiplayerMatchResult = {
      mode: 'dowee_donut',
      winningSide,
      headline,
      summary: `Choco ${dd?.chocoScore ?? 0} vs Strawberry ${dd?.strawberryScore ?? 0}`,
      durationSec: this.durationSec,
      players,
    };
    this.broadcastHostState();
    this.channel?.postMessage({ type: 'match:ended', roomCode: this.code, result: res });
    this.callbacks.onMatchEnded(res);
  }

  public sendChat(text: string): void {
    const clean = text.trim().slice(0, 140);
    if (!clean) return;
    if (!this.isHost) {
      this.sendPeerCmd('chat', { text: clean });
      return;
    }
    const local = this.players.get(this.localUid);
    this.addChatMessage(this.localUid, local?.state.displayName || 'Host', clean);
  }

  private addChatMessage(uid: string, senderName: string, raw: string): void {
    const text = raw.trim().slice(0, 140);
    if (!text) return;
    const now = Date.now();
    const msg: RoomChatMessage = {
      id: `${now}-${Math.random().toString(36).slice(2, 6)}`,
      uid,
      senderName,
      text,
      createdAt: now,
      expiresAt: now + 60_000,
    };
    this.chatMessages = [...this.chatMessages.filter((m) => m.expiresAt > now), msg].slice(-60);
    const rt = this.players.get(uid);
    if (rt) {
      rt.state.bubble = {
        text: text.slice(0, 42),
        ttl: 4.5,
        maxTtl: 4.5,
        tone: 'neutral',
      };
      this.broadcastHostState();
    }
    this.callbacks.onChatSync(this.chatMessages);
    this.channel?.postMessage({
      type: 'chat:sync',
      roomCode: this.code,
      messages: this.chatMessages,
    });
  }

  public triggerAction(): void {
    if (!this.isHost) {
      this.sendPeerCmd('action');
      return;
    }
    const rt = this.players.get(this.localUid);
    if (rt) this.performPlayerAction(rt);
  }

  public triggerPush(): void {
    if (!this.isHost) {
      this.sendPeerCmd('push');
      return;
    }
    const rt = this.players.get(this.localUid);
    if (rt) this.performPlayerPush(rt);
  }

  public triggerSpecial(kind: SpecialAbilityKind): void {
    if (!this.isHost) {
      if (kind === 'jeo_clean') {
        const local = this.remoteSnapshot?.players.find((p) => p.uid === this.localUid);
        if (local?.characterId === 'jeo') sound.playMopClean();
      }
      this.sendPeerCmd('special', { kind });
      return;
    }
    const rt = this.players.get(this.localUid);
    if (rt) this.performPlayerSpecial(rt, kind);
  }

  private clearPoseFlags(s: MultiplayerPlayerState): void {
    s.isSeated = false;
    s.isLying = false;
    s.inBed = false;
    s.isSleeping = false;
    s.isCooking = false;
    s.isEating = false;
    s.isWashingDishes = false;
    s.isDoingLaundry = false;
    s.isLiftingDumbbell = false;
    s.onTreadmill = false;
    s.inSauna = false;
  }

  private exitActiveSpot(rt: LocalPlayerRuntime): void {
    if (!rt.state.activeSpotId) return;
    rt.state.x = rt.spotExitX ?? rt.state.x;
    rt.state.y = rt.spotExitY ?? rt.state.y;
    rt.state.activeSpotId = null;
    rt.state.activityKind = null;
    this.clearPoseFlags(rt.state);
    resolveWorldAndObstacles(rt.state, this.doors);
  }

  private applySpotPose(s: MultiplayerPlayerState, kind: HouseActivityKind): void {
    this.clearPoseFlags(s);
    switch (kind) {
      case 'sofa':
      case 'sauna':
        s.isSeated = true;
        s.inSauna = kind === 'sauna';
        break;
      case 'dining':
        s.isSeated = true;
        s.isEating = true;
        break;
      case 'lounge':
        s.isLying = true;
        break;
      case 'bed':
        s.inBed = true;
        s.isSleeping = true;
        break;
      case 'treadmill':
        s.onTreadmill = true;
        break;
      case 'dumbbell':
        s.isLiftingDumbbell = true;
        break;
      case 'cook':
        s.isCooking = true;
        break;
      case 'wash':
        s.isWashingDishes = true;
        break;
      case 'laundry':
        s.isDoingLaundry = true;
        break;
    }
  }

  private performPlayerSpecial(rt: LocalPlayerRuntime, kind: SpecialAbilityKind): void {
    if (this.status !== 'playing') return;
    const s = rt.state;
    if (s.isOut || s.stunTimer > 0) return;
    if (kind === 'jeo_clean' && s.characterId === 'jeo') {
      if (s.activeSpotId) this.exitActiveSpot(rt);
      s.isMopping = !s.isMopping;
      if (s.isMopping) {
        if (s.uid === this.localUid) sound.playMopClean();
        s.bubble = { text: 'Linis mode! 🧹✨', ttl: 1.8, maxTtl: 1.8, tone: 'boost' };
      } else {
        s.bubble = { text: 'Done cleaning!', ttl: 1.2, maxTtl: 1.2, tone: 'neutral' };
      }
      this.broadcastHostState();
      return;
    }
    if (kind === 'gehlee_voice' && s.characterId === 'gehlee') {
      let jeoNear: LocalPlayerRuntime | null = null;
      let bestDist = Infinity;
      for (const other of this.players.values()) {
        if (other.state.uid === s.uid || other.state.characterId !== 'jeo' || other.state.isOut) continue;
        const d = Math.hypot(other.state.x - s.x, other.state.y - s.y);
        if (d <= 185 && d < bestDist) {
          bestDist = d;
          jeoNear = other;
        }
      }
      if (!jeoNear) return;
      s.bubble = { text: 'GEHLEEYAH! 💗', ttl: 2.2, maxTtl: 2.2, tone: 'love' };
      jeoNear.state.bubble = { text: 'Po?! Gehlee?! 🧹😳', ttl: 2.0, maxTtl: 2.0, tone: 'alert' };
      sound.playGehleeJeyowah();
      this.channel?.postMessage({
        type: 'room:voice',
        roomCode: this.code,
        kind: 'gehleeyah',
        uid: s.uid,
        x: s.x,
        y: s.y,
      });
      this.broadcastHostState();
    }
  }

  private performPlayerAction(rt: LocalPlayerRuntime): void {
    if (this.status !== 'playing') return;
    const s = rt.state;
    if (s.stunTimer > 0 || s.isOut) return;

    if (this.mode === 'tambay') {
      if (s.activeSpotId) {
        this.exitActiveSpot(rt);
        this.broadcastHostState();
        return;
      }
      const nearest = findNearestInteractiveSpot(s.x, s.y, 70);
      if (nearest) {
        s.isMopping = false;
        rt.spotExitX = nearest.spot.exitX ?? s.x;
        rt.spotExitY = nearest.spot.exitY ?? s.y;
        s.activeSpotId = nearest.spot.id;
        s.activityKind = nearest.spot.kind;
        s.x = nearest.spot.x;
        s.y = nearest.spot.y;
        s.direction = nearest.spot.facing;
        s.isMoving = false;
        s.isRunning = false;
        this.applySpotPose(s, nearest.spot.kind);
        this.broadcastHostState();
      }
      return;
    }

    if (this.mode === 'classic' && s.hugCooldown <= 0) {
      if (s.role === 'ronnie_hugger') {
        s.hugCooldown = 0.55;
        s.hugTimer = 0.3;
        for (const other of this.players.values()) {
          if (other.state.uid === s.uid || other.state.hugged) continue;
          if (other.state.role !== 'housemate' && other.state.role !== 'gehlee_target') continue;
          if (Math.hypot(other.state.x - s.x, other.state.y - s.y) <= HUG_RANGE + 14) {
            other.state.hugged = true;
            other.state.huggedByName = s.displayName;
            other.state.stunTimer = HUG_CATCH_DURATION;
            s.matchHugs += 1;
            if (other.state.role === 'gehlee_target') {
              s.matchGehleeHugs += 1;
              this.jeoAlert = null;
              if (this.jeoGehleeHugPhase === 'none') {
                this.jeoGehleeHugPhase = 'approach';
                this.jeoGehleeHugTimer = 30;
                this.jeoGehleeLineIdx = -1;
                this.jeoApproachTimer = 0;
              }
              const jeoRt = Array.from(this.players.values()).find(
                (o) => o.state.role === 'jeo_guard',
              );
              if (jeoRt) {
                jeoRt.state.jeoState = 'MOPPING';
                jeoRt.state.jeoForeverFrowning = false;
                jeoRt.state.bubble = {
                  text: 'Gehlee! Tabihan kita',
                  ttl: 1.4,
                  maxTtl: 1.4,
                  tone: 'love',
                };
              }
            }
            other.state.bubble = { text: 'Caught! 💕', ttl: 2.0, maxTtl: 2.0, tone: 'love' };
            s.bubble = { text: 'Hugged! 🎉', ttl: 1.5, maxTtl: 1.5, tone: 'love' };
            const left = Array.from(this.players.values()).filter(
              (o) => (o.state.role === 'housemate' || o.state.role === 'gehlee_target') && !o.state.hugged,
            );
            if (left.length === 0) {
              this.finishClassicMatch('hugger', 'Ronnie Hugged All Housemates!');
            }
            break;
          }
        }
      } else if (
        s.role === 'jeo_guard' &&
        s.jeoState !== 'WINDUP' &&
        s.jeoState !== 'STRIKING' &&
        this.jeoGehleeHugPhase !== 'approach' &&
        this.jeoGehleeHugPhase !== 'hugging' &&
        this.jeoGehleeHugPhase !== 'walk_away'
      ) {
        const ronnie = Array.from(this.players.values()).find(
          (o) => o.state.role === 'ronnie_hugger',
        );
        const ang = ronnie
          ? Math.atan2(ronnie.state.y - s.y, ronnie.state.x - s.x)
          : s.direction === 'left'
            ? Math.PI
            : s.direction === 'right'
              ? 0
              : s.direction === 'back'
                ? -Math.PI / 2
                : Math.PI / 2;
        this.startJeoBonk(rt, ang);
      }
      return;
    }

    if (this.mode === 'tag' && s.role === 'tag_chaser' && s.hugCooldown <= 0) {
      s.hugCooldown = 0.5;
      s.hugTimer = 0.24;
      for (const other of this.players.values()) {
        if (other.state.uid === s.uid || other.state.role !== 'tag_runner' || other.state.isOut) continue;
        if (Math.hypot(other.state.x - s.x, other.state.y - s.y) <= 64) {
          other.state.isOut = true;
          other.state.role = 'tag_out';
          other.state.hugged = true;
          other.state.huggedByName = s.displayName;
          other.state.bubble = { text: 'OUT! 😱', ttl: 2, maxTtl: 2, tone: 'danger' };
          s.bubble = { text: 'TAYA! Gotcha! 🎯', ttl: 1.5, maxTtl: 1.5, tone: 'danger' };
          s.matchTags += 1;
          const rem = Array.from(this.players.values()).filter(
            (o) => o.state.role === 'tag_runner' && !o.state.isOut,
          );
          if (rem.length === 0) {
            this.finishHouseMatch('tag', 'chasers', 'All Runners Caught!', 'Every housemate was tagged out!');
          }
          break;
        }
      }
    }
  }

  private startJeoBonk(rt: LocalPlayerRuntime, attackAngle: number): void {
    const s = rt.state;
    s.jeoState = 'WINDUP';
    s.jeoAttackKind = Math.random() < 0.62 ? 'mop' : 'punch';
    s.jeoStateTimer = JEO_WINDUP_SEC;
    s.jeoAttackProgress = 0;
    s.isMopping = true;
    s.hugCooldown = JEO_WINDUP_SEC + JEO_STRIKE_SEC + JEO_COOLDOWN_SEC;
    s.hugTimer = JEO_WINDUP_SEC + JEO_STRIKE_SEC;
    s.direction = directionFromVec(Math.cos(attackAngle) * 100, Math.sin(attackAngle) * 100, s.direction);
    rt.jeoAttackAngle = attackAngle;
    rt.jeoAttackHitDone = false;
    s.bubble = {
      text: s.jeoAttackKind === 'mop' ? 'Hampas ng mop! 🧹' : 'Suntok ka! 👊',
      ttl: 0.95,
      maxTtl: 0.95,
      tone: 'danger',
    };
  }

  private stepJeoCombatState(rt: LocalPlayerRuntime, dt: number): void {
    const s = rt.state;
    if (s.characterId !== 'jeo' && s.role !== 'jeo_guard') return;

    if (this.mode === 'classic' && s.role === 'jeo_guard') {
      const gehlee = Array.from(this.players.values()).find((p) => p.state.role === 'gehlee_target');
      s.jeoForeverFrowning = Boolean(gehlee?.state.hugged);
      if (!s.jeoState) s.jeoState = 'MOPPING';
    }

    if (s.jeoState === 'WINDUP') {
      s.jeoStateTimer = Math.max(0, (s.jeoStateTimer ?? 0) - dt);
      if (s.jeoStateTimer <= 0) {
        s.jeoState = 'STRIKING';
        s.jeoStateTimer = JEO_STRIKE_SEC;
        s.jeoAttackProgress = 0;
        rt.jeoAttackHitDone = false;
      }
      return;
    }

    if (s.jeoState === 'STRIKING') {
      s.jeoStateTimer = Math.max(0, (s.jeoStateTimer ?? 0) - dt);
      const prog = clamp(1 - s.jeoStateTimer / JEO_STRIKE_SEC, 0, 1);
      s.jeoAttackProgress = prog;
      const ang = rt.jeoAttackAngle ?? 0;
      s.x += Math.cos(ang) * 120 * dt;
      s.y += Math.sin(ang) * 120 * dt;
      s.direction = directionFromVec(Math.cos(ang) * 100, Math.sin(ang) * 100, s.direction);
      resolveWorldAndObstacles(s, this.doors);

      if (!rt.jeoAttackHitDone && prog >= 0.3) {
        rt.jeoAttackHitDone = true;
        const ronnie = Array.from(this.players.values()).find((p) => p.state.role === 'ronnie_hugger');
        if (ronnie) {
          const dx = ronnie.state.x - s.x;
          const dy = ronnie.state.y - s.y;
          const dist = Math.hypot(dx, dy);
          if (
            dist <= JEO_STRIKE_RANGE + 14 &&
            (ronnie.bonkInvulnTimer ?? 0) <= 0 &&
            ronnie.state.stunTimer <= 0
          ) {
            const nx = dist > 0.01 ? dx / dist : Math.cos(ang);
            const ny = dist > 0.01 ? dy / dist : Math.sin(ang);
            ronnie.knockVx = nx * 460;
            ronnie.knockVy = ny * 460;
            ronnie.state.stunTimer = JEO_STUN_SEC;
            ronnie.bonkInvulnTimer = 1.25;
            ronnie.state.hugTimer = 0;
            ronnie.state.stamina = Math.max(0, ronnie.state.stamina - 22);
            ronnie.state.bubble = { text: 'Aray! Ouch Jeo! 🧹', ttl: 1.4, maxTtl: 1.4, tone: 'danger' };
            s.bubble = { text: 'BONK! 🧹', ttl: 1.35, maxTtl: 1.35, tone: 'danger' };
            s.matchBonks += 1;
            sound.playBonk(s.jeoAttackKind === 'mop');
          }
        }
      }

      if (s.jeoStateTimer <= 0) {
        s.jeoState = 'COOLDOWN';
        s.jeoStateTimer = JEO_COOLDOWN_SEC;
        s.jeoAttackProgress = 0;
      }
      return;
    }

    if (s.jeoState === 'COOLDOWN') {
      s.jeoStateTimer = Math.max(0, (s.jeoStateTimer ?? 0) - dt);
      if (s.jeoStateTimer <= 0) {
        s.jeoState = this.mode === 'classic' && s.role === 'jeo_guard' && this.jeoAlert ? 'GUARDING' : 'MOPPING';
      }
      return;
    }

    if (s.isMopping || (this.mode === 'classic' && s.role === 'jeo_guard')) {
      s.jeoMopPhase = (s.jeoMopPhase ?? 0) + dt;
    }
  }

  private stepClassicGehleeAlert(dt: number): void {
    if (this.mode !== 'classic') {
      this.jeoAlert = null;
      return;
    }
    this.gehleeAlertCooldown = Math.max(0, this.gehleeAlertCooldown - dt);
    if (this.jeoAlert) {
      this.jeoAlert.ttl -= dt;
      if (this.jeoAlert.ttl <= 0) this.jeoAlert = null;
    }
    const list = Array.from(this.players.values());
    const ronnie = list.find((p) => p.state.role === 'ronnie_hugger');
    const gehlee = list.find((p) => p.state.role === 'gehlee_target' && !p.state.hugged);
    if (!ronnie || !gehlee) {
      this.jeoAlert = null;
      return;
    }
    const d = Math.hypot(ronnie.state.x - gehlee.state.x, ronnie.state.y - gehlee.state.y);
    if (d <= JEO_GUARD_GEHLEE_RADIUS) {
      this.jeoAlert = {
        targetUid: gehlee.state.uid,
        x: gehlee.state.x,
        y: gehlee.state.y,
        ttl: 2.8,
        maxTtl: 2.8,
        label: 'JEOWAHH!',
      };
      if (this.gehleeAlertCooldown <= 0) {
        this.gehleeAlertCooldown = 4.2;
        gehlee.state.bubble = {
          text: 'JEOWAHH! 🚨',
          ttl: 2.2,
          maxTtl: 2.2,
          tone: 'danger',
        };
        const jeo = list.find((p) => p.state.role === 'jeo_guard');
        if (jeo && jeo.state.jeoState !== 'WINDUP' && jeo.state.jeoState !== 'STRIKING') {
          if (jeo.state.jeoState === 'MOPPING' || !jeo.state.jeoState) jeo.state.jeoState = 'GUARDING';
          jeo.state.bubble = {
            text: 'GEHLEEYAHH! 🧹',
            ttl: 2.0,
            maxTtl: 2.0,
            tone: 'danger',
          };
        }
        this.announcement = 'GEHLEE: "JEOWAHH!" Jeo, follow the alert arrow!';
        this.announcementTimer = 2.8;
        const local = this.players.get(this.localUid);
        if (
          !local ||
          local.state.uid === gehlee.state.uid ||
          local.state.role === 'jeo_guard' ||
          Math.hypot(local.state.x - gehlee.state.x, local.state.y - gehlee.state.y) <= 320
        ) {
          sound.playGehleeJeyowah();
        }
        this.channel?.postMessage({
          type: 'room:voice',
          roomCode: this.code,
          kind: 'gehleeyah',
          uid: gehlee.state.uid,
          x: gehlee.state.x,
          y: gehlee.state.y,
        });
      }
    }
  }

  private stepClassicJeoGehleeHug(dt: number): void {
    if (this.mode !== 'classic') return;
    if (this.jeoGehleeHugPhase === 'none' || this.jeoGehleeHugPhase === 'done') return;

    const list = Array.from(this.players.values());
    const jeoRt = list.find((p) => p.state.role === 'jeo_guard');
    const gehleeRt = list.find((p) => p.state.role === 'gehlee_target');
    if (!jeoRt || !gehleeRt) {
      this.jeoGehleeHugPhase = 'done';
      return;
    }
    const jeo = jeoRt.state;
    const gehlee = gehleeRt.state;
    jeo.jeoState = 'MOPPING';
    jeo.jeoForeverFrowning = false;
    this.jeoAlert = null;

    if (this.jeoGehleeHugPhase === 'approach') {
      this.jeoApproachTimer += dt;
      const waitingOnHug = gehlee.stunTimer > 0.1;
      const gInGirls = pointInBox(gehlee.x, gehlee.y, ROOM_ZONES.girls);
      const tx = gInGirls ? 742 : gehlee.x + (waitingOnHug ? -42 : -19);
      const ty = gInGirls ? 1040 : gehlee.y;
      const distHug = Math.hypot(tx - jeo.x, ty - jeo.y);

      if (!waitingOnHug && (distHug <= 44 || this.jeoApproachTimer >= 1.1)) {
        if (jeo.activeSpotId) this.exitBotSpot(jeoRt);
        if (gehlee.activeSpotId) this.exitBotSpot(gehleeRt);
        if (gInGirls) {
          gehlee.x = 761;
          gehlee.y = 1040;
        }
        jeo.x = gehlee.x - 19;
        jeo.y = gehlee.y;
        jeo.vx = 0;
        jeo.vy = 0;
        jeo.isMoving = false;
        jeo.isRunning = false;
        jeo.direction = 'right';
        jeo.isHuggingGehlee = true;
        gehlee.vx = 0;
        gehlee.vy = 0;
        gehlee.isMoving = false;
        gehlee.isRunning = false;
        gehlee.direction = 'left';
        gehlee.isHuggingJeo = true;
        this.jeoGehleeHugPhase = 'hugging';
        this.jeoGehleeHugTimer = 30;
        this.jeoGehleeLineIdx = 0;
        this.jeoApproachTimer = 0;
        const firstLine = JEO_GEHLEE_HUG_SCRIPT[0];
        if (firstLine) {
          if (firstLine.speaker === 'jeo') {
            jeo.bubble = { text: firstLine.text, ttl: 3.65, maxTtl: 3.65, tone: 'love' };
            gehlee.bubble = null;
          } else {
            gehlee.bubble = { text: firstLine.text, ttl: 3.65, maxTtl: 3.65, tone: 'love' };
            jeo.bubble = null;
          }
        }
        return;
      }

      if (distHug > 8) {
        const wp = findNextNavWaypoint(jeo.x, jeo.y, tx, ty, this.doors, false, undefined, 'girls');
        const gx = wp.x - jeo.x;
        const gy = wp.y - jeo.y;
        const gd = Math.hypot(gx, gy) || 1;
        const spd = distHug > 160 ? 340 : 230;
        jeo.vx = (gx / gd) * spd;
        jeo.vy = (gy / gd) * spd;
        jeo.x += jeo.vx * dt;
        jeo.y += jeo.vy * dt;
        resolveWorldAndObstacles(jeo, this.doors, undefined, 'girls');
        jeo.direction = directionFromVec(jeo.vx, jeo.vy, jeo.direction);
        jeo.isMoving = true;
        jeo.isRunning = true;
        jeo.animTime += dt * 1.4;
      }
      return;
    }

    if (this.jeoGehleeHugPhase === 'hugging') {
      jeo.x = gehlee.x - 19;
      jeo.y = gehlee.y;
      jeo.vx = 0;
      jeo.vy = 0;
      jeo.isMoving = false;
      jeo.isRunning = false;
      jeo.direction = 'right';
      jeo.isHuggingGehlee = true;
      gehlee.vx = 0;
      gehlee.vy = 0;
      gehlee.isMoving = false;
      gehlee.isRunning = false;
      gehlee.direction = 'left';
      gehlee.isHuggingJeo = true;

      this.jeoGehleeHugTimer -= dt;
      const elapsed = clamp(30 - this.jeoGehleeHugTimer, 0, 30);
      const lineIdx = Math.min(JEO_GEHLEE_HUG_SCRIPT.length - 1, Math.floor(elapsed / 3.75));
      if (lineIdx > this.jeoGehleeLineIdx) {
        this.jeoGehleeLineIdx = lineIdx;
        const entry = JEO_GEHLEE_HUG_SCRIPT[lineIdx];
        if (entry.speaker === 'jeo') {
          jeo.bubble = { text: entry.text, ttl: 3.55, maxTtl: 3.55, tone: 'love' };
          gehlee.bubble = null;
        } else {
          gehlee.bubble = { text: entry.text, ttl: 3.55, maxTtl: 3.55, tone: 'love' };
          jeo.bubble = null;
        }
      }
      if (this.jeoGehleeHugTimer <= 0) {
        this.jeoGehleeHugPhase = 'walk_away';
        this.jeoGehleeHugTimer = 5.4;
        this.jeoGehleeLineIdx = -1;
        jeo.isHuggingGehlee = false;
        gehlee.isHuggingJeo = false;
      }
      return;
    }

    if (this.jeoGehleeHugPhase === 'walk_away') {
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
      }
    }
  }

  private resolvePlayerPairSeparation(): void {
    if (this.mode !== 'classic' && this.mode !== 'tag') return;
    const active = Array.from(this.players.values()).filter(
      (r) => !r.state.activeSpotId && !(this.mode === 'tag' && r.state.isOut),
    );
    const minSep = PLAYER_RADIUS * 1.98;
    for (let i = 0; i < active.length; i++) {
      for (let j = i + 1; j < active.length; j++) {
        const a = active[i];
        const b = active[j];
        if (
          this.jeoGehleeHugPhase === 'hugging' &&
          ((a.state.role === 'jeo_guard' && b.state.role === 'gehlee_target') ||
            (b.state.role === 'jeo_guard' && a.state.role === 'gehlee_target'))
        ) {
          continue;
        }
        const dx = b.state.x - a.state.x;
        const dy = b.state.y - a.state.y;
        const dist = Math.hypot(dx, dy);
        if (dist < minSep) {
          // Deterministic tie-break using uid compare prevents corner sign-flipping flicker
          const stableAngle = a.state.uid < b.state.uid ? 0 : Math.PI;
          const nx = dist > 0.5 ? dx / dist : Math.cos(stableAngle);
          const ny = dist > 0.5 ? dy / dist : Math.sin(stableAngle);
          const overlap = Math.min(4.0, (minSep - dist) * 0.42);
          const aForb = this.mode === 'classic' && a.isBot ? getForbiddenBedroomForCast(a.state.characterId) : null;
          const bForb = this.mode === 'classic' && b.isBot ? getForbiddenBedroomForCast(b.state.characterId) : null;
          a.state.x -= nx * overlap;
          a.state.y -= ny * overlap;
          b.state.x += nx * overlap;
          b.state.y += ny * overlap;
          resolveWorldAndObstacles(a.state, this.doors, undefined, aForb);
          resolveWorldAndObstacles(b.state, this.doors, undefined, bForb);
        }
      }
    }
  }

  private performPlayerPush(rt: LocalPlayerRuntime): void {
    if (this.status !== 'playing' || this.mode !== 'tambay') return;
    const s = rt.state;
    if (s.pushCooldown > 0 || s.stunTimer > 0) return;
    s.pushCooldown = 4.0;
    for (const other of this.players.values()) {
      if (other.state.uid === s.uid || other.state.isOut) continue;
      const dx = other.state.x - s.x;
      const dy = other.state.y - s.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist <= 75) {
        other.knockVx = (dx / dist) * 260;
        other.knockVy = (dy / dist) * 260;
        other.state.stunTimer = Math.max(other.state.stunTimer, 0.35);
      }
    }
  }

  private finishClassicMatch(winningSide: 'hugger' | 'survivors', headline: string): void {
    this.finishHouseMatch(
      'classic',
      winningSide,
      headline,
      winningSide === 'hugger' ? 'Ronnie completed the hugs!' : 'Survivors & Jeo protected the house!',
    );
  }

  private finishHouseMatch(
    mode: MultiplayerMode,
    winningSide: MultiplayerMatchResult['winningSide'],
    headline: string,
    summary: string,
  ): void {
    if (this.status === 'ended') return;
    this.status = 'ended';
    const players: MultiplayerMatchResultPlayer[] = Array.from(this.players.values())
      .filter((r) => !r.isBot)
      .map((r) => {
        const s = r.state;
        const won =
          winningSide === 'hugger'
            ? s.role === 'ronnie_hugger'
            : winningSide === 'survivors'
              ? s.role !== 'ronnie_hugger'
              : winningSide === 'chasers'
                ? s.role === 'tag_chaser'
                : s.role === 'tag_runner' && !s.isOut;
        const hugCoins = s.matchHugs * COIN_PER_HUG + s.matchGehleeHugs * (COIN_GEHLEE_HUG - COIN_PER_HUG);
        return {
          uid: s.uid,
          displayName: s.displayName,
          characterId: s.characterId,
          role: s.role,
          hugs: s.matchHugs,
          gehleeHugs: s.matchGehleeHugs,
          bonks: s.matchBonks,
          tags: s.matchTags,
          coinsEarned: (won ? 40 : 12) + hugCoins,
          won,
        };
      });
    const res: MultiplayerMatchResult = {
      mode,
      winningSide,
      headline,
      summary,
      durationSec: this.durationSec,
      players,
    };
    this.broadcastHostState();
    this.channel?.postMessage({ type: 'match:ended', roomCode: this.code, result: res });
    this.callbacks.onMatchEnded(res);
  }

  public attachCanvas(canvas: HTMLCanvasElement, width: number, height: number): void {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resize(width, height);
    this.ensureLoop();
  }

  public detachCanvas(): void {
    this.canvas = null;
    this.ctx = null;
    this.clearInputs();
  }

  public resize(width: number, height: number): void {
    if (!this.canvas || !this.ctx) return;
    const safeW = Math.max(240, Math.floor(width));
    const safeH = Math.max(240, Math.floor(height));
    const dpr = getOptimalCanvasDpr();
    this.viewW = safeW;
    this.viewH = safeH;
    this.canvas.width = Math.floor(safeW * dpr);
    this.canvas.height = Math.floor(safeH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public setKey(code: string, down: boolean): void {
    if (down && this.getActiveSnapshot()?.mode === 'pasa_picha') {
      if (code === 'Digit1') this.switchPasaPichaLine('line1');
      if (code === 'Digit2') this.switchPasaPichaLine('center');
      if (code === 'Digit3') this.switchPasaPichaLine('line2');
    }
    if (down) this.keys.add(code);
    else this.keys.delete(code);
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
    this.sprintTouch = held;
  }

  public clearInputs(): void {
    this.keys.clear();
    this.joyX = 0;
    this.joyY = 0;
    this.sprintTouch = false;
  }

  private readLocalInput(): { moveX: number; moveY: number; sprint: boolean } {
    let x = this.joyX;
    let y = this.joyY;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    const m = Math.hypot(x, y);
    if (m > 1) {
      x /= m;
      y /= m;
    }
    const sprint =
      this.sprintTouch || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    return { moveX: x, moveY: y, sprint };
  }

  private getActiveSnapshot(): MultiplayerSnapshot | null {
    if (this.isHost) {
      if (!this.code) return null;
      return {
        code: this.code,
        name: this.name,
        mode: this.mode,
        isPrivate: this.isPrivate,
        status: this.status,
        hostUid: this.hostUid,
        maxPlayers: this.maxPlayers,
        durationSec: this.durationSec,
        timeLeft: Math.max(0, Math.round(this.timeLeft * 10) / 10),
        tagTargetPlayers: this.tagTargetPlayers,
        tagChaserCount: this.tagChaserCount,
        activityEventUnlocked: this.activityEventUnlocked,
        announcement: this.announcement,
        players: Array.from(this.players.values()).map((r) => ({ ...r.state })),
        doors: this.doors.map((d) => ({
          id: d.id,
          openAmount: d.openAmount,
          lockedForPlayer: d.lockedForPlayer,
        })),
        coffee: { active: this.coffee.active, x: this.coffee.x, y: this.coffee.y },
        jeoAlert: this.jeoAlert ? { ...this.jeoAlert } : null,
        pasaPicha: this.pasaPicha,
        doweeDonut: this.doweeDonut,
        teamAssignments: Object.fromEntries(this.preferredTeams.entries()),
      };
    }
    return this.remoteSnapshot;
  }

  private broadcastHostState(): void {
    const snap = this.getActiveSnapshot();
    if (!snap) return;
    this.callbacks.onRoomState(snap);
    this.channel?.postMessage({ type: 'room:state', roomCode: this.code, snapshot: snap });
  }

  private ensureLoop(): void {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private stepHost(dt: number): void {
    if (this.announcementTimer > 0) {
      this.announcementTimer -= dt;
      if (this.announcementTimer <= 0) this.announcement = null;
    }

    if (this.status !== 'playing') return;

    const myRt = this.players.get(this.localUid);
    if (myRt) {
      const inp = this.readLocalInput();
      myRt.inputX = inp.moveX;
      myRt.inputY = inp.moveY;
      myRt.inputSprint = inp.sprint;
    }

    if (this.mode !== 'tambay') {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 0) {
        if (this.mode === 'classic') {
          this.finishClassicMatch('survivors', 'Time Up — Survivors & Jeo Win!');
          return;
        }
        if (this.mode === 'tag') {
          this.finishHouseMatch('tag', 'runners', 'Time Up — Runners Win!', 'Runners escaped the Taya Chasers!');
          return;
        }
        if (this.mode === 'pasa_picha' && this.pasaPicha) {
          const pp = this.pasaPicha;
          const side =
            pp.runnersScore > pp.defendersScore
              ? 'runners'
              : pp.defendersScore > pp.runnersScore
                ? 'defenders'
                : 'draw';
          this.finishPasaPichaMatch(side, 'Time Up — Final Pasa-Picha Score!');
          return;
        }
        if (this.mode === 'dowee_donut' && this.doweeDonut) {
          const c = countDonuts(this.doweeDonut.pieces);
          const side =
            c.choco > c.strawberry ? 'choco' : c.strawberry > c.choco ? 'strawberry' : 'draw';
          this.finishDonutMatch(side, 'Time Up — Housemates Donut Dama Decision!');
          return;
        }
      }
    }

    if (this.mode === 'pasa_picha' && this.pasaPicha) {
      this.stepPasaPicha(dt);
      return;
    }

    if (this.mode === 'dowee_donut' && this.doweeDonut) {
      this.stepDoweeDonut(dt);
      return;
    }

    // Coffee pickup in Classic mode
    if (this.mode === 'classic') {
      if (this.coffee.active) {
        this.coffee.ttl -= dt;
        if (this.coffee.ttl <= 0) {
          this.coffee.active = false;
          this.coffeeCooldown = 14;
        }
      } else {
        this.coffeeCooldown -= dt;
        if (this.coffeeCooldown <= 0) {
          const spot = COFFEE_SPAWN_SPOTS[Math.floor(Math.random() * COFFEE_SPAWN_SPOTS.length)];
          if (spot) {
            this.coffee = { active: true, x: spot.x, y: spot.y, ttl: 16 };
          }
        }
      }
    }

    // Step all players & AI bots
    for (const rt of this.players.values()) {
      const s = rt.state;
      s.stunTimer = Math.max(0, s.stunTimer - dt);
      s.hugTimer = Math.max(0, s.hugTimer - dt);
      s.hugCooldown = Math.max(0, s.hugCooldown - dt);
      s.pushCooldown = Math.max(0, s.pushCooldown - dt);
      s.turboTimer = Math.max(0, s.turboTimer - dt);
      rt.bonkInvulnTimer = Math.max(0, (rt.bonkInvulnTimer ?? 0) - dt);
      if (s.bubble) {
        s.bubble.ttl -= dt;
        if (s.bubble.ttl <= 0) s.bubble = null;
      }

      if (rt.isBot) {
        this.updateBotInputs(rt, dt);
      }

      if (Math.hypot(rt.knockVx, rt.knockVy) > 8) {
        s.x += rt.knockVx * dt;
        s.y += rt.knockVy * dt;
        const decay = Math.exp(-9.5 * dt);
        rt.knockVx *= decay;
        rt.knockVy *= decay;
        resolveWorldAndObstacles(s, this.doors);
      } else {
        rt.knockVx = 0;
        rt.knockVy = 0;
      }

      if (s.activeSpotId) {
        s.isMoving = false;
        s.isRunning = false;
        s.animTime +=
          dt *
          (s.onTreadmill
            ? 1.65
            : s.isCooking || s.isWashingDishes || s.isDoingLaundry
              ? 1.45
              : s.isLiftingDumbbell
                ? 1.35
                : 0.45);
        s.stamina = Math.min(100, s.stamina + STAMINA_REGEN_IDLE * dt);
        continue;
      }

      const hugSceneLock =
        this.mode === 'classic' &&
        ((s.role === 'jeo_guard' &&
          (this.jeoGehleeHugPhase === 'approach' || this.jeoGehleeHugPhase === 'hugging')) ||
          (s.role === 'gehlee_target' &&
            (this.jeoGehleeHugPhase === 'approach' || this.jeoGehleeHugPhase === 'hugging')));
      const jeoAttackLock =
        s.jeoState === 'WINDUP' || s.jeoState === 'STRIKING';
      const controlScale = jeoAttackLock || hugSceneLock ? 0 : s.stunTimer > 0 ? 0.32 : 1;

      const mag = Math.hypot(rt.inputX, rt.inputY);
      const wantsSprint =
        rt.inputSprint &&
        mag > 0.1 &&
        !s.staminaExhausted &&
        s.stunTimer <= 0 &&
        !jeoAttackLock &&
        !hugSceneLock;
      if (this.mode !== 'tambay') {
        if (wantsSprint) {
          s.stamina = Math.max(0, s.stamina - STAMINA_DRAIN_PER_SEC * dt);
          if (s.stamina <= 0.5) s.staminaExhausted = true;
        } else {
          const regen = mag > 0.1 ? STAMINA_REGEN_WALK : STAMINA_REGEN_IDLE;
          s.stamina = Math.min(100, s.stamina + regen * dt);
          if (s.stamina >= 25) s.staminaExhausted = false;
        }
      } else {
        s.stamina = 100;
        s.staminaExhausted = false;
      }

      let speed = (wantsSprint ? PLAYER_RUN_SPEED : PLAYER_WALK_SPEED) * controlScale;
      if (s.turboTimer > 0) speed *= PLAYER_TURBO_MULT;
      if (s.role === 'ronnie_hugger') speed *= 1.07;
      else if (s.role === 'jeo_guard') speed *= 1.03;
      else if (s.role === 'tag_chaser') speed *= 1.06;
      if (this.mode === 'tag' && s.isOut) speed *= 0.85;

      const botForbidden =
        this.mode === 'classic' && rt.isBot
          ? getForbiddenBedroomForCast(s.characterId)
          : null;
      const prevX = s.x;
      const prevY = s.y;
      const desiredVx = rt.inputX * speed;
      const desiredVy = rt.inputY * speed;
      const moveSmooth = 1 - Math.exp(-18 * dt);
      s.vx += (desiredVx - s.vx) * moveSmooth;
      s.vy += (desiredVy - s.vy) * moveSmooth;
      if (mag <= 0.05 && Math.hypot(s.vx, s.vy) < 8) {
        s.vx = 0;
        s.vy = 0;
      }

      const dist = Math.hypot(s.vx * dt, s.vy * dt);
      const subSteps = Math.max(1, Math.ceil(dist / 6));
      const subDt = dt / subSteps;
      for (let i = 0; i < subSteps; i++) {
        s.x += s.vx * subDt;
        s.y += s.vy * subDt;
        resolveWorldAndObstacles(s, this.doors, undefined, botForbidden);
      }

      const movedDist = Math.hypot(s.x - prevX, s.y - prevY);
      const actualSpeed = dt > 0.0001 ? movedDist / dt : 0;
      // Zero velocity along blocked wall axis so characters don't moonwalk/jitter
      if (dist > 0.01 && movedDist < dist * 0.35) {
        s.vx = (s.x - prevX) / Math.max(0.0001, dt);
        s.vy = (s.y - prevY) / Math.max(0.0001, dt);
      }

      const actuallyMoving = actualSpeed > 18 && controlScale > 0;
      s.isMoving = actuallyMoving;
      s.isRunning = wantsSprint && actuallyMoving;
      if (actuallyMoving) {
        rt.botDirHoldTimer = Math.max(0, (rt.botDirHoldTimer ?? 0) - dt);
        const nextDir = directionFromVec(s.vx, s.vy, s.direction);
        const isOppositeFlip =
          (s.direction === 'left' && nextDir === 'right') ||
          (s.direction === 'right' && nextDir === 'left') ||
          (s.direction === 'front' && nextDir === 'back') ||
          (s.direction === 'back' && nextDir === 'front');
        const holdWindow = rt.isBot ? 0.2 : 0.085;
        if (nextDir !== s.direction && (isOppositeFlip || (rt.botDirHoldTimer ?? 0) <= 0)) {
          s.direction = nextDir;
          rt.botDirHoldTimer = holdWindow;
        }
        const strideMult = clamp(actualSpeed / Math.max(1, PLAYER_WALK_SPEED), 0.55, 1.5);
        s.animTime += dt * strideMult;
      }

      this.stepJeoCombatState(rt, dt);

      s.onTreadmill = pointInBox(s.x, s.y, TREADMILL_ZONE);
      if (s.onTreadmill && !s.isMoving) {
        s.direction = 'left';
        s.animTime += dt * 1.45;
      }

      if (
        this.mode === 'classic' &&
        this.coffee.active &&
        Math.hypot(s.x - this.coffee.x, s.y - this.coffee.y) < 34
      ) {
        this.coffee.active = false;
        this.coffeeCooldown = 16;
        s.turboTimer = TURBO_DURATION;
        s.stamina = 100;
        s.staminaExhausted = false;
        s.bubble = { text: 'Coffee Turbo! ☕⚡', ttl: 1.8, maxTtl: 1.8, tone: 'boost' };
      }
    }

    // Soft player-to-player separation so Jeo/Ronnie/Housemates never stack or get pinned!
    this.resolvePlayerPairSeparation();

    // Automatic Gehlee "JEOWAHH!" proximity alert to Jeo
    this.stepClassicGehleeAlert(dt);

    // Post-hug Gehlee + Jeo immediate comfort hug & 30s exact conversation
    this.stepClassicJeoGehleeHug(dt);

    // Doors swing open cleanly
    for (const door of this.doors) {
      if (door.lockedForPlayer) continue;
      const cx = door.x + door.w / 2;
      const cy = door.y + door.h / 2;
      const near = Array.from(this.players.values()).some(
        (r) => Math.hypot(r.state.x - cx, r.state.y - cy) < 88,
      );
      door.openAmount = clamp(door.openAmount + (near ? 1 : -1) * dt * 6, 0, 1);
    }
  }

  private exitBotSpot(rt: LocalPlayerRuntime): void {
    const s = rt.state;
    if (!s.activeSpotId) return;
    if (typeof rt.spotExitX === 'number' && typeof rt.spotExitY === 'number') {
      s.x = rt.spotExitX;
      s.y = rt.spotExitY;
    }
    rt.spotExitX = undefined;
    rt.spotExitY = undefined;
    s.activeSpotId = null;
    s.activityKind = null;
    this.clearPoseFlags(s);
    rt.botActivitySpotId = null;
    rt.botActivityPhase = undefined;
    rt.botActivityTimer = 0;
    rt.botIdleCooldown = 2.0 + Math.random() * 2.5;
    resolveWorldAndObstacles(
      s,
      this.doors,
      undefined,
      this.mode === 'classic' ? getForbiddenBedroomForCast(s.characterId) : null,
    );
  }

  private steerBotToward(
    rt: LocalPlayerRuntime,
    targetX: number,
    targetY: number,
    allowPrivate: boolean,
    forbidden: 'boys' | 'girls' | null,
    ignoreObstacleId?: string,
    speedScale = 1,
    sprint = false,
  ): void {
    const s = rt.state;
    const wp = findNextNavWaypoint(
      s.x,
      s.y,
      targetX,
      targetY,
      this.doors,
      allowPrivate,
      ignoreObstacleId,
      forbidden,
    );
    let steerX = wp.x - s.x;
    let steerY = wp.y - s.y;
    const sd = Math.hypot(steerX, steerY) || 1;
    steerX = (steerX / sd) * 2.3;
    steerY = (steerY / sd) * 2.3;

    const rep = applyBarrierRepulsion(
      s.x,
      s.y,
      steerX,
      steerY,
      this.doors,
      allowPrivate,
      forbidden,
      ignoreObstacleId,
      40,
      1.6,
      0.75,
    );
    steerX = rep.x;
    steerY = rep.y;

    if ((rt.botStuckTimer ?? 0) > 0.35) {
      const esc = pickUnstuckDir(
        s.x,
        s.y,
        wp.x - s.x,
        wp.y - s.y,
        this.doors,
        allowPrivate,
        ignoreObstacleId,
        forbidden,
      );
      steerX = esc.x * 2.6;
      steerY = esc.y * 2.6;
    }

    const m = Math.hypot(steerX, steerY) || 1;
    rt.inputX = (steerX / m) * speedScale;
    rt.inputY = (steerY / m) * speedScale;
    rt.inputSprint = sprint;
  }

  private updateBotInputs(rt: LocalPlayerRuntime, dt: number): void {
    const s = rt.state;
    rt.botThinkTimer -= dt;
    rt.botJukePhase = (rt.botJukePhase ?? 0) + dt * 2.3;
    rt.botIdleCooldown = Math.max(0, (rt.botIdleCooldown ?? 0) - dt);

    // Track real progress for automatic corner-unstuck recovery
    if (rt.botLastProgressX === undefined || rt.botLastProgressY === undefined) {
      rt.botLastProgressX = s.x;
      rt.botLastProgressY = s.y;
    }
    if (!s.activeSpotId) {
      if (Math.hypot(s.x - rt.botLastProgressX, s.y - rt.botLastProgressY) > 18) {
        rt.botLastProgressX = s.x;
        rt.botLastProgressY = s.y;
        rt.botStuckTimer = 0;
      } else {
        rt.botStuckTimer = (rt.botStuckTimer ?? 0) + dt;
        if (rt.botStuckTimer > 1.2) {
          rt.botStuckTimer = 0;
          rt.botJukePhase = (rt.botJukePhase ?? 0) + Math.PI * 0.7;
          rt.botTargetX = undefined;
          rt.botTargetY = undefined;
          rt.botActivitySpotId = null;
          rt.botActivityPhase = undefined;
          rt.botLastProgressX = s.x;
          rt.botLastProgressY = s.y;
        }
      }
    }

    // -----------------------------------------------------------------
    // MODE 1: HUG A HOUSEMATE (Single-Player-Parity Smart AI)
    // -----------------------------------------------------------------
    if (this.mode === 'classic') {
      const forbidden = getForbiddenBedroomForCast(s.characterId);

      // AI Jeo Guard
      if (s.role === 'jeo_guard') {
        const ronnie = Array.from(this.players.values()).find((o) => o.state.role === 'ronnie_hugger');
        const gehleeAny = Array.from(this.players.values()).find(
          (o) => o.state.role === 'gehlee_target',
        );
        const gehleeHugged = Boolean(gehleeAny?.state.hugged);

        // Once Gehlee is hugged, Jeo stops attacking Ronnie and just stays right beside Gehlee!
        if (gehleeHugged && gehleeAny) {
          s.jeoState = 'MOPPING';
          s.jeoForeverFrowning = false;
          this.jeoAlert = null;
          const gInGirls = pointInBox(gehleeAny.state.x, gehleeAny.state.y, ROOM_ZONES.girls);
          const gTarget = getBlockedDoorTargetOutside(
            s.characterId,
            gehleeAny.state.x,
            gehleeAny.state.y,
            gInGirls,
          );
          const dG = Math.hypot(gTarget.x - s.x, gTarget.y - s.y);
          if (dG > 38) {
            this.steerBotToward(rt, gTarget.x, gTarget.y, false, 'girls', undefined, 0.9, false);
            return;
          }
          rt.inputX = 0;
          rt.inputY = 0;
          rt.inputSprint = false;
          return;
        }

        const gehlee = gehleeAny && !gehleeAny.state.hugged ? gehleeAny : undefined;
        if (s.jeoState === 'WINDUP' || s.jeoState === 'STRIKING') {
          rt.inputX = 0;
          rt.inputY = 0;
          rt.inputSprint = false;
          return;
        }
        if (ronnie) {
          const dRonnie = Math.hypot(ronnie.state.x - s.x, ronnie.state.y - s.y);
          const dRonnieToGehlee = gehlee
            ? Math.hypot(ronnie.state.x - gehlee.state.x, ronnie.state.y - gehlee.state.y)
            : Infinity;
          const alertActive = Boolean(this.jeoAlert && this.jeoAlert.ttl > 0);
          if (dRonnie < 250 || dRonnieToGehlee < JEO_GUARD_GEHLEE_RADIUS || alertActive) {
            if (s.activeSpotId) this.exitBotSpot(rt);
            if (s.jeoState !== 'COOLDOWN') s.jeoState = 'GUARDING';
            const ronnieInGirls = pointInBox(ronnie.state.x, ronnie.state.y, ROOM_ZONES.girls);
            const rawTargetX = dRonnie < 290 || !gehlee ? ronnie.state.x : gehlee.state.x;
            const rawTargetY = dRonnie < 290 || !gehlee ? ronnie.state.y : gehlee.state.y;
            const targetInGirls = pointInBox(rawTargetX, rawTargetY, ROOM_ZONES.girls);
            const safeT = getBlockedDoorTargetOutside(s.characterId, rawTargetX, rawTargetY, targetInGirls || ronnieInGirls);

            if (dRonnie < 44 && (ronnie.bonkInvulnTimer ?? 0) > 0) {
              const dx = ronnie.state.x - s.x;
              const dy = ronnie.state.y - s.y;
              const d = Math.hypot(dx, dy) || 1;
              rt.inputX = -dx / d;
              rt.inputY = -dy / d;
              rt.inputSprint = false;
            } else if (dRonnie < 46) {
              const dx = ronnie.state.x - s.x;
              const dy = ronnie.state.y - s.y;
              const d = Math.hypot(dx, dy) || 1;
              rt.inputX = (-dy / d) * 0.45;
              rt.inputY = (dx / d) * 0.45;
              rt.inputSprint = false;
            } else {
              this.steerBotToward(
                rt,
                safeT.x,
                safeT.y,
                false,
                'girls',
                undefined,
                1,
                (dRonnie < 220 || alertActive) && s.stamina > 20,
              );
            }

            if (
              dRonnie <= JEO_STRIKE_RANGE &&
              s.jeoState === 'GUARDING' &&
              s.hugCooldown <= 0 &&
              (ronnie.bonkInvulnTimer ?? 0) <= 0 &&
              ronnie.state.stunTimer <= 0
            ) {
              this.startJeoBonk(rt, Math.atan2(ronnie.state.y - s.y, ronnie.state.x - s.x));
            }
            return;
          }
          if (gehlee) {
            if (s.jeoState !== 'COOLDOWN') s.jeoState = 'MOPPING';
            const gInGirls = pointInBox(gehlee.state.x, gehlee.state.y, ROOM_ZONES.girls);
            const gTarget = getBlockedDoorTargetOutside(s.characterId, gehlee.state.x, gehlee.state.y, gInGirls);
            const dG = Math.hypot(gTarget.x - s.x, gTarget.y - s.y);
            if (dG > 95) {
              this.steerBotToward(rt, gTarget.x, gTarget.y, false, 'girls', undefined, 0.85, false);
              return;
            }
            rt.inputX = 0;
            rt.inputY = 0;
            rt.inputSprint = false;
            return;
          }
        }
      }

      // AI Ronnie Hugger (smart navgraph hunt!)
      if (s.role === 'ronnie_hugger') {
        let best: LocalPlayerRuntime | null = null;
        let bestD = Infinity;
        for (const other of this.players.values()) {
          if (
            (other.state.role === 'housemate' || other.state.role === 'gehlee_target') &&
            !other.state.hugged
          ) {
            const oInGirls = pointInBox(other.state.x, other.state.y, ROOM_ZONES.girls);
            const distPenalty = oInGirls ? 400 : 0;
            const d = Math.hypot(other.state.x - s.x, other.state.y - s.y) + distPenalty;
            if (d < bestD) {
              bestD = d;
              best = other;
            }
          }
        }
        if (best) {
          const bInGirls = pointInBox(best.state.x, best.state.y, ROOM_ZONES.girls);
          const safeT = getBlockedDoorTargetOutside(s.characterId, best.state.x, best.state.y, bInGirls);
          const actualD = Math.hypot(best.state.x - s.x, best.state.y - s.y);
          this.steerBotToward(
            rt,
            safeT.x,
            safeT.y,
            false,
            'girls',
            undefined,
            1,
            actualD < 260 && s.stamina > 20,
          );
          if (actualD <= HUG_RANGE + 8 && s.hugCooldown <= 0) this.performPlayerAction(rt);
          return;
        }
      }

      // AI Housemates & Gold Gehlee (exact SP smart fleeing + autonomous activities!)
      const ronnie = Array.from(this.players.values()).find((o) => o.state.role === 'ronnie_hugger');
      const dRonnie = ronnie ? Math.hypot(ronnie.state.x - s.x, ronnie.state.y - s.y) : Infinity;
      const fleeRadius = s.role === 'gehlee_target' ? 280 : 245;

      if (ronnie && !s.hugged && dRonnie < fleeRadius) {
        if (s.activeSpotId) this.exitBotSpot(rt);
        rt.botActivitySpotId = null;
        rt.botActivityPhase = undefined;

        const juke = Math.sin(rt.botJukePhase ?? 0) * (s.role === 'gehlee_target' ? 0.36 : 0.28);
        const fleeDir = findSmartFleeDir(
          s.x,
          s.y,
          s.vx,
          s.vy,
          ronnie.state.x,
          ronnie.state.y,
          this.doors,
          juke,
          forbidden,
          false,
        );
        const rep = applyBarrierRepulsion(
          s.x,
          s.y,
          fleeDir.x * 2.4,
          fleeDir.y * 2.4,
          this.doors,
          false,
          forbidden,
          undefined,
          40,
          1.55,
          0.7,
        );
        let sx = rep.x;
        let sy = rep.y;
        if ((rt.botStuckTimer ?? 0) > 0.35) {
          const esc = pickUnstuckDir(s.x, s.y, fleeDir.x, fleeDir.y, this.doors, false, undefined, forbidden);
          sx = esc.x * 2.8;
          sy = esc.y * 2.8;
        }
        const m = Math.hypot(sx, sy) || 1;
        rt.inputX = sx / m;
        rt.inputY = sy / m;
        rt.inputSprint = dRonnie < 200 && s.stamina > 18;
        return;
      }

      // Autonomous furniture activities when Ronnie isn't near (SP parity!)
      if (!s.hugged && s.activeSpotId && rt.botActivityPhase === 'performing') {
        rt.botActivityTimer = (rt.botActivityTimer ?? 0) - dt;
        if (rt.botActivityTimer <= 0) {
          this.exitBotSpot(rt);
        } else {
          rt.inputX = 0;
          rt.inputY = 0;
          rt.inputSprint = false;
          return;
        }
      }

      if (!s.hugged && rt.botActivitySpotId) {
        const spot = ACTIVITY_SPOTS.find((sp) => sp.id === rt.botActivitySpotId);
        if (spot) {
          const dSpot = Math.hypot(spot.x - s.x, spot.y - s.y);
          if (dSpot <= 28) {
            rt.spotExitX = spot.exitX ?? s.x;
            rt.spotExitY = spot.exitY ?? s.y;
            s.x = spot.x;
            s.y = spot.y;
            s.direction = spot.facing;
            s.activeSpotId = spot.id;
            s.activityKind = spot.kind;
            this.applySpotPose(s, spot.kind);
            rt.botActivityPhase = 'performing';
            rt.botActivityTimer = 3.2 + Math.random() * 3.0;
            rt.inputX = 0;
            rt.inputY = 0;
            rt.inputSprint = false;
            return;
          }
          const ignoreObs =
            spot.kind === 'sofa' || spot.kind === 'lounge' || spot.kind === 'bed' || spot.kind === 'dining' || spot.kind === 'treadmill'
              ? spot.obstacleId
              : undefined;
          this.steerBotToward(rt, spot.x, spot.y, false, forbidden, ignoreObs, 0.7, false);
          return;
        }
        rt.botActivitySpotId = null;
      }

      if (!s.hugged && (rt.botIdleCooldown ?? 0) <= 0 && Math.random() < 0.04) {
        const occupied = new Set<string>();
        for (const o of this.players.values()) {
          if (o.state.activeSpotId) occupied.add(o.state.activeSpotId);
          if (o.botActivitySpotId) occupied.add(o.botActivitySpotId);
        }
        const chosen = pickClassicBotActivitySpot(s.characterId, occupied);
        if (chosen) {
          rt.botActivitySpotId = chosen.id;
          rt.botActivityPhase = 'moving';
          rt.botIdleCooldown = 5 + Math.random() * 5;
          return;
        }
      }

      // Smart navgraph roaming when safe
      if (
        rt.botTargetX === undefined ||
        rt.botTargetY === undefined ||
        rt.botThinkTimer <= 0 ||
        Math.hypot(rt.botTargetX - s.x, rt.botTargetY - s.y) < 34
      ) {
        const node = pickRandomNavNode(false, forbidden);
        rt.botTargetX = node.x;
        rt.botTargetY = node.y;
        rt.botThinkTimer = 2.6 + Math.random() * 2.4;
      }
      this.steerBotToward(rt, rt.botTargetX, rt.botTargetY, false, forbidden, undefined, 0.62, false);
      return;
    }

    // -----------------------------------------------------------------
    // MODE 2: TAG / HABULAN (Simple fast smart chase/flee, NO activities!)
    // -----------------------------------------------------------------
    if (this.mode === 'tag') {
      if ((rt.botSprintRestTimer ?? 0) > 0) {
        rt.botSprintRestTimer = Math.max(0, (rt.botSprintRestTimer ?? 0) - dt);
      }
      if (s.staminaExhausted || s.stamina <= 1) {
        if (rt.botSprintCommitted && s.role === 'tag_chaser') {
          rt.botSprintRestTimer = Math.max(rt.botSprintRestTimer ?? 0, 2.2);
          if (!s.bubble) {
            s.bubble = { text: 'Hingal! 😮‍💨', ttl: 1.4, maxTtl: 1.4, tone: 'neutral' };
          }
        }
        rt.botSprintCommitted = false;
      }

      if (s.role === 'tag_chaser') {
        let best: LocalPlayerRuntime | null = null;
        let bestD = Infinity;
        for (const other of this.players.values()) {
          if (other.state.role !== 'tag_runner' || other.state.isOut) continue;
          const d = Math.hypot(other.state.x - s.x, other.state.y - s.y);
          if (d < bestD) {
            bestD = d;
            best = other;
          }
        }
        if (best) {
          if (s.staminaExhausted || (rt.botSprintRestTimer ?? 0) > 0) {
            rt.botSprintCommitted = false;
          } else if (!rt.botSprintCommitted && bestD < 235 && s.stamina >= 62) {
            rt.botSprintCommitted = true;
          } else if (bestD > 315) {
            rt.botSprintCommitted = false;
          }
          const wantsBotSprint = Boolean(rt.botSprintCommitted) && !s.staminaExhausted;
          this.steerBotToward(
            rt,
            best.state.x,
            best.state.y,
            false,
            null,
            undefined,
            1,
            wantsBotSprint,
          );
          if (bestD <= 64 && s.hugCooldown <= 0) this.performPlayerAction(rt);
          return;
        }
      } else if (s.role === 'tag_runner' && !s.isOut) {
        let nearestChaser: LocalPlayerRuntime | null = null;
        let bestD = Infinity;
        for (const o of this.players.values()) {
          if (o.state.role !== 'tag_chaser') continue;
          const d = Math.hypot(o.state.x - s.x, o.state.y - s.y);
          if (d < bestD) {
            bestD = d;
            nearestChaser = o;
          }
        }
        if (nearestChaser && bestD < 260) {
          const juke = Math.sin(rt.botJukePhase ?? 0) * 0.34;
          const fleeDir = findSmartFleeDir(
            s.x,
            s.y,
            s.vx,
            s.vy,
            nearestChaser.state.x,
            nearestChaser.state.y,
            this.doors,
            juke,
            null,
            false,
          );
          const rep = applyBarrierRepulsion(
            s.x,
            s.y,
            fleeDir.x * 2.4,
            fleeDir.y * 2.4,
            this.doors,
            false,
            null,
            undefined,
            40,
            1.6,
            0.75,
          );
          let sx = rep.x;
          let sy = rep.y;
          if ((rt.botStuckTimer ?? 0) > 0.35) {
            const esc = pickUnstuckDir(s.x, s.y, fleeDir.x, fleeDir.y, this.doors, false, undefined, null);
            sx = esc.x * 2.8;
            sy = esc.y * 2.8;
          }
          const m = Math.hypot(sx, sy) || 1;
          const targetX = sx / m;
          const targetY = sy / m;
          const steerLerp = 0.28;
          rt.inputX = rt.inputX + (targetX - rt.inputX) * steerLerp;
          rt.inputY = rt.inputY + (targetY - rt.inputY) * steerLerp;
          const im = Math.hypot(rt.inputX, rt.inputY);
          if (im > 1) {
            rt.inputX /= im;
            rt.inputY /= im;
          }
          if (s.staminaExhausted) {
            rt.botSprintCommitted = false;
          } else if (!rt.botSprintCommitted && bestD < 195 && s.stamina >= 48) {
            rt.botSprintCommitted = true;
          } else if (bestD > 260) {
            rt.botSprintCommitted = false;
          }
          rt.inputSprint = Boolean(rt.botSprintCommitted) && !s.staminaExhausted;
          return;
        }
      }

      // Open-floor roaming for runners & ghosts
      if (
        rt.botTargetX === undefined ||
        rt.botTargetY === undefined ||
        rt.botThinkTimer <= 0 ||
        Math.hypot(rt.botTargetX - s.x, rt.botTargetY - s.y) < 34
      ) {
        const node = pickRandomNavNode(false, null);
        rt.botTargetX = node.x;
        rt.botTargetY = node.y;
        rt.botThinkTimer = 2.4 + Math.random() * 2.2;
      }
      this.steerBotToward(rt, rt.botTargetX, rt.botTargetY, false, null, undefined, s.isOut ? 0.5 : 0.65, false);
      return;
    }

    // -----------------------------------------------------------------
    // MODE 3: TAMBAY (Friendly navgraph wandering)
    // -----------------------------------------------------------------
    if (
      rt.botTargetX === undefined ||
      rt.botTargetY === undefined ||
      rt.botThinkTimer <= 0 ||
      Math.hypot(rt.botTargetX - s.x, rt.botTargetY - s.y) < 34
    ) {
      const node = pickRandomNavNode(true, null);
      rt.botTargetX = node.x;
      rt.botTargetY = node.y;
      rt.botThinkTimer = 2.8 + Math.random() * 2.5;
    }
    this.steerBotToward(rt, rt.botTargetX, rt.botTargetY, true, null, undefined, 0.58, false);
  }

  private stepPasaPicha(dt: number): void {
    const pp = this.pasaPicha;
    if (!pp) return;
    pp.bursts = pp.bursts.map((b) => ({ ...b, ttl: b.ttl - dt })).filter((b) => b.ttl > 0);

    for (const u of pp.units) {
      u.stunTimer = Math.max(0, u.stunTimer - dt);
      u.invulnTimer = Math.max(0, u.invulnTimer - dt);
      u.dashCooldown = Math.max(0, (u.dashCooldown ?? 0) - dt);
      if ((u.dashTimer ?? 0) > 0) u.dashTimer = Math.max(0, (u.dashTimer ?? 0) - dt);

      let mx = 0;
      let my = 0;
      let sprint = false;
      if (u.controllerUid) {
        const rt = this.players.get(u.controllerUid);
        if (rt) {
          mx = rt.inputX;
          my = rt.inputY;
          sprint = rt.inputSprint;
        }
      } else {
        if (u.team === 'defender') {
          const runners = pp.units.filter((r) => r.team === 'runner' && r.stunTimer <= 0);
          const target = runners.sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y))[0];
          if (target) {
            if (u.lineId === 'center') {
              const dx = clamp(target.x - PP_CENTER_X, -20, 20);
              mx = Math.abs(PP_CENTER_X - u.x) > 8 ? Math.sign(PP_CENTER_X - u.x) : dx * 0.02;
              my = Math.sign(target.y - u.y);
            } else {
              mx = Math.abs(target.x - u.x) > 12 ? Math.sign(target.x - u.x) : 0;
            }
            sprint = Math.hypot(target.x - u.x, target.y - u.y) < 120 && u.stamina > 28;
          }
        } else {
          // Smart runner AI
          const goalY = u.hasPizza ? PP_FINISH_ZONE_Y - 14 : PP_START_ZONE_Y + 14;
          my = Math.sign(goalY - u.y);
          const threat = pp.units
            .filter((d) => d.team === 'defender')
            .sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y))[0];
          if (threat && Math.hypot(threat.x - u.x, threat.y - u.y) < 120) {
            mx = u.x >= threat.x ? 0.8 : -0.8;
            sprint = u.stamina > 25;
          }
        }
      }

      if (u.stunTimer > 0) {
        u.vx = 0;
        u.vy = 0;
        continue;
      }

      if (u.team === 'runner' && !u.isAi) {
        const cs = this.runnerChargeState.get(u.id) ?? { isCharging: false, ratio: 0 };
        if (sprint && (u.dashTimer ?? 0) <= 0 && (u.dashCooldown ?? 0) <= 0 && !u.staminaExhausted) {
          cs.isCharging = true;
          cs.ratio = clamp(cs.ratio + dt / PP_CHARGE_MAX_SEC, 0, 1);
        } else if (cs.isCharging && !sprint) {
          const r = cs.ratio;
          cs.isCharging = false;
          cs.ratio = 0;
          if (r >= 0.08 && u.stamina >= 10) {
            u.dashTimer = PP_DASH_MIN_SEC + r * (PP_DASH_MAX_SEC - PP_DASH_MIN_SEC);
            u.dashCooldown = PP_DASH_COOLDOWN_SEC;
            u.stamina = Math.max(0, u.stamina - (14 + r * 20));
          }
        }
        this.runnerChargeState.set(u.id, cs);
        u.isCharging = cs.isCharging;
        u.chargeRatio = cs.ratio;
      }

      const mag = Math.hypot(mx, my);
      const isDashing = (u.dashTimer ?? 0) > 0;
      const wantsSprint = (sprint || isDashing) && mag > 0.1 && !u.staminaExhausted;
      if (!isDashing) {
        if (wantsSprint && !u.isCharging) {
          u.stamina = Math.max(0, u.stamina - STAMINA_DRAIN_PER_SEC * 0.85 * dt);
          if (u.stamina <= 0.5) u.staminaExhausted = true;
        } else {
          u.stamina = Math.min(100, u.stamina + (mag > 0.1 ? 30 : 42) * dt);
          if (u.stamina >= 25) u.staminaExhausted = false;
        }
      }

      let speed =
        u.team === 'defender'
          ? wantsSprint
            ? u.isAi
              ? PP_DEFENDER_AI_SPRINT_SPEED
              : PP_DEFENDER_SPRINT_SPEED
            : u.isAi
              ? PP_DEFENDER_AI_SPEED
              : PP_DEFENDER_SPEED
          : isDashing
            ? PP_DASH_MIN_SPEED + (u.chargeRatio ?? 0.5) * (PP_DASH_MAX_SPEED - PP_DASH_MIN_SPEED)
            : u.isCharging
              ? PP_RUNNER_WALK_SPEED * PP_CHARGE_WALK_MULT
              : wantsSprint
                ? PP_RUNNER_SPRINT_SPEED
                : PP_RUNNER_WALK_SPEED;

      if (u.team === 'defender') {
        if (u.lineId === 'line1') {
          u.x = clamp(u.x + mx * speed * dt, PP_MIN_X, PP_MAX_X);
          u.y = PP_LINE_Y1;
        } else if (u.lineId === 'line2') {
          u.x = clamp(u.x + mx * speed * dt, PP_MIN_X, PP_MAX_X);
          u.y = PP_LINE_Y2;
        } else {
          u.x = PP_CENTER_X;
          u.y = clamp(u.y + my * speed * dt, PP_MIN_Y + 20, PP_MAX_Y - 20);
        }
      } else {
        u.x = clamp(u.x + mx * speed * dt, PP_MIN_X, PP_MAX_X);
        u.y = clamp(u.y + my * speed * dt, PP_MIN_Y - 14, PP_MAX_Y);
        if (u.hasPizza && u.y <= PP_FINISH_ZONE_Y) {
          u.hasPizza = false;
          u.invulnTimer = 0.75;
          pp.bursts.push({
            id: this.burstSeq++,
            x: u.x,
            y: PP_FINISH_ZONE_Y - 8,
            kind: 'delivery',
            ttl: 0.65,
          });
          pp.lastEventText = `${u.controllerName} dropped the pizza! Return to START to score!`;
        } else if (!u.hasPizza && u.y >= PP_START_ZONE_Y - 20) {
          pp.runnersScore += 1;
          u.deliveries += 1;
          u.hasPizza = true;
          u.invulnTimer = 1.0;
          if (u.controllerUid) {
            const rt = this.players.get(u.controllerUid);
            if (rt) rt.state.matchHugs += 1;
          }
          pp.bursts.push({
            id: this.burstSeq++,
            x: u.x,
            y: PP_START_ZONE_Y - 4,
            kind: 'delivery',
            ttl: 0.85,
          });
          pp.lastEventText = `${u.controllerName} made it back! POINT +1!`;
          if (pp.runnersScore >= pp.runnerTargetScore) {
            this.finishPasaPichaMatch('runners', 'Team Runners Delivered 10 Pizzas!');
            return;
          }
        }
      }
      u.isRunning = wantsSprint || isDashing;
      if (mag > 0.1) {
        u.direction = directionFromVec(mx * 100, my * 100, u.direction);
        u.animTime += dt * (u.isRunning ? 1.4 : 1);
      }
    }

    // Tag checks
    const runners = pp.units.filter((u) => u.team === 'runner' && u.stunTimer <= 0 && u.invulnTimer <= 0);
    const defenders = pp.units.filter((u) => u.team === 'defender');
    for (const r of runners) {
      for (const d of defenders) {
        if (Math.hypot(r.x - d.x, r.y - d.y) <= PP_TAG_DIST) {
          pp.defendersScore += 1;
          d.tags += 1;
          if (d.controllerUid) {
            const rt = this.players.get(d.controllerUid);
            if (rt) rt.state.matchTags += 1;
          }
          pp.bursts.push({ id: this.burstSeq++, x: r.x, y: r.y, kind: 'tag', ttl: 0.9 });
          const safeXs = getSafeRunnerSpawnXs(1);
          r.x = safeXs[0];
          if (r.hasPizza) {
            r.y = PP_START_ZONE_Y;
            r.hasPizza = true;
          } else {
            // Already reached Top Delivery Area: respawn back in Top Delivery Area until returning to Bottom Loading Area!
            r.y = PP_FINISH_ZONE_Y - 12;
            r.hasPizza = false;
          }
          r.stunTimer = 0.9;
          r.invulnTimer = 1.4;
          break;
        }
      }
    }
  }

  private finishPasaPichaMatch(winningSide: 'runners' | 'defenders' | 'draw', headline: string): void {
    if (this.status === 'ended') return;
    this.status = 'ended';
    const pp = this.pasaPicha;
    const players: MultiplayerMatchResultPlayer[] = Array.from(this.players.values())
      .filter((r) => !r.isBot)
      .map((r) => {
        const idx = Array.from(this.players.values()).findIndex((x) => x.state.uid === r.state.uid);
        const side = this.preferredTeams.get(r.state.uid) ?? (idx % 2 === 0 ? 'a' : 'b');
        const won =
          winningSide === 'draw' ? false : (winningSide === 'defenders' && side === 'a') || (winningSide === 'runners' && side === 'b');
        return {
          uid: r.state.uid,
          displayName: r.state.displayName,
          characterId: r.state.characterId,
          role: side === 'a' ? 'pp_defender' : 'pp_runner',
          hugs: r.state.matchHugs,
          gehleeHugs: 0,
          bonks: 0,
          tags: r.state.matchTags,
          coinsEarned: won ? 45 : 15,
          won,
        };
      });
    const res: MultiplayerMatchResult = {
      mode: 'pasa_picha',
      winningSide,
      headline,
      summary: `Runners ${pp?.runnersScore ?? 0} — Defenders ${pp?.defendersScore ?? 0}`,
      durationSec: this.durationSec,
      players,
    };
    this.broadcastHostState();
    this.channel?.postMessage({ type: 'match:ended', roomCode: this.code, result: res });
    this.callbacks.onMatchEnded(res);
  }

  private stepDoweeDonut(dt: number): void {
    const dd = this.doweeDonut;
    if (!dd) return;
    dd.turnTimeLeft -= dt;
    const roster = dd.activeTeam === 'choco' ? dd.chocoRoster : dd.strawberryRoster;
    const current = roster.find((r) => r.uid === dd.activePlayerUid);
    if (current?.isAi || dd.turnTimeLeft <= 0) {
      this.donutAiTimer -= dt;
      if (this.donutAiTimer <= 0 || dd.turnTimeLeft <= 0) {
        const move = pickAiDonutMove(dd.pieces, dd.activeTeam, dd.forcedPieceId);
        if (move) this.executeDonutMove(move, dd.activePlayerUid);
        else this.advanceDonutTurn();
      }
    }
  }

  private loop = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
    this.lastTs = now;
    this.worldTime += dt;

    if (this.isHost) {
      this.stepHost(dt);
      this.broadcastAcc += dt;
      if (this.broadcastAcc >= 0.05) {
        this.broadcastAcc = 0;
        this.broadcastHostState();
      }
      this.advAcc += dt;
      if (this.advAcc >= 1.8) {
        this.advAcc = 0;
        this.advertiseRoom();
      }
    } else if (this.joinedRemoteLocalCode && this.remoteSnapshot?.status === 'playing') {
      const inp = this.readLocalInput();
      this.broadcastAcc += dt;
      if (this.broadcastAcc >= 0.03) {
        this.broadcastAcc = 0;
        this.sendPeerCmd('input', inp);
      }
    }

    const snap = this.getActiveSnapshot();
    if (snap && snap.status === 'playing' && this.ctx) {
      if (snap.mode === 'pasa_picha' && snap.pasaPicha) {
        const skinMap: Record<string, string> = {};
        const bubbleMap: Record<string, { text: string; ttl: number; maxTtl: number }> = {};
        for (const p of snap.players) {
          const sk = p.equippedSkins?.[p.characterId];
          if (sk) skinMap[p.characterId] = sk;
          if (p.bubble && p.bubble.ttl > 0) bubbleMap[p.uid] = p.bubble;
        }
        renderPasaPichaArena(
          this.ctx,
          this.viewW,
          this.viewH,
          snap.pasaPicha,
          this.localUid,
          this.worldTime,
          this.renderer,
          skinMap,
          bubbleMap,
        );
      } else if (snap.mode === 'dowee_donut' && snap.doweeDonut) {
        const dd = snap.doweeDonut;
        const isMyTurn = dd.activePlayerUid === this.localUid;
        if (dd.forcedPieceId && isMyTurn) this.selectedDonutId = dd.forcedPieceId;
        const allLegal = isMyTurn
          ? getLegalDonutMovesForSide(dd.pieces, dd.activeTeam, dd.forcedPieceId)
          : [];
        const originIds = new Set(allLegal.map((m) => m.pieceId));
        if (this.selectedDonutId && !originIds.has(this.selectedDonutId)) {
          this.selectedDonutId = null;
        }
        const legalSel = this.selectedDonutId
          ? allLegal.filter((m) => m.pieceId === this.selectedDonutId)
          : [];
        renderDoweeDonutArena(
          this.ctx,
          this.viewW,
          this.viewH,
          dd,
          this.getEffectiveDonutFlipped(),
          isMyTurn,
          this.selectedDonutId,
          legalSel,
          originIds,
          this.worldTime,
          this.renderer,
        );
      } else {
        const local = snap.players.find((p) => p.uid === this.localUid);
        if (local) {
          this.camera = computeCamera(this.viewW, this.viewH, local.x, local.y, this.camera, dt);
          let prompt: InteractiveSpotPrompt | null = null;
          if (snap.mode === 'tambay' && !local.activeSpotId) {
            const nearest = findNearestInteractiveSpot(local.x, local.y, 70);
            if (nearest) {
              prompt = {
                spotId: nearest.spot.id,
                kind: nearest.spot.kind,
                actionLabel: nearest.actionLabel,
                roomLabel: nearest.spot.label,
              };
            }
          } else if (snap.mode === 'tambay' && local.activeSpotId) {
            prompt = {
              spotId: local.activeSpotId,
              kind: local.activityKind ?? 'sofa',
              actionLabel: 'Stand Up',
              roomLabel: getCurrentRoomLabel(local.x, local.y),
            };
          }
          const roomLabel = getCurrentRoomLabel(local.x, local.y);
          const promptKey = prompt ? `${prompt.spotId}:${prompt.actionLabel}` : '';
          if (promptKey !== this.lastPromptKey || roomLabel !== this.lastRoomLabel) {
            this.lastPromptKey = promptKey;
            this.lastRoomLabel = roomLabel;
            this.callbacks.onPromptChange(prompt, roomLabel);
          }

          this.renderer.renderMultiplayer(this.ctx, this.viewW, this.viewH, {
            snapshot: snap,
            localUid: this.localUid,
            time: this.worldTime,
            camera: this.camera,
            nearestPrompt: prompt && local.activeSpotId ? null : prompt,
          });
        }
      }
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  public destroy(): void {
    this.leaveRoom();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.channel?.close();
    this.channel = null;
  }
}
