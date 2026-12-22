import type { CustomCharacterConfig } from './customCharacter';
import type { Direction } from './types';

const INK = '#2B1B12';

export interface CustomChibiPose {
  x?: number;
  y?: number;
  direction: Direction;
  animTime: number;
  isMoving: boolean;
  isRunning?: boolean;
  isSeated?: boolean;
  isLying?: boolean;
  inBed?: boolean;
  isSleeping?: boolean;
  onTreadmill?: boolean;
  isLiftingDumbbell?: boolean;
  isCooking?: boolean;
  isEating?: boolean;
  isWashingDishes?: boolean;
  isDoingLaundry?: boolean;
  hugTimer?: number;
  hugDuration?: number;
  seatedWave?: boolean;
  scale?: number;
  hasMop?: boolean;
  mopAttackTimer?: number;
  mopAttackDuration?: number;
  mopAttackAngle?: number;
}

function roundRect(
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

function darkenHex(hex: string, amt = 0.22): string {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return '#1F2937';
  const r = Math.max(0, Math.round(parseInt(m[1], 16) * (1 - amt)));
  const g = Math.max(0, Math.round(parseInt(m[2], 16) * (1 - amt)));
  const b = Math.max(0, Math.round(parseInt(m[3], 16) * (1 - amt)));
  return `rgb(${r}, ${g}, ${b})`;
}

function drawLegWithShoe(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  deg: number,
  pantsColor: string,
  shoeStyle: string,
  shoeColor: string,
  isSide: boolean,
  isDressLeg: boolean,
  skinTone: string,
): void {
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate((deg * Math.PI) / 180);

  const legFill = isDressLeg ? skinTone : pantsColor;
  roundRect(ctx, -4.4, 0, 8.8, 12.5, 3.6);
  ctx.fillStyle = legFill;
  ctx.fill();
  ctx.lineWidth = 2.1;
  ctx.strokeStyle = INK;
  ctx.stroke();

  if (isDressLeg && shoeStyle !== 's-slip-slides' && shoeStyle !== 's-fuzzy-slippers') {
    roundRect(ctx, -4, 7.5, 8, 4.5, 1.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.stroke();
  }

  // Shoes (10 distinct silhouettes)
  const shoeY = 12.5;
  const rx = isSide ? 6.8 : 6.4;
  const ry = shoeStyle === 's-chunky-runners' || shoeStyle === 's-combat-boots' ? 4.4 : 3.7;
  const sx = isSide ? 2.2 : 0;

  if (shoeStyle === 's-combat-boots' || shoeStyle === 's-high-top-canvas') {
    roundRect(ctx, -4.3, 6.5, 8.6, 7.5, 2.5);
    ctx.fillStyle = shoeColor;
    ctx.fill();
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.ellipse(sx, shoeY + (shoeStyle === 's-pastel-heels' ? 0.5 : 0), rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = shoeColor;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();

  if (shoeStyle === 's-chunky-runners' || shoeStyle === 's-sporty-trainers' || shoeStyle === 's-turf-cleats') {
    ctx.beginPath();
    ctx.moveTo(sx - rx + 2, shoeY + 2.2);
    ctx.lineTo(sx + rx - 2, shoeY + 2.2);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  if (shoeStyle === 's-fuzzy-slippers') {
    ctx.beginPath();
    ctx.arc(sx + 2, shoeY - 1.5, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
  }

  ctx.restore();
}

function drawBackHairLayer(
  ctx: CanvasRenderingContext2D,
  cfg: CustomCharacterConfig,
  isBack: boolean,
  isSide: boolean,
): void {
  const s = cfg.hairStyle;
  ctx.fillStyle = cfg.hairColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.3;

  // Girl long / back silhouette hair styles
  if (
    s === 'g-long-waves' ||
    s === 'g-curtain-bangs' ||
    s === 'g-hime-cut' ||
    s === 'g-layered-bangs' ||
    s === 'g-wavy-halo' ||
    s === 'g-ribboned-curls'
  ) {
    if (isSide) {
      ctx.beginPath();
      ctx.moveTo(20, 22);
      ctx.bezierCurveTo(14, 34, 15, 50, 20, 58);
      ctx.quadraticCurveTo(28, 60, 34, 54);
      ctx.lineTo(35, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(16, 26);
      ctx.bezierCurveTo(11, 42, 13, 55, 19, 60);
      ctx.quadraticCurveTo(26, 63, 30, 57);
      ctx.quadraticCurveTo(40, 62, 50, 57);
      ctx.quadraticCurveTo(54, 63, 61, 60);
      ctx.bezierCurveTo(67, 55, 69, 42, 64, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    return;
  }

  if (s === 'g-shoulder-bob' || s === 'g-wolf-cut' || s === 'b-shaggy-mullet') {
    if (isSide) {
      ctx.beginPath();
      ctx.moveTo(20, 22);
      ctx.quadraticCurveTo(13, 37, 17, 49);
      ctx.quadraticCurveTo(25, 51, 32, 46);
      ctx.lineTo(34, 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(16, 26);
      ctx.quadraticCurveTo(13, 44, 20, 49);
      ctx.lineTo(60, 49);
      ctx.quadraticCurveTo(67, 44, 64, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    return;
  }

  if (s === 'g-low-ponytail' || s === 'b-tie-back-ponytail' || s === 'b-low-bun-headband') {
    if (isSide || isBack) {
      ctx.beginPath();
      if (s === 'b-low-bun-headband') {
        ctx.arc(isSide ? 18 : 40, 34, 6.5, 0, Math.PI * 2);
      } else {
        ctx.moveTo(isSide ? 20 : 35, 31);
        ctx.bezierCurveTo(isSide ? 10 : 31, 40, isSide ? 11 : 33, 52, isSide ? 17 : 40, 56);
        ctx.bezierCurveTo(isSide ? 23 : 47, 50, isSide ? 25 : 49, 39, isSide ? 22 : 45, 31);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    return;
  }

  if (s === 'g-high-side-ponytail') {
    const px = isSide ? 20 : 57;
    ctx.beginPath();
    ctx.moveTo(px, 16);
    ctx.bezierCurveTo(px + (isSide ? -10 : 12), 20, px + (isSide ? -12 : 13), 38, px + (isSide ? -4 : 4), 48);
    ctx.quadraticCurveTo(px + (isSide ? 2 : -3), 42, px, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (s === 'g-twin-buns' || s === 'g-space-buns' || s === 'g-curly-afro-puff') {
    const r = s === 'g-curly-afro-puff' ? 11 : 8.5;
    if (isSide) {
      ctx.beginPath();
      ctx.arc(24, 15, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(20, 14, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(60, 14, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    return;
  }

  if (s === 'g-braided-pigtails' || s === 'g-twin-braids' || s === 'g-festive-braid') {
    if (isSide) {
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(19 - i * 1.2, 34 + i * 7.5, 4.4 - i * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      for (const bx of [19, 61]) {
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(bx, 34 + i * 7.5, 4.3 - i * 0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
    }
    return;
  }

  if (s === 'g-messy-top-bun') {
    ctx.beginPath();
    ctx.arc(isSide ? 34 : 40, 8, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (s === 'g-half-up-ribbon') {
    if (!isSide) {
      ctx.beginPath();
      ctx.moveTo(18, 28);
      ctx.quadraticCurveTo(15, 48, 24, 54);
      ctx.lineTo(56, 54);
      ctx.quadraticCurveTo(65, 48, 62, 28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(22, 26);
      ctx.quadraticCurveTo(16, 42, 21, 52);
      ctx.lineTo(32, 48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
}

function drawCrownHairLayer(
  ctx: CanvasRenderingContext2D,
  cfg: CustomCharacterConfig,
  isBack: boolean,
  isSide: boolean,
): void {
  const s = cfg.hairStyle;
  ctx.fillStyle = cfg.hairColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.3;

  if (s === 'b-buzz-shine') {
    ctx.beginPath();
    ctx.ellipse(40, 21, isSide ? 17 : 18.5, 9, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Subtle scalp shine highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(36, 17, 6, Math.PI * 1.1, Math.PI * 1.65);
    ctx.stroke();
    return;
  }

  if (isBack) {
    ctx.beginPath();
    ctx.ellipse(40, 27, 21.5, 18.5, 0, Math.PI * 0.9, Math.PI * 2.1);
    ctx.quadraticCurveTo(54, 42, 40, 41);
    ctx.quadraticCurveTo(26, 42, 18.5, 29);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (isSide) {
    ctx.beginPath();
    ctx.moveTo(20, 31);
    ctx.bezierCurveTo(16, 14, 24, 4, 41, 4);
    ctx.bezierCurveTo(54, 4, 61, 13, 58, 22);
    if (s === 'b-spiky-fade' || s === 'b-fade-mohawk') {
      ctx.lineTo(54, 15);
      ctx.lineTo(47, 20);
      ctx.lineTo(40, 15);
      ctx.lineTo(31, 25);
    } else if (s === 'b-kpop-comma' || s === 'b-surfer-swoop' || s === 'g-curtain-bangs') {
      ctx.quadraticCurveTo(55, 27, 46, 22);
      ctx.quadraticCurveTo(36, 20, 30, 30);
    } else {
      ctx.quadraticCurveTo(49, 17, 39, 18);
      ctx.quadraticCurveTo(30, 20, 25, 31);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  // Front view cap + distinctive bang style
  ctx.beginPath();
  if (s === 'b-curly-crop' || s === 'b-fluffy-curls' || s === 'g-ribboned-curls') {
    ctx.moveTo(18, 28);
    ctx.bezierCurveTo(14, 13, 23, 4, 32, 8);
    ctx.bezierCurveTo(36, 2, 44, 2, 48, 8);
    ctx.bezierCurveTo(57, 4, 66, 13, 62, 28);
    ctx.quadraticCurveTo(54, 18, 46, 21);
    ctx.quadraticCurveTo(40, 15, 34, 21);
    ctx.quadraticCurveTo(26, 18, 18, 28);
  } else if (s === 'b-spiky-fade' || s === 'b-fade-mohawk' || s === 'b-textured-quiff') {
    ctx.moveTo(19, 27);
    ctx.lineTo(22, 13);
    ctx.lineTo(30, 5);
    ctx.lineTo(36, 10);
    ctx.lineTo(41, 2);
    ctx.lineTo(47, 9);
    ctx.lineTo(54, 6);
    ctx.lineTo(60, 16);
    ctx.lineTo(61, 27);
    ctx.quadraticCurveTo(51, 18, 40, 19);
    ctx.quadraticCurveTo(29, 18, 19, 27);
  } else if (s === 'b-slick-back' || s === 'g-slicked-back' || s === 'b-side-part-pompadour') {
    ctx.moveTo(19, 28);
    ctx.bezierCurveTo(18, 10, 29, 4, 40, 5);
    ctx.bezierCurveTo(51, 4, 62, 10, 61, 28);
    ctx.quadraticCurveTo(53, 15, 40, 16);
    ctx.quadraticCurveTo(27, 15, 19, 28);
  } else if (s === 'b-twin-twists') {
    ctx.moveTo(18, 29);
    ctx.bezierCurveTo(17, 12, 27, 5, 40, 5);
    ctx.bezierCurveTo(53, 5, 63, 12, 62, 29);
    ctx.lineTo(56, 20);
    ctx.lineTo(50, 27);
    ctx.lineTo(44, 19);
    ctx.lineTo(36, 19);
    ctx.lineTo(30, 27);
    ctx.lineTo(24, 20);
  } else {
    // Classic bangs / curtain / comma / bowl / hime / wavy part
    ctx.moveTo(18, 29);
    ctx.bezierCurveTo(17, 11, 27, 4, 40, 4);
    ctx.bezierCurveTo(53, 4, 63, 11, 62, 29);
    if (s === 'g-curtain-bangs' || s === 'b-center-part-curtain' || s === 'b-kpop-comma') {
      ctx.quadraticCurveTo(53, 21, 43, 17);
      ctx.lineTo(40, 23);
      ctx.lineTo(37, 17);
      ctx.quadraticCurveTo(27, 21, 18, 29);
    } else if (s === 'b-bowl-cut' || s === 'g-hime-cut' || s === 'g-layered-bangs') {
      ctx.lineTo(56, 21);
      ctx.lineTo(24, 21);
    } else {
      ctx.quadraticCurveTo(52, 18, 43, 21);
      ctx.quadraticCurveTo(37, 17, 29, 22);
      ctx.quadraticCurveTo(22, 22, 18, 29);
    }
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Ribbon accent for ribbon hairstyles
  if (s === 'g-half-up-ribbon' || s === 'g-ribboned-curls' || s === 'g-space-buns') {
    ctx.fillStyle = cfg.topAccentColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    const rx = isSide ? 25 : 40;
    const ry = 10;
    ctx.beginPath();
    ctx.ellipse(rx - 3.5, ry, 4, 2.4, -0.3, 0, Math.PI * 2);
    ctx.ellipse(rx + 3.5, ry, 4, 2.4, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawHeadwearLayer(
  ctx: CanvasRenderingContext2D,
  cfg: CustomCharacterConfig,
  isBack: boolean,
  isSide: boolean,
): void {
  const hw = cfg.headwear;
  if (!hw || hw === 'none') return;

  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;

  if (hw === 'hw-maroon-bandana' || hw === 'hw-red-headwrap' || hw === 'hw-athletic-band') {
    const col =
      hw === 'hw-maroon-bandana'
        ? '#7C2332'
        : hw === 'hw-red-headwrap'
          ? '#D92654'
          : cfg.headwearColor;
    roundRect(ctx, isSide ? 21 : 19, 14, isSide ? 36 : 42, hw === 'hw-athletic-band' ? 5.5 : 7, 3);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.stroke();
    if (isSide || isBack) {
      ctx.beginPath();
      ctx.moveTo(isSide ? 21 : 40, 18);
      ctx.lineTo(isSide ? 11 : 34, 23);
      ctx.lineTo(isSide ? 15 : 42, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (hw === 'hw-front-cap' || hw === 'hw-backwards-cap') {
    ctx.fillStyle = cfg.headwearColor;
    ctx.beginPath();
    ctx.ellipse(40, 14, isSide ? 18 : 20, 9.5, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Visor
    const visorLeft =
      (hw === 'hw-backwards-cap' && isSide) || (hw === 'hw-front-cap' && isBack);
    ctx.beginPath();
    if (isSide) {
      ctx.ellipse(visorLeft ? 20 : 57, 15, 9.5, 3, visorLeft ? -0.15 : 0.15, 0, Math.PI * 2);
    } else if ((hw === 'hw-front-cap' && !isBack) || (hw === 'hw-backwards-cap' && isBack)) {
      ctx.ellipse(40, 15.5, 16, 3.8, 0, 0, Math.PI * 2);
    }
    ctx.fillStyle = darkenHex(cfg.headwearColor, 0.25);
    ctx.fill();
    ctx.stroke();
  } else if (hw === 'hw-knit-beanie') {
    ctx.fillStyle = cfg.headwearColor;
    ctx.beginPath();
    ctx.ellipse(40, 13, isSide ? 18 : 20, 10.5, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, isSide ? 21 : 19, 11, isSide ? 37 : 42, 6, 3);
    ctx.fillStyle = darkenHex(cfg.headwearColor, 0.18);
    ctx.fill();
    ctx.stroke();
  } else if (hw === 'hw-ribbon-headband') {
    ctx.strokeStyle = cfg.headwearColor;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.ellipse(40, 17, isSide ? 16 : 19, 11, 0, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.fillStyle = cfg.headwearColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(47, 7, 5, 2.8, 0.3, 0, Math.PI * 2);
    ctx.ellipse(53, 9, 4.5, 2.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hw === 'hw-cat-ears') {
    ctx.fillStyle = cfg.headwearColor;
    for (const ex of isSide ? [35] : [26, 54]) {
      ctx.beginPath();
      ctx.moveTo(ex - 5, 11);
      ctx.lineTo(ex, 1);
      ctx.lineTo(ex + 5, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (hw === 'hw-pearl-crown') {
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(30, 10);
    ctx.lineTo(32, 3);
    ctx.lineTo(36, 7);
    ctx.lineTo(40, 1.5);
    ctx.lineTo(44, 7);
    ctx.lineTo(48, 3);
    ctx.lineTo(50, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hw === 'hw-santa-hat') {
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.moveTo(22, 13);
    ctx.quadraticCurveTo(36, -4, 58, 8);
    ctx.lineTo(56, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, 20, 11, 39, 5.5, 2.8);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(58, 9, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawCustomArmTo(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  gx: number,
  gy: number,
  armFill: string,
  skinTone: string,
): void {
  const dx = gx - sx;
  const dy = gy - sy;
  const dist = Math.max(8, Math.hypot(dx, dy));
  const ang = Math.atan2(dy, dx);
  const sleeveLen = Math.min(9.5, dist * 0.52);

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ang);

  if (armFill === skinTone) {
    roundRect(ctx, -2, -3.8, dist + 2, 7.6, 3.8);
    ctx.fillStyle = skinTone;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
  } else {
    roundRect(ctx, -2, -4.1, sleeveLen + 2, 8.2, 3.8);
    ctx.fillStyle = armFill;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();

    const armStart = Math.max(3.5, sleeveLen - 1.5);
    roundRect(ctx, armStart, -3.1, Math.max(4, dist - armStart), 6.2, 3);
    ctx.fillStyle = skinTone;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.ellipse(dist, 0, 4.1, 3.7, 0, 0, Math.PI * 2);
  ctx.fillStyle = skinTone;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();

  ctx.restore();
}

function drawCustomMopProp(
  ctx: CanvasRenderingContext2D,
  mopX: number,
  mopY: number,
  mopRot: number,
): void {
  ctx.save();
  ctx.translate(mopX, mopY);
  ctx.rotate(mopRot);
  // Wooden pole + subtle top cap
  roundRect(ctx, -2.2, -30, 4.4, 55, 2.2);
  ctx.fillStyle = '#C88D55';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // Grip wrap highlight near handle center
  ctx.fillStyle = '#9A6333';
  ctx.fillRect(-1.4, -14, 2.8, 10);
  // Blue mop clamp
  roundRect(ctx, -10, 21, 20, 6, 3);
  ctx.fillStyle = '#3B82F6';
  ctx.fill();
  ctx.stroke();
  // Fluffy mop head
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

export function drawCustomChibi(
  ctx: CanvasRenderingContext2D,
  cfg: CustomCharacterConfig,
  pose: CustomChibiPose,
  time = 0,
): void {
  const x = pose.x ?? 0;
  const y = pose.y ?? 0;
  const dir = pose.direction;
  const inBed = Boolean(pose.inBed);
  const isLying = Boolean(pose.isLying);
  const isSleeping = Boolean(pose.isSleeping || inBed);
  const isSeated = Boolean(pose.isSeated && !inBed && !isLying);
  const isTreadmill = Boolean(pose.onTreadmill && !isSeated && !inBed && !isLying);
  const isSide = !isLying && !inBed && (dir === 'left' || dir === 'right');
  const isBack = !isLying && !inBed && dir === 'back';
  const facingLeft = dir === 'left';

  const bodyScaleX =
    cfg.bodyType === 'slim'
      ? 0.9
      : cfg.bodyType === 'petite'
        ? 0.92
        : cfg.bodyType === 'athletic'
          ? 1.09
          : 1.0;
  const bodyScaleY =
    cfg.bodyType === 'petite' ? 0.92 : cfg.bodyType === 'athletic' ? 1.03 : 1.0;

  const isHug = (pose.hugTimer ?? 0) > 0;
  const hugDur = Math.max(0.01, pose.hugDuration ?? 0.34);
  const hugProg = isHug ? Math.max(0, Math.min(1, 1 - (pose.hugTimer ?? 0) / hugDur)) : 0;
  const activeMove = !isSeated && !inBed && !isLying && (pose.isMoving || isTreadmill);
  const cadence = isTreadmill ? 14 : 11;
  const speedFactor = pose.isRunning || isTreadmill ? 1 : 0.65;
  const swing = activeMove ? Math.sin(pose.animTime * cadence) * speedFactor : 0;
  const seatDrop = isSeated ? 10 : 0;
  const idleBob = Math.sin(time * 4.1) * (isSeated ? 0.6 : 1.5);
  const bob =
    isLying || inBed
      ? Math.sin(time * 2.8) * 0.7
      : (activeMove
          ? Math.abs(Math.sin(pose.animTime * cadence)) * (pose.isRunning || isTreadmill ? -4.2 : -2.4)
          : idleBob) + seatDrop;

  const legDeg = isSeated || inBed || isLying ? 0 : swing * (isTreadmill ? 22 : 18);
  const isDress = cfg.topCategory === 'dress';

  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const globalScale = pose.scale ?? 1;
  ctx.scale(globalScale, globalScale);

  // Ground shadow
  if (!isLying && !inBed && !isSeated) {
    ctx.beginPath();
    ctx.ellipse(0, 1, 20, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(43, 27, 18, 0.24)';
    ctx.fill();
  } else if (isSeated) {
    ctx.beginPath();
    ctx.ellipse(0, -4, 17, 5.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(43, 27, 18, 0.2)';
    ctx.fill();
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
  ctx.translate(-40, -90);
  if (facingLeft && !inBed && !isLying) {
    ctx.translate(80, 0);
    ctx.scale(-1, 1);
  }

  const showMop =
    Boolean(pose.hasMop) &&
    !inBed &&
    !isLying &&
    !isSeated &&
    !isTreadmill &&
    !isSleeping &&
    !isHug &&
    !pose.isLiftingDumbbell &&
    !pose.isCooking &&
    !pose.isEating &&
    !pose.isWashingDishes &&
    !pose.isDoingLaundry;
  const atkTimer = pose.mopAttackTimer ?? 0;
  const atkDur = Math.max(0.01, pose.mopAttackDuration ?? 0.34);
  const isMopSwing = showMop && atkTimer > 0;
  const atkProg = isMopSwing ? Math.max(0, Math.min(1, 1 - atkTimer / atkDur)) : 0;
  const mopIdleSweep = showMop
    ? activeMove
      ? Math.sin(pose.animTime * 4.8) * speedFactor
      : Math.sin(time * 2.8) * 0.22
    : 0;

  // Compute held-mop pose coordinates per facing direction
  let sideMopX = 51 + mopIdleSweep * 3.0;
  let sideMopY = 60;
  let sideMopRot = -0.58 + mopIdleSweep * 0.2;
  const sideWindStartRot = 2.28;
  if (isSide && isMopSwing) {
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

  let backMopX = 25 + mopIdleSweep * 1.4;
  let backMopY = 58 + mopIdleSweep * 1.1;
  let backMopRot = 0.54 + mopIdleSweep * 0.12;
  const backWindRot = 2.25;
  if (isBack && isMopSwing) {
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

  let frontMopX = 41 + mopIdleSweep * 2.6;
  let frontMopY = 63;
  let frontMopRot = -0.92 + mopIdleSweep * 0.16;
  const frontWindRot = -2.68;
  if (!isSide && !isBack && isMopSwing) {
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

  // When facing BACK ("nakatalikod"), draw the held mop BEHIND the entire character sprite!
  if (isBack && showMop) {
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
    drawCustomMopProp(ctx, backMopX, backMopY, backMopRot);
  }

  // 1. Back Hair Layer (drawn behind torso in Front & Side views!)
  if (!isBack) {
    drawBackHairLayer(ctx, cfg, false, isSide);
  }

  // 2. Torso + Legs + Arms (scaled subtly by BodyType)
  ctx.save();
  ctx.translate(40, 75);
  ctx.scale(bodyScaleX, bodyScaleY);
  ctx.translate(-40, -75);

  const armFill =
    cfg.topStyle === 't-tank-top' ||
    cfg.topStyle === 't-halter-top' ||
    cfg.topStyle === 't-sleeveless-athletic' ||
    cfg.topStyle === 't-satin-camisole' ||
    cfg.topStyle === 't-beach-open' ||
    cfg.topStyle === 'd-halter' ||
    cfg.topStyle === 'd-tube-dress'
      ? cfg.skinTone
      : cfg.topColor;

  // Far arm for Side view
  if (isSide) {
    if (showMop) {
      const [farGripX, farGripY] = sideMopPoint(-6);
      drawCustomArmTo(ctx, 43, 52, farGripX, farGripY, armFill, cfg.skinTone);
    } else {
      ctx.save();
      ctx.translate(43, 52);
      ctx.rotate((-swing * 0.45) - (isHug ? Math.sin(hugProg * Math.PI) * 0.8 : 0));
      roundRect(ctx, -3.5, 0, 7, 14, 3.2);
      ctx.fillStyle = armFill;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 15, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = cfg.skinTone;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Legs
  if (isSeated) {
    const legCol = isDress ? cfg.skinTone : cfg.bottomColor;
    if (isSide) {
      roundRect(ctx, 32, 69, 13, 6.8, 3.2);
      ctx.fillStyle = legCol;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
      roundRect(ctx, 40, 71, 6.5, 8.2, 2.8);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(44, 80, 6.4, 3.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = cfg.shoesColor;
      ctx.fill();
      ctx.stroke();
    } else {
      for (const lx of [31.5, 48.5]) {
        roundRect(ctx, lx - 4.4, 71, 8.8, 12, 3.6);
        ctx.fillStyle = legCol;
        ctx.fill();
        ctx.lineWidth = 2.1;
        ctx.strokeStyle = INK;
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(lx, 84, 6.2, 3.6, 0, 0, Math.PI * 2);
        ctx.fillStyle = cfg.shoesColor;
        ctx.fill();
        ctx.stroke();
      }
    }
  } else if (isSide) {
    drawLegWithShoe(
      ctx,
      36,
      72,
      -legDeg,
      cfg.bottomColor,
      cfg.shoesStyle,
      cfg.shoesColor,
      true,
      isDress,
      cfg.skinTone,
    );
    drawLegWithShoe(
      ctx,
      40,
      72,
      legDeg,
      cfg.bottomColor,
      cfg.shoesStyle,
      cfg.shoesColor,
      true,
      isDress,
      cfg.skinTone,
    );
  } else {
    drawLegWithShoe(
      ctx,
      31.5,
      72,
      legDeg,
      cfg.bottomColor,
      cfg.shoesStyle,
      cfg.shoesColor,
      false,
      isDress,
      cfg.skinTone,
    );
    drawLegWithShoe(
      ctx,
      48.5,
      72,
      -legDeg,
      cfg.bottomColor,
      cfg.shoesStyle,
      cfg.shoesColor,
      false,
      isDress,
      cfg.skinTone,
    );
  }

  // Torso / Dress
  const tw = isSide ? 22 : 28;
  const tx = isSide ? 29 : 26;
  const th = isDress ? 30 : 26;
  roundRect(ctx, tx, 48, tw, th, 6);
  ctx.fillStyle = cfg.topStyle === 't-beach-open' ? cfg.skinTone : cfg.topColor;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Outfit Style Details
  if (cfg.topStyle === 't-beach-open') {
    // Open unbuttoned shirt sides
    roundRect(ctx, tx, 48, 7, 25, 3);
    ctx.fillStyle = cfg.topAccentColor;
    ctx.fill();
    ctx.stroke();
    if (!isSide) {
      roundRect(ctx, tx + tw - 7, 48, 7, 25, 3);
      ctx.fill();
      ctx.stroke();
    }
  } else if (cfg.topCategory === 'jacket') {
    // Inner tee V + open jacket lapels
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(isSide ? tx + tw - 7 : 35, 49, isSide ? 5 : 10, 22);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (!isSide) {
      ctx.moveTo(35, 49);
      ctx.lineTo(35, 73);
      ctx.moveTo(45, 49);
      ctx.lineTo(45, 73);
    } else {
      ctx.moveTo(tx + tw - 6, 49);
      ctx.lineTo(tx + tw - 6, 73);
    }
    ctx.stroke();
  } else if (cfg.topCategory === 'polo' || cfg.topStyle === 't-shirt-tie' || cfg.topStyle === 't-striped-polo' || cfg.topStyle === 't-rugby-polo') {
    // Stripes or tie + crisp collar
    ctx.fillStyle = cfg.topAccentColor;
    ctx.fillRect(tx + 2, 55, tw - 4, 4);
    ctx.fillRect(tx + 2, 63, tw - 4, 4);
    if (!isSide && !isBack) {
      ctx.beginPath();
      ctx.moveTo(32, 48);
      ctx.lineTo(36, 54);
      ctx.lineTo(40, 50);
      ctx.lineTo(44, 54);
      ctx.lineTo(48, 48);
      ctx.closePath();
      ctx.fillStyle = darkenHex(cfg.topColor, 0.25);
      ctx.fill();
      ctx.lineWidth = 1.7;
      ctx.stroke();
      if (cfg.topStyle === 't-shirt-tie') {
        ctx.fillStyle = cfg.topAccentColor;
        ctx.beginPath();
        ctx.moveTo(38, 52);
        ctx.lineTo(42, 52);
        ctx.lineTo(43, 66);
        ctx.lineTo(40, 69);
        ctx.lineTo(37, 66);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  } else if (cfg.topCategory === 'dress') {
    // Flared skirt hem & belt ribbon
    ctx.beginPath();
    ctx.moveTo(tx, 64);
    ctx.lineTo(tx - 3.5, 78);
    ctx.lineTo(tx + tw + 3.5, 78);
    ctx.lineTo(tx + tw, 64);
    ctx.closePath();
    ctx.fillStyle = cfg.topColor;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = cfg.topAccentColor;
    ctx.fillRect(tx + 1, 61, tw - 2, 3.8);
  } else {
    // Accent graphic chest stripe / hoodie pocket / jersey emblem
    ctx.fillStyle = cfg.topAccentColor;
    if (cfg.topStyle === 't-hoodie-cross' || cfg.topStyle === 't-oversized-hoodie') {
      roundRect(ctx, tx + 4, 64, tw - 8, 7, 3);
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (!isSide && !isBack) {
      ctx.beginPath();
      ctx.arc(40, 58, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Front/Near Arms & Held Mop (Front & Side views; Back view mop already drawn behind body)
  if (isSide) {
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
      drawCustomMopProp(ctx, sideMopX, sideMopY, sideMopRot);
      const [nearGripX, nearGripY] = sideMopPoint(7);
      drawCustomArmTo(ctx, 41, 54, nearGripX, nearGripY, armFill, cfg.skinTone);
    } else {
      ctx.save();
      ctx.translate(40, 53);
      const waveRot = pose.seatedWave ? -2.1 + Math.sin(time * 8) * 0.25 : swing * 0.5;
      ctx.rotate(isHug ? -Math.sin(hugProg * Math.PI) * 1.15 : waveRot);
      roundRect(ctx, -3.5, 0, 7, 14.5, 3.2);
      ctx.fillStyle = armFill;
      ctx.fill();
      ctx.lineWidth = 2.1;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 15.5, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = cfg.skinTone;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (isBack && showMop) {
    // Facing away: arms reach cleanly around edges toward the behind-body mop shaft
    if (isMopSwing) {
      if (atkProg < 0.24) {
        const [lgx, lgy] = backMopPoint(-1);
        drawCustomArmTo(ctx, 26, 53, Math.min(26, lgx), lgy, armFill, cfg.skinTone);
        drawCustomArmTo(ctx, 54, 53, 57, 57 - (atkProg / 0.24) * 6, armFill, cfg.skinTone);
      } else {
        const s = (atkProg - 0.24) / 0.76;
        const swingEase = 1 - Math.pow(1 - s, 3);
        drawCustomArmTo(
          ctx,
          26,
          53,
          24 - Math.sin(swingEase * Math.PI) * 5,
          46 + swingEase * 12,
          armFill,
          cfg.skinTone,
        );
        const [rgx, rgy] = backMopPoint(3);
        drawCustomArmTo(ctx, 54, 53, Math.max(52, rgx), rgy, armFill, cfg.skinTone);
      }
    } else {
      const [lgx, lgy] = backMopPoint(-1);
      drawCustomArmTo(ctx, 26, 53, Math.min(26, lgx), lgy, armFill, cfg.skinTone);
      ctx.save();
      ctx.translate(55, 53);
      ctx.rotate(-0.18 - swing * 0.3);
      roundRect(ctx, -3.8, 0, 7.6, 14.5, 3.4);
      ctx.fillStyle = armFill;
      ctx.fill();
      ctx.lineWidth = 2.1;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 15.5, 3.9, 0, Math.PI * 2);
      ctx.fillStyle = cfg.skinTone;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (!isBack && showMop) {
    // Facing front: two-handed mop grip cleanly in front of waist/torso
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
    drawCustomMopProp(ctx, frontMopX, frontMopY, frontMopRot);
    const [lgx, lgy] = frontMopPoint(-11);
    const [rgx, rgy] = frontMopPoint(7);
    drawCustomArmTo(ctx, 25, 53, lgx, lgy, armFill, cfg.skinTone);
    drawCustomArmTo(ctx, 55, 53, rgx, rgy, armFill, cfg.skinTone);
  } else {
    const leftRot = isHug ? -0.9 : 0.2 + swing * 0.35;
    const rightRot = pose.seatedWave
      ? -2.1 + Math.sin(time * 8) * 0.28
      : isHug
        ? 0.9
        : -0.2 - swing * 0.35;

    for (const [ax, rot] of [
      [25, leftRot],
      [55, rightRot],
    ] as const) {
      ctx.save();
      ctx.translate(ax, 53);
      ctx.rotate(rot);
      roundRect(ctx, -3.8, 0, 7.6, 14.5, 3.4);
      ctx.fillStyle = armFill;
      ctx.fill();
      ctx.lineWidth = 2.1;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 15.5, 3.9, 0, Math.PI * 2);
      ctx.fillStyle = cfg.skinTone;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore(); // end bodyType scale

  // 3. Head & Face
  ctx.save();
  ctx.translate(0, -1);

  if (!isSide) {
    // Left & right ears
    for (const ex of [19, 61]) {
      ctx.beginPath();
      ctx.arc(ex, 31, 4.8, 0, Math.PI * 2);
      ctx.fillStyle = cfg.skinTone;
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
  }

  // Head ellipse
  ctx.beginPath();
  ctx.ellipse(40, 30, isSide ? 19 : 21, 17, 0, 0, Math.PI * 2);
  ctx.fillStyle = cfg.skinTone;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK;
  ctx.stroke();

  if (isSide) {
    // Side ear
    ctx.beginPath();
    ctx.arc(31, 31, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = cfg.skinTone;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  // Facial Features (when not Back view)
  if (!isBack) {
    const blushCol =
      cfg.blush === 'rosy'
        ? 'rgba(244, 63, 94, 0.5)'
        : cfg.blush === 'peach'
          ? 'rgba(251, 146, 60, 0.45)'
          : cfg.blush === 'soft'
            ? 'rgba(255, 118, 128, 0.42)'
            : null;
    if (blushCol) {
      ctx.fillStyle = blushCol;
      if (isSide) {
        ctx.beginPath();
        ctx.ellipse(48, 34, 4, 2.3, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.ellipse(25, 34, 3.8, 2.2, 0, 0, Math.PI * 2);
        ctx.ellipse(55, 34, 3.8, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Cheek extras
    if (cfg.cheekExtra === 'freckles') {
      ctx.fillStyle = '#9A4B16';
      const fx = isSide ? [47, 50, 52] : [23, 26, 28, 52, 54, 57];
      for (let i = 0; i < fx.length; i++) {
        ctx.beginPath();
        ctx.arc(fx[i], 33 + (i % 2) * 1.4, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (cfg.cheekExtra === 'beauty-mark') {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(isSide ? 50 : 53.5, 34.2, 1.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (cfg.cheekExtra === 'bandaid') {
      roundRect(ctx, isSide ? 45 : 22, 32, 7.5, 3.4, 1);
      ctx.fillStyle = '#FDE68A';
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }

    // Eyes
    const drawSingleEye = (ex: number, ey: number, isWinkClosed = false) => {
      if (isSleeping || isWinkClosed) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(ex - 3.6, ey + 0.5);
        ctx.quadraticCurveTo(ex, ey + 3, ex + 3.6, ey + 0.5);
        ctx.stroke();
        return;
      }
      ctx.fillStyle = cfg.eyeColor;
      ctx.beginPath();
      if (cfg.eyeStyle === 'almond' || cfg.eyeStyle === 'fierce') {
        ctx.ellipse(ex, ey, 3.8, 3.1, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(ex, ey, cfg.eyeStyle === 'sparkle' ? 4.1 : 3.7, 0, Math.PI * 2);
      }
      ctx.fill();

      if (cfg.eyeStyle === 'chill') {
        ctx.fillStyle = cfg.skinTone;
        ctx.fillRect(ex - 4.2, ey - 4.2, 8.4, 3.5);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(ex - 4, ey - 0.7);
        ctx.lineTo(ex + 4, ey - 0.7);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex + 1.1, ey - 1.3, 1.35, 0, Math.PI * 2);
        ctx.fill();
        if (cfg.eyeStyle === 'sparkle') {
          ctx.beginPath();
          ctx.arc(ex - 1.2, ey + 1.2, 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (cfg.lashes) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(ex + 3.2, ey - 2.3);
        ctx.lineTo(ex + 5.2, ey - 3.8);
        ctx.stroke();
      }
    };

    if (isSide) {
      drawSingleEye(50, 29.5);
      // Side brow
      ctx.strokeStyle = INK;
      ctx.lineWidth = cfg.browStyle === 'thick' ? 2.8 : 2;
      ctx.beginPath();
      ctx.moveTo(46, 23.8);
      ctx.quadraticCurveTo(50, cfg.browStyle === 'arched' ? 21.5 : 23, 54, 24);
      ctx.stroke();
    } else {
      drawSingleEye(31, 29.5);
      drawSingleEye(49, 29.5, cfg.eyeStyle === 'wink');
      // Brows
      ctx.strokeStyle = INK;
      ctx.lineWidth = cfg.browStyle === 'thick' ? 2.9 : 2.1;
      for (const bx of [31, 49]) {
        const sgn = bx < 40 ? -1 : 1;
        ctx.beginPath();
        if (cfg.browStyle === 'straight') {
          ctx.moveTo(bx - 4.2, 23.8);
          ctx.lineTo(bx + 4.2, 23.8);
        } else if (cfg.browStyle === 'arched') {
          ctx.moveTo(bx - 4.2, 24.5);
          ctx.quadraticCurveTo(bx, 21, bx + 4.2, 24);
        } else {
          ctx.moveTo(bx - 4.2, 24);
          ctx.quadraticCurveTo(bx, 22.5, bx + 4.2 * sgn, 24.2);
        }
        ctx.stroke();
      }
    }

    // Mouth
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    if (isSide) {
      ctx.moveTo(50, 35);
      ctx.quadraticCurveTo(53.5, 36.8, 56, 34.5);
    } else {
      ctx.moveTo(35.8, 35);
      ctx.quadraticCurveTo(40, 38.4, 44.2, 35);
    }
    ctx.stroke();

    // Facial hair
    if (cfg.facialHair === 'mustache') {
      ctx.fillStyle = darkenHex(cfg.hairColor, 0.15);
      if (isSide) {
        ctx.beginPath();
        ctx.ellipse(53, 33.4, 3.6, 1.5, 0.15, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.ellipse(37.5, 33.6, 3.2, 1.4, -0.2, 0, Math.PI * 2);
        ctx.ellipse(42.5, 33.6, 3.2, 1.4, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (cfg.facialHair === 'goatee') {
      ctx.fillStyle = darkenHex(cfg.hairColor, 0.15);
      ctx.beginPath();
      ctx.ellipse(isSide ? 53 : 40, 41, isSide ? 2.8 : 4.2, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (cfg.facialHair === 'stubble') {
      ctx.fillStyle = 'rgba(43, 27, 18, 0.28)';
      const sx = isSide ? [49, 52, 54] : [35, 38, 40, 42, 45];
      for (const px of sx) {
        ctx.beginPath();
        ctx.arc(px, 40.5, 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 4. Crown / Bangs Hair Layer
  drawCrownHairLayer(ctx, cfg, isBack, isSide);

  if (isBack) {
    drawBackHairLayer(ctx, cfg, true, false);
  }

  // 5. Headwear
  drawHeadwearLayer(ctx, cfg, isBack, isSide);

  ctx.restore(); // end head
  ctx.restore(); // end character transform
  ctx.restore(); // end root
}
