'use strict';
/* game.js: the rules. Moving, hitting, burning, freezing, blowing, swimming, and everything that wanders about. */

const $ = id => document.getElementById(id);
const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fresh = () => ({
  v: 1, name: '', x: CAVE.start[0], y: CAVE.start[1], hp: 6, max: 6, sta: 100, coins: 0, inv: {}, tools: [], tool: 0, f: {}, done: {}, seen: {}, met: {},
  tale: [], rum: {}, pips: 0, track: '', time: .33, kind: 0, cheek: 0, bold: 0, fire: null, play: 0, warm: 0,
});
let S = fresh();
const hero = { x: S.x, y: S.y, vx: 0, vy: 0, kx: 0, ky: 0, dir: 0, ang: Math.PI / 2, ph: 0, walk: 0, swing: null, hit: 0, swim: false, lit: 0, inv: 0, tired: false, rest: 0, cool: 0, land: [S.x, S.y], landT: 0, cold: 0, stepT: 0 };
const cam = { x: S.x, y: S.y, z: 1, shake: 0, to: null };
let clock = 0, mode = 'title', busy = 0; // mode: title, play. busy > 0 while talking or in a menu.

/* ---------- things you can carry ---------- */
const ITEM = {
  apple: { n: 'Apple', heal: 1, food: 1 }, berry: { n: 'Blueberries', heal: 1, food: 1 }, mushroom: { n: 'Mushroom', heal: 1, food: 1 }, pepper: { n: 'Hot pepper', heal: 0, food: 1, warm: 30, eat: 'Your ears are on fire. In a good way.' }, honey: { n: 'Honey', heal: 3, food: 1, puff: 1 }, wheat: { n: 'Wheat', heal: 0, food: 1, eat: 'You chew some wheat. It is wheat.' }, pumpkin: { n: 'Pumpkin', heal: 2, food: 1 },
  roast: { n: 'Campfire roast', heal: 4 }, stew: { n: 'Hearty stew', heal: 8, puff: 1 }, spicy: { n: 'Pepper soup', heal: 3, warm: 150, eat: 'Warm all the way down to your socks.' }, cake: { n: 'Honey cake', heal: 8, puff: 1 }, mush: { n: 'Suspicious mush', heal: 1, eat: 'It moved. You ate it anyway.' },
  scarf: { n: 'Woolly scarf', key: 1, d: 'Keeps the cold out for good.' }, sail: { n: 'Sailcloth', key: 1, d: 'Strong enough for a ferry.' }, egg: { n: 'Speckled egg', key: 1, d: 'Warm. Heavy. Somebody misses it.' }, kite: { n: 'Red kite', key: 1, d: 'It has "JUNO" on it in crayon.' }, letter: { n: 'Letter', key: 1, d: 'For Wick, at the lighthouse.' },
};
const TOOL = { ember: { n: 'Ember lantern', d: 'Throws fire. Lights lamps, burns brambles, melts ice.' }, frost: { n: 'Frost chime', d: 'Freezes water so you can walk on it. Also Grumbles.' }, gust: { n: 'Gust fan', d: 'One flap, one gale. Mist hates it.' } };
const fires = () => S.f.friend ? FIRES : FIRES.filter(f => !f.camp); // the Grumbles don't have a fire until you help them
const has = (k, n = 1) => (S.inv[k] || 0) >= n;
function give(k, n = 1, quiet) { S.inv[k] = (S.inv[k] || 0) + n; if (!quiet) { const c = ITEM[k].key ? card(k) : card('food', k); if (!c) note(k, ITEM[k].n + (S.inv[k] > 1 ? ' ×' + S.inv[k] : '')); Snd.play('pick'); } }
function take(k, n = 1) { S.inv[k] = Math.max(0, (S.inv[k] || 0) - n); if (!S.inv[k]) delete S.inv[k]; }
function pay(n) { S.coins = Math.max(0, S.coins + n); if (n > 0) { if (!card('coins')) note('coins', n + (n === 1 ? ' coin' : ' coins')); Snd.play('button'); } }
function gainTool(k) { if (S.tools.includes(k)) return; S.tools.push(k); S.tool = S.tools.length - 1; card(k); if (S.tools.length === 2) card('swap', S.tools[0]); Snd.play('big'); refreshPads(); }

/* ---------- solid things ---------- */
const SC = 100, sgrid = new Map();
(function buildSolids() {
  const add = (x0, y0, x1, y1, o) => { for (let cx = (x0 - 24) / SC | 0; cx <= (x1 + 24) / SC; cx++) for (let cy = (y0 - 24) / SC | 0; cy <= (y1 + 24) / SC; cy++) { const k = cx * 1000 + cy; let a = sgrid.get(k); if (!a) sgrid.set(k, a = []); a.push(o); } };
  for (const p of P) { if (p.r) add(p.x - p.r, p.y - p.r, p.x + p.r, p.y + p.r, { p, c: 1 }); const b = boxesOf(p); if (b) for (const q of b) add(q[0], q[1], q[2], q[3], { p, b: q }); }
})();
const outCircle = (e, r, x, y, R) => { const dx = e.x - x, dy = e.y - y, d = hyp(dx, dy), m = r + R; if (d < m) { if (d < .01) { e.y += m; return true; } e.x += dx / d * (m - d); e.y += dy / d * (m - d); return true; } return false; };
const outBox = (e, r, x0, y0, x1, y1) => { const nx = clamp(e.x, x0, x1), ny = clamp(e.y, y0, y1), dx = e.x - nx, dy = e.y - ny; if (dx || dy) { const d = hyp(dx, dy); if (d < r) { e.x = nx + dx / d * r; e.y = ny + dy / d * r; return true; } return false; } const l = e.x - x0, rr = x1 - e.x, u = e.y - y0, dn = y1 - e.y, m = Math.min(l, rr, u, dn); if (m === l) e.x = x0 - r; else if (m === rr) e.x = x1 + r; else if (m === u) e.y = y0 - r; else e.y = y1 + r; return true; };
const door = { x: 7736, y: 352 }, block = { x: 3060, y: 1195 }, cage = { x: 1465, y: 4640 };
function pushOut(e, r) {
  let hit = false; const a = sgrid.get((e.x / SC | 0) * 1000 + (e.y / SC | 0));
  if (a) for (const o of a) { if (o.p.gone) continue; if (o.c) hit = outCircle(e, r, o.p.x, o.p.y, o.p.r) || hit; else hit = outBox(e, r, ...o.b) || hit; }
  for (const v of VINES) if (!S.done[v.id] && Math.abs(v.x - e.x) < 90 && Math.abs(v.y - e.y) < 80) hit = outBox(e, r, v.x - v.w / 2, v.y - 30, v.x + v.w / 2, v.y) || hit;
  for (const l of LAMPS) hit = outCircle(e, r, l.x, l.y - 2, l.big ? 19 : 11) || hit;
  for (const f of FIRES) hit = outCircle(e, r, f.x, f.y, 14) || hit;
  for (const c of CHESTS) hit = outBox(e, r, c.x - 19, c.y - 16, c.x + 19, c.y) || hit;
  if (!S.done.cavebrz) hit = outBox(e, r, door.x - 50, door.y - 26, door.x + 50, door.y) || hit;
  if (!S.done.ice) hit = outCircle(e, r, block.x, block.y - 4, 26) || hit;
  hit = outCircle(e, r, cage.x, cage.y - 4, 20) || hit;
  for (const m of MIST) if (!S.done[m.id] && e === hero && outCircle(e, r, m.x, m.y, m.r)) { hit = true; hint('mist', S.tools.includes('gust') ? 'My Gust fan could shift this mist!' : 'I can\'t get through this mist. I need a big wind.'); if (Math.random() < .06) burst(e.x, e.y - 20, 3, 'mist'); }
  return hit;
}
const ice = [];
const iceAt = (x, y) => ice.some(q => hyp(q.x - x, (q.y - y) * 1.15) < q.r);
const wet = (x, y) => { const t = terrAt(x, y); return (t === T.DEEP || t === T.SEA) && !iceAt(x, y); };
function step(e, dx, dy, r, swims) {
  for (const [ax, ay] of [[dx, 0], [0, dy]]) {
    const nx = e.x + ax, ny = e.y + ay, t = terrAt(nx + Math.sign(ax) * r * .5, ny + Math.sign(ay) * r * .5);
    if (t === T.ROCK || (!swims && wet(nx, ny))) continue; e.x = nx; e.y = ny;
  }
  const hit = pushOut(e, r); if (hit) pushOut(e, r); return hit;
}

