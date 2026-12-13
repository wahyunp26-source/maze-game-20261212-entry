"use strict";
/* Tiny WebAudio jingles — no audio files, no network. */
window.PP = window.PP || {};

PP.Audio = {
  ctx: null, muted: false,
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  },
  tone(freq, dur, type, vol, delay) {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(vol || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  },
  pickup() { this.tone(880, 0.12, "triangle", 0.14); this.tone(1318, 0.16, "triangle", 0.12, 0.07); },
  key()    { this.tone(1046, 0.1, "square", 0.06); this.tone(1568, 0.18, "square", 0.06, 0.08); },
  gate()   { this.tone(392, 0.15, "triangle", 0.12); this.tone(587, 0.2, "triangle", 0.12, 0.1); },
  coffee() { this.tone(659, 0.09, "sawtooth", 0.05); this.tone(988, 0.09, "sawtooth", 0.05, 0.07); this.tone(1318, 0.14, "sawtooth", 0.05, 0.14); },
  bark()   { this.tone(220, 0.09, "square", 0.1); this.tone(185, 0.12, "square", 0.1, 0.1); },
  splash() { this.tone(330, 0.14, "sine", 0.1); this.tone(247, 0.18, "sine", 0.09, 0.06); },
  bump()   { this.tone(160, 0.07, "triangle", 0.07); },
  win()    { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.22, "triangle", 0.13, i * 0.11)); },
  stamp()  { this.tone(196, 0.12, "square", 0.09); this.tone(784, 0.2, "triangle", 0.11, 0.09); },
};
