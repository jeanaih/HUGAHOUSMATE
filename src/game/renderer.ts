import {
  ACTIVITY_SPOTS,
  applyEquippedSkinToProfile,
  HOUSE_OBSTACLES,
  HOUSEMATE_PROFILES,
  HUG_CATCH_DURATION,
  HUG_RANGE,
  INITIAL_DOORS,
  JEO_GUARD_GEHLEE_RADIUS,
  NPC_PROFILES,
  ROOM_ZONES,
  TREADMILL_ZONE,
  WORLD_HEIGHT,
  WORLD_TOP_OFFSET,
  WORLD_WIDTH,
} from './config';
import {
  createDefaultCustomConfig,
  isCustomCharacterId,
  type CustomCharacterConfig,
} from './customCharacter';
import { drawCustomChibi } from './customCharacterRenderer';
import { SHOP_HOUSEMATE_PROFILES } from './newHousemates';
import type {
  InteractiveSpotPrompt,
  MultiplayerPlayerState,
  MultiplayerSnapshot,
} from './multiplayerTypes';
import type {
  ActiveKuyaEvent,
  CoffeePickup,
  Direction,
  DoorEntity,
  EmoteKind,
  HousemateEntity,
  HousemateProfile,
  JeoEntity,
  Obstacle,
  Particle,
  PlayerEntity,
  PowerUpPickup,
  SpeechBubble,
} from './types';
import { getPrivateZoneAt } from './worldPhysics';

const INK = '#2B1B12';
const ALL_CAST_BASE_MAP = new Map<string, HousemateProfile>(
  [...HOUSEMATE_PROFILES, ...NPC_PROFILES, ...SHOP_HOUSEMATE_PROFILES].map((p) => [p.id, p]),
);

export interface CameraState {
  scale: number;
  offsetX: number;
  offsetY: number;
  isZoomed: boolean;
}

export interface RenderState {
  time: number;
  player: PlayerEntity;
  housemates: HousemateEntity[];
  jeo: JeoEntity;
  doors: DoorEntity[];
  cr1Occupied: boolean;
  cr2Occupied: boolean;
  treadmillRunning: boolean;
  coffee: CoffeePickup;
  rarePickup: PowerUpPickup;
  timeFreezeTimer: number;
  particles: Particle[];
  kuyaEvent?: ActiveKuyaEvent | null;
  shakeX: number;
  shakeY: number;
  camera: CameraState;
  isAttract: boolean;
  isTouch: boolean;
  playerSkinId?: string;
  playerCustomAvatar?: CustomCharacterConfig;
  jeoSkinId?: string;
  revealPrivateZones?: {
    activity?: boolean;
    confession?: boolean;
    cr1?: boolean;
    cr2?: boolean;
  };
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawHeartPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number): void {
  const topCurveHeight = size * 0.32;
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.35);
  ctx.bezierCurveTo(
    cx - size * 0.58,
    cy - size * 0.05,
    cx - size * 0.58,
    cy - size * 0.56 + topCurveHeight * 0.4,
    cx,
    cy - size * 0.22,
  );
  ctx.bezierCurveTo(
    cx + size * 0.58,
    cy - size * 0.56 + topCurveHeight * 0.4,
    cx + size * 0.58,
    cy - size * 0.05,
    cx,
    cy + size * 0.35,
  );
  ctx.closePath();
}

export class HouseRenderer {
  private bgCanvas: HTMLCanvasElement | null = null;
  private darknessCanvas: HTMLCanvasElement | null = null;
  private skinProfileCache = new Map<string, HousemateProfile>();

  private ensureBackground(): HTMLCanvasElement {
    if (this.bgCanvas) return this.bgCanvas;
    const canvas = document.createElement('canvas');
    canvas.width = WORLD_WIDTH;
    canvas.height = WORLD_HEIGHT + WORLD_TOP_OFFSET;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.save();
      ctx.translate(0, WORLD_TOP_OFFSET);
      this.paintStaticHouse(ctx);
      ctx.restore();
    }
    this.bgCanvas = canvas;
    return canvas;
  }

  /** Blit only the visible camera slice of the static house canvas to save mobile GPU bandwidth. */
  private drawVisibleBackground(
    ctx: CanvasRenderingContext2D,
    visMinX: number,
    visMaxX: number,
    visMinY: number,
    visMaxY: number,
  ): void {
    const bg = this.ensureBackground();
    const sx = Math.max(0, Math.floor(visMinX));
    const sy = Math.max(0, Math.floor(visMinY + WORLD_TOP_OFFSET));
    const ex = Math.min(bg.width, Math.ceil(visMaxX));
    const ey = Math.min(bg.height, Math.ceil(visMaxY + WORLD_TOP_OFFSET));
    const sw = ex - sx;
    const sh = ey - sy;
    if (sw <= 0 || sh <= 0) return;
    ctx.drawImage(bg, sx, sy, sw, sh, sx, sy - WORLD_TOP_OFFSET, sw, sh);
  }

  private fillWoodPlanks(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    tones: string[],
    vertical = false,
  ): void {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.fillStyle = tones[0];
    ctx.fillRect(x, y, w, h);

    if (vertical) {
      const plankW = 24;
      for (let col = 0; col * plankW < w; col++) {
        const px = x + col * plankW;
        const offset = (col % 2) * 70;
        for (let py = y - 140 + offset; py < y + h + 20; py += 140) {
          const idx = Math.abs(col * 5 + Math.round(py / 40)) % tones.length;
          ctx.fillStyle = tones[idx];
          ctx.fillRect(px, py, plankW, 140);
          ctx.strokeStyle = 'rgba(43, 27, 18, 0.14)';
          ctx.lineWidth = 1;
          ctx.strokeRect(px, py, plankW, 140);
        }
      }
    } else {
      const plankH = 26;
      for (let row = 0; row * plankH < h; row++) {
        const py = y + row * plankH;
        const offset = (row % 2) * 75;
        for (let px = x - 150 + offset; px < x + w + 20; px += 150) {
          const idx = Math.abs(row * 7 + Math.round(px / 40)) % tones.length;
          ctx.fillStyle = tones[idx];
          ctx.fillRect(px, py, 150, plankH);
          ctx.strokeStyle = 'rgba(43, 27, 18, 0.14)';
          ctx.lineWidth = 1;
          ctx.strokeRect(px, py, 150, plankH);
        }
      }
    }
    ctx.restore();
  }

  private fillTileGrid(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    c1: string,
    c2: string,
    tile = 28,
  ): void {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    for (let r = 0; r * tile < h + tile; r++) {
      for (let c = 0; c * tile < w + tile; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? c1 : c2;
        ctx.fillRect(x + c * tile, y + r * tile, tile, tile);
        ctx.strokeStyle = 'rgba(43, 27, 18, 0.08)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + c * tile, y + r * tile, tile, tile);
      }
    }
    ctx.restore();
  }

  private draw25DWallFacade(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    opts?: {
      topColor?: string;
      botColor?: string;
      baseColor?: string;
      baseH?: number;
      panelStep?: number;
      horizontalPlanks?: boolean;
      tileSize?: number;
    },
  ): void {
    const topColor = opts?.topColor ?? '#F5EBD6';
    const botColor = opts?.botColor ?? '#DFCEA9';
    const baseColor = opts?.baseColor ?? '#C7AF86';
    const baseH = opts?.baseH ?? 6;

    ctx.save();
    const grad = ctx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, topColor);
    grad.addColorStop(1, botColor);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    if (opts?.tileSize) {
      const ts = opts.tileSize;
      ctx.strokeStyle = 'rgba(43, 27, 18, 0.11)';
      ctx.lineWidth = 1;
      for (let tx = x + ts; tx < x + w; tx += ts) {
        ctx.beginPath();
        ctx.moveTo(tx, y);
        ctx.lineTo(tx, y + h - baseH);
        ctx.stroke();
      }
      for (let ty = y + ts; ty < y + h - baseH; ty += ts) {
        ctx.beginPath();
        ctx.moveTo(x, ty);
        ctx.lineTo(x + w, ty);
        ctx.stroke();
      }
    } else if (opts?.horizontalPlanks) {
      ctx.strokeStyle = 'rgba(43, 27, 18, 0.22)';
      ctx.lineWidth = 1.2;
      for (let py = y + 9; py < y + h - baseH; py += 9) {
        ctx.beginPath();
        ctx.moveTo(x, py);
        ctx.lineTo(x + w, py);
        ctx.stroke();
      }
    } else {
      const step = opts?.panelStep ?? 44;
      ctx.strokeStyle = 'rgba(43, 27, 18, 0.1)';
      ctx.lineWidth = 1.2;
      for (let px = x + step; px < x + w - 8; px += step) {
        ctx.beginPath();
        ctx.moveTo(px, y);
        ctx.lineTo(px, y + h - baseH);
        ctx.stroke();
      }
    }

    if (baseH > 0) {
      ctx.fillStyle = baseColor;
      ctx.fillRect(x, y + h - baseH, w, baseH);
      ctx.strokeStyle = 'rgba(43, 27, 18, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y + h - baseH);
      ctx.lineTo(x + w, y + h - baseH);
      ctx.stroke();
    }

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.stroke();
    ctx.restore();
  }

  private paintStaticHouse(ctx: CanvasRenderingContext2D): void {
    // Rich architectural surround extending above y=0 to encompass the Activity Room
    ctx.fillStyle = '#2A1D15';
    ctx.fillRect(0, -WORLD_TOP_OFFSET, WORLD_WIDTH, WORLD_HEIGHT + WORLD_TOP_OFFSET);

    // Subtle architectural grid lines outside the house silhouette
    ctx.strokeStyle = 'rgba(255, 244, 224, 0.04)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx < WORLD_WIDTH; gx += 64) {
      ctx.beginPath();
      ctx.moveTo(gx, -WORLD_TOP_OFFSET);
      ctx.lineTo(gx, WORLD_HEIGHT);
      ctx.stroke();
    }
    const gridStartY = -Math.floor(WORLD_TOP_OFFSET / 64) * 64;
    for (let gy = gridStartY; gy < WORLD_HEIGHT; gy += 64) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(WORLD_WIDTH, gy);
      ctx.stroke();
    }

    // 0. Activity Area Dark Floor (topmost notched chamber, later sealed under opaque mystery dark overlay)
    ctx.fillStyle = '#14151D';
    ctx.fillRect(600, -360, 720, 416);
    ctx.fillRect(530, -230, 70, 280);
    ctx.fillRect(610, 50, 630, 16);

    // 1. Confession Room Floor (top-right, later covered by mystery dark overlay)
    ctx.fillStyle = '#31231B';
    ctx.fillRect(820, 120, 420, 190);
    ctx.fillRect(920, 310, 270, 50);

    // 2. Main Long Wooden Hallway
    this.fillWoodPlanks(
      ctx,
      680,
      120,
      110,
      1374,
      ['#AD7242', '#B77B4A', '#A2683A', '#B27645'],
      true,
    );
    this.fillWoodPlanks(
      ctx,
      790,
      120,
      30,
      86,
      ['#AD7242', '#B77B4A', '#A2683A'],
      false,
    );

    // 3. Storage Room (top-left of hallway, extended beneath divider cap)
    this.fillTileGrid(ctx, 430, 340, 236, 156, '#9E9F9B', '#969793', 32);

    // 4. Boys' Bedroom (navy slate wood + rugs, extended beneath divider cap)
    this.fillWoodPlanks(
      ctx,
      340,
      482,
      326,
      494,
      ['#243242', '#2B3B4E', '#1F2C3B', '#283749'],
      true,
    );
    // Decorative dark blue rugs
    roundRectPath(ctx, 456, 565, 96, 126, 8);
    ctx.fillStyle = '#334861';
    ctx.fill();
    ctx.strokeStyle = '#536D8D';
    ctx.lineWidth = 2;
    ctx.stroke();
    roundRectPath(ctx, 432, 818, 92, 92, 8);
    ctx.fillStyle = '#334861';
    ctx.fill();
    ctx.stroke();
    // 2.5D Armchairs bottom-left of Boys' Bedroom
    for (const ay of [782, 858]) {
      roundRectPath(ctx, 352, ay + 6, 48, 48, 10);
      ctx.fillStyle = '#243447';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      roundRectPath(ctx, 352, ay, 48, 45, 10);
      ctx.fillStyle = '#3A5372';
      ctx.fill();
      ctx.stroke();

      roundRectPath(ctx, 362, ay + 8, 30, 29, 7);
      ctx.fillStyle = '#4B6A91';
      ctx.fill();
      ctx.stroke();
    }

    // 5. Girls' Bedroom (pink floor + rugs + armchairs, extended beneath divider cap)
    this.fillWoodPlanks(
      ctx,
      340,
      964,
      326,
      484,
      ['#F8CFE0', '#F4C2D6', '#FAD8E7', '#F1BBD1'],
      true,
    );
    roundRectPath(ctx, 444, 1030, 124, 72, 10);
    ctx.fillStyle = '#E89AB8';
    ctx.fill();
    ctx.strokeStyle = '#FFF5F9';
    ctx.lineWidth = 2;
    ctx.stroke();
    roundRectPath(ctx, 458, 1205, 92, 134, 10);
    ctx.fillStyle = '#E89AB8';
    ctx.fill();
    ctx.stroke();

    // 6. Bath Rooms, Laundry & Open Bath Archway (warm vertical wood planks aligned to Living Area)
    ctx.save();
    ctx.beginPath();
    ctx.rect(790, 1222, 14, 72);
    ctx.rect(804, 1186, 450, 308);
    ctx.clip();
    this.fillWoodPlanks(
      ctx,
      790,
      1074,
      464,
      420,
      ['#C28652', '#B77B48', '#C98F5B', '#B07442'],
      true,
    );
    ctx.restore();

    // Bath 1 (CR 1): clean cool sky-blue tile floor (no carpets/clutter)
    this.fillTileGrid(ctx, 804, 1312, 150, 156, '#EAF4FA', '#DCEBF4', 24);

    // Bath 2 (CR 2): clean mint-sage tile floor (no carpets/clutter)
    this.fillTileGrid(ctx, 968, 1312, 138, 156, '#ECFDF5', '#D9F5EA', 24);

    // Doorway threshold sills under CR 1 & CR 2 doors
    ctx.save();
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.fillRect(856, 1338, 60, 4);
    ctx.strokeRect(856, 1338, 60, 4);
    ctx.fillRect(1008, 1338, 60, 4);
    ctx.strokeRect(1008, 1338, 60, 4);
    ctx.restore();

    // 7. External Den Lawn & Sauna Cabin (extended beneath 2.5D south wall caps)
    ctx.save();
    ctx.fillStyle = '#689A4F';
    ctx.fillRect(50, 1275, 276, 842);
    // Subtle grass mottling patches
    ctx.fillStyle = '#5D8E45';
    for (let gy = 1485; gy < 2090; gy += 62) {
      ctx.beginPath();
      ctx.ellipse(115 + ((gy * 3) % 150), gy, 32, 18, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Sauna Cedar Cabin Floor (extends under south cedar cap to y=1460)
    this.fillWoodPlanks(
      ctx,
      50,
      1275,
      156,
      185,
      ['#B26E3C', '#A66334', '#BA7744', '#9E5C2F'],
      false,
    );
    ctx.fillStyle = 'rgba(251, 146, 60, 0.16)';
    ctx.fillRect(50, 1275, 156, 185);
    // Sauna doorway threshold step
    ctx.fillStyle = '#B87D4B';
    ctx.fillRect(122, 1448, 58, 22);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(122, 1448, 58, 22);

    // 8. Kitchen & Dining Area + Living Area + Gym Area (extended to y=2036 under bottom cap)
    this.fillWoodPlanks(
      ctx,
      340,
      1434,
      450,
      602,
      ['#C28652', '#B77B48', '#C98F5B', '#B07442'],
      true,
    );
    this.fillWoodPlanks(
      ctx,
      790,
      1494,
      720,
      542,
      ['#C28652', '#B77B48', '#C98F5B', '#B07442'],
      true,
    );

    // Woven welcome mat in front of Elevator wall (resting on wooden floor)
    roundRectPath(ctx, 1340, 1506, 80, 26, 5);
    ctx.fillStyle = '#C9965B';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = '#8F5B32';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(1346, 1511, 68, 16);

    // Living Room woven colorful rug
    roundRectPath(ctx, 886, 1666, 206, 154, 14);
    ctx.fillStyle = '#E6D3B3';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#6495B8';
    ctx.stroke();
    ctx.fillStyle = 'rgba(232, 54, 99, 0.18)';
    ctx.fillRect(910, 1690, 158, 106);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
    ctx.fillRect(938, 1712, 102, 62);

    // Small woven carpet in front of Elevator under the blue couch
    roundRectPath(ctx, 1286, 1682, 154, 108, 12);
    ctx.fillStyle = '#E6D3B3';
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = '#6495B8';
    ctx.stroke();
    ctx.fillStyle = 'rgba(232, 54, 99, 0.15)';
    ctx.fillRect(1302, 1698, 122, 76);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.2)';
    ctx.fillRect(1320, 1712, 86, 48);

    // Doorway floor thresholds for vertical doors
    ctx.save();
    ctx.fillStyle = 'rgba(139, 90, 43, 0.38)';
    ctx.fillRect(806, 126, 14, 72);
    ctx.fillRect(666, 400, 14, 68);
    ctx.fillRect(666, 842, 14, 74);
    ctx.fillRect(666, 1004, 14, 74);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.fillRect(326, 1710, 14, 110);
    ctx.restore();

    // 9. Static Top Exterior 2.5D Facades (nobody can walk north of these exterior walls)
    // Activity Area bottom-left exterior stepped 2.5D wall facades
    this.draw25DWallFacade(ctx, 530, 64, 66, 40, {
      topColor: '#E5D3B3',
      botColor: '#C9B28A',
      baseColor: '#9C8463',
      baseH: 6,
      panelStep: 33,
    });
    this.draw25DWallFacade(ctx, 596, 80, 84, 40, {
      topColor: '#E5D3B3',
      botColor: '#C9B28A',
      baseColor: '#9C8463',
      baseH: 6,
      panelStep: 36,
    });

    // Activity Area bottom-right exterior stepped 2.5D wall facade (right of Confession Room)
    this.draw25DWallFacade(ctx, 1254, 70, 66, 40, {
      topColor: '#E5D3B3',
      botColor: '#C9B28A',
      baseColor: '#9C8463',
      baseH: 6,
      panelStep: 33,
    });

    // Hallway North Wall Jambs flanking the swinging locked "ACTIVITY AREA" door (x:693..777)
    this.draw25DWallFacade(ctx, 680, 80, 13, 40, {
      topColor: '#F5EBD6',
      botColor: '#DFCEA9',
      baseColor: '#C7AF86',
      baseH: 6,
      panelStep: 13,
    });
    this.draw25DWallFacade(ctx, 777, 80, 13, 40, {
      topColor: '#F5EBD6',
      botColor: '#DFCEA9',
      baseColor: '#C7AF86',
      baseH: 6,
      panelStep: 13,
    });
    // Pitch-dark mystery interior void behind door-activity + steel threshold sill
    ctx.fillStyle = '#0F1016';
    ctx.fillRect(693, 80, 84, 40);
    ctx.save();
    ctx.fillStyle = '#94A3B8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.fillRect(693, 117, 84, 4);
    ctx.strokeRect(693, 117, 84, 4);
    ctx.restore();

    // Confession Room Top 2.5D dark acoustic wall aligned level with Hallway
    this.draw25DWallFacade(ctx, 820, 80, 420, 40, {
      topColor: '#35252A',
      botColor: '#21161A',
      baseColor: '#7F1D1D',
      baseH: 5,
      panelStep: 35,
    });
    // Exterior 2.5D south facades under Confession Alcove bottom walls (non-overlapping)
    this.draw25DWallFacade(ctx, 806, 324, 100, 26, { topColor: '#E5D3B3', botColor: '#C9B28A', baseColor: '#9C8463', baseH: 5, panelStep: 42 });
    this.draw25DWallFacade(ctx, 906, 374, 298, 28, { topColor: '#E5D3B3', botColor: '#C9B28A', baseColor: '#9C8463', baseH: 5, panelStep: 48 });
    this.draw25DWallFacade(ctx, 1204, 324, 50, 26, { topColor: '#E5D3B3', botColor: '#C9B28A', baseColor: '#9C8463', baseH: 5, panelStep: 32 });

    // Storage Room Top 2.5D Wall
    this.draw25DWallFacade(ctx, 430, 302, 236, 38, {
      topColor: '#EAE7DF',
      botColor: '#D0CCC2',
      baseColor: '#A8A49B',
      baseH: 6,
      panelStep: 48,
    });

    // Bath & Laundry Top 2.5D Wall
    this.draw25DWallFacade(ctx, 804, 1148, 450, 38, {
      topColor: '#F5EFE4',
      botColor: '#DFD4C0',
      baseColor: '#C7AF86',
      baseH: 6,
      panelStep: 56,
    });

    // Sauna & External Den Top 2.5D Wall
    this.draw25DWallFacade(ctx, 50, 1237, 156, 38, {
      topColor: '#C9804D',
      botColor: '#9E5A2E',
      baseColor: '#7C421E',
      baseH: 5,
      horizontalPlanks: true,
    });
    this.draw25DWallFacade(ctx, 220, 1237, 106, 38, {
      topColor: '#F5EBD6',
      botColor: '#DFCEA9',
      baseColor: '#C7AF86',
      baseH: 6,
      panelStep: 36,
    });

    // 10. Unified Seamless Static Wall Caps (2-pass outline + fill eliminates ALL corner & T-junction seams)
    const STATIC_WALL_CAPS: Array<{ x: number; y: number; w: number; h: number }> = [
      // Activity Area Blueprint Perimeter Caps
      { x: 586, y: -374, w: 748, h: 14 }, // Activity top cap
      { x: 586, y: -374, w: 14, h: 144 }, // Activity top-left recessed corner drop
      { x: 516, y: -244, w: 84, h: 14 }, // Activity top-left step horizontal
      { x: 516, y: -244, w: 14, h: 308 }, // Activity main left cap
      { x: 516, y: 50, w: 94, h: 14 }, // Activity bottom-left notch horizontal
      { x: 596, y: 50, w: 14, h: 30 }, // Activity bottom-left notch vertical into y=66..80
      { x: 1320, y: -374, w: 14, h: 444 }, // Activity main right cap
      { x: 1240, y: 56, w: 94, h: 14 }, // Activity bottom-right notch horizontal
      { x: 1240, y: 56, w: 14, h: 24 }, // Activity bottom-right notch vertical into Confession cap

      // Shared Activity / Confession & Hallway cap (open doorway gap at x:693..777 for door-activity)
      { x: 596, y: 66, w: 97, h: 14 }, // Left of Activity door
      { x: 777, y: 66, w: 477, h: 14 }, // Right of Activity door across Confession top
      { x: 666, y: 66, w: 14, h: 334 }, // Hallway left down to Storage door
      { x: 806, y: 66, w: 14, h: 60 }, // Above Confession door
      { x: 790, y: 206, w: 30, h: 118 }, // Unified Hallway/Confession bridge below door
      { x: 790, y: 206, w: 14, h: 1016 }, // Hallway right down to Bath archway
      { x: 790, y: 1304, w: 14, h: 144 }, // Hallway right / CR 1 left down to Baths south cap
      { x: 1240, y: 66, w: 14, h: 258 }, // Confession right
      { x: 806, y: 310, w: 114, h: 14 }, // Confession alcove left
      { x: 906, y: 310, w: 14, h: 64 },
      { x: 906, y: 360, w: 298, h: 14 }, // Confession alcove center
      { x: 1190, y: 310, w: 14, h: 64 },
      { x: 1190, y: 310, w: 64, h: 14 }, // Confession alcove right

      // Storage, Boys' & Girls' vertical walls
      { x: 416, y: 288, w: 264, h: 14 }, // Storage top
      { x: 416, y: 288, w: 14, h: 194 }, // Storage left
      { x: 326, y: 468, w: 14, h: 966 }, // Boys' & Girls' left
      { x: 666, y: 468, w: 14, h: 374 }, // Boys' right above door
      { x: 666, y: 916, w: 14, h: 88 }, // Between Boys' & Girls' doors
      { x: 666, y: 1078, w: 14, h: 356 }, // Girls' right below door

      // External Den & Sauna vertical + top caps
      { x: 36, y: 1223, w: 304, h: 14 }, // Sauna & Den top
      { x: 36, y: 1223, w: 14, h: 881 }, // Den outer left
      { x: 206, y: 1223, w: 14, h: 225 }, // Sauna right divider
      { x: 326, y: 1223, w: 14, h: 487 }, // Den / Kitchen wall above patio door
      { x: 326, y: 1820, w: 14, h: 284 }, // Den / Dining wall below patio door

      // Bath, Laundry & Gym vertical + top caps
      { x: 790, y: 1134, w: 478, h: 14 }, // Bath & Laundry top
      { x: 790, y: 1134, w: 14, h: 88 }, // Above Bath archway
      { x: 1254, y: 1134, w: 14, h: 314 }, // Laundry right down to Elevator cap
      { x: 954, y: 1304, w: 14, h: 144 }, // CR divider
      { x: 1106, y: 1304, w: 14, h: 144 }, // CR 2 right
      { x: 1510, y: 1434, w: 14, h: 600 }, // Gym / Elevator outer right
    ];

    // Pass 1: Soft drop shadows behind static walls
    ctx.fillStyle = 'rgba(28, 18, 12, 0.22)';
    for (const c of STATIC_WALL_CAPS) {
      ctx.fillRect(c.x + 3, c.y + 4, c.w, c.h);
    }
    // Pass 2: Expanded INK border around union of all static caps
    ctx.fillStyle = INK;
    const pad = 2.4;
    for (const c of STATIC_WALL_CAPS) {
      ctx.fillRect(c.x - pad, c.y - pad, c.w + pad * 2, c.h + pad * 2);
    }
    // Pass 3: Clean continuous warm plaster fill across all caps & junctions
    ctx.fillStyle = '#E8D6B5';
    for (const c of STATIC_WALL_CAPS) {
      ctx.fillRect(c.x, c.y, c.w, c.h);
    }

    // Blueprint Architectural Locked Door Accents on Activity Area Perimeter
    // (1) Double exterior exit door embedded on lower-left Activity Area wall
    ctx.save();
    roundRectPath(ctx, 517.5, -108, 11, 82, 2);
    ctx.fillStyle = '#2563EB';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(518, -67);
    ctx.lineTo(528, -67);
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(523, -74, 2.2, 0, Math.PI * 2);
    ctx.arc(523, -60, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // (2) Locked interior divider door between Activity Area & Confession Room top-right
    roundRectPath(ctx, 1142, 67.5, 62, 11, 2);
    ctx.fillStyle = '#475569';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(1194, 73, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = '#EF4444';
    ctx.fill();
    ctx.restore();

    // Subtle threshold trim at open doorways
    ctx.fillStyle = 'rgba(255, 248, 230, 0.16)';
    ctx.fillRect(682, 1488, 106, 12);
    ctx.fillRect(786, 1496, 8, 520);
  }

  public render(ctx: CanvasRenderingContext2D, viewW: number, viewH: number, state: RenderState): void {
    ctx.fillStyle = '#241811';
    ctx.fillRect(0, 0, viewW, viewH);

    const { camera, shakeX, shakeY } = state;
    const cullMargin = 190;
    const invScale = 1 / Math.max(0.25, camera.scale);
    const visMinX = (0 - (camera.offsetX + shakeX)) * invScale - cullMargin;
    const visMaxX = (viewW - (camera.offsetX + shakeX)) * invScale + cullMargin;
    const visMinY = (0 - (camera.offsetY + shakeY)) * invScale - cullMargin;
    const visMaxY = (viewH - (camera.offsetY + shakeY)) * invScale + cullMargin;

    ctx.save();
    ctx.translate(camera.offsetX + shakeX, camera.offsetY + shakeY);
    ctx.scale(camera.scale, camera.scale);

    // 1. Static cached blueprint house floor & walls (clipped to visible camera rect)
    this.drawVisibleBackground(ctx, visMinX, visMaxX, visMinY, visMaxY);

    // 2. Ground rings & telegraphs
    this.drawGroundIndicators(ctx, state);

    // 3. Y-sorted entities (furniture, coffee pickup, Ronnie, housemates, Jeo)
    type DrawItem = { sortY: number; draw: () => void };
    const items: DrawItem[] = [];

    for (const obs of HOUSE_OBSTACLES) {
      if (
        obs.x + obs.w < visMinX ||
        obs.x > visMaxX ||
        obs.y + obs.h < visMinY ||
        obs.y > visMaxY
      ) {
        continue;
      }
      const isBed = obs.kind === 'bed-boy' || obs.kind === 'bed-girl';
      items.push({
        sortY: obs.walkOver
          ? obs.y - 50
          : isBed
            ? obs.y + 4
            : obs.kind === 'lounge-chair' || obs.kind === 'den-l-bench' || obs.kind === 'wood-chair'
              ? obs.y + 12
              : obs.kind === 'yellow-l-sofa' ||
                  obs.kind === 'blue-loveseat' ||
                  obs.kind === 'blue-armchair' ||
                  obs.kind === 'blue-couch-up' ||
                  obs.kind === 'outdoor-sofa'
                ? obs.y + 16
                : obs.kind === 'dining-table'
                  ? obs.y + obs.h * 0.5
                  : obs.y + obs.h,
        draw: () => this.drawObstacle(ctx, obs, state),
      });
      if (isBed) {
        const occupant = state.housemates.find(
          (hm) =>
            hm.inBed &&
            (hm.profile.bedId === obs.id ||
              (Math.abs(hm.x - (obs.x + obs.w / 2)) < 24 &&
                Math.abs(hm.y - (obs.y + obs.h / 2)) < 24)),
        );
        if (occupant) {
          items.push({
            sortY: obs.y + obs.h + 12,
            draw: () => this.drawBedBlanketOverlay(ctx, obs, occupant, state.time, state.isAttract),
          });
        }
      }
      if (obs.kind === 'blue-couch-up') {
        items.push({
          sortY: obs.y + obs.h,
          draw: () => this.drawBlueCouchBackrest(ctx, obs),
        });
      }
    }

    // Y-sorted 2.5D horizontal walls, bathroom wall fixtures, private room dark floors & 2.5D doors
    this.push25DWallsAndDoorsToSortItems(ctx, state, items);

    if (
      state.coffee.active &&
      state.coffee.x >= visMinX &&
      state.coffee.x <= visMaxX &&
      state.coffee.y >= visMinY &&
      state.coffee.y <= visMaxY
    ) {
      items.push({
        sortY: state.coffee.y + 8,
        draw: () => this.drawCoffeePickup(ctx, state.coffee, state.time),
      });
    }

    if (
      state.rarePickup.active &&
      state.rarePickup.x >= visMinX &&
      state.rarePickup.x <= visMaxX &&
      state.rarePickup.y >= visMinY &&
      state.rarePickup.y <= visMaxY
    ) {
      items.push({
        sortY: state.rarePickup.y + 8,
        draw: () => this.drawRarePickup(ctx, state.rarePickup, state.time),
      });
    }

    for (const hm of state.housemates) {
      if (hm.x < visMinX || hm.x > visMaxX || hm.y < visMinY || hm.y > visMaxY) {
        continue;
      }
      // Hide characters inside closed dark Confession / Activity Area / occupied CR stalls so heads never peek above walls
      if (
        hm.inPrivateRoom === 'confession' ||
        hm.inPrivateRoom === 'activity' ||
        (hm.inPrivateRoom === 'cr1' && state.cr1Occupied) ||
        (hm.inPrivateRoom === 'cr2' && state.cr2Occupied)
      ) {
        continue;
      }
      items.push({
        sortY: hm.y,
        draw: () => this.drawHousemate(ctx, hm, state.time, state.isAttract),
      });
      if (hm.isFoldingClothes) {
        items.push({
          sortY: hm.y - 2,
          draw: () => this.drawBoysBedroomClothesBack(ctx, hm.x, hm.y, state.time),
        });
        items.push({
          sortY: hm.y + 4,
          draw: () => this.drawBoysBedroomClothesFront(ctx, hm.x, hm.y, state.time),
        });
      }
    }

    if (state.jeo.droppedMopPos) {
      const dm = state.jeo.droppedMopPos;
      if (dm.x >= visMinX && dm.x <= visMaxX && dm.y >= visMinY && dm.y <= visMaxY) {
        const canSteal =
          !state.isAttract &&
          !state.player.hasMop &&
          (Boolean(state.jeo.isHuggingGehlee && !state.jeo.mopStolen) || Boolean(state.jeo.mopStolen));
        const nearSteal =
          canSteal && Math.hypot(state.player.x - dm.x, state.player.y - dm.y) <= 78;
        const promptText = state.jeo.mopStolen ? 'PICK UP MOP [E]' : 'STEAL MOP [E]';
        items.push({
          sortY: dm.y - 1,
          draw: () => this.drawDroppedMop(ctx, dm.x, dm.y, canSteal, state.time, nearSteal, promptText),
        });
      }
    }

    if (
      state.jeo.x >= visMinX &&
      state.jeo.x <= visMaxX &&
      state.jeo.y >= visMinY &&
      state.jeo.y <= visMaxY
    ) {
      items.push({
        sortY: state.jeo.y,
        draw: () => this.drawJeo(ctx, state.jeo, state.time, state.isAttract, state.jeoSkinId),
      });
    }

    items.push({
      sortY: state.player.y,
      draw: () => {
        if (state.playerCustomAvatar) {
          drawCustomChibi(
            ctx,
            state.playerCustomAvatar,
            {
              x: state.player.x,
              y: state.player.y,
              direction: state.player.direction,
              animTime: state.player.animTime,
              isMoving: state.player.isMoving,
              isRunning: state.player.isRunning,
              isSeated: state.player.isSeated,
              isLying: state.player.isLying,
              inBed: state.player.inBed,
              isSleeping: state.player.isSleeping,
              onTreadmill: state.player.onTreadmill,
              isLiftingDumbbell: state.player.isLiftingDumbbell,
              isCooking: state.player.isCooking,
              isEating: state.player.isEating,
              isWashingDishes: state.player.isWashingDishes,
              isDoingLaundry: state.player.isDoingLaundry,
              hugTimer: state.player.hugTimer,
              hugDuration: state.player.hugDuration,
              hasMop: state.player.hasMop,
              mopAttackTimer: state.player.mopAttackTimer,
              mopAttackDuration: state.player.mopAttackDuration,
              mopAttackAngle: state.player.mopAttackAngle,
            },
            state.time,
          );
        } else {
          this.drawPlayer(ctx, state.player, state.time, state.playerSkinId);
        }
      },
    });

    items.sort((a, b) => a.sortY - b.sortY);
    for (const item of items) {
      item.draw();
    }

    // 4. Particles (hearts, dust, sparkles, confetti, bonk, steam) — culled to viewport
    this.drawParticles(ctx, state.particles, visMinX, visMaxX, visMinY, visMaxY);

    // 5. Speech bubbles & in-range HUG prompts (hide bubbles for off-screen / dark-room housemates)
    if (!state.isAttract) {
      for (const hm of state.housemates) {
        if (hm.inPrivateRoom !== null) continue;
        if (hm.x < visMinX || hm.x > visMaxX || hm.y < visMinY || hm.y > visMaxY) continue;
        if (hm.inHugRange && !hm.hugged) {
          this.drawHugPrompt(ctx, hm.x, hm.y - 78, state.time, state.isTouch);
        } else if (hm.bubble) {
          this.drawSpeechBubble(ctx, hm.x, hm.y - 76, hm.bubble);
        }
      }
      if (
        state.jeo.bubble &&
        state.jeo.x >= visMinX &&
        state.jeo.x <= visMaxX &&
        state.jeo.y >= visMinY &&
        state.jeo.y <= visMaxY
      ) {
        this.drawSpeechBubble(ctx, state.jeo.x, state.jeo.y - 82, state.jeo.bubble);
      }
      if (state.player.bubble) {
        this.drawSpeechBubble(ctx, state.player.x, state.player.y - 80, state.player.bubble);
      }
      if ((state.player.emoteTimer ?? 0) > 0 && state.player.emoteKind) {
        this.drawEmoteBadge(ctx, state.player.x, state.player.y - 98, state.player.emoteKind, state.time);
      }
      if (
        (state.jeo.emoteTimer ?? 0) > 0 &&
        state.jeo.emoteKind &&
        state.jeo.x >= visMinX &&
        state.jeo.x <= visMaxX &&
        state.jeo.y >= visMinY &&
        state.jeo.y <= visMaxY
      ) {
        this.drawEmoteBadge(ctx, state.jeo.x, state.jeo.y - 98, state.jeo.emoteKind, state.time);
      }
    }

    ctx.restore();

    // 5b. Kuya Surprise Events (Brownout Flashlight Mask, Freeze Statues Border, Golden Hour Glow)
    if (!state.isAttract && state.kuyaEvent) {
      this.drawKuyaEventOverlay(ctx, viewW, viewH, state);
    }

    // 6. Off-screen directional arrows
    if (!state.isAttract) {
      this.drawOffscreenIndicators(ctx, viewW, viewH, state);
    }
  }

  private drawEmoteBadge(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    kind: EmoteKind,
    time: number,
  ): void {
    const emojiMap: Record<EmoteKind, string> = {
      dance: '💃',
      wave: '👋',
      heart: '💖',
      flex: '💪',
      bonk: '😜',
    };
    const bgMap: Record<EmoteKind, string> = {
      dance: '#FCE7F3',
      wave: '#FEF3C7',
      heart: '#FFE4E6',
      flex: '#DCFCE7',
      bonk: '#FFEDD5',
    };
    const bob = Math.sin(time * 9) * 4;
    const scale = kind === 'dance' ? 1 + Math.sin(time * 12) * 0.08 : 1;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fillStyle = bgMap[kind];
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.font = '18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emojiMap[kind], 0, 1);
    ctx.restore();
  }

  private drawFrozenCrystal(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    time: number,
    cracks = 0,
  ): void {
    const shimmer = 0.72 + Math.sin(time * 5 + x * 0.05) * 0.12;
    ctx.save();
    ctx.translate(x, y - 24);
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(24, -18);
    ctx.lineTo(26, 22);
    ctx.lineTo(0, 30);
    ctx.lineTo(-26, 22);
    ctx.lineTo(-24, -18);
    ctx.closePath();
    ctx.fillStyle = `rgba(125, 211, 252, ${shimmer * 0.44})`;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = cracks >= 2 ? '#BAE6FD' : '#38BDF8';
    ctx.stroke();

    // Inner ice facets
    ctx.beginPath();
    ctx.moveTo(-14, -16);
    ctx.lineTo(0, -28);
    ctx.lineTo(14, -10);
    ctx.moveTo(-16, 12);
    ctx.lineTo(-4, -4);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Progressive jagged ice crack lines (1/3 and 2/3)
    if (cracks >= 1) {
      ctx.beginPath();
      ctx.moveTo(-18, -14);
      ctx.lineTo(-6, -4);
      ctx.lineTo(-10, 6);
      ctx.lineTo(2, 16);
      ctx.strokeStyle = '#0C4A6E';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
    if (cracks >= 2) {
      ctx.beginPath();
      ctx.moveTo(18, -12);
      ctx.lineTo(5, -2);
      ctx.lineTo(11, 9);
      ctx.lineTo(-2, 22);
      ctx.moveTo(-6, -4);
      ctx.lineTo(8, -18);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    if (cracks > 0 && cracks < 3) {
      ctx.font = '900 10px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#0C4A6E';
      ctx.fillText(`${cracks}/3`, 0, -40);
    }
    ctx.restore();
  }

  private drawTagPowerUp(
    ctx: CanvasRenderingContext2D,
    kind: 'coffee' | 'mop_stun',
    x: number,
    y: number,
    time: number,
  ): void {
    if (kind === 'coffee') {
      this.drawCoffeePickup(ctx, { active: true, x, y, ttl: 10, bobTime: time }, time);
      return;
    }
    const bob = Math.sin(time * 4.5) * 4;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 18, 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
    ctx.fill();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.translate(x, y - 10 + bob);
    ctx.rotate(-0.45 + Math.sin(time * 3) * 0.08);
    // Mop stick
    ctx.fillStyle = '#B45309';
    roundRectPath(ctx, -2.5, -20, 5, 32, 2);
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    // Mop head
    roundRectPath(ctx, -12, 9, 24, 9, 4);
    ctx.fillStyle = '#FEF3C7';
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawKuyaEventOverlay(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    state: RenderState,
  ): void {
    const ev = state.kuyaEvent;
    if (!ev) return;

    if (ev.kind === 'brownout') {
      if (!this.darknessCanvas) {
        this.darknessCanvas = document.createElement('canvas');
      }
      const w = Math.max(1, Math.floor(viewW));
      const h = Math.max(1, Math.floor(viewH));
      if (this.darknessCanvas.width !== w || this.darknessCanvas.height !== h) {
        this.darknessCanvas.width = w;
        this.darknessCanvas.height = h;
      }
      const dctx = this.darknessCanvas.getContext('2d');
      if (dctx) {
        const focus =
          state.player.bubble?.text?.includes('Protect') ? state.jeo : state.player;
        const px = focus.x * state.camera.scale + state.camera.offsetX;
        const py = (focus.y - 18) * state.camera.scale + state.camera.offsetY;
        const radius = Math.max(145, 225 * state.camera.scale);

        dctx.globalCompositeOperation = 'source-over';
        dctx.clearRect(0, 0, w, h);
        dctx.fillStyle = 'rgba(10, 8, 18, 0.86)';
        dctx.fillRect(0, 0, w, h);

        dctx.globalCompositeOperation = 'destination-out';
        const grad = dctx.createRadialGradient(px, py, radius * 0.22, px, py, radius);
        grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
        grad.addColorStop(0.65, 'rgba(0, 0, 0, 0.82)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        dctx.fillStyle = grad;
        dctx.beginPath();
        dctx.arc(px, py, radius, 0, Math.PI * 2);
        dctx.fill();

        // Directional flashlight beam cone
        let ang = Math.PI / 2;
        if (focus.direction === 'left') ang = Math.PI;
        else if (focus.direction === 'right') ang = 0;
        else if (focus.direction === 'back') ang = -Math.PI / 2;
        const coneLen = radius * 1.45;
        const coneGrad = dctx.createRadialGradient(px, py, 12, px, py, coneLen);
        coneGrad.addColorStop(0, 'rgba(0, 0, 0, 0.92)');
        coneGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        dctx.fillStyle = coneGrad;
        dctx.beginPath();
        dctx.moveTo(px, py);
        dctx.arc(px, py, coneLen, ang - 0.44, ang + 0.44);
        dctx.closePath();
        dctx.fill();

        ctx.drawImage(this.darknessCanvas, 0, 0);
      }
      return;
    }

    if (ev.kind === 'freeze_statues') {
      ctx.save();
      const pulse = 0.22 + Math.sin(state.time * 10) * 0.08;
      ctx.strokeStyle =
        ev.phase === 'warning'
          ? `rgba(245, 158, 11, ${pulse + 0.25})`
          : `rgba(56, 189, 248, ${pulse + 0.35})`;
      ctx.lineWidth = ev.phase === 'warning' ? 12 : 16;
      ctx.strokeRect(6, 6, viewW - 12, viewH - 12);
      ctx.restore();
      return;
    }

    if (ev.kind === 'golden_hour') {
      ctx.save();
      ctx.fillStyle = 'rgba(251, 191, 36, 0.11)';
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, viewW - 10, viewH - 10);
      ctx.restore();
    }
  }

  private drawSeamlessHorizontalCap(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    leftMode: 'seamless' | 'jamb' | 'outer',
    rightMode: 'seamless' | 'jamb' | 'outer',
  ): void {
    const extL = leftMode === 'seamless' ? 2.6 : 0;
    const extR = rightMode === 'seamless' ? 2.6 : 0;
    ctx.save();
    ctx.fillStyle = '#E8D6B5';
    ctx.fillRect(x - extL, y, w + extL + extR, h);

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    if (leftMode === 'jamb' || leftMode === 'outer') {
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + h);
    }
    if (rightMode === 'jamb' || rightMode === 'outer') {
      ctx.moveTo(x + w, y);
      ctx.lineTo(x + w, y + h);
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawBathroomFixturesOnWall(
    ctx: CanvasRenderingContext2D,
    which: 'cr1' | 'cr2',
  ): void {
    ctx.save();
    const toiletX = which === 'cr1' ? 814 : 1073;
    const vanityX = which === 'cr1' ? 918 : 971;
    const wallY = 1312;

    // Toilet (flush against 2.5D tiled north wall)
    roundRectPath(ctx, toiletX, wallY + 14, 28, 11, 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    roundRectPath(ctx, toiletX + 3, wallY + 23, 22, 23, 9);
    ctx.fill();
    ctx.stroke();

    // Wall-mounted Framed Mirror directly above vanity on 2.5D tiled wall
    roundRectPath(ctx, vanityX + 2, wallY + 4, 30, 17, 3);
    ctx.fillStyle = '#94A3B8';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = INK;
    ctx.stroke();
    roundRectPath(ctx, vanityX + 4.5, wallY + 6.2, 25, 12.5, 2);
    const mirGrad = ctx.createLinearGradient(vanityX + 4.5, wallY + 6.2, vanityX + 29.5, wallY + 18.7);
    mirGrad.addColorStop(0, '#E0F2FE');
    mirGrad.addColorStop(1, '#BAE6FD');
    ctx.fillStyle = mirGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(vanityX + 8, wallY + 17);
    ctx.lineTo(vanityX + 16, wallY + 7.5);
    ctx.moveTo(vanityX + 15, wallY + 17);
    ctx.lineTo(vanityX + 20, wallY + 10.5);
    ctx.stroke();

    // Vanity 2.5D cabinet + ceramic basin
    const sy = wallY + 24;
    roundRectPath(ctx, vanityX, sy, 34, 28, 5);
    ctx.fillStyle = '#CBD5E1';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(vanityX + 2, sy + 20, 30, 7);
    ctx.strokeRect(vanityX + 2, sy + 20, 30, 7);
    roundRectPath(ctx, vanityX + 5, sy + 3, 24, 15, 5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Wall-mounted chrome faucet over basin
    roundRectPath(ctx, vanityX + 10.5, wallY + 21, 13, 4.5, 2);
    ctx.fillStyle = '#E2E8F0';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = '#64748B';
    ctx.fillRect(vanityX + 15.5, wallY + 23.5, 3.5, 7);
    ctx.strokeRect(vanityX + 15.5, wallY + 23.5, 3.5, 7);

    ctx.restore();
  }

  private push25DWallsAndDoorsToSortItems(
    ctx: CanvasRenderingContext2D,
    state: RenderState,
    items: Array<{ sortY: number; draw: () => void }>,
  ): void {
    // Activity Area mystery dark overlay (stays dark unless Tambay reveals interior when unlocked & entered)
    if (state.revealPrivateZones?.activity) {
      items.push({
        sortY: -360,
        draw: () => {
          ctx.save();
          this.fillWoodPlanks(ctx, 600, -360, 720, 416, ['#B27948', '#A66F40', '#BC8351'], true);
          this.fillWoodPlanks(ctx, 530, -230, 70, 280, ['#B27948', '#A66F40', '#BC8351'], true);
          this.fillWoodPlanks(ctx, 610, 50, 630, 16, ['#B27948', '#A66F40', '#BC8351'], true);
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
          ctx.lineWidth = 3;
          ctx.strokeRect(610, -290, 650, 310);
          ctx.font = '800 18px Fredoka, Nunito, sans-serif';
          ctx.fillStyle = 'rgba(255, 249, 238, 0.45)';
          ctx.textAlign = 'center';
          ctx.fillText('PBB ACTIVITY ARENA', 935, -148);
          ctx.restore();
        },
      });
    } else {
      items.push({
        sortY: 65,
        draw: () => {
          ctx.save();
          ctx.fillStyle = '#0F1016';
          ctx.fillRect(600, -360, 720, 416);
          ctx.fillRect(530, -230, 70, 280);
          ctx.fillRect(610, 50, 630, 16);

          // Subtle dark-mode PBB Activity emblem in center
          const ax = 935;
          const ay = -148;
          ctx.beginPath();
          ctx.ellipse(ax, ay, 56, 30, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(37, 99, 235, 0.14)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(96, 165, 250, 0.34)';
          ctx.lineWidth = 2.4;
          ctx.stroke();

          ctx.font = '800 11px Fredoka, Nunito, sans-serif';
          ctx.fillStyle = 'rgba(147, 197, 253, 0.42)';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('ACTIVITY AREA', ax, ay);
          ctx.restore();
        },
      });
    }

    // Confession Room mystery dark overlay (revealed in Tambay Mode when unlocked & inside!)
    if (state.revealPrivateZones?.confession) {
      items.push({
        sortY: 118,
        draw: () => {
          const conf = ROOM_ZONES.confession;
          const alc = ROOM_ZONES.confessionAlcove;
          ctx.save();
          ctx.fillStyle = '#4A1F24';
          ctx.fillRect(conf.x, 120, conf.w, conf.y + conf.h - 120);
          ctx.fillRect(alc.x, alc.y, alc.w, alc.h);
          // Red Confession Chair silhouette
          roundRectPath(ctx, conf.x + conf.w / 2 - 44, 152, 88, 52, 14);
          ctx.fillStyle = '#DC2626';
          ctx.fill();
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = INK;
          ctx.stroke();
          roundRectPath(ctx, conf.x + conf.w / 2 - 34, 164, 68, 30, 10);
          ctx.fillStyle = '#EF4444';
          ctx.fill();
          ctx.font = '800 11px Fredoka, Nunito, sans-serif';
          ctx.fillStyle = '#FDE68A';
          ctx.textAlign = 'center';
          ctx.fillText('CONFESSION ROOM', conf.x + conf.w / 2, 232);
          ctx.restore();
        },
      });
    } else {
      items.push({
        sortY: 309,
        draw: () => {
          const conf = ROOM_ZONES.confession;
          const alc = ROOM_ZONES.confessionAlcove;
          ctx.save();
          ctx.fillStyle = '#0F1016';
          ctx.fillRect(conf.x, 80, conf.w, conf.y + conf.h - 80);
          ctx.fillRect(alc.x, alc.y, alc.w, alc.h);

          const ex = conf.x + conf.w / 2;
          const ey = 200;
          ctx.beginPath();
          ctx.ellipse(ex, ey, 42, 22, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(232, 54, 99, 0.16)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.48)';
          ctx.lineWidth = 2.4;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(ex, ey, 11, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(253, 224, 71, 0.45)';
          ctx.fill();
          ctx.restore();
        },
      });
    }

    // Storage / Boys' 2.5D Divider Wall (sortY = 510)
    items.push({
      sortY: 510,
      draw: () => {
        this.draw25DWallFacade(ctx, 340, 482, 326, 28, {
          topColor: '#EAE3D5',
          botColor: '#D4CBB8',
          baseColor: '#475569',
          baseH: 5,
          panelStep: 54,
        });
        ctx.save();
        ctx.fillStyle = '#E8D6B5';
        ctx.fillRect(337.4, 468, 331.2, 14);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        // Skip 416..430 on top edge where Storage left vertical wall meets cleanly
        ctx.moveTo(340, 468);
        ctx.lineTo(416, 468);
        ctx.moveTo(430, 468);
        ctx.lineTo(666, 468);
        ctx.moveTo(340, 482);
        ctx.lineTo(666, 482);
        ctx.stroke();
        ctx.restore();
      },
    });

    // Boys' / Girls' 2.5D Divider Wall (sortY = 990)
    items.push({
      sortY: 990,
      draw: () => {
        this.draw25DWallFacade(ctx, 340, 964, 326, 26, {
          topColor: '#FDF2F6',
          botColor: '#F1D4E0',
          baseColor: '#F472B6',
          baseH: 5,
          panelStep: 54,
        });
        this.drawSeamlessHorizontalCap(ctx, 340, 950, 326, 14, 'seamless', 'seamless');
      },
    });

    // CR 1 & CR 2 North 2.5D Tiled Wall Segments (open doorways at 856..916 & 1008..1068) + Wall Fixtures (sortY = 1342)
    items.push({
      sortY: 1342,
      draw: () => {
        // CR 1 north tiled segments
        this.draw25DWallFacade(ctx, 804, 1312, 52, 30, {
          topColor: '#F6FBFE',
          botColor: '#DFEEF7',
          baseColor: '#BFD7E6',
          baseH: 4,
          tileSize: 15,
        });
        this.draw25DWallFacade(ctx, 916, 1312, 38, 30, {
          topColor: '#F6FBFE',
          botColor: '#DFEEF7',
          baseColor: '#BFD7E6',
          baseH: 4,
          tileSize: 15,
        });
        // CR 2 north tiled segments (mint-aqua tone)
        this.draw25DWallFacade(ctx, 968, 1312, 40, 30, {
          topColor: '#F2FCF7',
          botColor: '#D6F3E7',
          baseColor: '#A7DFC9',
          baseH: 4,
          tileSize: 15,
        });
        this.draw25DWallFacade(ctx, 1068, 1312, 38, 30, {
          topColor: '#F2FCF7',
          botColor: '#D6F3E7',
          baseColor: '#A7DFC9',
          baseH: 4,
          tileSize: 15,
        });
        // Exposed vertical jamb borders on the tiled wall edges
        ctx.save();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (const jx of [856, 916, 1008, 1068]) {
          ctx.moveTo(jx, 1312);
          ctx.lineTo(jx, 1342);
        }
        ctx.stroke();
        ctx.restore();

        // Seamless flush horizontal wall caps across CR 1 & CR 2 (zero corner overhangs or double seams)
        ctx.save();
        const crNorthCaps = [
          { x: 790, y: 1298, w: 66, h: 14 }, // Left corner (790..804) + CR 1 left jamb (804..856)
          { x: 916, y: 1298, w: 92, h: 14 }, // CR 1 right jamb + center divider + CR 2 left jamb
          { x: 1068, y: 1298, w: 52, h: 14 }, // CR 2 right jamb (1068..1106) + right corner (1106..1120)
        ];
        const capPad = 2.4;
        ctx.fillStyle = INK;
        for (const seg of crNorthCaps) {
          ctx.fillRect(seg.x - capPad, seg.y - capPad, seg.w + capPad * 2, seg.h + capPad * 2);
        }
        ctx.fillStyle = '#E8D6B5';
        for (const seg of crNorthCaps) {
          ctx.fillRect(seg.x, seg.y, seg.w, seg.h);
        }
        // Seamless plaster plugs fusing the 3 vertical CR walls into the horizontal top cap
        ctx.fillRect(790, 1302, 14, 16);
        ctx.fillRect(954, 1302, 14, 16);
        ctx.fillRect(1106, 1302, 14, 16);
        ctx.restore();

        // Mirrored bathroom fixtures (CR 1: toilet left, vanity right; CR 2: vanity left, toilet right)
        this.drawBathroomFixturesOnWall(ctx, 'cr1');
        this.drawBathroomFixturesOnWall(ctx, 'cr2');
      },
    });

    // Occupied CR 1 & CR 2 solid opaque black interior overlays (revealed when Tambay lets local player peek/enter)
    for (const stall of [
      { occupied: state.cr1Occupied && !state.revealPrivateZones?.cr1, zone: ROOM_ZONES.cr1 },
      { occupied: state.cr2Occupied && !state.revealPrivateZones?.cr2, zone: ROOM_ZONES.cr2 },
    ]) {
      if (!stall.occupied) continue;
      items.push({
        sortY: 1433,
        draw: () => {
          const { x, y, w, h } = stall.zone;
          ctx.save();
          ctx.fillStyle = '#0F1016';
          ctx.fillRect(x, y, w, h);

          ctx.strokeStyle = 'rgba(248, 113, 113, 0.55)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);

          ctx.beginPath();
          ctx.arc(x + w / 2, y + h / 2, 7.5, 0, Math.PI * 2);
          ctx.fillStyle = '#EF4444';
          ctx.fill();
          ctx.restore();
        },
      });
    }

    // Girls' / Kitchen 2.5D Subway-Tile Divider Wall (sortY = 1466)
    items.push({
      sortY: 1466,
      draw: () => {
        this.draw25DWallFacade(ctx, 340, 1434, 326, 32, {
          topColor: '#FAF5EB',
          botColor: '#E8DEC9',
          baseColor: '#C7AF86',
          baseH: 5,
          tileSize: 16,
        });
        this.drawSeamlessHorizontalCap(ctx, 340, 1420, 326, 14, 'seamless', 'seamless');
      },
    });

    // Sauna South 2.5D Cedar Wall (sortY = 1470 — full cedar corner wraps seamlessly to x=220!)
    items.push({
      sortY: 1470,
      draw: () => {
        this.draw25DWallFacade(ctx, 50, 1448, 72, 22, {
          topColor: '#C47B47',
          botColor: '#99572B',
          baseColor: '#6E3B1B',
          baseH: 4,
          horizontalPlanks: true,
        });
        this.draw25DWallFacade(ctx, 180, 1448, 40, 22, {
          topColor: '#C47B47',
          botColor: '#99572B',
          baseColor: '#6E3B1B',
          baseH: 4,
          horizontalPlanks: true,
        });
        // Clean jamb & outer cedar right corner border
        ctx.save();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(122, 1448);
        ctx.lineTo(122, 1470);
        ctx.moveTo(180, 1448);
        ctx.lineTo(180, 1470);
        ctx.moveTo(220, 1434);
        ctx.lineTo(220, 1470);
        ctx.stroke();
        ctx.restore();

        this.drawSeamlessHorizontalCap(ctx, 50, 1434, 72, 14, 'seamless', 'jamb');
        this.drawSeamlessHorizontalCap(ctx, 180, 1434, 40, 14, 'jamb', 'outer');
      },
    });

    // Bathrooms South 2.5D Wall aligned flush with Elevator Wall + PBB-style Eye Emblem (sortY = 1494)
    items.push({
      sortY: 1494,
      draw: () => {
        this.draw25DWallFacade(ctx, 790, 1448, 330, 46, {
          topColor: '#F5EBD6',
          botColor: '#DFCEA9',
          baseColor: '#C7AF86',
          baseH: 7,
          panelStep: 55,
        });
        ctx.save();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(790, 1434);
        ctx.lineTo(790, 1494);
        ctx.moveTo(1120, 1434);
        ctx.lineTo(1120, 1494);
        ctx.stroke();

        // Seamless horizontal cap across Hallway left wall, CR 1, divider & CR 2
        ctx.fillStyle = '#E8D6B5';
        ctx.fillRect(790, 1434, 330, 14);
        ctx.beginPath();
        ctx.moveTo(804, 1434);
        ctx.lineTo(954, 1434);
        ctx.moveTo(968, 1434);
        ctx.lineTo(1106, 1434);
        ctx.moveTo(790, 1448);
        ctx.lineTo(1120, 1448);
        ctx.moveTo(790, 1434);
        ctx.lineTo(790, 1448);
        ctx.moveTo(1120, 1434);
        ctx.lineTo(1120, 1448);
        ctx.stroke();

        // Minimalist PBB-inspired Eye mark centered on the Baths 2.5D wall
        const cx = 955;
        const cy = 1468;

        ctx.beginPath();
        ctx.moveTo(cx - 26, cy);
        ctx.quadraticCurveTo(cx, cy - 14, cx + 26, cy);
        ctx.quadraticCurveTo(cx, cy + 14, cx - 26, cy);
        ctx.closePath();
        ctx.fillStyle = '#FFFDF8';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.save();
        ctx.clip();
        ctx.beginPath();
        ctx.arc(cx, cy, 8.5, 0, Math.PI * 2);
        ctx.fillStyle = '#1D4ED8';
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#0F172A';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(cx - 2, cy - 2, 1.3, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.restore();
        ctx.restore();
      },
    });

    // Elevator 2.5D Upright Wall + Sliding Doors + Digital Display (sortY = 1494)
    items.push({
      sortY: 1494,
      draw: () => {
        ctx.save();
        const wallGrad = ctx.createLinearGradient(0, 1448, 0, 1494);
        wallGrad.addColorStop(0, '#F5EBD6');
        wallGrad.addColorStop(1, '#DFCEA9');
        ctx.fillStyle = wallGrad;
        ctx.fillRect(1254, 1448, 256, 46);

        ctx.strokeStyle = 'rgba(43, 27, 18, 0.1)';
        ctx.lineWidth = 1.2;
        for (const px of [1296, 1468, 1492]) {
          ctx.beginPath();
          ctx.moveTo(px, 1448);
          ctx.lineTo(px, 1489);
          ctx.stroke();
        }

        ctx.fillStyle = '#C7AF86';
        ctx.fillRect(1254, 1487, 256, 7);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(1254, 1448);
        ctx.lineTo(1510, 1448);
        ctx.moveTo(1254, 1494);
        ctx.lineTo(1510, 1494);
        ctx.moveTo(1254, 1434);
        ctx.lineTo(1254, 1494);
        ctx.stroke();

        // Top plaster cap merging seamlessly into Laundry wall (left) & Gym right wall (right)
        ctx.fillStyle = '#E8D6B5';
        ctx.fillRect(1254, 1434, 259, 14);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(1268, 1434);
        ctx.lineTo(1524, 1434);
        ctx.moveTo(1254, 1448);
        ctx.lineTo(1510, 1448);
        ctx.moveTo(1254, 1434);
        ctx.lineTo(1254, 1448);
        ctx.stroke();

        // Full-height recessed Elevator frame & doors
        roundRectPath(ctx, 1326, 1447, 108, 47, 3);
        ctx.fillStyle = '#475569';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();

        roundRectPath(ctx, 1359, 1450, 42, 11, 2.5);
        ctx.fillStyle = '#0F172A';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.moveTo(1372, 1452.5);
        ctx.lineTo(1376, 1458);
        ctx.lineTo(1368, 1458);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.moveTo(1388, 1458);
        ctx.lineTo(1392, 1452.5);
        ctx.lineTo(1384, 1452.5);
        ctx.closePath();
        ctx.fill();

        roundRectPath(ctx, 1336, 1463, 43, 30, 1.5);
        ctx.fillStyle = '#94A3B8';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.stroke();
        roundRectPath(ctx, 1381, 1463, 43, 30, 1.5);
        ctx.fillStyle = '#94A3B8';
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(241, 245, 249, 0.58)';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(1344, 1488);
        ctx.lineTo(1366, 1468);
        ctx.moveTo(1389, 1488);
        ctx.lineTo(1411, 1468);
        ctx.stroke();

        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(1332, 1492, 96, 4);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(1332, 1492, 96, 4);

        roundRectPath(ctx, 1441, 1465, 11, 20, 2.5);
        ctx.fillStyle = '#E2E8F0';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(1446.5, 1471, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#64748B';
        ctx.beginPath();
        ctx.arc(1446.5, 1479, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      },
    });

    // House Bottom Exterior 2.5D Wall (starts cleanly at x=340 next to Den/Dining vertical wall -> flush corner at x=1524!)
    items.push({
      sortY: 2068,
      draw: () => {
        this.draw25DWallFacade(ctx, 340, 2034, 1184, 34, {
          topColor: '#E5D3B3',
          botColor: '#CBB389',
          baseColor: '#9C8463',
          baseH: 7,
          panelStep: 72,
        });
        ctx.save();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(1524, 2020);
        ctx.lineTo(1524, 2068);
        ctx.stroke();
        // Seamless plaster cap: connects into x=326..340 on left, and x=1510..1524 above on right
        ctx.fillStyle = '#E8D6B5';
        ctx.fillRect(337.5, 2020, 1186.5, 14);
        ctx.beginPath();
        ctx.moveTo(340, 2020);
        ctx.lineTo(1510, 2020);
        ctx.moveTo(340, 2034);
        ctx.lineTo(1524, 2034);
        ctx.moveTo(1524, 2020);
        ctx.lineTo(1524, 2034);
        ctx.stroke();
        ctx.restore();
      },
    });

    // External Den Bottom Exterior 2.5D Wall (x:36..340, y:2090..2138, clean outer corners)
    items.push({
      sortY: 2138,
      draw: () => {
        this.draw25DWallFacade(ctx, 36, 2104, 304, 34, {
          topColor: '#E5D3B3',
          botColor: '#CBB389',
          baseColor: '#9C8463',
          baseH: 7,
          panelStep: 60,
        });
        ctx.save();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(36, 2090);
        ctx.lineTo(36, 2138);
        ctx.moveTo(340, 2090);
        ctx.lineTo(340, 2138);
        ctx.stroke();

        ctx.fillStyle = '#E8D6B5';
        ctx.fillRect(36, 2090, 304, 14);
        ctx.beginPath();
        ctx.moveTo(50, 2090);
        ctx.lineTo(326, 2090);
        ctx.moveTo(36, 2104);
        ctx.lineTo(340, 2104);
        ctx.moveTo(36, 2090);
        ctx.lineTo(36, 2104);
        ctx.moveTo(340, 2090);
        ctx.lineTo(340, 2104);
        ctx.stroke();
        ctx.restore();
      },
    });

    // Y-sorted 2.5D Extruded Doors
    for (const door of state.doors) {
      const length = door.orientation === 'vertical' ? door.h : door.w;
      const thick = 14;
      const sweep = Math.PI * 0.46 * door.openAmount;

      const isOccupiedBathDoor =
        (door.id === 'door-cr1' && state.cr1Occupied) ||
        (door.id === 'door-cr2' && state.cr2Occupied);

      const pushLeaf = (
        hingeX: number,
        hingeY: number,
        angle: number,
        leafLen: number,
        frontH: number,
      ) => {
        const halfT = thick / 2;
        const ux = Math.cos(angle);
        const uy = Math.sin(angle);
        const nx = -uy;
        const ny = ux;
        const maxTopY = Math.max(
          hingeY + ny * halfT,
          hingeY + uy * leafLen + ny * halfT,
          hingeY + uy * leafLen - ny * halfT,
          hingeY - ny * halfT,
        );
        const sortY = isOccupiedBathDoor ? 1433.5 : maxTopY + frontH + 0.5;
        items.push({
          sortY,
          draw: () =>
            this.drawDoorLeaf25D(
              ctx,
              hingeX,
              hingeY,
              angle,
              leafLen,
              thick,
              frontH,
              door.style,
              door.lockedForPlayer,
            ),
        });
      };

      if (door.isDual) {
        if (door.orientation === 'vertical') {
          const half = length / 2;
          const cx = door.x + door.w / 2;
          const topAngle = Math.PI / 2 - door.swingDir * sweep;
          const botAngle = -Math.PI / 2 + door.swingDir * sweep;
          const hTop = 24 * Math.min(1, Math.abs(Math.cos(topAngle)) * 1.45);
          const hBot = 24 * Math.min(1, Math.abs(Math.cos(botAngle)) * 1.45);
          pushLeaf(cx, door.y, topAngle, half, hTop);
          pushLeaf(cx, door.y + door.h, botAngle, half, hBot);
        } else {
          const half = length / 2;
          const cy = door.y + door.h / 2;
          pushLeaf(door.x, cy, door.swingDir * sweep, half, 24);
          pushLeaf(door.x + door.w, cy, Math.PI - door.swingDir * sweep, half, 24);
        }
        continue;
      }

      if (door.orientation === 'horizontal') {
        const hingeX = door.hinge === 'right' ? door.x + door.w : door.x;
        // Align top cap of horizontal wall doors seamlessly with the 14px plaster wall caps
        const hingeY = door.id === 'door-activity' ? 73 : door.id === 'door-sauna' ? 1441 : 1305;
        const frontH = door.id === 'door-activity' ? 40 : door.id === 'door-sauna' ? 22 : 30;
        const openAngle =
          door.hinge === 'left' ? door.swingDir * sweep : Math.PI - door.swingDir * sweep;
        pushLeaf(hingeX, hingeY, openAngle, length, frontH);
      } else {
        const hingeX = door.x + door.w / 2;
        const hingeY = door.hinge === 'bottom' ? door.y + door.h : door.y;
        const openAngle =
          door.hinge === 'top'
            ? Math.PI / 2 - door.swingDir * sweep
            : -Math.PI / 2 + door.swingDir * sweep;
        const frontH = 22 * Math.min(1, Math.abs(Math.cos(openAngle)) * 1.45);
        pushLeaf(hingeX, hingeY, openAngle, length, frontH);
      }
    }
  }

  private drawDoorLeaf25D(
    ctx: CanvasRenderingContext2D,
    hingeX: number,
    hingeY: number,
    angle: number,
    length: number,
    thick: number,
    frontH: number,
    style: DoorEntity['style'],
    lockedForPlayer: boolean,
  ): void {
    const ux = Math.cos(angle);
    const uy = Math.sin(angle);
    const nx = -uy;
    const ny = ux;
    const halfT = thick / 2;

    const T0 = { x: hingeX + nx * halfT, y: hingeY + ny * halfT };
    const T1 = { x: hingeX + ux * length + nx * halfT, y: hingeY + uy * length + ny * halfT };
    const T2 = { x: hingeX + ux * length - nx * halfT, y: hingeY + uy * length - ny * halfT };
    const T3 = { x: hingeX - nx * halfT, y: hingeY - ny * halfT };

    const colors =
      style === 'activity'
        ? { top: '#3B82F6', faceTop: '#2563EB', faceBot: '#1D4ED8', panel: '#3B82F6', edge: '#1E293B', sill: '#94A3B8' }
        : style === 'confession'
          ? { top: '#EF4444', faceTop: '#DC2626', faceBot: '#991B1B', panel: '#B91C1C', edge: '#7F1D1D', sill: '#7F1D1D' }
          : style === 'glass'
            ? { top: '#E2E8F0', faceTop: '#BAE6FD', faceBot: '#7DD3FC', panel: '#E0F2FE', edge: '#94A3B8', sill: '#64748B' }
            : style === 'sauna'
              ? { top: '#E09F5A', faceTop: '#D97706', faceBot: '#9A4D0D', panel: '#B45309', edge: '#78350F', sill: '#6E3B1B' }
              : style === 'bath'
                ? { top: '#E2E8F0', faceTop: '#CBD5E1', faceBot: '#94A3B8', panel: '#B8C4D4', edge: '#64748B', sill: '#64748B' }
                : { top: '#A86E40', faceTop: '#9C6234', faceBot: '#6E411E', panel: '#854D22', edge: '#5C3416', sill: '#4A2810' };
    const handleColor = lockedForPlayer ? '#EF4444' : '#FDE047';

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (frontH > 0.8) {
      // Soft floor drop shadow under 2.5D door footprint
      ctx.fillStyle = 'rgba(28, 18, 12, 0.22)';
      ctx.beginPath();
      ctx.moveTo(T0.x + 2, T0.y + frontH + 3);
      ctx.lineTo(T1.x + 2, T1.y + frontH + 3);
      ctx.lineTo(T2.x + 2, T2.y + frontH + 3);
      ctx.lineTo(T3.x + 2, T3.y + frontH + 3);
      ctx.closePath();
      ctx.fill();

      const drawFace = (
        a: { x: number; y: number },
        b: { x: number; y: number },
        isBroad: boolean,
      ) => {
        const grad = ctx.createLinearGradient(0, Math.min(a.y, b.y), 0, Math.max(a.y, b.y) + frontH);
        grad.addColorStop(0, isBroad ? colors.faceTop : colors.edge);
        grad.addColorStop(1, isBroad ? colors.faceBot : colors.sill);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(b.x, b.y + frontH);
        ctx.lineTo(a.x, a.y + frontH);
        ctx.closePath();
        ctx.fill();

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const span = Math.hypot(dx, dy);
        if (style === 'activity' && isBroad && span > 48 && frontH > 26 && Math.abs(dy) < 8) {
          const leftX = Math.min(a.x, b.x);
          const topY = (a.y + b.y) / 2;
          // Crisp "ACTIVITY AREA" door plaque + twin lower panels matching the Hallway door
          roundRectPath(ctx, leftX + 6, topY + 4, span - 12, 12, 1.5);
          ctx.fillStyle = '#FFFBEB';
          ctx.fill();
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = '#1E293B';
          ctx.stroke();
          ctx.font = '800 7.2px Nunito, sans-serif';
          ctx.fillStyle = '#1E293B';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('ACTIVITY AREA', leftX + span / 2, topY + 10.4);

          const pw = (span - 20) / 2;
          roundRectPath(ctx, leftX + 8, topY + 18, pw, frontH - 23, 1.5);
          ctx.fillStyle = '#3B82F6';
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = '#1D4ED8';
          ctx.stroke();
          roundRectPath(ctx, leftX + 12 + pw, topY + 18, pw, frontH - 23, 1.5);
          ctx.fill();
          ctx.stroke();

          const hx = a.x + dx * 0.84;
          const hy = a.y + dy * 0.84 + frontH * 0.62;
          ctx.beginPath();
          ctx.arc(hx, hy, 2.7, 0, Math.PI * 2);
          ctx.fillStyle = handleColor;
          ctx.fill();
          ctx.lineWidth = 1.3;
          ctx.strokeStyle = INK;
          ctx.stroke();
        } else if (isBroad && span > 22 && frontH > 12) {
          // Recessed 2.5D door panel / glass reflection & kickplate
          const p0 = 0.14;
          const p1 = 0.86;
          const qTop = frontH * 0.18;
          const qBot = frontH * 0.78;
          ctx.fillStyle = colors.panel;
          ctx.beginPath();
          ctx.moveTo(a.x + dx * p0, a.y + dy * p0 + qTop);
          ctx.lineTo(a.x + dx * p1, a.y + dy * p1 + qTop);
          ctx.lineTo(a.x + dx * p1, a.y + dy * p1 + qBot);
          ctx.lineTo(a.x + dx * p0, a.y + dy * p0 + qBot);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(43, 27, 18, 0.28)';
          ctx.lineWidth = 1.3;
          ctx.stroke();

          if (style === 'glass') {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(a.x + dx * 0.25, a.y + dy * 0.25 + qBot - 2);
            ctx.lineTo(a.x + dx * 0.42, a.y + dy * 0.42 + qTop + 2);
            ctx.stroke();
          }

          // Door handle / knob & lock indicator on tip end of door face
          const tipT = a === T0 || a === T3 ? 0.84 : 0.16;
          const hx = a.x + dx * tipT;
          const hy = a.y + dy * tipT + frontH * 0.56;
          ctx.beginPath();
          ctx.arc(hx, hy, 2.7, 0, Math.PI * 2);
          ctx.fillStyle = handleColor;
          ctx.fill();
          ctx.lineWidth = 1.3;
          ctx.strokeStyle = INK;
          ctx.stroke();
        }

        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(b.x, b.y + frontH);
        ctx.lineTo(a.x, a.y + frontH);
        ctx.closePath();
        ctx.stroke();
      };

      // Draw all south-facing vertical faces of the 3D door prism
      if (ny > 0.04) drawFace(T0, T1, true);
      if (-ny > 0.04) drawFace(T2, T3, true);
      if (uy > 0.04) drawFace(T1, T2, false);
      if (-uy > 0.04) drawFace(T3, T0, false);
    }

    // Top 2.5D door cap
    ctx.save();
    ctx.translate(hingeX, hingeY);
    ctx.rotate(angle);
    roundRectPath(ctx, 0, -halfT + 1, length, thick - 2, 2.5);
    ctx.fillStyle = colors.top;
    ctx.fill();
    ctx.lineWidth = 2.1;
    ctx.strokeStyle = INK;
    ctx.stroke();

    if (frontH <= 0.8) {
      // Top-edge latch detail for closed vertical doors
      ctx.beginPath();
      ctx.arc(Math.max(6, length - 8), 0, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = handleColor;
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }

  private drawGroundIndicators(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const { player, housemates, jeo, time, isAttract } = state;

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + 2, 24, 12, 0, 0, Math.PI * 2);
    ctx.strokeStyle =
      player.stunTimer > 0
        ? 'rgba(239, 68, 68, 0.85)'
        : player.invisibleTimer > 0
          ? 'rgba(244, 114, 182, 0.88)'
          : player.calmTimer > 0
            ? 'rgba(251, 146, 60, 0.88)'
            : player.turboTimer > 0
              ? 'rgba(245, 158, 11, 0.85)'
              : 'rgba(37, 88, 212, 0.5)';
    ctx.lineWidth =
      player.turboTimer > 0 || player.stunTimer > 0 || player.invisibleTimer > 0 || player.calmTimer > 0
        ? 4
        : 3;
    ctx.stroke();
    ctx.restore();

    if (player.hugWave > 0) {
      const progress = 1 - player.hugWave;
      const rad = 26 + progress * (HUG_RANGE - 14);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(player.x, player.y - 6, rad, rad * 0.72, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(232, 54, 99, ${player.hugWave * 0.16})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(232, 54, 99, ${player.hugWave * 0.85})`;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }

    if (isAttract) return;

    const gehlee = housemates.find((h) => h.profile.id === 'gehlee' && !h.hugged && h.inPrivateRoom === null);
    if (gehlee) {
      const jeoActive = jeo.state === 'GUARDING' || jeo.state === 'WINDUP' || jeo.state === 'STRIKING';
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(
        gehlee.x,
        gehlee.y,
        JEO_GUARD_GEHLEE_RADIUS * 0.65,
        JEO_GUARD_GEHLEE_RADIUS * 0.46,
        0,
        0,
        Math.PI * 2,
      );
      ctx.strokeStyle = jeoActive ? 'rgba(185, 28, 28, 0.36)' : 'rgba(153, 27, 27, 0.16)';
      ctx.lineWidth = jeoActive ? 2.8 : 2;
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = time * 20;
      ctx.stroke();
      ctx.restore();
    }

    if (jeo.state === 'WINDUP' || jeo.state === 'STRIKING') {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(jeo.x, jeo.y - 4, 58, 38, 0, 0, Math.PI * 2);
      ctx.fillStyle =
        jeo.state === 'STRIKING' ? 'rgba(220, 38, 38, 0.24)' : 'rgba(245, 158, 11, 0.22)';
      ctx.fill();
      ctx.strokeStyle = jeo.state === 'STRIKING' ? '#DC2626' : '#D97706';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    for (const hm of housemates) {
      if (hm.isNpc || hm.inPrivateRoom !== null) continue;
      if (hm.hugged) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(hm.x, hm.y + 2, 23, 11, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(232, 54, 99, 0.14)';
        ctx.fill();
        ctx.restore();
      } else if (hm.inHugRange) {
        const pulse = 1 + Math.sin(time * 14) * 0.08;
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(hm.x, hm.y + 2, 31 * pulse, 15 * pulse, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(232, 54, 99, 0.22)';
        ctx.fill();
        ctx.strokeStyle = '#E83663';
        ctx.lineWidth = 3.5;
        ctx.setLineDash([7, 5]);
        ctx.lineDashOffset = -time * 28;
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  private drawObstacle(
    ctx: CanvasRenderingContext2D,
    obs: Obstacle,
    state: RenderState,
  ): void {
    const { x, y, w, h, kind } = obs;
    const { time, treadmillRunning, housemates } = state;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (
      !obs.walkOver &&
      kind !== 'yellow-l-sofa' &&
      kind !== 'outdoor-sofa' &&
      kind !== 'wood-chair' &&
      kind !== 'den-l-bench' &&
      kind !== 'dining-table'
    ) {
      roundRectPath(ctx, x - 2, y + 6, w + 4, h, obs.radius);
      ctx.fillStyle = 'rgba(28, 18, 12, 0.2)';
      ctx.fill();
    }

    switch (kind) {
      case 'yellow-l-sofa': {
        // Tight per-wing shadows (no dark shadow inside the open L corner)
        ctx.fillStyle = 'rgba(28, 18, 12, 0.22)';
        roundRectPath(ctx, x - 2, y + 7, w + 4, 54, 14);
        ctx.fill();
        roundRectPath(ctx, x - 2, y + 7, 56, h, 14);
        ctx.fill();

        // 2.5D upright sofa base apron under horizontal & vertical wings
        ctx.fillStyle = '#B45309';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        roundRectPath(ctx, x + 54, y + 42, w - 54, 14, 8);
        ctx.fill();
        ctx.stroke();
        roundRectPath(ctx, x, y + h - 14, 54, 14, 8);
        ctx.fill();
        ctx.stroke();

        // Unified L-sofa base frame
        ctx.fillStyle = '#EAB308';
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = INK;
        ctx.beginPath();
        ctx.moveTo(x + 14, y);
        ctx.lineTo(x + w - 14, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + 14);
        ctx.lineTo(x + w, y + 36);
        ctx.quadraticCurveTo(x + w, y + 48, x + w - 14, y + 48);
        ctx.lineTo(x + 68, y + 48);
        ctx.quadraticCurveTo(x + 54, y + 48, x + 54, y + 62);
        ctx.lineTo(x + 54, y + h - 16);
        ctx.quadraticCurveTo(x + 54, y + h - 4, x + 40, y + h - 4);
        ctx.lineTo(x + 14, y + h - 4);
        ctx.quadraticCurveTo(x, y + h - 4, x, y + h - 16);
        ctx.lineTo(x, y + 14);
        ctx.quadraticCurveTo(x, y, x + 14, y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Cushion seams
        ctx.fillStyle = '#FACC15';
        ctx.lineWidth = 1.8;
        for (let i = 0; i < 3; i++) {
          roundRectPath(ctx, x + 10 + i * 48, y + 12, 42, 30, 8);
          ctx.fill();
          ctx.stroke();
        }
        roundRectPath(ctx, x + 12, y + 48, 34, 41, 8);
        ctx.fill();
        ctx.stroke();
        roundRectPath(ctx, x + 12, y + 93, 34, 39, 8);
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'blue-loveseat': {
        // 2.5D upright front sofa skirt & tiny legs
        ctx.fillStyle = '#1E3A8A';
        ctx.fillRect(x + 10, y + h - 4, 8, 6);
        ctx.fillRect(x + w - 18, y + h - 4, 8, 6);
        roundRectPath(ctx, x + 2, y + h - 16, w - 4, 14, 7);
        ctx.fillStyle = '#1D4ED8';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Backrest + seat shell
        roundRectPath(ctx, x, y - 10, w, h + 1, 14);
        ctx.fillStyle = '#2563EB';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.stroke();
        for (let i = 0; i < 2; i++) {
          roundRectPath(ctx, x + 10 + i * 50, y + 6, 46, h - 18, 9);
          ctx.fillStyle = '#3B82F6';
          ctx.fill();
          ctx.stroke();
        }
        break;
      }
      case 'blue-couch-up': {
        // 2.5D upright front lower apron facing south
        roundRectPath(ctx, x + 2, y + h - 11, w - 4, 12, 6);
        ctx.fillStyle = '#1E3A8A';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Blue couch facing UP toward the Elevator (backrest drawn as foreground layer for 2.5D depth)
        roundRectPath(ctx, x, y - 2, w, h - 4, 14);
        ctx.fillStyle = '#2563EB';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.stroke();
        // Two seat cushions facing north
        for (let i = 0; i < 2; i++) {
          roundRectPath(ctx, x + 11 + i * 49, y + 3, 47, h - 22, 9);
          ctx.fillStyle = '#3B82F6';
          ctx.fill();
          ctx.lineWidth = 1.9;
          ctx.stroke();
        }
        break;
      }
      case 'blue-armchair': {
        // 2.5D upright front edge
        roundRectPath(ctx, x + 2, y + h - 12, w - 4, 12, 6);
        ctx.fillStyle = '#1E40AF';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        roundRectPath(ctx, x, y, w, h - 5, 12);
        ctx.fillStyle = '#2563EB';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.stroke();
        roundRectPath(ctx, x + 6, y + 10, w - 18, h - 25, 8);
        ctx.fillStyle = '#3B82F6';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'fridge': {
        // 2.5D upright stainless refrigerator along left Kitchen wall
        roundRectPath(ctx, x, y, w, h, 8);
        ctx.fillStyle = '#94A3B8';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Top beveled roof cap
        roundRectPath(ctx, x + 2, y + 2, w - 4, 16, 5);
        ctx.fillStyle = '#F1F5F9';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#94A3B8';
        ctx.stroke();
        // Upright front freezer & fridge doors
        roundRectPath(ctx, x + 3, y + 17, w - 6, 17, 3);
        ctx.fillStyle = '#E2E8F0';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, x + 3, y + 36, w - 6, h - 41, 3);
        ctx.fillStyle = '#CBD5E1';
        ctx.fill();
        ctx.stroke();
        // Chrome handles on right edge
        roundRectPath(ctx, x + w - 10, y + 20, 4, 11, 2);
        ctx.fillStyle = '#475569';
        ctx.fill();
        roundRectPath(ctx, x + w - 10, y + 40, 4, 21, 2);
        ctx.fill();
        break;
      }
      case 'coffee-table': {
        // 4 sturdy wooden corner legs
        ctx.fillStyle = '#6E4423';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        for (const [lx, ly] of [
          [x + 6, y + h - 4],
          [x + w - 14, y + h - 4],
        ]) {
          roundRectPath(ctx, lx, ly, 8, 9, 2);
          ctx.fill();
          ctx.stroke();
        }
        roundRectPath(ctx, x, y + 4, w, h - 4, 12);
        ctx.fillStyle = '#8F5B32';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.stroke();
        roundRectPath(ctx, x, y - 5, w, h - 6, 12);
        ctx.fillStyle = '#D4A36A';
        ctx.fill();
        ctx.stroke();
        // Wood grain highlight
        roundRectPath(ctx, x + 8, y, w - 16, h - 16, 8);
        ctx.strokeStyle = 'rgba(255, 248, 230, 0.25)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        break;
      }
      case 'tv-console': {
        // 2.5D upright walnut media console facing NORTH toward the Living Room sofas (camera sees rear)
        roundRectPath(ctx, x, y + 18, w, h - 18, 6);
        ctx.fillStyle = '#5E3B1F';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Clean rear cable-management panel & baseboard (no cabinet drawers facing south wall)
        ctx.fillStyle = '#4A2C16';
        ctx.fillRect(x + 6, y + h - 5, w - 12, 5);
        roundRectPath(ctx, x + w / 2 - 22, y + 24, 44, h - 30, 3);
        ctx.fillStyle = '#503119';
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = 'rgba(43, 27, 18, 0.45)';
        ctx.stroke();

        // Console tabletop surface
        roundRectPath(ctx, x, y + 7, w, 15, 6);
        ctx.fillStyle = '#8F5B32';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Subtle cool TV screen light bounce on north edge of console top
        ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
        ctx.fillRect(x + 18, y + 8, w - 36, 4);

        // Central TV stand neck connecting rear of display to console top
        roundRectPath(ctx, x + w / 2 - 12, y + 9, 24, 7, 2);
        ctx.fillStyle = '#0F172A';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Rear chassis of flatscreen TV facing south camera (screen itself faces NORTH into Living Room)
        roundRectPath(ctx, x + 13, y - 6, w - 26, 20, 4);
        ctx.fillStyle = '#1E293B';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Subtle rear VESA housing, vent lines & top screen edge glow
        roundRectPath(ctx, x + 22, y - 2, w - 44, 12, 2.5);
        ctx.fillStyle = '#334155';
        ctx.fill();
        roundRectPath(ctx, x + w / 2 - 11, y + 1, 22, 7, 2);
        ctx.fillStyle = '#0F172A';
        ctx.fill();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(x + 28, y + 3);
        ctx.lineTo(x + 48, y + 3);
        ctx.moveTo(x + w - 48, y + 3);
        ctx.lineTo(x + w - 28, y + 3);
        ctx.stroke();
        // Thin ambient glow along top bezel hinting active screen on north side
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x + 17, y - 5);
        ctx.lineTo(x + w - 17, y - 5);
        ctx.stroke();
        break;
      }
      case 'kitchen-counter': {
        // 2.5D upright front cabinet body (y + 34..y + h)
        roundRectPath(ctx, x, y + 28, w, h - 28, 6);
        ctx.fillStyle = '#C7AF86';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Toe-kick shadow base
        ctx.fillStyle = '#7C5D3B';
        ctx.fillRect(x + 6, y + h - 4, w - 12, 4);

        // Cabinet doors under sink/prep & oven front window under stove
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        for (const cxDoor of [x + 14, x + 44, x + 168, x + 202]) {
          roundRectPath(ctx, cxDoor, y + 37, 26, h - 42, 2);
          ctx.fillStyle = '#DDD0B8';
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#8F5B32';
          ctx.fillRect(cxDoor + 19, y + 41, 2.5, 4);
        }
        // Oven front glass + dials under stove
        roundRectPath(ctx, x + 98, y + 37, 56, h - 41, 2.5);
        ctx.fillStyle = '#334155';
        ctx.fill();
        ctx.stroke();
        roundRectPath(ctx, x + 104, y + 41, 44, h - 46, 2);
        ctx.fillStyle = '#0F172A';
        ctx.fill();

        // Top marble countertop surface (y..y+36)
        roundRectPath(ctx, x, y, w, 37, 8);
        ctx.fillStyle = '#EFE5D1';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Wall-mounted counter sink & faucet
        roundRectPath(ctx, x + 18, y + 6, 46, 25, 5);
        ctx.fillStyle = '#CBD5E1';
        ctx.fill();
        ctx.stroke();
        roundRectPath(ctx, x + 22, y + 10, 38, 17, 4);
        ctx.fillStyle = '#94A3B8';
        ctx.fill();
        roundRectPath(ctx, x + 36, y + 4, 10, 4, 2);
        ctx.fillStyle = '#E2E8F0';
        ctx.fill();
        ctx.stroke();

        // Stove burners
        roundRectPath(ctx, x + 98, y + 5, 56, 27, 4);
        ctx.fillStyle = '#334155';
        ctx.fill();
        ctx.stroke();
        const isCookingNow = housemates.some((hm) => hm.isCooking);
        ctx.fillStyle = '#94A3B8';
        for (const [bx, by] of [
          [x + 114, y + 13],
          [x + 138, y + 13],
          [x + 114, y + 24],
          [x + 138, y + 24],
        ]) {
          ctx.beginPath();
          ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
        if (isCookingNow) {
          // Glowing burner + sizzling frying pan when a housemate cooks
          const glow = 0.65 + Math.sin(time * 10) * 0.25;
          ctx.beginPath();
          ctx.arc(x + 126, y + 19, 10.5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(249, 115, 22, ${glow})`;
          ctx.fill();

          // Pan handle pointing toward cook
          roundRectPath(ctx, x + 124, y + 26, 4, 13, 2);
          ctx.fillStyle = '#475569';
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = INK;
          ctx.stroke();

          // Skillet body
          ctx.beginPath();
          ctx.arc(x + 126, y + 19, 9.5, 0, Math.PI * 2);
          ctx.fillStyle = '#1E293B';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.stroke();

          // Sizzling food inside pan
          ctx.beginPath();
          ctx.ellipse(x + 125.5, y + 18.5, 5, 4, 0.3, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFDF8';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(x + 126.5, y + 18.5, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = '#F59E0B';
          ctx.fill();
        }

        // Right-end upright 2.5D fridge/pantry tower
        roundRectPath(ctx, x + w - 58, y + 2, 52, h - 4, 6);
        ctx.fillStyle = '#CBD5E1';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, x + w - 54, y + 5, 44, 14, 4);
        ctx.fillStyle = '#E2E8F0';
        ctx.fill();
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(x + w - 54, y + 23, 44, h - 29);
        ctx.strokeRect(x + w - 54, y + 23, 44, h - 29);
        ctx.fillStyle = '#475569';
        ctx.fillRect(x + w - 16, y + 27, 3.5, 16);
        break;
      }
      case 'kitchen-island': {
        // 2.5D upright island front cabinetry (below top marble slab)
        roundRectPath(ctx, x, y + 32, w, h - 32, 8);
        ctx.fillStyle = '#C7B293';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#7C5D3B';
        ctx.fillRect(x + 8, y + h - 4, w - 16, 4);
        // Three recessed front cabinet panels under island
        ctx.lineWidth = 1.6;
        for (const [px, pw] of [
          [x + 12, 42],
          [x + 62, 44],
          [x + 114, 42],
        ]) {
          roundRectPath(ctx, px, y + 40, pw, h - 45, 2.5);
          ctx.fillStyle = '#E2D4BC';
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#8F5B32';
          ctx.fillRect(px + pw - 7, y + 44, 2.5, 5);
        }

        // Top marble countertop slab (y..y+40)
        roundRectPath(ctx, x, y, w, 40, 10);
        ctx.fillStyle = '#F8F4EC';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Subtle countertop inner trim
        roundRectPath(ctx, x + 5, y + 5, w - 10, 30, 7);
        ctx.strokeStyle = 'rgba(43, 27, 18, 0.1)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Center kitchen sink (stainless rim + basin + drain + faucet)
        const isWashing = housemates.some((hm) => hm.isWashingDishes);
        const sx = x + w / 2 - 26;
        const sy = y + 6;
        const sw = 52;
        const sh = 28;
        roundRectPath(ctx, sx, sy, sw, sh, 7);
        ctx.fillStyle = '#CBD5E1';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        roundRectPath(ctx, sx + 5, sy + 6, sw - 10, sh - 10, 5);
        ctx.fillStyle = isWashing ? '#BAE6FD' : '#94A3B8';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Drain hole
        ctx.beginPath();
        ctx.arc(sx + sw / 2, sy + sh / 2 + 2, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = '#475569';
        ctx.fill();

        // Chrome faucet & spout centered on top rim of island sink
        roundRectPath(ctx, sx + sw / 2 - 7, sy + 1, 14, 4.5, 2.5);
        ctx.fillStyle = '#E2E8F0';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#64748B';
        ctx.fillRect(sx + sw / 2 - 2, sy + 4, 4, 7);
        ctx.strokeRect(sx + sw / 2 - 2, sy + 4, 4, 7);

        if (isWashing) {
          // Bubbly soap foam & submerged plate while washing
          ctx.beginPath();
          ctx.arc(sx + sw / 2 - 5, sy + sh / 2 + 2, 6.5, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = INK;
          ctx.stroke();
          for (const [fx, fy, fr] of [
            [sx + sw / 2 + 6, sy + sh / 2 - 1, 4.2],
            [sx + sw / 2 + 10, sy + sh / 2 + 3, 3.4],
            [sx + sw / 2 - 9, sy + sh / 2 + 4, 3.6],
            [sx + sw / 2 + 1, sy + sh / 2 + 5, 3.2],
          ]) {
            ctx.beginPath();
            ctx.arc(fx, fy, fr, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
            ctx.fill();
          }
        }

        // 4 2.5D Barstools along bottom side (shadow + legs + upright rim + cushion top)
        for (let i = 0; i < 4; i++) {
          const bx = x + 24 + i * 40;
          const by = y + h + 11;
          // Ground shadow
          ctx.beginPath();
          ctx.ellipse(bx, by + 6, 10, 4.5, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(28, 18, 12, 0.24)';
          ctx.fill();
          // Two stool legs & footrest crossbar
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(bx - 5, by);
          ctx.lineTo(bx - 6.5, by + 7);
          ctx.moveTo(bx + 5, by);
          ctx.lineTo(bx + 6.5, by + 7);
          ctx.moveTo(bx - 5.5, by + 4.5);
          ctx.lineTo(bx + 5.5, by + 4.5);
          ctx.stroke();
          // 2.5D wood stool side thickness
          ctx.beginPath();
          ctx.ellipse(bx, by + 1.5, 10, 7, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#7C4D25';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.stroke();
          // Top wooden/leather seat cushion
          ctx.beginPath();
          ctx.ellipse(bx, by - 2, 10, 6.8, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#C68B55';
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(bx - 2, by - 3.2, 4.5, 2.2, -0.2, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 248, 230, 0.38)';
          ctx.fill();
        }
        break;
      }
      case 'dining-table': {
        const cx = x + w / 2;
        const cy = y + h / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(obs.rotation ?? 0);

        const lx = -w / 2;
        const ly = -h / 2;

        // Rotated shadow matching slanted table & chairs
        roundRectPath(ctx, lx - 2, ly + 8, w + 4, h, obs.radius);
        ctx.fillStyle = 'rgba(28, 18, 12, 0.22)';
        ctx.fill();

        // 2.5D Chairs around table (with upright backrests & legs)
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          const chX = lx + 20 + i * 48;
          // North chair (upright backrest behind seat)
          roundRectPath(ctx, chX + 2, ly - 19, 24, 9, 3);
          ctx.fillStyle = '#7C4D25';
          ctx.fill();
          ctx.stroke();
          roundRectPath(ctx, chX, ly - 12, 28, 13, 4);
          ctx.fillStyle = '#B87D4B';
          ctx.fill();
          ctx.stroke();

          // South chair (seat + 2.5D upright backrest & legs)
          ctx.fillStyle = '#6E4423';
          ctx.fillRect(chX + 4, ly + h + 13, 4, 6);
          ctx.fillRect(chX + 20, ly + h + 13, 4, 6);
          roundRectPath(ctx, chX, ly + h - 1, 28, 12, 4);
          ctx.fillStyle = '#B87D4B';
          ctx.fill();
          ctx.stroke();
          roundRectPath(ctx, chX + 1, ly + h + 9, 26, 7, 3);
          ctx.fillStyle = '#7C4D25';
          ctx.fill();
          ctx.stroke();
        }
        // Left & right end chairs with 2.5D outer backrests
        roundRectPath(ctx, lx - 14, ly + 36, 15, 32, 4);
        ctx.fillStyle = '#B87D4B';
        ctx.fill();
        ctx.stroke();
        roundRectPath(ctx, lx - 19, ly + 38, 7, 28, 3);
        ctx.fillStyle = '#7C4D25';
        ctx.fill();
        ctx.stroke();

        roundRectPath(ctx, lx + w - 1, ly + 36, 15, 32, 4);
        ctx.fillStyle = '#B87D4B';
        ctx.fill();
        ctx.stroke();
        roundRectPath(ctx, lx + w + 12, ly + 38, 7, 28, 3);
        ctx.fillStyle = '#7C4D25';
        ctx.fill();
        ctx.stroke();

        // 2.5D Table corner legs & front apron
        ctx.fillStyle = '#6E4423';
        ctx.fillRect(lx + 10, ly + h - 2, 10, 10);
        ctx.strokeRect(lx + 10, ly + h - 2, 10, 10);
        ctx.fillRect(lx + w - 20, ly + h - 2, 10, 10);
        ctx.strokeRect(lx + w - 20, ly + h - 2, 10, 10);

        roundRectPath(ctx, lx, ly + 6, w, h - 6, 12);
        ctx.fillStyle = '#6E4423';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Main table slab
        roundRectPath(ctx, lx, ly - 2, w, h - 6, 12);
        ctx.fillStyle = '#8F5B32';
        ctx.fill();
        ctx.lineWidth = 2.6;
        ctx.stroke();
        roundRectPath(ctx, lx + 8, ly + 6, w - 16, h - 22, 8);
        ctx.fillStyle = '#A86E40';
        ctx.fill();

        // Visible plates with food on the dining table wherever housemates are eating
        const plateMap: Record<string, [number, number]> = {
          'spot-dining-top-l': [-67, -30],
          'spot-dining-top-r': [76, -30],
          'spot-dining-bot-l': [-20, 26],
          'spot-dining-bot-r': [76, 26],
        };
        for (const hm of housemates) {
          if (!hm.isEating || !hm.activitySpotId) continue;
          const pos = plateMap[hm.activitySpotId];
          if (!pos) continue;
          const [px, py] = pos;
          // Plate rim
          ctx.beginPath();
          ctx.arc(px, py, 11.5, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.lineWidth = 1.8;
          ctx.strokeStyle = INK;
          ctx.stroke();
          // Inner plate well
          ctx.beginPath();
          ctx.arc(px, py, 8, 0, Math.PI * 2);
          ctx.strokeStyle = '#CBD5E1';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          // Warm meal (rice + viand + greens)
          ctx.beginPath();
          ctx.arc(px - 2.2, py + 0.5, 4.2, 0, Math.PI * 2);
          ctx.fillStyle = '#FEF3C7';
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(px + 3, py - 1.5, 3.6, 2.6, 0.3, 0, Math.PI * 2);
          ctx.fillStyle = '#EA580C';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(px + 2.5, py + 3.2, 2.1, 0, Math.PI * 2);
          ctx.fillStyle = '#22C55E';
          ctx.fill();
          // Silver utensil beside plate
          ctx.strokeStyle = '#E2E8F0';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(px + 14.5, py - 6);
          ctx.lineTo(px + 14.5, py + 6);
          ctx.stroke();
        }
        ctx.restore();
        break;
      }
      case 'treadmill': {
        // 2.5D upright treadmill side base skirt
        roundRectPath(ctx, x, y + 6, w, h - 4, 10);
        ctx.fillStyle = '#1E293B';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Treadmill base frame facing LEFT (console left, belt right)
        roundRectPath(ctx, x, y - 2, w, h - 6, 10);
        ctx.fillStyle = '#334155';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Moving belt on the right side
        roundRectPath(ctx, x + 32, y + 8, w - 42, h - 24, 6);
        ctx.fillStyle = '#1E293B';
        ctx.fill();
        ctx.stroke();

        const beltShift = treadmillRunning ? 16 - ((time * 95) % 16) : 0;
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 2;
        for (let bx = x + 36 + beltShift; bx < x + w - 12; bx += 16) {
          ctx.beginPath();
          ctx.moveTo(bx, y + 11);
          ctx.lineTo(bx, y + h - 19);
          ctx.stroke();
        }

        // Front console upright rising on the left side
        roundRectPath(ctx, x + 6, y - 10, 24, h - 4, 6);
        ctx.fillStyle = '#64748B';
        ctx.fill();
        ctx.stroke();
        roundRectPath(ctx, x + 11, y, 14, h - 24, 4);
        ctx.fillStyle = treadmillRunning ? '#38BDF8' : '#0F172A';
        ctx.fill();
        break;
      }
      case 'gym-mat': {
        roundRectPath(ctx, x, y, w, h, 8);
        ctx.fillStyle = '#475569';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'gym-rack': {
        // 2.5D upright steel rack side skirt & top frame
        roundRectPath(ctx, x, y + 6, w, h - 4, 8);
        ctx.fillStyle = '#1E293B';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();

        roundRectPath(ctx, x, y - 3, w, h - 6, 8);
        ctx.fillStyle = '#475569';
        ctx.fill();
        ctx.stroke();
        for (let dy = y + 14; dy < y + h - 22; dy += 32) {
          // Dumbbell pair resting on rack cradle
          roundRectPath(ctx, x + 7, dy, w - 14, 15, 4);
          ctx.fillStyle = '#334155';
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#94A3B8';
          ctx.fillRect(x + 15, dy + 5.5, w - 30, 4);
          ctx.fillStyle = '#0F172A';
          roundRectPath(ctx, x + 9, dy + 2, 7, 11, 2);
          ctx.fill();
          ctx.stroke();
          roundRectPath(ctx, x + w - 16, dy + 2, 7, 11, 2);
          ctx.fill();
          ctx.stroke();
        }
        break;
      }
      case 'lounge-chair': {
        // 2.5D upright side frame thickness + legs
        roundRectPath(ctx, x, y + 5, w, h - 3, 8);
        ctx.fillStyle = '#1E293B';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        roundRectPath(ctx, x, y - 2, w, h - 5, 8);
        ctx.fillStyle = '#334155';
        ctx.fill();
        ctx.stroke();
        roundRectPath(ctx, x + 46, y + 1, 20, h - 11, 5);
        ctx.fillStyle = '#475569';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'outdoor-sofa': {
        // Tight per-wing & table shadows (no dark shadow inside open L-corner)
        ctx.fillStyle = 'rgba(28, 18, 12, 0.22)';
        roundRectPath(ctx, x - 2, y + h - 35, w + 4, 42, 10);
        ctx.fill();
        roundRectPath(ctx, x + w - 44, y + 7, 44, h, 10);
        ctx.fill();
        roundRectPath(ctx, x + 10, y + 21, 48, 42, 8);
        ctx.fill();

        // 2.5D upright lower wooden front apron on bottom wing
        roundRectPath(ctx, x + 2, y + h - 14, w - 4, 14, 7);
        ctx.fillStyle = '#7C4D25';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Unified wooden L-sofa frame (bottom wing + right wing)
        ctx.fillStyle = '#B87D4B';
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.beginPath();
        ctx.moveTo(x + 10, y + h - 42);
        ctx.lineTo(x + w - 42, y + h - 42);
        ctx.lineTo(x + w - 42, y + 10);
        ctx.quadraticCurveTo(x + w - 42, y, x + w - 32, y);
        ctx.lineTo(x + w - 10, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + 10);
        ctx.lineTo(x + w, y + h - 14);
        ctx.quadraticCurveTo(x + w, y + h - 4, x + w - 10, y + h - 4);
        ctx.lineTo(x + 10, y + h - 4);
        ctx.quadraticCurveTo(x, y + h - 4, x, y + h - 14);
        ctx.lineTo(x, y + h - 32);
        ctx.quadraticCurveTo(x, y + h - 42, x + 10, y + h - 42);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Outer wooden backrest / frame rail along right & bottom exterior edges
        ctx.fillStyle = '#8F5B32';
        roundRectPath(ctx, x + w - 12, y + 3, 9, h - 10, 4);
        ctx.fill();
        roundRectPath(ctx, x + 3, y + h - 16, w - 6, 9, 4);
        ctx.fill();

        // Wooden plank slat detail along seat surfaces
        ctx.strokeStyle = '#7C4D25';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x + 8, y + h - 32);
        ctx.lineTo(x + w - 15, y + h - 32);
        ctx.moveTo(x + 8, y + h - 22);
        ctx.lineTo(x + w - 15, y + h - 22);
        ctx.moveTo(x + w - 31, y + 8);
        ctx.lineTo(x + w - 31, y + h - 18);
        ctx.moveTo(x + w - 20, y + 8);
        ctx.lineTo(x + w - 20, y + h - 18);
        ctx.stroke();

        // Matching 2.5D wooden outdoor coffee table (legs + apron + slatted top)
        const tx = x + 12;
        const ty = y + 14;
        const tw = 46;
        const th = 42;
        ctx.fillStyle = '#6E4423';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.fillRect(tx + 4, ty + th - 4, 6, 7);
        ctx.strokeRect(tx + 4, ty + th - 4, 6, 7);
        ctx.fillRect(tx + tw - 10, ty + th - 4, 6, 7);
        ctx.strokeRect(tx + tw - 10, ty + th - 4, 6, 7);

        roundRectPath(ctx, tx, ty + 4, tw, th - 4, 7);
        ctx.fillStyle = '#7C4D25';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.stroke();

        roundRectPath(ctx, tx, ty - 2, tw, th - 5, 7);
        ctx.fillStyle = '#9C6B3B';
        ctx.fill();
        ctx.stroke();
        roundRectPath(ctx, tx + 4, ty + 2, tw - 8, th - 13, 4);
        ctx.fillStyle = '#C68B55';
        ctx.fill();
        ctx.strokeStyle = '#7C4D25';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(tx + 5, ty + 11);
        ctx.lineTo(tx + tw - 5, ty + 11);
        ctx.moveTo(tx + 5, ty + 18);
        ctx.lineTo(tx + tw - 5, ty + 18);
        ctx.moveTo(tx + 5, ty + 25);
        ctx.lineTo(tx + tw - 5, ty + 25);
        ctx.stroke();
        break;
      }
      case 'wood-chair': {
        const cx = x + w / 2;
        const cy = y + h / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(obs.rotation ?? 0);

        const lx = -w / 2;
        const ly = -h / 2;

        // Chair drop shadow
        roundRectPath(ctx, lx - 1, ly + 5, w + 2, h, 8);
        ctx.fillStyle = 'rgba(28, 18, 12, 0.24)';
        ctx.fill();

        // 2.5D upright seat skirt & front legs
        roundRectPath(ctx, lx + 4, ly + 6, w - 8, h - 6, 7);
        ctx.fillStyle = '#7C4D25';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Wooden slatted seat
        roundRectPath(ctx, lx + 4, ly, w - 8, h - 7, 7);
        ctx.fillStyle = '#C68B55';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Seat slats
        ctx.strokeStyle = '#8F5B32';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(lx + 7, ly + 9);
        ctx.lineTo(lx + w - 7, ly + 9);
        ctx.moveTo(lx + 7, ly + 17);
        ctx.lineTo(lx + w - 7, ly + 17);
        ctx.moveTo(lx + 7, ly + 25);
        ctx.lineTo(lx + w - 7, ly + 25);
        ctx.stroke();

        // Left & right wooden armrests
        ctx.fillStyle = '#9C6B3B';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        roundRectPath(ctx, lx, ly + 3, 7, h - 9, 3);
        ctx.fill();
        ctx.stroke();
        roundRectPath(ctx, lx + w - 7, ly + 3, 7, h - 9, 3);
        ctx.fill();
        ctx.stroke();

        // Angled 2.5D backrest at local bottom (+y, so front faces NW or NE)
        roundRectPath(ctx, lx + 1, ly + h - 12, w - 2, 11, 4);
        ctx.fillStyle = '#8F5B32';
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'den-l-bench': {
        // Tight per-wing shadows (no dark shadow inside open L-corner)
        ctx.fillStyle = 'rgba(28, 18, 12, 0.22)';
        roundRectPath(ctx, x - 2, y + 7, w + 4, 34, 8);
        ctx.fill();
        roundRectPath(ctx, x + w - 36, y + 7, 36, h, 8);
        ctx.fill();

        // 2.5D upright wooden front skirts
        ctx.fillStyle = '#7C4D25';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        roundRectPath(ctx, x, y + 26, w - 34, 10, 4);
        ctx.fill();
        ctx.stroke();
        roundRectPath(ctx, x + w - 34, y + h - 10, 34, 10, 4);
        ctx.fill();
        ctx.stroke();

        // Unified wooden L-bench frame
        ctx.fillStyle = '#B87D4B';
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.beginPath();
        ctx.moveTo(x + 8, y);
        ctx.lineTo(x + w - 8, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + 8);
        ctx.lineTo(x + w, y + h - 12);
        ctx.quadraticCurveTo(x + w, y + h - 4, x + w - 8, y + h - 4);
        ctx.lineTo(x + w - 26, y + h - 4);
        ctx.quadraticCurveTo(x + w - 34, y + h - 4, x + w - 34, y + h - 12);
        ctx.lineTo(x + w - 34, y + 38);
        ctx.quadraticCurveTo(x + w - 34, y + 30, x + w - 42, y + 30);
        ctx.lineTo(x + 8, y + 30);
        ctx.quadraticCurveTo(x, y + 30, x, y + 22);
        ctx.lineTo(x, y + 8);
        ctx.quadraticCurveTo(x, y, x + 8, y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Wooden plank slat detail
        ctx.strokeStyle = '#8F5B32';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + 7, y + 10);
        ctx.lineTo(x + w - 12, y + 10);
        ctx.moveTo(x + 7, y + 20);
        ctx.lineTo(x + w - 22, y + 20);
        ctx.moveTo(x + w - 12, y + 10);
        ctx.lineTo(x + w - 12, y + h - 9);
        ctx.moveTo(x + w - 22, y + 20);
        ctx.lineTo(x + w - 22, y + h - 9);
        ctx.stroke();
        break;
      }
      case 'planter-box': {
        // 2.5D upright wooden planter front box face
        roundRectPath(ctx, x, y + 6, w, h - 4, 8);
        ctx.fillStyle = '#6E4423';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        roundRectPath(ctx, x, y - 2, w, h - 8, 8);
        ctx.fillStyle = '#8F5B32';
        ctx.fill();
        ctx.stroke();
        roundRectPath(ctx, x + 4, y + 2, w - 8, h - 16, 5);
        ctx.fillStyle = '#4A3123';
        ctx.fill();
        for (let py = y + 18; py < y + h - 14; py += 28) {
          ctx.beginPath();
          ctx.arc(x + w / 2, py, 13, 0, Math.PI * 2);
          ctx.fillStyle = '#36875D';
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(x + w / 2 - 3, py - 3, 6, 0, Math.PI * 2);
          ctx.fillStyle = '#52AC7C';
          ctx.fill();
        }
        break;
      }
      case 'sauna-bench': {
        // 2.5D upright cedar bench skirt & legs
        roundRectPath(ctx, x, y + 6, w, h - 6, 6);
        ctx.fillStyle = '#9C6130';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        roundRectPath(ctx, x, y, w, h - 8, 6);
        ctx.fillStyle = '#D49A5E';
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#9C6130';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x + 6, y + 9);
        ctx.lineTo(x + w - 6, y + 9);
        ctx.moveTo(x + 6, y + 18);
        ctx.lineTo(x + w - 6, y + 18);
        ctx.stroke();
        break;
      }
      case 'sauna-heater': {
        // 2.5D upright stone-heater stove body
        roundRectPath(ctx, x, y + 8, w, h - 8, 7);
        ctx.fillStyle = '#1E293B';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#F97316';
        ctx.fillRect(x + 7, y + h - 10, w - 14, 4);

        roundRectPath(ctx, x, y - 2, w, h - 10, 8);
        ctx.fillStyle = '#334155';
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x + w / 2, y + h / 2 - 4, 10, 0, Math.PI * 2);
        ctx.fillStyle = '#F97316';
        ctx.fill();
        break;
      }
      case 'bed-boy':
      case 'bed-girl': {
        const isGirl = kind === 'bed-girl';
        const pillowOnRight = obs.id.includes('-r') || x > 500;
        // 2.5D upright mattress/bedside skirt along bottom edge
        roundRectPath(ctx, x, y + 6, w, h - 4, 8);
        ctx.fillStyle = isGirl ? '#BE185D' : '#1E293B';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Top bed mattress frame
        roundRectPath(ctx, x, y - 2, w, h - 6, 8);
        ctx.fillStyle = isGirl ? '#F472B6' : '#334155';
        ctx.fill();
        ctx.stroke();
        // Blanket
        roundRectPath(ctx, pillowOnRight ? x + 4 : x + 16, y + 2, w - 20, h - 14, 6);
        ctx.fillStyle = isGirl ? '#FBCFE8' : '#475569';
        ctx.fill();
        ctx.stroke();
        // Pillow
        roundRectPath(ctx, pillowOnRight ? x + w - 19 : x + 5, y + 6, 14, h - 22, 4);
        ctx.fillStyle = '#FFFDF8';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'wardrobe': {
        // 2.5D Boys' Wardrobe with top trim + upright double doors + brass handles
        roundRectPath(ctx, x, y, w, h, 6);
        ctx.fillStyle = '#2B3A4D';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Top beveled roof cap
        roundRectPath(ctx, x + 2, y + 2, w - 4, 11, 4);
        ctx.fillStyle = '#4B607A';
        ctx.fill();
        // Two upright closet doors
        ctx.lineWidth = 1.6;
        roundRectPath(ctx, x + 5, y + 14, w / 2 - 7, h - 18, 2.5);
        ctx.fillStyle = '#3B4D63';
        ctx.fill();
        ctx.stroke();
        roundRectPath(ctx, x + w / 2 + 2, y + 14, w / 2 - 7, h - 18, 2.5);
        ctx.fill();
        ctx.stroke();
        // Brass door knobs
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.arc(x + w / 2 - 6, y + h - 12, 2.2, 0, Math.PI * 2);
        ctx.arc(x + w / 2 + 6, y + h - 12, 2.2, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'vanity': {
        // 2.5D Girls' Vanity Desk + Tall Lighted Wall Mirror rising onto 2.5D bedroom wall
        roundRectPath(ctx, x, y + 14, w, h - 14, 6);
        ctx.fillStyle = '#EC4899';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Drawer fronts on upright desk body
        ctx.lineWidth = 1.5;
        for (const dx of [x + 6, x + w / 2 - 17, x + w - 40]) {
          roundRectPath(ctx, dx, y + 20, 34, h - 25, 2.5);
          ctx.fillStyle = '#F9A8D4';
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFDF8';
          ctx.beginPath();
          ctx.arc(dx + 17, y + h - 11, 2, 0, Math.PI * 2);
          ctx.fill();
        }
        // Tabletop vanity counter
        roundRectPath(ctx, x, y, w, 17, 5);
        ctx.fillStyle = '#FDF2F8';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.stroke();
        // Wall-mounted lighted vanity mirror rising above tabletop
        roundRectPath(ctx, x + 24, y - 24, w - 48, 26, 5);
        ctx.fillStyle = '#F472B6';
        ctx.fill();
        ctx.stroke();
        roundRectPath(ctx, x + 29, y - 20, w - 58, 18, 3);
        ctx.fillStyle = '#E0F2FE';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 36, y - 5);
        ctx.lineTo(x + 48, y - 17);
        ctx.stroke();
        break;
      }
      case 'washer': {
        const leftRunning =
          obs.id === 'laundry-washers' &&
          housemates.some((hm) => hm.isDoingLaundry && hm.activitySpotId === 'spot-laundry-check');
        const rightRunning =
          obs.id === 'laundry-washer-right' &&
          housemates.some((hm) => hm.isDoingLaundry && hm.activitySpotId === 'spot-laundry-right');
        const jitterX = leftRunning || rightRunning ? Math.sin(time * 42) * 0.9 : 0;

        ctx.save();
        ctx.translate(jitterX, 0);
        // 2.5D upright cabinet body under top-load washing machines
        roundRectPath(ctx, x, y + 6, w, h - 4, 8);
        ctx.fillStyle = '#94A3B8';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Top deck surface
        roundRectPath(ctx, x, y - 3, w, h - 9, 8);
        ctx.fillStyle = '#CBD5E1';
        ctx.fill();
        ctx.stroke();

        if (w > h) {
          for (let wx = x + 28; wx + 36 <= x + w - 16; wx += 92) {
            const isActiveUnit = leftRunning && Math.abs(wx - (x + 120)) < 12;
            // Raised rear control console strip
            roundRectPath(ctx, wx, y - 6, 36, 7, 2.5);
            ctx.fillStyle = '#475569';
            ctx.fill();
            ctx.stroke();
            // Upright front washer cabinet face
            roundRectPath(ctx, wx, y + 26, 36, 13, 3);
            ctx.fillStyle = '#E2E8F0';
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#94A3B8';
            ctx.fillRect(wx + 6, y + 31, 24, 3);

            // Top lid surface
            roundRectPath(ctx, wx, y + 1, 36, 26, 5);
            ctx.fillStyle = '#F8FAFC';
            ctx.fill();
            ctx.stroke();

            // Round glass top-load drum lid
            ctx.beginPath();
            ctx.arc(wx + 18, y + 15, 8.5, 0, Math.PI * 2);
            ctx.fillStyle = isActiveUnit ? '#BAE6FD' : '#E2E8F0';
            ctx.fill();
            ctx.lineWidth = 1.6;
            ctx.stroke();

            if (isActiveUnit) {
              // Spinning colorful clothes swirl inside drum
              ctx.save();
              ctx.translate(wx + 18, y + 15);
              ctx.rotate(time * 7);
              ctx.fillStyle = '#60A5FA';
              ctx.beginPath();
              ctx.arc(3.5, 0, 3.2, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#F472B6';
              ctx.beginPath();
              ctx.arc(-3.5, 1.5, 2.8, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }

            // Status LED dot
            ctx.beginPath();
            ctx.arc(wx + 29, y - 2.5, 2, 0, Math.PI * 2);
            ctx.fillStyle = isActiveUnit ? '#22C55E' : '#38BDF8';
            ctx.fill();
            ctx.lineWidth = 2.2;
          }
        } else {
          // Vertical right-wall 2.5D washing machine box
          roundRectPath(ctx, x + 5, y + h - 18, w - 10, 14, 3);
          ctx.fillStyle = '#E2E8F0';
          ctx.fill();
          ctx.stroke();
          roundRectPath(ctx, x + 6, y + 3, w - 12, h - 22, 5);
          ctx.fillStyle = '#F8FAFC';
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(x + w / 2, y + 20, 8.5, 0, Math.PI * 2);
          ctx.fillStyle = rightRunning ? '#BAE6FD' : '#E2E8F0';
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.stroke();

          if (rightRunning) {
            ctx.save();
            ctx.translate(x + w / 2, y + 20);
            ctx.rotate(time * 7.5);
            ctx.fillStyle = '#38BDF8';
            ctx.beginPath();
            ctx.arc(3.2, 0, 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FACC15';
            ctx.beginPath();
            ctx.arc(-3.2, 1.2, 2.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          ctx.beginPath();
          ctx.arc(x + w - 10, y + 8, 2, 0, Math.PI * 2);
          ctx.fillStyle = rightRunning ? '#22C55E' : '#94A3B8';
          ctx.fill();
        }
        ctx.restore();
        break;
      }
      case 'storage-shelf': {
        // 2.5D upright multi-tier supply shelf with wooden crates
        roundRectPath(ctx, x, y + 8, w, h - 6, 5);
        ctx.fillStyle = '#6E4423';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Lower shelf front beam
        ctx.fillStyle = '#8F5B32';
        ctx.fillRect(x + 4, y + 21, w - 8, 5);
        ctx.strokeRect(x + 4, y + 21, w - 8, 5);

        // Top shelf deck
        roundRectPath(ctx, x, y - 4, w, 20, 5);
        ctx.fillStyle = '#B87D4B';
        ctx.fill();
        ctx.stroke();
        // Supply boxes/crates neatly stored on shelf
        for (const [bx, bw, col] of [
          [x + 14, 34, '#D4A36A'],
          [x + 62, 40, '#CBD5E1'],
          [x + 118, 32, '#E2C48D'],
          [x + 162, 28, '#94A3B8'],
        ] as Array<[number, number, string]>) {
          roundRectPath(ctx, bx, y - 1, bw, 14, 3);
          ctx.fillStyle = col;
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
        break;
      }
      case 'plant': {
        const cx = x + w / 2;
        const cy = y + h / 2;
        ctx.beginPath();
        ctx.arc(cx, cy + 3, 18, 0, Math.PI * 2);
        ctx.fillStyle = '#C86D44';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        const leafAngles = [-2.4, -1.5, -0.6, 0.3, 1.2, 2.2, 3.0];
        leafAngles.forEach((ang, i) => {
          ctx.save();
          ctx.translate(cx, cy - 5);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.ellipse(13, 0, 12, 6.5, 0, 0, Math.PI * 2);
          ctx.fillStyle = i % 2 === 0 ? '#36875D' : '#52AC7C';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.restore();
        });
        break;
      }
    }

    ctx.restore();
  }

  private drawBlueCouchBackrest(ctx: CanvasRenderingContext2D, obs: Obstacle): void {
    const { x, y, w, h } = obs;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    roundRectPath(ctx, x + 4, y + h - 20, w - 8, 12, 6);
    ctx.fillStyle = '#1D4ED8';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();
  }

  private drawBedBlanketOverlay(
    ctx: CanvasRenderingContext2D,
    obs: Obstacle,
    hm: { index: number; isSleeping?: boolean },
    time: number,
    isAttract: boolean,
  ): void {
    const { x, y, w, h, kind } = obs;
    const isGirl = kind === 'bed-girl';
    const pillowOnRight = obs.id.includes('-r') || x > 500;
    const swell = Math.sin(time * 2.8 + hm.index) * 0.85;
    const bx = pillowOnRight ? x + 3 : x + 21;
    const bw = w - 24;
    const by = y + 3 - Math.max(0, swell * 0.5);
    const bh = h - 6 + Math.max(0, swell * 0.7);

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Subtle shadow along top edge of kumot over the torso
    ctx.fillStyle = 'rgba(28, 18, 12, 0.16)';
    roundRectPath(ctx, bx + 1, by + 2, bw, bh, 7);
    ctx.fill();

    // Puffed cozy blanket (kumot) covering torso & legs
    roundRectPath(ctx, bx, by, bw, bh, 7);
    ctx.fillStyle = isGirl ? '#FBCFE8' : '#475569';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Soft quilted blanket stripe + folded white top cuff tucked at the chin
    const cuffW = 6;
    const cuffX = pillowOnRight ? bx + bw - cuffW : bx;
    roundRectPath(ctx, cuffX, by + 1, cuffW, bh - 2, 3);
    ctx.fillStyle = isGirl ? '#FFF5F9' : '#E2E8F0';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Gentle blanket fold lines
    ctx.strokeStyle = isGirl ? '#F472B6' : '#64748B';
    ctx.lineWidth = 1.6;
    const lineStart = pillowOnRight ? bx + 7 : bx + 11;
    const lineEnd = pillowOnRight ? bx + bw - 11 : bx + bw - 7;
    ctx.beginPath();
    ctx.moveTo(lineStart, by + bh * 0.36);
    ctx.lineTo(lineEnd, by + bh * 0.36);
    ctx.moveTo(lineStart, by + bh * 0.68);
    ctx.lineTo(lineEnd, by + bh * 0.68);
    ctx.stroke();

    if (!isAttract && hm.isSleeping) {
      const zFloat = (time * 16) % 18;
      const headX = pillowOnRight ? x + w - 12 : x + 12;
      const prevAlpha = ctx.globalAlpha;
      ctx.font = '800 11px Fredoka, Nunito, sans-serif';
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.textAlign = 'center';
      ctx.globalAlpha = prevAlpha * (1 - zFloat / 20);
      ctx.strokeText('Zzz', headX + zFloat * 0.35, y - 6 - zFloat);
      ctx.fillText('Zzz', headX + zFloat * 0.35, y - 6 - zFloat);
      ctx.globalAlpha = prevAlpha;
    }

    ctx.restore();
  }

  private drawCoffeePickup(ctx: CanvasRenderingContext2D, coffee: CoffeePickup, time: number): void {
    const bob = Math.sin(coffee.bobTime * 4.5) * 5;
    const pulse = 1 + Math.sin(time * 6) * 0.1;

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(coffee.x, coffee.y + 4, 22 * pulse, 10 * pulse, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
    ctx.fill();
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.translate(coffee.x, coffee.y - 14 + bob);

    if (coffee.ttl < 2.2 && Math.floor(time * 10) % 2 === 0) {
      ctx.globalAlpha = 0.5;
    }

    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(2, -12);
    ctx.lineTo(7, -23);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-11, -10);
    ctx.lineTo(11, -10);
    ctx.lineTo(8, 12);
    ctx.lineTo(-8, 12);
    ctx.closePath();
    ctx.fillStyle = '#C48A5A';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = INK;
    ctx.stroke();

    ctx.fillStyle = '#FFF8EE';
    ctx.fillRect(-9.5, -9, 19, 6);

    roundRectPath(ctx, -9.5, -1, 19, 7, 2);
    ctx.fillStyle = '#2558D4';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, -10, 11, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = INK;
    roundRectPath(ctx, -28, 17, 56, 13, 4);
    ctx.fill();
    ctx.fillStyle = '#FDE68A';
    ctx.font = '800 8.5px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BOOST +5s', 0, 23.5);

    ctx.restore();
  }

  private drawRarePickup(ctx: CanvasRenderingContext2D, pickup: PowerUpPickup, time: number): void {
    const bob = Math.sin(pickup.bobTime * 4.5) * 5;
    const pulse = 1 + Math.sin(time * 6) * 0.1;

    const ringStyles: Record<PowerUpPickup['kind'], { fill: string; stroke: string; label: string; text: string }> = {
      pizza: { fill: 'rgba(251, 146, 60, 0.28)', stroke: '#EA580C', label: 'CALM 5s', text: '#FDBA74' },
      donut: { fill: 'rgba(244, 114, 182, 0.28)', stroke: '#DB2777', label: 'GHOST 5s', text: '#F9A8D4' },
      tumbler: { fill: 'rgba(56, 189, 248, 0.28)', stroke: '#0284C7', label: 'FREEZE 3s', text: '#BAE6FD' },
      clock: { fill: 'rgba(16, 185, 129, 0.28)', stroke: '#059669', label: '+10s TIME', text: '#A7F3D0' },
    };
    const st = ringStyles[pickup.kind];

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(pickup.x, pickup.y + 4, 22 * pulse, 10 * pulse, 0, 0, Math.PI * 2);
    ctx.fillStyle = st.fill;
    ctx.fill();
    ctx.strokeStyle = st.stroke;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.translate(pickup.x, pickup.y - 14 + bob);

    if (pickup.ttl < 2.2 && Math.floor(time * 10) % 2 === 0) {
      ctx.globalAlpha = 0.5;
    }

    if (pickup.kind === 'pizza') {
      // Pepperoni pizza slice
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.lineTo(-12, -10);
      ctx.quadraticCurveTo(0, -15, 12, -10);
      ctx.closePath();
      ctx.fillStyle = '#FACC15';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // Golden crust
      ctx.beginPath();
      ctx.moveTo(-12, -10);
      ctx.quadraticCurveTo(0, -15, 12, -10);
      ctx.lineTo(10, -5);
      ctx.quadraticCurveTo(0, -9, -10, -5);
      ctx.closePath();
      ctx.fillStyle = '#D97706';
      ctx.fill();
      ctx.stroke();

      // Pepperoni
      for (const [px, py] of [[-3, -2], [3.5, 0], [0, 5]]) {
        ctx.beginPath();
        ctx.arc(px, py, 2.3, 0, Math.PI * 2);
        ctx.fillStyle = '#DC2626';
        ctx.fill();
      }
    } else if (pickup.kind === 'donut') {
      // Pink glazed donut with sprinkles
      ctx.beginPath();
      ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
      ctx.fillStyle = '#E5A96D';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = INK;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, -1, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#F472B6';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = '#FFF8EA';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // Sprinkles
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      for (const [sx, sy, col] of [
        [-6, -5, '#FDE047'],
        [5, -6, '#38BDF8'],
        [6, 4, '#FFFFFF'],
        [-5, 5, '#34D399'],
      ] as const) {
        ctx.strokeStyle = col;
        ctx.beginPath();
        ctx.moveTo(sx - 1.5, sy);
        ctx.lineTo(sx + 1.5, sy - 1);
        ctx.stroke();
      }
    } else if (pickup.kind === 'tumbler') {
      // Insulated icy tumbler with straw
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(5, -22);
      ctx.stroke();

      roundRectPath(ctx, -9, -11, 18, 23, 4);
      ctx.fillStyle = '#38BDF8';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = INK;
      ctx.stroke();

      roundRectPath(ctx, -10.5, -13, 21, 5, 2.5);
      ctx.fillStyle = '#E0F2FE';
      ctx.fill();
      ctx.stroke();

      // Snowflake emblem
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(0, 6);
      ctx.moveTo(-4.5, -1.5);
      ctx.lineTo(4.5, 3.5);
      ctx.moveTo(-4.5, 3.5);
      ctx.lineTo(4.5, -1.5);
      ctx.stroke();
    } else {
      // Classic green/gold alarm clock (+10s)
      ctx.beginPath();
      ctx.arc(-8, -11, 4.2, 0, Math.PI * 2);
      ctx.arc(8, -11, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = '#FBBF24';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = INK;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#10B981';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 8.8, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFDF8';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -5.5);
      ctx.moveTo(0, 0);
      ctx.lineTo(4.5, 1.5);
      ctx.stroke();
    }

    ctx.fillStyle = INK;
    roundRectPath(ctx, -30, 17, 60, 13, 4);
    ctx.fill();
    ctx.fillStyle = st.text;
    ctx.font = '800 8px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.label, 0, 23.5);

    ctx.restore();
  }

  private drawPlayer(
    ctx: CanvasRenderingContext2D,
    p: PlayerEntity,
    time: number,
    playerSkinId?: string,
  ): void {
    const isMangKanor = playerSkinId === 'ronnie-mang-kanor';
    const isWhiteJacket = playerSkinId === 'ronnie-can-i-have-a-hug';
    const ronnieArmStyle: 'classic' | 'shirtless' | 'white-jacket' = isMangKanor
      ? 'shirtless'
      : isWhiteJacket
        ? 'white-jacket'
        : 'classic';
    const pantsFar = isWhiteJacket ? '#111215' : '#1E3A8A';
    const pantsNear = isWhiteJacket ? '#1F2024' : '#254275';
    const inBed = Boolean(p.inBed);
    const isLying = Boolean(p.isLying);
    const isSleeping = Boolean(p.isSleeping || inBed);
    const isSeated = Boolean(p.isSeated && !inBed && !isLying);
    const isTreadmill = Boolean(p.onTreadmill && !isSeated && !inBed && !isLying);
    const speedFactor = p.isRunning || p.turboTimer > 0 || isTreadmill ? 1 : 0.6;
    const isHug = p.hugTimer > 0;
    const isEmbrace = Boolean(isHug && p.hugTargetId);
    const hugProgress = isHug
      ? Math.max(0, Math.min(1, 1 - p.hugTimer / Math.max(0.01, p.hugDuration)))
      : 0;
    const squeeze = isEmbrace
      ? Math.sin(hugProgress * Math.PI) * (0.82 + 0.18 * Math.sin(hugProgress * Math.PI * 3))
      : 0;
    const activeRun = !isSeated && !inBed && !isLying && (p.isMoving || isTreadmill);
    const cadence = isTreadmill ? 14 : 11;
    const swing = activeRun ? Math.sin(p.animTime * cadence) * speedFactor : 0;
    const idleBob = Math.sin(time * 4.2) * (isSeated ? 0.6 : 1.6);
    const seatDrop = isSeated ? 10 : 0;
    const bob = isLying || inBed
      ? Math.sin(time * 2.8) * 0.7
      : isEmbrace
        ? -squeeze * 2.2
        : (activeRun
            ? Math.abs(Math.sin(p.animTime * cadence)) * (p.isRunning || isTreadmill ? -4.5 : -2.5)
            : idleBob) + seatDrop;
    const squashX = isEmbrace ? 1 + squeeze * 0.06 : isHug ? 1.07 : 1;
    const squashY = isEmbrace ? 1 - squeeze * 0.05 : isHug ? 0.94 : 1;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (p.invisibleTimer > 0) {
      ctx.globalAlpha = 0.44 + Math.sin(time * 12) * 0.08;
    }

    if (!isLying && !inBed && !isSeated) {
      ctx.beginPath();
      ctx.ellipse(0, 1, 21, 7.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(43, 27, 18, 0.26)';
      ctx.fill();
    } else if (isSeated) {
      ctx.beginPath();
      ctx.ellipse(0, -4, 17, 5.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(43, 27, 18, 0.22)';
      ctx.fill();
    }

    if ((p.shieldCharges ?? 0) > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 6.5);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, -34, 30 + pulse * 3, 42 + pulse * 3, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(251, 191, 36, ${0.12 + pulse * 0.08})`;
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = `rgba(245, 158, 11, ${0.65 + pulse * 0.3})`;
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -time * 28;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.save();
    if (inBed) {
      const pillowRight = p.direction === 'right';
      ctx.translate(pillowRight ? -24 : 24, 2 + bob * 0.5);
      ctx.rotate(pillowRight ? Math.PI / 2 : -Math.PI / 2);
    } else if (isLying) {
      ctx.translate(-16, bob);
      ctx.rotate(Math.PI / 2);
    } else {
      ctx.translate(0, bob);
    }
    const baseScale = inBed ? 0.78 : 0.86;
    ctx.scale(squashX * baseScale, squashY * baseScale);
    if (isEmbrace) {
      const leanDir = p.direction === 'left' ? -1 : 1;
      ctx.rotate(leanDir * squeeze * 0.11);
    }
    ctx.translate(-40, -90);

    const legDeg = isEmbrace || isSeated || inBed || isLying ? 0 : swing * (isTreadmill ? 24 : 19);
    const dir = p.direction;
    const isSide = !isLying && !inBed && (dir === 'left' || dir === 'right');
    const isBack = !isLying && !inBed && !isEmbrace && dir === 'back';
    const curlPhase = p.isLiftingDumbbell ? Math.sin(time * 7.2) * 0.5 + 0.5 : 0;
    const eatPhase = p.isEating ? Math.max(0, Math.sin(time * 6.8)) : 0;
    const washSway = p.isWashingDishes ? Math.sin(time * 10) * 14 : 0;
    const showMop =
      Boolean(p.hasMop) &&
      !inBed &&
      !isLying &&
      !isSeated &&
      !isTreadmill &&
      !isSleeping &&
      !isEmbrace &&
      !isHug &&
      !p.isLiftingDumbbell &&
      !p.isCooking &&
      !p.isEating &&
      !p.isWashingDishes &&
      !p.isDoingLaundry;
    const atkTimer = p.mopAttackTimer ?? 0;
    const atkDur = Math.max(0.01, p.mopAttackDuration ?? 0.34);
    const isMopSwing = showMop && atkTimer > 0;
    const atkProg = isMopSwing ? Math.max(0, Math.min(1, 1 - atkTimer / atkDur)) : 0;
    const mopIdleSweep = showMop
      ? activeRun
        ? Math.sin(p.animTime * 4.8) * speedFactor
        : Math.sin(time * 2.8) * 0.25
      : 0;

    if (isSide) {
      const flip = dir === 'left' ? -1 : 1;
      ctx.save();
      ctx.translate(40, 0);
      ctx.scale(flip, 1);
      if (isTreadmill && !isEmbrace) {
        ctx.translate(0, 62);
        ctx.rotate(0.08);
        ctx.translate(0, -62);
      }
      ctx.translate(-40, 0);

      let sideMopX = 51 + mopIdleSweep * 3.0;
      let sideMopY = 60;
      let sideMopRot = -0.58 + mopIdleSweep * 0.2;
      const sideWindStartRot = 2.28;
      if (isMopSwing) {
        if (atkProg < 0.24) {
          const w = atkProg / 0.24;
          const windEase = 1 - Math.pow(1 - w, 2);
          sideMopX = 51 - windEase * 7;
          sideMopY = 60 - windEase * 14;
          sideMopRot = -0.58 + windEase * (sideWindStartRot + 0.58);
        } else {
          const s = (atkProg - 0.24) / 0.76;
          const swingEase = 1 - Math.pow(1 - s, 3);
          sideMopX = 44 + swingEase * 13;
          sideMopY = 46 + swingEase * 15;
          sideMopRot = sideWindStartRot + swingEase * 3.32;
        }
      }
      const sideMopPoint = (s: number): [number, number] => [
        sideMopX - Math.sin(sideMopRot) * s,
        sideMopY + Math.cos(sideMopRot) * s,
      ];

      if (isEmbrace) {
        this.drawRonnieArm(ctx, 43, 52, -72 - squeeze * 18, 0, 17, ronnieArmStyle);
      } else if (p.isLiftingDumbbell) {
        this.drawRonnieArm(ctx, 43, 52, -24 - curlPhase * 74, 0, 14, ronnieArmStyle, true, false);
      } else if (showMop) {
        const [farGripX, farGripY] = sideMopPoint(-6);
        this.drawRonnieArmTo(ctx, 43, 52, farGripX, farGripY, ronnieArmStyle);
      }

      if (isSeated) {
        // Bent-knee side seated pose (far leg slightly tucked behind near leg)
        roundRectPath(ctx, 34, 69, 12.5, 6.8, 3.2);
        ctx.fillStyle = pantsFar;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 42, 71, 6.2, 8.2, 2.8);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(47, 80, 6.2, 3.4, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#E2E8F0';
        ctx.fill();
        ctx.stroke();

        roundRectPath(ctx, 31, 69, 13.5, 7, 3.2);
        ctx.fillStyle = pantsNear;
        ctx.fill();
        ctx.stroke();
        roundRectPath(ctx, 39.5, 71, 6.6, 8.5, 3);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(43.5, 80.5, 6.4, 3.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.stroke();
      } else {
        this.drawLeg(ctx, 35, 72, -legDeg, pantsFar, '#E2E8F0');
        this.drawLeg(ctx, 39, 72, legDeg, pantsNear, '#FFFFFF');
      }

      if (isMangKanor) {
        // Bare chest side torso + dark blue waistband
        roundRectPath(ctx, 29, 48, 22, 26, 6);
        ctx.fillStyle = '#FED7AA';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(29, 66);
        ctx.lineTo(51, 66);
        ctx.lineTo(51, 69);
        ctx.quadraticCurveTo(51, 74, 45, 74);
        ctx.lineTo(35, 74);
        ctx.quadraticCurveTo(29, 74, 29, 69);
        ctx.closePath();
        ctx.fillStyle = '#254275';
        ctx.fill();
        roundRectPath(ctx, 29, 48, 22, 26, 6);
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Side pec / nipple hint
        ctx.fillStyle = '#D49A6A';
        ctx.beginPath();
        ctx.arc(46.5, 55.5, 1.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#D49A6A';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(43.5, 57.6);
        ctx.quadraticCurveTo(46.5, 59, 49.5, 57.6);
        ctx.stroke();
      } else if (isWhiteJacket) {
        // Thick white puffer jacket + black pants waistband
        roundRectPath(ctx, 28, 47.5, 24, 26.5, 6.5);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        // Quilted puffer ribs
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.7;
        for (const qy of [54.5, 60.5, 66.5]) {
          ctx.beginPath();
          ctx.moveTo(29.5, qy);
          ctx.lineTo(50.5, qy);
          ctx.stroke();
        }
        // Subtle black pants peek at hem
        ctx.fillStyle = '#1F2024';
        ctx.fillRect(30, 71, 20, 3);
        roundRectPath(ctx, 28, 47.5, 24, 26.5, 6.5);
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Puffy stand collar
        roundRectPath(ctx, 29.5, 45.5, 21, 6, 3);
        ctx.fillStyle = '#F1F5F9';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.stroke();
      } else {
        roundRectPath(ctx, 29, 48, 22, 26, 6);
        ctx.fillStyle = '#1D4ED8';
        ctx.fill();
        ctx.fillStyle = '#60A5FA';
        ctx.fillRect(29, 54, 22, 4.5);
        ctx.fillRect(29, 63, 22, 4.5);
        roundRectPath(ctx, 29, 48, 22, 26, 6);
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = INK;
        ctx.stroke();

        roundRectPath(ctx, 30, 46, 20, 6, 3);
        ctx.fillStyle = '#172554';
        ctx.fill();
        ctx.stroke();
      }

      if (p.isWashingDishes) {
        const scrubX = Math.sin(time * 10) * 2;
        ctx.save();
        ctx.translate(54 + scrubX, 65);
        ctx.beginPath();
        ctx.ellipse(0, 0, 6.5, 7.5, -0.25, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.restore();
      }

      if (showMop) {
        if (isMopSwing && atkProg >= 0.24) {
          ctx.save();
          ctx.translate(sideMopX, sideMopY);
          ctx.beginPath();
          ctx.arc(0, 0, 33, sideWindStartRot + Math.PI / 2, sideMopRot + Math.PI / 2, false);
          ctx.strokeStyle = `rgba(254, 240, 138, ${0.92 - atkProg * 0.45})`;
          ctx.lineWidth = 10 * (1 - atkProg * 0.42);
          ctx.stroke();
          ctx.restore();
        }
        this.drawMopProp(ctx, sideMopX, sideMopY, sideMopRot);
        const [nearGripX, nearGripY] = sideMopPoint(7);
        this.drawRonnieArmTo(ctx, 41, 54, nearGripX, nearGripY, ronnieArmStyle);
      } else {
        const armRot = isEmbrace
          ? -78 - squeeze * 14
          : isHug
            ? -68
            : p.isLiftingDumbbell
              ? -28 - curlPhase * 76
              : p.isEating
                ? -(48 + eatPhase * 52)
                : p.isWashingDishes
                  ? -62 + washSway * 0.9
                  : p.isDoingLaundry
                    ? -46 - Math.sin(time * 8) * 14
                    : isSeated
                      ? -32
                      : isTreadmill
                        ? -swing * 34
                        : -swing * 22;
        this.drawRonnieArm(
          ctx,
          41,
          54,
          armRot,
          0,
          isEmbrace ? 18 : 15,
          ronnieArmStyle,
          Boolean(p.isLiftingDumbbell),
          Boolean(p.isEating),
        );
      }

      ctx.save();
      ctx.translate(1, -2);
      ctx.beginPath();
      ctx.ellipse(40, 30, 19.5, 17, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#FED7AA';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = INK;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(21, 31);
      ctx.bezierCurveTo(16, 15, 25, 4, 41, 4);
      ctx.bezierCurveTo(54, 4, 62, 13, 59, 23);
      ctx.bezierCurveTo(55, 19, 49, 17, 45, 21);
      ctx.bezierCurveTo(40, 17, 34, 21, 32, 28);
      ctx.bezierCurveTo(27, 32, 22, 33, 21, 31);
      ctx.closePath();
      ctx.fillStyle = '#241F1D';
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(34, 32, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = '#FED7AA';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();

      if (isSleeping && !isHug) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.arc(49.5, 29.5, 3.2, 0.15, Math.PI - 0.15);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(51.5, 35.5);
        ctx.quadraticCurveTo(48, 37, 45.5, 35.5);
        ctx.stroke();
      } else {
        if (isHug) {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(50, 29, 3.5, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#23160E';
          ctx.beginPath();
          ctx.arc(49.5, 29, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(50.6, 27.6, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(45, 23.5);
        ctx.quadraticCurveTo(49.5, 21.5, 54, 23.5);
        ctx.stroke();

        ctx.fillStyle = isEmbrace ? 'rgba(255, 92, 118, 0.72)' : 'rgba(255, 118, 128, 0.55)';
        ctx.beginPath();
        ctx.ellipse(47, 34, 3.8, 2.3, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(52, 35.5);
        ctx.quadraticCurveTo(47.5, isHug ? 40 : 37.5, 44.5, 35.5);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.stroke();
      }

      ctx.restore();
      ctx.restore();
    } else if (isBack) {
      let backMopX = 25 + mopIdleSweep * 1.4;
      let backMopY = 58 + mopIdleSweep * 1.1;
      let backMopRot = 0.54 + mopIdleSweep * 0.12;
      const backWindRot = 2.25;
      if (isMopSwing) {
        if (atkProg < 0.24) {
          const w = atkProg / 0.24;
          const windEase = 1 - Math.pow(1 - w, 2);
          backMopX = 25 + windEase * 1;
          backMopY = 58 - windEase * 13;
          backMopRot = 0.54 + windEase * (backWindRot - 0.54);
        } else {
          const s = (atkProg - 0.24) / 0.76;
          const swingEase = 1 - Math.pow(1 - s, 3);
          backMopX = 26 + swingEase * 29;
          backMopY = 45 - Math.sin(swingEase * Math.PI) * 7 + swingEase * 5;
          backMopRot = backWindRot + swingEase * 2.7;
        }
      }
      const backMopPoint = (s: number): [number, number] => [
        backMopX - Math.sin(backMopRot) * s,
        backMopY + Math.cos(backMopRot) * s,
      ];

      // Draw mop behind the ENTIRE back character sprite (legs, torso, arms & head — "nakatalikod")
      if (showMop) {
        if (isMopSwing && atkProg >= 0.24) {
          ctx.save();
          ctx.translate(backMopX, backMopY);
          ctx.beginPath();
          ctx.arc(0, 0, 33, backWindRot + Math.PI / 2, backMopRot + Math.PI / 2, false);
          ctx.strokeStyle = `rgba(254, 240, 138, ${0.92 - atkProg * 0.45})`;
          ctx.lineWidth = 10 * (1 - atkProg * 0.42);
          ctx.stroke();
          ctx.restore();
        }
        this.drawMopProp(ctx, backMopX, backMopY, backMopRot);
      }

      if (isSeated) {
        for (const lx of [30, 42]) {
          roundRectPath(ctx, lx, 70, 8.5, 7.5, 3.2);
          ctx.fillStyle = pantsNear;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(lx + 4.2, 78.2, 5.6, 2.8, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#E2E8F0';
          ctx.fill();
          ctx.stroke();
        }
      } else {
        this.drawLeg(ctx, 30, 72, legDeg, pantsNear, '#E2E8F0');
        this.drawLeg(ctx, 41, 72, -legDeg, pantsNear, '#E2E8F0');
      }

      if (showMop) {
        if (isMopSwing) {
          if (atkProg < 0.24) {
            const [lgx, lgy] = backMopPoint(-1);
            this.drawRonnieArmTo(ctx, 26, 53, Math.min(26, lgx), lgy, ronnieArmStyle);
            const [rgx, rgy] = [57, 57 - (atkProg / 0.24) * 6];
            this.drawRonnieArmTo(ctx, 54, 53, rgx, rgy, ronnieArmStyle);
          } else {
            const s = (atkProg - 0.24) / 0.76;
            const swingEase = 1 - Math.pow(1 - s, 3);
            const [lgx, lgy] = [24 - Math.sin(swingEase * Math.PI) * 5, 46 + swingEase * 12];
            this.drawRonnieArmTo(ctx, 26, 53, lgx, lgy, ronnieArmStyle);
            const [rgx, rgy] = backMopPoint(3);
            this.drawRonnieArmTo(ctx, 54, 53, Math.max(52, rgx), rgy, ronnieArmStyle);
          }
        } else {
          const [lgx, lgy] = backMopPoint(-1);
          this.drawRonnieArmTo(ctx, 26, 53, Math.min(26, lgx), lgy, ronnieArmStyle);
          this.drawRonnieArm(ctx, 55, 53, -swing * 18, 1, 15, ronnieArmStyle, false, false, false);
        }
      } else {
        const armL = isHug
          ? 64
          : isSeated
            ? 12
            : p.isCooking
              ? 24
              : p.isDoingLaundry
                ? 28 + Math.sin(time * 8) * 14
                : swing * (isTreadmill ? 28 : 18);
        const armR = isHug
          ? -64
          : p.isCooking
            ? -112 + Math.sin(time * 9.5) * 18
            : p.isEating
              ? -(46 + eatPhase * 52)
              : isSeated
                ? -12
                : p.isDoingLaundry
                  ? -28 - Math.sin(time * 8) * 14
                  : -swing * (isTreadmill ? 28 : 18);
        this.drawRonnieArm(ctx, 25, 53, armL, -1, 15, ronnieArmStyle, Boolean(p.isLiftingDumbbell), false);
        this.drawRonnieArm(ctx, 55, 53, armR, 1, 15, ronnieArmStyle, Boolean(p.isLiftingDumbbell), Boolean(p.isEating), Boolean(p.isCooking));
      }

      if (isMangKanor) {
        roundRectPath(ctx, 25, 48, 30, 26, 6);
        ctx.fillStyle = '#FED7AA';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(25, 66);
        ctx.lineTo(55, 66);
        ctx.lineTo(55, 69);
        ctx.quadraticCurveTo(55, 74, 49, 74);
        ctx.lineTo(31, 74);
        ctx.quadraticCurveTo(25, 74, 25, 69);
        ctx.closePath();
        ctx.fillStyle = '#254275';
        ctx.fill();
        roundRectPath(ctx, 25, 48, 30, 26, 6);
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else if (isWhiteJacket) {
        roundRectPath(ctx, 23.5, 47.5, 33, 26.5, 6.5);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.7;
        for (const qy of [54.5, 60.5, 66.5]) {
          ctx.beginPath();
          ctx.moveTo(25, qy);
          ctx.lineTo(55, qy);
          ctx.stroke();
        }
        ctx.fillStyle = '#1F2024';
        ctx.fillRect(26, 71, 28, 3);
        roundRectPath(ctx, 23.5, 47.5, 33, 26.5, 6.5);
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 29, 45.5, 22, 5.5, 3);
        ctx.fillStyle = '#F1F5F9';
        ctx.fill();
        ctx.lineWidth = 2.1;
        ctx.stroke();
      } else {
        roundRectPath(ctx, 25, 48, 30, 26, 6);
        ctx.fillStyle = '#1D4ED8';
        ctx.fill();
        ctx.fillStyle = '#60A5FA';
        ctx.fillRect(25, 54, 30, 4.5);
        ctx.fillRect(25, 63, 30, 4.5);
        roundRectPath(ctx, 25, 48, 30, 26, 6);
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = INK;
        ctx.stroke();
      }

      ctx.fillStyle = '#FED7AA';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(19, 30, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(61, 30, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(40, 27, 22, 19, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#1F1B19';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 244, 224, 0.14)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(34, 22, 7, Math.PI * 1.15, Math.PI * 1.75);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(47, 22, 6, Math.PI * 1.25, Math.PI * 1.85);
      ctx.stroke();
    } else {
      if (inBed) {
        // Legs tucked cozily under bed kumot
      } else if (isSeated) {
        for (const lx of [30, 42]) {
          roundRectPath(ctx, lx, 70, 8.5, 8, 3.5);
          ctx.fillStyle = pantsNear;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = INK;
          ctx.stroke();

          ctx.beginPath();
          ctx.ellipse(lx + 4.2, 78.5, 6.2, 3.5, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      } else {
        this.drawLeg(ctx, 30, 72, legDeg, pantsNear, '#FFFFFF');
        this.drawLeg(ctx, 41, 72, isLying ? 0 : -legDeg, pantsNear, '#FFFFFF');
      }

      let frontMopX = 41 + mopIdleSweep * 2.6;
      let frontMopY = 63;
      let frontMopRot = -0.92 + mopIdleSweep * 0.16;
      const frontWindRot = -2.68;
      if (isMopSwing) {
        if (atkProg < 0.24) {
          const w = atkProg / 0.24;
          const windEase = 1 - Math.pow(1 - w, 2);
          frontMopX = 41 + windEase * 10;
          frontMopY = 63 - windEase * 16;
          frontMopRot = -0.92 - windEase * (2.68 - 0.92);
        } else {
          const s = (atkProg - 0.24) / 0.76;
          const swingEase = 1 - Math.pow(1 - s, 3);
          frontMopX = 51 - swingEase * 13;
          frontMopY = 47 + swingEase * 17;
          frontMopRot = frontWindRot + swingEase * 3.53;
        }
      }
      const frontMopPoint = (s: number): [number, number] => [
        frontMopX - Math.sin(frontMopRot) * s,
        frontMopY + Math.cos(frontMopRot) * s,
      ];

      if (!showMop) {
        const armL = inBed || isLying
          ? 6
          : isHug
            ? 68
            : p.isWashingDishes
              ? -34 + washSway
              : p.isDoingLaundry
                ? -22 + Math.sin(time * 8) * 16
                : p.isLiftingDumbbell
                  ? 22 + curlPhase * 82
                  : isSeated
                    ? 12
                    : 14 + swing * (isTreadmill ? 28 : 18);
        const armR = inBed || isLying
          ? -6
          : isHug
            ? -68
            : p.isEating
              ? -(46 + eatPhase * 54)
              : p.isWashingDishes
                ? 34 + washSway
                : p.isDoingLaundry
                  ? 22 - Math.sin(time * 8) * 16
                  : p.isLiftingDumbbell
                    ? -(22 + curlPhase * 82)
                    : isSeated
                      ? -12
                      : -14 - swing * (isTreadmill ? 28 : 18);
        this.drawRonnieArm(ctx, 25, 53, armL, -1, 15, ronnieArmStyle, Boolean(p.isLiftingDumbbell), false);
        this.drawRonnieArm(ctx, 55, 53, armR, 1, 15, ronnieArmStyle, Boolean(p.isLiftingDumbbell), Boolean(p.isEating));
      }

      if (isMangKanor) {
        // Shirtless Mang Kanor bare chest + blue pants waistband
        roundRectPath(ctx, 25, 48, 30, 26, 6);
        ctx.fillStyle = '#FED7AA';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(25, 66);
        ctx.lineTo(55, 66);
        ctx.lineTo(55, 69);
        ctx.quadraticCurveTo(55, 74, 49, 74);
        ctx.lineTo(31, 74);
        ctx.quadraticCurveTo(25, 74, 25, 69);
        ctx.closePath();
        ctx.fillStyle = '#254275';
        ctx.fill();
        roundRectPath(ctx, 25, 48, 30, 26, 6);
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Nipple dots, pec arcs & oval navel
        ctx.fillStyle = '#D49A6A';
        ctx.beginPath();
        ctx.arc(32, 55.2, 1.4, 0, Math.PI * 2);
        ctx.arc(48, 55.2, 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(40, 62.6, 1.1, 1.4, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#D49A6A';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(29, 57.5);
        ctx.quadraticCurveTo(32, 59.5, 35, 57.5);
        ctx.moveTo(45, 57.5);
        ctx.quadraticCurveTo(48, 59.5, 51, 57.5);
        ctx.stroke();
      } else if (isWhiteJacket) {
        // Thick white puffer jacket ("Can I Have a Hug?") + dark inner collar & black pants
        roundRectPath(ctx, 23.5, 47.5, 33, 26.5, 6.5);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        // Horizontal quilted puffer seams
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.7;
        for (const qy of [54.5, 60.5, 66.5]) {
          ctx.beginPath();
          ctx.moveTo(25, qy);
          ctx.lineTo(55, qy);
          ctx.stroke();
        }
        // Center jacket zipper placket + dark inner tee peek
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(40, 50);
        ctx.lineTo(40, 71);
        ctx.stroke();
        ctx.fillStyle = '#1F2024';
        ctx.fillRect(26, 71, 28, 3);
        roundRectPath(ctx, 23.5, 47.5, 33, 26.5, 6.5);
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Thick stand puffer collar & dark inner shirt V
        ctx.beginPath();
        ctx.moveTo(31, 47.5);
        ctx.lineTo(36, 53.5);
        ctx.lineTo(40, 50.5);
        ctx.lineTo(44, 53.5);
        ctx.lineTo(49, 47.5);
        ctx.closePath();
        ctx.fillStyle = '#1F2024';
        ctx.fill();
        ctx.lineWidth = 1.9;
        ctx.stroke();
        // Cozy jacket side pocket slits
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(27.5, 63);
        ctx.lineTo(31, 68);
        ctx.moveTo(52.5, 63);
        ctx.lineTo(49, 68);
        ctx.stroke();
      } else {
        roundRectPath(ctx, 25, 48, 30, 26, 6);
        ctx.fillStyle = '#1D4ED8';
        ctx.fill();
        ctx.fillStyle = '#60A5FA';
        ctx.fillRect(25, 54, 30, 4.5);
        ctx.fillRect(25, 63, 30, 4.5);
        roundRectPath(ctx, 25, 48, 30, 26, 6);
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(31, 48);
        ctx.lineTo(35, 54);
        ctx.lineTo(40, 50);
        ctx.lineTo(45, 54);
        ctx.lineTo(49, 48);
        ctx.closePath();
        ctx.fillStyle = '#172554';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(40, 56, 1.8, 0, Math.PI * 2);
        ctx.fillStyle = '#FBBF24';
        ctx.fill();
      }

      if (showMop) {
        if (isMopSwing && atkProg >= 0.24) {
          ctx.save();
          ctx.translate(frontMopX, frontMopY);
          ctx.beginPath();
          ctx.arc(0, 0, 33, frontWindRot + Math.PI / 2, frontMopRot + Math.PI / 2, false);
          ctx.strokeStyle = `rgba(254, 240, 138, ${0.92 - atkProg * 0.45})`;
          ctx.lineWidth = 10 * (1 - atkProg * 0.42);
          ctx.stroke();
          ctx.restore();
        }
        this.drawMopProp(ctx, frontMopX, frontMopY, frontMopRot);
        const [lgx, lgy] = frontMopPoint(-11);
        const [rgx, rgy] = frontMopPoint(7);
        this.drawRonnieArmTo(ctx, 25, 53, lgx, lgy, ronnieArmStyle);
        this.drawRonnieArmTo(ctx, 55, 53, rgx, rgy, ronnieArmStyle);
      }

      if (p.isWashingDishes) {
        const scrubX = Math.sin(time * 10) * 2.5;
        ctx.save();
        ctx.translate(40 + scrubX, 68);
        ctx.beginPath();
        ctx.ellipse(0, 0, 8.5, 6.5, 0.15, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(0, -2);
      ctx.fillStyle = '#FED7AA';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(19, 31, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(61, 31, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(40, 30, 21, 17, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#FED7AA';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(18, 28);
      ctx.bezierCurveTo(14, 15, 22, 6, 31, 9);
      ctx.bezierCurveTo(35, 3, 45, 3, 49, 9);
      ctx.bezierCurveTo(58, 6, 66, 15, 62, 28);
      ctx.quadraticCurveTo(59, 19, 53, 21);
      ctx.quadraticCurveTo(48, 16, 43, 21);
      ctx.quadraticCurveTo(38, 16, 33, 21);
      ctx.quadraticCurveTo(27, 17, 23, 22);
      ctx.quadraticCurveTo(19, 23, 18, 28);
      ctx.closePath();
      ctx.fillStyle = '#231E1C';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.stroke();

      if (isSleeping && !isHug) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.arc(31, 29.5, 3.3, 0.15, Math.PI - 0.15);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(49, 29.5, 3.3, 0.15, Math.PI - 0.15);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(36, 35.2);
        ctx.quadraticCurveTo(40, 37, 44, 35.2);
        ctx.stroke();
      } else {
        if (isHug) {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(31, 30, 3.6, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(49, 30, 3.6, Math.PI * 1.1, Math.PI * 1.9);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#23160E';
          ctx.beginPath();
          ctx.arc(31, 29.5, 3.8, 0, Math.PI * 2);
          ctx.arc(49, 29.5, 3.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(32.2, 28, 1.35, 0, Math.PI * 2);
          ctx.arc(50.2, 28, 1.35, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(26, 23.5);
        ctx.quadraticCurveTo(31, 22, 35, 24);
        ctx.moveTo(54, 23.5);
        ctx.quadraticCurveTo(49, 22, 45, 24);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 118, 128, 0.58)';
        ctx.beginPath();
        ctx.ellipse(24.5, 33.5, 3.6, 2.3, 0, 0, Math.PI * 2);
        ctx.ellipse(55.5, 33.5, 3.6, 2.3, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        if (isHug) {
          ctx.arc(40, 34.5, 4.4, 0, Math.PI);
          ctx.fillStyle = '#E11D48';
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.moveTo(35.5, 34.5);
          ctx.quadraticCurveTo(40, 38, 44.5, 34.5);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    ctx.restore();

    if (isEmbrace) {
      const heartX = p.direction === 'left' ? -10 : 10;
      const heartY = -78 - squeeze * 9;
      const heartSize = 15 + squeeze * 7;
      ctx.save();
      ctx.translate(heartX, heartY);
      drawHeartPath(ctx, 0, 0, heartSize);
      ctx.fillStyle = '#E83663';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.restore();
    }

    if (p.stunTimer > 0) {
      for (let i = 0; i < 3; i++) {
        const ang = time * 8.5 + (i * Math.PI * 2) / 3;
        const sx = Math.cos(ang) * 20;
        const sy = -74 + Math.sin(ang) * 5;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.fillStyle = '#FBBF24';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    if (!inBed && (p.stamina < 99.5 || p.turboTimer > 0)) {
      const bw = 42;
      const bh = 5;
      const bx = -bw / 2;
      const by = 10;
      roundRectPath(ctx, bx - 1, by - 1, bw + 2, bh + 2, 3);
      ctx.fillStyle = 'rgba(43, 27, 18, 0.72)';
      ctx.fill();

      const ratio = p.turboTimer > 0 ? 1 : Math.max(0, p.stamina / 100);
      if (ratio > 0) {
        roundRectPath(ctx, bx, by, bw * ratio, bh, 2.5);
        ctx.fillStyle =
          p.turboTimer > 0 ? '#FBBF24' : p.staminaExhausted ? '#EF4444' : '#34D399';
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawRonnieArm(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    deg: number,
    side: -1 | 0 | 1,
    length = 15,
    armStyle: 'classic' | 'shirtless' | 'white-jacket' = 'classic',
    withDumbbell = false,
    withFork = false,
    withSpatula = false,
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((deg * Math.PI) / 180);
    const armW = armStyle === 'white-jacket' ? 10 : 9;
    const ox = side === -1 ? -(armW - 2.5) : side === 1 ? -2.5 : -armW / 2;
    roundRectPath(ctx, ox, 0, armW, length, 4.2);
    ctx.fillStyle =
      armStyle === 'shirtless' ? '#FED7AA' : armStyle === 'white-jacket' ? '#F8FAFC' : '#1D4ED8';
    ctx.fill();
    if (armStyle === 'classic') {
      ctx.fillStyle = '#60A5FA';
      ctx.fillRect(ox, 4.5, armW, 3.8);
    } else if (armStyle === 'white-jacket') {
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(ox + 1, 5.2);
      ctx.lineTo(ox + armW - 1, 5.2);
      ctx.moveTo(ox + 1, 10.2);
      ctx.lineTo(ox + armW - 1, 10.2);
      ctx.stroke();
    }
    roundRectPath(ctx, ox, 0, armW, length, 4.2);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = INK;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(ox + armW / 2, length + 1.5, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = '#FED7AA';
    ctx.fill();
    ctx.lineWidth = 1.9;
    ctx.stroke();

    if (withDumbbell) {
      ctx.save();
      ctx.translate(ox + armW / 2, length + 2);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(-7, -1.6, 14, 3.2);
      roundRectPath(ctx, -9, -5, 4, 10, 1.5);
      ctx.fillStyle = '#1E293B';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = INK;
      ctx.stroke();
      roundRectPath(ctx, 5, -5, 4, 10, 1.5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (withFork) {
      ctx.fillStyle = '#E2E8F0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.fillRect(ox + armW / 2 - 1.2, length + 1.5, 2.4, 8);
      ctx.strokeRect(ox + armW / 2 - 1.2, length + 1.5, 2.4, 8);
    } else if (withSpatula) {
      roundRectPath(ctx, ox + armW / 2 - 1.5, length + 2, 3, 13, 1.5);
      ctx.fillStyle = '#A86E40';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawRonnieArmTo(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sy: number,
    gx: number,
    gy: number,
    armStyle: 'classic' | 'shirtless' | 'white-jacket' = 'classic',
  ): void {
    const dx = gx - sx;
    const dy = gy - sy;
    const dist = Math.max(8, Math.hypot(dx, dy));
    const ang = Math.atan2(dy, dx);
    const sleeveLen = Math.min(armStyle === 'white-jacket' ? 12.5 : 9.5, dist * (armStyle === 'white-jacket' ? 0.78 : 0.52));

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ang);

    if (armStyle === 'shirtless') {
      roundRectPath(ctx, -2, -4.1, dist + 2, 8.2, 4);
      ctx.fillStyle = '#FED7AA';
      ctx.fill();
      ctx.lineWidth = 2.1;
      ctx.strokeStyle = INK;
      ctx.stroke();
    } else if (armStyle === 'white-jacket') {
      roundRectPath(ctx, -2, -4.7, dist + 1, 9.4, 4.4);
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(4, -4.2);
      ctx.lineTo(4, 4.2);
      ctx.moveTo(9, -4.2);
      ctx.lineTo(9, 4.2);
      ctx.stroke();
      roundRectPath(ctx, -2, -4.7, dist + 1, 9.4, 4.4);
      ctx.lineWidth = 2.1;
      ctx.strokeStyle = INK;
      ctx.stroke();
    } else {
      roundRectPath(ctx, -2, -4.4, sleeveLen + 2, 8.8, 4);
      ctx.fillStyle = '#1D4ED8';
      ctx.fill();
      if (sleeveLen > 6) {
        ctx.fillStyle = '#60A5FA';
        ctx.fillRect(2.6, -4.2, Math.min(3.4, sleeveLen - 2.6), 8.4);
      }
      roundRectPath(ctx, -2, -4.4, sleeveLen + 2, 8.8, 4);
      ctx.lineWidth = 2.1;
      ctx.strokeStyle = INK;
      ctx.stroke();

      const armStart = Math.max(3.5, sleeveLen - 1.5);
      roundRectPath(ctx, armStart, -3.3, Math.max(4, dist - armStart), 6.6, 3);
      ctx.fillStyle = '#FED7AA';
      ctx.fill();
      ctx.lineWidth = 2.1;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.ellipse(dist, 0, 4.2, 3.8, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#FED7AA';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();

    ctx.restore();
  }

  private drawMopProp(
    ctx: CanvasRenderingContext2D,
    mopX: number,
    mopY: number,
    mopRot: number,
  ): void {
    ctx.save();
    ctx.translate(mopX, mopY);
    ctx.rotate(mopRot);
    roundRectPath(ctx, -2.2, -30, 4.4, 55, 2.2);
    ctx.fillStyle = '#C88D55';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = '#9A6333';
    ctx.fillRect(-1.4, -14, 2.8, 10);
    roundRectPath(ctx, -10, 21, 20, 6, 3);
    ctx.fillStyle = '#3B82F6';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12, 26);
    ctx.lineTo(12, 26);
    ctx.lineTo(15, 36);
    ctx.quadraticCurveTo(8, 39, 4, 35);
    ctx.quadraticCurveTo(0, 40, -4, 35);
    ctx.quadraticCurveTo(-9, 39, -15, 36);
    ctx.closePath();
    ctx.fillStyle = '#E0F2FE';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  private drawLeg(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    deg: number,
    pantsColor: string,
    shoeColor: string,
    sockColor?: string,
    tallSock = false,
    footDetail?:
      | 'lapu-lapu'
      | 'dolphin'
      | 'salmon'
      | 'godzilla'
      | 'uchiha-hyuga'
      | 'uchiha-hyuga-holster-left'
      | 'uchiha-hyuga-holster-right'
      | 'uchiha-hyuga-wrap',
  ): void {
    ctx.save();
    ctx.translate(x + 4.5, y);
    ctx.rotate((deg * Math.PI) / 180);
    roundRectPath(ctx, -4.5, 0, 9, 14, 3.5);
    ctx.fillStyle = pantsColor;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();

    if (sockColor) {
      const sockY = tallSock ? 5.2 : 9;
      const sockH = tallSock ? 8.8 : 5;
      roundRectPath(ctx, -4.5, sockY, 9, sockH, 1.5);
      ctx.fillStyle = sockColor;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }

    const isUchihaFoot =
      footDetail === 'uchiha-hyuga' ||
      footDetail === 'uchiha-hyuga-holster-left' ||
      footDetail === 'uchiha-hyuga-holster-right' ||
      footDetail === 'uchiha-hyuga-wrap';

    if (footDetail === 'lapu-lapu') {
      // Gleaming gold warrior ankle cuff right above strapped sandal
      roundRectPath(ctx, -4.7, 9.8, 9.4, 2.7, 1);
      ctx.fillStyle = '#FACC15';
      ctx.fill();
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = '#92400E';
      ctx.stroke();
    } else if (isUchihaFoot) {
      // White thigh bandage wrap (+ outer dark kunai holster pouch when on character's right leg)
      if (
        footDetail === 'uchiha-hyuga-holster-left' ||
        footDetail === 'uchiha-hyuga-holster-right' ||
        footDetail === 'uchiha-hyuga-wrap'
      ) {
        roundRectPath(ctx, -4.6, 2.2, 9.2, 4.4, 0.9);
        ctx.fillStyle = '#F1F5F9';
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-4, 4.4);
        ctx.lineTo(4, 4.4);
        ctx.stroke();
        if (footDetail === 'uchiha-hyuga-holster-left') {
          roundRectPath(ctx, -7.6, 2.4, 3.4, 5.6, 1);
          ctx.fillStyle = '#2D323B';
          ctx.fill();
          ctx.lineWidth = 1.3;
          ctx.strokeStyle = '#181A20';
          ctx.stroke();
        } else if (footDetail === 'uchiha-hyuga-holster-right') {
          roundRectPath(ctx, 4.2, 2.4, 3.4, 5.6, 1);
          ctx.fillStyle = '#2D323B';
          ctx.fill();
          ctx.lineWidth = 1.3;
          ctx.strokeStyle = '#181A20';
          ctx.stroke();
        }
      }
      // White shinobi ankle bandage wrap
      roundRectPath(ctx, -4.6, 9.4, 9.2, 4.4, 1);
      ctx.fillStyle = '#F1F5F9';
      ctx.fill();
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-4, 11.6);
      ctx.lineTo(4, 11.6);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.ellipse(0.5, 15.5, 6.8, 3.8, 0, 0, Math.PI * 2);
    ctx.fillStyle = shoeColor;
    ctx.fill();
    ctx.lineWidth = 2.1;
    ctx.strokeStyle = INK;
    ctx.stroke();

    if (footDetail === 'lapu-lapu') {
      // Strapped warrior sandal bands
      ctx.strokeStyle = '#451A03';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-3.2, 13.4);
      ctx.lineTo(3.8, 15.6);
      ctx.moveTo(3.8, 13.4);
      ctx.lineTo(-3.2, 15.6);
      ctx.stroke();
    } else if (isUchihaFoot) {
      // Open-toe shinobi sandal showing skin toes + dark bridge strap
      ctx.beginPath();
      ctx.ellipse(0.6, 16.7, 4.0, 1.55, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#F3C8A8';
      ctx.fill();
      ctx.lineWidth = 0.85;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.strokeStyle = '#181A20';
      ctx.lineWidth = 1.55;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4.4, 14.8);
      ctx.quadraticCurveTo(0.5, 13.7, 5.4, 14.8);
      ctx.stroke();
    } else if (footDetail === 'dolphin') {
      // Cute dolphin slipper snout sheen & tiny eye dot
      ctx.fillStyle = '#CBE5FA';
      ctx.beginPath();
      ctx.ellipse(1.2, 15.6, 4.1, 1.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1E1B18';
      ctx.beginPath();
      ctx.arc(-1.8, 14.3, 0.85, 0, Math.PI * 2);
      ctx.arc(3.2, 14.3, 0.85, 0, Math.PI * 2);
      ctx.fill();
    } else if (footDetail === 'salmon') {
      // Coral salmon plush slipper sheen & white-ringed fish eyes
      ctx.fillStyle = '#FCEAD7';
      ctx.beginPath();
      ctx.ellipse(1.2, 15.8, 4.0, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.85;
      for (const ex of [-1.9, 3.3]) {
        ctx.beginPath();
        ctx.arc(ex, 14.3, 1.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#1E1B18';
      ctx.beginPath();
      ctx.arc(-1.9, 14.3, 0.65, 0, Math.PI * 2);
      ctx.arc(3.3, 14.3, 0.65, 0, Math.PI * 2);
      ctx.fill();
    } else if (footDetail === 'godzilla') {
      // 3 crisp tiny white kaiju toe claws on charcoal Godzilla slipper
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.95;
      ctx.lineJoin = 'round';
      for (const [cx1, cy1, cx2, cy2, cx3, cy3] of [
        [-4.6, 16.8, -6.2, 19.3, -2.8, 18.2],
        [-1.0, 17.6, 0.4, 20.1, 1.8, 17.6],
        [3.1, 17.0, 5.2, 19.3, 5.5, 16.5],
      ]) {
        ctx.beginPath();
        ctx.moveTo(cx1, cy1);
        ctx.lineTo(cx2, cy2);
        ctx.lineTo(cx3, cy3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawScatteredTee(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    color: string,
    shade: string,
    rot: number,
    scale = 1,
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scale, scale);

    // Soft ground shadow
    ctx.beginPath();
    ctx.ellipse(0, 5.5, 13.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
    ctx.fill();

    // Cute crumpled t-shirt silhouette with short sleeves
    ctx.beginPath();
    ctx.moveTo(-7, -5.5);
    ctx.lineTo(-14, -1.5);
    ctx.lineTo(-11.5, 3.8);
    ctx.lineTo(-7.2, 1.8);
    ctx.lineTo(-8, 6.5);
    ctx.quadraticCurveTo(0, 8.2, 8.2, 6);
    ctx.lineTo(7.4, 1.6);
    ctx.lineTo(12, 3.4);
    ctx.lineTo(14.2, -2);
    ctx.lineTo(6.8, -5.5);
    ctx.quadraticCurveTo(0, -3.2, -7, -5.5);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Collar cutout
    ctx.beginPath();
    ctx.ellipse(0, -4.6, 3.8, 1.7, 0, 0, Math.PI);
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Crease / rumple line
    ctx.beginPath();
    ctx.moveTo(-4, 1.2);
    ctx.quadraticCurveTo(0.5, 3.2, 4.5, 0.5);
    ctx.strokeStyle = shade;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  private drawFoldedShirtSlab(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    topColor: string,
    sideColor: string,
  ): void {
    // Side thickness
    roundRectPath(ctx, x - w / 2, y - h / 2 + 2.4, w, h, 3);
    ctx.fillStyle = sideColor;
    ctx.fill();
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Top folded face
    roundRectPath(ctx, x - w / 2, y - h / 2, w, h - 1.2, 3);
    ctx.fillStyle = topColor;
    ctx.fill();
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Center fold seam / crisp highlight
    ctx.beginPath();
    ctx.moveTo(x - w * 0.28, y - 0.8);
    ctx.lineTo(x + w * 0.28, y - 0.8);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  private drawBoysBedroomClothesBack(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    time: number,
  ): void {
    // Left pile of unfolded colorful t-shirts & shorts on the rug
    this.drawScatteredTee(ctx, cx - 32, cy - 8, '#EF4444', '#B91C1C', -0.28, 0.96);
    this.drawScatteredTee(ctx, cx - 26, cy - 1, '#38BDF8', '#0284C7', 0.22, 0.92);

    // Back-right loose tee & crumpled shorts
    this.drawScatteredTee(ctx, cx + 30, cy - 9, '#F8FAFC', '#CBD5E1', 0.34, 0.9);
    ctx.save();
    ctx.translate(cx + 22, cy - 14 + Math.sin(time * 2.5) * 0.2);
    ctx.rotate(-0.18);
    ctx.beginPath();
    ctx.ellipse(0, 4.5, 9.5, 3.8, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.fill();
    // Tiny folded shorts shape
    roundRectPath(ctx, -8.5, -4, 17, 7.5, 2.5);
    ctx.fillStyle = '#334155';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -1.5);
    ctx.lineTo(0, 3.5);
    ctx.stroke();
    ctx.restore();
  }

  private drawBoysBedroomClothesFront(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    time: number,
  ): void {
    // Front-left small mustard tee & tiny sock pair
    this.drawScatteredTee(ctx, cx - 28, cy + 9, '#FACC15', '#CA8A04', -0.14, 0.86);

    ctx.save();
    ctx.translate(cx - 14, cy + 12);
    ctx.rotate(0.28);
    roundRectPath(ctx, -5.5, -2.5, 9, 4.4, 2);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(-3.8, -2, 2, 3.4);
    ctx.restore();

    // Front-right neat stack of freshly folded t-shirts
    const sx = cx + 27;
    const sy = cy + 6;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 6.5, 13.5, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
    ctx.fill();

    this.drawFoldedShirtSlab(ctx, sx, sy + 2.5, 20, 7.2, '#3B82F6', '#1D4ED8');
    this.drawFoldedShirtSlab(ctx, sx - 0.5, sy - 1.8, 19, 6.8, '#F8FAFC', '#CBD5E1');
    this.drawFoldedShirtSlab(ctx, sx + 0.5, sy - 5.9, 18.2, 6.5, '#FB7185', '#E11D48');

    // Top freshly folded shirt gently settles/bobs as Anthony folds
    const pop = Math.max(0, Math.sin(time * 2.6)) * 1.4;
    this.drawFoldedShirtSlab(ctx, sx, sy - 9.8 - pop, 17, 6.1, '#4ADE80', '#16A34A');
  }

  private drawDroppedMop(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    showPickupGlow = false,
    time = 0,
    showPrompt = false,
    promptLabel = 'STEAL MOP [E]',
  ): void {
    if (showPickupGlow) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 6);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x, y + 2, 24 + pulse * 5, 11 + pulse * 3, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(250, 204, 21, ${0.14 + pulse * 0.14})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(250, 204, 21, ${0.65 + pulse * 0.35})`;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-1.22);

    // Soft ground shadow
    ctx.beginPath();
    ctx.ellipse(0, 6, 22, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.fill();

    // Wooden handle lying on the floor
    roundRectPath(ctx, -2.2, -24, 4.4, 46, 2);
    ctx.fillStyle = '#C88D55';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Blue mop clamp
    roundRectPath(ctx, -9.5, 19, 19, 6, 3);
    ctx.fillStyle = '#3B82F6';
    ctx.fill();
    ctx.stroke();

    // Fluffy white cotton mop head
    ctx.beginPath();
    ctx.moveTo(-12, 24);
    ctx.lineTo(12, 24);
    ctx.lineTo(14.5, 33.5);
    ctx.quadraticCurveTo(8, 36.5, 3.5, 32.5);
    ctx.quadraticCurveTo(0, 37.5, -3.5, 32.5);
    ctx.quadraticCurveTo(-8, 36.5, -14.5, 33.5);
    ctx.closePath();
    ctx.fillStyle = '#E0F2FE';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    if (showPrompt) {
      const bob = Math.sin(time * 7) * 2.5;
      const label = promptLabel;
      ctx.save();
      ctx.font = '900 10px Nunito, sans-serif';
      const w = ctx.measureText(label).width + 14;
      roundRectPath(ctx, x - w / 2, y - 34 + bob, w, 18, 6);
      ctx.fillStyle = '#FEF08A';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = '#713F12';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x, y - 24.8 + bob);
      ctx.restore();
    }
  }

  private drawHousemate(
    ctx: CanvasRenderingContext2D,
    hm: HousemateEntity,
    time: number,
    isAttract: boolean,
    seatedWave = false,
  ): void {
    const prof = hm.profile;
    const isFolding = Boolean(hm.isFoldingClothes && !hm.inBed && !hm.isLying);
    const isDancing = Boolean(hm.isDancing && !hm.inBed && !hm.isLying && !hm.isSeated);
    const moving = !hm.isLying && !hm.isSeated && (Math.hypot(hm.vx, hm.vy) > 16 || hm.onTreadmill);
    const speedFactor = hm.isRunning || hm.onTreadmill ? 1 : 0.6;
    const cadence = hm.onTreadmill ? 14.5 : 11.5;
    const isEmbracing = (hm.huggingNow && hm.hugPopTimer > 0) || Boolean(hm.isHuggingJeo);
    const embraceProgress = isEmbracing
      ? hm.isHuggingJeo
        ? 0.5 + 0.1 * Math.sin(time * 2.8)
        : Math.max(0, Math.min(1, 1 - hm.hugPopTimer / HUG_CATCH_DURATION))
      : 0;
    const embraceSqueeze = isEmbracing
      ? Math.sin(embraceProgress * Math.PI) * (0.82 + 0.18 * Math.sin(embraceProgress * Math.PI * 3))
      : 0;
    const danceBounce = isDancing ? -Math.abs(Math.sin(time * 6.8 + hm.index)) * 5.2 : 0;
    const swing = moving ? Math.sin(hm.animTime * cadence) * speedFactor : 0;
    const hop = !isEmbracing && hm.hugPopTimer > 0 ? -Math.sin((hm.hugPopTimer / 0.55) * Math.PI) * 14 : 0;
    const seatDrop = isFolding ? 16 : hm.isSeated ? 10 : 0;
    const bob = hm.isLying
      ? Math.sin(time * 2.8 + hm.index) * 0.7
      : isEmbracing
        ? -embraceSqueeze * 2
        : (moving
            ? Math.abs(Math.sin(hm.animTime * cadence)) * (hm.isRunning || hm.onTreadmill ? -4 : -2)
            : Math.sin(time * (isFolding ? 2.8 : 3.8) + hm.index) *
              (hm.isBothered || isFolding ? 0.65 : 1.4)) +
          hop +
          danceBounce +
          seatDrop;
    const legDeg = hm.isLying || isEmbracing || hm.isSeated ? 0 : swing * (hm.onTreadmill ? 23 : 18);
    const isBack = !hm.isLying && !hm.inBed && !isEmbracing && hm.direction === 'back';
    const isSide = !hm.isLying && !hm.inBed && (hm.direction === 'left' || hm.direction === 'right');
    const facingLeft = !hm.isLying && !hm.inBed && !isBack && hm.direction === 'left';

    ctx.save();
    ctx.translate(hm.x, hm.y);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const isOversizedAndrei =
      prof.id === 'andrei' || prof.outfitStyle === 'andrei-godzilla';

    if (!hm.isLying && !hm.isSeated && !hm.inBed) {
      ctx.beginPath();
      ctx.ellipse(0, 1, isOversizedAndrei ? 25 : 19, isOversizedAndrei ? 9 : 7, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(43, 27, 18, 0.24)';
      ctx.fill();
    } else if (isFolding) {
      ctx.beginPath();
      ctx.ellipse(0, 2, isOversizedAndrei ? 27 : 22, isOversizedAndrei ? 9.5 : 8, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
      ctx.fill();
    } else if (hm.isSeated) {
      ctx.beginPath();
      ctx.ellipse(0, -4, isOversizedAndrei ? 21 : 16, isOversizedAndrei ? 7 : 5.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(43, 27, 18, 0.22)';
      ctx.fill();
    }

    ctx.save();
    if (hm.inBed) {
      const pillowRight = hm.direction === 'right';
      ctx.translate(pillowRight ? -24 : 24, 2 + bob * 0.5);
      ctx.rotate(pillowRight ? Math.PI / 2 : -Math.PI / 2);
    } else if (hm.isLying) {
      ctx.translate(-16, bob);
      ctx.rotate(Math.PI / 2);
    } else {
      ctx.translate(0, bob);
    }
    const baseScale = isOversizedAndrei ? (hm.inBed ? 0.92 : 1.12) : hm.inBed ? 0.78 : 0.83;
    ctx.scale(
      (isEmbracing ? 1 + embraceSqueeze * 0.05 : 1) * baseScale,
      (isEmbracing ? 1 - embraceSqueeze * 0.04 : 1) * baseScale,
    );
    if (isEmbracing) {
      ctx.rotate((facingLeft ? -1 : 1) * embraceSqueeze * 0.1);
    } else if (isFolding) {
      ctx.rotate(Math.sin(time * 2.2 + hm.index) * 0.032);
    } else if (isDancing) {
      ctx.rotate(Math.sin(time * 6.8 + hm.index) * 0.085);
    }
    ctx.translate(-40, -90);
    if (facingLeft) {
      ctx.translate(80, 0);
      ctx.scale(-1, 1);
    }

    const bareLegs =
      prof.outfitStyle === 'patchwork-halter' ||
      prof.outfitStyle === 'pink-dress' ||
      prof.outfitStyle === 'white-halter-dress' ||
      prof.outfitStyle === 'pink-tube-dress' ||
      prof.outfitStyle === 'gehlee-kpop-idol' ||
      prof.outfitStyle === 'gehlee-pink' ||
      prof.outfitStyle === 'gehlee-majorette' ||
      prof.outfitStyle === 'daniela-we-dont-want-it' ||
      prof.outfitStyle === 'race-glasses-coffee' ||
      prof.outfitStyle === 'lorelaine-sleepy' ||
      prof.outfitStyle === 'nathan-papa-geng-geng' ||
      prof.outfitStyle === 'nathan-lapu-lapu';
    const footDetail: 'lapu-lapu' | 'dolphin' | 'salmon' | 'godzilla' | 'uchiha-hyuga' | undefined =
      prof.outfitStyle === 'nathan-lapu-lapu'
        ? 'lapu-lapu'
        : prof.outfitStyle === 'eugene-dolphin'
          ? 'dolphin'
          : prof.outfitStyle === 'eugene-salmon'
            ? 'salmon'
            : prof.outfitStyle === 'andrei-godzilla'
              ? 'godzilla'
              : prof.outfitStyle === 'lans-uchiha-hyuga'
                ? 'uchiha-hyuga'
                : undefined;
    const shoeColor =
      prof.outfitStyle === 'nathan-papa-geng-geng' || prof.outfitStyle === 'nathan-lapu-lapu'
        ? '#7C4A26'
        : prof.outfitStyle === 'lans-uchiha-hyuga'
          ? '#2D323B'
          : prof.outfitStyle === 'eugene-dolphin'
            ? '#589ED9'
            : prof.outfitStyle === 'eugene-salmon'
              ? '#F27D6B'
              : prof.outfitStyle === 'andrei-godzilla'
                ? '#4B5558'
          : prof.outfitStyle === 'lorelaine-sleepy' ||
              prof.outfitStyle === 'primo-jose-rizal' ||
              prof.outfitStyle === 'victoria-josephine-bracken'
            ? '#5C3A21'
            : prof.outfitStyle === 'primo-el-presidente' || prof.outfitStyle === 'nicole-peppa'
              ? '#18181B'
              : prof.outfitStyle === 'eugene-george'
                ? '#FFFFFF'
                : prof.outfitStyle === 'ethan-dino'
                  ? '#3B82F6'
                  : prof.outfitStyle === 'calix-dino'
                    ? '#4ADE80'
                    : prof.outfitStyle === 'gehlee-unicorn'
                      ? '#FFFFFF'
                      : prof.outfitStyle === 'anthony-ending-fairy'
                        ? '#C4B5FD'
                        : prof.outfitStyle === 'gehlee-majorette' || prof.outfitStyle === 'gehlee-princess'
                          ? '#FEF9C3'
                          : prof.outfitStyle === 'pink-dress' || prof.outfitStyle === 'pink-tube-dress'
                            ? '#FCE7F3'
                            : prof.outfitStyle === 'rams-tee-jeans'
                              ? '#FDE047'
                              : prof.outfitStyle === 'red-hoodie-cross'
                                ? '#B9504D'
                                : '#F8FAFC';
    const sockColor =
      prof.outfitStyle === 'gehlee-kpop-idol'
        ? '#E0F2FE'
        : prof.outfitStyle === 'gehlee-pink' ||
            prof.outfitStyle === 'gehlee-majorette' ||
            prof.outfitStyle === 'race-glasses-coffee'
          ? '#FFFFFF'
          : undefined;
    const tallSock =
      prof.outfitStyle === 'gehlee-pink' || prof.outfitStyle === 'gehlee-majorette';
    const legColor =
      prof.outfitStyle === 'gehlee-ball-night'
        ? '#F1F5F9'
        : bareLegs
          ? prof.skin
          : prof.pants;

    const sleeveless =
      prof.outfitStyle === 'patchwork-halter' ||
      prof.outfitStyle === 'pink-dress' ||
      prof.outfitStyle === 'gold-coord' ||
      prof.outfitStyle === 'pink-tube-dress' ||
      prof.outfitStyle === 'white-tank-pants' ||
      prof.outfitStyle === 'gehlee-ball-night' ||
      prof.outfitStyle === 'mikee-christmas-yoga';
    const sleeveColor =
      prof.outfitStyle === 'white-halter-dress' ||
      prof.outfitStyle === 'daniela-we-dont-want-it' ||
      prof.outfitStyle === 'nathan-lapu-lapu'
        ? prof.skin
        : prof.outfitStyle === 'eugene-dolphin'
          ? '#589ED9'
          : prof.outfitStyle === 'eugene-salmon'
            ? '#F27D6B'
            : prof.outfitStyle === 'andrei-godzilla'
              ? '#4B5558'
              : prof.outfitStyle === 'nicole-peppa'
            ? '#F9A8D4'
            : prof.outfitStyle === 'anthony-ending-fairy'
              ? '#E9D5FF'
              : prof.outfitStyle === 'race-marlboro'
                ? '#DC2626'
                : prof.outfitStyle === 'race-disappointed'
                  ? '#9B2C3E'
                  : prof.outfitStyle === 'victoria-josephine-bracken'
                    ? '#F5E8CE'
                    : prof.primary;
    const isChristmasYoga = prof.outfitStyle === 'mikee-christmas-yoga';
    const useYogaPose =
      isChristmasYoga && !hm.inBed && !hm.isSeated && !hm.onTreadmill && !hm.isLying;
    const squatBounceL = moving ? Math.max(0, Math.sin(hm.animTime * 12)) * 3 : 0;
    const squatBounceR = moving ? Math.max(0, -Math.sin(hm.animTime * 12)) * 3 : 0;

    if (isBack) {
      if (useYogaPose) {
        // Wide squat legs from behind (patalikod) in festive patterned green leggings + sneakers
        if (!hm.isSeated) {
          ctx.save();
          ctx.translate(0, -squatBounceL);
          ctx.beginPath();
          ctx.moveTo(29, 64);
          ctx.quadraticCurveTo(18, 68, 19, 77);
          ctx.lineTo(23, 86);
          ctx.lineTo(31, 85);
          ctx.lineTo(28, 76);
          ctx.quadraticCurveTo(30, 72, 35, 72);
          ctx.closePath();
          ctx.fillStyle = '#2E7D4F';
          ctx.fill();
          ctx.lineWidth = 2.3;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(24, 73, 1.2, 0, Math.PI * 2);
          ctx.arc(26.5, 81.5, 1.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#EF4444';
          ctx.beginPath();
          ctx.arc(22.5, 78, 1.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(26, 87.5, 7.5, 4, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#F1F5F9';
          ctx.fill();
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.restore();

          ctx.save();
          ctx.translate(0, -squatBounceR);
          ctx.beginPath();
          ctx.moveTo(50, 64);
          ctx.quadraticCurveTo(61, 68, 60, 77);
          ctx.lineTo(56, 87);
          ctx.lineTo(48, 86);
          ctx.lineTo(51, 76);
          ctx.quadraticCurveTo(49, 72, 44, 72);
          ctx.closePath();
          ctx.fillStyle = '#2E7D4F';
          ctx.fill();
          ctx.lineWidth = 2.3;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.fillStyle = '#EF4444';
          ctx.beginPath();
          ctx.arc(55, 73, 1.2, 0, Math.PI * 2);
          ctx.arc(52.5, 82, 1.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(56.5, 78, 1.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(53, 88.5, 7.5, 4, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#F1F5F9';
          ctx.fill();
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.restore();
        }

        // Elbows tucked outward from behind in the bent-over yoga pose
        for (const side of [-1, 1] as const) {
          ctx.beginPath();
          ctx.ellipse(side === -1 ? 22.5 : 57.5, 57.5, 4.5, 4, side * 0.4, 0, Math.PI * 2);
          ctx.fillStyle = prof.skin;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = INK;
          ctx.stroke();
        }
      } else {
        // Legs (hidden/tucked when seated facing away, or covered by Princess ballgown / Josephine saya)
        if (
          !hm.isSeated &&
          prof.outfitStyle !== 'gehlee-princess' &&
          prof.outfitStyle !== 'victoria-josephine-bracken'
        ) {
          const backLegColor = isChristmasYoga ? '#2E7D4F' : legColor;
          this.drawLeg(ctx, 30, 72, legDeg, backLegColor, shoeColor, sockColor, tallSock, footDetail);
          this.drawLeg(
            ctx,
            41,
            72,
            -legDeg,
            backLegColor,
            shoeColor,
            sockColor,
            tallSock,
            prof.outfitStyle === 'lans-uchiha-hyuga' ? 'uchiha-hyuga-holster-right' : footDetail,
          );
        }

        // Arms from behind (Race Disappointed stays naka-pamewang!)
        if (prof.outfitStyle === 'race-disappointed') {
          for (const side of [-1, 1] as const) {
            ctx.beginPath();
            ctx.moveTo(40 + side * 14, 51.5);
            ctx.bezierCurveTo(40 + side * 20.5, 53.5, 40 + side * 26.5, 57, 40 + side * 27, 61.2);
            ctx.bezierCurveTo(40 + side * 27.4, 64.5, 40 + side * 23, 67.5, 40 + side * 15, 69.5);
            ctx.lineTo(40 + side * 13.5, 63.8);
            ctx.bezierCurveTo(40 + side * 17.5, 62.6, 40 + side * 19.2, 61.8, 40 + side * 19, 61);
            ctx.bezierCurveTo(40 + side * 18.8, 60.2, 40 + side * 17, 59, 40 + side * 13.2, 57.5);
            ctx.closePath();
            ctx.fillStyle = '#9B2C3E';
            ctx.fill();
            ctx.lineWidth = 2.1;
            ctx.strokeStyle = INK;
            ctx.stroke();
            ctx.save();
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#1E2B45';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(40 + side * 17.5, 53.2);
            ctx.lineTo(40 + side * 20.2, 60.5);
            ctx.moveTo(40 + side * 21.8, 56.5);
            ctx.lineTo(40 + side * 24.5, 64.2);
            ctx.moveTo(40 + side * 26.2, 61);
            ctx.lineTo(40 + side * 16.5, 66.2);
            ctx.stroke();
            ctx.strokeStyle = '#F1F5F9';
            ctx.lineWidth = 0.95;
            ctx.beginPath();
            ctx.moveTo(40 + side * 19.5, 55.2);
            ctx.lineTo(40 + side * 22.4, 62.5);
            ctx.moveTo(40 + side * 24.8, 59);
            ctx.lineTo(40 + side * 16.5, 63.6);
            ctx.stroke();
            ctx.restore();
            ctx.beginPath();
            ctx.arc(40 + side * 14.2, 66.5, 3.8, 0, Math.PI * 2);
            ctx.fillStyle = prof.skin;
            ctx.fill();
            ctx.lineWidth = 1.9;
            ctx.strokeStyle = INK;
            ctx.stroke();
          }
        } else {
        const backArmAngle = hm.isSeated
          ? 10
          : hm.isCooking
            ? 24
            : hm.isDoingLaundry
              ? 28 + Math.sin(time * 8) * 14
              : hm.isScared
                ? 48 + swing * 24
                : 16 + swing * 18;
        for (const side of [-1, 1] as const) {
          const stirAngle =
            hm.isCooking && side === 1
              ? -112 + Math.sin(time * 9.5) * 18
              : side === -1
                ? backArmAngle
                : -backArmAngle;
          ctx.save();
          ctx.translate(side === -1 ? 26 : 54, 53);
          ctx.rotate((stirAngle * Math.PI) / 180);
          const ox = side === -1 ? -6 : -2;
          if (prof.outfitStyle === 'gehlee-ball-night') {
            // Bare upper shoulder peeking into iridescent pastel rainbow chiffon shawl wrap (back view)
            roundRectPath(ctx, ox + 0.6, 0, 6.8, 6.5, 2.8);
            ctx.fillStyle = prof.skin;
            ctx.fill();
            ctx.lineWidth = 1.7;
            ctx.strokeStyle = INK;
            ctx.stroke();
            ctx.beginPath();
            if (side === -1) {
              ctx.moveTo(-8.8, 3.2);
              ctx.bezierCurveTo(-11.2, 7.2, -10.2, 12.2, -6.8, 14.5);
              ctx.lineTo(2.5, 14.5);
              ctx.bezierCurveTo(4, 10.5, 3.6, 5.5, 1.8, 2.2);
              ctx.quadraticCurveTo(-3.5, 0.5, -8.8, 3.2);
            } else {
              ctx.moveTo(8.8, 3.2);
              ctx.bezierCurveTo(11.2, 7.2, 10.2, 12.2, 6.8, 14.5);
              ctx.lineTo(-2.5, 14.5);
              ctx.bezierCurveTo(-4, 10.5, -3.6, 5.5, -1.8, 2.2);
              ctx.quadraticCurveTo(3.5, 0.5, 8.8, 3.2);
            }
            ctx.closePath();
            ctx.fillStyle = side === -1 ? 'rgba(251, 207, 232, 0.94)' : 'rgba(186, 230, 253, 0.94)';
            ctx.fill();
            ctx.lineWidth = 1.7;
            ctx.strokeStyle = '#64748B';
            ctx.stroke();
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#DDD6FE';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(side === -1 ? -6.8 : 6.8, 5.2);
            ctx.bezierCurveTo(side === -1 ? -8 : 8, 8.8, side === -1 ? -6.6 : 6.6, 12, side === -1 ? -3.8 : 3.8, 13.8);
            ctx.stroke();
            ctx.strokeStyle = side === -1 ? '#FEF08A' : '#FBCFE8';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(side === -1 ? -3 : 3, 4.2);
            ctx.bezierCurveTo(side === -1 ? -3.6 : 3.6, 8, side === -1 ? -2.6 : 2.6, 11.4, side === -1 ? -0.6 : 0.6, 13.5);
            ctx.stroke();
          } else if (prof.outfitStyle === 'victoria-josephine-bracken') {
            // Flared translucent-ivory baro bell sleeve w/ scalloped lace cuff (back view)
            ctx.beginPath();
            ctx.moveTo(ox + 1.2, 0.5);
            ctx.lineTo(ox + 6.8, 0.5);
            ctx.quadraticCurveTo(ox + 9.2, 8, ox + 9.8, 13.5);
            ctx.quadraticCurveTo(ox + 7, 15, ox + 4, 13.8);
            ctx.quadraticCurveTo(ox + 1, 15, ox - 1.8, 13.5);
            ctx.quadraticCurveTo(ox - 1.2, 8, ox + 1.2, 0.5);
            ctx.closePath();
            ctx.fillStyle = '#F5E8CE';
            ctx.fill();
            ctx.lineWidth = 1.9;
            ctx.strokeStyle = INK;
            ctx.stroke();
            ctx.strokeStyle = '#FFFDF6';
            ctx.lineWidth = 1.7;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(ox - 1.3, 13.1);
            ctx.quadraticCurveTo(ox + 1.4, 14.8, ox + 4, 13.4);
            ctx.quadraticCurveTo(ox + 6.6, 14.8, ox + 9.3, 13.1);
            ctx.stroke();
            ctx.fillStyle = '#D6C29F';
            ctx.beginPath();
            ctx.arc(ox + 1.6, 11.4, 0.75, 0, Math.PI * 2);
            ctx.arc(ox + 4, 11.6, 0.75, 0, Math.PI * 2);
            ctx.arc(ox + 6.4, 11.4, 0.75, 0, Math.PI * 2);
            ctx.fill();
          } else {
            roundRectPath(ctx, ox, 0, 8, 14, 3.5);
            ctx.fillStyle = sleeveColor;
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = INK;
            ctx.stroke();
          }
          if (prof.outfitStyle === 'rams-tee-jeans') {
            ctx.fillStyle = '#FACC15';
            ctx.fillRect(ox + 0.6, 10.5, 6.8, 3);
          } else if (prof.outfitStyle === 'ringer-tee-denim') {
            ctx.fillStyle = INK;
            ctx.fillRect(ox + 0.6, 11.2, 6.8, 2.5);
          } else if (prof.outfitStyle === 'gehlee-kpop-idol') {
            ctx.fillStyle = '#F9A8D4';
            ctx.fillRect(ox + 2.8, 1.5, 2.2, 11.5);
          } else if (prof.outfitStyle === 'black-longsleeve-white-pants') {
            ctx.fillStyle = '#3F3F46';
            ctx.fillRect(ox + 0.6, 10.8, 6.8, 2.4);
          } else if (prof.outfitStyle === 'gehlee-princess-pareh') {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(ox + 2.8, 1, 2.4, 12);
            ctx.fillRect(ox + 0.8, 5, 6.4, 2.2);
            ctx.fillStyle = '#3B82F6';
            ctx.fillRect(ox + 0.8, 9.5, 6.4, 1.8);
          } else if (prof.outfitStyle === 'eugene-dolphin') {
            // Sky-blue dolphin sleeve cuff + outer pectoral fin flap
            ctx.fillStyle = '#CBE5FA';
            ctx.fillRect(ox + 0.6, 10.6, 6.8, 2.6);
            ctx.beginPath();
            ctx.moveTo(side === -1 ? ox + 0.8 : ox + 7.2, 2.6);
            ctx.quadraticCurveTo(side === -1 ? ox - 7.2 : ox + 15.2, 3.2, side === -1 ? ox - 5.5 : ox + 13.5, 8.6);
            ctx.lineTo(side === -1 ? ox + 0.8 : ox + 7.2, 8.6);
            ctx.closePath();
            ctx.fillStyle = '#589ED9';
            ctx.fill();
            ctx.lineWidth = 1.75;
            ctx.strokeStyle = INK;
            ctx.stroke();
          } else if (prof.outfitStyle === 'eugene-salmon') {
            // Coral-salmon ribbed pectoral fin flap + sleeve cuff
            ctx.fillStyle = '#D95C4C';
            ctx.fillRect(ox + 0.6, 10.6, 6.8, 2.6);
            ctx.beginPath();
            ctx.moveTo(side === -1 ? ox + 0.8 : ox + 7.2, 2.4);
            ctx.quadraticCurveTo(side === -1 ? ox - 8.2 : ox + 16.2, 4.4, side === -1 ? ox - 6.8 : ox + 14.8, 7.6);
            ctx.lineTo(side === -1 ? ox + 0.8 : ox + 7.2, 8.8);
            ctx.closePath();
            ctx.fillStyle = '#E06353';
            ctx.fill();
            ctx.lineWidth = 1.75;
            ctx.strokeStyle = INK;
            ctx.stroke();
            ctx.strokeStyle = '#99362C';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(side === -1 ? ox - 4.8 : ox + 12.8, 6);
            ctx.lineTo(side === -1 ? ox + 0.2 : ox + 7.8, 5.8);
            ctx.stroke();
          } else if (prof.outfitStyle === 'nathan-lapu-lapu') {
            // Pintados tribal arm band + gleaming gold wrist cuff
            ctx.strokeStyle = '#4A352A';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(ox + 1.1, 3.6);
            ctx.lineTo(ox + 6.9, 3.6);
            ctx.moveTo(ox + 1.1, 6.4);
            ctx.lineTo(ox + 6.9, 6.4);
            ctx.stroke();
            ctx.fillStyle = '#FACC15';
            ctx.fillRect(ox + 0.6, 10.2, 6.8, 3.1);
            ctx.strokeStyle = '#92400E';
            ctx.lineWidth = 1.25;
            ctx.strokeRect(ox + 0.6, 10.2, 6.8, 3.1);
          } else if (prof.outfitStyle === 'lans-uchiha-hyuga') {
            ctx.fillStyle = '#262D3B';
            ctx.fillRect(ox + 0.6, 10.4, 6.8, 2.9);
            ctx.strokeStyle = '#181A20';
            ctx.lineWidth = 1.1;
            ctx.strokeRect(ox + 0.6, 10.4, 6.8, 2.9);
          } else if (prof.outfitStyle === 'andrei-godzilla') {
            ctx.fillStyle = '#3A4346';
            ctx.fillRect(ox + 0.6, 10.4, 6.8, 2.9);
            ctx.strokeStyle = INK;
            ctx.lineWidth = 1.1;
            ctx.strokeRect(ox + 0.6, 10.4, 6.8, 2.9);
          }
          if (prof.outfitStyle === 'gehlee-kpop-idol') {
            this.drawKpopPawMitten(ctx, ox + 4, 15.8, false);
          } else if (prof.outfitStyle === 'raheel-boxer') {
            this.drawRedBoxingGlove(ctx, ox + 4, 15.8, false);
          } else if (prof.outfitStyle === 'andrei-godzilla') {
            this.drawGodzillaClawHand(ctx, ox + 4, 15.3);
          } else {
            ctx.beginPath();
            ctx.arc(ox + 4, 15.5, 3.8, 0, Math.PI * 2);
            ctx.fillStyle = prof.skin;
            ctx.fill();
            ctx.lineWidth = 1.8;
            ctx.stroke();
            if (prof.outfitStyle === 'nathan-lapu-lapu') {
              if (side === -1) {
                this.drawKalasagShield(ctx, ox + 1.2, 9.5, -0.14);
              } else {
                this.drawKampilanSword(ctx, ox + 4.4, 15.2, 0.42);
              }
            }
          }
          if (hm.isCooking && side === 1) {
            // Wooden spatula extending toward stove pan
            roundRectPath(ctx, ox + 2.5, 16, 3, 13, 1.5);
            ctx.fillStyle = '#A86E40';
            ctx.fill();
            ctx.lineWidth = 1.4;
            ctx.stroke();
          }
          ctx.restore();
        }
        }
      }

      // Back of outfit
      this.drawHousemateOutfitBack(ctx, prof);

      // Ears & earrings visible from behind
      ctx.save();
      ctx.translate(0, useYogaPose ? 3 : -2);
      ctx.fillStyle = prof.skin;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(20, 31, 4.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(60, 31, 4.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (prof.outfitStyle === 'gehlee-princess') {
        for (const ex of [18.5, 61.5]) {
          ctx.fillStyle = '#F6DE99';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.arc(ex, 34.2, 1.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#C8102E';
          ctx.strokeStyle = '#F6DE99';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(ex, 35.2);
          ctx.quadraticCurveTo(ex + 2.5, 38.4, ex, 41.4);
          ctx.quadraticCurveTo(ex - 2.5, 38.4, ex, 35.2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if (prof.outfitStyle === 'daniela-we-dont-want-it' || prof.outfitStyle === 'nathan-lapu-lapu') {
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 2;
        for (const ex of [18.5, 61.5]) {
          ctx.beginPath();
          ctx.arc(ex, 35.5, 3, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (prof.outfitStyle === 'gehlee-ball-night') {
        for (const ex of [18.5, 61.5]) {
          ctx.fillStyle = '#CBD5E1';
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.arc(ex, 34.4, 1, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#64748B';
          ctx.lineWidth = 1.05;
          ctx.beginPath();
          ctx.moveTo(ex, 35.4);
          ctx.quadraticCurveTo(ex + 2.4, 38.2, ex, 40.6);
          ctx.quadraticCurveTo(ex - 2.4, 38.2, ex, 35.4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if (prof.outfitStyle === 'shirt-tie') {
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(19, 34, 3.8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(61, 34, 3.8, 0, Math.PI * 2);
        ctx.stroke();
      } else if (
        prof.outfitStyle === 'pink-dress' ||
        prof.outfitStyle === 'gold-coord' ||
        prof.outfitStyle === 'tee-khaki'
      ) {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(19, 33, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(61, 33, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (prof.hairStyle === 'race-spiky-fade') {
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(60.5, 35.5, 2.7, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Back of head + full back hair
      this.drawHousemateBackHair(ctx, prof);
      ctx.restore();
    } else if (isSide) {
      this.drawHousemateSideView(
        ctx,
        hm,
        prof,
        time,
        moving,
        swing,
        legDeg,
        isEmbracing,
        embraceSqueeze,
        legColor,
        shoeColor,
        sockColor,
        sleeveColor,
        useYogaPose,
        squatBounceL,
        squatBounceR,
      );
    } else {
      // Front rendering
      if (
        (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') ||
        prof.hairStyle === 'gehlee-princess-cap' ||
        prof.hairStyle === 'gehlee-pink-ribbon'
      ) {
        // Gehlee's layered Korean hush cut / wolf cut: lush multi-tiered feathered wings fanning past both shoulders
        ctx.beginPath();
        ctx.moveTo(20, 18);
        ctx.bezierCurveTo(12, 24, 9, 34, 13.5, 40.5);
        // Upper cheek flick
        ctx.quadraticCurveTo(11, 44, 8.5, 46);
        ctx.quadraticCurveTo(11.5, 47.5, 14.5, 47);
        // Mid shoulder flick
        ctx.quadraticCurveTo(11.5, 51, 9.5, 54);
        ctx.quadraticCurveTo(13.5, 55.5, 17, 54.5);
        // Lower feathery flick
        ctx.quadraticCurveTo(16, 58, 18, 60.5);
        ctx.quadraticCurveTo(23.5, 58.5, 29, 55.5);
        ctx.quadraticCurveTo(40, 57.5, 51, 55.5);
        ctx.quadraticCurveTo(56.5, 58.5, 62, 60.5);
        ctx.quadraticCurveTo(64, 58, 63, 54.5);
        ctx.quadraticCurveTo(66.5, 55.5, 70.5, 54);
        ctx.quadraticCurveTo(68.5, 51, 65.5, 47);
        ctx.quadraticCurveTo(68.5, 47.5, 71.5, 46);
        ctx.quadraticCurveTo(69, 44, 66.5, 40.5);
        ctx.bezierCurveTo(71, 34, 68, 24, 60, 18);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Inner curved strand creases emphasizing the feathered layers
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(18.5, 38);
        ctx.quadraticCurveTo(14.5, 43.5, 15, 46.5);
        ctx.moveTo(19, 47);
        ctx.quadraticCurveTo(16.5, 51.5, 17.5, 54.5);
        ctx.moveTo(61.5, 38);
        ctx.quadraticCurveTo(65.5, 43.5, 65, 46.5);
        ctx.moveTo(61, 47);
        ctx.quadraticCurveTo(63.5, 51.5, 62.5, 54.5);
        ctx.stroke();
      } else if (
        prof.hairStyle === 'wavy-long' ||
        prof.hairStyle === 'parted-wavy-long' ||
        prof.hairStyle === 'lorelaine-sleepy' ||
        prof.hairStyle === 'nathan-papa-geng-geng' ||
        prof.hairStyle === 'nicole-halfup' ||
        prof.hairStyle === 'cianne-glam-waves' ||
        prof.hairStyle === 'ahtisa-crown-waves'
      ) {
        // Soft natural wavy silhouette tapering gently below the shoulders
        ctx.beginPath();
        ctx.moveTo(19, 21);
        ctx.bezierCurveTo(14, 30, 14, 44, 17.5, 54);
        ctx.quadraticCurveTo(23, 57.5, 31, 55.5);
        ctx.quadraticCurveTo(40, 57.5, 49, 55.5);
        ctx.quadraticCurveTo(57, 57.5, 62.5, 54);
        ctx.bezierCurveTo(66, 44, 66, 30, 61, 21);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else if (prof.hairStyle === 'victoria-josephine-hair') {
        // Lush long dark espresso wavy hair cascading past both shoulders w/ scalloped curls
        ctx.beginPath();
        ctx.moveTo(18.5, 19);
        ctx.bezierCurveTo(12, 27, 11, 39, 14.2, 47.5);
        ctx.quadraticCurveTo(12.2, 52.5, 15.8, 56);
        ctx.quadraticCurveTo(21.5, 58.2, 28, 55.5);
        ctx.quadraticCurveTo(40, 58, 52, 55.5);
        ctx.quadraticCurveTo(58.5, 58.2, 64.2, 56);
        ctx.quadraticCurveTo(67.8, 52.5, 65.8, 47.5);
        ctx.bezierCurveTo(69, 39, 68, 27, 61.5, 19);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#5C4335';
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.moveTo(16.5, 36);
        ctx.quadraticCurveTo(13.8, 44, 17, 52);
        ctx.moveTo(63.5, 36);
        ctx.quadraticCurveTo(66.2, 44, 63, 52);
        ctx.stroke();
        ctx.strokeStyle = '#251812';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(19, 41);
        ctx.quadraticCurveTo(16.5, 48, 19.5, 53.5);
        ctx.moveTo(61, 41);
        ctx.quadraticCurveTo(63.5, 48, 60.5, 53.5);
        ctx.stroke();
        ctx.restore();
      } else if (prof.hairStyle === 'nathan-lapu-lapu-hair') {
        // Lush voluminous dark curly warrior hair cascading past shoulders
        ctx.beginPath();
        ctx.moveTo(19, 19);
        ctx.bezierCurveTo(10, 26, 9, 36, 13, 42);
        ctx.quadraticCurveTo(10, 47, 14, 52.5);
        ctx.quadraticCurveTo(18.5, 57.5, 25, 54.5);
        ctx.quadraticCurveTo(32, 58, 40, 55.5);
        ctx.quadraticCurveTo(48, 58, 55, 54.5);
        ctx.quadraticCurveTo(61.5, 57.5, 66, 52.5);
        ctx.quadraticCurveTo(70, 47, 67, 42);
        ctx.bezierCurveTo(71, 36, 70, 26, 61, 19);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#4E372B';
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(15.5, 34);
        ctx.quadraticCurveTo(12.5, 42, 16, 49.5);
        ctx.moveTo(64.5, 34);
        ctx.quadraticCurveTo(67.5, 42, 64, 49.5);
        ctx.stroke();
      } else if (prof.hairStyle === 'gehlee-ball-night') {
        // Glossy dark high bun updo + large sheer white layered floral rose bow on upper-left
        ctx.beginPath();
        ctx.ellipse(40, 7.5, 10.8, 7.4, 0, 0, Math.PI * 2);
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(40, 7, 5.2, Math.PI * 1.1, Math.PI * 1.9);
        ctx.strokeStyle = '#5E4C46';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.save();
        ctx.translate(21.5, 11);
        ctx.rotate(-0.56);
        ctx.fillStyle = 'rgba(224, 242, 254, 0.92)';
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 1.4;
        for (const s of [-1, 1] as const) {
          ctx.save();
          ctx.translate(s * 7.5, 2.4);
          ctx.rotate(s * 0.31);
          ctx.beginPath();
          ctx.ellipse(0, 0, 7.6, 4.2, 0, 0, Math.PI * 2);
          ctx.fillStyle = s === -1 ? 'rgba(224, 242, 254, 0.92)' : 'rgba(241, 245, 249, 0.92)';
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          ctx.save();
          ctx.translate(s * 7.2, -2.6);
          ctx.rotate(-s * 0.14);
          ctx.beginPath();
          ctx.ellipse(0, 0, 8.8, 5, 0, 0, Math.PI * 2);
          ctx.fillStyle = s === -1 ? 'rgba(248, 250, 252, 0.96)' : '#FFFFFF';
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          ctx.fillStyle = s === -1 ? 'rgba(224, 242, 254, 0.86)' : 'rgba(248, 250, 252, 0.86)';
          ctx.beginPath();
          ctx.ellipse(s * 4.4, -1.5, 4.6, 3, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#94A3B8';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.strokeStyle = '#64748B';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(s * 3.6, 1.8);
          ctx.lineTo(s * 8.8, 10.2);
          ctx.lineTo(s * 2, 7.8);
          ctx.closePath();
          ctx.fillStyle = s === -1 ? 'rgba(224, 242, 254, 0.9)' : 'rgba(241, 245, 249, 0.9)';
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.arc(0, -1.6, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(0, -1.6, 1.8, Math.PI * 0.15, Math.PI * 1.45);
        ctx.stroke();
        ctx.restore();

        // Flowing iridescent pastel rainbow chiffon shawl ribbons trailing behind arms & gown
        ctx.save();
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        for (const s of [-1, 1] as const) {
          ctx.beginPath();
          ctx.moveTo(40 + s * 16, 51);
          ctx.bezierCurveTo(40 + s * 32, 49, 40 + s * 36, 64, 40 + s * 31, 76);
          ctx.bezierCurveTo(40 + s * 28, 83, 40 + s * 35, 87, 40 + s * 37, 89);
          ctx.quadraticCurveTo(40 + s * 29, 91, 40 + s * 23, 85);
          ctx.bezierCurveTo(40 + s * 19, 80, 40 + s * 17, 68, 40 + s * 12, 56);
          ctx.closePath();
          ctx.fillStyle = s === -1 ? 'rgba(251, 207, 232, 0.9)' : 'rgba(186, 230, 253, 0.9)';
          ctx.fill();
          ctx.lineWidth = 1.75;
          ctx.strokeStyle = '#64748B';
          ctx.stroke();

          ctx.strokeStyle = s === -1 ? 'rgba(221, 214, 254, 0.88)' : 'rgba(167, 243, 208, 0.86)';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(40 + s * 22, 55);
          ctx.bezierCurveTo(40 + s * 28, 60, 40 + s * 30, 72, 40 + s * 27, 84);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(254, 240, 138, 0.84)';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(40 + s * 25, 57);
          ctx.bezierCurveTo(40 + s * 30, 64, 40 + s * 31, 74, 40 + s * 32, 86);
          ctx.stroke();

          ctx.strokeStyle = s === -1 ? 'rgba(167, 243, 208, 0.82)' : 'rgba(251, 207, 232, 0.84)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(40 + s * 28, 61);
          ctx.bezierCurveTo(40 + s * 32, 70, 40 + s * 30, 79, 40 + s * 34, 88);
          ctx.stroke();
        }
        ctx.restore();
      } else if (prof.hairStyle === 'gehlee-kpop-buns') {
        // Odango Mini: twin scalloped blonde space buns swept cleanly up (zero hanging shoulder tails!)
        this.drawKpopSpaceBun(ctx, 18.5, 8.5, 1, prof.hair);
        this.drawKpopSpaceBun(ctx, 61.5, 8.5, -1, prof.hair);
      } else if (prof.hairStyle === 'braid-waves') {
        ctx.beginPath();
        ctx.moveTo(19, 21);
        ctx.bezierCurveTo(14, 30, 14, 45, 17.5, 55.5);
        ctx.quadraticCurveTo(24, 58, 31, 55.5);
        ctx.quadraticCurveTo(40, 57, 49, 55.5);
        ctx.quadraticCurveTo(56, 58, 62.5, 55.5);
        ctx.bezierCurveTo(66, 45, 66, 30, 61, 21);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#9A6B3B';
        ctx.fillRect(19, 49, 10, 5.5);
        ctx.fillRect(51, 49, 10, 5.5);
      } else if (prof.hairStyle === 'straight-long' || prof.hairStyle === 'shea-sleek-straight') {
        ctx.beginPath();
        ctx.moveTo(19, 21);
        ctx.bezierCurveTo(16, 32, 16, 46, 17.5, 57.5);
        ctx.quadraticCurveTo(25, 59.5, 40, 58.5);
        ctx.quadraticCurveTo(55, 59.5, 62.5, 57.5);
        ctx.bezierCurveTo(64, 46, 64, 32, 61, 21);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else if (prof.hairStyle === 'lans-uchiha-hyuga-hair') {
        // Long flowing dark brown hair past shoulders with tapered tips
        ctx.beginPath();
        ctx.moveTo(17, 22);
        ctx.bezierCurveTo(14, 35, 13.8, 49, 18.2, 60.5);
        ctx.quadraticCurveTo(23, 57.5, 26.5, 59);
        ctx.quadraticCurveTo(33, 60.8, 40, 59.5);
        ctx.quadraticCurveTo(47, 60.8, 53.5, 59);
        ctx.quadraticCurveTo(57, 57.5, 61.8, 60.5);
        ctx.bezierCurveTo(66.2, 49, 66, 35, 63, 22);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#5A3D30';
        ctx.lineWidth = 1.25;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(20, 38);
        ctx.quadraticCurveTo(18.5, 48, 20.5, 56);
        ctx.moveTo(60, 38);
        ctx.quadraticCurveTo(61.5, 48, 59.5, 56);
        ctx.stroke();
      } else if (prof.hairStyle === 'blonde-ponytail') {
        ctx.beginPath();
        ctx.ellipse(21, 31, 9.5, 17, 0.35, 0, Math.PI * 2);
        ctx.fillStyle = '#DFC487';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else if (prof.hairStyle === 'high-side-ponytail') {
        // Victoria replacement: lush long dark wavy hair draping behind shoulders
        ctx.beginPath();
        ctx.moveTo(19, 19);
        ctx.bezierCurveTo(13, 27, 11.5, 42, 15.5, 53);
        ctx.quadraticCurveTo(21, 58, 29, 56);
        ctx.quadraticCurveTo(40, 59, 51, 56);
        ctx.quadraticCurveTo(59, 58, 64.5, 53);
        ctx.bezierCurveTo(68.5, 42, 67, 27, 61, 19);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else if (prof.hairStyle === 'gehlee-princess-tiara') {
        // Sculpted blonde updo crown & soft low nape fullness behind head (matching 4-way sheet)
        ctx.beginPath();
        ctx.moveTo(20.5, 28);
        ctx.bezierCurveTo(16.5, 18, 20.5, 6.8, 31, 4.2);
        ctx.bezierCurveTo(36.5, 2.8, 43.5, 2.8, 49, 4.2);
        ctx.bezierCurveTo(59.5, 6.8, 63.5, 18, 59.5, 28);
        ctx.bezierCurveTo(57, 37, 52, 44, 46, 46.5);
        ctx.lineTo(34, 46.5);
        ctx.bezierCurveTo(28, 44, 23, 37, 20.5, 28);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.1;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.save();
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = '#FFFDF0';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(27, 8.8);
        ctx.quadraticCurveTo(40, 3.8, 53, 8.8);
        ctx.stroke();
        ctx.strokeStyle = '#C9AD75';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(23.5, 21);
        ctx.quadraticCurveTo(20.5, 31, 25.5, 39.5);
        ctx.moveTo(56.5, 21);
        ctx.quadraticCurveTo(59.5, 31, 54.5, 39.5);
        ctx.stroke();
        ctx.restore();
      } else if (prof.hairStyle === 'gehlee-majorette-hat') {
        // Feathered wavy low twin pigtails flaring out symmetrically behind ears (no red bows, matches 4-way sheet)
        for (const sx of [-1, 1] as const) {
          ctx.beginPath();
          ctx.moveTo(40 + sx * 20.5, 28.5);
          ctx.bezierCurveTo(40 + sx * 26.5, 29.8, 40 + sx * 29.8, 36, 40 + sx * 29, 42);
          ctx.bezierCurveTo(40 + sx * 28.6, 45.4, 40 + sx * 31.8, 48.2, 40 + sx * 31.5, 51.4);
          ctx.bezierCurveTo(40 + sx * 28.2, 51.6, 40 + sx * 25.8, 50, 40 + sx * 24.2, 47.8);
          ctx.bezierCurveTo(40 + sx * 25.5, 50.8, 40 + sx * 25, 54.4, 40 + sx * 21.8, 56.2);
          ctx.bezierCurveTo(40 + sx * 19, 53.4, 40 + sx * 18, 48.8, 40 + sx * 18.4, 44.2);
          ctx.bezierCurveTo(40 + sx * 16.4, 41.5, 40 + sx * 16.2, 36.2, 40 + sx * 17.6, 31.6);
          ctx.closePath();
          ctx.fillStyle = prof.hair;
          ctx.fill();
          ctx.lineWidth = 2.15;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.save();
          ctx.lineCap = 'round';
          ctx.strokeStyle = '#755440';
          ctx.lineWidth = 1.45;
          ctx.beginPath();
          ctx.moveTo(40 + sx * 22.8, 32.8);
          ctx.quadraticCurveTo(40 + sx * 26, 39, 40 + sx * 24.5, 45);
          ctx.quadraticCurveTo(40 + sx * 26.8, 49, 40 + sx * 27.8, 50.6);
          ctx.moveTo(40 + sx * 21, 34.5);
          ctx.quadraticCurveTo(40 + sx * 22.2, 42, 40 + sx * 21.2, 51.8);
          ctx.stroke();
          ctx.globalAlpha = 0.65;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(40 + sx * 19.2, 32.6);
          ctx.quadraticCurveTo(40 + sx * 21.6, 39.8, 40 + sx * 20, 47.2);
          ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(40 + sx * 20.8, 28.8);
          ctx.quadraticCurveTo(40 + sx * 19.2, 31, 40 + sx * 17.6, 33.4);
          ctx.stroke();
          ctx.restore();
        }
      } else if (prof.hairStyle === 'gehlee-unicorn-hood') {
        // Fluffy scalloped pastel angel wings + lush wavy rainbow tail behind Unicorn kigurumi
        this.drawPastelWingsAndTail(ctx, 40, 56, 1.04);
        // Lush wavy dark brown hair draping out past both shoulders
        ctx.fillStyle = prof.hair;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        for (const sx of [-1, 1] as const) {
          ctx.beginPath();
          ctx.moveTo(40 + sx * 18, 26);
          ctx.bezierCurveTo(40 + sx * 26, 36, 40 + sx * 26.5, 49, 40 + sx * 20.5, 58.5);
          ctx.quadraticCurveTo(40 + sx * 17, 55, 40 + sx * 14.5, 52);
          ctx.lineTo(40 + sx * 14, 30);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#755440';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(40 + sx * 20.5, 34);
          ctx.quadraticCurveTo(40 + sx * 23.2, 42.5, 40 + sx * 20.5, 52);
          ctx.stroke();
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.9;
        }
      } else if (prof.hairStyle === 'anthony-fairy-crown') {
        // Iridescent pastel butterfly fairy wings behind back
        this.drawFairyWings(ctx, 40, 52, 1);
      } else if (prof.hairStyle === 'eugene-george-hood') {
        // Curly loop-de-loop pink pig tail peeking from lower left hip
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4.6;
        ctx.beginPath();
        ctx.moveTo(28, 70);
        ctx.bezierCurveTo(18, 70, 16, 61, 22, 61);
        ctx.bezierCurveTo(26, 61, 26, 67, 21.5, 67.5);
        ctx.bezierCurveTo(19, 67.8, 17, 65, 19, 63);
        ctx.stroke();
        ctx.strokeStyle = '#F9A8D4';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.restore();
      } else if (prof.hairStyle === 'nicole-peppa-hood') {
        // Curly loop-de-loop pink pig tail + brown long hair under hood
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4.6;
        ctx.beginPath();
        ctx.moveTo(28, 69);
        ctx.bezierCurveTo(18, 69, 16, 60, 22, 60);
        ctx.bezierCurveTo(26, 60, 26, 66, 21.5, 66.5);
        ctx.bezierCurveTo(19, 66.8, 17, 64, 19, 62);
        ctx.stroke();
        ctx.strokeStyle = '#F9A8D4';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.restore();
        ctx.beginPath();
        ctx.moveTo(19, 23);
        ctx.bezierCurveTo(15, 34, 15, 48, 20, 54);
        ctx.lineTo(60, 54);
        ctx.bezierCurveTo(65, 48, 65, 34, 61, 23);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.1;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else if (prof.hairStyle === 'ethan-dino-hood' || prof.hairStyle === 'calix-dino-hood') {
        // Dino tail curving behind lower right
        const bodyCol = prof.hairStyle === 'ethan-dino-hood' ? '#3B82F6' : '#4ADE80';
        const spikeCol = prof.hairStyle === 'ethan-dino-hood' ? '#BFDBFE' : '#FACC15';
        ctx.beginPath();
        ctx.moveTo(50, 68);
        ctx.quadraticCurveTo(64, 70, 69, 63);
        ctx.quadraticCurveTo(63, 76, 48, 75);
        ctx.closePath();
        ctx.fillStyle = bodyCol;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = spikeCol;
        ctx.beginPath();
        ctx.arc(61, 66, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (prof.hairStyle === 'eugene-dolphin-hood') {
        // Curved sky-blue dolphin tail fluke peeking cleanly behind lower right hip
        ctx.beginPath();
        ctx.moveTo(49, 67.5);
        ctx.quadraticCurveTo(58.5, 69, 62.5, 64.5);
        ctx.quadraticCurveTo(66.5, 61, 69.5, 63);
        ctx.quadraticCurveTo(66.8, 66.2, 65.2, 68.5);
        ctx.quadraticCurveTo(68.2, 70.5, 69, 73.5);
        ctx.quadraticCurveTo(64.5, 74.2, 61, 71.2);
        ctx.quadraticCurveTo(56.5, 74.8, 47.5, 74);
        ctx.closePath();
        ctx.fillStyle = '#589ED9';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else if (prof.hairStyle === 'eugene-salmon-hood') {
        // Forked coral-salmon tail fin peeking behind lower right hip
        ctx.beginPath();
        ctx.moveTo(49, 68);
        ctx.quadraticCurveTo(58, 67.5, 63, 62.5);
        ctx.quadraticCurveTo(66.8, 59.5, 68.5, 61.8);
        ctx.quadraticCurveTo(67.2, 66.5, 64.8, 69);
        ctx.quadraticCurveTo(67.2, 72.2, 68.2, 76.2);
        ctx.quadraticCurveTo(63.2, 75.2, 58.8, 72.2);
        ctx.quadraticCurveTo(55, 74.5, 48, 74);
        ctx.closePath();
        ctx.fillStyle = '#F27D6B';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#C85042';
        ctx.lineWidth = 1.25;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(54, 70);
        ctx.quadraticCurveTo(60, 67, 65.5, 63.5);
        ctx.moveTo(54, 71.5);
        ctx.quadraticCurveTo(60, 72.5, 65.2, 74.2);
        ctx.stroke();
      } else if (prof.hairStyle === 'andrei-godzilla-hood') {
        // Jagged icy-blue tail spikes + thick curved charcoal Godzilla tail peeking right behind hip
        ctx.fillStyle = '#C8E7FA';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.35;
        ctx.lineJoin = 'round';
        for (const [x1, y1, x2, y2, x3, y3] of [
          [55, 70.5, 58.2, 64.8, 60.4, 71.2],
          [61.5, 73.2, 65.2, 68.2, 66.4, 74.8],
          [67, 76.8, 70.6, 73, 71, 78.4],
        ]) {
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.lineTo(x3, y3);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(48, 67.5);
        ctx.bezierCurveTo(57, 69, 66, 75.5, 73, 79.2);
        ctx.bezierCurveTo(70.5, 83.4, 62.5, 83.2, 48.5, 76.5);
        ctx.closePath();
        ctx.fillStyle = '#4B5558';
        ctx.fill();
        ctx.lineWidth = 2.1;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#9FA8AA';
        ctx.lineWidth = 2.1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(51, 75.2);
        ctx.quadraticCurveTo(61, 81.5, 70.8, 80.5);
        ctx.stroke();
        ctx.strokeStyle = '#3A4346';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(55.5, 76.2);
        ctx.lineTo(54.2, 78.6);
        ctx.moveTo(60.8, 78.5);
        ctx.lineTo(59.6, 80.8);
        ctx.moveTo(65.8, 79.6);
        ctx.lineTo(65, 81.6);
        ctx.stroke();
      } else if (prof.hairStyle === 'daniela-ponytail-glasses') {
        // High ponytail base + long flowing ponytail ends peeking softly behind shoulders
        ctx.save();
        // Long flowing wavy ponytail tails peeking slightly behind both shoulders
        ctx.beginPath();
        ctx.moveTo(26, 28);
        ctx.bezierCurveTo(18, 36, 17, 46, 22, 54);
        ctx.quadraticCurveTo(25.5, 51, 27.5, 45);
        ctx.lineTo(29, 30);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.0;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(54, 28);
        ctx.bezierCurveTo(62, 36, 63, 46, 58, 54);
        ctx.quadraticCurveTo(54.5, 51, 52.5, 45);
        ctx.lineTo(51, 30);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.stroke();

        // High gathered ponytail puff rising cleanly behind crown
        ctx.beginPath();
        ctx.moveTo(31, 10.5);
        ctx.bezierCurveTo(28.5, 2.5, 36, -2.5, 40, -1.5);
        ctx.bezierCurveTo(44, -2.5, 51.5, 2.5, 49, 10.5);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Highlight & dark elastic band at crown
        ctx.strokeStyle = '#6A483B';
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(35, 3.2);
        ctx.quadraticCurveTo(40, 0.5, 45, 3.2);
        ctx.stroke();
        ctx.strokeStyle = '#18181B';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(32.5, 8.8);
        ctx.quadraticCurveTo(40, 11.4, 47.5, 8.8);
        ctx.stroke();
        ctx.restore();
      } else if (prof.hairStyle === 'bob') {
        ctx.beginPath();
        ctx.moveTo(19, 21);
        ctx.bezierCurveTo(15, 28, 15.5, 38, 19.5, 43.5);
        ctx.quadraticCurveTo(26, 45, 40, 44.5);
        ctx.quadraticCurveTo(54, 45, 60.5, 43.5);
        ctx.bezierCurveTo(64.5, 38, 65, 28, 61, 21);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else if (prof.hairStyle === 'pixie-part' || prof.hairStyle === 'mikee-christmas-yoga') {
        // Soft tapered pixie-bob nape framing behind the neck
        ctx.beginPath();
        ctx.moveTo(20, 23);
        ctx.bezierCurveTo(16.5, 30, 17, 38, 22, 42);
        ctx.quadraticCurveTo(30, 43.5, 40, 43);
        ctx.quadraticCurveTo(50, 43.5, 58, 42);
        ctx.bezierCurveTo(63, 38, 63.5, 30, 60, 23);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else if (prof.hairStyle === 'nathan-headband') {
        // Low curly back bun + yellow bandana tie tail on left
        ctx.beginPath();
        ctx.ellipse(21, 39, 7, 8, 0.25, 0, Math.PI * 2);
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(20, 29);
        ctx.quadraticCurveTo(10, 31, 13, 38);
        ctx.quadraticCurveTo(18, 37, 22, 32);
        ctx.closePath();
        ctx.fillStyle = '#FACC15';
        ctx.fill();
        ctx.lineWidth = 1.9;
        ctx.stroke();
      }

      if (useYogaPose) {
        if (!hm.isSeated) {
          ctx.save();
          ctx.translate(0, -squatBounceL);
          ctx.beginPath();
          ctx.moveTo(29, 66);
          ctx.quadraticCurveTo(18, 69, 19, 77);
          ctx.lineTo(23, 86);
          ctx.lineTo(31, 85);
          ctx.lineTo(28, 76);
          ctx.quadraticCurveTo(30, 72, 35, 72);
          ctx.closePath();
          ctx.fillStyle = '#2E7D4F';
          ctx.fill();
          ctx.lineWidth = 2.3;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(24, 73, 1.2, 0, Math.PI * 2);
          ctx.arc(26.5, 81.5, 1.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#EF4444';
          ctx.beginPath();
          ctx.arc(22.5, 78, 1.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(26, 87.5, 7.5, 4, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#F1F5F9';
          ctx.fill();
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.restore();

          ctx.save();
          ctx.translate(0, -squatBounceR);
          ctx.beginPath();
          ctx.moveTo(50, 66);
          ctx.quadraticCurveTo(61, 69, 60, 77);
          ctx.lineTo(56, 87);
          ctx.lineTo(48, 86);
          ctx.lineTo(51, 76);
          ctx.quadraticCurveTo(49, 72, 44, 72);
          ctx.closePath();
          ctx.fillStyle = '#2E7D4F';
          ctx.fill();
          ctx.lineWidth = 2.3;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.fillStyle = '#EF4444';
          ctx.beginPath();
          ctx.arc(55, 73, 1.2, 0, Math.PI * 2);
          ctx.arc(52.5, 82, 1.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(56.5, 78, 1.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(53, 88.5, 7.5, 4, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#F1F5F9';
          ctx.fill();
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.restore();
        }

        this.drawHousemateOutfit(ctx, prof);

        // Playful bent arms touching near cheeks
        ctx.fillStyle = prof.skin;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(29, 53);
        ctx.lineTo(21, 61);
        ctx.quadraticCurveTo(18, 64, 21, 66);
        ctx.lineTo(26, 63);
        ctx.lineTo(27, 50);
        ctx.quadraticCurveTo(25, 46.5, 22, 49);
        ctx.lineTo(21, 59);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(51, 53);
        ctx.lineTo(58, 61);
        ctx.quadraticCurveTo(61, 64, 58, 66);
        ctx.lineTo(53, 63);
        ctx.lineTo(52, 50);
        ctx.quadraticCurveTo(54, 46.5, 57, 49);
        ctx.lineTo(58, 59);
        ctx.fill();
        ctx.stroke();
      } else {
        const activeLegColor = isChristmasYoga ? '#2E7D4F' : legColor;
        if (hm.inBed) {
          // Legs tucked cozily under the bed blanket
        } else if (isFolding) {
          // Slumped cross-legged ("nakasalampak") pose seated flat on the bedroom rug
          // Back crossed thigh/shin (left knee out, foot tucked under right thigh)
          ctx.beginPath();
          ctx.moveTo(31, 69);
          ctx.quadraticCurveTo(15, 70, 17, 79);
          ctx.quadraticCurveTo(22, 84, 41, 80.5);
          ctx.lineTo(40, 72);
          ctx.closePath();
          ctx.fillStyle = activeLegColor;
          ctx.fill();
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = INK;
          ctx.stroke();

          // Front crossed thigh/shin (right knee out, foot tucked beside left knee)
          ctx.beginPath();
          ctx.moveTo(49, 69);
          ctx.quadraticCurveTo(65, 70.5, 62.5, 79.5);
          ctx.quadraticCurveTo(56, 85, 35, 81.5);
          ctx.lineTo(36, 73);
          ctx.closePath();
          ctx.fillStyle = activeLegColor;
          ctx.fill();
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = INK;
          ctx.stroke();

          // Soft socked feet peeking out from cross-legged lap
          for (const [fx, fy, rot] of [
            [27.5, 80.8, 0.25],
            [51.5, 80.2, -0.25],
          ] as const) {
            ctx.save();
            ctx.translate(fx, fy);
            ctx.rotate(rot);
            ctx.beginPath();
            ctx.ellipse(0, 0, 5.2, 3.1, 0, 0, Math.PI * 2);
            ctx.fillStyle = '#F1F5F9';
            ctx.fill();
            ctx.lineWidth = 1.8;
            ctx.strokeStyle = INK;
            ctx.stroke();
            ctx.restore();
          }
        } else if (hm.isSeated) {
          // Grounded tucked seated legs/knees on the sofa/chair cushion
          for (const lx of [29.5, 42]) {
            roundRectPath(ctx, lx, 69.5, 8.5, 8.2, 3.6);
            ctx.fillStyle = activeLegColor;
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = INK;
            ctx.stroke();

            ctx.beginPath();
            ctx.ellipse(lx + 4.2, 78.5, 6.2, 3.5, 0, 0, Math.PI * 2);
            ctx.fillStyle = shoeColor;
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        } else if (
          prof.outfitStyle !== 'gehlee-princess' &&
          prof.outfitStyle !== 'victoria-josephine-bracken'
        ) {
          this.drawLeg(
            ctx,
            30,
            72,
            legDeg,
            activeLegColor,
            shoeColor,
            sockColor,
            tallSock,
            prof.outfitStyle === 'lans-uchiha-hyuga' ? 'uchiha-hyuga-holster-left' : footDetail,
          );
          this.drawLeg(
            ctx,
            41,
            72,
            hm.isLying ? 0 : -legDeg,
            prof.outfitStyle === 'gehlee-ball-night' ? prof.skin : activeLegColor,
            shoeColor,
            sockColor,
            tallSock,
            footDetail,
          );
        }

        const curlPhase = hm.isLiftingDumbbell ? Math.sin(time * 7.2 + hm.index) * 0.5 + 0.5 : 0;
        const eatPhase = hm.isEating ? Math.max(0, Math.sin(time * 6.8 + hm.index)) : 0;
        const washSway = hm.isWashingDishes ? Math.sin(time * 10) * 14 : 0;
        const foldSway = isFolding ? Math.sin(time * 5.2 + hm.index) * 15 : 0;
        const kpopIdleWave =
          prof.outfitStyle === 'gehlee-kpop-idol' && !moving && !hm.isScared && !hm.isLying && !hm.isSeated
            ? 76 + Math.sin(time * 4.2 + hm.index) * 12
            : 0;
        const armAngle = hm.inBed
          ? 6
          : hm.isWashingDishes
            ? -32 + washSway
            : hm.isDoingLaundry
              ? -22 + Math.sin(time * 8) * 16
              : isFolding
                ? -34 + foldSway
                : hm.isLying || hm.isSeated
                  ? 10
                  : hm.isLiftingDumbbell
                    ? 22 + curlPhase * 82
                    : isEmbracing
                      ? -18
                      : hm.hugPopTimer > 0
                        ? 110
                        : hm.isScared
                          ? 48 + swing * 24
                          : kpopIdleWave > 0
                            ? kpopIdleWave
                            : 16 + swing * 18;
        const danceArmL = isDancing ? 55 + Math.sin(time * 6.8 + hm.index) * 48 : 0;
        const danceArmR = isDancing ? 55 - Math.sin(time * 6.8 + hm.index) * 48 : 0;
        for (const side of [-1, 1] as const) {
          if (isEmbracing && side === 1) continue;
          if (prof.outfitStyle === 'race-disappointed') {
            // Always hands on hips (naka-pamewang) meme pose!
            ctx.beginPath();
            ctx.moveTo(40 + side * 14, 51.5);
            ctx.bezierCurveTo(40 + side * 20.5, 53.5, 40 + side * 26.5, 57, 40 + side * 27, 61.2);
            ctx.bezierCurveTo(40 + side * 27.4, 64.5, 40 + side * 23, 67.5, 40 + side * 15, 69.5);
            ctx.lineTo(40 + side * 13.5, 63.8);
            ctx.bezierCurveTo(40 + side * 17.5, 62.6, 40 + side * 19.2, 61.8, 40 + side * 19, 61);
            ctx.bezierCurveTo(40 + side * 18.8, 60.2, 40 + side * 17, 59, 40 + side * 13.2, 57.5);
            ctx.closePath();
            ctx.fillStyle = '#9B2C3E';
            ctx.fill();
            ctx.lineWidth = 2.1;
            ctx.strokeStyle = INK;
            ctx.stroke();
            ctx.save();
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#1E2B45';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(40 + side * 17.5, 53.2);
            ctx.lineTo(40 + side * 20.2, 60.5);
            ctx.moveTo(40 + side * 21.8, 56.5);
            ctx.lineTo(40 + side * 24.5, 64.2);
            ctx.moveTo(40 + side * 26.2, 61);
            ctx.lineTo(40 + side * 16.5, 66.2);
            ctx.stroke();
            ctx.strokeStyle = '#F1F5F9';
            ctx.lineWidth = 0.95;
            ctx.beginPath();
            ctx.moveTo(40 + side * 19.5, 55.2);
            ctx.lineTo(40 + side * 22.4, 62.5);
            ctx.moveTo(40 + side * 24.8, 59);
            ctx.lineTo(40 + side * 16.5, 63.6);
            ctx.stroke();
            ctx.restore();
            ctx.beginPath();
            ctx.arc(40 + side * 14.2, 66.5, 3.9, 0, Math.PI * 2);
            ctx.fillStyle = prof.skin;
            ctx.fill();
            ctx.lineWidth = 1.9;
            ctx.strokeStyle = INK;
            ctx.stroke();
            continue;
          }
          const perArmDeg =
            seatedWave && side === 1
              ? -(118 + Math.sin(time * 4.5) * 18)
              : isDancing
                ? side === -1
                  ? danceArmL
                  : -danceArmR
                : hm.isEating && side === 1
                  ? -(46 + eatPhase * 54)
                  : hm.isWashingDishes
                    ? (side === -1 ? -34 + washSway : 34 + washSway)
                    : isFolding
                      ? (side === -1 ? -30 + foldSway : 30 - foldSway)
                      : side === -1
                        ? armAngle
                        : -armAngle;
          ctx.save();
          ctx.translate(side === -1 ? 26 : 54, 53);
          ctx.rotate((perArmDeg * Math.PI) / 180);
          const ox = side === -1 ? -6 : -2;
          if (prof.outfitStyle === 'gehlee-ball-night') {
            // Bare upper shoulder peeking into iridescent pastel rainbow chiffon shawl wrap
            roundRectPath(ctx, ox + 0.6, 0, 6.8, 6.5, 2.8);
            ctx.fillStyle = prof.skin;
            ctx.fill();
            ctx.lineWidth = 1.7;
            ctx.strokeStyle = INK;
            ctx.stroke();
            ctx.beginPath();
            if (side === -1) {
              ctx.moveTo(-8.8, 3.2);
              ctx.bezierCurveTo(-11.2, 7.2, -10.2, 12.2, -6.8, 14.5);
              ctx.lineTo(2.5, 14.5);
              ctx.bezierCurveTo(4, 10.5, 3.6, 5.5, 1.8, 2.2);
              ctx.quadraticCurveTo(-3.5, 0.5, -8.8, 3.2);
            } else {
              ctx.moveTo(8.8, 3.2);
              ctx.bezierCurveTo(11.2, 7.2, 10.2, 12.2, 6.8, 14.5);
              ctx.lineTo(-2.5, 14.5);
              ctx.bezierCurveTo(-4, 10.5, -3.6, 5.5, -1.8, 2.2);
              ctx.quadraticCurveTo(3.5, 0.5, 8.8, 3.2);
            }
            ctx.closePath();
            ctx.fillStyle = side === -1 ? 'rgba(251, 207, 232, 0.94)' : 'rgba(186, 230, 253, 0.94)';
            ctx.fill();
            ctx.lineWidth = 1.7;
            ctx.strokeStyle = '#64748B';
            ctx.stroke();

            ctx.lineCap = 'round';
            ctx.strokeStyle = '#DDD6FE';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(side === -1 ? -7 : 7, 5.2);
            ctx.bezierCurveTo(side === -1 ? -8.2 : 8.2, 8.8, side === -1 ? -6.8 : 6.8, 12, side === -1 ? -4 : 4, 13.8);
            ctx.stroke();

            ctx.strokeStyle = side === -1 ? '#FEF08A' : '#FBCFE8';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(side === -1 ? -3.4 : 3.4, 4.2);
            ctx.bezierCurveTo(side === -1 ? -4 : 4, 8, side === -1 ? -3 : 3, 11.4, side === -1 ? -0.8 : 0.8, 13.5);
            ctx.stroke();

            ctx.strokeStyle = side === -1 ? '#A7F3D0' : '#FEF08A';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(side === -1 ? 0.2 : -0.2, 4.5);
            ctx.bezierCurveTo(side === -1 ? 0.8 : -0.8, 8.2, side === -1 ? 1.2 : -1.2, 11.2, side === -1 ? 2 : -2, 13.2);
            ctx.stroke();
          } else if (prof.outfitStyle === 'victoria-josephine-bracken') {
            // Wide flared translucent-ivory baro bell sleeve w/ scalloped lace trim & embroidery
            ctx.beginPath();
            ctx.moveTo(ox + 1.2, 0.5);
            ctx.lineTo(ox + 6.8, 0.5);
            ctx.quadraticCurveTo(ox + 9.4, 8, ox + 10, 13.6);
            ctx.quadraticCurveTo(ox + 7, 15.2, ox + 4, 13.9);
            ctx.quadraticCurveTo(ox + 1, 15.2, ox - 2, 13.6);
            ctx.quadraticCurveTo(ox - 1.4, 8, ox + 1.2, 0.5);
            ctx.closePath();
            ctx.fillStyle = '#F5E8CE';
            ctx.fill();
            ctx.lineWidth = 1.95;
            ctx.strokeStyle = INK;
            ctx.stroke();
            ctx.strokeStyle = '#FFFDF6';
            ctx.lineWidth = 1.75;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(ox - 1.4, 13.2);
            ctx.quadraticCurveTo(ox + 1.4, 15, ox + 4, 13.5);
            ctx.quadraticCurveTo(ox + 6.6, 15, ox + 9.4, 13.2);
            ctx.stroke();
            ctx.fillStyle = '#D6C29F';
            ctx.beginPath();
            ctx.arc(ox + 1.6, 11.4, 0.75, 0, Math.PI * 2);
            ctx.arc(ox + 4, 11.6, 0.75, 0, Math.PI * 2);
            ctx.arc(ox + 6.4, 11.4, 0.75, 0, Math.PI * 2);
            ctx.fill();
          } else {
            roundRectPath(ctx, ox, 0, 8, 14, 3.5);
            ctx.fillStyle = sleeveColor;
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = INK;
            ctx.stroke();
          }
          if (prof.outfitStyle === 'rams-tee-jeans') {
            ctx.fillStyle = '#FACC15';
            ctx.fillRect(ox + 0.6, 10.5, 6.8, 3);
          } else if (prof.outfitStyle === 'ringer-tee-denim') {
            ctx.fillStyle = INK;
            ctx.fillRect(ox + 0.6, 10.5, 6.8, 2.5);
            if (side === -1) {
              // Eugene's small forearm butterfly tattoo
              ctx.fillStyle = '#475569';
              ctx.fillRect(ox + 2.5, 11.5, 3, 2.2);
            } else {
              // Eugene's blue denim jacket draped over arm
              roundRectPath(ctx, ox - 1.5, 6, 11, 11, 4);
              ctx.fillStyle = '#4A6FA5';
              ctx.fill();
              ctx.lineWidth = 1.8;
              ctx.strokeStyle = INK;
              ctx.stroke();
            }
          } else if (prof.outfitStyle === 'gehlee-kpop-idol') {
            ctx.fillStyle = '#F9A8D4';
            ctx.fillRect(ox + 2.8, 1.5, 2.2, 11.5);
          } else if (prof.outfitStyle === 'black-longsleeve-white-pants') {
            ctx.fillStyle = '#3F3F46';
            ctx.fillRect(ox + 0.6, 10.8, 6.8, 2.4);
          } else if (prof.outfitStyle === 'gehlee-pink') {
            ctx.fillStyle = '#F472B6';
            ctx.fillRect(ox + 0.6, 10.6, 6.8, 2.8);
          } else if (prof.outfitStyle === 'primo-jose-rizal') {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(ox + 0.6, 11.2, 6.8, 2.2);
          } else if (prof.outfitStyle === 'primo-el-presidente') {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(ox + 0.6, 10.4, 6.8, 3);
          } else if (prof.outfitStyle === 'lorelaine-sleepy') {
            // Short-sleeve black tee revealing bare forearm
            ctx.fillStyle = prof.skin;
            ctx.fillRect(ox + 0.6, 7.2, 6.8, 6.2);
          } else if (prof.outfitStyle === 'gehlee-princess') {
            // Ruched off-shoulder crimson satin puff sleeve w/ ornate gold lace cuff & bare lower arm
            ctx.fillStyle = prof.skin;
            ctx.fillRect(ox + 0.6, 6.6, 6.8, 7.2);
            ctx.beginPath();
            ctx.moveTo(ox - 2, 3.2);
            ctx.bezierCurveTo(ox - 2.4, 0.2, ox + 0.8, -1.4, ox + 4, -1.2);
            ctx.bezierCurveTo(ox + 7.4, -1.4, ox + 9.8, 0.6, ox + 9.6, 3.5);
            ctx.bezierCurveTo(ox + 9.8, 6.4, ox + 7.2, 7.8, ox + 4, 7.6);
            ctx.bezierCurveTo(ox + 0.6, 7.8, ox - 2.2, 6.2, ox - 2, 3.2);
            ctx.closePath();
            ctx.fillStyle = '#A61830';
            ctx.fill();
            ctx.lineWidth = 1.75;
            ctx.strokeStyle = INK;
            ctx.stroke();
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#620C1C';
            ctx.lineWidth = 1.05;
            ctx.beginPath();
            ctx.moveTo(ox - 0.4, 1.6);
            ctx.quadraticCurveTo(ox + 2.4, 4.2, ox + 2.6, 6.8);
            ctx.moveTo(ox + 3.8, 0.2);
            ctx.quadraticCurveTo(ox + 5.2, 3.5, ox + 5, 7.1);
            ctx.moveTo(ox + 7.2, 1);
            ctx.quadraticCurveTo(ox + 8.4, 3.8, ox + 7.6, 6.5);
            ctx.stroke();
            ctx.strokeStyle = '#F6DE99';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(ox - 0.8, 6.4);
            ctx.quadraticCurveTo(ox + 1.4, 7.8, ox + 3.8, 6.8);
            ctx.quadraticCurveTo(ox + 6.2, 7.8, ox + 8.4, 6.4);
            ctx.stroke();
            ctx.fillStyle = '#FFFDF0';
            ctx.beginPath();
            ctx.arc(ox + 1.8, 4.2, 0.7, 0, Math.PI * 2);
            ctx.arc(ox + 5.6, 3.8, 0.7, 0, Math.PI * 2);
            ctx.fill();
          } else if (prof.outfitStyle === 'anthony-ending-fairy') {
            // Sheer lavender puff sleeve with white ruffled edge + bare lower arm
            ctx.fillStyle = prof.skin;
            ctx.fillRect(ox + 0.6, 6.4, 6.8, 7.4);
            ctx.beginPath();
            ctx.ellipse(ox + 4, 3.2, 5.2, 4.1, 0, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(233, 213, 255, 0.88)';
            ctx.fill();
            ctx.lineWidth = 1.4;
            ctx.strokeStyle = '#8B5CF6';
            ctx.stroke();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(ox, 5.8);
            ctx.quadraticCurveTo(ox + 4, 7.2, ox + 8, 5.8);
            ctx.stroke();
          } else if (prof.outfitStyle === 'gehlee-majorette') {
            // Silver-white majorette sleeve cuff
            ctx.fillStyle = '#E2E8F0';
            ctx.fillRect(ox + 0.6, 10.2, 6.8, 3.2);
          } else if (prof.outfitStyle === 'gehlee-unicorn') {
            // Pastel rainbow ribbed plush cuff (pink + sky)
            ctx.fillStyle = side === -1 ? '#F9A8D4' : '#BAE6FD';
            ctx.fillRect(ox + 0.6, 9.4, 6.8, 2.3);
            ctx.fillStyle = side === -1 ? '#BAE6FD' : '#F9A8D4';
            ctx.fillRect(ox + 0.6, 11.6, 6.8, 2);
          } else if (prof.outfitStyle === 'eugene-george') {
            ctx.fillStyle = '#F9A8D4';
            ctx.fillRect(ox + 0.6, 10.6, 6.8, 2.6);
          } else if (prof.outfitStyle === 'race-marlboro') {
            // White racing sleeve stripe + dark cuff
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(ox + 2.4, 1.5, 3.2, 9.5);
            ctx.fillStyle = '#18181B';
            ctx.fillRect(ox + 0.6, 10.8, 6.8, 2.6);
          } else if (prof.outfitStyle === 'white-halter-dress' || prof.outfitStyle === 'daniela-we-dont-want-it') {
            // Off-shoulder black sleeve cuff band at upper arm
            ctx.fillStyle = '#1E242D';
            ctx.fillRect(ox + 0.4, 1.5, 7.2, 5.2);
          } else if (prof.outfitStyle === 'gehlee-princess-pareh') {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(ox + 2.8, 1, 2.4, 12);
            ctx.fillRect(ox + 0.8, 5, 6.4, 2.2);
            ctx.fillStyle = '#3B82F6';
            ctx.fillRect(ox + 0.8, 9.5, 6.4, 1.8);
              if (side === -1) {
                ctx.beginPath();
                ctx.arc(ox + 4.5, 0.5, 3.2, 0, Math.PI);
                ctx.fillStyle = prof.skin;
                ctx.fill();
                ctx.lineWidth = 1.4;
                ctx.strokeStyle = INK;
                ctx.stroke();
              }
            } else if (prof.outfitStyle === 'eugene-dolphin') {
              // Sky-blue dolphin sleeve cuff + adorable pectoral fin flap
              ctx.fillStyle = '#CBE5FA';
              ctx.fillRect(ox + 0.6, 10.6, 6.8, 2.6);
              ctx.beginPath();
              ctx.moveTo(side === -1 ? ox + 0.8 : ox + 7.2, 2.6);
              ctx.quadraticCurveTo(side === -1 ? ox - 7.4 : ox + 15.4, 3.2, side === -1 ? ox - 5.6 : ox + 13.6, 8.8);
              ctx.lineTo(side === -1 ? ox + 0.8 : ox + 7.2, 8.8);
              ctx.closePath();
              ctx.fillStyle = '#589ED9';
              ctx.fill();
              ctx.lineWidth = 1.75;
              ctx.strokeStyle = INK;
              ctx.stroke();
            } else if (prof.outfitStyle === 'eugene-salmon') {
              // Coral-salmon ribbed pectoral fin flap + cuff
              ctx.fillStyle = '#D95C4C';
              ctx.fillRect(ox + 0.6, 10.6, 6.8, 2.6);
              ctx.beginPath();
              ctx.moveTo(side === -1 ? ox + 0.8 : ox + 7.2, 2.4);
              ctx.quadraticCurveTo(side === -1 ? ox - 8.4 : ox + 16.4, 4.4, side === -1 ? ox - 6.8 : ox + 14.8, 7.6);
              ctx.lineTo(side === -1 ? ox + 0.8 : ox + 7.2, 8.8);
              ctx.closePath();
              ctx.fillStyle = '#E06353';
              ctx.fill();
              ctx.lineWidth = 1.75;
              ctx.strokeStyle = INK;
              ctx.stroke();
              ctx.strokeStyle = '#99362C';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(side === -1 ? ox - 4.8 : ox + 12.8, 6);
              ctx.lineTo(side === -1 ? ox + 0.2 : ox + 7.8, 5.8);
              ctx.stroke();
            } else if (prof.outfitStyle === 'nathan-lapu-lapu') {
              // Pintados tribal tattoo armband + thick gold wrist cuff
              ctx.strokeStyle = '#4A352A';
              ctx.lineWidth = 1.3;
              ctx.beginPath();
              ctx.moveTo(ox + 1.1, 3.6);
              ctx.lineTo(ox + 6.9, 3.6);
              ctx.moveTo(ox + 1.1, 6.4);
              ctx.lineTo(ox + 6.9, 6.4);
              ctx.stroke();
              ctx.fillStyle = '#FACC15';
              ctx.fillRect(ox + 0.6, 10.2, 6.8, 3.1);
              ctx.strokeStyle = '#92400E';
              ctx.lineWidth = 1.25;
              ctx.strokeRect(ox + 0.6, 10.2, 6.8, 3.1);
            } else if (prof.outfitStyle === 'lans-uchiha-hyuga') {
              ctx.fillStyle = '#262D3B';
              ctx.fillRect(ox + 0.6, 10.4, 6.8, 2.9);
              ctx.strokeStyle = '#181A20';
              ctx.lineWidth = 1.1;
              ctx.strokeRect(ox + 0.6, 10.4, 6.8, 2.9);
            } else if (prof.outfitStyle === 'andrei-godzilla') {
              ctx.fillStyle = '#3A4346';
              ctx.fillRect(ox + 0.6, 10.4, 6.8, 2.9);
              ctx.strokeStyle = INK;
              ctx.lineWidth = 1.1;
              ctx.strokeRect(ox + 0.6, 10.4, 6.8, 2.9);
            }
          if (prof.outfitStyle === 'gehlee-kpop-idol') {
            // Fluffy scalloped white cat-paw mitten with pink toe-beans & fluff shade
            this.drawKpopPawMitten(ctx, ox + 4, 15.8, true);
          } else if (prof.outfitStyle === 'raheel-boxer') {
            // Signature red boxing gloves!
            this.drawRedBoxingGlove(ctx, ox + 4, 16.0, true);
          } else if (prof.outfitStyle === 'andrei-godzilla') {
            this.drawGodzillaClawHand(ctx, ox + 4, 15.3);
          } else {
            if (prof.outfitStyle === 'ahtisa-muph-sash') {
              // Gold pageant arm cuffs on forearms
              ctx.fillStyle = '#F59E0B';
              ctx.fillRect(ox + 0.5, 9.2, 7, 3.2);
              ctx.strokeStyle = INK;
              ctx.lineWidth = 1.2;
              ctx.strokeRect(ox + 0.5, 9.2, 7, 3.2);
            } else if (prof.outfitStyle === 'nicole-pink-tiedye') {
              // Pink/gold bangles on wrists
              ctx.fillStyle = '#F472B6';
              ctx.fillRect(ox + 0.7, 10.6, 6.6, 2.2);
            }
            ctx.beginPath();
            ctx.arc(ox + 4, 15.5, 3.8, 0, Math.PI * 2);
            ctx.fillStyle = prof.skin;
            ctx.fill();
            ctx.lineWidth = 1.8;
            ctx.stroke();
            if (prof.outfitStyle === 'race-glasses-coffee' && side === 1 && !hm.isLiftingDumbbell && !hm.isEating) {
              // Warm iced/hot coffee cup held in Race's right hand + rising steam curl
              ctx.save();
              ctx.translate(ox + 5.2, 14.5);
              ctx.beginPath();
              ctx.moveTo(-3.6, -3.5);
              ctx.lineTo(3.6, -3.5);
              ctx.lineTo(2.7, 5.2);
              ctx.lineTo(-2.7, 5.2);
              ctx.closePath();
              ctx.fillStyle = '#FFFBEB';
              ctx.fill();
              ctx.lineWidth = 1.5;
              ctx.strokeStyle = INK;
              ctx.stroke();
              // Kraft coffee sleeve
              ctx.fillStyle = '#B45309';
              ctx.fillRect(-2.9, -0.5, 5.8, 3.4);
              // Dark coffee lid
              roundRectPath(ctx, -4.1, -5.2, 8.2, 2.2, 1);
              ctx.fillStyle = '#3B261D';
              ctx.fill();
              ctx.stroke();
              // Subtle steam wisp
              ctx.strokeStyle = 'rgba(255,255,255,0.85)';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(-1, -6.5);
              ctx.quadraticCurveTo(1.2, -8.5, -0.8, -10.5);
              ctx.stroke();
              ctx.restore();
            } else if (
              (prof.outfitStyle === 'gehlee-unicorn' || prof.outfitStyle === 'anthony-ending-fairy') &&
              side === -1 &&
              !hm.isLiftingDumbbell &&
              !hm.isEating
            ) {
              this.drawStarWand(ctx, ox + 1.5, 13, -0.55);
            } else if (prof.outfitStyle === 'eugene-george' && side === 1 && !hm.isLiftingDumbbell) {
              this.drawToyDino(ctx, ox + 1.5, 11, 0.92);
            } else if (prof.outfitStyle === 'nicole-peppa' && side === -1 && !hm.isLiftingDumbbell) {
              this.drawTeddyBear(ctx, ox + 4.5, 12, 0.9);
            } else if (prof.outfitStyle === 'primo-jose-rizal' && side === -1 && !hm.isLiftingDumbbell && !hm.isEating) {
              // Vintage leather-bound Rizal book tucked under arm (matches ref)
              ctx.save();
              ctx.translate(ox + 6.5, 11.5);
              ctx.rotate(0.14);
              roundRectPath(ctx, -4.8, -6.5, 9.6, 13, 1.8);
              ctx.fillStyle = '#8B5A2B';
              ctx.fill();
              ctx.lineWidth = 1.7;
              ctx.strokeStyle = INK;
              ctx.stroke();
              // Cream book pages edge
              ctx.fillStyle = '#FEF3C7';
              ctx.fillRect(2.1, -5.2, 2.2, 10.4);
              // Gold cover filigree rectangle
              ctx.strokeStyle = '#F59E0B';
              ctx.lineWidth = 1;
              ctx.strokeRect(-3.4, -4.5, 4.4, 9);
              ctx.restore();
            } else if (
              prof.outfitStyle === 'victoria-josephine-bracken' &&
              side === -1 &&
              !hm.isLiftingDumbbell &&
              !hm.isEating
            ) {
              this.drawAbanikoFan(ctx, ox + 1.5, 14.5, -0.58);
            } else if (
              prof.outfitStyle === 'nathan-lapu-lapu' &&
              !hm.isLiftingDumbbell &&
              !hm.isEating
            ) {
              if (side === -1) {
                this.drawKampilanSword(ctx, ox + 2.8, 15, -0.22);
              } else {
                this.drawKalasagShield(ctx, ox + 6.8, 11.5, 0.08);
              }
            }
          }

          if (hm.isLiftingDumbbell) {
            // Dumbbell bar + iron weight plates in hand
            ctx.save();
            ctx.translate(ox + 4, 16);
            ctx.fillStyle = '#94A3B8';
            ctx.fillRect(-7, -1.6, 14, 3.2);
            roundRectPath(ctx, -9, -5, 4, 10, 1.5);
            ctx.fillStyle = '#1E293B';
            ctx.fill();
            ctx.lineWidth = 1.4;
            ctx.strokeStyle = INK;
            ctx.stroke();
            roundRectPath(ctx, 5, -5, 4, 10, 1.5);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          } else if (hm.isEating && side === 1) {
            // Silver spoon/fork lifted toward mouth while eating
            ctx.fillStyle = '#E2E8F0';
            ctx.strokeStyle = INK;
            ctx.lineWidth = 1.2;
            ctx.fillRect(ox + 2.8, 15.5, 2.4, 8);
            ctx.strokeRect(ox + 2.8, 15.5, 2.4, 8);
          }
          ctx.restore();
        }

        this.drawHousemateOutfit(ctx, prof);

        if (hm.isWashingDishes) {
          // Plate & soapy suds being scrubbed in front of hands over the island sink
          const scrubX = Math.sin(time * 10) * 2.5;
          ctx.save();
          ctx.translate(40 + scrubX, 68);
          ctx.beginPath();
          ctx.ellipse(0, 0, 8.5, 6.5, 0.15, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.lineWidth = 1.8;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(-3, -2, 3, 0, Math.PI * 2);
          ctx.arc(3.5, 1.5, 2.6, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
          ctx.fill();
          ctx.restore();
        } else if (isFolding) {
          // T-shirt actively being folded in Anthony's lap (sleeves tuck in & out)
          const foldPalette: ReadonlyArray<[string, string]> = [
            ['#60A5FA', '#2563EB'],
            ['#F8FAFC', '#CBD5E1'],
            ['#FB7185', '#E11D48'],
            ['#FACC15', '#CA8A04'],
          ];
          const [teeColor, teeShade] = foldPalette[Math.floor(time / 3.2) % foldPalette.length];
          const tuck = (Math.sin(time * 5.2 + hm.index) * 0.5 + 0.5) * 4.5;
          ctx.save();
          ctx.translate(40, 70);
          ctx.rotate(Math.sin(time * 2.6) * 0.08);
          ctx.beginPath();
          ctx.moveTo(-7.5, -5);
          ctx.lineTo(-13.5 + tuck, -1);
          ctx.lineTo(-11 + tuck, 3.8);
          ctx.lineTo(-7, 2);
          ctx.lineTo(-7.5, 7);
          ctx.quadraticCurveTo(0, 8.4, 7.5, 7);
          ctx.lineTo(7, 2);
          ctx.lineTo(11 - tuck, 3.8);
          ctx.lineTo(13.5 - tuck, -1);
          ctx.lineTo(7.5, -5);
          ctx.quadraticCurveTo(0, -3, -7.5, -5);
          ctx.closePath();
          ctx.fillStyle = teeColor;
          ctx.fill();
          ctx.lineWidth = 1.9;
          ctx.strokeStyle = INK;
          ctx.stroke();

          ctx.beginPath();
          ctx.ellipse(0, -4.2, 3.6, 1.5, 0, 0, Math.PI);
          ctx.fillStyle = teeShade;
          ctx.fill();

          // Fold crease line animating across center
          ctx.beginPath();
          ctx.moveTo(-5.5, 1.5);
          ctx.lineTo(5.5, 1.5);
          ctx.strokeStyle = teeShade;
          ctx.lineWidth = 1.3;
          ctx.stroke();
          ctx.restore();
        }

        if (isEmbracing) {
          ctx.save();
          ctx.translate(45, 53);
          ctx.rotate(((-76 - embraceSqueeze * 14) * Math.PI) / 180);
          roundRectPath(ctx, -3, 0, 8, 17, 3.5);
          ctx.fillStyle = sleeveColor;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(1, 18.5, 3.9, 0, Math.PI * 2);
          ctx.fillStyle = prof.skin;
          ctx.fill();
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.restore();
        }
      }

      ctx.save();
      ctx.translate(0, useYogaPose ? 3 : -2);
      if (prof.outfitStyle === 'gehlee-princess') {
        // Foreground lush S-wave blonde side ponytail (buntot) draped IN FRONT of right shoulder (viewer's left)
        ctx.save();
        ctx.translate(0, useYogaPose ? -3 : 2);
        ctx.beginPath();
        ctx.moveTo(23, 34);
        ctx.bezierCurveTo(19.2, 38.5, 17, 44, 19.6, 48.8);
        ctx.bezierCurveTo(17.8, 52.8, 20.6, 57.5, 24.4, 60);
        ctx.bezierCurveTo(27.2, 61.8, 29.8, 62.6, 31.6, 63.2);
        ctx.bezierCurveTo(30, 59.8, 31.8, 56.2, 30, 52);
        ctx.bezierCurveTo(32, 47.8, 30, 43.2, 30.2, 38.6);
        ctx.bezierCurveTo(30.2, 36.2, 29, 34.4, 27.4, 33.8);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 1.85;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#C9AD75';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(21.4, 40.5);
        ctx.quadraticCurveTo(25.4, 42.6, 28.8, 40);
        ctx.moveTo(20.5, 47);
        ctx.quadraticCurveTo(25, 49.4, 29, 46.8);
        ctx.moveTo(21.8, 53.5);
        ctx.quadraticCurveTo(26, 56.2, 29.4, 53.2);
        ctx.moveTo(24.4, 58.6);
        ctx.quadraticCurveTo(27.5, 60.4, 29.8, 59.2);
        ctx.stroke();
        ctx.globalAlpha = 0.92;
        ctx.strokeStyle = '#FFFDF0';
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(21.4, 38.8);
        ctx.quadraticCurveTo(23, 42.8, 21.6, 46.4);
        ctx.moveTo(22, 50);
        ctx.quadraticCurveTo(24, 53.6, 25.8, 57);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = prof.skin;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        for (const ex of [20, 60]) {
          ctx.beginPath();
          ctx.arc(ex, 31.5, 3.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        // Gold-rimmed ruby teardrop earrings w/ sparkle dot
        for (const ex of [18.6, 61.4]) {
          ctx.fillStyle = '#F6DE99';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.arc(ex, 34.2, 1.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#C8102E';
          ctx.strokeStyle = '#F6DE99';
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(ex, 35.4);
          ctx.quadraticCurveTo(ex + 2.6, 38.6, ex, 41.8);
          ctx.quadraticCurveTo(ex - 2.6, 38.6, ex, 35.4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FCA5A5';
          ctx.beginPath();
          ctx.arc(ex - 0.6, 37.7, 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (prof.outfitStyle === 'daniela-we-dont-want-it' || prof.outfitStyle === 'nathan-lapu-lapu') {
        ctx.fillStyle = prof.skin;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        for (const ex of [20, 60]) {
          ctx.beginPath();
          ctx.arc(ex, 31.5, 3.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 2.1;
        for (const ex of [18.5, 61.5]) {
          ctx.beginPath();
          ctx.arc(ex, 36.5, 3.1, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (prof.outfitStyle === 'white-halter-dress') {
        // Victoria ears
        ctx.fillStyle = prof.skin;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        for (const ex of [20, 60]) {
          ctx.beginPath();
          ctx.arc(ex, 31.5, 3.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else if (prof.outfitStyle === 'gehlee-ball-night') {
        // Gehlee Ball Night ears + pearl drop earrings
        ctx.fillStyle = prof.skin;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        for (const ex of [20, 60]) {
          ctx.beginPath();
          ctx.arc(ex, 31.5, 3.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        for (const ex of [18.5, 61.5]) {
          ctx.fillStyle = '#CBD5E1';
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.arc(ex, 34.4, 1, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#64748B';
          ctx.lineWidth = 1.05;
          ctx.beginPath();
          ctx.moveTo(ex, 35.4);
          ctx.quadraticCurveTo(ex + 2.4, 38.2, ex, 40.6);
          ctx.quadraticCurveTo(ex - 2.4, 38.2, ex, 35.4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      } else if (prof.outfitStyle === 'shirt-tie') {
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(19, 34, 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(61, 34, 4, 0, Math.PI * 2);
        ctx.stroke();
      } else if (
        prof.outfitStyle === 'pink-dress' ||
        prof.outfitStyle === 'gold-coord' ||
        prof.outfitStyle === 'tee-khaki'
      ) {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(19, 33, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(61, 33, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (prof.hairStyle === 'race-spiky-fade') {
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(60.5, 35.5, 2.7, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.ellipse(40, 30, 20, 16.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = prof.skin;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = INK;
      ctx.stroke();

      if (prof.hairStyle === 'allen-bald') {
        // Glossy bald crown highlight without dark hair
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(32, 22, 6.5, Math.PI * 1.12, Math.PI * 1.56);
        ctx.stroke();
      } else {
        ctx.beginPath();
        if (prof.hairStyle === 'pixie-part' || prof.hairStyle === 'mikee-christmas-yoga') {
          // Mikee's feminine layered pixie-bob: soft lifted crown, swept side fringe & feathered cheek locks
          ctx.moveTo(18.5, 29);
          ctx.bezierCurveTo(16.5, 13, 26.5, 3.8, 41, 4);
          ctx.bezierCurveTo(55.5, 4, 63.5, 13, 61.5, 29);
          ctx.quadraticCurveTo(57.5, 20, 50, 18.5);
          ctx.quadraticCurveTo(44, 15, 37, 21.5);
          ctx.quadraticCurveTo(30, 23, 25, 19);
          ctx.quadraticCurveTo(21, 22, 18.5, 29);
        } else if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {
          // Gehlee's puffy lifted crown with rounded center part & swooping curtain bangs (matches reference)
          ctx.moveTo(17.5, 34);
          ctx.bezierCurveTo(12, 23, 14, 11, 24.5, 6.5);
          ctx.bezierCurveTo(30, 3.5, 36.5, 4.2, 40, 7.2);
          ctx.bezierCurveTo(43.5, 4.2, 50, 3.5, 55.5, 6.5);
          ctx.bezierCurveTo(66, 11, 68, 23, 62.5, 34);
          ctx.quadraticCurveTo(57.5, 29.5, 54.5, 23.5);
          ctx.quadraticCurveTo(50.5, 18.5, 43, 18.5);
          ctx.quadraticCurveTo(41, 18.5, 40, 14);
          ctx.quadraticCurveTo(39, 18.5, 37, 18.5);
          ctx.quadraticCurveTo(29.5, 18.5, 25.5, 23.5);
          ctx.quadraticCurveTo(22.5, 29.5, 17.5, 34);
        } else if (prof.hairStyle === 'high-side-ponytail') {
          // Victoria replacement: lush dark wavy hair parted near center
          ctx.moveTo(18, 30);
          ctx.bezierCurveTo(15, 13, 26, 4.5, 40, 5);
          ctx.bezierCurveTo(54, 4.5, 65, 13, 62, 30);
          ctx.quadraticCurveTo(56, 17, 42, 16);
          ctx.lineTo(40, 11.5);
          ctx.lineTo(38, 16);
          ctx.quadraticCurveTo(24, 17, 18, 30);
        } else if (prof.hairStyle === 'victoria-josephine-hair') {
          // Half-up twisted crown with soft center part & curtain bangs framing face
          ctx.moveTo(18, 31.5);
          ctx.bezierCurveTo(15, 13.5, 25.5, 4.5, 40, 5.2);
          ctx.bezierCurveTo(54.5, 4.5, 65, 13.5, 62, 31.5);
          ctx.quadraticCurveTo(57.5, 23, 53.5, 18.2);
          ctx.quadraticCurveTo(47.5, 15.2, 41.8, 16.4);
          ctx.lineTo(40, 11.5);
          ctx.lineTo(38.2, 16.4);
          ctx.quadraticCurveTo(32.5, 15.2, 26.5, 18.2);
          ctx.quadraticCurveTo(22.5, 23, 18, 31.5);
        } else if (prof.hairStyle === 'gehlee-princess-tiara') {
          // Sculpted center-parted platinum blonde updo crown matching 4-way sheet
          ctx.moveTo(19.2, 31.8);
          ctx.bezierCurveTo(16.4, 24, 18.2, 14.8, 22.8, 9.8);
          ctx.bezierCurveTo(27.2, 4.8, 35, 3.6, 40, 6.8);
          ctx.bezierCurveTo(45, 3.6, 52.8, 4.8, 57.2, 9.8);
          ctx.bezierCurveTo(61.8, 14.8, 63.6, 24, 60.8, 31.8);
          ctx.quadraticCurveTo(58, 27.6, 57.4, 21.2);
          ctx.quadraticCurveTo(54.5, 15.2, 48.6, 12);
          ctx.quadraticCurveTo(43.4, 9.5, 40, 12);
          ctx.quadraticCurveTo(36.6, 9.5, 31.4, 12);
          ctx.quadraticCurveTo(25.5, 15.2, 22.6, 21.2);
          ctx.quadraticCurveTo(22, 27.6, 19.2, 31.8);
        } else if (prof.hairStyle === 'daniela-ponytail-glasses') {
          // Sleek hair parted on viewer's right and swept diagonally to the LEFT side
          ctx.moveTo(19, 29);
          ctx.bezierCurveTo(16.5, 13.5, 26.5, 5, 40, 5);
          ctx.bezierCurveTo(53.5, 5, 63.5, 13.5, 61, 29);
          ctx.quadraticCurveTo(57, 18.5, 49.5, 14.2);
          ctx.quadraticCurveTo(40, 19.5, 24, 21.5);
          ctx.quadraticCurveTo(20.5, 24.5, 19, 29);
        } else if (prof.hairStyle === 'gehlee-majorette-hat') {
          // Center-parted wispy front hair & feathered cheek strands peeking cleanly below shako hat
          ctx.moveTo(18.6, 31.2);
          ctx.bezierCurveTo(16.8, 20.5, 21.8, 11.5, 40, 11.2);
          ctx.bezierCurveTo(58.2, 11.5, 63.2, 20.5, 61.4, 31.2);
          ctx.quadraticCurveTo(58, 26, 56.6, 21.6);
          ctx.quadraticCurveTo(53, 16.2, 45.2, 15.2);
          ctx.lineTo(40, 13);
          ctx.lineTo(34.8, 15.2);
          ctx.quadraticCurveTo(27, 16.2, 23.4, 21.6);
          ctx.quadraticCurveTo(22, 26, 18.6, 31.2);
          ctx.moveTo(23.8, 16.4);
          ctx.quadraticCurveTo(21.4, 24, 23, 33.4);
          ctx.quadraticCurveTo(25, 26.8, 26, 19);
          ctx.moveTo(56.2, 16.4);
          ctx.quadraticCurveTo(58.6, 24, 57, 33.4);
          ctx.quadraticCurveTo(55, 26.8, 54, 19);
        } else if (prof.hairStyle === 'gehlee-unicorn-hood') {
          // Lush wavy dark brown side hair + soft parted wisps inside Unicorn hood
          ctx.moveTo(21, 23);
          ctx.bezierCurveTo(16.2, 30.5, 16.5, 41.5, 21.5, 48.5);
          ctx.quadraticCurveTo(24.2, 42, 24.5, 28);
          ctx.quadraticCurveTo(30.8, 20.6, 36.8, 24);
          ctx.quadraticCurveTo(30, 17.5, 22.2, 21.2);
          ctx.moveTo(59, 23);
          ctx.bezierCurveTo(63.8, 30.5, 63.5, 41.5, 58.5, 48.5);
          ctx.quadraticCurveTo(55.8, 42, 55.5, 28);
          ctx.quadraticCurveTo(49.2, 20.6, 43.2, 24);
          ctx.quadraticCurveTo(50, 17.5, 57.8, 21.2);
        } else if (
          prof.hairStyle === 'eugene-dolphin-hood' ||
          prof.hairStyle === 'eugene-salmon-hood'
        ) {
          // Jagged Eugene wolf-cut bangs peeking cleanly inside animal hood
          ctx.moveTo(19.5, 27);
          ctx.bezierCurveTo(19, 13, 29, 10, 40, 10);
          ctx.bezierCurveTo(51, 10, 61, 13, 60.5, 27);
          ctx.lineTo(54, 21);
          ctx.lineTo(48, 24.5);
          ctx.lineTo(43.5, 18.5);
          ctx.lineTo(39, 23.5);
          ctx.lineTo(34.5, 18.5);
          ctx.lineTo(28.5, 24);
          ctx.lineTo(24, 20.5);
        } else if (prof.hairStyle === 'andrei-godzilla-hood') {
          // Clean short dark brown Andrei hair peeking neatly beneath Godzilla hood teeth
          ctx.moveTo(20.5, 25);
          ctx.bezierCurveTo(20.5, 16.5, 29, 12.5, 40, 12.5);
          ctx.bezierCurveTo(51, 12.5, 59.5, 16.5, 59.5, 25);
          ctx.quadraticCurveTo(53, 19.5, 40, 19.2);
          ctx.quadraticCurveTo(27, 19.5, 20.5, 25);
        } else if (
          prof.hairStyle === 'nicole-peppa-hood' ||
          prof.hairStyle === 'eugene-george-hood' ||
          prof.hairStyle === 'ethan-dino-hood' ||
          prof.hairStyle === 'calix-dino-hood'
        ) {
          // Soft bangs peeking cleanly inside animal hood opening
          ctx.moveTo(20, 26);
          ctx.bezierCurveTo(20, 14, 30, 10, 40, 10);
          ctx.bezierCurveTo(50, 10, 60, 14, 60, 26);
          ctx.quadraticCurveTo(53, 20, 47, 22);
          ctx.lineTo(42, 18);
          ctx.lineTo(37, 22);
          ctx.quadraticCurveTo(28, 20, 20, 26);
        } else if (prof.hairStyle === 'gehlee-ball-night') {
          ctx.moveTo(19, 29.5);
          ctx.bezierCurveTo(17, 13, 27, 5, 40, 5);
          ctx.bezierCurveTo(53, 5, 63, 13, 61, 29.5);
          ctx.quadraticCurveTo(56.5, 19.5, 49, 18);
          ctx.lineTo(45.8, 24.5);
          ctx.lineTo(42.5, 17.5);
          ctx.lineTo(39, 24.8);
          ctx.lineTo(35.2, 17.5);
          ctx.lineTo(30.8, 24.5);
          ctx.quadraticCurveTo(23.8, 19.5, 19, 29.5);
        } else if (prof.hairStyle === 'parted-wavy-long' || prof.hairStyle === 'nathan-papa-geng-geng') {
          // Center-parted wavy crown framing face
          ctx.moveTo(18, 30);
          ctx.bezierCurveTo(15, 13, 26, 4, 40, 5);
          ctx.bezierCurveTo(54, 4, 65, 13, 62, 30);
          ctx.quadraticCurveTo(57, 17, 42, 16);
          ctx.lineTo(40, 11);
          ctx.lineTo(38, 16);
          ctx.quadraticCurveTo(23, 17, 18, 30);
        } else if (prof.hairStyle === 'nathan-headband') {
          ctx.moveTo(19, 27);
          ctx.bezierCurveTo(18, 12, 28, 5, 40, 6);
          ctx.bezierCurveTo(52, 5, 62, 12, 61, 27);
          ctx.quadraticCurveTo(52, 19, 40, 19);
          ctx.quadraticCurveTo(28, 19, 19, 27);
        } else if (prof.hairStyle === 'nathan-lapu-lapu-hair') {
          // Voluminous curly Lapu-Lapu crown above putong headband
          ctx.moveTo(18, 28);
          ctx.bezierCurveTo(16.5, 13.5, 25, 4.5, 40, 4.8);
          ctx.bezierCurveTo(55, 4.5, 63.5, 13.5, 62, 28);
          ctx.quadraticCurveTo(56, 20, 48, 19);
          ctx.quadraticCurveTo(40, 17.5, 32, 19);
          ctx.quadraticCurveTo(24, 20, 18, 28);
        } else if (prof.hairStyle === 'primo-shaggy' || prof.hairStyle === 'allen-curtain') {
          // Curtain parted waves
          ctx.moveTo(18, 28);
          ctx.bezierCurveTo(15, 13, 25, 4, 40, 6);
          ctx.bezierCurveTo(55, 4, 65, 13, 62, 28);
          ctx.quadraticCurveTo(55, 16, 44, 18);
          ctx.lineTo(40, 11);
          ctx.lineTo(35, 18);
          ctx.quadraticCurveTo(24, 16, 18, 28);
        } else if (prof.hairStyle === 'race-spiky-fade') {
          // Spiky textured top + faded sides
          ctx.moveTo(20, 28);
          ctx.lineTo(19, 17);
          ctx.lineTo(24, 11);
          ctx.lineTo(29, 7);
          ctx.lineTo(35, 10);
          ctx.lineTo(40, 5);
          ctx.lineTo(46, 10);
          ctx.lineTo(52, 7);
          ctx.lineTo(58, 13);
          ctx.lineTo(61, 18);
          ctx.lineTo(60, 28);
          ctx.quadraticCurveTo(54, 18, 48, 20);
          ctx.lineTo(43, 16);
          ctx.lineTo(38, 20);
          ctx.lineTo(33, 16);
          ctx.quadraticCurveTo(26, 18, 20, 28);
        } else if (prof.hairStyle === 'race-disappointed-hair') {
          // Dark brown side-swept short hair matching Race Disappointed Fan sheet
          ctx.moveTo(19, 28);
          ctx.bezierCurveTo(17.5, 18, 19.5, 10, 26.8, 6);
          ctx.bezierCurveTo(32.8, 2.8, 42.5, 2.4, 51, 5.6);
          ctx.bezierCurveTo(58, 8.2, 62, 15.8, 61, 28);
          ctx.quadraticCurveTo(57.8, 19.8, 53.2, 15.8);
          ctx.quadraticCurveTo(44.8, 13.8, 31.8, 16.5);
          ctx.quadraticCurveTo(24.2, 17.8, 19, 28);
        } else if (prof.hairStyle === 'eugene-wolfcut') {
          // Messy wolf-cut bangs
          ctx.moveTo(18, 29);
          ctx.bezierCurveTo(15, 12, 25, 4, 40, 5);
          ctx.bezierCurveTo(55, 4, 65, 12, 62, 29);
          ctx.lineTo(55, 21);
          ctx.lineTo(49, 24);
          ctx.lineTo(44, 18);
          ctx.lineTo(39, 23);
          ctx.lineTo(34, 18);
          ctx.lineTo(27, 24);
          ctx.lineTo(23, 20);
        } else if (prof.hairStyle === 'anthony-part' || prof.hairStyle === 'calix-parted') {
          // Middle-parted hair with loose front strand
          ctx.moveTo(19, 28);
          ctx.bezierCurveTo(17, 13, 27, 4, 40, 6);
          ctx.bezierCurveTo(53, 4, 63, 13, 61, 28);
          ctx.quadraticCurveTo(56, 17, 49, 17);
          ctx.quadraticCurveTo(50, 23, 46, 26);
          ctx.quadraticCurveTo(46, 19, 41, 16);
          ctx.lineTo(40, 11);
          ctx.lineTo(37, 16);
          ctx.quadraticCurveTo(26, 16, 19, 28);
        } else if (prof.hairStyle === 'robbie-swept') {
          // Clean side-swept short dark hair
          ctx.moveTo(19, 27);
          ctx.bezierCurveTo(17, 12, 27, 4.5, 42, 5.5);
          ctx.bezierCurveTo(55, 6, 63, 14, 61, 27);
          ctx.quadraticCurveTo(55, 17, 44, 17);
          ctx.quadraticCurveTo(33, 14, 24, 21);
          ctx.quadraticCurveTo(21, 23, 19, 27);
        } else if (prof.hairStyle === 'ethan-wavy-part') {
          // Soft wavy middle-parted curtain hair
          ctx.moveTo(18, 28);
          ctx.bezierCurveTo(15, 12, 26, 4, 40, 6);
          ctx.bezierCurveTo(54, 4, 65, 12, 62, 28);
          ctx.quadraticCurveTo(56, 18, 47, 20);
          ctx.quadraticCurveTo(43, 15, 40, 11.5);
          ctx.quadraticCurveTo(37, 15, 33, 20);
          ctx.quadraticCurveTo(24, 18, 18, 28);
        } else if (prof.hairStyle === 'raheel-tousled') {
          // Tousled athletic curls
          ctx.moveTo(18.5, 28);
          ctx.bezierCurveTo(15, 11, 26, 3.5, 40, 5);
          ctx.bezierCurveTo(54, 3.5, 65, 11, 61.5, 28);
          ctx.quadraticCurveTo(55, 19, 48, 22);
          ctx.quadraticCurveTo(44, 15, 39, 20);
          ctx.quadraticCurveTo(33, 15, 28, 22);
          ctx.quadraticCurveTo(22, 19, 18.5, 28);
        } else if (prof.hairStyle === 'andrei-buzz') {
          // Tight athletic buzzcut hairline
          ctx.moveTo(20, 26);
          ctx.bezierCurveTo(19, 13, 28, 6.5, 40, 6.5);
          ctx.bezierCurveTo(52, 6.5, 61, 13, 60, 26);
          ctx.quadraticCurveTo(54, 17, 40, 16.5);
          ctx.quadraticCurveTo(26, 17, 20, 26);
        } else if (prof.hairStyle === 'primo-rizal-hair') {
          // Classic swept-back Rizal hair with signature wavy front curl & right side part
          ctx.moveTo(19, 28);
          ctx.bezierCurveTo(15.5, 13, 25, 4.5, 40, 4.8);
          ctx.bezierCurveTo(54.5, 4.8, 64, 12.5, 61, 28);
          ctx.quadraticCurveTo(57, 19, 49.5, 16.5);
          ctx.quadraticCurveTo(44, 12.5, 38, 17);
          ctx.quadraticCurveTo(30, 21.5, 22, 19.5);
          ctx.quadraticCurveTo(20, 23, 19, 28);
        } else if (prof.hairStyle === 'primo-presidente-hair') {
          // Neat presidential side-swept hair
          ctx.moveTo(19.5, 27.5);
          ctx.bezierCurveTo(17, 13, 27, 5, 41, 5.2);
          ctx.bezierCurveTo(54.5, 5.2, 63, 13, 60.5, 27.5);
          ctx.quadraticCurveTo(55, 16.5, 43, 16);
          ctx.quadraticCurveTo(31, 14, 24, 20.5);
          ctx.quadraticCurveTo(21, 23, 19.5, 27.5);
        } else if (
          prof.hairStyle === 'nicole-halfup' ||
          prof.hairStyle === 'cianne-glam-waves' ||
          prof.hairStyle === 'shea-sleek-straight' ||
          prof.hairStyle === 'ahtisa-crown-waves' ||
          prof.hairStyle === 'lorelaine-sleepy'
        ) {
          // Center-parted glam / half-up crown framing the face
          ctx.moveTo(18, 29);
          ctx.bezierCurveTo(15.5, 12, 26, 4.5, 40, 5.5);
          ctx.bezierCurveTo(54, 4.5, 64.5, 12, 62, 29);
          ctx.quadraticCurveTo(56, 18, 43, 16.5);
          ctx.lineTo(40, 11);
          ctx.lineTo(37, 16.5);
          ctx.quadraticCurveTo(24, 18, 18, 29);
        } else if (prof.hairStyle === 'gehlee-kpop-buns') {
          // Center-parted blonde curtain bangs matching reference sheet
          ctx.moveTo(18.5, 27);
          ctx.bezierCurveTo(16, 10, 29, 4.5, 40, 6.5);
          ctx.bezierCurveTo(51, 4.5, 64, 10, 61.5, 27);
          ctx.quadraticCurveTo(56, 19, 49.5, 22);
          ctx.quadraticCurveTo(46, 15.5, 40, 17);
          ctx.quadraticCurveTo(34, 15.5, 30.5, 22);
          ctx.quadraticCurveTo(24, 19, 18.5, 27);
        } else {
          ctx.moveTo(19, 28);
          ctx.bezierCurveTo(16, 13, 26, 5, 40, 5);
          ctx.bezierCurveTo(54, 5, 64, 13, 61, 28);
          ctx.quadraticCurveTo(55, 18, 46, 19);
          ctx.quadraticCurveTo(40, 14, 34, 19);
          ctx.quadraticCurveTo(25, 18, 19, 28);
        }
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Soft cheek-framing curtain bangs & layered side locks
        if (
          (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') ||
          prof.hairStyle === 'gehlee-princess-cap' ||
          prof.hairStyle === 'gehlee-pink-ribbon'
        ) {
          ctx.fillStyle = prof.hair;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.9;
          for (const sx of [-1, 1] as const) {
            // Swept curtain bang draping cheek-to-shoulder
            ctx.beginPath();
            ctx.moveTo(40 + sx * 12, 13.5);
            ctx.bezierCurveTo(
              40 + sx * 21,
              15.5,
              40 + sx * 26.5,
              26,
              40 + sx * 23,
              37,
            );
            ctx.quadraticCurveTo(40 + sx * 20, 31.5, 40 + sx * 18.5, 24.5);
            ctx.quadraticCurveTo(40 + sx * 14.5, 18.5, 40 + sx * 5.5, 16);
            ctx.quadraticCurveTo(40 + sx * 9, 14, 40 + sx * 12, 13.5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Subtle inner part/bang crease line
            ctx.strokeStyle = INK;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(40 + sx * 1.5, 8.5);
            ctx.quadraticCurveTo(40 + sx * 12, 10, 40 + sx * 19.5, 21.5);
            ctx.stroke();
          }
          // Tiny wispy center parting strand curling downward cleanly
          ctx.beginPath();
          ctx.moveTo(39.5, 9);
          ctx.quadraticCurveTo(37, 13, 35, 15.5);
          ctx.moveTo(40.5, 9);
          ctx.quadraticCurveTo(43, 13, 45, 15.5);
          ctx.stroke();
        } else if (prof.hairStyle === 'daniela-ponytail-glasses') {
          // Glossy side-swept crown strands + loose front face-framing pieces out
          ctx.save();
          ctx.lineCap = 'round';
          // Sleek parting crease & sheen arcs pulled up toward ponytail
          ctx.strokeStyle = '#6A483B';
          ctx.lineWidth = 1.45;
          ctx.beginPath();
          ctx.moveTo(46.5, 8.5);
          ctx.quadraticCurveTo(35.5, 10.8, 24.5, 18.2);
          ctx.moveTo(49.8, 9.4);
          ctx.quadraticCurveTo(54.8, 12.6, 58, 19);
          ctx.stroke();
          ctx.strokeStyle = '#24150F';
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.moveTo(48.8, 7.6);
          ctx.quadraticCurveTo(47.2, 11.4, 48.2, 14.8);
          ctx.moveTo(47, 9.6);
          ctx.quadraticCurveTo(38.5, 14, 26.8, 18.8);
          ctx.stroke();

          // Soft loose front face-framing piece out on viewer's LEFT (longer wavy tendril)
          ctx.fillStyle = prof.hair;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.55;
          ctx.beginPath();
          ctx.moveTo(23.5, 18.5);
          ctx.bezierCurveTo(18.5, 22.8, 16.5, 31.2, 19.6, 39.2);
          ctx.quadraticCurveTo(21.4, 34.4, 21.6, 27.6);
          ctx.quadraticCurveTo(22.4, 22.8, 26.2, 19.2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Matching delicate front face-framing piece out on viewer's RIGHT
          ctx.beginPath();
          ctx.moveTo(56.5, 18.5);
          ctx.bezierCurveTo(61.5, 22.8, 63.5, 31.2, 60.4, 38.6);
          ctx.quadraticCurveTo(58.6, 33.8, 58.4, 27.4);
          ctx.quadraticCurveTo(57.6, 22.8, 53.8, 19.2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Fine sheen highlights on the loose front strands
          ctx.strokeStyle = '#6A483B';
          ctx.lineWidth = 1.05;
          ctx.beginPath();
          ctx.moveTo(21.2, 21.8);
          ctx.quadraticCurveTo(19.2, 27.8, 19.8, 34);
          ctx.moveTo(58.8, 21.8);
          ctx.quadraticCurveTo(60.8, 27.8, 60.2, 33.8);
          ctx.stroke();
          ctx.restore();
        } else if (prof.hairStyle === 'gehlee-princess-tiara') {
          // Billowing S-curve blonde curtain bangs, glossy sheen & fine strand shading (front)
          ctx.save();
          ctx.fillStyle = prof.hair;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.65;
          ctx.lineJoin = 'round';
          for (const sx of [-1, 1] as const) {
            ctx.beginPath();
            ctx.moveTo(40 + sx * 2.6, 8.6);
            ctx.bezierCurveTo(40 + sx * 10.5, 9.4, 40 + sx * 17.2, 16.5, 40 + sx * 18.5, 24.4);
            ctx.bezierCurveTo(40 + sx * 19.4, 28, 40 + sx * 20.8, 30.8, 40 + sx * 21.6, 33.4);
            ctx.quadraticCurveTo(40 + sx * 17.2, 30.2, 40 + sx * 14.8, 24.8);
            ctx.quadraticCurveTo(40 + sx * 12, 18.5, 40 + sx * 6.2, 15);
            ctx.quadraticCurveTo(40 + sx * 3.2, 13.2, 40 + sx * 0.5, 11);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          ctx.lineCap = 'round';
          ctx.strokeStyle = '#FFFDF0';
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          ctx.moveTo(27.8, 11.4);
          ctx.quadraticCurveTo(33.2, 7.8, 38, 9.6);
          ctx.moveTo(52.2, 11.4);
          ctx.quadraticCurveTo(46.8, 7.8, 42, 9.6);
          ctx.stroke();
          ctx.globalAlpha = 0.88;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(25.6, 15.6);
          ctx.quadraticCurveTo(22.4, 21.8, 22, 27.6);
          ctx.moveTo(54.4, 15.6);
          ctx.quadraticCurveTo(57.6, 21.8, 58, 27.6);
          ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = '#C9AD75';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(40, 6.8);
          ctx.lineTo(40, 11.6);
          ctx.moveTo(34.5, 9.8);
          ctx.quadraticCurveTo(28.2, 14.2, 25, 21.6);
          ctx.moveTo(45.5, 9.8);
          ctx.quadraticCurveTo(51.8, 14.2, 55, 21.6);
          ctx.stroke();
          ctx.restore();
        } else if (prof.hairStyle === 'gehlee-majorette-hat') {
          // Delicate wispy front parting & sheen highlights below shako hat
          ctx.save();
          ctx.lineCap = 'round';
          ctx.strokeStyle = INK;
          ctx.globalAlpha = 0.7;
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.moveTo(33.6, 15);
          ctx.quadraticCurveTo(29, 18.4, 26.8, 22.4);
          ctx.moveTo(46.4, 15);
          ctx.quadraticCurveTo(51, 18.4, 53.2, 22.4);
          ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = '#755440';
          ctx.lineWidth = 1.35;
          ctx.beginPath();
          ctx.moveTo(26.6, 17.2);
          ctx.quadraticCurveTo(23.8, 22, 23.4, 27.6);
          ctx.moveTo(53.4, 17.2);
          ctx.quadraticCurveTo(56.2, 22, 56.6, 27.6);
          ctx.stroke();
          ctx.restore();
        } else if (prof.hairStyle === 'race-disappointed-hair') {
          ctx.save();
          ctx.lineCap = 'round';
          ctx.strokeStyle = '#5E473B';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(29.2, 8.4);
          ctx.quadraticCurveTo(38.5, 4.8, 49.2, 7.8);
          ctx.moveTo(26, 12.6);
          ctx.quadraticCurveTo(35.8, 9.2, 45, 11.2);
          ctx.stroke();
          ctx.globalAlpha = 0.6;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(21.8, 17.5);
          ctx.quadraticCurveTo(24.5, 12.8, 30.2, 10.2);
          ctx.stroke();
          ctx.restore();
        } else if (prof.hairStyle === 'victoria-josephine-hair') {
          // Half-up twisted crown depth creases, sheen highlights & soft wavy cheek tendrils
          ctx.save();
          ctx.lineCap = 'round';
          ctx.strokeStyle = '#5C4335';
          ctx.lineWidth = 1.65;
          ctx.beginPath();
          ctx.moveTo(26.5, 10.2);
          ctx.quadraticCurveTo(32.5, 7, 38, 9.2);
          ctx.moveTo(53.5, 10.2);
          ctx.quadraticCurveTo(47.5, 7, 42, 9.2);
          ctx.stroke();
          ctx.strokeStyle = '#251812';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(40, 5.4);
          ctx.lineTo(40, 11.4);
          ctx.moveTo(32.5, 10.5);
          ctx.quadraticCurveTo(25.5, 14.5, 22, 22.5);
          ctx.moveTo(47.5, 10.5);
          ctx.quadraticCurveTo(54.5, 14.5, 58, 22.5);
          ctx.stroke();
          ctx.fillStyle = prof.hair;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.65;
          for (const sx of [-1, 1] as const) {
            ctx.beginPath();
            ctx.moveTo(40 + sx * 19.2, 20.5);
            ctx.bezierCurveTo(
              40 + sx * 23.2,
              25.5,
              40 + sx * 22.8,
              33.5,
              40 + sx * 19.2,
              39.5,
            );
            ctx.quadraticCurveTo(
              40 + sx * 18.2,
              33.5,
              40 + sx * 17.8,
              24.5,
            );
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        } else if (prof.hairStyle === 'pixie-part' || prof.hairStyle === 'mikee-christmas-yoga') {
          ctx.fillStyle = prof.hair;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.6;
          for (const sx of [-1, 1] as const) {
            ctx.beginPath();
            ctx.moveTo(40 + sx * 19.5, 22);
            ctx.quadraticCurveTo(40 + sx * 21.5, 29, 40 + sx * 17.5, 34.5);
            ctx.quadraticCurveTo(40 + sx * 18, 28, 40 + sx * 16.5, 23);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        }
      }

      if (prof.hairStyle === 'gehlee-ball-night') {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#6E5B54';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(29, 9.5);
        ctx.quadraticCurveTo(35.5, 6.8, 41.5, 8.6);
        ctx.moveTo(51, 9.5);
        ctx.quadraticCurveTo(45, 6.8, 39, 8.6);
        ctx.stroke();
        // Delicate curved cheek tendrils
        for (const sx of [-1, 1] as const) {
          ctx.beginPath();
          ctx.moveTo(40 + sx * 18.5, 22.5);
          ctx.bezierCurveTo(40 + sx * 22.5, 29.5, 40 + sx * 21.2, 36, 40 + sx * 17.5, 39.2);
          ctx.strokeStyle = INK;
          ctx.lineWidth = 3.4;
          ctx.stroke();
          ctx.strokeStyle = prof.hair;
          ctx.lineWidth = 1.7;
          ctx.stroke();
        }
        ctx.restore();
      }

      if (prof.hairStyle === 'gehlee-kpop-buns') {
        // Glossy highlights, deep strand grooves, center part & wavy S-curve face-framing tendrils
        ctx.save();
        ctx.lineCap = 'round';
        // Gloss arcs
        const prevAlpha = ctx.globalAlpha;
        ctx.strokeStyle = '#FFFDE8';
        ctx.lineWidth = 2;
        ctx.globalAlpha = prevAlpha * 0.9;
        ctx.beginPath();
        ctx.moveTo(26, 11.5);
        ctx.quadraticCurveTo(32, 7.5, 38, 10.5);
        ctx.moveTo(54, 11.5);
        ctx.quadraticCurveTo(48, 7.5, 42, 10.5);
        ctx.stroke();
        ctx.globalAlpha = prevAlpha;
        // Strand grooves
        ctx.strokeStyle = '#DFD090';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(29, 8.5);
        ctx.quadraticCurveTo(27, 12.5, 28.5, 16.5);
        ctx.moveTo(51, 8.5);
        ctx.quadraticCurveTo(53, 12.5, 51.5, 16.5);
        ctx.stroke();
        // Center part line
        ctx.strokeStyle = 'rgba(59,38,29,0.52)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(40, 6.5);
        ctx.lineTo(40, 16.5);
        ctx.stroke();
        // Tiny short temple baby-hair wisps (tucked cleanly near upper cheek)
        for (const sx of [-1, 1] as const) {
          ctx.beginPath();
          ctx.moveTo(40 + sx * 19.5, 21.5);
          ctx.quadraticCurveTo(40 + sx * 22.5, 27, 40 + sx * 19.8, 32);
          ctx.strokeStyle = INK;
          ctx.lineWidth = 3.4;
          ctx.stroke();
          ctx.strokeStyle = prof.hair;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
        ctx.restore();
        // Layered pink + white X hairclips + tiny 4-point sparkle
        this.drawKpopHairClips(ctx, 52.5, 12, 0.92, -0.07);
      }

      if (prof.hairStyle === 'gehlee-princess-cap') {
        // Wider, snugger royal blue backwards snapback cap sitting flush over her wavy hair
        ctx.beginPath();
        ctx.arc(40, 2.6, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = '#1E3A8A';
        ctx.fill();
        ctx.lineWidth = 1.7;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(14.5, 23.5);
        ctx.bezierCurveTo(15, 7.2, 25.5, 3.2, 40, 3.2);
        ctx.bezierCurveTo(54.5, 3.2, 65, 7.2, 65.5, 23.5);
        ctx.lineTo(52, 23.5);
        ctx.ellipse(40, 23.5, 12, 9.8, 0, 0, Math.PI, true);
        ctx.closePath();
        ctx.fillStyle = '#1D4ED8';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = '#1E3A8A';
        ctx.lineWidth = 1.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(19.5, 16);
        ctx.quadraticCurveTo(23.8, 8.8, 32.5, 6.2);
        ctx.moveTo(60.5, 16);
        ctx.quadraticCurveTo(56.2, 8.8, 47.5, 6.2);
        ctx.stroke();
        ctx.restore();

        // Dark strap bar inside the backwards cutout
        roundRectPath(ctx, 28.8, 20.4, 22.4, 3.5, 1.6);
        ctx.fillStyle = '#1E3A8A';
        ctx.fill();
        ctx.lineWidth = 1.45;
        ctx.strokeStyle = INK;
        ctx.stroke();
      }

      if (prof.hairStyle === 'gehlee-pink-ribbon') {
        // Bright crimson ribbon bow perched on upper right side of Gehlee's hair (matches ref)
        ctx.save();
        ctx.translate(54.5, 11.5);
        ctx.rotate(0.45);
        // Trailing ribbon tails
        ctx.beginPath();
        ctx.moveTo(-2, 1);
        ctx.lineTo(-5.5, 11.5);
        ctx.lineTo(-1, 9.5);
        ctx.lineTo(0, 1);
        ctx.closePath();
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(1, 1);
        ctx.lineTo(6.5, 10.5);
        ctx.lineTo(2.5, 9.5);
        ctx.lineTo(-0.5, 1);
        ctx.closePath();
        ctx.fillStyle = '#E11D48';
        ctx.fill();
        ctx.stroke();
        // Left & right bow loops
        ctx.beginPath();
        ctx.ellipse(-5.5, -1, 6.2, 4.2, -0.25, 0, Math.PI * 2);
        ctx.fillStyle = '#E11D48';
        ctx.fill();
        ctx.lineWidth = 1.7;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(5.5, -1, 6.2, 4.2, 0.25, 0, Math.PI * 2);
        ctx.fillStyle = '#EF4444';
        ctx.fill();
        ctx.stroke();
        // Center bow knot
        ctx.beginPath();
        ctx.arc(0, -0.5, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = '#B91C1C';
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      if (prof.hairStyle === 'victoria-josephine-hair') {
        // White sampaguita flower cluster & ivory ribbon tails pinned at upper-RIGHT of head
        this.drawSampaguitaHairClip(ctx, 54.5, 13.8, 1, 0.28);
      }

      if (prof.hairStyle === 'mikee-christmas-yoga') {
        // Festive red Santa hat with fluffy white scalloped brim & drooping pom-pom
        ctx.beginPath();
        ctx.moveTo(18, 19);
        ctx.bezierCurveTo(18, 3, 32, -4, 46, -1);
        ctx.bezierCurveTo(57, 2, 63, 14, 62, 23);
        ctx.lineTo(56, 21);
        ctx.quadraticCurveTo(51, 12, 42, 12);
        ctx.closePath();
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(17, 18);
        ctx.quadraticCurveTo(25, 12, 33, 16);
        ctx.quadraticCurveTo(40, 11, 47, 16);
        ctx.quadraticCurveTo(55, 12, 62, 18);
        ctx.quadraticCurveTo(63, 23, 57, 23);
        ctx.quadraticCurveTo(49, 19, 40, 21);
        ctx.quadraticCurveTo(31, 19, 22, 23);
        ctx.quadraticCurveTo(16, 23, 17, 18);
        ctx.closePath();
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(63, 26, 4.8, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      if (prof.hairStyle === 'nathan-headband') {
        // Nathan's bright yellow sweatband across forehead
        ctx.beginPath();
        ctx.moveTo(19, 24);
        ctx.quadraticCurveTo(40, 15, 61, 24);
        ctx.lineTo(61, 17);
        ctx.quadraticCurveTo(40, 9, 19, 17);
        ctx.closePath();
        ctx.fillStyle = '#FACC15';
        ctx.fill();
        ctx.lineWidth = 2.1;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else if (prof.hairStyle === 'nathan-lapu-lapu-hair') {
        // Crimson folded putong headband across forehead + side knot ribbon tail
        ctx.beginPath();
        ctx.moveTo(60, 19.5);
        ctx.lineTo(66.5, 25);
        ctx.lineTo(62.2, 27.2);
        ctx.lineTo(59, 22);
        ctx.closePath();
        ctx.fillStyle = '#B91C1C';
        ctx.fill();
        ctx.lineWidth = 1.45;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(18.5, 23.2);
        ctx.quadraticCurveTo(40, 14.5, 61.5, 23.2);
        ctx.lineTo(61.5, 16.2);
        ctx.quadraticCurveTo(40, 9.2, 18.5, 16.2);
        ctx.closePath();
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.lineWidth = 2.1;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.strokeStyle = '#991B1B';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(22, 18.5);
        ctx.quadraticCurveTo(40, 13.8, 58, 18.8);
        ctx.stroke();
      }

      if (prof.hairStyle === 'blonde-ponytail') {
        ctx.fillStyle = '#E5CA8E';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(31, 14);
        ctx.quadraticCurveTo(21, 22, 22, 35);
        ctx.quadraticCurveTo(26, 30, 33, 19);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(49, 14);
        ctx.quadraticCurveTo(59, 22, 58, 35);
        ctx.quadraticCurveTo(54, 30, 47, 19);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      if (isEmbracing) {
        // Happy sweet smile + rosy cheeks while being hugged ("Goodnight!", "So sweet!")
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(31, 30, 3.4, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(49, 30, 3.4, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();

        ctx.fillStyle = 'rgba(232, 54, 99, 0.52)';
        ctx.beginPath();
        ctx.ellipse(24.5, 34, 3.8, 2.3, 0, 0, Math.PI * 2);
        ctx.ellipse(55.5, 34, 3.8, 2.3, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(35.5, 34.5);
        ctx.quadraticCurveTo(40, 39, 44.5, 34.5);
        ctx.stroke();
      } else if (hm.isSleeping || hm.inBed) {
        // Peaceful closed sleeping eyes + rosy cheeks + tiny sleepy mouth
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.arc(31, 29.5, 3.3, 0.15, Math.PI - 0.15);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(49, 29.5, 3.3, 0.15, Math.PI - 0.15);
        ctx.stroke();

        ctx.fillStyle = 'rgba(232, 54, 99, 0.28)';
        ctx.beginPath();
        ctx.ellipse(25, 34, 3.3, 2, 0, 0, Math.PI * 2);
        ctx.ellipse(55, 34, 3.3, 2, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(40, 36, 2.3, 2.6, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#BE123C';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else if (hm.hugged && hm.isBothered) {
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(31, 30.3, 3.2, 0, Math.PI * 2);
        ctx.arc(49, 30.3, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(31.8, 29.3, 1, 0, Math.PI * 2);
        ctx.arc(49.8, 29.3, 1, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = prof.skin;
        ctx.fillRect(26.5, 25.8, 9, 3.2);
        ctx.fillRect(44.5, 25.8, 9, 3.2);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(26.5, 28.6);
        ctx.lineTo(35.2, 29.1);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(44.8, 29.1);
        ctx.lineTo(53.5, 28.6);
        ctx.stroke();

        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(26, 23.6);
        ctx.lineTo(34.5, 25.8);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(54, 23.6);
        ctx.lineTo(45.5, 25.8);
        ctx.stroke();

        ctx.fillStyle = 'rgba(232, 54, 99, 0.28)';
        ctx.beginPath();
        ctx.ellipse(25, 34, 3.4, 2.1, 0, 0, Math.PI * 2);
        ctx.ellipse(55, 34, 3.4, 2.1, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(35, 37.4);
        ctx.quadraticCurveTo(40, 32.6, 45, 37.4);
        ctx.stroke();

        ctx.strokeStyle = '#DC2626';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(54, 18.5);
        ctx.quadraticCurveTo(56, 20.5, 54, 22.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(59, 18.5);
        ctx.quadraticCurveTo(57, 20.5, 59, 22.5);
        ctx.stroke();
      } else if (hm.hugged) {
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(31, 29, 3.4, 0, Math.PI * 2);
        ctx.arc(49, 29, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(32, 27.6, 1.25, 0, Math.PI * 2);
        ctx.arc(50, 27.6, 1.25, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(232, 54, 99, 0.44)';
        ctx.beginPath();
        ctx.ellipse(25, 34, 3.8, 2.3, 0, 0, Math.PI * 2);
        ctx.ellipse(55, 34, 3.8, 2.3, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        if (hm.hadBeenBothered) {
          ctx.moveTo(34.5, 34);
          ctx.quadraticCurveTo(40, 40.2, 45.5, 34);
          ctx.stroke();
          ctx.fillStyle = '#38BDF8';
          ctx.beginPath();
          ctx.moveTo(57, 19);
          ctx.quadraticCurveTo(60, 24, 57, 26);
          ctx.quadraticCurveTo(54, 24, 57, 19);
          ctx.fill();
        } else {
          ctx.moveTo(35.2, 34.2);
          ctx.quadraticCurveTo(40, 38.8, 44.8, 34.2);
          ctx.stroke();
        }
      } else if (hm.isScared) {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(31, 28.5, 4.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(49, 28.5, 4.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(32, 28.5, 2.2, 0, Math.PI * 2);
        ctx.arc(50, 28.5, 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#BE123C';
        ctx.beginPath();
        ctx.ellipse(40, 35.5, 3.2, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.moveTo(60, 20);
        ctx.quadraticCurveTo(64, 26, 60, 28);
        ctx.quadraticCurveTo(56, 26, 60, 20);
        ctx.fill();
      } else if (isFolding) {
        // Focused downward gaze toward the t-shirt being folded
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(31, 30.8, 3.1, 0, Math.PI * 2);
        ctx.arc(49, 30.8, 3.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(31.8, 29.7, 1.05, 0, Math.PI * 2);
        ctx.arc(49.8, 29.7, 1.05, 0, Math.PI * 2);
        ctx.fill();

        // Relaxed drooping lids for that cozy slumped laundry mood
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(31, 29.4, 3.5, Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(49, 29.4, 3.5, Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();

        // Tiny relaxed smile
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(37, 35.4);
        ctx.quadraticCurveTo(40, 37.2, 43, 35.4);
        ctx.stroke();
      } else if (prof.outfitStyle === 'race-disappointed') {
        // Always disappointed fan meme expression: furrowed thick brows, heavy-lidded gaze & frown
        ctx.fillStyle = 'rgba(232, 121, 106, 0.36)';
        ctx.beginPath();
        ctx.ellipse(25, 33.8, 3.4, 2, 0, 0, Math.PI * 2);
        ctx.ellipse(55, 33.8, 3.4, 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineCap = 'round';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(26.5, 24.4);
        ctx.lineTo(35.2, 27.2);
        ctx.moveTo(53.5, 24.4);
        ctx.lineTo(44.8, 27.2);
        ctx.stroke();
        ctx.fillStyle = '#1E1B18';
        ctx.beginPath();
        ctx.arc(31, 30.4, 3.1, 0, Math.PI * 2);
        ctx.arc(49, 30.4, 3.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(32, 29.5, 1.05, 0, Math.PI * 2);
        ctx.arc(50, 29.5, 1.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = prof.skin;
        ctx.fillRect(27.2, 26.5, 7.6, 2.4);
        ctx.fillRect(45.2, 26.5, 7.6, 2.4);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(27.5, 28.9);
        ctx.lineTo(34.5, 29.3);
        ctx.moveTo(52.5, 28.9);
        ctx.lineTo(45.5, 29.3);
        ctx.stroke();
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(36, 37.2);
        ctx.quadraticCurveTo(40, 34, 44, 37.2);
        ctx.stroke();
      } else if (prof.outfitStyle === 'lans-uchiha-hyuga') {
        // Soft peach blush
        ctx.fillStyle = 'rgba(255, 118, 128, 0.4)';
        ctx.beginPath();
        ctx.ellipse(24.5, 33.8, 3.4, 2, 0, 0, Math.PI * 2);
        ctx.ellipse(55.5, 33.8, 3.4, 2, 0, 0, Math.PI * 2);
        ctx.fill();
        // Viewer's Left Eye: Crimson Sharingan (red iris, inner ring, pupil & 3 tomoe)
        ctx.beginPath();
        ctx.arc(31, 29.4, 3.7, 0, Math.PI * 2);
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(31, 29.4, 2.2, 0, Math.PI * 2);
        ctx.lineWidth = 0.65;
        ctx.strokeStyle = '#1F120E';
        ctx.stroke();
        ctx.fillStyle = '#180D0B';
        ctx.beginPath();
        ctx.arc(31, 29.4, 1.05, 0, Math.PI * 2);
        ctx.arc(31, 27.2, 0.65, 0, Math.PI * 2);
        ctx.arc(29.1, 30.5, 0.65, 0, Math.PI * 2);
        ctx.arc(32.9, 30.5, 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(32.2, 28.1, 0.95, 0, Math.PI * 2);
        ctx.fill();
        // Viewer's Right Eye: Pale Lavender-Pearl Byakugan (no dark pupil)
        ctx.beginPath();
        ctx.arc(49, 29.4, 3.7, 0, Math.PI * 2);
        ctx.fillStyle = '#EDE9F7';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(49, 29.4, 2.35, 0, Math.PI * 2);
        ctx.lineWidth = 0.95;
        ctx.strokeStyle = '#A79BC6';
        ctx.stroke();
        ctx.fillStyle = '#F8F7FC';
        ctx.beginPath();
        ctx.arc(49, 29.4, 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(50.2, 28.1, 1, 0, Math.PI * 2);
        ctx.fill();
        // Subtle upper lashes + gentle smile
        ctx.strokeStyle = INK;
        ctx.lineCap = 'round';
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.moveTo(26.4, 27);
        ctx.quadraticCurveTo(31, 24.5, 35.4, 27);
        ctx.moveTo(44.6, 27);
        ctx.quadraticCurveTo(49, 24.5, 53.6, 27);
        ctx.stroke();
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(36.6, 34.8);
        ctx.quadraticCurveTo(40, 37.3, 43.4, 34.8);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(31, 29, 3.3, 0, Math.PI * 2);
        ctx.arc(49, 29, 3.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(32, 27.6, 1.2, 0, Math.PI * 2);
        ctx.arc(50, 27.6, 1.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(36.5, 34.5);
        ctx.quadraticCurveTo(40, 37, 43.5, 34.5);
        ctx.stroke();
      }

      if (
        (prof.id === 'primo' ||
          prof.hairStyle === 'primo-shaggy' ||
          prof.hairStyle === 'primo-rizal-hair' ||
          prof.hairStyle === 'primo-presidente-hair') &&
        !hm.isSleeping &&
        !hm.inBed &&
        !hm.isScared
      ) {
        // Sleek thin Primo mustache across ALL Primo looks (classic + skins, idle + hugging)
        ctx.save();
        ctx.strokeStyle = '#231814';
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(33.4, 33.4);
        ctx.quadraticCurveTo(36.5, 31.6, 39.2, 33);
        ctx.moveTo(40.8, 33);
        ctx.quadraticCurveTo(43.5, 31.6, 46.6, 33.4);
        ctx.stroke();
        ctx.restore();
      }

      if (prof.outfitStyle === 'race-glasses-coffee' || prof.hairStyle === 'daniela-ponytail-glasses') {
        // Thin dark-rimmed eyeglasses over front eyes
        ctx.save();
        ctx.fillStyle = 'rgba(224, 242, 254, 0.28)';
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 1.9;
        roundRectPath(ctx, 24.5, 24.2, 12.2, 9.2, 3);
        ctx.fill();
        ctx.stroke();
        roundRectPath(ctx, 43.3, 24.2, 12.2, 9.2, 3);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(36.7, 28.2);
        ctx.lineTo(43.3, 28.2);
        ctx.moveTo(21, 27.5);
        ctx.lineTo(24.5, 28);
        ctx.moveTo(55.5, 28);
        ctx.lineTo(59, 27.5);
        ctx.stroke();
        ctx.restore();
      } else if (prof.hairStyle === 'lorelaine-sleepy') {
        // Black contoured eye sleep mask covering eyes (matches ref, no box!)
        ctx.save();
        ctx.strokeStyle = '#18181B';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(20, 28);
        ctx.lineTo(60, 28);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(23.5, 26);
        ctx.quadraticCurveTo(31, 22.5, 40, 25.2);
        ctx.quadraticCurveTo(49, 22.5, 56.5, 26);
        ctx.quadraticCurveTo(58, 30.5, 53.5, 33.2);
        ctx.quadraticCurveTo(46.5, 34.5, 40, 31.2);
        ctx.quadraticCurveTo(33.5, 34.5, 26.5, 33.2);
        ctx.quadraticCurveTo(22, 30.5, 23.5, 26);
        ctx.closePath();
        ctx.fillStyle = '#18181B';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Soft sheen on sleep mask pillows
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(31, 27.5, 3.2, Math.PI * 1.1, Math.PI * 1.8);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(49, 27.5, 3.2, Math.PI * 1.1, Math.PI * 1.8);
        ctx.stroke();
        ctx.restore();
      }

      if (prof.hairStyle === 'high-side-ponytail') {
        // Victoria replacement: thick white arched headband across top of head
        ctx.beginPath();
        ctx.moveTo(20.5, 22);
        ctx.bezierCurveTo(22, 7.5, 58, 7.5, 59.5, 22);
        ctx.lineTo(56.5, 22.5);
        ctx.bezierCurveTo(55, 11.5, 25, 11.5, 23.5, 22.5);
        ctx.closePath();
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 1.9;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else if (prof.hairStyle === 'gehlee-princess-tiara') {
        this.drawGoldTiara(ctx, 40, 10.5, 1);
      } else if (prof.hairStyle === 'gehlee-majorette-hat') {
        this.drawShakoHat(ctx, 40, 15, 'front');
      } else if (prof.hairStyle === 'anthony-fairy-crown') {
        this.drawFlowerCrown(ctx, 40, 11.5, 'front');
      } else if (prof.hairStyle === 'gehlee-unicorn-hood') {
        this.drawUnicornHood(ctx, 'front');
      } else if (prof.hairStyle === 'eugene-george-hood') {
        this.drawPigHood(ctx, 'front', true);
      } else if (prof.hairStyle === 'nicole-peppa-hood') {
        this.drawPigHood(ctx, 'front', false);
      } else if (prof.hairStyle === 'ethan-dino-hood') {
        this.drawDinoHood(ctx, 'front', '#3B82F6', '#BFDBFE');
      } else if (prof.hairStyle === 'calix-dino-hood') {
        this.drawDinoHood(ctx, 'front', '#4ADE80', '#FACC15');
      } else if (prof.hairStyle === 'eugene-dolphin-hood') {
        this.drawDolphinHood(ctx, 'front');
      } else if (prof.hairStyle === 'eugene-salmon-hood') {
        this.drawSalmonHood(ctx, 'front');
      } else if (prof.hairStyle === 'andrei-godzilla-hood') {
        this.drawGodzillaHood(ctx, 'front');
      } else if (prof.hairStyle === 'lans-uchiha-hyuga-hair') {
        // Dark charcoal Konoha ninja headband + curved brushed-silver metal plate, rivets & Konoha leaf swirl
        ctx.beginPath();
        ctx.moveTo(17.8, 21.6);
        ctx.quadraticCurveTo(40, 16.2, 62.2, 21.6);
        ctx.lineTo(61.9, 14.1);
        ctx.quadraticCurveTo(40, 8.8, 18.1, 14.1);
        ctx.closePath();
        ctx.fillStyle = '#2D323B';
        ctx.fill();
        ctx.lineWidth = 2.1;
        ctx.strokeStyle = '#181A20';
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(26.8, 19.2);
        ctx.quadraticCurveTo(40, 16.2, 53.2, 19.2);
        ctx.lineTo(52.8, 12);
        ctx.quadraticCurveTo(40, 9.2, 27.2, 12);
        ctx.closePath();
        ctx.fillStyle = '#CBD5E1';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#181A20';
        ctx.stroke();

        ctx.strokeStyle = '#F8FAFC';
        ctx.lineWidth = 1.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(29, 13.4);
        ctx.quadraticCurveTo(40, 11.1, 51, 13.4);
        ctx.stroke();

        ctx.fillStyle = '#475569';
        for (const [rx, ry] of [
          [29.4, 13.9],
          [29.4, 17.1],
          [50.6, 13.9],
          [50.6, 17.1],
        ]) {
          ctx.beginPath();
          ctx.arc(rx, ry, 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
        // Konoha Hidden Leaf swirl emblem
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(43.5, 16.8);
        ctx.lineTo(40.2, 16.8);
        ctx.bezierCurveTo(38, 16.8, 37, 14.8, 38.5, 13.4);
        ctx.bezierCurveTo(40, 12.1, 42.4, 13.1, 42, 14.9);
        ctx.bezierCurveTo(41.8, 15.8, 40.6, 16, 40.2, 15.2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(37.5, 14.4);
        ctx.lineTo(35.4, 15.9);
        ctx.lineTo(37.7, 16);
        ctx.stroke();
      }

      ctx.restore();
    }

    ctx.restore();

    if (isDancing && !isAttract) {
      const notePhase = (time * 1.4 + hm.index * 0.45) % 1;
      ctx.save();
      ctx.font = '800 13px Fredoka, Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#FFFFFF';
      ctx.fillStyle = hm.profile.id === 'lorelaine' ? '#EC4899' : '#3B82F6';
      ctx.globalAlpha = 1 - notePhase;
      const nx = 16 + Math.sin(time * 5 + hm.index) * 5;
      const ny = -38 - notePhase * 24;
      const glyph = hm.index % 2 === 0 ? '♪' : '♫';
      ctx.strokeText(glyph, nx, ny);
      ctx.fillText(glyph, nx, ny);
      ctx.restore();
    }

    if (hm.isSleeping && !hm.inBed && !isAttract) {
      const zFloat = (time * 16) % 18;
      ctx.save();
      ctx.font = '800 11px Fredoka, Nunito, sans-serif';
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.textAlign = 'center';
      ctx.globalAlpha = 1 - zFloat / 20;
      ctx.strokeText('Zzz', 14 + zFloat * 0.35, -36 - zFloat);
      ctx.fillText('Zzz', 14 + zFloat * 0.35, -36 - zFloat);
      ctx.restore();
    }

    if (!isAttract && !hm.inBed) {
      const tagY = hm.isLying ? 15 : 7;
      const textY = tagY + 8.5;
      ctx.font = '800 10.5px Nunito, sans-serif';
      const label = prof.name;
      const textW = ctx.measureText(label).width;
      const padX = hm.hugged ? 15 : 8;
      const tagW = textW + padX * 2;
      const tagH = 16;
      roundRectPath(ctx, -tagW / 2, tagY, tagW, tagH, 5);
      ctx.fillStyle = hm.hugged
        ? '#FFE4EC'
        : hm.isNpc
          ? 'rgba(239, 246, 255, 0.94)'
          : 'rgba(255, 253, 248, 0.94)';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = hm.hugged ? '#E83663' : hm.isNpc ? '#475569' : INK;
      ctx.stroke();

      if (hm.hugged) {
        drawHeartPath(ctx, -tagW / 2 + 8.5, textY + 0.3, 9);
        ctx.fillStyle = '#E83663';
        ctx.fill();
        ctx.fillStyle = '#9F1239';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, -tagW / 2 + 16, textY);
      } else {
        ctx.fillStyle = hm.isNpc ? '#334155' : INK;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, 0, textY);
      }
    }

    ctx.restore();
  }

  private drawHousemateSideView(
    ctx: CanvasRenderingContext2D,
    hm: HousemateEntity,
    prof: HousemateEntity['profile'],
    time: number,
    moving: boolean,
    swing: number,
    legDeg: number,
    isEmbracing: boolean,
    embraceSqueeze: number,
    legColor: string,
    shoeColor: string,
    sockColor: string | undefined,
    sleeveColor: string,
    isChristmasYoga: boolean,
    squatBounceL: number,
    squatBounceR: number,
  ): void {
    // Canonical right-facing (+X) 2.5D side profile; left is auto-mirrored via scale(-1, 1) around x=40.
    if (hm.onTreadmill) {
      ctx.save();
      ctx.translate(40, 65);
      ctx.rotate(0.07);
      ctx.translate(-40, -65);
    }

    this.drawHousemateSideBackHair(ctx, prof);

    const curlPhase = hm.isLiftingDumbbell ? Math.sin(time * 7.2 + hm.index) * 0.5 + 0.5 : 0;
    const eatPhase = hm.isEating ? Math.max(0, Math.sin(time * 6.8 + hm.index)) : 0;
    const washSway = hm.isWashingDishes ? Math.sin(time * 10) * 14 : 0;
    const kpopIdleWave =
      prof.outfitStyle === 'gehlee-kpop-idol' &&
      !moving &&
      !hm.isScared &&
      !hm.isLying &&
      !hm.isSeated
        ? 78 + Math.sin(time * 4.2 + hm.index) * 12
        : 0;
    const activeLegColor = prof.outfitStyle === 'mikee-christmas-yoga' ? '#2E7D4F' : legColor;

    // Far-side arm peeking forward when performing front-facing actions, running on treadmill, or embracing
    if (
      !isChristmasYoga &&
      (isEmbracing ||
        hm.onTreadmill ||
        hm.isWashingDishes ||
        hm.isDoingLaundry ||
        hm.isLiftingDumbbell ||
        hm.isScared)
    ) {
      const farDeg = isEmbracing
        ? -72 - embraceSqueeze * 18
        : hm.onTreadmill
          ? -18 + swing * 34
          : hm.isWashingDishes
            ? -58 + washSway * 0.8
            : hm.isDoingLaundry
              ? -44 + Math.sin(time * 8) * 14
              : hm.isLiftingDumbbell
                ? -24 - curlPhase * 74
                : -52 - swing * 20;
      this.drawHousemateSideArm(
        ctx,
        prof,
        sleeveColor,
        43,
        52,
        farDeg,
        isEmbracing ? 16.5 : 14,
        true,
        hm.isLiftingDumbbell,
        false,
      );
    }

    // Side Legs
    if (hm.isSeated) {
      // Far seated knee/shoe subtly tucked behind near bent knee
      roundRectPath(ctx, 36, 68.5, 13.5, 7, 3.3);
      ctx.fillStyle = activeLegColor;
      ctx.fill();
      ctx.lineWidth = 1.9;
      ctx.strokeStyle = INK;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(49, 78, 5.8, 3.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = shoeColor;
      ctx.fill();
      ctx.lineWidth = 1.9;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // Near side-seated thigh + bent vertical shin + grounded shoe
      roundRectPath(ctx, 32, 69.5, 15, 7.4, 3.5);
      ctx.fillStyle = activeLegColor;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();

      roundRectPath(ctx, 40.5, 70.5, 7, 8, 3);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(44.5, 79, 6.4, 3.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = shoeColor;
      ctx.fill();
      ctx.stroke();
    } else if (isChristmasYoga) {
      // Deep side-profile yoga squat in festive green patterned leggings
      // Far bent leg stepped forward
      ctx.save();
      ctx.translate(0, -squatBounceL);
      ctx.beginPath();
      ctx.moveTo(35, 66);
      ctx.lineTo(48, 70);
      ctx.lineTo(44, 85);
      ctx.lineTo(36, 85);
      ctx.lineTo(39, 75);
      ctx.lineTo(32, 72);
      ctx.closePath();
      ctx.fillStyle = '#246640';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(41.5, 86.5, 7, 3.8, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#E2E8F0';
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Near bent squat leg
      ctx.save();
      ctx.translate(0, -squatBounceR);
      ctx.beginPath();
      ctx.moveTo(32, 66);
      ctx.lineTo(47, 71);
      ctx.lineTo(42, 86);
      ctx.lineTo(34, 86);
      ctx.lineTo(38, 76);
      ctx.lineTo(29, 73);
      ctx.closePath();
      ctx.fillStyle = '#2E7D4F';
      ctx.fill();
      ctx.lineWidth = 2.3;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(41.5, 74, 1.2, 0, Math.PI * 2);
      ctx.arc(38, 81, 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(39.5, 78, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(40, 88, 7.2, 3.9, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#F1F5F9';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.restore();
    } else if (
      prof.outfitStyle !== 'gehlee-princess' &&
      prof.outfitStyle !== 'victoria-josephine-bracken'
    ) {
      const farLegColor =
        prof.outfitStyle === 'gehlee-ball-night' ? prof.skin : activeLegColor;
      const sideTallSock =
        prof.outfitStyle === 'gehlee-pink' || prof.outfitStyle === 'gehlee-majorette';
      const footDetail: 'lapu-lapu' | 'dolphin' | 'salmon' | 'godzilla' | 'uchiha-hyuga' | undefined =
        prof.outfitStyle === 'nathan-lapu-lapu'
          ? 'lapu-lapu'
          : prof.outfitStyle === 'eugene-dolphin'
            ? 'dolphin'
            : prof.outfitStyle === 'eugene-salmon'
              ? 'salmon'
              : prof.outfitStyle === 'andrei-godzilla'
                ? 'godzilla'
                : prof.outfitStyle === 'lans-uchiha-hyuga'
                  ? 'uchiha-hyuga'
                  : undefined;
      const farFootDetail =
        prof.outfitStyle === 'lans-uchiha-hyuga' && hm.direction === 'left'
          ? 'uchiha-hyuga-wrap'
          : footDetail;
      const nearFootDetail =
        prof.outfitStyle === 'lans-uchiha-hyuga' && hm.direction === 'right'
          ? 'uchiha-hyuga-holster-right'
          : footDetail;
      this.drawLeg(ctx, 35, 72, -legDeg, farLegColor, shoeColor, sockColor, sideTallSock, farFootDetail);
      this.drawLeg(ctx, 39, 72, legDeg, activeLegColor, shoeColor, sockColor, sideTallSock, nearFootDetail);
    }

    // Side Torso / Outfit
    this.drawHousemateOutfitSide(ctx, prof);
    if (prof.outfitStyle === 'lans-uchiha-hyuga' && hm.direction === 'left') {
      // Tan-brown shinobi back-waist hip pouch visible behind left-facing side profile
      roundRectPath(ctx, 23.8, 65.2, 7.6, 8.2, 2.4);
      ctx.fillStyle = '#A68966';
      ctx.fill();
      ctx.lineWidth = 1.75;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(24.2, 67.8);
      ctx.quadraticCurveTo(27.6, 69.8, 31, 67.8);
      ctx.strokeStyle = '#6E563B';
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.fillStyle = '#E2D3B8';
      ctx.beginPath();
      ctx.arc(27.5, 69.2, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    if (hm.isWashingDishes) {
      // Plate & soapy suds held out in front over the sink
      const scrubX = Math.sin(time * 10) * 2;
      ctx.save();
      ctx.translate(54 + scrubX, 65);
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.5, 7.5, -0.25, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(1.5, -2.5, 2.7, 0, Math.PI * 2);
      ctx.arc(-1, 2, 2.3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
      ctx.fill();
      ctx.restore();
    }

    // Foreground Arm
    if (isChristmasYoga) {
      // Cute side-profile bent arm touching cheek
      ctx.fillStyle = prof.skin;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(40, 53);
      ctx.lineTo(48, 59);
      ctx.quadraticCurveTo(52, 61, 53, 57);
      ctx.lineTo(50, 48);
      ctx.quadraticCurveTo(48, 45, 45.5, 47.5);
      ctx.lineTo(47, 55);
      ctx.lineTo(42, 50);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (prof.outfitStyle === 'race-disappointed') {
      // Side profile bent akimbo arm: plaid flannel elbow angled back, hand planted firmly on hip!
      ctx.beginPath();
      ctx.moveTo(37, 51.5);
      ctx.bezierCurveTo(28.5, 55.5, 26.5, 60.5, 32, 65.5);
      ctx.lineTo(39, 69);
      ctx.lineTo(41, 63.2);
      ctx.lineTo(35.8, 60.4);
      ctx.quadraticCurveTo(36, 58, 41.5, 55.8);
      ctx.closePath();
      ctx.fillStyle = '#9B2C3E';
      ctx.fill();
      ctx.lineWidth = 2.1;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#1E2B45';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(32.5, 54.5);
      ctx.lineTo(35.5, 64.5);
      ctx.moveTo(29.5, 59.5);
      ctx.lineTo(39, 65.2);
      ctx.stroke();
      ctx.strokeStyle = '#F1F5F9';
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(31, 57);
      ctx.lineTo(39.5, 62.6);
      ctx.stroke();
      ctx.restore();
      ctx.beginPath();
      ctx.arc(41.2, 66.2, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = prof.skin;
      ctx.fill();
      ctx.lineWidth = 1.9;
      ctx.strokeStyle = INK;
      ctx.stroke();
    } else {
      const nearArmDeg = isEmbracing
        ? -78 - embraceSqueeze * 14
        : hm.hugPopTimer > 0
          ? -96
          : hm.onTreadmill
            ? -18 - swing * 34
            : hm.isWashingDishes
              ? -62 + washSway * 0.9
              : hm.isDoingLaundry
                ? -46 - Math.sin(time * 8) * 14
                : hm.isLiftingDumbbell
                  ? -28 - curlPhase * 76
                  : hm.isEating
                    ? -(48 + eatPhase * 52)
                    : hm.isSeated
                      ? -18
                      : hm.isScared
                        ? -50 - swing * 22
                        : kpopIdleWave > 0
                          ? -kpopIdleWave
                          : -swing * 22;

      this.drawHousemateSideArm(
        ctx,
        prof,
        sleeveColor,
        40,
        54,
        nearArmDeg,
        isEmbracing ? 17 : 14,
        false,
        hm.isLiftingDumbbell,
        hm.isEating,
      );
    }

    // Side-Profile Head (one ear, one front eye, side bangs & facial expressions)
    this.drawHousemateSideHead(ctx, hm, prof, isEmbracing, isChristmasYoga);

    if (hm.onTreadmill) {
      ctx.restore();
    }
  }

  private drawHousemateSideArm(
    ctx: CanvasRenderingContext2D,
    prof: HousemateEntity['profile'],
    sleeveColor: string,
    x: number,
    y: number,
    deg: number,
    length: number,
    isFar: boolean,
    withDumbbell: boolean,
    withFork: boolean,
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((deg * Math.PI) / 180);
    const ox = -4;

    if (prof.outfitStyle === 'gehlee-ball-night') {
      // Bare upper shoulder/arm peeking into fluffy iridescent pastel rainbow chiffon shawl puff
      roundRectPath(ctx, ox + 0.6, 0, 6.8, length, 3.4);
      ctx.fillStyle = prof.skin;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-6.2, 4.2);
      ctx.bezierCurveTo(-9.2, 7.5, -8.5, 13.5, -3.5, 15.2);
      ctx.lineTo(4.8, 15.2);
      ctx.bezierCurveTo(7.4, 12.2, 7.2, 6.8, 4.6, 4);
      ctx.quadraticCurveTo(-0.5, 2.5, -6.2, 4.2);
      ctx.closePath();
      const grad = ctx.createLinearGradient(-7, 4, 6, 15);
      if (isFar) {
        grad.addColorStop(0, 'rgba(186, 230, 253, 0.88)');
        grad.addColorStop(0.5, 'rgba(221, 214, 254, 0.88)');
        grad.addColorStop(1, 'rgba(251, 207, 232, 0.88)');
      } else {
        grad.addColorStop(0, 'rgba(251, 207, 232, 0.9)');
        grad.addColorStop(0.35, 'rgba(186, 230, 253, 0.9)');
        grad.addColorStop(0.68, 'rgba(221, 214, 254, 0.9)');
        grad.addColorStop(1, 'rgba(167, 243, 208, 0.88)');
      }
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 1.65;
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.72)';
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(-4.8, 6.5);
      ctx.quadraticCurveTo(-0.5, 8.8, 4.2, 6.2);
      ctx.moveTo(-4.5, 11.2);
      ctx.quadraticCurveTo(0, 13.2, 4.5, 10.8);
      ctx.stroke();
      ctx.restore();
    } else if (prof.outfitStyle === 'victoria-josephine-bracken') {
      // Flared cream baro bell sleeve w/ scalloped lace trim (side view)
      ctx.beginPath();
      ctx.moveTo(ox + 1.2, 0.5);
      ctx.lineTo(ox + 6.8, 0.5);
      ctx.quadraticCurveTo(ox + 9.4, Math.max(6, length * 0.58), ox + 10.2, length - 0.3);
      ctx.quadraticCurveTo(ox + 7, length + 1.4, ox + 4, length);
      ctx.quadraticCurveTo(ox + 1, length + 1.4, ox - 2.2, length - 0.3);
      ctx.quadraticCurveTo(ox - 1.4, Math.max(6, length * 0.58), ox + 1.2, 0.5);
      ctx.closePath();
      ctx.fillStyle = '#F5E8CE';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.strokeStyle = '#FFFDF6';
      ctx.lineWidth = 1.75;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ox - 1.5, length - 0.7);
      ctx.quadraticCurveTo(ox + 1.4, length + 1.1, ox + 4, length - 0.4);
      ctx.quadraticCurveTo(ox + 6.6, length + 1.1, ox + 9.5, length - 0.7);
      ctx.stroke();
      ctx.fillStyle = '#D6C29F';
      ctx.beginPath();
      ctx.arc(ox + 1.6, length - 2.6, 0.75, 0, Math.PI * 2);
      ctx.arc(ox + 4, length - 2.4, 0.75, 0, Math.PI * 2);
      ctx.arc(ox + 6.4, length - 2.6, 0.75, 0, Math.PI * 2);
      ctx.fill();
    } else {
      roundRectPath(ctx, ox, 0, 8, length, 4);
      ctx.fillStyle = sleeveColor;
      ctx.fill();
      ctx.lineWidth = 2.1;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }

    if (prof.outfitStyle === 'rams-tee-jeans') {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(ox + 0.6, length - 3.5, 6.8, 3);
    } else if (prof.outfitStyle === 'ringer-tee-denim') {
      ctx.fillStyle = INK;
      ctx.fillRect(ox + 0.6, length - 3.2, 6.8, 2.5);
      if (!isFar) {
        roundRectPath(ctx, ox - 1, 6, 10, 10, 3.8);
        ctx.fillStyle = '#4A6FA5';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = INK;
        ctx.stroke();
      }
    } else if (prof.outfitStyle === 'gehlee-kpop-idol') {
      // Pale pink sleeve stripe matching reference sheet
      ctx.fillStyle = '#F9A8D4';
      ctx.fillRect(ox + 2.8, 1.5, 2.2, length - 2.5);
    } else if (prof.outfitStyle === 'black-longsleeve-white-pants') {
      ctx.fillStyle = '#3F3F46';
      ctx.fillRect(ox + 0.6, length - 3.2, 6.8, 2.4);
    } else if (prof.outfitStyle === 'gehlee-pink') {
      ctx.fillStyle = '#F472B6';
      ctx.fillRect(ox + 0.6, length - 3.4, 6.8, 2.8);
    } else if (prof.outfitStyle === 'primo-jose-rizal') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(ox + 0.6, length - 2.8, 6.8, 2.2);
    } else if (prof.outfitStyle === 'primo-el-presidente') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(ox + 0.6, length - 3.4, 6.8, 3);
    } else if (prof.outfitStyle === 'lorelaine-sleepy') {
      ctx.fillStyle = prof.skin;
      ctx.fillRect(ox + 0.6, 7.2, 6.8, Math.max(2, length - 7.8));
    } else if (prof.outfitStyle === 'gehlee-princess') {
      // Ruched off-shoulder crimson satin puff sleeve w/ ornate gold lace cuff (side)
      ctx.fillStyle = prof.skin;
      ctx.fillRect(ox + 0.6, 6.6, 6.8, Math.max(2, length - 7.2));
      ctx.beginPath();
      ctx.moveTo(ox - 2, 3.2);
      ctx.bezierCurveTo(ox - 2.4, 0.2, ox + 0.8, -1.4, ox + 4, -1.2);
      ctx.bezierCurveTo(ox + 7.4, -1.4, ox + 9.8, 0.6, ox + 9.6, 3.5);
      ctx.bezierCurveTo(ox + 9.8, 6.4, ox + 7.2, 7.8, ox + 4, 7.6);
      ctx.bezierCurveTo(ox + 0.6, 7.8, ox - 2.2, 6.2, ox - 2, 3.2);
      ctx.closePath();
      ctx.fillStyle = '#A61830';
      ctx.fill();
      ctx.lineWidth = 1.75;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#620C1C';
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(ox - 0.4, 1.6);
      ctx.quadraticCurveTo(ox + 2.4, 4.2, ox + 2.6, 6.8);
      ctx.moveTo(ox + 3.8, 0.2);
      ctx.quadraticCurveTo(ox + 5.2, 3.5, ox + 5, 7.1);
      ctx.moveTo(ox + 7.2, 1);
      ctx.quadraticCurveTo(ox + 8.4, 3.8, ox + 7.6, 6.5);
      ctx.stroke();
      ctx.strokeStyle = '#F6DE99';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(ox - 0.8, 6.4);
      ctx.quadraticCurveTo(ox + 1.4, 7.8, ox + 3.8, 6.8);
      ctx.quadraticCurveTo(ox + 6.2, 7.8, ox + 8.4, 6.4);
      ctx.stroke();
      ctx.fillStyle = '#FFFDF0';
      ctx.beginPath();
      ctx.arc(ox + 1.8, 4.2, 0.7, 0, Math.PI * 2);
      ctx.arc(ox + 5.6, 3.8, 0.7, 0, Math.PI * 2);
      ctx.fill();
    } else if (prof.outfitStyle === 'anthony-ending-fairy') {
      // Sheer lavender puff sleeve with delicate white edge + bare forearm
      ctx.fillStyle = prof.skin;
      ctx.fillRect(ox + 0.6, 6.4, 6.8, Math.max(2, length - 7));
      ctx.beginPath();
      ctx.ellipse(ox + 4, 3.2, 5.2, 4.1, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(233, 213, 255, 0.88)';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#8B5CF6';
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ox, 5.8);
      ctx.quadraticCurveTo(ox + 4, 7.2, ox + 8, 5.8);
      ctx.stroke();
    } else if (prof.outfitStyle === 'gehlee-majorette') {
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(ox + 0.6, length - 3.6, 6.8, 3.2);
    } else if (prof.outfitStyle === 'gehlee-unicorn') {
      ctx.fillStyle = '#F9A8D4';
      ctx.fillRect(ox + 0.6, length - 4.4, 6.8, 2.3);
      ctx.fillStyle = '#BAE6FD';
      ctx.fillRect(ox + 0.6, length - 2.2, 6.8, 2);
    } else if (prof.outfitStyle === 'eugene-george') {
      ctx.fillStyle = '#F9A8D4';
      ctx.fillRect(ox + 0.6, length - 3.2, 6.8, 2.6);
    } else if (prof.outfitStyle === 'race-marlboro') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(ox + 2.4, 1.5, 3.2, Math.max(2, length - 5));
      ctx.fillStyle = '#18181B';
      ctx.fillRect(ox + 0.6, length - 3.2, 6.8, 2.6);
    } else if (prof.outfitStyle === 'white-halter-dress' || prof.outfitStyle === 'daniela-we-dont-want-it') {
      ctx.fillStyle = '#1E242D';
      ctx.fillRect(ox + 0.4, 1.2, 7.2, 5.2);
    } else if (prof.outfitStyle === 'gehlee-princess-pareh') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(ox + 2.8, 1, 2.4, length - 2);
      ctx.fillRect(ox + 0.8, 5, 6.4, 2.2);
      ctx.fillStyle = '#3B82F6';
      ctx.fillRect(ox + 0.8, length - 4.5, 6.4, 1.8);
    } else if (prof.outfitStyle === 'eugene-dolphin') {
      ctx.fillStyle = '#CBE5FA';
      ctx.fillRect(ox + 0.6, length - 3.4, 6.8, 2.6);
      // Small backward-swept sky-blue pectoral fin on outer dolphin sleeve
      ctx.beginPath();
      ctx.moveTo(ox + 1.2, 2.8);
      ctx.quadraticCurveTo(ox - 5.2, 5.2, ox - 4.2, 10.2);
      ctx.lineTo(ox + 1.6, 8.2);
      ctx.closePath();
      ctx.fillStyle = '#589ED9';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = INK;
      ctx.stroke();
    } else if (prof.outfitStyle === 'eugene-salmon') {
      ctx.fillStyle = '#D95C4C';
      ctx.fillRect(ox + 0.6, length - 3.4, 6.8, 2.6);
      // Ribbed coral-salmon pectoral fin on outer sleeve
      ctx.beginPath();
      ctx.moveTo(ox + 1.2, 2.8);
      ctx.quadraticCurveTo(ox - 5.8, 4.8, ox - 4.8, 10.2);
      ctx.lineTo(ox + 1.6, 8.2);
      ctx.closePath();
      ctx.fillStyle = '#E06353';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.strokeStyle = '#99362C';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ox - 3.4, 7.2);
      ctx.lineTo(ox + 0.8, 6.2);
      ctx.stroke();
    } else if (prof.outfitStyle === 'nathan-lapu-lapu') {
      ctx.strokeStyle = '#4A352A';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(ox + 1.1, 3.6);
      ctx.lineTo(ox + 6.9, 3.6);
      ctx.moveTo(ox + 1.1, 6.4);
      ctx.lineTo(ox + 6.9, 6.4);
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(ox + 0.6, length - 3.6, 6.8, 3);
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 1.25;
      ctx.strokeRect(ox + 0.6, length - 3.6, 6.8, 3);
    } else if (prof.outfitStyle === 'lans-uchiha-hyuga') {
      ctx.fillStyle = '#262D3B';
      ctx.fillRect(ox + 0.6, length - 3.4, 6.8, 2.9);
      ctx.strokeStyle = '#181A20';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(ox + 0.6, length - 3.4, 6.8, 2.9);
    } else if (prof.outfitStyle === 'andrei-godzilla') {
      ctx.fillStyle = '#3A4346';
      ctx.fillRect(ox + 0.6, length - 3.4, 6.8, 2.9);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.strokeRect(ox + 0.6, length - 3.4, 6.8, 2.9);
    }

    if (prof.outfitStyle === 'gehlee-kpop-idol') {
      this.drawKpopPawMitten(ctx, 0, length + 2, false);
    } else if (prof.outfitStyle === 'raheel-boxer') {
      this.drawRedBoxingGlove(ctx, 0, length + 2.2, true);
    } else if (prof.outfitStyle === 'andrei-godzilla') {
      this.drawGodzillaClawHand(ctx, 0, length + 1.4);
    } else {
      ctx.beginPath();
      ctx.arc(0, length + 1.5, 3.9, 0, Math.PI * 2);
      ctx.fillStyle = prof.skin;
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = INK;
      ctx.stroke();
      if (prof.outfitStyle === 'race-glasses-coffee' && !isFar && !withDumbbell && !withFork) {
        ctx.save();
        ctx.translate(4.5, length + 0.5);
        ctx.beginPath();
        ctx.moveTo(-3.4, -3.5);
        ctx.lineTo(3.4, -3.5);
        ctx.lineTo(2.5, 5);
        ctx.lineTo(-2.5, 5);
        ctx.closePath();
        ctx.fillStyle = '#FFFBEB';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#B45309';
        ctx.fillRect(-2.7, -0.5, 5.4, 3.2);
        roundRectPath(ctx, -3.9, -5.2, 7.8, 2.2, 1);
        ctx.fillStyle = '#3B261D';
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else if (
        (prof.outfitStyle === 'gehlee-unicorn' || prof.outfitStyle === 'anthony-ending-fairy') &&
        !isFar &&
        !withDumbbell &&
        !withFork
      ) {
        this.drawStarWand(ctx, 4.5, length + 0.5, 0.5);
      } else if (prof.outfitStyle === 'eugene-george' && !isFar && !withDumbbell && !withFork) {
        this.drawToyDino(ctx, 6.5, length - 1, 0.9);
      } else if (prof.outfitStyle === 'nicole-peppa' && !isFar && !withDumbbell && !withFork) {
        this.drawTeddyBear(ctx, 5.5, length - 1, 0.85);
      } else if (prof.outfitStyle === 'primo-jose-rizal' && !isFar && !withDumbbell && !withFork) {
        // Vintage leather-bound Rizal book tucked under side arm
        ctx.save();
        ctx.translate(1.5, length - 2.5);
        ctx.rotate(-0.12);
        roundRectPath(ctx, -5, -6.5, 10, 13, 1.8);
        ctx.fillStyle = '#8B5A2B';
        ctx.fill();
        ctx.lineWidth = 1.7;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#FEF3C7';
        ctx.fillRect(2.2, -5.2, 2.2, 10.4);
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 1;
        ctx.strokeRect(-3.6, -4.5, 4.6, 9);
        ctx.restore();
      } else if (
        prof.outfitStyle === 'victoria-josephine-bracken' &&
        !isFar &&
        !withDumbbell &&
        !withFork
      ) {
        this.drawAbanikoFan(ctx, 4.2, length + 0.5, 0.56);
      } else if (
        prof.outfitStyle === 'nathan-lapu-lapu' &&
        !isFar &&
        !withDumbbell &&
        !withFork
      ) {
        this.drawKampilanSword(ctx, 3.6, length + 0.6, 0.42);
      }
    }

    if (withDumbbell) {
      ctx.save();
      ctx.translate(0, length + 2);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(-6.5, -1.6, 13, 3.2);
      roundRectPath(ctx, -8.5, -4.8, 3.8, 9.6, 1.4);
      ctx.fillStyle = '#1E293B';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = INK;
      ctx.stroke();
      roundRectPath(ctx, 4.7, -4.8, 3.8, 9.6, 1.4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (withFork) {
      ctx.fillStyle = '#E2E8F0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.fillRect(-1.2, length + 1.5, 2.4, 8);
      ctx.strokeRect(-1.2, length + 1.5, 2.4, 8);
    }

    ctx.restore();
  }

  private drawHousemateSideBackHair(
    ctx: CanvasRenderingContext2D,
    prof: HousemateEntity['profile'],
  ): void {
    switch (prof.hairStyle) {
      case 'wavy-long':
      case 'parted-wavy-long':
      case 'gehlee-princess-cap':
      case 'gehlee-pink-ribbon':
      case 'lorelaine-sleepy':
      case 'nathan-papa-geng-geng':
      case 'nicole-halfup':
      case 'cianne-glam-waves':
      case 'shea-sleek-straight':
      case 'ahtisa-crown-waves': {
        if (
          (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') ||
          prof.hairStyle === 'gehlee-princess-cap' ||
          prof.hairStyle === 'gehlee-pink-ribbon'
        ) {
          // Layered Korean hush-cut side-back cascade with 4 feathered outward-flicked tips (matches ref image 1)
          ctx.beginPath();
          ctx.moveTo(23, 13);
          ctx.bezierCurveTo(13.5, 19, 10.5, 30, 14.5, 39.5);
          // Upper mid-back flick
          ctx.quadraticCurveTo(11, 42, 9.5, 44.5);
          ctx.quadraticCurveTo(13, 46, 16, 45.5);
          // Shoulder-length flick
          ctx.quadraticCurveTo(12, 49.5, 10.5, 52.5);
          ctx.quadraticCurveTo(14.5, 54.5, 18.5, 53);
          // Bottom feathered tail sweep
          ctx.quadraticCurveTo(15.5, 56.5, 16.5, 59.5);
          ctx.quadraticCurveTo(22, 59, 26.5, 54.5);
          ctx.quadraticCurveTo(32, 56.5, 34, 51.5);
          ctx.quadraticCurveTo(36, 41, 35, 22);
          ctx.closePath();
          ctx.fillStyle = prof.hair;
          ctx.fill();
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = INK;
          ctx.stroke();

          // Inner curved layer crease strokes
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(21, 36);
          ctx.quadraticCurveTo(16.5, 41.5, 15.5, 45);
          ctx.moveTo(23, 45.5);
          ctx.quadraticCurveTo(19, 49.5, 18, 52.5);
          ctx.moveTo(27.5, 49);
          ctx.quadraticCurveTo(25.5, 52.5, 25.5, 54.5);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(23, 18);
          ctx.bezierCurveTo(14, 27, 14.5, 44, 19, 55);
          ctx.quadraticCurveTo(26, 58, 35, 53);
          ctx.quadraticCurveTo(37, 39, 36, 21);
          ctx.closePath();
          ctx.fillStyle = prof.hair;
          ctx.fill();
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = INK;
          ctx.stroke();
        }
        break;
      }
      case 'gehlee-ball-night': {
        // Flowing iridescent pastel rainbow chiffon shawl ribbon tails billowing behind shoulder & gown
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(31, 52);
        ctx.bezierCurveTo(17, 56, 15, 72, 11, 84.5);
        ctx.quadraticCurveTo(16, 89.2, 26, 86.2);
        ctx.quadraticCurveTo(31.5, 83.5, 34, 72);
        ctx.lineTo(35, 55);
        ctx.closePath();
        const sg = ctx.createLinearGradient(13, 55, 34, 86);
        sg.addColorStop(0, 'rgba(186, 230, 253, 0.88)');
        sg.addColorStop(0.32, 'rgba(251, 207, 232, 0.9)');
        sg.addColorStop(0.65, 'rgba(254, 240, 138, 0.86)');
        sg.addColorStop(1, 'rgba(186, 230, 253, 0.86)');
        ctx.fillStyle = sg;
        ctx.fill();
        ctx.lineWidth = 1.65;
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.72)';
        ctx.stroke();

        // Translucent secondary chiffon fold ribbon
        ctx.beginPath();
        ctx.moveTo(30, 56);
        ctx.bezierCurveTo(22, 65, 21, 77, 17.5, 86.5);
        ctx.quadraticCurveTo(22.5, 87.2, 28, 82.8);
        ctx.bezierCurveTo(28.5, 73, 30.5, 64, 33, 58);
        ctx.closePath();
        const sg2 = ctx.createLinearGradient(19, 58, 29, 86);
        sg2.addColorStop(0, 'rgba(221, 214, 254, 0.78)');
        sg2.addColorStop(0.5, 'rgba(167, 243, 208, 0.75)');
        sg2.addColorStop(1, 'rgba(251, 207, 232, 0.72)');
        ctx.fillStyle = sg2;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(27.5, 58);
        ctx.bezierCurveTo(20, 68, 19, 78, 14.5, 84.5);
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'gehlee-kpop-buns': {
        // Odango Mini side view: far space bun peeking up cleanly — zero hanging back tail!
        this.drawKpopSpaceBun(ctx, 27.5, 8.2, 1, prof.hair, 0.88);
        break;
      }
      case 'braid-waves': {
        ctx.beginPath();
        ctx.moveTo(23, 18);
        ctx.bezierCurveTo(14.5, 27, 14.5, 44, 19, 55.5);
        ctx.quadraticCurveTo(26, 58, 35, 53);
        ctx.quadraticCurveTo(37, 39, 36, 21);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#9A6B3B';
        ctx.fillRect(20, 49, 10, 5.5);
        break;
      }
      case 'straight-long': {
        ctx.beginPath();
        ctx.moveTo(23, 18);
        ctx.bezierCurveTo(16, 28, 16, 46, 18.5, 57.5);
        ctx.quadraticCurveTo(26, 59, 35, 56);
        ctx.quadraticCurveTo(36, 39, 35, 21);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'lans-uchiha-hyuga-hair': {
        // Long dark brown flowing hair behind shoulders in side profile
        ctx.beginPath();
        ctx.moveTo(22.5, 19);
        ctx.bezierCurveTo(14.5, 30, 14, 47, 17.8, 59.5);
        ctx.quadraticCurveTo(25.5, 60.5, 34, 56.5);
        ctx.quadraticCurveTo(36, 40, 35, 21);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#5A3D30';
        ctx.lineWidth = 1.25;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(21, 34);
        ctx.quadraticCurveTo(19, 45, 22, 55);
        ctx.stroke();
        break;
      }
      case 'blonde-ponytail': {
        ctx.beginPath();
        ctx.ellipse(21, 32, 8.5, 16.5, 0.36, 0, Math.PI * 2);
        ctx.fillStyle = '#DFC487';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'high-side-ponytail': {
        // Victoria replacement: lush dark wavy hair cascading behind side profile
        ctx.beginPath();
        ctx.moveTo(22, 16);
        ctx.bezierCurveTo(12, 24, 11, 40, 16.5, 53);
        ctx.quadraticCurveTo(24, 57, 32, 53);
        ctx.quadraticCurveTo(36, 40, 35, 22);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'victoria-josephine-hair': {
        // Cascading long wavy espresso hair behind shoulder in side view
        ctx.beginPath();
        ctx.moveTo(22, 16);
        ctx.bezierCurveTo(11.5, 24, 10.5, 38, 14.5, 48.5);
        ctx.quadraticCurveTo(13, 53.5, 17, 56);
        ctx.quadraticCurveTo(22.5, 58, 28, 55.2);
        ctx.quadraticCurveTo(32.5, 56, 35, 51);
        ctx.quadraticCurveTo(36.8, 39, 35.5, 21);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#5C4335';
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.moveTo(19.5, 28);
        ctx.quadraticCurveTo(14.5, 39, 18.5, 51);
        ctx.moveTo(25.5, 32);
        ctx.quadraticCurveTo(22, 42, 24.5, 52);
        ctx.stroke();
        ctx.strokeStyle = '#251812';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(22.5, 30);
        ctx.quadraticCurveTo(18, 41, 21.5, 52.5);
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'gehlee-princess-tiara': {
        // Soft wavy blonde ponytail flowing out beneath sculpted twisted low chignon bun (side view)
        ctx.beginPath();
        ctx.moveTo(22.5, 32.5);
        ctx.bezierCurveTo(16.5, 37.5, 16, 44.5, 22, 48.5);
        ctx.bezierCurveTo(25.5, 50.8, 30, 52, 33, 52.8);
        ctx.bezierCurveTo(30.5, 49.2, 31.8, 45.2, 29.8, 40.8);
        ctx.bezierCurveTo(30.8, 37, 29.2, 33.5, 26.5, 32);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 1.95;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#C9AD75';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(20, 40);
        ctx.quadraticCurveTo(24.5, 42.2, 28.2, 39.8);
        ctx.moveTo(21, 46);
        ctx.quadraticCurveTo(26, 48.2, 29.8, 46.2);
        ctx.stroke();
        ctx.strokeStyle = '#FFFDF0';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(19.6, 37.8);
        ctx.quadraticCurveTo(20.6, 41.8, 22.8, 44.5);
        ctx.stroke();
        ctx.restore();
        // Sculpted twisted low bun / chignon tucked snugly at nape
        ctx.beginPath();
        ctx.ellipse(17.5, 29.5, 8.2, 9.6, 0.18, 0, Math.PI * 2);
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#C9AD75';
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.arc(17.5, 29.5, 5.2, -0.6, 2.5);
        ctx.moveTo(14.2, 24.5);
        ctx.quadraticCurveTo(18.5, 28.5, 16, 34.5);
        ctx.stroke();
        ctx.strokeStyle = '#FFFDF0';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(16.6, 28.4, 5.8, Math.PI * 1.15, Math.PI * 1.8);
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'gehlee-majorette-hat': {
        // Plump feathered wavy low pigtail curving outward with curled tips & subtle hairband (side, no red bow)
        ctx.beginPath();
        ctx.moveTo(27.5, 29.5);
        ctx.bezierCurveTo(17.5, 28.5, 11.5, 34, 11.8, 41.5);
        ctx.bezierCurveTo(12, 46, 8.8, 49.5, 10.5, 52.8);
        ctx.bezierCurveTo(14.5, 52.5, 17, 50.8, 18.2, 48.8);
        ctx.bezierCurveTo(17, 52, 17.5, 55.5, 20.8, 57);
        ctx.bezierCurveTo(24.5, 54, 26.2, 48.5, 25.8, 42.5);
        ctx.bezierCurveTo(27.5, 38.5, 28.5, 34, 27.5, 29.5);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.15;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#755440';
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.moveTo(21.5, 33);
        ctx.quadraticCurveTo(15.5, 39.5, 17.2, 46.5);
        ctx.quadraticCurveTo(15.5, 50, 14, 51.8);
        ctx.moveTo(23.5, 35);
        ctx.quadraticCurveTo(22.5, 43.5, 21.8, 52.5);
        ctx.stroke();
        ctx.globalAlpha = 0.65;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(23.5, 32.5);
        ctx.quadraticCurveTo(20, 40, 21, 48);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.moveTo(26.5, 29.5);
        ctx.quadraticCurveTo(24.5, 31.8, 22.8, 33.8);
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'gehlee-unicorn-hood': {
        this.drawPastelWingsAndTail(ctx, 27, 56, 1.0);
        // Lush wavy dark brown hair draping out behind hood neck
        ctx.beginPath();
        ctx.moveTo(25, 25);
        ctx.bezierCurveTo(15, 31, 14, 43, 19, 52);
        ctx.quadraticCurveTo(17.5, 55, 21.5, 56);
        ctx.quadraticCurveTo(25.5, 53.5, 28, 48);
        ctx.lineTo(29.5, 28);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#6B4C3B';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(22.5, 31);
        ctx.bezierCurveTo(18.5, 38, 19.5, 45, 22, 52);
        ctx.stroke();
        break;
      }
      case 'anthony-fairy-crown': {
        this.drawFairyWings(ctx, 26, 52, 0.85);
        break;
      }
      case 'eugene-george-hood':
      case 'nicole-peppa-hood': {
        // Loop-de-loop curly pink pigtail
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(29, 68);
        ctx.bezierCurveTo(22, 68.5, 18.5, 65.5, 20.2, 62.2);
        ctx.bezierCurveTo(21.8, 59.5, 26.2, 60.5, 25.4, 63.8);
        ctx.bezierCurveTo(24.6, 66.8, 19.2, 67.2, 16.5, 64.5);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4.2;
        ctx.stroke();
        ctx.strokeStyle = '#F9A8D4';
        ctx.lineWidth = 2.1;
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'ethan-dino-hood':
      case 'calix-dino-hood': {
        const bodyCol = prof.hairStyle === 'ethan-dino-hood' ? '#3B82F6' : '#4ADE80';
        const spikeCol = prof.hairStyle === 'ethan-dino-hood' ? '#BFDBFE' : '#FACC15';
        ctx.beginPath();
        ctx.moveTo(31, 65);
        ctx.quadraticCurveTo(14, 70, 12, 62);
        ctx.quadraticCurveTo(18, 77, 34, 74);
        ctx.closePath();
        ctx.fillStyle = bodyCol;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = spikeCol;
        for (const [sx, sy] of [[28, 52], [27, 59], [23, 66], [17, 65]]) {
          ctx.beginPath();
          ctx.arc(sx, sy, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'eugene-dolphin-hood': {
        // Dorsal fin on mid-back + sweeping curved forked dolphin tail fluke behind lower back
        ctx.beginPath();
        ctx.moveTo(28, 52);
        ctx.quadraticCurveTo(18, 52, 20, 58.5);
        ctx.quadraticCurveTo(23.5, 59.5, 28, 59);
        ctx.closePath();
        ctx.fillStyle = '#589ED9';
        ctx.fill();
        ctx.lineWidth = 1.9;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(29.5, 67.5);
        ctx.quadraticCurveTo(21.5, 69, 17, 64.5);
        ctx.quadraticCurveTo(13, 61, 10, 63);
        ctx.quadraticCurveTo(12.8, 66.2, 14.4, 68.5);
        ctx.quadraticCurveTo(11.4, 70.5, 10.6, 73.5);
        ctx.quadraticCurveTo(15, 74.2, 18.6, 71.2);
        ctx.quadraticCurveTo(23.5, 75, 31.5, 74);
        ctx.closePath();
        ctx.fillStyle = '#589ED9';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'eugene-salmon-hood': {
        // Ribbed salmon dorsal fin on mid-back + forked salmon tail fin behind lower back
        ctx.beginPath();
        ctx.moveTo(28, 51.5);
        ctx.quadraticCurveTo(17.5, 52.5, 19.5, 60);
        ctx.quadraticCurveTo(23.5, 61.5, 28.5, 60.5);
        ctx.closePath();
        ctx.fillStyle = '#E06353';
        ctx.fill();
        ctx.lineWidth = 1.9;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#99362C';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(21.5, 55.2);
        ctx.lineTo(27.2, 55.6);
        ctx.moveTo(21.5, 58);
        ctx.lineTo(27.4, 58.2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(29.5, 67.5);
        ctx.quadraticCurveTo(21, 67.5, 16, 62.5);
        ctx.quadraticCurveTo(12.5, 59.5, 10.5, 61.8);
        ctx.quadraticCurveTo(12, 66.5, 14.2, 69);
        ctx.quadraticCurveTo(11.8, 72.2, 10.8, 76);
        ctx.quadraticCurveTo(15.5, 75.2, 19.8, 72.2);
        ctx.quadraticCurveTo(24, 74.8, 31.5, 74);
        ctx.closePath();
        ctx.fillStyle = '#F27D6B';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#C85042';
        ctx.lineWidth = 1.25;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(25.5, 69.8);
        ctx.quadraticCurveTo(19, 67, 13.5, 63.5);
        ctx.moveTo(25.5, 71.4);
        ctx.quadraticCurveTo(19, 72.6, 13.8, 74);
        ctx.stroke();
        break;
      }
      case 'andrei-godzilla-hood': {
        // 3 jagged icy-blue dorsal plates along spine of torso
        ctx.fillStyle = '#C8E7FA';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.lineJoin = 'round';
        for (const [bx, by, tipX, tipY, bx2, by2] of [
          [29, 47.5, 20.5, 49.5, 28, 54.2],
          [28, 53.5, 19.2, 56.5, 27.5, 60.8],
          [27.5, 59.8, 20.2, 63, 28.2, 66.5],
        ]) {
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(tipX, tipY);
          ctx.lineTo(bx2, by2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        // Jagged icy-blue tail spikes along top ridge of monster tail
        for (const [x1, y1, x2, y2, x3, y3] of [
          [25.5, 67.8, 22.8, 62.6, 20.4, 69.2],
          [19.5, 70.6, 16.4, 65.8, 14.8, 72.5],
          [13.8, 73.8, 10.6, 70.2, 9.8, 75.8],
        ]) {
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.lineTo(x3, y3);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        // Thick curved charcoal-slate Godzilla monster tail sweeping backward (-X)
        ctx.beginPath();
        ctx.moveTo(31, 64.5);
        ctx.bezierCurveTo(22.5, 67.5, 13.5, 73.5, 6.2, 76.2);
        ctx.bezierCurveTo(8.5, 81.2, 17.5, 81.5, 31.5, 74.5);
        ctx.closePath();
        ctx.fillStyle = '#4B5558';
        ctx.fill();
        ctx.lineWidth = 2.15;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Light-gray ribbed tail underside
        ctx.strokeStyle = '#9FA8AA';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(28.5, 73.6);
        ctx.quadraticCurveTo(18.5, 79.5, 8.8, 78);
        ctx.stroke();
        ctx.strokeStyle = '#3A4346';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(24.5, 74.4);
        ctx.lineTo(25.6, 77);
        ctx.moveTo(19, 76.8);
        ctx.lineTo(20.2, 79.2);
        ctx.moveTo(13.8, 77.6);
        ctx.lineTo(14.6, 79.6);
        ctx.stroke();
        break;
      }
      case 'nathan-lapu-lapu-hair': {
        // Lush dark-brown curly hair cascading behind shoulders in side profile
        ctx.beginPath();
        ctx.moveTo(23, 18);
        ctx.bezierCurveTo(13, 25, 11.5, 36, 15.5, 42.5);
        ctx.quadraticCurveTo(12.5, 47.5, 16, 52.5);
        ctx.quadraticCurveTo(21.5, 57, 27.5, 54);
        ctx.quadraticCurveTo(32.5, 56.5, 35.5, 51);
        ctx.quadraticCurveTo(37, 38, 36, 21);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#4E372B';
        ctx.lineWidth = 1.35;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(20, 32);
        ctx.quadraticCurveTo(16, 40, 19.5, 48.5);
        ctx.moveTo(26, 36);
        ctx.quadraticCurveTo(23, 44, 26, 50.5);
        ctx.stroke();
        break;
      }
      case 'daniela-ponytail-glasses': {
        // High-tied LONG flowing wavy ponytail cascading down behind back/shoulders
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(22.5, 17);
        ctx.bezierCurveTo(13.5, 9.5, 5.5, 17.5, 6.2, 30.5);
        ctx.bezierCurveTo(6.6, 40.5, 11.5, 49.5, 14.2, 57.5);
        ctx.quadraticCurveTo(18.5, 55.2, 20.5, 48.2);
        ctx.bezierCurveTo(21.8, 41.2, 18.6, 33.2, 19.8, 26.8);
        ctx.quadraticCurveTo(21, 22.8, 24.5, 22);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Deep inner shadow + glossy highlight waves along the long ponytail
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#6A483B';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(18.5, 16);
        ctx.bezierCurveTo(10.5, 15.2, 8.8, 27.5, 12.2, 38.5);
        ctx.quadraticCurveTo(14.5, 45.2, 14.8, 51.8);
        ctx.stroke();
        ctx.strokeStyle = '#24150F';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(19.6, 20.2);
        ctx.bezierCurveTo(14.5, 24, 14.2, 34, 17.2, 43.2);
        ctx.quadraticCurveTo(18.4, 47.2, 17, 52.8);
        ctx.stroke();

        // Black elastic hair tie band at crown base
        ctx.fillStyle = '#18181B';
        roundRectPath(ctx, 20.4, 15.8, 4.2, 8.4, 1.8);
        ctx.fill();
        ctx.lineWidth = 1.7;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'bob': {
        ctx.beginPath();
        ctx.moveTo(23, 18);
        ctx.bezierCurveTo(16, 25, 16.5, 36, 20.5, 42.5);
        ctx.quadraticCurveTo(27, 44.5, 35, 41.5);
        ctx.quadraticCurveTo(37, 32, 35, 21);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'pixie-part':
      case 'mikee-christmas-yoga': {
        // Soft tapered pixie-bob nape framing the back of the head and neck
        ctx.beginPath();
        ctx.moveTo(23, 21);
        ctx.bezierCurveTo(16.5, 27, 17, 36, 22, 41.5);
        ctx.quadraticCurveTo(28, 43, 35, 40);
        ctx.quadraticCurveTo(36, 31, 34, 22);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'nathan-headband': {
        // Low curly back bun + yellow bandana tail fluttering behind head
        ctx.beginPath();
        ctx.ellipse(21, 36, 6.8, 7.6, 0.2, 0, Math.PI * 2);
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(21, 24);
        ctx.quadraticCurveTo(10, 27, 12, 34);
        ctx.quadraticCurveTo(18, 33, 22, 28);
        ctx.closePath();
        ctx.fillStyle = '#FACC15';
        ctx.fill();
        ctx.lineWidth = 1.9;
        ctx.stroke();
        break;
      }
      default:
        break;
    }
  }

  private drawHousemateOutfitSide(
    ctx: CanvasRenderingContext2D,
    prof: HousemateEntity['profile'],
  ): void {
    switch (prof.outfitStyle) {
      case 'cardigan-jeans': {
        roundRectPath(ctx, 29, 48, 22, 20, 6);
        ctx.fillStyle = '#E12D39';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 29, 65, 22, 10, 4);
        ctx.fillStyle = '#3E5C82';
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFDF8';
        for (const by of [53, 58, 63]) {
          ctx.beginPath();
          ctx.arc(47.5, by, 1.25, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'gehlee-kpop-idol': {
        roundRectPath(ctx, 30, 58, 20, 9, 2);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        // Resting hoodie hood fold behind neck (matching SVG)
        ctx.beginPath();
        ctx.moveTo(31, 48);
        ctx.bezierCurveTo(20, 48, 19, 58, 29, 61);
        ctx.closePath();
        ctx.fillStyle = '#FCE7F3';
        ctx.fill();
        ctx.lineWidth = 2.1;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#F5CFE3';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(28, 51);
        ctx.bezierCurveTo(23, 53, 23, 56.5, 28, 58.5);
        ctx.stroke();
        // Crop hoodie torso + lower shade
        roundRectPath(ctx, 29, 48, 22, 13.5, 5);
        ctx.fillStyle = '#FCE7F3';
        ctx.fill();
        ctx.fillStyle = '#F5CFE3';
        ctx.fillRect(30, 58, 20, 3);
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Pleated pink skirt with baby-blue waistband + pleat line
        ctx.beginPath();
        ctx.moveTo(28.5, 65);
        ctx.lineTo(51.5, 65);
        ctx.lineTo(53.5, 75.5);
        ctx.quadraticCurveTo(40, 77.5, 26.5, 75.5);
        ctx.closePath();
        ctx.fillStyle = '#FCE7F3';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(29, 65.5, 22, 3.2);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(29, 65.5, 22, 3.2);
        ctx.strokeStyle = 'rgba(59,38,29,0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(41, 69);
        ctx.lineTo(42.5, 75.5);
        ctx.stroke();
        break;
      }
      case 'gehlee-princess-pareh': {
        roundRectPath(ctx, 29, 65, 22, 10, 4);
        ctx.fillStyle = '#3E5C82';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // White inner tee visible along front chest
        roundRectPath(ctx, 29, 48, 22, 19, 5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Blue & white plaid flannel wrap on side/back
        roundRectPath(ctx, 28.5, 48.5, 16, 19, 4);
        ctx.fillStyle = '#93C5FD';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(34.5, 49.5, 3, 17);
        ctx.fillRect(29.5, 55, 14, 2.8);
        ctx.fillStyle = '#3B82F6';
        ctx.fillRect(29.5, 61, 14, 2.2);
        // Red & white PBB nametag sticker on chest front
        roundRectPath(ctx, 43.5, 53.5, 7, 4.8, 1);
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(44.6, 55.2, 4.8, 1.5);
        break;
      }
      case 'patchwork-halter': {
        roundRectPath(ctx, 29.5, 65, 21, 10, 3);
        ctx.fillStyle = '#4B6B94';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(30, 50);
        ctx.lineTo(50, 50);
        ctx.lineTo(53.5, 68);
        ctx.lineTo(27.5, 68);
        ctx.closePath();
        ctx.fillStyle = '#C084FC';
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FB923C';
        ctx.fillRect(30, 51, 9.5, 8);
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(40, 52, 9.5, 8);
        ctx.fillStyle = '#93C5FD';
        ctx.fillRect(29, 59, 10, 8);
        ctx.fillStyle = '#F472B6';
        ctx.fillRect(39.5, 60, 12, 7);
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(38, 46);
        ctx.lineTo(43, 51);
        ctx.stroke();
        break;
      }
      case 'shirt-tie': {
        roundRectPath(ctx, 29, 48, 22, 17, 5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 29, 64, 22, 11, 4);
        ctx.fillStyle = '#374151';
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(47, 49);
        ctx.lineTo(50, 49);
        ctx.lineTo(50.5, 62);
        ctx.lineTo(48.5, 65.5);
        ctx.lineTo(46.5, 62);
        ctx.closePath();
        ctx.fillStyle = '#1E293B';
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.stroke();
        break;
      }
      case 'teal-tunic': {
        roundRectPath(ctx, 28, 48, 24, 29, 6.5);
        ctx.fillStyle = '#0F4C4C';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#156060';
        ctx.fillRect(36, 48, 12, 4);
        break;
      }
      case 'pink-dress': {
        ctx.beginPath();
        ctx.moveTo(30, 50);
        ctx.lineTo(50, 50);
        ctx.lineTo(54.5, 76);
        ctx.lineTo(26, 76);
        ctx.closePath();
        ctx.fillStyle = '#FBCFE8';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#F472B6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(40, 47);
        ctx.lineTo(40, 51);
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(46, 48, 4.5, 0.2, Math.PI - 0.2);
        ctx.stroke();
        break;
      }
      case 'white-jumpsuit': {
        roundRectPath(ctx, 29, 48, 22, 27, 6);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(41, 53, 7, 6);
        ctx.beginPath();
        ctx.moveTo(29, 62);
        ctx.lineTo(51, 62);
        ctx.stroke();
        break;
      }
      case 'tee-khaki': {
        roundRectPath(ctx, 29, 48, 22, 17, 5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 29, 63, 22, 12, 4);
        ctx.fillStyle = '#D6C3A5';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'gold-coord': {
        roundRectPath(ctx, 29.5, 51, 21, 13, 4);
        ctx.fillStyle = '#D4A738';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 29, 65, 22, 10, 4);
        ctx.fillStyle = '#C99B2B';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'white-halter-dress': {
        // Victoria classic replacement: black shorts + black off-shoulder top w/ white ruffle
        roundRectPath(ctx, 29, 64, 22, 11.5, 4);
        ctx.fillStyle = '#1E242D';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 29, 49, 22, 18, 4.5);
        ctx.fillStyle = '#1E242D';
        ctx.fill();
        ctx.stroke();
        roundRectPath(ctx, 28, 47.5, 24, 6.2, 3);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.1;
        ctx.stroke();
        roundRectPath(ctx, 41, 56, 8, 3.6, 1);
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        break;
      }
      case 'pink-tube-dress': {
        roundRectPath(ctx, 30, 47, 20, 6, 3);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(30, 52);
        ctx.lineTo(50, 52);
        ctx.lineTo(53.5, 76);
        ctx.lineTo(27, 76);
        ctx.closePath();
        ctx.fillStyle = '#DDA5AA';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'rams-tee-jeans': {
        roundRectPath(ctx, 29, 48, 22, 18, 5);
        ctx.fillStyle = '#2563EB';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 41, 53, 8.5, 6.5, 2);
        ctx.fillStyle = '#FACC15';
        ctx.fill();
        roundRectPath(ctx, 29, 64, 22, 11, 4);
        ctx.fillStyle = '#3B5B8C';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'red-hoodie-cross': {
        roundRectPath(ctx, 28.5, 48, 23, 20, 6);
        ctx.fillStyle = '#B9504D';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Back hood drape
        roundRectPath(ctx, 25.5, 46.5, 8.5, 8, 3.5);
        ctx.fillStyle = '#993D3A';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.stroke();
        // Front pocket & cross chain
        roundRectPath(ctx, 37, 59, 13, 6, 2);
        ctx.fillStyle = '#A6413E';
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(47, 48);
        ctx.lineTo(48, 57);
        ctx.moveTo(45.5, 54);
        ctx.lineTo(50, 54);
        ctx.stroke();
        roundRectPath(ctx, 29, 65, 22, 10, 4);
        ctx.fillStyle = '#33353A';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'white-sweatshirt-cross': {
        roundRectPath(ctx, 28.5, 48, 23, 19, 6);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(47, 48);
        ctx.lineTo(48, 57);
        ctx.moveTo(45.5, 54);
        ctx.lineTo(50, 54);
        ctx.stroke();
        roundRectPath(ctx, 43, 49, 3.6, 4.5, 1);
        ctx.fillStyle = '#1E293B';
        ctx.fill();
        roundRectPath(ctx, 29, 65, 22, 10, 4);
        ctx.fillStyle = '#33353A';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'ringer-tee-denim': {
        roundRectPath(ctx, 29, 48, 22, 17, 5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(46, 47.5, 4.5, 0.25, Math.PI * 0.85);
        ctx.stroke();
        roundRectPath(ctx, 29, 63, 22, 12, 4);
        ctx.fillStyle = '#314B6E';
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#27272A';
        ctx.fillRect(29, 63, 22, 3.5);
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(46.5, 63, 3.5, 3.5);
        break;
      }
      case 'brown-bomber-tee': {
        roundRectPath(ctx, 28.5, 48, 23, 19, 6);
        ctx.fillStyle = '#9C6B49';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#262629';
        ctx.fillRect(45.5, 49, 5.5, 17);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(45.5, 49, 5.5, 17);
        roundRectPath(ctx, 29, 65, 22, 10, 4);
        ctx.fillStyle = '#33353A';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.stroke();
        break;
      }
      case 'white-tank-pants': {
        roundRectPath(ctx, 30, 47, 20, 6, 3);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        roundRectPath(ctx, 29.5, 48, 21, 18, 5);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(46, 47.5, 5, 0.15, Math.PI * 0.85);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.stroke();
        roundRectPath(ctx, 29, 64, 22, 11, 4);
        ctx.fillStyle = '#2D333F';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.stroke();
        break;
      }
      case 'black-tee-pants': {
        roundRectPath(ctx, 29, 48, 22, 18, 5);
        ctx.fillStyle = '#1F2024';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#3F3F46';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(46, 47.5, 4.5, 0.25, Math.PI * 0.85);
        ctx.stroke();
        roundRectPath(ctx, 29, 64, 22, 11, 4);
        ctx.fillStyle = '#33353A';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'black-longsleeve-white-pants': {
        roundRectPath(ctx, 28.5, 48, 23, 19, 6);
        ctx.fillStyle = '#1F2024';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#3F3F46';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(46, 47.5, 4.5, 0.25, Math.PI * 0.85);
        ctx.stroke();
        roundRectPath(ctx, 29, 64, 22, 11, 4);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(30, 67.5);
        ctx.lineTo(50, 67.5);
        ctx.stroke();
        break;
      }
      case 'nathan-papa-geng-geng': {
        ctx.beginPath();
        ctx.moveTo(28, 48);
        ctx.lineTo(51, 48);
        ctx.lineTo(54.5, 78);
        ctx.quadraticCurveTo(40, 81.5, 25, 78);
        ctx.closePath();
        ctx.fillStyle = '#F8F5EE';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(28, 61);
        ctx.lineTo(47, 48);
        ctx.lineTo(50.5, 50.5);
        ctx.lineTo(28, 64.5);
        ctx.closePath();
        ctx.fillStyle = '#EFEAE0';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.stroke();

        roundRectPath(ctx, 27.5, 63.5, 25, 4, 1.5);
        ctx.fillStyle = '#C8A878';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.strokeStyle = '#A88757';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(44, 66);
        ctx.lineTo(42.5, 75);
        ctx.moveTo(47, 66);
        ctx.lineTo(48.5, 75);
        ctx.stroke();
        break;
      }
      case 'gehlee-ball-night': {
        // Side bare shoulders + sparkling ice-silver sweetheart slit gown + white heel + continuous iridescent rainbow shawl wrap
        roundRectPath(ctx, 30, 47, 19.5, 7, 3);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        ctx.lineWidth = 2.1;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Sparkly ice-silver floor-length gown with front/side slit peek
        ctx.beginPath();
        ctx.moveTo(30, 52);
        ctx.quadraticCurveTo(40, 53.5, 50, 52.5);
        ctx.bezierCurveTo(52, 62, 52.5, 74, 51.5, 86.2);
        ctx.lineTo(44.5, 86.2);
        ctx.quadraticCurveTo(42.5, 76, 39.5, 72.5);
        ctx.quadraticCurveTo(38, 77.5, 37.2, 86.2);
        ctx.lineTo(28, 86.2);
        ctx.bezierCurveTo(27.5, 72, 28.5, 61, 30, 52);
        ctx.closePath();
        ctx.fillStyle = '#E2E8F0';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Inner bodice shimmer highlight & side princess seams
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.moveTo(31.5, 53.5);
        ctx.quadraticCurveTo(40, 54.8, 48.5, 53.8);
        ctx.bezierCurveTo(50, 62, 50.5, 72, 49.5, 84.5);
        ctx.lineTo(45.2, 84.5);
        ctx.quadraticCurveTo(43.2, 74.5, 39.5, 71.2);
        ctx.quadraticCurveTo(37.4, 75.5, 36.2, 84.5);
        ctx.lineTo(30, 84.5);
        ctx.bezierCurveTo(29.5, 72, 30.2, 62, 31.5, 53.5);
        ctx.closePath();
        ctx.fill();

        // Bare leg slit peek & crisp white pointed heel
        ctx.fillStyle = prof.skin;
        ctx.beginPath();
        ctx.moveTo(39.5, 72.5);
        ctx.quadraticCurveTo(42.5, 76, 44.5, 85.2);
        ctx.lineTo(37.4, 85.2);
        ctx.quadraticCurveTo(38.2, 77, 39.5, 72.5);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(38, 84.5);
        ctx.lineTo(46.2, 85.5);
        ctx.lineTo(46.2, 87.2);
        ctx.lineTo(38, 87.2);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 1.3;
        ctx.stroke();

        // Princess seams & fine silver glitter sparkles
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(42.5, 54);
        ctx.quadraticCurveTo(45, 65, 46, 84);
        ctx.moveTo(35, 54.5);
        ctx.quadraticCurveTo(34, 65, 33, 84);
        ctx.stroke();

        ctx.fillStyle = '#94A3B8';
        for (const [sx, sy] of [
          [44, 58],
          [47.5, 64],
          [46.5, 72],
          [48, 80],
          [34.5, 60],
          [32.5, 71],
          [34, 81],
        ]) {
          ctx.beginPath();
          ctx.arc(sx, sy, 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#FFFFFF';
        for (const [sx, sy] of [
          [45.8, 56],
          [48, 69],
          [33, 66],
          [48.2, 76],
        ]) {
          ctx.beginPath();
          ctx.arc(sx, sy, 0.75, 0, Math.PI * 2);
          ctx.fill();
        }

        // Translucent iridescent pastel rainbow chiffon shawl wrapping continuously across side/elbow to back
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(27.5, 53.5);
        ctx.quadraticCurveTo(36, 51, 44.5, 54.5);
        ctx.bezierCurveTo(46.8, 59, 44.8, 63.8, 39.2, 64);
        ctx.quadraticCurveTo(31.5, 64.2, 26.5, 61.5);
        ctx.bezierCurveTo(24.8, 58.2, 25.2, 55, 27.5, 53.5);
        ctx.closePath();
        const sgSide = ctx.createLinearGradient(25, 54, 46, 63);
        sgSide.addColorStop(0, 'rgba(186, 230, 253, 0.88)');
        sgSide.addColorStop(0.32, 'rgba(221, 214, 254, 0.86)');
        sgSide.addColorStop(0.65, 'rgba(251, 207, 232, 0.88)');
        sgSide.addColorStop(1, 'rgba(167, 243, 208, 0.82)');
        ctx.fillStyle = sgSide;
        ctx.fill();
        ctx.lineWidth = 1.45;
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.72)';
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(27.5, 57);
        ctx.quadraticCurveTo(36, 59.5, 43.2, 57.2);
        ctx.moveTo(28, 60.5);
        ctx.quadraticCurveTo(35.5, 62.6, 42, 60.8);
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'mikee-christmas-yoga': {
        // Bent-forward side profile: festive green patterned hips + red tank w/ white fur trim
        ctx.beginPath();
        ctx.moveTo(27, 62);
        ctx.quadraticCurveTo(38, 59, 49, 63);
        ctx.bezierCurveTo(52, 69, 47, 74.5, 36, 73.5);
        ctx.bezierCurveTo(26, 74, 23, 68, 27, 62);
        ctx.closePath();
        ctx.fillStyle = '#2E7D4F';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(34, 67, 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(42, 68.5, 1.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(30, 50);
        ctx.lineTo(50, 51);
        ctx.lineTo(51, 65);
        ctx.quadraticCurveTo(40, 68, 29, 65);
        ctx.closePath();
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(30, 51.5);
        ctx.quadraticCurveTo(36, 56, 41, 54.5);
        ctx.quadraticCurveTo(46, 56, 50, 52);
        ctx.quadraticCurveTo(47, 49.5, 43, 51.5);
        ctx.quadraticCurveTo(39, 49.5, 35, 51.5);
        ctx.quadraticCurveTo(32, 49.5, 30, 51.5);
        ctx.closePath();
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'robbie-paisley': {
        roundRectPath(ctx, 30, 48, 21, 22, 5);
        ctx.fillStyle = '#2552B8';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(36, 55, 2.2, 0, Math.PI * 2);
        ctx.arc(44, 62, 2.4, 0, Math.PI * 2);
        ctx.arc(37, 65, 1.8, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'ethan-maroon-jersey': {
        roundRectPath(ctx, 30, 48, 21, 22, 5);
        ctx.fillStyle = '#7F1D2C';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(43, 50, 7, 19);
        break;
      }
      case 'calix-pageant-suit': {
        roundRectPath(ctx, 30, 48, 21, 22, 5);
        ctx.fillStyle = '#5C4332';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Diagonal white & green sash
        ctx.beginPath();
        ctx.moveTo(31, 49);
        ctx.lineTo(37, 49);
        ctx.lineTo(50, 69);
        ctx.lineTo(44, 69);
        ctx.closePath();
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.strokeStyle = '#059669';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        break;
      }
      case 'nicole-pink-tiedye': {
        roundRectPath(ctx, 31, 51, 19, 13, 4);
        ctx.fillStyle = '#F472B6';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(29, 63);
        ctx.lineTo(52, 63);
        ctx.lineTo(55, 76);
        ctx.lineTo(27, 76);
        ctx.closePath();
        ctx.fillStyle = '#FFFDF8';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'raheel-boxer': {
        roundRectPath(ctx, 30, 49, 21, 18, 4.5);
        ctx.fillStyle = '#18181B';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 30, 65, 21, 11, 3);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'cianne-red-ruffle': {
        ctx.beginPath();
        ctx.moveTo(30, 50);
        ctx.lineTo(51, 50);
        ctx.lineTo(54, 77);
        ctx.lineTo(27, 77);
        ctx.closePath();
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'shea-silver-corset': {
        ctx.beginPath();
        ctx.moveTo(30, 50);
        ctx.lineTo(51, 50);
        ctx.lineTo(54, 80);
        ctx.lineTo(27, 80);
        ctx.closePath();
        ctx.fillStyle = '#94A3B8';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(31, 50, 19, 3);
        break;
      }
      case 'ahtisa-muph-sash': {
        ctx.beginPath();
        ctx.moveTo(30, 50);
        ctx.lineTo(51, 50);
        ctx.lineTo(53, 78);
        ctx.lineTo(28, 78);
        ctx.closePath();
        ctx.fillStyle = '#18181B';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(31, 49);
        ctx.lineTo(37, 49);
        ctx.lineTo(51, 75);
        ctx.lineTo(45, 75);
        ctx.closePath();
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        break;
      }
      case 'andrei-converge-9': {
        roundRectPath(ctx, 30, 48, 21, 20, 4.5);
        ctx.fillStyle = '#4C2A85';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#2DD4BF';
        ctx.fillRect(39, 49, 3, 18);
        roundRectPath(ctx, 30, 66, 21, 10, 3);
        ctx.fillStyle = '#3B1E6E';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'gehlee-pink': {
        // Light blue denim shorts
        roundRectPath(ctx, 29, 64, 22, 10.5, 3.5);
        ctx.fillStyle = '#93C5FD';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Oversized pastel pink knit sweater
        roundRectPath(ctx, 27.5, 47.5, 25, 20.5, 6);
        ctx.fillStyle = '#F9A8D4';
        ctx.fill();
        ctx.fillStyle = '#F472B6';
        ctx.fillRect(28.5, 64.5, 23, 3);
        roundRectPath(ctx, 27.5, 47.5, 25, 20.5, 6);
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Crimson ribbon-bow sweater print hint on front side
        ctx.strokeStyle = '#E11D48';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(45.5, 55.5, 2.5, 1.8, -0.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(45.5, 57);
        ctx.lineTo(44, 60.5);
        ctx.moveTo(45.5, 57);
        ctx.lineTo(47.2, 60.5);
        ctx.stroke();
        break;
      }
      case 'race-glasses-coffee': {
        // Wide baggy charcoal shorts (distinct flared boxy silhouette)
        ctx.beginPath();
        ctx.moveTo(28, 63);
        ctx.lineTo(52, 63);
        ctx.lineTo(54.5, 76.5);
        ctx.lineTo(26.5, 76.5);
        ctx.closePath();
        ctx.fillStyle = '#334155';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(28, 74);
        ctx.lineTo(53, 74);
        ctx.stroke();
        // Relaxed white sweatshirt
        roundRectPath(ctx, 28, 47.5, 24, 18.5, 5.5);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'lorelaine-sleepy': {
        // Bright hot-pink comfy casual shorts (matches ref, no box)
        ctx.beginPath();
        ctx.moveTo(28.5, 63.5);
        ctx.lineTo(51.5, 63.5);
        ctx.lineTo(54, 75.5);
        ctx.lineTo(27, 75.5);
        ctx.closePath();
        ctx.fillStyle = '#EC4899';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Relaxed black V-neck t-shirt
        roundRectPath(ctx, 29, 48, 22, 18, 5);
        ctx.fillStyle = '#1F2024';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'primo-jose-rizal': {
        // Dark charcoal trousers peeking under overcoat
        roundRectPath(ctx, 30, 68, 20, 9, 3);
        ctx.fillStyle = '#2A2A2D';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Long charcoal-black Victorian overcoat (reaches past waist)
        ctx.beginPath();
        ctx.moveTo(28.5, 48.5);
        ctx.lineTo(51.5, 48.5);
        ctx.lineTo(53, 76.5);
        ctx.quadraticCurveTo(40, 78, 27, 76.5);
        ctx.closePath();
        ctx.fillStyle = '#2D2D30';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Crisp white high Rizal collar + dark cravat knot
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(36, 46.5, 13, 3.6);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(36, 46.5, 13, 3.6);
        ctx.fillStyle = '#18181B';
        ctx.fillRect(46, 49.5, 4.5, 5);
        break;
      }
      case 'primo-el-presidente': {
        // Charcoal gray formal slacks
        roundRectPath(ctx, 30, 68, 20, 8.5, 3);
        ctx.fillStyle = '#4B5563';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Embroidered ivory/cream Barong Tagalog
        roundRectPath(ctx, 28.5, 47.5, 23, 25.5, 4.5);
        ctx.fillStyle = '#F6F1E2';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Subtle vertical callado embroidery accent & white collar
        ctx.fillStyle = '#E5DCC5';
        ctx.fillRect(41, 49, 6.5, 21.5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(35, 46.5, 14, 3.5);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.3;
        ctx.strokeRect(35, 46.5, 14, 3.5);
        break;
      }
      case 'gehlee-princess': {
        // Tiny cinched crimson satin bodice + HUGE 3-tier pleated crimson & ornate gold lace ballgown (side)
        roundRectPath(ctx, 30, 45.8, 20, 6.8, 3);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        // Delicate ruby necklace peeking at front of collarbone
        ctx.strokeStyle = '#EAB85E';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(39, 46.8);
        ctx.quadraticCurveTo(45, 50.2, 49.5, 47.2);
        ctx.stroke();
        ctx.fillStyle = '#C8102E';
        ctx.beginPath();
        ctx.arc(46.2, 49.1, 1.15, 0, Math.PI * 2);
        ctx.fill();
        // Tiny ivory heel toe barely peeking beneath front hem
        ctx.fillStyle = '#FFF9EE';
        ctx.strokeStyle = '#5A4223';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.ellipse(47, 91, 4.4, 2.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Sweeping floor-length crimson satin ballgown silhouette
        ctx.beginPath();
        ctx.moveTo(31, 59.5);
        ctx.lineTo(49, 59.5);
        ctx.bezierCurveTo(58.5, 68.5, 64, 78.5, 63, 89.2);
        ctx.quadraticCurveTo(38, 94, 10.5, 89.2);
        ctx.bezierCurveTo(10.5, 77.5, 20, 68, 31, 59.5);
        ctx.closePath();
        ctx.fillStyle = '#8B1228';
        ctx.fill();
        ctx.lineWidth = 2.25;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Tier 3 bottom billowing ruffle + thick ornate gold lace hem + pleat creases
        ctx.beginPath();
        ctx.moveTo(12.5, 80);
        ctx.quadraticCurveTo(24, 84, 36, 81.5);
        ctx.quadraticCurveTo(49, 84.8, 61, 80);
        ctx.lineTo(62.5, 88.4);
        ctx.quadraticCurveTo(53, 92, 44, 89.4);
        ctx.quadraticCurveTo(34, 92.6, 24, 89.4);
        ctx.quadraticCurveTo(16, 92, 11, 88.4);
        ctx.closePath();
        ctx.fillStyle = '#B21B35';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.45;
        ctx.stroke();
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#F6DE99';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(11.4, 87.8);
        ctx.quadraticCurveTo(16, 91.2, 23.8, 88.6);
        ctx.quadraticCurveTo(34, 91.8, 44, 88.6);
        ctx.quadraticCurveTo(53, 91.2, 62, 87.8);
        ctx.stroke();
        ctx.save();
        ctx.setLineDash([1.8, 1.3]);
        ctx.strokeStyle = '#FFF9DC';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = '#620C1C';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(22, 82);
        ctx.lineTo(18.5, 88.2);
        ctx.moveTo(34, 82.8);
        ctx.lineTo(32.5, 89.2);
        ctx.moveTo(46.5, 82.8);
        ctx.lineTo(48, 89.2);
        ctx.moveTo(56, 82);
        ctx.lineTo(58.5, 88);
        ctx.stroke();
        // Tier 2 mid sweeping ruffle + ornate gold lace border + pleat creases
        ctx.beginPath();
        ctx.moveTo(17, 69.8);
        ctx.quadraticCurveTo(28, 74, 38, 72);
        ctx.quadraticCurveTo(48, 74.8, 57.5, 69.8);
        ctx.lineTo(60, 79.4);
        ctx.quadraticCurveTo(50, 82.8, 40, 80.2);
        ctx.quadraticCurveTo(28, 83.2, 14, 79.4);
        ctx.closePath();
        ctx.fillStyle = '#C82640';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.45;
        ctx.stroke();
        ctx.strokeStyle = '#F6DE99';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(14.5, 78.8);
        ctx.quadraticCurveTo(28, 82.2, 40, 79.4);
        ctx.quadraticCurveTo(50, 81.8, 59.5, 78.8);
        ctx.stroke();
        ctx.save();
        ctx.setLineDash([1.7, 1.2]);
        ctx.strokeStyle = '#FFF9DC';
        ctx.lineWidth = 1.15;
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = '#620C1C';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(26, 72.5);
        ctx.lineTo(23.5, 78.6);
        ctx.moveTo(38, 73);
        ctx.lineTo(37, 79.2);
        ctx.moveTo(49, 73);
        ctx.lineTo(51.5, 78.8);
        ctx.stroke();
        // Tier 1 hip swag ruffle + ornate gold lace border
        ctx.beginPath();
        ctx.moveTo(26.8, 60);
        ctx.lineTo(50.8, 60);
        ctx.lineTo(55.8, 69.2);
        ctx.quadraticCurveTo(43.5, 72.8, 32, 69.5);
        ctx.quadraticCurveTo(24, 72.2, 19.5, 69.2);
        ctx.closePath();
        ctx.fillStyle = '#B21B35';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.strokeStyle = '#F6DE99';
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.moveTo(20, 68.7);
        ctx.quadraticCurveTo(24, 71.3, 32, 68.8);
        ctx.quadraticCurveTo(43.5, 71.8, 55.2, 68.7);
        ctx.stroke();
        ctx.save();
        ctx.setLineDash([1.6, 1.1]);
        ctx.strokeStyle = '#FFF9DC';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();
        // Ornate crimson satin & gold corset bodice + scalloped lace trim + pearl swags
        ctx.beginPath();
        ctx.moveTo(31, 50.6);
        ctx.lineTo(49, 50.6);
        ctx.lineTo(47.2, 60.5);
        ctx.lineTo(32.5, 60.5);
        ctx.closePath();
        ctx.fillStyle = '#B21B35';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.75;
        ctx.stroke();
        ctx.strokeStyle = '#FFF9DC';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(31.4, 51.1);
        ctx.quadraticCurveTo(36, 53.2, 40.5, 51.4);
        ctx.quadraticCurveTo(44.5, 53.2, 48.8, 51.1);
        ctx.stroke();
        ctx.save();
        ctx.setLineDash([1.3, 0.95]);
        ctx.strokeStyle = '#FFFDF0';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(32.2, 52.8);
        ctx.quadraticCurveTo(40, 57.5, 48.4, 52.8);
        ctx.stroke();
        ctx.strokeStyle = '#F6DE99';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(33.5, 54.5);
        ctx.quadraticCurveTo(41, 59.5, 47.6, 54.5);
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = '#F6DE99';
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.moveTo(32.5, 60.3);
        ctx.quadraticCurveTo(40, 62.6, 47.2, 60.3);
        ctx.stroke();
        break;
      }
      case 'victoria-josephine-bracken': {
        // Josephine Bracken baro't saya (side view): brown slipper toe, checkered gingham saya w/ trailing back hem, cream baro, scalloped pañuelo, brooch & sampaguita corsage
        ctx.fillStyle = '#5C3A21';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(46, 90.8, 4.4, 2.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Checkered floor-length saya silhouette w/ trailing back train flick (-X)
        const traceSideSaya = () => {
          ctx.beginPath();
          ctx.moveTo(30.5, 61.5);
          ctx.lineTo(49.5, 61.5);
          ctx.bezierCurveTo(54, 70, 56.5, 80, 55.8, 89.2);
          ctx.quadraticCurveTo(38, 92.6, 17, 89.8);
          ctx.quadraticCurveTo(21.5, 85, 23.5, 78.5);
          ctx.bezierCurveTo(26, 70.5, 28, 65.5, 30.5, 61.5);
          ctx.closePath();
        };
        this.drawGinghamSaya(ctx, traceSideSaya, [24, 33, 42, 49], 62.5, 89.5);

        // Cream baro bodice (side)
        roundRectPath(ctx, 29, 47.8, 22, 15.5, 4.8);
        ctx.fillStyle = '#FFF9EC';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Draped scalloped lace pañuelo shawl over shoulders + crossed lapel
        ctx.beginPath();
        ctx.moveTo(27.5, 48.5);
        ctx.quadraticCurveTo(39, 46.8, 51, 48.8);
        ctx.lineTo(52, 56.5);
        ctx.quadraticCurveTo(44, 62.8, 37.5, 60.5);
        ctx.quadraticCurveTo(31, 61, 27, 56.2);
        ctx.closePath();
        ctx.fillStyle = '#FFFDF6';
        ctx.fill();
        ctx.lineWidth = 1.65;
        ctx.strokeStyle = '#9C7A54';
        ctx.stroke();
        // Crossed shawl fold + scalloped lace edge & embroidery dots
        ctx.strokeStyle = '#D6C29F';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(41, 48.5);
        ctx.quadraticCurveTo(44.5, 55.5, 46.5, 61.2);
        ctx.moveTo(28.5, 55.5);
        ctx.quadraticCurveTo(32.5, 59.5, 37.5, 59.2);
        ctx.quadraticCurveTo(44, 61.5, 51, 55.8);
        ctx.stroke();
        ctx.fillStyle = '#D6C29F';
        for (const [dx, dy] of [[31, 57], [36.5, 57.5], [43.5, 57.8], [48.5, 55.5]] as const) {
          ctx.beginPath();
          ctx.arc(dx, dy, 0.75, 0, Math.PI * 2);
          ctx.fill();
        }
        // Round gold filigree brooch at center chest/front fold
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#B45309';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(46.2, 55.2, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath();
        ctx.arc(45.6, 54.5, 0.85, 0, Math.PI * 2);
        ctx.fill();
        // Small white sampaguita floral corsage w/ green leaves on upper chest/shoulder
        ctx.fillStyle = '#4ADE80';
        ctx.strokeStyle = '#166534';
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.ellipse(39.8, 51.8, 2.5, 1.1, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(43.2, 51.6, 2.4, 1.1, 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 0.65;
        for (let p = 0; p < 5; p++) {
          const a = -Math.PI / 2 + (p * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.arc(41.6 + Math.cos(a) * 1.5, 51.4 + Math.sin(a) * 1.5, 1.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(41.6, 51.4, 0.85, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'gehlee-majorette': {
        // Royal blue pleated skirt w/ white gussets (side)
        ctx.beginPath();
        ctx.moveTo(28.5, 62);
        ctx.lineTo(51.5, 62);
        ctx.lineTo(55.5, 74.5);
        ctx.lineTo(24.5, 74.5);
        ctx.closePath();
        ctx.fillStyle = '#1D4ED8';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(38, 64);
        ctx.lineTo(42, 64);
        ctx.lineTo(44, 74);
        ctx.lineTo(36, 74);
        ctx.closePath();
        ctx.fill();
        // Royal blue military jacket w/ silver braids & white belt
        roundRectPath(ctx, 28, 47.5, 24, 16, 4.5);
        ctx.fillStyle = '#1E40AF';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(28, 60.5, 24, 4);
        ctx.strokeRect(28, 60.5, 24, 4);
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(43, 60.5, 4.5, 4);
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(34, 52);
        ctx.lineTo(47, 52);
        ctx.moveTo(34, 56);
        ctx.lineTo(47, 56);
        ctx.stroke();
        roundRectPath(ctx, 41.5, 52.5, 7.5, 3.6, 1);
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        break;
      }
      case 'gehlee-unicorn': {
        // White plush unicorn kigurumi onesie w/ collar ruff, mini bow, stitched pink belly, heart & pastel stars (side)
        roundRectPath(ctx, 26, 47, 28, 29.5, 9.5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#F9A8D4';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(28, 49.5);
        ctx.quadraticCurveTo(36, 53.5, 44, 50.5);
        ctx.quadraticCurveTo(49, 52.5, 52.5, 49.5);
        ctx.stroke();
        // Mini bow near front collar
        ctx.fillStyle = '#F472B6';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.ellipse(47, 50.6, 2, 1.15, -0.2, 0, Math.PI * 2);
        ctx.ellipse(50.2, 50.6, 2, 1.15, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(47, 63, 6.2, 10.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#FCE7F3';
        ctx.fill();
        ctx.setLineDash([2.2, 1.4]);
        ctx.strokeStyle = '#F9A8D4';
        ctx.lineWidth = 1.05;
        ctx.stroke();
        ctx.restore();
        // Mini heart on belly edge
        ctx.fillStyle = '#F9A8D4';
        ctx.beginPath();
        ctx.moveTo(47.2, 61.5);
        ctx.bezierCurveTo(46, 59.8, 44, 60.8, 44.8, 62.6);
        ctx.lineTo(47.2, 65);
        ctx.lineTo(49.6, 62.6);
        ctx.bezierCurveTo(50.4, 60.8, 48.4, 59.8, 47.2, 61.5);
        ctx.closePath();
        ctx.fill();
        const sStar = (sx: number, sy: number, r: number, col: string) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(sx, sy - r);
          ctx.lineTo(sx + r * 0.35, sy - r * 0.35);
          ctx.lineTo(sx + r, sy);
          ctx.lineTo(sx + r * 0.35, sy + r * 0.35);
          ctx.lineTo(sx, sy + r);
          ctx.lineTo(sx - r * 0.35, sy + r * 0.35);
          ctx.lineTo(sx - r, sy);
          ctx.lineTo(sx - r * 0.35, sy - r * 0.35);
          ctx.closePath();
          ctx.fill();
        };
        sStar(33.5, 57, 3.4, '#FDE047');
        sStar(37, 67.5, 3.1, '#93C5FD');
        sStar(31.5, 70, 2.3, '#C4B5FD');
        sStar(38.5, 58.5, 2.2, '#6EE7B7');
        break;
      }
      case 'eugene-george': {
        // Sky-blue George Pig onesie w/ collar arc, zipper seam, belly oval & crisp loop-de-loop pigtail
        ctx.save();
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(27, 68);
        ctx.bezierCurveTo(21, 68.5, 18.2, 65.5, 19.8, 62.4);
        ctx.bezierCurveTo(21.4, 59.6, 25.4, 60.8, 24.4, 63.8);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.strokeStyle = '#F9A8D4';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
        roundRectPath(ctx, 26.5, 47, 27, 29, 9);
        ctx.fillStyle = '#60A5FA';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#2563EB';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(31, 49.2);
        ctx.quadraticCurveTo(40, 52.8, 49.5, 49.2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(47, 63, 5.6, 9.2, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#BFDBFE';
        ctx.fill();
        ctx.strokeStyle = '#93C5FD';
        ctx.lineWidth = 1;
        ctx.stroke();
        break;
      }
      case 'eugene-dolphin': {
        // Sky-blue dolphin plush kigurumi torso w/ crisp white belly patch & light-blue collar arc
        roundRectPath(ctx, 26.5, 47, 27, 29, 9);
        ctx.fillStyle = '#589ED9';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(46.8, 63.8, 5.8, 10.4, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.strokeStyle = '#CBE5FA';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(31, 49.2);
        ctx.quadraticCurveTo(40, 52.8, 49.5, 49.2);
        ctx.stroke();
        break;
      }
      case 'eugene-salmon': {
        // Coral-salmon kigurumi torso w/ cream front belly panel & faint flank scale marks
        roundRectPath(ctx, 26.5, 47, 27, 29, 9);
        ctx.fillStyle = '#F27D6B';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(46.8, 63.8, 5.8, 10.4, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#FCEAD7';
        ctx.fill();
        ctx.strokeStyle = '#E89A8B';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.strokeStyle = '#FCEAD7';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(31, 49.2);
        ctx.quadraticCurveTo(40, 52.8, 49.5, 49.2);
        ctx.stroke();
        // Faint salmon scale arcs on lower flank
        ctx.strokeStyle = 'rgba(252, 234, 215, 0.72)';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.arc(32, 65.5, 2.2, 0.15, Math.PI - 0.15);
        ctx.arc(35.5, 67, 2.2, 0.15, Math.PI - 0.15);
        ctx.stroke();
        break;
      }
      case 'andrei-godzilla': {
        // Side-profile charcoal-slate Godzilla kigurumi onesie + ribbed light-gray front belly
        roundRectPath(ctx, 26, 47, 28, 29.5, 9.5);
        ctx.fillStyle = '#4B5558';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Light-gray ribbed front belly bulge
        ctx.beginPath();
        ctx.ellipse(47.8, 63.4, 5.8, 10.2, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#9FA8AA';
        ctx.fill();
        ctx.lineWidth = 1.25;
        ctx.strokeStyle = '#3A4346';
        ctx.stroke();
        ctx.strokeStyle = '#6B7578';
        ctx.lineWidth = 1.15;
        ctx.lineCap = 'round';
        for (const ry of [56.5, 60.2, 63.8, 67.4, 70.8]) {
          ctx.beginPath();
          ctx.moveTo(43.2, ry);
          ctx.quadraticCurveTo(48.5, ry + 0.9, 53.1, ry);
          ctx.stroke();
        }
        // Subtle scale texture arcs on side flank
        ctx.strokeStyle = '#3A4346';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(33, 62, 2.1, 0.2, Math.PI - 0.2);
        ctx.arc(36.2, 65.5, 2.1, 0.2, Math.PI - 0.2);
        ctx.stroke();
        break;
      }
      case 'nathan-lapu-lapu': {
        // Shirtless Pintados warrior chest w/ gold neck collar, tribal tattoos & crimson bahag loincloth
        roundRectPath(ctx, 27.5, 47.5, 25, 21, 7.5);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        ctx.lineWidth = 2.25;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Gold neck collar ring + Pintados tribal torso tattoos
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.moveTo(32, 49);
        ctx.quadraticCurveTo(40, 53, 50.5, 49.5);
        ctx.stroke();
        ctx.strokeStyle = '#4A352A';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(33, 53.5);
        ctx.quadraticCurveTo(40.5, 56, 48.5, 54);
        ctx.moveTo(36, 57);
        ctx.lineTo(46.5, 57);
        ctx.moveTo(38, 60);
        ctx.lineTo(45, 60);
        ctx.stroke();

        // Wrapped crimson bahag waist sash & draped loincloth w/ gold geometric trim
        ctx.beginPath();
        ctx.moveTo(26.5, 64);
        ctx.lineTo(53.5, 64);
        ctx.lineTo(54.8, 76.5);
        ctx.quadraticCurveTo(40, 78.2, 25.5, 76.2);
        ctx.closePath();
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 26, 63, 28, 4.4, 1.5);
        ctx.fillStyle = '#B91C1C';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(27, 74.2);
        ctx.quadraticCurveTo(40, 75.8, 53.2, 74.2);
        ctx.stroke();
        break;
      }
      case 'nicole-peppa': {
        // Bright red flared A-line Peppa dress w/ neckline trim, hem shadow & loop-de-loop pigtail
        ctx.save();
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(26, 68);
        ctx.bezierCurveTo(20.5, 68.5, 17.8, 65.5, 19.4, 62.4);
        ctx.bezierCurveTo(21, 59.6, 25, 60.8, 24, 63.8);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.strokeStyle = '#F9A8D4';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
        ctx.beginPath();
        ctx.moveTo(29, 48);
        ctx.lineTo(51, 48);
        ctx.lineTo(57, 74.5);
        ctx.quadraticCurveTo(40, 77.2, 23, 74.5);
        ctx.closePath();
        ctx.fillStyle = '#EF4444';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Crimson hem shadow & neckline trim
        ctx.strokeStyle = '#DC2626';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(25.2, 72);
        ctx.quadraticCurveTo(40, 74.4, 54.8, 72);
        ctx.stroke();
        ctx.strokeStyle = '#FCA5A5';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(31, 49.5);
        ctx.quadraticCurveTo(40, 52.5, 49, 49.5);
        ctx.stroke();
        break;
      }
      case 'anthony-ending-fairy': {
        // Sparkly 2-tier lavender tulle fairy dress w/ floral belt & dangling pearl vines (side)
        ctx.beginPath();
        ctx.moveTo(30, 59.5);
        ctx.lineTo(49.5, 59.5);
        ctx.lineTo(57.5, 75);
        ctx.quadraticCurveTo(40, 78.5, 22.5, 75);
        ctx.closePath();
        ctx.fillStyle = '#C4B5FD';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = '#7C3AED';
        ctx.stroke();
        // Scalloped bottom lilac ruffle hem
        ctx.strokeStyle = '#DDD6FE';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(23, 74.5);
        ctx.quadraticCurveTo(31, 77.5, 40, 75.8);
        ctx.quadraticCurveTo(49, 77.5, 57, 74.5);
        ctx.stroke();
        // Upper sheer tulle tier
        ctx.beginPath();
        ctx.moveTo(30.5, 59.5);
        ctx.lineTo(49, 59.5);
        ctx.lineTo(54.2, 68.5);
        ctx.quadraticCurveTo(40, 72, 25.5, 68.5);
        ctx.closePath();
        ctx.fillStyle = '#DDD6FE';
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = '#8B5CF6';
        ctx.stroke();
        // Fitted sparkly lavender bodice
        ctx.beginPath();
        ctx.moveTo(30, 48.2);
        ctx.lineTo(49.5, 48.2);
        ctx.lineTo(48.5, 60);
        ctx.lineTo(31.2, 60);
        ctx.closePath();
        ctx.fillStyle = '#C4B5FD';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Floral neckline & waist belt blossoms
        const beltCols = ['#F9A8D4', '#C084FC', '#F472B6', '#DDD6FE'];
        beltCols.forEach((col, i) => {
          const bx = 33 + i * 4.5;
          ctx.fillStyle = col;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          ctx.arc(bx, 50.2, 1.7, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(bx, 60, 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FDE047';
          ctx.beginPath();
          ctx.arc(bx, 50.2, 0.65, 0, Math.PI * 2);
          ctx.arc(bx, 60, 0.75, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.fillStyle = '#FFFFFF';
        for (const [sx, sy] of [[32, 65], [46, 66], [38, 72], [49, 71]]) {
          ctx.beginPath();
          ctx.arc(sx, sy, 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'daniela-we-dont-want-it': {
        // Denim shorts + black off-shoulder top w/ red thin strap & DANIELA nametag
        roundRectPath(ctx, 29, 64, 22, 11.5, 4);
        ctx.fillStyle = '#60A5FA';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 29, 49.5, 22, 16, 4.5);
        ctx.fillStyle = '#18181B';
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#DC2626';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(39, 46.5);
        ctx.lineTo(41, 50.5);
        ctx.stroke();
        roundRectPath(ctx, 41, 54, 8, 3.6, 1);
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        break;
      }
      case 'ethan-dino':
      case 'calix-dino': {
        const isBlue = prof.outfitStyle === 'ethan-dino';
        const bodyCol = isBlue ? '#3B82F6' : '#4ADE80';
        const bellyCol = isBlue ? '#DBEAFE' : '#DCFCE7';
        const spikeCol = isBlue ? '#BFDBFE' : '#FACC15';
        // Cute dino tail with dorsal spikes peeking out back
        ctx.beginPath();
        ctx.moveTo(27, 62);
        ctx.quadraticCurveTo(14, 65, 11, 74);
        ctx.quadraticCurveTo(20, 76, 29, 71);
        ctx.closePath();
        ctx.fillStyle = bodyCol;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = spikeCol;
        for (const [sx, sy] of [[24, 52], [23, 58], [19, 64], [14, 69]]) {
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - 4.5, sy - 2.5);
          ctx.lineTo(sx - 0.5, sy - 5);
          ctx.closePath();
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        roundRectPath(ctx, 26.5, 47, 27, 29, 9);
        ctx.fillStyle = bodyCol;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(47, 63, 5.5, 9.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = bellyCol;
        ctx.fill();
        break;
      }
      case 'race-marlboro': {
        // Black racing pants w/ red side stripe + red & white chevron racing jacket
        roundRectPath(ctx, 29, 65, 22, 11, 3.5);
        ctx.fillStyle = '#18181B';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(38.5, 65.5, 3, 10);
        roundRectPath(ctx, 27.5, 47.5, 25, 20, 5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.stroke();
        // Red chevron racing shoulder & chest yoke
        ctx.beginPath();
        ctx.moveTo(27.5, 47.5);
        ctx.lineTo(52.5, 47.5);
        ctx.lineTo(52.5, 58);
        ctx.lineTo(40, 52.5);
        ctx.lineTo(27.5, 58);
        ctx.closePath();
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.stroke();
        // Dark ribbed collar & waist cuff
        ctx.fillStyle = '#18181B';
        ctx.fillRect(28, 65, 24, 3);
        ctx.fillRect(33, 46.5, 14, 3.2);
        break;
      }
      case 'race-disappointed': {
        // Dark charcoal pants + red plaid shirt edge + dark navy quilted puffer vest
        roundRectPath(ctx, 29, 65.5, 22, 11, 3.2);
        ctx.fillStyle = '#2E3038';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 27.5, 47.6, 25, 20.5, 4.5);
        ctx.fillStyle = '#26344B';
        ctx.fill();
        ctx.stroke();
        // Plaid front shirt placket peeking at chest edge
        ctx.fillStyle = '#9B2C3E';
        ctx.fillRect(48.5, 48.2, 4.2, 18.8);
        ctx.strokeStyle = '#1E2B45';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(48.5, 52.8);
        ctx.lineTo(52.5, 52.8);
        ctx.moveTo(48.5, 58);
        ctx.lineTo(52.5, 58);
        ctx.moveTo(48.5, 63.2);
        ctx.lineTo(52.5, 63.2);
        ctx.stroke();
        // Horizontal puffer baffles & highlight streaks
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(27.5, 52.8);
        ctx.lineTo(48.5, 52.8);
        ctx.moveTo(27.5, 58);
        ctx.lineTo(48.5, 58);
        ctx.moveTo(27.5, 63.2);
        ctx.lineTo(48.5, 63.2);
        ctx.stroke();
        ctx.strokeStyle = '#3A4E6E';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(29.5, 49.6);
        ctx.lineTo(46.5, 49.6);
        ctx.moveTo(29.5, 54.8);
        ctx.lineTo(46.5, 54.8);
        ctx.moveTo(29.5, 60);
        ctx.lineTo(46.5, 60);
        ctx.stroke();
        // Stand-up navy vest collar
        roundRectPath(ctx, 32, 46, 16, 4.2, 1.8);
        ctx.fillStyle = '#1E2B45';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'lans-uchiha-hyuga': {
        // Side profile dark charcoal shinobi pants + navy-charcoal fleece zip jacket + high collar
        roundRectPath(ctx, 29, 66.2, 22, 9.8, 3.2);
        ctx.fillStyle = '#252932';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = '#1E222B';
        ctx.stroke();
        roundRectPath(ctx, 27.5, 47.6, 25, 21.8, 5.5);
        ctx.fillStyle = '#384152';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = '#1E222B';
        ctx.stroke();
        // Darker ribbed bottom hem
        roundRectPath(ctx, 27.8, 65.8, 24.4, 3.6, 1.6);
        ctx.fillStyle = '#262D3B';
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = '#1E222B';
        ctx.stroke();
        // Fluffy high stand-up fleece collar
        roundRectPath(ctx, 32.5, 44.8, 16, 5.2, 2.2);
        ctx.fillStyle = '#475369';
        ctx.fill();
        ctx.lineWidth = 1.75;
        ctx.strokeStyle = '#1E222B';
        ctx.stroke();
        // Front silver zipper trim along chest edge + side slanted pocket
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(51.2, 49.6);
        ctx.lineTo(51.2, 68.2);
        ctx.stroke();
        ctx.strokeStyle = '#1E2430';
        ctx.lineWidth = 1.45;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(43, 59.5);
        ctx.lineTo(47.2, 64.5);
        ctx.stroke();
        break;
      }
    }
  }

  private drawHousemateSideHead(
    ctx: CanvasRenderingContext2D,
    hm: HousemateEntity,
    prof: HousemateEntity['profile'],
    isEmbracing: boolean,
    isChristmasYoga: boolean,
  ): void {
    ctx.save();
    ctx.translate(1, isChristmasYoga ? 3 : -2);

    // Side-profile head oval (matches Ronnie's drawPlayer side head)
    ctx.beginPath();
    ctx.ellipse(40, 30, 19.5, 17, 0, 0, Math.PI * 2);
    ctx.fillStyle = prof.skin;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = INK;
    ctx.stroke();

    const isDrapedGirlSideHair =
      prof.id !== 'nathan' &&
      (prof.hairStyle === 'wavy-long' ||
        prof.hairStyle === 'parted-wavy-long' ||
        prof.hairStyle === 'braid-waves' ||
        prof.hairStyle === 'straight-long' ||
        prof.hairStyle === 'bob' ||
        prof.hairStyle === 'pixie-part' ||
        prof.hairStyle === 'mikee-christmas-yoga' ||
        prof.hairStyle === 'gehlee-princess-cap' ||
        prof.hairStyle === 'gehlee-pink-ribbon' ||
        prof.hairStyle === 'lorelaine-sleepy' ||
        prof.hairStyle === 'victoria-josephine-hair' ||
        prof.hairStyle === 'gehlee-majorette-hat' ||
        prof.hairStyle === 'daniela-ponytail-glasses' ||
        prof.hairStyle === 'gehlee-unicorn-hood' ||
        prof.hairStyle === 'nicole-peppa-hood' ||
        prof.hairStyle === 'eugene-george-hood' ||
        prof.hairStyle === 'eugene-dolphin-hood' ||
        prof.hairStyle === 'eugene-salmon-hood' ||
        prof.hairStyle === 'andrei-godzilla-hood' ||
        prof.hairStyle === 'ethan-dino-hood' ||
        prof.hairStyle === 'calix-dino-hood');

    // Draw the side ear first so draped girl hairstyles can cover it seamlessly without a floating ear cutout
    ctx.beginPath();
    ctx.arc(34, 32, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = prof.skin;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Side Hair Crown, Bangs & Ear-Draping Layers (per HairStyle)
    if (prof.hairStyle === 'allen-bald') {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(33, 21, 6.5, Math.PI * 1.12, Math.PI * 1.56);
      ctx.stroke();
    } else if (prof.hairStyle === 'gehlee-ball-night') {
      // Glossy swirled dark high bun updo + large layered sheer-white floral rose bow + sleek side crown & curved cheek tendril
      ctx.beginPath();
      ctx.ellipse(27.5, 11, 9.8, 8.6, -0.3, 0, Math.PI * 2);
      ctx.fillStyle = prof.hair;
      ctx.fill();
      ctx.lineWidth = 2.3;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.strokeStyle = '#524642';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(27, 11.2, 5, -0.3, 2.2);
      ctx.stroke();

      // Large layered sheer-white floral rose bow perched prominently behind/above bun
      ctx.save();
      ctx.translate(36.5, 5.5);
      ctx.rotate(0.28);
      // Outer loops
      ctx.fillStyle = 'rgba(241, 245, 249, 0.94)';
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.85)';
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(-2, 0);
      ctx.bezierCurveTo(-13, -8.5, -17, 1, -8, 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.bezierCurveTo(13, -9.5, 16.5, 1, 7.5, 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Center sculpted rose petals
      ctx.fillStyle = '#FFFFFF';
      for (const [px, py, rx, ry, rot] of [
        [-4.2, -1.2, 4.4, 2.9, -0.3],
        [4.2, -1.2, 4.4, 2.9, 0.3],
        [0, 1.8, 4.2, 2.8, 0],
      ]) {
        ctx.beginPath();
        ctx.ellipse(px, py, rx, ry, rot, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.arc(0, -0.2, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.beginPath();
      ctx.moveTo(20, 32);
      ctx.bezierCurveTo(17, 15, 27, 5, 42, 5);
      ctx.bezierCurveTo(54, 5, 61, 14, 58, 23);
      ctx.quadraticCurveTo(52, 16, 46, 20);
      ctx.quadraticCurveTo(40, 15, 34, 23);
      ctx.quadraticCurveTo(28, 30, 20, 32);
      ctx.closePath();
      ctx.fillStyle = prof.hair;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // Glossy crown highlight & delicate wispy bangs / cheek tendril
      ctx.strokeStyle = '#5B4C46';
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.arc(38, 13.5, 9, Math.PI * 1.12, Math.PI * 1.56);
      ctx.stroke();

      ctx.strokeStyle = prof.hair;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(32, 24);
      ctx.quadraticCurveTo(27, 32, 31.5, 39.5);
      ctx.moveTo(43.5, 19);
      ctx.quadraticCurveTo(46.5, 26, 44.5, 34);
      ctx.stroke();
    } else if (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') {
      // Gehlee's layered Korean hush cut in side view (matches reference image 1, facing +X):
      // lifted airy crown, forward-swept curtain bangs, ear peeking behind side lock, layered nape tips
      ctx.beginPath();
      ctx.moveTo(20, 42);
      ctx.bezierCurveTo(14, 24, 19, 5.5, 37.5, 3.8);
      ctx.bezierCurveTo(51, 2.5, 61, 10, 62.5, 22.5);
      ctx.quadraticCurveTo(59.5, 18.5, 55.5, 17.5);
      // Forward arched curtain bang dipping softly past the brow
      ctx.quadraticCurveTo(58.5, 21.5, 55.5, 26);
      ctx.quadraticCurveTo(52, 22, 47.5, 21);
      // Curved side framing sweep arcing in front of the ear
      ctx.bezierCurveTo(45, 25, 43.5, 31, 41, 35.5);
      ctx.quadraticCurveTo(37.5, 31.5, 39, 25);
      // Snug cutout around rounded ear at (34, 32)
      ctx.quadraticCurveTo(35.5, 25.5, 31, 28);
      ctx.quadraticCurveTo(28.5, 32, 30.5, 36.5);
      ctx.quadraticCurveTo(25.5, 40.5, 20, 42);
      ctx.closePath();
      ctx.fillStyle = prof.hair;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // Draw ear peeking naturally right behind Gehlee's side-framing curtain lock
      ctx.beginPath();
      ctx.arc(34.5, 31.5, 4.1, 0, Math.PI * 2);
      ctx.fillStyle = prof.skin;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // Sweeping curtain bang crease & crown volume line
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(41, 9);
      ctx.quadraticCurveTo(48, 12.5, 53, 21.5);
      ctx.moveTo(39, 10.5);
      ctx.quadraticCurveTo(42.5, 19, 39.5, 33);
      ctx.stroke();

      // Cute cheek-framing side tendril curving slightly down below the ear
      ctx.beginPath();
      ctx.moveTo(30.5, 34);
      ctx.quadraticCurveTo(27, 42, 30.5, 46.5);
      ctx.quadraticCurveTo(33.5, 42, 34, 36);
      ctx.closePath();
      ctx.fillStyle = prof.hair;
      ctx.fill();
      ctx.lineWidth = 1.7;
      ctx.strokeStyle = INK;
      ctx.stroke();
    } else if (prof.hairStyle === 'pixie-part' || prof.hairStyle === 'mikee-christmas-yoga') {
      // Mikee's feminine layered pixie-bob: lifted crown, swept side fringe, soft tapered lock draping past the ear
      ctx.beginPath();
      ctx.moveTo(20, 36.5);
      ctx.bezierCurveTo(16, 15.5, 26, 3.8, 41.5, 4);
      ctx.bezierCurveTo(55, 4.2, 61, 13.5, 59, 23.5);
      ctx.quadraticCurveTo(54, 17.5, 47.5, 19.5);
      ctx.quadraticCurveTo(42.5, 16, 39, 25);
      ctx.quadraticCurveTo(39, 34, 34, 38.5);
      ctx.quadraticCurveTo(26, 39.5, 20, 36.5);
      ctx.closePath();
      ctx.fillStyle = prof.hair;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // Soft feathered sideburn lock hugging the cheek
      ctx.beginPath();
      ctx.moveTo(39.5, 20);
      ctx.quadraticCurveTo(43.5, 27.5, 38.5, 35);
      ctx.quadraticCurveTo(36, 28.5, 37, 21);
      ctx.closePath();
      ctx.fillStyle = prof.hair;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = INK;
      ctx.stroke();
    } else if (isDrapedGirlSideHair) {
      // Cohesive side-drape hair for girls (wavy-long, parted-wavy-long, braid-waves, straight-long, bob, kpop-buns, princess-cap):
      // smoothly sweeps over the ear into the back hair instead of leaving a floating ear cutout
      ctx.beginPath();
      ctx.moveTo(20, 38);
      ctx.bezierCurveTo(16, 16, 26, 4.2, 41.5, 4.5);
      ctx.bezierCurveTo(54.5, 4.5, 61, 14, 59, 23.5);
      ctx.quadraticCurveTo(53.5, 17.5, 46.5, 19.5);
      ctx.quadraticCurveTo(41, 16.5, 39, 26.5);
      ctx.quadraticCurveTo(38.5, 36.5, 33, 41);
      ctx.quadraticCurveTo(25.5, 42, 20, 38);
      ctx.closePath();
      ctx.fillStyle = prof.hair;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = INK;
      ctx.stroke();

      if (
        prof.hairStyle === 'gehlee-princess-cap' ||
        prof.hairStyle === 'gehlee-pink-ribbon'
      ) {
        // Lush cheek-sweeping wave lock matching Classic Gehlee
        ctx.beginPath();
        ctx.moveTo(40, 18.5);
        ctx.bezierCurveTo(45, 25, 44.5, 34, 38.5, 40.5);
        ctx.quadraticCurveTo(35.5, 32.5, 37.5, 20.5);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 1.7;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else if (prof.hairStyle === 'gehlee-majorette-hat') {
        // Wispy front cheek strand curving softly forward + swept-back highlight streaks toward pigtail
        ctx.beginPath();
        ctx.moveTo(48.5, 16.5);
        ctx.bezierCurveTo(54.5, 21.5, 55.5, 29, 53.2, 34.8);
        ctx.quadraticCurveTo(50.5, 28, 46.5, 20.5);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#755440';
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(46.5, 16.5);
        ctx.quadraticCurveTo(36, 20.5, 24.5, 28.5);
        ctx.moveTo(48.5, 20);
        ctx.quadraticCurveTo(51.5, 25.5, 51.8, 30.8);
        ctx.stroke();
        ctx.restore();
      } else if (prof.hairStyle === 'victoria-josephine-hair') {
        // Half-up gathered twist lines, sheen & soft wavy front cheek tendril + sampaguita clip at back crown
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#5C4335';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(33, 10.2);
        ctx.quadraticCurveTo(42, 8.2, 50, 12.2);
        ctx.moveTo(44, 15.8);
        ctx.quadraticCurveTo(35, 19.5, 25.5, 24.5);
        ctx.stroke();
        ctx.strokeStyle = '#251812';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(43.5, 13.5);
        ctx.quadraticCurveTo(34, 17, 25, 22);
        ctx.stroke();
        ctx.restore();
        // Soft wavy cheek-framing front tendril
        ctx.beginPath();
        ctx.moveTo(47, 17.8);
        ctx.bezierCurveTo(51.5, 23, 51.5, 31, 47.5, 36.8);
        ctx.quadraticCurveTo(45.5, 30.5, 45.2, 21.5);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = INK;
        ctx.stroke();
      }
    } else if (prof.hairStyle === 'gehlee-kpop-buns') {
      // Sleek up-swept Odango Mini side silhouette: cleanly hugs back of skull & nape above ear/neck
      ctx.beginPath();
      ctx.moveTo(20.5, 33);
      ctx.bezierCurveTo(17, 15, 26.5, 4.5, 41.5, 4.5);
      ctx.bezierCurveTo(54.5, 4.5, 61, 14, 58.5, 23);
      ctx.quadraticCurveTo(53, 17, 46, 19);
      ctx.quadraticCurveTo(39, 16.5, 33.5, 25.5);
      ctx.quadraticCurveTo(28, 33.5, 20.5, 33);
      ctx.closePath();
      ctx.fillStyle = prof.hair;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = INK;
      ctx.stroke();
    } else {
      ctx.beginPath();
      if (prof.hairStyle === 'race-spiky-fade') {
        // Textured top spikes + faded temple undercut
        ctx.moveTo(21, 31);
        ctx.lineTo(19, 18);
        ctx.lineTo(25, 11);
        ctx.lineTo(31, 6);
        ctx.lineTo(37, 9);
        ctx.lineTo(43, 5);
        ctx.lineTo(50, 9);
        ctx.lineTo(57, 13);
        ctx.lineTo(59, 22);
        ctx.quadraticCurveTo(52, 17, 45, 20);
        ctx.quadraticCurveTo(38, 17, 32, 27);
        ctx.quadraticCurveTo(25, 32, 21, 31);
      } else if (prof.hairStyle === 'race-disappointed-hair') {
        // Smooth side-swept dark brown short hair matching Race Disappointed Fan sheet
        ctx.moveTo(20, 32.5);
        ctx.bezierCurveTo(16.5, 16, 25, 4.5, 41.5, 4.5);
        ctx.bezierCurveTo(54.5, 4.5, 61.5, 12.5, 60, 22);
        ctx.quadraticCurveTo(53.5, 16.5, 44.5, 18.5);
        ctx.quadraticCurveTo(37, 15.8, 31.5, 25.5);
        ctx.quadraticCurveTo(26, 33, 20, 32.5);
      } else if (
        prof.hairStyle === 'eugene-wolfcut' ||
        prof.hairStyle === 'eugene-dolphin-hood' ||
        prof.hairStyle === 'eugene-salmon-hood'
      ) {
        ctx.moveTo(19, 34);
        ctx.bezierCurveTo(16, 15, 26, 5, 41, 5);
        ctx.bezierCurveTo(54, 5, 61, 14, 59, 24);
        ctx.lineTo(52, 20);
        ctx.lineTo(47, 23);
        ctx.lineTo(42, 18);
        ctx.quadraticCurveTo(35, 21, 32, 29);
        ctx.quadraticCurveTo(25, 35, 19, 34);
      } else if (prof.hairStyle === 'primo-rizal-hair') {
        // Swept-back Rizal hair with playful front curl tip
        ctx.moveTo(20, 33);
        ctx.bezierCurveTo(16, 15, 26, 4.5, 41, 4.5);
        ctx.bezierCurveTo(54, 4.5, 61, 12, 60, 21);
        ctx.quadraticCurveTo(63, 19.5, 63.5, 17);
        ctx.quadraticCurveTo(59.5, 23.5, 52, 20);
        ctx.quadraticCurveTo(44, 15.5, 34, 24.5);
        ctx.quadraticCurveTo(27, 33, 20, 33);
      } else if (
        prof.hairStyle === 'nathan-papa-geng-geng' ||
        prof.hairStyle === 'nathan-lapu-lapu-hair' ||
        prof.hairStyle === 'primo-shaggy' ||
        prof.hairStyle === 'primo-presidente-hair' ||
        prof.hairStyle === 'allen-curtain' ||
        prof.hairStyle === 'anthony-part' ||
        prof.hairStyle === 'robbie-swept' ||
        prof.hairStyle === 'ethan-wavy-part' ||
        prof.hairStyle === 'calix-parted' ||
        prof.hairStyle === 'raheel-tousled' ||
        prof.hairStyle === 'andrei-buzz'
      ) {
        ctx.moveTo(20, 32);
        ctx.bezierCurveTo(16, 15, 26, 4.5, 41, 4.5);
        ctx.bezierCurveTo(54, 4.5, 61, 14, 59, 24);
        ctx.quadraticCurveTo(54, 17, 46, 19);
        ctx.quadraticCurveTo(40, 15, 33, 25);
        ctx.quadraticCurveTo(27, 32, 20, 32);
      } else if (prof.hairStyle === 'high-side-ponytail') {
        // Victoria replacement: long dark wavy hair draping smoothly + thick white headband
        ctx.beginPath();
        ctx.moveTo(19, 44);
        ctx.bezierCurveTo(15, 20, 25, 4, 41.5, 4);
        ctx.bezierCurveTo(55, 4, 61, 14, 59, 24);
        ctx.quadraticCurveTo(53, 17, 46, 19);
        ctx.quadraticCurveTo(40, 17, 38, 28);
        ctx.quadraticCurveTo(37, 38, 32, 46);
        ctx.quadraticCurveTo(25, 48, 19, 44);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else if (prof.hairStyle === 'gehlee-princess-tiara') {
        // Sculpted swept-back blonde updo crown + S-curve cheek curtain bang (side view)
        ctx.beginPath();
        ctx.moveTo(19, 31.5);
        ctx.bezierCurveTo(15.5, 16, 24.5, 4.5, 40.5, 4.5);
        ctx.bezierCurveTo(53.5, 4.5, 61.5, 13.5, 59.8, 25.5);
        ctx.quadraticCurveTo(54.5, 16, 48.5, 14.5);
        ctx.quadraticCurveTo(43.5, 13.5, 40, 17);
        ctx.quadraticCurveTo(35.5, 22, 31, 29.5);
        ctx.quadraticCurveTo(25.5, 32.5, 19, 31.5);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Sweeping diagonal strand lines converging back into low chignon bun
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#C9AD75';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(48, 8.5);
        ctx.quadraticCurveTo(36, 13, 21.5, 24.5);
        ctx.moveTo(46, 13.5);
        ctx.quadraticCurveTo(35, 18.5, 22.5, 29.2);
        ctx.stroke();
        ctx.strokeStyle = '#FFFDF0';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(27.5, 10.5);
        ctx.quadraticCurveTo(39, 5.5, 51, 10);
        ctx.stroke();
        ctx.restore();
        // Billowing S-curve front curtain bang framing temple & cheek
        ctx.beginPath();
        ctx.moveTo(50.5, 9.5);
        ctx.bezierCurveTo(56.5, 12.5, 61.2, 20.5, 59, 30.8);
        ctx.quadraticCurveTo(55.5, 27.5, 53.5, 22.2);
        ctx.quadraticCurveTo(51.5, 16.5, 46, 14.2);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.save();
        ctx.strokeStyle = '#FFFDF0';
        ctx.lineWidth = 1.15;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(51, 13.5);
        ctx.quadraticCurveTo(55.5, 18.5, 56.2, 24.2);
        ctx.stroke();
        ctx.restore();
      } else if (prof.hairStyle === 'gehlee-unicorn-hood') {
        // Fuller wavy dark brown hair draping cleanly inside Unicorn hood opening (side)
        ctx.beginPath();
        ctx.moveTo(22.5, 23);
        ctx.bezierCurveTo(18.5, 30, 19.5, 39, 23.5, 46);
        ctx.quadraticCurveTo(27.5, 45, 29.5, 39);
        ctx.quadraticCurveTo(29.5, 31, 31, 24);
        ctx.quadraticCurveTo(42, 17, 54.5, 22.5);
        ctx.quadraticCurveTo(48, 15.5, 35.5, 17.5);
        ctx.quadraticCurveTo(26, 18.5, 22.5, 23);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 1.85;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else if (prof.hairStyle === 'daniela-ponytail-glasses') {
        // Sleek swept-back hair sweeping diagonally toward front/left into pusod bun
        ctx.beginPath();
        ctx.moveTo(20, 29);
        ctx.bezierCurveTo(17, 14, 27, 4.5, 42, 4.5);
        ctx.bezierCurveTo(54, 4.5, 61, 13, 59.5, 22.5);
        ctx.quadraticCurveTo(52, 17, 43, 18);
        ctx.quadraticCurveTo(32, 19, 20, 29);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else if (prof.hairStyle === 'anthony-fairy-crown') {
        ctx.beginPath();
        ctx.moveTo(20, 32);
        ctx.bezierCurveTo(16, 15, 26, 4.5, 41, 4.5);
        ctx.bezierCurveTo(54, 4.5, 61, 14, 59, 24);
        ctx.quadraticCurveTo(54, 17, 46, 19);
        ctx.quadraticCurveTo(40, 15, 33, 25);
        ctx.quadraticCurveTo(27, 32, 20, 32);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else {
        ctx.moveTo(20, 32);
        ctx.bezierCurveTo(16, 15, 26, 4.5, 41, 4.5);
        ctx.bezierCurveTo(54, 4.5, 61, 14, 59, 23);
        ctx.quadraticCurveTo(53, 18, 46, 20);
        ctx.quadraticCurveTo(39, 17, 33, 26);
        ctx.quadraticCurveTo(26, 32, 20, 32);
      }
      ctx.closePath();
      ctx.fillStyle = prof.hair;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = INK;
      ctx.stroke();

      if (prof.hairStyle === 'race-spiky-fade') {
        roundRectPath(ctx, 22, 25, 11, 8, 3);
        ctx.fillStyle = '#574A43';
        ctx.fill();
      } else if (prof.hairStyle === 'race-disappointed-hair') {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#5E473B';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(27.5, 11.5);
        ctx.quadraticCurveTo(39, 6.2, 51, 9.8);
        ctx.moveTo(25.5, 16);
        ctx.quadraticCurveTo(37, 12, 47.5, 13.8);
        ctx.stroke();
        ctx.restore();
      } else if (prof.hairStyle === 'daniela-ponytail-glasses') {
        // Side-view swept-back sheen lines + loose front face-framing piece out
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#6A483B';
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.moveTo(49.5, 9);
        ctx.quadraticCurveTo(38, 8.8, 25.5, 18.2);
        ctx.moveTo(52, 13.8);
        ctx.quadraticCurveTo(40.5, 13.5, 29, 20.2);
        ctx.stroke();

        // Loose wavy front face-framing strand curling past temple/cheek
        ctx.fillStyle = prof.hair;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.moveTo(53.5, 17.2);
        ctx.bezierCurveTo(58.5, 20.5, 60.2, 29.8, 56.8, 38.2);
        ctx.quadraticCurveTo(54.8, 32.8, 54.5, 26.2);
        ctx.quadraticCurveTo(54, 21.5, 50.8, 18.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#6A483B';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(55.5, 20.5);
        ctx.quadraticCurveTo(57.2, 27.2, 56.2, 33.4);
        ctx.stroke();
        ctx.restore();
      }
    }

    if (prof.hairStyle === 'gehlee-kpop-buns') {
      // Near Odango Mini space bun + upward-brushed gather lines + tiny temple curl + X clips
      this.drawKpopSpaceBun(ctx, 41.5, 7, -1, prof.hair, 0.92);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#FFFDE8';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(31, 9.5);
      ctx.quadraticCurveTo(41, 7, 48, 14);
      ctx.stroke();
      // Upward-swept gather strokes from clean nape toward top bun
      ctx.strokeStyle = '#ECE0A8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(23.5, 29.5);
      ctx.quadraticCurveTo(28, 19.5, 37.5, 11.5);
      ctx.moveTo(27.5, 31);
      ctx.quadraticCurveTo(33, 21.5, 40.5, 12.5);
      ctx.stroke();
      // Subtle short temple curl
      ctx.beginPath();
      ctx.moveTo(45.5, 18.5);
      ctx.quadraticCurveTo(48, 22.5, 46, 26.5);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.strokeStyle = prof.hair;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
      // Layered pink + white X clips & sparkle on visible side
      this.drawKpopHairClips(ctx, 36.5, 11.5, 0.85, -0.14);
    }

    if (prof.hairStyle === 'blonde-ponytail') {
      ctx.fillStyle = '#E5CA8E';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(43, 15);
      ctx.quadraticCurveTo(51, 22, 48, 33);
      ctx.quadraticCurveTo(45, 28, 41, 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    if (prof.hairStyle === 'gehlee-princess-cap') {
      // Widened & lowered royal blue backwards snapback cap sitting flush over hair: visor extends LEFT
      ctx.beginPath();
      ctx.arc(40, 0.8, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = '#1D4ED8';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = INK;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(17.5, 22.2);
      ctx.bezierCurveTo(17.5, 4.8, 27.5, 0.5, 40.5, 0.5);
      ctx.bezierCurveTo(53.5, 0.5, 61.5, 6.2, 61.5, 22.2);
      ctx.lineTo(17.5, 22.2);
      ctx.closePath();
      ctx.fillStyle = '#1D4ED8';
      ctx.fill();
      ctx.lineWidth = 2.3;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // Snapback brim extending backward (-X) flush along lower rim
      ctx.beginPath();
      ctx.ellipse(14.8, 21.4, 10.5, 3.8, -0.14, 0, Math.PI * 2);
      ctx.fillStyle = '#2563EB';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Strap bar on forehead front
      roundRectPath(ctx, 48.5, 19.2, 11, 3.2, 1.5);
      ctx.fillStyle = '#1E3A8A';
      ctx.fill();
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }

    if (prof.hairStyle === 'gehlee-pink-ribbon') {
      // Crimson ribbon bow perched on top-side of Gehlee's hair (side view)
      ctx.save();
      ctx.translate(38, 9.5);
      ctx.rotate(-0.18);
      ctx.beginPath();
      ctx.moveTo(-1.5, 1);
      ctx.lineTo(-5.5, 10.5);
      ctx.lineTo(-1.5, 9);
      ctx.lineTo(0, 1);
      ctx.closePath();
      ctx.fillStyle = '#DC2626';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-5, -1, 5.8, 3.8, -0.2, 0, Math.PI * 2);
      ctx.fillStyle = '#E11D48';
      ctx.fill();
      ctx.lineWidth = 1.7;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(4.8, -1, 5.8, 3.8, 0.2, 0, Math.PI * 2);
      ctx.fillStyle = '#EF4444';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -0.5, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = '#B91C1C';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (prof.hairStyle === 'mikee-christmas-yoga') {
      // Santa hat drooping toward the back (-X) with pom-pom
      ctx.beginPath();
      ctx.moveTo(58, 19);
      ctx.bezierCurveTo(57, 4, 44, -3, 30, 0);
      ctx.bezierCurveTo(20, 3, 16, 14, 17, 23);
      ctx.lineTo(24, 21);
      ctx.quadraticCurveTo(28, 12, 37, 12);
      ctx.closePath();
      ctx.fillStyle = '#DC2626';
      ctx.fill();
      ctx.lineWidth = 2.3;
      ctx.strokeStyle = INK;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(19, 18);
      ctx.quadraticCurveTo(29, 14, 39, 16);
      ctx.quadraticCurveTo(49, 13, 59, 18);
      ctx.quadraticCurveTo(60, 22.5, 54, 22.5);
      ctx.quadraticCurveTo(44, 19.5, 34, 21);
      ctx.quadraticCurveTo(25, 19.5, 19, 22.5);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(16, 25.5, 4.6, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    if (prof.hairStyle === 'nathan-headband') {
      // Bright yellow sweatband wrapping from back of head to forehead
      ctx.beginPath();
      ctx.moveTo(20, 23);
      ctx.quadraticCurveTo(40, 17, 59, 23);
      ctx.lineTo(59, 16.5);
      ctx.quadraticCurveTo(40, 11, 20, 16.5);
      ctx.closePath();
      ctx.fillStyle = '#FACC15';
      ctx.fill();
      ctx.lineWidth = 2.1;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }

    if (prof.hairStyle === 'high-side-ponytail') {
      // Thick crisp white headband wrapping side crown
      ctx.beginPath();
      ctx.moveTo(26, 22);
      ctx.quadraticCurveTo(36, 9, 48, 8);
      ctx.lineTo(49, 14.5);
      ctx.quadraticCurveTo(38, 15.5, 30, 25.5);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
    } else if (prof.hairStyle === 'gehlee-princess-tiara') {
      ctx.save();
      ctx.translate(42.5, 8.8);
      ctx.rotate(0.14);
      this.drawGoldTiara(ctx, 0, 0, 0.88);
      ctx.restore();
    } else if (prof.hairStyle === 'gehlee-majorette-hat') {
      this.drawShakoHat(ctx, 40, 15, 'side');
    } else if (prof.hairStyle === 'anthony-fairy-crown') {
      this.drawFlowerCrown(ctx, 41, 11.5, 'side');
    } else if (prof.hairStyle === 'gehlee-unicorn-hood') {
      this.drawUnicornHood(ctx, 'side');
    } else if (prof.hairStyle === 'eugene-george-hood') {
      this.drawPigHood(ctx, 'side', true);
    } else if (prof.hairStyle === 'nicole-peppa-hood') {
      this.drawPigHood(ctx, 'side', false);
    } else if (prof.hairStyle === 'ethan-dino-hood') {
      this.drawDinoHood(ctx, 'side', '#3B82F6', '#BFDBFE');
    } else if (prof.hairStyle === 'calix-dino-hood') {
      this.drawDinoHood(ctx, 'side', '#4ADE80', '#FACC15');
    } else if (prof.hairStyle === 'eugene-dolphin-hood') {
      this.drawDolphinHood(ctx, 'side');
    } else if (prof.hairStyle === 'eugene-salmon-hood') {
      this.drawSalmonHood(ctx, 'side');
    } else if (prof.hairStyle === 'andrei-godzilla-hood') {
      this.drawGodzillaHood(ctx, 'side');
    } else if (prof.hairStyle === 'lans-uchiha-hyuga-hair') {
      // Side profile Konoha headband: back dangling cloth tails + horizontal dark band + curved silver forehead plate
      ctx.beginPath();
      ctx.moveTo(21, 19.5);
      ctx.quadraticCurveTo(13, 15.8, 8.8, 16.5);
      ctx.quadraticCurveTo(12.2, 21, 20.5, 22);
      ctx.closePath();
      ctx.fillStyle = '#2D323B';
      ctx.fill();
      ctx.lineWidth = 1.65;
      ctx.strokeStyle = '#181A20';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(21, 21.5);
      ctx.quadraticCurveTo(13, 25.5, 11.2, 30.8);
      ctx.quadraticCurveTo(17.5, 29.5, 22.8, 22.8);
      ctx.closePath();
      ctx.fillStyle = '#252A33';
      ctx.fill();
      ctx.lineWidth = 1.65;
      ctx.strokeStyle = '#181A20';
      ctx.stroke();

      // Back cloth knot
      ctx.beginPath();
      ctx.arc(21.4, 20.8, 2.7, 0, Math.PI * 2);
      ctx.fillStyle = '#2D323B';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#181A20';
      ctx.stroke();

      // Dark charcoal cloth headband wrapping around side crown
      ctx.beginPath();
      ctx.moveTo(21.2, 22.4);
      ctx.quadraticCurveTo(40, 17.8, 59.6, 20.6);
      ctx.lineTo(58.8, 14.1);
      ctx.quadraticCurveTo(39.5, 11.6, 21.2, 16.8);
      ctx.closePath();
      ctx.fillStyle = '#2D323B';
      ctx.fill();
      ctx.lineWidth = 1.9;
      ctx.strokeStyle = '#181A20';
      ctx.stroke();

      // Brushed silver metal forehead plate on front brow
      ctx.beginPath();
      ctx.moveTo(50.2, 19.6);
      ctx.quadraticCurveTo(55.4, 19.4, 59.6, 20.5);
      ctx.lineTo(58.9, 14.2);
      ctx.quadraticCurveTo(54.8, 13.2, 50.2, 13.5);
      ctx.closePath();
      ctx.fillStyle = '#CBD5E1';
      ctx.fill();
      ctx.lineWidth = 1.45;
      ctx.strokeStyle = '#181A20';
      ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(52.4, 15.2, 0.75, 0, Math.PI * 2);
      ctx.arc(52.4, 18.1, 0.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(58.4, 17.2);
      ctx.quadraticCurveTo(55.4, 15.2, 56.6, 17.4);
      ctx.stroke();
    } else if (prof.hairStyle === 'nathan-lapu-lapu-hair') {
      // Side crimson putong headband wrapped diagonally + knotted back ribbon tails
      ctx.beginPath();
      ctx.moveTo(21, 19.5);
      ctx.lineTo(11, 25);
      ctx.lineTo(14.5, 28.5);
      ctx.lineTo(22.5, 21.8);
      ctx.closePath();
      ctx.fillStyle = '#B91C1C';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = INK;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(20, 22);
      ctx.lineTo(12, 31.5);
      ctx.lineTo(17.5, 31.8);
      ctx.lineTo(23.2, 22.8);
      ctx.closePath();
      ctx.fillStyle = '#DC2626';
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(20.5, 22.5);
      ctx.quadraticCurveTo(40, 17, 60, 20);
      ctx.lineTo(59.8, 14);
      ctx.quadraticCurveTo(40, 11.2, 20.5, 17);
      ctx.closePath();
      ctx.fillStyle = '#DC2626';
      ctx.fill();
      ctx.lineWidth = 2.05;
      ctx.strokeStyle = INK;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(20.8, 20, 3.1, 0, Math.PI * 2);
      ctx.fillStyle = '#991B1B';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (prof.hairStyle === 'victoria-josephine-hair') {
      // White sampaguita flower cluster & ivory ribbon clip at back of half-up crown (flips naturally for left/right!)
      this.drawSampaguitaHairClip(ctx, 23.2, 16.8, 0.9, -0.35);
    }

    // Side Earrings (rendered neatly after hair so jewelry gleams cleanly)
    if (prof.outfitStyle === 'gehlee-princess') {
      ctx.fillStyle = '#F6DE99';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.arc(34.2, 34.4, 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#C8102E';
      ctx.strokeStyle = '#F6DE99';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(34.2, 35.6);
      ctx.quadraticCurveTo(36.7, 38.8, 34.2, 42);
      ctx.quadraticCurveTo(31.7, 38.8, 34.2, 35.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FCA5A5';
      ctx.beginPath();
      ctx.arc(33.6, 37.9, 0.55, 0, Math.PI * 2);
      ctx.fill();
    } else if (prof.outfitStyle === 'daniela-we-dont-want-it' || prof.outfitStyle === 'nathan-lapu-lapu') {
      ctx.strokeStyle = '#F5C451';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.arc(34.5, 36.2, 3.2, 0, Math.PI * 2);
      ctx.stroke();
    } else if (prof.outfitStyle === 'gehlee-ball-night') {
      // Silver stud + glossy pearl teardrop earring
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(34, 34.4, 1.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(34, 38.2, 2.1, 2.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.arc(33.4, 37.3, 0.7, 0, Math.PI * 2);
      ctx.fill();
    } else if (prof.outfitStyle === 'shirt-tie') {
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(34, 35, 3.6, 0, Math.PI * 2);
      ctx.stroke();
    } else if (
      prof.outfitStyle === 'pink-dress' ||
      prof.outfitStyle === 'gold-coord' ||
      prof.outfitStyle === 'tee-khaki'
    ) {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(34, 36.5, 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (prof.hairStyle === 'race-spiky-fade') {
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(34.5, 35.8, 2.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Side Facial Expressions (front edge x=45..54)
    if (isEmbracing) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(49.5, 29.5, 3.4, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();

      ctx.fillStyle = 'rgba(232, 54, 99, 0.56)';
      ctx.beginPath();
      ctx.ellipse(47, 34, 3.8, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(52, 35);
      ctx.quadraticCurveTo(47.5, 39.2, 44.5, 35.2);
      ctx.stroke();
    } else if (hm.isSleeping || hm.inBed) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.arc(49.5, 29.5, 3.2, 0.15, Math.PI - 0.15);
      ctx.stroke();

      ctx.fillStyle = 'rgba(232, 54, 99, 0.28)';
      ctx.beginPath();
      ctx.ellipse(47, 33.8, 3.3, 2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(50.5, 35.8, 2.1, 2.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#BE123C';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else if (hm.hugged && hm.isBothered) {
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(49.5, 30, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(50.3, 29, 1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = prof.skin;
      ctx.fillRect(45.5, 25.5, 8.5, 3.2);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(45.5, 28.6);
      ctx.lineTo(53.5, 28.1);
      ctx.stroke();

      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(54, 23.6);
      ctx.lineTo(45.5, 25.8);
      ctx.stroke();

      ctx.fillStyle = 'rgba(232, 54, 99, 0.28)';
      ctx.beginPath();
      ctx.ellipse(47, 34, 3.4, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(45.5, 37.2);
      ctx.quadraticCurveTo(49, 33.4, 52.5, 37);
      ctx.stroke();

      // Anime anger vein on temple
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(42, 18.5);
      ctx.quadraticCurveTo(44, 20.5, 42, 22.5);
      ctx.moveTo(47, 18.5);
      ctx.quadraticCurveTo(45, 20.5, 47, 22.5);
      ctx.stroke();
    } else if (hm.hugged) {
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(49.5, 29, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(50.5, 27.6, 1.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(45, 23.5);
      ctx.quadraticCurveTo(49.5, 21.8, 53.8, 23.5);
      ctx.stroke();

      ctx.fillStyle = 'rgba(232, 54, 99, 0.44)';
      ctx.beginPath();
      ctx.ellipse(47, 34, 3.8, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(52, 35.2);
      ctx.quadraticCurveTo(48, hm.hadBeenBothered ? 39.2 : 37.8, 45, 35.2);
      ctx.stroke();

      if (hm.hadBeenBothered) {
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.moveTo(41, 19);
        ctx.quadraticCurveTo(44, 24, 41, 26);
        ctx.quadraticCurveTo(38, 24, 41, 19);
        ctx.fill();
      }
    } else if (hm.isScared) {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(49.5, 28.5, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(50.6, 28.5, 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#BE123C';
      ctx.beginPath();
      ctx.ellipse(50.5, 35.5, 2.8, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(41, 19);
      ctx.quadraticCurveTo(44.5, 25, 41, 27);
      ctx.quadraticCurveTo(37.5, 25, 41, 19);
      ctx.fill();
    } else if (prof.outfitStyle === 'race-disappointed') {
      // Side profile disappointed fan meme face: furrowed brow, heavy-lidded eye & frown
      ctx.fillStyle = 'rgba(232, 121, 106, 0.38)';
      ctx.beginPath();
      ctx.ellipse(47, 33.8, 3.4, 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineCap = 'round';
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(54.2, 26.2);
      ctx.lineTo(45.5, 24.4);
      ctx.stroke();
      ctx.fillStyle = '#1E1B18';
      ctx.beginPath();
      ctx.arc(49.5, 29.8, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(50.3, 28.9, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = prof.skin;
      ctx.fillRect(45.5, 26.2, 8.2, 2.3);
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(45.6, 28.5);
      ctx.lineTo(53.4, 28.9);
      ctx.stroke();
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(45.5, 36.8);
      ctx.quadraticCurveTo(49.2, 33.8, 52.8, 36.6);
      ctx.stroke();
    } else if (prof.outfitStyle === 'lans-uchiha-hyuga') {
      // Side profile Dojutsu: Left-facing shows crimson Sharingan, Right-facing shows pale lavender-pearl Byakugan!
      if (hm.direction === 'left') {
        ctx.beginPath();
        ctx.arc(49.5, 29.2, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(49.5, 29.2, 2.15, 0, Math.PI * 2);
        ctx.lineWidth = 0.65;
        ctx.strokeStyle = '#1F120E';
        ctx.stroke();
        ctx.fillStyle = '#180D0B';
        ctx.beginPath();
        ctx.arc(49.5, 29.2, 1.05, 0, Math.PI * 2);
        ctx.arc(49.5, 27.1, 0.6, 0, Math.PI * 2);
        ctx.arc(47.7, 30.3, 0.6, 0, Math.PI * 2);
        ctx.arc(51.3, 30.3, 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(50.6, 27.9, 0.95, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(49.5, 29.2, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = '#EDE9F7';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(49.5, 29.2, 2.3, 0, Math.PI * 2);
        ctx.lineWidth = 0.95;
        ctx.strokeStyle = '#A79BC6';
        ctx.stroke();
        ctx.fillStyle = '#F8F7FC';
        ctx.beginPath();
        ctx.arc(49.5, 29.2, 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(50.6, 27.9, 1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = INK;
      ctx.lineCap = 'round';
      ctx.lineWidth = 1.85;
      ctx.beginPath();
      ctx.moveTo(45.2, 26.8);
      ctx.quadraticCurveTo(49.5, 24.4, 53.8, 26.8);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 118, 128, 0.42)';
      ctx.beginPath();
      ctx.ellipse(47, 33.8, 3.5, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(52, 35.2);
      ctx.quadraticCurveTo(48, 37.5, 45.2, 35.2);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(49.5, 29, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(50.5, 27.6, 1.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(45, 23.5);
      ctx.quadraticCurveTo(49.5, 21.8, 53.8, 23.5);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 118, 128, 0.42)';
      ctx.beginPath();
      ctx.ellipse(47, 33.8, 3.5, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(52, 35.2);
      ctx.quadraticCurveTo(48, 37.5, 45.2, 35.2);
      ctx.stroke();
    }

    if (
      (prof.id === 'primo' ||
        prof.hairStyle === 'primo-shaggy' ||
        prof.hairStyle === 'primo-rizal-hair' ||
        prof.hairStyle === 'primo-presidente-hair') &&
      !hm.isSleeping &&
      !hm.inBed &&
      !hm.isScared
    ) {
      // Sleek thin Primo side mustache across ALL Primo looks (idle + embracing)
      ctx.save();
      ctx.strokeStyle = '#231814';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(45.8, 33.2);
      ctx.quadraticCurveTo(49.5, 31.8, 53.2, 33.1);
      ctx.stroke();
      ctx.restore();
    }

    if (
      prof.outfitStyle === 'race-glasses-coffee' ||
      prof.hairStyle === 'daniela-ponytail-glasses'
    ) {
      // Side profile dark-rimmed eyeglasses + temple arm
      ctx.save();
      ctx.fillStyle = 'rgba(224, 242, 254, 0.3)';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1.9;
      roundRectPath(ctx, 46.5, 24.2, 11.2, 9.2, 2.8);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(34, 28.5);
      ctx.lineTo(46.5, 28.5);
      ctx.stroke();
      ctx.restore();
    } else if (prof.hairStyle === 'lorelaine-sleepy') {
      // Side profile black eye sleep mask + elastic strap around head
      ctx.save();
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(21, 28.2);
      ctx.lineTo(49, 28.2);
      ctx.stroke();
      roundRectPath(ctx, 45.5, 24, 13.5, 9, 4);
      ctx.fillStyle = '#18181B';
      ctx.fill();
      ctx.lineWidth = 1.7;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawGoldTiara(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    scale = 1,
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    // Delicate openwork filigree champagne-gold princess tiara matching 4-way sprite sheet
    ctx.beginPath();
    ctx.moveTo(-15.6, 5.2);
    ctx.quadraticCurveTo(-13.8, -0.6, -10.5, 0.6);
    ctx.quadraticCurveTo(-9, -4, -6.2, -1.8);
    ctx.quadraticCurveTo(-4.6, -6.8, -2.2, -3.8);
    ctx.quadraticCurveTo(0, -12, 2.2, -3.8);
    ctx.quadraticCurveTo(4.6, -6.8, 6.2, -1.8);
    ctx.quadraticCurveTo(9, -4, 10.5, 0.6);
    ctx.quadraticCurveTo(13.8, -0.6, 15.6, 5.2);
    ctx.quadraticCurveTo(7.5, 2.6, 0, 3.2);
    ctx.quadraticCurveTo(-7.5, 2.6, -15.6, 5.2);
    ctx.closePath();
    ctx.fillStyle = '#F6DE99';
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = '#5A4223';
    ctx.stroke();
    // Delicate filigree arch
    ctx.strokeStyle = '#FFFDF0';
    ctx.lineWidth = 1.15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13.4, 3.4);
    ctx.quadraticCurveTo(-10.4, 0.8, -7.4, 1.9);
    ctx.quadraticCurveTo(-4.6, -1, 0, 1);
    ctx.quadraticCurveTo(4.6, -1, 7.4, 1.9);
    ctx.quadraticCurveTo(10.4, 0.8, 13.4, 3.4);
    ctx.stroke();
    // Openwork filigree side loops
    for (const sx of [-5.4, 5.4] as const) {
      ctx.fillStyle = '#F3E3B3';
      ctx.strokeStyle = '#5A4223';
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.arc(sx, 0.2, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Center ruby jewel
    ctx.fillStyle = '#C8102E';
    ctx.strokeStyle = '#FFFDF0';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(0, -4.2, 1.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Pearl tips on peaks
    ctx.fillStyle = '#FFFDF0';
    ctx.strokeStyle = '#5A4223';
    ctx.lineWidth = 0.45;
    for (const [px, py, r] of [
      [-10.5, 0.2, 0.85],
      [-6.1, -2.2, 0.95],
      [0, -11.5, 1.3],
      [6.1, -2.2, 0.95],
      [10.5, 0.2, 0.85],
    ] as const) {
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawGinghamSaya(
    ctx: CanvasRenderingContext2D,
    tracePath: () => void,
    pleatXs: number[],
    topY: number,
    botY: number,
  ): void {
    tracePath();
    ctx.fillStyle = '#F8F0E2';
    ctx.fill();

    ctx.save();
    tracePath();
    ctx.clip();

    // Checkered crimson red & cream gingham grid
    ctx.fillStyle = 'rgba(184, 57, 59, 0.44)';
    for (let x = 8; x <= 74; x += 9) {
      ctx.fillRect(x, 60, 4.5, 34);
    }
    for (let y = 60.5; y <= 93; y += 9) {
      ctx.fillRect(8, y, 66, 4.5);
    }
    ctx.fillStyle = '#B8393B';
    for (let x = 8; x <= 74; x += 9) {
      for (let y = 60.5; y <= 93; y += 9) {
        ctx.fillRect(x, y, 4.5, 4.5);
      }
    }

    // Soft skirt drape pleats & waist shadow
    ctx.fillStyle = 'rgba(127, 29, 29, 0.16)';
    ctx.fillRect(8, 61, 66, 3.2);
    ctx.strokeStyle = 'rgba(105, 22, 24, 0.28)';
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const px of pleatXs) {
      ctx.moveTo(px, topY);
      ctx.lineTo(px + (px - 40) * 0.22, botY);
    }
    ctx.stroke();

    // Subtle cream petticoat/hem lining shimmer along bottom edge
    ctx.strokeStyle = 'rgba(255, 249, 236, 0.52)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(10, botY + 0.4);
    ctx.lineTo(70, botY + 0.4);
    ctx.stroke();

    ctx.restore();

    tracePath();
    ctx.lineWidth = 2.25;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  private drawSampaguitaHairClip(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    scale = 1,
    rot = 0,
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.scale(scale, scale);

    // Ivory ribbon tails trailing delicately from hair clip
    ctx.fillStyle = '#FFFDF6';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-1, 1.5);
    ctx.lineTo(-4.8, 10.2);
    ctx.lineTo(-1, 8.6);
    ctx.lineTo(0.2, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(1, 1.5);
    ctx.lineTo(5.2, 10);
    ctx.lineTo(1.5, 8.8);
    ctx.lineTo(-0.2, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Small green sampaguita leaves flanking blossom cluster
    ctx.fillStyle = '#4ADE80';
    ctx.strokeStyle = '#166534';
    ctx.lineWidth = 0.85;
    for (const [lx, ly, lr] of [[-4.8, -1.5, -0.5], [4.6, 1.8, 0.6]] as const) {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(lr);
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.2, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Main 5-petal crisp white sampaguita blossom
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.05;
    for (let p = 0; p < 5; p++) {
      const a = -Math.PI / 2 + (p * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 2.4, Math.sin(a) * 2.4, 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.arc(0, 0, 1.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Secondary smaller accent sampaguita bud tucked beside
    ctx.save();
    ctx.translate(-3.4, 2.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.85;
    for (let p = 0; p < 5; p++) {
      const a = -Math.PI / 2 + (p * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 1.35, Math.sin(a) * 1.35, 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, 0, 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  private drawAbanikoFan(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    rot = 0,
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    // Folded/semi-fanned cream pleated abaniko hand fan w/ bamboo handle guards
    ctx.beginPath();
    ctx.moveTo(0, 1);
    ctx.lineTo(-6.2, -11.5);
    ctx.quadraticCurveTo(0, -14.2, 6.2, -11.5);
    ctx.closePath();
    ctx.fillStyle = '#F7EEDB';
    ctx.fill();
    ctx.lineWidth = 1.45;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Bamboo outer rib sticks & pleated lines
    ctx.strokeStyle = '#C7B693';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-3.2, -12.1);
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -12.8);
    ctx.moveTo(0, 0);
    ctx.lineTo(3.2, -12.1);
    ctx.stroke();

    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.85;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(-6.2, -11.4);
    ctx.moveTo(0, 2);
    ctx.lineTo(6.2, -11.4);
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.arc(0, 1.4, 1.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  private drawShakoHat(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    view: 'front' | 'side' | 'back',
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    // Tall royal blue cylinder shako body matching 4-way sheet
    ctx.beginPath();
    ctx.moveTo(-15.6, 3);
    ctx.lineTo(-18.8, -16.8);
    ctx.quadraticCurveTo(0, -20.5, 18.8, -16.8);
    ctx.lineTo(15.6, 3);
    ctx.closePath();
    ctx.fillStyle = '#1D4ED8';
    ctx.fill();
    ctx.lineWidth = 2.1;
    ctx.strokeStyle = '#1E293B';
    ctx.stroke();
    // Glittering silver-white top rim band
    ctx.beginPath();
    ctx.moveTo(-18.6, -16);
    ctx.quadraticCurveTo(0, -19.5, 18.6, -16);
    ctx.lineTo(18.1, -12.6);
    ctx.quadraticCurveTo(0, -16, -18.1, -12.6);
    ctx.closePath();
    ctx.fillStyle = '#E2E8F0';
    ctx.fill();
    ctx.lineWidth = 1.15;
    ctx.strokeStyle = '#475569';
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-12, -16);
    ctx.lineTo(-10.8, -14.8);
    ctx.moveTo(-4, -17.2);
    ctx.lineTo(-2.8, -15.8);
    ctx.moveTo(5, -16.9);
    ctx.lineTo(6.2, -15.5);
    ctx.moveTo(12.4, -15.5);
    ctx.lineTo(13.4, -14.4);
    ctx.stroke();
    // Silver glitter bottom band on back view, braided chin-strap band + side buttons on front/side
    if (view === 'back') {
      ctx.beginPath();
      ctx.moveTo(-15.8, -0.5);
      ctx.quadraticCurveTo(0, 2.2, 15.8, -0.5);
      ctx.lineTo(15.6, 2.8);
      ctx.quadraticCurveTo(0, 5.2, -15.6, 2.8);
      ctx.closePath();
      ctx.fillStyle = '#E2E8F0';
      ctx.fill();
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = '#475569';
      ctx.stroke();
    } else {
      // Curved dark blue visor brim
      ctx.beginPath();
      if (view === 'side') {
        ctx.moveTo(-4, 2.8);
        ctx.quadraticCurveTo(10, 6.8, 22, 3);
        ctx.quadraticCurveTo(10, 1.2, -4, 2.8);
      } else {
        ctx.moveTo(-15.4, 2.6);
        ctx.quadraticCurveTo(0, 6.8, 15.4, 2.6);
        ctx.quadraticCurveTo(0, 0.8, -15.4, 2.6);
      }
      ctx.closePath();
      ctx.fillStyle = '#1E3A8A';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = '#1E293B';
      ctx.stroke();
      // Braided silver chin-strap trim
      ctx.strokeStyle = '#F1F5F9';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      if (view === 'side') {
        ctx.moveTo(-15.4, 0.8);
        ctx.quadraticCurveTo(1, 3.6, 15.2, 1.2);
      } else {
        ctx.moveTo(-15.6, 1);
        ctx.quadraticCurveTo(0, 3.6, 15.6, 1);
      }
      ctx.stroke();
      ctx.setLineDash([2.2, 1.8]);
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
      // Anchor silver buttons
      ctx.fillStyle = '#E2E8F0';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 0.75;
      for (const bx of view === 'side' ? [-14.8] : [-15.4, 15.4]) {
        ctx.beginPath();
        ctx.arc(bx, 0.8, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Silver glitter 5-point star badge with dark navy inner star
      const sx = view === 'side' ? 10.2 : 0;
      const sy = -6.2;
      const outerScale = view === 'side' ? 0.85 : 1;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        const ia = a + Math.PI / 5;
        const ox = sx + Math.cos(a) * 7.4 * outerScale;
        const oy = sy + Math.sin(a) * 7.4;
        const ix = sx + Math.cos(ia) * 3.1 * outerScale;
        const iy = sy + Math.sin(ia) * 3.1;
        if (i === 0) ctx.moveTo(ox, oy);
        else ctx.lineTo(ox, oy);
        ctx.lineTo(ix, iy);
      }
      ctx.closePath();
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = '#1E293B';
      ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        const ia = a + Math.PI / 5;
        const ox = sx + Math.cos(a) * 4.6 * outerScale;
        const oy = sy + Math.sin(a) * 4.6;
        const ix = sx + Math.cos(ia) * 2 * outerScale;
        const iy = sy + Math.sin(ia) * 2;
        if (i === 0) ctx.moveTo(ox, oy);
        else ctx.lineTo(ox, oy);
        ctx.lineTo(ix, iy);
      }
      ctx.closePath();
      ctx.fillStyle = '#475569';
      ctx.fill();
    }
    ctx.restore();
  }

  private drawFlowerCrown(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    view: 'front' | 'side' | 'back',
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    // Lush green vine band
    ctx.strokeStyle = '#22C55E';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 10.5, 18, Math.PI * 1.13, Math.PI * 1.87);
    ctx.stroke();
    // Green leaves tucked along the wreath
    const leaves =
      view === 'side'
        ? [[-12, 1.5, -0.5], [-4.5, -3.5, -0.25], [4.5, -4, 0.25], [11.5, 0, 0.55]]
        : [[-16.5, 2, -0.6], [-10, -3.2, -0.35], [0, -5.8, 0], [10, -3.2, 0.35], [16.5, 2, 0.6]];
    for (const [lx, ly, rot] of leaves) {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.8, 1.6, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#4ADE80';
      ctx.fill();
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = '#166534';
      ctx.stroke();
      ctx.restore();
    }
    // Alternating lavender & soft pink 5-petal daisy blossoms with yellow centers
    const pts: Array<[number, number, string]> =
      view === 'side'
        ? [
            [-11.5, 1.5, '#F9A8D4'],
            [-6.2, -2, '#C084FC'],
            [-0.5, -3.5, '#F472B6'],
            [5.5, -2.5, '#DDD6FE'],
            [11, 0.5, '#F9A8D4'],
          ]
        : [
            [-14.5, 2.8, '#F9A8D4'],
            [-9.8, -1, '#C084FC'],
            [-5, -3.2, '#F472B6'],
            [0, -4, '#DDD6FE'],
            [5, -3.2, '#F9A8D4'],
            [9.8, -1, '#A78BFA'],
            [14.5, 2.8, '#F472B6'],
          ];
    for (const [fx, fy, col] of pts) {
      ctx.save();
      ctx.translate(fx, fy);
      ctx.fillStyle = col;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.55;
      for (let p = 0; p < 5; p++) {
        const a = -Math.PI / 2 + (p * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 2.1, Math.sin(a) * 2.1, 1.75, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#FDE047';
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 0.4;
      ctx.beginPath();
      ctx.arc(0, 0, 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  private drawUnicornHood(
    ctx: CanvasRenderingContext2D,
    view: 'front' | 'side' | 'back',
  ): void {
    ctx.save();
    if (view === 'back') {
      // Rich layered wavy dark-brown back hair draping below the plush hood
      ctx.beginPath();
      ctx.moveTo(18.5, 22);
      ctx.bezierCurveTo(15.2, 29.5, 15.6, 39.5, 19.8, 46.8);
      ctx.quadraticCurveTo(22.2, 50.8, 26.8, 48.2);
      ctx.quadraticCurveTo(29.8, 52.6, 34.4, 50.4);
      ctx.quadraticCurveTo(40, 53.2, 45.6, 50.4);
      ctx.quadraticCurveTo(50.2, 52.6, 53.2, 48.2);
      ctx.quadraticCurveTo(57.8, 50.8, 60.2, 46.8);
      ctx.bezierCurveTo(64.4, 39.5, 64.8, 29.5, 61.5, 22);
      ctx.closePath();
      ctx.fillStyle = '#4A3123';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // Subtle deeper-brown lower shading across wavy locks
      ctx.save();
      ctx.clip();
      ctx.fillStyle = 'rgba(42, 24, 15, 0.34)';
      ctx.beginPath();
      ctx.moveTo(14, 38.5);
      ctx.quadraticCurveTo(27, 42.5, 40, 41);
      ctx.quadraticCurveTo(53, 42.5, 66, 38.5);
      ctx.lineTo(66, 56);
      ctx.lineTo(14, 56);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Flowing wavy strand highlights & depth grooves
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#6E4B37';
      ctx.lineWidth = 1.65;
      const highlightPaths: Array<[number, number, number, number, number, number, number, number]> = [
        [22.5, 26, 19.5, 33, 21.8, 40, 24.5, 45.2],
        [28.5, 26.5, 25.8, 34, 28.4, 41, 31.2, 47.4],
        [51.5, 26.5, 54.2, 34, 51.6, 41, 48.8, 47.4],
        [57.5, 26, 60.5, 33, 58.2, 40, 55.5, 45.2],
      ];
      for (const p of highlightPaths) {
        ctx.beginPath();
        ctx.moveTo(p[0], p[1]);
        ctx.bezierCurveTo(p[2], p[3], p[4], p[5], p[6], p[7]);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(35, 20, 12, 0.6)';
      ctx.lineWidth = 1.2;
      const groovePaths: Array<[number, number, number, number, number, number, number, number]> = [
        [25.6, 26, 23.4, 34, 25.2, 41.5, 27.6, 47.8],
        [32.4, 26.5, 30.8, 34.5, 32.2, 42, 34.2, 49],
        [47.6, 26.5, 49.2, 34.5, 47.8, 42, 45.8, 49],
        [54.4, 26, 56.6, 34, 54.8, 41.5, 52.4, 47.8],
      ];
      for (const p of groovePaths) {
        ctx.beginPath();
        ctx.moveTo(p[0], p[1]);
        ctx.bezierCurveTo(p[2], p[3], p[4], p[5], p[6], p[7]);
        ctx.stroke();
      }
      // Soft glossy sheen band across mid-crown hair
      ctx.strokeStyle = 'rgba(155, 114, 86, 0.42)';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(21.5, 31.2);
      ctx.quadraticCurveTo(28, 33.4, 33.5, 32);
      ctx.moveTo(46.5, 32);
      ctx.quadraticCurveTo(52, 33.4, 58.5, 31.2);
      ctx.stroke();
      ctx.restore();

      // Fuller plush white hood cap covering upper back head neatly (no harsh gap)
      ctx.beginPath();
      ctx.arc(40, 26.5, 23.2, Math.PI * 0.99, Math.PI * 2.01);
      ctx.quadraticCurveTo(53.5, 28.8, 40, 29.2);
      ctx.quadraticCurveTo(26.5, 28.8, 16.8, 26.5);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // Subtle lavender plush seam tucked cleanly INSIDE the white hood fabric
      ctx.save();
      ctx.setLineDash([2.2, 1.8]);
      ctx.strokeStyle = '#E9D5FF';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(20.5, 23.4);
      ctx.quadraticCurveTo(40, 25.8, 59.5, 23.4);
      ctx.stroke();
      ctx.restore();
    } else {
      // Outer white plush hood rim around head + lavender stitch arc
      ctx.beginPath();
      ctx.arc(40, 27, 23, Math.PI * 0.94, Math.PI * 2.06);
      ctx.quadraticCurveTo(56.5, 17.5, 40, 17.5);
      ctx.quadraticCurveTo(23.5, 17.5, 17, 27);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = INK;
      ctx.stroke();

      ctx.save();
      ctx.setLineDash([2.4, 1.8]);
      ctx.strokeStyle = '#E9D5FF';
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(19.5, 24.5);
      ctx.quadraticCurveTo(40, 16.8, 60.5, 24.5);
      ctx.stroke();
      ctx.restore();
    }

    // Plush unicorn ears w/ soft pink inner ears
    const earXs = view === 'side' ? [34.5] : [24.5, 55.5];
    for (const ex of earXs) {
      ctx.beginPath();
      ctx.moveTo(ex - 5, 11.8);
      ctx.lineTo(ex + (ex < 40 ? -4.8 : 4.8), -1.8);
      ctx.lineTo(ex + 5.2, 9.8);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 1.9;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = '#FBCFE8';
      ctx.beginPath();
      ctx.moveTo(ex - 2.6, 10);
      ctx.lineTo(ex + (ex < 40 ? -2.4 : 2.4), 2);
      ctx.lineTo(ex + 2.6, 9);
      ctx.closePath();
      ctx.fill();
    }

    // Thick sculpted pastel rainbow mane waves (back cascading tail or front/side fringe)
    if (view === 'back') {
      const maneRibbons: Array<{ col: string; pts: [number, number, number, number, number, number, number, number] }> = [
        { col: '#F9A8D4', pts: [40, 8, 30, 12, 33, 22, 38, 28] },
        { col: '#FDE047', pts: [41, 9, 49, 13, 47, 23, 41, 29] },
        { col: '#A7F3D0', pts: [38, 17, 29, 24, 34, 34, 40, 38] },
        { col: '#93C5FD', pts: [42, 18, 50, 25, 45, 35, 40, 40] },
        { col: '#C4B5FD', pts: [39, 25, 34, 32, 36, 40, 41, 44] },
      ];
      for (const m of maneRibbons) {
        ctx.beginPath();
        ctx.moveTo(m.pts[0], m.pts[1]);
        ctx.bezierCurveTo(m.pts[2], m.pts[3], m.pts[4], m.pts[5], m.pts[6], m.pts[7]);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 7.2;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.strokeStyle = m.col;
        ctx.lineWidth = 4.6;
        ctx.stroke();
      }
    } else {
      const hx = view === 'side' ? 49 : 40;
      const tuftColors = ['#C4B5FD', '#F472B6', '#FDE047', '#6EE7B7', '#67E8F9'];
      if (view === 'side') {
        // Wavy rainbow mane flowing backward from horn base along crown
        const sideRibbons = ['#F9A8D4', '#FDE047', '#6EE7B7', '#93C5FD', '#C4B5FD'];
        sideRibbons.forEach((col, i) => {
          ctx.beginPath();
          ctx.moveTo(46 - i * 4.5, 9.5 + i * 1.1);
          ctx.quadraticCurveTo(36 - i * 4.8, 11.5 + i * 2, 30 - i * 3.8, 16 + i * 2.5);
          ctx.strokeStyle = INK;
          ctx.lineWidth = 5.2;
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.strokeStyle = col;
          ctx.lineWidth = 3.2;
          ctx.stroke();
        });
      }
      tuftColors.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        const oy = Math.abs(i - 2) * 0.9;
        ctx.arc(hx - 8.5 + i * 4.25, 11.5 + oy, 3.2 + (i === 2 ? 0.35 : 0), 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 1.15;
        ctx.strokeStyle = INK;
        ctx.stroke();
      });
    }

    // Metallic spiral gold horn w/ amber bands & tiny shine
    const hx = view === 'side' ? 51 : 40;
    ctx.beginPath();
    ctx.moveTo(hx - 4.6, 11.5);
    ctx.lineTo(hx + (view === 'side' ? 5.5 : 0), -8);
    ctx.lineTo(hx + 4.6, 11.5);
    ctx.closePath();
    ctx.fillStyle = '#FACC15';
    ctx.fill();
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(hx - 3.2, 6.8);
    ctx.lineTo(hx + 3.2, 4.9);
    ctx.moveTo(hx - 2.1, 1.8);
    ctx.lineTo(hx + 2.1, 0.4);
    ctx.stroke();
    ctx.strokeStyle = '#FEF9C3';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(hx - 1.2, 5.5);
    ctx.lineTo(hx - 0.1, -3.5);
    ctx.stroke();

    // Sleepy lashed hood eyes, pink blush dots & raised plush muzzle puff w/ pink nostrils
    if (view !== 'back') {
      const sx = view === 'side' ? 53.5 : 40;
      ctx.beginPath();
      ctx.ellipse(sx, 18.2, view === 'side' ? 5.2 : 6.8, 3.9, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#FCE7F3';
      ctx.fill();
      ctx.lineWidth = 1.45;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = '#F472B6';
      ctx.beginPath();
      if (view === 'side') {
        ctx.arc(sx + 1.8, 18.1, 1.05, 0, Math.PI * 2);
      } else {
        ctx.arc(sx - 2.3, 18.2, 1.05, 0, Math.PI * 2);
        ctx.arc(sx + 2.3, 18.2, 1.05, 0, Math.PI * 2);
      }
      ctx.fill();

      // Sleepy curved lashed eyes + blush
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      if (view === 'side') {
        ctx.beginPath();
        ctx.arc(43.5, 14.5, 2.7, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(41.2, 15.6);
        ctx.lineTo(39.8, 14.8);
        ctx.stroke();
        ctx.fillStyle = '#FBCFE8';
        ctx.beginPath();
        ctx.ellipse(42, 18.8, 2.4, 1.3, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        for (const [ex, dir] of [
          [31, -1],
          [49, 1],
        ]) {
          ctx.beginPath();
          ctx.arc(ex, 14.2, 2.4, 0.18 * Math.PI, 0.82 * Math.PI);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(ex + dir * 2.2, 15.2);
          ctx.lineTo(ex + dir * 3.4, 14.1);
          ctx.stroke();
        }
        ctx.fillStyle = '#FBCFE8';
        ctx.beginPath();
        ctx.ellipse(26.8, 18.2, 2.3, 1.25, 0, 0, Math.PI * 2);
        ctx.ellipse(53.2, 18.2, 2.3, 1.25, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawPigHood(
    ctx: CanvasRenderingContext2D,
    view: 'front' | 'side' | 'back',
    isGeorge: boolean,
  ): void {
    ctx.save();
    // Pink plush hood rim + subtle stitched brim seam
    ctx.beginPath();
    ctx.arc(40, 27, 22.2, Math.PI * 0.95, Math.PI * 2.05);
    ctx.quadraticCurveTo(58, 18.8, 40, 16.8);
    ctx.quadraticCurveTo(22, 18.8, 17.8, 27);
    ctx.closePath();
    ctx.fillStyle = '#FBCFE8';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = INK;
    ctx.stroke();

    ctx.save();
    ctx.setLineDash([2.3, 1.7]);
    ctx.strokeStyle = '#F472B6';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(20, 24.6);
    ctx.quadraticCurveTo(40, 16.6, 60, 24.6);
    ctx.stroke();
    ctx.restore();

    // Ears: floppy folded-down for George, perky upright w/ pink inner ears for Peppa
    const earXs = view === 'side' ? [34] : [25.5, 54.5];
    for (const ex of earXs) {
      const side = ex < 40 ? -1 : 1;
      if (isGeorge) {
        // Floppy folded-down rounded ear
        ctx.beginPath();
        ctx.moveTo(ex - side * 3, 9.5);
        ctx.quadraticCurveTo(ex + side * 6.5, 2.5, ex + side * 8.5, 8.2);
        ctx.quadraticCurveTo(ex + side * 7.8, 13.5, ex + side * 4.5, 11.8);
        ctx.quadraticCurveTo(ex + side * 2, 14.5, ex - side * 1.5, 12.2);
        ctx.closePath();
        ctx.fillStyle = '#F9A8D4';
        ctx.fill();
        ctx.lineWidth = 1.95;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#EC4899';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(ex + side * 1.5, 9.8);
        ctx.quadraticCurveTo(ex + side * 4.8, 7.8, ex + side * 6.2, 10);
        ctx.stroke();
      } else {
        // Perky upright pig ear w/ pale pink inner ear
        ctx.beginPath();
        ctx.ellipse(ex, 6.2, 5.2, 6.6, side * 0.25, 0, Math.PI * 2);
        ctx.fillStyle = '#F9A8D4';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(ex, 6.6, 2.8, 4, side * 0.25, 0, Math.PI * 2);
        ctx.fillStyle = '#FDF2F8';
        ctx.fill();
      }
    }

    if (view !== 'back') {
      // Raised oval pink snout + 2 nostrils on hood forehead
      const sx = view === 'side' ? 51 : 40;
      ctx.beginPath();
      ctx.ellipse(sx, 12.6, view === 'side' ? 5.2 : 6.4, 4.1, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#F472B6';
      ctx.fill();
      ctx.lineWidth = 1.65;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = '#9D174D';
      ctx.beginPath();
      if (view === 'side') {
        ctx.arc(sx + 1.8, 12.6, 1.05, 0, Math.PI * 2);
      } else {
        ctx.arc(sx - 2.1, 12.6, 1.05, 0, Math.PI * 2);
        ctx.arc(sx + 2.1, 12.6, 1.05, 0, Math.PI * 2);
      }
      ctx.fill();

      // Cute pig hood bead eyes & blush dots
      ctx.fillStyle = '#1E1B18';
      if (view === 'side') {
        ctx.beginPath();
        ctx.arc(43.2, 12.5, 1.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isGeorge ? '#FB7185' : '#EC4899';
        ctx.beginPath();
        ctx.arc(39.8, 15.2, 1.9, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(30.5, 13.4, 1.45, 0, Math.PI * 2);
        ctx.arc(49.5, 13.4, 1.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(30, 12.9, 0.5, 0, Math.PI * 2);
        ctx.arc(49, 12.9, 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isGeorge ? '#FB7185' : '#EC4899';
        ctx.beginPath();
        ctx.arc(26.5, 15.6, 2.05, 0, Math.PI * 2);
        ctx.arc(53.5, 15.6, 2.05, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawDinoHood(
    ctx: CanvasRenderingContext2D,
    view: 'front' | 'side' | 'back',
    bodyColor: string,
    spikeColor: string,
  ): void {
    ctx.save();
    // Rounded plush dino hood
    ctx.beginPath();
    ctx.arc(40, 27, 22.5, Math.PI * 0.95, Math.PI * 2.05);
    ctx.quadraticCurveTo(59, 19, 40, 16.5);
    ctx.quadraticCurveTo(21, 19, 17.5, 27);
    ctx.closePath();
    ctx.fillStyle = bodyColor;
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    // White plush dino teeth along forehead brim
    if (view !== 'back') {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      const teethXs = view === 'side' ? [42, 48, 54] : [26, 33, 40, 47, 54];
      for (const tx of teethXs) {
        ctx.beginPath();
        ctx.moveTo(tx - 3, 18.5);
        ctx.lineTo(tx, 23);
        ctx.lineTo(tx + 3, 18.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Cute hood dino eyes
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(view === 'side' ? 49 : 31, 12, 2.8, 0, Math.PI * 2);
      if (view === 'front') ctx.arc(49, 12, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(view === 'side' ? 50 : 31.4, 12, 1.3, 0, Math.PI * 2);
      if (view === 'front') ctx.arc(49.4, 12, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Dorsal crest spikes
    ctx.fillStyle = spikeColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    if (view === 'front' || view === 'back') {
      ctx.beginPath();
      ctx.moveTo(35.5, 6);
      ctx.lineTo(40, -2);
      ctx.lineTo(44.5, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      for (const [sx, sy] of [[42, 5.5], [32, 7.5], [23, 13.5]]) {
        ctx.beginPath();
        ctx.moveTo(sx + 3, sy);
        ctx.lineTo(sx - 2, sy - 6.5);
        ctx.lineTo(sx - 4, sy + 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawDolphinHood(
    ctx: CanvasRenderingContext2D,
    view: 'front' | 'side' | 'back',
  ): void {
    ctx.save();
    // Top dorsal fin
    ctx.fillStyle = '#589ED9';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    if (view === 'side') {
      ctx.beginPath();
      ctx.moveTo(28, 8.5);
      ctx.quadraticCurveTo(32, -2, 37.5, 0.5);
      ctx.quadraticCurveTo(36, 5.5, 38.5, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(35.8, 7.2);
      ctx.quadraticCurveTo(40, -3.5, 44.2, 7.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Main sky-blue rounded plush dolphin hood crown
    ctx.beginPath();
    ctx.arc(40, 27, 22.8, Math.PI * 0.94, Math.PI * 2.06);
    if (view === 'back') {
      ctx.quadraticCurveTo(40, 34, 17.5, 27);
    } else {
      ctx.quadraticCurveTo(58, 17.5, 40, 15.8);
      ctx.quadraticCurveTo(22, 17.5, 17.5, 27);
    }
    ctx.closePath();
    ctx.fillStyle = '#589ED9';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = INK;
    ctx.stroke();

    if (view === 'back') {
      // Soft glossy sky-blue highlight on back of dolphin hood
      ctx.strokeStyle = '#93C5FD';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(33, 18, 8.5, Math.PI * 1.15, Math.PI * 1.55);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Ice-blue plush inner brim rim framing face
    ctx.strokeStyle = '#CBE5FA';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(19.5, 24.8);
    ctx.quadraticCurveTo(40, 15.5, 60.5, 24.8);
    ctx.stroke();

    if (view === 'front') {
      // Protruding rounded dolphin snout / rostrum bill on hood forehead + smiling crease
      ctx.beginPath();
      ctx.moveTo(29.5, 16);
      ctx.quadraticCurveTo(40, 10.5, 50.5, 16);
      ctx.quadraticCurveTo(51.8, 19.2, 46.5, 19.5);
      ctx.quadraticCurveTo(40, 17.8, 33.5, 19.5);
      ctx.quadraticCurveTo(28.2, 19.2, 29.5, 16);
      ctx.closePath();
      ctx.fillStyle = '#7CC0F5';
      ctx.fill();
      ctx.lineWidth = 1.7;
      ctx.strokeStyle = INK;
      ctx.stroke();

      ctx.strokeStyle = '#2B1B12';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(33.2, 17.5);
      ctx.quadraticCurveTo(40, 16.2, 46.8, 17.5);
      ctx.stroke();

      // Glossy dark dolphin bead eyes
      ctx.fillStyle = '#1E1B18';
      ctx.beginPath();
      ctx.arc(29.5, 13.4, 1.55, 0, Math.PI * 2);
      ctx.arc(50.5, 13.4, 1.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(29, 12.9, 0.55, 0, Math.PI * 2);
      ctx.arc(50, 12.9, 0.55, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Side protruding dolphin snout extending forward (+x) + bead eye + side fin flap
      ctx.beginPath();
      ctx.moveTo(54, 11.2);
      ctx.quadraticCurveTo(64.5, 11.8, 65.2, 14.8);
      ctx.quadraticCurveTo(63.2, 17.6, 54.5, 17.2);
      ctx.closePath();
      ctx.fillStyle = '#7CC0F5';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = INK;
      ctx.stroke();

      ctx.strokeStyle = '#2B1B12';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(56, 15.2);
      ctx.quadraticCurveTo(60.8, 15.4, 63.5, 14.4);
      ctx.stroke();

      ctx.fillStyle = '#1E1B18';
      ctx.beginPath();
      ctx.arc(49.2, 11.8, 1.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(48.7, 11.3, 0.55, 0, Math.PI * 2);
      ctx.fill();

      // Cute side cheek fin flap on hood
      ctx.beginPath();
      ctx.moveTo(32, 23);
      ctx.quadraticCurveTo(26, 26.5, 25, 31.5);
      ctx.quadraticCurveTo(30.5, 30.8, 35.5, 26);
      ctx.closePath();
      ctx.fillStyle = '#589ED9';
      ctx.fill();
      ctx.lineWidth = 1.65;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawSalmonHood(
    ctx: CanvasRenderingContext2D,
    view: 'front' | 'side' | 'back',
  ): void {
    ctx.save();
    // Rounded ribbed salmon dorsal crest fin on top of hood
    ctx.fillStyle = '#E06353';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    if (view === 'side') {
      ctx.beginPath();
      ctx.moveTo(27.5, 9);
      ctx.quadraticCurveTo(32, -2.5, 42.5, -0.5);
      ctx.quadraticCurveTo(44, 4.5, 43.5, 8.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#99362C';
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(33.5, 1.5);
      ctx.lineTo(33.8, 7.2);
      ctx.moveTo(38.5, 1.5);
      ctx.lineTo(38.5, 7.2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(35.8, 7.2);
      ctx.quadraticCurveTo(38.5, -3.2, 40, -3.2);
      ctx.quadraticCurveTo(41.5, -3.2, 44.2, 7.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#99362C';
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(38.8, -0.8);
      ctx.lineTo(38.8, 5.5);
      ctx.moveTo(41.2, -0.8);
      ctx.lineTo(41.2, 5.5);
      ctx.stroke();
    }

    // Main coral-salmon plush hood dome
    ctx.beginPath();
    ctx.arc(40, 27, 22.8, Math.PI * 0.94, Math.PI * 2.06);
    if (view === 'back') {
      ctx.quadraticCurveTo(40, 34, 17.5, 27);
    } else {
      ctx.quadraticCurveTo(58, 17.5, 40, 15.8);
      ctx.quadraticCurveTo(22, 17.5, 17.5, 27);
    }
    ctx.closePath();
    ctx.fillStyle = '#F27D6B';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = INK;
    ctx.stroke();

    if (view === 'back') {
      // Soft glossy highlight & subtle scale marks on back of salmon hood
      ctx.strokeStyle = '#FDB2A4';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(33, 18, 8.5, Math.PI * 1.15, Math.PI * 1.55);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Cream plush inner hood trim framing face
    ctx.strokeStyle = '#FCEAD7';
    ctx.lineWidth = 2.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(19.5, 24.8);
    ctx.quadraticCurveTo(40, 15.5, 60.5, 24.8);
    ctx.stroke();

    if (view === 'front') {
      // Curved gill lines flanking forehead
      ctx.strokeStyle = '#FCEAD7';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(23.5, 17.8);
      ctx.quadraticCurveTo(21.5, 21.5, 22.8, 24.8);
      ctx.moveTo(56.5, 17.8);
      ctx.quadraticCurveTo(58.5, 21.5, 57.2, 24.8);
      ctx.stroke();

      // Open arched salmon fish upper lip & mouth
      ctx.beginPath();
      ctx.moveTo(31.2, 15.2);
      ctx.quadraticCurveTo(40, 8.4, 48.8, 15.2);
      ctx.quadraticCurveTo(40, 12.6, 31.2, 15.2);
      ctx.closePath();
      ctx.fillStyle = '#C85042';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = INK;
      ctx.stroke();

      ctx.strokeStyle = '#F79886';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(30.4, 14.5);
      ctx.quadraticCurveTo(40, 7.6, 49.6, 14.5);
      ctx.stroke();

      // White-ringed round salmon eyes
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      for (const ex of [28.2, 51.8]) {
        ctx.beginPath();
        ctx.arc(ex, 13.8, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#1E1B18';
      ctx.beginPath();
      ctx.arc(28.3, 13.8, 1.55, 0, Math.PI * 2);
      ctx.arc(51.7, 13.8, 1.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(27.8, 13.2, 0.55, 0, Math.PI * 2);
      ctx.arc(51.2, 13.2, 0.55, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Side protruding salmon upper lip/snout extending forward (+X) + white-ringed eye + gill cheek fin
      ctx.beginPath();
      ctx.moveTo(54, 11);
      ctx.quadraticCurveTo(64.5, 11.4, 65, 14.8);
      ctx.quadraticCurveTo(62, 17.2, 53.8, 16.5);
      ctx.closePath();
      ctx.fillStyle = '#F79886';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = INK;
      ctx.stroke();

      ctx.strokeStyle = '#99362C';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(56, 14.8);
      ctx.quadraticCurveTo(60.5, 15.2, 63.5, 14.3);
      ctx.stroke();

      // White-ringed salmon eye
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(49.5, 11.8, 2.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1E1B18';
      ctx.beginPath();
      ctx.arc(49.8, 11.8, 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(49.2, 11.2, 0.55, 0, Math.PI * 2);
      ctx.fill();

      // Faint cream scale marks on hood side
      ctx.strokeStyle = 'rgba(252, 234, 215, 0.72)';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.arc(38, 16.5, 2.1, 0.15, Math.PI - 0.15);
      ctx.arc(42, 17.5, 2.1, 0.15, Math.PI - 0.15);
      ctx.stroke();

      // Cute ribbed cheek fin flap on hood side
      ctx.beginPath();
      ctx.moveTo(32.5, 22.5);
      ctx.quadraticCurveTo(25.5, 26, 24.8, 31.5);
      ctx.quadraticCurveTo(30.5, 31, 35.8, 26);
      ctx.closePath();
      ctx.fillStyle = '#E06353';
      ctx.fill();
      ctx.lineWidth = 1.65;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.strokeStyle = '#99362C';
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(27.5, 28.5);
      ctx.lineTo(32.5, 25.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawGodzillaClawHand(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
  ): void {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#4B5558';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.lineWidth = 0.85;
    ctx.lineJoin = 'round';
    for (const [x1, y1, x2, y2, x3, y3] of [
      [cx - 3.1, cy + 2.1, cx - 3.7, cy + 4.9, cx - 1.3, cy + 3.2],
      [cx - 1.1, cy + 3.3, cx, cy + 5.9, cx + 1.1, cy + 3.3],
      [cx + 1.3, cy + 3.2, cx + 3.7, cy + 4.9, cx + 3.1, cy + 2.1],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawGodzillaHood(
    ctx: CanvasRenderingContext2D,
    view: 'front' | 'side' | 'back',
  ): void {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (view === 'front') {
      // Top jagged crystalline icy-blue Godzilla dorsal plate
      ctx.beginPath();
      ctx.moveTo(34.6, 5.2);
      ctx.lineTo(36.8, -0.6);
      ctx.lineTo(38.6, 0.8);
      ctx.lineTo(40, -4.8);
      ctx.lineTo(41.4, 0.8);
      ctx.lineTo(43.2, -0.6);
      ctx.lineTo(45.4, 5.2);
      ctx.closePath();
      ctx.fillStyle = '#C8E7FA';
      ctx.fill();
      ctx.lineWidth = 1.65;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = '#EFF8FF';
      ctx.beginPath();
      ctx.moveTo(40, -3);
      ctx.lineTo(41.5, 4);
      ctx.lineTo(40, 4);
      ctx.closePath();
      ctx.fill();

      // Plush charcoal-slate kaiju hood crown wrapping forehead & sides
      ctx.beginPath();
      ctx.arc(40, 28, 23.5, Math.PI, 0, false);
      ctx.quadraticCurveTo(56, 18.2, 40, 18.2);
      ctx.quadraticCurveTo(24, 18.2, 16.5, 28);
      ctx.closePath();
      ctx.fillStyle = '#4B5558';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // Mini front forehead crystalline dorsal plate
      ctx.beginPath();
      ctx.moveTo(38.2, 8.2);
      ctx.lineTo(40, 2.5);
      ctx.lineTo(41.8, 8.2);
      ctx.closePath();
      ctx.fillStyle = '#C8E7FA';
      ctx.fill();
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // Subtle dark scale texture arcs on hood flanks
      ctx.strokeStyle = '#3A4346';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(21, 19);
      ctx.quadraticCurveTo(22.8, 21.4, 24.6, 19);
      ctx.moveTo(55.4, 19);
      ctx.quadraticCurveTo(57.2, 21.4, 59, 19);
      ctx.stroke();

      // Raised bumpy kaiju snout bridge + 2 dark nostrils
      ctx.beginPath();
      ctx.moveTo(30.5, 14.8);
      ctx.bezierCurveTo(33.5, 9.2, 46.5, 9.2, 49.5, 14.8);
      ctx.quadraticCurveTo(40, 16.8, 30.5, 14.8);
      ctx.closePath();
      ctx.fillStyle = '#5A666A';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = '#1E2426';
      ctx.beginPath();
      ctx.arc(36.8, 13, 1.2, 0, Math.PI * 2);
      ctx.arc(43.2, 13, 1.2, 0, Math.PI * 2);
      ctx.fill();

      // Fierce angled Godzilla brows + dark eyes with crisp white glints
      ctx.fillStyle = '#1E2426';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      for (const ex of [29.4, 50.6]) {
        ctx.beginPath();
        ctx.arc(ex, 12.2, 2.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(28.5, 11.3, 0.85, 0, Math.PI * 2);
      ctx.arc(49.7, 11.3, 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.85;
      ctx.beginPath();
      ctx.moveTo(25.8, 8.6);
      ctx.lineTo(32.8, 11.4);
      ctx.moveTo(54.2, 8.6);
      ctx.lineTo(47.2, 11.4);
      ctx.stroke();

      // Crisp row of jagged white upper kaiju teeth along hood opening
      ctx.beginPath();
      ctx.moveTo(23.2, 20.4);
      ctx.lineTo(26.2, 24.8);
      ctx.lineTo(29.2, 19);
      ctx.lineTo(32.6, 23.6);
      ctx.lineTo(36.2, 18.4);
      ctx.lineTo(40, 22.8);
      ctx.lineTo(43.8, 18.4);
      ctx.lineTo(47.4, 23.6);
      ctx.lineTo(50.8, 19);
      ctx.lineTo(53.8, 24.8);
      ctx.lineTo(56.8, 20.4);
      ctx.lineTo(55.6, 18);
      ctx.lineTo(24.4, 18);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 1.15;
      ctx.strokeStyle = INK;
      ctx.stroke();
    } else if (view === 'back') {
      // Rounded charcoal-slate Godzilla hood dome from behind
      ctx.beginPath();
      ctx.arc(40, 28, 23.5, Math.PI * 0.88, Math.PI * 0.12, false);
      ctx.quadraticCurveTo(40, 50.5, 18.2, 36.8);
      ctx.closePath();
      ctx.fillStyle = '#4B5558';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // Subtle dark scale arcs on left & right hood cheeks
      ctx.strokeStyle = '#3A4346';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(25.5, 31.5, 2.4, 0.15, Math.PI - 0.15);
      ctx.arc(28.5, 34.8, 2.2, 0.15, Math.PI - 0.15);
      ctx.arc(54.5, 31.5, 2.4, 0.15, Math.PI - 0.15);
      ctx.arc(51.5, 34.8, 2.2, 0.15, Math.PI - 0.15);
      ctx.stroke();

      // 5 jagged icy-blue crystalline diamond dorsal plates descending center spine of hood
      const backPlates: Array<[number, number, number]> = [
        [3.2, 3.8, 6.2],
        [14.2, 3.6, 5.4],
        [24.5, 3.4, 5.0],
        [34.2, 3.0, 4.4],
        [42.8, 2.4, 3.4],
      ];
      for (const [py, hw, hh] of backPlates) {
        ctx.beginPath();
        ctx.moveTo(40, py - hh);
        ctx.lineTo(40 + hw, py - hh * 0.15);
        ctx.lineTo(40 + hw * 0.65, py + hh * 0.72);
        ctx.lineTo(40, py + hh);
        ctx.lineTo(40 - hw * 0.65, py + hh * 0.72);
        ctx.lineTo(40 - hw, py - hh * 0.15);
        ctx.closePath();
        ctx.fillStyle = '#C8E7FA';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Crisp inner crystal highlight facet
        ctx.fillStyle = '#EFF8FF';
        ctx.beginPath();
        ctx.moveTo(40, py - hh * 0.75);
        ctx.lineTo(40 + hw * 0.55, py);
        ctx.lineTo(40, py + hh * 0.65);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Side profile (+X facing): 5 jagged icy-blue crystalline dorsal plates down back of hood
      const sideSpikes: Array<[number, number, number, number, number, number]> = [
        [36, 5.2, 31.5, -1.8, 28, 7.2],
        [27.8, 7.6, 20.4, 3.6, 21.8, 13.8],
        [21.4, 14.5, 13.5, 13.5, 17.8, 21.8],
        [17.6, 22.4, 11.4, 24.4, 17.4, 30.2],
        [18, 30.8, 13.4, 34.8, 20.6, 37.8],
      ];
      ctx.fillStyle = '#C8E7FA';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.55;
      for (const [x1, y1, tx, ty, x2, y2] of sideSpikes) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(tx, ty);
        ctx.lineTo(x2, y2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Charcoal-slate kaiju hood body with protruding bumpy snout (+X)
      ctx.beginPath();
      ctx.moveTo(19, 36.5);
      ctx.bezierCurveTo(13, 18.5, 22, 2.5, 41.5, 3.2);
      ctx.bezierCurveTo(51, 3.5, 57, 7, 61.5, 10.2);
      ctx.bezierCurveTo(67.2, 12.2, 68.2, 18.4, 62.5, 19.6);
      ctx.quadraticCurveTo(54.5, 20.4, 48.2, 18.8);
      ctx.quadraticCurveTo(40.5, 21.8, 39.5, 32.5);
      ctx.quadraticCurveTo(38.5, 43.2, 29.5, 45.8);
      ctx.quadraticCurveTo(22.5, 44.5, 19, 36.5);
      ctx.closePath();
      ctx.fillStyle = '#4B5558';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = INK;
      ctx.stroke();

      // Subtle scale arcs on side of hood
      ctx.strokeStyle = '#3A4346';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(28.5, 18, 2.2, 0.2, Math.PI - 0.2);
      ctx.arc(31.5, 21.5, 2.2, 0.2, Math.PI - 0.2);
      ctx.arc(26.5, 28, 2.2, 0.2, Math.PI - 0.2);
      ctx.stroke();

      // Fierce Godzilla brow ridge, eye with white glint & nostril on snout
      ctx.fillStyle = '#1E2426';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(51.5, 12.4, 2.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(52.2, 11.6, 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.85;
      ctx.beginPath();
      ctx.moveTo(47.8, 9.2);
      ctx.lineTo(54.6, 11.4);
      ctx.stroke();
      ctx.fillStyle = '#1E2426';
      ctx.beginPath();
      ctx.arc(62.2, 14.2, 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Crisp jagged white kaiju upper teeth hanging below snout
      ctx.beginPath();
      ctx.moveTo(48.8, 18.8);
      ctx.lineTo(51.5, 23);
      ctx.lineTo(54.2, 19.2);
      ctx.lineTo(57.2, 23.2);
      ctx.lineTo(60, 19.2);
      ctx.lineTo(62.5, 22.8);
      ctx.lineTo(64.2, 19);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 1.15;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawKampilanSword(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    rot = 0,
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    // Carved wooden hilt & pommel + brass guard
    ctx.fillStyle = '#78350F';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    roundRectPath(ctx, -1.6, -1.5, 3.2, 6.2, 1.2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2.2, 4.4);
    ctx.lineTo(2.4, 4.4);
    ctx.lineTo(3.4, 6.8);
    ctx.lineTo(-1, 6.4);
    ctx.closePath();
    ctx.fillStyle = '#5C280B';
    ctx.fill();
    ctx.stroke();

    roundRectPath(ctx, -4, -3.2, 8, 2.2, 1);
    ctx.fillStyle = '#FACC15';
    ctx.fill();
    ctx.stroke();

    // Long broad single-edged Kampilan steel blade tapering upward to notched warrior tip
    ctx.beginPath();
    ctx.moveTo(-1.3, -3.2);
    ctx.lineTo(-2.4, -22.5);
    ctx.lineTo(0.8, -26.5);
    ctx.lineTo(2.8, -22);
    ctx.lineTo(1.5, -3.2);
    ctx.closePath();
    ctx.fillStyle = '#E2E8F0';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = INK;
    ctx.stroke();

    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-0.2, -4.5);
    ctx.lineTo(-0.6, -23.5);
    ctx.stroke();
    ctx.restore();
  }

  private drawKalasagShield(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    rot = 0,
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    // Tall carved hardwood Kalasag shield w/ Visayan geometric diamond motif
    ctx.beginPath();
    ctx.moveTo(0, -14.5);
    ctx.lineTo(7, -10);
    ctx.lineTo(7.4, 10.5);
    ctx.lineTo(0, 14.5);
    ctx.lineTo(-7.4, 10.5);
    ctx.lineTo(-7, -10);
    ctx.closePath();
    ctx.fillStyle = '#8B5A2B';
    ctx.fill();
    ctx.lineWidth = 1.75;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Inner beveled wood trim & geometric diamond pattern
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(4.6, -7.8);
    ctx.lineTo(4.8, 8);
    ctx.lineTo(0, 11);
    ctx.lineTo(-4.8, 8);
    ctx.lineTo(-4.6, -7.8);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = '#D6A87C';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(3.4, 0);
    ctx.lineTo(0, 6.5);
    ctx.lineTo(-3.4, 0);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, 0, 1.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawPastelWingsAndTail(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    scale = 1,
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    // Multi-feathered scalloped pastel-pink & white angel wings
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 5.5, -5);
      ctx.bezierCurveTo(side * 26, -23, side * 35, -10, side * 26.5, -1.5);
      ctx.bezierCurveTo(side * 31.5, 3.8, side * 27, 11.5, side * 19, 8.2);
      ctx.bezierCurveTo(side * 16.5, 13, side * 9, 12, side * 5.5, 4.5);
      ctx.closePath();
      ctx.fillStyle = side < 0 ? '#FCE7F3' : '#FDF2F8';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.strokeStyle = '#F9A8D4';
      ctx.lineWidth = 1.35;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(side * 10, -2.5);
      ctx.bezierCurveTo(side * 21, -11.5, side * 25.5, -3.5, side * 19.5, 2.5);
      ctx.moveTo(side * 11, 2);
      ctx.quadraticCurveTo(side * 18.5, 5.5, side * 16.5, 8.8);
      ctx.stroke();
    }
    // Lush wavy 4-strand flowing pastel rainbow tail
    ctx.beginPath();
    ctx.moveTo(7.5, 9.5);
    ctx.bezierCurveTo(25, 6.5, 31.5, 19.5, 22.5, 26.5);
    ctx.quadraticCurveTo(15, 21.5, 9.5, 16);
    ctx.closePath();
    ctx.fillStyle = '#C4B5FD';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#F9A8D4';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(10, 11);
    ctx.bezierCurveTo(22, 9.5, 27, 17.5, 22, 23.8);
    ctx.stroke();
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(11, 13);
    ctx.bezierCurveTo(20, 13, 23.5, 19, 19.5, 24.2);
    ctx.stroke();
    ctx.strokeStyle = '#67E8F9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(11, 15.2);
    ctx.quadraticCurveTo(18, 17.5, 17.5, 24.5);
    ctx.stroke();
    ctx.restore();
  }

  private drawFairyWings(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    scale = 1,
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    for (const side of [-1, 1]) {
      // Larger sweeping translucent iridescent lavender-sky-pink butterfly wing
      ctx.beginPath();
      ctx.moveTo(side * 5, -3);
      ctx.bezierCurveTo(side * 28, -30, side * 42, -18, side * 32, -3);
      ctx.quadraticCurveTo(side * 27, 4, side * 5, 3);
      ctx.closePath();
      ctx.fillStyle = side < 0 ? 'rgba(221, 214, 254, 0.88)' : 'rgba(186, 230, 253, 0.84)';
      ctx.fill();
      ctx.lineWidth = 1.7;
      ctx.strokeStyle = '#8B5CF6';
      ctx.stroke();
      // Lower shimmering pastel pink/lavender wing lobe
      ctx.beginPath();
      ctx.moveTo(side * 5, 2);
      ctx.bezierCurveTo(side * 26, 3, side * 32, 21, side * 19, 19);
      ctx.quadraticCurveTo(side * 9, 14, side * 5, 7);
      ctx.closePath();
      ctx.fillStyle = side < 0 ? 'rgba(251, 207, 232, 0.86)' : 'rgba(233, 213, 255, 0.86)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#A78BFA';
      ctx.stroke();
      // Delicate curved translucent white wing veins
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.lineWidth = 1.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(side * 8, -2);
      ctx.bezierCurveTo(side * 21, -16, side * 31, -16, side * 30, -6);
      ctx.moveTo(side * 9, -1);
      ctx.bezierCurveTo(side * 19, -8, side * 26, -4, side * 23, 1);
      ctx.moveTo(side * 9, 4);
      ctx.bezierCurveTo(side * 20, 8, side * 25, 14, side * 20, 16);
      ctx.stroke();
      // Crisp white 4-point wing sparkles + tiny dots
      ctx.fillStyle = '#FFFFFF';
      const sx = side * 27;
      const sy = -11;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 3);
      ctx.lineTo(sx + 0.85, sy - 0.85);
      ctx.lineTo(sx + 3, sy);
      ctx.lineTo(sx + 0.85, sy + 0.85);
      ctx.lineTo(sx, sy + 3);
      ctx.lineTo(sx - 0.85, sy + 0.85);
      ctx.lineTo(sx - 3, sy);
      ctx.lineTo(sx - 0.85, sy - 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(side * 21, -5.5, 1.2, 0, Math.PI * 2);
      ctx.arc(side * 22, 12, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawStarWand(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    rot = 0,
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    // Soft warm glow halo behind glowing star
    ctx.save();
    ctx.globalAlpha = 0.36;
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(0, -15, 8.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // White/silver wand shaft
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(0, 4.5);
    ctx.lineTo(0, -14);
    ctx.stroke();
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 4.5);
    ctx.lineTo(0, -14);
    ctx.stroke();
    // Pink ribbon bow w/ fluttering tails below star
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.75;
    ctx.fillStyle = '#F472B6';
    ctx.beginPath();
    ctx.moveTo(-1, -8.5);
    ctx.lineTo(-4.6, -2.8);
    ctx.lineTo(-1.8, -3.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EC4899';
    ctx.beginPath();
    ctx.moveTo(1, -8.5);
    ctx.lineTo(4.6, -2.8);
    ctx.lineTo(1.8, -3.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F9A8D4';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(-3, -9.2, 2.9, 1.55, -0.32, 0, Math.PI * 2);
    ctx.ellipse(3, -9.2, 2.9, 1.55, 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F472B6';
    ctx.beginPath();
    ctx.arc(0, -9.1, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Glowing golden 5-point star
    ctx.fillStyle = '#FDE047';
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      const ia = a + Math.PI / 5;
      const ox = Math.cos(a) * 7;
      const oy = -15 + Math.sin(a) * 7;
      const ix = Math.cos(ia) * 3.1;
      const iy = -15 + Math.sin(ia) * 3.1;
      if (i === 0) ctx.moveTo(ox, oy);
      else ctx.lineTo(ox, oy);
      ctx.lineTo(ix, iy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(0, -15, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawToyDino(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale = 1,
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.35;
    // Curved green tail
    ctx.fillStyle = '#16A34A';
    ctx.beginPath();
    ctx.moveTo(-4, -1.5);
    ctx.quadraticCurveTo(-11.5, -2.5, -10.5, -6.5);
    ctx.quadraticCurveTo(-7.2, -3.5, -2.5, -4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Dorsal crest spikes
    ctx.fillStyle = '#15803D';
    for (const [sx, sy] of [
      [-5.2, -4.2],
      [-2.2, -6],
      [0.5, -8.2],
    ]) {
      ctx.beginPath();
      ctx.moveTo(sx - 1.3, sy + 1);
      ctx.lineTo(sx, sy - 2);
      ctx.lineTo(sx + 1.5, sy + 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Body + stubby legs + arm
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.ellipse(-0.5, -2.2, 5.4, 4.8, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#86EFAC';
    ctx.beginPath();
    ctx.ellipse(2, -1.5, 2.2, 3.2, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22C55E';
    roundRectPath(ctx, -3.8, 1.5, 2.8, 3.4, 1.2);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, 1, 1.5, 2.8, 3.4, 1.2);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, 3.2, -3.5, 3, 1.6, 0.8);
    ctx.fill();
    ctx.stroke();
    // Snout head + toothy grin + eye dot
    ctx.beginPath();
    ctx.ellipse(4.8, -8.2, 5.6, 3.6, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(3.2, -6.5);
    ctx.quadraticCurveTo(6.5, -5.6, 9.2, -6.8);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(5.6, -6.3);
    ctx.lineTo(6.3, -5.2);
    ctx.lineTo(7, -6.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1E1B18';
    ctx.beginPath();
    ctx.arc(6.6, -9.2, 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawTeddyBear(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale = 1,
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    // Stubby legs & arms
    ctx.fillStyle = '#FACC15';
    roundRectPath(ctx, -4.6, 2.2, 3.2, 3.4, 1.4);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, 1.4, 2.2, 3.2, 3.4, 1.4);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, -7, -3.5, 3.4, 2.6, 1.2);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, 3.6, -3.5, 3.4, 2.6, 1.2);
    ctx.fill();
    ctx.stroke();
    // Body + light tummy oval
    ctx.beginPath();
    ctx.ellipse(0, -1, 5.1, 5.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.ellipse(0, -0.5, 2.8, 3.1, 0, 0, Math.PI * 2);
    ctx.fill();
    // Ears w/ inner ear circles
    ctx.fillStyle = '#FACC15';
    for (const ex of [-3.6, 3.6]) {
      ctx.beginPath();
      ctx.arc(ex, -11.4, 2.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(ex, -11.4, 1.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
    }
    // Head + snout + nose + bead eyes
    ctx.beginPath();
    ctx.arc(0, -8.2, 4.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.ellipse(0, -6.9, 2.1, 1.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E1B18';
    ctx.beginPath();
    ctx.arc(0, -7.2, 0.72, 0, Math.PI * 2);
    ctx.arc(-1.8, -8.8, 0.75, 0, Math.PI * 2);
    ctx.arc(1.8, -8.8, 0.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawKpopSpaceBun(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    flip: 1 | -1,
    hairColor: string,
    scale = 1,
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(flip * 0.42 * scale, 0.42 * scale);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Tiny outer flyaway tuft
    ctx.beginPath();
    ctx.moveTo(-20, -12);
    ctx.bezierCurveTo(-28, -18, -26, -24, -18, -20);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2;
    ctx.stroke();
    ctx.strokeStyle = hairColor;
    ctx.lineWidth = 1.9;
    ctx.stroke();
    // Scalloped messy bun silhouette
    ctx.beginPath();
    ctx.moveTo(-22, 2);
    ctx.bezierCurveTo(-25, -10, -18, -21, -7, -22);
    ctx.bezierCurveTo(-2, -26, 10, -24, 16, -16);
    ctx.bezierCurveTo(25, -12, 26, 2, 19, 13);
    ctx.bezierCurveTo(12, 23, -2, 25, -13, 20);
    ctx.bezierCurveTo(-21, 16, -24, 9, -22, 2);
    ctx.closePath();
    ctx.fillStyle = hairColor;
    ctx.fill();
    ctx.lineWidth = 4.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    // Inner cel-shade crescent & deep strand
    ctx.beginPath();
    ctx.moveTo(-16, 14);
    ctx.bezierCurveTo(-6, 21, 10, 20, 18, 10);
    ctx.bezierCurveTo(12, 15, -2, 17, -14, 10);
    ctx.closePath();
    ctx.fillStyle = '#ECE0A8';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-12, 17);
    ctx.bezierCurveTo(-2, 22, 10, 20, 15, 14);
    ctx.strokeStyle = '#DFD090';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    // Top glossy highlight arc
    const prevAlpha = ctx.globalAlpha;
    ctx.beginPath();
    ctx.moveTo(-13, -12);
    ctx.bezierCurveTo(-5, -19, 8, -18, 13, -10);
    ctx.strokeStyle = '#FFFDE8';
    ctx.lineWidth = 3.6;
    ctx.globalAlpha = prevAlpha * 0.88;
    ctx.stroke();
    ctx.globalAlpha = prevAlpha;
    // Swirling layered strands
    ctx.strokeStyle = 'rgba(59,38,29,0.5)';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-18, -2);
    ctx.bezierCurveTo(-8, -12, 8, -10, 16, 2);
    ctx.moveTo(-15, 8);
    ctx.bezierCurveTo(-5, 0, 10, 2, 18, 10);
    ctx.moveTo(-6, -20);
    ctx.bezierCurveTo(2, -12, 6, 2, -2, 18);
    ctx.stroke();
    ctx.restore();
  }

  private drawKpopHairClips(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale = 1,
    rot = 0,
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(0.42 * scale, 0.42 * scale);
    ctx.lineCap = 'round';
    // Back white X clip
    ctx.save();
    ctx.translate(11, 7);
    ctx.rotate(0.28);
    ctx.beginPath();
    ctx.moveTo(-5.5, -5.5);
    ctx.lineTo(5.5, 5.5);
    ctx.moveTo(5.5, -5.5);
    ctx.lineTo(-5.5, 5.5);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5.4;
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.8;
    ctx.stroke();
    ctx.restore();
    // Front pink X clip
    ctx.save();
    ctx.rotate(-0.24);
    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.lineTo(6, 6);
    ctx.moveTo(6, -6);
    ctx.lineTo(-6, 6);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5.8;
    ctx.stroke();
    ctx.strokeStyle = '#F9A8D4';
    ctx.lineWidth = 3.1;
    ctx.stroke();
    ctx.restore();
    // Cute 4-point sparkle
    ctx.beginPath();
    ctx.moveTo(5, -12);
    ctx.quadraticCurveTo(5, -7, 10, -7);
    ctx.quadraticCurveTo(5, -7, 5, -2);
    ctx.quadraticCurveTo(5, -7, 0, -7);
    ctx.quadraticCurveTo(5, -7, 5, -12);
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  private drawKpopPawMitten(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    showPads: boolean,
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(0.42, 0.42);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // Fluffy scalloped cloud silhouette
    ctx.beginPath();
    ctx.moveTo(-13, 0);
    ctx.bezierCurveTo(-14, -7, -9, -13, -3, -12);
    ctx.bezierCurveTo(1, -15, 8, -14, 11, -8);
    ctx.bezierCurveTo(15, -4, 14, 5, 9, 10);
    ctx.bezierCurveTo(4, 14, -4, 14, -9, 10);
    ctx.bezierCurveTo(-13, 8, -14, 4, -13, 0);
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    // Soft lower fluff shade
    ctx.beginPath();
    ctx.moveTo(-9, 7);
    ctx.bezierCurveTo(-4, 11, 4, 11, 8, 7);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    if (showPads) {
      ctx.fillStyle = '#F9A8D4';
      ctx.beginPath();
      ctx.ellipse(0, 3, 4.8, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const [dx, dy] of [
        [-5.5, -4.5],
        [0, -6.5],
        [5.5, -4.5],
      ]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawRedBoxingGlove(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    showHighlight: boolean,
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // Black wrist strap / cuff
    roundRectPath(ctx, -4.6, -4.6, 9.2, 3.8, 1.5);
    ctx.fillStyle = '#18181B';
    ctx.fill();
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = INK;
    ctx.stroke();
    // Padded red leather boxing glove body
    ctx.beginPath();
    ctx.ellipse(0, 1.4, 6.2, 5.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#DC2626';
    ctx.fill();
    ctx.lineWidth = 2.0;
    ctx.strokeStyle = INK;
    ctx.stroke();
    // Inner thumb bump
    ctx.beginPath();
    ctx.ellipse(-4.4, 0.2, 2.3, 2.9, -0.35, 0, Math.PI * 2);
    ctx.fillStyle = '#B91C1C';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    if (showHighlight) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
      ctx.beginPath();
      ctx.ellipse(1.6, -0.8, 2.2, 1.3, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawHousemateBackHair(
    ctx: CanvasRenderingContext2D,
    prof: HousemateEntity['profile'],
  ): void {
    // Base covered skull (bare skin for allen-bald)
    ctx.beginPath();
    ctx.ellipse(40, 26, 20.5, 18.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = prof.hairStyle === 'allen-bald' ? prof.skin : prof.hair;
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = INK;
    ctx.stroke();

    switch (prof.hairStyle) {
      case 'wavy-long':
      case 'parted-wavy-long':
      case 'lorelaine-sleepy':
      case 'gehlee-pink-ribbon':
      case 'nathan-papa-geng-geng':
      case 'nathan-lapu-lapu-hair':
      case 'nicole-halfup':
      case 'cianne-glam-waves':
      case 'shea-sleek-straight':
      case 'ahtisa-crown-waves': {
        if (
          (prof.id === 'gehlee' && prof.hairStyle === 'wavy-long') ||
          prof.hairStyle === 'gehlee-pink-ribbon'
        ) {
          // Layered Korean hush-cut back with matching feathered outward-flicked tips
          ctx.beginPath();
          ctx.moveTo(20, 17);
          ctx.bezierCurveTo(12, 24, 9.5, 34, 13.5, 40.5);
          ctx.quadraticCurveTo(11, 44, 8.5, 46);
          ctx.quadraticCurveTo(11.5, 47.5, 15, 47);
          ctx.quadraticCurveTo(12, 51, 10, 54);
          ctx.quadraticCurveTo(14.5, 55.5, 18.5, 54);
          ctx.quadraticCurveTo(17.5, 58, 21, 59.5);
          ctx.quadraticCurveTo(29.5, 59.5, 40, 61.5);
          ctx.quadraticCurveTo(50.5, 59.5, 59, 59.5);
          ctx.quadraticCurveTo(62.5, 58, 61.5, 54);
          ctx.quadraticCurveTo(65.5, 55.5, 70, 54);
          ctx.quadraticCurveTo(68, 51, 65, 47);
          ctx.quadraticCurveTo(68.5, 47.5, 71.5, 46);
          ctx.quadraticCurveTo(69, 44, 66.5, 40.5);
          ctx.bezierCurveTo(70.5, 34, 68, 24, 60, 17);
          ctx.closePath();
          ctx.fillStyle = prof.hair;
          ctx.fill();
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = INK;
          ctx.stroke();

          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(20, 39);
          ctx.quadraticCurveTo(16.5, 44, 16, 46.5);
          ctx.moveTo(22.5, 47);
          ctx.quadraticCurveTo(20, 52, 20.5, 54.5);
          ctx.moveTo(60, 39);
          ctx.quadraticCurveTo(63.5, 44, 64, 46.5);
          ctx.moveTo(57.5, 47);
          ctx.quadraticCurveTo(60, 52, 59.5, 54.5);
          ctx.moveTo(29, 50);
          ctx.quadraticCurveTo(35, 54, 40, 54.5);
          ctx.quadraticCurveTo(45, 54, 51, 50);
          ctx.stroke();
        } else if (prof.hairStyle === 'nathan-lapu-lapu-hair') {
          // Lush dark-brown curly back hair w/ scalloped curls & crimson putong back tie
          ctx.beginPath();
          ctx.moveTo(18.5, 18.5);
          ctx.bezierCurveTo(10.5, 26, 10, 36.5, 13.5, 42.5);
          ctx.quadraticCurveTo(11, 47.5, 14.5, 52.5);
          ctx.quadraticCurveTo(19, 57, 25.5, 54.5);
          ctx.quadraticCurveTo(32.5, 58, 40, 55.5);
          ctx.quadraticCurveTo(47.5, 58, 54.5, 54.5);
          ctx.quadraticCurveTo(61, 57, 65.5, 52.5);
          ctx.quadraticCurveTo(69, 47.5, 66.5, 42.5);
          ctx.bezierCurveTo(70, 36.5, 69.5, 26, 61.5, 18.5);
          ctx.closePath();
          ctx.fillStyle = prof.hair;
          ctx.fill();
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.strokeStyle = '#4E372B';
          ctx.lineWidth = 1.45;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(22, 32);
          ctx.quadraticCurveTo(18, 41, 22, 49.5);
          ctx.moveTo(40, 30);
          ctx.quadraticCurveTo(38, 41, 40.5, 51);
          ctx.moveTo(58, 32);
          ctx.quadraticCurveTo(62, 41, 58, 49.5);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(19, 19);
          ctx.bezierCurveTo(14, 28, 14.5, 44, 18.5, 55);
          ctx.quadraticCurveTo(27, 59, 40, 58);
          ctx.quadraticCurveTo(53, 59, 61.5, 55);
          ctx.bezierCurveTo(65.5, 44, 66, 28, 61, 19);
          ctx.closePath();
          ctx.fillStyle = prof.hair;
          ctx.fill();
          ctx.lineWidth = 2.4;
          ctx.strokeStyle = INK;
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(255, 244, 224, 0.16)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(32, 20, 8, 0.4, 2.2);
        ctx.arc(48, 20, 8, 0.9, 2.7);
        ctx.stroke();
        if (prof.hairStyle === 'nathan-lapu-lapu-hair') {
          // Crimson putong band across back of head + center knot & dangling ribbon tails
          ctx.beginPath();
          ctx.moveTo(18.5, 19);
          ctx.quadraticCurveTo(40, 21.8, 61.5, 19);
          ctx.lineTo(61.5, 13.8);
          ctx.quadraticCurveTo(40, 16.4, 18.5, 13.8);
          ctx.closePath();
          ctx.fillStyle = '#DC2626';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = INK;
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(39, 19.5);
          ctx.lineTo(31.5, 31);
          ctx.lineTo(37, 30);
          ctx.lineTo(40, 20.5);
          ctx.closePath();
          ctx.fillStyle = '#B91C1C';
          ctx.fill();
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(41, 19.5);
          ctx.lineTo(48.5, 31);
          ctx.lineTo(43, 30);
          ctx.lineTo(40, 20.5);
          ctx.closePath();
          ctx.fillStyle = '#DC2626';
          ctx.fill();
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(40, 18.6, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = '#991B1B';
          ctx.fill();
          ctx.stroke();
        }
        if (prof.hairStyle === 'gehlee-pink-ribbon') {
          // Crimson ribbon bow mirrored to viewer's LEFT side on back view (matches right side on front view)
          ctx.save();
          ctx.translate(27, 12.5);
          ctx.rotate(-0.4);
          ctx.beginPath();
          ctx.moveTo(2, 1);
          ctx.lineTo(5, 11);
          ctx.lineTo(1, 9.5);
          ctx.lineTo(0, 1);
          ctx.closePath();
          ctx.fillStyle = '#DC2626';
          ctx.fill();
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-1, 1);
          ctx.lineTo(-6, 10.5);
          ctx.lineTo(-2, 9.5);
          ctx.lineTo(0.5, 1);
          ctx.closePath();
          ctx.fillStyle = '#E11D48';
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(5, -1, 5.8, 3.8, 0.22, 0, Math.PI * 2);
          ctx.fillStyle = '#E11D48';
          ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(-5, -1, 5.8, 3.8, -0.22, 0, Math.PI * 2);
          ctx.fillStyle = '#EF4444';
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, -0.5, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = '#B91C1C';
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        break;
      }
      case 'gehlee-ball-night': {
        // Glossy swirled dark high bun updo + large layered sheer-white floral rose bow on upper-right side + delicate nape hair wisps
        ctx.beginPath();
        ctx.ellipse(40, 20.5, 11.2, 9.8, 0, 0, Math.PI * 2);
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#524642';
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.arc(40, 20.5, 6.2, 0.2, Math.PI * 1.6);
        ctx.stroke();
        ctx.strokeStyle = '#6B5952';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(38, 17, 7, Math.PI * 1.15, Math.PI * 1.65);
        ctx.stroke();

        // Large layered sheer-white floral rose bow positioned on upper-right side (3D consistent w/ front upper-left)
        ctx.save();
        ctx.translate(54.5, 13.5);
        ctx.rotate(0.45);
        ctx.fillStyle = 'rgba(241, 245, 249, 0.94)';
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.85)';
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(-2, 0);
        ctx.bezierCurveTo(-13, -9, -17.5, 1.5, -8, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(2, 0);
        ctx.bezierCurveTo(13.5, -10, 17.5, 1.5, 7.8, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        for (const [px, py, rx, ry, rot] of [
          [-4.2, -1.2, 4.5, 3, -0.3],
          [4.2, -1.2, 4.5, 3, 0.3],
          [0, 1.8, 4.3, 2.8, 0],
        ]) {
          ctx.beginPath();
          ctx.ellipse(px, py, rx, ry, rot, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = '#E2E8F0';
        ctx.beginPath();
        ctx.arc(0, -0.2, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Delicate wispy nape tendrils framing ears
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.moveTo(25, 34);
        ctx.quadraticCurveTo(21, 41, 24.5, 45);
        ctx.moveTo(55, 34);
        ctx.quadraticCurveTo(59, 41, 55.5, 45);
        ctx.stroke();
        break;
      }
      case 'braid-waves': {
        ctx.beginPath();
        ctx.moveTo(19, 19);
        ctx.bezierCurveTo(14.5, 28, 15, 44, 18.5, 55.5);
        ctx.quadraticCurveTo(27, 58.5, 40, 57);
        ctx.quadraticCurveTo(53, 58.5, 61.5, 55.5);
        ctx.bezierCurveTo(65, 44, 65.5, 28, 61, 19);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#9A6B3B';
        ctx.fillRect(21, 50, 9, 5);
        ctx.fillRect(50, 50, 9, 5);
        break;
      }
      case 'straight-long': {
        ctx.beginPath();
        ctx.moveTo(20, 19);
        ctx.bezierCurveTo(16.5, 30, 16.5, 46, 18.5, 58.5);
        ctx.quadraticCurveTo(29, 60.5, 40, 60);
        ctx.quadraticCurveTo(51, 60.5, 61.5, 58.5);
        ctx.bezierCurveTo(63.5, 46, 63.5, 30, 60, 19);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'lans-uchiha-hyuga-hair': {
        // Long dark brown flowing back hair + horizontal Konoha headband with centered knot & twin dangling tails
        ctx.beginPath();
        ctx.moveTo(19.5, 18.5);
        ctx.bezierCurveTo(14.5, 30, 14.2, 46, 17.8, 59.5);
        ctx.quadraticCurveTo(26, 61.5, 40, 60.5);
        ctx.quadraticCurveTo(54, 61.5, 62.2, 59.5);
        ctx.bezierCurveTo(65.8, 46, 65.5, 30, 60.5, 18.5);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Glossy warm-brown hair sheen lines
        ctx.strokeStyle = '#5A3D30';
        ctx.lineWidth = 1.3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(24, 34);
        ctx.quadraticCurveTo(22.5, 45, 25, 54.5);
        ctx.moveTo(56, 34);
        ctx.quadraticCurveTo(57.5, 45, 55, 54.5);
        ctx.moveTo(40, 34);
        ctx.lineTo(40, 56);
        ctx.stroke();

        // Dark charcoal Konoha headband wrapped horizontally across back of head
        ctx.beginPath();
        ctx.moveTo(19.2, 16.5);
        ctx.quadraticCurveTo(40, 21.8, 60.8, 16.5);
        ctx.lineTo(61, 22.8);
        ctx.quadraticCurveTo(40, 27.6, 19, 22.8);
        ctx.closePath();
        ctx.fillStyle = '#2D323B';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#181A20';
        ctx.stroke();

        // Twin dangling flared cloth headband tails behind knot
        ctx.beginPath();
        ctx.moveTo(38.2, 23.2);
        ctx.quadraticCurveTo(32.5, 28, 30.8, 34.8);
        ctx.lineTo(36.2, 33.4);
        ctx.quadraticCurveTo(38.4, 28.5, 40, 24.5);
        ctx.closePath();
        ctx.fillStyle = '#252A33';
        ctx.fill();
        ctx.lineWidth = 1.7;
        ctx.strokeStyle = '#181A20';
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(41.8, 23.2);
        ctx.quadraticCurveTo(47.5, 28, 49.2, 34.8);
        ctx.lineTo(43.8, 33.4);
        ctx.quadraticCurveTo(41.6, 28.5, 40, 24.5);
        ctx.closePath();
        ctx.fillStyle = '#2D323B';
        ctx.fill();
        ctx.lineWidth = 1.7;
        ctx.strokeStyle = '#181A20';
        ctx.stroke();

        // Center cloth knot
        ctx.beginPath();
        ctx.ellipse(40, 22.4, 3.6, 3.1, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#333944';
        ctx.fill();
        ctx.lineWidth = 1.7;
        ctx.strokeStyle = '#181A20';
        ctx.stroke();
        break;
      }
      case 'blonde-ponytail': {
        // Crown tie + thick blonde ponytail down the center-back
        ctx.beginPath();
        ctx.ellipse(40, 39, 10.5, 17.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#DFC487';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 35, 22, 10, 5, 2.5);
        ctx.fillStyle = '#FDE68A';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.stroke();
        break;
      }
      case 'high-side-ponytail': {
        // Victoria replacement: long dark wavy back hair + crisp white headband
        ctx.beginPath();
        ctx.moveTo(19, 19);
        ctx.bezierCurveTo(13.5, 29, 13.5, 46, 18.5, 57.5);
        ctx.quadraticCurveTo(29, 60.5, 40, 59.5);
        ctx.quadraticCurveTo(51, 60.5, 61.5, 57.5);
        ctx.bezierCurveTo(66.5, 46, 66.5, 29, 61, 19);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Thick white headband arc visible across back crown
        ctx.beginPath();
        ctx.moveTo(20, 22);
        ctx.quadraticCurveTo(40, 12, 60, 22);
        ctx.lineTo(59, 16);
        ctx.quadraticCurveTo(40, 6.5, 21, 16);
        ctx.closePath();
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'bob': {
        ctx.beginPath();
        ctx.moveTo(19, 19);
        ctx.bezierCurveTo(16, 27, 16.5, 37, 20.5, 43.5);
        ctx.quadraticCurveTo(29, 46, 40, 45.5);
        ctx.quadraticCurveTo(51, 46, 59.5, 43.5);
        ctx.bezierCurveTo(63.5, 37, 64, 27, 61, 19);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'pixie-part': {
        // Feminine layered pixie-bob nape tapering cleanly above the collar
        ctx.beginPath();
        ctx.moveTo(20, 22);
        ctx.bezierCurveTo(17, 29, 18.5, 37, 24, 42.5);
        ctx.quadraticCurveTo(32, 44.5, 40, 44);
        ctx.quadraticCurveTo(48, 44.5, 56, 42.5);
        ctx.bezierCurveTo(61.5, 37, 63, 29, 60, 22);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 244, 224, 0.16)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(40, 23, 10, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        break;
      }
      case 'mikee-christmas-yoga': {
        // Tapered pixie-bob nape + back of Santa hat with fluffy white trim & dangling pom-pom
        ctx.beginPath();
        ctx.moveTo(20, 22);
        ctx.bezierCurveTo(17, 29, 18.5, 37, 24, 42.5);
        ctx.quadraticCurveTo(32, 44.5, 40, 44);
        ctx.quadraticCurveTo(48, 44.5, 56, 42.5);
        ctx.bezierCurveTo(61.5, 37, 63, 29, 60, 22);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(18, 20);
        ctx.bezierCurveTo(18, 3, 32, -4, 46, -1);
        ctx.bezierCurveTo(57, 2, 63, 14, 62, 23);
        ctx.lineTo(56, 21);
        ctx.quadraticCurveTo(51, 13, 42, 13);
        ctx.closePath();
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(17, 19);
        ctx.quadraticCurveTo(25, 14, 33, 17);
        ctx.quadraticCurveTo(40, 13, 47, 17);
        ctx.quadraticCurveTo(55, 14, 62, 19);
        ctx.quadraticCurveTo(63, 24, 57, 24);
        ctx.quadraticCurveTo(49, 20, 40, 22);
        ctx.quadraticCurveTo(31, 20, 22, 24);
        ctx.quadraticCurveTo(16, 24, 17, 19);
        ctx.closePath();
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(63, 26, 4.8, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      }
      case 'nathan-headband': {
        // Yellow headband wrap + tail + low bun at back
        ctx.beginPath();
        ctx.ellipse(24, 38, 7.5, 8.5, 0.2, 0, Math.PI * 2);
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(19, 25);
        ctx.quadraticCurveTo(40, 19, 61, 25);
        ctx.lineTo(61, 18);
        ctx.quadraticCurveTo(40, 12, 19, 18);
        ctx.closePath();
        ctx.fillStyle = '#FACC15';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(20, 23);
        ctx.lineTo(12, 29);
        ctx.lineTo(18, 32);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'race-spiky-fade': {
        // Tapered nape fade + top spikes
        roundRectPath(ctx, 25, 34, 30, 10, 4);
        ctx.fillStyle = '#574A43';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 244, 224, 0.14)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(40, 21, 9, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        break;
      }
      case 'race-disappointed-hair': {
        // Smooth dark brown swept short back hair with subtle highlight arc
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#5E473B';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(40, 22, 10, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
        ctx.strokeStyle = '#2B1B12';
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(32, 34);
        ctx.quadraticCurveTo(36, 40, 40, 41);
        ctx.quadraticCurveTo(44, 40, 48, 34);
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'gehlee-kpop-buns': {
        // Odango Mini / Cute Double Space Buns (back):
        // Twin top buns with ALL back hair swept upward cleanly — zero tail or shoulder strands!
        this.drawKpopSpaceBun(ctx, 18.5, 8.5, 1, prof.hair);
        this.drawKpopSpaceBun(ctx, 61.5, 8.5, -1, prof.hair);

        // Skull-hugging rounded crown & high tapered nape (leaves neck & collar exposed!)
        ctx.beginPath();
        ctx.moveTo(19.5, 24);
        ctx.bezierCurveTo(18.5, 12.5, 27.5, 7.5, 40, 7.5);
        ctx.bezierCurveTo(52.5, 7.5, 61.5, 12.5, 60.5, 24);
        ctx.bezierCurveTo(60.5, 34, 54.5, 40, 40, 42.5);
        ctx.bezierCurveTo(25.5, 40, 19.5, 34, 19.5, 24);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();

        // Warm nape cel-shade curve hugging the hairline
        ctx.beginPath();
        ctx.moveTo(22.5, 33.5);
        ctx.quadraticCurveTo(40, 40.5, 57.5, 33.5);
        ctx.bezierCurveTo(53.5, 40.5, 46, 42.2, 40, 42.5);
        ctx.bezierCurveTo(34, 42.2, 26.5, 40.5, 22.5, 33.5);
        ctx.closePath();
        ctx.fillStyle = '#ECE0A8';
        ctx.fill();

        // Crisp outer ink outline
        ctx.beginPath();
        ctx.moveTo(19.5, 24);
        ctx.bezierCurveTo(18.5, 12.5, 27.5, 7.5, 40, 7.5);
        ctx.bezierCurveTo(52.5, 7.5, 61.5, 12.5, 60.5, 24);
        ctx.bezierCurveTo(60.5, 34, 54.5, 40, 40, 42.5);
        ctx.bezierCurveTo(25.5, 40, 19.5, 34, 19.5, 24);
        ctx.closePath();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Clean center part down the scalp
        ctx.strokeStyle = 'rgba(59,38,29,0.52)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(40, 7.8);
        ctx.lineTo(40, 41.8);
        ctx.stroke();

        // Upward-swept hair-gathering curves converging from nape into left & right space buns
        ctx.strokeStyle = '#DFD090';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(35, 39.5);
        ctx.quadraticCurveTo(27, 29, 23, 15);
        ctx.moveTo(37.5, 37);
        ctx.quadraticCurveTo(32, 26, 26.5, 13.5);
        ctx.moveTo(45, 39.5);
        ctx.quadraticCurveTo(53, 29, 57, 15);
        ctx.moveTo(42.5, 37);
        ctx.quadraticCurveTo(48, 26, 53.5, 13.5);
        ctx.stroke();
        break;
      }
      case 'gehlee-princess-cap': {
        // Revamped Classic Gehlee layered Korean hush-cut hair under royal blue backwards cap (matches ref)
        ctx.beginPath();
        ctx.moveTo(20, 17);
        ctx.bezierCurveTo(12, 24, 9.5, 34, 13.5, 40.5);
        ctx.quadraticCurveTo(11, 44, 8.5, 46);
        ctx.quadraticCurveTo(11.5, 47.5, 15, 47);
        ctx.quadraticCurveTo(12, 51, 10, 54);
        ctx.quadraticCurveTo(14.5, 55.5, 18.5, 54);
        ctx.quadraticCurveTo(17.5, 58, 21, 59.5);
        ctx.quadraticCurveTo(29.5, 59.5, 40, 61.5);
        ctx.quadraticCurveTo(50.5, 59.5, 59, 59.5);
        ctx.quadraticCurveTo(62.5, 58, 61.5, 54);
        ctx.quadraticCurveTo(65.5, 55.5, 70, 54);
        ctx.quadraticCurveTo(68, 51, 65, 47);
        ctx.quadraticCurveTo(68.5, 47.5, 71.5, 46);
        ctx.quadraticCurveTo(69, 44, 66.5, 40.5);
        ctx.bezierCurveTo(70.5, 34, 68, 24, 60, 17);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(20, 39);
        ctx.quadraticCurveTo(16.5, 44, 16, 46.5);
        ctx.moveTo(22.5, 47);
        ctx.quadraticCurveTo(20, 52, 20.5, 54.5);
        ctx.moveTo(60, 39);
        ctx.quadraticCurveTo(63.5, 44, 64, 46.5);
        ctx.moveTo(57.5, 47);
        ctx.quadraticCurveTo(60, 52, 59.5, 54.5);
        ctx.moveTo(29, 50);
        ctx.quadraticCurveTo(35, 54, 40, 54.5);
        ctx.quadraticCurveTo(45, 54, 51, 50);
        ctx.stroke();

        // Top cap button + Widened & lowered royal blue cap crown & backwards brim sitting flush over hair
        ctx.beginPath();
        ctx.arc(40, 2.2, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#1D4ED8';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(40, 20.2, 24.5, 14.8, 0, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fillStyle = '#1D4ED8';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(40, 23.6, 24, 6.6, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#2563EB';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'allen-bald': {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(33, 19, 6.5, Math.PI * 1.1, Math.PI * 1.65);
        ctx.stroke();
        break;
      }
      case 'primo-shaggy':
      case 'primo-rizal-hair':
      case 'primo-presidente-hair':
      case 'eugene-wolfcut':
      case 'allen-curtain':
      case 'anthony-part':
      case 'robbie-swept':
      case 'ethan-wavy-part':
      case 'calix-parted':
      case 'raheel-tousled':
      case 'andrei-buzz': {
        // Short tapered male back cut
        ctx.strokeStyle = 'rgba(255, 244, 224, 0.14)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(40, 21, 10, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        break;
      }
      case 'gehlee-princess-tiara': {
        // Sculpted platinum blonde swept crown + twisted low chignon bun + flowing wavy ponytail sweeping RIGHT (matches 4-way sheet!)
        ctx.save();
        ctx.lineCap = 'round';
        // Subtle crown highlight sheen arcs + converging swept-back strand lines into low bun
        ctx.strokeStyle = '#FFFDF0';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(27.5, 13.5);
        ctx.quadraticCurveTo(33.5, 9.5, 39, 12.2);
        ctx.moveTo(52.5, 13.5);
        ctx.quadraticCurveTo(46.5, 9.5, 41, 12.2);
        ctx.stroke();
        ctx.strokeStyle = '#C9AD75';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(40, 8.2);
        ctx.lineTo(40, 22);
        ctx.moveTo(29, 16);
        ctx.quadraticCurveTo(26, 26, 33, 33);
        ctx.moveTo(51, 16);
        ctx.quadraticCurveTo(54, 26, 47, 33);
        ctx.moveTo(24.5, 23);
        ctx.quadraticCurveTo(24, 34, 31.5, 38.5);
        ctx.moveTo(55.5, 23);
        ctx.quadraticCurveTo(56, 34, 48.5, 38.5);
        ctx.stroke();
        ctx.restore();
        // Flowing wavy blonde side ponytail emerging from beneath bun sweeping diagonally viewer-RIGHT
        ctx.beginPath();
        ctx.moveTo(35.5, 36.5);
        ctx.bezierCurveTo(35, 44, 41.5, 47, 48.5, 47.5);
        ctx.bezierCurveTo(53.5, 48, 56.5, 49.5, 58, 51.8);
        ctx.bezierCurveTo(57.2, 47.5, 55, 44.2, 51.2, 41.8);
        ctx.bezierCurveTo(51, 38.5, 48.2, 35.5, 44.5, 34.8);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#C9AD75';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(39.5, 40);
        ctx.quadraticCurveTo(44.5, 43.2, 50.5, 42.6);
        ctx.moveTo(43.5, 44.8);
        ctx.quadraticCurveTo(49.5, 46.8, 54.5, 48.2);
        ctx.stroke();
        ctx.strokeStyle = '#FFFDF0';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(40.5, 38.5);
        ctx.quadraticCurveTo(46, 40, 50.5, 44);
        ctx.stroke();
        ctx.restore();
        // Big sculpted twisted rose-like low chignon bun centered at nape
        ctx.beginPath();
        ctx.ellipse(40, 32, 10.6, 9.4, -0.08, 0, Math.PI * 2);
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.15;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.save();
        ctx.lineCap = 'round';
        // Soft sculpted swirl coils inside the bun
        ctx.strokeStyle = '#C9AD75';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(40, 32, 6.2, 0.2, 3.8);
        ctx.moveTo(35.8, 28);
        ctx.quadraticCurveTo(41, 24.5, 45.8, 29.8);
        ctx.moveTo(37, 35.5);
        ctx.quadraticCurveTo(42.5, 37.8, 45.5, 32.5);
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.1;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(40, 32, 3.5, 0.6, 4.4);
        ctx.stroke();
        ctx.globalAlpha = 0.92;
        ctx.strokeStyle = '#FFFDF0';
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.arc(39.4, 30.8, 6.8, Math.PI * 1.12, Math.PI * 1.78);
        ctx.stroke();
        ctx.restore();
        // Filigree champagne-gold tiara peeking cleanly above crown
        this.drawGoldTiara(ctx, 40, 9.2, 0.88);
        break;
      }
      case 'gehlee-majorette-hat': {
        // Smooth combed back nape strands converging into symmetrical feathered wavy low twin pigtails (no red bows)
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#755440';
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(34, 22);
        ctx.quadraticCurveTo(28, 30, 22, 33.5);
        ctx.moveTo(46, 22);
        ctx.quadraticCurveTo(52, 30, 58, 33.5);
        ctx.moveTo(40, 21);
        ctx.lineTo(40, 39);
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(31, 35);
        ctx.quadraticCurveTo(34, 40, 40, 41);
        ctx.quadraticCurveTo(46, 40, 49, 35);
        ctx.stroke();
        ctx.restore();
        for (const side of [-1, 1] as const) {
          ctx.beginPath();
          ctx.moveTo(40 + side * 19.5, 28.5);
          ctx.bezierCurveTo(40 + side * 26.5, 29.8, 40 + side * 29.8, 36, 40 + side * 29, 42);
          ctx.bezierCurveTo(40 + side * 28.6, 45.4, 40 + side * 31.8, 48.2, 40 + side * 31.5, 51.4);
          ctx.bezierCurveTo(40 + side * 28.2, 51.6, 40 + side * 25.8, 50, 40 + side * 24.2, 47.8);
          ctx.bezierCurveTo(40 + side * 25.5, 50.8, 40 + side * 25, 54.4, 40 + side * 21.8, 56.2);
          ctx.bezierCurveTo(40 + side * 19, 53.4, 40 + side * 18, 48.8, 40 + side * 18.4, 44.2);
          ctx.bezierCurveTo(40 + side * 16.4, 41.5, 40 + side * 16.2, 36.2, 40 + side * 17.6, 31.6);
          ctx.closePath();
          ctx.fillStyle = prof.hair;
          ctx.fill();
          ctx.lineWidth = 2.15;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.save();
          ctx.lineCap = 'round';
          ctx.strokeStyle = '#755440';
          ctx.lineWidth = 1.45;
          ctx.beginPath();
          ctx.moveTo(40 + side * 22.8, 32.8);
          ctx.quadraticCurveTo(40 + side * 26, 39, 40 + side * 24.5, 45);
          ctx.quadraticCurveTo(40 + side * 26.8, 49, 40 + side * 27.8, 50.6);
          ctx.moveTo(40 + side * 21, 34.5);
          ctx.quadraticCurveTo(40 + side * 22.2, 42, 40 + side * 21.2, 51.8);
          ctx.stroke();
          ctx.globalAlpha = 0.65;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(40 + side * 19.2, 32.6);
          ctx.quadraticCurveTo(40 + side * 21.6, 39.8, 40 + side * 20, 47.2);
          ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(40 + side * 20.5, 28.8);
          ctx.quadraticCurveTo(40 + side * 19, 31, 40 + side * 17.6, 33.4);
          ctx.stroke();
          ctx.restore();
        }
        this.drawShakoHat(ctx, 40, 14.5, 'back');
        break;
      }
      case 'gehlee-unicorn-hood': {
        this.drawUnicornHood(ctx, 'back');
        break;
      }
      case 'eugene-george-hood': {
        this.drawPigHood(ctx, 'back', true);
        break;
      }
      case 'nicole-peppa-hood': {
        this.drawPigHood(ctx, 'back', false);
        break;
      }
      case 'ethan-dino-hood': {
        this.drawDinoHood(ctx, 'back', '#3B82F6', '#BFDBFE');
        break;
      }
      case 'calix-dino-hood': {
        this.drawDinoHood(ctx, 'back', '#4ADE80', '#FACC15');
        break;
      }
      case 'eugene-dolphin-hood': {
        this.drawDolphinHood(ctx, 'back');
        break;
      }
      case 'eugene-salmon-hood': {
        this.drawSalmonHood(ctx, 'back');
        break;
      }
      case 'andrei-godzilla-hood': {
        this.drawGodzillaHood(ctx, 'back');
        break;
      }
      case 'anthony-fairy-crown': {
        ctx.strokeStyle = 'rgba(255, 244, 224, 0.14)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(40, 21, 10, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        this.drawFlowerCrown(ctx, 40, 12, 'back');
        break;
      }
      case 'daniela-ponytail-glasses': {
        // Detailed swept-up back hair + long cascading wavy ponytail with dark tie & glossy strands
        ctx.save();
        ctx.lineCap = 'round';

        // Rich pulled-up hair strands sweeping from nape, behind ears & temples into crown tie
        ctx.strokeStyle = '#24150F';
        ctx.lineWidth = 1.3;
        const gatherDark: Array<[number, number, number, number, number, number]> = [
          [24.5, 36.5, 30.5, 28, 35.5, 19.5],
          [32, 41.5, 35.5, 31.5, 38.2, 20.5],
          [48, 41.5, 44.5, 31.5, 41.8, 20.5],
          [55.5, 36.5, 49.5, 28, 44.5, 19.5],
          [22.5, 21, 29, 17, 36, 17.5],
          [57.5, 21, 51, 17, 44, 17.5],
        ];
        for (const [x0, y0, cx, cy, x1, y1] of gatherDark) {
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.quadraticCurveTo(cx, cy, x1, y1);
          ctx.stroke();
        }

        // Soft warm-brown crown highlight sheen arcs
        ctx.strokeStyle = '#6A483B';
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.moveTo(27.5, 13);
        ctx.quadraticCurveTo(40, 7.8, 52.5, 13);
        ctx.moveTo(25.5, 30.5);
        ctx.quadraticCurveTo(30.5, 24.5, 35, 19.2);
        ctx.moveTo(54.5, 30.5);
        ctx.quadraticCurveTo(49.5, 24.5, 45, 19.2);
        ctx.stroke();

        // Peeking loose front face-framing wisps behind upper ears
        ctx.fillStyle = prof.hair;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        for (const sx of [-1, 1] as const) {
          ctx.beginPath();
          ctx.moveTo(40 + sx * 19.5, 25);
          ctx.bezierCurveTo(40 + sx * 23, 29.5, 40 + sx * 23.2, 35, 40 + sx * 21.2, 39.2);
          ctx.quadraticCurveTo(40 + sx * 19.6, 35, 40 + sx * 18.8, 29.2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Black elastic scrunchie / hair tie band at upper-back crown
        roundRectPath(ctx, 32.8, 13.5, 14.4, 6.2, 3.1);
        ctx.fillStyle = '#18181B';
        ctx.fill();
        ctx.lineWidth = 1.9;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Long full layered wavy ponytail cascading down past neck & upper back
        ctx.beginPath();
        ctx.moveTo(34.5, 17.5);
        ctx.bezierCurveTo(25.5, 24.5, 24.2, 38.5, 29.2, 49.5);
        ctx.quadraticCurveTo(31.2, 54.8, 35.6, 56.5);
        ctx.quadraticCurveTo(37.6, 54, 38.6, 51.6);
        ctx.quadraticCurveTo(40, 56.8, 40, 59.2);
        ctx.quadraticCurveTo(42.2, 56.8, 43.4, 52);
        ctx.quadraticCurveTo(45.2, 55.2, 48.6, 54.8);
        ctx.bezierCurveTo(55.8, 43.2, 54.8, 25.2, 45.5, 17.5);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Deeper shadow shading inside the lower ponytail curve
        ctx.save();
        ctx.clip();
        ctx.fillStyle = 'rgba(28, 15, 10, 0.34)';
        ctx.beginPath();
        ctx.moveTo(22, 41);
        ctx.quadraticCurveTo(40, 45.5, 58, 40);
        ctx.lineTo(58, 62);
        ctx.lineTo(22, 62);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Flowing glossy highlights & strand grooves down the long ponytail
        ctx.strokeStyle = '#6A483B';
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.moveTo(36.2, 21.5);
        ctx.bezierCurveTo(30.8, 30.5, 31.2, 41, 35, 50.8);
        ctx.moveTo(43.8, 21.5);
        ctx.bezierCurveTo(49.2, 30.5, 48.8, 41, 45, 50.8);
        ctx.stroke();

        ctx.strokeStyle = '#8A6352';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(34.5, 25.8);
        ctx.quadraticCurveTo(40, 28.4, 45.5, 25.8);
        ctx.stroke();

        ctx.strokeStyle = '#24150F';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(40, 20.5);
        ctx.bezierCurveTo(38.2, 31.5, 41.8, 42.5, 40, 54.5);
        ctx.moveTo(37.2, 24);
        ctx.bezierCurveTo(34.2, 33, 35.4, 43, 37.8, 50);
        ctx.moveTo(42.8, 24);
        ctx.bezierCurveTo(45.8, 33, 44.6, 43, 42.2, 50);
        ctx.stroke();

        ctx.restore();
        break;
      }
      case 'victoria-josephine-hair': {
        // Full cascading long wavy espresso back hair covering upper back down to scalloped curls + half-up twisted crown gather
        ctx.beginPath();
        ctx.moveTo(19, 18);
        ctx.bezierCurveTo(13, 27, 11.5, 39, 15, 48.5);
        ctx.quadraticCurveTo(13.5, 53.5, 18, 56.2);
        ctx.quadraticCurveTo(23.5, 58.2, 29.5, 55.2);
        ctx.quadraticCurveTo(35, 58.2, 40, 56);
        ctx.quadraticCurveTo(45, 58.2, 50.5, 55.2);
        ctx.quadraticCurveTo(56.5, 58.2, 62, 56.2);
        ctx.quadraticCurveTo(66.5, 53.5, 65, 48.5);
        ctx.bezierCurveTo(68.5, 39, 67, 27, 61, 18);
        ctx.closePath();
        ctx.fillStyle = prof.hair;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.save();
        ctx.lineCap = 'round';
        // Half-up twisted crown gather bands sweeping cleanly from temples to center clasp
        ctx.fillStyle = prof.hair;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.moveTo(21.5, 22.5);
        ctx.quadraticCurveTo(30.5, 26.5, 40, 25);
        ctx.quadraticCurveTo(49.5, 26.5, 58.5, 22.5);
        ctx.quadraticCurveTo(50, 30.5, 40, 29);
        ctx.quadraticCurveTo(30, 30.5, 21.5, 22.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glossy espresso sheen arcs & flowing wavy curl creases
        ctx.strokeStyle = '#5C4335';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(28, 16.5);
        ctx.quadraticCurveTo(40, 11.5, 52, 16.5);
        ctx.moveTo(24.5, 35.5);
        ctx.quadraticCurveTo(21.5, 44.5, 25, 51.5);
        ctx.moveTo(40, 34);
        ctx.quadraticCurveTo(38, 43.5, 40.5, 52);
        ctx.moveTo(55.5, 35.5);
        ctx.quadraticCurveTo(58.5, 44.5, 55, 51.5);
        ctx.stroke();

        ctx.strokeStyle = '#251812';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(31, 32);
        ctx.quadraticCurveTo(28.5, 42.5, 31.5, 52.5);
        ctx.moveTo(49, 32);
        ctx.quadraticCurveTo(51.5, 42.5, 48.5, 52.5);
        ctx.stroke();
        ctx.restore();
        break;
      }
    }
  }

  private drawHousemateOutfitBack(
    ctx: CanvasRenderingContext2D,
    prof: HousemateEntity['profile'],
  ): void {
    switch (prof.outfitStyle) {
      case 'cardigan-jeans': {
        roundRectPath(ctx, 25, 48, 30, 20, 5);
        ctx.fillStyle = '#E12D39';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 25, 65, 30, 10, 4);
        ctx.fillStyle = '#3E5C82';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'gehlee-kpop-idol': {
        // Midriff peek
        roundRectPath(ctx, 27, 58, 26, 9, 2);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        // Cropped pastel pink hoodie + lower shade + resting pink hood fold
        roundRectPath(ctx, 25, 48, 30, 13.5, 5);
        ctx.fillStyle = '#FCE7F3';
        ctx.fill();
        ctx.fillStyle = '#F5CFE3';
        ctx.fillRect(26, 58, 28, 3);
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(28, 49);
        ctx.quadraticCurveTo(40, 60, 52, 49);
        ctx.quadraticCurveTo(48, 43, 40, 44);
        ctx.quadraticCurveTo(32, 43, 28, 49);
        ctx.closePath();
        ctx.fillStyle = '#FCE7F3';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(59,38,29,0.28)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(40, 44);
        ctx.lineTo(40, 55);
        ctx.stroke();
        // Pleated pastel pink skirt + baby-blue waistband + pleats
        ctx.beginPath();
        ctx.moveTo(25.5, 65);
        ctx.lineTo(54.5, 65);
        ctx.lineTo(57, 75.5);
        ctx.quadraticCurveTo(40, 78, 23, 75.5);
        ctx.closePath();
        ctx.fillStyle = '#FCE7F3';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(26, 65.5, 28, 3.2);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(26, 65.5, 28, 3.2);
        ctx.strokeStyle = 'rgba(59,38,29,0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(33, 69);
        ctx.lineTo(31.5, 75.5);
        ctx.moveTo(47, 69);
        ctx.lineTo(48.5, 75.5);
        ctx.stroke();
        break;
      }
      case 'gehlee-princess-pareh': {
        // Back of blue & white plaid flannel shirt + dark denim jeans
        roundRectPath(ctx, 24, 48, 32, 20, 5);
        ctx.fillStyle = '#93C5FD';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(32, 49, 4, 18);
        ctx.fillRect(45, 49, 4, 18);
        ctx.fillRect(25.5, 55, 29, 3.2);
        ctx.fillStyle = '#3B82F6';
        ctx.fillRect(25.5, 61, 29, 2.5);
        roundRectPath(ctx, 25, 65, 30, 10, 4);
        ctx.fillStyle = '#3E5C82';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'patchwork-halter': {
        roundRectPath(ctx, 26, 65, 28, 10, 3);
        ctx.fillStyle = '#4B6B94';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(27, 52);
        ctx.lineTo(53, 52);
        ctx.lineTo(57, 68);
        ctx.lineTo(23, 68);
        ctx.closePath();
        ctx.fillStyle = '#C084FC';
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FB923C';
        ctx.fillRect(28, 53, 12, 8);
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(40, 53, 12, 8);
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(35, 47);
        ctx.lineTo(40, 52);
        ctx.lineTo(45, 47);
        ctx.stroke();
        break;
      }
      case 'shirt-tie': {
        roundRectPath(ctx, 25, 48, 30, 17, 5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 25, 64, 30, 11, 4);
        ctx.fillStyle = '#374151';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'teal-tunic': {
        roundRectPath(ctx, 24, 48, 32, 29, 7);
        ctx.fillStyle = '#0F4C4C';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'pink-dress': {
        ctx.beginPath();
        ctx.moveTo(27, 50);
        ctx.lineTo(53, 50);
        ctx.lineTo(58, 76);
        ctx.lineTo(22, 76);
        ctx.closePath();
        ctx.fillStyle = '#FBCFE8';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#F472B6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(30, 47);
        ctx.lineTo(30, 51);
        ctx.moveTo(50, 47);
        ctx.lineTo(50, 51);
        ctx.stroke();
        break;
      }
      case 'white-jumpsuit': {
        roundRectPath(ctx, 25, 48, 30, 27, 6);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(25, 62);
        ctx.lineTo(55, 62);
        ctx.stroke();
        break;
      }
      case 'tee-khaki': {
        roundRectPath(ctx, 25, 48, 30, 17, 5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 25, 63, 30, 12, 4);
        ctx.fillStyle = '#D6C3A5';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'gold-coord': {
        roundRectPath(ctx, 26, 51, 28, 13, 4);
        ctx.fillStyle = '#D4A738';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 25, 65, 30, 10, 4);
        ctx.fillStyle = '#C99B2B';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'white-halter-dress': {
        // Victoria classic replacement back: black shorts + black top w/ white ruffled upper band
        roundRectPath(ctx, 25, 64, 30, 11.5, 4);
        ctx.fillStyle = '#1E242D';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 25, 49, 30, 18, 4.5);
        ctx.fillStyle = '#1E242D';
        ctx.fill();
        ctx.stroke();
        roundRectPath(ctx, 24, 47.5, 32, 6.2, 3);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.1;
        ctx.stroke();
        break;
      }
      case 'pink-tube-dress': {
        // Bare upper shoulders/back + strapless dusty-pink dress
        roundRectPath(ctx, 28, 47, 24, 6, 3);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(27, 52);
        ctx.lineTo(53, 52);
        ctx.lineTo(57, 76);
        ctx.lineTo(23, 76);
        ctx.closePath();
        ctx.fillStyle = '#DDA5AA';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'rams-tee-jeans': {
        roundRectPath(ctx, 25, 48, 30, 18, 5);
        ctx.fillStyle = '#2563EB';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 25, 64, 30, 11, 4);
        ctx.fillStyle = '#3B5B8C';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'red-hoodie-cross': {
        roundRectPath(ctx, 24, 48, 32, 20, 6);
        ctx.fillStyle = '#B9504D';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 25, 65, 30, 10, 4);
        ctx.fillStyle = '#33353A';
        ctx.fill();
        ctx.stroke();
        // Hoodie back hood fold
        roundRectPath(ctx, 29, 46, 22, 10, 4);
        ctx.fillStyle = '#993D3A';
        ctx.fill();
        ctx.lineWidth = 1.9;
        ctx.stroke();
        break;
      }
      case 'white-sweatshirt-cross': {
        roundRectPath(ctx, 24, 48, 32, 19, 6);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 25, 65, 30, 10, 4);
        ctx.fillStyle = '#33353A';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'ringer-tee-denim': {
        roundRectPath(ctx, 25, 48, 30, 17, 5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 25, 63, 30, 12, 4);
        ctx.fillStyle = '#314B6E';
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#27272A';
        ctx.fillRect(25, 63, 30, 3.5);
        break;
      }
      case 'brown-bomber-tee': {
        roundRectPath(ctx, 24, 48, 32, 19, 6);
        ctx.fillStyle = '#9C6B49';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 25, 65, 30, 10, 4);
        ctx.fillStyle = '#33353A';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'white-tank-pants': {
        roundRectPath(ctx, 27, 47, 26, 6, 3);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        roundRectPath(ctx, 26, 48, 28, 18, 5);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 25, 64, 30, 11, 4);
        ctx.fillStyle = '#2D333F';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'black-tee-pants': {
        roundRectPath(ctx, 25, 48, 30, 18, 5);
        ctx.fillStyle = '#1F2024';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 25, 64, 30, 11, 4);
        ctx.fillStyle = '#33353A';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'black-longsleeve-white-pants': {
        roundRectPath(ctx, 24, 48, 32, 19, 6);
        ctx.fillStyle = '#1F2024';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 25, 64, 30, 11, 4);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'nathan-papa-geng-geng': {
        ctx.beginPath();
        ctx.moveTo(25, 48);
        ctx.lineTo(55, 48);
        ctx.lineTo(59, 78);
        ctx.quadraticCurveTo(40, 82, 21, 78);
        ctx.closePath();
        ctx.fillStyle = '#F8F5EE';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 24, 63.5, 32, 4, 1.5);
        ctx.fillStyle = '#C8A878';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.stroke();
        break;
      }
      case 'gehlee-ball-night': {
        // Bare open back + delicate shoulder blade contours + sparkling ice-silver scoop gown + white heels + full horizontal iridescent rainbow shawl & ribbon tails
        roundRectPath(ctx, 25.5, 47.5, 29, 18.5, 6);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Delicate shoulder blade & center back contours
        ctx.strokeStyle = 'rgba(180, 110, 75, 0.42)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(31.5, 51.5);
        ctx.quadraticCurveTo(33.5, 55.2, 32.5, 58);
        ctx.moveTo(48.5, 51.5);
        ctx.quadraticCurveTo(46.5, 55.2, 47.5, 58);
        ctx.moveTo(40, 50.5);
        ctx.lineTo(40, 57.5);
        ctx.stroke();

        // White heels peeking under back gown hem
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.3;
        for (const hx of [31, 43.5]) {
          roundRectPath(ctx, hx, 84.5, 5.5, 3, 1.2);
          ctx.fill();
          ctx.stroke();
        }

        // Sparkling ice-silver open-back scoop floor-length gown
        ctx.beginPath();
        ctx.moveTo(25, 57.5);
        ctx.quadraticCurveTo(40, 62.5, 55, 57.5);
        ctx.bezierCurveTo(56, 68, 55.5, 77, 54.5, 86.2);
        ctx.lineTo(25.5, 86.2);
        ctx.bezierCurveTo(24.5, 77, 24, 68, 25, 57.5);
        ctx.closePath();
        ctx.fillStyle = '#E2E8F0';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Inner bodice shimmer highlight & vertical princess seams
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.moveTo(27.2, 59.5);
        ctx.quadraticCurveTo(40, 64, 52.8, 59.5);
        ctx.bezierCurveTo(53.5, 69, 53.2, 77, 52.2, 84.5);
        ctx.lineTo(27.8, 84.5);
        ctx.bezierCurveTo(26.8, 77, 26.5, 69, 27.2, 59.5);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(33.5, 61.5);
        ctx.lineTo(32, 84.5);
        ctx.moveTo(40, 62.5);
        ctx.lineTo(40, 84.5);
        ctx.moveTo(46.5, 61.5);
        ctx.lineTo(48, 84.5);
        ctx.stroke();

        // Fine silver glitter dots
        ctx.fillStyle = '#94A3B8';
        for (const [sx, sy] of [
          [30, 65],
          [36, 68],
          [44, 68],
          [50, 65],
          [32.5, 76],
          [38, 79],
          [42, 75],
          [47.5, 80],
        ]) {
          ctx.beginPath();
          ctx.arc(sx, sy, 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#FFFFFF';
        for (const [sx, sy] of [
          [34, 71],
          [45, 72],
          [39.5, 82],
        ]) {
          ctx.beginPath();
          ctx.arc(sx, sy, 0.75, 0, Math.PI * 2);
          ctx.fill();
        }

        // Two long wavy translucent pastel rainbow chiffon shawl ribbon tails trailing downward from both elbows/hips
        ctx.save();
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(40 + side * 20, 56.5);
          ctx.bezierCurveTo(
            40 + side * 26.5,
            66,
            40 + side * 27,
            76,
            40 + side * 31.5,
            84.5,
          );
          ctx.quadraticCurveTo(
            40 + side * 24.5,
            88.5,
            40 + side * 19.5,
            84,
          );
          ctx.bezierCurveTo(
            40 + side * 19,
            74,
            40 + side * 18.5,
            66,
            40 + side * 15,
            58.5,
          );
          ctx.closePath();
          const tg = ctx.createLinearGradient(
            40 + side * 15,
            57,
            40 + side * 31,
            86,
          );
          tg.addColorStop(0, 'rgba(186, 230, 253, 0.88)');
          tg.addColorStop(0.35, 'rgba(251, 207, 232, 0.9)');
          tg.addColorStop(0.68, 'rgba(254, 240, 138, 0.85)');
          tg.addColorStop(1, 'rgba(221, 214, 254, 0.84)');
          ctx.fillStyle = tg;
          ctx.fill();
          ctx.lineWidth = 1.45;
          ctx.strokeStyle = 'rgba(100, 116, 139, 0.7)';
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
          ctx.lineWidth = 1.05;
          ctx.beginPath();
          ctx.moveTo(40 + side * 19.5, 61);
          ctx.bezierCurveTo(
            40 + side * 23,
            70,
            40 + side * 23.5,
            77,
            40 + side * 27,
            83.5,
          );
          ctx.stroke();
        }

        // Continuous horizontal translucent iridescent pastel rainbow chiffon shawl wrapping across BOTH arms and the entire open back
        ctx.beginPath();
        ctx.moveTo(15.5, 53.5);
        ctx.quadraticCurveTo(27.5, 59.5, 40, 60.2);
        ctx.quadraticCurveTo(52.5, 59.5, 64.5, 53.5);
        ctx.bezierCurveTo(67.2, 57, 66.5, 61.8, 62.5, 63.2);
        ctx.quadraticCurveTo(52, 68, 40, 68.8);
        ctx.quadraticCurveTo(28, 68, 17.5, 63.2);
        ctx.bezierCurveTo(13.5, 61.8, 12.8, 57, 15.5, 53.5);
        ctx.closePath();
        const sgBack = ctx.createLinearGradient(14, 54, 66, 68);
        sgBack.addColorStop(0, 'rgba(186, 230, 253, 0.9)');
        sgBack.addColorStop(0.24, 'rgba(251, 207, 232, 0.9)');
        sgBack.addColorStop(0.5, 'rgba(221, 214, 254, 0.88)');
        sgBack.addColorStop(0.76, 'rgba(167, 243, 208, 0.86)');
        sgBack.addColorStop(1, 'rgba(251, 207, 232, 0.9)');
        ctx.fillStyle = sgBack;
        ctx.fill();
        ctx.lineWidth = 1.55;
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.72)';
        ctx.stroke();

        // Soft translucent chiffon fold ridges
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.76)';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(16.5, 58);
        ctx.quadraticCurveTo(40, 65.5, 63.5, 58);
        ctx.moveTo(18.5, 61.5);
        ctx.quadraticCurveTo(40, 68.2, 61.5, 61.5);
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'mikee-christmas-yoga': {
        // Bent-over back view (patalikod): bare upper shoulder blades + red tank + prominent green patterned squat hips
        roundRectPath(ctx, 30, 48, 20, 7, 3);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(29, 51);
        ctx.lineTo(51, 51);
        ctx.lineTo(53, 63);
        ctx.lineTo(27, 63);
        ctx.closePath();
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Prominent festive patterned green yoga-legging hips in deep squat
        ctx.beginPath();
        ctx.moveTo(25, 60);
        ctx.quadraticCurveTo(40, 56, 55, 60);
        ctx.bezierCurveTo(60, 67, 55, 75, 40, 74);
        ctx.bezierCurveTo(25, 75, 20, 67, 25, 60);
        ctx.closePath();
        ctx.fillStyle = '#2E7D4F';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        for (const [sx, sy] of [
          [32, 65],
          [40, 63],
          [48, 66],
          [36, 70],
        ]) {
          ctx.beginPath();
          ctx.arc(sx, sy, 1.25, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#EF4444';
        for (const [rx, ry] of [
          [29, 69],
          [44, 69],
          [51, 64],
          [36, 63],
        ]) {
          ctx.beginPath();
          ctx.arc(rx, ry, 1.25, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'robbie-paisley': {
        roundRectPath(ctx, 25, 48, 30, 22, 5);
        ctx.fillStyle = '#2552B8';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        for (const [px, py, r] of [[31, 55, 2.2], [47, 54, 2.1], [39, 63, 2.4], [30, 65, 1.8], [49, 64, 1.9]]) {
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'ethan-maroon-jersey': {
        roundRectPath(ctx, 24.5, 48, 31, 22, 5);
        ctx.fillStyle = '#7F1D2C';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'calix-pageant-suit': {
        roundRectPath(ctx, 25, 48, 30, 23, 5);
        ctx.fillStyle = '#5C4332';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(47, 48.5);
        ctx.lineTo(54, 48.5);
        ctx.lineTo(32, 70);
        ctx.lineTo(26, 70);
        ctx.closePath();
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.strokeStyle = '#059669';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        break;
      }
      case 'nicole-pink-tiedye': {
        roundRectPath(ctx, 28, 51, 24, 13, 4);
        ctx.fillStyle = '#F472B6';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(27, 63);
        ctx.lineTo(53, 63);
        ctx.lineTo(57, 76);
        ctx.lineTo(23, 76);
        ctx.closePath();
        ctx.fillStyle = '#FFFDF8';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'raheel-boxer': {
        roundRectPath(ctx, 26, 49, 28, 17, 4.5);
        ctx.fillStyle = '#18181B';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 25.5, 65, 29, 11, 3.5);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'cianne-red-ruffle': {
        ctx.beginPath();
        ctx.moveTo(27, 50);
        ctx.lineTo(53, 50);
        ctx.lineTo(56, 77);
        ctx.lineTo(24, 77);
        ctx.closePath();
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'shea-silver-corset': {
        ctx.beginPath();
        ctx.moveTo(27, 50);
        ctx.lineTo(53, 50);
        ctx.lineTo(57, 81);
        ctx.lineTo(23, 81);
        ctx.closePath();
        ctx.fillStyle = '#94A3B8';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'ahtisa-muph-sash': {
        ctx.beginPath();
        ctx.moveTo(27, 50);
        ctx.lineTo(53, 50);
        ctx.lineTo(55, 78);
        ctx.lineTo(25, 78);
        ctx.closePath();
        ctx.fillStyle = '#18181B';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(47, 49);
        ctx.lineTo(53, 49);
        ctx.lineTo(31, 76);
        ctx.lineTo(25, 76);
        ctx.closePath();
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        break;
      }
      case 'andrei-converge-9': {
        roundRectPath(ctx, 26, 48, 28, 20, 4.5);
        ctx.fillStyle = '#4C2A85';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('9', 40, 62);
        roundRectPath(ctx, 25.5, 66, 29, 10, 3);
        ctx.fillStyle = '#3B1E6E';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'gehlee-pink': {
        // Light blue denim shorts
        roundRectPath(ctx, 25.5, 64, 29, 10.5, 3.5);
        ctx.fillStyle = '#93C5FD';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Oversized pastel pink knit sweater
        roundRectPath(ctx, 23.5, 47.5, 33, 20.5, 6);
        ctx.fillStyle = '#F9A8D4';
        ctx.fill();
        ctx.fillStyle = '#F472B6';
        ctx.fillRect(24.5, 64.5, 31, 3);
        roundRectPath(ctx, 23.5, 47.5, 33, 20.5, 6);
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'race-glasses-coffee': {
        // Wide baggy charcoal shorts (two distinct wide short legs from behind)
        ctx.beginPath();
        ctx.moveTo(24.5, 63);
        ctx.lineTo(55.5, 63);
        ctx.lineTo(58.5, 76.5);
        ctx.lineTo(42.5, 76.5);
        ctx.lineTo(40, 72);
        ctx.lineTo(37.5, 76.5);
        ctx.lineTo(21.5, 76.5);
        ctx.closePath();
        ctx.fillStyle = '#334155';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Relaxed white sweatshirt
        roundRectPath(ctx, 24, 47.5, 32, 18.5, 5.5);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'lorelaine-sleepy': {
        // Bright hot-pink comfy casual shorts
        ctx.beginPath();
        ctx.moveTo(25.5, 63.5);
        ctx.lineTo(54.5, 63.5);
        ctx.lineTo(57.5, 75.5);
        ctx.lineTo(42, 75.5);
        ctx.lineTo(40, 72);
        ctx.lineTo(38, 75.5);
        ctx.lineTo(22.5, 75.5);
        ctx.closePath();
        ctx.fillStyle = '#EC4899';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Relaxed black tee
        roundRectPath(ctx, 25, 48, 30, 18, 5);
        ctx.fillStyle = '#1F2024';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'primo-jose-rizal': {
        // Dark trousers under Victorian overcoat
        roundRectPath(ctx, 26, 68, 28, 9, 3);
        ctx.fillStyle = '#2A2A2D';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Long charcoal Victorian overcoat back with center tail vent
        ctx.beginPath();
        ctx.moveTo(24.5, 48);
        ctx.lineTo(55.5, 48);
        ctx.lineTo(57.5, 77);
        ctx.lineTo(41.5, 77);
        ctx.lineTo(40, 71.5);
        ctx.lineTo(38.5, 77);
        ctx.lineTo(22.5, 77);
        ctx.closePath();
        ctx.fillStyle = '#2D2D30';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Center back seam
        ctx.strokeStyle = '#18181B';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(40, 49.5);
        ctx.lineTo(40, 71.5);
        ctx.stroke();
        break;
      }
      case 'primo-el-presidente': {
        // Formal charcoal slacks
        roundRectPath(ctx, 26, 68, 28, 8.5, 3);
        ctx.fillStyle = '#4B5563';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Ivory Barong Tagalog back
        roundRectPath(ctx, 24.5, 47.5, 31, 25.5, 4.5);
        ctx.fillStyle = '#F6F1E2';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#DFD5BC';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(26, 53);
        ctx.lineTo(54, 53);
        ctx.stroke();
        break;
      }
      case 'gehlee-princess': {
        // Rich crimson satin lace-up corset back + HUGE 3-tier heavily pleated & gold-lace embroidered ballgown
        roundRectPath(ctx, 28, 45.8, 24, 6.8, 3);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(31, 59.5);
        ctx.lineTo(49, 59.5);
        ctx.bezierCurveTo(61.5, 67.5, 70, 77.5, 69, 89.2);
        ctx.quadraticCurveTo(55, 94, 40, 91.8);
        ctx.quadraticCurveTo(25, 94, 11, 89.2);
        ctx.bezierCurveTo(10, 77.5, 18.5, 67.5, 31, 59.5);
        ctx.closePath();
        ctx.fillStyle = '#8B1228';
        ctx.fill();
        ctx.lineWidth = 2.25;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Tier 3 bottom billowing ruffle + thick ornate gold lace hem + pleat creases
        ctx.beginPath();
        ctx.moveTo(14, 80);
        ctx.quadraticCurveTo(25, 84, 40, 82.8);
        ctx.quadraticCurveTo(55, 84, 66, 80);
        ctx.lineTo(68.6, 88.4);
        ctx.quadraticCurveTo(64, 92, 58, 89.2);
        ctx.quadraticCurveTo(52, 93, 46, 89.8);
        ctx.quadraticCurveTo(40, 93.2, 34, 89.8);
        ctx.quadraticCurveTo(28, 93, 22, 89.2);
        ctx.quadraticCurveTo(16, 92, 11.4, 88.4);
        ctx.closePath();
        ctx.fillStyle = '#B21B35';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.45;
        ctx.stroke();
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#F6DE99';
        ctx.lineWidth = 2.7;
        ctx.beginPath();
        ctx.moveTo(11.8, 87.8);
        ctx.quadraticCurveTo(16, 91.2, 21.8, 88.2);
        ctx.quadraticCurveTo(27.5, 92.2, 34, 88.8);
        ctx.quadraticCurveTo(40, 92.4, 46, 88.8);
        ctx.quadraticCurveTo(52.5, 92.2, 58.2, 88.2);
        ctx.quadraticCurveTo(64, 91.2, 68.2, 87.8);
        ctx.stroke();
        ctx.save();
        ctx.setLineDash([1.8, 1.3]);
        ctx.strokeStyle = '#FFF9DC';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = '#620C1C';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(21, 81.6);
        ctx.lineTo(17.5, 88.2);
        ctx.moveTo(28, 82.6);
        ctx.lineTo(27, 89.5);
        ctx.moveTo(35.5, 83.4);
        ctx.lineTo(35, 89.8);
        ctx.moveTo(44.5, 83.4);
        ctx.lineTo(45, 89.8);
        ctx.moveTo(52, 82.6);
        ctx.lineTo(53, 89.5);
        ctx.moveTo(59, 81.6);
        ctx.lineTo(62.5, 88.2);
        ctx.stroke();
        // Tier 2 mid sweeping ruffle + ornate gold lace border + pleat creases
        ctx.beginPath();
        ctx.moveTo(19, 69.8);
        ctx.quadraticCurveTo(30, 74, 40, 75.8);
        ctx.quadraticCurveTo(50, 74, 61, 69.8);
        ctx.lineTo(65.2, 79.4);
        ctx.quadraticCurveTo(59, 83.2, 52.5, 80);
        ctx.quadraticCurveTo(46.5, 84, 40, 80.8);
        ctx.quadraticCurveTo(33.5, 84, 27.5, 80);
        ctx.quadraticCurveTo(21, 83.2, 14.8, 79.4);
        ctx.closePath();
        ctx.fillStyle = '#C82640';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.45;
        ctx.stroke();
        ctx.strokeStyle = '#F6DE99';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(15.2, 78.8);
        ctx.quadraticCurveTo(21, 82.3, 27.4, 79.2);
        ctx.quadraticCurveTo(33.5, 83.1, 40, 79.9);
        ctx.quadraticCurveTo(46.5, 83.1, 52.6, 79.2);
        ctx.quadraticCurveTo(59, 82.3, 64.8, 78.8);
        ctx.stroke();
        ctx.save();
        ctx.setLineDash([1.7, 1.25]);
        ctx.strokeStyle = '#FFF9DC';
        ctx.lineWidth = 1.15;
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = '#620C1C';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(26, 72);
        ctx.lineTo(23.5, 78.8);
        ctx.moveTo(33.5, 73.2);
        ctx.lineTo(32.5, 80.2);
        ctx.moveTo(40, 74.8);
        ctx.lineTo(40, 80.4);
        ctx.moveTo(46.5, 73.2);
        ctx.lineTo(47.5, 80.2);
        ctx.moveTo(54, 72);
        ctx.lineTo(56.5, 78.8);
        ctx.stroke();
        // Tier 1 upper hip ruffle + ornate gold lace border
        ctx.beginPath();
        ctx.moveTo(27.2, 60);
        ctx.lineTo(52.8, 60);
        ctx.lineTo(60, 69.2);
        ctx.quadraticCurveTo(53, 73.2, 46.5, 69.8);
        ctx.quadraticCurveTo(40, 73.8, 33.5, 69.8);
        ctx.quadraticCurveTo(27, 73.2, 20, 69.2);
        ctx.closePath();
        ctx.fillStyle = '#B21B35';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.strokeStyle = '#F6DE99';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(20.5, 68.7);
        ctx.quadraticCurveTo(27, 72.3, 33.4, 69);
        ctx.quadraticCurveTo(40, 72.9, 46.6, 69);
        ctx.quadraticCurveTo(53, 72.3, 59.5, 68.7);
        ctx.stroke();
        ctx.save();
        ctx.setLineDash([1.6, 1.15]);
        ctx.strokeStyle = '#FFF9DC';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();
        // Fitted crimson satin corset back w/ scalloped ivory-gold trim & criss-cross gold lacing
        ctx.beginPath();
        ctx.moveTo(29.2, 50.6);
        ctx.lineTo(50.8, 50.6);
        ctx.lineTo(48.2, 60.5);
        ctx.lineTo(31.8, 60.5);
        ctx.closePath();
        ctx.fillStyle = '#B21B35';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.75;
        ctx.stroke();
        ctx.strokeStyle = '#FFF9DC';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(29.8, 51.1);
        ctx.quadraticCurveTo(35, 52.8, 40, 51.3);
        ctx.quadraticCurveTo(45, 52.8, 50.2, 51.1);
        ctx.stroke();
        ctx.strokeStyle = '#620C1C';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(35.8, 52.2);
        ctx.lineTo(36.8, 60);
        ctx.moveTo(44.2, 52.2);
        ctx.lineTo(43.2, 60);
        ctx.stroke();
        ctx.strokeStyle = '#F6DE99';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(37, 52.4);
        ctx.lineTo(43, 54.8);
        ctx.moveTo(43, 52.4);
        ctx.lineTo(37, 54.8);
        ctx.moveTo(37.4, 55.2);
        ctx.lineTo(42.6, 57.6);
        ctx.moveTo(42.6, 55.2);
        ctx.lineTo(37.4, 57.6);
        ctx.moveTo(37.8, 58);
        ctx.lineTo(42.2, 59.8);
        ctx.moveTo(42.2, 58);
        ctx.lineTo(37.8, 59.8);
        ctx.stroke();
        ctx.strokeStyle = '#F6DE99';
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.moveTo(31.5, 60.4);
        ctx.quadraticCurveTo(40, 62.7, 48.5, 60.4);
        ctx.stroke();
        break;
      }
      case 'victoria-josephine-bracken': {
        // Checkered crimson & cream gingham saya back + cream baro + broad scalloped lace pañuelo shawl capelet
        const traceBackSaya = () => {
          ctx.beginPath();
          ctx.moveTo(27.5, 61.5);
          ctx.lineTo(52.5, 61.5);
          ctx.bezierCurveTo(57.5, 70, 61, 80, 59.5, 89.2);
          ctx.quadraticCurveTo(40, 92.8, 20.5, 89.2);
          ctx.bezierCurveTo(19, 80, 22.5, 70, 27.5, 61.5);
          ctx.closePath();
        };
        this.drawGinghamSaya(ctx, traceBackSaya, [28, 34, 40, 46, 52], 62.5, 89.5);

        // Cream baro blouse back
        roundRectPath(ctx, 25, 47.8, 30, 15.5, 4.8);
        ctx.fillStyle = '#FFF9EC';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Embroidered ivory scalloped lace pañuelo shawl capelet draped across upper back & shoulders
        ctx.beginPath();
        ctx.moveTo(23.5, 48.5);
        ctx.quadraticCurveTo(40, 46.5, 56.5, 48.5);
        ctx.lineTo(57.5, 56);
        ctx.quadraticCurveTo(49, 63, 40, 61.5);
        ctx.quadraticCurveTo(31, 63, 22.5, 56);
        ctx.closePath();
        ctx.fillStyle = '#FFFDF6';
        ctx.fill();
        ctx.lineWidth = 1.65;
        ctx.strokeStyle = '#9C7A54';
        ctx.stroke();

        ctx.strokeStyle = '#D6C29F';
        ctx.lineWidth = 1.25;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(24.5, 55.6);
        ctx.quadraticCurveTo(31, 61.2, 40, 60.2);
        ctx.quadraticCurveTo(49, 61.2, 55.5, 55.6);
        ctx.stroke();
        ctx.fillStyle = '#D6C29F';
        for (const [dx, dy] of [[28.5, 57], [34, 58.6], [40, 58.8], [46, 58.6], [51.5, 57]] as const) {
          ctx.beginPath();
          ctx.arc(dx, dy, 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'gehlee-majorette': {
        // Royal blue pleated skirt back w/ white gussets + military jacket back
        ctx.beginPath();
        ctx.moveTo(26, 62);
        ctx.lineTo(54, 62);
        ctx.lineTo(59, 74.5);
        ctx.lineTo(21, 74.5);
        ctx.closePath();
        ctx.fillStyle = '#1D4ED8';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        for (const gx of [32, 48]) {
          ctx.beginPath();
          ctx.moveTo(gx - 2, 64);
          ctx.lineTo(gx + 2, 64);
          ctx.lineTo(gx + 3.5, 74);
          ctx.lineTo(gx - 3.5, 74);
          ctx.closePath();
          ctx.fill();
        }
        roundRectPath(ctx, 24.5, 47.5, 31, 16, 4.5);
        ctx.fillStyle = '#1E40AF';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(24.5, 60.5, 31, 4);
        ctx.strokeRect(24.5, 60.5, 31, 4);
        break;
      }
      case 'gehlee-unicorn': {
        roundRectPath(ctx, 23, 47, 34, 29.5, 9.5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Cute pastel collar trim & subtle back stars
        ctx.strokeStyle = '#F9A8D4';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(26, 49.5);
        ctx.quadraticCurveTo(40, 53.5, 54, 49.5);
        ctx.stroke();
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.arc(31, 66, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#93C5FD';
        ctx.beginPath();
        ctx.arc(49, 64, 1.6, 0, Math.PI * 2);
        ctx.fill();
        this.drawPastelWingsAndTail(ctx, 40, 56, 1.08);
        break;
      }
      case 'eugene-george': {
        roundRectPath(ctx, 23.5, 47, 33, 29, 9);
        ctx.fillStyle = '#60A5FA';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#2563EB';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(28, 49.5);
        ctx.quadraticCurveTo(40, 52.8, 52, 49.5);
        ctx.stroke();
        // Loop-de-loop curly pink pigtail
        ctx.save();
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(40, 69);
        ctx.bezierCurveTo(45, 69, 46.5, 63, 41.5, 62.5);
        ctx.bezierCurveTo(37, 62, 35.5, 68, 40.5, 69.5);
        ctx.bezierCurveTo(44, 70.5, 46.5, 68, 48, 65.5);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4.2;
        ctx.stroke();
        ctx.strokeStyle = '#F9A8D4';
        ctx.lineWidth = 2.1;
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'eugene-dolphin': {
        // Sky-blue dolphin kigurumi back w/ dorsal fin, highlight & curved forked tail fluke
        roundRectPath(ctx, 23.5, 47, 33, 29, 9);
        ctx.fillStyle = '#589ED9';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#CBE5FA';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(28, 49.5);
        ctx.quadraticCurveTo(40, 52.8, 52, 49.5);
        ctx.stroke();
        // Mid-back dorsal fin
        ctx.beginPath();
        ctx.moveTo(37.5, 62.5);
        ctx.quadraticCurveTo(40, 51, 42.5, 62.5);
        ctx.closePath();
        ctx.fillStyle = '#4B8EC7';
        ctx.fill();
        ctx.lineWidth = 1.75;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Symmetrical curved forked dolphin tail fluke at lower back
        ctx.beginPath();
        ctx.moveTo(36.5, 67.5);
        ctx.quadraticCurveTo(30, 69, 26.5, 74.5);
        ctx.quadraticCurveTo(34, 75, 40, 71.5);
        ctx.quadraticCurveTo(46, 75, 53.5, 74.5);
        ctx.quadraticCurveTo(50, 69, 43.5, 67.5);
        ctx.closePath();
        ctx.fillStyle = '#589ED9';
        ctx.fill();
        ctx.lineWidth = 1.9;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'eugene-salmon': {
        // Coral-salmon kigurumi back w/ dorsal ridge fin, cream scale marks & forked tail fin
        roundRectPath(ctx, 23.5, 47, 33, 29, 9);
        ctx.fillStyle = '#F27D6B';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#FCEAD7';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(28, 49.5);
        ctx.quadraticCurveTo(40, 52.8, 52, 49.5);
        ctx.stroke();
        // Subtle cream scale marks
        ctx.strokeStyle = 'rgba(252, 234, 215, 0.72)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(31.5, 64, 2.2, 0.15, Math.PI - 0.15);
        ctx.arc(48.5, 64, 2.2, 0.15, Math.PI - 0.15);
        ctx.stroke();
        // Mid-back dorsal fin
        ctx.beginPath();
        ctx.moveTo(37.5, 62.5);
        ctx.quadraticCurveTo(40, 51, 42.5, 62.5);
        ctx.closePath();
        ctx.fillStyle = '#E06353';
        ctx.fill();
        ctx.lineWidth = 1.75;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Symmetrical forked salmon tail fin at lower back
        ctx.beginPath();
        ctx.moveTo(36.5, 67.5);
        ctx.quadraticCurveTo(29.5, 69, 26, 75.5);
        ctx.quadraticCurveTo(34, 75, 40, 71.2);
        ctx.quadraticCurveTo(46, 75, 54, 75.5);
        ctx.quadraticCurveTo(50.5, 69, 43.5, 67.5);
        ctx.closePath();
        ctx.fillStyle = '#F27D6B';
        ctx.fill();
        ctx.lineWidth = 1.9;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#C85042';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(37, 69.5);
        ctx.lineTo(30.5, 73.5);
        ctx.moveTo(43, 69.5);
        ctx.lineTo(49.5, 73.5);
        ctx.stroke();
        break;
      }
      case 'andrei-godzilla': {
        // Charcoal-slate Godzilla onesie back w/ 3-column cluster of icy-blue dorsal plates & curving spiked tail
        roundRectPath(ctx, 23, 47, 34, 29.5, 9.5);
        ctx.fillStyle = '#4B5558';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Subtle charcoal scale arcs on lower back
        ctx.strokeStyle = '#3A4346';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.arc(30.5, 65.5, 2.2, 0.15, Math.PI - 0.15);
        ctx.arc(49.5, 65.5, 2.2, 0.15, Math.PI - 0.15);
        ctx.stroke();

        // 3-column jagged icy-blue dorsal plate cluster matching Back View of reference sheet
        const backPlateRows: Array<[number, number, number, number]> = [
          [40, 53.5, 2.7, 4.6],
          [34.2, 54.2, 2.1, 3.2],
          [45.8, 54.2, 2.1, 3.2],
          [40, 61.8, 2.4, 3.8],
          [35.2, 61.8, 1.9, 2.8],
          [44.8, 61.8, 1.9, 2.8],
        ];
        for (const [px, py, hw, hh] of backPlateRows) {
          ctx.beginPath();
          ctx.moveTo(px, py - hh);
          ctx.lineTo(px + hw, py);
          ctx.lineTo(px, py + hh);
          ctx.lineTo(px - hw, py);
          ctx.closePath();
          ctx.fillStyle = '#C8E7FA';
          ctx.fill();
          ctx.lineWidth = 1.35;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.fillStyle = '#EFF8FF';
          ctx.beginPath();
          ctx.moveTo(px, py - hh * 0.72);
          ctx.lineTo(px + hw * 0.55, py);
          ctx.lineTo(px, py + hh * 0.62);
          ctx.closePath();
          ctx.fill();
        }

        // Thick curved monster tail sweeping down-right from lower spine
        ctx.beginPath();
        ctx.moveTo(35.5, 66.5);
        ctx.bezierCurveTo(37, 74, 48, 81.5, 63.5, 81.2);
        ctx.bezierCurveTo(64.5, 76.8, 53, 73.5, 44.5, 66.5);
        ctx.closePath();
        ctx.fillStyle = '#4B5558';
        ctx.fill();
        ctx.lineWidth = 2.1;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Light-gray ribbed tail underside edge
        ctx.strokeStyle = '#9FA8AA';
        ctx.lineWidth = 1.9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(39, 73.5);
        ctx.quadraticCurveTo(49, 79.8, 61.5, 80.2);
        ctx.stroke();

        // 4 icy-blue spikes marching along top ridge of back tail
        ctx.fillStyle = '#C8E7FA';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.25;
        ctx.lineJoin = 'round';
        for (const [x1, y1, tx, ty, x2, y2] of [
          [41.5, 67.8, 43.2, 63.6, 45.5, 69.5],
          [46.8, 71.2, 49.5, 67.2, 51, 73],
          [52.5, 74.2, 55.5, 70.8, 56.8, 75.8],
          [58, 76.6, 61, 74.2, 61.6, 78.2],
        ]) {
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(tx, ty);
          ctx.lineTo(x2, y2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        break;
      }
      case 'nathan-lapu-lapu': {
        // Bare tan Pintados back w/ gold collar, twin spine tribal tattoos & red bahag w/ gold hem
        roundRectPath(ctx, 25, 47.5, 30, 20.5, 8);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        ctx.lineWidth = 2.25;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(31, 48.8);
        ctx.quadraticCurveTo(40, 52.2, 49, 48.8);
        ctx.stroke();

        ctx.strokeStyle = '#4A352A';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(38, 52);
        ctx.lineTo(38, 63);
        ctx.moveTo(42, 52);
        ctx.lineTo(42, 63);
        ctx.moveTo(30, 54.5);
        ctx.lineTo(35.5, 56.5);
        ctx.moveTo(50, 54.5);
        ctx.lineTo(44.5, 56.5);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(24.5, 64);
        ctx.lineTo(55.5, 64);
        ctx.lineTo(57, 76.5);
        ctx.quadraticCurveTo(40, 78.5, 23, 76.5);
        ctx.closePath();
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        roundRectPath(ctx, 24, 63, 32, 4.4, 1.5);
        ctx.fillStyle = '#B91C1C';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(25, 74.2);
        ctx.quadraticCurveTo(40, 75.8, 55, 74.2);
        ctx.stroke();
        break;
      }
      case 'nicole-peppa': {
        ctx.beginPath();
        ctx.moveTo(27, 48);
        ctx.lineTo(53, 48);
        ctx.lineTo(60.5, 74.5);
        ctx.quadraticCurveTo(40, 77, 19.5, 74.5);
        ctx.closePath();
        ctx.fillStyle = '#EF4444';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#DC2626';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(21.8, 72.2);
        ctx.quadraticCurveTo(40, 74.4, 58.2, 72.2);
        ctx.stroke();
        // Loop-de-loop curly pink pigtail
        ctx.save();
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(40, 68);
        ctx.bezierCurveTo(45, 68, 46.5, 62, 41.5, 61.5);
        ctx.bezierCurveTo(37, 61, 35.5, 67, 40.5, 68.5);
        ctx.bezierCurveTo(44, 69.5, 46.5, 67, 48, 64.5);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4.2;
        ctx.stroke();
        ctx.strokeStyle = '#F9A8D4';
        ctx.lineWidth = 2.1;
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'anthony-ending-fairy': {
        // Open V-back lace-up lilac corset + floral waist belt + 2-tier sparkly lavender tulle skirt + iridescent fairy wings
        ctx.beginPath();
        ctx.moveTo(29, 59.5);
        ctx.lineTo(51, 59.5);
        ctx.lineTo(61, 75);
        ctx.quadraticCurveTo(52, 78.5, 40, 77.5);
        ctx.quadraticCurveTo(28, 78.5, 19, 75);
        ctx.closePath();
        ctx.fillStyle = '#C4B5FD';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = '#7C3AED';
        ctx.stroke();
        // Scalloped lilac bottom ruffle hem
        ctx.strokeStyle = '#DDD6FE';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(19.5, 74.5);
        ctx.quadraticCurveTo(24.5, 77.5, 29.5, 75.5);
        ctx.quadraticCurveTo(34.8, 78.5, 40, 76.2);
        ctx.quadraticCurveTo(45.2, 78.5, 50.5, 75.5);
        ctx.quadraticCurveTo(55.5, 77.5, 60.5, 74.5);
        ctx.stroke();
        // Upper sheer tulle tier
        ctx.beginPath();
        ctx.moveTo(29.5, 59.5);
        ctx.lineTo(50.5, 59.5);
        ctx.lineTo(56.8, 68.5);
        ctx.quadraticCurveTo(49, 72, 40, 70.2);
        ctx.quadraticCurveTo(31, 72, 23.2, 68.5);
        ctx.closePath();
        ctx.fillStyle = '#DDD6FE';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#8B5CF6';
        ctx.stroke();
        // Bodice + open V-back skin cutout
        ctx.beginPath();
        ctx.moveTo(29, 48.2);
        ctx.lineTo(51, 48.2);
        ctx.lineTo(49.5, 60);
        ctx.lineTo(30.5, 60);
        ctx.closePath();
        ctx.fillStyle = '#C4B5FD';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(33.5, 48.2);
        ctx.lineTo(46.5, 48.2);
        ctx.lineTo(42.5, 55.5);
        ctx.lineTo(37.5, 55.5);
        ctx.closePath();
        ctx.fillStyle = prof.skin;
        ctx.fill();
        // Lilac criss-cross lace-up corset ribbons
        ctx.strokeStyle = '#8B5CF6';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(37, 50.5);
        ctx.lineTo(43, 53.5);
        ctx.moveTo(43, 50.5);
        ctx.lineTo(37, 53.5);
        ctx.moveTo(37.5, 54.5);
        ctx.lineTo(42.5, 57.5);
        ctx.moveTo(42.5, 54.5);
        ctx.lineTo(37.5, 57.5);
        ctx.stroke();
        // Floral waist belt blossoms
        const backBelt: Array<[number, number, string]> = [
          [32, 59.8, '#F9A8D4'],
          [36, 60.4, '#C084FC'],
          [40, 60.6, '#F472B6'],
          [44, 60.4, '#DDD6FE'],
          [48, 59.8, '#F9A8D4'],
        ];
        for (const [wx, wy, col] of backBelt) {
          ctx.fillStyle = col;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          ctx.arc(wx, wy, 2.05, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FDE047';
          ctx.beginPath();
          ctx.arc(wx, wy, 0.72, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#FFFFFF';
        for (const [sx, sy] of [[28, 65.5], [52, 65.5], [33, 72.5], [47, 72.5]]) {
          ctx.beginPath();
          ctx.arc(sx, sy, 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
        this.drawFairyWings(ctx, 40, 52.5, 1.05);
        break;
      }
      case 'daniela-we-dont-want-it': {
        roundRectPath(ctx, 25, 64, 30, 11.5, 4);
        ctx.fillStyle = '#60A5FA';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 25, 49.5, 30, 16, 4.5);
        ctx.fillStyle = '#18181B';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'ethan-dino':
      case 'calix-dino': {
        const isBlue = prof.outfitStyle === 'ethan-dino';
        const bodyCol = isBlue ? '#3B82F6' : '#4ADE80';
        const spikeCol = isBlue ? '#BFDBFE' : '#FACC15';
        roundRectPath(ctx, 23.5, 47, 33, 29, 9);
        ctx.fillStyle = bodyCol;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Cute row of dorsal spikes down spine
        ctx.fillStyle = spikeCol;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        for (const sy of [50, 57, 64, 71]) {
          ctx.beginPath();
          ctx.moveTo(36.5, sy);
          ctx.lineTo(40, sy - 5);
          ctx.lineTo(43.5, sy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        break;
      }
      case 'race-marlboro': {
        // Black racing pants + red/white chevron jacket back + subtle wordmark stripe
        roundRectPath(ctx, 25, 65, 30, 11, 3.5);
        ctx.fillStyle = '#18181B';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(25, 65.5, 3, 10);
        ctx.fillRect(52, 65.5, 3, 10);
        roundRectPath(ctx, 24, 47.5, 32, 20, 5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(24, 47.5);
        ctx.lineTo(56, 47.5);
        ctx.lineTo(56, 58);
        ctx.lineTo(40, 51.5);
        ctx.lineTo(24, 58);
        ctx.closePath();
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = '#18181B';
        ctx.fillRect(24.5, 65, 31, 3);
        ctx.font = '800 5.6px Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#18181B';
        ctx.fillText('Marlboro', 40, 61.5);
        break;
      }
      case 'race-disappointed': {
        // Dark charcoal pants + navy quilted puffer vest back with stand collar & horizontal baffles
        roundRectPath(ctx, 25, 65.5, 30, 11, 3.2);
        ctx.fillStyle = '#2E3038';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 24, 47.6, 32, 20.5, 4.5);
        ctx.fillStyle = '#26344B';
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(24, 52.8);
        ctx.lineTo(56, 52.8);
        ctx.moveTo(24, 58);
        ctx.lineTo(56, 58);
        ctx.moveTo(24, 63.2);
        ctx.lineTo(56, 63.2);
        ctx.stroke();
        ctx.strokeStyle = '#3A4E6E';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(26, 49.6);
        ctx.lineTo(54, 49.6);
        ctx.moveTo(26, 54.8);
        ctx.lineTo(54, 54.8);
        ctx.moveTo(26, 60);
        ctx.lineTo(54, 60);
        ctx.stroke();
        roundRectPath(ctx, 30, 45.8, 20, 4.4, 2);
        ctx.fillStyle = '#1E2B45';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Hands resting visibly on hips (naka-pamewang)
        for (const hx of [23.6, 56.4]) {
          ctx.beginPath();
          ctx.arc(hx, 65.8, 3.8, 0, Math.PI * 2);
          ctx.fillStyle = prof.skin;
          ctx.fill();
          ctx.lineWidth = 1.9;
          ctx.strokeStyle = INK;
          ctx.stroke();
        }
        break;
      }
      case 'lans-uchiha-hyuga': {
        // Back view: dark charcoal shinobi pants + navy-charcoal fleece jacket + ribbed hem + tan lower-left waist pouch
        roundRectPath(ctx, 25, 66.2, 30, 9.8, 3.2);
        ctx.fillStyle = '#252932';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = '#1E222B';
        ctx.stroke();
        roundRectPath(ctx, 24, 47.6, 32, 21.8, 6);
        ctx.fillStyle = '#384152';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = '#1E222B';
        ctx.stroke();
        // Darker ribbed bottom hem
        roundRectPath(ctx, 24.4, 65.8, 31.2, 3.6, 1.6);
        ctx.fillStyle = '#262D3B';
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = '#1E222B';
        ctx.stroke();
        // Stand-up fleece collar
        roundRectPath(ctx, 29.5, 45.2, 21, 4.8, 2);
        ctx.fillStyle = '#475369';
        ctx.fill();
        ctx.lineWidth = 1.75;
        ctx.strokeStyle = '#1E222B';
        ctx.stroke();
        // Small tan-brown shinobi waist pouch on lower-left back hip
        roundRectPath(ctx, 24.6, 65.2, 8.8, 7.8, 2.4);
        ctx.fillStyle = '#A68966';
        ctx.fill();
        ctx.lineWidth = 1.7;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(25.2, 67.8);
        ctx.quadraticCurveTo(29, 70, 32.8, 67.8);
        ctx.strokeStyle = '#6E563B';
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.fillStyle = '#E2D3B8';
        ctx.beginPath();
        ctx.arc(29, 69.2, 0.9, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }
  }

  private drawHousemateOutfit(ctx: CanvasRenderingContext2D, prof: HousemateEntity['profile']): void {
    switch (prof.outfitStyle) {
      case 'cardigan-jeans': {
        roundRectPath(ctx, 25, 48, 30, 20, 5);
        ctx.fillStyle = '#E12D39';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 25, 65, 30, 10, 4);
        ctx.fillStyle = '#3E5C82';
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFDF8';
        for (const by of [53, 58, 63]) {
          ctx.beginPath();
          ctx.arc(40, by, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'gehlee-kpop-idol': {
        // Midriff skin peek
        roundRectPath(ctx, 27, 58, 26, 9, 2);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        // Cropped pastel pink zip-up hoodie + lower shade + ribbed hem ticks
        roundRectPath(ctx, 25, 48, 30, 13.5, 5);
        ctx.fillStyle = '#FCE7F3';
        ctx.fill();
        ctx.fillStyle = '#F5CFE3';
        ctx.fillRect(26, 58, 28, 3.2);
        ctx.strokeStyle = 'rgba(59,38,29,0.22)';
        ctx.lineWidth = 1;
        for (const hx of [30, 35, 45, 50]) {
          ctx.beginPath();
          ctx.moveTo(hx, 58.2);
          ctx.lineTo(hx, 61);
          ctx.stroke();
        }
        roundRectPath(ctx, 25, 48, 30, 13.5, 5);
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Silver zipper & slider + white drawstrings w/ silver tips
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(40, 49);
        ctx.lineTo(40, 61.5);
        ctx.stroke();
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(38.7, 51, 2.6, 3.1);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(36.5, 49.8);
        ctx.lineTo(35.8, 55.8);
        ctx.moveTo(43.5, 49.8);
        ctx.lineTo(44.2, 55.8);
        ctx.stroke();
        ctx.fillStyle = '#CBD5E1';
        ctx.beginPath();
        ctx.arc(35.8, 56.1, 1, 0, Math.PI * 2);
        ctx.arc(44.2, 56.1, 1, 0, Math.PI * 2);
        ctx.fill();
        // Hoodie collar fold
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(31, 48.8);
        ctx.quadraticCurveTo(40, 55.5, 49, 48.8);
        ctx.stroke();
        // Pleated tiered pastel pink skirt + baby-blue waistband + tiny white chevron bow tie
        ctx.beginPath();
        ctx.moveTo(25.5, 65);
        ctx.lineTo(54.5, 65);
        ctx.lineTo(57, 75.5);
        ctx.quadraticCurveTo(40, 78, 23, 75.5);
        ctx.closePath();
        ctx.fillStyle = '#FCE7F3';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(23.5, 73.2);
        ctx.quadraticCurveTo(40, 75.5, 56.5, 73.2);
        ctx.lineTo(57, 75.5);
        ctx.quadraticCurveTo(40, 78, 23, 75.5);
        ctx.closePath();
        ctx.fillStyle = '#F5CFE3';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(25.5, 65);
        ctx.lineTo(54.5, 65);
        ctx.lineTo(57, 75.5);
        ctx.quadraticCurveTo(40, 78, 23, 75.5);
        ctx.closePath();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Subtle pleat lines
        ctx.strokeStyle = 'rgba(59,38,29,0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(32, 69);
        ctx.lineTo(30.5, 75.5);
        ctx.moveTo(48, 69);
        ctx.lineTo(49.5, 75.5);
        ctx.stroke();
        // Baby-blue waistband stripe
        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(26, 65.5, 28, 3.3);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.3;
        ctx.strokeRect(26, 65.5, 28, 3.3);
        // Tiny white chevron bow tie
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(40, 68.5);
        ctx.lineTo(36.5, 72.5);
        ctx.moveTo(40, 68.5);
        ctx.lineTo(43.5, 72.5);
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(40, 68.5, 1.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 0.8;
        ctx.stroke();
        break;
      }
      case 'gehlee-princess-pareh': {
        // Dark blue denim jeans
        roundRectPath(ctx, 25, 65, 30, 10, 4);
        ctx.fillStyle = '#3E5C82';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // White inner tee + off-shoulder skin peek
        roundRectPath(ctx, 25, 48, 30, 19, 5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(29, 49.5, 4.2, 2.3, -0.2, 0, Math.PI * 2);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        // Unbuttoned blue & white plaid flannel left + right panels
        for (const [px, pw] of [
          [24, 12],
          [44, 12],
        ]) {
          roundRectPath(ctx, px, 48.5, pw, 19, 3.5);
          ctx.fillStyle = '#93C5FD';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(px + 4.5, 49.5, 3, 17);
          ctx.fillRect(px + 1, 55, pw - 2, 2.8);
          ctx.fillStyle = '#3B82F6';
          ctx.fillRect(px + 1, 61, pw - 2, 2.2);
        }
        // Red & white "GEHLEE" PBB nametag sticker on tee chest
        roundRectPath(ctx, 39.5, 53.5, 11.5, 5.2, 1.2);
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(41.2, 55.3, 8, 1.8);
        break;
      }
      case 'patchwork-halter': {
        roundRectPath(ctx, 26, 65, 28, 10, 3);
        ctx.fillStyle = '#4B6B94';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(27, 50);
        ctx.lineTo(53, 50);
        ctx.lineTo(57, 68);
        ctx.lineTo(23, 68);
        ctx.closePath();
        ctx.fillStyle = '#C084FC';
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FB923C';
        ctx.fillRect(28, 51, 11, 8);
        ctx.fillStyle = '#93C5FD';
        ctx.fillRect(26, 59, 13, 8);
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(40, 56, 7, 11);
        ctx.fillStyle = '#F472B6';
        ctx.fillRect(47, 57, 7, 10);
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(35, 46);
        ctx.lineTo(40, 51);
        ctx.lineTo(45, 46);
        ctx.stroke();
        break;
      }
      case 'shirt-tie': {
        roundRectPath(ctx, 25, 48, 30, 17, 5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();

        roundRectPath(ctx, 25, 64, 30, 11, 4);
        ctx.fillStyle = '#374151';
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(38, 49);
        ctx.lineTo(42, 49);
        ctx.lineTo(43, 62);
        ctx.lineTo(40, 66);
        ctx.lineTo(37, 62);
        ctx.closePath();
        ctx.fillStyle = '#1E293B';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.stroke();
        break;
      }
      case 'teal-tunic': {
        roundRectPath(ctx, 24, 48, 32, 29, 7);
        ctx.fillStyle = '#0F4C4C';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#156060';
        ctx.fillRect(32, 48, 16, 4);
        break;
      }
      case 'pink-dress': {
        ctx.beginPath();
        ctx.moveTo(27, 50);
        ctx.lineTo(53, 50);
        ctx.lineTo(58, 76);
        ctx.lineTo(22, 76);
        ctx.closePath();
        ctx.fillStyle = '#FBCFE8';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#F472B6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(30, 47);
        ctx.lineTo(30, 51);
        ctx.moveTo(50, 47);
        ctx.lineTo(50, 51);
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(40, 47, 6, 0.2, Math.PI - 0.2);
        ctx.stroke();
        break;
      }
      case 'white-jumpsuit': {
        roundRectPath(ctx, 25, 48, 30, 27, 6);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(28, 53, 8, 6);
        ctx.strokeRect(44, 53, 8, 6);
        ctx.beginPath();
        ctx.moveTo(25, 62);
        ctx.lineTo(55, 62);
        ctx.stroke();
        break;
      }
      case 'tee-khaki': {
        roundRectPath(ctx, 25, 48, 30, 17, 5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();

        roundRectPath(ctx, 25, 63, 30, 12, 4);
        ctx.fillStyle = '#D6C3A5';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'gold-coord': {
        roundRectPath(ctx, 26, 51, 28, 13, 4);
        ctx.fillStyle = '#D4A738';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();

        roundRectPath(ctx, 25, 65, 30, 10, 4);
        ctx.fillStyle = '#C99B2B';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'white-halter-dress': {
        // Victoria classic replacement: black shorts + black off-shoulder top w/ white ruffled upper band & red VICTORIA badge
        roundRectPath(ctx, 25, 64, 30, 11.5, 4);
        ctx.fillStyle = '#1E242D';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 25, 49, 30, 18, 4.5);
        ctx.fillStyle = '#1E242D';
        ctx.fill();
        ctx.stroke();
        roundRectPath(ctx, 24, 47.5, 32, 6.2, 3);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.1;
        ctx.stroke();
        // Delicate silver necklace curve
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(40, 44.5, 5.5, 0.25, Math.PI - 0.25);
        ctx.stroke();
        // Red VICTORIA nametag badge
        roundRectPath(ctx, 32, 56.5, 16, 4.5, 1.2);
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 3.4px Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('VICTORIA', 40, 58.9);
        break;
      }
      case 'pink-tube-dress': {
        // Yza's bare shoulders/neck + strapless dusty-pink dress
        roundRectPath(ctx, 28, 47, 24, 6, 3);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(27, 52);
        ctx.lineTo(53, 52);
        ctx.lineTo(57, 76);
        ctx.lineTo(23, 76);
        ctx.closePath();
        ctx.fillStyle = '#DDA5AA';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'rams-tee-jeans': {
        roundRectPath(ctx, 25, 48, 30, 18, 5);
        ctx.fillStyle = '#2563EB';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Gold Rams chest graphic accent
        roundRectPath(ctx, 32, 53, 16, 7, 2);
        ctx.fillStyle = '#FACC15';
        ctx.fill();
        roundRectPath(ctx, 25, 64, 30, 11, 4);
        ctx.fillStyle = '#3B5B8C';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'red-hoodie-cross': {
        roundRectPath(ctx, 24, 48, 32, 20, 6);
        ctx.fillStyle = '#B9504D';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Kangaroo pocket
        roundRectPath(ctx, 31, 59, 18, 6.5, 2.5);
        ctx.fillStyle = '#A6413E';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.stroke();
        // Silver cross necklace
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(35, 48);
        ctx.lineTo(40, 54);
        ctx.lineTo(45, 48);
        ctx.moveTo(40, 52);
        ctx.lineTo(40, 58);
        ctx.moveTo(37.5, 54.5);
        ctx.lineTo(42.5, 54.5);
        ctx.stroke();
        roundRectPath(ctx, 25, 65, 30, 10, 4);
        ctx.fillStyle = '#33353A';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'white-sweatshirt-cross': {
        roundRectPath(ctx, 24, 48, 32, 19, 6);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Silver cross necklace + lapel mic clip
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(35, 48);
        ctx.lineTo(40, 54);
        ctx.lineTo(45, 48);
        ctx.moveTo(40, 52);
        ctx.lineTo(40, 58);
        ctx.moveTo(37.5, 54.5);
        ctx.lineTo(42.5, 54.5);
        ctx.stroke();
        roundRectPath(ctx, 43.5, 49, 4, 5, 1);
        ctx.fillStyle = '#1E293B';
        ctx.fill();
        roundRectPath(ctx, 25, 65, 30, 10, 4);
        ctx.fillStyle = '#33353A';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'ringer-tee-denim': {
        roundRectPath(ctx, 25, 48, 30, 17, 5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Ringer collar trim
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.arc(40, 47, 5.5, 0.2, Math.PI - 0.2);
        ctx.stroke();
        roundRectPath(ctx, 25, 63, 30, 12, 4);
        ctx.fillStyle = '#314B6E';
        ctx.fill();
        ctx.stroke();
        // Belt & silver buckle
        ctx.fillStyle = '#27272A';
        ctx.fillRect(25, 63, 30, 3.5);
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(38, 63, 4, 3.5);
        break;
      }
      case 'brown-bomber-tee': {
        roundRectPath(ctx, 24, 48, 32, 19, 6);
        ctx.fillStyle = '#9C6B49';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Dark inner tee
        ctx.fillStyle = '#262629';
        ctx.fillRect(35, 49, 10, 17);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(35, 49, 10, 17);
        roundRectPath(ctx, 25, 65, 30, 10, 4);
        ctx.fillStyle = '#33353A';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.stroke();
        break;
      }
      case 'white-tank-pants': {
        roundRectPath(ctx, 27, 47, 26, 6, 3);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        roundRectPath(ctx, 26, 48, 28, 18, 5);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Tank top neckline scoop revealing chest skin
        ctx.beginPath();
        ctx.arc(40, 47, 6.5, 0.15, Math.PI - 0.15);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.stroke();
        roundRectPath(ctx, 25, 64, 30, 11, 4);
        ctx.fillStyle = '#2D333F';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.stroke();
        break;
      }
      case 'black-tee-pants': {
        roundRectPath(ctx, 25, 48, 30, 18, 5);
        ctx.fillStyle = '#1F2024';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#3F3F46';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(40, 47, 5.5, 0.2, Math.PI - 0.2);
        ctx.stroke();
        roundRectPath(ctx, 25, 64, 30, 11, 4);
        ctx.fillStyle = '#33353A';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'black-longsleeve-white-pants': {
        roundRectPath(ctx, 24, 48, 32, 19, 6);
        ctx.fillStyle = '#1F2024';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#3F3F46';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(40, 47, 5.5, 0.2, Math.PI - 0.2);
        ctx.stroke();
        roundRectPath(ctx, 25, 64, 30, 11, 4);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(26, 67.5);
        ctx.lineTo(54, 67.5);
        ctx.moveTo(40, 67.5);
        ctx.lineTo(40, 73.5);
        ctx.stroke();
        break;
      }
      case 'nathan-papa-geng-geng': {
        ctx.beginPath();
        ctx.moveTo(25, 48);
        ctx.lineTo(55, 48);
        ctx.lineTo(59, 78);
        ctx.quadraticCurveTo(40, 82, 21, 78);
        ctx.closePath();
        ctx.fillStyle = '#F8F5EE';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(34, 48);
        ctx.lineTo(40, 53);
        ctx.lineTo(46, 48);
        ctx.closePath();
        ctx.fillStyle = prof.skin;
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(24, 63);
        ctx.lineTo(49, 48);
        ctx.lineTo(53, 50);
        ctx.lineTo(24, 67);
        ctx.closePath();
        ctx.fillStyle = '#EFEAE0';
        ctx.fill();
        ctx.lineWidth = 1.7;
        ctx.stroke();

        roundRectPath(ctx, 24, 63.5, 32, 4, 1.5);
        ctx.fillStyle = '#C8A878';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.strokeStyle = '#A88757';
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.moveTo(43, 66);
        ctx.lineTo(41, 75);
        ctx.moveTo(46, 66);
        ctx.lineTo(48, 75);
        ctx.stroke();
        break;
      }
      case 'gehlee-ball-night': {
        // Bare shoulders + sparkling ice-silver strapless sweetheart slit gown + bare leg slit peek + crisp white heels
        roundRectPath(ctx, 28, 47, 24, 6.2, 3);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        ctx.lineWidth = 2.1;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Bare leg slit peek & crisp white heels peeking below gown hem
        ctx.fillStyle = prof.skin;
        ctx.beginPath();
        ctx.moveTo(43.5, 74.5);
        ctx.quadraticCurveTo(47.2, 77.5, 49.5, 86);
        ctx.lineTo(42.2, 86);
        ctx.quadraticCurveTo(42.6, 79, 43.5, 74.5);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 1.25;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.3;
        roundRectPath(ctx, 31.5, 84.8, 6.2, 2.8, 1.3);
        ctx.fill();
        ctx.stroke();
        roundRectPath(ctx, 42.8, 84.8, 6.2, 2.8, 1.3);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(27, 52);
        ctx.quadraticCurveTo(33.5, 56.2, 40, 53.6);
        ctx.quadraticCurveTo(46.5, 56.2, 53, 52);
        ctx.bezierCurveTo(54.8, 60.5, 54.4, 70.5, 53.5, 86.2);
        ctx.lineTo(48.8, 86.2);
        ctx.quadraticCurveTo(47.2, 77.5, 43.8, 74.5);
        ctx.quadraticCurveTo(42.8, 79.5, 42.4, 86.2);
        ctx.lineTo(26.8, 86.2);
        ctx.bezierCurveTo(25.8, 70.5, 25.4, 60.5, 27, 52);
        ctx.closePath();
        ctx.fillStyle = '#E2E8F0';
        ctx.fill();
        ctx.lineWidth = 2.25;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Inner bodice shimmer highlight
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.moveTo(29, 53.8);
        ctx.quadraticCurveTo(34, 57.2, 40, 55.2);
        ctx.quadraticCurveTo(46, 57.2, 51, 53.8);
        ctx.bezierCurveTo(52.4, 62, 52.2, 71, 51.4, 84.5);
        ctx.lineTo(49.5, 84.5);
        ctx.quadraticCurveTo(47.6, 76.2, 43.8, 72.8);
        ctx.quadraticCurveTo(42, 77.5, 41.2, 84.5);
        ctx.lineTo(28.8, 84.5);
        ctx.bezierCurveTo(28, 71, 27.8, 62, 29, 53.8);
        ctx.closePath();
        ctx.fill();

        // Princess seams & waist contour
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(34, 54.5);
        ctx.quadraticCurveTo(33.5, 68, 32, 84.5);
        ctx.moveTo(40, 54.2);
        ctx.lineTo(40, 84.5);
        ctx.moveTo(46, 54.5);
        ctx.quadraticCurveTo(47, 65, 47.8, 75.5);
        ctx.moveTo(28.2, 62.5);
        ctx.quadraticCurveTo(40, 66.2, 51.8, 62.5);
        ctx.stroke();

        // Silver glitter sparkles + crisp white shimmer dots
        ctx.fillStyle = '#94A3B8';
        for (const [sx, sy] of [
          [31, 58],
          [37, 60],
          [43, 60],
          [49, 58],
          [33, 69],
          [46.5, 69],
          [31.5, 78],
          [37.5, 81],
          [50.5, 78],
        ]) {
          ctx.beginPath();
          ctx.arc(sx, sy, 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#FFFFFF';
        for (const [sx, sy] of [
          [34.5, 57.5],
          [45.5, 57.5],
          [36.5, 73],
          [49.8, 72],
          [33.8, 82],
        ]) {
          ctx.beginPath();
          ctx.arc(sx, sy, 0.78, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'mikee-christmas-yoga': {
        // Bent-forward torso: green patterned hips + red tank with fluffy white Santa fur trim
        ctx.beginPath();
        ctx.moveTo(27, 64);
        ctx.quadraticCurveTo(40, 61, 53, 64);
        ctx.bezierCurveTo(57, 69, 53, 74.5, 40, 73.5);
        ctx.bezierCurveTo(27, 74.5, 23, 69, 27, 64);
        ctx.closePath();
        ctx.fillStyle = '#2E7D4F';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(34, 68, 1.2, 0, Math.PI * 2);
        ctx.arc(48, 67.5, 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(41, 69.5, 1.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(29, 51);
        ctx.lineTo(51, 51);
        ctx.lineTo(53, 66);
        ctx.quadraticCurveTo(40, 69, 27, 66);
        ctx.closePath();
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();

        roundRectPath(ctx, 31, 49, 18, 4.5, 2);
        ctx.fillStyle = prof.skin;
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(29, 52);
        ctx.quadraticCurveTo(34, 57.5, 40, 56);
        ctx.quadraticCurveTo(46, 57.5, 51, 52);
        ctx.quadraticCurveTo(48, 50, 44, 52.5);
        ctx.quadraticCurveTo(40, 50.5, 36, 52.5);
        ctx.quadraticCurveTo(32, 50, 29, 52);
        ctx.closePath();
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'robbie-paisley': {
        // Royal blue short-sleeve button-up with crisp white paisley floral motifs
        roundRectPath(ctx, 25, 48, 30, 22, 5);
        ctx.fillStyle = '#2552B8';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Open shirt collar V
        ctx.beginPath();
        ctx.moveTo(35, 48);
        ctx.lineTo(40, 54);
        ctx.lineTo(45, 48);
        ctx.closePath();
        ctx.fillStyle = prof.skin;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        // White paisley dots/teardrops
        ctx.fillStyle = '#FFFFFF';
        for (const [px, py, rx, ry] of [
          [30, 55, 2.5, 1.8],
          [49, 54, 2.4, 1.7],
          [34, 63, 2.6, 2.0],
          [46, 64, 2.4, 1.9],
          [40, 59, 1.6, 1.6],
        ]) {
          ctx.beginPath();
          ctx.ellipse(px, py, rx, ry, 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'ethan-maroon-jersey': {
        // Maroon open zip jacket over navy #7 sporty mesh jersey
        roundRectPath(ctx, 25, 48, 30, 22, 5);
        ctx.fillStyle = '#1E293B';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Left & right open maroon jacket panels
        roundRectPath(ctx, 24.5, 48, 9.5, 22, 4);
        ctx.fillStyle = '#7F1D2C';
        ctx.fill();
        ctx.stroke();
        roundRectPath(ctx, 46, 48, 9.5, 22, 4);
        ctx.fillStyle = '#7F1D2C';
        ctx.fill();
        ctx.stroke();
        // Iconic bold "#7" on navy jersey center
        ctx.fillStyle = '#E2E8F0';
        ctx.strokeStyle = '#DC2626';
        ctx.lineWidth = 1.2;
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeText('7', 40, 63);
        ctx.fillText('7', 40, 63);
        break;
      }
      case 'calix-pageant-suit': {
        // Brown pinstriped pageant suit, white shirt + tie + white & emerald green sash
        roundRectPath(ctx, 25, 48, 30, 23, 5);
        ctx.fillStyle = '#5C4332';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // White dress shirt V & tie
        ctx.beginPath();
        ctx.moveTo(34, 48);
        ctx.lineTo(40, 58);
        ctx.lineTo(46, 48);
        ctx.closePath();
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(39, 50);
        ctx.lineTo(41, 50);
        ctx.lineTo(41.5, 58);
        ctx.lineTo(38.5, 58);
        ctx.closePath();
        ctx.fillStyle = '#0F766E';
        ctx.fill();
        // Diagonal pageant sash (white with emerald green border)
        ctx.beginPath();
        ctx.moveTo(26, 49);
        ctx.lineTo(33, 49);
        ctx.lineTo(54, 70);
        ctx.lineTo(47, 70);
        ctx.closePath();
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.strokeStyle = '#059669';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        break;
      }
      case 'nicole-pink-tiedye': {
        // Strapless pink/coral tie-dye top + fluffy white ruffled skirt
        roundRectPath(ctx, 29, 48, 22, 6, 3);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        roundRectPath(ctx, 28, 52, 24, 12, 4);
        ctx.fillStyle = '#F472B6';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#FB923C';
        ctx.beginPath();
        ctx.arc(34, 57, 3, 0, Math.PI * 2);
        ctx.arc(45, 59, 2.8, 0, Math.PI * 2);
        ctx.fill();
        // White ruffled mini skirt
        ctx.beginPath();
        ctx.moveTo(27, 63);
        ctx.lineTo(53, 63);
        ctx.lineTo(57, 76);
        ctx.quadraticCurveTo(48, 78, 40, 76);
        ctx.quadraticCurveTo(32, 78, 23, 76);
        ctx.closePath();
        ctx.fillStyle = '#FFFDF8';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'raheel-boxer': {
        // Athletic black boxing tank + crisp white boxing trunks with black waistband
        roundRectPath(ctx, 28, 48, 24, 6, 3);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(27, 50);
        ctx.lineTo(33, 50);
        ctx.quadraticCurveTo(40, 55, 47, 50);
        ctx.lineTo(53, 50);
        ctx.lineTo(54, 66);
        ctx.lineTo(26, 66);
        ctx.closePath();
        ctx.fillStyle = '#18181B';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // White boxing shorts + red accent stripe
        roundRectPath(ctx, 25.5, 65, 29, 12, 3.5);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(26.5, 65.5, 27, 2.8);
        break;
      }
      case 'cianne-red-ruffle': {
        // Crimson ruffled halter dress with glam waist accent
        roundRectPath(ctx, 29, 48, 22, 6, 3);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(27, 51);
        ctx.quadraticCurveTo(40, 48, 53, 51);
        ctx.lineTo(56, 77);
        ctx.quadraticCurveTo(40, 80, 24, 77);
        ctx.closePath();
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Ruffle tiers
        ctx.strokeStyle = '#991B1B';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(27, 58);
        ctx.quadraticCurveTo(40, 62, 53, 58);
        ctx.moveTo(26, 67);
        ctx.quadraticCurveTo(40, 70, 54, 67);
        ctx.stroke();
        break;
      }
      case 'shea-silver-corset': {
        // Strapless silver-grey crystal-trim corset gown
        roundRectPath(ctx, 29, 48, 22, 6, 3);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(27, 51);
        ctx.quadraticCurveTo(33, 49, 40, 52.5);
        ctx.quadraticCurveTo(47, 49, 53, 51);
        ctx.lineTo(57, 81);
        ctx.quadraticCurveTo(40, 84, 23, 81);
        ctx.closePath();
        ctx.fillStyle = '#94A3B8';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Crystal trim sparkles
        ctx.fillStyle = '#F8FAFC';
        for (const [cx, cy] of [[31, 53], [36, 54], [40, 55], [44, 54], [49, 53], [35, 65], [45, 65], [40, 74]]) {
          ctx.beginPath();
          ctx.arc(cx, cy, 1.35, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'ahtisa-muph-sash': {
        // Strapless black leather dress + iconic diagonal white/silver MISS UNIVERSE PHILIPPINES sash
        roundRectPath(ctx, 29, 48, 22, 6, 3);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(27, 51);
        ctx.lineTo(53, 51);
        ctx.lineTo(55, 78);
        ctx.quadraticCurveTo(40, 81, 25, 78);
        ctx.closePath();
        ctx.fillStyle = '#18181B';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Diagonal white/silver Miss Universe Philippines sash
        ctx.beginPath();
        ctx.moveTo(26, 49.5);
        ctx.lineTo(34, 49.5);
        ctx.lineTo(54.5, 76);
        ctx.lineTo(46.5, 76);
        ctx.closePath();
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        // Dark sash lettering ticks
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(31, 54);
        ctx.lineTo(36, 59);
        ctx.moveTo(38, 61);
        ctx.lineTo(43, 66);
        ctx.moveTo(45, 68);
        ctx.lineTo(49, 73);
        ctx.stroke();
        break;
      }
      case 'andrei-converge-9': {
        // Purple & teal-trim Converge FiberXers #9 jersey + basketball shorts
        roundRectPath(ctx, 29, 48, 22, 5, 2.5);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(27, 49);
        ctx.lineTo(34, 49);
        ctx.quadraticCurveTo(40, 54, 46, 49);
        ctx.lineTo(53, 49);
        ctx.lineTo(54, 67);
        ctx.lineTo(26, 67);
        ctx.closePath();
        ctx.fillStyle = '#4C2A85';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Teal side trim & white #9
        ctx.fillStyle = '#2DD4BF';
        ctx.fillRect(27, 50, 2.5, 16);
        ctx.fillRect(50.5, 50, 2.5, 16);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('9', 40, 63);
        // Purple shorts
        roundRectPath(ctx, 25.5, 66, 29, 10, 3);
        ctx.fillStyle = '#3B1E6E';
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'gehlee-pink': {
        // Light blue denim shorts with center fly & hem stitch
        roundRectPath(ctx, 25.5, 64, 29, 10.5, 3.5);
        ctx.fillStyle = '#93C5FD';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#3B82F6';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(40, 66);
        ctx.lineTo(40, 73.5);
        ctx.stroke();
        // Oversized pastel pink knit sweater with ribbed hem
        roundRectPath(ctx, 23.5, 47.5, 33, 20.5, 6);
        ctx.fillStyle = '#F9A8D4';
        ctx.fill();
        ctx.fillStyle = '#F472B6';
        ctx.fillRect(24.5, 64.5, 31, 3);
        roundRectPath(ctx, 23.5, 47.5, 33, 20.5, 6);
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Crimson ribbon-bow motifs printed on sweater front (matches ref)
        ctx.strokeStyle = '#E11D48';
        ctx.lineWidth = 1.65;
        ctx.lineCap = 'round';
        // Upper chest bow
        ctx.beginPath();
        ctx.ellipse(42.5, 53.5, 3, 1.9, -0.25, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(48, 53.5, 3, 1.9, 0.25, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(45.2, 55);
        ctx.lineTo(43.5, 59);
        ctx.moveTo(45.2, 55);
        ctx.lineTo(47.2, 59);
        ctx.stroke();
        // Lower-left side bow
        ctx.beginPath();
        ctx.ellipse(30.5, 60, 2.4, 1.5, -0.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(34.8, 60, 2.4, 1.5, 0.2, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
      case 'race-glasses-coffee': {
        // Wide baggy charcoal/slate shorts (prominent wide flared short legs!)
        ctx.beginPath();
        ctx.moveTo(24.5, 63);
        ctx.lineTo(55.5, 63);
        ctx.lineTo(58.5, 76.5);
        ctx.lineTo(42.5, 76.5);
        ctx.lineTo(40, 71.5);
        ctx.lineTo(37.5, 76.5);
        ctx.lineTo(21.5, 76.5);
        ctx.closePath();
        ctx.fillStyle = '#334155';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Subtle baggy shorts pocket & drawstring detail
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(38.5, 64.5);
        ctx.lineTo(37.5, 68.5);
        ctx.moveTo(41.5, 64.5);
        ctx.lineTo(42.5, 68.5);
        ctx.stroke();
        // Relaxed white sweatshirt
        roundRectPath(ctx, 24, 47.5, 32, 18.5, 5.5);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(40, 47.5, 5.5, 0.2, Math.PI - 0.2);
        ctx.stroke();
        break;
      }
      case 'lorelaine-sleepy': {
        // Bright hot-pink casual shorts (matches ref, no box!)
        ctx.beginPath();
        ctx.moveTo(25.5, 63.5);
        ctx.lineTo(54.5, 63.5);
        ctx.lineTo(57.5, 75.5);
        ctx.lineTo(42, 75.5);
        ctx.lineTo(40, 71.5);
        ctx.lineTo(38, 75.5);
        ctx.lineTo(22.5, 75.5);
        ctx.closePath();
        ctx.fillStyle = '#EC4899';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#BE185D';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(25, 73.2);
        ctx.lineTo(37.5, 73.2);
        ctx.moveTo(42.5, 73.2);
        ctx.lineTo(55, 73.2);
        ctx.stroke();
        // Relaxed black V-neck tee
        roundRectPath(ctx, 25, 48, 30, 18, 5);
        ctx.fillStyle = '#1F2024';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // V-neck collar skin peek
        ctx.beginPath();
        ctx.moveTo(34.5, 48);
        ctx.lineTo(40, 54.5);
        ctx.lineTo(45.5, 48);
        ctx.closePath();
        ctx.fillStyle = prof.skin;
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.stroke();
        break;
      }
      case 'primo-jose-rizal': {
        // Dark charcoal trousers peeking at center split
        roundRectPath(ctx, 26, 68, 28, 9, 3);
        ctx.fillStyle = '#2A2A2D';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Inner buttoned charcoal waistcoat/vest
        roundRectPath(ctx, 32, 49, 16, 20, 2);
        ctx.fillStyle = '#3F3F46';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Left & right open Victorian overcoat panels
        ctx.beginPath();
        ctx.moveTo(24.5, 48);
        ctx.lineTo(34, 48);
        ctx.lineTo(36, 68);
        ctx.lineTo(36.5, 77);
        ctx.lineTo(22.5, 76.5);
        ctx.closePath();
        ctx.fillStyle = '#2D2D30';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(55.5, 48);
        ctx.lineTo(46, 48);
        ctx.lineTo(44, 68);
        ctx.lineTo(43.5, 77);
        ctx.lineTo(57.5, 76.5);
        ctx.closePath();
        ctx.fillStyle = '#2D2D30';
        ctx.fill();
        ctx.stroke();
        // Crisp white high shirt collar + black cravat/tie
        ctx.beginPath();
        ctx.moveTo(33.5, 47.5);
        ctx.lineTo(40, 54.5);
        ctx.lineTo(46.5, 47.5);
        ctx.closePath();
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 1.7;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(38.2, 50.5);
        ctx.lineTo(41.8, 50.5);
        ctx.lineTo(42.2, 56.5);
        ctx.lineTo(40, 58.5);
        ctx.lineTo(37.8, 56.5);
        ctx.closePath();
        ctx.fillStyle = '#18181B';
        ctx.fill();
        // Tiny vest buttons
        ctx.fillStyle = '#18181B';
        for (const by of [60.5, 64, 67.5]) {
          ctx.beginPath();
          ctx.arc(40, by, 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'primo-el-presidente': {
        // Formal charcoal-gray slacks
        roundRectPath(ctx, 26, 68, 28, 8.5, 3);
        ctx.fillStyle = '#4B5563';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Embroidered ivory/cream Barong Tagalog
        roundRectPath(ctx, 24.5, 47.5, 31, 25.5, 4.5);
        ctx.fillStyle = '#F6F1E2';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Vertical callado embroidery panels flanking center placket
        ctx.fillStyle = '#E6DEC7';
        ctx.fillRect(29, 49.5, 7, 21);
        ctx.fillRect(44, 49.5, 7, 21);
        ctx.strokeStyle = '#D1C4A3';
        ctx.lineWidth = 1.1;
        ctx.strokeRect(29, 49.5, 7, 21);
        ctx.strokeRect(44, 49.5, 7, 21);
        // Center button placket + 3 small dark buttons
        ctx.fillStyle = '#FAF7EE';
        ctx.fillRect(38, 49, 4, 16);
        ctx.strokeStyle = '#C9BC9B';
        ctx.lineWidth = 1;
        ctx.strokeRect(38, 49, 4, 16);
        ctx.fillStyle = '#44403C';
        for (const by of [53, 57.5, 62]) {
          ctx.beginPath();
          ctx.arc(40, by, 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
        // Crisp white pointed Barong collar
        ctx.beginPath();
        ctx.moveTo(32.5, 47.5);
        ctx.lineTo(37, 52.5);
        ctx.lineTo(40, 49.5);
        ctx.lineTo(43, 52.5);
        ctx.lineTo(47.5, 47.5);
        ctx.closePath();
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 1.7;
        ctx.strokeStyle = INK;
        ctx.stroke();
        break;
      }
      case 'gehlee-princess': {
        // Bare off-shoulder neckline + ruby teardrop necklace + HUGE 3-tier heavily pleated crimson & ornate gold lace ballgown (front)
        roundRectPath(ctx, 28, 45.8, 24, 6.8, 3);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        ctx.strokeStyle = '#EAB85E';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(32.2, 46.3);
        ctx.quadraticCurveTo(40, 50.8, 47.8, 46.3);
        ctx.stroke();
        ctx.fillStyle = '#FFFDF0';
        ctx.beginPath();
        ctx.arc(34.8, 47.8, 0.8, 0, Math.PI * 2);
        ctx.arc(45.2, 47.8, 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#C8102E';
        ctx.beginPath();
        ctx.arc(37.4, 48.9, 0.7, 0, Math.PI * 2);
        ctx.arc(42.6, 48.9, 0.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(40, 48.2);
        ctx.quadraticCurveTo(41.8, 50.2, 40, 51.8);
        ctx.quadraticCurveTo(38.2, 50.2, 40, 48.2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#F6DE99';
        ctx.lineWidth = 0.75;
        ctx.stroke();
        // Tiny ivory princess heels barely peeking beneath front hem
        ctx.fillStyle = '#FFF9EE';
        ctx.strokeStyle = '#5A4223';
        ctx.lineWidth = 1.15;
        for (const hx of [35.8, 44.2]) {
          ctx.beginPath();
          ctx.ellipse(hx, 91.2, 3.4, 2.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        // Huge flared crimson satin ballgown silhouette
        ctx.beginPath();
        ctx.moveTo(31, 59.5);
        ctx.lineTo(49, 59.5);
        ctx.bezierCurveTo(61.5, 67.5, 70, 77.5, 69, 89.2);
        ctx.quadraticCurveTo(55, 94, 40, 91.6);
        ctx.quadraticCurveTo(25, 94, 11, 89.2);
        ctx.bezierCurveTo(10, 77.5, 18.5, 67.5, 31, 59.5);
        ctx.closePath();
        ctx.fillStyle = '#8B1228';
        ctx.fill();
        ctx.lineWidth = 2.25;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Tier 3 bottom billowing ruffle + thick ornate gold lace hem + pleat creases
        ctx.beginPath();
        ctx.moveTo(14, 80);
        ctx.bezierCurveTo(20, 84, 28, 81.2, 34, 85);
        ctx.bezierCurveTo(37.5, 82.2, 42.5, 82.2, 46, 85);
        ctx.bezierCurveTo(52, 81.2, 60, 84, 66, 80);
        ctx.lineTo(68.6, 88.4);
        ctx.quadraticCurveTo(64, 92, 58, 89.2);
        ctx.quadraticCurveTo(52, 93, 46, 89.8);
        ctx.quadraticCurveTo(40, 93.2, 34, 89.8);
        ctx.quadraticCurveTo(28, 93, 22, 89.2);
        ctx.quadraticCurveTo(16, 92, 11.4, 88.4);
        ctx.closePath();
        ctx.fillStyle = '#B21B35';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.45;
        ctx.stroke();
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#F6DE99';
        ctx.lineWidth = 2.7;
        ctx.beginPath();
        ctx.moveTo(11.8, 87.8);
        ctx.quadraticCurveTo(16, 91.2, 21.8, 88.2);
        ctx.quadraticCurveTo(27.5, 92.2, 34, 88.8);
        ctx.quadraticCurveTo(40, 92.4, 46, 88.8);
        ctx.quadraticCurveTo(52.5, 92.2, 58.2, 88.2);
        ctx.quadraticCurveTo(64, 91.2, 68.2, 87.8);
        ctx.stroke();
        ctx.save();
        ctx.setLineDash([1.8, 1.3]);
        ctx.strokeStyle = '#FFF9DC';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = '#620C1C';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(21, 81.6);
        ctx.lineTo(17.5, 88.2);
        ctx.moveTo(28, 82.6);
        ctx.lineTo(27, 89.5);
        ctx.moveTo(35.5, 83.4);
        ctx.lineTo(35, 89.8);
        ctx.moveTo(44.5, 83.4);
        ctx.lineTo(45, 89.8);
        ctx.moveTo(52, 82.6);
        ctx.lineTo(53, 89.5);
        ctx.moveTo(59, 81.6);
        ctx.lineTo(62.5, 88.2);
        ctx.stroke();
        // Tier 2 mid sweeping ruffle + ornate gold lace border + pleat creases
        ctx.beginPath();
        ctx.moveTo(19, 69.8);
        ctx.bezierCurveTo(25, 74.2, 32, 71.5, 40, 75.8);
        ctx.bezierCurveTo(48, 71.5, 55, 74.2, 61, 69.8);
        ctx.lineTo(65.2, 79.4);
        ctx.quadraticCurveTo(59, 83.2, 52.5, 80);
        ctx.quadraticCurveTo(46.5, 84, 40, 80.8);
        ctx.quadraticCurveTo(33.5, 84, 27.5, 80);
        ctx.quadraticCurveTo(21, 83.2, 14.8, 79.4);
        ctx.closePath();
        ctx.fillStyle = '#C82640';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.45;
        ctx.stroke();
        ctx.strokeStyle = '#F6DE99';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(15.2, 78.8);
        ctx.quadraticCurveTo(21, 82.3, 27.4, 79.2);
        ctx.quadraticCurveTo(33.5, 83.1, 40, 79.9);
        ctx.quadraticCurveTo(46.5, 83.1, 52.6, 79.2);
        ctx.quadraticCurveTo(59, 82.3, 64.8, 78.8);
        ctx.stroke();
        ctx.save();
        ctx.setLineDash([1.7, 1.25]);
        ctx.strokeStyle = '#FFF9DC';
        ctx.lineWidth = 1.15;
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = '#620C1C';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(26, 72);
        ctx.lineTo(23.5, 78.8);
        ctx.moveTo(33.5, 73.2);
        ctx.lineTo(32.5, 80.2);
        ctx.moveTo(40, 74.8);
        ctx.lineTo(40, 80.4);
        ctx.moveTo(46.5, 73.2);
        ctx.lineTo(47.5, 80.2);
        ctx.moveTo(54, 72);
        ctx.lineTo(56.5, 78.8);
        ctx.stroke();
        // Tier 1 upper hip swag ruffle + ornate gold lace border
        ctx.beginPath();
        ctx.moveTo(27.2, 60);
        ctx.lineTo(52.8, 60);
        ctx.lineTo(60, 69.2);
        ctx.quadraticCurveTo(53, 73.2, 46.5, 69.8);
        ctx.quadraticCurveTo(40, 73.8, 33.5, 69.8);
        ctx.quadraticCurveTo(27, 73.2, 20, 69.2);
        ctx.closePath();
        ctx.fillStyle = '#B21B35';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.strokeStyle = '#F6DE99';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(20.5, 68.7);
        ctx.quadraticCurveTo(27, 72.3, 33.4, 69);
        ctx.quadraticCurveTo(40, 72.9, 46.6, 69);
        ctx.quadraticCurveTo(53, 72.3, 59.5, 68.7);
        ctx.stroke();
        ctx.save();
        ctx.setLineDash([1.6, 1.15]);
        ctx.strokeStyle = '#FFF9DC';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();
        // Ornate crimson satin & gold corset bodice: scalloped ivory lace top, vertical pearl/gold buttons, ruby waist diamond & 3 pearl swags
        ctx.beginPath();
        ctx.moveTo(29, 50.5);
        ctx.quadraticCurveTo(34.5, 52.8, 40, 51.2);
        ctx.quadraticCurveTo(45.5, 52.8, 51, 50.5);
        ctx.lineTo(48.2, 60.6);
        ctx.quadraticCurveTo(40, 62.8, 31.8, 60.6);
        ctx.closePath();
        ctx.fillStyle = '#B21B35';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.75;
        ctx.stroke();
        ctx.strokeStyle = '#FFF9DC';
        ctx.lineWidth = 1.55;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(29.4, 51);
        ctx.quadraticCurveTo(32.5, 53.3, 35.2, 51.7);
        ctx.quadraticCurveTo(37.8, 53.3, 40, 51.4);
        ctx.quadraticCurveTo(42.2, 53.3, 44.8, 51.7);
        ctx.quadraticCurveTo(47.5, 53.3, 50.6, 51);
        ctx.stroke();
        ctx.strokeStyle = '#620C1C';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(33.2, 52.2);
        ctx.lineTo(35.8, 60.2);
        ctx.moveTo(46.8, 52.2);
        ctx.lineTo(44.2, 60.2);
        ctx.stroke();
        for (const [by, bc] of [[53.6, '#FFFDF0'], [56.1, '#F6DE99'], [58.7, '#FFFDF0']] as const) {
          ctx.fillStyle = bc;
          ctx.strokeStyle = '#C59B38';
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          ctx.arc(40, by, 1.05, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.save();
        ctx.lineCap = 'round';
        ctx.setLineDash([1.3, 0.95]);
        ctx.strokeStyle = '#FFFDF0';
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(30.5, 52.1);
        ctx.quadraticCurveTo(35.2, 56.8, 40, 51.9);
        ctx.quadraticCurveTo(44.8, 56.8, 49.5, 52.1);
        ctx.stroke();
        ctx.setLineDash([1.25, 0.9]);
        ctx.strokeStyle = '#F6DE99';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(31.6, 53.5);
        ctx.quadraticCurveTo(35.6, 58.6, 40, 52.7);
        ctx.quadraticCurveTo(44.4, 58.6, 48.4, 53.5);
        ctx.stroke();
        ctx.setLineDash([1.05, 0.85]);
        ctx.strokeStyle = '#FFFDF0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(32.4, 55);
        ctx.quadraticCurveTo(36, 59.8, 40, 53.8);
        ctx.quadraticCurveTo(44, 59.8, 47.6, 55);
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = '#F6DE99';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(31.4, 60.5);
        ctx.quadraticCurveTo(40, 62.9, 48.6, 60.5);
        ctx.stroke();
        ctx.fillStyle = '#C8102E';
        ctx.strokeStyle = '#F6DE99';
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(40, 59.6);
        ctx.lineTo(41.2, 61.1);
        ctx.lineTo(40, 62.6);
        ctx.lineTo(38.8, 61.1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'victoria-josephine-bracken': {
        // Tiny dark brown slippers barely peeking beneath floor-length checkered saya hem
        ctx.fillStyle = '#5C3A21';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        for (const sx of [35.5, 44.5]) {
          ctx.beginPath();
          ctx.ellipse(sx, 91, 3.6, 2.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Floor-length crimson & cream gingham checkered saya w/ gentle right-side train flare
        const traceFrontSaya = () => {
          ctx.beginPath();
          ctx.moveTo(27.5, 61.5);
          ctx.lineTo(52.5, 61.5);
          ctx.bezierCurveTo(57.5, 70.5, 60.8, 80.5, 62.5, 89.2);
          ctx.quadraticCurveTo(50, 92.6, 40, 91);
          ctx.quadraticCurveTo(30, 92.6, 20.5, 89.2);
          ctx.bezierCurveTo(19, 80, 22.5, 70, 27.5, 61.5);
          ctx.closePath();
        };
        this.drawGinghamSaya(ctx, traceFrontSaya, [28, 34, 40, 46, 52], 62.5, 89.5);

        // Cream baro blouse torso
        roundRectPath(ctx, 25, 47.8, 30, 15.5, 4.8);
        ctx.fillStyle = '#FFF9EC';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Draped scalloped ivory-lace pañuelo shoulder shawl crossing at center chest w/ lower shawl tails
        ctx.beginPath();
        ctx.moveTo(24, 48.2);
        ctx.quadraticCurveTo(31, 47, 36.5, 50.5);
        ctx.lineTo(40, 56.5);
        ctx.lineTo(43.5, 50.5);
        ctx.quadraticCurveTo(49, 47, 56, 48.2);
        ctx.lineTo(56.5, 55);
        ctx.quadraticCurveTo(50.5, 59, 43.8, 59);
        ctx.lineTo(46.2, 62.8);
        ctx.lineTo(40, 58.6);
        ctx.lineTo(33.8, 62.8);
        ctx.lineTo(36.2, 59);
        ctx.quadraticCurveTo(29.5, 59, 23.5, 55);
        ctx.closePath();
        ctx.fillStyle = '#FFFDF6';
        ctx.fill();
        ctx.lineWidth = 1.65;
        ctx.strokeStyle = '#9C7A54';
        ctx.stroke();

        // Scalloped embroidery trim & lace dots along pañuelo edges
        ctx.strokeStyle = '#D6C29F';
        ctx.lineWidth = 1.15;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(24.5, 54.4);
        ctx.quadraticCurveTo(30.5, 58.2, 36.8, 58.2);
        ctx.moveTo(55.5, 54.4);
        ctx.quadraticCurveTo(49.5, 58.2, 43.2, 58.2);
        ctx.stroke();
        ctx.fillStyle = '#D6C29F';
        for (const [dx, dy] of [[27.5, 54.5], [32, 56.4], [48, 56.4], [52.5, 54.5]] as const) {
          ctx.beginPath();
          ctx.arc(dx, dy, 0.8, 0, Math.PI * 2);
          ctx.fill();
        }

        // Round gold filigree brooch pinning the pañuelo at center chest
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#B45309';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.arc(40, 56.2, 2.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath();
        ctx.arc(39.4, 55.5, 0.9, 0, Math.PI * 2);
        ctx.fill();

        // Small white sampaguita floral corsage w/ twin green leaves on upper-right chest/shoulder
        ctx.fillStyle = '#4ADE80';
        ctx.strokeStyle = '#166534';
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.ellipse(44.2, 52.6, 2.6, 1.15, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(48.2, 52.2, 2.4, 1.1, 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 0.7;
        for (let p = 0; p < 5; p++) {
          const a = -Math.PI / 2 + (p * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.arc(46.2 + Math.cos(a) * 1.55, 52 + Math.sin(a) * 1.55, 1.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(46.2, 52, 0.85, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'gehlee-majorette': {
        // Royal blue pleated skirt w/ white gussets
        ctx.beginPath();
        ctx.moveTo(26, 62);
        ctx.lineTo(54, 62);
        ctx.lineTo(59.5, 74.5);
        ctx.lineTo(20.5, 74.5);
        ctx.closePath();
        ctx.fillStyle = '#1D4ED8';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        for (const gx of [31, 40, 49]) {
          ctx.beginPath();
          ctx.moveTo(gx - 2, 64);
          ctx.lineTo(gx + 2, 64);
          ctx.lineTo(gx + 3.4, 74);
          ctx.lineTo(gx - 3.4, 74);
          ctx.closePath();
          ctx.fill();
        }
        // Royal blue military jacket w/ silver braids, red badge & white belt
        roundRectPath(ctx, 24.5, 47.5, 31, 16, 4.5);
        ctx.fillStyle = '#1E40AF';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(31, 52);
        ctx.lineTo(49, 52);
        ctx.moveTo(31, 56.5);
        ctx.lineTo(49, 56.5);
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(24.5, 60.5, 31, 4);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(24.5, 60.5, 31, 4);
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(37, 60.5, 6, 4);
        roundRectPath(ctx, 33, 52.5, 14, 4, 1);
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 3.2px Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('GEHLEE', 40, 54.6);
        break;
      }
      case 'gehlee-unicorn': {
        // White plush unicorn kigurumi w/ collar ruff, mini bow, zipper placket, stitched belly & crisp stars/heart
        roundRectPath(ctx, 23, 47, 34, 29.5, 9.5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#F9A8D4';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(25, 49);
        ctx.quadraticCurveTo(30, 53.5, 35, 50.5);
        ctx.quadraticCurveTo(40, 54, 45, 50.5);
        ctx.quadraticCurveTo(50, 53.5, 55, 49);
        ctx.stroke();
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(40, 48);
        ctx.lineTo(40, 53.5);
        ctx.stroke();
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(40, 63, 10, 10.8, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#FCE7F3';
        ctx.fill();
        ctx.setLineDash([2.4, 1.5]);
        ctx.strokeStyle = '#F9A8D4';
        ctx.lineWidth = 1.15;
        ctx.stroke();
        ctx.restore();
        // Mini pastel neck bow
        ctx.fillStyle = '#F472B6';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(37.4, 50.4, 2.5, 1.4, -0.24, 0, Math.PI * 2);
        ctx.ellipse(42.6, 50.4, 2.5, 1.4, 0.24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.arc(40, 50.5, 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Pastel stars & center heart
        const drawStar4 = (sx: number, sy: number, r: number, col: string) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(sx, sy - r);
          ctx.lineTo(sx + r * 0.35, sy - r * 0.35);
          ctx.lineTo(sx + r, sy);
          ctx.lineTo(sx + r * 0.35, sy + r * 0.35);
          ctx.lineTo(sx, sy + r);
          ctx.lineTo(sx - r * 0.35, sy + r * 0.35);
          ctx.lineTo(sx - r, sy);
          ctx.lineTo(sx - r * 0.35, sy - r * 0.35);
          ctx.closePath();
          ctx.fill();
        };
        drawStar4(29.5, 57, 3.6, '#FDE047');
        drawStar4(50.2, 58, 3.3, '#93C5FD');
        drawStar4(36, 71, 3, '#C4B5FD');
        drawStar4(45, 70, 2.5, '#6EE7B7');
        ctx.fillStyle = '#F9A8D4';
        ctx.beginPath();
        ctx.moveTo(40, 61);
        ctx.bezierCurveTo(38.6, 58.6, 35.6, 59.8, 36.8, 62.6);
        ctx.lineTo(40, 65.8);
        ctx.lineTo(43.2, 62.6);
        ctx.bezierCurveTo(44.4, 59.8, 41.4, 58.6, 40, 61);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'eugene-george': {
        // Sky-blue George Pig onesie w/ collar arc, subtle zipper seam & stitched light blue belly oval
        roundRectPath(ctx, 23.5, 47, 33, 29, 9);
        ctx.fillStyle = '#60A5FA';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#2563EB';
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(28, 49.5);
        ctx.quadraticCurveTo(40, 53.2, 52, 49.5);
        ctx.moveTo(40, 48.2);
        ctx.lineTo(40, 54.2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(40, 63, 9.5, 10, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#BFDBFE';
        ctx.fill();
        ctx.strokeStyle = '#93C5FD';
        ctx.lineWidth = 1;
        ctx.stroke();
        break;
      }
      case 'eugene-dolphin': {
        // Sky-blue plush dolphin kigurumi w/ crisp white belly patch, center zipper & light-blue collar arc
        roundRectPath(ctx, 23.5, 47, 33, 29, 9);
        ctx.fillStyle = '#589ED9';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(40, 64.5, 9.5, 10.6, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.strokeStyle = '#CBE5FA';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(28, 49.5);
        ctx.quadraticCurveTo(40, 53.2, 52, 49.5);
        ctx.stroke();
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(40, 48.5);
        ctx.lineTo(40, 60.5);
        ctx.stroke();
        break;
      }
      case 'eugene-salmon': {
        // Coral-salmon plush kigurumi w/ cream belly panel, zipper seam & collar arc
        roundRectPath(ctx, 23.5, 47, 33, 29, 9);
        ctx.fillStyle = '#F27D6B';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(40, 64.5, 9.8, 10.8, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#FCEAD7';
        ctx.fill();
        ctx.strokeStyle = '#E89A8B';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.strokeStyle = '#FCEAD7';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(28, 49.5);
        ctx.quadraticCurveTo(40, 53.2, 52, 49.5);
        ctx.stroke();
        ctx.strokeStyle = '#D97F70';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(40, 48.5);
        ctx.lineTo(40, 61.5);
        ctx.stroke();
        break;
      }
      case 'andrei-godzilla': {
        // Plush charcoal-slate Godzilla kigurumi onesie w/ ribbed light-gray belly panel & zipper
        roundRectPath(ctx, 23, 47, 34, 29.5, 9.5);
        ctx.fillStyle = '#4B5558';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Collar seam shadow
        ctx.strokeStyle = '#3A4346';
        ctx.lineWidth = 1.7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(26, 49);
        ctx.quadraticCurveTo(40, 53.6, 54, 49);
        ctx.stroke();
        // Ribbed light-gray belly oval
        ctx.beginPath();
        ctx.ellipse(40, 63.4, 10, 10.8, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#9FA8AA';
        ctx.fill();
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = '#3A4346';
        ctx.stroke();
        // Horizontal belly ribs
        ctx.strokeStyle = '#6B7578';
        ctx.lineWidth = 1.25;
        for (const [lx, rx, ry] of [
          [32.4, 47.6, 56.2],
          [30.8, 49.2, 60],
          [30.4, 49.6, 63.8],
          [31.2, 48.8, 67.6],
          [33.2, 46.8, 71.2],
        ]) {
          ctx.beginPath();
          ctx.moveTo(lx, ry);
          ctx.quadraticCurveTo(40, ry + 1.3, rx, ry);
          ctx.stroke();
        }
        // Center vertical zipper + silver zipper pull tab at collar
        ctx.strokeStyle = '#3A4346';
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(40, 48.4);
        ctx.lineTo(40, 73.8);
        ctx.stroke();
        roundRectPath(ctx, 38.8, 49.8, 2.4, 3.2, 0.7);
        ctx.fillStyle = '#CBD5E1';
        ctx.fill();
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = '#3A4346';
        ctx.stroke();
        break;
      }
      case 'nathan-lapu-lapu': {
        // Shirtless Pintados warrior chest w/ gold neck collar, tribal tattoos & red bahag loincloth w/ front drape & gold trim
        roundRectPath(ctx, 25, 47.5, 30, 20.5, 8);
        ctx.fillStyle = prof.skin;
        ctx.fill();
        ctx.lineWidth = 2.25;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Subtle muscular pec/abs contour
        ctx.strokeStyle = '#B56D43';
        ctx.lineWidth = 1.15;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(29.5, 56.5);
        ctx.quadraticCurveTo(34.5, 58, 39, 56);
        ctx.moveTo(50.5, 56.5);
        ctx.quadraticCurveTo(45.5, 58, 41, 56);
        ctx.moveTo(40, 55.5);
        ctx.lineTo(40, 62.5);
        ctx.stroke();

        // Gold neck collar ring
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(31, 48.8);
        ctx.quadraticCurveTo(40, 53.4, 49, 48.8);
        ctx.stroke();
        ctx.strokeStyle = '#92400E';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(31, 50);
        ctx.quadraticCurveTo(40, 54.6, 49, 50);
        ctx.stroke();

        // Pintados tribal geometric tattoos across chest & center torso
        ctx.strokeStyle = '#4A352A';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(28.5, 53);
        ctx.quadraticCurveTo(40, 56.5, 51.5, 53);
        ctx.moveTo(31, 59.5);
        ctx.lineTo(36, 59.5);
        ctx.moveTo(44, 59.5);
        ctx.lineTo(49, 59.5);
        ctx.stroke();

        // Crimson wrapped bahag skirt + center flap + gold geometric trim
        ctx.beginPath();
        ctx.moveTo(24.5, 64);
        ctx.lineTo(55.5, 64);
        ctx.lineTo(57.2, 76.5);
        ctx.quadraticCurveTo(40, 78.5, 22.8, 76.5);
        ctx.closePath();
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(25, 74.2);
        ctx.quadraticCurveTo(40, 75.8, 55, 74.2);
        ctx.stroke();

        roundRectPath(ctx, 24, 63, 32, 4.4, 1.5);
        ctx.fillStyle = '#B91C1C';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = INK;
        ctx.stroke();

        roundRectPath(ctx, 35.5, 65.5, 9, 13.5, 1.5);
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.lineWidth = 1.75;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(36.8, 76.5);
        ctx.lineTo(43.2, 76.5);
        ctx.stroke();
        break;
      }
      case 'nicole-peppa': {
        // Bright red flared A-line Peppa dress w/ neckline trim & crimson hem shadow
        ctx.beginPath();
        ctx.moveTo(27, 48);
        ctx.lineTo(53, 48);
        ctx.lineTo(60.5, 74.5);
        ctx.quadraticCurveTo(40, 77, 19.5, 74.5);
        ctx.closePath();
        ctx.fillStyle = '#EF4444';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#DC2626';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(21.8, 72.2);
        ctx.quadraticCurveTo(40, 74.4, 58.2, 72.2);
        ctx.stroke();
        ctx.strokeStyle = '#FCA5A5';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(29.5, 49.6);
        ctx.quadraticCurveTo(40, 52.8, 50.5, 49.6);
        ctx.stroke();
        break;
      }
      case 'anthony-ending-fairy': {
        // Sparkly 2-tier lavender tulle fairy dress w/ floral neckline garland, sparkle seam, floral waist belt & dangling pearl vines
        ctx.beginPath();
        ctx.moveTo(29, 59.5);
        ctx.lineTo(51, 59.5);
        ctx.lineTo(61, 75);
        ctx.quadraticCurveTo(52, 78.5, 40, 77.5);
        ctx.quadraticCurveTo(28, 78.5, 19, 75);
        ctx.closePath();
        ctx.fillStyle = '#C4B5FD';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = '#7C3AED';
        ctx.stroke();
        // Scalloped lilac bottom ruffle hem
        ctx.strokeStyle = '#DDD6FE';
        ctx.lineWidth = 2.1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(19.5, 74.5);
        ctx.quadraticCurveTo(24.5, 77.5, 29.5, 75.5);
        ctx.quadraticCurveTo(34.8, 78.5, 40, 76.2);
        ctx.quadraticCurveTo(45.2, 78.5, 50.5, 75.5);
        ctx.quadraticCurveTo(55.5, 77.5, 60.5, 74.5);
        ctx.stroke();
        // Upper sheer tulle tier
        ctx.beginPath();
        ctx.moveTo(29.5, 59.5);
        ctx.lineTo(50.5, 59.5);
        ctx.lineTo(56.8, 68.5);
        ctx.quadraticCurveTo(49, 72, 40, 70.2);
        ctx.quadraticCurveTo(31, 72, 23.2, 68.5);
        ctx.closePath();
        ctx.fillStyle = '#DDD6FE';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#8B5CF6';
        ctx.stroke();
        // Vertical tulle drape creases
        ctx.save();
        ctx.globalAlpha = 0.6;
        ctx.strokeStyle = '#A78BFA';
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(35, 61);
        ctx.lineTo(31, 75);
        ctx.moveTo(40, 61);
        ctx.lineTo(40, 76);
        ctx.moveTo(45, 61);
        ctx.lineTo(49, 75);
        ctx.stroke();
        ctx.restore();
        // Fitted sparkly lavender bodice
        ctx.beginPath();
        ctx.moveTo(29, 48.2);
        ctx.quadraticCurveTo(34.5, 51, 40, 49.5);
        ctx.quadraticCurveTo(45.5, 51, 51, 48.2);
        ctx.lineTo(49.5, 60);
        ctx.lineTo(30.5, 60);
        ctx.closePath();
        ctx.fillStyle = '#C4B5FD';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Sweetheart floral neckline garland
        ctx.strokeStyle = '#8B5CF6';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(30, 48.8);
        ctx.quadraticCurveTo(40, 53.8, 50, 48.8);
        ctx.stroke();
        const neckBlossoms: Array<[number, number, string]> = [
          [31.5, 49.8, '#F9A8D4'],
          [35.8, 51.4, '#C084FC'],
          [40, 51.8, '#F472B6'],
          [44.2, 51.4, '#DDD6FE'],
          [48.5, 49.8, '#F9A8D4'],
        ];
        for (const [fx, fy, col] of neckBlossoms) {
          ctx.fillStyle = col;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 0.45;
          ctx.beginPath();
          ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FDE047';
          ctx.beginPath();
          ctx.arc(fx, fy, 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
        // Vertical sparkle center seam + criss-cross pearl swag
        ctx.save();
        ctx.setLineDash([1.2, 1]);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(40, 53.5);
        ctx.lineTo(40, 59.2);
        ctx.stroke();
        ctx.setLineDash([1.1, 0.9]);
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(33.5, 53.2);
        ctx.quadraticCurveTo(40, 57.5, 46.5, 53.2);
        ctx.stroke();
        ctx.restore();
        // Floral waist belt + dangling pearl vines
        const waistBlossoms: Array<[number, number, string]> = [
          [32, 59.8, '#F9A8D4'],
          [36, 60.4, '#C084FC'],
          [40, 60.6, '#F472B6'],
          [44, 60.4, '#DDD6FE'],
          [48, 59.8, '#F9A8D4'],
        ];
        for (const [wx, wy, col] of waistBlossoms) {
          ctx.fillStyle = col;
          ctx.strokeStyle = INK;
          ctx.lineWidth = 0.55;
          ctx.beginPath();
          ctx.arc(wx, wy, 2.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FDE047';
          ctx.beginPath();
          ctx.arc(wx, wy, 0.75, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.save();
        ctx.setLineDash([1.2, 1.2]);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(34, 62);
        ctx.quadraticCurveTo(35, 65.5, 34.2, 68.5);
        ctx.moveTo(46, 62);
        ctx.quadraticCurveTo(45, 65.5, 45.8, 68.5);
        ctx.stroke();
        ctx.restore();
        // Crisp scattered tulle micro-sparkles
        ctx.fillStyle = '#FFFFFF';
        for (const [sx, sy] of [[28, 65.5], [52, 65.5], [33, 72.5], [47, 72.5]]) {
          ctx.beginPath();
          ctx.arc(sx, sy, 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.moveTo(40, 66);
        ctx.lineTo(40.6, 67.4);
        ctx.lineTo(42, 68);
        ctx.lineTo(40.6, 68.6);
        ctx.lineTo(40, 70);
        ctx.lineTo(39.4, 68.6);
        ctx.lineTo(38, 68);
        ctx.lineTo(39.4, 67.4);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'daniela-we-dont-want-it': {
        // Denim shorts + waist seam + black off-shoulder top w/ red strap & DANIELA nametag
        roundRectPath(ctx, 25, 64, 30, 11.5, 4);
        ctx.fillStyle = '#60A5FA';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#2563EB';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(25.5, 67);
        ctx.lineTo(54.5, 67);
        ctx.stroke();
        roundRectPath(ctx, 25, 49.5, 30, 16, 4.5);
        ctx.fillStyle = '#18181B';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#DC2626';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(31, 46.5);
        ctx.lineTo(31.5, 50.5);
        ctx.moveTo(49, 46.5);
        ctx.lineTo(48.5, 50.5);
        ctx.stroke();
        roundRectPath(ctx, 32, 54, 16, 4.5, 1.2);
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 3.4px Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('DANIELA', 40, 56.4);
        break;
      }
      case 'ethan-dino':
      case 'calix-dino': {
        const isBlue = prof.outfitStyle === 'ethan-dino';
        const bodyCol = isBlue ? '#3B82F6' : '#4ADE80';
        const bellyCol = isBlue ? '#DBEAFE' : '#DCFCE7';
        roundRectPath(ctx, 23.5, 47, 33, 29, 9);
        ctx.fillStyle = bodyCol;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(40, 63, 9.5, 10.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = bellyCol;
        ctx.fill();
        break;
      }
      case 'race-marlboro': {
        // Black racing pants w/ red side stripe + red & white chevron racing jacket + Marlboro wordmark
        roundRectPath(ctx, 25, 65, 30, 11, 3.5);
        ctx.fillStyle = '#18181B';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(25, 65.5, 3, 10);
        ctx.fillRect(52, 65.5, 3, 10);
        roundRectPath(ctx, 24, 47.5, 32, 20, 5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.stroke();
        // Red chevron racing shoulder & chest yoke
        ctx.beginPath();
        ctx.moveTo(24, 47.5);
        ctx.lineTo(56, 47.5);
        ctx.lineTo(56, 58);
        ctx.lineTo(40, 51.5);
        ctx.lineTo(24, 58);
        ctx.closePath();
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.stroke();
        // Dark ribbed collar & waist cuff
        ctx.fillStyle = '#18181B';
        ctx.fillRect(24.5, 65, 31, 3);
        ctx.fillRect(32, 46.5, 16, 3.4);
        // Marlboro chest wordmark + tiny racing badges
        ctx.font = '800 5.6px Nunito, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#18181B';
        ctx.fillText('Marlboro', 40, 61.5);
        break;
      }
      case 'race-disappointed': {
        // Dark charcoal pants + red/navy/white plaid shirt placket + dark navy quilted puffer vest
        roundRectPath(ctx, 25, 65.5, 30, 11, 3.2);
        ctx.fillStyle = '#2E3038';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Plaid center shirt placket
        ctx.fillStyle = '#9B2C3E';
        ctx.fillRect(33.5, 46.8, 13, 21.5);
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = INK;
        ctx.strokeRect(33.5, 46.8, 13, 21.5);
        ctx.strokeStyle = '#1E2B45';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(36.5, 47.5);
        ctx.lineTo(36.5, 68);
        ctx.moveTo(43.5, 47.5);
        ctx.lineTo(43.5, 68);
        ctx.moveTo(34, 51.5);
        ctx.lineTo(46, 51.5);
        ctx.moveTo(34, 61.5);
        ctx.lineTo(46, 61.5);
        ctx.stroke();
        ctx.strokeStyle = '#F1F5F9';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(40, 47.5);
        ctx.lineTo(40, 68);
        ctx.moveTo(34, 56.5);
        ctx.lineTo(46, 56.5);
        ctx.moveTo(34, 65.5);
        ctx.lineTo(46, 65.5);
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 0.5;
        for (const by of [51.5, 56.5, 61.5, 65.5]) {
          ctx.beginPath();
          ctx.arc(40, by, 0.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        // Left & right navy quilted puffer vest panels
        for (const [vx, vw, dir] of [
          [24, 10.6, 1],
          [45.4, 10.6, -1],
        ] as const) {
          roundRectPath(ctx, vx, 47.6, vw, 20.8, 3);
          ctx.fillStyle = '#26344B';
          ctx.fill();
          ctx.lineWidth = 2.1;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.strokeStyle = '#111827';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          for (const ly of [52.8, 58, 63.2]) {
            ctx.moveTo(vx, ly);
            ctx.lineTo(vx + vw, ly);
          }
          ctx.stroke();
          ctx.strokeStyle = '#3A4E6E';
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (const ly of [49.4, 54.6, 59.8]) {
            ctx.moveTo(vx + 1.5, ly);
            ctx.lineTo(vx + vw - 1.5, ly);
          }
          ctx.stroke();
          // Stand-up collar wing
          ctx.beginPath();
          const cx0 = dir === 1 ? 29.5 : 50.5;
          ctx.moveTo(cx0, 46);
          ctx.lineTo(cx0 + dir * 6, 47.5);
          ctx.lineTo(cx0 + dir * 5, 51.5);
          ctx.lineTo(cx0, 49.2);
          ctx.closePath();
          ctx.fillStyle = '#1E2B45';
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = INK;
          ctx.stroke();
        }
        // Hands resting visibly on hips (naka-pamewang)
        for (const hx of [23.6, 56.4]) {
          ctx.beginPath();
          ctx.arc(hx, 65.8, 3.9, 0, Math.PI * 2);
          ctx.fillStyle = prof.skin;
          ctx.fill();
          ctx.lineWidth = 1.9;
          ctx.strokeStyle = INK;
          ctx.stroke();
        }
        break;
      }
      case 'lans-uchiha-hyuga': {
        // Front view: dark charcoal shinobi pants + navy-charcoal fleece zip jacket + fluffy high collar + silver zipper & pockets
        roundRectPath(ctx, 25, 66.5, 30, 9.5, 3.2);
        ctx.fillStyle = '#252932';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = '#1E222B';
        ctx.stroke();
        roundRectPath(ctx, 24, 47.5, 32, 22, 6);
        ctx.fillStyle = '#384152';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = '#1E222B';
        ctx.stroke();
        // Darker ribbed bottom hem
        roundRectPath(ctx, 24.4, 65.8, 31.2, 3.6, 1.6);
        ctx.fillStyle = '#262D3B';
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = '#1E222B';
        ctx.stroke();
        // Fluffy high stand-up fleece collar
        ctx.beginPath();
        ctx.moveTo(28.2, 47.8);
        ctx.quadraticCurveTo(34, 52.4, 40, 51);
        ctx.quadraticCurveTo(46, 52.4, 51.8, 47.8);
        ctx.lineTo(50.2, 44.8);
        ctx.quadraticCurveTo(45, 48.2, 40, 47.4);
        ctx.quadraticCurveTo(35, 48.2, 29.8, 44.8);
        ctx.closePath();
        ctx.fillStyle = '#475369';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = '#1E222B';
        ctx.stroke();
        // Vertical silver center zipper + pull tab
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.moveTo(40, 50.6);
        ctx.lineTo(40, 69);
        ctx.stroke();
        roundRectPath(ctx, 38.9, 51.8, 2.2, 3.1, 0.6);
        ctx.fillStyle = '#E2E8F0';
        ctx.fill();
        ctx.lineWidth = 0.65;
        ctx.strokeStyle = '#475569';
        ctx.stroke();
        // Slanted fleece side pockets
        ctx.strokeStyle = '#1E2430';
        ctx.lineWidth = 1.55;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(26.8, 59.5);
        ctx.lineTo(31.2, 64.5);
        ctx.moveTo(53.2, 59.5);
        ctx.lineTo(48.8, 64.5);
        ctx.stroke();
        ctx.strokeStyle = '#53617A';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(27.6, 58.6);
        ctx.lineTo(32, 63.6);
        ctx.moveTo(52.4, 58.6);
        ctx.lineTo(48, 63.6);
        ctx.stroke();
        break;
      }
    }
  }

  private drawJeo(
    ctx: CanvasRenderingContext2D,
    jeo: JeoEntity,
    time: number,
    isAttract: boolean,
    jeoSkinId?: string,
    seatedWave = false,
  ): void {
    const isIpisSkin = jeoSkinId === 'jeo-ipis';
    const isBallNight = jeoSkinId === 'jeo-ball-night';
    const isMarshmallow = jeoSkinId === 'jeo-marshmallow';
    const isDino = jeoSkinId === 'jeo-dino';
    const isWhiteBandana = isMarshmallow || isDino;
    const jeoSleeveColor = isDino ? '#FEF08A' : '#FFFFFF';
    const jeoPants = isBallNight
      ? '#FFFFFF'
      : isMarshmallow
        ? '#F8FAFC'
        : isDino
          ? '#FDE047'
          : '#3E5C82';
    const jeoShoes = isBallNight
      ? '#1F2024'
      : isDino
        ? '#22C55E'
        : '#F8FAFC';
    const inBed = Boolean(jeo.inBed);
    const isLying = Boolean(jeo.isLying);
    const isSleeping = Boolean(jeo.isSleeping || inBed);
    const isSeated = Boolean(jeo.isSeated && !inBed && !isLying);
    const isTreadmill = Boolean(jeo.onTreadmill && !isSeated && !inBed && !isLying);
    const isDoingChore = Boolean(
      jeo.isCooking ||
        jeo.isEating ||
        jeo.isWashingDishes ||
        jeo.isDoingLaundry ||
        jeo.isLiftingDumbbell,
    );
    const showMop =
      !jeo.hideMop &&
      !jeo.mopStolen &&
      !inBed &&
      !isLying &&
      !isSeated &&
      !isTreadmill &&
      !isDoingChore &&
      !isSleeping;
    const moving = !inBed && !isLying && !isSeated && (Math.hypot(jeo.vx, jeo.vy) > 12 || isTreadmill);
    const isAggro = jeo.state !== 'MOPPING' && showMop;
    const showFrown = (isAggro || jeo.foreverFrowning) && !isSleeping;
    const cadence = isTreadmill ? 14 : 11;
    const swing = moving
      ? Math.sin(jeo.animTime * cadence) * (jeo.isSprinting || isTreadmill ? 1.15 : isAggro ? 1 : 0.65)
      : 0;
    const seatDrop = isSeated ? 10 : 0;
    const bob =
      isLying || inBed
        ? Math.sin(time * 2.8) * 0.7
        : (moving
            ? Math.abs(Math.sin(jeo.animTime * cadence)) *
              (jeo.isSprinting || isTreadmill ? -4.8 : isAggro ? -4 : -2)
            : Math.sin(time * 3.5) * (isSeated ? 0.6 : 1.4)) + seatDrop;
    const legDeg = isSeated || inBed || isLying ? 0 : swing * (isTreadmill ? 23 : 19);
    const dir = jeo.direction;
    const isSide = !isLying && !inBed && (dir === 'left' || dir === 'right');
    const isBack = !isLying && !inBed && dir === 'back';
    const facingLeft = dir === 'left';
    const curlPhase = jeo.isLiftingDumbbell ? Math.sin(time * 7.2) * 0.5 + 0.5 : 0;
    const eatPhase = jeo.isEating ? Math.max(0, Math.sin(time * 6.8)) : 0;
    const washSway = jeo.isWashingDishes ? Math.sin(time * 10) * 14 : 0;

    ctx.save();
    ctx.translate(jeo.x, jeo.y);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (!isLying && !inBed) {
      ctx.beginPath();
      ctx.ellipse(0, isSeated ? -4 : 1, isSeated ? 17 : 21, isSeated ? 5.5 : 7.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = isAggro ? 'rgba(185, 28, 28, 0.28)' : 'rgba(43, 27, 18, 0.25)';
      ctx.fill();
    }

    if (jeo.isSprinting && !inBed && !isLying) {
      const trailDir = facingLeft ? 1 : -1;
      ctx.strokeStyle = 'rgba(254, 226, 226, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(trailDir * 22, -44);
      ctx.lineTo(trailDir * 36, -44);
      ctx.moveTo(trailDir * 24, -30);
      ctx.lineTo(trailDir * 40, -30);
      ctx.stroke();
    }

    ctx.save();
    if (inBed) {
      const pillowRight = dir === 'right';
      ctx.translate(pillowRight ? -24 : 24, 2 + bob * 0.5);
      ctx.rotate(pillowRight ? Math.PI / 2 : -Math.PI / 2);
    } else if (isLying) {
      ctx.translate(-16, bob);
      ctx.rotate(Math.PI / 2);
    } else {
      ctx.translate(0, bob);
    }
    const baseScale = inBed ? 0.78 : 0.86;
    ctx.scale(baseScale, baseScale);
    const isSprained = (jeo.sprainTimer ?? 0) > 0;
    const isStunned = (jeo.stunTimer ?? 0) > 0;
    if ((jeo.isSprinting || isTreadmill) && !inBed && !isLying && isSide) {
      ctx.rotate((facingLeft ? -1 : 1) * (isTreadmill ? 0.07 : 0.08));
    } else if (jeo.isHuggingGehlee) {
      ctx.rotate((facingLeft ? -1 : 1) * 0.095 + (isStunned ? Math.sin(time * 24) * 0.08 : 0));
    } else if (isSprained || isStunned) {
      ctx.rotate(Math.sin(time * (isStunned ? 22 : 16)) * (isStunned ? 0.11 : 0.085));
    }
    ctx.translate(-40, -90);
    if (facingLeft && !inBed && !isLying) {
      ctx.translate(80, 0);
      ctx.scale(-1, 1);
    }

    const mopSweep = !showMop ? 0 : Math.sin(jeo.mopPhase * 4.6);
    const isPunchAttack =
      showMop && (jeo.state === 'WINDUP' || jeo.state === 'STRIKING') && jeo.attackKind === 'punch';

    if (isSide) {
      // Back bun or tousled buhaghag nape tufts + bandana tails behind head
      if (isBallNight) {
        ctx.beginPath();
        ctx.ellipse(20, 36, 6.5, 5.5, -0.25, 0, Math.PI * 2);
        ctx.fillStyle = '#25211F';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else {
        const bandanaColor = isWhiteBandana
          ? '#FFFFFF'
          : isIpisSkin
            ? '#DC2626'
            : '#7C2332';
        const dotColor = isWhiteBandana
          ? '#94A3B8'
          : isIpisSkin
            ? '#FFF7F7'
            : '#FCE7F3';

        // Flowing shaggy modern mullet tail behind neck & shoulders (drawn before torso)
        ctx.beginPath();
        ctx.moveTo(22, 18);
        ctx.bezierCurveTo(18, 28, 17, 38, 12.5, 45);
        ctx.quadraticCurveTo(16.5, 46.5, 18.5, 45.5);
        ctx.lineTo(15.5, 51.5);
        ctx.quadraticCurveTo(21.5, 52, 24.5, 48.5);
        ctx.lineTo(25.5, 53.5);
        ctx.quadraticCurveTo(32, 52, 34, 43);
        ctx.lineTo(34, 24);
        ctx.closePath();
        ctx.fillStyle = '#25211F';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Bandana knot tails fluttering out behind head
        ctx.fillStyle = bandanaColor;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(21, 20.5);
        ctx.lineTo(8.5, 18.5);
        ctx.quadraticCurveTo(11, 24.5, 18, 26);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(21, 22.5);
        ctx.lineTo(11, 31);
        ctx.quadraticCurveTo(16, 32, 20.5, 28);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(14.5, 22, 1.15, 0, Math.PI * 2);
        ctx.arc(16, 27.5, 1.05, 0, Math.PI * 2);
        ctx.fill();
      }

      let mopX = 49 + mopSweep * 4;
      let mopY = 59;
      let mopRot = -0.36 + mopSweep * 0.34;
      const windStartRot = 2.35;

      if (showMop) {
        if (jeo.state === 'GUARDING') {
          mopX = 51;
          mopY = 55;
          mopRot = -0.78 + swing * 0.14;
        } else if (jeo.state === 'WINDUP' && jeo.attackKind === 'mop') {
          const windT = Math.max(0, Math.min(1, 1 - jeo.stateTimer / 0.28));
          const windEase = 1 - Math.pow(1 - windT, 2);
          mopX = 51 - windEase * 8;
          mopY = 55 - windEase * 11;
          mopRot = -0.78 + windEase * (windStartRot + 0.78);
        } else if (jeo.state === 'STRIKING' && jeo.attackKind === 'mop') {
          const swingEase = 1 - Math.pow(1 - jeo.attackProgress, 3);
          mopX = 43 + swingEase * 13;
          mopY = 44 + swingEase * 17;
          mopRot = windStartRot + swingEase * 3.25;
        } else if (isPunchAttack) {
          mopX = 27;
          mopY = 58;
          mopRot = 0.22;
        }
      }

      const mopPoint = (s: number): [number, number] => [
        mopX - Math.sin(mopRot) * s,
        mopY + Math.cos(mopRot) * s,
      ];

      const [farGripX, farGripY] = showMop
        ? isPunchAttack
          ? mopPoint(-5)
          : mopPoint(-8)
        : jeo.isHuggingGehlee
          ? [60, 54]
          : isSprained
            ? [49, 71]
            : jeo.isLiftingDumbbell
              ? [53, 47 - curlPhase * 12]
              : isTreadmill
                ? [42 - swing * 12, 64]
                : [45, 65];
      const [nearGripX, nearGripY] = showMop
        ? isPunchAttack
          ? jeo.state === 'WINDUP'
            ? [32, 55]
            : [53 + (1 - Math.pow(1 - jeo.attackProgress, 2)) * 22, 53]
          : mopPoint(5)
        : jeo.isHuggingGehlee
          ? [62, 56]
          : isSprained
            ? [44, 72]
            : jeo.isLiftingDumbbell
              ? [51, 48 - curlPhase * 12]
              : jeo.isEating
                ? [53, 52 - eatPhase * 13]
                : jeo.isWashingDishes
                  ? [53 + washSway * 0.2, 62]
                  : jeo.isDoingLaundry
                    ? [52, 58 - Math.sin(time * 8) * 4]
                    : jeo.isCooking
                      ? [53, 55 + Math.sin(time * 9.5) * 4]
                      : isSeated
                        ? [46, 67]
                        : isTreadmill
                          ? [41 + swing * 12, 64]
                          : [43, 66];

      // Far arm behind torso
      if (showMop || jeo.isLiftingDumbbell || isTreadmill || jeo.isHuggingGehlee) {
        this.drawJeoArmTo(
          ctx,
          43,
          52,
          farGripX,
          farGripY,
          !isBallNight && !isMarshmallow && !isDino,
          false,
          jeo.isLiftingDumbbell ? 'dumbbell' : undefined,
          jeoSleeveColor,
        );
      }

      // Side Legs (2.5D bent-knee seated pose or athletic walking/running legs)
      if (isSeated) {
        roundRectPath(ctx, 34, 69, 12.5, 6.8, 3.2);
        ctx.fillStyle = jeoPants;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, 42, 71, 6.2, 8.2, 2.8);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(47, 80, 6.2, 3.4, 0, 0, Math.PI * 2);
        ctx.fillStyle = isBallNight ? '#111827' : '#E2E8F0';
        ctx.fill();
        ctx.stroke();

        roundRectPath(ctx, 31, 69, 13.5, 7, 3.2);
        ctx.fillStyle = jeoPants;
        ctx.fill();
        ctx.stroke();
        roundRectPath(ctx, 39.5, 71, 6.6, 8.5, 3);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(43.5, 80.5, 6.4, 3.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = jeoShoes;
        ctx.fill();
        ctx.stroke();
      } else {
        this.drawLeg(ctx, 35, 72, -legDeg, jeoPants, jeoShoes);
        this.drawLeg(ctx, 39, 72, legDeg, jeoPants, jeoShoes);
      }

      // Side Torso (22px wide matching Ronnie side view)
      if (isBallNight) {
        roundRectPath(ctx, 29, 48, 22, 26, 6);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Silver dress-shirt V peek on front (+X) side + lapel line
        ctx.beginPath();
        ctx.moveTo(45, 48.5);
        ctx.lineTo(50.5, 48.5);
        ctx.lineTo(48, 65);
        ctx.lineTo(44, 65);
        ctx.closePath();
        ctx.fillStyle = '#E2E8F0';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(43.5, 48.5);
        ctx.lineTo(46.5, 64.5);
        ctx.stroke();

        // Dark tuxedo belt + silver buckle on front edge
        roundRectPath(ctx, 29, 68, 22, 4, 1.5);
        ctx.fillStyle = '#475569';
        ctx.fill();
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(46.5, 68, 3.5, 4);
      } else if (isMarshmallow) {
        // Puffy white rounded marshmallow body costume (side)
        roundRectPath(ctx, 24.5, 43.5, 31, 32, 12);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(28, 52);
        ctx.quadraticCurveTo(40, 48, 52, 52);
        ctx.stroke();
      } else if (isDino) {
        // Cute yellow dino tail + orange/green dorsal spikes peeking behind (side)
        ctx.beginPath();
        ctx.moveTo(27, 62);
        ctx.quadraticCurveTo(13, 64, 10, 74);
        ctx.quadraticCurveTo(20, 77, 29, 71);
        ctx.closePath();
        ctx.fillStyle = '#FEF08A';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        const dinoSpikes: [number, number, string][] = [
          [26, 48, '#F97316'],
          [24, 55, '#4ADE80'],
          [21, 62, '#F97316'],
          [15, 68, '#4ADE80'],
        ];
        for (const [sx, sy, scol] of dinoSpikes) {
          ctx.fillStyle = scol;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - 5.5, sy - 2.5);
          ctx.lineTo(sx - 0.5, sy - 5.5);
          ctx.closePath();
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        // Open hood collar behind neck
        ctx.beginPath();
        ctx.ellipse(27, 45, 7, 5, -0.35, 0, Math.PI * 2);
        ctx.fillStyle = '#FEF08A';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.stroke();
        // Light yellow dino kigurumi torso + cream belly oval
        roundRectPath(ctx, 27, 47, 26, 28, 8.5);
        ctx.fillStyle = '#FEF08A';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(47, 62.5, 5.5, 9.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFBEB';
        ctx.fill();
      } else {
        roundRectPath(ctx, 29, 48, 22, 26, 6);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#78350F';
        ctx.fillRect(29, 68, 22, 5);
        ctx.strokeRect(29, 68, 22, 5);
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(46, 68, 4.5, 5);
      }

      if (jeo.isWashingDishes) {
        const scrubX = Math.sin(time * 10) * 2;
        ctx.save();
        ctx.translate(54 + scrubX, 65);
        ctx.beginPath();
        ctx.ellipse(0, 0, 6.5, 7.5, -0.25, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.restore();
      }

      if (showMop) {
        // Mop strike motion blur
        if (jeo.state === 'STRIKING' && jeo.attackKind === 'mop') {
          ctx.save();
          ctx.translate(mopX, mopY);
          ctx.beginPath();
          const headStart = windStartRot + Math.PI / 2;
          const headEnd = mopRot + Math.PI / 2;
          ctx.arc(0, 0, 33, headStart, headEnd, false);
          ctx.strokeStyle = `rgba(254, 240, 138, ${0.9 - jeo.attackProgress * 0.45})`;
          ctx.lineWidth = 10 * (1 - jeo.attackProgress * 0.45);
          ctx.stroke();
          ctx.restore();
        }

        // Mop prop
        ctx.save();
        ctx.translate(mopX, mopY);
        ctx.rotate(mopRot);
        roundRectPath(ctx, -2.2, -30, 4.4, 55, 2);
        ctx.fillStyle = '#C88D55';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, -10, 21, 20, 6, 3);
        ctx.fillStyle = '#3B82F6';
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-12, 26);
        ctx.lineTo(12, 26);
        ctx.lineTo(15, 36);
        ctx.quadraticCurveTo(8, 39, 4, 35);
        ctx.quadraticCurveTo(0, 40, -4, 35);
        ctx.quadraticCurveTo(-9, 39, -15, 36);
        ctx.closePath();
        ctx.fillStyle = '#E0F2FE';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // Near arm gripping mop or performing activity
      const nearProp = !showMop
        ? jeo.isLiftingDumbbell
          ? 'dumbbell'
          : jeo.isEating
            ? 'fork'
            : jeo.isCooking
              ? 'spatula'
              : undefined
        : undefined;
      this.drawJeoArmTo(ctx, 40, 53, nearGripX, nearGripY, false, isPunchAttack, nearProp, jeoSleeveColor);

      if (showMop && isPunchAttack && jeo.state === 'STRIKING') {
        ctx.save();
        ctx.translate(nearGripX, nearGripY);
        ctx.beginPath();
        ctx.arc(0, 0, 11 + Math.sin(jeo.attackProgress * Math.PI) * 5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // Side-Profile Head (+X is forward)
      ctx.save();
      ctx.translate(1, -2);
      ctx.beginPath();
      ctx.ellipse(40, 30, 19.5, 17, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#FAD3B6';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = INK;
      ctx.stroke();

      if (isBallNight) {
        ctx.beginPath();
        ctx.moveTo(21, 31);
        ctx.bezierCurveTo(17, 15, 25, 4, 41, 4);
        ctx.bezierCurveTo(53, 4, 61, 12, 58.5, 22);
        ctx.quadraticCurveTo(52, 16, 44, 17);
        ctx.quadraticCurveTo(37, 19, 33, 27);
        ctx.quadraticCurveTo(26, 32, 21, 31);
        ctx.closePath();
        ctx.fillStyle = '#25211F';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Loose front forelock curl
        ctx.strokeStyle = '#25211F';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(50, 14);
        ctx.quadraticCurveTo(57, 19, 53.5, 26.5);
        ctx.stroke();
      } else if (isIpisSkin || isWhiteBandana) {
        // Modern mullet flowing behind the ear down to the neck (prevents bald back-of-head!)
        ctx.beginPath();
        ctx.moveTo(21, 20);
        ctx.bezierCurveTo(17.5, 31, 18.5, 43, 14, 49);
        ctx.quadraticCurveTo(19, 49.5, 22, 46);
        ctx.lineTo(22.5, 51.5);
        ctx.quadraticCurveTo(28.5, 50.5, 31.5, 44.5);
        ctx.lineTo(35.5, 38);
        ctx.lineTo(36, 21);
        ctx.closePath();
        ctx.fillStyle = '#25211F';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Tapered modern-mullet sideburn fade patch right in front of the ear
        ctx.beginPath();
        ctx.moveTo(35, 21.5);
        ctx.lineTo(42.5, 20.5);
        ctx.lineTo(42, 30.5);
        ctx.quadraticCurveTo(38.5, 31.5, 36.5, 29.5);
        ctx.lineTo(35, 34);
        ctx.closePath();
        ctx.fillStyle = '#4B3F38';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Full paisley bandana wrapping side-crown to forehead
        ctx.beginPath();
        ctx.moveTo(20, 27);
        ctx.bezierCurveTo(17, 13, 25, 3.5, 41, 4);
        ctx.bezierCurveTo(53, 4, 60, 11, 59.5, 22);
        ctx.quadraticCurveTo(47, 18, 34, 21.5);
        ctx.quadraticCurveTo(26, 24, 20, 27);
        ctx.closePath();
        ctx.fillStyle = isWhiteBandana ? '#FFFFFF' : '#DC2626';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Paisley medallion + side dots
        ctx.strokeStyle = isWhiteBandana ? '#64748B' : '#FFF7F7';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(51, 13, 2, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(51 + Math.cos(a) * 2.5, 13 + Math.sin(a) * 2.2);
          ctx.lineTo(51 + Math.cos(a) * 4.8, 13 + Math.sin(a) * 4.2);
          ctx.stroke();
        }
        ctx.fillStyle = isWhiteBandana ? '#94A3B8' : '#FFF7F7';
        for (const [px, py] of [
          [28, 15],
          [34, 10.5],
          [24.5, 20.5],
          [42, 9.5],
          [41, 16.5],
          [56.5, 17.5],
        ]) {
          ctx.beginPath();
          ctx.arc(px, py, 1.35, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Full dark hair dome + flowing modern mullet behind ear down to neck
        ctx.beginPath();
        ctx.moveTo(21, 20);
        ctx.bezierCurveTo(17.5, 31, 18.5, 43, 14, 49);
        ctx.quadraticCurveTo(19, 49.5, 22, 46);
        ctx.lineTo(22.5, 51.5);
        ctx.quadraticCurveTo(28.5, 50.5, 31.5, 44.5);
        ctx.lineTo(35.5, 38);
        ctx.lineTo(36, 20);
        ctx.closePath();
        ctx.fillStyle = '#25211F';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Dark hair dome peeking above bandana
        ctx.beginPath();
        ctx.moveTo(20.5, 25);
        ctx.bezierCurveTo(17, 13, 25, 3.5, 41, 4);
        ctx.bezierCurveTo(52, 4, 59, 10, 59.5, 18);
        ctx.lineTo(21, 24);
        ctx.closePath();
        ctx.fillStyle = '#25211F';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Tapered modern-mullet sideburn fade patch right in front of the ear
        ctx.beginPath();
        ctx.moveTo(35, 21.5);
        ctx.lineTo(42.5, 20.5);
        ctx.lineTo(42, 30.5);
        ctx.quadraticCurveTo(38.5, 31.5, 36.5, 29.5);
        ctx.lineTo(35, 34);
        ctx.closePath();
        ctx.fillStyle = '#4B3F38';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Maroon paisley bandana strip across forehead to back knot
        ctx.beginPath();
        ctx.moveTo(19.5, 26);
        ctx.quadraticCurveTo(40, 17, 60, 22);
        ctx.lineTo(59.5, 14);
        ctx.quadraticCurveTo(40, 9.5, 20, 18);
        ctx.closePath();
        ctx.fillStyle = '#7C2332';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.fillStyle = '#FCE7F3';
        for (const [dx, dy] of [
          [29, 19.5],
          [41, 16],
          [53, 17],
        ]) {
          ctx.beginPath();
          ctx.arc(dx, dy, 1.45, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Single side ear + optional ear stud
      ctx.beginPath();
      ctx.arc(34, 32, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = '#FAD3B6';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();

      if (isBallNight) {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(33.2, 33.5, 1.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (isIpisSkin) {
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(33.2, 33, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Side eye & expression
      if (isSleeping) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.arc(49.5, 29.5, 3.2, 0.15, Math.PI - 0.15);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(51.5, 35.5);
        ctx.quadraticCurveTo(48, 37, 45.5, 35.5);
        ctx.stroke();
      } else if (jeo.isHuggingGehlee) {
        // Gentle comforting hug expression (soft closed eyes + warm blush + tender slight smile)
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.arc(49.5, 29.5, 3.3, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
        ctx.fillStyle = 'rgba(232, 54, 99, 0.42)';
        ctx.beginPath();
        ctx.ellipse(47, 34.2, 3.6, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(52, 35.4);
        ctx.quadraticCurveTo(48.5, 38.2, 45.2, 35.4);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#1E1B18';
        ctx.beginPath();
        ctx.arc(50, 29.5, 3.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(51, 28.2, 1.15, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        if (showFrown) {
          ctx.beginPath();
          ctx.moveTo(45, 22.8);
          ctx.lineTo(54, 25.5);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(53.5, 36.8);
          ctx.quadraticCurveTo(49.5, 33.5, 46.5, 36.5);
          ctx.stroke();

          if (jeo.foreverFrowning) {
            ctx.strokeStyle = '#DC2626';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(41, 19);
            ctx.quadraticCurveTo(43, 21, 41, 23);
            ctx.moveTo(45.5, 19);
            ctx.quadraticCurveTo(43.5, 21, 45.5, 23);
            ctx.stroke();
          }
        } else {
          ctx.beginPath();
          ctx.moveTo(45.5, 24.5);
          ctx.quadraticCurveTo(50, 22.5, 54, 24.5);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(52.5, 35);
          ctx.quadraticCurveTo(49, 37.5, 46, 35.5);
          ctx.stroke();
        }
      }
      ctx.restore();
    } else if (isBack) {
      // Mop prop angled out behind left side (matching Back View reference sheet)
      if (!isSeated && showMop) {
        ctx.save();
        ctx.translate(23, 62);
        ctx.rotate(0.42 + mopSweep * 0.14);
        roundRectPath(ctx, -2.2, -26, 4.4, 52, 2);
        ctx.fillStyle = '#C88D55';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, -10, 20, 20, 6, 3);
        ctx.fillStyle = '#3B82F6';
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-12, 25);
        ctx.lineTo(12, 25);
        ctx.lineTo(15, 35);
        ctx.quadraticCurveTo(8, 38, 4, 34);
        ctx.quadraticCurveTo(0, 39, -4, 34);
        ctx.quadraticCurveTo(-9, 38, -15, 35);
        ctx.closePath();
        ctx.fillStyle = '#E0F2FE';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // Seated / facing away back view
      if (isSeated) {
        for (const lx of [30, 42]) {
          roundRectPath(ctx, lx, 70, 8.5, 7.5, 3.2);
          ctx.fillStyle = jeoPants;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(lx + 4.2, 78.2, 5.6, 2.8, 0, 0, Math.PI * 2);
          ctx.fillStyle = jeoShoes;
          ctx.fill();
          ctx.stroke();
        }
      } else {
        this.drawLeg(ctx, 30, 72, legDeg, jeoPants, jeoShoes);
        this.drawLeg(ctx, 41, 72, -legDeg, jeoPants, jeoShoes);
      }

      const backLeftEnd: [number, number] = isSeated
        ? [24, 63]
        : jeo.isLiftingDumbbell
          ? [17, 50 - curlPhase * 12]
          : jeo.isDoingLaundry
            ? [21, 58 - Math.sin(time * 8) * 5]
            : isTreadmill
              ? [23, 62 + swing * 11]
              : [24, showMop ? 60 : 65];
      const backRightEnd: [number, number] = isSeated
        ? [56, 63]
        : jeo.isCooking
          ? [61, 47 + Math.sin(time * 9.5) * 5]
          : jeo.isEating
            ? [57, 49 - eatPhase * 11]
            : jeo.isLiftingDumbbell
              ? [63, 50 - curlPhase * 12]
              : jeo.isDoingLaundry
                ? [59, 58 + Math.sin(time * 8) * 5]
                : isTreadmill
                  ? [57, 62 - swing * 11]
                  : [56, showMop ? 60 : 65];

      this.drawJeoArmTo(
        ctx,
        27,
        53,
        backLeftEnd[0],
        backLeftEnd[1],
        !isBallNight && !isMarshmallow && !isDino,
        false,
        jeo.isLiftingDumbbell ? 'dumbbell' : undefined,
        jeoSleeveColor,
      );
      this.drawJeoArmTo(
        ctx,
        53,
        53,
        backRightEnd[0],
        backRightEnd[1],
        false,
        false,
        jeo.isLiftingDumbbell
          ? 'dumbbell'
          : jeo.isCooking
            ? 'spatula'
            : jeo.isEating
              ? 'fork'
              : undefined,
        jeoSleeveColor,
      );

      if (isMarshmallow) {
        roundRectPath(ctx, 21.5, 43.5, 37, 32, 13);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else if (isDino) {
        roundRectPath(ctx, 23.5, 47, 33, 28, 8.5);
        ctx.fillStyle = '#FEF08A';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        // Alternating orange & green dorsal spikes down spine
        const backSpikes: [number, string][] = [
          [51, '#F97316'],
          [58, '#4ADE80'],
          [65, '#F97316'],
          [72, '#4ADE80'],
        ];
        for (const [sy, scol] of backSpikes) {
          ctx.fillStyle = scol;
          ctx.beginPath();
          ctx.moveTo(36.5, sy);
          ctx.lineTo(40, sy - 5.2);
          ctx.lineTo(43.5, sy);
          ctx.closePath();
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      } else {
        roundRectPath(ctx, 25, 48, 30, 26, 6);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();

        if (isBallNight) {
          roundRectPath(ctx, 31, 68, 18, 4, 1.5);
          ctx.fillStyle = '#475569';
          ctx.fill();
          ctx.lineWidth = 1.3;
          ctx.strokeStyle = INK;
          ctx.stroke();
        } else {
          ctx.fillStyle = '#78350F';
          ctx.fillRect(25, 68, 30, 5);
          ctx.strokeRect(25, 68, 30, 5);
        }
      }

      ctx.fillStyle = '#FAD3B6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(19, 30, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(61, 30, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (isBallNight) {
        ctx.beginPath();
        ctx.ellipse(40, 27, 21.5, 18.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#25211F';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(40, 41, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#25211F';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else {
        const bandanaColor = isWhiteBandana
          ? '#FFFFFF'
          : isIpisSkin
            ? '#DC2626'
            : '#7C2332';
        const dotColor = isWhiteBandana
          ? '#94A3B8'
          : isIpisSkin
            ? '#FFF7F7'
            : '#FCE7F3';

        // Full shaggy dark modern mullet covering back of head & draping over shoulders
        ctx.beginPath();
        ctx.moveTo(19, 25);
        ctx.bezierCurveTo(17.5, 9, 28, 3.5, 40, 4);
        ctx.bezierCurveTo(52, 3.5, 62.5, 9, 61, 25);
        ctx.bezierCurveTo(61.5, 36, 62.5, 46, 58.5, 52.5);
        ctx.quadraticCurveTo(54.5, 52.5, 52.5, 49.5);
        ctx.lineTo(50, 54.5);
        ctx.quadraticCurveTo(46, 53.5, 44.5, 50.5);
        ctx.lineTo(40, 56);
        ctx.lineTo(35.5, 50.5);
        ctx.quadraticCurveTo(34, 53.5, 30, 54.5);
        ctx.lineTo(27.5, 49.5);
        ctx.quadraticCurveTo(25.5, 52.5, 21.5, 52.5);
        ctx.bezierCurveTo(17.5, 46, 18.5, 36, 19, 25);
        ctx.closePath();
        ctx.fillStyle = '#25211F';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();

        if (isIpisSkin || isWhiteBandana) {
          // Full paisley bandana wrapping top back dome (mullet flows beneath!)
          ctx.beginPath();
          ctx.moveTo(18.5, 26.5);
          ctx.bezierCurveTo(18, 9.5, 28, 3.5, 40, 3.5);
          ctx.bezierCurveTo(52, 3.5, 62, 9.5, 61.5, 26.5);
          ctx.quadraticCurveTo(40, 31, 18.5, 26.5);
          ctx.closePath();
          ctx.fillStyle = bandanaColor;
          ctx.fill();
          ctx.lineWidth = 2.3;
          ctx.strokeStyle = INK;
          ctx.stroke();
        } else {
          // Curved maroon polka-dot bandana strip across back of head
          ctx.beginPath();
          ctx.moveTo(18.5, 19.5);
          ctx.quadraticCurveTo(40, 23, 61.5, 19.5);
          ctx.lineTo(61.5, 27);
          ctx.quadraticCurveTo(40, 30.5, 18.5, 27);
          ctx.closePath();
          ctx.fillStyle = bandanaColor;
          ctx.fill();
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = INK;
          ctx.stroke();
        }

        // Polka dots along bandana strip / dome
        ctx.fillStyle = dotColor;
        const backDots: [number, number][] = isIpisSkin || isWhiteBandana
          ? [
              [24.5, 22],
              [31, 16],
              [40, 12],
              [49, 16],
              [55.5, 22],
              [31, 24.5],
              [49, 24.5],
            ]
          : [
              [23.5, 23.5],
              [31.5, 24.8],
              [48.5, 24.8],
              [56.5, 23.5],
            ];
        for (const [dx, dy] of backDots) {
          ctx.beginPath();
          ctx.arc(dx, dy, 1.45, 0, Math.PI * 2);
          ctx.fill();
        }

        // Centered bandana knot + two downward-angled tails over the mullet hair
        ctx.fillStyle = bandanaColor;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(39, 27);
        ctx.quadraticCurveTo(32, 31, 29.5, 38.5);
        ctx.quadraticCurveTo(34.5, 38, 39.5, 31.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(41, 27);
        ctx.quadraticCurveTo(48, 31, 50.5, 38.5);
        ctx.quadraticCurveTo(45.5, 38, 40.5, 31.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(40, 26.5, 4.2, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(34.2, 34, 1.15, 0, Math.PI * 2);
        ctx.arc(45.8, 34, 1.15, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      if (isBallNight) {
        ctx.beginPath();
        ctx.ellipse(20, 40, 7, 6, -0.3, 0, Math.PI * 2);
        ctx.fillStyle = '#25211F';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else {
        // Sculpted shaggy modern mullet back hair around neck/shoulders
        ctx.beginPath();
        ctx.moveTo(19, 22);
        ctx.bezierCurveTo(15.5, 33, 15.5, 44, 19.5, 51.5);
        ctx.quadraticCurveTo(23.5, 50.5, 25.5, 46.5);
        ctx.lineTo(54.5, 46.5);
        ctx.quadraticCurveTo(56.5, 50.5, 60.5, 51.5);
        ctx.bezierCurveTo(64.5, 44, 64.5, 33, 61, 22);
        ctx.closePath();
        ctx.fillStyle = '#25211F';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.fillStyle = isWhiteBandana ? '#FFFFFF' : isIpisSkin ? '#DC2626' : '#7C2332';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(20, 26);
        ctx.lineTo(10.5, 34.5);
        ctx.lineTo(18, 37.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(60, 26);
        ctx.lineTo(69.5, 34.5);
        ctx.lineTo(62, 37.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isWhiteBandana ? '#94A3B8' : isIpisSkin ? '#FFF7F7' : '#FCE7F3';
        ctx.beginPath();
        ctx.arc(15.5, 33.8, 1.1, 0, Math.PI * 2);
        ctx.arc(64.5, 33.8, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }

      if (inBed) {
        // Legs tucked cozily under bed kumot
      } else if (isSeated) {
        for (const lx of [30, 42]) {
          roundRectPath(ctx, lx, 70, 8.5, 8, 3.5);
          ctx.fillStyle = jeoPants;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = INK;
          ctx.stroke();

          ctx.beginPath();
          ctx.ellipse(lx + 4.2, 78.5, 6.2, 3.5, 0, 0, Math.PI * 2);
          ctx.fillStyle = jeoShoes;
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      } else {
        this.drawLeg(ctx, 30, 72, legDeg, jeoPants, jeoShoes);
        this.drawLeg(ctx, 41, 72, isLying ? 0 : -legDeg, jeoPants, jeoShoes);
      }

      let mopX = 46 + mopSweep * 5;
      let mopY = 61;
      let mopRot = -0.32 + mopSweep * 0.36;

      if (showMop) {
        if (jeo.state === 'GUARDING') {
          mopX = 49;
          mopY = 57;
          mopRot = -0.82 + swing * 0.14;
        } else if (jeo.state === 'WINDUP' && jeo.attackKind === 'mop') {
          const windT = Math.max(0, Math.min(1, 1 - jeo.stateTimer / 0.28));
          const windEase = 1 - Math.pow(1 - windT, 2);
          mopX = 49 - windEase * 7;
          mopY = 57 - windEase * 12;
          mopRot = -0.82 - windEase * 2.55;
        } else if (jeo.state === 'STRIKING' && jeo.attackKind === 'mop') {
          const swingEase = 1 - Math.pow(1 - jeo.attackProgress, 3);
          mopX = 42 + swingEase * 13;
          mopY = 45 + swingEase * 17;
          mopRot = -3.37 + swingEase * 2.9;
        } else if (isPunchAttack) {
          mopX = 25;
          mopY = 58;
          mopRot = 0.08;
        }
      }

      const mopPoint = (s: number): [number, number] => [
        mopX - Math.sin(mopRot) * s,
        mopY + Math.cos(mopRot) * s,
      ];

      const [leftGripX, leftGripY] = showMop
        ? isPunchAttack
          ? mopPoint(-4)
          : mopPoint(-7)
        : inBed || isLying
          ? [24, 67]
          : jeo.isLiftingDumbbell
            ? [17, 50 - curlPhase * 12]
            : jeo.isWashingDishes
              ? [33 + washSway * 0.2, 65]
              : jeo.isDoingLaundry
                ? [22, 60 - Math.sin(time * 8) * 4]
                : isSeated
                  ? [25, 65]
                  : isTreadmill
                    ? [24, 64 - swing * 10]
                    : [24, 66];
      const [rightGripX, rightGripY] = showMop
        ? isPunchAttack
          ? jeo.state === 'WINDUP'
            ? [37, 56]
            : [52 + (1 - Math.pow(1 - jeo.attackProgress, 2)) * 22, 53]
          : mopPoint(5)
        : inBed || isLying
          ? [56, 67]
          : jeo.isEating
            ? [51, 51 - eatPhase * 12]
            : jeo.isWashingDishes
              ? [47 + washSway * 0.2, 65]
              : jeo.isDoingLaundry
                ? [58, 60 + Math.sin(time * 8) * 4]
                : jeo.isCooking
                  ? [59, 49 + Math.sin(time * 9.5) * 4]
                  : jeo.isLiftingDumbbell
                    ? [63, 50 - curlPhase * 12]
                    : seatedWave
                      ? [62 + Math.sin(time * 4.5) * 3.5, 40 + Math.cos(time * 4.5) * 2.5]
                      : isSeated
                        ? [55, 65]
                        : isTreadmill
                          ? [56, 64 + swing * 10]
                          : [56, 66];

      this.drawJeoArmTo(
        ctx,
        29,
        53,
        leftGripX,
        leftGripY,
        !isBallNight && !isMarshmallow && !isDino,
        false,
        !showMop && jeo.isLiftingDumbbell ? 'dumbbell' : undefined,
        jeoSleeveColor,
      );

      if (isBallNight) {
        roundRectPath(ctx, 24.5, 48, 31, 26, 6);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(34.5, 48.5);
        ctx.lineTo(45.5, 48.5);
        ctx.lineTo(42.5, 68);
        ctx.lineTo(37.5, 68);
        ctx.closePath();
        ctx.fillStyle = '#E2E8F0';
        ctx.fill();
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = '#94A3B8';
        ctx.stroke();

        ctx.fillStyle = '#F8FAFC';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(32, 48.5);
        ctx.lineTo(38.5, 66);
        ctx.lineTo(34.5, 67);
        ctx.lineTo(30, 54);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(48, 48.5);
        ctx.lineTo(41.5, 66);
        ctx.lineTo(45.5, 67);
        ctx.lineTo(50, 54);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#64748B';
        ctx.beginPath();
        ctx.arc(40, 54.8, 1.4, 0, Math.PI * 2);
        ctx.fill();

        roundRectPath(ctx, 33, 68, 14, 4, 1.5);
        ctx.fillStyle = '#475569';
        ctx.fill();
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(38.5, 68, 3, 4);
      } else if (isMarshmallow) {
        // Puffy white rounded marshmallow body costume (front)
        roundRectPath(ctx, 21.5, 43.5, 37, 32, 13);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(26, 52);
        ctx.quadraticCurveTo(40, 48, 54, 52);
        ctx.stroke();
      } else if (isDino) {
        // Light yellow dino kigurumi front + cream belly oval
        roundRectPath(ctx, 23.5, 47, 33, 28, 8.5);
        ctx.fillStyle = '#FEF08A';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(40, 62.5, 9.5, 10, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFBEB';
        ctx.fill();
      } else {
        roundRectPath(ctx, 25, 48, 30, 26, 6);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.fillStyle = '#78350F';
        ctx.fillRect(25, 68, 30, 5);
        ctx.strokeRect(25, 68, 30, 5);
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(38, 68, 4, 5);
      }

      if (jeo.isWashingDishes) {
        const scrubX = Math.sin(time * 10) * 2.5;
        ctx.save();
        ctx.translate(40 + scrubX, 68);
        ctx.beginPath();
        ctx.ellipse(0, 0, 8.5, 6.5, 0.15, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.restore();
      }

      if (showMop) {
        if (jeo.state === 'STRIKING' && jeo.attackKind === 'mop') {
          ctx.save();
          ctx.translate(mopX, mopY);
          ctx.beginPath();
          const headStart = -3.37 + Math.PI / 2;
          const headEnd = mopRot + Math.PI / 2;
          ctx.arc(0, 0, 33, headStart, headEnd, false);
          ctx.strokeStyle = `rgba(254, 240, 138, ${0.9 - jeo.attackProgress * 0.45})`;
          ctx.lineWidth = 10 * (1 - jeo.attackProgress * 0.45);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(mopX, mopY);
        ctx.rotate(mopRot);
        roundRectPath(ctx, -2.2, -30, 4.4, 55, 2);
        ctx.fillStyle = '#C88D55';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
        roundRectPath(ctx, -10, 21, 20, 6, 3);
        ctx.fillStyle = '#3B82F6';
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-12, 26);
        ctx.lineTo(12, 26);
        ctx.lineTo(15, 36);
        ctx.quadraticCurveTo(8, 39, 4, 35);
        ctx.quadraticCurveTo(0, 40, -4, 35);
        ctx.quadraticCurveTo(-9, 39, -15, 36);
        ctx.closePath();
        ctx.fillStyle = '#E0F2FE';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      const rightFrontProp = !showMop
        ? jeo.isLiftingDumbbell
          ? 'dumbbell'
          : jeo.isEating
            ? 'fork'
            : jeo.isCooking
              ? 'spatula'
              : undefined
        : undefined;
      this.drawJeoArmTo(
        ctx,
        51,
        53,
        rightGripX,
        rightGripY,
        false,
        isPunchAttack,
        rightFrontProp,
        jeoSleeveColor,
      );

      if (showMop && isPunchAttack && jeo.state === 'STRIKING') {
        ctx.save();
        ctx.translate(rightGripX, rightGripY);
        ctx.beginPath();
        ctx.arc(0, 0, 11 + Math.sin(jeo.attackProgress * Math.PI) * 5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(0, -2);
      ctx.fillStyle = '#FAD3B6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(19, 31, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(61, 31, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(40, 30, 20.5, 16.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#FAD3B6';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.stroke();

      if (isBallNight) {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(17.5, 32.5, 1.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(19, 28);
        ctx.bezierCurveTo(17, 11, 28, 3.5, 40, 4);
        ctx.bezierCurveTo(52, 3.5, 63, 11, 61, 28);
        ctx.quadraticCurveTo(56, 16, 45, 14);
        ctx.quadraticCurveTo(40, 17.5, 35, 14);
        ctx.quadraticCurveTo(24, 16, 19, 28);
        ctx.closePath();
        ctx.fillStyle = '#25211F';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.strokeStyle = '#25211F';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(46, 13.5);
        ctx.quadraticCurveTo(53, 18, 49.5, 27);
        ctx.stroke();
      } else if (isIpisSkin || isWhiteBandana) {
        // Tiny black ear stud dot (clean hairline, no curly temple wisps)
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(17.5, 32, 1.35, 0, Math.PI * 2);
        ctx.fill();

        // Full paisley bandana covering the entire smooth top head dome
        ctx.beginPath();
        ctx.moveTo(19, 25);
        ctx.bezierCurveTo(18, 9, 28, 3.5, 40, 3.5);
        ctx.bezierCurveTo(52, 3.5, 62, 9, 61, 25);
        ctx.quadraticCurveTo(40, 20.5, 19, 25);
        ctx.closePath();
        ctx.fillStyle = isWhiteBandana ? '#FFFFFF' : '#DC2626';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();

        // Paisley radial starburst medallion centered on forehead
        ctx.strokeStyle = isWhiteBandana ? '#64748B' : '#FFF7F7';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(40, 12.5, 2.2, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(40 + Math.cos(a) * 2.8, 12.5 + Math.sin(a) * 2.4);
          ctx.lineTo(40 + Math.cos(a) * 5.6, 12.5 + Math.sin(a) * 4.6);
          ctx.stroke();
        }
        ctx.fillStyle = isWhiteBandana ? '#94A3B8' : '#FFF7F7';
        for (const [px, py] of [
          [26.5, 14.5],
          [30.5, 9.5],
          [24, 20],
          [49.5, 9.5],
          [53.5, 14.5],
          [56, 20],
          [33.5, 19],
          [46.5, 19],
        ]) {
          ctx.beginPath();
          ctx.arc(px, py, 1.35, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Smooth rounded straight dark hair crown (matches reference image, no curls/spikes)
        ctx.beginPath();
        ctx.moveTo(19, 25);
        ctx.bezierCurveTo(18, 9, 28, 3.5, 40, 3.5);
        ctx.bezierCurveTo(52, 3.5, 62, 9, 61, 25);
        ctx.quadraticCurveTo(40, 18.5, 19, 25);
        ctx.closePath();
        ctx.fillStyle = '#25211F';
        ctx.fill();
        ctx.lineWidth = 2.3;
        ctx.strokeStyle = INK;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(19, 25);
        ctx.quadraticCurveTo(40, 17, 61, 25);
        ctx.lineTo(61, 16);
        ctx.quadraticCurveTo(40, 9, 19, 16);
        ctx.closePath();
        ctx.fillStyle = '#7C2332';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.fillStyle = '#FFF7F7';
        for (const [dx, dy] of [
          [27, 17],
          [40, 14.5],
          [53, 17],
        ]) {
          ctx.beginPath();
          ctx.arc(dx, dy, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (isSleeping) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.arc(31, 29.5, 3.2, 0.15, Math.PI - 0.15);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(49, 29.5, 3.2, 0.15, Math.PI - 0.15);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(36, 35.2);
        ctx.quadraticCurveTo(40, 37, 44, 35.2);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#1E1B18';
        ctx.beginPath();
        ctx.arc(31, 30, 3.2, 0, Math.PI * 2);
        ctx.arc(49, 30, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(32, 28.8, 1.1, 0, Math.PI * 2);
        ctx.arc(50, 28.8, 1.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        if (showFrown) {
          ctx.beginPath();
          ctx.moveTo(26, 22.8);
          ctx.lineTo(35, 25.6);
          ctx.moveTo(54, 22.8);
          ctx.lineTo(45, 25.6);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(34.5, 37);
          ctx.quadraticCurveTo(40, 33, 45.5, 37);
          ctx.stroke();

          if (jeo.foreverFrowning) {
            ctx.strokeStyle = '#DC2626';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(52, 18.5);
            ctx.quadraticCurveTo(54, 20.5, 52, 22.5);
            ctx.moveTo(57, 18.5);
            ctx.quadraticCurveTo(55, 20.5, 57, 22.5);
            ctx.stroke();
          }
        } else {
          ctx.beginPath();
          ctx.moveTo(26, 25);
          ctx.quadraticCurveTo(31, 23.5, 35, 25);
          ctx.moveTo(54, 25);
          ctx.quadraticCurveTo(49, 23.5, 45, 25);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(36, 34.5);
          ctx.quadraticCurveTo(40, 37.5, 44, 34.5);
          ctx.stroke();
        }
      }

      ctx.restore();
    }
    ctx.restore();

    if (!isAttract && isSleeping && !inBed) {
      const zFloat = (time * 16) % 18;
      ctx.save();
      ctx.font = '800 12px Fredoka, Nunito, sans-serif';
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.textAlign = 'center';
      ctx.globalAlpha = 1 - zFloat / 20;
      ctx.strokeText('Zzz', 14 + zFloat * 0.35, -72 - zFloat);
      ctx.fillText('Zzz', 14 + zFloat * 0.35, -72 - zFloat);
      ctx.restore();
    }

    if (!isAttract && showMop && (jeo.state === 'WINDUP' || jeo.state === 'GUARDING')) {
      ctx.save();
      const bounce = Math.sin(time * 18) * 2.5;
      ctx.translate(0, -86 + bounce);
      ctx.font = '800 16px Fredoka, Nunito, sans-serif';
      ctx.fillStyle = jeo.state === 'WINDUP' ? '#DC2626' : '#F59E0B';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.textAlign = 'center';
      const mark = jeo.state === 'WINDUP' ? '!!' : '!';
      ctx.strokeText(mark, 0, 0);
      ctx.fillText(mark, 0, 0);
      ctx.restore();
    }

    if (isStunned) {
      for (let i = 0; i < 3; i++) {
        const ang = time * 8.5 + (i * Math.PI * 2) / 3;
        const sx = Math.cos(ang) * 20;
        const sy = -74 + Math.sin(ang) * 5;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.fillStyle = '#FBBF24';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    if (!isAttract && !inBed) {
      ctx.font = '800 10.5px Nunito, sans-serif';
      const label = isStunned
        ? 'Jeo · Stunned!'
        : jeo.isSprinting
          ? 'Jeo · Sprint!'
          : isAggro
            ? 'Jeo · Guard'
            : jeo.foreverFrowning
              ? 'Jeo · Mad'
              : 'Jeo';
      const textW = ctx.measureText(label).width;
      const tagW = textW + 16;
      const tagH = 16;
      roundRectPath(ctx, -tagW / 2, 7, tagW, tagH, 5);
      ctx.fillStyle = isStunned ? '#FEF08A' : showFrown ? '#FEE2E2' : '#FDF2F4';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = isStunned ? '#CA8A04' : showFrown ? '#DC2626' : '#7C2332';
      ctx.stroke();

      ctx.fillStyle = isStunned ? '#713F12' : showFrown ? '#991B1B' : '#7C2332';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 15.5);
    }

    ctx.restore();
  }

  private drawJeoArmTo(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sy: number,
    gx: number,
    gy: number,
    hasBandAid: boolean,
    punchFlash: boolean,
    prop?: 'dumbbell' | 'fork' | 'spatula',
    sleeveColor = '#FFFFFF',
  ): void {
    const dx = gx - sx;
    const dy = gy - sy;
    const dist = Math.max(8, Math.hypot(dx, dy));
    const ang = Math.atan2(dy, dx);
    const sleeveLen = Math.min(9.5, dist * 0.52);

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ang);

    roundRectPath(ctx, -2, -4.4, sleeveLen + 2, 8.8, 4);
    ctx.fillStyle = sleeveColor;
    ctx.fill();
    ctx.lineWidth = 2.1;
    ctx.strokeStyle = INK;
    ctx.stroke();

    const armStart = Math.max(3.5, sleeveLen - 1.5);
    roundRectPath(ctx, armStart, -3.3, Math.max(4, dist - armStart), 6.6, 3);
    ctx.fillStyle = '#FAD3B6';
    ctx.fill();
    ctx.lineWidth = 2.1;
    ctx.strokeStyle = INK;
    ctx.stroke();

    if (hasBandAid && dist > 11) {
      ctx.fillStyle = '#FDE68A';
      ctx.fillRect(armStart + 1.5, -2.3, 3.4, 4.6);
    }

    ctx.beginPath();
    ctx.ellipse(dist, 0, punchFlash ? 5.2 : 4.2, punchFlash ? 4.8 : 3.8, 0, 0, Math.PI * 2);
    ctx.fillStyle = punchFlash ? '#EF4444' : '#FAD3B6';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();

    if (prop === 'dumbbell') {
      ctx.save();
      ctx.translate(dist + 0.5, 0);
      ctx.rotate(-ang);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(-7, -1.6, 14, 3.2);
      roundRectPath(ctx, -9, -5, 4, 10, 1.5);
      ctx.fillStyle = '#1E293B';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = INK;
      ctx.stroke();
      roundRectPath(ctx, 5, -5, 4, 10, 1.5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (prop === 'fork') {
      ctx.fillStyle = '#E2E8F0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.fillRect(dist + 1.5, -1.2, 8, 2.4);
      ctx.strokeRect(dist + 1.5, -1.2, 8, 2.4);
    } else if (prop === 'spatula') {
      roundRectPath(ctx, dist + 1.5, -1.5, 13, 3, 1.5);
      ctx.fillStyle = '#A86E40';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = INK;
      ctx.stroke();
    } else if (!punchFlash) {
      ctx.beginPath();
      ctx.moveTo(dist - 1.2, -2.6);
      ctx.lineTo(dist + 1.4, -2.6);
      ctx.moveTo(dist - 1.2, 2.6);
      ctx.lineTo(dist + 1.4, 2.6);
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = 'rgba(43, 27, 18, 0.55)';
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawHugPrompt(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    time: number,
    isTouch: boolean,
  ): void {
    const bob = Math.sin(time * 12) * 3;
    const text = isTouch ? 'HUG!' : 'SPACE · HUG!';
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.font = '700 11px Fredoka, Nunito, sans-serif';
    const w = ctx.measureText(text).width + 18;
    const h = 23;
    roundRectPath(ctx, -w / 2, -h, w, h, 7);
    ctx.fillStyle = '#E83663';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(5, 0);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fillStyle = '#E83663';
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, -h / 2 + 0.5);
    ctx.restore();
  }

  private drawSpeechBubble(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    bubble: SpeechBubble,
  ): void {
    const progress = 1 - bubble.ttl / bubble.maxTtl;
    const popScale = progress < 0.12 ? 0.65 + (progress / 0.12) * 0.35 : 1;
    const alpha = bubble.ttl < 0.25 ? bubble.ttl / 0.25 : 1;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.scale(popScale, popScale);

    ctx.font = '800 11px Nunito, sans-serif';
    const w = Math.max(48, ctx.measureText(bubble.text).width + 18);
    const h = 22;

    const border =
      bubble.tone === 'love'
        ? '#E83663'
        : bubble.tone === 'danger'
          ? '#DC2626'
          : bubble.tone === 'alert'
            ? '#D97706'
            : bubble.tone === 'boost'
              ? '#B45309'
              : INK;
    const bg =
      bubble.tone === 'love'
        ? '#FFF0F4'
        : bubble.tone === 'danger'
          ? '#FEE2E2'
          : bubble.tone === 'boost'
            ? '#FEF3C7'
            : '#FFFFFF';
    const fg = bubble.tone === 'love' ? '#BE123C' : bubble.tone === 'danger' ? '#991B1B' : INK;

    roundRectPath(ctx, -w / 2, -h, w, h, 8);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = border;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-4, -1);
    ctx.lineTo(4, -1);
    ctx.lineTo(0, 5);
    ctx.closePath();
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(0, 5);
    ctx.lineTo(4, 0);
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(bubble.text, 0, -h / 2 + 0.5);
    ctx.restore();
  }

  private drawParticles(
    ctx: CanvasRenderingContext2D,
    particles: Particle[],
    visMinX = -Infinity,
    visMaxX = Infinity,
    visMinY = -Infinity,
    visMaxY = Infinity,
  ): void {
    for (const pt of particles) {
      if (pt.x < visMinX || pt.x > visMaxX || pt.y < visMinY || pt.y > visMaxY) continue;
      const t = pt.life / pt.maxLife;
      const alpha = Math.max(0, pt.alpha * (1 - t));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rotation);

      if (pt.kind === 'heart') {
        const s = pt.size * (0.75 + Math.sin(t * Math.PI) * 0.45);
        drawHeartPath(ctx, 0, 0, s);
        ctx.fillStyle = pt.color;
        ctx.fill();
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
      } else if (pt.kind === 'dust' || pt.kind === 'steam') {
        ctx.beginPath();
        ctx.arc(0, 0, pt.size * (0.65 + t * 0.9), 0, Math.PI * 2);
        ctx.fillStyle = pt.color;
        ctx.fill();
      } else if (pt.kind === 'bubble') {
        const r = pt.size * (0.75 + t * 0.45);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(186, 230, 253, 0.42)';
        ctx.fill();
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-r * 0.32, -r * 0.32, r * 0.25, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
      } else if (pt.kind === 'sparkle') {
        const s = pt.size * (1 - t * 0.3);
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(0, 0, s, 0);
        ctx.quadraticCurveTo(0, 0, 0, s);
        ctx.quadraticCurveTo(0, 0, -s, 0);
        ctx.quadraticCurveTo(0, 0, 0, -s);
        ctx.fillStyle = pt.color;
        ctx.fill();
      } else if (pt.kind === 'confetti') {
        ctx.fillStyle = pt.color;
        ctx.fillRect(-pt.size / 2, -pt.size * 0.32, pt.size, pt.size * 0.64);
      } else if (pt.kind === 'bonk') {
        const s = pt.size * (1 + t * 0.5);
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const ang = (i * Math.PI) / 4;
          const r = i % 2 === 0 ? s : s * 0.45;
          if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
          else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
        }
        ctx.closePath();
        ctx.fillStyle = pt.color;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  private drawOffscreenIndicators(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    state: RenderState,
  ): void {
    const { camera, housemates } = state;
    const padX = 28;
    const padTop = 28;
    const padBottom = state.isTouch ? 156 : 36;

    for (const hm of housemates) {
      if (hm.isNpc || hm.hugged) continue;
      const sx = hm.x * camera.scale + camera.offsetX;
      const sy = (hm.y - 26) * camera.scale + camera.offsetY;
      if (sx >= 16 && sx <= viewW - 16 && sy >= 16 && sy <= viewH - 16) continue;

      const cx = viewW / 2;
      const cy = (viewH - padBottom + padTop) / 2;
      const ang = Math.atan2(sy - cy, sx - cx);
      const halfW = viewW / 2 - padX;
      const halfH = Math.max(60, (viewH - padBottom - padTop) / 2);

      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const tx = Math.abs(cos) > 0.001 ? halfW / Math.abs(cos) : Infinity;
      const ty = Math.abs(sin) > 0.001 ? halfH / Math.abs(sin) : Infinity;
      const dist = Math.min(tx, ty);
      const ix = cx + cos * dist;
      const iy = cy + sin * dist;

      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(13, 0);
      ctx.lineTo(-8, -8);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 8);
      ctx.closePath();
      ctx.fillStyle = hm.profile.primary;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.restore();
    }
  }

  public renderMultiplayer(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    args: {
      snapshot: MultiplayerSnapshot;
      localUid: string;
      time: number;
      camera: CameraState;
      nearestPrompt: InteractiveSpotPrompt | null;
    },
  ): void {
    const { snapshot, localUid, time, camera, nearestPrompt } = args;
    ctx.fillStyle = '#241811';
    ctx.fillRect(0, 0, viewW, viewH);

    const localPlayer = snapshot.players.find((p) => p.uid === localUid);
    const localPrivZone = localPlayer ? getPrivateZoneAt(localPlayer.x, localPlayer.y) : null;
    const isTambay = snapshot.mode === 'tambay';
    const revealPrivateZones = {
      activity: isTambay && snapshot.activityEventUnlocked && localPrivZone === 'activity',
      confession: isTambay,
      cr1: isTambay || snapshot.mode === 'tag',
      cr2: isTambay || snapshot.mode === 'tag',
    };

    const cullMargin = 190;
    const invScale = 1 / Math.max(0.25, camera.scale);
    const visMinX = (0 - camera.offsetX) * invScale - cullMargin;
    const visMaxX = (viewW - camera.offsetX) * invScale + cullMargin;
    const visMinY = (0 - camera.offsetY) * invScale - cullMargin;
    const visMaxY = (viewH - camera.offsetY) * invScale + cullMargin;

    const syncedDoorsMap = new Map(snapshot.doors.map((d) => [d.id, d]));
    const doors: DoorEntity[] = INITIAL_DOORS.map((base) => {
      const synced = syncedDoorsMap.get(base.id);
      return {
        ...base,
        openAmount: synced?.openAmount ?? 0,
        lockedForPlayer: synced?.lockedForPlayer ?? base.lockedForPlayer,
      };
    });

    const getCachedProfile = (p: MultiplayerPlayerState): HousemateProfile => {
      const raw = ALL_CAST_BASE_MAP.get(p.characterId) ?? HOUSEMATE_PROFILES[0];
      const skinId = p.equippedSkins?.[raw.id] ?? '';
      const cacheKey = `${raw.id}:${skinId}`;
      let baseProf = this.skinProfileCache.get(cacheKey);
      if (!baseProf) {
        baseProf = applyEquippedSkinToProfile(raw, skinId ? { [raw.id]: skinId } : undefined);
        this.skinProfileCache.set(cacheKey, baseProf);
      }
      return baseProf.name === p.displayName ? baseProf : { ...baseProf, name: p.displayName };
    };

    const toHousemateEntity = (p: MultiplayerPlayerState, index: number): HousemateEntity => {
      const prof = getCachedProfile(p);
      return {
        index,
        profile: prof,
        isNpc: Boolean(prof.isNpc),
        x: p.x,
        y: p.y,
        vx: p.vx,
        vy: p.vy,
        radius: p.radius,
        direction: p.direction,
        dirHoldTimer: 0,
        animTime: p.animTime,
        isRunning: p.isRunning,
        isScared: p.role === 'housemate' || p.role === 'gehlee_target' || p.role === 'tag_runner',
        hugged: p.hugged,
        hugOrder: 0,
        hugPopTimer: p.hugTimer,
        huggingNow: false,
        isBothered: p.isOut,
        hadBeenBothered: false,
        inHugRange: false,
        wanderAngle: 0,
        wanderTimer: 0,
        jukePhase: 0,
        bubbleCooldown: 0,
        bubble: null,
        activity: p.activityKind ?? 'wander',
        activityPhase: 'performing',
        activitySpotId: p.activeSpotId,
        activityTarget: null,
        activityTimer: 0,
        isSeated: p.isSeated,
        isLying: p.isLying,
        inBed: p.inBed,
        isSleeping: p.isSleeping,
        isCooking: p.isCooking,
        isEating: p.isEating,
        isWashingDishes: p.isWashingDishes,
        isDoingLaundry: p.isDoingLaundry,
        isHuggingJeo: Boolean(p.isHuggingJeo),
        needsDishWash: false,
        isLiftingDumbbell: p.isLiftingDumbbell,
        onTreadmill: p.onTreadmill,
        inSauna: p.inSauna,
        inPrivateRoom: getPrivateZoneAt(p.x, p.y),
        steamCooldown: 0,
        stuckTimer: 0,
        lastProgressX: p.x,
        lastProgressY: p.y,
      };
    };

    const dummyPlayer: PlayerEntity = {
      x: localPlayer?.x ?? 970,
      y: localPlayer?.y ?? 1855,
      vx: 0,
      vy: 0,
      radius: 19,
      direction: 'front',
      animTime: 0,
      isMoving: false,
      isRunning: false,
      inSauna: false,
      onTreadmill: false,
      stamina: 100,
      staminaExhausted: false,
      hugTimer: 0,
      hugDuration: 0.34,
      hugTargetId: null,
      hugCooldown: 0,
      hugWave: 0,
      hugDirX: 0,
      hugDirY: 1,
      turboTimer: 0,
      calmTimer: 0,
      invisibleTimer: 0,
      stunTimer: 0,
      knockVx: 0,
      knockVy: 0,
      bubble: null,
    };

    const dummyJeo: JeoEntity = {
      x: 735,
      y: 1040,
      vx: 0,
      vy: 0,
      radius: 20,
      direction: 'front',
      animTime: 0,
      mopPhase: 0,
      isSeated: false,
      sitTimer: 0,
      duetReplyTimer: 0,
      state: 'MOPPING',
      stateTimer: 0,
      attackKind: 'mop',
      attackProgress: 0,
      attackHitDone: false,
      attackAngle: 0,
      isSprinting: false,
      foreverFrowning: false,
      stuckTimer: 0,
      lastProgressX: 735,
      lastProgressY: 1040,
      wanderAngle: 0,
      wanderTimer: 0,
      cleanSparkleTimer: 0,
      bubbleCooldown: 0,
      bubble: null,
    };

    const treadmillRunning = snapshot.players.some((p) => p.onTreadmill);
    const cr1Occupied =
      !revealPrivateZones.cr1 &&
      snapshot.players.some((p) => getPrivateZoneAt(p.x, p.y) === 'cr1');
    const cr2Occupied =
      !revealPrivateZones.cr2 &&
      snapshot.players.some((p) => getPrivateZoneAt(p.x, p.y) === 'cr2');

    const shimState: RenderState = {
      time,
      player: dummyPlayer,
      housemates: [],
      jeo: dummyJeo,
      doors,
      cr1Occupied,
      cr2Occupied,
      treadmillRunning,
      coffee: {
        active: snapshot.coffee.active,
        x: snapshot.coffee.x,
        y: snapshot.coffee.y,
        ttl: 10,
        bobTime: time,
      },
      rarePickup: { active: false, kind: 'pizza', x: 0, y: 0, ttl: 0, bobTime: 0 },
      timeFreezeTimer: 0,
      particles: [],
      shakeX: 0,
      shakeY: 0,
      camera,
      isAttract: true,
      isTouch: false,
      revealPrivateZones,
    };

    ctx.save();
    ctx.translate(camera.offsetX, camera.offsetY);
    ctx.scale(camera.scale, camera.scale);

    // 1. Static cached blueprint house (clipped to visible camera rect)
    this.drawVisibleBackground(ctx, visMinX, visMaxX, visMinY, visMaxY);

    // 2. Interactive furniture proximity glow & player role rings
    if (nearestPrompt) {
      const spot = ACTIVITY_SPOTS.find((s) => s.id === nearestPrompt.spotId);
      if (spot) {
        const pulse = 1 + Math.sin(time * 8) * 0.08;
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(spot.x, spot.y + 4, 28 * pulse, 15 * pulse, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
        ctx.fill();
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 4]);
        ctx.lineDashOffset = -time * 24;
        ctx.stroke();
        ctx.restore();
      }
    }

    const localIsChaser = snapshot.mode === 'tag' && localPlayer?.role === 'tag_chaser';

    for (const p of snapshot.players) {
      if (p.x < visMinX || p.x > visMaxX || p.y < visMinY || p.y > visMaxY) continue;
      const isLocal = p.uid === localUid;
      const isAllyChaser = localIsChaser && !isLocal && p.role === 'tag_chaser';
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 2, 23, 11, 0, 0, Math.PI * 2);
      if (isAllyChaser) {
        ctx.setLineDash([6, 4]);
      }
      ctx.strokeStyle = isAllyChaser
        ? 'rgba(234, 88, 12, 0.85)'
        : p.role === 'tag_chaser' || p.role === 'ronnie_hugger'
          ? 'rgba(220, 38, 38, 0.85)'
          : p.role === 'gehlee_target'
            ? 'rgba(245, 158, 11, 0.88)'
            : p.role === 'jeo_guard'
              ? 'rgba(37, 99, 235, 0.85)'
              : isLocal
                ? 'rgba(16, 185, 129, 0.88)'
                : 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = isLocal || p.role !== 'resident' ? 3 : 2;
      ctx.stroke();
      ctx.restore();
    }

    // 3. Y-sorted obstacles, walls, doors, coffee & players (with deterministic tieKey to eliminate Z-flicker)
    type DrawItem = { sortY: number; tieKey?: string; draw: () => void };
    const items: DrawItem[] = [];

    for (const obs of HOUSE_OBSTACLES) {
      if (
        obs.x + obs.w < visMinX ||
        obs.x > visMaxX ||
        obs.y + obs.h < visMinY ||
        obs.y > visMaxY
      ) {
        continue;
      }
      const isBed = obs.kind === 'bed-boy' || obs.kind === 'bed-girl';
      items.push({
        sortY: obs.walkOver
          ? obs.y - 50
          : isBed
            ? obs.y + 4
            : obs.kind === 'lounge-chair' || obs.kind === 'den-l-bench' || obs.kind === 'wood-chair'
              ? obs.y + 12
              : obs.kind === 'yellow-l-sofa' ||
                  obs.kind === 'blue-loveseat' ||
                  obs.kind === 'blue-armchair' ||
                  obs.kind === 'blue-couch-up' ||
                  obs.kind === 'outdoor-sofa'
                ? obs.y + 16
                : obs.kind === 'dining-table'
                  ? obs.y + obs.h * 0.5
                  : obs.y + obs.h,
        tieKey: `o:${obs.id}`,
        draw: () => this.drawObstacle(ctx, obs, shimState),
      });

      if (isBed) {
        const sleeperIdx = snapshot.players.findIndex(
          (p) =>
            p.inBed &&
            Math.abs(p.x - (obs.x + obs.w / 2)) < 26 &&
            Math.abs(p.y - (obs.y + obs.h / 2)) < 26,
        );
        if (sleeperIdx >= 0) {
          const sleeper = snapshot.players[sleeperIdx];
          items.push({
            sortY: obs.y + obs.h + 12,
            tieKey: `b:${obs.id}`,
            draw: () =>
              this.drawBedBlanketOverlay(
                ctx,
                obs,
                { index: sleeperIdx, isSleeping: sleeper.isSleeping },
                time,
                false,
              ),
          });
        }
      }
      if (obs.kind === 'blue-couch-up') {
        items.push({
          sortY: obs.y + obs.h,
          tieKey: `c:${obs.id}`,
          draw: () => this.drawBlueCouchBackrest(ctx, obs),
        });
      }
    }

    this.push25DWallsAndDoorsToSortItems(ctx, shimState, items);

    if (
      snapshot.coffee.active &&
      snapshot.coffee.x >= visMinX &&
      snapshot.coffee.x <= visMaxX &&
      snapshot.coffee.y >= visMinY &&
      snapshot.coffee.y <= visMaxY
    ) {
      items.push({
        sortY: snapshot.coffee.y + 8,
        tieKey: 'f:coffee',
        draw: () =>
          this.drawCoffeePickup(
            ctx,
            { active: true, x: snapshot.coffee.x, y: snapshot.coffee.y, ttl: 10, bobTime: time },
            time,
          ),
      });
    }

    if (snapshot.tagPowerUps && snapshot.tagPowerUps.length > 0) {
      for (const pu of snapshot.tagPowerUps) {
        if (pu.x < visMinX || pu.x > visMaxX || pu.y < visMinY || pu.y > visMaxY) continue;
        items.push({
          sortY: pu.y + 8,
          tieKey: `tpu:${pu.id}`,
          draw: () => this.drawTagPowerUp(ctx, pu.kind, pu.x, pu.y, time),
        });
      }
    }

    snapshot.players.forEach((p, idx) => {
      if (p.x < visMinX || p.x > visMaxX || p.y < visMinY || p.y > visMaxY) {
        return;
      }
      const privZone = getPrivateZoneAt(p.x, p.y);
      if (
        (privZone === 'activity' && !revealPrivateZones.activity) ||
        (privZone === 'confession' && !revealPrivateZones.confession) ||
        (privZone === 'cr1' && cr1Occupied) ||
        (privZone === 'cr2' && cr2Occupied)
      ) {
        return;
      }

      const useCustom =
        Boolean(p.customAvatar || isCustomCharacterId(p.characterId)) &&
        p.role !== 'ronnie_hugger' &&
        p.role !== 'jeo_guard';
      const drawAsRonnie =
        !useCustom &&
        (p.role === 'ronnie_hugger' || (p.characterId === 'ronnie' && p.role !== 'jeo_guard'));
      const drawAsJeo =
        !useCustom &&
        (p.role === 'jeo_guard' || (p.characterId === 'jeo' && p.role !== 'ronnie_hugger'));

      const isFrozen = snapshot.mode === 'tag' && Boolean(p.isFrozen);
      const isGhost = snapshot.mode === 'tag' && Boolean(p.isOut) && !isFrozen;
      const ghostBob = isGhost ? Math.sin(time * 4.2 + idx * 1.1) * 4.5 : 0;

      items.push({
        sortY: p.y,
        tieKey: `p:${p.uid}`,
        draw: () => {
          ctx.save();
          if (isGhost) {
            // Soft floating cyan-white spectral aura beneath tagged-out ghosts (zero gradient allocation)
            const gy = p.y - 14 + ghostBob;
            ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
            ctx.beginPath();
            ctx.arc(p.x, gy, 28, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(186, 230, 253, 0.28)';
            ctx.beginPath();
            ctx.arc(p.x, gy, 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 0.48;
            ctx.translate(0, ghostBob);
          } else if (isFrozen) {
            ctx.beginPath();
            ctx.ellipse(p.x, p.y + 3, 28, 12, 0, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
            ctx.fill();
            ctx.strokeStyle = '#38BDF8';
            ctx.lineWidth = 2.4;
            ctx.stroke();
          } else if (snapshot.mode === 'classic' && p.hugged) {
            // Hugged housemates stay solid & visible in Hug a Housemate (never ghosts!)
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(p.x, p.y + 2, 26, 12, 0, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(236, 72, 153, 0.55)';
            ctx.lineWidth = 2.4;
            ctx.stroke();
            ctx.restore();
          }
          if (useCustom) {
            const customCfg =
              p.customAvatar ?? {
                ...createDefaultCustomConfig(0),
                id: p.characterId,
                name: p.displayName,
              };
            drawCustomChibi(
              ctx,
              customCfg,
              {
                x: p.x,
                y: p.y,
                direction: p.direction,
                animTime: p.animTime,
                isMoving: p.isMoving,
                isRunning: p.isRunning,
                isSeated: p.isSeated,
                isLying: p.isLying,
                inBed: p.inBed,
                isSleeping: p.isSleeping,
                onTreadmill: p.onTreadmill,
                isLiftingDumbbell: p.isLiftingDumbbell,
                isCooking: p.isCooking,
                isEating: p.isEating,
                isWashingDishes: p.isWashingDishes,
                isDoingLaundry: p.isDoingLaundry,
                hugTimer: p.hugTimer,
                hugDuration: 0.34,
              },
              time,
            );
          } else if (drawAsRonnie) {
            const actor: PlayerEntity = {
              ...dummyPlayer,
              x: p.x,
              y: p.y,
              vx: p.vx,
              vy: p.vy,
              direction: p.direction,
              animTime: p.animTime,
              isMoving: p.isMoving,
              isRunning: p.isRunning,
              onTreadmill: p.onTreadmill,
              isSeated: p.isSeated,
              isLying: p.isLying,
              inBed: p.inBed,
              isSleeping: p.isSleeping,
              isCooking: p.isCooking,
              isEating: p.isEating,
              isWashingDishes: p.isWashingDishes,
              isDoingLaundry: p.isDoingLaundry,
              isLiftingDumbbell: p.isLiftingDumbbell,
              inSauna: p.inSauna,
              hugTimer: p.hugTimer,
              turboTimer: p.turboTimer,
              stunTimer: p.stunTimer,
            };
            this.drawPlayer(ctx, actor, time, p.equippedSkins?.ronnie);
          } else if (drawAsJeo) {
            const busyJeoPose = Boolean(
              p.isSeated ||
                p.isLying ||
                p.inBed ||
                p.isSleeping ||
                p.onTreadmill ||
                p.isLiftingDumbbell ||
                p.isCooking ||
                p.isEating ||
                p.isWashingDishes ||
                p.isDoingLaundry,
            );
            const syncedState = p.jeoState ?? (p.role === 'jeo_guard' ? 'MOPPING' : p.isMopping ? 'MOPPING' : 'COOLDOWN');
            const activeMopping = Boolean(
              !busyJeoPose &&
                (p.isMopping || (p.role === 'jeo_guard' && syncedState === 'MOPPING')),
            );
            const actor: JeoEntity = {
              ...dummyJeo,
              x: p.x,
              y: p.y,
              vx: p.vx,
              vy: p.vy,
              direction: p.direction,
              animTime: p.animTime,
              mopPhase:
                typeof p.jeoMopPhase === 'number'
                  ? p.jeoMopPhase
                  : activeMopping
                    ? time * 2.2
                    : 0,
              hideMop: Boolean(p.isHuggingGehlee) || (!activeMopping && p.role !== 'jeo_guard'),
              isHuggingGehlee: Boolean(p.isHuggingGehlee),
              isSeated: p.isSeated,
              isLying: p.isLying,
              inBed: p.inBed,
              isSleeping: p.isSleeping,
              onTreadmill: p.onTreadmill,
              isLiftingDumbbell: p.isLiftingDumbbell,
              isCooking: p.isCooking,
              isEating: p.isEating,
              isWashingDishes: p.isWashingDishes,
              isDoingLaundry: p.isDoingLaundry,
              isSprinting: p.isRunning,
              state: syncedState,
              stateTimer: p.jeoStateTimer ?? 0,
              attackKind: p.jeoAttackKind ?? 'mop',
              attackProgress: p.jeoAttackProgress ?? 0,
              foreverFrowning: Boolean(p.jeoForeverFrowning),
            };
            if (actor.isHuggingGehlee) {
              this.drawDroppedMop(ctx, p.x - 24, p.y + 8);
            }
            if (!busyJeoPose && (actor.state === 'WINDUP' || actor.state === 'STRIKING')) {
              ctx.save();
              ctx.beginPath();
              ctx.ellipse(p.x, p.y + 2, 74, 46, 0, 0, Math.PI * 2);
              ctx.fillStyle =
                actor.state === 'STRIKING'
                  ? 'rgba(220, 38, 38, 0.24)'
                  : 'rgba(245, 158, 11, 0.22)';
              ctx.fill();
              ctx.strokeStyle = actor.state === 'STRIKING' ? '#DC2626' : '#D97706';
              ctx.lineWidth = 3;
              ctx.setLineDash([8, 6]);
              ctx.stroke();
              ctx.restore();
            }
            this.drawJeo(ctx, actor, time, false, p.equippedSkins?.jeo);
            if (activeMopping && actor.state === 'MOPPING') {
              for (let s = 0; s < 3; s++) {
                const phase = (time * 2.4 + s * 0.33) % 1;
                const sx = p.x + Math.cos(s * 2.1 + time * 4) * (14 + phase * 12);
                const sy = p.y - 6 - phase * 14;
                ctx.fillStyle = `rgba(125, 211, 252, ${1 - phase})`;
                ctx.beginPath();
                ctx.arc(sx, sy, 3.2 - phase * 1.5, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          } else {
            const hm = toHousemateEntity(p, idx);
            this.drawHousemate(ctx, hm, time, true);
          }
          if (isFrozen) {
            this.drawFrozenCrystal(ctx, p.x, p.y, time, p.freezeCracks ?? 0);
          }
          ctx.restore();

          if (!p.inBed) {
            // Clean nameplate & role tag
            const isAllyTaya = localIsChaser && p.uid !== localUid && p.role === 'tag_chaser';
            const isTagRescuer = snapshot.mode === 'tag' && Boolean(p.isRescuer) && !isFrozen && !isGhost;
            const roleTag =
              p.role === 'ronnie_hugger'
                ? 'HUGGER'
                : p.role === 'jeo_guard'
                  ? 'GUARD'
                  : p.role === 'gehlee_target'
                    ? 'GOLD'
                    : isAllyTaya
                      ? 'ALLY TAYA'
                      : p.role === 'tag_chaser'
                        ? 'TAYA'
                        : isFrozen
                          ? 'FROZEN'
                          : isGhost
                            ? 'GHOST'
                            : isTagRescuer
                              ? 'SAVER'
                              : p.hugged
                                ? 'HUGGED'
                                : null;

            const label = roleTag ? `${p.displayName} · ${roleTag}` : p.displayName;
            ctx.save();
            ctx.font = '800 10px Nunito, sans-serif';
            const tw = ctx.measureText(label).width;
            const bw = tw + 14;
            const bh = 16;
            const ty = p.y + 8 + (isGhost ? ghostBob * 0.4 : 0);
            roundRectPath(ctx, p.x - bw / 2, ty, bw, bh, 5);
            ctx.fillStyle = isFrozen
              ? '#E0F2FE'
              : isGhost
                ? 'rgba(224, 242, 254, 0.88)'
                : isAllyTaya
                  ? '#FFEDD5'
                  : p.role === 'tag_chaser' || p.role === 'ronnie_hugger'
                    ? '#FEE2E2'
                    : isTagRescuer
                      ? '#D1FAE5'
                      : p.role === 'gehlee_target'
                        ? '#FEF3C7'
                        : p.role === 'jeo_guard'
                          ? '#DBEAFE'
                          : p.uid === localUid
                            ? '#ECFDF5'
                            : 'rgba(255, 253, 248, 0.92)';
            ctx.fill();
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = isFrozen || isGhost
              ? '#0284C7'
              : isAllyTaya
                ? '#EA580C'
                : p.role === 'tag_chaser' || p.role === 'ronnie_hugger'
                  ? '#DC2626'
                  : isTagRescuer
                    ? '#059669'
                    : p.role === 'gehlee_target'
                      ? '#D97706'
                      : p.uid === localUid
                        ? '#059669'
                        : INK;
            ctx.stroke();
            ctx.fillStyle =
              isFrozen || isGhost
                ? '#0369A1'
                : isAllyTaya
                  ? '#9A3412'
                  : isTagRescuer
                    ? '#065F46'
                    : INK;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, p.x, ty + bh / 2);
            ctx.restore();
          }
        },
      });
    });

    items.sort((a, b) => {
      const dy = a.sortY - b.sortY;
      if (Math.abs(dy) > 0.001) return dy;
      const ka = a.tieKey ?? '';
      const kb = b.tieKey ?? '';
      return ka < kb ? -1 : ka > kb ? 1 : 0;
    });
    for (const item of items) {
      item.draw();
    }

    // 4. Live overhead chat / emote speech bubbles
    for (const p of snapshot.players) {
      if (p.x < visMinX || p.x > visMaxX || p.y < visMinY || p.y > visMaxY) continue;
      const privZone = getPrivateZoneAt(p.x, p.y);
      if (
        (privZone === 'activity' && !revealPrivateZones.activity) ||
        (privZone === 'confession' && !revealPrivateZones.confession)
      ) {
        continue;
      }
      if (p.bubble) {
        this.drawSpeechBubble(ctx, p.x, p.y - 78, p.bubble);
      }
      if ((p.emoteTimer ?? 0) > 0 && p.emoteKind) {
        this.drawEmoteBadge(ctx, p.x, p.y - 98, p.emoteKind, time);
      }
    }

    // 4b. World-space pulsing alert ring around Gehlee during "JEOWAHH!" alert
    if (snapshot.jeoAlert && snapshot.jeoAlert.ttl > 0) {
      const pulse = 1 + Math.sin(time * 12) * 0.16;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(
        snapshot.jeoAlert.x,
        snapshot.jeoAlert.y + 2,
        36 * pulse,
        20 * pulse,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
      ctx.fill();
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.restore();
    }

    // 5. Local proximity prompt pill above local player in Tambay
    if (nearestPrompt && localPlayer && !localPlayer.activeSpotId) {
      const promptText = `[E] ${nearestPrompt.actionLabel}`;
      ctx.save();
      ctx.font = '800 11px Nunito, sans-serif';
      const pw = ctx.measureText(promptText).width + 18;
      const py = localPlayer.y - 96;
      roundRectPath(ctx, localPlayer.x - pw / 2, py, pw, 22, 8);
      ctx.fillStyle = '#FEF3C7';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#D97706';
      ctx.stroke();
      ctx.fillStyle = '#78350F';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(promptText, localPlayer.x, py + 11);
      ctx.restore();
    }

    ctx.restore();

    // 6. Screen-space directional alert arrow pointing to Gehlee for Jeo Guard ("JEOWAHH!")
    if (
      localPlayer?.role === 'jeo_guard' &&
      snapshot.jeoAlert &&
      snapshot.jeoAlert.ttl > 0
    ) {
      const sx = snapshot.jeoAlert.x * camera.scale + camera.offsetX;
      const sy = (snapshot.jeoAlert.y - 34) * camera.scale + camera.offsetY;
      const isOffscreen = sx < 32 || sx > viewW - 32 || sy < 52 || sy > viewH - 52;
      const cx = viewW / 2;
      const cy = viewH / 2;
      const ang = Math.atan2(sy - cy, sx - cx);
      const pulse = 1 + Math.sin(time * 14) * 0.14;

      if (isOffscreen) {
        const padX = 48;
        const padTop = 88;
        const padBottom = 110;
        const halfW = Math.max(40, viewW / 2 - padX);
        const halfH = Math.max(40, (viewH - padTop - padBottom) / 2);
        const midY = (viewH - padBottom + padTop) / 2;
        const cos = Math.cos(ang);
        const sin = Math.sin(ang);
        const tx = Math.abs(cos) > 0.001 ? halfW / Math.abs(cos) : Infinity;
        const ty = Math.abs(sin) > 0.001 ? halfH / Math.abs(sin) : Infinity;
        const dist = Math.min(tx, ty);
        const ix = cx + cos * dist;
        const iy = midY + sin * dist;

        ctx.save();
        ctx.translate(ix, iy);
        ctx.scale(pulse, pulse);
        ctx.save();
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(22, 0);
        ctx.lineTo(-12, -13);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-12, 13);
        ctx.closePath();
        ctx.fillStyle = '#EF4444';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#FEF08A';
        ctx.stroke();
        ctx.restore();

        ctx.font = '800 10px Nunito, sans-serif';
        const badgeText = snapshot.jeoAlert.label || 'JEOWAHH!';
        const bw = ctx.measureText(badgeText).width + 12;
        roundRectPath(ctx, -bw / 2, 18, bw, 17, 6);
        ctx.fillStyle = '#991B1B';
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#FEF08A';
        ctx.stroke();
        ctx.fillStyle = '#FEF08A';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, 0, 26.5);
        ctx.restore();
      } else {
        // Bobbing pointer directly over Gehlee when she's already on screen
        const bob = Math.sin(time * 12) * 5;
        ctx.save();
        ctx.translate(sx, sy - 62 + bob);
        ctx.beginPath();
        ctx.moveTo(0, 12);
        ctx.lineTo(-10, -4);
        ctx.lineTo(10, -4);
        ctx.closePath();
        ctx.fillStyle = '#EF4444';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = '#FEF08A';
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  /** Renders any canonical or custom cast member at (x, y) for standalone mini-games & confession rewards. */
  public drawCastChibi(
    ctx: CanvasRenderingContext2D,
    characterId: string,
    x: number,
    y: number,
    direction: Direction,
    animTime: number,
    isMoving: boolean,
    scale = 0.72,
    skinId?: string,
    seatedWave = false,
    customAvatar?: CustomCharacterConfig,
  ): void {
    const effectiveScale = characterId === 'andrei' ? scale * 0.86 : scale;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(effectiveScale, effectiveScale);
    ctx.translate(0, 0);

    if (customAvatar || isCustomCharacterId(characterId)) {
      const cfg = customAvatar ?? {
        ...createDefaultCustomConfig(0),
        id: characterId,
        name: 'Custom',
      };
      drawCustomChibi(
        ctx,
        cfg,
        {
          x: 0,
          y: 0,
          direction,
          animTime,
          isMoving,
          isRunning: isMoving,
          isSeated: seatedWave,
          seatedWave,
        },
        animTime,
      );
      ctx.restore();
      return;
    }

    if (characterId === 'ronnie') {
      const dummy: PlayerEntity = {
        x: 0,
        y: 0,
        vx: isMoving ? 80 : 0,
        vy: 0,
        radius: 19,
        direction,
        animTime,
        isMoving,
        isRunning: isMoving,
        inSauna: false,
        onTreadmill: false,
        isSeated: seatedWave,
        stamina: 100,
        staminaExhausted: false,
        hugTimer: 0,
        hugDuration: 0.34,
        hugTargetId: null,
        hugCooldown: 0,
        hugWave: 0,
        hugDirX: 0,
        hugDirY: 1,
        turboTimer: 0,
        calmTimer: 0,
        invisibleTimer: 0,
        stunTimer: 0,
        knockVx: 0,
        knockVy: 0,
        bubble: null,
      };
      this.drawPlayer(ctx, dummy, animTime, skinId);
    } else if (characterId === 'jeo') {
      const dummyJeo: JeoEntity = {
        x: 0,
        y: 0,
        vx: isMoving ? 80 : 0,
        vy: 0,
        radius: 20,
        direction,
        animTime,
        mopPhase: animTime * 2,
        isSeated: seatedWave,
        sitTimer: 0,
        duetReplyTimer: 0,
        state: 'GUARDING',
        stateTimer: 0,
        attackKind: 'mop',
        attackProgress: 0,
        attackHitDone: false,
        attackAngle: 0,
        isSprinting: isMoving,
        foreverFrowning: false,
        stuckTimer: 0,
        lastProgressX: 0,
        lastProgressY: 0,
        wanderAngle: 0,
        wanderTimer: 0,
        cleanSparkleTimer: 0,
        bubbleCooldown: 0,
        bubble: null,
      };
      this.drawJeo(ctx, dummyJeo, animTime, true, skinId, seatedWave);
    } else {
      const baseProf = ALL_CAST_BASE_MAP.get(characterId) ?? HOUSEMATE_PROFILES[0];
      const cacheKey = `${baseProf.id}:${skinId ?? ''}`;
      let profile = this.skinProfileCache.get(cacheKey);
      if (!profile) {
        profile = skinId
          ? applyEquippedSkinToProfile(baseProf, { [baseProf.id]: skinId })
          : baseProf;
        this.skinProfileCache.set(cacheKey, profile);
      }
      const hm: HousemateEntity = {
        index: 0,
        profile,
        isNpc: Boolean(baseProf.isNpc),
        x: 0,
        y: 0,
        vx: isMoving ? 80 : 0,
        vy: 0,
        radius: 17,
        direction,
        dirHoldTimer: 0,
        animTime,
        isRunning: isMoving,
        isScared: false,
        hugged: false,
        hugOrder: 0,
        hugPopTimer: 0,
        huggingNow: false,
        isBothered: false,
        hadBeenBothered: false,
        inHugRange: false,
        wanderAngle: 0,
        wanderTimer: 0,
        jukePhase: 0,
        bubbleCooldown: 0,
        bubble: null,
        activity: 'wander',
        activityPhase: 'performing',
        activitySpotId: null,
        activityTarget: null,
        activityTimer: 0,
        isSeated: seatedWave,
        isLying: false,
        inBed: false,
        isSleeping: false,
        isCooking: false,
        isEating: false,
        isWashingDishes: false,
        isDoingLaundry: false,
        needsDishWash: false,
        isLiftingDumbbell: false,
        onTreadmill: false,
        inSauna: false,
        inPrivateRoom: null,
        steamCooldown: 0,
        stuckTimer: 0,
        lastProgressX: 0,
        lastProgressY: 0,
      };
      this.drawHousemate(ctx, hm, animTime, true, seatedWave);
    }
    ctx.restore();
  }
}

export function computeCamera(
  viewW: number,
  viewH: number,
  targetX: number,
  targetY: number,
  prev: CameraState | null,
  dt: number,
): CameraState {
  // Smooth follow camera tailored for the 1600px wide blueprint house (including Activity Room above y=0)
  const baseScale =
    viewW < 640
      ? Math.max(0.58, Math.min(0.84, viewW / 540))
      : Math.max(0.76, Math.min(1.06, Math.min(viewW / 960, viewH / 700)));

  const minWorldY = -WORLD_TOP_OFFSET;
  const totalWorldH = WORLD_HEIGHT + WORLD_TOP_OFFSET;
  const scaledW = WORLD_WIDTH * baseScale;
  const scaledH = totalWorldH * baseScale;

  let desiredX = (viewW - scaledW) / 2;
  let desiredY = (viewH - scaledH) / 2 - minWorldY * baseScale;

  if (scaledW > viewW) {
    desiredX = Math.min(18, Math.max(viewW - scaledW - 18, viewW / 2 - targetX * baseScale));
  }
  if (scaledH > viewH) {
    desiredY = Math.min(
      18 - minWorldY * baseScale,
      Math.max(viewH - WORLD_HEIGHT * baseScale - 18, viewH * 0.46 - targetY * baseScale),
    );
  }

  if (!prev) {
    return { scale: baseScale, offsetX: desiredX, offsetY: desiredY, isZoomed: true };
  }

  const smooth = 1 - Math.exp(-9 * Math.min(dt, 0.05));
  return {
    scale: prev.scale + (baseScale - prev.scale) * smooth,
    offsetX: prev.offsetX + (desiredX - prev.offsetX) * smooth,
    offsetY: prev.offsetY + (desiredY - prev.offsetY) * smooth,
    isZoomed: true,
  };
}