/* ---------- people and creatures ---------- */
const npcs = [], foes = [], crits = [], drops = [], shots = [], parts = [], barks = [];
const WANDER = { juno: 90, tam: 24, sandy: 60, mayor: 40, ollie: 40, cole: 50, bea: 50, kipper: 0, barnaby: 0, finn: 26, fernsby: 34, isolde: 0 };
const ROUTE = [...PATHS[0].slice(16), ...PATHS[1].slice(0), ...PATHS[3].slice(4)];
let bigGoose;
function populate() {
  npcs.length = foes.length = crits.length = drops.length = 0;
  for (const id in PLACE) { if (id === 'goose') { bigGoose = { id, x: PLACE[id][0], y: PLACE[id][1], face: 1 }; continue; } npcs.push({ id, x: PLACE[id][0], y: PLACE[id][1], hx: PLACE[id][0], hy: PLACE[id][1], dir: 0, ph: 0, walk: 0, t: Math.random() * 4, w: WANDER[id] || 0, gx: null }); }
  npcs.push({ id: 'frogA', x: 3355, y: 4835, hx: 3355, hy: 4835, dir: 0, ph: 0, walk: 0, t: 1, w: 0, mute: 1 }, { id: 'frogB', x: 3445, y: 4870, hx: 3445, hy: 4870, dir: 0, ph: 0, walk: 0, t: 2, w: 0, mute: 1 });
  const F = (x, y, o) => foes.push(Object.assign({ x, y, hx: x, hy: y, hp: 3, st: 'idle', t: Math.random() * 3, face: 1, kx: 0, ky: 0, cool: 0 }, o));
  for (const [x, y] of [[3740, 4310], [3850, 4300], [3830, 4390], [3880, 4340], [3740, 4390]]) F(x, y, { camp: 1 });
  F(3795, 4365, { camp: 1, size: .62, smidge: 1, hp: 1 });
  for (const [x, y] of [[1330, 1950], [1750, 1850], [1080, 1500]]) F(x, y, { c: '#5f7f8a' }); for (const [x, y] of [[5150, 2620], [5380, 2560], [5500, 3250], [5180, 2330]]) F(x, y, { c: '#8a7a9a' });
  for (const [x, y] of [[3600, 1300], [2500, 1050], [3000, 640]]) F(x, y, { c: '#8fa8d0' }); for (const [x, y] of [[1050, 4380], [1820, 5150], [1500, 5450]]) F(x, y, { c: '#a85f55' }); for (const [x, y] of [[2560, 5150], [3650, 5400]]) F(x, y, { c: '#7f8a5a' });
  const C = (k, x, y, n, sp, o) => { for (let i = 0; i < n; i++) { const a = i * 2.4, d = sp * Math.sqrt((i + .5) / n), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; if (k !== 'duck' && terrAt(X, Y) !== T.LAND && terrAt(X, Y) !== T.PATH && terrAt(X, Y) !== T.SHALLOW) continue; crits.push(Object.assign({ k, x: X, y: Y, hx: X, hy: Y, t: Math.random() * 5, face: i % 2 ? 1 : -1, c: null, gx: null }, o)); } };
  C('chicken', COOPX, COOPY - 10, 6, 90); C('chicken', 4620, 1130, 4, 60); C('sheep', 2150, 2900, 5, 170); C('sheep', 1800, 3180, 3, 90); C('cow', 5250, 1450, 3, 120); C('cow', 4400, 1330, 2, 60);
  C('cat', 3010, 3215, 1, 1); C('cat', 5090, 4720, 1, 1); C('dog', 2905, 2965, 1, 1, { id: 'biscuit' });
  for (const [x, y] of [[1750, 2780], [2400, 2600], [2600, 3450], [3700, 4000], [2300, 2450], [1600, 3300], [1200, 3100], [4560, 3080]]) C('rabbit', x, y, 2, 60); C('rabbit', 3350, 1250, 3, 160, { c: '#f3f6fb' }); C('rabbit', 2600, 900, 2, 120, { c: '#f3f6fb' });
  C('frog', 2790, 5260, 5, 160); C('frog', 3420, 4740, 4, 100); C('frog', 2620, 4860, 3, 80); C('crab', 4650, 5310, 5, 90); C('crab', 5230, 5170, 4, 80); C('crab', 3300, 5800, 4, 140); C('crab', 520, 3000, 4, 100);
  C('duck', 4300, 2300, 4, 90); C('duck', 4000, 2560, 3, 60); C('duck', 3560, 5200, 2, 50); const BC = ['#d8584a', '#417bb8', '#ffcb45', '#7d64ab', '#4fa06a'];
  for (const [x, y] of [[1700, 3050], [2450, 3030], [3200, 3150], [3600, 3300], [4600, 3300], [3130, 3700], [1500, 3700], [1800, 4950], [4850, 2650], [4780, 1650], [4800, 4300], [2060, 2500], [3440, 2500], [5300, 2900], [1080, 3020], [2500, 3850]]) C('bird', x, y, 4, 46, { c: BC[(x + y) % 5 | 0] });
}
const npc = id => npcs.find(n => n.id === id);
const trail = []; // where you've been, so friends can follow

/* ---------- little effects ---------- */
function part(k, x, y, o) { if (parts.length < 190) parts.push(Object.assign({ k, x, y, z: 0, vx: 0, vy: 0, vz: 0, t: 0, life: .7, s: 4, c: '#fff' }, o)); }
function burst(x, y, n, kind, c) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, v = 30 + Math.random() * 90;
    if (kind === 'leaf') part('leaf', x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v * .5, z: 14, vz: 60 + Math.random() * 90, life: .9, s: 4, c: c || ['#7cc05a', '#5c9a50', '#a5dd6d'][i % 3] });
    else if (kind === 'puff') part('puff', x, y, { vx: Math.cos(a) * v * .6, vy: Math.sin(a) * v * .4, vz: 26, life: .6, s: 8 + Math.random() * 7, c: c || '#fff' });
    else if (kind === 'spark') part('spark', x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, z: 10, vz: 40, life: .5, s: 3, c: c || '#ffe08a' });
    else if (kind === 'drop') part('spark', x, y, { vx: Math.cos(a) * v * .6, vy: Math.sin(a) * v * .3, vz: 90, life: .5, s: 2.6, c: c || '#c3efe4' });
    else if (kind === 'bit') part('bit', x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v * .5, z: 10, vz: 80 + Math.random() * 60, life: .8, s: 4, c });
    else if (kind === 'mist') part('puff', x, y, { vx: Math.cos(a) * 30, vy: Math.sin(a) * 20, vz: 10, life: 1.2, s: 18, c: '#eef2ff' });
    else if (kind === 'heart') part('heart', x, y, { vx: (Math.random() - .5) * 40, vz: 50, z: 20, life: 1, s: 6, c: '#ff6f8d' });
  }
}
const ring = (x, y, c, s = 60) => part('ring', x, y, { life: .5, s, c });
function bark(e, text, t = 2.6) { const o = barks.find(b => b.e === e); if (o) { o.text = text; o.t = t; } else barks.push({ e, text, t }); }
const shake = n => { if (!CALM) cam.shake = Math.max(cam.shake, n); };
function drop(k, x, y, n = 1) { const a = Math.random() * TAU; drops.push({ k, n, x, y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 40, z: 12, vz: 130, t: 0 }); }

/* ---------- damage ---------- */
function hurt(n, fx, fy) {
  if (hero.inv > 0 || busy) return; S.hp -= n; hero.inv = 1.1; const a = Math.atan2(hero.y - fy, hero.x - fx); hero.kx = Math.cos(a) * 210; hero.ky = Math.sin(a) * 210; Snd.play('hurt'); shake(6); refreshHud();
  if (S.hp <= 0) faint('You flop over like a dropped scarf.');
}
async function faint(text) {
  busy++; hero.kx = hero.ky = 0; await fade(true, text, 1500); S.hp = S.max; hero.lit = 0; hero.inv = 2; hero.swim = false; const f = S.fire || [CAVE.start[0], CAVE.start[1]]; place(f[0], f[1] + 34); for (const q of foes) { q.st = 'idle'; q.x = q.hx; q.y = q.hy; } refreshHud(); await wait(400); await fade(false); busy--; bark(hero, 'Someone put a blanket on me.', 3);
}
function place(x, y) { hero.x = S.x = x; hero.y = S.y = y; hero.vx = hero.vy = hero.kx = hero.ky = 0; hero.land = [x, y]; cam.x = x; cam.y = y - 20; trail.length = 0; }
const heal = n => { S.hp = Math.min(S.max, S.hp + n); refreshHud(); };

