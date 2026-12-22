'use strict';
/* world.js: the island. Shapes, regions, what stands where, and what you can walk on.
   Everything is measured in "units": the hero is about 58 units tall. */

const W = 6400, H = 6400;            // the island
const GW = 8000, G = 16;             // the grid also covers the cave, tucked away at x > 6900
const COLS = GW / G, ROWS = H / G;
const T = { LAND: 0, SEA: 1, DEEP: 2, SHALLOW: 3, PATH: 4, BRIDGE: 5, ROCK: 6, CAVE: 7, ICE: 8 };
const terr = new Uint8Array(COLS * ROWS);
const cellOf = (x, y) => (clamp(y / G | 0, 0, ROWS - 1)) * COLS + clamp(x / G | 0, 0, COLS - 1);
const terrAt = (x, y) => terr[cellOf(x, y)];

/* ---------- regions ---------- */
const BIOMES = ['ledge', 'meadow', 'wood', 'snow', 'farm', 'village', 'lake', 'ruins', 'coast', 'marsh', 'cinder', 'orchard'];
const REGION = {
  cave:    { name: 'The Hollow',         sub: 'where you were asleep' },
  ledge:   { name: 'Waking Ledge',       sub: 'mind the edge' },
  meadow:  { name: 'Buttercup Rise',     sub: 'smells of toast' },
  wood:    { name: 'Whisperwood',        sub: 'it is probably the wind' },
  snow:    { name: 'Chillbeard Heights', sub: 'bring a jumper' },
  farm:    { name: 'Goldenrow',          sub: 'home of one very large pumpkin' },
  village: { name: 'Tollbrook',          sub: 'population 14, and a dog' },
  lake:    { name: 'Mirrormere',         sub: 'deeper than it looks' },
  ruins:   { name: 'The Old Gate',       sub: 'closed for a hundred years' },
  coast:   { name: 'Saltwhistle Harbour', sub: 'boats out: 0. boats back: also 0' },
  marsh:   { name: 'Soggybottom',        sub: 'yes, that is its real name' },
  cinder:  { name: 'Cinderwood',         sub: 'warm all year round' },
  orchard: { name: 'Pippin Rows',        sub: 'one a day' },
};
const SITES = [
  ['ledge', 850, 3000, 1.05], ['meadow', 1900, 3000, 1], ['wood', 1450, 1550, 1.15], ['wood', 1900, 1900, .8], ['snow', 2950, 850, 1.1], ['snow', 2450, 1200, .8], ['snow', 3500, 1050, .8],
  ['farm', 4800, 1350, 1.15], ['farm', 5350, 1400, .9], ['village', 3180, 2980, 1.05], ['lake', 4120, 2400, 1.05], ['meadow', 2700, 2150, .75],
  ['ruins', 5450, 2850, 1.15], ['coast', 5000, 4850, 1.2], ['coast', 5400, 4200, .8], ['marsh', 3050, 5150, 1.15], ['cinder', 1400, 4500, 1.15], ['cinder', 1600, 5300, .9],
  ['orchard', 2400, 3900, .95], ['meadow', 3650, 4150, .8], ['meadow', 4650, 3350, .55],
];
const GROUND = {
  ledge:   ['#8fae62', '#a5bf72', '#78985a'], meadow:  ['#8cc152', '#a4d264', '#74ab4a'], wood:   ['#3f7a55', '#4f8c5e', '#33684c'],
  snow:    ['#e4eef6', '#f6fafd', '#cbdcec'], farm:    ['#c3b850', '#d8cb63', '#a9a548'], village:['#97c065', '#aacf76', '#82ad59'],
  lake:    ['#6fb673', '#86c881', '#5ba268'], ruins:   ['#a3b07c', '#b8c18d', '#8b9b6e'], coast:  ['#b9c273', '#ccd08a', '#a0b066'],
  marsh:   ['#6f8f56', '#82a062', '#5b7b4c'], cinder:  ['#b0744a', '#c4875a', '#96603f'], orchard:['#84b84e', '#9bc95f', '#6ea146'],
};
function biomeRaw(x, y) {
  const wx = x + (fbm(x / 420, y / 420, 1) - .5) * 460, wy = y + (fbm(x / 420, y / 420, 2) - .5) * 460;
  let b1 = 0, d1 = 1e9, b2 = 0, d2 = 1e9;
  for (const s of SITES) {
    const d = hyp(wx - s[1], wy - s[2]) / s[3];
    if (d < d1) { if (s[0] !== b1) { b2 = b1; d2 = d1; } b1 = s[0]; d1 = d; } else if (d < d2 && s[0] !== b1) { b2 = s[0]; d2 = d; }
  }
  return [b1, b2 || b1, clamp((d2 - d1) / 170)];
}
const biomeAt = (x, y) => x > 6700 ? 'cave' : biomeRaw(x, y)[0];

/* ---------- shapes ---------- */
const COAST = spline([[2300, 420], [3000, 330], [3700, 400], [4300, 520], [4900, 640], [5450, 900], [5800, 1400], [5900, 2000], [5780, 2500], [6000, 2900], [5900, 3400], [5620, 3800], [5750, 4300], [5650, 4800], [5250, 5230], [4750, 5420], [4250, 5480], [3800, 5720], [3200, 5880], [2600, 5830], [2050, 5930], [1500, 5750], [1050, 5350], [750, 4800], [620, 4200], [480, 3600], [430, 3000], [560, 2400], [500, 1900], [700, 1350], [1100, 900], [1650, 620]], true, 30)
  .map(([x, y]) => [x + (noise(x / 90, y / 90, 5) - .5) * 60, y + (noise(x / 90, y / 90, 6) - .5) * 60]);
