import type { KeySoundProfile, SoundId } from '../types/mokataps';

interface AmbientNodeBundle {
  gain: GainNode;
  cleanup: () => void;
}

class MokaAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeAmbient = new Map<SoundId, AmbientNodeBundle>();
  private purrBundle: AmbientNodeBundle | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.8;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'white' | 'pink' | 'brown', seconds = 3): AudioBuffer {
    const bufferSize = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'white') {
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    } else if (type === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
        b6 = white * 0.115926;
      }
    } else {
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 2.4;
      }
    }

    return buffer;
  }

  public setMasterVolume(percent: number): void {
    if (!this.masterGain || !this.ctx) return;
    const clamped = Math.max(0, Math.min(1, percent / 100));
    this.masterGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.08);
  }

  public playKeyTap(profile: KeySoundProfile, volumePercent: number): void {
    if (profile === 'off' || volumePercent <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const vol = Math.min(1, Math.max(0, volumePercent / 100)) * 0.25;
    const pitchJitter = 0.92 + Math.random() * 0.16;

    // Short filtered click burst
    const buffer = this.createNoiseBuffer(ctx, 'white', 0.06);
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    if (profile === 'creamy') {
      filter.type = 'bandpass';
      filter.frequency.value = 1350 * pitchJitter;
      filter.Q.value = 1.6;
      gain.gain.setValueAtTime(vol * 0.9, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    } else if (profile === 'thocky') {
      filter.type = 'lowpass';
      filter.frequency.value = 520 * pitchJitter;
      gain.gain.setValueAtTime(vol * 1.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    } else if (profile === 'clicky') {
      filter.type = 'highpass';
      filter.frequency.value = 2400 * pitchJitter;
      gain.gain.setValueAtTime(vol * 0.9, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    } else {
      filter.type = 'lowpass';
      filter.frequency.value = 820 * pitchJitter;
      gain.gain.setValueAtTime(vol * 0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
    }

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.07);

    // Subtle body thump for creamy / thocky
    if (profile === 'creamy' || profile === 'thocky') {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'triangle';
      const baseFreq = profile === 'thocky' ? 145 : 210;
      osc.frequency.setValueAtTime(baseFreq * pitchJitter, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.04);
      oscGain.gain.setValueAtTime(vol * 0.38, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.045);
    }
  }

  public playSwatBap(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.09);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);

    const buffer = this.createNoiseBuffer(ctx, 'white', 0.06);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1600;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.18, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.06);
  }

  public playChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.12;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.95);
    });
  }

  public startPurr(): void {
    if (this.purrBundle) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = 26;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 2.4;

    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.045;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;

    const gain = ctx.createGain();
    gain.gain.value = 0.06;

    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    lfo.start();

    this.purrBundle = {
      gain,
      cleanup: () => {
        try {
          gain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
          setTimeout(() => {
            osc.stop();
            lfo.stop();
            osc.disconnect();
            lfo.disconnect();
            filter.disconnect();
            gain.disconnect();
          }, 180);
        } catch {
          // ignore cleanup errors
        }
      },
    };
  }

  public stopPurr(): void {
    if (!this.purrBundle) return;
    this.purrBundle.cleanup();
    this.purrBundle = null;
  }

  public syncAmbient(activeSounds: SoundId[], levels: Record<SoundId, number>, masterVolume: number): void {
    if (activeSounds.length === 0 && this.activeAmbient.size === 0) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.setMasterVolume(masterVolume);

    // Stop sounds no longer active
    for (const [id, bundle] of this.activeAmbient.entries()) {
      if (!activeSounds.includes(id)) {
        bundle.cleanup();
        this.activeAmbient.delete(id);
      }
    }

    // Start or update active sounds
    for (const id of activeSounds) {
      const targetGain = Math.max(0, Math.min(1, (levels[id] ?? 60) / 100)) * 0.42;
      const existing = this.activeAmbient.get(id);
      if (existing) {
        existing.gain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.12);
      } else {
        const bundle = this.createAmbientSound(ctx, this.masterGain, id, targetGain);
        this.activeAmbient.set(id, bundle);
      }
    }
  }

  private createAmbientSound(
    ctx: AudioContext,
    dest: AudioNode,
    id: SoundId,
    initialGain: number,
  ): AmbientNodeBundle {
    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.001, ctx.currentTime);
    outGain.gain.setTargetAtTime(initialGain, ctx.currentTime, 0.18);
    outGain.connect(dest);

    const stopCallbacks: Array<() => void> = [];

    const addLoopNoise = (type: 'white' | 'pink' | 'brown', filterType: BiquadFilterType, freq: number, q = 0.8, scale = 1) => {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, type, 4);
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.value = freq;
      filter.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = scale;
      src.connect(filter);
      filter.connect(g);
      g.connect(outGain);
      src.start();
      stopCallbacks.push(() => {
        src.stop();
        src.disconnect();
        filter.disconnect();
        g.disconnect();
      });
      return { filter, g };
    };

    if (id === 'rain') {
      addLoopNoise('pink', 'bandpass', 1800, 0.55, 1.3);
      addLoopNoise('brown', 'lowpass', 420, 0.7, 0.55);
    } else if (id === 'white-noise') {
      addLoopNoise('white', 'lowpass', 4800, 0.7, 0.25);
    } else if (id === 'brown-noise') {
      addLoopNoise('brown', 'lowpass', 320, 0.8, 0.9);
    } else if (id === 'ocean') {
      const { filter, g } = addLoopNoise('brown', 'lowpass', 450, 0.7, 0.9);
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.14;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 260;
      const ampLfo = ctx.createGain();
      ampLfo.gain.value = 0.35;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.connect(ampLfo);
      ampLfo.connect(g.gain);
      lfo.start();
      stopCallbacks.push(() => {
        lfo.stop();
        lfo.disconnect();
        lfoGain.disconnect();
        ampLfo.disconnect();
      });
    } else if (id === 'thunder') {
      const { g } = addLoopNoise('brown', 'lowpass', 140, 0.9, 0.3);
      const interval = window.setInterval(() => {
        const t = ctx.currentTime;
        g.gain.cancelScheduledValues(t);
        g.gain.setValueAtTime(0.18, t);
        g.gain.linearRampToValueAtTime(1.1, t + 0.6);
        g.gain.exponentialRampToValueAtTime(0.18, t + 3.6);
      }, 6500);
      stopCallbacks.push(() => window.clearInterval(interval));
    } else if (id === 'fireplace') {
      addLoopNoise('brown', 'lowpass', 240, 0.7, 0.65);
      const interval = window.setInterval(() => {
        if (Math.random() > 0.45) return;
        const t = ctx.currentTime;
        const pop = ctx.createOscillator();
        const pg = ctx.createGain();
        pop.type = 'triangle';
        pop.frequency.setValueAtTime(900 + Math.random() * 1400, t);
        pop.frequency.exponentialRampToValueAtTime(180, t + 0.025);
        pg.gain.setValueAtTime(0.18 * Math.random(), t);
        pg.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
        pop.connect(pg);
        pg.connect(outGain);
        pop.start(t);
        pop.stop(t + 0.035);
      }, 220);
      stopCallbacks.push(() => window.clearInterval(interval));
    } else if (id === 'stream') {
      const { filter } = addLoopNoise('pink', 'bandpass', 1200, 1.4, 1.0);
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.75;
      const lg = ctx.createGain();
      lg.gain.value = 340;
      lfo.connect(lg);
      lg.connect(filter.frequency);
      lfo.start();
      stopCallbacks.push(() => {
        lfo.stop();
        lfo.disconnect();
        lg.disconnect();
      });
    } else if (id === 'grassland') {
      const { filter } = addLoopNoise('pink', 'bandpass', 700, 0.9, 0.85);
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.22;
      const lg = ctx.createGain();
      lg.gain.value = 260;
      lfo.connect(lg);
      lg.connect(filter.frequency);
      lfo.start();
      stopCallbacks.push(() => {
        lfo.stop();
        lfo.disconnect();
        lg.disconnect();
      });
    } else if (id === 'paddy') {
      addLoopNoise('pink', 'bandpass', 620, 0.8, 0.45);
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 3650;
      lfo.type = 'square';
      lfo.frequency.value = 11;
      lfoGain.gain.value = 0.02;
      g.gain.value = 0.02;
      lfo.connect(lfoGain);
      lfoGain.connect(g.gain);
      osc.connect(g);
      g.connect(outGain);
      osc.start();
      lfo.start();
      stopCallbacks.push(() => {
        osc.stop();
        lfo.stop();
        osc.disconnect();
        lfo.disconnect();
        lfoGain.disconnect();
        g.disconnect();
      });
    } else if (id === 'birdsong') {
      const interval = window.setInterval(() => {
        const t = ctx.currentTime;
        const base = 1900 + Math.random() * 1400;
        for (let k = 0; k < 2; k++) {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          const start = t + k * 0.14;
          osc.frequency.setValueAtTime(base, start);
          osc.frequency.exponentialRampToValueAtTime(base * 1.28, start + 0.08);
          g.gain.setValueAtTime(0.001, start);
          g.gain.linearRampToValueAtTime(0.09, start + 0.02);
          g.gain.exponentialRampToValueAtTime(0.001, start + 0.12);
          osc.connect(g);
          g.connect(outGain);
          osc.start(start);
          osc.stop(start + 0.13);
        }
      }, 2600);
      stopCallbacks.push(() => window.clearInterval(interval));
    }

    return {
      gain: outGain,
      cleanup: () => {
        try {
          outGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
          window.setTimeout(() => {
            stopCallbacks.forEach((fn) => {
              try {
                fn();
              } catch {
                // ignore
              }
            });
            outGain.disconnect();
          }, 220);
        } catch {
          // ignore
        }
      },
    };
  }
}

export const audioEngine = new MokaAudioEngine();
