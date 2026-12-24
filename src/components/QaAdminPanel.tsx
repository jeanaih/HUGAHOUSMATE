import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  LogOut,
  Play,
  RefreshCw,
  ScanEye,
  ShieldAlert,
  Square,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  applyEquippedSkinToProfile,
  HOUSEMATE_PROFILES,
  NPC_PROFILES,
  SHOP_SKINS,
} from '../game/config';
import { SHOP_HOUSEMATES } from '../game/newHousemates';
import type { HousemateProfile } from '../game/types';
import { auth, signInWithGooglePopup, signOutFirebase } from '../lib/firebase';
import {
  getQaSkinOptions,
  QA_SUITES,
  QA_VIEWPORT_PRESETS,
  renderFourWaySpriteSheetDataUrl,
  renderSvgElementToPngDataUrl,
  runQaSuite,
  type QaCheckDetail,
  type QaStatus,
  type QaSuiteDefinition,
  type QaSuiteResult,
  type QaViewportPreset,
} from '../qa/qaTestRunner';
import { HousemateFigure, JeoFigure, RonnieFigure } from './CharacterAvatar';

const ADMIN_EMAIL_FALLBACK = new Set(['jeanaih016@gmail.com']);

interface VisualFinding {
  severity: 'critical' | 'major' | 'minor';
  area: string;
  title: string;
  detail: string;
  fixSuggestion: string;
}

interface VisualScanReport {
  overallStatus: 'pass' | 'warn' | 'fail';
  summary: string;
  findings: VisualFinding[];
  model?: string;
}

type CategoryFilter = 'all' | QaSuiteDefinition['category'];
type MainTab = 'tests' | 'visual';

function findProfileForSkin(characterId: string, skinId?: string): HousemateProfile {
  const base =
    HOUSEMATE_PROFILES.find((p) => p.id === characterId) ??
    SHOP_HOUSEMATES.find((h) => h.id === characterId)?.profile ??
    NPC_PROFILES.find((p) => p.id === characterId) ??
    HOUSEMATE_PROFILES[0];
  if (!skinId) return base;
  return applyEquippedSkinToProfile(base, { [base.id]: skinId });
}

function QaFigureRenderer({
  characterId,
  skinId,
  className = 'w-24 h-28',
}: {
  characterId: string;
  skinId?: string;
  className?: string;
}) {
  if (characterId === 'ronnie') {
    return <RonnieFigure pose="stand" skinId={skinId} className={className} />;
  }
  if (characterId === 'jeo') {
    return <JeoFigure pose="mop" skinId={skinId} className={className} />;
  }
  const prof = findProfileForSkin(characterId, skinId);
  return <HousemateFigure profile={prof} pose="idle" className={className} />;
}

function StatusLabel({ status }: { status: QaStatus }) {
  if (status === 'running') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 whitespace-nowrap">
        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
        Running
      </span>
    );
  }
  if (status === 'pass') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        Pass
      </span>
    );
  }
  if (status === 'warn') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        Warning
      </span>
    );
  }
  if (status === 'fail') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 shrink-0" />
        Fail
      </span>
    );
  }
  return <span className="text-xs text-slate-400 whitespace-nowrap">Not run</span>;
}

