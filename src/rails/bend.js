// The line curves. Nothing near Kiln moves (the first 26 m from the lens are straight, so collision and picture agree);
// further away the whole train, the rails and the mountains swing sideways and dip, all by the same rule. Everybody who draws something
// further than that uses it: bendy(material) for three.js' own materials, `${BEND}` + bent(worldPosition) in own shaders.
import { Vector4 } from '../lib.js';
export const bend = { value: new Vector4(0, 0, 0, 0) }; // x: sideways, y: up and down (metres at 100 m), z, w: the lens in world x, z
export const BEND = `uniform vec4 uBend; vec3 bent(vec3 p){ float d = max(0., length(p.xz - uBend.zw) - 26.) * .01; float s = sign(p.z - uBend.w); p.x += uBend.x * d * d * -s; p.y += uBend.y * d * d; return p; }`;
export function bendy(m) { // patches a built-in material. Call it last, after other onBeforeCompile work
  const old = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = function (s, r) { old?.call(this, s, r); s.uniforms.uBend = bend; if (!s.vertexShader.includes('uBend')) s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${BEND}`);
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.);\n#ifdef USE_BATCHING\nmvPosition = batchingMatrix * mvPosition;\n#endif\n#ifdef USE_INSTANCING\nmvPosition = instanceMatrix * mvPosition;\n#endif\nmvPosition = viewMatrix * vec4(bent((modelMatrix * mvPosition).xyz), 1.); gl_Position = projectionMatrix * mvPosition;`); };
  m.customProgramCacheKey = function () { return (key ? key.call(this) : '') + 'bend'; }; return m;
}
// Where the curve stands at time t; k 0 day, 1 after the tunnel. The lens goes in too.
export function steer(t, cam, k = 0, calm = false) { const a = calm ? 0.35 : 1; bend.value.set(a * (9 * Math.sin(t * 0.085) + 5 * Math.sin(t * 0.031 + 1.3)), a * (2.2 * Math.sin(t * 0.06 + 2) - 1.2), cam.position.x, cam.position.z); return bend.value; }
