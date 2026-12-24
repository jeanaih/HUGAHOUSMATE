import { isCustomCharacterId, type CustomCharacterConfig } from './customCharacter';
import { getOptimalCanvasDpr, HOUSEMATE_PROFILES, NPC_PROFILES } from './config';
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
  MultiplayerMatchResult,
  MultiplayerMatchResultPlayer,
  MultiplayerPlayerState,
  MultiplayerSnapshot,
  PasaPichaLineId,
  PasaPichaState,
  PasaPichaUnit,
} from './multiplayerTypes';
import { HouseRenderer } from './renderer';

export type LocalMiniGameMode = 'pasa_picha' | 'dowee_donut';
export type LocalMiniGameSide = 'a' | 'b'; // a = Defender / Choco, b = Runner / Strawberry

export interface LocalMiniGameConfig {
  mode: LocalMiniGameMode;
  side: LocalMiniGameSide;
  characterId: string; // specific ID, 'custom:...', or 'random'
  customAvatar?: CustomCharacterConfig;
  displayName: string;
  equippedSkins: Record<string, string>;
  runnerTeamSize?: 1 | 2 | 3; // Enforced minimum 2 runners (Duo = You + 1 AI, Trio = You + 2 AI)
}

const LOCAL_UID = 'local-solo-player';

const ALL_CAST_IDS: string[] = [
  'ronnie',
  'jeo',
  ...HOUSEMATE_PROFILES.map((h) => h.id),
  ...NPC_PROFILES.map((n) => n.id),
];

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function pickRandomCast(count: number, exclude: Set<string>): string[] {
  const pool = ALL_CAST_IDS.filter((id) => !exclude.has(id));
  const src = pool.length >= count ? [...pool] : [...ALL_CAST_IDS];
  for (let i = src.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [src[i], src[j]] = [src[j], src[i]];
  }
  return src.slice(0, count);
}

export interface LocalMiniGameCallbacks {
  onState: (snapshot: MultiplayerSnapshot) => void;
  onEnded: (result: MultiplayerMatchResult) => void;
  onToast: (message: string) => void;
}

export class LocalMiniGameRunner {
  private renderer = new HouseRenderer();
  private callbacks: LocalMiniGameCallbacks;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private viewW = 1160;
  private viewH = 700;
  private rafId: number | null = null;
  private lastTs = 0;
  private worldTime = 0;
  private uiSyncAcc = 0;

  private config: LocalMiniGameConfig | null = null;
  private status: 'playing' | 'ended' = 'playing';
  private timeLeft = PP_DEFAULT_DURATION_SEC;
  private durationSec = PP_DEFAULT_DURATION_SEC;
  private playerCharId = 'ronnie';
  private pasaPicha: PasaPichaState | undefined;
  private doweeDonut: DoweeDonutState | undefined;
  private burstSeq = 1;
  private donutAiTimer = 0;
  private selectedDonutId: string | null = null;
  private donutManualFlip: boolean | null = null;
  private donutKingsCount = 0;
  private cameraFollow = true;

  private keys = new Set<string>();
  private joyX = 0;
  private joyY = 0;
  private sprintHeldTouch = false;
  private runnerChargeState = new Map<
    string,
    { wasHeld: boolean; dashDirX: number; dashDirY: number; dashSpeed: number }
  >();

  constructor(callbacks: LocalMiniGameCallbacks) {
    this.callbacks = callbacks;
  }

