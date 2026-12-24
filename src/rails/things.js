// Small things for the carriages: cushions, cases, lamps, pots, cups, books, clocks... Shapes only; local metres, z = -s.
import { BufferGeometry, Float32BufferAttribute, BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, ConeGeometry, PlaneGeometry, ExtrudeGeometry, Shape, Path } from '../lib.js';
import { tint } from '../velvet/paint.js';
import { mix, clamp, hash, box, cyl, ball, hoop, turned, moved, cord, wire } from '../velvet/house.js';
import { S, shade, hue } from './snug.js';
export { mix, clamp, hash, box, cyl, ball, hoop, turned, moved, cord, wire, tint, S, shade, hue };
const { sin, cos, PI, max, min, abs, round, sign, hypot, atan2 } = Math, TAU = PI * 2;
// A soft block: cushion, case, loaf, pillow. p 2 = egg, 8 = nearly a box
export function puff(x, y, z, w, h, d, T, n = 4, p = 4, k) { const g = new BoxGeometry(2, 2, 2, n, n, n), a = g.attributes.position; for (let i = 0; i < a.count; i++) { let X = a.getX(i), Y = a.getY(i), Z = a.getZ(i); X = sin(X * PI / 4) * Math.SQRT2; Y = sin(Y * PI / 4) * Math.SQRT2; Z = sin(Z * PI / 4) * Math.SQRT2; const l = (abs(X) ** p + abs(Y) ** p + abs(Z) ** p) ** (1 / p); a.setXYZ(i, X / l * w / 2, Y / l * h / 2, Z / l * d / 2); }
  const N = g.attributes.normal; for (let i = 0; i < a.count; i++) { const X = a.getX(i) / w * 2, Y = a.getY(i) / h * 2, Z = a.getZ(i) / d * 2; let u = sign(X) * abs(X) ** (p - 1) / w, v = sign(Y) * abs(Y) ** (p - 1) / h, q = sign(Z) * abs(Z) ** (p - 1) / d; const l = hypot(u, v, q) || 1; N.setXYZ(i, u / l, v / l, q / l); } return tint(g.translate(x, y, z), T, k); }
