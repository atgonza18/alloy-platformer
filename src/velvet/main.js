// The Velvet Theatre: what this level says and sounds like. The frame round it is src/shell.js.
import { createView } from './view.js';
import { openShell } from '../shell.js';
import { LOOKS } from '../lux.js';
import { Masque, STEP } from './trail.js';
import { arm, foeSound, duelBot } from './foes.js';
import { sounds } from './sounds.js';
import { showtime } from './showtime.js';
import { showSound } from './showhud.js';
arm(Masque); Masque.bot = duelBot; showtime(Masque);
export async function openVelvet(host) {
  return openShell(host, {
    lede: 'An old opera house where the shadows are solid. Find the pin, step into your own shadow, light the three Great Lamps and see who is behind the curtain.', n: 8, sector: 'Sector 8', name: 'The Velvet Theatre', Trail: Masque, STEP, parts: Masque.parts, createView, track: 10, look: LOOKS.velvet, mapTheme: 'velvet', mapLayers: { under: 'Below stage', road: 'The house', over: 'Up high' }, lightName: 'Great Lamp lit', doorName: 'Curtain up', lightLine: 'The house lights go down. Take your place.',
    power: { verb: 'Pin', name: 'Silhouette Pin', line: 'Step into your own shadow', how: k => `${k} · step into your shadow on a lit silk, and out again`, need: 'You need the onyx pin for that' }, boss: 'Fable', bossLine: 'He aims to miss. Somebody else is pulling', winHold: 7.6, winTitle: 'Curtain call', winLine: 'Fable takes his bow without strings',
    strayName: 'Kit', strayIcon: '<path d="M6 5l4 6a9 9 0 0 1 12 0l4-6 1 12-7 9h-8l-7-9z" fill="currentColor"/><circle cx="12.500" cy="16" r="1.600" fill="#1a0d2e"/><circle cx="19.500" cy="16" r="1.600" fill="#1a0d2e"/>', allHome: 'All eight Kits are home with Fable.', reunion: ['Home again', 'All eight Kits, back in the light'],
    hot: ['Jump the red thread', 'Stand on a brass star', 'Stay on the star', 'Move aside', 'Stand in his light', 'Pin: step into your shadow', 'Ride the sails up', 'Jump to the red string', 'Strike the red string', 'Get the red string between you', 'Up on the roof by the red string', 'Jump over the jaws', 'Strike the shears', 'Strike the handle, or step out', 'Jump on the handle', 'Hold the Pin: lift him', 'Walk with him', 'Run from the round shadow', 'Strike the fist', 'Find the gap', 'Jump: strike the hand', 'Pin: pull!'], powerHot: /^(Pin|Step|Hold)/, key: (o, pad, touch) => /^Strike/.test(o) ? pad ? 'X' : touch ? 'Attack' : 'F' : /^(Pin|Step|Hold)/.test(o) ? pad ? 'LT' : touch ? 'Pin' : 'Q' : /melt/i.test(o) ? pad ? 'B' : touch ? 'Melt' : 'Shift' : /spring/i.test(o) ? pad ? 'Y' : touch ? 'Spring' : 'Z' : /ball|roll/i.test(o) ? pad ? 'RB' : touch ? 'Ball' : 'X' : /^(Jump|Let go)/.test(o) ? pad ? 'A' : touch ? 'Jump' : 'Space' : '',
    feel(e, d, h) { if (e === 'hand:come' || e === 'boss') { const b = document.querySelector('#boss-bar b'); if (b) b.textContent = e === 'boss' ? 'Fable' : 'The Hand'; if (e === 'hand:come') h.banner('The Hand', 'It has come for its puppet'); } if (['foe:crack', 'foe:pop', 'foe:finale', 'foe:bigfall', 'foe:hit', 'foe:lock', 'foe:strand', 'foe:foxbite', 'foe:clapsnap', 'giant', 'hand:slam', 'hand:free'].includes(e)) h.hitStop(0.06); if (e === 'clasp' || e === 'hand:hit') h.hitStop(0.09); if (e === 'hand:break') h.hitStop(0.16); if (e === 'bang') h.hitStop(0.07); if (['beat', 'clang', 'burst'].includes(e)) h.hitStop(0.05); if (e === 'worn') h.say('Stand in the light. Your shadow is the way in', 3.5); },
    sound(e, d, p, sfx) {
      if (showSound(e, d, p, sfx)) return; foeSound(e, d, p, sfx); if (sounds(e, d, p, sfx)) return;
      switch (e) {
        case 'jump': p.form === 2 ? sfx.boing() : sfx.jump(); break; case 'land': sfx.land(d); break;
        case 'drop': sfx.droplet(false); break; case 'core': sfx.core(); break; case 'morph': if (p.mode !== 'gift') d ? sfx.morph() : sfx.unmorph(); break; case 'float': sfx.inflate(); break; case 'spin': sfx.swish(); break; case 'bounce': sfx.boing(); break; case 'checkpoint': sfx.checkpoint(); break; case 'hurt': case 'hit': sfx.hurt(); break; case 'lost': sfx.die(); break; case 'beat': sfx.enemyPop(); break; case 'clang': sfx.helmetClang(); break; case 'dizzy': sfx.bonk(); break; case 'wind': sfx.enemyAlert(); break; case 'roll': sfx.dash(); break; case 'burst': sfx.wallSmash(); break;
        case 'pull': sfx.lever(); break; case 'grind': sfx.rideOn(); break; case 'dull': sfx.bonk(); break; case 'mantle': sfx.swish(); break; case 'locked': sfx.bonk(); break; case 'reunion': sfx.fanfare(); [784, 880, 988, 1175, 1319, 1568, 1760, 1976].forEach((f, i) => sfx.bell(f, 1.7, 0.06, i * 0.12)); break; case 'slam': if (p.mode !== 'gift') sfx.slam(); break;
        case 'boss': sfx.setTrack(5); break; case 'won': sfx.setTrack(10); sfx.win(); break;
      }
    }
  });
}
