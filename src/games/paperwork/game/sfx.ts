import type { Era } from './engine';

const ERA_SCALES: Record<Era, number[]> = {
  // Era 1: Crisp D.C. retro office synth (C minor pentatonic)
  1: [261.63, 311.13, 349.23, 392.0, 466.16, 392.0, 349.23, 311.13],
  // Era 2: Driving Earth synthwave (D minor / F major lift)
  2: [293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 349.23, 329.63],
  // Era 3: Cosmic Solar System arpeggio (E minor 9 spacey)
  3: [329.63, 392.0, 493.88, 587.33, 659.25, 587.33, 493.88, 392.0],
  // Era 4: Universal Singularity ethereal progression (G Lydian)
  4: [392.0, 493.88, 587.33, 739.99, 783.99, 739.99, 587.33, 493.88],
};

class ClickerSfx {
  private ctx: AudioContext | null = null;
  private bgmTimer: number | null = null;
  private stepIdx = 0;
  private currentEra: Era = 1;
  public muted = false;
  public bgmOn = false;

  private init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  public setEra(era: Era) {
    this.currentEra = era;
  }

  public toggleBgm(era: Era): boolean {
    this.currentEra = era;
    if (this.bgmOn) {
      this.stopBgm();
      return false;
    }
    this.startBgm();
    return true;
  }

  public startBgm() {
    if (this.bgmTimer !== null) return;
    this.bgmOn = true;
    this.init();
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.bgmOn) return;
      const scale = ERA_SCALES[this.currentEra] ?? ERA_SCALES[1];
      const note = scale[this.stepIdx % scale.length];
      // Lead 16-bit triangle arp + soft square bass every 4th beat
      this.tone(note, 0.16, 'triangle', 0.026);
      if (this.stepIdx % 4 === 0) {
        this.tone(note / 2, 0.28, 'square', 0.014);
      }
      this.stepIdx = (this.stepIdx + 1) % 64;
    }, 240);
  }

  public stopBgm() {
    this.bgmOn = false;
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public click(pitchBoost = 0) {
    this.tone(320 + Math.min(240, pitchBoost * 16), 0.045, 'triangle', 0.06, 520);
  }

  public buy() {
    this.tone(440, 0.06, 'square', 0.045);
    setTimeout(() => this.tone(660, 0.09, 'square', 0.045), 55);
  }

  public project() {
    [440, 554, 659, 880].forEach((n, i) => {
      setTimeout(() => this.tone(n, 0.11, 'triangle', 0.06), i * 60);
    });
  }

  public quantum(positive: boolean) {
    if (positive) {
      this.tone(520, 0.09, 'sine', 0.07, 1040);
    } else {
      this.tone(240, 0.1, 'sawtooth', 0.045, 110);
    }
  }

  public victory() {
    [523, 659, 784, 1046, 1318].forEach((n, i) => {
      setTimeout(() => this.tone(n, 0.22, 'triangle', 0.08), i * 95);
    });
  }
}

export const clickerSfx = new ClickerSfx();
