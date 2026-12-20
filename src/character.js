// Kiln's visible rig and the equipment that rides on it.
import { sculpt } from './sculpt.js';
import { KilnMotion } from './kiln.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Combine the rigid hardware once in the moving parent’s local frame.
// Gauge needle, exhaust flames and the spinning gyro stay independent.
function batchFittings(root, dynamic = []) {
  const groups = new Map();
  root.updateWorldMatrix(true,true);
  const inv = root.matrixWorld.clone().invert();
  function add(node) {
    if (dynamic.includes(node)) return;
    if (node.isMesh) {
      if (!groups.has(node.material)) groups.set(node.material,[]);
      groups.get(node.material).push(node);
    }
    node.children.forEach(add);
  }
  add(root);
  for (const [material,list] of groups) {
    if (list.length < 2) continue;
    const parts = list.map(o => o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)));
    const merged = mergeGeometries(parts);
    for (const part of parts) part.dispose();
    if (!merged) continue;
    for (const mesh of list) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
    }
    root.add(new THREE.Mesh(merged,material));
  }
}

export const FORM = { SOLID: 0, PUDDLE: 1, SPRING: 2, BALL: 3, INFLATE: 4 };
export const NP = 14;

export const SKINS = [
  { name: 'Tempered steel' },
  { name: 'Molten bronze' },
  { name: 'Oil-slick titanium' },
  { name: 'Black damascus' },
  { name: 'Star gold' },
];

const TAU=2*Math.PI;
const lerp = (a,b,t) => a+(b-a)*t;
const target=new THREE.Vector3(),arm=new THREE.Vector3();
const puff=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),.724);

export class Character {
  constructor(envTexture){
    this.group=new THREE.Group();
    this.squash=new THREE.Vector3(1,1,1);
    this.squashY=1;this.squashV=0;this.skin=0;
    this.flash=this.heat=this.white=this.party=this.wobble=this.soft=this.meltT=this.infl=0;
    this.uniforms={
      uEnv:{value:envTexture},uSunDir:{value:new THREE.Vector3(.4,.8,.3).normalize()},
      uSkin:{value:0},uStretch:{value:this.squash},uAct:{value:new THREE.Vector4()},
      uOpen:{value:new THREE.Vector2()},
      uShapes:{value:new THREE.Vector4(1,0,0,0)},uTime:{value:0},uHeat:{value:0},
      uTemper:{value:1},uWhite:{value:0},uFlash:{value:0},uRipple:{value:0},
      uShield:{value:0},uParty:{value:0}
    };
    this.rig=sculpt(this.uniforms);
    this.motion=new KilnMotion(this.rig);
    this.mesh=this.rig.mesh;this.group.add(this.mesh);
    this._buildPack();
    this._buildHarness();
    batchFittings(this.pack,[this.needle,...this.flames]);
    batchFittings(this.harness,[this.ringTilt]);
    batchFittings(this.ringSpin);
    this.wrists.forEach(w=>batchFittings(w));
  }

