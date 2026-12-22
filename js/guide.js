'use strict';
/* guide.js: helping the player know what's what.
   The goal bar, the golden trail, name tags, and the "you found something" cards. */

/* ---------- who everyone is ---------- */
const ROLE = { nan: 'looks after the fire', marta: 'baker', finn: 'up to something', ambrose: 'vicar', hob: 'carpenter', percival: 'poet', mayor: 'the mayor', juno: 'lost a kite', tam: 'dog owner', tom: 'Tilly\'s dad', tilly: 'explorer', ziggy: 'shop', pell: 'delivers the post', isolde: 'painter', pippin: 'apple grower', bea: 'beekeeper', wren: 'miller', dot: 'pumpkin farmer', barnaby: 'pumpkin farmer', grizzelda: 'hermit', ollie: 'snowman builder', fernsby: 'mushroom expert', ash: 'fire keeper', cole: 'helps Ash', mudge: 'potions and gossip', ribbert: 'singer', chief: 'boss of the Grumbles', odalys: 'ferry captain', wick: 'lighthouse keeper', kipper: 'fishing', sandy: 'crab races', oona: 'food shop', bram: 'engineer', goose: 'very large goose' };
const VERB = { chat: 'Talk', paw: 'Pet', hand: 'Pick up', eye: 'Look', pot: 'Use fire', climb: 'Climb', bell: 'Ring', ember: 'Light it', slap: 'Whack' };

/* ---------- cards: the first time you find something, say what it's for ---------- */
const CARD = {
  stick: ['A good stick', 'Tap the yellow button to whack things.\nTouch it to a fire and it becomes a torch.'],
  coins: ['Coins', 'Spend these at shops. Whack pots, crates and barrels to find more.'],
  food: ['Something to eat', 'Food gives you hearts back. Open your Bag and tap it to eat. You can also cook it at a campfire.'],
  ember: ['Ember lantern', 'Tap the white button to throw fire. It burns brambles, lights lamps and melts ice.'],
  frost: ['Frost chime', 'Tap the white button to freeze water, then walk across it. It freezes Grumbles, too.'],
  gust: ['Gust fan', 'Tap the white button to make a huge wind. It blows mist away and spins pinwheels.'],
  swap: ['You have two tools', 'Tap the small round button to swap between them.'],
  scarf: ['Woolly scarf', 'The cold can\'t hurt you any more. You\'re wearing it all the time now.'],
  sail: ['Sailcloth', 'Exactly what a ferry needs. Take it to Captain Odalys at the harbour.'],
  egg: ['A huge speckled egg', 'It\'s warm. Take it back to Gerald the goose in Soggybottom.'],
  kite: ['Red kite', 'It has "JUNO" on it in crayon. Juno is in the village.'],
  letter: ['A letter', 'It\'s for Wick at the lighthouse. You could take a peek in your Bag... or not.'],
  pip: ['You found a Pipkin!', 'Pipkins are tiny seed people who love hide and seek. Every 4 you find makes you stronger.'],
  grumble: ['Watch out, a Grumble!', 'Whack it three times, or run away. When it lifts its club, dodge!'],
  cold: ['It\'s freezing up here!', 'Stay cold too long and you lose hearts. Stand by a fire, carry a burning stick, eat something hot, or wear a scarf.'],
  swim: ['You\'re swimming', 'The green ring is your energy. If it runs out, you sink! Running uses it up, too.'],
};
const cardQ = [];
function card(k, pic = k) { if (!CARD[k] || S.f['c_' + k]) return false; S.f['c_' + k] = 1; cardQ.push([k, pic]); return true; }
function showCard() {
  const [k, pic] = cardQ.shift(), [t, d] = CARD[k]; busy++; hero.vx = hero.vy = 0; joy.on = false; quiet(); icon($('cardpic'), pic); $('cardt').textContent = t; $('cardd').textContent = d; $('card').hidden = false; Snd.play('secret'); const at0 = performance.now();
  $('cardok').onclick = () => { if (performance.now() - at0 < 350) return; $('card').hidden = true; Snd.play('ui'); busy--; quiet(); save(); };
}
/* a thought from the hero, but not over and over */
const hinted = {}; function hint(id, text) { if (busy || clock - (hinted[id] == null ? -99 : hinted[id]) < 7) return; hinted[id] = clock; bark(hero, text, 3.2); }

