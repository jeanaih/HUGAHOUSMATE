export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'TIME_UP';

export type DifficultyId = 'chill' | 'classic' | 'rush';

export type Direction = 'front' | 'back' | 'left' | 'right';

export type OutfitStyle =
  | 'cardigan-jeans'
  | 'gehlee-kpop-idol'
  | 'gehlee-princess-pareh'
  | 'patchwork-halter'
  | 'shirt-tie'
  | 'teal-tunic'
  | 'pink-dress'
  | 'white-jumpsuit'
  | 'tee-khaki'
  | 'gold-coord'
  | 'white-halter-dress'
  | 'pink-tube-dress'
  | 'rams-tee-jeans'
  | 'red-hoodie-cross'
  | 'white-sweatshirt-cross'
  | 'ringer-tee-denim'
  | 'brown-bomber-tee'
  | 'white-tank-pants'
  | 'black-tee-pants'
  | 'black-longsleeve-white-pants'
  | 'nathan-papa-geng-geng'
  | 'gehlee-ball-night'
  | 'mikee-christmas-yoga';

export type HairStyle =
  | 'wavy-long'
  | 'gehlee-kpop-buns'
  | 'gehlee-princess-cap'
  | 'gehlee-ball-night'
  | 'mikee-christmas-yoga'
  | 'pixie-part'
  | 'braid-waves'
  | 'blonde-ponytail'
  | 'straight-long'
  | 'bob'
  | 'high-side-ponytail'
  | 'parted-wavy-long'
  | 'nathan-headband'
  | 'nathan-papa-geng-geng'
  | 'primo-shaggy'
  | 'race-spiky-fade'
  | 'eugene-wolfcut'
  | 'allen-curtain'
  | 'allen-bald'
  | 'anthony-part';

export type HouseActivityKind =
  | 'sauna'
  | 'dining'
  | 'cook'
  | 'wash'
  | 'laundry'
  | 'sofa'
  | 'lounge'
  | 'bed'
  | 'cr1'
  | 'cr2'
  | 'confession'
  | 'activity'
  | 'treadmill'
  | 'dumbbell'
  | 'wander';

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  durationSec: number;
  housemateSpeedMult: number;
  fleeRadius: number;
  coffeeIntervalSec: number;
  jeoSpeedMult: number;
  jeoGuardRadiusMult: number;
  jeoAttackCooldownMult: number;
  threeStarRemaining: number;
  twoStarRemaining: number;
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface WallRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DoorEntity {
  id: string;
  label: string;
  orientation: 'vertical' | 'horizontal';
  x: number;
  y: number;
  w: number;
  h: number;
  hinge: 'top' | 'bottom' | 'left' | 'right';
  swingDir: 1 | -1;
  isDual?: boolean;
  lockedForPlayer: boolean;
  style: 'wood' | 'glass' | 'confession' | 'sauna' | 'bath' | 'activity';
  openAmount: number; // 0..1
  blockedToastCooldown: number;
}

export interface ActivitySpot {
  id: string;
  kind: HouseActivityKind;
  x: number;
  y: number;
  exitX?: number;
  exitY?: number;
  facing: Direction;
  label: string;
  lines: string[];
  obstacleId?: string;
  bedOwnerId?: string;
}

export interface NavNode {
  id: string;
  x: number;
  y: number;
  privateZone?: 'cr1' | 'cr2' | 'confession' | 'activity';
}

export type ObstacleKind =
  | 'yellow-l-sofa'
  | 'blue-loveseat'
  | 'blue-couch-up'
  | 'blue-armchair'
  | 'coffee-table'
  | 'tv-console'
  | 'kitchen-counter'
  | 'kitchen-island'
  | 'fridge'
  | 'dining-table'
  | 'treadmill'
  | 'gym-rack'
  | 'gym-mat'
  | 'lounge-chair'
  | 'outdoor-sofa'
  | 'wood-chair'
  | 'den-l-bench'
  | 'planter-box'
  | 'sauna-bench'
  | 'sauna-heater'
  | 'bed-boy'
  | 'bed-girl'
  | 'wardrobe'
  | 'vanity'
  | 'washer'
  | 'storage-shelf'
  | 'plant';

export interface Obstacle {
  id: string;
  kind: ObstacleKind;
  x: number;
  y: number;
  w: number;
  h: number;
  radius: number;
  rotation?: number;
  walkOver?: boolean;
  hitboxes?: WallRect[];
}

