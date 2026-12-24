import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  Crown,
  Dices,
  Lock,
  Palette,
  Play,
  Plus,
  RotateCw,
  Save,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Smile,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  applyEquippedSkinToProfile,
  HOUSEMATE_PROFILES,
  isSecretSkinVisible,
  NPC_PROFILES,
  SHOP_SKINS,
  SKIN_RARITY_META,
} from '../game/config';
import {
  BLUSH_OPTIONS,
  BODY_TYPES,
  BOY_HAIRSTYLES,
  BROW_STYLES,
  CHEEK_EXTRA_OPTIONS,
  DRESS_STYLES,
  EXTRA_CUSTOM_SLOT_COST,
  EYE_COLORS,
  EYE_STYLES,
  FACIAL_HAIR_OPTIONS,
  FIRST_CUSTOM_SLOT_COST,
  getNextCustomSlotCost,
  GIRL_HAIRSTYLES,
  HAIR_COLORS,
  HEADWEAR_STYLES,
  JACKET_STYLES,
  OUTFIT_COLORS,
  PANTS_COLORS,
  POLO_STYLES,
  randomizeCustomConfig,
  SHOES_STYLES,
  SKIN_TONES,
  TOP_STYLES,
  type CustomCharacterConfig,
  type CustomCharacterInventory,
} from '../game/customCharacter';
import { drawCustomChibi } from '../game/customCharacterRenderer';
import {
  emptyHousemateRoster,
  getReplacedDefaultId,
  REPLACEABLE_BOY_IDS,
  REPLACEABLE_GIRL_IDS,
  SHOP_HOUSEMATE_PROFILES,
  SHOP_HOUSEMATES,
  type HousemateRosterState,
} from '../game/newHousemates';
import { sound } from '../game/sound';
import type { Direction, SkinInventory } from '../game/types';
import { HousemateFigure, HousematePortrait, JeoFigure, RonnieFigure } from './CharacterAvatar';
import { CoinBadge, GameCoinIcon } from './CoinBadge';
import type { ShopCharacterTab } from './IntroScreens';
import { InteractivePovStage } from './CharacterPreviewModal';

interface CustomizationModalProps {
  open: boolean;
  coins: number;
  inventory: CustomCharacterInventory;
  skinInventory: SkinInventory;
  housemateRoster?: HousemateRosterState;
  summonSheaCount?: number;
  onClose: () => void;
  onBuySlot: () => boolean;
  onSaveCharacter: (cfg: CustomCharacterConfig) => void;
  onSelectActiveCustom: (id: string | null) => void;
  onEquipSkin: (housemateId: string, skinId: string | null) => void;
  onEquipShopHousemate?: (shopHousemateId: string, replaceDefaultId: string) => void;
  onUnequipShopHousemate?: (shopHousemateId: string) => void;
  onOpenBadges?: () => void;
  onOpenShop: (tab?: ShopCharacterTab) => void;
}

type EditorTab = 'body' | 'face' | 'hair' | 'outfit' | 'accessories';

const SHOE_COLORS: string[] = [
  '#FFFFFF',
  '#1F2937',
  '#F472B6',
  '#2563EB',
  '#D97706',
  '#DC2626',
  '#E2E8F0',
  '#78350F',
];

function ChibiPreviewCanvas({
  config,
  direction,
  animMode,
  className = 'w-[180px] h-[180px] sm:w-[210px] sm:h-[210px] mx-auto block',
}: {
  config: CustomCharacterConfig;
  direction: Direction;
  animMode: 'idle' | 'walk' | 'run';
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const LOGICAL_W = 220;
    const LOGICAL_H = 220;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = LOGICAL_W * dpr;
    canvas.height = LOGICAL_H * dpr;

    let rafId = 0;
    const startMs = performance.now();

    const loop = (now: number) => {
      const t = (now - startMs) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle floor stage pedestal
      ctx.fillStyle = 'rgba(217, 119, 6, 0.16)';
      ctx.beginPath();
      ctx.ellipse(LOGICAL_W / 2, 192, 54, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      drawCustomChibi(
        ctx,
        config,
        {
          x: LOGICAL_W / 2,
          y: 188,
          direction,
          animTime: animMode === 'idle' ? 0 : t * (animMode === 'run' ? 1.5 : 1),
          isMoving: animMode !== 'idle',
          isRunning: animMode === 'run',
          scale: 2.15,
        },
        t,
      );

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [config, direction, animMode]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={`Live preview of ${config.name}`}
      className={className}
    />
  );
}

function MiniCustomPreview({ config }: { config: CustomCharacterConfig }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = 88;
    const H = 96;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawCustomChibi(
      ctx,
      config,
      {
        x: W / 2,
        y: 86,
        direction: 'front',
        animTime: 0,
        isMoving: false,
        isRunning: false,
        scale: 1.05,
      },
      0,
    );
  }, [config]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={config.name}
      className="w-[72px] h-[78px] mx-auto block"
    />
  );
}

const SKIN_TAB_IDS = new Set<string>([
  'gehlee',
  'mikee',
  'ronnie',
  'allen',
  'primo',
  'nathan',
  'jeo',
  'race',
  'lorelaine',
  'eugene',
  'nicole',
  'anthony',
  'daniela',
  'ethan',
  'calix',
  'shea',
  'raheel',
]);

interface WardrobeHousemate {
  id: string;
  name: string;
  roleLabel: string;
  accent: string;
  isShopHousemate?: boolean;
  shopPrice?: number;
}

