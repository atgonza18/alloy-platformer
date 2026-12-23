// The Twinrail Express: what the level sounds like when something happens. Copy to src/rails/sounds.js (main.js imports it there).
// sounds(e, d, p, sfx) plays an event and returns true when it was one of ours. Everything is built from sfx.tone / sfx.noise / sfx.bell, so it needs no files.
// `train` holds the big voices (brake, trumpet, sneeze, sigh, clonks, cheer, whistle, tunnel ...) for foes.js or anybody: import { train } from './sounds.js'.
// HOOK is the tune people hum (the chorus of rails.mp3): A D F# E D B . D B . The dance floor plays its beginning, with a second voice over it when Kiln and his echo dance together.
const hz = m => 440 * 2 ** ((m - 69) / 12), R = Math.random;
export const HOOK = [69, 74, 78, 76, 74, 71, 74, 71, 69, 74, 78, 81, 76];
const soon = (s, k, gap) => { const t = s.ctx?.currentTime ?? 0, L = s.rails ||= {}; if (t - (L[k] ?? -99) < gap) return true; L[k] = t; return false; };
// --- the instruments of the train
const glock = (s, m, v = 1, at = 0) => { const f = hz(m); s.tone(f, f, 1.3, { vol: 0.095 * v, delay: at, rev: 0.6, attack: 2e-3 }); s.tone(f * 2.756, f * 2.756, 0.4, { vol: 0.030 * v, delay: at, attack: 2e-3 }); s.tone(f * 5.4, f * 5.4, 0.12, { vol: 0.012 * v, delay: at, attack: 2e-3 }); };
const banjo = (s, m, v = 1, at = 0, t = 0.32) => { const f = hz(m); s.tone(f * 1.008, f, t, { vol: 0.085 * v, type: 'sawtooth', lp: Math.min(5200, f * 7), delay: at, attack: 2e-3, rev: 0.2 }); s.tone(f * 2, f * 2, t * 0.6, { vol: 0.05 * v, type: 'triangle', delay: at, attack: 2e-3 }); s.noise(0.018, 1300, 620, { vol: 0.16 * v, q: 1.6, delay: at }); };
const organ = (s, m, t = 0.3, v = 1, at = 0) => { const f = hz(m) * (1 + 0.004 * Math.sin(m * 7)); s.tone(f * 0.975, f, 0.05, { vol: 0.05 * v, delay: at }); s.tone(f, f, t, { vol: 0.12 * v, delay: at, attack: 0.014, rev: 0.45, vib: 6.2, vibAmt: f * 0.002 }); s.tone(f * 3, f * 3, t * 0.9, { vol: 0.034 * v, delay: at, attack: 0.012 }); s.tone(f * 2, f * 2, t * 0.8, { vol: 0.022 * v, delay: at, attack: 0.02 }); s.noise(0.07, f * 2.2, f * 2, { vol: 0.10 * v, q: 3, delay: at }); };
const horn = (s, m, v = 1, t = 0.6, at = 0, a = 0.03) => { const f = hz(m); s.tone(f, f, t, { vol: 0.075 * v, type: 'sawtooth', lp: Math.min(2600, f * 5), attack: a, delay: at, rev: 0.5 }); s.tone(f * 1.004, f * 1.004, t, { vol: 0.05 * v, type: 'sawtooth', lp: Math.min(1700, f * 3), attack: a * 1.3, delay: at }); };
const fiddle = (s, m, v = 1, t = 0.8, at = 0, a = 0.12) => { const f = hz(m); s.tone(f, f, t, { vol: 0.05 * v, type: 'sawtooth', lp: Math.min(3600, f * 4), attack: a, delay: at, rev: 0.6, vib: 5.6, vibAmt: f * 0.005 }); };
const thud = (s, v = 1, at = 0, f = 105) => { s.tone(f, f * 0.42, 0.26, { vol: 0.34 * v, delay: at }); s.noise(0.09, 420, 130, { vol: 0.30 * v, type: 'lowpass', delay: at }); };
const block = (s, f = 440, v = 1, at = 0) => { s.tone(f, f * 0.96, 0.07, { vol: 0.17 * v, type: 'triangle', delay: at, attack: 2e-3, rev: 0.3 }); s.tone(f * 2.63, f * 2.6, 0.03, { vol: 0.06 * v, delay: at, attack: 2e-3 }); s.noise(0.02, 1900, 900, { vol: 0.14 * v, q: 1.5, delay: at }); };
const iron = (s, v = 1, at = 0, f = 392) => { s.tone(f * 0.26, f * 0.19, 0.18, { vol: 0.26 * v, delay: at }); for (const [r, a, t] of [[1, 0.10, 0.30], [2.61, 0.06, 0.20], [4.41, 0.035, 0.12], [6.9, 0.018, 0.07]]) s.tone(f * r, f * r * 0.995, t, { vol: a * v, delay: at, attack: 2e-3, rev: r === 1 ? 0.5 : 0 }); s.noise(0.05, 1600, 500, { vol: 0.24 * v, q: 0.9, delay: at }); };
const wheels = (s, v = 1, at = 0) => { iron(s, 0.8 * v, at, 330); iron(s, 0.6 * v, at + 0.11, 350); };
const puff = (s, v = 1, at = 0, t = 0.22) => s.noise(t, 900, 330, { vol: 0.32 * v, q: 0.6, attack: 0.02, delay: at, rev: 0.25 });
const glass = (s, m, v = 1, at = 0, t = 0.9) => { const f = hz(m); s.tone(f, f, t, { vol: 0.05 * v, delay: at, attack: 0.02, rev: 0.9 }); s.tone(f * 1.006, f * 1.006, t, { vol: 0.035 * v, delay: at, attack: 0.03, rev: 0.6 }); s.tone(f * 3.01, f * 3.01, t * 0.3, { vol: 0.012 * v, delay: at }); };
const harness = (s, v = 1, at = 0, n = 5) => { for (let i = 0; i < n; i++) { const f = 3000 + 1300 * R(), a = at + i * 0.045 + 0.02 * R(); s.tone(f, f, 0.07, { vol: 0.030 * v, delay: a, attack: 2e-3 }); s.tone(f * 1.51, f * 1.51, 0.05, { vol: 0.016 * v, delay: a, attack: 2e-3 }); } };
const snow = (s, v = 1, at = 0, t = 0.35) => { s.noise(t, 1500, 420, { vol: 0.24 * v, q: 0.5, attack: 0.012, delay: at, rev: 0.2 }); s.noise(0.10, 300, 110, { vol: 0.34 * v, type: 'lowpass', delay: at }); for (let i = 0; i < 4; i++) s.noise(0.02, 2400 + 900 * R(), 1500, { vol: 0.07 * v, q: 2, delay: at + 0.04 + 0.25 * t * i * R() }); };
const creak = (s, v = 1, at = 0, n = 6, f = 320) => { for (let i = 0, t = at; i < n; i++, t += 0.030 + 0.022 * R()) s.noise(0.022, f * (1 + 0.05 * i), f * (0.9 + 0.05 * i), { vol: 0.75 * v * (0.6 + 0.4 * R()), q: 7, delay: t, rev: 0.3 }); };
const blub = (s, n = 4, v = 1, at = 0) => { for (let i = 0; i < n; i++) { const f = 260 + 420 * R(); s.tone(f, f * 2.1, 0.07, { vol: 0.09 * v, delay: at + i * 0.055 + 0.03 * R(), rev: 0.3 }); } };
const toot = (s, ms, t = 0.6, v = 1, at = 0) => { for (const m of ms) { const f = hz(m); s.tone(f * 0.90, f, 0.07, { vol: 0.045 * v, type: 'triangle', delay: at }); s.tone(f, f * 0.985, t, { vol: 0.080 * v, type: 'triangle', delay: at + 0.04, attack: 0.04, rev: 0.8, vib: 5, vibAmt: f * 0.003 }); s.tone(f * 3, f * 2.96, t * 0.9, { vol: 0.016 * v, delay: at + 0.05, attack: 0.05 }); } const f = hz(ms[ms.length - 1]); s.noise(t, f * 2, f * 1.96, { vol: 0.16 * v, q: 2.2, attack: 0.03, delay: at, rev: 0.6 }); };

