import { DestroyRef, inject, Injectable } from '@angular/core';
import { type PortfolioMode } from '../data/portfolio.data';

/** Looping backsound track served from `public/`. */
const BACKSOUND_URL = 'backsound.mp3';
/** Target volume of the backsound track (0..1) — kept low so HUD beeps stay audible. */
const BACKSOUND_VOLUME = 0.32;
/** Seconds of linear fade-in/out applied to the backsound track. */
const BACKSOUND_FADE_SECONDS = 1.6;

/**
 * Lightweight procedural Web Audio synthesizer for HUD & 3D interactions,
 * plus a looping backsound track (`public/backsound.mp3`).
 *
 * Muted by default; `requestAutostart()` is called by the loading screen the
 * moment the main page is entered. Browsers block media playback without a
 * prior user gesture, so if the autostart is rejected the service waits for
 * the first pointer/key event anywhere and starts the music then.
 */
@Injectable({ providedIn: 'root' })
export class AudioService {
  private ctx: AudioContext | null = null;
  private ambientGain: GainNode | null = null;
  private ambientOsc: OscillatorNode | null = null;
  private muted = true;

  private backsound: HTMLAudioElement | null = null;
  private backsoundFade: ReturnType<typeof setInterval> | null = null;
  private autostartPending = false;
  private gestureHooked = false;

  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.stopBacksoundFade();
      this.backsound?.pause();
      this.backsound = null;
    });
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopAmbient();
      this.stopBacksound();
      this.autostartPending = false;
    } else {
      this.ensureContext();
      this.startAmbient();
      void this.startBacksound();
      this.playClick();
    }
  }

  /**
   * Called by the loading screen when it hands off to the main page.
   * Unmutes and starts the backsound; if the browser refuses (no user
   * gesture yet), defers playback to the first pointer/key event.
   */
  requestAutostart(): void {
    this.muted = false;
    this.ensureContext();
    this.startAmbient();

    void this.startBacksound().then((started) => {
      if (started) return;
      // Autoplay blocked: wait for any interaction before retrying.
      this.autostartPending = true;
      this.hookFirstGesture();
    });
  }

  /** Starts the looping backsound with a fade-in. Resolves false if blocked. */
  private startBacksound(): Promise<boolean> {
    if (!this.backsound) {
      this.backsound = new Audio(BACKSOUND_URL);
      this.backsound.loop = true;
      this.backsound.preload = 'auto';
      this.backsound.volume = 0;
    }

    const el = this.backsound;
    const playback = el.play();

    if (playback === undefined) {
      this.fadeBacksoundTo(BACKSOUND_VOLUME);
      return Promise.resolve(true);
    }

    return playback
      .then(() => {
        this.fadeBacksoundTo(BACKSOUND_VOLUME);
        return true;
      })
      .catch(() => false);
  }

  /** Fades the backsound out and pauses it (position kept for resume). */
  private stopBacksound(): void {
    if (!this.backsound || this.backsound.paused) return;
    this.fadeBacksoundTo(0, () => this.backsound?.pause());
  }

  private fadeBacksoundTo(target: number, onDone?: () => void): void {
    this.stopBacksoundFade();
    const step = target > 0 ? 1 : -1;
    const delta = target > 0 ? target / ((BACKSOUND_FADE_SECONDS * 1000) / 50) : 0.05;

    this.backsoundFade = setInterval(() => {
      const el = this.backsound;
      if (!el) {
        this.stopBacksoundFade();
        return;
      }
      const next = el.volume + step * delta;
      const reached = step > 0 ? next >= target : next <= 0;
      el.volume = Math.min(1, Math.max(0, reached ? target : next));
      if (reached) {
        this.stopBacksoundFade();
        onDone?.();
      }
    }, 50);
  }

  private stopBacksoundFade(): void {
    if (this.backsoundFade) {
      clearInterval(this.backsoundFade);
      this.backsoundFade = null;
    }
  }

  /** One-time global listeners that fulfil the browser's gesture requirement. */
  private hookFirstGesture(): void {
    if (this.gestureHooked) return;
    this.gestureHooked = true;

    const start = (): void => {
      window.removeEventListener('pointerdown', start);
      window.removeEventListener('keydown', start);
      this.gestureHooked = false;
      if (!this.autostartPending || this.muted) return;
      this.autostartPending = false;
      void this.startBacksound();
    };

    window.addEventListener('pointerdown', start, { once: false });
    window.addEventListener('keydown', start, { once: false });
  }

  playHover(): void {
    if (this.muted) return;
    this.beep(680, 0.045, 'sine', 0.03);
  }

  playClick(): void {
    if (this.muted) return;
    this.beep(520, 0.06, 'triangle', 0.055);
    setTimeout(() => this.beep(880, 0.055, 'sine', 0.04), 35);
  }

  playModeSwitch(mode: PortfolioMode): void {
    if (this.muted) return;
    if (mode === 'PENTEST') {
      this.beep(280, 0.08, 'sawtooth', 0.04);
      setTimeout(() => this.beep(420, 0.09, 'triangle', 0.05), 55);
    } else {
      this.beep(440, 0.07, 'sine', 0.045);
      setTimeout(() => this.beep(660, 0.09, 'sine', 0.05), 55);
    }
  }

  playTransition(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.22);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private beep(freq: number, duration: number, type: OscillatorType, volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  private startAmbient(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.ambientOsc) return;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.value = 65; // deep subtle C2 cyber hum
    filter.type = 'lowpass';
    filter.frequency.value = 180;
    gain.gain.value = 0.018;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start();

    this.ambientOsc = osc;
    this.ambientGain = gain;
  }

  private stopAmbient(): void {
    if (this.ambientOsc) {
      try {
        this.ambientOsc.stop();
        this.ambientOsc.disconnect();
      } catch {
        // ignore if already stopped
      }
      this.ambientOsc = null;
    }
    if (this.ambientGain) {
      this.ambientGain.disconnect();
      this.ambientGain = null;
    }
  }
}
