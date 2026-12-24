// The Foldworks: folded islands over a sea of clouds. Everything is flat sheets, so it is built here from points.
import { Frustum, Matrix4, Sphere, Group, Mesh, InstancedMesh, Object3D, PlaneGeometry, BufferGeometry, Float32BufferAttribute, InstancedBufferAttribute, ShaderMaterial, MeshBasicMaterial, Color, Vector2, Vector3, DirectionalLight, HemisphereLight, PointLight, IcosahedronGeometry, DynamicDrawUsage, DoubleSide, AdditiveBlending } from '../lib.js';
import { foilMaterial, soft, facet, plate, tint, join, TONES, SUN, HAZE } from './paint.js';
import * as TR from './trail.js';
import { blocks, SHEET_HEIGHT } from './prints.js';
import { landmarks } from './lanterns.js';
const { decks, panels, gates, winds, panelPose, END } = TR, spine = TR.spine || decks, rooms = TR.rooms || [], walls = TR.walls || [], plugs = TR.plugs || [], popups = TR.popups || [], coils = TR.coils || [];
const isles = TR.isles || [], anvils = TR.anvils || [], marks = TR.marks || [], lock = TR.lock || null, areas = TR.areas || [];
const { sin, cos, PI, max, min, abs, hypot } = Math, TAU = PI * 2, CX = 46, CZ = 44;

