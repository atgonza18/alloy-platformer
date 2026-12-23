// Grind rails with something to do on them. Jump hops, Melt ducks, pulling
// back brakes, and steering into a jump swaps to the rail beside you.
// Colour carries the rule: orange is a hop, blue is a duck, pink is a beat
// to time, red is a lane to leave.
import { Vector3, CatmullRomCurve3, TubeGeometry, BoxGeometry, CylinderGeometry, TorusGeometry, CircleGeometry, Group, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, ShaderMaterial, Color, DoubleSide, AdditiveBlending, mergeGeometries } from './lib.js';

const V = Vector3, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const RULE = { low: [2.6, 1.0, 0.16], high: [0.3, 1.3, 2.6], beat: [2.5, 0.35, 1.5], block: [2.6, 0.22, 0.12] };
const bare = g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g; };
const box = (w, h, d, x = 0, y = 0, z = 0) => new BoxGeometry(w, h, d).translate(x, y, z);

export const inGap = (r, s) => r.gaps.some(g => s > g[0] && s < g[1]);

// Static half: beams, sleepers, painted warnings, droplets.
export function layRail({ W, put, C, halo, drop, body, lamp, brass }, points, o = {}) {
  const curve = new CatmullRomCurve3(points.map(p => new V(...p)), false, 'centripetal'), len = curve.getLength(), n = Math.ceil(len / 0.25);
  curve.arcLengthDivisions = n * 2; curve.updateArcLengths();
  const at = curve.getSpacedPoints(n), step = len / n;
  const dir = at.map((_, i) => at[Math.min(n, i + 1)].clone().sub(at[Math.max(0, i - 1)]).normalize());
  const right = dir.map(d => new V(d.z, 0, -d.x).normalize());
  const place = v => v < 0 ? len + v : v <= 1 ? v * len : v;
  const gaps = (o.gaps || []).map(([a, l]) => [place(a), place(a) + l]);
  const haz = (o.haz || []).map(([kind, a, period = 1.7, phase = 0]) => ({ kind, s: place(a), period, phase })).sort((a, b) => a.s - b.s);
  const rail = { at, dir, n, step, len, gaps, haz, name: o.name || '', cd: 0 };
  // Solid runs between the breaks.
  const runs = []; let from = 0;
  for (const [a, b] of gaps) { runs.push([from, Math.round(a / step)]); from = Math.round(b / step); }
  runs.push([from, n]);
  for (const [i0, i1] of runs) for (let i = i0; i < i1; i += 56) {
    const j = Math.min(i1, i + 56);
    const line = (side, up) => {
      const p = [];
      for (let k = i; k < j; k += 4) p.push(k); p.push(j);
      return new CatmullRomCurve3(p.map(k => at[k].clone().addScaledVector(right[k], side).add(new V(0, up, 0))));
    };
    for (const s of [-1, 1]) put('metal', new TubeGeometry(line(s * 0.24, -0.04), Math.max(2, j - i), 0.052, 7), body);
    put('metal', new TubeGeometry(line(0, -0.3), Math.max(2, j - i >> 1), 0.085, 6), body);
    put('glow', new TubeGeometry(line(0, -0.12), Math.max(2, j - i >> 1), 0.032, 5), lamp);
  }
  for (const [i0, i1] of runs) for (let i = i0 + 2; i < i1; i += 5) {
    const g = new BoxGeometry(0.66, 0.05, 0.12); g.lookAt(dir[i]);
    put('brass', g.translate(at[i].x, at[i].y - 0.11, at[i].z), brass);
    if (i % 2) { const w = new CylinderGeometry(0.025, 0.025, 0.2, 5); put('metal', w.translate(at[i].x, at[i].y - 0.21, at[i].z), body); }
  }
  const cup = (i, r, bright) => {
    const g = new TorusGeometry(r, 0.055, 8, 28, Math.PI).rotateZ(Math.PI); g.lookAt(dir[i]);
    put('brass', g.translate(at[i].x, at[i].y + 0.12, at[i].z), brass);
    const k = new TorusGeometry(r - 0.12, 0.024, 6, 28, Math.PI).rotateZ(Math.PI); k.lookAt(dir[i]);
    put('glow', k.translate(at[i].x, at[i].y + 0.12, at[i].z), bright); halo(at[i].x, at[i].y, at[i].z, bright, 0.5);
  };
  cup(0, 0.62, lamp); cup(n, 0.62, lamp);
  const low = C(...RULE.low);
  for (const [a, b] of gaps) { cup(Math.round(a / step), 0.5, low); cup(Math.round(b / step), 0.5, low); }
  // Painted chevrons lead into each obstacle: up for a hop, down for a duck.
  const mark = (s, kind) => {
    const c = C(...RULE[kind]).multiplyScalar(0.7), up = kind === 'high' ? -1 : 1;
    for (const back of [12, 10, 8]) {
      const i = Math.round((s - back) / step); if (i < 4) continue;
      for (const k of [-1, 1]) {
        const g = new BoxGeometry(0.62, 0.03, 0.13).rotateY(k * 0.62 * up).translate(k * 0.24, 0, 0); g.lookAt(dir[i]);
        put('glow', g.translate(at[i].x, at[i].y - 0.015, at[i].z), c);
      }
    }
  };
  for (const h of haz) mark(h.s, h.kind);
  for (const [a] of gaps) mark(a, 'low');
  // Droplets trace the line to take, rising where a hop belongs.
  const count = o.drops || 0, lift = s => {
    let y = 0.8;
    for (const [a, b] of gaps) y = Math.max(y, 0.8 + 1.45 * (1 - ((s - (a + b) / 2) / 5.4) ** 2));
    for (const h of haz) if (h.kind === 'low') y = Math.max(y, 0.8 + 1.45 * (1 - ((s - h.s) / 5) ** 2));
    return y;
  };
  for (let i = 0; i < count; i++) {
    const s = (i + 1) / (count + 1) * len, k = Math.round(s / step);
    if (haz.some(h => h.kind === 'block' && Math.abs(h.s - s) < 7)) continue;
    drop(at[k].x, at[k].y + lift(s) - (haz.some(h => h.kind === 'high' && Math.abs(h.s - s) < 3) ? 0.45 : 0), at[k].z, i % 6 === 5);
  }
  W.rails.push(rail);
  return rail;
}

