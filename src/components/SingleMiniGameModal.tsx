import { Gamepad2, Play, Shuffle, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { CustomCharacterConfig } from '../game/customCharacter';
import type { LocalMiniGameMode, LocalMiniGameSide } from '../game/localMiniGameRunner';
import type { HousemateRosterState } from '../game/newHousemates';
import { buildPlayableCastList, CastAvatar } from './CastAvatar';

interface SingleMiniGameModalProps {
  open: boolean;
  initialMode?: LocalMiniGameMode;
  equippedSkins: Record<string, string>;
  customCharacters?: CustomCharacterConfig[];
  housemateRoster?: HousemateRosterState;
  onClose: () => void;
  onStart: (opts: {
    mode: LocalMiniGameMode;
    side: LocalMiniGameSide;
    characterId: string;
  }) => void;
}

export function SingleMiniGameModal({
  open,
  initialMode = 'pasa_picha',
  equippedSkins,
  customCharacters = [],
  housemateRoster,
  onClose,
  onStart,
}: SingleMiniGameModalProps) {
  const [mode, setMode] = useState<LocalMiniGameMode>(initialMode);
  const [side, setSide] = useState<LocalMiniGameSide>('a');
  const [characterId, setCharacterId] = useState<string>('random');
  const playableCast = buildPlayableCastList(customCharacters, housemateRoster);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
    }
  }, [open, initialMode]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center lg:p-4 bg-[#221710]/70 backdrop-blur-[3px] animate-backdrop-in">
      <div className="relative w-full h-dvh lg:h-auto lg:max-w-[780px] lg:max-h-[92dvh] rounded-none lg:rounded-3xl bg-[#FFF9EE] border-0 lg:border-[3px] border-[#2B1B12] lg:shadow-[0_10px_0_#2B1B12,0_24px_48px_rgba(0,0,0,0.45)] flex flex-col overflow-hidden animate-pop-in">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pl-[max(0.9rem,env(safe-area-inset-left))] pr-[max(0.9rem,env(safe-area-inset-right))] pt-[max(0.5rem,env(safe-area-inset-top))] pb-2.5 lg:px-5 lg:py-3.5 border-b-2 border-[#E5CFA9] bg-[#F7E8CC] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#D97706] border-2 border-[#2B1B12] flex items-center justify-center text-white shrink-0">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#2B1B12] leading-tight truncate">
                Activity Area Mini-Games
              </h2>
              <p className="text-[11px] font-bold text-[#6E513E] truncate">
                Single Player vs Smart Housemate AI · No login required
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close activity games"
            className="w-9 h-9 rounded-xl bg-[#FFF9EE] hover:bg-[#FEE2E2] border-2 border-[#2B1B12] flex items-center justify-center text-[#2B1B12] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Game Mode Selection */}
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#6E513E] mb-2">
              1. Choose Activity Game
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setMode('pasa_picha')}
                className={`p-3 rounded-2xl border-[2.5px] text-left cursor-pointer transition-all ${
                  mode === 'pasa_picha'
                    ? 'bg-[#DC2626] text-white border-[#2B1B12] shadow-[0_3px_0_#2B1B12]'
                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498] hover:bg-[#F6E8CC]'
                }`}
              >
                <div className="font-display text-base font-bold">Housemates Pasa-Picha</div>
                <div className={`text-[11px] font-bold mt-0.5 ${mode === 'pasa_picha' ? 'text-[#FEE2E2]' : 'text-[#6E513E]'}`}>
                  Indoor 2×3 Pizza Patintero · Switchable Defenders or Pizza Runner
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode('dowee_donut')}
                className={`p-3 rounded-2xl border-[2.5px] text-left cursor-pointer transition-all ${
                  mode === 'dowee_donut'
                    ? 'bg-[#EC4899] text-white border-[#2B1B12] shadow-[0_3px_0_#2B1B12]'
                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498] hover:bg-[#F6E8CC]'
                }`}
              >
                <div className="font-display text-base font-bold">Housemates Donut Dama</div>
                <div className={`text-[11px] font-bold mt-0.5 ${mode === 'dowee_donut' ? 'text-[#FCE7F3]' : 'text-[#6E513E]'}`}>
                  Indoor 8x8 Filipino Dama · Choco vs Strawberry Donuts
                </div>
              </button>
            </div>
          </div>

          {/* Side Picker */}
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#6E513E] mb-2">
              2. Pick Your Team
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setSide('a')}
                className={`py-2.5 px-3 rounded-2xl border-2 font-display text-sm sm:text-base font-bold cursor-pointer ${
                  side === 'a'
                    ? 'bg-[#2B1B12] text-[#FDE047] border-[#2B1B12] shadow-[0_3px_0_#D92654]'
                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                }`}
              >
                {mode === 'pasa_picha' ? 'Team Defenders (L1/CTR/L2)' : 'Team Choco (First Move)'}
              </button>
              <button
                type="button"
                onClick={() => setSide('b')}
                className={`py-2.5 px-3 rounded-2xl border-2 font-display text-sm sm:text-base font-bold cursor-pointer ${
                  side === 'b'
                    ? 'bg-[#2B1B12] text-[#FDE047] border-[#2B1B12] shadow-[0_3px_0_#D92654]'
                    : 'bg-[#FFFDF8] text-[#2B1B12] border-[#DEC498]'
                }`}
              >
                {mode === 'pasa_picha' ? 'Team Runners (Deliver Pizza)' : 'Team Strawberry (Flipped POV)'}
              </button>
            </div>
          </div>

          {/* Housemate Chibi Picker */}
          <div className="rounded-2xl bg-[#F6E8CC] border-2 border-[#DEC498] p-3">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#6E513E] mb-2">
              3. Choose Your Housemate Chibi (or Random)
            </p>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-48 overflow-y-auto pr-1">
              <button
                type="button"
                onClick={() => setCharacterId('random')}
                className={`flex flex-col items-center justify-center p-1.5 rounded-xl border-2 cursor-pointer ${
                  characterId === 'random'
                    ? 'bg-[#FEF3C7] border-[#D97706] shadow-[0_2px_0_#D97706]'
                    : 'bg-[#FFF9EE] border-[#DEC498]'
                }`}
              >
                <div className="w-8 h-8 rounded-lg bg-[#D97706]/15 flex items-center justify-center text-[#92400E]">
                  <Shuffle className="w-5 h-5" />
                </div>
                <span className="mt-0.5 text-[10px] font-extrabold text-[#2B1B12]">Random</span>
              </button>

              {playableCast.map((c) => {
                const active = characterId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCharacterId(c.id)}
                    className={`flex flex-col items-center p-1.5 rounded-xl border-2 cursor-pointer ${
                      active
                        ? 'bg-[#FFE4EC] border-[#D92654] shadow-[0_2px_0_#D92654]'
                        : 'bg-[#FFF9EE] border-[#DEC498] hover:bg-[#F3E5CA]'
                    }`}
                  >
                    <CastAvatar
                      characterId={c.id}
                      equippedSkins={equippedSkins}
                      customAvatar={c.customConfig}
                      customCharacters={customCharacters}
                      className="w-8 h-8"
                    />
                    <span className="mt-0.5 text-[10px] font-extrabold text-[#2B1B12] truncate w-full text-center">
                      {c.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t-2 border-[#E5CFA9] bg-[#F7E8CC] shrink-0">
          <button
            type="button"
            onClick={() => onStart({ mode, side, characterId })}
            className="w-full py-3 rounded-2xl bg-[#D92654] hover:bg-[#C41E49] text-white font-display text-lg font-bold border-[2.5px] border-[#2B1B12] shadow-[0_4px_0_#2B1B12] flex items-center justify-center gap-2 cursor-pointer ui-btn"
          >
            <Play className="w-5 h-5 fill-white" />
            <span>
              Play {mode === 'pasa_picha' ? 'Pasa-Picha' : 'Donut Dama'} vs AI
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
