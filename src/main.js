import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Character, FORM, SKINS } from './character.js';
import { buildWorld, LEVELS, SECRETS } from './world.js';
import { createCombat } from './combat.js';
import { createCrucible } from './crucible.js';
import { Sfx } from './audio.js';
import { Fx } from './fx.js';
import { createProfiles, MAX_PROFILES, cleanName } from './profiles.js';
import { HALL } from './hub.js';

const V3 = THREE.Vector3;
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrapPi = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const params = new URLSearchParams(location.search);
const isTouch = matchMedia('(pointer: coarse)').matches;
if (isTouch) document.body.classList.add('touch');
const store = { get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} } };
const setLoad = (k, label) => { const b = $('load-bar'); if (b) b.style.transform = `scaleX(${k})`; if (label && $('load-label')) $('load-label').textContent = label; };
// Profiles. A sector opened directly by its address (?level=2) is played with a throw-away profile, so nothing is kept.
const profiles = createProfiles(store);
const testLevel = params.get('level');
const digits = (k) => Object.fromEntries((params.get(k) || '').split('').map(d => [d, true]));
if (testLevel !== null) profiles.guest({ done: digits('done'), seen: { ...digits('seen'), hall: !!params.get('seen') } });
let prof = profiles.active;
const keepRuns = () => !!prof && (!profiles.volatile || !!params.get('saves'));

// ------------------------------------------------------------------ renderer
const canvas = $('c');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
} catch (e) {
  $('nogl').hidden = false; $('loader').classList.add('done'); throw e;
}
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;

// Resolution: render at the screen's real pixel density (capped), with MSAA instead of a blur filter.
const dpr = window.devicePixelRatio || 1;
const quality = { mode: store.get('alloy-gfx') || 'auto', pr: 1, floor: 1, cubeFaces: isTouch ? 1 : 2 };
let fpsCap = store.get('alloy-fps') === '30' ? 30 : 60;
function applyQualityMode() {
  const px = window.innerWidth * window.innerHeight;
  const fit = (want, maxPx) => Math.max(Math.min(1, dpr), Math.min(want, Math.sqrt(maxPx / px)));
  if (quality.mode === 'sharp') { quality.pr = fit(Math.min(dpr, 3), 9e6); quality.floor = quality.pr; quality.cubeFaces = 2; }
  else if (quality.mode === 'fast') { quality.pr = fit(Math.min(dpr, 1.25), 2.2e6); quality.floor = Math.min(quality.pr, 0.8); quality.cubeFaces = 1; }
  else { quality.pr = fit(Math.min(dpr, 2), isTouch ? 3.2e6 : 6e6); quality.floor = Math.min(quality.pr, Math.max(1, quality.pr * 0.62)); quality.cubeFaces = isTouch ? 1 : 2; }
  if (params.get('pr')) { quality.pr = parseFloat(params.get('pr')); quality.floor = quality.pr; }
  quality.grass = quality.mode === 'fast' ? 0.45 : 1;
  if (typeof world !== 'undefined') world.setGrass(quality.grass);
}
applyQualityMode();

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x1a0d33, 0.0034);
const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 2000);
camera.layers.enable(2); // grass lives on layer 2, so the reflection probe skips it
scene.add(camera);

setLoad(0.15, 'Building the sector');
// Each sector is built into its own group, so one can be swapped for another without reloading the page.
const levelOf = (v) => v === '0' ? 0 : v === '2' ? 2 : v === '3' ? 3 : 1;
// where a profile left off: the sector it has a run going in, the hall once Sector 1 is done, otherwise the very start
const homeOf = (p) => !p ? 1 : p.at >= 1 && (p.at === 1 || p.done[p.at - 1]) && (p.runs[p.at] || !p.done[1]) ? p.at : p.done[1] ? 0 : 1;
let levelNo = testLevel !== null ? levelOf(testLevel) : homeOf(prof);
let worldRoot = new THREE.Group(); scene.add(worldRoot);
let world = buildWorld(worldRoot, { touch: isTouch, lowShadow: isTouch, level: levelNo });
world.setGrass(quality.grass);

// environment for the level's PBR materials (baked sky + soft lights)
let envRT = null;
function bakeEnv() {
  if (envRT) envRT.dispose();   // the whole target, not just its texture: disposing the texture alone frees nothing
  const skyLive = world.bakeSky(renderer, isTouch ? 512 : 1024);
  const envScene = new THREE.Scene(), tmp = [];
  const sph = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), skyLive); envScene.add(sph); tmp.push(sph.geometry);
  const add = (w, h, x, y, z, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); envScene.add(m); tmp.push(m.geometry, m.material); };
  if (world.level === 2) { add(30, 14, 20, 30, 18, new THREE.Color(2.3, 2.0, 1.6)); add(12, 26, -30, 12, -8, new THREE.Color(0.6, 0.9, 1.3)); add(16, 16, 8, -30, 10, new THREE.Color(0.42, 0.36, 0.3)); }
  else if (world.level === 3) { add(30, 14, 20, 30, 18, new THREE.Color(1.5, 1.75, 2.2)); add(12, 26, -30, 12, -8, new THREE.Color(0.4, 0.6, 1.15)); add(22, 22, 6, -30, 8, new THREE.Color(2.8, 0.85, 0.12)); add(10, 18, 30, -6, -14, new THREE.Color(2.0, 0.6, 0.1)); }
  else { add(30, 14, 20, 30, 18, new THREE.Color(2.2, 2.0, 1.9)); add(12, 26, -30, 12, -8, new THREE.Color(0.5, 1.0, 1.5)); add(16, 16, 8, -30, 10, new THREE.Color(0.5, 0.2, 0.6)); }
  const pm = new THREE.PMREMGenerator(renderer);
  envRT = pm.fromScene(envScene, 0, 0.1, 500); scene.environment = envRT.texture;
  pm.dispose(); for (const o of tmp) o.dispose();
}
bakeEnv();

// live reflection probe for the chrome: one or two cube faces are refreshed per frame
const cubeRT = new THREE.WebGLCubeRenderTarget(isTouch ? 128 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
const cubeCam = new THREE.CubeCamera(0.25, 1200, cubeRT);
cubeCam.layers.enable(1);
scene.add(cubeCam);
let cubeFace = 0, cubeInit = false;

const char = new Character(cubeRT.texture);
scene.add(char.group);

// The scene is drawn once into a 4x multisampled HDR target. The glow is built from the resolved picture and added in the
// same final pass that tone-maps to the screen: the stock pass instead blends the glow back into the multisampled buffer,
// which makes the GPU reload, rewrite and resolve every sample of the frame a second time for an identical result.
class GlowPass extends UnrealBloomPass {
  render(renderer, writeBuffer, readBuffer) {
    renderer.getClearColor(this._oldClearColor); this._oldClearAlpha = renderer.getClearAlpha();
    const oldAutoClear = renderer.autoClear; renderer.autoClear = false; renderer.setClearColor(this.clearColor, 0);
    const quad = this._fsQuad;
    this.highPassUniforms.tDiffuse.value = readBuffer.texture; this.highPassUniforms.luminosityThreshold.value = this.threshold;
    quad.material = this.materialHighPassFilter; renderer.setRenderTarget(this.renderTargetBright); renderer.clear(); quad.render(renderer);
    let input = this.renderTargetBright;
    for (let i = 0; i < this.nMips; i++) {
      const m = this.separableBlurMaterials[i]; quad.material = m;
      m.uniforms.colorTexture.value = input.texture; m.uniforms.direction.value = UnrealBloomPass.BlurDirectionX;
      renderer.setRenderTarget(this.renderTargetsHorizontal[i]); renderer.clear(); quad.render(renderer);
      m.uniforms.colorTexture.value = this.renderTargetsHorizontal[i].texture; m.uniforms.direction.value = UnrealBloomPass.BlurDirectionY;
      renderer.setRenderTarget(this.renderTargetsVertical[i]); renderer.clear(); quad.render(renderer);
      input = this.renderTargetsVertical[i];
    }
    const c = this.compositeMaterial; quad.material = c;
    c.uniforms.bloomStrength.value = this.strength; c.uniforms.bloomRadius.value = this.radius; c.uniforms.bloomTintColors.value = this.bloomTintColors;
    renderer.setRenderTarget(this.renderTargetsHorizontal[0]); renderer.clear(); quad.render(renderer);
    renderer.setClearColor(this._oldClearColor, this._oldClearAlpha); renderer.autoClear = oldAutoClear;
  }
}
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, resolveDepthBuffer: false }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new GlowPass(new THREE.Vector2(256, 256), 0.4, 0.5, 0.92);
composer.addPass(bloom);
const outPass = new OutputPass();
outPass.uniforms.tBloom = { value: bloom.renderTargetsHorizontal[0].texture };
outPass.material.fragmentShader = outPass.material.fragmentShader
  .replace('uniform sampler2D tDiffuse;', 'uniform sampler2D tDiffuse;\nuniform sampler2D tBloom;')
  .replace('gl_FragColor = texture2D( tDiffuse, vUv );', 'gl_FragColor = texture2D( tDiffuse, vUv );\ngl_FragColor.rgb += texture2D( tBloom, vUv ).rgb;');
if (!outPass.material.fragmentShader.includes('tBloom, vUv')) throw new Error('output pass shader changed');
composer.addPass(outPass);

let needResize = true;
function resize() {
  const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
  if (w < 2 || h < 2) return;
  renderer.setPixelRatio(quality.pr); renderer.setSize(w, h, false);
  composer.setPixelRatio(quality.pr); composer.setSize(w, h);
  camera.aspect = w / h; camera.fov = w < h ? 72 : 58; camera.updateProjectionMatrix();
}
window.addEventListener('resize', () => { if (quality.mode !== 'auto' || !adapted) applyQualityMode(); needResize = true; });
let adapted = false;

