'use strict';
/* puzzle.js: the puzzles. Nobody explains them, so each one has to explain itself:
   you can always see what changed when you try something, and nothing can get stuck for good.
   Where the pieces stand is in world.js (BOARDS, POND, SINGERS, MIRROR, WATCHERS, SUNS). */

const solved = id => { if (S.done[id]) return false; S.done[id] = 1; Snd.play('secret'); shake(5); save(); return true; };

/* ---------- things that stay shut until you've solved something ---------- */
const SEAL = { lampW: 'sing', lampL: 'mirror', lampR: 'watch' };
const sealed = l => !!SEAL[l.id] && !S.done[SEAL[l.id]] && !S.done[l.id];
const locked = c => !!c.lock && !S.done[c.lock] && !S.done[c.id];
const doorOpen = () => !!(S.f.vista || (S.done.cavebrz && S.done.pz0));
function openDoor() { // the cave door wants two things: a flame, and the sun block on its plate
  Snd.play('thud'); shake(4); if (!(S.done.cavebrz && S.done.pz0)) return;
  shake(9); setTimeout(() => { burst(door.x, door.y, 16, 'puff', '#9089b4'); Snd.play('secret'); }, 300);
}
const shutter = {}; // how far open each lamp's stone cover is, 0 to 1
function unseal(id, line) { const l = LAMPS.find(q => SEAL[q.id] === id); if (!solved(id)) return; shutter[id] = 0; ring(l.x, l.y - 60, '#ffe08a', 110); burst(l.x, l.y - 60, 12, 'puff', '#a9a7b4'); Snd.play('thud'); tale('p_' + id, line); }

/* ---------- blocks and plates ---------- */
const boards = BOARDS.map(b => ({ ...b, spots: b.blocks.map(q => q.slice()), stones: [], push: 0 }));
const atCell = (b, i, j) => [b.x + i * b.c, b.y + j * b.c];
function layBlocks(b, home) { b.stones = (home ? b.blocks : b.plates).map(([i, j]) => { const [x, y] = atCell(b, i, j); return { i, j, x, y }; }); }
const covered = (b, k) => b.stones.some(s => s.i === b.plates[k][0] && s.j === b.plates[k][1] && !s.go);
function pushBlocks(b, dt) {
  const vx = hero.vx, vy = hero.vy, d = Math.abs(vx) > Math.abs(vy) * 1.25 ? [Math.sign(vx), 0] : Math.abs(vy) > Math.abs(vx) * 1.25 ? [0, Math.sign(vy)] : null; let on = null;
  if (d && hyp(vx, vy) > 34) for (const s of b.stones) { if (s.go) continue; const along = (s.x - hero.x) * d[0] + (s.y - hero.y) * d[1], side = Math.abs((s.x - hero.x) * d[1] + (s.y - hero.y) * d[0]), half = d[0] ? 21 : 19; if (along > half + 4 && along < half + 17 && side < 19) on = s; }
  if (!on) { b.push = 0; return; } b.push += dt; if (b.push < .2) return; b.push = 0;
  const i = on.i + d[0], j = on.j + d[1]; if (i < 0 || j < 0 || i >= b.w || j >= b.h || b.posts.some(q => q[0] === i && q[1] === j) || b.stones.some(q => q.i === i && q.j === j)) return;
  on.i = i; on.j = j; on.go = 1; b.moved = 1; Snd.play('step', 3); Snd.play('thud');
}
function boardWalk(b, dt) {
  if (hyp(b.x + b.c * b.w / 2 - hero.x, b.y + b.c * b.h / 2 - hero.y) > 520) { if (b.moved) { b.moved = 0; layBlocks(b, 1); } return; }
  for (const s of b.stones) if (s.go) { const [x, y] = atCell(b, s.i, s.j), m = 190 * dt, dx = x - s.x, dy = y - s.y; if (Math.random() < dt * 14) part('puff', s.x, s.y + 16, { vz: 8, life: .4, s: 5, c: '#cfc8d8' }); if (hyp(dx, dy) <= m) { s.x = x; s.y = y; s.go = 0; if (b.plates.some(q => q[0] === s.i && q[1] === s.j)) { Snd.play('button'); ring(x, y, '#ffe08a', 46); } } else { s.x += Math.sign(dx) * Math.min(m, Math.abs(dx)); s.y += Math.sign(dy) * Math.min(m, Math.abs(dy)); } }
  pushBlocks(b, dt);
  if (b.plates.every((q, k) => covered(b, k)) && solved(b.id)) { for (const s of b.stones) burst(s.x, s.y - 14, 8, 'spark'); if (b.id === 'pz0') openDoor(); const c = CHESTS.find(q => q.lock === b.id); if (c) burst(c.x, c.y - 16, 12, 'spark'); if (b.id === 'pz1') tale('pz1', 'You pushed two very heavy blocks about in the ruins until the floor was happy.'); }
}

