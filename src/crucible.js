// White Heat, and everything in the Crucible that answers to it: fire, drop-hammers, slag plugs, moulds, the stack, the ferry
// and the slag-gobs. Outside Sector 3 this module does nothing.
import * as THREE from 'three';

const V3 = THREE.Vector3;
const HEAT_T = 6, HEAT_SHORT = 2.6, HEAT_COST = 5, ATK_DUR = 0.42;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createCrucible(A) {
  const { world: W, P, FORM, FORMS, sfx, fx, char, cam, beads } = A;
  const on = W.level === 3;
  const S = { owned: false, heat: 0, heatMax: HEAT_T, k: 0, cine: 0, clock: 0, melted: 0, ride: false, emit: 0, told: {}, cd: {} };
  if (!on) return { S, on, heatDown() { return false; }, pre() {}, step() {}, frame() {}, reset() {}, respawn() {}, dispose() {}, cineIgnite() {}, get hot() { return false; }, get owned() { return false; }, set owned(v) {}, heatK: 0, gobs: [] };

  const _v = new V3();
  const snd = (n, ...a) => { if (sfx[n]) sfx[n](...a); };
  const near = (x, y, z, range) => clamp(1.25 - Math.hypot(P.pos.x - x, P.pos.y - y, P.pos.z - z) / range, 0, 1);
  // a hint that will not repeat more often than every few seconds
  const tell = (key, text, every = 3.5) => { if ((S.cd[key] || 0) > S.clock) return; S.cd[key] = S.clock + every; A.hint(text); };
  const hot = () => S.heat > 0;

  // ---------------------------------------------------------------- white heat
  function heatDown() {
    if (!A.playing() || P.dead > 0) return false;
    if (!S.owned) { sfx.deny(); A.hint('No fire yet · the Kiln Heart waits on the hearth ahead'); return false; }
    if (S.heat > 0.5) return false;
    if (P.mass <= 0) { sfx.deny(); A.hint('No mass to burn · find some mercury'); return false; }
    const full = P.mass >= HEAT_COST; A.addMass(-Math.min(P.mass, HEAT_COST));
    S.heat = S.heatMax = full ? HEAT_T : HEAT_SHORT; S.melted = 0;
    snd('ignite'); char.flash = 0.5; char.burst(0.9); char.kickSquash(3); cam.shake = Math.max(cam.shake, 0.25);
    const p = P.pos; fx.ring(p.x, p.y + 0.1, p.z, new THREE.Color(2.4, 1.0, 0.2), 3.2, 0.45);
    fx.burst(p.x, p.y + 0.8, p.z, 26, 5, 0.6, 0.3, 3.0, 1.5, 0.4, { drag: 2, grav: -3 });
    if (!full) A.hint(`Under ${HEAT_COST} mass · a short burn`);
    return true;
  }
  function endHeat(quenched) {
    if (S.heat <= 0) return; S.heat = 0;
    if (!quenched) { snd('cool'); const p = P.pos; fx.burst(p.x, p.y + 0.9, p.z, 10, 1.6, 0.8, 0.5, 0.5, 0.5, 0.55, { grav: -2, drag: 1.5, a: 0.35, grow: 1.5 }); }
  }

  // ---------------------------------------------------------------- slag-gobs
  const gobs = W.gobSpawns.map((sp, i) => ({ sp, i, home: new V3(sp.x, sp.y, sp.z), pos: new V3(sp.x, sp.y, sp.z), vel: new V3(), state: 'idle', t: 0.6 + (i % 3) * 0.35, yaw: i * 1.7, sq: 0, dead: 0, ...W.mkGob(i) }));
  function gobDie(g, how) {
    g.state = 'dead'; g.dead = 0.45; snd('gobSplat');
    fx.burst(g.pos.x, g.pos.y + 0.4, g.pos.z, 18, 4.5, 0.6, 0.3, 2.8, 0.9, 0.12, { grav: 9, up: 2.5 }); fx.burst(g.pos.x, g.pos.y + 0.4, g.pos.z, 10, 3, 0.7, 0.34, 0.3, 0.26, 0.3, { grav: 9, up: 2, a: 0.8 });
    if (how === 'melt') { A.addMass(3); S.melted++; char.flash = Math.max(char.flash, 0.3); if (S.melted >= 3) A.secret('meltdown'); }
    else { let k = 0; for (const b of beads) { if (b.on || k >= 2) continue; const an = Math.random() * 6.283; b.on = true; b.t = 0; b.pos.set(g.pos.x, g.pos.y + 0.5, g.pos.z); b.vel.set(Math.cos(an) * 2, 6.5, Math.sin(an) * 2); k++; } }
  }
  function gobsHome() { for (const g of gobs) { g.state = 'idle'; g.pos.copy(g.home); g.vel.set(0, 0, 0); g.t = 0.6 + (g.i % 3) * 0.35; g.dead = 0; g.sq = 0; } }

  // ---------------------------------------------------------------- before the physics step: things that move or give way
  function pre(dt) {
    S.clock += dt;
    const p = P.pos, F = FORMS[P.form], alive = P.dead <= 0;
    // the ferry carries whoever stands on it (and whoever jumped from it, until they land somewhere else)
    const fe = W.ferry;
    if (fe.active) {
      const rider = alive && P.onGround && P.ground === fe.c;
      if (fe.dir === 0) {
        const atA = fe.u < 0.5, other = atA ? fe.b : fe.a;
        if (rider) { fe.wait += dt; if (fe.wait > 0.5) { fe.dir = atA ? 1 : -1; fe.wait = 0; snd('lever'); } }
        else if (alive && P.onGround && Math.hypot(p.x - other.x, p.z - other.z) < 7.5 && Math.abs(p.y - other.y) < 2) { fe.wait += dt; if (fe.wait > 0.9) { fe.dir = atA ? 1 : -1; fe.wait = 0; } }
        else fe.wait = Math.min(fe.wait, 0);
      } else {
        const L = fe.a.distanceTo(fe.b), e = clamp(Math.min(fe.u, 1 - fe.u) * 9 + 0.12, 0.12, 1), u0 = fe.u;
        fe.u = clamp(fe.u + fe.dir * dt * 3.2 * e / L, 0, 1);
        if (Math.floor(fe.u * 22) !== Math.floor(u0 * 22)) snd('beltTick', near(fe.pos.x, fe.pos.y, fe.pos.z, 20));
        if (fe.u <= 0 || fe.u >= 1) { fe.dir = 0; fe.wait = -1.6; }
      }
      _v.lerpVectors(fe.a, fe.b, fe.u);
      const dx = _v.x - fe.pos.x, dy = _v.y - fe.pos.y, dz = _v.z - fe.pos.z, c = fe.c;
      fe.pos.copy(_v); c.x = _v.x; c.z = _v.z; c.min.set(_v.x - fe.r, _v.y - 0.5, _v.z - fe.r); c.max.set(_v.x + fe.r, _v.y, _v.z + fe.r);
      if (alive && (rider || S.ride)) { p.x += dx; p.z += dz; if (rider) p.y += dy; }
    }
    // drop-hammers
    for (const h of W.hammers) {
      const Pd = h.period, tt = (S.clock + h.phase) % Pd; let st, off;
      if (tt < 0.3) { st = 'down'; off = 0; }
      else if (tt < 1.0) { st = 'lift'; const u = (tt - 0.3) / 0.7; off = h.lift * u * u * (3 - 2 * u); }
      else if (tt < Pd - 0.65) { st = 'up'; off = h.lift; }
      else if (tt < Pd - 0.15) { st = 'warn'; off = h.lift; }
      else { st = 'drop'; const u = (tt - (Pd - 0.15)) / 0.15; off = h.lift * (1 - u * u); }
      const impact = st === 'down' && h.state !== 'down';
      h.state = st; h.off = off; h.c.min.y = h.y + off; h.c.max.y = h.y + h.lift + h.hh + 1.3;   // the collider runs up the ram, so nobody rides the head
      if (impact) {
        const k = near(h.x, h.y, h.z, 24);
        if (k > 0.04) { snd('hammer', k); cam.shake = Math.max(cam.shake, 0.5 * k * k); fx.burst(h.x, h.y + 0.1, h.z, 14, 6, 0.45, 0.2, 3.0, 1.6, 0.4, { flat: true, drag: 2, grav: 6 }); fx.ring(h.x, h.y + 0.08, h.z, new THREE.Color(1.6, 0.7, 0.2), 2.6, 0.3); }
        const r = h.rocker;
        if (r) {
          r.k = 1; snd('rocker', k);
          if (alive && A.playing() && P.onGround && Math.hypot(p.x - r.seat.x, p.z - r.seat.z) < 0.85 && Math.abs(p.y - r.seat.y) < 0.25) {
            P.onGround = false; P.ground = null; P.jumping = false; P.coyote = 0;
            if (P.form === FORM.SPRING) { P.vel.set(0, 23.5, -4.6); P.launchT = 1.5; sfx.boing(); char.kickSquash(8); char.burst(0.6); fx.ring(p.x, p.y + 0.1, p.z, new THREE.Color(0.4, 1.4, 1.3), 2.4, 0.4); fx.burst(p.x, p.y + 0.2, p.z, 14, 4, 0.5, 0.26, 0.5, 1.5, 1.4, { flat: true, drag: 2 }); }
            else { P.vel.y = 8; A.hint('Only a SPRING stores the blow · coil up and wait for the hammer'); }
          }
        }
      }
      if ((st === 'drop' || st === 'down') && alive && A.playing() && Math.abs(p.x - h.x) < h.hw / 2 + F.r * 0.5 && Math.abs(p.z - h.z) < h.hd / 2 + F.r * 0.5 && p.y + F.h > h.y + off + 0.04 && p.y < h.y + off + h.hh * 0.5) {
        const sz = p.z >= h.z ? 1 : -1; p.z = h.z + sz * (h.hd / 2 + F.r + 0.08); P.onGround = false; P.ground = null;
        A.hurt(0, sz);
      }
    }
    // slag plugs: a white-hot ball at speed goes straight through
    for (const s of W.slags) {
      if (s.broken || !alive) continue;
      const dz = s.z - p.z, adz = Math.abs(dz);
      if (Math.abs(p.x - s.x) > s.w / 2 + 0.1 || p.y < s.y - 2.5 || p.y > s.y + s.h || adz > s.th / 2 + F.r + 0.6) continue;
      const toward = P.vel.z * Math.sign(dz), reach = adz - s.th / 2 - F.r;
      if (reach > toward * dt + 0.06 || toward < 0.5) continue;
      if (hot() && P.form === FORM.BALL && toward > 6) {
        s.broken = true; s.c.off = true; P.vel.x *= 0.9; P.vel.z *= 0.88;
        snd('slagBreak'); cam.shake = Math.max(cam.shake, 0.6); A.hitStop(0.06); char.flash = Math.max(char.flash, 0.4);
        for (let i = 0; i < 3; i++) { const y = s.y + 0.6 + i * 1.4; fx.burst(s.x, y, s.z, 16, 9, 0.8, 0.34, 3.0, 1.1, 0.14, { grav: 12, drag: 0.6, up: 2 }); fx.burst(s.x, y, s.z, 10, 7, 1.0, 0.4, 0.32, 0.28, 0.32, { grav: 14, drag: 0.5, up: 3, a: 0.9 }); }
        fx.ring(s.x, s.y + 0.1, s.z, new THREE.Color(2.4, 0.9, 0.2), 4.2, 0.5);
      } else if (S.clock > s.cd) {
        s.cd = S.clock + 1.3; snd('slagThud'); cam.shake = Math.max(cam.shake, 0.14);
        A.hint(!S.owned ? 'Slag · it will take fire to get through this' : P.form !== FORM.BALL ? 'Slag · only a white-hot BALL breaks it' : !hot() ? 'Not hot enough · ignite, then roll' : 'Too slow · take a longer run-up');
      }
    }
  }

  // ---------------------------------------------------------------- after the physics step: touch, burn, cast, climb
  function step(dt) {
    const p = P.pos, F = FORMS[P.form], alive = P.dead <= 0;
    if (P.onGround) S.ride = P.ground === W.ferry.c;
    // the burn
    if (S.heat > 0) {
      S.heat -= dt;
      S.emit += dt * 26;
      while (S.emit >= 1) { S.emit -= 1; fx.emit(p.x + (Math.random() - 0.5) * 0.6, p.y + Math.random() * F.h, p.z + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.8, 1.4 + Math.random() * 1.6, (Math.random() - 0.5) * 0.8, 0.5, 0.1 + Math.random() * 0.08, 3.0, 1.5, 0.35, { drag: 1, a: 0.9 }); }
      if (S.heat <= 0) { S.heat = 1e-6; endHeat(false); }
    }
    P.hot = S.heat > 0;
    const isHot = P.hot;
    // the Kiln Heart
    const kh = W.kiln;
    if (!kh.taken && alive && Math.hypot(p.x - kh.pos.x, p.z - kh.pos.z) < 1.55 && Math.abs(p.y + 0.9 - kh.pos.y) < 2.3) { kh.taken = true; S.owned = true; A.startCine(false, 'heat'); return; }
    // burners
    for (const j of W.jets) {
      if (!j.steady) {
        const tt = (S.clock + j.phase) % j.period, lit = tt < j.period * j.duty, pilot = tt > j.period - 0.45;
        if (lit && !j.on) { const k = near(j.x + j.len / 2, j.y, j.z, 18); if (k > 0.04) snd('flame', k); }
        j.on = lit; j.k += ((lit ? 1 : pilot ? 0.16 : 0) - j.k) * Math.min(1, dt * 16);
      }
      if (alive && !isHot && j.k > 0.6 && p.x + F.r > j.x && p.x - F.r < j.x + j.len && Math.abs(p.z - j.z) < j.r + F.r * 0.7 && p.y < j.y + j.r && p.y + F.h > j.y - j.r) A.hurt(0, p.z >= j.z ? 1 : -1);
    }
    // fire doors: shut to anything cold
    for (const c of W.curtains) {
      const inX = Math.abs(p.x - c.x) < c.w / 2 + 0.2, dz = p.z - c.z, inY = p.y < c.y + c.h && p.y + F.h > c.y;
      c.c.off = isHot;
      c.part += ((isHot && inX && inY && Math.abs(dz) < 3 ? 1 : 0) - c.part) * Math.min(1, dt * 8);
      if (alive && !isHot && inX && inY && Math.abs(dz) < 0.25 + F.r + 0.1) { A.hurt(0, dz >= 0 ? 1 : -1); if (S.owned) tell('curtain', 'The fire door burns anything cold · ignite first'); }
    }
    for (const r of W.rockers) r.k = Math.max(0, r.k - dt * 1.5);
    for (const d of W.doors) d.c.off = d.open && d.k > 0.55;
    // moulds: white-hot liquid in the basin casts the part
    for (const m of W.moulds) {
      if (m.done) continue;
      const b = m.basin, inB = alive && Math.abs(p.x - b.x) < 1.05 && p.z > b.z - 1.4 && p.z < b.z + 1.9 && Math.abs(p.y - b.y) < 0.4;
      if (m.t < 0) {
        if (inB && P.form === FORM.PUDDLE) { if (isHot) { m.t = 0; snd('castPour'); char.flash = 0.4; } else tell('mould', S.owned ? 'The mould only takes white-hot metal · ignite in here' : 'A mould · it wants metal hotter than this'); }
      } else {
        m.t += dt; P.vel.x = 0; P.vel.z = 0; p.x += (b.x - p.x) * Math.min(1, dt * 7); p.z += (b.z - p.z) * Math.min(1, dt * 7);
        if (Math.random() < dt * 30) fx.emit(m.top.x + (Math.random() - 0.5) * 1.2, m.top.y - 0.1, m.top.z + (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 2, 2 + Math.random() * 3, (Math.random() - 0.5) * 2, 0.5, 0.12, 3.0, 1.6, 0.4, { grav: 6 });
        if (m.t >= 1.0) { m.done = true; m.fly = 0; m.arrived = false; m.item.visible = true; snd('castDone'); cam.shake = Math.max(cam.shake, 0.2); fx.burst(m.top.x, m.top.y, m.top.z, 26, 5, 0.7, 0.3, 3.0, 1.8, 0.5, { grav: 7, up: 3 }); }
      }
    }
    // the stack: rising air only carries metal that is white-hot
    for (const f of W.flues) {
      const inside = Math.hypot(p.x - f.x, p.z - f.z) < f.r && p.y > f.y0 && p.y < f.y1 + 1.5;
      if (inside && isHot && P.form === FORM.INFLATE) { P.inVent = true; P.ventV = clamp((f.y1 - p.y) * 3, 0.05, 10); }
      else if (inside && alive && !P.onGround && P.form === FORM.INFLATE && !isHot) tell('flue', 'Cold metal sinks in the stack · ignite to rise');
      else if (inside && alive && isHot && P.onGround && P.form !== FORM.INFLATE) tell('flue2', A.usingPad() ? 'Jump with A, then hold A again in the air' : A.isTouch ? 'Now jump, and tap JUMP again in mid-air' : 'Now jump, and hold SPACE in mid-air', 6);
      f.k += ((inside && isHot ? 1 : 0) - f.k) * Math.min(1, dt * 3);
    }
    // quench pools: plunge in white-hot and the temper mends
    for (const pl of W.pools) {
      if (!alive || S.clock < pl.cd || Math.abs(p.y - pl.y) > 0.5 || Math.hypot(p.x - pl.x, p.z - pl.z) > pl.r - 0.1) continue;
      if (isHot) {
        pl.cd = S.clock + 2.5; endHeat(true); snd('quench'); char.flash = 0.6; char.burst(1);
        for (let i = 0; i < 34; i++) fx.emit(pl.x + (Math.random() - 0.5) * 2.4, pl.y + 0.2, pl.z + (Math.random() - 0.5) * 2.4, (Math.random() - 0.5) * 1.5, 2 + Math.random() * 3.5, (Math.random() - 0.5) * 1.5, 1.4, 0.7, 0.75, 0.8, 0.85, { grow: 2.4, drag: 1.2, a: 0.3 });
        if (!A.heal(1)) A.hint('Quenched · your temper is already whole');
        A.secret('quench');
      } else { pl.cd = S.clock + 1.2; sfx.splash(0.6); fx.burst(p.x, pl.y + 0.15, p.z, 8, 2.2, 0.5, 0.26, 0.5, 1.0, 1.0, { grav: 8, up: 2, a: 0.6 }); }
    }
    // slag-gobs
    const cb = A.combat(), ak = cb && cb.S.atkT > 0 ? 1 - cb.S.atkT / ATK_DUR : -1, spin = ak > 0.1 && ak < 0.8;
    for (const g of gobs) {
      if (g.state === 'dead') { g.dead = Math.max(0, g.dead - dt); continue; }
      const dx = p.x - g.pos.x, dz = p.z - g.pos.z, d = Math.hypot(dx, dz), dy = p.y - g.pos.y;
      if (g.state === 'idle') {
        g.t -= dt;
        if (g.t <= 0) {
          const chase = alive && d < 10 && Math.abs(dy) < 2.5 && g.pos.distanceTo(g.home) < 9;
          let ax, az, len;
          if (chase) { ax = dx / (d || 1); az = dz / (d || 1); len = clamp(d - 0.3, 0.8, 2.5); }
          else { const hx = g.home.x - g.pos.x, hz = g.home.z - g.pos.z, hd = Math.hypot(hx, hz); if (hd > 2.5) { ax = hx / hd; az = hz / hd; } else { const a = Math.random() * 6.283; ax = Math.cos(a); az = Math.sin(a); } len = 1.1; }
          const gy = A.groundAt(g.pos.x + ax * len, g.pos.z + az * len, g.pos.y + 0.4);
          if (Math.abs(gy - g.pos.y) < 0.35) { g.state = 'hop'; g.vel.set(ax * len / 0.5, 6, az * len / 0.5); g.yaw = Math.atan2(ax, az); if (d < 15) snd('gobHop', clamp(1.2 - d / 15, 0, 1)); }
          g.t = chase ? 0.5 + Math.random() * 0.3 : 0.9 + Math.random() * 0.9;
        }
      } else {
        g.vel.y -= 24 * dt; g.pos.addScaledVector(g.vel, dt);
        const gy = A.groundAt(g.pos.x, g.pos.z, g.pos.y + 0.5);
        if (g.vel.y < 0 && g.pos.y <= gy) { g.pos.y = gy; g.state = 'idle'; g.sq = 1; }
        else if (g.pos.y < W.killY) { g.state = 'dead'; g.dead = 0; }
      }
      g.sq = Math.max(0, g.sq - dt * 4);
      if (g.state === 'dead') continue;
      if (spin && d < 2.35 && Math.abs(dy) < 1.6) { gobDie(g, 'spin'); continue; }
      if (alive && d < 0.5 + F.r + 0.12 && dy > -1.3 && dy < 1.1) { if (isHot) gobDie(g, 'melt'); else A.hurt(d > 0.01 ? dx / d : 0, d > 0.01 ? dz / d : 1); }
    }
    // the gold under the casting floor
    const zi = W.zones.ingot;
    if (alive && P.onGround && Math.abs(p.y - zi.y) < 0.3 && Math.hypot(p.x - zi.x, p.z - zi.z) < zi.r && p.x > 7.25) A.secret('ingot');
  }

  // ---------------------------------------------------------------- per frame: looks
  function frame(dt, t) {
    S.cine = Math.max(0, S.cine - dt);
    const burning = S.heat > 0 ? (S.heat < 1.3 ? 0.55 + 0.45 * Math.sin(t * 34) : 1) : S.cine > 0 ? 1 : 0;
    S.k += (burning - S.k) * Math.min(1, dt * (burning > S.k ? 14 : 7));
    char.white = S.k;
    for (const g of gobs) {
      const m = g.grp;
      if (g.state === 'dead') { m.visible = g.dead > 0.01; const k = g.dead / 0.45; m.scale.set(1 + (1 - k) * 0.9, Math.max(0.02, k * 0.6), 1 + (1 - k) * 0.9); m.position.copy(g.pos); continue; }
      m.visible = true; m.position.copy(g.pos); m.rotation.y += Math.sin((g.yaw - m.rotation.y)) * Math.min(1, dt * 10);
      const air = g.state === 'hop' ? clamp(g.vel.y / 6, -1, 1) : 0, br = 0.04 * Math.sin(t * 3 + g.i), pre = g.state === 'idle' && g.t < 0.22 ? (0.22 - g.t) / 0.22 : 0;
      const sy = 1 + 0.2 * Math.abs(air) - 0.32 * g.sq - 0.2 * pre + br; m.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
      g.mat.uniforms.uGlow.value = 1.1 + 0.5 * pre + 0.6 * g.sq;
    }
    // a cast part rises out of its mould, white-hot, and flies to where it belongs
    for (const m of W.moulds) {
      if (m.fly < 0) continue;
      m.fly += dt; const it = m.item, u = clamp(m.fly / 1.8, 0, 1), e = u * u * (3 - 2 * u), gear = m.kind === 'gear';
      if (u < 1) {
        it.position.lerpVectors(m.top, m.target, e); it.position.y += Math.sin(Math.PI * e) * 2.4 + (1 - e) * 0.25;
        it.scale.setScalar((gear ? 1.35 : 1.25) * Math.min(1, m.fly / 0.25));
        if (gear) it.rotation.set(t * 5 * (1 - e), 0, e * Math.PI / 2); else it.rotation.set(0, e * Math.PI / 2 + (1 - e) * t * 6, 0);
        const hk = Math.pow(1 - e, 1.3); m.itemMat.emissive.setRGB(3.0 * hk + 0.1, 1.6 * hk * hk + 0.03, 0.4 * hk * hk);
        if (Math.random() < dt * 40) fx.emit(it.position.x, it.position.y, it.position.z, (Math.random() - 0.5), -0.5, (Math.random() - 0.5), 0.5, 0.12, 3.0, 1.4, 0.3, { grav: 4, a: 0.9 });
      } else {
        if (!m.arrived) {
          m.arrived = true; snd('lever'); fx.burst(m.target.x, m.target.y, m.target.z, 20, 4, 0.6, 0.26, 2.6, 1.6, 0.5, { grav: 6, up: 2 });
          if (m.onDone.door) { m.onDone.door.open = true; sfx.gate(); A.banner('Key cast · the furnace door opens', 'Your own metal, poured white-hot and set. The way on is clear.'); }
          if (m.onDone.ferry) { W.ferry.active = true; W.gearTrain.forEach((gr, i) => { gr.speed = i ? -1.1 : 1.4; gr.phase = -t * gr.speed; }); sfx.gate(); A.banner('Gear cast · the ferry runs', 'Step aboard. It crosses three burners on the way.'); }
        }
        const s = m.fly - 1.8;
        if (gear) { it.position.copy(m.target); it.rotation.set(-t * 1.25, 0, Math.PI / 2); m.itemMat.emissive.setRGB(0.1, 0.03, 0.0); }
        else { it.position.set(m.target.x, m.target.y, m.target.z - Math.min(0.5, s * 2)); it.rotation.set(0, Math.PI / 2, clamp((s - 0.25) * 4, 0, 1.57)); it.visible = s < 1.1; if (s >= 1.1) m.fly = -1; }
      }
    }
  }

  function reset() {
    S.owned = false; S.heat = 0; S.k = 0; S.cine = 0; S.clock = 0; S.melted = 0; S.ride = false; S.told = {}; S.cd = {}; P.hot = false; P.launchT = 0; char.white = 0;
    for (const j of W.jets) if (!j.steady) { j.on = false; j.k = 0; }
    for (const pl of W.pools) pl.cd = 0;
    gobsHome();
  }
  function respawn(full) { S.heat = 0; S.ride = false; P.hot = false; P.launchT = 0; if (full) gobsHome(); }
  function dispose() { for (const g of gobs) { g.mat.dispose(); g.eyeMat.dispose(); } char.white = 0; }

  return {
    S, on, gobs, heatDown, pre, step, frame, reset, respawn, dispose,
    cineIgnite() { S.cine = 2.9; },
    get hot() { return S.heat > 0; }, get owned() { return S.owned; }, set owned(v) { S.owned = v; },
    get heatK() { return S.k; }, get heatLeft() { return Math.max(0, S.heat); }, HEAT_T, HEAT_COST,
  };
}
