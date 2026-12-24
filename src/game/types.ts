export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'TIME_UP';

export type DifficultyId = 'chill' | 'classic' | 'rush';

export type HugPlayerRole = 'ronnie' | 'jeo';

export type KuyaEventKind = 'brownout' | 'freeze_statues' | 'golden_hour';

export type EmoteKind = 'dance' | 'wave' | 'heart' | 'flex' | 'bonk';

export interface ActiveKuyaEvent {
  kind: KuyaEventKind;
  phase: 'warning' | 'active';
  title: string;
  subtitle: string;
  timer: number;
  maxTimer: number;
  frozenMovingViolated?: boolean;
}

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
  | 'mikee-christmas-yoga'
  | 'robbie-paisley'
  | 'ethan-maroon-jersey'
  | 'calix-pageant-suit'
  | 'nicole-pink-tiedye'
  | 'raheel-boxer'
  | 'cianne-red-ruffle'
  | 'shea-silver-corset'
  | 'ahtisa-muph-sash'
  | 'andrei-converge-9'
  | 'gehlee-pink'
  | 'race-glasses-coffee'
  | 'lorelaine-sleepy'
  | 'primo-jose-rizal'
  | 'primo-el-presidente'
  | 'gehlee-princess'
  | 'gehlee-majorette'
  | 'gehlee-unicorn'
  | 'eugene-george'
  | 'nicole-peppa'
  | 'anthony-ending-fairy'
  | 'daniela-we-dont-want-it'
  | 'ethan-dino'
  | 'calix-dino'
  | 'race-marlboro'
  | 'race-disappointed'
  | 'victoria-josephine-bracken'
  | 'eugene-dolphin'
  | 'eugene-salmon'
  | 'nathan-lapu-lapu'
  | 'lans-uchiha-hyuga'
  | 'andrei-godzilla'
  | 'shea-ako-ang-bagyo'
  | 'raheel-hee-heel'
  | 'mikee-mermaid'
  | 'mikee-lira'
  | 'lans-divine-savior';

export type HairStyle =
  | 'wavy-long'
  | 'gehlee-kpop-buns'
  | 'gehlee-princess-cap'
  | 'gehlee-pink-ribbon'
  | 'gehlee-ball-night'
  | 'gehlee-princess-tiara'
  | 'gehlee-majorette-hat'
  | 'gehlee-unicorn-hood'
  | 'mikee-christmas-yoga'
  | 'pixie-part'
  | 'braid-waves'
  | 'blonde-ponytail'
  | 'straight-long'
  | 'bob'
  | 'high-side-ponytail'
  | 'parted-wavy-long'
  | 'lorelaine-sleepy'
  | 'nathan-headband'
  | 'nathan-papa-geng-geng'
  | 'primo-shaggy'
  | 'primo-rizal-hair'
  | 'primo-presidente-hair'
  | 'race-spiky-fade'
  | 'race-disappointed-hair'
  | 'eugene-wolfcut'
  | 'eugene-george-hood'
  | 'allen-curtain'
  | 'allen-bald'
  | 'anthony-part'
  | 'anthony-fairy-crown'
  | 'daniela-ponytail-glasses'
  | 'robbie-swept'
  | 'ethan-wavy-part'
  | 'ethan-dino-hood'
  | 'calix-parted'
  | 'calix-dino-hood'
  | 'nicole-halfup'
  | 'nicole-peppa-hood'
  | 'raheel-tousled'
  | 'cianne-glam-waves'
  | 'shea-sleek-straight'
  | 'ahtisa-crown-waves'
  | 'andrei-buzz'
  | 'victoria-josephine-hair'
  | 'eugene-dolphin-hood'
  | 'eugene-salmon-hood'
  | 'nathan-lapu-lapu-hair'
  | 'lans-uchiha-hyuga-hair'
  | 'andrei-godzilla-hood'
  | 'shea-ako-ang-bagyo-halo'
  | 'raheel-hee-heel-hair'
  | 'mikee-mermaid-hair'
  | 'mikee-lira-hair'
  | 'lans-divine-savior-hair';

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
  | 'fold_clothes'
  | 'eugene_floor_sleep'
  | 'dance'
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
  hasMop?: boolean; // Holding a mop (stolen from Jeo or equipped from Shop Bag)
  hasOwnMop?: boolean; // True when equipped from purchased Shop House Mop (stays equipped all match)
  shieldCharges?: number; // Absorbs Jeo hits when Shield Charm is equipped from Bag
  mopAttackTimer?: number;
  mopAttackDuration?: number;
  mopAttackAngle?: number;
  emoteKind?: EmoteKind | null;
  emoteTimer?: number;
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
  isFoldingClothes?: boolean;
  isDancing?: boolean;
  isHuggingJeo?: boolean;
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
  mopStolen?: boolean; // true once Ronnie picked up Jeo's dropped mop
  isHuggingGehlee?: boolean;
  sprainTimer?: number;
  stunTimer?: number; // stunned by Ronnie's stolen mop
  knockVx?: number;
  knockVy?: number;
  droppedMopPos?: Vec2 | null;
  emoteKind?: EmoteKind | null;
  emoteTimer?: number;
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
  role?: HugPlayerRole;
  jeoActionCooldown?: number;
  hasStolenMop?: boolean;
  shieldCharges?: number;
  summonSheaCharges?: number;
  sheaDistractTimer?: number;
  mopAttackCooldown?: number;
  canPickUpMop?: boolean;
  kuyaEvent?: ActiveKuyaEvent | null;
  activeEmote?: EmoteKind | null;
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
  | 'tagRescues'
  | 'tagNoSaveWins'
  | 'pasaPichaPlayed'
  | 'pasaPichaWins'
  | 'pasaPichaDeliveries'
  | 'pasaPichaTags'
  | 'donutPlayed'
  | 'donutWins'
  | 'donutCaptures'
  | 'donutKings'
  | 'armWrestlingPlayed'
  | 'armWrestlingWins'
  | 'armWrestlingBossWins'
  | 'armWrestlingBestCombo'
  | 'sagaPlayed'
  | 'sagaWins'
  | 'sagaBestScore'
  | 'sagaStarsEarned'
  | 'roletaSpins'
  | 'roletaGrandPrizes'
  | 'shipVotesCast'
  | 'mpMatchesPlayed'
  | 'mpWins'
  | 'totalStarsEarned'
  | 'summonSheaCount'
  | 'dailyQuestsCompleted';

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
  skinRewardId?: string;
}

