/**
 * Procedural Web Audio soundscape for FleetMindIntro:
 * - Atmospheric highway drone
 * - Route scan & intelligent selection chimes
 * - Brake screech + mechanical impact thud on unlit barrier
 * - Post-impact hazard blinker tick
 * - Deep volumetric smoke whoosh
 * - Cinematic reveal chord
 */
export class IntroAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneOsc: OscillatorNode | null = null;
  private muted = false;
  private triggered = new Set<string>();

  private ensureContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.42;
    this.masterGain.connect(this.ctx.destination);

    // Subtle deep atmospheric drone
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 50;
    filter.type = 'lowpass';
    filter.frequency.value = 130;
    gain.gain.value = 0.24;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    this.droneOsc = osc;
  }

  setMuted(mute: boolean) {
    this.muted = mute;
    if (!mute) {
      this.ensureContext();
      if (this.ctx?.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.42, this.ctx.currentTime, 0.08);
    }
  }

  unlock() {
    if (this.muted) return;
    this.ensureContext();
    if (this.ctx?.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  resetCues() {
    this.triggered.clear();
  }

  private once(key: string, fn: () => void) {
    if (this.triggered.has(key) || this.muted || !this.ctx || !this.masterGain) return;
    this.triggered.add(key);
    fn();
  }

  private playTone(freq: number, dur: number, type: OscillatorType = 'sine', peak = 0.2, freqEnd?: number) {
    if (!this.ctx || !this.masterGain) return;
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
  }

  private playTireScreech() {
    if (!this.ctx || !this.masterGain) return;
    const dur = 0.95;
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const band = this.ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.setValueAtTime(1450, this.ctx.currentTime);
    band.Q.value = 6.5;

    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(band);
    band.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  private playSmokeWhoosh() {
    if (!this.ctx || !this.masterGain) return;
    const dur = 4.4;
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const now = this.ctx.currentTime;
    filter.frequency.setValueAtTime(150, now);
    filter.frequency.exponentialRampToValueAtTime(780, now + 2.0);
    filter.frequency.exponentialRampToValueAtTime(110, now + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.36, now + 1.8);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  syncToTime(t: number) {
    if (this.muted || !this.ctx || !this.masterGain) return;
    if (t >= 4.2) this.once('scan', () => this.playTone(320, 0.45, 'triangle', 0.14));
    if (t >= 8.0) {
      this.once('select', () => {
        this.playTone(440, 0.25, 'sine', 0.16);
        setTimeout(() => this.playTone(660, 0.42, 'sine', 0.16), 120);
      });
    }
    if (t >= 12.6) this.once('screech', () => this.playTireScreech());
    if (t >= 13.55) {
      this.once('impact', () => {
        this.playTone(125, 0.55, 'sawtooth', 0.28, 36);
        this.playTone(65, 0.75, 'triangle', 0.34, 28);
      });
    }
    if (t >= 14.2) this.once('haz1', () => this.playTone(900, 0.06, 'square', 0.08));
    if (t >= 15.0) this.once('haz2', () => this.playTone(900, 0.06, 'square', 0.08));
    if (t >= 15.8) this.once('haz3', () => this.playTone(900, 0.06, 'square', 0.08));
    if (t >= 17.0) this.once('smoke', () => this.playSmokeWhoosh());
    if (t >= 22.2) {
      this.once('reveal', () => {
        this.playTone(110, 2.5, 'triangle', 0.3);
        this.playTone(220, 2.2, 'sine', 0.2);
        this.playTone(330, 1.9, 'sine', 0.14);
      });
    }
    if (t >= 26.8) this.once('tagline', () => this.playTone(523.25, 1.5, 'sine', 0.14));
  }

  dispose() {
    try {
      this.droneOsc?.stop();
      this.ctx?.close();
    } catch {
      // Safe cleanup
    }
    this.ctx = null;
    this.masterGain = null;
    this.droneOsc = null;
  }
}
