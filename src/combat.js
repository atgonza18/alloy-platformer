// Combat and the Mag-Gyro harness: the spin strike, the magnet (orbiting iron, slinging, coil-zips),
// chimeback enemies, and everything that happens when an instrument rings.
import * as THREE from 'three';

const V3 = THREE.Vector3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const ATK_DUR = 0.42, ORBIT_MAX = 3, SLING_RANGE = 26, ZIP_RANGE = 11, HANG = 2.3;

export function createCombat(A) {
  const { scene, world: W, P, FORM, FORMS, ctl, sfx, fx, char, camera, cam, beads } = A;
  const root = new THREE.Group(); scene.add(root);
  const INST = W.instruments || [], ANCH = W.anchors || [], SCRAP = (W.scrap || []).slice(), RES = W.resPlats || [];
  const S = {
    owned: false, atkT: 0, atkCd: 0, hitSet: new Set(), mag: false, magK: 0, orbit: [], orbitA: 0, target: null, zip: null, lastAnchor: null,
    scanT: 0, throwT: 0, spun: new Set(), tickT: 0, told: {}, kills: 0, rideM: null, rideT: 0, plunge: 0,
  };
  const _v = new V3(), _w = new V3(), _u = new V3();
  const GOLD = new THREE.Color(2.2, 1.5, 0.45), CYAN = new THREE.Color(0.4, 1.2, 2.0), VIOLET = new THREE.Color(1.3, 0.5, 2.2), WHITE = new THREE.Color(1.6, 1.7, 1.9);
  const once = (k, text) => { if (S.told[k]) return; S.told[k] = true; A.hint(text); };

  // ---------------------------------------------------------------- enemies
  // type 0 rammer: winds up and charges head-first.   type 1 bellhead: iron helmet, rears up and slams a shockwave along the ground.
  // type 2 crystalback: keeps its distance and lobs shards.   type 3 wingchime: circles overhead and dives.
  const HOVER = 3.0;
  const enemies = (W.enemySpawns || []).map((sp, i) => {
    const fly = sp.type === 3, y = sp.y + (fly ? HOVER : 0);
    return {
      sp, id: i, type: sp.type, arena: !!sp.arena, wave: sp.wave || 0, fly, home: new V3(sp.x, y, sp.z), pos: new V3(sp.x, y, sp.z), vel: new V3(), dir: new V3(0, 0, 1), lookV: new V3(), look: null,
      yaw: i * 2.4, state: sp.wave ? 'gone' : fly ? 'hover' : 'idle', t: 0, phase: i, flip: 0, bonk: 0, anger: 0, charge: 0, scale: [1.2, 1.32, 1.2, 1.05][sp.type], h: 0.98 * [1.2, 1.32, 1.2, 1.05][sp.type], helmet: sp.type === 1,
      r: [0.5, 0.56, 0.5, 0.46][sp.type], wanderT: i * 0.37, wx: sp.x, wz: sp.z, stunT: 0, cd: 0, orb: i * 1.7, shot: false,
      vis: W.mkEnemy(sp.type),
    };
  });
  const alive = (e) => e.state !== 'gone' && e.state !== 'dead' && e.state !== 'hit';
  const soft = (e) => e.state === 'stun' || e.state === 'stuck' || e.state === 'dizzy' || e.state === 'crash';
  function dropBeads(x, y, z, n) {
    let k = 0;
    for (const b of beads) { if (b.on || k >= n) continue; const an = Math.random() * 6.283, sp = 1 + Math.random() * 1.8; b.on = true; b.t = 0.3; b.pos.set(x, y + 0.4, z); b.vel.set(Math.cos(an) * sp, 5 + Math.random() * 3, Math.sin(an) * sp); k++; }
  }
  function popHelmet(e, toPlayer) {
    if (!e.helmet) return; e.helmet = false;
    const m = W.mkHelmet(); root.add(m);
    const room = S.owned && toPlayer && S.orbit.length + SCRAP.filter(s => s.state === 'fly').length < ORBIT_MAX;
    const s = { home: null, pos: new V3(e.pos.x, e.pos.y + 0.8, e.pos.z), vel: new V3((Math.random() - 0.5) * 3, 6, (Math.random() - 0.5) * 3), state: room ? 'fly' : 'toss', t: 0, mesh: m, spin: 0, pile: null, helmet: true };
    SCRAP.push(s); sfx.helmetOff();
    fx.burst(e.pos.x, e.pos.y + 0.9, e.pos.z, 12, 3.5, 0.4, 0.14, 1.2, 1.5, 2.4, { drag: 2 });
  }
  function stunEnemy(e, T) { if (!alive(e)) return false; if (e.state !== 'stun') e.flip = 0; e.state = 'stun'; e.stunT = Math.max(e.stunT, T); e.t = 0; e.vel.set(0, 0, 0); e.charge = 0; return true; }
  function hitEnemy(e, how, nx = 0, nz = 0) {
    if (!alive(e)) return false;
    if (e.helmet && !soft(e)) {
      if (how === 'scrap' || how === 'shard') { popHelmet(e, false); stunEnemy(e, 2.4); e.bonk = 1; return true; }
      sfx.helmetClang(); e.bonk = 1; fx.burst(e.pos.x, e.pos.y + 0.9, e.pos.z, 8, 3, 0.25, 0.12, 2.2, 1.8, 0.9, { drag: 3 });
      once('helmet', A.usingPad() ? 'Iron helmet · Hold LT to rip it off or strike just after a slam' : A.isTouch ? 'Iron helmet · MAGNET rips it off, or strike while it is stuck after a slam' : 'Iron helmet · hold Q to rip it off, or strike while it is stuck after a slam');
      return false;
    }
    if (e.type === 0 && e.state === 'charge' && how === 'spin' && -(e.dir.x * nx + e.dir.z * nz) > 0.45) {   // met head-on: its bony brow turns the blow
      sfx.helmetClang(); e.bonk = 1; e.state = 'rest'; e.t = 0; e.cd = 1.0; e.vel.set(0, 0, 0); cam.shake = Math.max(cam.shake, 0.2);
      fx.burst(e.pos.x + e.dir.x * 0.5, e.pos.y + 0.6, e.pos.z + e.dir.z * 0.5, 10, 4, 0.25, 0.12, 2.2, 1.8, 0.9, { drag: 3 });
      once('ram', 'Head-on it shrugs you off · sidestep the charge, or jump on its back');
      return false;
    }
    if (e.helmet) popHelmet(e, false);
    e.state = 'hit'; e.t = 0; e.vel.set(nx * 6.5, 7.5, nz * 6.5); e.charge = 0; S.kills++; sfx.bonk(); cam.shake = Math.max(cam.shake, 0.22);
    fx.burst(e.pos.x, e.pos.y + 0.6, e.pos.z, 14, 4.5, 0.4, 0.2, 2.2, 1.9, 1.0, { drag: 2.5 });
    return true;
  }
  function checkArena() {
    const g = W.gate; if (!g || g.open) return;
    if (enemies.some(e => e.arena && e.state !== 'gone')) return;
    g.open = true; g.c.off = true; sfx.doorOpen(); cam.shake = Math.max(cam.shake, 0.3);
    A.banner('The gate rises', W.wrecker && !W.wrecker.wall.broken ? 'Amber crystal still blocks the ridge. Haul the iron ball back with your magnet, then let it fly.' : 'Every chimeback on the terrace is beaten.');
  }
  function breakBarrier(b, from) {
    b.broken = true; b.c.off = true; sfx.shatter(); cam.shake = Math.max(cam.shake, 0.4);
    for (let i = 0; i < 4; i++) fx.burst(b.pos.x + (i - 1.5) * b.w * 0.22, b.pos.y + (i % 2) * 1.2, b.pos.z, 16, 6, 0.8, 0.26, VIOLET.r, VIOLET.g, VIOLET.b, { grav: 9, drag: 0.8, up: 2 });
    if (from) beam(from, b.pos, VIOLET); dropBeads(b.pos.x, b.pos.y - b.hgt * 0.4, b.pos.z, 4);
  }
  const face = (e, fx2, fz2, dt, k = 10) => { let da = Math.atan2(fx2, fz2) - e.yaw; while (da > Math.PI) da -= 6.2832; while (da < -Math.PI) da += 6.2832; e.yaw += da * Math.min(1, dt * k); };
  // one ledge-safe step along the ground; false when there is no floor ahead
  function walk(e, mx, mz, sp, dt) {
    const nx = e.pos.x + mx * sp * dt, nz = e.pos.z + mz * sp * dt, g = A.groundAt(nx + mx * 0.45, nz + mz * 0.45, e.pos.y + 0.3);
    if (Math.abs(g - e.pos.y) < 0.5) { e.pos.x = nx; e.pos.z = nz; e.pos.y += (g - e.pos.y) * Math.min(1, dt * 14); e.vel.set(mx * sp, 0, mz * sp); e.phase += sp * dt * 4.2; return true; }
    e.vel.set(0, 0, 0); return false;
  }
  function pushOut(e) {   // out of posts, trees and each other; true when something solid was in the way
    let hit = false;
    for (const c of A.cols()) {
      if (c.off || c.type === 'ramp' || c.max.y < e.pos.y + 0.4 || c.min.y > e.pos.y + 0.7) continue;
      if (c.type === 'cyl') { const ox = e.pos.x - c.x, oz = e.pos.z - c.z, od = Math.hypot(ox, oz), R = c.r + e.r; if (od < R && od > 1e-4) { e.pos.x = c.x + ox / od * R; e.pos.z = c.z + oz / od * R; hit = true; } }
      else if (e.pos.x > c.min.x - e.r && e.pos.x < c.max.x + e.r && e.pos.z > c.min.z - e.r && e.pos.z < c.max.z + e.r) {
        const l = e.pos.x - (c.min.x - e.r), r = c.max.x + e.r - e.pos.x, n = e.pos.z - (c.min.z - e.r), f = c.max.z + e.r - e.pos.z, m = Math.min(l, r, n, f);
        if (m === l) e.pos.x -= l; else if (m === r) e.pos.x += r; else if (m === n) e.pos.z -= n; else e.pos.z += f; hit = true;
      }
    }
    for (const o of enemies) { if (o === e || !alive(o) || o.fly) continue; const ox = e.pos.x - o.pos.x, oz = e.pos.z - o.pos.z, od = Math.hypot(ox, oz); if (od < 0.95 && od > 1e-4 && Math.abs(e.pos.y - o.pos.y) < 1) { const k = (0.95 - od) * 0.5 / od; e.pos.x += ox * k; e.pos.z += oz * k; } }
    return hit;
  }
  const go = (e, st) => { e.state = st; e.t = 0; };

  // --- what their attacks leave in the world: shockwaves, shards, and the odd quench drop
  const waves = [], shards = [], picks = [];
  for (let i = 0; i < 5; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.9, 0.8), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    const g = new THREE.Group(); g.visible = false; root.add(g);
    const flat = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 72).rotateX(-Math.PI / 2), mat), wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 72, 1, true), mat);
    flat.renderOrder = wall.renderOrder = 5; g.add(flat, wall); waves.push({ g, flat, wall, mat, on: false, x: 0, y: 0, z: 0, r: 0, max: 0, hit: false });
  }
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.2).scale(0.6, 1.6, 0.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.0, 2.2) }));
    const hl = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.haloTex, color: new THREE.Color(1.6, 0.5, 1.5), transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); hl.scale.setScalar(1.3); m.add(hl);
    const mk = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.5, 1.2), transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    m.visible = mk.visible = false; mk.renderOrder = 5; root.add(m, mk);
    shards.push({ m, mk, on: false, back: false, pos: new V3(), vel: new V3(), tg: new V3(), t: 0, T: 1, g: 16, owner: null });
  }
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 14).scale(1, 1.3, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.45, 1.5, 1.9) }));
    const hl = new THREE.Sprite(new THREE.SpriteMaterial({ map: W.haloTex, color: new THREE.Color(0.25, 0.9, 1.3), transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); hl.scale.setScalar(1.3); m.add(hl);
    m.visible = false; root.add(m); picks.push({ m, on: false, pos: new V3(), t: 0 });
  }
  function shock(e) {
    const ix = e.pos.x + Math.sin(e.yaw) * 0.7, iz = e.pos.z + Math.cos(e.yaw) * 0.7, p = P.pos, d = Math.hypot(p.x - ix, p.z - iz);
    sfx.shock(e.helmet); cam.shake = Math.max(cam.shake, clamp(0.6 - d * 0.04, 0, 0.5));
    fx.burst(ix, e.pos.y + 0.15, iz, 22, 5, 0.5, 0.26, 2.2, 1.7, 0.8, { flat: true, drag: 2.5 }); fx.burst(ix, e.pos.y + 0.2, iz, 10, 3, 0.6, 0.3, 0.8, 0.75, 0.6, { grav: 5, up: 3, a: 0.6 });
    const w = waves.find(o => !o.on) || waves[0]; w.on = true; w.x = ix; w.y = e.pos.y; w.z = iz; w.r = 0.5; w.max = e.helmet ? 6.5 : 3.8; w.hit = false;
    if (P.dead <= 0 && d < 1.25 && Math.abs(p.y - e.pos.y) < 1.2) { w.hit = true; A.hurt((p.x - ix) / (d || 1), (p.z - iz) / (d || 1)); }
    once('shock', 'Shockwave · jump over the ring');
  }
  function lob(e) {
    const sh = shards.find(o => !o.on); if (!sh) return;
    const p = P.pos, lead = 0.32; let tx = p.x + clamp(P.vel.x * lead, -2, 2), tz = p.z + clamp(P.vel.z * lead, -2, 2);
    let ty = A.groundAt(tx, tz, p.y + 1.2); if (ty < -1e8 || Math.abs(ty - p.y) > 2.5) { tx = p.x; tz = p.z; ty = A.groundAt(tx, tz, p.y + 1.2); if (ty < -1e8) ty = p.y; }
    sh.pos.set(e.pos.x + Math.sin(e.yaw) * 0.7, e.pos.y + 0.85, e.pos.z + Math.cos(e.yaw) * 0.7);
    launch(sh, tx, ty, tz, clamp(Math.hypot(tx - sh.pos.x, tz - sh.pos.z) / 8.5, 0.8, 1.35)); sh.back = false; sh.owner = e;
    sfx.shardSpit(); fx.burst(sh.pos.x, sh.pos.y, sh.pos.z, 8, 2.5, 0.3, 0.14, 2.2, 0.8, 1.8, { drag: 3 });
    once('shard', A.usingPad() ? 'Crystal shard · Dodge the ring or press X to bat it back' : A.isTouch ? 'Crystal shard · step out of the ring, or ATTACK to bat it back' : 'Crystal shard · step out of the ring, or spin (F) to bat it back');
  }
  function launch(sh, tx, ty, tz, T) { sh.on = true; sh.t = 0; sh.T = T; sh.tg.set(tx, ty, tz); sh.vel.set((tx - sh.pos.x) / T, (ty - sh.pos.y) / T + 0.5 * sh.g * T, (tz - sh.pos.z) / T); }
  function burstShard(sh) {
    sh.on = false; sfx.shardHit(); fx.burst(sh.pos.x, sh.pos.y + 0.1, sh.pos.z, 18, 5, 0.45, 0.2, 2.4, 0.9, 2.0, { grav: 8, drag: 1.5, up: 2 }); fx.ring(sh.pos.x, sh.pos.y + 0.08, sh.pos.z, VIOLET, 1.5, 0.35);
    const p = P.pos;
    if (!sh.back) { const dx = p.x - sh.pos.x, dz = p.z - sh.pos.z, d = Math.hypot(dx, dz); if (P.dead <= 0 && d < 1.3 && p.y < sh.pos.y + 1.4 && p.y + FORMS[P.form].h > sh.pos.y - 0.5) A.hurt(dx / (d || 1), dz / (d || 1)); }
    else for (const e of enemies) { if (!alive(e)) continue; const dx = e.pos.x - sh.pos.x, dz = e.pos.z - sh.pos.z, d = Math.hypot(dx, dz); if (d < 1.5 && Math.abs(e.pos.y - sh.pos.y) < 1.8) hitEnemy(e, 'shard', dx / (d || 1), dz / (d || 1)); }
  }
  function stepShots(dt) {
    const p = P.pos, F = FORMS[P.form];
    for (const w of waves) {
      if (!w.on) continue; w.r += 7.5 * dt; if (w.r > w.max) { w.on = false; continue; }
      if (w.hit || P.dead > 0) continue;
      const d = Math.hypot(p.x - w.x, p.z - w.z);
      if (Math.abs(d - w.r) < 0.42 && p.y - w.y < 0.42 && p.y - w.y > -0.6) { w.hit = true; A.hurt((p.x - w.x) / (d || 1), (p.z - w.z) / (d || 1)); }
    }
    for (const sh of shards) {
      if (!sh.on) continue;
      sh.t += dt; sh.vel.y -= sh.g * dt; sh.pos.addScaledVector(sh.vel, dt);
      if (Math.random() < 0.6) fx.emit(sh.pos.x, sh.pos.y, sh.pos.z, 0, 0, 0, 0.3, 0.14, 2.2, 0.7, 1.8, { a: 0.7 });
      if (!sh.back && P.dead <= 0) {
        const dd = Math.hypot(p.x - sh.pos.x, p.y + F.h * 0.55 - sh.pos.y, p.z - sh.pos.z), k = 1 - S.atkT / ATK_DUR;
        if (S.atkT > 0 && k > 0.05 && k < 0.9 && dd < 2.0) {   // batted back at whoever spat it
          sh.back = true; let o = sh.owner && alive(sh.owner) ? sh.owner : null;
          if (!o) for (const e of enemies) if (alive(e) && e.pos.distanceTo(p) < 14) { o = e; break; }
          if (o) launch(sh, o.pos.x, o.pos.y + 0.3, o.pos.z, clamp(Math.hypot(o.pos.x - sh.pos.x, o.pos.z - sh.pos.z) / 16, 0.3, 0.7)); else launch(sh, sh.pos.x - sh.vel.x, sh.pos.y, sh.pos.z - sh.vel.z, 0.6);
          sfx.shardBat(); cam.shake = Math.max(cam.shake, 0.15); fx.burst(sh.pos.x, sh.pos.y, sh.pos.z, 12, 4, 0.3, 0.16, 2.4, 2.2, 2.6, { drag: 3 }); continue;
        }
        if (dd < 0.55) { burstShard(sh); continue; }
      }
      if (sh.t >= sh.T || (sh.vel.y < 0 && sh.pos.y <= sh.tg.y)) { sh.pos.y = Math.max(sh.pos.y, sh.tg.y); burstShard(sh); }
    }
    for (const k of picks) {
      if (!k.on) continue; k.t += dt;
      if (k.t > 16) { k.on = false; continue; }
      if (P.dead <= 0 && Math.hypot(p.x - k.pos.x, p.z - k.pos.z) < 1.0 && Math.abs(p.y + 0.6 - k.pos.y) < 1.5 && A.hp() < A.hpMax) { k.on = false; A.heal(1); fx.burst(k.pos.x, k.pos.y, k.pos.z, 16, 3.5, 0.6, 0.2, 0.6, 2.0, 2.6, { grav: -2, drag: 2, up: 2 }); }
    }
  }
  function quench(e) {
    if (!A.hpMax || A.hp() >= A.hpMax || picks.some(k => k.on) || Math.random() > (A.hp() <= 1 ? 0.75 : 0.4)) return;
    const k = picks.find(o => !o.on); if (!k) return; const g = A.groundAt(e.pos.x, e.pos.z, e.pos.y + 0.5);
    k.on = true; k.t = 0; k.pos.set(e.pos.x, (g > -1e8 ? g : e.pos.y) + 0.75, e.pos.z);
    once('quench', 'A quench drop · it mends one temper cell');
  }

  function stepEnemy(e, dt) {
    if (e.state === 'gone') return;
    e.t += dt; e.bonk = Math.max(0, e.bonk - dt * 2.5); e.cd -= dt;
    const p = P.pos, dx = p.x - e.pos.x, dz = p.z - e.pos.z, dy = p.y - e.pos.y, d = Math.hypot(dx, dz) || 1e-4, st = e.state;
    if (st === 'hit') { e.vel.y -= 26 * dt; e.pos.addScaledVector(e.vel, dt); if (e.t > 0.5) { go(e, 'dead'); sfx.enemyPop(); fx.burst(e.pos.x, e.pos.y + 0.4, e.pos.z, 20, 3.5, 0.6, 0.4, 1.2, 1.1, 1.3, { grav: 2, drag: 2 }); dropBeads(e.pos.x, e.pos.y, e.pos.z, 3); quench(e); } return; }
    if (st === 'dead') { if (e.t > 0.3) { e.state = 'gone'; checkArena(); } return; }
    if (d > 46) return;
    const tell = st === 'wind' || st === 'rear' || st === 'aim' || st === 'rise' || st === 'charge' || st === 'dive';
    e.anger += ((tell ? 1 : 0) - e.anger) * Math.min(1, dt * 7); if (st !== 'aim' && st !== 'spit') e.charge = Math.max(0, e.charge - dt * 3);
    e.look = st === 'idle' || soft(e) ? null : e.lookV.set(p.x, p.y + 0.9, p.z);
    if (st === 'stun') {
      e.flip += dt; e.stunT -= dt;
      if (e.fly) { const g = A.groundAt(e.pos.x, e.pos.z, e.pos.y + 0.3); if (e.pos.y > g) { e.vel.y -= 26 * dt; e.pos.y = Math.max(g, e.pos.y + e.vel.y * dt); if (e.pos.y < W.killY) { e.state = 'gone'; S.kills++; checkArena(); return; } } }
      if (e.stunT <= 0) { go(e, e.fly ? 'takeoff' : 'idle'); e.flip = 0; e.bonk = 0.6; e.cd = 0.6; e.stunT = 0; }
      return;
    }
    const see = P.dead <= 0 && Math.abs(dy) < 2.8, fromHome = Math.hypot(e.pos.x - e.home.x, e.pos.z - e.home.z);
    if (e.fly) { stepFlyer(e, dt, dx, dz, dy, d); return; }
    if (st === 'idle') {
      e.wanderT -= dt;
      if (e.wanderT <= 0) { e.wanderT = 1.6 + Math.random() * 2.6; const a = Math.random() * 6.283, rr = Math.random() * e.sp.r; e.wx = e.home.x + Math.cos(a) * rr; e.wz = e.home.z + Math.sin(a) * rr; }
      const tx = e.wx - e.pos.x, tz = e.wz - e.pos.z, tl = Math.hypot(tx, tz);
      if (tl > 0.3) { if (!walk(e, tx / tl, tz / tl, 1.1, dt)) e.wanderT = 0; face(e, tx, tz, dt); } else e.vel.set(0, 0, 0);
      if (P.dead <= 0 && e.cd <= 0 && (e.type === 2 ? d < 13 && Math.abs(dy) < 4.5 : see && d < 6.5)) { go(e, 'alert'); sfx.enemyAlert(); }
    } else if (st === 'alert') { e.vel.set(0, 0, 0); face(e, dx, dz, dt); if (e.t > 0.45) go(e, 'chase'); }
    else if (st === 'dizzy') { e.vel.set(0, 0, 0); if (e.t > 1.3) { go(e, 'idle'); e.cd = 0.4; } }
    else if (st === 'rest') { e.vel.set(0, 0, 0); if (e.t > 0.75) go(e, 'chase'); }
    else if (e.type === 0) {
      if (st === 'chase') {
        if (!see || d > 12 || fromHome > 11) { go(e, 'idle'); e.wanderT = 0; e.cd = 1.5; }
        else if (d < 6.5 && d > 1.3 && e.cd <= 0) { go(e, 'wind'); e.dir.set(dx / d, 0, dz / d); e.vel.set(0, 0, 0); sfx.ramWind(); }
        else { if (d > 1.0) walk(e, dx / d, dz / d, 3.0, dt); else e.vel.set(0, 0, 0); face(e, dx, dz, dt); }
      } else if (st === 'wind') { if (e.t < 0.38) e.dir.set(dx / d, 0, dz / d); face(e, e.dir.x, e.dir.z, dt, 14); if (e.t > 0.55) { go(e, 'charge'); sfx.ramCharge(); } }
      else if (st === 'charge') {
        const ok = walk(e, e.dir.x, e.dir.z, 9.5, dt); face(e, e.dir.x, e.dir.z, dt, 20);
        if (Math.random() < 0.5) fx.emit(e.pos.x - e.dir.x * 0.4, e.pos.y + 0.1, e.pos.z - e.dir.z * 0.4, (Math.random() - 0.5) * 1.5, 1.2, (Math.random() - 0.5) * 1.5, 0.45, 0.3, 0.75, 0.7, 0.55, { a: 0.5, grow: 1.2 });
        if (!ok) { go(e, 'dizzy'); e.cd = 1.2; sfx.skid(); }
        else if (e.t > 0.8) { go(e, 'rest'); e.cd = 1.3; }
      } else go(e, 'idle');
    } else if (e.type === 1) {
      if (st === 'chase') {
        if (!see || d > 12 || fromHome > 11) { go(e, 'idle'); e.wanderT = 0; e.cd = 1.5; }
        else if (d < 3.4 && e.cd <= 0 && Math.abs(dy) < 1.2) { go(e, 'rear'); e.vel.set(0, 0, 0); sfx.rear(); }
        else { if (d > 1.1) walk(e, dx / d, dz / d, e.helmet ? 2.3 : 2.9, dt); else e.vel.set(0, 0, 0); face(e, dx, dz, dt); }
      } else if (st === 'rear') { if (e.t < 0.42) face(e, dx, dz, dt, 12); if (e.t > 0.6) { go(e, 'slam'); e.shot = false; } }
      else if (st === 'slam') { if (!e.shot && e.t > 0.12) { e.shot = true; shock(e); } if (e.t > 0.25) { go(e, e.helmet ? 'stuck' : 'dizzy'); e.cd = 2.2; } }
      else if (st === 'stuck') { if (e.t > 1.1) { go(e, 'rest'); e.bonk = 0.5; } }
      else go(e, 'idle');
    } else {
      const see2 = P.dead <= 0 && Math.abs(dy) < 4.5;
      if (st === 'chase') {
        if (!see2 || d > 16) { go(e, 'idle'); e.wanderT = 0; e.cd = 1.2; }
        else if (d < 4.0) go(e, 'retreat');
        else if (e.cd <= 0 && d <= 13.5) { go(e, 'aim'); e.vel.set(0, 0, 0); sfx.spitCharge(); }
        else { if (d > 11) walk(e, dx / d, dz / d, 2.0, dt); else e.vel.set(0, 0, 0); face(e, dx, dz, dt); }
      } else if (st === 'retreat') {
        const ok = walk(e, -dx / d, -dz / d, 3.6, dt); face(e, dx, dz, dt);
        if (!ok) { if (e.cd <= 0.3) { go(e, 'aim'); sfx.spitCharge(); } else go(e, 'chase'); } else if (d > 6.5 || e.t > 1.4) go(e, 'chase');
      } else if (st === 'aim') { e.vel.set(0, 0, 0); e.charge = Math.min(1, e.t / 0.55); face(e, dx, dz, dt, 12); if (e.t > 0.6) { go(e, 'spit'); e.shot = false; } }
      else if (st === 'spit') { if (!e.shot && e.t > 0.08) { e.shot = true; if (P.dead <= 0) lob(e); } if (e.t > 0.3) { go(e, 'chase'); e.cd = 2.1; } }
      else go(e, 'idle');
    }
    if (pushOut(e) && e.state === 'charge') { go(e, 'dizzy'); e.cd = 1.2; e.vel.set(0, 0, 0); e.bonk = 1; sfx.bonk(); cam.shake = Math.max(cam.shake, 0.2); fx.burst(e.pos.x + e.dir.x * 0.5, e.pos.y + 0.6, e.pos.z + e.dir.z * 0.5, 10, 3.5, 0.3, 0.14, 2.2, 1.9, 1.0, { drag: 3 }); }
  }
  function stepFlyer(e, dt, dx, dz, dy, d) {
    const p = P.pos, st = e.state, base = e.sp.y;
    const aware = P.dead <= 0 && d < 13 && Math.abs(p.y - base) < 6 && Math.hypot(p.x - e.sp.x, p.z - e.sp.z) < 17;
    if (st === 'hover' || st === 'takeoff') {
      if (aware && !e.saw) { e.cd = Math.max(e.cd, 1.5); sfx.enemyAlert(); e.bonk = 0.6; } e.saw = aware;
      let tx, ty, tz, sp;
      if (aware) { e.orb += dt * 0.75; tx = p.x + Math.cos(e.orb) * 5; tz = p.z + Math.sin(e.orb) * 5; ty = Math.max(p.y, base) + HOVER; sp = 4.2; }
      else { e.orb += dt * 0.5; tx = e.home.x + Math.cos(e.orb) * 1.6; tz = e.home.z + Math.sin(e.orb) * 1.6; ty = e.home.y; sp = 2.2; }
      _u.set(tx - e.pos.x, ty - e.pos.y, tz - e.pos.z); const l = _u.length(); if (l > 0.01) _u.multiplyScalar(Math.min(sp, l * 2.5) / l);
      e.vel.lerp(_u, Math.min(1, dt * 4)); e.pos.addScaledVector(e.vel, dt); e.phase += dt * 6;
      if (aware) face(e, dx, dz, dt, 6); else if (e.vel.x * e.vel.x + e.vel.z * e.vel.z > 0.2) face(e, e.vel.x, e.vel.z, dt, 4);
      if (st === 'takeoff') { if (e.t > 0.6) { go(e, 'hover'); e.cd = Math.max(e.cd, 1.6); } }
      else if (aware && e.cd <= 0 && d < 9 && e.pos.y - p.y > 1.6) { go(e, 'rise'); sfx.screech(); }
    } else if (st === 'rise') {
      e.vel.set(0, 1.7, 0); e.pos.y += 1.7 * dt; face(e, dx, dz, dt, 12);
      if (e.t > 0.5) { e.dir.set(p.x + clamp(P.vel.x * 0.22, -1.5, 1.5) - e.pos.x, p.y + 0.45 - e.pos.y, p.z + clamp(P.vel.z * 0.22, -1.5, 1.5) - e.pos.z).normalize(); go(e, 'dive'); sfx.dive(); }
    } else if (st === 'dive') {
      e.vel.copy(e.dir).multiplyScalar(13); e.pos.addScaledVector(e.vel, dt); face(e, e.dir.x, e.dir.z, dt, 20);
      if (Math.random() < 0.6) fx.emit(e.pos.x, e.pos.y + 0.3, e.pos.z, 0, 0, 0, 0.3, 0.2, 0.5, 1.2, 2.0, { a: 0.5 });
      const g = A.groundAt(e.pos.x, e.pos.z, e.pos.y + 0.6);
      if (g > -1e8 && e.pos.y <= g + 0.05) { e.pos.y = g; e.vel.set(0, 0, 0); go(e, 'crash'); sfx.crash(); cam.shake = Math.max(cam.shake, 0.18); fx.burst(e.pos.x, g + 0.15, e.pos.z, 14, 4, 0.5, 0.26, 0.8, 0.75, 0.6, { flat: true, drag: 2.5, a: 0.6 }); once('crash', 'It is stuck in the ground · hit it now'); }
      else if (e.t > 1.3 || e.pos.y < base - 5) { go(e, 'takeoff'); e.cd = 2.2; }
    } else if (st === 'crash') { e.vel.set(0, 0, 0); if (e.t > 1.4) { go(e, 'takeoff'); e.cd = 2.4; } }
    else go(e, 'hover');
  }

  // --- the level's machines: falling xylophone bars, metronomes, organ pipes, and the waves at the Crown
  const BARS = W.bars || [], METROS = W.metros || [], PIPES = W.pipes || [];
  function stepMachines(dt) {
    const p = P.pos, F = FORMS[P.form], ok = P.dead <= 0;
    W.clock = (W.clock || 0) + dt;
    for (const b of BARS) {
      b.t += dt;
      if (b.state === 'idle') { if (ok && P.onGround && Math.abs(p.y - b.pos.y) < 0.08 && Math.abs(p.x - b.pos.x) < b.w / 2 + F.r * 0.7 && Math.abs(p.z - b.pos.z) < b.d / 2 + F.r * 0.7) { b.state = 'shake'; b.t = 0; b.glow = 1; sfx.xylo(b.note); if (W.xyloLine && (b.i === 4 || b.i === 5)) once('line', A.usingPad() ? 'Jump and hold LT at the end of the bars to ride the coil rings' : A.isTouch ? 'The bars end here · jump and hold MAGNET, the coil rings will carry you' : 'The bars end here · jump and hold Q, the coil rings will carry you'); } }
      else if (b.state === 'shake') { if (b.t > 0.8) { b.state = 'fall'; b.t = 0; b.vy = 0; b.c.off = true; sfx.barFall(); } }
      else if (b.state === 'fall') { b.vy -= 20 * dt; b.dy += b.vy * dt; if (b.t > 1.2) { b.state = 'wait'; b.t = 0; } }
      else if (b.t > 2.2) { b.state = 'idle'; b.t = 0; b.dy = 0; b.c.off = false; fx.burst(b.pos.x, b.pos.y, b.pos.z, 8, 2, 0.4, 0.16, 2.0, 1.6, 0.8, { drag: 3 }); }
    }
    for (const m of METROS) {
      const th = m.amp * Math.sin(W.clock * 6.2832 / m.T + m.ph);
      if ((th > 0) !== (m.th > 0) && Math.abs(p.z - m.z) < 30) sfx.metroTick(m.i);
      m.th = th;
      const bx = m.L * Math.sin(th), by = m.py - m.L * Math.cos(th);
      if (m.anchor) m.anchor.pos.set(bx, by, m.z);
      if (!ok || Math.abs(p.z - m.z) > 0.27 + F.r) continue;
      if ((S.zip && S.zip.a.ride === m) || (S.rideM === m && S.rideT > 0)) continue;
      const rr = Math.min(F.r, F.h / 2), cy = clamp(by, p.y + rr, p.y + F.h - rr);
      if (Math.hypot(p.x - bx, cy - by) < 0.6 + rr) { A.hurt(0, p.z >= m.z ? 1 : -1); once('metro', A.usingPad() ? 'Wait for the swing to pass or hold LB to slide under' : A.isTouch ? 'Wait for the swing to pass · or MELT and slide under it' : 'Wait for the swing to pass · or hold SHIFT and slide under it'); }
    }
    const plug = PIPES.length ? PIPES[0].plug : null, breath = !plug || plug.out;
    if (plug && !plug.out && ok && Math.abs(p.y - plug.pos.y) < 4 && Math.hypot(p.x - plug.pos.x, p.z - plug.pos.z) < 6) once('plug', A.usingPad() ? 'The organ is silent · Hold LT to pull the stopper from the first pipe' : A.isTouch ? 'The organ is silent · an iron stopper chokes the first pipe. Hold MAGNET to pull it out' : 'The organ is silent · an iron stopper chokes the first pipe. Hold Q to pull it out');
    for (const q of PIPES) {
      /* each pipe speaks a beat after the one before it: catch the first note and ride the scale */ const on = breath && ((W.clock - (W.pipeT0 || 0) - q.off) % q.period + q.period) % q.period < q.dur, near = Math.hypot(p.x - q.x, p.z - q.z) < 34;
      if (on && !q.on && near) sfx.organ(q.note);
      q.on = on;
      if (!on) continue;
      if (near && Math.random() < 0.5) fx.emit(q.x + (Math.random() - 0.5) * 1.4, q.y + 0.2, q.z + (Math.random() - 0.5) * 1.4, 0, 7 + Math.random() * 4, 0, 0.5, 0.16, 0.6, 1.4, 2.2, { a: 0.6 });
      if (ok && P.onGround && Math.abs(p.y - q.y) < 0.08 && Math.hypot(p.x - q.x, p.z - q.z) < q.r) {
        P.vel.y = q.power; P.onGround = false; P.ground = null; P.jumping = false; P.coyote = 0; char.kickSquash(6); char.burst(0.4); sfx.pipeBlast();
        fx.burst(p.x, p.y + 0.2, p.z, 14, 3.5, 0.5, 0.3, 0.5, 1.4, 2.4, { flat: true, drag: 2 });
      }
    }
    stepWrecker(dt);
    const f = W.finale; if (!f || f.done) return;
    if (f.wave === 0) { if (ok && p.y > f.y && p.z < f.z) startWave(1); return; }
    if (enemies.some(e => e.wave === f.wave && e.state !== 'gone')) { f.t = 0; return; }
    f.t += dt; if (f.t < 1.3) return;
    if (f.wave < 3) { startWave(f.wave + 1); return; }
    f.done = true; breakBarrier(f.barrier, null); sfx.melodySolved(); cam.shake = Math.max(cam.shake, 0.5);
    A.banner('The Crown falls silent', 'All three waves are beaten. The crystal over the gate is gone.'); A.onFinale();
  }
  function revive(e) { e.saw = false; e.pos.copy(e.home); e.vel.set(0, 0, 0); e.state = e.fly ? 'hover' : 'idle'; e.t = 0; e.flip = 0; e.stunT = 0; e.bonk = 0; e.anger = 0; e.charge = 0; e.cd = 1; e.wanderT = 0; e.helmet = e.type === 1; }
  function startWave(n) {
    const f = W.finale; f.wave = n; f.t = 0; let k = 0;
    for (const e of enemies) {
      if (e.wave !== n) continue; revive(e); if (!e.fly) e.state = 'alert'; e.cd = 0.9 + 0.5 * k++; e.bonk = 1;
      fx.burst(e.pos.x, e.pos.y + 0.5, e.pos.z, 18, 4, 0.6, 0.3, 1.6, 0.9, 2.2, { drag: 2, grav: -1 }); fx.ring(e.pos.x, e.sp.y + 0.08, e.pos.z, VIOLET, 1.6, 0.5);
    }
    sfx.waveStart(n); A.banner(`Wave ${n} of 3`, n === 1 ? 'The Crown wakes. Bells stun, iron shields, sound breaks.' : n === 2 ? 'Heavier now. Jump the shockwaves and watch the sky.' : 'The last of them. Everything at once.');
  }

  // ---------------------------------------------------------------- sound
  const rings = [];
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 72), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    m.visible = false; m.frustumCulled = false; m.renderOrder = 6; root.add(m); rings.push({ m, t: 0, life: 1, max: 1, delay: 0 });
  }
  function soundRings(pos, max, col, n = 3) {
    for (let i = 0; i < n; i++) { const r = rings.reduce((a, b) => (a.t <= b.t ? a : b)); r.t = r.life = 0.95 + i * 0.12; r.delay = i * 0.16; r.max = Math.max(1.6, max * (1 - i * 0.12)); r.m.position.copy(pos); r.m.material.color.copy(col); }
  }
  function beam(a, b, col) { for (let i = 1; i <= 12; i++) { const k = i / 13; fx.emit(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k, 0, 0.4, 0, 0.35 + k * 0.25, 0.22, col.r, col.g, col.b, { grow: 0.8, a: 0.8 }); } }
  // the wrecking ball: it swings toward a held magnet, and whatever it meets on the way back had better give
  function stepWrecker(dt) {
    const k = W.wrecker; if (!k) return;
    const p = P.pos, ok = P.dead <= 0, g = W.gate;
    if (k.loose) {   // torn off its chain: it bounds down the ridge and over the side; the empty chain swings itself out
      k.om += (-(26 / k.L) * Math.sin(k.th) - 1.1 * k.om) * dt; k.th += k.om * dt;
      if (k.pos.y < W.waterY - 3) return;
      k.vel.y -= 26 * dt; k.pos.addScaledVector(k.vel, dt); k.roll += Math.hypot(k.vel.x, k.vel.z) / k.r * dt;
      const gy = A.groundAt(k.pos.x, k.pos.z, k.pos.y + 0.4);
      if (gy > -1e8 && k.pos.y - k.r < gy && k.vel.y < 0) { k.pos.y = gy + k.r; if (k.vel.y < -3) { sfx.ballClang(Math.min(1, -k.vel.y / 12)); cam.shake = Math.max(cam.shake, 0.18); fx.burst(k.pos.x, gy + 0.1, k.pos.z, 10, 3, 0.4, 0.2, 0.9, 0.8, 0.6, { flat: true, drag: 2 }); } k.vel.y *= -0.42; }
      if (!k.wet && k.pos.y < W.waterY + 0.6) { k.wet = true; sfx.splash(1.4); fx.burst(k.pos.x, W.waterY + 0.2, k.pos.z, 30, 7, 0.9, 0.3, 0.7, 1.1, 1.5, { grav: 9, up: 6 }); }
      return;
    }
    const pull = ok && S.owned && S.mag && P.form === FORM.SOLID && !S.zip && p.z > k.pz + 2 && Math.hypot(p.x - k.px, p.z - k.pz) < 13 && Math.abs(p.y - (k.py - k.L - 1.2)) < 4;
    let acc = -(26 / k.L) * Math.sin(k.th) - 0.2 * k.om;
    if (pull) {
      acc += Math.min(9.5, 22 * (k.max - k.th)) - 5.5 * k.om; k.hot = 1;   // a haul, not a flick: it takes most of a second to bring the ball right back
      if (!k.held) { k.held = true; sfx.ballHaul(); once('ball', A.usingPad() ? 'Release LT to send the iron ball swinging' : A.isTouch ? 'The iron ball follows your magnet · let go of MAGNET to send it swinging' : 'The iron ball follows your magnet · let go of Q to send it swinging'); }
    } else k.held = false;
    k.om += acc * dt; k.th += k.om * dt;
    if (k.th > 1.3) { k.th = 1.3; k.om = Math.min(0, k.om); }
    // on the far side: the portcullis while it is down, then the amber wall
    const stopZ = !g.open ? g.pos.z + 0.3 : !k.wall.broken ? k.wall.pos.z + 0.45 : null;
    if (stopZ !== null) {
      const ths = Math.asin(clamp((stopZ + k.r - k.pz) / k.L, -1, 1));
      if (k.th < ths) {
        const v = -k.om * k.L; k.th = ths;
        const cx = k.px, cy = k.py - k.L * Math.cos(ths), cz = stopZ;
        if (g.open && v > 4.6) {
          breakBarrier(k.wall, null); sfx.wallSmash(); cam.shake = Math.max(cam.shake, 0.75);
          k.vel.set(1.5, 2.2, -Math.min(v, 9) * 0.85); k.wet = false; k.release(); k.om *= -0.35; k.pos.set(k.px, k.py - k.L * Math.cos(ths), k.pz + k.L * Math.sin(ths)); return;
          fx.burst(cx, cy, cz, 30, 8, 0.9, 0.3, 2.4, 1.5, 0.4, { grav: 9, drag: 0.8, up: 2 });
          A.banner('The amber wall is down', 'Iron goes where sound cannot.');
        } else {
          k.om = Math.abs(k.om) * 0.42;
          if (v > 0.8) { sfx.ballClang(v / 8); cam.shake = Math.max(cam.shake, Math.min(0.3, v * 0.04)); fx.burst(cx, cy, cz, 10, 3.5, 0.3, 0.12, 2.2, 1.8, 0.9, { drag: 3 }); }
          if (g.open && v > 1.5 && Math.hypot(p.x - k.px, p.z - k.pz) < 16) A.hint('Not hard enough · haul the ball further back before you let go');
        }
      }
    }
    k.pos.set(k.px, k.py - k.L * Math.cos(k.th), k.pz + k.L * Math.sin(k.th));
    const sp = Math.abs(k.om) * k.L, way = k.om >= 0 ? 1 : -1;
    // chimebacks in its path are simply gone
    if (sp > 3) for (const e of enemies) {
      if (!alive(e) || Math.hypot(e.pos.x - k.pos.x, e.pos.y + 0.6 - k.pos.y, e.pos.z - k.pos.z) > k.r + e.r + 0.15) continue;
      if (e.helmet) popHelmet(e, false);
      if (hitEnemy(e, 'scrap', 0, way)) once('bowl', 'Strike! · the ball does not care what is in its way');
    }
    // the hero: nudged aside when it is slow, bowled over (unhurt) when it is fast
    k.cd -= dt;
    if (ok && !S.zip) {
      const Fm = FORMS[P.form], rr = Math.min(Fm.r, Fm.h / 2), cy = clamp(k.pos.y, p.y + rr, p.y + Fm.h - rr), dx = p.x - k.pos.x, dz = p.z - k.pos.z, d = Math.hypot(dx, cy - k.pos.y, dz), R = k.r + rr;
      if (d < R) {
        const h = Math.hypot(dx, dz) || 1e-3;
        if (sp > 3.5 && k.cd <= 0) { k.cd = 0.7; P.vel.set(dx / h * 3.5, 5, way * 6.5); P.onGround = false; P.ground = null; P.jumping = false; char.kickSquash(-4); sfx.bonk(); cam.shake = Math.max(cam.shake, 0.2); once('bowled', 'Mind the ball · stand clear of its swing'); }
        else if (sp <= 3.5) { p.x += dx / h * (R - d); p.z += dz / h * (R - d); }
      }
    }
  }
  // the organ's iron stopper comes out with a pop, and joins the orbit if there is room
  function pullPlug(q) {
    const pl = q.plug; pl.out = true; W.pipeT0 = W.clock + 0.5;
    const m = W.mkPlug(); root.add(m);
    const room = S.orbit.length + flying() < ORBIT_MAX;
    SCRAP.push({ home: null, pos: pl.pos.clone(), vel: new V3((Math.random() - 0.5) * 2, 9, (Math.random() - 0.5) * 2), state: room ? 'fly' : 'toss', t: 0, mesh: m, spin: 0, pile: null, helmet: true });
    sfx.plugPop(); cam.shake = Math.max(cam.shake, 0.25);
    fx.burst(pl.pos.x, pl.pos.y, pl.pos.z, 22, 5, 0.7, 0.3, 1.3, 1.5, 1.7, { drag: 1.5, up: 4 });
    A.banner('The organ breathes', 'The stopper is out. Stand on the first pipe and wait for its note.');
  }
  function ringInst(q, how) {
    if (q.cd > 0) return false;
    q.cd = 0.45; q.ringT = 1;
    const col = q.type === 'chime' ? CYAN : GOLD;
    if (q.type === 'bell') sfx.bellHit(q.note, !!q.big); else if (q.type === 'fork') sfx.forkHit(q.note, q.dur); else if (q.type === 'gong') sfx.gongHit(); else sfx.windChime(q.note);
    soundRings(q.pos, q.range || 2.2, col, q.type === 'chime' ? 2 : 3);
    fx.burst(q.pos.x, q.pos.y, q.pos.z, q.great ? 40 : 14, q.great ? 9 : 4.5, 0.7, 0.2, col.r, col.g, col.b, { drag: 1.6, grav: 2 });
    if (q.type !== 'chime') cam.shake = Math.max(cam.shake, q.great ? 0.7 : q.big || q.type === 'gong' ? 0.3 : 0.14);
    // the note rolls over every chimeback in earshot
    if (q.range > 0) {
      let n = 0;
      for (const e of enemies) {
        if (!alive(e) || Math.hypot(e.pos.x - q.pos.x, e.pos.z - q.pos.z) > q.range || Math.abs(e.pos.y - q.pos.y) > 9) continue;
        if (stunEnemy(e, q.type === 'gong' || q.great ? 6.5 : e.helmet ? 6 : 4.5)) { n++; _v.copy(e.pos).y += 0.6; beam(q.pos, _v, GOLD); }
      }
      if (n) { sfx.stun(); once('stun', 'The note flips them over · hit them while they are down'); }
      if (n >= 3) A.secret('conductor');
      const gy = A.groundAt(q.pos.x, q.pos.z, q.pos.y + 0.5); if (gy > -1e8) fx.ring(q.pos.x, gy + 0.08, q.pos.z, GOLD, q.range, 0.9);
    }
    if (q.breaks && !q.breaks.broken) { breakBarrier(q.breaks, q.pos); A.banner('The crystal shatters', 'Brass sings, crystal breaks. Ring what you can reach.'); }
    if (q.bridge) {
      const br = q.bridge;
      if (!br.keep) { const fresh = br.t <= 0; br.t = q.dur || 9; for (const pl of br.plats) pl.c.off = false; if (fresh) { sfx.resOn(); once('res', 'A bridge of sound · cross before the note dies away'); } beam(q.pos, _v.set(br.plats[0].x, br.plats[0].y, br.plats[0].z), GOLD); }
    }
    const ml = W.melody;
    if (ml && q.melody !== undefined && !ml.solved) {
      if (q.melody === ml.progress) {
        ml.progress++; sfx.melodyGood(ml.progress - 1);
        if (ml.progress >= ml.bells.length) {
          ml.solved = true; ml.bridge.keep = true; for (const pl of ml.bridge.plats) pl.c.off = false; sfx.melodySolved(); cam.shake = Math.max(cam.shake, 0.3);
          A.banner('The bells agree', 'Largest to smallest. The bridge of sound will hold for good.');
        }
      } else { const was = ml.progress; ml.progress = q.melody === 0 ? 1 : 0; if (was > 0 || q.melody !== 0) { ml.failT = 0.7; sfx.melodyBad(); A.hint('Out of order · start again from the largest bell'); } }
    }
    if (q.type === 'chime') { S.spun.add(q.id); if (S.spun.size >= INST.filter(o => o.type === 'chime').length) A.secret('winds'); }
    if (q.great) { A.secret('greatbell'); for (let i = 0; i < 5; i++) { const c = new THREE.Color().setHSL(0.1 + i * 0.03, 1, 0.6); fx.burst(q.pos.x, q.pos.y - 1, q.pos.z, 20, 10, 1.3, 0.34, c.r * 2.4, c.g * 2.4, c.b * 2.4, { grav: 6, drag: 1, up: 2 }); } }
    return true;
  }

  // ---------------------------------------------------------------- attack
  function meleeTarget() {
    const p = P.pos;
    for (const e of enemies) if (alive(e) && Math.abs(e.pos.y - p.y) < 1.6 && Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < 2.5) return true;
    for (const q of INST) if (q.pos.y - p.y > -0.6 && q.pos.y - p.y < 3.7 && Math.hypot(q.pos.x - p.x, q.pos.z - p.z) < 1.55 + q.r * 0.85) return true;
    return false;
  }
  function attack() {
    if (!A.playing() || P.dead > 0 || P.pour) return;
    if (S.zip) { if (S.zip.phase === 'hang' && !S.zip.a.ride && !S.zip.a.line) plunge(); return; }
    if (P.form === FORM.INFLATE) return;
    if (S.atkCd > 0) return;
    if (P.form !== FORM.SOLID && !A.setForm(FORM.SOLID)) { sfx.deny(); A.hint('No room to re-form here'); return; }
    if (S.owned && S.orbit.length && S.target && !meleeTarget()) { sling(); return; }
    S.atkT = ATK_DUR; S.atkCd = ATK_DUR + 0.12; S.hitSet.clear(); sfx.swish(); char.kickSquash(2.5);
    if (P.onGround) { P.vel.x += Math.sin(P.yaw) * 2.2; P.vel.z += Math.cos(P.yaw) * 2.2; }
    fx.ring(P.pos.x, P.pos.y + 0.75, P.pos.z, WHITE, 1.9, 0.3);
  }
  function attackHits() {
    const k = 1 - S.atkT / ATK_DUR; if (k < 0.1 || k > 0.8) return;
    const p = P.pos;
    for (const e of enemies) {
      if (!alive(e) || S.hitSet.has(e)) continue;
      const dx = e.pos.x - p.x, dz = e.pos.z - p.z, d = Math.hypot(dx, dz);
      if (d > 1.85 + e.r || Math.abs(e.pos.y - p.y) > 1.6) continue;
      S.hitSet.add(e);
      if (!hitEnemy(e, 'spin', dx / (d || 1), dz / (d || 1))) { P.vel.x = -dx / (d || 1) * 5; P.vel.z = -dz / (d || 1) * 5; }
    }
    for (const q of INST) {
      if (S.hitSet.has(q)) continue;
      const dy = q.pos.y - p.y; if (dy < -0.6 || dy > 3.7 || Math.hypot(q.pos.x - p.x, q.pos.z - p.z) > 1.55 + q.r * 0.85) continue;
      S.hitSet.add(q); ringInst(q, 'spin');
    }
    for (const c of W.chimes) { if (c.t > 0 || Math.abs(p.y - c.y) > 2 || Math.hypot(p.x - c.x, p.z - c.z) > c.r + 1.5) continue; c.t = 0.9; sfx.chime(c.note); fx.burst(c.x, c.y + 0.8, c.z, 12, 2.6, 0.8, 0.26, c.color.r, c.color.g, c.color.b, { grav: -1.5, drag: 1.5, up: 1.5 }); }
  }

  // ---------------------------------------------------------------- magnet
  const flying = () => SCRAP.reduce((n, s) => n + (s.state === 'fly' ? 1 : 0), 0);
  function magDown() {
    if (!A.playing() || P.dead > 0) return;
    if (!S.owned) { sfx.deny(); A.hint(W.harness ? 'No magnet yet · the Mag-Gyro harness is up ahead' : 'Nothing magnetic in this sector'); return; }
    if (!S.mag) sfx.magOn();
    S.mag = true; S.scanT = 0;
  }
  function magUp() { S.mag = false; }
  function sendHome(s, wait = 2.4) { if (s.helmet) { s.state = 'gone'; s.mesh.visible = false; } else { s.state = 'respawn'; s.t = wait; s.mesh.visible = false; } }
  function sling() {
    const s = S.orbit.pop(), tg = S.target; if (!s) return;
    s.state = 'shot'; s.t = 0; s.from = s.pos.clone(); s.tg = tg; s.dur = clamp(s.pos.distanceTo(tg.pos) / 26, 0.26, 0.95); s.arc = 0.4 + s.pos.distanceTo(tg.pos) * 0.11;
    S.throwT = 0.3; S.atkCd = 0.22; sfx.magFling(); char.kickSquash(2);
    P.yaw = Math.atan2(tg.pos.x - P.pos.x, tg.pos.z - P.pos.z);
    fx.burst(s.pos.x, s.pos.y, s.pos.z, 8, 3, 0.3, 0.14, 1.0, 1.2, 2.4, { drag: 3 });
  }
  function shotHit(s) {
    const tg = s.tg, p = tg.pos;
    fx.burst(p.x, p.y, p.z, 14, 5, 0.35, 0.14, 2.4, 2.0, 1.2, { drag: 2.5, grav: 6 });
    if (tg.inst) ringInst(tg.inst, 'shot');
    else if (tg.enemy) { const e = tg.enemy, dx = e.pos.x - s.from.x, dz = e.pos.z - s.from.z, d = Math.hypot(dx, dz) || 1; if (!hitEnemy(e, 'scrap', dx / d, dz / d)) sfx.helmetClang(); }
    sendHome(s, 2.2);
  }
  function absorb(nx, nz) {
    const s = S.orbit.pop(); if (!s) return false;
    sfx.shieldHit(); fx.burst(s.pos.x, s.pos.y, s.pos.z, 16, 5, 0.4, 0.16, 1.2, 1.5, 2.4, { drag: 2, grav: 5 });
    sendHome(s, 3); P.invuln = 1.0; P.vel.set(nx * 5.5, 5.5, nz * 5.5); P.onGround = false; P.ground = null; P.jumping = false; char.flash = 0.5;
    A.hint(`Orbiting iron took the hit · ${S.orbit.length} left`);
    return true;
  }
  function stepScrap(dt) {
    const chest = _w.set(P.pos.x, P.pos.y + 0.75, P.pos.z);
    for (const s of SCRAP) {
      if (s.state === 'fly') {
        s.t += dt; _v.copy(chest).sub(s.pos); const d = _v.length();
        if (d < 0.85 || s.t > 3) { if (S.orbit.length < ORBIT_MAX) { s.state = 'orbit'; S.orbit.push(s); sfx.magGrab(S.orbit.length - 1); fx.burst(s.pos.x, s.pos.y, s.pos.z, 8, 2.5, 0.3, 0.12, 0.9, 1.3, 2.4, { drag: 3 }); if (S.orbit.length === 1) once('ammo', A.usingPad() ? 'Aim with the right stick and pull RT to throw iron at the ringed target' : A.isTouch ? 'Iron in orbit · aim with the camera, ATTACK flings it at the ringed target' : 'Iron in orbit · aim with the camera, F flings it at the ringed target'); } else sendHome(s, 0.6); continue; }
        s.vel.multiplyScalar(Math.exp(-4 * dt)).addScaledVector(_v, (34 + s.t * 30) / d * dt); s.pos.addScaledVector(s.vel, dt);
      } else if (s.state === 'shot') {
        s.t += dt; const u = Math.min(1, s.t / s.dur);
        s.pos.lerpVectors(s.from, s.tg.pos, u); s.pos.y += s.arc * 4 * u * (1 - u);
        if (Math.random() < 0.7) fx.emit(s.pos.x, s.pos.y, s.pos.z, 0, 0, 0, 0.28, 0.16, 0.8, 1.2, 2.4, { a: 0.7 });
        if (u >= 1) shotHit(s);
      } else if (s.state === 'toss') {
        s.t += dt; s.vel.y -= 22 * dt; s.pos.addScaledVector(s.vel, dt); if (s.t > 1.6) { s.state = 'gone'; s.mesh.visible = false; }
      } else if (s.state === 'respawn') {
        s.t -= dt; if (s.t <= 0) { s.state = 'idle'; s.pos.copy(s.home); s.vel.set(0, 0, 0); s.mesh.visible = true; fx.burst(s.home.x, s.home.y, s.home.z, 6, 1.6, 0.35, 0.14, 0.7, 1.1, 2.0, { drag: 3 }); }
      }
    }
  }
  function magPull(dt) {
    const p = P.pos;
    S.scanT -= dt;
    if (S.scanT <= 0) {
      S.scanT = 0.14;
      let room = ORBIT_MAX - S.orbit.length - flying();
      if (room > 0) {
        const near = SCRAP.filter(s => s.state === 'idle' && s.pos.distanceTo(p) < 8.5).sort((a, b) => a.pos.distanceToSquared(p) - b.pos.distanceToSquared(p));
        if (near.length) { const s = near[0]; s.state = 'fly'; s.t = 0; s.vel.set(0, 4, 0); room--; }
      }
      for (const e of enemies) { if (!alive(e) || !e.helmet || Math.abs(e.pos.y - p.y) > 2.5 || Math.hypot(e.pos.x - p.x, e.pos.z - p.z) > 6.5) continue; popHelmet(e, true); stunEnemy(e, 2.0); e.bonk = 1; break; }
      for (const q of PIPES) if (q.plug && !q.plug.out && q.plug.pos.distanceTo(p) < 7.5) pullPlug(q);
    }
    // loose mercury drifts in too: it is a metal, after all
    for (const o of W.drops) {
      if (o.taken) continue; const dx = p.x - o.pos.x, dy = p.y + 0.7 - o.pos.y, dz = p.z - o.pos.z, d = Math.hypot(dx, dy, dz);
      if (d > 5.5 || d < 0.05) continue; if (!o.home) o.home = o.pos.clone();
      const sp = Math.min(d, 9 * dt); o.pos.x += dx / d * sp; o.pos.y += dy / d * sp; o.pos.z += dz / d * sp;
    }
  }
  // the coil-zip: the harness hauls the hero up to a copper coil and holds him there
  // where the hero's feet go on an anchor: under a coil, through the middle of a ring, on top of a swinging weight
  function hangPoint(a, out) {
    if (a.ride) { const s = Math.sin(a.ride.th), c = Math.cos(a.ride.th); return out.set(a.pos.x - s * 0.55, a.pos.y + c * 0.55, a.pos.z); }
    if (a.line) return out.set(a.pos.x, a.pos.y - 0.78, a.pos.z);
    return out.set(a.pos.x, a.pos.y - HANG, a.pos.z);
  }
  function findAnchor() {
    let best = null, bd = 1e9;
    for (const a of ANCH) {
      if (a === S.lastAnchor || (a.line && a.i !== 0)) continue;   // a coil line only takes you on at its first ring
      const d = Math.hypot(a.pos.x - P.pos.x, a.pos.y - (P.pos.y + 0.8), a.pos.z - P.pos.z);
      const lim = a.ride ? (S.lastAnchor && S.lastAnchor.ride ? 9.5 : 7) : a.range || ZIP_RANGE;   // weight to weight is a longer reach than ground to weight
      if (d < bd && d < lim && (a.ride || a.pos.y > P.pos.y - 0.5)) { bd = d; best = a; }
    }
    return best;
  }
  function releaseZip(jump) {
    const z = S.zip; if (!z) return; S.zip = null; P.zip = false; S.lastAnchor = z.a;
    if (z.a.ride) { S.rideM = z.a.ride; S.rideT = 0.5; }
    if (jump) {
      let dx = ctl.wx, dz = ctl.wz; const l = Math.hypot(dx, dz);
      if (l > 0.2) { dx /= l; dz /= l; P.yaw = Math.atan2(dx, dz); } else { dx = 0; dz = 0; }
      P.vel.set(dx * 6, 10.4, dz * 6); P.jumping = true; sfx.jump(); char.kickSquash(4);
    } else P.vel.set(0, 0, 0);
    fx.burst(P.pos.x, P.pos.y + 1.6, P.pos.z, 8, 2.5, 0.3, 0.12, 0.8, 1.3, 2.4, { drag: 3 });
  }
  // through a ring of a coil line: a beat's pause, then on to the next ring, or thrown clear at the last one
  function passRing(z) {
    const a = z.a, L = a.line, nx = L.rings[a.i + 1]; a.hot = 1.8; z.n = (z.n || 0) + 1;
    sfx.coilPass(z.n - 1); char.kickSquash(4); char.flash = 0.25; cam.shake = Math.max(cam.shake, 0.1);
    soundRings(a.pos, 2.6, CYAN, 1); fx.burst(a.pos.x, a.pos.y, a.pos.z, 12, 4, 0.35, 0.14, 0.7, 1.3, 2.6, { drag: 2.5 });
    z.from = P.pos.clone(); z.hold = 0.07; z.u = 0;
    if (nx) { z.a = nx; z.phase = 'line'; z.to = hangPoint(nx, new V3()); z.dur = z.from.distanceTo(z.to) / 21; z.arc = 0; }
    else { z.phase = 'throw'; z.to = L.land.clone(); z.to.y += 0.3; z.dur = clamp(z.from.distanceTo(z.to) / 12.5, 0.45, 0.9); z.arc = 1.0; sfx.coilThrow(); }
    once('rings', 'Ring to ring · the line does the flying, just enjoy the ride');
  }
  function stepZip(dt) {
    if (P.onGround) S.lastAnchor = null;
    if (S.zip) {
      const z = S.zip, a = z.a; a.hot = Math.max(a.hot, 1);
      if (z.phase === 'pull') {
        hangPoint(a, _v).sub(P.pos); const d = _v.length();
        z.t += dt;
        if (d < (a.line ? 0.5 : a.ride ? 0.45 : 0.3) || z.t > 2.2) {
          if (a.line) passRing(z);
          else {
            z.phase = 'hang'; char.kickSquash(-3); cam.shake = Math.max(cam.shake, 0.12);
            if (a.ride) { sfx.rideOn(); once('ride', A.usingPad() ? 'Riding the weight · Steer with the left stick and press A to leap off' : A.isTouch ? 'Riding the weight · JUMP to leap off, steer with the stick' : 'Riding the weight · SPACE to leap off, steer as you go'); }
            else { sfx.magLatch(); once('hang', A.usingPad() ? 'Latched on · Press A to let go and leap' : A.isTouch ? 'Latched on · JUMP to let go and leap' : 'Latched on · SPACE to let go and leap'); }
          }
        } else { const sp = Math.min(a.ride ? 30 : 24, 7 + z.t * 46); P.vel.copy(_v).multiplyScalar(sp / d); if (sp * dt > d) P.vel.multiplyScalar(d / (sp * dt)); P.yaw = Math.atan2(_v.x, _v.z); }
      }
      if (z.phase === 'line' || z.phase === 'throw') {
        if (z.hold > 0) { z.hold -= dt; P.vel.set(0, 0, 0); }
        else {
          z.u = Math.min(1, z.u + dt / z.dur);
          _v.lerpVectors(z.from, z.to, z.u); _v.y += z.arc * 4 * z.u * (1 - z.u);
          P.vel.copy(_v).sub(P.pos).divideScalar(dt);
          if (Math.hypot(P.vel.x, P.vel.z) > 1) P.yaw = Math.atan2(P.vel.x, P.vel.z);
          if (z.u >= 1) {
            if (z.phase === 'line') passRing(z);
            else { S.zip = null; P.zip = false; S.lastAnchor = a; const h = Math.hypot(z.to.x - z.from.x, z.to.z - z.from.z) || 1; P.vel.set((z.to.x - z.from.x) / h * 3, -5, (z.to.z - z.from.z) / h * 3); P.onGround = false; P.ground = null; P.jumping = false; P.airTime = 0.3; return; }
          }
        }
      }
      if (z.phase === 'hang') {
        hangPoint(a, _v); P.pos.copy(_v); P.vel.set(0, 0, 0);
        if (a.ride) P.yaw = Math.PI;
      }
      P.zip = true; P.onGround = false; P.ground = null; P.jumping = false; P.airTime = 0.3;
      return;
    }
    P.zip = false;
    if (S.owned && S.mag && !P.onGround && P.form === FORM.SOLID && !P.pour && P.coyote <= 0 && S.plunge <= 0) {
      const a = findAnchor();
      if (a) { S.zip = { a, phase: 'pull', t: 0 }; P.zip = true; sfx.magZip(); char.flash = 0.3; }
    }
  }
  // from a coil perch: the coil throws the hero at the ground, and the ground rings
  function plunge() {
    releaseZip(false); S.plunge = 1.4; P.vel.set(0, -24, 0); sfx.hammerFall(); char.kickSquash(-5); char.flash = 0.3;
  }
  function hammerDown() {
    const p = P.pos; sfx.shock(true); cam.shake = Math.max(cam.shake, 0.5); char.kickSquash(7);
    fx.ring(p.x, p.y + 0.08, p.z, CYAN, 4.6, 0.5); fx.burst(p.x, p.y + 0.2, p.z, 26, 6, 0.6, 0.24, 0.5, 1.4, 2.4, { flat: true, drag: 2 });
    let n = 0;
    for (const e of enemies) {
      if (!alive(e) || Math.abs(e.pos.y - p.y) > (e.fly ? 4 : 2)) continue;
      const dx = e.pos.x - p.x, dz = e.pos.z - p.z, d = Math.hypot(dx, dz) || 1e-3; if (d > 4.6) continue;
      if (e.helmet) popHelmet(e, false);
      if (d < 2.6) hitEnemy(e, 'scrap', dx / d, dz / d); else { stunEnemy(e, 3.2); e.bonk = 1; }
      n++;
    }
    if (n) once('hammer', 'Hammer drop · whatever is close is flattened, the rest are left reeling');
  }

  // ---------------------------------------------------------------- targeting
  const reticle = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
    g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 44, 0, 6.283); g.stroke();
    g.lineWidth = 9; for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.7854; g.beginPath(); g.moveTo(64 + Math.cos(a) * 34, 64 + Math.sin(a) * 34); g.lineTo(64 + Math.cos(a) * 60, 64 + Math.sin(a) * 60); g.stroke(); }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), color: new THREE.Color(0.5, 1.5, 2.4), transparent: true, depthTest: false, depthWrite: false, fog: false }));
    sp.visible = false; sp.renderOrder = 20; root.add(sp); return sp;
  })();
  const ARC_N = 14, arcPos = new Float32Array(ARC_N * 3);
  const arc = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(arcPos, 3)), new THREE.PointsMaterial({ map: W.haloTex, size: 0.46, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(0.6, 1.5, 2.4), fog: false }));
  arc.visible = false; arc.frustumCulled = false; arc.renderOrder = 6; root.add(arc);
  function pickTarget() {
    let best = null, bs = 0.62;
    const test = (pos, o) => {
      const d = pos.distanceTo(P.pos); if (d > SLING_RANGE || d < 1.2) return;
      _v.copy(pos).project(camera); if (_v.z > 1 || _v.z < -1) return;
      const sc = Math.hypot(_v.x, (_v.y - 0.12) * 0.8) + d * 0.004; if (sc < bs) { bs = sc; best = { pos, ...o }; }
    };
    for (const q of INST) test(q.pos, { inst: q });
    for (const e of enemies) if (alive(e)) { e.aim = e.aim || new V3(); e.aim.set(e.pos.x, e.pos.y + 0.6, e.pos.z); test(e.aim, { enemy: e }); }
    return best;
  }

  // ---------------------------------------------------------------- per step / per frame
  function step(dt) {
    S.atkCd -= dt; S.throwT = Math.max(0, S.throwT - dt); S.rideT = Math.max(0, S.rideT - dt);
    if (S.plunge > 0) { S.plunge -= dt; if (P.dead > 0 || S.zip) S.plunge = 0; else if (P.onGround) { S.plunge = 0; hammerDown(); } else if (Math.random() < 0.8) fx.emit(P.pos.x, P.pos.y + 1.2, P.pos.z, 0, 2, 0, 0.3, 0.2, 0.5, 1.3, 2.4, { a: 0.7 }); }
    if (S.atkT > 0) { S.atkT = Math.max(0, S.atkT - dt); attackHits(); }
    for (const q of INST) if (q.cd > 0) q.cd -= dt;
    for (const e of enemies) stepEnemy(e, dt);
    stepShots(dt); stepMachines(dt);
    stepScrap(dt);
    if (S.owned && S.mag && P.form === FORM.SOLID) magPull(dt);
    // resonance bridges fade with their note
    for (const br of RES) {
      if (br.keep || br.t <= 0) continue;
      const t0 = br.t; br.t -= dt;
      if (br.t < 2.4 && Math.floor(t0 / 0.4) !== Math.floor(br.t / 0.4)) sfx.tick();
      if (br.t <= 0) { br.t = 0; for (const pl of br.plats) pl.c.off = true; sfx.resOff(); }
    }
    // touching a chimeback: only an attack in progress hurts; otherwise they are just in the way
    if (P.dead > 0) return;
    const F = FORMS[P.form], p = P.pos;
    for (const e of enemies) {
      if (!alive(e)) continue;
      const dx = p.x - e.pos.x, dz = p.z - e.pos.z, d = Math.hypot(dx, dz) || 1e-4, R = e.r + F.r + 0.08;
      if (d > R || p.y > e.pos.y + e.h * (e.fly ? 0.75 : 1) || p.y + F.h < e.pos.y - (e.fly ? 0.2 : 0)) continue;
      if (!P.onGround && P.vel.y < -1.2 && p.y > e.pos.y + e.h * (e.fly ? 0.16 : 0.4)) { // a stomp
        P.vel.y = ctl.jumpHeld ? 11.5 : 8.5; P.jumping = false; char.kickSquash(4);
        if (e.type === 2 && e.state !== 'stun') { once('spines', 'Crystal spines · do not jump on that one'); A.hurt(dx / d, dz / d); if (P.dead > 0) return; continue; }
        if (!hitEnemy(e, 'stomp', -dx / d, -dz / d)) { p.x += dx / d * 0.3; p.z += dz / d * 0.3; }
        continue;
      }
      if (S.atkT > 0.06) continue;
      if (P.form === FORM.BALL && Math.hypot(P.vel.x, P.vel.z) > 8.5) { if (!hitEnemy(e, 'ball', -dx / d, -dz / d)) { P.vel.x = dx / d * 6; P.vel.z = dz / d * 6; } continue; }
      if (e.state === 'charge' || e.state === 'dive') {
        const kx = e.state === 'charge' ? e.dir.x : dx / d, kz = e.state === 'charge' ? e.dir.z : dz / d;
        if (e.state === 'dive') { go(e, 'takeoff'); e.cd = 2.4; } else { go(e, 'rest'); e.cd = 1.3; }
        A.hurt(kx, kz); if (P.dead > 0) return; continue;
      }
      p.x = e.pos.x + dx / d * R; p.z = e.pos.z + dz / d * R;
    }
    // the harness on its pedestal
    const h = W.harness;
    if (h && !h.taken && Math.hypot(h.pos.x - p.x, h.pos.z - p.z) < 1.25 && Math.abs(h.pos.y - (p.y + 0.8)) < 1.8) { h.taken = true; S.owned = true; A.onHarness(); }
  }
  function frame(dt, t) {
    S.magK += ((S.owned && S.mag ? 1 : 0) - S.magK) * Math.min(1, dt * 9);
    for (const e of enemies) { if (e.state !== 'gone' && e.pos.distanceToSquared(camera.position) > 8100) { e.vis.grp.visible = false; continue; } W.animEnemy(e, t, dt); }   // nobody animates the ones 90 m off in the haze
    for (const w of waves) { w.g.visible = w.on; if (!w.on) continue; const k = w.r / w.max; w.g.position.set(w.x, w.y + 0.06, w.z); w.flat.scale.set(w.r, 1, w.r); w.wall.scale.set(w.r, 0.42 * (1 - k * 0.5), w.r); w.wall.position.y = 0.2 * (1 - k * 0.5); w.mat.opacity = 0.85 * (1 - k * k); }
    for (const sh of shards) { sh.m.visible = sh.mk.visible = sh.on; if (!sh.on) continue; sh.m.position.copy(sh.pos); sh.m.rotation.set(t * 9, t * 7, 0); const u = Math.min(1, sh.t / sh.T); sh.mk.visible = !sh.back; sh.mk.position.set(sh.tg.x, sh.tg.y + 0.07, sh.tg.z); sh.mk.scale.setScalar(1.3 * (1 + 1.1 * (1 - u))); sh.mk.material.opacity = 0.45 + 0.4 * Math.sin(t * 22) * u + 0.15 * u; }
    for (const k of picks) { k.m.visible = k.on && (k.t < 12 || Math.floor(t * 8) % 2 === 0); if (!k.on) continue; k.m.position.set(k.pos.x, k.pos.y + Math.sin(t * 3 + k.pos.x) * 0.12, k.pos.z); k.m.rotation.y = t * 2.4; }
    // iron: resting on its plate, in flight, or riding the gyro ring
    S.orbitA += dt * (2.4 + 5 * S.magK + (S.zip ? 6 : 0));
    const solid = P.form === FORM.SOLID && !P.pour;
    S.orbit.forEach((s, i) => {
      const a = S.orbitA + i * 6.2832 / Math.max(1, S.orbit.length);
      if (solid && char.harness && char.harness.visible) char.ringPoint(a, _v); else _v.set(P.pos.x + Math.cos(a) * 0.75, P.pos.y + (P.form === FORM.PUDDLE ? 0.3 : 0.7), P.pos.z + Math.sin(a) * 0.75);
      s.pos.lerp(_v, Math.min(1, dt * 22));
    });
    for (const s of SCRAP) {
      if (s.state === 'gone' || s.state === 'respawn') continue;
      const m = s.mesh; m.position.copy(s.pos);
      if (s.state === 'idle') { const near = S.owned ? clamp(1.4 - s.pos.distanceTo(P.pos) / 9, 0, 1) : 0; m.position.y += near * (0.08 + 0.05 * Math.sin(t * 5 + s.spin)); m.rotation.y = s.spin + t * 0.6 * near; if (m.material.emissive) m.material.emissive.setRGB(0.05 * near, 0.22 * near, 0.5 * near * (0.6 + 0.4 * Math.sin(t * 6 + s.spin))); }
      else { m.rotation.x += dt * 7; m.rotation.y += dt * 5; if (m.material.emissive && !s.helmet) m.material.emissive.setRGB(0.1, 0.35, 0.8); m.scale.setScalar(s.helmet ? 0.4 : s.state === 'orbit' ? 0.62 : 0.8); }
      if (s.state === 'idle') m.scale.setScalar(1);
    }
    // sparks along the ring while the magnet pulls
    if (S.magK > 0.3 && solid && Math.random() < 0.7) { char.ringPoint(Math.random() * 6.283, _v); fx.emit(_v.x, _v.y, _v.z, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 0.22, 0.1, Math.random() < 0.5 ? 1.4 : 0.4, 0.7, 2.6, { a: 0.9 }); }
    if (S.zip) { const a = S.zip.a; for (let i = 0; i < 2; i++) { const k = Math.random(); fx.emit(P.pos.x + (a.pos.x - P.pos.x) * k, P.pos.y + 1.4 + (a.pos.y - 0.45 - P.pos.y - 1.4) * k, P.pos.z + (a.pos.z - P.pos.z) * k, (Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5), 0.16, 0.09, 0.6, 1.0, 2.6, { a: 0.9 }); } }
    // whip trails off the fists during a spin strike
    if (S.atkT > 0 && solid) for (let i = 0; i < 2; i++) { char.handPos(i, _v); fx.emit(_v.x, _v.y, _v.z, 0, 0.3, 0, 0.2, 0.2, 1.3, 1.6, 2.2, { a: 0.6 }); }
    // lock-on
    S.target = S.owned && S.orbit.length && A.playing() && P.dead <= 0 ? pickTarget() : null;
    if (S.target) {
      const tp = S.target.pos, k = camera.position.distanceTo(tp) * 0.1 * (1 + 0.08 * Math.sin(t * 9));
      reticle.visible = true; reticle.position.copy(tp); reticle.scale.setScalar(k); reticle.material.rotation = t * 1.5;
      const s0 = S.orbit[S.orbit.length - 1].pos, d = s0.distanceTo(tp), h = 0.4 + d * 0.11;
      for (let i = 0; i < ARC_N; i++) { const u = (i + (t * 1.6) % 1) / ARC_N; arcPos[i * 3] = s0.x + (tp.x - s0.x) * u; arcPos[i * 3 + 1] = s0.y + (tp.y - s0.y) * u + h * 4 * u * (1 - u); arcPos[i * 3 + 2] = s0.z + (tp.z - s0.z) * u; }
      arc.geometry.attributes.position.needsUpdate = true; arc.visible = true;
    } else { reticle.visible = false; arc.visible = false; }
    for (const r of rings) {
      if (r.t <= 0) { r.m.visible = false; continue; }
      if (r.delay > 0) { r.delay -= dt; r.m.visible = false; continue; }
      r.t -= dt; const k = 1 - Math.max(0, r.t) / r.life, s = 0.4 + r.max * (1 - (1 - k) * (1 - k));
      r.m.visible = true; r.m.quaternion.copy(camera.quaternion); r.m.scale.setScalar(s); r.m.material.opacity = (1 - k) * (1 - k) * 0.7;
    }
  }
  // full: a meltdown. The chimebacks from the checkpoint onward are back, and the Crown starts over.
  function respawn(full) {
    if (S.zip) { S.zip = null; P.zip = false; } S.mag = false; S.atkT = 0; S.lastAnchor = null; S.plunge = 0; S.rideT = 0;
    for (const w of waves) w.on = false; for (const sh of shards) sh.on = false;
    const cp = W.checkpoints[P.checkpoint], f = W.finale;
    for (const e of enemies) {
      if (e.wave) { if (full && f && !f.done) e.state = 'gone'; else if (alive(e)) { const h = e.helmet; revive(e); e.helmet = h; } continue; }
      if (alive(e)) { const h = e.helmet; revive(e); e.helmet = h; }
      else if (full && e.state === 'gone' && !(e.arena && W.gate && W.gate.open) && e.home.z < cp.pos.z + 3) revive(e);   // only the ones still ahead of the checkpoint
    }
    if (full && f && !f.done) { f.wave = 0; f.t = 0; }
  }
  function reset() {
    S.owned = false; S.mag = false; S.magK = 0; S.atkT = 0; S.atkCd = 0; S.zip = null; P.zip = false; S.lastAnchor = null; S.target = null; S.orbit.length = 0; S.spun.clear(); S.told = {}; S.kills = 0; S.plunge = 0; S.rideT = 0; S.rideM = null; W.pipeT0 = 0;
    for (let i = SCRAP.length - 1; i >= 0; i--) { const s = SCRAP[i]; if (s.helmet) { s.mesh.removeFromParent(); SCRAP.splice(i, 1); } else { s.state = 'idle'; s.pos.copy(s.home); s.vel.set(0, 0, 0); s.mesh.visible = true; } }
    for (const e of enemies) { revive(e); e.cd = 0; e.wanderT = e.id * 0.37; if (e.wave) e.state = 'gone'; }
    for (const r of rings) { r.t = 0; r.m.visible = false; }
    for (const w of waves) w.on = false; for (const sh of shards) sh.on = false; for (const k of picks) k.on = false;
  }
  // cutscene helper: the nearest iron leaps into orbit
  function cineGrab() { let n = 0; for (const s of SCRAP) { if (s.state !== 'idle' || n >= ORBIT_MAX - S.orbit.length || s.pos.distanceTo(P.pos) > 14) continue; s.state = 'fly'; s.t = 0; s.vel.set(0, 5, 0); n++; } }
  function dispose() { scene.remove(root); root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map && o.material.map !== W.haloTex) o.material.map.dispose(); o.material.dispose(); } }); }

  return {
    S, enemies, scrap: SCRAP, waves, shards, picks, startWave, attack, magDown, magUp, step, frame, stepZip, stepScrap, absorb, respawn, reset, cineGrab, dispose, ringInst, hitEnemy, stunEnemy,
    onJump() { if (!S.zip) return false; if (!S.zip.a.line) releaseZip(true); return true; },   // nobody lets go of a coil line half-way
    drop() { if (!S.zip) return false; if (!S.zip.a.line) releaseZip(false); return true; },
    get rideTilt() { return S.zip && S.zip.a.ride && S.zip.phase === 'hang' ? -S.zip.a.ride.th : null; },
    spin() { return S.atkT > 0 ? 6.2832 * ease(1 - S.atkT / ATK_DUR) : 0; },
    get attackK() { return S.atkT > 0 ? Math.sin(Math.PI * clamp(1 - S.atkT / ATK_DUR, 0, 1)) : 0; },
    get hang() { return S.zip ? (S.zip.phase === 'hang' ? 1 : 0.6) : 0; },
    get ammo() { return S.orbit.length; },
    get owned() { return S.owned; }, set owned(v) { S.owned = v; },
  };
}