/* ---------- the ice that slides ---------- */
const pondOk = (i, j) => [[0, 0], [-18, 0], [18, 0], [0, -16], [0, 12]].every(([a, b]) => terrAt(POND.x + i * POND.c + a, POND.y + j * POND.c + b) === T.ICE) && !POND.rocks.some(q => q[0] === i && q[1] === j);
const SPRING = { x: POND.x + POND.spring[0] * POND.c, y: POND.y + POND.spring[1] * POND.c };
function slideFrom(i, j, dx, dy) { while (pondOk(i + dx, j + dy)) { i += dx; j += dy; if (i === POND.spring[0] && j === POND.spring[1]) break; } return [i, j]; }
function hitIce() {
  if (block.go) return; const dx = block.x - hero.x, dy = block.y - 4 - hero.y, d = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)], to = slideFrom(block.i, block.j, d[0], d[1]); block.wob = 1; Snd.play('thud'); burst(block.x - d[0] * 24, block.y - 18, 5, 'spark', '#e8faff');
  if (to[0] === block.i && to[1] === block.j) return; [block.i, block.j] = to; block.go = d; block.v = 90; Snd.play('frost');
}
function meltIce() { S.done.ice = 1; block.go = null; S.f.iceAt = [Math.round(block.x), Math.round(block.y)]; Snd.play('frost'); Snd.play('splash'); burst(block.x, block.y - 24, 18, 'drop', '#d5f2ff'); burst(block.x, block.y - 10, 8, 'puff', '#f2fffb'); Snd.play('secret'); }
function updateIce(dt) {
  if (block.wob > 0) block.wob -= dt * 4; const near = hyp(hero.x - POND.x, hero.y - POND.y) < 620;
  if (block.go) { const tx = POND.x + block.i * POND.c, ty = POND.y + 4 + block.j * POND.c; block.v = Math.min(430, block.v + dt * 900); const m = block.v * dt, dx = tx - block.x, dy = ty - block.y; if (Math.random() < dt * 30) part('spark', block.x, block.y, { life: .4, s: 3, c: '#e8faff' }); if (hyp(dx, dy) <= m) { block.x = tx; block.y = ty; block.go = null; if (block.i === POND.spring[0] && block.j === POND.spring[1]) meltIce(); else { Snd.play('thud'); shake(3); block.wob = 1; } } else { block.x += Math.sign(dx) * Math.min(m, Math.abs(dx)); block.y += Math.sign(dy) * Math.min(m, Math.abs(dy)); } }
  if (!near) return; if (Math.random() < dt * 5) part('wind', POND.x + 260, POND.y - 150 + Math.random() * 300, { vx: -420 - Math.random() * 160, vy: 24, life: 1.1, s: 15, c: '#fff' }); if (Math.random() < dt * 6) part('puff', SPRING.x + (Math.random() - .5) * 26, SPRING.y, { vz: 30, life: 1.5, s: 11, c: '#ffffff' });
  if (hero.lit > 0 && terrAt(hero.x, hero.y) === T.ICE) { hero.lit = 0; Snd.play('gust'); burst(hero.x + 12, hero.y - 40, 6, 'puff', '#8a8496'); bark(hero, 'The wind blew it out!', 2.4); }
}

