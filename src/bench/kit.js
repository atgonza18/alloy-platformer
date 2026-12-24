// The Maker's workshop: one small box of tools for building models out of merged, vertex-coloured pieces.
import { DataTexture, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, BufferGeometry, BufferAttribute, BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, LatheGeometry, TubeGeometry, CatmullRomCurve3, ExtrudeGeometry, Shape, Vector2, Vector3, Matrix4, Euler, Quaternion, Color, Group, Mesh, MeshStandardMaterial, MeshBasicMaterial, mergeGeometries } from '../lib.js';
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, smooth = k => (k = clamp(k), k * k * (3 - 2 * k)), hash = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const col = new Color(), M = new Matrix4(), Q = new Quaternion(), E = new Euler(), P = new Vector3(), S = new Vector3();
export function materials(env) {
  // A single small mipmapped sheet replaces three octaves of procedural
  // noise in every lit pixel. Each channel carries a different finish.
  const N=128, data=new Uint8Array(N*N*4);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const p=j*N+i, fleck=hash(p+171), u=i*Math.PI*2/N,v=j*Math.PI*2/N;
    const ring=Math.sin(v*11+.73*Math.sin(3*u)+1.1*Math.sin(v+u*2));
    data[p*4]=255*(.44*fleck+.56*hash(j*47));
    data[p*4+1]=255*clamp(.5+ring*.25+.15*Math.sin(22*v+.6*Math.sin(2*u))+.17*(fleck-.5));
    data[p*4+2]=255*(.53*fleck+.27*hash((j>>3)*96+(i>>3))+.2*hash((j>>1)*128+(i>>1)));
    data[p*4+3]=255;
  }
  const patina=new DataTexture(data,N,N);
  patina.wrapS=patina.wrapT=RepeatWrapping;patina.generateMipmaps=true;
  patina.magFilter=LinearFilter;patina.minFilter=LinearMipmapLinearFilter;patina.needsUpdate=true;
  const live = (m, amt, rough=.12) => {
    const steel=m.metalness>.8, wood=amt===.26;
    m.userData.patina=patina;
    m.onBeforeCompile=s=>{
      s.uniforms.uFinish={value:patina};
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vGrain;')
        .replace('#include <begin_vertex>',`#include <begin_vertex>
        vGrain=vec2(position.x+position.z*.57,position.y-position.z*.91)*${steel?'vec2(.3,1.44)':wood?'vec2(.14,.45)':'vec2(.48,.59)'};`);
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vGrain;uniform sampler2D uFinish;')
        .replace('#include <color_fragment>',`#include <color_fragment>
          vec3 coat=texture2D(uFinish,vGrain).rgb;
          float nA=${steel?'coat.r':wood?'coat.g':'coat.b'};
          diffuseColor.rgb*=1.+(nA-.5)*${(amt*(steel?2.3:1.68)).toFixed(3)};`)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=clamp(roughnessFactor+(nA-.5)*${(rough*2).toFixed(3)},.09,1.);`);
      if(steel)s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        float graze=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        totalEmissiveRadiance+=diffuseColor.rgb*(.068+graze*graze*.21)*vec3(1.1,.9,.62);`);
    };
    m.customProgramCacheKey=()=> 'finish'+amt+'-'+rough;
    return m;
  };

  const std = (roughness, metalness, amt, r) => live(new MeshStandardMaterial({ vertexColors: true, roughness, metalness, envMap: env || null }), amt, r);
  return { matte: std(0.86, 0, 0.17), gloss: std(0.26, 0, 0.07, 0.05), metal: std(0.285, .91, 0.12, 0.14), cloth: std(0.97, 0, 0.22), wood: std(0.55, 0, 0.26, 0.2), glow: new MeshBasicMaterial({ vertexColors: true }), glass: Object.assign(new MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.34, depthWrite: false, envMap: env || null })), water: new MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.86, envMap: env || null }) };
}
/* A model. x right, y up, z toward the viewer. For box/cyl/cone y is the BOTTOM of the piece; for ball/torus the middle.
   colour: 0xrrggbb. options o: { m: 'matte'|'gloss'|'metal'|'cloth'|'wood'|'glow'|'glass'|'water', rx, ry, rz (turn about the piece's own origin), k: brightness (glow: 2..6), ao: false }
   part(x, y, z, name) -> a child Model with its own Group (.g) to turn or move; its pieces are in its own coordinates. finish() on the root builds everything and returns the root Group. */
