// The picture: camera, Kiln, creatures, Vesper and the Gravity Yoke scene.
import { Scene, PerspectiveCamera, Group, Mesh, PlaneGeometry, MeshBasicMaterial, Color, CubeCamera, WebGLCubeRenderTarget, HalfFloatType, LinearMipmapLinearFilter, HemisphereLight, DirectionalLight, PointLight, Vector3 } from '../lib.js';
import { loadPaint } from './paint.js';
import { growWorld } from './world.js';
import { makeRelics } from './relics.js';
import { creatures } from './creatures.js';
import { createSpectacle } from './spectacle.js';
import { createPlay } from './playview.js';
import { growGrove } from './grove.js';
import { H, END, HALF, ALTAR, GIFT, clamp, smooth, floorY, fruit } from './trail.js';
import { createBloom } from './bloomview.js';
const { sin, cos, PI, max, min, abs, hypot, exp } = Math;

// Moonlit sky and lantern strips for his metal to mirror.
function studio(renderer) {
  const box = new Scene(); box.background = new Color(0.012, 0.022, 0.055);
  for (const [x, y, z, c, w, h] of [[-1, 6, 6, [1.5, 1.7, 3.0], 9, 1.5], [-6, 2, 0, [0.3, 0.8, 1.9], 1.8, 10], [6, -1, 1, [3.2, 1.1, 0.18], 3, 6], [5, 2, -5, [2.4, 0.8, 0.12], 2, 4], [0, -5, -2, [0.045, 0.03, 0.09], 15, 9], [-3, -4, 4, [1.8, 0.75, 0.15], 6, 1.2], [0, 4, -6, [1.3, 1.9, 3.4], 9, 4], [-4, 0.5, -5, [0.5, 0.15, 1.3], 2, 5], [3, 0, 6, [0.03, 0.03, 0.08], 6, 6]]) { const q = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(...c), side: 2 })); q.position.set(x, y, z); q.lookAt(0, 0, 0); box.add(q); }
  const target = new WebGLCubeRenderTarget(128, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter }); new CubeCamera(0.1, 35, target).update(renderer, box); box.children.forEach(o => { o.geometry.dispose(); o.material.dispose(); }); return target;
}

