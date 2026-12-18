import { SceneId } from '../types/experience';

class RomanticSoundscape {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private padOscs: OscillatorNode[] = [];
  private padGains: GainNode[] = [];
  private enabled = false;
  private heartbeatTimer: number | null = null;
  private currentScene: SceneId = 'cosmic';

  public isEnabled(): boolean {
    return this.enabled;
  }

  public init(): void {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;
    this.masterGain.connect(this.ctx.destination);

    this.padFilter = this.ctx.createBiquadFilter();
    this.padFilter.type = 'lowpass';
    this.padFilter.frequency.value = 520;
    this.padFilter.Q.value = 1.2;
    this.padFilter.connect(this.masterGain);

    // Warm, dreamy Fmaj9 / Dm9 harmonic pad
    const freqs = [146.83, 220.0, 261.63, 329.63, 440.0];
    const types: OscillatorType[] = ['sine', 'triangle', 'sine', 'sine', 'triangle'];
    const volumes = [0.16, 0.08, 0.09, 0.06, 0.04];

    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.padFilter) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = types[idx];
      osc.frequency.value = f;
      osc.detune.value = (idx % 2 === 0 ? 1 : -1) * (idx * 2.5);
      gain.gain.value = volumes[idx];
      osc.connect(gain);
      gain.connect(this.padFilter);
      osc.start();
      this.padOscs.push(osc);
      this.padGains.push(gain);
    });
  }

  public async setEnabled(enable: boolean): Promise<boolean> {
    if (enable) {
      this.init();
      if (!this.ctx || !this.masterGain) return false;
      if (this.ctx.state === 'suspended') {
        try {
          await this.ctx.resume();
        } catch {
          return false;
        }
      }
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.28, now, 0.8);
      this.enabled = true;
      this.setSceneMood(this.currentScene);
      return true;
    } else {
      this.enabled = false;
      this.stopHeartbeat();
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.0001, now, 0.25);
      }
      return false;
    }
  }

  public setSceneMood(scene: SceneId): void {
    this.currentScene = scene;
    if (!this.ctx || !this.padFilter || !this.enabled) return;

    const now = this.ctx.currentTime;
    const moodFreqs: Record<SceneId, number[]> = {
      cosmic: [146.83, 220.0, 261.63, 329.63, 440.0],
      garden: [174.61, 220.0, 261.63, 349.23, 440.0],
      feelings: [164.81, 246.94, 293.66, 392.0, 493.88],
      dream: [196.0, 246.94, 293.66, 392.0, 523.25],
      heart: [130.81, 196.0, 246.94, 329.63, 392.0],
    };
    const cutoff: Record<SceneId, number> = {
      cosmic: 440,
      garden: 680,
      feelings: 760,
      dream: 940,
      heart: 520,
    };

    const target = moodFreqs[scene];
    this.padOscs.forEach((osc, i) => {
      osc.frequency.setTargetAtTime(target[i], now, 1.4);
    });
    this.padFilter.frequency.setTargetAtTime(cutoff[scene], now, 1.2);

    if (scene === 'heart') {
      this.startHeartbeat();
    } else {
      this.stopHeartbeat();
    }
  }

  public playChime(pitchIndex = 0): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const freq = scale[pitchIndex % scale.length];
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.16, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 2.2);
    osc2.stop(now + 2.2);
  }

  public playTransitionSwell(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [329.63, 392.0, 493.88, 659.25];
    notes.forEach((f, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.09);
      gain.gain.setValueAtTime(0.0001, now + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.11, now + i * 0.09 + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 2.2);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 2.3);
    });
  }

  public playHeartPulse(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const triggerBeat = (offset: number, startFreq: number, peakGain: number) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(34, now + offset + 0.16);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + offset + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.22);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.24);
    };

    // Lub-dub physiological cadence
    triggerBeat(0, 68, 0.34);
    triggerBeat(0.22, 56, 0.22);
  }

  public startHeartbeat(): void {
    if (this.heartbeatTimer !== null) return;
    this.playHeartPulse();
    this.heartbeatTimer = window.setInterval(() => {
      if (this.enabled && this.currentScene === 'heart') {
        this.playHeartPulse();
      }
    }, 1150);
  }

  public stopHeartbeat(): void {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  public dispose(): void {
    this.stopHeartbeat();
    this.padOscs.forEach((o) => {
      try {
        o.stop();
      } catch {
        // ignore
      }
    });
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const soundscape = new RomanticSoundscape();
