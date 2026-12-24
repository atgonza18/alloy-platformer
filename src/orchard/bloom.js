// Bloom: the orchard sleeps, and it wakes because of him. Every landing he is first to touch flowers; a chain of lovely things fills the moon; a full moon rises. No graphics here.
//  p.bloom = { love 0..1, star (s of Moonrise left, 0 = off), combo, awake: Set of deck indexes, word, wordT (s left), n (things done), wishes: Set of route ids whose wish-lantern burns,
//    motes: [{ x, s, y, t, i }] (moon-motes to gather), flown: [{ x, s, y, t }] (drops on their way to him), waits: [{ id, x, s, y, side, rest, near 0..1 }] (sleeping fireflies),
//    chase: null | { id, x, s, y, side, k 0..1, left (s), out 0..1 (1 = lost) } }
//  events: bloom:deck {d, n, x, s} | bloom:love {n, word, id} | bloom:star | bloom:starend | bloom:chase id | bloom:turn side | bloom:caught {id, x, s, y} | bloom:lost id | bloom:mote {x, s, y, n}
// armBloom(Trail) goes in after arm(Trail).
import { decks, drops, bushes, roots, spots, rooms, HALF, floorY, place } from './trail.js';
const { sin, cos, PI, max, min, abs, hypot } = Math, TAU = PI * 2, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), smooth = t => (t = clamp(t), t * t * (3 - 2 * t));
export const STAR = 12, CHAIN = 5.5, REACH = 5, WAKE = 5.2, FAR = 7.6, LATE = 2.4, MOTES = 5;

// --- Where the fireflies sleep and how they fly: landings by index, how often round each (minus = the other way), and a turn-over wherever the side changes.
const PLAN = [['first', [[0, 1.2], [1, -1.7], [2, 2.2]]], ['low', [[66, 1.6], [69, -1.6], [70, 1.7]]], ['tilt', [[95, 1], [96, -0.7], [97, 0.9], [98, -1.6]]], ['arches', [[113, 1.1], [114, -0.8], [115, 0.9], [116, -1.4]]], ['pond', [[134, 1.2], [135, -1.5]]], ['high', [[149, 1.6], [150, -1.6], [151, 1.7]]]];
export const ROUTES = PLAN.map(([id, stops]) => {
  const pts = [], add = (x, s, y, side) => { const l = pts[pts.length - 1]; if (l && hypot(l[0] - x, l[1] - s, l[2] - y) < 0.05) return; pts.push([x, s, y, side, l ? l[4] + hypot(l[0] - x, l[1] - s, l[2] - y) : 0]); };
  stops.forEach(([i, turns], n) => {
    const d = decks[i], R = min(d.r * 0.56, 4.6), b = stops[n + 1] && decks[stops[n + 1][0]], from = pts[pts.length - 1], ax = from ? from[0] - d.x : -0.4, as = from ? from[1] - d.s : -1, a0 = Math.atan2(as, ax), up = d.side * 1.05;
    // round the landing, bobbing, then on until he faces the next one
    let sweep = turns * TAU; if (b && hypot(b.x - d.x, b.s - d.s) > 1) { const want = Math.atan2(b.s - d.s, b.x - d.x), e = Math.atan2(sin(want - a0 - sweep), cos(want - a0 - sweep)); sweep += e; }
    const m = max(8, Math.ceil(abs(sweep) * R / 0.3)); for (let k = 0; k <= m; k++) { const a = a0 + sweep * k / m, r = R * (1 + 0.14 * sin(k / m * PI * 4)); let x = d.x + cos(a) * r, s = d.s + sin(a) * r, y = d.y + up + d.side * 0.22 * sin(k * 0.55); if (from && k === 0) { const q = [from[0], from[1], from[2], from[3]], j = Math.ceil(hypot(x - q[0], s - q[1], y - q[2]) / 0.3), over = q[3] !== d.side; for (let h = 1; h < j; h++) { const u = h / j; add(q[0] + (x - q[0]) * u, q[1] + (s - q[1]) * u, q[2] + (y - q[2]) * (over ? smooth(u) : u) + (over ? 0 : d.side * 1.0 * sin(PI * u)), u < 0.5 ? q[3] : d.side); } } add(x, s, y, d.side); } });
  const last = decks[stops[stops.length - 1][0]], len = pts[pts.length - 1][4];
  return { id, pts, len, end: last, wish: { x: last.x + last.r * 0.62, s: last.s + last.r * 0.55, y: last.y + last.side * 2.1, side: last.side } };
});
const at = (R, u, out) => { const P = R.pts; let i = R.i || 0; if (P[i][4] > u) i = 0; while (i < P.length - 2 && P[i + 1][4] < u) i++; R.i = i; const a = P[i], b = P[i + 1], k = clamp((u - a[4]) / max(1e-4, b[4] - a[4])); out.x = a[0] + (b[0] - a[0]) * k; out.s = a[1] + (b[1] - a[1]) * k; out.y = a[2] + (b[2] - a[2]) * k; out.side = k < 0.5 ? a[3] : b[3]; return out; };