const RIVER = spline([[3080, 1250], [3150, 1580], [3290, 1850], [3560, 2060], [3850, 2230], [4150, 2420], [4340, 2760], [4210, 3100], [4180, 3470], [4340, 3880], [4490, 4280], [4430, 4720], [4390, 5080], [4470, 5650]], false, 26);
const RIVER_W = 176;
const wob = (cx, cy, rx, ry, seed, n = 14) => { const r = rng(seed), p = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, k = r.r(.86, 1.12); p.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); } return spline(p, true, 18); };
const LAKES = [ // [outline, terrain]
  { p: wob(4150, 2420, 430, 320, 3, 18), t: T.DEEP }, { p: wob(3060, 1190, 210, 140, 4), t: T.ICE },
  { p: wob(2790, 5420, 230, 150, 5), t: T.SHALLOW }, { p: wob(3560, 5200, 170, 100, 6), t: T.SHALLOW }, { p: wob(2620, 4760, 120, 80, 7), t: T.SHALLOW },
  { p: wob(3420, 4640, 130, 75, 8), t: T.SHALLOW }, { p: wob(3330, 5560, 180, 90, 9), t: T.SHALLOW }, { p: wob(2360, 5480, 120, 85, 10), t: T.SHALLOW },
  { p: wob(1130, 4680, 120, 80, 11), t: T.SHALLOW, hot: 1 }, { p: wob(1720, 5130, 100, 65, 12), t: T.SHALLOW, hot: 1 }, { p: wob(1190, 2010, 110, 70, 13), t: T.SHALLOW },
  { p: wob(3820, 4010, 95, 60, 14), t: T.SHALLOW },
];
const ISLET = wob(4150, 2426, 116, 92, 21, 10);
const PATHS = [
  [[800, 3040], [1050, 3060], [1300, 3040], [1500, 3085], [1750, 2985], [2050, 3055], [2350, 2965], [2650, 3045], [2950, 3000], [3200, 3040]],
  [[3200, 3040], [3500, 3200], [3850, 3440], [4190, 3490], [4550, 3420], [4720, 3270], [5080, 2960], [5450, 2890], [5850, 2900]],
  [[4720, 3270], [4830, 2830], [4790, 2480], [4960, 2200], [4850, 1900], [4760, 1520], [4700, 1300]],
  [[4720, 3270], [4680, 3700], [4800, 4100], [4860, 4450], [4900, 4700], [4950, 5000], [4950, 5330]],
  [[3200, 3040], [3150, 3400], [3060, 3800], [3150, 4180], [3050, 4550], [3090, 4900]],
  [[3150, 3400], [2800, 3660], [2400, 3910], [2050, 4100], [1750, 4340], [1500, 4540]],
  [[1500, 4540], [1800, 4900], [2300, 5040], [2700, 5010], [3090, 4900]],
  [[2050, 3055], [2090, 2700], [2020, 2250], [1800, 1950], [1570, 1700], [1500, 1480]],
  [[1500, 1480], [1850, 1260], [2300, 1130], [2650, 1030], [2950, 910]],
  [[2950, 910], [3400, 800], [3800, 960], [4080, 1200], [4400, 1240], [4700, 1300]],
  [[3200, 3040], [3370, 2900], [3430, 2650], [3380, 2350], [3330, 2090], [3480, 1840], [3520, 1500], [3420, 1100], [3400, 800]],
  [[3090, 4900], [3500, 4930], [3900, 4800], [4430, 4720], [4900, 4700]],
  [[1500, 3085], [1530, 3500], [1450, 3950], [1500, 4540]],
  [[3150, 4180], [3420, 4330], [3620, 4350]],
  [[1500, 1480], [1330, 1370], [1190, 1290]],
  [[4700, 1300], [4930, 1290]], [[5080, 2960], [5180, 2680], [5230, 2540]], [[4900, 4700], [5200, 4660], [5440, 4730]],
  [[3090, 4900], [2950, 5130], [2830, 5260]], [[5450, 2890], [5520, 3200], [5640, 3400]],
].map(p => spline(p, false, 14));
const BRIDGES = [
  { id: 'east', x1: 4060, y1: 3480, x2: 4310, y2: 3480, w: 92, stone: 1 },
  { id: 'south', x1: 4310, y1: 4722, x2: 4560, y2: 4716, w: 84 },
  { id: 'north', x1: 3265, y1: 2050, x2: 3500, y2: 1880, w: 80, broken: 1 },
];
const DOCK = { x: 4950, y1: 5290, y2: 5640, w: 74 };
const PLAZA = { x: 3200, y: 3020, r: 178 };
const FIELDS = [ // [x, y, w, h, crop]
  [4270, 1430, 300, 260, 'wheat'], [4960, 1640, 380, 230, 'wheat'], [5080, 1040, 330, 200, 'wheat'], [4420, 1770, 230, 200, 'sunflower'], [4350, 830, 330, 190, 'cabbage'], [5400, 1330, 220, 240, 'cabbage'], [2700, 3390, 130, 100, 'cabbage'],
];
const COOPX = 2760, COOPY = 3150;

/* The cave you wake up in. */
const CAVE = {
  rooms: [wob(7250, 930, 165, 135, 31, 11), wob(7250, 520, 190, 150, 32, 12), wob(7730, 480, 160, 125, 33, 11), wob(6995, 520, 80, 70, 34, 8), wob(7740, 215, 75, 60, 35, 8)],
  halls: [[7250, 860, 7250, 600, 46], [7380, 520, 7640, 490, 44], [7100, 520, 6995, 520, 36], [7735, 420, 7740, 200, 40]],
  start: [7250, 940], exit: [7740, 196], back: [7740, 262], mouth: [800, 2985], out: [800, 3050],
};

/* ---------- filling the grid ---------- */
function rasterPoly(p, code, only) {
  let y0 = 1e9, y1 = -1e9; for (const q of p) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
  for (let r = Math.max(0, y0 / G | 0); r <= Math.min(ROWS - 1, y1 / G | 0); r++) {
    const y = (r + .5) * G, xs = [];
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y)) xs.push(p[i][0] + (y - p[i][1]) / (p[j][1] - p[i][1]) * (p[j][0] - p[i][0]));
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let c = Math.max(0, Math.ceil(xs[k] / G - .5)); c <= Math.min(COLS - 1, Math.floor(xs[k + 1] / G - .5)); c++) { const i = r * COLS + c; if (!only || only(terr[i])) terr[i] = code; }
  }
}
function rasterLine(p, rad, code, only) {
  for (let k = 0; k < p.length - 1; k++) {
    const [ax, ay] = p[k], [bx, by] = p[k + 1], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1;
    for (let r = Math.max(0, (Math.min(ay, by) - rad) / G | 0); r <= Math.min(ROWS - 1, (Math.max(ay, by) + rad) / G | 0); r++)
      for (let c = Math.max(0, (Math.min(ax, bx) - rad) / G | 0); c <= Math.min(COLS - 1, (Math.max(ax, bx) + rad) / G | 0); c++) {
        const x = (c + .5) * G, y = (r + .5) * G, t = clamp(((x - ax) * dx + (y - ay) * dy) / L);
        if (hyp(x - ax - dx * t, y - ay - dy * t) <= rad) { const i = r * COLS + c; if (!only || only(terr[i])) terr[i] = code; }
      }
  }
}
const seaDist = new Uint8Array(COLS * ROWS); // how many cells from the shoreline (up to 60)
function setBridge(b, on) { rasterLine([[b.x1, b.y1], [b.x2, b.y2]], b.w / 2, on ? T.BRIDGE : T.DEEP, t => on ? true : t === T.BRIDGE); }
(function buildGrid() {
  terr.fill(T.SEA);
  for (let r = 0; r < ROWS; r++) for (let c = 6700 / G | 0; c < COLS; c++) terr[r * COLS + c] = T.ROCK;
  rasterPoly(COAST, T.LAND);
  // distance to the shore, both ways
  let front = []; seaDist.fill(255);
  for (let r = 1; r < ROWS - 1; r++) for (let c = 1; c < (6700 / G | 0) - 1; c++) { const i = r * COLS + c; if ((terr[i] === T.SEA) !== (terr[i + 1] === T.SEA) || (terr[i] === T.SEA) !== (terr[i + COLS] === T.SEA)) { seaDist[i] = 0; front.push(i); } }
  for (let d = 1; d < 60; d++) { const nx = []; for (const i of front) for (const j of [i - 1, i + 1, i - COLS, i + COLS]) if (j >= 0 && j < terr.length && seaDist[j] === 255) { seaDist[j] = d; nx.push(j); } front = nx; }
  for (let i = 0; i < terr.length; i++) if (terr[i] === T.SEA && seaDist[i] < 4) terr[i] = T.SHALLOW;
  for (const l of LAKES) rasterPoly(l.p, l.t, t => t === T.LAND);
  rasterLine(RIVER.slice(6), RIVER_W / 2, T.DEEP, t => t !== T.ICE && t !== T.ROCK);
  rasterPoly(ISLET, T.LAND);
  for (const p of PATHS) rasterLine(p, 40, T.PATH, t => t === T.LAND || t === T.SHALLOW);
  rasterLine([[PLAZA.x, PLAZA.y], [PLAZA.x + 1, PLAZA.y]], PLAZA.r, T.PATH, t => t === T.LAND);
  for (const b of BRIDGES) if (!b.broken) setBridge(b, true);
  rasterLine([[DOCK.x, DOCK.y1], [DOCK.x, DOCK.y2]], DOCK.w / 2, T.BRIDGE);
  for (const p of CAVE.rooms) rasterPoly(p, T.CAVE);
  for (const h of CAVE.halls) rasterLine([[h[0], h[1]], [h[2], h[3]]], h[4], T.CAVE);
})();