/* ---------- fire, frost, wind ---------- */
function lightLamp(l) {
  if (S.done[l.id]) return; S.done[l.id] = 1; Snd.play('fire'); burst(l.x, l.y - 30, 12, 'spark', '#ffb14d'); ring(l.x, l.y - 30, '#ffe08a', 90);
  const L = STORY.lamp[l.id]; if (L) L(); if (l.id.startsWith('brz')) { const n = LAMPS.filter(q => q.id.startsWith('brz') && S.done[q.id]).length; if (n === 3) { S.done.cage = 1; Snd.play('secret'); burst(cage.x, cage.y - 20, 16, 'spark'); shake(4); } }
}
function ignite(x, y, r) {
  let did = false; for (const v of VINES) if (!S.done[v.id] && !v.burn && Math.abs(v.x - x) < v.w / 2 + r && Math.abs(v.y - 14 - y) < 26 + r) { v.burn = 1.3; Snd.play('fire'); did = true; }
  for (const l of LAMPS) if (!S.done[l.id] && hyp(l.x - x, l.y - 12 - y) < r + 26) { lightLamp(l); did = true; }
  if (!S.done.ice && hyp(block.x - x, block.y - 20 - y) < r + 32) { S.done.ice = 1; Snd.play('frost'); burst(block.x, block.y - 24, 18, 'drop', '#d5f2ff'); did = true; }
  for (const p of [...propsIn(x - r - 20, y - r - 10, x + r + 20, y + r + 30)]) if (hyp(p.x - x, p.y - 8 - y) < r + 12) { if (p.k === 'leafpile' || KIND[p.k].cut) { burst(p.x, p.y - 8, 6, 'spark', '#ff9a4a'); burst(p.x, p.y - 8, 2, 'puff', '#8a8496'); removeProp(p); did = true; } }
  for (const q of PIPS) if (q.h === 'leaf' && !S.done[q.id] && hyp(q.x - x, q.y - y) < r + 26) foundPip(q);
  for (const f of foes) if (!f.out && hyp(f.x - x, f.y - 14 - y) < r + 20) hitFoe(f, 1, x, y);
  return did;
}
function clearMist(m) { S.done[m.id] = 1; Snd.play('gust'); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; part('puff', m.x + Math.cos(a) * m.r * .6, m.y + Math.sin(a) * m.r * .5, { vx: Math.cos(a) * 120, vy: Math.sin(a) * 80, life: 1.6, s: 44, c: '#eef2ff' }); } }
/* turn to face whatever you obviously meant to use the tool on */
function aimHelp(k) {
  const list = k === 'ember' ? [...LAMPS.filter(l => !S.done[l.id]).map(l => [l.x, l.y + 4, 230]), ...VINES.filter(v => !S.done[v.id] && !v.burn).map(v => [v.x, v.y, 230]), ...(S.done.ice ? [] : [[block.x, block.y, 230]])] : k === 'gust' ? MIST.filter(m => !S.done[m.id]).map(m => [m.x, m.y, m.r + 150]) : [];
  let best = null, bs = 1e9; for (const [x, y, r] of list) { const d = hyp(x - hero.x, y - hero.y), a = Math.atan2(y - hero.y, x - hero.x), off = Math.abs(Math.atan2(Math.sin(a - hero.ang), Math.cos(a - hero.ang))); if (d < r && off < 1.7 && d + off * 60 < bs) { bs = d + off * 60; best = a; } }
  if (best != null) hero.ang = best;
}
function useTool() {
  if (busy || mode !== 'play' || !S.tools.length || hero.cool > 0 || hero.swim) return; aimHelp(S.tools[S.tool]); const k = S.tools[S.tool], c = Math.cos(hero.ang), s = Math.sin(hero.ang);
  if (S.sta < 14 || hero.tired) { bark(hero, 'Puff... puff...', 1.2); return; } S.sta -= 14; hero.rest = .5; hero.cool = .5; hero.swing = 0; hero.hit = 9;
  if (k === 'ember') { shots.push({ x: hero.x + c * 18, y: hero.y - 16 + s * 12, vx: c * 330, vy: s * 330, t: .75 }); Snd.play('fire'); }
  if (k === 'frost') {
    Snd.play('frost'); let made = 0; for (let i = 1; i < 7; i++) { const x = hero.x + c * i * 34, y = hero.y + s * i * 34; const t = terrAt(x, y); if (t === T.DEEP || t === T.SEA || t === T.SHALLOW) { ice.push({ x, y, r: 33, t: 16 + i * .3, a: 0 }); made++; } for (let j = 0; j < 2; j++) part('spark', x + (Math.random() - .5) * 40, y - 12 + (Math.random() - .5) * 30, { vx: c * 60, vy: s * 60, life: .6, s: 3, c: '#d5f2ff' }); }
    while (ice.length > 26) ice.shift(); for (const f of foes) if (inCone(f, 200, .55)) { f.frozen = 4; f.st = 'idle'; } if (inCone(bigGoose, 210, .5)) bark(bigGoose, 'HONK?!');
  }
  if (k === 'gust') {
    Snd.play('gust'); for (let i = 0; i < 16; i++) { const a = hero.ang + (Math.random() - .5) * .9, v = 260 + Math.random() * 180; part('wind', hero.x + c * 20, hero.y - 16 + s * 16, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .5, s: 14, c: '#ffffff' }); }
    for (const f of foes) if (inCone(f, 200, .7)) { f.kx = c * 520; f.ky = s * 520; f.st = 'stun'; f.t = .9; } for (const m of MIST) if (!S.done[m.id] && inCone(m, 170 + m.r, .8)) clearMist(m);
    for (const p of [...propsIn(hero.x - 200, hero.y - 200, hero.x + 200, hero.y + 200)]) if (inCone(p, 190, .6)) { p.rust = 1; if (p.k === 'leafpile') { burst(p.x, p.y - 6, 10, 'leaf', '#e8813d'); removeProp(p); if (Math.random() < .35) drop('coins', p.x, p.y, 2); } }
    for (const q of PIPS) if (!S.done[q.id] && (q.h === 'leaf' || q.h === 'wheel') && inCone(q, 200, .7)) { q.spin = 20; foundPip(q); } for (const q of crits) if (inCone(q, 190, .7)) { q.kx = c * 380; q.ky = s * 380; if (q.k === 'chicken') Snd.play('cluck'); }
    if (inCone(bigGoose, 220, .6)) bark(bigGoose, 'Honk. (refreshed)');
  }
}
const inCone = (e, len, wid) => { const dx = e.x - hero.x, dy = e.y - hero.y, d = hyp(dx, dy); if (d > len) return false; if (d < 30) return true; let a = Math.atan2(dy, dx) - hero.ang; a = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(a) < wid; };

