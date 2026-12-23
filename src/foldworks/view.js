// The picture: camera, Kiln, creatures, Pleat and the coming of the gauntlets.
import { Scene, PerspectiveCamera, Group, Mesh, PlaneGeometry, MeshBasicMaterial, Color, CubeCamera, WebGLCubeRenderTarget, HalfFloatType, LinearMipmapLinearFilter, HemisphereLight, DirectionalLight, PointLight, Vector3 } from '../lib.js';
import { loadPaint } from './paint.js';
import { growWorld } from './world.js';
import { makeRelics } from './relics.js';
import { creatures } from './creatures.js';
import { END, altar, court, panels, clamp, smooth } from './trail.js';
const { sin, cos, PI, max, min, abs, hypot } = Math, HALF = 0.655;

// Blue sky, a sun, peach cloud light from below and a stripe of red foil for his metal to mirror.
function studio(renderer) {
  const box = new Scene(); box.background = new Color(0.10, 0.20, 0.62);
  for (const [x, y, z, c, w, h] of [[-2, 7, 4, [3.4, 3.1, 2.6], 7, 1.6], [-7, 1, 1, [0.5, 0.9, 2.4], 2, 10], [0, -6, 0, [1.25, 0.55, 0.30], 18, 14], [0, -2.4, -8, [1.9, 1.05, 0.62], 18, 3], [6, 1, 2, [1.6, 0.16, 0.10], 2.4, 6], [5, 3, -5, [2.6, 1.5, 0.4], 1.6, 4], [0, 4, -8, [0.30, 0.62, 1.9], 12, 5], [-4, 0.5, -6, [0.10, 0.75, 0.5], 1.6, 4], [3, 0, 7, [0.08, 0.10, 0.30], 7, 6]]) { const q = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(...c), side: 2 })); q.position.set(x, y, z); q.lookAt(0, 0, 0); box.add(q); }
  const target = new WebGLCubeRenderTarget(128, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter }); new CubeCamera(0.1, 35, target).update(renderer, box); box.children.forEach(o => { o.geometry.dispose(); o.material.dispose(); }); return target;
}