/* ---------- things that stand on the island ---------- */
/* r: how wide it is to bump into. box: [halfwidth, depth] for buildings. */
/* the old road under the sea: it only comes up once all three lamps are lit */
const ROAD = [[5880, 2895], [6040, 2905], [6200, 2890], [6400, 2895]];
const raiseRoad = () => rasterLine(ROAD, 44, T.BRIDGE);
const KIND = {
  oak: { r: 13, sway: 1, tall: 118 }, oakD: { r: 14, sway: 1, tall: 128 }, birch: { r: 9, sway: 1, tall: 118 }, pine: { r: 11, sway: 1, tall: 130 }, pineS: { r: 11, sway: 1, tall: 130 },
  maple: { r: 12, sway: 1, tall: 112 }, willow: { r: 14, sway: 1, tall: 122 }, apple: { r: 12, sway: 1, tall: 96, fruit: 1 }, dead: { r: 9, tall: 90 }, coastpine: { r: 9, sway: 1, tall: 112 },
  bigshroom: { r: 13, tall: 96 }, stump: { r: 13 }, log: { r: 0, box: [30, 14] }, boulder: { r: 22 }, boulderB: { r: 34 }, boulderS: { r: 24 }, boulderD: { r: 24 }, crag: { r: 38, tall: 80 }, cragS: { r: 38, tall: 80 }, cragD: { r: 38, tall: 80 },
  bush: { r: 0, brush: 1, sway: 1 }, flowerbush: { r: 0, brush: 1, sway: 1 }, berrybush: { r: 0, brush: 1, sway: 1, pick: 'berry' }, berrybare: { r: 0, brush: 1, sway: 1 }, applebare: { r: 12, sway: 1, tall: 96 }, fern: { r: 0, sway: 1 }, reeds: { r: 0, sway: 2, cut: 1, brush: 1 },
  tall: { r: 0, sway: 2, cut: 1, brush: 1 }, tallD: { r: 0, sway: 2, cut: 1, brush: 1 }, beachgrass: { r: 0, sway: 2, cut: 1, brush: 1 }, wheat: { r: 0, sway: 2, cut: 1, brush: 1, drop: 'wheat' }, sunflower: { r: 0, sway: 1.5, cut: 1 }, cabbage: { r: 0 },
  daisies: { r: 0, sway: 1 }, poppies: { r: 0, sway: 1 }, lavender: { r: 0, sway: 1.5 }, blues: { r: 0, sway: 1 }, frostflower: { r: 0 }, heather: { r: 0, sway: 1 }, lilies: { r: 0, flat: 1 }, cattail: { r: 0, sway: 2 },
  shroom: { r: 0, pick: 'mushroom' }, toadstools: { r: 0 }, stones: { r: 0 }, shells: { r: 0 }, driftwood: { r: 0 }, leafpile: { r: 0, brush: 1 }, mound: { r: 0 }, crystal: { r: 14 }, pepper: { r: 0, pick: 'pepper', sway: 1 },
  pumpkin: { r: 13 }, pumpkinB: { r: 52, tall: 86 }, hay: { r: 22 }, barrel: { r: 12, smash: 1 }, crate: { r: 14, smash: 1 }, pot: { r: 9, smash: 1 }, applecrate: { r: 15 }, flowerpot: { r: 8 }, lamp: { r: 5, tall: 80 }, sign: { r: 5 }, notice: { r: 0, box: [30, 8] },
  fence: { r: 0, box: [24, 6] }, fenceV: { r: 0, box: [4, 44] }, wall: { r: 0, box: [30, 14] }, column: { r: 13, tall: 98 }, columnB: { r: 13 }, arch: { r: 0, tall: 130, boxes: [[-44, 14], [44, 14]] }, menhir: { r: 15, tall: 70 },
  well: { r: 32, tall: 78 }, stall: { r: 0, box: [50, 26], tall: 100 }, bench: { r: 0, box: [26, 12] }, cart: { r: 0, box: [38, 20] }, washing: { r: 0, box: [44, 4], tall: 60 }, beehive: { r: 15 }, scarecrow: { r: 6, tall: 88 }, woodpile: { r: 0, box: [32, 18] },
  house: { r: 0, box: [68, 52], tall: 150 }, chapel: { r: 0, box: [96, 64], tall: 250 }, barn: { r: 0, box: [92, 60], tall: 170 }, cabin: { r: 0, box: [66, 46], tall: 130 }, hut: { r: 0, box: [56, 40], tall: 140 }, mill: { r: 0, box: [56, 48], tall: 210 }, lighthouse: { r: 0, box: [44, 36], tall: 330 },
  tower: { r: 0, box: [40, 30], tall: 210 }, tent: { r: 30, tall: 74 }, palisade: { r: 14, tall: 64 }, bigpot: { r: 20 }, rowboat: { r: 0, box: [36, 16] }, net: { r: 0 }, lobster: { r: 14, smash: 1 }, gate: { r: 0, tall: 300, boxes: [[-150, 40], [150, 40]] }, cavemouth: { r: 0, tall: 130, boxes: [[-62, 40], [62, 40]] },
  snowman: { r: 14, smash: 1 }, kiln: { r: 44, tall: 90 }, logs: { r: 0, box: [30, 18] }, bigfish: { r: 0 }, easel: { r: 8 }, painting: { r: 0, flat: 1 }, bed: { r: 0, flat: 1 }, drip: { r: 14 }, cavegem: { r: 10 }, anchor: { r: 12 }, statue: { r: 20, tall: 96 }, goosenest: { r: 0, flat: 1 }, tentS: { r: 24 },
};
const P = [];                       // every prop on the island
const PCELL = 160, pgrid = new Map();
const pkey = (x, y) => (x / PCELL | 0) * 4096 + (y / PCELL | 0);
function put(k, x, y, o) {
  const p = Object.assign({ k, x, y, v: 0, s: 1, r: KIND[k] ? KIND[k].r : 0 }, o);
  if (p.r) p.r *= p.s;
  P.push(p); const key = pkey(x, y); let a = pgrid.get(key); if (!a) pgrid.set(key, a = []); a.push(p);
  return p;
}
function* propsIn(x0, y0, x1, y1) {
  for (let cx = Math.max(0, x0 / PCELL | 0); cx <= (x1 / PCELL | 0); cx++) for (let cy = Math.max(0, y0 / PCELL | 0); cy <= (y1 / PCELL | 0); cy++) { const a = pgrid.get(cx * 4096 + cy); if (a) yield* a; }
}
function removeProp(p) { p.gone = 1; const a = pgrid.get(pkey(p.x, p.y)), i = a ? a.indexOf(p) : -1; if (i >= 0) a.splice(i, 1); }
const footprint = p => { const m = KIND[p.k] || {}; return m.box ? hyp(m.box[0], m.box[1]) * .8 : m.boxes ? 60 : Math.max(p.r, 14); };

