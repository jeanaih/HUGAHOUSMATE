export type BgmTrack = 'menu' | 'hug_tag' | 'pizza' | 'arm' | 'donut_saga' | 'none';

const BGM_SOURCES: Record<Exclude<BgmTrack, 'none'>, string> = {
  menu: '/assets/aistudio/Sparse_Square_Wave___Slightly_Faster_ebf83aee.mp3',
  hug_tag:
    '/assets/aistudio/eajhian_-_o_.mp3_-_1797486392377_2026-12-17_13_46_e5dc620d.m4a',
  pizza: '/assets/aistudio/Level_1_Clear_7d252c1e.mp3',
  arm: '/assets/aistudio/Pixel_Pulse_Loop_11c65763.mp3',
  donut_saga: '/assets/aistudio/_downloadsuno.com_Cozy-Pixel-Groove_6dcb6527.mp3',
};
const JEYOWAH_SFX_SRC = '/assets/aistudio/Vocals__21445_ffec4402.m4a';
const NATHAN_PST_HUY_SFX_SRC = '/assets/aistudio/audio__vocals___1___cut_1sec__7309e76c.mp3';
const NATHAN_ALLEN_KALBO_SFX_SRC = '/assets/aistudio/audio__vocals___2___cut_1sec__2ba4f4f5.mp3';
const BGM_VOLUME_NORMAL = 0.34;
const BGM_VOLUME_DUCKED = 0.16;

class SoundManager {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmTracks: Partial<Record<Exclude<BgmTrack, 'none'>, HTMLAudioElement>> = {};
  private currentBgmTrack: BgmTrack = 'menu';
  private bgmDesired = false;
  private bgmDucked = false;
  private vocalDucking = false;
  private jeyowahAudio: HTMLAudioElement | null = null;
  private jeyowahUnlocked = false;
  private lastJeyowahAt = 0;
  private nathanAudio: HTMLAudioElement | null = null;
  private nathanUnlocked = false;
  private lastNathanAt = 0;
  private nathanAllenAudio: HTMLAudioElement | null = null;
  private nathanAllenUnlocked = false;
  private lastNathanAllenAt = 0;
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
    for (const audio of Object.values(this.bgmTracks)) {
      if (!audio) continue;
      audio.muted = value;
      if (value) {
        audio.pause();
      }
    }
    if (!value && this.bgmDesired && (typeof document === 'undefined' || !document.hidden)) {
      this.tryPlayBgm();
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
    this.ensureNathanAudio();
    this.ensureNathanAllenAudio();
    this.tryPlayBgm();
  }

  public setBgmTrack(track: BgmTrack): void {
    this.bgmDesired = true;
    this.bindLifecycleListeners();
    this.ensureJeyowahAudio();
    this.ensureNathanAudio();
    this.ensureNathanAllenAudio();

    if (this.currentBgmTrack === track) {
      if (track === 'none') {
        this.pauseAllBgmExcept();
      } else {
        this.tryPlayBgm();
      }
      return;
    }

    this.currentBgmTrack = track;
    if (track === 'none') {
      this.pauseAllBgmExcept();
      return;
    }

    this.pauseAllBgmExcept(track);
    const audio = this.ensureBgmTrack(track);
    if (audio) {
      try {
        audio.currentTime = 0;
      } catch {
        // ignore seek before metadata loads
      }
    }
    this.tryPlayBgm();
  }

  private pauseAllBgmExcept(active?: Exclude<BgmTrack, 'none'>): void {
    for (const [key, audio] of Object.entries(this.bgmTracks)) {
      if (!audio) continue;
      if (key !== active && !audio.paused) {
        audio.pause();
      }
    }
  }

  private getTargetBgmVolume(): number {
    return this.bgmDucked || this.vocalDucking ? BGM_VOLUME_DUCKED : BGM_VOLUME_NORMAL;
  }

  private updateBgmVolume(): void {
    const vol = this.getTargetBgmVolume();
    for (const audio of Object.values(this.bgmTracks)) {
      if (audio) {
        audio.volume = vol;
      }
    }
  }

  public setBgmDucked(ducked: boolean): void {
    this.bgmDucked = ducked;
    this.updateBgmVolume();
  }

  private ensureBgmTrack(track: Exclude<BgmTrack, 'none'>): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    const existing = this.bgmTracks[track];
    if (existing) return existing;

    const audio = new Audio(BGM_SOURCES[track]);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = this.getTargetBgmVolume();
    audio.muted = this.muted;
    // Extra guard so the track seamlessly restarts on browsers with .m4a/.mp3 loop quirks
    audio.addEventListener('ended', () => {
      if (
        this.bgmDesired &&
        this.currentBgmTrack === track &&
        !this.muted &&
        (typeof document === 'undefined' || !document.hidden)
      ) {
        audio.currentTime = 0;
        void audio.play().catch(() => {});
      }
    });
    this.bgmTracks[track] = audio;
    return audio;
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

