/**
 * Loose stones: eight of them, each with an outline of its own, used everywhere from a fist to a table. None is one cut solid:
 * each is one to three broken masses, its faces bowed or hollow and nowhere whole, some with a step or a crack;
 * edges are worn wide on top, where weather and feet go, and tight below.
 */
import { clamp, rng, smooth } from '../maths.ts'
import type { Cut, V3 } from './solid.ts'
import { noise3 } from './noise.ts'

/** One broken mass: middle, half sizes, turn, how it leans in x and z, how much it narrows upwards, and planes that took a corner off (direction, distance as a share of the size). */
interface Lump { c: V3; h: V3; yaw?: number; lean?: [number, number]; taper?: number; off?: [number, number, number, number][] }
interface Kind { lumps: Lump[]; /** a crack: direction across it, distance, how deep it opens */ crack?: [number, number, number, number]; /** a bed that has come away above this height on the side it looks to, and how far back */ step?: [y: number, x: number, z: number, back: number]; round: number }
const KINDS: Kind[] = [
  // a long loaf, one end broken off short
  { round: 1, lumps: [{ c: [-.12, -.08, 0], h: [.84, .62, .62], lean: [.10, .05], taper: .22, off: [[.8, .5, .3, .74], [-.6, .7, -.4, .80]] }, { c: [.62, -.30, .16], h: [.36, .40, .46], yaw: .5, taper: .25, off: [[.6, .8, 0, .7]] }], step: [.16, .3, 1, .13] },
  // upright, with a shoulder half way
  { round: .8, lumps: [{ c: [-.18, .06, -.04], h: [.54, .92, .58], yaw: .3, lean: [.12, -.06], taper: .26, off: [[.6, .7, .4, .72], [-.7, .6, .3, .84]] }, { c: [.44, -.36, .12], h: [.48, .52, .56], yaw: -.35, taper: .18, off: [[.5, .8, .4, .74]] }] },
  // a slab that lies on its bed, the upper bed gone from half of it
  { round: .75, lumps: [{ c: [0, -.22, 0], h: [.94, .36, .74], yaw: .1, lean: [.10, .06], taper: .12, off: [[.7, .2, .7, .82], [-.8, .1, -.6, .84]] }, { c: [-.30, .16, -.10], h: [.56, .24, .54], yaw: .3, lean: [.14, .02], taper: .3, off: [[.8, .3, .5, .72]] }] },
  // cracked through, one half sunk a little
  { round: .9, lumps: [{ c: [-.34, .0, 0], h: [.58, .72, .66], yaw: .12, lean: [-.08, .05], taper: .2, off: [[-.7, .6, .4, .76]] }, { c: [.42, -.14, .06], h: [.54, .62, .60], yaw: -.1, lean: [.13, .03], taper: .22, off: [[.7, .6, -.4, .74], [.3, .7, .7, .82]] }], crack: [1, .12, .22, .15] },
  // a nose that hangs over on one side
  { round: 1, lumps: [{ c: [.02, .02, 0], h: [.76, .60, .60], lean: [.34, .06], taper: .08, off: [[-.8, .6, .1, .68], [.5, .8, .5, .80], [.9, -.6, .2, .74]] }, { c: [-.40, -.42, .10], h: [.50, .36, .52], yaw: .6, taper: .2 }] },
  // stout and square, one corner fallen
  { round: .7, lumps: [{ c: [0, -.04, 0], h: [.74, .66, .68], yaw: .25, lean: [.05, -.09], taper: .14, off: [[.7, .55, .6, .62], [-.6, .75, -.5, .84], [-.5, .1, .85, .88]] }, { c: [.50, -.46, .48], h: [.34, .28, .30], yaw: .9, taper: .2 }], step: [.10, -1, .3, .10] },
  // worn by water, with one old break
  { round: 2.1, lumps: [{ c: [0, -.06, 0], h: [.88, .56, .70], lean: [.07, .03], taper: .30, off: [[.55, .75, -.4, .70], [-.8, .4, .4, .78], [.5, .3, .8, .80]] }] },
  // two humps with a saddle between
  { round: 1.1, lumps: [{ c: [-.42, .02, -.06], h: [.50, .66, .56], yaw: .5, lean: [-.10, .08], taper: .30, off: [[.2, .8, .6, .78]] }, { c: [.40, -.16, .10], h: [.56, .54, .58], yaw: -.3, lean: [.12, .04], taper: .28, off: [[.7, .6, -.3, .74]] }] },
]
export const LOOSE = KINDS.length
/** Rounded where two meet: `k` is how wide. */
const most = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * .25 }
interface Lumped { l: Lump; c: number; s: number; off: V3[]; far: number[] }
/** How far outside the stone a place lies, about. */
function solid(kind: Kind, seed: number, flat: number) {
  const r = rng(seed), L: Lumped[] = kind.lumps.map(l => ({ l, c: Math.cos(l.yaw ?? 0), s: Math.sin(l.yaw ?? 0), off: (l.off ?? []).map(([x, y, z]) => { const n = Math.hypot(x, y, z); return [x / n, y / n, z / n] as V3 }), far: (l.off ?? []).map(([x, y, z, k]) => { const n = Math.hypot(x, y, z); return (Math.abs(x) * l.h[0] + Math.abs(y) * l.h[1] + Math.abs(z) * l.h[2]) / n * k }) }))
  // every mass is broken all round: low planes at angles to one another, none of them large, so no side stays one face
  for (const q of L) for (let i = 0; i < 11; i++) { const a = i * 2.4 + r() * .9, y = -.35 + 1.25 * ((i * .618 + r() * .25) % 1), c = Math.sqrt(Math.max(.05, 1 - y * y)), n: V3 = [Math.cos(a) * c, y, Math.sin(a) * c], w = Math.hypot(...n), h = q.l.h; q.off.push(n.map(v => v / w) as V3); q.far.push(Math.pow(Math.pow(Math.abs(n[0] / w) * h[0], 1.35) + Math.pow(Math.abs(n[1] / w) * h[1], 1.35) + Math.pow(Math.abs(n[2] / w) * h[2], 1.35), 1 / 1.35) * (.80 + .17 * r())) }
  const ox = seed * 3.7 % 90, oz = seed * 7.1 % 90
  return (x: number, Y: number, z: number) => {
    const y = Y / flat * .8, worn = (.02 + .07 * smooth(-.25, .55, y) * (.45 + 1.1 * noise3(x * 1.7 + ox, y * 1.7, z * 1.7 + oz))) * kind.round; let d = 9, two = 9
    for (const { l, c, s, off, far } of L) { let px = x - l.c[0], pz = z - l.c[2]; const py = y - l.c[1]; px -= (l.lean?.[0] ?? 0) * py; pz -= (l.lean?.[1] ?? 0) * py; const u = px * c - pz * s, v = px * s + pz * c, t = (l.taper ?? 0) * (py + l.h[1]) * .5, k = Math.max(.03, worn)
      // sides that lean each their own way, a top that slopes
      let a = most(Math.abs(u) - l.h[0] + t * (u > 0 ? 1.3 : .7), Math.abs(v) - l.h[2] + t * (v > 0 ? .8 : 1.2), k); a = most(a, py > 0 ? py - l.h[1] + .10 * u - .07 * v : -py - l.h[1], k); for (let i = 0; i < off.length; i++) a = most(a, u * off[i][0] + py * off[i][1] + v * off[i][2] - far[i], k * .8)
      if (a < d) { two = d; d = a } else if (a < two) two = a }
    if (two < 9) { const h = Math.max(.05 - Math.abs(two - d), 0) / .05; d -= h * h * .0125 } // where two masses meet the corner stays nearly sharp
    // no face is whole: it bows and hollows, a bed has come away. Nothing finer than the mesh can carry: hairlines and grain are the shader's
    d += (noise3(x * 1.25 + ox, y * 1.4, z * 1.25 + oz) - .5) * .09 + (noise3(x * 3.1 + oz, y * 3.6 + 9, z * 3.1 + ox) - .5) * .05
    if (kind.step) { const [h, sx, sz, back] = kind.step, w = (noise3(x * 2 + 5, 3, z * 2 + ox) - .5) * .16; d += back * smooth(-.05, .05, y - h - w) * smooth(-.25, .10, x * sx + z * sz + w) }
    if (kind.crack) { const [nx, nz, at, deep] = kind.crack, g = x * nx + z * nz - at + (noise3(x * .5, y * 2.3 + 7, z * 1.9 + ox) - .5) * .30; d += deep * Math.exp(-(g * g) / .0045) * smooth(-.55, .05, y) }
    return d
  }
}
export interface Loose { P: number[]; N: number[]; I: number[]; /** 1 where water would stand: level places and hollows */ wet: number[]; /** how open the place is, 0..1 */ open: number[] }
/** About 2 wide and 2 × `flat` high round its middle; `n` points along each side of the cube it is spun from. */
export function loose(kind: number, seed: number, flat: number, n: number): Loose {
  const f = solid(KINDS[kind % LOOSE], seed, flat), o: Loose = { P: [], N: [], I: [], wet: [], open: [] }, id = new Map<number, number>(), E = n > 9 ? .05 : n > 6 ? .07 : .1
  const put = (i: number, j: number, k: number) => { const key = (i * 40 + j) * 40 + k; let v = id.get(key); if (v !== undefined) return v
    const w = (q: number) => Math.tan((q / n * 2 - 1) * .7854); let dx = w(i), dy = w(j), dz = w(k); const l = Math.hypot(dx, dy, dz); dx /= l; dy = dy / l * flat; dz /= l
    let a = .12, b = .3; for (let u = 1.6; u > .1; u -= .15) if (f(dx * u, dy * u, dz * u) < 0) { a = u; b = u + .15; break } for (let q = 0; q < 6; q++) { const m = (a + b) / 2; if (f(dx * m, dy * m, dz * m) < 0) a = m; else b = m }
    const x = dx * a, y = dy * a, z = dz * a, g0 = f(x, y, z); let nx = f(x + E, y, z) - g0, ny = f(x, y + E, z) - g0, nz = f(x, y, z + E) - g0; const q = Math.hypot(nx, ny, nz) || 1; nx /= q; ny /= q; nz /= q
    // looking out a little way: stone still near there means a hollow or the foot of a step
    const R = .16, near = f(x + nx * R, y + ny * R, z + nz * R) - g0, hollow = clamp(1 - near / (R * .9), 0, 1), back = f(x + nx * .3, y + ny * .3 + .05, z + nz * .3) - g0
    id.set(key, v = o.P.length / 3); o.P.push(x, y, z); o.N.push(nx, ny, nz); o.wet.push(clamp(smooth(.55, .95, ny) * .55 + hollow * smooth(.1, .6, ny) * 1.3 - .35 * smooth(.02, -.12, near - R), 0, 1)); o.open.push(clamp(.25 + .75 * Math.min(near / R, back / .3), .2, 1)); return v }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { const w = (p: number, q: number) => (o.P[p * 3] - o.P[q * 3]) ** 2 + (o.P[p * 3 + 1] - o.P[q * 3 + 1]) ** 2 + (o.P[p * 3 + 2] - o.P[q * 3 + 2]) ** 2; w(a, d) < w(b, c) ? flip ? o.I.push(a, d, b, a, c, d) : o.I.push(a, b, d, a, d, c) : flip ? o.I.push(a, c, b, b, c, d) : o.I.push(a, b, c, b, d, c) }
  for (const e of [0, 1]) { const K = e * n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { quad(put(K, i, j), put(K, i + 1, j), put(K, i, j + 1), put(K, i + 1, j + 1), !e); quad(put(i, K, j), put(i, K, j + 1), put(i + 1, K, j), put(i + 1, K, j + 1), !e); quad(put(i, j, K), put(i + 1, j, K), put(i, j + 1, K), put(i + 1, j + 1, K), !e) } }
  return o
}

