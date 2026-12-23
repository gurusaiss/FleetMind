/**
 * Procedural Web Audio soundscape for FleetMindIntro.
 * Strictly tracks every timer and active node so dispose() kills ALL sound
 * instantaneously the moment the user enters or skips to Login.
 */
export class IntroAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneOsc: OscillatorNode | null = null;
  private activeSources: AudioScheduledSourceNode[] = [];
  private timers: number[] = [];
  private muted = false;
  private disposed = false;
  private triggered = new Set<string>();

  private ensureContext() {
    if (this.disposed || this.ctx) return;
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.4;
    this.masterGain.connect(this.ctx.destination);

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 50;
    filter.type = 'lowpass';
    filter.frequency.value = 130;
    gain.gain.value = 0.22;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    this.droneOsc = osc;
    this.activeSources.push(osc);
  }

  setMuted(mute: boolean) {
    if (this.disposed) return;
    this.muted = mute;
    if (!mute) {
      this.ensureContext();
      if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {});
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.4, this.ctx.currentTime, 0.05);
    }
  }

  unlock() {
    if (this.disposed || this.muted) return;
    this.ensureContext();
    if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  resetCues() {
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers = [];
    this.triggered.clear();
  }

  private schedule(ms: number, fn: () => void) {
    const id = window.setTimeout(() => {
      if (!this.disposed && !this.muted) fn();
    }, ms);
    this.timers.push(id);
  }

  private once(key: string, fn: () => void) {
    if (this.disposed || this.triggered.has(key) || this.muted || !this.ctx || !this.masterGain) return;
    this.triggered.add(key);
    fn();
  }

  private playTone(freq: number, dur: number, type: OscillatorType = 'sine', peak = 0.2, freqEnd?: number) {
    if (this.disposed || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.06);
    this.activeSources.push(osc);
  }

  private playNoise(dur: number, filterType: BiquadFilterType, fStart: number, fEnd: number, peak: number, q = 1) {
    if (this.disposed || !this.ctx || !this.masterGain) return;
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    const now = this.ctx.currentTime;
    filter.frequency.setValueAtTime(fStart, now);
    if (fEnd !== fStart) filter.frequency.exponentialRampToValueAtTime(fEnd, now + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.4, dur * 0.4));
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    this.activeSources.push(src);
  }

  syncToTime(t: number) {
    if (this.disposed || this.muted || !this.ctx || !this.masterGain) return;
    if (t >= 4.2) this.once('scan', () => this.playTone(320, 0.45, 'triangle', 0.14));
    if (t >= 8.0) {
      this.once('select', () => {
        this.playTone(440, 0.25, 'sine', 0.16);
        this.schedule(120, () => this.playTone(660, 0.42, 'sine', 0.16));
      });
    }
    if (t >= 12.6) this.once('screech', () => this.playNoise(0.95, 'bandpass', 1450, 1200, 0.22, 6.5));
    if (t >= 13.55) {
      this.once('impact', () => {
        this.playTone(125, 0.55, 'sawtooth', 0.26, 36);
        this.playTone(65, 0.75, 'triangle', 0.32, 28);
      });
    }
    if (t >= 14.2) this.once('haz1', () => this.playTone(900, 0.06, 'square', 0.07));
    if (t >= 15.0) this.once('haz2', () => this.playTone(900, 0.06, 'square', 0.07));
    if (t >= 15.8) this.once('haz3', () => this.playTone(900, 0.06, 'square', 0.07));
    if (t >= 17.0) this.once('smoke', () => this.playNoise(4.2, 'lowpass', 150, 780, 0.32));
    if (t >= 22.2) {
      this.once('reveal', () => {
        this.playTone(110, 2.5, 'triangle', 0.28);
        this.playTone(220, 2.2, 'sine', 0.18);
        this.playTone(330, 1.9, 'sine', 0.13);
      });
    }
    if (t >= 26.8) this.once('tagline', () => this.playTone(523.25, 1.5, 'sine', 0.12));
  }

  dispose() {
    this.disposed = true;
    this.muted = true;
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers = [];
    this.triggered.clear();
    if (this.masterGain && this.ctx) {
      try {
        this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
      } catch {
        // ignore
      }
    }
    for (const s of this.activeSources) {
      try {
        s.stop();
        s.disconnect();
      } catch {
        // already stopped
      }
    }
    this.activeSources = [];
    try {
      this.droneOsc?.disconnect();
      this.masterGain?.disconnect();
      this.ctx?.close();
    } catch {
      // safe cleanup
    }
    this.droneOsc = null;
    this.masterGain = null;
    this.ctx = null;
  }
}

/**
 * Plays a short, tasteful dual-tone commercial truck horn chime
 * (soft warm brassy F4 + A4 pulse) once when arriving at Login / Sign Up.
 */
export function playLoginTruckHorn() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.04);
    master.gain.setValueAtTime(0.18, ctx.currentTime + 0.22);
    master.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.42);
    master.connect(ctx.destination);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1150;
    filter.connect(master);

    [349.23, 440.0].forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      osc.connect(filter);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.45);
    });

    // Second short friendly beep
    window.setTimeout(() => {
      const now = ctx.currentTime;
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.0001, now);
      g2.gain.exponentialRampToValueAtTime(0.15, now + 0.03);
      g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      g2.connect(ctx.destination);
      const f2 = ctx.createBiquadFilter();
      f2.type = 'lowpass';
      f2.frequency.value = 1100;
      f2.connect(g2);
      [349.23, 440.0].forEach((freq) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = freq;
        osc.connect(f2);
        osc.start(now);
        osc.stop(now + 0.32);
      });
      window.setTimeout(() => ctx.close().catch(() => {}), 500);
    }, 340);
  } catch {
    // Browser blocked audio safely
  }
}
