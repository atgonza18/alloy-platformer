// Runs a level that keeps its own world (Midnight Orchard, The Foldworks) inside the game's own frame:
// the same camera, readouts, buttons, pause and result screens as every other level.
import { routeMeter } from './route-meter.js';
import { freeCam } from './freecam.js';
import * as lib from './lib.js';
import { Lux } from './lux.js';
import { BayBudget, readyToPresent } from './bay/budget.js';
import { createQuest, createThread } from './quest.js';
import { createMap } from './map.js';
export async function openShell(host, cfg) {
  const { renderer, canvas, sfx, touch, calm, pad, PAD, stick, cam, show, hint, banner, axes, keyboardAxes, padMenu, coreRow, fmtTime } = host, $ = id => document.getElementById(id), body = document.body.classList;
  const rig = freeCam(host); rig.reset(); const P = cfg.parts, view = await cfg.createView({ ...host, rig, parts: P }), total = P.drops.length;
  const keep = { exposure: renderer.toneMappingExposure, track: sfx.trackWant, body: document.body.className, html: {} };
  const swap = (id, html) => { const e = $(id); if (!(id in keep.html)) keep.html[id] = e.innerHTML; e.innerHTML = html; }, put = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
  const O = { active: true, paused: false, view, rig }, keys = {}, cleanup = []; let last = 0, acc = 0, stop = 0, usePad = !!host.usingPad(), budget = 1, sum = 0, cnt = 0, slowN = 0, winT = 0, ended = false, stamp = '', wantUp = false, lookId = null, lx = 0, ly = 0, forward = 0, clock = '', cineOn = false, again = 0, resumed = false;
  const on = (t, e, f, o = true) => { t.addEventListener(e, f, o); cleanup.push(() => t.removeEventListener(e, f, o)); }, own = (id, ev, f) => on($(id), ev, e => { if (!O.active) return; e.preventDefault(); e.stopImmediatePropagation(); f(e); });
  let quest = null, map = null; const p = O.trail = new cfg.Trail((e, d, f) => event(e, d, f)), composer = O.lux = new Lux(renderer, view.scene, view.cam, { touch }), thread = createThread(view.scene, lib, { touch }), SAVE = 'alloy-world-' + cfg.n;
  const bay = [5, 8, 10].includes(cfg.n) ? new BayBudget(touch, host.fixed) : null;
  // The hub honors the same frame cap and recoverable quality settings as the Bay.
  const workshop=cfg.n===9 || cfg.n===6;
  const adaptive=bay || (cfg.hub || workshop ? new BayBudget(touch,host.fixed):null);
  const tierKey=cfg.hub?'workTier':workshop?'routeTier':'bayTier';
  const pacer = adaptive && host.makePacer();
  if (adaptive) adaptive.configure(host.getGraphics(), host.getLimit());
  const none = () => {}, bare = { marks: [], isDone: () => false, show: none, track: none, event: none, update: none, homing: () => null, tracked: () => null, progress: () => ({ done: 0, total: 0, areas: [] }), way: () => null, next: () => null };
  if (cfg.hub) { cfg.start(p, O); quest = O.quest = bare; map = O.map = cfg.createLens({ view, last: () => p.last || 1, onGo: n => { cfg.feel('enter', n, help, p); }, onClose: () => { if (!O.active) return; O.paused = false; clear(); last = 0; O.dirty = true; sfx.unlock(); }, onOpen: () => { O.paused = true; clear(); } }); }
  else { quest = O.quest = createQuest(P, p, { strayName: cfg.strayName }); map = O.map = createMap({ host, parts: P, p, quest, cfg, onWarp: id => p.warp(id), onTrack: () => quest.show(6), onClose: () => { if (!O.active) return; O.paused = false; clear(); last = 0; sfx.unlock(); }, onOpen: () => { O.paused = true; clear(); }, onTrail: () => act.trail() }); }
  const marks = quest.marks, store = () => { if (!p.save) return; try { localStorage.setItem(SAVE, JSON.stringify(p.save())); } catch {} };
  // --- Dressing: the frame of level 4, with this level's words
  body.remove('l2', 'l3', 'hub', 'mag', 'rippling', 'inflated', 'bossing'); body.add('l4'); if(cfg.n===9)body.add('twinrail'); if(cfg.n===6)body.add('paperland');
  swap('boss-bar', `<b>${cfg.boss}</b><span><i></i><i></i><i></i></span>`); $('boss-bar').hidden = true; const small = document.querySelector('#mass-num + small'); keep.small = small.textContent; small.textContent = '/' + total; put('sector-lbl', cfg.sector); put('sector-name', cfg.name); $('cells').hidden = false; $('garden-guide').className = ''; $('grips').hidden = true; $('catalyst').hidden = true; $('btn-tip').hidden = true; put('btn-magnet', cfg.power.verb); if (cfg.power.second) { const b = $('btn-second') || $('btn-magnet').cloneNode(false); b.id = 'btn-second'; b.textContent = cfg.power.second; b.className = 'tbtn'; b.style.display = 'none'; $('btn-magnet').after(b); } put('btn-attack', 'Attack'); put('btn-jump', 'Jump'); const rip = document.querySelector('#pad-actions .rip-name'); keep.rip = rip.textContent; rip.textContent = cfg.power.second ? `${cfg.power.verb} \u00b7 LT ${cfg.power.second}` : cfg.power.verb; const ripB = rip.parentNode.querySelector('b'); if (cfg.power.second) { ripB.textContent = 'RT'; cleanup.push(() => { ripB.textContent = 'LT'; }); } put('goal-label', 'Cores'); swap('title-eyebrow', `${cfg.sector} / ${cfg.name}`); swap('title-lede', cfg.lede); const sum0 = document.querySelector('#secret-list summary').firstChild; keep.sum = sum0.nodeValue; sum0.nodeValue = 'Maker\u2019s Marks ';
  const forms = [1, 2, 3, 4].map(f => $('form-' + f)); forms.forEach(b => { b.classList.remove('locked', 'dim', 'active'); });
  const dress = () => { ['Melt', 'Spring', 'Ball', 'Float'].forEach((n, i) => { const q = forms[i].querySelector('.chip-name'), k = forms[i].querySelector('.chip-key'); q.textContent = i === 0 && p.form === 1 ? 'Stand' : i === 0 && !usePad && !touch ? 'Slide' : n; k.textContent = usePad ? ['B', 'Y', 'RB', 'A ×2'][i] : touch ? '' : ['SHIFT', 'Z', 'X', 'SPACE ×2'][i]; }); };

  function cine(kick, title, sub, skip) { const c = $('cine'); c.classList.remove('tide', 'rescue', 'on', 'title', 'skip'); put('cine-kicker', kick); put('cine-title', title); put('cine-sub', sub); put('cine-skip', skip); show('cine', true); c.offsetWidth; c.classList.add('on'); cineOn = true; }
  function cineEnd() { if (!cineOn) return; cineOn = false; const c = $('cine'); c.classList.remove('on', 'title', 'skip'); setTimeout(() => { if (O.active && !cineOn) show('cine', false); }, 650); if (!O.paused && !ended) { show('hud', true); show('touch', true); } }
  const flash = () => { const f = $('cine-flash'); if (calm) return; f.classList.remove('go'); f.offsetWidth; f.classList.add('go'); };
  const help = { hitStop: t => { stop = calm ? 0 : t; }, flash, sfx, say: (t, s) => p.say(t, s), banner, get lens() { return map; } };
  function event(e, d, f) {
    if (!quest) return; view.effect(e, p, d); quest.event(e, d, f); map.event(e, d, f); if (cfg.n===6 && e==='catch') store();
    else if (['mark', 'anvil', 'light', 'checkpoint', 'worn', 'unlock', 'stray', 'core', 'oven', 'first-batch'].includes(e)) setTimeout(store, 0);
    cfg.feel?.(e, d, help, p);
    if (cfg.hub && (e === 'drop' || e === 'tourEnd' || e === 'memoryEnd')) store();
    if (e === 'gift') { show('hud', false); show('touch', false); cine('New power', cfg.power.name, cfg.power.line, usePad ? 'Press A to skip' : touch ? 'Tap to skip' : 'Press Space to skip'); }
    if (e === 'born') { $('cine').classList.add('title'); flash(); } if (e === 'stir') $('cine').classList.add('skip'); if (e === 'worn') { cineEnd(); banner(cfg.power.name, cfg.power.how(usePad ? 'LT' : touch ? cfg.power.verb : 'Q')); body.add('mag', 'rippling'); }
    if (e === 'boss') { banner(cfg.boss, cfg.bossLine); $('boss-bar').hidden = false; body.add('bossing'); } if (e === 'won') { banner(cfg.winTitle, cfg.winLine); winT = cfg.winHold || 5.2; } if (e === 'reunion') banner(cfg.reunion[0], cfg.reunion[1]);
    if (e === 'checkpoint' && !d) hint('Checkpoint', 1.4); if (e === 'hurt' || e === 'lost') { const h = $('hurt'); h.classList.remove('go'); h.offsetWidth; h.classList.add('go'); }
    if (e === 'light') banner(cfg.lightName, `${p.lights.size} of 3`); if (e === 'unlock') banner(cfg.doorName, cfg.lightLine || 'All three are set. The way is open.');
    if (sfx.running) switch (e) {
      case 'mark': sfx.stamp(); sfx.bell(1047, 1.6, 0.08, 0.12); sfx.bell(1568, 1.8, 0.07, 0.22); break; case 'stray': sfx.secret(); break; case 'area': if (f && d !== f) sfx.windChime(d.hidden ? 2 : 0); break; case 'anvil': sfx.hammer(1); sfx.bell(660, 2.6, 0.12); sfx.bell(1320, 2, 0.05, 0.05); break; case 'pour': sfx.splash(0.8); sfx.morph(); break; case 'poured': sfx.splash(0.6); sfx.unmorph(); sfx.bell(660, 1.6, 0.08); break;
      case 'light': sfx.riser(); sfx.fanfare(); for (let i = 0; i < 6; i++) sfx.bell([392, 523, 659, 784, 1047, 1319][i], 2.4, 0.07, i * 0.1); break; case 'unlock': sfx.unseal(); sfx.gongHit(); break; }
    if (sfx.running) cfg.sound(e, d, p, sfx);
  }
  function size() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    if (w < 2 || h < 2) return;
    const pr = adaptive ? adaptive.ratio(w, h, devicePixelRatio || 1)
      : Math.min(devicePixelRatio || 1, touch ? 1.7 : 1.8, Math.sqrt((touch ? 1.05e6 : 1.9e6) / (w * h))) * budget;
    if (adaptive) {
      view.scene.userData[tierKey] = adaptive.tier;
      composer.level = adaptive.detail;
    }
    if (!adaptive || canvas.width !== Math.floor(w * pr) || canvas.height !== Math.floor(h * pr) ||
      renderer.getPixelRatio() !== pr) renderer.setDrawingBufferSize(w, h, pr);
    composer.setSize(canvas.width, canvas.height, 0);
    view.resize(w, h);
    stamp = '';
  }
  if (adaptive) {
    O.budget = adaptive;
    O.refreshSettings = () => {
      if (!adaptive.configure(host.getGraphics(), host.getLimit())) return;
      pacer.reset();
      last = 0;
      size();
      O.dirty = true;
    };
  }
  // A level with two power buttons (grow and shrink): the second sits right above the first
  // Place Shrink after the Grow button becomes visible, including the first
  // frame after obtaining the Bellows Heart. Follow rotation and safe-area
  // changes without polling the layout on every 24th frame.
  const growButton = $('btn-magnet');
  let seatN = 0;
  let buttonWatch = null;
  if (touch && cfg.power.second && typeof ResizeObserver !== 'undefined') {
    buttonWatch = new ResizeObserver(() => { if (O.active) seat(); });
    buttonWatch.observe(growButton);
    cleanup.push(() => buttonWatch.disconnect());
  }
  function seat() { const b = $('btn-second'); if (!b) return; const a = growButton;
    if (!touch || !p.owned || !a.offsetWidth) { b.style.display = 'none'; return; }
    const parent = a.offsetParent;
    const w = a.offsetWidth, h = a.offsetHeight;
    const right = (parent?.clientWidth || innerWidth) - a.offsetLeft - w;
    const bottom = (parent?.clientHeight || innerHeight) - a.offsetTop + 9;
    const fontSize = getComputedStyle(a).fontSize;
    Object.assign(b.style, { right: right+'px', bottom: bottom+'px', width: w+'px',
      height: h+'px', borderColor: '#ffc27a', fontSize, display: 'block' });
  }
  function take() { composer.strength = cfg.look.strength; composer.threshold = cfg.look.threshold; composer.grade(cfg.look.grade); O.dusk = false; renderer.toneMappingExposure = cfg.look.exposure; size(); }
  function listMarks() { const n = marks.filter(quest.isDone).length; put('secret-count', `${n} / ${marks.length}`); $('secrets').innerHTML = marks.map(m => { const f = quest.isDone(m); return `<li class="${f ? 'found' : ''}"><b>${f || m.kind !== 'find' ? m.name : '???'}</b><span>${f ? 'Stamped' : m.hint || ''}</span></li>`; }).join(''); }
  const act = {
    jump: () => p.jump(), power: () => { if (p.owned || p.mode !== 'run') p.flip(cfg.power.second ? 1 : undefined); else p.say(cfg.power.need, 1.6); }, melt: () => { wantUp = false; p.shape(1); }, second: () => { if (!cfg.power.second) act.power(); else if (p.owned || p.mode !== 'run') p.flip(-1); else p.say(cfg.power.need, 1.6); }, meltDown: () => { wantUp = false; if (p.form !== 1) p.shape(1); }, meltUp: () => { wantUp = p.form === 1; }, spring: () => p.shape(2), ball: () => p.shape(3), float: () => p.jump(), spin: () => p.spin(),
    trail: () => { if (cfg.hub) { act.map(); return; } if (p.mode === 'run' && !quest.show(8)) hint('No way there yet', 1.6); }, map: () => { if (cfg.hub && p.mode==='tour') p.finishTour(); if (p.mode === 'run' && !O.paused && !ended) map.open(); },
    retry: () => { if (p.mode === 'run' && !p.won) p.retry ? p.retry() : (p.enter('lost'), p.full = true, event('lost')); },
    pause(v = !O.paused) { if (ended || v === O.paused) return; O.paused = v; clear(); if (v) { sfx.rest(); $('pad-lost').hidden = true; $('secret-list').open = false; $('btn-boss').hidden = true; $('btn-hall').hidden = !!cfg.hub; $('btn-checkpoint').hidden = !!cfg.hub; $('secret-list').hidden = !!cfg.hub; $('btn-restart').hidden = !!cfg.hub; listMarks(); show('pause', true); document.pointerLockElement && document.exitPointerLock(); } else { document.activeElement?.blur(); show('pause', false); padMenu.clear(); sfx.unlock(); last = 0; } },
    skip() { if (p.mode === 'gift' && p.modeAge > 0.4) { p.finishGift(); view.remember(p); rig.snap(); } }
  };
  function clear() { for (const k in keys) keys[k] = false; stick.reset(); lookId = null; cam.dragX = cam.dragY = cam.lookX = cam.lookY = 0; wantUp = p.form === 1 && wantUp; }
  function restart() { ended = false; O.paused = false; winT = 0; show('pause', false); show('win', false); show('hud', true); show('touch', true); padMenu.clear(); p.reset(); rig.reset(); quest.track(null); map.reset(); try { localStorage.removeItem(SAVE); } catch {} body.remove('mag', 'rippling', 'bossing'); $('boss-bar').hidden = true; view.effect('reset', p); quest.event('reset'); stamp = ''; sfx.unlock(); sfx.setTrack(cfg.track); last = 0; host.sectorCard(cfg.sector, cfg.name); }
  function finish() {
    ended = true; O.paused = true; const pr = quest.progress(), best = host.onWin(p.runTime, [...p.found].map(q => P.cores.indexOf(q))), score = 65 * pr.done / Math.max(1, pr.total) + Math.max(0, 20 - 4 * p.deaths) + Math.max(0, 15 - 2 * p.hits), rank = score >= 92 ? 'S' : score >= 74 ? 'A' : score >= 52 ? 'B' : 'C';
    put('win-time', fmtTime(p.runTime)); put('win-best', fmtTime(best || p.runTime)); put('win-cores', `${p.found.size} / ${P.cores.length}`); put('win-mass', `${p.caught.size} / ${total}`); put('win-deaths', String(p.deaths)); put('win-secrets', `${pr.done} / ${pr.total}`); put('win-rank', rank); $('win-rank').dataset.r = rank; put('win-eyebrow', cfg.sector + ' complete'); put('win-note', pr.done < pr.total ? `Still out there: ${pr.areas.filter(a => a.done < a.total).slice(0, 3).map(a => `${a.name} (${a.total - a.done})`).join(', ')}.` : cfg.allHome); put('win-next', ''); keep.h2 ??= $('win').querySelector('h2').textContent; $('win').querySelector('h2').textContent = cfg.winTitle; keep.next ??= $('btn-next').textContent; put('btn-next', $('btn-hall').textContent); $('win-mass').previousElementSibling.textContent = 'Drops'; $('win-secrets').previousElementSibling.textContent = 'Marks'; show('hud', false); show('touch', false); show('win', true);
  }
  O.close = () => {
    if (!O.active) return; O.active = false; cleanup.forEach(f => f()); clear(); map.dispose(); thread.dispose(); store(); for (const id in keep.html) $(id).innerHTML = keep.html[id]; small.textContent = keep.small; document.querySelector('#secret-list summary').firstChild.nodeValue = keep.sum; rip.textContent = keep.rip; if (keep.h2) { $('win').querySelector('h2').textContent = keep.h2; put('btn-next', keep.next); $('win-mass').previousElementSibling.textContent = 'Mass'; $('win-secrets').previousElementSibling.textContent = 'Secrets'; }
    const pads = body.contains('gamepad'), ready = body.contains('pad-ready'); document.body.className = keep.body; body.toggle('gamepad', pads); body.toggle('pad-ready', ready); $('boss-bar').hidden = true; $('garden-guide').hidden = true; $('btn-tip').hidden = false; for (const id of ['cine', 'pause', 'win', 'hud', 'touch']) show(id, false); padMenu.clear(); $('core-stars').dataset.key = ''; host.redress();
    if (cfg.hub) { for (const id of ['btn-checkpoint', 'secret-list', 'btn-restart']) $(id).hidden = false; body.remove('bench'); } $('btn-second')?.remove(); view.dispose(); composer.dispose(); renderer.toneMappingExposure = keep.exposure; sfx.setTrack(keep.track); cam.yaw = 0; cam.pitch = 0.3;
  };

  // --- Hands: the same keys, buttons and pad as everywhere else
  const live = () => O.active && !O.paused && !ended, KEY = { Space: 'jump', KeyQ: 'second', KeyK: 'power', KeyE: 'power', Digit1: 'melt', KeyZ: 'spring', Digit2: 'spring', KeyX: 'ball', Digit3: 'ball', KeyF: 'spin', KeyJ: 'spin', ShiftLeft: 'meltDown', ShiftRight: 'meltDown' };
  on(window, 'keydown', e => {
    if (!O.active || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return; setPad(false); if (map.isOpen) { e.stopImmediatePropagation(); e.preventDefault(); map.key(e.code === 'Tab' ? { code: 'KeyM' } : e); return; } if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); e.stopImmediatePropagation(); if (!ended) p.mode === 'gift' ? act.skip() : act.pause(); return; } if (O.paused) return; e.stopImmediatePropagation(); if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); if (e.repeat) return; keys[e.code] = true; if (p.mode === 'gift') { if (e.code === 'Space' || e.code === 'Enter') act.skip(); return; }
    if (e.code === 'KeyC') host.centerBehind(cam, p.yaw); else if (e.code === 'KeyM' || e.code === 'Tab') { e.preventDefault(); act.map(); } else if (e.code === 'KeyV' || e.code === 'KeyH') act.trail(); else if (e.code === 'KeyR') { const t = performance.now(); if (t < again) { again = 0; act.retry(); } else { again = t + 1100; hint('Press R again to return to the checkpoint', 1.1); } } else if (KEY[e.code]) act[KEY[e.code]](); });
  on(window, 'keyup', e => { keys[e.code] = false; if (live() && e.code.startsWith('Shift') && !keys.ShiftLeft && !keys.ShiftRight) act.meltUp(); }); on(window, 'blur', e => { if (e.target === window && live() && p.mode !== 'gift') act.pause(true); }); on(document, 'visibilitychange', () => { if (document.hidden && !ended) act.pause(true); }); on(window, 'resize', () => { size(); O.dirty = true; });
  const press = (id, f, up) => { own(id, 'pointerdown', () => { if (!live()) return; sfx.unlock(); $(id).classList.add('down'); f(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) own(id, n, () => { if ($(id).classList.contains('down')) { $(id).classList.remove('down'); up?.(); } }); own(id, 'click', e => { if (e.detail === 0 && live()) f(); }); };
  press('btn-jump', act.jump); press('btn-attack', act.spin); press('btn-magnet', act.power); if (cfg.power.second) press('btn-second', act.second); press('form-1', () => touch && !host.tapMelt() ? act.meltDown() : act.melt(), () => { if (touch && !host.tapMelt()) act.meltUp(); }); press('form-2', act.spring); press('form-3', act.ball); press('form-4', act.float);
  own('btn-pause', 'click', () => act.pause()); own('btn-resume', 'click', () => act.pause(false)); own('btn-checkpoint', 'click', () => { act.pause(false); act.retry(); }); own('btn-restart', 'click', restart); own('btn-again', 'click', restart); own('btn-hall', 'click', () => host.onHall()); own('btn-next', 'click', () => host.onHall()); own('btn-title', 'click', () => host.onExit()); on(document.querySelector('#pause .skins'), 'click', () => setTimeout(() => { view.hero.setSkin(host.skin()); O.dirty = true; }), false);
  on($('cine'), 'pointerdown', act.skip);
  const turn = (dx, dy, k) => { cam.lookX = cam.lookY = 0; cam.recenter = null; cam.dragX -= dx * k; cam.dragY += dy * k; cam.steer = 0; cam.manualT = 2.2; };
  on(canvas, 'pointerdown', e => { if (!live()) return; e.stopImmediatePropagation(); if (p.mode === 'gift') { act.skip(); return; } if (cfg.hub && ['ride','memory','tour'].includes(p.mode)) { p.jump(); return; } if (lookId === null) { lookId = e.pointerId; lx = e.clientX; ly = e.clientY; try { canvas.setPointerCapture(e.pointerId); } catch {} } });
  on(canvas, 'pointermove', e => { if (!live()) return; if (document.pointerLockElement === canvas) { turn(e.movementX, e.movementY, 26e-4); return; } if (e.pointerId === lookId) { turn(e.clientX - lx, e.clientY - ly, e.pointerType === 'touch' ? 75e-4 : 5e-3); lx = e.clientX; ly = e.clientY; } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) on(canvas, n, e => { if (e.pointerId === lookId) lookId = null; }); on(canvas, 'dblclick', () => { if (live() && !touch) try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {} });
  function setPad(v) { if (v !== usePad) { usePad = v; stamp = ''; } if (v) host.onPad(true); }
  function gamepad(now) {
    let list; try { list = host.pads(); } catch {} if (!list) return; pad.read(list); if (pad.lost) { setPad(false); act.pause(true); return; } if (!pad.connected) return; if (pad.active && !usePad) setPad(true); const d = pad.down;
    if (map.isOpen) { map.pad(pad, PAD, now); return; }
    if (O.paused) { const panel = $('options').open ? $('options') : ended ? $('win') : $('pause'); if (!ended && d & PAD.MENU && !$('options').open) { act.pause(false); return; } if (pad.look.y) { const c = panel.querySelector('.card') || panel; c.scrollTop -= pad.look.y * 9; } if (usePad) padMenu.update(panel, pad, now, () => $('options').open ? $('options').close() : !ended && act.pause(false)); return; }
    if (pad.up & PAD.LB) act.meltUp(); if (!d) return; if (p.mode === 'gift') { if (d & (PAD.A | PAD.B | PAD.MENU)) act.skip(); return; }
    if (d & PAD.MENU) act.pause(); if (d & PAD.VIEW) { act.map(); return; } if (d & PAD.UP) act.trail(); if (d & PAD.A) act.jump(); if (d & PAD.RT) act.power(); if (d & PAD.LT) act.second(); if (d & PAD.X) act.spin(); if (d & PAD.B) act.melt(); if (d & PAD.LB) act.meltDown(); if (d & PAD.Y) act.spring(); if (d & PAD.RB) act.ball(); if (d & PAD.RS) host.centerBehind(cam, p.yaw);
  }
  const input = { x: 0, s: 0 };
  function steer(dt) {
    stick.paint(); keyboardAxes(axes, keys, host.layout()); if (usePad || pad.active) { axes.x = Math.max(-1, Math.min(1, axes.x + pad.look.x)); axes.y = Math.max(-1, Math.min(1, axes.y + pad.look.y)); } rig.turn(axes, dt); let f = axes.forward + stick.y + pad.move.y, s = axes.side + stick.x + pad.move.x; const l = Math.hypot(f, s); if (l > 1) f /= l, s /= l; forward = f; const y = view.moveYaw ?? cam.yaw, sn = Math.sin(y), cs = Math.cos(y); input.x = -sn * f + cs * s; input.s = cs * f + sn * s; input.look = y; if (cfg.hub) { input.side=s; input.forward=f; } input.hold = !!(keys.KeyQ || keys.KeyK || keys.KeyE || (pad.held || 0) & (PAD.LT | PAD.RT) || $('btn-magnet')?.classList.contains('down')); O.test && Object.assign(input, O.test);
    if (wantUp) p.form === 1 ? p.shape(1) : wantUp = false; if (p.form !== 1) wantUp = false; view.push = forward;
  }
  const instrument=workshop ? routeMeter({cfg,p,body,$,put,cleanup,touch}) : null;
  function hud() {
    const k = [p.caught.size, p.found.size, p.hp, p.lit, p.boss, p.owned, p.form, usePad, p.saved?.size].join(); if (k !== stamp) { stamp = k; put('mass-num', String(p.caught.size)); $('vial-fill').style.transform = $('vial-fill').style.transform = `scaleY(${p.caught.size / total})`; $('forge-fill').style.transform = `scaleX(${p.owned ? 1 : 0})`; $('power-status').hidden = !p.owned; put('pow-name', cfg.power.name); put('forge', p.owned ? usePad ? cfg.power.second ? 'RT / LT' : 'LT' : touch ? 'READY' : cfg.power.second ? 'E / Q' : 'Q' : ''); $('core-stars').innerHTML = coreRow(p.found.size, P.cores.length); put('core-count', `${p.found.size}/${P.cores.length}`); $('cells').querySelectorAll('i').forEach((c, i) => c.classList.toggle('on', i < p.hp)); $('cells').classList.toggle('low', p.hp === 1); $('boss-bar').querySelectorAll('i').forEach((c, i) => c.classList.toggle('gone', i >= 3 - p.lit)); forms.forEach((b, i) => { b.classList.remove('locked'); b.classList.toggle('active', p.form === i + 1); b.setAttribute('aria-pressed', String(p.form === i + 1)); }); body.toggle('mag', p.owned); body.toggle('rippling', p.owned); body.toggle('inflated', false); dress(); seat(); }
    const c = Math.floor(p.runTime), t = Math.floor(c / 60) + ':' + String(c % 60).padStart(2, '0'); if (t !== clock) put('timer', clock = t);
    if (!buttonWatch && touch && cfg.power.second && (seatN = (seatN + 1) % 24) === 0) seat();
    const g = $('garden-guide'), hide = p.mode !== 'run' && p.mode !== 'ride' || p.won, o = hide ? '' : p.objective(), hot = !hide && (cfg.hot.includes(o) || !!(o && (workshop && p.boss || cfg.n===6 && (p.glide || p.guardT>0 || p.crane)))), msg = hide ? '' : p.noticeT > 0 && !hot ? p.notice : o, key = !msg || msg !== o ? '' : cfg.key(o, usePad, touch); if (g.hidden !== !msg) g.hidden = !msg; if (msg) {
      // On a phone the key itself already says Fold, Jump, or Melt.
      const label=cfg.n===6 && touch && !usePad && key && msg.startsWith(key+' ') ? msg.slice(key.length+1) : msg;
      put('garden-action', label); put('garden-key', key); g.classList.toggle('duel', hot); g.classList.toggle('urgent', hot); } if (touch) $('btn-magnet').classList.toggle('flash', hot && cfg.powerHot.test(o));
    instrument?.(usePad,hot,o);
  }
  // --- The next thing to do, shown right on the picture: a lamp over the spot, or an arrow at the edge when it is out of sight
  let sign = null, signT = '', sx = 0, sy = 0; const signV = new lib.Vector3();
  function beaconHud(dt) {
    if (!p.guide) return; if (!sign) { sign = document.createElement('div'); sign.id = 'goal-sign'; sign.style.cssText = 'position:absolute;left:0;top:0;z-index:2;pointer-events:none;display:none;width:52px;margin:-26px 0 0 -26px;text-align:center;color:#fff3df;font:italic 800 14px/1 var(--display-round,system-ui);text-shadow:0 0 4px #1a0610,0 1px 3px #1a0610;will-change:transform'; sign.innerHTML = '<svg viewBox="-26 -26 52 52" width="52" height="52" style="display:block;overflow:visible"><g class="a"><path d="M0-33 8-22-8-22Z" fill="#ffd35a" stroke="#3d0d1a" stroke-width="1.500" stroke-linejoin="round"/></g><circle r="18" fill="#3d0d1aee" stroke="#ffd35a" stroke-width="2.600"/><path d="M-7 8h14M-5 4a9 9 0 1 1 10 0l-1 4h-8Z" fill="#ffe9a8" stroke="#ffe9a8" stroke-width="1.800" stroke-linejoin="round"/><path d="M0-15.500v2M-12-9l1.600 1.200M12-9l-1.600 1.200" stroke="#ffd35a" stroke-width="2" stroke-linecap="round"/></svg><span></span>'; $('hud').appendChild(sign); cleanup.push(() => sign.remove()); }
    const g = p.mode === 'run' && !p.boss && !p.won && !cineOn && !p.watching && !quest.homing() ? p.guide() : null; if (!g) { sign.style.display = 'none'; sx = 0; return; }
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, c = view.cam; signV.set(g.x, g.y + (g.paper ? 1.2 : 2.6), -g.s).applyMatrix4(c.matrixWorldInverse); const back = signV.z > -0.2, k = Math.max(0.2, Math.abs(signV.z)), f = 1 / Math.tan(c.fov * Math.PI / 360); let X = signV.x * f / c.aspect / k, Y = signV.y * f / k; if (back) { Y = -Math.abs(Y) - 0.4; const l = Math.max(Math.abs(X), Math.abs(Y)); X *= 2 / l; Y *= 2 / l; }
    let px = (X + 1) / 2 * w, py = (1 - Y) / 2 * h; const l = 48, r = w - 48, t = Math.min(150, h * 0.27), b = h - (touch ? 150 : 96), off = px < l || px > r || py < t || py > b, cx = w / 2, cy = (t + b) / 2; let ang = 180; if (off) { const dx = px - cx, dy = py - cy, m = Math.min(dx ? (dx > 0 ? r - cx : cx - l) / Math.abs(dx) : 9e9, dy ? (dy > 0 ? b - cy : cy - t) / Math.abs(dy) : 9e9); px = cx + dx * m; py = cy + dy * m; ang = Math.atan2(dx, -dy) * 180 / Math.PI; }
    { const q = $('way-chip')?.getBoundingClientRect(); if (q?.width && px < q.right + 34 && py < q.bottom + 40) py = q.bottom + 40; } const e = sx ? 1 - Math.exp(-dt * (off ? 12 : 30)) : 1; sx += (px - sx) * e; sy += (py - sy) * e; sign.style.display = 'block'; sign.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)`; sign.querySelector('.a').setAttribute('transform', `rotate(${ang.toFixed(0)})`); const d = Math.round(Math.hypot(g.x - p.x, g.s - p.s, g.y - p.y)), q = d > 3 ? d + ' m' : ''; if (q !== signT) sign.lastChild.textContent = signT = q;
  }
  // Everything in the level is drawn once behind the loading screen: a graphics card gets each thing ready the first time it is drawn, and in play that would be a stutter
  function firstLook() {
    const s = view.scene, keep = [], seen = o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; }; s.traverse(o => { if (o.isLight) keep.push([o, o.visible, o.frustumCulled, seen(o)]); }); for (const k of keep) k[0].visible = k[3];
    s.traverse(o => { if (o.isLight) return; keep.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); try {
      // Compile each material with the real lighting and target format. A tiny
      // scissor keeps hidden overdraw out of the full-size buffer during warmup.
      const rt = composer.readBuffer;
      if (adaptive) { rt.scissor.set(0, 0, 4, 4); rt.scissorTest = true; }
      renderer.setRenderTarget(rt);
      renderer.render(s, view.cam);
    } catch (e) { console.warn('first look', e); } finally {
      if (adaptive) {
        const rt = composer.readBuffer;
        rt.scissor.set(0, 0, rt.width, rt.height); rt.scissorTest = false;
      }
      for (const [o, v, c] of keep) { o.visible = v; o.frustumCulled = c; } renderer.setRenderTarget(null); }
  }
  // --- The clock
  O.advance = (dt, now = performance.now()) => { gamepad(now); if (O.paused) return; steer(dt); if (stop > 0) stop -= dt; else { acc = Math.min(acc + dt, 0.09); while (acc >= cfg.STEP) { view.remember(p); p.step(cfg.STEP, input); acc -= cfg.STEP; } } view.frame(p, stop > 0 ? dt * 0.1 : dt, acc / cfg.STEP, rig); quest.update(dt); if (!cfg.hub) thread.update(p, dt, quest); hud(); beaconHud(dt); map.hud(dt); map.show(!cineOn && !ended); host.fadeNotes(dt); if (winT > 0 && (winT -= dt) <= 0) finish(); };
  O.draw = () => { composer.time = p.t; if (cfg.look2) { const k = (p.drain || 0) > 0.5; if (k !== O.dusk) { O.dusk = k; composer.grade(k ? cfg.look2.grade : cfg.look.grade); } } composer.beams = 1 - (view.deep?.() || 0); view.tone?.(composer); composer.render(); view.afterDraw?.(composer); };
  O.tick = now => {
    if (cfg.hub && map.isOpen) { map.frame?.(1 / 60); O.dirty = false; last = now; gamepad(now); return; }
    if (adaptive) {
      // Paused menus still read gamepads. Only redraw the scene after a change.
      if (!O.paused && !pacer.due(now, adaptive.limit)) return;
      const dt = last && !O.paused ? Math.min((now - last) / 1000, .3) : 1 / 60;
      last = now;
      O.advance(Math.min(dt, .065), now);
      if (!O.active) return;
      if (O.paused) {
        if (O.dirty) { O.dirty = false; O.draw(); }
        return;
      }
      if (adaptive.sample(dt)) {
        // Only the pixel-budget tiers resize and invalidate the drawing buffer.
        if (view.scene.userData[tierKey] >= 3 || adaptive.tier >= 3) size();
        else { view.scene.userData[tierKey] = adaptive.tier; composer.level = adaptive.detail; }
      }
      O.dirty = false;
      O.draw();
      return;
    }
    const raw = last ? Math.min((now - last) / 1000, 0.3) : 1 / 60; last = now; O.advance(Math.min(raw, 0.065), now); if (O.paused && !O.dirty) return; O.dirty = false; O.draw(); if (!host.fixed && composer.step(raw)) size(); if (raw < 0.12 && !host.fixed && composer.level > 2) { sum += raw; if (++cnt >= 90) { const a = sum / cnt; sum = cnt = 0; slowN = a > 1 / 50 ? slowN + 1 : 0; if (slowN > 1 && budget > 0.55) { budget *= 0.86; slowN = 0; size(); } } } };
  O.act = act; O.input = input;
  take();
  if (bay) host.setLoad(.61, { 5: 'Hanging the moon', 8: 'Lighting the footlights' }[cfg.n] || 'Lighting the waterfront');
  if(workshop) host.setLoad(.64, cfg.n===9 ? 'Raising steam' : 'Folding the mountains');
  if (cfg.hub) host.setLoad(.72, 'Lighting the miniatures');
  try { await view.warm(); } catch {}
  if (cfg.warmOwned) p.owned = true;
  view.frame(p, 1 / 60, 1, rig);
  O.draw();
  if (!touch) {
    if (bay) host.setLoad(.76, { 5: 'Waking the fireflies', 8: 'Finding your seat' }[cfg.n] || 'Opening the night market');
    try {
      if (bay) await view.settle?.(bay.mode === 'sharp');
      else await view.settle?.();
      view.frame(p, 1 / 60, 1, rig);
    } catch (e) { console.warn('settle', e); }
    // Other modes let the Bay warm interior detail on approach.
    if (!bay || cfg.n !== 10 || bay.mode === 'sharp') firstLook();
  }
  p.owned = false; view.effect('reset', p); rig.reset();
  if (cfg.hub) { cfg.start(p, O); body.add('bench'); cam.yaw = Math.PI - p.yaw; if (p.queue.length) p.modeAge = 0; } try { const o = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (o && p.load && !host.fixed) { p.load(o); view.remember(p); rig.snap(); resumed = !cfg.hub; } } catch {}
  if (cfg.hub) {
    p.welcome(host.hall.from); view.remember(p);
    host.setLoad(.94, 'Polishing the silver');
  }
  view.frame(p, 1 / 60, 1, rig); O.draw();
  if (bay) {
    // The Bay has its own loading title. Revealing the HUD would replay
    // the previous world's card, e.g. "The Workbench" across the ferry.
    $('sector-card').classList.remove('go');
    host.setLoad(.95, { 5: 'Listening for wings', 8: 'Dimming the house lights' }[cfg.n] || 'Boarding the ferry');
    await readyToPresent(renderer);
    if (document.hidden) act.pause(true);
    host.setLoad(1, cfg.name);
  }
  if(workshop) {
    $('sector-card').classList.remove('go');
    host.setLoad(.95, cfg.n===9 ? 'All aboard' : 'Turning the page');
    await readyToPresent(renderer);
    if (document.hidden) act.pause(true);
    host.setLoad(1, cfg.name);
  }
  sfx.setTrack(cfg.track); sfx.unlock(); show('hud', true); show('touch', true); hud();
  if ((!bay || cfg.n !== 10) && !cfg.hub && !workshop) host.sectorCard(cfg.sector, cfg.name);
  if (cfg.hub) $('sector-card').classList.remove('go');
  if (resumed) hint('Picked up where you left off. Restart is in the pause menu.', 4);
  return O;
}