/** A loose stone among the stones of the kit: its cuts only lie tight around it, its skin comes from the shape itself (weather.ts asks `ray`). Survives being sent to a worker. */
export interface Spun { kind: number; at: V3; /** half sizes */ half: V3; yaw: number }
export type SpunCuts = Cut[] & { spun?: Spun }
const T = 22, turned = new Map<number, Loose & { ray: Float32Array }>(), WAY: V3[] = []; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) { const l = Math.hypot(x, y, z); WAY.push([x / l, y / l, z / l]) }
/** Each shape is worked out once, on a cube of T × T places a side; everything else reads from that. */
function shape(kind: number) { let s = turned.get(kind); if (s) return s; const m = loose(kind, 601 + kind * 16, .8, T), ray = new Float32Array(6 * (T + 1) * (T + 1) * 2), at = new Map<string, number>()
  for (let v = 0; v < m.P.length / 3; v++) { const x = m.P[v * 3], y = m.P[v * 3 + 1] / .8, z = m.P[v * 3 + 2], q = Math.max(Math.abs(x), Math.abs(y), Math.abs(z)); at.set([x, y, z].map(c => Math.round((Math.atan(c / q) / .7854 + 1) / 2 * T)).join(), v) }
  for (let f = 0; f < 6; f++) for (let i = 0; i <= T; i++) for (let j = 0; j <= T; j++) { const e = f & 1 ? T : 0, a = f >> 1, v = at.get((a === 0 ? [e, i, j] : a === 1 ? [i, e, j] : [i, j, e]).join())!, k = ((f * (T + 1) + i) * (T + 1) + j) * 2; ray[k] = Math.hypot(m.P[v * 3], m.P[v * 3 + 1] / .8, m.P[v * 3 + 2]); ray[k + 1] = m.wet[v] }
  turned.set(kind, s = { ...m, ray }); return s }
