import {
  Backpack,
  Gamepad2,
  Gift,
  Heart,
  Palette,
  Snowflake,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useEffect } from 'react';

interface UpdateNoticeModalProps {
  onClose: () => void;
}

export function UpdateNoticeModal({ onClose }: UpdateNoticeModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18110C]/75 backdrop-blur-[3px] p-3 sm:p-5 animate-backdrop-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="update-notice-title"
        className="relative w-full max-w-2xl max-h-[88dvh] rounded-3xl border-[3.5px] border-[#2B1B12] bg-[#FFF9EE] shadow-[0_8px_0_#2B1B12,0_24px_48px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Festive Header */}
        <div className="relative shrink-0 bg-gradient-to-r from-[#B91C1C] via-[#D62828] to-[#B91C1C] px-4 sm:px-6 py-3.5 sm:py-4 border-b-[3px] border-[#2B1B12] flex items-center justify-between gap-3 overflow-hidden">
          <Snowflake className="pointer-events-none w-6 h-6 text-white/20 absolute -left-1 top-1 rotate-12" />
          <Snowflake className="pointer-events-none w-5 h-5 text-[#FDE68A]/35 absolute right-14 bottom-1 -rotate-12" />

          <div className="relative min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-extrabold text-[#FDE68A]">
              <span>Holiday Update</span>
              <span aria-hidden="true">·</span>
              <span>The Housemates</span>
            </div>
            <h2
              id="update-notice-title"
              className="mt-0.5 font-display text-lg sm:text-2xl font-bold text-[#FFFDF7] leading-tight"
            >
              Ano&apos;ng Bago sa Bahay?
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close update summary"
            className="relative shrink-0 w-9 h-9 rounded-xl bg-[#FFF9EE] hover:bg-[#FEF3C7] text-[#2B1B12] border-2 border-[#2B1B12] shadow-[0_2px_0_#2B1B12] flex items-center justify-center cursor-pointer transition-transform active:translate-y-0.5"
          >
            <X className="w-5 h-5 stroke-[2.75]" />
          </button>
        </div>

        {/* Scrollable Community Update Summary */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 space-y-5 text-left">
          <p className="text-xs sm:text-sm font-bold text-[#5A3F2D] leading-relaxed">
            Hey Housemates! Ang daming bagong dagdag sa laro — mula sa mga bagong housemates,
            bagong skins, mini-games, hanggang sa bagong music at Christmas vibe. Heto ang summary:
          </p>

          {/* 1. 9 Bagong Playable Housemates */}
          <section className="pt-1 border-t border-[#2B1B12]/12">
            <div className="flex items-center gap-2 pt-3">
              <Users className="w-4 h-4 text-[#15803D] shrink-0" />
              <h3 className="font-display text-base sm:text-lg font-bold text-[#2B1B12]">
                1. 9 Bagong Playable Housemates
              </h3>
            </div>
            <ul className="mt-2 space-y-1.5 text-xs sm:text-[13.5px] font-semibold text-[#4A3325] leading-relaxed list-disc pl-5">
              <li>
                Pwede mo nang mabili sa Shop sina{' '}
                <span className="font-bold text-[#2B1B12]">
                  Robbie (1,500), Ethan (1,500), Calix (1,800), Nicole (1,800), Raheel (2,000),
                  Cianne (2,000), Shea (2,200), Andrei (2,200), at Ahtisa (2,500)
                </span>
                .
              </li>
              <li>
                <span className="font-bold text-[#2B1B12]">Look Updates:</span> Mas malaki na si
                Andrei (Classic at Godzilla) kaysa ibang housemates, at may manipis na bigote na si
                Primo sa Classic at lahat ng skins niya!
              </li>
            </ul>
          </section>

          {/* 2. 25 Bagong Skins + Rarity */}
          <section className="pt-1 border-t border-[#2B1B12]/12">
            <div className="flex items-center gap-2 pt-3">
              <Palette className="w-4 h-4 text-[#7C3AED] shrink-0" />
              <h3 className="font-display text-base sm:text-lg font-bold text-[#2B1B12]">
                2. 25 Bagong Skins + Rarity Tiers (35 Total)
              </h3>
            </div>
            <ul className="mt-2 space-y-1.5 text-xs sm:text-[13.5px] font-semibold text-[#4A3325] leading-relaxed list-disc pl-5">
              <li>
                <span className="font-bold text-[#B45309]">Limited (3):</span> Gehlee (Princess,
                Unicorn), Anthony (Ending Fairy)
              </li>
              <li>
                <span className="font-bold text-[#7C3AED]">Epic (9):</span> Gehlee (Majorette),
                Primo (Jose Rizal, El Presidente), Race (Marlboro), Jeo (Jeo-saurus), Victoria
                (Josephine Bracken), Nathan (Lapu-Lapu), Lans (Uchiha-Hyuga), Andrei (Godzilla)
              </li>
              <li>
                <span className="font-bold text-[#0284C7]">Special (10):</span> Jeo (Marshmallow),
                Ethan (Ethan-o-saurus), Calix (Arlo), Eugene (George, Dolphin, Salmon), Nicole
                (Peppa), Gehlee (Gehlee Pink), Race (Disappointed), Daniela (We Don&apos;t Want It)
              </li>
              <li>
                <span className="font-bold text-[#15803D]">Rare (3):</span> Ronnie (Can I Have a
                Hug?), Race (Glasses &amp; Coffee), Lorelaine (Sleepy Lorelaine)
              </li>
            </ul>
          </section>

          {/* 3. 3 Bagong Mini-Games */}
          <section className="pt-1 border-t border-[#2B1B12]/12">
            <div className="flex items-center gap-2 pt-3">
              <Gamepad2 className="w-4 h-4 text-[#D92654] shrink-0" />
              <h3 className="font-display text-base sm:text-lg font-bold text-[#2B1B12]">
                3. 3 Bagong Arcade &amp; Mini-Games
              </h3>
            </div>
            <ul className="mt-2 space-y-1.5 text-xs sm:text-[13.5px] font-semibold text-[#4A3325] leading-relaxed list-disc pl-5">
              <li>
                <span className="font-bold text-[#2B1B12]">Arm Wrestling</span> — tap-battle duel
                kontra mga housemates!
              </li>
              <li>
                <span className="font-bold text-[#2B1B12]">Housemate Saga</span> — match-3 puzzle
                na may 4 boosters (Fudgee Barr, Pizza Bomb, Dowee Donut, at Domino).
              </li>
              <li>
                <span className="font-bold text-[#2B1B12]">Jigsaw Puzzle</span> — 21 Housemates
                photos na pwedeng buuin, at pwede ka ring mag-upload ng sarili mong photo!
              </li>
            </ul>
          </section>

          {/* 4. Bag Items & Roleta */}
          <section className="pt-1 border-t border-[#2B1B12]/12">
            <div className="flex items-center gap-2 pt-3">
              <Backpack className="w-4 h-4 text-[#0284C7] shrink-0" />
              <h3 className="font-display text-base sm:text-lg font-bold text-[#2B1B12]">
                4. Bag Items &amp; Roleta
              </h3>
            </div>
            <ul className="mt-2 space-y-1.5 text-xs sm:text-[13.5px] font-semibold text-[#4A3325] leading-relaxed list-disc pl-5">
              <li>
                Bagong <span className="font-bold text-[#2B1B12]">Bag</span> na may 4 usable items
                sa laro: <span className="font-bold text-[#2B1B12]">House Mop (4,000)</span>,{' '}
                <span className="font-bold text-[#2B1B12]">Shield Charm (1,000)</span>,{' '}
                <span className="font-bold text-[#2B1B12]">Speed Soda (3,000)</span>, at{' '}
                <span className="font-bold text-[#2B1B12]">Summon Shea (6,700)</span>.
              </li>
              <li>
                Kasama na rin si <span className="font-bold text-[#2B1B12]">Summon Shea</span> sa{' '}
                <span className="font-bold text-[#7C3AED]">Roleta Epic</span> prizes!
              </li>
            </ul>
          </section>

          {/* 5. Community, Quests & Fun Extras */}
          <section className="pt-1 border-t border-[#2B1B12]/12">
            <div className="flex items-center gap-2 pt-3">
              <Heart className="w-4 h-4 text-[#D62828] shrink-0" />
              <h3 className="font-display text-base sm:text-lg font-bold text-[#2B1B12]">
                5. Community, Quests &amp; Fun Extras
              </h3>
            </div>
            <ul className="mt-2 space-y-1.5 text-xs sm:text-[13.5px] font-semibold text-[#4A3325] leading-relaxed list-disc pl-5">
              <li>
                <span className="font-bold text-[#2B1B12]">Live Ship Voting</span> — iboto ang
                paborito mong tandem sa 18 Housemate ships na may live rankings at tiers!
              </li>
              <li>
                <span className="font-bold text-[#2B1B12]">Daily Quests</span> — 5 daily missions
                para sa dagdag coins araw-araw.
              </li>
              <li>
                <span className="font-bold text-[#2B1B12]">In-Game Emote Wheel</span> at special{' '}
                <span className="font-bold text-[#2B1B12]">Jeo × Gehlee</span> hug dialogues.
              </li>
              <li>
                <span className="font-bold text-[#2B1B12]">Bagong Music &amp; Voice Lines</span> —
                fresh background music sa menu at bawat mini-game, boses ni Nathan (&ldquo;Pst
                Huy!&rdquo; at &ldquo;Allen Kalbo!&rdquo;), at Christmas-themed main menu!
              </li>
            </ul>
          </section>

          {/* Short General UI Adjustments & Bug Fixes */}
          <section className="pt-1 border-t border-[#2B1B12]/12">
            <div className="flex items-center gap-2 pt-3">
              <Sparkles className="w-4 h-4 text-[#D97706] shrink-0" />
              <h3 className="font-display text-base sm:text-lg font-bold text-[#2B1B12]">
                UI Adjustments &amp; Bug Fixes
              </h3>
            </div>
            <p className="mt-1.5 text-xs sm:text-[13.5px] font-semibold text-[#4A3325] leading-relaxed">
              Inayos din namin ang ilang visuals, menu layout, character previews, online play, at
              maliliit na bugs para mas smooth at mas masaya ang laro sa phone man o PC!
            </p>
          </section>
        </div>

        {/* Footer */}
        <div className="shrink-0 px-4 sm:px-6 py-3 bg-[#F7EBD3]/75 border-t-2 border-[#2B1B12]/15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#5A3F2D]">
            <Gift className="w-4 h-4 text-[#D62828] shrink-0" />
            <span>Merry Christmas &amp; Enjoy, Housemates!</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 whitespace-nowrap px-5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white font-display text-sm font-bold border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] cursor-pointer transition-transform active:translate-y-0.5"
          >
            Got it!
          </button>
        </div>
      </div>
    </div>
  );
}
