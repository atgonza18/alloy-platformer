// The Bay has two views of the same street. Spend less on the reflected
// one before touching the resolution of the player's view.
export class BayBudget {
  constructor(touch, fixed) {
    this.touch = touch;
    this.fixed = fixed;
    this.configure('auto', 60);
  }
  configure(mode, limit) {
    if (mode === this.mode && limit === this.limit) return false;
    this.mode = mode;
    this.limit = limit === 30 ? 30 : 60;
    this.tier = mode === 'fast' ? 3 : 0;
    this.wins = 0;
    this.reset();
    return true;
  }
  reset() {
    this.elapsed = this.samples = this.late = this.bad = 0;
    this.last = undefined;
    this.settle = 14;
  }
  get detail() {
    if (this.mode === 'fast' || this.tier >= 5) return 3;
    return Math.min(2, this.tier + (this.touch && this.mode !== 'sharp' ? 1 : 0));
  }
  ratio(w,h,dpr) {
    const mobile = this.touch;
    const maxArea = this.mode === 'fast' ? (mobile ? 720000 : 1200000)
      : this.mode === 'sharp' ? (mobile ? 1550000 : 2650000)
      : (mobile ? 1050000 : 1900000);
    const scale = this.mode === 'auto' ? [1,1,1,0.92,0.84,0.76][this.tier] : 1;
    return Math.min(dpr, mobile ? 1.7 : 1.8, Math.sqrt(maxArea / Math.max(1, w*h))) * scale;
  }
  // Count a missed refresh rather than charging loading time to steady play.
  // Two slow windows step down. Recovery is slower to avoid hunting.
  sample(seconds) {
    if (this.fixed || this.mode !== 'auto' || !Number.isFinite(seconds) || seconds > .12 || seconds <= 0) return false;
    if (this.settle > 0) { this.settle--; return false; }
    const period = 1 / this.limit;
    this.elapsed += seconds;
    this.samples++;
    if (seconds > period * 1.32) this.late++;
    if (this.samples < this.limit) return false;
    const mean = this.elapsed / this.samples, late = this.late / this.samples;
    this.elapsed = this.samples = this.late = 0;
    this.bad = mean > period * 1.12 || late > .09 ? this.bad + 1 : 0;
    this.wins = mean < period * 1.035 && late < .025 ? this.wins + 1 : 0;
    if (this.bad >= 2 && this.tier < 5) this.tier++;
    else if (this.wins >= 9 && this.tier > 0) this.tier--;
    else return false;
    this.wins = this.bad = 0;
    this.settle = 10;
    return true;
  }
}

// Queue a fence after warming the true render target. Wait asynchronously
// for it while the loader is visible. A missing or lost context never blocks boot.
export async function readyToPresent(renderer) {
  const gl = renderer.getContext();
  if (!gl.fenceSync || gl.isContextLost()) return;
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!fence) return;
  try {
    gl.flush();
    const until = performance.now() + 1900;
    while (performance.now() < until && !document.hidden &&
           gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) {
      await new Promise(done => setTimeout(done, 16));
    }
  } finally { gl.deleteSync(fence); }
}
