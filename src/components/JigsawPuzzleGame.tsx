import {
  ArrowLeft,
  Coins,
  ImagePlus,
  Shuffle,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  type ChangeEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { sound } from '../game/sound';

export interface JigsawPresetPhoto {
  id: string;
  label: string;
  src: string;
}

// Built-in Housemate photos (full aspect ratio, picked randomly)
export const JIGSAW_PRESETS: JigsawPresetPhoto[] = [
  {
    id: 'palawan_bubble_wrap',
    label: 'Palawan Bubble Wrap',
    src: '/assets/aistudio/IMG_20261211_094701_249_da04049e.jpg',
  },
  {
    id: 'gehlee_twin_buns_glam',
    label: 'Gehlee Twin-Buns Glam',
    src: '/assets/aistudio/1be54149c173e00f22218e4d7598f0ec_5dc9c960.jpg',
  },
  {
    id: 'gehlee_sunlit_blinds',
    label: 'Gehlee Sunlit Blinds',
    src: '/assets/aistudio/49e08904167a75333996d7cf515efbb8_cc108660.jpg',
  },
  {
    id: 'gehlee_backwards_cap',
    label: 'Gehlee Backwards Cap',
    src: '/assets/aistudio/055f48a59c0b525bb15f1e365368e983_85fe5cd6.jpg',
  },
  {
    id: 'gehlee_twintails_smile',
    label: 'Gehlee Twin-Tails Smile',
    src: '/assets/aistudio/FB_IMG_1794048828924_10f35547.jpg',
  },
  {
    id: 'jeo_marshmallow',
    label: 'Jeo Marshmallow',
    src: '/assets/aistudio/FB_IMG_1794620086739_9cec8c3e.jpg',
  },
  {
    id: 'jeo_varsity_portrait',
    label: 'Jeo Varsity Portrait',
    src: '/assets/aistudio/95c5b254ab6c744c32eee6c0462b7d30__1__5cf02f88.jpg',
  },
  {
    id: 'gehlee_cozy_pillow',
    label: 'Gehlee Cozy Pillow',
    src: '/assets/aistudio/FB_IMG_1795677134801_0508ddc9.jpg',
  },
  {
    id: 'jeo_gehlee_warm_hug',
    label: 'Jeo & Gehlee Warm Hug',
    src: '/assets/aistudio/FB_IMG_1796048915691_2c56cc72.jpg',
  },
  {
    id: 'jeo_gehlee_couch',
    label: 'Jeo & Gehlee Couch',
    src: '/assets/aistudio/FB_IMG_1796652706689_d78f269c.jpg',
  },
  {
    id: 'gehlee_ball_night_gown',
    label: 'Gehlee Ball Night Gown',
    src: '/assets/aistudio/HZF4jRZaAAAYQvF_260185b9.jpg',
  },
  {
    id: 'ball_night_first_dance',
    label: 'Ball Night First Dance',
    src: '/assets/aistudio/IMG_20261210_005246_278_89233b6e.webp',
  },
  {
    id: 'ball_night_dip',
    label: 'Ball Night Dip',
    src: '/assets/aistudio/IMG_20261210_005334_780_b159b4b4.jpeg',
  },
  {
    id: 'gehlee_red_ribbon_lounge',
    label: 'Gehlee Red Ribbon Lounge',
    src: '/assets/aistudio/IMG_20261105_172046_150_b61d7284.jpg',
  },
  {
    id: 'gehlee_golden_hour',
    label: 'Gehlee Golden Hour',
    src: '/assets/aistudio/IMG_20261105_172046dbdfb_150_4d8f35d8.jpg',
  },
  {
    id: 'ronnie_lexi_couch',
    label: 'Ronnie & Lexi Couch',
    src: '/assets/aistudio/1796972320834_5f47a919.jpg',
  },
  {
    id: 'jeo_gehlee_big_laugh',
    label: 'Jeo & Gehlee Big Laugh',
    src: '/assets/aistudio/1797677811059_979b9ed7.jpg',
  },
  {
    id: 'gehlee_garden_chill',
    label: 'Gehlee Garden Chill',
    src: '/assets/aistudio/FB_IMG_1795605110174_08c152b6.jpg',
  },
  {
    id: 'golden_hour_sofa',
    label: 'Golden Hour Sofa',
    src: '/assets/aistudio/FB_IMG_1796945107024_c30eae70.jpg',
  },
  {
    id: 'jeo_gehlee_study_couch',
    label: 'Jeo & Gehlee Study Couch',
    src: '/assets/aistudio/image-7_2f947ac1.png',
  },
  {
    id: 'ball_night_3d_portrait',
    label: 'Ball Night 3D Portrait',
    src: '/assets/aistudio/ab376a9b-7a74-4beb-b77b-43a0afa02a7e_a0052ce4.png',
  },
];

export interface JigsawPuzzleResult {
  cols: number;
  rows: number;
  totalPieces: number;
  photoLabel: string;
  elapsedSec: number;
  moves: number;
  coinsEarned: number;
}

export interface SavedJigsawState {
  photoSrc: string;
  photoLabel: string;
  isCustom: boolean;
  seed: number;
  cols: number;
  rows: number;
  placedIds: number[];
  trayOrder: number[];
  elapsedSec: number;
  moves: number;
  savedAt: number;
}

const JIGSAW_SAVE_KEY = 'housemates_jigsaw_save_v2';

export function loadSavedJigsaw(): SavedJigsawState | null {
  try {
    const raw = window.localStorage.getItem(JIGSAW_SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedJigsawState>;
    if (
      !parsed ||
      typeof parsed.photoSrc !== 'string' ||
      !parsed.photoSrc ||
      typeof parsed.seed !== 'number' ||
      typeof parsed.cols !== 'number' ||
      typeof parsed.rows !== 'number' ||
      parsed.cols < 4 ||
      parsed.rows < 4 ||
      !Array.isArray(parsed.placedIds) ||
      !Array.isArray(parsed.trayOrder)
    ) {
      return null;
    }
    if (!parsed.isCustom && !JIGSAW_PRESETS.some((p) => p.src === parsed.photoSrc)) {
      return null;
    }
    const total = parsed.cols * parsed.rows;
    if (parsed.placedIds.length >= total) {
      return null;
    }
    return {
      photoSrc: parsed.photoSrc,
      photoLabel: typeof parsed.photoLabel === 'string' ? parsed.photoLabel : 'Housemate Photo',
      isCustom: Boolean(parsed.isCustom),
      seed: parsed.seed,
      cols: parsed.cols,
      rows: parsed.rows,
      placedIds: parsed.placedIds.filter((id) => Number.isInteger(id) && id >= 0 && id < total),
      trayOrder: parsed.trayOrder.filter((id) => Number.isInteger(id) && id >= 0 && id < total),
      elapsedSec: Math.max(0, Math.floor(parsed.elapsedSec ?? 0)),
      moves: Math.max(0, Math.floor(parsed.moves ?? 0)),
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function clearSavedJigsaw(): void {
  try {
    window.localStorage.removeItem(JIGSAW_SAVE_KEY);
  } catch {
    // ignore storage errors
  }
}

function persistSavedJigsaw(save: SavedJigsawState): void {
  try {
    window.localStorage.setItem(JIGSAW_SAVE_KEY, JSON.stringify(save));
  } catch {
    // If custom dataURL exceeds quota, fail silently rather than breaking play
  }
}

export interface CustomJigsawUpload {
  dataUrl: string;
  label: string;
}

interface JigsawPuzzleGameProps {
  open: boolean;
  coins: number;
  forceNewRandom?: boolean;
  initialCustomPhoto?: CustomJigsawUpload | null;
  onComplete: (result: JigsawPuzzleResult) => void;
  onClose: () => void;
}

interface PieceEdgeSpec {
  top: -1 | 0 | 1;
  right: -1 | 0 | 1;
  bottom: -1 | 0 | 1;
  left: -1 | 0 | 1;
}

interface SlicedPiece {
  id: number;
  row: number;
  col: number;
  edges: PieceEdgeSpec;
  dataUrl: string;
}

interface BoardGeometry {
  cols: number;
  rows: number;
  aspect: number; // full naturalWidth / naturalHeight
  masterW: number;
  masterH: number;
  cellW: number;
  cellH: number;
  padX: number;
  padY: number;
}

const TAB_RATIO = 0.24;

/**
 * Computes automatic grid dimensions (minimum 4 on shortest side, never 3×3!)
 * scaled dynamically from the full natural aspect ratio and resolution of the image.
 */
function computeAutoGrid(imgW: number, imgH: number): { cols: number; rows: number } {
  const safeW = Math.max(1, imgW);
  const safeH = Math.max(1, imgH);
  const shortPx = Math.min(safeW, safeH);
  // Larger high-res uploads automatically get a 5-wide base; standard photos get 4-wide base
  const baseMin = shortPx >= 1500 ? 5 : 4;
  if (safeW >= safeH) {
    const ratio = safeW / safeH;
    const rows = baseMin;
    const cols = Math.min(8, Math.max(baseMin, Math.round(rows * ratio)));
    return { cols, rows };
  } else {
    const ratio = safeH / safeW;
    const cols = baseMin;
    const rows = Math.min(8, Math.max(baseMin, Math.round(cols * ratio)));
    return { cols, rows };
  }
}

function buildEdgeGrid(cols: number, rows: number, seed: number): PieceEdgeSpec[][] {
  let s = seed >>> 0;
  const nextSign = (): -1 | 1 => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s & 1) === 0 ? 1 : -1;
  };

  // Horizontal shared edges between (r, c) and (r+1, c)
  const hEdges: Array<Array<-1 | 1>> = Array.from({ length: rows - 1 }, () =>
    Array.from({ length: cols }, () => nextSign()),
  );
  // Vertical shared edges between (r, c) and (r, c+1)
  const vEdges: Array<Array<-1 | 1>> = Array.from({ length: rows }, () =>
    Array.from({ length: cols - 1 }, () => nextSign()),
  );

  const grid: PieceEdgeSpec[][] = [];
  for (let r = 0; r < rows; r++) {
    const rowSpecs: PieceEdgeSpec[] = [];
    for (let c = 0; c < cols; c++) {
      rowSpecs.push({
        top: r === 0 ? 0 : ((-hEdges[r - 1][c]) as -1 | 1),
        right: c === cols - 1 ? 0 : vEdges[r][c],
        bottom: r === rows - 1 ? 0 : hEdges[r][c],
        left: c === 0 ? 0 : ((-vEdges[r][c - 1]) as -1 | 1),
      });
    }
    grid.push(rowSpecs);
  }
  return grid;
}

/**
 * Traces an exact interlocking jigsaw piece path on Canvas for a cell (ox, oy, w, h).
 */
function traceJigsawCanvasPath(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  w: number,
  h: number,
  edges: PieceEdgeSpec,
): void {
  const tabY = h * 0.2;
  const tabX = w * 0.2;
  const neckX = w * 0.34;
  const headX = w * 0.42;
  const neckY = h * 0.34;
  const headY = h * 0.42;

  ctx.beginPath();
  ctx.moveTo(ox, oy);

  // TOP edge (left -> right), outward normal is -Y
  if (edges.top === 0) {
    ctx.lineTo(ox + w, oy);
  } else {
    const d = -edges.top * tabY;
    ctx.lineTo(ox + neckX, oy);
    ctx.bezierCurveTo(ox + headX, oy, ox + neckX, oy + d, ox + w * 0.5, oy + d);
    ctx.bezierCurveTo(ox + w - neckX, oy + d, ox + w - headX, oy, ox + w - neckX, oy);
    ctx.lineTo(ox + w, oy);
  }

  // RIGHT edge (top -> bottom), outward normal is +X
  if (edges.right === 0) {
    ctx.lineTo(ox + w, oy + h);
  } else {
    const d = edges.right * tabX;
    ctx.lineTo(ox + w, oy + neckY);
    ctx.bezierCurveTo(ox + w, oy + headY, ox + w + d, oy + neckY, ox + w + d, oy + h * 0.5);
    ctx.bezierCurveTo(ox + w + d, oy + h - neckY, ox + w, oy + h - headY, ox + w, oy + h - neckY);
    ctx.lineTo(ox + w, oy + h);
  }

  // BOTTOM edge (right -> left), outward normal is +Y
  if (edges.bottom === 0) {
    ctx.lineTo(ox, oy + h);
  } else {
    const d = edges.bottom * tabY;
    ctx.lineTo(ox + w - neckX, oy + h);
    ctx.bezierCurveTo(ox + w - headX, oy + h, ox + w - neckX, oy + h + d, ox + w * 0.5, oy + h + d);
    ctx.bezierCurveTo(ox + neckX, oy + h + d, ox + headX, oy + h, ox + neckX, oy + h);
    ctx.lineTo(ox, oy + h);
  }

  // LEFT edge (bottom -> top), outward normal is -X
  if (edges.left === 0) {
    ctx.lineTo(ox, oy);
  } else {
    const d = -edges.left * tabX;
    ctx.lineTo(ox, oy + h - neckY);
    ctx.bezierCurveTo(ox, oy + h - headY, ox + d, oy + h - neckY, ox + d, oy + h * 0.5);
    ctx.bezierCurveTo(ox + d, oy + neckY, ox, oy + headY, ox, oy + neckY);
    ctx.lineTo(ox, oy);
  }

  ctx.closePath();
}

/**
 * Generates an identical SVG path `d` string for the board cutout slot so the board lines
 * match every single piece's real interlocking shape (tabs & blanks) — never a straight grid!
 */
function buildJigsawSvgPath(
  ox: number,
  oy: number,
  w: number,
  h: number,
  edges: PieceEdgeSpec,
): string {
  const f = (n: number) => Number(n.toFixed(2));
  const tabY = h * 0.2;
  const tabX = w * 0.2;
  const neckX = w * 0.34;
  const headX = w * 0.42;
  const neckY = h * 0.34;
  const headY = h * 0.42;

  const parts: string[] = [`M ${f(ox)} ${f(oy)}`];

  // TOP
  if (edges.top === 0) {
    parts.push(`L ${f(ox + w)} ${f(oy)}`);
  } else {
    const d = -edges.top * tabY;
    parts.push(
      `L ${f(ox + neckX)} ${f(oy)}`,
      `C ${f(ox + headX)} ${f(oy)} ${f(ox + neckX)} ${f(oy + d)} ${f(ox + w * 0.5)} ${f(oy + d)}`,
      `C ${f(ox + w - neckX)} ${f(oy + d)} ${f(ox + w - headX)} ${f(oy)} ${f(ox + w - neckX)} ${f(oy)}`,
      `L ${f(ox + w)} ${f(oy)}`,
    );
  }

  // RIGHT
  if (edges.right === 0) {
    parts.push(`L ${f(ox + w)} ${f(oy + h)}`);
  } else {
    const d = edges.right * tabX;
    parts.push(
      `L ${f(ox + w)} ${f(oy + neckY)}`,
      `C ${f(ox + w)} ${f(oy + headY)} ${f(ox + w + d)} ${f(oy + neckY)} ${f(ox + w + d)} ${f(oy + h * 0.5)}`,
      `C ${f(ox + w + d)} ${f(oy + h - neckY)} ${f(ox + w)} ${f(oy + h - headY)} ${f(ox + w)} ${f(oy + h - neckY)}`,
      `L ${f(ox + w)} ${f(oy + h)}`,
    );
  }

  // BOTTOM
  if (edges.bottom === 0) {
    parts.push(`L ${f(ox)} ${f(oy + h)}`);
  } else {
    const d = edges.bottom * tabY;
    parts.push(
      `L ${f(ox + w - neckX)} ${f(oy + h)}`,
      `C ${f(ox + w - headX)} ${f(oy + h)} ${f(ox + w - neckX)} ${f(oy + h + d)} ${f(ox + w * 0.5)} ${f(oy + h + d)}`,
      `C ${f(ox + neckX)} ${f(oy + h + d)} ${f(ox + headX)} ${f(oy + h)} ${f(ox + neckX)} ${f(oy + h)}`,
      `L ${f(ox)} ${f(oy + h)}`,
    );
  }

  // LEFT
  if (edges.left === 0) {
    parts.push(`L ${f(ox)} ${f(oy)}`);
  } else {
    const d = -edges.left * tabX;
    parts.push(
      `L ${f(ox)} ${f(oy + h - neckY)}`,
      `C ${f(ox)} ${f(oy + h - headY)} ${f(ox + d)} ${f(oy + h - neckY)} ${f(ox + d)} ${f(oy + h * 0.5)}`,
      `C ${f(ox + d)} ${f(oy + neckY)} ${f(ox)} ${f(oy + headY)} ${f(ox)} ${f(oy + neckY)}`,
      `L ${f(ox)} ${f(oy)}`,
    );
  }

  parts.push('Z');
  return parts.join(' ');
}

function sliceFullImageIntoJigsaw(
  img: HTMLImageElement,
  seed: number,
  forcedGrid?: { cols: number; rows: number } | null,
): { pieces: SlicedPiece[]; geom: BoardGeometry; fullPreviewUrl: string } {
  const iw = img.naturalWidth || img.width || 800;
  const ih = img.naturalHeight || img.height || 800;
  const aspect = iw / ih;
  const { cols, rows } = forcedGrid ?? computeAutoGrid(iw, ih);

  // Full uncropped master canvas capped cleanly to 840px on the longest side
  const maxLong = 840;
  const masterW = iw >= ih ? maxLong : Math.max(320, Math.round(maxLong * aspect));
  const masterH = ih > iw ? maxLong : Math.max(320, Math.round(maxLong / aspect));

  const master = document.createElement('canvas');
  master.width = masterW;
  master.height = masterH;
  const mctx = master.getContext('2d')!;
  mctx.imageSmoothingEnabled = true;
  mctx.imageSmoothingQuality = 'high';
  mctx.drawImage(img, 0, 0, iw, ih, 0, 0, masterW, masterH);

  const fullPreviewUrl = master.toDataURL('image/jpeg', 0.88);
  const edgeGrid = buildEdgeGrid(cols, rows, seed);
  const cellW = masterW / cols;
  const cellH = masterH / rows;
  const padX = Math.round(cellW * TAB_RATIO);
  const padY = Math.round(cellH * TAB_RATIO);
  const tileW = Math.round(cellW + padX * 2);
  const tileH = Math.round(cellH + padY * 2);

  const pieces: SlicedPiece[] = [];
  const tile = document.createElement('canvas');
  tile.width = tileW;
  tile.height = tileH;
  const tctx = tile.getContext('2d')!;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const edges = edgeGrid[r][c];
      tctx.clearRect(0, 0, tileW, tileH);

      tctx.save();
      traceJigsawCanvasPath(tctx, padX, padY, cellW, cellH, edges);
      tctx.clip();
      tctx.drawImage(
        master,
        c * cellW - padX,
        r * cellH - padY,
        tileW,
        tileH,
        0,
        0,
        tileW,
        tileH,
      );
      tctx.restore();

      // Crisp dark ink cut edge + subtle warm bevel highlight
      tctx.save();
      traceJigsawCanvasPath(tctx, padX, padY, cellW, cellH, edges);
      tctx.strokeStyle = 'rgba(34, 21, 13, 0.78)';
      tctx.lineWidth = Math.max(2, Math.min(cellW, cellH) * 0.017);
      tctx.lineJoin = 'round';
      tctx.stroke();
      tctx.strokeStyle = 'rgba(255, 251, 238, 0.42)';
      tctx.lineWidth = 1.1;
      tctx.stroke();
      tctx.restore();

      pieces.push({
        id: r * cols + c,
        row: r,
        col: c,
        edges,
        dataUrl: tile.toDataURL('image/png'),
      });
    }
  }

  return {
    pieces,
    geom: { cols, rows, aspect, masterW, masterH, cellW, cellH, padX, padY },
    fullPreviewUrl,
  };
}

export function compressUploadedFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : '';
      const img = new Image();
      img.onload = () => {
        const iw = img.naturalWidth || img.width || 800;
        const ih = img.naturalHeight || img.height || 800;
        const maxSide = 960;
        const scale = Math.min(1, maxSide / Math.max(iw, ih));
        const cw = Math.max(1, Math.round(iw * scale));
        const ch = Math.max(1, Math.round(ih * scale));
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0, cw, ch);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickRandomPreset(excludeSrc?: string): JigsawPresetPhoto {
  const pool = excludeSrc
    ? JIGSAW_PRESETS.filter((p) => p.src !== excludeSrc)
    : JIGSAW_PRESETS;
  const list = pool.length > 0 ? pool : JIGSAW_PRESETS;
  return list[Math.floor(Math.random() * list.length)];
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function JigsawPuzzleGame({
  open,
  coins,
  forceNewRandom = false,
  initialCustomPhoto = null,
  onComplete,
  onClose,
}: JigsawPuzzleGameProps) {
  const [photoSrc, setPhotoSrc] = useState<string>('');
  const [photoLabel, setPhotoLabel] = useState<string>('');
  const [isCustomPhoto, setIsCustomPhoto] = useState<boolean>(false);
  const [seed, setSeed] = useState<number>(1);
  const [forcedGrid, setForcedGrid] = useState<{ cols: number; rows: number } | null>(null);
  const [sessionNonce, setSessionNonce] = useState<number>(0);

  const [pieces, setPieces] = useState<SlicedPiece[]>([]);
  const [geom, setGeom] = useState<BoardGeometry | null>(null);
  const [fullPreview, setFullPreview] = useState<string>('');
  const [trayOrder, setTrayOrder] = useState<number[]>([]);
  const [placedIds, setPlacedIds] = useState<Set<number>>(() => new Set());
  const [selectedPieceId, setSelectedPieceId] = useState<number | null>(null);
  const [wrongSlotId, setWrongSlotId] = useState<number | null>(null);
  const [justPlacedId, setJustPlacedId] = useState<number | null>(null);
  const [moves, setMoves] = useState<number>(0);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [completed, setCompleted] = useState<boolean>(false);
  const [loadingImage, setLoadingImage] = useState<boolean>(false);

  // Viewport orientation & exact board container sizing so full uncropped image always fits!
  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false,
  );
  const [stageBounds, setStageBounds] = useState<{ w: number; h: number }>({ w: 480, h: 480 });

  // Active drag state
  const [dragging, setDragging] = useState<{
    pieceId: number;
    x: number;
    y: number;
    hoverSlotId: number | null;
  } | null>(null);

  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const wrongTimerRef = useRef<number | null>(null);
  const snapTimerRef = useRef<number | null>(null);
  const completedEmittedRef = useRef<boolean>(false);
  const pendingResumeRef = useRef<SavedJigsawState | null>(null);

  // Smart pointer gesture tracking (differentiates tray scrolling vs dragging a piece!)
  const pendingPointerRef = useRef<{
    pieceId: number;
    pointerId: number;
    pointerType: string;
    startX: number;
    startY: number;
    draggingStarted: boolean;
    abortedForScroll: boolean;
  } | null>(null);

  // Keep latest state in refs for reliable auto-save on exit / timer
  const stateSnapRef = useRef({
    photoSrc: '',
    photoLabel: '',
    isCustomPhoto: false,
    seed: 1,
    cols: 4,
    rows: 4,
    placedIds: new Set<number>(),
    trayOrder: [] as number[],
    elapsedSec: 0,
    moves: 0,
    completed: false,
    hasPieces: false,
  });
  stateSnapRef.current = {
    photoSrc,
    photoLabel,
    isCustomPhoto,
    seed,
    cols: geom?.cols ?? 4,
    rows: geom?.rows ?? 4,
    placedIds,
    trayOrder,
    elapsedSec,
    moves,
    completed,
    hasPieces: pieces.length > 0,
  };

  const saveProgressNow = useCallback(() => {
    const s = stateSnapRef.current;
    if (!s.hasPieces || !s.photoSrc) return;
    if (s.completed || s.placedIds.size >= s.cols * s.rows) {
      clearSavedJigsaw();
      return;
    }
    persistSavedJigsaw({
      photoSrc: s.photoSrc,
      photoLabel: s.photoLabel,
      isCustom: s.isCustomPhoto,
      seed: s.seed,
      cols: s.cols,
      rows: s.rows,
      placedIds: Array.from(s.placedIds),
      trayOrder: s.trayOrder,
      elapsedSec: s.elapsedSec,
      moves: s.moves,
      savedAt: Date.now(),
    });
  }, []);

  // Track viewport orientation cleanly
  useEffect(() => {
    const onResize = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Measure available board workspace container dynamically
  useEffect(() => {
    if (!open) return;
    const el = stageWrapRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 40) {
        setStageBounds({ w: rect.width, h: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open, isPortrait]);

  // On open: launch custom upload if provided, else resume saved puzzle unless forceNewRandom is true
  useEffect(() => {
    if (!open) return;
    if (initialCustomPhoto?.dataUrl) {
      clearSavedJigsaw();
      pendingResumeRef.current = null;
      setPhotoSrc(initialCustomPhoto.dataUrl);
      setPhotoLabel(initialCustomPhoto.label || 'My Photo');
      setIsCustomPhoto(true);
      setSeed(Math.floor(Math.random() * 899999) + 100000);
      setForcedGrid(null);
      setSessionNonce((n) => n + 1);
      return;
    }
    const saved = !forceNewRandom ? loadSavedJigsaw() : null;
    if (saved) {
      pendingResumeRef.current = saved;
      setPhotoSrc(saved.photoSrc);
      setPhotoLabel(saved.photoLabel);
      setIsCustomPhoto(saved.isCustom);
      setSeed(saved.seed);
      setForcedGrid({ cols: saved.cols, rows: saved.rows });
      setSessionNonce((n) => n + 1);
    } else {
      pendingResumeRef.current = null;
      const picked = pickRandomPreset();
      setPhotoSrc(picked.src);
      setPhotoLabel(picked.label);
      setIsCustomPhoto(false);
      setSeed(Math.floor(Math.random() * 899999) + 100000);
      setForcedGrid(null);
      setSessionNonce((n) => n + 1);
    }
  }, [open, forceNewRandom, initialCustomPhoto]);

  useEffect(() => {
    return () => {
      if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
      if (snapTimerRef.current) window.clearTimeout(snapTimerRef.current);
    };
  }, []);

  // Slice full uncropped image into interlocking pieces whenever a new or resumed puzzle loads
  useEffect(() => {
    if (!open || !photoSrc) return;
    let cancelled = false;
    const resume = pendingResumeRef.current;
    pendingResumeRef.current = null;

    setLoadingImage(true);
    setSelectedPieceId(null);
    setDragging(null);
    setWrongSlotId(null);
    setJustPlacedId(null);
    setCompleted(false);
    completedEmittedRef.current = false;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      try {
        const sliced = sliceFullImageIntoJigsaw(img, seed, forcedGrid);
        setPieces(sliced.pieces);
        setGeom(sliced.geom);
        setFullPreview(sliced.fullPreviewUrl);

        if (resume && resume.cols === sliced.geom.cols && resume.rows === sliced.geom.rows) {
          setPlacedIds(new Set(resume.placedIds));
          const total = sliced.pieces.length;
          const validOrder =
            resume.trayOrder.length === total
              ? resume.trayOrder
              : shuffleArray(sliced.pieces.map((p) => p.id));
          setTrayOrder(validOrder);
          setElapsedSec(resume.elapsedSec);
          setMoves(resume.moves);
        } else {
          const freshOrder = shuffleArray(sliced.pieces.map((p) => p.id));
          setPlacedIds(new Set());
          setTrayOrder(freshOrder);
          setElapsedSec(0);
          setMoves(0);
          // Immediately save new session so Continue Later always works right away
          persistSavedJigsaw({
            photoSrc,
            photoLabel,
            isCustom: isCustomPhoto,
            seed,
            cols: sliced.geom.cols,
            rows: sliced.geom.rows,
            placedIds: [],
            trayOrder: freshOrder,
            elapsedSec: 0,
            moves: 0,
            savedAt: Date.now(),
          });
        }
      } finally {
        setLoadingImage(false);
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        // Fallback to another built-in photo if a saved custom photo fails
        const fallback = pickRandomPreset(photoSrc);
        setPhotoSrc(fallback.src);
        setPhotoLabel(fallback.label);
        setIsCustomPhoto(false);
        setForcedGrid(null);
        setLoadingImage(false);
      }
    };
    img.src = photoSrc;

    return () => {
      cancelled = true;
    };
  }, [open, photoSrc, photoLabel, isCustomPhoto, seed, forcedGrid, sessionNonce]);

  // Run elapsed seconds timer & periodic auto-save
  useEffect(() => {
    if (!open || completed || loadingImage || pieces.length === 0) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        if (next % 4 === 0) {
          window.setTimeout(saveProgressNow, 0);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, completed, loadingImage, pieces.length, saveProgressNow]);

  // Auto-save whenever placedIds or trayOrder changes
  useEffect(() => {
    if (!open || loadingImage || pieces.length === 0) return;
    saveProgressNow();
  }, [open, loadingImage, pieces.length, placedIds, trayOrder, saveProgressNow]);

  const totalPieces = geom ? geom.cols * geom.rows : 0;
  const rewardCoins = useMemo(
    () => Math.max(70, Math.round(totalPieces * 4.5)),
    [totalPieces],
  );

  // Compute exact board pixel dimensions inside stageBounds maintaining full natural aspect ratio
  const boardDims = useMemo(() => {
    const aspect = geom?.aspect ?? 1;
    const pad = 12;
    const availW = Math.max(140, stageBounds.w - pad);
    const availH = Math.max(140, stageBounds.h - pad);
    let w = availW;
    let h = w / aspect;
    if (h > availH) {
      h = availH;
      w = h * aspect;
    }
    return {
      width: Math.floor(w),
      height: Math.floor(h),
    };
  }, [geom?.aspect, stageBounds.h, stageBounds.w]);

  const attemptPlacePiece = useCallback(
    (pieceId: number, slotId: number) => {
      if (!geom || completed || placedIds.has(slotId)) return;
      const nextMoves = moves + 1;
      setMoves(nextMoves);

      if (pieceId === slotId) {
        sound.playHug(Math.min(5, placedIds.size + 1), false);
        setPlacedIds((prev) => {
          const next = new Set(prev);
          next.add(pieceId);
          if (next.size === geom.cols * geom.rows && !completedEmittedRef.current) {
            completedEmittedRef.current = true;
            setCompleted(true);
            clearSavedJigsaw();
            sound.playVictory();
            onComplete({
              cols: geom.cols,
              rows: geom.rows,
              totalPieces: geom.cols * geom.rows,
              photoLabel,
              elapsedSec,
              moves: nextMoves,
              coinsEarned: rewardCoins,
            });
          }
          return next;
        });
        setSelectedPieceId(null);
        setJustPlacedId(pieceId);
        if (snapTimerRef.current) window.clearTimeout(snapTimerRef.current);
        snapTimerRef.current = window.setTimeout(() => setJustPlacedId(null), 380);
      } else {
        sound.playWhoosh();
        setWrongSlotId(slotId);
        if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
        wrongTimerRef.current = window.setTimeout(() => setWrongSlotId(null), 300);
      }
    },
    [completed, elapsedSec, geom, moves, onComplete, photoLabel, placedIds, rewardCoins],
  );

  const getSlotAtClientPoint = useCallback(
    (clientX: number, clientY: number): number | null => {
      const board = boardRef.current;
      if (!board || !geom) return null;
      const rect = board.getBoundingClientRect();
      if (
        clientX < rect.left - 12 ||
        clientX > rect.right + 12 ||
        clientY < rect.top - 12 ||
        clientY > rect.bottom + 12
      ) {
        return null;
      }
      const col = Math.min(
        geom.cols - 1,
        Math.max(0, Math.floor(((clientX - rect.left) / rect.width) * geom.cols)),
      );
      const row = Math.min(
        geom.rows - 1,
        Math.max(0, Math.floor(((clientY - rect.top) / rect.height) * geom.rows)),
      );
      return row * geom.cols + col;
    },
    [geom],
  );

  // Global pointer listeners: distinguishes smooth tray scroll vs piece drag vs tap-to-select!
  useEffect(() => {
    const handleMove = (e: PointerEvent) => {
      const pending = pendingPointerRef.current;
      if (pending && pending.pointerId === e.pointerId) {
        if (pending.abortedForScroll) return;

        const dx = e.clientX - pending.startX;
        const dy = e.clientY - pending.startY;
        const dist = Math.hypot(dx, dy);

        if (!pending.draggingStarted) {
          if (dist < 7) return;
          // On touch, allow scrolling along the tray axis (horizontal in portrait, vertical in landscape)
          if (pending.pointerType === 'touch') {
            const alongScrollAxis = isPortrait
              ? Math.abs(dx) > Math.abs(dy) * 1.18
              : Math.abs(dy) > Math.abs(dx) * 1.18;
            if (alongScrollAxis) {
              pending.abortedForScroll = true;
              return;
            }
          }
          pending.draggingStarted = true;
          sound.playClick();
          setSelectedPieceId(pending.pieceId);
          setDragging({
            pieceId: pending.pieceId,
            x: e.clientX,
            y: e.clientY,
            hoverSlotId: getSlotAtClientPoint(e.clientX, e.clientY),
          });
          return;
        }

        const slot = getSlotAtClientPoint(e.clientX, e.clientY);
        setDragging({
          pieceId: pending.pieceId,
          x: e.clientX,
          y: e.clientY,
          hoverSlotId: slot,
        });
      }
    };

    const handleUp = (e: PointerEvent) => {
      const pending = pendingPointerRef.current;
      if (!pending || pending.pointerId !== e.pointerId) return;
      pendingPointerRef.current = null;

      if (pending.draggingStarted) {
        const slot = getSlotAtClientPoint(e.clientX, e.clientY);
        setDragging(null);
        if (slot !== null) {
          attemptPlacePiece(pending.pieceId, slot);
        }
      } else if (!pending.abortedForScroll) {
        // Clean tap: toggle piece selection for tap-to-place!
        sound.playClick();
        setSelectedPieceId((cur) => (cur === pending.pieceId ? null : pending.pieceId));
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [attemptPlacePiece, getSlotAtClientPoint, isPortrait]);

  const handlePiecePointerDown = (pieceId: number, e: ReactPointerEvent<HTMLButtonElement>) => {
    if (completed || placedIds.has(pieceId)) return;
    if (e.pointerType !== 'touch') {
      e.preventDefault();
    }
    pendingPointerRef.current = {
      pieceId,
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      startX: e.clientX,
      startY: e.clientY,
      draggingStarted: false,
      abortedForScroll: false,
    };
  };

  const handleNewRandomPhoto = () => {
    sound.playClick();
    clearSavedJigsaw();
    pendingResumeRef.current = null;
    const picked = pickRandomPreset(photoSrc);
    setPhotoSrc(picked.src);
    setPhotoLabel(picked.label);
    setIsCustomPhoto(false);
    setForcedGrid(null);
    setSeed(Math.floor(Math.random() * 899999) + 100000);
    setSessionNonce((n) => n + 1);
  };

  const handleUploadPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    sound.playClick();
    setLoadingImage(true);
    try {
      const dataUrl = await compressUploadedFileToDataUrl(file);
      const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 22) || 'My Photo';
      clearSavedJigsaw();
      pendingResumeRef.current = null;
      setPhotoSrc(dataUrl);
      setPhotoLabel(cleanName);
      setIsCustomPhoto(true);
      setForcedGrid(null);
      setSeed(Math.floor(Math.random() * 899999) + 100000);
      setSessionNonce((n) => n + 1);
    } catch {
      setLoadingImage(false);
    }
  };

  const handleExitAndSave = () => {
    saveProgressNow();
    sound.playClick();
    onClose();
  };

  // Precompute exact SVG cutout paths for every jigsaw slot (matches real piece shapes 1:1!)
  const slotSvgPaths = useMemo(() => {
    if (!geom || pieces.length === 0) return [];
    return pieces.map((piece) => ({
      id: piece.id,
      d: buildJigsawSvgPath(
        piece.col * geom.cellW,
        piece.row * geom.cellH,
        geom.cellW,
        geom.cellH,
        piece.edges,
      ),
    }));
  }, [geom, pieces]);

  if (!open) return null;

  const pieceById = new Map(pieces.map((p) => [p.id, p]));
  const unplacedIds = trayOrder.filter((id) => !placedIds.has(id));
  const draggedPiece = dragging ? pieceById.get(dragging.pieceId) ?? null : null;

  // Live floating drag piece matches exact board slot pixel size for intuitive shape matching!
  const dragTileW = geom ? (boardDims.width / geom.cols) * (1 + TAB_RATIO * 2) : 96;
  const dragTileH = geom ? (boardDims.height / geom.rows) * (1 + TAB_RATIO * 2) : 96;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#EFE0C3] text-[#2B1B12] select-none overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleUploadPhoto}
        className="hidden"
      />

      {/* Minimal Single-Row Top Bar (Auto-Saves on Exit · No Guide · No Hint · No Difficulty Clutter) */}
      <header className="shrink-0 h-11 sm:h-12 flex items-center justify-between gap-2 px-2.5 sm:px-4 bg-[#FAF1DF]/95 border-b-2 border-[#2B1B12]/80">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={handleExitAndSave}
            aria-label="Save and exit puzzle"
            title="Save progress & exit"
            className="h-8 w-8 sm:w-auto sm:px-2.5 rounded-xl bg-[#F0DFC0] hover:bg-[#E4CCA1] border-2 border-[#2B1B12] inline-flex items-center justify-center gap-1 text-xs font-extrabold cursor-pointer shrink-0 transition-transform active:scale-95"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Save &amp; Exit</span>
          </button>

          <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#2B1B12] tabular-nums min-w-0 truncate">
            <span>
              {placedIds.size}/{totalPieces || '—'}
            </span>
            <span className="text-[#9A7A5C]" aria-hidden="true">
              ·
            </span>
            <span className="text-[#5A3F2D]">{formatTimer(elapsedSec)}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={handleNewRandomPhoto}
            title="New random puzzle"
            aria-label="New random puzzle"
            className="h-8 w-8 sm:w-auto sm:px-2.5 rounded-xl bg-[#FFFDF8] hover:bg-[#F3E5CA] border-2 border-[#2B1B12] inline-flex items-center justify-center gap-1 text-xs font-extrabold cursor-pointer transition-transform active:scale-95"
          >
            <Shuffle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Random</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Upload your own photo"
            aria-label="Upload photo"
            className="h-8 w-8 sm:w-auto sm:px-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white border-2 border-[#2B1B12] inline-flex items-center justify-center gap-1 text-xs font-extrabold cursor-pointer transition-transform active:scale-95"
          >
            <ImagePlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Upload</span>
          </button>

          <span className="hidden xs:inline-flex sm:inline-flex items-center gap-1 text-xs font-black text-[#8B5A12] tabular-nums pl-1">
            <Coins className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
            {coins.toLocaleString()}
          </span>
        </div>
      </header>

      {/* Main Responsive Workspace:
          - Portrait (mobile portrait): Board on top + Single-row horizontal tray pinned at bottom
          - Landscape / Desktop: Board centered + Slim 1-column vertical tray on the right */}
      <main
        className={`flex-1 min-h-0 flex overflow-hidden ${
          isPortrait ? 'flex-col' : 'flex-row'
        }`}
      >
        {/* PUZZLE BOARD STAGE */}
        <section
          ref={stageWrapRef}
          className="flex-1 min-w-0 min-h-0 flex items-center justify-center p-2 sm:p-4 overflow-hidden"
        >
          <div
            ref={boardRef}
            style={{ width: boardDims.width, height: boardDims.height }}
            className="relative rounded-xl bg-[#2A1B12] border-[3px] border-[#2B1B12] shadow-[0_8px_24px_rgba(43,27,18,0.28)] overflow-visible shrink-0"
          >
            {/* Completely Blank Puzzle Mat (NO ghost image!) + Exact Interlocking Jigsaw Cutout SVG */}
            <div className="absolute inset-0 rounded-[9px] overflow-hidden bg-[#271810]">
              {/* Only reveal crisp completed photo once all pieces snap in */}
              {completed && fullPreview && (
                <img
                  src={fullPreview}
                  alt={photoLabel}
                  draggable={false}
                  className="w-full h-full object-fill pointer-events-none select-none"
                />
              )}

              {/* True Interlocking Piece-Shape Cutout Lines (SVG matching each piece's exact tabs/blanks!) */}
              {!completed && geom && slotSvgPaths.length > 0 && (
                <svg
                  viewBox={`0 0 ${geom.masterW} ${geom.masterH}`}
                  preserveAspectRatio="none"
                  className="w-full h-full block"
                >
                  {slotSvgPaths.map((slot) => {
                    const isPlaced = placedIds.has(slot.id);
                    const isHover = dragging?.hoverSlotId === slot.id && !isPlaced;
                    const isWrong = wrongSlotId === slot.id;
                    return (
                      <path
                        key={slot.id}
                        d={slot.d}
                        onClick={() => {
                          if (selectedPieceId !== null && !isPlaced) {
                            attemptPlacePiece(selectedPieceId, slot.id);
                          }
                        }}
                        fill={
                          isWrong
                            ? 'rgba(239, 68, 68, 0.36)'
                            : isHover
                              ? 'rgba(52, 211, 153, 0.28)'
                              : 'rgba(255, 244, 222, 0.03)'
                        }
                        stroke={
                          isWrong
                            ? 'rgba(248, 113, 113, 0.92)'
                            : isHover
                              ? 'rgba(52, 211, 153, 0.95)'
                              : 'rgba(243, 224, 189, 0.26)'
                        }
                        strokeWidth={isHover || isWrong ? 3.2 : 1.75}
                        strokeLinejoin="round"
                        className={
                          isPlaced
                            ? 'pointer-events-none'
                            : selectedPieceId !== null
                              ? 'cursor-pointer transition-colors duration-150 hover:fill-[rgba(253,224,71,0.18)]'
                              : 'cursor-default'
                        }
                      />
                    );
                  })}
                </svg>
              )}
            </div>

            {/* Placed Interlocking Jigsaw Pieces Layer */}
            {!completed &&
              geom &&
              pieces
                .filter((p) => placedIds.has(p.id))
                .map((piece) => {
                  const cellWPct = 100 / geom.cols;
                  const cellHPct = 100 / geom.rows;
                  const padXPct = cellWPct * TAB_RATIO;
                  const padYPct = cellHPct * TAB_RATIO;
                  const widthPct = cellWPct + padXPct * 2;
                  const heightPct = cellHPct + padYPct * 2;
                  const leftPct = piece.col * cellWPct - padXPct;
                  const topPct = piece.row * cellHPct - padYPct;
                  const justSnapped = justPlacedId === piece.id;
                  return (
                    <img
                      key={`placed-${piece.id}`}
                      src={piece.dataUrl}
                      alt=""
                      draggable={false}
                      className={`pointer-events-none absolute select-none transition-transform duration-150 ${
                        justSnapped
                          ? 'scale-[1.04] z-20 drop-shadow-[0_0_10px_rgba(250,204,21,0.9)]'
                          : 'scale-100 z-10'
                      }`}
                      style={{
                        left: `${leftPct}%`,
                        top: `${topPct}%`,
                        width: `${widthPct}%`,
                        height: `${heightPct}%`,
                      }}
                    />
                  );
                })}

            {/* Loading Overlay */}
            {loadingImage && (
              <div className="absolute inset-0 z-30 rounded-[9px] bg-[#24160E]/80 flex flex-col items-center justify-center gap-2 text-[#FFF9EE]">
                <Sparkles className="w-6 h-6 animate-spin text-[#FDE047]" />
                <span className="font-display text-xs sm:text-sm font-bold">
                  Cutting puzzle...
                </span>
              </div>
            )}

            {/* Minimal Victory Overlay */}
            {completed && (
              <div className="absolute inset-0 z-30 rounded-[9px] bg-gradient-to-t from-[#22150D]/90 via-[#22150D]/30 to-transparent flex flex-col items-center justify-end p-3 text-center animate-pop-in">
                <div className="w-full max-w-[260px] rounded-2xl bg-[#FFF9EE] border-[2.5px] border-[#2B1B12] shadow-[0_5px_0_#2B1B12] p-3 space-y-2">
                  <div className="flex items-center justify-center gap-1.5 text-[#D97706]">
                    <Trophy className="w-4 h-4" />
                    <span className="font-display text-base font-black text-[#2B1B12]">
                      Puzzle Solved!
                    </span>
                  </div>
                  <p className="text-[11px] font-extrabold text-[#5A3F2D] tabular-nums">
                    {formatTimer(elapsedSec)} · {moves} moves ·{' '}
                    <span className="text-[#059669]">+{rewardCoins} coins</span>
                  </p>
                  <button
                    type="button"
                    onClick={handleNewRandomPhoto}
                    className="w-full h-9 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] font-display text-xs font-bold cursor-pointer ui-btn"
                  >
                    Next Random Photo
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* PIECE TRAY:
            - Mobile Portrait: Single-row horizontal scroll strip pinned at the bottom
            - Landscape / Desktop: Slim 1-column vertical scroll tray on the right */}
        <aside
          aria-label="Puzzle pieces tray"
          className={
            isPortrait
              ? 'shrink-0 h-[96px] w-full bg-[#FAF1DF]/95 border-t-2 border-[#2B1B12]/80 px-2 pb-[max(0.35rem,env(safe-area-inset-bottom))] pt-1.5 flex items-center'
              : 'shrink-0 w-[94px] sm:w-[114px] h-full bg-[#FAF1DF]/95 border-l-2 border-[#2B1B12]/80 py-2 px-1.5 pr-[max(0.4rem,env(safe-area-inset-right))] flex flex-col'
          }
        >
          <div
            onContextMenu={(e) => e.preventDefault()}
            className={`${
              isPortrait
                ? 'w-full h-full flex flex-row items-center gap-2 overflow-x-auto overflow-y-hidden [scrollbar-width:none] px-1'
                : 'w-full flex-1 min-h-0 flex flex-col items-center gap-2 overflow-y-auto overflow-x-hidden [scrollbar-width:none] py-0.5'
            } ${dragging ? 'touch-none' : ''}`}
          >
            {unplacedIds.map((id) => {
              const piece = pieceById.get(id);
              if (!piece) return null;
              const isSelected = selectedPieceId === id;
              const isDraggingThis = dragging?.pieceId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onContextMenu={(e) => e.preventDefault()}
                  onPointerDown={(e) => handlePiecePointerDown(id, e)}
                  aria-label={`Puzzle piece ${id + 1}`}
                  className={`relative shrink-0 rounded-xl p-1 flex items-center justify-center cursor-grab active:cursor-grabbing select-none transition-transform duration-150 ${
                    isPortrait ? 'w-[74px] h-[74px]' : 'w-[76px] h-[76px] sm:w-[92px] sm:h-[92px]'
                  } ${
                    isDraggingThis
                      ? 'opacity-25 scale-90'
                      : isSelected
                        ? 'bg-[#CCFBF1]/80 ring-2 ring-[#0D9488] scale-105'
                        : 'bg-transparent hover:bg-[#EFE0C3]/70'
                  }`}
                >
                  <img
                    src={piece.dataUrl}
                    alt=""
                    draggable={false}
                    className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_2px_4px_rgba(43,27,18,0.34)]"
                  />
                </button>
              );
            })}

            {unplacedIds.length === 0 && !loadingImage && (
              <div className="w-full py-2 text-center text-[11px] font-extrabold text-[#059669]">
                Done!
              </div>
            )}
          </div>
        </aside>
      </main>

      {/* Floating Dragged Piece Under Pointer (Sized 1:1 to Live Board Slot!) */}
      {dragging && draggedPiece && (
        <img
          src={draggedPiece.dataUrl}
          alt=""
          draggable={false}
          className="fixed z-[70] pointer-events-none select-none drop-shadow-[0_10px_18px_rgba(43,27,18,0.5)]"
          style={{
            left: dragging.x,
            top: dragging.y,
            width: Math.max(54, Math.min(180, dragTileW)),
            height: Math.max(54, Math.min(180, dragTileH)),
            transform: 'translate(-50%, -50%) scale(1.03)',
          }}
        />
      )}
    </div>
  );
}