/* ---------- stones that sing: the lamp plays a tune, you play it back ---------- */
const NOTE = [60, 64, 67, 72], song = { glow: [0, 0, 0, 0], got: 0, wait: 2, demo: -1, t: 0, bad: 0 };
function sing(k) { song.glow[k] = 1; Snd.piano(NOTE[k] + 12, 0, .16); ring(SINGERS[k].x, SINGERS[k].y - 24, SINGERS[k].c, 54); }
function hitSinger(k) {
  if (song.bad > 0) return; song.demo = -1; song.wait = 6; sing(k); if (S.done.sing) return;
  if (k === TUNE[song.got]) { song.got++; if (song.got === TUNE.length) { song.got = 0; setTimeout(() => unseal('sing', 'Four stones in Whisperwood sang to you, so you sang it back.'), 500); } }
  else { song.got = 0; song.bad = .8; song.wait = 1.8; setTimeout(() => Snd.play('no'), 180); }
}
function updateSong(dt) {
  for (let k = 0; k < 4; k++) song.glow[k] = Math.max(0, song.glow[k] - dt * 1.7); song.bad -= dt; const l = LAMPS[0]; if (S.done.sing || S.done.lampW || hyp(l.x - hero.x, l.y - hero.y) > 330) return;
  if (song.demo >= 0) { song.t -= dt; if (song.t <= 0) { if (song.demo < TUNE.length) { sing(TUNE[song.demo++]); song.t = .62; } else { song.demo = -1; song.wait = 5; } } }
  else if ((song.wait -= dt) <= 0) { song.got = 0; song.demo = 0; song.t = .5; song.pulse = 1; }
  song.pulse = Math.max(0, (song.pulse || 0) - dt * 1.5);
}

/* ---------- the lake shows you how it should look ---------- */
const mirror = { on: [0, 0, 0, 0], glow: [0, 0, 0, 0] };
function hitMirror(k) { if (S.done.mirror) return; mirror.on[k] ^= 1; Snd.play(mirror.on[k] ? 'button' : 'ui'); burst(MIRROR.xs[k], MIRROR.y - 18, 5, 'spark'); if (mirror.on.every((v, i) => v === MIRROR.want[i])) unseal('mirror', 'You made the island on Mirrormere match its own reflection.'); }

/* ---------- stone cats that stare ---------- */
const WAY = [[0, 1], [-1, 0], [0, -1], [1, 0]], cats = WATCHERS.map(w => ({ ...w, turn: 0 }));
function hitCat(w) { if (S.done.watch) return; w.d = (w.d + 1) % 4; w.turn = 1; Snd.play('thud'); Snd.play('step', 3); if (w.d === w.want) { Snd.play('button'); burst(w.x, w.y - 30, 6, 'spark'); } if (cats.every(q => q.d === q.want)) unseal('watch', 'You taught four stone cats to look at the same thing. This has never been done with real cats.'); }

/* ---------- sun stones: each one is joined to the next ---------- */
const suns = { on: SUNS.start.slice() };
function hitSun(k) { if (S.done.suns) return; for (const i of [k - 1, k, k + 1]) if (i >= 0 && i < 4) { suns.on[i] ^= 1; burst(SUNS.xs[i], SUNS.y - 18, 3, 'spark'); } Snd.play('button'); if (suns.on.every(v => v) && solved('suns')) { const c = CHESTS.find(q => q.lock === 'suns'); burst(c.x, c.y - 16, 12, 'spark'); tale('suns', 'You got four stones in a Goldenrow field to shine at the same time. They are very proud.'); } }

