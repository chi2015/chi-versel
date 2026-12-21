// ============================================================================
// audio.js — tiny Web Audio SFX synth (no external audio assets)
// ============================================================================

const SFX = {
  ctx: null,

  _ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  },

  // Call once on first user gesture to unlock audio on mobile/Safari.
  unlock() {
    this._ensureCtx();
  },

  _tone(freq, duration, type, gainPeak, delay, glideTo) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainPeak || 0.2, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  },

  blip() {
    this._tone(660, 0.05, 'square', 0.08);
  },
  jump() {
    this._tone(420, 0.14, 'square', 0.15, 0, 720);
  },
  coin() {
    this._tone(880, 0.08, 'square', 0.12, 0, 1320);
    this._tone(1320, 0.1, 'square', 0.1, 0.05);
  },
  hit() {
    this._tone(180, 0.22, 'sawtooth', 0.2, 0, 60);
  },
  stomp() {
    this._tone(300, 0.1, 'square', 0.18, 0, 120);
  },
  powerup() {
    this._tone(520, 0.09, 'square', 0.15, 0, 700);
    this._tone(700, 0.09, 'square', 0.15, 0.09, 1000);
    this._tone(1000, 0.12, 'square', 0.15, 0.18, 1400);
  },
  gameover() {
    this._tone(320, 0.3, 'sawtooth', 0.18, 0, 90);
  },
  // ---- Stage 2 ----
  roar() {
    this._tone(110, 0.5, 'sawtooth', 0.22, 0, 55);
    this._tone(165, 0.45, 'square', 0.12, 0.02, 70);
  },
  burrow() {
    this._tone(90, 0.12, 'sawtooth', 0.16, 0, 60);
    this._tone(80, 0.12, 'sawtooth', 0.14, 0.12, 50);
    this._tone(70, 0.16, 'sawtooth', 0.12, 0.24, 40);
  },
  shoot() {
    this._tone(900, 0.12, 'square', 0.12, 0, 300);
  },
  crumble() {
    this._tone(140, 0.18, 'sawtooth', 0.12, 0, 70);
  },
  gust() {
    this._tone(320, 0.5, 'sawtooth', 0.05, 0, 120);
  },
  rumble() {
    this._tone(70, 0.25, 'square', 0.08, 0, 50);
  },
  sink() {
    this._tone(220, 0.4, 'triangle', 0.15, 0, 80);
  },
  // ---- Stage 4 ----
  splash() {
    this._tone(600, 0.18, 'triangle', 0.14, 0, 120);
    this._tone(260, 0.25, 'sawtooth', 0.06, 0.04, 90);
  },
  plop() {
    this._tone(500, 0.08, 'sine', 0.12, 0, 900);
  },
  // ---- Stage 5 ----
  boom() {
    this._tone(120, 0.3, 'sawtooth', 0.2, 0, 40);
    this._tone(70, 0.25, 'square', 0.12, 0.02, 35);
  },
  boing() {
    this._tone(180, 0.22, 'triangle', 0.18, 0, 720);
  },
  whistle() {
    this._tone(1400, 0.12, 'sine', 0.12, 0, 1900);
    this._tone(1900, 0.18, 'sine', 0.12, 0.14, 1300);
  },
  // ---- Stage 9 ----
  zap() {
    this._tone(1100, 0.1, 'sawtooth', 0.06, 0, 240);
  },
  beam() {
    this._tone(140, 0.9, 'sawtooth', 0.16, 0, 90);
    this._tone(1250, 0.8, 'square', 0.05, 0, 900);
  },
  hover() {
    this._tone(220, 0.3, 'sine', 0.1, 0, 520);
  },
  // ---- Stage 10 ----
  meteor() {
    this._tone(1800, 0.7, 'sawtooth', 0.04, 0, 160);
  },
  glass() {
    this._tone(2600, 0.05, 'square', 0.06, 0);
    this._tone(3300, 0.05, 'square', 0.05, 0.04);
    this._tone(2100, 0.08, 'triangle', 0.06, 0.08, 1500);
  },
  laugh() {
    // "mwa-ha-ha-ha", falling
    [0, 0.16, 0.3, 0.44].forEach((t, i) => this._tone(420 - i * 45, 0.11, 'square', 0.1, t, 300 - i * 35));
  },
  // ---- Stage 3 ----
  treasure() {
    this._tone(1046, 0.08, 'square', 0.12, 0);
    this._tone(1318, 0.08, 'square', 0.12, 0.07);
    this._tone(1568, 0.08, 'square', 0.12, 0.14);
    this._tone(2093, 0.2, 'triangle', 0.14, 0.21);
  },
  dart() {
    this._tone(1400, 0.06, 'square', 0.07, 0, 600);
  },
  crush() {
    this._tone(90, 0.2, 'sawtooth', 0.2, 0, 40);
    this._tone(60, 0.2, 'square', 0.12, 0.03, 35);
  },
  lever() {
    this._tone(300, 0.06, 'square', 0.12, 0);
    this._tone(200, 0.08, 'square', 0.12, 0.07);
  },
  gate() {
    this._tone(110, 0.6, 'sawtooth', 0.1, 0, 70);
    this._tone(440, 0.12, 'square', 0.08, 0.55);
  },
  cast() {
    this._tone(300, 0.5, 'triangle', 0.12, 0, 900);
  },
  teleport() {
    this._tone(600, 0.08, 'square', 0.1, 0);
    this._tone(900, 0.08, 'square', 0.1, 0.08);
    this._tone(1300, 0.12, 'square', 0.1, 0.16);
  },
  win() {
    this._tone(660, 0.1, 'square', 0.15, 0);
    this._tone(880, 0.1, 'square', 0.15, 0.1);
    this._tone(1100, 0.2, 'square', 0.15, 0.2);
  },
};