export interface HousemateProfile {
  id: string;
  name: string;
  primary: string;
  stripe: string;
  pants: string;
  hair: string;
  skin: string;
  accent: string;
  hairStyle: HairStyle;
  outfitStyle: OutfitStyle;
  isNpc?: boolean;
  bedId?: string;
  baseSpeed: number;
  fleeSpeed: number;
  jukeStrength: number;
  jukeFreq: number;
  fleeLines: string[];
  idleLines: string[];
  hugLines: string[];
}

export interface SpeechBubble {
  text: string;
  ttl: number;
  maxTtl: number;
  tone: 'neutral' | 'alert' | 'love' | 'boost' | 'danger';
}

export interface PlayerEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  direction: Direction;
  animTime: number;
  isMoving: boolean;
  isRunning: boolean;
  inSauna: boolean;
  onTreadmill: boolean;
  isSeated?: boolean;
  isLying?: boolean;
  inBed?: boolean;
  isSleeping?: boolean;
  isCooking?: boolean;
  isEating?: boolean;
  isWashingDishes?: boolean;
  isDoingLaundry?: boolean;
  isLiftingDumbbell?: boolean;
  stamina: number; // 0..100
  staminaExhausted: boolean;
  hugTimer: number; // active animation countdown
  hugDuration: number; // total duration of current hug anim
  hugTargetId: string | null; // housemate currently embracing
  hugCooldown: number;
  hugWave: number; // 0..1 expanding ring
  hugDirX: number;
  hugDirY: number;
  turboTimer: number; // Cappycinno speed boost
  calmTimer: number; // Pizza: housemates don't flee for 5s
  invisibleTimer: number; // Donut: invisible to Jeo for 5s
  stunTimer: number; // hit by Jeo's mop or punch
  knockVx: number;
  knockVy: number;
  bubble: SpeechBubble | null;
}

export interface HousemateEntity {
  index: number;
  profile: HousemateProfile;
  isNpc: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  direction: Direction;
  dirHoldTimer: number;
  animTime: number;
  isRunning: boolean;
  isScared: boolean;
  hugged: boolean;
  hugOrder: number; // 1..10, 0 if not hugged
  hugPopTimer: number; // active embrace / celebration countdown
  huggingNow: boolean; // currently locked in embrace with Ronnie
  isBothered: boolean; // frowning/bothered after Ronnie moves away post-hug
  hadBeenBothered: boolean; // remembers if Ronnie walked away so return smile looks extra "plastic"
  inHugRange: boolean;
  wanderAngle: number;
  wanderTimer: number;
  jukePhase: number;
  bubbleCooldown: number;
  bubble: SpeechBubble | null;

  // Autonomous house activities (3-5s each)
  activity: HouseActivityKind;
  activityPhase: 'moving' | 'performing';
  activitySpotId: string | null;
  activityTarget: Vec2 | null;
  activityTimer: number; // 3..5s while performing
  isSeated: boolean;
  isLying: boolean;
  inBed: boolean;
  isSleeping: boolean;
  isCooking: boolean;
  isEating: boolean;
  isWashingDishes: boolean;
  isDoingLaundry: boolean;
  needsDishWash: boolean;
  isLiftingDumbbell: boolean;
  onTreadmill: boolean;
  inSauna: boolean;
  inPrivateRoom: 'cr1' | 'cr2' | 'confession' | 'activity' | null;
  steamCooldown: number;
  stuckTimer: number;
  lastProgressX: number;
  lastProgressY: number;
}

export type JeoState = 'MOPPING' | 'GUARDING' | 'WINDUP' | 'STRIKING' | 'COOLDOWN';
export type JeoAttackKind = 'mop' | 'punch';

export interface JeoEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  direction: Direction;
  animTime: number;
  mopPhase: number;
  isSeated: boolean;
  isLying?: boolean;
  inBed?: boolean;
  isSleeping?: boolean;
  onTreadmill?: boolean;
  isLiftingDumbbell?: boolean;
  isCooking?: boolean;
  isEating?: boolean;
  isWashingDishes?: boolean;
  isDoingLaundry?: boolean;
  sitTimer: number;
  duetReplyTimer: number;
  state: JeoState;
  stateTimer: number;
  attackKind: JeoAttackKind;
  attackProgress: number; // 0..1 swing animation
  attackHitDone: boolean;
  attackAngle: number;
  isSprinting: boolean;
  foreverFrowning: boolean;
  stuckTimer: number;
  lastProgressX: number;
  lastProgressY: number;
  wanderAngle: number;
  wanderTimer: number;
  cleanSparkleTimer: number;
  hideMop?: boolean;
  bubbleCooldown: number;
  bubble: SpeechBubble | null;
}

export interface CoffeePickup {
  active: boolean;
  x: number;
  y: number;
  ttl: number;
  bobTime: number;
}

export type PowerUpKind = 'pizza' | 'donut' | 'tumbler' | 'clock';