  public start(config: LocalMiniGameConfig): void {
    this.config = config;
    this.status = 'playing';
    this.selectedDonutId = null;
    this.donutManualFlip = null;
    this.donutKingsCount = 0;
    this.burstSeq = 1;
    this.worldTime = 0;
    this.uiSyncAcc = 0;
    this.runnerChargeState.clear();
    this.clearInputs();

    const isCustom = isCustomCharacterId(config.characterId) && Boolean(config.customAvatar);
    const chosenChar =
      isCustom
        ? config.characterId
        : config.characterId === 'random' || !ALL_CAST_IDS.includes(config.characterId)
          ? ALL_CAST_IDS[Math.floor(Math.random() * ALL_CAST_IDS.length)]
          : config.characterId;
    this.playerCharId = chosenChar;
    const playerCustomAvatar = isCustom ? config.customAvatar : undefined;

    const usedIds = new Set<string>([chosenChar]);

    if (config.mode === 'pasa_picha') {
      this.doweeDonut = undefined;
      this.durationSec = PP_DEFAULT_DURATION_SEC;
      this.timeLeft = PP_DEFAULT_DURATION_SEC;

      const aiChars = pickRandomCast(5, usedIds);
      let aiIdx = 0;
      const isDef = config.side === 'a';

      const defLines: PasaPichaLineId[] = ['line1', 'line2', 'center'];
      const defStarts: Array<{ x: number; y: number }> = [
        { x: PP_CENTER_X, y: PP_LINE_Y1 },
        { x: PP_CENTER_X, y: PP_LINE_Y2 },
        { x: PP_CENTER_X, y: (PP_LINE_Y1 + PP_LINE_Y2) / 2 },
      ];
      const units: PasaPichaUnit[] = [];

      for (let i = 0; i < 3; i++) {
        const controlled = isDef && i === 0;
        const aiChar = controlled ? chosenChar : aiChars[aiIdx++] ?? 'jeo';
        units.push({
          id: `def-${i}`,
          team: 'defender',
          slotIndex: i as 0 | 1 | 2,
          lineId: defLines[i],
          controllerUid: controlled ? LOCAL_UID : null,
          controllerName: controlled ? config.displayName : `${aiChar.toUpperCase()} AI`,
          characterId: aiChar,
          customAvatar: controlled ? playerCustomAvatar : undefined,
          isAi: !controlled,
          x: defStarts[i].x,
          y: defStarts[i].y,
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
          chargeRatio: 0,
          dashTimer: 0,
          dashCooldown: 0,
          isCharging: false,
        });
      }

      const runnerCount: 2 | 3 = isDef
        ? 3
        : (clamp(Math.floor(config.runnerTeamSize ?? 3), 2, 3) as 2 | 3);
      const runnerStartXs = getSafeRunnerSpawnXs(3);

      for (let i = 0; i < runnerCount; i++) {
        const controlled = !isDef && i === 0;
        const aiChar = controlled ? chosenChar : aiChars[aiIdx++] ?? 'gehlee';
        const spawnX = runnerStartXs[i];
        units.push({
          id: `run-${i}`,
          team: 'runner',
          slotIndex: i as 0 | 1 | 2,
          lineId: null,
          controllerUid: controlled ? LOCAL_UID : null,
          controllerName: controlled ? config.displayName : `${aiChar.toUpperCase()} AI`,
          characterId: aiChar,
          customAvatar: controlled ? playerCustomAvatar : undefined,
          isAi: !controlled,
          x: spawnX,
          y: PP_START_ZONE_Y,
          vx: 0,
          vy: 0,
          facing: spawnX > PP_CENTER_X ? -1 : 1,
          direction: 'back',
          animTime: 0,
          stamina: 100,
          staminaExhausted: false,
          isRunning: false,
          hasPizza: true,
          stunTimer: 0,
          invulnTimer: 1.15,
          deliveries: 0,
          tags: 0,
          chargeRatio: 0,
          dashTimer: 0,
          dashCooldown: 0,
          isCharging: false,
        });
      }

      this.pasaPicha = {
        runnersScore: 0,
        defendersScore: 0,
        runnerTargetScore: PP_TARGET_DELIVERIES,
        units,
        bursts: [],
        lastEventText: isDef
          ? 'Switch L1 / CTR / L2 to guard the Pasa-Picha court!'
          : 'Hold & release Shift / Space to Charge Dash past defenders!',
        isSwitchableDefender: isDef,
      };
    } else {
      this.pasaPicha = undefined;
      this.durationSec = DONUT_DEFAULT_DURATION_SEC;
      this.timeLeft = DONUT_DEFAULT_DURATION_SEC;

      const aiChar = pickRandomCast(1, usedIds)[0] ?? 'gehlee';
      const playerEntry: DonutRosterEntry = {
        uid: LOCAL_UID,
        displayName: config.displayName,
        characterId: chosenChar,
        customAvatar: playerCustomAvatar,
      };
      const aiEntry: DonutRosterEntry = {
        uid: 'ai-opponent',
        displayName: `${aiChar.toUpperCase()} AI`,
        characterId: aiChar,
        isAi: true,
      };
      const chocoRoster = config.side === 'a' ? [playerEntry] : [aiEntry];
      const strawberryRoster = config.side === 'b' ? [playerEntry] : [aiEntry];
      const first = chocoRoster[0];

      this.doweeDonut = {
        boardSize: 8,
        pieces: createInitialDonutBoard(),
        activeTeam: 'choco',
        activePlayerUid: first.uid,
        activePlayerName: first.displayName,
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
        lastEventText: `${first.displayName} (Choco) goes first!`,
      };
      this.donutAiTimer = first.isAi ? 0.85 : 0;
    }

    this.emitSnapshot();
  }

  public getLocalUid(): string {
    return LOCAL_UID;
  }

