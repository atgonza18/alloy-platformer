import { PAD, MenuRepeat } from './gamepad.mjs';

// These are the same sign lines shown on desktop and touch. Switch labels
// when the player changes devices without rebuilding the sector.
export function padSign(lines) {
  const title = lines[0].split(' · ')[0];
  switch(title) {
    case 'MOVE': return ['MOVE · LEFT STICK','Press A to jump. Look with the right stick.','Click the right stick to center the camera.'];
    case 'LIQUID SLIDE': return ['LIQUID SLIDE · B','Press B to melt or stand back up.','Hold LB for a quick slide.'];
    case 'DRIP THROUGH THE GRATE': return [title,'Press B to melt on top of the grate.'];
    case 'SPRING': return ['SPRING · Y','Then jump with A to launch up the cliffs.'];
    case 'BALL': return ['BALL · RB','Roll downhill for speed and launch off the ramp.'];
    case 'FORGE INFLATION': return [title,'Jump with A, then hold A again in the air.','RT boosts. B slams.'];
    case 'THE PRESS': return [title,'Hold LB to flow underneath. Nothing solid fits.'];
    case 'THE MOULD': return [title,'Press LT for White Heat, then B to melt into the slot.'];
    case 'SLAG': return [title,'Press LT for White Heat, then RB to roll through.'];
    case 'THE ROCKER': return [title,lines[1],'Press Y to sit on the plate as a spring.'];
    case 'THE STACK': return [title,'Press LT for heat, jump with A, then hold A again.'];
    case 'THE FERRY': return [title,'Jump the low flames. Hold LB under the high one.'];
    case 'THE METRONOMES': return [title,'Time your run between swings or slide under with LB.'];
  }
  return lines.map((s,i) => i ? s.replace(/\b(?:MAGNET|HEAT|Q)\b/g,'LT')
    .replace(/\b(?:ATTACK|F)\b/g,'X').replace('Tap LT','Press LT').replace('Tap X','Press X') : s);
}

const $ = id => document.getElementById(id);
const buttons = 'button:not(#turn,.melt,.warn,[disabled],[data-rematch]),summary';
function visibleButtons(panel) {
  return Array.from(panel.querySelectorAll(buttons)).filter(b=>b.getClientRects().length);
}
// Work from the actual responsive rows. Reading layout only on a
// navigation step keeps the play loop free of DOM measurements.
function neighbor(items, current, dir) {
  const vertical = dir === PAD.UP || dir === PAD.DOWN;
  const sign = dir === PAD.UP || dir === PAD.LEFT ? -1 : 1;
  const from = current.getBoundingClientRect();
  let best = current, score = Infinity;
  for (const b of items) {
    if (b === current) continue;
    const to = b.getBoundingClientRect();
    const x = to.left-from.left+(to.width-from.width)*.5;
    const y = to.top-from.top+(to.height-from.height)*.5;
    const along = sign*(vertical ? y : x);
    const across = Math.abs(vertical ? x : y);
    if (along <= 5 || (!vertical && across > Math.min(to.height,from.height)*.65)) continue;
    const cost = along + across*.47;
    if (cost < score) { best = b; score = cost; }
  }
  return best;
}

export class PadMenu {
  constructor() {
    this.repeat = new MenuRepeat();
    this.clear();
  }
  clear() {
    this.item?.classList.remove('pad-focus');
    this.item = this.panel = null;
    this.needCenter = false;
    this.repeat.reset();
  }
  focus(b) {
    if (!b || b === this.item) return;
    this.item?.classList.remove('pad-focus');
    this.item = b;
    b.classList.add('pad-focus');
    b.focus({preventScroll:true});
    b.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  select(panel) {
    if (this.panel === panel && this.item?.isConnected) return;
    const previous = this.panel;
    this.clear();
    const list = visibleButtons(panel);
    if (!list.length) return;
    this.panel = panel;
    // Don't let movement already held in play scroll past Resume.
    this.needCenter = panel.id === 'pause' || panel.id === 'win';
    const initial = panel.id === 'profiles' ? '.slot.ask .btn:not(.warn),.slot.new .primary'
      : panel.id === 'finishes' ? '.skin.active' : panel.id === 'options' ? '.btn-music' : '.primary';
    const restore = previous?.tagName === 'DIALOG' ? document.activeElement : null;
    this.focus(list.includes(restore) ? restore : list.find(b=>b.matches(initial)) || list.find(b=>b.matches('.ingot.on')) || list[0]);
  }
  update(panel, pad, now, back) {
    this.select(panel);
    if (!this.item) return;
    if (pad.down & PAD.B) { back(); return; }
    if (Math.max(Math.abs(pad.move.x),Math.abs(pad.move.y)) < .32) this.needCenter = false;
    const dir = this.needCenter ? 0 : this.repeat.read(pad.move, now);
    if (dir) this.focus(neighbor(visibleButtons(panel),this.item,dir));
    if (pad.down & PAD.A) {
      const input = $('prof-input');
      if (panel.id === 'profiles' && this.item.matches('.slot.new .primary') && !input.value.trim()) {
        input.value = input.placeholder;
      }
      this.item.click();
    }
  }
}