export const at = (list, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => list.map(g => moved(g, x, y, z, ry, rx, rz, s));
// A flat shape standing in the plane z = 0, thick towards +z. pts [[x, y]..], holes [[[x, y]..]..]
export function cut(pts, thick, T, holes = [], bevel = 0, k) { const s = new Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); for (const h of holes) { const q = new Path(); h.forEach((p, i) => i ? q.lineTo(p[0], p[1]) : q.moveTo(p[0], p[1])); s.holes.push(q); } return tint(new ExtrudeGeometry(s, { depth: thick, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, steps: 1 }), T, k); }
export const arch = (half, y0, spring, n = 9) => { const p = [[-half, y0]]; for (let i = 0; i <= n; i++) { const a = PI - i / n * PI; p.push([cos(a) * half, spring + sin(a) * half]); } p.push([half, y0]); return p; };
export const star = (r, k = 0.45, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = i / (n * 2) * TAU + PI / 2, q = i % 2 ? r * k : r; return [cos(a) * q, sin(a) * q]; });
export const heart = r => Array.from({ length: 22 }, (_, i) => { const a = i / 22 * TAU; return [r * 0.062 * 16 * sin(a) ** 3, r * 0.062 * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a))]; });
// A leaf from the origin along +z, arching over
export function leaf(l, w, bend, T, k) { const V = [], I = [], n = 5; for (let i = 0; i <= n; i++) { const u = i / n, a = u * bend, y = l * (bend > 0.01 ? (sin(a * 0.9) / bend * 0.9 - u * u * bend * 0.35) : 0), z = l * u * cos(a * 0.6), q = w * sin(PI * min(1, u * 0.93 + 0.07)) ** 0.8; V.push(-q, y + q * 0.35, z, 0, y, z, q, y + q * 0.35, z); if (i < n) { const b = i * 3; I.push(b, b + 3, b + 4, b, b + 4, b + 1, b + 1, b + 4, b + 5, b + 1, b + 5, b + 2); } } const V2 = V.concat(V), m = V.length / 3, I2 = I.slice(); for (let i = 0; i < I.length; i += 3) I2.push(I[i] + m, I[i + 2] + m, I[i + 1] + m); const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(V2, 3)); g.setIndex(I2); g.computeVertexNormals(); return tint(g, T, k); }
export const plant = (x, y, z, r, n, T, o = {}) => { const G = []; for (let i = 0; i < n; i++) { const a = i / n * TAU * (o.turns || 1) + hash(x, z, i) * 0.7, up = 0.25 + 0.75 * hash(i, x, z); G.push(moved(leaf(r * (0.7 + 0.5 * hash(i, z)), r * (o.w || 0.15), 0.7 + up * 0.9, i % 3 ? T : o.T2 || shade(T, 1.35)), x, y, z, a, -(o.up ?? 0.55) * up)); } return G; };
export const pot = (x, y, z, r, T = S.clay) => [turned([[r * 0.62, 0], [r * 0.95, r * 1.25], [r * 1.12, r * 1.25], [r * 1.12, r * 1.55], [r * 0.95, r * 1.55], [r * 0.9, r * 1.35]], T, 12).translate(x, y, z), cyl(x, y + r * 1.36, z, r * 0.93, r * 0.93, 0.03, S.soil, 10)];
export const bloom = (x, y, z, r, T, o = {}) => { const G = [], n = o.n || 7; for (let j = 0; j < (o.rows || 2); j++) for (let i = 0; i < n; i++) G.push(moved(leaf(r * (1 - j * 0.28), r * 0.30, 0.8, j ? shade(T, 1.25) : T), x, y + j * r * 0.08, z, i / n * TAU + j * 0.45, -0.35 - j * 0.45)); G.push(puff(x, y + r * 0.12, z, r * 0.5, r * 0.34, r * 0.5, o.eye || S.butter, 3, 2.5)); return G; };
// Lamps. Return shapes only; the light itself is given in the style of the room
export const pendant = (x, y, z, drop, T = S.brass, Tb = S.bulb, r = 0.42) => [cyl(x, y - drop / 2, z, 0.025, 0.025, drop, T, 5), turned([[0.05, 0.42], [0.09, 0.36], [0.12, 0.26], [r * 0.7, 0.16], [r, 0], [r * 0.94, 0], [r * 0.6, 0.12], [0.06, 0.2]], T, 16).translate(x, y - drop - 0.35, z), ball(x, y - drop - 0.36, z, r * 0.42, Tb, 10)];
export const sconce = (x, y, z, m, Tb = S.bulb, T = S.brass) => [puff(x, y, z, 0.07, 0.42, 0.2, T, 3, 3), cord([[x, y - 0.1, z], [x - m * 0.2, y - 0.2, z], [x - m * 0.3, y - 0.04, z]], 0.028, T, 5), turned([[0.04, 0], [0.12, 0.05], [0.09, 0.08]], T, 8).translate(x - m * 0.3, y - 0.05, z), turned([[0.07, 0], [0.14, 0.16], [0.10, 0.32], [0.05, 0.36]], Tb, 9).translate(x - m * 0.3, y + 0.03, z)];
export const candle = (x, y, z, h = 0.3) => [cyl(x, y + h / 2, z, 0.045, 0.04, h, S.cream, 7), tint(new SphereGeometry(0.045, 6, 5).scale(1, 1.9, 1).translate(x, y + h + 0.09, z), S.candle)];
export const lantern = (x, y, z, T = S.brass, Tb = S.candle) => [cyl(x, y + 0.04, z, 0.17, 0.15, 0.08, T, 8), cyl(x, y + 0.24, z, 0.09, 0.09, 0.26, Tb, 8), cyl(x, y + 0.42, z, 0.17, 0.05, 0.12, T, 8), moved(hoop(0.12, 0.015, T, 10, 4), x, y + 0.54, z), ...[0, 1, 2, 3].map(i => cyl(x + cos(i * PI / 2) * 0.14, y + 0.22, z + sin(i * PI / 2) * 0.14, 0.012, 0.012, 0.34, T, 4))];
// Table things
export const cup = (x, y, z, r = 0.09, T = S.white, Ti = S.leather) => [turned([[r * 0.55, 0], [r * 0.9, r * 0.5], [r, r * 1.5], [r * 0.92, r * 1.5], [r * 0.8, r * 0.6]], T, 9).translate(x, y, z), cyl(x, y + r * 1.25, z, r * 0.9, r * 0.9, 0.01, Ti, 8), moved(hoop(r * 0.42, r * 0.13, T, 8, 4), x + r * 1.1, y + r * 0.8, z)];
export const dish = (x, y, z, r = 0.24, T = S.white, rimT = S.gold) => [turned([[0, 0.012], [r * 0.6, 0.012], [r, 0.045], [r * 1.02, 0.05], [r * 0.62, 0]], T, 16).translate(x, y, z), moved(hoop(r * 0.99, 0.008, rimT, 18, 3), x, y + 0.05, z, 0, PI / 2)];
export const teapot = (x, y, z, r, T, ry = 0) => at([turned([[r * 0.5, 0], [r * 0.95, r * 0.35], [r, r * 0.8], [r * 0.7, r * 1.35], [r * 0.4, r * 1.5], [r * 0.12, r * 1.6], [0, r * 1.62]], T, 14), ball(0, r * 1.72, 0, r * 0.14, S.gold, 7), cord([[r * 0.85, r * 0.6, 0], [r * 1.25, r * 0.8, 0], [r * 1.5, r * 1.35, 0]], u => r * (0.2 - 0.1 * u), T, 6), cord([[-r * 0.75, r * 1.2, 0], [-r * 1.35, r * 1.2, 0], [-r * 1.45, r * 0.7, 0], [-r * 0.9, r * 0.4, 0]], r * 0.08, T, 5)], x, y, z, ry);
export const cake = (x, y, z, r, T = S.pink) => [dish(x, y, z, r * 1.35)[0], cyl(x, y + 0.03 + r * 0.35, z, r, r, r * 0.7, T, 18), cyl(x, y + 0.03 + r * 0.98, z, r * 0.66, r * 0.66, r * 0.55, S.wool, 16), ...Array.from({ length: 9 }, (_, i) => ball(x + cos(i / 9 * TAU) * r * 0.85, y + r * 0.76, z + sin(i / 9 * TAU) * r * 0.85, r * 0.12, S.wool, 6)), ball(x, y + r * 1.38, z, r * 0.17, S.jam, 8)];
export const bottle = (x, y, z, h, T) => [turned([[h * 0.13, 0], [h * 0.14, h * 0.55], [h * 0.05, h * 0.75], [h * 0.05, h], [0.001, h]], T, 9).translate(x, y, z), cyl(x, y + h * 1.0, z, h * 0.055, h * 0.055, h * 0.08, S.gold, 7)];
// Cases, parcels, sacks, barrels
export const CASES = [S.leather, hue(S.leather, [0.42, 0.06, 0.045]), hue(S.leather, [0.05, 0.17, 0.14]), hue(S.leather, [0.62, 0.40, 0.17]), hue(S.leather, [0.05, 0.09, 0.24]), hue(S.leather, [0.60, 0.22, 0.12]), hue(S.leather, [0.33, 0.13, 0.26])];
// Sewn leather corners, buckled straps, luggage tags and a stamped ticket.
// The little cases on luggage racks share the same profile with fewer bevels.
export const suitcase = (x, y, z, w, h, d, i = 0, ry = 0, up = 1) => {
  const id=abs(round(i)), T=CASES[id%CASES.length], B=shade(T,.48), a=w/2, b=d/2;
  const small=w<1.15 && d<1.25, strap=min(.15,w*.11), hh=min(.19,h*.37), corner=min(.21,w*.13,d*.19);
  const G = [puff(0,h/2,0,w,h,d,T,small?2:4,12),box(0,h*.62,0,w*1.006,.04,d*1.012,S.brass)];
  for (const e of [-1,1]) {
    const X=e*w*.285;
    G.push(box(X,h*.5,0,strap,h*1.035,d*1.03,B),box(X,h*.62,b*1.04,strap*1.4,hh,.056,S.brass));
    if (!small) G.push(box(X,h*.62,b*1.04+.032,strap*.95,hh*.62,.023,B),
      box(X,h*.62,b*1.04+.048,strap*.31,hh*.54,.019,S.gold));
    for(const f of [-1,1]) {
      for(const v of [0,1]) G.push(box(e*a*.936,v*h+(.5-v)*hh,f*b*.93,corner,hh,corner,S.brass));
    }
  }
  const grip=min(w*.19,.37);
  G.push(cord([[-grip,h*.58,b],[-grip*.87,h*.58,b+.147],[grip*.87,h*.58,b+.147],[grip,h*.58,b]],.036,B,5));
  if(!small) {
    const tag=min(.55,w*.32), X=-w*.035, Z=-d*.17, ink=[S.rose,S.sky,S.cherry,S.mint][id%4];
    const sticker = [box(0,0,0,tag,.016,tag*.71,S.paper),box(0,.014,-tag*.177,tag*.91,.012,tag*.13,ink),
      box(-tag*.12,.013,tag*.083,tag*.53,.012,tag*.07,S.mahogany),box(-tag*.18,.013,tag*.19,tag*.41,.012,tag*.057,S.mahogany),
      cyl(tag*.295,.015,tag*.121,tag*.127,tag*.127,.021,ink,7)];
    G.push(...at(sticker,X,h+.015,Z,(.5-hash(id))*.8),moved(box(0,0,0,.13,.19,.021,S.cream),grip*.75,h*.40,b+.075,0,0,.35));
  }
  return at(G,x,y,z,ry);
};
export const RIB = [S.cherry, S.sky, S.sun, S.mint, S.rose, S.plum];
export const parcel = (x, y, z, w, h, d, i = 0, ry = 0) => {
  const r=RIB[abs(round(i))%6], T=i%3?S.tan:S.paper;
  const G=[puff(0,h/2,0,w,h,d,T,3,14),box(0,h/2,0,w*1.015,h*1.02,.09,r),
    box(0,h/2,0,.09,h*1.02,d*1.015,r),moved(hoop(.11,.035,r,8,4),.1,h+.07,0,.5),
    moved(hoop(.11,.035,r,8,4),-.1,h+.07,0,-.5),box(w*.28,h*.65,d/2+.01,.2,.15,.01,S.cream)];
  if(w>1.15 && d>.88) {
    const a=min(.5,w*.28), X=w*.241;
    G.push(box(X,h+.009,d*.24,a,.02,a*.61,S.paper),
      box(X-.07,h+.024,d*.24,a*.4,.012,.02,S.mahogany),
      box(X-.08,h+.024,d*.24+.056,a*.3,.012,.018,S.mahogany),
      box(X+a*.31,h+.024,d*.24-.047,a*.24,.012,a*.25,S.cherry),
      cyl(-w*.22,h+.026,.01,.125,.11,.026,S.cherry,8));
  }
  return at(G,x,y,z,ry);
};
export const sack = (x, y, z, r, T = S.linen, ry = 0) => at([puff(0, r * 0.75, 0, r * 2, r * 1.7, r * 1.7, T, 4, 3), turned([[r * 0.42, 0], [r * 0.22, r * 0.25], [r * 0.5, r * 0.6], [r * 0.34, r * 0.55]], T, 9).translate(0, r * 1.45, 0), moved(hoop(r * 0.25, r * 0.05, S.cherry, 9, 4), 0, r * 1.7, 0, 0, PI / 2), box(0, r * 0.8, r * 0.86, r * 0.7, r * 0.5, 0.03, S.cherry)], x, y, z, ry);
export const barrel = (x, y, z, r, h, T = S.oak) => [turned([[r * 0.82, 0], [r, h * 0.35], [r, h * 0.65], [r * 0.82, h], [0.001, h * 0.97]], T, 14).translate(x, y, z), ...[0.14, 0.4, 0.62, 0.86].map(u => moved(hoop(r * (u > 0.3 && u < 0.7 ? 1.0 : 0.9), 0.03, S.iron, 16, 4), x, y + h * u, z, 0, PI / 2))];
export const basket = (x, y, z, r, h) => [turned([[r * 0.75, 0], [r, h], [r * 0.9, h], [r * 0.7, 0.05]], S.hemp, 12).translate(x, y, z), moved(hoop(r, 0.045, S.hemp, 14, 5), x, y + h, z, 0, PI / 2)];
export const clock = (x, y, z, r, ry = 0, T = S.brass) => at([cyl(0, 0, 0, r, r, 0.08, S.cream, 20).rotateX(PI / 2), hoop(r, r * 0.12, T, 22, 5), box(0, r * 0.28, 0.06, 0.035, r * 0.6, 0.02, S.black), moved(box(r * 0.2, 0, 0.06, r * 0.45, 0.04, 0.02, S.black), 0, 0, 0, 0, 0, 0.5), ...Array.from({ length: 12 }, (_, i) => box(cos(i * PI / 6) * r * 0.8, sin(i * PI / 6) * r * 0.8, 0.05, 0.04, 0.04, 0.02, S.black))], x, y, z, ry);
const PICS = [S.sky, S.sun, S.rose, S.mint, S.plum, S.teal];
export const picture = (x, y, z, w, h, i, ry = 0) => { const T = PICS[abs(i) % 6], G = [box(0, 0, 0.03, w, h, 0.05, S.gold), box(0, 0, 0.05, w * 0.84, h * 0.82, 0.04, T), box(0, -h * 0.28, 0.062, w * 0.84, h * 0.26, 0.03, shade(T, 0.4))]; const k = i % 4; if (k === 0) G.push(tint(new ConeGeometry(w * 0.26, h * 0.5, 3).scale(1, 1, 0.1).translate(-w * 0.1, -h * 0.02, 0.09), S.snow), tint(new ConeGeometry(w * 0.18, h * 0.36, 3).scale(1, 1, 0.1).translate(w * 0.2, -h * 0.08, 0.1), S.white)); else if (k === 1) G.push(tint(new SphereGeometry(h * 0.15, 10, 6).scale(1, 1, 0.2).translate(w * 0.12, h * 0.12, 0.08), S.sun)); else if (k === 2) G.push(puff(0, -h * 0.05, 0.09, w * 0.34, h * 0.5, 0.05, S.white, 3, 2.5), box(0, h * 0.2, 0.1, w * 0.3, h * 0.1, 0.05, S.cherry)); else for (const e of [-1, 0, 1]) G.push(box(e * w * 0.2, -h * 0.1, 0.09, w * 0.05, h * (0.4 + 0.1 * e), 0.03, S.pine)); return at(G, x, y, z, ry); };
export const teddy = (x, y, z, k, T = S.ochre, ry = 0) => at([puff(0, 0.38, 0, 0.55, 0.6, 0.45, T, 4, 2.4), puff(0, 0.86, 0.02, 0.5, 0.44, 0.44, T, 4, 2.4), puff(0, 0.80, 0.22, 0.2, 0.16, 0.14, S.linen, 3, 2.2), ball(0, 0.85, 0.30, 0.035, S.black, 6), ball(-0.1, 0.92, 0.215, 0.035, S.black, 6), ball(0.1, 0.92, 0.215, 0.035, S.black, 6), ...[-1, 1].flatMap(e => [ball(e * 0.2, 1.06, 0, 0.1, T, 7), moved(puff(0, 0, 0, 0.17, 0.42, 0.17, T, 3, 2.4), e * 0.32, 0.5, 0.08, 0, -0.5, e * 0.6), moved(puff(0, 0, 0, 0.2, 0.2, 0.45, T, 3, 2.4), e * 0.17, 0.12, 0.28, e * 0.25)]), box(0, 0.63, 0.2, 0.3, 0.1, 0.06, S.cherry)], x, y, z, ry, k);
export const books = (x, y, z, w, h, d, ry = 0) => at([box(0, h / 2, 0, w, h, d, S.books)], x, y, z, ry);
export const pine = (x, y, z, h, snowy = true, n = 7) => { const G = [cyl(x, y + h * 0.08, z, h * 0.05, h * 0.05, h * 0.16, S.walnut, 5)]; for (let i = 0; i < 3; i++) { const r = h * (0.30 - i * 0.075), yy = y + h * (0.28 + i * 0.24); G.push(tint(new ConeGeometry(r, h * 0.36, n).rotateY(i).translate(x, yy, z), S.jungle)); if (snowy) G.push(tint(new ConeGeometry(r * 0.72, h * 0.23, n).rotateY(i).translate(x, yy + h * 0.075, z), S.snow)); } return G; };
export const house = (x, y, z, k, i, ry = 0, snowy = true) => { const T = [S.rose, S.sun, S.sky, S.mint, S.cream, S.cherry][abs(i) % 6], w = 1.1, d = 0.95, h = 0.9; const roof = cut([[-w * 0.64, 0], [0, 0.72], [w * 0.64, 0]], d * 1.18, snowy ? S.snow : S.cherry).translate(0, h, -d * 0.59); const G = [box(0, h / 2, 0, w, h, d, T), cut([[-w / 2, 0], [0, 0.58], [w / 2, 0]], d, T).translate(0, h, -d / 2), roof, box(0, 0.27, d / 2 + 0.01, 0.26, 0.5, 0.04, S.walnut), box(0.28, h + 0.62, -0.1, 0.16, 0.5, 0.16, S.brick), puff(0.28, h + 0.9, -0.1, 0.24, 0.12, 0.24, S.snow, 2, 3)]; for (const e of [-1, 1]) { G.push(box(e * 0.34, 0.52, d / 2 + 0.01, 0.2, 0.26, 0.03, S.bulb), box(e * (w / 2 + 0.01), 0.52, 0.1, 0.03, 0.26, 0.3, S.bulb)); } G.push(ball(0, h + 0.25, d / 2 + 0.01, 0.09, S.bulb, 7)); return at(G, x, y, z, ry, k); };
export const bunting = (a, b, sag, n, Ts = [S.cherry, S.sun, S.sky, S.mint, S.rose]) => { const G = [wire(a, b, 0.018, S.hemp, sag, 10)]; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = mix(a[0], b[0], u), y = mix(a[1], b[1], u) - 4 * sag * u * (1 - u), z = mix(a[2], b[2], u), ry = atan2(b[0] - a[0], b[2] - a[2]) + PI / 2; const f = cut([[-0.16, 0], [0.16, 0], [0, -0.36]], 0.02, Ts[i % Ts.length]); G.push(moved(f, x, y, z, ry)); } return G; };
export const fairy = (a, b, sag, n, Ts = [S.bulb]) => { const G = [wire(a, b, 0.012, S.black, sag, 10)]; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; G.push(ball(mix(a[0], b[0], u), mix(a[1], b[1], u) - 4 * sag * u * (1 - u) - 0.06, mix(a[2], b[2], u), 0.055, Ts[i % Ts.length], 5)); } return G; };
export const stove = (x, y, z, k = 1, ry = 0) => at([turned([[0.55, 0.32], [0.66, 0.5], [0.70, 0.9], [0.62, 1.35], [0.48, 1.55], [0.3, 1.66], [0.001, 1.66]], S.iron, 20), cyl(0, 0.3, 0, 0.62, 0.62, 0.09, S.iron, 20), ...[0, 1, 2, 3].map(i => cord([[cos(i * PI / 2 + 0.8) * 0.45, 0.3, sin(i * PI / 2 + 0.8) * 0.45], [cos(i * PI / 2 + 0.8) * 0.62, 0.16, sin(i * PI / 2 + 0.8) * 0.62], [cos(i * PI / 2 + 0.8) * 0.68, 0, sin(i * PI / 2 + 0.8) * 0.68]], 0.055, S.brass, 6)), cut(arch(0.25, 0.62, 0.92, 8), 0.06, S.ember).translate(0, 0, 0.62), cord(arch(0.27, 0.6, 0.92, 8).map(p => [p[0], p[1], 0.69]), 0.035, S.brass, 5), ...[-0.12, 0, 0.12].map(e => cyl(e, 0.88, 0.71, 0.016, 0.016, 0.5, S.iron, 4)), moved(hoop(0.71, 0.035, S.brass, 24, 5), 0, 1.0, 0, 0, PI / 2), moved(hoop(0.52, 0.03, S.brass, 20, 5), 0, 1.52, 0, 0, PI / 2), box(0, 0.42, 0.75, 0.6, 0.05, 0.3, S.brass)], x, y, z, ry, k);
export const kettle = (x, y, z, r, T = S.copper) => teapot(x, y, z, r, T, 0.7).concat(moved(hoop(r * 0.75, r * 0.06, S.brass, 12, 4, PI), x, y + r * 1.3, z, 0.7));
export const coal = (x, y, z, w, h, d, n) => Array.from({ length: n }, (_, i) => { const a = hash(i, x) * TAU, q = hash(i, 5) ** 0.6, k = 0.16 + 0.2 * hash(i, 9); return moved(puff(0, 0, 0, k * 1.3, k, k * 1.1, S.coal, 1, 5), x + cos(a) * q * w / 2, y + h * (1 - q) * (0.6 + 0.4 * hash(i, 3)), z + sin(a) * q * d / 2, a, a * 2); });
export const chair = (x, y, z, T, ry = 0, k = 1) => at([puff(0, 0.52, 0, 0.95, 0.3, 0.9, T, 4, 5), puff(0, 1.0, -0.40, 0.95, 1.1, 0.24, T, 4, 4), ...[-1, 1].flatMap(e => [puff(e * 0.5, 0.72, 0, 0.2, 0.24, 0.9, T, 3, 3), cyl(e * 0.36, 0.18, 0.32, 0.05, 0.035, 0.36, S.walnut, 6), cyl(e * 0.36, 0.18, -0.32, 0.05, 0.035, 0.36, S.walnut, 6)]), cord([[-0.44, 1.45, -0.38], [0, 1.66, -0.38], [0.44, 1.45, -0.38]], 0.04, S.gold, 5)], x, y, z, ry, k);

