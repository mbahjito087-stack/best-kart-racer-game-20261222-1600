// Tiny WebAudio synth: engine hum that follows your speed, countdown beeps, item
// jingles and a finish fanfare. No samples, no network — oscillators only.

export class SoundBox {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engine = null;
  }
  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    // Two detuned saws through a lowpass make a passable little kart engine.
    const oscA = this.ctx.createOscillator(), oscB = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter(), gain = this.ctx.createGain();
    oscA.type = 'sawtooth'; oscB.type = 'square';
    filter.type = 'lowpass'; filter.frequency.value = 700; filter.Q.value = 2;
    gain.gain.value = 0;
    oscA.connect(filter); oscB.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
    oscA.start(); oscB.start();
    this.engine = { oscA, oscB, filter, gain };
  }
  setEngine(speedFrac, racing) {
    if (!this.engine) return;
    const t = this.ctx.currentTime;
    const hz = 55 + speedFrac * 165;
    this.engine.oscA.frequency.setTargetAtTime(hz, t, 0.06);
    this.engine.oscB.frequency.setTargetAtTime(hz * 1.5 + 3, t, 0.06);
    this.engine.filter.frequency.setTargetAtTime(500 + speedFrac * 1600, t, 0.08);
    this.engine.gain.gain.setTargetAtTime(this.muted || !racing ? 0 : 0.028 + speedFrac * 0.03, t, 0.1);
  }
  tone(freq, dur = 0.15, type = 'sine', vol = 0.16, delay = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(this.ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  beep(final) { this.tone(final ? 880 : 440, final ? 0.5 : 0.18, 'square', 0.12); }
  pickup() { this.tone(660, 0.1, 'triangle', 0.18); this.tone(990, 0.16, 'triangle', 0.18, 0.08); }
  boost() { this.tone(220, 0.45, 'sawtooth', 0.1, 0, 880); }
  shieldUp() { this.tone(520, 0.3, 'sine', 0.16, 0, 1040); }
  spin() { this.tone(700, 0.5, 'square', 0.1, 0, 140); }
  bump() { this.tone(120, 0.12, 'square', 0.14, 0, 60); }
  lap() { this.tone(784, 0.12, 'triangle', 0.16); this.tone(1047, 0.22, 'triangle', 0.16, 0.11); }
  fanfare(win) {
    const notes = win ? [523, 659, 784, 1047, 784, 1047] : [392, 440, 523, 659];
    notes.forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.18, i * 0.16));
  }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}