// --- the big voices. v is loudness 0..1, at a delay in seconds
export const train = {
  toot, puff, wheels, iron,
  // steel shoe on steel tyre, with sparks: v 0.3 a rub, 1 the whole train; t seconds
  brake(s, v = 1, t = 1.2, at = 0) { if (soon(s, 'brake', Math.min(0.25, t * 0.5))) return; for (const [f, a, k] of [[1460, 0.050, 0.90], [1493, 0.042, 0.92], [2210, 0.026, 0.86], [3370, 0.012, 0.94]]) s.tone(f, f * k, t, { vol: a * v, type: 'triangle', attack: 0.05, delay: at, rev: 0.45, vib: 21 + 9 * R(), vibAmt: f * 0.012 }); s.noise(t, 2300, 1500, { vol: 0.16 * v, q: 3, attack: 0.05, delay: at, rev: 0.3 }); s.noise(t, 210, 120, { vol: 0.30 * v, type: 'lowpass', attack: 0.05, delay: at }); train.sparks(s, v, t, at); },
  sparks(s, v = 1, t = 0.6, at = 0) { const n = Math.round(5 + 9 * Math.min(1.5, t)); for (let i = 0; i < n; i++) s.noise(0.012 + 0.012 * R(), 4600 + 2600 * R(), 3200, { vol: 0.17 * v * (0.4 + 0.6 * R()), q: 1.6, delay: at + t * R() }); },
  // Tolliver: a trunk made of copper pipe. kind 'happy' | 'scared' | 'call'
  trumpet(s, kind = 'call', v = 1, at = 0) { if (soon(s, 'trumpet', 0.5)) return; const go = (a, b, c, t1, t2, d) => { for (const [r, g, lp] of [[1, 0.13, 1500], [1.006, 0.10, 2100], [0.5, 0.10, 700]]) { s.tone(a * r, b * r, t1, { vol: g * v, type: 'sawtooth', lp, attack: 0.03, delay: at + d, rev: 0.5 }); s.tone(b * r, c * r, t2, { vol: g * v * 1.05, type: 'sawtooth', lp: lp * 1.15, attack: 0.05, delay: at + d + t1 * 0.8, rev: 0.6, vib: kind === 'scared' ? 13 : 7, vibAmt: b * (kind === 'scared' ? 0.035 : 0.015) }); } s.noise(t1 + t2, 760, 1100, { vol: 0.10 * v, q: 2.5, attack: 0.05, delay: at + d, rev: 0.4 }); }; if (kind === 'happy') { go(220, 294, 294, 0.10, 0.12, 0); go(294, 440, 587, 0.14, 0.62, 0.22); } else if (kind === 'scared') go(330, 523, 415, 0.16, 0.75, 0); else go(196, 294, 247, 0.2, 0.9, 0); },
  // a-a-a ... TCHOO. 1.55 s; the blow falls 0.95 s after the call (pass big = 0 for a small passenger's sneeze)
  sneeze(s, big = 1, at = 0) { const f = big ? 150 : 520; for (let i = 0; i < 3; i++) { s.noise(0.16, 420 + 260 * i, 900 + 380 * i, { vol: (big ? 0.22 : 0.10) * (0.6 + 0.25 * i), q: 1.6, attack: 0.10, delay: at + i * 0.27, rev: 0.3 }); s.tone(f * (1 + 0.16 * i), f * (1.2 + 0.2 * i), 0.15, { vol: big ? 0.09 : 0.05, type: 'triangle', attack: 0.05, delay: at + i * 0.27 }); } const b = at + (big ? 0.95 : 0.82); s.noise(big ? 0.7 : 0.18, big ? 2600 : 3600, big ? 260 : 1200, { vol: big ? 0.5 : 0.22, q: 0.5, delay: b, rev: 0.6 }); s.tone(f * 3, f * 0.6, big ? 0.5 : 0.14, { vol: big ? 0.26 : 0.10, type: 'sawtooth', lp: big ? 1300 : 2600, delay: b, rev: 0.4 }); if (big) { thud(s, 1.2, b, 90); toot(s, [81, 85, 88], 0.25, 0.7, b + 0.02); harness(s, 1, b + 0.2, 8); } },
  // everything that was tight lets go: a long warm breath of steam that ends in a small chord
  sigh(s, v = 1, at = 0) { s.noise(0.7, 380, 760, { vol: 0.12 * v, q: 1, attack: 0.55, delay: at }); s.noise(2.6, 1300, 260, { vol: 0.28 * v, q: 0.5, attack: 0.25, delay: at + 0.75, rev: 0.6 }); s.tone(196, 98, 1.9, { vol: 0.12 * v, type: 'triangle', attack: 0.2, delay: at + 0.75, rev: 0.4, vib: 4, vibAmt: 3 }); [62, 66, 69, 74].forEach((m, i) => fiddle(s, m, 0.7 * v, 1.6, at + 1.5 + i * 0.06, 0.7)); },
  // the carriages bump gently into each other, one by one, away from the engine
  clonks(s, n = 7, gap = 0.21, v = 1, at = 0) { for (let i = 0, t = at; i < n; i++) { const k = 1 - 0.65 * i / n; iron(s, v * k, t, 300 * 1.055 ** i); thud(s, 0.55 * v * k, t, 120 + 6 * i); harness(s, 0.5 * k * v, t + 0.05, 2); t += gap * (1 - 0.045 * i); } },
  // round birds in knitted hats, all at once
  cheer(s, v = 1, at = 0) { if (soon(s, 'cheer', 0.7)) return; const n = Math.round(6 + 8 * v); for (let i = 0; i < n; i++) { const f = 620 + 620 * R(), a = at + 0.5 * R() * (1 + v), up = 1.3 + 0.35 * R(); s.tone(f, f * up, 0.13, { vol: 0.080 * v, type: 'triangle', delay: a, attack: 0.02, rev: 0.4 }); s.tone(f * up, f * up * 0.86, 0.24, { vol: 0.080 * v, type: 'triangle', delay: a + 0.12, attack: 0.02, rev: 0.4, vib: 11, vibAmt: 30 }); } for (let i = 0; i < 10 + 14 * v; i++) s.noise(0.03, 700 + 500 * R(), 480, { vol: 0.20 * v * (0.4 + 0.6 * R()), q: 1.2, delay: at + 0.1 + (0.9 + 0.8 * v) * R() }); harness(s, v, at + 0.05, 7); },
  // the hook, played by whoever is nearest: 'glock' | 'organ' | 'whistle'
  hum(s, who = 'glock', n = 8, step = 0.21, v = 1, at = 0) { const beat = [0, 2, 4, 6, 7, 8, 11, 14, 16, 18, 20, 22, 24]; for (let i = 0; i < Math.min(n, HOOK.length); i++) { const t = at + beat[i] * step / 2, m = HOOK[i]; if (who === 'organ') { organ(s, m, 0.24, v, t); glock(s, m + 12, 0.35 * v, t); } else if (who === 'whistle') toot(s, [m, m + 4], 0.2, 0.75 * v, t); else { glock(s, m + 12, v, t); banjo(s, m, 0.6 * v, t); } } },
  // the great tunnel in three parts, as the simulation calls them: brace (0 s, 'drain'), plunge (1.3 s, 'tunnel' true: rumble and rushing blue dark, sucked away into a hush at 5.3 s), burst (5.8 s, 'tunnel' false: out into the light)
  brace(s) { s.duck(8.4); toot(s, [57, 62, 66, 69], 0.8, 0.9, 0.35); toot(s, [54, 61, 64, 71], 0.7, 0.5, 0.65); for (let i = 0; i < 6; i++) s.bell(i % 2 ? 1175 : 988, 0.5, 0.05, 0.1 + i * 0.17); creak(s, 0.7, 0.3, 7, 260); s.tone(36, 58, 0.9, { vol: 0.24, attack: 1.0 }); s.noise(0.6, 130, 300, { vol: 0.30, type: 'lowpass', attack: 1.1 }); wheels(s, 0.3, 0.2); wheels(s, 0.4, 0.62); wheels(s, 0.5, 1.0); },
  plunge(s) {
    thud(s, 1.5, 0, 74); s.noise(0.5, 1500, 300, { vol: 0.34, q: 0.5, rev: 0.8 }); s.tone(48, 66, 0.7, { vol: 0.26, attack: 3.5 }); s.noise(0.6, 150, 480, { vol: 0.32, type: 'lowpass', attack: 3.4 }); s.noise(0.45, 420, 1700, { vol: 0.24, q: 0.5, attack: 3.6, rev: 0.7 });
    let t = 0.12; for (let i = 0; i < 20; i++) { iron(s, 0.24 + 0.012 * i, t, 300 + 8 * i); t += i % 2 ? 0.34 - 0.011 * i : 0.10; } // the joints come faster and faster
    for (let i = 0; i < 11; i++) { const a = 0.5 + 3.3 * (i / 11) ** 0.85; s.noise(0.2, 520, 1600, { vol: 0.12, q: 1.2, attack: 0.09, delay: a, rev: 0.7 }); glass(s, [74, 81, 78, 86, 83, 90, 85, 93, 88, 95, 98][i], 0.8, a + 0.08); }
    [38, 45, 50, 57].forEach((m, i) => fiddle(s, m, 1.2, 0.7, i * 0.3, 3.0 - i * 0.2)); s.noise(0.05, 700, 5200, { vol: 0.12, q: 0.8, attack: 0.5, delay: 3.55 }); glass(s, 93, 0.45, 4.22, 0.3); // the hush: one drop of ice
  },
  burst(s) { s.tone(96, 36, 1.2, { vol: 0.34 }); s.noise(0.9, 3000, 700, { vol: 0.24, q: 0.5, rev: 0.8 }); s.noise(2.2, 5200, 6800, { vol: 0.06, type: 'highpass', delay: 0.02, rev: 0.8 }); [38, 50, 57, 62, 66, 69, 74].forEach(m => horn(s, m, 0.8, 1.9, 0, 0.02)); [74, 78, 81, 86, 90, 93, 98].forEach((m, i) => glock(s, m, 0.85, 0.05 + i * 0.055)); toot(s, [69, 74, 78, 81], 1.1, 0.8, 0.28); wheels(s, 0.5, 0.5); wheels(s, 0.4, 0.95); },
};

