/**
 * THE WAY THROUGH: a cleft in the ring behind Blossom Walk, a chamber in the middle of the mountain, and a mouth that looks over the Saltings to the sea.
 * Pure, no three.js: where it runs, how wide and high it is, and how far any point is from its walls. What is drawn (rock.ts), walked on and seen through (index.ts), lit (world/gi.ts) and cut open (cutGlsl) all asks here.
 * u: metres from the middle of the valley along 107 degrees; v: metres across, + is west. The mountain above keeps its ground: one walks over the roof as before.
 */
import { noise3 } from '../world/rock/noise.ts'
const A = 107 / 57.29578
const cl = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x, sm = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
/** How a cleft narrows: half width by height, 1 at the foot; and how it wavers. The shaders say the same (cutGlsl), so that the drawn stone and the hole in the hill have one edge. */
const cleft = (k: number) => (1 - .58 * sm(.2, 1, k)) * Math.sqrt(Math.max(0, 1 - Math.pow(k, 5))), waver = (u: number, y: number, s: number) => .16 * Math.sin(y * 1.9 + s * 2 + u * .5) + .10 * Math.sin(y * 4.3 + s * 3.1 - u * .9) + .05 * Math.sin(y * 9.7 + s)
export const DIR = [Math.cos(A), Math.sin(A)] as const
export const uv = (x: number, z: number, o: [number, number] = [0, 0]) => { o[0] = x * DIR[0] + z * DIR[1]; o[1] = z * DIR[0] - x * DIR[1]; return o }
export const xz = (u: number, v: number): [number, number] => [DIR[0] * u - DIR[1] * v, DIR[1] * u + DIR[0] * v]
/** turned about y by this, +z looks out to sea */ export const YAW = Math.atan2(DIR[0], DIR[1])
export const U0 = 208, U1 = 314, /** the stretch that belongs to it, and how far to the sides */ ZONE = { u0: 203, u1: 318, v: 13 }
/** u, middle, floor, half width at the foot, height */
const K = [
  [203, 0, 7.6, 1.7, 9], [208, 0, 8.5, 1.5, 9], [214, 0, 9.0, 1.25, 8.4], [219, 0, 9.4, 1.1, 5.4], [225, -1.5, 9.9, 1.0, 4.3], [231, -2.3, 10.3, 1.05, 4.2], [237, -.8, 10.6, 1.3, 4.5], [242, 1.3, 10.7, 2.5, 6], [247, 2.4, 10.7, 5.6, 9], [252, 2.8, 10.7, 6.3, 10.5], [257.5, 3, 10.7, 5.2, 9], [263, 3.4, 10.9, 2.3, 5.6],
  [269, 1.8, 11.3, 1.25, 4.4], [276, -.1, 11.8, 1.1, 4.5], [284, .4, 12.3, 1.2, 4.6], [292, 3.2, 12.6, 1.4, 4.8], [299, 5.6, 12.6, 1.7, 5], [304, 6, 12.4, 1.9, 5.6], [310, 6, 11.95, 2.2, 6.6], [315, 6, 11.2, 2.7, 7.6], [319, 6, 10.1, 3.0, 8],
] as const
const slope = (i: number, c: number) => i <= 0 || i >= K.length - 1 ? 0 : (K[i + 1][c] - K[i - 1][c]) / (K[i + 1][0] - K[i - 1][0])
/** [middle, floor, half width, height] */
export function along(u: number, o: [number, number, number, number] = [0, 0, 0, 0]) {
  u = cl(u, K[0][0], K[K.length - 1][0]); let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++
  const d = K[i + 1][0] - K[i][0], t = (u - K[i][0]) / d, t2 = t * t, t3 = t2 * t
  for (let c = 1; c < 5; c++) o[c - 1] = (2 * t3 - 3 * t2 + 1) * K[i][c] + (t3 - 2 * t2 + t) * d * slope(i, c) + (3 * t2 - 2 * t3) * K[i + 1][c] + (t3 - t2) * d * slope(i + 1, c)
  return o
}
/** the chamber */ export const HALL = { u: 252, v: 2.8, y: 10.7 }, POOL = { u: 249.4, v: 6.2, r: 1.75, y: 10.62 }, /** where the day falls in */ CRACK = { u: 255.5, v: 5.6, y: 21 }
const hall = (u: number) => sm(240, 246, u) * sm(264, 259, u)
const LEAN = (u: number) => u < 236 ? .13 * sm(238, 228, u) : -.10 * sm(270, 296, u), a4: [number, number, number, number] = [0, 0, 0, 0]
/** The floor, with what makes it uneven. */
export function floorAt(u: number, v: number) {
  along(u, a4); const h = hall(u), pool = Math.hypot(u - POOL.u, v - POOL.v), side = Math.abs(v - a4[0]) / a4[2]
  return a4[1] + (noise3(u * .55, 3, v * .55) - .5) * .22 + .30 * sm(.62, 1.05, side) * (1 - .4 * h) - h * .75 * sm(POOL.r + .25, POOL.r - .7, pool) + h * .12 * sm(.9, 0, Math.abs(pool - POOL.r - .25))
}
/** Stone that hangs and stands in the hall: u, v, y of the root, radius there, length (down, or up when negative). */
export const DRIPS = [[250.2, 6.6, 20.2, .5, 4.1], [248.7, 5.6, 19.6, .34, 2.6], [251.6, 7.2, 19.4, .4, 3.0], [253.5, .2, 20.9, .45, 2.4], [246.8, 1.6, 17.6, .3, 1.7], [256, 1.2, 20, .36, 2.0], [250, -1.2, 20, .3, 1.4], [254.6, 7.4, 18.4, .42, 2.4], [245.9, 5.9, 17, .36, 2.2], [251.8, 8.0, 10.5, .62, -2.6], [246.9, 7.1, 10.5, .5, -1.5], [257.4, -1.0, 10.5, .55, -1.2]] as const
/** Metres to the wall: below nought in the open, above it in the stone. */
export function air(u: number, y: number, v: number) {
  along(u, a4); const [c, f, w, H] = a4, h = y - f, room = hall(u), k = cl(h / H, 0, 1.4), off = v - c - LEAN(u) * Math.max(0, h)
  // a cleft narrows upward into a crack; the hall is a vault. Both have a belly where water stood
  const W = (1 - room) * (w * cleft(cl(k, 0, 1)) + waver(u, y, off < 0 ? -1 : 1)) + room * w * Math.sqrt(Math.max(0, 1 - Math.pow(cl(k, 0, 1), 2.6))), calm = Math.min(sm(211, 219, u), sm(312, 303, u))
  let d = Math.max((Math.abs(off) - W) * .9, (h - H) * .8)
  if (d > 1.7 || d < -1.7 && h > 1.9 && room <= 0) return Math.max(d, f - .3 - y) // far from any wall its roughness does not matter
  // its beds: harder ones stand out a hand's breadth, softer ones went back
  const lie = y * 1.0 + u * .06 + v * .11 + (noise3(u * .16, y * .1, v * .16) - .5) * 1.8, at = lie * .62 + (noise3(u * .07, y * .9, v * .07) - .5) * 1.5, bed = Math.abs((at % 1 + 1) % 1 - .5) * 2, hard = sm(.38, .7, noise3(u * .11 + 30, y * .5, v * .11 + 8))
  d += ((noise3(u * .28 + 7, y * .22, v * .28) - .5) * 1.0 * (.45 + room) + (noise3(u * .8, y * .55 + 5, v * .8) - .5) * .5 + (sm(.35, .75, bed) - .5) * (.08 + .26 * hard)) * calm
  if (room > 0) { const s = Math.hypot((u - CRACK.u) * .75, (v - CRACK.v - (y - 20) * .16) * 2) - (.95 - .02 * (y - 18)); if (y > 16.5) d = Math.min(d, Math.max(s, y - 27)) // the crack the day comes in by
    for (const [pu, pv, py, r, l] of DRIPS) { const t = (py - y) / l, o = Math.hypot(u - pu, v - pv); if (o > 1.6) continue; const R = r * (t < 0 ? 1.15 : t > 1 ? 0 : Math.pow(1 - t, .7)) + (noise3(u * 2.2, y * 1.4, v * 2.2) - .5) * .12, q = t > 1 ? Math.hypot(o, (t - 1) * Math.abs(l)) : (o - R) * .85; d = Math.max(d, -q) } }
  return h > 1.2 ? Math.max(d, -h) : Math.max(d, floorAt(u, v) - y)
}
/** Two leaning slabs and what broke off them, on both sides of the way in: [planes as nu, ny, nv, d] about a middle. They give the bank in the wood a face one sees. */
const SLABS: { c: [number, number, number]; cuts: [number, number, number, number][] }[] = [
  { c: [212.8, 13.0, 4.0], cuts: [[-1, .22, -.05, 3.3], [1, .3, 0, 5], [-.1, .1, -1, 2.55], [.15, .3, 1, 3.4], [-.25, 1, -.12, 4.0], [.45, 1, .5, 4.3], [-.8, .5, .7, 3.7]] },
  { c: [213.2, 12.6, -3.85], cuts: [[-1, .16, .16, 3.5], [1, .35, 0, 5], [.05, -.13, 1, 2.35], [.1, .35, -1, 3.2], [-.3, 1, .25, 3.6], [-.7, .75, -.6, 3.7]] },
  { c: [209.6, 8.9, 6.9], cuts: [[-1, .3, .2, 1.5], [1, .2, 0, 3], [0, .1, -1, 1.5], [.1, .3, 1, 1.7], [-.2, 1, .25, 1.35], [-.7, .8, -.5, 1.4]] },
  { c: [210.2, 9.2, -7.4], cuts: [[-1, .35, -.2, 1.6], [1, .2, 0, 3], [0, .15, 1, 1.4], [.1, .3, -1, 1.9], [-.15, 1, -.25, 1.2], [-.6, .8, .6, 1.5]] },
]
/** Metres to those slabs, below nought within. */
export function slabs(u: number, y: number, v: number) {
  if (u > 222 || u < 204 || Math.abs(v) > 12) return 9; let best = 9
  for (const s of SLABS) { let d = -9; const a = u - s.c[0], b = y - s.c[1], c = v - s.c[2]; if (Math.hypot(a, b, c) > 9) continue; for (const [x, h, z, m] of s.cuts) { const l = Math.hypot(x, h, z), q = (x * a + h * b + z * c) / l - m; d = d > q + .18 ? d : q > d + .18 ? q : Math.max(d, q) + .25 * Math.pow(Math.max(0, 1 - Math.abs(d - q) / .18), 2) * .18 } best = Math.min(best, d) }
  return best > 1 ? best : best + (noise3(u * .5, y * .4 + 3, v * .5) - .5) * .5 + (noise3(u * 1.7, y * 1.1, v * 1.7) - .5) * .16
}
/** The same way in for the shaders, near the two mouths only and without its roughness: ground and mountain leave it out there, a hand wider than the walls are drawn. p in world metres. */
export const cutGlsl = /* glsl */`bool cleft(vec2 q, float y, float h, float H, float lean, float mid, float w){ if (h > H || h < -1.2) return false; float o = q.y - mid - lean * max(0., h), s = o < 0. ? -1. : 1., k = clamp(h / H, 0., 1.); return abs(o) < w * (1. - .58 * smoothstep(.2, 1., k)) * sqrt(max(0., 1. - pow(k, 5.))) + .16 * sin(y * 1.9 + s * 2. + q.x * .5) + .10 * sin(y * 4.3 + s * 3.1 - q.x * .9) + .05 * sin(y * 9.7 + s) + .05; }
bool cutThrough(vec3 p){ vec2 q = vec2(dot(p.xz, vec2(${DIR[0].toFixed(6)}, ${DIR[1].toFixed(6)})), dot(p.xz, vec2(${(-DIR[1]).toFixed(6)}, ${DIR[0].toFixed(6)}))); if (abs(q.y - 3.) > 9.) return false;
  if (q.x > 207.5 && q.x < 222.) { float t = clamp((q.x - 208.) / 11., 0., 1.), f = mix(8.5, 9.35, t), h = p.y - f, H = mix(9., 5.4, smoothstep(.5, 1., t)); return cleft(q, p.y, h, H, .13, 0., mix(1.5, 1.1, t)); }
  if (q.x > 300. && q.x < 317.5) { float t = clamp((q.x - 304.) / 11., 0., 1.), h = p.y - mix(12.4, 11.2, t), H = mix(5.6, 7.6, t); return cleft(q, p.y, h, H, -.10, 6., mix(1.9, 2.7, t)); }
  return false; }`
/** How much of the day gets in: 1 outside. `h`: the ground above. In gi.ts, for everything that takes light. */
export const dayGlsl = /* glsl */`float underRock(vec3 p, float h, out float day){ day = 1.; vec2 q = vec2(dot(p.xz, vec2(${DIR[0].toFixed(6)}, ${DIR[1].toFixed(6)})), dot(p.xz, vec2(${(-DIR[1]).toFixed(6)}, ${DIR[0].toFixed(6)}))); if (q.x < 209. || q.x > 312. || abs(q.y - 2.5) > 10.) return 0.;
  vec3 e = (vec3(q.x, p.y, q.y) - vec3(${CRACK.u}, 15.5, ${CRACK.v - .4})) / vec3(3.4, 6., 3.); day = min(1., exp(-max(q.x - 214., 0.) / 4.6) + .9 * exp(-max(309. - q.x, 0.) / 6.5) + .7 * exp(-dot(e, e))); return smoothstep(.4, 2.4, h - p.y); }`
