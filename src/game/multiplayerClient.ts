import type { User } from 'firebase/auth';
import { io, type Socket } from 'socket.io-client';
import {
  getOptimalCanvasDpr,
  INITIAL_DOORS,
  PLAYER_RUN_SPEED,
  PLAYER_TURBO_MULT,
  PLAYER_WALK_SPEED,
} from './config';
import type { CustomCharacterConfig } from './customCharacter';
import {
  getLegalDonutMovesForSide,
  screenToDonutCell,
} from './miniGameLogic';
import {
  renderDoweeDonutArena,
  renderPasaPichaArena,
} from './miniGameRenderer';
import type {
  DonutMove,
  InteractiveSpotPrompt,
  MultiplayerDeltaPacket,
  MultiplayerMatchResult,
  MultiplayerMode,
  MultiplayerSnapshot,
  PasaPichaLineId,
  PublicRoomSummary,
  RoomChatMessage,
  SpecialAbilityKind,
} from './multiplayerTypes';
import { computeCamera, HouseRenderer, type CameraState } from './renderer';
import { sound } from './sound';
import type { DoorEntity } from './types';
import {
  directionFromVec,
  findNearestInteractiveSpot,
  getCurrentRoomLabel,
  resolveWorldAndObstacles,
} from './worldPhysics';

export const DEFAULT_MULTIPLAYER_SERVER_URL = 'https://hugserver-production.up.railway.app';

export function getMultiplayerServerUrl(): string {
  const configuredUrl = (
    import.meta.env.VITE_MULTIPLAYER_SERVER_URL as string | undefined
  )?.trim();
  return configuredUrl
    ? configuredUrl.replace(/\/+$/, '')
    : DEFAULT_MULTIPLAYER_SERVER_URL;
}

export interface MultiplayerClientCallbacks {
  onConnectionChange: (connected: boolean, error?: string | null) => void;
  onRoomsList: (rooms: PublicRoomSummary[]) => void;
  onRoomState: (snapshot: MultiplayerSnapshot | null) => void;
  onChatSync: (messages: RoomChatMessage[]) => void;
  onMatchEnded: (result: MultiplayerMatchResult) => void;
  onErrorToast: (message: string) => void;
  onPromptChange: (prompt: InteractiveSpotPrompt | null, roomLabel: string) => void;
}

export class MultiplayerClient {
  private socket: Socket | null = null;
  private renderer = new HouseRenderer();
  private user: User | null = null;
  private activeUid: string | null = null;
  private callbacks: MultiplayerClientCallbacks;

  private snapshot: MultiplayerSnapshot | null = null;
  private targetPositions = new Map<string, { x: number; y: number }>();
  private chatMessages: RoomChatMessage[] = [];

  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private viewW = 1160;
  private viewH = 700;
  private camera: CameraState | null = null;
  private rafId: number | null = null;
  private lastTs = 0;
  private worldTime = 0;

  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private sprintHeldTouch = false;
  private inputSendAccumulator = 0;
  private lastSentInput = { moveX: 0, moveY: 0, sprint: false };
  private keepAliveTimer: ReturnType<typeof setInterval> | null = null;
  private lastPromptKey = '';
  private lastRoomLabel = '';
  private selectedDonutId: string | null = null;
  private donutManualFlip: boolean | null = null;
  private cameraFollow = true;

  constructor(callbacks: MultiplayerClientCallbacks) {
    this.callbacks = callbacks;
  }

  public async connect(user: User): Promise<void> {
    const prevUid = this.activeUid;
    this.user = user;
    this.activeUid = user.uid;
    if (this.socket && prevUid === user.uid) {
      if (this.socket.connected) {
        this.socket.emit('rooms:list');
        return;
      }
      if (this.socket.active) {
        return;
      }
    }

    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }

