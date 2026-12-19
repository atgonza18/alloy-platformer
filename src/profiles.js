// Player profiles: up to four save slots, each with its own progress, finish and unfinished runs.
// A profile is kept in the browser's storage, and, when the page is opened by someone signed in who may save
// (the owner and the people they invite), also in their private space of the artifact's database, so it follows them
// from one device to the next. Everything here is written to survive either store being missing.
const KEY = 'alloy-profiles';
export const MAX_PROFILES = 4;
const LEVELS = [1, 2, 3];
const now = () => Date.now();
const rid = () => 'p' + now().toString(36) + Math.random().toString(36).slice(2, 8);
const num = (v, d = 0) => (typeof v === 'number' && isFinite(v) ? v : d);
const int = (v, a, b, d = a) => { v = Math.round(num(v, d)); return v < a ? a : v > b ? b : v; };
export const cleanName = (s) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12);

// Anything read back from storage or the database is checked field by field before the game uses it.
function fixRun(r) {
  if (!r || typeof r !== 'object') return null;
  const cores = Array.isArray(r.cores) ? [...new Set(r.cores.map(v => int(v, 0, 11)))].slice(0, 12) : [];
  const forms = Array.isArray(r.forms) ? [...new Set(r.forms.map(v => int(v, 0, 9)))].slice(0, 8) : [];
  return { cp: int(r.cp, 0, 40), cores, forms, mass: int(r.mass, 0, 100), time: Math.max(0, num(r.time)), deaths: int(r.deaths, 0, 99999), hits: int(r.hits, 0, 99999), pow: !!r.pow, fin: !!r.fin, plate: !!r.plate, t: num(r.t) };
}
function fix(p) {
  if (!p || typeof p !== 'object' || typeof p.id !== 'string' || !/^[a-z0-9]{4,40}$/i.test(p.id)) return null;
  const o = { id: p.id, name: cleanName(p.name) || 'Alloy', created: num(p.created, now()), updated: num(p.updated, 0), skin: int(p.skin, 0, 4), at: int(p.at, 0, 3, 1), done: {}, best: {}, cores: {}, secrets: [], damascus: !!p.damascus, runs: {}, seen: {} };
  for (const n of LEVELS) {
    if (p.done && p.done[n]) o.done[n] = true;
    const b = p.best && num(p.best[n]); if (b > 0) o.best[n] = b;
    const c = p.cores && p.cores[n]; if (Array.isArray(c) && c.length) o.cores[n] = [...new Set(c.map(v => int(v, 0, 11)))].sort((a, b2) => a - b2).slice(0, 12);
    const r = p.runs && fixRun(p.runs[n]); if (r) o.runs[n] = r;
    if (p.seen && p.seen[n]) o.seen[n] = true;
  }
  if (p.seen && p.seen.hall) o.seen.hall = true;
  if (p.seen && p.seen.tips) o.seen.tips = true;
  if (Array.isArray(p.secrets)) o.secrets = [...new Set(p.secrets.filter(s => typeof s === 'string' && /^[a-z0-9]{1,24}$/.test(s)))].slice(0, 60);
  return o;
}
// Two copies of one profile (this device's and the account's): nothing earned is ever lost, and the newer copy decides the rest.
function merge(a, b) {
  const nw = b.updated > a.updated ? b : a, od = nw === a ? b : a;
  const o = fix(nw);
  for (const n of LEVELS) {
    if (od.done[n]) o.done[n] = true;
    if (od.best[n] > 0 && !(o.best[n] > 0 && o.best[n] <= od.best[n])) o.best[n] = od.best[n];
    if (od.cores[n]) o.cores[n] = [...new Set([...(o.cores[n] || []), ...od.cores[n]])].sort((x, y) => x - y);
    if (od.seen[n]) o.seen[n] = true;
  }
  if (od.seen.hall) o.seen.hall = true;
  if (od.seen.tips) o.seen.tips = true;
  o.secrets = [...new Set([...o.secrets, ...od.secrets])]; o.damascus = o.damascus || od.damascus; o.created = Math.min(a.created, b.created);
  return o;
}

