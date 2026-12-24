import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Crown,
  Dices,
  Lock,
  Sparkles,
  X,
} from 'lucide-react';
import type { Direction, HousemateSkin } from '../game/types';
import type { ShopHousemateDef } from '../game/newHousemates';
import type { BagItemId } from '../game/bagItems';
import { HOUSE_SHOP_ITEMS } from '../game/bagItems';
import type { SagaBoosterId } from '../game/sagaBoosters';
import { SAGA_BOOSTER_SHOP_ITEMS } from '../game/sagaBoosters';
import { SKIN_RARITY_META } from '../game/config';
import { HouseRenderer } from '../game/renderer';
import { BagItemIcon, SagaBoosterIcon } from './SagaBoosterIcons';
import { GameCoinIcon } from './CoinBadge';

const POV_ORDER: Direction[] = ['front', 'right', 'back', 'left'];

let sharedPreviewRenderer: HouseRenderer | null = null;
function getPreviewRenderer(): HouseRenderer {
  if (!sharedPreviewRenderer) {
    sharedPreviewRenderer = new HouseRenderer();
  }
  return sharedPreviewRenderer;
}

export interface CharacterPovCanvasProps {
  characterId: string;
  skinId?: string;
  direction: Direction;
  width?: number;
  height?: number;
  maxScale?: number;
  animate?: boolean;
  className?: string;
}

/**
 * Live hi-DPI canvas using the exact in-game HouseRenderer.drawCastChibi.
 * Uses exact vertical bounds (head/hats/horns reach ~-80, feet/shadow sit ~+16)
 * so the FULL chibi is always centered and NEVER clipped on any screen size,
 * and omits any extra duplicate ground shadow.
 */
export function CharacterPovCanvas({
  characterId,
  skinId,
  direction,
  width = 220,
  height = 220,
  maxScale = 2.15,
  animate = true,
  className = '',
}: CharacterPovCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2.5, Math.max(1.5, window.devicePixelRatio || 1.5));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    // Safe bounding box for every cast member including tall crowns, hats, horns, wings & hair buns
    const LOGICAL_TOP = 84;
    const LOGICAL_BOTTOM = 18;
    const LOGICAL_H = LOGICAL_TOP + LOGICAL_BOTTOM; // 102
    const LOGICAL_W = skinId === 'lans-divine-savior' ? 106 : 80;
    const fitScale = Math.min(
      maxScale,
      (height * 0.9) / LOGICAL_H,
      (width * 0.9) / LOGICAL_W,
    );
    const drawY = Math.round(height / 2 + ((LOGICAL_TOP - LOGICAL_BOTTOM) / 2) * fitScale);

    const renderer = getPreviewRenderer();
    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = animate ? Math.max(0, (now - start) / 1000) : 0.2;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      renderer.drawCastChibi(
        ctx,
        characterId,
        width / 2,
        drawY,
        direction,
        t,
        false,
        fitScale,
        skinId,
        false,
      );
      ctx.restore();

      if (animate) {
        raf = requestAnimationFrame(draw);
      }
    };

    draw(start);
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [characterId, skinId, direction, width, height, maxScale, animate]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: '100%',
        maxWidth: width,
        aspectRatio: `${width} / ${height}`,
        height: 'auto',
      }}
      className={`block shrink-0 pointer-events-none select-none ${className}`}
    />
  );
}

/**
 * Full-bleed character stage with integrated left/right `<` `>` POV controls
 * and horizontal drag-swipe — NO text orientation bar.
 */
