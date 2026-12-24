// The Workbench: the hall between the levels. What it says and sounds like. The frame round it is src/shell.js.
import { createView } from './view.js';
import { openShell } from '../shell.js';
import { LOOKS } from '../lux.js';
import { Bench, STEP } from './trail.js';
import { createLens } from './lens.js';
import { WORLDS } from './layout.js';
import { film } from './film.js';
import { SCENES } from './scenes.js';
// What the films sound like
const bells = (sfx, L, d = 2.4, v = 0.08, gap = 0.12) => L.forEach((f, i) => sfx.bell(f, d, v, i * gap)), wind = (sfx, d, a, b, v = 0.2, delay = 0) => sfx.noise(d, a, b, { vol: v, q: 0.8, attack: d * 0.4, rev: 0.3, delay }), chuff = (sfx, n, gap, v = 0.2) => { for (let i = 0; i < n; i++) sfx.noise(0.13, 700 - (i % 4 ? 180 : 0), 160, { vol: v * (i % 4 ? 0.7 : 1), type: 'lowpass', delay: i * gap }); };
const CUE = {
  whoosh: s => { s.swish(); wind(s, 0.8, 400, 2600, 0.16); }, rails: s => { wind(s, 2.0, 500, 1900, 0.2); for (let i = 0; i < 16; i++) s.tone(1900 - (i % 2) * 300, 1700, 0.05, { vol: 0.03, delay: i * 0.13 }); s.tone(180, 520, 2.1, { vol: 0.09, type: 'triangle', attack: 0.4, rev: 0.4 }); }, launch: s => { s.tone(220, 1400, 0.7, { vol: 0.16, rev: 0.5 }); wind(s, 0.9, 800, 3600, 0.18); }, stars: s => bells(s, [1047, 1319, 1568, 2093, 2637], 1.8, 0.05, 0.13),
  coil: s => s.tone(420, 150, 0.24, { vol: 0.16, type: 'triangle' }), jump: s => s.jump(), gong: s => { s.gongHit(); s.bell(131, 5, 0.26); s.bell(196, 4.4, 0.14, 0.02); s.tone(65, 60, 2.2, { vol: 0.3, rev: 0.7 }); }, bell1: s => bells(s, [523, 784], 3), bell2: s => bells(s, [659, 988], 3), bell3: s => bells(s, [784, 1175], 3), bell4: s => { bells(s, [1047, 1319, 1568, 2093], 3.4, 0.09, 0.09); s.windChime(1); },
  lava: s => { for (let i = 0; i < 6; i++) s.tone(110 + 40 * (i % 3), 70, 0.22, { vol: 0.13, delay: i * 0.17 }); }, melt: s => s.morph(), pour: s => { s.noise(1.0, 900, 260, { vol: 0.24, type: 'lowpass', attack: 0.3 }); s.tone(420, 90, 0.95, { vol: 0.14, vib: 11, vibAmt: 24 }); }, splash: s => s.splash(1), hammer: s => { s.hammer(1); s.tone(58, 32, 0.9, { vol: 0.5 }); s.bell(330, 3.4, 0.16); s.bell(660, 2.6, 0.08, 0.02); s.noise(0.25, 3000, 300, { vol: 0.3 }); }, steam: s => s.noise(1.1, 6000, 2200, { vol: 0.13, type: 'highpass', attack: 0.08 }),
  plop: s => { s.tone(260, 700, 0.12, { vol: 0.16 }); s.land(0.4); }, slide: s => { wind(s, 1.3, 700, 2600, 0.2); s.tone(300, 900, 1.3, { vol: 0.07, vib: 8, vibAmt: 30, rev: 0.4 }); }, climb: s => { s.noise(1.5, 700, 2400, { vol: 0.24, type: 'lowpass', attack: 0.3 }); bells(s, [392, 494, 587, 784, 988, 1175], 1.6, 0.07, 0.15); }, petals: s => { s.windChime(2); s.bell(1568, 2.6, 0.08); },
  lightsout: s => { for (let i = 0; i < 4; i++) s.tone(900 - i * 170, 300 - i * 40, 0.16, { vol: 0.09, delay: i * 0.1 }); s.tone(52, 46, 2.6, { vol: 0.24, attack: 0.6, rev: 0.6 }); }, eyes: s => { s.tone(740, 700, 0.5, { vol: 0.05, vib: 6, vibAmt: 14, rev: 0.8 }); s.tone(784, 735, 0.5, { vol: 0.05, delay: 0.22, vib: 6, vibAmt: 14, rev: 0.8 }); }, eyes2: s => { for (let i = 0; i < 6; i++) s.noise(0.03, 3400, 2600, { vol: 0.09, delay: i * 0.07 }); s.tone(622, 587, 0.7, { vol: 0.06, rev: 0.8 }); }, wings: s => { for (let i = 0; i < 6; i++) s.noise(0.15, 260, 700, { vol: 0.2, type: 'lowpass', delay: i * 0.19 }); }, grab: s => { s.swish(); s.tone(300, 820, 0.3, { vol: 0.16 }); }, moon: s => bells(s, [440, 554, 659, 880], 3.6, 0.08, 0.2),
  squash: s => { s.tone(300, 60, 0.2, { vol: 0.24 }); s.noise(0.1, 700, 200, { vol: 0.2, type: 'lowpass' }); }, fold: s => { s.noise(0.09, 5200, 2000, { vol: 0.2, q: 1.5 }); s.noise(0.05, 2600, 4200, { vol: 0.12, delay: 0.1 }); }, crane: s => { s.unmorph(); bells(s, [784, 1175, 1568], 2.2, 0.08, 0.07); }, flap: s => { for (let i = 0; i < 4; i++) s.noise(0.09, 900, 2200, { vol: 0.13, delay: i * 0.2 }); }, chimes: s => s.windChime(1),
  thread: s => { s.tone(196, 588, 0.8, { vol: 0.12, type: 'triangle', rev: 0.5 }); s.tone(294, 882, 0.8, { vol: 0.06, type: 'triangle', delay: 0.04, rev: 0.5 }); }, zip: s => { s.tone(500, 1500, 1.1, { vol: 0.09, type: 'sawtooth', lp: 1800, vib: 30, vibAmt: 40 }); wind(s, 1.1, 900, 3000, 0.16); }, wheel: s => { s.tone(120, 760, 1.9, { vol: 0.16, type: 'triangle', attack: 0.2, rev: 0.5 }); [392, 494, 587, 784, 988, 1175, 1568].forEach((f, i) => s.bell(f, 1.6, 0.06, 0.5 * i ** 0.75)); },
  curtain: s => { s.swish(); s.noise(0.7, 500, 200, { vol: 0.16, type: 'lowpass', attack: 0.2 }); }, spot: s => { s.noise(0.05, 1800, 500, { vol: 0.24 }); s.tone(130, 130, 1.4, { vol: 0.06, type: 'triangle', rev: 0.6 }); }, wave: s => [523, 622, 523].forEach((f, i) => s.tone(f, f, 0.14, { vol: 0.09, type: 'triangle', delay: i * 0.15, rev: 0.6 })), gasp: s => s.tone(420, 1100, 0.14, { vol: 0.15 }), creep: s => { for (let i = 0; i < 6; i++) s.tone(98 + i * 9, 98 + i * 9, 0.13, { vol: 0.15, type: 'triangle', delay: i * 0.1 }); }, yank: s => { s.swish(); s.tone(900, 90, 0.55, { vol: 0.2, rev: 0.4 }); }, puppet: s => [392, 494, 587, 494, 659, 587].forEach((f, i) => s.tone(f, f, 0.1, { vol: 0.1, type: 'triangle', delay: i * 0.13, rev: 0.4 })),
  whistle: s => { for (const f of [440, 554, 659]) s.tone(f, f * 0.985, 0.75, { vol: 0.08, type: 'triangle', attack: 0.05, rev: 0.6 }); s.noise(0.7, 2600, 2200, { vol: 0.05, q: 3 }); }, train: s => { chuff(s, 12, 0.13); wind(s, 1.4, 200, 700, 0.22); }, clang: s => { s.helmetClang(); s.bell(1175, 1.6, 0.08); }, tunnel: s => { s.noise(1.2, 420, 90, { vol: 0.4, type: 'lowpass', attack: 0.15, rev: 0.9 }); chuff(s, 7, 0.12, 0.16); },
  tiny: s => s.tone(1500, 500, 0.4, { vol: 0.09, rev: 0.4 }), firework: () => {}, boing: s => s.boing(), bong: s => { s.bell(196, 4.6, 0.24); s.bell(98, 4, 0.2, 0.01); s.gongHit(); }
};
// host.hall: { info(n) -> { open, done, best, got, total, why, line, img }, from, queue: [n], seen(n), go(n) }
export async function openBench(host) {
  host.setLoad(.25,'Opening the workshop');
  const h = host.hall; h.drops = Bench.parts.drops;
  return openShell({ ...host }, {
    hub: true, n: 0, sector: 'The Maker\u2019s workshop', name: 'The Workbench', lede: 'Every world he has poured himself into stands here, small enough to walk round. Step into a brass ring to go in, or look for one through the Lens.', Trail: Bench, STEP, parts: Bench.parts, createView, createLens: o => createLens({ host, ...o, worlds: WORLDS, info: n => ({ name: WORLDS[n - 1].name, ...h.info(n) }) }), track: 4, look: LOOKS.bench, lightName: '', doorName: '', boss: '', bossLine: '', winTitle: '', winLine: '', reunion: ['', ''], allHome: '',
    power: { verb: 'Lens', name: 'Maker\u2019s Lens', line: '', how: () => '', need: '' }, hot: [], powerHot: /^$/, key: (o,pad,touch) => o==='Melt on the silver path' ? (pad ? 'B' : touch ? '' : 'Shift') : '',
    start(p, O) { p.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; p.info = h.info; p.count = WORLDS.filter(w => h.info(w.n).done).length; if (h.from) p.arriveFrom(h.from);
      p.suggest = WORLDS.find(w => h.info(w.n).open && !h.info(w.n).done)?.n || 0; p.queue = h.queue.filter(n => n >= 1 && n <= WORLDS.length); if (O) O.view.lux = O.lux; },
    feel(e, d, x, p) { if (e === 'ride') film.start();
      if (e === 'tour' || e === 'memory') document.body.classList.add('bench-scene',e==='tour'?'bench-tour':'bench-story');
      if (e === 'tourEnd' || e === 'memoryEnd') document.body.classList.remove('bench-scene','bench-tour','bench-story');
       if (e === 'enter') { film.open(d === p.ride?.n ? p.ride.sc : SCENES[d]); h.go(d); } if (e === 'cast') h.seen(d); if (e === 'lens') x.lens?.open(); if (e === 'castEnd') x.banner?.(WORLDS[d - 1].name, 'A new world stands on the bench'); if (e === 'overhead') p.say('Something very big is asleep up here', 4); },
    sound(e, d, p, sfx) {
      const drip = (f, at = 0) => sfx.tone(f, f * 1.7, 0.12, { vol: 0.12, delay: at, rev: 0.3 });
      switch (e) {
        case 'jump': p.form === 2 ? sfx.boing() : sfx.jump(); break; case 'land': sfx.land(d); break; case 'drop': sfx.droplet(false); break; case 'morph': d ? sfx.morph() : sfx.unmorph(); break; case 'float': sfx.inflate(); break; case 'spin': sfx.swish(); break; case 'bounce': sfx.boing(); break; case 'lost': sfx.die(); break; case 'return': sfx.arrive?.(); break; case 'sealed': sfx.sealed?.(); break;
        case 'ride': sfx.duck(d.sc.T + 1); sfx.swish(); for (let i = 0; i < 5; i++) drip(300 + i * 90, 0.35 + i * 0.07); if (d.n < 8) sfx.morph(); break; case 'enter': break; case 'work': sfx.tone(260, 1500, 0.32, { vol: 0.05, rev: 0.4 }); sfx.noise(0.7, 900, 120, { vol: 0.22, type: 'lowpass', delay: 0.02, rev: 0.6 }); for (let i = 0; i < 7; i++) sfx.noise(0.04, 5200, 3000, { vol: 0.05, delay: 0.2 + 0.09 * i + 0.05 * Math.random() }); break;
        case 'cue': (CUE[d] || (() => {}))(sfx, drip); break;
        case 'knock': if (d===4) sfx.droplet(false); else sfx.hammer(.38); break;
        case 'memory': sfx.unseal(); break;
        case 'cast': sfx.duck(5); sfx.unseal(); sfx.riser(); break; case 'castEnd': sfx.fanfare(); break; case 'overhead': sfx.tone(46, 40, 3, { vol: 0.3, attack: 0.8, rev: 0.7 }); sfx.windChime(2); break;
      }
    }
  });
}