/* ---------- the stick ---------- */
function swing() { if (hero.swing != null || !S.f.stick) return; hero.swing = 0; hero.hit = 0; Snd.play('swing'); }
function hitArc() {
  const c = Math.cos(hero.ang), s = Math.sin(hero.ang), hx = hero.x + c * 26, hy = hero.y - 6 + s * 24, R = 34; let hitSomething = false;
  for (const f of fires()) if (hyp(f.x - hero.x, f.y - hero.y) < 74) { if (!hero.lit) { Snd.play('fire'); burst(hx, hy, 6, 'spark', '#ffb14d'); } hero.lit = 50; } for (const l of LAMPS) if (S.done[l.id] && hyp(l.x - hx, l.y - 10 - hy) < 40) hero.lit = 50;
  if (hero.lit > 0) ignite(hx, hy, 16); else { for (const l of LAMPS) if (!S.done[l.id] && hyp(l.x - hx, l.y - 10 - hy) < 44) hint('lamp', S.tools.includes('ember') ? 'My Ember lantern could light this.' : 'It needs lighting. I need a burning stick.'); if (!S.done.ice && hyp(block.x - hx, block.y - 12 - hy) < 50) hint('ice', 'Frozen solid. Fire would melt it.'); if (!S.done.cage && hyp(cage.x - hx, cage.y - 10 - hy) < 44) hint('cage', 'Locked. I bet those three stone bowls open it.'); }
  for (const v of VINES) if (!S.done[v.id] && Math.abs(v.x - hx) < v.w / 2 + 24 && Math.abs(v.y - 14 - hy) < 44) { hitSomething = true; if (v.k === 'vine') { v.hp = (v.hp || 3) - 1; v.shake = 1; Snd.play('cut'); burst(hx, hy - 10, 8, 'leaf'); if (v.hp <= 0) { S.done[v.id] = 1; burst(v.x, v.y - 20, 22, 'leaf'); Snd.play('secret'); } } else if (!v.burn) { hint('bramble', S.tools.includes('ember') ? 'Too thorny to whack. My Ember lantern would burn it!' : 'Too thorny to whack. Fire would burn it, though.'); v.shake = 1; Snd.play('thud'); burst(hx, hy - 6, 4, 'bit', '#9c5c74'); } }
  for (const p of [...propsIn(hx - 70, hy - 60, hx + 70, hy + 70)]) {
    const m = KIND[p.k], d = hyp(p.x - hx, p.y - 6 - hy); if (d > R + Math.max(p.r, 8)) continue;
    if (m.cut) { burst(p.x, p.y - 10, 5, 'leaf', p.k === 'wheat' ? '#ffdc76' : null); Snd.play('cut'); if (m.drop) drop(m.drop, p.x, p.y); else if (Math.random() < .07) drop('coins', p.x, p.y, 1); else if (Math.random() < .015) drop('apple', p.x, p.y); removeProp(p); }
    else if (m.smash) { const col = p.k === 'snowman' ? '#fff' : p.k === 'pot' ? '#dd8156' : '#b3794a'; burst(p.x, p.y - 14, 12, 'bit', col); Snd.play('smash'); shake(3); removeProp(p); if (p.k === 'snowman') { S.f.snowman = (S.f.snowman || 0) + 1; const o = npc('ollie'); if (o) bark(o, 'HEY! That was Gregory!', 3); } else { const r = Math.random(); if (r < .6) drop('coins', p.x, p.y, 1 + (Math.random() * 4 | 0)); else if (r < .8) drop(['apple', 'mushroom', 'berry'][Math.random() * 3 | 0], p.x, p.y); } }
    else if (p.k === 'apple') { p.rust = 1; hitSomething = true; Snd.play('thud'); burst(p.x, p.y - 50, 6, 'leaf'); const n = 1 + (Math.random() * 2 | 0); for (let i = 0; i < n; i++) drop('apple', p.x + (Math.random() - .5) * 50, p.y + 12); p.k = 'applebare'; if (p === kiteTree() && !S.done.kite) { S.done.kite = 1; drop('kite', p.x, p.y + 20); Snd.play('secret'); } }
    else if (p.k === 'leafpile') { burst(p.x, p.y - 6, 9, 'leaf', '#e8813d'); Snd.play('rustle'); if (Math.random() < .25) drop('coins', p.x, p.y, 1); removeProp(p); } else if (p.k === 'pumpkin') { burst(p.x, p.y - 10, 10, 'bit', '#ee8a2c'); Snd.play('smash'); drop('pumpkin', p.x, p.y); removeProp(p); }
    else if (p.k === 'beehive') useHive(p); else if (m.r) { p.rust = 1; hitSomething = true; if (m.sway) burst(p.x, p.y - 60, 4, 'leaf'); }
  }
  for (const q of PIPS) if (q.h === 'leaf' && !S.done[q.id] && hyp(q.x - hx, q.y - hy) < 46) foundPip(q);
  for (const f of foes) if (!f.out && hyp(f.x - hx, f.y - 14 - hy) < 42) { hitFoe(f, 1, hero.x, hero.y); }
  for (const q of crits) if (hyp(q.x - hx, q.y - 8 - hy) < 32) { if (q.id === 'biscuit' || q.k === 'cat') continue; q.kx = c * 200; q.ky = s * 200; q.run = 2; if (q.k === 'chicken') { Snd.play('cluck'); burst(q.x, q.y - 10, 4, 'bit', '#fff'); chickenCount++; if (chickenCount > 4) chickenRage(); } }
  for (const n of npcs) if (hyp(n.x - hx, n.y - 12 - hy) < 30 && !n.mute) { bark(n, STORY.ow[Math.random() * STORY.ow.length | 0], 2); }
  if (hyp(bigGoose.x - hx, bigGoose.y - 20 - hy) < 80) { Snd.play('honk'); bigGoose.honk = .6; bark(bigGoose, 'HONK!'); hero.kx = -c * 420; hero.ky = -s * 420; shake(8); }
  if (hitSomething) { Snd.play('thud'); shake(2); }
}
let chickenCount = 0;
function chickenRage() { chickenCount = -99; bark(hero, 'Oh no.', 2); setTimeout(() => { for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; crits.push({ k: 'chicken', x: hero.x + Math.cos(a) * 320, y: hero.y + Math.sin(a) * 320, hx: hero.x, hy: hero.y, t: 0, face: 1, rage: 9 }); } Snd.play('cluck'); once('chickens', 'You bothered one chicken too many. The chickens remember.'); S.cheek++; }, 700); }
function hitFoe(f, n, x, y) {
  if (f.friend) return; if (f.camp && !S.f.fight) { S.f.fight = 1; } f.hp -= n; f.flash = .15; const a = Math.atan2(f.y - y, f.x - x); f.kx = Math.cos(a) * 260; f.ky = Math.sin(a) * 260; f.st = 'stun'; f.t = .35; f.frozen = 0; Snd.play('thud'); Snd.play('grumble', 1.3); burst(f.x, f.y - 16, 5, 'spark');
  if (f.hp <= 0) { f.out = 1; burst(f.x, f.y - 14, 14, 'puff', '#d9d3ea'); Snd.play('poof'); drop('coins', f.x, f.y, 3 + (Math.random() * 4 | 0)); if (Math.random() < .4) drop(['apple', 'mushroom', 'pepper'][Math.random() * 3 | 0], f.x, f.y); S.f.pops = (S.f.pops || 0) + 1; if (f.camp && !foes.some(q => q.camp && !q.out && !q.smidge)) once('campfought', 'You took on the whole Grumble camp with a stick. The stick would like a rest.', 'bold'); }
}
function useHive(p) { if (p.used) { bark(hero, 'Empty. The bees look smug.'); return; } p.used = 1; if (hero.lit > 0 || S.tools.includes('ember')) { bark(hero, 'Smoke makes them sleepy. Nice.'); } else { hurt(1, p.x, p.y - 10); for (let i = 0; i < 12; i++) part('bee', p.x, p.y - 20, { vx: (Math.random() - .5) * 160, vy: (Math.random() - .5) * 120, z: 16, life: 2, s: 3, c: '#ffcb45' }); bark(hero, 'Ow ow ow BEES'); } drop('honey', p.x, p.y + 10); }
const kiteTree = (() => { let t; return () => t || (t = P.filter(p => p.k === 'apple' || p.k === 'applebare').reduce((a, b) => hyp(a.x - 2480, a.y - 3560) < hyp(b.x - 2480, b.y - 3560) ? a : b)); })();

/* ---------- Pipkins ---------- */
let pipShow = null;
function foundPip(q) {
  if (S.done[q.id]) return; S.done[q.id] = 1; S.pips++; Snd.play('secret'); burst(q.x, q.y - 10, 14, 'spark'); burst(q.x, q.y - 6, 8, 'leaf'); pipShow = { x: q.x, y: q.y, t: 4 }; bark(pipShow, STORY.pip[(S.pips - 1) % STORY.pip.length], 3.4); if (!card('pip')) note('pip', `Pipkin ${S.pips} of ${PIPS.length}`);
  if (S.pips === 1) tale('pip1', 'You found a Pipkin, a tiny seed-person who takes hide and seek very seriously.'); if (S.pips % 4 === 0) setTimeout(() => talkTo('pipkins'), 1900);
}

