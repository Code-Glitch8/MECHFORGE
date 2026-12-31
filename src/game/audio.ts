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
  modeSwitch() {
    this.tone(360, 540, 0.055, 'triangle', 0.12);
    this.noise(0.04, 0.06, 2200);
  }
  footstep(heavy = false) {
    if (heavy) {
      this.noise(0.11, 0.14, 290);
      this.tone(92, 42, 0.1, 'triangle', 0.11);
    } else {
      this.noise(0.065, 0.085, 580);
      this.tone(140, 68, 0.06, 'triangle', 0.07);
    }
  }
  repairTick() {
    this.tone(640, 980, 0.05, 'sine', 0.07);
    this.noise(0.045, 0.05, 3200);
  }
  shieldDeploy() {
    this.tone(260, 740, 0.18, 'sine', 0.14);
    this.tone(520, 1080, 0.16, 'triangle', 0.09);
  }
  overdriveOn() {
    this.tone(150, 520, 0.28, 'sawtooth', 0.15);
    setTimeout(() => this.tone(440, 880, 0.22, 'triangle', 0.12), 80);
  }
  coinTick(pitchMult = 1) {
    this.tone(920 * pitchMult, 1280 * pitchMult, 0.04, 'sine', 0.06);
  }
  rankUp() {
    // Dramatic shatter riser + harmonic brass-like fanfare
    this.noise(0.24, 0.22, 2600);
    this.tone(220, 660, 0.3, 'sawtooth', 0.16);
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
      setTimeout(() => this.tone(f, f * 1.008, 0.42, 'triangle', 0.2), 200 + i * 95)
    );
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
