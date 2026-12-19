import {
  ArrowLeft,
  Check,
  Coins,
  Crown,
  Dices,
  Lock,
  Palette,
  Play,
  Plus,
  RotateCw,
  Save,
  Shirt,
  ShoppingBag,
  Smile,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  applyEquippedSkinToProfile,
  HOUSEMATE_PROFILES,
  NPC_PROFILES,
  SHOP_SKINS,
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
import { sound } from '../game/sound';
import type { Direction, SkinInventory } from '../game/types';
import { HousemateFigure, JeoFigure, RonnieFigure } from './CharacterAvatar';
import { CoinBadge } from './CoinBadge';
import type { ShopCharacterTab } from './IntroScreens';

interface CustomizationModalProps {
  open: boolean;
  coins: number;
  inventory: CustomCharacterInventory;
  skinInventory: SkinInventory;
  onClose: () => void;
  onBuySlot: () => boolean;
  onSaveCharacter: (cfg: CustomCharacterConfig) => void;
  onSelectActiveCustom: (id: string | null) => void;
  onEquipSkin: (housemateId: string, skinId: string | null) => void;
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
}: {
  config: CustomCharacterConfig;
  direction: Direction;
  animMode: 'idle' | 'walk' | 'run';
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
      className="w-[180px] h-[180px] sm:w-[210px] sm:h-[210px] mx-auto block"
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
]);

interface WardrobeHousemate {
  id: string;
  name: string;
  roleLabel: string;
  accent: string;
}

function buildWardrobeHousemates(): WardrobeHousemate[] {
  const baseAll = [...HOUSEMATE_PROFILES, ...NPC_PROFILES];
  const entries: WardrobeHousemate[] = [
    { id: 'ronnie', name: 'Ronnie', roleLabel: 'Player', accent: '#D92654' },
    { id: 'jeo', name: 'Jeo', roleLabel: 'Guard', accent: '#B91C1C' },
    ...baseAll.map((p) => ({
      id: p.id,
      name: p.name,
      roleLabel: HOUSEMATE_PROFILES.some((h) => h.id === p.id) ? 'Housemate' : 'Boy Cast',
      accent: p.accent ?? '#7C3AED',
    })),
  ];
  // Show housemates that have purchasable skins first so skins are right at the top
  return entries.sort((a, b) => {
    const aHas = SHOP_SKINS.some((s) => s.housemateId === a.id) ? 0 : 1;
    const bHas = SHOP_SKINS.some((s) => s.housemateId === b.id) ? 0 : 1;
    return aHas - bHas;
  });
}

