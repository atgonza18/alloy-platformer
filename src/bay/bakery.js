// The lantern-square bakery. All positions are in the trail's X, S (minus Z)
// coordinates. The two optional discoveries use the existing saveable pull IDs,
// so no numbered collectible, profile or main objective needs migration.
export const OVEN = 'square-bakehouse',
  TREAT = 'square-first-batch',
  switchAt = { x: -18, s: 113.86, r: .68 },
  bakeryLift = { id: 'bakery-steam', x: -20.9, s: 112.05, r: 1.48, y0: 0, y1: 23.55, how: 'steam', max: 1 },
  breakfast = { x: -21.45, s: 120.25, y: 20 };
const near = (p, spot, radius) => (p.x - spot.x) ** 2 + (p.s - spot.s) ** 2 < radius ** 2;
const canPlay = p => p.owned && !p.pocket && !p.won && !p.boss && !p.draining && !p.swim && p.mode === 'run';

export function ventAt(p,x,s,y) {
  if (y < -.08 || y > bakeryLift.y1 + .2 || Math.abs(x - bakeryLift.x) >= bakeryLift.r || !canPlay(p)) return null;
  if (p.giant || !p.pulled.has(OVEN) || (x - bakeryLift.x)**2 + (s - bakeryLift.s)**2 >= bakeryLift.r**2) return null;
  return bakeryLift;
}
export function bakeryStep(p) {
  if (p.x < -28 || p.x > -12 || p.s < 104 || p.s > 129 || !canPlay(p) || !p.ground) return;
  if (!p.pulled.has(OVEN)) {
    if (!p.tiny || p.sizeT < 1 || Math.abs(p.y) > .32 || !near(p, switchAt, switchAt.r)) return;
    p.pulled.add(OVEN);
    p.say('Oven lit! Ride the steam to the roof', 2.4);
    p.event('oven', switchAt);
  } else if (!p.pulled.has(TREAT) && Math.abs(p.y - breakfast.y) < .8 &&
             near(p, breakfast, p.giant ? 5.5 : 1.4)) {
    p.pulled.add(TREAT);
    p.hp = 3;
    p.say('First batch! Temper restored', 3);
    p.event('first-batch', breakfast);
  }
}
export function bakeryHint(p) {
  if (p.x < -28 || p.x > -10 || p.s < 104 || p.s > 127 || !canPlay(p) || p.pulled.has(TREAT)) return '';
  if (p.pulled.has(OVEN)) {
    if (p.y > 19 && near(p, breakfast, 12)) return 'Follow the scent to the golden bun';
    if (p.updraft === bakeryLift) return p.tiny ? 'Grow once to ride higher' : 'At the top, steer toward the roof';
    if (p.y < 2 && near(p, bakeryLift, 6.2)) return p.giant ? 'Shrink to ride the steam' : 'Ride the bakery steam';
  } else if (p.y < 2.6 && near(p, switchAt, 7.8)) {
    return p.tiny ? 'Step on the copper button' : 'Shrink to light the bakery';
  }
  return '';
}
