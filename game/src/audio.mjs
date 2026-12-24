// Procedural sound: soft plucked notes, chimes and footsteps from WebAudio oscillators.
export class ValeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.stepFlip = false;
  }
  ensure() {
    if (!this.ctx && typeof window !== 'undefined' && window.AudioContext) {
      this.ctx = new window.AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(freq, dur, type = 'sine', vol = 1, when = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
  pickup() { this.tone(880, 0.18, 'triangle', 0.7); this.tone(1318, 0.24, 'triangle', 0.5, 0.07); }
  questDone() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.32, 'triangle', 0.6, i * 0.11)); }
  talk() { this.tone(392, 0.12, 'sine', 0.5); this.tone(494, 0.14, 'sine', 0.45, 0.09); }
  mount() { this.tone(262, 0.2, 'triangle', 0.6); this.tone(392, 0.26, 'triangle', 0.55, 0.1); }
  splash() { this.tone(220, 0.16, 'sine', 0.35); this.tone(174, 0.2, 'sine', 0.3, 0.06); }
  step() {
    this.stepFlip = !this.stepFlip;
    this.tone(this.stepFlip ? 140 : 122, 0.05, 'sine', 0.12);
  }
  ambientChord(night) {
    const base = night ? [220, 261.6, 329.6] : [261.6, 329.6, 392];
    base.forEach((f, i) => this.tone(f, 2.6, 'sine', 0.16, i * 0.35));
  }
  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.16;
    return this.muted;
  }
}
