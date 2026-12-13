import { type AudioCue, type AudioCueKind } from './audio-cues';
import { getAdaptedAudioCues, NARRATION_AUDIO_URL } from './timeline';

/**
 * Upgraded studio-calibrated Web Audio SFX synthesizer + synchronized Human Narration bus.
 * Fixes the prior triple-attenuation bug: adds harmonic overtones, bandpass-filtered
 * tactile transients, stereo panning, dynamics compression, and independent Master /
 * Narration / SFX volume & mute controls. Zero AI voice / TTS.
 */
export class PresentationAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private narrationEl: HTMLAudioElement | null = null;
  private narrationLoaded = false;

  private masterVolume = 0.85;
  private masterMuted = false;
  private sfxVolume = 0.85;
  private sfxMuted = false;
  private narrationVolume = 1.0;
  private narrationMuted = false;

  private firedIds = new Set<string>();
  private cues: readonly AudioCue[] = getAdaptedAudioCues();

  public hasNarrationTrack(): boolean {
    return Boolean(NARRATION_AUDIO_URL);
  }

  public ensureUnlocked(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -10;
      this.compressor.knee.value = 12;
      this.compressor.ratio.value = 3.5;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.14;

      this.masterGain = this.ctx.createGain();
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyGains();

      // Pre-build deterministic filtered-noise buffer (1s) for crisp tactile transients
      const len = this.ctx.sampleRate;
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const ch = this.noiseBuffer.getChannelData(0);
      let seed = 1337;
      for (let i = 0; i < len; i += 1) {
        seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
        ch[i] = ((seed >>> 0) / 4294967296) * 2 - 1;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    if (NARRATION_AUDIO_URL && !this.narrationEl) {
      const audio = new Audio(NARRATION_AUDIO_URL);
      audio.preload = 'auto';
      audio.addEventListener('canplay', (): void => {
        this.narrationLoaded = true;
      });
      this.narrationEl = audio;
      this.applyGains();
    }
  }

  private applyGains(): void {
    const effMaster = this.masterMuted ? 0 : this.masterVolume;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(effMaster, this.ctx.currentTime, 0.015);
    }
    if (this.sfxBus && this.ctx) {
      const effSfx = this.sfxMuted ? 0 : this.sfxVolume;
      this.sfxBus.gain.setTargetAtTime(effSfx, this.ctx.currentTime, 0.015);
    }
    if (this.narrationEl) {
      const effNar = this.masterMuted || this.narrationMuted ? 0 : effMaster * this.narrationVolume;
      this.narrationEl.volume = Math.max(0, Math.min(1, effNar));
    }
  }

  public setMasterVolume(v: number): void {
    this.masterVolume = Math.max(0, Math.min(1, v));
    this.applyGains();
  }

  public setMasterMuted(muted: boolean): void {
    this.masterMuted = muted;
    this.applyGains();
  }

  public setSfxVolume(v: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, v));
    this.applyGains();
  }

  public setSfxMuted(muted: boolean): void {
    this.sfxMuted = muted;
    this.applyGains();
  }

  public setNarrationVolume(v: number): void {
    this.narrationVolume = Math.max(0, Math.min(1, v));
    this.applyGains();
  }

  public setNarrationMuted(muted: boolean): void {
    this.narrationMuted = muted;
    this.applyGains();
  }

  public syncPlaybackState(playing: boolean, currentTime: number): void {
    if (!this.narrationEl) return;
    if (playing) {
      if (Math.abs(this.narrationEl.currentTime - currentTime) > 0.12) {
        this.narrationEl.currentTime = currentTime;
      }
      void this.narrationEl.play().catch((): void => {});
    } else {
      this.narrationEl.pause();
      if (this.narrationLoaded) {
        this.narrationEl.currentTime = currentTime;
      }
    }
  }

  public resetAt(time: number): void {
    this.firedIds.clear();
    for (const cue of this.cues) {
      if (cue.time < time - 0.04) {
        this.firedIds.add(cue.id);
      }
    }
    if (this.narrationEl && this.narrationLoaded) {
      this.narrationEl.currentTime = time;
    }
  }

  public update(prevTime: number, nextTime: number, playing: boolean): void {
    if (!playing || nextTime < prevTime) return;
    if (this.narrationEl && this.narrationLoaded && !this.narrationEl.paused) {
      if (Math.abs(this.narrationEl.currentTime - nextTime) > 0.25) {
        this.narrationEl.currentTime = nextTime;
      }
    }
    if (this.masterMuted || this.sfxMuted) return;
    if (!this.ctx || !this.sfxBus || this.ctx.state !== 'running') return;

    for (const cue of this.cues) {
      if (this.firedIds.has(cue.id)) continue;
      if (cue.time >= prevTime - 0.025 && cue.time <= nextTime + 0.025) {
        this.firedIds.add(cue.id);
        this.triggerCue(cue.kind, cue.gain);
      }
    }
  }

  private triggerCue(kind: AudioCueKind, gainScale: number): void {
    if (!this.ctx || !this.sfxBus) return;
    const now = this.ctx.currentTime;
    const ctx = this.ctx;
    const bus = this.sfxBus;

    const tone = (
      freqStart: number,
      freqEnd: number,
      duration: number,
      type: OscillatorType,
      peak: number,
      delay: number = 0,
      attack: number = 0.008,
      pan: number = 0,
    ): void => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      osc.type = type;
      const t0 = now + delay;
      osc.frequency.setValueAtTime(freqStart, t0);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqEnd), t0 + duration);
      }
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(peak * gainScale, t0 + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(g);
      g.connect(panner);
      panner.connect(bus);
      osc.start(t0);
      osc.stop(t0 + duration + 0.03);
    };

    const noiseBurst = (
      freqHz: number,
      q: number,
      duration: number,
      peak: number,
      delay: number = 0,
      pan: number = 0,
    ): void => {
      if (!this.noiseBuffer) return;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = freqHz;
      filter.Q.value = q;
      const g = ctx.createGain();
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      const t0 = now + delay;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(peak * gainScale, t0 + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      src.connect(filter);
      filter.connect(g);
      g.connect(panner);
      panner.connect(bus);
      src.start(t0);
      src.stop(t0 + duration + 0.02);
    };

    switch (kind) {
      case 'impact':
        tone(125, 38, 0.65, 'sine', 0.68, 0, 0.004, 0);
        tone(250, 88, 0.28, 'triangle', 0.42, 0, 0.003, -0.08);
        tone(540, 480, 0.22, 'sine', 0.22, 0.004, 0.002, 0.12);
        noiseBurst(1400, 1.1, 0.16, 0.45, 0, 0);
        break;
      case 'node-connect':
        [523.25, 659.25, 783.99, 1046.5].forEach((f: number, i: number): void => {
          tone(f, f, 0.58, 'sine', 0.26, i * 0.09, 0.006, -0.2 + i * 0.13);
          noiseBurst(3800, 2.5, 0.03, 0.14, i * 0.09, -0.2 + i * 0.13);
        });
        break;
      case 'reward-flow':
        noiseBurst(1400, 1.4, 0.85, 0.15, 0, -0.1);
        [392, 493.88, 587.33].forEach((f: number, i: number): void => {
          tone(f, f * 1.01, 0.42, 'sine', 0.22, i * 0.16, 0.03, -0.2 + i * 0.2);
        });
        break;
      case 'strategy-enter':
        [620, 580, 540, 460].forEach((f: number, i: number): void => {
          const dt = i * 1.9;
          tone(f, f * 0.86, 0.16, 'triangle', 0.30, dt, 0.003, -0.2 + i * 0.13);
          noiseBurst(2800, 1.8, 0.04, 0.20, dt, -0.2 + i * 0.13);
        });
        break;
      case 'risk-alert':
        tone(196, 185, 1.05, 'triangle', 0.48, 0, 0.01, 0);
        tone(293.66, 277.18, 0.88, 'sine', 0.32, 0.02, 0.01, -0.18);
        tone(587.33, 554.37, 0.55, 'sine', 0.22, 0.04, 0.005, 0.18);
        noiseBurst(1900, 1.6, 0.10, 0.22, 0, 0);
        break;
      case 'brand-in':
        [130.81, 261.63, 392.0, 523.25, 659.25].forEach((f: number, i: number): void => {
          tone(f, f, 1.7, 'sine', 0.32 - i * 0.03, i * 0.055, 0.06, (i % 2 === 0 ? -1 : 1) * 0.15);
        });
        break;
      case 'caliper-click':
        tone(1180, 880, 0.10, 'sine', 0.30, 0, 0.002, -0.1);
        noiseBurst(4200, 2.2, 0.025, 0.22, 0, -0.1);
        tone(1480, 1480, 0.12, 'sine', 0.24, 0.075, 0.002, 0.1);
        break;
      case 'controls-open':
        [440, 523.25, 659.25].forEach((f: number, i: number): void => {
          const dt = i * 2.05;
          tone(f, f, 0.38, 'sine', 0.28, dt, 0.006, -0.2 + i * 0.2);
          noiseBurst(3200, 2.0, 0.03, 0.16, dt, -0.2 + i * 0.2);
        });
        break;
      case 'scan-sweep':
        [392, 440, 493.88, 523.25, 587.33, 659.25, 587.33, 659.25, 739.99, 783.99, 880, 987.77].forEach(
          (f: number, i: number): void => {
            const pan = -0.3 + (i / 11) * 0.6;
            tone(f, f, 0.15, 'sine', 0.24, i * 0.22, 0.004, pan);
            noiseBurst(4000, 2.6, 0.02, 0.12, i * 0.22, pan);
          },
        );
        break;
      case 'confirm-a':
        tone(440, 440, 0.42, 'sine', 0.32, 0, 0.005, -0.12);
        tone(659.25, 659.25, 0.58, 'sine', 0.30, 0.09, 0.006, 0.12);
        noiseBurst(3200, 2.0, 0.03, 0.16, 0, 0);
        break;
      case 'confirm-b':
        tone(523.25, 523.25, 0.40, 'sine', 0.32, 0, 0.005, -0.14);
        tone(783.99, 739.99, 0.62, 'sine', 0.34, 0.09, 0.006, 0.14);
        noiseBurst(2900, 1.8, 0.035, 0.18, 0, 0);
        break;
      case 'matrix-expand':
        tone(146.83, 164.81, 2.1, 'triangle', 0.28, 0, 0.22, 0);
        for (let i = 0; i < 12; i += 1) {
          const pan = -0.32 + (i / 11) * 0.64;
          tone(310 + i * 38, 305 + i * 38, 0.14, 'sine', 0.20, i * 0.18, 0.004, pan);
        }
        break;
      case 'risk-verdict':
        tone(146.83, 138.59, 1.15, 'triangle', 0.54, 0, 0.006, 0);
        tone(220, 207.65, 0.85, 'sine', 0.34, 0.025, 0.008, -0.15);
        noiseBurst(1300, 1.3, 0.11, 0.26, 0, 0);
        break;
      case 'threshold-ping':
        tone(739.99, 739.99, 0.88, 'sine', 0.36, 0, 0.004, 0.14);
        tone(185.0, 174.61, 0.85, 'triangle', 0.34, 0.02, 0.008, -0.14);
        noiseBurst(4200, 2.4, 0.03, 0.16, 0, 0);
        break;
      case 'rule-switch':
        for (let i = 0; i < 5; i += 1) {
          const dt = i * 0.72;
          const f = 480 + i * 95;
          const pan = -0.24 + i * 0.12;
          tone(f, f * 1.12, 0.18, 'triangle', 0.28, dt, 0.003, pan);
          noiseBurst(3100, 2.0, 0.035, 0.20, dt, pan);
        }
        break;
      case 'metric-lift':
        [
          [0.0, 392.0, 493.88],
          [3.0, 440.0, 554.37],
          [6.0, 523.25, 659.25],
        ].forEach(([dt, f1, f2]: number[]): void => {
          tone(f1, f1, 0.46, 'sine', 0.28, dt, 0.008, -0.14);
          tone(f2, f2, 0.62, 'sine', 0.30, dt + 0.11, 0.01, 0.14);
        });
        break;
      case 'regression-pass':
        noiseBurst(1600, 1.2, 1.2, 0.18, 0, 0);
        [130.81, 261.63, 329.63, 392.0, 523.25, 587.33, 659.25, 783.99].forEach(
          (f: number, i: number): void => {
            tone(f, f, 2.2, 'sine', 0.34 - i * 0.02, i * 0.11, 0.06, (i % 2 === 0 ? -1 : 1) * 0.2);
          },
        );
        break;
      case 'verify-chime':
        tone(587.33, 587.33, 0.58, 'sine', 0.34, 0, 0.005, -0.15);
        tone(880.0, 880.0, 0.88, 'sine', 0.36, 0.12, 0.006, 0.15);
        break;
      case 'brand-out':
        [110.0, 220.0, 329.63, 440.0, 493.88, 554.37].forEach((f: number, i: number): void => {
          tone(f, f, 2.6, 'sine', 0.32 - i * 0.025, i * 0.09, 0.09, (i % 2 === 0 ? -1 : 1) * 0.16);
        });
        break;
    }
  }
}
