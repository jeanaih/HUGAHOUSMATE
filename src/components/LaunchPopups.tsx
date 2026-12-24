import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  Dices,
  Heart,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import {
  applyEquippedSkinToProfile,
  HOUSEMATE_PROFILES,
  NPC_PROFILES,
  SHOP_SKINS,
  SKIN_RARITY_META,
} from '../game/config';
import { SHOP_HOUSEMATE_PROFILES } from '../game/newHousemates';
import { sound } from '../game/sound';
import type { HousemateSkin } from '../game/types';
import { HousemateFigure, JeoFigure, RonnieFigure } from './CharacterAvatar';
import {
  formatRoletaCountdown,
  getRoletaGrandRotation,
  ROLETA_GRAND_ROTATION,
} from './IntroScreens';

interface FanDisclaimerModalProps {
  onContinue: () => void;
}

export function FanDisclaimerModal({ onContinue }: FanDisclaimerModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        onContinue();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onContinue]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="fan-disclaimer-title"
      className="fixed inset-0 z-[55] flex items-center justify-center p-3 sm:p-4 bg-[#1E120A]/70 backdrop-blur-[2px] animate-backdrop-in"
    >
      <div className="relative w-full max-w-[460px] max-h-[92dvh] overflow-y-auto rounded-[22px] bg-[#FFF9EE] border-[3px] border-[#2B1B12] shadow-[0_10px_0_#2B1B12] p-4 sm:p-5 text-[#2B1B12] animate-modal-in">
        <button
          type="button"
          onClick={onContinue}
          aria-label="Close disclaimer"
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-[#F3E5CA] hover:bg-[#EAD4AE] border-2 border-[#2B1B12] flex items-center justify-center text-[#2B1B12] transition-transform active:scale-95 cursor-pointer"
        >
          <X className="w-4 h-4 stroke-[2.75]" />
        </button>

        <div className="flex items-center gap-2.5 pr-9">
          <div className="w-10 h-10 shrink-0 rounded-2xl bg-[#FEF3C7] border-2 border-[#D97706] flex items-center justify-center shadow-[0_2px_0_#B45309]">
            <ShieldAlert className="w-5 h-5 text-[#B45309]" />
          </div>
          <div className="min-w-0">
            <span className="inline-block text-[10px] font-black uppercase tracking-[0.12em] text-[#B45309]">
              Important Notice
            </span>
            <h2
              id="fan-disclaimer-title"
              className="font-display text-lg sm:text-xl font-black leading-tight text-[#2B1B12]"
            >
              Fan-Made Game Disclaimer
            </h2>
          </div>
        </div>

        <div className="mt-3 rounded-2xl bg-[#FFFDF8] border-2 border-[#E3CFA8] p-3 sm:p-3.5 space-y-2 text-xs sm:text-[13px] leading-relaxed text-[#432B1D]">
          <p className="font-semibold">
            <strong className="font-black text-[#2B1B12]">The Housemates</strong> is an{' '}
            <strong className="font-black text-[#B45309]">unofficial, fan-made game</strong>{' '}
            inspired by <strong className="font-black text-[#2B1B12]">PBB Collab</strong>.
          </p>
          <p className="font-medium text-[#5A3E2E]">
            This project has <strong className="font-extrabold text-[#2B1B12]">no official affiliation, partnership, or business connection</strong> with PBB or any brand, and has{' '}
            <strong className="font-extrabold text-[#2B1B12]">zero monetization</strong> (no real-money purchases, ads, or commercial profit).
          </p>
          <p className="font-medium text-[#5A3E2E]">
            <strong className="font-extrabold text-[#2B1B12]">No hate or disrespect</strong> is intended toward any real PBB housemates or real people — all characters, skins, jokes, and scenarios are purely light-hearted{' '}
            <strong className="font-extrabold text-[#2B1B12]">puns and fan parodies</strong> made for fun.
          </p>
          <p className="pt-1.5 border-t border-[#EFE1C6] text-[11.5px] sm:text-xs font-bold text-[#7C4A22] flex items-start gap-1.5">
            <Heart className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#E11D48] fill-[#FB7185]" />
            <span>
              Hindi ito official game ng PBB Collab at walang monetization o business affiliation. Walang hate sa mga totoong housemates at tao — pure pun, parody, at good vibes lang ang mga character, skin, at scenarios!
            </span>
          </p>
        </div>

        <div className="mt-3.5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onContinue}
            className="w-full sm:w-auto px-5 py-2.5 min-h-[42px] rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-[#2B1B12] font-display font-black text-sm tracking-wide border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] active:translate-y-0.5 active:shadow-[0_1px_0_#2B1B12] transition-all whitespace-nowrap cursor-pointer"
          >
            I Understand · Continue
          </button>
        </div>
      </div>
    </div>
  );
}

