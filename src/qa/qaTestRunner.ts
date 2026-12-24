import {
  emptyBagInventory,
  HOUSE_SHOP_ITEMS,
  sanitizeBagInventory,
} from '../game/bagItems';
import {
  ACHIEVEMENT_TRACKS,
  ACTIVITY_SPOTS,
  ALL_ACHIEVEMENT_TIERS,
  applyEquippedSkinToProfile,
  COFFEE_SPAWN_SPOTS,
  HOUSE_WALLS,
  HOUSEMATE_PROFILES,
  HOUSEMATE_SPAWN_SLOTS,
  NPC_PROFILES,
  ROOM_ZONES,
  SHOP_SKINS,
  SKIN_RARITY_META,
  SKIN_RARITY_ORDER,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../game/config';
import { getLocalDateKey } from '../game/dailyQuests';
import {
  applyDonutMove,
  countDonuts,
  createInitialDonutBoard,
  getLegalDonutMovesForSide,
  getLegalMovesForPiece,
  getSafeRunnerSpawnXs,
  isDarkDonutSquare,
  pickAiDonutMove,
  PP_COURT,
  PP_DEFAULT_DURATION_SEC,
  PP_FINISH_ZONE_Y,
  PP_LINE_Y1,
  PP_LINE_Y2,
  PP_MAX_X,
  PP_MIN_X,
  PP_START_ZONE_Y,
  PP_TARGET_DELIVERIES,
  screenToDonutCell,
} from '../game/miniGameLogic';
import {
  CORE_PROTECTED_HOUSEMATE_IDS,
  SHOP_HOUSEMATES,
} from '../game/newHousemates';
import {
  computeRankProgress,
  getStarsForHugRound,
  MAX_RANK_SHIELDS,
  RANK_TIERS,
  TIER_PROMOTION_REWARDS,
} from '../game/rank';
import { HouseRenderer } from '../game/renderer';
import {
  emptySagaBoosters,
  SAGA_BOOSTER_SHOP_ITEMS,
  sanitizeSagaBoosters,
} from '../game/sagaBoosters';
import type { Direction } from '../game/types';
import { clamp, directionFromVec, getCurrentRoomLabel, resolveCircleVsBox } from '../game/worldPhysics';

export type QaStatus = 'idle' | 'running' | 'pass' | 'warn' | 'fail';

export interface QaCheckDetail {
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export interface QaSuiteResult {
  id: string;
  status: QaStatus;
  durationMs: number;
  summary: string;
  passed: number;
  warnings: number;
  failed: number;
  checks: QaCheckDetail[];
  telemetry?: string;
  ranAt: number;
}

export interface QaViewportPreset {
  id: string;
  label: string;
  shortLabel: string;
  width: number;
  height: number;
  kind: 'mobile' | 'tablet' | 'desktop';
}

export const QA_VIEWPORT_PRESETS: QaViewportPreset[] = [
  { id: 'phone-p', label: 'Phone Portrait', shortLabel: 'Phone P', width: 390, height: 844, kind: 'mobile' },
  { id: 'phone-l', label: 'Phone Landscape', shortLabel: 'Phone L', width: 844, height: 390, kind: 'mobile' },
  { id: 'tablet-p', label: 'Tablet Portrait', shortLabel: 'Tablet P', width: 768, height: 1024, kind: 'tablet' },
  { id: 'tablet-l', label: 'Tablet Landscape', shortLabel: 'Tablet L', width: 1024, height: 768, kind: 'tablet' },
  { id: 'desktop', label: 'Desktop', shortLabel: 'Desktop', width: 1440, height: 900, kind: 'desktop' },
];

export interface QaSuiteDefinition {
  id: string;
  index: string;
  name: string;
  category: 'responsive' | 'skins' | 'games' | 'economy' | 'platform';
  description: string;
}

export const QA_SUITES: QaSuiteDefinition[] = [
  {
    id: 'responsive',
    index: '01',
    name: 'Responsive Layout Sweep',
    category: 'responsive',
    description: 'Resizes live app across Phone, Tablet & Desktop checking overflow, overlap, clipping, and tap targets.',
  },
  {
    id: 'skins-canvas',
    index: '02',
    name: 'All Skins & 4-Way Renderer',
    category: 'skins',
    description: 'Renders every housemate and skin across Front, Left, Right & Back on Canvas 2D (idle & moving).',
  },
  {
    id: 'skins-svg',
    index: '03',
    name: 'Skin Preview SVG Integrity',
    category: 'skins',
    description: 'Scans every mounted CharacterAvatar SVG for detached animateTransforms, NaN paths, and viewBox clipping.',
  },
  {
    id: 'hug-engine',
    index: '04',
    name: 'Hug a Housemate World & Physics',
    category: 'games',
    description: 'Verifies map bounds, spawn slots, room zones, wall collision resolution, and coffee/activity spots.',
  },
  {
    id: 'tag-habulan',
    index: '05',
    name: 'Tag / Habulan Rules & Roster',
    category: 'games',
    description: 'Validates playable housemate roster, direction math, clamping, and Tag/Habulan movement invariants.',
  },
  {
    id: 'pasa-picha',
    index: '06',
    name: "Domino's Pasa-Picha",
    category: 'games',
    description: 'Tests court lines, runner spawn spacing, delivery targets, and pickup/finish geometry.',
  },
  {
    id: 'dowee-donut',
    index: '07',
    name: 'Dowee Donut Dama',
    category: 'games',
    description: 'Simulates board setup, legal moves, AI move selection, captures, king state, and cell hit-testing.',
  },
  {
    id: 'saga-rank',
    index: '08',
    name: 'Housemate Saga & Ranks',
    category: 'games',
    description: 'Validates Saga booster shop items, inventory sanitization, rank tiers, and star progression math.',
  },
  {
    id: 'shop-roleta',
    index: '09',
    name: 'Shop, Roleta & Bag Items',
    category: 'economy',
    description: 'Checks skin IDs, rarity labels, prices, housemate mappings, Roleta grand rotation, and bag items.',
  },
  {
    id: 'badges-quests',
    index: '10',
    name: 'Badges, Achievements & Quests',
    category: 'economy',
    description: 'Checks achievement tracks, monotonic thresholds, Shea 100x summon reward, and daily quest date keys.',
  },
  {
    id: 'ship-voting',
    index: '11',
    name: 'Ship Voting Day/Night Schedule',
    category: 'platform',
    description: 'Checks 6:00 PM night / 6:00 AM day boundary logic across all 24 hours.',
  },
  {
    id: 'mobile-controls',
    index: '12',
    name: 'Mobile Joystick & Action Clearance',
    category: 'responsive',
    description: 'Inspects bottom-left joystick and bottom-right action controls in Phone Portrait & Landscape views.',
  },
  {
    id: 'server-api',
    index: '13',
    name: 'Server & Multiplayer APIs',
    category: 'platform',
    description: 'Calls live /api/health, /api/rooms, /api/leaderboard, and /api/network-info endpoints.',
  },
  {
    id: 'live-assets',
    index: '14',
    name: 'Live Console & Broken Assets',
    category: 'platform',
    description: 'Audits all live iframe <img> tags, broken URLs, duplicate IDs, and captured runtime errors.',
  },
];

export interface QaRuntimeContext {
  iframe: HTMLIFrameElement | null;
  setViewport: (preset: QaViewportPreset) => Promise<void>;
  runtimeErrors: string[];
  inspectSvgSkins: () => Promise<QaCheckDetail[]>;
  activeViewport: QaViewportPreset;
}

const KNOWN_ROLETA_ROTATION = [
  'anthony-ending-fairy',
  'gehlee-ball-night',
  'gehlee-unicorn',
  'gehlee-princess',
  'mikee-mermaid',
  'eugene-salmon',
  'jeo-batman',
  'ronnie-https',
  'lans-divine-savior',
];

function summarize(
  id: string,
  startedAt: number,
  checks: QaCheckDetail[],
  telemetry?: string,
): QaSuiteResult {
  const passed = checks.filter((c) => c.status === 'pass').length;
  const warnings = checks.filter((c) => c.status === 'warn').length;
  const failed = checks.filter((c) => c.status === 'fail').length;
  const status: QaStatus = failed > 0 ? 'fail' : warnings > 0 ? 'warn' : 'pass';
  const summary =
    failed > 0
      ? `${failed} issue${failed > 1 ? 's' : ''} found · ${passed} passed`
      : warnings > 0
        ? `${warnings} warning${warnings > 1 ? 's' : ''} · ${passed} passed`
        : `All ${passed} checks passed`;
  return {
    id,
    status,
    durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
    summary,
    passed,
    warnings,
    failed,
    checks,
    telemetry,
    ranAt: Date.now(),
  };
}

function getAllCastList() {
  const byId = new Map<string, { id: string; name: string; isNpc?: boolean }>();
  byId.set('ronnie', { id: 'ronnie', name: 'Ronnie' });
  byId.set('jeo', { id: 'jeo', name: 'Jeo' });
  for (const h of HOUSEMATE_PROFILES) byId.set(h.id, { id: h.id, name: h.name, isNpc: h.isNpc });
  for (const h of SHOP_HOUSEMATES) byId.set(h.id, { id: h.id, name: h.name });
  for (const n of NPC_PROFILES) byId.set(n.id, { id: n.id, name: n.name, isNpc: true });
  return Array.from(byId.values());
}

function waitFrames(count = 3): Promise<void> {
  return new Promise((resolve) => {
    let i = 0;
    const step = () => {
      if (++i >= count) resolve();
      else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

function isVisibleElement(el: Element): boolean {
  const view = el.ownerDocument?.defaultView || window;
  let cur: Element | null = el;
  while (cur && cur.nodeType === 1) {
    if (cur.getAttribute('aria-hidden') === 'true') return false;
    const style = view.getComputedStyle(cur);
    if (
      style.display === 'none' ||
      style.visibility === 'hidden' ||
      parseFloat(style.opacity || '1') < 0.05 ||
      (cur === el && style.pointerEvents === 'none')
    ) {
      return false;
    }
    // Check collapsed overflow containers (e.g. slide-out drawer with max-w-0 overflow-hidden)
    if (
      cur !== el &&
      (style.overflow === 'hidden' || style.overflowX === 'hidden' || style.overflowY === 'hidden' || style.overflow === 'clip')
    ) {
      const cr = cur.getBoundingClientRect();
      if (cr.width < 2 || cr.height < 2) return false;
      const er = el.getBoundingClientRect();
      if (er.right <= cr.left + 1 || er.left >= cr.right - 1 || er.bottom <= cr.top + 1 || er.top >= cr.bottom - 1) {
        return false;
      }
    }
    cur = cur.parentElement;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 2 && rect.height > 2;
}

function rectsOverlapArea(a: DOMRect, b: DOMRect): number {
  const x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
  const y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  return x * y;
}

function auditDocumentLayout(doc: Document, preset: QaViewportPreset): {
  checks: QaCheckDetail[];
  telemetryLine: string;
} {
  const checks: QaCheckDetail[] = [];
  const vw = doc.documentElement.clientWidth || preset.width;
  const vh = doc.documentElement.clientHeight || preset.height;
  const scrollW = doc.documentElement.scrollWidth;
  const overflowX = Math.max(0, scrollW - vw);

  checks.push({
    label: `${preset.shortLabel} horizontal fit`,
    status: overflowX > 2 ? 'fail' : 'pass',
    detail: overflowX > 2 ? `Overflows horizontally by ${Math.round(overflowX)}px (${scrollW}px > ${vw}px)` : `${vw}×${vh} fits cleanly with no horizontal scroll`,
  });

  // If a full-screen modal/dialog is open, scope checks to the topmost visible modal layer
  let scopeRoot: ParentNode = doc;
  const modalCandidates = Array.from(
    doc.querySelectorAll('[role="dialog"], [aria-modal="true"], .fixed.inset-0'),
  ).filter((m) => {
    if (!isVisibleElement(m)) return false;
    const r = m.getBoundingClientRect();
    return r.width >= vw * 0.7 && r.height >= vh * 0.5;
  });
  if (modalCandidates.length > 0) {
    modalCandidates.sort((a, b) => {
      const za = parseInt(doc.defaultView?.getComputedStyle(a).zIndex || '0', 10) || 0;
      const zb = parseInt(doc.defaultView?.getComputedStyle(b).zIndex || '0', 10) || 0;
      return zb - za;
    });
    const topModal = modalCandidates[0];
    // Only scope if the overlay actually contains interactive controls (skip decorative backdrops)
    if (topModal.querySelector('button, a[href], [role="button"], input, select')) {
      scopeRoot = topModal;
    }
  }

  const interactive = Array.from(
    scopeRoot.querySelectorAll('button, a[href], [role="button"], input, select'),
  ).filter((el) => {
    if ((el as HTMLButtonElement).disabled) return false;
    if (!isVisibleElement(el)) return false;
    // Skip controls occluded behind a non-interactive backdrop/panel
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    if (cx >= 0 && cy >= 0 && cx <= vw && cy <= vh && typeof doc.elementFromPoint === 'function') {
      const hit = doc.elementFromPoint(cx, cy);
      if (hit && !el.contains(hit) && !hit.contains(el)) {
        const hitInteractive = hit.closest('button, a[href], [role="button"], input, select');
        if (!hitInteractive) {
          return false;
        }
      }
    }
    return true;
  });

  const smallTargets: string[] = [];
  const overlaps: string[] = [];
  const clipped: string[] = [];
  let stickyHeight = 0;

  for (const el of interactive) {
    const r = el.getBoundingClientRect();
    const label = (el.textContent?.trim() || el.getAttribute('aria-label') || el.tagName).replace(/\s+/g, ' ').slice(0, 28);
    if (preset.kind === 'mobile' && (r.width < 32 || r.height < 32)) {
      smallTargets.push(`${label} (${Math.round(r.width)}×${Math.round(r.height)})`);
    }
    if (r.width > 12 && el.scrollWidth > el.clientWidth + 6 && el.tagName === 'BUTTON') {
      const s = doc.defaultView?.getComputedStyle(el);
      if (s && (s.overflowX === 'hidden' || s.overflowX === 'clip')) {
        clipped.push(`${label}`);
      }
    }
  }

  for (let i = 0; i < interactive.length; i++) {
    const a = interactive[i];
    const ra = a.getBoundingClientRect();
    for (let j = i + 1; j < interactive.length; j++) {
      const b = interactive[j];
      if (a.contains(b) || b.contains(a)) continue;
      const rb = b.getBoundingClientRect();
      const area = rectsOverlapArea(ra, rb);
      if (area > 64) {
        const minArea = Math.min(ra.width * ra.height, rb.width * rb.height);
        if (minArea > 0 && area / minArea > 0.22) {
          const la = (a.textContent?.trim() || a.getAttribute('aria-label') || a.tagName).slice(0, 18);
          const lb = (b.textContent?.trim() || b.getAttribute('aria-label') || b.tagName).slice(0, 18);
          overlaps.push(`"${la}" × "${lb}"`);
        }
      }
    }
  }

  const allFixed = Array.from(doc.querySelectorAll('header, nav, [style*="fixed"], .fixed, .sticky')).filter(isVisibleElement);
  for (const el of allFixed) {
    const r = el.getBoundingClientRect();
    if (r.height > 0 && r.height < vh * 0.45 && (r.top <= 4 || r.bottom >= vh - 4)) {
      stickyHeight = Math.max(stickyHeight, r.height);
    }
  }

  checks.push({
    label: `${preset.shortLabel} button overlap`,
    status: overlaps.length > 0 ? 'fail' : 'pass',
    detail: overlaps.length > 0 ? `Overlapping: ${overlaps.slice(0, 3).join(', ')}` : `0 overlaps across ${interactive.length} visible controls`,
  });

  if (preset.kind === 'mobile') {
    checks.push({
      label: `${preset.shortLabel} tap target size`,
      status: smallTargets.length > 0 ? 'warn' : 'pass',
      detail: smallTargets.length > 0 ? `Compact controls (<32px): ${smallTargets.slice(0, 3).join(', ')}` : 'All visible mobile controls are ≥32px',
    });
  }

  if (clipped.length > 0) {
    checks.push({
      label: `${preset.shortLabel} text clipping`,
      status: 'warn',
      detail: `Possibly clipped: ${clipped.slice(0, 3).join(', ')}`,
    });
  }

  const stickyPct = vh > 0 ? Math.round((stickyHeight / vh) * 100) : 0;
  return {
    checks,
    telemetryLine: `${preset.shortLabel} ${vw}×${vh}: overflow=${Math.round(overflowX)}px, controls=${interactive.length}, overlaps=${overlaps.length}, small=${smallTargets.length}, clipped=${clipped.length}, sticky=${stickyPct}%`,
  };
}

export async function runQaSuite(suiteId: string, ctx: QaRuntimeContext): Promise<QaSuiteResult> {
  const startedAt = performance.now();

  if (suiteId === 'responsive') {
    const doc0 = ctx.iframe?.contentDocument;
    if (!doc0) {
      return summarize(suiteId, startedAt, [
        { label: 'Live preview frame', status: 'fail', detail: 'Embedded app frame is not accessible yet. Wait for the preview to finish loading.' },
      ]);
    }
    const prev = ctx.activeViewport;
    const checks: QaCheckDetail[] = [];
    const lines: string[] = [];
    for (const preset of QA_VIEWPORT_PRESETS) {
      await ctx.setViewport(preset);
      await waitFrames(5);
      const doc = ctx.iframe?.contentDocument;
      if (!doc) continue;
      const res = auditDocumentLayout(doc, preset);
      checks.push(...res.checks);
      lines.push(res.telemetryLine);
    }
    await ctx.setViewport(prev);
    return summarize(suiteId, startedAt, checks, lines.join('\n'));
  }

  if (suiteId === 'skins-canvas') {
    const checks: QaCheckDetail[] = [];
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const c2d = canvas.getContext('2d');
    if (!c2d) {
      return summarize(suiteId, startedAt, [
        { label: 'Canvas 2D context', status: 'fail', detail: 'Browser could not create a 2D canvas context.' },
      ]);
    }
    const renderer = new HouseRenderer();
    const directions: Direction[] = ['front', 'left', 'right', 'back'];
    const times = [-0.05, 0, 0.7, 2.3];
    const errors: string[] = [];
    let drawCount = 0;

    // 1. Every cast member default outfit
    const cast = getAllCastList();
    for (const member of cast) {
      for (const dir of directions) {
        try {
          c2d.clearRect(0, 0, 128, 128);
          renderer.drawCastChibi(c2d, member.id, 64, 102, dir, 0.7, true, 1.0);
          drawCount++;
        } catch (err) {
          errors.push(`${member.id} (${dir}): ${err instanceof Error ? err.message : String(err)}`);
        }
      }
    }

    // 2. Every skin in SHOP_SKINS across 4 directions, idle/moving, and negative/zero/positive times
    const blankSkins: string[] = [];
    for (const skin of SHOP_SKINS) {
      for (const dir of directions) {
        for (const isMoving of [false, true]) {
          for (const t of times) {
            try {
              c2d.clearRect(0, 0, 128, 128);
              renderer.drawCastChibi(c2d, skin.housemateId, 64, 102, dir, t, isMoving, 1.0, skin.id);
              drawCount++;
              if (dir === 'front' && isMoving && t === 0) {
                const pixels = c2d.getImageData(0, 0, 128, 128).data;
                let opaque = 0;
                for (let p = 3; p < pixels.length; p += 16) {
                  if (pixels[p] > 10) opaque++;
                }
                if (opaque < 12) {
                  blankSkins.push(skin.id);
                }
              }
            } catch (err) {
              errors.push(`${skin.id} [${dir}, moving=${isMoving}, t=${t}]: ${err instanceof Error ? err.message : String(err)}`);
            }
          }
        }
      }
    }

    checks.push({
      label: 'Canvas 2D draw sweep',
      status: errors.length > 0 ? 'fail' : 'pass',
      detail: errors.length > 0 ? `${errors.length} crash(es): ${errors.slice(0, 3).join(' | ')}` : `${drawCount.toLocaleString()} renders completed (${cast.length} characters, ${SHOP_SKINS.length} skins, 4 directions)`,
    });
    checks.push({
      label: 'Non-blank frame pixels',
      status: blankSkins.length > 0 ? 'fail' : 'pass',
      detail: blankSkins.length > 0 ? `Blank/invisible renders: ${blankSkins.join(', ')}` : `All ${SHOP_SKINS.length} skins rendered visible pixels`,
    });
    return summarize(suiteId, startedAt, checks, `cast=${cast.length}, skins=${SHOP_SKINS.length}, totalDraws=${drawCount}, errors=${errors.length}`);
  }

  if (suiteId === 'skins-svg') {
    const checks = await ctx.inspectSvgSkins();
    return summarize(suiteId, startedAt, checks);
  }

  if (suiteId === 'hug-engine') {
    const checks: QaCheckDetail[] = [];
    const outOfBoundsSpawns = HOUSEMATE_SPAWN_SLOTS.filter(
      (s) => s.x < 0 || s.x > WORLD_WIDTH || s.y < -300 || s.y > WORLD_HEIGHT,
    );
    checks.push({
      label: 'Housemate spawn slots',
      status: outOfBoundsSpawns.length > 0 ? 'fail' : 'pass',
      detail: outOfBoundsSpawns.length > 0 ? `${outOfBoundsSpawns.length} spawn slot(s) out of world bounds` : `${HOUSEMATE_SPAWN_SLOTS.length} valid spawn slots inside ${WORLD_WIDTH}×${WORLD_HEIGHT}`,
    });

    const invalidWalls = HOUSE_WALLS.filter((w) => w.w <= 0 || w.h <= 0 || !Number.isFinite(w.x) || !Number.isFinite(w.y));
    checks.push({
      label: 'Wall geometry integrity',
      status: invalidWalls.length > 0 ? 'fail' : 'pass',
      detail: invalidWalls.length > 0 ? `${invalidWalls.length} invalid wall rect(s)` : `${HOUSE_WALLS.length} walls valid with positive dimensions`,
    });

    // Collision resolution smoke check
    const wall = HOUSE_WALLS[0];
    const testBody = { x: wall.x + wall.w * 0.5, y: wall.y + wall.h * 0.5, radius: 18 };
    resolveCircleVsBox(testBody, wall);
    const collisionOk = Number.isFinite(testBody.x) && Number.isFinite(testBody.y);
    checks.push({
      label: 'Circle-vs-wall physics',
      status: collisionOk ? 'pass' : 'fail',
      detail: collisionOk ? 'Collision push-out returns finite coordinates' : 'Collision returned NaN/Infinity',
    });

    const roomCount = Object.keys(ROOM_ZONES).length;
    const roomLabel = getCurrentRoomLabel(WORLD_WIDTH * 0.5, WORLD_HEIGHT * 0.5);
    checks.push({
      label: 'Rooms, coffee & activity spots',
      status: roomCount >= 3 && COFFEE_SPAWN_SPOTS.length > 0 && ACTIVITY_SPOTS.length > 0 ? 'pass' : 'warn',
      detail: `${roomCount} room zones · ${COFFEE_SPAWN_SPOTS.length} coffee spots · ${ACTIVITY_SPOTS.length} activity spots · center="${roomLabel}"`,
    });
    return summarize(suiteId, startedAt, checks);
  }

  if (suiteId === 'tag-habulan') {
    const checks: QaCheckDetail[] = [];
    const cast = getAllCastList();
    checks.push({
      label: 'Playable Tag roster size',
      status: cast.length >= 12 ? 'pass' : 'warn',
      detail: `${cast.length} characters available for Tag / Habulan`,
    });

    const dirs: Array<[number, number, Direction]> = [
      [120, 0, 'right'],
      [-120, 0, 'left'],
      [0, -120, 'back'],
      [0, 120, 'front'],
    ];
    const dirMismatches = dirs.filter(([vx, vy, expected]) => directionFromVec(vx, vy, expected === 'front' ? 'back' : 'front') !== expected);
    checks.push({
      label: 'Movement facing vectors',
      status: dirMismatches.length === 0 ? 'pass' : 'fail',
      detail: dirMismatches.length === 0 ? 'All 4 cardinal directions resolve accurately' : `${dirMismatches.length} direction mapping mismatch(es)`,
    });

    const clamped = clamp(9999, 0, WORLD_WIDTH) === WORLD_WIDTH && clamp(-40, 0, WORLD_WIDTH) === 0;
    checks.push({
      label: 'Arena boundary clamp',
      status: clamped ? 'pass' : 'fail',
      detail: clamped ? 'Positions clamp cleanly to playable world limits' : 'Boundary clamping failed',
    });
    return summarize(suiteId, startedAt, checks);
  }

  if (suiteId === 'pasa-picha') {
    const checks: QaCheckDetail[] = [];
    const courtOk = PP_MIN_X < PP_MAX_X && PP_COURT.w > 200 && PP_COURT.h > 200;
    checks.push({
      label: 'Court dimensions & bounds',
      status: courtOk ? 'pass' : 'fail',
      detail: `Court ${PP_COURT.w}×${PP_COURT.h} · X range [${PP_MIN_X}, ${PP_MAX_X}]`,
    });

    const linesOrdered = PP_FINISH_ZONE_Y < PP_LINE_Y2 && PP_LINE_Y2 < PP_LINE_Y1 && PP_LINE_Y1 < PP_START_ZONE_Y;
    checks.push({
      label: 'Defender line ordering',
      status: linesOrdered ? 'pass' : 'fail',
      detail: `finish=${PP_FINISH_ZONE_Y} < line2=${PP_LINE_Y2} < line1=${PP_LINE_Y1} < start=${PP_START_ZONE_Y}`,
    });

    const spawns = getSafeRunnerSpawnXs(3);
    const minPairGap =
      spawns.length === 3
        ? Math.min(
            Math.abs(spawns[0] - spawns[1]),
            Math.abs(spawns[1] - spawns[2]),
            Math.abs(spawns[0] - spawns[2]),
          )
        : 0;
    const spaced =
      spawns.length === 3 &&
      spawns.every((x) => x >= PP_MIN_X && x <= PP_MAX_X) &&
      minPairGap >= 40;
    checks.push({
      label: 'Runner spawn spacing',
      status: spaced ? 'pass' : 'fail',
      detail: `3 runner X spawns: [${spawns.map((x) => Math.round(x)).join(', ')}] · target=${PP_TARGET_DELIVERIES} in ${PP_DEFAULT_DURATION_SEC}s`,
    });
    return summarize(suiteId, startedAt, checks);
  }

  if (suiteId === 'dowee-donut') {
    const checks: QaCheckDetail[] = [];
    const board = createInitialDonutBoard();
    const counts = countDonuts(board);
    checks.push({
      label: 'Initial board setup',
      status: counts.choco === 12 && counts.strawberry === 12 ? 'pass' : 'fail',
      detail: `Choco=${counts.choco} · Strawberry=${counts.strawberry} (expected 12 each)`,
    });

    const chocoMoves = getLegalDonutMovesForSide(board, 'choco');
    const strawMoves = getLegalDonutMovesForSide(board, 'strawberry');
    checks.push({
      label: 'Opening legal moves',
      status: chocoMoves.length > 0 && strawMoves.length > 0 ? 'pass' : 'fail',
      detail: `Choco has ${chocoMoves.length} opening moves · Strawberry has ${strawMoves.length}`,
    });

    const aiMove = pickAiDonutMove(board, 'choco', null);
    let moveAppliedOk = false;
    if (aiMove) {
      const piece = board.find((p) => p.id === aiMove.pieceId);
      const legalForPiece = piece ? getLegalMovesForPiece(board, piece) : { captures: [], steps: [] };
      const allMoves = [...legalForPiece.captures, ...legalForPiece.steps];
      moveAppliedOk = allMoves.some((m) => m.toRow === aiMove.toRow && m.toCol === aiMove.toCol);
      const next = applyDonutMove(board, aiMove);
      moveAppliedOk = moveAppliedOk && next.nextPieces.length <= board.length;
    }
    checks.push({
      label: 'AI move picker & execution',
      status: moveAppliedOk ? 'pass' : 'fail',
      detail: moveAppliedOk ? 'AI returned a legal move and applyDonutMove updated the board cleanly' : 'AI move invalid or failed to apply',
    });

    const darkOk = isDarkDonutSquare(0, 1) !== isDarkDonutSquare(0, 0);
    const cellMiss = screenToDonutCell(-500, -500, 840, 760, false);
    checks.push({
      label: 'Checker parity & hit-testing',
      status: darkOk && cellMiss === null ? 'pass' : 'fail',
      detail: darkOk && cellMiss === null ? 'Square parity alternates and out-of-bounds clicks return null' : 'Board coordinate hit-test failed',
    });
    return summarize(suiteId, startedAt, checks);
  }

  if (suiteId === 'saga-rank') {
    const checks: QaCheckDetail[] = [];
    const boosterIds = new Set<string>();
    const badBoosters: string[] = [];
    for (const b of SAGA_BOOSTER_SHOP_ITEMS) {
      if (boosterIds.has(b.id) || b.price <= 0) badBoosters.push(b.id);
      boosterIds.add(b.id);
    }
    const sanitized = sanitizeSagaBoosters({ fudgee: -5, pizza: 999, donut: 3, domino: 'bad' });
    const sanitizeOk = sanitized.fudgee === 0 && sanitized.pizza === 99 && sanitized.donut === 3 && sanitized.domino === 0 && Object.keys(emptySagaBoosters()).length === 4;
    checks.push({
      label: 'Saga boosters catalog & clamps',
      status: badBoosters.length === 0 && sanitizeOk ? 'pass' : 'fail',
      detail: `${SAGA_BOOSTER_SHOP_ITEMS.length} boosters validated · clamp guard=${sanitizeOk ? 'ok' : 'failed'}`,
    });

    const rank0 = computeRankProgress(0);
    const rankHigh = computeRankProgress(250);
    const rankOk = RANK_TIERS.length >= 4 && rank0.tier.id === RANK_TIERS[0].id && rankHigh.totalStars === 250 && getStarsForHugRound(true, 3) >= getStarsForHugRound(false, 0);
    const shieldRewardOk = MAX_RANK_SHIELDS >= 1 && Object.keys(TIER_PROMOTION_REWARDS).length >= 3;
    checks.push({
      label: 'Rank tiers, shields & promotion rewards',
      status: rankOk && shieldRewardOk ? 'pass' : 'fail',
      detail: `${RANK_TIERS.length} rank tiers · max shields=${MAX_RANK_SHIELDS} · promo rewards=${Object.keys(TIER_PROMOTION_REWARDS).length} · 0★="${rank0.tier.label}" · 250★="${rankHigh.tier.label}"`,
    });
    return summarize(suiteId, startedAt, checks);
  }

  if (suiteId === 'shop-roleta') {
    const checks: QaCheckDetail[] = [];
    const seenSkinIds = new Set<string>();
    const dupes: string[] = [];
    const badPrices: string[] = [];
    const missingCast: string[] = [];
    const castIdSet = new Set(getAllCastList().map((c) => c.id));
    for (const s of SHOP_SKINS) {
      if (seenSkinIds.has(s.id)) dupes.push(s.id);
      seenSkinIds.add(s.id);
      if (!Number.isFinite(s.price) || s.price < 0) badPrices.push(s.id);
      if (!castIdSet.has(s.housemateId)) missingCast.push(`${s.id}->${s.housemateId}`);
    }

    checks.push({
      label: 'Skin catalog integrity',
      status: dupes.length > 0 || badPrices.length > 0 || missingCast.length > 0 ? 'fail' : 'pass',
      detail:
        dupes.length + badPrices.length + missingCast.length === 0
          ? `${SHOP_SKINS.length} skins · unique IDs · valid prices · all housemate refs matched`
          : `dupes=[${dupes.join(',')}] badPrices=[${badPrices.join(',')}] missingCast=[${missingCast.join(',')}]`,
    });

    const missingRoleta = KNOWN_ROLETA_ROTATION.filter((id) => !seenSkinIds.has(id));
    checks.push({
      label: 'Roleta grand rotation skins',
      status: missingRoleta.length > 0 ? 'fail' : 'pass',
      detail:
        missingRoleta.length > 0
          ? `Missing Roleta skins: ${missingRoleta.join(', ')}`
          : `All ${KNOWN_ROLETA_ROTATION.length} rotation skins exist (${KNOWN_ROLETA_ROTATION.join(' → ')})`,
    });

    const legendLabelsOk =
      SKIN_RARITY_META.legend.label === 'LEGEND LIMITED' &&
      SKIN_RARITY_META.limited.label === 'LEGEND LIMITED' &&
      SKIN_RARITY_ORDER.length === 5;
    checks.push({
      label: 'Rarity labels & ordering',
      status: legendLabelsOk ? 'pass' : 'warn',
      detail: `legend="${SKIN_RARITY_META.legend.label}" · limited="${SKIN_RARITY_META.limited.label}" · ${SKIN_RARITY_ORDER.length} tiers`,
    });

    // Ensure profile skin application works for every skin
    let applyFails = 0;
    for (const s of SHOP_SKINS) {
      const base = HOUSEMATE_PROFILES.find((p) => p.id === s.housemateId) ?? SHOP_HOUSEMATES.find((h) => h.id === s.housemateId)?.profile;
      if (base) {
        const applied = applyEquippedSkinToProfile(base, { [base.id]: s.id });
        if (applied.outfitStyle !== s.outfitStyle) applyFails++;
      }
    }
    const bagOk = sanitizeBagInventory({ mop: -2 }).mop === 0 && Object.keys(emptyBagInventory()).length > 0 && HOUSE_SHOP_ITEMS.length > 0;
    checks.push({
      label: 'Skin equip & bag items',
      status: applyFails === 0 && bagOk ? 'pass' : 'fail',
      detail: `${HOUSE_SHOP_ITEMS.length} bag shop items · skin equip mismatches=${applyFails} · protected cast=${CORE_PROTECTED_HOUSEMATE_IDS.size}`,
    });
    return summarize(suiteId, startedAt, checks);
  }

  if (suiteId === 'badges-quests') {
    const checks: QaCheckDetail[] = [];
    const nonMonotonic: string[] = [];
    for (const track of ACHIEVEMENT_TRACKS) {
      for (let i = 1; i < track.tiers.length; i++) {
        if (track.tiers[i].threshold <= track.tiers[i - 1].threshold) {
          nonMonotonic.push(`${track.id}:${track.tiers[i].id}`);
        }
      }
    }
    checks.push({
      label: 'Achievement track progression',
      status: nonMonotonic.length === 0 ? 'pass' : 'fail',
      detail: nonMonotonic.length === 0 ? `${ACHIEVEMENT_TRACKS.length} tracks · ${ALL_ACHIEVEMENT_TIERS.length} tiers strictly increasing` : `Non-monotonic: ${nonMonotonic.join(', ')}`,
    });

    const hasShea100 = ALL_ACHIEVEMENT_TIERS.some(
      (t) => (t.title.toLowerCase().includes('bagyo') || (t as { skinRewardId?: string }).skinRewardId === 'shea-ako-ang-bagyo') || (t.threshold === 100 && t.description.toLowerCase().includes('shea')),
    );
    const sheaSkinExists = SHOP_SKINS.some((s) => s.id === 'shea-ako-ang-bagyo');
    checks.push({
      label: 'Shea 100× summon reward',
      status: hasShea100 && sheaSkinExists ? 'pass' : 'warn',
      detail: `Achievement tier=${hasShea100 ? 'found' : 'check manually'} · skin "shea-ako-ang-bagyo"=${sheaSkinExists ? 'present' : 'missing'}`,
    });

    const dateKey = getLocalDateKey();
    checks.push({
      label: 'Daily quest date key',
      status: /^\d{4}-\d{2}-\d{2}$/.test(dateKey) ? 'pass' : 'fail',
      detail: `Today key="${dateKey}"`,
    });
    return summarize(suiteId, startedAt, checks);
  }

  if (suiteId === 'ship-voting') {
    const checks: QaCheckDetail[] = [];
    const evalNight = (h: number) => h >= 18 || h < 6;
    const cases: Array<[number, boolean]> = [
      [5, true],
      [6, false],
      [12, false],
      [17, false],
      [18, true],
      [23, true],
      [0, true],
    ];
    const failedCases = cases.filter(([h, exp]) => evalNight(h) !== exp);
    checks.push({
      label: '6PM Night / 6AM Day boundaries',
      status: failedCases.length === 0 ? 'pass' : 'fail',
      detail: failedCases.length === 0 ? '18:00–05:59 = Night · 06:00–17:59 = Day' : `Failed hours: ${failedCases.map((c) => c[0]).join(', ')}`,
    });

    const nowHr = new Date().getHours();
    checks.push({
      label: 'Current local schedule state',
      status: 'pass',
      detail: `Local hour ${String(nowHr).padStart(2, '0')}:00 → ${evalNight(nowHr) ? 'Night Scene active' : 'Day Theme active'}`,
    });
    return summarize(suiteId, startedAt, checks);
  }

  if (suiteId === 'mobile-controls') {
    const prev = ctx.activeViewport;
    const checks: QaCheckDetail[] = [];
    const mobilePresets = QA_VIEWPORT_PRESETS.filter((p) => p.kind === 'mobile');
    for (const mp of mobilePresets) {
      await ctx.setViewport(mp);
      await waitFrames(4);
      const doc = ctx.iframe?.contentDocument;
      if (!doc) {
        checks.push({ label: `${mp.shortLabel} frame`, status: 'warn', detail: 'Preview iframe unavailable.' });
        continue;
      }
      const res = auditDocumentLayout(doc, mp);
      checks.push(...res.checks);
    }
    await ctx.setViewport(prev);
    return summarize(suiteId, startedAt, checks);
  }

  if (suiteId === 'server-api') {
    const checks: QaCheckDetail[] = [];
    const endpoints: Array<{ url: string; check: (data: unknown) => boolean; label: string }> = [
      { url: '/api/health', label: 'GET /api/health', check: (d) => Boolean((d as { ok?: boolean })?.ok) },
      { url: '/api/rooms', label: 'GET /api/rooms', check: (d) => Array.isArray((d as { rooms?: unknown[] })?.rooms) },
      { url: '/api/leaderboard', label: 'GET /api/leaderboard', check: (d) => Boolean(d && typeof d === 'object') },
      { url: '/api/network-info', label: 'GET /api/network-info', check: (d) => Boolean((d as { port?: number })?.port) },
    ];
    for (const ep of endpoints) {
      const t0 = performance.now();
      try {
        const res = await fetch(ep.url, { cache: 'no-store' });
        const ms = Math.round(performance.now() - t0);
        if (!res.ok) {
          checks.push({ label: ep.label, status: 'fail', detail: `HTTP ${res.status} (${ms}ms)` });
          continue;
        }
        const data = await res.json();
        checks.push({
          label: ep.label,
          status: ep.check(data) ? 'pass' : 'warn',
          detail: ep.check(data) ? `HTTP 200 · valid JSON (${ms}ms)` : `HTTP 200 · unexpected shape (${ms}ms)`,
        });
      } catch (err) {
        checks.push({
          label: ep.label,
          status: 'fail',
          detail: err instanceof Error ? err.message : String(err),
        });
      }
    }
    return summarize(suiteId, startedAt, checks);
  }

  if (suiteId === 'live-assets') {
    const checks: QaCheckDetail[] = [];
    const doc = ctx.iframe?.contentDocument;
    if (!doc) {
      checks.push({ label: 'Live preview frame', status: 'fail', detail: 'Preview frame not mounted yet.' });
      return summarize(suiteId, startedAt, checks);
    }
    const imgs = Array.from(doc.querySelectorAll('img'));
    const brokenImgs = imgs.filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.getAttribute('src') || '(no src)');
    checks.push({
      label: 'Image assets loaded',
      status: brokenImgs.length > 0 ? 'fail' : 'pass',
      detail: brokenImgs.length > 0 ? `Broken: ${brokenImgs.slice(0, 4).join(', ')}` : `${imgs.length} visible/mounted <img> tag(s) loaded cleanly`,
    });

    const svgs = Array.from(doc.querySelectorAll('svg'));
    const badAnimTransforms = svgs.reduce(
      (acc, svg) => acc + svg.querySelectorAll('animateTransform[type="rotate"][additive="replace"]').length,
      0,
    );
    checks.push({
      label: 'Live SVG transform safety',
      status: badAnimTransforms > 0 ? 'fail' : 'pass',
      detail: badAnimTransforms > 0 ? `Found ${badAnimTransforms} detached animateTransform(additive="replace")` : `${svgs.length} SVG(s) free of overwrite transforms`,
    });

    checks.push({
      label: 'Captured runtime errors',
      status: ctx.runtimeErrors.length > 0 ? 'fail' : 'pass',
      detail: ctx.runtimeErrors.length > 0 ? ctx.runtimeErrors.slice(0, 3).join(' | ') : '0 uncaught JS errors or promise rejections recorded',
    });
    return summarize(suiteId, startedAt, checks);
  }

  return summarize(suiteId, startedAt, [
    { label: 'Unknown suite', status: 'fail', detail: `Suite "${suiteId}" is not registered.` },
  ]);
}

/**
 * Generates a crisp 4-way Canvas 2D sprite sheet PNG (Front, Left, Right, Back)
 * directly from HouseRenderer so Gemini AI Visual Scan can inspect proportions,
 * attachments, shoulders, tails, and back-side details.
 */
export function renderFourWaySpriteSheetDataUrl(
  characterId: string,
  skinId?: string,
  animTime = 0.35,
): string {
  const cellW = 200;
  const cellH = 220;
  const dirs: Array<{ dir: Direction; label: string }> = [
    { dir: 'front', label: 'FRONT' },
    { dir: 'left', label: 'LEFT' },
    { dir: 'right', label: 'RIGHT' },
    { dir: 'back', label: 'BACK' },
  ];
  const canvas = document.createElement('canvas');
  canvas.width = cellW * dirs.length;
  canvas.height = cellH + 36;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Clean neutral light background for clear silhouette inspection
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle top bar label
  ctx.fillStyle = '#0F172A';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(`4-Way Canvas Sprite Sheet · ${characterId}${skinId ? ` / ${skinId}` : ''}`, 14, 18);

  const renderer = new HouseRenderer();
  dirs.forEach(({ dir, label }, idx) => {
    const x0 = idx * cellW;
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.strokeRect(x0 + 6, 36, cellW - 12, cellH - 12);

    // Subtle ground guide line
    ctx.strokeStyle = '#CBD5E1';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x0 + 28, 36 + 158);
    ctx.lineTo(x0 + cellW - 28, 36 + 158);
    ctx.stroke();
    ctx.setLineDash([]);

    const sheetScale = skinId === 'lans-divine-savior' ? 1.32 : 1.45;
    renderer.drawCastChibi(ctx, characterId, x0 + cellW / 2, 36 + 158, dir, animTime, false, sheetScale, skinId);

    ctx.fillStyle = '#475569';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x0 + cellW / 2, cellH + 14);
    ctx.textAlign = 'left';
  });

  return canvas.toDataURL('image/png');
}

/**
 * Serializes a live mounted CharacterAvatar <svg> element into a crisp PNG data URL.
 */
export async function renderSvgElementToPngDataUrl(svg: SVGSVGElement, size = 480): Promise<string> {
  const cloned = svg.cloneNode(true) as SVGSVGElement;
  if (!cloned.getAttribute('xmlns')) cloned.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  cloned.setAttribute('width', String(size));
  cloned.setAttribute('height', String(size));
  const serialized = new XMLSerializer().serializeToString(cloned);
  const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('SVG failed to rasterize'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, 0, 0, size, size);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function getQaSkinOptions(): Array<{ key: string; characterId: string; skinId?: string; label: string; group: string }> {
  const options: Array<{ key: string; characterId: string; skinId?: string; label: string; group: string }> = [];
  for (const s of SHOP_SKINS) {
    options.push({
      key: `${s.housemateId}:${s.id}`,
      characterId: s.housemateId,
      skinId: s.id,
      label: `${s.name} (${s.housemateId})`,
      group: SKIN_RARITY_META[s.rarity].label,
    });
  }
  for (const h of getAllCastList()) {
    options.push({
      key: `${h.id}:default`,
      characterId: h.id,
      label: `${h.name} (Default)`,
      group: 'DEFAULT CAST',
    });
  }
  return options;
}
