'use strict';
/* ground.js: paints the floor of the world: grass, paths, water, sand, cave.
   It is painted in square chunks the first time you see them, then reused. */

const toPath = (pts, closed) => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (closed) p.closePath(); return p; };
const Ground = {
  C: 400, cache: new Map(), tick: 0,
  coast: toPath(COAST, true), river: toPath(RIVER), islet: toPath(ISLET, true), lakes: LAKES.map(l => ({ path: toPath(l.p, true), ...l })),
  rooms: CAVE.rooms.map(p => toPath(p, true)),
  WATER: { [T.DEEP]: ['#3da5bb', '#2f88ab', '#c3efe4'], [T.ICE]: ['#cdeaf6', '#b7dcf0', '#ffffff'], [T.SHALLOW]: ['#67a893', '#579684', '#c4e2b4'], hot: ['#76d9d0', '#5cc5c4', '#e6fff4'] },
  PATHC: { snow: ['#d3e0ee', '#a9bfd8', '#e9f1f9'], cinder: ['#dcae80', '#9a6650', '#efcba0'], marsh: ['#bda071', '#75683f', '#d3b98a'], wood: ['#b99d70', '#6f6447', '#d1b888'], ruins: ['#d6cfb4', '#98927a', '#ebe5cd'], coast: ['#eed8a4', '#c0a26c', '#fae9bf'], village: ['#e4cda2', '#b5966c', '#f3e0ba'], def: ['#e2c793', '#b18d5b', '#f1dbae'] },
  wash(x0, y0, size, n) { // soft watercolour base
    const c = document.createElement('canvas'), m = n + 2; c.width = c.height = m; const g = c.getContext('2d'), im = g.createImageData(m, m), st = size / n;
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
      const x = x0 + (i - .5) * st, y = y0 + (j - .5) * st, [a, b, t] = biomeRaw(x, y), n1 = fbm(x / 150, y / 150, 20), q = n1 > .57 ? smooth((n1 - .57) * 14) : n1 < .42 ? -smooth((.42 - n1) * 14) : 0;
      const pick = B => { const G3 = GROUND[B], p = rgb(G3[0]), o = rgb(q > 0 ? G3[1] : G3[2]), k = Math.abs(q); return [lerp(p[0], o[0], k), lerp(p[1], o[1], k), lerp(p[2], o[2], k)]; };
      const A = pick(a), Bc = t < 1 ? pick(b) : A, k = .5 + .5 * smooth(t), o = (j * m + i) * 4; for (let z = 0; z < 3; z++) im.data[o + z] = lerp(Bc[z], A[z], k); im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c;
  },
  paint(g, x0, y0, size, detail) {
    const x1 = x0 + size, y1 = y0 + size;
    g.save(); g.translate(-x0, -y0); g.lineJoin = 'round'; g.lineCap = 'round';
    if (x0 >= 6700) { this.cave(g, x0, y0, size); g.restore(); return; }
    const n = detail ? 34 : Math.round(size / 24), st = size / n; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; const wc = this.wash(x0, y0, size, n); g.drawImage(wc, x0 - st, y0 - st, size + 2 * st, size + 2 * st);
    if (detail) this.blotches(g, x0, y0, x1, y1);
    /* fields */
    for (const [x, y, w, h, c] of FIELDS) if (x < x1 + 30 && x + w > x0 - 30 && y < y1 + 30 && y + h > y0 - 30) { rrect(g, x - 5, y - 4, w + 10, h + 10, 12, '#7f5a3d'); rrect(g, x, y, w, h, 9, '#a87b4d'); for (let yy = y + 14; yy < y + h; yy += 22) { rect(g, x + 6, yy, w - 12, 6, '#8d6341'); rect(g, x + 6, yy - 3, w - 12, 2.4, '#c1955f'); } }
    /* sand around the edge */
    g.strokeStyle = 'rgba(214,196,132,.55)'; g.lineWidth = 250; g.stroke(this.coast); g.strokeStyle = '#efdca6'; g.lineWidth = 208; g.stroke(this.coast); g.strokeStyle = '#e0c788'; g.lineWidth = 74; g.stroke(this.coast);
    /* rivers and lakes */
    const wet = [[this.river, RIVER_W, this.WATER[T.DEEP], 0]].concat(this.lakes.map(l => [l.path, 0, l.hot ? this.WATER.hot : this.WATER[l.t], 1]));
    for (const [p, w, c, fill] of wet) { g.strokeStyle = c === this.WATER[T.ICE] ? '#eef6fc' : '#c9b27c'; g.lineWidth = w + 34; g.stroke(p); g.strokeStyle = c === this.WATER[T.ICE] ? '#9dbfdc' : '#86704f'; g.lineWidth = w + 14; g.stroke(p); }
    for (const [p, w, c, fill] of wet) { g.strokeStyle = g.fillStyle = c[2]; g.lineWidth = w || 5; g.stroke(p); if (fill) g.fill(p); }
    for (const [p, w, c, fill] of wet) { if (fill) { g.save(); g.clip(p); g.translate(0, 7); g.fillStyle = c[0]; g.fill(p); g.restore(); } else { g.strokeStyle = c[0]; g.lineWidth = w - 9; g.stroke(p); } }
    for (const [p, w, c, fill] of wet) { if (fill) { g.save(); g.clip(p); g.strokeStyle = c[0]; g.lineWidth = 62; g.fillStyle = c[1]; g.translate(0, 14); g.fill(p); g.stroke(p); g.restore(); } else { g.strokeStyle = c[1]; g.lineWidth = w - 74; g.stroke(p); } }
    g.strokeStyle = '#86704f'; g.lineWidth = 16; g.stroke(this.islet); g.strokeStyle = '#c3efe4'; g.lineWidth = 7; g.stroke(this.islet); g.fillStyle = '#d9c48c'; g.fill(this.islet); g.save(); g.clip(this.islet); g.strokeStyle = '#d9c48c'; g.fillStyle = '#86c881'; g.fill(this.islet); g.lineWidth = 34; g.stroke(this.islet); g.restore();
    if (detail) this.iceMarks(g, x0, y0, x1, y1);
    /* the sea */
    const out = new Path2D(); out.rect(-2000, -2000, 10400, 10400); out.addPath(this.coast); g.save(); g.clip(out, 'evenodd'); g.fillStyle = '#2f8bb0'; g.fillRect(x0 - 1, y0 - 1, size + 2, size + 2); for (const [w, c] of [[560, '#3597b6'], [330, '#46abbe'], [180, '#6cc7c8'], [92, '#9adfd2'], [24, '#eefcf2']]) { g.strokeStyle = c; g.lineWidth = w; g.stroke(this.coast); } g.restore();
    this.paths(g, x0, y0, x1, y1, detail);
    this.plaza(g, x0, y0, x1, y1);
    if (detail) this.decals(g, x0, y0, x1, y1);
    for (const b of BRIDGES) this.bridge(g, b, x0, y0, x1, y1); this.dock(g, x0, y0, x1, y1);
    g.restore();
  },
  blotches(g, x0, y0, x1, y1) {
    for (let cy = Math.floor(y0 / 90) - 1; cy <= y1 / 90 + 1; cy++) for (let cx = Math.floor(x0 / 90) - 1; cx <= x1 / 90 + 1; cx++) {
      const r = rng(cx * 7919 + cy * 104729 + 3), x = (cx + r()) * 90, y = (cy + r()) * 90, B = GROUND[biomeRaw(x, y)[0]]; blobPath(g, x, y, r.r(22, 52), r.r(14, 30), r, 9, .22); g.fillStyle = alpha(r.chance(.5) ? B[1] : B[2], .5); g.fill();
    }
  },
  iceMarks(g, x0, y0, x1, y1) { const l = this.lakes[1]; if (x1 < 2800 || x0 > 3300 || y1 < 1000 || y0 > 1350) return; g.save(); g.clip(l.path); const r = rng(12); for (let i = 0; i < 26; i++) { const x = r.r(2860, 3260), y = r.r(1060, 1320); line(g, [[x, y], [x + r.r(-34, 34), y + r.r(-10, 10)], [x + r.r(-60, 60), y + r.r(-18, 18)]], i % 3 ? 'rgba(255,255,255,.8)' : 'rgba(130,180,215,.7)', 1.6); } g.restore(); },
  paths(g, x0, y0, x1, y1, detail) {
    const m = 60, near = []; for (const p of PATHS) for (let i = 0; i < p.length; i++) { const q = p[i]; if (q[0] > x0 - m && q[0] < x1 + m && q[1] > y0 - m && q[1] < y1 + m) { const c = terrAt(q[0], q[1]); if (c !== T.DEEP && c !== T.BRIDGE) near.push([q[0], q[1], this.PATHC[biomeRaw(q[0], q[1])[0]] || this.PATHC.def]); } }
    for (const [pass, extra] of [[1, 6], [0, 0]]) for (const [x, y, c] of near) { g.fillStyle = c[pass]; const r = 33 + (noise(x / 26, y / 26, 9) - .5) * 15 + extra; g.beginPath(); g.ellipse(x, y, r * 1.08, r * .94, 0, 0, TAU); g.fill(); }
    if (!detail) return; for (const [x, y, c] of near) { const r = rng((x * 13 | 0) + (y * 7 | 0)); for (let i = 0; i < 2; i++) { const a = r() * TAU, d = r() * 25; ell(g, x + Math.cos(a) * d, y + Math.sin(a) * d, r.r(4, 11), r.r(2, 4), alpha(c[2], .7)); } if (r.chance(.5)) { const a = r() * TAU, d = r() * 28, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; ell(g, X + .8, Y + 1, 3, 2, alpha(c[1], .8)); ell(g, X, Y, 2.8, 1.9, c[2]); } if (r.chance(.16)) ell(g, x + r.r(-20, 20), y + r.r(-20, 20), 2.4, 3.4, alpha(c[1], .5), r() * 3); }
  },
  plaza(g, x0, y0, x1, y1) {
    const { x, y, r } = PLAZA; if (x + r < x0 || x - r > x1 || y + r < y0 || y - r > y1) return;
    ell(g, x, y, r + 8, r * .86 + 8, '#a89a86'); ell(g, x, y, r, r * .86, '#cbbfa6'); const q = rng(9); for (let ring = 1; ring < 9; ring++) { const R = ring * 21, n = ring * 6 + 2; for (let i = 0; i < n; i++) { const a = i / n * TAU + ring * .3, px = x + Math.cos(a) * R, py = y + Math.sin(a) * R * .86; if (R > r - 8) continue; ell(g, px, py + 1.4, 10, 7.4, '#a5977f', a + 1.57); ell(g, px, py, 9.6, 7, q.pick(['#ddd2b9', '#d3c6ab', '#e6dcc6', '#cbb99d', ring === 6 ? '#d8927c' : '#d9cdb2']), a + 1.57); } }
  },
  decals(g, x0, y0, x1, y1) {
    const S = 21; for (let cy = Math.floor(y0 / S) - 1; cy <= y1 / S + 1; cy++) for (let cx = Math.floor(x0 / S) - 1; cx <= x1 / S + 1; cx++) {
      const r = rng(cx * 6151 + cy * 49157 + 11), x = (cx + r()) * S, y = (cy + r()) * S; if (terrAt(x, y) !== T.LAND) continue; const sd = seaDist[cellOf(x, y)], b = biomeRaw(x, y)[0], G3 = GROUND[b], k = r();
      if (sd < 7) { if (k < .3) ell(g, x, y, r.r(3, 9), 1.6, 'rgba(190,160,100,.5)'); else if (k < .36) ell(g, x, y, 2.4, 1.7, '#fff6e2'); else if (k < .4) ell(g, x, y, 2, 1.6, '#c99a78'); continue; }
      if (b === 'snow') { if (k < .4) ell(g, x, y, r.r(6, 16), r.r(2, 4), 'rgba(255,255,255,.75)'); else if (k < .58) ell(g, x, y, r.r(5, 13), 2, 'rgba(160,190,222,.45)'); else if (k < .63) { for (let i = 0; i < 3; i++) line(g, [[x + i * 3 - 3, y], [x + i * 4 - 4, y - 7]], '#7f9fae', 1.4); } continue; }
      if (k < .5) { const c = r.chance(.5) ? lighter(G3[1], .18) : darker(G3[2], .14); g.strokeStyle = c; g.lineWidth = 1.7; g.beginPath(); for (let i = -1; i < 2; i++) { g.moveTo(x + i * 2.4, y); g.quadraticCurveTo(x + i * 3, y - 4, x + i * 4.6, y - r.r(5, 10)); } g.stroke(); }
      else if (k < .58) ell(g, x, y, r.r(5, 12), r.r(2.4, 5), alpha(darker(G3[2], .12), .35));
      else if (b === 'cinder' || (b === 'wood' && k < .72)) { ell(g, x, y, 3.6, 1.9, r.pick(b === 'wood' ? ['#6f9a5a', '#8a7a4a', '#2c5f48'] : ['#e8813d', '#f5b34c', '#8f4a38', '#d9603a']), r() * 3); if (k > .8) ell(g, x + 7, y + 4, 3, 1.7, '#7a4a3c', r() * 3); }
      else if (b === 'marsh' && k < .7) { ell(g, x, y, r.r(8, 17), r.r(3, 6), 'rgba(80,130,118,.55)'); ell(g, x - 2, y - 1, r.r(3, 7), 1.4, 'rgba(200,228,190,.6)'); }
      else if (b === 'ruins' && k < .7) { rrect(g, x, y, r.r(10, 20), r.r(7, 11), 2, alpha('#cdc8b2', .75)); rect(g, x + 2, y + 1, 7, 1.6, '#e8e3cd'); }
      else if (k < .68) { const c = r.pick(['#fff', '#ffe08a', '#ffb3c4', '#b7c4ff']); for (let i = 0; i < 4; i++) circ(g, x + Math.cos(i * 1.57) * 2, y + Math.sin(i * 1.57) * 2, 1.5, c); circ(g, x, y, 1.1, '#f5a92c'); }
      else if (k < .72) { ell(g, x + 1, y + 1, 3.6, 2.4, 'rgba(40,34,70,.25)'); ell(g, x, y, 3.4, 2.3, '#b0aab0'); ell(g, x - .8, y - .7, 1.8, 1, '#d8d4d0'); }
      else if (k < .77) for (let i = 0; i < 3; i++) circ(g, x + Math.cos(i * 2.1) * 2.6, y + Math.sin(i * 2.1) * 2, 2.1, darker(G3[2], .1));
    }
  },
  bridge(g, b, x0, y0, x1, y1) {
    if (Math.max(b.x1, b.x2) + 60 < x0 || Math.min(b.x1, b.x2) - 60 > x1 || Math.max(b.y1, b.y2) + 80 < y0 || Math.min(b.y1, b.y2) - 80 > y1) return;
    const L = hyp(b.x2 - b.x1, b.y2 - b.y1), h = b.w / 2; g.save(); g.translate(b.x1, b.y1); g.rotate(Math.atan2(b.y2 - b.y1, b.x2 - b.x1)); g.lineCap = 'butt';
    if (b.broken && !b.fixed) { for (const [a, c] of [[-14, 42], [L - 44, L + 14]]) { rect(g, a, -h, c - a, h * 2, '#80573f'); for (let x = a + 2; x < c - 4; x += 12) { rect(g, x, -h, 10, h * 2 - (x * 7 % 13), '#b98a5c'); rect(g, x, -h, 10, 3, '#dcb07c'); } } for (const [x, y, a] of [[78, 12, .5], [104, -18, -.7], [136, 20, 1.2]]) { g.save(); g.translate(x, y); g.rotate(a); rect(g, -20, -4, 40, 8, '#93664a'); rect(g, -20, -4, 40, 2.4, '#c99862'); g.restore(); } }
    else if (b.stone) { rect(g, -10, -h - 5, L + 20, h * 2 + 18, 'rgba(25,50,80,.35)'); rect(g, -16, -h, L + 32, h * 2, '#a39c96'); for (let x = -14, i = 0; x < L + 10; x += 17, i++) for (let y = -h + 4, j = 0; y < h - 8; y += 15, j++) rrect(g, x + (j % 2) * 7, y, 15, 13, 3, hash2(i, j, 5) < .5 ? '#cbc4b4' : hash2(i, j, 6) < .5 ? '#d9d3c2' : '#b9b1a6'); for (const y of [-h - 7, h - 7]) { rect(g, -20, y, L + 40, 14, '#8a848c'); rect(g, -20, y, L + 40, 6, '#e3ddcb'); for (let x = -14; x < L + 16; x += 30) rect(g, x, y, 2, 14, '#77727d'); } }
    else { rect(g, -10, -h + 4, L + 20, h * 2 + 8, 'rgba(25,50,80,.35)'); rect(g, -16, -h, L + 32, h * 2, '#80573f'); for (let x = -15, i = 0; x < L + 12; x += 13, i++) { rect(g, x, -h + (i % 3), 11, h * 2 - (i % 4), i % 3 ? '#c4925f' : '#d3a26c'); rect(g, x, -h + (i % 3), 2, h * 2 - (i % 4), '#e8c08a'); } for (const y of [-h - 2, h - 5]) { rect(g, -20, y, L + 40, 7, '#93664a'); rect(g, -20, y, L + 40, 3, '#e0b57c'); for (let x = -16; x < L + 20; x += 42) rrect(g, x, y - 6, 9, 15, 3, '#a5744f'); } }
    g.restore();
  },
  dock(g, x0, y0, x1, y1) { const d = DOCK; if (d.x + 80 < x0 || d.x - 80 > x1 || d.y2 + 40 < y0 || d.y1 > y1) return; const h = d.w / 2; rect(g, d.x - h + 5, d.y1, d.w + 5, d.y2 - d.y1 + 10, 'rgba(20,50,80,.35)'); rect(g, d.x - h, d.y1 - 14, d.w, d.y2 - d.y1 + 14, '#80573f'); for (let y = d.y1 - 13, i = 0; y < d.y2 - 4; y += 13, i++) { rect(g, d.x - h + (i % 3), y, d.w - (i % 4), 11, i % 3 ? '#c4925f' : '#d3a26c'); rect(g, d.x - h + (i % 3), y, d.w - (i % 4), 2, '#e8c08a'); } for (let y = d.y1 + 20; y <= d.y2; y += 80) for (const q of [-1, 1]) { circ(g, d.x + q * h, y + 3, 8, '#5d3d3a'); circ(g, d.x + q * h, y, 7, '#c99862'); circ(g, d.x + q * h, y, 3.4, '#93664a'); } },
  cave(g, x0, y0, size) {
    rect(g, x0 - 1, y0 - 1, size + 2, size + 2, '#15122a'); const all = (dy, w, c) => { g.fillStyle = g.strokeStyle = c; for (const p of this.rooms) { g.save(); g.translate(0, dy); g.fill(p); if (w) { g.lineWidth = w; g.stroke(p); } g.restore(); } g.lineCap = 'round'; for (const h of CAVE.halls) { g.lineWidth = h[4] * 2 + w; g.beginPath(); g.moveTo(h[0], h[1] + dy); g.lineTo(h[2], h[3] + dy); g.stroke(); } };
    all(-34, 34, '#2b2648'); all(-34, 6, '#4a4372'); all(-20, 6, '#5a5287'); all(-7, 6, '#48416f'); all(0, 6, '#38325b'); all(0, 0, '#6a6390');
    for (let cy = Math.floor(y0 / 26) - 1; cy <= (y0 + size) / 26 + 1; cy++) for (let cx = Math.floor(x0 / 26) - 1; cx <= (x0 + size) / 26 + 1; cx++) { const r = rng(cx * 733 + cy * 9311), x = (cx + r()) * 26, y = (cy + r()) * 26; if (terrAt(x, y) !== T.CAVE || terrAt(x, y - 24) !== T.CAVE) continue; const k = r(); if (k < .4) blob(g, x, y, r.r(8, 20), r.r(5, 11), r, r.chance(.5) ? 'rgba(130,122,170,.45)' : 'rgba(70,62,110,.45)'); else if (k < .55) { ell(g, x + 1, y + 1.4, 4, 2.6, 'rgba(20,16,44,.4)'); ell(g, x, y, 4, 2.6, '#9089b4'); } else if (k < .63) { for (let i = 0; i < 4; i++) ell(g, x + r.r(-6, 6), y + r.r(-3, 3), 3, 1.8, '#5f8f78'); } }
  },
  get(cx, cy) {
    const key = cx * 1000 + cy; let c = this.cache.get(key); if (c) { c.t = ++this.tick; return c.c; } return null;
  },
  make(cx, cy) {
    const px = Math.ceil(this.C * RES); let cv; if (this.cache.size > 26) { let old = null, ok = 0; for (const [k, v] of this.cache) if (!old || v.t < old.t) { old = v; ok = k; } this.cache.delete(ok); cv = old.c; } else cv = document.createElement('canvas');
    cv.width = cv.height = px; const g = cv.getContext('2d'); g.scale(px / this.C, px / this.C); this.paint(g, cx * this.C, cy * this.C, this.C, true); this.cache.set(cx * 1000 + cy, { c: cv, t: ++this.tick }); return cv;
  },
  /* rougher, bigger chunks for when the camera zooms right out */
  FC: 800, far: new Map(),
  getFar(cx, cy, make) { const key = cx * 1000 + cy; let c = this.far.get(key); if (c || !make) return c || null; const px = Math.round(this.FC * .6); if (this.far.size > 44) this.far.delete(this.far.keys().next().value); c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'); g.scale(px / this.FC, px / this.FC); this.paint(g, cx * this.FC, cy * this.FC, this.FC, true); this.far.set(key, c); return c; },
  drop(x0, y0, x1, y1) { this.far.clear(); for (const k of [...this.cache.keys()]) { const cx = Math.floor(k / 1000) * this.C, cy = (k % 1000) * this.C; if (cx < x1 && cx + this.C > x0 && cy < y1 && cy + this.C > y0) this.cache.delete(k); } this.mini = null; },
  /* the whole island, small: used for the map and for the big reveal */
  overview() { if (this.mini) return this.mini; const c = document.createElement('canvas'); c.width = c.height = 1000; const g = c.getContext('2d'); g.scale(1000 / 6400, 1000 / 6400); this.paint(g, 0, 0, 6400, false); return this.mini = c; },
};