export function growWorld(scene, paint, touch) {
  let n = 40961; const R = () => (n = n * 16807 % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * R(), o = new Object3D(), T = TONES;
  const blockers = [], ball = (x, y, z, r) => blockers.push({ x, y, z, r }), mat = foilMaterial(paint, { vertexColors: true, side: DoubleSide }), leafMat = foilMaterial(paint, { vertexColors: true, side: DoubleSide, sway: true }), still = new Map(), inst = {}, slices = [], glowC = { tone: [1.35, 0.30, 0.055], back: [1.5, 0.5, 0.15], metal: 0.75, rough: 0.34, gild: 0.5 };
  const at = (g, x, y, z, ry = 0, rx = 0, rz = 0) => g.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z), slot = (x, z) => Math.floor((x + 230) / CX) + ',' + Math.floor((-z + 80) / CZ), lay = (g, z, x) => { if (x === undefined) { g.computeBoundingSphere(); x = g.boundingSphere.center.x; } const c = slot(x, z); if (!still.has(c)) still.set(c, []); still.get(c).push(g); };
  const put = (k, x, y, z, s = 1, ry = 0, rx = 0, rz = 0) => { const c = slot(x, z), q = ((inst[k] ||= {})[c] ||= []); o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s); o.updateMatrix(); q.push(o.matrix.clone()); if (typeof s === 'number' && k[0] === 't' && k[1] === 'r' && abs(x) < 75 && !rx) { ball(x, y + 4.2 * s, z, 2.5 * s); ball(x, y + 1.4 * s, z, 0.55 * s); } if (k.startsWith('isle') && abs(x) < 75) { const m = typeof s === 'number' ? s : s[0], f = rx ? -1 : 1; ball(x, y - f * 2.9 * m, z, 2.6 * m); } };

  // --- Pieces
  // Rock under a plate: beds of stone that step in as they go down, with folded pennants of paper and copper hanging off the lip.
  const skin = (g, A, B, t, sh, loop = true) => { const n = A.length; for (let i = 0; i < n - (loop ? 0 : 1); i++) { const j = (i + 1) % n; g.push(tint(facet([A[i], A[j], B[i], B[j]], (i % 2) ? [[0, 1, 2], [1, 3, 2]] : [[0, 1, 3], [0, 3, 2]]), typeof t === 'function' ? t(i) : t, typeof sh === 'function' ? sh(i) : sh)); } };
  function rock(w, d, deep, top) {
    const N = w > 6 ? 18 : 12, g = [], J = Array.from({ length: N }, () => rr(-0.06, 0.06)), L = (i, k) => { const a = (i + 0.5) / N * TAU, c = cos(a), s = sin(a), m = max(abs(c), abs(s)), f = min(1, 0.94 / m); return [c * f * w / 2 * k, s * f * d / 2 * k]; };
    const beds = [[0.985, 0], [0.99, 0.07], [0.90, 0.10], [0.86, 0.27], [0.92, 0.30], [0.74, 0.44], [0.64, 0.47], [0.60, 0.63], [0.44, 0.70], [0.27, 0.90]], ring = beds.map(([k, y], b) => Array.from({ length: N }, (_, i) => { const pleat = i % 2 ? 0.045 : -0.045, q = L(i, max(0.1, k + (b > 1 ? (J[i] + pleat) * (1 + b * 0.12) + rr(-0.02, 0.02) : 0))); return [q[0], -top - (deep - top) * (y + (b > 2 ? rr(-0.02, 0.02) + (i % 2 ? 0.035 : -0.01) * b * 0.5 : 0)), q[1]]; }));
    for (let b = 0; b < beds.length - 1; b++) skin(g, ring[b], ring[b + 1], b === 0 ? T.ivory : b === 3 || b === 6 ? T.slate : T.rock, i => (i % 2 ? 1.12 : 0.80) * rr(0.9, 1.1) * (1.05 - b * 0.045));
    const end = [rr(-0.08, 0.08) * w, -deep * 1.14, rr(-0.08, 0.08) * d], last = ring[ring.length - 1]; for (let i = 0; i < N; i++) g.push(tint(facet([last[i], last[(i + 1) % N], end], [[0, 1, 2]]), T.rock, i % 2 ? 1 : 0.75));
    const hang = w > 4 ? (touch ? 4 : 7) : 0; for (let h = 0; h < hang; h++) { const i = Math.floor(h * N / hang + rr(0, 1)) % N, a = L(i - 0.55, 1.015), b = L(i + 1.5, 1.015), m = L(i + 0.5, 0.90), v = L(i + 0.5, 1.05), dy = deep * rr(0.26, 0.52); const P = [[a[0], -top * 0.7, a[1]], [b[0], -top * 0.7, b[1]], [m[0], -top - dy, m[1]], [v[0], -top * 0.8 - 0.1, v[1]]], c = h % 3 === 0 ? T.copper : h % 3 === 1 ? T.ivory : T.jade; g.push(tint(facet(P, [[0, 3, 2]]), c, 1.08), tint(facet(P, [[3, 1, 2]]), c, 0.8)); }
    return join(g);
  }
  function roof(d) { // turned-up eaves, flat enough to stand on
    const a = d.w / 2, b = d.d / 2, g = [tint(plate(d.w, d.d, 0.22, 0.12), (rooms.find(r => r.id === d.room) || {}).kind === 'rock' ? T.jade : T.red)], e = 0.75, u = 0.42; if (d.room === 'shed' || d.room === 'alley') for (const [x0, z0, x1, z1] of [[-a, b, a, b], [a, b, a, -b], [a, -b, -a, -b], [-a, -b, -a, b]]) { const N = 6, nx = (z1 - z0) ? Math.sign(x0) : 0, nz = (x1 - x0) ? Math.sign(z0) : 0; for (let i = 0; i < N; i++) { const f = k => { const q = k / N, c = abs(q * 2 - 1) ** 3; return [[x0 + (x1 - x0) * q, -0.02, z0 + (z1 - z0) * q], [x0 + (x1 - x0) * q + nx * e + (nz ? (q * 2 - 1) * Math.sign(x1 - x0) * e * c : 0), -0.35 + u * c + (k % 2 ? 0.1 : 0), z0 + (z1 - z0) * q + nz * e + (nx ? (q * 2 - 1) * Math.sign(z1 - z0) * e * c : 0)]]; }, [p, q] = f(i), [r, v] = f(i + 1); g.push(tint(facet([p, q, v, r], [[0, 1, 2], [0, 2, 3]]), i % 2 ? T.red : { ...T.red, tone: [0.55, 0.05, 0.03] }, i % 2 ? 1.05 : 0.9)); g.push(tint(facet([q, [q[0], q[1] - 0.09, q[2]], [v[0], v[1] - 0.09, v[2]], v], [[0, 1, 2], [0, 2, 3]]), T.gold)); } }
    else { g.push(tint(plate(d.w + 0.2, d.d + 0.2, 0.5, 0.3).translate(0, -0.18, 0), T.rock)); } return join(g); }
  const leafDeck = d => { const a = d.w / 2, b = d.d / 2, t = T[d.tint] || T.ivory, tip = [0, -1.1, 0], P = [[-a * 0.9, -0.16, -b * 0.9], [a * 0.9, -0.16, -b * 0.9], [a * 0.9, -0.16, b * 0.9], [-a * 0.9, -0.16, b * 0.9], tip]; return join([tint(plate(d.w, d.d, 0.16, min(0.7, d.w * 0.16)), t), tint(plate(d.w + 0.16, d.d + 0.16, 0.08, min(0.75, d.w * 0.17)).translate(0, -0.05, 0), T.gold), tint(facet(P, [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]]), T.copper)]); };
  // The printed cover sits flush with its collision sheet. Gold at the
  // chamfers keeps every destination readable over sky and deep clouds.
  function cover(d,which) {
    const a=d.w*.489,b=d.d*.489,h=d.kind==='court' ? .026 : .021;
    const k=min(.94,d.w*.15,d.d*.15);
    const outline=[[-a+k,-b],[a-k,-b],[a,-b+k],[a,b-k],[a-k,b],[-a+k,b],[-a,b-k],[-a,-b+k]];
    const G=tint(facet(outline.map(([x,z])=>[x,h,z]),[[7,6,5,4,3,2,1,0]]),{...T.ivory,gild:3});
    const {position,under}=G.attributes,[ox,oy,S]=blocks[which],r=S-10;
    for(let j=0;j<under.count;j++){
      const u=.5+position.getX(j)/(a*2),v=.5+position.getZ(j)/(b*2);
      under.setXYZ(j,(ox+5+u*r)/1024,1-(oy+5+v*r)/SHEET_HEIGHT,which==='court' ? .95 : 1);
    }
    return G;
  }
  function screenPrint(g,w,y0,h,side=1,brightness=1) {
    const stamp=tint(g,{...T.ivory,gild:3}), {position,under}=stamp.attributes;
    const [px,py,width,height]=blocks.screen;
    for(let i=0;i<under.count;i++){
      const u=position.getX(i)*side/w+.5,v=1-min(1,max(0,(position.getY(i)-y0)/h));
      under.setXYZ(i,(px+5+u*(width-10))/1024,1-(py+5+v*(height-10))/SHEET_HEIGHT,brightness);
    }
    return stamp;
  }
  function deck(d) { if (d.kind === 'roof') return roof(d);
    const top = T[d.tint] || T.ivory, c = min(0.95, d.w * 0.16), g = [tint(plate(d.w, d.d, 0.34, c), top)];
    // The fore edge of a bound book. Feed vertical coordinates to the
    // shader in the spare underside colours, avoiding extra strips of geometry.
    const {position,normal,finish,under}=g[0].attributes;
    for(let j=0;j<position.count;j++)if(abs(normal.getY(j))<.05){
      finish.setZ(j,1.86);
      under.setXYZ(j,abs(position.getX(j))*2/d.w,-position.getY(j)/.34,abs(position.getZ(j))*2/d.d);
    }
    // a second colour folded over two corners, with a gold lip
    const a = d.w / 2, b = d.d / 2, other = d.tint === 'jade' ? T.ivory : d.tint === 'copper' ? T.red : T.jade, k = min(a, b) * 0.62; for (const [sx, sz] of R() < 0.5 ? [[1, 1], [-1, -1]] : [[1, -1], [-1, 1]]) { const P = [[sx * (a - c), 0.036, sz * b], [sx * a, 0.036, sz * (b - c)], [sx * a, 0.036, sz * (b - c - k)], [sx * (a - c - k), 0.036, sz * b]]; if(d.kind!=='start' && d.kind!=='court' && d.kind!=='gift')g.push(tint(facet(P, sx * sz > 0 ? [[0, 1, 2, 3]] : [[3, 2, 1, 0]]), other)); }
    const print=d.kind==='start'||d.kind==='gift'?'dawn':d.kind==='court'?'court':blocks[d.tint] ? d.tint : null;
    if(print && d.kind!=='fan' && d.kind!=='trampoline') g.push(cover(d,print));
    else { const r = [[-0.80, -0.98], [0, -0.80], [0.80, -0.98], [0.86, 0], [0.80, 0.98], [0, 0.80], [-0.80, 0.98], [-0.86, 0]].map(q => [q[0] * a * 0.82, 0.018, q[1] * b * 0.82]); for (let i = 0; i < 8; i++) g.push(tint(facet([[0, 0.018, 0], r[i], r[(i + 1) % 8]], [[0, 2, 1]]), { ...top, gild: 0.10 }, i % 2 ? 0.93 : 1.05)); }
    const deep = d.mv ? 1.3 : min(6.5, 2.2 + d.w * 0.42); g.push(d.mv ? tint(facet([[-a * 0.9, -0.34, -b * 0.9], [a * 0.9, -0.34, -b * 0.9], [a * 0.9, -0.34, b * 0.9], [-a * 0.9, -0.34, b * 0.9], [0, -deep, 0]], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]]), T.copper) : rock(d.w, d.d, deep, 0.33)); return join(g);
  }
  // The great coil: a rolled sheet seen end-on, its last turn sweeping down to the clouds.
  function coil(inner, len, seg = touch ? 30 : 40) {
    const g = [], rings = [[0, 0.34, T.gold, 0.30], [0.34, 1.0, T.ivory, 0.1], [1.0, 1.22, T.copper, 0.34], [1.22, 1.82, T.ivory, 0.0], [1.82, 2.1, T.gold, 0.26], [2.1, 2.75, T.red, 0.05]], h = len / 2;
    for (let i = 0; i < seg; i++) {
      const a = i / seg * TAU, b = (i + 1) / seg * TAU, p = (r, q, z) => [r * cos(q), r * sin(q), z], sh = i % 2 ? 1 : 0.93;
      for (const [r0, r1, t, z] of rings) for (const s of [1, -1]) { const Z = s * (h + z), P = [p(inner + r0, a, Z), p(inner + r0, b, Z), p(inner + r1, b, Z), p(inner + r1, a, Z), p(inner + r1, a, s * h * 0.9), p(inner + r1, b, s * h * 0.9), p(inner + r0, a, s * h * 0.9), p(inner + r0, b, s * h * 0.9)]; g.push(tint(facet(P, s > 0 ? [[0, 3, 2, 1], [3, 4, 5, 2], [1, 7, 6, 0]] : [[0, 1, 2, 3], [3, 2, 5, 4], [1, 0, 6, 7]]), t, sh)); }
      g.push(tint(facet([p(inner, a, h), p(inner, b, h), p(inner, b, -h), p(inner, a, -h)], [[0, 1, 2, 3]]), glowC, sh)); g.push(tint(facet([p(inner + 2.75, a, h), p(inner + 2.75, b, h), p(inner + 2.75, b, -h), p(inner + 2.75, a, -h)], [[3, 2, 1, 0]]), T.red, sh));
    }
    // the loose end, pleated, falling away to the left
    const r = inner + 2.78, M = 9, q = i => { const u = i / M, a = PI * (0.60 + 0.30 * min(1, u * 1.6)), k = max(0, u - 0.36); return [r * cos(a) - 17 * k ** 1.35 - 0.2, r * sin(a) * (1 - 0.1 * u) - 13 * k ** 0.95]; };
    for (let i = 0; i < M; i++) for (let j = 0; j < 4; j++) { const [x0, y0] = q(i), [x1, y1] = q(i + 1), z = k => -h + len * k / 4, u = k => k % 2 ? 0.34 : 0, P = [[x0, y0 + u(j), z(j)], [x0, y0 + u(j + 1), z(j + 1)], [x1, y1 + u(j + 1), z(j + 1)], [x1, y1 + u(j), z(j)]]; g.push(tint(facet(P, [[0, 1, 2], [0, 2, 3]]), { ...T.red, back: T.copper.tone }, j % 2 ? 1 : 0.9)); }
    return join(g);
  }
  // Trees: a twisted trunk with folded buttresses, limbs, and crowns made of real pleated fans. Kind 0 broad umbrella, 1 three tiers, 2 open hand-fans, 3 tall far shape.
  function tree(kind) {
    const g = [], bend = [0.45, -0.55, 0.3, 0.2][kind], H = [3.3, 4.2, 3.7, 6.5][kind], S = 7, V = 6, pt = u => [bend * sin(u * 2.6), H * u, 0.28 * sin(u * 3.4)], tr = Array.from({ length: V + 1 }, (_, i) => { const u = i / V, c = pt(u), r = 0.22 + 0.20 * (1 - u) + 0.42 * (1 - u) ** 6; return Array.from({ length: S }, (_, k) => { const a = k / S * TAU + u * 0.9, q = r * (1 + (k % 2 ? 0.16 : -0.12) * (1 + 1.5 * (1 - u) ** 5)); return [c[0] + q * cos(a), c[1] - (i ? 0 : 0.1), c[2] + q * sin(a)]; }); });
    for (let i = 0; i < V; i++) skin(g, tr[i + 1], tr[i], k => (k + i * 2) % 9 === 4 ? T.copper : T.bark, k => k % 2 ? 1.25 : 0.72);
    const top = pt(1), lac = { ...T.red, gild: 0.10, back: [1.25, 0.46, 0.10] }, lac2 = { ...lac, tone: [0.66, 0.045, 0.018] }, glow = { ...T.copper, tone: [1.0, 0.34, 0.07], back: [1.25, 0.46, 0.10], metal: 0.7 };
    const limb = (e, w = 0.11) => { const b = pt(0.72), dx = e[0] - b[0], dz = e[2] - b[2], l = hypot(dx, dz) || 1, nx = -dz / l * w, nz = dx / l * w, m = [b[0] + dx * 0.6, b[1] + (e[1] - b[1]) * 0.42, b[2] + dz * 0.6]; for (const [A, B, k, q] of [[b, m, 1.3, 0.9], [m, e, 0.9, 0.35]]) g.push(tint(facet([[A[0] + nx * k, A[1], A[2] + nz * k], [A[0] - nx * k, A[1], A[2] - nz * k], [A[0], A[1] - w * 1.6 * k, A[2]], [B[0] + nx * q, B[1], B[2] + nz * q], [B[0] - nx * q, B[1], B[2] - nz * q], [B[0], B[1] - w * 1.6 * q, B[2]]], [[0, 1, 4, 3], [1, 2, 5, 4], [2, 0, 3, 5]]), T.bark, 1.05)); };
    // A crown: pleats run from hub to eave, the rim is cut in points and turned down; under it a glowing copper lining
    const crown = (cx, cy, cz, r, h, N, dip = 0.32, tilt = 0) => { const ph = R() * 6, prof = [[0.10, 1], [0.42, 0.86], [0.76, 0.50], [1.0, 0.05]], P = prof.map(([k, y], b) => Array.from({ length: N * 2 }, (_, i) => { const a = i / (N * 2) * TAU + ph, z = i % 2, q = r * k * (b === 3 ? (z ? 1.07 : 0.95) : 1) * (1 + 0.05 * sin(a * 3 + ph)), yy = h * y + (z ? -1 : 1) * 0.075 * r * k * (b ? 1 : 0.2); return [cx + q * cos(a), cy + yy + tilt * cos(a) * q, cz + q * sin(a)]; })), lip = P[3].map((q, i) => { const k = i % 2 ? 0.985 : 0.97; return [cx + (q[0] - cx) * k, q[1] - (i % 2 ? dip * 1.5 : dip * 0.5), cz + (q[2] - cz) * k]; }), hub = P[0].map(q => [cx + (q[0] - cx) * 2.2, cy + h * 0.42, cz + (q[2] - cz) * 2.2]);
      for (let b = 0; b < 3; b++) skin(g, P[b], P[b + 1], i => (i >> 1) % 3 === b % 3 ? lac2 : lac, i => (i % 2 ? 1.28 : 0.74) * rr(0.92, 1.08)); skin(g, P[3], lip, { ...lac, gild: 1 }, i => i % 2 ? 1.1 : 0.8); skin(g, lip, hub, glow, i => i % 2 ? 1.15 : 0.78); g.push(tint(facet([[cx, cy + h * 1.12, cz], ...P[0]], P[0].map((_, i) => [0, (i + 1) % P[0].length + 1, i + 1])), T.gold)); };
    const fan = (e, a, r, up, M = 7) => { const A = [], c = cos(a), s = sin(a); for (let i = 0; i <= M * 2; i++) { const q = (i / (M * 2) - 0.5) * 2.5, z = i % 2 ? 0.10 : -0.10, l = r * (i % 2 ? 1.05 : 0.93), f = l * cos(q), w = l * sin(q); A.push([e[0] + c * f * 0.86 - s * w, e[1] + up * f - 0.10 * q * q * r + z * r, e[2] + s * f * 0.86 + c * w]); } const In = A.map(q => [e[0] + (q[0] - e[0]) * 0.12, e[1] + (q[1] - e[1]) * 0.12, e[2] + (q[2] - e[2]) * 0.12]), Md = A.map((q, i) => [e[0] + (q[0] - e[0]) * 0.86, e[1] + (q[1] - e[1]) * 0.80 + 0.06 * r, e[2] + (q[2] - e[2]) * 0.86]); skin(g, In, Md, lac, i => i % 2 ? 1.25 : 0.72, false); skin(g, Md, A, { ...T.gold, back: [1.2, 0.5, 0.12] }, i => i % 2 ? 1.1 : 0.8, false); };
    if (kind === 0) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4; limb([top[0] + 1.9 * cos(a), top[1] + 0.75, top[2] + 1.9 * sin(a)]); } crown(top[0], top[1] + 0.35, top[2], 3.15, 1.55, 9); crown(top[0] + 0.2, top[1] + 1.55, top[2] - 0.1, 1.75, 0.95, 7, 0.22, 0.06); }
    else if (kind === 1) { for (const [k, x, y, r, h] of [[0, 1.5, 2.3, 1.75, 0.95], [2.5, 1.5, 3.1, 1.65, 0.9], [4.4, 0.9, 3.7, 1.5, 0.85]]) { const e = [top[0] + x * cos(k), y, top[2] + x * sin(k)]; limb(e, 0.13); crown(e[0], e[1], e[2], r, h, 7, 0.2, 0.08); } crown(top[0], top[1] + 0.1, top[2], 2.0, 1.25, 8, 0.25); }
    else if (kind === 2) { for (let i = 0; i < 9; i++) { const a = i * 2.4, l = 0.5 + 0.9 * ((i * 5) % 9) / 9, e = [top[0] + l * cos(a), top[1] - 0.2 + 0.18 * i, top[2] + l * sin(a)]; limb(e, 0.07); fan(e, a, 2.0 - i * 0.07, 0.10 + i * 0.09); } }
    else { crown(top[0], 2.6, top[2], 2.7, 0.9, 8, 0.3); crown(top[0], 4.4, top[2], 2.1, 0.9, 8, 0.25); crown(top[0], 6.1, top[2], 1.5, 1.3, 7, 0.2); }
    return join(g);
  }
  function wheel() { const g = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, p = (r, q, z) => [r * cos(a + q), r * sin(a + q), z], c = i % 2 ? T.ivory : T.red; g.push(tint(facet([[0, 0, 0.05], p(1.0, 0.05, 0.05), p(2.05, 0.38, 0.34), p(1.05, 0.95, 0.30)], [[0, 1, 2], [0, 2, 3]]), { ...c, back: i % 2 ? T.red.tone : T.copper.tone })); g.push(tint(facet([[0, 0, 0.32], p(1.05, 0.95, 0.30), p(0.62, 0.35, 0.42)], [[0, 2, 1]]), i % 2 ? T.red : T.ivory)); } g.push(tint(facet([[0.2, 0, 0.4], [0, 0.2, 0.4], [-0.2, 0, 0.4], [0, -0.2, 0.4], [0, 0, 0.62]], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]]), T.gold)); return join(g); }
  function tuft(t, m, tall, blossom=false) { const g = []; for (let i = 0; i < m; i++) { const a = i * 2.4 + R(), r = 0.34 * Math.sqrt(R()), x = r * cos(a), z = r * sin(a), h = tall * rr(0.55, 1.2), w = 0.022 + h * 0.045, b = h * rr(0.12, 0.45), lx = cos(a) * b, lz = sin(a) * b, nx = -sin(a) * w, nz = cos(a) * w, P = [[x - nx, 0, z - nz], [x + lx * 0.12, 0, z + lz * 0.12 + 0.02], [x + nx, 0, z + nz], [x + lx * 0.35 - nx * 1.1, h * 0.5, z + lz * 0.35 - nz * 1.1], [x + lx * 0.45, h * 0.5, z + lz * 0.45], [x + lx * 0.35 + nx * 1.1, h * 0.5, z + lz * 0.35 + nz * 1.1], [x + lx, h, z + lz]]; const q = rr(0.7, 1.25); if(blossom && i%2)continue; g.push(tint(facet(P, [[0, 1, 4, 3], [3, 4, 6]]), t, q * 1.15), tint(facet(P, [[1, 2, 5, 4], [4, 5, 6]]), t, q * 0.75)); }
    if(blossom){
      // Six folded plum petals, with the same triangle budget as five blades.
      const petal={...T.ivory,tone:[.98,.25,.19]}, hub=[0,.325,0], stamens=[];
      g.push(tint(facet([[-.032,0,0],[.032,0,0],[.018,.36,0],[-.018,.36,0]],[[0,1,2,3]]),T.grass));
      for(let j=0;j<6;j++){
        const a=j*TAU/6;
        const p=(u,r,y)=>[sin(a+u)*r,.325+y-.31*cos(a+u)*r,cos(a+u)*r];
        stamens.push(p(0,.073,.062));
        g.push(tint(facet([hub,p(-.51,.199,.131),p(0,.276,.116),p(.51,.199,.131)],[[0,1,2],[0,2,3]]),petal,j%2?.84:1.12));
      }
      g.push(tint(facet([[0,.441,0],...stamens],stamens.map((_,j)=>[0,j+1,1+(j+1)%6])),T.gold));
    }
    return join(g);
  }
  const isle = j => { const w = 9, d = 7, t = [T.jade, { ...T.ivory, tone: [0.66, 0.50, 0.30] }, T.jade][j], g = [tint(plate(w, d, 0.3, 2.0), t), rock(w, d, 8, 0.28)]; g.push(tint(facet([[-2.6, 0.02, -2.2], [1.4, 0.02, -2.9], [3.1, 0.02, 0.6], [-0.4, 0.02, 2.7]], [[3, 2, 1, 0]]), { ...t, gild: 0.1 }, 1.18)); return join(g); };
  const geo = { treeA: tree(0), treeB: tree(1), treeC: tree(2), treeF: tree(3), grass: tuft(T.grass, 16, 0.46), straw: tuft({ ...T.grass, tone: [0.70, 0.42, 0.07] }, 13, 0.44), blades: tuft({ ...T.red, metal: 0.02, back: [1.1, 0.3, 0.06] }, 10, 0.52, true), agave: tuft({ ...T.grass, tone: [0.16, 0.36, 0.16] }, 10, 1.3), isleA: isle(0), isleB: isle(1), isleC: isle(2), crag: rock(6, 6, 9, 0) };

  // --- Trail
  // Isolate the large checkpoint rolls. They can pass between the flight
  // camera and Kiln without punching holes in adjacent scenery.
  const archMat=foilMaterial(paint,{vertexColors:true,side:DoubleSide,arch:true});
  const movers = [], wheels = []; for (const d of decks) {
    if (d.pop !== undefined) continue; const z = -d.s, g = deck(d); if (!d.mv && d.kind !== 'roof') { const h = min(6.5, 2.2 + d.w * 0.42); blockers.push({ x0: d.x - d.w * 0.38, x1: d.x + d.w * 0.38, y0: d.y - h * 0.6, y1: d.y - 0.5, z0: z - d.d * 0.38, z1: z + d.d * 0.38 }); } if (d.mv) { const m = new Mesh(g, mat); m.castShadow = m.receiveShadow = true; scene.add(m); movers.push({ d, m }); continue; } lay(g.translate(d.x, d.y, z), z);
    if (d.kind === 'roof' && (rooms.find(r => r.id === d.room) || {}).kind !== 'rock') continue; const a = d.w / 2, b = d.d / 2; for (const e of [-1, 1]) for (let j = 0; j < (d.kind === 'court' ? 12 : touch ? 3 : 6); j++) { const k = R(), q = rr(-0.8, 0.8) * b; put(k < 0.45 ? 'grass' : k < 0.7 ? 'straw' : 'blades', d.x + e * (a - rr(0.12, 0.5)), d.y, z + q, rr(0.7, 1.25), R() * 6); }
    if (d.kind === 'gate') { const r = max(3.6, hypot(d.w / 2 + 0.45, 2.3)); const m=new Mesh(coil(r,4.6).translate(0,2.3,0),archMat);
      m.castShadow=m.receiveShadow=true;m.name='Foldworks / checkpoint scroll';
      scene.add(m);movers.push({d,m});
      for(const e of [-1,1]){
        const x=d.x+e*(r+.56);
        lay(tint(plate(.87,1.12,.15,.13).translate(x,d.y+.33,z+2.38),T.gold),z,x);
        lay(tint(plate(.65,.76,.27,.11,.57).translate(x,d.y+.194,z+2.38),T.red),z,x);
      } for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; if (sin(a) > -0.75) for (const e of [-1.2, 1.2]) ball(d.x + cos(a) * (r + 1.4), d.y + 2.3 + sin(a) * (r + 1.4), z + e, 1.6); } }
    if (d.kind === 'start' || d.kind === 'court') for (const e of [-1, 1]) if (d.kind === 'court') { put('treeA', d.x + e * (a + 5.21), d.y - 1, z - 1 + e, .78, e); put('isleA', d.x + e * (a + 4.5), d.y - 1, z - 1, [1, 1, 1], e); }
  }
  // Islands with trees and pinwheels shoulder in on both sides
  const level = s => { let y = 0, w = 1e9; for (const d of spine) if (abs(d.s - s) < w) { w = abs(d.s - s); y = d.y; } return y; }, clear = (x, y, z, r, up = 7) => !decks.some(d => abs(d.x - x) < d.w / 2 + r && abs(d.s + z) < d.d / 2 + r && y > d.y - 13 && y - 9 * r / 5 < d.y + (d.area ? 5 : 3) && y + up > d.y - 6) && !coils.some(c => c.line.some((q, i) => !(i % 4) && abs(q[0] - x) < r + 2 && abs(q[1] + z) < r + 2 && q[2] > y - 9 && q[2] < y + up + 2)) && !winds.some(w => hypot(w.x - x, w.s + z) < w.r + r), pole = (x, y, z, h, k) => { lay(at(tint(facet([[-0.13, 0, -0.13], [0.13, 0, -0.13], [0.13, 0, 0.13], [-0.13, 0, 0.13], [-0.08, h, -0.08], [0.08, h, -0.08], [0.08, h, 0.08], [-0.08, h, 0.08]], [[3, 2, 6, 7], [2, 1, 5, 6], [1, 0, 4, 5], [0, 3, 7, 4]]), T.bark), x, y, z), z); wheels.push({ x, y: y + h, z: z + 0.2, k, v: rr(0.5, 1.4) * (R() < 0.5 ? 1 : -1), a: R() * 6, ry: -x * 0.03 }); };
  for (const q of isles) { const k = min(q.w, q.d) / 6.4, a = q.i * 2.4, z = -q.s; if (q.tree) put(['treeA', 'treeB', 'treeC'][q.i % 3], q.x + cos(a) * q.w * 0.16, q.y - 0.05, z + sin(a) * q.d * 0.16, k * rr(0.95, 1.2), a); if (q.wheel) pole(q.x - cos(a) * q.w * 0.26, q.y, z - sin(a) * q.d * 0.26, rr(3.6, 4.8) * k, k * rr(0.85, 1.1)); for (let j = 0; j < (touch ? 3 : 7); j++) { const b = a + j * 0.9, m = R(); put(m < 0.45 ? 'grass' : m < 0.65 ? 'agave' : m < 0.85 ? 'straw' : 'blades', q.x + cos(b) * q.w * 0.40, q.y, z + sin(b) * q.d * 0.40, rr(0.9, 1.6), b); } }
  let i = 0; if (!isles.length) for (let s = -4; s < END + 60; s += 9.5, i++) for (const e of i % 2 ? [1, -1] : [-1, 1]) {
    const nearSide = e === (i % 2 ? 1 : -1), x = e * (nearSide ? rr(12, 16) : rr(19, 30)), z = -s + rr(-3, 3), y = level(s) + (nearSide ? rr(-4.6, -1.6) : rr(-7, 3)), k = nearSide ? rr(0.6, 0.8) : rr(1, 1.5), kind = ['isleA', 'isleB', 'isleC'][i % 3]; if (!clear(x, y, z, 5 * k)) continue; put(kind, x, y, z, k, R() * 6);
    const q = i % 3; if (q !== 1 || !nearSide) put(i % 2 ? 'treeA' : 'treeB', x + rr(-1, 1), y - 0.05, z + rr(-1, 1), k * rr(0.95, 1.3), R() * 6); if (q === 1 || R() < 0.35) pole(x - e * 1.8 * k, y, z + 1.4 * k, rr(3.6, 5) * k, k * rr(0.8, 1.15));
    for (let j = 0; j < (nearSide ? 6 : 3); j++) { const a = R() * TAU, m = R(); put(m < 0.35 ? 'grass' : m < 0.6 ? 'agave' : m < 0.8 ? 'straw' : 'blades', x + cos(a) * 3.2 * k, y, z + sin(a) * 2.5 * k, rr(0.9, 1.7), R() * 6); }
  }
  // Islands well out of reach fill the middle distance; the skyline beyond reads by its shapes: great umbrellas, tiered trees, standing coils, pinwheels, folded spires
  const away = (x, z, r) => !decks.some(d => abs(d.x - x) < d.w / 2 + r && abs(d.s + z) < d.d / 2 + r) && !coils.some(c => c.line.some((q, k) => !(k % 4) && hypot(q[0] - x, q[1] + z) < r)), K3 = ['isleA', 'isleB', 'isleC'];
  for (let s = -40; s < END + 90; s += 15) for (const e of [-1, 1]) { const x = e * rr(40, 78), z = -s + rr(-5, 5), k = rr(1.1, 2.1), y = level(max(0, min(s, END))) + rr(-15, 9); if (!away(x, z, 13 + 5 * k)) continue; put(K3[i++ % 3], x, y, z, k, R() * 6); put(['treeA', 'treeB', 'treeC'][i % 3], x + rr(-1, 1), y - 0.05, z + rr(-1, 1), k * rr(0.9, 1.25), R() * 6); if (R() < 0.4) pole(x + 2.4 * k, y, z + 1.4 * k, 4.5 * k, k * 1.1); for (let j = 0; j < 4; j++) { const a = R() * TAU; put(j % 2 ? 'agave' : 'grass', x + cos(a) * 3.2 * k, y, z + sin(a) * 2.4 * k, rr(1.4, 2.4), a); } }
  const farCoil = coil(5, 5, 24), spire = (() => { const g = [], N = 8; for (let b = 0; b < 6; b++) { const r0 = 2.6 - b * 0.42, r1 = r0 - 0.16, y0 = b * 3, ring = (r, y) => Array.from({ length: N }, (_, k) => { const a = k / N * TAU + b * 0.4, q = r * (k % 2 ? 1.12 : 0.86); return [q * cos(a), y, q * sin(a)]; }); skin(g, ring(r1, y0 + 3), ring(r0, y0), b % 2 ? T.ivory : T.red, k => k % 2 ? 1.15 : 0.75); skin(g, ring(r1, y0 + 3), ring(r0 + 0.35, y0 + 2.6), T.gold, 1); } g.push(tint(facet([[0.5, 18, 0], [0, 18, 0.5], [-0.5, 18, 0], [0, 18, -0.5], [0, 22, 0]], [[1, 0, 4], [2, 1, 4], [3, 2, 4], [0, 3, 4]]), T.gold)); return join(g); })(); geo.spire = spire;
  const horizon = (x, y, z, k, e) => { put(K3[i++ % 3], x, y, z, [k, k * rr(0.7, 1.5), k], R() * 6); const m = i % 5; if (m === 0) put('treeF', x, y, z, k * 1.3, R() * 6); else if (m === 1) put('spire', x, y - 1, z, k * rr(0.55, 0.8), R() * 6); else if (m === 2) { put('treeB', x, y, z, k * 1.1, R() * 6); put('treeA', x + 3 * k, y - 0.3, z, k * 0.6, 1); } else put('treeA', x, y, z, k * rr(0.95, 1.3), R() * 6); if (i % 6 === 0) lay(at(farCoil.clone().scale(k * 0.55, k * 0.55, k * 0.55), x - e * 8, y + 2.6 * k, z, e * 1.1), z); if (i % 4 === 2) wheels.push({ x: x - e * 8, y: y + 3.4 * k, z, k: k * 0.7, v: rr(0.2, 0.5), a: R() * 6, ry: -e * 1.2 }); };
  for (let s = -120; s < END + 170; s += 26) for (const e of [-1, 1]) horizon(e * rr(96, 155), level(max(0, min(s, END))) + rr(-20, 14), -s - rr(0, 14), rr(2.4, 5), e);
  for (const s of [-1, 1]) for (let x = -80; x <= 80; x += 32) horizon(x, level(s < 0 ? 0 : END) + rr(-14, 10), s < 0 ? rr(95, 140) : -END - rr(110, 160), rr(2.4, 4.6), Math.sign(x) || 1);

  // --- Moving sheets
  const sheets = panels.map(p => {
    const w = p.w, L = p.len, g = [], cols = 4, rows = max(2, Math.round(L / 2.2)), P = (i, j, t) => [-w / 2 + w * i / cols, -t, -L * j / rows]; for (let j = 0; j < rows; j++) { const a = 0.10 * (j % 2), b = 0.10 * ((j + 1) % 2); for (const [x0, x1] of [[-w / 2, 0], [0, w / 2]]) { const m = j / rows * -L, q = (j + 1) / rows * -L; g.push(tint(facet([[x0, -a * 0, m], [x1, 0, m], [x1, 0, q], [x0, 0, q]], [[0, 1, 2], [0, 2, 3]]), T.copper, (j + (x0 < 0)) % 2 ? 1.06 : 0.9)); g.push(tint(facet([[x0, -0.12 - a, m], [x1, -0.12 - a, m], [x1, -0.12 - b, q], [x0, -0.12 - b, q]], [[3, 2, 1, 0]]), T.red, 0.9)); } }
    // Screen-printed bridge leaves with a copper hinge and pleated edging.
    g.push(cover({kind:'hinge',w:w*.985,d:L*.992},p.kind==='rise'?'jade':'copper').translate(0,0,-L/2));
    for(const dx of [-1,1]) {
      const x=dx*w*.483;
      g.push(tint(plate(.15,L,.09,.046).translate(x,.034,-L/2),T.gold));
      for(let a=1;a<=3;a++){
        const z=-L*.31-a*.53;
        g.push(tint(facet([[0,.04,z-.46],[dx*.94,.04,z],[dx*.76,.04,z+.08],[0,.04,z-.21]],dx<0?[[0,1,2,3]]:[[3,2,1,0]]),{...T.ivory,tone:[1,.82,.27],back:[1,.72,.22],gild:2.25}));
      }
    }
    for (const e of [-1, 1]) { const x = e * w / 2, Q = [[x, 0, 0], [x, 0, -L], [x, -0.18, -L], [x, -0.18, 0]]; g.push(tint(facet(Q, e > 0 ? [[0, 3, 2, 1]] : [[0, 1, 2, 3]]), T.gold)); } // the folded red keel under it, as in the painting
    g.push(tint(facet([[-w / 2, -0.15, -0.2], [w / 2, -0.15, -0.2], [w / 2, -0.15, -L], [-w / 2, -0.15, -L], [w * 0.12, -1.25, -L * 0.72]], [[1, 0, 4], [2, 1, 4], [3, 2, 4], [0, 3, 4]]), T.red)); const m = new Mesh(join(g), mat), h = new Group(); m.castShadow = m.receiveShadow = true; h.position.set(p.x, p.y, -p.s); h.add(m); scene.add(h); return { p, h, m };
  });
  // --- The pages beside the path
  const crates0 = [];
  const pops = [], P = popper(mat, paint), byWall = {}; const yawTo = (dx, ds) => Math.atan2(-dx, ds), out = { e: PI / 2, w: -PI / 2, n: PI, s: 0 }, room = {}; rooms.forEach(r => room[r.id] = r);
  // One wall of a room. Rock is pleated and heavy; paper is framed, with windows that glow.
  function wallGeo(w) { const ns = w.w > w.d, L = ns ? w.w : w.d, H = w.y1 - w.y0, th = 0.32, g = [], N = max(1, Math.round(L / 1.5)), M = max(1, Math.round(H / 1.5)), rock = w.kind === 'rock'; if (rock) { const P = (i, j, f) => [-L / 2 + L * i / N, H * j / M, f * (th + ((i * 7 + j * 13 + w.id * 3) % 5) * 0.09 * (i > 0 && i < N ? 1 : 0.3))]; for (const f of [1, -1]) for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = P(i, j, f), b = P(i + 1, j, f), c = P(i + 1, j + 1, f), d = P(i, j + 1, f), k = (i * 5 + j * 3 + w.id) % 7; let t = f < 0 ? { ...T.ivory, tone: k % 3 ? [0.50, 0.28, 0.15] : [0.36, 0.13, 0.09] } : k === 2 ? T.copper : k % 3 ? T.rock : { ...T.ivory, tone: [0.72, 0.52, 0.36] }; t = { ...t, gild: 0.05 }; const q = f > 0 ? [[0, 1, 2]] : [[0, 2, 1]]; g.push(tint(facet([a, b, c], q), t, 0.85 + (k % 3) * 0.12)); g.push(tint(facet([a, c, d], q), t, 1.1 - (k % 3) * 0.1)); } }
    else { for (let i = 0; i < N; i++) for (const f of [1, -1]) g.push(tint(facet([[-L / 2 + L * i / N, 0, f * th * 0.6], [-L / 2 + L * (i + 1) / N, 0, f * th * 0.6], [-L / 2 + L * (i + 1) / N, H, f * th * 0.6], [-L / 2 + L * i / N, H, f * th * 0.6]], f > 0 ? [[0, 1, 2], [0, 2, 3]] : [[0, 2, 1], [0, 3, 2]]), T.ivory, i % 2 ? 1 : 0.9)); for (let i = 0; i <= N; i++) g.push(tint(plate(0.16, th * 2, H, 0.02).translate(-L / 2 + L * i / N, H, 0), T.red)); }
    for (const y of [0.14, H]) g.push(tint(plate(L, th * 2.2, 0.14, 0.02).translate(0, y, 0), rock ? T.copper : T.gold)); return at(join(g), w.x, w.y0, -w.s, w.side ? out[w.side] : ns ? 0 : PI / 2); }
  const lamps = [], pane = join([-1, 1].map(f => tint(facet([[-0.42, -0.55, f * 0.22], [0.42, -0.55, f * 0.22], [0.42, 0.55, f * 0.22], [-0.42, 0.55, f * 0.22]], [[0, 1, 2], [0, 2, 3]]), T.ivory)));
  for (const w of walls) { if (w.pop !== undefined || w.kind === 'tower') continue; lay(wallGeo(w), -w.s, w.x); if (w.kind !== 'rock' && max(w.w, w.d) > 3) for (const e of max(w.w, w.d) > 6 ? [-1, 1] : [0]) { const ns = w.w > w.d, m = pane.clone(); lamps.push(at(m, w.x + (ns ? e * w.w * 0.27 : 0), w.y0 + 2.4, -w.s + (ns ? 0 : e * w.d * 0.27), ns ? 0 : PI / 2)); } }
  // Paper lanterns strung under each ceiling
  const bulb = soft(new IcosahedronGeometry(0.34, 0)); for (const r of rooms) for (let i = 0; i < 5; i++) { const u = (i - 2) / 2.6, x = r.x + u * r.w / 2 * 0.9, z = -r.s + (i % 2 ? 1 : -1) * r.d * 0.2, y = r.y1 - 0.75 - 0.5 * (1 - u * u); lamps.push(bulb.clone().scale(1, 1.25, 1).translate(x, y, z)); lay(tint(facet([[x - 0.012, y + 0.4, z], [x + 0.012, y + 0.4, z], [x + 0.012, r.y1, z], [x - 0.012, r.y1, z]], [[0, 1, 2], [0, 2, 3]]), T.gold), z, x); }
  // Plugs: a slit with light behind it, crates, a cracked slab
  const slabs = []; for (const q of plugs) { const ax = q.axis === 'x', L = ax ? q.d : q.w, ry = ax ? PI / 2 : 0; if (q.kind === 'crate' || q.kind === 'log') { crates0.push(q); continue; } if (q.kind === 'knot') { const g = [], N = 6, gap = q.clear + 0.1; for (let i = 0; i < N; i++) { const x0 = -L / 2 + L * i / N, x1 = x0 + L / N, z0 = i % 2 ? 0.22 : -0.22; g.push(tint(facet([[x0, gap, z0], [x1, gap, -z0], [x1, q.high, -z0], [x0, q.high, z0]], [[0, 1, 2], [0, 2, 3]]), T.red, i % 2 ? 1.1 : 0.86)); } lay(at(join(g), q.x, q.y, -q.s, ry), -q.s, q.x); lamps.push(at(plate(L, 0.5, 0.07, 0.02), q.x, q.y + gap + 0.04, -q.s, ry)); lamps.push(at(plate(L * 0.9, 0.9, 0.03, 0.05), q.x, q.y + 0.03, -q.s, ry)); }
    else { const g = []; for (const f of [1, -1]) { const c = [0, q.high * 0.52, f * 0.62], R = [[-L / 2, 0], [0, 0], [L / 2, 0], [L / 2, q.high * 0.5], [L / 2, q.high], [0, q.high], [-L / 2, q.high], [-L / 2, q.high * 0.5]]; R.forEach((a, i) => { const b = R[(i + 1) % 8]; g.push(tint(facet([[a[0], a[1], f * 0.34], [b[0], b[1], f * 0.34], c], [[0, 1, 2]]), i % 3 ? T.rock : T.copper, i % 2 ? 1.1 : 0.82)); }); } const m = new Mesh(join(g), mat); m.castShadow = true; m.position.set(q.x, q.y, -q.s); m.rotation.y = ry; scene.add(m); slabs.push({ q, m }); } }
  // Rolled copper to tumble through: striped outside, glowing inside, with windows along the top
  for (const c of coils) { const n = max(8, Math.round(c.len / 1.25)), S = touch ? 8 : 10, R = (c.r || 1.15) + 0.28, ring = i => { const q = TR.coilAt(c, c.len * i / n), t = new Vector3(q.dx, q.dy, -q.ds).normalize(), sd = new Vector3(0, 1, 0).cross(t).normalize(), up = t.clone().cross(sd), end = i < 1 || i >= n ? 1.28 : 1; return Array.from({ length: S }, (_, k) => { const a = (k + 0.5) / S * TAU, r = R * end * (i % 2 ? 1.03 : 0.97); return [q.x + (sd.x * sin(a) + up.x * cos(a)) * r, q.y + (c.lift ?? 0.45) + (sd.y * sin(a) + up.y * cos(a)) * r, -q.s + (sd.z * sin(a) + up.z * cos(a)) * r]; }); }; let A = ring(0), g = []; for (let i = 0; i < n; i++) { const B = ring(i + 1), hole = i % 8 !== 2 && i > 0 && i < n - 1; for (let k = 0; k < S; k++) { const j = (k + 1) % S, topK = Math.cos((k + 1) / S * TAU) > 0.05; if (hole && topK) continue; const t = i % 8 === 2 || i % 8 === 7 || i < 1 || i >= n - 1 ? T.gold : (i >> 2) % 2 ? T.copper : T.red; g.push(tint(facet([A[k], B[k], B[j], A[j]], [[0, 1, 2], [0, 2, 3]]), { ...t, back: [1.25, 0.40, 0.10] }, k % 2 ? 1.04 : 0.9)); } A = B; if (i % 14 === 13 || i === n - 1) { lay(join(g), B[0][2], B[0][0]); g = []; } } }
  if (lamps.length) { const m = new Mesh(join(lamps.map(g => { if (!g.getAttribute('edge')) soft(g); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'edge'].includes(k)) g.deleteAttribute(k); return g.index ? g.toNonIndexed() : g; })), P.lampM); m.frustumCulled = false; scene.add(m); }
  const roomLight = new PointLight(0xffb060, 0, 13, 1.5); scene.add(roomLight);
  // Pop-ups, each on its own page with a mint seam
  for (const q of popups) {
    const g = new Group(), [dx, ds] = q.dir || [0, 1], ry = yawTo(dx, ds), parts = []; scene.add(g); const page = new Mesh(join([tint(plate(2.7, 1.7, 0.07, 0.2), T.ivory), tint(plate(2.9, 1.9, 0.05, 0.22).translate(0, -0.02, 0), T.gold)]), mat), line = new Mesh(plate(2.5, 0.13, 0.04, 0.03), P.mintM); page.position.set(q.x, q.y + 0.08, -q.s); page.rotation.y = ry; line.position.y = 0.05; line.position.z = -0.5; page.receiveShadow = true; page.add(line); g.add(page);
    const mk = (K, o) => { const m = P.make({ ...q, kind: K, ...o }); g.add(m.g); parts.push(m); return m; };
    if (q.kind === 'bridge') { const d = q.decks[0], L = dx ? d.w : d.d, W = dx ? d.d : d.w; mk('bridge', { x: d.x - dx * L / 2, s: d.s - ds * L / 2, y: d.y - 0.03, yaw: ry, w: W, d: L, h: 0 }); }
    else if (q.wall) mk('book', { x: q.wall.x, s: q.wall.s, y: q.wall.y0, w: max(q.wall.w, q.wall.d), h: q.wall.y1 - q.wall.y0, yaw: out[q.wall.side] });
    else if (q.kind === 'garden') { const b = decks.find(d => d.area === q.area && d.pop === undefined && TR.inside(d, q.x, q.s, 1)) || q; mk('garden', { x: b.x, s: b.s, y: b.y, w: (b.w || 11) - 1.4, d: (b.d || 11) - 1.4, yaw: 0 }); }
    else if (q.kind === 'lighthouse') { const w = walls.find(w => w.popIn === q.id); mk('lighthouse', { x: q.cx, s: q.cs, y: q.y, w: 5, h: (w ? w.y1 - w.y0 : 13), yaw: 0 }); }
    else if (q.kind === 'seal') { const c = coils.find(c => c.pop === q.id); if (c) { const a = TR.coilAt(c, 0); mk('iris', { x: a.x, s: a.s, y: a.y + 0.45, w: 2.9, yaw: yawTo(a.dx, a.ds) }); } }
    const leaves = q.kind === 'bridge' ? [] : q.decks.map((d, i) => { const m = new Mesh(leafDeck(d), mat); m.castShadow = m.receiveShadow = true; g.add(m); let stem = null; if (q.kind !== 'lighthouse') { const h = d.y - q.y; stem = new Mesh(join([0, 1, 2, 3].map(k => tint(facet([[-0.16 - 0.1 * (k % 2), -h * k / 4, 0], [0.16 + 0.1 * (k % 2), -h * k / 4, 0], [0.16 + 0.1 * ((k + 1) % 2), -h * (k + 1) / 4, 0.14 * (k % 2 ? 1 : -1)], [-0.16 - 0.1 * ((k + 1) % 2), -h * (k + 1) / 4, 0.14 * (k % 2 ? 1 : -1)]], [[0, 1, 2], [0, 2, 3]]), q.kind === 'garden' ? T.jade : T.red, k % 2 ? 1.1 : 0.85))), mat); stem.castShadow = true; g.add(stem); } return { d, m, stem, i }; }); pops.push({ q, g, page, line, parts, leaves, k: -1 });
  }
  // Upside islands under the mill, kites over it
  const kite = (() => { const g = []; const K = [[0, 1.5, 0], [1.05, 0.3, 0], [0, -1.7, 0], [-1.05, 0.3, 0], [0, 0.25, 0.3]]; [[0, 1], [1, 2], [2, 3], [3, 0]].forEach(([a, b], i) => g.push(tint(facet([K[a], K[b], K[4]], [[0, 1, 2]]), i % 2 ? T.ivory : T.red, i % 2 ? 1 : 1.1))); for (let i = 0; i < 6; i++) { const y = -1.8 - i * 0.55, x = 0.25 * sin(i * 1.3); g.push(tint(facet([[x - 0.26, y + 0.12, 0], [x, y, 0.05], [x - 0.26, y - 0.12, 0]], [[0, 1, 2]]), T.gold), tint(facet([[x + 0.26, y + 0.12, 0], [x, y, 0.05], [x + 0.26, y - 0.12, 0]], [[0, 1, 2]]), T.jade)); } return join(g); })(); geo.kite = kite;
  for (const a of (TR.areas || []).filter(a => a.id !== 'spine' && a.home !== null)) for (let j = 0; j < 16; j++) { if (a.r === undefined) a.r = hypot(a.w || 40, a.d || 40) * 0.42; if (a.y === undefined) a.y = a.y0 ?? 0; const q = R() * TAU, r = a.r * rr(0.35, 1.1), x = a.x + cos(q) * r, z = -a.s + sin(q) * r; if (a.id === 'undercloud' || a.id === 'deep') { const y = a.y + rr(9, 14), k = rr(0.7, 1.5); if (y + 8 * k < level(-z) - 6 && clear(x, y, z, 5 * k)) { put(['isleA', 'isleB', 'isleC'][j % 3], x, y, z, k, R() * 6, PI); put(j % 2 ? 'treeA' : 'treeB', x, y, z, k, R() * 6, PI); } const y2 = a.y - rr(3, 9); if (!isles.length && clear(x, y2, z, 6)) { put('isleC', x, y2, z, rr(0.7, 1.2), q); put('agave', x + 1, y2, z + 1, 1.6, q); } } else if (a.id === 'kites') { const y = a.y + rr(9, 17), x2 = x * 0.6 + a.x * 0.4, z2 = z * 0.6 - a.s * 0.4, b = decks.filter(d => d.area === 'kites' && d.kind !== 'roof').sort((m, n) => hypot(m.x - x2, m.s + z2) - hypot(n.x - x2, n.s + z2))[0]; put('kite', x2, y, z2, rr(1.0, 1.9), q, -0.35); const hx = b.x + b.w * 0.4, hz = -b.s - b.d * 0.4; lay(tint(facet([[hx - 0.02, b.y, hz], [hx + 0.02, b.y, hz], [x2 + 0.02, y, z2], [x2 - 0.02, y, z2]], [[0, 1, 2], [0, 2, 3]]), T.ivory), z2, x2); } else { const y = a.y + rr(-9, 3); if (!isles.length && clear(x, y, z, 6)) { const k = rr(0.7, 1.25); put(['isleA', 'isleB', 'isleC'][j % 3], x, y, z, k, q); put(j % 2 ? 'treeA' : 'treeB', x, y, z, k, q); if (j % 3 === 0) pole(x + 2 * k, y, z + 1.5 * k, 4 * k, k); } } }
  for (const d of decks) if (d.area && d.kind === 'step' && d.pop === undefined && !d.mv && d.w > 7.5) { const e = R() < 0.5 ? 1 : -1, x = d.x + e * (d.w / 2 - 1), z = -d.s - (d.d / 2 - 1), blocked = rooms.some(r => abs(r.x - x) < r.w / 2 + 2.5 && abs(r.s + z) < r.d / 2 + 2.5) || coils.some(c => [c.line[0], c.line[c.line.length - 1]].some(q => hypot(q[0] - x, q[1] + z) < 3.5)) || popups.some(q => hypot(q.x - x, q.s + z) < 3) || winds.some(w => hypot(w.x - x, w.s + z) < w.r + 1.5); if (!blocked) put('treeA', x, d.y - 0.03, z, 0.62, R() * 6); }

  // --- Gates: what shape he needs is read from the thing itself
  const crates = crates0, jadeGlow = foilMaterial(paint, { tone: [0.1, 0.9, 0.6], metal: 0.1, rough: 0.3, gild: 0, glow: 0.55, glowColor: [0.25, 1.5, 0.95] });
  for (const q of gates || []) {
    const z = -q.s, w = q.w || 5, y = q.y || 0;
    if (q.kind === 'slot') { const g = [], N = 8, gap = q.clear ? q.clear + 0.12 : 0.78, th = (q.thick || 1.4) / 2, hh = (q.high || 4.2) - gap - 0.7; for (let i = 0; i < N; i++) { const x0 = -w / 2 + w * i / N, x1 = x0 + w / N, z0 = (i % 2 ? 0.8 : -0.8) * th, z1 = -z0; const panel=facet([[x0,gap,z0],[x1,gap,z1],[x1,gap+hh+(i+1)%2*.5,z1*.8],[x0,gap+hh+i%2*.5,z0*.8]],[[0,1,2,3]]);
      g.push(screenPrint(panel,w,gap,hh+.25,q.s>100?-1:1,i%2?1.12:.82)); } g.push(tint(plate(w + 0.5, th * 2, 0.3, 0.2).translate(0, gap + hh + 0.5, 0), T.gold)); for(const e of [-1,1]) {
        const X=e*(w/2+.3),H=gap+hh+.41;
        g.push(tint(plate(.69,th*2+.2,H,.16).translate(X,H,0),T.jade),
          tint(plate(.78,th*2+.31,.22,.12).translate(X,H,0),T.gold),
          tint(plate(.81,th*2+.29,.36,.13).translate(X,.36,0),T.copper),
          tint(plate(.74,th*2+.26,.107,.11).translate(X,.46,0),T.gold),
          tint(plate(.074,th*2+.24,H-.47,.011).translate(X,H-.04,0),T.gold));
      } lay(join(g).translate(q.x, y, z), z); const lip = new Mesh(plate(w, th * 1.8, 0.09, 0.1), jadeGlow); lip.position.set(q.x, y + gap + 0.04, z); scene.add(lip); movers.push({ d: { x: q.x, s: q.s, y: y + gap + 0.04 }, m: lip }); }
    else if (q.kind === 'ledge') { const h = q.h || 3, g = []; for (let k = 0; k < 3; k++) g.push(tint(plate(w * (1 - 0.0 * k), 1.0 - k * 0.22, h / 3 - 0.02, 0.18).translate(0, h * (k + 1) / 3 - 0.02, 0.5 - k * 0.22 - 0.5), k % 2 ? T.ivory : T.jade)); const S = 26; for (let i = 0; i < S; i++) { const f = u => { const a = u / S * TAU * 2.6, r = 0.18 + 0.62 * u / S; return [r * cos(a), h * 0.5 + r * sin(a)]; }, a = f(i), b = f(i + 1), l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * 0.07, ny = (b[0] - a[0]) / l * 0.07; g.push(tint(facet([[a[0] - nx, a[1] - ny, 0.56], [b[0] - nx, b[1] - ny, 0.56], [b[0] + nx, b[1] + ny, 0.56], [a[0] + nx, a[1] + ny, 0.56]], [[0, 1, 2, 3]]), T.gold)); } lay(join(g).translate(q.x, y, z - 0.42), z); }
    else crates.push(q);
  }
  const box = (() => { const g = [], c = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map(p => p.map(v => v * 0.5)); [[4, 5, 6, 7], [1, 0, 3, 2], [5, 1, 2, 6], [0, 4, 7, 3], [7, 6, 2, 3], [0, 1, 5, 4]].forEach((f, i) => { const m = [0, 1, 2].map(k => f.reduce((s, j) => s + c[j][k], 0) / 4 * 0.86); for (let j = 0; j < 4; j++) g.push(tint(facet([c[f[j]], c[f[(j + 1) % 4]], m], [[0, 1, 2]]), (i + j) % 2 ? T.ivory : { ...T.red, metal: 0.05, rough: 0.6 }, j % 2 ? 1 : 0.86)); });
    // Gilded folded corners visibly split into parcels when rolled through.
    for(const face of [-1,1]){
      for(const sx of [-1,1])for(const sy of [-1,1]){
        const corner=[.496*sx,.496*sy,.504*face];
        const a=[.302*sx,.496*sy,.504*face],b=[.496*sx,.302*sy,.504*face];
        g.push(tint(facet([corner,a,b],[[0,1,2]]),T.gold));
      }
      const q=Array.from({length:8},(_,k)=>[.104*cos(k*PI/4),.104*sin(k*PI/4),face*.468]);
      g.push(tint(facet(q,[[0,1,2,3,4,5,6,7]]),T.gold));
    }
    return join(g); })();
  const boxes = crates.length ? new InstancedMesh(box, mat, crates.length * 12) : null; if (boxes) { boxes.instanceMatrix.setUsage(DynamicDrawUsage); boxes.castShadow = boxes.receiveShadow = true; boxes.frustumCulled = false; scene.add(boxes); }

  landmarks({put,geo,away,level,wheels,spine,END});
  // Chunks
  const cell = (g, c) => { const [i, j] = c.split(',').map(Number); g.userData = { c, x: (i + 0.5) * CX - 230, z: -((j + 0.5) * CZ - 80) }; scene.add(g); slices.push(g); };
  for (const [c, list] of still) { const g = new Group(), m = new Mesh(join(list), mat); m.castShadow = m.receiveShadow = true; g.add(m); cell(g, c); }
  // One draw per kind, across the whole book. Each transform has its own
  // bound, so a single leaf on screen no longer submits the whole hillside.
  const batches=[], frustum=new Frustum(), projectionView=new Matrix4(), bounds=new Sphere();
  for (const [key, cells] of Object.entries(inst)) {
    const entries=Object.values(cells).flat(), grass=/grass|straw|blades|agave/.test(key), g=geo[key];
    if(!g.boundingSphere)g.computeBoundingSphere();
    const mesh=new InstancedMesh(g,grass?leafMat:mat,entries.length);
    mesh.name='Foldworks / '+key; mesh.frustumCulled=false; mesh.receiveShadow=true;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage); mesh.castShadow=!grass && key!=='crag';
    const items=entries.map(matrix=>{
      const sphere=g.boundingSphere.clone().applyMatrix4(matrix), {x,y,z}=sphere.center;
      const far=abs(x)>78 || z>70 || z<-END-90;
      const range=grass?(touch?32:49):far?(touch?211:252):(touch?107:143);
      return {matrix, x,y,z,r:sphere.radius+(grass?1.3:.6), r2:(range+sphere.radius)**2};
    });
    // Put close casters first. A camera-visible hill 150 metres away
    // mustn't draw again in a 42-metre directional shadow map.
    const batch={mesh,items,grass,selected:new Array(entries.length),last:new Array(entries.length),casts:mesh.castShadow,visible:0,casters:0};
    if(mesh.castShadow){
      mesh.onBeforeShadow=()=>{mesh.count=batch.casters;};
      mesh.onAfterShadow=()=>{mesh.count=batch.visible;};
    }
    mesh.count=0; scene.add(mesh); batches.push(batch);
  }
  function updateBatches(cam) {
    frustum.setFromProjectionMatrix(projectionView.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    const X=cam.position.x,Z=cam.position.z;
    for(const batch of batches){
      const {mesh,items,grass,selected}=batch;
      let front=0,back=items.length,dirty=false;
      for(const it of items){
        const dx=it.x-X,dz=it.z-Z, d2=dx*dx+dz*dz;
        if(d2>it.r2)continue;
        // Include close off-camera casters so their shadows remain in view.
        if(grass || d2>31*31){
          bounds.center.set(it.x,it.y,it.z); bounds.radius=it.r;
          if(!frustum.intersectsSphere(bounds))continue;
        }
        if(!grass && d2<(it.r+37)**2)selected[front++]=it;
        else selected[--back]=it;
      }
      const count=front+items.length-back;
      for(let i=0;i<count;i++){
        const it=selected[i<front?i:back+i-front];
        if (it!==batch.last[i]) {
          batch.last[i]=it;
          mesh.setMatrixAt(i,it.matrix);dirty=true;
        }
      }
      batch.visible=mesh.count=count;batch.casters=front;
      mesh.visible=count>0;
      mesh.castShadow=batch.casts&&front>0;
      if(dirty)mesh.instanceMatrix.needsUpdate=true;
    }
  }
  const wm = new InstancedMesh(wheel(), mat, wheels.length); wm.instanceMatrix.setUsage(DynamicDrawUsage); wm.castShadow = true; wm.frustumCulled = false; scene.add(wm);

  // --- Light
  const sun = new DirectionalLight(0xffcf8e, 5.0); sun.position.copy(SUN).multiplyScalar(40); sun.castShadow = true; sun.shadow.normalBias = 0.09; sun.shadow.bias = -0.0006; const sc = sun.shadow.camera, S = touch ? 17 : 21; sc.left = -S; sc.right = S; sc.top = S; sc.bottom = -S; sc.near = 1; sc.far = 110; sun.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.09; sun.shadow.radius = 1.7; scene.add(sun, sun.target); scene.userData.sun = sun;
  const fill = new HemisphereLight(0x8fb6ff, 0xff8a5a, 0.5); scene.add(fill); scene.userData.fill = fill;
  // --- Sky, cloud banks, beams, scraps of paper
  // The painting wraps right round him: ahead as painted, behind mirrored, with only one planet.
  const sky = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ depthWrite: false, depthTest: true, uniforms: { ...paint.u, uMap: { value: paint.sky }, uSeaMap: { value: paint.sea }, uStep: { value: touch ? 1 / 8 : 1 / 13 }, uFit: { value: new Vector2(1, 1) }, uDrift: { value: new Vector2() }, uRoll: { value: 0 } }, vertexShader: 'varying vec3 ray; void main(){ ray = transpose(mat3(viewMatrix)) * vec3(position.x / projectionMatrix[0][0], position.y / projectionMatrix[1][1], -1.); gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: `uniform sampler2D uMap, uSeaMap; uniform vec3 uLightShift; uniform float uTime, uHush, uDawn, uSea, uStep; varying vec3 ray;
    vec3 pic(vec2 p){ return textureLod(uMap, vec2(clamp(p.x, .001, .999), clamp(p.y, .004, .996)), 0.).rgb; }
    // The cloud sea: billows with a sunny and a blue side, marched as a height field so they slide past each other as he moves
    vec3 bank(vec2 p, float l){ vec3 a = textureLod(uSeaMap, p / 105. + vec2(uTime * .0011, 0.), l).rgb, b = textureLod(uSeaMap, p.yx / 360. + vec2(.3, uTime * .0005), l - 1.6).rgb; return vec3(a.r * .62 + b.r * .62, (a.gb - .5) * 1.25 + (b.bg - .5) * .85); }
    vec3 sea(vec3 r, out float fog){ float A = 23., top = uSea + A * .9, t = max(0., (cameraPosition.y - top) / -r.y), dt = A * 1.05 / -r.y * uStep, h = 0.; dt = min(dt, 26.); vec3 p; vec3 k; for (float i = 0.; i < 1.; i += uStep) { p = cameraPosition + r * t; h = uSea + A * bank(p.xz, log2(1. + t * .012)).x; if (p.y < h) break; t += dt; } { float lo = t - dt, hi = t; for (int i = 0; i < 4; i++) { float m = (lo + hi) * .5; p = cameraPosition + r * m; if (p.y < uSea + A * bank(p.xz, log2(1. + m * .012)).x) hi = m; else lo = m; } t = hi; p = cameraPosition + r * t; }
      float l = log2(1. + t * .010); k = bank(p.xz, l); vec3 n = normalize(vec3(-k.y * 1.7, .62, -k.z * 1.7)), L = normalize(vec3(-.72, .42, -.34)); float s = dot(n, L), sh = clamp((bank(p.xz + L.xz * 15., l + 1.).x - k.x) * 2.6, 0., 1.), hi = smoothstep(.30, .95, k.x), lit = smoothstep(-.15, .85, s) * (1. - .75 * sh);
      vec3 c = mix(vec3(.040, .045, .24), vec3(.17, .085, .32), hi); c = mix(c, vec3(.80, .27, .22), smoothstep(.30, .72, lit) * (.35 + .65 * hi)); c = mix(c, vec3(1.45, .92, .52), smoothstep(.62, 1., lit) * smoothstep(.25, .8, k.x)); float back = pow(max(0., dot(r, normalize(vec3(-.36, -.10, -.92)))), 5.); c += vec3(.55, .20, .05) * back * (.25 + .75 * hi) * (1. - lit * .6);
      fog = smoothstep(180., 520., t); return c; }
    void main(){ vec3 r = normalize(ray); float yaw = atan(r.x, -r.z) / 3.14159265, el = asin(clamp(r.y, -1., 1.)), v = .667 + el / 1.72, u = yaw + .5, back = step(.5, abs(yaw)); u = abs(mod(u + 1., 2.) - 1.);
      vec3 k = pic(vec2(u, v)); if (back > .5) k = mix(k, pic(vec2(.5 + abs(u - .5), v)), smoothstep(.0, .09, u) * (1. - smoothstep(.44, .5, u)));
      vec3 top = pic(vec2(.62, .985)); k = mix(k, top * vec3(.62, .72, .88), smoothstep(.88, 1.10, v));
      float l = dot(k, vec3(.3, .5, .2)); k = max(vec3(0.), mix(vec3(l), k, 1.10)); k = pow(k, vec3(1.12)) * mix(vec3(1.12, .98, .96), vec3(.62, .80, 1.10), smoothstep(-.02, .30, el));
      if (r.y < -.045) { float fog; vec3 c = sea(r, fog); k = mix(k, c, smoothstep(-.045, -.10, r.y) * (1. - fog * .85)); } l = dot(k, vec3(.3, .5, .2)); k = mix(k, k * vec3(1.15, 1.02, .85) + vec3(.06, .03, 0.), uDawn);
      float band=smoothstep(.6,.0,abs(r.y));
      vec3 paperBlue=mix(k,vec3(l*.57,l*.94,l*1.19),.52)+vec3(.008,.066,.078)*band;
      vec3 dusk=k*vec3(1.15,.77,.78)+vec3(.29,.082,.041)*band;
      vec3 night=k*vec3(.22,.32,.51)+vec3(.134,.065,.156)*band+vec3(.018,.021,.04);
      k=mix(k,paperBlue,uLightShift.x);
      k=mix(k,dusk,uLightShift.y);
      k=mix(k,night,uLightShift.z);
      gl_FragColor = vec4(mix(k, l * vec3(.05, .08, .24) + k * vec3(.05, .09, .20), uHush * .9), 1.); }` })); sky.renderOrder = 1024; // Draw at far depth only in pixels left empty by the opaque stage.
  sky.frustumCulled = false; scene.add(sky);
  const CN = touch ? 60 : 96, cg = new PlaneGeometry(1, 1), cv = new Float32Array(CN), clouds = new InstancedMesh(cg, new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...paint.u, uMap: { value: paint.cloud } }, vertexShader: 'attribute float pick; varying vec2 q; varying vec3 vP; varying float fade; void main(){ q = vec2(uv.x, uv.y * .5 + .5 * pick); vec3 c = instanceMatrix[3].xyz; vec2 s = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz)); vec3 r = normalize(cross(vec3(0., 1., 0.), cameraPosition - c)); vP = c + r * position.x * s.x + vec3(0., position.y * s.y, 0.); float d = distance(c, cameraPosition); fade = smoothstep(26., 58., d) * smoothstep(230., 160., d); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }', fragmentShader: `uniform sampler2D uMap; varying vec2 q; varying vec3 vP; varying float fade; ${HAZE} void main(){ vec4 c = texture2D(uMap, q); vec3 k = mix(vec3(dot(c.rgb, vec3(.33))), c.rgb, .95) * vec3(1.0, .74, .70); k = mix(k * vec3(.36, .36, .80), k * vec3(1.15, .95, .72), smoothstep(.45, .85, dot(k, vec3(.33)))); float d = distance(vP, cameraPosition); gl_FragColor = vec4(haze(k, vP + vec3(0., 9., 0.), d * .6), c.a * fade * .88); }` }), CN); { const L = []; for (let j = 0; j < CN; j++) L.push({ x: (R() < 0.5 ? -1 : 1) * rr(34, 150), z: 90 - (END + 210) * j / CN, d: rr(26, 44) }); L.sort((a, b) => a.z - b.z); L.forEach((c, j) => { const w = rr(26, 52); o.rotation.set(0, 0, 0); o.position.set(c.x, level(max(0, min(-c.z, END))) - 30 + (abs(c.x) > 80 ? 9 : 0) - c.d * 0.1, c.z); o.scale.set(w * (R() < 0.5 ? -1 : 1), w * 0.62, 1); o.updateMatrix(); clouds.setMatrixAt(j, o.matrix); cv[j] = R() < 0.5 ? 0 : 1; }); cg.setAttribute('pick', new InstancedBufferAttribute(cv, 1)); } clouds.frustumCulled = false; clouds.renderOrder = 1; scene.add(clouds);
  // Every shaft is additive, so ordering them individually is unnecessary.
  const beamCount=touch?5:8, ray=new PlaneGeometry(1,70), phase=new Float32Array(beamCount);
  const beams=new InstancedMesh(ray,new ShaderMaterial({
    transparent:true,depthWrite:false,blending:AdditiveBlending,side:DoubleSide,uniforms:{...paint.u},
    vertexShader:`attribute float phase;varying vec2 q;varying float f,k;
      void main(){
        q=uv; k=phase;
        vec3 c=(modelMatrix*instanceMatrix[3]).xyz;
        vec3 r=normalize(cross(vec3(0.,1.,0.),cameraPosition-c));
        vec3 p=c+r*(position.x*instanceMatrix[0].x-position.y*.62)+vec3(0.,position.y*.8,0.);
        f=smoothstep(8.,20.,distance(c.xz,cameraPosition.xz));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`uniform float uTime,uHush; varying vec2 q; varying float f,k;
      void main(){
        float e=f*sin(q.x*3.1416);
        float a=e*e*smoothstep(0.,.4,q.y)*smoothstep(1.,.7,q.y)*(.6+.4*sin(q.x*9.+uTime*.25+k));
        gl_FragColor=vec4(vec3(1.,.74,.46)*a*.045*(1.-uHush),a);
      }`
  }),beamCount);
  for(let j=0;j<beamCount;j++){
    const a=j*1.7;o.position.set(sin(a)*(22+j*5),8,-cos(a)*(22+j*5));o.rotation.set(0,0,0);
    o.scale.set(rr(4,8),1,1);phase[j]=R()*9;o.updateMatrix();beams.setMatrixAt(j,o.matrix);
  }
  ray.setAttribute('phase',new InstancedBufferAttribute(phase,1));
  beams.frustumCulled=false;beams.renderOrder=4;scene.add(beams);
  const SN = touch ? 90 : 150, sg = new BufferGeometry(), sp = [], sr = []; for (let j = 0; j < SN; j++) { const q = [R(), R(), R(), R()]; for (const v of [[-0.09, -0.05, 0], [0.09, -0.05, 0], [0, 0.10, 0]]) { sp.push(...v); sr.push(...q); } } sg.setAttribute('position', new Float32BufferAttribute(sp, 3)); sg.setAttribute('r', new Float32BufferAttribute(sr, 4));
  const scraps = new Mesh(sg, new ShaderMaterial({ side: DoubleSide, uniforms: { ...paint.u, uEye: { value: new Vector3() }, uLift: { value: 0 } }, vertexShader: 'attribute vec4 r; uniform vec3 uEye; uniform float uTime, uLift; varying float k, l; void main(){ vec3 b = vec3(34., 16., 34.), p = r.xyz * b + vec3(uTime * (.6 + r.w), sin(uTime * .5 + r.x * 40.) * .6 + uLift * (1. + r.w), cos(uTime * .4 + r.y * 40.)), o = uEye - vec3(17., 8., 17.); p = mod(p - o, b) + o; float a = uTime * (1. + 2. * r.w) + r.x * 60., c = cos(a), s = sin(a); vec3 v = position; v.yz = mat2(c, -s, s, c) * v.yz; v.xy = mat2(cos(a * .7), -sin(a * .7), sin(a * .7), cos(a * .7)) * v.xy; k = r.w; l = .6 + .5 * abs(c); gl_Position = projectionMatrix * viewMatrix * vec4(p + v * (.42 + r.y*.74)*smoothstep(2.4,6.8,distance(p,uEye)), 1.); }', fragmentShader: 'uniform float uHush; varying float k, l; void main(){ vec3 c = k < .4 ? vec3(.75, .05, .05) : k < .7 ? vec3(.95, .82, .6) : k < .85 ? vec3(.05, .42, .27) : vec3(1.2, .55, .2); gl_FragColor = vec4(c * l * (1. - .8 * uHush), 1.); }' })); scraps.frustumCulled = false; scene.add(scraps);


  // Visible pinwheels only, always placed at the phase of the current frame.
  let seaY = -48; const bottom = Array.from({ length: Math.ceil((END + 120) / 20) }, (_, j) => { let y = 1e9; for (const d of decks) if (abs(d.s - j * 20) < 75) y = min(y, d.y); return (y > 1e8 ? END ? level(j * 20) : 0 : y) - 36; }); const news = novelties(scene, paint, mat, touch, blockers, { ball });
  return { sky, scraps, mat, slices, sun, fill, blockers, panels: sheets, wheels, frame(p, cam, scale, ahead = 95) {
    const X=cam.position.x,Z=cam.position.z,s=-Z,t=p.t,far=touch?100:135;
    const near=(x,q,r=0)=>(x-X)**2+(q-s)**2<(ahead+r)**2;
    const progress=p.s??s, shift=paint.u.uLightShift.value;
    const fade=(start,end)=>{const u=min(1,max(0,(progress-start)/(end-start)));return u*u*(3-2*u);};
    const orange=fade(268,335),night=fade(409,459);
    shift.set(fade(82,161)*(1-orange),orange*(1-night),night);
    updateBatches(cam);
    for(const g of slices){
      const u=g.userData;
      g.visible=hypot(max(0,abs(u.x-X)-CX/2),max(0,abs(u.z-Z)-CZ/2))<(abs(u.x)>80 || u.z>70 || u.z<-END-90?250:far);
    }
    for(const {d,m} of movers){m.position.set(d.x,d.y,-d.s);m.visible=near(d.x,d.s);}
    for (const { p: q, h } of sheets) {
      // The clasp camera passes behind the closed page. Stow the foreground
      // prop outside the frame, then restore it before the slam unfolds it.
      const behind = p.mode==='gift' && q.pad===TR.altar && cam.position.z+q.s<1;
      h.visible = !behind && near(q.x,q.s,10);
      if (h.visible) h.rotation.x=panelPose(p,q).angle;
    }
    for (const q of pops) { const k = p.pops?.[q.q.id] ?? 0; q.g.visible = hypot(q.q.x - X, q.q.s - s) < (k > 0 ? 85 : 50); if (!q.g.visible) continue; const live = k > 0 && k < 1 || k !== q.k || q.q.kind === 'garden' || q.q.kind === 'lighthouse'; q.line.visible = k < 0.98; q.line.scale.x = 0.55 + 0.45 * sin(t * 2.4) ** 2; q.line.scale.z = 1 + 0.7 * sin(t * 2.4) ** 2; if (!live) continue; q.k = k; for (const m of q.parts) m.set(k, t); const n = q.leaves.length; q.leaves.forEach(({ d, m, stem, i }) => { const u0 = max(0, min(1, k * (1 + 0.09 * n) - 0.09 * i)), u = u0 * u0 * (3 - 2 * u0), o1 = 1 + 0.12 * sin(u0 * PI); m.visible = u > 0.01; const fx = q.q.cx ?? d.x, fs = q.q.cs ?? d.s, a = q.q.kind === 'lighthouse' && d.kind !== 'fan'; m.position.set(a ? fx + (d.x - fx) * u : d.x, q.q.y + (d.y - q.q.y) * u, -(a ? fs + (d.s - fs) * u : d.s)); m.rotation.set((1 - u) * 1.5, 0, 0); m.scale.set(u * o1, max(0.02, u), u * o1); if (stem) { stem.visible = u > 0.02; stem.position.copy(m.position); stem.position.y -= 0.2; stem.scale.y = max(0.01, u); } }); }
    for (const { q, m } of slabs) m.visible = !q.broken && !p.broken?.has?.(q) && near(q.x, q.s);
    { const r = p.room && typeof p.room === 'object' ? p.room : room[p.room]; roomLight.intensity += ((r ? 26 : 0) - roomLight.intensity) * 0.08; if (r) roomLight.position.set(r.x, r.y1 - 1.2, -r.s); }
    { const y = bottom[max(0, min(bottom.length - 1, Math.round(s / 20)))]; seaY = abs(y - seaY) > 30 ? y : seaY + (y - seaY) * 0.012; paint.u.uSea.value = seaY; } news.frame(p, cam, near);
    let spinning=0;
    for(const w of wheels){
      if((w.x-X)**2+(w.z-Z)**2>(touch?175:228)**2)continue;
      bounds.center.set(w.x,w.y,w.z);bounds.radius=2.7*w.k;
      if(!frustum.intersectsSphere(bounds))continue;
      o.position.set(w.x,w.y,w.z);o.rotation.set(0,w.ry,w.a+t*w.v,'YXZ');o.scale.setScalar(w.k);
      o.updateMatrix();wm.setMatrixAt(spinning++,o.matrix);
    }
    wm.count=spinning;wm.visible=spinning>0;if(spinning)wm.instanceMatrix.needsUpdate=true;
    if (boxes) { let k = 0; for (const q of crates) { const b = q.broken ? t - (q.at ??= t) : -1; if (!q.broken) q.at = undefined; if(b>=1.3 || !near(q.x,q.s,6))continue; const w = q.w || 3.6, m = (q.high || 4.2) / 3, cw = w / 3; for (let i = 0; i < 12; i++) { const col = i % 3 - 1, row = (i / 3 | 0) % 3, back = i > 8, h = i * 2.399; if (b < 0) { o.position.set(q.x + col * cw, (q.y || 0) + (back ? 0.5 : row + 0.5) * m, -q.s - (back ? 0.35 : 0)); o.rotation.set(0, 0.09 * sin(h * 3), 0); o.scale.set(cw*.97,m*.97,min(1.8,m)); } else { o.position.set(q.x + col * m + sin(h) * b * 5, (q.y || 0) + row * m + 0.5 + b * (5 + 3 * cos(h * 2)) - 9 * b * b, -q.s - b * (6 + 5 * abs(sin(h)))); o.rotation.set(b * 9 + h, b * 7, b * 5 * sin(h)); const f = max(0, 1 - b / 1.3); o.scale.set(m * 0.92 * f, m * 0.92 * f * max(0.04, 1 - b * 5), m * 0.92 * f); } o.updateMatrix(); boxes.setMatrixAt(k++, o.matrix); } } boxes.count=k; boxes.visible=k>0; if(k)boxes.instanceMatrix.needsUpdate=true; }
    beams.position.set(cam.position.x * 0.5, cam.position.y - 3, cam.position.z); scraps.material.uniforms.uEye.value.copy(cam.position); sun.target.position.set((p.x ?? X) * 0.8 + X * 0.2, (p.y ?? cam.position.y - 3) + 1, -(p.s ?? s + 6) * 0.8 + Z * 0.2 - 2); sun.position.copy(SUN).multiplyScalar(52).add(sun.target.position); sun.intensity = (4.66-.18*shift.x-.46*shift.y-.87*shift.z) * (1 - 0.86 * paint.u.uHush.value);
    sun.color.setRGB(1-.10*shift.x-.061*shift.z,.677+.149*shift.x-.061*shift.y+.043*shift.z,.382+.229*shift.x-.071*shift.y+.217*shift.z);
    fill.intensity = (.72+.10*shift.x+.12*shift.z) * (1 - .75 * paint.u.uHush.value); if (paint.renderer) paint.renderer.shadowMap.needsUpdate = true;
  } };
}

