// The same camera as the other levels: drag, right stick or arrow keys turn it all the way round and tilt it;
// it eases round behind him when left alone. Side -1 puts it under the boughs, looking up.
import { Vector3 } from './lib.js';
const { sin, cos, PI, max, min, abs, hypot, atan2, exp } = Math, wrap = a => atan2(sin(a), cos(a)), ease3 = t => (t = max(0, min(1, t)), t * t * (3 - 2 * t));
export function freeCam({ cam, keyboardLook, follow, followZoom, coarse }) {
  const target = new Vector3(), last = new Vector3(), d = new Vector3(), aim = new Vector3(), was = new Vector3(); let sg = 1, steer = 0, fresh = true, near = 7.6, fresh2 = true, over = 0;
  // --- What the camera must not enter: floors, walls and the big scenery the world reports
  const world = { decks: [], walls: [], blockers: [], piles: [], gates: [], arches: [] }, boxes = [], balls = [], R = 0.34; let nb = 0, ns = 0, RR = R;
  const box = (x0, x1, y0, y1, z0, z1) => { const b = boxes[nb] ||= {}; b.x0 = x0 - RR; b.x1 = x1 + RR; b.y0 = y0 - RR; b.y1 = y1 + RR; b.z0 = z0 - RR; b.z1 = z1 + RR; if (last.x > b.x0 && last.x < b.x1 && last.y > b.y0 && last.y < b.y1 && last.z > b.z0 && last.z < b.z1) return; nb++; };
  function gather(p, t, far) {
    nb = ns = 0; const live = d => !(p.size > 3 && d.fine) &&  !(d.ink && d.ink !== p.side) && !(d.pop !== undefined && !(p.pops?.[d.pop] > 0.6)) && d.kind !== 'bounce';
    for (const d of world.decks) { const hx = d.w ? d.w / 2 : d.r * 0.88, hs = d.d ? d.d / 2 : d.r * 0.88; if (abs(d.x - t.x) > far + hx || abs(-d.s - t.z) > far + hs || abs(d.y - t.y) > far + 1 || !live(d)) continue; const up = (d.side ?? 1) > 0;
      // In the market a thin canvas projects out over the footpath. A full
      // slab and the usual clearance would force the lens into Kiln's back.
      const canvas = world.fitAwnings && d.kind === 'awning' && d.fine, saved = RR;
      if (canvas) RR = min(.12, RR);
      box(d.x - hx, d.x + hx, up ? d.y - (canvas ? (d.h || .3) : .95) : d.y, up ? d.y - .02 : d.y + .95, -d.s - hs, -d.s + hs);
      RR = saved; }
    for (const w of world.walls) { if (p.size > 3 && w.fine || abs(w.x - t.x) > far + w.w || abs(-w.s - t.z) > far + w.d || w.y0 > t.y + far || w.y1 < t.y - far || w.pop !== undefined && p.pops?.[w.pop] > 0.6 || w.popIn !== undefined && !(p.pops?.[w.popIn] > 0.6)) continue; box(w.x - w.w / 2, w.x + w.w / 2, w.y0, w.y1, -w.s - w.d / 2, -w.s + w.d / 2); }
    for (const q of world.piles) if (!p.broken?.has?.(q) && abs(-q.s - t.z) < far + 1 && abs(q.x - t.x) < far + q.r + 1.2) box(q.x - q.r - 1, q.x + q.r + 1, q.side > 0 ? q.y : q.y - 5.4, q.side > 0 ? q.y + 5.4 : q.y, -q.s - 0.7, -q.s + 0.7);
    for (const q of world.gates) if (!q.broken && q.high && abs(-q.s - t.z) < far + 1 && abs(q.x - t.x) < far + q.w && abs(q.y - t.y) < far + 5) box(q.x - q.w / 2, q.x + q.w / 2, q.y + (q.clear || 0), q.y + q.high, -q.s - q.thick / 2, -q.s + q.thick / 2);
    for (const b of world.blockers) { if (b.r) { const dx = b.x - t.x, dy = b.y - t.y, dz = b.z - t.z, l = b.r + R; if (dx * dx + dy * dy + dz * dz > (far + l) ** 2 || dx * dx + dy * dy + dz * dz < l * l) continue; balls[ns++] = b; } else if (b.x0 < t.x + far && b.x1 > t.x - far && b.y0 < t.y + far && b.y1 > t.y - far && b.z0 < t.z + far && b.z1 > t.z - far) box(b.x0, b.x1, b.y0, b.y1, b.z0, b.z1); }
  }
  function reachTo(o, d, len) {
    let r = len; for (let i = 0; i < nb; i++) { const b = boxes[i]; let a = 0, z = r; for (const [v, t, lo, hi] of [[d.x, o.x, b.x0, b.x1], [d.y, o.y, b.y0, b.y1], [d.z, o.z, b.z0, b.z1]]) { if (abs(v) < 1e-6) { if (t < lo || t > hi) { a = 1; z = 0; break; } continue; } const u = (lo - t) / v, w = (hi - t) / v; a = max(a, min(u, w)); z = min(z, max(u, w)); if (a > z) break; } if (a <= z && a > 0) r = min(r, a); }
    for (const q of world.arches) { const x = o.x - q.x, y = o.y - q.y, l = q.r - 0.4, c = x * x + y * y - l * l; if (c > 0 || abs(o.z - q.z) > len + q.half) continue; const A = d.x * d.x + d.y * d.y, B = x * d.x + y * d.y; if (A < 1e-6) continue; const t = (-B + Math.sqrt(B * B - A * c)) / A; if (abs(o.z + d.z * t - q.z) < q.half + 0.4) r = min(r, t); }
    for (let i = 0; i < ns; i++) { const b = balls[i], l = b.r + R, x = b.x - o.x, y = b.y - o.y, z = b.z - o.z, k = x * d.x + y * d.y + z * d.z; if (k <= 0) continue; const h = x * x + y * y + z * z - k * k; if (h < l * l) r = min(r, max(0, k - Math.sqrt(l * l - h))); } return r;
  }
  const rig = { world, yaw: () => cam.yaw, reset() { cam.yaw = 0; cam.pitch = 0.34; cam.manualT = 0; cam.dragX = cam.dragY = cam.lookX = cam.lookY = 0; cam.recenter = null; cam.zoom = 7.12; cam.zoomVelocity = 0; steer = 0; fresh = true; },
    snap() { fresh = fresh2 = true; },
    turn(axes, dt) { keyboardLook(cam, axes, dt); const k = -Math.expm1(-dt * 58); cam.yaw += cam.dragX * k; cam.dragX *= 1 - k; cam.pitch = max(-0.35, min(1.25, cam.pitch + cam.dragY * k)); cam.dragY *= 1 - k; },
    // Fills want (camera) and look (what it faces). o: side, forward (how hard he pushes away from the camera), boss, room, lift
    place(p, pos, dt, want, look, o) {
      const sz = p.size || 1; RR = R * Math.min(sz, 4); // Thimble Bay: he changes size, and the lens with him
      cam.manualT -= dt; const vx = p.vx, vz = -p.vs, hs = hypot(vx, vz), air = !p.ground; let turn = 0;
      if (p.mode === 'run' || p.mode === 'ride') {
        if (p.coil && cam.manualT <= 0) { cam.pitch += (0.56 - cam.pitch) * -Math.expm1(-dt * 2); const mx = pos.x - was.x, mz = pos.z - was.z; if (hypot(mx, mz) > 1e-4) turn = max(-2.6, min(2.6, wrap(atan2(-mx, -mz) - cam.yaw) * 2.1)); }
        else if (o.boss && cam.manualT <= 0) { const ex = pos.x - o.boss.x, ez = pos.z - o.boss.z; if (hypot(ex, ez) > 2.6) turn = max(-3.1, min(3.1, wrap(atan2(ex, ez) - cam.yaw) * 2.6)); cam.pitch += (0.30 - cam.pitch) * -Math.expm1(-dt * 1.6); }
        else if (cam.manualT <= 0 && hs > 1.5) { const diff = wrap(atan2(-vx, -vz) - cam.yaw), rolling = p.form === 3 || p.form === 4, fwd = ease3((o.forward - 0.1) / 0.52) * ease3((cos(diff) + 0.05) / 0.5), w = ease3(-cam.manualT / 0.35) * min(1, hs / 7); turn = sin(diff) * w * fwd * (rolling ? 1.51 : 0.82); cam.pitch += ((air ? 0.46 : 0.36) - cam.pitch) * -Math.expm1(-dt * (air ? 1.4 : 0.8)) * w; }
      }
      was.copy(pos); steer += (turn - steer) * -Math.expm1(-dt * 10); cam.yaw += steer * dt; sg += ((o.side || 1) - sg) * (fresh ? 1 : -Math.expm1(-dt * 6.5));
      aim.set(pos.x, pos.y + (p.form === 1 ? 0.15 : 0.62) * sg * sz, pos.z); if (o.boss) { const k = 0.18; aim.x += (o.boss.x - aim.x) * k; aim.z += (o.boss.z - aim.z) * k; aim.y += 1.3 * sg * (o.lift ?? 1); }
      if (fresh || aim.distanceTo(target) > 14 * Math.max(1, sz)) { target.copy(aim); last.copy(aim); fresh = false; } target.set(follow(target.x, last.x, aim.x, 15, dt), follow(target.y, last.y, aim.y, 7, dt), follow(target.z, last.z, aim.z, 15, dt)); last.copy(aim); if (coarse()) { const x = sin(cam.yaw), z = cos(cam.yaw), lag = (pos.x - target.x) * x + (pos.z - target.z) * z; if (!o.boss) { target.x += x * lag; target.z += z * lag; } }
      const run = (p.form === 3 ? 9.4 : p.form === 4 ? 9.5 : p.form === 1 ? 6.2 : 7.6) * sz, goal = o.goal ? o.goal : p.coil ? 9.6 : o.boss ? min(17, max(11.4, 8.6 / o.aspect)) : run * (o.room ? 0.74 : 1); followZoom(cam, goal, dt); const cp = cos(cam.pitch); d.set(sin(cam.yaw) * cp, sin(cam.pitch) * sg, cos(cam.yaw) * cp); look.copy(target); const q = o.room, indoor = q && (o.closed ?? q.closed), room = { x0: -1e9, x1: 1e9, z0: -1e9, z1: 1e9, y0: -1e9, y1: 1e9 };
      if (indoor) { const hx = q.w / 2 * (o.round || 1) - 0.45, hs = q.d / 2 * (o.round || 1) - 0.45; room.x0 = q.x - hx; room.x1 = q.x + hx; room.z0 = -q.s - hs; room.z1 = -q.s + hs; room.y0 = q.y0 + 0.35; room.y1 = q.y1 - 0.35; }
      gather(p, target, cam.zoom + 1.5 * sz); const ray = pitch => { const c = cos(pitch); d.set(sin(cam.yaw) * c, sin(pitch) * sg, cos(cam.yaw) * c); let r = reachTo(target, d, cam.zoom); if (indoor) { const cut = (v, t, lo, hi) => { if (v > 1e-4) r = min(r, (hi - t) / v); else if (v < -1e-4) r = min(r, (lo - t) / v); }; cut(d.x, target.x, room.x0, room.x1); cut(d.z, target.z, room.z0, room.z1); cut(d.y, target.y, room.y0, room.y1); } return max(0, r); };
      // Something solid in the way: first look over (or under) it, and only then come closer. Nothing is ever see-through.
      let best = ray(cam.pitch), add = 0; if (best < cam.zoom * 0.86) for (const k of indoor ? [0.2] : sz > 3 ? [0.14, 0.26] : [0.22, 0.44, -0.24, 0.68]) { const q2 = cam.pitch + k; if (q2 > 1.3 || q2 < -0.3) continue; const r = ray(q2); if (r > best + 0.7 * sz) { best = r; add = k; if (r > cam.zoom * 0.93) break; } }
      if (indoor) add = max(add, 0.42 * (1 - best / cam.zoom));
      over += (add - over) * (fresh2 ? 1 : -Math.expm1(-dt * (abs(add) > abs(over) ? 5 : 2))); const reach = max(sz > 3 ? cam.zoom * 0.72 : 1.55 * sz, ray(cam.pitch + over));
      near = fresh2 || reach < near ? near + (reach - near) * (fresh2 ? 1 : -Math.expm1(-dt * 22)) : near + (reach - near) * -Math.expm1(-dt * 3.2); fresh2 = false; if (near > reach + 0.28 * sz) near = reach + 0.28 * sz; want.copy(target).addScaledVector(d, near);
    } }; return rig;
}
