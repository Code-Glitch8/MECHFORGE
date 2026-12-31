// Procedural Web Audio Synthesizer for MECHFORGE
class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;
  public volume = 0.4;

  private ensure(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, endFreq: number, dur: number, type: OscillatorType, gain = 0.25) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
    g.gain.setValueAtTime(gain * this.volume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  private noise(dur: number, gain = 0.18, filterFreq = 800) {
    const ctx = this.ensure();
    if (!ctx) return;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = ctx.createGain();
    const now = ctx.currentTime;
    g.gain.setValueAtTime(gain * this.volume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(now);
  }

  click() { this.tone(620, 420, 0.045, 'triangle', 0.12); }
  equip() {
    this.tone(180, 95, 0.09, 'sawtooth', 0.16);
    setTimeout(() => this.tone(420, 680, 0.07, 'square', 0.09), 50);
  }
  buy() {
    this.tone(520, 660, 0.08, 'triangle', 0.18);
    setTimeout(() => this.tone(780, 1040, 0.14, 'triangle', 0.18), 70);
  }
  pulse() { this.tone(680, 190, 0.09, 'square', 0.1); }
  beam() { this.tone(310, 260, 0.2, 'sawtooth', 0.09); }
  rocket() { this.noise(0.18, 0.12, 1100); this.tone(240, 90, 0.16, 'triangle', 0.09); }
  hammer() { this.noise(0.28, 0.32, 320); this.tone(120, 42, 0.25, 'sawtooth', 0.25); }
  hit() { this.noise(0.09, 0.14, 1500); }
  shieldHit() { this.tone(920, 1420, 0.08, 'sine', 0.1); }
  special() { this.tone(220, 880, 0.22, 'sawtooth', 0.14); }
  explosion() {
    this.noise(0.55, 0.38, 420);
    this.tone(130, 28, 0.5, 'sawtooth', 0.3);
  }
  victory() {
    [440, 554, 659, 880].forEach((f, i) => setTimeout(() => this.tone(f, f * 1.01, 0.22, 'triangle', 0.18), i * 110));
  }
  defeat() {
    [340, 290, 230, 165].forEach((f, i) => setTimeout(() => this.tone(f, f * 0.96, 0.24, 'sawtooth', 0.15), i * 130));
  }
  crateTick(pitchMult = 1) {
    this.tone(720 * pitchMult, 380 * pitchMult, 0.032, 'square', 0.08);
  }
  crateOpen() {
    this.noise(0.18, 0.14, 1800);
    this.tone(240, 620, 0.22, 'sawtooth', 0.13);
  }
  crateReveal(rarity: string) {
    if (rarity === 'mythical') {
      [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => this.tone(f, f * 1.02, 0.36, 'triangle', 0.22), i * 80));
    } else if (rarity === 'legendary') {
      [440, 554, 659, 880, 1108].forEach((f, i) => setTimeout(() => this.tone(f, f * 1.01, 0.28, 'triangle', 0.2), i * 75));
    } else if (rarity === 'epic') {
      [392, 494, 587, 784].forEach((f, i) => setTimeout(() => this.tone(f, f, 0.22, 'triangle', 0.17), i * 75));
    } else if (rarity === 'rare') {
      [392, 523, 659].forEach((f, i) => setTimeout(() => this.tone(f, f, 0.18, 'triangle', 0.15), i * 75));
    } else {
      this.tone(440, 554, 0.16, 'triangle', 0.14);
    }
  }
}

export const soundEngine = new SoundEngine();
