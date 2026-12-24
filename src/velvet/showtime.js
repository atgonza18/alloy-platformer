// Showtime: the theatre loves a show-off. Applause, roses, the Star Turn, the wave over the seats and five dancing spotlights. No graphics here.
//  p.show9 = { love 0..1, star (s left, 0 = off), combo, word, wordT (s left), n (tricks so far), slow (s of slow motion left in the fight), won (Set of numbers danced),
//    number: null | { id, x, s, y, r, k 0..1, left (s), on (false = it waits, true = it dances), out 0..1 (1 = lost), hop 0..1 (about to hop, 1 = off the floor), up (m over the floor) } }
//  events: show:love {n, word, id} | show:star | show:starend | show:wave | show:slow | show:number id | show:numberhop | show:numberwon id | show:numberlost id | show:rose
// showtime(Masque) goes in after arm(Masque).
import { has, place } from './trail.js';
import { drops } from './layout.js';
const { sin, cos, PI, max, min, abs, hypot } = Math, TAU = PI * 2, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), smooth = t => (t = clamp(t), t * t * (3 - 2 * t)), near = (x, t, m) => x + clamp(t - x, -m, m), hash = n => { const q = sin(n * 127.1 + 3.7) * 43758.5453; return q - Math.floor(q); };
export const STAR = 12, DANCE = 14, LIGHT = 2.2, LATE = 1.5;
const HOPS = [[6.6, 7.4], [11.2, 12.0]], RESTS = [[3.6, 4.4], [8.8, 9.6]];
// Where a light waits and how it dances: c the middle, a and b its reach, kind of figure.
const eight = (w, a, b) => [a * sin(w), b * sin(2 * w)], bloom = (w, a, b) => { const r = 0.62 + 0.38 * cos(3 * w); return [a * r * sin(w), b * r * cos(w)]; }, loop = (w, a, b) => [a * sin(w) + 0.22 * a * sin(3 * w), b * cos(w) - 0.22 * b * cos(3 * w)];
export const NUMBERS = [
  { id: 'foyer', x: 0, s: 14, y: 0, a: 7.5, b: 5.5, w0: 0, fig: loop, dir: 1 }, { id: 'stalls', x: -0.5, s: 143, y: 2.6, a: 7.5, b: 5.5, w0: 0, fig: eight, dir: 1 }, { id: 'ward', x: -72, s: 236, y: 2, a: 7.5, b: 8, w0: 0, fig: bloom, dir: 1 },
  { id: 'store', x: 60, s: 232, y: 2, a: 8, b: 7, w0: 0, fig: eight, dir: -1 }, { id: 'flyw', x: -73, s: 248, y: 30, a: 7, b: 8.5, w0: 0, fig: loop, dir: -1 }];
// What he does and what it is worth: [love, words]
const TRICKS = {
  in: [0.07, ['Into the dark', 'Now you see him', 'Vanished']], out: [0.075, ['Ta-da', 'And back again', 'There he is']], seat: [0.05, ['Boing', 'Best seat', 'Pardon me']], bounce: [0.05, ['Up he goes', 'Boing']], grind: [0.085, ['Sparks', 'On the edge', 'Polished']], rope: [0.08, ['Fly him up', 'Going up']], float: [0.045, ['He flies', 'Light as a feather']],
  cross: [0.11, ['Silk to silk', 'No seams']], drum: [0.07, ['Drum roll', 'Ba-dum']], key: [0.03, ['Pianissimo', 'He plays, too']], twirl: [0.055, ['Pirouette', 'What a twirl']], beat: [0.13, ['Exit, stage left', 'Curtains for him', 'Thank you, next']], land: [0.07, ['What a leap', 'Nailed it']], duet: [0.2, ['A duet']], catch: [0.1, ['Good dog']], stray: [0.14, ['Aww']],
  parry: [0.12, ['Returned to sender']], bag: [0.06, ['Mind your heads']], way: [0.12, ['How clever']], wave: [0.2, ['The wave']], pipe: [0.05, ['Whoosh']], ball: [0.02, ['Roll up, roll up']], stamp: [0.1, ['Thunder']] }, HEARD = { 'foe:parry': 'parry', 'foe:way': 'way', 'foe:foxbite': 'parry' };
const CHEER = ['', '', '', 'Bravo', 'Bravo', 'Encore', 'Encore', 'Magnifico', 'Magnifico', 'Show-stopper', 'Show-stopper', 'Legend'];