// beads knocked loose when hit
const MAXB = 16;
const beads = []; for (let i = 0; i < MAXB; i++) beads.push({ on: false, pos: new V3(), vel: new V3(), t: 0 });
const beadMesh = new THREE.InstancedMesh(world.dropGeo, world.beadMat, MAXB);
beadMesh.frustumCulled = false; beadMesh.castShadow = true; beadMesh.visible = false; scene.add(beadMesh);
let beadsOn = false;
const fx = new Fx(scene, world.haloTex, 420);
// cutscene props: a column of light and a fan of rays behind the hero
const cineBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.2, 16, 32, 1, true), new THREE.ShaderMaterial({
  uniforms: { uK: { value: 0 }, uCol: { value: new THREE.Color(1.0, 0.76, 0.38) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: `varying vec3 vN, vV; varying float vH; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; vH = uv.y; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `precision highp float; varying vec3 vN, vV; varying float vH; uniform float uK; uniform vec3 uCol;
void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float a = f * f * smoothstep(1.0, 0.3, vH) * (0.3 + 0.7 * smoothstep(0.0, 0.22, vH)) * uK; gl_FragColor = vec4(uCol * a, 1.0); }`,
}));
cineBeam.visible = false; cineBeam.frustumCulled = false; scene.add(cineBeam);
const cineRays = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d');
  let sd = 31; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  g.translate(256, 256);
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2 + rnd() * 0.12, w = 0.03 + rnd() * 0.07, len = 170 + rnd() * 85;
    const gr = g.createRadialGradient(0, 0, 20, 0, 0, len); gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * len, Math.sin(a - w) * len); g.lineTo(Math.cos(a + w) * len, Math.sin(a + w) * len); g.closePath(); g.fill();
  }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), color: new THREE.Color(1.3, 0.95, 0.45), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  sp.visible = false; sp.scale.setScalar(11); scene.add(sp); return sp;
})();

// ------------------------------------------------------------------ game state
const G = 26, MASS_MAX = 100, MASS_START = 20, FORGE_COST = 6, FORGE_BURN = 2.5, BOOST_COST = 4;
const FORMS = {
  [FORM.SOLID]: { r: 0.36, h: 1.55, speed: 7, accG: 70, accA: 30, jump: 9.6, step: 0.35 },
  [FORM.PUDDLE]: { r: 0.5, h: 0.22, speed: 6.2, accG: 18, accA: 10, jump: 0, step: 0.12 },
  [FORM.SPRING]: { r: 0.34, h: 1.5, speed: 4.2, accG: 40, accA: 22, jump: 17.2, step: 0.3 },
  [FORM.BALL]: { r: 0.46, h: 0.92, speed: isTouch ? 9 : 10.5, accG: isTouch ? 12 : 15, accA: 7, jump: 7.5, step: 0.3 },
  [FORM.INFLATE]: { r: 0.6, h: 1.9, speed: 8.5, accG: 14, accA: 14, jump: 0, step: 0.2 },
};
const FORM_INFO = {
  [FORM.PUDDLE]: { name: 'Liquid slide', short: isTouch ? 'Melt' : 'Slide', key: isTouch ? '' : 'SHIFT', tip: isTouch ? 'Hold MELT to flow under low gaps and drip through grates.' : 'Hold SHIFT (or press 1) to flow under low gaps and drip through grates.' },
  [FORM.SPRING]: { name: 'Spring', short: 'Spring', key: isTouch ? '' : '2', tip: isTouch ? 'Tap SPRING, then jump to launch sky-high.' : 'Press 2, then jump to launch sky-high.' },
  [FORM.BALL]: { name: 'Ball', short: 'Ball', key: isTouch ? '' : '3', tip: isTouch ? 'Tap BALL and roll downhill to build speed.' : 'Press 3 and roll downhill to build speed.' },
  [FORM.INFLATE]: { name: 'Forge inflation', short: 'Forge', key: isTouch ? '' : 'SPACE ×2', tip: isTouch ? `Jump, then tap JUMP again in mid-air. Costs ${FORGE_COST} mass and burns more while you float. Tap JUMP to let go.` : `Jump, then hold SPACE in mid-air. Costs ${FORGE_COST} mass and burns more while you float. SHIFT slams, E boosts.` },
};
const P = {
  pos: new V3(), vel: new V3(), yaw: Math.PI, form: FORM.SOLID, onGround: false, ground: null, groundVy: 0,
  coyote: 0, jumpBuf: 0, airTime: 0, roll: 0, phase: 0, jumping: false, dead: 0, wantSolid: false, inVent: false,
  checkpoint: 0, justJumped: false, deadKind: '', mass: MASS_START, invuln: 0, burn: 0, pour: null, plateT: 0, gateT: 0,
  slam: false, boostT: 0, boostFx: 0, idleT: 0, sealT: 0, duckT: 0, zip: false, hp: 3, full: false,
};
const unlocked = { [FORM.PUDDLE]: false, [FORM.SPRING]: false, [FORM.BALL]: false, [FORM.INFLATE]: false };
const ctl = { wx: 0, wz: 0, jumpHeld: false, latched: false };
const stats = { time: 0, cores: 0, deaths: 0, hits: 0 };
let hitStop = 0, lastDanger = false;
$('hurt').addEventListener('animationend', (e) => { if (e.animationName === 'hurtFlash') e.currentTarget.classList.remove('go'); });
const chimed = new Set();
let state = 'boot', settling = false;
let simT = 0, animT = 0, attract = 1;
const sfx = new Sfx();
let cols = world.colliders;
let combat = null, crucible = null;
// secrets and finishes belong to the profile, and are kept for good once earned
let damascus = false, gold = false;
const foundSecrets = new Set();
const L1_SECRETS = SECRETS[1](isTouch).map(sc => sc.id);   // the Star Gold finish belongs to Sector 1's secrets
const secretCount = () => world.secrets.filter(sc => sc.found).length;
const goldCount = () => L1_SECRETS.filter(id => foundSecrets.has(id)).length;
function loadProfileState() {
  foundSecrets.clear(); if (prof) for (const id of prof.secrets) foundSecrets.add(id);
  damascus = !!(prof && prof.damascus) || !!params.get('unlock'); gold = goldCount() === L1_SECRETS.length || !!params.get('unlock');
}
loadProfileState();

// ------------------------------------------------------------------ profiles: what a save holds, and picking a run back up
const CORES_OF = { 1: 6, 2: 11, 3: 6 };
const CORES_ALL = CORES_OF[1] + CORES_OF[2] + CORES_OF[3];
const coreTotal = (p) => !p ? 0 : [1, 2, 3].reduce((n, l) => n + Math.min(CORES_OF[l], (p.cores[l] || []).length), 0);
let storeOk = false; { store.set('alloy-probe', '1'); storeOk = store.get('alloy-probe') === '1'; }
// The run in the sector being played: written at the start, at every checkpoint, core, mould and power, and on the way out.
function saveRun() {
  if (!keepRuns() || !world.level || settling || (state !== 'play' && state !== 'pause' && state !== 'cine')) return;
  const cores = []; world.cores.forEach((c, i) => { if (c.taken) cores.push(i); });
  const forms = []; for (const k in unlocked) if (unlocked[k]) forms.push(+k);
  prof.runs[world.level] = { cp: P.checkpoint, cores, forms, mass: P.mass, time: Math.round(stats.time * 10) / 10, deaths: stats.deaths, hits: stats.hits,
    pow: powOwned(), fin: !!(world.finale && world.finale.done), plate: !!(world.level === 1 && world.plate && world.plate.pressed), t: Date.now() };
  prof.at = world.level; profiles.touch(prof);
}
// Put a freshly reset sector back the way a saved run left it. Every checkpoint lies past the gates before it, so what
// has to come back is what you carry (cores, shapes, the sector's power) and whatever was opened on the way there.
function applyRun(r) {
  const L = world.level;
  for (const i of r.cores) { const c = world.cores[i]; if (c && !c.taken) { c.taken = true; stats.cores++; } }
  world.setCores(stats.cores);
  for (const f of r.forms) if (f in unlocked) unlocked[f] = true;
  for (const m of world.molds) if (unlocked[m.form]) m.taken = true;
  if (r.pow && L === 2 && world.harness) { combat.owned = true; world.harness.taken = true; }
  if (r.pow && L === 3 && world.kiln) { crucible.owned = true; world.kiln.taken = true; }
  const cpi = clamp(r.cp, 0, world.checkpoints.length - 1), cp = world.checkpoints[cpi];
  world.checkpoints.forEach(o => o.active = false); cp.active = true; P.checkpoint = cpi;
  if (cpi > 0) {
    for (const b of world.barriers || []) if (b.pos.z > cp.pos.z + 1.5) { b.broken = true; b.c.off = true; }
    for (const d of world.doors || []) if (d.z > cp.pos.z + 1.5) { d.open = true; d.k = 1; }
  }
  if (r.fin && world.finale) { world.finale.done = true; const b = world.finale.barrier; if (b) { b.broken = true; b.c.off = true; } }
  if (r.plate && L === 1 && world.plate) { world.plate.pressed = true; world.plate.k = 1; world.bridge.k = 1; }
  stats.time = r.time; stats.deaths = r.deaths; stats.hits = r.hits; P.mass = clamp(Math.max(r.mass, MASS_START), 0, MASS_MAX);
  if (stats.cores >= world.coresNeeded && (!world.finale || world.finale.done)) world.portal.open = true;
  respawn(); P.invuln = 0;
}
// A sector finished: it counts for good, and the run that got there is cleared. Says whether this was the first time.
function recordWin() {
  const L = world.level; if (!prof || !L) return false;
  const first = !prof.done[L]; prof.done[L] = true;
  if (!(prof.best[L] > 0) || stats.time < prof.best[L]) prof.best[L] = Math.round(stats.time * 10) / 10;
  const got = new Set(prof.cores[L] || []); world.cores.forEach((c, i) => { if (c.taken) got.add(i); }); prof.cores[L] = [...got].sort((a, b) => a - b);
  delete prof.runs[L]; prof.at = 0; profiles.touch(prof); profiles.flush();
  return first;
}
addEventListener('pagehide', () => { saveRun(); profiles.flush(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { saveRun(); profiles.flush(); } });

// ------------------------------------------------------------------ the Quicksilver Hall: which mirrors are open, and stepping through
const hall = { near: 0, bounceT: 0, wait: 0, queue: [] };
let arriveFrom = 0;
const hallOpen = (n) => n === 1 || (n >= 2 && n <= 3 && (!!params.get('unlock') || !!(prof && prof.done[n - 1])));
const hallRun = (n) => { const r = prof && keepRuns() ? prof.runs[n] : null; return r && (r.cp > 0 || r.cores.length) ? r : null; };
function hallLabels() {
  const H = world.hub; if (!H) return;
  for (const pt of H.portals) {
    const n = pt.n;
    if (pt.mould) { H.label(n, 'STILL IN THE MOULD', 'A NEW SECTOR IS BEING CAST'); continue; }
    const run = hallRun(n), got = prof && prof.cores[n] ? prof.cores[n].length : 0;
    if (!hallOpen(n) || hall.queue.includes(n)) H.label(n, 'SEALED', `FINISH SECTOR ${n - 1} TO MELT THE SEAL`);
    else if (prof && prof.done[n]) H.label(n, `CLEARED · BEST ${fmtTime(prof.best[n] || 0)}`, `CORES ${got} / ${CORES_OF[n]}${run ? ' · RUN IN PROGRESS' : ''}`);
    else if (run) H.label(n, 'IN PROGRESS', `CHECKPOINT ${run.cp} · ${run.cores.length} ${run.cores.length === 1 ? 'CORE' : 'CORES'} IN HAND`);
    else H.label(n, 'OPEN', 'STEP INTO THE MIRROR');
  }
}
// Called as play begins in the hall: set every ring, and if you have just come out of a sector, arrive through its mirror.
function hallDress() {
  const H = world.hub; hall.queue.length = 0; hall.near = 0; hall.bounceT = 0; hall.wait = 0;
  for (const pt of H.portals) {
    if (pt.mould) continue;
    const open = hallOpen(pt.n), fresh = open && pt.n > 1 && !!prof && !prof.seen[pt.n] && !params.get('unlock');
    H.set(pt.n, open && !fresh); if (fresh) hall.queue.push(pt.n);
  }
  hallLabels();
}
function enterHall() {
  const H = world.hub; hallDress(); updateHud();
  const pt = H.portals[arriveFrom - 1]; arriveFrom = 0;
  if (pt) {   // out through the mirror you went in by, with the camera waiting on the far side
    P.pos.set(pt.x + pt.nx * 0.85, 0.5, pt.z + pt.nz * 0.85); P.vel.set(pt.nx * 4.6, 4.4, pt.nz * 4.6); P.yaw = Math.atan2(pt.nx, pt.nz); P.onGround = false; P.ground = null;
    cam.yaw = P.yaw; cam.pitch = 0.2; cam.target.copy(P.pos).y += 1.2;
    H.ripple(pt.n); sfx.arrive(); char.flash = 0.9; char.burst(1);
    fx.burst(pt.x + pt.nx * 0.3, HALL.RY - 0.6, pt.z + pt.nz * 0.3, 26, 4.5, 0.7, 0.2, pt.col.r, pt.col.g, pt.col.b, { grav: 6, drag: 1.4 });
  } else { P.yaw = Math.PI; cam.yaw = 0; }
  if (prof && !prof.seen.hall) { prof.seen.hall = true; profiles.touch(prof); banner('The Quicksilver Hall', 'Step into an open mirror. Finishing a sector melts the next seal.'); }
  if (hall.queue.length) hall.wait = pt ? 1.25 : 0.8;
}
function hallStep(dt, F) {
  const H = world.hub, p = P.pos, v = P.vel;
  // the rail round the rim, and a soft ceiling under the dome
  const d = Math.hypot(p.x, p.z), lim = H.R - F.r;
  if (d > lim) { const nx = p.x / d, nz = p.z / d, vn = v.x * nx + v.z * nz; p.x = nx * lim; p.z = nz * lim; if (vn > 0) { const k = P.form === FORM.BALL ? 1.35 : 1; v.x -= nx * vn * k; v.z -= nz * vn * k; } }
  if (p.y > 8.5 && v.y > 0) v.y -= v.y * Math.min(1, dt * 6);
  if (P.mass !== MASS_START) { P.mass = MASS_START; updateHud(); }
  hall.bounceT -= dt;
  if (hall.wait > 0) { hall.wait -= dt; if (hall.wait <= 0) { if (P.onGround && hall.queue.length) { startUnseal(hall.queue.shift()); return; } hall.wait = hall.queue.length ? 0.05 : 0; } }
  let near = 0, best = 5.4; const cy = p.y + F.h * 0.5;
  for (const pt of H.portals) {
    const dx = p.x - pt.x, dz = p.z - pt.z, along = dx * pt.nx + dz * pt.nz, side = dx * pt.nz - dz * pt.nx, dd = Math.hypot(dx, dz);
    if (dd < best && along > -0.6) { best = dd; near = pt.n; }
    if (Math.abs(along) >= 0.5 || Math.hypot(side, cy - HALL.RY) >= HALL.RR - 0.12 || hall.bounceT > 0) continue;
    const sd = along >= 0 ? 1 : -1;
    if (pt.open && pt.anim < 0 && !pt.mould) { enterPortal(pt, sd); return; }
    if (hall.queue.includes(pt.n)) continue;
    // sealed, or still a mould: it rings like an anvil and throws you back
    hall.bounceT = 0.5;
    p.x = pt.x + side * pt.nz + pt.nx * sd * 0.62; p.z = pt.z - side * pt.nx + pt.nz * sd * 0.62;
    v.x = pt.nx * sd * 6.5; v.z = pt.nz * sd * 6.5; v.y = Math.max(v.y, 3.4); P.onGround = false; P.ground = null;
    sfx.sealed(); char.kickSquash(4); cam.shake = Math.max(cam.shake, 0.18);
    fx.burst(p.x - pt.nx * sd * 0.5, cy, p.z - pt.nz * sd * 0.5, 14, 4, 0.4, 0.16, 2.6, 1.6, 0.6, { grav: 9, drag: 1.5 });
    hint(pt.mould ? 'Still in the mould · a new sector is being cast' : `Sealed · finish Sector ${pt.n - 1} to melt it`);
  }
  hall.near = near;
}
// Stepping into an open mirror: you are drawn up into the middle of it, the metal closes over you, and the sector loads.
function enterPortal(pt, sd) {
  state = 'cine'; cine = { hall: 'in', t: 0, pt, n: pt.n, sd, x0: P.pos.x, y0: P.pos.y, z0: P.pos.z, tok: ++cineTok, gone: false, go: false };
  if (P.form !== FORM.SOLID) setForm(FORM.SOLID, true);
  P.vel.set(0, 0, 0); P.slam = false; P.boostT = 0; P.boostFx = 0; P.pour = null; P.jumpBuf = 0; P.jumping = false; P.onGround = false; P.ground = null; ctl.jumpHeld = false; ctl.latched = false;
  show('touch', false); $('banner').classList.remove('show'); bannerT = 0;
  sfx.portalIn(); world.hub.ripple(pt.n); char.flash = 0.8;
}
// The show when a seal melts: quicksilver runs down the channel, the iron cross spins off, the crust burns away from the middle.
function startUnseal(n) {
  const pt = world.hub.portals[n - 1];
  state = 'cine'; cine = { hall: 'unseal', t: 0, pt, n, tok: ++cineTok, dur: world.hub.unsealT + 1.7 };
  if (P.form !== FORM.SOLID) setForm(FORM.SOLID, true);
  P.vel.set(0, 0, 0); P.jumpBuf = 0; P.jumping = false; ctl.jumpHeld = false; ctl.latched = false;
  show('hud', false); show('touch', false);
  $('cine-kicker').textContent = 'Seal melted'; $('cine-title').textContent = `Sector ${n}`; $('cine-sub').textContent = `${pt.name} is open · step into its mirror`;
  $('cine-skip').textContent = isTouch ? 'Tap to skip' : 'Space to skip';
  const el = $('cine'); el.classList.remove('on', 'title', 'skip'); show('cine', true); void el.offsetWidth; el.classList.add('on');
  world.hub.unseal(n); sfx.unseal(); sfx.duck(3.8);
}
function updateHallCine(dt) {
  const c = cine, t0 = c.t; c.t += dt; const t = c.t, pt = c.pt, at = (q) => t0 < q && t >= q;
  if (c.hall === 'in') {
    const u = ease(t / 0.55), tx = pt.x - pt.nx * c.sd * 1.0, tz = pt.z - pt.nz * c.sd * 1.0;
    P.pos.set(lerp(c.x0, tx, u), lerp(c.y0, HALL.RY - 0.85, u) + 0.45 * Math.sin(Math.PI * clamp(t / 0.55, 0, 1)), lerp(c.z0, tz, u));
    P.yaw = Math.atan2(-pt.nx * c.sd, -pt.nz * c.sd); P.vel.set(-pt.nx * c.sd * 3, 2.5 * (1 - u), -pt.nz * c.sd * 3); P.onGround = false;
    if (!c.gone && t >= 0.24) { c.gone = true; world.hub.ripple(pt.n); char.burst(1.4); fx.burst(pt.x, HALL.RY, pt.z, 30, 5, 0.6, 0.2, pt.col.r, pt.col.g, pt.col.b, { drag: 2 }); $('fade').classList.add('on'); }
    if (!c.go && t >= 0.62) { c.go = true; switchLevel(pt.n, true); }
    return;
  }
  const D = c.dur;
  if (at(0.7)) $('cine').classList.add('skip');
  if (at(2.35)) {
    $('cine').classList.add('title'); const fl = $('cine-flash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go'); cam.shake = 0.3; char.flash = 0.7; hallLabels();
    fx.burst(pt.x + pt.nx * 0.3, HALL.RY, pt.z + pt.nz * 0.3, 40, 7, 1.1, 0.26, pt.col.r, pt.col.g, pt.col.b, { grav: 6, drag: 1.2, up: 2 });
    fx.burst(pt.x + pt.nx * 0.3, HALL.RY, pt.z + pt.nz * 0.3, 18, 5, 0.9, 0.22, 2.6, 2.3, 1.8, { grav: 8, drag: 1.4, up: 3 });
  }
  P.yaw += wrapPi(Math.atan2(pt.x - P.pos.x, pt.z - P.pos.z) - P.yaw) * Math.min(1, dt * 5); P.vel.set(0, 0, 0);
  // camera: square on to the ring from a little to one side, drifting in
  const port = camera.aspect < 1 ? 1.5 : 1, dist = (10.8 - 1.3 * ease(t / D)) * port, sx = 1.7 * (pt.x * P.pos.z - pt.z * P.pos.x > 0 ? 1 : -1);
  camBlend.cp.set(pt.x + pt.nx * dist + pt.nz * sx, 2.4, pt.z + pt.nz * dist - pt.nx * sx); camBlend.cl.set(pt.x, HALL.RY - 0.7, pt.z);
  camBlend.k = ease(t / 0.9) * (1 - ease((t - (D - 0.75)) / 0.75)); cam.manualT = 0;
  if (at(D - 0.75)) $('cine').classList.remove('on', 'title', 'skip');
  if (t >= D) endHallCine(false);
}
function endHallCine(skipped) {
  const c = cine; if (!c) return;
  if (c.hall === 'in') { if (!c.go) { c.go = true; $('fade').classList.add('on'); switchLevel(c.pt.n, true); } return; }
  cine = null; state = 'play';
  world.hub.set(c.n, true); if (prof) prof.seen[c.n] = true;
  if (skipped) { for (const n of hall.queue) { world.hub.set(n, true); if (prof) prof.seen[n] = true; } hall.queue.length = 0; }
  if (prof) profiles.touch(prof);
  hallLabels();
  const el = $('cine'); el.classList.remove('on', 'title', 'skip'); const tok = c.tok; setTimeout(() => { if (!cine && cineTok === tok) show('cine', false); }, 650);
  show('hud', true); show('touch', true);
  ctl.jumpHeld = false; ctl.latched = false; acc = 0; prevVel.set(0, 0, 0); cam.manualT = 0;
  if (hall.queue.length) hall.wait = 0.9;
}
function toHall() { sfx.ui(); switchLevel(0, true, { from: world.level }); }

// ------------------------------------------------------------------ profiles: the "who's playing?" screen
let profOpen = false, profAsk = '', profNew = false;
const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };
function profLine(p) {
  const run = p.at >= 1 ? p.runs[p.at] : null, n = [1, 2, 3].filter(l => p.done[l]).length;
  const where = run && (run.cp > 0 || run.cores.length || n) ? `Sector ${p.at}, checkpoint ${run.cp}` : n === 3 ? 'All three sectors cleared' : n ? `In the Hall, ${n} of 3 cleared` : 'New game';
  return n || coreTotal(p) ? `${where} · ${coreTotal(p)} / ${CORES_ALL} cores` : where;
}
function renderProfiles() {
  const box = $('prof-list'), old = $('prof-input'), typed = old ? old.value : '', had = !!old && document.activeElement === old;
  box.textContent = '';
  const list = profiles.list;
  for (const p of list) {   // names come from saved data: they are only ever set as text
    const slot = mk('div', 'slot');
    if (profAsk === p.id) {
      slot.classList.add('ask');
      const y = mk('button', 'btn warn', 'Melt it down'), n = mk('button', 'btn', 'Keep');
      y.addEventListener('click', () => { sfx.ui(); profAsk = ''; profiles.remove(p.id); });
      n.addEventListener('click', () => { sfx.ui(); profAsk = ''; renderProfiles(); });
      slot.append(mk('span', '', `Melt down ${p.name}? Its progress is lost for good.`), y, n);
    } else {
      const b = mk('button', 'ingot' + (prof && prof.id === p.id ? ' on' : '')), main = mk('span', 'ingot-main'), pips = mk('span', 'pips');
      main.append(mk('div', 'ingot-name', p.name), mk('div', 'ingot-info', profLine(p)));
      for (const l of [1, 2, 3]) pips.append(mk('i', p.done[l] ? 'done' : l === 1 || p.done[l - 1] ? 'open' : ''));
      pips.setAttribute('aria-hidden', 'true'); b.append(main, pips); b.setAttribute('aria-label', `Play as ${p.name}. ${profLine(p)}`);
      b.addEventListener('click', () => { sfx.unlock(); sfx.slotPick(); profiles.select(p.id); useProfile(); });
      const m = mk('button', 'melt', '×'); m.title = 'Delete this profile'; m.setAttribute('aria-label', `Delete profile ${p.name}`);
      m.addEventListener('click', () => { sfx.ui(); profAsk = p.id; profNew = false; renderProfiles(); });
      slot.append(b, m);
    }
    box.append(slot);
  }
  if (list.length < MAX_PROFILES) {
    const slot = mk('div', 'slot');
    if (profNew || (!list.length && profiles.cloud.state !== 'wait')) {
      slot.classList.add('new');
      const inp = mk('input'); inp.id = 'prof-input'; inp.type = 'text'; inp.maxLength = 12; inp.placeholder = 'Name your ingot'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.setAttribute('autocapitalize', 'characters'); inp.setAttribute('aria-label', 'Profile name, up to 12 characters'); inp.value = typed;
      const ok = mk('button', 'btn primary', 'Stamp it'); ok.addEventListener('click', makeProfile);
      slot.append(inp, ok);
      if (list.length) { const no = mk('button', 'btn', 'Cancel'); no.addEventListener('click', () => { sfx.ui(); profNew = false; renderProfiles(); }); slot.append(no); }
      box.append(slot); if (had) inp.focus();
    } else {
      const b = mk('button', 'ingot empty', '+ New profile');
      b.addEventListener('click', () => { sfx.unlock(); sfx.ui(); profNew = true; profAsk = ''; renderProfiles(); const i = $('prof-input'); if (i) i.focus(); });
      slot.append(b); box.append(slot);
    }
  }
  const st = profiles.cloud.state;
  $('prof-sync').textContent = st === 'on' ? 'Saved in this browser and in your Claude account, so your profiles follow you to other devices.' : st === 'wait' ? (list.length ? 'Saved in this browser. Checking your Claude account…' : 'Looking for profiles saved in your Claude account…') : storeOk ? 'Saved in this browser.' : 'This browser is not keeping saved data, so progress will only last until the page is closed.';
  $('prof-close').hidden = !prof;
}
function openProfiles() { profOpen = true; profAsk = ''; profNew = false; show('title', false); renderProfiles(); show('profiles', true); }
// leave the screen; moved: the profile in play has changed, so go to wherever that profile left off
function closeProfiles(moved) {
  profOpen = false; show('profiles', false);
  if (!prof) { openProfiles(); return; }
  if (moved) {
    const home = homeOf(prof);
    if (home !== world.level) { switchLevel(home, false); return; }
    resetGame();
  }
  refreshTitle(); refreshSecrets(); show('title', true);
}
function useProfile() {
  prof = profiles.active; profAsk = ''; profNew = false;
  loadProfileState(); wearProfileSkin();
  for (const sc of world.secrets) sc.found = foundSecrets.has(sc.id);
  closeProfiles(true);
}
function makeProfile() {
  const inp = $('prof-input'); if (!inp || profiles.list.length >= MAX_PROFILES) return;
  sfx.unlock();
  if (!cleanName(inp.value)) { inp.classList.remove('bad'); void inp.offsetWidth; inp.classList.add('bad'); sfx.deny(); inp.focus(); return; }
  profiles.create(inp.value); inp.value = ''; inp.blur(); sfx.stamp(); useProfile();
}
function refreshTitle() {
  const r = prof && keepRuns() && world.level ? prof.runs[world.level] : null;
  $('btn-play').textContent = !prof ? 'Choose a profile' : world.hub ? 'Enter the Hall' : r && (r.cp > 0 || r.cores.length) ? 'Continue' : 'Play';
  $('btn-profile').hidden = profiles.volatile;
  $('prof-name').textContent = prof ? prof.name : 'No profile'; $('prof-info').textContent = prof ? profLine(prof) : 'Pick who is playing';
  $('btn-hall').hidden = !!world.hub || !(prof && (prof.done[1] || params.get('unlock')));
}
$('prof-close').addEventListener('click', () => { sfx.ui(); closeProfiles(false); });
// the account's copy has answered, or the list changed
profiles.onChange((why) => {
  const a = profiles.active;
  if (a) prof = a; else if (state === 'title' || profOpen) prof = null;
  if (why === 'merge') { loadProfileState(); refreshSkins(); if (world.hub && state === 'play') { hallLabels(); updateHud(); } }
  if (profOpen) { renderProfiles(); return; }
  if (state !== 'title' || switching) return;
  if (!prof) { openProfiles(); return; }
  if (why === 'merge' && homeOf(prof) !== world.level) { wearProfileSkin(); switchLevel(homeOf(prof), false); return; }
  refreshTitle();
});
function secret(id) {
  const sc = world.secrets.find(q => q.id === id); if (!sc || sc.found || state !== 'play') return;
  sc.found = true; foundSecrets.add(id); if (prof) { prof.secrets = [...foundSecrets]; profiles.touch(prof); }
  const n = secretCount(), all = n === world.secrets.length;
  sfx.secret(); char.flash = 0.6;
  fx.burst(P.pos.x, P.pos.y + 1.2, P.pos.z, 34, 5, 1.1, 0.34, 2.2, 1.5, 0.4, { grav: 6, drag: 1.2, up: 3 });
  fx.burst(P.pos.x, P.pos.y + 1.2, P.pos.z, 16, 4, 1.0, 0.3, 0.5, 1.6, 2.2, { grav: 5, drag: 1.2, up: 3 });
  const forged = world.level === 1 && all && !gold; if (forged) { gold = true; refreshSkins(); }
  banner(`Secret · ${sc.name}`, all ? (world.level === 1 ? 'Every secret found. The Star Gold finish is forged: pick it on the pause screen.' : world.level === 3 ? 'Every secret in the Crucible found.' : 'Every secret in the Chime-Spires found.') : `${n} of ${world.secrets.length} secrets found`);
  refreshSecrets();
}

const skip = (c) => c.off || (c.grate && P.form === FORM.PUDDLE);
const topAt = (c, z) => c.type === 'ramp' ? c.y0 + (c.y1 - c.y0) * clamp((z - c.z0) / (c.z1 - c.z0), 0, 1) : c.max.y;
const outside = (c, x, z, r) => c.type === 'cyl' ? Math.hypot(x - c.x, z - c.z) >= c.r + r : (x + r <= c.min.x || x - r >= c.max.x || z + r <= c.min.z || z - r >= c.max.z);
function groundAt(x, z, y) {
  let g = -1e9;
  for (const c of cols) { if (c.off || c.grate || outside(c, x, z, 0)) continue; const top = topAt(c, z); if (top <= y + 0.35 && top > g) g = top; }
  return g;
}

function addMass(n) {
  const m = clamp(P.mass + n, 0, MASS_MAX); if (m === P.mass) return; P.mass = m; updateHud();
  if (n > 0) { const v = $('vial'); v.classList.remove('pop'); void v.offsetWidth; v.classList.add('pop'); }
}
function canFit(form) {
  const F = FORMS[form], r = Math.min(F.r, FORMS[P.form].r) * 0.85, p = P.pos;
  for (const c of cols) {
    if (c.off || c.type === 'ramp' || (c.grate && form === FORM.PUDDLE)) continue;
    if (outside(c, p.x, p.z, r)) continue;
    if (p.y + F.h > c.min.y + 0.02 && p.y + 0.3 < c.max.y) return false;
  }
  return true;
}
function setForm(f, force) {
  if (P.form === f) return true;
  if (P.pour && !force) return false;
  if (!force && !canFit(f)) return false;
  const prev = P.form; P.form = f;
  if (prev === FORM.INFLATE && ctl.latched) { ctl.latched = false; ctl.jumpHeld = false; }
  if (f !== FORM.SOLID) P.slam = false;
  if (f === FORM.INFLATE || prev === FORM.INFLATE) { char.burst(0.8); char.kSmooth = 0.3; char.heat = 0.6; } else char.morph();
  char.kickSquash(f === FORM.SOLID ? 3 : -2.5);
  if (f === FORM.INFLATE) sfx.inflate(); else if (prev === FORM.INFLATE) sfx.deflate(); else if (f === FORM.SOLID) sfx.unmorph(); else sfx.morph();
  P.wantSolid = false;
  refreshForms();
  return true;
}
function requestForm(f) {
  if (state !== 'play' || P.dead > 0) return;
  if (!unlocked[f]) { hint(`${FORM_INFO[f].name} is still locked`); sfx.deny(); return; }
  if (f === FORM.INFLATE) { if (P.form === FORM.INFLATE) boost(); else hint(FORM_INFO[f].tip); return; }
  if (P.form === FORM.INFLATE) { if (f === FORM.PUDDLE) slam(); return; }
  if (P.form === f) { if (!setForm(FORM.SOLID)) { hint('No room to re-form here'); sfx.deny(); } }
  else if (!setForm(f)) { hint('No room to change shape here'); sfx.deny(); }
}
function pressJump() {
  if (state !== 'play' || P.dead > 0) return;
  if (combat.onJump()) { ctl.jumpHeld = true; return; }
  ctl.jumpHeld = true; P.jumpBuf = 0.13;
  if (!P.onGround && P.coyote <= 0 && unlocked[FORM.INFLATE] && P.form !== FORM.PUDDLE && P.form !== FORM.INFLATE && !P.pour) {
    const cost = world.level === 3 || world.level === 0 ? 0 : FORGE_COST;   // in the Crucible the pack has no fuel of its own: it only glides, unless the air is rising and you are white-hot
    if (P.mass < cost) { hint(`The Forge needs ${FORGE_COST} mass`); sfx.deny(); }
    else if (setForm(FORM.INFLATE)) { addMass(-cost); P.burn = 0; P.jumpBuf = 0; P.vel.y = clamp(P.vel.y, 1.5, 4); }
  }
}
function releaseJump() { ctl.jumpHeld = false; }
// Forge inflation extras: SLAM drops out of the float like an anvil, BOOST spends mass on a burst of thrust.
function slam() {
  if (state !== 'play' || P.dead > 0 || P.form !== FORM.INFLATE) return false;
  setForm(FORM.SOLID, true); P.slam = true; P.vel.x *= 0.25; P.vel.z *= 0.25; P.vel.y = -20; ctl.jumpHeld = false; P.jumping = false; char.heat = 1; sfx.slamDrop();
  return true;
}
function boost() {
  if (world.level === 3) { crucible.heatDown(); return; }
  if (state !== 'play' || P.dead > 0 || P.form !== FORM.INFLATE || P.boostT > 0) return;
  if (P.mass < BOOST_COST) { hint(`Boost needs ${BOOST_COST} mass`); sfx.deny(); return; }
  addMass(-BOOST_COST); P.boostT = 0.85; P.boostFx = 1;
  let dx = ctl.wx, dz = ctl.wz; const l = Math.hypot(dx, dz);
  if (l > 0.2) { dx /= l; dz /= l; } else { dx = Math.sin(P.yaw); dz = Math.cos(P.yaw); }
  P.vel.x = dx * 17; P.vel.z = dz * 17; P.vel.y = Math.max(P.vel.y, 3.2); P.yaw = Math.atan2(dx, dz);
  sfx.boost(); char.kickSquash(3);
  fx.burst(P.pos.x - dx * 0.6, P.pos.y + 1.2, P.pos.z - dz * 0.6, 22, 5, 0.5, 0.4, 2.6, 1.0, 0.2, { drag: 2.5 });
}

function respawn() {
  const cp = world.checkpoints[P.checkpoint];
  P.pos.copy(cp.pos); P.vel.set(0, 0, 0); P.yaw = Math.PI; P.form = FORM.SOLID; P.onGround = false; P.ground = null;
  P.dead = 0; P.wantSolid = false; P.roll = 0; P.jumpBuf = 0; P.pour = null; P.invuln = 1.2; P.slam = false; P.idleT = 0; ctl.latched = false;
  cam.yaw = 0; cam.pitch = 0.3; cam.manualT = 0;
  cam.target.copy(P.pos).y += 1.2;
  const full = P.full; P.full = false; if (full) P.hp = world.hpMax || 0;
  combat.respawn(full); crucible.respawn(full); P.launchT = 0;
  char.burst(1.2); char.flash = 0.8; refreshForms(); updateHud();
  if (full) hint(world.level === 3 ? 'Re-forged at the last checkpoint · the slag-gobs are back too' : 'Re-forged at the last checkpoint · the chimebacks are back too');
}
function die(kind) {
  if (P.dead > 0 || state !== 'play') return;
  P.dead = 0.75; P.deadKind = kind; stats.deaths++; P.pour = null; P.slam = false;
  if (world.tipBump) world.tipBump(P.pos, 5);   // falling at the same spot brings its tip up sooner
  if (kind === 'melt') { P.dead = 1.25; P.full = true; sfx.meltdown(); char.flash = 1; P.form = FORM.PUDDLE; char.burst(2.2); P.vel.set(0, 0, 0); cam.shake = Math.max(cam.shake, 0.5); fx.burst(P.pos.x, P.pos.y + 0.5, P.pos.z, 30, 5, 0.9, 0.3, 2.6, 1.2, 0.5, { grav: 9, up: 4, drag: 1 }); }
  else if (kind === 'zap') { sfx.zap(); char.flash = 1; P.form = FORM.PUDDLE; char.burst(1.6); P.vel.set(0, 0, 0); P.mass = Math.max(P.mass, 10); }
  else { sfx.die(); P.mass = Math.max(0, P.mass - 5); if (world.level === 2 && kind === 'fall') { sfx.splash(1.6); fx.burst(P.pos.x, world.killY + 0.2, P.pos.z, 26, 6, 0.8, 0.4, 0.8, 1.0, 1.1, { grav: 9, up: 5, a: 0.7 }); }
    if (world.level === 3 && kind === 'fall' && P.pos.y < world.killY + 3) { if (sfx.lava) sfx.lava(); cam.shake = Math.max(cam.shake, 0.3); fx.burst(P.pos.x, world.killY, P.pos.z, 30, 7, 1.0, 0.42, 3.2, 1.3, 0.2, { grav: 10, up: 7 }); fx.burst(P.pos.x, world.killY + 0.4, P.pos.z, 12, 2, 1.4, 0.8, 0.5, 0.4, 0.4, { grav: -2, drag: 1, a: 0.3, grow: 2 }); } }
  $('fade').classList.add('on');
}
function hurt(nx, nz) {
  if (P.invuln > 0 || P.dead > 0) return;
  if (combat.absorb(nx, nz)) return;
  const cells = !!world.hpMax;
  if (!cells && P.mass <= 0) { die('zap'); return; }
  const n = Math.min(P.mass, cells ? 6 : 12); stats.hits++; if (world.tipBump) world.tipBump(P.pos, 2.5);
  let k = 0;
  for (const b of beads) {
    if (b.on || k >= n) continue; const an = Math.random() * 6.283, sp = 1.0 + Math.random() * 2.2;
    b.on = true; b.t = 0; b.pos.set(P.pos.x, P.pos.y + 0.8, P.pos.z); b.vel.set(Math.cos(an) * sp + nx * 3, 6 + Math.random() * 4.5, Math.sin(an) * sp + nz * 3); k++;
  }
  addMass(-n);
  if (P.form === FORM.INFLATE) setForm(FORM.SOLID, true);
  P.slam = false;
  if (cells) {   // Sector 2: every hit cracks a temper cell; lose the last and it is back to the checkpoint
    P.hp--; hitStop = 0.07; cam.shake = Math.max(cam.shake, 0.4); const el = $('hurt'); el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
    if (P.hp <= 0) { updateHud(); die('melt'); return; }
    P.vel.set(nx * 7, 7, nz * 7); P.onGround = false; P.ground = null; P.jumping = false; P.invuln = 1.9;
    char.flash = 0.9; char.burst(1.4); sfx.cellLost(P.hp); updateHud();
    hint(P.hp === 1 ? 'One temper cell left · one more hit melts you down' : `Temper cracked · ${P.hp} cells left`);
    return;
  }
  P.vel.set(nx * 8, 7.5, nz * 8); P.onGround = false; P.ground = null; P.jumping = false; P.invuln = 1.8;
  char.flash = 0.9; char.burst(1.4); sfx.hurt();
  hint(`Lost ${n} mass · scoop the beads back up`);
}
function heal(n) {
  if (!world.hpMax || P.hp >= world.hpMax) return false;
  P.hp = Math.min(world.hpMax, P.hp + n); sfx.heal(); char.flash = 0.5; updateHud(); hint(P.hp === world.hpMax ? 'Temper restored' : 'Temper mended · one cell back'); return true;
}
function checkPortal(how) {
  if (world.portal.open || stats.cores < world.coresNeeded) return false;
  if (world.finale && !world.finale.done) return false;
  world.portal.open = true; sfx.gate();
  if (how !== 'finale') banner(`Alloy Core ${stats.cores} / ${world.cores.length}`, world.level === 3 ? (stats.cores < world.cores.length ? `The sector gate is unlocking. ${world.cores.length - stats.cores} more ${world.cores.length - stats.cores === 1 ? 'is' : 'are'} still out there.` : 'The sector gate is unlocking. That is every core in the Crucible.') : 'The sector gate is unlocking. Extra cores earn a new metal finish.');
  return true;
}
function resetGame() {
  world.reset(); combat.reset(); crucible.reset(); P.ventV = 0; P.launchT = 0; P.hot = false;
  if (cine) { cine = null; show('cine', false); for (const sg of world.signs) sg.mesh.visible = true; } world.signsOff = false; camBlend.k = 0; cineBeam.visible = false; cineRays.visible = false;
  for (const k in unlocked) unlocked[k] = !!params.get('unlock');
  if (world.level === 2) { // the three shapes come along from Sector 1; the Forge pack stays behind, and the harness waits at its shrine
    unlocked[FORM.PUDDLE] = unlocked[FORM.SPRING] = unlocked[FORM.BALL] = true; unlocked[FORM.INFLATE] = false;
    if (params.get('unlock')) { combat.owned = true; world.harness.taken = true; }
  }
  if (world.level === 3) { // every shape comes along, the Forge pack included; the Kiln Heart waits on its hearth
    for (const k in unlocked) unlocked[k] = true;
    if (params.get('unlock')) { crucible.owned = true; world.kiln.taken = true; }
  }
  if (world.level === 0) for (const k in unlocked) unlocked[k] = true;   // the hall is only reached with all four shapes
  stats.time = 0; stats.cores = 0; stats.deaths = 0; stats.hits = 0; P.checkpoint = 0; P.mass = MASS_START; P.hp = world.hpMax || 0; P.full = false; hitStop = 0;
  for (const b of beads) b.on = false;
  chimed.clear(); P.slam = false; P.idleT = 0;
  if (params.get('mass')) P.mass = parseInt(params.get('mass'));
  const cpi = parseInt(params.get('cp') || '0'); if (cpi && world.checkpoints[cpi]) { P.checkpoint = cpi; world.checkpoints[cpi].active = true; }
  respawn(); P.invuln = 0; if (world.hub) { P.yaw = 0; hallDress(); } char.group.visible = true; updateHud(); refreshForms();
}

// ------------------------------------------------------------------ physics
function resolveH(axis, F) {
  const r = F.r, p = P.pos, v = P.vel, bounce = P.form === FORM.BALL ? 0.35 : 0;
  for (const c of cols) {
    if (skip(c)) continue;
    if (p.x + r <= c.min.x || p.x - r >= c.max.x || p.z + r <= c.min.z || p.z - r >= c.max.z) continue;
    const top = topAt(c, p.z);
    if (top <= p.y + F.step) continue;
    if (c.min.y >= p.y + F.h) continue;
    if (c.type === 'cyl') {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), R = c.r + r;
      if (d >= R || d < 1e-5) continue;
      const nx = dx / d, nz = dz / d, vn = v.x * nx + v.z * nz;
      p.x = c.x + nx * R; p.z = c.z + nz * R;
      if (vn < 0) { v.x -= nx * vn * (1 + bounce); v.z -= nz * vn * (1 + bounce); }
    } else if (axis === 0) {
      const dl = p.x + r - c.min.x, dr = c.max.x - (p.x - r);
      if (dl < dr) { p.x -= dl; if (v.x > 0) v.x *= -bounce; } else { p.x += dr; if (v.x < 0) v.x *= -bounce; }
    } else {
      const dl = p.z + r - c.min.z, dr = c.max.z - (p.z - r);
      if (dl < dr) { p.z -= dl; if (v.z > 0) v.z *= -bounce; } else { p.z += dr; if (v.z < 0) v.z *= -bounce; }
    }
  }
}
function slamLand(gy) {
  const p = P.pos; P.slam = false; cam.shake = 0.55;
  sfx.slam(); char.kickSquash(-10); char.burst(1); char.heat = 0.9;
  fx.ring(p.x, gy + 0.06, p.z, new THREE.Color(1.5, 0.75, 0.22), 4.6, 0.55); fx.ring(p.x, gy + 0.08, p.z, new THREE.Color(0.3, 0.85, 1.3), 2.8, 0.4);
  fx.burst(p.x, gy + 0.15, p.z, 26, 6, 0.6, 0.34, 1.6, 0.9, 0.5, { flat: true, drag: 2.5, a: 0.6 });
  // the shockwave sweeps up loose mercury nearby
  let got = 0;
  for (const o of world.drops) { if (o.taken || Math.abs(o.pos.y - gy) > 2.6 || Math.hypot(o.pos.x - p.x, o.pos.z - p.z) > 4.4) continue; o.taken = true; o.t = 9; addMass(o.big ? 5 : 1); got++; fx.burst(o.pos.x, o.pos.y, o.pos.z, 3, 1.5, 0.4, 0.2, 0.6, 1.2, 1.8); }
  if (got) sfx.droplet(true);
  const sl = world.seal;
  if (sl && !sl.broken && Math.abs(gy - sl.y) < 0.5 && Math.hypot(p.x - sl.x, p.z - sl.z) < sl.r + 0.5) {
    sl.broken = true; sfx.sealBreak(); let k = 0;
    for (const b of beads) { if (b.on || k >= 12) continue; const an = Math.random() * 6.283, sp = 1 + Math.random() * 2; b.on = true; b.t = 0; b.pos.set(sl.x, sl.y + 0.3, sl.z); b.vel.set(Math.cos(an) * sp, 8 + Math.random() * 5, Math.sin(an) * sp); k++; }
    fx.burst(sl.x, sl.y + 0.3, sl.z, 30, 6, 0.9, 0.4, 3.0, 1.2, 0.2, { grav: 6, up: 5 });
    secret('seal');
  }
}
function stepBeads(dt) {
  for (const b of beads) {
    if (!b.on) continue;
    b.t += dt; b.vel.y -= G * dt;
    const dx = P.pos.x - b.pos.x, dy = P.pos.y + 0.5 - b.pos.y, dz = P.pos.z - b.pos.z, d = Math.hypot(dx, dy, dz);
    if (b.t > 0.6 && P.dead <= 0) {
      if (d < 1.0) { b.on = false; addMass(1); sfx.droplet(false); continue; }
      if (d < 2.4) { b.vel.x += dx / d * 30 * dt; b.vel.z += dz / d * 30 * dt; }
    }
    b.pos.addScaledVector(b.vel, dt);
    const g = groundAt(b.pos.x, b.pos.z, b.pos.y);
    if (b.pos.y < g + 0.14 && b.vel.y < 0) {
      b.pos.y = g + 0.14; if (b.vel.y < -3) sfx.tone(2600 + Math.random() * 1400, 2200, 0.04, { vol: 0.03 });
      b.vel.y *= -0.55; if (Math.abs(b.vel.y) < 1.2) b.vel.y = 0; const f = Math.exp(-2.2 * dt * 8); b.vel.x *= f; b.vel.z *= f;
    }
    if (b.pos.y < world.killY || b.t > 9) b.on = false;
  }
}

function step(dt) {
  simT += dt;
  stepBeads(dt);
  crucible.pre(dt);
  if (P.dead > 0) {
    P.dead -= dt;
    if (P.deadKind !== 'zap') { P.vel.y -= G * dt; P.pos.y += P.vel.y * dt; }
    if (P.dead <= 0) { respawn(); $('fade').classList.remove('on'); }
    return;
  }
  stats.time += dt;
  P.invuln = Math.max(0, P.invuln - dt); P.plateT -= dt; P.gateT -= dt; P.boostT -= dt; P.sealT -= dt; P.duckT -= dt;
  P.boostFx = Math.max(0, P.boostFx - dt * 2.4);
  if (P.wantSolid && !P.pour) { if (P.form === FORM.PUDDLE) setForm(FORM.SOLID); else P.wantSolid = false; }
  if (P.form === FORM.INFLATE) {
    const free = world.level === 3 || world.level === 0;
    if (!free) { P.burn += FORGE_BURN * dt; while (P.burn >= 1) { P.burn -= 1; addMass(-1); } }
    if (!ctl.jumpHeld || P.onGround || (!free && P.mass <= 0)) { if (!free && P.mass <= 0) hint('Out of mass · the Forge cuts out'); setForm(FORM.SOLID, true); }
  }
  combat.stepZip(dt);
  let F = FORMS[P.form];
  const p = P.pos, v = P.vel;
  if (P.onGround && P.ground && P.ground.spin) {
    const c = P.ground, a = c.spin * dt, dx = p.x - c.x, dz = p.z - c.z, ca = Math.cos(a), sa = Math.sin(a);
    p.x = c.x + dx * ca + dz * sa; p.z = c.z - dx * sa + dz * ca; P.yaw += a;
  }
  // a puddle sitting on a grate starts to pour through it
  if (P.form === FORM.PUDDLE && !P.pour) {
    for (const c of cols) {
      if (!c.grate || Math.abs(p.y - c.max.y) > 0.12) continue;
      if (p.x > c.min.x + 0.3 && p.x < c.max.x - 0.3 && p.z > c.min.z + 0.3 && p.z < c.max.z - 0.3) {
        P.pour = { c, top: c.max.y, t: 0, land: 0, bottom: groundAt(p.x, p.z, c.max.y - 0.6) }; P.onGround = false; P.ground = null; sfx.splash(0.8); break;
      }
    }
  }

  let ix = ctl.wx, iz = ctl.wz; const il = Math.hypot(ix, iz);
  if (il > 1) { ix /= il; iz /= il; }
  P.coyote = P.onGround ? 0.1 : Math.max(0, P.coyote - dt);
  P.jumpBuf = Math.max(0, P.jumpBuf - dt);
  P.justJumped = false;

  // --- horizontal velocity per form
  if (P.pour) {
    const c = P.pour.c, tx = clamp(p.x, c.min.x + 0.8, c.max.x - 0.8), tz = clamp(p.z, c.min.z + 0.8, c.max.z - 0.8);
    v.x = clamp((tx - p.x) * 6, -1.5, 1.5); v.z = clamp((tz - p.z) * 6, -1.5, 1.5);
  } else if (P.zip) { // the harness is doing the flying
  } else if (P.launchT > 0 && !P.onGround && il < 0.1) { P.launchT -= dt;   // thrown by a rocker beam: the throw carries until you steer or land
  } else if (P.form === FORM.BALL) {
    const sp0 = Math.hypot(v.x, v.z), acc = P.onGround ? F.accG : F.accA;
    let nx = v.x + ix * acc * dt, nz = v.z + iz * acc * dt;
    const sp1 = Math.hypot(nx, nz), lim = Math.max(F.speed, sp0);
    if (sp1 > lim) { nx *= lim / sp1; nz *= lim / sp1; }
    v.x = nx; v.z = nz;
    if (P.onGround && P.ground && P.ground.type === 'ramp') {
      const s = (P.ground.y1 - P.ground.y0) / (P.ground.z1 - P.ground.z0);
      v.z -= G * s / (1 + s * s) * dt;
    }
    const drag = Math.exp(-(P.onGround ? (il < 0.1 ? 0.6 : 0.1) : 0.03) * dt); v.x *= drag; v.z *= drag;
    const sp = Math.hypot(v.x, v.z); if (sp > 26) { v.x *= 26 / sp; v.z *= 26 / sp; }
    if (sp > 0.5) P.yaw += wrapPi(Math.atan2(v.x, v.z) - P.yaw) * Math.min(1, dt * 12);
    P.roll += sp * dt / 0.46;
  } else {
    const acc = (P.onGround ? F.accG : F.accA) * dt * (P.slam ? 0.15 : P.boostFx > 0.25 ? 0.2 : 1);
    const dx = ix * F.speed - v.x, dz = iz * F.speed - v.z, dl = Math.hypot(dx, dz);
    if (dl <= acc) { v.x = ix * F.speed; v.z = iz * F.speed; } else { v.x += dx / dl * acc; v.z += dz / dl * acc; }
    if (il > 0.1) P.yaw += wrapPi(Math.atan2(ix, iz) - P.yaw) * Math.min(1, dt * (P.form === FORM.INFLATE ? 5 : 14));
  }

  // --- jump
  if (P.jumpBuf > 0 && (P.onGround || P.coyote > 0) && !P.pour) {
    if (P.form === FORM.PUDDLE) { if (setForm(FORM.SOLID)) F = FORMS[P.form]; }
    if (F.jump > 0) {
      v.y = F.jump + Math.max(0, P.groundVy) * 0.5;
      P.onGround = false; P.coyote = 0; P.jumpBuf = 0; P.jumping = true; P.justJumped = true; P.ground = null;
      if (P.form === FORM.SPRING) { sfx.boing(); char.burst(0.5); } else sfx.jump();
      char.kickSquash(4);
    }
  }

  // --- move & collide horizontally
  p.x += v.x * dt; resolveH(0, F);
  p.z += v.z * dt; resolveH(1, F);

  // --- vertical
  const prevY = p.y, wasGround = P.onGround;
  if (P.pour) { P.pour.t += dt; v.y = P.pour.land > 0 ? 0 : P.pour.t < 0.3 ? -0.5 : -4.5; }
  else if (P.form === FORM.INFLATE) {
    const tv = P.inVent ? (P.ventV || 9) : (world.sinkV || -1.6); v.y += (tv - v.y) * Math.min(1, (P.inVent ? 4 : 3) * dt);
  } else if (P.zip) { // no gravity on the line
  } else {
    let g = G; if (P.form === FORM.SOLID && P.jumping && !ctl.jumpHeld && v.y > 0) g *= 2.4;
    if (P.slam) g *= 2.6;
    v.y = Math.max(-50, v.y - g * dt);
  }
  p.y += v.y * dt;
  let gy = -1e9, gc = null; const fr = F.r * 0.7;
  for (const c of cols) {
    if (skip(c)) continue;
    if (outside(c, p.x, p.z, c.type === 'ramp' ? 0 : fr)) { if (c.type !== 'ramp' || p.x + fr <= c.min.x || p.x - fr >= c.max.x || p.z <= c.min.z || p.z >= c.max.z) continue; }
    const top = topAt(c, p.z);
    if (P.pour && top > P.pour.top - 0.4) continue;
    if (top <= prevY + F.step + 0.001) { if (top > gy) { gy = top; gc = c; } }
    else if (c.type !== 'ramp' && v.y > 0 && c.min.y >= prevY + F.h - 0.02 && c.min.y < p.y + F.h) { p.y = c.min.y - F.h; v.y = 0; }
  }
  let grounded = false;
  if (gc && v.y <= 0) {
    if (p.y <= gy) grounded = true;
    else if (wasGround && p.y - gy < 0.4) grounded = true;
  }
  if (grounded) {
    if (!wasGround) {
      const impact = -v.y;
      if (P.pour) sfx.splash(1);
      else if (P.slam) slamLand(gy);
      else if (impact > 4) { sfx.land(impact / 14); fx.burst(p.x, gy + 0.1, p.z, Math.min(14, 4 + impact * 0.6), 2.2, 0.45, 0.3, 0.6, 0.5, 0.9, { flat: true, drag: 3, a: 0.4, grow: 1 }); char.kickSquash(-Math.min(impact, 22) * 0.4); if (P.form !== FORM.SOLID) char.burst(0.35); }
      if (P.form === FORM.SPRING && ctl.jumpHeld && impact > 6) P.jumpBuf = 0.1;
    }
    p.y = gy; v.y = 0; P.onGround = true; P.ground = gc; P.jumping = false; P.airTime = 0; P.launchT = 0;
    P.groundVy = gc.type === 'ramp' && p.z > gc.min.z && p.z < gc.max.z ? (gc.y1 - gc.y0) / (gc.z1 - gc.z0) * v.z : 0;
    if (P.pour) { P.pour.land += dt; if (P.pour.land > 0.55) { P.pour = null; char.soft = 0.5; char.burst(0.4); } }
  } else {
    if (wasGround && !P.justJumped && P.groundVy !== 0) v.y = P.groundVy;
    P.onGround = false; P.ground = null; P.airTime += dt; P.groundVy = 0;
  }

  // --- triggers
  const cy = p.y + F.h * 0.5;
  P.inVent = false;
  for (const vt of world.vents) if (p.y > vt.y0 - 0.5 && p.y < vt.y1 && Math.hypot(p.x - vt.x, p.z - vt.z) < vt.r) P.inVent = true;
  for (const o of world.drops) {
    if (o.taken) continue;
    if (Math.abs(o.pos.x - p.x) < 1.0 && Math.abs(o.pos.z - p.z) < 1.0 && o.pos.y > p.y - 0.7 && o.pos.y < p.y + F.h + 0.7) { o.taken = true; o.t = 9; addMass(o.big ? 5 : 1); sfx.droplet(o.big); fx.burst(o.pos.x, o.pos.y, o.pos.z, o.big ? 10 : 5, o.big ? 2.8 : 2.0, 0.38, o.big ? 0.2 : 0.15, 0.8, 1.0, 1.25, { grav: 9, drag: 1.2, up: 1.2, a: 0.85 }); }
  }
  for (const c of world.cores) {
    if (c.taken) continue;
    if (Math.hypot(c.pos.x - p.x, c.pos.z - p.z) < c.r && Math.abs(c.pos.y - cy) < 1.8) {
      c.taken = true; stats.cores++; sfx.core(); char.flash = 0.7; world.setCores(stats.cores); updateHud(); saveRun();
      const need = world.coresNeeded;
      if (stats.cores === need && !checkPortal()) { sfx.gate(); banner(`Alloy Core ${stats.cores} / ${world.cores.length}`, 'Enough cores for the gate. Now silence the Crown at the top of the range.'); }
      else banner(`Alloy Core ${stats.cores} / ${world.cores.length}`, stats.cores < need ? `${need - stats.cores} more to open the sector gate` : stats.cores === world.cores.length ? 'Every core found. Reach the gate to forge Black Damascus.' : 'A bonus core, off the main path');
    }
  }
  for (const c of world.molds) {
    if (c.taken) continue;
    if (Math.hypot(c.pos.x - p.x, c.pos.z - p.z) < 1.3 && Math.abs(c.pos.y - cy) < 1.9) {
      const had = unlocked[c.form]; c.taken = true; unlocked[c.form] = true; saveRun();
      if (c.form === FORM.INFLATE) startCine(had);
      else { sfx.unlock2(); char.flash = 1; char.burst(1); banner(`New form · ${FORM_INFO[c.form].name}`, FORM_INFO[c.form].tip); refreshForms(); updateHud(); }
    }
  }
  world.checkpoints.forEach((c, i) => {
    if (i > P.checkpoint && Math.hypot(c.pos.x - p.x, c.pos.z - p.z) < c.r && Math.abs(c.pos.y - p.y) < 2.5) {
      world.checkpoints.forEach(o => o.active = false); c.active = true; c.pulse = 1; P.checkpoint = i; sfx.checkpoint(); saveRun();
      if (world.hpMax && P.hp < world.hpMax) { P.hp = world.hpMax; updateHud(); hint('Checkpoint · temper restored'); } else hint('Checkpoint');
    }
  });
  for (const hz of world.hazards) {
    if (p.x + F.r > hz.min.x && p.x - F.r < hz.max.x && p.z + F.r > hz.min.z && p.z - F.r < hz.max.z && p.y + F.h > hz.min.y && p.y < hz.max.y) { hurt(0, p.z > hz.z ? 1 : -1); if (P.dead > 0) return; }
  }
  for (const pad of world.pads) {
    if (P.onGround && Math.abs(p.y - pad.y) < 0.06 && Math.hypot(p.x - pad.x, p.z - pad.z) < pad.r) {
      v.y = pad.power; P.onGround = false; P.ground = null; P.jumping = false; P.coyote = 0; pad.anim = 1; sfx.pad(); char.kickSquash(6); char.burst(0.4);
      fx.burst(p.x, p.y + 0.2, p.z, 12, 3, 0.5, 0.3, 0.4, 1.2, 2.4, { flat: true, drag: 2 });
    }
  }
  combat.step(dt);
  if (P.dead > 0 || state !== 'play') return;
  crucible.step(dt);
  if (P.dead > 0 || state !== 'play') return;
  if (world.hub) { hallStep(dt, F); if (state !== 'play') return; }
  // --- secrets and toys
  const L1 = world.level === 1, Z = world.zones;
  if (L1 && P.onGround) {
    if (p.x > Z.deck.min.x && p.x < Z.deck.max.x && p.z > Z.deck.min.z && p.z < Z.deck.max.z && p.y > Z.deck.min.y && p.y < Z.deck.max.y) secret('deck');
    if (Math.abs(p.y - Z.falls.y) < 0.4 && Math.hypot(p.x - Z.falls.x, p.z - Z.falls.z) < Z.falls.r) secret('falls');
    if (p.y > Z.mill.y - 0.1 && p.y < Z.mill.y + 1.2 && Math.hypot(p.x - Z.mill.x, p.z - Z.mill.z) < Z.mill.r + 0.3) secret('mill');
  }
  const dk = world.duck;
  if (L1 && P.duckT <= 0 && Math.abs(p.y - dk.y) < 1.5 && Math.hypot(p.x - dk.pos.x, p.z - dk.pos.z) < 0.85) { P.duckT = 0.9; dk.hop = 1; sfx.quack(); fx.burst(dk.pos.x, dk.pos.y + 0.3, dk.pos.z, 10, 2.5, 0.5, 0.25, 0.5, 1.4, 2.0, { grav: 5 }); secret('duck'); }
  for (const c of world.chimes) {
    if (c.t > 0 || Math.abs(p.y - c.y) > 2 || Math.hypot(p.x - c.x, p.z - c.z) > c.r) continue;
    c.t = 0.9; sfx.chime(c.note); chimed.add(c.note);
    fx.burst(c.x, c.y + 0.8, c.z, 12, 2.6, 0.8, 0.26, c.color.r, c.color.g, c.color.b, { grav: -1.5, drag: 1.5, up: 1.5 });
    if (chimed.size >= 5) secret('chorus');
  }
  const sl = world.seal;
  if (L1 && !sl.broken && P.onGround && P.sealT <= 0 && Math.abs(p.y - sl.y) < 0.3 && Math.hypot(p.x - sl.x, p.z - sl.z) < sl.r) { P.sealT = 3.5; sl.t = 0.6; sfx.rattle(); hint(unlocked[FORM.INFLATE] ? 'The cracked seal rattles. It needs a heavier landing…' : 'A cracked seal. It rattles when you step on it'); }
  const pl = world.plate;
  if (L1 && !pl.pressed && P.onGround && Math.abs(p.y - pl.y) < 0.2 && Math.hypot(p.x - pl.x, p.z - pl.z) < pl.r) {
    if (P.mass >= world.plateNeed) { pl.pressed = true; saveRun(); sfx.plate(); setTimeout(() => sfx.bridge(), 350); banner('Star-bridge forged', `${world.plateNeed}+ mass pressed the plate. You keep every drop.`); }
    else if (P.plateT <= 0) { P.plateT = 2.2; sfx.deny(); hint(`The plate needs ${world.plateNeed} mass · you have ${P.mass}`); }
  }
  if (p.y < world.killY) { die('fall'); return; }
  if (Math.hypot(world.goal.x - p.x, world.goal.z - p.z) < 2.1 && p.y > world.goal.y - 1 && p.y < world.goal.y + 5) {
    if (world.portal.open) win(); else if (P.gateT <= 0) { P.gateT = 2.5; sfx.deny(); hint(stats.cores < world.coresNeeded ? `The gate needs ${world.coresNeeded} Alloy Cores · you have ${stats.cores}` : 'The gate stays shut until the Crown is silent'); }
  }
}

// ------------------------------------------------------------------ cutscene: the Forge is yours
// Lifted in a column of light and spun round while sparks pour in; the pack clamps on as the back swings past the camera;
// then the first inflation, with a fanfare, rays and fireworks; then back to earth for a cheer. Any key or tap skips it.
let cine = null, cineTok = 0;
const camBlend = { k: 0, cp: new V3(), cl: new V3() };
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const CT = { twirl: 1.75, deflate: 4.5, out: 6.0, end: 6.8 };
const FW_COLS = [[2.6, 1.6, 0.4], [2.4, 0.5, 1.6], [0.4, 1.7, 2.4], [1.5, 0.7, 2.6], [1.0, 2.2, 1.0]];
const HEAT_COLS = [[3.0, 1.6, 0.4], [3.0, 0.8, 0.15], [2.6, 2.2, 1.3], [3.0, 1.2, 0.2], [1.4, 1.8, 2.4]];
const C_GOLD = new THREE.Color(2.2, 1.3, 0.3), C_CYAN = new THREE.Color(0.3, 1.0, 1.6);
function startCine(had, kind = 'forge') {
  const g0 = groundAt(P.pos.x, P.pos.z, P.pos.y + 0.6), gy = g0 > -1e8 ? g0 : P.pos.y;
  if (P.form !== FORM.SOLID) setForm(FORM.SOLID, true);
  state = 'cine';
  P.vel.set(0, 0, 0); P.slam = false; P.boostT = 0; P.boostFx = 0; P.pour = null; P.jumpBuf = 0; P.jumping = false; P.onGround = false; P.ground = null; P.idleT = 0; P.wantSolid = false;
  ctl.jumpHeld = false; ctl.latched = false;
  const az = clamp(wrapPi(cam.yaw), -0.5, 0.5), d = wrapPi(az - P.yaw), turn = d >= 0 ? d + 2 * Math.PI : d - 2 * Math.PI;
  let tp = 0.9; for (let i = 0; i <= 50; i++) { const tt = i / 50 * CT.twirl; if (Math.abs(turn) * (1 - ease(tt / CT.twirl)) <= Math.PI) { tp = tt; break; } }
  cine = { t: 0, gy, y0: P.pos.y, y: P.pos.y, vy: 0, yaw0: P.yaw, turn, az, azNow: az, dir: az > 0.1 ? -1 : 1, tPack: clamp(tp, 0.5, 1.4), pack: had, infl: false, defl: false, landed: false, fw: 0, spark: 0, tok: ++cineTok, kind, mag: kind === 'mag', heat: kind === 'heat', pw: kind !== 'forge' };
  show('hud', false); show('touch', false);
  const mg = kind === 'mag', ht = kind === 'heat';
  $('cine-kicker').textContent = mg || ht ? 'New power unlocked' : 'New form unlocked'; $('cine-title').textContent = ht ? 'White Heat' : mg ? 'Mag-Gyro harness' : 'Forge inflation';
  $('cine-sub').textContent = ht ? (isTouch ? 'Tap HEAT to burn white-hot · it changes what every shape can do' : 'Press Q to burn white-hot · it changes what every shape can do') : mg ? (isTouch ? 'MAGNET pulls iron into orbit · ATTACK flings it' : 'Hold Q to pull iron into orbit · F flings it') : isTouch ? 'Jump, then tap JUMP again in mid-air to float' : 'Jump, then hold SPACE in mid-air to float';
  cineBeam.material.uniforms.uCol.value.setRGB(ht ? 1.3 : mg ? 0.45 : 1.0, ht ? 0.5 : mg ? 0.8 : 0.76, ht ? 0.12 : mg ? 1.25 : 0.38);
  $('cine-skip').textContent = isTouch ? 'Tap to skip' : 'Space to skip';
  const el = $('cine'); el.classList.remove('on', 'title', 'skip'); show('cine', true); void el.offsetWidth; el.classList.add('on');
  for (const sg of world.signs) sg.mesh.visible = false; world.signsOff = true;
  sfx.riser(); sfx.duck(4.8); char.flash = 0.6; char.burst(0.5);
  fx.ring(P.pos.x, gy + 0.06, P.pos.z, C_CYAN, 2.6, 0.6);
}
function updateCine(dt) {
  const c = cine, t0 = c.t; c.t += dt; const t = c.t, x = P.pos.x, z = P.pos.z, gy = c.gy, yPrev = c.y;
  const at = (q) => t0 < q && t >= q;
  if (at(0.7)) $('cine').classList.add('skip');
  P.boostFx = Math.max(0, P.boostFx - dt * 1.5);
  if (t < CT.twirl) {
    c.y = lerp(c.y0, gy + 0.6, ease(t / 1.1)) + 0.03 * Math.sin(t * 6) * ease(t / 1.1);
    P.yaw = c.yaw0 + c.turn * ease(t / CT.twirl);
    c.spark += dt * (30 + 70 * t / CT.twirl);
    while (c.spark >= 1) {
      c.spark -= 1;
      const a = Math.random() * 6.283, rr = 1.5 + Math.random() * 1.3, life = 0.38 + Math.random() * 0.2, sx = x + Math.cos(a) * rr, sy = gy + Math.random() * 2.6, sz = z + Math.sin(a) * rr, gold = Math.random() < 0.6;
      fx.emit(sx, sy, sz, (x - sx) / life, (c.y + 0.85 - sy) / life, (z - sz) / life, life, 0.09 + Math.random() * 0.1, gold ? 2.6 : 0.4, gold ? 1.5 : 1.6, gold ? 0.35 : 2.4, { a: 0.9 });
    }
    if (!c.pack && t >= c.tPack) {
      c.pack = true; sfx.clank(); char.kickSquash(3); char.heat = 0.8; cam.shake = 0.2;
      fx.ring(x, c.y + 0.75, z, C_GOLD, 1.9, 0.35); fx.burst(x, c.y + 0.8, z, 18, 4, 0.45, 0.16, 2.8, 1.2, 0.25, { drag: 2, grav: 4 });
    }
  } else if (t < CT.deflate) {
    const u = t - CT.twirl;
    if (!c.infl) {
      c.infl = true; c.pack = true; char.flash = 1; cam.shake = 0.5;
      if (c.mag) { sfx.fanfare2(); combat.cineGrab(); char.burst(0.6); }
      else if (c.heat) { (sfx.fanfare3 || sfx.fanfare2).call(sfx); crucible.cineIgnite(); char.burst(1.2); fx.burst(x, c.y + 0.9, z, 40, 6, 0.8, 0.34, 3.2, 1.6, 0.4, { drag: 1.6, grav: -3 }); }
      else { setForm(FORM.INFLATE, true); P.boostFx = 1; sfx.fanfare(); }
      $('cine').classList.add('title'); const fl = $('cine-flash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
      fx.ring(x, gy + 0.06, z, C_GOLD, 6.5, 0.8); fx.ring(x, gy + 0.09, z, C_CYAN, 4.0, 0.6);
      for (const k of c.heat ? HEAT_COLS : FW_COLS) fx.burst(x, c.y + 1.0, z, 16, 7, 1.3, 0.3, k[0], k[1], k[2], { grav: 8, drag: 0.9, up: 4.5 });
    }
    c.y = gy + 0.6 + (c.pw ? 0.75 : 1.75) * (1 - Math.pow(1 - clamp(u / 1.5, 0, 1), 3)) + 0.07 * Math.sin(u * 2.6);
    if (c.mag) { combat.stepScrap(dt); c.magK = ease(u / 0.3) * (1 - ease((u - 2.0) / 0.5)); }
    c.azNow = c.az + c.dir * 0.55 * ease(u / (CT.deflate - CT.twirl));
    P.yaw = c.azNow + 2 * Math.PI * ease((u - 0.55) / 1.8);
    if (at(CT.twirl + 1.5)) { if (!c.pw) P.boostFx = 1; char.kickSquash(2); }
    if (c.fw < 4 && u >= 0.5 + c.fw * 0.55) {
      const i = c.fw++, a = c.azNow + Math.PI + (i % 2 ? 1 : -1) * (0.45 + 0.35 * Math.random()), rr = 3 + Math.random() * 2, k = (c.heat ? HEAT_COLS : FW_COLS)[(i + 1) % 5];
      const fx0 = x + Math.sin(a) * rr, fy0 = gy + 3.8 + Math.random() * 2.2, fz0 = z + Math.cos(a) * rr;
      fx.burst(fx0, fy0, fz0, 44, 6.5, 1.25, 0.42, k[0], k[1], k[2], { grav: 2.5, drag: 1.7 }); fx.burst(fx0, fy0, fz0, 10, 2.5, 0.6, 0.7, 2.5, 2.3, 2.0, { drag: 3 }); sfx.pop(i);
    }
  } else {
    if (!c.defl) { c.defl = true; setForm(FORM.SOLID, true); c.vy = 0; c.magK = 0; }
    if (c.mag) combat.stepScrap(dt);
    P.yaw = c.azNow;
    if (!c.landed) {
      c.vy -= G * dt; c.y += c.vy * dt;
      if (c.y <= gy) {
        c.y = gy; c.vy = 0; c.landed = true; $('cine').classList.remove('title'); sfx.land(1); sfx.tada(); char.kickSquash(-9); char.burst(0.5); cam.shake = 0.3;
        fx.ring(x, gy + 0.06, z, C_GOLD, 3.4, 0.5); fx.burst(x, gy + 0.12, z, 18, 4, 0.55, 0.32, 0.7, 0.6, 1.0, { flat: true, drag: 3, a: 0.5, grow: 1 });
        for (const k of c.heat ? HEAT_COLS : FW_COLS) fx.burst(x, gy + 1.6, z, 8, 5, 1.0, 0.24, k[0], k[1], k[2], { grav: 9, up: 5 });
      }
    }
  }
  P.pos.y = c.y; P.vel.set(0, dt > 0 ? clamp((c.y - yPrev) / dt, -30, 12) : 0, 0); P.onGround = c.landed;
  // camera: a close three-quarter shot, a low pull-back for the balloon, then in again for the cheer
  const port = camera.aspect < 1 ? 1.22 : 1;
  const D = (lerp(3.4, c.pw ? 4.7 : 5.9, ease((t - CT.twirl + 0.1) / 1.0)) - (c.pw ? 1.0 : 2.2) * ease((t - CT.deflate + 0.1) / 1.0)) * port;
  const hC = lerp(1.5, 0.9, ease((t - CT.twirl) / 1.0)) + 0.5 * ease((t - CT.deflate) / 1.0);
  const shortV = innerHeight < 500 && camera.aspect > 1.5 ? 0.6 * ease((t - CT.twirl) / 0.6) * (1 - ease((t - CT.deflate) / 0.8)) : 0;   // short landscape phones: lift the balloon clear of the title
  const lookY = c.y + lerp(0.95, 1.15, ease((t - CT.twirl) / 0.6)) - 0.2 * ease((t - CT.deflate) / 0.8) - shortV;
  camBlend.cp.set(x + Math.sin(c.azNow) * D, gy + hC, z + Math.cos(c.azNow) * D); camBlend.cl.set(x, lookY, z);
  camBlend.k = ease(t / 0.9) * (1 - ease((t - CT.out) / (CT.end - CT.out)));
  cam.yaw += wrapPi(c.azNow - cam.yaw) * Math.min(1, dt * 5); cam.pitch += (0.3 - cam.pitch) * Math.min(1, dt * 3); cam.manualT = 0;
  // props
  cineBeam.visible = t < 3; cineBeam.position.set(x, gy + 8, z); cineBeam.material.uniforms.uK.value = 0.2 * ease(t / 0.5) * (1 - ease((t - CT.twirl - 0.1) / 0.9));
  const ro = 0.5 * ease((t - CT.twirl) / 0.3) * (1 - ease((t - CT.deflate + 0.5) / 0.5));
  cineRays.visible = ro > 0.005; cineRays.material.opacity = ro; cineRays.material.rotation = t * 0.35;
  _b.set(x - camBlend.cp.x, 0, z - camBlend.cp.z).normalize(); cineRays.position.set(x + _b.x * 2.2, c.y + 1.15, z + _b.z * 2.2);
  if (at(CT.out)) $('cine').classList.remove('on', 'title', 'skip');
  if (t >= CT.end) endCine(false);
}
function endCine(skipped) {
  const c = cine; if (!c) return; if (c.hall) { endHallCine(skipped); return; } cine = null; state = 'play';
  if (P.form !== FORM.SOLID) setForm(FORM.SOLID, true);
  P.pos.y = c.gy; P.vel.set(0, 0, 0); P.onGround = false; P.ground = null; P.yaw = wrapPi(P.yaw); P.boostFx = 0; P.jumping = false;
  ctl.jumpHeld = false; ctl.latched = false; acc = 0; prevVel.set(0, 0, 0);
  cam.yaw = wrapPi(cam.yaw); cam.manualT = 0;
  cineBeam.visible = false; cineRays.visible = false; world.signsOff = false; for (const sg of world.signs) sg.mesh.visible = true;
  const el = $('cine'); el.classList.remove('on', 'title', 'skip'); const tok = c.tok; setTimeout(() => { if (!cine && cineTok === tok) show('cine', false); }, 650);
  show('hud', true); show('touch', true);
  if (skipped && !c.infl) { sfx.unlock2(); if (c.mag) combat.cineGrab(); }
  char.flash = Math.max(char.flash, 0.5);
  if (c.heat) banner('New power · White Heat', isTouch ? 'HEAT burns 5 mass for six seconds. Fire cannot touch you, and every shape gains a trick.' : 'Q burns 5 mass for six seconds. Fire cannot touch you, and every shape gains a trick.');
  else if (c.mag) banner('New power · Mag-Gyro harness', isTouch ? 'MAGNET pulls iron into orbit: each piece blocks a hit. ATTACK flings one at a ringed target.' : 'Hold Q to pull iron into orbit: each piece blocks a hit. F flings one at a ringed target.');
  else banner(`New form · ${FORM_INFO[FORM.INFLATE].name}`, FORM_INFO[FORM.INFLATE].tip);
  refreshForms(); updateHud();
}

// ------------------------------------------------------------------ camera
const cam = { yaw: 0, pitch: 0.3, dist: 7.5, target: new V3(0, 1.2, 2), manualT: 0, pos: new V3(), shake: 0 };
const _d = new V3(), _a = new V3(), _b = new V3();
function camClear(origin, dir, maxD) {
  let best = maxD; const pad = 0.3;
  for (const c of cols) {
    if (c.noCam || c.grate || c.off) continue;
    const k = c.type === 'cyl' ? c.r * 0.18 : 0;
    const mnx = c.min.x + k - pad, mny = c.min.y - pad, mnz = c.min.z + k - pad, mxx = c.max.x - k + pad, mxy = c.max.y + pad, mxz = c.max.z - k + pad;
    if (origin.x > mnx && origin.x < mxx && origin.y > mny && origin.y < mxy && origin.z > mnz && origin.z < mxz) continue;
    let t0 = 0, t1 = best, ok = true;
    for (let a = 0; a < 3; a++) {
      const o = a === 0 ? origin.x : a === 1 ? origin.y : origin.z, d = a === 0 ? dir.x : a === 1 ? dir.y : dir.z, mn = a === 0 ? mnx : a === 1 ? mny : mnz, mx = a === 0 ? mxx : a === 1 ? mxy : mxz;
      if (Math.abs(d) < 1e-6) { if (o < mn || o > mx) { ok = false; break; } continue; }
      let ta = (mn - o) / d, tb = (mx - o) / d; if (ta > tb) { const s = ta; ta = tb; tb = s; }
      t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) { ok = false; break; }
    }
    if (ok && t0 < best) best = t0;
  }
  return Math.max(best, 1.3);
}
function updateCamera(dt) {
  cam.manualT -= dt;
  const hs = Math.hypot(P.vel.x, P.vel.z);
  if (state === 'play' && cam.manualT <= 0 && hs > 1.5 && P.dead <= 0) {
    const want = Math.atan2(-P.vel.x, -P.vel.z), diff = wrapPi(want - cam.yaw);
    const rate = P.form === FORM.INFLATE || P.form === FORM.BALL ? 2.0 : 1.1;
    if (Math.abs(diff) < 2.5) cam.yaw += Math.sin(diff) * Math.min(1, hs / 7) * rate * dt;
    cam.pitch += ((P.form === FORM.INFLATE ? 0.4 : 0.3) - cam.pitch) * Math.min(1, dt * 0.8);
  }
  cam.pitch = clamp(cam.pitch, -0.35, 1.25);
  _a.set(P.pos.x, P.pos.y + (P.pour ? 1.6 : P.form === FORM.PUDDLE ? 0.7 : P.form === FORM.BALL ? 1.0 : 1.25), P.pos.z);
  if (P.dead > 0 && P.deadKind === 'fall') _a.y = cam.target.y;
  const e = 1 - Math.exp(-dt * 14), ey = 1 - Math.exp(-dt * 7);
  cam.target.x += (_a.x - cam.target.x) * e; cam.target.z += (_a.z - cam.target.z) * e; cam.target.y += (_a.y - cam.target.y) * ey;
  const wantD = P.form === FORM.BALL ? 8.6 + Math.min(3, hs * 0.14) : P.form === FORM.INFLATE ? 9.5 : P.form === FORM.PUDDLE ? 5.8 : 6.8;
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  _d.set(Math.sin(cam.yaw) * cp, sp, Math.cos(cam.yaw) * cp);
  const clear = camClear(cam.target, _d, wantD);
  cam.dist = clear < cam.dist ? clear : cam.dist + (clear - cam.dist) * Math.min(1, dt * 3);
  cam.pos.copy(cam.target).addScaledVector(_d, cam.dist);

  if (attract > 0.001) {
    const wide = camera.aspect > 1.2;
    const a = Math.sin(animT * 0.25) * 0.45 + (wide ? 0.25 : 0);
    const fl = world.hub ? -1 : 1;   // in the hall the title looks in past the hero at the rings
    _b.set(P.pos.x + Math.sin(a) * 4.3 * fl, P.pos.y + 1.25, P.pos.z - Math.cos(a) * 4.3 * fl);
    const k = attract * attract * (3 - 2 * attract);
    camera.position.lerpVectors(cam.pos, _b, k);
    _a.set(P.pos.x + (wide ? 1.5 : 0) * k * fl, P.pos.y + 0.95 + (wide ? 0 : -0.25) * k, P.pos.z).lerp(cam.target, 1 - k);
  } else { camera.position.copy(cam.pos); _a.copy(cam.target); }
  if (!cine && camBlend.k > 0) camBlend.k = Math.max(0, camBlend.k - dt * 3.5);
  if (camBlend.k > 0) { const k = ease(camBlend.k); camera.position.lerp(camBlend.cp, k); _a.lerp(camBlend.cl, k); }
  camera.lookAt(_a);
  if (attract <= 0.001 || cine) {
    if (cam.shake > 0.01) { cam.shake *= Math.exp(-dt * 7); const k = cam.shake * 0.35; camera.position.x += (Math.random() - 0.5) * k; camera.position.y += (Math.random() - 0.5) * k; camera.position.z += (Math.random() - 0.5) * k; }
  }
  if (window.__debugCam) window.__debugCam(camera, P);
  camera.updateMatrixWorld();
}

// ------------------------------------------------------------------ input
const keys = {};
const stick = { x: 0, y: 0 };
function updateInput() {
  let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + stick.y;
  let s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x;
  if (state !== 'play') { f = 0; s = 0; }
  ctl.wx = -Math.sin(cam.yaw) * f + Math.cos(cam.yaw) * s;
  ctl.wz = -Math.cos(cam.yaw) * f - Math.sin(cam.yaw) * s;
}
function meltDown() { if (state !== 'play' || P.dead > 0) return; if (combat.drop()) return; if (P.form === FORM.INFLATE) { slam(); return; } if (P.slam) return; if (unlocked[FORM.PUDDLE]) { if (!setForm(FORM.PUDDLE)) sfx.deny(); } else hint('Liquid slide is still locked'); }
function meltUp() { if (P.form === FORM.PUDDLE) P.wantSolid = true; }
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA']; let konamiI = 0;
function konami(code) { konamiI = code === KONAMI[konamiI] ? konamiI + 1 : code === KONAMI[0] ? 1 : 0; if (konamiI === KONAMI.length) { konamiI = 0; party(); } }
function party() {
  if (state !== 'play') return;
  char.party = char.party > 0.5 ? 0 : 1; sfx.party(); char.flash = 0.8; char.burst(1);
  for (let i = 0; i < 5; i++) { const c = new THREE.Color().setHSL(i / 5, 1, 0.6); fx.burst(P.pos.x, P.pos.y + 1.4, P.pos.z, 14, 6, 1.3, 0.34, c.r * 2.4, c.g * 2.4, c.b * 2.4, { grav: 7, drag: 1, up: 4 }); }
  hint(char.party > 0.5 ? 'Party alloy: on' : 'Party alloy: off'); secret('party');
}
{ let taps = 0, tapT = 0; const v = document.getElementById('vial').parentElement; v.style.pointerEvents = 'auto'; v.addEventListener('pointerdown', () => { const now = performance.now(); taps = now - tapT < 700 ? taps + 1 : 1; tapT = now; if (taps >= 5) { taps = 0; party(); } }); }
const typing = (e) => !!e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
window.addEventListener('keydown', (e) => {
  if (typing(e)) { if (e.code === 'Enter') { e.preventDefault(); makeProfile(); } else if (e.code === 'Escape') e.target.blur(); return; }
  if (profOpen) { if (e.code === 'Escape' && prof) closeProfiles(); return; }
  if (e.repeat) { if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); return; }
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  konami(e.code);
  if (state === 'cine') { if (cine && cine.t > 0.7 && (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape')) endCine(true); return; }
  if (state === 'title' && (e.code === 'Enter' || e.code === 'Space')) { pressPlay(); return; }
  if (e.code === 'Space') pressJump();
  else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') meltDown();
  else if (e.code === 'Digit1') requestForm(FORM.PUDDLE);
  else if (e.code === 'Digit2') requestForm(FORM.SPRING);
  else if (e.code === 'Digit3') requestForm(FORM.BALL);
  else if (e.code === 'KeyF' || e.code === 'KeyJ') combat.attack();
  else if (e.code === 'KeyH') askTip();
  else if (e.code === 'KeyQ' || e.code === 'KeyK') { if (world.level === 3) crucible.heatDown(); else combat.magDown(); }
  else if (e.code === 'KeyE') { if (world.level === 2) combat.magDown(); else boost(); }
  else if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
  else if (e.code === 'KeyM') { toggleSound(); toggleMusic(sfx.sfxOn); }
  else if (e.code === 'KeyR' && state === 'play') die('fall');
});
window.addEventListener('keyup', (e) => {
  if (typing(e)) return;
  keys[e.code] = false;
  if (e.code === 'Space') releaseJump();
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') meltUp();
  if (e.code === 'KeyQ' || e.code === 'KeyK' || e.code === 'KeyE') combat.magUp();
});
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; ctl.jumpHeld = false; if (combat) combat.magUp(); if (state === 'play') togglePause(); });

// look: drag (mouse or touch) or pointer lock
let lookId = null, lx = 0, ly = 0;
const rotate = (dx, dy, k) => { cam.yaw -= dx * k; cam.pitch += dy * k; cam.manualT = 2.2; };
canvas.addEventListener('pointerdown', (e) => {
  if (state === 'cine') { if (cine && cine.t > 0.7) endCine(true); return; }
  if (state !== 'play') return;
  if (lookId === null) { lookId = e.pointerId; lx = e.clientX; ly = e.clientY; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} }
});
canvas.addEventListener('pointermove', (e) => {
  if (document.pointerLockElement === canvas) { rotate(e.movementX, e.movementY, 0.0026); return; }
  if (e.pointerId !== lookId) return;
  rotate(e.clientX - lx, e.clientY - ly, e.pointerType === 'touch' ? 0.0075 : 0.005); lx = e.clientX; ly = e.clientY;
});
const endLook = (e) => { if (e.pointerId === lookId) lookId = null; };
canvas.addEventListener('pointerup', endLook); canvas.addEventListener('pointercancel', endLook);
canvas.addEventListener('dblclick', () => { if (state === 'play' && !isTouch) { try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (_) {} } });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// touch stick + buttons
{
  const base = $('stick'), knob = $('knob'); let id = null;
  const move = (e) => {
    const r = base.getBoundingClientRect(), R = r.width / 2;
    let dx = (e.clientX - (r.left + R)) / R, dy = (e.clientY - (r.top + R)) / R; const l = Math.hypot(dx, dy);
    if (l > 1) { dx /= l; dy /= l; }
    const dead = 0.12, m = Math.hypot(dx, dy), k = m < dead ? 0 : (m - dead) / (1 - dead) / (m || 1);
    stick.x = dx * k; stick.y = -dy * k; knob.style.transform = `translate(${dx * R * 0.6}px, ${dy * R * 0.6}px)`;
  };
  base.addEventListener('pointerdown', (e) => { id = e.pointerId; base.setPointerCapture(id); move(e); e.preventDefault(); });
  base.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
  const end = (e) => { if (e.pointerId === id) { id = null; stick.x = stick.y = 0; knob.style.transform = ''; } };
  base.addEventListener('pointerup', end); base.addEventListener('pointercancel', end);
  const jb = $('btn-jump');
  // On touch the Forge latches: tap JUMP in mid-air to inflate, tap again to let go. That frees a thumb for Slam and Boost.
  jb.addEventListener('pointerdown', (e) => {
    e.preventDefault(); try { jb.setPointerCapture(e.pointerId); } catch (_) {}
    if (P.form === FORM.INFLATE && ctl.latched) { ctl.latched = false; releaseJump(); }
    else { pressJump(); if (P.form === FORM.INFLATE) ctl.latched = true; }
    jb.classList.add('down');
  });
  const jend = () => { if (!ctl.latched) releaseJump(); jb.classList.remove('down'); };
  jb.addEventListener('pointerup', jend); jb.addEventListener('pointercancel', jend);
  // ATTACK is a tap; MAGNET latches on and off, so one thumb can still reach JUMP while it pulls
  const ab = $('btn-attack'), mb = $('btn-magnet');
  ab.addEventListener('pointerdown', (e) => { e.preventDefault(); combat.attack(); ab.classList.add('down'); });
  const aend = () => ab.classList.remove('down'); ab.addEventListener('pointerup', aend); ab.addEventListener('pointercancel', aend); ab.addEventListener('pointerleave', aend);
  mb.addEventListener('pointerdown', (e) => { e.preventDefault(); if (world.level === 3) crucible.heatDown(); else if (combat.S.mag) combat.magUp(); else combat.magDown(); });
}

// ------------------------------------------------------------------ UI
const formOrder = [FORM.PUDDLE, FORM.SPRING, FORM.BALL, FORM.INFLATE];
const formsEl = $('forms');
const ICONS = {
  [FORM.PUDDLE]: '<svg viewBox="0 0 32 32" aria-hidden="true"><ellipse cx="16" cy="21" rx="12" ry="4.5"/><circle cx="16" cy="18" r="5"/></svg>',
  [FORM.SPRING]: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 26h14M10 21l12-3M10 16l12-3M10 11l12-3" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  [FORM.BALL]: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="10"/></svg>',
  [FORM.INFLATE]: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="13" r="9"/><path d="M13 23h6l-1 5h-4z"/></svg>',
};
for (const f of formOrder) {
  const b = document.createElement('button');
  b.className = 'chip'; b.id = 'form-' + f; b.type = 'button';
  b.innerHTML = `${ICONS[f]}<span class="chip-name">${FORM_INFO[f].short}</span><span class="chip-key">${FORM_INFO[f].key}</span>`;
  if (isTouch && f === FORM.PUDDLE) {
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {} meltDown(); });
    b.addEventListener('pointerup', meltUp); b.addEventListener('pointercancel', meltUp);
  } else b.addEventListener('pointerdown', (e) => { e.preventDefault(); requestForm(f); });
  formsEl.appendChild(b);
}
const LEGEND = {
  base: '<dt>SPACE</dt><dd>Jump</dd><dt>SHIFT</dt><dd>Liquid slide</dd><dt>SPACE ×2</dt><dd>Forge inflation</dd><dt>F</dt><dd>Spin strike</dd>',
  forge: '<dt>SPACE</dt><dd>Float / drift</dd><dt>SHIFT</dt><dd>Deflate / slam</dd><dt>E</dt><dd>Boost</dd>',
  l2: '<dt>SPACE</dt><dd>Jump</dd><dt>SHIFT</dt><dd>Liquid slide</dd><dt>F</dt><dd>Spin strike</dd>',
  mag: '<dt>SPACE</dt><dd>Jump</dd><dt>SHIFT</dt><dd>Liquid slide</dd><dt>F</dt><dd>Strike / fling iron</dd><dt>Q</dt><dd>Magnet (hold)</dd>',
  l3: '<dt>SPACE</dt><dd>Jump</dd><dt>SHIFT</dt><dd>Liquid slide</dd><dt>SPACE ×2</dt><dd>Glide</dd><dt>F</dt><dd>Spin strike</dd>',
  heat: '<dt>SPACE</dt><dd>Jump</dd><dt>SHIFT</dt><dd>Liquid slide</dd><dt>SPACE ×2</dt><dd>Glide</dd><dt>F</dt><dd>Spin strike</dd><dt>Q</dt><dd>White Heat</dd>',
  glide: '<dt>SPACE</dt><dd>Glide / drift</dd><dt>SHIFT</dt><dd>Deflate / slam</dd><dt>Q</dt><dd>White Heat</dd>',
};
const powOwned = () => !!(combat && combat.owned) || !!(crucible && crucible.owned);
let lastInfl = null;
function refreshForms() {
  const infl = P.form === FORM.INFLATE;
  for (const f of formOrder) {
    const b = $('form-' + f);
    b.classList.toggle('locked', !unlocked[f]); b.classList.toggle('active', P.form === f);
    b.classList.toggle('dim', infl && (f === FORM.SPRING || f === FORM.BALL));
    b.setAttribute('aria-pressed', P.form === f ? 'true' : 'false');
  }
  const L3 = world.level === 3, lk = infl + ':' + world.level + ':' + powOwned();
  if (lk !== lastInfl) {
    lastInfl = lk;
    $('legend').innerHTML = L3 ? (infl ? LEGEND.glide : powOwned() ? LEGEND.heat : LEGEND.l3) : infl ? LEGEND.forge : world.level === 2 ? (combat && combat.owned ? LEGEND.mag : LEGEND.l2) : LEGEND.base;
    document.body.classList.toggle('mag', powOwned());
    document.body.classList.toggle('inflated', infl);
    $('form-' + FORM.PUDDLE).querySelector('.chip-name').textContent = infl ? 'Slam' : FORM_INFO[FORM.PUDDLE].short;
    $('form-' + FORM.INFLATE).querySelector('.chip-name').textContent = infl ? (L3 ? 'Heat' : 'Boost') : L3 ? 'Glide' : FORM_INFO[FORM.INFLATE].short;
    $('btn-jump').textContent = infl && isTouch ? 'Let go' : 'Jump';
    if (FORM_INFO[FORM.INFLATE].key) $('form-' + FORM.INFLATE).querySelector('.chip-key').textContent = infl ? (L3 ? 'Q' : 'E') : FORM_INFO[FORM.INFLATE].key;
  }
  updateForge();
}
const fmtTime = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
let lastForge = '';
function updateForge() {
  let s, tag;
  if (world.level === 2) { const on = combat && combat.owned; s = !on ? 'OFFLINE' : combat.S.zip || combat.S.mag ? `ACTIVE · ${combat.ammo}/3` : `AMMO ${combat.ammo}/3`; tag = !on ? 'LOCKED' : combat.S.zip || combat.S.mag ? 'ACTIVE' : 'READY'; }
  else if (world.level === 3) { const on = crucible && crucible.owned, left = on ? crucible.heatLeft : 0; s = !on ? 'LOCKED' : left > 0 ? `BURNING ${Math.ceil(left)}s` : P.mass >= crucible.HEAT_COST ? 'READY' : P.mass > 0 ? 'LOW MASS' : 'NO MASS'; tag = !on ? 'LOCKED' : left > 0 ? 'ACTIVE' : P.mass >= crucible.HEAT_COST ? 'READY' : 'LOW MASS'; }
  else { s = !unlocked[FORM.INFLATE] ? 'LOCKED' : P.form === FORM.INFLATE ? 'ACTIVE' : P.mass >= FORGE_COST ? 'READY' : 'LOW MASS'; tag = s; }
  if (s === lastForge) return; lastForge = s;
  const el = $('forge'); el.textContent = s; el.dataset.s = tag;
}
function refreshSecrets() {
  const n = secretCount(), el = $('secrets'); if (!el) return;
  $('secret-count').textContent = `${n} / ${world.secrets.length}`;
  el.innerHTML = world.secrets.map(sc => `<li class="${sc.found ? 'found' : ''}"><b>${sc.found ? sc.name : '???'}</b><span>${sc.found ? 'Found' : sc.hint}</span></li>`).join('');
}
function updateHud() {
  $('mass-num').textContent = String(P.mass);
  $('vial-fill').style.transform = `scaleY(${P.mass / MASS_MAX})`;
  $('forge-fill').style.transform = `scaleX(${P.mass / MASS_MAX})`;
  $('mass-max').hidden = P.mass < MASS_MAX;
  $('vial').classList.toggle('low', P.mass < (world.level === 3 ? 5 : FORGE_COST));
  $('core-count').textContent = world.hub ? `${coreTotal(prof)} / ${CORES_ALL}` : `${stats.cores} / ${world.cores.length}`;
  const hm = world.hpMax || 0, ce = $('cells'); ce.hidden = !hm;
  if (hm) { ce.querySelectorAll('i').forEach((el, i) => el.classList.toggle('on', i < P.hp)); ce.classList.toggle('low', P.hp === 1); ce.setAttribute('aria-label', `Temper ${P.hp} of ${hm}`); }
  updateForge();
}
let hintT = 0, bannerT = 0, tipShown = false;
function hint(text, secs = 2.2) { const el = $('hint'); el.textContent = text; el.classList.add('show'); hintT = secs; }
// A small note at the top left, up for about as long as it takes to read.
function banner(title, sub = '', secs = 0, tip = false) {
  $('banner-title').textContent = title; $('banner-sub').textContent = sub; const el = $('banner'); el.classList.toggle('tip', tip); el.classList.add('show');
  bannerT = secs || clamp(1.9 + 0.034 * (title.length + sub.length), 2.6, 5.6);
}
const showTip = (s, secs) => banner(s.lines[0], s.lines.slice(1).join('\n'), secs, true);
// H, or the ? button: the tip for the marker beside you (again for the next one in reach, then to put it away).
function askTip() {
  if (state !== 'play' || !world.askTip) return;
  const r = world.askTip(); if (!r) { hint('No tip close by'); return; }
  sfx.ui();
  if (r === -1) { if ($('banner').classList.contains('tip')) { $('banner').classList.remove('show'); bannerT = 0; } } else showTip(r, 9);
}
function show(id, on) { $(id).classList.toggle('hidden', !on); }
// fresh: start the sector over even if this profile has a run going in it
function startGame(fresh) {
  sfx.unlock(); sfx.ui();
  if (state === 'boot' || profOpen) return;
  const begin = state === 'win' || state === 'title';
  if (begin) resetGame();
  state = 'play'; show('title', false); show('win', false); show('pause', false); show('hud', true); show('touch', true);
  cam.manualT = 0;
  if (begin) {
    const r = fresh !== true && keepRuns() && world.level ? prof.runs[world.level] : null;
    if (r) { applyRun(r); if (r.cp > 0 || r.cores.length) hint(r.cp > 0 ? `Picked up at checkpoint ${r.cp} · ${r.cores.length} ${r.cores.length === 1 ? 'core' : 'cores'} in hand` : `Picked up where you left off · ${r.cores.length} ${r.cores.length === 1 ? 'core' : 'cores'} in hand`); }
    if (world.hub) enterHall(); else saveRun();
    if (prof && prof.at !== world.level) { prof.at = world.level; profiles.touch(prof); }
  }
  setTimeout(() => { if (!sfx.running && (sfx.sfxOn || sfx.musicOn)) hint(isTouch ? 'No sound? Tap the screen once, and check the silent switch' : 'No sound? Click the game once'); }, 900);
}
function togglePause() {
  if (state === 'play') { state = 'pause'; show('pause', true); if (document.pointerLockElement) document.exitPointerLock(); }
  else if (state === 'pause') { state = 'play'; show('pause', false); }
}
function toggleSound() { sfx.setSfx(!sfx.sfxOn); store.set('alloy-sfx', sfx.sfxOn ? '1' : '0'); labelAudio(); }
function toggleMusic(force) { sfx.setMusic(typeof force === 'boolean' ? force : !sfx.musicOn); store.set('alloy-music', sfx.musicOn ? '1' : '0'); labelAudio(); }
function labelAudio() {
  for (const el of document.querySelectorAll('.btn-sfx')) el.textContent = sfx.sfxOn ? 'Sound: on' : 'Sound: off';
  for (const el of document.querySelectorAll('.btn-music')) el.textContent = sfx.musicOn ? 'Music: on' : 'Music: off';
}
if (store.get('alloy-sfx') === '0') sfx.sfxOn = false;
if (store.get('alloy-music') === '0') sfx.musicOn = false;
labelAudio();
function labelGfx() { $('btn-gfx').textContent = `Graphics: ${quality.mode}`; }
$('btn-gfx').addEventListener('click', () => {
  quality.mode = quality.mode === 'auto' ? 'sharp' : quality.mode === 'sharp' ? 'fast' : 'auto';
  store.set('alloy-gfx', quality.mode); adapted = false; applyQualityMode(); needResize = true; labelGfx(); sfx.ui();
});
labelGfx();
function labelFps() { $('btn-fps').textContent = `Battery saver: ${fpsCap === 30 ? 'on' : 'off'}`; }
labelFps();
$('btn-fps').addEventListener('click', () => { fpsCap = fpsCap === 30 ? 60 : 30; store.set('alloy-fps', String(fpsCap)); fpsAcc = 0; fpsN = 0; slowT = 0; labelFps(); sfx.ui(); });
function win() {
  if (state !== 'play' || settling) return;
  state = 'win'; sfx.win(); char.flash = 1; char.burst(1.5);
  if (document.pointerLockElement) document.exitPointerLock();
  const first = recordWin(), best = prof && prof.best[world.level] > 0 ? prof.best[world.level] : stats.time;
  const all = stats.cores === world.cores.length;
  if (all && !damascus && world.level === 1) { damascus = true; if (prof) { prof.damascus = true; profiles.touch(prof); } refreshSkins(); }
  $('win-time').textContent = fmtTime(stats.time); $('win-cores').textContent = `${stats.cores} / ${world.cores.length}`; $('win-deaths').textContent = String(stats.deaths);
  $('win-mass').textContent = String(P.mass); $('win-best').textContent = fmtTime(best); $('win-secrets').textContent = `${secretCount()} / ${world.secrets.length}`;
  $('win-note').textContent = world.level === 3 ? (all ? 'All six cores carried out of the Crucible. A perfect run.' : `There are ${world.cores.length} Alloy Cores in the Crucible. Can you find them all in one run?`) : world.level === 2 ? (all ? 'All six cores recovered from the Chime-Spires. A perfect run.' : `There are ${world.cores.length} Alloy Cores in the Chime-Spires. Can you find them all in one run?`)
    : all ? 'All six cores recovered. Black Damascus finish forged: pick it on the title or pause screen.' : `Find all ${world.cores.length} Alloy Cores in one run to forge the Black Damascus finish.`;
  $('win-next').textContent = first && world.level < 3 ? `The seal on Sector ${world.level + 1} is ready to melt. Head to the Quicksilver Hall.` : first ? 'Every sector cast so far is beaten. The Quicksilver Hall keeps your records.' : '';
  setTimeout(() => { show('win', true); show('hud', false); show('touch', false); }, 900);
}
function pressPlay() { if (!prof) { sfx.unlock(); openProfiles(); } else startGame(); }
$('btn-play').addEventListener('click', pressPlay);
$('btn-again').addEventListener('click', () => { state = 'title'; startGame(true); });
$('btn-resume').addEventListener('click', () => { sfx.ui(); togglePause(); });
$('btn-restart').addEventListener('click', () => { state = 'title'; startGame(true); });
$('btn-checkpoint').addEventListener('click', () => { togglePause(); die('fall'); });
$('btn-pause').addEventListener('click', togglePause);
$('btn-tip').addEventListener('click', (e) => { e.preventDefault(); askTip(); });
$('btn-next').addEventListener('click', () => toHall());
$('btn-hall').addEventListener('click', () => { sfx.ui(); saveRun(); toHall(); });
$('btn-title').addEventListener('click', () => { sfx.ui(); saveRun(); profiles.flush(); state = 'title'; resetGame(); show('pause', false); show('hud', false); show('touch', false); show('title', true); refreshTitle(); if (!prof) openProfiles(); });
$('btn-profile').addEventListener('click', () => { sfx.unlock(); sfx.ui(); openProfiles(); });
for (const el of document.querySelectorAll('.btn-sfx')) el.addEventListener('click', () => { toggleSound(); sfx.ui(); });
for (const el of document.querySelectorAll('.btn-music')) el.addEventListener('click', () => { toggleMusic(); sfx.ui(); });
for (const wrap of document.querySelectorAll('.skins')) {
  SKINS.forEach((s, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'skin skin-' + i; b.title = s.name; b.setAttribute('aria-label', s.name);
    b.addEventListener('click', () => {
      if (i === 3 && !damascus) { for (const el of document.querySelectorAll('.skin-name')) el.textContent = 'Black damascus · find all 6 Alloy Cores in Sector 1'; sfx.deny(); return; }
      if (i === 4 && !gold) { for (const el of document.querySelectorAll('.skin-name')) el.textContent = `Star gold · find every Sector 1 secret (${goldCount()} / ${L1_SECRETS.length})`; sfx.deny(); return; }
      setSkin(i); sfx.morph();
    }); wrap.appendChild(b);
  });
}
function refreshSkins() { for (const el of document.querySelectorAll('.skin-3')) el.classList.toggle('locked', !damascus); for (const el of document.querySelectorAll('.skin-4')) el.classList.toggle('locked', !gold); }
function setSkin(i, quiet) {
  char.setSkin(i); char.burst(0.8); char.heat = 0.8;
  for (const el of document.querySelectorAll('.skin')) el.classList.toggle('active', el.classList.contains('skin-' + i));
  for (const el of document.querySelectorAll('.skin-name')) el.textContent = SKINS[i].name;
  if (!quiet && prof && prof.skin !== i) { prof.skin = i; profiles.touch(prof); }
}
// wear the finish the profile last chose (if it has earned it)
function wearProfileSkin() { let s = prof ? prof.skin : 0; if (params.get('skin')) s = parseInt(params.get('skin')); s = clamp(s || 0, 0, 4); if ((s === 3 && !damascus) || (s === 4 && !gold)) s = 0; setSkin(s, true); char.heat = 0; refreshSkins(); }
wearProfileSkin();

// ------------------------------------------------------------------ main loop
const STEP = 1 / 120;
let lastOwned = -1;
let last = performance.now(), acc = 0, frame = 0, slowT = 0, fpsAcc = 0, fpsN = 0, lastTimer = '', stepAlt = false, lastPhase = 0;
const prevVel = new V3(), accS = new V3(), accLocal = new V3(), focus = new V3();
const pourState = { top: 0, prog: 0, land: 0 };
const animState = { form: 0, t: 0, phase: 0, run: 0, air: 0, vy: 0, roll: 0, charge: 0, wave: 0, acc: accLocal, pour: null, mass: 0, slam: 0, boost: 0, juggle: 0, attitude: 0, cheer: 0, hasPack: false, hasHarness: false, attack: 0, mag: 0, hang: 0, throwK: 0 };
const _fv = new V3(); let trailAcc = 0, splashAcc = 0, lean = { x: 0, z: 0 };
const _bm = new THREE.Matrix4(), _bq = new THREE.Quaternion(), _bs = new V3();
const loopLast = {};
const setLoop = (name, g, f) => { const k = Math.round(g * 50) + ':' + (f ? Math.round(f / 20) : 0); if (loopLast[name] === k) return; loopLast[name] = k; sfx.loop(name, g, f); };

function updateProbe(n) {
  char.group.visible = false; beadMesh.visible = false; world.probe(true); world.skyGroup.position.copy(focus);
  cubeCam.position.copy(focus);
  if (!cubeInit) { cubeCam.update(renderer, scene); cubeInit = true; }
  else {
    cubeCam.updateMatrixWorld();
    for (let i = 0; i < n; i++) {
      const f = cubeFace; cubeFace = (cubeFace + 1) % 6;
      cubeRT.texture.generateMipmaps = i === n - 1;
      renderer.setRenderTarget(cubeRT, f); renderer.render(scene, cubeCam.children[f]);
    }
    cubeRT.texture.generateMipmaps = true; renderer.setRenderTarget(null);
  }
  char.group.visible = true; beadMesh.visible = beadsOn; world.probe(false); world.skyGroup.position.copy(camera.position);
}

function frameUpdate(dt) {
  animT += dt; frame++;
  updateInput();
  const dg = state === 'play' && !!world.hpMax && P.hp === 1 && P.dead <= 0; if (dg !== lastDanger) { lastDanger = dg; document.body.classList.toggle('danger', dg); }
  if (state === 'play' && hitStop > 0) hitStop -= dt;
  else if (state === 'play') { acc += dt; let n = 0; while (acc >= STEP && n < 8) { step(STEP); acc -= STEP; n++; if (state !== 'play') break; } if (n === 8) acc = 0; }
  else if (state === 'win') { // settle on the ground
    P.vel.x *= 0.9; P.vel.z *= 0.9; ctl.wx = ctl.wz = 0; ctl.jumpHeld = false; acc += dt; let n = 0;
    while (acc >= STEP && n < 8) { const s = state; state = 'play'; settling = true; const t0 = stats.time; step(STEP); stats.time = t0; settling = false; state = s; acc -= STEP; n++; }
  }
  else if (state === 'cine') { if (cine && cine.hall) updateHallCine(dt); else updateCine(dt); }
  attract += ((state === 'title' || state === 'boot' ? 1 : 0) - attract) * Math.min(1, dt * 2.2);
  if (state === 'title' || state === 'boot') { P.yaw = Math.PI; }

  // character animation state
  const hs = Math.hypot(P.vel.x, P.vel.z);
  if (dt > 0) { accS.copy(P.vel).sub(prevVel).divideScalar(Math.max(dt, 0.004)); prevVel.copy(P.vel); }
  if (accS.length() > 60) accS.setLength(60);
  const cy = Math.cos(-P.yaw), sy = Math.sin(-P.yaw);
  const lx2 = accS.x * cy + accS.z * sy, lz2 = -accS.x * sy + accS.z * cy;
  accLocal.x += (lx2 - accLocal.x) * Math.min(1, dt * 10); accLocal.z += (lz2 - accLocal.z) * Math.min(1, dt * 10);
  if (P.onGround) P.phase += (hs * 1.5 + Math.min(1, hs / 2) * 2.0) * dt;
  animState.form = P.form; animState.t = animT; animState.phase = P.phase; animState.mass = P.mass;
  // standing around: first an attitude pose, then (after a while) juggling the spare droplets
  const still = state === 'play' && P.dead <= 0 && P.form === FORM.SOLID && P.onGround && hs < 0.2 && Math.hypot(ctl.wx, ctl.wz) < 0.05 && !P.pour;
  P.idleT = still ? P.idleT + dt : 0;
  animState.attitude += ((P.idleT > 1.3 ? 1 : 0) - animState.attitude) * Math.min(1, dt * 4);
  animState.juggle += ((P.idleT > 9 ? 1 : 0) - animState.juggle) * Math.min(1, dt * (P.idleT > 9 ? 2.5 : 9));
  if (P.idleT > 12) secret('showoff');
  animState.slam = P.slam ? 1 : 0; animState.boost = P.boostFx;
  animState.hasPack = cine && !cine.mag && !cine.hall ? cine.pack : unlocked[FORM.INFLATE];
  animState.hasHarness = cine && cine.mag ? cine.pack : combat.owned;
  animState.attack = combat.attackK; animState.hang += (combat.hang - animState.hang) * Math.min(1, dt * 14); animState.throwK = combat.S.throwT / 0.3;
  animState.mag += ((cine && cine.mag ? (cine.magK || 0) : combat.S.zip ? 0 : combat.S.magK) - animState.mag) * Math.min(1, dt * 12);
  animState.cheer += ((cine ? (cine.hall ? (cine.hall === 'unseal' && cine.t > 2.2 ? 1 : 0) : cine.landed ? 1 : cine.infl ? 0 : 0.4) : 0) - animState.cheer) * Math.min(1, dt * 8);
  animState.run += ((P.onGround ? Math.min(1, hs / 7) : 0) - animState.run) * Math.min(1, dt * 12);
  animState.air += ((P.onGround || state === 'title' || state === 'boot' ? 0 : 1) - animState.air) * Math.min(1, dt * 14);
  animState.vy = P.vel.y; animState.roll = P.roll;
  animState.charge = P.form === FORM.SPRING && P.onGround && hs < 0.5 ? 0.12 + 0.06 * Math.sin(animT * 5) : 0;
  animState.wave += ((state === 'title' || state === 'boot' || state === 'win' ? 1 : 0) - animState.wave) * Math.min(1, dt * 4);
  if (P.pour) {
    const drop = Math.max(0.5, P.pour.top - P.pour.bottom);
    pourState.top = P.pour.top - P.pos.y; pourState.land = P.pour.land; pourState.prog = clamp(pourState.top / drop, 0, 1) * 0.5 + clamp(P.pour.land / 0.55, 0, 1) * 0.5;
    animState.pour = pourState;
  } else animState.pour = null;

  char.group.position.copy(P.pos);
  if (P.form === FORM.INFLATE) char.group.rotation.set(clamp(-accLocal.z * 0.012, -0.2, 0.2), P.yaw, clamp(accLocal.x * 0.012, -0.2, 0.2), 'YXZ');
  else {
    // lean into turns and into acceleration while running
    const k = P.form === FORM.SOLID && P.onGround && state === 'play' ? Math.min(1, hs / 5) : 0;
    const tilt = combat.rideTilt;   // riding a metronome weight: lean with its rod
    if (tilt !== null && tilt !== undefined) { lean.z += (tilt - lean.z) * Math.min(1, dt * 20); lean.x += (0 - lean.x) * Math.min(1, dt * 9); }
    else { lean.z += (clamp(-accLocal.x * 0.0075, -0.17, 0.17) * k - lean.z) * Math.min(1, dt * 9); lean.x += (clamp(accLocal.z * 0.0045, -0.1, 0.12) * k - lean.x) * Math.min(1, dt * 9); }
    char.group.rotation.set(lean.x, (state === 'win' ? P.yaw + (Math.atan2(camera.position.x - P.pos.x, camera.position.z - P.pos.z) - P.yaw) * animState.wave : P.yaw) + combat.spin(), lean.z, 'YXZ');
  }
  char.mesh.visible = !(P.invuln > 0 && P.dead <= 0 && state === 'play' && Math.floor(animT * 18) % 2 === 0);

  updateCamera(dt);
  focus.copy(P.pos); focus.y += 0.8;
  world.uPlayer.value.copy(P.pos);
  world.update(dt, animT, focus);
  if (world.updateTips) {
    const auto = world.updateTips(dt, P.pos, camera.position, animT, state === 'play' && P.dead <= 0);
    if (auto && state === 'play') showTip(auto, 7);
    const on = state === 'play' && !!world.tip.near;
    if (on !== tipShown) {
      tipShown = on; $('btn-tip').classList.toggle('on', on);
      if (on && prof && !prof.seen.tips) { prof.seen.tips = true; profiles.touch(prof); hint(isTouch ? 'Tips are tucked away from here on · tap ? for one' : 'Tips are tucked away from here on · press H for one', 4.2); }
    }
  } else if (tipShown) { tipShown = false; $('btn-tip').classList.remove('on'); }
  world.skyGroup.position.copy(camera.position);
  char.update(dt, animState, camera);
  if (!char.mesh.visible) { char.harness.visible = false; for (const w of char.wrists) w.visible = false; char.pack.visible = false; }   // attachments blink with the body
  combat.frame(dt, animT); crucible.frame(dt, animT);
  // effects: Forge exhaust and vapour trail, falls spray
  if (P.form === FORM.INFLATE && (state === 'play' || state === 'cine')) {
    trailAcc += dt * (26 + 30 * P.boostFx);
    while (trailAcc >= 1) {
      trailAcc -= 1;
      // a thin spiral of vapour curling away under the balloon, plus the odd spark from the burners
      const a = animT * 6.5, rr = 0.2 + 0.08 * Math.sin(animT * 2.3);
      fx.emit(P.pos.x + Math.cos(a) * rr, P.pos.y + 0.2, P.pos.z + Math.sin(a) * rr, Math.cos(a + 1.6) * 0.9 - P.vel.x * 0.2, -1.9 - Math.random() * 0.6, Math.sin(a + 1.6) * 0.9 - P.vel.z * 0.2, 1.0, 0.16, 0.5, 0.72, 1.0, { grow: 2.2, drag: 1.3, a: 0.2 });
      if (Math.random() < 0.3 + P.boostFx) { char.nozzlePos(Math.random() < 0.5 ? 0 : 1, _fv);
        fx.emit(_fv.x, _fv.y, _fv.z, (Math.random() - 0.5) * 1.2 - P.vel.x * 0.1, -2.5 - Math.random() * 2, (Math.random() - 0.5) * 1.2 - P.vel.z * 0.1, 0.4, 0.09 + P.boostFx * 0.08, 2.6, 1.0, 0.2, { drag: 1, grav: 3, a: 0.9 }); }
    }
  }
  if (world.fallsSplash && camera.position.distanceToSquared(world.fallsSplash) < 2500) {
    splashAcc += dt * 14;
    while (splashAcc >= 1) { splashAcc -= 1; const s0 = world.fallsSplash; fx.emit(s0.x + (Math.random() - 0.5) * 1.2, s0.y, s0.z + (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 2, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 2, 0.7, 0.4, 0.5, 0.9, 1.3, { grav: 5, grow: 1.2 }); }
  }
  if (P.slam) { char.heat = Math.max(char.heat, 0.8); fx.emit(P.pos.x + (Math.random() - 0.5) * 0.5, P.pos.y + 1.2, P.pos.z + (Math.random() - 0.5) * 0.5, 0, 3, 0, 0.3, 0.4, 2.4, 0.9, 0.2, { grow: 1 }); }
  { const ps = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)); fx.setScale(ps); if (world.setEmberScale) world.setEmberScale(ps); }
  fx.update(dt);
  beadsOn = false;
  beads.forEach((b, i) => { if (b.on) beadsOn = true; _bs.setScalar(b.on ? (b.t > 7.5 && Math.floor(animT * 14) % 2 ? 0.055 : 0.14) : 0.0001); _bm.compose(b.pos, _bq, _bs); beadMesh.setMatrixAt(i, _bm); });
  beadMesh.instanceMatrix.needsUpdate = true; beadMesh.visible = beadsOn;

  // continuous sounds
  if (sfx.running) {
    const play = state === 'play' && P.dead <= 0;
    if (play && P.onGround && P.form === FORM.SOLID && hs > 2) { const ph = Math.floor(P.phase / Math.PI); if (ph !== lastPhase) { lastPhase = ph; stepAlt = !stepAlt; sfx.step(stepAlt); if (hs > 4.5) fx.burst(P.pos.x, P.pos.y + 0.06, P.pos.z, 3, 1.1, 0.35, 0.2, 0.5, 0.42, 0.8, { flat: true, drag: 3, a: 0.35, grow: 1 }); } }
    setLoop('roll', play && P.form === FORM.BALL && P.onGround ? Math.min(0.5, hs / 30) : 0, 160 + hs * 24);
    setLoop('float', (play || state === 'cine') && P.form === FORM.INFLATE ? 0.2 + 0.25 * P.boostFx : 0, 800 + 900 * P.boostFx);
    setLoop('wind', play ? clamp(Math.max(Math.abs(P.vel.y) - 9, hs - 11) / 30, 0, 0.22) + (P.inVent ? 0.2 : 0) : 0, 420 + hs * 12);
    setLoop('pour', play && P.pour && P.pour.land <= 0 ? 0.3 : 0);
    setLoop('mag', play || state === 'cine' ? animState.mag * (0.1 + 0.04 * combat.ammo) + (combat.S.zip ? 0.12 : 0) : 0, 420 + 260 * combat.ammo + (combat.S.zip ? 500 : 0));   // gain, low-pass cutoff: brighter with iron in orbit or on a zip
    { let k = 0; if (world.hub && state !== 'pause' && state !== 'title') for (const pt of world.hub.portals) if (pt.open) k = Math.max(k, 1 / (1 + (Math.hypot(P.pos.x - pt.x, P.pos.z - pt.z) / 4.5) ** 2));
      setLoop('portal', world.hub && state !== 'pause' && state !== 'title' ? 0.025 + 0.11 * k : 0, 700 + 2600 * k); }
    const dw = P.pos.distanceTo(world.waterPos); setLoop('water', state === 'pause' ? 0 : 0.26 / (1 + (dw / 10) ** 2));
    let dh = 1e9; for (const hz of world.hazards) dh = Math.min(dh, Math.hypot(P.pos.x - hz.x, P.pos.z - hz.z, P.pos.y - hz.min.y));
    setLoop('hum', state === 'pause' ? 0 : 0.09 / (1 + (dh / 4.5) ** 2));
    { const l3 = world.level === 3; setLoop('furnace', l3 && state !== 'pause' ? 0.16 + 0.1 * clamp(1 - (P.pos.y - world.killY) / 30, 0, 1) : 0, 320 + 300 * clamp(1 - (P.pos.y - world.killY) / 30, 0, 1)); setLoop('heat', l3 && (play || state === 'cine') ? crucible.heatK * 0.22 : 0, 900); }
  }
}

function render() {
  renderer.shadowMap.needsUpdate = true;
  composer.render();
  // reflections are refreshed after the main view so the shadow map already exists; a few frames of lag is invisible
  updateProbe(quality.cubeFaces);
}

// Pacing. Drawing more often than the eye needs is pure heat: a 120 Hz phone would otherwise render every frame twice
// as often as a 60 Hz one. Normal pacing draws at most once per 10 ms (60 on 60/120 Hz screens, 72 on 144, 90 on 90);
// battery saver draws about 30 a second. While paused nothing moves, so the picture is held instead of redrawn.
let redraw = 4;
for (const ev of ['pointerup', 'keyup', 'click']) window.addEventListener(ev, () => { redraw = 6; }, true);
function tick(now) {
  requestAnimationFrame(tick);
  if (now - last < (fpsCap === 30 ? 28 : 10)) return;
  if (state === 'pause' && !needResize) { if (redraw <= 0) { last = now; return; } redraw--; } else redraw = 4;
  if (needResize) { resize(); needResize = false; }
  const raw = (now - last) / 1000, dt = Math.min(raw, 0.05); last = now;
  frameUpdate(dt);
  render();

  // HUD timers
  if (state === 'play') { const s = fmtTime(stats.time); if (s !== lastTimer) { lastTimer = s; $('timer').textContent = s; } updateForge(); if (isTouch) $('btn-magnet').classList.toggle('down', world.level === 3 ? crucible.hot : combat.S.mag); if ((powOwned() ? 1 : 0) !== lastOwned) { lastOwned = powOwned() ? 1 : 0; refreshForms(); if (lastOwned) saveRun(); } }
  if (hintT > 0) { hintT -= dt; if (hintT <= 0) $('hint').classList.remove('show'); }
  if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('banner').classList.remove('show'); }

  // adaptive resolution: only ever steps down, never below the floor, and applies at the start of a frame
  if (raw < 0.2 && (state === 'play' || state === 'title')) { fpsAcc += raw; fpsN++; }
  if (fpsN >= 50) {
    const avg = fpsAcc / fpsN; fpsAcc = 0; fpsN = 0;
    if (avg > (fpsCap === 30 ? 1 / 22 : 1 / 43) && quality.mode !== 'sharp' && !params.get('pr')) {
      slowT++;
      if (slowT >= 2) { slowT = 0; if (quality.cubeFaces > 1) quality.cubeFaces = 1; else if (quality.grass > 0.61) { quality.grass = 0.6; world.setGrass(0.6); } else if (quality.pr > quality.floor + 0.01) { quality.pr = Math.max(quality.floor, quality.pr - 0.25); adapted = true; needResize = true; } }
    } else slowT = 0;
  }
}

// ------------------------------------------------------------------ boot: compile + warm up behind the loader, then reveal
const nextFrame = () => new Promise(r => requestAnimationFrame(r));
// everything that depends on which sector is loaded
function applyLevel() {
  cols = world.colliders;
  const th = world.theme, L2 = world.level === 2, L3 = world.level === 3;
  scene.fog.color.setRGB(th.fog[0], th.fog[1], th.fog[2]); scene.fog.density = th.fogD;
  renderer.toneMappingExposure = th.exposure; bloom.strength = th.bloom; bloom.threshold = th.bloomT; scene.environmentIntensity = th.env; sfx.setTrack(th.track);
  world.uEnv.value = cubeRT.texture; char.uniforms.uSunDir.value.copy(world.sunDir);
  beadMesh.geometry = world.dropGeo; beadMesh.material = world.beadMat; fx.uniforms.uTex.value = world.haloTex;
  for (const sc of world.secrets) sc.found = foundSecrets.has(sc.id);
  if (combat) combat.dispose();
  combat = createCombat({
    scene, world, P, FORM, FORMS, ctl, sfx, fx, char, camera, cam, beads, isTouch, hint, banner, secret, groundAt, setForm,
    hurt: (nx, nz) => hurt(nx, nz), cols: () => cols, playing: () => state === 'play', onHarness: () => startCine(false, 'mag'),
    hp: () => P.hp, hpMax: world.hpMax || 0, heal, onFinale: () => { checkPortal('finale'); saveRun(); },
  });
  if (crucible) crucible.dispose();
  crucible = createCrucible({
    scene, world, P, FORM, FORMS, ctl, sfx, fx, char, cam, beads, isTouch, hint, banner, secret, groundAt, setForm, addMass, heal,
    hurt: (nx, nz) => hurt(nx, nz), playing: () => state === 'play', startCine: (had, kind) => startCine(had, kind), combat: () => combat, hitStop: (t) => { hitStop = Math.max(hitStop, t); },
  });
  cubeInit = false; lastForge = ''; lastInfl = null; lastOwned = -1;
  document.body.classList.toggle('l2', L2); document.body.classList.toggle('l3', L3); document.body.classList.toggle('hub', !!world.hub); document.body.classList.remove('mag');
  $('btn-magnet').textContent = L3 ? 'Heat' : 'Magnet';
  if (world.setEmberScale) world.setEmberScale(renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)));
  $('form-' + FORM.INFLATE).hidden = L2;
  $('pow-name').textContent = L3 ? 'White Heat' : L2 ? 'Mag-Gyro' : 'Alloy Forge';
  $('sector-lbl').textContent = world.sector; $('sector-name').textContent = world.name;
  $('title-eyebrow').textContent = `${world.name} · ${world.sector}`;
  $('title-lede').textContent = world.hub ? 'Every sector hangs here as a mirror of quicksilver. Step into one that is open; finish a sector to melt the seal on the next.' : L3 ? 'A foundry the size of a cathedral, hung over a sea of molten metal. Flow under the presses, time the drop-hammers, and take the Kiln Heart: burning white-hot gives every shape a new trick, and the way out needs all of them.' : L2 ? 'Rock spires hung with bells, gongs and giant tuning forks, guarded by four kinds of chimeback. Read their attacks, keep your three temper cells, and put the Mag-Gyro harness to work: it flings iron, hauls a wrecking ball, rides coil lines and swinging weights.' : 'Melt, coil, roll and inflate across the floating islands. Fill your vial with mercury, recover the Alloy Cores and open the sector gate.';
  $('win-eyebrow').textContent = `${world.sector} complete`;
  $('btn-next').textContent = 'To the Hall';
  $('help-jump').textContent = L3 ? 'Jump, hold again in mid-air to glide' : 'Jump, hold again in mid-air for Forge inflation';
  $('help-pow').textContent = L3 ? 'Spin strike, and White Heat once you take the Kiln Heart' : 'Spin strike, and the magnet once you find its harness';
  $('help-touch').textContent = L3 ? 'Jump, attack and change form. HEAT appears once you take the Kiln Heart' : 'Jump, attack and change form. MAGNET appears once you find its harness';
  refreshSecrets(); refreshTitle();
}
let switching = false;
// from: the sector you are stepping out of, when the destination is the hall (you arrive in front of its mirror)
async function switchLevel(n, thenStart, o = {}) {
  if (switching || state === 'boot') return;
  arriveFrom = n === 0 ? (o.from | 0) : 0;
  if (n === world.level) { if (thenStart) { state = 'title'; startGame(o.fresh); } return; }
  switching = true; state = 'boot';
  if (document.pointerLockElement) document.exitPointerLock();
  const ld = $('loader'); ld.classList.remove('done'); setLoad(0.15, `Travelling to ${LEVELS[n].name}`);
  show('title', false); show('win', false); show('pause', false); show('hud', false); show('touch', false);
  $('hint').classList.remove('show'); hintT = 0; $('banner').classList.remove('show'); bannerT = 0;   // nothing said in one place follows you to the next
  await new Promise(r => setTimeout(r, 520));   // let the loader fade in before the build blocks the page
  $('fade').classList.remove('on');
  if (cine) { cine = null; show('cine', false); cineBeam.visible = false; cineRays.visible = false; }
  scene.remove(worldRoot); world.dispose();
  worldRoot = new THREE.Group(); scene.add(worldRoot);
  world = buildWorld(worldRoot, { touch: isTouch, lowShadow: isTouch, level: n }); world.setGrass(quality.grass);
  levelNo = n;
  bakeEnv(); applyLevel(); resetGame(); state = 'boot';
  setLoad(0.6, 'Forging shaders'); await nextFrame();
  try { await renderer.compileAsync(scene, camera); } catch (_) {}
  setLoad(0.85, 'Polishing chrome');
  for (let i = 0; i < 8; i++) { await nextFrame(); setLoad(0.85 + 0.15 * (i / 7)); }
  world.redrawSigns();
  state = 'title'; last = performance.now(); switching = false;
  ld.classList.add('done');
  if (thenStart) startGame(o.fresh); else if (prof) show('title', true); else openProfiles();
}

async function boot() {
  applyLevel();
  resetGame(); state = 'boot';
  resize(); needResize = false;
  setLoad(0.4, 'Forging shaders');
  await nextFrame();
  try { await renderer.compileAsync(scene, camera); } catch (_) {}
  setLoad(0.7, 'Polishing chrome');
  const fonts = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('700 84px "Saira Condensed"'), document.fonts.load('500 52px "Saira Condensed"')]).catch(() => {}) : Promise.resolve();
  const times = [];
  for (let i = 0; i < 14; i++) { const t0 = performance.now(); frameUpdate(1 / 60); render(); await nextFrame(); times.push(performance.now() - t0); setLoad(0.7 + 0.3 * (i / 13)); }
  times.sort((a, b) => a - b); const med = times[Math.floor(times.length / 2)];
  if (med > 30 && quality.mode === 'auto' && !params.get('pr')) { quality.pr = Math.max(quality.floor, quality.pr - 0.5); quality.cubeFaces = 1; adapted = true; resize(); }
  await Promise.race([fonts, new Promise(r => setTimeout(r, 1200))]);
  world.redrawSigns();
  state = 'title'; last = performance.now();
  requestAnimationFrame(tick);
  await nextFrame(); await nextFrame();
  $('loader').classList.add('done'); if (state === 'title') { if (prof) show('title', true); else openProfiles(); }
  profiles.initCloud();
}
boot();

// test hooks
window.__alloy = { renderer, composer, render, frameUpdate, get fpsCap() { return fpsCap; }, heal, checkPortal, die, groundAt, bloom, camera, P, get world() { return world; }, get combat() { return combat; }, get crucible() { return crucible; }, switchLevel, hint, banner, ctl, cam, unlocked, stats, FORM, FORMS, step: (dt) => { if (state === 'cine') endCine(true); step(dt); }, endCine, get cine() { return cine; }, pressJump, releaseJump, requestForm, setForm, startGame, char, quality, sfx, beads, hurt, addMass, slam, boost, meltDown, meltUp, secret, party, fx, foundSecrets, get state() { return state; }, get frame() { return frame; }, animState, get prof() { return prof; }, profiles, saveRun, hall, win };
