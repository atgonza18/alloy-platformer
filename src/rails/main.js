// The Twinrail Express: what this level says and sounds like. The frame round it is src/shell.js.
import { createView } from './view.js';
import { openShell } from '../shell.js';
import { LOOKS } from '../lux.js';
import { Twin, STEP } from './trail.js';
import { arm, foeSound } from './foes.js';
import { sounds } from './sounds.js';
arm(Twin);
export async function openRails(host) {
  return openShell(host, {
    lede: 'Two trains race through the Alps, and every carriage is a little world of its own. Find the cuff, team up with your own echo, sound the three whistles and stop a runaway mammoth.', n: 9, sector: 'Sector 9', name: 'The Twinrail Express', Trail: Twin, STEP, parts: Twin.parts, createView, track: 11, look: LOOKS.rails, look2: { grade: { ...LOOKS.rails.grade, light: [-0.51, 0.41, -0.75], ray: [0.42, 0.24, 0.12] } }, mapTheme: 'snow', mapLayers: { under: 'Underneath', road: 'The trains', over: 'Up high' }, lightName: 'Signal Whistle', doorName: 'The great tunnel', lightLine: 'Both engines answer. Hold on to something.',
    power: { verb: 'Echo', name: 'Aftercast Cuff', line: 'Two Kilns, one brass heartbeat', how: k => `${k} · Echo on a pedal or vault in the air. Tap again to swap`, need: 'You need the brass hourglass for that' }, boss: 'Tolliver', bossLine: 'His brakes are gone and he is scared', winHold: 7, winTitle: 'End of the line', winLine: 'Tolliver can stop now',
    strayName: 'Calf', strayIcon: '<path d="M7 19a9 8 0 0 1 18 0v4H7z" fill="currentColor"/><path d="M23 13c4-1 6 1 6 5s-2 5-3 5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/><circle cx="11" cy="25" r="3" fill="currentColor"/><circle cx="21" cy="25" r="3" fill="currentColor"/><circle cx="20" cy="16" r="1.500" fill="#1a0d2e"/>', allHome: 'All eight Calves are home with Tolliver.', reunion: ['Home again', 'All eight Calves, coupled up'],
    hot: [], powerHot: /^(Echo|Hold|Swap)/, key: (o, pad, touch) => /^Strike/.test(o) ? pad ? 'X' : touch ? 'Attack' : 'F' : /^(Echo|Swap|Hold|Vault)/.test(o) ? pad ? 'LT' : touch ? 'Echo' : 'Q' : /melt|stay low/i.test(o) ? pad ? 'B' : touch ? 'Melt' : 'Shift' : /spring/i.test(o) ? pad ? 'Y' : touch ? 'Spring' : 'Z' : /ball|roll|surf/i.test(o) ? pad ? 'RB' : touch ? 'Ball' : 'X' : /^(Jump|Let go|Leap)/.test(o) ? pad ? 'A' : touch ? 'Jump' : 'Space' : '',
    feel(e, d, h) { if (['foe:crack', 'foe:pop', 'foe:finale', 'foe:bigfall', 'foe:hit', 'foe:lock', 'foe:brake', 'pair', 'swap'].includes(e)) h.hitStop(0.05); if (e === 'clasp') h.hitStop(0.09); if (e === 'bang') h.hitStop(0.07); if (['beat', 'clang', 'burst'].includes(e)) h.hitStop(0.05); if (e === 'worn') h.say('Echo on a switch. Strike to send a pulse to your twin', 3.8); },
    sound(e, d, p, sfx) {
      foeSound(e, d, p, sfx); if (sounds(e, d, p, sfx)) return;
      switch (e) {
        case 'vault': d?.perfect ? sfx.boing() : sfx.swish(); break;
        case 'relay': sfx.swish(); break; case 'relayHit': sfx.helmetClang(); break;
        case 'jump': p.form === 2 ? sfx.boing() : sfx.jump(); break; case 'land': sfx.land(d); break;
        case 'drop': sfx.droplet(false); break; case 'core': sfx.core(); break; case 'morph': if (p.mode !== 'gift') d ? sfx.morph() : sfx.unmorph(); break; case 'float': sfx.inflate(); break; case 'spin': sfx.swish(); break; case 'bounce': sfx.boing(); break; case 'checkpoint': sfx.checkpoint(); break; case 'hurt': case 'hit': sfx.hurt(); break; case 'lost': sfx.die(); break; case 'beat': sfx.enemyPop(); break; case 'clang': sfx.helmetClang(); break; case 'dizzy': sfx.bonk(); break; case 'wind': sfx.enemyAlert(); break; case 'roll': sfx.dash(); break; case 'burst': sfx.wallSmash(); break;
        case 'pull': sfx.lever(); break; case 'mantle': sfx.swish(); break; case 'locked': case 'deny': sfx.bonk(); break; case 'unhook': sfx.swish(); break; case 'dive': case 'surface': sfx.splash(0.6); break; case 'reunion': sfx.fanfare(); [784, 880, 988, 1175, 1319, 1568, 1760, 1976].forEach((f, i) => sfx.bell(f, 1.7, 0.06, i * 0.12)); break; case 'slam': if (p.mode !== 'gift') sfx.slam(); break;
        case 'boss': sfx.setTrack(5); break; case 'won': sfx.setTrack(11); sfx.win(); break;
      }
    }
  });
}
