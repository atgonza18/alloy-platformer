// The one rule of the Velvet Theatre: a real lamp throws a real shadow. Everything that stands on the silk is worked out here,
// the same way for the engine, for the picture and for the checks. Plain numbers, no graphics. x sideways, s forward, y up.
//   screen {id, name, x, s, y, yaw, w, h, lamp, area, floor?}   x, s, y: middle of its lower edge. u runs along it, v up from its foot.
//   lamp   {id, x, s, y, needs?, rail?: [[x, s, y]..]}           a point of light. On when its need is met. rail: places it can be moved to.
//   cast   {id, screen, kind, x, s, y, rail?: [[x, s, y]..], spin?, parts: [{id, u0, u1, v0, v1, kind}]}
//          a real thing cut from a flat board, standing parallel to the screen. Parts are measured on the board from x, s, y:
//          u along the screen, v up. A part's top (v1) can be stood on in the shadow; kind 'ghost' = only dark, never solid;
//          kind 'wall' = also stops him sideways. spin: turns about its x, s, y (rad/s) and its parts are the four ends of a cross: {r, w}.
const { sin, cos, max, min, PI } = Math;
export const alongU = q => [cos(q.yaw || 0), sin(q.yaw || 0)], facing = q => [sin(q.yaw || 0), -cos(q.yaw || 0)]; // facing: out of the silk, towards lamp and player (yaw 0 looks back at s = 0)
export const depthOf = (q, x, s) => { const [nx, ns] = facing(q); return (x - q.x) * nx + (s - q.s) * ns; };            // how far in front of the silk
export const flatOf = (q, x, s, y) => { const [ux, us] = alongU(q); return [(x - q.x) * ux + (s - q.s) * us, y - q.y]; }; // straight onto it
export const worldOf = (q, u, v, out = 0) => { const [ux, us] = alongU(q), [nx, ns] = facing(q); return [q.x + ux * u + nx * out, q.s + us * u + ns * out, q.y + v]; };
// Where the lamp at l throws the point: [u, v, k]. k = how many times larger than life. null when the point is not between lamp and silk.
export function throwOn(q, l, x, s, y) { const L = depthOf(q, l.x, l.s), P = depthOf(q, x, s); if (L < 0.5 || P >= L - 0.4 || P < -0.05) return null; const k = L / (L - P), [lu, lv] = flatOf(q, l.x, l.s, l.y), [pu, pv] = flatOf(q, x, s, y); return [lu + (pu - lu) * k, lv + (pv - lv) * k, k]; }
// The shadow of a board: list of {id, u, v, w, h, kind, k, part, cast}; u = middle, v = top, h = thickness downwards. at = where the board stands now {x, s, y}, a = its turning angle.
export function shadeOf(q, l, c, at = c, a = 0, out = []) {
  const t = throwOn(q, l, at.x, at.s, at.y); if (!t) return out; const [u, v, k] = t;
  c.parts.forEach((p, i) => { if (c.spin) { const b = a + (p.a ?? i * 2 * PI / c.parts.length), w = (p.w || 2) * k, h = (p.t || 0.22) * k; out.push({ id: c.id + ':' + (p.id ?? i), u: u + p.r * k * cos(b), v: v + p.r * k * sin(b), w, h, kind: p.kind || 'vane', k, part: p, cast: c }); return; }
    const w = (p.u1 - p.u0) * k, h = (p.v1 - (p.v0 || 0)) * k; out.push({ id: c.id + ':' + (p.id ?? i), u: u + (p.u0 + p.u1) / 2 * k, v: v + p.v1 * k, w, h, kind: p.kind || 'roof', k, part: p, cast: c }); }); return out;
}
// His own shadow: where he would land on the silk if he stepped in now, and how big he would be there. null: his shadow misses it.
export const SMALL = 1, GIANT = 2.6;
export function shadowOfKiln(q, l, x, s, y) { const t = throwOn(q, l, x, s, y); if (!t || t[2] > 6) return null; const k = max(SMALL, min(GIANT, t[2])), v = max(0, t[1]); return Math.abs(t[0]) > q.w / 2 - 0.45 * k || v > q.h - 0.6 * k ? null : { u: t[0], v, k }; }
