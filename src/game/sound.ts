const BGM_SRC =
  '/assets/aistudio/eajhian_-_o_.mp3_-_1797486392377_2026-12-17_13_46_e5dc620d.m4a';
const JEYOWAH_SFX_SRC = '/assets/aistudio/Vocals__21445_ffec4402.m4a';
const BGM_VOLUME_NORMAL = 0.34;
const BGM_VOLUME_DUCKED = 0.16;

class SoundManager {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgm: HTMLAudioElement | null = null;
  private bgmDesired = false;
  private bgmDucked = false;
  private vocalDucking = false;
  private jeyowahAudio: HTMLAudioElement | null = null;
  private jeyowahUnlocked = false;
  private lastJeyowahAt = 0;
  private lifecycleBound = false;
  private removeGestureListeners: (() => void) | null = null;

  constructor() {
    try {
      this.muted = localStorage.getItem('hug-a-housemate-muted') === '1';
    } catch {
      this.muted = false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(value: boolean): void {
    this.muted = value;
    try {
      localStorage.setItem('hug-a-housemate-muted', value ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    if (this.bgm) {
      this.bgm.muted = value;
      if (value) {
        this.bgm.pause();
      } else if (this.bgmDesired && (typeof document === 'undefined' || !document.hidden)) {
        this.tryPlayBgm();
      }
    }
    if (value) {
      this.stopVoiceLines();
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.playClick();
    }
    return this.muted;
  }

  public startBgm(): void {
    this.bgmDesired = true;
    this.bindLifecycleListeners();
    this.ensureJeyowahAudio();
    this.tryPlayBgm();
  }

  private getTargetBgmVolume(): number {
    return this.bgmDucked || this.vocalDucking ? BGM_VOLUME_DUCKED : BGM_VOLUME_NORMAL;
  }

  private updateBgmVolume(): void {
    if (this.bgm) {
      this.bgm.volume = this.getTargetBgmVolume();
    }
  }

  public setBgmDucked(ducked: boolean): void {
    this.bgmDucked = ducked;
    this.updateBgmVolume();
  }

  private ensureBgm(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.bgm) {
      const audio = new Audio(BGM_SRC);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = this.getTargetBgmVolume();
      audio.muted = this.muted;
      // Extra guard so the track seamlessly restarts on browsers with .m4a loop quirks
      audio.addEventListener('ended', () => {
        if (this.bgmDesired && !this.muted && (typeof document === 'undefined' || !document.hidden)) {
          audio.currentTime = 0;
          void audio.play().catch(() => {});
        }
      });
      this.bgm = audio;
    }
    return this.bgm;
  }

  private ensureJeyowahAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.jeyowahAudio) {
      const audio = new Audio(JEYOWAH_SFX_SRC);
      audio.preload = 'auto';
      audio.volume = 0.92;
      const releaseDuck = () => {
        this.vocalDucking = false;
        this.updateBgmVolume();
      };
      audio.addEventListener('ended', releaseDuck);
      audio.addEventListener('pause', releaseDuck);
      audio.addEventListener('error', releaseDuck);
      this.jeyowahAudio = audio;
    }
    return this.jeyowahAudio;
  }

  public stopVoiceLines(): void {
    this.vocalDucking = false;
    this.updateBgmVolume();
    if (this.jeyowahAudio) {
      this.jeyowahAudio.pause();
      try {
        this.jeyowahAudio.currentTime = 0;
      } catch {
        // ignore seek errors before metadata loads
      }
    }
  }

  private tryPlayBgm(): void {
    if (this.muted || (typeof document !== 'undefined' && document.hidden)) return;
    const bgm = this.ensureBgm();
    if (!bgm) return;
    bgm.muted = false;
    bgm.volume = this.getTargetBgmVolume();
    if (!bgm.paused) {
      this.removeGestureListeners?.();
      this.removeGestureListeners = null;
      return;
    }
    const playPromise = bgm.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          this.removeGestureListeners?.();
          this.removeGestureListeners = null;
        })
        .catch(() => {
          // Autoplay blocked until first user interaction
        });
    }
  }

  private primeJeyowahOnGesture(): void {
    if (this.jeyowahUnlocked || this.muted) return;
    const audio = this.ensureJeyowahAudio();
    if (!audio) return;
    this.jeyowahUnlocked = true;
    const prevMuted = audio.muted;
    audio.muted = true;
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        audio.pause();
        try {
          audio.currentTime = 0;
        } catch {
          // ignore
        }
        audio.muted = prevMuted;
      }).catch(() => {
        audio.muted = prevMuted;
        this.jeyowahUnlocked = false;
      });
    } else {
      audio.muted = prevMuted;
    }
  }

  public unlockAll(): void {
    if (this.muted) return;
    this.ensureContext();
    this.primeJeyowahOnGesture();
    if (this.bgmDesired) {
      this.tryPlayBgm();
    }
  }

  private bindLifecycleListeners(): void {
    if (this.lifecycleBound || typeof window === 'undefined') return;
    this.lifecycleBound = true;

    const onGesture = () => {
      if (this.muted) return;
      this.ensureContext();
      this.primeJeyowahOnGesture();
      if (this.bgmDesired) {
        this.tryPlayBgm();
      }
    };

    this.removeGestureListeners = () => {
      window.removeEventListener('pointerdown', onGesture, true);
      window.removeEventListener('touchstart', onGesture, true);
      window.removeEventListener('keydown', onGesture, true);
    };

    window.addEventListener('pointerdown', onGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', onGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onGesture, { capture: true, passive: true });

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.bgm?.pause();
          this.stopVoiceLines();
        } else if (this.bgmDesired && !this.muted) {
          this.tryPlayBgm();
        }
      });
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      this.ctx = new AudioCtor();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
    endFreq?: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick(): void {
    this.tone(540, 0.07, 'triangle', 0.08, 0, 680);
  }

  public playStart(): void {
    this.tone(392, 0.11, 'triangle', 0.1, 0);
    this.tone(523.25, 0.11, 'triangle', 0.11, 0.07);
    this.tone(659.25, 0.18, 'triangle', 0.12, 0.14);
  }

  public playWhoosh(): void {
    this.tone(310, 0.12, 'sine', 0.06, 0, 170);
  }

  public playJeoAlert(): void {
    this.tone(440, 0.09, 'sawtooth', 0.06, 0, 620);
  }

  public playMopClean(): void {
    this.tone(360, 0.12, 'triangle', 0.075, 0, 560);
    this.tone(784, 0.14, 'sine', 0.08, 0.08, 1046.5);
    this.tone(1174.66, 0.16, 'triangle', 0.065, 0.14);
  }

  public playGehleeJeyowah(): void {
    if (this.muted || (typeof document !== 'undefined' && document.hidden)) return;
    const audio = this.ensureJeyowahAudio();
    if (!audio) return;

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!audio.paused || now - this.lastJeyowahAt < 2400) {
      return;
    }
    this.lastJeyowahAt = now;

    audio.muted = false;
    audio.volume = 0.92;
    try {
      audio.currentTime = 0;
    } catch {
      // ignore seek errors before metadata loads
    }

    this.vocalDucking = true;
    this.updateBgmVolume();

    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        this.vocalDucking = false;
        this.updateBgmVolume();
      });
    }
  }

  public playBonk(isMop: boolean): void {
    if (isMop) {
      this.tone(240, 0.16, 'triangle', 0.15, 0, 95);
      this.tone(420, 0.1, 'sine', 0.1, 0.02, 180);
    } else {
      this.tone(175, 0.15, 'sawtooth', 0.13, 0, 70);
      this.tone(320, 0.09, 'triangle', 0.1, 0.01, 130);
    }
  }

  public playHug(hugCount: number, isCombo: boolean): void {
    const scale = [523.25, 587.33, 659.25, 783.99, 1046.5];
    const root = scale[Math.min(scale.length - 1, Math.max(0, hugCount - 1))];
    this.tone(root * 0.75, 0.12, 'triangle', 0.12, 0, root);
    this.tone(root, 0.18, 'sine', 0.13, 0.05);
    this.tone(root * 1.25, 0.22, 'triangle', 0.1, 0.11);
    if (isCombo) {
      this.tone(root * 1.5, 0.24, 'sine', 0.11, 0.16);
    }
  }

  public playPickup(): void {
    this.tone(587.33, 0.09, 'sine', 0.1, 0);
    this.tone(880, 0.12, 'sine', 0.11, 0.06);
    this.tone(1174.66, 0.18, 'triangle', 0.1, 0.12);
  }

  public playTick(urgent: boolean): void {
    this.tone(urgent ? 780 : 620, 0.05, 'triangle', urgent ? 0.065 : 0.04);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const delays = [0, 0.09, 0.18, 0.27, 0.42, 0.52];
    const durs = [0.12, 0.12, 0.12, 0.22, 0.11, 0.36];
    notes.forEach((n, i) => {
      this.tone(n, durs[i], 'triangle', 0.12, delays[i]);
    });
  }

  public playTimeUp(): void {
    const notes = [440, 392, 349.23, 293.66];
    notes.forEach((n, i) => {
      this.tone(n, i === 3 ? 0.32 : 0.14, 'triangle', 0.1, i * 0.12);
    });
  }
}

export const sound = new SoundManager();
