// W3C standard layout. Button edges survive skipped renders, and one
// controller owns the character until unplugged. No device IDs are stored.
export const PAD = Object.freeze({
  A:1, B:2, X:4, Y:8, LB:16, RB:32, LT:64, RT:128,
  VIEW:256, MENU:512, LS:1024, RS:2048,
  UP:4096, DOWN:8192, LEFT:16384, RIGHT:32768
});

function supported(p) {
  if (!p || p.connected === false || p.axes.length < 4 || p.buttons.length < 16) return false;
  // Some Xbox drivers provide the standard 4 axes and 16/17 buttons
  // without a mapping label. Never treat raw six-axis triggers as a stick.
  return p.mapping === 'standard' || (!p.mapping && /xbox|xinput/i.test(p.id) &&
    p.axes.length === 4 && p.buttons.length <= 17);
}

function axis(n) { return Number.isFinite(n) ? Math.max(-1, Math.min(1,n)) : 0; }
function stick(out, x, y, zone) {
  const d = Math.sqrt(x*x+y*y);
  if (d <= zone) { out.x = out.y = 0; return; }
  const gain = (Math.min(1,d)-zone) / ((1-zone)*d);
  out.x = x*gain;
  out.y = -y*gain;
}
function buttons(p, prev) {
  let bits = 0;
  for (let i=0; i<16; i++) {
    const b = p.buttons[i], bit = 1<<i;
    if (!b) continue;
    const trigger = i === 6 || i === 7;
    const active = trigger && Number.isFinite(b.value)
      ? b.value >= ((prev & bit) ? .28 : .54)
      : b.pressed || b.value >= .5;
    if (active) bits |= bit;
  }
  return bits;
}
export class Controller {
  constructor() {
    this.move = {x:0,y:0};
    this.look = {x:0,y:0};
    this.index = -1;
    this.held = this.down = this.up = 0;
    this.active = this.lost = this.connected = false;
    this.blocked = 0;
    this.requireRest = this.centerSticks = false;
  }
  // Tab changes must not fire held buttons into a newly focused menu.
  suspend() {
    this.requireRest = true;
    this.centerSticks = true;
    this.clear();
  }
  clear() {
    this.held = this.down = this.up = this.blocked = 0;
    this.move.x = this.move.y = this.look.x = this.look.y = 0;
    this.active = false;
  }
  read(pads) {
    this.down = this.up = 0;
    this.lost = false;
    let p = this.index >= 0 && pads[this.index];
    if (this.index >= 0 && !supported(p)) {
      this.index = -1;
      this.lost = true;
      this.clear();
    }
    this.connected = false;
    if (this.index < 0) {
      for (let i=0; i<pads.length; i++) {
        const next = pads[i];
        if (!supported(next)) continue;
        this.connected = true;
        if (this.lost) continue;
        if (buttons(next,0) || Math.hypot(next.axes[0],next.axes[1]) > .2 ||
            Math.hypot(next.axes[2],next.axes[3]) > .2) {
          this.index = i;
          p = next;
          break;
        }
      }
      if (this.index < 0) {
        this.requireRest = this.centerSticks = this.lost && this.connected;
        return;
      }
    }
    this.connected = true;
    const bits = buttons(p,this.held | this.blocked);
    if (this.requireRest) { this.blocked = bits; this.requireRest = false; }
    this.blocked &= bits;
    const held = bits & ~this.blocked;
    this.down = held & ~this.held;
    this.up = this.held & ~held;
    this.held = held;
    stick(this.move,axis(p.axes[0]),axis(p.axes[1]),.17);
    stick(this.look,axis(p.axes[2]),axis(p.axes[3]),.2);
    if (this.centerSticks) {
      this.centerSticks = !!(this.move.x || this.move.y || this.look.x || this.look.y);
      this.move.x = this.move.y = this.look.x = this.look.y = 0;
    }
    const dx = !!(held & PAD.RIGHT)-!!(held & PAD.LEFT);
    const dy = !!(held & PAD.UP)-!!(held & PAD.DOWN);
    if (dx || dy) stick(this.move, dx, -dy, 0);
    this.active = !!(held || this.move.x || this.move.y || this.look.x || this.look.y);
  }
}

// A deliberate first step, a delay, then a gentle repeat. Hysteresis
// prevents a held analog stick near the threshold from skipping items.
export class MenuRepeat {
  constructor() { this.reset(); }
  reset() { this.dir = this.next = 0; }
  read(move,now) {
    const x = Math.abs(move.x), y = Math.abs(move.y);
    if (Math.max(x,y) < (this.dir ? .32 : .56)) { this.reset(); return 0; }
    const dir = x>y ? (move.x>0 ? PAD.RIGHT : PAD.LEFT) : (move.y>0 ? PAD.UP : PAD.DOWN);
    if (this.dir === dir && now < this.next) return 0;
    this.next = now + (this.dir === dir ? 150 : 370);
    this.dir = dir;
    return dir;
  }
}