function ensureReadableRoleAccent(hex: string | undefined, roleLabel: string): string {
  const fallback = roleLabel === 'GIRL HMS' ? '#BE185D' : '#1D4ED8';
  if (!hex || !hex.startsWith('#') || (hex.length !== 7 && hex.length !== 4)) return fallback;
  const full =
    hex.length === 4
      ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`
      : hex;
  const r = parseInt(full.slice(1, 3), 16);
  const g = parseInt(full.slice(3, 5), 16);
  const b = parseInt(full.slice(5, 7), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return fallback;
  // Perceived luminance: reject white, cream, pale yellow, and light silver accents on light parchment cards
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  return luminance > 165 ? fallback : full;
}

function buildWardrobeHousemates(
  ownedShopIds: Set<string>,
  ownedSkinIds: Set<string>,
  summonSheaCount: number,
): WardrobeHousemate[] {
  const baseAll = [...HOUSEMATE_PROFILES, ...NPC_PROFILES];
  const entries: WardrobeHousemate[] = [
    { id: 'ronnie', name: 'Ronnie', roleLabel: 'BOY HMS', accent: '#D92654' },
    { id: 'jeo', name: 'Jeo', roleLabel: 'BOY HMS', accent: '#B91C1C' },
    ...baseAll.map((p) => {
      const roleLabel = HOUSEMATE_PROFILES.some((h) => h.id === p.id) ? 'GIRL HMS' : 'BOY HMS';
      return {
        id: p.id,
        name: p.name,
        roleLabel,
        accent: ensureReadableRoleAccent(p.accent, roleLabel),
      };
    }),
    ...SHOP_HOUSEMATES.map((hm) => {
      const roleLabel = hm.gender === 'boy' ? 'BOY HMS' : 'GIRL HMS';
      return {
        id: hm.id,
        name: hm.name,
        roleLabel,
        accent: ensureReadableRoleAccent(hm.accent, roleLabel),
        isShopHousemate: true,
        shopPrice: hm.price,
      };
    }),
  ];
  // Unlocked housemates FIRST (those with visible skins at the very top); ALL locked shop housemates at the BOTTOM
  return entries.sort((a, b) => {
    const aLocked = a.isShopHousemate && !ownedShopIds.has(a.id) ? 1 : 0;
    const bLocked = b.isShopHousemate && !ownedShopIds.has(b.id) ? 1 : 0;
    if (aLocked !== bLocked) return aLocked - bLocked;
    const aHas = SHOP_SKINS.some(
      (s) => s.housemateId === a.id && isSecretSkinVisible(s, ownedSkinIds, summonSheaCount),
    )
      ? 0
      : 1;
    const bHas = SHOP_SKINS.some(
      (s) => s.housemateId === b.id && isSecretSkinVisible(s, ownedSkinIds, summonSheaCount),
    )
      ? 0
      : 1;
    return aHas - bHas;
  });
}

/**
 * Horizontal row supporting native touch swipe AND desktop/tablet mouse hold-and-slide dragging.
 * Suppresses accidental child button clicks when user drags past 6px.
 */
function DragScrollRow({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const rowRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef({
    active: false,
    pointerId: -1,
    startX: 0,
    startScrollLeft: 0,
    didDrag: false,
  });
  const [isDragging, setIsDragging] = useState(false);

  return (
    <div
      ref={rowRef}
      onPointerDown={(e) => {
        if (e.pointerType === 'touch' || e.button !== 0) return;
        const el = rowRef.current;
        if (!el) return;
        dragStateRef.current = {
          active: true,
          pointerId: e.pointerId,
          startX: e.clientX,
          startScrollLeft: el.scrollLeft,
          didDrag: false,
        };
      }}
      onPointerMove={(e) => {
        const st = dragStateRef.current;
        if (!st.active || st.pointerId !== e.pointerId) return;
        const el = rowRef.current;
        if (!el) return;
        const dx = e.clientX - st.startX;
        if (!st.didDrag && Math.abs(dx) > 6) {
          st.didDrag = true;
          setIsDragging(true);
          try {
            el.setPointerCapture(e.pointerId);
          } catch {
            // ignore if pointer already released
          }
        }
        if (st.didDrag) {
          el.scrollLeft = st.startScrollLeft - dx;
        }
      }}
      onPointerUp={(e) => {
        const st = dragStateRef.current;
        if (!st.active || st.pointerId !== e.pointerId) return;
        st.active = false;
        setIsDragging(false);
        const el = rowRef.current;
        if (el) {
          try {
            if (el.hasPointerCapture(e.pointerId)) {
              el.releasePointerCapture(e.pointerId);
            }
          } catch {
            // ignore
          }
        }
        if (st.didDrag) {
          window.requestAnimationFrame(() => {
            dragStateRef.current.didDrag = false;
          });
        }
      }}
      onPointerCancel={() => {
        dragStateRef.current.active = false;
        dragStateRef.current.didDrag = false;
        setIsDragging(false);
      }}
      onClickCapture={(e) => {
        if (dragStateRef.current.didDrag) {
          e.preventDefault();
          e.stopPropagation();
          dragStateRef.current.didDrag = false;
        }
      }}
      className={`select-none touch-pan-x [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function CustomizationModal({
  open,
  coins,
  inventory,
  skinInventory,
  housemateRoster,
  summonSheaCount = 0,
  onClose,
  onBuySlot,
  onSaveCharacter,
  onSelectActiveCustom,
  onEquipSkin,
  onEquipShopHousemate,
  onUnequipShopHousemate,
  onOpenBadges,
  onOpenShop,
}: CustomizationModalProps) {
  const [viewMode, setViewMode] = useState<'wardrobe' | 'editor'>('wardrobe');
  const [selectedId, setSelectedId] = useState<string | null>(
    inventory.activeCustomId ?? inventory.characters[0]?.id ?? null,
  );
  const [draft, setDraft] = useState<CustomCharacterConfig | null>(null);
  const [activeTab, setActiveTab] = useState<EditorTab>('body');
  const [viewDir, setViewDir] = useState<Direction>('front');
  const [animMode, setAnimMode] = useState<'idle' | 'walk' | 'run'>('idle');
  const [savedNotice, setSavedNotice] = useState<boolean>(false);
  const [pickingSwapForId, setPickingSwapForId] = useState<string | null>(null);
  const [activeWardrobeHmId, setActiveWardrobeHmId] = useState<string | null>(null);
  const [modalPreviewSkinId, setModalPreviewSkinId] = useState<string | null>(null);
  const [modalDirection, setModalDirection] = useState<Direction>('front');
  const [isShortViewport, setIsShortViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight < 540 : false,
  );
  const swapPanelRef = useRef<HTMLDivElement | null>(null);
  const pendingOpenNewRef = useRef<boolean>(false);
  const prevCharCountRef = useRef<number>(inventory.characters.length);
  const roster = housemateRoster ?? emptyHousemateRoster();
  const ownedShopKey = roster.ownedIds.join(',');
  const ownedSkinKey = skinInventory.ownedSkinIds.join(',');
  const wardrobeHousemates = useMemo(
    () =>
      buildWardrobeHousemates(
        new Set(roster.ownedIds),
        new Set(skinInventory.ownedSkinIds),
        summonSheaCount,
      ),
    [ownedShopKey, ownedSkinKey, summonSheaCount], // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => {
    const onResize = () => {
      setIsShortViewport(window.innerHeight < 540);
    };
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Always land on Wardrobe Hub when modal opens
  useEffect(() => {
    if (open) {
      setViewMode('wardrobe');
      setSavedNotice(false);
      setPickingSwapForId(null);
      setActiveWardrobeHmId(null);
      setModalPreviewSkinId(null);
      setModalDirection('front');
    }
  }, [open]);

  // Sync draft when modal opens or a new custom slot is added
  useEffect(() => {
    if (!open) return;
    if (
      pendingOpenNewRef.current &&
      inventory.characters.length > prevCharCountRef.current
    ) {
      const newest = inventory.characters[inventory.characters.length - 1];
      pendingOpenNewRef.current = false;
      prevCharCountRef.current = inventory.characters.length;
      if (newest) {
        setSelectedId(newest.id);
        setDraft({ ...newest });
        setViewMode('editor');
        setSavedNotice(false);
      }
      return;
    }
    prevCharCountRef.current = inventory.characters.length;
    const target =
      inventory.characters.find((c) => c.id === selectedId) ??
      inventory.characters.find((c) => c.id === inventory.activeCustomId) ??
      inventory.characters[0] ??
      null;
    if (target) {
      setSelectedId(target.id);
      setDraft({ ...target });
    } else {
      setSelectedId(null);
      setDraft(null);
    }
    setSavedNotice(false);
  }, [open, inventory.characters.length]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!open) return null;

  const ownedSkinSet = new Set(skinInventory.ownedSkinIds);
  const allBaseProfiles = [...HOUSEMATE_PROFILES, ...NPC_PROFILES];
  const allRenderProfiles = [...allBaseProfiles, ...SHOP_HOUSEMATE_PROFILES];
  const nextCost = getNextCustomSlotCost(inventory.unlockedSlots);
  const canAffordNext = coins >= nextCost;
  const hasSlots = inventory.characters.length > 0 && draft !== null;

  const renderHousemateThumb = (housemateId: string, skinId: string | null) => {
    const cls = 'w-[58px] h-[72px] sm:w-[66px] sm:h-[80px] relative z-10';
    if (housemateId === 'ronnie') {
      return <RonnieFigure pose="walk" skinId={skinId ?? undefined} className={cls} />;
    }
    if (housemateId === 'jeo') {
      return <JeoFigure pose="mop" skinId={skinId ?? undefined} className={cls} />;
    }
    const baseProfile =
      allRenderProfiles.find((p) => p.id === housemateId) ?? HOUSEMATE_PROFILES[0];
    const previewProfile = skinId
      ? applyEquippedSkinToProfile(baseProfile, { [housemateId]: skinId })
      : baseProfile;
    return <HousemateFigure profile={previewProfile} pose="walk" className={cls} />;
  };

  const selectSlot = (cfg: CustomCharacterConfig, enterEditor = false) => {
    sound.playClick();
    setSelectedId(cfg.id);
    setDraft({ ...cfg });
    setSavedNotice(false);
    if (enterEditor) setViewMode('editor');
  };

  const handleUnlockSlot = () => {
    sound.playClick();
    pendingOpenNewRef.current = true;
    const ok = onBuySlot();
    if (!ok) {
      pendingOpenNewRef.current = false;
    } else {
      setSavedNotice(false);
    }
  };

  const updateDraft = (patch: Partial<CustomCharacterConfig>) => {
    setDraft((prev) => (prev ? { ...prev, ...patch } : prev));
    setSavedNotice(false);
  };

  const handleSave = () => {
    if (!draft) return;
    sound.playPickup();
    const cleaned: CustomCharacterConfig = {
      ...draft,
      name: draft.name.trim().slice(0, 20) || 'My Housemate',
    };
    setDraft(cleaned);
    onSaveCharacter(cleaned);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1400);
  };

  const handleRandomize = () => {
    if (!draft) return;
    sound.playClick();
    setDraft(randomizeCustomConfig(draft));
    setSavedNotice(false);
  };

  const outfitPool =
    draft?.topCategory === 'jacket'
      ? JACKET_STYLES
      : draft?.topCategory === 'polo'
        ? POLO_STYLES
        : draft?.topCategory === 'dress'
          ? DRESS_STYLES
          : TOP_STYLES;

  const hairPool = draft?.hairGroup === 'boy' ? BOY_HAIRSTYLES : GIRL_HAIRSTYLES;

  return (
    <div
      className="fixed inset-0 z-[48] flex items-center justify-center lg:p-4 bg-[#221710]/75 backdrop-blur-[3px] animate-backdrop-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="customizer-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full h-dvh lg:h-[min(90dvh,740px)] lg:max-w-5xl rounded-none lg:rounded-3xl bg-[#FFF9EE] border-0 lg:border-[3px] border-[#2B1B12] lg:shadow-[0_10px_0_#2B1B12,0_24px_48px_rgba(0,0,0,0.48)] flex flex-col overflow-hidden animate-pop-in"
      >
        {/* Header */}
        <header className="flex items-center justify-between gap-2 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pt-[max(0.45rem,env(safe-area-inset-top))] pb-2 lg:px-5 lg:py-3 border-b-2 border-[#E5CFA9] bg-[#F7E8CC] shrink-0">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#7C3AED] border-2 border-[#2B1B12] flex items-center justify-center text-white shrink-0">
              <Palette className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="customizer-title"
                className="font-display text-base sm:text-xl font-bold text-[#2B1B12] leading-tight truncate"
              >
                {viewMode === 'editor' ? 'Custom Chibi Editor' : 'Customize Wardrobe'}
              </h2>
              <p className="text-[10.5px] sm:text-[11px] font-bold text-[#6E513E] truncate hidden sm:block [@media(max-height:540px)]:hidden">
                {viewMode === 'editor'
                  ? 'Save your custom look for Single Player & Multiplayer'
                  : 'Manage Your Custom characters & equip Housemate skins'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <CoinBadge coins={coins} compact />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close customizer"
              className="ui-icon-btn w-8 h-8 lg:w-9 lg:h-9 rounded-xl bg-[#FFF9EE] hover:bg-[#FEE2E2] border-2 border-[#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer"
            >
              <X className="w-4 h-4 lg:w-5 lg:h-5" />
            </button>
          </div>
        </header>

        {viewMode === 'wardrobe' || !hasSlots ? (
          /* WARDROBE HUB: YOUR CUSTOM ROW + 1 ROW PER HOUSEMATE */
          <div className="flex-1 min-h-0 overflow-y-auto pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] py-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:p-5 space-y-4 sm:space-y-5">
            {/* SECTION 1: YOUR CUSTOM */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EDE9FE] border border-[#7C3AED] text-[10px] font-extrabold uppercase tracking-wider text-[#6D28D9]">
                    <Sparkles className="w-3 h-3" />
                    <span>Your Custom</span>
                  </span>
                  <span className="text-xs font-extrabold text-[#6E513E]">
                    {inventory.characters.length} Unlocked
                  </span>
                </div>
                <span className="text-[10.5px] font-bold text-[#8A6D55] hidden sm:inline">
                  1st: {FIRST_CUSTOM_SLOT_COST.toLocaleString()}c · Extra: {EXTRA_CUSTOM_SLOT_COST.toLocaleString()}c
                </span>
              </div>

              <DragScrollRow className="flex items-stretch gap-2.5 overflow-x-auto pb-1">
                {inventory.characters.map((c, idx) => {
                  const isActiveSp = inventory.activeCustomId === c.id;
                  return (
                    <div
                      key={c.id}
                      className={`w-[126px] sm:w-[152px] shrink-0 rounded-2xl border-[2.5px] p-2 sm:p-2.5 flex flex-col items-center justify-between text-center transition-all ${
                        isActiveSp
                          ? 'bg-[#ECFDF5] border-[#059669] shadow-[0_3px_0_#059669]'
                          : 'bg-[#FFFDF8] border-[#DEC498]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => selectSlot(c, true)}
                        className="w-full flex flex-col items-center cursor-pointer group"
                      >
                        <div className="w-full flex items-center justify-between gap-1 mb-0.5">
                          <span className="text-[9.5px] font-extrabold uppercase text-[#7C3AED]">
                            #{idx + 1}
                          </span>
                          {isActiveSp && (
                            <span className="px-1.5 py-0.5 rounded-md bg-[#059669] text-white text-[9px] font-extrabold">
                              SP
                            </span>
                          )}
                        </div>
                        <div className="w-full py-1 flex items-center justify-center">
                          <MiniCustomPreview config={c} />
                        </div>
                        <p className="mt-1 font-display text-xs sm:text-sm font-bold text-[#2B1B12] truncate w-full">
                          {c.name}
                        </p>
                      </button>

                      <div className="mt-1.5 w-full flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => selectSlot(c, true)}
                          className="flex-1 py-1 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-[10.5px] font-extrabold border border-[#2B1B12] cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            onSelectActiveCustom(isActiveSp ? null : c.id);
                          }}
                          className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border cursor-pointer ${
                            isActiveSp
                              ? 'bg-[#059669] text-white border-[#065F46]'
                              : 'bg-[#F3E5CA] hover:bg-[#E7D0A5] text-[#2B1B12] border-[#2B1B12]'
                          }`}
                        >
                          {isActiveSp ? 'Active' : 'Use'}
                        </button>
                      </div>
                    </div>
                  );
                })}

                {/* + Add New Custom Character Button */}
                <button
                  type="button"
                  disabled={!canAffordNext}
                  onClick={handleUnlockSlot}
                  className={`w-[144px] sm:w-[158px] shrink-0 rounded-2xl border-[2.5px] border-dashed p-3 flex flex-col items-center justify-center text-center gap-1.5 transition-all ${
                    canAffordNext
                      ? 'bg-[#F5F3FF] hover:bg-[#EDE9FE] border-[#7C3AED] text-[#5B21B6] cursor-pointer'
                      : 'bg-[#F4ECDC] border-[#C7B089] text-[#8A6D55] cursor-not-allowed'
                  }`}
                >
                  <div
                    className={`w-11 h-11 rounded-2xl border-2 flex items-center justify-center ${
                      canAffordNext
                        ? 'bg-[#7C3AED] text-white border-[#2B1B12] shadow-[0_3px_0_#2B1B12]'
                        : 'bg-[#E5D7BE] text-[#8A6D55] border-[#BFA477]'
                    }`}
                  >
                    {canAffordNext ? <Plus className="w-6 h-6" /> : <Lock className="w-5 h-5" />}
                  </div>
                  <span className="font-display text-sm font-bold leading-tight">
                    {inventory.characters.length === 0 ? 'Add Custom' : 'Add New'}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/90 border border-[#DEC498] text-[10.5px] font-extrabold text-[#2B1B12] tabular-nums">
                    <GameCoinIcon size="xs" />
                    <span>{nextCost.toLocaleString()}</span>
                  </span>
                </button>
              </DragScrollRow>
            </section>

            {/* SECTION 2: HOUSEMATES (1 ROW PER HOUSEMATE — Skins + New Housemate Roster Swap) */}
            <section className="space-y-2.5 pt-2 border-t-2 border-[#E5CFA9]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEF3C7] border border-[#D97706] text-[10px] font-extrabold uppercase tracking-wider text-[#92400E]">
                    <Shirt className="w-3 h-3" />
                    <span>Housemates</span>
                  </span>
                  <span className="text-xs font-extrabold text-[#6E513E]">
                    Equip Skins &amp; Swap New Housemates
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FEF3C7] border border-[#D97706] text-[10px] font-extrabold text-[#92400E]">
                    <ShieldCheck className="w-3 h-3 text-[#D97706] shrink-0" />
                    <span>Jeo, Gehlee &amp; Ronnie protected</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onOpenShop('all');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-[#2B1B12] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] text-[11px] font-extrabold cursor-pointer shrink-0"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Shop</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 items-stretch">
                {wardrobeHousemates.map((hm) => {
                  const isShopHm = Boolean(hm.isShopHousemate);
                  const isOwnedShopHm = isShopHm && roster.ownedIds.includes(hm.id);
                  const isLockedShopHm = isShopHm && !isOwnedShopHm;
                  const replacedDefaultId = isOwnedShopHm ? getReplacedDefaultId(roster, hm.id) : null;
                  const replacedByShopId = !isShopHm ? roster.replacements[hm.id] : undefined;

                  const hmSkins = SHOP_SKINS.filter(
                    (s) =>
                      s.housemateId === hm.id &&
                      isSecretSkinVisible(s, ownedSkinSet, summonSheaCount),
                  );
                  const equippedId = skinInventory.equippedByHousemate[hm.id] ?? null;
                  const equippedSkinObj = equippedId
                    ? hmSkins.find((s) => s.id === equippedId) ?? null
                    : null;
                  const equippedRarityMeta = equippedSkinObj
                    ? SKIN_RARITY_META[equippedSkinObj.rarity]
                    : null;
                  const ownedSkinCount = hmSkins.filter((s) => ownedSkinSet.has(s.id)).length;

                  const borderColor = isLockedShopHm
                    ? '#C7B089'
                    : equippedRarityMeta
                      ? equippedRarityMeta.borderColor
                      : replacedDefaultId
                        ? '#10B981'
                        : '#DEC498';

                  return (
                    <button
                      key={hm.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setActiveWardrobeHmId(hm.id);
                        setModalPreviewSkinId(equippedId);
                        setModalDirection('front');
                        setPickingSwapForId(null);
                      }}
                      className={`group relative rounded-2xl border-[2.5px] p-2.5 flex flex-col items-center justify-between text-center cursor-pointer transition-transform hover:-translate-y-0.5 active:translate-y-0 ${
                        isLockedShopHm ? 'opacity-85' : ''
                      }`}
                      style={{
                        borderColor,
                        background: isLockedShopHm
                          ? 'linear-gradient(180deg, #F4E7CF 0%, #ECE0C6 100%)'
                          : equippedRarityMeta
                            ? equippedRarityMeta.cardBg
                            : replacedDefaultId
                              ? 'linear-gradient(180deg, #D1FAE5 0%, #ECFDF5 65%, #FFFFFF 100%)'
                              : 'linear-gradient(180deg, #FFF7E8 0%, #FFFDF8 100%)',
                        boxShadow: `0 4px 0 ${borderColor}66`,
                      }}
                    >
                      <div className="w-full flex items-center justify-between gap-1">
                        <span
                          className="text-[9px] font-black uppercase tracking-[0.07em] truncate"
                          style={{
                            color: isLockedShopHm
                              ? '#8A6D55'
                              : equippedRarityMeta
                                ? equippedRarityMeta.labelColor
                                : hm.accent,
                          }}
                        >
                          {hm.roleLabel}
                        </span>
                        {hmSkins.length > 0 && (
                          <span className="px-1.5 py-0.5 rounded-md bg-white/85 border border-[#E0C899] text-[8.5px] font-black text-[#6B4728] tabular-nums shrink-0">
                            {ownedSkinCount}/{hmSkins.length}
                          </span>
                        )}
                      </div>

                      {/* Direct full-card character preview (NO inner box!) */}
                      <div className="mt-1 relative w-full h-24 sm:h-28 flex items-center justify-center">
                        {isLockedShopHm && (
                          <span className="absolute top-0.5 right-0 w-5 h-5 rounded-full bg-[#2B1B12] text-[#FDE68A] flex items-center justify-center z-20">
                            <Lock className="w-3 h-3" />
                          </span>
                        )}
                        <div className={isLockedShopHm ? 'grayscale-[40%] opacity-80' : ''}>
                          {renderHousemateThumb(hm.id, equippedId)}
                        </div>
                      </div>

                      <div className="mt-1 w-full">
                        <h3 className="font-display text-xs sm:text-sm font-bold text-[#2B1B12] leading-tight truncate">
                          {hm.name}
                        </h3>
                        <p
                          className="mt-0.5 text-[10px] font-extrabold truncate"
                          style={{
                            color: isLockedShopHm
                              ? '#B45309'
                              : replacedByShopId
                                ? '#B45309'
                                : equippedRarityMeta
                                  ? equippedRarityMeta.labelColor
                                  : '#047857',
                          }}
                        >
                          {isLockedShopHm
                            ? 'Locked · Shop'
                            : replacedByShopId
                              ? 'Swapped Out'
                              : equippedSkinObj
                                ? equippedSkinObj.name
                                : 'Classic'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* INDIVIDUAL HOUSEMATE WARDROBE MODAL (Mobile Full-Screen · Desktop Landscape Split!) */}
              {activeWardrobeHmId && (() => {
                const hm = wardrobeHousemates.find((item) => item.id === activeWardrobeHmId);
                if (!hm) return null;
                const isShopHm = Boolean(hm.isShopHousemate);
                const isOwnedShopHm = isShopHm && roster.ownedIds.includes(hm.id);
                const isLockedShopHm = isShopHm && !isOwnedShopHm;
                const replacedDefaultId = isOwnedShopHm ? getReplacedDefaultId(roster, hm.id) : null;
                const replacedDefaultProf = replacedDefaultId
                  ? allBaseProfiles.find((p) => p.id === replacedDefaultId)
                  : null;
                const replacedByShopId = !isShopHm ? roster.replacements[hm.id] : undefined;
                const replacedByShopDef = replacedByShopId
                  ? SHOP_HOUSEMATES.find((h) => h.id === replacedByShopId)
                  : null;

                const hmSkins = SHOP_SKINS.filter(
                  (s) =>
                    s.housemateId === hm.id &&
                    isSecretSkinVisible(s, ownedSkinSet, summonSheaCount),
                );
                const equippedId = skinInventory.equippedByHousemate[hm.id] ?? null;
                const previewSkinObj = modalPreviewSkinId
                  ? hmSkins.find((s) => s.id === modalPreviewSkinId) ?? null
                  : null;
                const previewRarityMeta = previewSkinObj
                  ? SKIN_RARITY_META[previewSkinObj.rarity]
                  : null;
                const previewIsOwned = previewSkinObj ? ownedSkinSet.has(previewSkinObj.id) : !isLockedShopHm;
                const previewIsEquipped = !isLockedShopHm && equippedId === modalPreviewSkinId;
                const previewIsAchLocked = Boolean(previewSkinObj?.achievementTrackId);
                const previewAchTarget = previewSkinObj?.achievementThreshold ?? 100;
                const previewAchProgress = Math.min(summonSheaCount, previewAchTarget);
                const previewAchReady = summonSheaCount >= previewAchTarget;
                const previewIsLimitedEvent =
                  previewSkinObj?.rarity === 'limited' &&
                  !previewSkinObj.spinOnly &&
                  !previewIsAchLocked;

                const shopTab: ShopCharacterTab = SKIN_TAB_IDS.has(hm.id)
                  ? (hm.id as ShopCharacterTab)
                  : 'all';
                const targetShopHm = isShopHm ? SHOP_HOUSEMATES.find((h) => h.id === hm.id) : null;
                const isBoy = targetShopHm?.gender === 'boy';
                const replaceableIds: string[] = isBoy
                  ? [...REPLACEABLE_BOY_IDS]
                  : [...REPLACEABLE_GIRL_IDS];

                const orderedSkins = [
                  ...hmSkins.filter((s) => ownedSkinSet.has(s.id)),
                  ...hmSkins.filter((s) => !ownedSkinSet.has(s.id)),
                ];

                return (
                  <div
                    className="fixed inset-0 z-[110] flex items-center justify-center bg-black/65 backdrop-blur-[3px] p-0 [@media(min-width:768px)_and_(min-height:560px)]:p-4 animate-backdrop-in"
                    onClick={() => {
                      setActiveWardrobeHmId(null);
                      setPickingSwapForId(null);
                    }}
                  >
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="w-full h-dvh [@media(min-width:768px)_and_(min-height:560px)]:h-auto [@media(min-width:768px)_and_(min-height:560px)]:max-h-[90dvh] [@media(min-width:768px)_and_(min-height:560px)]:max-w-[780px] rounded-none [@media(min-width:768px)_and_(min-height:560px)]:rounded-[28px] border-0 [@media(min-width:768px)_and_(min-height:560px)]:border-[3px] relative shadow-2xl flex flex-col [@media(min-width:540px)]:grid [@media(min-width:540px)]:grid-cols-[224px_minmax(0,1fr)] md:grid-cols-[256px_minmax(0,1fr)] [@media(min-width:540px)]:grid-rows-[minmax(0,1fr)] overflow-y-auto [@media(min-width:540px)]:overflow-hidden animate-pop-in"
                      style={{
                        borderColor: previewRarityMeta ? previewRarityMeta.borderColor : '#2B1B12',
                        background: previewRarityMeta
                          ? previewRarityMeta.cardBg
                          : 'linear-gradient(180deg, #FFFDF8 0%, #FFF7E8 100%)',
                        boxShadow: `0 18px 46px rgba(24,14,8,0.45), 0 6px 0 ${
                          previewRarityMeta ? previewRarityMeta.borderColor : '#2B1B12'
                        }66`,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveWardrobeHmId(null);
                          setPickingSwapForId(null);
                        }}
                        aria-label="Close housemate wardrobe"
                        className="absolute top-[max(0.65rem,env(safe-area-inset-top))] right-[max(0.65rem,env(safe-area-inset-right))] sm:top-3.5 sm:right-3.5 p-1 bg-transparent border-0 shadow-none text-[#2B1B12]/75 hover:text-[#2B1B12] hover:scale-110 active:scale-95 flex items-center justify-center transition-all cursor-pointer z-30"
                      >
                        <X size={24} strokeWidth={2.75} />
                      </button>

                      {/* LEFT COLUMN: Live 4-way POV preview + Name + Primary Action */}
                      <div className="p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pl-[max(0.75rem,env(safe-area-inset-left))] sm:p-4 md:p-5 [@media(max-height:520px)]:py-2.5 [@media(max-height:520px)]:px-3 flex flex-col items-center justify-between gap-2 [@media(max-height:520px)]:gap-1 [@media(min-width:540px)]:border-r-2 [@media(min-width:540px)]:border-[#2B1B12]/10 [@media(min-width:540px)]:min-h-0 [@media(min-width:540px)]:overflow-y-auto overscroll-contain shrink-0">
                        <div className="text-center pr-8 pl-8 [@media(min-width:540px)]:pr-0 [@media(min-width:540px)]:pl-0 w-full shrink-0">
                          <p
                            className="text-[10px] font-black uppercase tracking-[0.12em] inline-flex items-center gap-1"
                            style={{
                              color: previewRarityMeta ? previewRarityMeta.labelColor : hm.accent,
                            }}
                          >
                            {(previewSkinObj?.rarity === 'limited' ||
                              previewSkinObj?.rarity === 'legend') && <Crown size={12} />}
                            <span>
                              {previewSkinObj ? previewSkinObj.subtitle : `${hm.name.toUpperCase()} · ${hm.roleLabel}`}
                            </span>
                          </p>
                          <h3 className="font-display text-xl md:text-2xl [@media(max-height:520px)]:text-lg font-bold text-[#2B1B12] leading-tight truncate">
                            {previewSkinObj ? previewSkinObj.name : hm.name}
                          </h3>
                          {replacedDefaultProf && (
                            <p className="text-[10.5px] font-extrabold text-[#047857] mt-0.5 truncate">
                              In House · Replaces {replacedDefaultProf.name}
                            </p>
                          )}
                          {replacedByShopDef && (
                            <p className="text-[10.5px] font-extrabold text-[#B45309] mt-0.5 truncate">
                              Replaced by {replacedByShopDef.name}
                            </p>
                          )}
                        </div>

                        {/* Integrated < > POV Rotating Live Stage (full unclipped chibi) */}
                        <InteractivePovStage
                          characterId={hm.id}
                          skinId={modalPreviewSkinId ?? undefined}
                          direction={modalDirection}
                          onDirectionChange={setModalDirection}
                          width={isShortViewport ? 168 : 210}
                          height={isShortViewport ? 148 : 194}
                          maxScale={isShortViewport ? 1.52 : 1.95}
                          topRightBadge={
                            previewSkinObj?.spinOnly && !previewIsOwned ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEF3C7] border border-[#D97706] text-[9px] font-black uppercase tracking-wider text-[#92400E]">
                                Roleta Only
                              </span>
                            ) : undefined
                          }
                        />

                        {/* Primary Action Button */}
                        <div className="w-full">
                          {isLockedShopHm ? (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setActiveWardrobeHmId(null);
                                onOpenShop('all');
                              }}
                              className="w-full h-11 rounded-2xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white text-sm font-black inline-flex items-center justify-center gap-1.5 shadow-[0_3px_0_#92400E] cursor-pointer"
                            >
                              <ShoppingBag className="w-4 h-4 shrink-0" />
                              <span>Unlock ·</span>
                              <GameCoinIcon size="xs" />
                              <span className="tabular-nums">{hm.shopPrice?.toLocaleString() ?? ''}</span>
                            </button>
                          ) : previewIsEquipped ? (
                            <div className="w-full h-11 rounded-2xl bg-[#ECFDF5] border-2 border-[#10B981] text-[#047857] text-sm font-black inline-flex items-center justify-center gap-1.5">
                              <Check className="w-4 h-4 stroke-[3]" />
                              <span>Equipped</span>
                            </div>
                          ) : previewIsOwned ? (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playPickup();
                                onEquipSkin(hm.id, modalPreviewSkinId);
                              }}
                              className="w-full h-11 rounded-2xl text-white text-sm font-black inline-flex items-center justify-center gap-1.5 cursor-pointer active:translate-y-[1px]"
                              style={{
                                background: previewRarityMeta
                                  ? previewRarityMeta.buttonBg
                                  : 'linear-gradient(180deg, #10B981 0%, #059669 100%)',
                                boxShadow: `0 3px 0 ${previewRarityMeta ? previewRarityMeta.buttonShadow : '#065F46'}`,
                              }}
                            >
                              <span>Equip {previewSkinObj ? previewSkinObj.name : 'Classic'}</span>
                            </button>
                          ) : previewSkinObj?.spinOnly ? (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setActiveWardrobeHmId(null);
                                onOpenShop('crates');
                              }}
                              className="w-full h-11 rounded-2xl bg-gradient-to-b from-[#FDE047] to-[#F59E0B] text-[#451A03] text-sm font-black inline-flex items-center justify-center gap-1.5 shadow-[0_3px_0_#B45309] cursor-pointer"
                            >
                              <Dices className="w-4 h-4" />
                              <span>Win in Roleta Spin</span>
                            </button>
                          ) : previewIsAchLocked ? (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setActiveWardrobeHmId(null);
                                onOpenBadges?.();
                              }}
                              className={`w-full h-11 rounded-2xl text-sm font-black inline-flex items-center justify-center gap-1.5 cursor-pointer tabular-nums ${
                                previewAchReady
                                  ? 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white shadow-[0_3px_0_#075985]'
                                  : 'bg-[#E0F2FE] border-2 border-[#0284C7] text-[#0369A1] shadow-[0_3px_0_#0284C744]'
                              }`}
                            >
                              {previewAchReady ? <Sparkles className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                              <span>
                                {previewAchReady
                                  ? 'Claim in Badges!'
                                  : `Locked · Summon Shea ${previewAchProgress}/${previewAchTarget}`}
                              </span>
                            </button>
                          ) : previewIsLimitedEvent ? (
                            <div className="w-full h-11 rounded-2xl bg-gradient-to-b from-[#FEF3C7] to-[#FDE68A] border-2 border-[#D97706] text-[#92400E] text-sm font-black inline-flex items-center justify-center gap-1.5 shadow-[0_3px_0_#B4530966] tracking-wider">
                              <Crown className="w-4 h-4" />
                              <span>EVENT</span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setActiveWardrobeHmId(null);
                                onOpenShop(shopTab);
                              }}
                              className="w-full h-11 rounded-2xl text-white text-sm font-black inline-flex items-center justify-center gap-1.5 cursor-pointer tabular-nums"
                              style={{
                                background: previewRarityMeta
                                  ? previewRarityMeta.buttonBg
                                  : 'linear-gradient(180deg, #F59E0B 0%, #D97706 100%)',
                                boxShadow: `0 3px 0 ${previewRarityMeta ? previewRarityMeta.buttonShadow : '#92400E'}`,
                              }}
                            >
                              <GameCoinIcon size="xs" />
                              <span>Get in Shop · {previewSkinObj?.price.toLocaleString()}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* RIGHT COLUMN: Hold-and-slide draggable Skin Row + Scrollable Roster Switch Controls */}
                      <div className="flex-1 min-w-0 min-h-0 p-3.5 pt-2 pr-[max(0.85rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] [@media(min-width:540px)]:p-4 [@media(min-width:540px)]:pt-10 md:p-5 md:pt-12 flex flex-col justify-start gap-2.5 [@media(min-width:540px)]:overflow-y-auto overscroll-contain">
                        <div className="space-y-2 min-w-0 shrink-0">
                          <div className="flex items-center justify-between px-0.5">
                            <span className="text-[10px] font-black uppercase tracking-wider text-[#6E513E]">
                              Looks · Hold &amp; Slide / Tap to Equip
                            </span>
                            <span className="text-[10px] font-bold text-[#8A6D55] tabular-nums shrink-0">
                              {1 + hmSkins.length} Total
                            </span>
                          </div>

                          <DragScrollRow className="flex flex-row flex-nowrap overflow-x-auto gap-2 pb-2 -mx-1 px-1">
                            {/* Classic card (full-card color) */}
                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                setModalPreviewSkinId(null);
                                if (!isLockedShopHm) {
                                  onEquipSkin(hm.id, null);
                                }
                              }}
                              className={`shrink-0 w-[96px] sm:w-[104px] rounded-2xl border-2 p-2 flex flex-col items-center justify-between text-center cursor-pointer transition-all ${
                                modalPreviewSkinId === null
                                  ? 'bg-[#ECFDF5] border-[#059669] shadow-[0_3px_0_#05966955]'
                                  : 'bg-[#FFFDF8] border-[#DEC498]'
                              }`}
                            >
                              <span className="text-[8.5px] font-black uppercase tracking-wider text-[#6E513E]">
                                CLASSIC
                              </span>
                              <div className="my-0.5 flex items-center justify-center pointer-events-none">
                                {renderHousemateThumb(hm.id, null)}
                              </div>
                              <span className="text-[10.5px] font-extrabold text-[#2B1B12] truncate w-full">
                                Classic
                              </span>
                              <span
                                className={`mt-1 w-full py-0.5 rounded-md text-[9px] font-black ${
                                  !isLockedShopHm && equippedId === null
                                    ? 'bg-[#059669] text-white'
                                    : 'bg-[#EDE1C8] text-[#6B4728]'
                                }`}
                              >
                                {!isLockedShopHm && equippedId === null ? 'Equipped' : 'Equip'}
                              </span>
                            </button>

                            {/* Skin cards (full-card color, EVENT badge for limited non-spinOnly) */}
                            {orderedSkins.map((skin) => {
                              const meta = SKIN_RARITY_META[skin.rarity];
                              const owned = ownedSkinSet.has(skin.id);
                              const isEq = equippedId === skin.id;
                              const isSelected = modalPreviewSkinId === skin.id;
                              const isAchLocked = Boolean(skin.achievementTrackId);
                              const achTarget = skin.achievementThreshold ?? 100;
                              const achProgress = Math.min(summonSheaCount, achTarget);
                              const achReady = summonSheaCount >= achTarget;
                              const isLimitedEvent =
                                skin.rarity === 'limited' && !skin.spinOnly && !isAchLocked;
                              return (
                                <button
                                  key={skin.id}
                                  type="button"
                                  onClick={() => {
                                    sound.playClick();
                                    setModalPreviewSkinId(skin.id);
                                    if (owned && !isLockedShopHm) {
                                      onEquipSkin(hm.id, skin.id);
                                    }
                                  }}
                                  className="shrink-0 w-[96px] sm:w-[104px] rounded-2xl border-2 p-2 flex flex-col items-center justify-between text-center cursor-pointer transition-all"
                                  style={{
                                    borderColor: isSelected
                                      ? meta.borderColor
                                      : owned
                                        ? `${meta.borderColor}99`
                                        : '#C7B089',
                                    borderStyle: owned ? 'solid' : 'dashed',
                                    background: owned
                                      ? meta.cardBg
                                      : 'linear-gradient(180deg, #F4E7CF 0%, #ECE0C6 100%)',
                                    boxShadow: isSelected ? `0 3px 0 ${meta.borderColor}` : 'none',
                                    opacity: owned || isSelected ? 1 : 0.85,
                                  }}
                                >
                                  <span
                                    className="text-[8px] font-black uppercase tracking-wider truncate w-full"
                                    style={{ color: meta.labelColor }}
                                  >
                                    {meta.shortLabel}
                                  </span>
                                  <div className="relative my-0.5 flex items-center justify-center pointer-events-none">
                                    {!owned && (
                                      <span className="absolute top-0 right-0 w-4 h-4 rounded-full bg-[#2B1B12] text-[#FDE68A] flex items-center justify-center z-20">
                                        <Lock className="w-2.5 h-2.5" />
                                      </span>
                                    )}
                                    {renderHousemateThumb(hm.id, skin.id)}
                                  </div>
                                  <span className="text-[10px] font-extrabold text-[#2B1B12] truncate w-full">
                                    {skin.name}
                                  </span>
                                  <span
                                    className={`mt-1 w-full py-0.5 rounded-md text-[8.5px] font-black tabular-nums ${
                                      isEq
                                        ? 'bg-[#059669] text-white'
                                        : owned
                                          ? 'text-white'
                                          : isAchLocked
                                            ? achReady
                                              ? 'bg-[#0284C7] text-white'
                                              : 'bg-[#E0F2FE] text-[#0369A1]'
                                            : skin.spinOnly || isLimitedEvent
                                              ? 'bg-[#FEF3C7] text-[#92400E]'
                                              : 'bg-[#E7D8B9] text-[#5A3F2D]'
                                    }`}
                                    style={
                                      owned && !isEq
                                        ? { background: meta.buttonBg }
                                        : undefined
                                    }
                                  >
                                    {isEq
                                      ? 'Equipped'
                                      : owned
                                        ? 'Equip'
                                        : isAchLocked
                                          ? achReady
                                            ? 'Claim!'
                                            : `${achProgress}/${achTarget}`
                                          : skin.spinOnly
                                            ? 'Spin Only'
                                            : isLimitedEvent
                                              ? 'EVENT'
                                              : `${skin.price.toLocaleString()}`}
                                  </span>
                                </button>
                              );
                            })}
                          </DragScrollRow>
                        </div>

                      {/* New Housemate Roster Controls (Equip in House / Swap / Remove) */}
                      {isOwnedShopHm && targetShopHm && (
                        <div ref={swapPanelRef} className="pt-2 border-t border-[#E6D2AB] space-y-2 shrink-0">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                const next = pickingSwapForId === hm.id ? null : hm.id;
                                setPickingSwapForId(next);
                                if (next) {
                                  window.setTimeout(() => {
                                    swapPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                                  }, 60);
                                }
                              }}
                              className="flex-1 h-9 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-black inline-flex items-center justify-center gap-1.5 border-2 border-[#2B1B12] cursor-pointer"
                            >
                              <ArrowLeftRight className="w-3.5 h-3.5" />
                              <span>{replacedDefaultId ? 'Swap Slot' : 'Equip in House'}</span>
                            </button>
                            {replacedDefaultId && (
                              <button
                                type="button"
                                onClick={() => {
                                  sound.playClick();
                                  onUnequipShopHousemate?.(hm.id);
                                  setPickingSwapForId(null);
                                }}
                                className="px-3 h-9 rounded-xl bg-[#FEE2E2] hover:bg-[#FECACA] border-2 border-[#DC2626] text-xs font-black text-[#B91C1C] cursor-pointer"
                              >
                                Remove
                              </button>
                            )}
                          </div>

                          {pickingSwapForId === hm.id && (
                            <div className="rounded-xl bg-[#EFF6FF] border-2 border-[#2563EB] p-2.5 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-[11px] font-black text-[#1E3A8A]">
                                  Replace a {isBoy ? 'Boy' : 'Girl'} Housemate (Core protected):
                                </p>
                                <span className="text-[9.5px] font-extrabold text-[#2563EB] shrink-0">
                                  Slide &amp; Tap
                                </span>
                              </div>
                              <DragScrollRow className="flex flex-row flex-nowrap overflow-x-auto gap-2 pb-1.5 -mx-0.5 px-0.5">
                                {replaceableIds.map((baseId) => {
                                  const baseProf = allBaseProfiles.find((p) => p.id === baseId);
                                  if (!baseProf) return null;
                                  const occupiedById = roster.replacements[baseId];
                                  const occupiedByDef = occupiedById
                                    ? SHOP_HOUSEMATES.find((h) => h.id === occupiedById)
                                    : null;
                                  const isSameSlot = replacedDefaultId === baseId;
                                  return (
                                    <button
                                      key={baseId}
                                      type="button"
                                      onClick={() => {
                                        sound.playPickup();
                                        onEquipShopHousemate?.(targetShopHm.id, baseId);
                                        setPickingSwapForId(null);
                                      }}
                                      className={`shrink-0 w-[84px] sm:w-[92px] rounded-xl border-2 p-1.5 flex flex-col items-center justify-between text-center cursor-pointer transition-all active:scale-95 ${
                                        isSameSlot
                                          ? 'bg-[#ECFDF5] border-[#059669] shadow-[0_2px_0_#05966966]'
                                          : occupiedByDef
                                            ? 'bg-[#FEF3C7] border-[#D97706]'
                                            : 'bg-white border-[#93C5FD] hover:border-[#2563EB]'
                                      }`}
                                    >
                                      <div className="pointer-events-none">
                                        <HousematePortrait profile={baseProf} className="w-9 h-9" />
                                      </div>
                                      <span className="mt-0.5 text-[10px] font-extrabold text-[#2B1B12] truncate w-full">
                                        {baseProf.name}
                                      </span>
                                      <span
                                        className={`mt-1 w-full py-0.5 px-1 rounded-md text-[8px] font-black truncate ${
                                          isSameSlot
                                            ? 'bg-[#059669] text-white'
                                            : occupiedByDef
                                              ? 'bg-[#F59E0B] text-white'
                                              : 'bg-[#DBEAFE] text-[#1E40AF]'
                                        }`}
                                      >
                                        {isSameSlot
                                          ? 'Equipped'
                                          : occupiedByDef
                                            ? occupiedByDef.name
                                            : 'Tap Swap'}
                                      </span>
                                    </button>
                                  );
                                })}
                              </DragScrollRow>
                            </div>
                          )}
                        </div>
                      )}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </section>
          </div>
        ) : (
          /* UNLOCKED MODULAR CHIBI EDITOR */
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* Slot Switcher Bar + Back to Wardrobe */}
            <div className="flex items-center justify-between gap-2 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] lg:px-5 py-1.5 sm:py-2 bg-[#F3E5CA] border-b border-[#DEC498] overflow-x-auto touch-pan-x shrink-0">
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setViewMode('wardrobe');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FFFDF8] hover:bg-[#FFF9EE] text-[#2B1B12] border-2 border-[#2B1B12] text-[11px] sm:text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                {inventory.characters.map((c, idx) => {
                  const active = c.id === draft.id;
                  const equippedSP = inventory.activeCustomId === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => selectSlot(c)}
                      className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-xl border-2 text-[11px] sm:text-xs font-extrabold whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#2B1B12] text-[#FFF9EE] border-[#2B1B12] shadow-[0_2px_0_#7C3AED]'
                          : 'bg-[#FFFDF8] hover:bg-[#FFF9EE] text-[#2B1B12] border-[#DEC498]'
                      }`}
                    >
                      <span>
                        #{idx + 1} {c.name}
                      </span>
                      {equippedSP && (
                        <span className="px-1.5 py-0.2 rounded-md bg-[#059669] text-white text-[9px] font-extrabold">
                          SP
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={!canAffordNext}
                onClick={handleUnlockSlot}
                className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] disabled:opacity-45 text-white border-2 border-[#2B1B12] text-[11px] sm:text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="sm:hidden">Slot ({nextCost.toLocaleString()}c)</span>
                <span className="hidden sm:inline">New Slot ({nextCost.toLocaleString()}c)</span>
              </button>
            </div>

            {/* Responsive Editor Stage: Portrait Mobile = compact top preview + spacious options + sticky bottom save; Landscape/Desktop = 2-col */}
            <div className="flex-1 min-h-0 flex flex-col md:grid md:grid-cols-[260px_1fr] lg:grid-cols-[300px_1fr] [@media(max-height:540px)]:grid [@media(max-height:540px)]:grid-cols-[204px_1fr] overflow-hidden">
              {/* Live Animated Preview Column (horizontal compact strip on mobile portrait, full left column on md+ / landscape) */}
              <div className="bg-gradient-to-b from-[#FBF2DF] to-[#F3E2BE] border-b md:border-b-0 md:border-r-2 [@media(max-height:540px)]:border-b-0 [@media(max-height:540px)]:border-r-2 border-[#DEC498] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] py-2 sm:p-3.5 md:p-4 flex flex-col justify-between gap-2 shrink-0 md:overflow-y-auto [@media(max-height:540px)]:overflow-y-auto">
                <div className="flex flex-row items-center gap-2.5 md:flex-col md:items-stretch [@media(max-height:540px)]:flex-col [@media(max-height:540px)]:items-stretch">
                  {/* Live Canvas Frame */}
                  <div className="w-[100px] sm:w-[116px] md:w-full [@media(max-height:540px)]:w-full shrink-0 rounded-2xl bg-[#FFFDF8] border-2 border-[#DEC498] p-1.5 sm:p-2">
                    <ChibiPreviewCanvas
                      config={draft}
                      direction={viewDir}
                      animMode={animMode}
                      className="w-[88px] h-[88px] sm:w-[100px] sm:h-[100px] md:w-[190px] md:h-[190px] [@media(max-height:540px)]:w-[104px] [@media(max-height:540px)]:h-[104px] aspect-square mx-auto block"
                    />
                  </div>

                  {/* Name + Orientation + Motion Controls */}
                  <div className="flex-1 min-w-0 space-y-1.5 md:space-y-2">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        maxLength={20}
                        value={draft.name}
                        onChange={(e) => updateDraft({ name: e.target.value })}
                        placeholder="Housemate Name"
                        className="flex-1 min-w-0 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl bg-[#FFFDF8] border-2 border-[#2B1B12] font-display text-xs sm:text-sm md:text-base font-bold text-[#2B1B12] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]"
                      />
                      <button
                        type="button"
                        onClick={handleRandomize}
                        title="Randomize look"
                        aria-label="Randomize look"
                        className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#FFFDF8] hover:bg-[#FEF3C7] border-2 border-[#2B1B12] flex items-center justify-center text-[#D97706] cursor-pointer shrink-0"
                      >
                        <Dices className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Orientation Buttons (Front / Back / Left / Right) */}
                    <div className="grid grid-cols-4 gap-1">
                      {(
                        [
                          { id: 'front', label: 'Front' },
                          { id: 'back', label: 'Back' },
                          { id: 'left', label: 'Left' },
                          { id: 'right', label: 'Right' },
                        ] as const
                      ).map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setViewDir(d.id)}
                          className={`py-1 rounded-lg border text-[10px] sm:text-[10.5px] font-extrabold cursor-pointer ${
                            viewDir === d.id
                              ? 'bg-[#2B1B12] text-[#FDE68A] border-[#2B1B12]'
                              : 'bg-[#F6E8CC] text-[#5A3F2D] border-[#DEC498]'
                          }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>

                    {/* Motion Toggle */}
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'idle', label: 'Idle', icon: RotateCw },
                          { id: 'walk', label: 'Walk', icon: Play },
                          { id: 'run', label: 'Sprint', icon: Sparkles },
                        ] as const
                      ).map(({ id, label }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setAnimMode(id)}
                          className={`py-1 rounded-lg border text-[10px] font-extrabold cursor-pointer ${
                            animMode === id
                              ? 'bg-[#7C3AED] text-white border-[#2B1B12]'
                              : 'bg-[#FFF9EE] text-[#6E513E] border-[#DEC498]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Desktop & Landscape Save & Equip Actions */}
                <div className="hidden md:block [@media(max-height:540px)]:block space-y-1.5">
                  <button
                    type="button"
                    onClick={handleSave}
                    className="ui-btn w-full py-2 [@media(max-height:540px)]:py-1.5 md:py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white font-display text-xs sm:text-sm md:text-base font-bold border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {savedNotice ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                    <span>{savedNotice ? 'Saved!' : 'Save Character'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      onSelectActiveCustom(
                        inventory.activeCustomId === draft.id ? null : draft.id,
                      );
                    }}
                    className={`w-full py-1.5 rounded-xl border-2 text-[10.5px] sm:text-xs font-extrabold cursor-pointer ${
                      inventory.activeCustomId === draft.id
                        ? 'bg-[#FEF3C7] text-[#92400E] border-[#D97706]'
                        : 'bg-[#FFFDF8] hover:bg-[#F3E5CA] text-[#2B1B12] border-[#DEC498]'
                    }`}
                  >
                    {inventory.activeCustomId === draft.id
                      ? 'Equipped in Single Player (Tap to Unequip)'
                      : 'Set as Default in Single Player'}
                  </button>
                </div>
              </div>

              {/* Right Part Categories + Options */}
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                {/* Category Tabs */}
                <div className="flex items-center gap-1 px-2.5 sm:px-4 py-1.5 sm:py-2 bg-[#EFE1C5] border-b border-[#DEC498] overflow-x-auto touch-pan-x shrink-0">
                  {(
                    [
                      { id: 'body', label: 'Body & Skin', icon: UserIcon },
                      { id: 'face', label: 'Face', icon: Smile },
                      { id: 'hair', label: 'Hair', icon: Sparkles },
                      { id: 'outfit', label: 'Outfits', icon: Shirt },
                      { id: 'accessories', label: 'Head & Shoes', icon: Crown },
                    ] as const
                  ).map(({ id, label, icon: Icon }) => {
                    const active = activeTab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setActiveTab(id);
                        }}
                        className={`inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border-2 text-[11px] sm:text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0 ${
                          active
                            ? 'bg-[#2B1B12] text-[#FFF9EE] border-[#2B1B12]'
                            : 'bg-[#FFFDF8] hover:bg-[#FFF9EE] text-[#5A3F2D] border-[#DEC498]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Scrollable Options */}
                <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-4 pb-4 md:pb-[max(1rem,env(safe-area-inset-bottom))]">
                  {activeTab === 'body' && (
                    <>
                      <div>
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E513E] mb-2">
                          Body Frame
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {BODY_TYPES.map((bt) => {
                            const active = draft.bodyType === bt.id;
                            return (
                              <button
                                key={bt.id}
                                type="button"
                                onClick={() => updateDraft({ bodyType: bt.id })}
                                className={`p-2.5 rounded-xl border-2 text-left cursor-pointer ${
                                  active
                                    ? 'bg-[#2B1B12] text-[#FFF9EE] border-[#2B1B12] shadow-[0_3px_0_#7C3AED]'
                                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498] hover:bg-[#F6E8CC]'
                                }`}
                              >
                                <div className="font-display text-sm font-bold">{bt.label}</div>
                                <div
                                  className={`text-[10px] font-bold ${
                                    active ? 'text-[#E7D5BA]' : 'text-[#6E513E]'
                                  }`}
                                >
                                  {bt.desc}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E513E] mb-2">
                          Skin Tone
                        </p>
                        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                          {SKIN_TONES.map((sk) => {
                            const active = draft.skinTone === sk.color;
                            return (
                              <button
                                key={sk.id}
                                type="button"
                                onClick={() => updateDraft({ skinTone: sk.color })}
                                title={sk.label}
                                className={`p-1.5 rounded-xl border-2 flex flex-col items-center gap-1 cursor-pointer ${
                                  active
                                    ? 'bg-[#EDE9FE] border-[#7C3AED]'
                                    : 'bg-[#FFFDF8] border-[#DEC498]'
                                }`}
                              >
                                <span
                                  className="w-7 h-7 rounded-full border-2 border-[#2B1B12]"
                                  style={{ backgroundColor: sk.color }}
                                />
                                <span className="text-[9.5px] font-extrabold text-[#2B1B12] truncate w-full text-center">
                                  {sk.label}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}

                  {activeTab === 'face' && (
                    <>
                      <div>
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E513E] mb-2">
                          Eye Style
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {EYE_STYLES.map((es) => (
                            <button
                              key={es.id}
                              type="button"
                              onClick={() => updateDraft({ eyeStyle: es.id })}
                              className={`py-2 px-3 rounded-xl border-2 text-xs font-extrabold cursor-pointer ${
                                draft.eyeStyle === es.id
                                  ? 'bg-[#2B1B12] text-[#FDE68A] border-[#2B1B12]'
                                  : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                              }`}
                            >
                              {es.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E513E] mb-2">
                          Eye Color
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {EYE_COLORS.map((col) => (
                            <button
                              key={col}
                              type="button"
                              onClick={() => updateDraft({ eyeColor: col })}
                              aria-label={`Eye color ${col}`}
                              className={`w-8 h-8 rounded-full border-2 cursor-pointer ${
                                draft.eyeColor === col
                                  ? 'ring-2 ring-[#7C3AED] ring-offset-2 border-[#2B1B12] scale-110'
                                  : 'border-[#2B1B12]'
                              }`}
                              style={{ backgroundColor: col }}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E513E] mb-1.5">
                            Eyebrows &amp; Lashes
                          </p>
                          <div className="grid grid-cols-2 gap-1.5 mb-2">
                            {BROW_STYLES.map((bs) => (
                              <button
                                key={bs.id}
                                type="button"
                                onClick={() => updateDraft({ browStyle: bs.id })}
                                className={`py-1.5 px-2 rounded-xl border-2 text-[11px] font-extrabold cursor-pointer ${
                                  draft.browStyle === bs.id
                                    ? 'bg-[#2B1B12] text-[#FDE68A] border-[#2B1B12]'
                                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                                }`}
                              >
                                {bs.label}
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => updateDraft({ lashes: !draft.lashes })}
                            className={`w-full py-1.5 rounded-xl border-2 text-xs font-extrabold cursor-pointer ${
                              draft.lashes
                                ? 'bg-[#EC4899] text-white border-[#2B1B12]'
                                : 'bg-[#FFFDF8] text-[#5A3F2D] border-[#DEC498]'
                            }`}
                          >
                            {draft.lashes ? 'Eyelashes: ON' : 'Eyelashes: OFF'}
                          </button>
                        </div>

                        <div>
                          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E513E] mb-1.5">
                            Blush &amp; Cheek Extra
                          </p>
                          <div className="grid grid-cols-2 gap-1.5 mb-2">
                            {BLUSH_OPTIONS.map((bl) => (
                              <button
                                key={bl.id}
                                type="button"
                                onClick={() => updateDraft({ blush: bl.id })}
                                className={`py-1.5 px-2 rounded-xl border-2 text-[11px] font-extrabold cursor-pointer ${
                                  draft.blush === bl.id
                                    ? 'bg-[#D92654] text-white border-[#2B1B12]'
                                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                                }`}
                              >
                                {bl.label}
                              </button>
                            ))}
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {CHEEK_EXTRA_OPTIONS.map((ce) => (
                              <button
                                key={ce.id}
                                type="button"
                                onClick={() => updateDraft({ cheekExtra: ce.id })}
                                className={`py-1.5 px-2 rounded-xl border-2 text-[10.5px] font-extrabold cursor-pointer ${
                                  draft.cheekExtra === ce.id
                                    ? 'bg-[#2B1B12] text-[#FDE68A] border-[#2B1B12]'
                                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                                }`}
                              >
                                {ce.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div>
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E513E] mb-1.5">
                          Facial Hair
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                          {FACIAL_HAIR_OPTIONS.map((fh) => (
                            <button
                              key={fh.id}
                              type="button"
                              onClick={() => updateDraft({ facialHair: fh.id })}
                              className={`py-1.5 px-2 rounded-xl border-2 text-[11px] font-extrabold cursor-pointer ${
                                draft.facialHair === fh.id
                                  ? 'bg-[#2B1B12] text-[#FDE68A] border-[#2B1B12]'
                                  : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                              }`}
                            >
                              {fh.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {activeTab === 'hair' && (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft({
                              hairGroup: 'girl',
                              hairStyle: GIRL_HAIRSTYLES[0].id,
                            })
                          }
                          className={`py-2 rounded-xl border-2 text-xs font-extrabold cursor-pointer ${
                            draft.hairGroup === 'girl'
                              ? 'bg-[#EC4899] text-white border-[#2B1B12]'
                              : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                          }`}
                        >
                          Girl Hairstyles ({GIRL_HAIRSTYLES.length})
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft({
                              hairGroup: 'boy',
                              hairStyle: BOY_HAIRSTYLES[0].id,
                            })
                          }
                          className={`py-2 rounded-xl border-2 text-xs font-extrabold cursor-pointer ${
                            draft.hairGroup === 'boy'
                              ? 'bg-[#2563EB] text-white border-[#2B1B12]'
                              : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                          }`}
                        >
                          Boy Hairstyles ({BOY_HAIRSTYLES.length})
                        </button>
                      </div>

                      <div>
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E513E] mb-1.5">
                          Hair Color
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {HAIR_COLORS.map((col) => (
                            <button
                              key={col}
                              type="button"
                              onClick={() => updateDraft({ hairColor: col })}
                              aria-label={`Hair color ${col}`}
                              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 cursor-pointer ${
                                draft.hairColor === col
                                  ? 'ring-2 ring-[#7C3AED] ring-offset-2 border-[#2B1B12] scale-110'
                                  : 'border-[#2B1B12]'
                              }`}
                              style={{ backgroundColor: col }}
                            />
                          ))}
                        </div>
                      </div>

                      <div>
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E513E] mb-1.5">
                          Style
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {hairPool.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => updateDraft({ hairStyle: item.id })}
                              className={`py-2 px-2.5 rounded-xl border-2 text-xs font-extrabold text-left truncate cursor-pointer ${
                                draft.hairStyle === item.id
                                  ? 'bg-[#2B1B12] text-[#FDE68A] border-[#2B1B12]'
                                  : 'bg-[#FFFDF8] hover:bg-[#F6E8CC] text-[#2B1B12] border-[#DEC498]'
                              }`}
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {activeTab === 'outfit' && (
                    <>
                      <div className="grid grid-cols-4 gap-1.5">
                        {(
                          [
                            { id: 'top', label: 'Tops', first: TOP_STYLES[0].id },
                            { id: 'jacket', label: 'Jackets', first: JACKET_STYLES[0].id },
                            { id: 'polo', label: 'Polos', first: POLO_STYLES[0].id },
                            { id: 'dress', label: 'Dresses', first: DRESS_STYLES[0].id },
                          ] as const
                        ).map((cat) => (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() =>
                              updateDraft({ topCategory: cat.id, topStyle: cat.first })
                            }
                            className={`py-1.5 rounded-xl border-2 text-[11px] font-extrabold cursor-pointer ${
                              draft.topCategory === cat.id
                                ? 'bg-[#D92654] text-white border-[#2B1B12]'
                                : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                            }`}
                          >
                            {cat.label}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E513E] mb-1.5">
                            Primary Color
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {OUTFIT_COLORS.map((col) => (
                              <button
                                key={col}
                                type="button"
                                onClick={() => updateDraft({ topColor: col })}
                                aria-label={`Primary outfit color ${col}`}
                                className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                                  draft.topColor === col
                                    ? 'ring-2 ring-[#7C3AED] ring-offset-2 border-[#2B1B12] scale-110'
                                    : 'border-[#2B1B12]'
                                }`}
                                style={{ backgroundColor: col }}
                              />
                            ))}
                          </div>
                        </div>

                        <div>
                          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E513E] mb-1.5">
                            Accent / Trim Color
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {OUTFIT_COLORS.map((col) => (
                              <button
                                key={col}
                                type="button"
                                onClick={() => updateDraft({ topAccentColor: col })}
                                aria-label={`Accent color ${col}`}
                                className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                                  draft.topAccentColor === col
                                    ? 'ring-2 ring-[#D92654] ring-offset-2 border-[#2B1B12] scale-110'
                                    : 'border-[#2B1B12]'
                                }`}
                                style={{ backgroundColor: col }}
                              />
                            ))}
                          </div>
                        </div>
                      </div>

                      {draft.topCategory !== 'dress' && (
                        <div>
                          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E513E] mb-1.5">
                            Pants / Shorts Color
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {PANTS_COLORS.map((col) => (
                              <button
                                key={col}
                                type="button"
                                onClick={() => updateDraft({ bottomColor: col })}
                                aria-label={`Bottom color ${col}`}
                                className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                                  draft.bottomColor === col
                                    ? 'ring-2 ring-[#7C3AED] ring-offset-2 border-[#2B1B12] scale-110'
                                    : 'border-[#2B1B12]'
                                }`}
                                style={{ backgroundColor: col }}
                              />
                            ))}
                          </div>
                        </div>
                      )}

                      <div>
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E513E] mb-1.5">
                          Design ({outfitPool.length})
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {outfitPool.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => updateDraft({ topStyle: item.id })}
                              className={`py-2 px-2.5 rounded-xl border-2 text-xs font-extrabold text-left truncate cursor-pointer ${
                                draft.topStyle === item.id
                                  ? 'bg-[#2B1B12] text-[#FDE68A] border-[#2B1B12]'
                                  : 'bg-[#FFFDF8] hover:bg-[#F6E8CC] text-[#2B1B12] border-[#DEC498]'
                              }`}
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {activeTab === 'accessories' && (
                    <>
                      <div>
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E513E] mb-1.5">
                          Headwear
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 mb-2.5">
                          {HEADWEAR_STYLES.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => updateDraft({ headwear: item.id })}
                              className={`py-2 px-2.5 rounded-xl border-2 text-xs font-extrabold text-left truncate cursor-pointer ${
                                draft.headwear === item.id
                                  ? 'bg-[#2B1B12] text-[#FDE68A] border-[#2B1B12]'
                                  : 'bg-[#FFFDF8] hover:bg-[#F6E8CC] text-[#2B1B12] border-[#DEC498]'
                              }`}
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>
                        {draft.headwear !== 'none' && (
                          <div className="flex flex-wrap gap-1.5">
                            {OUTFIT_COLORS.map((col) => (
                              <button
                                key={col}
                                type="button"
                                onClick={() => updateDraft({ headwearColor: col })}
                                aria-label={`Headwear color ${col}`}
                                className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                                  draft.headwearColor === col
                                    ? 'ring-2 ring-[#7C3AED] ring-offset-2 border-[#2B1B12] scale-110'
                                    : 'border-[#2B1B12]'
                                }`}
                                style={{ backgroundColor: col }}
                              />
                            ))}
                          </div>
                        )}
                      </div>

                      <div>
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E513E] mb-1.5">
                          Shoes
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 mb-2.5">
                          {SHOES_STYLES.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => updateDraft({ shoesStyle: item.id })}
                              className={`py-2 px-2.5 rounded-xl border-2 text-xs font-extrabold text-left truncate cursor-pointer ${
                                draft.shoesStyle === item.id
                                  ? 'bg-[#2B1B12] text-[#FDE68A] border-[#2B1B12]'
                                  : 'bg-[#FFFDF8] hover:bg-[#F6E8CC] text-[#2B1B12] border-[#DEC498]'
                              }`}
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {SHOE_COLORS.map((col) => (
                            <button
                              key={col}
                              type="button"
                              onClick={() => updateDraft({ shoesColor: col })}
                              aria-label={`Shoe color ${col}`}
                              className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                                draft.shoesColor === col
                                  ? 'ring-2 ring-[#7C3AED] ring-offset-2 border-[#2B1B12] scale-110'
                                  : 'border-[#2B1B12]'
                              }`}
                              style={{ backgroundColor: col }}
                            />
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Mobile Portrait Sticky Bottom Save & Equip Bar */}
            <div className="md:hidden [@media(max-height:540px)]:hidden flex items-center gap-2 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] bg-[#F7E8CC] border-t-2 border-[#E5CFA9] shrink-0">
              <button
                type="button"
                onClick={handleSave}
                className="ui-btn flex-1 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white font-display text-sm font-bold border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {savedNotice ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                <span>{savedNotice ? 'Saved!' : 'Save Character'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onSelectActiveCustom(inventory.activeCustomId === draft.id ? null : draft.id);
                }}
                className={`px-3 py-2.5 rounded-xl border-2 text-xs font-extrabold whitespace-nowrap cursor-pointer ${
                  inventory.activeCustomId === draft.id
                    ? 'bg-[#FEF3C7] text-[#92400E] border-[#D97706]'
                    : 'bg-[#FFFDF8] hover:bg-[#F3E5CA] text-[#2B1B12] border-[#2B1B12]'
                }`}
              >
                {inventory.activeCustomId === draft.id ? 'Equipped (SP)' : 'Use in SP'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
