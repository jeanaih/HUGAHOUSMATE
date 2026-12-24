import {
  DONUT_BOARD,
  DONUT_WORLD_H,
  DONUT_WORLD_W,
  getArenaFit,
  isDarkDonutSquare,
  PP_CENTER_X,
  PP_COURT,
  PP_LINE_Y1,
  PP_LINE_Y2,
  PP_WORLD_H,
  PP_WORLD_W,
} from './miniGameLogic';
import type {
  DonutMove,
  DonutPiece,
  DonutTeam,
  DoweeDonutState,
  PasaPichaState,
  PasaPichaUnit,
} from './multiplayerTypes';
import type { HouseRenderer } from './renderer';

const INK = '#2B1B12';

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

function drawPbbEyeEmblem(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(-r * 1.45, 0);
  ctx.quadraticCurveTo(0, -r * 1.25, r * 1.45, 0);
  ctx.quadraticCurveTo(0, r * 1.25, -r * 1.45, 0);
  ctx.closePath();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
  ctx.fillStyle = '#2563EB';
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = '#FACC15';
  ctx.fill();
  ctx.restore();
}

const studioBackdropCache = new Map<string, HTMLCanvasElement>();

function ensureIndoorStudioBackdrop(worldW: number, worldH: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = `${worldW}x${worldH}`;
  const cached = studioBackdropCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = worldW;
  canvas.height = worldH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Deep warm studio outer backdrop
  ctx.fillStyle = '#3B2C22';
  ctx.fillRect(0, 0, worldW, worldH);

  // Side indoor acoustic wall strips
  const wallGrad = ctx.createLinearGradient(0, 0, worldW, 0);
  wallGrad.addColorStop(0, '#594131');
  wallGrad.addColorStop(0.09, '#725541');
  wallGrad.addColorStop(0.5, '#7E5E48');
  wallGrad.addColorStop(0.91, '#725541');
  wallGrad.addColorStop(1, '#594131');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, worldW, worldH);

  // Main indoor Activity Area studio floor (warm polished tan/oak rubber mat)
  roundRect(ctx, 74, 62, worldW - 148, worldH - 76, 18);
  const floorGrad = ctx.createLinearGradient(0, 62, 0, worldH);
  floorGrad.addColorStop(0, '#DFC8A6');
  floorGrad.addColorStop(0.5, '#E9D5B6');
  floorGrad.addColorStop(1, '#D6BB94');
  ctx.fillStyle = floorGrad;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Subtle indoor hardwood floor planks / tile seams
  ctx.save();
  roundRect(ctx, 74, 62, worldW - 148, worldH - 76, 18);
  ctx.clip();
  ctx.strokeStyle = 'rgba(139, 98, 60, 0.14)';
  ctx.lineWidth = 1.4;
  for (let py = 100; py < worldH - 14; py += 44) {
    ctx.beginPath();
    ctx.moveTo(74, py);
    ctx.lineTo(worldW - 74, py);
    ctx.stroke();
  }
  for (let px = 140; px < worldW - 74; px += 96) {
    ctx.beginPath();
    ctx.moveTo(px, 62);
    ctx.lineTo(px, worldH - 14);
    ctx.stroke();
  }

  // Soft overhead studio spotlight pools (baked once into static backdrop)
  for (const [lx, ly, rad] of [
    [worldW * 0.25, 190, 180],
    [worldW * 0.75, 190, 180],
    [worldW * 0.5, 420, 260],
  ]) {
    const sg = ctx.createRadialGradient(lx, ly, 12, lx, ly, rad);
    sg.addColorStop(0, 'rgba(255, 249, 224, 0.28)');
    sg.addColorStop(1, 'rgba(255, 249, 224, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(lx, ly, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Back Indoor Studio Wall (top wall w/ panels + PBB Eye emblems)
  ctx.fillStyle = '#EFE1C7';
  ctx.fillRect(74, 0, worldW - 148, 64);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.strokeRect(74, -2, worldW - 148, 66);

  // Dark walnut wainscoting baseboard on back wall
  ctx.fillStyle = '#6B462C';
  ctx.fillRect(74, 48, worldW - 148, 16);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(74, 48, worldW - 148, 16);

  // Wall acoustic slat dividers
  ctx.strokeStyle = 'rgba(107, 70, 44, 0.22)';
  ctx.lineWidth = 2;
  for (let wx = 112; wx < worldW - 96; wx += 48) {
    ctx.beginPath();
    ctx.moveTo(wx, 0);
    ctx.lineTo(wx, 48);
    ctx.stroke();
  }

  // Left & Right PBB Eye wall emblems + ACTIVITY AREA studio plaque
  drawPbbEyeEmblem(ctx, 134, 27, 13);
  drawPbbEyeEmblem(ctx, worldW - 134, 27, 13);

  // Studio ceiling light truss glow dots
  ctx.fillStyle = '#FEF08A';
  for (let lx = 190; lx < worldW - 180; lx += 92) {
    ctx.beginPath();
    ctx.arc(lx, 56, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Indoor Spectator Bleacher Strips & Wooden Guardrails (Left & Right)
  for (const side of ['left', 'right'] as const) {
    const bx = side === 'left' ? 12 : worldW - 68;
    roundRect(ctx, bx, 128, 56, worldH - 220, 10);
    ctx.fillStyle = '#4B3629';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Inner bench rail steps
    ctx.fillStyle = '#634836';
    ctx.fillRect(bx + 8, 138, 40, worldH - 240);
    // Steel indoor barricade rail bordering the court
    const rx = side === 'left' ? 72 : worldW - 72;
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(rx, 132);
    ctx.lineTo(rx, worldH - 96);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    for (let py = 148; py < worldH - 100; py += 76) {
      ctx.fillStyle = '#94A3B8';
      ctx.beginPath();
      ctx.arc(rx, py, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Indoor Studio Camera / Potted studio plant accents in bottom corners
  for (const [px, py] of [
    [42, worldH - 46],
    [worldW - 42, worldH - 46],
  ]) {
    roundRect(ctx, px - 14, py, 28, 22, 5);
    ctx.fillStyle = '#C27D48';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = '#4F8F45';
    for (const [ox, oy, rr] of [
      [-8, -6, 11],
      [8, -6, 11],
      [0, -14, 12],
    ]) {
      ctx.beginPath();
      ctx.arc(px + ox, py + oy, rr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  studioBackdropCache.set(key, canvas);
  return canvas;
}

/**
 * Shared INDOOR PBB Activity Area Studio Arena (warm studio walls, spotlight beams,
 * polished hardwood/rubber court surround, indoor bleacher railings, cheering cast chibis).
 */
function drawIndoorActivityRoom(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  worldH: number,
  time: number,
  castRenderer?: HouseRenderer,
): void {
  const backdrop = ensureIndoorStudioBackdrop(worldW, worldH);
  if (backdrop) {
    ctx.drawImage(backdrop, 0, 0);
  }

  // Indoor Housemate spectators along left & right bleachers
  const spectatorCast: Array<[string, number, number, 'left' | 'right']> = [
    ['daniela', 42, 206, 'right'],
    ['bela', 42, 310, 'right'],
    ['lans', 42, 420, 'right'],
    ['winwyn', 42, 530, 'right'],
    ['primo', worldW - 42, 210, 'left'],
    ['race', worldW - 42, 315, 'left'],
    ['eugene', worldW - 42, 425, 'left'],
    ['allen', worldW - 42, 535, 'left'],
  ];
  spectatorCast.forEach(([cid, sx, sy, dir], idx) => {
    const bounce = Math.abs(Math.sin(time * 3.6 + idx * 1.15)) * 2.5;
    if (castRenderer) {
      castRenderer.drawCastChibi(ctx, cid, sx, sy - bounce, dir, time + idx * 0.5, false, 0.52);
    } else {
      ctx.save();
      ctx.translate(sx, sy - bounce);
      ctx.fillStyle = '#FAD3B6';
      ctx.beginPath();
      ctx.arc(0, -6, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.restore();
    }
  });
}

function drawScoreboard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  title: string,
  leftLabel: string,
  leftVal: number,
  rightLabel: string,
  rightVal: number,
  leftColor: string,
  rightColor: string,
): void {
  ctx.save();
  // Wall mount bracket
  roundRect(ctx, x, y, 108, 54, 9);
  ctx.fillStyle = '#1E293B';
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = INK;
  ctx.stroke();

  ctx.fillStyle = '#FDE68A';
  ctx.font = 'bold 8.5px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, x + 54, y + 13);

  ctx.fillStyle = leftColor;
  ctx.font = 'bold 7.5px sans-serif';
  ctx.fillText(leftLabel, x + 29, y + 25);
  ctx.fillStyle = rightColor;
  ctx.fillText(rightLabel, x + 79, y + 25);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 18px monospace';
  ctx.fillText(String(leftVal).padStart(2, '0'), x + 29, y + 45);
  ctx.fillText('-', x + 54, y + 44);
  ctx.fillText(String(rightVal).padStart(2, '0'), x + 79, y + 45);
  ctx.restore();
}

function drawPizzaBoxStack(ctx: CanvasRenderingContext2D, x: number, y: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const oy = y - i * 6;
    roundRect(ctx, x - 20, oy - 7, 40, 14, 3);
    ctx.fillStyle = '#FFFDF9';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = '#E11D48';
    ctx.fillRect(x - 12, oy - 3, 10, 6);
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(x + 2, oy - 3, 10, 6);
  }
}

function drawDominoPips(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  count: number,
): void {
  const cx = rx + rw / 2;
  const cy = ry + rh / 2;
  const ox = rw * 0.24;
  const oy = rh * 0.26;
  const coords: Record<number, Array<[number, number]>> = {
    1: [[cx, cy]],
    2: [
      [cx + ox, cy - oy],
      [cx - ox, cy + oy],
    ],
    3: [
      [cx + ox, cy - oy],
      [cx, cy],
      [cx - ox, cy + oy],
    ],
    4: [
      [cx - ox, cy - oy],
      [cx + ox, cy - oy],
      [cx - ox, cy + oy],
      [cx + ox, cy + oy],
    ],
    5: [
      [cx - ox, cy - oy],
      [cx + ox, cy - oy],
      [cx, cy],
      [cx - ox, cy + oy],
      [cx + ox, cy + oy],
    ],
    6: [
      [cx - ox, cy - oy],
      [cx + ox, cy - oy],
      [cx - ox, cy],
      [cx + ox, cy],
      [cx - ox, cy + oy],
      [cx + ox, cy + oy],
    ],
  };
  ctx.fillStyle = '#FFFFFF';
  for (const [px, py] of coords[count] ?? []) {
    ctx.beginPath();
    ctx.arc(px, py, 16.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLineSign(ctx: CanvasRenderingContext2D, x: number, y: number, label: string): void {
  ctx.save();
  roundRect(ctx, x - 30, y - 12, 60, 24, 6);
  ctx.fillStyle = '#FEF3C7';
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = INK;
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.font = '900 10.5px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y);
  ctx.restore();
}

function drawPasaPichaUnit(
  ctx: CanvasRenderingContext2D,
  u: PasaPichaUnit,
  isControlledByMe: boolean,
  time: number,
  castRenderer?: HouseRenderer,
  skinId?: string,
  bubble?: { text: string; ttl: number; maxTtl: number },
): void {
  ctx.save();
  const isStunned = u.stunTimer > 0;
  const blink = u.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.55;

  const moving = Math.hypot(u.vx, u.vy) > 10;

  // Team ring on studio floor aligned tightly beneath feet
  ctx.save();
  const pulse = isControlledByMe ? 1 + Math.sin(time * 7) * 0.08 : 1;
  ctx.translate(u.x, u.y + 4);
  ctx.scale(pulse, pulse);
  ctx.beginPath();
  ctx.ellipse(0, 0, isControlledByMe ? 23 : 17, isControlledByMe ? 9.5 : 7, 0, 0, Math.PI * 2);
  ctx.fillStyle = isControlledByMe
    ? u.team === 'defender'
      ? 'rgba(250, 204, 21, 0.42)'
      : 'rgba(56, 189, 248, 0.42)'
    : u.team === 'defender'
      ? 'rgba(220, 38, 38, 0.28)'
      : 'rgba(37, 99, 235, 0.28)';
  ctx.fill();
  ctx.lineWidth = isControlledByMe ? 3 : 2;
  ctx.strokeStyle = isControlledByMe
    ? u.team === 'defender'
      ? '#FACC15'
      : '#38BDF8'
    : u.team === 'defender'
      ? '#DC2626'
      : '#2563EB';
  ctx.stroke();
  ctx.restore();

  // Charge Dash Arc (amber -> bright cyan at full power!) around feet while holding Sprint/Space
  const chargeVal = u.chargeRatio ?? 0;
  if (u.isCharging && chargeVal > 0.02 && !isStunned) {
    const isFull = chargeVal >= 0.96;
    const chargeCol = isFull ? '#38BDF8' : chargeVal >= 0.55 ? '#FDE047' : '#FB923C';
    ctx.save();
    ctx.translate(u.x, u.y + 4);
    // Soft expanding charge aura
    const auraR = 23 + chargeVal * 8 + (isFull ? Math.sin(time * 24) * 2.5 : 0);
    ctx.beginPath();
    ctx.ellipse(0, 0, auraR, auraR * 0.42, 0, 0, Math.PI * 2);
    ctx.fillStyle = isFull ? 'rgba(56, 189, 248, 0.24)' : 'rgba(250, 204, 21, 0.18)';
    ctx.fill();
    // Sweep progress arc around ground ellipse
    ctx.beginPath();
    ctx.ellipse(
      0,
      0,
      isControlledByMe ? 28 : 22,
      isControlledByMe ? 12 : 9.5,
      0,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * Math.min(1, chargeVal),
    );
    ctx.lineWidth = isFull ? 4.5 : 3.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = chargeCol;
    ctx.stroke();
    ctx.restore();
  }

  // Burst Dash Speed Trail & Streak Lines while dashing across patintero lines
  if ((u.dashTimer ?? 0) > 0 && !isStunned) {
    const mag = Math.hypot(u.vx, u.vy) || 1;
    const bx = -u.vx / mag;
    const by = -u.vy / mag;
    ctx.save();
    ctx.strokeStyle = isControlledByMe ? 'rgba(56, 189, 248, 0.85)' : 'rgba(254, 240, 138, 0.8)';
    ctx.lineCap = 'round';
    for (const [off, len, lw] of [
      [-9, 22, 3],
      [0, 30, 4.5],
      [9, 20, 3],
    ]) {
      const px = -by * off;
      const py = bx * off;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(u.x + px + bx * 4, u.y - 8 + py + by * 4);
      ctx.lineTo(u.x + px + bx * (len + 6), u.y - 8 + py + by * (len + 6));
      ctx.stroke();
    }
    ctx.restore();
  }

  const drawCarriedPizzaBox = () => {
    if (u.team !== 'runner' || !u.hasPizza || isStunned) return;
    const isSide = u.direction === 'left' || u.direction === 'right';
    const isBack = u.direction === 'back';
    const boxOffX = isSide ? u.facing * 12 : 0;
    const boxOffY = isBack ? -20 : -13;
    const boxW = isSide ? 24 : isBack ? 26 : 28;
    const boxH = isSide ? 12 : isBack ? 13 : 14;
    ctx.save();
    ctx.translate(u.x + boxOffX, u.y + boxOffY);
    if (isSide) ctx.rotate(u.facing * -0.06);
    // Warm carry shadow
    ctx.fillStyle = 'rgba(43,27,18,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, boxH / 2 + 1.5, boxW * 0.45, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cardboard rim + white top lid
    roundRect(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 3);
    ctx.fillStyle = '#EAB875';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    roundRect(ctx, -boxW / 2 + 2.5, -boxH / 2 + 2, boxW - 5, boxH - 4.5, 1.8);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    // Bold Domino red/blue squares
    ctx.fillStyle = '#E11D48';
    ctx.fillRect(-boxW / 4 - 1.5, -boxH / 4 + 0.5, boxW * 0.24, boxH * 0.36);
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(1.5, -boxH / 4 + 0.5, boxW * 0.24, boxH * 0.36);
    ctx.restore();
  };

  // When facing UP / away (back view), draw the pizza box BEHIND the chibi sprite!
  if (u.direction === 'back') {
    drawCarriedPizzaBox();
  }

  // Authentic Housemate Chibi Sprite (feet rest cleanly inside the ring!)
  if (castRenderer) {
    castRenderer.drawCastChibi(
      ctx,
      u.characterId,
      u.x,
      u.y - 10,
      u.direction,
      u.animTime + (moving ? 0 : time * 0.25),
      moving,
      0.72,
      skinId,
      false,
      u.customAvatar,
    );
  } else {
    ctx.fillStyle = u.team === 'defender' ? '#DC2626' : '#2563EB';
    ctx.beginPath();
    ctx.arc(u.x, u.y - 12, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Otherwise (front / left / right), draw the pizza box visibly in front of the Runner
  if (u.direction !== 'back') {
    drawCarriedPizzaBox();
  }

  // Round-trip prompt badge cleanly above head/buns when Runner dropped pizza and must return to Start!
  if (u.team === 'runner' && !u.hasPizza && !isStunned) {
    const pulseY = Math.sin(time * 8) * 1.6;
    ctx.font = '900 8.5px sans-serif';
    const rText = 'RETURN ↓';
    const rw = ctx.measureText(rText).width + 10;
    roundRect(ctx, u.x - rw / 2, u.y - 88 + pulseY, rw, 13, 5);
    ctx.fillStyle = '#FACC15';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(rText, u.x, u.y - 81.5 + pulseY);
  }

  // Stun indicator cleanly above head/buns
  if (isStunned) {
    ctx.font = '900 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FEE2E2';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeText('TAGGED!', u.x, u.y - 84);
    ctx.fillText('TAGGED!', u.x, u.y - 84);
  }

  // Live chat bubble above head in Pasa-Picha multiplayer
  if (bubble && bubble.ttl > 0 && bubble.text) {
    const bx = u.x;
    const by = u.y - (u.team === 'runner' && !u.hasPizza && !isStunned ? 104 : isStunned ? 102 : 84);
    const alpha = bubble.ttl < 0.25 ? Math.max(0, bubble.ttl / 0.25) : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '800 9.5px sans-serif';
    const bw = Math.max(40, ctx.measureText(bubble.text).width + 14);
    const bh = 18;
    roundRect(ctx, bx - bw / 2, by - bh, bw, bh, 6);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx - 3.5, by);
    ctx.lineTo(bx + 3.5, by);
    ctx.lineTo(bx, by + 4.5);
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(bubble.text, bx, by - bh / 2);
    ctx.restore();
  }

  // Name & role pill placed cleanly UNDER the chibi's feet so faces are never blocked!
  const lineShort = u.lineId === 'line1' ? 'L1' : u.lineId === 'line2' ? 'L2' : 'CTR';
  const tagText = isControlledByMe
    ? u.team === 'defender'
      ? `YOU · ${lineShort}`
      : 'YOU'
    : u.isAi
      ? u.team === 'defender'
        ? `${lineShort} · AI`
        : `${u.controllerName || 'AI'}`
      : u.controllerName.slice(0, 9);

  ctx.font = '800 8.2px sans-serif';
  const tw = Math.max(30, ctx.measureText(tagText).width + 10);
  roundRect(ctx, u.x - tw / 2, u.y + 11, tw, 13, 5);
  ctx.fillStyle = isControlledByMe
    ? u.team === 'defender'
      ? '#FACC15'
      : '#38BDF8'
    : u.team === 'defender'
      ? '#DC2626'
      : '#2563EB';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = isControlledByMe ? INK : '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tagText, u.x, u.y + 17.5);

  ctx.restore();
}

const PP_CAMERA_ZOOM = 1.4;

export function renderPasaPichaArena(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  state: PasaPichaState,
  localUid: string,
  time: number,
  castRenderer?: HouseRenderer,
  equippedSkins?: Record<string, string>,
  bubblesByUid?: Record<string, { text: string; ttl: number; maxTtl: number }>,
  followUid?: string | null,
): void {
  ctx.save();
  ctx.fillStyle = '#3B2C22';
  ctx.fillRect(0, 0, viewW, viewH);

  const fit = getArenaFit(viewW, viewH, PP_WORLD_W, PP_WORLD_H);
  let scale = fit.scale;
  let offsetX = fit.offsetX;
  let offsetY = fit.offsetY;

  const followUnit = followUid
    ? state.units.find((u) => u.controllerUid === followUid)
    : undefined;
  if (followUnit) {
    scale = fit.scale * PP_CAMERA_ZOOM;
    offsetX = viewW / 2 - followUnit.x * scale;
    offsetY = viewH / 2 - followUnit.y * scale;
    const boundX = PP_WORLD_W * scale - viewW;
    const boundY = PP_WORLD_H * scale - viewH;
    offsetX = boundX > 0 ? Math.min(0, Math.max(-boundX, offsetX)) : (viewW - PP_WORLD_W * scale) / 2;
    offsetY = boundY > 0 ? Math.min(0, Math.max(-boundY, offsetY)) : (viewH - PP_WORLD_H * scale) / 2;
  }

  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);

  drawIndoorActivityRoom(ctx, PP_WORLD_W, PP_WORLD_H, time, castRenderer);

  // Indoor Studio Wall Header Title
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 24px Fredoka, Nunito, sans-serif';
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.strokeText("ACTIVITY AREA · PASA-PICHA", PP_WORLD_W / 2, 30);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText("ACTIVITY AREA · PASA-PICHA", PP_WORLD_W / 2, 30);
  ctx.font = '800 10.5px sans-serif';
  ctx.fillStyle = '#6B462C';
  ctx.fillText('THE HOUSEMATES · 2×3 PIZZA COURT', PP_WORLD_W / 2, 46);
  ctx.restore();

  // Confetti fluttering inside studio above finish line
  const confColors = ['#F43F5E', '#3B82F6', '#FBBF24', '#10B981'];
  for (let i = 0; i < 14; i++) {
    const cx = 220 + i * 30 + Math.sin(time * 2.5 + i) * 5;
    const cy = 68 + ((time * 18 + i * 19) % 28);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(time * 2 + i);
    ctx.fillStyle = confColors[i % confColors.length];
    ctx.fillRect(-3.5, -2, 7, 4);
    ctx.restore();
  }

  // Delivery / Finish Zone top mat (red)
  roundRect(ctx, PP_COURT.x - 4, PP_COURT.y - 36, PP_COURT.w + 8, 46, 6);
  ctx.fillStyle = '#D91E36';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Start / Pickup Zone bottom mat (blue)
  roundRect(ctx, PP_COURT.x - 4, PP_COURT.y + PP_COURT.h - 10, PP_COURT.w + 8, 66, 6);
  ctx.fillStyle = '#1D62B8';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Outer Court frame
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(PP_COURT.x - 4, PP_COURT.y - 4, PP_COURT.w + 8, PP_COURT.h + 8);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.strokeRect(PP_COURT.x - 4, PP_COURT.y - 4, PP_COURT.w + 8, PP_COURT.h + 8);

  // 2x3 Domino Grid Tiles (bottom=1/2, middle=3/4, top=5/6 matching reference!)
  const tileW = (PP_COURT.w - 18) / 2;
  const rowH1 = PP_COURT.y + PP_COURT.h - PP_LINE_Y1;
  const rowH2 = PP_LINE_Y1 - PP_LINE_Y2;
  const rowH3 = PP_LINE_Y2 - PP_COURT.y;
  const tiles: Array<{ x: number; y: number; w: number; h: number; color: string; pips: number }> = [
    { x: PP_COURT.x + 6, y: PP_COURT.y + 6, w: tileW, h: rowH3 - 9, color: '#D91E36', pips: 5 },
    { x: PP_CENTER_X + 3, y: PP_COURT.y + 6, w: tileW, h: rowH3 - 9, color: '#1D62B8', pips: 6 },
    { x: PP_COURT.x + 6, y: PP_LINE_Y2 + 3, w: tileW, h: rowH2 - 6, color: '#1D62B8', pips: 3 },
    { x: PP_CENTER_X + 3, y: PP_LINE_Y2 + 3, w: tileW, h: rowH2 - 6, color: '#D91E36', pips: 4 },
    { x: PP_COURT.x + 6, y: PP_LINE_Y1 + 3, w: tileW, h: rowH1 - 9, color: '#D91E36', pips: 1 },
    { x: PP_CENTER_X + 3, y: PP_LINE_Y1 + 3, w: tileW, h: rowH1 - 9, color: '#1D62B8', pips: 2 },
  ];
  for (const t of tiles) {
    ctx.fillStyle = t.color;
    ctx.fillRect(t.x, t.y, t.w, t.h);
    drawDominoPips(ctx, t.x, t.y, t.w, t.h, t.pips);
  }

  // Crisp White Patintero Lines
  ctx.strokeStyle = 'rgba(255,255,255,0.96)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(PP_COURT.x, PP_LINE_Y1);
  ctx.lineTo(PP_COURT.x + PP_COURT.w, PP_LINE_Y1);
  ctx.moveTo(PP_COURT.x, PP_LINE_Y2);
  ctx.lineTo(PP_COURT.x + PP_COURT.w, PP_LINE_Y2);
  ctx.moveTo(PP_CENTER_X, PP_COURT.y + 4);
  ctx.lineTo(PP_CENTER_X, PP_COURT.y + PP_COURT.h - 4);
  ctx.stroke();

  // Top Indoor Domino's Podium Booths
  for (const [bx, col] of [
    [PP_COURT.x + 76, '#D91E36'],
    [PP_COURT.x + PP_COURT.w - 76, '#1D62B8'],
  ] as const) {
    roundRect(ctx, bx - 44, PP_COURT.y - 38, 88, 34, 4);
    ctx.fillStyle = '#E5B97C';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.fillRect(bx - 38, PP_COURT.y - 26, 76, 18);
    drawPizzaBoxStack(ctx, bx - 18, PP_COURT.y - 40, 3);
    drawPizzaBoxStack(ctx, bx + 20, PP_COURT.y - 40, 2);
  }

  // Finish Line Banner Arch
  ctx.fillStyle = '#B47E48';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.fillRect(PP_CENTER_X - 98, PP_COURT.y - 54, 8, 52);
  ctx.strokeRect(PP_CENTER_X - 98, PP_COURT.y - 54, 8, 52);
  ctx.fillRect(PP_CENTER_X + 90, PP_COURT.y - 54, 8, 52);
  ctx.strokeRect(PP_CENTER_X + 90, PP_COURT.y - 54, 8, 52);

  roundRect(ctx, PP_CENTER_X - 94, PP_COURT.y - 60, 188, 34, 5);
  ctx.fillStyle = '#FFFDF5';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#D91E36' : '#FFFFFF';
    ctx.fillRect(PP_CENTER_X - 92 + i * 11.5, PP_COURT.y - 34, 11.5, 6);
  }
  ctx.fillStyle = INK;
  ctx.font = '900 9.5px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DELIVERY ZONE / FINISH LINE', PP_CENTER_X, PP_COURT.y - 43, 172);

  // Wall-mounted Live Scoreboard
  drawScoreboard(
    ctx,
    PP_COURT.x + PP_COURT.w - 30,
    60,
    'PASA-PICHA',
    'RUN',
    state.runnersScore,
    'DEF',
    state.defendersScore,
    '#60A5FA',
    '#F87171',
  );

  // Side LINE 1 & LINE 2 floor signs
  drawLineSign(ctx, PP_COURT.x - 36, PP_LINE_Y1, 'LINE 1');
  drawLineSign(ctx, PP_COURT.x + PP_COURT.w + 36, PP_LINE_Y1, 'LINE 1');
  drawLineSign(ctx, PP_COURT.x - 36, PP_LINE_Y2, 'LINE 2');
  drawLineSign(ctx, PP_COURT.x + PP_COURT.w + 36, PP_LINE_Y2, 'LINE 2');

  // Bottom Start / Pickup pizza stacks & crates
  for (const sx of [PP_COURT.x + 52, PP_COURT.x + PP_COURT.w - 52]) {
    drawPizzaBoxStack(ctx, sx, PP_COURT.y + PP_COURT.h + 44, 4);
  }
  for (const cx of [PP_COURT.x + 102, PP_COURT.x + PP_COURT.w - 102]) {
    roundRect(ctx, cx - 18, PP_COURT.y + PP_COURT.h + 12, 36, 32, 3);
    ctx.fillStyle = '#C9935B';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('START / PICKUP ZONE', PP_CENTER_X, PP_COURT.y + PP_COURT.h + 46);

  // Depth-sort & draw all 6 real Housemate chibi units
  const sortedUnits = [...state.units].sort((a, b) => a.y - b.y);
  for (const u of sortedUnits) {
    const skin = equippedSkins?.[u.characterId];
    const bubble = u.controllerUid ? bubblesByUid?.[u.controllerUid] : undefined;
    drawPasaPichaUnit(ctx, u, u.controllerUid === localUid, time, castRenderer, skin, bubble);
  }

  // Delivery / Tag burst particles
  for (const b of state.bursts) {
    const progress = 1 - b.ttl / 0.85;
    const radius = 16 + progress * 44;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - progress);
    ctx.beginPath();
    ctx.arc(b.x, b.y, radius, 0, Math.PI * 2);
    ctx.lineWidth = 5;
    ctx.strokeStyle = b.kind === 'delivery' ? '#FBBF24' : '#EF4444';
    ctx.stroke();
    ctx.font = '900 18px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = b.kind === 'delivery' ? '#FEF08A' : '#FECACA';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    const label = b.kind === 'delivery' ? '+1 PIZZA!' : 'TAGGED!';
    ctx.strokeText(label, b.x, b.y - 26 - progress * 22);
    ctx.fillText(label, b.x, b.y - 26 - progress * 22);
    ctx.restore();
  }

  ctx.restore();
}

// ============================================================================
// DOWEE DONUT SPECIAL TASK (INDOOR ACTIVITY AREA · CHOCO VS STRAWBERRY DAMA)
// ============================================================================
function drawDonutPiece(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  piece: DonutPiece,
  isSelected: boolean,
  isLegalOrigin: boolean,
  time: number,
): void {
  ctx.save();
  const pulse = isSelected ? 1.12 + Math.sin(time * 9) * 0.04 : 1;
  ctx.translate(x, y);

  if (isSelected || isLegalOrigin) {
    ctx.beginPath();
    ctx.arc(0, 2, 26, 0, Math.PI * 2);
    ctx.lineWidth = isSelected ? 4 : 2.5;
    ctx.strokeStyle = isSelected ? '#FDE047' : 'rgba(253, 224, 71, 0.85)';
    ctx.stroke();
  }

  ctx.scale(pulse, pulse);

  ctx.fillStyle = 'rgba(43,27,18,0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 7, 23, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(0, 3, 22.5, 19.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#E5A866';
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = INK;
  ctx.stroke();

  const isChoco = piece.team === 'choco';
  ctx.beginPath();
  ctx.ellipse(0, -1, 21.5, 17.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = isChoco ? '#4A2511' : '#F472B6';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();

  ctx.strokeStyle = isChoco ? 'rgba(255,228,196,0.32)' : 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -1, 14, Math.PI * 1.12, Math.PI * 1.55);
  ctx.stroke();

  const sprinkleCols = isChoco
    ? ['#FDE047', '#F472B6', '#38BDF8', '#FFFFFF', '#FB923C']
    : ['#FFFFFF', '#FDE047', '#38BDF8', '#4ADE80', '#FB7185'];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    const rad = i % 2 === 0 ? 13 : 10.5;
    const sx = Math.cos(a) * rad;
    const sy = -1 + Math.sin(a) * (rad * 0.8);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a + 0.7);
    ctx.fillStyle = sprinkleCols[i % sprinkleCols.length];
    ctx.fillRect(-2.6, -1.2, 5.2, 2.4);
    ctx.restore();
  }

  ctx.beginPath();
  ctx.ellipse(0, -0.5, 6.2, 5.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#FCE7F3';
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = INK;
  ctx.stroke();

  if (piece.isKing) {
    ctx.save();
    ctx.translate(0, -15);
    ctx.beginPath();
    ctx.moveTo(-10, 4);
    ctx.lineTo(-12, -6);
    ctx.lineTo(-5, -1);
    ctx.lineTo(0, -9);
    ctx.lineTo(5, -1);
    ctx.lineTo(12, -6);
    ctx.lineTo(10, 4);
    ctx.closePath();
    ctx.fillStyle = '#FACC15';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export function renderDoweeDonutArena(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  state: DoweeDonutState,
  flipped: boolean,
  isMyTurn: boolean,
  selectedPieceId: string | null,
  legalMovesForSelected: DonutMove[],
  allLegalOriginIds: Set<string>,
  time: number,
  castRenderer?: HouseRenderer,
): void {
  ctx.save();
  ctx.fillStyle = '#3B2C22';
  ctx.fillRect(0, 0, viewW, viewH);

  const { scale, offsetX, offsetY } = getArenaFit(viewW, viewH, DONUT_WORLD_W, DONUT_WORLD_H);
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);

  drawIndoorActivityRoom(ctx, DONUT_WORLD_W, DONUT_WORLD_H, time, castRenderer);

  // Indoor hanging pink & choco bunting pennants along studio wall
  const buntingColors = ['#EC4899', '#FDE68A', '#78350F', '#F9A8D4'];
  for (let i = 0; i < 16; i++) {
    const bx = 110 + i * 39;
    ctx.beginPath();
    ctx.moveTo(bx, 48);
    ctx.lineTo(bx + 28, 48);
    ctx.lineTo(bx + 14, 68);
    ctx.closePath();
    ctx.fillStyle = buntingColors[i % buntingColors.length];
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  // Indoor Studio Wall Header Title
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 22px Fredoka, Nunito, sans-serif';
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.strokeText('ACTIVITY AREA · CHOCO VS STRAWBERRY', DONUT_WORLD_W / 2, 28);
  ctx.fillStyle = '#FCE7F3';
  ctx.fillText('ACTIVITY AREA · CHOCO VS STRAWBERRY', DONUT_WORLD_W / 2, 28);
  ctx.font = '800 10.5px sans-serif';
  ctx.fillStyle = '#6B462C';
  ctx.fillText('THE HOUSEMATES · DONUT DAMA TASK', DONUT_WORLD_W / 2, 44);
  ctx.restore();

  // Indoor Donut Balloon Arch (top-left of board)
  ctx.save();
  const archColors = ['#5C321A', '#F472B6', '#FDE68A', '#92400E', '#FBCFE8'];
  for (let i = 0; i <= 10; i++) {
    const t = Math.PI + (i / 10) * Math.PI;
    const ax = 200 + Math.cos(t) * 38;
    const ay = 104 + Math.sin(t) * 28;
    ctx.beginPath();
    ctx.arc(ax, ay, 9.5, 0, Math.PI * 2);
    ctx.fillStyle = archColors[i % archColors.length];
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
  ctx.restore();

  // Trophy next to scoreboard
  ctx.save();
  ctx.translate(DONUT_WORLD_W / 2 + 100, 88);
  ctx.fillStyle = '#78350F';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.fillRect(-12, 6, 24, 14);
  ctx.strokeRect(-12, 6, 24, 14);
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.moveTo(-10, -16);
  ctx.lineTo(10, -16);
  ctx.lineTo(6.5, 2);
  ctx.lineTo(-6.5, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Wall-mounted Live Scoreboard
  drawScoreboard(
    ctx,
    DONUT_WORLD_W / 2 + 144,
    56,
    'DONUT DAMA',
    'CHOCO',
    state.chocoScore,
    'STRAW',
    state.strawberryScore,
    '#FBBF24',
    '#F9A8D4',
  );

  const topTeam: DonutTeam = flipped ? 'choco' : 'strawberry';
  const bottomTeam: DonutTeam = flipped ? 'strawberry' : 'choco';

  // Top Team Zone Banner
  roundRect(ctx, DONUT_BOARD.x - 10, DONUT_BOARD.y - 26, DONUT_BOARD.size + 20, 28, 6);
  ctx.fillStyle = topTeam === 'strawberry' ? '#EC4899' : '#5C321A';
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    topTeam === 'strawberry' ? 'TEAM STRAWBERRY ZONE' : 'TEAM CHOCO ZONE',
    DONUT_WORLD_W / 2,
    DONUT_BOARD.y - 8,
  );

  // Bottom Team Zone Banner
  roundRect(
    ctx,
    DONUT_BOARD.x - 10,
    DONUT_BOARD.y + DONUT_BOARD.size - 2,
    DONUT_BOARD.size + 20,
    28,
    6,
  );
  ctx.fillStyle = bottomTeam === 'strawberry' ? '#EC4899' : '#5C321A';
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(
    bottomTeam === 'strawberry' ? 'TEAM STRAWBERRY ZONE' : 'TEAM CHOCO ZONE',
    DONUT_WORLD_W / 2,
    DONUT_BOARD.y + DONUT_BOARD.size + 16,
  );

  // Board Outer Frame
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(
    DONUT_BOARD.x - 6,
    DONUT_BOARD.y - 2,
    DONUT_BOARD.size + 12,
    DONUT_BOARD.size + 4,
  );
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.strokeRect(
    DONUT_BOARD.x - 6,
    DONUT_BOARD.y - 2,
    DONUT_BOARD.size + 12,
    DONUT_BOARD.size + 4,
  );

  // 8x8 Checkerboard squares
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const vRow = flipped ? 7 - row : row;
      const vCol = flipped ? 7 - col : col;
      const sx = DONUT_BOARD.x + vCol * DONUT_BOARD.cell;
      const sy = DONUT_BOARD.y + vRow * DONUT_BOARD.cell;
      const dark = isDarkDonutSquare(row, col);
      ctx.fillStyle = dark ? '#6B3E26' : '#FCE7F3';
      ctx.fillRect(sx, sy, DONUT_BOARD.cell, DONUT_BOARD.cell);

      if (
        state.lastMove &&
        ((state.lastMove.fromRow === row && state.lastMove.fromCol === col) ||
          (state.lastMove.toRow === row && state.lastMove.toCol === col))
      ) {
        ctx.fillStyle =
          state.lastMove.team === 'choco'
            ? 'rgba(251, 191, 36, 0.34)'
            : 'rgba(244, 114, 182, 0.38)';
        ctx.fillRect(sx, sy, DONUT_BOARD.cell, DONUT_BOARD.cell);
      }
    }
  }

  // Highlight legal target cells
  for (const m of legalMovesForSelected) {
    const vRow = flipped ? 7 - m.toRow : m.toRow;
    const vCol = flipped ? 7 - m.toCol : m.toCol;
    const cx = DONUT_BOARD.x + vCol * DONUT_BOARD.cell + DONUT_BOARD.cell / 2;
    const cy = DONUT_BOARD.y + vRow * DONUT_BOARD.cell + DONUT_BOARD.cell / 2;
    const isCap = Boolean(m.captureId);
    ctx.beginPath();
    ctx.arc(cx, cy, isCap ? 21 : 13, 0, Math.PI * 2);
    ctx.fillStyle = isCap ? 'rgba(239, 68, 68, 0.42)' : 'rgba(74, 222, 128, 0.55)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = isCap ? '#FEE2E2' : '#DCFCE7';
    ctx.stroke();
  }

  // Smooth sliding piece tween
  const sinceMove = state.lastMove ? Date.now() - state.lastMove.atMs : 9999;
  const tweenT = sinceMove < 220 ? 1 - Math.pow(1 - sinceMove / 220, 3) : 1;

  for (const piece of state.pieces) {
    let drawRow = piece.row;
    let drawCol = piece.col;
    if (tweenT < 1 && state.lastMove && state.lastMove.pieceId === piece.id) {
      drawRow = state.lastMove.fromRow + (state.lastMove.toRow - state.lastMove.fromRow) * tweenT;
      drawCol = state.lastMove.fromCol + (state.lastMove.toCol - state.lastMove.fromCol) * tweenT;
    }
    const vRow = flipped ? 7 - drawRow : drawRow;
    const vCol = flipped ? 7 - drawCol : drawCol;
    const px = DONUT_BOARD.x + vCol * DONUT_BOARD.cell + DONUT_BOARD.cell / 2;
    const py = DONUT_BOARD.y + vRow * DONUT_BOARD.cell + DONUT_BOARD.cell / 2;
    drawDonutPiece(
      ctx,
      px,
      py,
      piece,
      selectedPieceId === piece.id,
      isMyTurn && allLegalOriginIds.has(piece.id),
      time,
    );
  }

  // Real Housemate Referee (Jeo standing on the right edge of the indoor board!)
  if (castRenderer) {
    castRenderer.drawCastChibi(
      ctx,
      'jeo',
      DONUT_BOARD.x + DONUT_BOARD.size + 42,
      DONUT_BOARD.y + 256,
      'left',
      time,
      false,
      0.66,
    );
  }
  ctx.fillStyle = INK;
  ctx.font = '800 8.5px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('REF JEO', DONUT_BOARD.x + DONUT_BOARD.size + 42, DONUT_BOARD.y + 286);

  // Indoor mini-donuts & POV label along bottom floor
  ctx.save();
  const botY = DONUT_BOARD.y + DONUT_BOARD.size + 52;
  for (const [dx, dy, col] of [
    [DONUT_BOARD.x + 115, botY, '#F472B6'],
    [DONUT_BOARD.x + 160, botY + 2, '#4A2511'],
    [DONUT_BOARD.x + DONUT_BOARD.size - 160, botY + 2, '#4A2511'],
    [DONUT_BOARD.x + DONUT_BOARD.size - 115, botY, '#F472B6'],
  ] as const) {
    ctx.beginPath();
    ctx.ellipse(dx, dy, 15, 9.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(dx, dy, 4, 2.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#E9D5B6';
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = INK;
  ctx.font = '900 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    flipped ? 'YOUR POV: TEAM STRAWBERRY' : 'YOUR POV: TEAM CHOCO',
    DONUT_WORLD_W / 2,
    botY + 14,
  );
  ctx.restore();

  ctx.restore();
}
