// Synthesised sound: layered effects, continuous loops and a small generative score.
// No audio files. unlock() must be called from user gestures (iOS needs it, and
// needs the "playback" session + a silent <audio> so the ringer switch doesn't mute us).
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

// Level 2 score "Chime-Spires": 96 bpm, D major pentatonic over D / Bm / G / A. Per chord: b = bass root, p = pad voicing, k = kalimba notes.
const cD = { b: 38, p: [62, 66, 69, 76], k: [66, 69, 74, 76, 78] }, cB = { b: 35, p: [62, 66, 71, 74], k: [66, 71, 74, 78, 81] }, cG = { b: 31, p: [59, 66, 69, 74], k: [62, 69, 71, 74, 78] };
const cA = { b: 33, p: [57, 64, 69, 74], k: [64, 69, 71, 74, 76] }, cA2 = { b: 33, p: [59, 64, 66, 71], k: [64, 66, 69, 71, 76] }, cF = { b: 30, p: [62, 66, 69, 74], k: [66, 69, 74, 78, 81] };
const L2 = {
  ch: [cD, cD, cB, cB, cG, cG, cA, cA2, cB, cG, cF, cA, cB, cG, cA, cA2], // one per bar: A section, then B
  kA: [0, -1, -1, 2, -1, -1, 3, -1, 1, -1, 2, -1, 4, -1, 2, -1], kB: [0, -1, 2, 3, -1, 2, 4, -1, 0, -1, 2, 3, -1, 4, 2, -1],
  // glockenspiel lines keyed by 16th within the 8-bar section: A, its sparser answer (every other pass), B
  mA: { 0: 78, 2: 81, 4: 83, 10: 81, 20: 78, 22: 76, 24: 74, 32: 78, 34: 81, 36: 83, 42: 86, 52: 83, 54: 81, 56: 78, 64: 86, 67: 83, 70: 81, 72: 83, 86: 81, 88: 78, 96: 76, 98: 78, 100: 81, 106: 83, 112: 81, 120: 76, 124: 81, 126: 83 },
  mA2: { 4: 81, 8: 86, 22: 83, 24: 81, 28: 78, 36: 78, 40: 83, 54: 86, 56: 83, 60: 81, 64: 86, 68: 88, 70: 86, 72: 83, 88: 81, 92: 83, 96: 81, 100: 78, 104: 76, 120: 76, 124: 81, 126: 83 },
  mB: { 0: 86, 3: 83, 6: 81, 8: 83, 24: 86, 27: 83, 30: 81, 32: 78, 38: 81, 40: 86, 48: 88, 54: 86, 56: 83, 60: 81, 64: 86, 67: 83, 70: 81, 72: 83, 84: 81, 86: 83, 88: 86, 92: 90, 96: 88, 102: 86, 104: 83, 106: 81, 108: 78, 110: 76, 112: 76, 124: 74, 126: 76 },
};

// Level 3 score "The Crucible": 108 bpm, B minor (the relative of Sector 2's D, so the D-pentatonic effects still sit on it) over Bm / G / A / D / Em / F#m.
// Per chord: b = bass root, p = pad voicing (a third or so under Sector 2's, clear of the bass), k = spark notes.
const fB = { b: 35, p: [54, 59, 62, 66], k: [78, 83, 86, 90] }, fG = { b: 31, p: [55, 59, 62, 67], k: [79, 83, 86, 91] }, fA = { b: 33, p: [57, 61, 64, 69], k: [76, 81, 85, 88] };
const fD = { b: 38, p: [57, 62, 66, 69], k: [78, 81, 86, 90] }, fE = { b: 40, p: [55, 59, 64, 67], k: [76, 79, 83, 88] }, fF = { b: 42, p: [54, 57, 61, 66], k: [78, 81, 85, 90] };
const L3 = {
  s16: 60 / 108 / 4, // one 16th, in seconds
  ch: [fB, fB, fG, fA, fB, fD, fE, fF, fG, fA, fB, fB, fG, fA, fD, fA], // one per bar: A section, then B
  // bass by 16th, semitones above the chord's root: A drives in straight eighths, B leans on the dotted pulse
  bA: [0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 0, -1, 12, -1], bB: [0, -1, -1, 0, -1, -1, 12, -1, 0, -1, -1, 0, -1, -1, 12, -1],
  // horn lines keyed by 16th within the 8-bar section: A (the call, 3+3+2 against the bass), its sparser answer (every other pass), B (the anthem, in step with the bar while the bass takes the 3+3+2)
  mA: { 0: 71, 3: 74, 6: 78, 8: 83, 14: 81, 16: 78, 22: 76, 24: 78, 32: 79, 35: 78, 38: 74, 40: 76, 46: 74, 48: 73, 54: 74, 56: 76, 64: 71, 67: 74, 70: 78, 72: 83, 78: 85, 80: 86, 86: 85, 88: 81, 96: 83, 99: 79, 102: 76, 104: 79, 110: 76, 112: 78, 115: 81, 118: 83, 120: 85 },
  mA2: { 8: 78, 14: 76, 16: 74, 28: 71, 40: 79, 46: 78, 48: 76, 60: 71, 72: 83, 78: 81, 80: 78, 92: 83, 104: 79, 110: 76, 112: 78, 115: 81, 118: 83, 120: 85 },
  mB: { 0: 86, 6: 83, 8: 79, 12: 83, 16: 85, 22: 81, 24: 76, 28: 81, 32: 83, 38: 78, 40: 74, 44: 76, 48: 78, 56: 83, 60: 85, 64: 86, 70: 83, 72: 79, 76: 83, 80: 88, 86: 85, 88: 81, 92: 85, 96: 90, 102: 88, 104: 86, 112: 85, 116: 81, 120: 76, 124: 73 },
};
// a horn note is held until the next one starts (a half note at most): turn each line into step -> [note, length in 16ths]
for (const k of ['mA', 'mA2', 'mB']) { const m = L3[k], st = Object.keys(m).map(Number); st.forEach((s, i) => { m[s] = [m[s], Math.min(8, (i + 1 < st.length ? st[i + 1] : 128 + st[0]) - s)]; }); }

// Hub score "The Quicksilver Hall": 72 bpm, F major, the relative of Sector 1's D minor. Its four chords are Sector 1's (Fmaj9 / Dm9 / Bbmaj7 / C6-9) started from home, with Am7, Gm9 and a C sus for the B section.
// Per chord: b = bass root, p = pad voicing, k = celesta notes, low to high.
const qF = { b: 41, p: [57, 60, 64, 67], k: [65, 69, 72, 76, 79] }, qD = { b: 38, p: [57, 60, 64, 65], k: [62, 65, 69, 72, 76] }, qB = { b: 34, p: [58, 62, 65, 69], k: [62, 65, 69, 74, 77] }, qC = { b: 36, p: [55, 60, 62, 64], k: [64, 67, 69, 74, 76] };
const qA = { b: 45, p: [55, 60, 64, 67], k: [64, 67, 72, 76, 79] }, qG = { b: 43, p: [58, 62, 65, 69], k: [62, 65, 70, 74, 77] }, qS = { b: 36, p: [58, 62, 65, 67], k: [65, 67, 70, 74, 77] };
const L4 = {
  s16: 60 / 72 / 4, v: 0.97, // one 16th, in seconds; v scales every part, so the whole track's level is one number
  ch: [qF, qF, qD, qD, qB, qB, qC, qS, qB, qC, qA, qD, qB, qG, qS, qS], // one per bar: A section, then B
  // celesta by 16th, as an index into the chord's k: A is Sector 1's arpeggio (0 2 3 1 4 2 3) with a breath before the bar line, B a wave up and back
  kA: [0, -1, 2, -1, 3, -1, 1, -1, 4, -1, 2, -1, 3, -1, -1, -1], kB: [0, -1, 1, -1, 2, -1, 3, -1, 4, -1, 3, -1, 2, -1, 1, -1],
  // partials [ratio, decay s, level]: the celesta is harmonic and short; the glass bell has the glockenspiel's partials and a second fundamental a hair sharp, so it shimmers as it rings
  cel: [[1, 0.8, 1], [2, 0.35, 0.3], [4, 0.09, 0.22]], glass: [[1, 1.5, 1], [1.002, 1.5, 0.35], [2.76, 0.8, 0.3], [5.4, 0.12, 0.14]],
  // glass-bell lines keyed by 16th within the 8-bar section: A, its higher and sparser answer (every other pass), B
  mA: { 0: 81, 8: 84, 12: 79, 16: 81, 28: 77, 32: 76, 40: 77, 44: 81, 48: 84, 56: 81, 62: 79, 64: 86, 72: 84, 76: 81, 80: 77, 88: 79, 92: 81, 96: 79, 104: 76, 108: 74, 112: 72, 120: 74, 124: 77 },
  mA2: { 4: 84, 12: 88, 16: 86, 24: 84, 36: 81, 44: 84, 48: 88, 56: 86, 60: 84, 68: 89, 76: 86, 80: 84, 88: 81, 100: 79, 108: 81, 112: 84, 120: 74, 124: 77 },
  mB: { 0: 86, 6: 84, 8: 81, 12: 77, 16: 79, 24: 76, 28: 79, 32: 84, 40: 88, 44: 86, 48: 84, 54: 81, 56: 77, 60: 76, 64: 74, 70: 77, 72: 81, 76: 84, 80: 82, 88: 81, 92: 77, 96: 79, 104: 77, 108: 74, 112: 72, 120: 79, 124: 84 },
};

function silentWavUri() {
  const n = 2205, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 22050, true); v.setUint32(28, 44100, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  let s = ''; const b = new Uint8Array(buf); for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return 'data:audio/wav;base64,' + btoa(s);
}