  private ensureNathanAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.nathanAudio) {
      const audio = new Audio(NATHAN_PST_HUY_SFX_SRC);
      audio.preload = 'auto';
      audio.volume = 0.94;
      const releaseDuck = () => {
        this.vocalDucking = false;
        this.updateBgmVolume();
      };
      audio.addEventListener('ended', releaseDuck);
      audio.addEventListener('pause', releaseDuck);
      audio.addEventListener('error', releaseDuck);
      this.nathanAudio = audio;
    }
    return this.nathanAudio;
  }

  private ensureNathanAllenAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.nathanAllenAudio) {
      const audio = new Audio(NATHAN_ALLEN_KALBO_SFX_SRC);
      audio.preload = 'auto';
      audio.volume = 0.95;
      const releaseDuck = () => {
        this.vocalDucking = false;
        this.updateBgmVolume();
      };
      audio.addEventListener('ended', releaseDuck);
      audio.addEventListener('pause', releaseDuck);
      audio.addEventListener('error', releaseDuck);
      this.nathanAllenAudio = audio;
    }
    return this.nathanAllenAudio;
  }

  public stopVoiceLines(): void {
    this.vocalDucking = false;
    this.updateBgmVolume();
    for (const audio of [this.jeyowahAudio, this.nathanAudio, this.nathanAllenAudio]) {
      if (!audio) continue;
      audio.pause();
      try {
        audio.currentTime = 0;
      } catch {
        // ignore seek errors before metadata loads
      }
    }
  }

  private tryPlayBgm(): void {
    if (this.currentBgmTrack === 'none') {
      this.pauseAllBgmExcept();
      return;
    }
    if (this.muted || (typeof document !== 'undefined' && document.hidden)) return;
    const bgm = this.ensureBgmTrack(this.currentBgmTrack);
    if (!bgm) return;
    this.pauseAllBgmExcept(this.currentBgmTrack);
    bgm.muted = false;
    bgm.volume = this.getTargetBgmVolume();
    if (!bgm.paused) {
      return;
    }
    const playPromise = bgm.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise.catch(() => {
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

  private primeNathanOnGesture(): void {
    if (this.nathanUnlocked || this.muted) return;
    const audio = this.ensureNathanAudio();
    if (!audio) return;
    this.nathanUnlocked = true;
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
        this.nathanUnlocked = false;
      });
    } else {
      audio.muted = prevMuted;
    }
  }

  private primeNathanAllenOnGesture(): void {
    if (this.nathanAllenUnlocked || this.muted) return;
    const audio = this.ensureNathanAllenAudio();
    if (!audio) return;
    this.nathanAllenUnlocked = true;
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
        this.nathanAllenUnlocked = false;
      });
    } else {
      audio.muted = prevMuted;
    }
  }

  public unlockAll(): void {
    if (this.muted) return;
    this.ensureContext();
    this.primeJeyowahOnGesture();
    this.primeNathanOnGesture();
    this.primeNathanAllenOnGesture();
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
      this.primeNathanOnGesture();
      this.primeNathanAllenOnGesture();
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
          this.pauseAllBgmExcept();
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

  // Nathan's signature "PST HUY!" vocal clip when meeting the player
  public playNathanPstHuy(): void {
    if (this.muted) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastNathanAt < 3800) return;
    const audio = this.ensureNathanAudio();
    if (audio) {
      this.lastNathanAt = now;
      audio.muted = false;
      audio.volume = 0.94;
      try {
        audio.currentTime = 0;
      } catch {
        // ignore seek error before metadata loads
      }
      this.vocalDucking = true;
      this.updateBgmVolume();
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          this.vocalDucking = false;
          this.updateBgmVolume();
          this.tone(1320, 0.045, 'triangle', 0.035, 0, 1680);
          this.tone(880, 0.075, 'sine', 0.03, 0.06, 980);
        });
      }
      return;
    }
    this.tone(1320, 0.045, 'triangle', 0.035, 0, 1680);
    this.tone(880, 0.075, 'sine', 0.03, 0.06, 980);
  }

  // Nathan's "ALLEN KALBO!" tease vocal clip when Allen gets near
  public playNathanAllenKalbo(): void {
    if (this.muted || (typeof document !== 'undefined' && document.hidden)) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastNathanAllenAt < 4200) return;
    const audio = this.ensureNathanAllenAudio();
    if (!audio) return;

    this.lastNathanAllenAt = now;
    audio.muted = false;
    audio.volume = 0.95;
    try {
      audio.currentTime = 0;
    } catch {
      // ignore seek error before metadata loads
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
}

export const sound = new SoundManager();
