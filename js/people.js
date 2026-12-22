'use strict';
/* people.js: draws every person, animal and creature, live, every frame.
   Directions: 0 down, 1 left, 2 up, 3 right. (0,0) is between the feet. */

const inked = (g, d, c, w = 3) => { const p = P2(d); g.strokeStyle = INK; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(p); g.fillStyle = c; g.fill(p); };
const inkCirc = (g, x, y, r, c, w = 3) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.strokeStyle = INK; g.lineWidth = w; g.stroke(); g.fillStyle = c; g.fill(); };
const inkEll = (g, x, y, rx, ry, c, rot = 0, w = 3) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.strokeStyle = INK; g.lineWidth = w; g.stroke(); g.fillStyle = c; g.fill(); };
const limb = (g, x0, y0, x1, y1, w, c) => { g.lineCap = 'round'; line(g, [[x0, y0], [x1, y1]], INK, w + 3); line(g, [[x0, y0], [x1, y1]], c, w); g.lineCap = 'butt'; };

function drawChar(g, L, dir, ph, o = {}) {
  const k = L.size || 1, side = dir === 1 || dir === 3, up = dir === 2, w = o.walk || 0, t = o.t || 0, seed = L.seed || 0;
  const s = Math.sin(ph) * w, lift = Math.abs(Math.cos(ph)) * 2 * w, br = Math.sin(t * 2.3 + seed) * .5, top = L.top || '#4a8fc0', dk = darker(top, .24), skin = L.skin || '#f2c49b';
  g.save(); g.scale((dir === 1 ? -1 : 1) * k, k);
  if (!o.swim) {
    if (!o.noShade) shade(g, 2, 1, 14, 5);
    const boot = L.boot || '#5a3f4a', leg = L.leg || '#4b4a72';
    if (side) { limb(g, 0, -11, -s * 7, -1 - Math.max(0, -s) * 3, 5.4, darker(leg, .2)); limb(g, 0, -11, s * 7, -1 - Math.max(0, s) * 3, 5.4, leg); ell(g, s * 7 + 1.4, -1.4 - Math.max(0, s) * 3, 4.6, 2.8, boot); ell(g, -s * 7 + 1.4, -1.4 - Math.max(0, -s) * 3, 4.6, 2.8, boot); }
    else for (const q of [-1, 1]) { const y = -1 - Math.max(0, s * q) * 4; limb(g, q * 5, -11, q * 5, y, 5.6, leg); ell(g, q * 5, y - .4, 4.2, 3, boot); }
  }
  g.translate(0, -lift + (o.swim ? 24 : 0));
  if (o.swim) { g.save(); g.beginPath(); g.rect(-60, -90, 120, 68); g.clip(); }
  if (L.cape && !up) inked(g, 'M-10 -30 Q-17 -12 -15 -5 Q0 -1 15 -5 Q17 -12 10 -30Z', darker(L.cape, .2));
  const arm = (x, a, c) => { g.save(); g.translate(x, -27); g.rotate(a); limb(g, 0, 0, 0, 12, 5.4, c); circ(g, 0, 13, 3.1, skin); g.restore(); };
  const swing = o.swing, hold = o.hold;
  const holdStick = (x, a) => { g.save(); g.translate(x, -27); g.rotate(a); limb(g, 0, 0, 0, 12, 5.4, top); g.translate(0, 13); g.rotate(-1.9); limb(g, 0, 4, 0, -22, 3.4, '#a87848'); if (hold === 'lit') { ell(g, 0, -24, 5, 6, '#ff7a3a'); ell(g, 0, -24.5, 2.8, 4, '#ffe08a'); } g.restore(); g.save(); g.translate(x, -27); g.rotate(a); circ(g, 0, 13, 3.3, skin); g.restore(); };
  const aL = side ? -s * .9 : .22 + s * .45, aR = side ? s * .9 : -.22 + s * .45, sw = swing != null ? lerp(-2.4, .9, smooth(swing)) : null;
  if (up && hold) holdStick(11, sw != null ? -sw - 1.2 : -.3 + s * .3);
  if (side) arm(-2, aL, dk);
  if (up) { arm(-11, aL, top); if (!hold) arm(11, aR, dk); }
  /* body */
  g.save(); if (side) g.scale(.84, 1);
  if (L.skirt) { inked(g, 'M-9 -31 Q-12 -20 -15 -6 Q0 -1 15 -6 Q12 -20 9 -31 Q0 -34 -9 -31Z', top); pd(g, 'M3 -32.5 Q9 -32 9 -31 Q12 -20 15 -6 Q10 -4 6 -3.6 Q8 -20 3 -32.5Z', dk); }
  else { inked(g, 'M-10 -30 Q-13 -14 -11.5 -9 Q0 -6 11.5 -9 Q13 -14 10 -30 Q0 -34 -10 -30Z', top); pd(g, 'M4 -32 Q10 -31 10 -30 Q13 -14 11.5 -9 Q8 -7.8 5 -7.4 Q8 -18 4 -32Z', dk); if (!L.nobelt) { pd(g, 'M-12 -14.4 Q0 -11.4 12 -14.4 L11.8 -11.4 Q0 -8.4 -11.9 -11.4Z', L.belt || '#6b4a3c'); if (!up) rect(g, side ? 5 : -2, -13.4, 4.4, 4, '#ffd45e'); } }
  if (L.apron && !up) pd(g, side ? 'M3 -28 L11 -27 L12.5 -8 L4 -7Z' : 'M-6.5 -28 L6.5 -28 L9 -7.4 Q0 -4 -9 -7.4Z', L.apron);
  if (L.vest) { if (!up) { pd(g, 'M-10 -30 Q-13 -14 -11.5 -9 L-5 -8 L-4 -31Z', L.vest); pd(g, 'M10 -30 Q13 -14 11.5 -9 L5 -8 L4 -31Z', darker(L.vest, .2)); } else pd(g, 'M-10 -30 Q-13 -14 -11.5 -9 Q0 -6 11.5 -9 Q13 -14 10 -30 Q0 -34 -10 -30Z', L.vest); }
  if (L.collar && !up) { rect(g, side ? 2 : -3.4, -31, 7, 3, '#fff'); }
  if (L.pack) { if (up) { inked(g, 'M-13 -36 Q0 -42 13 -36 L14 -12 Q0 -7 -14 -12Z', L.pack); rect(g, -8, -24, 16, 9, darker(L.pack, .2)); limb(g, -13, -39, 13, -39, 5, '#ffcb45'); } else if (side) { inked(g, 'M-22 -36 Q-14 -40 -9 -34 L-9 -12 Q-16 -8 -23 -13Z', L.pack); limb(g, -16, -39, -16, -40, 6, '#ffcb45'); } else { limb(g, -15, -37, 15, -37, 5, '#ffcb45'); } }
  g.restore();
  if (L.cape && up) inked(g, 'M-11 -31 Q-17 -12 -15 -5 Q0 -1 15 -5 Q17 -12 11 -31 Q0 -35 -11 -31Z', L.cape);
  if (!side && !up) { arm(-11, aL, top); if (hold) holdStick(11, sw != null ? sw + .4 : -.35 + s * .3); else arm(11, aR, dk); }
  if (side) { if (hold) holdStick(1, sw != null ? sw : -.45 + s * .5); else arm(1, aR, top); }
  if (L.scarf) { inkEll(g, 0, -30.5, side ? 8.6 : 10, 4, L.scarf, 0, 2.4); if (up || side) { g.save(); g.translate(side ? -8 : 4, -30); g.rotate((side ? 1.15 : .15) + Math.sin(t * 5 + seed) * .12 + (side ? w * .35 : 0)); inked(g, 'M-3 0 L4 0 L5 15 L-4 14Z', L.scarf, 2.4); rect(g, -3.6, 9, 8, 2.4, lighter(L.scarf, .5)); g.restore(); } else { inked(g, 'M3 -29 L9 -28 L9 -16 L3 -17Z', L.scarf, 2.4); } }

  /* head */
  g.translate(0, -43 + br); if (L.sp === 'frog') headFrog(g, L, side, up, t); else if (L.sp === 'mole') headMole(g, L, side, up, t); else headHuman(g, L, side, up, t, o);
  if (o.swim) g.restore();
  g.restore();
}
function eyes(g, L, side, t, o = {}) {
  const blink = Math.sin(t * .9 + (L.seed || 0) * 3) > .985 || o.sleep;
  const e = (x, y) => { if (blink) line(g, [[x - 2, y], [x + 2, y]], INK, 1.8); else { ell(g, x, y, 1.9, 2.6, INK); circ(g, x - .6, y - .9, .8, '#fff'); } };
  if (side) e(7, .6); else { e(-4.8, .8); e(4.8, .8); }
}
function headHuman(g, L, side, up, t, o) {
  const h = L.hair || '#6b4030', hs = L.hs || 'short', skin = L.skin || '#f2c49b', hd = darker(h, .25);
  if (hs === 'long' ) inked(g, side ? 'M-13 -4 Q-17 10 -14 17 Q-6 19 0 14 L2 -4Z' : 'M-14 -4 Q-17 10 -14 17 Q0 21 14 17 Q17 10 14 -4Z', hd);
  if (hs === 'pigtails') { if (side) inkEll(g, -13, 6, 4.6, 8, h, .2); else { inkEll(g, -14.5, 6, 4.4, 8, h, .3); inkEll(g, 14.5, 6, 4.4, 8, h, -.3); } }
  if (hs === 'bun') inkCirc(g, side ? -8 : 0, -14, 6.4, h);
  if (hs === 'curly') for (let i = 0; i < 9; i++) { const a = Math.PI * (.82 + i / 8 * 1.36); inkCirc(g, Math.cos(a) * 12.4, Math.sin(a) * 11.4 + 1, 5.6, h, 2.4); }
  inkCirc(g, 0, 0, 13, skin); if (!up) { g.save(); g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.clip(); ell(g, 9, 7, 9, 12, alpha(darker(skin, .4), .22), .5); g.restore(); }
  if (up) { if (hs !== 'bald') { circ(g, 0, -.4, 13, h); ell(g, -4, -5, 6, 4, lighter(h, .16), -.5); if (hs === 'short' || hs === 'spiky') pd(g, 'M-9 9 Q0 14 9 9 Q7 13 0 13.4 Q-7 13 -9 9Z', skin); } else pd(g, 'M-13 0 Q-12 10 0 12 Q12 10 13 0 Q8 6 0 6 Q-8 6 -13 0Z', h); }
  else {
    ell(g, side ? 3 : -8.4, 5, 2.8, 1.8, 'rgba(240,110,100,.4)'); if (!side) ell(g, 8.4, 5, 2.8, 1.8, 'rgba(240,110,100,.4)');
    eyes(g, L, side, t, o); if (side) pd(g, 'M12 1 Q16 3.4 12 5.4Z', skin, INK, 1.4); g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); if (o.talk && Math.sin(t * 18) > 0) { ell(g, side ? 8 : 0, 7, 2.2, 2, '#8c3a45'); } else { g.arc(side ? 8 : 0, 5, 2.8, .4, Math.PI - .4); g.stroke(); }
    if (L.beard) { inked(g, side ? 'M-1 4 Q2 7 6 6 L11 7 Q12 18 3 18 Q-4 14 -1 4Z' : 'M-12 2 Q-8 7 -3 6 Q0 5 3 6 Q8 7 12 2 Q14 16 0 19 Q-14 16 -12 2Z', L.beard, 2.2); line(g, side ? [[7, 9], [10, 9]] : [[-2.4, 9.4], [2.4, 9.4]], INK, 1.5); }
    if (L.tash) inked(g, side ? 'M4 4 Q9 2 13 5 Q9 8 4 6Z' : 'M-8 6 Q-4 2 0 4.4 Q4 2 8 6 Q4 8 0 6 Q-4 8 -8 6Z', L.tash, 1.8);
    if (hs !== 'bald') { const d = side ? 'M12.6 -4 C11 -18 -14 -18 -14 0 C-14 7 -10 10 -7 9 C-7 2 -4 -3 2 -5 C6 -6 9 -6 12.6 -4Z' : 'M-13.6 1 C-15.4 -17.4 15.4 -17.4 13.6 1 C11 -5 8 -8 3 -8.6 C-2 -5 -9 -5 -13.6 1Z'; pd(g, d, h); pd(g, side ? 'M-9 -9 Q-3 -14 5 -12 Q-2 -11 -9 -5Z' : 'M-9 -7 Q-6 -13 2 -13 Q-5 -10 -9 -4Z', lighter(h, .2)); }
    else { ell(g, -5, -7, 4, 2.4, 'rgba(255,255,255,.4)', -.5); if (!side) { ell(g, -12.4, 1, 3, 5, h); ell(g, 12.4, 1, 3, 5, h); } else ell(g, -10, 2, 4.4, 6, h); }
  }
  if (hs === 'spiky') for (const [x, a] of [[-8, -.6], [-2, -.15], [5, .3]]) { g.save(); g.translate(x, -11); g.rotate(a); inked(g, 'M-4 3 L0 -8 L4 3Z', h, 2.2); g.restore(); }
  if (L.leaf) { g.save(); g.translate(side ? -5 : 7, -12); g.rotate(.5); inkEll(g, 0, -2, 5.6, 2.8, '#7cc05a', -.6, 1.8); g.restore(); }
  if (L.glasses && !up) { g.strokeStyle = L.glasses; g.lineWidth = 1.8; for (const x of side ? [7] : [-5, 5]) { g.beginPath(); g.arc(x, 1, 4.2, 0, TAU); g.stroke(); } if (!side) line(g, [[-1, 1], [1, 1]], L.glasses, 1.6); else line(g, [[3, 1], [-6, 0]], L.glasses, 1.4); }
  const c = L.hatc || '#c14f52', c2 = darker(c, .25);
  switch (L.hat) {
    case 'straw': inkEll(g, 0, -7, 19, 5.4, c); inked(g, 'M-10 -8 Q-9 -20 0 -20 Q9 -20 10 -8 Q0 -5 -10 -8Z', c); pd(g, 'M-10.4 -11 Q0 -8 10.4 -11 L10 -8 Q0 -5 -10 -8Z', L.band || '#d8584a'); break;
    case 'cap': inked(g, 'M-13.6 -4 C-14 -19 14 -19 13.6 -4 Q0 -9 -13.6 -4Z', c); if (side) inkEll(g, 14, -5, 6, 2.4, c2, .1, 2.2); else if (!up) inkEll(g, 0, -5, 9, 3, c2, 0, 2.2); break;
    case 'beanie': inked(g, 'M-14 -3 C-15 -20 15 -20 14 -3 Q0 -8 -14 -3Z', c); inked(g, 'M-14.6 -3 Q0 -9 14.6 -3 L14 -8 Q0 -14 -14 -8Z', lighter(c, .5), 2); inkCirc(g, 0, -18, 4, lighter(c, .6), 2.2); break;
    case 'captain': inked(g, 'M-15 -9 Q-16 -20 0 -20 Q16 -20 15 -9 Q0 -13 -15 -9Z', '#fff'); inked(g, 'M-13 -5 Q0 -10 13 -5 L13.6 -9.4 Q0 -14 -13.6 -9.4Z', c, 2); if (!up) { inked(g, side ? 'M6 -6 L17 -3 L12 -1Z' : 'M-8 -5.6 Q0 -1 8 -5.6 Q0 -8.6 -8 -5.6Z', c2, 2); circ(g, side ? 8 : 0, -13, 2.4, '#ffd45e'); } break;
    case 'cook': inked(g, 'M-11 -7 L-11 -14 C-19 -17 -13 -27 -6 -24 C-2 -30 5 -30 7 -24 C15 -26 18 -16 11 -14 L11 -7 Q0 -11 -11 -7Z', '#fff'); line(g, [[-10, -11], [10, -11]], '#d8d3e0', 1.6); break;
    case 'top': inked(g, 'M-10 -8 L-11 -27 Q0 -30 11 -27 L10 -8Z', c); inkEll(g, 0, -8, 16, 4, c); pd(g, 'M-10 -14 Q0 -11 10 -14 L10 -10 Q0 -7 -10 -10Z', L.band || '#ffcb45'); break;
    case 'wide': inkEll(g, 0, -7, 21, 6, c); inked(g, 'M-10 -8 Q-7 -28 6 -26 Q3 -20 10 -8 Q0 -5 -10 -8Z', c); pd(g, 'M-10 -11 Q0 -8 9.4 -11 L10 -8 Q0 -5 -10 -8Z', L.band || '#ffcb45'); break;
    case 'kerchief': inked(g, 'M-14 1 C-15 -18 15 -18 14 1 Q8 -7 0 -8 Q-8 -7 -14 1Z', c); for (const [x, y] of [[-8, -8], [0, -12], [8, -8]]) circ(g, x, y, 1.3, '#fff'); break;
    case 'bow': for (const q of [-1, 1]) inkEll(g, q * 5 + (side ? -4 : 0), -14, 5, 3.6, c, q * .5, 2.2); circ(g, side ? -4 : 0, -14, 2.2, c2); break;
    case 'hood': inked(g, up ? 'M-15 12 C-19 -22 19 -22 15 12 Q0 18 -15 12Z' : side ? 'M10 -8 C8 -21 -18 -20 -15 10 Q-9 16 -4 12 C-7 2 -2 -7 10 -8Z' : 'M-15 11 C-20 -23 20 -23 15 11 L10 9 C14 -13 -14 -13 -10 9Z', c); break;
  }
}
function headFrog(g, L, side, up, t) {
  const c = L.skin; for (const x of side ? [3] : [-8, 8]) { inkCirc(g, x, -9, 6, c); if (!up) { circ(g, x + (side ? 1.6 : 0), -9.4, 4, '#fff7d8'); if (Math.sin(t * .8 + (L.seed || 0)) > .98) line(g, [[x - 4, -9], [x + 4, -9]], INK, 2); else ell(g, x + (side ? 2.6 : 0), -9, 2.6, 1.8, INK); } }
  inkEll(g, 0, 1, 16, 10.6, c); ell(g, 4, 6, 11, 5, alpha(darker(c, .3), .3)); if (!up) { ell(g, 0, 5, 11, 4.6, L.belly || '#dff0a8'); g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); if (side) { g.moveTo(15, 0); g.quadraticCurveTo(6, 6, -2, 1); } else { g.moveTo(-12, 0); g.quadraticCurveTo(0, 6.4, 12, 0); } g.stroke(); ell(g, side ? 2 : -11, 3.4, 2.4, 1.6, 'rgba(240,110,100,.5)'); }
  if (L.hat === 'lily') { inkEll(g, 0, -13, 13, 4, '#5c9a50', 0, 2.2); for (let i = 0; i < 5; i++) ell(g, 5 + Math.cos(i * 1.256) * 3.4, -17 + Math.sin(i * 1.256) * 2.4, 3, 2, '#ffb3cd', i); circ(g, 5, -17, 1.6, '#ffd45e'); }
  if (L.hat === 'top') { g.save(); g.translate(0, -4); inked(g, 'M-7 -10 L-8 -24 Q0 -26 8 -24 L7 -10Z', L.hatc); inkEll(g, 0, -10, 12, 3, L.hatc); g.restore(); }
}
function headMole(g, L, side, up, t) {
  const c = L.skin; inkCirc(g, 0, 0, 13, c); if (!up) { inkEll(g, side ? 10 : 0, 4, side ? 8 : 8.4, 5.4, lighter(c, .22), 0, 2.2); inkCirc(g, side ? 17 : 0, 2, 3.4, '#ff9aa8', 2); circ(g, side ? 16 : -1, 1, 1, '#fff'); g.strokeStyle = '#d9e4f0'; g.lineWidth = 2; for (const x of side ? [5] : [-6, 6]) { circ(g, x, -3, 3.8, 'rgba(180,225,240,.85)'); g.beginPath(); g.arc(x, -3, 4, 0, TAU); g.stroke(); circ(g, x, -3, 1.4, INK); } rect(g, side ? 12 : -2.2, 8, 4.4, 3, '#fff'); }
  if (L.hat === 'hard') { inked(g, 'M-14 -5 C-15 -22 15 -22 14 -5 Q0 -10 -14 -5Z', '#ffc83a'); inkEll(g, side ? 4 : 0, -6, 16, 3.2, '#ffc83a', 0, 2.2); rect(g, -2, -19, 4, 10, '#e5a32a'); if (!up) { inkCirc(g, side ? 9 : 0, -12, 3.6, '#fffbe0', 2); } }
}

