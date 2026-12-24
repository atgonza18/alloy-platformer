// The Workbench: the picture. The room, ten living models, Kiln, his camera, and the way into a world.
import { MeshStandardMaterial, AdditiveBlending, Scene, PerspectiveCamera, Group, Mesh, PlaneGeometry, MeshBasicMaterial, Color, CubeCamera, WebGLCubeRenderTarget, HalfFloatType, LinearMipmapLinearFilter, HemisphereLight, PointLight, Vector3 } from '../lib.js';
import { guide } from './cabinet.js';
import { shot, reel } from './sequences.js';
import { shadow } from './craft.js';
import { exhibit, director, beads } from './exhibits.js';
import { optics } from './optics.js';
import { materials, Model, clamp, mix, smooth } from './kit.js';
import { WORLDS, DECKS } from './layout.js';
import { spot } from './trail.js';
import { room as makeRoom } from './room.js';
import { SCENES, LEAD, SHUT, shotAt } from './scenes.js';
import { film } from './film.js';
import * as A from './mini_a.js'; import * as B from './mini_b.js'; import * as C from './mini_c.js'; import * as D from './mini_d.js';
import { resident, lump, casting, spoutRing } from './folk.js';
const { sin, cos, PI, max, min, abs, hypot } = Math, HALF = 0.55, MINI = [A.mini1, A.mini2, A.mini3, B.mini4, B.mini5, B.mini6, C.mini7, C.mini8, D.mini9, D.mini10];
// What his metal mirrors: the window, the lamp, warm wood all round
function studio(renderer) {
  const box = new Scene(); box.background = new Color(0.055, 0.034, 0.024);
  for (const [x, y, z, c, w, h] of [[-7, 3, 1, [2.6, 2.9, 3.6], 5, 7], [-7, 3, -3.6, [2.0, 2.3, 3.0], 1.2, 7], [4, 7, -2, [7.5, 4.6, 1.8], 3.2, 3.2], [0, -6, 0, [0.42, 0.21, 0.10], 16, 16], [8, 2, 3, [1.1, 0.55, 0.22], 3, 7], [0, 3, -9, [0.75, 0.42, 0.26], 12, 5], [2, 5, 8, [0.6, 0.45, 0.5], 9, 2.5], [-3, 8, 5, [1.0, 0.8, 0.9], 7, 1.2]]) { const q = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(...c), side: 2 })); q.position.set(x, y, z); q.lookAt(0, 0, 0); box.add(q); }
  const target = new WebGLCubeRenderTarget(128, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter }); new CubeCamera(0.1, 35, target).update(renderer, box); box.children.forEach(o => { o.geometry.dispose(); o.material.dispose(); }); return target;
}
export async function createView({ rig, renderer, Character, Fx, halo, touch, calm, skin, hall, setLoad }) {
  const env = studio(renderer), mats = materials(null), scene = new Scene(), cam = new PerspectiveCamera(58, 1, 0.1, 260); cam.layers.enable(2); scene.environment = env.texture; scene.environmentIntensity = 0.62; scene.background = new Color(0.035, 0.022, 0.018);
  const rest = () => new Promise(r => setTimeout(r)), once = {}, safe = (k, f) => { try { return f(); } catch (e) { if (!once[k]) { once[k] = 1; console.error('bench ' + k, e.stack || e); } } };
  const R = makeRoom(mats, env.texture); scene.add(R.group); const amb = new HemisphereLight(0xcfd8ff, 0x6a4024, 0.55); scene.add(amb); await rest();
  const hero = new Character(env.texture), body = new Group(), spin = new Group(); hero.furnace = 0.85; hero.calm = calm; hero.setSkin(skin() | 0); spin.add(hero.group); body.add(spin); scene.add(body); hero.group.position.set(0, -HALF, 0); spin.position.y = HALF;
  const fx = new Fx(scene, halo, touch ? 300 : 520), glow = new PointLight(0xffb060, 0, 14, 1.7); scene.add(glow);
  const minis = []; for (const w of WORLDS) { const g = new Group(); g.position.set(w.x, w.y, -w.s); g.rotation.y = w.yaw; scene.add(g); const m = safe('mini' + w.n, () => MINI[w.n - 1](mats)) || { group: new Group(), height: 6, boss: [0, 0.4, 5.6] }; g.add(m.group); const o = hall.info(w.n), M = { w, g, m, near: 0, open: o.open, s: { done: o.done, near: 0, k: 1 } }; if (o.done) { const r = safe('res' + w.n, () => resident(w.n, mats)); if (r) { r.group.position.set(...m.boss); g.add(r.group); M.res = r; } } if (!o.open) { m.group.visible = false; M.lump = lump(mats, w.n); g.add(M.lump.group); } M.ring = safe('ring', () => spoutRing(mats)); if (M.ring) { M.ring.group.position.set(w.mx, w.y+.041, -w.ms); M.ring.group.rotation.y = Math.atan2(w.mx - w.x, -w.ms + w.s) ; scene.add(M.ring.group); } exhibit(M,mats); minis.push(M); setLoad?.(.3+w.n*.04,'Setting out '+w.name); await rest(); }
  // One light-space bake. The character and residents use contact shading.
  R.sun.shadow.mapSize.set(touch?1024:1536,touch?1024:1536);
  R.sun.shadow.autoUpdate=false; R.sun.shadow.needsUpdate=true;
  for(const M of minis)M.g.traverse(o=>{if(o.isMesh)o.castShadow=o.parent===M.m.group&&!o.isInstancedMesh&&o.name!=='glow';});
  body.traverse(o=>{if(o.isMesh)o.castShadow=false;});
  renderer.shadowMap.needsUpdate=true;
  const cast = safe('casting', () => casting(mats)); if (cast) { scene.add(cast.group); cast.hide(); }
  // his shadow on the little cloth
  const dark = new MeshBasicMaterial({ color: new Color(0.05, 0.018, 0.012) }), sh = new Model({ matte: dark, glow: mats.glow }); const arms = [], legs = []; sh.ball(0, 0.95, 0, 0.5, 0, { sy: 0.72 }); sh.ball(0, 0.62, 0, 0.36, 0); for (const i of [-1, 1]) { const a = sh.part(i * 0.42, 0.9, 0); a.ball(i * 0.12, -0.18, 0, 0.17, 0, { sy: 1.5 }); a.ball(i * 0.2, -0.46, 0, 0.2, 0); arms.push(a); const l = sh.part(i * 0.17, 0.42, 0); l.ball(0, -0.16, 0, 0.15, 0, { sy: 1.4 }); l.ball(0, -0.34, 0.03, 0.17, 0, { sy: 0.6 }); legs.push(l); } sh.finish(false); sh.g.visible = false; minis[7].g.add(sh.g);
  // what the films need beside the models
  const beam = new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.05, depthWrite: false, side: 2, blending: AdditiveBlending }), silver = new MeshStandardMaterial({ color: 0xe6eaf6, metalness: 1, roughness: 0.18, flatShading: true, side: 2, envMap: env.texture, envMapIntensity: 1.5 });
  for (const M of minis) { const s = SCENES[M.w.n]; M.x = { parts: {}, model: M.m.group, sh: { g: sh.g, arms: arms.map(o => o.g), legs: legs.map(o => o.g) }, cloth: C.CLOTH, silver }; if (s.build) { const q = new Model({ ...mats, glass: beam, foil: silver }); safe('set' + M.w.n, () => s.build(q, M.x)); M.x.set = q; q.finish(false); q.g.visible = false; M.g.add(q.g); } }
  let fov0 = 58, fovN = 58, flashK = 0, puffT = 0, lit = null; const cam0 = new Vector3(), look0 = new Vector3(), UP = new Vector3(0, 1, 0), world3 = (M, p, out) => out.set(p[0], p[1], p[2]).applyAxisAngle(UP, M.w.yaw).add(M.g.position), local3 = (M, q) => { const o = q.clone().sub(M.g.position).applyAxisAngle(UP, -M.w.yaw); return [o.x, o.y, o.z]; };
  const pose = { t: 0, phase: 0, run: 0, air: 0, airTime: 0, jumping: false, grounded: true, form: 0, vy: 0, roll: 0, charge: 0, hasPack: false, wave: 0, attack: 0, cheer: 0 }, pos = new Vector3(), v = new Vector3(), look = new Vector3(), want = new Vector3(), prior = {}, KEYS = ['x', 'y', 's', 'yaw', 'phase', 'roll', 'size'];
  let portrait = false, aspect = 1, skip = true, mode = '', shake = 0, scale = 800, castK = 0, near0 = 0;
  const count = () => WORLDS.filter(w => hall.info(w.n).done).length, S = { count: count(), near: 0, night: 0 };
  // drops of quicksilver
  const drops=beads(mats,hall.drops), direct=director();
  scene.add(drops.mesh);
  const contact=shadow(scene), captions=reel(touch), spark=guide(scene);
  let frameIndex=0;
  rig.world.decks = DECKS.filter(d => d.kind !== 'drawer'); rig.world.blockers = [...(R.blockers || []), ...WORLDS.map(w => ({ x: w.x, y: w.y + 2.2, z: -w.s, r: 5.2 }))]; rig.world.walls = [{ x: 0, s: 88, w: 140, d: 4, y0: -20, y1: 60 }, { x: -63, s: 30, w: 4, d: 160, y0: -20, y1: 60 }, { x: 63, s: 30, w: 4, d: 160, y0: -20, y1: 60 }];
  function resize(w, h) { portrait = w <= h; cam.aspect = aspect = w / h; cam.fov = fovN = fov0 = portrait ? 72 : 58; cam.updateProjectionMatrix(); scale = renderer.domElement.height * 0.5 / Math.tan(cam.fov * PI / 360); fx.setScale(scale); }
  const remember = p => { for (const k of KEYS) prior[k] = p[k]; };
  function frame(p, dt, a, rig) {
    const snap = skip || mode === 'lost' && p.mode === 'run' || hypot(p.x - prior.x, p.s - prior.s) > 3 || !!p.ride?.cut; if (p.ride) p.ride.cut = false; if (snap) remember(p); mode = p.mode; const ip = k => prior[k] + (p[k] - prior[k]) * a, x = ip('x'), y = ip('y'), s = ip('s'), z = ip('size'), t = p.t, g = p.modeAge, r = p.ride, ease = k => snap ? 1 : -Math.expm1(-dt * k);
    pos.set(x, y, -s); body.position.copy(pos); body.rotation.y = ip('yaw'); const flat = r?.flat || 0; body.scale.setScalar(z * (p.mode === 'lost' ? max(0.001, 1 - smooth(g / 0.34)) : 1) * max(0.001, 1 - flat)); body.visible = flat < 0.99; const film9 = r?.sc ? r.H : null, tt = max(0, g - (1 - a) / 120); if (film9) { const q = 1 - 0.94 * (film9.flat || 0), k = film9.sq ?? 1, wd = (1 + 0.5 * (film9.flat || 0)) * (2 - k) ** 0.6; body.scale.set(body.scale.x * wd, body.scale.y * q * k, body.scale.z * wd); body.position.y -= (film9.sink || 0) * z; body.visible &&= !film9.hide; }
    pose.phase = ip('phase'); pose.roll = ip('roll'); pose.t = t; pose.run += ((p.ground && p.mode !== 'cast' ? clamp(hypot(p.vx, p.vs) / 7 / z) : 0) - pose.run) * ease(13); pose.form = p.flight?.type==='shelf' && p.form===1 ? 0 : p.form; pose.air += (+!p.ground - pose.air) * ease(13); pose.grounded = !!p.ground; pose.vy = p.vy; pose.airTime = p.air; pose.jumping = p.jumping; const joy = p.mode === 'cast' && g > 3.6 ? 1 : film9?.cheer || 0; pose.cheer = joy; pose.wave = joy; pose.attack = p.spinT > 0 ? sin(PI * (1 - p.spinT / 0.34)) : 0; spin.rotation.y = p.spinT > 0 ? (1 - p.spinT / 0.34) * PI * 4 : film9?.spin || 0; if (film9 && r.sc.hot) hero.heat = max(hero.heat, r.sc.hot(tt));
    { const u = hero.uniforms; u.uReact.value.w += (0 - u.uReact.value.w) * ease(16); u.uCoat.value.x = 0; u.uSunDir.value.set(-0.6, 0.7, 0.35); } hero.update(dt, pose); body.updateMatrixWorld(true);
    R.drawer.frame(p); R.metal.track(p); contact.place(p,x,y,s);
    S.count = p.count; near0 += ((p.mouth ? 1 : 0) - near0) * ease(4); S.near = near0; const dim9 = film9 && r.sc.dim ? r.sc.dim(tt) : 1; S.night = max(1 - dim9, film9 && r.sc.night ? r.sc.night(tt) : 0); safe('room', () => R.frame(t, dt, S)); if (dim9 < 1 || lit) { const L = [R.sun, ...R.lights]; if (!lit) lit = L.map(o => o.intensity); if (dim9 < 1) for (const o of new Set(L)) o.intensity *= dim9; else lit = null; amb.intensity = 0.55 * dim9; scene.environmentIntensity = 0.62 * (0.25 + 0.75 * dim9); } (R.rungs || []).forEach((q, i) => { q.visible = p.count > i; });
    // --- The worlds
    for (const M of minis) { const w = M.w, on = p.mouth === w || r?.w === w ? 1 : 0; M.near += ((r && r.stage > 0 ? 0 : on) - M.near) * ease(r ? 14 : 5); if (M.ring) M.ring.group.visible = !r; M.s.near = M.near; const casting9 = p.mode === 'cast' && p.castN === w.n, wait = p.queue.includes(w.n); let k = 1; if (casting9) k = smooth((g / 5 - 0.35) / 0.5); if (wait) k = 0; if (M.open) { M.m.group.visible = k > 0.01; M.m.group.scale.setScalar(max(0.001, 0.25 + 0.75 * k)); M.m.group.position.y = (k - 1) * 3; } if (casting9 || wait) { M.lump ||= (() => { const l = lump(mats, w.n); M.g.add(l.group); return l; })(); M.lump.group.visible = k < 0.2; if (casting9) M.lump.group.scale.y = max(0.05, 1 - smooth((g / 5 - 0.12) / 0.25)); } else if (M.lump && M.open) M.lump.group.visible = false;
      if (M.res) M.res.group.visible = !(r?.w===w && r.stage>0 && ![2,8,9,10].includes(w.n));
      if (M.lump?.group.visible) M.lump.frame?.(t,dt,M.s);
    }
    if (cast) { if (p.mode === 'cast') { const w = WORLDS[p.castN - 1]; safe('cast', () => cast.play(clamp(g / 5), w.x, w.y, -w.s)); } else cast.hide(); }
    // --- His shadow in the theatre
    sh.g.visible = r?.kind === 'shadow' && r.stage > 0; if (sh.g.visible) { const c = C.CLOTH, q = r.run || 0, k = r.shade || 0, big = mix(0.2, (c.y1 - c.y0) * 0.36, k); sh.g.position.set(c.x + mix(-0.4, 0.2, k) - q * 1.5, c.y0 + 0.05 + abs(sin(q * 11)) * 0.18 * +(q > 0), c.z + 0.05); sh.g.scale.set(big, big, 0.02); const u = q > 0 ? sin(q * 14) : 0.25 * sin(t * 3); arms.forEach((o, i) => { o.g.rotation.z = (i ? -1 : 1) * (0.2 + 0.7 * u * (i ? 1 : -1)); }); legs.forEach((o, i) => { o.g.rotation.z = (i ? 1 : -1) * 0.7 * (q > 0 ? u : 0); }); }
    glow.position.set(x, y + 1.4 * z, -s + 0.8 * z); glow.intensity = r ? 1.6 + 5 * z : p.flowing ? 5 : 2.2; glow.color.setRGB(...(film9 && r.sc.lamp || [1, 0.44, 0.12]));
    // --- Camera: his size is its size, so a model grows into a world round him
    if (snap) rig.snap(); v.set(x, y + HALF * z, -s); rig.place(p, v, dt, want, look, { side: 1, forward: view.push || 0, boss: null, room: null, aspect });
    let roll9 = 0, fov9 = fov0; if (film9) { // the film has its own camera: a cut at every new line
      const M = minis[r.n - 1]; if (!r.seen) { r.seen = true; cam0.copy(cam.position); look0.copy(look); } const h9 = local3(M, v), q = shotAt(r.n, tt, [h9[0], h9[1] - HALF * z, h9[2]], M.m.height || 9), k = tt < LEAD ? smooth(tt / 0.5) : 1; world3(M, q.p, want); world3(M, q.l, look); if (k < 1) { want.lerpVectors(cam0, want, k); look.lerpVectors(look0, look, k); } roll9 = calm ? 0 : q.roll || 0; fov9 = mix(fov0, q.f || 56, k) * (portrait && k === 1 ? 1.3 : 1); if (q.shake) shake = max(shake, q.shake / max(0.3, z) * 0.35);
      if (tt > LEAD && !film9.hide && r.sc.trail && (puffT -= dt) < 0) { puffT = 1 / 45; const c = r.sc.trail; fx.burst(x + (Math.random() - 0.5) * 0.2 * z, y + (0.3 + 0.5 * Math.random()) * z, -s + (Math.random() - 0.5) * 0.2 * z, 1, 0.12, 0.7, 0.07, c[0], c[1], c[2], { grav: -0.1, drag: 1 }); }
    }
    if (p.mode === 'cast') { const w = WORLDS[p.castN - 1], k = smooth(g / 1.1) * (1 - smooth((g - 4.7) / 0.7)), dx = w.mx - w.x, dz = w.s - w.ms, l = hypot(dx, dz), A9 = Math.atan2(dx, dz) + 0.5 - 0.16 * g; v.set(w.x + sin(A9) * 17, w.y + 8.5, -w.s + cos(A9) * 17); want.lerp(v, k); v.set(w.x, w.y + 3, -w.s); look.lerp(v, k); void l; }
    if(p.mode==='tour'||p.mode==='memory')fov9=shot(p,g,want,look,fov0,aspect);
    captions.frame(p);
    shake = max(0, shake - dt * 2.4); const q = calm ? 0 : shake * shake * 0.22 * z; cam.position.set(want.x + q * sin(t * 71), want.y + q * sin(t * 93 + 1), want.z); cam.up.set(0, 1, 0); cam.lookAt(look); if (roll9) cam.rotateZ(roll9); if (abs(fov9 - cam.fov) > 0.01) { cam.fov = fov9; cam.updateProjectionMatrix(); fx.setScale(renderer.domElement.height * 0.5 / Math.tan(cam.fov * PI / 360)); } const n9 = film9 ? 0.06 : 0.1 * clamp(z * 1.4, 0.12, 1); if (abs(cam.near - n9) > 0.002) { cam.near = n9; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); fx.update(dt); skip = false; flashK = max(0, flashK - dt * 3.2);
    direct.begin(cam);
    const baking=renderer.shadowMap.enabled && renderer.shadowMap.needsUpdate && R.sun.shadow.needsUpdate;
    R.trim(direct.clip,baking);
    frameIndex++;
    for (const M of minis) {
      const w=M.w;
      const elapsed=direct.select(M,cam,p,dt,frameIndex,scene.userData.workTier??0,baking);
      if(elapsed){
        if(M.m.group.visible)safe('mf'+w.n,()=>M.m.frame?.(r?.w===w && r.sc?r.clk:w.n===9?p.trainT||t:t,elapsed,M.s));
        if(M.res?.group.visible && (M.near>.01 || !M.far.visible || (frameIndex+w.n)%4===0))
          safe('rf'+w.n,()=>M.res.frame?.(t,elapsed,M.s));
      }
      if(M.ring?.group.visible)safe('sf',()=>M.ring.frame?.(t,dt,M.near));
    }
    drops.frame(p,cam.position);
    spark.frame(p,dt,cam);
    // --- The film's own parts, after everything else has moved
    for (const M of minis) if (M.x.set) M.x.set.g.visible = !!film9 && r.w === M.w && tt >= LEAD; if (film9 && tt >= LEAD) { const M = minis[r.n - 1]; M.x.t = tt; M.x.r = r; M.x.h = film9; safe('stage' + r.n, () => r.sc.stage?.(M.x)); }
    if (film9) { film.white(calm ? 0 : flashK); if (r.out !== null && !r.sent) { v.set(x, y + 0.5 * z, -s).project(cam); const e = renderer.domElement, W9 = e.clientWidth || innerWidth, H9 = e.clientHeight || innerHeight, ok = v.z < 1; film.shut(r.sc, ok ? clamp((v.x + 1) / 2, 0.12, 0.88) * W9 : W9 / 2, ok ? clamp((1 - v.y) / 2, 0.16, 0.84) * H9 : H9 / 2, clamp((tt - r.out) / SHUT)); } }
  }
  const RGB = [[4, 1.2, 2.4], [1, 2.6, 4], [4, 2.8, 0.8], [1.2, 3.8, 1.6], [2.8, 1.4, 4]], blow = { splash: [34, 3.2, 0.7, 0.09, 1.8, 2.4, 2.8, 6], hammer: [70, 5.5, 0.9, 0.09, 5, 2.4, 0.6, 7], steam: [16, 1.1, 1.3, 0.34, 0.5, 0.45, 0.45, -1], launch: [26, 2.4, 0.7, 0.09, 3, 2.6, 1.8, 1], gong: [30, 3.4, 0.8, 0.09, 4, 3, 1, 2], crane: [34, 2.6, 0.8, 0.08, 3, 3, 3.4, 1.5], squash: [14, 2.2, 0.4, 0.08, 2.4, 1.8, 1, 4], grab: [14, 1.8, 0.6, 0.08, 2, 1.8, 3, 1], clang: [22, 2.6, 0.5, 0.07, 4, 2.8, 1.2, 6], bong: [34, 3, 0.9, 0.09, 4, 2.6, 1.4, 1], stars: [26, 2, 1.2, 0.08, 2, 3, 4, 0], petals: [40, 2.6, 1.6, 0.11, 3, 1.3, 2, 0.6], plop: [10, 1.6, 0.4, 0.07, 1.6, 1.7, 2.2, 6], wheel: [20, 2.2, 0.7, 0.08, 4, 2.8, 1, 1], tunnel: [30, 2.4, 0.9, 0.1, 2.2, 2.4, 3, 1] };
  function effect(name, p, d) {
    if (name === 'cue') { const q = blow[d]; if (q) fx.burst(p.x, p.y + 0.3 * p.size, -p.s, q[0], q[1], q[2], q[3], q[4], q[5], q[6], { grav: q[7], drag: 1.6 }); if (d === 'hammer') { shake = 3.4; flashK = 0.75; } if (d === 'gong') { shake = 2; flashK = 0.35; } if (d === 'crane') flashK = 0.55; if (d === 'bong') shake = 1.4; if (d === 'launch') { shake = 0.8; hero.kickSquash(4); } if (['clang', 'plop', 'splash'].includes(d)) hero.kickSquash(-4); return; }
    if (name === 'work') { const M = minis[p.ride.n - 1], c = RGB[d[4]]; world3(M, [d[1], d[2], d[3]], v); fx.burst(v.x, v.y, v.z, 70, 4.2, 1.5, 0.15, c[0], c[1], c[2], { grav: 1.4, drag: 1.5 }); fx.burst(v.x, v.y, v.z, 20, 1.8, 1.0, 0.16, 4, 3.6, 3, { grav: 1, drag: 1.5 }); return; }
    if (name === 'shape') { hero.morph(); return; } if (name === 'ride') { flashK = 0; puffT = 0; }
    if (name === 'land') hero.kickSquash(-5 * d); if (['jump', 'bounce', 'float'].includes(name)) hero.kickSquash(3); if (name === 'morph') hero.morph(); if (name === 'spin' || name === 'drop') hero.burst(0.5); if (name === 'return' || name === 'reset') skip = true; if (name === 'sealed') { shake = 0.5; hero.kickSquash(5); } if (name === 'bounce') shake = 0.4; if (name === 'cast') shake = 0.4; if (name === 'landed' || name === 'caught') { hero.kickSquash(-6); hero.burst(0.8); }
    if (name === 'drop') fx.burst(d.x, d.y, -d.s, 10, 3, 0.4, 0.12, 1.2, 1.3, 1.6, { grav: 7, drag: 1.5 }); if (name === 'sink') fx.burst(p.x, p.y + 0.2, -p.s, 22, 4.5, 0.6, 0.16, 1.5, 1.6, 2.0, { grav: 9, drag: 1.4 });
  }
  // The Maker's Lens looks at one model with the same lens and light as the game
  const glass=optics(renderer,scene,minis,[body,drops.mesh,contact.mesh,spark.halo,spark.beads,...R.background],touch);
  const lensDraw=(...args)=>glass.draw(...args);
  const dispose = () => { captions.dispose();glass.dispose(); mats.metal.userData.patina.dispose(); const seen = new Set(); scene.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) if (!seen.has(m)) { seen.add(m); for (const k of ['map', 'roughnessMap', 'normalMap', 'emissiveMap', 'bumpMap']) m[k]?.dispose?.(); m.userData.veil?.dispose(); m.userData.ink?.dispose(); m.dispose(); } o.shadow?.dispose?.(); o.dispose?.(); }); env.dispose(); };
  const view = { push: 0, afterDraw(lux){ R.metal.capture(cam,lux.half); } }; return Object.assign(view, { scene, cam, hero, fx, resize, frame, remember, effect, dispose, minis, lensDraw, glass, deep: () => 1, warm: () => renderer.compileAsync(scene, cam) });
}
