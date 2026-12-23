// Thimble Bay: what this level says and sounds like. The frame round it is src/shell.js.
import { createView } from './view.js';
import { openShell } from '../shell.js';
import { LOOKS } from '../lux.js';
import { Bay, STEP } from './trail.js';
import { arm, foeSound } from './foes.js';
import * as TRAIL from './trail.js';
import * as FOES from './foes.js';
import { sounds, bySize } from './sounds.js';
arm(Bay);
export async function openBay(host) {
  if (host.fixed) globalThis.__bay = { TRAIL, FOES }; // only for the test player (?pr=1)
  return openShell(host, {
    lede: 'A harbour city on the night of its lantern festival, and you can be as big as a tower or as small as a mouse in it. Find the Bellows Heart, light the three Great Lanterns, and see what the noise has woken.', n: 10, sector: 'Sector 10', name: 'Thimble Bay', Trail: Bay, STEP, parts: Bay.parts, createView, track: 12, look: LOOKS.bay, mapTheme: 'neon', mapLayers: { under: 'Tiny places', road: 'The city', over: 'Up high' }, lightName: 'Great Lantern', doorName: 'The festival begins', lightLine: 'The whole city is lit. Look at the bay.',
    power: { verb: 'Grow', second: 'Shrink', name: 'Bellows Heart', line: 'Breathe in and be a giant', how: k => k === 'LT' ? 'RT grows, LT shrinks' : k === 'Q' ? 'E grows, Q shrinks' : 'Two buttons: Grow and Shrink', need: 'You need the bellows on Lantern Square for that' }, boss: 'The Dread of the Deep', bossLine: 'He cannot see where he is going', winHold: 7, winTitle: 'A very small thing', winLine: 'Bit is home. Dumpling can sleep',
    strayName: 'Thimbling', strayIcon: '<path d="M10 14c0-6 2-9 6-9s6 3 6 9z" fill="currentColor"/><path d="M8 14h16v2.500H8z" fill="currentColor"/><circle cx="16" cy="22" r="6.500" fill="currentColor"/><circle cx="13.800" cy="21.500" r="1.200" fill="#1a0d2e"/><circle cx="18.200" cy="21.500" r="1.200" fill="#1a0d2e"/>', allHome: 'All eight Thimblings are home.', reunion: ['Home again', 'All eight Thimblings, hand in hand'],
    hot: [], powerHot: /^(Grow|Shrink|Back to|Be )/, key: (o, pad, touch) => /^Jump/.test(o) ? pad ? 'A' : touch ? 'Jump' : 'Space' : /shrink|tiny|small/i.test(o) ? pad ? 'LT' : touch ? 'Shrink' : 'Q' : /grow|giant/i.test(o) ? pad ? 'RT' : touch ? 'Grow' : 'E' : /strike/i.test(o) ? pad ? 'X' : touch ? 'Attack' : 'F' : /melt/i.test(o) ? pad ? 'B' : touch ? 'Melt' : 'Shift' : /spring/i.test(o) ? pad ? 'Y' : touch ? 'Spring' : 'Z' : /\bball|\broll/i.test(o) ? pad ? 'RB' : touch ? 'Ball' : 'X' : /^(Jump|Let go)/.test(o) ? pad ? 'A' : touch ? 'Jump' : 'Space' : '',
    feel(e, d, h) { if (['foe:crack', 'foe:pop', 'foe:finale', 'foe:bigfall', 'foe:hit', 'foe:lock', 'foe:catch', 'foe:push', 'jackpot', 'stomp', 'placed'].includes(e)) h.hitStop(0.05); if (e === 'clasp') h.hitStop(0.09); if (e === 'bang') h.hitStop(0.07); if (['beat', 'clang', 'burst'].includes(e)) h.hitStop(0.05); if (e === 'worn') h.say('Grow: one size up. Shrink: one down, twice for tiny', 3.8); },
    sound(e, d, p, sfx) {
      if (e === 'oven') { sfx.lever(); sfx.bell(523.25, .6, .08, .18); return; }
      if (e === 'first-batch') { [523.25, 659.25, 784, 1046.5].forEach((f, i) => sfx.bell(f, .85, .09, i * .12)); return; }
      foeSound(e, d, p, sfx); if (sounds(e, d, p, sfx)) return; const own = bySize(p, sfx);
      switch (e) {
        case 'jump': p.form === 2 ? own.boing() : own.jump(); break; case 'land': own.land(d); break;
        case 'drop': sfx.droplet(false); break; case 'core': sfx.core(); break; case 'morph': if (p.mode !== 'gift') d ? sfx.morph() : sfx.unmorph(); break; case 'float': sfx.inflate(); break; case 'spin': own.swish(); break; case 'bounce': sfx.boing(); break; case 'checkpoint': sfx.checkpoint(); break; case 'hurt': case 'hit': sfx.hurt(); break; case 'lost': sfx.die(); break; case 'beat': sfx.enemyPop(); break; case 'clang': own.helmetClang(); break; case 'dizzy': sfx.bonk(); break; case 'wind': sfx.enemyAlert(); break; case 'roll': sfx.dash(); break; case 'burst': sfx.wallSmash(); break;
        case 'pull': sfx.lever(); break; case 'mantle': own.swish(); break; case 'locked': case 'deny': sfx.bonk(); break;  case 'dive': case 'surface': sfx.splash(0.6); break; case 'reunion': sfx.fanfare(); [784, 880, 988, 1175, 1319, 1568, 1760, 1976].forEach((f, i) => sfx.bell(f, 1.7, 0.06, i * 0.12)); break; case 'slam': if (p.mode !== 'gift') sfx.slam(); break;
        case 'boss': sfx.setTrack(5); break; case 'won': sfx.setTrack(12); sfx.win(); break;
      }
    }
  });
}