export class Sfx {
  constructor() {
    this.ctx = null; this.sfxOn = true; this.musicOn = true; this.combo = 0; this.comboT = 0; this.loops = {}; this.musicTimer = null;
    this.track = 1; this.trackWant = 1; this._pads = [];
    const un = () => this.unlock();
    for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(ev, un, { capture: true, passive: true });
  }
  rest() {
    if (this.sleeping) return;
    this.sleeping = true;
    this.el?.pause();
    if (this.ctx) this.ctx.suspend().catch(() => {});
    clearInterval(this.musicTimer);
    this.musicTimer = null;
  }
  get running() { return !!this.ctx && this.ctx.state === 'running'; }
  unlock() {
    if (document.hidden) return;
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
    } catch (_) {}
    try {
      if (!this.ctx) this._init();
      if (this.musicTick && !this.musicTimer) this.musicTimer = setInterval(this.musicTick, 40);
      // A quick pause/resume can reach this gesture before suspend()
      // resolves. Queue the matching resume even if state still says running.
      if (this.ctx && (this.sleeping || this.ctx.state !== 'running')) {
        const p = this.ctx.resume(); if (p && p.catch) p.catch(() => {});
      }
      this.sleeping = false;
      if (this.ctx && !this._kicked) {
        const b = this.ctx.createBuffer(1, 1, 22050), s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.ctx.destination); s.start(0); this._kicked = true;
      }
      if (!this.el) {
        this.el = document.createElement('audio'); this.el.setAttribute('playsinline', ''); this.el.loop = true; this.el.src = silentWavUri(); this.el.volume = 0.001;
      }
      if (this.el.paused) { const p = this.el.play(); if (p && p.catch) p.catch(() => {}); }
    } catch (_) {}
  }
  _init() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC({ latencyHint: 'interactive' });
    this.comp = c.createDynamicsCompressor(); this.comp.threshold.value = -20; this.comp.knee.value = 14; this.comp.ratio.value = 5; this.comp.attack.value = 0.004; this.comp.release.value = 0.2;
    this.master = c.createGain(); this.master.gain.value = 1.7; this.comp.connect(this.master);
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -2.5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08; this.master.connect(lim); lim.connect(c.destination); this.out = lim;
    this.sfx = c.createGain(); this.sfx.gain.value = this.sfxOn ? 1 : 0; this.sfx.connect(this.comp);
    this.music = c.createGain(); this.music.gain.value = this.musicOn ? 0.6 : 0; this.music.connect(this.comp);
    // reverb
    const len = Math.floor(c.sampleRate * 2.6), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) { const t = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.6) * (i < 400 ? i / 400 : 1); } }
    this.rev = c.createConvolver(); this.rev.buffer = ir;
    const rg = c.createGain(); rg.gain.value = 0.5; this.rev.connect(rg); rg.connect(this.comp);
    this.sfxRev = c.createGain(); this.sfxRev.gain.value = this.sfxOn ? 1 : 0; this.sfxRev.connect(this.rev);
    this.musRev = c.createGain(); this.musRev.gain.value = this.musicOn ? 1 : 0; this.musRev.connect(this.rev);
    // delay for the arpeggio
    this.delay = c.createDelay(1.5); this.delay.delayTime.value = 0.536; const fb = c.createGain(); fb.gain.value = 0.36;
    const dl = c.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 2400;
    this.delay.connect(dl); dl.connect(fb); fb.connect(this.delay); dl.connect(this.music); dl.connect(this.musRev);
    // noise buffer shared by everything
    const nb = this.noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = nb.getChannelData(0);
    let last = 0; for (let i = 0; i < nd.length; i++) { const wn = Math.random() * 2 - 1; last = (last + 0.04 * wn) / 1.04; nd[i] = wn * 0.6 + last * 6; }
    this._mkLoops();
    this._startMusic();
  }
  setSfx(on) { this.sfxOn = on; if (this.sfx) { this.sfx.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.05); this.sfxRev.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.05); } }   // the reverb send too, or a wet tail leaks through
  setMusic(on) { this.musicOn = on; if (this.music) { this.music.gain.cancelScheduledValues(this.ctx.currentTime); this.music.gain.setTargetAtTime(on ? 0.6 : 0, this.ctx.currentTime, 0.2); this.musRev.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.2); } }
  // pull the score back for a few seconds so a fanfare can sit on top of it
  duck(sec) { if (!this.running || !this.musicOn) return; const t = this.ctx.currentTime, g = this.music.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0.14, t, 0.1); g.setTargetAtTime(0.6, t + sec, 0.5); }

  // ---------- building blocks
  _env(g, t, a, d, vol) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t + a); g.gain.setTargetAtTime(0.0001, t + a, d / 3.5); } // natural decay: ~3% left after d
  tone(f0, f1, dur, o = {}) {
    if (!this.running) return;
    const c = this.ctx, t = c.currentTime + (o.delay || 0), osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f0, t); if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vib; lg.gain.value = o.vibAmt || 20; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + dur * 1.6 + 0.2); }
    this._env(g, t, o.attack || 0.006, dur, o.vol || 0.2);
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = 0.8; osc.connect(f); f.connect(g); } else osc.connect(g);
    g.connect(o.bus || this.sfx); if (o.rev) { const r = c.createGain(); r.gain.value = o.rev; g.connect(r); r.connect(o.bus === this.music ? this.musRev : this.sfxRev); }
    osc.start(t); osc.stop(t + (o.attack || 0.006) + dur * 1.6 + 0.1);
  }
  noise(dur, f0, f1, o = {}) {
    if (!this.running) return;
    const c = this.ctx, t = c.currentTime + (o.delay || 0), s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q || 1; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = c.createGain(); g.gain.value = 0; this._env(g, t, o.attack || 0.004, dur, o.vol || 0.2); // shut until t: a delayed start could leak one full-scale sample at the default gain of 1
    s.connect(f); f.connect(g); g.connect(o.bus || this.sfx); if (o.rev) { const r = c.createGain(); r.gain.value = o.rev; g.connect(r); r.connect(this.sfxRev); }
    s.start(t, Math.random() * 1.5); s.stop(t + (o.attack || 0.004) + dur * 1.6 + 0.1);
  }
  bell(f, dur, vol, delay = 0, bus) { // inharmonic metal partials
    this.tone(f, f, dur, { vol, delay, rev: 0.6, bus }); this.tone(f * 2.76, f * 2.76, dur * 0.6, { vol: vol * 0.35, delay, rev: 0.6, bus }); this.tone(f * 5.4, f * 5.4, dur * 0.3, { vol: vol * 0.16, delay, bus });
  }

  // ---------- one-shots
  ui() { this.tone(1400, 1900, 0.05, { vol: 0.08, type: 'triangle' }); }
  step(alt) { this.noise(0.035, alt ? 2600 : 2100, 900, { vol: 0.07, q: 2 }); this.tone(alt ? 980 : 820, 520, 0.03, { vol: 0.035, type: 'triangle' }); }
  jump() { this.tone(300, 760, 0.16, { vol: 0.2 }); this.tone(600, 1500, 0.12, { vol: 0.05, type: 'triangle' }); this.noise(0.12, 1800, 5000, { vol: 0.05, type: 'highpass' }); }
  land(k = 1) { const v = Math.min(1, k); this.tone(150, 52, 0.16, { vol: 0.3 * v }); this.noise(0.08, 300, 120, { vol: 0.22 * v, type: 'lowpass' }); this.tone(1900, 1850, 0.07, { vol: 0.05 * v, rev: 0.4 }); this.tone(2870, 2800, 0.05, { vol: 0.03 * v }); }
  morph() {
    this.tone(640, 130, 0.3, { vol: 0.22, vib: 19, vibAmt: 45 }); this.noise(0.3, 2400, 300, { vol: 0.12, q: 4 });
    this.tone(500, 1100, 0.05, { vol: 0.09, delay: 0.1 }); this.tone(700, 1500, 0.045, { vol: 0.07, delay: 0.18 }); this.tone(90, 60, 0.25, { vol: 0.16 });
  }
  unmorph() {
    this.tone(150, 560, 0.2, { vol: 0.2, vib: 14, vibAmt: 20 }); this.noise(0.16, 500, 3200, { vol: 0.08, q: 3 });
    for (const [f, v] of [[2100, 0.07], [3170, 0.045], [4530, 0.03]]) this.tone(f, f * 0.995, 0.55, { vol: v, delay: 0.13, rev: 0.8 });
  }
  boing() { this.tone(130, 780, 0.34, { vol: 0.26, type: 'triangle', vib: 26, vibAmt: 50 }); this.tone(260, 1400, 0.28, { vol: 0.1, delay: 0.02 }); }
  pad() { this.tone(170, 980, 0.42, { vol: 0.3, type: 'triangle', vib: 30, vibAmt: 70, rev: 0.3 }); this.tone(340, 1900, 0.3, { vol: 0.1 }); this.noise(0.2, 900, 4000, { vol: 0.08, type: 'highpass' }); this.tone(110, 60, 0.2, { vol: 0.25 }); }
  droplet(big) {
    const t = this.ctx ? this.ctx.currentTime : 0; if (t - this.comboT > 1.3) this.combo = 0; this.comboT = t;
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], f = mtof(81 + scale[Math.min(this.combo, scale.length - 1)]); this.combo++;
    this.tone(f * 0.7, f, 0.05, { vol: 0.14 }); this.tone(f, f * 1.01, 0.22, { vol: 0.1, delay: 0.04, rev: 0.5 }); this.tone(f * 2, f * 2.02, 0.12, { vol: 0.035, delay: 0.04 });
    if (big) { this.tone(f * 1.5, f * 1.5, 0.3, { vol: 0.1, delay: 0.09, rev: 0.6 }); this.tone(f * 2, f * 2, 0.35, { vol: 0.08, delay: 0.15, rev: 0.6 }); }
  }
  core() {
    [74, 78, 81, 86, 90, 93].forEach((m, i) => this.bell(mtof(m), 0.9, 0.15, i * 0.075));
    this.tone(73, 55, 0.7, { vol: 0.3 }); this.noise(1.0, 6000, 9000, { vol: 0.05, type: 'highpass', rev: 0.8, attack: 0.2 });
    [62, 69, 74, 78].forEach((m) => this.tone(mtof(m), mtof(m), 1.3, { vol: 0.07, type: 'triangle', delay: 0.5, attack: 0.1, rev: 0.7 }));
  }
  unlock2() { this.tone(180, 720, 0.45, { vol: 0.16, type: 'sawtooth' }); [62, 66, 69, 74, 78].forEach((m, i) => this.bell(mtof(m + 12), 0.6, 0.12, 0.25 + i * 0.07)); this.noise(0.5, 400, 5000, { vol: 0.08, q: 2 }); }
  checkpoint() { this.bell(mtof(81), 0.6, 0.14); this.bell(mtof(88), 0.9, 0.14, 0.12); }
  hurt() {
    this.tone(520, 110, 0.3, { vol: 0.22, type: 'sawtooth' }); this.noise(0.22, 3000, 500, { vol: 0.25, q: 1.2 }); this.tone(90, 45, 0.25, { vol: 0.3 });
    for (let i = 0; i < 6; i++) this.tone(1800 + Math.random() * 2600, 1500 + Math.random() * 2000, 0.09, { vol: 0.06, delay: 0.05 + i * 0.045, rev: 0.5 });
  }
  zap() { this.noise(0.28, 2600, 900, { vol: 0.3, q: 5 }); this.tone(1300, 80, 0.32, { vol: 0.12, type: 'square' }); }
  die() { this.tone(700, 90, 0.7, { vol: 0.16, type: 'triangle', vib: 9, vibAmt: 30 }); this.noise(0.5, 1200, 200, { vol: 0.12, type: 'lowpass' }); this.tone(110, 40, 0.5, { vol: 0.25, delay: 0.45 }); }
  inflate() { this.noise(0.4, 500, 3200, { vol: 0.2, q: 1.5 }); this.tone(160, 520, 0.36, { vol: 0.16, type: 'triangle' }); this.tone(900, 1400, 0.08, { vol: 0.06, delay: 0.33 }); }
  deflate() { this.noise(0.3, 2800, 400, { vol: 0.16, q: 1.5 }); this.tone(480, 170, 0.25, { vol: 0.12, type: 'triangle' }); }
  plate() { this.noise(0.12, 160, 90, { vol: 0.4, type: 'lowpass' }); this.tone(95, 60, 0.3, { vol: 0.3 }); this.tone(220, 660, 0.5, { vol: 0.06, type: 'sawtooth', delay: 0.1 }); this.bell(1320, 0.5, 0.08, 0.15); }
  bridge() { [69, 73, 76, 81, 85, 88, 93].forEach((m, i) => this.bell(mtof(m), 0.7, 0.11, i * 0.11)); this.noise(1.0, 800, 6000, { vol: 0.07, q: 2, attack: 0.3, rev: 0.6 }); }
  gate() { [50, 57, 62, 66, 69, 74].forEach((m, i) => this.tone(mtof(m), mtof(m), 2.2, { vol: 0.09, type: i < 2 ? 'sawtooth' : 'triangle', attack: 0.4, delay: i * 0.05, rev: 0.8 })); this.noise(1.8, 200, 7000, { vol: 0.1, q: 1.5, attack: 0.9, rev: 0.7 }); this.bell(mtof(98), 1.2, 0.1, 1.0); }
  win() { [74, 78, 81, 86, 81, 86, 90, 93, 98].forEach((m, i) => this.bell(mtof(m), 0.8, 0.14, i * 0.1)); [50, 62, 69, 74, 78].forEach((m) => this.tone(mtof(m), mtof(m), 2.4, { vol: 0.08, type: 'triangle', delay: 0.9, attack: 0.05, rev: 0.8 })); }
  deny() { this.tone(170, 150, 0.09, { vol: 0.12, type: 'square' }); this.tone(130, 115, 0.12, { vol: 0.12, type: 'square', delay: 0.11 }); }
  secret() { [79, 83, 86, 91, 95].forEach((m, i) => this.bell(mtof(m), 0.7, 0.13, i * 0.09)); this.tone(mtof(55), mtof(55), 0.9, { vol: 0.12, type: 'triangle', rev: 0.6 }); this.noise(0.6, 5000, 9000, { vol: 0.04, type: 'highpass', attack: 0.1, rev: 0.7 }); }
  slamDrop() { this.tone(900, 140, 0.35, { vol: 0.14, type: 'sawtooth' }); this.noise(0.3, 3000, 600, { vol: 0.14, q: 1.2 }); }
  slam() { this.tone(110, 34, 0.5, { vol: 0.5 }); this.noise(0.35, 220, 60, { vol: 0.5, type: 'lowpass' }); this.noise(0.25, 2400, 700, { vol: 0.18, q: 0.8 }); this.bell(190, 1.2, 0.12); this.tone(52, 40, 0.7, { vol: 0.3, delay: 0.03 }); }
  boost() { this.noise(0.45, 600, 4200, { vol: 0.28, q: 0.9 }); this.tone(140, 620, 0.4, { vol: 0.2, type: 'sawtooth' }); this.tone(80, 55, 0.3, { vol: 0.25 }); }
  quack() {
    this.tone(520, 380, 0.11, { vol: 0.2, type: 'sawtooth', vib: 60, vibAmt: 60 }); this.tone(1040, 760, 0.1, { vol: 0.08, type: 'square' });
    this.tone(470, 330, 0.14, { vol: 0.2, type: 'sawtooth', delay: 0.15, vib: 55, vibAmt: 55 }); this.tone(940, 660, 0.12, { vol: 0.07, type: 'square', delay: 0.15 });
  }
  chime(n) { const pent = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96], f = mtof(pent[n % pent.length]); this.bell(f, 1.4, 0.16); this.tone(f * 2, f * 2, 0.8, { vol: 0.05, rev: 0.8, delay: 0.02 }); this.noise(0.08, 7000, 9000, { vol: 0.03, type: 'highpass' }); }
  rattle() { for (let i = 0; i < 5; i++) this.noise(0.04, 900, 500, { vol: 0.14, q: 3, delay: i * 0.07 }); this.tone(140, 120, 0.3, { vol: 0.1, type: 'square' }); }
  sealBreak() { this.noise(0.5, 1600, 300, { vol: 0.35, q: 0.8 }); [57, 64, 69, 73, 76].forEach((m, i) => this.bell(mtof(m + 12), 0.8, 0.12, 0.1 + i * 0.07)); this.tone(70, 40, 0.6, { vol: 0.35 }); }
  party() { [72, 76, 79, 84, 79, 84, 88].forEach((m, i) => this.tone(mtof(m), mtof(m), 0.14, { vol: 0.13, type: 'square', delay: i * 0.085 })); this.noise(0.5, 4000, 9000, { vol: 0.06, type: 'highpass', delay: 0.5, rev: 0.6 }); }
  // ---------- the Forge cutscene
  riser() {
    this.noise(1.6, 300, 5200, { vol: 0.15, q: 1.2, attack: 1.3, rev: 0.5 }); this.tone(110, 440, 1.6, { vol: 0.1, type: 'sawtooth', attack: 1.25, lp: 1800 }); this.tone(220, 880, 1.6, { vol: 0.06, type: 'triangle', attack: 1.25 });
    for (let i = 0; i < 9; i++) this.bell(mtof(72 + [0, 2, 5, 7, 9, 12, 14, 17, 19][i]), 0.3, 0.03 + i * 0.006, i * 0.17);
  }
  clank() { this.noise(0.05, 3200, 1200, { vol: 0.32, q: 2 }); this.tone(230, 170, 0.12, { vol: 0.22, type: 'square', lp: 1500 }); this.bell(740, 0.5, 0.15); this.bell(1110, 0.4, 0.09, 0.03); this.tone(92, 58, 0.16, { vol: 0.32 }); this.noise(0.25, 5000, 2500, { vol: 0.07, type: 'highpass', delay: 0.05 }); }
  fanfare() {
    const br = (m, d, dur, v) => { const f = mtof(m); this.tone(f, f, dur, { vol: v, type: 'sawtooth', delay: d, attack: 0.025, rev: 0.5, lp: 2600 }); this.tone(f * 1.006, f * 1.006, dur, { vol: v * 0.7, type: 'sawtooth', delay: d, attack: 0.03, lp: 2100 }); this.tone(f * 2, f * 2, dur * 0.7, { vol: v * 0.28, type: 'triangle', delay: d, rev: 0.5 }); };
    br(65, 0, 0.13, 0.1); br(69, 0.12, 0.13, 0.1); br(72, 0.24, 0.13, 0.1); br(77, 0.36, 0.42, 0.12); br(74, 0.8, 0.1, 0.09); br(77, 0.92, 0.1, 0.1); br(81, 1.04, 1.5, 0.13);
    for (const m of [53, 60, 65, 69, 72]) br(m, 1.04, 1.5, 0.04);
    for (const d of [0, 1.04]) { this.tone(88, 55, 0.45, { vol: 0.4, delay: d }); this.noise(0.2, 180, 80, { vol: 0.3, type: 'lowpass', delay: d }); }
    this.noise(1.4, 6500, 9000, { vol: 0.07, type: 'highpass', delay: 1.04, attack: 0.02, rev: 0.7 });
    [89, 93, 96, 101].forEach((m, i) => this.bell(mtof(m), 0.8, 0.06, 1.1 + i * 0.09));
  }
  pop(i = 0) { this.noise(0.14, 800, 250, { vol: 0.2, type: 'lowpass' }); this.noise(0.6, 5000, 8500, { vol: 0.05, type: 'highpass', delay: 0.06, attack: 0.02, rev: 0.6 }); this.bell(mtof(84 + (i % 4) * 3), 0.5, 0.05, 0.05); }
  tada() { [77, 81, 84, 89].forEach((m, i) => this.bell(mtof(m), 1.0, 0.11, i * 0.02)); this.tone(mtof(53), mtof(53), 0.9, { vol: 0.12, type: 'triangle', rev: 0.5 }); this.tone(mtof(65), mtof(65), 0.9, { vol: 0.07, type: 'triangle', rev: 0.5 }); }
  splash(k = 1) { this.noise(0.25, 1800, 500, { vol: 0.14 * k, q: 2 }); this.tone(380, 900, 0.05, { vol: 0.07 * k, delay: 0.03 }); this.tone(520, 1300, 0.04, { vol: 0.05 * k, delay: 0.09 }); }

  // ---------- Level 2, the Resonant Chime-Spires. Every pitched instrument sits on D major pentatonic so any mix of them is consonant.
  _pent(n, base = 62, max = 14) { n = Math.max(-10, Math.min(max, Math.round(n) || 0)); return mtof(base + 12 * Math.floor(n / 5) + [0, 2, 4, 7, 9][((n % 5) + 5) % 5]); }
  // the instruments share a bus with its own soft ceiling: one bell passes untouched, a pile of them stays level instead of slamming the master compressor
  _inst() {
    if (!this.inst) { const c = this.ctx, k = this.inst = c.createDynamicsCompressor(), m = c.createGain(); k.threshold.value = -10; k.knee.value = 6; k.ratio.value = 8; k.attack.value = 0.003; k.release.value = 0.25; m.gain.value = 0.62; k.connect(m); m.connect(this.sfx); } // 0.62 undoes the node's built-in make-up gain
    return this.inst;
  }
  // a struck resonator: partials [ratio, level, decay s, attack s, beat Hz] share one output and one reverb send
  _ring(f, parts, o = {}) {
    if (!this.running) return;
    const c = this.ctx, t = c.currentTime + (o.delay || 0), out = c.createGain(); out.gain.value = o.vol || 0.1; out.connect(this._inst());
    if (o.rev) { const r = c.createGain(); r.gain.value = o.rev; out.connect(r); r.connect(this.sfxRev); }
    for (const [r, a, d, at = 0.004, beat = 0] of parts) for (const b of beat ? [0, beat] : [0]) {
      const fr = f * r + b; if (fr > 15000) continue;
      const osc = c.createOscillator(), g = c.createGain(); osc.frequency.value = fr; this._env(g, t, at, d, b ? a * 0.35 : a); osc.connect(g); g.connect(out); osc.start(t); osc.stop(t + at + d * 1.6 + 0.1);
    }
  }
  // a sustained partial that lasts exactly `dur`: quick attack, slow settle, then a fade that reaches silence at `dur`
  _sus(f, dur, vol, o = {}) {
    if (!this.running) return;
    const c = this.ctx, t = c.currentTime, osc = c.createOscillator(), g = c.createGain(), fade = Math.min(1.5, dur * 0.3); osc.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(vol * 0.5, t + dur - fade); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(this._inst()); if (o.rev) { const r = c.createGain(); r.gain.value = o.rev; g.connect(r); r.connect(this.sfxRev); }
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  // instruments
  bellHit(n = 0, big = false) { // bronze bell: hum, prime, tierce, quint, nominal, then the short bright uppers; the low ones beat a little
    const f = this._pent(n) * (big ? 0.5 : 1), L = big ? 1.75 : 1;
    this._ring(f, [[0.5, 0.55, 3.4 * L, 0.006, 0.7], [1, 1, 2.8 * L, 0.004, 1.3], [1.189, 0.24, 2 * L], [1.5, 0.15, 1.5 * L], [2, 0.5, 1.5 * L, 0.004, 2.1], [2.52, 0.16, 0.9 * L], [3.01, 0.12, 0.65 * L], [4.03, 0.07, 0.4 * L], [5.93, 0.05, 0.12]], { vol: big ? 0.12 : 0.105, rev: 0.5 });
    this.noise(0.03, big ? 1700 : 3000, big ? 700 : 1300, { vol: big ? 0.12 : 0.08, q: 1.2 }); // the clapper
    if (big) { this.tone(98, 52, 0.3, { vol: 0.14 }); this.noise(0.12, 240, 90, { vol: 0.1, type: 'lowpass' }); }
  }
  forkHit(n = 0, dur = 6) { // giant tuning fork: pure, slowly beating, rings for the whole of `dur`
    dur = Math.max(0.6, +dur || 6); const f = this._pent(n, 74, 9);
    this._sus(f, dur, 0.085, { rev: 0.3 }); this._sus(f + 3, dur, 0.021); this._sus(f * 2, dur * 0.85, 0.01, { rev: 0.3 });
    this._ring(f, [[6.27, 1, 0.3], [6.31, 0.4, 0.2]], { vol: 0.035, rev: 0.4 }); this.noise(0.02, 2400, 1400, { vol: 0.05, q: 1.5 }); // clang tone + knock
  }
  gongHit() { // D2: the body speaks at once, the inharmonic shimmer blooms in after the strike
    this._ring(mtof(38), [[1, 0.85, 6.2, 0.008, 0.31], [1.5, 0.28, 4.6, 0.01], [2.004, 0.6, 5.2, 0.008, 0.9], [2.53, 0.26, 4.4, 0.15],
      [3.37, 0.32, 3.8, 0.3, 1.9], [4.47, 0.27, 3.4, 0.36], [5.06, 0.23, 3, 0.4, 2.7], [6.71, 0.17, 2.6, 0.44], [8.93, 0.12, 2.2, 0.48, 3.4], [10.1, 0.08, 1.8, 0.5], [13.4, 0.05, 1.5, 0.55]], { vol: 0.14, rev: 0.6 });
    this.noise(2.4, 1600, 3600, { vol: 0.04, q: 0.7, attack: 0.45, rev: 0.7 }); this.tone(125, 58, 0.22, { vol: 0.17 }); this.noise(0.1, 260, 100, { vol: 0.14, type: 'lowpass' });
  }
  windChime(n = 0) { // 4-5 tubular chimes drifting in
    const st = (((Math.round(n) || 0) % 5) + 5) % 5, idx = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5).slice(0, Math.random() < 0.5 ? 4 : 5); let d = 0;
    for (const i of idx) { this.bell(this._pent(st + i, 86), 1.1 + Math.random() * 0.5, 0.055 + Math.random() * 0.035, d); d += 0.14 + Math.random() * 0.16; }
    this.noise(0.5, 7000, 9000, { vol: 0.012, type: 'highpass', attack: 0.15, rev: 0.6 });
  }
  cymbal() {
    this.noise(0.9, 7500, 6000, { vol: 0.085, type: 'highpass', rev: 0.6 }); this.noise(0.35, 4200, 3000, { vol: 0.08, q: 0.7 });
    this._ring(mtof(102), [[1.003, 1, 0.7], [1.189, 0.9, 0.6], [1.587, 0.7, 0.5], [1.782, 0.6, 0.45], [2.378, 0.4, 0.35]], { vol: 0.02, rev: 0.5 }); // F#7 A7 D8 E8 A8: metal, but in key
    this.tone(170, 520, 0.2, { vol: 0.14, type: 'triangle', vib: 24, vibAmt: 26 }); this.tone(340, 900, 0.16, { vol: 0.045, delay: 0.02 });
  }
  // combat
  swish() {
    this.noise(0.13, 500, 3600, { vol: 0.21, q: 1.4, attack: 0.03 }); this.noise(0.15, 800, 5200, { vol: 0.23, q: 1.4, attack: 0.04, delay: 0.1 }); this.tone(620, 240, 0.1, { vol: 0.08, delay: 0.02 });
    this.tone(1760, 3520, 0.24, { vol: 0.07, delay: 0.06, vib: 34, vibAmt: 90, rev: 0.5 }); this.tone(2637, 5274, 0.18, { vol: 0.035, delay: 0.08, rev: 0.5 }); this.tone(4699, 4650, 0.3, { vol: 0.018, delay: 0.12, rev: 0.8 });
  }
  bonk() { this.tone(260, 85, 0.13, { vol: 0.3, type: 'triangle' }); this.tone(130, 240, 0.09, { vol: 0.14, delay: 0.035 }); this.noise(0.05, 500, 160, { vol: 0.2, type: 'lowpass' }); this.tone(2349, 2330, 0.14, { vol: 0.05, rev: 0.5 }); this.tone(6483, 6440, 0.05, { vol: 0.015 }); }
  enemyAlert() { this.tone(880, 1175, 0.07, { vol: 0.13, type: 'triangle' }); this.tone(1760, 2349, 0.06, { vol: 0.035 }); this.tone(1175, 1760, 0.1, { vol: 0.14, type: 'triangle', delay: 0.11, rev: 0.3 }); this.tone(2349, 3520, 0.08, { vol: 0.04, delay: 0.11 }); }
  enemyPop() {
    this.noise(0.09, 900, 250, { vol: 0.16, type: 'lowpass' }); this.tone(330, 110, 0.09, { vol: 0.18 }); this.tone(420, 1700, 0.17, { vol: 0.1, delay: 0.03, attack: 0.05 }); this.noise(0.2, 2500, 7000, { vol: 0.04, type: 'highpass', delay: 0.05 });
    [86, 90, 93].forEach((m, i) => this.bell(mtof(m), 0.55, 0.1, 0.17 + i * 0.075)); this.noise(0.5, 6000, 9000, { vol: 0.035, type: 'highpass', delay: 0.2, attack: 0.03, rev: 0.6 });
  }
  helmetClang() { this.noise(0.035, 1500, 700, { vol: 0.16, q: 1.5 }); this.tone(190, 178, 0.32, { vol: 0.15, type: 'square', lp: 800 }); this.tone(281, 266, 0.22, { vol: 0.08, type: 'square', lp: 1000 }); this.tone(513, 498, 0.1, { vol: 0.05 }); this.tone(95, 62, 0.14, { vol: 0.18 }); }
  helmetOff() {
    this.noise(0.05, 3000, 1200, { vol: 0.2, q: 2 }); this.tone(220, 165, 0.1, { vol: 0.13, type: 'square', lp: 1400 }); this.bell(740, 0.35, 0.08); this.tone(92, 58, 0.12, { vol: 0.16 });
    this.tone(520, 2100, 0.26, { vol: 0.13, delay: 0.07, attack: 0.1, vib: 7, vibAmt: 14 }); this.tone(1040, 4200, 0.22, { vol: 0.025, delay: 0.07, attack: 0.1 }); this.noise(0.24, 1200, 4500, { vol: 0.04, q: 3, delay: 0.07, attack: 0.08 });
  }
  stun() { this.tone(1175, 494, 0.5, { vol: 0.12, type: 'triangle', vib: 11, vibAmt: 70, attack: 0.03 }); this.tone(2349, 988, 0.4, { vol: 0.03, vib: 11, vibAmt: 140, attack: 0.03 }); [93, 90, 86].forEach((m, i) => this.tone(mtof(m), mtof(m), 0.12, { vol: 0.04, delay: 0.06 + i * 0.11, rev: 0.5 })); }
  shieldHit() {
    this.noise(0.03, 5200, 2600, { vol: 0.24, q: 1.4 }); this.bell(mtof(98), 0.22, 0.1); // tink
    this.noise(0.07, 2400, 700, { vol: 0.22, q: 1, delay: 0.04 }); this.tone(210, 80, 0.09, { vol: 0.18, delay: 0.04 }); this.tone(1480, 1380, 0.1, { vol: 0.04, type: 'square', lp: 3200, delay: 0.04 }); // crack
  }
  // magnet (the hum itself is loop 'mag')
  magOn() { this.tone(55, 110, 0.32, { vol: 0.17, type: 'sawtooth', lp: 700, attack: 0.12, vib: 27, vibAmt: 7 }); this.tone(110, 220, 0.32, { vol: 0.07, type: 'square', lp: 1000, attack: 0.12 }); this.noise(0.3, 500, 2600, { vol: 0.07, q: 4, attack: 0.15 }); this.tone(587, 1175, 0.07, { vol: 0.05, delay: 0.24, rev: 0.4 }); }
  magGrab(n = 0) {
    const f = this._pent([0, 2, 3, 5, 7, 8][Math.max(0, Math.min(5, Math.round(n) || 0))], 74);
    this.noise(0.06, 3400, 1300, { vol: 0.14, q: 5 }); this.tone(f * 2.5, f, 0.06, { vol: 0.06, type: 'square', lp: 4000 }); // zap
    this.noise(0.02, 4200, 2600, { vol: 0.14, q: 2, delay: 0.05 }); this.tone(180, 110, 0.05, { vol: 0.1, delay: 0.05 }); this.bell(f * 2, 0.3, 0.08, 0.05); // click
  }
  magFling() { this.noise(0.08, 700, 4800, { vol: 0.16, q: 1.4, attack: 0.05 }); this.noise(0.04, 5200, 2800, { vol: 0.19, type: 'highpass', delay: 0.06 }); this.tone(1900, 160, 0.26, { vol: 0.09, type: 'square', lp: 3600, delay: 0.06 }); this.noise(0.22, 2800, 600, { vol: 0.14, q: 5, delay: 0.06 }); this.tone(150, 58, 0.13, { vol: 0.15, delay: 0.06 }); }
  magZip() { this.noise(0.5, 350, 4400, { vol: 0.17, q: 1.3, attack: 0.28 }); this.tone(73, 220, 0.5, { vol: 0.15, type: 'sawtooth', lp: 900, attack: 0.2, vib: 36, vibAmt: 7 }); this.tone(294, 880, 0.5, { vol: 0.05, type: 'triangle', attack: 0.25 }); }
  magLatch() { this.noise(0.06, 320, 120, { vol: 0.24, type: 'lowpass' }); this.tone(135, 62, 0.13, { vol: 0.22 }); this.noise(0.03, 2600, 1200, { vol: 0.16, q: 2 }); this.bell(mtof(81), 0.7, 0.1, 0.02); }
  magEmpty() { this.tone(240, 170, 0.05, { vol: 0.1, type: 'triangle' }); this.noise(0.03, 1300, 700, { vol: 0.07, q: 2 }); this.tone(165, 140, 0.07, { vol: 0.07, type: 'triangle', delay: 0.07 }); }
  // world
  shatter() {
    this.noise(0.22, 6500, 3500, { vol: 0.22, type: 'highpass' }); this.noise(0.14, 2600, 900, { vol: 0.17, q: 0.8 }); this.tone(170, 62, 0.2, { vol: 0.2 });
    this._ring(mtof(98), [[1, 1, 0.3], [1.26, 0.8, 0.26], [1.498, 0.8, 0.22], [2, 0.6, 0.18], [2.52, 0.4, 0.14]], { vol: 0.045, rev: 0.6 });
    for (let i = 0; i < 11; i++) { const f = this._pent(11 - i + Math.floor(Math.random() * 3), 86), d = 0.1 + i * 0.075 + Math.random() * 0.05; this.tone(f, f * 0.995, 0.3, { vol: 0.07 - i * 0.004, delay: d, rev: 0.6 }); this.tone(f * 2.76, f * 2.76, 0.12, { vol: 0.02, delay: d }); }
    this.noise(0.9, 8000, 6000, { vol: 0.04, type: 'highpass', delay: 0.1, attack: 0.05, rev: 0.7 });
  }
  resOn() {
    [74, 78, 81, 83, 86, 90, 93, 98].forEach((m, i) => { const f = mtof(m); this.bell(f, 0.8, 0.085, i * 0.065); this.tone(f * 1.004, f * 1.004, 0.6, { vol: 0.02, delay: i * 0.065 + 0.01, rev: 0.8 }); });
    this.noise(1.1, 1500, 7500, { vol: 0.06, q: 1.4, attack: 0.55, rev: 0.7 }); [62, 69, 74].forEach((m) => this.tone(mtof(m), mtof(m), 1.3, { vol: 0.045, type: 'triangle', attack: 0.45, rev: 0.8 }));
  }
  resOff() { [93, 90, 86, 83, 81, 78].forEach((m, i) => this.bell(mtof(m), 0.4, 0.05 - i * 0.005, i * 0.055)); this.noise(0.55, 6500, 900, { vol: 0.06, q: 1.8, rev: 0.5 }); this.tone(880, 220, 0.5, { vol: 0.045, type: 'triangle', vib: 17, vibAmt: 10 }); }
  tick() { this.tone(1175, 1120, 0.045, { vol: 0.11, attack: 0.002 }); this.tone(2820, 2700, 0.02, { vol: 0.035, attack: 0.002 }); this.noise(0.012, 2400, 1600, { vol: 0.05, q: 3 }); }
  melodyGood(i = 0) { const f = this._pent([0, 2, 3, 5, 7, 8][Math.max(0, Math.min(5, Math.round(i) || 0))], 74); this.tone(f * 0.75, f, 0.05, { vol: 0.08 }); this.bell(f, 1.0, 0.14, 0.03); this.tone(f * 2, f * 2, 0.6, { vol: 0.04, delay: 0.05, rev: 0.8 }); }
  melodyBad() { for (const [m, d] of [[52, 0], [47, 0.17]]) { const f = mtof(m); this.tone(f, f * 0.985, 0.2, { vol: 0.17, type: 'triangle', lp: 650, delay: d }); this.tone(f * 2, f * 2, 0.06, { vol: 0.03, delay: d }); this.noise(0.03, 500, 250, { vol: 0.06, type: 'lowpass', delay: d }); } }
  melodySolved() {
    [74, 78, 81, 86, 90, 93, 98].forEach((m, i) => this.bell(mtof(m), 0.9, 0.1, i * 0.085)); [86, 90, 93, 98].forEach((m, i) => this.bell(mtof(m), 1.5, 0.09, 0.72 + i * 0.02));
    [50, 57, 62, 66].forEach((m) => this.tone(mtof(m), mtof(m), 1.6, { vol: 0.07, type: 'triangle', delay: 0.72, attack: 0.04, rev: 0.7 }));
    this.tone(mtof(38), mtof(38), 1.2, { vol: 0.13, delay: 0.72 }); this.noise(1.2, 6500, 9000, { vol: 0.045, type: 'highpass', delay: 0.72, attack: 0.03, rev: 0.7 });
  }
  doorOpen() {
    this.noise(1.3, 120, 170, { vol: 0.4, type: 'lowpass', attack: 0.4 }); this.noise(1.2, 420, 260, { vol: 0.11, q: 2.5, attack: 0.3 }); this.tone(46, 40, 1.2, { vol: 0.2, type: 'sawtooth', lp: 260, attack: 0.3, vib: 15, vibAmt: 5 });
    for (let i = 0; i < 5; i++) { const d = 0.16 + i * 0.2; this.noise(0.025, 1900, 900, { vol: 0.13, q: 3, delay: d }); this.tone(420, 300, 0.025, { vol: 0.05, type: 'square', lp: 1800, delay: d }); }
    this.tone(105, 38, 0.4, { vol: 0.36, delay: 1.2 }); this.noise(0.26, 210, 70, { vol: 0.32, type: 'lowpass', delay: 1.2 }); this.noise(0.08, 1400, 500, { vol: 0.12, q: 1, delay: 1.2 }); this.bell(mtof(50), 1.3, 0.09, 1.22); this.bell(mtof(57), 1.0, 0.05, 1.22);
  }
  // ---------- Sector 2, round two: what the chimebacks do to you, and the machines on the upper range
  cellLost(left = 2) { // a temper cell cracks: hot glass ping over a dull body blow, lower and nastier when one is left
    const f = left <= 1 ? 330 : 440;
    this.tone(f * 2, f * 0.5, 0.26, { vol: 0.2, type: 'sawtooth', lp: 2400 }); this.tone(95, 42, 0.3, { vol: 0.34 }); this.noise(0.16, 3400, 600, { vol: 0.26, q: 1.1 });
    this.bell(mtof(left <= 1 ? 85 : 90), 0.35, 0.1, 0.02); this.noise(0.05, 7000, 5000, { vol: 0.12, type: 'highpass', delay: 0.01 });
    if (left <= 1) for (let i = 0; i < 3; i++) this.tone(196, 185, 0.12, { vol: 0.12, type: 'triangle', delay: 0.3 + i * 0.2, lp: 900 });
  }
  heal() { [74, 78, 81, 86].forEach((m, i) => this.bell(mtof(m), 0.5, 0.1, i * 0.07)); this.tone(300, 900, 0.3, { vol: 0.07, type: 'triangle', attack: 0.05 }); this.noise(0.3, 1500, 6000, { vol: 0.05, q: 2, attack: 0.08, rev: 0.6 }); }
  meltdown() { // the alloy lets go: a long sagging groan, hiss of quench, one low toll
    this.tone(620, 55, 1.0, { vol: 0.13, type: 'sawtooth', lp: 1800, vib: 7, vibAmt: 26 }); this.tone(310, 40, 1.1, { vol: 0.12, type: 'triangle' });
    this.noise(0.9, 5200, 500, { vol: 0.12, q: 0.8, attack: 0.03 }); this.noise(0.25, 300, 90, { vol: 0.2, type: 'lowpass' });
    this._ring(mtof(38), [[1, 1, 2.6, 0.01, 0.8], [2, 0.5, 1.8], [2.76, 0.3, 1.0], [4.1, 0.12, 0.5]], { vol: 0.08, rev: 0.6, delay: 0.5 });
  }
  xylo(n = 0) { // rosewood-on-metal bar: quick mallet knock, hollow fundamental, the tuned 4th partial
    const f = this._pent(n, 69);
    this.noise(0.012, 2600, 1400, { vol: 0.12, q: 1.5 }); this.tone(f, f, 0.42, { vol: 0.2, type: 'triangle', attack: 0.002, rev: 0.4 }); this.tone(f * 4, f * 4, 0.12, { vol: 0.06, attack: 0.002, rev: 0.4 }); this.tone(f * 9.2, f * 9.2, 0.04, { vol: 0.02, attack: 0.002 });
  }
  barFall() { this.tone(520, 130, 0.55, { vol: 0.09, type: 'triangle', attack: 0.02 }); this.noise(0.4, 900, 240, { vol: 0.09, q: 1, attack: 0.05 }); this.tone(180, 70, 0.2, { vol: 0.12, delay: 0.02 }); }
  metroTick(i = 0) { const f = [1480, 1320, 1568][i % 3]; this.tone(f, f * 0.96, 0.05, { vol: 0.12, attack: 0.002, type: 'triangle' }); this.noise(0.014, 3000, 1800, { vol: 0.09, q: 3 }); this.tone(190, 120, 0.06, { vol: 0.14 }); }
  organ(n = 0) { // a pipe speaks: chiff, then a stack of drawbars with a slow tremulant
    const f = this._pent(n, 50);
    this.noise(0.08, 1400, 2600, { vol: 0.07, q: 1.2 });
    for (const [r, v, ty] of [[1, 0.1, 'triangle'], [2, 0.07, 'sine'], [3, 0.035, 'sine'], [4, 0.03, 'sine'], [0.5, 0.08, 'sine']]) this.tone(f * r, f * r, 0.85, { vol: v, type: ty, attack: 0.07, vib: 5.5, vibAmt: f * r * 0.006, rev: 0.6 });
  }
  pipeBlast() { this.noise(0.42, 500, 3800, { vol: 0.24, q: 0.9, attack: 0.02 }); this.tone(140, 620, 0.3, { vol: 0.16, type: 'triangle' }); this.tone(70, 48, 0.25, { vol: 0.28 }); this.tone(880, 1760, 0.2, { vol: 0.05, delay: 0.05, rev: 0.5 }); }
  ramWind() { for (let i = 0; i < 3; i++) { this.noise(0.07, 700, 300, { vol: 0.16, type: 'lowpass', delay: i * 0.15 }); this.tone(120, 80, 0.07, { vol: 0.2, delay: i * 0.15 }); } this.tone(180, 330, 0.5, { vol: 0.1, type: 'sawtooth', lp: 900, attack: 0.1 }); }
  ramCharge() { this.tone(160, 420, 0.5, { vol: 0.16, type: 'sawtooth', lp: 1400, attack: 0.03 }); this.noise(0.5, 400, 1600, { vol: 0.16, q: 0.8, attack: 0.05 }); this.tone(60, 45, 0.5, { vol: 0.24, vib: 22, vibAmt: 14 }); }
  skid() { this.noise(0.4, 2600, 700, { vol: 0.3, q: 2.5, attack: 0.02 }); this.tone(900, 420, 0.3, { vol: 0.05, type: 'sawtooth', lp: 2200, vib: 30, vibAmt: 60 }); }
  rear() { this.tone(150, 310, 0.5, { vol: 0.15, type: 'sawtooth', lp: 1100, attack: 0.08, vib: 9, vibAmt: 10 }); this.tone(1175, 1568, 0.5, { vol: 0.035, attack: 0.1, rev: 0.5 }); this.noise(0.45, 300, 900, { vol: 0.08, q: 1, attack: 0.15 }); }
  shock(big = true) { // the bell-helmet comes down: iron on stone, sub thump, a ring that rolls outward
    this.tone(big ? 82 : 110, 34, 0.5, { vol: 0.5 }); this.noise(0.2, 260, 70, { vol: 0.45, type: 'lowpass' }); this.noise(0.6, 900, 180, { vol: 0.16, q: 0.7, attack: 0.02, rev: 0.5 });
    if (big) this._ring(mtof(50), [[1, 1, 1.6, 0.004, 1.1], [2.02, 0.6, 1.1], [2.76, 0.35, 0.7], [5.4, 0.12, 0.25]], { vol: 0.12, rev: 0.5 }); else this.tone(240, 120, 0.2, { vol: 0.14, type: 'triangle' });
  }
  spitCharge() { this.tone(660, 1980, 0.55, { vol: 0.12, attack: 0.1, vib: 16, vibAmt: 40, rev: 0.5 }); this.tone(1320, 3960, 0.55, { vol: 0.05, attack: 0.15 }); this.tone(330, 990, 0.55, { vol: 0.08, type: 'triangle', attack: 0.1 }); this.noise(0.5, 3000, 8000, { vol: 0.06, type: 'highpass', attack: 0.2 }); }
  shardSpit() { this.noise(0.1, 1800, 5200, { vol: 0.18, q: 1.6 }); this.tone(520, 1400, 0.12, { vol: 0.12, type: 'triangle' }); this.bell(mtof(93), 0.3, 0.06, 0.02); }
  shardHit() { this.noise(0.14, 6000, 2400, { vol: 0.2, type: 'highpass' }); this.noise(0.1, 1400, 400, { vol: 0.2, q: 0.9 }); this.tone(150, 60, 0.16, { vol: 0.22 }); for (let i = 0; i < 5; i++) { const f = this._pent(8 + Math.floor(Math.random() * 6), 86); this.tone(f, f * 0.99, 0.22, { vol: 0.05, delay: 0.04 + i * 0.05, rev: 0.6 }); } }
  shardBat() { this.noise(0.03, 4200, 2000, { vol: 0.26, q: 1.2 }); this.bell(mtof(96), 0.4, 0.13); this.tone(300, 1500, 0.12, { vol: 0.1, type: 'triangle', delay: 0.01 }); this.tone(190, 90, 0.08, { vol: 0.2 }); }
  screech() { this.tone(1400, 2600, 0.18, { vol: 0.17, type: 'sawtooth', lp: 4200, vib: 38, vibAmt: 160 }); this.tone(2600, 1700, 0.3, { vol: 0.15, type: 'sawtooth', lp: 4200, vib: 38, vibAmt: 200, delay: 0.17, rev: 0.4 }); this.tone(3900, 2550, 0.25, { vol: 0.04, delay: 0.17 }); this.tone(700, 1300, 0.16, { vol: 0.1, type: 'triangle' }); }
  dive() { this.noise(0.6, 900, 5200, { vol: 0.26, q: 1.6, attack: 0.1 }); this.tone(1500, 420, 0.6, { vol: 0.12, type: 'triangle', attack: 0.05 }); }
  crash() { this.tone(120, 46, 0.25, { vol: 0.36 }); this.noise(0.14, 700, 160, { vol: 0.32, type: 'lowpass' }); this.noise(0.3, 2400, 600, { vol: 0.1, q: 0.8, delay: 0.03 }); [88, 84].forEach((m, i) => this.bell(mtof(m), 0.3, 0.05, 0.05 + i * 0.09)); }
  // --- more work for the magnet: ring coils, the wrecking ball, the organ's stopper, the hammer drop
  coilPass(n = 0) { const f = mtof(62 + Math.min(n, 7) * 2); this.noise(0.17, 900, 5600, { vol: 0.15, q: 1.5, attack: 0.02 }); this.tone(f * 0.5, f * 2, 0.17, { vol: 0.13, type: 'sawtooth', lp: 2600, attack: 0.01 }); this.tone(96, 44, 0.13, { vol: 0.24 }); this.bell(f * 4, 0.55, 0.06, 0.03); }
  coilThrow() { this.noise(0.45, 4200, 500, { vol: 0.16, q: 1.1, attack: 0.03 }); this.tone(880, 220, 0.4, { vol: 0.08, type: 'triangle', attack: 0.02, rev: 0.4 }); }
  rideOn() { this.noise(0.06, 320, 120, { vol: 0.24, type: 'lowpass' }); this.tone(150, 70, 0.14, { vol: 0.22 }); this._ring(mtof(57), [[1, 1, 1.1], [2.76, 0.4, 0.6], [5.4, 0.15, 0.3]], { vol: 0.06, rev: 0.5 }); }
  ballHaul() { this.tone(48, 96, 0.5, { vol: 0.2, type: 'sawtooth', lp: 500, attack: 0.15, vib: 19, vibAmt: 5 }); for (let i = 0; i < 4; i++) this.noise(0.03, 2400 + i * 300, 1400, { vol: 0.07, q: 3, delay: 0.08 + i * 0.09 }); }
  ballClang(k = 1) { k = Math.min(1, Math.max(0.25, k)); this.tone(92, 40, 0.32, { vol: 0.34 * k }); this.noise(0.1, 520, 140, { vol: 0.3 * k, type: 'lowpass' }); this.noise(0.03, 3000, 1500, { vol: 0.14 * k, q: 1.5 }); this._ring(mtof(45), [[1, 1, 1.7, 0.004, 0.8], [2.32, 0.5, 1.1], [3.9, 0.3, 0.7], [5.4, 0.16, 0.4]], { vol: 0.08 * k, rev: 0.5 }); }
  wallSmash() { this.tone(110, 32, 0.6, { vol: 0.5 }); this.noise(0.25, 420, 80, { vol: 0.45, type: 'lowpass' }); this.noise(0.7, 5200, 1200, { vol: 0.2, type: 'highpass', attack: 0.01, rev: 0.5 }); for (let i = 0; i < 8; i++) { const f = this._pent(6 + Math.floor(Math.random() * 8), 84); this.tone(f, f * 0.985, 0.3, { vol: 0.05, delay: 0.05 + i * 0.06, rev: 0.6 }); } }
  plugPop() { this.tone(230, 640, 0.07, { vol: 0.32 }); this.noise(0.05, 1800, 600, { vol: 0.24, q: 1.2 }); this.noise(0.8, 3000, 900, { vol: 0.11, q: 0.7, delay: 0.06, attack: 0.05, rev: 0.4 }); this.bell(mtof(74), 0.6, 0.07, 0.05); }
  hammerFall() { this.noise(0.3, 600, 3800, { vol: 0.16, q: 1.4, attack: 0.04 }); this.tone(520, 130, 0.28, { vol: 0.12, type: 'sawtooth', lp: 1800 }); }
  waveStart(n = 1) { // war-bells: one more toll per wave, over a rising drone
    this.tone(55, 110, 1.0, { vol: 0.11, type: 'sawtooth', lp: 500, attack: 0.2 }); this.noise(0.9, 200, 1400, { vol: 0.07, q: 0.8, attack: 0.3, rev: 0.5 });
    for (let i = 0; i < n; i++) this._ring(mtof(50 + (i === n - 1 ? 7 : 0)), [[0.5, 0.5, 2.4, 0.006, 0.9], [1, 1, 2.0, 0.004, 1.4], [1.189, 0.3, 1.4], [2, 0.5, 1.1], [2.52, 0.2, 0.7], [4.03, 0.08, 0.3]], { vol: 0.065, rev: 0.6, delay: 0.12 + i * 0.3 });
  }
  fanfare2() { // the magnetic harness: fanfare()'s size and length, a new call in D major, two zaps
    const br = (m, d, dur, v) => { const f = mtof(m); this.tone(f, f, dur, { vol: v, type: 'sawtooth', delay: d, attack: 0.025, rev: 0.5, lp: 2600 }); this.tone(f * 1.006, f * 1.006, dur, { vol: v * 0.7, type: 'sawtooth', delay: d, attack: 0.03, lp: 2100 }); this.tone(f * 2, f * 2, dur * 0.7, { vol: v * 0.28, type: 'triangle', delay: d, rev: 0.5 }); };
    br(74, 0, 0.1, 0.1); br(74, 0.13, 0.1, 0.09); br(81, 0.26, 0.36, 0.12); br(83, 0.66, 0.1, 0.09); br(81, 0.78, 0.1, 0.09); br(78, 0.9, 0.1, 0.1); br(86, 1.04, 1.5, 0.12);
    for (const m of [50, 57, 62, 66, 69]) br(m, 1.04, 1.5, 0.04);
    for (const d of [0, 1.04]) { this.tone(88, 55, 0.45, { vol: 0.4, delay: d }); this.noise(0.2, 180, 80, { vol: 0.3, type: 'lowpass', delay: d }); }
    this.noise(1.4, 6500, 9000, { vol: 0.07, type: 'highpass', delay: 1.04, attack: 0.02, rev: 0.7 });
    [90, 93, 98, 102].forEach((m, i) => this.bell(mtof(m), 0.8, 0.06, 1.1 + i * 0.09));
    for (const [d, a, b] of [[0.44, 2400, 500], [0.94, 500, 2600]]) { this.noise(0.11, a * 1.3, b * 1.3, { vol: 0.1, q: 5, delay: d }); this.tone(a, b, 0.1, { vol: 0.04, type: 'square', lp: 3500, delay: d }); }
  }

  // ---------- Sector 3, the Crucible. Pitched parts sit on B minor (B D E F# A: the same five notes as Sector 2). k = 0..1 loudness for distance.
  // White Heat (the burn itself is loop 'heat')
  ignite() { // a tenth of a second of whoosh climbing, then the gas catches (a soft thump) and the roar opens, with a hot ting riding on top
    this.noise(0.16, 260, 3600, { vol: 0.24, q: 1.2, attack: 0.1 }); this.tone(165, 1175, 0.14, { vol: 0.1, type: 'sawtooth', lp: 2400, attack: 0.09 }); this.tone(330, 2349, 0.14, { vol: 0.045, type: 'triangle', attack: 0.09 });
    this.tone(62, 145, 0.12, { vol: 0.22, delay: 0.1, attack: 0.012 }); this.noise(0.12, 420, 150, { vol: 0.24, type: 'lowpass', delay: 0.1 });
    this.noise(0.36, 1100, 2000, { vol: 0.36, q: 0.7, delay: 0.1, attack: 0.02 }); this.noise(0.3, 2800, 4400, { vol: 0.11, q: 1.4, delay: 0.1, attack: 0.02 });
    this.noise(0.03, 6000, 3500, { vol: 0.1, q: 1.5, delay: 0.12 }); this.bell(mtof(95), 0.34, 0.12, 0.12); this.tone(mtof(102), mtof(102), 0.24, { vol: 0.04, delay: 0.16, rev: 0.4 });
  }
  cool() { // the flame dies in a falling hiss, then the metal ticks as it shrinks
    this.noise(0.34, 5200, 1400, { vol: 0.13, q: 0.9, attack: 0.015 }); this.noise(0.28, 7000, 4500, { vol: 0.07, type: 'highpass' }); this.tone(880, 220, 0.3, { vol: 0.06, type: 'triangle' });
    for (const [d, f, v] of [[0.3, 2637, 0.08], [0.44, 2093, 0.06], [0.66, 2349, 0.035]]) { this.tone(f, f * 0.97, 0.035, { vol: v, delay: d, attack: 0.002, rev: 0.4 }); this.tone(f * 2.4, f * 2.4, 0.012, { vol: v * 0.4, delay: d, attack: 0.002 }); this.noise(0.01, 3600, 2200, { vol: v * 0.9, q: 3, delay: d }); }
  }
  quench() { // red-hot metal into the trough: the plunge, a long cloud of steam, the water spitting under it
    this.tone(130, 44, 0.32, { vol: 0.34 }); this.noise(0.2, 320, 90, { vol: 0.32, type: 'lowpass' }); this.noise(0.22, 1800, 500, { vol: 0.16, q: 2 });
    this.noise(2.2, 6000, 3000, { vol: 0.28, type: 'highpass', attack: 0.08, rev: 0.5 }); this.noise(1.7, 3000, 1200, { vol: 0.2, q: 0.8, attack: 0.09 }); this.tone(170, 80, 0.7, { vol: 0.09, type: 'triangle', vib: 13, vibAmt: 40, delay: 0.05 });
    for (let i = 0; i < 9; i++) this.noise(0.03, 1600 + Math.random() * 3000, 1200, { vol: 0.1 - i * 0.008, q: 4, delay: 0.12 + i * 0.12 + Math.random() * 0.07 });
  }
  // machines
  hammer(k = 1) { // the drop-hammer on its anvil: the floor takes the weight, iron bites iron, the block rings and the hall answers
    k = Math.max(0, Math.min(1, +k || 0)); if (k < 0.02) return;
    this.tone(104, 32, 0.55, { vol: 0.42 * k }); this.noise(0.3, 240, 60, { vol: 0.4 * k, type: 'lowpass' }); this.tone(50, 38, 0.7, { vol: 0.26 * k, delay: 0.03 });
    this.noise(0.05, 3400, 1300, { vol: 0.3 * k, q: 2 }); this.tone(236, 172, 0.13, { vol: 0.18 * k, type: 'square', lp: 1500 }); this.bell(494, 0.6, 0.16 * k); this.bell(740, 0.45, 0.13 * k, 0.012);
    this._ring(mtof(54), [[1, 1, 1.0, 0.004, 1.2], [2.32, 0.6, 0.75], [3.9, 0.45, 0.5], [5.4, 0.3, 0.32], [8.2, 0.18, 0.16], [11.6, 0.1, 0.08]], { vol: 0.2 * k, rev: 0.5 });
    this.noise(0.7, 800, 170, { vol: 0.15 * k, q: 0.7, attack: 0.02, rev: 0.6 });
  }
  flame(k = 1) { // a gas jet lighting: the pop, then half a second of roar with the flutter of the flame in it
    k = Math.max(0, Math.min(1, +k || 0)); if (k < 0.02) return;
    this.tone(84, 170, 0.09, { vol: 0.24 * k }); this.noise(0.1, 420, 150, { vol: 0.26 * k, type: 'lowpass' });
    this.noise(0.4, 520, 1200, { vol: 0.3 * k, q: 0.8, attack: 0.04 }); this.noise(0.4, 900, 1600, { vol: 0.26 * k, q: 0.8, delay: 0.16, attack: 0.12 }); // two overlapping breaths hold the roar up
    this.noise(0.5, 1900, 3400, { vol: 0.13 * k, q: 1.4, attack: 0.1 }); this.noise(0.5, 200, 280, { vol: 0.2 * k, type: 'lowpass', attack: 0.08 }); this.tone(104, 150, 0.5, { vol: 0.1 * k, type: 'sawtooth', lp: 520, attack: 0.08, vib: 29, vibAmt: 26 });
  }
  rocker() { // the catapult beam: timber slams down on its iron stop and the other end throws you
    this.tone(215, 84, 0.1, { vol: 0.22, type: 'triangle' }); this.noise(0.07, 760, 200, { vol: 0.2, type: 'lowpass' }); this.noise(0.035, 2500, 1000, { vol: 0.16, q: 1.5 }); this.tone(310, 248, 0.07, { vol: 0.09, type: 'square', lp: 1400 }); this.bell(494, 0.3, 0.06, 0.01); this.tone(92, 52, 0.2, { vol: 0.2 });
    this.tone(170, 1050, 0.34, { vol: 0.26, type: 'triangle', vib: 24, vibAmt: 44, delay: 0.03 }); this.tone(340, 2100, 0.26, { vol: 0.07, delay: 0.05 }); this.noise(0.26, 700, 4400, { vol: 0.13, q: 1.2, delay: 0.04, attack: 0.07 });
  }
  beltTick() { this.noise(0.014, 1900, 950, { vol: 0.06, q: 3 }); this.tone(540, 400, 0.022, { vol: 0.035, type: 'square', lp: 1700, attack: 0.002 }); this.tone(170, 110, 0.03, { vol: 0.05, attack: 0.002 }); }
  lever() { // the big lock: the ratchet runs round, the bolt drops, and the door starts to grind
    for (let i = 0; i < 5; i++) { const d = i * 0.075; this.noise(0.022, 1700 + i * 130, 850, { vol: 0.2, q: 3, delay: d }); this.tone(400 + i * 24, 290, 0.025, { vol: 0.08, type: 'square', lp: 1800, delay: d }); }
    this.tone(124, 44, 0.32, { vol: 0.36, delay: 0.42 }); this.noise(0.2, 270, 80, { vol: 0.32, type: 'lowpass', delay: 0.42 }); this.noise(0.06, 1500, 520, { vol: 0.15, q: 1, delay: 0.42 });
    this._ring(mtof(47), [[1, 1, 0.9, 0.004, 0.9], [2.32, 0.5, 0.6], [3.9, 0.3, 0.35], [5.4, 0.15, 0.2]], { vol: 0.055, rev: 0.5, delay: 0.43 });
    this.noise(0.85, 110, 165, { vol: 0.36, type: 'lowpass', delay: 0.48, attack: 0.25 }); this.noise(0.75, 400, 260, { vol: 0.1, q: 2.5, delay: 0.5, attack: 0.2 }); this.tone(45, 40, 0.8, { vol: 0.19, type: 'sawtooth', lp: 250, delay: 0.48, attack: 0.22, vib: 14, vibAmt: 5 });
  }
  // slag and molten metal
  slagBreak() { // a slag wall goes: the crunch, glassy chunks skittering down, and what is left sizzling as it melts
    this.tone(112, 34, 0.5, { vol: 0.38 }); this.noise(0.26, 440, 80, { vol: 0.36, type: 'lowpass' }); this.noise(0.2, 1700, 420, { vol: 0.26, q: 0.8 }); this.noise(0.16, 5600, 2400, { vol: 0.2, type: 'highpass' });
    for (let i = 0; i < 7; i++) { const d = 0.07 + i * 0.07 + Math.random() * 0.04, f = 1500 + Math.random() * 2600; this.noise(0.04, 700 + Math.random() * 900, 300, { vol: 0.19 - i * 0.018, q: 2, delay: d }); this.tone(f, f * 0.96, 0.07, { vol: 0.055 - i * 0.005, delay: d, rev: 0.4 }); }
    this.noise(1.3, 4200, 7000, { vol: 0.13, type: 'highpass', delay: 0.22, attack: 0.12, rev: 0.4 }); this.noise(1.0, 2400, 3200, { vol: 0.08, q: 2.5, delay: 0.22, attack: 0.1 }); this.tone(300, 84, 0.55, { vol: 0.07, type: 'triangle', delay: 0.25, vib: 9, vibAmt: 28 });
  }
  slagThud() { this.tone(190, 78, 0.09, { vol: 0.3, type: 'triangle' }); this.noise(0.06, 620, 200, { vol: 0.26, type: 'lowpass' }); this.noise(0.03, 1500, 700, { vol: 0.13, q: 2 }); this.tone(330, 250, 0.04, { vol: 0.06, type: 'square', lp: 900 }); this.noise(0.1, 2600, 900, { vol: 0.035, q: 1.5, delay: 0.05 }); }
  castPour() { // the mould filling: glug after glug, each higher as the space closes up, the stream climbing with them and the sand sizzling
    for (let i = 0; i < 7; i++) { const f = 180 * Math.pow(1.2, i), d = 0.04 + i * 0.165 + Math.random() * 0.025; this.tone(f, f * 1.7, 0.1, { vol: 0.15, delay: d, attack: 0.012 }); this.tone(f * 2, f * 3.4, 0.07, { vol: 0.035, delay: d }); }
    this.tone(165, 330, 0.7, { vol: 0.1, type: 'triangle', attack: 0.08, vib: 7, vibAmt: 16 }); this.tone(330, 660, 0.7, { vol: 0.09, type: 'triangle', delay: 0.5, attack: 0.25, vib: 8, vibAmt: 26 }); this.tone(76, 104, 0.9, { vol: 0.13, attack: 0.2 });
    this.noise(0.7, 600, 1200, { vol: 0.16, q: 3, attack: 0.06 }); this.noise(0.7, 1200, 2100, { vol: 0.14, q: 3, delay: 0.5, attack: 0.25 }); this.noise(1.3, 5000, 7600, { vol: 0.06, type: 'highpass', attack: 0.3, rev: 0.4 });
    this.tone(700, 1050, 0.06, { vol: 0.1, delay: 1.2 }); // full
  }
  castDone() { // the mould opens: the clamps knock back, a puff of steam, and the new casting rings out, up through B minor
    this.noise(0.05, 3200, 1200, { vol: 0.24, q: 2 }); this.tone(230, 170, 0.12, { vol: 0.18, type: 'square', lp: 1500 }); this.tone(96, 56, 0.18, { vol: 0.24 }); this.noise(0.1, 300, 110, { vol: 0.16, type: 'lowpass' }); this.noise(0.35, 2600, 6000, { vol: 0.07, type: 'highpass', delay: 0.04, attack: 0.03, rev: 0.4 });
    [78, 83, 86, 90, 95].forEach((m, i) => { const f = mtof(m), d = 0.2 + i * 0.085; this.bell(f, 0.9, 0.14, d); this.tone(f * 1.004, f * 1.004, 0.7, { vol: 0.024, delay: d + 0.01, rev: 0.8 }); });
    this._ring(mtof(59), [[1, 1, 1.3, 0.006, 1.1], [2, 0.5, 1.0], [3.01, 0.25, 0.7], [4.2, 0.12, 0.4]], { vol: 0.07, rev: 0.6, delay: 0.2 }); this.noise(0.8, 6500, 9000, { vol: 0.04, type: 'highpass', delay: 0.54, attack: 0.03, rev: 0.7 });
  }
  gobHop() { this.tone(230, 104, 0.07, { vol: 0.14 }); this.noise(0.05, 900, 280, { vol: 0.1, type: 'lowpass' }); this.noise(0.04, 1900, 900, { vol: 0.06, q: 4, delay: 0.02 }); this.tone(400, 780, 0.045, { vol: 0.06, delay: 0.035 }); }
  gobSplat() {
    this.noise(0.12, 1300, 260, { vol: 0.26, type: 'lowpass' }); this.noise(0.14, 2300, 600, { vol: 0.2, q: 1.2 }); this.tone(300, 78, 0.12, { vol: 0.22 }); this.tone(520, 1350, 0.05, { vol: 0.08, delay: 0.04 }); this.tone(380, 920, 0.05, { vol: 0.06, delay: 0.1 });
    this.noise(0.7, 5000, 7600, { vol: 0.13, type: 'highpass', delay: 0.06, attack: 0.03, rev: 0.3 }); this.noise(0.5, 3000, 2200, { vol: 0.07, q: 3, delay: 0.06, attack: 0.03 });
  }
  lava() { // into the melt: a thick, slow plop, fat bubbles, and a long sizzle
    this.tone(165, 42, 0.36, { vol: 0.38 }); this.noise(0.26, 520, 120, { vol: 0.32, type: 'lowpass' }); this.noise(0.2, 950, 300, { vol: 0.14, q: 1.5 }); this.tone(88, 250, 0.17, { vol: 0.2, delay: 0.11, attack: 0.03 });
    for (let i = 0; i < 3; i++) this.tone(105 + i * 28, 190 + i * 55, 0.11, { vol: 0.13 - i * 0.02, delay: 0.34 + i * 0.23 + Math.random() * 0.05, attack: 0.02 });
    this.noise(2.0, 4400, 7000, { vol: 0.18, type: 'highpass', delay: 0.08, attack: 0.08, rev: 0.4 }); this.noise(1.5, 2500, 1500, { vol: 0.11, q: 1, delay: 0.08, attack: 0.1 });
  }
  fanfare3() { // White Heat: fanfare()'s size and length, a call that climbs B minor to its tonic, the flame rushing up to the last chord and a hammer blow under it
    const br = (m, d, dur, v) => { const f = mtof(m); this.tone(f, f, dur, { vol: v, type: 'sawtooth', delay: d, attack: 0.025, rev: 0.5, lp: 2600 }); this.tone(f * 1.006, f * 1.006, dur, { vol: v * 0.7, type: 'sawtooth', delay: d, attack: 0.03, lp: 2100 }); this.tone(f * 2, f * 2, dur * 0.7, { vol: v * 0.28, type: 'triangle', delay: d, rev: 0.5 }); };
    br(66, 0, 0.1, 0.1); br(71, 0.12, 0.1, 0.1); br(74, 0.24, 0.1, 0.1); br(78, 0.36, 0.38, 0.12); br(79, 0.8, 0.1, 0.09); br(81, 0.92, 0.1, 0.1); br(83, 1.04, 1.5, 0.13);
    for (const m of [47, 54, 59, 62, 66]) br(m, 1.04, 1.5, 0.04);
    for (const d of [0, 1.04]) { this.tone(88, 55, 0.45, { vol: 0.4, delay: d }); this.noise(0.2, 180, 80, { vol: 0.3, type: 'lowpass', delay: d }); }
    this.noise(1.4, 6500, 9000, { vol: 0.07, type: 'highpass', delay: 1.04, attack: 0.02, rev: 0.7 });
    [90, 95, 98, 102].forEach((m, i) => this.bell(mtof(m), 0.8, 0.06, 1.1 + i * 0.09));
    this.noise(0.26, 420, 4200, { vol: 0.1, q: 1.2, delay: 0.78, attack: 0.22 }); this.noise(0.04, 3200, 1300, { vol: 0.1, q: 2, delay: 1.04 }); this.tone(1480, 1470, 0.2, { vol: 0.04, delay: 1.04 }); this.tone(2176, 2160, 0.14, { vol: 0.025, delay: 1.04 });
  }

  // ---------- the hub, the Quicksilver Hall. Pitched parts sit on F major (mostly its pentatonic, F G A C D), the key of the hub score. (The hum of an open mirror is loop 'portal')
  unseal() { // an iron seal lets go of its mirror: the crack and two splinters after it, the iron hissing as it melts and sags away, a shimmer climbing off the metal underneath, and an open F chord as the mirror clears
    this.noise(0.05, 3200, 1200, { vol: 0.3, q: 2 }); this.tone(124, 46, 0.3, { vol: 0.34 }); this.noise(0.14, 520, 140, { vol: 0.28, type: 'lowpass' }); this.tone(236, 172, 0.12, { vol: 0.16, type: 'square', lp: 1400 });
    this._ring(mtof(48), [[1, 1, 0.5, 0.004, 1.1], [2.32, 0.5, 0.35], [3.9, 0.3, 0.2], [5.4, 0.16, 0.12]], { vol: 0.07, rev: 0.5 });
    for (const [d, f, v] of [[0.11, 4200, 0.16], [0.2, 5200, 0.11]]) { this.noise(0.025, f, f * 0.5, { vol: v, q: 2, delay: d }); this.tone(f * 0.4, f * 0.36, 0.03, { vol: v * 0.3, delay: d, attack: 0.002 }); }
    this.noise(0.8, 5000, 8000, { vol: 0.12, type: 'highpass', delay: 0.08, attack: 0.1, rev: 0.4 }); this.noise(0.7, 2200, 3800, { vol: 0.07, q: 2.5, delay: 0.08, attack: 0.1 }); this.tone(300, 84, 0.6, { vol: 0.07, type: 'triangle', delay: 0.1, vib: 9, vibAmt: 26 });
    [72, 74, 77, 79, 81, 84, 86, 89].forEach((m, i) => { const f = mtof(m), d = 0.3 + i * 0.08; this.bell(f, 0.4, 0.045 + i * 0.007, d); this.tone(f * 1.004, f * 1.004, 0.3, { vol: 0.014, delay: d + 0.01, rev: 0.8 }); });
    this.noise(0.65, 900, 7000, { vol: 0.07, q: 1.4, delay: 0.3, attack: 0.5, rev: 0.6 }); this.tone(349, 1397, 0.62, { vol: 0.045, type: 'triangle', delay: 0.3, attack: 0.45 });
    [77, 84, 89, 93, 96].forEach((m, i) => this.bell(mtof(m), 0.9, 0.1, 0.96 + i * 0.015)); [53, 60, 65, 72].forEach((m) => this.tone(mtof(m), mtof(m), 0.9, { vol: 0.07, type: 'triangle', delay: 0.96, attack: 0.03, rev: 0.7 }));
    this.tone(mtof(41), mtof(41), 0.8, { vol: 0.14, delay: 0.96 }); this.noise(0.9, 6500, 9000, { vol: 0.045, type: 'highpass', delay: 0.96, attack: 0.03, rev: 0.7 });
  }
  portalIn() { // the hero dives into a mirror: the metal swallows him (a falling, wobbling gulp, and the surface closing with a small bloop), then light scatters off the ripples
    this.tone(560, 96, 0.28, { vol: 0.22, vib: 17, vibAmt: 40 }); this.tone(165, 52, 0.3, { vol: 0.24 }); this.noise(0.3, 2800, 320, { vol: 0.15, q: 3, attack: 0.02 }); this.noise(0.16, 700, 180, { vol: 0.14, type: 'lowpass' });
    this.tone(190, 470, 0.07, { vol: 0.13, delay: 0.25, attack: 0.012 }); this.tone(380, 940, 0.05, { vol: 0.04, delay: 0.25 });
    [96, 89, 93, 101, 98].forEach((m, i) => this.bell(mtof(m), 0.36, 0.075 - i * 0.006, 0.42 + i * 0.065)); this.noise(0.45, 6000, 9000, { vol: 0.04, type: 'highpass', delay: 0.42, attack: 0.03, rev: 0.6 });
  }
  arrive() { // the hero wells up out of the pool and sets: a liquid swell rising, then one soft bell as he takes shape
    this.tone(104, 520, 0.42, { vol: 0.2, type: 'triangle', attack: 0.16, vib: 13, vibAmt: 22 }); this.tone(208, 1040, 0.36, { vol: 0.06, attack: 0.18 }); this.tone(62, 104, 0.34, { vol: 0.16, attack: 0.08 });
    this.noise(0.4, 320, 3000, { vol: 0.1, q: 2.5, attack: 0.2 }); this.tone(420, 880, 0.05, { vol: 0.06, delay: 0.3 });
    this.bell(mtof(81), 0.45, 0.1, 0.38); this.tone(mtof(93), mtof(93), 0.3, { vol: 0.025, delay: 0.4, rev: 0.6 });
  }
  stamp() { // a steel die comes down on an ingot: the bite, the weight of the press behind it, and the ingot's short ring
    this.noise(0.04, 3400, 1300, { vol: 0.26, q: 2 }); this.tone(104, 36, 0.3, { vol: 0.34 }); this.noise(0.16, 260, 70, { vol: 0.28, type: 'lowpass' }); this.tone(240, 172, 0.1, { vol: 0.18, type: 'square', lp: 1500 });
    this._ring(mtof(57), [[1, 1, 0.6, 0.004, 1.3], [2.32, 0.6, 0.42], [3.9, 0.4, 0.28], [5.4, 0.25, 0.16], [8.2, 0.12, 0.08]], { vol: 0.15, rev: 0.4 }); this.bell(880, 0.36, 0.08, 0.008);
  }
  sealed() { // bumping a sealed mirror: cold iron, dull and dead, hardly a ring in it
    this.tone(150, 68, 0.15, { vol: 0.24, type: 'triangle' }); this.noise(0.07, 520, 170, { vol: 0.2, type: 'lowpass' }); this.noise(0.02, 1500, 800, { vol: 0.09, q: 1.5 });
    this.tone(147, 139, 0.32, { vol: 0.12, type: 'square', lp: 600 }); this.tone(220, 208, 0.16, { vol: 0.045, type: 'square', lp: 800 });
  }
  slotPick() { this.tone(1568, 1530, 0.13, { vol: 0.075, attack: 0.002 }); this.tone(4327, 4200, 0.025, { vol: 0.025, attack: 0.002 }); this.noise(0.012, 3000, 1800, { vol: 0.04, q: 3 }); this.tone(392, 370, 0.05, { vol: 0.05, type: 'triangle', attack: 0.002 }); } // picking a profile: a small steel tick

  // ---------- continuous loops (gain driven from the game each frame)
  _mkLoops() {
    const c = this.ctx;
    const mk = (type, freq, q) => {
      const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = c.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(this.sfx); s.start(0, Math.random());
      return { f, g };
    };
    this.loops.roll = mk('bandpass', 300, 1.2); this.loops.float = mk('bandpass', 900, 0.8); this.loops.wind = mk('bandpass', 520, 0.7);
    this.loops.water = mk('lowpass', 1500, 0.4); this.loops.pour = mk('bandpass', 1500, 6);
    const o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = 98; o2.type = 'square'; o2.frequency.value = 196.8;
    f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g); g.connect(this.sfx); o.start(); o2.start(); this.loops.hum = { f, g };
    const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 11; lg.gain.value = 700; l.connect(lg); lg.connect(this.loops.pour.f.frequency); l.start();
    // magnet: buzzy A1 + A2 through a low-pass (freq = its cutoff, as with 'hum'), a slow wobble and a little crackle
    const m1 = c.createOscillator(), m2 = c.createOscillator(), mi = c.createGain(), mf = c.createBiquadFilter(), mw = c.createGain(), mg = c.createGain();
    m1.type = 'sawtooth'; m1.frequency.value = 55; m2.type = 'square'; m2.frequency.value = 110.4; mi.gain.value = 0.3; mf.type = 'lowpass'; mf.frequency.value = 500; mf.Q.value = 1.6; mg.gain.value = 0;
    m1.connect(mi); m2.connect(mi); mi.connect(mf); mf.connect(mw); mw.connect(mg); mg.connect(this.sfx); m1.start(); m2.start(); this.loops.mag = { f: mf, g: mg };
    for (const [hz, amt, to] of [[0.83, 0.2, mw.gain], [0.31, 70, mf.frequency]]) { const w = c.createOscillator(), wg = c.createGain(); w.frequency.value = hz; wg.gain.value = amt; w.connect(wg); wg.connect(to); w.start(); }
    const cb = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), cd = cb.getChannelData(0);
    for (let k = 0; k < 26; k++) { const i = Math.floor(Math.random() * (cd.length - 200)), n = 20 + Math.floor(Math.random() * 120), a = 0.3 + Math.random() * 0.7; for (let j = 0; j < n; j++) cd[i + j] += a * (Math.random() * 2 - 1) * (1 - j / n); }
    const cs = c.createBufferSource(), cf = c.createBiquadFilter(), cg = c.createGain(); cs.buffer = cb; cs.loop = true; cf.type = 'highpass'; cf.frequency.value = 1800; cg.gain.value = 0.3; cs.connect(cf); cf.connect(cg); cg.connect(mg); cs.start();
    // furnace: the fire far below. Three copies of the noise at different speeds, each swelling and sinking on its own slow wave (that is the breathing, and with the copies trading places
    // the two-second loop never shows), through a low-pass (freq = its cutoff) that drifts a little; a 45 Hz high-pass drops the rumble nobody hears but the compressor would.
    // The copies' gains set the level: a loop gain of 0.2 is a bed under the music
    const fz = c.createBiquadFilter(), fh = c.createBiquadFilter(), fg = c.createGain(), fl = c.createOscillator(), fa = c.createGain(); fz.type = 'lowpass'; fz.frequency.value = 260; fz.Q.value = 1; fh.type = 'highpass'; fh.frequency.value = 45; fh.Q.value = 0.7; fg.gain.value = 0;
    fz.connect(fh); fh.connect(fg); fg.connect(this.sfx); fl.frequency.value = 0.17; fa.gain.value = 30; fl.connect(fa); fa.connect(fz.frequency); fl.start(); this.loops.furnace = { f: fz, g: fg };
    for (const [rate, hz] of [[0.9, 0.13], [0.71, 0.089], [0.53, 0.061]]) { const s = c.createBufferSource(), sg = c.createGain(), w = c.createOscillator(), wg = c.createGain(); s.buffer = this.noiseBuf; s.loop = true; s.playbackRate.value = rate; sg.gain.value = 0.125; w.frequency.value = hz; wg.gain.value = 0.055; w.connect(wg); wg.connect(sg.gain); s.connect(sg); sg.connect(fz); s.start(0, Math.random()); w.start(); }
    // heat: the hero at white heat, a blowtorch. Noise through a tight band-pass (freq = its centre) that flutters, a little body under it and the magnet's crackle, faster, on top
    const hs = c.createBufferSource(), hf = c.createBiquadFilter(), hb = c.createBiquadFilter(), hv = c.createGain(), hw = c.createGain(), hg = c.createGain(); hs.buffer = this.noiseBuf; hs.loop = true;
    hf.type = 'bandpass'; hf.frequency.value = 1600; hf.Q.value = 1.6; hb.type = 'bandpass'; hb.frequency.value = 420; hb.Q.value = 0.8; hv.gain.value = 0.3; hg.gain.value = 0;
    hs.connect(hf); hf.connect(hw); hs.connect(hb); hb.connect(hv); hv.connect(hw); hw.connect(hg); hg.connect(this.sfx); hs.start(0, Math.random()); this.loops.heat = { f: hf, g: hg };
    for (const [hz, amt, to] of [[27, 0.22, hw.gain], [43, 0.13, hw.gain], [13, 170, hf.frequency]]) { const w = c.createOscillator(), wg = c.createGain(); w.frequency.value = hz; wg.gain.value = amt; w.connect(wg); wg.connect(to); w.start(); }
    const hc = c.createBufferSource(), hk = c.createBiquadFilter(), hq = c.createGain(); hc.buffer = cb; hc.loop = true; hc.playbackRate.value = 1.7; hk.type = 'highpass'; hk.frequency.value = 2600; hq.gain.value = 0.4; hc.connect(hk); hk.connect(hq); hq.connect(hg); hc.start();
    // portal: an open mirror of liquid metal. A soft fifth (C4 G4) and a far quieter G6, each a pair of oscillators a hair apart so the hum beats slowly instead of standing still, and a breath of high noise for the sheen,
    // all through a low-pass (freq = its cutoff, as with 'hum' and 'mag': lower is duller and further off) that drifts a little. C and G sit inside every chord of the hub score
    const pf = c.createBiquadFilter(), pg = c.createGain(), pl = c.createOscillator(), pa = c.createGain(); pf.type = 'lowpass'; pf.frequency.value = 2400; pf.Q.value = 0.7; pg.gain.value = 0;
    pf.connect(pg); pg.connect(this.sfx); pl.frequency.value = 0.19; pa.gain.value = 200; pl.connect(pa); pa.connect(pf.frequency); pl.start(); this.loops.portal = { f: pf, g: pg };
    for (const [hz, ty, a] of [[261.63, 'triangle', 0.3], [262.4, 'sine', 0.22], [392, 'triangle', 0.17], [393.1, 'sine', 0.13], [1568, 'sine', 0.035], [1571.3, 'sine', 0.035]]) { const o = c.createOscillator(), og = c.createGain(); o.type = ty; o.frequency.value = hz; og.gain.value = a; o.connect(og); og.connect(pf); o.start(); }
    const ps = c.createBufferSource(), pb = c.createBiquadFilter(), pn = c.createGain(); ps.buffer = this.noiseBuf; ps.loop = true; pb.type = 'bandpass'; pb.frequency.value = 3600; pb.Q.value = 4; pn.gain.value = 0.03; ps.connect(pb); pb.connect(pn); pn.connect(pf); ps.start(0, Math.random());
    this._inst(); // have the instrument bus settled before its first bell
  }
  loop(name, gain, freq) {
    const L = this.loops[name]; if (!L || !this.running) return; const t = this.ctx.currentTime;
    L.g.gain.setTargetAtTime(gain, t, 0.06); if (freq) L.f.frequency.setTargetAtTime(freq, t, 0.06);
  }

  // ---------- generative score: 84 bpm, four chords, two bars each
  _startMusic() {
    const c = this.ctx, spb = 60 / 84, s16 = spb / 4;
    const chords = [[50, 57, 60, 64, 65], [46, 53, 57, 62, 65], [41, 53, 57, 60, 64], [48, 55, 57, 62, 64]];
    const arp = [0, 2, 3, 1, 4, 2, 3, 1];
    let next = c.currentTime + 0.3, stepN = 0;
    const pad = (ch, t) => {
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(380, t); f.frequency.linearRampToValueAtTime(1100, t + spb * 4); f.frequency.linearRampToValueAtTime(420, t + spb * 8.4); f.Q.value = 0.7;
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.055, t + 1.2); g.gain.setValueAtTime(0.055, t + spb * 7); g.gain.linearRampToValueAtTime(0.0001, t + spb * 9.2);
      const x = c.createGain(); f.connect(g); g.connect(x); x.connect(this.music); const r = c.createGain(); r.gain.value = 0.7; x.connect(r); r.connect(this.musRev); // x (unity): lets a track change fade this pad out
      for (const m of ch.slice(1)) for (const det of [-7, 6]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m + 12); o.detune.value = det; o.connect(f); o.start(t); o.stop(t + spb * 9.4); }
      this._pads.push(x); if (this._pads.length > 3) this._pads.shift();
    };
    // track 2 echoes on its own dotted-eighth delay, so the two tempos never share a delay line
    const d2 = c.createDelay(1.5), fb2 = c.createGain(), dl2 = c.createBiquadFilter(); d2.delayTime.value = 0.46875; fb2.gain.value = 0.3; dl2.type = 'lowpass'; dl2.frequency.value = 2600;
    this.delay2 = c.createGain(); this.delay2.gain.value = 0.5; this.delay2.connect(d2); d2.connect(dl2); dl2.connect(fb2); fb2.connect(d2); dl2.connect(this.music); dl2.connect(this.musRev);
    // and track 3 on a third: a dotted eighth at 108 bpm
    const d3 = c.createDelay(1.5), fb3 = c.createGain(), dl3 = c.createBiquadFilter(); d3.delayTime.value = L3.s16 * 3; fb3.gain.value = 0.3; dl3.type = 'lowpass'; dl3.frequency.value = 2600;
    this.delay3 = c.createGain(); this.delay3.gain.value = 0.5; this.delay3.connect(d3); d3.connect(dl3); dl3.connect(fb3); fb3.connect(d3); dl3.connect(this.music); dl3.connect(this.musRev);
    // and the hub's track 4 on a fourth: a dotted eighth at 72 bpm, a little darker and longer-lived (a big round hall)
    const d4 = c.createDelay(1.5), fb4 = c.createGain(), dl4 = c.createBiquadFilter(); d4.delayTime.value = L4.s16 * 3; fb4.gain.value = 0.34; dl4.type = 'lowpass'; dl4.frequency.value = 2200;
    this.delay4 = c.createGain(); this.delay4.gain.value = 0.5; this.delay4.connect(d4); d4.connect(dl4); dl4.connect(fb4); fb4.connect(d4); dl4.connect(this.music); dl4.connect(this.musRev);
    this.track = this.trackWant;
    const tick = () => {
      if (!this.running) return;
      if (next < c.currentTime - 0.05) next = c.currentTime + 0.05; // tab was hidden: don't replay the backlog
      while (next < c.currentTime + 0.25) {
        if (this.track !== this.trackWant && stepN % 4 === 0) { // setTrack(): change over on the beat, from the top, and let the old pad go
          this.track = this.trackWant; stepN = 0;
          for (const x of this._pads) x.gain.setTargetAtTime(0.0001, next, 0.1); this._pads.length = 0;
        }
        if (this.track === 2) { this._step2(stepN, next); next += 0.15625; stepN++; continue; }
        if (this.track === 3) { this._step3(stepN, next); next += L3.s16; stepN++; continue; }
        if (this.track === 4) { this._step4(stepN, next); next += L4.s16; stepN++; continue; }
        const bar16 = stepN % 32, chord = chords[Math.floor(stepN / 32) % 4], t = next;
        if (bar16 === 0) pad(chord, t);
        if (bar16 % 16 === 0 || bar16 % 16 === 10) this.toneAt(mtof(chord[0] - 12), 0.5, 0.2, t, 'sine', 0);
        if (bar16 % 16 === 6) this.toneAt(mtof(chord[0]), 0.3, 0.1, t, 'triangle', 0);
        if (bar16 % 2 === 0) { const idx = arp[(bar16 / 2) % 8], m = chord[idx] + 24 + (bar16 === 28 ? 12 : 0); if ((stepN >> 5) % 2 === 1 || bar16 % 4 === 0) this.pluck(mtof(m), t, 0.07); }
        if (bar16 % 8 === 0) this.kick(t, bar16 % 16 === 0 ? 0.26 : 0.16);
        if (bar16 % 16 === 8) this.clap(t);
        if (bar16 % 2 === 1 || bar16 % 4 === 2) this.hat(t, bar16 % 4 === 2 ? 0.035 : 0.016);
        if (bar16 % 8 === 4 && Math.random() < 0.4) { const pent = [74, 77, 79, 81, 84, 86, 89]; this.bellAt(mtof(pent[Math.floor(Math.random() * pent.length)]), t, 0.05); }
        next += s16; stepN++;
      }
    };
    this.musicTick = tick;
  }
  toneAt(f, dur, vol, t, type, rev) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; this._env(g, t, 0.01, dur, vol); o.connect(g); g.connect(this.music);
    if (rev) { const r = c.createGain(); r.gain.value = rev; g.connect(r); r.connect(this.musRev); } o.start(t); o.stop(t + dur * 1.6 + 0.1);
  }
  pluck(f, t, vol) {
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter(); o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f * 2.001;
    fl.type = 'lowpass'; fl.frequency.setValueAtTime(5200, t); fl.frequency.exponentialRampToValueAtTime(700, t + 0.3); this._env(g, t, 0.004, 0.34, vol);
    o.connect(fl); o2.connect(fl); fl.connect(g); g.connect(this.music); g.connect(this.delay); o.start(t); o2.start(t); o.stop(t + 0.6); o2.stop(t + 0.6);
  }
  bellAt(f, t, vol) { this.toneAt(f, 1.2, vol, t, 'sine', 0.9); this.toneAt(f * 2.76, 0.6, vol * 0.3, t, 'sine', 0.9); }
  kick(t, vol) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14); this._env(g, t, 0.003, 0.22, vol); o.connect(g); g.connect(this.music); o.start(t); o.stop(t + 0.3); }
  hat(t, vol) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noiseBuf; f.type = 'highpass'; f.frequency.value = 7500; g.gain.value = 0; this._env(g, t, 0.002, 0.05, vol); s.connect(f); f.connect(g); g.connect(this.music); s.start(t, Math.random()); s.stop(t + 0.08); }
  clap(t) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noiseBuf; f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 1.4; g.gain.value = 0; this._env(g, t, 0.003, 0.16, 0.06); s.connect(f); f.connect(g); g.connect(this.music); const r = c.createGain(); r.gain.value = 0.8; g.connect(r); r.connect(this.musRev); s.start(t, Math.random()); s.stop(t + 0.22); }

  // ---------- track 2, "Chime-Spires": 96 bpm, 16 bars (A: D D Bm Bm G G A A, B: Bm G D/F# A Bm G A A), the A melody alternates with a sparser answer
  setTrack(n) { this.trackWant = n === 2 || n === 3 || n === 4 ? n : 1; } // 1 = Sector 1 score, 2 = Chime-Spires, 3 = the Crucible, 4 = the Quicksilver Hall (the hub); safe before unlock, changes over on the next beat
  _step2(n, t) {
    const s = n % 16, bar = (n >> 4) % 16, rep = (n >> 8) & 1, B = bar >= 8, ch = L2.ch[bar];
    const bass = (m, d, v) => { this.toneAt(mtof(m), d, v, t, 'sine', 0); this.toneAt(mtof(m + 12), d * 0.6, v * 0.3, t, 'triangle', 0); };
    if (s === 0 && ch !== L2.ch[(bar + 15) % 16]) this._pad2(ch.p, t, (L2.ch[(bar + 1) % 16] === ch ? 8 : 4) * 0.625);
    if (s === 0) bass(ch.b, 0.8, 0.2); else if (B ? s === 6 || s === 8 : s === 10) bass(ch.b + (s === 6 ? 12 : 0), s === 6 ? 0.2 : 0.4, 0.13); else if (s === (B ? 14 : 12)) bass(ch.b + 7, 0.3, 0.11);
    const k = (B ? L2.kB : L2.kA)[s]; if (k >= 0) this._kal(mtof(ch.k[k]), t, s % 4 === 0 ? 0.12 : 0.09);
    if (rep && (s === 5 || s === 13)) this._kal(mtof(ch.k[s === 5 ? 4 : 3] + 12), t, 0.04);
    const m = (B ? L2.mB : rep ? L2.mA2 : L2.mA)[(bar % 8) * 16 + s]; if (m) this._glock(mtof(m), t, 0.085);
    if (s === 0) this.kick(t, 0.2); else if (s === 8 && bar > 3 && bar !== 15) this.kick(t, 0.13);
    if (bar > 3 || s % 2 === 0) this._shk(t, s % 4 === 2 ? 0.04 : s % 2 ? 0.014 : 0.024);
    if (bar > 3 && (s === 4 || s === 12 || (B && s === 7) || (bar % 2 && s === 15) || (bar === 15 && s > 12))) this._wood(t, s % 4 ? 0.05 : 0.07, s === 7 || s === 15 ? 740 : 988);
    if (s % 4 === 2 && Math.random() < 0.14) this.bellAt(mtof([90, 93, 95, 98, 100][Math.floor(Math.random() * 5)]), t, 0.022);
  }
  _pad2(notes, t, len) {
    const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain(), x = c.createGain(), r = c.createGain();
    f.type = 'lowpass'; f.Q.value = 0.6; f.frequency.setValueAtTime(450, t); f.frequency.linearRampToValueAtTime(1250, t + len * 0.5); f.frequency.linearRampToValueAtTime(500, t + len + 0.7);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.038, t + 0.6); g.gain.setValueAtTime(0.038, t + len - 0.2); g.gain.linearRampToValueAtTime(0.0001, t + len + 0.75);
    r.gain.value = 0.7; f.connect(g); g.connect(x); x.connect(this.music); x.connect(r); r.connect(this.musRev);
    for (const m of notes) for (const det of [-6, 7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det; o.connect(f); o.start(t); o.stop(t + len + 0.85); }
    this._pads.push(x); if (this._pads.length > 3) this._pads.shift();
  }
  _kal(f, t, vol) { // kalimba tine: round fundamental, a touch of octave, the clamped-bar overtone as the pluck
    const c = this.ctx, g = c.createGain(); g.connect(this.music); g.connect(this.delay2);
    for (const [r, d, v] of [[1, 0.5, 1], [2, 0.25, 0.28], [6.27, 0.07, 0.3]]) { const o = c.createOscillator(), e = c.createGain(); o.frequency.value = f * r; this._env(e, t, 0.003, d, vol * v); o.connect(e); e.connect(g); o.start(t); o.stop(t + d * 1.6 + 0.1); }
  }
  _glock(f, t, vol) { // glockenspiel bar (1 : 2.76 : 5.4) with plenty of room and a faint echo
    const c = this.ctx, g = c.createGain(), r = c.createGain(), d = c.createGain(); r.gain.value = 0.9; d.gain.value = 0.4; g.connect(this.music); g.connect(r); r.connect(this.musRev); g.connect(d); d.connect(this.delay2);
    for (const [k, dur, v] of [[1, 1.2, 1], [2.76, 0.6, 0.36], [5.4, 0.09, 0.16]]) { const o = c.createOscillator(), e = c.createGain(); o.frequency.value = f * k; this._env(e, t, 0.004, dur, vol * v); o.connect(e); e.connect(g); o.start(t); o.stop(t + dur * 1.6 + 0.1); }
  }
  _shk(t, vol) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); g.gain.value = 0; s.buffer = this.noiseBuf; f.type = 'bandpass'; f.frequency.value = 6800; f.Q.value = 1.1; this._env(g, t, 0.014, 0.055, vol); s.connect(f); f.connect(g); g.connect(this.music); s.start(t, Math.random()); s.stop(t + 0.13); }
  _wood(t, vol, f) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f * 1.06, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.03); this._env(g, t, 0.002, 0.06, vol); o.connect(g); g.connect(this.music); const r = c.createGain(); r.gain.value = 0.4; g.connect(r); r.connect(this.musRev); o.start(t); o.stop(t + 0.14); }

  // ---------- track 3, "The Crucible": 108 bpm, B minor, 16 bars (A: Bm Bm G A Bm D Em F#m, B: G A Bm Bm G A D A). The A call alternates with a sparser answer, the second pair of passes doubles the B anthem an octave down, and every fourth pass opens on the anvils alone
  _step3(n, t) {
    const s = n % 16, bar = (n >> 4) % 16, pass = (n >> 8) & 3, rep = pass & 1, B = bar >= 8, ch = L3.ch[bar], q = L3.s16, thin = bar < 4, brk = thin && pass === 3;
    if (s === 0 && ch !== L3.ch[(bar + 15) % 16]) this._pad2(ch.p, t, (L3.ch[(bar + 1) % 16] === ch ? 32 : 16) * q);
    const b = (B ? L3.bB : L3.bA)[s]; if (s === 0) this.toneAt(mtof(ch.b), 0.5, 0.13, t, 'sine', 0);
    if (b >= 0 && !brk) this._bass3(mtof(ch.b + b), t, B ? 0.32 : 0.22, s % 4 ? 0.12 : 0.16);
    if (s === 0) { this._thud(t, 0.22); this._chuff(t, 0.06, 170, 0.09); } else if (!brk && (s === 8 || (B && s === 6) || (bar % 2 && s === (B ? 14 : 10)))) this.kick(t, s === 8 ? 0.15 : 0.1);
    if (s === 4 || s === 12) this._anvil(t, 0.06, 1480, true); // the backbeat is the smith's full blow; the light taps between are the hammer bouncing on the anvil's face
    else if ((bar & 7) === 7 && s > 12) this._anvil(t, 0.018 + (s - 12) * 0.008, s % 2 ? 1480 : 1976);
    else if ((!thin || brk) && (s === 7 || (bar % 2 && s > 13) || (B && s === 10))) this._anvil(t, 0.028, 1976);
    if (!thin && s % 4 === 2) this._chuff(t, 0.03, 3200, 0.06);
    if (B && s % 2) this.hat(t, 0.012);
    const m = (B ? L3.mB : rep ? L3.mA2 : L3.mA)[(bar & 7) * 16 + s];
    if (m) { this._horn(mtof(m[0]), t, m[1] * q, 0.1); if (B && pass > 1) this._horn(mtof(m[0] - 12), t, m[1] * q, 0.055); }
    if (rep && s % 4 === 2) this._tine(mtof(ch.k[((s >> 2) + bar) & 3]), t, 0.075);
    if (s % 8 === 6 && Math.random() < 0.2) this.bellAt(mtof([83, 86, 90, 93, 95][Math.floor(Math.random() * 5)]), t, 0.02);
  }
  _bass3(f, t, dur, vol) { // the engine: a saw closing under a low-pass
    const c = this.ctx, o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; fl.type = 'lowpass'; fl.Q.value = 1.5; fl.frequency.setValueAtTime(1100, t); fl.frequency.exponentialRampToValueAtTime(300, t + dur * 0.8);
    this._env(g, t, 0.005, dur, vol); o.connect(fl); fl.connect(g); g.connect(this.music); o.start(t); o.stop(t + dur * 1.6 + 0.1);
  }
  _horn(f, t, len, vol) { // the lead, a forge horn: a saw and a quieter, slightly sharp second one (a slow shimmer, never a tremolo) under a closing low-pass, held for `len`, with the glockenspiel's struck partial as the hammer on the front of the note
    const c = this.ctx, fl = c.createBiquadFilter(), g = c.createGain(), e = c.createGain(), r = c.createGain(), d = c.createGain(), k = c.createOscillator(); r.gain.value = 0.6; d.gain.value = 0.4; r.connect(this.musRev); d.connect(this.delay3);
    fl.type = 'lowpass'; fl.Q.value = 0.8; fl.frequency.setValueAtTime(Math.min(6000, f * 5), t); fl.frequency.exponentialRampToValueAtTime(Math.min(3000, f * 2.4), t + 0.2);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(vol * 0.6, t + len); g.gain.setTargetAtTime(0.0001, t + len, 0.08);
    for (const [det, v] of [[-2, 1], [5, 0.5]]) { const o = c.createOscillator(), a = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; a.gain.value = v; o.connect(a); a.connect(fl); o.start(t); o.stop(t + len + 0.6); }
    k.frequency.value = f * 2.76; this._env(e, t, 0.003, 0.14, vol * 0.5); k.connect(e); k.start(t); k.stop(t + 0.33); fl.connect(g);
    for (const x of [g, e]) { x.connect(this.music); x.connect(r); x.connect(d); }
  }
  _tine(f, t, vol) { // sparks off the anvil: a small bright bar, echoed
    const c = this.ctx, g = c.createGain(); g.connect(this.music); g.connect(this.delay3);
    for (const [k, dur, v] of [[1, 0.3, 1], [2.76, 0.09, 0.3]]) { const o = c.createOscillator(), e = c.createGain(); o.frequency.value = f * k; this._env(e, t, 0.003, dur, vol * v); o.connect(e); e.connect(g); o.start(t); o.stop(t + dur * 1.6 + 0.1); }
  }
  _anvil(t, vol, f, heavy) { // hammer on anvil: the tink (close inharmonic partials and a click) and, on a full blow, the dull body of the block under it
    const c = this.ctx, g = c.createGain(), r = c.createGain(), s = c.createBufferSource(), fl = c.createBiquadFilter(), n = c.createGain(); r.gain.value = 0.5; g.connect(this.music); g.connect(r); r.connect(this.musRev);
    for (const [k, dur, v] of heavy ? [[1, 0.28, 1], [1.47, 0.18, 0.6], [2.09, 0.07, 0.35], [0.142, 0.09, 1.6]] : [[1, 0.12, 1], [1.47, 0.07, 0.5]]) { const o = c.createOscillator(), e = c.createGain(); o.frequency.value = f * k; this._env(e, t, 0.002, dur, vol * v); o.connect(e); e.connect(g); o.start(t); o.stop(t + dur * 1.6 + 0.1); }
    s.buffer = this.noiseBuf; fl.type = 'bandpass'; fl.frequency.value = heavy ? 2600 : 4200; fl.Q.value = 1.2; n.gain.value = 0; this._env(n, t, 0.001, heavy ? 0.035 : 0.015, vol * (heavy ? 2 : 1)); s.connect(fl); fl.connect(n); n.connect(g); s.start(t, Math.random()); s.stop(t + 0.16);
  }
  _thud(t, vol) { // the drop-hammer under the floor on the downbeat: a longer, deeper kick with a breath of the hall
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), r = c.createGain(); r.gain.value = 0.25; o.frequency.setValueAtTime(105, t); o.frequency.exponentialRampToValueAtTime(36, t + 0.22); this._env(g, t, 0.003, 0.36, vol); o.connect(g); g.connect(this.music); g.connect(r); r.connect(this.musRev); o.start(t); o.stop(t + 0.7);
  }
  _chuff(t, vol, f, dur) { // a band of noise with a soft front: high, a puff of steam on the off-beat; low, the weight of the blow
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); g.gain.value = 0; s.buffer = this.noiseBuf; fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = 0.9; this._env(g, t, 0.012, dur, vol); s.connect(fl); fl.connect(g); g.connect(this.music); s.start(t, Math.random()); s.stop(t + dur * 1.6 + 0.1);
  }

  // ---------- track 4, the hub, "The Quicksilver Hall": 72 bpm, F major, 16 bars (A: F F Dm Dm Bb Bb C Csus, B: Bb C Am Dm Bb Gm Csus Csus). No drums: a shaker breathes on two and four once the tune is under way.
  // The A tune alternates with a higher, sparser answer (those passes add celesta glints off the beat), the second pair of passes trades registers in B (the tune drops an octave, the celesta climbs one), and every fourth pass opens on the hall alone
  _step4(n, t) {
    const s = n % 16, bar = (n >> 4) % 16, pass = (n >> 8) & 3, rep = pass & 1, B = bar >= 8, ch = L4.ch[bar], q = L4.s16, v = L4.v, thin = bar < 4 && pass === 3, up = B && pass > 1 ? 12 : 0;
    if (s === 0 && ch !== L4.ch[(bar + 15) % 16]) this._pad4(ch.p, t, (L4.ch[(bar + 1) % 16] === ch ? 32 : 16) * q, 0.03 * v);
    if (s === 0) { this.toneAt(mtof(ch.b), 2, 0.2 * v, t, 'sine', 0); this.toneAt(mtof(ch.b + 12), 1.3, 0.06 * v, t, 'triangle', 0); } else if (s === 10 && !thin) this.toneAt(mtof(ch.b + (B ? 7 : 12)), 0.9, 0.08 * v, t, 'sine', 0);
    const k = (B ? L4.kB : L4.kA)[s]; if (k >= 0 && !(thin && s % 4)) this._glass(mtof(ch.k[k] + up), t, (s % 4 ? 0.094 : 0.125) * (up ? 0.85 : 1) * v, L4.cel, 0.3, 0.5);
    if (rep && !thin && (s === 7 || s === 15)) this._glass(mtof(ch.k[s === 7 ? 4 : 3] + 12), t, 0.04 * v, L4.cel, 0.5, 0.6);
    const m = thin ? 0 : (B ? L4.mB : rep ? L4.mA2 : L4.mA)[(bar & 7) * 16 + s];
    if (m) this._glass(mtof(m - up), t, (up ? 0.126 : 0.11) * v, L4.glass, 0.9, 0.35);
    if (bar > 3 && (s === 4 || s === 12)) this._shk(t, 0.016 * v); else if (B && s % 4 === 2) this._shk(t, 0.008 * v);
    if (s % 8 === 4 && Math.random() < 0.22) this.bellAt(mtof(ch.k[1 + Math.floor(Math.random() * 4)] + 12), t, 0.018 * v);
  }
  _pad4(notes, t, len, vol) { // the hall's pad: Sector 2's detuned saws, darker and much slower in and out, so each chord melts into the next
    const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain(), x = c.createGain(), r = c.createGain();
    f.type = 'lowpass'; f.Q.value = 0.6; f.frequency.setValueAtTime(360, t); f.frequency.linearRampToValueAtTime(900, t + len * 0.55); f.frequency.linearRampToValueAtTime(400, t + len + 1.5);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 1.3); g.gain.setValueAtTime(vol, t + len - 0.2); g.gain.linearRampToValueAtTime(0.0001, t + len + 1.6);
    r.gain.value = 0.8; f.connect(g); g.connect(x); x.connect(this.music); x.connect(r); r.connect(this.musRev);
    for (const m of notes) for (const det of [-6, 7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det; o.connect(f); o.start(t); o.stop(t + len + 1.7); }
    this._pads.push(x); if (this._pads.length > 3) this._pads.shift();
  }
  _glass(f, t, vol, parts, rev, echo) { // a struck bar of glass or steel: partials [ratio, decay s, level] share one output, a reverb send and a send to the hall's echo
    const c = this.ctx, g = c.createGain(), r = c.createGain(), d = c.createGain(); r.gain.value = rev; d.gain.value = echo; g.connect(this.music); g.connect(r); r.connect(this.musRev); g.connect(d); d.connect(this.delay4);
    for (const [k, dur, a] of parts) { const o = c.createOscillator(), e = c.createGain(); o.frequency.value = f * k; this._env(e, t, 0.004, dur, vol * a); o.connect(e); e.connect(g); o.start(t); o.stop(t + dur * 1.6 + 0.1); }
  }
}