/* ---------- what the big yellow button would do right now ---------- */
function findTarget() {
  let best = null, bd = 1e9; const hx = hero.x + Math.cos(hero.ang) * 10, hy = hero.y + Math.sin(hero.ang) * 10;
  const c = (x, y, r, icon, fn, bias = 0, o) => { const d = hyp(x - hx, y - hy); if (d < r && d + bias < bd) { bd = d + bias; best = Object.assign({ x, y, icon, fn }, o); } };
  for (const n of npcs) if (!n.mute && Math.abs(n.x - hx) < 80 && TALK[n.id] && !(n.id === 'chief' && S.f.fight && !S.f.friend)) c(n.x, n.y, 58, 'chat', () => talkTo(n.id), -12, { n, h: 66, l: NAMES[n.id] });
  c(bigGoose.x, bigGoose.y - 10, 108, 'chat', () => talkTo('goose'), 30, { h: 140, l: 'Gerald the goose' });
  for (const q of crits) if (q.k === 'dog' || q.k === 'cat') c(q.x, q.y, 40, 'paw', () => pet(q), q.follow ? 26 : 0, { h: 34, l: q.k === 'dog' ? 'Biscuit' : 'Cat' });
  for (const q of foes) if (q.smidge && q.friend) c(q.x, q.y, 44, 'chat', () => talkTo('smidge'), 0, { h: 44, l: 'Smidge' });
  for (const q of CHESTS) if (!S.done[q.id]) c(q.x, q.y + 6, 44, 'hand', () => openChest(q), -6, { h: 44, l: 'Treasure chest', v: 'Open' });
  for (const q of SIGNS) c(q.x, q.y + 8, 42, 'eye', () => read(q.t), 6, { h: 52, l: 'Sign', v: 'Read' });
  for (const q of fires()) if (!q.cave) c(q.x, q.y, 48, 'pot', () => campfire(q), 4, { h: 40, l: 'Campfire' });
  for (const q of PIPS) if (q.h === 'rock' && !S.done[q.id]) c(q.x, q.y, 38, 'hand', () => { S.f.lifts = 1; foundPip(q); }, 0, { h: 36, l: 'Odd little stone', v: 'Lift' });
  if (!S.f.stick) c(7335, 895, 46, 'hand', () => { S.f.stick = 1; card('stick'); Snd.play('pick'); refreshPads(); }, 0, { h: 30, l: 'Stick' });
  if (!S.done.nanapple) c(1546, 2985, 38, 'hand', () => { S.done.nanapple = 1; give('roast'); if (!S.met.nan) { S.f.swiped = 1; tale('swipe', 'You swiped a baked apple from beside a stranger\'s fire. It was still warm. She noticed.'); S.cheek++; } }, 0, { h: 34, l: 'Baked apple', v: 'Take' });
  if (S.done.cage && !S.tools.includes('ember')) c(cage.x, cage.y, 50, 'hand', () => { gainTool('ember'); STORY.gotEmber(); }, -10, { h: 60, l: 'Ember lantern', v: 'Take' });
  if (S.done.ice && !S.tools.includes('frost')) c(block.x, block.y, 48, 'hand', () => { gainTool('frost'); STORY.gotFrost(); }, -10, { h: 40, l: 'Frost chime', v: 'Take' });
  if (hero.lit > 0) for (const l of LAMPS) if (!S.done[l.id]) c(l.x, l.y, 56, 'ember', () => { hero.ang = Math.atan2(l.y - 12 - hero.y, l.x - hero.x); swing(); }, -40, { h: l.big ? 96 : 52, l: l.big ? 'Old lamp' : 'Stone bowl' });
  if (!S.done.egg) c(EGG.x, EGG.y, 44, 'hand', () => STORY.takeEgg(), -4, { h: 34, l: 'Gerald\'s egg', v: 'Grab it' });
  for (const p of propsIn(hx - 70, hy - 60, hx + 70, hy + 90)) {
    const m = KIND[p.k]; if (m.pick && !p.used) c(p.x, p.y, m.brush ? 36 : 32, 'hand', () => { p.used = 1; Snd.play('rustle'); give(m.pick, m.pick === 'berry' ? 2 : 1); if (p.k === 'berrybush') p.k = 'berrybare'; else removeProp(p); }, 8, { h: 34, l: ITEM[m.pick].n });
    else if (p.k === 'tower') c(p.x, p.y + 10, 46, 'climb', () => STORY.tower(), 0, { h: 60, l: 'Lookout tower' }); else if (p.k === 'notice') c(p.x, p.y + 8, 46, 'eye', () => read(STORY.notice(p)), 4, { h: 62, l: 'Notice board', v: 'Read' }); else if (p.k === 'well') c(p.x, p.y, 62, 'eye', () => talkTo('well'), 10, { h: 90, l: 'Well' });
    else if (p.k === 'chapel' && S.f.bell) c(p.x + 61, p.y + 6, 40, 'bell', () => STORY.ring(), 0, { h: 60, l: 'Bell rope' }); else if (p.k === 'beehive' && !p.used) c(p.x, p.y, 40, 'hand', () => useHive(p), 0, { h: 52, l: 'Beehive', v: 'Take honey' }); else if (p.k === 'scarecrow') c(p.x, p.y, 40, 'chat', () => talkTo('scarecrow'), 10, { h: 90, l: 'Scarecrow' });
    else if (p.k === 'bench') c(p.x, p.y + 10, 34, 'hand', () => { bark(hero, STORY.sit[Math.random() * STORY.sit.length | 0], 3); heal(1); S.sta = maxSta(); }, 14, { h: 40, l: 'Bench', v: 'Sit' }); else if (p.k === 'statue') c(p.x, p.y + 4, 44, 'eye', () => read(STORY.statue(p)), 10, { h: 90, l: 'Statue' });
  }
  return best;
}
const EGG = { x: 3800, y: 4318 };
function action() {
  if (busy || mode !== 'play') return; if (hero.swim) return; const t = findTarget(); if (t) { t.fn(); return; } if (S.f.stick) swing();
}
function pet(q) { hero.face = 0; burst(q.x, q.y - 16, 5, 'heart'); q.happy = 2; Snd.play(q.k === 'dog' ? 'woof' : 'talk', 1.7); if (q.k === 'dog') { S.f.pets = (S.f.pets || 0) + 1; bark(q, ['Woof!', '(wag wag wag)', 'Boof.', '(best day ever)'][S.f.pets % 4]); if (S.f.pets === 3) { S.f.dog = 1; q.follow = 1; tale('dog', 'You petted Biscuit three times. Biscuit has decided you are his now.'); S.kind++; } } else { S.f.cats = (S.f.cats || 0) + 1; bark(q, ['Prrrp.', '(slow blink)', 'Mrow.', '(allows it)'][S.f.cats % 4]); } }
function openChest(q) { S.done[q.id] = 1; Snd.play('secret'); burst(q.x, q.y - 18, 12, 'spark'); for (const k in q.give) if (k === 'coins') pay(q.give[k]); else give(k, q.give[k]); }
const maxSta = () => 100 + (S.f.puff || 0) * 30;
function eat(k) {
  const it = ITEM[k]; if (!it.heal && !it.warm && !it.eat) return; take(k); Snd.play('eat'); heal(it.heal || 0); if (it.warm) S.warm = Math.max(S.warm, it.warm); if (it.puff) S.sta = maxSta(); hero.tired = false; if (it.eat) bark(hero, it.eat, 3);
}
function cook(list) {
  const h = k => list.includes(k), kinds = new Set(list).size; let out = 'mush';
  if (h('honey') && h('wheat')) out = 'cake'; else if (h('pepper') && list.length > 1) out = 'spicy'; else if (!h('wheat') && !h('honey') && !h('pepper')) out = kinds > 1 && list.length > 1 ? 'stew' : 'roast'; else if (h('honey') && (h('apple') || h('berry') || h('pumpkin'))) out = 'stew';
  for (const k of list) take(k); return out;
}

/* ---------- one tick of the world ---------- */
const keys = {}, joy = { on: false, id: null, x: 0, y: 0, dx: 0, dy: 0, m: 0 };
let region = null, regT = 0, saveT = 0, ambT = 0, flowerT = 0;
const speedAt = t => t === T.SHALLOW ? .7 : 1;
const nightness = () => { const t = S.time; return t < .2 || t > .86 ? 1 : t < .28 ? 1 - smooth((t - .2) / .08) : t > .76 ? smooth((t - .76) / .1) : 0; };
const warmNow = () => S.warm > 0 || hero.lit > 0 || has('scarf') || S.tools.includes('ember') || fires().some(f => hyp(f.x - hero.x, f.y - hero.y) < 170);