interface RoletaPromoModalProps {
  ownedSkinIds: string[];
  onDrawNow: () => void;
  onClose: () => void;
}

interface PromoSlide {
  skin: HousemateSkin;
  daysUntil: number;
  isLiveToday: boolean;
  isNewTag: boolean;
}

const NEW_HIGHLIGHT_SKIN_IDS = new Set<string>([
  'lans-divine-savior',
  'ronnie-https',
  'jeo-batman',
  'anthony-ending-fairy',
]);

function getCharacterDisplayName(housemateId: string): string {
  if (housemateId === 'ronnie') return 'Ronnie';
  if (housemateId === 'jeo') return 'Jeo';
  const allProfiles = [...HOUSEMATE_PROFILES, ...NPC_PROFILES, ...SHOP_HOUSEMATE_PROFILES];
  const found = allProfiles.find((p) => p.id === housemateId);
  return found?.name ?? housemateId.charAt(0).toUpperCase() + housemateId.slice(1);
}

export function RoletaPromoModal({
  ownedSkinIds,
  onDrawNow,
  onClose,
}: RoletaPromoModalProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [slideIdx, setSlideIdx] = useState(0);
  const [autoAdvanceKey, setAutoAdvanceKey] = useState(0);

  const ownedSet = useMemo(() => new Set(ownedSkinIds), [ownedSkinIds]);
  const allBaseProfiles = useMemo(
    () => [...HOUSEMATE_PROFILES, ...NPC_PROFILES, ...SHOP_HOUSEMATE_PROFILES],
    [],
  );

  // Tick live countdown every second
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const rotation = getRoletaGrandRotation(nowMs);
  const countdownText = formatRoletaCountdown(rotation.msUntilNext);

  // Build slides directly from ROLETA_GRAND_ROTATION starting from today's live skin
  const slides: PromoSlide[] = useMemo(() => {
    const len = ROLETA_GRAND_ROTATION.length;
    const out: PromoSlide[] = [];
    for (let offset = 0; offset < len; offset++) {
      const idx = (rotation.index + offset) % len;
      const skinId = ROLETA_GRAND_ROTATION[idx];
      const skin = SHOP_SKINS.find((s) => s.id === skinId);
      if (!skin) continue;
      out.push({
        skin,
        daysUntil: offset,
        isLiveToday: offset === 0,
        isNewTag: NEW_HIGHLIGHT_SKIN_IDS.has(skin.id),
      });
    }
    return out;
  }, [rotation.index]);

  const safeIdx = slides.length > 0 ? slideIdx % slides.length : 0;
  const currentSlide = slides[safeIdx];

  // Gentle slideshow auto-advance every 4.2s (resets when user navigates manually)
  useEffect(() => {
    if (slides.length <= 1) return;
    const id = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 4200);
    return () => window.clearInterval(id);
  }, [slides.length, autoAdvanceKey]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight' && slides.length > 1) {
        e.preventDefault();
        setSlideIdx((prev) => (prev + 1) % slides.length);
        setAutoAdvanceKey((k) => k + 1);
      } else if (e.key === 'ArrowLeft' && slides.length > 1) {
        e.preventDefault();
        setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length);
        setAutoAdvanceKey((k) => k + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, slides.length]);

  if (!currentSlide) return null;

  const { skin, daysUntil, isLiveToday, isNewTag } = currentSlide;
  const meta = SKIN_RARITY_META[skin.rarity];
  const isOwned = ownedSet.has(skin.id);
  const charName = getCharacterDisplayName(skin.housemateId);

  const goPrev = () => {
    sound.playClick();
    setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length);
    setAutoAdvanceKey((k) => k + 1);
  };

  const goNext = () => {
    sound.playClick();
    setSlideIdx((prev) => (prev + 1) % slides.length);
    setAutoAdvanceKey((k) => k + 1);
  };

  const renderPreview = (targetSkin: HousemateSkin) => {
    const sizeClass = 'w-28 h-32 sm:w-32 sm:h-36 relative z-10 drop-shadow-[0_6px_8px_rgba(43,27,18,0.22)]';
    if (targetSkin.housemateId === 'ronnie') {
      return <RonnieFigure pose="walk" skinId={targetSkin.id} className={sizeClass} />;
    }
    if (targetSkin.housemateId === 'jeo') {
      return <JeoFigure pose="mop" skinId={targetSkin.id} className={sizeClass} />;
    }
    const baseProfile =
      allBaseProfiles.find((p) => p.id === targetSkin.housemateId) ?? HOUSEMATE_PROFILES[0];
    const previewProfile = applyEquippedSkinToProfile(baseProfile, {
      [targetSkin.housemateId]: targetSkin.id,
    });
    return <HousemateFigure profile={previewProfile} pose="walk" className={sizeClass} />;
  };

  const scheduleText = isLiveToday
    ? `Live Now · Ends in ${countdownText}`
    : daysUntil === 1
      ? 'Up Next · Tomorrow 8:00 AM'
      : `Roleta Rotation · In ${daysUntil} Days`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="roleta-promo-title"
      className="fixed inset-0 z-[55] flex items-center justify-center p-2.5 sm:p-4 bg-[#1E120A]/75 backdrop-blur-[2px] animate-backdrop-in"
    >
      <div className="relative w-full max-w-[560px] max-h-[92dvh] overflow-y-auto rounded-[24px] bg-[#FFF9EE] border-[3px] border-[#2B1B12] shadow-[0_10px_0_#2B1B12] p-3.5 sm:p-5 text-[#2B1B12] animate-modal-in">
        {/* Top-right X close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close promo"
          className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-[#F3E5CA] hover:bg-[#EAD4AE] border-2 border-[#2B1B12] flex items-center justify-center text-[#2B1B12] transition-transform active:scale-95 cursor-pointer"
        >
          <X className="w-4 h-4 stroke-[2.75]" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-2 pr-9">
          <div className="w-9 h-9 shrink-0 rounded-xl bg-gradient-to-br from-[#FDE047] to-[#F59E0B] border-2 border-[#2B1B12] flex items-center justify-center shadow-[0_2px_0_#2B1B12]">
            <Dices className="w-5 h-5 text-[#2B1B12]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-[0.12em] text-[#B45309]">
                Shop Spotlight · Kuya Roleta
              </span>
              <span className="text-[10px] font-black text-[#7C5A43]">
                ({safeIdx + 1}/{slides.length})
              </span>
            </div>
            <h2
              id="roleta-promo-title"
              className="font-display text-base sm:text-xl font-black leading-tight text-[#2B1B12] truncate"
            >
              Featured &amp; New Roleta Skins!
            </h2>
          </div>
        </div>

        {/* Main Slideshow Stage */}
        <div
          className="mt-3 relative rounded-2xl border-[2.5px] p-3 sm:p-4 overflow-hidden transition-colors duration-300"
          style={{
            borderColor: meta.borderColor,
            background: meta.cardBg,
            boxShadow: `0 4px 0 ${meta.borderColor}66`,
          }}
        >
          {/* Prev / Next arrows */}
          {slides.length > 1 && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous Roleta skin"
                className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-[#FFFDF8]/95 hover:bg-white border-2 border-[#2B1B12] flex items-center justify-center text-[#2B1B12] shadow-[0_2px_0_#2B1B12] active:translate-y-[calc(-50%+1px)] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 stroke-[2.75]" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next Roleta skin"
                className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-[#FFFDF8]/95 hover:bg-white border-2 border-[#2B1B12] flex items-center justify-center text-[#2B1B12] shadow-[0_2px_0_#2B1B12] active:translate-y-[calc(-50%+1px)] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 stroke-[2.75]" />
              </button>
            </>
          )}

          <div
            key={skin.id}
            className="px-7 sm:px-9 flex flex-col sm:flex-row landscape:flex-row items-center gap-3 sm:gap-4 animate-pop-in"
          >
            {/* Skin Figure Preview */}
            <div className="relative shrink-0 w-32 h-32 sm:w-36 sm:h-36 flex items-center justify-center">
              <div
                className="absolute inset-2 rounded-full opacity-45 blur-md"
                style={{ backgroundColor: meta.borderColor }}
              />
              {renderPreview(skin)}
            </div>

            {/* Skin Info */}
            <div className="flex-1 min-w-0 text-center sm:text-left landscape:text-left">
              <div className="flex items-center justify-center sm:justify-start landscape:justify-start gap-1.5 flex-wrap">
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-white/85 border"
                  style={{ borderColor: meta.borderColor, color: meta.labelColor }}
                >
                  {(skin.rarity === 'legend' || skin.rarity === 'limited') && (
                    <Crown className="w-3 h-3 shrink-0" />
                  )}
                  {skin.subtitle}
                </span>
                {isNewTag && (
                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#EF4444] text-white border border-[#991B1B]">
                    <Sparkles className="w-2.5 h-2.5" />
                    NEW
                  </span>
                )}
                {isOwned && (
                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#DCFCE7] text-[#15803D] border border-[#16A34A]">
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                    Owned
                  </span>
                )}
              </div>

              <h3 className="mt-1.5 font-display text-xl sm:text-2xl font-black text-[#2B1B12] leading-tight">
                {skin.name}
              </h3>
              <p className="text-xs font-extrabold text-[#6E513E]">
                {charName} · Roleta Grand Prize (1% Drop)
              </p>

              <p className="mt-1.5 text-xs font-semibold text-[#432B1D] leading-snug line-clamp-2">
                {skin.description}
              </p>

              <div
                className={`mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-black tabular-nums ${
                  isLiveToday
                    ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]'
                    : 'bg-white/80 border-[#C9B38C] text-[#5C412E]'
                }`}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>{scheduleText}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Slideshow Dots */}
        {slides.length > 1 && (
          <div className="mt-2.5 flex items-center justify-center gap-1.5" role="tablist" aria-label="Roleta skin slides">
            {slides.map((s, idx) => {
              const active = idx === safeIdx;
              return (
                <button
                  key={s.skin.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`View ${s.skin.name}`}
                  onClick={() => {
                    sound.playClick();
                    setSlideIdx(idx);
                    setAutoAdvanceKey((k) => k + 1);
                  }}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    active
                      ? 'w-6 bg-[#D97706] border border-[#2B1B12]'
                      : 'w-2 bg-[#D6C2A1] hover:bg-[#B89D72]'
                  }`}
                />
              );
            })}
          </div>
        )}

        {/* Footer CTA */}
        <div className="mt-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 min-h-[40px] rounded-xl bg-[#F3E5CA] hover:bg-[#EAD4AE] text-[#5A3E2E] font-extrabold text-xs sm:text-sm border-2 border-[#C7B089] transition-colors whitespace-nowrap cursor-pointer"
          >
            Maybe Later
          </button>

          <button
            type="button"
            onClick={onDrawNow}
            className="flex-1 sm:flex-initial px-5 py-2 min-h-[40px] rounded-xl bg-gradient-to-b from-[#FACC15] to-[#F59E0B] hover:from-[#FDE047] hover:to-[#D97706] text-[#2B1B12] font-display font-black text-sm tracking-wide border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] active:translate-y-0.5 active:shadow-[0_1px_0_#2B1B12] transition-all inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Dices className="w-4 h-4 shrink-0" />
            <span>Draw Now</span>
          </button>
        </div>
      </div>
    </div>
  );
}