/* ---------- goals ---------- */
const at_ = (p, t, how, o) => Object.assign({ t, how, x: p.x, y: p.y }, o);
const spot = id => id === 'goose' ? bigGoose : npc(id) || { x: 0, y: 0 };
const closest = list => { let b = null, bd = 1e9; for (const q of list) { const d = hyp(q.x - hero.x, q.y - hero.y); if (d < bd) { bd = d; b = q; } } return b; };
const lamp = id => LAMPS.find(l => l.id === id), flaming = () => hero.lit > 3 || S.tools.includes('ember');
const getFlame = near => { const f = near || closest(fires().filter(q => !q.cave)); return at_(f, 'Light your stick at the campfire', 'Go up to the fire, tap the yellow button, then choose "Light the end of your stick".'); };
const withFire = S_ => S.tools.includes('ember') ? 'Face it and throw fire with your Ember lantern (white button).' : 'Quick, before your stick goes out! Go up to it and tap the yellow button.';

const getEmber = () => { if (S.done.cage) return at_(cage, 'Take the Ember lantern', 'The cage is open! Go and grab it.'); const left = LAMPS.filter(l => l.id.startsWith('brz') && !S.done[l.id]); if (!flaming()) return getFlame(FIRES[4]); return at_(closest(left), `Light the stone bowls (${3 - left.length} of 3)`, 'Carry your burning stick to each bowl and tap the yellow button. That opens the cage.'); };
const getFrost = () => { if (S.done.ice) return at_(block, 'Take the Frost chime', 'It\'s free! Pick it up.'); if (!flaming()) return getFlame(FIRES[2]); return at_(block, 'Melt the big block of ice', withFire()); };
const getGust = () => { if (S.done.v6) return at_(spot('wren'), 'Talk to Wren the miller', 'Her windmill works again. She\'ll want to thank you.'); const v = VINES.find(q => q.id === 'v6'); if (!flaming()) return getFlame(FIRES[8]); return at_({ x: v.x, y: v.y + 20 }, 'Burn the brambles off the windmill', withFire()); };
const getSail = () => { if (S.coins >= 45) return at_(spot('ziggy'), 'Buy sailcloth from Ziggy', 'It costs 45 coins, and you\'ve got enough.'); const c = closest(CHESTS.filter(q => !S.done[q.id] && !['c1', 'c2'].includes(q.id))); return at_(c || spot('ziggy'), `Collect 45 coins for sailcloth (you have ${S.coins})`, c ? 'There\'s a treasure chest this way. Pots, crates and barrels have coins, too.' : 'Whack pots, crates and barrels. Then buy it from Ziggy.'); };
const getCake = () => { if (S.coins >= 6 && S.met.marta) return at_(spot('marta'), 'Buy a honey bun from Marta', 'It costs 6 coins. Or cook honey and wheat together at a campfire.'); if (!has('honey')) { const h = closest(P.filter(p => p.k === 'beehive' && !p.gone && !p.used)); return at_(h || spot('ziggy'), 'Get some honey', h ? 'Take it from a beehive. Bees sting, unless you\'re carrying fire!' : 'Ziggy sells it in the village.'); } if (!has('wheat')) { const w = closest(P.filter(p => p.k === 'wheat' && !p.gone)); return at_(w || spot('wren'), 'Get some wheat', 'Whack the tall golden wheat with your stick.'); } return at_(closest(fires().filter(q => !q.cave)), 'Cook a honey cake', 'At the campfire, choose "Cook something". Put in honey and wheat.'); };
const relight = (id, t) => S.tools.includes('ember') ? at_(lamp(id), t, 'Face it and throw fire with your Ember lantern (white button).') : getEmber();