function update(dt) {
  clock += dt; const inCave = hero.x > 6700;
  if (mode === 'play') { S.play += dt; if (!busy) S.time = (S.time + dt / 620) % 1; }
  /* where the thumb wants to go */
  let mx = 0, my = 0, run = false; if (mode === 'play' && !busy) { if (joy.on && joy.m > .16) { mx = joy.dx; my = joy.dy; run = joy.m > 1.22; const l = hyp(mx, my) || 1, k = Math.min(joy.m, 1); mx = mx / l * k; my = my / l * k; } const kx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), ky = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0); if (kx || ky) { const l = hyp(kx, ky); mx = kx / l; my = ky / l; run = !!keys.shift; } }
  const moving = mx || my, MS = maxSta(); hero.rest -= dt; hero.cool -= dt; hero.inv -= dt; if (S.warm > 0) S.warm -= dt;
  if (moving) { hero.ang = Math.atan2(my, mx); const a = hero.ang; hero.dir = Math.abs(Math.cos(a)) > .72 ? (Math.cos(a) > 0 ? 3 : 1) : Math.sin(a) > 0 ? 0 : 2; S.f.moved = 1; }
  const under = terrAt(hero.x, hero.y), was = hero.swim; hero.swim = wet(hero.x, hero.y);
  if (hero.swim && !was) { Snd.play('splash'); burst(hero.x, hero.y, 10, 'drop'); if (hero.lit) { hero.lit = 0; bark(hero, 'Tssss.'); } }
  let sp = hero.tired ? 74 : 106; if (hero.swim) { sp = 66; S.sta -= dt * (moving ? 27 : 14); hero.rest = .4; if (moving && Math.random() < dt * 5) { Snd.play('splash'); burst(hero.x, hero.y, 2, 'drop'); } } else if (run && moving && !hero.tired && S.sta > 0) { sp = 178; S.sta -= dt * 19; hero.rest = .45; if (Math.random() < dt * 12 && under !== T.SHALLOW) part('puff', hero.x, hero.y, { vz: 12, life: .4, s: 5, c: under === T.PATH ? '#f1dbae' : '#dfeccb' }); } else if (hero.rest < 0) S.sta = Math.min(MS, S.sta + dt * 34);
  if (S.sta <= 0) { S.sta = 0; if (hero.swim) { sink(); } else hero.tired = true; } if (hero.tired && S.sta > MS * .4) hero.tired = false;
  sp *= hero.swim ? 1 : speedAt(under); if (hero.swing != null) sp *= .45; const k = 1 - Math.pow(under === T.ICE && !hero.swim ? .25 : .0004, dt); hero.vx = lerp(hero.vx, mx * sp, k); hero.vy = lerp(hero.vy, my * sp, k); hero.kx *= Math.pow(.004, dt); hero.ky *= Math.pow(.004, dt);
  if (hero.swim && under === T.DEEP && !(hyp((hero.x - 4150) / 1.3, hero.y - 2420) < 320)) hero.vy += dt * 210 * .5; // the river pulls
  if (mode === 'play') step(hero, (hero.vx + hero.kx) * dt, (hero.vy + hero.ky) * dt, 10, true);
  if (!inCave && seaDist[cellOf(hero.x, hero.y)] > 11 && under === T.SEA) { const a = Math.atan2(3100 - hero.y, 3200 - hero.x); hero.kx = Math.cos(a) * 170; hero.ky = Math.sin(a) * 170; burst(hero.x, hero.y - 10, 2, 'mist'); if (Math.random() < .03) bark(hero, 'The mist turned me round!', 2); }
  const v = hyp(hero.vx, hero.vy), wk = clamp(v / 90); hero.walk = lerp(hero.walk, moving ? wk : 0, 1 - Math.pow(.001, dt)); hero.ph += v * dt * .105;
  if (moving && !hero.swim) { hero.stepT -= v * dt; if (hero.stepT < 0) { hero.stepT = 34; if (under === T.SHALLOW) { Snd.play('splash'); burst(hero.x, hero.y, 3, 'drop'); } else Snd.play('step', under === T.PATH || under === T.BRIDGE ? 1.8 : 1); for (const p of propsIn(hero.x - 24, hero.y - 16, hero.x + 24, hero.y + 24)) if (KIND[p.k].brush && hyp(p.x - hero.x, p.y - hero.y) < 24) { p.rust = 1; if (Math.random() < .5) Snd.play('rustle'); } } }
  if (!hero.swim && under !== T.SHALLOW) { hero.landT += dt; if (hero.landT > .3) { hero.landT = 0; hero.land = [hero.x, hero.y]; } }
  for (const l of HOT) if (under === T.SHALLOW && hyp(l[0] - hero.x, l[1] - hero.y) < 120 && S.hp < S.max && Math.random() < dt * 1.4) { heal(1); burst(hero.x, hero.y - 20, 2, 'heart'); }
  if (!trail.length || hyp(trail[trail.length - 1][0] - hero.x, trail[trail.length - 1][1] - hero.y) > 12) { trail.push([hero.x, hero.y]); if (trail.length > 60) trail.shift(); }
  if (hero.lit > 0) { hero.lit -= dt; if (Math.random() < dt * 14) part('spark', hero.x + (hero.dir === 1 ? -14 : 14), hero.y - 40, { vz: 30, z: 6, life: .5, s: 2.6, c: '#ffb14d' }); if (hero.lit <= 0) { hero.lit = 0; Snd.play('no'); burst(hero.x + 12, hero.y - 40, 4, 'puff', '#8a8496'); } }
  if (hero.swing != null) { hero.swing += dt / .28; if (hero.swing > .3 && !hero.hit) { hero.hit = 1; hitArc(); } if (hero.swing >= 1) hero.swing = null; }
  /* cold */
  if (region === 'snow' && !warmNow() && !busy && mode === 'play') { hero.cold += dt; if (hero.cold > 1) card('cold', 'frost'); if (hero.cold > 8) { hero.cold = 1; S.hp -= 1; refreshHud(); Snd.play('hurt'); bark(hero, ['B-b-b-brrr!', 'I need to get w-warm!', 'My nose has g-gone.'][Math.random() * 3 | 0]); if (S.hp <= 0) faint('You are now mostly icicle.'); } } else hero.cold = Math.max(0, hero.cold - dt * 3);
  if (!busy && mode === 'play') doors();
  if (mode === 'play' && !busy) { regT -= dt; if (regT < 0) { regT = .5; const b = biomeAt(hero.x, hero.y); if (b !== region) { const first = !S.seen[b]; region = b; Snd.mood = { ledge: 'meadow', lake: 'meadow', orchard: 'farm' }[b] || b; if (b !== 'ledge' || S.f.vista) { S.seen[b] = 1; showRegion(b, first); } } } }
  for (const b of barks) b.t -= dt; for (let i = barks.length; i--;) if (barks[i].t <= 0) barks.splice(i, 1);
  for (const v2 of VINES) { if (v2.shake > 0) v2.shake -= dt * 4; if (v2.burn) { v2.burn -= dt; if (Math.random() < dt * 40) part('spark', v2.x + (Math.random() - .5) * v2.w, v2.y - Math.random() * 40, { vz: 50, life: .6, s: 4, c: Math.random() < .5 ? '#ff8a3c' : '#ffe08a' }); if (v2.burn <= 0) { v2.burn = 0; S.done[v2.id] = 1; burst(v2.x, v2.y - 16, 12, 'puff', '#8a8496'); if (v2.id === 'v6') STORY.millFree(); } } }
  for (let i = ice.length; i--;) { ice[i].t -= dt; ice[i].a = Math.min(1, ice[i].a + dt * 5); if (ice[i].t <= 0) ice.splice(i, 1); }
  for (let i = shots.length; i--;) { const q = shots[i]; q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; if (Math.random() < .8) part('spark', q.x, q.y, { life: .3, s: 5, c: '#ff9a4a' }); let hit = ignite(q.x, q.y, 8); if (!hit) { const e = { x: q.x, y: q.y + 14 }; const a = sgrid.get((e.x / SC | 0) * 1000 + (e.y / SC | 0)); if (a) for (const o of a) if (!o.p.gone && (o.c ? hyp(o.p.x - e.x, o.p.y - e.y) < o.p.r : e.x > o.b[0] && e.x < o.b[2] && e.y > o.b[1] && e.y < o.b[3])) { hit = true; break; } } if (hit || q.t <= 0) { burst(q.x, q.y, 9, 'spark', '#ffb14d'); shots.splice(i, 1); } }
  for (let i = drops.length; i--;) { const q = drops[i]; q.t += dt; q.vz -= 420 * dt; q.z += q.vz * dt; if (q.z < 0) { q.z = 0; q.vz *= -.4; q.vx *= .4; q.vy *= .4; } q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= Math.pow(.1, dt); q.vy *= Math.pow(.1, dt); const d = hyp(q.x - hero.x, q.y - hero.y); if (q.t > .35 && d < 64) { q.x = lerp(q.x, hero.x, dt * 9); q.y = lerp(q.y, hero.y, dt * 9); } if (q.t > .35 && d < 20) { if (q.k === 'coins') { S.coins += q.n; Snd.play('button'); refreshHud(); } else give(q.k, q.n); drops.splice(i, 1); } }
  for (let i = parts.length; i--;) { const q = parts[i]; q.t += dt; if (q.t > q.life) { parts.splice(i, 1); continue; } q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.k === 'leaf' || q.k === 'bit') { q.vz -= 260 * dt; if (q.z < 0) q.z = 0; } }
  if (pipShow && (pipShow.t -= dt) <= 0) { burst(pipShow.x, pipShow.y - 8, 6, 'leaf'); pipShow = null; }
  for (const q of PIPS) if (q.h === 'flower' && !S.done[q.id]) { const st = q.st || 0, pos = st ? q.hops[st - 1] : [q.x, q.y]; if (hyp(pos[0] - hero.x, pos[1] - hero.y) < 24) { burst(pos[0], pos[1] - 10, 8, 'spark', '#ffb3cd'); Snd.play('button'); if (st >= q.hops.length) { q.x = pos[0]; q.y = pos[1]; foundPip(q); } else q.st = st + 1; } }
  updateNpcs(dt); updateCrits(dt); updateFoes(dt); ambient(dt);
  saveT += dt; if (saveT > 5 && mode === 'play' && !busy) { saveT = 0; save(); }
}
const HOT = [[1130, 4680], [1720, 5130]];
async function sink() { busy++; hero.swim = false; Snd.play('splash'); await fade(true, '', 500); const l = hero.land; place(l[0], l[1]); S.sta = 40; hero.tired = true; S.hp = Math.max(1, S.hp - 1); refreshHud(); await fade(false); busy--; bark(hero, 'Glub. Need more puff.', 2.6); }
async function warp(x, y, dir, then) { busy++; await fade(true, '', 420); place(x, y); hero.dir = dir; hero.ang = [Math.PI / 2, Math.PI, -Math.PI / 2, 0][dir]; region = null; regT = 0; await wait(120); await fade(false); busy--; if (then) then(); }
function doors() {
  if (hero.x > 6700) { if (hero.y < CAVE.exit[1] + 4 && hyp(hero.x - CAVE.exit[0], hero.y - CAVE.exit[1]) < 60) warp(CAVE.out[0], CAVE.out[1], 0, () => { if (!S.f.vista) vista(); }); }
  else if (hyp(hero.x - CAVE.mouth[0], hero.y - (CAVE.mouth[1] + 4)) < 24) warp(CAVE.back[0], CAVE.back[1], 0);
  const f = FIRES.find(q => !q.camp && !q.cave && hyp(q.x - hero.x, q.y - hero.y) < 90); if (f) S.fire = [f.x, f.y];
}

