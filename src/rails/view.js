// The picture: camera, Kiln in the round, his echo, the company, Tolliver, the ride through the great tunnel.
import { Scene, PerspectiveCamera, Group, Mesh, PlaneGeometry, MeshBasicMaterial, Color, CubeCamera, WebGLCubeRenderTarget, HalfFloatType, LinearMipmapLinearFilter, HemisphereLight, DirectionalLight, PointLight, Vector3 } from '../lib.js';
import * as PAINT from './paint.js';
import { growWorld } from './world.js';
import { growCars } from './cars.js';
import { makeRelics, GT } from './relics.js';
import { creatures } from './creatures.js';
import * as CAST from './tolliver.js';
import { has, passerAt } from './trail.js';
import { FIGHT } from './foes.js';
import { steer } from './bend.js';
import * as MAP from './layout.js';
const { altar, court, decks, walls } = MAP;
const { sin, cos, PI, max, min, abs, hypot, atan2 } = Math, HALF = 0.655, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, smooth = t => (t = clamp(t), t * t * (3 - 2 * t)), mix = (a, b, t) => a + (b - a) * t, wrap = a => atan2(sin(a), cos(a));

// A winter morning for his metal to mirror: cobalt above, white peaks round the horizon, snow below, one hard sun, cherry on one side and pine on the other.
function studio(renderer) {
  const box = new Scene(); box.background = new Color(0.16, 0.30, 0.66);
  const put = (x, y, z, c, w, h) => { const q = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(...c), side: 2 })); q.position.set(x, y, z); q.lookAt(0, 0, 0); box.add(q); };
  put(0, 8, 0, [0.10, 0.22, 0.62], 22, 22); put(0, -5, 0, [0.62, 0.70, 0.90], 24, 24); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; put(sin(a) * 9, 0.9, cos(a) * 9, i % 2 ? [0.95, 1.05, 1.25] : [0.70, 0.86, 1.20], 5.2, 1.5 + (i % 3) * 0.7); put(sin(a) * 9.5, 3.4, cos(a) * 9.5, [0.34, 0.56, 1.0], 5.4, 3); }
  put(4.6, 6.2, 2.4, [15, 12.5, 9.0], 2.1, 2.1); put(4.6, 5.2, 4.4, [3.2, 2.8, 2.2], 4.5, 2.6); put(-6, 4.6, -2.5, [1.5, 2.0, 2.9], 5, 3); put(7, -0.6, -3, [0.60, 0.05, 0.05], 8, 1.8); put(-7, -0.6, 2, [0.05, 0.26, 0.13], 8, 1.8); put(0, 0.2, 7.6, [1.5, 0.80, 0.30], 3.4, 1.4); put(1.5, 0.1, -7.6, [1.3, 0.70, 0.26], 2.6, 1.0);
  const target = new WebGLCubeRenderTarget(128, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter }); new CubeCamera(0.1, 35, target).update(renderer, box); box.children.forEach(o => { o.geometry.dispose(); o.material.dispose(); }); return target;
}

