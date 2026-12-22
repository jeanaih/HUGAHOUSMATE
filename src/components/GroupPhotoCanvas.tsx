import { useEffect, useRef } from 'react';
import { resolveActiveCastId, type HousemateRosterState } from '../game/newHousemates';
import { HouseRenderer } from '../game/renderer';

interface GroupPhotoCanvasProps {
  equippedSkins?: Record<string, string>;
  housemateRoster?: HousemateRosterState;
  onSelectHousemate?: (id: string) => void;
  className?: string;
}

// 18-cast full-body group photo: back row (9) + front row (9)
// Guaranteed side-by-side pairings: Jeo beside Gehlee, Primo beside Victoria
const BACK_ROW: string[] = [
  'ronnie',
  'nathan',
  'race',
  'eugene',
  'allen',
  'anthony',
  'lorelaine',
  'daniela',
  'lexi',
];

const FRONT_ROW: string[] = [
  'bela',
  'lans',
  'jeo',
  'gehlee',
  'mikee',
  'primo',
  'victoria',
  'winwyn',
  'yza',
];

const SCENE_W = 860;
const SCENE_H = 190;

export function GroupPhotoCanvas({
  equippedSkins,
  housemateRoster,
  onSelectHousemate,
  className = '',
}: GroupPhotoCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<HouseRenderer | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!rendererRef.current) {
      rendererRef.current = new HouseRenderer();
    }
    const renderer = rendererRef.current;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = SCENE_W * dpr;
    canvas.height = SCENE_H * dpr;

    let rafId = 0;
    const startMs = performance.now();

    const activeBack = BACK_ROW.map((id) => resolveActiveCastId(id, housemateRoster));
    const activeFront = FRONT_ROW.map((id) => resolveActiveCastId(id, housemateRoster));

    const draw = (now: number) => {
      const t = (now - startMs) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, SCENE_W, SCENE_H);

      // Warm cozy wooden floor stage stripe (subtle, grounded, no boxes/circles around characters)
      const floorGrad = ctx.createLinearGradient(0, 96, 0, SCENE_H);
      floorGrad.addColorStop(0, 'rgba(229, 198, 152, 0.28)');
      floorGrad.addColorStop(0.55, 'rgba(214, 173, 118, 0.55)');
      floorGrad.addColorStop(1, 'rgba(186, 140, 82, 0.35)');
      ctx.fillStyle = floorGrad;
      ctx.beginPath();
      ctx.roundRect(14, 108, SCENE_W - 28, SCENE_H - 114, 24);
      ctx.fill();

      // Subtle warm floor plank lines
      ctx.strokeStyle = 'rgba(122, 82, 42, 0.14)';
      ctx.lineWidth = 1.5;
      for (const py of [130, 152, 172]) {
        ctx.beginPath();
        ctx.moveTo(28, py);
        ctx.lineTo(SCENE_W - 28, py);
        ctx.stroke();
      }

      // Soft contact spotlight ellipse under the pairings center
      const spot = ctx.createRadialGradient(SCENE_W / 2, 148, 20, SCENE_W / 2, 148, 360);
      spot.addColorStop(0, 'rgba(255, 247, 224, 0.45)');
      spot.addColorStop(1, 'rgba(255, 247, 224, 0)');
      ctx.fillStyle = spot;
      ctx.fillRect(0, 70, SCENE_W, 120);

      // Draw Back Row (slightly higher & smaller for natural depth)
      activeBack.forEach((cid, idx) => {
        const x = 62 + idx * 92 + (idx % 2 === 0 ? 0 : 4);
        const y = 104;
        const idlePhase = t * 0.75 + idx * 0.65;
        ctx.save();
        ctx.fillStyle = 'rgba(43, 27, 18, 0.16)';
        ctx.beginPath();
        ctx.ellipse(x, y + 6, 17, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        renderer.drawCastChibi(ctx, cid, x, y - 4, 'front', idlePhase, false, 0.88, equippedSkins?.[cid]);
      });

      // Draw Front Row (grounded closer, full body slightly larger)
      activeFront.forEach((cid, idx) => {
        // Keep Jeo (2) & Gehlee (3) snug together, and Primo (5) & Victoria (6) snug together
        let x = 86 + idx * 86;
        if (idx === 2) x += 10; // Jeo closer to Gehlee
        if (idx === 3) x -= 8;  // Gehlee closer to Jeo
        if (idx === 5) x += 10; // Primo closer to Victoria
        if (idx === 6) x -= 8;  // Victoria closer to Primo

        const y = 160;
        const idlePhase = t * 0.9 + idx * 0.52;
        ctx.save();
        ctx.fillStyle = 'rgba(43, 27, 18, 0.22)';
        ctx.beginPath();
        ctx.ellipse(x, y + 7, 20, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        renderer.drawCastChibi(ctx, cid, x, y - 5, 'front', idlePhase, false, 1.02, equippedSkins?.[cid]);
      });

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [equippedSkins, housemateRoster]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!onSelectHousemate) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * SCENE_W;
    const sy = ((e.clientY - rect.top) / rect.height) * SCENE_H;

    let bestId = 'gehlee';
    let bestDist = Infinity;

    FRONT_ROW.forEach((baseId, idx) => {
      const cid = resolveActiveCastId(baseId, housemateRoster);
      let x = 86 + idx * 86;
      if (idx === 2) x += 10;
      if (idx === 3) x -= 8;
      if (idx === 5) x += 10;
      if (idx === 6) x -= 8;
      const d = Math.hypot(sx - x, sy - 134);
      if (d < bestDist) {
        bestDist = d;
        bestId = cid;
      }
    });

    BACK_ROW.forEach((baseId, idx) => {
      const cid = resolveActiveCastId(baseId, housemateRoster);
      const x = 62 + idx * 92 + (idx % 2 === 0 ? 0 : 4);
      const d = Math.hypot(sx - x, sy - 76);
      if (d < bestDist) {
        bestDist = d;
        bestId = cid;
      }
    });

    if (bestDist < 58) {
      onSelectHousemate(bestId);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onClick={handleClick}
      className={`block w-full h-auto max-w-[860px] mx-auto cursor-pointer ${className}`}
      aria-label="The Housemates full-body group photo"
    />
  );
}
