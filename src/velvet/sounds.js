// The Velvet Theatre: what the level sounds like when something happens. Copy to src/velvet/sounds.js (main.js imports it there).
// sounds(e, d, p, sfx) plays an event and returns true when it was one of ours. Everything is built from sfx.tone / sfx.noise / sfx.bell, so it needs no files.
// Keys: 0..7 are D E F G A Bb C D, so the forgotten tune (4 2 0 2 4) is the falling and rising A F D of his own melody.
const hz = m => 440 * 2 ** ((m - 69) / 12), R = Math.random, KEYS = [62, 64, 65, 67, 69, 70, 72, 74];
const soon = (sfx, k, gap) => { const t = sfx.ctx?.currentTime ?? 0, L = sfx.velvet ||= {}; if (t - (L[k] ?? -99) < gap) return true; L[k] = t; return false; };
// --- the instruments of the house
const box = (s, m, v = 1, at = 0) => { const f = hz(m); s.tone(f, f, 1.5, { vol: 0.085 * v, delay: at, rev: 0.7, attack: 2e-3 }); s.tone(f * 6.27, f * 6.27, 0.22, { vol: 0.016 * v, delay: at, attack: 2e-3 }); s.noise(0.012, 5200, 3600, { vol: 0.05 * v, q: 2, delay: at }); };
const pluck = (s, m, v = 1, at = 0, t = 0.5) => { const f = hz(m); s.tone(f * 1.006, f, t, { vol: 0.12 * v, type: 'triangle', delay: at, attack: 3e-3, rev: 0.35 }); s.tone(f * 2, f * 2, t * 0.5, { vol: 0.045 * v, delay: at, attack: 3e-3 }); s.tone(f * 3, f * 3, t * 0.25, { vol: 0.025 * v, delay: at }); s.noise(0.02, 1500, 700, { vol: 0.09 * v, delay: at }); };
const piano = (s, m, v = 1, at = 0) => { for (const [r, a, t] of [[1, 0.17, 2.4], [2.003, 0.075, 1.5], [3.01, 0.045, 0.9], [4.03, 0.026, 0.6], [6.08, 0.010, 0.3], [0.5, 0.05, 1.6]]) s.tone(hz(m) * r, hz(m) * r, t, { vol: a * v, type: r === 1 ? 'triangle' : 'sine', delay: at, attack: 3e-3, rev: r < 3 ? 0.5 : 0 }); s.noise(0.05, 420, 160, { vol: 0.24 * v, type: 'lowpass', delay: at }); };
const bow = (s, m, v = 1, t = 1, at = 0, a = 0.25) => { const f = hz(m); s.tone(f, f, t, { vol: 0.055 * v, type: 'sawtooth', lp: Math.min(3200, f * 4), attack: a, delay: at, rev: 0.6, vib: 5.4, vibAmt: f * 0.005 }); s.tone(f * 1.004, f * 1.004, t, { vol: 0.04 * v, type: 'sawtooth', lp: Math.min(2400, f * 3), attack: a * 1.2, delay: at }); };
const thud = (s, v = 1, at = 0, f = 105) => { s.tone(f, f * 0.42, 0.28, { vol: 0.34 * v, delay: at }); s.noise(0.09, 420, 130, { vol: 0.30 * v, type: 'lowpass', delay: at }); };
const block = (s, f = 440, v = 1, at = 0) => { s.tone(f, f * 0.96, 0.07, { vol: 0.17 * v, type: 'triangle', delay: at, attack: 2e-3, rev: 0.4 }); s.tone(f * 2.63, f * 2.6, 0.03, { vol: 0.06 * v, delay: at, attack: 2e-3 }); s.noise(0.02, 1900, 900, { vol: 0.14 * v, q: 1.5, delay: at }); };
const cloth = (s, v = 1, t = 0.4, up = true, at = 0) => s.noise(t, up ? 420 : 2100, up ? 2100 : 420, { vol: 0.26 * v, q: 0.8, attack: t * 0.35, delay: at, rev: 0.25 });
const creak = (s, v = 1, at = 0, n = 6, f = 320) => { for (let i = 0, t = at; i < n; i++, t += 0.030 + 0.022 * R() + 0.002 * i) s.noise(0.022, f * (1 + 0.05 * i), f * (0.9 + 0.05 * i), { vol: 0.75 * v * (0.6 + 0.4 * R()), q: 7, delay: t, rev: 0.3 }); };
// --- the audience of shadows: v 0..1. Never two of a kind on top of each other, whoever asks first
export const crowd = {
  gasp(s, v = 1) { if (soon(s, 'gasp', 0.5)) return; for (const [f, g, a] of [[640, 0.20, 5], [1120, 0.15, 6], [2500, 0.07, 3]]) for (let i = 0; i < 3; i++) s.noise(0.20 + 0.07 * R(), f * (0.86 + 0.1 * i), f * (1.12 + 0.12 * i), { vol: g * v * 2.6, q: a, attack: 0.13 + 0.05 * i, delay: 0.035 * i + 0.02 * R(), rev: 0.8 }); s.noise(0.7, 700, 380, { vol: 0.13 * v, q: 1.2, attack: 0.15, delay: 0.42, rev: 0.8 }); },
  claps(s, v, t, n, at = 0) { for (let i = 0; i < n; i++) { const u = (i + R()) / n, c = 850 + 1500 * R(), e = Math.min(1, u * 6) * (1 - u) ** 0.7; s.noise(0.022 + 0.02 * R(), c, c * 0.75, { vol: (0.16 + 0.30 * R()) * v * e + 1e-3, q: 1.5, delay: at + u * t, rev: i % 3 ? 0 : 0.7 }); } },
  applause(s, v = 1) { if (soon(s, 'clap', 0.9)) return; const t = 1.1 + 1.1 * v; s.noise(t * 0.7, 1500, 1150, { vol: 0.13 * v, q: 0.6, attack: 0.25, rev: 0.7 }); s.noise(t * 0.5, 2900, 2300, { vol: 0.055 * v, q: 0.7, attack: 0.2, delay: 0.1, rev: 0.5 }); crowd.claps(s, 0.85 * v, t, Math.round(22 + 26 * v)); },
  ovation(s) { if (soon(s, 'ovation', 6)) return; s.velvet.clap = (s.ctx?.currentTime ?? 0) + 5; for (const [f, a, d, v] of [[1250, 1.0, 0, 0.22], [1700, 1.6, 1.2, 0.20], [2700, 1.4, 0.7, 0.09]]) s.noise(5.2, f, f * 0.85, { vol: v, q: 0.55, attack: a, delay: d, rev: 0.7 }); crowd.claps(s, 1, 7.5, 130); for (let i = 0; i < 7; i++) { const f = 330 + 210 * R(), d = 1 + 4.6 * R(); s.noise(0.5, f * 1.9, f * 2.5, { vol: 0.26, q: 7, attack: 0.12, delay: d, rev: 0.9 }); s.noise(0.5, f * 3.6, f * 4.2, { vol: 0.14, q: 7, attack: 0.12, delay: d, rev: 0.9 }); } for (let i = 0; i < 24; i++) thud(s, 0.10 + 0.06 * R(), 2.2 + i * 0.17 + 0.05 * R(), 90); }
};
// --- three knocks on the boards before the show begins; the fourth comes from behind the curtain: farther, softer, an answer
export const knock = (s, n = 1) => { if (soon(s, 'knock' + n, 0.4)) return; if (n < 4) { thud(s, 0.9 + 0.12 * n, 0, 128); block(s, 196, 1.1); s.tone(98, 92, 0.5, { vol: 0.14, rev: 0.8 }); s.noise(0.5, 260, 140, { vol: 0.10, type: 'lowpass', delay: 0.03, rev: 1 }); } else { s.tone(82, 74, 0.9, { vol: 0.16, rev: 1, attack: 0.012 }); s.tone(147, 141, 0.5, { vol: 0.07, rev: 1, attack: 0.012 }); s.noise(0.22, 300, 120, { vol: 0.14, type: 'lowpass', attack: 0.012, rev: 1 }); bow(s, 74, 0.35, 2.4, 0.7, 1.2); bow(s, 75, 0.18, 2.0, 1.1, 1.2); } };