export async function createView({ rig, parts, renderer, Character, Fx, halo, touch, calm, skin, cam: camState }) {
  const env = studio(renderer), paint = await PAINT.loadPaint(renderer, env.texture), scene = new Scene(), cam = new PerspectiveCamera(58, 1, 0.12, 2600), SUNWARD = PAINT.SUN; paint.touch = touch; paint.renderer = renderer; paint.calm = calm; cam.layers.enable(2);
  scene.environment = env.texture; scene.environmentIntensity = 0.8; const world = growWorld(scene, paint, parts, { touch, renderer, calm }), cars = growCars(scene, paint, parts, { touch, renderer, world, calm }) || {}; let sun = world.sun?.isLight ? world.sun : scene.userData.sun, amb = null; scene.traverse(o => { if (o.isHemisphereLight) amb = o; if (!sun && o.isDirectionalLight) sun = o; }); if (!sun) { sun = new DirectionalLight(0xfff0d8, 2.6); sun.position.copy(SUNWARD).multiplyScalar(40); scene.add(sun, sun.target); } if (!amb) { amb = new HemisphereLight(0xbcd8ff, 0xdce6ff, 0.8); scene.add(amb); }
  const hero = new Character(env.texture), body = new Group(), spin = new Group(); hero.furnace = 0.7; hero.calm = calm; hero.setSkin(skin() | 0); hero.uniforms.uReact.value.w = 0; hero.group.position.set(0, -HALF, 0); hero.group.traverse(o => { if (o.isMesh) o.castShadow = true; }); spin.add(hero.group); body.add(spin); scene.add(body); const fill = new PointLight(0xffc080, 0, 11, 1.6); scene.add(fill);
  const fx = new Fx(scene, halo, touch ? 360 : 600), make = creatures(paint, { touch }), stage = { make, face: PI, calm, Character, env: env.texture, hero, calf: CAST.calf ? i => CAST.calf(paint, i) : null }, n0 = scene.children.length, gear = makeRelics(scene, paint, fx, touch, stage); stage.own = scene.children.slice(n0); let foes = null, tol = null; try { tol = CAST.tolliver?.(paint, { touch }); if (tol) scene.add(tol.group); } catch (e) { console.warn('tolliver', e); }
  // The passengers: round birds in knitted hats, all in one draw
  const riders = MAP.riders || [], NB = min(riders.length, touch ? 14 : 30); let birds = null, joyT = 0; try { birds = NB && CAST.flock ? CAST.flock(paint, NB) : null; if (birds) scene.add(birds.mesh || birds.group); } catch (e) { console.warn('flock', e); birds = null; }
  // He himself, 1:22 and very proud, on the toy railway. Same mesh, same movement.
  const tiny = MAP.mini ? new Mesh(hero.mesh.geometry, hero.mesh.material) : null; if (tiny) { tiny.frustumCulled = false; tiny.visible = false; tiny.matrixAutoUpdate = false; tiny.matrixWorldAutoUpdate = false; scene.add(tiny); }
  const pose = { t: 0, phase: 0, run: 0, air: 0, airTime: 0, jumping: false, grounded: true, form: 0, vy: 0, roll: 0, charge: 0, hasPack: false, wave: 0, attack: 0, cheer: 0, mag: 0, slam: 0, boost: 0, mass: 0, hang: 0 }, pos = new Vector3(), eye = new Vector3(), look = new Vector3(), want = new Vector3(), prior = {}, v = new Vector3(), w = new Vector3(), keeper = new Vector3(), n3 = new Vector3(), bossW = new Vector3(), bossL = new Vector3();
  let scale = 800, portrait = false, aspect = 1, skip = true, mode = '', shake = 0, heroK = 0, punch = 0, far = 0, solidKey = '', px = null, swapT = 9, bossK = 0, lens = 0, wide = 0, sky = 0, kick = 0;
  // --- What the camera must not go through: only what stands there now
  const F = FIGHT || { front: court.s + court.r + 2, long: 36 }, turned = walls.map(q => { if (!q.yaw) return q; const c = abs(cos(q.yaw)), s = abs(sin(q.yaw)); return { ...q, o: q, w: q.w * c + q.d * s, d: q.w * s + q.d * c }; });
  if (rig) { rig.world.piles = parts.piles || []; rig.world.gates = parts.gates || []; rig.world.arches = world.arches || parts.arches || []; rig.world.decks = decks; rig.world.walls = turned; }
  function solids(p) { if (!rig) return; const key = (p.drain > 0) + '|' + p.pulled?.size + '|' + p.lights?.size + '|' + p.act + '|' + (p.pops || []).map(q => q > 0.5 ? 1 : 0).join(''); if (key === solidKey) return; solidKey = key; const on = q => { try { return has(p, q.o || q); } catch { return true; } }; rig.world.decks = decks.filter(d => on(d) && !d.mv && d.kind !== 'rail' && d.kind !== 'glass'); rig.world.walls = turned.filter(q => on(q)); rig.world.blockers = [...(world.blockers || []), ...(cars.blockers || [])]; }
  // How far one can go from a towards b before something solid is in the way (0..1)
  function reach(a, b) { let r = 1; const D = [b.x - a.x, b.y - a.y, b.z - a.z], O = [a.x, a.y, a.z], hit = (x0, x1, y0, y1, z0, z1) => { const lo = [x0 - 0.3, y0 - 0.3, z0 - 0.3], hi = [x1 + 0.3, y1 + 0.3, z1 + 0.3]; let t0 = 0, t1 = r; for (let i = 0; i < 3; i++) { if (abs(D[i]) < 1e-6) { if (O[i] < lo[i] || O[i] > hi[i]) return; continue; } const u = (lo[i] - O[i]) / D[i], q = (hi[i] - O[i]) / D[i]; t0 = max(t0, min(u, q)); t1 = min(t1, max(u, q)); if (t0 > t1) return; } if (t0 > 0.0001) r = min(r, t0); }, W = rig?.world; if (!W) return 1; const far = hypot(...D) + 1; for (const d of W.decks) { const hx = d.w ? d.w / 2 : d.r * 0.9, hs = d.d ? d.d / 2 : d.r * 0.9; if (abs(d.x - a.x) > far + hx || abs(-d.s - a.z) > far + hs || abs(d.y - a.y) > far + 1) continue; hit(d.x - hx, d.x + hx, d.y - min(d.h || 1, 1), d.y, -d.s - hs, -d.s + hs); } for (const q of W.walls) if (abs(q.x - a.x) < far + q.w && abs(-q.s - a.z) < far + q.d) hit(q.x - q.w / 2, q.x + q.w / 2, q.y0, q.y1, -q.s - q.d / 2, -q.s + q.d / 2); for (const b of W.blockers) if (b.x0 !== undefined) hit(b.x0, b.x1, b.y0, b.y1, b.z0, b.z1); return r; }
  function resize(W, H) { portrait = W <= H; cam.aspect = aspect = W / H; cam.fov = portrait ? 72 : 58; cam.updateProjectionMatrix(); scale = renderer.domElement.height * 0.5 / Math.tan(cam.fov * PI / 360); fx.setScale(scale); world.resize?.(W, H, aspect); }
  const KEYS = ['x', 'y', 's', 'yaw', 'phase', 'roll'], remember = p => { for (const k of KEYS) prior[k] = p[k]; };
  // The ride through the mountain: [seconds, x, y, s (lens), x, y, s (what it looks at), roll, lens angle]
  const RIDE = [[0, -15.5, 4.2, 150, 2, 0.5, 206, 0.05, 58], [1.4, -11, 2.8, 174, 0, 1.6, 250, 0.03, 64], [2.9, -2.2, 1.9, 208, 0, 2.6, 330, -0.06, 72], [4.1, 0.5, 1.5, 244, 0.5, 2.2, 400, 0.05, 82], [5.0, 0.4, 1.8, 280, 0, 2.2, 430, 0.10, 82], [5.6, 2.4, 2.7, 304, -1, 1, 380, -0.12, 74], [6.3, 17, 6.4, 326, 0, 1.2, 360, -0.08, 62], [7.0, 11.5, 4.6, 337, 0, 3.6, 364, -0.03, 57], [7.75, 6.4, 2.8, 339, 0, 4.4, 364, 0, 56], [9.5, 4.4, 2.3, 338, 0, 4.8, 364, 0, 54]];
  function ride(t) { let i = 0; while (i < RIDE.length - 2 && t > RIDE[i + 1][0]) i++; const P = j => RIDE[clamp(j, 0, RIDE.length - 1)], a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), h = c[0] - b[0], u = clamp((t - b[0]) / h), u2 = u * u, u3 = u2 * u; return b.map((_, k) => { const m0 = (c[k] - a[k]) / max(0.01, c[0] - a[0]) * h, m1 = (d[k] - b[k]) / max(0.01, d[0] - b[0]) * h; return (2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * c[k] + (u3 - u2) * m1; }); }
  // --- The fight as a play in pictures. Fills bossW, bossL; returns how much of it is wanted (0: the ordinary camera)
  function fightCam(p, T, x, y, s, dt) {
    const st = T.state, f = F.front, cy = court.y, back = portrait ? 13 : 10.4, onHim = s > f - 1 || y > cy + 4.2; let k = 1; const set = (a, b, c, d, e, g) => { bossW.set(a, b, -c); bossL.set(d, e, -g); };
    if (st === 'edge') { const u = smooth((T.t || 0) / 3); set(mix(17, 13, u), cy + mix(0.5, 3.6, u), f + mix(47, 44, u), 0, cy + 0.6, f + mix(36, 33, u)); return 1; }
    if (st === 'see') { set(portrait ? 13 : 10.5, cy + 10, f - (portrait ? 14 : 7), mix(0, x, 0.25), cy + 6.2, f + 9); return 1; } if (st === 'faint' && T.t<1.17) { set(portrait ? 6 : 7.5, cy + 6.6, f - (portrait ? 21 : 12), 0, cy + (portrait ? 5.4 : 4.6), f + 3); return 1; }
    if (st === 'fly') { set(9, max(cy + 12, y + 3), s - 13, x, y, s + 3); return 0.9; }
    // Hold both ends of an Echo swap in shot. Reframing from each new
    // position makes the correct button feel like a camera teleport.
    const slim=clamp((1.15-aspect)/.65);
    if ((p.act===3 || T.act===3 || ['wheels','reverse','slide','hug','faint'].includes(st)) && s>f+21) {
      const hug=st==='hug'||st==='faint', slide=st==='slide', target=hug?28.7:31.55;
      set(x*.13 + (hug?-2.5:.2), cy+(hug?11.3:14.55)+slim*4+(slide?2:0),
        f+target-10.7-slim*7, x*.09, cy+6.25, f+target+(hug?1.5:2.05));return 1;
    }
    if (p.act===2 && s>f+5) {
      const a=smooth((s-f-5)/11),ahead=mix(s+3.3,f+21.7,a);
      set(x*.32,cy+12.7+slim*4.4+a*2.8,min(s,f+20)-10-slim*8,x*.16,cy+7.5,ahead);
      return smooth((s-f-5)/4);
    }
    if (onHim) return 0;
    const relay=T.relay, two=relay?.stage==='parry'||p.echo?.state==='wait';
    const dolly=two?(portrait?6.55:3.95):1.4;
    set(x*(portrait?(two?.35:.74):two?.12:.31), cy+(portrait?7.8:6.5)+max(0,y-cy)*.32,
      s-back-dolly-slim*3, x*(portrait?(two?.30:.64):two?.08:.19), cy+(portrait?3.0:2.9)+max(0,y-cy)*.3,
      mix(s,f+2,.49));return k;
  }

  function frame(p, dt, a, rig) {
    if (!foes) foes = p.foes.map(f => { const c = make[f.kind]?.(f); if (c) scene.add(c.group); return c; }); if (!px || Object.getPrototypeOf(px) !== p) px = Object.create(p); solids(p); swapT += dt;
    const jump = hypot(p.x - prior.x, p.s - prior.s, p.y - prior.y), snap = skip || swapT > 0.3 && jump > 2.4 || mode === 'lost' && p.mode === 'run'; if (snap) remember(p); mode = p.mode;
    const ip = k => abs(p[k] - prior[k]) > (k === 'phase' || k === 'roll' ? 1e9 : 2) ? p[k] : prior[k] + (p[k] - prior[k]) * a, x = ip('x'), y = ip('y'), s = ip('s'), t = p.t, gift = p.mode === 'gift', g = p.modeAge, dr = p.drain || 0, ease = k => snap ? 1 : -Math.expm1(-dt * k), T = p.tolliver, bossy = !!p.boss && !p.won, W0 = p.riding; pos.set(x, y, -s); paint.u.uTime.value = t; if (paint.u.uDrain) paint.u.uDrain.value = dr; if (paint.u.uLine) paint.u.uLine.value = p.line || 0;
    // --- How he holds himself: floats up in the scene and comes down on both fists; pumps, cranks, swims
    const rise = gift ? smooth((y - altar.y - 0.1) / 0.5) * (1 - smooth((g - 4.72) / 0.08)) : 0, down = gift ? smooth((g - GT.bang) / 0.1) * (1 - smooth((g - 5.8) / 0.7)) : 0, awake = p.won ? smooth((g - 1.2) / 1.8) : 0, inside = W0 && ['trunk', 'chew'].includes(W0.kind) || !!p.snow || p.mode === 'pour' || !!p.tube, work = p.crank || p.pump || p.turning || 0, swim = p.swim ? 1 : 0;
    body.position.set(x, y + HALF, -s); body.rotation.y = stage.bodyYaw = ip('yaw'); body.scale.setScalar(p.mode === 'lost' ? max(0.001, 1 - smooth(g / 0.34)) : p.mode === 'pour' ? max(0.001, 1 - smooth(g / 0.3)) : 1); stage.hidden = inside;
    const grounded = !!p.ground || !!swim; pose.phase = ip('phase'); pose.roll = ip('roll'); pose.t = t; pose.run += ((grounded && !p.won && !gift && !p.crank ? clamp(hypot(p.vx, p.vs) / 7) : 0) - pose.run) * ease(13); pose.form = p.form; pose.air += ((gift ? rise : +!grounded) - pose.air) * ease(13); pose.grounded = gift ? rise < 0.5 : grounded; pose.vy = gift ? 0 : p.vy; pose.airTime = gift ? max(0, g - 1) : p.air; pose.jumping = !!p.jumping; pose.wave = awake; pose.boost = p.form === 4 ? 0.35 : 0;
    const up_ = gift ? smooth((g - 0.9) / 0.5) * (1 - smooth((g - 2.4) / 0.4)) : 0; pose.cheer = gift ? 0.9 * smooth((g - 3.45) / 0.15) * (1 - smooth((g - 4.3) / 0.2)) : awake; pose.mag = gift ? 0.7 * smooth((g - 2.9) / 0.3) * (1 - smooth((g - 3.6) / 0.2)) : work ? 0.9 : 0; pose.attack = p.spinT > 0 ? sin(PI * (1 - p.spinT / 0.34)) : work ? 0.35 + 0.3 * sin(t * 9) : 0.75 * down; pose.charge = gift ? 0.6 * smooth((g - 4.3) / 0.2) * (1 - down) : 0;
    spin.rotation.set(gift ? -0.16 * up_ + 0.5 * smooth((g - 4.3) / 0.2) * (1 - smooth((g - 4.8) / 0.2)) + 0.30 * down : 0, p.spinT > 0 ? (1 - p.spinT / 0.34) * PI * 4 : 0, 0); spin.position.y = -0.16 * down;
    { const u = hero.uniforms; u.uReact.value.w += (0 - u.uReact.value.w) * ease(16); u.uCoat.value.x = 0; u.uSunDir.value.copy(SUNWARD); } hero.update(dt, pose); body.updateMatrixWorld(true);
    // At the end the trunk sets him down on the big cherry cap; there he stands and waves
    if (p.won && tol?.hat && T) { const k = smooth((g - 4.3) / 1.1); if (k > 0) { v.copy(tol.hat); v.y -= 0.86; v.z += 1.45; v.x += 0.2; const lift9 = 2.2 * sin(PI * k); pos.set(mix(x, v.x, k), mix(y, v.y, k) + lift9, mix(-s, v.z, k)); body.position.set(pos.x, pos.y + HALF, pos.z); body.rotation.y = stage.bodyYaw = wrap(body.rotation.y) * (1 - k); pose.air = 1 - smooth(k * 4 - 3); body.updateMatrixWorld(true); } }
    // --- The world holds its breath in the scene
    const dark = gift ? smooth((g - 0.5) / 0.9) * (1 - smooth((g - 4.72) / 0.35)) : 0; if (paint.u.uHush) paint.u.uHush.value = 0.62 * dark; if (paint.u.uDawn) paint.u.uDawn.value = awake; stage.hush = dark;
    const kh = gift ? 0.5 * smooth((g - 0.9) / 0.8) + 2.4 * max(0, 1 - abs(g - GT.born) * 2.2) + 1.0 * down : !p.owned && altar && hypot(p.x - altar.x, p.s - altar.s) < 14 ? 0.5 : p.echo ? 0.35 : 0; heroK += (kh - heroK) * ease(12); if (paint.u.uHero) { const e = p.echo, own = gift || !e; paint.u.uHero.value.set(own ? gear.home.x : e.x, own ? gear.home.y : e.y + 0.7, own ? gear.home.z : -e.s); paint.u.uHeroK.value = heroK; paint.u.uHeroC.value.setRGB(0.22, 1.35, 1.7); }
    const inRoom = !!p.room && !p.room.open && y < (p.room.y1 ?? -0.6) + 0.2, k0 = inRoom ? 1 : 0; view.shut += (k0 - view.shut) * ease(4); fill.color.setRGB(1, mix(0.75, 0.9, 1 - view.shut), mix(0.45, 1, 1 - view.shut)); fill.position.set(x + sin(stage.face) * 1.6, y + 1.8, -s + cos(stage.face) * 1.6); fill.intensity = 1.2 + 2.2 * view.shut + (T && dr > 0 && dr < 1 ? 1.5 : 0);

    // --- Camera in play. On the roofs it lies lower and further back: the train ahead, the curve and the sky belong into the picture
    if (snap) rig.snap(); v.set(x, y + HALF, -s); px.ground = p.ground; px.vx = p.vx; px.vs = p.vs; px.coil = null; px.form = p.form; const free = (camState?.manualT ?? 0) <= 0, moving = hypot(p.vx, p.vs) > 1.5, out = inRoom ? 0 : 1; wide += ((out && !bossy && p.form !== 1 ? p.onSnow || p.form === 3 ? 0.25 : 1 : 0) - wide) * ease(2.2);
    if (camState && free && moving && !gift && !p.won && p.mode === 'run') camState.pitch += ((inRoom ? 0.30 : p.onSnow ? 0.30 : portrait ? 0.27 : 0.215) - camState.pitch) * ease(2.4);
    const onHim = bossy && T && s > F.front - 1; if (onHim && free && camState) { camState.yaw += wrap(-camState.yaw) * ease(1.6); camState.pitch += (0.36 - camState.pitch) * ease(2); }
    rig.place(px, v, dt, want, look, { side: 1, forward: view.push || 0, boss: null, lift: 1, room: inRoom ? p.room : null, closed: inRoom, aspect });
    if (wide > 0.01) { n3.subVectors(want, look); const len = n3.length(); if (len > 3) { w.copy(want).addScaledVector(n3, (portrait ? 0.30 : 0.22) * wide); w.y += 0.15 * wide; const f = reach(look, w); if (f >= 1) want.copy(w); else if (f * w.distanceTo(look) > len) want.copy(look).addScaledVector(n3.subVectors(w, look), max(0, f - 0.02)); } sky += ((moving || !free ? 0.75 : 0.95) - sky) * ease(1.5); look.y += sky * wide * clamp(len / 7); }
    // Hurdles sit immediately behind the landing. Rise over the luggage,
    // instead of letting the collision boom run into the back of Kiln.
    if(!bossy && !inRoom && !gift && !p.won && free && !p.tube && !p.watching && p.mode==='run' && y>-.65 && y<8){
      const len=want.distanceTo(v), amt=1-smooth((len-3.4)/3.35);
      if(amt>.001){
        const a=rig.yaw();
        w.set(x+sin(a)*6.35,y+4.9,-s+cos(a)*6.35);
        if(cos(a)>.73 && x<-2.8 && s>52 && s<67){
          // The crate wall is optional. Keep the lens on Kiln's side
          // even when he jumped over it without smashing the parcels.
          w.z=min(w.z,-52.65);w.y=y+5.9;
        }
        want.lerp(w,amt);look.lerp(w.set(x,y+.86,-s-1.15),amt);
      }
    }
    if (paint.u.uSee) { const on = gift ? 1 - smooth(g / 0.6) : 1; paint.u.uSee.value.set(x, y + HALF, -s, on * (p.mode === 'lost' || stage.cut ? 0 : 1)); paint.u.uSeeY.value.set(y, y + 1.4); }
    let fov = portrait ? 72 : 58, r = 0; const sp = hypot(p.vx, p.vs); far += ((p.form === 3 ? clamp((sp - 9) / 12) : 0) + (p.onSnow && p.form === 3 ? 0.5 : 0) - far) * ease(2.5); if (!calm) fov += far * 6;
    // The train leans a little in the curves; so does the picture
    if (!calm && !inRoom) r += 0.010 * sin(t * 0.085) + 0.004 * sin(t * 1.9);
    if (bossy && T && T.x !== undefined) { const kk = free ? fightCam(p, T, x, y, s, dt) : 0; bossK += ((kk > 0 ? kk : 0) - bossK) * (snap ? 1 : ease(kk ? 2.4 : 4)); if (bossK > 0.004) { if (kk && camState) { camState.yaw += wrap(-camState.yaw) * ease(3); camState.steer = 0; } if (kk || bossK > 0.5) { const sharp = snap ? 1 : ease(5); keeper.lerp(bossL, sharp); eye.lerp(bossW, sharp); } w.copy(eye); n3.set(x, y + 1.1, -s); const f = reach(n3, w); if (p.act < 2 && f < 1 && !['edge', 'see', 'faint'].includes(T.state)) w.sub(n3).multiplyScalar(max(0.35, f - 0.03)).add(n3); want.lerp(w, smooth(bossK)); look.lerp(keeper, smooth(bossK)); if (!portrait && !onHim) lens += (4 * clamp((F.front - s - 11) / 14) - lens) * ease(2); } else { eye.copy(want); keeper.copy(look); } } else if (!p.won) { bossK = 0; eye.copy(want); keeper.copy(look); }
    if (!bossy || onHim) lens += (0 - lens) * ease(3); fov -= lens * smooth(bossK);
    // The end: his face and the heart of steam, then wide over both trains while they bump, then the two of them
    if (p.won && T) { const f = F.front, cy = court.y, P1 = portrait ? 2.1 : 1, KW = [[0, 6.5 * P1, cy + 6.8, f - 9 * P1, 0, cy + 6, f + 5], [1.7, 7.5 * P1, cy + 7.6, f - 10.5 * P1, 0, cy + 6.2, f + 4], [3.2, 24, cy + 19, f + 10, 1, cy + 0.5, f - 24], [4.4, 21, cy + 16, f + 2, 1, cy + 1, f - 20], [6.0, -4.4 * P1, cy + 12.6, f - 8.2 * P1, 0, cy + 7.6, f + 4], [12, -6.4 * P1, cy + 12.6, f - 11 * P1, 0, cy + 7.0, f + 4]]; let i = 0; while (i < KW.length - 2 && g > KW[i + 1][0]) i++; const A = KW[i], B = KW[i + 1], u = smooth((g - A[0]) / (B[0] - A[0])), q = A.map((c, k) => mix(c, B[k], u)), k = snap ? 1 : smooth(g / 0.9); want.lerp(w.set(q[1], q[2], -q[3]), k); look.lerp(w.set(q[4], q[5], -q[6]), k); }
    // The great tunnel
    { const dT = p.drainT || 0, was = stage.cut; stage.cut = !!p.watching; if (stage.cut) { const q = ride(dT); want.set(q[1], q[2], -q[3]); look.set(q[4], q[5], -q[6]); r = calm ? 0 : q[7]; fov = calm ? 60 : q[8] + (portrait ? 14 : 0); const run = smooth((dT - 1) / 1.5) * (1 - smooth((dT - 6) / 1)); if (!calm) { want.x += 0.05 * run * sin(t * 23); want.y += 0.05 * run * sin(t * 31); } } if (was !== stage.cut) { rig.snap(); punch = 0; } }
    if (gift) { // round him while the snow stops and turns; back and low when they come running from all sides; close when the cuff shuts; behind for the jolt
      const P1 = portrait ? 1.35 : 1, k = smooth(g / 0.9) * (1 - smooth((g - 5.75) / 1.0)), A = 0.55 + 0.6 * smooth((g - 0.3) / 1.8) - 0.9 * smooth((g - 2.0) / 1.3) + 0.35 * smooth((g - 4.6) / 1.0), run = smooth((g - 1.1) / 0.7) * (1 - smooth((g - 3.0) / 0.35)), close = smooth((g - 3.0) / 0.30) * (1 - smooth((g - GT.born - 0.4) / 0.4)), blow = smooth((g - 4.45) / 0.4);
      const rad = P1 * (6.0 + 2.6 * run - 1.78 * close + 2.6 * blow), h = 1.4 + 1.0 * run - 0.6 * close + 1.2 * blow; v.set(x + sin(A) * rad, max(y + 0.5 + h, altar.y + 0.4), -s + cos(A) * rad); eye.set(x, y + 1, -s); const f = reach(eye, v); if (f < 1) v.sub(eye).multiplyScalar(max(0.4, f - 0.03)).add(eye); want.lerp(v, k); v.set(x, y + 0.85 + 0.2 * run, -s); if (close > 0) v.lerp(gear.home, 0.75 * close); look.lerp(v, k);
      stage.face = A; fov += (portrait ? 5 : 10) * run * k - (portrait ? 4 : 8) * close * k + 10 * max(0, 1 - abs(g - 4.86) * 4) * k; if (!calm) r += 0.05 * sin((g - 1) * 1.3) * k * (1 - close); }
    else stage.face = rig.yaw();
    shake = max(0, shake - dt * 2.4); punch = max(0, punch - dt * 3); kick = max(0, kick - dt * 2.2); if (stage.cut) shake = max(shake, 0.42 * smooth((p.drainT - 2.0) / 0.6) * (1 - smooth((p.drainT - 5.6) / 0.8)));
    const qk = calm ? 0 : shake * shake * 0.24; cam.position.set(want.x + qk * sin(t * 71), want.y + qk * sin(t * 93 + 1), want.z); if (punch > 0) { n3.subVectors(look, want).normalize(); cam.position.addScaledVector(n3, punch * 0.4); } if (!calm) fov += 7 * kick * kick; cam.up.set(0, 1, 0); cam.lookAt(look); cam.rotateZ(r + qk * 0.12 * sin(t * 60)); if (abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); steer(t, cam, dr, calm);
    if (paint.u.uUnder) paint.u.uUnder.value = 0;
    // --- The company, Tolliver, the tiny Kiln
    foes.forEach((c, i) => { if (!c) return; const f = p.foes[i], fx_ = f.x ?? f.d.x, fs = f.s ?? f.d.s, on = (stage.cut ? false : hypot(fs - s, fx_ - x) < (touch ? 42 : 62)) && !(f.dead && f.t > 1.2 && !f.sat && !f.friend) && !f.off && seen(p, f, y) && (() => { try { return has(p, f.d); } catch { return true; } })(); c.group.visible = on; if (!on) return; if (make.place) make.place(c, f, t, dt); else { c.group.position.set(fx_, (f.y0 ?? f.d.y) + (f.u || 0), -fs); c.group.rotation.set(0, f.yaw || 0, 0); c.pose(t, f, dt); } });
    make.stage?.(scene, p, t, dt, cam);
    if (tol) { const on = dr > 0.35 && !!T && (stage.cut || hypot(s - F.front, x - court.x) < 230); tol.group.visible = on; if (on) { if (tol.follow) tol.follow(p, t, max(dt, 1 / 150), cam); else { tol.group.position.set(T.x ?? 0, (T.y ?? court.y), -(T.s ?? F.front)); tol.group.rotation.y = T.yaw ?? PI; tol.pose?.(t, T, dt); } } }
    if (birds) { joyT = max(0, joyT - dt); let n = 0; const R = touch ? 26 : 44; if (!stage.cut) for (let i = 0; i < riders.length && n < NB; i++) { const q = riders[i]; let bx = q.x, by = q.y, bs = q.s; if (q.on !== undefined) { const f = (MAP.passers || []).find(u => u.id === q.on), a = f && passerAt(f, t); if (!a || !has(p, f)) continue; bx = f.x + q.x; bs = a.s + q.s; by = f.y + q.y; } const d = hypot(bx - x, bs - s), dy = abs(by - y); if (d > R || !has(p, q)) continue;
      // Discard riders behind the camera before animating each bird.
      n3.set(bx,by+.8,-bs).applyMatrix4(cam.matrixWorldInverse);
      if(n3.z>2 || abs(n3.x)>-n3.z/cam.projectionMatrix.elements[0]+3 ||
          abs(n3.y)>-n3.z/cam.projectionMatrix.elements[5]+3)continue; const rm = q.on === undefined ? q.rm ??= (MAP.rooms || []).find(u => abs(q.x - u.x) < u.w / 2 && abs(q.s - u.s) < u.d / 2 && q.y < (u.y1 ?? -0.6) && q.y > (u.y0 ?? -7) - 0.6) || 0 : 0; if (rm && rm.id !== p.room?.id && !cars.open?.(rm.id)) continue; const near = d < 7 && dy < 4, fast = near && p.spinT > 0 && d < 3; let ps = q.pose; if (ps !== 'sleep' || joyT > 0 || p.mode === 'gift') { if (fast) ps = 'duck'; else if (joyT > 0 || p.won || (p.cheer ?? 0) > 0.6) ps = 'cheer'; else if (p.draining && dr < 1) ps = 'hat'; else if (near && ps !== 'sit' && (t * 0.3 + i * 0.37) % 1 < 0.6) ps = 'wave'; } birds.set(n++, i, bx, by, -bs, (q.yaw || 0), { pose: ps, look: near || joyT > 0 ? [x, y + 0.7, -s] : undefined, joy: near ? 0.8 : 0.3 }, t, dt); } birds.mesh.count=n;birds.mesh.visible=n>0;if(n)birds.done?.(); }
    if (tiny) { const m = MAP.mini, r7 = p.room?.id === 'toy' || p.room?.kind === 'toy', on = r7 && !stage.cut; tiny.visible = on; if (on) { const q = cars.toy?.at?.(x, s, y), k = m.k * 2.6; if (q) v.set(q.x, q.y, q.z ?? -q.s); else v.set(m.x + (x - 0) * m.k, m.y + (y + 6.4) * m.k, -(m.s + (s - 160) * m.k)); tiny.matrixWorld.makeRotationY(stage.bodyYaw).scale(w.setScalar(k)).setPosition(v); } }
    gear.frame(p, dt, pos, hero, cam, scale);
    body.visible = !stage.hidden && !(stage.cut && p.mode !== 'run') && !(p.inv > 0 && p.inv < 1.5 && p.mode === 'run' && Math.floor(t * 14) % 2 && p.hits);
    cars.frame?.(p, cam, dt); world.frame(p, cam, scale, dt); { const q = paint.u.uLamp?.value, n = paint.u.uNight?.value || 0; if (q) { const on = dr > 0.9 && T ? 1 : 0, f = F.front; q[0].set(court.x + 3.5, court.y + 5.5, -(f - 6.5), on * (0.5 + 3.4 * n)); q[1].set(court.x - 5, court.y + 11, -(f + 9), on * 3.0 * n); q[2].set(court.x + 5, court.y + 10.5, -(f + 27), on * 2.6 * n); } } fx.update(dt); skip = false;
  }
  // Somebody inside a carriage he is not in cannot be seen: the carriage is a closed box then
  const seen = (p, f, y) => { const q = f.room9 ??= (MAP.rooms || []).find(r => abs((f.d.x) - r.x) < r.w / 2 && abs(f.d.s - r.s) < r.d / 2 && f.d.y < (r.y1 ?? -0.6) && f.d.y > (r.y0 ?? -7) - 0.5) || 0; return !q || q === p.room || q.id === p.room?.id || cars.open?.(q.id); };
  function effect(name, p, d) {
    if (name === 'land') hero.kickSquash(-5 * (d || 0.4)); if (['jump', 'bounce', 'float', 'bed', 'scoop', 'puff'].includes(name)) hero.kickSquash(3); if (['spin', 'beat', 'bell'].includes(name)) hero.burst(0.5); if (name === 'morph' || name === 'float') hero.morph(); if (name === 'return' || name === 'reset') skip = true; if (name === 'hit' || name === 'hurt') hero.flash = 1.2;
    if (['tune', 'light', 'pair', 'scoop', 'unlock', 'won', 'reunion', 'stray', 'swap'].includes(name)) joyT = max(joyT, name === 'swap' ? 0.9 : 2.6); if (name === 'echo') { hero.burst(0.5); kick = 0.6; } if (name === 'swap') { swapT = 0; remember(p); kick = 1; hero.flash = 0.5; hero.burst(0.9); hero.kickSquash(4); punch = 0.5; } if (name === 'pair' || name === 'light') { shake = max(shake, 0.6); punch = 0.5; } if (name === 'scoop') { kick = 1; shake = 0.5; } if (name === 'snowland') shake = max(shake, 0.35); if (name === 'whistle' || name === 'tunnel') shake = max(shake, 0.4); if (name === 'clank') shake = max(shake, 0.12); if (name === 'sneeze') { shake = 0.6; hero.kickSquash(3); } if (name === 'globe') shake = max(shake, 0.4);
    if (name === 'vault') {hero.kickSquash(6);hero.burst(d?.perfect?1.13:.63);kick=calm?0:.31;}
    if (name === 'relayHit') {hero.burst(.54);shake=max(shake,.21);}
    if (name === 'bang' || name === 'slam' && p.mode === 'gift') { shake = 1.2; hero.kickSquash(-10); hero.burst(1.5); kick = 1; } if (name === 'born') { shake = 0.7; hero.burst(1.4); hero.flash = 0.35; } if (name === 'clasp') { shake = 0.45; hero.kickSquash(-3); } if (name === 'boss') shake = 0.8; if (name === 'unlock') shake = 0.8;
    if (['foe:snap', 'foe:slam', 'foe:slide', 'foe:hop', 'foe:shoulder', 'foe:clonk'].includes(name)) shake = max(shake, 0.4); if (['foe:plop', 'foe:burp', 'foe:bite', 'foe:blow', 'foe:sneeze', 'foe:both9', 'foe:reverse', 'foe:act'].includes(name)) shake = max(shake, 0.9); if (['foe:hit', 'foe:spit', 'foe:gulp', 'foe:punch'].includes(name)) { shake = max(shake, 0.28); hero.kickSquash?.(name === 'foe:gulp' ? 5 : -4); }
    if (['hurt', 'hit', 'lost'].includes(name)) shake = max(shake, 0.6); if (['beat', 'burst'].includes(name)) shake = max(shake, 0.4); if (name === 'pull') punch = 0.4;
    if (['clang', 'beat', 'dizzy', 'foe:hit'].includes(name) && foes && d) { const c = foes[d.i]; if (c?.mat?.own?.uFlash) c.mat.own.uFlash.value = 1; } gear.effect(name, p, d); world.effect?.(name, p, d); cars.effect?.(name, p, d); make.effect?.(name, p, d);
  }
  const grade = { lift: [0.000, 0.002, 0.010], gain: [1.02, 1.0, 1.02], mood: [0.62, 0.86, 1.30], ray: [1.2, 1.0, 0.75], light: [SUNWARD.x, SUNWARD.y, SUNWARD.z], power: 0.25 };
  const dispose = () => { const done = new Set(); scene.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) if (!done.has(m)) { done.add(m); m.dispose(); } o.customDepthMaterial?.dispose?.(); o.shadow?.dispose?.(); o.dispose?.(); }); gear.cut.tex.dispose(); world.dispose?.(); cars.dispose?.(); for (const k in paint) paint[k]?.isTexture && paint[k].dispose(); for (const k in paint.u) paint.u[k].value?.isTexture && paint.u[k].value.dispose(); env.dispose(); };
  const view = { push: 0, shut: 0, stage }; return Object.assign(view, { scene, cam, hero, fx, resize, frame, remember, effect, grade, dispose, paint, world, cars, gear, tolliver: tol, deep: () => smooth(view.shut || 0), warm: () => renderer.compileAsync(scene, cam) });
}