export async function createView({ rig, parts, renderer, composer, Character, Fx, halo, touch, calm, skin }) {
  const env = studio(renderer), paint = Object.assign(await loadPaint(env.texture), { renderer }), scene = new Scene(), cam = new PerspectiveCamera(58, 1, 0.12, 120); cam.layers.enable(2);
  scene.environment = env.texture; scene.environmentIntensity = 0.42;
  const dome = new HemisphereLight(0x6f86c8, 0x40206a, 0.4); scene.add(dome); const warm = new DirectionalLight(0xffb870, 1.1); warm.position.set(-4, 5, 5); scene.add(warm); const ice = new DirectionalLight(0x7baaef, 1.7); ice.position.set(4, 6, -8); scene.add(ice); const violet = new PointLight(0xa050ff, 0, 9, 1.6); scene.add(violet);
  const world = growWorld(scene, paint, touch), hero = new Character(env.texture), body = new Group(), spin = new Group(); hero.furnace = 0.8; hero.calm = calm; hero.setSkin(skin() | 0); spin.add(hero.group); body.add(spin); scene.add(body); hero.group.position.set(0, -HALF, 0);
  const fx = new Fx(scene, halo, touch ? 420 : 620), gear = makeRelics(scene, paint, fx, touch), make = creatures(paint), stage = make.stage?.(fx, touch ? 0.5 : 1); if (stage) scene.add(stage.group); let foes = null;
  const bloom = createBloom({ scene, paint, touch, fx, calm });
  const play = createPlay({ scene, paint, touch, fx, calm });
  const moth = make.vesper(), mothE = { warn: 0, cast: 0, rush: 0, pitch: 0, bank: 0, turn: 0, nod: 0, dim: 0 }; moth.group.scale.setScalar(2.3); scene.add(moth.group);
  const spectacle = createSpectacle({ scene, paint, touch, fx, moth, cam, calm, camState: arguments[0].cam });
  const pose = { t: 0, phase: 0, run: 0, air: 0, airTime: 0, jumping: false, grounded: true, form: 0, vy: 0, roll: 0, charge: 0, hasPack: false, wave: 0, attack: 0, cheer: 0 }, pos = new Vector3(), look = new Vector3(), want = new Vector3(), prior = {}, eyeW = new Vector3(), keeper = new Vector3();
  let scale = 800, portrait = false, aspect = 1, skip = true, roll = 0, mode = '', shake = 0, hush = 0, rollC = 0, dawn = 0, heroK = 0, card = 0;
  if (rig) { rig.world.decks = parts.decks; rig.world.walls = parts.walls || []; rig.world.piles = parts.piles || []; rig.world.gates = parts.gates || []; rig.world.blockers = world.blockers || []; }
  const grove = growGrove({ scene, paint, touch, world });
  function resize(w, h) { portrait = w <= h; cam.aspect = aspect = w / h; cam.fov = portrait ? 72 : 58; cam.updateProjectionMatrix(); scale = renderer.domElement.height * 0.5 / Math.tan(cam.fov * PI / 360); fx.setScale(scale); world.resize?.(w, h, aspect); }
  const KEYS = ['x', 'y', 's', 'yaw', 'phase', 'roll'], remember = p => { for (const k of KEYS) prior[k] = p[k]; };

  function frame(p, dt, a, rig) {
    if (!foes) { foes = p.foes.map(f => { const c = make[f.kind](); scene.add(c.group); return c; }); }
    const snap = skip || abs(p.s - prior.s) > 1.2 || abs(prior.y - p.y) > 1.6 || mode === 'lost' && p.mode === 'run'; if (snap) remember(p); mode = p.mode;
    const ip = k => prior[k] + (p[k] - prior[k]) * a, x = ip('x'), y = ip('y'), s = ip('s'), t = p.t, side = p.side, gift = p.mode === 'gift', g = p.modeAge, ease = k => snap ? 1 : -Math.expm1(-dt * k); pos.set(x, y, -s); paint.u.uTime.value = t;
    // Turning over
    const turn = smooth(1 - p.turn / 0.46); if (gift) roll = PI * smooth((g - 4.35) / 0.55); else roll = PI * (side < 0 ? turn : 1 - turn);
    body.position.copy(pos); body.rotation.y = ip('yaw'); spin.rotation.z = roll; const lost = p.mode === 'lost'; body.scale.setScalar(lost ? max(0.001, 1 - smooth(g / 0.34)) : 1); body.visible = !(p.inv > 0 && p.inv < 1.5 && p.mode === 'run' && Math.floor(t * 14) % 2 && p.hits);
    const awake = p.won ? smooth(g / 1.8) : 0, open = gift ? smooth((g - 1.05) / 1.1) * (1 - smooth((g - 2.1) / 0.3)) + smooth((g - 3.55) / 0.25) * (1 - smooth((g - 4.2) / 0.3)) : 0;
    pose.phase = ip('phase'); pose.roll = ip('roll'); pose.t = t; pose.run += ((p.ground && !p.won && !gift ? clamp(hypot(p.vx, p.vs) / 7) : 0) - pose.run) * ease(13); pose.form = p.form; pose.air += ((gift ? smooth((g - 1.05) / 0.5) * (1 - smooth((g - 4.8) / 0.1)) : +!p.ground) - pose.air) * ease(13); pose.grounded = gift ? g < 1.05 || g > 4.85 : !!p.ground; pose.vy = gift ? 0 : p.vy * side; pose.airTime = gift ? max(0, g - 1.05) : p.air; pose.jumping = p.jumping; pose.cheer = open + awake; pose.wave = awake; pose.attack = p.spinT > 0 ? sin(PI * (1 - p.spinT / 0.34)) : 0.6 * sin(PI * turn) * (p.turn > 0 ? 1 : 0);
    if (p.spinT > 0) spin.rotation.y = (1 - p.spinT / 0.34) * PI * 4 * side; else spin.rotation.y = 0;
    { const u = hero.uniforms, c = gift ? smooth((g - 1.0) / 1.2) * (1 - smooth((g - 4.6) / 0.9)) * 0.85 : p.turn > 0 ? 0.55 * sin(turn * PI) : 0; u.uReact.value.w += (c - u.uReact.value.w) * ease(16); u.uReactAt.value.set(x, y, -s, 0.8); u.uCoat.value.x = 0; u.uSunDir.value.set(-0.35, 0.8, 0.5); }
    hero.update(dt, pose); body.updateMatrixWorld(true);
    // Light he carries
    const kh = gift ? smooth((g - 0.9) / 1.6) * (1.1 + 1.6 * max(0, 1 - abs(g - 3.5) * 1.6)) * (1 - 0.65 * smooth((g - 5) / 1.2)) : p.owned ? 0.34 + 0.9 * sin(turn * PI) * (p.turn > 0 ? 1 : 0) : 0; heroK += (kh - heroK) * ease(14); const near = !p.owned && abs(p.s - ALTAR) < 14; if (near) paint.u.uHero.value.set(0, 2.4, -ALTAR, 0.9); else paint.u.uHero.value.set(x, y, -s, heroK); violet.position.set(near ? 0 : x, near ? 2.4 : y + 0.3 * side, near ? -ALTAR : -s + 1.2); violet.intensity = (near ? 0.7 : heroK * 0.9);
    hush += ((gift ? smooth((g - 0.3) / 1.1) * (1 - smooth((g - 4.35) / 1.3)) : 0) - hush) * ease(12); paint.u.uHush.value = hush; { const deep = paint.u.uDeep?.value || 0; scene.environmentIntensity = 0.42 * (1 - 0.35 * hush) * (1 - 0.35 * deep); ice.intensity = 2.1 * (1 - 0.6 * deep); } dawn += ((p.won ? smooth(g / 5) : 0) - dawn) * ease(4); paint.u.uDawn.value = dawn; world.motes.material.uniforms.uLift.value = gift ? max(0, g - 1) * (g < 4.35 ? 0.5 : 1.6) : 0;

    // --- Camera
    
    if (snap) rig.snap(); rig.place(p, pos, dt, want, look, { side: side, forward: view.push || 0, boss: p.boss && !p.won ? keeper.set(0, H / 2, -END - 6) : null, lift: side > 0 ? 1 : 0.6, room: p.room, round: 0.86, aspect });
    const FOV = portrait ? 72 : 58; let fov = FOV, r = 0; { const on = gift ? 1 - smooth(g / 0.6) : 1; paint.u.uSee.value.set(x, y, -s, on * (p.mode === 'lost' ? 0 : 1)); paint.u.uSeeY.value.set(y - HALF, y + HALF); }
    if (gift) {
      // Low and close, round to the front as he melts; out with the burst; over with him as he falls up.
      const into = smooth(g / 1.15), out = smooth((g - 5.55) / 1.1), k = into * (1 - out), A = 0.25 + 2.55 * smooth((g - 0.5) / 2.9) + 1.0 * smooth((g - 3.5) / 1.1) + (2 * PI - 3.8) * smooth((g - 4.5) / 1.8), rad = (portrait ? 1.28 : 1) * (4.6 - 1.75 * smooth((g - 1.4) / 1.7) + 2.9 * smooth((g - 3.5) / 0.28) - 0.6 * smooth((g - 4.6) / 0.8)), up = 0.5 - 1.55 * smooth((g - 0.9) / 1.6) + 1.9 * smooth((g - 3.6) / 0.6) - 2.2 * smooth((g - 4.3) / 0.7); const px = x + sin(A) * rad, py = clamp(y + up, 0.7, H - 0.7), pz = max(-s + cos(A) * rad, -ALTAR - 4.0);
      want.set(want.x + (px - want.x) * k, want.y + (py - want.y) * k, want.z + (pz - want.z) * k); look.set(look.x + (x - look.x) * k, look.y + (y + 0.05 - look.y) * k, look.z + (-s - look.z) * k); r = PI * smooth((g - 4.38) / 0.75) * (1 - smooth((g - 5.75) / 0.95)); fov -= 12 * smooth((g - 1.6) / 1.6) * (1 - smooth((g - 3.5) / 0.2)); if (calm) r = 0;
    }
    if (!gift) { fov += spectacle.shot(p, t, dt, want, look, cam); r += spectacle.roll; }
    rollC = r; shake = max(0, shake - dt * 2.4); const q = calm ? 0 : shake * shake * 0.22; cam.position.set(want.x + q * sin(t * 71), want.y + q * sin(t * 93 + 1), want.z); cam.up.set(0, 1, 0); cam.lookAt(look); cam.rotateZ(r + q * 0.12 * sin(t * 60)); if (abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    // --- Creatures
    foes.forEach((c, i) => { const f = p.foes[i], on = abs(f.d.s - s) < 46 && !(f.dead && f.t > 1.2); c.group.visible = on; if (!on) return; c.group.position.set(f.x, f.d.y + f.side * f.u, -f.s); c.group.rotation.set(0, f.yaw, 0); c.group.scale.y = f.side; c.group.scale.x = 1; c.group.scale.z = 1; c.pose(t, f, dt); });
    stage?.frame(p, dt, pos, cam);
    play.frame(p, dt, pos, cam);
    // --- Vesper: a shadow against the moon early on, then the keeper of the last clearing
    const fly = (from, to, dur, y0) => { const k = (s - from) / (to - from); if (k < 0 || k > 1) return false; moth.group.visible = true; moth.group.position.set(-19 + 38 * k, y0 + 1.6 * sin(k * 5), -s - 25 - 5 * sin(k * PI)); moth.group.rotation.set(0.1, 0.7 * (1 - 2 * k), -0.18); mothE.dim = 0.75; mothE.warn = 0; mothE.rush = 0.5; return true; };
    moth.group.visible = false; if (!(fly(126, 142, 1, 8.2) || fly(196, 209, 1, 6.6)) && s > END - 34) {
      moth.group.visible = true; const l = p.lock, gs = p.gust, arrive = p.boss ? smooth(p.lit || p.won ? 1 : (p.t - (moth.t0 ??= p.t)) / 1.6) : 0; if (!p.boss) moth.t0 = undefined; mothE.dim = 0.55 * (1 - arrive); const warnK = gs ? (gs.t < gs.lead ? smooth(gs.t / gs.lead) : 1 - (gs.t - gs.lead) * 1.4) : l ? (l.t < l.lead ? smooth(l.t / l.lead) : max(0, 1 - (l.t - l.lead) * 2)) : 0; mothE.warn += (max(0, warnK) - mothE.warn) * ease(16); const castK = gs ? (gs.t > gs.lead && gs.t < gs.lead + 0.4 ? 1 : 0) : l ? (l.t > l.lead && l.t < l.lead + 0.45 ? 1 : 0) : 0; mothE.cast += (castK - mothE.cast) * ease(18); const face = gs ? gs.side : l ? l.side : 0;
      const hy = 4.35 + 0.35 * sin(t * 0.8) - face * -1.3 * mothE.warn, hx = 1.7 * sin(t * 0.43) * (1 - mothE.warn) + (l ? l.x * 0.25 : 0), hz = -END - 8.2 + 2.2 * mothE.cast; want.set(hx, hy, hz); want.lerp(eyeW.set(-9, 11, -END - 20), 1 - arrive); if (p.won) want.lerp(eyeW.set(3 + 2 * sin(t * 0.6), 6.4, -END - 11), smooth(g / 4)); moth.group.position.lerp(want, ease(4.2)); moth.group.rotation.set(0, 0.12 * sin(t * 0.5), 0); mothE.pitch = 0.16 - face * 0.2 * mothE.warn; mothE.bank = 0.10 * sin(t * 0.43 + 1.2); mothE.turn = clamp((x - hx) * 0.09, -0.4, 0.4); mothE.nod = -0.22 * (side > 0 ? -1 : 1) * 0.6; mothE.rush = castK; }
    if (moth.group.visible) moth.pose(t, mothE, dt);
    spectacle.ride(p, t, dt, body, spin);
    bloom.frame(p, dt, pos, cam);
    grove.frame(p, dt, pos, cam);
    gear.frame(p, dt, pos, moth.group, scale, cam); fx.update(dt); cam.updateMatrixWorld(); world.frame(p, cam, scale); mood(p, dt); world.prepare(p, cam, body); skip = false;
    spectacle.frame(p, t, dt, cam, pos);
  }
  // The colours of the way: lantern amber, moonlit jade, coral, silver, gold and indigo. Air, moon, key lights and the finish all lean the same way, by where he is.
  const V = (...a) => new Vector3(...a), PLACE = { // near air, far air, towards the moon, moonlight, ambient | finish: shadows, highlights, fog, fog to the moon | his warm and cold light
    road: [V(0.020, 0.026, 0.066), V(0.062, 0.062, 0.140), V(0.34, 0.17, 0.09), V(0.50, 0.72, 1.28), V(1.25, 0.95, 0.95), V(0.92, 0.92, 1.18), V(1.12, 1.0, 0.86), V(0.040, 0.042, 0.092), V(0.26, 0.15, 0.13), V(1.0, 0.66, 0.36), V(0.46, 0.62, 0.95)],
    wood: [V(0.007, 0.034, 0.066), V(0.012, 0.090, 0.150), V(0.10, 0.20, 0.27), V(0.40, 0.76, 1.40), V(0.85, 1.05, 1.05), V(0.80, 0.98, 1.18), V(1.06, 1.0, 0.92), V(0.012, 0.062, 0.108), V(0.09, 0.24, 0.38), V(1.0, 0.72, 0.44), V(0.44, 0.70, 0.98)],
    tilt: [V(0.040, 0.018, 0.058), V(0.155, 0.058, 0.110), V(0.42, 0.17, 0.12), V(0.72, 0.62, 1.20), V(1.55, 0.85, 1.05), V(1.02, 0.86, 1.14), V(1.14, 0.98, 0.88), V(0.085, 0.036, 0.075), V(0.34, 0.15, 0.14), V(1.0, 0.50, 0.38), V(0.72, 0.52, 0.95)],
    sky: [V(0.018, 0.034, 0.075), V(0.050, 0.092, 0.175), V(0.26, 0.31, 0.42), V(0.74, 0.96, 1.42), V(1.15, 1.10, 1.10), V(0.88, 0.96, 1.16), V(1.03, 1.02, 1.0), V(0.032, 0.062, 0.120), V(0.24, 0.30, 0.42), V(1.0, 0.86, 0.66), V(0.66, 0.82, 1.0)],
    court: [V(0.016, 0.012, 0.072), V(0.052, 0.034, 0.175), V(0.46, 0.27, 0.08), V(0.50, 0.58, 1.50), V(1.20, 0.80, 1.25), V(0.90, 0.84, 1.26), V(1.15, 1.02, 0.78), V(0.030, 0.022, 0.110), V(0.34, 0.20, 0.10), V(1.0, 0.72, 0.30), V(0.48, 0.50, 1.0)] };
  const now = PLACE.road.map(v => v.clone()), goal = PLACE.road.map(v => v.clone()); let first = true;
  function mood(p, dt) {
    const y = cam.position.y, top = smooth((y - 13) / 7), tilt = smooth((40 - hypot(p.x - 32, p.s - 158)) / 22) * (1 - top), end = smooth((p.s - 232) / 26) * (1 - top), road = smooth((100 - p.s) / 60), k = skip || first ? 1 : -Math.expm1(-dt * 1.6); first = false;
    now.forEach((v, i) => { const g = goal[i].copy(PLACE.wood[i]).lerp(PLACE.road[i], road).lerp(PLACE.tilt[i], tilt).lerp(PLACE.court[i], end).lerp(PLACE.sky[i], top); v.lerp(g, k); });
    const u = paint.u; u.uFogC.value.copy(now[0]).multiplyScalar(0.85); u.uFogF.value.copy(now[1]).multiplyScalar(0.66); u.uFogS.value.copy(now[2]).multiplyScalar(0.45); u.uMoonC.value.copy(now[3]); u.uAmb.value.copy(now[4]); warm.color.setRGB(now[9].x, now[9].y, now[9].z); ice.color.setRGB(now[10].x, now[10].y, now[10].z); }
  // The finish (src/lux.js) follows: shell.js calls this just before it draws.
  const DEEP = [V(0.80, 1.0, 1.12), V(1.04, 1.02, 0.96)], tv = V(0, 0, 0);
  function tone(lux) { const u = lux?.present?.uniforms; if (!u?.fogC) return; const d = paint.u.uDeep.value; u.low.value.copy(tv.copy(now[5]).lerp(DEEP[0], d)); u.high.value.copy(tv.copy(now[6]).lerp(DEEP[1], d)); u.fogC.value.copy(now[7]).multiplyScalar(1 - 0.6 * d); u.fogS.value.copy(now[8]).multiplyScalar(0.20 * (1 - d)); }
  function effect(name, p, d) {
    bloom.effect(name, p, d);
    play.effect(name, p, d); if (name === 'play:drum') { shake = max(shake, 0.4); hero.kickSquash(6); } if (name === 'play:snag') shake = max(shake, 0.45);
    grove.effect(name, p, d);
    if (name === 'land') hero.kickSquash(-5 * d); if (name === 'jump' || name === 'bounce') hero.kickSquash(3); if (['lit', 'flip', 'spin', 'beat'].includes(name)) hero.burst(0.7); if (name === 'morph') hero.morph(); if (name === 'return' || name === 'reset') skip = true; if (name === 'sleep' || name === 'hurt') hero.flash = 1.2;
    if (['foe:slam', 'foe:rip', 'foe:thud', 'foe:pop', 'foe:crack'].includes(name)) shake = max(shake, 0.6); if (['foe:bigfall', 'foe:fell', 'foe:coat'].includes(name)) shake = 1; if (['foe:hit', 'foe:cut', 'foe:bank', 'foe:spit', 'foe:gulp'].includes(name)) { shake = max(shake, 0.28); hero.kickSquash?.(name === 'foe:gulp' ? 5 : -4); }
    if (name === 'bang') { shake = 1; hero.kickSquash(-9); hero.burst(1.4); } if (name === 'born') { shake = 0.8; hero.flash = 1.6; hero.burst(1.6); } if (name === 'clasp') { shake = 0.55; hero.flash = 1; } if (name === 'hurt' || name === 'lost') shake = max(shake, 0.6); if (name === 'smash') { shake = max(shake, 0.7); hero.burst(1); } if (name === 'float') hero.morph(); if (name === 'beat' || name === 'slam') shake = max(shake, 0.35); if (name === 'gust') shake = max(shake, 0.5);
    spectacle.effect(name, p, d);
    if (['clang', 'beat', 'dizzy'].includes(name) && foes) { const c = foes[d.i]; if (c?.mat.own) c.mat.own.uFlash.value = 1; } gear.effect(name, p, d); stage?.effect(name, p, d);
  }
  const grade = { lift: [0.0, 0.002, 0.012], gain: [1.05, 1.02, 1.0], mood: [1.12, 0.22, 0.42], ray: [0.5, 0.75, 1.2], light: [0.33, 0.42, -0.85], power: 0.5 };
  const dispose = () => { world.dispose?.(); const seen = new Set(); scene.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) if (!seen.has(m)) { seen.add(m); m.dispose(); } o.dispose?.(); }); for (const k in paint) paint[k]?.isTexture && paint[k].dispose(); for (const k in paint.u) paint.u[k].value?.isTexture && paint.u[k].value.dispose(); env.dispose(); };
  const view = { push: 0 }; return Object.assign(view, { scene, cam, hero, fx, resize, frame, remember, effect, grade, tone, dispose, paint, world, deep: () => paint.u.uDeep?.value || 0, get flash() { return 0; }, warm: () => renderer.compileAsync(scene, cam) });
}