/* ---------- joining in with the rest of the game ---------- */
function puzzleHit(hx, hy) { // you whacked something: was it part of a puzzle? only the nearest piece counts
  let best = null, bd = 44; const c = (x, y, fn) => { const d = hyp(x - hx, y - hy); if (d < bd) { bd = d; best = fn; } };
  SINGERS.forEach((q, k) => c(q.x, q.y - 8, () => hitSinger(k))); MIRROR.xs.forEach((x, k) => c(x, MIRROR.y - 8, () => hitMirror(k))); SUNS.xs.forEach((x, k) => c(x, SUNS.y - 8, () => hitSun(k)));
  for (const w of cats) c(w.x, w.y - 8, () => hitCat(w)); if (!S.done.ice && hero.lit <= 0) c(block.x, block.y - 14, hitIce);
  const l = LAMPS[0]; if (sealed(l) && song.demo < 0) c(l.x, l.y - 10, () => { song.wait = 0; });
  for (const b of boards) if (!S.done[b.id]) for (const s of b.stones) c(s.x, s.y - 4, () => { if (!b.moved || foes.some(f => !f.out && hyp(f.x - hero.x, f.y - hero.y) < 170)) return; /* a scrap with a Grumble shouldn't undo your work */ b.moved = 0; for (const q of b.stones) burst(q.x, q.y, 6, 'puff', '#cfc8d8'); layBlocks(b, 1); for (const q of b.stones) burst(q.x, q.y, 6, 'puff', '#cfc8d8'); Snd.play('poof'); });
  if (best) best(); return !!best;
}
function puzzleWalls(e, r) {
  let hit = false; for (const b of boards) if (Math.abs(b.x + b.c * b.w / 2 - e.x) < 220 && Math.abs(b.y + b.c * b.h / 2 - e.y) < 200) { for (const s of b.stones) hit = outBox(e, r, s.x - 21, s.y - 19, s.x + 21, s.y + 19) || hit; for (const [i, j] of b.posts) { const [x, y] = atCell(b, i, j); hit = outBox(e, r, x - 19, y - 16, x + 19, y + 16) || hit; } }
  if (Math.abs(e.y - 1220) < 120) for (const q of SINGERS) hit = outCircle(e, r, q.x, q.y - 3, 11) || hit; if (Math.abs(e.y - MIRROR.y) < 40) for (const x of MIRROR.xs) hit = outCircle(e, r, x, MIRROR.y - 3, 10) || hit;
  if (Math.abs(e.y - SUNS.y) < 40) for (const x of SUNS.xs) hit = outCircle(e, r, x, SUNS.y - 3, 10) || hit; if (Math.abs(e.x - 5250) < 150) for (const w of cats) hit = outCircle(e, r, w.x, w.y - 3, 13) || hit; return hit;
}
/* if you've been stood by the same puzzle for ages, you start thinking out loud. Never the answer, only what you can see. */
const MUSE = [
  { x: 7250, y: 900, r: 190, on: () => S.f.stick && !S.done.v1, t: ['These vines look a bit floppy.'] },
  { x: 7250, y: 520, r: 230, on: () => S.done.v1 && !S.done.v2 && !(hero.lit > 0), t: ['This stick is VERY dry.', 'Those painted people have the right idea.'] },
  { x: 7730, y: 480, r: 200, on: () => !doorOpen(), t: ['There are two pictures on that door.', 'A flame, and... a square with a sun on it.'] },
  { x: cage.x, y: cage.y, r: 170, on: () => !S.done.cage, t: ['Three little bowls on that lock.', 'I\'ve seen bowls like that. Bigger ones.'] },
  { x: POND.x, y: POND.y, r: 330, on: () => !S.done.ice, t: ['It slides till something stops it.', 'Why is that bit of the pond steaming?'] },
  { x: 1150, y: 1240, r: 210, on: () => sealed(LAMPS[0]) && (S.done.v4 || S.done.v5), t: ['They always light up in the same order.', 'I wonder if they\'d like it sung back.'] },
  { x: 4150, y: 2430, r: 170, on: () => sealed(LAMPS[1]), t: ['Something\'s funny about the water.', 'My reflection\'s fine. The stones\' isn\'t.'] },
  { x: 5250, y: 2470, r: 210, on: () => sealed(LAMPS[2]) && S.done.mistR, t: ['One of those cats looks pleased with itself.', 'What\'s it looking at?'] },
  { x: 5530, y: 2600, r: 210, on: () => !S.done.pz1, t: ['Two blocks. Two plates.', 'A good whack puts the blocks back.'] },
  { x: 5600, y: 1750, r: 170, on: () => !S.done.suns, t: ['They\'re joined together. Hm.', 'Maybe the dark one\'s a trap.'] },
];
function updatePuzzles(dt) {
  for (const b of boards) if (!S.done[b.id]) boardWalk(b, dt); if (!S.done.ice) updateIce(dt); updateSong(dt); for (const w of cats) w.turn = Math.max(0, w.turn - dt * 5); for (const c of CHESTS) if (c.shake > 0) c.shake -= dt * 3;
  for (const l of LAMPS) { const id = SEAL[l.id]; if (id && S.done[id] && shutter[id] < 1) shutter[id] = Math.min(1, shutter[id] + dt * .9); }
  if (!busy) for (const m of MUSE) if (hyp(m.x - hero.x, m.y - hero.y) < m.r && m.on()) { m.c = (m.c || 0) + dt; const n = m.n || 0; if (m.c > (n ? 70 : 60)) { m.c = 0; bark(hero, m.t[Math.min(n, m.t.length - 1)], 4); m.n = n + 1; } }
}
/* after loading, put everything back where you left it */
function resetPuzzles() {
  for (const b of boards) { b.moved = 0; layBlocks(b, !S.done[b.id]); } block.go = null; block.i = block.j = 0; [block.x, block.y] = S.done.ice && S.f.iceAt || [POND.x, POND.y + 4]; mirror.on = S.done.mirror ? MIRROR.want.slice() : [0, 0, 0, 0]; suns.on = S.done.suns ? [1, 1, 1, 1] : SUNS.start.slice();
  cats.forEach((w, i) => { w.d = S.done.watch || S.done.lampR ? w.want : WATCHERS[i].d; }); for (const id in SEAL) shutter[SEAL[id]] = S.done[SEAL[id]] || S.done[id] ? 1 : 0; song.got = 0; song.demo = -1; for (const m of MUSE) m.c = m.n = 0;
}

