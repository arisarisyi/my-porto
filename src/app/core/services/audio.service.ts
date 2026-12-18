import { Injectable } from '@angular/core';
import { type PortfolioMode } from '../data/portfolio.data';

/**
 * Lightweight procedural Web Audio synthesizer for HUD & 3D interactions.
 * Muted by default; activates cleanly upon user interaction without external audio files.
 */
@Injectable({ providedIn: 'root' })
export class AudioService {
  private ctx: AudioContext | null = null;
  private ambientGain: GainNode | null = null;
  private ambientOsc: OscillatorNode | null = null;
  private muted = true;

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopAmbient();
    } else {
      this.ensureContext();
      this.startAmbient();
      this.playClick();
    }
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