export function showtime(Masque) {
  if (Masque.showtime) return Masque; Masque.showtime = true; const P = Masque.prototype, old = {}; for (const k of ['reset', 'step', 'hurt', 'shower', 'save', 'load']) old[k] = P[k];
  Object.assign(P, {
    reset() { if (!this.raw9) { const raw = this.raw9 = this.event; this.event = (e, d, f) => { raw(e, d, f); if (this.show9 && !e.startsWith('show:')) this.heard9(e, d); }; } const S = this.show9 = { love: 0, star: 0, combo: 0, word: '', wordT: 0, n: 0, slow: 0, won: new Set(), number: null }; this.act9 = { last: [], ever: new Set(), comboT: 0, idle: 0, seats: new Set(), spinAt: -9, slowAt: -99, wait: {}, told: 0, dance: null, r: 0, roses: [] }; old.reset.call(this); S.love = 0; },
    save() { return { ...old.save.call(this), dances: [...this.show9.won] }; },
    load(o) { let q = o; if (typeof q === 'string') try { q = JSON.parse(q); } catch { q = null; } const ok = old.load.call(this, o); if (Array.isArray(q?.dances)) for (const id of q.dances) if (NUMBERS.some(n => n.id === id)) this.show9.won.add(id); return ok; },
    hurt(dx, ds) { if (this.show9.star > 0 && this.free9) return false; const h = old.hurt.call(this, dx, ds); if (h) { this.show9.love = max(0, this.show9.love - 0.12); this.show9.combo = 0; } return h; },
    // --- The house likes what it sees
    trick9(id, more = 1) {
      const S = this.show9, A = this.act9, T = TRICKS[id]; if (!T || !this.live9 && id !== 'beat') return; const same = A.last.filter(q => q === id).length, first = !A.ever.has(id); A.ever.add(id); A.last.push(id); if (A.last.length > 7) A.last.shift(); if (same < 4) { S.combo = A.comboT > 0 ? S.combo + 1 : 1; A.comboT = 4.5; } A.idle = 0; S.n++;
      const g = T[0] * more * [1, 0.7, 0.45, 0.25, 0.12, 0.06, 0.04, 0.03][same] * (first ? 1.7 : 1) * (1 + 0.07 * min(S.combo, 9)); if (S.star <= 0) S.love = min(1, S.love + g);
      if (same < 3) { const c = CHEER[min(S.combo, CHEER.length - 1)]; S.word = c && S.combo % 2 ? c : T[1][S.n % T[1].length]; S.wordT = 1.7; this.event('show:love', { n: g, word: S.word, id }); if (g > 0.05 && S.combo > 1) this.roses9(id === 'wave' ? 8 : min(4, 1 + (S.combo >> 1))); }
    },
    // Roses out of the dark, from in front of him, high up. They fall, then they come to him.
    roses9(n, x = this.x, s = this.s, y = this.y) { const A = this.act9, f = (this.look ?? this.yaw + PI) + 0; for (let i = 0; i < n && A.roses.length < 26; i++) { const h = ++A.r, a = f + (hash(h) - 0.5) * 2.6, d = 5 + 2.5 * hash(h + 50), up = 4.6 + 1.6 * hash(h + 99); const b = { x: x + sin(a) * d, s: s + cos(a) * d, y: y + up, vx: -sin(a) * d * 0.75, vs: -cos(a) * d * 0.75, vy: 1.5 + hash(h + 7), t: -0.12 * i, rose: true }; A.roses.push(b); this.beads.push(b); } },
    shower(dt) { const A = this.act9; if (!A.roses.length) return old.shower.call(this, dt); this.beads = this.beads.filter(b => !b.rose); old.shower.call(this, dt); let gone = false; for (const b of A.roses) { b.t += dt; if (b.t < 0) continue; if (b.t < 0.95 && !b.silver) { b.vy -= 9 * dt; b.x += b.vx * dt; b.s += b.vs * dt; b.y = max(b.y + b.vy * dt, this.y + 0.15); continue; } const X = this.x - b.x, S = this.s - b.s, Y = this.y + 0.7 - b.y, l = hypot(X, S, Y) || 1, v = 8 + 30 * max(0, b.t - (b.silver ? 0 : 0.95)); if (l < v * dt + 0.4 || b.t > 3) { b.gone = gone = true; this.event('show:rose', b); if (this.show9.star <= 0 && this.live9) this.show9.love = min(1, this.show9.love + 0.003); continue; } b.x += X / l * v * dt; b.s += S / l * v * dt; b.y += Y / l * v * dt; } if (gone) A.roses = A.roses.filter(b => !b.gone); this.beads.push(...A.roses); },
    heard9(e, d) {
      const A = this.act9, S = this.show9; switch (e) {
        case 'jump': if (S.star > 0 && this.free9 && this.form !== 2) this.vy *= 1.1; return;
        case 'spin': A.spinAt = this.t; if (!this.ground && !this.paper) this.trick9('twirl'); return;
        case 'land': if (typeof d === 'number' && d > 0.8 && !this.paper) this.trick9('land'); return;
        case 'morph': if (d === 3 && !this.paper && this.ground) this.trick9('ball'); return;
        case 'lost': S.combo = 0; S.love = max(0, S.love - 0.2); if (A.dance) this.undance9(false); return;
        case 'hit': S.combo = 0; return;
        case 'boss': case 'gift': case 'drain': case 'pour': if (S.star > 0) this.starend9(); if (A.dance) this.undance9(false); return;
      }
      if (d && d.kind === 'seat' && !this.paper && e !== 'land') { const L = A.seats; if (!L.has(d)) L.add(d); if (L.size >= 4) { L.clear(); this.trick9('wave'); this.vy = max(this.vy, 15.2); this.event('show:wave'); } else this.trick9('seat'); return; }
      const id = HEARD[e] || e; if (TRICKS[id] && !(e === 'bag' && !d?.land)) this.trick9(id);
    },
    // --- Star Turn
    star9() { const S = this.show9; S.star = STAR; S.love = 1; S.word = 'Star turn'; S.wordT = 2.4; this.event('show:star'); this.roses9(8); if (this.drain > 0) this.react?.('clap', 1); },
    starend9() { const S = this.show9; S.star = 0; S.love = 0.25; this.event('show:starend'); },
    shine9(dt, px, ps) { // what the Star Turn does after an ordinary step
      if (!this.free9) return; const g = this.ground, v = hypot(this.vx, this.vs);
      if (!this.stun && !this.mant && !(this.liftT > 0) && g?.kind !== 'rail' && v > 1) { const x = this.x, s = this.s, k = (g ? 0.25 : 0.12) * dt; this.x += this.vx * k; this.s += this.vs * k; this.solids(x, s); this.bounds(); this.gate(ps); }
      if (this.count % 3) return; for (const f of this.foes) if (!f.dead && !f.off && f.kind !== 'overture' && !['gulped', 'shot', 'flung', 'jam', 'chew', 'ridden'].includes(f.state) && abs(f.x - this.x) < 1.8 && hypot(f.x - this.x, f.s - this.s) < 1.65 && abs(f.d.y + f.u - this.y) < 1.7) { this.beat(f); break; }
      if (this.count % 6 || this.act9.roses.length > 22) return; for (const q of drops) { if (this.caught.has(q) || q.screen || !has(this, q)) continue; const c = place(q); if (abs(c[1] - this.s) > 9 || hypot(c[0] - this.x, c[1] - this.s, c[2] - this.y) > 9 || !this.clear(this.x, this.s, this.y + 0.8, c[0], c[1], c[2])) continue; this.caught.add(q); this.event('drop', c); const b = { x: c[0], s: c[1], y: c[2], vx: 0, vs: 0, vy: 0, t: 0, rose: true, silver: true }; this.act9.roses.push(b); this.beads.push(b); break; }
    },
    // --- The dancing spotlights
    path9(n, w) { const [a, b] = n.fig(w * n.dir, n.a, n.b); return [n.x + a, n.s + b]; },
    dance9(dt) {
      const S = this.show9, A = this.act9; let D = A.dance; if (!D) { S.number = null; if (!this.live9 || this.duel9) return; for (const n of NUMBERS) if (!S.won.has(n.id) && abs(n.y - this.y) < 12 && abs(n.x - this.x) < 48 && abs(n.s - this.s) < 48) { const [x, s] = this.path9(n, n.w0), q = A.wait[n.id] ||= { id: n.id, x, s, y: n.y, r: LIGHT, k: 0, left: DANCE, on: false, out: 0, hop: 0, up: 0, rest: 0 }; S.number = q; const l = hypot(this.x - q.x, this.s - q.s); if (q.rest > 0) { q.rest = l > 4 ? q.rest - dt : max(q.rest, 1); return; } if (this.paper || abs(this.y - n.y) > 2.5) return; if (l < 9 && !A.told && this.noticeT <= 0 && !S.star) { A.told = 1; this.say('A dancing light. Step in and stay with it', 3); }
          if (l < LIGHT * 0.8 && this.ground) { A.dance = D = { n, q, t: 0, w: n.w0, ok: [0, 0], out: 0, v: 0 }; q.on = true; q.k = 0; S.word = 'Follow the light'; S.wordT = 2; this.event('show:number', n.id); } return; } return; }
      const { n, q } = D; if (!this.live9 || this.duel9 || this.paper) { this.undance9(false); return; } const was = D.t; D.t += dt; const rest = RESTS.some(([a, b]) => D.t > a && D.t < b), v = rest ? 0 : (D.t < 1.2 ? 2.4 : 4.4 + 0.5 * sin(D.t * 1.3)); D.v = near(D.v, v, dt * 11); const p0 = this.path9(n, D.w), p1 = this.path9(n, D.w + 0.01), m = max(0.8, hypot(p1[0] - p0[0], p1[1] - p0[1]) / 0.01); D.w += D.v * dt / m; [q.x, q.s] = this.path9(n, D.w);
      q.hop = q.up = 0; HOPS.forEach(([a, b], i) => { if (D.t > a - 0.9 && D.t < b) { q.hop = clamp((D.t - a + 0.9) / 0.9); if (D.t > a) q.up = 1.1 * sin(PI * (D.t - a) / (b - a)); if (was <= a - 0.9 || was < a && D.t >= a) this.event('show:numberhop', D.t >= a ? 1 : 0); if (D.t > a - 0.25 && !this.ground) D.ok[i] = 1; } if (was < b && D.t >= b) if (D.ok[i]) { D.in = (D.in || 0) + 0.7; S.word = 'Hop'; S.wordT = 1; if (i) this.roses9(3); } else { D.out += 0.9; S.word = 'Jump with it'; S.wordT = 1.6; } });
      const l = hypot(this.x - q.x, this.s - q.s), here = l < LIGHT + 0.25 && abs(this.y - n.y) < 4.5; if (here) { D.in = (D.in || 0) + dt; D.out = max(0, D.out - dt * 1.2); } else D.out += dt; q.out = clamp(D.out / LATE); q.k = clamp((D.in || 0) / (DANCE * 0.97)); q.left = max(0, DANCE - D.t); A.idle = 0; A.comboT = max(A.comboT, 1); if (D.out >= LATE) this.undance9(false); else if (D.t >= DANCE) this.undance9(true); },
    undance9(won) { const S = this.show9, A = this.act9, D = A.dance; if (!D) return; A.dance = null; const q = D.q; q.on = false; q.k = q.out = q.hop = q.up = 0; q.left = DANCE; q.rest = 3; if (won) { S.won.add(q.id); S.number = null; S.love = S.star > 0 ? S.love : 1; S.word = 'Standing ovation'; S.wordT = 2.6; this.event('show:numberwon', q.id); this.roses9(18); this.burst({ x: this.x, s: this.s, y: this.y, seed: 1 }, 8, 1.4); if (this.drain > 0) this.react?.('clap', 1); } else { [q.x, q.s] = this.path9(D.n, D.n.w0); this.event('show:numberlost', q.id); } },
    // --- One step
    step(dt, input) {
      const S = this.show9, A = this.act9; if (S.slow > 0) { S.slow -= dt; dt *= 0.5; } const px = this.x, ps = this.s; old.step.call(this, dt, input);
      S.wordT = max(0, S.wordT - dt); if (this.won) { S.star = 0; S.number = null; return; } const g = this.ground; if (A.seats.size && (this.paper || this.rope || g && g.kind !== 'seat')) A.seats.clear(); this.dance9(dt); if (!this.live9) return;
      if (S.star > 0) { this.shine9(dt, px, ps); S.star -= dt; if (S.star <= 0) this.starend9(); return; }
      if (this.grinding) { S.love = min(1, S.love + 0.045 * dt); A.idle = 0; A.comboT = max(A.comboT, 1.5); } A.idle += dt; if (A.comboT > 0 && (A.comboT -= dt) <= 0) S.combo = 0; if (A.idle > 5) S.love = max(0, S.love - 0.006 * dt);
      if (S.love >= 1 && !A.dance) { if (this.duel9) { if (this.hp < 3) { this.hp++; S.love = 0.05; S.word = 'They love you'; S.wordT = 2; this.event('foe:heal'); } else if (this.t - A.slowAt > 8) { A.slowAt = this.t; S.slow = 1.6; S.love = 0.05; S.word = 'Breathless'; S.wordT = 1.8; this.event('show:slow'); } } else if (this.free9 && g && !this.stun) this.star9(); }
    }
  });
  // free9: the boost only on his own feet, in the house, never in the fight.
  const get = (k, f) => Object.defineProperty(P, k, { get: f, configurable: true });
  get('live9', function () { return this.mode === 'run' && !this.watching && !this.draining && !this.won; }); get('duel9', function () { return !!this.boss && !this.won; }); get('free9', function () { return this.live9 && !this.duel9 && !this.paper && !this.rope && !this.riding && !this.grip && !this.crank; });
  return Masque;
}