// What he does, what it is worth, and what the orchard says to it
const TRICKS = {
  fresh: [0.056, ['Good evening', 'Wide awake', 'Petal by petal', 'It heard your feet', 'Up they come', 'Hello, moss']], over: [0.03, ['Over we go', 'Mind the sky']], tumble: [0.075, ['Topsy-turvy', 'Sky, meet feet', 'Falling up']], bounce: [0.05, ['Springy', 'Up with the owls']], strike: [0.09, ['Shoo', 'Off to bed']], clean: [0.13, ['Clean as rain', 'Not a petal bent']],
  brush: [0.1, ['By a whisker', 'Thorns? What thorns']], drop: [0.012, ['Sweet dew', 'Drip, drop', 'Moon-sugar']], float: [0.03, ['Dandelion']], smash: [0.07, ['Firewood']], core: [0.14, ['Ripe']], stray: [0.2, ['Little one']], light: [0.25, ['Let there be lamplight']], drums: [0.14, ['Mushroom music']], mote: [0.05, ['Moon-mote', 'Another one']],
  pear: [0.2, ['She sees you']], rally: [0.09, ['Back to her', 'Together now']], vine: [0.05, ['Over the vine']], thorn: [0.12, ['Snip', 'Hold on, Vesper']], glow: [0.03, ['Moonlight', 'And another']], dive: [0.2, ['Down we go']] },
  HEARD = { drums: 'drums', float: 'float', smash: 'smash', core: 'core', stray: 'stray', light: 'light', lit: 'pear', 'volley:hit': 'rally', 'briar:cut': 'thorn', 'briar:hit': 'thorn', 'fly:light': 'glow', 'fly:dive': 'dive' };
const CHEER = [[3, 'Lovely'], [5, 'In bud'], [7, 'In blossom'], [10, 'In full bloom'], [14, 'The whole wood sings'], [19, 'Moon-kissed'], [25, 'Orchard royalty']];

