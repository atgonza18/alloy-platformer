// Small pooled effects: soft additive particles (vapour, sparks, dust, confetti) and flat shockwave rings.
import * as THREE from 'three';

export class Fx {
  constructor(scene, tex, n = 260) {
    this.n = n; this.next = 0;
    this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 3); this.dat = new Float32Array(n * 2);
    this.p = [];
    for (let i = 0; i < n; i++) { this.p.push({ life: 0, max: 1, vx: 0, vy: 0, vz: 0, size: 0.2, grow: 0, drag: 0, grav: 0, a: 1, r: 1, g: 1, b: 1 }); this.pos[i * 3 + 1] = -9999; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    g.setAttribute('aDat', new THREE.BufferAttribute(this.dat, 2));
    this.uniforms = { uTex: { value: tex }, uScale: { value: 600 } };
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 color; attribute vec2 aDat; varying vec4 vC; uniform float uScale;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(256.0, aDat.x * uScale / max(0.1, -mv.z)); vC = vec4(color, aDat.y); }`,
      fragmentShader: `precision highp float; varying vec4 vC; uniform sampler2D uTex; void main(){ float a = texture2D(uTex, gl_PointCoord).a * vC.a; if (a < 0.003) discard; gl_FragColor = vec4(vC.rgb * a, a); }`,
    }));
    this.points.frustumCulled = false; this.points.renderOrder = 5; scene.add(this.points);
    this.rings = [];
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      m.visible = false; m.frustumCulled = false; scene.add(m); this.rings.push({ mesh: m, t: 0, life: 1, max: 3 });
    }
  }
  setScale(s) { this.uniforms.uScale.value = s; }
  emit(x, y, z, vx, vy, vz, life, size, r, g, b, o) {
    const i = this.next; this.next = (this.next + 1) % this.n; const q = this.p[i];
    q.life = q.max = life; q.vx = vx; q.vy = vy; q.vz = vz; q.size = size; q.r = r; q.g = g; q.b = b;
    q.grow = o && o.grow || 0; q.drag = o && o.drag || 0; q.grav = o && o.grav || 0; q.a = o && o.a || 1;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
  }
  burst(x, y, z, n, speed, life, size, r, g, b, o) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, e = (o && o.flat) ? (Math.random() - 0.3) * 0.5 : Math.random() * 1.6 - 0.3, sp = speed * (0.5 + Math.random() * 0.7), ce = Math.cos(e);
      this.emit(x, y, z, Math.cos(a) * ce * sp, Math.sin(e) * sp + (o && o.up || 0), Math.sin(a) * ce * sp, life * (0.6 + Math.random() * 0.6), size * (0.7 + Math.random() * 0.6), r, g, b, o);
    }
  }
  ring(x, y, z, color, max = 3.2, life = 0.5) {
    const rg = this.rings.reduce((a, b) => (a.t <= b.t ? a : b));
    rg.t = rg.life = life; rg.max = max; rg.mesh.position.set(x, y, z); rg.mesh.material.color.copy(color); rg.mesh.visible = true;
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      const q = this.p[i]; if (q.life <= 0) continue;
      q.life -= dt;
      if (q.life <= 0) { this.pos[i * 3 + 1] = -9999; this.dat[i * 2 + 1] = 0; continue; }
      const f = Math.exp(-q.drag * dt); q.vx *= f; q.vy = q.vy * f - q.grav * dt; q.vz *= f;
      this.pos[i * 3] += q.vx * dt; this.pos[i * 3 + 1] += q.vy * dt; this.pos[i * 3 + 2] += q.vz * dt;
      const k = q.life / q.max, a = Math.min(1, k * 3) * Math.min(1, (1 - k) * 12) * q.a;
      this.col[i * 3] = q.r; this.col[i * 3 + 1] = q.g; this.col[i * 3 + 2] = q.b;
      this.dat[i * 2] = q.size * (1 + q.grow * (1 - k)); this.dat[i * 2 + 1] = a;
    }
    const at = this.points.geometry.attributes; at.position.needsUpdate = true; at.color.needsUpdate = true; at.aDat.needsUpdate = true;
    for (const rg of this.rings) {
      if (rg.t <= 0) { rg.mesh.visible = false; continue; }
      rg.t -= dt; const k = 1 - Math.max(0, rg.t) / rg.life, s = 0.3 + rg.max * (1 - (1 - k) * (1 - k));
      rg.mesh.scale.set(s, 1, s); rg.mesh.material.opacity = (1 - k) * (1 - k) * 0.75;
    }
  }
}