export interface AchievementTrack {
  id: string;
  trackTitle: string;
  taskSummary: string;
  statKey: AchievementStatKey;
  accent: string;
  category?: 'hug' | 'tag' | 'pizza' | 'donut' | 'arm' | 'saga' | 'arcade' | 'rank';
  secret?: boolean;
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
  tagRescues: number;
  tagNoSaveWins: number;
  pasaPichaPlayed: number;
  pasaPichaWins: number;
  pasaPichaDeliveries: number;
  pasaPichaTags: number;
  donutPlayed: number;
  donutWins: number;
  donutCaptures: number;
  donutKings: number;
  jeoDefenderPlayed: number;
  jeoDefenderWins: number;
  jeoEasyWins: number;
  jeoMediumWins: number;
  jeoHardWins: number;
  jeoDefenderBonks: number;
  jeoDefenderSaved: number;
  armWrestlingPlayed: number;
  armWrestlingWins: number;
  armWrestlingBossWins: number;
  armWrestlingBestCombo: number;
  sagaPlayed: number;
  sagaWins: number;
  sagaBestScore: number;
  sagaStarsEarned: number;
  sagaMovesLevel?: number;
  sagaTimedLevel?: number;
  bangkaPlayed?: number;
  bangkaWins?: number;
  bangkaBestScore?: number;
  bangkaBestDist?: number;
  roletaSpins: number;
  roletaGrandPrizes: number;
  shipVotesCast: number;
  mpMatchesPlayed: number;
  mpWins: number;
  totalStarsEarned: number;
  summonSheaCount: number;
  dailyQuestsCompleted: number;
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
  role?: HugPlayerRole;
  savedCount?: number;
  kuyaEventsSurvived?: number;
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
  role?: HugPlayerRole;
  savedCount?: number;
  kuyaEventsSurvived?: number;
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

export type SkinRarity = 'legend' | 'limited' | 'epic' | 'special' | 'rare';

export interface HousemateSkin {
  id: string;
  housemateId: string;
  name: string;
  subtitle: string;
  description: string;
  rarity: SkinRarity;
  spinOnly?: boolean;
  price: number;
  accent: string;
  hair: string;
  primary: string;
  stripe: string;
  pants: string;
  outfitAccent: string;
  hairStyle: HairStyle;
  outfitStyle: OutfitStyle;
  achievementTrackId?: string;
  achievementThreshold?: number;
  achievementLabel?: string;
  secret?: boolean;
}

export interface SkinInventory {
  ownedSkinIds: string[];
  equippedByHousemate: Record<string, string>;
}
