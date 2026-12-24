// The Maker's Workbench: where everything stands. x to the right, s away from the start (world z = -s), y up. Kiln is 1.1 high.
export const BENCH = { x0: -46, x1: 46, s0: -14, s1: 64, y: 0 }, SHELF = { x0: -46, x1: 46, s0: 66, s1: 85, y: 12 }, WALL = 86, START = { x: 0, s: -7 };
// The ten worlds: x, s, y of the middle of the model (footprint radius 7), and the mouth of the groove he pours himself into
export const WORLDS = [
  { n: 1, name: 'Galactic Nebula', x: -21, s: 9, y: 0 }, { n: 2, name: 'Chime-Spires', x: 21, s: 13, y: 0 }, { n: 3, name: 'The Crucible', x: -23, s: 29, y: 0 }, { n: 4, name: 'Quench Gardens', x: 22, s: 33, y: 0 }, { n: 5, name: 'Midnight Orchard', x: -21, s: 49, y: 0 }, { n: 6, name: 'The Foldworks', x: 21, s: 53, y: 0 },
  { n: 7, name: 'Sunspool Canyon', x: -34, s: 76.5, y: 12 }, { n: 8, name: 'The Velvet Theatre', x: -11.5, s: 77, y: 12 }, { n: 9, name: 'The Twinrail Express', x: 11.5, s: 77, y: 12 }, { n: 10, name: 'Thimble Bay', x: 34, s: 76.5, y: 12 }
];
for (const w of WORLDS) { const up = w.n > 6; if (up) { w.mx = w.x; w.s = 77.6; w.ms = 68.5; w.ex = -Math.sign(w.x); w.es = 0.12; } else { const m = Math.sign(-w.x); w.mx = w.x + m * 9.4; w.ms = w.s - 1.5; w.ex = m; w.es = -0.16; } w.yaw = up ? 0 : Math.sign(-w.x) * 0.62; } // yaw: the model's front (its +z) turned toward the river
// The silver river down the middle of the bench: [x, s, half width]
export const RIVER = [[0, -3.5, 1.5], [-2.6, 5, 1.6], [1.6, 13, 1.7], [3.4, 21, 1.7], [-1.4, 30, 1.7], [-3.6, 39, 1.7], [1.0, 48, 1.7], [2.2, 57, 1.6], [0, 63, 1.5]];
// Things to climb. kind tells the room how to draw it; y is the top, h how far down it goes. r: round, else w (x) by d (s)
export const DECKS = [
  { id: 'bench', kind: 'bench', x: 0, s: 25, w: 92, d: 78, y: 0, h: 3 }, { id: 'shelf', kind: 'shelf', x: 0, s: 75.5, w: 92, d: 19, y: 12, h: 1.2 },
  // a stair of old books up to the shelf on the left
  { id: 'bk1', kind: 'book', x: -41, s: 46, w: 7, d: 5, y: 1.9, h: 1.9 }, { id: 'bk2', kind: 'book', x: -42, s: 51, w: 6.6, d: 5, y: 3.9, h: 3.9 }, { id: 'bk3', kind: 'book', x: -41, s: 56, w: 7, d: 5, y: 5.9, h: 5.9 }, { id: 'bk4', kind: 'book', x: -36, s: 60, w: 5, d: 7, y: 7.9, h: 7.9 }, { id: 'bk5', kind: 'book', x: -31, s: 61, w: 5, d: 6, y: 9.9, h: 9.9 },
  // tins and reels of wire on the right
  { id: 'tn1', kind: 'tin', x: 40, s: 44, r: 2.6, y: 2, h: 2 }, { id: 'tn2', kind: 'tin', x: 42, s: 49.5, r: 2.6, y: 4, h: 4 }, { id: 'tn3', kind: 'reel', x: 40.5, s: 55, r: 2.6, y: 6, h: 6 }, { id: 'tn4', kind: 'tin', x: 36.5, s: 60, r: 2.4, y: 8, h: 8 }, { id: 'tn5', kind: 'reel', x: 31.5, s: 62, r: 2.3, y: 10, h: 10 },
  // the pincushion in the middle: a big bounce straight up to the shelf
  { id: 'pin', kind: 'pincushion', x: 9, s: 61.5, r: 2.4, y: 1.7, h: 1.7, bounce: 25.5 },
  // the vice, the box of shavings, blocks, a ruler for a bridge
  { id: 'vice', kind: 'vice', x: -38, s: -5, w: 8, d: 6, y: 6, h: 6 }, { id: 'vs1', kind: 'block', x: -31.5, s: -6, w: 3.4, d: 3.4, y: 2, h: 2 }, { id: 'vs2', kind: 'block', x: -34, s: 1, w: 3, d: 3, y: 4, h: 4 },
  { id: 'dr1', kind: 'block', x: 34, s: -6, w: 4.4, d: 3.4, y: 1.8, h: 1.8 }, { id: 'dr2', kind: 'block', x: 39, s: -4, w: 4, d: 4, y: 3.8, h: 3.8 }, { id: 'lampfoot', kind: 'lampfoot', x: 41, s: 3, r: 3.2, y: 1.2, h: 1.2 },
  // Keep both end drops inside the playable gap between the two 7-unit display plinths.
  { id: 'rul', kind: 'ruler', x: 0, s: 80.5, w: 9.2, d: 2.2, y: 14.2, h: 0.3 }, { id: 'rl1', kind: 'block', x: -3.65, s: 80.5, w: 2, d: 2.6, y: 13.9, h: 1.9 }, { id: 'rl2', kind: 'block', x: 3.65, s: 80.5, w: 2, d: 2.6, y: 13.9, h: 1.9 },
  // the open drawer under the front edge: whoever falls off the middle of the bench lands in it
  { id: 'drawer', kind: 'drawer', x: 0, s: -21, w: 30, d: 13, y: -8, h: 0.6 }, { id: 'dw1', kind: 'spool', x: -11, s: -19, r: 1.8, y: -6, h: 2 }, { id: 'dw2', kind: 'spool', x: -7, s: -17.5, r: 1.6, y: -4, h: 4 }, { id: 'dw3', kind: 'spool', x: -3, s: -16.8, r: 1.6, y: -2, h: 6 }
];
// One hanging weight for every world he has finished: from the shelf up to the rafters, where The Overhead waits in the dark
export const RUNGS = Array.from({ length: 10 }, (_, i) => ({ id: 'rg' + i, kind: 'rung', i, x: (i % 2 ? 1 : -1) * 2.3, s: 70.4 + (i % 3) * 0.5, r: 1.45, y: 14.1 + i * 1.95, h: 0.5 }));
export const RAFTER = { id: 'rafter', kind: 'rafter', x: 0, s: 75, w: 60, d: 6, y: 34, h: 2.2 }, OVERHEAD = { x: 0, s: 77, y: 34 };
export const LAMP = { foot: [41, 1.2, 3], elbow: [44, 22, 14], head: [27, 24, 18] };
