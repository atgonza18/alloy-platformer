// Midnight Orchard: what this level says and sounds like. The frame round it is src/shell.js.
import { openStore } from './store.js';
import { createView } from './view.js';
import { openShell } from '../shell.js';
import { LOOKS } from '../lux.js';
import { Trail, STEP } from './trail.js';
import { arm, foeSound } from './foes.js';
import { armVesper, withFight } from './vesper.js';
import { armBloom, bloomSound } from './bloom.js';
import { armPlay } from './play.js';
arm(Trail);
armPlay(Trail);
armBloom(Trail);
armVesper(Trail);
export async function openOrchard(host) {
  await openStore();
  return openShell(host, withFight({
    lede: 'Three worlds grow on one tree. Find the ring, turn gravity over, and bring Vesper her eight lost moonlets.', n: 5, sector: 'Sector 5', name: 'Midnight Orchard', Trail, STEP, parts: Trail.parts, createView, track: 7, look: LOOKS.orchard, lightName: 'Great Lantern lit', doorName: 'Vesper\u2019s gate opens', warmOwned: true,
    power: { verb: 'Flip', name: 'Gravity Yoke', line: 'Down is wherever you say it is', how: k => `${k} · turn gravity over`, need: 'You need the ring for that' }, boss: 'Vesper', bossLine: 'Wake her three lanterns', winTitle: 'The orchard wakes', winLine: 'Three lanterns lit',
    strayName: 'Moonlet', strayIcon: '<path fill="currentColor" d="M16 20C6 26 2 19 5 12c5-1 9 2 11 6 2-4 6-7 11-6 3 7-1 14-11 8Z"/><path d="M14 12 11 5M18 12l3-7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>', allHome: 'All eight moonlets are home with Vesper.', reunion: ['Home again', 'All eight moonlets, back under her wings'],
    hot: ['Flip now', 'Flip away from the gold side'], powerHot: /^Flip/, key: (o, pad, touch) => /^Strike/.test(o) ? pad ? 'X' : touch ? 'Attack' : 'F' : /^Flip/.test(o) ? pad ? 'LT' : touch ? 'Flip' : 'Q' : /liquid|melt/i.test(o) ? pad ? 'B' : touch ? 'Melt' : 'Shift' : /spring/i.test(o) ? pad ? 'Y' : touch ? 'Spring' : 'Z' : /ball|roll/i.test(o) ? pad ? 'RB' : touch ? 'Ball' : 'X' : /^Jump/.test(o) ? pad ? 'A' : touch ? 'Jump' : 'Space' : '',
    feel(e, d, h) { if (['foe:crack', 'foe:coat', 'foe:pop', 'foe:finale', 'foe:rip', 'foe:bigfall', 'foe:hit'].includes(e)) h.hitStop(0.06); if (e === 'clasp') h.hitStop(0.09); if (['beat', 'clang', 'smash'].includes(e)) h.hitStop(0.05); if (e === 'worn') h.say('Flip whenever thorns block the way, and wherever you are curious', 3.5); },
    sound(e, d, p, sfx) {
      foeSound(e, d, p, sfx);
      if (bloomSound(e, d, p, sfx)) return;
      if (e === 'play:slide') { sfx.dash(); sfx.noise(1.2, 900, 5200, { vol: 0.12, q: 1.2, rev: 0.4 }); for (let i = 0; i < 7; i++) sfx.bell(523 * Math.pow(2, [0, 4, 7, 11, 12, 16, 19][i] / 12), 1.0, 0.045, i * 0.07); } else if (e === 'play:hop') sfx.tone(420, 900, 0.16, { vol: 0.08, type: 'triangle' }); else if (e === 'play:touch') sfx.swish(); else if (e === 'play:snag') { sfx.bonk(); sfx.noise(0.25, 2600, 500, { vol: 0.2 }); } else if (e === 'play:clean') { sfx.chime(4); for (let i = 0; i < 5; i++) sfx.bell(784 * Math.pow(2, [0, 4, 7, 12, 16][i] / 12), 1.4, 0.06, i * 0.06); }
      if (e === 'play:well') { sfx.windChime(2); sfx.tone(180, 720, 0.9, { vol: 0.07, type: 'triangle', attack: 0.2, rev: 0.6 }); } else if (e === 'play:swim') sfx.tone(360, 760, 0.28, { vol: 0.07, type: 'triangle', rev: 0.4 }); else if (e === 'play:throw') { sfx.swish(); sfx.tone(300, 1100, 0.4, { vol: 0.09, rev: 0.4 }); } else if (e === 'play:drum') { sfx.tone(130, 52, 0.6, { vol: 0.42 }); sfx.boing(); sfx.gongHit(); } else if (e === 'play:swing') { sfx.bell(659, 1.6, 0.08); sfx.bell(988, 1.2, 0.05, 0.08); } else if (e === 'play:release') { sfx.boing(); sfx.swish(); } else if (e === 'play:land') sfx.bell(1175, 0.8, 0.04);
    switch (e) {
      case 'jump': p.form === 2 ? sfx.boing() : sfx.jump(); break; case 'land': sfx.land(d); break; case 'drop': sfx.droplet(false); break; case 'core': sfx.core(); break; case 'morph': if (p.mode !== 'gift') p.form ? sfx.morph() : sfx.unmorph(); break; case 'spin': sfx.swish(); break; case 'float': sfx.inflate(); break; case 'smash': sfx.wallSmash(); break; case 'bounce': sfx.boing(); break;
      case 'checkpoint': sfx.checkpoint(); break; case 'hurt': sfx.hurt(); sfx.cellLost?.(p.hp); break; case 'lost': sfx.die(); break; case 'beat': sfx.enemyPop(); break; case 'clang': sfx.helmetClang(); break; case 'dizzy': sfx.bonk(); break; case 'wind': sfx.enemyAlert(); break; case 'roll': sfx.dash(); break; case 'peek': sfx.windChime(1); break; case 'dive': sfx.swish(); break; case 'swell': sfx.tone(110, 220, 0.9, { vol: 0.10, type: 'triangle' }); break; case 'slam': sfx.slam(); break; case 'aim': sfx.tone(520, 1400, 0.85, { vol: 0.045, type: 'triangle' }); break; case 'silk': sfx.noise(0.16, 5200, 1500, { vol: 0.2, q: 2 }); break;
      case 'flip': sfx.tone(p.side > 0 ? 780 : 300, p.side > 0 ? 260 : 820, 0.32, { vol: 0.10, rev: 0.5 }); sfx.tone(70, 48, 0.3, { vol: 0.22 }); sfx.bell(p.side > 0 ? 392 : 784, 0.8, 0.07, 0.08); break;
      // The ring: a held breath, a heartbeat, the lock, and the drop into the sky
      case 'reunion': sfx.fanfare(); for (let i = 0; i < 8; i++) sfx.bell(784 * Math.pow(2, [0, 3, 5, 7, 10, 12, 15, 17][i] / 12), 1.8, 0.06, i * 0.12); break; case 'gift': sfx.duck(6.2); sfx.windChime(2); sfx.tone(55, 58, 3.2, { vol: 0.20, attack: 0.8 }); break; case 'stir': for (let i = 0; i < 9; i++) sfx.bell([587, 659, 880, 988, 1175, 1319, 1568, 1760, 2349][i], 1.4, 0.032, 0.15 + i * 0.2); break; case 'lift': sfx.riser(); sfx.tone(82, 330, 2.3, { vol: 0.09, type: 'triangle', attack: 0.5, rev: 0.6 }); for (const t of [0.4, 0.95, 1.4, 1.75, 2.0]) sfx.tone(64, 42, 0.2, { vol: 0.32, delay: t }); break;
      case 'melt': sfx.morph(); sfx.splash(0.7); break; case 'clasp': sfx.helmetClang(); sfx.tone(1240, 1180, 0.9, { vol: 0.10, rev: 0.7 }); sfx.bell(1568, 2.4, 0.09); break; case 'born': sfx.tone(120, 32, 1.1, { vol: 0.5 }); sfx.noise(0.9, 5200, 260, { vol: 0.24, rev: 0.5 }); sfx.tada(); break; case 'snap': sfx.tone(240, 1100, 0.5, { vol: 0.10, rev: 0.4 }); sfx.noise(0.5, 400, 4200, { vol: 0.12, q: 1.5 }); break; case 'bang': sfx.slam(); sfx.land(1); sfx.gongHit(); break; case 'worn': sfx.fanfare(); break;
      case 'boss': sfx.setTrack(5); sfx.screech(); sfx.windChime(2); break; case 'warn': sfx.tone(300, 760, 0.9, { vol: 0.08, type: 'triangle', rev: 0.3 }); break; case 'gust': sfx.noise(0.8, 3800, 500, { vol: 0.32, rev: 0.4 }); sfx.tone(90, 40, 0.5, { vol: 0.25 }); break; case 'lock': sfx.chime(2 + p.lit); sfx.tone(440, 1100, 1.0, { vol: 0.06, type: 'triangle' }); break; case 'dust': sfx.noise(0.5, 6000, 1800, { vol: 0.2, rev: 0.4 }); break; case 'lit': sfx.core(); sfx.bell([523, 659, 784][d - 1], 2.4, 0.12); break; case 'sleep': sfx.hurt(); break; case 'won': sfx.setTrack(7); sfx.win(); break;
    }
    }
  }));
}
