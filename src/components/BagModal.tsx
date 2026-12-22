import { Backpack, Check, ShoppingBag, Sparkles, X, Zap } from 'lucide-react';
import {
  type BagInventory,
  HOUSE_SHOP_ITEMS,
} from '../game/bagItems';
import {
  SAGA_BOOSTER_SHOP_ITEMS,
  type SagaBoosterInventory,
} from '../game/sagaBoosters';
import { sound } from '../game/sound';
import { BagItemIcon, SagaBoosterIcon } from './SagaBoosterIcons';

interface BagModalProps {
  open: boolean;
  bagItems: BagInventory;
  sagaBoosters: SagaBoosterInventory;
  equipMopForHug: boolean;
  equipShieldForHug: boolean;
  equipSummonSheaForHug: boolean;
  equipSpeedSodaForTag: boolean;
  onToggleEquipMop: () => void;
  onToggleEquipShield: () => void;
  onToggleEquipSummonShea: () => void;
  onToggleEquipSpeedSoda: () => void;
  onOpenShop: () => void;
  onClose: () => void;
}

export function BagModal({
  open,
  bagItems,
  sagaBoosters,
  equipMopForHug,
  equipShieldForHug,
  equipSummonSheaForHug,
  equipSpeedSodaForTag,
  onToggleEquipMop,
  onToggleEquipShield,
  onToggleEquipSummonShea,
  onToggleEquipSpeedSoda,
  onOpenShop,
  onClose,
}: BagModalProps) {
  if (!open) return null;

  const hugItems = HOUSE_SHOP_ITEMS.filter(
    (it) => it.id === 'mop' || it.id === 'shield_charm' || it.id === 'summon_shea',
  );
  const tagItems = HOUSE_SHOP_ITEMS.filter((it) => it.id === 'speed_soda');
  const totalCount =
    (bagItems.mop ?? 0) +
    (bagItems.shield_charm ?? 0) +
    (bagItems.summon_shea ?? 0) +
    (bagItems.speed_soda ?? 0) +
    (sagaBoosters.fudgee ?? 0) +
    (sagaBoosters.pizza ?? 0) +
    (sagaBoosters.donut ?? 0) +
    (sagaBoosters.domino ?? 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#1E140E]/65 backdrop-blur-[2px] animate-backdrop-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[92dvh] rounded-[28px] bg-[#FFF9EE] border-[3.5px] border-[#2B1B12] shadow-[0_10px_0_#2B1B12,0_24px_48px_rgba(0,0,0,0.45)] flex flex-col overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3 bg-[#F6E8CC] border-b-[3px] border-[#2B1B12] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-[#0D9488] text-white border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] flex items-center justify-center shrink-0">
              <Backpack className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#2B1B12] leading-tight truncate">
                House Bag
              </h2>
              <p className="text-[11px] font-extrabold text-[#6E513E]">
                {totalCount} item{totalCount === 1 ? '' : 's'} owned · 1 item equipped per game
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onClose();
                onOpenShop();
              }}
              className="h-9 px-3 rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] text-xs font-extrabold text-[#92400E] inline-flex items-center gap-1 cursor-pointer ui-btn"
            >
              <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Shop</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onClose();
              }}
              aria-label="Close Bag"
              className="w-9 h-9 rounded-xl bg-[#FFFDF8] hover:bg-[#F3E5CA] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer ui-btn"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-3.5 sm:p-4 overflow-y-auto space-y-3.5">
          {/* SECTION 1: HUG A HOUSEMATE (STRICTLY 1 ITEM MAX!) */}
          <section className="rounded-2xl bg-[#FFFDF8] border-2 border-[#DEC498] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#D92654] shrink-0" />
                <h3 className="font-display text-sm sm:text-base font-bold text-[#2B1B12]">
                  Hug a Housemate
                </h3>
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#D92654]">
                Equip 1 Item Max
              </span>
            </div>

            <div className="space-y-2">
              {hugItems.map((item) => {
                const qty = bagItems[item.id] ?? 0;
                const isEquipped =
                  qty > 0 &&
                  ((item.id === 'mop' && equipMopForHug) ||
                    (item.id === 'shield_charm' && equipShieldForHug) ||
                    (item.id === 'summon_shea' && equipSummonSheaForHug));
                const onToggle =
                  item.id === 'mop'
                    ? onToggleEquipMop
                    : item.id === 'shield_charm'
                      ? onToggleEquipShield
                      : onToggleEquipSummonShea;
                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border-2 p-2.5 flex items-center justify-between gap-2.5 transition-colors ${
                      isEquipped
                        ? 'border-[#2B1B12]'
                        : qty > 0
                          ? 'bg-[#FFF9EE] border-[#DEC498]'
                          : 'bg-[#F6EBD4]/60 border-[#D8C29B] opacity-75'
                    }`}
                    style={
                      isEquipped
                        ? { borderColor: item.accent, backgroundColor: `${item.badgeBg}99` }
                        : undefined
                    }
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="relative w-11 h-11 rounded-xl border-2 border-[#2B1B12] flex items-center justify-center shrink-0"
                        style={{ backgroundColor: item.badgeBg }}
                      >
                        <BagItemIcon id={item.id} className="w-8 h-8" />
                        <span
                          className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full text-[9.5px] font-black text-white border-[1.5px] border-[#2B1B12] tabular-nums leading-none"
                          style={{ backgroundColor: qty > 0 ? item.accent : '#6E513E' }}
                        >
                          ×{qty}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="font-display text-sm font-bold text-[#2B1B12] leading-tight">
                            {item.name}
                          </h4>
                          <span
                            className="text-[9.5px] font-black uppercase tracking-wider"
                            style={{ color: item.accent }}
                          >
                            {item.effectLabel}
                          </span>
                        </div>
                        <p className="text-[11px] font-bold text-[#6E513E] leading-snug">
                          {qty > 0
                            ? item.description
                            : `Buy in Shop for ${item.price.toLocaleString()}c`}
                        </p>
                      </div>
                    </div>

                    {qty > 0 ? (
                      <button
                        type="button"
                        onClick={onToggle}
                        style={isEquipped ? { backgroundColor: item.accent } : undefined}
                        className={`h-9 px-3 rounded-xl border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] font-display text-xs font-bold inline-flex items-center justify-center gap-1 shrink-0 cursor-pointer ui-btn ${
                          isEquipped
                            ? 'text-white'
                            : 'bg-[#FFFDF8] hover:bg-[#F3E5CA] text-[#2B1B12]'
                        }`}
                      >
                        {isEquipped && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        <span>{isEquipped ? 'Equipped' : 'Equip'}</span>
                      </button>
                    ) : (
                      <span className="text-[11px] font-extrabold text-[#8A6D55] shrink-0">
                        Empty
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* SECTION 2: TAG / HABULAN (1 ITEM MAX) */}
          <section className="rounded-2xl bg-[#FFFDF8] border-2 border-[#DEC498] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-[#059669] shrink-0" />
                <h3 className="font-display text-sm sm:text-base font-bold text-[#2B1B12]">
                  Tag / Habulan
                </h3>
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#059669]">
                Equip 1 Item Max
              </span>
            </div>

            {tagItems.map((item) => {
              const qty = bagItems[item.id] ?? 0;
              const isEquipped = qty > 0 && equipSpeedSodaForTag;
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border-2 p-2.5 flex items-center justify-between gap-2.5 transition-colors ${
                    isEquipped
                      ? 'border-[#059669] bg-[#D1FAE5]/70'
                      : qty > 0
                        ? 'bg-[#FFF9EE] border-[#DEC498]'
                        : 'bg-[#F6EBD4]/60 border-[#D8C29B] opacity-75'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="relative w-11 h-11 rounded-xl border-2 border-[#2B1B12] flex items-center justify-center shrink-0"
                      style={{ backgroundColor: item.badgeBg }}
                    >
                      <BagItemIcon id={item.id} className="w-8 h-8" />
                      <span
                        className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full text-[9.5px] font-black text-white border-[1.5px] border-[#2B1B12] tabular-nums leading-none"
                        style={{ backgroundColor: qty > 0 ? item.accent : '#6E513E' }}
                      >
                        ×{qty}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="font-display text-sm font-bold text-[#2B1B12] leading-tight">
                          {item.name}
                        </h4>
                        <span
                          className="text-[9.5px] font-black uppercase tracking-wider"
                          style={{ color: item.accent }}
                        >
                          {item.effectLabel}
                        </span>
                      </div>
                      <p className="text-[11px] font-bold text-[#6E513E] leading-snug">
                        {qty > 0
                          ? item.description
                          : `Buy in Shop for ${item.price.toLocaleString()}c`}
                      </p>
                    </div>
                  </div>

                  {qty > 0 ? (
                    <button
                      type="button"
                      onClick={onToggleEquipSpeedSoda}
                      style={isEquipped ? { backgroundColor: item.accent } : undefined}
                      className={`h-9 px-3 rounded-xl border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] font-display text-xs font-bold inline-flex items-center justify-center gap-1 shrink-0 cursor-pointer ui-btn ${
                        isEquipped
                          ? 'text-white'
                          : 'bg-[#FFFDF8] hover:bg-[#F3E5CA] text-[#2B1B12]'
                      }`}
                    >
                      {isEquipped && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      <span>{isEquipped ? 'Equipped' : 'Equip'}</span>
                    </button>
                  ) : (
                    <span className="text-[11px] font-extrabold text-[#8A6D55] shrink-0">
                      Empty
                    </span>
                  )}
                </div>
              );
            })}
          </section>

          {/* SECTION 3: HOUSEMATE SAGA POWER-UPS */}
          <section className="rounded-2xl bg-[#FFFDF8] border-2 border-[#DEC498] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm sm:text-base font-bold text-[#2B1B12]">
                Housemate Saga · Snack Power-Ups
              </h3>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#7C3AED]">
                1× Each Per Match
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {SAGA_BOOSTER_SHOP_ITEMS.map((item) => {
                const qty = sagaBoosters[item.id] ?? 0;
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border-2 p-2 flex items-center gap-2 ${
                      qty > 0
                        ? 'bg-[#FFF9EE] border-[#DEC498]'
                        : 'bg-[#F6EBD4]/55 border-[#D8C29B] opacity-70'
                    }`}
                  >
                    <div
                      className="relative w-10 h-10 rounded-xl border-2 border-[#2B1B12] flex items-center justify-center shrink-0"
                      style={{ backgroundColor: item.badgeBg }}
                    >
                      <SagaBoosterIcon id={item.id} className="w-7 h-7" />
                      <span
                        className="absolute -top-1.5 -right-1.5 px-1 rounded-full text-[9px] font-black text-white border-[1.5px] border-[#2B1B12] tabular-nums leading-none"
                        style={{ backgroundColor: qty > 0 ? item.accent : '#6E513E' }}
                      >
                        ×{qty}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-xs font-bold text-[#2B1B12] truncate">
                        {item.name}
                      </p>
                      <p
                        className="text-[9.5px] font-extrabold truncate"
                        style={{ color: item.accent }}
                      >
                        {item.effectLabel}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