/* each way off the island: [what it's called, is it done?, where to go and how] */
const ROUTES = {
  goose: { n: 'Fly away on a giant goose', d: 'Rescue an egg, find a cake, make a friend.', len: 'Shortest', pic: 'egg', steps: [
    ['Meet Gerald the goose', () => S.met.goose, () => at_(spot('goose'), 'Meet Gerald the goose', 'He lives in the swamp, Soggybottom. Go up to him and tap Talk.', { h: 190 })],
    ['Get his egg back from the Grumbles', () => has('egg') || S.f.eggBack, () => at_(S.f.fight ? EGG : spot('chief'), 'Get the egg back from the Grumbles', S.f.fight ? 'It\'s on the red cushion in the middle of their camp. Grab it and run!' : 'You choose how: talk to Big Grumble, sneak in at night, or grab it and run.')],
    ['Find him a honey cake', () => has('cake') || S.f.fed, getCake],
    ['Give Gerald his egg and cake', () => S.f.goose, () => at_(spot('goose'), 'Take the egg and cake to Gerald', 'Go up to him and tap Talk.', { h: 190 })],
    ['Climb on!', () => S.done.end_goose, () => at_(spot('goose'), 'Climb on Gerald\'s back', 'Talk to him when you\'re ready to leave the island.', { h: 190 })]] },
  ferry: { n: 'Sail away on the ferry', d: 'Fix up a boat and light the lighthouse.', len: 'Medium', pic: 'sail', steps: [
    ['Meet Captain Odalys', () => S.met.odalys, () => at_(spot('odalys'), 'Meet Captain Odalys', 'She\'s by the dock at Saltwhistle Harbour.')],
    ['Get a wind: the Gust fan', () => S.tools.includes('gust'), getGust],
    ['Get sailcloth', () => has('sail') || S.f.sailed, getSail],
    ['Light the lighthouse', () => S.done.light, () => at_(spot('wick'), 'Help Wick light the lighthouse', 'Talk to Wick and offer to go up together.')],
    ['Set sail!', () => S.done.end_ferry, () => at_(spot('odalys'), 'Tell Captain Odalys you\'re ready', 'You\'ve got everything she asked for!')]] },
  gate: { n: 'Walk the road under the sea', d: 'Find three tools and light three lost lamps.', len: 'Longest', pic: 'ember', steps: [
    ['Meet Bram the mole', () => S.met.bram, () => at_(spot('bram'), 'Meet Bram the mole', 'He\'s digging by the Old Gate, on the east side of the island.')],
    ['Get the Ember lantern', () => S.tools.includes('ember'), getEmber],
    ['Light the lamp in Whisperwood', () => S.done.lampW, () => relight('lampW', 'Light the lamp in Whisperwood')],
    ['Get the Frost chime', () => S.tools.includes('frost') || S.done.lampL, getFrost],
    ['Light the lamp on the lake', () => S.done.lampL, () => { const g = relight('lampL', 'Light the lamp on the lake'); if (terrAt(hero.x, hero.y) !== T.LAND || hyp(hero.x - 4150, hero.y - 2415) > 130) g.how = 'Stand at the water\'s edge, freeze a path with your Frost chime, and walk across.'; return g; }],
    ['Clear the mist in the ruins', () => S.done.mistR, () => S.tools.includes('gust') ? at_({ x: 5250, y: 2640 }, 'Blow the mist away', 'Swap to your Gust fan, face the mist and tap the white button.', { r: 60 }) : getGust()],
    ['Light the lamp in the ruins', () => S.done.lampR, () => relight('lampR', 'Light the lamp in the ruins')],
    ['Walk the lost road', () => S.done.end_gate, () => at_({ x: 6300, y: 2895 }, 'Walk through the Old Gate', 'The road is up! Follow it out to sea.')]] },
};
/* smaller jobs people give you. You can follow the trail to these, too. */
const SIDE = {
  buns: ['Find out who\'s stealing Marta\'s buns', () => S.f.finnMet ? 'marta' : 'finn'], hob: ['Help Hob choose: bridge or bell?', () => 'hob'], kite: ['Get Juno\'s kite out of the tree', () => has('kite') || S.done.kite ? 'juno' : kiteTree()], tilly: ['Find Tilly in Whisperwood', () => S.f.tillyWalk ? 'tom' : S.f.tilly === 'free' ? 'tom' : 'tilly'], letter: ['Take the letter to Wick', () => 'wick'],
  mill: ['Free Wren\'s windmill', () => { const g = getGust(); return g; }], chime: ['Free the thing in the ice', () => getFrost()], ember: ['Open the lantern cage', () => getEmber()], pump: ['Settle the great pumpkin argument', () => S.f.heard_dot ? 'barnaby' : 'dot'], light: ['Light the lighthouse', () => 'wick'], bell: ['See about the broken bell', () => S.f.bell ? { x: 3191, y: 2752 } : 'hob'],
};