const PLACE = {
  nan: [1440, 2985], marta: [3040, 3141], ziggy: [3370, 3121], ambrose: [3130, 2770], hob: [3600, 2690], percival: [3300, 2905], mayor: [3110, 2950], juno: [2990, 3180], tam: [2870, 2935], finn: [2850, 3490], tom: [2760, 2905], wren: [4850, 1330], dot: [4600, 1735], barnaby: [4740, 1765],
  grizzelda: [2790, 905], ollie: [3240, 945], fernsby: [1650, 1560], tilly: [1010, 1760], ash: [1385, 4540], cole: [1600, 4590], mudge: [3245, 5090], ribbert: [3400, 4850], goose: [2760, 5400], odalys: [4900, 5330], wick: [5470, 4770], kipper: [4975, 5470], sandy: [4600, 5290], bram: [5680, 2990], stranger: [5680, 3480],
  chief: [3625, 4400], isolde: [3640, 2560], pippin: [2330, 3800], pell: [2350, 2965], oona: [5060, 4617], bea: [2160, 3850],
};
/* The lamps for the Old Gate, and other things you can set light to. */
const LAMPS = [
  { id: 'lampW', x: 1150, y: 1255, big: 1 }, { id: 'lampL', x: 4150, y: 2415, big: 1 }, { id: 'lampR', x: 5250, y: 2470, big: 1 },
  { id: 'light', x: 5405, y: 4755, big: 1 }, { id: 'cavebrz', x: 7830, y: 455 },
  { id: 'brz1', x: 1240, y: 4330 }, { id: 'brz2', x: 1720, y: 4215 }, { id: 'brz3', x: 1330, y: 4860 },
];
const FIRES = [ // always burning; you can cook, rest and light a stick here
  { x: 7250, y: 510, cave: 1 }, { x: 1500, y: 2975 }, { x: 2850, y: 950, name: 'snow' }, { x: 3170, y: 5130 }, { x: 1500, y: 4470 }, { x: 5010, y: 4850 }, { x: 5560, y: 3060 }, { x: 3390, y: 3215 }, { x: 4590, y: 1330 }, { x: 1480, y: 1590 }, { x: 3745, y: 4350, camp: 1 },
];
const MIST = [{ id: 'mistR', x: 5250, y: 2470, r: 150 }, { id: 'mistM', x: 2360, y: 5480, r: 120 }, { id: 'mistC', x: 5480, y: 2250, r: 105 }];
/* Pipkins: shy little seed-people. h is how each one is hiding. */
const PIPS = [
  { id: 'p1', x: 1120, y: 2870, h: 'rock' }, { id: 'p2', x: 1880, y: 2790, h: 'leaf' }, { id: 'p3', x: 1930, y: 3260, h: 'flower', hops: [[2000, 3330], [1910, 3400], [2050, 3440]] },
  { id: 'p4', x: 1330, y: 1780, h: 'leaf' }, { id: 'p5', x: 1700, y: 1330, h: 'rock' }, { id: 'p6', x: 2480, y: 860, h: 'rock' }, { id: 'p7', x: 3700, y: 760, h: 'wheel' }, { id: 'p8', x: 4076, y: 2412, h: 'rock' },
  { id: 'p9', x: 3330, y: 2770, h: 'leaf' }, { id: 'p10', x: 5230, y: 1380, h: 'wheel' }, { id: 'p11', x: 4560, y: 1080, h: 'flower', hops: [[4640, 1000], [4720, 1080], [4660, 1160]] }, { id: 'p12', x: 5480, y: 2250, h: 'rock' },
  { id: 'p13', x: 5560, y: 4470, h: 'wheel' }, { id: 'p14', x: 4560, y: 5080, h: 'rock' }, { id: 'p15', x: 3560, y: 5200, h: 'flower', hops: [[3480, 5170], [3640, 5240], [3560, 5130]] }, { id: 'p16', x: 2360, y: 5480, h: 'rock' },
  { id: 'p17', x: 1130, y: 4390, h: 'leaf' }, { id: 'p18', x: 1700, y: 5380, h: 'rock' }, { id: 'p19', x: 2580, y: 3750, h: 'leaf' }, { id: 'p20', x: 5380, y: 3560, h: 'leaf' },
];
const CHESTS = [
  { id: 'c1', x: 6985, y: 500, give: { apple: 2, coins: 10 } }, { id: 'c2', x: 4205, y: 2385, give: { coins: 40, pepper: 1 } }, { id: 'c3', x: 1000, y: 1330, give: { coins: 25, honey: 1 } }, { id: 'c4', x: 2600, y: 700, give: { coins: 20, pepper: 2 } },
  { id: 'c5', x: 5530, y: 2484, lock: 'pz1', give: { coins: 60, honey: 1 } }, { id: 'c6', x: 5600, y: 1700, lock: 'suns', give: { coins: 50, wheat: 3 } }, { id: 'c7', x: 3150, y: 5700, give: { coins: 35, honey: 1 } }, { id: 'c8', x: 1100, y: 5080, give: { coins: 25, pepper: 1 } }, { id: 'c9', x: 5250, y: 5080, give: { coins: 25, apple: 3 } }, { id: 'c10', x: 3850, y: 4330, give: { coins: 40, honey: 1 } },
];
const SIGNS = [
  [1590, 3140, 'EAST: Tollbrook.  NORTH: Whisperwood.\nSOUTH: Cinderwood.  WEST: a hole with someone asleep in it.'], [2130, 3120, 'Whisperwood this way.\nIf the trees start chatting, be polite.'],
  [3290, 3370, 'SOUTH: Soggybottom.  WEST: Pippin Rows, Cinderwood.\nWellies advised for one of these.'], [4640, 3330, 'NORTH: Goldenrow.  EAST: The Old Gate.  SOUTH: Saltwhistle.\nAll of them are uphill. Somehow.'],
  [3480, 2190, 'BRIDGE OUT.\nSorry. It got bored and left.\n(signed) H. Plank, carpenter'], [2370, 1200, 'CHILLBEARD HEIGHTS\nIf your nose goes blue, that is the hill telling you to go home.'],
  [3170, 4260, 'Do NOT follow the side path. There is a Grumble camp and they are VERY grumpy and they have a VERY big drum.'], [2890, 5190, 'BEWARE OF THE GOOSE'], [2830, 5210, 'NO REALLY'], [4870, 5130, 'FERRY TIMES\nMon: no.  Tue: no.  Wed: no.\nThu: ask again.  Fri: no.'],
  [5380, 2810, 'THE OLD GATE\nThree lamps lit, the way unknit.\nOne in the wood, one on the water, one in the white.'], [4640, 1420, 'GOLDENROW\nPlease do not climb, lean on, or fall in love with the pumpkin.'], [2000, 4210, 'Hot springs ahead.\nThey fix sore feet, sad hearts and most bruises.'], [7120, 800, ''],
].filter(s => s[2]).map(([x, y, t]) => ({ x, y, t }));
/* ---------- puzzles: where the pieces stand. How they work is in puzzle.js ---------- */
/* stone blocks you push onto plates. [column, row] on a little grid; x, y is the middle of the top left square. */
const BOARDS = [
  { id: 'pz0', x: 7668, y: 432, c: 46, w: 4, h: 3, blocks: [[2, 1]], plates: [[0, 0]], posts: [] },
  { id: 'pz1', x: 5434, y: 2536, c: 48, w: 5, h: 4, blocks: [[4, 0], [3, 3]], plates: [[1, 0], [1, 3]], posts: [[3, 0], [0, 1], [2, 3]], floor: 1 },
];
/* the lump of ice: hit it and it slides until something stops it */
const POND = { x: 3056, y: 1192, c: 50, rocks: [[3, 0]], spring: [4, -1] };
/* the three old lamps are shut, and each one opens a different way */
const SINGERS = [{ x: 1076, y: 1252, c: '#ff8a7a', g: 'tri' }, { x: 1106, y: 1192, c: '#ffd45e', g: 'dot' }, { x: 1194, y: 1192, c: '#8be08a', g: 'box' }, { x: 1224, y: 1252, c: '#7fd0ff', g: 'moon' }];
const TUNE = [1, 3, 0, 2];
const MIRROR = { xs: [4096, 4132, 4168, 4204], y: 2450, water: 2532, want: [1, 0, 1, 1] };
const WATCHERS = [{ x: 5250, y: 2352, d: 3, want: 0 }, { x: 5342, y: 2472, d: 1, want: 1 }, { x: 5250, y: 2562, d: 0, want: 2 }, { x: 5158, y: 2472, d: 1, want: 3 }]; // d: 0 down, 1 left, 2 up, 3 right
const SUNS = { xs: [5528, 5576, 5624, 5672], y: 1768, start: [1, 1, 1, 0] };
const HIVES = [[2520, 3690], [2170, 3990], [2620, 3860], [4590, 990]];