// ---------------------------------------------------------------- what the story needs: three Brass Pins under red pennants, anvils, the court door, arrow stones
function novelties(scene, paint, mat, touch, blockers, { ball }) {
  const T = TONES, pins = [], bells = [], quad = (a, b, c, d, t, s = 1) => tint(facet([a, b, c, d], [[0, 1, 2], [0, 2, 3]]), t, s), glow = (r, g, b, k) => foilMaterial(paint, { tone: [r * 0.4, g * 0.4, b * 0.4], metal: 0.1, rough: 0.4, gild: 0, glow: k, glowColor: [r, g, b], edge: false }), warm = glow(1.6, 0.72, 0.16, 1.5), mint = glow(0.10, 1.25, 0.8, 1.2), dull = foilMaterial(paint, { ...T.bark, edge: false }), add = (p, g, m, x = 0, y = 0, z = 0) => { const q = new Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; p.add(q); return q; };
  const lathe = (P, N, t, sh = 1) => { const g = []; for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < N; k++) { const f = (q, m) => { const a = m / N * TAU; return [q[0] * cos(a), q[1], q[0] * sin(a)]; }; g.push(tint(facet([f(P[i + 1], k), f(P[i + 1], k + 1), f(P[i], k + 1), f(P[i], k)], [[0, 1, 2], [0, 2, 3]]), typeof t === 'function' ? t(i) : t, sh * (k % 2 ? 1.1 : 0.88))); } return join(g); };
  const pinG = lathe([[0.03, -0.1], [0.10, 0.9], [0.13, 3.1], [0.34, 3.2], [0.34, 3.35], [0.16, 3.45], [0.46, 3.62], [0.62, 3.95], [0.46, 4.28], [0.02, 4.42]], 12, i => i > 2 && i < 5 ? T.red : T.gold), page = join([tint(plate(2.6, 2.6, 0.16, 0.7), T.ivory), tint(plate(2.9, 2.9, 0.12, 0.8).translate(0, -0.05, 0), T.gold)]), pole = lathe([[0.16, 0], [0.12, 24], [0.34, 24.1], [0.02, 25.4]], 8, i => i ? T.gold : T.red);
  const flagG = new PlaneGeometry(17, 1, 32, 2).translate(8.5, 0, 0), wave = lit => new ShaderMaterial({ side: DoubleSide, uniforms: { ...paint.u, uLit: { value: lit } }, vertexShader: 'uniform float uTime; varying vec2 q; varying vec3 vP; varying float s; void main(){ q = uv; vec3 p = position; p.y *= 5.2 * (1. - uv.x * .86); float a = uv.x * 7. - uTime * 3.2; p.z += sin(a) * .85 * uv.x; p.y += sin(a * .6 + 1.) * .45 * uv.x - uv.x * uv.x * 1.6; s = cos(a); vP = (modelMatrix * vec4(p, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }', fragmentShader: `uniform float uLit; varying vec2 q; varying vec3 vP; varying float s; ${HAZE} void main(){ float e = min(min(q.y, 1. - q.y), (1. - q.x) * 2.), f = .5 + .5 * s; vec3 c = mix(vec3(.34, .0, .015), vec3(1.25, .06, .05), f) * (.88 + .12 * step(.5, fract(q.x * 14.))); c = mix(c, vec3(1.5, .80, .20) * (.5 + .6 * f), smoothstep(.10, .07, e)); c = mix(c, vec3(1.7, .95, .30) * (.6 + .5 * f), uLit * .8); float d = distance(vP, cameraPosition); gl_FragColor = vec4(mix(c, haze(c, vP, d), .45), 1.); }` });
  const shaft = () => new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { ...paint.u, uC: { value: new Color(1.7, 0.10, 0.04) }, uA: { value: 0.5 } }, vertexShader: 'varying vec2 q; void main(){ q = uv; vec3 c = (modelMatrix * vec4(0., 0., 0., 1.)).xyz; vec3 r = normalize(cross(vec3(0., 1., 0.), cameraPosition - c)); float w = 2.2 + distance(c.xz, cameraPosition.xz) * .02; gl_Position = projectionMatrix * viewMatrix * vec4(c + r * position.x * w * 2. + vec3(0., uv.y * 130., 0.), 1.); }', fragmentShader: 'uniform vec3 uC; uniform float uA, uTime; varying vec2 q; void main(){ float x = abs(q.x * 2. - 1.), e = exp(-x * x * 26.), h = exp(-x * x * 5.) * (1. - x); gl_FragColor = vec4(uC * (1. + 1.1 * e), min(1., uA * (1.1 * e + .55 * h)) * pow(1. - q.y, 1.6) * smoothstep(0., .02, q.y) * (.8 + .2 * sin(q.y * 40. - uTime * 3.))); }' }));
  const spots = marks.filter(m => m.light).map(m => ({ x: m.x, s: m.s, y: m.y, n: m.light }));
  for (const q of spots) { const g = new Group(); g.position.set(q.x, q.y, -q.s); add(g, page, mat, 0, 0.10, 0); const pin = add(g, pinG, mat), po = add(g, pole, mat, 1.5, 0, -1.2), fm = wave(0), flag = new Mesh(flagG, fm), sh = shaft(); flag.position.set(1.5, 22, -1.2); flag.frustumCulled = sh.frustumCulled = false; sh.renderOrder = 5; sh.position.y = 1; g.add(flag, sh); scene.add(g); pins.push({ q, g, pin, po, fm, sh, k: 0 }); }
  // Anvils: a folded copper anvil on a paper plinth; its face shines mint once rung
  const prism = (P, z, t) => { const n = P.length, V = [...P.map(p => [p[0], p[1], z]), ...P.map(p => [p[0], p[1], -z])]; return tint(facet(V, [P.map((_, i) => i), P.map((_, i) => 2 * n - 1 - i), ...P.map((_, i) => { const j = (i + 1) % n; return [j, i, i + n, j + n]; })]), t); };
  const anvilG = join([tint(plate(1.5, 1.2, 0.22, 0.25).translate(0, 0.22, 0), T.ivory), tint(plate(1.62, 1.32, 0.08, 0.28).translate(0, 0.10, 0), T.gold), prism([[-0.42, 0.22], [0.42, 0.22], [0.20, 0.52], [-0.20, 0.52]], 0.32, T.copper), prism([[-0.20, 0.52], [0.20, 0.52], [0.42, 0.74], [-0.50, 0.74]], 0.24, T.red), prism([[-0.55, 0.74], [0.42, 0.74], [1.02, 1.0], [0.42, 1.06], [-0.62, 1.06]], 0.30, T.copper)]), face = soft(plate(0.98, 0.52, 0.05, 0.06)), sign = join([lathe([[0.09, 0], [0.07, 1.5]], 6, T.bark), prism([[-0.85, 1.35], [0.45, 1.35], [0.45, 1.12], [1.05, 1.62], [0.45, 2.12], [0.45, 1.89], [-0.85, 1.89], [-0.6, 1.62]], 0.07, T.red), prism([[-0.62, 1.44], [0.55, 1.44], [0.55, 1.30], [0.90, 1.62], [0.55, 1.94], [0.55, 1.80], [-0.62, 1.80], [-0.45, 1.62]], 0.10, T.gold)]);
  for (const a of anvils) { const g = new Group(); g.position.set(a.x, a.y, -a.s); add(g, anvilG, mat); const f = add(g, face, dull, -0.1, 1.09, 0); f.castShadow = false; const ar = areas.find(q => q.id === a.area), h = ar && ar.home; if (h && !(TR.exits || []).length && hypot(h.x - a.x, h.s - a.s) > 3) { const m = add(g, sign, mat, 1.9, 0, 0.5); m.rotation.y = Math.atan2(h.s - a.s, h.x - a.x); } scene.add(g); bells.push({ a, g, f }); }
  for (const q of TR.exits || []) { const m = new Mesh(sign, mat), h = q.to || q; m.position.set(q.x + 1.3, q.y, -q.s + 0.9); m.rotation.y = Math.atan2(h.s - q.s, h.x - q.x); m.scale.setScalar(0.85); scene.add(m); bells.push({ a: q, g: m }); }
  // The court door: two lacquer leaves in a gold frame, three sockets across them
  let door = null; if (lock) { const w = lock.w || 9, h = lock.h || lock.high || 6.5, g = new Group(), L = [-1, 1].map(e => { const o = new Group(), c = [], N = 5, face4 = (a, b, m, d, t, s) => e < 0 ? quad(a, b, m, d, t, s) : quad(b, a, d, m, t, s); o.position.x = e * w / 2; for (let i = 0; i < N; i++) { const x0 = -e * w / 2 * i / N, x1 = -e * w / 2 * (i + 1) / N, z0 = i % 2 ? 0.26 : 0, z1 = i % 2 ? 0 : 0.26; for (const f of [1, -1]) c.push(face4([x0, 0, z0 + f * 0.10], [x1, 0, z1 + f * 0.10], [x1, h, z1 + f * 0.10], [x0, h, z0 + f * 0.10], T.red, i % 2 ? 1.15 : 0.78)); for (const y of [0.4, h * 0.5, h - 0.4]) c.push(face4([x0, y - 0.1, z0 + 0.13], [x1, y - 0.1, z1 + 0.13], [x1, y + 0.1, z1 + 0.13], [x0, y + 0.1, z0 + 0.13], T.gold)); } add(o, join(c), mat); g.add(o); return { o, e }; }); for (const e of [-1, 1]) { add(g, join([tint(plate(0.9, 1.1, h + 0.8, 0.2).translate(0, h + 0.8, 0), T.ivory), tint(plate(1.1, 1.3, 0.3, 0.2).translate(0, h + 1, 0), T.gold)]), mat, e * (w / 2 + 0.45)); } add(g, join([tint(plate(w + 3, 1.5, 0.35, 0.3).translate(0, h + 1.3, 0), T.gold), tint(plate(w + 4, 1.9, 0.25, 0.4).translate(0, h + 1.6, 0), T.red)]), mat); const S = [-1, 0, 1].map(k => { const x = k * w * 0.24; const ringM = add(g, lathe([[0.95, 0.30], [0.62, 0.34], [0.60, 0.05], [1.0, 0.0], [0.95, 0.30]], 14, T.gold).rotateX(PI / 2), mat, x, h * 0.58, 0.30), c = add(g, soft(new IcosahedronGeometry(0.52, 1).scale(1, 1, 0.35)), dull, x, h * 0.58, 0.42); return { ringM, c }; }); g.position.set(lock.x, lock.y, -lock.s); if (lock.axis === 'x') g.rotation.y = PI / 2; scene.add(g); door = { g, L, S, k: 0 }; }
  return { pins, bells, door, frame(p, cam, near) {
    for (const q of pins) { const lit = !!p.lights?.has?.(q.q.n); q.k += ((lit ? 1 : 0) - q.k) * 0.03; q.fm.uniforms.uLit.value = q.k; q.sh.material.uniforms.uC.value.setRGB(1.8, 0.14 + 0.85 * q.k, 0.05 + 0.27 * q.k); q.sh.material.uniforms.uA.value = 0.9 - 0.6 * q.k; q.pin.rotation.y = p.t * (lit ? 0.4 : 0.12); q.pin.visible = near(q.q.x, q.q.s, 20); }
    for (const b of bells) { b.g.visible = near(b.a.x, b.a.s); if (b.f) b.f.material = p.rung?.has?.(b.a.id) ? mint : dull; }
    if (door) { const n = p.lights?.size || 0, open = p.unlocked ?? p.open ?? n >= 3; door.k += ((open ? 1 : 0) - door.k) * 0.04; for (const { o, e } of door.L) o.rotation.y = e * door.k * 1.75; door.S.forEach(({ ringM, c }, i) => { c.material = p.lights?.has?.(i + 1) ? warm : dull; ringM.position.y = c.position.y = c.position.y; const v = door.k < 0.12; c.visible = ringM.visible = v; }); // The open lintel would cross the arena in a tall viewport. Keep the
      // door visible when looking back, but let the camera pass it from behind.
      const past = open && p.s > lock.s+1 && -cam.position.z < lock.s+1.3;
      door.g.visible = !(p.boss || p.won || past) && near(lock.x, lock.s, 60); }
  } };
}

