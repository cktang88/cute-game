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
const px = new Uint8Array(N * N * 4), tex = new THREE.DataTexture(px, N, N, THREE.RGBAFormat); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; for (let i = 0; i < px.length; i += 4) { px[i] = px[i + 1] = px[i + 2] = 128; px[i + 3] = 0 }
export const grain = { value: tex }
let begun = false
/** Paints the tile, a few rows at a time. */
export function* paintGrain(): Generator<void, void> {
  if (begun) return; begun = true; const H = new Float32Array(N * N), D = new Float32Array(N * N)
  for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) { const u = i / N, v = j / N
    const m1 = smooth(.38, .60, tile(u, v, 4, 5, 11)), big = flakes(u, v, 4, 6, 20), e1 = edge * m1, m2 = smooth(.50, .66, tile(u, v, 6, 6, 12)), small = m2 > 0 ? flakes(u, v, 11, 17, 40) : 0, e2 = m2 > 0 ? edge * m2 : 0
    const y = v * 7 + (tile(u, v, 3, 3, 60) - .5) * .9 + (tile(u, v, 13, 9, 61) - .5) * .16, line = Math.exp(-((y - Math.round(y)) ** 2) / .0011) * smooth(.62, .80, tile(u, v, 5, 14, 62 + mod(Math.round(y), 7) * 3))
    const gx = u * 30, gy = v * 30, ci = Math.floor(gx), cj = Math.floor(gy), pr = h2(ci, cj, 70), pit = pr < .13 ? smooth(.05 + pr * 1.8, .02, Math.hypot(gx - ci - .5, (gy - cj - .5) * 1.4)) * smooth(.42, .6, tile(u, v, 5, 5, 71)) : 0
    const f = (tile(u, v, 40, 46, 80) - .5) * .5 + (tile(u, v, 90, 96, 81) - .5) * .32 + (tile(u, v, 190, 190, 82) - .5) * .18
    H[j * N + i] = big * .050 * (.35 + .65 * m1) + small * .016 * m2 + f * .0085 - line * .009 - pit * .012; D[j * N + i] = Math.min(1, line * .6 + pit * .9 + e1 * .28 + e2 * .20) } if (j % 2) yield }
  const cell = 3 / N; for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) { const at = (a: number, b: number) => H[mod(j + b, N) * N + mod(i + a, N)], k = (j * N + i) * 4, c = (v: number) => Math.round(Math.max(0, Math.min(255, v))); px[k] = c(128 + (at(1, 0) - at(-1, 0)) / (2 * cell) * 110); px[k + 1] = c(128 + (at(0, 1) - at(0, -1)) / (2 * cell) * 110); px[k + 2] = c(128 + H[j * N + i] * 2600); px[k + 3] = c(D[j * N + i] * 255) } if (j % 16 === 15) yield }
  tex.needsUpdate = true
}
export const TILE_GLSL = /* glsl */`
uniform sampler2D uGrain;
/** The tile laid on from three sides, upright ones following the beds: xyz slope, w height; sDeep how deep it lies. */
float sDeep;
vec4 sTile(vec3 p, vec3 N, float Y, float per){ vec3 w = pow(abs(N), vec3(5.)); w /= w.x + w.y + w.z; vec4 a = texture2D(uGrain, vec2(p.z, Y) / per), b = texture2D(uGrain, vec2(p.x + 1.3, Y) / per), c = texture2D(uGrain, p.xz / per + .37); vec2 A = (a.xy - .502) * w.x, B = (b.xy - .502) * w.z, C = (c.xy - .502) * w.y; sDeep = a.w * w.x + b.w * w.z + c.w * w.y; return vec4(B.x + C.x, A.y + B.y, A.x + C.y, a.z * w.x + b.z * w.z + c.z * w.y - .5); }`