export class Model {
  constructor(mats, x = 0, y = 0, z = 0, name = '') { this.mats = mats; this.g = new Group(); this.g.position.set(x, y, z); this.g.name = name; this.lists = {}; this.kids = []; this.n = 0; }
  part(x = 0, y = 0, z = 0, name = '') { const k = new Model(this.mats, x, y, z, name); this.g.add(k.g); this.kids.push(k); return k; }
  add(geo, c = 0xffffff, o = {}, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) {
    let g = geo.index ? geo.toNonIndexed() : geo; const q = new BufferGeometry(); q.setAttribute('position', g.attributes.position.clone()); if (!g.attributes.normal) g.computeVertexNormals(); q.setAttribute('normal', g.attributes.normal.clone()); M.compose(P.set(x, y, z), Q.setFromEuler(E.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), S.set(sx, sy, sz)); q.applyMatrix4(M);
    const n = q.attributes.position.count, C = new Float32Array(n * 3), kind = o.m || 'matte', glow = kind === 'glow', k = (o.k ?? (glow ? 2.6 : 1)), j = glow ? 1 : 0.94 + 0.12 * hash(++this.n * 3.7 + x + z), pa = q.attributes.position, na = q.attributes.normal; col.set(c); let y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { const v = pa.getY(i); if (v < y0) y0 = v; if (v > y1) y1 = v; }
    const c2 = o.c2 !== undefined ? new Color(o.c2) : null; for (let i = 0; i < n; i++) { const u = (pa.getY(i) - y0) / Math.max(1e-4, y1 - y0), a = glow || o.ao === false ? 1 : (0.70 + 0.30 * smooth(u * 1.6)) * (0.86 + 0.14 * na.getY(i)); let r = col.r, g2 = col.g, b = col.b; if (c2) { r = mix(r, c2.r, u); g2 = mix(g2, c2.g, u); b = mix(b, c2.b, u); } C[i * 3] = r * k * j * a; C[i * 3 + 1] = g2 * k * j * a; C[i * 3 + 2] = b * k * j * a; }
    q.setAttribute('color', new BufferAttribute(C, 3)); (this.lists[kind] ||= []).push(q); return this;
  }
  box(x, y, z, w, h, d, c, o = {}) { const r = Math.min(o.r ?? 0.06, w / 2.01, h / 2.01, d / 2.01); if (r <= 0.001) return this.add(new BoxGeometry(w, h, d).translate(0, h / 2, 0), c, o, x, y, z); const s = new Shape(), a = w / 2 - r, b = d / 2 - r; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath(); const g = new ExtrudeGeometry(s, { depth: h - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: o.seg || 2, curveSegments: 3 }); g.rotateX(-Math.PI / 2); g.translate(0, r, 0); return this.add(g, c, o, x, y, z); }
  cyl(x, y, z, r0, r1, h, c, o = {}) { return this.add(new CylinderGeometry(r1, r0, h, o.n || 18, 1, !!o.open).translate(0, h / 2, 0), c, o, x, y, z); } // r0 bottom, r1 top
  cone(x, y, z, r, h, c, o = {}) { return this.cyl(x, y, z, r, 0.001, h, c, o); }
  ball(x, y, z, r, c, o = {}) { return this.add(new SphereGeometry(1, o.n || 16, o.n2 || Math.round((o.n || 16) * 0.65)), c, o, x, y, z, r, r * (o.sy ?? 1), r * (o.sz ?? 1)); }
  torus(x, y, z, R, r, c, o = {}) { return this.add(new TorusGeometry(R, r, o.n2 || 8, o.n || 28, o.arc || Math.PI * 2), c, o, x, y, z); } // stands up, facing z; rx: PI/2 lays it flat
  lathe(x, y, z, pts, c, o = {}) { return this.add(new LatheGeometry(pts.map(p => new Vector2(p[0], p[1])), o.n || 24), c, o, x, y, z); } // pts [[radius, height], ...] bottom to top
  tube(pts, r, c, o = {}) { const v = pts.map(p => new Vector3(p[0], p[1], p[2])); return this.add(new TubeGeometry(new CatmullRomCurve3(v, !!o.closed), o.seg || pts.length * 6, r, o.n || 7, !!o.closed), c, o); }
  slab(pts, y, h, c, o = {}) { const s = new Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1])); s.closePath(); const r = Math.min(o.r ?? 0.05, h / 2.1), g = new ExtrudeGeometry(s, { depth: h - 2 * r, bevelEnabled: r > 0.001, bevelThickness: r, bevelSize: r, bevelSegments: 2, curveSegments: 6 }); g.rotateX(-Math.PI / 2); g.translate(0, r, 0); return this.add(g, c, o, 0, y, 0); } // outline in x, z; stands from y up by h
  // rock: a lumpy ball, flat-shaded; good for islands, cliffs, snow heaps
  rock(x, y, z, r, c, o = {}) { const g = new SphereGeometry(1, o.n || 12, o.n2 || 9), p = g.attributes.position, s = o.seed ?? this.n; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), w = 1 + 0.22 * Math.sin(X * 4.1 + s) * Math.cos(Z * 3.7 + s * 1.7) + 0.14 * Math.sin(Y * 6.3 + s * 2.3 + X * 5); p.setXYZ(i, X * w, Y * w, Z * w); } const q = g.toNonIndexed(); q.computeVertexNormals(); return this.add(q, c, o, x, y, z, r, r * (o.sy ?? 0.8), r * (o.sz ?? 1)); }
  finish(shadow = true) { for (const k in this.lists) { const L = this.lists[k]; const g = mergeGeometries(L); L.forEach(q => q.dispose()); const m = new Mesh(g, this.mats[k]); m.castShadow = shadow && !['glow', 'glass', 'water'].includes(k); m.receiveShadow = k !== 'glow'; m.name = k; this.g.add(m); } this.lists = {}; this.kids.forEach(k => k.finish(shadow)); return this.g; }
}