export interface PowerUpPickup {
  active: boolean;
  kind: PowerUpKind;
  x: number;
  y: number;
  ttl: number;
  bobTime: number;
}

export type ParticleKind =
  | 'heart'
  | 'dust'
  | 'sparkle'
  | 'confetti'
  | 'ring'
  | 'bonk'
  | 'steam'
  | 'bubble';

export interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  rotation: number;
  vRot: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  difficulty: DifficultyId;
  huggedCount: number;
  totalHousemates: number;
  deployedIds: string[];
  huggedIds: string[];
  timeLeft: number;
  durationSec: number;
  stamina: number;
  staminaExhausted: boolean;
  turboActive: boolean;
  calmTimer: number;
  invisibleTimer: number;
  timeFreezeTimer: number;
  stunned: boolean;
  jeoAlert: boolean;
  canHugNow: boolean;
  comboCount: number;
  comboBanner: string | null;
  currentRoom: string;
  roundCoins: number;
  jeoHits: number;
}

export type AchievementStatKey =
  | 'totalHugs'
  | 'gehleeHugs'
  | 'dodgerWins'
  | 'gamesWon'
  | 'comboHugs'
  | 'threeStarWins'
  | 'powerupsCollected'
  | 'tagGamesPlayed'
  | 'tagWins'
  | 'tagTagsMade'
  | 'pasaPichaPlayed'
  | 'pasaPichaWins'
  | 'pasaPichaDeliveries'
  | 'pasaPichaTags'
  | 'donutPlayed'
  | 'donutWins'
  | 'donutCaptures'
  | 'donutKings'
  | 'mpMatchesPlayed'
  | 'mpWins'
  | 'totalStarsEarned';

export interface AchievementTier {
  id: string;
  trackId: string;
  level: number;
  title: string;
  threshold: number;
  coinReward: number;
  description: string;
  accent: string;
  kuyaLine: string;
}

export interface AchievementTrack {
  id: string;
  trackTitle: string;
  taskSummary: string;
  statKey: AchievementStatKey;
  accent: string;
  category?: 'hug' | 'tag' | 'pizza' | 'donut' | 'rank';
  tiers: AchievementTier[];
}

export interface AchievementBadge {
  id: string;
  title: string;
  threshold: number;
  subtitle: string;
  accent: string;
}

export interface CareerStats {
  totalHugs: number;
  gehleeHugs: number;
  gamesPlayed: number;
  gamesWon: number;
  dodgerWins: number;
  threeStarWins: number;
  comboHugs: number;
  powerupsCollected: number;
  tagGamesPlayed: number;
  tagWins: number;
  tagTagsMade: number;
  pasaPichaPlayed: number;
  pasaPichaWins: number;
  pasaPichaDeliveries: number;
  pasaPichaTags: number;
  donutPlayed: number;
  donutWins: number;
  donutCaptures: number;
  donutKings: number;
  mpMatchesPlayed: number;
  mpWins: number;
  totalStarsEarned: number;
  claimedBadgeIds: string[];
}

export interface RoundStatsSummary {
  difficulty: DifficultyId;
  elapsedSec: number | null;
  huggedCount: number;
  gehleeHugged: boolean;
  jeoHits: number;
  stars: number;
  comboHugs: number;
  powerupsCollected: number;
  coinsEarned: number;
}

export interface GameResult {
  won: boolean;
  difficulty: DifficultyId;
  huggedCount: number;
  totalHousemates: number;
  deployedIds: string[];
  huggedIds: string[];
  timeLeft: number;
  elapsedSec: number;
  stars: number;
  maxCombo: number;
  coffeesCollected: number;
  comboHugs: number;
  powerupsCollected: number;
  jeoHits: number;
  hugCoins: number;
  speedBonusCoins: number;
  jeoPenaltyCoins: number;
  netCoins: number;
  isNewBest: boolean;
  bestElapsedSec: number | null;
  newlyUnlockedBadges: AchievementTier[];
}

export interface BestRecord {
  bestElapsedSec: number | null;
  bestHugs: number;
}

export type BestRecordsMap = Record<DifficultyId, BestRecord>;

export interface PlayerProfile {
  name: string;
  coins: number;
}

export interface HousemateSkin {
  id: string;
  housemateId: string;
  name: string;
  subtitle: string;
  description: string;
  price: number;
  accent: string;
  hair: string;
  primary: string;
  stripe: string;
  pants: string;
  outfitAccent: string;
  hairStyle: HairStyle;
  outfitStyle: OutfitStyle;
}

export interface SkinInventory {
  ownedSkinIds: string[];
  equippedByHousemate: Record<string, string>;
}