export function armBloom(Trail) {
  const P = Trail.prototype; if (P.bloomed) return Trail; P.bloomed = true; const old = {}; for (const k of ['reset', 'step', 'arrive', 'flip', 'save', 'load']) old[k] = P[k];
  let sweet = null; const sweets = () => sweet && sweet.length === drops.length ? sweet : sweet = drops.map(q => { const live = q.d ? q.d.mv : q.at[0].mv || q.at[1].mv, c = place(q); return { q, live, c, room: rooms.find(r => r.closed && c[2] > r.y0 && c[2] < r.y1 && abs(c[0] - r.x) < r.w / 2 && abs(c[1] - r.s) < r.d / 2) || null }; });
  // A landing that asks for the spring stays the spring's: the moonlit jump is only higher where nothing tall stands near.
  const tall = (p, g) => roots.some(q => q.side === p.side && abs(q.s - p.s) < 9 && abs(q.y - p.y) < 5) || decks.some(d => { if (d.side !== p.side || d === g) return false; const up = (d.y - (p.y - p.side * HALF)) * p.side; return up > 1.6 && up < 4.4 && hypot(d.x - p.x, d.s - p.s) < d.r + 7.5; });
  Object.assign(P, {
    reset() {
      if (!this.rawB) { const raw = this.rawB = this.event; this.event = (e, d, f) => { raw(e, d, f); if (this.bloom && !e.startsWith('bloom:')) this.heardB(e, d); }; }
      this.bloom = { love: 0, star: 0, combo: 0, awake: new Set(), word: '', wordT: 0, n: 0, wishes: new Set(), motes: [], flown: [], waits: ROUTES.map(r => ({ id: r.id, ...at(r, 0, {}), rest: 0, near: 0 })), chase: null };
      this.bl = { last: [], ever: new Set(), comboT: 0, idle: 0, hurtAt: -99, flipAt: -99, near: null, u: 0, v: 0, out: 0, t: 0, dew: 0, told: 0, count: 0, R: null }; old.reset.call(this); },
    save() { const B = this.bloom; return { ...old.save.call(this), bloom: { v: 1, awake: [...B.awake], wishes: [...B.wishes] } }; },
    load(o) { const ok = old.load.call(this, o), q = ok && o && typeof o.bloom === 'object' && o.bloom, B = this.bloom; if (q) { for (const i of Array.isArray(q.awake) ? q.awake : []) if (Number.isInteger(i) && decks[i]) B.awake.add(i); for (const id of Array.isArray(q.wishes) ? q.wishes : []) if (ROUTES.some(r => r.id === id)) B.wishes.add(id); } return ok; },
    // --- One lovely thing after another
    praise(id, more = 1) {
      const B = this.bloom, A = this.bl, T = TRICKS[id]; if (!T || !this.liveB) return; const same = id === 'fresh' ? 0 : A.last.filter(q => q === id).length, first = !A.ever.has(id); A.ever.add(id); A.last.push(id); if (A.last.length > 8) A.last.shift();
      if (id !== 'drop' && same < 5) B.combo = A.comboT > 0 ? B.combo + 1 : 1; A.comboT = max(A.comboT, id === 'drop' ? min(CHAIN, A.comboT + 0.6) : CHAIN); A.idle = 0; B.n++;
      const g = T[0] * more * [1, 0.75, 0.5, 0.35, 0.2, 0.12, 0.08, 0.06, 0.05][same] * (first ? 1.5 : 1) * (1 + 0.06 * min(B.combo, 12)); if (B.star <= 0) B.love = min(1, B.love + g);
      let w = ''; if (id === 'drop') { if (++A.dew % 6 === 0) w = T[1][A.dew / 6 % T[1].length]; } else if (same < 3) { for (const [n, c] of CHEER) if (n === B.combo) w = c; w ||= T[1][B.n % T[1].length]; } if (w) { B.word = w; B.wordT = 1.7; } this.event('bloom:love', { n: g, word: w, id }); },
    heardB(e, d) {
      const B = this.bloom, A = this.bl; switch (e) {
        case 'jump': if (this.freeB && B.star > 0 && this.form === 0 && !tall(this, this.safe)) this.vy *= 1.07; return;
        case 'drop': A.idle = 0; this.praise('drop'); return;
        case 'bounce': this.praise('bounce'); return;
        case 'beat': this.praise(this.t - A.hurtAt > 6 ? 'clean' : 'strike'); return;
        case 'hurt': A.hurtAt = this.t; B.combo = 0; if (B.star <= 0) B.love = max(0, B.love - 0.08); return;
        case 'lost': A.hurtAt = this.t; A.near = null; B.combo = 0; if (B.star <= 0) B.love = max(0, B.love - 0.12); if (B.chase) this.loseB(); return;
        case 'boss': case 'gift': case 'pour': if (B.chase) this.loseB(); return;
        case 'won': B.star = 0; B.chase = null; return; }
      if (HEARD[e]) this.praise(HEARD[e]); },
    // --- The first foot on a landing wakes it
    arrive(d, v) { old.arrive.call(this, d, v); const B = this.bloom; if (!B || !this.liveB || decks[d.i] !== d || d.roof || B.awake.has(d.i)) return; B.awake.add(d.i); this.praise('fresh', d.r < 1.2 ? 0.6 : 1); this.event('bloom:deck', { d, n: B.combo, x: this.x, s: this.s }); },
    flip() { const n = this.side, air = !this.ground; old.flip.call(this); if (this.side === n) return; this.bl.flipAt = this.t; this.praise(air ? 'tumble' : 'over'); },
    // --- Moonrise
    riseB() { const B = this.bloom; B.star = STAR; B.love = 1; B.word = 'Moonrise'; B.wordT = 2.6; this.event('bloom:star'); },
    setB() { const B = this.bloom; B.star = 0; B.love = 0.2; this.event('bloom:starend'); },
    shineB(dt) {
      const B = this.bloom, A = this.bl; if (!this.freeB) return; const g = this.ground;
      if (!this.stun && !this.crossing && !this.riding && this.form !== 1 && !this.inside && hypot(this.vx, this.vs) > 1) { const k = (g ? 0.16 : 0.09) * dt; this.x += this.vx * k; this.s += this.vs * k; if (g && !g.mv) { const R = g.r + 0.2; if (hypot(this.x - g.x, this.s - g.s) > R) this.close = null; } }
      if (!g && !this.crossing && !this.riding && this.form !== 4 && this.vy * this.side < 0) this.vy += 4.5 * this.side * dt; // he comes down as light as the moonlight
      if (A.count % 4 || B.flown.length > 14) return;
      for (const w of sweets()) { if (this.caught.has(w.q) || w.room && w.room !== this.room) continue; const c = w.live ? place(w.q) : w.c; if (abs(c[1] - this.s) > REACH || (c[0] - this.x) ** 2 + (c[1] - this.s) ** 2 + (c[2] - this.y) ** 2 > REACH * REACH) continue; if (w.q.d === spots['granny sill']) continue; this.caught.add(w.q); B.flown.push({ x: c[0], s: c[1], y: c[2], t: 0, i: B.flown.length }); this.event('drop', c); if (w.q.d === spots.cellar && drops.every(o => o.d !== w.q.d || this.caught.has(o))) this.mark('sweep'); break; } },
    // --- Fireflies
    chaseB(dt) {
      const B = this.bloom, A = this.bl; if (!B.chase) {
        if (!this.liveB || this.boss || this.mode !== 'run') return; for (let i = 0; i < ROUTES.length; i++) { const w = B.waits[i]; if (B.wishes.has(w.id)) continue; const l = hypot(this.x - w.x, this.s - w.s, this.y - w.y); w.near += ((l < 16 ? clamp((16 - l) / 9) : 0) - w.near) * min(1, dt * 4); if (w.rest > 0) { w.rest -= dt; continue; }
          if (l < WAKE && (w.s > 14 || this.runTime > 7) && this.ground && this.side === w.side && B.chase === null && this.inv <= 0) { const R = ROUTES[i]; A.R = R; A.u = A.out = A.t = 0; A.v = 0; A.stay = 0; B.chase = { id: w.id, x: w.x, s: w.s, y: w.y, side: w.side, k: 0, left: R.len / 5.4, out: 0 }; B.word = 'Follow me'; B.wordT = 2; if (!A.told) { A.told = 1; this.say('A firefly! Stay close to it', 3); } this.event('bloom:chase', w.id); return; } } return; }
      const c = B.chase, R = A.R; if (this.mode !== 'run' || this.boss) { this.loseB(); return; } A.t += dt; const l = hypot(this.x - c.x, this.s - c.s, (this.y - c.y) * 0.8), want = A.t < 0.5 ? 1.5 : l < 2.4 ? 6.6 : l < 4.2 ? 5.6 : l < 6 ? 3.2 : l < FAR ? 1.2 : 0; A.v += clamp(want - A.v, -22 * dt, 13 * dt); A.u = min(R.len, A.u + A.v * dt); const side = c.side; at(R, A.u, c); c.k = A.u / R.len; c.left = (R.len - A.u) / 5.4;
      if (c.side !== side) { this.event('bloom:turn', c.side); if (this.side !== c.side) { B.word = 'Turn over'; B.wordT = 1.4; } } A.idle = 0; A.comboT = max(A.comboT, 1);
      A.out = l > FAR ? A.out + dt : max(0, A.out - dt * 1.5); c.out = clamp(A.out / LATE); if (A.u >= R.len - 0.01) { A.stay += dt; if (l < 3.4) return this.winB(); } if (A.out >= LATE || A.t > 60) this.loseB(); },
    loseB() { const B = this.bloom, c = B.chase; if (!c) return; B.chase = null; const w = B.waits.find(q => q.id === c.id); w.rest = 4; B.word = 'Try me again'; B.wordT = 1.6; this.event('bloom:lost', c.id); },
    winB() { const B = this.bloom, c = B.chase, R = this.bl.R; B.chase = null; B.wishes.add(c.id); B.word = 'A wish is lit'; B.wordT = 2.8; if (B.star <= 0) B.love = max(B.love, 0.72); for (let i = 0; i < MOTES; i++) { const a = i / MOTES * TAU + 0.4, d = R.end, r = d.r * 0.6; B.motes.push({ x: d.x + cos(a) * r, s: d.s + sin(a) * r, y: d.y + d.side * (1.1 + 0.35 * (i % 2)), x0: c.x, s0: c.s, y0: c.y, t: 0, i }); } this.event('bloom:caught', { id: c.id, x: c.x, s: c.s, y: c.y, wish: R.wish }); },
    motesB(dt) {
      const B = this.bloom; let gone = false; for (const m of B.motes) { m.t += dt; if (m.t < 0.7) continue; const dx = this.x - m.x, ds = this.s - m.s, dy = this.y - m.y, l = hypot(dx, ds, dy); if (l < 1.25 || m.t > 16) { m.gone = gone = true; this.praise('mote'); this.event('bloom:mote', { x: m.x, s: m.s, y: m.y, n: MOTES - B.motes.filter(q => !q.gone).length }); continue; } const v = m.t > 9 ? 6 + 3 * (m.t - 9) : l < 3 ? 5 * (1 - l / 3) + 0.6 : 0; if (v && l > 0.01) { m.x += dx / l * v * dt; m.s += ds / l * v * dt; m.y += dy / l * v * dt; } } if (gone) { B.motes = B.motes.filter(m => !m.gone); if (!B.motes.length && this.hp < 3 && this.mode === 'run' && !this.boss) { this.hp++; this.event('foe:mend', this.hp); } }
      gone = false; for (const f of B.flown) { f.t += dt; const dx = this.x - f.x, ds = this.s - f.s, dy = this.y - f.y, l = hypot(dx, ds, dy), v = 3 + 34 * f.t; if (l < 0.5 + v * dt || f.t > 1.4) { f.gone = gone = true; continue; } f.x += dx / l * v * dt; f.s += ds / l * v * dt; f.y += dy / l * v * dt; } if (gone) B.flown = B.flown.filter(f => !f.gone); },
    // A gap in the thorns, taken close: over the top of a low one, or turned over at the last moment before a high one
    thornsB() { const A = this.bl; if (this.mode !== 'run') return; for (const h of bushes) { if (h.k > 2 || abs(this.s - h.s) > 2) continue; if (abs(this.s - h.s) < 1.3 && abs(this.x - h.x) < 9) { const up = (this.y - floorY(h.side)) * h.side; if (h.side === this.side ? up - h.top < 1.5 && up > h.top : this.t - A.flipAt < 1.3 && !this.crossing) A.near = h; } else if (A.near === h && !this.stun) { A.near = null; this.praise('brush'); } } },
    step(dt, input) {
      old.step.call(this, dt, input); const B = this.bloom, A = this.bl; A.count++; B.wordT = max(0, B.wordT - dt); if (this.won) { B.star = 0; B.chase = null; return; } this.motesB(dt); this.chaseB(dt); if (!this.liveB) return; this.thornsB();
      if (B.star > 0) { this.shineB(dt); B.star -= dt; if (B.star <= 0) this.setB(); return; }
      A.idle += dt; if (A.comboT > 0 && (A.comboT -= dt) <= 0) B.combo = 0; if (A.idle > 7 && B.love < 1) B.love = max(0.0, B.love - 0.005 * dt); if (B.love >= 1 && !B.chase && !this.stun && (this.ground || this.mode === 'ride')) this.riseB(); }
  });
  const get = (k, f) => Object.defineProperty(P, k, { get: f, configurable: true }); get('liveB', function () { return (this.mode === 'run' || this.mode === 'ride') && !this.won; }); get('freeB', function () { return this.mode === 'run' && !this.won && !this.boss; });
  return Trail;
}
// What it sounds like: glass bells up a gentle scale as the chain goes on
const hz = m => 440 * 2 ** ((m - 69) / 12), SCALE = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90, 93], note = n => hz(SCALE[max(0, min(SCALE.length - 1, n | 0))]);
export function bloomSound(e, d, p, s) {
  if (!e.startsWith('bloom:')) return false; const B = p.bloom, c = B?.combo || 1; switch (e) {
    case 'bloom:deck': { const n = c - 1 > 12 ? 7 + (c - 1) % 6 : c - 1; s.bell(note(n), 1.5, 0.062); s.bell(note(n + 2), 1.2, 0.03, 0.09); s.bell(note(n) * 2, 0.9, 0.016, 0.18); s.noise(0.5, 2600, 6200, { vol: 0.022, q: 0.8, attack: 0.12, rev: 0.6 }); break; }
    case 'bloom:love': if (!['fresh', 'drop', 'mote'].includes(d.id)) s.bell(note(4 + min(8, c)), 0.7, 0.024 + 0.002 * min(8, c)); break;
    case 'bloom:star': SCALE.slice(2).forEach((m, i) => s.bell(hz(m), 1.8, 0.05, i * 0.07)); s.windChime(2); for (const [m, v] of [[50, 0.05], [57, 0.035], [62, 0.03], [66, 0.022], [69, 0.02]]) s.tone(hz(m), hz(m), 9, { vol: v, type: 'triangle', attack: 2.2, rev: 0.6, lp: 1400 }); s.noise(2.4, 500, 5200, { vol: 0.035, q: 0.7, attack: 1.4, rev: 0.7 }); for (let i = 0; i < 24; i++) s.bell(hz(SCALE[5 + [0, 3, 5, 7, 5, 3][i % 6]]), 0.8, 0.013, 1.4 + i * 0.4); break;
    case 'bloom:starend': [86, 81, 78, 74, 69].forEach((m, i) => s.bell(hz(m), 1.3, 0.03, i * 0.13)); break;
    case 'bloom:chase': [81, 86, 90, 86, 93].forEach((m, i) => s.bell(hz(m), 0.6, 0.045, i * 0.08)); break;
    case 'bloom:turn': s.tone(d > 0 ? 1175 : 587, d > 0 ? 587 : 1175, 0.3, { vol: 0.05, type: 'triangle', rev: 0.4 }); break;
    case 'bloom:lost': [78, 74, 71].forEach((m, i) => s.bell(hz(m), 0.7, 0.03, i * 0.15)); break;
    case 'bloom:caught': [62, 66, 69, 74, 78, 81, 86, 90, 93].forEach((m, i) => s.bell(hz(m), 1.8, 0.06, i * 0.075)); s.checkpoint(); break;
    case 'bloom:mote': s.bell(hz([81, 83, 86, 90, 93][max(0, min(4, d.n - 1))]), 1.1, 0.06); s.bell(hz([69, 71, 74, 78, 81][max(0, min(4, d.n - 1))]), 1.3, 0.04, 0.05); break;
  } return true;
}