// ---------------------------------------------------------------- pop-ups
// Every one is made of stiff sheets on hinges, so it opens the way a pop-up book does: flat, then standing.
export function popper(mat, paint) {
  const T = TONES, ez = x => (x = max(0, min(1, x)), x * x * (3 - 2 * x)), spring = x => (x = max(0, min(1, x)), 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2), glow = (r, g, b, k = 1) => foilMaterial(paint, { tone: [r * 0.5, g * 0.5, b * 0.5], metal: 0.1, rough: 0.5, gild: 0, glow: k, glowColor: [r, g, b], side: DoubleSide });
  const lampM = glow(1.45, 0.56, 0.10, 0.95), mintM = glow(0.08, 1.0, 0.62, 0.95), add = (p, g, m = mat, x = 0, y = 0, z = 0) => { const q = new Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; p.add(q); return q; }, hinge = (p, x, y, z, ry = 0) => { const h = new Group(); h.position.set(x, y, z); h.rotation.order = 'YXZ'; h.rotation.y = ry; p.add(h); return h; };
  const quad = (a, b, c, d, t, sh = 1) => tint(facet([a, b, c, d], [[0, 1, 2], [0, 2, 3]]), t, sh), tri = (a, b, c, t, sh = 1) => tint(facet([a, b, c], [[0, 1, 2]]), t, sh);
  const cut = { // flat things that stand up out of a page, pivot at the bottom
    tree: () => join([quad([-0.14, 0, 0], [0.14, 0, 0], [0.09, 1.7, 0], [-0.09, 1.7, 0], T.bark), ...[0, 1, 2, 3, 4].map(i => { const a = PI * i / 5, b = PI * (i + 1) / 5; return tri([0, 1.5, 0.04], [1.55 * cos(a), 1.5 + 1.35 * sin(a), i % 2 ? 0.16 : 0], [1.55 * cos(b), 1.5 + 1.35 * sin(b), i % 2 ? 0 : 0.16], i % 2 ? T.red : { ...T.red, tone: [0.75, 0.16, 0.08] }, i % 2 ? 1.1 : 0.85); })]),
    flower: () => join([quad([-0.04, 0, 0], [0.04, 0, 0], [0.03, 1.1, 0], [-0.03, 1.1, 0], T.jade), ...[0, 1, 2, 3, 4, 5].map(i => { const a = i / 6 * TAU, p = (r, q, z) => [r * cos(a + q), 1.15 + r * sin(a + q), z]; return quad([0, 1.15, 0.02], p(0.34, -0.42, 0.04), p(0.62, 0, 0.16), p(0.34, 0.42, 0.04), i % 2 ? T.ivory : T.red); }), tri([-0.12, 1.08, 0.1], [0.12, 1.08, 0.1], [0, 1.3, 0.1], T.gold)]),
    reed: () => join([0, 1, 2, 3].map(i => tri([-0.35 + i * 0.2, 0, 0], [-0.2 + i * 0.2, 0, 0], [-0.4 + i * 0.27, 0.9 + (i % 2) * 0.5, 0.1], T.jade, 0.8 + i * 0.12)))
  };
  const page = (g, w, d) => { add(g, tint(plate(w, d, 0.10, 0.25), { ...T.ivory, gild: 0.5 }), mat, 0, 0.06, 0); add(g, tint(plate(w + 0.3, d + 0.3, 0.08, 0.3), T.gold), mat, 0, 0.02, 0); };
  const K = {
    stair(q, g) { const w = q.w || 3.4, d = q.d || q.len || 7, h = q.h || 4, n = max(4, Math.round(h / 0.5)), dz = d / n, dy = h / n, S = []; page(g, w + 1, 1.4);
      const tr = tint(plate(w, dz * 1.04, 0.10, 0.05), T.ivory), tj = tint(plate(w, dz * 1.04, 0.10, 0.05), T.jade), rs = quad([-w / 2, -1, 0], [w / 2, -1, 0], [w / 2, 0, 0], [-w / 2, 0, 0], T.red); for (let i = 0; i < n; i++) S.push({ i, a: add(g, i % 3 === 1 ? tj : tr, mat, 0, 0, -(i + 0.5) * dz), b: add(g, rs, mat, 0, 0, -i * dz) });
      const side = [-1, 1].map(e => { const c = []; for (let i = 0; i < n; i++) c.push(quad([e * w / 2, 0, -i * dz], [e * w / 2, 0, -(i + 1) * dz], [e * w / 2, (i + 1) / n, -(i + 1) * dz], [e * w / 2, (i + 1) / n, -i * dz], T.copper, i % 2 ? 1.05 : 0.85)); return add(g, join(c)); });
      return k => { S.forEach(({ i, a, b }) => { const u = spring(k * 1.6 - 0.6 * i / n), y = (i + 1) * dy * u; a.position.y = y; b.position.y = y; b.scale.y = max(0.01, dy * u); }); side.forEach(m => m.scale.y = max(0.004, h * spring(k * 1.25))); }; },
    bridge(q, g) { const w = q.w || 3.2, L = q.d || q.len || 14, rise = q.h || 0, n = max(4, Math.round(L / 1.9)), l = L / n, S = []; page(g, w + 0.8, 1.2); const a = join([tint(plate(w, l * 1.01, 0.09, 0.02), T.copper), quad([-w / 2, -0.05, -l / 2], [w / 2, -0.05, -l / 2], [w / 2, -0.05, l / 2], [-w / 2, -0.05, l / 2], T.red)]), b = join([tint(plate(w, l * 1.01, 0.09, 0.02), T.red), ...[-1, 1].map(e => tint(plate(0.14, l, 0.10, 0.02).translate(e * w / 2, 0.05, 0), T.gold))]); for (let i = 0; i < n; i++) { const h = hinge(g, 0, 0, 0), m = add(h, i % 2 ? b : a, mat, 0, 0, -l / 2); S.push(h); } const rail = [-1, 1].map(e => { const o = []; for (let i = 0; i <= n; i++) { const h = hinge(g, e * w / 2, 0, 0); add(h, tri([0, 0, -0.35], [0, 0, 0.35], [0, 0.9, 0], i % 2 ? T.jade : T.gold)); o.push(h); } return o; });
      return k => { const f = spring(k), A = (1 - min(1, f)) * 1.45, gr = Math.atan2(rise, L) * min(1, f); let z = 0, y = 0; S.forEach((h, i) => { rail.forEach(o => { o[i].position.set(o[i].position.x, y, z); o[i].rotation.z = (o[i].position.x > 0 ? -1 : 1) * (1 - ez(k * 1.5 - 0.5)) * 1.5; }); const a = (i % 2 ? -A : A) + gr; h.position.set(0, y, z); h.rotation.x = a; z -= l * cos(a); y += l * sin(a); }); rail.forEach(o => { o[S.length].position.y = y; o[S.length].position.z = z; }); }; },
    lighthouse(q, g) { const H = q.h || 13, tiers = 4, N = 6, P = [], th = H / tiers; page(g, 9, 9); for (let j = 0; j < tiers; j++) { const r = 2.35 - j * 0.12, t = hinge(g, 0, 0, 0), ap = r * cos(PI / N), hw = r * sin(PI / N), lit = j === tiers - 1; for (let i = 0; i < N; i++) { const a = i / N * TAU, h = hinge(t, ap * sin(a), 0, ap * cos(a), a), c = [quad([-hw, 0, 0], [hw, 0, 0], [hw * 0.95, th, 0], [-hw * 0.95, th, 0], (i + j) % 2 ? T.red : T.ivory, i % 2 ? 1 : 0.92), quad([-hw, th - 0.2, 0.03], [hw, th - 0.2, 0.03], [hw, th, 0.03], [-hw, th, 0.03], T.gold)]; add(h, join(c)); if (lit) add(h, quad([-hw * 0.7, 0.5, 0.05], [hw * 0.7, 0.5, 0.05], [hw * 0.7, th - 0.5, 0.05], [-hw * 0.7, th - 0.5, 0.05], T.ivory), lampM); P.push({ h, j, t }); } }
      const top = hinge(g, 0, 0, 0), beam = new Mesh(new PlaneGeometry(34, 6, 1, 1).translate(19, 0, 0), new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uA: { value: 0 } }, vertexShader: 'varying vec2 q; void main(){ q = uv; vec3 p = position; p.y *= .12 + .88 * uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }', fragmentShader: 'uniform float uA; varying vec2 q; void main(){ float e = 1. - abs(q.y * 2. - 1.); gl_FragColor = vec4(vec3(1.4, .95, .45) * e * e * pow(1. - q.x, 1.4) * uA, 1.); }' })); top.add(beam); const b2 = beam.clone(); b2.rotation.y = PI; top.add(b2); top.position.y = H - th / 2;
      return (k, t) => { for (const p of P) { const u = max(0, min(1.04, spring(k * 1.7 - 0.22 * p.j))); p.h.rotation.x = (1 - u) * (p.j ? -PI * 0.92 : PI / 2); p.h.visible = k > 0.01 && u > 0.01; p.t.position.y = 0.08 + th * p.j * max(0, min(1, spring(k * 1.7 - 0.22 * max(0, p.j - 1)))); } top.rotation.y = t * 0.55; top.visible = k > 0.8; beam.material.uniforms.uA.value = 0.55 * ez(k * 5 - 4); }; },
    garden(q, g) { const w = q.w || 9, d = q.d || q.len || 8, S = []; page(g, w, d); const gs = { tree: cut.tree(), flower: cut.flower(), reed: cut.reed() }; let n = 7; const R = () => (n = (n * 48271) % 2147483647) / 2147483647; const rows = max(3, Math.round(d / 1.5)); for (let j = 0; j < rows; j++) for (let i = 0; i < 4; i++) { const e = (i - 1.5) / 1.5, k = R() < 0.32 && abs(e) > 0.6 ? 'tree' : R() < 0.6 ? 'flower' : 'reed'; if (abs(e) < 0.5 && k !== 'reed') continue; const h = hinge(g, e * (w / 2 - 0.9) + (R() - 0.5) * 0.7, 0.08, d / 2 - (j + 0.6) * d / rows, (R() - 0.5) * 0.7), m = add(h, gs[k]); m.scale.setScalar(k === 'tree' ? 1.2 + R() * 0.6 : 0.8 + R() * 0.5); const m2 = add(h, gs[k]); m2.castShadow = false; m2.scale.copy(m.scale); m2.rotation.y = PI / 2; S.push({ h, m2, j, d: j % 2 ? 1 : -1 }); }
      return (k, t) => S.forEach((s, i) => { const u = spring(k * 1.8 - 0.8 * s.j / rows); s.h.rotation.x = s.d * (1 - u) * PI / 2; s.m2.scale.x = max(0.01, abs(s.h.children[0].scale.x) * ez(u * 1.4 - 0.4)); s.h.rotation.z = 0.04 * sin(t * 1.6 + i) * u; s.h.visible = k > 0.01; }); },
    house(q, g) { const w = q.w || 4.5, d = q.d || 4, h = q.h || 3; page(g, w + 1.4, d + 1.4); const W = [[0, d / 2, w, 0], [w / 2, 0, d, PI / 2], [0, -d / 2, w, PI], [-w / 2, 0, d, -PI / 2]].map(([x, z, l, a], i) => { const o = hinge(g, x, 0.08, z, a), c = i ? [quad([-l / 2, 0, 0], [l / 2, 0, 0], [l / 2, h, 0], [-l / 2, h, 0], T.ivory, i % 2 ? 0.9 : 1.05)] : [quad([-l / 2, 0, 0], [-l * 0.18, 0, 0], [-l * 0.18, h, 0], [-l / 2, h, 0], T.ivory), quad([l * 0.18, 0, 0], [l / 2, 0, 0], [l / 2, h, 0], [l * 0.18, h, 0], T.ivory), quad([-l * 0.18, h * 0.7, 0], [l * 0.18, h * 0.7, 0], [l * 0.18, h, 0], [-l * 0.18, h, 0], T.jade)]; add(o, join(c)); if (i % 2) add(o, quad([-0.4, h * 0.4, 0.02], [0.4, h * 0.4, 0.02], [0.4, h * 0.75, 0.02], [-0.4, h * 0.75, 0.02], T.ivory), lampM); return o; }), roof = [-1, 1].map(e => { const o = hinge(g, e * (w / 2 + 0.3), h, 0); add(o, join([0, 1, 2, 3].map(i => quad([0, 0, d / 2 + 0.4 - i * (d + 0.8) / 4], [0, 0, d / 2 + 0.4 - (i + 1) * (d + 0.8) / 4], [-e * (w / 2 + 0.3), w * 0.42, d / 2 + 0.4 - (i + 1) * (d + 0.8) / 4], [-e * (w / 2 + 0.3), w * 0.42, d / 2 + 0.4 - i * (d + 0.8) / 4], T.red, i % 2 ? 1.1 : 0.85)))); return { o, e }; });
      return k => { const u = spring(k * 1.5), v = spring(k * 2.2 - 1.1); W.forEach(o => { o.rotation.x = (1 - u) * PI / 2; }); roof.forEach(({ o, e }) => { o.position.y = 0.08 + h * max(0, min(1, u)) * (u > 0.5 ? 1 : 0.02); o.rotation.z = e * (1 - v) * 2.2; o.scale.setScalar(max(0.01, min(1, k * 2.5 - 0.6))); }); }; },
    iris(q, g) { const N = 8, R = (q.w || 2.9) / 2 * 1.15, L = []; for (let i = 0; i < N; i++) { const a = i / N * TAU, h = hinge(g, 0, 0, 0), b = hinge(h, 0, R, 0); h.rotation.order = 'ZYX'; h.rotation.z = a; const w = R * Math.tan(PI / N) * 1.08; add(b, join([tri([w, 0, 0], [-w, 0, 0], [0, -R * 1.02, 0.12 + (i % 2) * 0.05], i % 2 ? T.red : T.ivory, i % 2 ? 1.05 : 0.95), tri([w, 0, 0.02], [-w, 0, 0.02], [0, -0.16, 0.06], T.gold)])); L.push(b); } add(g, tint(plate(0.5, 0.5, 0.14, 0.12).rotateX(PI / 2), T.gold), mat, 0, 0, 0.16); const knob = g.children[g.children.length - 1]; return k => { const u = spring(k * 1.2); L.forEach(b => { b.rotation.x = -u * 2.3; }); knob.scale.setScalar(max(0.01, 1 - k * 3)); }; },
    // Two leaves of rock that open like the covers of a book
    book(q, g) { const w = q.w || 5, h = q.h || 5, L = [-1, 1].map(e => { const o = hinge(g, e * w / 2, 0, 0), c = [], N = 3, M = 4, P = (i, j) => { const x = -e * (i / N) * w / 2, y = j / M * h; return [x, y, 0.32 * ((i + j) % 2) * (i > 0 && i < N ? 1 : 0.25) + 0.05]; }; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = P(i, j), b = P(i + 1, j), d = P(i + 1, j + 1), f = P(i, j + 1); c.push(tri(a, b, d, (i + j) % 3 ? T.rock : T.ivory, (i + j) % 2 ? 1.1 : 0.85), tri(a, d, f, (i + j) % 4 === 3 ? T.copper : T.rock, (i + j) % 2 ? 0.95 : 1.05)); } c.push(quad([0, 0, -0.12], [-e * w / 2, 0, -0.12], [-e * w / 2, h, -0.12], [0, h, -0.12], T.ivory)); c.push(quad([-e * w / 2, 0, -0.12], [-e * w / 2, 0, 0.12], [-e * w / 2, h, 0.12], [-e * w / 2, h, -0.12], T.gold)); add(o, join(c)); add(o, quad([-e * (w / 2 - 0.01), 0, 0.14], [-e * (w / 2 - 0.10), 0, 0.14], [-e * (w / 2 - 0.10), h, 0.14], [-e * (w / 2 - 0.01), h, 0.14], T.ivory), mintM); return { o, e }; });
      return k => { const u = spring(k * 1.1); L.forEach(({ o, e }) => { o.rotation.y = -e * u * 1.95 * -1; }); }; }
  };
  const pick = k => K[k] || (/stair|step/.test(k) ? K.stair : /bridge|ramp|span/.test(k) ? K.bridge : /light|tower|spire/.test(k) ? K.lighthouse : /garden|meadow|grove|flower/.test(k) ? K.garden : /room|door|book|face|wall|rock/.test(k) ? K.book : K.house);
  return { K, pick, lampM, mintM, make(q) { const g = new Group(), set = pick(q.kind)(q, g); g.position.set(q.x, q.y, -q.s); g.rotation.y = q.yaw || 0; return { q, g, set }; } };
}
