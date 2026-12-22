'use strict';
/* core.js: maths, random numbers, colours, sound. Nothing in here knows about the game. */

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const hyp = Math.hypot;

/* A seeded random generator, so the island is the same every time. */
function rng(seed) {
  let a = seed >>> 0;
  const f = () => {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  f.r = (lo, hi) => lo + (hi - lo) * f();
  f.i = n => f() * n | 0;
  f.pick = arr => arr[f() * arr.length | 0];
  f.chance = p => f() < p;
  return f;
}
function hash2(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177) | 0;
  h = Math.imul(h ^ h >>> 13, 1274126177);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
}
function noise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), u = smooth(x - xi), v = smooth(y - yi);
  return lerp(lerp(hash2(xi, yi, s), hash2(xi + 1, yi, s), u), lerp(hash2(xi, yi + 1, s), hash2(xi + 1, yi + 1, s), u), v);
}
const fbm = (x, y, s = 0) => noise(x, y, s) * .6 + noise(x * 2.1, y * 2.1, s + 7) * .28 + noise(x * 4.3, y * 4.3, s + 13) * .12;

/* Smooth curve through a list of [x, y] points. */
function spline(pts, closed = false, step = 22) {
  const out = [], n = pts.length, at = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    const k = Math.max(2, Math.ceil(hyp(c[0] - b[0], c[1] - b[1]) / step));
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)));
    }
  }
  if (!closed) out.push(pts[n - 1].slice());
  return out;
}

const rgbCache = {};
function rgb(hex) {
  return rgbCache[hex] || (rgbCache[hex] = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]);
}
const mixCache = new Map();
function mix(a, b, t) {
  const key = a + b + t.toFixed(2);
  let v = mixCache.get(key);
  if (!v) {
    const p = rgb(a), q = rgb(b);
    v = '#' + p.map((c, i) => Math.round(lerp(c, q[i], t)).toString(16).padStart(2, '0')).join('');
    mixCache.set(key, v);
  }
  return v;
}
const darker = (c, t = .25) => mix(c, '#1b1838', t);
const lighter = (c, t = .25) => mix(c, '#fff6d8', t);
const alpha = (c, a) => { const p = rgb(c); return `rgba(${p[0]},${p[1]},${p[2]},${a})`; };

