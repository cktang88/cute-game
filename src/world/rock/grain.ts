/** One tile of weathered stone, 3 m across and the same on every rock: flakes that came away and left a step, bedding lines that fade in and out, pits, a quiet grain. Made once in code. RG slope, B height, A how deep it lies. */
import * as THREE from 'three'
import { smooth } from '../maths.ts'

const N = 384, h2 = (x: number, y: number, s: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }, mod = (a: number, n: number) => ((a % n) + n) % n
/** Noise that closes on itself after `p` by `q` cells */
const tile = (u: number, v: number, p: number, q: number, s: number) => { const x = u * p, y = v * q, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, c = a * a * (3 - 2 * a), d = b * b * (3 - 2 * b), i0 = mod(i, p), i1 = mod(i + 1, p), j0 = mod(j, q), j1 = mod(j + 1, q), e = h2(i0, j0, s), f = h2(i0, j1, s), g = e + (h2(i1, j0, s) - e) * c; return g + (f + (h2(i1, j1, s) - f) * c - g) * d }
/** flakes: [height, how near a broken edge] */
let edge = 0
function flakes(u: number, v: number, p: number, q: number, s: number) {
  u += (tile(u, v, 5, 5, s) - .5) * .11 + (tile(u, v, 17, 17, s + 1) - .5) * .022; v += (tile(u, v, 5, 6, s + 2) - .5) * .07 + (tile(u, v, 19, 19, s + 3) - .5) * .016
  const x = u * p, y = v * q, J = Math.floor(y); let one = 9, two = 9, a1 = 0, a2 = 0
  for (let j = J - 1; j <= J + 1; j++) { const sx = h2(mod(j, q), 5, s) * .9, I = Math.floor(x + sx); for (let i = I - 1; i <= I + 1; i++) { const A = mod(i, p), B = mod(j, q), r = h2(A, B, s + 4), t = h2(A, B, s + 5), dx = x + sx - i - .15 - .7 * r, dy = y - j - .2 - .6 * t, d = Math.sqrt(Math.sqrt(dx ** 4 + dy ** 4)); if (d < two) { const k = h2(A, B, s + 6) - .5 + (r - .5) * .7 * dx + (t - .7) * .8 * dy; if (d < one) { two = one; a2 = a1; one = d; a1 = k } else { two = d; a2 = k } } } }
  const g = smooth(0, .07, two - one) * .5 + .5; edge = 1 - smooth(0, .10, two - one); return a1 * g + a2 * (1 - g)
}
const blank = (n: number) => { const px = new Uint8Array(n * n * 4), tex = new THREE.DataTexture(px, n, n, THREE.RGBAFormat); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; for (let i = 0; i < px.length; i += 4) { px[i] = px[i + 1] = px[i + 2] = 128; px[i + 3] = 0 } return { px, tex } }
const M = 256, broken = blank(N), fine = blank(M)
/** Where the stone has broken (3 m across), and its quiet grain with pits (.9 m across). */
export const grain = { value: broken.tex }, grit = { value: fine.tex }
let begun = false
/** Paints both tiles, a few rows at a time. */
export function* paintGrain(): Generator<void, void> {
  if (begun) return; begun = true
  const press = function* (n: number, size: number, px: Uint8Array, H: Float32Array, D: Float32Array, tall: number): Generator<void, void> { const cell = size / n; for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) { const at = (a: number, b: number) => H[mod(j + b, n) * n + mod(i + a, n)], k = (j * n + i) * 4, c = (v: number) => Math.round(Math.max(0, Math.min(255, v))); px[k] = c(128 + (at(1, 0) - at(-1, 0)) / (2 * cell) * 110); px[k + 1] = c(128 + (at(0, 1) - at(0, -1)) / (2 * cell) * 110); px[k + 2] = c(128 + H[j * n + i] * tall); px[k + 3] = c(D[j * n + i] * 255) } if (j % 16 === 15) yield } }
  { const H = new Float32Array(M * M), D = new Float32Array(M * M)
    for (let j = 0; j < M; j++) { for (let i = 0; i < M; i++) { const u = i / M, v = j / M, gx = u * 11, gy = v * 11, ci = Math.floor(gx), cj = Math.floor(gy), pr = h2(ci, cj, 70), pit = pr < .20 ? smooth(.10 + pr, .04, Math.hypot(gx - ci - .3 - .4 * h2(ci, cj, 72), (gy - cj - .3 - .4 * h2(ci, cj, 73)) * 1.5)) : 0
      const f = (tile(u, v, 9, 15, 80) - .5) * .55 + (tile(u, v, 24, 34, 81) - .5) * .35 + (tile(u, v, 64, 72, 82) - .5) * .22 // a little longer along the beds than across
      H[j * M + i] = f * .012 - pit * .006; D[j * M + i] = pit } if (j % 4 === 3) yield }
    yield* press(M, .9, fine.px, H, D, 8000); fine.tex.needsUpdate = true }
  const H = new Float32Array(N * N), D = new Float32Array(N * N)
  for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) { const u = i / N, v = j / N, big = flakes(u, v, 2, 7, 20), e1 = edge, m = smooth(.48, .62, tile(u, v, 4, 5, 12)), small = m > 0 ? flakes(u, v, 6, 19, 40) : 0, e2 = m > 0 ? edge * m : 0
    H[j * N + i] = big * .05 + small * .018 * m; D[j * N + i] = Math.min(1, e1 * .6 + e2 * .45) } if (j % 2) yield }
  yield* press(N, 3, broken.px, H, D, 2600); broken.tex.needsUpdate = true
}
/** The skin of the stone, for whatever is drawn as rock. */
export const TILE_GLSL = /* glsl */`
uniform sampler2D uGrain, uGrit;
/** A tile laid on from three sides, upright ones following the beds: xyz slope, w height; sDeep how deep it lies. */
float sDeep;
vec4 sTile(sampler2D map, vec3 p, vec3 N, float Y, float per){ vec3 w = pow(abs(N), vec3(5.)); w /= w.x + w.y + w.z; vec4 a = texture2D(map, vec2(p.z, Y) / per), b = texture2D(map, vec2(p.x + 1.3, Y) / per), c = texture2D(map, p.xz / per + .37); vec2 A = (a.xy - .502) * w.x, B = (b.xy - .502) * w.z, C = (c.xy - .502) * w.y; sDeep = a.w * w.x + b.w * w.z + c.w * w.y; return vec4(B.x + C.x, A.y + B.y, A.x + C.y, a.z * w.x + b.z * w.z + c.z * w.y - .5); }
/** Slope, height and depth of worn stone. A few long bedding lines run through everything; fractures gather along them and at edges (rim); between lie large calm areas with only grain. n1, n2: two slow noises 0..1. */
vec4 sWorn(vec3 p, vec3 N, float Y, float rim, float n1, float n2, float near, out float deep){
  float b = Y / 1.35, k = floor(b + .5), q = (b - k) * 1.35, on = smoothstep(.40, .56, fract(k * .618 + .2) * .45 + n1 * .62) * (1. - smoothstep(.55, .85, abs(N.y))); float wide = max(.012, fwidth(Y) * .8);
  q += (n2 - .5) * .22; float thin = smoothstep(.30, .62, fract(n2 * 5.3 + k * .37)); on *= (.25 + .75 * thin) * (1. - .6 * smoothstep(12., 45., distance(p, cameraPosition))); wide *= 1. + thin;
  float line = exp(-q * q / (wide * wide)) * on * min(1., .014 / wide + .25), band = exp(-q * q / .045) * on; // the line itself, and the strip beside it that has crumbled
  float brk = clamp(smoothstep(.58, .74, n2) * .8 + band * smoothstep(.40, .62, n2) + rim * .7, 0., 1.);
  vec4 t = sTile(uGrain, p, N, Y, 3.) * brk; deep = sDeep * brk; vec4 g = sTile(uGrit, p, N, Y, .9) * near; float pits = sDeep * near * smoothstep(.45, .65, 1. - n2 * .6 - n1 * .3);
  deep = clamp(deep * .7 + line * .9 + pits * .6, 0., 1.); return vec4(t.xyz * .85 + g.xyz * 1.05 + vec3(0., q * line * 14., 0.), t.w + g.w * .8);
}`