// Moving half: the ride, the obstacles and their verdicts.
export function createRails(E) {
  const { world: W, P, FORM, FORMS, ctl, sfx, fx, char, cam, S, group, has, tell } = E, tmp = new V(), tmp2 = new V();
  const iron = new MeshStandardMaterial({ color: W.level === 4 ? 0x274e66 : 0x232733, metalness: 0.75, roughness: 0.36, envMapIntensity: 1.3 });
  const brass = W.mats.brassMat, glow = {}, tone = k => glow[k] || (glow[k] = new MeshBasicMaterial({ color: new Color(...RULE[k]) }));
  const veilMat = () => new ShaderMaterial({ uniforms: { uTime: W.uTime, uOn: { value: 0 } }, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
    vertexShader: 'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 p;uniform float uTime,uOn;
      void main(){float r=length(p),a=atan(p.y,p.x);float z=.5+.5*sin(a*5.+r*13.-uTime*16.);
        float w=smoothstep(1.,.88,r)*(.22+.5*z*z+.9*smoothstep(.72,.96,r));gl_FragColor=vec4(vec3(2.5,.35,1.5)*w,w)*uOn;}` });
  const solid = {}, lit = {};
  const shape = kind => {
    if (solid[kind]) return;
    const m = list => mergeGeometries(list.map(bare));
    if (kind === 'low') {
      solid.low = m([-1, 1].flatMap(s => [new CylinderGeometry(0.1, 0.17, 1.15, 10).translate(s * 0.98, 0.3, 0), box(0.4, 0.14, 0.5, s * 0.98, -0.28, 0), new CylinderGeometry(0.17, 0.17, 0.08, 10).translate(s * 0.98, 0.9, 0)]).concat([box(2.2, 0.12, 0.16, 0, -0.32, 0)]));
      lit.low = m([0.28, 0.5].map(y => new CylinderGeometry(0.05, 0.05, 1.9, 8).rotateZ(Math.PI / 2).translate(0, y, 0)).concat([-1, 1].map(s => box(0.12, 0.34, 0.12, s * 0.98, 1.1, 0))));
    } else if (kind === 'high') {
      solid.high = m([-1, 1].flatMap(s => [box(0.22, 3.4, 0.3, s * 1.42, 1.3, 0), box(0.44, 0.2, 0.52, s * 1.42, -0.32, 0)]).concat([box(3.3, 0.34, 0.42, 0, 3, 0), box(2.62, 1.36, 0.2, 0, 2.1, 0), box(3, 0.12, 0.16, 0, -0.36, 0)], [-0.8, 0, 0.8].map(x => box(0.12, 1.5, 0.34, x, 2.1, 0))));
      lit.high = m([box(2.6, 0.11, 0.3, 0, 1.36, 0)].concat([-0.8, 0, 0.8].flatMap(x => [-1, 1].map(k => box(0.42, 0.08, 0.36, x + k * 0.13, 1.74, 0).translate(-x - k * 0.13, -1.74, 0).rotateZ(k * 0.75).translate(x + k * 0.13, 1.74, 0)))));
    } else if (kind === 'beat') {
      solid.beat = m([new TorusGeometry(1.42, 0.15, 10, 40).translate(0, 0.75, 0)].concat([0, 1, 2, 3, 4, 5].map(i => box(0.34, 0.5, 0.42, 0, 1.52, 0).rotateZ(i * Math.PI / 3 + 0.52).translate(0, 0.75, 0))));
      lit.beat = m([0, 1, 2, 3, 4, 5].map(i => box(0.13, 0.2, 0.5, 0, 1.52, 0).rotateZ(i * Math.PI / 3 + 0.52).translate(0, 0.75, 0)).concat([new TorusGeometry(1.24, 0.03, 6, 44).translate(0, 0.75, 0)]));
    } else {
      solid.block = m([box(1.62, 1.7, 0.7, 0, 0.7, 0), box(1.9, 0.2, 0.95, 0, 1.6, 0), box(1.9, 0.2, 0.95, 0, -0.2, 0)].concat([-1, 1].flatMap(s => [box(0.2, 1.8, 0.95, s * 0.8, 0.7, 0), new CylinderGeometry(0.09, 0.09, 0.4, 8).translate(s * 0.7, 1.86, 0)])));
      lit.block = m([-1, 1].flatMap(f => [0.75, -0.75].map(a => box(1.5, 0.17, 0.03).rotateZ(a).translate(0, 0.72, f * 0.37))).concat([-1, 1].map(s => new CylinderGeometry(0.15, 0.15, 0.2, 10).translate(s * 0.7, 2.1, 0))));
    }
  };
  const props = [];
  for (const r of W.rails) for (const h of r.haz) {
    shape(h.kind);
    const g = new Group(), i = clamp(Math.round(h.s / r.step), 0, r.n);
    g.position.copy(r.at[i]); g.lookAt(tmp.copy(r.at[i]).add(tmp2.set(r.dir[i].x, 0, r.dir[i].z)));
    const a = new Mesh(solid[h.kind], h.kind === 'block' ? iron : h.kind === 'high' ? iron : brass), b = new Mesh(lit[h.kind], h.kind === 'beat' ? tone('beat').clone() : tone(h.kind));
    a.castShadow = true; g.add(a, b); group.add(g);
    let veil = null;
    if (h.kind === 'beat') { veil = new Mesh(new CircleGeometry(1.3, 36), veilMat()); veil.position.y = 0.75; g.add(veil); }
    props.push({ r, h, g, b, veil });
  }

  const live = h => { const p = ((S.clock + h.phase) / h.period) % 1; return p < 0.44; };
  const soon = h => { const p = ((S.clock + h.phase) / h.period) % 1; return p > 0.82; };
  const spray = (n, r, g, b) => fx.burst(P.pos.x, P.pos.y + 0.1, P.pos.z, n, 5, 0.4, 0.14, r, g, b, { drag: 2, grav: 12, up: 1.5 });

  function letGo(jump, side = 0) {
    const q = S.rail; if (!q) return;
    S.rail = null; q.r.cd = S.clock + (q.fell ? 1.3 : 0.45); P.zip = false;
    const d = q.r.dir[clamp(Math.round(q.s / q.r.step), 0, q.r.n)], v = jump ? q.v : Math.min(q.v, q.fell ? 12 : 8.2);
    P.vel.set(d.x * q.way * v - d.z * q.way * side * 6, jump ? 10.6 + Math.max(0, d.y * q.way * q.v) * 0.4 : q.fell ? -1 : 5, d.z * q.way * v + d.x * q.way * side * 6);
    P.onGround = false; P.ground = null; P.jumping = !!jump; P.launchT = jump ? 1.1 : 0.5; P.dashes = has('comet') ? 3 : 1;
    jump ? sfx.jump() : sfx.railOff(); char.kickSquash(4);
  }

  function mount() {
    if (P.dead > 0 || P.zip || P.pour || P.vel.y > 2.5 || P.form === FORM.PUDDLE || P.form === FORM.INFLATE) return;
    for (const r of W.rails) {
      if ((r.cd || 0) > S.clock) continue;
      let hit = -1, near = 0.72;
      for (let i = 0; i <= r.n; i += 2) {
        const p = r.at[i], y = P.pos.y - p.y;
        if (y < -0.55 || y > 0.5) continue;
        const d = Math.hypot(P.pos.x - p.x, P.pos.z - p.z);
        if (d < near && !inGap(r, i * r.step)) near = d, hit = i;
      }
      if (hit < 0) continue;
      const d = r.dir[hit], along = P.vel.x * d.x + P.vel.z * d.z, way = hit < 8 ? 1 : hit > r.n - 8 ? -1 : along >= -0.5 ? 1 : -1;
      if ((hit < 8 || hit > r.n - 8) && along * way < -1.5) continue;
      if (P.form !== FORM.SOLID && !E.setForm(FORM.SOLID, true)) continue;
      S.rail = { r, s: hit * r.step, way, v: Math.max(9, Math.abs(along)), h: 0, vh: 0, buf: 0, off: new V(), offT: 0, hits: 0, clear: 0, full: hit < 24 || hit > r.n - 24, due: r.haz.length };
      P.slam = false; P.boostT = 0; sfx.railOn(); char.kickSquash(-4); char.flash = 0.3; cam.shake = Math.max(cam.shake, 0.15);
      const pad = E.usingPad(), t = E.isTouch;
      tell('rail', pad ? 'On the rail \xB7 A hops, B melts under, pull back to brake' : t ? 'On the rail \xB7 JUMP hops, MELT ducks, pull back to brake' : 'On the rail \xB7 SPACE hops, SHIFT ducks, S brakes');
      if (r.twin) tell('lanes', t ? 'Two rails \xB7 hold left or right and tap JUMP to swap' : 'Two rails \xB7 steer sideways and jump to swap');
      return;
    }
  }

  function judge(q, h) {
    const top = q.h + FORMS[P.form].h;
    const ok = has('nova') || (h.kind === 'low' ? q.h > 0.5 : h.kind === 'high' ? top < 1.3 || !E.canMelt() : h.kind === 'beat' ? !live(h) : false);
    if (ok) {
      q.clear++; q.run = (q.run || 0) + 1; sfx.railClear ? sfx.railClear(q.run) : sfx.droplet(true); E.rush(0.55);
      const c = RULE[h.kind]; spray(10, c[0], c[1], c[2]); return;
    }
    if (P.invuln > 0) return;
    q.hits++; q.run = 0; q.v = 6.5; cam.shake = Math.max(cam.shake, 0.4); spray(26, 2.6, 0.7, 0.2); E.hitStop(0.05);
    const d = q.r.dir[clamp(Math.round(q.s / q.r.step), 0, q.r.n)];
    E.hurt(-d.x * q.way, -d.z * q.way);
  }

  function ride(dt) {
    let q = S.rail;
    if (!q) { mount(); q = S.rail; if (!q) return; }
    if (P.dead > 0) { S.rail = null; P.zip = false; return; }
    let r = q.r, i = clamp(Math.floor(q.s / r.step), 0, r.n - 1), d = r.dir[i];
    const along = (ctl.wx * d.x + ctl.wz * d.z) * q.way, brake = along < -0.45, low = P.form === FORM.PUDDLE;
    const aim = brake ? 8 : (has('nova') || has('comet') ? 21 : 16.5) + (low ? 1.5 : 0) + (along > 0.6 ? 1 : 0) - d.y * q.way * 9;
    q.v += (aim - q.v) * Math.min(1, dt * (brake ? 3.4 : 1.7));
    const was = q.s; q.s += q.way * q.v * dt;
    q.offT = Math.max(0, q.offT - dt);
    if (q.h > 0 || q.vh > 0) {
      q.vh -= 25 * dt; q.h += q.vh * dt;
      if (q.h <= 0) { q.h = q.vh = 0; sfx.railLand ? sfx.railLand() : sfx.railOn(); char.kickSquash(-3); spray(12, 2.8, 1.7, 0.5); if (q.buf > 0) hop(q); }
    }
    q.buf = Math.max(0, q.buf - dt);
    if (q.h <= 0 && q.offT <= 0 && inGap(r, q.s) && !has('nova')) { q.fell = true; letGo(false); return; }
    for (const h of r.haz) if ((was - h.s) * (q.s - h.s) <= 0 && was !== q.s && q.offT < 0.2) { judge(q, h); if (P.dead > 0 || S.rail !== q) return; }
    if (q.s <= 0 || q.s >= r.len) {
      q.s = clamp(q.s, 0, r.len);
      if (q.full && q.due > 1 && !q.hits && !r.clean) { r.clean = true; E.reward(r); }
      letGo(q.h > 0.4); return;
    }
    i = clamp(Math.floor(q.s / r.step), 0, r.n - 1); d = r.dir[i];
    tmp.lerpVectors(r.at[i], r.at[i + 1], clamp(q.s / r.step - i, 0, 1)); tmp.y += q.h;
    if (q.offT > 0) { const k = q.offT / 0.4; tmp.addScaledVector(q.off, k * k * (3 - 2 * k)); }
    P.vel.copy(tmp).sub(P.pos).divideScalar(dt); if (P.vel.length() > 34) P.vel.setLength(34);
    P.yaw = Math.atan2(d.x * q.way, d.z * q.way); P.zip = true; P.onGround = false; P.ground = null; P.jumping = q.h > 0; P.airTime = 0; P.launchT = 0; P.coyote = 0;
    if (q.h <= 0) for (S.spark += dt * (brake ? 190 : low ? 140 : 90); S.spark > 1; S.spark--)
      fx.emit(P.pos.x + (Math.random() - 0.5) * 0.4, P.pos.y + 0.02, P.pos.z + (Math.random() - 0.5) * 0.4, -d.x * q.way * 5 + (Math.random() - 0.5) * 3, 1 + Math.random() * 3, -d.z * q.way * 5 + (Math.random() - 0.5) * 3, 0.34, 0.07 + Math.random() * 0.06, 2.8, brake ? 0.9 : 1.7, 0.5, { grav: 11, drag: 1 });
  }

  const hop = q => { q.vh = 9.1; q.h = 0.01; q.buf = 0; sfx.jump(); char.kickSquash(4); if (P.form === FORM.PUDDLE) E.setForm(FORM.SOLID, true); };

  function swap(q, side) {
    const d = q.r.dir[clamp(Math.round(q.s / q.r.step), 0, q.r.n)], rx = -d.z * q.way, rz = d.x * q.way, sign = Math.sign(side);
    let best = null, near = 7.5;
    for (const r of W.rails) {
      if (r === q.r) continue;
      for (let i = 0; i <= r.n; i += 2) {
        const p = r.at[i], dx = p.x - P.pos.x, dy = p.y - P.pos.y, dz = p.z - P.pos.z;
        if (Math.abs(dy) > 3.5 || (dx * rx + dz * rz) * sign < 1.2) continue;
        const ahead = Math.abs((dx * d.x + dz * d.z) * q.way - 2.5), m = Math.hypot(dx, dz) + ahead * 0.6;
        if (m < near && Math.abs(r.dir[i].dot(d)) > 0.6) near = m, best = { r, i };
      }
    }
    if (!best) return false;
    q.r.cd = 0; q.r = best.r; q.s = best.i * best.r.step; q.way = best.r.dir[best.i].dot(d) * q.way > 0 ? 1 : -1;
    q.off.copy(P.pos).sub(best.r.at[best.i]); q.off.y -= q.h; q.offT = 0.4; q.vh = Math.max(q.vh, 6.4); q.h = Math.max(q.h, 0.01);
    sfx.dash(); char.kickSquash(3); E.rush(0.4); return true;
  }

  function jump() {
    const q = S.rail; if (!q) return false;
    const d = q.r.dir[clamp(Math.round(q.s / q.r.step), 0, q.r.n)], side = (-d.z * ctl.wx + d.x * ctl.wz) * q.way;
    if (Math.abs(side) > 0.5 && q.offT <= 0 && swap(q, side)) return true;
    if (Math.abs(side) > 0.88) { letGo(true, Math.sign(side) * 0.8); return true; }
    if (q.h <= 0 && q.vh <= 0) hop(q); else q.buf = 0.16;
    return true;
  }

  function frame(t, eye) {
    for (const p of props) {
      const far = p.g.position.distanceToSquared(eye); p.g.visible = far < 8100 && far > 10;
      if (!p.g.visible || !p.veil) continue;
      const on = live(p.h), k = p.veil.material.uniforms.uOn; k.value += ((on ? 1 : soon(p.h) ? 0.25 + 0.2 * Math.sin(t * 40) : 0) - k.value) * 0.35;
      p.veil.visible = k.value > 0.03; const m = on ? 1 : soon(p.h) ? 0.8 : 0.22; p.b.material.color.setRGB(on ? 2.5 : 0.4 * m, on ? 0.35 : 2 * m, on ? 1.5 : 1.3 * m);
    }
    const w = 0.8 + 0.2 * Math.sin(t * 7); if (glow.low) glow.low.color.setRGB(2.6 * w, w, 0.16); if (glow.block) glow.block.color.setRGB(2.6 * (0.55 + 0.45 * Math.sin(t * 9)), 0.22, 0.12);
  }
  return { ride, jump, letGo, frame, live, reset() { for (const r of W.rails) r.cd = 0, r.clean = false; },
    lean() {
      const q = S.rail; if (!q) return 0;
      const i = clamp(Math.floor(q.s / q.r.step), 2, q.r.n - 10), a = q.r.dir[i], b = q.r.dir[i + 8];
      return clamp((a.z * b.x - a.x * b.z) * 1.7 * q.way, -0.55, 0.55);
    } };
}