/** After `ray`: 1 where water would stand. */
export let standing = 0
/** From the middle of the stone to its skin, in a direction of the world. */
export function ray(q: Spun, dx: number, dy: number, dz: number) {
  const c = Math.cos(q.yaw), s = Math.sin(q.yaw), x = (dx * c - dz * s) / q.half[0], y = dy / q.half[1], z = (dx * s + dz * c) / q.half[2], l = Math.hypot(x, y, z) || 1, X = Math.abs(x), Y = Math.abs(y), Z = Math.abs(z), a = X >= Y && X >= Z ? 0 : Y >= Z ? 1 : 2, m = a === 0 ? X : a === 1 ? Y : Z, w = (v: number) => (Math.atan(v / m) / .7854 + 1) / 2 * T
  const u = w(a === 0 ? y : x), v = w(a === 2 ? y : z), i = clamp(Math.floor(u), 0, T - 1), j = clamp(Math.floor(v), 0, T - 1), f = a * 2 + +((a === 0 ? x : a === 1 ? y : z) > 0), R = shape(q.kind).ray, k = ((f * (T + 1) + i) * (T + 1) + j) * 2, p = u - i, o = v - j, e = (n: number) => (R[k + n] * (1 - p) + R[k + (T + 1) * 2 + n] * p) * (1 - o) + (R[k + 2 + n] * (1 - p) + R[k + (T + 1) * 2 + 2 + n] * p) * o
  standing = e(1); return e(0) / l
}
const exact = new Map<number, ReturnType<typeof solid>>()
/** The skin at arm's length, worked out from the shape itself: moves `r` to the true skin and gives the normal there. */
export function fine(q: Spun, dx: number, dy: number, dz: number, r: number): [number, number, number, number] {
  let f = exact.get(q.kind); if (!f) exact.set(q.kind, f = solid(KINDS[q.kind], 601 + q.kind * 16, .8)); const c = Math.cos(q.yaw), s = Math.sin(q.yaw), x = (dx * c - dz * s) / q.half[0], y = dy / q.half[1] * .8, z = (dx * s + dz * c) / q.half[2], l = Math.hypot(x, y, z), g = .07 / l
  let a = Math.max(.02, r - g), b = r + g; if (f(x * a, y * a, z * a) < 0 && f(x * b, y * b, z * b) > 0) { for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (f(x * m, y * m, z * m) < 0) a = m; else b = m } r = (a + b) / 2 }
  const X = x * r, Y = y * r, Z = z * r, E = .05, o = f(X, Y, Z), u = (f(X + E, Y, Z) - o) / q.half[0], v = (f(X, Y + E, Z) - o) / q.half[1] * .8, w = (f(X, Y, Z + E) - o) / q.half[2], n = Math.hypot(u, v, w) || 1; return [r, (u * c + w * s) / n, v / n, (w * c - u * s) / n]
}
/** `half`: half sizes; the stone fills them roughly. */
export function spin(kind: number, at: V3, half: V3, yaw: number): SpunCuts {
  const P = shape(kind).P, c = Math.cos(yaw), s = Math.sin(yaw), far = WAY.map(() => 0); for (let i = 0; i < P.length; i += 3) { const u = P[i] * half[0], y = P[i + 1] / .8 * half[1], v = P[i + 2] * half[2], x = u * c + v * s, z = v * c - u * s; for (let k = 0; k < WAY.length; k++) far[k] = Math.max(far[k], WAY[k][0] * x + WAY[k][1] * y + WAY[k][2] * z) }
  const cuts: SpunCuts = WAY.map((n, k) => ({ n, d: far[k] + n[0] * at[0] + n[1] * at[1] + n[2] * at[2] })); cuts.spun = { kind, at, half, yaw }; return cuts
}