/* ---------- drawing ---------- */
function sunMark(g, x, y, r, c) { circ(g, x, y, r, c); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; line(g, [[x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r * 1.5], [x + Math.cos(a) * r * 2.1, y + Math.sin(a) * r * 2.1]], c, r * .42); } }
function flameMark(g, x, y, s, c, c2) { g.save(); g.translate(x, y); g.scale(s, s); pd(g, 'M-8 6 Q-11 -4 -1 -14 Q0 -7 5 -9 Q12 0 6 7 Q0 11 -8 6Z', c); if (c2) pd(g, 'M-3.6 6 Q-5 0 1 -5 Q5 1 3.6 6 Q0 8 -3.6 6Z', c2); g.restore(); }
function tinyBowl(g, x, y, lit) { pd(g, `M${x - 4.6} ${y - 3} Q${x - 4} ${y + 3} ${x} ${y + 3} Q${x + 4} ${y + 3} ${x + 4.6} ${y - 3}Z`, INK); if (lit) flameMark(g, x, y - 6, .5, '#ff9a3c', '#ffe08a'); else flameMark(g, x, y - 6, .5, 'rgba(42,35,71,.3)'); }
const halo = (x, y, r, a, c = '255,226,140') => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
/* the two pictures on the cave door */
function drawLocks(g) { const a = S.done.cavebrz, b = S.done.pz0; rrect(g, -38, -46, 32, 36, 6, a ? '#5a4a3c' : '#6f6892'); if (a) halo(-22, -28, 24, .8); flameMark(g, -22, -26, 1.05, a ? '#ff9a3c' : '#a59ec4', a ? '#ffe9a8' : '#6f6892'); rrect(g, 6, -46, 32, 36, 6, b ? '#5a4a3c' : '#6f6892'); if (b) halo(22, -28, 24, .8); g.strokeStyle = b ? '#ffe08a' : '#a59ec4'; g.lineWidth = 2.6; g.strokeRect(11, -39, 22, 22); sunMark(g, 22, -28, 3.6, b ? '#ffe08a' : '#a59ec4'); }
function drawChains(c) { at(c.x + (c.shake > 0 ? Math.sin(c.shake * 30) * 2.4 : 0), c.y); for (const f of [-1, 1]) { line(g, [[-21 * f, -34], [21 * f, -2]], INK, 8); line(g, [[-21 * f, -34], [21 * f, -2]], '#8f93ad', 4.4); for (let i = 1; i < 6; i++) { const t = i / 6; circ(g, (-21 + 42 * t) * f, -34 + 32 * t, 1.5, INK); } } inkCirc(g, 0, -18, 8.4, '#b9bccd'); circ(g, 0, -20, 2.4, INK); poly(g, [[-1.4, -19], [1.4, -19], [2.2, -13], [-2.2, -13]], INK); }
/* the stone cover on an old lamp, and the clue carved into it */
function drawSeal(l) {
  const id = SEAL[l.id]; if (!id || S.done[l.id]) return; const o = smooth(shutter[id] || 0); if (o >= 1) return; at(l.x, l.y); g.save(); g.beginPath(); g.rect(-30, -98, 60, 55); g.clip(); g.translate(0, o * 56);
  inked(g, 'M-23 -93 L23 -93 L17 -43 L-17 -43Z', '#a9a7b4', 4); pd(g, 'M8 -93 L23 -93 L17 -43 L6 -43Z', '#7f7d92'); line(g, [[-18, -88], [-13, -50]], '#d3d1da', 2.4); const c = '#4a4568';
  if (id === 'sing') SINGERS.forEach((q, k) => { const i = TUNE.indexOf(k); glyph(g, q.g, [-10, -5, 5, 10][k], [-58, -76, -76, -58][k], .62, i < song.got ? q.c : c); });
  if (id === 'mirror') { sunMark(g, 0, -79, 3.4, c); line(g, [[-12, -67], [-6, -69], [0, -67], [6, -69], [12, -67]], c, 2.4); sunMark(g, 0, -56, 3.4, '#7fd0ff'); }
  if (id === 'watch') { pd(g, 'M-13 -69 Q0 -82 13 -69 Q0 -56 -13 -69Z', c); circ(g, 0, -69, 4.4, '#ffd45e'); circ(g, 0, -69, 1.8, INK); }
  if (id === 'sing' && song.pulse > 0) { g.globalAlpha = song.pulse * .6; pd(g, 'M-23 -93 L23 -93 L17 -43 L-17 -43Z', '#fff6d8'); g.globalAlpha = 1; } g.restore();
}
function glyph(g, k, x, y, s, c) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; if (k === 'tri') poly(g, [[0, -7], [7.4, 6], [-7.4, 6]], c); if (k === 'dot') circ(g, 0, 0, 6.6, c); if (k === 'box') rect(g, -6, -6, 12, 12, c); if (k === 'moon') { g.beginPath(); g.arc(0, 0, 7.4, .6, 5.1); g.arc(3.4, -1.6, 5.6, 4.6, 1, true); g.fill(); } if (k === 'sun') sunMark(g, 0, 0, 3.8, c); g.restore();
}
/* a carved standing stone. lit goes from 0 to 1 */
function stone(g, k, lit, col, tall = 1) {
  const h = 30 * tall; shade(g, 3, 1, 14, 5); if (lit > 0) halo(0, -h * .6, 40, lit * .75, rgb(col).join()); inked(g, `M-11 0 Q-14 ${-h * .7} -8 ${-h - 4} Q0 ${-h - 11} 8 ${-h - 4} Q14 ${-h * .7} 11 0 Q0 5 -11 0Z`, mix('#a7aab8', col, Math.min(1, lit * 1.15)), 3.4); pd(g, `M4 2 Q8 ${-h * .6} 4 ${-h - 7} Q8 ${-h - 6} 8 ${-h - 4} Q14 ${-h * .7} 11 0 Q8 2 4 2Z`, mix('#7f8298', darker(col, .2), Math.min(1, lit * 1.15)));
  glyph(g, k, 0, -h * .58, 1, lit > .02 ? mix(darker(col, .35), '#ffffff', Math.min(1, lit * 1.3)) : k === 'sun' ? '#565273' : darker(col, .3));
}
/* a stone cat: d is where it's looking, and its eyes shine that way */
function drawCat(w) {
  const good = w.d === w.want, [dx, dy] = WAY[w.d], ey = -31, wob = Math.sin(w.turn * 18) * 2 * w.turn; at(w.x, w.y);
  const beam = () => { const len = good ? 92 : 58, q = g.createLinearGradient(dx * 8, ey + dy * 8, dx * len, ey + dy * len); q.addColorStop(0, good ? 'rgba(255,222,110,.85)' : 'rgba(190,225,255,.6)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); const px = -dy, py = dx; g.moveTo(px * 5, ey + py * 5); g.lineTo(dx * len + px * 17, ey + dy * len + py * 17); g.lineTo(dx * len - px * 17, ey + dy * len - py * 17); g.lineTo(-px * 5, ey - py * 5); g.fill(); };
  shade(g, 4, 1, 17, 6); if (w.d === 2) beam(); g.translate(wob, 0); const c = '#aeb2bb', k = '#83879a', eye = good ? '#ffd45e' : '#d6ecff', side = w.d === 1 || w.d === 3; g.save(); if (w.d === 1) g.scale(-1, 1);
  if (side) { inked(g, 'M-14 0 Q-17 -20 -4 -26 L8 -24 Q13 -10 12 0 Q0 4 -14 0Z', c); pd(g, 'M-14 0 Q-16 -10 -11 -18 Q-12 -6 -6 2 Q-11 1 -14 0Z', k); inked(g, 'M-12 -1 Q-24 -2 -22 -15 Q-21 -20 -17 -18 Q-18 -8 -10 -7Z', k, 2.6); inked(g, 'M-9 -44 L-7 -53 L0 -46 L5 -46 Q13 -40 16 -31 Q15 -26 8 -24 Q-9 -22 -11 -34Z', c); circ(g, 7, -35, 3.4, INK); circ(g, 7.6, -35.4, 2.3, eye); poly(g, [[14, -33], [18, -31], [14, -29]], INK); line(g, [[9, -28], [2, -26]], INK, 1.4); }
  else { inked(g, 'M-13 0 Q-16 -20 -7 -26 L7 -26 Q16 -20 13 0 Q0 4 -13 0Z', c); pd(g, 'M5 2 Q9 -14 5 -26 L7 -26 Q16 -20 13 0 Q9 2 5 2Z', k); inked(g, 'M-13 -40 L-13 -53 L-5 -46 L5 -46 L13 -53 L13 -40 Q15 -24 0 -23 Q-15 -24 -13 -40Z', c);
    if (w.d === 0) { for (const x of [-5.6, 5.6]) { circ(g, x, -35, 3.7, INK); circ(g, x, -35.4, 2.6, eye); } poly(g, [[-2, -30], [2, -30], [0, -27.6]], INK); for (const x of [-4, 4]) ell(g, x, -2, 4, 2.6, '#c9ccd4'); } else { inked(g, 'M-3 0 Q-7 -12 2 -17 Q9 -18 7 -23 Q14 -20 9 -13 Q2 -10 5 0Z', k, 2.6); line(g, [[-5, -40], [-5, -34]], k, 2.2); line(g, [[0, -41], [0, -34]], k, 2.2); line(g, [[5, -40], [5, -34]], k, 2.2); } }
  g.restore(); g.translate(-wob, 0); if (w.d !== 2) beam();
}
/* things lying flat: plates, paving, the warm spring, and what the lake is showing */
function puzzleFloor(on) {
  for (const b of boards) { const mx = b.x + b.c * (b.w - 1) / 2, my = b.y + b.c * (b.h - 1) / 2; if (!on(mx, my, 260)) continue;
    if (b.floor) { at(mx, my); rrect(g, -b.c * b.w / 2 - 7, -b.c * b.h / 2 - 5, b.c * b.w + 14, b.c * b.h + 14, 12, '#8b8a7c'); rrect(g, -b.c * b.w / 2 - 7, -b.c * b.h / 2 - 7, b.c * b.w + 14, b.c * b.h + 12, 12, '#b9b7a4'); for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { const [x, y] = atCell(b, i, j); at(x, y); rrect(g, -b.c / 2 + 1.6, -b.c / 2 + 1.6, b.c - 3.2, b.c - 3.2, 5, ['#d3d0bb', '#c9c6b0', '#cfcbb8'][(i * 7 + j * 5) % 3]); if ((i * 5 + j * 3) % 7 === 0) ell(g, 11, 13, 7, 4, '#a8bd78'); } }
    b.plates.forEach(([i, j], k) => { const [x, y] = atCell(b, i, j), lit = covered(b, k); at(x, y); if (lit) halo(0, 0, 44, .7); rrect(g, -20, -18, 40, 38, 6, INK); rrect(g, -17, -16, 34, 32, 4, lit ? '#e8b94e' : '#8f89a8'); rrect(g, -17, -16, 34, 4, 2, lit ? '#c9963a' : '#6f6a8c'); sunMark(g, 0, 1, 4.6, lit ? '#fff3c4' : '#4f4a6e'); }); }
  if (on(SPRING.x, SPRING.y)) { at(SPRING.x, SPRING.y); ell(g, 0, 2, 31, 22, '#8ec7dd'); ell(g, 0, 2, 26, 18, '#2f8f9d'); ell(g, -2, 0, 20, 13, '#4fc0bd'); for (let i = 0; i < 4; i++) { const q = (clock * .7 + i * .27) % 1; g.globalAlpha = 1 - q; g.strokeStyle = '#eafffb'; g.lineWidth = 1.8; g.beginPath(); g.arc([-10, 7, -2, 12][i], [-2, 5, 7, -4][i], q * 6, 0, TAU); g.stroke(); } g.globalAlpha = 1; }
  if (on(5600, SUNS.y, 200)) { at(0, 0); const lit = S.done.suns; for (let i = 0; i < 3; i++) for (const [c, w] of [[INK, 11], [lit || suns.on[i] && suns.on[i + 1] ? '#ffe08a' : '#8d88a6', 5]]) line(g, [[SUNS.xs[i] + 8, SUNS.y - 3], [SUNS.xs[i + 1] - 8, SUNS.y - 3]], c, w); }
  const lamp = LAMPS[1]; if (on(lamp.x, MIRROR.water, 160)) { const w = i => CALM ? 0 : Math.sin(clock * 1.9 + i * 1.7) * .07, a = S.done.mirror ? .32 : .74; g.globalAlpha = a; at(lamp.x, MIRROR.water + 6); g.transform(1, 0, w(9), -1, 0, 0); const q = sprite('biglamp', 0); g.drawImage(q.c, -q.ox, -q.oy, q.w, q.h); g.globalAlpha = 1; at(lamp.x, MIRROR.water + 74); halo(0, 0, 46, .8 * a / .74);
    MIRROR.xs.forEach((x, k) => { g.globalAlpha = a; at(x, MIRROR.water); g.transform(1, 0, w(k), -1, 0, 0); NOSHADE = true; stone(g, 'sun', MIRROR.want[k], '#ffc531', .8); NOSHADE = false; }); g.globalAlpha = 1; }
}
/* things standing up, so they can be sorted with everything else */
function puzzleStand(on, add) {
  for (const b of boards) { if (!on(b.x + b.c * b.w / 2, b.y + b.c * b.h / 2, 260)) continue;
    for (const [i, j] of b.posts) { const [x, y] = atCell(b, i, j); add(y + 14, () => { at(x, y); shade(g, 4, 14, 22, 8); rrect(g, -18, -8, 36, 25, 4, '#8a8777'); rrect(g, -18, -26, 36, 28, 5, '#c2bfac'); rrect(g, -14, -23, 24, 9, 3, '#d6d3c1'); line(g, [[4, 3], [-2, 14]], '#6f6c60', 2); }); }
    for (const s of b.stones) add(s.y + 15, () => { const lit = b.plates.some(q => q[0] === s.i && q[1] === s.j) && !s.go; at(s.x, s.y); shade(g, 4, 17, 22, 6); rrect(g, -22, -31, 44, 52, 7, INK); rrect(g, -19, -10, 38, 28, 4, '#8a7fb0'); rrect(g, -19, -28, 38, 31, 5, '#b8aedb'); rrect(g, -16, -26, 32, 5, 2, '#d3cbee'); sunMark(g, 0, -11, 5, lit ? '#ffe08a' : '#6a5f94'); if (lit) halo(0, -11, 34, .6); }); }
  SINGERS.forEach((q, k) => { if (on(q.x, q.y)) add(q.y, () => { at(q.x, q.y); const kept = !S.done.sing && song.demo < 0 && TUNE.indexOf(k) < song.got ? .55 : S.done.sing ? .45 : 0; stone(g, q.g, song.bad > 0 ? 0 : Math.max(song.glow[k], kept), q.c, 1.1); }); });
  MIRROR.xs.forEach((x, k) => { if (on(x, MIRROR.y)) add(MIRROR.y, () => { at(x, MIRROR.y); stone(g, 'sun', mirror.on[k] || S.done.mirror && MIRROR.want[k] ? 1 : 0, '#ffc531', .8); }); });
  SUNS.xs.forEach((x, k) => { if (on(x, SUNS.y)) add(SUNS.y, () => { at(x, SUNS.y); stone(g, 'sun', suns.on[k] || S.done.suns ? 1 : 0, '#ffc531', .95); }); });
  for (const w of cats) if (on(w.x, w.y, 110)) add(w.y, () => drawCat(w));
}
function puzzleLights(L) {
  if (hero.x > 6700) { for (const b of boards) if (b.x > 6700) { for (const s of b.stones) L(s.x, s.y - 10, 84, .62); for (const [i, j] of b.plates) { const [x, y] = atCell(b, i, j); L(x, y, 70, .6); } } if (!doorOpen()) L(door.x, door.y - 26, 90, .75); return; }
  SINGERS.forEach((q, k) => L(q.x, q.y - 18, 60, .35 + song.glow[k] * .6)); if (!S.done.mirror) L(LAMPS[1].x, MIRROR.water + 74, 64, .75); MIRROR.xs.forEach((x, k) => { if (mirror.on[k]) L(x, MIRROR.y - 16, 60, .8, .2); if (MIRROR.want[k]) L(x, MIRROR.water + 16, 56, .75); }); SUNS.xs.forEach((x, k) => { if (suns.on[k]) L(x, SUNS.y - 16, 60, .8, .2); }); for (const w of cats) L(w.x + WAY[w.d][0] * 30, w.y - 30 + WAY[w.d][1] * 30, 62, .7);
}
resetPuzzles();