/* ---------- sound ---------- */
const Snd = {
  ctx: null, on: true, mood: 'meadow', next: 0, chord: 0,
  moods: {
    cave:    { root: 45, chords: [[0, 7, 12, 15], [0, 5, 12, 17]], gap: 3.6 },
    meadow:  { root: 57, chords: [[0, 4, 7, 14], [5, 9, 12, 16], [2, 9, 12, 17], [7, 11, 14, 19]], gap: 2.2 },
    village: { root: 60, chords: [[0, 4, 7, 12], [-3, 4, 7, 12], [5, 9, 12, 17], [7, 11, 14, 17]], gap: 1.1 },
    wood:    { root: 52, chords: [[0, 3, 7, 14], [-4, 3, 8, 12], [5, 8, 12, 15]], gap: 2.8 },
    snow:    { root: 64, chords: [[0, 7, 14, 19], [-2, 5, 12, 17], [3, 10, 14, 19]], gap: 2.9 },
    farm:    { root: 55, chords: [[0, 4, 7, 9], [5, 9, 12, 14], [7, 11, 14, 16]], gap: 1.5 },
    marsh:   { root: 50, chords: [[0, 3, 6, 10], [1, 5, 8, 12], [0, 3, 7, 10]], gap: 2.0 },
    ruins:   { root: 53, chords: [[0, 7, 11, 14], [-3, 4, 11, 16], [2, 9, 12, 16]], gap: 3.2 },
    coast:   { root: 58, chords: [[0, 4, 11, 14], [5, 9, 16, 19], [-3, 4, 7, 14]], gap: 2.0 },
    cinder:  { root: 48, chords: [[0, 3, 7, 10], [-2, 5, 8, 12], [3, 7, 10, 14]], gap: 2.4 },
  },
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      const c = this.ctx = new AC();
      this.master = c.createGain(); this.master.gain.value = this.on ? .8 : 0; this.master.connect(c.destination);
      const len = c.sampleRate * 2.4 | 0, buf = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
      this.verb = c.createConvolver(); this.verb.buffer = buf;
      const wet = c.createGain(); wet.gain.value = .5; this.verb.connect(wet); wet.connect(this.master);
      const nl = c.sampleRate, nb = c.createBuffer(1, nl, nl); const nd = nb.getChannelData(0);
      for (let i = 0; i < nl; i++) nd[i] = Math.random() * 2 - 1;
      this.nbuf = nb; this.next = c.currentTime + 1;
    } catch (e) { this.ctx = null; }
  },
  setOn(v) { this.on = v; if (this.ctx) this.master.gain.value = v ? .8 : 0; },
  tone(f, dur, o = {}) {
    const c = this.ctx; if (!c || !this.on) return;
    const t = c.currentTime + (o.at || 0), osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.v || .15, t + (o.a || .006)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    osc.connect(g); g.connect(this.master); if (o.wet) g.connect(this.verb);
    osc.start(t); osc.stop(t + dur + .05);
  },
  hiss(dur, f, o = {}) {
    const c = this.ctx; if (!c || !this.on) return;
    const t = c.currentTime + (o.at || 0), s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.nbuf; s.loop = true; b.type = o.type || 'bandpass'; b.frequency.setValueAtTime(f, t); b.Q.value = o.q || 1;
    if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(o.v || .15, t + (o.a || .01)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(b); b.connect(g); g.connect(this.master); s.start(t, Math.random() * .5); s.stop(t + dur + .05);
  },
  piano(midi, at, v) {
    const f = 440 * Math.pow(2, (midi - 69) / 12);
    this.tone(f, 2.6, { at, v, type: 'triangle', wet: 1, a: .008 });
    this.tone(f * 2.001, 1.2, { at, v: v * .28, wet: 1, a: .004 });
  },
  /* Sparse piano: a few notes, then quiet. */
  music() {
    const c = this.ctx; if (!c || !this.on || c.currentTime < this.next) return;
    const m = this.moods[this.mood] || this.moods.meadow;
    this.chord = (this.chord + 1) % m.chords.length;
    const ch = m.chords[this.chord], n = 2 + (Math.random() * 4 | 0); let at = .05;
    if (Math.random() < .6) this.piano(m.root + ch[0] - 12, at, .05);
    for (let i = 0; i < n; i++) {
      this.piano(m.root + ch[Math.random() * ch.length | 0] + (Math.random() < .35 ? 12 : 0), at, .035 + Math.random() * .035);
      at += .22 + (Math.random() * 3 | 0) * .2;
    }
    this.next = c.currentTime + at + m.gap * (.5 + Math.random());
  },
  play(n, p = 1) {
    if (!this.ctx) return;
    const T = (f, d, o) => this.tone(f, d, o), H = (d, f, o) => this.hiss(d, f, o);
    switch (n) {
      case 'step': H(.05, 500 * p, { v: .025, q: .8 }); break;
      case 'splash': H(.22, 900, { to: 300, v: .1 }); break;
      case 'swing': H(.14, 900, { to: 2600, v: .1, q: 1.5 }); break;
      case 'cut': H(.09, 3200, { v: .1 }); break;
      case 'rustle': H(.12, 2400, { v: .035 }); break;
      case 'thud': T(120, .16, { to: 50, v: .3, type: 'triangle' }); H(.06, 400, { v: .12 }); break;
      case 'smash': H(.22, 1800, { to: 500, v: .22 }); T(300, .1, { to: 90, v: .12, type: 'square' }); break;
      case 'pick': T(660, .1, { v: .12, type: 'triangle' }); T(990, .16, { at: .07, v: .12, type: 'triangle' }); break;
      case 'button': T(1250, .07, { v: .07, type: 'triangle' }); T(1700, .1, { at: .05, v: .06, type: 'triangle' }); break;
      case 'talk': T(300 * p + Math.random() * 60, .05, { v: .05, type: 'triangle' }); break;
      case 'ui': T(520, .06, { v: .07, type: 'triangle' }); break;
      case 'fire': H(.5, 600, { to: 1600, v: .16, a: .05 }); break;
      case 'frost': [1900, 2500, 3100, 2200].forEach((f, i) => T(f, .3, { at: i * .05, v: .04, wet: 1 })); break;
      case 'gust': H(.6, 400, { to: 1500, v: .24, a: .12, q: .7 }); break;
      case 'hurt': T(280, .2, { to: 120, v: .2, type: 'sawtooth' }); break;
      case 'poof': H(.3, 1200, { to: 200, v: .16 }); T(500, .2, { to: 900, v: .06 }); break;
      case 'honk': T(330, .16, { to: 270, v: .16, type: 'sawtooth' }); T(300, .24, { at: .18, to: 210, v: .18, type: 'sawtooth' }); break;
      case 'cluck': T(700, .05, { to: 900, v: .07, type: 'square' }); T(800, .07, { at: .08, to: 500, v: .07, type: 'square' }); break;
      case 'woof': T(240, .1, { to: 150, v: .2, type: 'sawtooth' }); break;
      case 'secret': [67, 71, 74, 79].forEach((m, i) => this.piano(m, i * .09, .09)); break;
      case 'big': [55, 62, 67, 71, 74, 79].forEach((m, i) => this.piano(m, i * .12, .1)); break;
      case 'bell': [1, 2.01, 2.8, 4.1].forEach((k, i) => T(196 * k, 4.5 - i * .8, { v: .14 / (i + 1), wet: 1 })); break;
      case 'eat': [0, .13, .26].forEach(a => H(.06, 900, { at: a, v: .12 })); break;
      case 'no': T(200, .12, { v: .1, type: 'triangle' }); T(160, .16, { at: .1, v: .1, type: 'triangle' }); break;
      case 'grumble': T(170 * p, .18, { to: 110, v: .12, type: 'sawtooth' }); break;
    }
  }
};