export function createProfiles(store) {
  let data = { v: 1, active: null, list: [], gone: [] }, volatile = false;
  const listeners = new Set(), emit = (why) => { for (const f of listeners) { try { f(why); } catch (_) {} } };
  try {
    const raw = JSON.parse(store.get(KEY) || 'null');
    if (raw && Array.isArray(raw.list)) { data.list = raw.list.map(fix).filter(Boolean).slice(0, 12); data.active = typeof raw.active === 'string' ? raw.active : null; if (Array.isArray(raw.gone)) data.gone = raw.gone.filter(x => typeof x === 'string').slice(-40); }
  } catch (_) {}
  if (!data.list.some(p => p.id === data.active)) data.active = null;
  const persist = () => { if (!volatile) store.set(KEY, JSON.stringify(data)); };

  // ---- the account's copy
  const cloud = { state: 'off' };   // off: not available here · wait: asking · on: saving to the account · local: could not be reached or may not save
  let col = null, ready = false, writing = false, pushT = 0;
  const dirty = new Set(data.gone), sent = new Map(), tomb = new Set(data.gone);   // deleted profiles leave a marker, so another device does not bring them back
  const setCloud = (s) => { if (cloud.state !== s) { cloud.state = s; emit('cloud'); } };
  async function pump() {
    if (!ready || writing || volatile) return;
    const id = dirty.values().next().value; if (id === undefined) return;
    dirty.delete(id);
    const p = data.list.find(q => q.id === id), body = p ? JSON.parse(JSON.stringify(p)) : tomb.has(id) ? { id, gone: true, updated: now() } : null;
    if (!body) { pump(); return; }
    const js = JSON.stringify(body);
    if (sent.get(id) === js) { pump(); return; }   // nothing changed since the last write
    writing = true;
    try { await col.doc(id).set(body); sent.set(id, js); }
    catch (_) { ready = false; setCloud('local'); }   // refused or unreachable: stay on this device's copy and stop asking
    writing = false;
    if (ready && dirty.size) pump();
  }
  const queue = (id) => { if (volatile) return; dirty.add(id); if (!ready) return; clearTimeout(pushT); pushT = setTimeout(pump, 1500); };
  async function pull(tries) {
    let snap;
    try { snap = await col.get(); } catch (_) { setCloud('local'); return; }
    // a cached answer says nothing about what is really stored, so nothing is written until the server itself has answered
    if (!snap || !Array.isArray(snap.docs) || (snap.metadata && snap.metadata.fromCache)) { if (tries < 4) setTimeout(() => pull(tries + 1), 3000 * (tries + 1)); else setCloud('local'); return; }
    if (volatile) return;
    let changed = false;
    for (const d of snap.docs) {
      let raw = null; try { raw = d.data(); } catch (_) {}
      if (!raw || typeof raw.id !== 'string') continue;
      const i = data.list.findIndex(p => p.id === raw.id);
      if (raw.gone) { tomb.add(raw.id); sent.set(raw.id, ''); if (i >= 0) { data.list.splice(i, 1); if (data.active === raw.id) data.active = null; changed = true; } continue; }
      const r = fix(raw); if (!r) continue;
      sent.set(r.id, JSON.stringify(r));
      if (tomb.has(r.id)) { dirty.add(r.id); continue; }   // deleted here while the answer was on its way
      if (i < 0) { data.list.push(r); changed = true; }
      else { const m = merge(data.list[i], r), before = JSON.stringify(data.list[i]); Object.keys(data.list[i]).forEach(k => delete data.list[i][k]); Object.assign(data.list[i], m); if (JSON.stringify(m) !== before) changed = true; }
    }
    data.list.sort((a, b) => a.created - b.created);
    for (const p of data.list) dirty.add(p.id);
    ready = true; persist(); setCloud('on'); if (changed) emit('merge'); pump();
  }
  async function initCloud() {
    const c = typeof window !== 'undefined' ? window.claude : null;
    if (volatile || !c || typeof c.use !== 'function') return;
    setCloud('wait');
    try {
      const [db, user] = await Promise.all([c.use('db'), c.use('user')]);
      if (!db || !user) { setCloud('off'); return; }
      const uid = await user.id();
      if (!uid || typeof uid !== 'string') { setCloud('off'); return; }
      if ((await user.can('data.write')) === false) { setCloud('local'); return; }
      col = db.collection('data/users/' + uid);
      await pull(0);
    } catch (_) { setCloud(cloud.state === 'on' ? 'on' : 'local'); }
  }

  const api = {
    max: MAX_PROFILES, cloud,
    get list() { return data.list; },
    get active() { return data.list.find(p => p.id === data.active) || null; },
    get volatile() { return volatile; },
    onChange(f) { listeners.add(f); },
    // the first profile made on a device takes over what was earned there before profiles existed
    create(name) {
      const p = fix({ id: rid(), name, created: now(), updated: now() });
      if (!data.list.length && !volatile && store.get('alloy-legacy') !== '1') {
        const keys = { 1: 'alloy2-best', 2: 'alloy2-best-l2', 3: 'alloy2-best-l3' };
        for (const n of LEVELS) { const b = parseFloat(store.get(keys[n]) || ''); if (b > 0) { p.best[n] = b; p.done[n] = true; } }
        p.secrets = (store.get('alloy-secrets') || '').split(',').filter(s => /^[a-z0-9]{1,24}$/.test(s));
        p.damascus = store.get('alloy-damascus') === '1'; p.skin = int(parseInt(store.get('alloy-skin') || '0'), 0, 4);
        if (p.done[1]) p.at = 0;
        p.legacy = p.done[1] || p.secrets.length > 0;
        store.set('alloy-legacy', '1');
      }
      data.list.push(p); data.active = p.id; persist(); queue(p.id); emit('list'); return p;
    },
    select(id) { if (data.list.some(p => p.id === id)) { data.active = id; persist(); emit('active'); } return api.active; },
    remove(id) {
      const i = data.list.findIndex(p => p.id === id); if (i < 0) return;
      data.list.splice(i, 1); if (data.active === id) data.active = null; tomb.add(id); if (!data.gone.includes(id)) data.gone.push(id); persist(); queue(id); emit('list');
    },
    rename(p, name) { const n = cleanName(name); if (n) { p.name = n; api.touch(p); emit('list'); } },
    // call after changing anything on a profile
    touch(p) { if (!p) return; p.updated = now(); persist(); queue(p.id); },
    flush() { persist(); clearTimeout(pushT); pump(); },
    // a throw-away profile that is never stored (used when a sector is opened directly by its address, for testing)
    guest(o = {}) { volatile = true; const p = fix({ id: 'guest0', name: 'Guest', created: now(), updated: now(), ...o }); data = { v: 1, active: p.id, list: [p], gone: [] }; return p; },
    initCloud,
  };
  return api;
}