export function InteractivePovStage({
  characterId,
  skinId,
  direction,
  onDirectionChange,
  height = 230,
  width = 230,
  maxScale = 2.15,
  topRightBadge,
}: {
  characterId: string;
  skinId?: string;
  direction: Direction;
  onDirectionChange: (dir: Direction) => void;
  height?: number;
  width?: number;
  maxScale?: number;
  topRightBadge?: React.ReactNode;
}) {
  const dragStartXRef = useRef<number | null>(null);

  const rotateBy = (delta: number) => {
    const idx = POV_ORDER.indexOf(direction);
    const next = POV_ORDER[(idx + delta + POV_ORDER.length) % POV_ORDER.length];
    onDirectionChange(next);
  };

  return (
    <div
      onPointerDown={(e) => {
        dragStartXRef.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (dragStartXRef.current === null) return;
        const dx = e.clientX - dragStartXRef.current;
        dragStartXRef.current = null;
        if (Math.abs(dx) >= 24) {
          rotateBy(dx > 0 ? -1 : 1);
        }
      }}
      onPointerCancel={() => {
        dragStartXRef.current = null;
      }}
      className="relative w-full flex items-center justify-center select-none touch-pan-y cursor-grab active:cursor-grabbing"
    >
      {/* Subtle radial spotlight behind character directly on card surface */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0) 64%)',
        }}
      />

      {topRightBadge && (
        <div className="absolute top-0 right-0 z-10 pointer-events-none">
          {topRightBadge}
        </div>
      )}

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          rotateBy(-1);
        }}
        aria-label="Previous angle"
        className="absolute left-0 top-1/2 -translate-y-1/2 z-20 p-2 bg-transparent border-0 shadow-none text-[#2B1B12]/75 hover:text-[#2B1B12] hover:scale-115 active:scale-95 flex items-center justify-center transition-all cursor-pointer"
      >
        <ChevronLeft size={28} strokeWidth={2.75} />
      </button>

      <CharacterPovCanvas
        characterId={characterId}
        skinId={skinId}
        direction={direction}
        width={width}
        height={height}
        maxScale={maxScale}
        animate
        className="relative z-10"
      />

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          rotateBy(1);
        }}
        aria-label="Next angle"
        className="absolute right-0 top-1/2 -translate-y-1/2 z-20 p-2 bg-transparent border-0 shadow-none text-[#2B1B12]/75 hover:text-[#2B1B12] hover:scale-115 active:scale-95 flex items-center justify-center transition-all cursor-pointer"
      >
        <ChevronRight size={28} strokeWidth={2.75} />
      </button>
    </div>
  );
}

export interface RoletaRarityPreviewItem {
  label: string;
  odds: string;
  icon: React.ReactNode;
}

export type PreviewModalPayload =
  | {
      kind: 'skin';
      skin: HousemateSkin;
      owned: boolean;
      equipped: boolean;
      canAfford: boolean;
      oddsText?: string;
    }
  | {
      kind: 'housemate';
      housemate: ShopHousemateDef;
      owned: boolean;
      active: boolean;
      canAfford: boolean;
    }
  | {
      kind: 'bagItem';
      itemId: BagItemId;
      ownedCount: number;
      price: number;
      canAfford: boolean;
      oddsText?: string;
      showBuy?: boolean;
    }
  | {
      kind: 'sagaBooster';
      boosterId: SagaBoosterId;
      ownedCount: number;
      oddsText?: string;
    }
  | {
      kind: 'coins';
      amount: number;
      label: string;
      oddsText?: string;
    }
  | {
      kind: 'roletaGroup';
      title: string;
      rarityLabel: string;
      totalOdds: string;
      borderColor: string;
      labelColor: string;
      cardBg: string;
      items: RoletaRarityPreviewItem[];
    };