// Snow lying along an edge: a lumpy drift from z0 to z1 at x, y; side = which way is out (it hangs over there), w how wide, h how high
export function drift(x, y, z0, z1, side, w, h, T, seed = 0, step = 0.5, sides = 7) { const V = [], N = [], I = [], L = z1 - z0, n = max(3, round(L / step)), noise = (a, s) => { const i = Math.floor(a), f = a - i, k = f * f * (3 - 2 * f); return hash(i, s) * (1 - k) + hash(i + 1, s) * k; };
  for (let i = 0; i <= n; i++) { const u = i / n, z = z0 + u * L, q = noise(z * 0.55, seed), r = noise(z * 1.7 + 9, seed + 1), end = Math.sqrt(max(0, 1 - abs(u * 2 - 1) ** 6)), gap = min(1, max(0.0, (q - 0.16) * 6)), e = end * gap, H = h * (0.45 + 0.8 * q + 0.35 * r) * e, W = w * (0.5 + 0.75 * q + 0.25 * r) * (0.4 + 0.6 * e), hang = 0.34 * (0.35 + r) * e; for (let j = 0; j <= sides; j++) { const a = j / sides, c = cos(a * PI), s = sin(a * PI); const px = c * W, py = (s ** 0.8) * H - (c > 0 ? hang * c * c * 1.5 : 0); V.push(x + side * (px * (c > 0 ? 0.42 : 1)), y + py - 0.02, z); } }
  const m = sides + 1; for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { const a = i * m + j, b = a + m; if (side > 0) I.push(a, b + 1, b, a, a + 1, b + 1); else I.push(a, b, b + 1, a, b + 1, a + 1); }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(V, 3)); g.setIndex(I); g.computeVertexNormals(); const nn = g.attributes.normal; let up = 0; for (let i = 0; i < nn.count; i += m) up += nn.getY(i + (sides >> 1)); if (up < 0) { const e = g.index.array; for (let i = 0; i < e.length; i += 3) { const q = e[i]; e[i] = e[i + 1]; e[i + 1] = q; } g.computeVertexNormals(); } return tint(g, T); }