function updateNpcs(dt) {
  for (const n of npcs) {
    n.t -= dt; const d = hyp(n.x - hero.x, n.y - hero.y); if (n.id !== 'pell' && !n.follow && d > 900) continue; let tx = null, ty, sp = 42;
    if (n.follow) { const q = trail[Math.max(0, trail.length - 5)]; if (q && d > 48) { tx = q[0]; ty = q[1]; sp = Math.max(110, hyp(q[0] - n.x, q[1] - n.y) * 3); } }
    else if (n.id === 'pell') { n.i = n.i == null ? 4 : n.i; n.s = n.s || 1; if (d > 74) { const q = ROUTE[n.i]; tx = q[0]; ty = q[1]; if (hyp(q[0] - n.x, q[1] - n.y) < 8) { n.i += n.s; if (n.i >= ROUTE.length - 1 || n.i <= 0) n.s *= -1; } } }
    else if (n.w && d > 66) { if (n.id === 'juno' && !S.f.kiteBack) { n.a = (n.a || 0) + dt * .8; tx = n.hx + Math.cos(n.a) * 70; ty = n.hy + Math.sin(n.a) * 26; sp = 80; } else if (n.t < 0) { n.t = 3 + Math.random() * 5; const a = Math.random() * TAU; n.gx = n.hx + Math.cos(a) * n.w * Math.random(); n.gy = n.hy + Math.sin(a) * n.w * Math.random(); } if (n.gx != null && tx == null) { if (hyp(n.gx - n.x, n.gy - n.y) > 5) { tx = n.gx; ty = n.gy; } else n.gx = null; } }
    let mv = 0; if (tx != null) { const dx = tx - n.x, dy = ty - n.y, l = hyp(dx, dy) || 1, m = Math.min(l, sp * dt), ox = n.x, oy = n.y; if (n.follow) { n.x += dx / l * m; n.y += dy / l * m; } else step(n, dx / l * m, dy / l * m, 9, false); mv = hyp(n.x - ox, n.y - oy) / dt; if (mv < 4 && n.gx != null) n.gx = null; n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 1) : dy > 0 ? 0 : 2; }
    else if (d < 92 && !n.mute) { const dx = hero.x - n.x, dy = hero.y - n.y; n.dir = Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx > 0 ? 3 : 1) : dy > 0 ? 0 : 2; } else if (d > 160 && !n.w) n.dir = 0;
    n.walk = lerp(n.walk, clamp(mv / 60), .2); n.ph += mv * dt * .13; n.bt = (n.bt == null ? Math.random() * 5 : n.bt) - dt;
    if (d < 150 && d > 40 && n.bt < 0 && !busy && mode === 'play') { n.bt = 12 + Math.random() * 14; const b = barkFor(n.id); if (b) bark(n, b, 3); }
  }
}
function updateCrits(dt) {
  for (let i = crits.length; i--;) {
    const q = crits[i], d = hyp(q.x - hero.x, q.y - hero.y); if (d > 760 && !q.follow) continue; q.t -= dt; q.happy = Math.max(0, (q.happy || 0) - dt); let vx = 0, vy = 0; const away = () => { const a = Math.atan2(q.y - hero.y, q.x - hero.x); return [Math.cos(a), Math.sin(a)]; };
    if (q.kx || q.ky) { step(q, q.kx * dt, q.ky * dt, 6, q.k === 'duck'); q.kx *= Math.pow(.02, dt); q.ky *= Math.pow(.02, dt); if (Math.abs(q.kx) + Math.abs(q.ky) < 6) q.kx = q.ky = 0; }
    if (q.rage) { q.rage -= dt; if (q.rage <= 0) { burst(q.x, q.y - 8, 5, 'bit', '#fff'); crits.splice(i, 1); continue; } const a = away(); vx = -a[0] * 165; vy = -a[1] * 165; if (d < 20) hurt(1, q.x, q.y); }
    else if (q.follow || (q.id === 'biscuit' && S.f.dog)) { q.follow = 1; const p = trail[Math.max(0, trail.length - 4)]; if (p && d > 46) { const l = hyp(p[0] - q.x, p[1] - q.y) || 1, s = Math.min(Math.max(120, l * 3), l / dt); q.x += (p[0] - q.x) / l * s * dt; q.y += (p[1] - q.y) / l * s * dt; q.face = p[0] > q.x ? 1 : -1; q.walk = 1; } else q.walk = 0; continue; }
    else if (q.k === 'bird') { if (q.fly) { q.z += dt * 90; q.x += q.fx * dt; q.y += q.fy * dt; q.fly -= dt; if (q.fly <= 0) { q.fly = 0; q.x = q.hx; q.y = q.hy; q.z = 0; q.hide = 14; } continue; } if (q.hide > 0) { q.hide -= dt; if (d < 260) q.hide = Math.max(q.hide, 2); continue; } if (d < 76 && hero.walk > .3) { const a = away(); q.fly = 2.4; q.z = 0; q.fx = a[0] * 160 + (Math.random() - .5) * 90; q.fy = a[1] * 90 - 60; Snd.play('rustle'); continue; } }
    else if ((q.k === 'rabbit' || q.k === 'frog' || q.k === 'crab') && d < 84) { const a = away(), s = { rabbit: 190, frog: 120, crab: 90 }[q.k]; if (q.k === 'crab') { vx = a[0] > 0 ? s : -s; } else { vx = a[0] * s; vy = a[1] * s; } }
    else if (q.k === 'dog' && d < 150 && d > 44) { vx = -away()[0] * 90; vy = -away()[1] * 90; q.happy = 1; }
    else if (q.run > 0) { q.run -= dt; const a = away(); vx = a[0] * 130; vy = a[1] * 130; }
    if (!vx && !vy) { if (q.t < 0) { q.t = 1.5 + Math.random() * 4; q.peck = Math.random() < .5; q.gx = null; if (!q.peck) { const a = Math.random() * TAU, r = q.k === 'cat' ? 20 : 46; q.gx = q.hx + Math.cos(a) * r; q.gy = q.hy + Math.sin(a) * r * .7; } } if (q.gx != null) { const l = hyp(q.gx - q.x, q.gy - q.y); if (l > 4) { const s = { sheep: 20, cow: 14, duck: 18, chicken: 34, bird: 30 }[q.k] || 40; vx = (q.gx - q.x) / l * s; vy = (q.gy - q.y) / l * s; } else q.gx = null; } }
    q.walk = vx || vy ? 1 : 0; if (q.walk) { q.peck = false; q.face = vx > 0 ? 1 : -1; if (q.k === 'duck') { if (terrAt(q.x + vx * dt * 3, q.y + vy * dt * 3) === T.LAND) q.gx = null; else { q.x += vx * dt; q.y += vy * dt; } } else step(q, vx * dt, vy * dt, 6, false); }
  }
}
function updateFoes(dt) {
  const night = nightness() > .6; for (const f of foes) {
    if (f.out) continue; const d = hyp(f.x - hero.x, f.y - hero.y); if (d > 760) continue; f.friend = !!S.f.friend; f.t -= dt; f.cool -= dt; f.flash = Math.max(0, (f.flash || 0) - dt); if (f.kx || f.ky) { step(f, f.kx * dt, f.ky * dt, 11, false); f.kx *= Math.pow(.008, dt); f.ky *= Math.pow(.008, dt); if (Math.abs(f.kx) + Math.abs(f.ky) < 6) f.kx = f.ky = 0; }
    if (f.frozen > 0) { f.frozen -= dt; continue; } f.walk = 0; if (f.follow) continue; const go = (tx, ty, s) => { const l = hyp(tx - f.x, ty - f.y) || 1; step(f, (tx - f.x) / l * s * dt, (ty - f.y) / l * s * dt, 11, false); f.face = tx > f.x ? 1 : -1; f.walk = 1; };
    f.sleep = f.camp && night && f.st === 'idle' && !f.friend && !S.f.alarm; const see = f.sleep ? 40 : f.camp && !S.f.fight && !S.f.alarm ? (S.f.pass ? 0 : 120) : 165; const mad = !f.friend && !f.smidge && !busy && mode === 'play' && !hero.swim;
    if (f.st === 'idle') { if (mad && d < see) { f.st = 'spot'; f.t = .5; f.face = hero.x > f.x ? 1 : -1; Snd.play('grumble'); bark(f, '!', .7); card('grumble'); if (f.camp) S.f.alarm = 1; } else if (!f.sleep) { if (f.t < 0) { f.t = 2 + Math.random() * 3; const a = Math.random() * TAU; f.gx = f.hx + Math.cos(a) * 44; f.gy = f.hy + Math.sin(a) * 30; } if (f.gx && hyp(f.gx - f.x, f.gy - f.y) > 5) go(f.gx, f.gy, 34); else f.gx = 0; if (f.friend && Math.random() < dt * .05 && d < 200) bark(f, STORY.grum[Math.random() * STORY.grum.length | 0]); } }
    else if (f.st === 'spot') { if (f.t < 0) f.st = 'chase'; } else if (f.st === 'stun') { if (f.t < 0) f.st = 'chase'; }
    else if (f.st === 'chase') { if (!mad || d > 330 || hyp(f.x - f.hx, f.y - f.hy) > 520) { f.st = 'back'; } else if (d < 46 && f.cool < 0) { f.st = 'wind'; f.t = .42; } else go(hero.x, hero.y, 96); }
    else if (f.st === 'wind') { f.face = hero.x > f.x ? 1 : -1; if (f.t < 0) { f.st = 'lunge'; f.t = .2; const a = Math.atan2(hero.y - f.y, hero.x - f.x); f.lx = Math.cos(a); f.ly = Math.sin(a); Snd.play('swing'); } } else if (f.st === 'lunge') { step(f, f.lx * 260 * dt, f.ly * 260 * dt, 11, false); if (d < 30) hurt(1, f.x, f.y); if (f.t < 0) { f.st = 'chase'; f.cool = 1.1; } }
    else if (f.st === 'back') { if (hyp(f.x - f.hx, f.y - f.hy) < 12 || f.t < -9) { f.st = 'idle'; } else go(f.hx, f.hy, 70); if (mad && d < 120) f.st = 'chase'; }
  }
  if (S.f.alarm && !foes.some(f => f.camp && !f.out && ['chase', 'spot', 'wind', 'lunge', 'stun'].includes(f.st)) && hyp(hero.x - 3790, hero.y - 4330) > 400) S.f.alarm = 0;
}
function ambient(dt) {
  if (cam.z < .7) return; ambT -= dt; if (ambT > 0) return; ambT = .1; const w = view.w, h = view.h, x = cam.x + (Math.random() - .5) * w * 1.1, y = cam.y + (Math.random() - .5) * h * 1.1; if (x > 6700) { if (Math.random() < .3) part('spark', x, y, { vz: 8, life: 2.4, s: 1.6, c: '#8a7fc0' }); return; } const b = biomeAt(x, y), n = nightness();
  if (b === 'snow') { for (let i = 0; i < 3; i++) part('flake', cam.x + (Math.random() - .5) * w * 1.2, cam.y + (Math.random() - .5) * h, { vx: -22, vy: 34, life: 3, s: 1.5 + Math.random() * 2, c: '#fff' }); }
  else if (n > .5 && (b === 'wood' || b === 'marsh' || b === 'meadow' || b === 'lake')) part('glow', x, y, { vx: (Math.random() - .5) * 16, vy: (Math.random() - .5) * 12, z: 20, life: 3.6, s: 3, c: '#e8ff8a' });
  else if (b === 'cinder') part('leaf', x, y - 60, { vx: -26, vy: 14, z: 60, vz: 20, life: 2.4, s: 4, c: ['#e8813d', '#f5b34c', '#c94f37'][Math.random() * 3 | 0] }); else if (b === 'wood') { if (Math.random() < .5) part('glow', x, y, { vz: 8, life: 3, s: 2, c: '#c4f0c0' }); }
  else if (n < .4 && Math.random() < .35) part('fly', x, y, { vx: (Math.random() - .5) * 50, vy: (Math.random() - .5) * 34, z: 22, life: 4, s: 1, c: ['#ffcb45', '#fff', '#ff8fb0', '#8fb0ff'][Math.random() * 4 | 0] }); else part('glow', x, y, { vx: 10, vz: 6, life: 3, s: 1.6, c: '#fff6c8' });
  for (const l of HOT) if (hyp(l[0] - cam.x, l[1] - cam.y) < 700) part('puff', l[0] + (Math.random() - .5) * 160, l[1] + (Math.random() - .5) * 90, { vz: 22, life: 2, s: 15, c: '#f2fffb' });
}
const view = { w: 400, h: 800, x0: 0, y0: 0 };
