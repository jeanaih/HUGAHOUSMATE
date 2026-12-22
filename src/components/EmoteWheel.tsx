import { Smile } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { EmoteKind } from '../game/types';

interface EmoteWheelProps {
  activeEmote?: EmoteKind | null;
  onSelectEmote: (kind: EmoteKind) => void;
  disabled?: boolean;
  className?: string;
}

const EMOTES: Array<{ kind: EmoteKind; emoji: string; label: string }> = [
  { kind: 'dance', emoji: '💃', label: 'Dance' },
  { kind: 'wave', emoji: '👋', label: 'Wave' },
  { kind: 'heart', emoji: '💖', label: 'Love' },
  { kind: 'flex', emoji: '💪', label: 'Flex' },
  { kind: 'bonk', emoji: '😜', label: 'Tease' },
];

export function EmoteWheel({
  activeEmote = null,
  onSelectEmote,
  disabled = false,
  className = '',
}: EmoteWheelProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [open]);

  return (
    <div
      ref={rootRef}
      onMouseDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className={`pointer-events-auto relative inline-flex items-center gap-1.5 ${className}`}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open Emote Wheel"
        aria-expanded={open}
        title="Emotes [B]"
        className={`ui-icon-btn h-9 sm:h-10 px-2.5 rounded-xl border-2 border-[#2B1B12] shadow-[0_3px_0_#2B1B12] flex items-center gap-1.5 text-xs font-display font-bold cursor-pointer disabled:opacity-50 ${
          open || activeEmote
            ? 'bg-[#FEF3C7] text-[#92400E]'
            : 'bg-[#FFF9EE] hover:bg-[#F3E5CA] text-[#2B1B12]'
        }`}
      >
        <Smile className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">Emote</span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Housemate Emotes"
          className="absolute left-0 top-full mt-1.5 z-40 flex items-center gap-1 p-1.5 rounded-2xl bg-[#FFF9EE] border-2 border-[#2B1B12] shadow-[0_5px_0_#2B1B12] animate-pop-in"
        >
          {EMOTES.map((em) => (
            <button
              key={em.kind}
              type="button"
              role="menuitem"
              onClick={() => {
                onSelectEmote(em.kind);
                setOpen(false);
              }}
              title={em.label}
              className="flex flex-col items-center justify-center min-w-[42px] px-1.5 py-1 rounded-xl hover:bg-[#FDE68A] active:scale-95 transition-transform cursor-pointer"
            >
              <span className="text-base leading-none">{em.emoji}</span>
              <span className="text-[9px] font-extrabold text-[#4A3222] mt-0.5 leading-none">
                {em.label}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
