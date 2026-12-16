type Wave = OscillatorType;

/** Tiny Web Audio chiptune engine: square/triangle/noise voices, no samples. */
export class Sound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private rotorGain: GainNode | null = null;
  private rotorOsc: OscillatorNode | null = null;
  private lastPlayed = new Map<string, number>();
  muted: boolean;

  constructor(private readonly enabled = true) {
    this.muted = localStorage.getItem('gloomshaft.muted') === '1';
  }

  /** Must run from a user gesture (key press) to satisfy autoplay policies. */
  unlock(): void {
    if (!this.enabled) return;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);

      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      this.rotorOsc = this.ctx.createOscillator();
      this.rotorOsc.type = 'sawtooth';
      this.rotorOsc.frequency.value = 58;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 400;
      this.rotorGain = this.ctx.createGain();
      this.rotorGain.gain.value = 0;
      this.rotorOsc.connect(lp).connect(this.rotorGain).connect(this.master);
      this.rotorOsc.start();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    localStorage.setItem('gloomshaft.muted', this.muted ? '1' : '0');
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.5, this.ctx.currentTime, 0.02);
    return this.muted;
  }

  setRotor(on: boolean): void {
    if (!this.ctx || !this.rotorGain) return;
    this.rotorGain.gain.setTargetAtTime(on ? 0.07 : 0, this.ctx.currentTime, 0.03);
  }

  private tone(f0: number, f1: number, dur: number, type: Wave, vol: number, delay = 0): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol: number, f0: number, f1: number, delay = 0): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.noiseBuf) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(f0, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  private arpeggio(notes: number[], step: number, type: Wave, vol: number): void {
    notes.forEach((f, i) => this.tone(f, f, step * 1.6, type, vol, i * step));
  }

  play(name: string): void {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const last = this.lastPlayed.get(name) ?? -1;
    if (now - last < 0.03) return;
    this.lastPlayed.set(name, now);

    switch (name) {
      case 'laser':
        this.tone(1900, 260, 0.14, 'square', 0.16);
        break;
      case 'bomb':
        this.tone(420, 300, 0.07, 'square', 0.14);
        break;
      case 'fuse':
        this.tone(2400, 2400, 0.02, 'square', 0.05);
        break;
      case 'explode':
        this.noise(0.75, 0.5, 2600, 90);
        this.tone(110, 28, 0.6, 'sine', 0.5);
        break;
      case 'brick':
        this.noise(0.25, 0.3, 4000, 400, 0.05);
        break;
      case 'kill':
        this.tone(700, 160, 0.18, 'square', 0.14);
        this.noise(0.1, 0.15, 5000, 800);
        break;
      case 'die':
        this.tone(520, 40, 0.95, 'sawtooth', 0.2);
        this.noise(0.3, 0.2, 1800, 200);
        break;
      case 'rescue':
        this.arpeggio([392, 494, 587, 784, 988, 784, 988, 1175], 0.09, 'square', 0.12);
        this.arpeggio([196, 196, 294, 294, 392, 392, 392, 392], 0.09, 'triangle', 0.2);
        break;
      case 'lantern':
        this.tone(180, 50, 0.4, 'triangle', 0.35);
        break;
      case 'lowpower':
        this.tone(880, 880, 0.08, 'square', 0.1);
        break;
      case 'splash':
        this.noise(0.18, 0.2, 1200, 300);
        break;
      case 'tick':
        this.tone(1320, 1320, 0.03, 'square', 0.08);
        break;
      case 'extra':
        this.arpeggio([523, 659, 784, 1047, 1319], 0.07, 'square', 0.12);
        break;
      case 'start':
        this.arpeggio([220, 262, 330, 440, 330, 392, 523, 659], 0.085, 'square', 0.1);
        this.arpeggio([110, 110, 131, 131, 165, 165, 196, 196], 0.085, 'triangle', 0.22);
        break;
      case 'gameover':
        this.arpeggio([392, 349, 330, 294, 262, 220, 196, 147], 0.14, 'triangle', 0.25);
        break;
      case 'pause':
        this.tone(660, 440, 0.08, 'square', 0.1);
        break;
      case 'victory':
        this.arpeggio([392, 494, 587, 784, 587, 784, 988, 1175, 988, 1175, 1568], 0.11, 'square', 0.12);
        this.arpeggio([196, 196, 247, 247, 294, 294, 392, 392, 494, 494, 392], 0.11, 'triangle', 0.22);
        this.arpeggio([784, 988, 1175, 1568, 1976], 0.09, 'square', 0.07);
        break;
      default:
        break;
    }
  }
}