    const token = await user.getIdToken();
    const socket = io(this.getServerUrl(), {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 12,
    });
    this.bindSocketHandlers(socket);
    this.socket = socket;
  }

  public connectGuest(guestId: string, guestName: string): void {
    const prevUid = this.activeUid;
    this.user = null;
    this.activeUid = guestId;
    if (this.socket && prevUid === guestId) {
      if (this.socket.connected) {
        this.socket.emit('rooms:list');
        return;
      }
      if (this.socket.active) {
        return;
      }
    }

    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }

    const socket = io(this.getServerUrl(), {
      auth: { guestId, guestName },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 12,
    });
    this.bindSocketHandlers(socket);
    this.socket = socket;
  }

  public getLocalUid(): string | null {
    return this.activeUid ?? this.user?.uid ?? null;
  }

  public isConnected(): boolean {
    return Boolean(this.socket?.connected);
  }

  private getServerUrl(): string {
    return getMultiplayerServerUrl();
  }

  private startKeepAlive(): void {
    this.stopKeepAlive();
    const ping = () => {
      void fetch(`${this.getServerUrl()}/api/health`, { cache: 'no-store' }).catch(() => { });
    };
    ping();
    this.keepAliveTimer = setInterval(ping, 45_000);
  }

  private stopKeepAlive(): void {
    if (this.keepAliveTimer !== null) {
      clearInterval(this.keepAliveTimer);
      this.keepAliveTimer = null;
    }
  }

  private bindSocketHandlers(socket: Socket): void {
    socket.on('connect', () => {
      this.startKeepAlive();
      this.callbacks.onConnectionChange(true, null);
      socket.emit('rooms:list');
    });

    socket.on('disconnect', () => {
      this.stopKeepAlive();
      this.callbacks.onConnectionChange(false, null);
    });

    socket.on('connect_error', async (err) => {
      this.callbacks.onConnectionChange(false, err.message);
      if (this.user) {
        try {
          const freshToken = await this.user.getIdToken(true);
          socket.auth = { token: freshToken };
        } catch {
          // ignore
        }
      }
    });

    socket.on('rooms:update', (list: PublicRoomSummary[]) => {
      this.callbacks.onRoomsList(Array.isArray(list) ? list : []);
    });

    socket.on(
      'room:joined',
      (data: { snapshot: MultiplayerSnapshot; chatHistory?: RoomChatMessage[] }) => {
        this.applySnapshot(data.snapshot);
        this.chatMessages = Array.isArray(data.chatHistory) ? data.chatHistory : [];
        this.callbacks.onChatSync(this.chatMessages);
      },
    );

    socket.on('room:state', (snap: MultiplayerSnapshot) => {
      this.applySnapshot(snap);
    });

    socket.on('room:delta', (delta: MultiplayerDeltaPacket) => {
      this.applyDelta(delta);
    });

    socket.on('room:error', (payload: { message?: string }) => {
      if (payload?.message) {
        this.callbacks.onErrorToast(payload.message);
      }
    });

    socket.on('chat:message', (msg: RoomChatMessage) => {
      const now = Date.now();
      this.chatMessages = [...this.chatMessages.filter((m) => m.expiresAt > now), msg].slice(-60);
      if (this.snapshot) {
        const sender = this.snapshot.players.find((p) => p.uid === msg.uid);
        if (sender) {
          sender.bubble = {
            text: msg.text.slice(0, 42),
            ttl: 4.5,
            maxTtl: 4.5,
            tone: 'neutral',
          };
        }
      }
      this.callbacks.onChatSync(this.chatMessages);
    });

    socket.on('chat:sync', (list: RoomChatMessage[]) => {
      this.chatMessages = Array.isArray(list) ? list : [];
      this.callbacks.onChatSync(this.chatMessages);
    });

    socket.on('chat:clear', () => {
      this.chatMessages = [];
      this.callbacks.onChatSync([]);
    });

    socket.on('match:ended', (result: MultiplayerMatchResult) => {
      this.callbacks.onMatchEnded(result);
    });

    socket.on(
      'room:voice',
      (payload: { kind?: string; uid?: string; x?: number; y?: number }) => {
        if (payload?.kind !== 'gehleeyah') return;
        const local = this.snapshot?.players.find((p) => p.uid === this.getLocalUid());
        if (
          !local ||
          local.uid === payload.uid ||
          local.role === 'jeo_guard' ||
          (typeof payload.x === 'number' &&
            typeof payload.y === 'number' &&
            Math.hypot(local.x - payload.x, local.y - payload.y) <= 320)
        ) {
          sound.playGehleeJeyowah();
        }
      },
    );
  }

  private applySnapshot(snap: MultiplayerSnapshot): void {
    const prevIds = new Set(this.targetPositions.keys());
    const nextIds = new Set<string>();
    const localUid = this.getLocalUid();
    const localInput = this.getMovementInput();
    const localActivelyMoving = Math.hypot(localInput.moveX, localInput.moveY) > 0.1;

    for (const p of snap.players) {
      nextIds.add(p.uid);
      this.targetPositions.set(p.uid, { x: p.x, y: p.y });
      // Preserve smoothed display position if already tracking this player
      const existing = this.snapshot?.players.find((old) => old.uid === p.uid);
      if (existing && Math.hypot(existing.x - p.x, existing.y - p.y) < 110) {
        p.x = existing.x;
        p.y = existing.y;
      }
      if (
        existing &&
        p.uid === localUid &&
        localActivelyMoving &&
        !p.activeSpotId &&
        p.stunTimer <= 0 &&
        !p.isFrozen &&
        !p.isOut
      ) {
        p.direction = existing.direction;
        p.isMoving = existing.isMoving;
        p.isRunning = existing.isRunning;
        p.animTime = existing.animTime;
      }
      if (!p.bubble && existing?.bubble && existing.bubble.ttl > 4.0) {
        p.bubble = existing.bubble;
      }
    }
    for (const id of prevIds) {
      if (!nextIds.has(id)) this.targetPositions.delete(id);
    }
    this.snapshot = snap;
    this.callbacks.onRoomState(snap);
  }

  private applyDelta(delta: MultiplayerDeltaPacket): void {
    const current = this.snapshot;
    if (!current || current.code !== delta.code) return;

    const nextPlayers = current.players.map((p) => ({ ...p }));
    if (delta.removedUids && delta.removedUids.length > 0) {
      const drop = new Set(delta.removedUids);
      for (let i = nextPlayers.length - 1; i >= 0; i--) {
        if (drop.has(nextPlayers[i].uid)) {
          this.targetPositions.delete(nextPlayers[i].uid);
          nextPlayers.splice(i, 1);
        }
      }
    }

    if (delta.players) {
      const byUid = new Map(nextPlayers.map((p) => [p.uid, p]));
      const localUid = this.getLocalUid();
      const localInput = this.getMovementInput();
      const localActivelyMoving = Math.hypot(localInput.moveX, localInput.moveY) > 0.1;

      for (const patch of delta.players) {
        const target = byUid.get(patch.uid);
        if (!target) continue; // wait for next 1s keyframe for brand-new player metadata
        if (typeof patch.x === 'number' && typeof patch.y === 'number') {
          this.targetPositions.set(patch.uid, { x: patch.x, y: patch.y });
          const dist = Math.hypot(target.x - patch.x, target.y - patch.y);
          const prevX = target.x;
          const prevY = target.y;
          const prevDir = target.direction;
          const prevMoving = target.isMoving;
          const prevRunning = target.isRunning;
          const prevAnim = target.animTime;
          const prevBubble = target.bubble;
          Object.assign(target, patch);
          if (dist < 110) {
            target.x = prevX;
            target.y = prevY;
          }
          if (
            patch.uid === localUid &&
            localActivelyMoving &&
            !target.activeSpotId &&
            target.stunTimer <= 0 &&
            !target.isFrozen &&
            !target.isOut
          ) {
            target.direction = prevDir;
            target.isMoving = prevMoving;
            target.isRunning = prevRunning;
            target.animTime = prevAnim;
          }
          if (!('bubble' in patch) && prevBubble && prevBubble.ttl > 4.0) {
            target.bubble = prevBubble;
          }
        } else {
          Object.assign(target, patch);
        }
      }
    }

    let nextDoors = current.doors;
    if (delta.doors && delta.doors.length > 0) {
      const doorPatchMap = new Map(delta.doors.map((d) => [d.id, d]));
      nextDoors = current.doors.map((d) => doorPatchMap.get(d.id) ?? d);
    }

    const merged: MultiplayerSnapshot = {
      ...current,
      timeLeft: delta.timeLeft,
      announcement: delta.announcement !== undefined ? delta.announcement : current.announcement,
      activityEventUnlocked:
        delta.activityEventUnlocked !== undefined
          ? delta.activityEventUnlocked
          : current.activityEventUnlocked,
      players: nextPlayers,
      doors: nextDoors,
      coffee: delta.coffee ?? current.coffee,
      jeoAlert: delta.jeoAlert !== undefined ? delta.jeoAlert : current.jeoAlert,
      pasaPicha: delta.pasaPicha !== undefined ? delta.pasaPicha : current.pasaPicha,
      doweeDonut: delta.doweeDonut !== undefined ? delta.doweeDonut : current.doweeDonut,
      armWrestling: delta.armWrestling !== undefined ? delta.armWrestling : current.armWrestling,
      bangkaRace: delta.bangkaRace !== undefined ? delta.bangkaRace : current.bangkaRace,
      bangkaSubMode:
        delta.bangkaSubMode !== undefined ? delta.bangkaSubMode : current.bangkaSubMode,
      tagMode: delta.tagMode !== undefined ? delta.tagMode : current.tagMode,
    };

    this.snapshot = merged;
    this.callbacks.onRoomState(merged);
  }

  public attachCanvas(canvas: HTMLCanvasElement, width: number, height: number): void {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resize(width, height);
    if (this.rafId === null) {
      this.lastTs = performance.now();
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

  public requestRooms(): void {
    this.socket?.emit('rooms:list');
  }

  public createRoom(opts: {
    name: string;
    mode: MultiplayerMode;
    isPrivate: boolean;
    durationSec: number;
    maxPlayers: number;
    tagTargetPlayers?: number;
    tagChaserCount?: number;
    tagMode?: 'rescue' | 'no_save';
    bangkaSubMode?: 'race' | 'infinite';
    characterId: string;
    customAvatar?: CustomCharacterConfig;
    displayName: string;
    equippedSkins: Record<string, string>;
  }): void {
    if (!this.socket?.connected) {
      this.callbacks.onErrorToast(
        'Connecting to multiplayer server... please try again in a moment.',
      );
      return;
    }
    this.socket.emit('room:create', opts);
  }

  public joinRoom(opts: {
    code: string;
    characterId: string;
    customAvatar?: CustomCharacterConfig;
    displayName: string;
    equippedSkins: Record<string, string>;
  }): void {
    if (!this.socket?.connected) {
      this.callbacks.onErrorToast(
        'Connecting to multiplayer server... please try again in a moment.',
      );
      return;
    }
    this.socket.emit('room:join', opts);
  }

  public leaveRoom(): void {
    this.socket?.emit('room:leave');
    this.snapshot = null;
    this.chatMessages = [];
    this.targetPositions.clear();
    this.callbacks.onRoomState(null);
    this.callbacks.onChatSync([]);
  }

  public selectCharacter(
    characterId: string,
    equippedSkins: Record<string, string>,
    customAvatar?: CustomCharacterConfig,
  ): void {
    this.socket?.emit('room:selectCharacter', { characterId, equippedSkins, customAvatar });
  }

  public updateRoomConfig(patch: {
    mode?: MultiplayerMode;
    durationSec?: number;
    isPrivate?: boolean;
    tagTargetPlayers?: number;
    tagChaserCount?: number;
    tagMode?: 'rescue' | 'no_save';
    bangkaSubMode?: 'race' | 'infinite';
  }): void {
    this.socket?.emit('room:updateConfig', patch);
  }

  public toggleReady(): void {
    this.socket?.emit('room:toggleReady');
  }

  public startMatch(): void {
    this.socket?.emit('room:startMatch');
  }

  public returnToLobby(): void {
    this.socket?.emit('room:returnToLobby');
  }

  public toggleActivityEvent(): void {
    this.socket?.emit('room:toggleActivityEvent');
  }

  public swapTeam(): void {
    this.socket?.emit('room:swapTeam');
  }

  public setTeam(team: 'a' | 'b'): void {
    this.socket?.emit('room:setTeam', { team });
  }

  public setTagRole(role: 'auto' | 'hero' | 'taya'): void {
    this.socket?.emit('room:setTagRole', { role });
  }

  public launchMiniGame(mode: 'pasa_picha' | 'dowee_donut'): void {
    this.selectedDonutId = null;
    this.donutManualFlip = null;
    this.socket?.emit('room:launchMiniGame', { mode });
  }

  public switchPasaPichaLine(lineId: PasaPichaLineId): void {
    this.socket?.emit('pasapicha:switchLine', { lineId });
  }

  public getEffectiveDonutFlipped(): boolean {
    if (this.donutManualFlip !== null) return this.donutManualFlip;
    const dd = this.snapshot?.doweeDonut;
    const uid = this.getLocalUid();
    if (!dd || !uid) return false;
    // Team Strawberry sees the board flipped 180° (Strawberry Zone at the bottom!)
    const isStrawberry = dd.strawberryRoster.some((r) => r.uid === uid);
    const isChoco = dd.chocoRoster.some((r) => r.uid === uid);
    if (isStrawberry && !isChoco) return true;
    return false;
  }

  public toggleDonutFlip(): boolean {
    const next = !this.getEffectiveDonutFlipped();
    this.donutManualFlip = next;
    return next;
  }

  public setCameraFollow(enabled: boolean): void {
    this.cameraFollow = enabled;
  }

  public isCameraFollowEnabled(): boolean {
    return this.cameraFollow;
  }

  public handleMiniGameTap(clientX: number, clientY: number): void {
    const localUid = this.getLocalUid();
    if (!this.canvas || !this.snapshot || !localUid) return;
    if (this.snapshot.mode !== 'dowee_donut' || this.snapshot.status !== 'playing') return;
    const dd = this.snapshot.doweeDonut;
    if (!dd || dd.activePlayerUid !== localUid) return;

    const rect = this.canvas.getBoundingClientRect();
    const cssX = clientX - rect.left;
    const cssY = clientY - rect.top;
    const flipped = this.getEffectiveDonutFlipped();
    const cell = screenToDonutCell(cssX, cssY, rect.width, rect.height, flipped);
    if (!cell) {
      if (!dd.forcedPieceId) this.selectedDonutId = null;
      return;
    }

    const allLegal = getLegalDonutMovesForSide(dd.pieces, dd.activeTeam, dd.forcedPieceId);
    // If clicking a legal target for the currently selected donut, execute the move!
    if (this.selectedDonutId) {
      const move = allLegal.find(
        (m) =>
          m.pieceId === this.selectedDonutId &&
          m.toRow === cell.row &&
          m.toCol === cell.col,
      );
      if (move) {
        this.socket?.emit('donut:move', {
          pieceId: move.pieceId,
          toRow: move.toRow,
          toCol: move.toCol,
        });
        this.selectedDonutId = null;
        return;
      }
    }

    // Otherwise check if tapping a friendly piece that has legal moves
    const clickedPiece = dd.pieces.find(
      (p) => p.row === cell.row && p.col === cell.col && p.team === dd.activeTeam,
    );
    if (clickedPiece && allLegal.some((m) => m.pieceId === clickedPiece.id)) {
      this.selectedDonutId = clickedPiece.id;
    } else if (clickedPiece && allLegal.some((m) => m.captureId)) {
      this.callbacks.onErrorToast('Mandatory capture! Select a glowing donut that can jump.');
    } else if (!dd.forcedPieceId) {
      this.selectedDonutId = null;
    }
  }

  public sendChat(text: string): void {
    this.socket?.emit('chat:send', { text });
  }

  public triggerAction(): void {
    this.socket?.emit('player:action');
  }

  public triggerPush(): void {
    this.socket?.emit('player:push');
  }

  public triggerSpecial(kind: SpecialAbilityKind): void {
    const local = this.snapshot?.players.find((p) => p.uid === this.user?.uid);
    if (kind === 'jeo_clean' && local?.characterId === 'jeo') {
      sound.playMopClean();
    }
    this.socket?.emit('player:special', { kind });
  }

  public emitArmStrike(accuracy: 'perfect' | 'good' | 'miss'): void {
    this.socket?.emit('arm:strike', { accuracy });
  }

  public emitBangkaRow(): void {
    this.socket?.emit('bangka:row');
  }

  public emitBangkaBoost(): void {
    this.socket?.emit('bangka:boost');
  }

  public emitUseSpeedSoda(): void {
    this.socket?.emit('player:useSpeedSoda');
  }

  public setKey(code: string, down: boolean): void {
    if (down && this.snapshot?.mode === 'pasa_picha' && this.snapshot.status === 'playing') {
      if (code === 'Digit1') this.switchPasaPichaLine('line1');
      if (code === 'Digit2') this.switchPasaPichaLine('center');
      if (code === 'Digit3') this.switchPasaPichaLine('line2');
    }
    if (down) this.keys.add(code);
    else this.keys.delete(code);
  }

  public clearInputs(): void {
    this.keys.clear();
    this.joyX = 0;
    this.joyY = 0;
    this.sprintHeldTouch = false;
    this.socket?.emit('player:input', { moveX: 0, moveY: 0, sprint: false });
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

  private getMovementInput(): { moveX: number; moveY: number; sprint: boolean } {
    let x = this.joyX;
    let y = this.joyY;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    const mag = Math.hypot(x, y);
    if (mag > 1) {
      x /= mag;
      y /= mag;
    }
    const sprint =
      this.sprintHeldTouch || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    return { moveX: x, moveY: y, sprint };
  }

  private loop = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
    this.lastTs = now;
    this.worldTime += dt;

    const localUid = this.getLocalUid();
    if (this.snapshot && this.snapshot.status === 'playing' && localUid) {
      const input = this.getMovementInput();
      const inputChanged =
        Math.abs(input.moveX - this.lastSentInput.moveX) > 0.04 ||
        Math.abs(input.moveY - this.lastSentInput.moveY) > 0.04 ||
        input.sprint !== this.lastSentInput.sprint;
      this.inputSendAccumulator += dt;
      if (inputChanged || this.inputSendAccumulator >= 0.04) {
        this.inputSendAccumulator = 0;
        this.lastSentInput = input;
        this.socket?.emit('player:input', input);
      }

      if (this.snapshot.mode === 'pasa_picha' && this.snapshot.pasaPicha && this.ctx) {
        const skinMap: Record<string, string> = {};
        const bubbleMap: Record<string, { text: string; ttl: number; maxTtl: number }> = {};
        for (const p of this.snapshot.players) {
          const skinId = p.equippedSkins?.[p.characterId];
          if (skinId) skinMap[p.characterId] = skinId;
          if (p.bubble && p.bubble.ttl > 0) bubbleMap[p.uid] = p.bubble;
        }
        renderPasaPichaArena(
          this.ctx,
          this.viewW,
          this.viewH,
          this.snapshot.pasaPicha,
          localUid,
          this.worldTime,
          this.renderer,
          skinMap,
          bubbleMap,
          this.cameraFollow ? localUid : null,
        );
        this.rafId = requestAnimationFrame(this.loop);
        return;
      }

      if (this.snapshot.mode === 'dowee_donut' && this.snapshot.doweeDonut && this.ctx) {
        const dd = this.snapshot.doweeDonut;
        const isMyTurn = dd.activePlayerUid === localUid;
        if (dd.forcedPieceId && isMyTurn) {
          this.selectedDonutId = dd.forcedPieceId;
        }
        const allLegal = isMyTurn
          ? getLegalDonutMovesForSide(dd.pieces, dd.activeTeam, dd.forcedPieceId)
          : [];
        const allLegalOriginIds = new Set(allLegal.map((m) => m.pieceId));
        if (this.selectedDonutId && !allLegalOriginIds.has(this.selectedDonutId)) {
          this.selectedDonutId = null;
        }
        const legalForSelected: DonutMove[] = this.selectedDonutId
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
          legalForSelected,
          allLegalOriginIds,
          this.worldTime,
          this.renderer,
        );
        this.rafId = requestAnimationFrame(this.loop);
        return;
      }

      // Smooth interpolation for remote players + responsive prediction for local player
      const remoteLerp = 1 - Math.exp(-18 * dt);
      const localReconcile = 1 - Math.exp(-10 * dt);
      const predDoors: DoorEntity[] = this.snapshot.doors.map((sd) => {
        const base = INITIAL_DOORS.find((d) => d.id === sd.id);
        return {
          ...(base ?? {
            id: sd.id,
            label: sd.id,
            orientation: 'horizontal' as const,
            x: 0,
            y: 0,
            w: 0,
            h: 0,
            hinge: 'left' as const,
            swingDir: 1 as const,
            style: 'wood' as const,
            lockedForPlayer: true,
          }),
          openAmount: sd.openAmount,
          lockedForPlayer: sd.lockedForPlayer,
          blockedToastCooldown: 0,
        };
      });

      for (const p of this.snapshot.players) {
        if (
          p.uid === localUid &&
          !p.activeSpotId &&
          p.stunTimer <= 0 &&
          !p.isFrozen &&
          !p.isOut
        ) {
          const mag = Math.hypot(input.moveX, input.moveY);
          const sprinting =
            (p.turboTimer > 0 || input.sprint) &&
            mag > 0.1 &&
            (p.turboTimer > 0 || !p.staminaExhausted);
          let speed = sprinting ? PLAYER_RUN_SPEED : PLAYER_WALK_SPEED;
          if (p.turboTimer > 0) speed *= PLAYER_TURBO_MULT;
          if (p.role === 'ronnie_hugger') speed *= 1.07;
          else if (p.role === 'jeo_guard') speed *= 1.03;
          else if (p.role === 'tag_chaser') speed *= 1.06;

          if (mag > 0.1) {
            p.x += input.moveX * speed * dt;
            p.y += input.moveY * speed * dt;
            resolveWorldAndObstacles(p, predDoors);
            p.direction = directionFromVec(input.moveX * speed, input.moveY * speed, p.direction);
            p.isMoving = true;
            p.isRunning = sprinting;
            p.animTime += dt * (sprinting ? 1.45 : 1.0);
          } else {
            p.isMoving = false;
            p.isRunning = false;
            if (
              !p.activeSpotId &&
              (p.onTreadmill ||
                p.isCooking ||
                p.isWashingDishes ||
                p.isDoingLaundry ||
                p.isLiftingDumbbell)
            ) {
              if (p.onTreadmill) p.direction = 'left';
              p.animTime += dt * (p.onTreadmill ? 1.55 : 1.4);
            }
          }
          const target = this.targetPositions.get(p.uid);
          if (target) {
            const err = Math.hypot(target.x - p.x, target.y - p.y);
            if (err > 85) {
              p.x += (target.x - p.x) * 0.45;
              p.y += (target.y - p.y) * 0.45;
            } else if (err > 4) {
              p.x += (target.x - p.x) * localReconcile;
              p.y += (target.y - p.y) * localReconcile;
            }
          }
          continue;
        }

        const target = this.targetPositions.get(p.uid);
        if (target) {
          p.x += (target.x - p.x) * remoteLerp;
          p.y += (target.y - p.y) * remoteLerp;
        }
        if (p.jeoState === 'STRIKING') {
          p.jeoAttackProgress = Math.min(1, (p.jeoAttackProgress ?? 0) + dt / 0.22);
        } else if (p.isMopping || (p.role === 'jeo_guard' && (!p.jeoState || p.jeoState === 'MOPPING'))) {
          p.jeoMopPhase = (p.jeoMopPhase ?? 0) + dt;
        }
        if (p.isMoving && !p.activeSpotId) {
          p.animTime += dt * (p.isRunning ? 1.45 : 1.0);
        } else if (
          p.onTreadmill ||
          p.isCooking ||
          p.isWashingDishes ||
          p.isDoingLaundry ||
          p.isLiftingDumbbell
        ) {
          p.animTime += dt * (p.onTreadmill ? 1.65 : 1.4);
        }
      }

      const local = this.snapshot.players.find((p) => p.uid === localUid);
      if (local && this.ctx) {
        this.camera = computeCamera(
          this.viewW,
          this.viewH,
          local.x,
          local.y,
          this.camera,
          dt,
        );

        let prompt: InteractiveSpotPrompt | null = null;
        if (this.snapshot.mode === 'tambay' && !local.activeSpotId) {
          const nearest = findNearestInteractiveSpot(local.x, local.y, 70);
          if (nearest) {
            prompt = {
              spotId: nearest.spot.id,
              kind: nearest.spot.kind,
              actionLabel: nearest.actionLabel,
              roomLabel: nearest.spot.label,
            };
          }
        } else if (this.snapshot.mode === 'tambay' && local.activeSpotId) {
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
          snapshot: this.snapshot,
          localUid,
          time: this.worldTime,
          camera: this.camera,
          nearestPrompt: prompt && local.activeSpotId ? null : prompt,
        });
      }
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  public disconnect(): void {
    this.detachCanvas();
    this.socket?.disconnect();
    this.socket = null;
    this.snapshot = null;
  }
}