export default function QaAdminPanel() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [serverAdminOk, setServerAdminOk] = useState<boolean | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);

  const [tab, setTab] = useState<MainTab>('tests');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [results, setResults] = useState<Record<string, QaSuiteResult>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [runningAll, setRunningAll] = useState(false);
  const [activeSuiteId, setActiveSuiteId] = useState<string | null>(null);
  const stopRef = useRef(false);

  // Live iframe preview state
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const [previewSize, setPreviewSize] = useState({ width: 640, height: 480 });
  const [viewport, setViewport] = useState<QaViewportPreset>(QA_VIEWPORT_PRESETS[0]);
  const [iframeKey, setIframeKey] = useState(0);
  const [runtimeErrors, setRuntimeErrors] = useState<string[]>([]);

  // Offscreen SVG inspection stage
  const svgStageRef = useRef<HTMLDivElement | null>(null);
  const [mountAllSvgs, setMountAllSvgs] = useState(false);

  // AI Visual Scan state
  const skinOptions = useMemo(() => getQaSkinOptions(), []);
  const [selectedSkinKey, setSelectedSkinKey] = useState<string>(
    skinOptions.find((o) => o.skinId === 'lans-divine-savior')?.key ??
      skinOptions.find((o) => o.skinId === 'ronnie-https')?.key ??
      skinOptions[0]?.key ??
      '',
  );
  const [visualDataUrl, setVisualDataUrl] = useState<string>('');
  const [visualLabel, setVisualLabel] = useState<string>('');
  const [visualViewportLabel, setVisualViewportLabel] = useState<string>('4-Way Canvas Sprite Sheet');
  const [visualFocus, setVisualFocus] = useState<string>(
    'Check detached limbs/tails, upper shoulder gaps, alignment, proportions, clipping, and responsive overlaps.',
  );
  const [scanningVisual, setScanningVisual] = useState(false);
  const [visualError, setVisualError] = useState<string | null>(null);
  const [visualReport, setVisualReport] = useState<VisualScanReport | null>(null);
  const svgCaptureHostRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Load dedicated QA dashboard fonts strictly on /qa-admin
  useEffect(() => {
    const id = 'qa-admin-fonts';
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@600;700&display=swap';
    document.head.appendChild(link);
    document.title = 'QA Admin · The Housemates';
  }, []);

  // Observe Firebase Auth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  // Verify admin role & Gemini availability with server
  const verifyServerAccess = useCallback(async (user: User | null) => {
    if (!user) {
      setServerAdminOk(null);
      setGeminiConfigured(null);
      return;
    }
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/qa/status', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 403 || res.status === 401) {
        setServerAdminOk(false);
        setGeminiConfigured(false);
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as { geminiConfigured?: boolean };
        setServerAdminOk(true);
        setGeminiConfigured(Boolean(data.geminiConfigured));
      } else {
        setServerAdminOk(ADMIN_EMAIL_FALLBACK.has((user.email || '').toLowerCase()));
        setGeminiConfigured(null);
      }
    } catch {
      setServerAdminOk(ADMIN_EMAIL_FALLBACK.has((user.email || '').toLowerCase()));
      setGeminiConfigured(null);
    }
  }, []);

  useEffect(() => {
    void verifyServerAccess(authUser);
  }, [authUser, verifyServerAccess]);

  // Measure live preview stage for responsive iframe scaling
  useEffect(() => {
    const el = previewContainerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const obs = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) {
        setPreviewSize({ width: Math.max(200, rect.width), height: Math.max(200, rect.height) });
      }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [tab]);

  // Attach error listeners to same-origin embedded app iframe
  const handleIframeLoad = useCallback(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    const onErr = (ev: ErrorEvent) => {
      const msg = ev.message || (ev.error instanceof Error ? ev.error.message : 'Script error');
      setRuntimeErrors((prev) => (prev.length >= 25 ? prev : [...prev, msg.slice(0, 180)]));
    };
    const onRej = (ev: PromiseRejectionEvent) => {
      const reason = ev.reason instanceof Error ? ev.reason.message : String(ev.reason ?? 'Rejection');
      setRuntimeErrors((prev) => (prev.length >= 25 ? prev : [...prev, reason.slice(0, 180)]));
    };
    try {
      win.addEventListener('error', onErr);
      win.addEventListener('unhandledrejection', onRej);
    } catch {
      // ignore cross-origin restrictions if any
    }
  }, []);

  const setViewportAndWait = useCallback(async (preset: QaViewportPreset) => {
    setViewport(preset);
    await new Promise((r) => setTimeout(r, 140));
  }, []);

  // Real offscreen SVG scanner for every skin in SHOP_SKINS
  const inspectSvgSkins = useCallback(async (): Promise<QaCheckDetail[]> => {
    setMountAllSvgs(true);
    await new Promise((r) => setTimeout(r, 120));
    await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

    const checks: QaCheckDetail[] = [];
    const host = svgStageRef.current;
    if (!host) {
      setMountAllSvgs(false);
      return [{ label: 'SVG inspection stage', status: 'fail', detail: 'Offscreen stage failed to mount.' }];
    }

    const wrappers = Array.from(host.querySelectorAll('[data-qa-skin]'));
    const badViewBox: string[] = [];
    const badAnimTransform: string[] = [];
    const nanPaths: string[] = [];
    const clippedBoxes: string[] = [];
    const missingSvg: string[] = [];

    for (const w of wrappers) {
      const skinId = w.getAttribute('data-qa-skin') || 'unknown';
      const svg = w.querySelector('svg');
      if (!svg) {
        missingSvg.push(skinId);
        continue;
      }
      const vbAttr = svg.getAttribute('viewBox');
      if (!vbAttr) {
        badViewBox.push(skinId);
        continue;
      }
      const [vx, vy, vw, vh] = vbAttr.split(/\s+/).map(Number);
      if (![vx, vy, vw, vh].every(Number.isFinite) || vw <= 0 || vh <= 0) {
        badViewBox.push(skinId);
        continue;
      }

      if (svg.querySelector('animateTransform[type="rotate"][additive="replace"]')) {
        badAnimTransform.push(skinId);
      }

      const paths = Array.from(svg.querySelectorAll('path'));
      if (paths.some((p) => /NaN|undefined|Infinity/i.test(p.getAttribute('d') || ''))) {
        nanPaths.push(skinId);
      }

      try {
        const bbox = svg.getBBox();
        // Flag extreme overflow outside generous framing margin (e.g. detached part flying to 0,0)
        if (
          bbox.x < vx - 36 ||
          bbox.y < vy - 36 ||
          bbox.x + bbox.width > vx + vw + 36 ||
          bbox.y + bbox.height > vy + vh + 36
        ) {
          clippedBoxes.push(`${skinId} (${Math.round(bbox.x)},${Math.round(bbox.y)} ${Math.round(bbox.width)}×${Math.round(bbox.height)})`);
        }
      } catch {
        // getBBox can throw on unrendered SVG elements in some browsers
      }
    }

    checks.push({
      label: 'Skins mounted as SVG',
      status: missingSvg.length > 0 ? 'fail' : 'pass',
      detail: missingSvg.length > 0 ? `Missing SVG: ${missingSvg.join(', ')}` : `${wrappers.length} skin SVGs mounted cleanly`,
    });
    checks.push({
      label: 'Detached animateTransform guard',
      status: badAnimTransform.length > 0 ? 'fail' : 'pass',
      detail:
        badAnimTransform.length > 0
          ? `Found additive="replace" overwrite bug on: ${badAnimTransform.join(', ')}`
          : 'No overwrite animateTransform pivots found across any skin',
    });
    checks.push({
      label: 'Path geometry & NaN scan',
      status: nanPaths.length > 0 || badViewBox.length > 0 ? 'fail' : 'pass',
      detail:
        nanPaths.length + badViewBox.length > 0
          ? `Invalid viewBox=[${badViewBox.join(',')}] · NaN paths=[${nanPaths.join(',')}]`
          : 'All SVG viewBoxes and path commands are finite and valid',
    });
    checks.push({
      label: 'Bounding-box framing check',
      status: clippedBoxes.length > 0 ? 'warn' : 'pass',
      detail:
        clippedBoxes.length > 0
          ? `Wide overflow to review: ${clippedBoxes.slice(0, 4).join(', ')}`
          : 'All skin SVGs stay comfortably framed within viewBox bounds',
    });

    setMountAllSvgs(false);
    return checks;
  }, []);

  const runSingleSuite = useCallback(
    async (suiteId: string) => {
      setActiveSuiteId(suiteId);
      setResults((prev) => ({
        ...prev,
        [suiteId]: {
          ...(prev[suiteId] ?? {
            id: suiteId,
            durationMs: 0,
            summary: 'Running checks...',
            passed: 0,
            warnings: 0,
            failed: 0,
            checks: [],
            ranAt: Date.now(),
          }),
          status: 'running',
        },
      }));
      const res = await runQaSuite(suiteId, {
        iframe: iframeRef.current,
        setViewport: setViewportAndWait,
        runtimeErrors,
        inspectSvgSkins,
        activeViewport: viewport,
      });
      setResults((prev) => ({ ...prev, [suiteId]: res }));
      if (res.status === 'fail' || res.status === 'warn') {
        setExpanded((prev) => ({ ...prev, [suiteId]: true }));
      }
      setActiveSuiteId(null);
    },
    [inspectSvgSkins, runtimeErrors, setViewportAndWait, viewport],
  );

  const runAllSuites = useCallback(async () => {
    stopRef.current = false;
    setRunningAll(true);
    for (const suite of QA_SUITES) {
      if (stopRef.current) break;
      await runSingleSuite(suite.id);
    }
    setRunningAll(false);
  }, [runSingleSuite]);

  const stopAll = useCallback(() => {
    stopRef.current = true;
    setRunningAll(false);
  }, []);

  const handleGenerateFourWay = useCallback(() => {
    const opt = skinOptions.find((o) => o.key === selectedSkinKey);
    if (!opt) return;
    setVisualError(null);
    setVisualReport(null);
    const dataUrl = renderFourWaySpriteSheetDataUrl(opt.characterId, opt.skinId, 0.35);
    setVisualDataUrl(dataUrl);
    setVisualLabel(`${opt.label} · 4-Way Sprite Sheet`);
    setVisualViewportLabel('800×256 Canvas 2D');
  }, [selectedSkinKey, skinOptions]);

  const handleCaptureSvgPortrait = useCallback(async () => {
    const opt = skinOptions.find((o) => o.key === selectedSkinKey);
    const host = svgCaptureHostRef.current;
    if (!opt || !host) return;
    setVisualError(null);
    setVisualReport(null);
    const svg = host.querySelector('svg');
    if (!svg) {
      setVisualError('Could not locate preview SVG for this skin.');
      return;
    }
    try {
      const dataUrl = await renderSvgElementToPngDataUrl(svg, 480);
      setVisualDataUrl(dataUrl);
      setVisualLabel(`${opt.label} · Shop SVG Portrait`);
      setVisualViewportLabel('480×480 Rasterized SVG');
    } catch (err) {
      setVisualError(err instanceof Error ? err.message : 'Failed to rasterize SVG.');
    }
  }, [selectedSkinKey, skinOptions]);

  const handleUploadScreenshot = useCallback((file: File | null) => {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) {
      setVisualError('Please upload a PNG, JPEG, or WebP screenshot.');
      return;
    }
    if (file.size > 3.5 * 1024 * 1024) {
      setVisualError('Screenshot must be under 3.5 MB.');
      return;
    }
    setVisualError(null);
    setVisualReport(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setVisualDataUrl(reader.result);
        setVisualLabel(file.name);
        setVisualViewportLabel(`${viewport.label} (${viewport.width}×${viewport.height})`);
      }
    };
    reader.readAsDataURL(file);
  }, [viewport]);

  const handleRunVisualScan = useCallback(async () => {
    if (!visualDataUrl || !authUser) return;
    setScanningVisual(true);
    setVisualError(null);
    setVisualReport(null);
    try {
      const token = await authUser.getIdToken();
      const responsiveTelemetry = results.responsive?.telemetry || '';
      const res = await fetch('/api/qa/visual-scan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          imageDataUrl: visualDataUrl,
          label: visualLabel,
          viewport: visualViewportLabel,
          focus: visualFocus,
          telemetry: responsiveTelemetry,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setVisualError(data?.error || `Visual scan failed (HTTP ${res.status}).`);
        return;
      }
      setVisualReport({
        overallStatus: data.overallStatus,
        summary: data.summary,
        findings: Array.isArray(data.findings) ? data.findings : [],
        model: data.model,
      });
    } catch (err) {
      setVisualError(err instanceof Error ? err.message : 'Network error calling visual scan.');
    } finally {
      setScanningVisual(false);
    }
  }, [authUser, results.responsive?.telemetry, visualDataUrl, visualFocus, visualLabel, visualViewportLabel]);

  const handleSignIn = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithGooglePopup();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    }
  }, []);

  const filteredSuites = useMemo(
    () => (category === 'all' ? QA_SUITES : QA_SUITES.filter((s) => s.category === category)),
    [category],
  );

  const totals = useMemo(() => {
    const vals = Object.values(results);
    return {
      ran: vals.filter((v) => v.status !== 'idle' && v.status !== 'running').length,
      passed: vals.filter((v) => v.status === 'pass').length,
      warn: vals.filter((v) => v.status === 'warn').length,
      failed: vals.filter((v) => v.status === 'fail').length,
    };
  }, [results]);

  const isAuthorized = Boolean(
    authUser &&
      (serverAdminOk === true ||
        (serverAdminOk === null && ADMIN_EMAIL_FALLBACK.has((authUser.email || '').toLowerCase()))),
  );

  // Compute responsive scale so full device frame fits cleanly in the right pane
  const availW = Math.max(240, previewSize.width - 32);
  const availH = Math.max(220, previewSize.height - 32);
  const iframeScale = Math.min(1, availW / viewport.width, availH / viewport.height);
  const selectedSkinOpt = skinOptions.find((o) => o.key === selectedSkinKey) ?? skinOptions[0];

  const shellStyle = { fontFamily: '"DM Sans", system-ui, sans-serif' };
  const headingStyle = { fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' };
  const monoStyle = { fontFamily: '"JetBrains Mono", ui-monospace, monospace' };

  if (authLoading) {
    return (
      <div className="fixed inset-0 bg-slate-50 flex items-center justify-center p-6" style={shellStyle}>
        <div className="flex items-center gap-2.5 text-sm text-slate-600">
          <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
          Checking admin session…
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="fixed inset-0 bg-slate-50 flex items-center justify-center p-6 touch-auto select-text" style={shellStyle}>
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-7">
          <div className="flex items-center gap-2 text-slate-900">
            <ShieldAlert className="w-5 h-5 text-sky-600 shrink-0" />
            <h1 className="text-lg font-semibold tracking-tight" style={headingStyle}>
              Admin access required
            </h1>
          </div>
          <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
            The automated QA console is hidden from public players and locked to authorized admin accounts. Sign in with the project admin Google account to open tests and AI visual scans.
          </p>
          {authUser && !isAuthorized && (
            <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              Signed in as <span className="font-medium">{authUser.email}</span>, which is not on the QA admin list.
            </div>
          )}
          {authError && (
            <div className="mt-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
              {authError}
            </div>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {!authUser ? (
              <button
                type="button"
                onClick={handleSignIn}
                className="px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign in with Google
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signOutFirebase()}
                className="px-4 py-2.5 rounded-lg bg-white border border-slate-300 text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Switch account
              </button>
            )}
            <a
              href="/"
              className="px-4 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Back to game
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 bg-slate-50 text-slate-900 flex flex-col overflow-hidden touch-auto select-text"
      style={shellStyle}
    >
      {/* Clean 3-zone Top Bar */}
      <header className="h-14 shrink-0 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
        <a
          href="/qa-admin"
          className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          style={headingStyle}
        >
          Housemates QA
        </a>

        <nav className="flex items-center gap-5 sm:gap-6 text-sm font-medium overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab('tests')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'tests'
                ? 'border-sky-600 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            Auto Tests
          </button>
          <button
            type="button"
            onClick={() => setTab('visual')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'visual'
                ? 'border-sky-600 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            AI Visual Scan
          </button>
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1 py-1 text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Open Site
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {runningAll ? (
            <button
              type="button"
              onClick={stopAll}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-medium hover:bg-red-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Stop
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setTab('tests');
                void runAllSuites();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Run All
            </button>
          )}
        </div>
      </header>

      {/* Subtle context metadata strip (unboxed zero-pill) */}
      <div className="shrink-0 bg-white border-b border-slate-200 px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <div className="flex flex-wrap items-center gap-2 tabular-nums" style={monoStyle}>
          <span>{totals.ran}/{QA_SUITES.length} suites run</span>
          <span aria-hidden="true">·</span>
          <span className="text-emerald-700">{totals.passed} passed</span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-700">{totals.warn} warnings</span>
          <span aria-hidden="true">·</span>
          <span className="text-red-700">{totals.failed} failed</span>
          <span aria-hidden="true">·</span>
          <span>
            {geminiConfigured === true
              ? 'AI Scan ready'
              : geminiConfigured === false
                ? 'AI Scan key missing'
                : 'AI Scan checking'}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="truncate max-w-[200px]">{authUser?.email}</span>
          <button
            type="button"
            onClick={() => void signOutFirebase()}
            className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </div>

      {/* Main Content */}
      {tab === 'tests' ? (
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* Left pane: Per-Feature Automation Suite List */}
          <section className="w-full lg:w-[460px] xl:w-[520px] shrink-0 flex flex-col min-h-0 lg:border-r border-slate-200 bg-white">
            {/* Segmented Category Filter */}
            <div className="shrink-0 p-3 border-b border-slate-200 flex items-center gap-1 overflow-x-auto bg-slate-50">
              {(
                [
                  ['all', 'All'],
                  ['responsive', 'Responsive'],
                  ['skins', 'Skins'],
                  ['games', 'Games'],
                  ['economy', 'Economy'],
                  ['platform', 'Platform'],
                ] as Array<[CategoryFilter, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCategory(id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    category === id
                      ? 'bg-white text-slate-900 border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Suite Rows */}
            <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-100">
              {filteredSuites.map((suite) => {
                const res = results[suite.id];
                const isRunning = activeSuiteId === suite.id || res?.status === 'running';
                const isOpen = Boolean(expanded[suite.id]);
                return (
                  <div key={suite.id} className="bg-white">
                    <div className="px-4 py-3 flex items-start gap-3 hover:bg-slate-50/70 transition-colors">
                      <button
                        type="button"
                        onClick={() => setExpanded((p) => ({ ...p, [suite.id]: !p[suite.id] }))}
                        className="mt-0.5 text-slate-400 hover:text-slate-700 shrink-0 cursor-pointer"
                        aria-label={`Toggle details for ${suite.name}`}
                      >
                        {isOpen ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold text-slate-900 truncate" style={headingStyle}>
                            {suite.index}. {suite.name}
                          </h3>
                          <StatusLabel status={isRunning ? 'running' : res?.status ?? 'idle'} />
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500 leading-relaxed">
                          {res && res.status !== 'running' ? res.summary : suite.description}
                        </p>
                        {res && res.status !== 'running' && (
                          <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400 tabular-nums" style={monoStyle}>
                            <span>{res.durationMs} ms</span>
                            <span aria-hidden="true">·</span>
                            <span>{res.checks.length} checks</span>
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={runningAll || isRunning}
                        onClick={() => void runSingleSuite(suite.id)}
                        className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {isRunning ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Play className="w-3 h-3 fill-current" />
                        )}
                        Run
                      </button>
                    </div>

                    {isOpen && res && res.checks.length > 0 && (
                      <div className="px-4 pb-3 pl-11 space-y-1.5 bg-slate-50/60 border-t border-slate-100 pt-2.5">
                        {res.checks.map((c, idx) => (
                          <div key={idx} className="flex items-start gap-2 text-xs">
                            {c.status === 'pass' ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            ) : c.status === 'warn' ? (
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                            )}
                            <div className="min-w-0">
                              <span className="font-medium text-slate-800">{c.label}</span>
                              <span className="text-slate-400 mx-1.5">·</span>
                              <span className="text-slate-600 break-words">{c.detail}</span>
                            </div>
                          </div>
                        ))}
                        {res.telemetry && (
                          <pre
                            className="mt-2 p-2 rounded-md bg-white border border-slate-200 text-[11px] text-slate-600 overflow-x-auto leading-relaxed"
                            style={monoStyle}
                          >
                            {res.telemetry}
                          </pre>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Right pane: Live Side-by-Side Device Preview */}
          <section className="hidden lg:flex flex-1 min-w-0 flex-col bg-slate-100">
            <div className="shrink-0 h-12 bg-white border-b border-slate-200 px-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                {QA_VIEWPORT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setViewport(preset)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      viewport.id === preset.id
                        ? 'bg-white text-slate-900 border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900 border border-transparent'
                    }`}
                  >
                    {preset.shortLabel}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-500 tabular-nums" style={monoStyle}>
                <span>
                  {viewport.width}×{viewport.height} ({Math.round(iframeScale * 100)}%)
                </span>
                <span aria-hidden="true">·</span>
                <span className={runtimeErrors.length > 0 ? 'text-red-700 font-medium' : ''}>
                  {runtimeErrors.length} errors
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setRuntimeErrors([]);
                    setIframeKey((k) => k + 1);
                  }}
                  className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 cursor-pointer"
                  style={shellStyle}
                  title="Reload preview"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reload
                </button>
              </div>
            </div>

            <div
              ref={previewContainerRef}
              className="flex-1 min-h-0 flex items-center justify-center p-4 overflow-hidden"
            >
              <div
                className="relative bg-slate-900 rounded-lg border border-slate-300 overflow-hidden"
                style={{
                  width: Math.round(viewport.width * iframeScale),
                  height: Math.round(viewport.height * iframeScale),
                }}
              >
                <iframe
                  key={iframeKey}
                  ref={iframeRef}
                  src="/?qa=1"
                  title="Live app preview for QA testing"
                  onLoad={handleIframeLoad}
                  className="border-0 bg-white block"
                  style={{
                    width: viewport.width,
                    height: viewport.height,
                    transform: `scale(${iframeScale})`,
                    transformOrigin: 'top left',
                  }}
                />
              </div>
            </div>
          </section>
        </div>
      ) : (
        /* AI Visual Scan Tab */
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6">
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Source Controls */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900" style={headingStyle}>
                  AI Visual Bug Scan
                </h2>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                  Generate a 4-way sprite sheet or Shop SVG portrait for any character skin, or upload a phone/tablet screenshot, then inspect it for detached parts, gaps, clipping, or overlaps.
                </p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="qa-skin-select" className="block text-xs font-medium text-slate-700">
                  Character or skin
                </label>
                <select
                  id="qa-skin-select"
                  value={selectedSkinKey}
                  onChange={(e) => setSelectedSkinKey(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  {skinOptions.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label} — {opt.group}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleGenerateFourWay}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                  4-Way Sprite Sheet
                </button>
                <button
                  type="button"
                  onClick={() => void handleCaptureSvgPortrait()}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                  Shop SVG Portrait
                </button>
              </div>

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => handleUploadScreenshot(e.target.files?.[0] ?? null)}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 shrink-0" />
                  Upload mobile / tablet screenshot
                </button>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="qa-focus-note" className="block text-xs font-medium text-slate-700">
                  What should the scan focus on?
                </label>
                <textarea
                  id="qa-focus-note"
                  rows={3}
                  value={visualFocus}
                  onChange={(e) => setVisualFocus(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
                />
              </div>

              <button
                type="button"
                disabled={!visualDataUrl || scanningVisual}
                onClick={() => void handleRunVisualScan()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {scanningVisual ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Scanning image…
                  </>
                ) : (
                  <>
                    <ScanEye className="w-4 h-4" />
                    Run AI Visual Scan
                  </>
                )}
              </button>

              {geminiConfigured === false && (
                <p className="text-xs text-amber-700 leading-relaxed">
                  AI Visual Scan is not yet configured on the server. Add your key in Settings &gt; Secrets to enable it.
                </p>
              )}

              {/* Hidden single-skin SVG rasterization mount */}
              <div
                ref={svgCaptureHostRef}
                aria-hidden="true"
                className="fixed -left-[9999px] -top-[9999px] pointer-events-none"
              >
                {selectedSkinOpt && (
                  <QaFigureRenderer
                    characterId={selectedSkinOpt.characterId}
                    skinId={selectedSkinOpt.skinId}
                    className="w-40 h-44"
                  />
                )}
              </div>
            </div>

            {/* Preview & Findings */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4 min-h-[360px]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900" style={headingStyle}>
                  {visualLabel || 'Snapshot preview'}
                </h3>
                {visualViewportLabel && (
                  <span className="text-xs text-slate-500" style={monoStyle}>
                    {visualViewportLabel}
                  </span>
                )}
              </div>

              {visualDataUrl ? (
                <div className="border border-slate-200 rounded-lg bg-slate-50 overflow-hidden flex items-center justify-center p-2">
                  <img
                    src={visualDataUrl}
                    alt={visualLabel || 'Snapshot for visual QA inspection'}
                    className="max-h-[320px] w-auto object-contain"
                  />
                </div>
              ) : (
                <div className="border border-dashed border-slate-200 rounded-lg bg-slate-50 h-56 flex flex-col items-center justify-center text-center p-6">
                  <ImageIcon className="w-7 h-7 text-slate-300 mb-2" />
                  <p className="text-sm font-medium text-slate-700">No snapshot loaded</p>
                  <p className="mt-1 text-xs text-slate-500 max-w-xs">
                    Click 4-Way Sprite Sheet, Shop SVG Portrait, or upload a screenshot on the left.
                  </p>
                </div>
              )}

              {visualError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {visualError}
                </div>
              )}

              {visualReport && (
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <StatusLabel status={visualReport.overallStatus} />
                    {visualReport.model && (
                      <span className="text-[11px] text-slate-400" style={monoStyle}>
                        {visualReport.model}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-800">{visualReport.summary}</p>
                  {visualReport.findings.length === 0 ? (
                    <p className="text-xs text-emerald-700">
                      No visual bugs detected in this snapshot.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                      {visualReport.findings.map((f, i) => (
                        <div key={i} className="p-3 space-y-1 text-xs">
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-semibold capitalize ${
                                f.severity === 'critical'
                                  ? 'text-red-700'
                                  : f.severity === 'major'
                                    ? 'text-amber-700'
                                    : 'text-slate-600'
                              }`}
                            >
                              {f.severity}
                            </span>
                            <span className="text-slate-300">·</span>
                            <span className="text-slate-500">{f.area}</span>
                            <span className="text-slate-300">·</span>
                            <span className="font-semibold text-slate-900">{f.title}</span>
                          </div>
                          <p className="text-slate-600 leading-relaxed">{f.detail}</p>
                          {f.fixSuggestion && (
                            <p className="text-sky-700 leading-relaxed">Fix: {f.fixSuggestion}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Offscreen SVG mount stage strictly during Skin Preview SVG Integrity check */}
      {mountAllSvgs && (
        <div
          ref={svgStageRef}
          aria-hidden="true"
          className="fixed -left-[9999px] -top-[9999px] pointer-events-none flex flex-wrap gap-2"
        >
          {SHOP_SKINS.map((skin) => (
            <div key={skin.id} data-qa-skin={skin.id}>
              <QaFigureRenderer
                characterId={skin.housemateId}
                skinId={skin.id}
                className="w-24 h-28"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
