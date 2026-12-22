/**
 * Lightweight procedural Web Audio soundscape for FleetMindIntro.
 * Zero external copyrighted files. Muted by default and strictly controlled
 * by the user's Sound On/Off toggle to respect browser autoplay policies.
 */
export class IntroAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneOsc: OscillatorNode | null = null;
  private noiseNode: AudioBufferSourceNode | null = null;
  private noiseGain: GainNode | null = null;
  private muted = true;
  private triggered = new Set<string>();

  private ensureContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.35;
    this.masterGain.connect(this.ctx.destination);

    // Subtle deep atmospheric drone
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 54;
    filter.type = 'lowpass';
    filter.frequency.value = 140;
    gain.gain.value = 0.25;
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
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.35, this.ctx.currentTime, 0.08);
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

  private playTone(freq: number, dur: number, type: OscillatorType = 'sine', peak = 0.2) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  private playSmokeWhoosh() {
    if (!this.ctx || !this.masterGain) return;
    const dur = 4.2;
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const now = this.ctx.currentTime;
    filter.frequency.setValueAtTime(160, now);
    filter.frequency.exponentialRampToValueAtTime(750, now + 2.1);
    filter.frequency.exponentialRampToValueAtTime(120, now + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 1.8);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    this.noiseNode = src;
    this.noiseGain = gain;
  }

  syncToTime(t: number) {
    if (this.muted || !this.ctx || !this.masterGain) return;
    if (t >= 4.0) this.once('scan', () => this.playTone(320, 0.45, 'triangle', 0.14));
    if (t >= 8.0) {
      this.once('select', () => {
        this.playTone(440, 0.25, 'sine', 0.16);
        setTimeout(() => this.playTone(660, 0.4, 'sine', 0.14), 120);
      });
    }
    if (t >= 12.6) {
      this.once('warn', () => {
        this.playTone(135, 0.35, 'sawtooth', 0.18);
        setTimeout(() => this.playTone(110, 0.45, 'sawtooth', 0.16), 280);
      });
    }
    if (t >= 17.0) {
      this.once('smoke', () => this.playSmokeWhoosh());
    }
    if (t >= 22.2) {
      this.once('reveal', () => {
        this.playTone(110, 2.2, 'triangle', 0.26);
        this.playTone(220, 2.0, 'sine', 0.18);
        this.playTone(330, 1.8, 'sine', 0.12);
      });
    }
    if (t >= 27.0) {
      this.once('tagline', () => this.playTone(523.25, 1.5, 'sine', 0.12));
    }
  }

  dispose() {
    try {
      this.droneOsc?.stop();
      this.noiseNode?.stop();
      this.noiseGain?.disconnect();
      this.ctx?.close();
    } catch {
      // Safe cleanup
    }
    this.ctx = null;
    this.masterGain = null;
    this.droneOsc = null;
    this.noiseNode = null;
    this.noiseGain = null;
  }
}
