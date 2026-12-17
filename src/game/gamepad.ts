// Gamepad (PS2/PS3/PS4/PS5, Xbox, Switch Pro, generic) support via the
// browser Gamepad API. Works with the standard mapping layout shared by all
// modern consoles; bindings are configurable and persisted in localStorage.

export interface GamepadBindings {
  /** Which analog stick drives movement. */
  moveStick: 'left' | 'right';
  /** Per-axis deadzone, 0..0.9. */
  deadzone: number;
  /** Button index that triggers a hug (edge-triggered). */
  hugButton: number;
  /** Button index held to sprint. */
  sprintButton: number;
  /** Button index that toggles pause (edge-triggered). */
  pauseButton: number;
}

export const DEFAULT_GAMEPAD_BINDINGS: GamepadBindings = {
  moveStick: 'left',
  deadzone: 0.18,
  hugButton: 2, // X / Square
  sprintButton: 5, // RB / R1
  pauseButton: 9, // Start / Options / Menu
};

export const GAMEPAD_BINDINGS_STORAGE_KEY = 'hah-gamepad-bindings';
export const GAMEPAD_BINDINGS_CHANGED_EVENT = 'hah:gamepad-bindings-changed';

export const GAMEPAD_BUTTON_LABELS: readonly string[] = [
  'A / Cross',
  'B / Circle',
  'X / Square',
  'Y / Triangle',
  'LB / L1',
  'RB / R1',
  'LT / L2',
  'RT / R2',
  'Back / Select / Create',
  'Start / Options / Menu',
  'L3 / Left Stick Press',
  'R3 / Right Stick Press',
  'D-Pad Up',
  'D-Pad Down',
  'D-Pad Left',
  'D-Pad Right',
  'Home / PS / Xbox',
];

export function gamepadButtonLabel(index: number): string {
  return GAMEPAD_BUTTON_LABELS[index] ?? `Button ${index}`;
}

function clampNum(val: unknown, fallback: number, min: number, max: number): number {
  return typeof val === 'number' && Number.isFinite(val) ? Math.min(max, Math.max(min, val)) : fallback;
}