export function sounds(e, d, p, s) {
  const gift = p?.mode === 'gift';
  switch (e) {
    // the pin: cloth takes him in, a thread of gold runs round the edge; cloth lets him go
    case 'in': cloth(s, 1.1, 0.34); s.tone(620, 180, 0.3, { vol: 0.10, type: 'triangle', rev: 0.5 }); [74, 77, 81].forEach((m, i) => box(s, m + 12, 0.55, 0.12 + i * 0.05)); return true;
    case 'out': cloth(s, 1.1, 0.22, false); s.tone(190, 640, 0.16, { vol: 0.13, type: 'triangle' }); s.noise(0.05, 900, 300, { vol: 0.22, type: 'lowpass', delay: 0.05 }); [81, 77].forEach((m, i) => box(s, m + 12, 0.5, 0.05 + i * 0.05)); return true;
    case 'slip': cloth(s, 0.8, 0.55, false); s.tone(520, 130, 0.5, { vol: 0.10, type: 'triangle', vib: 8, vibAmt: 20, rev: 0.5 }); return true;
    case 'noshade': block(s, 330, 0.6); block(s, 262, 0.6, 0.09); return true;
    case 'giant': s.tone(130, 49, 0.8, { vol: 0.30, attack: 0.05 }); s.noise(0.8, 180, 620, { vol: 0.20, type: 'lowpass', attack: 0.3, rev: 0.6 }); [38, 45, 50].forEach(m => bow(s, m, 1.0, 0.8, 0.05, 0.12)); return true;
    case 'small': [86, 89, 93].forEach((m, i) => pluck(s, m, 0.55, i * 0.045, 0.2)); return true;
    case 'stamp': thud(s, 1.1); s.noise(0.3, 700, 200, { vol: 0.12, q: 0.8, delay: 0.03, rev: 0.5 }); return true;
    case 'smash': s.noise(0.2, 2200, 500, { vol: 0.28, q: 0.8 }); [523, 392, 466, 330].forEach((f, i) => block(s, f, 0.8, 0.03 + i * 0.055)); thud(s, 0.8); return true;
    case 'step': [[69, 74], [73, 78], [74, 81]][d?.n ?? 0]?.forEach((m, i) => { box(s, m + 12, 0.9, i * 0.09); pluck(s, m, 0.7, i * 0.09); }); return true;
    case 'duet': [69, 74, 78, 81, 86, 90].forEach((m, i) => { box(s, m, 0.9, i * 0.1); bow(s, m - 12, 0.6, 1.4 - 0.1 * i, i * 0.1, 0.2); }); return true;
    case 'woof': if (soon(s, 'woof', 0.3)) return true; for (const t of [0, 0.17]) { s.tone(430, 250, 0.09, { vol: 0.15, type: 'triangle', delay: t, attack: 4e-3 }); s.noise(0.07, 900, 480, { vol: 0.2, q: 2.2, delay: t, rev: 0.3 }); } return true;
    case 'catch': [74, 78, 81, 86].forEach((m, i) => pluck(s, m, 0.6, i * 0.06, 0.3)); return true;
    case 'cross': cloth(s, 0.8, 0.2); [74, 78, 81, 86].slice(0, 2 + Math.min(2, p?.chain || 0)).forEach((m, i) => box(s, m + 12, 0.6, i * 0.06)); return true;
    case 'bravo': return true;
    case 'bell': s.bell(hz(81), 1.8, 0.12); s.bell(hz(86), 1.4, 0.05, 0.04); return true;
    // things that move
    case 'board': s.noise(0.5, 260, 520, { vol: 0.17, q: 2.2, attack: 0.05 }); creak(s, 0.7, 0.03, 7, 380); block(s, 294, 0.9, 0.55); thud(s, 0.35, 0.55); return true;
    case 'lamp': s.noise(0.45, 1300, 1700, { vol: 0.26, q: 6, attack: 0.05 }); for (let i = 0; i < 5; i++) block(s, 1100 + 60 * i, 0.5, i * 0.09); s.bell(1175, 0.7, 0.05, 0.46); return true;
    case 'locked': thud(s, 0.7); s.noise(0.4, 500, 260, { vol: 0.14, type: 'lowpass', attack: 0.04, rev: 0.4 }); return true;
    case 'rope': creak(s, 0.9, 0, 7, 290); cloth(s, 0.8, 0.5); return true;
    case 'ropeoff': cloth(s, 0.6, 0.18); block(s, 260, 0.4); return true;
    case 'bag': if (d?.land) { thud(s, 1.25, 0, 84); s.noise(0.45, 900, 260, { vol: 0.16, type: 'lowpass', rev: 0.5, delay: 0.02 }); creak(s, 0.5, 0.3, 5, 270); } else { s.noise(0.04, 3800, 1800, { vol: 0.22, q: 1.5 }); s.tone(220, 520, 0.12, { vol: 0.12, type: 'triangle' }); cloth(s, 0.9, 0.5, false, 0.05); } return true;
    // a Great Lamp: the crank ratchets, a hum climbs; then the arc strikes and the beam opens
    case 'sail': if (soon(s, 'sail', 0.11)) return true; { const k = d?.k ?? 0; for (let i = 0; i < 3; i++) block(s, 620 + 380 * k, 0.75, i * 0.045); s.tone(98 + 98 * k, 104 + 102 * k, 0.22, { vol: 0.05 + 0.05 * k, type: 'sawtooth', lp: 700 }); } return true;
    case 'light': s.duck(2.4); thud(s, 1.1); s.noise(0.10, 5200, 2400, { vol: 0.26, q: 0.9 }); s.noise(1.6, 700, 3400, { vol: 0.10, q: 0.7, attack: 0.35, rev: 0.6 }); s.tone(98, 196, 0.5, { vol: 0.14, type: 'sawtooth', lp: 900, attack: 0.1 }); [50, 57, 62, 66, 69].forEach((m, i) => bow(s, m, 1.0, 1.9, 0.12 + 0.03 * i, 0.3)); [74, 78, 81, 86, 90].forEach((m, i) => box(s, m, 0.9, 0.18 + i * 0.075)); return true;
    // CURTAIN UP, seven seconds: the house lights go row by row, the counterweights fall, forty metres of velvet rise, the footlights run, the chord
    case 'drain': {
      s.duck(7.4); for (let i = 0; i < 5; i++) { thud(s, 0.62 - 0.07 * i, i * 0.24, 118 - 8 * i); s.noise(0.05, 2600, 900, { vol: 0.10, q: 2, delay: i * 0.24, rev: 0.7 }); s.tone(330 - 40 * i, 150, 0.35, { vol: 0.035, type: 'triangle', delay: i * 0.24 }); }
      s.tone(41, 55, 5.2, { vol: 0.26, attack: 1.2, delay: 0.8 }); s.noise(5.0, 170, 420, { vol: 0.26, type: 'lowpass', attack: 1.4, delay: 1.0, rev: 0.4 }); s.noise(4.6, 520, 1900, { vol: 0.12, q: 0.6, attack: 2.0, delay: 1.2, rev: 0.6 });
      for (let i = 0; i < 26; i++) { const u = i / 26; block(s, 190 + 60 * R() + 90 * u, 0.20 + 0.10 * u, 1.25 + 4.6 * u ** 0.86); } creak(s, 0.9, 1.1, 9, 250); creak(s, 0.6, 2.7, 8, 330); creak(s, 0.5, 4.2, 8, 290);
      [[38, 1.2], [45, 1.5], [50, 1.9], [57, 2.4], [62, 2.9], [66, 3.4], [69, 3.9]].forEach(([m, t]) => bow(s, m, 0.95, 6.6 - t, t, 1.3)); [69, 74, 78, 81, 86, 90, 93].forEach((m, i) => box(s, m, 0.7 + 0.05 * i, 4.5 + i * 0.115));
      for (let i = 0; i < 9; i++) s.tone(1800 + 140 * i, 1700 + 140 * i, 0.05, { vol: 0.05, delay: 5.35 + i * 0.075, rev: 0.6 }); s.noise(1.0, 3000, 8500, { vol: 0.13, type: 'highpass', attack: 0.95, delay: 5.45, rev: 0.6 }); s.noise(1.8, 5200, 6800, { vol: 0.10, type: 'highpass', delay: 6.45, rev: 0.8 });
      thud(s, 1.35, 6.45, 92); [38, 50, 57, 62, 66, 69, 74].forEach(m => bow(s, m, 1.25, 1.9, 6.45, 0.03)); [78, 81, 86, 90].forEach((m, i) => box(s, m + 12, 0.8, 6.47 + i * 0.03)); crowd.claps(s, 0.8, 2.2, 44, 6.7); return true;
    }
    // the pit: everything plays
    case 'key': { const m = KEYS[((d | 0) % 8 + 8) % 8]; piano(s, m, 1.1); return true; }
    case 'tune': s.duck(3); [69, 74, 77, 0, 76, 74, 73, 0, 69].forEach((m, i) => { if (m) { box(s, m + 12, 0.95, 0.45 + i * 0.27); pluck(s, m, 0.5, 0.45 + i * 0.27); } }); crowd.claps(s, 0.5, 1.4, 26, 3.0); return true;
    case 'drum': s.tone(118, 52, 0.7, { vol: 0.34, rev: 0.4 }); s.tone(188, 98, 0.3, { vol: 0.16 }); s.noise(0.12, 800, 220, { vol: 0.28, type: 'lowpass' }); s.tone(150, 300, 0.22, { vol: 0.08, delay: 0.06 }); return true;
    case 'cello': { const m = [38, 45, 50, 57][(d?.i ?? d ?? 0) % 4] || 45; s.tone(hz(m) * 1.012, hz(m), 1.5, { vol: 0.22, type: 'sawtooth', lp: 900, attack: 4e-3, rev: 0.4 }); s.tone(hz(m) * 2, hz(m) * 2, 0.8, { vol: 0.08, type: 'triangle' }); s.noise(0.05, 1100, 400, { vol: 0.20 }); s.tone(hz(m) * 2, hz(m + 19), 0.35, { vol: 0.07, type: 'triangle', delay: 0.08, rev: 0.5 }); return true; }
    // the brooch: every light leans in, his shadow stands up, grows over the ceiling, folds down into the pin, and light and dark change places
    case 'gift': s.duck(6.4); [50, 57, 62, 65].forEach((m, i) => bow(s, m, 0.7, 4.4 - 0.5 * i, 0.2 + 0.4 * i, 1.6)); box(s, 81, 0.5, 0.25); box(s, 77, 0.5, 0.55); return true;
    case 'stir': for (let i = 0; i < 6; i++) block(s, 900 + 90 * i, 0.16, i * 0.08); cloth(s, 0.8, 0.9); [57, 62, 65, 69].forEach((m, i) => pluck(s, m, 0.6, i * 0.11)); return true;
    case 'melt': s.morph(); s.tone(300, 74, 0.9, { vol: 0.13, type: 'triangle', rev: 0.6 }); return true;
    case 'lift': if (!gift) { if (soon(s, 'pipe', 0.5)) return true; const m = [50, 57, 62, 65][(d?.i ?? 0) % 4]; for (const [r, v] of [[1, 0.10], [2, 0.07], [3, 0.03], [4, 0.025]]) s.tone(hz(m) * r, hz(m) * r, 0.9, { vol: v, type: r === 1 ? 'triangle' : 'sine', attack: 0.06, rev: 0.6, delay: 0.02 }); s.noise(0.7, 500, 2600, { vol: 0.15, q: 0.8, attack: 0.05 }); return true; } s.riser(); [62, 65, 69, 74, 77, 81].forEach((m, i) => { pluck(s, m, 0.6, 0.15 + i * 0.22, 0.6); box(s, m + 12, 0.35, 0.15 + i * 0.22); }); return true;
    case 'bloom': s.tone(55, 41, 1.4, { vol: 0.30, attack: 0.15 }); s.noise(0.9, 240, 1500, { vol: 0.20, q: 0.6, attack: 0.5, rev: 0.7 }); [38, 45, 50, 53, 57, 62].forEach(m => bow(s, m, 1.1, 0.75, 0, 0.35)); return true;
    case 'clasp': s.noise(0.03, 4200, 2200, { vol: 0.24, q: 2 }); block(s, 1480, 0.7); s.bell(hz(93), 2.2, 0.085, 0.02); s.tone(180, 90, 0.18, { vol: 0.28 }); return true;
    case 'born': s.tone(110, 34, 1.0, { vol: 0.42 }); [62, 66, 69, 74].forEach(m => bow(s, m, 1.2, 0.9, 0, 0.05)); [74, 78, 81, 86, 90].forEach((m, i) => box(s, m, 0.9, i * 0.045)); return true;
    case 'snap': s.noise(0.05, 5600, 2600, { vol: 0.26, q: 1.2 }); s.tone(1200, 160, 0.4, { vol: 0.10, type: 'triangle', rev: 0.6 }); cloth(s, 1, 0.45); return true;
    case 'bang': s.slam(); thud(s, 0.9); s.noise(1.4, 6200, 4200, { vol: 0.13, type: 'highpass', rev: 0.8 }); [38, 50, 57, 62, 66, 69].forEach(m => bow(s, m, 0.95, 1.3, 0, 0.02)); return true;
    case 'worn': [69, 74, 78, 0, 76, 74].forEach((m, i) => { if (m) { box(s, m + 12, 0.95, i * 0.16); pluck(s, m, 0.7, i * 0.16); } }); [50, 57, 62, 66].forEach(m => bow(s, m, 1.0, 1.6, 0.8, 0.2)); return true;
    // the house answers
    case 'gasp': case 'foe:gasp': crowd.gasp(s, 0.6 + 0.4 * (typeof d === 'number' ? d : 1)); return true;
    case 'applause': case 'foe:clap': crowd.applause(s, typeof d === 'number' ? Math.min(1, d) : 1); return true;
    case 'ovation': case 'foe:roses': crowd.ovation(s); return true;
    case 'knock': case 'foe:knock': knock(s, d?.n ?? (typeof d === 'number' ? d : 1)); return true;
  }
  return false;
}
