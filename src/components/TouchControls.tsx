import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Hammer, Heart, Zap } from 'lucide-react';
import { BagItemIcon } from './SagaBoosterIcons';

interface TouchControlsProps {
  canHugNow: boolean;
  actionLabel?: string;
  actionKind?: 'hug' | 'bonk';
  actionCooldown?: number;
  hidePrimaryAction?: boolean;
  showSummonShea?: boolean;
  onSummonShea?: () => void;
  onJoystick: (dx: number, dy: number) => void;
  onSprintChange: (held: boolean) => void;
  onHug: () => void;
}

const DEADZONE = 0.12;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export const FloatingJoystick = memo(function FloatingJoystick({
  onJoystick,
}: {
  onJoystick: (dx: number, dy: number) => void;
}) {
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const baseRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const joystickCenterRef = useRef<{ cx: number; cy: number; maxDist: number } | null>(null);
  const joystickPointerIdRef = useRef<number | null>(null);
  const onJoystickRef = useRef(onJoystick);
  onJoystickRef.current = onJoystick;
  const [joystickPos, setJoystickPos] = useState<{ x: number; y: number } | null>(null);

  const joystickActive = joystickPos !== null;

  const setKnobOffset = useCallback((x: number, y: number) => {
    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }
  }, []);

  const updateFromClient = useCallback(
    (clientX: number, clientY: number) => {
      let center = joystickCenterRef.current;
      if (!center && baseRef.current) {
        const rect = baseRef.current.getBoundingClientRect();
        center = {
          cx: rect.left + rect.width / 2,
          cy: rect.top + rect.height / 2,
          maxDist: Math.max(22, rect.width * 0.31),
        };
        joystickCenterRef.current = center;
      }
      if (!center) return;

      const dx = clientX - center.cx;
      const dy = clientY - center.cy;
      const dist = Math.hypot(dx, dy);

      if (dist <= 0.5) {
        setKnobOffset(0, 0);
        onJoystickRef.current(0, 0);
        return;
      }

      const clamped = Math.min(dist, center.maxDist);
      const rawRatio = clamped / center.maxDist;
      const dirX = dx / dist;
      const dirY = dy / dist;

      setKnobOffset(dirX * clamped, dirY * clamped);

      if (rawRatio < DEADZONE) {
        onJoystickRef.current(0, 0);
        return;
      }

      const scaled = (rawRatio - DEADZONE) / (1 - DEADZONE);
      onJoystickRef.current(dirX * scaled, dirY * scaled);
    },
    [setKnobOffset],
  );

  const resetJoystick = useCallback(() => {
    joystickPointerIdRef.current = null;
    joystickCenterRef.current = null;
    setJoystickPos(null);
    setKnobOffset(0, 0);
    onJoystickRef.current(0, 0);
  }, [setKnobOffset]);

  // Register global pointer listeners ONCE on mount so parent state updates
  // (like 12Hz/25Hz Tag snapshots or pressing Run) never reset active joystick movement.
  useEffect(() => {
    const onGlobalPointerMove = (e: PointerEvent) => {
      if (joystickPointerIdRef.current !== e.pointerId) return;
      updateFromClient(e.clientX, e.clientY);
    };
    const onGlobalPointerUp = (e: PointerEvent) => {
      if (joystickPointerIdRef.current === e.pointerId) {
        resetJoystick();
      }
    };
    const onWindowResize = () => resetJoystick();
    const onWindowBlur = () => resetJoystick();

    window.addEventListener('pointermove', onGlobalPointerMove, { passive: true });
    window.addEventListener('pointerup', onGlobalPointerUp);
    window.addEventListener('pointercancel', onGlobalPointerUp);
    window.addEventListener('resize', onWindowResize);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('pointermove', onGlobalPointerMove);
      window.removeEventListener('pointerup', onGlobalPointerUp);
      window.removeEventListener('pointercancel', onGlobalPointerUp);
      window.removeEventListener('resize', onWindowResize);
      window.removeEventListener('blur', onWindowBlur);
      onJoystickRef.current(0, 0);
    };
  }, [resetJoystick, updateFromClient]);

  return (
    <div
      ref={zoneRef}
      role="application"
      aria-label="Movement joystick"
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (joystickPointerIdRef.current !== null) return;
        const zoneEl = zoneRef.current;
        const baseEl = baseRef.current;
        if (!zoneEl || !baseEl) return;

        const zoneRect = zoneEl.getBoundingClientRect();
        const baseSize = baseEl.offsetWidth || 112;
        const baseRadius = baseSize / 2;
        const edgePad = 6;

        const minX = baseRadius + edgePad;
        const maxX = Math.max(minX, zoneRect.width - baseRadius - edgePad);
        const minY = baseRadius + edgePad;
        const maxY = Math.max(minY, zoneRect.height - baseRadius - edgePad);

        const localX = clamp(e.clientX - zoneRect.left, minX, maxX);
        const localY = clamp(e.clientY - zoneRect.top, minY, maxY);

        joystickCenterRef.current = {
          cx: zoneRect.left + localX,
          cy: zoneRect.top + localY,
          maxDist: Math.max(22, baseSize * 0.31),
        };
        joystickPointerIdRef.current = e.pointerId;
        setJoystickPos({ x: localX, y: localY });

        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore unsupported capture; window pointermove still tracks reliably
        }
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (joystickPointerIdRef.current !== e.pointerId) return;
        e.preventDefault();
        e.stopPropagation();
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (joystickPointerIdRef.current !== e.pointerId) return;
        resetJoystick();
      }}
      onPointerCancel={(e) => {
        if (joystickPointerIdRef.current !== e.pointerId) return;
        resetJoystick();
      }}
      className="pointer-events-auto absolute left-0 bottom-0 top-1/2 w-1/2 touch-none select-none"
    >
      <div
        ref={baseRef}
        style={
          joystickPos
            ? {
                left: `${joystickPos.x}px`,
                top: `${joystickPos.y}px`,
                transform: 'translate(-50%, -50%)',
              }
            : undefined
        }
        className={`pointer-events-none absolute w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 lg:w-36 lg:h-36 flex items-center justify-center rounded-full border-[2.5px] backdrop-blur-[2px] select-none transition-[background-color,border-color,box-shadow,opacity] duration-150 ${
          joystickPos
            ? 'bg-[#221710]/65 border-white shadow-[0_8px_24px_rgba(0,0,0,0.45),0_0_0_4px_rgba(59,130,246,0.3)] opacity-100'
            : 'left-[max(1rem,env(safe-area-inset-left))] sm:left-[max(1.5rem,env(safe-area-inset-left))] md:left-[max(2rem,env(safe-area-inset-left))] lg:left-[max(2.5rem,env(safe-area-inset-left))] bottom-[max(0.85rem,env(safe-area-inset-bottom))] md:bottom-[max(1.35rem,env(safe-area-inset-bottom))] lg:bottom-[max(1.65rem,env(safe-area-inset-bottom))] bg-[#221710]/45 border-[#FFF8EA]/70 shadow-[0_6px_18px_rgba(0,0,0,0.32)] opacity-85'
        }`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 lg:w-24 lg:h-24 rounded-full border border-[#FFF8EA]/25"
        />
        <span aria-hidden="true" className="pointer-events-none absolute top-2 md:top-2.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#FFF8EA]/55" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-2 md:bottom-2.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#FFF8EA]/55" />
        <span aria-hidden="true" className="pointer-events-none absolute left-2 md:left-2.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[#FFF8EA]/55" />
        <span aria-hidden="true" className="pointer-events-none absolute right-2 md:right-2.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[#FFF8EA]/55" />
        <div
          ref={knobRef}
          className={`pointer-events-none relative w-10 h-10 sm:w-11 sm:h-11 md:w-[52px] md:h-[52px] lg:w-14 lg:h-14 rounded-full bg-gradient-to-b from-[#3B82F6] to-[#1D4ED8] border-[3px] border-white shadow-[0_4px_10px_rgba(0,0,0,0.42)] flex items-center justify-center will-change-transform ${
            joystickActive ? 'transition-none' : 'transition-transform duration-150 ease-out'
          }`}
        >
          <span className="w-4 h-4 md:w-5 md:h-5 rounded-full bg-white/25" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
});

