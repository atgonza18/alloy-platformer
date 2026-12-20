// Keep the thumb independent of the look gesture and the action buttons.
// Losing pointer capture on a redraw is not the same as lifting a finger.
// Follow the original finger until it actually lifts or is cancelled.
export function bindStick(base, knob, events = window) {
  const stick = { x: 0, y: 0, pointer: null, reset, paint };
  let cx, cy, radius, x = 0, y = 0, dirty = false;

  function measure() {
    const r = base.getBoundingClientRect();
    radius = Math.max(1, r.width / 2);
    cx = r.left + radius;
    cy = r.top + r.height / 2;
  }
  function move(e) {
    if (e.pointerId !== stick.pointer) return;
    const dx = e.clientX - cx, dy = e.clientY - cy;
    const length = Math.hypot(dx, dy), scale = 1 / Math.max(radius, length);
    const nextX = dx * scale, nextY = dy * scale;
    if (nextX === x && nextY === y) return;
    x = nextX; y = nextY;
    const m = Math.min(1, length / radius);
    const gain = m < .12 ? 0 : (m - .12) / (.88 * m);
    stick.x = x * gain;
    stick.y = -y * gain;
    dirty = true;
  }
  function paint() {
    if (!dirty) return;
    dirty = false;
    knob.style.transform = x || y ? `translate3d(${x * radius * .6}px,${y * radius * .6}px,0)` : '';
  }
  function reset() {
    stick.pointer = null;
    stick.x = stick.y = x = y = 0;
    dirty = true;
    paint();
  }
  function end(e) {
    if (e.pointerId === stick.pointer) reset();
  }
  base.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (e.button !== 0) return;
    if (stick.pointer !== null) {
      // Recover if the OS took the old gesture without an up/cancel event.
      if (!e.isPrimary || e.pointerType !== 'touch') return;
      reset();
    }
    measure();
    stick.pointer = e.pointerId;
    try { base.setPointerCapture(e.pointerId); } catch (_) { /* window still receives in-page moves */ }
    move(e);
  });
  const options = { capture: true, passive: true };
  events.addEventListener('pointermove', move, options);
  events.addEventListener('pointerup', end, options);
  events.addEventListener('pointercancel', end, options);
  events.addEventListener('resize', () => {
    if (stick.pointer !== null) { measure(); dirty = true; }
  });
  return stick;
}