export function ItemPreviewModal({
  payload,
  onClose,
  onBuySkin,
  onEquipSkin,
  onGoToRoleta,
  onOpenBadges,
  summonSheaCount = 0,
  onBuyHousemate,
  onBuyBagItem,
}: {
  payload: PreviewModalPayload | null;
  onClose: () => void;
  onBuySkin?: (skin: HousemateSkin) => void;
  onEquipSkin?: (skin: HousemateSkin) => void;
  onGoToRoleta?: () => void;
  onOpenBadges?: () => void;
  summonSheaCount?: number;
  onBuyHousemate?: (hm: ShopHousemateDef) => void;
  onBuyBagItem?: (itemId: BagItemId) => void;
}) {
  const [direction, setDirection] = useState<Direction>('front');

  useEffect(() => {
    setDirection('front');
  }, [payload]);

  useEffect(() => {
    if (!payload) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [payload, onClose]);

  if (!payload) return null;

  let headerLabel = '';
  let title = '';
  let subtitle = '';
  let borderColor = '#D9B97E';
  let labelColor = '#8B5A2B';
  let cardBg = 'linear-gradient(180deg, #FFFDF7 0%, #FFF3DA 100%)';
  let oddsText: string | undefined;

  if (payload.kind === 'skin') {
    const meta = SKIN_RARITY_META[payload.skin.rarity];
    headerLabel = payload.skin.subtitle;
    title = payload.skin.name;
    borderColor = meta.borderColor;
    labelColor = meta.labelColor;
    cardBg = meta.accentBg;
    oddsText = payload.oddsText;
  } else if (payload.kind === 'housemate') {
    headerLabel = payload.housemate.gender === 'boy' ? 'BOY HMS' : 'GIRL HMS';
    title = payload.housemate.name;
    subtitle = payload.housemate.moniker;
    borderColor = payload.housemate.accent;
    labelColor = payload.housemate.accent;
    cardBg = `linear-gradient(180deg, ${payload.housemate.badgeBg} 0%, #FFFDF8 100%)`;
  } else if (payload.kind === 'bagItem') {
    const def = HOUSE_SHOP_ITEMS.find((i) => i.id === payload.itemId);
    headerLabel = 'EPIC ITEM';
    title = def?.name ?? payload.itemId;
    subtitle = def?.effectLabel ?? '';
    borderColor = '#9333EA';
    labelColor = '#7E22CE';
    cardBg = 'linear-gradient(160deg, #F3E8FF 0%, #E9D5FF 100%)';
    oddsText = payload.oddsText;
  } else if (payload.kind === 'sagaBooster') {
    const def = SAGA_BOOSTER_SHOP_ITEMS.find((b) => b.id === payload.boosterId);
    headerLabel = 'RARE POWER-UP';
    title = def?.name ?? payload.boosterId;
    subtitle = def?.effectLabel ?? '';
    borderColor = '#0284C7';
    labelColor = '#0369A1';
    cardBg = 'linear-gradient(160deg, #E0F2FE 0%, #BAE6FD 100%)';
    oddsText = payload.oddsText;
  } else if (payload.kind === 'coins') {
    headerLabel = 'COMMON · COINS';
    title = payload.label;
    subtitle = 'Added directly to your coin balance';
    borderColor = '#10B981';
    labelColor = '#047857';
    cardBg = 'linear-gradient(160deg, #ECFDF5 0%, #FEF3C7 100%)';
    oddsText = payload.oddsText;
  } else {
    headerLabel = payload.rarityLabel;
    title = payload.title;
    borderColor = payload.borderColor;
    labelColor = payload.labelColor;
    cardBg = payload.cardBg;
    oddsText = payload.totalOdds;
  }

  const isLimitedEvent =
    payload.kind === 'skin' && payload.skin.rarity === 'limited' && !payload.skin.spinOnly;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/62 backdrop-blur-[3px] p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[360px] max-h-[92dvh] overflow-y-auto rounded-[28px] border-[3px] p-4 sm:p-5 relative shadow-2xl animate-pop-in"
        style={{
          borderColor,
          background: cardBg,
          boxShadow: `0 18px 46px rgba(24,14,8,0.45), 0 6px 0 ${borderColor}66`,
        }}
      >
        {/* Single Close X Button (icon-only, no background/border) */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close preview"
          className="absolute top-3.5 right-3.5 p-1 bg-transparent border-0 shadow-none text-[#2B1B12]/75 hover:text-[#2B1B12] hover:scale-110 active:scale-95 flex items-center justify-center transition-all cursor-pointer z-20"
        >
          <X size={24} strokeWidth={2.75} />
        </button>

        {/* Rarity header */}
        <div className="text-center pr-8 pl-8 mb-2 flex flex-col items-center gap-1">
          <div
            className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.12em]"
            style={{ color: labelColor }}
          >
            {payload.kind === 'skin' &&
              (payload.skin.rarity === 'limited' || payload.skin.rarity === 'legend') && (
              <Crown size={13} className="shrink-0" />
            )}
            <span>{headerLabel}</span>
          </div>
          {oddsText && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/85 border border-[#2B1B12]/15 text-[10px] font-black text-[#5C3A21]">
              <Dices size={11} />
              {oddsText}
            </span>
          )}
        </div>

        {/* Full-bleed visual directly on card background (no inner box!) */}
        {payload.kind === 'skin' ? (
          <InteractivePovStage
            characterId={payload.skin.housemateId}
            skinId={payload.skin.id}
            direction={direction}
            onDirectionChange={setDirection}
            width={224}
            height={230}
            maxScale={2.1}
            topRightBadge={
              payload.skin.spinOnly && !payload.owned ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEF3C7] border border-[#D97706] text-[9px] font-black uppercase tracking-wider text-[#92400E]">
                  <Sparkles size={10} />
                  Roleta
                </span>
              ) : undefined
            }
          />
        ) : payload.kind === 'housemate' ? (
          <InteractivePovStage
            characterId={payload.housemate.id}
            direction={direction}
            onDirectionChange={setDirection}
            width={224}
            height={230}
            maxScale={2.1}
          />
        ) : payload.kind === 'roletaGroup' ? (
          <div className="py-2 grid grid-cols-2 gap-2.5">
            {payload.items.map((item) => (
              <div
                key={item.label}
                className="rounded-2xl bg-white/75 border-2 p-2.5 flex flex-col items-center justify-center text-center gap-1"
                style={{ borderColor: `${borderColor}55` }}
              >
                <div className="h-11 flex items-center justify-center">{item.icon}</div>
                <span className="font-display text-xs font-bold text-[#2B1B12] leading-tight">
                  {item.label}
                </span>
                <span
                  className="text-[10px] font-black tabular-nums"
                  style={{ color: labelColor }}
                >
                  {item.odds}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="w-full py-6 flex items-center justify-center relative">
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0) 68%)',
              }}
            />
            {payload.kind === 'bagItem' && (
              <div className="relative">
                <BagItemIcon id={payload.itemId} className="w-24 h-24" />
              </div>
            )}
            {payload.kind === 'sagaBooster' && (
              <div className="relative">
                <SagaBoosterIcon id={payload.boosterId} className="w-24 h-24" />
              </div>
            )}
            {payload.kind === 'coins' && (
              <div className="relative">
                <GameCoinIcon size="xl" className="w-20 h-20 text-[38px] shadow-lg" />
              </div>
            )}
          </div>
        )}

        {/* Title (hidden for roletaGroup since title is already concise above) */}
        {payload.kind !== 'roletaGroup' && (
          <div className="text-center mt-2">
            <h3 className="font-display text-2xl font-bold text-[#2B1B12] leading-tight">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs font-bold text-[#5C3A21] mt-0.5">{subtitle}</p>
            )}
          </div>
        )}

        {/* Contextual Action Footer (only rendered when there's an actual action/status!) */}
        {payload.kind === 'skin' && (
          <div className="mt-3.5">
            {payload.owned ? (
              payload.equipped ? (
                <div className="w-full h-11 rounded-2xl bg-[#ECFDF5] border-2 border-[#10B981] text-[#047857] text-sm font-black flex items-center justify-center gap-1.5">
                  <Check size={16} strokeWidth={3} />
                  Equipped
                </div>
              ) : onEquipSkin ? (
                <button
                  type="button"
                  onClick={() => {
                    onEquipSkin(payload.skin);
                    onClose();
                  }}
                  className="w-full h-11 rounded-2xl text-white text-sm font-black flex items-center justify-center gap-1.5 cursor-pointer active:translate-y-[1px] transition-all"
                  style={{
                    background: SKIN_RARITY_META[payload.skin.rarity].buttonBg,
                    boxShadow: `0 4px 0 ${SKIN_RARITY_META[payload.skin.rarity].buttonShadow}`,
                  }}
                >
                  Equip Skin
                </button>
              ) : (
                <div className="w-full h-11 rounded-2xl bg-[#ECFDF5] border-2 border-[#10B981] text-[#047857] text-sm font-black flex items-center justify-center gap-1.5">
                  <Check size={16} strokeWidth={3} />
                  Owned
                </div>
              )
            ) : payload.skin.spinOnly ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToRoleta?.();
                }}
                className="w-full h-11 rounded-2xl text-[#451A03] text-sm font-black flex items-center justify-center gap-2 cursor-pointer active:translate-y-[1px] transition-all"
                style={{
                  background: 'linear-gradient(180deg, #FDE047 0%, #F59E0B 100%)',
                  boxShadow: '0 4px 0 #B45309',
                }}
              >
                <Dices size={16} strokeWidth={2.5} />
                Win in Roleta Spin
              </button>
            ) : payload.skin.achievementTrackId ? (
              (() => {
                const target = payload.skin.achievementThreshold ?? 100;
                const progress = Math.min(summonSheaCount, target);
                const ready = summonSheaCount >= target;
                return (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenBadges?.();
                    }}
                    className={`w-full h-11 rounded-2xl text-sm font-black flex items-center justify-center gap-2 cursor-pointer active:translate-y-[1px] transition-all tabular-nums ${
                      ready
                        ? 'text-white bg-gradient-to-b from-[#0EA5E9] to-[#0284C7] shadow-[0_4px_0_#075985]'
                        : 'text-[#075985] bg-[#E0F2FE] border-2 border-[#0284C7] shadow-[0_3px_0_#0284C744]'
                    }`}
                  >
                    {ready ? <Sparkles size={16} /> : <Lock size={15} />}
                    <span>
                      {ready
                        ? 'Claim in Badges!'
                        : `Locked · Summon Shea ${progress}/${target}`}
                    </span>
                  </button>
                );
              })()
            ) : isLimitedEvent ? (
              <div className="w-full h-11 rounded-2xl bg-[#FEF3C7] border-2 border-[#D97706] text-[#92400E] text-sm font-black uppercase tracking-wider flex items-center justify-center gap-1.5">
                <Crown size={15} />
                EVENT
              </div>
            ) : (
              <button
                type="button"
                disabled={!payload.canAfford || !onBuySkin}
                onClick={() => {
                  if (onBuySkin && payload.canAfford) {
                    onBuySkin(payload.skin);
                    onClose();
                  }
                }}
                className={`w-full h-11 rounded-2xl text-sm font-black flex items-center justify-center gap-1.5 tabular-nums transition-all ${
                  payload.canAfford
                    ? 'text-white cursor-pointer active:translate-y-[1px]'
                    : 'bg-[#E9DEC8] text-[#9A7E5E] border border-[#D7C39F] cursor-not-allowed'
                }`}
                style={
                  payload.canAfford
                    ? {
                        background: SKIN_RARITY_META[payload.skin.rarity].buttonBg,
                        boxShadow: `0 4px 0 ${SKIN_RARITY_META[payload.skin.rarity].buttonShadow}`,
                      }
                    : undefined
                }
              >
                <GameCoinIcon size="sm" />
                <span>{payload.skin.price.toLocaleString()}</span>
              </button>
            )}
          </div>
        )}

        {payload.kind === 'housemate' && (
          <div className="mt-3.5">
            {payload.owned ? (
              <div className="w-full h-11 rounded-2xl bg-[#ECFDF5] border-2 border-[#10B981] text-[#047857] text-sm font-black flex items-center justify-center gap-1.5">
                <Check size={16} strokeWidth={3} />
                {payload.active ? 'In Your House' : 'Owned · Equip in Customize'}
              </div>
            ) : (
              <button
                type="button"
                disabled={!payload.canAfford || !onBuyHousemate}
                onClick={() => {
                  if (onBuyHousemate && payload.canAfford) {
                    onBuyHousemate(payload.housemate);
                    onClose();
                  }
                }}
                className={`w-full h-11 rounded-2xl text-sm font-black flex items-center justify-center gap-1.5 tabular-nums transition-all ${
                  payload.canAfford
                    ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white cursor-pointer active:translate-y-[1px]'
                    : 'bg-[#E9DEC8] text-[#9A7E5E] border border-[#D7C39F] cursor-not-allowed'
                }`}
                style={payload.canAfford ? { boxShadow: '0 4px 0 #92400E' } : undefined}
              >
                <GameCoinIcon size="sm" />
                <span>{payload.housemate.price.toLocaleString()}</span>
              </button>
            )}
          </div>
        )}

        {payload.kind === 'bagItem' && payload.showBuy && onBuyBagItem && (
          <div className="mt-3.5">
            <button
              type="button"
              disabled={!payload.canAfford}
              onClick={() => {
                onBuyBagItem(payload.itemId);
                onClose();
              }}
              className={`w-full h-11 rounded-2xl text-sm font-black flex items-center justify-center gap-1.5 tabular-nums transition-all ${
                payload.canAfford
                  ? 'bg-gradient-to-b from-[#9333EA] to-[#7E22CE] text-white cursor-pointer active:translate-y-[1px]'
                  : 'bg-[#E9DEC8] text-[#9A7E5E] border border-[#D7C39F] cursor-not-allowed'
              }`}
              style={payload.canAfford ? { boxShadow: '0 4px 0 #581C87' } : undefined}
            >
              <GameCoinIcon size="sm" />
              <span>{payload.price.toLocaleString()}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