export function CustomizationModal({
  open,
  coins,
  inventory,
  skinInventory,
  onClose,
  onBuySlot,
  onSaveCharacter,
  onSelectActiveCustom,
  onEquipSkin,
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
  const pendingOpenNewRef = useRef<boolean>(false);
  const prevCharCountRef = useRef<number>(inventory.characters.length);
  const wardrobeHousemates = useMemo(() => buildWardrobeHousemates(), []);

  // Always land on Wardrobe Hub when modal opens
  useEffect(() => {
    if (open) {
      setViewMode('wardrobe');
      setSavedNotice(false);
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
      allBaseProfiles.find((p) => p.id === housemateId) ?? HOUSEMATE_PROFILES[0];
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
        <header className="flex items-center justify-between gap-2 pl-[max(0.9rem,env(safe-area-inset-left))] pr-[max(0.9rem,env(safe-area-inset-right))] pt-[max(0.5rem,env(safe-area-inset-top))] pb-2.5 lg:px-5 lg:py-3 border-b-2 border-[#E5CFA9] bg-[#F7E8CC] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#7C3AED] border-2 border-[#2B1B12] flex items-center justify-center text-white shrink-0">
              <Palette className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="customizer-title"
                className="font-display text-lg sm:text-xl font-bold text-[#2B1B12] leading-tight truncate"
              >
                {viewMode === 'editor' ? 'Custom Chibi Editor' : 'Customize Wardrobe'}
              </h2>
              <p className="text-[10.5px] sm:text-[11px] font-bold text-[#6E513E] truncate">
                {viewMode === 'editor'
                  ? 'Save your custom look for Single Player & Multiplayer'
                  : 'Manage Your Custom characters & equip Housemate skins'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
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
          <div className="flex-1 min-h-0 overflow-y-auto pl-[max(0.9rem,env(safe-area-inset-left))] pr-[max(0.9rem,env(safe-area-inset-right))] py-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:p-5 space-y-5">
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

              <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1">
                {inventory.characters.map((c, idx) => {
                  const isActiveSp = inventory.activeCustomId === c.id;
                  return (
                    <div
                      key={c.id}
                      className={`w-[138px] sm:w-[152px] shrink-0 rounded-2xl border-[2.5px] p-2.5 flex flex-col items-center justify-between text-center transition-all ${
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
                        <div className="rounded-xl bg-[#FBF2DF] border border-[#E5CFA9] w-full py-1 group-hover:bg-[#F3E5CA]">
                          <MiniCustomPreview config={c} />
                        </div>
                        <p className="mt-1.5 font-display text-xs sm:text-sm font-bold text-[#2B1B12] truncate w-full">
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
                    <Coins className="w-3 h-3 text-[#D97706]" />
                    <span>{nextCost.toLocaleString()}</span>
                  </span>
                </button>
              </div>
            </section>

            {/* SECTION 2: HOUSEMATES (1 ROW PER HOUSEMATE) */}
            <section className="space-y-2.5 pt-2 border-t-2 border-[#E5CFA9]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEF3C7] border border-[#D97706] text-[10px] font-extrabold uppercase tracking-wider text-[#92400E]">
                    <Shirt className="w-3 h-3" />
                    <span>Housemates</span>
                  </span>
                  <span className="text-xs font-extrabold text-[#6E513E]">
                    Equip Skins per Housemate
                  </span>
                </div>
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

              <div className="space-y-2.5">
                {wardrobeHousemates.map((hm) => {
                  const hmSkins = SHOP_SKINS.filter((s) => s.housemateId === hm.id);
                  const equippedId = skinInventory.equippedByHousemate[hm.id] ?? null;
                  const equippedSkinObj = equippedId
                    ? hmSkins.find((s) => s.id === equippedId) ?? null
                    : null;
                  const classicActive = equippedId === null;
                  const hasLockedShopSkins = hmSkins.some((s) => !ownedSkinSet.has(s.id));
                  const shopTab: ShopCharacterTab = SKIN_TAB_IDS.has(hm.id)
                    ? (hm.id as ShopCharacterTab)
                    : 'all';

                  return (
                    <div
                      key={hm.id}
                      className="rounded-2xl bg-[#FFFDF8] border-2 border-[#DEC498] p-2.5 sm:p-3 flex flex-col sm:flex-row sm:items-center gap-2.5"
                    >
                      {/* Housemate Row Header */}
                      <div className="sm:w-[136px] shrink-0 flex sm:flex-col items-center sm:items-start justify-between gap-1">
                        <div className="min-w-0">
                          <h3 className="font-display text-sm sm:text-base font-bold text-[#2B1B12] leading-tight truncate">
                            {hm.name}
                          </h3>
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#8A6D55]">
                            {hm.roleLabel}
                          </p>
                          <p className="text-[10.5px] font-bold text-[#059669] truncate max-w-[160px] sm:max-w-[132px]">
                            {equippedSkinObj ? equippedSkinObj.name : 'Classic'}
                          </p>
                        </div>

                        {hasLockedShopSkins && (
                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              onOpenShop(shopTab);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FEF3C7] hover:bg-[#FDE68A] border border-[#D97706] text-[10px] font-extrabold text-[#92400E] cursor-pointer shrink-0"
                          >
                            <ShoppingBag className="w-3 h-3" />
                            <span>+ Shop</span>
                          </button>
                        )}
                      </div>

                      {/* Horizontal Skin Strip */}
                      <div className="flex-1 min-w-0 flex items-stretch gap-2 overflow-x-auto pb-0.5">
                        {/* Classic Default Card */}
                        <button
                          type="button"
                          onClick={() => onEquipSkin(hm.id, null)}
                          className={`w-[104px] sm:w-[112px] shrink-0 rounded-xl border-2 p-2 flex flex-col items-center justify-between text-center cursor-pointer transition-all ${
                            classicActive
                              ? 'bg-[#ECFDF5] border-[#059669] shadow-[0_2px_0_#059669]'
                              : 'bg-[#FBF2E1] hover:bg-[#F3E5CA] border-[#DEC498]'
                          }`}
                        >
                          <div className="relative w-[58px] h-[72px] sm:w-[66px] sm:h-[80px] flex items-center justify-center">
                            <div
                              aria-hidden="true"
                              className="absolute bottom-1 w-10 h-2 rounded-full bg-[#D6A66D]/50"
                            />
                            {renderHousemateThumb(hm.id, null)}
                          </div>
                          <span className="mt-1 text-[10.5px] font-extrabold text-[#2B1B12] truncate w-full">
                            Classic
                          </span>
                          <span
                            className={`mt-1 w-full py-0.5 rounded-md text-[9.5px] font-extrabold inline-flex items-center justify-center gap-0.5 ${
                              classicActive
                                ? 'bg-[#059669] text-white'
                                : 'bg-[#E9DAC0] text-[#5A3F2D]'
                            }`}
                          >
                            {classicActive ? (
                              <>
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                                <span>Equipped</span>
                              </>
                            ) : (
                              <span>Equip</span>
                            )}
                          </span>
                        </button>

                        {/* Owned Skins First (Clickable to Equip) */}
                        {hmSkins
                          .filter((s) => ownedSkinSet.has(s.id))
                          .map((skin) => {
                            const isEq = equippedId === skin.id;
                            return (
                              <button
                                key={skin.id}
                                type="button"
                                onClick={() => onEquipSkin(hm.id, skin.id)}
                                className={`w-[104px] sm:w-[112px] shrink-0 rounded-xl border-2 p-2 flex flex-col items-center justify-between text-center cursor-pointer transition-all ${
                                  isEq
                                    ? 'bg-[#ECFDF5] border-[#059669] shadow-[0_2px_0_#059669]'
                                    : 'bg-[#FFFDF8] hover:bg-[#EFF6FF] border-[#244EC2]/50'
                                }`}
                              >
                                <div className="relative w-[58px] h-[72px] sm:w-[66px] sm:h-[80px] flex items-center justify-center">
                                  <div
                                    aria-hidden="true"
                                    className="absolute bottom-1 w-10 h-2 rounded-full bg-[#D6A66D]/50"
                                  />
                                  {renderHousemateThumb(hm.id, skin.id)}
                                </div>
                                <span className="mt-1 text-[10.5px] font-extrabold text-[#2B1B12] truncate w-full">
                                  {skin.name}
                                </span>
                                <span
                                  className={`mt-1 w-full py-0.5 rounded-md text-[9.5px] font-extrabold inline-flex items-center justify-center gap-0.5 ${
                                    isEq
                                      ? 'bg-[#059669] text-white'
                                      : 'bg-[#244EC2] text-white'
                                  }`}
                                >
                                  {isEq ? (
                                    <>
                                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                                      <span>Equipped</span>
                                    </>
                                  ) : (
                                    <span>Equip</span>
                                  )}
                                </span>
                              </button>
                            );
                          })}

                        {/* Unpurchased Skins (Jump to Shop to buy) */}
                        {hmSkins
                          .filter((s) => !ownedSkinSet.has(s.id))
                          .map((skin) => (
                            <button
                              key={skin.id}
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                onOpenShop(shopTab);
                              }}
                              className="w-[104px] sm:w-[112px] shrink-0 rounded-xl border-2 border-dashed border-[#C7B089] bg-[#F6ECDA]/70 hover:bg-[#FEF3C7]/70 p-2 flex flex-col items-center justify-between text-center cursor-pointer transition-all opacity-80 hover:opacity-100"
                            >
                              <div className="relative w-[58px] h-[72px] sm:w-[66px] sm:h-[80px] flex items-center justify-center">
                                <div
                                  aria-hidden="true"
                                  className="absolute bottom-1 w-10 h-2 rounded-full bg-[#D6A66D]/35"
                                />
                                {renderHousemateThumb(hm.id, skin.id)}
                                <span className="absolute top-0 right-0 w-5 h-5 rounded-full bg-[#2B1B12] text-[#FDE68A] flex items-center justify-center">
                                  <Lock className="w-2.5 h-2.5" />
                                </span>
                              </div>
                              <span className="mt-1 text-[10.5px] font-extrabold text-[#5A3F2D] truncate w-full">
                                {skin.name}
                              </span>
                              <span className="mt-1 w-full py-0.5 rounded-md bg-[#E7D8B9] text-[#5A3F2D] text-[9.5px] font-extrabold inline-flex items-center justify-center gap-0.5 tabular-nums">
                                <Coins className="w-2.5 h-2.5 text-[#D97706]" />
                                <span>{skin.price.toLocaleString()}</span>
                              </span>
                            </button>
                          ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        ) : (
          /* UNLOCKED MODULAR CHIBI EDITOR */
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* Slot Switcher Bar + Back to Wardrobe */}
            <div className="flex items-center justify-between gap-2 px-3 sm:px-5 py-2 bg-[#F3E5CA] border-b border-[#DEC498] overflow-x-auto shrink-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setViewMode('wardrobe');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FFFDF8] hover:bg-[#FFF9EE] text-[#2B1B12] border-2 border-[#2B1B12] text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0"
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
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border-2 text-xs font-extrabold whitespace-nowrap cursor-pointer ${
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
                className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] disabled:opacity-45 text-white border-2 border-[#2B1B12] text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Slot ({nextCost.toLocaleString()}c)</span>
              </button>
            </div>

            {/* Main 2-Column Stage */}
            <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[260px_1fr] lg:grid-cols-[300px_1fr] overflow-hidden">
              {/* Left Live Animated Preview Column */}
              <div className="bg-gradient-to-b from-[#FBF2DF] to-[#F3E2BE] border-b md:border-b-0 md:border-r-2 border-[#DEC498] p-3 sm:p-4 flex flex-col justify-between gap-2.5 shrink-0">
                <div className="space-y-2">
                  {/* Name Input */}
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      maxLength={20}
                      value={draft.name}
                      onChange={(e) => updateDraft({ name: e.target.value })}
                      placeholder="Housemate Name"
                      className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-[#FFFDF8] border-2 border-[#2B1B12] font-display text-sm sm:text-base font-bold text-[#2B1B12] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]"
                    />
                    <button
                      type="button"
                      onClick={handleRandomize}
                      title="Randomize look"
                      aria-label="Randomize look"
                      className="w-9 h-9 rounded-xl bg-[#FFFDF8] hover:bg-[#FEF3C7] border-2 border-[#2B1B12] flex items-center justify-center text-[#D97706] cursor-pointer shrink-0"
                    >
                      <Dices className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Live Canvas */}
                  <div className="rounded-2xl bg-[#FFFDF8] border-2 border-[#DEC498] py-2 px-2">
                    <ChibiPreviewCanvas
                      config={draft}
                      direction={viewDir}
                      animMode={animMode}
                    />

                    {/* Orientation Buttons (Front / Back / Left / Right) */}
                    <div className="mt-1 grid grid-cols-4 gap-1">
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
                          className={`py-1 rounded-lg border text-[10.5px] font-extrabold cursor-pointer ${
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
                    <div className="mt-1 grid grid-cols-3 gap-1">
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

                {/* Save & Equip Actions */}
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={handleSave}
                    className="ui-btn w-full py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white font-display text-sm sm:text-base font-bold border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] flex items-center justify-center gap-1.5 cursor-pointer"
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
                    className={`w-full py-1.5 rounded-xl border-2 text-xs font-extrabold cursor-pointer ${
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
                <div className="flex items-center gap-1 px-3 sm:px-4 py-2 bg-[#EFE1C5] border-b border-[#DEC498] overflow-x-auto shrink-0">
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
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 text-xs font-extrabold whitespace-nowrap cursor-pointer ${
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
                <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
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
          </div>
        )}
      </div>
    </div>
  );
}
