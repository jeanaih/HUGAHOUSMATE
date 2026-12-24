import type { BangkaSubMode } from './bangkaCourse';
import type { CustomCharacterConfig } from './customCharacter';
import type { Direction, DoorEntity, EmoteKind, HouseActivityKind, SpeechBubble } from './types';

export type MultiplayerMode =
  | 'tambay'
  | 'classic'
  | 'tag'
  | 'pasa_picha'
  | 'dowee_donut'
  | 'arm_wrestling'
  | 'bangka_race';
export type SpecialAbilityKind = 'jeo_clean' | 'gehlee_voice';

export type RoomStatus = 'lobby' | 'playing' | 'ended';

export type MultiplayerRole =
  | 'resident'
  | 'ronnie_hugger'
  | 'jeo_guard'
  | 'gehlee_target'
  | 'housemate'
  | 'tag_chaser'
  | 'tag_runner'
  | 'tag_out'
  | 'pp_runner'
  | 'pp_defender'
  | 'donut_choco'
  | 'donut_strawberry'
  | 'arm_left'
  | 'arm_right'
  | 'bangka_left'
  | 'bangka_right';

export type DonutTeam = 'choco' | 'strawberry';

export interface DonutPiece {
  id: string;
  team: DonutTeam;
  row: number;
  col: number;
  isKing: boolean;
}

export interface DonutMove {
  pieceId: string;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  captureId: string | null;
  captureRow: number | null;
  captureCol: number | null;
}

export interface DonutRosterEntry {
  uid: string;
  displayName: string;
  characterId: string;
  customAvatar?: CustomCharacterConfig;
  isAi?: boolean;
}

export interface DonutLastMove {
  pieceId: string;
  team: DonutTeam;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  captured: boolean;
  promoted: boolean;
  atMs: number;
}

export interface DoweeDonutState {
  boardSize: 8;
  pieces: DonutPiece[];
  activeTeam: DonutTeam;
  activePlayerUid: string;
  activePlayerName: string;
  forcedPieceId: string | null;
  chocoRoster: DonutRosterEntry[];
  strawberryRoster: DonutRosterEntry[];
  chocoTurnIdx: number;
  strawberryTurnIdx: number;
  chocoScore: number;
  strawberryScore: number;
  turnTimeLeft: number;
  maxTurnSec: number;
  lastMove: DonutLastMove | null;
  lastEventText: string | null;
}

export type PasaPichaLineId = 'line1' | 'line2' | 'center';

export interface PasaPichaUnit {
  id: string;
  team: 'runner' | 'defender';
  slotIndex: 0 | 1 | 2;
  lineId: PasaPichaLineId | null; // Defenders only
  controllerUid: string | null; // null = AI-controlled
  controllerName: string;
  characterId: string;
  customAvatar?: CustomCharacterConfig;
  isAi: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: -1 | 1;
  direction: Direction;
  animTime: number;
  stamina: number;
  staminaExhausted: boolean;
  isRunning: boolean;
  hasPizza: boolean;
  stunTimer: number;
  invulnTimer: number;
  deliveries: number;
  tags: number;
  chargeRatio?: number;
  dashTimer?: number;
  dashCooldown?: number;
  isCharging?: boolean;
}

export interface PasaPichaBurst {
  id: number;
  x: number;
  y: number;
  kind: 'delivery' | 'tag';
  ttl: number;
}

export interface PasaPichaState {
  runnersScore: number;
  defendersScore: number;
  runnerTargetScore: number;
  units: PasaPichaUnit[];
  bursts: PasaPichaBurst[];
  lastEventText: string | null;
  isSwitchableDefender: boolean; // True when room has 1 defender player controlling 3 defenders (1v1/solo)
}

export interface ArmWrestlingOnlineFighter {
  uid: string;
  displayName: string;
  characterId: string;
  isAi: boolean;
  combo: number;
  bestCombo: number;
  perfectHits: number;
  lastStrikeText: string | null;
  lastStrikeAt: number;
}