export const TouchControls = memo(function TouchControls({
  canHugNow,
  actionLabel = 'Hug',
  actionKind = 'hug',
  actionCooldown = 0,
  hidePrimaryAction = false,
  showSummonShea = false,
  onSummonShea,
  onJoystick,
  onSprintChange,
  onHug,
}: TouchControlsProps) {
  const sprintPointerIdRef = useRef<number | null>(null);
  const hugPointerIdRef = useRef<number | null>(null);
  const onSprintChangeRef = useRef(onSprintChange);
  onSprintChangeRef.current = onSprintChange;
  const onHugRef = useRef(onHug);
  onHugRef.current = onHug;
  const onSummonSheaRef = useRef(onSummonShea);
  onSummonSheaRef.current = onSummonShea;
  const [sprinting, setSprinting] = useState(false);
  const [hugPressed, setHugPressed] = useState(false);

  const releaseSprint = useCallback(() => {
    sprintPointerIdRef.current = null;
    setSprinting(false);
    onSprintChangeRef.current(false);
  }, []);

  const releaseHug = useCallback(() => {
    hugPointerIdRef.current = null;
    setHugPressed(false);
  }, []);

  // Register once on mount so parent snapshot updates never reset active Sprint holds.
  useEffect(() => {
    const onGlobalPointerUp = (e: PointerEvent) => {
      if (sprintPointerIdRef.current === e.pointerId) {
        releaseSprint();
      }
      if (hugPointerIdRef.current === e.pointerId) {
        releaseHug();
      }
    };

    const onWindowBlur = () => {
      releaseSprint();
      releaseHug();
    };

    window.addEventListener('pointerup', onGlobalPointerUp);
    window.addEventListener('pointercancel', onGlobalPointerUp);
    window.addEventListener('blur', onWindowBlur);

    return () => {
      window.removeEventListener('pointerup', onGlobalPointerUp);
      window.removeEventListener('pointercancel', onGlobalPointerUp);
      window.removeEventListener('blur', onWindowBlur);
      onSprintChangeRef.current(false);
    };
  }, [releaseHug, releaseSprint]);

  return (
    <div
      data-touch-controls="true"
      onContextMenu={(e) => e.preventDefault()}
      className="pointer-events-none absolute inset-0 z-20 select-none"
    >
      <FloatingJoystick onJoystick={onJoystick} />

      {/* Bottom-right Sprint + Action Buttons (ergonomic thumb arc for phone & tablet) */}
      <div className="pointer-events-auto absolute right-[max(1rem,env(safe-area-inset-right))] sm:right-[max(1.5rem,env(safe-area-inset-right))] md:right-[max(2rem,env(safe-area-inset-right))] lg:right-[max(2.5rem,env(safe-area-inset-right))] bottom-[max(0.85rem,env(safe-area-inset-bottom))] md:bottom-[max(1.35rem,env(safe-area-inset-bottom))] lg:bottom-[max(1.65rem,env(safe-area-inset-bottom))] flex items-end gap-2.5 sm:gap-3.5 md:gap-4 touch-none select-none">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (sprintPointerIdRef.current !== null) return;
            sprintPointerIdRef.current = e.pointerId;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore unsupported capture
            }
            setSprinting(true);
            onSprintChangeRef.current(true);
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            if (sprintPointerIdRef.current !== e.pointerId) return;
            releaseSprint();
          }}
          onPointerCancel={(e) => {
            e.stopPropagation();
            if (sprintPointerIdRef.current !== e.pointerId) return;
            releaseSprint();
          }}
          onLostPointerCapture={(e) => {
            if (sprintPointerIdRef.current === e.pointerId) {
              releaseSprint();
            }
          }}
          className={`${
            hidePrimaryAction
              ? 'w-[72px] h-[72px] sm:w-20 sm:h-20 md:w-[88px] md:h-[88px] lg:w-24 lg:h-24 border-4 text-sm sm:text-base md:text-lg'
              : 'mb-0.5 md:mb-1 w-14 h-14 sm:w-16 sm:h-16 md:w-[74px] md:h-[74px] lg:w-20 lg:h-20 border-[3px] text-xs sm:text-sm md:text-[15px]'
          } rounded-full border-white font-display font-bold text-white flex flex-col items-center justify-center gap-0.5 touch-none select-none cursor-pointer transition-[transform,box-shadow,background-color] duration-100 ease-out ${
            sprinting
              ? 'bg-[#047857] translate-y-1 scale-95 shadow-[0_2px_0_#064E3B]'
              : 'bg-[#059669] shadow-[0_5px_0_#064E3B]'
          }`}
          aria-pressed={sprinting}
          aria-label="Hold to run"
        >
          <Zap
            className={`${hidePrimaryAction ? 'w-5 h-5 md:w-6 md:h-6' : 'w-4 h-4 md:w-5 md:h-5'} fill-white shrink-0`}
            aria-hidden="true"
          />
          <span>Run</span>
        </button>

        {(!hidePrimaryAction || (showSummonShea && onSummonShea)) && (
          <div className="flex flex-col items-center gap-2.5 sm:gap-3">
            {showSummonShea && onSummonShea && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onSummonSheaRef.current?.();
                }}
                aria-label="Summon Shea to distract Jeo for 30 seconds"
                title="Summon Shea"
                className="w-12 h-12 sm:w-14 sm:h-14 md:w-[60px] md:h-[60px] rounded-full bg-gradient-to-b from-[#FCE7F3] to-[#FBCFE8] border-[3px] border-white shadow-[0_4px_0_#9D174D,0_0_16px_rgba(244,114,182,0.45)] flex items-center justify-center touch-none select-none cursor-pointer transition-transform duration-100 ease-out active:translate-y-1 active:scale-95 animate-pop-in"
              >
                <BagItemIcon id="summon_shea" className="w-8 h-8 sm:w-9 sm:h-9 shrink-0" />
              </button>
            )}

            {!hidePrimaryAction && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (hugPointerIdRef.current !== null) return;
                  hugPointerIdRef.current = e.pointerId;
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // ignore unsupported capture
                  }
                  setHugPressed(true);
                  onHugRef.current();
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  if (hugPointerIdRef.current !== e.pointerId) return;
                  releaseHug();
                }}
                onPointerCancel={(e) => {
                  e.stopPropagation();
                  if (hugPointerIdRef.current !== e.pointerId) return;
                  releaseHug();
                }}
                onLostPointerCapture={(e) => {
                  if (hugPointerIdRef.current === e.pointerId) {
                    releaseHug();
                  }
                }}
                className={`w-[68px] h-[68px] sm:w-[76px] sm:h-[76px] md:w-[88px] md:h-[88px] lg:w-24 lg:h-24 rounded-full border-4 border-white font-display font-bold text-sm sm:text-base md:text-lg text-white flex flex-col items-center justify-center gap-0.5 touch-none select-none cursor-pointer transition-[transform,box-shadow,background-color,opacity] duration-100 ease-out ${
                  actionKind === 'bonk'
                    ? actionCooldown > 0
                      ? 'bg-[#64748B] opacity-85 shadow-[0_4px_0_#334155]'
                      : hugPressed
                        ? 'bg-[#1E40AF] translate-y-1 scale-95 shadow-[0_2px_0_#172554]'
                        : canHugNow
                          ? 'bg-[#2563EB] scale-105 shadow-[0_6px_0_#172554,0_0_0_6px_rgba(59,130,246,0.42)]'
                          : 'bg-[#244EC2] shadow-[0_6px_0_#172554]'
                    : hugPressed
                      ? `${canHugNow ? 'bg-[#E11D48]' : 'bg-[#C41E49]'} translate-y-1 scale-95 shadow-[0_2px_0_#881337]`
                      : canHugNow
                        ? 'bg-[#E11D48] scale-105 shadow-[0_6px_0_#881337,0_0_0_6px_rgba(232,54,99,0.38)]'
                        : 'bg-[#D92654] shadow-[0_6px_0_#881337]'
                }`}
                aria-label={actionKind === 'bonk' ? 'Swing mop to bonk Ronnie' : actionLabel}
              >
                {actionKind === 'bonk' ? (
                  <Hammer className="w-5 h-5 md:w-6 md:h-6 lg:w-7 lg:h-7 shrink-0" aria-hidden="true" />
                ) : (
                  <Heart className="w-5 h-5 md:w-6 md:h-6 lg:w-7 lg:h-7 fill-white shrink-0" aria-hidden="true" />
                )}
                <span className="truncate max-w-[78px]">
                  {actionKind === 'bonk' && actionCooldown > 0 ? `${actionCooldown.toFixed(1)}s` : actionLabel}
                </span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
});
