// Toàn bộ âm thanh tổng hợp bằng Web Audio, không cần tệp.
export class Sound {
  constructor() { this.on = true; this.ctx = null; this.mode = 'title'; }
  start() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try {
      const c = (this.ctx = new A()); this.out = c.createGain(); this.out.gain.value = this.on ? 0.55 : 0; const comp = c.createDynamicsCompressor(); this.out.connect(comp); comp.connect(c.destination);
      this.music = c.createGain(); this.music.gain.value = 0.4; this.music.connect(this.out);
      const n = (this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate)).getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
      this.next = c.currentTime + 0.1; this.i = 0; setInterval(() => this.sched(), 60);
    } catch { this.ctx = null; }
  }
  toggle() { this.on = !this.on; if (this.out) this.out.gain.value = this.on ? 0.55 : 0; return this.on; }
  pause(v) { if (this.ctx) v ? this.ctx.suspend() : this.ctx.resume(); }
  tone(f, d, { type = 'square', v = 0.2, to, at = 0, bus } = {}) { const c = this.ctx; if (!c) return; const t = Math.max(c.currentTime, at || c.currentTime), o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(g); g.connect(bus || this.out); o.start(t); o.stop(t + d + 0.02); }
  hiss(d, { v = 0.3, f = 800, type = 'lowpass', to, at = 0, bus } = {}) { const c = this.ctx; if (!c) return; const t = Math.max(c.currentTime, at || c.currentTime), s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; q.type = type; q.frequency.setValueAtTime(f, t); if (to) q.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d); s.connect(q); q.connect(g); g.connect(bus || this.out); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02); }
  play(n) {
    if (!this.ctx) return; const now = performance.now(); this.last ??= {}; if (now - (this.last[n] || 0) < 45) return; this.last[n] = now;
    const T = (...a) => this.tone(...a), N = (...a) => this.hiss(...a), t = this.ctx.currentTime;
    ({
      step: () => { T(70, 0.25, { type: 'sine', v: 0.5, to: 32 }); N(0.16, { v: 0.16, f: 400 }); }, swing: () => N(0.18, { v: 0.12, f: 600, to: 2600, type: 'bandpass' }),
      hit: () => { T(190, 0.1, { v: 0.1, to: 70 }); N(0.08, { v: 0.18, f: 2600 }); }, punch: () => { T(130, 0.3, { type: 'sine', v: 0.7, to: 38 }); N(0.2, { v: 0.4, f: 1900, to: 200 }); T(760, 0.14, { type: 'triangle', v: 0.13, to: 320 }); },
      heavy: () => { T(110, 0.6, { type: 'sine', v: 0.9, to: 26 }); N(0.5, { v: 0.6, f: 2600, to: 90 }); T(520, 0.4, { type: 'triangle', v: 0.2, to: 180 }); }, block: () => { T(1250, 0.3, { type: 'triangle', v: 0.26, to: 900 }); T(1870, 0.22, { type: 'sine', v: 0.14 }); N(0.07, { v: 0.3, f: 5000 }); },
      boom: () => { T(80, 0.9, { type: 'sine', v: 0.8, to: 22 }); N(0.9, { v: 0.5, f: 1400, to: 60 }); }, kill: () => { T(320, 0.18, { v: 0.1, to: 60 }); N(0.2, { v: 0.2, f: 1500, to: 200 }); }, fire: () => N(0.9, { v: 0.35, f: 500, to: 1800, type: 'bandpass' }),
      skill: () => { T(220, 0.3, { type: 'sawtooth', v: 0.09, to: 660 }); N(0.25, { v: 0.12, f: 900, to: 4000, type: 'bandpass' }); }, select: () => { T(520, 0.07, { type: 'triangle', v: 0.16 }); T(780, 0.1, { type: 'triangle', v: 0.16, at: t + 0.06 }); }, dodge: () => N(0.28, { v: 0.2, f: 2400, to: 300, type: 'bandpass' }),
      hurt: () => { T(160, 0.28, { type: 'sawtooth', v: 0.18, to: 50 }); N(0.2, { v: 0.25, f: 900 }); }, dock: () => { T(95, 0.5, { type: 'sine', v: 0.8, to: 36 }); T(980, 0.5, { type: 'triangle', v: 0.16, to: 940 }); T(1470, 0.35, { type: 'sine', v: 0.1 }); N(0.14, { v: 0.45, f: 3500 }); },
      warn: () => { T(740, 0.09, { v: 0.07 }); T(740, 0.09, { v: 0.07, at: t + 0.13 }); }, roar: () => { T(90, 1.3, { type: 'sawtooth', v: 0.3, to: 45 }); T(97, 1.2, { type: 'square', v: 0.12, to: 40 }); N(1.2, { v: 0.35, f: 700, to: 180, type: 'bandpass' }); }, detach: () => { T(900, 0.5, { type: 'sawtooth', v: 0.18, to: 90 }); N(0.5, { v: 0.5, f: 4000, to: 200 }); },
      fanfare: () => [392, 523, 587, 784, 1047].forEach((f, i) => { T(f, 0.5, { type: 'sawtooth', v: 0.1, at: t + i * 0.12 }); T(f / 2, 0.5, { v: 0.06, at: t + i * 0.12 }); }), no: () => T(140, 0.15, { v: 0.1, to: 100 }), beat: () => { T(880, 0.3, { type: 'triangle', v: 0.3 }); T(1320, 0.4, { type: 'sine', v: 0.2 }); }, slash: () => { N(0.7, { v: 0.6, f: 7000, to: 500, type: 'bandpass' }); T(1600, 0.7, { type: 'sawtooth', v: 0.12, to: 200 }); },
    })[n]?.();
  }
  sched() {
    const c = this.ctx; if (!c || c.state !== 'running') return; if (this.next < c.currentTime) this.next = c.currentTime + 0.05;
    const fight = this.mode === 'boss', calm = this.mode === 'title', spb = 60 / (fight ? 148 : calm ? 92 : 128) / 4, sc = [146.8, 174.6, 196, 220, 261.6, 293.7, 349.2, 392], bus = this.music;
    while (this.next < c.currentTime + 0.2) {
      const i = this.i++, s = i % 16, bar = (i >> 4) % 4, at = this.next; this.next += spb;
      const drum = calm ? [0, 10] : fight ? [0, 3, 6, 8, 11, 14] : [0, 6, 8, 14];
      if (drum.includes(s)) { this.tone(s ? 105 : 82, 0.3, { type: 'sine', v: s ? 0.45 : 0.8, to: 40, at, bus }); this.hiss(0.05, { v: 0.2, f: 1400, at, bus }); }
      if (!calm && s % 4 === 2) this.hiss(0.04, { v: 0.12, f: 7000, type: 'highpass', at, bus }); if (!calm && (s === 4 || s === 12)) this.hiss(0.14, { v: 0.3, f: 1900, type: 'bandpass', at, bus });
      if (s % (calm ? 8 : 2) === 0) this.tone([73.4, 73.4, 87.3, 98][bar] * (s % 8 === 6 ? 1.5 : 1), 0.16, { type: 'sawtooth', v: 0.16, at, bus });
      const mel = [[4, -1, 5, -1, 3, -1, 2, 3], [4, 3, 2, -1, 0, -1, 1, -1], [5, -1, 6, 5, 4, -1, 3, -1], [2, 3, 4, -1, 5, -1, -1, -1]][bar]; const m = mel[s >> 1]; if (s % 2 === 0 && m >= 0 && (!calm || s % 4 === 0)) this.tone(sc[m] * 2, calm ? 0.7 : 0.24, { type: 'triangle', v: 0.17, at, bus });
    }
  }
}