export interface ArmWrestlingOnlineState {
  phase: 'countdown' | 'playing' | 'ended';
  countdownSec: number; // 3..1 while countdown
  leverage: number; // -100 (right wins) .. +100 (left wins)
  sweetCenter: number; // 0.22..0.78
  sweetHalfWidth: number; // shrinks over time
  speedMult: number; // increases over time
  left: ArmWrestlingOnlineFighter;
  right: ArmWrestlingOnlineFighter;
  winnerSide: 'left' | 'right' | null;
  lastImpactSide: 'left' | 'right' | null;
  lastImpactAt: number;
}

export interface BangkaRaceOnlineRower {
  uid: string;
  displayName: string;
  characterId: string;
  equippedSkins?: Record<string, string>;
  customAvatar?: CustomCharacterConfig;
  isAi: boolean;
  strokes: number;
  lastRowAt: number;
}

export interface BangkaRaceOnlineState {
  phase: 'countdown' | 'playing' | 'ended';
  countdownSec: number;
  subMode: BangkaSubMode;
  seed: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  angVel: number;
  leftOarAnim: number;
  rightOarAnim: number;
  hitFlash: number;
  invulnTimer: number;
  lives: number;
  maxLives: number;
  stamina: number;
  boostTimer: number;
  score: number;
  coins: number;
  syncCount: number;
  elapsedTime: number;
  distanceMeters: number;
  collectedIds: string[];
  smashedIds: string[];
  left: BangkaRaceOnlineRower;
  right: BangkaRaceOnlineRower;
  outcome: 'won' | 'lost' | null;
  lastEvent: {
    seq: number;
    type: string;
    x: number;
    y: number;
    text?: string;
    color?: string;
  } | null;
}

export interface PublicRoomSummary {
  code: string;
  name: string;
  mode: MultiplayerMode;
  isPrivate: boolean;
  status: RoomStatus;
  hostUid: string;
  hostName: string;
  playerCount: number;
  maxPlayers: number;
  durationSec: number;
  isLocal?: boolean;
}

export interface RoomChatMessage {
  id: string;
  uid: string;
  senderName: string;
  text: string;
  createdAt: number;
  expiresAt: number;
}

export interface InteractiveSpotPrompt {
  spotId: string;
  kind: HouseActivityKind;
  actionLabel: string;
  roomLabel: string;
}

export interface MultiplayerPlayerState {
  uid: string;
  displayName: string;
  characterId: string;
  customAvatar?: CustomCharacterConfig;
  equippedSkins: Record<string, string>;
  ready: boolean;
  isHost: boolean;

  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  direction: Direction;
  animTime: number;
  isMoving: boolean;
  isRunning: boolean;
  stamina: number;
  staminaExhausted: boolean;

  role: MultiplayerRole;
  hugged: boolean;
  huggedByName: string | null;
  isOut: boolean;
  isFrozen?: boolean;
  frozenTimer?: number;
  freezeCracks?: number;
  isRescuer?: boolean;
  rescuesMade?: number;
  hasTagMop?: boolean;
  emoteKind?: EmoteKind | null;
  emoteTimer?: number;
  stunTimer: number;
  hugTimer: number;
  hugCooldown: number;
  pushCooldown: number;
  turboTimer: number;

  // Interactive proximity furniture pose states
  activeSpotId: string | null;
  activityKind: HouseActivityKind | null;
  isSeated: boolean;
  isLying: boolean;
  inBed: boolean;
  isSleeping: boolean;
  isCooking: boolean;
  isEating: boolean;
  isWashingDishes: boolean;
  isDoingLaundry: boolean;
  isLiftingDumbbell: boolean;
  onTreadmill: boolean;
  inSauna: boolean;
  isMopping: boolean;
  isHuggingJeo?: boolean;
  isHuggingGehlee?: boolean;