  public restart(): void {
    if (this.config) this.start(this.config);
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

  public setKey(code: string, down: boolean): void {
    if (down && this.config?.mode === 'pasa_picha' && this.status === 'playing') {
      if (code === 'Digit1') this.switchLine('line1');
      if (code === 'Digit2') this.switchLine('center');
      if (code === 'Digit3') this.switchLine('line2');
    }
    if (down) this.keys.add(code);
    else this.keys.delete(code);
  }

  public clearInputs(): void {
    this.keys.clear();
    this.joyX = 0;
    this.joyY = 0;
    this.sprintHeldTouch = false;
    for (const st of this.runnerChargeState.values()) {
      st.wasHeld = false;
    }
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

  public switchLine(lineId: PasaPichaLineId): void {
    const pp = this.pasaPicha;
    if (!pp || this.status !== 'playing') return;
    const cur = pp.units.find((u) => u.team === 'defender' && u.controllerUid === LOCAL_UID);
    const target = pp.units.find((u) => u.team === 'defender' && u.lineId === lineId);
    if (!cur || !target || cur.id === target.id) return;

    const customAvatar = cur.customAvatar;
    cur.controllerUid = null;
    cur.controllerName = `${cur.characterId.toUpperCase()} AI`;
    cur.customAvatar = undefined;
    cur.isAi = true;

    target.controllerUid = LOCAL_UID;
    target.controllerName = this.config?.displayName ?? 'You';
    target.characterId = this.playerCharId;
    target.customAvatar = customAvatar;
    target.isAi = false;
    this.emitSnapshot();
  }

  public getEffectiveDonutFlipped(): boolean {
    if (this.donutManualFlip !== null) return this.donutManualFlip;
    return this.config?.side === 'b';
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

  public handleTap(clientX: number, clientY: number): void {
    if (!this.canvas || this.status !== 'playing' || !this.doweeDonut) return;
    const dd = this.doweeDonut;
    if (dd.activePlayerUid !== LOCAL_UID) return;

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
        (m) =>
          m.pieceId === this.selectedDonutId &&
          m.toRow === cell.row &&
          m.toCol === cell.col,
      );
      if (move) {
        this.executeDonutMove(move);
        this.selectedDonutId = null;
        return;
      }
    }

    const clickedPiece = dd.pieces.find(
      (p) => p.row === cell.row && p.col === cell.col && p.team === dd.activeTeam,
    );
    if (clickedPiece && allLegal.some((m) => m.pieceId === clickedPiece.id)) {
      this.selectedDonutId = clickedPiece.id;
    } else if (clickedPiece && allLegal.some((m) => m.captureId)) {
      this.callbacks.onToast('Mandatory capture! Select a glowing donut that can jump.');
    } else if (!dd.forcedPieceId) {
      this.selectedDonutId = null;
    }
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
      this.sprintHeldTouch ||
      this.keys.has('ShiftLeft') ||
      this.keys.has('ShiftRight') ||
      this.keys.has('Space');
    return { moveX: x, moveY: y, sprint };
  }

  private buildSnapshot(): MultiplayerSnapshot {
    const mode = this.config?.mode ?? 'pasa_picha';
    const localPlayer: MultiplayerPlayerState = {
      uid: LOCAL_UID,
      displayName: this.config?.displayName ?? 'You',
      characterId: this.playerCharId,
      equippedSkins: this.config?.equippedSkins ?? {},
      ready: true,
      isHost: true,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 18,
      direction: 'front',
      animTime: 0,
      isMoving: false,
      isRunning: false,
      stamina: 100,
      staminaExhausted: false,
      role:
        mode === 'pasa_picha'
          ? this.config?.side === 'a'
            ? 'pp_defender'
            : 'pp_runner'
          : this.config?.side === 'a'
            ? 'donut_choco'
            : 'donut_strawberry',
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
    return {
      code: 'VS AI',
      name: mode === 'pasa_picha' ? 'Housemates Pasa-Picha (vs AI)' : 'Housemates Donut Dama (vs AI)',
      mode,
      isPrivate: true,
      status: this.status,
      hostUid: LOCAL_UID,
      maxPlayers: 6,
      durationSec: this.durationSec,
      timeLeft: Math.max(0, Math.round(this.timeLeft * 10) / 10),
      activityEventUnlocked: true,
      announcement: null,
      players: [localPlayer],
      doors: [],
      coffee: { active: false, x: 0, y: 0 },
      pasaPicha: this.pasaPicha,
      doweeDonut: this.doweeDonut,
    };
  }

  private emitSnapshot(): void {
    this.callbacks.onState(this.buildSnapshot());
  }

  private finish(
    winner: MultiplayerMatchResult['winningSide'],
    headline: string,
    summary: string,
  ): void {
    this.status = 'ended';
    const mode = this.config?.mode ?? 'pasa_picha';
    const isWin =
      (mode === 'pasa_picha' &&
        ((winner === 'defenders' && this.config?.side === 'a') ||
          (winner === 'runners' && this.config?.side === 'b'))) ||
      (mode === 'dowee_donut' &&
        ((winner === 'choco' && this.config?.side === 'a') ||
          (winner === 'strawberry' && this.config?.side === 'b')));

    const playerDeliveries =
      mode === 'pasa_picha'
        ? this.pasaPicha?.units.find((u) => u.controllerUid === LOCAL_UID)?.deliveries ?? 0
        : 0;
    const playerTagsScore =
      mode === 'pasa_picha'
        ? this.pasaPicha?.defendersScore ?? 0
        : this.config?.side === 'a'
          ? this.doweeDonut?.chocoScore ?? 0
          : this.doweeDonut?.strawberryScore ?? 0;
    const playerKings = mode === 'dowee_donut' ? this.donutKingsCount : 0;
    const coinsEarned =
      mode === 'pasa_picha'
        ? (isWin ? 45 : 15) + Math.min(30, playerDeliveries * 8) + Math.min(20, playerTagsScore * 2)
        : (isWin ? 50 : 18) + Math.min(25, playerTagsScore * 3) + Math.min(20, playerKings * 5);

    const playerRow: MultiplayerMatchResultPlayer = {
      uid: LOCAL_UID,
      displayName: this.config?.displayName ?? 'You',
      characterId: this.playerCharId,
      role:
        mode === 'pasa_picha'
          ? this.config?.side === 'a'
            ? 'pp_defender'
            : 'pp_runner'
          : this.config?.side === 'a'
            ? 'donut_choco'
            : 'donut_strawberry',
      hugs: playerDeliveries,
      gehleeHugs: 0,
      bonks: playerKings,
      tags: playerTagsScore,
      won: isWin,
      coinsEarned,
    };

    this.emitSnapshot();
    this.callbacks.onEnded({
      mode,
      winningSide: winner,
      headline,
      summary,
      durationSec: Math.max(0, Math.round(this.durationSec - this.timeLeft)),
      players: [playerRow],
    });
  }

  private tickPasaPicha(dt: number): void {
    const pp = this.pasaPicha;
    if (!pp) return;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    pp.bursts = pp.bursts
      .map((b) => ({ ...b, ttl: b.ttl - dt }))
      .filter((b) => b.ttl > 0);

    const input = this.getMovementInput();
    const runners = pp.units.filter((u) => u.team === 'runner');
    const defenders = pp.units.filter((u) => u.team === 'defender');
    const runnerStartXs = getSafeRunnerSpawnXs(3);

    for (const u of pp.units) {
      u.stunTimer = Math.max(0, u.stunTimer - dt);
      u.invulnTimer = Math.max(0, u.invulnTimer - dt);

      if (u.team === 'defender') {
        let dir = 0;
        let wantsSprint = false;
        if (!u.isAi && u.controllerUid === LOCAL_UID) {
          dir = u.lineId === 'center' ? input.moveY : input.moveX;
          wantsSprint = input.sprint;
        } else {
          const activeRunners = runners.filter((r) => r.stunTimer <= 0);
          if (u.lineId === 'center') {
            let bestX = PP_CENTER_X;
            let bestY = u.y;
            let bestDist = Infinity;
            let urgent = false;
            for (const r of activeRunners) {
              const rx = clamp(r.x + r.vx * 0.22, PP_MIN_X, PP_MAX_X);
              const ry = clamp(r.y + r.vy * 0.22, PP_MIN_Y + 20, PP_MAX_Y - 12);
              const seamDist = Math.abs(rx - PP_CENTER_X);
              const returnBias = r.hasPizza ? 1 : 0.78;
              const d = (seamDist + Math.abs(ry - u.y) * 0.36) * returnBias;
              if (d < bestDist) {
                bestDist = d;
                bestX = rx;
                bestY = ry;
                urgent = seamDist < 118 && Math.abs(ry - u.y) < 165;
              }
            }
            if (bestDist < Infinity && Math.abs(bestY - u.y) > 6) {
              dir = Math.sign(bestY - u.y);
              if (urgent || Math.abs(bestX - PP_CENTER_X) < 88) wantsSprint = true;
            }
          } else {
            const lineY = u.lineId === 'line1' ? PP_LINE_Y1 : PP_LINE_Y2;
            let bestTargetX = u.x;
            let bestDist = Infinity;
            let urgent = false;
            for (const r of activeRunners) {
              const rx = clamp(r.x + r.vx * 0.24, PP_MIN_X, PP_MAX_X);
              const ry = clamp(r.y + r.vy * 0.24, PP_MIN_Y - 14, PP_MAX_Y);
              const dy = Math.abs(ry - lineY);
              // Strongly prioritize runners actively approaching or returning toward this line!
              const movingToward =
                (ry > lineY && r.vy < -10) || (ry < lineY && r.vy > 10) ? 0.65 : 1.05;
              const returnBias = r.hasPizza ? 1 : 0.82;
              const d = (dy + Math.abs(rx - u.x) * 0.24) * movingToward * returnBias;
              if (d < bestDist) {
                bestDist = d;
                bestTargetX = rx;
                urgent = dy < 98;
              }
            }
            if (bestDist < Infinity && Math.abs(bestTargetX - u.x) > 6) {
              dir = Math.sign(bestTargetX - u.x);
              if (urgent && u.stamina > 12) wantsSprint = true;
            }
          }
        }
        const moving = Math.abs(dir) > 0.08;
        const canSprint = wantsSprint && moving && !u.staminaExhausted;
        if (canSprint) {
          u.stamina = Math.max(0, u.stamina - (u.isAi ? 28 : 34) * dt);
          if (u.stamina <= 0.5) u.staminaExhausted = true;
        } else {
          u.stamina = Math.min(100, u.stamina + (moving ? 16 : 26) * dt);
          if (u.stamina >= 25) u.staminaExhausted = false;
        }
        u.isRunning = canSprint;
        const speed = u.isAi
          ? canSprint
            ? PP_DEFENDER_AI_SPRINT_SPEED
            : PP_DEFENDER_AI_SPEED
          : canSprint
            ? PP_DEFENDER_SPRINT_SPEED
            : PP_DEFENDER_SPEED;
        if (u.lineId === 'center') {
          u.vx = 0;
          u.vy = clamp(dir, -1, 1) * speed;
          u.x = PP_CENTER_X;
          u.y = clamp(u.y + u.vy * dt, PP_MIN_Y + 20, PP_MAX_Y - 12);
          u.direction = u.vy < -5 ? 'back' : 'front';
        } else {
          u.vx = clamp(dir, -1, 1) * speed;
          u.vy = 0;
          u.x = clamp(u.x + u.vx * dt, PP_MIN_X, PP_MAX_X);
          u.y = u.lineId === 'line1' ? PP_LINE_Y1 : PP_LINE_Y2;
          if (Math.abs(u.vx) > 5) {
            u.facing = u.vx < 0 ? -1 : 1;
            u.direction = u.vx < 0 ? 'left' : 'right';
          }
        }
        if (Math.hypot(u.vx, u.vy) > 5) u.animTime += dt * (canSprint ? 1.4 : 1);
      } else {
        u.dashCooldown = Math.max(0, (u.dashCooldown ?? 0) - dt);
        u.dashTimer = Math.max(0, (u.dashTimer ?? 0) - dt);

        if (u.stunTimer > 0) {
          u.vx = 0;
          u.vy = 0;
          u.chargeRatio = 0;
          u.isCharging = false;
          u.isRunning = false;
          continue;
        }

        const cState = this.runnerChargeState.get(u.id) ?? {
          wasHeld: false,
          dashDirX: 0,
          dashDirY: u.hasPizza ? -1 : 1,
          dashSpeed: PP_DASH_MIN_SPEED,
        };

        const resolveFallbackDir = (): { dx: number; dy: number } => {
          if (u.direction === 'left') return { dx: -1, dy: 0 };
          if (u.direction === 'right') return { dx: 1, dy: 0 };
          if (u.direction === 'front') return { dx: 0, dy: 1 };
          return { dx: 0, dy: -1 };
        };

        const triggerDash = (dx: number, dy: number, power: number) => {
          const p = clamp(power, 0.06, 1);
          const m = Math.hypot(dx, dy);
          const nx = m > 0.12 ? dx / m : resolveFallbackDir().dx;
          const ny = m > 0.12 ? dy / m : resolveFallbackDir().dy;
          cState.dashDirX = nx;
          cState.dashDirY = ny;
          // Both speed and duration scale smoothly with hold duration -> strong distance scaling!
          cState.dashSpeed = PP_DASH_MIN_SPEED + (PP_DASH_MAX_SPEED - PP_DASH_MIN_SPEED) * p;
          u.dashTimer = PP_DASH_MIN_SEC + (PP_DASH_MAX_SEC - PP_DASH_MIN_SEC) * p;
          u.dashCooldown = PP_DASH_COOLDOWN_SEC;
          // No invulnerability grace during dash: dashing straight into a defender still tags you!
          u.chargeRatio = 0;
          u.isCharging = false;
          u.isRunning = true;
          cState.wasHeld = false;
        };

        let mx = 0;
        let my = 0;
        let speed = PP_RUNNER_WALK_SPEED;
        let isRunning = false;

        if (!u.isAi && u.controllerUid === LOCAL_UID) {
          mx = input.moveX;
          my = input.moveY;
          const held = input.sprint;

          if ((u.dashTimer ?? 0) > 0) {
            // Burst dash with gentle steering curve so players can weave around corners!
            let dx = cState.dashDirX + mx * 0.24;
            let dy = cState.dashDirY + my * 0.24;
            const dm = Math.hypot(dx, dy) || 1;
            dx /= dm;
            dy /= dm;
            mx = dx;
            my = dy;
            speed = cState.dashSpeed;
            isRunning = true;
            u.isCharging = false;
            u.chargeRatio = 0;
            cState.wasHeld = false;
          } else if (held && (u.dashCooldown ?? 0) <= 0) {
            // One-click Hold -> Charge while still steering!
            u.chargeRatio = clamp((u.chargeRatio ?? 0) + dt / PP_CHARGE_MAX_SEC, 0, 1);
            u.isCharging = true;
            speed = PP_RUNNER_WALK_SPEED * PP_CHARGE_WALK_MULT;
            cState.wasHeld = true;
          } else if (cState.wasHeld && !held) {
            // Release -> Execute Charge Dash scaled by exact hold length!
            const fb = resolveFallbackDir();
            const hasStick = Math.hypot(mx, my) > 0.12;
            triggerDash(hasStick ? mx : fb.dx, hasStick ? my : fb.dy, u.chargeRatio ?? 0.08);
            mx = cState.dashDirX;
            my = cState.dashDirY;
            speed = cState.dashSpeed;
            isRunning = true;
          } else {
            u.isCharging = false;
            u.chargeRatio = 0;
            cState.wasHeld = false;
          }

          u.stamina =
            (u.dashCooldown ?? 0) > 0
              ? clamp((1 - (u.dashCooldown ?? 0) / PP_DASH_COOLDOWN_SEC) * 100, 0, 100)
              : 100;
          u.staminaExhausted = (u.dashCooldown ?? 0) > 0;
        } else {
          // Smart Round-Trip Runner AI:
          // Predicts defender velocity, splits into opposite safe lanes from teammates,
          // avoids the center patintero line, jukes defenders, and triggers real dash bursts!
          const goingUp = u.hasPizza;
          const targetDirY = goingUp ? -1 : 1;

          const nextLine = goingUp
            ? u.y > PP_LINE_Y1 + 8
              ? defenders.find((d) => d.lineId === 'line1')
              : u.y > PP_LINE_Y2 + 8
                ? defenders.find((d) => d.lineId === 'line2')
                : null
            : u.y < PP_LINE_Y2 - 8
              ? defenders.find((d) => d.lineId === 'line2')
              : u.y < PP_LINE_Y1 - 8
                ? defenders.find((d) => d.lineId === 'line1')
                : null;
          const centerDef = defenders.find((d) => d.lineId === 'center');

          const leftCandidate = clamp(PP_CENTER_X - 168, PP_MIN_X + 24, PP_CENTER_X - 78);
          const rightCandidate = clamp(PP_CENTER_X + 168, PP_CENTER_X + 78, PP_MAX_X - 24);

          // Check teammate lane occupancy so AI splits opposite flanks instead of clumping
          let leftAllyPenalty = 0;
          let rightAllyPenalty = 0;
          for (const ally of runners) {
            if (ally.id === u.id || ally.stunTimer > 0) continue;
            if (Math.abs(ally.y - u.y) < 145) {
              if (ally.x < PP_CENTER_X) leftAllyPenalty += 105;
              else rightAllyPenalty += 105;
            }
          }

          let desiredX = u.x;
          let predDefX = PP_CENTER_X;
          if (nextLine) {
            predDefX = clamp(nextLine.x + nextLine.vx * 0.28, PP_MIN_X, PP_MAX_X);
            const leftScore =
              Math.abs(leftCandidate - predDefX) +
              (u.x < PP_CENTER_X ? 28 : 0) -
              leftAllyPenalty;
            const rightScore =
              Math.abs(rightCandidate - predDefX) +
              (u.x >= PP_CENTER_X ? 28 : 0) -
              rightAllyPenalty;
            desiredX = leftScore >= rightScore ? leftCandidate : rightCandidate;

            if (Math.abs(u.x - predDefX) < 110) {
              desiredX = predDefX > PP_CENTER_X ? PP_MIN_X + 36 : PP_MAX_X - 36;
            }
          } else {
            const leftScore = (u.x < PP_CENTER_X ? 28 : 0) - leftAllyPenalty;
            const rightScore = (u.x >= PP_CENTER_X ? 28 : 0) - rightAllyPenalty;
            desiredX = leftScore >= rightScore ? leftCandidate : rightCandidate;
          }

          // Space out slightly from very close allies
          for (const ally of runners) {
            if (ally.id === u.id || ally.stunTimer > 0) continue;
            const adx = u.x - ally.x;
            const ady = u.y - ally.y;
            if (Math.hypot(adx, ady) < 62) {
              desiredX += Math.sign(adx || (u.slotIndex % 2 === 0 ? -1 : 1)) * 52;
            }
          }
          desiredX = clamp(desiredX, PP_MIN_X + 16, PP_MAX_X - 16);

          mx = clamp((desiredX - u.x) / 62, -0.95, 0.95);
          my = targetDirY * 0.94;
          let wantsSprint = false;
          let wantsDash = false;
          let dashPower = 0.65;

          if (nextLine) {
            const dyLine = Math.abs(u.y - nextLine.y);
            const dxLine = Math.abs(u.x - predDefX);
            if (dyLine < 80 && dxLine < 84) {
              // Feint & sidestep hard toward the wider open flank
              mx = predDefX > u.x ? -1 : 1;
              my = dyLine < 44 ? -targetDirY * 0.3 : targetDirY * 0.14;
              wantsSprint = true;
              if (dxLine < 58 && dyLine < 58 && (u.dashCooldown ?? 0) <= 0) {
                wantsDash = true;
                dashPower = 0.72;
              }
            } else if (dyLine < 108 && dxLine > 98) {
              // Open crossing window — burst dash cleanly across the line!
              mx = clamp(mx * 0.32, -0.28, 0.28);
              my = targetDirY;
              wantsSprint = true;
              if ((u.dashCooldown ?? 0) <= 0) {
                wantsDash = true;
                dashPower = 0.85;
              }
            }
          } else if (!goingUp && u.y < PP_START_ZONE_Y - 56) {
            // Clear runway back to START — dash home for the point!
            wantsSprint = true;
            if ((u.dashCooldown ?? 0) <= 0) {
              wantsDash = true;
              dashPower = 0.75;
            }
          }

          // Strongly repel from center line defender when near the seam
          if (centerDef) {
            const predCenterY = centerDef.y + centerDef.vy * 0.22;
            const cd = Math.hypot(u.x - centerDef.x, u.y - predCenterY);
            if (cd < 120) {
              mx += (u.x >= centerDef.x ? 1 : -1) * 1.05;
              if (cd < 78) {
                wantsSprint = true;
                if ((u.dashCooldown ?? 0) <= 0) {
                  wantsDash = true;
                  dashPower = 0.8;
                }
              }
            }
          }

          const m = Math.hypot(mx, my);
          if (m > 1) {
            mx /= m;
            my /= m;
          }

          if ((u.dashTimer ?? 0) > 0) {
            let dx = cState.dashDirX + mx * 0.2;
            let dy = cState.dashDirY + my * 0.2;
            const dm = Math.hypot(dx, dy) || 1;
            mx = dx / dm;
            my = dy / dm;
            speed = cState.dashSpeed;
            isRunning = true;
          } else if (wantsDash && (u.dashCooldown ?? 0) <= 0) {
            triggerDash(mx, my, dashPower);
            mx = cState.dashDirX;
            my = cState.dashDirY;
            speed = cState.dashSpeed;
            isRunning = true;
          } else {
            speed = wantsSprint ? PP_RUNNER_SPRINT_SPEED : PP_RUNNER_WALK_SPEED;
            isRunning = wantsSprint;
          }

          u.stamina =
            (u.dashCooldown ?? 0) > 0
              ? clamp((1 - (u.dashCooldown ?? 0) / PP_DASH_COOLDOWN_SEC) * 100, 0, 100)
              : 100;
          u.staminaExhausted = false;
        }

        this.runnerChargeState.set(u.id, cState);

        const mag = Math.hypot(mx, my);
        u.vx = mx * speed;
        u.vy = my * speed;
        u.x = clamp(u.x + u.vx * dt, PP_MIN_X, PP_MAX_X);
        u.y = clamp(u.y + u.vy * dt, PP_MIN_Y - 14, PP_MAX_Y);
        u.isRunning = isRunning;
        if (mag > 0.1) {
          u.animTime += dt * ((u.dashTimer ?? 0) > 0 ? 1.85 : isRunning ? 1.4 : 1);
          if (Math.abs(u.vx) > Math.abs(u.vy)) {
            u.facing = u.vx < 0 ? -1 : 1;
            u.direction = u.vx < 0 ? 'left' : 'right';
          } else {
            u.direction = u.vy < 0 ? 'back' : 'front';
          }
        }

        // Step 1: Drop off pizza at top Delivery Zone (must return to Start to count!)
        if (u.hasPizza && u.y <= PP_FINISH_ZONE_Y) {
          u.hasPizza = false;
          u.invulnTimer = 0.75;
          pp.bursts.push({ id: this.burstSeq++, x: u.x, y: PP_FINISH_ZONE_Y - 8, kind: 'delivery', ttl: 0.65 });
          pp.lastEventText = `${u.isAi ? u.controllerName : 'You'} dropped the pizza! Return to START to score!`;
        }
        // Step 2: Return all the way back to Start Zone to score the point!
        if (!u.hasPizza && u.y >= PP_START_ZONE_Y - 20) {
          pp.runnersScore++;
          u.deliveries++;
          u.hasPizza = true;
          u.invulnTimer = 1.0;
          pp.bursts.push({ id: this.burstSeq++, x: u.x, y: PP_START_ZONE_Y - 4, kind: 'delivery', ttl: 0.85 });
          pp.lastEventText = `${u.isAi ? u.controllerName : 'You'} made it back! POINT +1!`;
        }
        if (u.invulnTimer <= 0) {
          for (const d of defenders) {
            if (Math.hypot(u.x - d.x, u.y - d.y) <= PP_TAG_DIST) {
              pp.defendersScore++;
              d.tags++;
              pp.bursts.push({ id: this.burstSeq++, x: u.x, y: u.y, kind: 'tag', ttl: 0.85 });
              u.stunTimer = 1.05;
              u.invulnTimer = 1.8;
              u.chargeRatio = 0;
              u.isCharging = false;
              u.dashTimer = 0;
              u.x = runnerStartXs[u.slotIndex];
              if (u.hasPizza) {
                u.y = PP_START_ZONE_Y;
                u.hasPizza = true;
              } else {
                u.y = PP_FINISH_ZONE_Y - 12;
                u.hasPizza = false;
              }
              cState.wasHeld = false;
              pp.lastEventText = `${d.isAi ? d.controllerName : 'You'} tagged a runner!`;
              break;
            }
          }
        }
      }
    }

    if (pp.runnersScore >= pp.runnerTargetScore) {
      this.finish('runners', 'Runners Win Pasa-Picha!', `Delivered ${pp.runnersScore} pizzas!`);
    } else if (this.timeLeft <= 0) {
      if (pp.runnersScore > pp.defendersScore) {
        this.finish('runners', 'Runners Win Pasa-Picha!', `Runners ${pp.runnersScore} - Defenders ${pp.defendersScore}`);
      } else if (pp.defendersScore > pp.runnersScore) {
        this.finish('defenders', 'Defenders Win Pasa-Picha!', `Defenders ${pp.defendersScore} - Runners ${pp.runnersScore}`);
      } else {
        this.finish('draw', 'Pasa-Picha Draw!', `Tied at ${pp.runnersScore} - ${pp.defendersScore}!`);
      }
    }
  }

  private executeDonutMove(move: DonutMove): void {
    const dd = this.doweeDonut;
    if (!dd) return;
    const activeTeam: DonutTeam = dd.activeTeam;
    const res = applyDonutMove(dd.pieces, move);
    dd.pieces = res.nextPieces;

    if (res.captured) {
      if (activeTeam === 'choco') dd.chocoScore += 1;
      else dd.strawberryScore += 1;
    }
    if (res.promoted) {
      if (activeTeam === 'choco') dd.chocoScore += 2;
      else dd.strawberryScore += 2;
      // "Dama King" promotion by the local player counts as a donut king (bonk stat)
      if (dd.activePlayerUid === LOCAL_UID) this.donutKingsCount += 1;
    }
    dd.lastMove = {
      pieceId: move.pieceId,
      team: activeTeam,
      fromRow: move.fromRow,
      fromCol: move.fromCol,
      toRow: move.toRow,
      toCol: move.toCol,
      captured: res.captured,
      promoted: res.promoted,
      atMs: Date.now(),
    };

    if (res.canContinueJump) {
      dd.forcedPieceId = move.pieceId;
      dd.turnTimeLeft = dd.maxTurnSec;
      dd.lastEventText = `${dd.activePlayerName} can double-jump!`;
      const curRoster = activeTeam === 'choco' ? dd.chocoRoster : dd.strawberryRoster;
      this.donutAiTimer = curRoster.find((r) => r.uid === dd.activePlayerUid)?.isAi ? 0.65 : 0;
      this.emitSnapshot();
      return;
    }

    dd.forcedPieceId = null;
    const counts = countDonuts(dd.pieces);
    const nextTeam: DonutTeam = activeTeam === 'choco' ? 'strawberry' : 'choco';
    const nextLegal = getLegalDonutMovesForSide(dd.pieces, nextTeam, null);

    if (counts.strawberry === 0 || (nextTeam === 'strawberry' && nextLegal.length === 0)) {
      this.finish('choco', 'Team Choco Wins Donut Dama!', `Choco ${dd.chocoScore} - Strawberry ${dd.strawberryScore}`);
      return;
    }
    if (counts.choco === 0 || (nextTeam === 'choco' && nextLegal.length === 0)) {
      this.finish('strawberry', 'Team Strawberry Wins Donut Dama!', `Strawberry ${dd.strawberryScore} - Choco ${dd.chocoScore}`);
      return;
    }

    dd.activeTeam = nextTeam;
    const nextRoster = nextTeam === 'choco' ? dd.chocoRoster : dd.strawberryRoster;
    const nextEntry = nextRoster[0];
    dd.activePlayerUid = nextEntry.uid;
    dd.activePlayerName = nextEntry.displayName;
    dd.turnTimeLeft = dd.maxTurnSec;
    dd.lastEventText = res.promoted
      ? `DAMA KING! ${nextEntry.displayName}'s turn.`
      : res.captured
        ? `Donut Captured! ${nextEntry.displayName}'s turn.`
        : `${nextEntry.displayName} (${nextTeam === 'choco' ? 'Choco' : 'Strawberry'}) to move!`;
    this.donutAiTimer = nextEntry.isAi ? 0.85 : 0;
    this.emitSnapshot();
  }

  private tickDoweeDonut(dt: number): void {
    const dd = this.doweeDonut;
    if (!dd) return;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0) {
      if (dd.chocoScore > dd.strawberryScore) {
        this.finish('choco', 'Time Up — Team Choco Wins!', `Choco ${dd.chocoScore} - Strawberry ${dd.strawberryScore}`);
      } else if (dd.strawberryScore > dd.chocoScore) {
        this.finish('strawberry', 'Time Up — Team Strawberry Wins!', `Strawberry ${dd.strawberryScore} - Choco ${dd.chocoScore}`);
      } else {
        this.finish('draw', 'Donut Dama Draw!', `Tied at ${dd.chocoScore} - ${dd.strawberryScore}!`);
      }
      return;
    }
    const curRoster = dd.activeTeam === 'choco' ? dd.chocoRoster : dd.strawberryRoster;
    if (curRoster[0]?.isAi) {
      this.donutAiTimer -= dt;
      if (this.donutAiTimer <= 0) {
        const aiMove = pickAiDonutMove(dd.pieces, dd.activeTeam, dd.forcedPieceId);
        if (aiMove) this.executeDonutMove(aiMove);
      }
      return;
    }
    dd.turnTimeLeft = Math.max(0, dd.turnTimeLeft - dt);
    if (dd.turnTimeLeft <= 0) {
      const autoMove = pickAiDonutMove(dd.pieces, dd.activeTeam, dd.forcedPieceId);
      if (autoMove) {
        dd.lastEventText = 'Time up — auto-move!';
        this.executeDonutMove(autoMove);
      }
    }
  }

  private loop = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
    this.lastTs = now;
    this.worldTime += dt;

    if (this.status === 'playing') {
      if (this.config?.mode === 'pasa_picha') this.tickPasaPicha(dt);
      else if (this.config?.mode === 'dowee_donut') this.tickDoweeDonut(dt);
      this.uiSyncAcc += dt;
      if (this.uiSyncAcc >= 0.12) {
        this.uiSyncAcc = 0;
        this.emitSnapshot();
      }
    }

    if (this.ctx) {
      if (this.config?.mode === 'pasa_picha' && this.pasaPicha) {
        renderPasaPichaArena(
          this.ctx,
          this.viewW,
          this.viewH,
          this.pasaPicha,
          LOCAL_UID,
          this.worldTime,
          this.renderer,
          this.config.equippedSkins,
          undefined,
          this.cameraFollow ? LOCAL_UID : null,
        );
      } else if (this.config?.mode === 'dowee_donut' && this.doweeDonut) {
        const dd = this.doweeDonut;
        const isMyTurn = dd.activePlayerUid === LOCAL_UID;
        if (dd.forcedPieceId && isMyTurn) this.selectedDonutId = dd.forcedPieceId;
        const allLegal = isMyTurn
          ? getLegalDonutMovesForSide(dd.pieces, dd.activeTeam, dd.forcedPieceId)
          : [];
        const allLegalOriginIds = new Set(allLegal.map((m) => m.pieceId));
        if (this.selectedDonutId && !allLegalOriginIds.has(this.selectedDonutId)) {
          this.selectedDonutId = null;
        }
        const legalForSelected = this.selectedDonutId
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
      }
    }

    this.rafId = requestAnimationFrame(this.loop);
  };
}