export function loadGamepadBindings(): GamepadBindings {
  const base = { ...DEFAULT_GAMEPAD_BINDINGS };
  try {
    const raw = window.localStorage.getItem(GAMEPAD_BINDINGS_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<GamepadBindings>;
    return {
      moveStick: parsed.moveStick === 'right' ? 'right' : 'left',
      deadzone: clampNum(parsed.deadzone, base.deadzone, 0, 0.9),
      hugButton: clampNum(parsed.hugButton, base.hugButton, 0, 32),
      sprintButton: clampNum(parsed.sprintButton, base.sprintButton, 0, 32),
      pauseButton: clampNum(parsed.pauseButton, base.pauseButton, 0, 32),
    };
  } catch {
    return base;
  }
}

export function saveGamepadBindings(bindings: GamepadBindings): void {
  try {
    window.localStorage.setItem(GAMEPAD_BINDINGS_STORAGE_KEY, JSON.stringify(bindings));
  } catch {
    // ignore storage quota errors
  }
  window.dispatchEvent(new CustomEvent(GAMEPAD_BINDINGS_CHANGED_EVENT));
}

export function resetGamepadBindings(): GamepadBindings {
  saveGamepadBindings(DEFAULT_GAMEPAD_BINDINGS);
  return { ...DEFAULT_GAMEPAD_BINDINGS };
}

export interface GamepadCallbacks {
  /** Normalized movement vector, x: -1..1 (right+), y: -1..1 (down+). */
  onMove: (x: number, y: number) => void;
  onSprint: (held: boolean) => void;
  onHug: () => void;
  onPause: () => void;
  onConnectedChange?: (connected: boolean, name: string) => void;
}

function applyDeadzone(value: number, deadzone: number): number {
  const abs = Math.abs(value);
  if (abs <= deadzone) return 0;
  const scaled = (abs - deadzone) / (1 - deadzone);
  return Math.sign(value) * Math.min(1, scaled);
}

function isButtonPressed(button: GamepadButton | undefined): boolean {
  if (!button) return false;
  return button.pressed || button.value > 0.5;
}

/**
 * Polls the Gamepad API every animation frame and forwards normalized input
 * to the engine. Safe to instantiate once per app session.
 */
export class GamepadManager {
  private rafId = 0;
  private running = false;
  private prevButtons: boolean[] = [];
  private bindings: GamepadBindings;
  private cb: GamepadCallbacks;
  private wasConnected = false;
  private connectedName = '';
  private hadPad = false;

  constructor(cb: GamepadCallbacks, bindings?: GamepadBindings) {
    this.cb = cb;
    this.bindings = bindings ?? loadGamepadBindings();
  }

  public reloadBindings(): void {
    this.bindings = loadGamepadBindings();
  }

  public start(): void {
    if (this.running) return;
    this.running = true;
    const loop = () => {
      if (!this.running) return;
      this.poll();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public stop(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  private poll(): void {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      this.updateConnection(false, '');
      return;
    }
    const pads = navigator.getGamepads();
    let pad: Gamepad | null = null;
    if (pads) {
      for (const candidate of pads) {
        if (candidate && candidate.connected) {
          pad = candidate;
          break;
        }
      }
    }

    if (!pad) {
      // No controller: release any held gamepad input once so it doesn't
      // keep overriding keyboard/touch input every frame.
      if (this.hadPad) {
        this.hadPad = false;
        this.cb.onMove(0, 0);
        this.cb.onSprint(false);
      }
      this.prevButtons = [];
      this.updateConnection(false, '');
      return;
    }
    this.hadPad = true;

    this.updateConnection(true, pad.id || 'Controller');

    const b = this.bindings;
    const dz = b.deadzone;

    // Movement: configured analog stick + D-Pad as bonus input.
    const stickBase = b.moveStick === 'right' ? 2 : 0;
    let mx = applyDeadzone(pad.axes[stickBase] ?? 0, dz);
    let my = applyDeadzone(pad.axes[stickBase + 1] ?? 0, dz);

    const dpadLeft = isButtonPressed(pad.buttons[14]);
    const dpadRight = isButtonPressed(pad.buttons[15]);
    const dpadUp = isButtonPressed(pad.buttons[12]);
    const dpadDown = isButtonPressed(pad.buttons[13]);
    if (dpadLeft) mx -= 1;
    if (dpadRight) mx += 1;
    if (dpadUp) my -= 1;
    if (dpadDown) my += 1;

    const mag = Math.hypot(mx, my);
    if (mag > 1) {
      mx /= mag;
      my /= mag;
    }
    this.cb.onMove(mx, my);
    this.cb.onSprint(isButtonPressed(pad.buttons[b.sprintButton]));

    // Edge-triggered buttons.
    const count = Math.max(pad.buttons.length, this.prevButtons.length, 17);
    for (let i = 0; i < count; i++) {
      const pressed = isButtonPressed(pad.buttons[i]);
      const wasPressed = this.prevButtons[i] ?? false;
      if (pressed && !wasPressed) {
        if (i === b.hugButton) this.cb.onHug();
        else if (i === b.pauseButton) this.cb.onPause();
      }
      this.prevButtons[i] = pressed;
    }
  }

  private updateConnection(connected: boolean, name: string): void {
    if (connected === this.wasConnected && name === this.connectedName) return;
    this.wasConnected = connected;
    this.connectedName = name;
    this.cb.onConnectedChange?.(connected, name);
  }
}

/**
 * Resolves with the index of the next gamepad button pressed. Used by the
 * settings UI for button remapping. Rejects if `signal` aborts.
 */
export function captureNextGamepadButton(signal?: AbortSignal): Promise<number> {
  return new Promise((resolve, reject) => {
    let rafId = 0;
    let prev: boolean[] = [];
    const cleanup = () => {
      cancelAnimationFrame(rafId);
      signal?.removeEventListener('abort', onAbort);
    };
    const onAbort = () => {
      cleanup();
      reject(new DOMException('Capture cancelled', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });

    const loop = () => {
      if (signal?.aborted) {
        onAbort();
        return;
      }
      const pads = typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function'
        ? navigator.getGamepads()
        : null;
      let pad: Gamepad | null = null;
      if (pads) {
        for (const candidate of pads) {
          if (candidate && candidate.connected) {
            pad = candidate;
            break;
          }
        }
      }
      if (pad) {
        for (let i = 0; i < pad.buttons.length; i++) {
          const pressed = isButtonPressed(pad.buttons[i]);
          if (pressed && !(prev[i] ?? false)) {
            cleanup();
            resolve(i);
            return;
          }
          prev[i] = pressed;
        }
      } else {
        prev = [];
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
  });
}