  // Synced Jeo animation state (used in Hug a Housemate & Tambay)
  jeoState?: 'MOPPING' | 'GUARDING' | 'WINDUP' | 'STRIKING' | 'COOLDOWN';
  jeoAttackKind?: 'mop' | 'punch';
  jeoAttackProgress?: number;
  jeoStateTimer?: number;
  jeoMopPhase?: number;
  jeoForeverFrowning?: boolean;

  // Match stats accrued in active round
  matchHugs: number;
  matchGehleeHugs: number;
  matchBonks: number;
  matchTags: number;

  bubble: SpeechBubble | null;
}

export interface MultiplayerMatchResultPlayer {
  uid: string;
  displayName: string;
  characterId: string;
  role: MultiplayerRole;
  hugs: number;
  gehleeHugs: number;
  bonks: number;
  tags: number;
  coinsEarned: number;
  won: boolean;
}

export interface MultiplayerMatchResult {
  mode: MultiplayerMode;
  winningSide:
    | 'hugger'
    | 'survivors'
    | 'chasers'
    | 'runners'
    | 'defenders'
    | 'choco'
    | 'strawberry'
    | 'arm_left'
    | 'arm_right'
    | 'bangka_coop'
    | 'bangka_sunk'
    | 'draw';
  headline: string;
  summary: string;
  durationSec: number;
  tagMode?: 'rescue' | 'no_save';
  players: MultiplayerMatchResultPlayer[];
}

export interface MultiplayerSnapshot {
  code: string;
  name: string;
  mode: MultiplayerMode;
  isPrivate: boolean;
  status: RoomStatus;
  hostUid: string;
  maxPlayers: number;
  durationSec: number;
  timeLeft: number;
  tagTargetPlayers?: number;
  tagChaserCount?: number;
  tagMode?: 'rescue' | 'no_save';
  bangkaSubMode?: BangkaSubMode;
  activityEventUnlocked: boolean;
  announcement: string | null;
  players: MultiplayerPlayerState[];
  doors: Array<Pick<DoorEntity, 'id' | 'openAmount' | 'lockedForPlayer'>>;
  coffee: {
    active: boolean;
    x: number;
    y: number;
  };
  tagPowerUps?: Array<{
    id: string;
    kind: 'coffee' | 'mop_stun';
    x: number;
    y: number;
  }>;
  jeoAlert?: {
    targetUid: string;
    x: number;
    y: number;
    ttl: number;
    maxTtl: number;
    label: string;
  } | null;
  pasaPicha?: PasaPichaState;
  doweeDonut?: DoweeDonutState;
  armWrestling?: ArmWrestlingOnlineState;
  bangkaRace?: BangkaRaceOnlineState;
  teamAssignments?: Record<string, 'a' | 'b'>;
  tagRolePreferences?: Record<string, 'auto' | 'hero' | 'taya'>;
}

export interface MultiplayerDeltaPacket {
  code: string;
  timeLeft: number;
  tagMode?: 'rescue' | 'no_save';
  bangkaSubMode?: BangkaSubMode;
  announcement?: string | null;
  activityEventUnlocked?: boolean;
  players?: Array<
    Partial<Omit<MultiplayerPlayerState, 'customAvatar' | 'equippedSkins'>> & { uid: string }
  >;
  removedUids?: string[];
  doors?: Array<Pick<DoorEntity, 'id' | 'openAmount' | 'lockedForPlayer'>>;
  coffee?: {
    active: boolean;
    x: number;
    y: number;
  };
  jeoAlert?: {
    targetUid: string;
    x: number;
    y: number;
    ttl: number;
    maxTtl: number;
    label: string;
  } | null;
  pasaPicha?: PasaPichaState;
  doweeDonut?: DoweeDonutState;
  armWrestling?: ArmWrestlingOnlineState;
  bangkaRace?: BangkaRaceOnlineState;
}

export interface PlayerInputPacket {
  moveX: number;
  moveY: number;
  sprint: boolean;
  seq?: number;
}