/* Everybody's outfits. */
const LOOK = {
  hero: { skin: '#f0bf96', hair: '#7a4a2f', hs: 'spiky', top: '#2f7f95', leg: '#e8dcc3', boot: '#6b4438', scarf: '#ffb52e', leaf: 1 },
  nan: { skin: '#e8b48c', hair: '#e9e4ea', hs: 'bun', top: '#8a4f7d', skirt: 1, scarf: '#d98aa0', glasses: '#ffd87a' },
  marta: { skin: '#f5caa4', hair: '#c96a3a', hs: 'bob', top: '#d8584a', skirt: 1, apron: '#fff6e6', hat: 'cook', size: 1.08 },
  ziggy: { skin: '#a9714b', hair: '#2f2a3d', hs: 'curly', top: '#4f9a7a', leg: '#7d64ab', pack: '#c1743f', hat: 'cap', hatc: '#ffb52e' },
  ambrose: { skin: '#e9bd98', hair: '#b9b4bd', hs: 'bald', top: '#35344f', skirt: 1, collar: 1, glasses: '#8a90ad', size: 1.04 },
  hob: { skin: '#d79a6b', hair: '#5d3b30', hs: 'short', top: '#e0a03c', leg: '#4d6a8f', beard: '#5d3b30', size: 1.14, belt: '#7a4a38' },
  percival: { skin: '#f3d0b4', hair: '#e5b65c', hs: 'long', top: '#7d64ab', leg: '#3b3a5c', hat: 'wide', hatc: '#5c4687', band: '#ff8fb0' },
  mayor: { skin: '#f0bd9a', hair: '#8a5a45', hs: 'short', top: '#a83b5f', leg: '#3b3a5c', tash: '#8a5a45', hat: 'top', hatc: '#3b3a5c', size: .92, vest: '#ffcb45' },
  juno: { skin: '#8f5d40', hair: '#33283d', hs: 'pigtails', top: '#ffcb45', skirt: 1, size: .8 },
  tam: { skin: '#e2ad86', hair: '#d9d6dc', hs: 'bald', top: '#6f8f56', leg: '#80655a', beard: '#e9e6ea', hat: 'cap', hatc: '#80655a' },
  finn: { skin: '#f3cda8', hair: '#d9673a', hs: 'spiky', top: '#5f8f6a', leg: '#80655a', size: .82 },
  tom: { skin: '#8f5d40', hair: '#33283d', hs: 'short', top: '#5f9fc4', leg: '#6b4a3c', size: 1.06 },
  wren: { skin: '#f3cda8', hair: '#8f4f3a', hs: 'long', top: '#fff0d8', leg: '#8f7a5a', apron: '#7fb0dc', hat: 'kerchief', hatc: '#417bb8' },
  dot: { skin: '#e8b48c', hair: '#4b3340', hs: 'bun', top: '#4fa06a', skirt: 1, hat: 'straw', hatc: '#f2cc6a' },
  barnaby: { skin: '#f0b08c', hair: '#b35f3a', hs: 'short', top: '#c4574a', leg: '#4d6a8f', hat: 'straw', hatc: '#e6b954', band: '#4d6a8f', tash: '#b35f3a', size: 1.08 },
  grizzelda: { skin: '#e6bca0', hair: '#f2eef6', hs: 'long', top: '#4d6a9f', skirt: 1, hat: 'beanie', hatc: '#e4574a', scarf: '#ffcb45', size: 1.1 },
  ollie: { skin: '#c98d64', hair: '#4b3340', hs: 'short', top: '#e4574a', leg: '#3b4d72', hat: 'beanie', hatc: '#33898c', scarf: '#9ad6cc', size: .84 },
  fernsby: { skin: '#b97f5a', hair: '#e9e4ea', hs: 'curly', top: '#8f7a4a', leg: '#5d4a40', glasses: '#ffe08a', vest: '#5f7a4a' },
  tilly: { skin: '#8f5d40', hair: '#33283d', hs: 'curly', top: '#ff8b72', skirt: 1, size: .74, hat: 'bow', hatc: '#9ad6cc' },
  ash: { skin: '#b0764f', hair: '#7a7486', hs: 'bun', top: '#5a4452', leg: '#33283d', apron: '#a5714a', size: 1.12 },
  cole: { skin: '#d8a07a', hair: '#33283d', hs: 'spiky', top: '#96604a', leg: '#4b3340', apron: '#6b4a3c', size: .94 },
  mudge: { sp: 'frog', skin: '#7fb85f', top: '#7d5a86', skirt: 1, hat: 'lily', scarf: '#e0a03c' }, ribbert: { sp: 'frog', skin: '#5fa67c', belly: '#ffe9a8', top: '#d8584a', leg: '#3b3a5c', hat: 'top', hatc: '#33283d', size: .92 },
  frogA: { sp: 'frog', skin: '#a5c25a', top: '#417bb8', leg: '#3b3a5c', size: .84 }, frogB: { sp: 'frog', skin: '#6cae8f', belly: '#f7e2b0', top: '#e0a03c', skirt: 1, size: .86 },
  odalys: { skin: '#7d4f38', hair: '#33283d', hs: 'long', top: '#33506f', leg: '#e8dcc3', hat: 'captain', hatc: '#33506f', scarf: '#e4574a', size: 1.12 },
  wick: { skin: '#f3d0b4', hair: '#d8c27a', hs: 'short', top: '#ffcb45', leg: '#4d567a', size: 1.1, scarf: '#417bb8' }, kipper: { skin: '#d79a6b', hair: '#e9e6ea', hs: 'short', top: '#4a8a8f', leg: '#80655a', beard: '#e9e6ea', hat: 'beanie', hatc: '#d8584a' },
  sandy: { skin: '#e8b48c', hair: '#ffd87a', hs: 'pigtails', top: '#4fb0b0', leg: '#ff8b72', size: .78, hat: 'cap', hatc: '#fff0d8' }, oona: { skin: '#a9714b', hair: '#5d3b30', hs: 'bun', top: '#417bb8', skirt: 1, apron: '#fff0d8' },
  bram: { sp: 'mole', skin: '#7a6673', top: '#d8743c', leg: '#4d567a', hat: 'hard', vest: '#ffb52e' },
  stranger: { skin: '#cfd6ea', hair: '#aab4d6', hs: 'spiky', top: '#7f8bb5', leg: '#aab4d6', scarf: '#e3e8ff', hat: 'hood', hatc: '#8f9ac4' },
  isolde: { skin: '#f3cda8', hair: '#2f6f7a', hs: 'bob', top: '#33283d', leg: '#33283d', apron: '#e9d6b4', hat: 'cap', hatc: '#d8584a' }, pippin: { skin: '#f0b08c', hair: '#e9e4ea', hs: 'bald', top: '#8fae4a', leg: '#6b4a3c', vest: '#c4574a', tash: '#e9e4ea' },
  bea: { skin: '#a9714b', hair: '#33283d', hs: 'short', top: '#fff0d8', leg: '#8f7a5a', hat: 'wide', hatc: '#f2e2b0', band: '#33283d' }, pell: { skin: '#f2c49b', hair: '#4b3340', hs: 'short', top: '#417bb8', leg: '#33506f', hat: 'cap', hatc: '#33506f', pack: '#a5714a' },
};
Object.keys(LOOK).forEach((k, i) => LOOK[k].seed = i * 1.7);

