// The same thing for far away: corners closer together than `cell` metres become one, and what folds up to nothing goes. Colour, stuff and bone keep apart, so nothing bleeds.
// Instanced attributes are shared with the fine one, so a mesh can change its geometry from one frame to the next.
import { Group, BufferGeometry, BufferAttribute, InterleavedBuffer, InterleavedBufferAttribute } from '../lib.js';
const TEXT = 4;
export function thin(g, cell, { split = 1, keys = ['aux', 'bone', 'fin', 'part'] } = {}) {
  const A = g.attributes, P = A.position, N = A.normal, C = A.color, R = A.root, I = g.index, n = P.count, own = Object.entries(A).filter(([, a]) => !a.isInstancedBufferAttribute), tags = keys.map(k => A[k]).filter(a => a && !a.isInstancedBufferAttribute), ids = new Map(), to = new Int32Array(n), first = [], f = Math.floor;
  let ha = 0, hb = 0; const mix = v => { v |= 0; ha = Math.imul(ha ^ v, 0x9E3779B1); ha ^= ha >>> 15; hb = Math.imul(hb ^ v, 0x85EBCA6B) + 0x1657 | 0; hb ^= hb >>> 13; }, key = () => (ha >>> 0) * 2097152 + (hb >>> 11);
  for (let i = 0; i < n; i++) {
    ha = 7; hb = 11; mix(f((P.getX(i) + (R ? R.getX(i) : 0)) / cell + 0.013)); mix(f((P.getY(i) + (R ? R.getY(i) : 0)) / cell + 0.013)); mix(f((P.getZ(i) + (R ? R.getZ(i) : 0)) / cell + 0.013));
    if (N && split) mix((N.getY(i) > 0 ? 1 : 0) + (split > 1 ? (N.getX(i) > 0 ? 2 : 0) + (N.getZ(i) > 0 ? 4 : 0) : 0)); if (C) { mix(f(C.getX(i) * TEXT)); mix(f(C.getY(i) * TEXT)); mix(f(C.getZ(i) * TEXT)); } for (const t of tags) mix(f(t.getX(i) + 0.5));
    const k = key(); let j = ids.get(k); if (j === undefined) { ids.set(k, j = first.length); first.push(i); } to[i] = j;
  }
  const L = I ? I.count : n, idx = [], seen = new Set(); for (let i = 0; i < L; i += 3) { const a = to[I ? I.getX(i) : i], b = to[I ? I.getX(i + 1) : i + 1], c = to[I ? I.getX(i + 2) : i + 2]; if (a === b || b === c || a === c) continue; const m = Math.min(a, b, c), u = m === a ? b : m === b ? c : a, v = m === a ? c : m === b ? a : b, q = (m * 131072 + u) * 131072 + v; if (first.length < 131072) { if (m < 262144 && seen.has(q)) continue; seen.add(q); } idx.push(a, b, c); }
  const o = new BufferGeometry(); for (const [k, a] of own) { const s = a.itemSize, B = new a.array.constructor(first.length * s); if (a.isInterleavedBufferAttribute) { for (let j = 0; j < first.length; j++) for (let e = 0; e < s; e++) B[j * s + e] = a.getComponent(first[j], e); } else for (let j = 0; j < first.length; j++) for (let e = 0; e < s; e++) B[j * s + e] = a.array[first[j] * s + e]; o.setAttribute(k, new BufferAttribute(B, s, a.normalized)); }
  for (const [k, a] of Object.entries(A)) if (a.isInstancedBufferAttribute) o.setAttribute(k, a);
  o.setIndex(new BufferAttribute(first.length > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1)); o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox; return o;
}
// A mesh with a fine and a thin shape: call far(true) when nothing of it is near
// (the thin shape is made later, one per call of work(), so that nobody waits for it at load; until then the fine one stands in)
const jobs = [], made = []; export const clear = () => { jobs.length = 0; for (const g of made) g.dispose(); made.length = 0; }; export const work = () => { const j = jobs.shift(); if (j) j(); return jobs.length; };
// a finer shape for a mesh that has begun with a coarse one
export const later = (mesh, grow) => jobs.push(() => { const a = mesh.geometry, b = grow(), A = a.attributes; if (!b) return; for (const k in A) if (A[k].isInstancedBufferAttribute) b.setAttribute(k, A[k]); b.boundingSphere ||= a.boundingSphere; made.push(b); mesh.geometry = b; });
export function twoWay(mesh, cell, opt) { const a = mesh.geometry; let b = null; jobs.push(() => { b = thin(a, cell, opt); made.push(a, b); }); return on => { const g = on && b || a; if (mesh.geometry !== g) mesh.geometry = g; }; }
// The mesh starts with a shape that is good enough; the finest one is made after the start, and shown while far(false)
export function twoFold(mesh, grow) { const a = mesh.geometry; let b = null; jobs.push(() => { b = grow(); made.push(a, b); }); return on => { const g = on ? a : b || a; if (mesh.geometry !== g) mesh.geometry = g; }; }

// What is hidden needs no matrices: a hidden group is passed over with everything in it, and is put right the moment it shows again
const asleep = Group.prototype.updateMatrixWorld; function lazily(force) { if (this.visible) asleep.call(this, force); else if (force) this.matrixWorldNeedsUpdate = true; }
export const doze = root => root.traverse(o => { if (o.type === 'Group' && o.children.length && !o.isLOD) o.updateMatrixWorld = lazily; });

// Still things take less memory: directions, colours and stuffs as half floats in one buffer (where the browser has them), and no second copy in the page once the graphics chip has them.
// Only for shapes nobody reads or changes later. After a lost graphics context they cannot come back by themselves: view.js opens the page anew then.
export function settle(root) {
  if (!root) return 0; const seen = new Set(), H = globalThis.Float16Array, let_ = function () { this.array = new this.array.constructor(0); }; let freed = 0;
  root.traverse(o => { if (o.isSkinnedMesh) return; for (const g of new Set([o.geometry, ...(Array.isArray(o.userData.L) ? o.userData.L : [])])) if (g?.isBufferGeometry && !seen.has(g) && !g.morphAttributes.position) one(g); });
  function one(g) { seen.add(g); if (!g.boundingSphere) g.computeBoundingSphere(); const A = g.attributes, still = a => a && !a.isInterleavedBufferAttribute && !a.isInstancedBufferAttribute && a.usage === 35044 && a.array.length;
    const list = ['normal', 'color', 'finish'].filter(k => still(A[k]) && A[k].itemSize === 3 && A[k].array instanceof Float32Array); if (H && list.length && A.position.count > 200) { const n = A.position.count, w = Math.ceil(list.length * 3 / 2) * 2, B = new H(n * w); list.forEach((k, j) => { const a = A[k].array; for (let i = 0, p = j * 3, q = 0; i < n; i++, p += w, q += 3) { B[p] = a[q]; B[p + 1] = a[q + 1]; B[p + 2] = a[q + 2]; } }); const D = new InterleavedBuffer(B, w); D.onUpload(let_); freed += B.byteLength; list.forEach((k, j) => g.setAttribute(k, new InterleavedBufferAttribute(D, 3, j * 3))); }
    for (const a of [...Object.values(g.attributes), g.index]) if (still(a)) { freed += a.array.byteLength; a.onUpload(let_); } }
  return freed;
}