  _buildPack() {
    const brass = new THREE.MeshStandardMaterial({ color: 0xe0a64c, metalness: 1, roughness: 0.28, envMapIntensity: 1.6 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x8a94a8, metalness: 0.95, roughness: 0.32, envMapIntensity: 1.5 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x262b36, metalness: 0.85, roughness: 0.45 });
    const pack = this.pack = new THREE.Group();
    const add = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); pack.add(o); return o; };
    // mounting plate + dome (bulging backwards, -z)
    add(new THREE.CylinderGeometry(0.165, 0.175, 0.05, 28).rotateX(Math.PI / 2), dark, 0, 0, -0.015);
    add(new THREE.SphereGeometry(0.15, 28, 14, 0, TAU, 0, Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 1, 0.8), steel, 0, 0, -0.03);
    add(new THREE.TorusGeometry(0.152, 0.02, 10, 36), brass, 0, 0, -0.035);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.39; add(new THREE.SphereGeometry(0.014, 8, 6), steel, Math.cos(a) * 0.152, Math.sin(a) * 0.152, -0.052); }
    // grille slats
    for (let i = -1; i <= 1; i++) add(new THREE.BoxGeometry(0.1 - Math.abs(i) * 0.02, 0.013, 0.02), dark, 0, 0.012 + i * 0.03, -0.146 + Math.abs(i) * 0.006);
    // furnace ports: brass bezels with a glowing lens
    this.portMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 0.5, 0.1) });
    this.ports = [];
    for (const [px, py] of [[0, 0.092], [-0.094, -0.05], [0.094, -0.05]]) {
      const n = new THREE.Vector3(px, py, -Math.sqrt(Math.max(0.0001, 0.15 * 0.15 - px * px - py * py)) * 0.8).normalize();
      const g = new THREE.Group(); g.position.set(n.x * 0.125, n.y * 0.125, -0.03 + n.z * 0.125); g.lookAt(g.position.clone().add(n)); pack.add(g);
      g.add(new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.011, 8, 22), brass));
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.031, 20), this.portMat); lens.position.z = 0.004; g.add(lens);
      this.ports.push(g);
    }
    // side tanks and thrusters
    this.flames = [];
    const fm = this.flameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 0.95, 0.18), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
    const fm2 = this.flameMat2 = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.9, 1.2), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
    this.nozzles = [];
    for (const sx of [-1, 1]) {
      add(new THREE.CapsuleGeometry(0.042, 0.1, 6, 14), steel, sx * 0.185, 0.0, 0.0); add(new THREE.TorusGeometry(0.044, 0.008, 8, 20).rotateX(Math.PI / 2), brass, sx * 0.185, 0.03, 0.0);
      add(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 10).rotateZ(Math.PI / 2), dark, sx * 0.15, 0.03, -0.01);
      const nz = new THREE.Group(); nz.position.set(sx * 0.185, -0.1, 0.0); nz.rotation.z = sx * 0.2; pack.add(nz);
      nz.add(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.05, 0.075, 16, 1, true), dark));
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.009, 8, 20).rotateX(Math.PI / 2), brass); rim.position.y = -0.037; nz.add(rim);
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.3, 12, 1, true).rotateX(Math.PI).translate(0, -0.15, 0), fm); f.position.y = -0.04; nz.add(f);
      const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.17, 10, 1, true).rotateX(Math.PI).translate(0, -0.085, 0), fm2); f2.position.y = -0.04; nz.add(f2);
      this.flames.push(f, f2); this.nozzles.push(nz);
    }
    // mass gauge on a little stalk at the top
    const gauge = new THREE.Group(); gauge.position.set(0, 0.2, -0.02); pack.add(gauge);
    gauge.add(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.07, 8).translate(0, -0.045, 0.02), dark));
    gauge.add(new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.035, 24).rotateX(Math.PI / 2), brass));
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.047, 24).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 0.68, 0.58) })); face.position.z = -0.019; gauge.add(face);
    const ticks = [0x2a2a30,0xb01818].map(color=>new THREE.MeshBasicMaterial({color}));
    for (let i = 0; i < 7; i++) { const a = 2.2 - i / 6 * 4.4, tk = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.011, 0.002), ticks[i>4 ? 1 : 0]); tk.position.set(-Math.sin(a) * 0.037, Math.cos(a) * 0.037, -0.021); tk.rotation.z = a; gauge.add(tk); }
    this.needle = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.04, 0.003).translate(0, 0.016, 0), new THREE.MeshBasicMaterial({ color: 0xc81e1e })); this.needle.position.set(0, 0, -0.023); gauge.add(this.needle);
    this.gauge = gauge;
    this.packS = 0; this.thrust = 0; this.boost = 0;
    this.group.add(pack);
  }
  // The Mag-Gyro harness: a tilted gyro ring round the body, a reactor on the chest and back held by crossed straps, copper coils on the wrists.
  _buildHarness() {
    const gold = new THREE.MeshStandardMaterial({ color: 0xe9a84a, metalness: 1, roughness: 0.24, envMapIntensity: 1.7 });
    const copper = new THREE.MeshStandardMaterial({ color: 0xd9733a, metalness: 1, roughness: 0.3, envMapIntensity: 1.6 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x23262f, metalness: 0.85, roughness: 0.42 });
    const steel = new THREE.MeshStandardMaterial({ color: 0xaab4c8, metalness: 1, roughness: 0.18, envMapIntensity: 1.8 });
    const leather = new THREE.MeshStandardMaterial({ color: 0x5c3b22, metalness: 0.05, roughness: 0.78 });
    this.coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 1.3, 2.4) });
    const H = this.harness = new THREE.Group(); H.visible = false;
    const add = (g, m, parent = H, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); parent.add(o); return o; };
    // crossed straps, with a reactor where they meet front and back
    for (const sg of [-1, 1]) { const st = add(new THREE.TorusGeometry(0.218, 0.017, 8, 40).scale(1, 1, 1.6).rotateY(Math.PI / 2), leather); st.rotation.z = sg * 0.72; }
    for (const sz of [1, -1]) {
      const r = new THREE.Group(); r.position.z = sz * 0.212; if (sz < 0) r.rotation.y = Math.PI; H.add(r);
      const k = sz > 0 ? 1 : 0.8;
      add(new THREE.CylinderGeometry(0.086 * k, 0.094 * k, 0.03, 24).rotateX(Math.PI / 2), dark, r);
      add(new THREE.TorusGeometry(0.074 * k, 0.019 * k, 10, 28), gold, r, 0, 0, 0.012);
      add(new THREE.CircleGeometry(0.06 * k, 24), this.coreMat, r, 0, 0, 0.02);
      for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.7854; add(new THREE.SphereGeometry(0.012 * k, 8, 6), steel, r, Math.cos(a) * 0.094 * k, Math.sin(a) * 0.094 * k, 0.014); }
    }
    // the gyro ring: gold outside, a dark race inside, one copper coil, two steel bearings
    const tilt = this.ringTilt = new THREE.Group(); tilt.rotation.set(0.3, 0, 0.3); H.add(tilt);
    const spin = this.ringSpin = new THREE.Group(); tilt.add(spin);
    const RR = this.ringR = 0.6;
    add(new THREE.TorusGeometry(RR, 0.033, 12, 72).rotateX(Math.PI / 2), gold, spin);
    add(new THREE.TorusGeometry(RR - 0.03, 0.022, 8, 72).rotateX(Math.PI / 2), dark, spin);
    add(new THREE.TorusGeometry(RR, 0.052, 10, 14, 0.62).rotateX(Math.PI / 2), copper, spin);
    for (let i = 0; i < 5; i++) { const a = -(0.06 + i * 0.125); const c = add(new THREE.TorusGeometry(0.058, 0.01, 6, 16), gold, spin, Math.cos(a) * RR, 0, Math.sin(a) * RR); c.rotation.y = -a; }
    for (const a of [2.2, 4.3]) add(new THREE.SphereGeometry(0.055, 14, 10), steel, spin, Math.cos(a) * RR, 0, Math.sin(a) * RR);
    this.group.add(H);
    // wrist coils follow the arms
    this.wrists = [];
    for (let i = 0; i < 2; i++) {
      const w = new THREE.Group(); w.visible = false;
      for (let k = 0; k < 3; k++) add(new THREE.TorusGeometry(0.088, 0.02, 8, 20).rotateX(Math.PI / 2), copper, w, 0, (k - 1) * 0.04, 0);
      this.group.add(w); this.wrists.push(w);
    }
    this.harS = 0; this.ringA = 0; this._wy = new THREE.Vector3(0, 1, 0);
  }
  // world position of a point on the gyro ring (for the orbiting iron and the sparks)
  ringPoint(a, out) { const r = this.ringR + 0.12; return this.ringTilt.localToWorld(out.set(Math.cos(a) * r, 0, Math.sin(a) * r)); }
  // world position of a fist (0 = left, 1 = right)
  handPos(i,out){return this.group.localToWorld(out.copy(this.motion.now.limbs[i].hand).multiply(this.squash));}
  // world position of a thruster mouth (for the exhaust trail)
  nozzlePos(i, out) { return this.nozzles[i].localToWorld(out.set(0, -0.08, 0)); }

  setSkin(i) { this.skin = i; this.uniforms.uSkin.value = i; }

  burst(power=1){
    this.motion.splash(power);
    this.wobble=Math.min(1,Math.max(this.wobble,power));
  }
  morph(){this.meltT=.112;this.heat=1;this.burst(1);}
  kickSquash(v){this.squashV+=v;}

  update(dt,s){
    this.meltT=Math.max(0,this.meltT-dt);
    this.soft=Math.max(0,this.soft-dt);
    this.flash=Math.max(0,this.flash-3*dt);
    this.heat=Math.max(0,this.heat-2.2*dt);
    this.wobble=Math.max(0,this.wobble-1.62*dt,this.soft*.72);
    const n=Math.max(1,Math.ceil(dt*120)),d=dt/n;
    for(let i=0;i<n;i++){
      this.squashV+=((1-this.squashY)*260-this.squashV*18)*d;
      this.squashY=Math.min(1.37,Math.max(.66,this.squashY+this.squashV*d));
    }
    this.motion.update(dt,s,this);
    const inflate=s.form===FORM.INFLATE, f=this.infl;
    this.boost=lerp(this.boost,s.boost||0,1-Math.exp(-dt*14));
    const p=this.motion.now;
    const showPack = s.hasPack !== false && !s.pour && this.meltT <= 0 && !(s.slam > 0.5) && (s.form === FORM.SOLID || inflate);
    this.packS = lerp(this.packS, showPack ? 1 : 0, 1 - Math.exp(-dt * (showPack ? 9 : 22)));
    this.pack.visible = this.packS > 0.03;
    if(this.pack.visible){
      // Below the glowing shoulder fold, clear of the eye as he inflates.
      this.pack.position.set(0,-.235,-.409).applyQuaternion(this.motion.chest)
        .add(p.head).multiply(this.squash).lerp(target.set(0,1.663,-.517),f);
      this.pack.quaternion.copy(this.motion.chest).slerp(puff,f);
      this.pack.scale.setScalar(Math.max(.001,this.packS*lerp(1.31,2.34,f)));
    }
    this.thrust = lerp(this.thrust, inflate ? 1 + 0.9 * this.boost : s.air > 0.5 && s.vy > 1 ? 0.55 : 0, 1 - Math.exp(-dt * 12));
    for (let i = 0; i < this.flames.length; i++) { const fl = this.flames[i]; fl.visible = this.thrust > 0.05; const fl0 = inflate ? 0.3 + 1.1 * this.boost : this.thrust; fl.scale.set(0.8 + 0.3 * Math.random(), Math.max(0.01, fl0 * (0.75 + Math.random() * 0.55)), 0.8 + 0.3 * Math.random()); }
    const glow = 0.4 + 1.5 * Math.min(1.5, this.thrust) * (0.85 + 0.15 * Math.sin(s.t * 31));
    this.portMat.color.setRGB(1.3 * glow, 0.5 * glow, 0.08 * glow);
    this.needle.rotation.z = 2.2 - (s.mass || 0) / 100 * 4.4 + (inflate ? Math.sin(s.t * 40) * 0.05 : 0);

    // Mag-Gyro harness: rides the torso; the ring precesses lazily and whirls when the magnet is on
    const showHar = !!s.hasHarness && s.form === FORM.SOLID && !s.pour && this.meltT <= 0 && !(s.slam > 0.5);
    this.harS = lerp(this.harS, showHar ? 1 : 0, 1 - Math.exp(-dt * (showHar ? 9 : 24)));
    const hv = this.harS > 0.03, mg = s.mag || 0;
    this.harness.visible = hv; for (const w of this.wrists) w.visible = hv;
    if (hv) {
      this.harness.position.copy(p.hip).lerp(p.head,.277).multiply(this.squash);
      this.harness.quaternion.copy(this.motion.chest);
      this.harness.scale.setScalar(Math.max(.001,this.harS*1.34));
      this.ringA += dt * (0.9 + 9 * mg + 5 * (s.attack || 0)); this.ringSpin.rotation.y = this.ringA;
      this.ringTilt.rotation.set(0.3 + 0.07 * Math.sin(s.t * 1.3) + 0.1 * mg * Math.sin(s.t * 9), 0, 0.3 + 0.07 * Math.cos(s.t * 1.1));
      const gl = 0.75 + 0.25 * Math.sin(s.t * 5) + 1.2 * mg; this.coreMat.color.setRGB(0.35 * gl, 1.2 * gl, 2.3 * gl);
      for (let i = 0; i < 2; i++) {
        const limb=p.limbs[i],w=this.wrists[i];
        w.position.copy(limb.elbow).lerp(limb.hand,.816).multiply(this.squash);
        arm.subVectors(limb.hand,limb.elbow).multiply(this.squash);
        if(arm.lengthSq()>1e-6)w.quaternion.setFromUnitVectors(this._wy,arm.normalize());
        w.scale.set(Math.max(.001,3.23*this.harS),this.harS,Math.max(.001,3.23*this.harS));
      }
    }

    this.group.updateMatrixWorld(true);
  }
}