/* ---------- creatures ---------- */
function drawGrumble(g, t, o = {}) {
  const k = o.size || 1, hop = o.walk ? Math.abs(Math.sin(t * 9)) * 5 : Math.sin(t * 2.4) * .6, c = o.frozen ? '#a8d8ec' : o.friend ? '#8fae7f' : o.c || '#75679a', d = darker(c, .3);
  shade(g, 2, 1, 17 * k, 6 * k); g.save(); g.scale(k * (o.face < 0 ? -1 : 1), k); g.translate(0, -hop);
  for (const q of [-1, 1]) { g.save(); g.translate(q * 9, -31); g.rotate(q * .5 + Math.sin(t * 3) * .06); inkEll(g, 0, -7, 4.4, 9, o.frozen ? '#c9ecf7' : '#7fae55'); g.restore(); }
  ell(g, -7, -1, 5, 3.4, INK); ell(g, 7, -1, 5, 3.4, INK); inked(g, 'M-16 -8 C-20 -30 -10 -37 0 -37 C10 -37 20 -30 16 -8 C13 0 -13 0 -16 -8Z', c); pd(g, 'M7 -35 C16 -33 19 -26 16 -8 C14 -2 8 -2 4 -2 C12 -12 12 -26 7 -35Z', d); ell(g, -6, -27, 5, 3.4, lighter(c, .35), -.5);
  const ax = o.wind ? -1.9 : .5; g.save(); g.translate(14, -18); g.rotate(ax); limb(g, 0, 0, 8, 2, 4.4, c); if (!o.friend && !o.egg) { g.translate(9, 2); limb(g, 0, 2, 2, -17, 3.4, '#a5744f'); inkEll(g, 2, -20, 5, 6.4, '#d9a469', .1, 2.4); } g.restore(); limb(g, -14, -17, -19, -10, 4.4, c);
  if (o.sleep) { for (const x of [-5, 7]) line(g, [[x - 3, -20], [x + 3, -20]], INK, 2); } else { for (const x of [-4, 7]) { ell(g, x, -20, 4.2, 4.8, '#fff7d8'); ell(g, x + 1.2, -19.4, 2, 2.6, INK); } if (o.friend) { line(g, [[-9, -28], [-2, -29]], INK, 2.4); line(g, [[4, -29], [11, -28]], INK, 2.4); } else { line(g, [[-10, -28], [0, -23.6]], INK, 3); line(g, [[4, -23.6], [13, -28]], INK, 3); } }
  if (o.friend) { g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(1, -12, 4, .2, Math.PI - .2); g.stroke(); } else { pd(g, 'M-5 -10 Q1 -15 8 -10', 0, INK, 2.2); poly(g, [[-3, -11], [0, -12.4], [-1, -8]], '#fff'); }
  if (o.crown) { inked(g, 'M-10 -35 L-12 -47 L-5 -41 L0 -50 L5 -41 L12 -47 L10 -35Z', '#ffd45e', 2.6); }
  g.restore();
}
function drawGoose(g, t, o = {}) { // Gerald. He is very large.
  const br = Math.sin(t * 1.6) * 1.5, f = o.flap ? Math.sin(t * 7) : 0; g.save(); g.scale(o.face < 0 ? -1 : 1, 1); if (!o.flap) shade(g, 6, 2, 72, 22);
  if (o.flap) { g.save(); g.translate(-10, -56); g.scale(1, f * .9 + .2); inked(g, 'M-30 0 C-50 -50 -40 -110 10 -130 C30 -90 40 -40 34 0Z', '#dfe5ee'); g.restore(); }
  if (!o.flap) for (const x of [-16, 14]) { limb(g, x, -14, x, -3, 6, '#f08a3c'); ell(g, x + 5, -2, 11, 4.4, '#f08a3c'); }
  inked(g, 'M-70 -52 C-78 -62 -88 -62 -96 -72 C-84 -76 -70 -74 -60 -70 C-30 -88 20 -86 44 -64 C62 -44 50 -14 8 -9 C-34 -6 -62 -24 -70 -52Z', '#f7f8fb', 4); pd(g, 'M-68 -46 C-40 -22 20 -16 54 -44 C52 -20 32 -11 8 -9 C-34 -6 -60 -22 -68 -46Z', '#c9d2e2');
  g.save(); g.translate(0, br * .4); inked(g, 'M26 -58 C44 -66 44 -100 42 -118 C42 -146 78 -148 80 -120 C80 -106 70 -100 68 -90 C66 -70 62 -50 40 -42 C26 -40 20 -52 26 -58Z', '#ffffff', 4); pd(g, 'M60 -100 C58 -80 54 -56 34 -46 C44 -42 62 -50 68 -90 C70 -100 78 -104 80 -118 C76 -108 64 -108 60 -100Z', '#cfd7e6'); pd(g, 'M44 -92 Q56 -86 69 -92 L68 -83 Q56 -78 43 -84Z', '#e4574a'); inkCirc(g, 57, -80, 5, '#ffd45e', 2.4);
  if (o.honk) { inked(g, 'M76 -128 L106 -132 L78 -119Z', '#f59a3c'); inked(g, 'M76 -118 L102 -106 L74 -111Z', '#e07f2c'); } else { inked(g, 'M76 -128 Q92 -128 105 -117 Q90 -112 76 -112Z', '#f59a3c'); line(g, [[78, -118], [100, -117]], '#b85f22', 2); }
  circ(g, 68, -123, 3.6, INK); circ(g, 67, -124.4, 1.2, '#fff'); if (!o.friend) line(g, [[61, -132], [73, -128]], INK, 4); g.restore();
  g.save(); g.translate(-8, -56); if (o.flap) { g.scale(1, f); inked(g, 'M-34 0 C-60 -50 -60 -120 -6 -150 C20 -100 34 -40 30 0Z', '#ffffff', 4); for (let i = 0; i < 4; i++) line(g, [[-28 + i * 13, -10], [-34 + i * 13, -70 - i * 8]], '#c9d2e2', 3); } else { g.rotate(br * .008); inked(g, 'M34 -6 C20 -22 -30 -22 -62 -6 C-70 0 -74 6 -80 8 C-50 20 -14 24 10 20 C30 16 40 6 34 -6Z', '#ffffff', 3.4); for (const [a, b] of [[-54, 4], [-36, 8], [-18, 9]]) line(g, [[a, b], [a + 26, b - 5]], '#c9d2e2', 3); } g.restore(); g.restore();
}
const CRIT = {
  dog(g, t, o) { const w = o.walk ? Math.sin(t * 12) * 4 : 0; shade(g, 0, 1, 16, 5); for (const [x, q] of [[-9, 1], [-6, -1], [7, -1], [10, 1]]) limb(g, x, -8, x + w * q, -1, 4, '#d99a5a'); g.save(); g.translate(-13, -15); g.rotate(-.9 + Math.sin(t * 13) * .4); limb(g, 0, 0, -9, 0, 4, '#e8b06c'); g.restore(); inkEll(g, 0, -13, 14, 8, '#e8b06c'); ell(g, -3, -16, 7, 3.4, '#fff0d8'); inkCirc(g, 12, -22, 8.4, '#e8b06c'); inkEll(g, 7, -23, 3.4, 7, '#a5663c', .3, 2.4); inkEll(g, 18.6, -19.4, 5, 3.8, '#fff0d8', 0, 2.2); circ(g, 22.4, -21, 2, INK); circ(g, 14.4, -24.4, 1.7, INK); if (o.happy) ell(g, 19, -14.6, 2.2, 3.4, '#ff7a8a'); rect(g, 5, -17, 9, 3, '#e4574a'); },
  cat(g, t) { shade(g, 0, 1, 11, 4); g.save(); g.translate(-9, -6); g.rotate(Math.sin(t * 2) * .3); limb(g, 0, 0, -6, -11, 3.4, '#4b4560'); g.restore(); inkEll(g, 0, -8, 9, 8, '#5d5678'); inkCirc(g, 4, -19, 7.4, '#5d5678'); inked(g, 'M-2 -23 L-1 -31 L4 -26Z M5 -26 L10 -31 L10 -22Z', '#5d5678', 2.2); ell(g, 5, -8, 4, 5, '#fff0d8'); for (const x of [2, 8]) ell(g, x, -20, 1.6, Math.sin(t * .7) > .9 ? .5 : 2.2, '#ffe08a'); },
  chicken(g, t, o) { const p = o.peck ? 6 : 0; shade(g, 0, 1, 10, 3.6); for (const x of [-3, 3]) line(g, [[x, -5], [x + (o.walk ? Math.sin(t * 16 + x) * 3 : 0), 0]], '#e08a2c', 2.4); inked(g, 'M-14 -18 Q-10 -12 -6 -14 Q0 -18 5 -14 Q12 -6 3 -3 Q-10 -2 -14 -18Z', o.angry ? '#ffd9c9' : '#fffaf0', 2.6); g.save(); g.translate(p * .5, p); inkCirc(g, 7, -19, 5.4, o.angry ? '#ffd9c9' : '#fffaf0', 2.6); for (const x of [4, 7, 10]) circ(g, x, -25, 2.2, '#e4443f'); poly(g, [[12, -20], [17, -18], [12, -16.6]], '#f5a02c'); circ(g, 8.6, -20, 1.3, INK); ell(g, 11, -14.6, 1.8, 2.6, '#e4443f'); g.restore(); ell(g, -3, -10, 5.4, 3.6, '#e6dccb', .3); },
  sheep(g, t, o) { shade(g, 0, 1, 18, 6); for (const x of [-10, -5, 5, 10]) limb(g, x, -8, x + (o.walk ? Math.sin(t * 10 + x) * 3 : 0), -1, 3.6, '#4b4560'); for (const [x, y, r] of [[-12, -15, 8], [-5, -22, 8], [5, -22, 8], [11, -15, 8], [0, -12, 11]]) inkCirc(g, x, y, r, '#fbf6ec', 3); ell(g, 0, -17, 13, 8, '#fbf6ec'); ell(g, 5, -11, 11, 5, '#ddd3d6'); inkEll(g, 17, -20 + (o.peck ? 9 : 0), 6, 7.4, '#4b4560', -.2, 2.4); circ(g, 19, -22 + (o.peck ? 9 : 0), 1.5, '#fff'); },
  cow(g, t, o) { shade(g, 0, 1, 26, 8); for (const x of [-16, -9, 8, 15]) limb(g, x, -12, x, -1, 5, '#fff6ea'); inked(g, 'M-24 -34 Q0 -40 20 -34 Q26 -20 20 -11 Q0 -6 -22 -11 Q-28 -22 -24 -34Z', '#fff6ea'); blob(g, -9, -27, 9, 7, rng(3), '#6b4a4c'); blob(g, 9, -18, 7, 5, rng(5), '#6b4a4c'); g.save(); g.translate(0, o.peck ? 12 : 0); inkEll(g, 26, -36, 9, 10, '#fff6ea'); inkEll(g, 29, -30, 8, 5.4, '#ffb9b0', 0, 2.2); circ(g, 25, -39, 1.8, INK); circ(g, 31, -30, 1.2, INK); inkEll(g, 15, -40, 6, 3, '#6b4a4c', -.4, 2.2); inked(g, 'M20 -45 Q18 -53 23 -53 L25 -45Z', '#f2e2b0', 2); g.restore(); },
  rabbit(g, t, o) { const h = o.walk ? Math.abs(Math.sin(t * 11)) * 9 : 0; shade(g, 0, 1, 9, 3); g.translate(0, -h); inkCirc(g, -8, -6, 3.4, '#fff', 2.2); inkEll(g, 0, -7, 8.4, 6.6, o.c || '#c4a07c', 0, 2.6); inkEll(g, 5, -21, 2.4, 7.4, o.c || '#c4a07c', -.2, 2.2); inkEll(g, 9, -20, 2.4, 7.4, o.c || '#c4a07c', .15, 2.2); inkCirc(g, 7, -12, 5.4, o.c || '#c4a07c', 2.6); circ(g, 9, -13, 1.3, INK); circ(g, 12, -11, 1.1, '#ff8fa0'); },
  frog(g, t, o) { const h = o.walk ? Math.abs(Math.sin(t * 8)) * 12 : 0; shade(g, 0, 1, 9, 3); g.translate(0, -h); inkEll(g, 0, -5, 9, 6, '#6fb84f', 0, 2.6); inkCirc(g, 3, -11, 3, '#6fb84f', 2.2); inkCirc(g, 8, -10, 3, '#6fb84f', 2.2); circ(g, 4, -11, 1.4, INK); circ(g, 9, -10, 1.4, INK); ell(g, 2, -3, 6, 2.6, '#d8efa0'); },
  crab(g, t, o) { const w = o.walk ? Math.sin(t * 20) * 2 : 0; shade(g, 0, 1, 13, 4); for (const q of [-1, 1]) { for (let i = 0; i < 3; i++) line(g, [[q * 7, -5], [q * (14 + i), -4 + i * 2.4 + w * (i % 2 ? 1 : -1)]], '#c1412f', 2.6); limb(g, q * 8, -8, q * 14, -14, 3, '#ee6a4a'); inkCirc(g, q * 15, -17, 4.4, '#ee6a4a', 2.2); poly(g, [[q * 15, -17], [q * 13, -23], [q * 18, -23]], INK); } inkEll(g, 0, -7, 10.4, 6.6, '#ee6a4a', 0, 2.6); for (const x of [-3.4, 3.4]) { line(g, [[x, -12], [x, -16]], INK, 1.8); circ(g, x, -17, 2.4, '#fff'); circ(g, x, -17, 1.2, INK); } },
  duck(g, t, o) { ell(g, 0, 2, 13, 4, 'rgba(255,255,255,.35)'); inked(g, 'M-14 -9 Q-8 -4 0 -8 Q6 -10 8 -6 Q8 2 -2 2 Q-12 2 -14 -9Z', o.c || '#a5764f', 2.6); inkCirc(g, 7, -13, 5, '#2f7f5f', 2.6); poly(g, [[11, -14], [18, -12], [11, -10.6]], '#f5a02c'); circ(g, 8.4, -14, 1.2, '#fff'); },
  bird(g, t, o) { if (o.fly) { const f = Math.sin(t * 24) * 7; for (const q of [-1, 1]) pd(g, `M0 0 Q${q * 6} ${-6 - f | 0} ${q * 13} ${-2 - f | 0} Q${q * 7} 0 0 3Z`, q < 0 ? darker(o.c, .2) : o.c); ell(g, 0, 1, 4, 5, o.c); } else { shade(g, 0, 1, 6, 2); line(g, [[-1, -3], [-1, 0]], INK, 1.4); line(g, [[2, -3], [2, 0]], INK, 1.4); inkEll(g, 0, -6, 6, 4.4, o.c, -.3, 2.2); inkCirc(g, 4.4, -10 + (o.peck ? 5 : 0), 3.4, o.c, 2.2); poly(g, [[7, -10.6 + (o.peck ? 5 : 0)], [11, -9.6 + (o.peck ? 5 : 0)], [7, -8.4 + (o.peck ? 5 : 0)]], '#f5a02c'); circ(g, 5.2, -10.8 + (o.peck ? 5 : 0), .9, INK); } },
  fly(g, t, o) { const f = Math.abs(Math.sin(t * 14)); for (const q of [-1, 1]) { ell(g, q * 3.6 * f, -2, 4.4 * f + .4, 3.8, o.c, q * .5); ell(g, q * 2.8 * f, 2, 3 * f + .4, 2.6, lighter(o.c, .4), -q * .4); } rect(g, -.6, -4, 1.4, 8, INK); },
  pipkin(g, t) { const b = Math.abs(Math.sin(t * 5)) * 5; shade(g, 0, 1, 8, 3); g.translate(0, -b); limb(g, -3, -4, -4, 0, 2.4, '#8a5a3e'); limb(g, 3, -4, 4, 0, 2.4, '#8a5a3e'); inkEll(g, 0, -10, 8, 8, '#e8b877', 0, 2.6); inked(g, 'M-10 -13 Q-8 -23 0 -23 Q8 -23 10 -13 Q0 -10 -10 -13Z', '#a5693f', 2.4); line(g, [[0, -23], [1, -28]], INK, 2.4); inkEll(g, 6, -30, 6, 3, '#8cd05a', -.4, 2); circ(g, -3, -9, 1.4, INK); circ(g, 3, -9, 1.4, INK); g.strokeStyle = INK; g.lineWidth = 1.4; g.beginPath(); g.arc(0, -7.4, 2.4, .2, Math.PI - .2); g.stroke(); const w = Math.sin(t * 9) * .5; g.save(); g.translate(8, -10); g.rotate(-.8 + w); limb(g, 0, 0, 5, 0, 2.2, '#e8b877'); g.restore(); },
};
/* Little pictures of things you can carry. Centred on (0,0), about 28 wide. */
const ICON = {
  stick(g) { limb(g, -10, 10, 9, -9, 4, '#a87848'); limb(g, 2, -2, 8, 1, 2.4, '#a87848'); }, apple(g) { inkCirc(g, 0, 2, 9.6, '#e2443f'); circ(g, 4, 5, 5, '#b8303a'); circ(g, -3.4, -1.4, 2.8, '#ff9d86'); line(g, [[0, -6], [2, -12]], '#6b4a3c', 2.4); ell(g, 6, -10, 4.4, 2.2, '#7cc05a', -.4); },
  mushroom(g) { inked(g, 'M-4 0 L-5 10 Q0 13 5 10 L4 0Z', '#f7ead6'); inked(g, 'M-12 1 Q-11 -11 0 -11 Q11 -11 12 1 Q0 5 -12 1Z', '#c98a4e'); ell(g, -4, -5, 4, 2.4, '#ecb878'); }, berry(g) { for (const [x, y] of [[-5, 3], [5, 3], [0, -4]]) { inkCirc(g, x, y, 5.6, '#5a57c9', 2.4); circ(g, x - 1.6, y - 1.6, 1.5, '#b7baff'); } ell(g, 5, -10, 5, 2.4, '#7cc05a', -.5); },
  wheat(g) { for (const a of [-.35, 0, .35]) { g.save(); g.rotate(a); line(g, [[0, 12], [0, -4]], '#c89a37', 2); for (let i = 0; i < 4; i++) { ell(g, -2.4, -11 + i * 4, 3.4, 2, '#ffdc76', .8); ell(g, 2.4, -11 + i * 4, 3.4, 2, '#e8ae3e', -.8); } g.restore(); } }, honey(g) { inked(g, 'M-9 -5 Q-12 11 0 11 Q12 11 9 -5Z', '#f5a92c'); inkEll(g, 0, -6, 10, 3.4, '#fff0cf', 0, 2.4); rect(g, -6, 0, 12, 6, '#fff6e0'); circ(g, 0, 3, 2, '#f5a92c'); },
  pepper(g) { inked(g, 'M-5 -6 Q-9 6 3 12 Q9 6 6 -6 Q0 -9 -5 -6Z', '#e8372f'); ell(g, -2, 0, 1.6, 4, '#ff8d76', .2); line(g, [[0, -7], [2, -13]], '#3f7d3a', 3); }, pumpkin(g) { g.save(); g.scale(.72, .72); g.translate(0, 13); pumpkin(g, null, 15, 24); g.restore(); },
  roast(g) { inkEll(g, 0, 7, 13, 4.4, '#d9e2ee', 0, 2.4); inkCirc(g, -4, 0, 6, '#c4622f', 2.4); inkCirc(g, 5, 1, 5.4, '#a84b2c', 2.4); circ(g, -6, -2, 1.8, '#ffb984'); }, stew(g) { inked(g, 'M-12 -1 Q-11 11 0 11 Q11 11 12 -1Z', '#417bb8'); inkEll(g, 0, -1, 12, 4, '#e08a3c', 0, 2.4); circ(g, -4, -1.4, 2, '#7cc05a'); circ(g, 4, -.6, 2, '#ffdc76'); g.strokeStyle = '#fff'; g.lineWidth = 1.8; for (const x of [-4, 4]) { g.beginPath(); g.moveTo(x, -6); g.quadraticCurveTo(x + 3, -9, x, -13); g.stroke(); } },
  spicy(g) { ICON.stew(g); ell(g, 0, -1, 9, 2.6, '#e8372f'); circ(g, 3, -1.4, 1.6, '#ffdc76'); }, cake(g) { inkEll(g, 0, 9, 14, 3.6, '#d9e2ee', 0, 2.4); inked(g, 'M-10 -3 L-10 7 Q0 11 10 7 L10 -3Z', '#e0a052'); inkEll(g, 0, -3, 10, 3.6, '#ffcb58', 0, 2.4); pd(g, 'M-10 -2 Q-8 5 -6 0 Q-3 7 0 1 Q4 6 6 0 Q8 4 10 -2Z', '#f5a92c'); circ(g, 0, -7, 2.6, '#e2443f'); }, mush(g) { inkEll(g, 0, 8, 13, 3.6, '#d9e2ee', 0, 2.4); inked(g, 'M-10 7 Q-12 -4 -4 -5 Q0 -12 5 -5 Q13 -2 9 7Z', '#8f7fa8'); circ(g, -3, 0, 2, '#b8e07a'); circ(g, 4, 2, 1.5, '#b8e07a'); },
  coins(g) { inkCirc(g, 0, 0, 10, '#ffcb45'); circ(g, 0, 0, 7, '#f0a92c'); rrect(g, -1.7, -4.6, 3.4, 9.2, 1.4, '#ffe9a8'); }, scarf(g) { inked(g, 'M-11 -6 Q0 -12 11 -6 Q12 0 6 1 L9 12 L2 12 L1 2 Q-12 2 -11 -6Z', '#d8584a'); rect(g, 2, 7, 6.4, 2.4, '#ffcb45'); }, sail(g) { inked(g, 'M-3 -13 Q12 -2 10 10 L-3 10Z', '#fff6e6'); line(g, [[-4, -14], [-4, 13]], '#80573f', 3); rect(g, -2, 2, 11, 3, '#e4574a'); },
  egg(g) { inkEll(g, 0, 1, 9, 12, '#fdf6e6'); ell(g, 3, 5, 5, 7, '#e6d9cc'); for (const [x, y] of [[-3, -3], [2, 3], [-3, 6], [4, -4]]) circ(g, x, y, 1.6, '#8fb7cf'); }, kite(g) { inked(g, 'M0 -13 L10 -2 L0 11 L-10 -2Z', '#e4574a'); poly(g, [[0, -13], [10, -2], [0, -2]], '#ffcb45'); poly(g, [[0, 11], [-10, -2], [0, -2]], '#ffcb45'); line(g, [[0, 11], [4, 14]], INK, 2); }, letter(g) { inked(g, 'M-12 -8 L12 -8 L12 8 L-12 8Z', '#fff6e6'); line(g, [[-12, -8], [0, 2], [12, -8]], INK, 2); circ(g, 0, 2, 3, '#e4574a'); },
  ember(g) { inked(g, 'M-7 -6 L7 -6 L9 10 L-9 10Z', '#4d567a'); rect(g, -5.6, -4, 11, 12, '#ffe08a'); pd(g, 'M-3 8 Q-6 1 0 -4 Q6 1 3 8Z', '#ff7a3a'); inked(g, 'M-8 -6 Q0 -13 8 -6Z', '#4d567a', 2.4); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(0, -12, 3.4, 0, TAU); g.stroke(); }, frost(g) { g.lineCap = 'round'; for (const [c, w] of [[INK, 7], ['#9fe3f5', 4]]) for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + .52; line(g, [[Math.cos(a) * 11, Math.sin(a) * 11], [-Math.cos(a) * 11, -Math.sin(a) * 11]], c, w); } circ(g, 0, 0, 3.4, '#fff'); g.lineCap = 'butt'; }, gust(g) { inked(g, 'M0 12 L-13 -5 Q0 -16 13 -5Z', '#6fcf97'); for (const x of [-7, 0, 7]) line(g, [[0, 11], [x, -8]], '#2f8f6a', 1.8); inkCirc(g, 0, 11, 2.6, '#ffcb45', 2); },
  star(g) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 5.4 : 12; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); g.fillStyle = '#ffcb45'; g.fill(); }, grumble(g) { g.save(); g.translate(0, 13); g.scale(.62, .62); drawGrumble(g, 0, { c: '#75679a' }); g.restore(); },
  pip(g) { g.save(); g.translate(0, 14); g.scale(.92, .92); CRIT.pipkin(g, 0); g.restore(); },
  hand(g) { inked(g, 'M-8 0 L-8 -6 Q-6 -9 -4 -6 L-4 -10 Q-2 -13 0 -10 L0 -11 Q2 -14 4 -10 L4 -8 Q6 -11 8 -7 L8 4 Q7 12 -1 12 Q-6 11 -11 3 Q-11 -1 -8 0Z', '#fff6e6', 3); }, chat(g) { inked(g, 'M-12 -9 Q0 -14 12 -9 Q15 0 11 5 Q4 8 -1 7 L-8 13 L-7 6 Q-15 3 -12 -9Z', '#fff6e6', 3); for (const x of [-5, 0, 5]) circ(g, x, -2, 1.8, INK); }, eye(g) { inked(g, 'M-13 0 Q0 -12 13 0 Q0 12 -13 0Z', '#fff6e6', 3); circ(g, 0, 0, 4.4, INK); circ(g, -1.4, -1.4, 1.4, '#fff'); }, paw(g) { inkEll(g, 0, 4, 7, 5.6, '#fff6e6'); for (const [x, y] of [[-8, -3], [-3, -8], [3, -8], [8, -3]]) inkEll(g, x, y, 2.6, 3.4, '#fff6e6', 0, 2.4); }, pot(g) { inked(g, 'M-12 -4 Q-14 11 0 11 Q14 11 12 -4Z', '#5a5a78'); inkEll(g, 0, -4, 13, 3.6, '#e08a3c', 0, 2.4); g.strokeStyle = '#fff'; g.lineWidth = 2; for (const x of [-4, 4]) { g.beginPath(); g.moveTo(x, -8); g.quadraticCurveTo(x + 3, -11, x, -14); g.stroke(); } }, climb(g) { for (const x of [-6, 6]) limb(g, x, -12, x, 12, 2.6, '#e0b57c'); for (const y of [-8, 0, 8]) limb(g, -6, y, 6, y, 2.6, '#c99862'); }, slap(g) { g.save(); g.translate(-2, 3); limb(g, -9, 9, 7, -8, 4.4, '#a87848'); limb(g, 1, -1.5, 7, 0, 2.6, '#a87848'); g.restore(); g.lineCap = 'round'; for (const [a, b, c, d] of [[8, -10, 13, -14], [2, -11, 2, -16], [10, -4, 15, -4]]) line(g, [[a, b], [c, d]], INK, 3); g.lineCap = 'butt'; }, bell(g) { inked(g, 'M-10 7 Q-7 4 -7 -3 Q-6 -11 0 -11 Q6 -11 7 -3 Q7 4 10 7Z', '#ffcb45'); inkCirc(g, 0, 10, 2.6, '#c1743f', 2); }, up(g) { inked(g, 'M0 -11 L10 1 L4 1 L4 11 L-4 11 L-4 1 L-10 1Z', '#fff6e6', 3); },
};
