// Thimble Bay, the very small: whole worlds inside things. Each one stands at its real place in its real size and is drawn only while he is near and small.
import { Group } from '../lib.js';
import { clock, G1, U } from './mini.js';
import { pinball } from './pinball.js';
import { jukebox, neon, clockwork } from './jukebox.js';
import { ear, drains, lantern, kiosk, dome, vend } from './small.js';
import { EARP } from './foes.js';
import { gutter } from './gutter.js';
const { max, min, abs, hypot } = Math;
export const LOOKS_IN = { pinball, jukebox, neon, clock: clockwork, ear, drain: drains, lantern, kiosk, dome, vend };
const alias = P => { const q = ((P.look || '') + ' ' + (P.id || '')).toLowerCase(); return q.includes('yard') ? null : q.includes('kiosk') ? 'kiosk' : q.includes('pin') ? 'pinball' : q.includes('juke') ? 'jukebox' : /neon|sign|tube/.test(q) ? 'neon' : /clock/.test(q) ? 'clock' : /dome|snow|globe/.test(q) ? 'dome' : /drain|sewer/.test(q) ? 'drain' : /lantern|flame|wick|lamp/.test(q) ? 'lantern' : /vend/.test(q) ? 'vend' : /ear/.test(q) ? 'ear' : null; };
const kind0 = d => d.kind !== 'drain' && d.kind !== 'neon';
export function growPockets(scene, paint, parts, { touch = false } = {}) {
  const root = new Group(); root.name = 'pockets'; scene.add(root); const dens = [], info = { rooms: {} };
  for (const P0 of parts.pockets || []) { const P = P0.id === 'ear' ? { ...P0, ...EARP } : P0; const kind = alias(P), make = LOOKS_IN[kind]; if (!make) continue; const mine = l => (l || []).filter(q => q.pocket ? q.pocket === P.id : abs(q.x - P.x) < P.w / 2 + 0.3 && abs(q.s - P.s) < P.d / 2 + 0.3 && (q.y ?? 0) > P.y0 - 0.5 && (q.y ?? 0) < P.y1 + 0.5), decks = (parts.decks || []).filter(d => d.pocket === P.id);
    const near = { decks, walls: (parts.walls || []).filter(d => d.pocket === P.id), flippers: mine(parts.flippers), bumpers: mine(parts.bumpers), targets: mine(parts.targets), busy: () => false, hitTarget: (p, i) => { const q = near.targets[i]; return !!(q && p.targets?.has?.(q.id)); }, dress: (d, loc, st) => {} };
    const d = make(P, near, parts, touch); d.id = P.id; d.kind = kind; root.add(d.root); d.root.updateMatrixWorld(true); dens.push(d); info.rooms[P.id] = d.cost; }
  const T0 = { on: 0 }; let T = 0; const street = parts.decks?.length ? gutter(root, parts, touch) : null; if (street) info.street = street.cost;
  const api = { root, info, dens, blockers: [], inside: null,
    on(e, p, a) { const q = typeof e === 'string' ? { n: e, id: a?.id ?? a } : e; for (const d of dens) if (d.root.visible && d.on) d.on(q, p); }, // not needed: the machines read p.bumpT, p.targets, p.flip9, p.arc by themselves,
    light(p) { const d = api.inside; return d ? { id: d.id, k: 1, ...d.look } : null; },
    frame(p, cam, dt) { dt = min(dt || 0, 0.1); T = p.t ?? T + dt; clock.value = T; const small = (p.size ?? 1) < 0.5, pid = typeof p.pocket === 'string' ? p.pocket : p.pocket?.id; api.inside = null; for (const d of dens) { const P = d.P, far = max(abs(p.x - P.x) - P.w / 2, abs(p.s - P.s) - P.d / 2, 0), on = small && (pid ? pid === d.id : !P.fight && kind0(d) && far < 2.5 && p.y > P.y0 - 3 && p.y < P.y1 + 3); d.root.visible = on; const ins = pid === d.id && small; if (ins) api.inside = d; if (d.shell) for (const m of d.shell) m.visible = ins; if (on) { if (d.dust) d.dust.material.uniforms.uH.value = 700; d.frame(p, cam, dt, T); } } if (street) street.frame(p, cam, dt, T); } };
  return api; }