function goal() {
  const inCave = hero.x > 6700, G = 'Stand next to it and tap the yellow button.';
  if (inCave) {
    if (S.f.vista || S.done.cavebrz) return at_({ x: CAVE.exit[0], y: CAVE.exit[1] }, 'Go outside', 'Follow the golden dots to the light.', { h: 30 });
    if (!S.f.stick) return at_({ x: 7335, y: 895 }, 'Pick up the stick', S.f.moved ? G : 'Drag your finger anywhere on the screen to walk.', { h: 34 });
    if (!S.done.v1) return at_({ x: 7250, y: 745 }, 'Whack through the vines', 'Walk up to them, then tap the yellow button a few times.');
    const bowl = lamp('cavebrz'), lit = hero.lit > 0; if (!lit) return at_({ x: 7250, y: 510 }, 'Light your stick at the fire', 'Stand by the fire and tap the yellow button.', { h: 50 });
    if (!S.done.v2) { const v = VINES.find(q => q.id === 'v2'); return at_(v, 'Burn the brambles', 'Touch them with your burning stick: tap the yellow button.'); }
    return at_(bowl, 'Light the stone bowl', 'Tap the yellow button next to it. Something might open!');
  }
  if (!S.met.nan) return at_(spot('nan'), 'Talk to Nan by the campfire', 'Follow the golden dots, then tap the yellow button.');
  const k = S.track; if (!k) return { t: 'Choose how to escape the island', how: 'Tap here to pick a plan.' }; if (k === 'none') return { t: 'Exploring', how: 'Tap here when you want a goal.' };
  if (ROUTES[k]) { const s = ROUTES[k].steps.find(q => !q[1]()); return s ? s[2]() : { t: 'You escaped this way!', how: 'Tap here to try a different plan.' }; }
  if (SIDE[k]) { if (!S.rum[k] || S.rum[k].d) return { t: 'Job done!', how: 'Tap here to pick what to do next.' }; let p = SIDE[k][1](); if (typeof p === 'string') p = spot(p); if (p && p.t) return p; if (p) return at_(p, SIDE[k][0], 'Follow the golden dots.'); }
  return { t: 'Choose what to do next', how: 'Tap here to pick a goal.' };
}
let now_ = null, goalT = 0, goalKey = '';
function tickGoal(dt) {
  goalT -= dt; if (goalT > 0) return; goalT = .25; now_ = goal(); const key = now_.t + '|' + now_.how; if (key !== goalKey) { const fresh_ = goalKey && now_.t !== goalKey.split('|')[0]; goalKey = key; $('goalt').textContent = now_.t; $('goalh').textContent = now_.how; if (fresh_) { const b = $('goal'); b.classList.remove('new'); void b.offsetWidth; b.classList.add('new'); } }
  if (now_.x != null && !S.f.noTrail) Trail.aim(now_);
  else Trail.pts = [];
}

