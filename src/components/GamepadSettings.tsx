import { useEffect, useRef, useState } from 'react';
import { Gamepad2, RotateCcw } from 'lucide-react';
import { sound } from '../game/sound';
import {
  captureNextGamepadButton,
  DEFAULT_GAMEPAD_BINDINGS,
  gamepadButtonLabel,
  GAMEPAD_BINDINGS_CHANGED_EVENT,
  loadGamepadBindings,
  resetGamepadBindings,
  saveGamepadBindings,
  type GamepadBindings,
} from '../game/gamepad';

type BindableAction = 'hugButton' | 'sprintButton' | 'pauseButton';

const ACTION_LABELS: Record<BindableAction, string> = {
  hugButton: 'Hug Button',
  sprintButton: 'Sprint Button',
  pauseButton: 'Pause Button',
};

function readConnectedPad(): { connected: boolean; name: string } {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return { connected: false, name: '' };
  }
  const pads = navigator.getGamepads();
  if (!pads) return { connected: false, name: '' };
  for (const pad of pads) {
    if (pad && pad.connected) {
      return { connected: true, name: pad.id || 'Controller' };
    }
  }
  return { connected: false, name: '' };
}

export function GamepadSettingsPanel() {
  const [bindings, setBindings] = useState<GamepadBindings>(() => loadGamepadBindings());
  const [padStatus, setPadStatus] = useState<{ connected: boolean; name: string }>(() =>
    readConnectedPad(),
  );
  const [capturing, setCapturing] = useState<BindableAction | null>(null);
  const captureAbortRef = useRef<AbortController | null>(null);

  // Poll connection status so the panel reflects plugs/unplugs without events.
  useEffect(() => {
    const interval = window.setInterval(() => {
      setPadStatus(readConnectedPad());
    }, 700);
    return () => window.clearInterval(interval);
  }, []);

  // Keep bindings in sync if changed elsewhere (e.g. another tab via storage).
  useEffect(() => {
    const reload = () => setBindings(loadGamepadBindings());
    window.addEventListener(GAMEPAD_BINDINGS_CHANGED_EVENT, reload);
    window.addEventListener('storage', reload);
    return () => {
      window.removeEventListener(GAMEPAD_BINDINGS_CHANGED_EVENT, reload);
      window.removeEventListener('storage', reload);
    };
  }, []);

  useEffect(() => {
    return () => captureAbortRef.current?.abort();
  }, []);

  const commit = (next: GamepadBindings) => {
    setBindings(next);
    saveGamepadBindings(next);
    sound.playClick();
  };

  const startCapture = (action: BindableAction) => {
    if (capturing) return;
    captureAbortRef.current?.abort();
    const controller = new AbortController();
    captureAbortRef.current = controller;
    setCapturing(action);
    sound.playClick();
    captureNextGamepadButton(controller.signal)
      .then((index) => {
        commit({ ...bindings, [action]: index });
      })
      .catch(() => {
        // aborted — keep previous binding
      })
      .finally(() => {
        setCapturing(null);
        captureAbortRef.current = null;
      });
  };

  const handleReset = () => {
    captureAbortRef.current?.abort();
    setCapturing(null);
    setBindings(resetGamepadBindings());
    sound.playClick();
  };

  const bindableActions: BindableAction[] = ['hugButton', 'sprintButton', 'pauseButton'];

  return (
    <div className="rounded-2xl bg-[#FBF2E1] border-2 border-[#DEC498] px-3.5 py-2.5 lg:px-4 lg:py-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Gamepad2
            className={`w-4 h-4 lg:w-5 lg:h-5 shrink-0 ${padStatus.connected ? 'text-[#059669]' : 'text-[#9A4B16]'
              }`}
            aria-hidden="true"
          />
          <span className="text-xs lg:text-sm font-extrabold text-[#2B1B12]">
            Controller (PS4 / PS5 / Xbox)
          </span>
        </div>
        <span
          className={`text-[10px] lg:text-[11px] font-extrabold px-2 py-0.5 rounded-lg border shrink-0 ${padStatus.connected
            ? 'bg-[#ECFDF5] border-[#059669] text-[#047857]'
            : 'bg-[#EFE0C3] border-[#D4B887] text-[#7A5B44]'
            }`}
        >
          {padStatus.connected ? `Connected: ${padStatus.name}` : 'No controller'}
        </span>
      </div>

      <p className="mt-1 text-[10px] lg:text-[11px] font-bold text-[#7A5B44] leading-snug">
        Plug in a controller via USB or Bluetooth, then press any button to connect.
      </p>

      {padStatus.connected && (
        <div className="mt-2.5 space-y-2">
          {/* Movement stick */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] lg:text-xs font-extrabold text-[#4A3222]">
              Movement Stick
            </span>
            <div className="inline-grid grid-cols-2 rounded-xl bg-[#EFE0C3] p-0.5 border border-[#D4B887] shrink-0">
              {(['left', 'right'] as const).map((stick) => {
                const active = bindings.moveStick === stick;
                return (
                  <button
                    key={stick}
                    type="button"
                    onClick={() => commit({ ...bindings, moveStick: stick })}
                    className={`px-3 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer transition-colors ${active
                      ? 'bg-[#2B1B12] text-[#FFF9EE]'
                      : 'text-[#5A3F2D] hover:text-[#2B1B12]'
                      }`}
                  >
                    {stick === 'left' ? 'Left Stick' : 'Right Stick'}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Deadzone */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] lg:text-xs font-extrabold text-[#4A3222]">
              Stick Deadzone
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <input
                type="range"
                min={0}
                max={0.5}
                step={0.01}
                value={bindings.deadzone}
                onChange={(e) =>
                  setBindings({ ...bindings, deadzone: Number(e.target.value) })
                }
                onMouseUp={() => commit(bindings)}
                onTouchEnd={() => commit(bindings)}
                className="w-24 accent-[#244EC2]"
                aria-label="Joystick deadzone"
              />
              <span className="text-[11px] font-extrabold text-[#5A3F2D] tabular-nums w-9 text-right">
                {Math.round(bindings.deadzone * 100)}%
              </span>
            </div>
          </div>

          {/* Button bindings */}
          {bindableActions.map((action) => {
            const isCapturing = capturing === action;
            const isOtherCapturing = capturing !== null && !isCapturing;
            return (
              <div key={action} className="flex items-center justify-between gap-2">
                <span className="text-[11px] lg:text-xs font-extrabold text-[#4A3222]">
                  {ACTION_LABELS[action]}
                </span>
                <button
                  type="button"
                  disabled={isOtherCapturing}
                  onClick={() => startCapture(action)}
                  className={`px-3 py-1 rounded-xl text-[11px] font-extrabold border-2 border-[#2B1B12] cursor-pointer ui-btn shrink-0 ${isCapturing
                    ? 'bg-[#E83663] text-white animate-pulse'
                    : 'bg-[#F3E5CA] hover:bg-[#E7D0A5] text-[#2B1B12]'
                    } ${isOtherCapturing ? 'opacity-50' : ''}`}
                >
                  {isCapturing ? 'Press a button…' : gamepadButtonLabel(bindings[action])}
                </button>
              </div>
            );
          })}

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#EFE0C3] hover:bg-[#E2CDA4] border-2 border-[#D4B887] text-[11px] font-extrabold text-[#5A3F2D] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset Defaults
            </button>
          </div>
        </div>
      )}

      {!padStatus.connected && (
        <p className="mt-2 text-[10px] font-bold text-[#7A5B44] leading-snug">
          Tip: In Chrome/Edge, the controller may only appear after you press a button on it.
          PS4/PS5 controllers also work over USB cable.
        </p>
      )}
    </div>
  );
}

