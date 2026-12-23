// Kiln's own sounds: feet on every surface, landings, changes of form, rolling, sliding and pouring.
// All of it is modelled and rendered by bodysound.py into one sheet, audio/body.mp3. If the sheet does not
// load, every call falls through to the sounds the game already had.
const CUES = /*cues*/{ grass0: [0.2, 0.44], grass1: [0.69, 0.44], grass2: [1.18, 0.44], grass3: [1.67, 0.44], grass4: [2.16, 0.44], grass5: [2.65, 0.44], land_grass0: [3.14, 0.74], land_grass1: [3.94, 0.74], stone0: [4.74, 0.56], stone1: [5.35, 0.56], stone2: [5.96, 0.56], stone3: [6.58, 0.56], stone4: [7.19, 0.56], stone5: [7.81, 0.56], land_stone0: [8.43, 0.86], land_stone1: [9.35, 0.86], brick0: [10.27, 0.56], brick1: [10.89, 0.56], brick2: [11.51, 0.56], brick3: [12.12, 0.56], brick4: [12.73, 0.56], brick5: [13.34, 0.56], land_brick0: [13.95, 0.86], land_brick1: [14.86, 0.86], wood0: [15.77, 0.62], wood1: [16.44, 0.62], wood2: [17.11, 0.62], wood3: [17.78, 0.62], wood4: [18.46, 0.62], wood5: [19.14, 0.62], land_wood0: [19.82, 0.92], land_wood1: [20.8, 0.92], metal0: [21.78, 0.9], metal1: [22.73, 0.9], metal2: [23.68, 0.9], metal3: [24.63, 0.9], metal4: [25.58, 0.9], metal5: [26.53, 0.9], land_metal0: [27.48, 1.2], land_metal1: [28.73, 1.2], grate0: [29.98, 0.9], grate1: [30.93, 0.9], grate2: [31.88, 0.9], grate3: [32.83, 0.9], grate4: [33.78, 0.9], grate5: [34.73, 0.9], land_grate0: [35.68, 1.2], land_grate1: [36.94, 1.2], ceramic0: [38.2, 0.54], ceramic1: [38.79, 0.54], ceramic2: [39.39, 0.54], ceramic3: [39.99, 0.54], ceramic4: [40.59, 0.54], ceramic5: [41.19, 0.54], land_ceramic0: [41.79, 0.84], land_ceramic1: [42.69, 0.84], lily0: [43.59, 0.8], lily1: [44.44, 0.8], lily2: [45.29, 0.8], lily3: [46.14, 0.8], lily4: [46.99, 0.8], lily5: [47.84, 0.8], land_lily0: [48.69, 1.1], land_lily1: [49.85, 1.1], wet0: [51.01, 0.64], wet1: [51.71, 0.64], wet2: [52.41, 0.64], wet3: [53.11, 0.64], wet4: [53.81, 0.64], wet5: [54.51, 0.64], land_wet0: [55.21, 0.94], land_wet1: [56.21, 0.94], crystal0: [57.21, 0.9], crystal1: [58.17, 0.9], crystal2: [59.13, 0.9], crystal3: [60.09, 0.9], crystal4: [61.05, 0.9], crystal5: [62.01, 0.9], land_crystal0: [62.97, 1.2], land_crystal1: [64.23, 1.2], melt0: [65.49, 0.7], melt1: [66.24, 0.7], reform0: [67, 0.74], reform1: [67.8, 0.74], spring0: [68.6, 0.72], spring1: [69.38, 0.72], ball0: [70.16, 0.6], ball1: [70.82, 0.6], balloon0: [71.48, 0.72], balloon1: [72.26, 0.72], deflate0: [73.04, 0.52], drip0: [73.62, 0.24], drip1: [73.92, 0.24], drip2: [74.22, 0.24], drip3: [74.52, 0.24], "~roll": [74.97, 2.4], "~rollhard": [77.72, 2.4], "~slide": [80.47, 2.4], "~pour": [83.22, 2.4] }/*end*/;
const STEPS = 6;
// What each surface is called by the older sounds.
const OLD = { brick: 'stone', grate: 'metal', ceramic: 'stone', wet: 'stone', crystal: 'metal', lily: 'stone' };
// How hard the ground answers a rolling ball, and how freely metal glides over it.
const HARD = { grass: 0.05, wood: 0.35, stone: 0.7, brick: 0.75, metal: 0.75, grate: 1.1, ceramic: 0.9, wet: 0.45, lily: 0.6, crystal: 1 };

