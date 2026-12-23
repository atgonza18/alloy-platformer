// What lies over a film: the two bars, the word how to skip, and the curtain that closes in the shape of the world and opens the same way in the next one.
const { sin, cos, PI, abs, min, max, hypot } = Math, TAU = PI * 2, ring = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * TAU, i));
// a half outline from top to bottom, mirrored; x to the right, y down
const twin = L => [...L, ...L.slice().reverse().map(p => [-p[0], p[1]])], polar = (n, f) => ring(n, (a, i) => { const r = f(a, i); return [sin(a) * r, -cos(a) * r]; });
const SHAPES = {
  star: polar(60, a => 0.5 + 0.5 * Math.pow(abs(cos(a * 2.5)), 2.2)), round: polar(64, () => 0.86), sun: polar(96, a => 0.74 + 0.26 * Math.pow(abs(cos(a * 8)), 1.6)),
  bell: twin([[0, -1.02], [0.1, -1], [0.14, -0.88], [0.32, -0.78], [0.5, -0.55], [0.56, -0.2], [0.62, 0.2], [0.78, 0.5], [0.96, 0.66], [0.96, 0.76], [0.24, 0.78], [0.2, 0.92], [0.08, 1]]),
  flame: twin([[0.02, -1.2], [0.1, -0.85], [0.3, -0.55], [0.36, -0.7], [0.55, -0.3], [0.72, 0.1], [0.7, 0.5], [0.5, 0.82], [0.24, 0.96], [0, 1]]),
  drop: twin([[0, -1.25], [0.14, -0.85], [0.36, -0.42], [0.62, 0.0], [0.76, 0.32], [0.72, 0.64], [0.52, 0.88], [0.26, 0.98], [0, 1]]),
  moth: twin([[0, -0.36], [0.1, -0.5], [0.3, -0.78], [0.62, -0.98], [0.98, -0.94], [1.12, -0.6], [1.02, -0.2], [0.74, 0.06], [0.84, 0.3], [0.78, 0.66], [0.52, 0.9], [0.26, 0.72], [0.1, 0.44], [0, 0.56]]),
  fold: [0, 1, 2, 3].flatMap(i => [[0, 1.25], [0.45, 0.66], [0.785, 0.5]].map(([a, r]) => [sin(a + i * PI / 2) * r, -cos(a + i * PI / 2) * r])),
  arch: twin([[0, -1], [0.26, -0.96], [0.5, -0.84], [0.7, -0.64], [0.8, -0.38], [0.82, -0.1], [0.82, 0.86], [0.42, 0.86], [0, 0.86]]),
  thimble: twin([[0, -0.96], [0.26, -0.93], [0.46, -0.8], [0.56, -0.6], [0.6, -0.3], [0.72, 0.52], [0.9, 0.56], [0.92, 0.84], [0.5, 0.88], [0, 0.9]])
};
// the biggest circle round the middle that fits inside: how far a shape must open to leave the screen
const inner = {}; for (const k in SHAPES) { const P = SHAPES[k]; let r = 9; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], u = max(0, min(1, -(a[0] * dx + a[1] * dy) / (dx * dx + dy * dy || 1))); r = min(r, hypot(a[0] + dx * u, a[1] + dy * u)); } inner[k] = r; }
let root = null, hole, rim, white, busy = 0;
function make() {
  if (root) return; root = document.createElement('div'); root.id = 'film'; root.setAttribute('aria-hidden', 'true');
  root.innerHTML = '<style>#film{position:fixed;inset:0;z-index:19;pointer-events:none;overflow:hidden}#film i{position:absolute;left:0;right:0;height:9.5vh;background:#050308;transition:transform .45s cubic-bezier(.3,0,.2,1)}#film i:nth-of-type(1){top:0;transform:translateY(-101%)}#film i:nth-of-type(2){bottom:0;transform:translateY(101%)}#film.on i{transform:none!important}#film svg{position:absolute;inset:0;width:100%;height:100%;display:none}#film u{position:absolute;inset:0;background:#fff;opacity:0}#film p{position:absolute;right:max(20px,env(safe-area-inset-right));bottom:calc(max(2.6vh,env(safe-area-inset-bottom)*.5));margin:0;font:600 13px/1.4 system-ui,sans-serif;letter-spacing:.02em;color:#fff3dfcc;opacity:0;transition:opacity .4s .5s}#film.on p{opacity:1}#film p b{display:none;font-weight:700;color:#ffd77a;margin-right:5px}body:not(.touch):not(.gamepad) #film p .k,body.gamepad #film p .g,body.touch:not(.gamepad) #film p .t{display:inline}body.film #touch *,body.film #hud,body.film #touch,body.film #garden-guide,body.film #lens-btn,body.film #banner,body.film #hint{opacity:0!important;pointer-events:none!important;transition:opacity .25s}</style><i></i><i></i><u></u><svg><path class="h" fill-rule="evenodd"/><path class="r" fill="none" stroke-linejoin="round"/></svg><p><b class="k">Space</b><b class="g">A</b><b class="t">Tap</b>Skip</p>';
  document.body.append(root); hole = root.querySelector('.h'); rim = root.querySelector('.r'); white = root.querySelector('u');
}
function draw(S, x, y, k, turn = 0) { // k: 0 shut .. 1 the whole screen
  const svg = root.querySelector('svg'), W = innerWidth, H = innerHeight; if (k >= 1) { svg.style.display = 'none'; return; } svg.style.display = 'block'; const far = max(hypot(x, y), hypot(W - x, y), hypot(x, H - y), hypot(W - x, H - y)), R = far / inner[S.shape] * k, c = cos(turn), s = sin(turn), P = R < 0.5 ? '' : 'M' + SHAPES[S.shape].map(([a, b]) => `${(x + (a * c - b * s) * R).toFixed(1)} ${(y + (a * s + b * c) * R).toFixed(1)}`).join('L') + 'Z';
  hole.setAttribute('d', `M0 0H${W}V${H}H0Z${P}`); hole.setAttribute('fill', S.tint); rim.setAttribute('d', P); rim.setAttribute('stroke', S.rim); rim.setAttribute('stroke-width', String(min(9, 2 + R * 0.02)));
}
export const film = {
  start() { make(); busy++; root.classList.add('on'); document.body.classList.add('film'); white.style.opacity = 0; root.querySelector('svg').style.display = 'none'; },
  stop() { if (!root) return; root.classList.remove('on'); document.body.classList.remove('film'); root.querySelector('svg').style.display = 'none'; white.style.opacity = 0; },
  white(k) { if (root) white.style.opacity = k > 0.004 ? k.toFixed(3) : 0; },
  // closing: quick to a small window with Kiln in it, a breath, then shut
  shut(S, x, y, u) { const size = 0.13, k = u < 0.55 ? 1 + (size - 1) * (1 - (1 - u / 0.55) ** 3) : u < 0.76 ? size * (1 + 0.12 * sin((u - 0.55) / 0.21 * PI)) : size * max(0, 1 - ((u - 0.76) / 0.2) ** 2); draw(S, x, y, k, ['star', 'sun', 'fold'].includes(S.shape) ? (1 - k) * 1.2 : 0); },
  // and in the next world, as soon as it stands there, the same shape opens
  open(S) {
    // The Lens goes straight here without starting a ring cutscene first.
    make();
    const me = ++busy, t0 = performance.now(), ld = document.getElementById('loader'); let seen = false, from = 0, was = 0, run = 0; draw(S, innerWidth / 2, innerHeight / 2, 0); root.classList.remove('on'); white.style.opacity = 0;
    const step = now => { if (me !== busy) return; const done = !ld || ld.classList.contains('done'); if (!done) seen = true; if (!from && (seen && done || !seen && now - t0 > 1500 || now - t0 > 45000)) { from = was = now; document.body.classList.remove('film'); } if (from) { run += min(34, now - was); was = now; const u = max(0, min(1, (run - 60) / 950)), k = u < 0.4 ? 0.16 * (1 - (1 - u / 0.4) ** 3) : 0.16 + 0.84 * ((u - 0.4) / 0.6) ** 2.4; draw(S, innerWidth / 2, innerHeight * 0.55, k, ['star', 'sun', 'fold'].includes(S.shape) ? (k - 1) * 0.9 : 0); if (u >= 1) { this.stop(); return; } } requestAnimationFrame(step); }; requestAnimationFrame(step);
  }
};