export async function createView({ rig, parts, renderer, composer, Character, Fx, halo, touch, calm, skin }) {
  const env = studio(renderer), paint = await loadPaint(renderer, env.texture), scene = new Scene(), cam = new PerspectiveCamera(58, 1, 0.12, 420); cam.layers.enable(2);
  scene.environment = env.texture; scene.environmentIntensity = 0.7; const amb = new HemisphereLight(0xbfd4ff, 0xe08a60, 1.1); scene.add(amb);
  const world = growWorld(scene, paint, touch); let sun = scene.userData.sun; if (!sun) { sun = new DirectionalLight(0xfff0d0, 3); sun.position.set(-8, 14, 6); scene.add(sun, sun.target); } const sunI = sun.intensity;
  const hero = new Character(env.texture), body = new Group(), spin = new Group(); hero.furnace = 0.8; hero.calm = calm; hero.setSkin(skin() | 0); hero.uniforms.uReact.value.w = 0; hero.group.position.set(0, -HALF, 0); hero.group.traverse(o => { if (o.isMesh) o.castShadow = true; }); spin.add(hero.group); body.add(spin); scene.add(body); const fill = new PointLight(0x7affd6, 0, 9, 1.6); scene.add(fill);
  const fx = new Fx(scene, halo, touch ? 420 : 620), gear = makeRelics(scene, paint, fx, touch), make = creatures(paint); let foes = null;
  const bird = make.pleat(), birdE = { pull: 1, warn: 0, cast: 0, freed: 0, joy: 0, turn: 0, nod: 0 }; bird.group.position.set(court.x, court.y, -(END + 10.5)); bird.group.scale.setScalar(1.35); scene.add(bird.group); const beak = new Vector3();
  const pose = { t: 0, phase: 0, run: 0, air: 0, airTime: 0, jumping: false, grounded: true, form: 0, vy: 0, roll: 0, charge: 0, hasPack: false, wave: 0, attack: 0, cheer: 0, mag: 0, slam: 0, boost: 0, mass: 0 }, pos = new Vector3(), look = new Vector3(), want = new Vector3(), prior = {}, v = new Vector3(), keeper = new Vector3();
  let scale = 800, portrait = false, aspect = 1, skip = true, mode = '', shake = 0, heroK = 0, punch = 0;
  if (rig) { rig.world.decks = parts.decks; rig.world.walls = parts.walls || []; rig.world.piles = parts.piles || []; rig.world.gates = parts.gates || []; rig.world.arches = parts.decks.filter(d => d.kind === 'gate').map(d => ({ x: d.x, y: d.y + 2.3, z: -d.s, r: Math.max(3.6, Math.hypot(d.w / 2 + 0.45, 2.3)), half: 2.3 })); rig.world.blockers = world.blockers || []; }
  function resize(w, h) { portrait = w <= h; cam.aspect = aspect = w / h; cam.fov = portrait ? 72 : 58; cam.updateProjectionMatrix(); scale = renderer.domElement.height * 0.5 / Math.tan(cam.fov * PI / 360); fx.setScale(scale); world.resize?.(w, h, aspect); }
  const KEYS = ['x', 'y', 's', 'yaw', 'phase', 'roll'], remember = p => { for (const k of KEYS) prior[k] = p[k]; };

  function frame(p, dt, a, rig) {
    if (!foes) foes = p.foes.map(f => { const c = make[f.kind](); scene.add(c.group); return c; });
    const snap = skip || abs(p.s - prior.s) > 1.4 || abs(prior.y - p.y) > 1.8 || mode === 'lost' && p.mode === 'run'; if (snap) remember(p); mode = p.mode;
    const ip = k => prior[k] + (p[k] - prior[k]) * a, x = ip('x'), y = ip('y'), s = ip('s'), t = p.t, gift = p.mode === 'gift', g = p.modeAge, ease = k => snap ? 1 : -Math.expm1(-dt * k); pos.set(x, y, -s); paint.u.uTime.value = t;
    body.position.set(x, y + HALF, -s); body.rotation.y = ip('yaw'); body.scale.setScalar(p.mode === 'lost' ? max(0.001, 1 - smooth(g / 0.34)) : 1); body.visible = !(p.inv > 0 && p.inv < 1.5 && p.mode === 'run' && Math.floor(t * 14) % 2 && p.hits);
    // --- How he holds himself. In the scene: drifts up, arms wide as the fans open, fists together, a turn, then down on both.
    const up = gift ? smooth((g - 1.0) / 0.5) * (1 - smooth((g - 4.72) / 0.08)) : 0, slam = gift ? smooth((g - 4.25) / 0.2) : 0, down = gift ? smooth((g - 4.8) / 0.1) * (1 - smooth((g - 5.9) / 0.6)) : 0, awake = p.won ? smooth(g / 1.8) : 0;
    pose.phase = ip('phase'); pose.roll = ip('roll'); pose.t = t; pose.run += ((p.ground && !p.won && !gift ? clamp(hypot(p.vx, p.vs) / 7) : 0) - pose.run) * ease(13); pose.form = p.form; pose.air += ((gift ? up : +!p.ground) - pose.air) * ease(13); pose.grounded = gift ? up < 0.5 : !!p.ground; pose.vy = gift ? 0 : p.vy; pose.airTime = gift ? max(0, g - 1) : p.air; pose.jumping = p.jumping; pose.wave = awake; pose.boost = p.form === 4 ? 0.35 : 0;
    const fold = clamp((p.foldT || 0) / 0.46); pose.cheer = gift ? smooth((g - 2.5) / 0.4) * (1 - smooth((g - 3.05) / 0.25)) + smooth((g - 3.6) / 0.12) * (1 - smooth((g - 4.25) / 0.15)) : awake; pose.mag = gift ? smooth((g - 3.0) / 0.25) * (1 - smooth((g - 3.5) / 0.12)) : max(clamp(p.shield || 0) * 0.9, 0.9 * sin(PI * fold)); pose.attack = p.spinT > 0 ? sin(PI * (1 - p.spinT / 0.34)) : 0.75 * down; pose.charge = gift ? 0.6 * slam * (1 - down) : 0;
    spin.rotation.set(gift ? 0.55 * slam * (1 - smooth((g - 4.8) / 0.2)) + 0.32 * down : 0, p.spinT > 0 ? (1 - p.spinT / 0.34) * PI * 4 : 0, 0); spin.position.y = -0.16 * down;
    { const u = hero.uniforms, c = gift ? 0.35 * max(0, 1 - abs(g - 3.4) * 2.4) : 0; u.uReact.value.w += (c - u.uReact.value.w) * ease(16); u.uReactAt.value.set(x, y + 0.6, -s, 0.8); u.uCoat.value.x = 0; u.uSunDir.value.set(-0.46, 0.74, 0.5); }
    hero.update(dt, pose); body.updateMatrixWorld(true);
    // --- Day into dusk and back
    const dark = gift ? smooth((g - 0.4) / 1.2) * (1 - smooth((g - 4.7) / 0.9)) : 0; paint.u.uHush && (paint.u.uHush.value = 0.72 * dark); paint.u.uDawn && (paint.u.uDawn.value = awake); sun.intensity = sunI * (1 - 0.55 * dark); amb.intensity = 1.1 * (1 - 0.5 * dark); scene.environmentIntensity = 0.7 * (1 - 0.15 * dark);
    const near = !p.owned && abs(p.s - altar.s) < 16, kh = gift ? smooth((g - 0.9) / 1.4) * (1.1 + 1.1 * max(0, 1 - abs(g - 3.6) * 2)) * (1 - 0.7 * smooth((g - 5) / 1)) : p.owned ? 0.12 + 0.7 * max(fold, p.shield || 0) : 0; heroK += (kh - heroK) * ease(14); if (paint.u.uHero) { near && !gift ? paint.u.uHero.value.set(altar.x, altar.y + 1.8, -altar.s) : paint.u.uHero.value.set(x, y + 0.8, -s); paint.u.uHeroK.value = near && !gift ? 0.7 : heroK; } fill.position.set(x, y + 1.6, -s + 1.2); fill.intensity = heroK * 0.9;

    // --- Camera: behind and above, low enough to see the next sheet and the sky
    if (snap) rig.snap(); v.set(x, y + HALF, -s); rig.place(p, v, dt, want, look, { side: 1, forward: view.push || 0, boss: p.boss && !p.won ? keeper.set(court.x, court.y + 2, -END - 7) : null, room: p.room, closed: true, aspect });
    { const on = gift ? 1 - smooth(g / 0.6) : 1; paint.u.uSee.value.set(x, y + HALF, -s, on * (p.mode === 'lost' ? 0 : 1)); paint.u.uSeeY.value.set(y, y + 1.4); }
    let fov = portrait ? 72 : 58, r = 0;
    if (gift) {
      const k = smooth(g / 1.1) * (1 - smooth((g - 5.75) / 1.0)), A = 2.45 * smooth((g - 0.3) / 2.1) + 0.55 * smooth((g - 2.4) / 1.6) + (2 * PI - 3.0) * smooth((g - 4.15) / 0.75), P = portrait ? 1.32 : 1, rad = P * (5.0 - 1.7 * smooth((g - 0.9) / 1.3) + 2.0 * smooth((g - 2.5) / 0.5) - 2.3 * smooth((g - 3.05) / 0.3) + 2.7 * smooth((g - 3.58) / 0.2) + 1.2 * smooth((g - 4.7) / 0.5)), h = 0.9 - 1.15 * smooth((g - 0.8) / 1.2) + 0.5 * smooth((g - 2.6) / 0.6) + 2.3 * smooth((g - 4.45) / 0.7), ly = 0.62 + 0.5 * smooth((g - 2.5) / 0.5) * (1 - smooth((g - 3.05) / 0.2)) + 0.35 * smooth((g - 3.6) / 0.2) * (1 - smooth((g - 4.3) / 0.3)), ahead = 4.5 * smooth((g - 4.75) / 0.5);
      v.set(x + sin(A) * rad, max(y + 0.62 + h, altar.y + 0.45), -s + cos(A) * rad); want.lerp(v, k); v.set(x, y + ly, -s - ahead); look.lerp(v, k); fov += (portrait ? 0 : -6) * smooth((g - 3.05) / 0.25) * (1 - smooth((g - 3.58) / 0.12)) * k + 7 * max(0, 1 - abs(g - 4.72) * 5); r = calm ? 0 : 0.10 * sin((g - 1) * 1.1) * k * (1 - smooth((g - 4.6) / 0.3));
    }
    shake = max(0, shake - dt * 2.4); punch = max(0, punch - dt * 3); const q = calm ? 0 : shake * shake * 0.24; cam.position.set(want.x + q * sin(t * 71), want.y + q * sin(t * 93 + 1), want.z - punch * 0.4); cam.up.set(0, 1, 0); cam.lookAt(look); cam.rotateZ(r + q * 0.12 * sin(t * 60)); if (abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
    // --- Creatures
    foes.forEach((c, i) => { const f = p.foes[i], on = abs(f.d.s - s) < 50 && !(f.dead && f.t > 1.2); c.group.visible = on; if (!on) return; c.group.position.set(f.x, f.d.y + (f.u || 0), -f.s); c.group.rotation.set(0, f.yaw || 0, 0); c.pose(t, f, dt); });
    make.stage?.(scene);
    // --- Pleat, holding the last bridge in her beak
    bird.group.visible = s > END - 110; if (bird.group.visible) {
      const w = p.boss ? p.wind : null, k0 = p.boss && p.atk, wk = k0 ? (k0.t < k0.lead ? smooth(k0.t / k0.lead) : 0.2) : w && !w.charge ? w.time < w.lead - 0.32 ? smooth(w.time / (w.lead - 0.32)) : max(0, 1 - (w.time - w.lead + 0.32) * 3) : 0, ck = k0 ? +(k0.t > k0.lead && k0.t < k0.lead + 0.5) : w && !w.charge && w.time > w.lead - 0.32 && w.time < w.lead + 0.35 ? 1 : 0; birdE.warn += (wk - birdE.warn) * ease(14); birdE.cast += (ck - birdE.cast) * ease(18); birdE.freed += (p.lit - birdE.freed) * ease(3); birdE.pull += ((p.won ? 0 : 1 - 0.22 * p.lit) - birdE.pull) * ease(3); birdE.joy += (awake - birdE.joy) * ease(3); birdE.turn += (clamp((x - court.x) * 0.07, -0.4, 0.4) - birdE.turn) * ease(3); birdE.nod = 0.08 * sin(t * 0.9); bird.pose(t, birdE, dt); bird.group.updateMatrixWorld(true);
      if (bird.beak?.isObject3D) bird.beak.getWorldPosition(beak); else beak.set(court.x + birdE.turn * 2, court.y + 4.6, -(END + 7.6)); }
    gear.frame(p, dt, pos, hero, cam, bird.group.visible ? beak : null); fx.update(dt); world.frame(p, cam, scale, touch ? 95 : 130); skip = false;
  }
  function effect(name, p, d) {
    if (['wing', 'wave'].includes(name)) shake = max(shake, 0.7); if (name === 'dart') shake = max(shake, 0.32); if (name === 'boss' || name === 'catch') shake = max(shake, 0.8);
    if (name === 'land') hero.kickSquash(-5 * d); if (['jump', 'bounce', 'launch', 'float'].includes(name)) hero.kickSquash(3); if (['catch', 'spin', 'beat', 'panel', 'parry', 'launch'].includes(name)) hero.burst(0.6); if (name === 'morph' || name === 'float') hero.morph(); if (name === 'return' || name === 'reset') skip = true; if (name === 'hit' || name === 'hurt') hero.flash = 1.2;
    if (name === 'slam' && p.mode === 'gift') { shake = 1.15; hero.kickSquash(-10); hero.burst(1.5); } if (name === 'born') { shake = 0.6; hero.burst(1.4); } if (name === 'clasp') { shake = 0.5; hero.kickSquash(-3); } if (name === 'bloom') shake = 0.3;
    if (['foe:slam', 'foe:rip', 'foe:thud', 'foe:pop', 'foe:crack'].includes(name)) shake = max(shake, 0.6); if (['foe:bigfall', 'foe:fell', 'foe:coat'].includes(name)) shake = 1; if (['foe:hit', 'foe:cut', 'foe:bank', 'foe:spit', 'foe:gulp'].includes(name)) { shake = max(shake, 0.28); hero.kickSquash?.(name === 'foe:gulp' ? 5 : -4); }
    if (name === 'hurt' || name === 'hit' || name === 'lost') shake = max(shake, 0.6); if (['beat', 'burst', 'block', 'catch'].includes(name)) shake = max(shake, 0.4); if (name === 'gust') shake = max(shake, 0.45); if (name === 'panel' || name === 'crease') punch = 0.5;
    if (['clang', 'beat', 'dizzy', 'parry'].includes(name) && foes && d) { const c = foes[d.i]; if (c?.mat?.own?.uFlash) c.mat.own.uFlash.value = 1; } gear.effect(name, p, d);
  }
  const grade = { lift: [0.004, 0.002, 0.012], gain: [1.03, 1.01, 0.99], mood: [1.10, 0.20, 0.26], ray: [1.2, 0.95, 0.62], light: [-0.46, 0.44, -0.6], power: 0.35 };
  const dispose = () => { const seen = new Set(); scene.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) if (!seen.has(m)) { seen.add(m); m.dispose(); } o.shadow?.dispose?.(); o.dispose?.(); }); for (const k in paint) paint[k]?.isTexture && paint[k].dispose(); for (const k in paint.u) paint.u[k].value?.isTexture && paint.u[k].value.dispose(); env.dispose(); };
  const view = { push: 0 }; return Object.assign(view, { scene, cam, hero, fx, resize, frame, remember, effect, grade, dispose, paint, world, warm: () => renderer.compileAsync(scene, cam) });
}