// The material under a point: the level's own answer, refined by what the platform is.
export function surfaceAt(world, pos, c) {
  let base = world.ground(pos, c), level = world.level;
  if (!c || base === 'grass' || base === 'wood') return base;
  if (c.grate) return 'grate';
  if (level === 4) return c.lily ? 'lily' : c.type !== 'box' ? 'ceramic' : world.garden?.crossings.jets.some(j => Math.abs(pos.z - j.z) < 3.2 && Math.abs(pos.x - j.x) < 4) ? 'wet' : 'stone';
  if (level === 1) {
    if (c === world.bridge?.c) return 'crystal';
    if (Math.hypot(pos.x - world.waterPos.x, pos.z - world.waterPos.z) < 3.4 && Math.abs(pos.y - world.waterPos.y) < 1.2) return 'wet';
    if (c.type === 'ramp') return c.min.z > -45 ? 'wood' : 'metal';
  }
  if (level === 2 && c.type === 'cyl' && 'off' in c) return 'crystal';
  if (level === 3 && base === 'stone') return c.type === 'cyl' && c.r > 1.9 ? 'brick' : 'metal';
  return base;
}

class BodySound {
  constructor(rec, fetchSheet, decode) {
    this.rec = rec, this.c = rec.c, this.buf = null, this.off = 0, this.last = {}, this.voice = {}, this.drip = 0;
    this.boot(fetchSheet, decode);
  }
  async boot(fetchSheet, decode) {
    try {
      await this.rec.wait?.fx;
      let buf = await decode(this.c, await fetchSheet('body')), d = buf.getChannelData(0), n = Math.min(d.length, Math.floor(buf.sampleRate * 0.17)), k = 0;
      for (let i = 1; i < n; i++) Math.abs(d[i]) > Math.abs(d[k]) && (k = i);
      // The click at 0.05 s shows how far this browser's decoder shifted the sheet.
      this.off = k / buf.sampleRate - 0.05, this.buf = buf;
    } catch { this.buf = null; }
  }
  play(name, v = 1, rate = 1, pan = 0, delay = 0) {
    let q = CUES[name], c = this.c, r = this.rec;
    if (!this.buf || !q) return false;
    if (r.live > 30) return true;
    let s = c.createBufferSource(), g = c.createGain(), end = g;
    s.buffer = this.buf, s.playbackRate.value = rate, g.gain.value = v, s.connect(g);
    if (pan && c.createStereoPanner) end = c.createStereoPanner(), end.pan.value = pan, g.connect(end);
    return end.connect(r.room), r.live++, s.onended = () => { r.live--, g.disconnect(), end.disconnect(); }, s.start(c.currentTime + delay, Math.max(0, q[0] + this.off), q[1]), true;
  }
  // Any variant but the one heard last.
  pick(name, n) {
    let k = Math.floor(Math.random() * (n - 1)), old = this.last[name] ?? -1;
    return k >= old && old >= 0 && k++, this.last[name] = k, name + k;
  }
  step(side, on = 'stone', speed = 1) {
    let v = (on === 'grass' ? 0.46 : 0.36) * (0.72 + 0.28 * speed) * (0.86 + Math.random() * 0.28);
    let heavy = this.heft || 1, r = this.rusty || 0;
    // Rust in the joints: a dry little squeak on some of the steps.
    r > 0.18 && Math.random() < 0.35 + r * 0.6 && this.squeak(r);
    return this.play(this.pick(on, STEPS), v * (1 + 0.35 * (heavy - 1)), (0.93 + Math.random() * 0.1 + 0.04 * speed) / Math.pow(heavy, 0.42), side ? 0.12 : -0.12);
  }
  squeak(k) {
    let c = this.c, t = c.currentTime + 0.02, o = c.createOscillator(), b = c.createBiquadFilter(), g = c.createGain(), f = 780 + Math.random() * 420, up = Math.random() < 0.5 ? 1.32 : 0.78;
    o.type = 'sawtooth', o.frequency.setValueAtTime(f, t), o.frequency.exponentialRampToValueAtTime(f * up, t + 0.10), b.type = 'bandpass', b.frequency.value = f * 2.1, b.Q.value = 7;
    g.gain.setValueAtTime(0, t), g.gain.linearRampToValueAtTime(0.05 * k + 0.012, t + 0.018), g.gain.linearRampToValueAtTime(0, t + 0.12);
    o.connect(b), b.connect(g), g.connect(this.rec.room), o.start(t), o.stop(t + 0.14), o.onended = () => { g.disconnect(), b.disconnect(); };
  }
  land(k = 1, on = 'stone') {
    k = Math.min(1, k);
    return this.play(this.pick('land_' + on, 2), 0.17 + 0.46 * k * k, 1.05 - 0.1 * k + Math.random() * 0.05);
  }
  // 0 statue, 1 pool, 2 spring, 3 ball, 4 balloon
  shape(from, to) {
    if (!this.buf) return false;
    let r = 0.97 + Math.random() * 0.06;
    if (from === 4) return this.play('deflate0', 0.5, r);
    if (to === 1) return this.play(this.pick('drip', 4), 0.42, r, 0.2, 0.4), this.play(this.pick('drip', 4), 0.34, r, -0.2, 0.52), this.play(this.pick('melt', 2), 0.55, r);
    return this.play(this.pick(['reform', 'melt', 'spring', 'ball', 'balloon'][to], 2), to === 2 ? 0.6 : 0.55, r);
  }
  loop(name, gain, rate) {
    let L = this.voice[name], t = this.c.currentTime;
    if (!L) {
      if (gain <= 0) return;
      let q = CUES['~' + name], s = this.c.createBufferSource(), g = this.c.createGain();
      s.buffer = this.buf, s.loop = true, s.loopStart = q[0] + this.off, s.loopEnd = s.loopStart + q[1], g.gain.value = 0, s.connect(g), g.connect(this.rec.room), s.start(t, s.loopStart + Math.random() * q[1]);
      L = this.voice[name] = { s, g, a: 0, r: 1 };
    }
    let a = Math.round(gain * 60) / 60, r = Math.round(rate * 25) / 25;
    a !== L.a && (L.a = a, L.g.gain.setTargetAtTime(a, t, a ? 0.05 : 0.07)), a && r !== L.r && (L.r = r, L.s.playbackRate.setTargetAtTime(r, t, 0.06));
  }
  // Every frame: what the body is doing, and on what.
  frame(dt, form, speed, on, pouring) {
    if (!this.buf) return;
    let ball = on && form === 3 ? Math.min(1, speed / 11) : 0, pool = on && form === 1 && !pouring ? Math.min(1, speed / 6.5) : 0, hard = HARD[on] ?? 0.7;
    speed < 0.4 && (ball = pool = 0);
    this.loop('roll', ball ? 0.10 + 0.42 * ball : 0, 0.62 + 0.62 * ball), this.loop('rollhard', ball * ball * hard * 0.30, 0.7 + 0.55 * ball), this.loop('slide', pool ? 0.04 + 0.24 * pool * pool : 0, 0.78 + 0.34 * pool), this.loop('pour', pouring ? 0.30 : 0, 1);
    if (pouring && (this.drip -= dt) <= 0) this.drip = 0.09 + Math.random() * 0.16, this.play(this.pick('drip', 4), 0.35 + Math.random() * 0.3, 0.8 + Math.random() * 0.5, Math.random() * 0.4 - 0.2);
  }
}

// Puts the body's sounds in front of the ones Sfx already has. Audio still starts with the first tap: _init is that moment.
export function giveBody(Sfx, fetchSheet, decode) {
  let was = Sfx.prototype, { _init, step, land, loop } = was;
  was._init = function() {
    _init.call(this), this.rec && !this.body && (this.body = new BodySound(this.rec, fetchSheet, decode));
  };
  was.step = function(side, on, speed) {
    this.running && this.body?.step(side, on, speed) || step.call(this, side, OLD[on] || on);
  };
  was.land = function(k, on) {
    this.running && this.body?.land(k, on) || land.call(this, k, OLD[on] || on);
  };
  was.loop = function(name, gain, freq) {
    loop.call(this, name, this.body?.buf && (name === 'roll' || name === 'pour') ? 0 : gain, freq);
  };
  was.shape = function(from, to) {
    this.running && this.body?.shape(from, to) || (to === 4 ? this.inflate() : from === 4 ? this.deflate() : to === 0 ? this.unmorph() : this.morph());
  };
}