const RESERVE = []; // circles kept clear of random plants
const VINES = [];
(function furnish() {
  const R = rng(77);
  const near = (x, y, gap) => { for (const p of propsIn(x - 130, y - 130, x + 130, y + 130)) if (hyp(p.x - x, p.y - y) < gap + footprint(p)) return true; return false; };
  const ok = (x, y, gap, codes = [T.LAND]) => { for (let a = 0; a < 8; a++) if (!codes.includes(terrAt(x + Math.cos(a * TAU / 8) * gap, y + Math.sin(a * TAU / 8) * gap))) return false; return codes.includes(terrAt(x, y)); };
  const keep = (x, y, r) => RESERVE.push([x, y, r]);
  const free = (x, y, pad = 0) => !RESERVE.some(c => hyp(c[0] - x, c[1] - y) < c[2] + pad);
  const V = () => R.i(4), fl = () => R.chance(.5) ? 1 : 0;

  /* walls of rock */
  const ridge = (pts, k = 'crag') => { const line = spline(pts, false, 10); let last = null; for (const [x, y] of line) { if (last && hyp(x - last[0], y - last[1]) < 47) continue; last = [x, y]; const s = R.r(.85, 1.2); if (![T.PATH, T.BRIDGE, T.DEEP].includes(terrAt(x, y)) && terrAt(x + 30, y) !== T.PATH && terrAt(x - 30, y) !== T.PATH && terrAt(x, y + 30) !== T.PATH && terrAt(x, y - 30) !== T.PATH) put(k, x + R.r(-6, 6), y + R.r(-8, 8), { v: V(), fl: fl(), s, wall: 1 }); } };
  ridge([[470, 2560], [650, 2600], [900, 2620], [1130, 2720], [1270, 2830], [1300, 2950]]); ridge([[640, 2940], [700, 2880], [800, 2860], [900, 2880], [960, 2930]]);
  ridge([[500, 3560], [850, 3480], [1120, 3390], [1270, 3270], [1305, 3150]]);
  ridge([[560, 2280], [1000, 2260], [1500, 2300], [1920, 2210]]); ridge([[2120, 2200], [2450, 2290], [2800, 2170], [3060, 2010], [3140, 1920]]);
  ridge([[2300, 1650], [2600, 1790], [2900, 1720], [3040, 1660]], 'cragS'); ridge([[1950, 1330], [2080, 1480], [2180, 1620], [2300, 1650]], 'cragS'); ridge([[1950, 1080], [1880, 850], [1800, 640]], 'cragS');
  ridge([[3640, 1980], [3760, 1700], [4020, 1640], [4130, 1430], [4130, 1300]], 'cragS'); ridge([[4080, 1100], [4040, 850], [4120, 560]], 'cragS');
  ridge([[4600, 2150], [4870, 2230]]); ridge([[5040, 2180], [5300, 2110], [5560, 2030], [5860, 2080]]);
  ridge([[4790, 3560], [5050, 3680], [5300, 3640], [5600, 3760]]); ridge([[4400, 3680], [4590, 3640]]);
  ridge([[2180, 4440], [2350, 4560], [2420, 4800], [2360, 4950]], 'cragD'); ridge([[2330, 5130], [2220, 5350], [2180, 5600], [2240, 5850]], 'cragD');
  ridge([[620, 4080], [900, 4030], [1180, 4080], [1390, 4020]], 'cragD'); ridge([[1530, 4040], [1720, 4000], [1900, 3900], [1950, 3700], [1880, 3560]]);

  /* the Hollow (cave) */
  put('bed', 7250, 950); put('drip', 7115, 985, { v: 0 }); put('drip', 7385, 990, { v: 1 }); put('cavegem', 7185, 1030, { v: 0 }); put('cavegem', 7370, 850, { v: 1 });
  put('painting', 7185, 868, { v: 0 }); put('painting', 7120, 440, { v: 1 }); put('painting', 7372, 452, { v: 2 });
  put('pot', 7330, 610); put('pot', 7360, 590, { v: 1 }); put('pot', 7150, 610, { v: 2 }); put('pot', 7820, 560, { v: 1 }); put('pot', 7850, 540); put('drip', 7455, 610, { v: 2 }); put('cavegem', 7405, 625, { v: 2 }); put('cavegem', 7630, 560, { v: 0 }); put('drip', 7590, 540, { v: 1 }); put('cavegem', 7680, 220, { v: 1 });
  VINES.push({ id: 'v1', x: 7250, y: 740, k: 'vine', w: 96 }, { id: 'v2', x: 7480, y: 508, k: 'bramble', w: 70 }, { id: 'v3', x: 7085, y: 522, k: 'bramble', w: 60 });
  VINES.push({ id: 'v4', x: 1235, y: 1300, k: 'bramble', w: 80 }, { id: 'v5', x: 1130, y: 1310, k: 'bramble', w: 80 }, { id: 'v6', x: 4930, y: 1285, k: 'bramble', w: 80 });

  /* Waking Ledge + Nan */
  put('cavemouth', 800, 2985); keep(800, 3040, 80); put('statue', 1120, 3170, { v: 0 }); put('columnB', 960, 3180); put('column', 1230, 2960, { v: 1 });
  put('tent', 1400, 2940, { v: 0 }); put('log', 1560, 2950); put('log', 1505, 3035, { fl: 1 }); put('woodpile', 1340, 2965); put('washing', 1340, 3010); put('apple', 1640, 2920, { v: 0 }); put('apple', 1590, 2860, { v: 1 }); keep(1485, 2985, 120);
  put('barrel', 1385, 3010);

  /* Tollbrook */
  put('well', PLAZA.x, PLAZA.y - 6); put('chapel', 3130, 2745); put('house', 2790, 2865, { v: 0 }); put('house', 2965, 2790, { v: 1 }); put('house', 2715, 3215, { v: 2 }); put('house', 2915, 3330, { v: 3 }); put('house', 3300, 3440, { v: 1 }); put('house', 3585, 3080, { v: 0 }); put('house', 3610, 2870, { v: 2 }); put('house', 3520, 3420, { v: 3 }); put('house', 3560, 2650, { v: 1 });
  put('stall', 3050, 3165, { v: 0 }); put('stall', 3370, 3145, { v: 1 }); put('stall', 3030, 2895, { v: 2 }); put('bench', 3310, 2925); put('bench', 3255, 3185); put('notice', 3190, 2885); put('tower', 2560, 2850); keep(2560, 2880, 60);
  put('cart', 3480, 3000); put('washing', 2830, 3140); put('washing', 3480, 2820); put('statue', 3290, 2790, { v: 2 }); put('woodpile', 3660, 2720); put('logs', 3530, 2720); put('logs', 3690, 2650); put('bigpot', 3390, 3190);
  for (const [x, y] of [[3080, 3055], [3330, 3045], [3200, 2870], [2940, 2955], [3440, 3215], [3140, 3240], [2660, 3000], [3450, 2700]]) put('lamp', x, y);
  for (const [x, y] of [[2860, 2875], [2895, 2870], [3040, 2775], [3225, 2755], [3255, 2760], [2780, 3230], [2985, 3340], [3370, 3450], [3515, 3085], [3655, 3090], [3540, 2885], [3590, 3425]]) put('flowerpot', x, y, { v: V() });
  for (const [x, y] of [[2650, 3225], [3110, 3180], [3425, 3155], [3680, 2885], [3450, 3430], [2965, 2905], [3640, 3080], [2850, 3345]]) put(R.chance(.5) ? 'barrel' : 'crate', x, y, { v: V() });
  for (let i = 0; i < 4; i++) put('fence', COOPX - 70 + i * 48, COOPY - 60); 
  for (let i = 0; i < 3; i++) put('fence', 2690 + i * 48, 3375); for (let i = 0; i < 3; i++) put('fence', 2690 + i * 48, 3500);
  for (const q of [[3050, 2790, 34], [3130, 2780, 60], [3200, 3020, 185], [2790, 2890, 50], [2965, 2810, 50], [2715, 3240, 50], [2915, 3355, 50], [3300, 3465, 50], [3585, 3105, 50], [3610, 2895, 50], [3520, 3445, 50], [3560, 2690, 80]]) keep(...q);

  /* Goldenrow */
  put('mill', 4930, 1240); put('house', 4480, 1190, { v: 3 }); put('barn', 5170, 1560); put('pumpkinB', 4670, 1700); keep(4670, 1720, 110); put('scarecrow', 4420, 1560); put('scarecrow', 5150, 1750, { v: 1 }); put('scarecrow', 5250, 1140);
  for (const [x, y] of [[5010, 1500], [5040, 1530], [5290, 1570], [5320, 1540], [4390, 1220], [4860, 1200], [4600, 1210]]) put('hay', x, y, { v: V() }); put('cart', 4590, 1530, { v: 1 }); put('cart', 5330, 1620, { v: 1 }); put('barrel', 5000, 1250); put('crate', 4850, 1255); put('crate', 4550, 1200);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .3; put('pumpkin', 4670 + Math.cos(a) * 100, 1690 + Math.sin(a) * 78, { v: V(), s: R.r(.7, 1.1) }); }
  for (const [x, y, w, h, c] of FIELDS) {
    keep(x + w / 2, y + h / 2, Math.min(w, h) / 2);
    const st = c === 'wheat' ? [30, 26] : [46, 44];
    for (let yy = y + 20; yy < y + h; yy += st[1]) for (let xx = x + 16; xx < x + w - 6; xx += st[0]) if (terrAt(xx, yy) === T.LAND && !near(xx, yy, 2)) put(c, xx + R.r(-4, 4), yy + R.r(-3, 3), { v: V(), fl: fl(), s: R.r(.9, 1.1), field: 1 });
    if (c !== 'cabbage' || w > 200) for (let xx = x + 24; xx < x + w; xx += 48) { if (ok(xx, y - 8, 8)) put('fence', xx, y - 6); if (ok(xx, y + h + 20, 8) && Math.abs(xx - x - w / 2) > 40) put('fence', xx, y + h + 22); }
  }
  keep(4830, 1330, 60);

  /* Chillbeard */
  put('cabin', 2740, 880); put('woodpile', 2650, 900); put('snowman', 3210, 900, { v: 0 }); put('snowman', 3300, 920, { v: 1 }); put('snowman', 3270, 1000, { v: 2 }); put('snowman', 3170, 1000, { v: 3 }); put('barrel', 2820, 880); keep(2800, 930, 110); keep(3240, 960, 90); put('log', 2905, 965);
  /* Whisperwood */
  for (const [x, y, s] of [[1600, 1500, 1.3], [1730, 1590, 1], [1400, 1450, 1.15], [1560, 1400, .9], [1700, 1480, .8]]) put('bigshroom', x, y, { v: V(), s }); put('log', 1545, 1620); keep(1520, 1580, 100); put('tentS', 1720, 1650); put('crate', 1690, 1530); put('notice', 1420, 1560);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; const x = 1150 + Math.cos(a) * 118, y = 1240 + Math.sin(a) * 92; if (y > 1290 && x > 1060 && x < 1270) continue; put('menhir', x, y, { v: V(), s: R.r(.8, 1.05) }); }
  keep(1150, 1255, 100);
  put('statue', 1010, 1690, { v: 1 }); keep(1010, 1755, 40);

  /* Cinderwood */
  put('kiln', 1410, 4450); put('cabin', 1620, 4470, { v: 1 }); put('woodpile', 1320, 4530); put('logs', 1300, 4470); put('logs', 1690, 4540); keep(1490, 4530, 130); put('barrel', 1560, 4490); put('log', 1430, 4600); keep(1240, 4350, 40); keep(1720, 4235, 40); keep(1330, 4880, 40);
  /* Pippin Rows */
  for (let yy = 3560; yy <= 4060; yy += 100) for (let xx = 2080; xx <= 2680; xx += 100) { const x = xx + (yy / 100 % 2 | 0) * 30 + R.r(-8, 8), y = yy + R.r(-8, 8); if (ok(x, y, 28) && hyp(x - 2330, y - 3800) > 70 && hyp(x - 2160, y - 3850) > 50 && hyp(x - 2580, y - 3750) > 30) put('apple', x, y, { v: V(), fl: fl() }); }
  put('applecrate', 2380, 3780); put('applecrate', 2290, 3770); put('cart', 2270, 3850, { v: 2 }); keep(2330, 3810, 60);
  for (const [x, y] of HIVES) put('beehive', x, y);

  /* Soggybottom */
  put('hut', 3250, 5050); keep(3220, 5100, 90); put('barrel', 3320, 5060); put('flowerpot', 3185, 5055); put('goosenest', 2760, 5420); keep(2760, 5400, 110); put('rowboat', 3560, 5100, { v: 1 }); put('log', 3420, 4810); keep(3400, 4850, 70);
  /* Grumble camp */
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; const x = 3790 + Math.cos(a) * 205, y = 4330 + Math.sin(a) * 160; if (x < 3640 && Math.abs(y - 4360) < 62) continue; if (terrAt(x, y) === T.LAND) put('palisade', x, y, { v: V() }); }
  put('tent', 3730, 4250, { v: 1 }); put('tent', 3850, 4240, { v: 2 }); put('tent', 3900, 4390, { v: 1 }); put('barrel', 3790, 4240); put('crate', 3920, 4300); put('bigpot', 3790, 4430); keep(3790, 4330, 215); put('bench', 3700, 4400);

  /* Saltwhistle */
  put('lighthouse', 5480, 4700); put('house', 4700, 4540, { v: 4 }); put('house', 5080, 4530, { v: 5 }); put('house', 4690, 4870, { v: 5 }); put('house', 5150, 4920, { v: 4 }); put('house', 4740, 5160, { v: 4 }); put('stall', 5060, 4640, { v: 3 }); keep(5060, 4660, 50);
  put('anchor', 5040, 5210); put('rowboat', 4680, 5330, { v: 0 }); put('rowboat', 5180, 5210, { v: 2 }); put('net', 4850, 5230); put('net', 5100, 5080); put('washing', 4800, 4930); put('bench', 5400, 4850); put('cart', 4790, 4620);
  for (const [x, y] of [[4830, 4850], [5000, 5080], [5000, 5110], [4870, 5010], [5060, 5250], [4640, 5180], [5220, 5010], [5140, 4640], [4990, 4640]]) put(R.pick(['lobster', 'barrel', 'crate']), x, y, { v: V() });
  for (const [x, y] of [[4820, 4660], [4860, 4920], [4890, 5230], [5290, 4660], [4760, 4280]]) put('lamp', x, y);
  for (const q of [[4950, 5250, 100], [5440, 4740, 80], [4700, 4570, 50], [5080, 4560, 50], [4690, 4895, 50], [5150, 4945, 50], [4740, 5185, 50], [4600, 5290, 40]]) keep(...q);

  /* The Old Gate */
  put('gate', 5850, 2880); keep(5820, 2930, 120); keep(5680, 3000, 60);
  for (const [x, y, k, v] of [[5520, 2800, 'column', 0], [5620, 2800, 'column', 1], [5520, 2990, 'columnB', 0], [5640, 2860, 'columnB', 1], [5330, 2990, 'column', 1], [5230, 2850, 'columnB', 2], [5140, 3080, 'arch', 0], [5330, 2672, 'arch', 1], [5120, 2480, 'column', 0], [5380, 2470, 'column', 1], [5170, 2350, 'column', 1], [5330, 2350, 'column', 0], [5250, 2268, 'statue', 0], [5700, 3330, 'column', 0], [5560, 3430, 'columnB', 1]]) put(k, x, y, { v });
  for (const [x, y] of [[5080, 2800], [5145, 2800], [5400, 2800], [5290, 3110], [5355, 3110], [5420, 3110], [5090, 2600], [5700, 2540], [5450, 3330], [5385, 3330]]) if (ok(x, y, 20)) put('wall', x, y, { v: V() });
  keep(5250, 2470, 130); put('tentS', 5720, 3070); put('crate', 5640, 3080); put('woodpile', 5610, 3000); keep(5680, 3480, 50); keep(5480, 2250, 60);
  put('easel', 3680, 2570); put('bench', 3600, 2590); keep(3650, 2570, 60); keep(4150, 2420, 70);

  /* room for the puzzles */
  put('boulderS', POND.x + 150, POND.y + 8, { v: 1, s: .85 }); for (const q of [[3056, 1036, 60], [3130, 1036, 60], [3206, 1040, 66], [2870, 1140, 50], [3290, 1142, 60]]) keep(...q);
  keep(5480, 2610, 130); keep(5580, 2610, 130); keep(5530, 2530, 100); keep(5480, 2740, 60); keep(5580, 2740, 60); for (const x of [5520, 5600, 5680]) keep(x, 1840, 58); for (const w of WATCHERS) keep(w.x, w.y, 34); for (const x of SUNS.xs) keep(x, SUNS.y, 44); keep(5600, 1735, 70); for (const w of SINGERS) keep(w.x, w.y, 26);

  /* everybody and everything gets a little elbow room */
  for (const k in PLACE) keep(PLACE[k][0], PLACE[k][1], 34);
  for (const f of FIRES) { keep(f.x, f.y, 46); } for (const l of LAMPS) keep(l.x, l.y, 40); for (const c of CHESTS) keep(c.x, c.y, 36); for (const s of SIGNS) { put('sign', s.x, s.y, { sign: s }); keep(s.x, s.y + 14, 30); }
  for (const p of PIPS) { keep(p.x, p.y, 34); if (p.hops) for (const h of p.hops) keep(h[0], h[1], 24); } for (const v of VINES) keep(v.x, v.y, 60);

  /* the wild stuff: big things first, then small things in the gaps */
  const BIG = {
    ledge: ['boulder', 'boulderB', 'pine', 'pine', 'birch', 'stump', 'bush', 'boulder'], meadow: ['oak', 'oak', 'birch', 'bush', 'flowerbush', 'berrybush', 'boulder', 'flowerbush', 'oak', 'log'],
    wood: ['oakD', 'oakD', 'oakD', 'pine', 'pine', 'bigshroom', 'log', 'stump', 'oakD', 'bush'], snow: ['pineS', 'pineS', 'pineS', 'boulderS', 'crystal', 'pineS', 'boulderS', 'mound'],
    farm: ['hay', 'oak', 'apple', 'flowerbush', 'pumpkin', 'bush', 'hay', 'birch', 'sunflower'], village: ['oak', 'flowerbush', 'bush', 'flowerbush', 'birch', 'apple', 'bush'], lake: ['willow', 'birch', 'bush', 'willow', 'flowerbush', 'boulder', 'berrybush'],
    ruins: ['pine', 'columnB', 'boulder', 'menhir', 'pine', 'birch', 'bush', 'wall', 'boulderB'], coast: ['coastpine', 'coastpine', 'boulder', 'bush', 'flowerbush', 'boulderB', 'lobster', 'coastpine'],
    marsh: ['willow', 'dead', 'willow', 'log', 'bush', 'stump', 'willow', 'bigshroom'], cinder: ['maple', 'maple', 'maple', 'boulderD', 'stump', 'maple', 'log', 'maple'], orchard: ['apple', 'oak', 'flowerbush', 'berrybush', 'bush', 'apple'],
  };
  const SMALL = {
    ledge: ['heather', 'tall', 'stones', 'heather', 'daisies', 'fern'], meadow: ['tall', 'daisies', 'poppies', 'tall', 'lavender', 'blues', 'daisies', 'shroom'], wood: ['fern', 'fern', 'tallD', 'shroom', 'toadstools', 'fern', 'tallD', 'blues'],
    snow: ['mound', 'frostflower', 'stones', 'mound', 'frostflower', 'mound', 'pepper'], farm: ['wheat', 'poppies', 'tall', 'sunflower', 'daisies', 'wheat', 'tall'], village: ['daisies', 'tall', 'poppies', 'blues', 'tall', 'lavender'], lake: ['tall', 'blues', 'fern', 'daisies', 'blues', 'tall'],
    ruins: ['tall', 'stones', 'daisies', 'heather', 'fern', 'tall', 'stones'], coast: ['beachgrass', 'heather', 'beachgrass', 'shells', 'poppies', 'stones'], marsh: ['reeds', 'tallD', 'fern', 'shroom', 'reeds', 'toadstools', 'cattail'],
    cinder: ['leafpile', 'fern', 'toadstools', 'leafpile', 'pepper', 'stones', 'tallD', 'leafpile'], orchard: ['daisies', 'tall', 'poppies', 'daisies', 'tall', 'lavender'],
  };
  const dense = { wood: 82, cinder: 88, ruins: 104, farm: 112, village: 104, coast: 104, marsh: 96 };
  const Q = rng(2024);
  for (let y = 300; y < 6100; y += 41) for (let x = 340; x < 6100; x += 41) {
    const px = x + Q.r(-20, 20), py = y + Q.r(-20, 20), roll = Q(), pick = Q(), v = Q.i(4), f = Q.i(2), s = Q.r(.85, 1.18), c = terrAt(px, py);
    if (c === T.SHALLOW && seaDist[cellOf(px, py)] > 6) { if (roll < .22 && free(px, py)) put(pick < .5 ? 'lilies' : pick < .8 ? 'cattail' : 'reeds', px, py, { v, fl: f, s }); continue; }
    if (c !== T.LAND) continue;
    const b = biomeRaw(px, py)[0], sd = seaDist[cellOf(px, py)], cell = dense[b] || 98;
    if (sd < 7) { if (roll < .34 && ok(px, py, 14) && free(px, py) && !near(px, py, 8)) put(pick < .3 ? 'shells' : pick < .5 ? 'stones' : pick < .7 ? 'beachgrass' : pick < .8 ? 'driftwood' : pick < .93 ? 'boulder' : 'coastpine', px, py, { v, fl: f, s }); continue; }
    if (roll < (41 * 41) / (cell * cell) * 1.55) { const k = BIG[b][pick * BIG[b].length | 0], gap = KIND[k].tall ? 30 : 22; if (ok(px, py, gap) && free(px, py, 14) && !near(px, py, gap)) { put(k, px, py, { v, fl: f, s: s * (k === 'bigshroom' ? .8 : 1) }); continue; } }
  }
  for (let y = 300; y < 6100; y += 37) for (let x = 340; x < 6100; x += 37) {
    const px = x + Q.r(-18, 18), py = y + Q.r(-18, 18), roll = Q(), pick = Q(), v = Q.i(4), f = Q.i(2), s = Q.r(.8, 1.15);
    if (terrAt(px, py) !== T.LAND || seaDist[cellOf(px, py)] < 7) continue;
    const b = biomeRaw(px, py)[0], clump = noise(px / 130, py / 130, 40);
    if (roll > .52 + clump * .4 || !ok(px, py, 10) || !free(px, py) || near(px, py, 4)) continue;
    const list = SMALL[b]; put(list[(noise(px / 170, py / 170, 41) * .75 + pick * .25) * list.length * .999 | 0], px, py, { v, fl: f, s });
  }
})();
/* Solid boxes for buildings and walls: [x0, y0, x1, y1] */
function boxesOf(p) {
  const m = KIND[p.k]; if (!m) return null;
  if (m.box) return [[p.x - m.box[0] * p.s, p.y - m.box[1], p.x + m.box[0] * p.s, p.y]];
  if (m.boxes) return m.boxes.map(b => [p.x + b[0] - b[1], p.y - 34, p.x + b[0] + b[1], p.y]);
  return null;
}