// The dance is a round: he dances the first half, then his echo repeats it while he dances the second half. So the first half is the beginning of the tune, and the second half a voice above it that fits.
const LEAD = [69, 74, 78, 76], OVER = [74, 78, 81, 85], FREE = [62, 64, 66, 69, 71, 74, 76, 78];
const danceNote = (n, p) => { const D = p?.dance, q = p?.constructor?.parts?.tiles?.find(q => q.note === n), H = (D?.n || 8) >> 1; if (D && q && !D.done) { if (D.wantEcho === q.id) return [LEAD[D.e % 4], 1]; if (D.want === q.id) return [D.i < H ? LEAD[D.i % 4] : OVER[D.m % 4], 1]; } return [FREE[((n | 0) % 8 + 8) % 8], D?.done ? 0.8 : 0.45]; };
const num = (d, ...k) => { if (typeof d === 'number') return d; for (const q of k) if (typeof d?.[q] === 'number') return d[q]; const m = /\d+$/.exec(typeof d === 'string' ? d : d?.id || ''); return m ? +m[0] : 0; };
const STATION = [74, 78, 81, 83, 86, 88, 90, 93], CHORD = [[57, 62], [61, 66], [64, 69]];

export function sounds(e, d, p, s) {
  const gift = p?.mode === 'gift';
  switch (e) {
    // the cuff: sand runs backwards, a glass note for him and one for the other; swap: the two change places; pop: he was made of snow
    case 'echo': s.noise(0.34, 1400, 4200, { vol: 0.10, q: 2, attack: 0.28 }); block(s, 1320, 0.45, 0.30); [74, 81, 86].forEach((m, i) => glass(s, m, 1.1, 0.05 + i * 0.07)); [74, 81, 86].forEach((m, i) => glass(s, m, 0.45, 0.42 + i * 0.07)); s.tone(110, 220, 0.4, { vol: 0.12, attack: 0.2 }); return true;
    case 'swap': s.tone(330, 990, 0.16, { vol: 0.13, type: 'triangle' }); s.tone(990, 330, 0.16, { vol: 0.11, type: 'triangle', delay: 0.03, rev: 0.6 }); s.noise(0.2, 900, 3800, { vol: 0.16, q: 1.2, attack: 0.05 }); glass(s, 86, 1, 0.12, 0.6); glass(s, 81, 1, 0.17, 0.6); thud(s, 0.5, 0.10); return true;
    case 'echopop': snow(s, 0.7, 0, 0.3); [93, 90, 86, 81].forEach((m, i) => glass(s, m, 0.55, i * 0.045, 0.45)); s.tone(420, 900, 0.07, { vol: 0.10 }); return true;
    case 'dull': case 'noecho': block(s, 330, 0.6); block(s, 262, 0.6, 0.09); return true;
    // made for two: one half asks, two halves answer
    case 'pedal': if (soon(s, 'pedal' + num(d, 'i', 'n'), 0.12)) return true; { const up = d === 0 || d?.on === false || d?.up; iron(s, up ? 0.35 : 0.7, 0, up ? 440 : 392); s.noise(0.05, 700, 300, { vol: 0.22, type: 'lowpass' }); if (!up) glock(s, 81, 0.6, 0.05); } return true;
    case 'pair': thud(s, 0.7); iron(s, 0.8, 0, 440); [81, 85, 88, 93].forEach((m, i) => glock(s, m, 0.95, 0.03 + i * 0.075)); toot(s, [69, 73, 76], 0.16, 0.6, 0.12); toot(s, [69, 73, 76], 0.34, 0.7, 0.36); return true;
    case 'bell': { const m = STATION[((num(d, 'note', 'n', 'i') | 0) % 8 + 8) % 8]; s.bell(hz(m), 1.9, 0.14); s.tone(hz(m) * 0.5, hz(m) * 0.5, 1.2, { vol: 0.05, rev: 0.5 }); s.noise(0.02, 2600, 1300, { vol: 0.2, q: 1.5 }); return true; }
    // the toy railway: tiny here, and a moment later, outside, huge
    case 'toy': if (d?.end) { iron(s, 0.9, 0, 250); thud(s, 0.9, 0, 90); harness(s, 0.6, 0.05, 4); return true; } for (let i = 0; i < 6; i++) block(s, 1500 + 120 * (i % 2), 0.45, i * 0.06); glock(s, 93, 0.8, 0.36); toot(s, [93, 97], 0.12, 0.6, 0.40); creak(s, 0.6, 0.62, 8, 210); return true;
    case 'tile': { const [m, v] = danceNote(num(d, 'note', 'n', 'i'), p); organ(s, m, 0.34, 1.45 * v); glock(s, m + 12, 0.75 * v); thud(s, 0.3, 0, 130); if (v === 1) harness(s, 0.5, 0.02, 3); return true; }
    case 'echonow': glass(s, 81, 1, 0.10, 0.5); glass(s, 86, 1, 0.24, 0.7); return true;
    case 'danceback': [74, 71, 66].forEach((m, i) => organ(s, m, 0.16, 0.6, i * 0.10)); block(s, 196, 0.6, 0.3); return true;
    case 'tune': s.duck(4.4); train.hum(s, 'organ', 13, 0.21, 0.95, 0.25); for (let i = 0; i < 13; i++) { const t = 0.25 + i * 0.21; i % 2 ? s.noise(0.08, 2400, 1700, { vol: 0.12, q: 0.8, delay: t }) : thud(s, 0.42, t, 110); } toot(s, [69, 73, 76, 81], 0.14, 0.8, 3.0); toot(s, [69, 73, 76, 81], 0.6, 0.9, 3.26); train.cheer(s, 0.8, 3.1); return true;
    // falling is a ride
    case 'scoop': for (let i = 0; i < 5; i++) block(s, 240 + 40 * i, 0.45, i * 0.03); s.tone(120, 90, 0.18, { vol: 0.26 }); s.tone(170, 1050, 0.55, { vol: 0.22, type: 'triangle', vib: 24, vibAmt: 40, delay: 0.14, rev: 0.3 }); s.noise(0.7, 500, 2600, { vol: 0.18, q: 0.8, attack: 0.2, delay: 0.16 }); s.tone(1500, 2300, 0.4, { vol: 0.07, delay: 0.34, attack: 0.03, rev: 0.5 }); s.tone(2300, 900, 0.9, { vol: 0.07, delay: 0.76, attack: 0.03, rev: 0.5 }); return true;
    case 'puff': s.noise(0.75, 380, 1900, { vol: 0.34, q: 0.5, attack: 0.05, rev: 0.4 }); s.tone(98, 196, 0.5, { vol: 0.16, type: 'triangle', attack: 0.05 }); toot(s, [74, 78], 0.22, 0.4, 0.1); return true;
    case 'snowland': snow(s, typeof d === 'number' ? 0.6 + 0.5 * Math.min(1, d) : 1); return true;
    case 'surf': if (soon(s, 'surf', 0.22)) return true; s.noise(0.42, 700 + 300 * R(), 1100, { vol: 0.17, q: 0.7, attack: 0.10 }); s.noise(0.34, 240, 170, { vol: 0.16, type: 'lowpass', attack: 0.08 }); return true;
    case 'powder': if (!soon(s, 'powder', 0.6)) snow(s, 0.3, 0, 0.2); return true;
    case 'post': case 'pine': block(s, 185, 1.2); s.tone(150, 330, 0.16, { vol: 0.16, type: 'triangle' }); snow(s, 0.6, 0.02, 0.2); return true;
    // the three Signal Whistles: each brings two notes of A major; the third completes the chord and both engines answer
    case 'sail': if (soon(s, 'sail', 0.11)) return true; { const k = d?.k ?? 0; s.noise(0.16, 500 + 900 * k, 700 + 1200 * k, { vol: 0.12 + 0.12 * k, q: 1.2, attack: 0.03 }); s.tone(196 + 200 * k, 205 + 210 * k, 0.16, { vol: 0.04 + 0.05 * k, type: 'triangle' }); } return true;
    case 'whistle': case 'light': {
      const n = Math.max(1, num(d, 'n', 'i') || 1); if (soon(s, 'whistle' + n, 0.6)) return true; puff(s, 1, 0, 0.3);
      if (n > 3) { if (n < 6) { const k = n === 4 ? 0 : 3; toot(s, [50 + k, 57 + k, 62 + k, 66 + k], 0.35, 1.1); toot(s, [50 + k, 57 + k, 62 + k, 66 + k], 1.2, 1.1, 0.48); } else if (n === 6) { toot(s, [86, 90], 0.12, 0.8); toot(s, [86, 90], 0.12, 0.8, 0.2); toot(s, [88, 93], 0.4, 0.8, 0.4); } else { s.tone(700, 1760, 0.4, { vol: 0.10, attack: 0.03, rev: 0.7 }); s.tone(1760, 880, 0.7, { vol: 0.10, delay: 0.42, attack: 0.02, rev: 0.7 }); } return true; } // two proud engines, the little caboose, the balloon
      s.duck(3); toot(s, CHORD[n - 1], 0.4, 1.1); toot(s, CHORD.slice(0, n).flat(), 1.1, 1.15 - 0.12 * n, 0.5); [81, 85, 88, 93].slice(0, n + 1).forEach((m, i) => glock(s, m, 0.8, 0.58 + i * 0.09)); train.cheer(s, 0.2 + 0.15 * n, 0.9); return true;
    }
    case 'drain': train.brace(s); return true;
    case 'tunnel': d === false ? train.burst(s) : train.plunge(s); return true;
    case 'drained': [62, 69, 74, 78].forEach((m, i) => fiddle(s, m, 0.9, 2.2, i * 0.08, 0.6)); for (let i = 0; i < 8; i++) s.tone(1500 + 90 * i, 1540 + 90 * i, 0.06, { vol: 0.03, delay: 0.3 + i * 0.09, rev: 0.7 }); train.trumpet(s, 'scared', 0.55, 0.9); return true;
    // small worlds
    case 'globe': if (d?.in) { s.tone(392, 588, 0.5, { vol: 0.06, attack: 0.2, rev: 0.9 }); [86, 93, 98].forEach((m, i) => glass(s, m, 0.7, i * 0.12, 1.2)); return true; } if (soon(s, 'globe', 0.5)) return true; s.noise(0.5, 900, 1500, { vol: 0.09, q: 2, attack: 0.2, rev: 0.6 }); [86, 81, 90, 83, 93, 85, 88].forEach((m, i) => glass(s, m + 12, 0.45, 0.06 + i * 0.10 + 0.03 * R(), 0.7)); s.tone(294, 440, 0.8, { vol: 0.05, attack: 0.3, rev: 0.8 }); return true;
    case 'splash': { const v = typeof d === 'number' ? 0.5 + 0.5 * Math.min(1, d) : 1; s.noise(0.32, 1700, 480, { vol: 0.30 * v, q: 0.6 }); s.tone(220, 70, 0.18, { vol: 0.2 * v }); blub(s, 5, v, 0.12); return true; }
    case 'bed': s.tone(125, 620, 0.32, { vol: 0.24, type: 'triangle', vib: 24, vibAmt: 40 }); for (let i = 0; i < 3; i++) s.tone(760 + 150 * i, 980 + 170 * i, 0.06, { vol: 0.035, type: 'triangle', delay: 0.04 + i * 0.06 }); s.noise(0.2, 520, 240, { vol: 0.22, type: 'lowpass' }); return true;
    case 'plate': { if (soon(s, 'plate', 0.06)) return true; const f = hz([86, 88, 90, 93, 95][Math.floor(R() * 5)]); s.tone(f, f, 0.45, { vol: 0.08, attack: 2e-3, rev: 0.4 }); s.tone(f * 2.32, f * 2.32, 0.2, { vol: 0.045, attack: 2e-3 }); s.noise(0.015, 4200, 2600, { vol: 0.14, q: 2 }); s.tone(520, 760, 0.35, { vol: 0.05, type: 'triangle', vib: 17, vibAmt: 40, delay: 0.04 }); return true; }
    case 'sneeze': if (d?.big) train.sneeze(s, 1); else for (const [a, f] of [[0, 1], [0.16, 1.35], [0.30, 0.8], [0.52, 1.6]]) { s.noise(0.16, 3400 * f, 1100 * f, { vol: 0.24, q: 0.6, delay: a, rev: 0.4 }); s.tone(1250 * f, 420 * f, 0.13, { vol: 0.10, type: 'triangle', delay: a, rev: 0.3 }); } return true; // the pepper: the whole table, one after another
    case 'clank': if (soon(s, 'clank', 0.09)) return true; iron(s, 0.9, 0, 360); return true;
    // the handcar: down, up; k (0..1) is how fast it goes
    case 'pump': case 'handcar': if (soon(s, 'pump', 0.14)) return true; { const k = d?.k ?? 0.5, L = s.rails; L.up = !L.up; creak(s, 0.35, 0, 3, L.up ? 300 : 240); iron(s, 0.65, 0.07, L.up ? 420 : 340); wheels(s, 0.25 + 0.3 * k, 0.16); } return true;
    // small things
    case 'echospin': s.noise(0.16, 1300, 3000, { vol: 0.10, q: 1.6, attack: 0.04, rev: 0.4 }); glass(s, 86, 0.4, 0.02, 0.25); return true;
    case 'echohold': glass(s, 81, 0.35, 0, 0.5); return true;
    case 'shoulders': case 'stack': if (soon(s, 'hup', 0.4)) return true; glass(s, 81, 1, 0, 0.35); glass(s, 88, 1, 0.09, 0.5); block(s, 520, 0.5); return true;
    case 'half': iron(s, 0.6, 0, 330); glock(s, 80, 0.6, 0.08); glock(s, 85, 0.6, 0.22); return true; // a question: and the other one?
    case 'seesaw': creak(s, 0.8, 0, 4, 230); thud(s, 0.6); s.tone(190, 900, 0.3, { vol: 0.18, type: 'triangle', vib: 22, vibAmt: 30, delay: 0.03 }); return true;
    case 'there': iron(s, 0.8, 0, 300); thud(s, 0.7, 0, 96); harness(s, 0.5, 0.06, 3); return true;
    case 'swept': s.noise(0.3, 380, 1200, { vol: 0.24, q: 0.8, attack: 0.05 }); block(s, 210, 0.9, 0.04); return true;
    case 'stroke': s.noise(0.26, 620, 1100, { vol: 0.14, q: 0.9, attack: 0.07 }); blub(s, 3, 0.6, 0.08); return true;
    case 'pipe': if (!soon(s, 'pipe', 0.5)) { puff(s, 0.9, 0, 0.6); s.tone(196, 392, 0.4, { vol: 0.08, type: 'triangle', attack: 0.05 }); } return true;
    case 'tube': if (d?.out) { s.tone(620, 170, 0.12, { vol: 0.24 }); s.noise(0.16, 1400, 500, { vol: 0.24, q: 0.8 }); block(s, 300, 0.7, 0.03); } else { s.tone(150, 640, 0.16, { vol: 0.24 }); s.noise(0.9, 500, 2300, { vol: 0.16, q: 1.4, attack: 0.1, delay: 0.05, rev: 0.4 }); for (let i = 0; i < 5; i++) block(s, 520 + 60 * i, 0.25, 0.14 + i * 0.12); } return true;
    case 'passer': case 'arriving': s.bell(988, 0.7, 0.07); s.bell(988, 0.7, 0.06, 0.24); s.bell(1175, 0.9, 0.06, 0.48); return true;
    case 'lever': case 'points': iron(s, 0.7, 0.06, 300); creak(s, 0.6, 0, 4, 280); return true;
    // the cuff arrives: snow stops, then falls up; the last minute runs out of the past from all sides; the cuff snaps shut; time starts again with a jolt
    case 'gift': s.duck(6.6); [50, 57, 62, 66].forEach((m, i) => fiddle(s, m, 1.2, 4.4 - 0.5 * i, 0.3 + 0.4 * i, 1.6)); for (let i = 0; i < 5; i++) block(s, 980 - 40 * i, 0.5 - 0.06 * i, 0.1 + i * 0.16 * (1 + 0.28 * i)); glass(s, 93, 0.9, 1.55, 2.4); return true; // the clock runs down and stops
    case 'stir': for (let i = 0; i < 7; i++) glass(s, [74, 78, 81, 86, 90, 93, 98][i], 0.45, i * 0.11, 0.6); s.noise(1.0, 900, 3200, { vol: 0.09, q: 1, attack: 0.8, rev: 0.5 }); return true;
    case 'melt': s.morph(); s.tone(300, 74, 0.9, { vol: 0.13, type: 'triangle', rev: 0.6 }); return true;
    case 'lift': if (!gift) { puff(s, 0.9, 0, 0.5); s.tone(196, 392, 0.4, { vol: 0.10, type: 'triangle', attack: 0.05 }); return true; } s.riser(); for (let i = 0; i < 12; i++) { const a = 0.10 + 1.35 * (i / 12) ** 0.8; s.tone(300 + 60 * i, 620 + 90 * i, 0.10, { vol: 0.06, type: 'triangle', delay: a }); glass(s, [62, 66, 69, 74, 78, 81, 86, 81, 86, 90, 93, 98][i], 0.6, a, 0.5); } return true; // a footfall and a glass note for every Kiln that leaps in
    case 'bloom': s.tone(55, 41, 1.4, { vol: 0.30, attack: 0.15 }); s.noise(0.9, 240, 1700, { vol: 0.20, q: 0.6, attack: 0.5, rev: 0.7 }); [38, 45, 50, 54, 57, 62].forEach(m => horn(s, m, 0.9, 0.8, 0, 0.35)); return true;
    case 'clasp': s.noise(0.03, 4200, 2200, { vol: 0.24, q: 2 }); iron(s, 0.8, 0, 880); s.bell(hz(93), 2.2, 0.085, 0.02); s.tone(180, 90, 0.18, { vol: 0.28 }); return true;
    case 'born': s.tone(110, 34, 1.0, { vol: 0.42 }); [62, 66, 69, 74].forEach(m => horn(s, m, 1.1, 0.9, 0, 0.03)); [74, 78, 81, 86, 90].forEach((m, i) => glock(s, m, 0.9, i * 0.045)); return true;
    case 'snap': iron(s, 0.8, 0, 700); glass(s, 98, 0.9, 0.02, 0.8); return true;
    case 'bang': s.slam(); toot(s, [57, 62, 66, 69], 0.75, 1, 0.05); wheels(s, 0.9, 0.12); wheels(s, 0.7, 0.62); wheels(s, 0.5, 1.02); s.noise(1.0, 500, 1300, { vol: 0.16, q: 0.6, attack: 0.1, rev: 0.4 }); harness(s, 1, 0.08, 8); return true;
    case 'worn': train.hum(s, 'glock', 8, 0.21, 1); [50, 57, 62, 66].forEach(m => fiddle(s, m, 0.9, 1.6, 1.4, 0.3)); return true;
    // Tolliver and his people (foes.js may call train.* itself)
    case 'brake': train.brake(s, d?.v ?? (typeof d === 'number' ? d : 1), d?.t ?? 1.2); return true;
    case 'trumpet': train.trumpet(s, typeof d === 'string' ? d : d?.kind || 'call'); return true;
    case 'bigsneeze': train.sneeze(s, 1); return true;
    case 'sigh': train.sigh(s); return true;
    case 'clonk': case 'bumps': train.clonks(s, d?.n ?? 7); return true;
    case 'cheer': train.cheer(s, typeof d === 'number' ? Math.min(1, d) : 1); return true;
    case 'icicle': s.tone(2093, 1976, 0.3, { vol: 0.07, rev: 0.9 }); glass(s, 105, 0.7, 0.35, 0.6); return true;
    case 'couple': case 'choo': iron(s, 0.5, 0, 520); toot(s, [[81, 85], [83, 86], [86, 90], [88, 93]][num(d, 'n', 'i') % 4], 0.12, 0.55, 0.14); toot(s, [[81, 85], [83, 86], [86, 90], [88, 93]][num(d, 'n', 'i') % 4], 0.3, 0.6, 0.34); return true;
  }
  return false;
}
