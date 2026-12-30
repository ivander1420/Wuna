// Synthesized Web Audio API sound effects for WUNA cultural mini-games.
// Zero external audio assets needed; safely handles autoplay restrictions.

const MUTE_KEY = 'wuna_game_muted';

class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(next: boolean): void {
    this.muted = next;
    try {
      localStorage.setItem(MUTE_KEY, next ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.tap();
    }
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => undefined);
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume: number = 0.08,
    delay: number = 0,
    endFreq?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + duration);
      }
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    } catch {
      // ignore audio graph errors
    }
  }

  public tap(): void {
    this.tone(520, 0.06, 'triangle', 0.05, 0, 620);
  }

  public flap(): void {
    this.tone(280, 0.09, 'sine', 0.06, 0, 440);
  }

  public score(): void {
    this.tone(660, 0.1, 'triangle', 0.075, 0);
    this.tone(880, 0.16, 'triangle', 0.07, 0.06);
  }

  public bonus(): void {
    this.tone(587.33, 0.09, 'triangle', 0.08, 0);
    this.tone(783.99, 0.1, 'triangle', 0.08, 0.06);
    this.tone(1046.5, 0.22, 'sine', 0.09, 0.12);
  }

  public note(index: number): void {
    // Warm pentatonic chimes inspired by wooden percussion / gong spacing
    const scale = [392.0, 493.88, 587.33, 739.99];
    const freq = scale[Math.abs(index) % scale.length];
    this.tone(freq, 0.28, 'triangle', 0.1, 0);
    this.tone(freq * 2, 0.14, 'sine', 0.03, 0);
  }

  public flip(): void {
    this.tone(420, 0.06, 'sine', 0.045, 0, 560);
  }

  public wrong(): void {
    this.tone(220, 0.14, 'sawtooth', 0.045, 0, 155);
  }

  public crash(): void {
    this.tone(180, 0.22, 'sawtooth', 0.07, 0, 68);
    this.tone(120, 0.28, 'triangle', 0.06, 0.04, 52);
  }

  public win(): void {
    this.tone(523.25, 0.12, 'triangle', 0.08, 0);
    this.tone(659.25, 0.12, 'triangle', 0.08, 0.09);
    this.tone(783.99, 0.14, 'triangle', 0.08, 0.18);
    this.tone(1046.5, 0.34, 'sine', 0.1, 0.27);
  }
}

export const gameAudio = new GameAudioEngine();