/* ---------- the golden trail: works out a real walking route, round the trees and over the bridges ---------- */
const Trail = {
  dist: null, tx: -1, ty: -1, pts: [],
  aim(q) { if (!this.dist || hyp(q.x - this.tx, q.y - this.ty) > 70 || this.road !== S.done.all || this.bridge !== S.f.bridge) this.solve(q.x, q.y); this.trace(q); },
  solve(tx, ty) {
    this.tx = tx; this.ty = ty; this.road = S.done.all; this.bridge = S.f.bridge; const N = COLS * ROWS, cost = new Uint8Array(N); for (let i = 0; i < N; i++) { const t = terr[i]; cost[i] = t === T.ROCK ? 0 : t === T.SEA || t === T.DEEP ? 40 : t === T.SHALLOW ? 4 : t === T.PATH || t === T.BRIDGE ? 2 : 3; }
    const block = (x0, y0, x1, y1, f) => { for (let r = Math.max(0, y0 / G | 0); r <= Math.min(ROWS - 1, y1 / G | 0); r++) for (let c = Math.max(0, x0 / G | 0); c <= Math.min(COLS - 1, x1 / G | 0); c++) if (f((c + .5) * G, (r + .5) * G)) cost[r * COLS + c] = 0; };
    for (const p of P) { if (p.gone) continue; if (p.r) block(p.x - p.r - 10, p.y - p.r - 10, p.x + p.r + 10, p.y + p.r + 10, (x, y) => hyp(x - p.x, y - p.y) < p.r + 9); const b = boxesOf(p); if (b) for (const q of b) block(q[0] - 9, q[1] - 9, q[2] + 9, q[3] + 9, (x, y) => x > q[0] - 9 && x < q[2] + 9 && y > q[1] - 9 && y < q[3] + 9); }
    const D = this.dist = new Int32Array(N).fill(1e9), B = Array.from({ length: 300 }, () => []); let left = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const i = cellOf(tx + dx * G, ty + dy * G); if (D[i]) { D[i] = 0; B[0].push(i); left++; } }
    for (let d = 0; left > 0; d++) { const b = B[d % 300]; while (b.length) { const i = b.pop(); left--; if (D[i] !== d) continue; const c = i % COLS, r = i / COLS | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const cc = c + dx, rr = r + dy; if (cc < 0 || rr < 0 || cc >= COLS || rr >= ROWS) continue; const j = rr * COLS + cc; if (!cost[j]) continue; if (dx && dy && (!cost[r * COLS + cc] || !cost[rr * COLS + c])) continue; const n = d + cost[j] * (dx && dy ? 7 : 5); if (n < D[j]) { D[j] = n; B[n % 300].push(j); left++; } } } }
  },
  trace(q) {
    const D = this.dist; let i = cellOf(hero.x, hero.y); if (D[i] >= 1e9) { let b = i; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const j = cellOf(hero.x + dx * G, hero.y + dy * G); if (D[j] < D[b]) b = j; } i = b; } this.pts = []; if (D[i] >= 1e9) return;
    const raw = [[hero.x, hero.y]]; for (let n = 0; n < 60 && D[i] > 0; n++) { const c = i % COLS, r = i / COLS | 0; let b = i; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const cc = c + dx, rr = r + dy; if (cc < 0 || rr < 0 || cc >= COLS || rr >= ROWS) continue; const j = rr * COLS + cc; if (D[j] < D[b]) b = j; } if (b === i) break; i = b; raw.push([(i % COLS + .5) * G, ((i / COLS | 0) + .5) * G]); }
    if (D[i] === 0) raw.push([q.x, q.y + 6]); this.pts = raw.map((p, k) => { let x = 0, y = 0, n = 0; for (let j = Math.max(0, k - 2); j <= Math.min(raw.length - 1, k + 2); j++) { x += raw[j][0]; y += raw[j][1]; n++; } return k && k < raw.length - 1 ? [x / n, y / n] : p; });
  },
};
const tidy = (t, x, y, size, col) => { g.font = `800 ${size}px Nunito, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 4.5; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
/* drawn on top of the world, in world units */
function drawTrail() {
  if (busy || !now_ || now_.x == null || S.f.noTrail) return; const gap = 36; let next = gap * (CALM ? 1 : (clock * 1.1) % 1) + 22, run = 0; const p = Trail.pts;
  for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], l = hyp(bx - ax, by - ay); if (!l) continue; while (next <= run + l) { const k = (next - run) / l, x = ax + (bx - ax) * k, y = ay + (by - ay) * k, a = clamp((next - 24) / 40) * clamp((520 - next) / 200); if (a > .02) { at(x, y); g.globalAlpha = a; circ(g, 0, 0, 8, INK); circ(g, 0, 0, 5.6, '#ffcb45'); circ(g, -1.6, -1.8, 2, '#fff6d6'); } next += gap; } run += l; }
  g.globalAlpha = 1; const d = hyp(now_.x - hero.x, now_.y - hero.y); at(now_.x, now_.y); const q = CALM ? .5 : (clock * .8) % 1; g.strokeStyle = '#ffcb45'; g.globalAlpha = 1 - q; g.lineWidth = 4; g.beginPath(); g.ellipse(0, 0, 16 + q * 26, 9 + q * 15, 0, 0, TAU); g.stroke(); g.globalAlpha = 1;
  const tag = d < 330 && npcs.some(n => n.x === now_.x && n.y === now_.y) ? 32 : 0;
  if (d > 70 || !target) { at(now_.x, now_.y - (now_.h || 78) - 8 - tag + Math.sin(clock * 4.5) * 5, 1.25); inked(g, 'M-6 -20 L6 -20 L6 -9 L13 -9 L0 5 L-13 -9 L-6 -9Z', '#ffcb45', 4); }
}
/* names over heads, drawn in screen pixels */
function drawNames(toX, toY) {
  if (talking || busy) return; for (const n of npcs) {
    if (n.mute || !TALK[n.id] || !NAMES[n.id] || (target && target.n === n)) continue; const d = hyp(n.x - hero.x, n.y - hero.y); if (d > 330 || barks.some(b => b.e === n)) continue; const X = toX(n.x), Y = toY(n.y - (n.id === 'chief' ? 92 : 68)); if (X < -30 || X > VW + 30 || Y < 130) continue; const near = d < 190;
    if (!S.met[n.id] && !(now_ && now_.x === n.x)) { const y = Y - (near ? 38 : 8) + Math.sin(clock * 4 + n.hx) * 2; g.beginPath(); g.arc(X, y, 10.5, 0, TAU); g.fillStyle = INK; g.fill(); g.beginPath(); g.arc(X, y, 8, 0, TAU); g.fillStyle = '#ffcb45'; g.fill(); g.font = '800 14px Nunito, sans-serif'; g.textAlign = 'center'; g.fillStyle = INK; g.fillText('!', X, y + 5); }
    if (near) { g.globalAlpha = clamp((190 - d) / 30); tidy(NAMES[n.id], X, Y - (ROLE[n.id] ? 14 : 0), 15, '#fff'); if (ROLE[n.id]) tidy(ROLE[n.id], X, Y + 2, 13, '#ffe39a'); g.globalAlpha = 1; }
  }
  if (!target || !target.l) return; const q = target.n && ROLE[target.n.id], X0 = toX(target.x), Y = Math.max(toY(target.y - (target.h || 40)) - 26, 168); g.font = '800 15px Nunito, sans-serif'; const w = g.measureText(target.l).width / 2 + 8, X = clamp(X0, w, VW - w); tidy(target.l, X, Y - (q ? 15 : 0), 16, '#fff'); if (q) tidy(q, X, Y + 1, 13, '#ffe39a');
}

/* ---------- the Goals page ---------- */
function goalsPage() {
  const pick = k => { S.track = k; goalT = 0; tickGoal(1); save(); closeSheet(); }, kids = [el('h2', {}, 'Goals')], g0 = goal();
  if (!S.met.nan) { kids.push(el('div', { className: 'nowgoal' }, el('b', {}, g0.t), el('span', {}, g0.how)), el('p', { style: 'margin-top:14px' }, 'Nobody has ever left this island. Nan, by the campfire, might know more.')); }
  else {
    kids.push(el('p', {}, S.track ? 'You can swap plans whenever you like. Nothing is lost.' : 'Nobody has ever left this island, but there might be three ways to do it. Which one do you want to try first?'));
    for (const k in ROUTES) {
      const r = ROUTES[k], on = S.track === k, done = S.done['end_' + k], first = r.steps.findIndex(s => !s[1]()); const c = el('button', { className: 'plan' + (on ? ' on' : ''), on: () => pick(k) }, iconEl(r.pic, 120), el('b', {}, r.n), el('span', {}, r.d), el('i', {}, done ? 'Done!' : on ? 'Following' : r.len)); kids.push(c);
      if (on) kids.push(el('ol', { className: 'steps' }, ...r.steps.map((s, i) => el('li', { className: s[1]() ? 'ok' : i === first ? 'cur' : '' }, s[0]))));
    }
    const side = Object.keys(SIDE).filter(k => S.rum[k] && !S.rum[k].d); if (side.length) { kids.push(el('h3', {}, 'Extra jobs')); for (const k of side) kids.push(el('button', { className: 'plan small' + (S.track === k ? ' on' : ''), on: () => pick(k) }, el('b', {}, SIDE[k][0]), el('span', {}, S.rum[k].t))); }
    if (S.track !== 'none') kids.push(el('div', { className: 'row' }, el('button', { className: 'btn soft', on: () => pick('none') }, 'Just let me explore')));
  }
  const tr = el('button', { className: 'btn soft', on: () => { S.f.noTrail = S.f.noTrail ? 0 : 1; goalT = 0; tr.textContent = S.f.noTrail ? 'Golden trail: off' : 'Golden trail: on'; } }, S.f.noTrail ? 'Golden trail: off' : 'Golden trail: on'); kids.push(el('div', { className: 'row' }, tr)); return kids;
}
