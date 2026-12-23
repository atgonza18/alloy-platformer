// Thimble Bay is about size. One world, one set of metres; only Kiln changes.
export const SIZES = [0.125, 1, 12], NAMES = ['tiny', 'normal', 'giant']; // p.sz 0..2 is where he is going, p.size the number of metres one Kiln-metre is worth right now (glides)
// Every length of his (reach, radius, height, step, lens distance) is own length * p.size. Speeds do not grow as fast, or he would feel light: his speed * PACE, gravity * PULL.
export const pace = k => k > 1 ? Math.pow(k, 0.58) : Math.pow(k, 0.80), pull = k => k > 1 ? Math.pow(k, 0.60) : Math.pow(k, 0.86);
