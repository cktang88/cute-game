/** The white cliffs of the Saltings. The ground's grid can only slope, so the bake makes one hard step (tools/wide.mjs) and this wall stands before it: flutes and buttresses, beds of flint, a buff cap under the turf, fallen blocks at the foot. The turf runs on over the step to a lip of its own. */
import { seeThrough } from '../../critters/veil.ts'
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { ATMOS_GLSL } from '../atmos.ts'
import { clamp, fbm, lerp, noise, rng, smooth, type V2 } from '../maths.ts'
import { shadowProxy } from '../sun.ts'
import { detailUniform } from '../terrain.ts'
import { WIDE_SIZE } from '../lands.ts'
import { CHALK, CHALK_LEN, chalkAt, chalkEnds } from './plan.ts'
import { wideHeight } from './ground.ts'
import { wideColour } from './look.ts'
import { LOOSE, type Loose, loose } from '../rock/loose.ts'

/** The wall stands this far before the line, so the step in the ground is always behind it. */
const OUT = 2.7, INNER = -6.4, STEP = -3.8 /* the turf starts so far inland, and begins to rise over the step here */
const lines = CHALK.map((_, i) => { const a = CHALK[Math.max(0, i - 2)], b = CHALK[Math.min(CHALK_LEN, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] as V2 })
const along = (s: number) => { const i = clamp(Math.floor(s), 0, CHALK_LEN - 1), t = s - i, a = CHALK[i], b = CHALK[i + 1], m = lines[i], n = lines[i + 1], nx = lerp(m[0], n[0], t), nz = lerp(m[1], n[1], t), l = Math.hypot(nx, nz); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), nx / l, nz / l] as const }
let tops: Float32Array | null = null
/** The edge is no arc: it has sagged where the face came down, and between those places it stands in heads of unequal height. */
const brink = (s: number) => { let d = 0; for (const [c, w] of FALLS) { const q = Math.abs(s - c) / w; d = Math.max(d, smooth(0.95, 0.45, q + (noise(s * 0.8, c) - 0.5) * 0.25)) } const n = noise(s * 0.085, 12); return (-1.7 * d + (0.75 * smooth(0.52, 0.62, n) - 0.55 * smooth(0.46, 0.38, n)) * (1 - d)) * smooth(6, 16, Math.min(s, CHALK_LEN - s)) * CLEAR.reduce((m, [c, w]) => m * smooth(w, w + 2.5, Math.abs(s - c)), 1) }
/** Height of the turf at the edge. */
function topAt(s: number) {
  if (!tops) { const raw = CHALK.map((_, i) => { const [x, z, nx, nz] = along(i); return wideHeight(x + nx * -4.6, z + nz * -4.6) }); tops = Float32Array.from(raw, (_, i) => { let a = 0, w = 0; for (let k = -3; k <= 3; k++) { const v = raw[i + k]; if (v !== undefined) { a += v * (4 - Math.abs(k)); w += 4 - Math.abs(k) } } return a / w }) }
  const i = clamp(Math.floor(s), 0, CHALK_LEN - 1); return lerp(tops[i], tops[i + 1], s - i) + brink(s) - 1.8 * (1 - smooth(0, 10, Math.min(s, CHALK_LEN - s))) // the ends dive under the turf
}
/** Which way the beds lie: they dip a little to the east. */
const bedAt = (s: number, y: number) => (y + s * 0.02 + (noise(s * 0.05, 7) - 0.5) * 1.1) / 2.5
/** Straight planes that meet in upright edges, as jointed chalk breaks: a line from one random knot to the next. */
function edges(s: number, w: number, seed: number) { const u = s / w, i = Math.floor(u), k = (j: number) => { const v = Math.sin(j * 127.1 + seed * 311.7) * 43758.5; return v - Math.floor(v) }, a = i + 0.25 + 0.5 * k(i), l = u < a ? i - 1 : i, A = l + 0.25 + 0.5 * k(l), B = l + 1.25 + 0.5 * k(l + 1); return lerp(k(l + 50), k(l + 51), (u - A) / (B - A)) - 0.5 }
/** How far the face stands out at a place, and how much light a crease there loses. */
function relief(s: number, y: number, seed: number, o: number[]) {
  const big = (fbm(s * 0.06 + seed, y * 0.02, 2) - 0.5) * 2 + edges(s + (noise(y * 0.07, seed) - 0.5) * 3, 5.6, seed) * 3.3 + edges(s * 1.02 + y * 0.09, 2.1, seed + 9) * 1.05, wob = (noise(s * 0.09 + 5, y * 0.11 + seed) - 0.5) * 1.5
  // gullies that rain has cut from top to bottom, and finer flutes between them
  const g = 1 - Math.abs(2 * noise((s + wob * 1.4) * 0.17 + seed * 3, 0.5 + y * 0.012) - 1), gully = smooth(0.88, 0.99, g), f = 1 - Math.abs(2 * noise((s + wob) * 0.62 + 40, y * 0.05 + seed) - 1), flute = smooth(0.8, 0.98, f)
  // where a slab has lately come away the face is flat, sharp-edged and set back
  const b = bedAt(s, y), r = b - Math.floor(b), tall = b * 0.42 + noise(s * 0.11, 31) * 1.4, k = Math.floor(tall), cell = Math.floor((s + 3 * noise(k * 3.7, 2) + (noise(y * 0.5, s * 0.2) - 0.5) * 0.7) / 3.4), slab = noise(cell * 1.7 + 0.5, k * 1.3 + seed + 0.5), fresh = smooth(0.52, 0.6, noise(s * 0.07 + 9, y * 0.09 + seed)), step = (slab - 0.5) * 1.5 * (0.25 + 0.75 * fresh)
  const ledge = smooth(0, 0.1, r) * smooth(1, 0.72, r) * 0.17 * smooth(0.35, 0.7, noise(s * 0.16, Math.floor(b) * 5.3))
  o[0] = big + step + ledge - gully * (0.7 + 1.5 * noise(s * 0.05, 13)) - flute * 0.3 * (1 - fresh * 0.7) + (noise(s * 1.9, y * 1.7) - 0.5) * 0.2; o[1] = clamp(1 - gully * 0.6 - flute * 0.18 - (1 - smooth(0, 0.12, r)) * 0.1, 0, 1)
}
interface Part { P: number[]; A: number[]; I: number[]; /** where on the hill the turf takes its colour, if not from right under it */ T?: number[]; /** a normal to lean to, and how far */ N?: Float32Array }
const part = (): Part => ({ P: [], A: [], I: [] })
const mesh = (p: Part) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.P, 3)); g.setAttribute('aChalk', new THREE.Float32BufferAttribute(p.A, 4)); g.setAttribute('aHill', new THREE.Float32BufferAttribute(p.T ?? Array.from({ length: p.P.length / 3 * 2 }, (_, i) => p.P[(i >> 1) * 3 + (i & 1) * 2]), 2)); g.setIndex(p.I); g.computeVertexNormals(); if (p.N) { const a = g.attributes.normal.array as Float32Array; for (let i = 0, k = 0; i < a.length; i += 3, k += 4) { const w = p.N[k + 3]; if (!w) continue; const x = lerp(a[i], p.N[k], w), y = lerp(a[i + 1], p.N[k + 1], w), z = lerp(a[i + 2], p.N[k + 2], w), l = Math.hypot(x, y, z) || 1; a[i] = x / l; a[i + 1] = y / l; a[i + 2] = z / l } } return g }

/** The face is a few great masses, as jointed chalk leaves them: each a leaning front between two broken sides, many with the top gone so that a shoulder slopes back. `s` counts points of the line, about U metres each. */
interface Mass { c: number; w: number; o: number; l: number; r: number; lean: number; tilt: number; cut: number; back: number; id: number }
const U = 1.65, masses: Mass[] = (() => { const R = rng(4107), out: Mass[] = []; let id = 0
  for (let c = -6; c < CHALK_LEN + 8; c += 4.5 + 9.5 * R() ** 1.4) { const big = R(), w = 0.7 + 3.2 * R() ** 1.6; out.push({ c, w, o: 0.9 + 4 * big, l: 0.5 + 1.7 * R(), r: 0.5 + 1.7 * R(), lean: 0.035 + 0.06 * R(), tilt: (R() - 0.5) * 0.3, cut: R() < 0.3 ? 1.5 : 0.35 + 0.45 * R(), back: 0.8 + 1.4 * R(), id: id++ })
    // and a lesser one leaning on its side, broken off lower
    if (R() < 0.75) out.push({ c: c + (R() < 0.5 ? -1 : 1) * (w + 0.8 + 1.4 * R()), w: 0.4 + 0.7 * R(), o: 0.9 + 1.9 * R() * big + 0.6 * R(), l: 0.6 + 1.6 * R(), r: 0.6 + 1.6 * R(), lean: 0.05 + 0.07 * R(), tilt: (R() - 0.5) * 0.5, cut: 0.18 + 0.6 * R(), back: 0.7 + 1.2 * R(), id: id++ }) }
  return out })()
/** Where the face came down of late: middle, half its width, how high the heap at its foot stands. */
const FALLS = [[37, 4.6, 5.2], [83, 5.6, 6], [117, 3.4, 4], [166, 4, 4.6], [205, 3, 3.6], [237, 4.8, 5.4]] as const
/** Where the baskets hang (lift.ts) the face keeps clear of them. */
const CLEAR = [[19, 4.9], [149, 6.2]] as const
const near = masses.length ? Array.from({ length: Math.ceil(CHALK_LEN) + 2 }, (_, s) => masses.filter(m => Math.abs(m.c - s) < m.w + 10)) : []
/** Two beds of flint, nearly level, with a slow wave in them; the shader draws the same two. */
const flintAt = (x: number, z: number, k: number) => { const u = (x + z) * 0.4; return 8.6 + 1.1 * Math.sin(u * 0.07) + 0.35 * Math.sin(u * 0.23) + k * (8 + 0.6 * Math.sin(u * 0.09 + 1)) }
const heap = (s: number, d: number) => { let h = 0; for (const [c, w, tall] of FALLS) h = Math.max(h, tall - Math.abs(s - c) / w * tall * 0.72 - Math.max(0, d - OUT) / 1.45 + (noise(s * 0.9, d * 0.7) - 0.5) * 0.9); return h }
const footAt = (s: number) => { const [x, z, nx, nz] = along(s); return Math.min(wideHeight(x + nx * (OUT + 1.5), z + nz * (OUT + 1.5)), 5) }
/** One bed's slabs, each a little before or behind the next; the step between two takes a hand's breadth, so that it stays a clean slanting edge on the grid. */
const slab = (s: number, bed: number, id: number) => { const u = s * 0.34 + noise(bed * 3.3, id * 1.7) * 4, i = Math.floor(u), v = (j: number) => noise(j * 5.3 + 0.5, bed * 4.7 + 0.5) - 0.5; return lerp(v(i), v(i + 1), smooth(0.82, 1, u - i)) }
/** How far out the hill's own step still stands at a height: its grid is coarse and bulges past the line here and there, and the face has to be in front of it. */
const steps = new Map<number, Float32Array>()
function hillAt(s: number, y: number) {
  const one = (i: number) => { let p = steps.get(i); if (!p) { const [x, z, nx, nz] = along(i / 2); steps.set(i, p = Float32Array.from({ length: 15 }, (_, k) => { let h = -99; for (const u of [-0.8, 0, 0.8]) h = Math.max(h, wideHeight(x + nx * k * 0.5 - nz * u, z + nz * k * 0.5 + nx * u)); return h })) }
    for (let k = 13; k >= 0; k--) if (p[k] > y) return (k + clamp((p[k] - y) / Math.max(0.1, p[k] - p[k + 1]), 0, 1)) * 0.5 + 0.7; return 0 }
  const i = clamp(Math.floor(s * 2), 0, CHALK_LEN * 2 - 1); return lerp(one(i), one(i + 1), s * 2 - i)
}
/** The Sea Cave (explore/places/crabcave.ts) has walls of its own: inside it the face steps back, or it would bury the pool and the ledge. */
const CAVE = { x: 319.5, z: 596.2, r: 9, y: 11 }
function caveAt(x: number, z: number, nx: number, nz: number, y: number) { const r = CAVE.r * Math.sqrt(1 - clamp(y / CAVE.y, 0, 1) ** 3.4), a = (CAVE.x - x) * nx + (CAVE.z - z) * nz, off = (CAVE.x - x) ** 2 + (CAVE.z - z) ** 2 - a * a; return off < r * r ? Math.max(-1, a - Math.sqrt(r * r - off)) : 99 }
/** How far before the line the face stands at a height. */
function faceAt(s: number, y: number, top: number, foot: number, /** only the great masses: what the light goes by */ plain = false) {
  const tall = Math.max(4, top - foot), k = clamp((y - foot) / tall, 0, 1), e = chalkEnds(s), ws = s + (noise(y * 0.16, 3) - 0.5) * 0.5
  let a = 0.15, id = -1, rim = 9
  for (const m of near[clamp(Math.round(s), 0, near.length - 1)]) { const q = ws - m.c - (k - 0.5) * m.tilt * 3, over = Math.abs(q) - m.w, d = m.o + m.tilt * clamp(q, -m.w, m.w) * U - Math.max(0, over) * U * (q < 0 ? m.l : m.r) + m.lean * (top - y) - Math.max(0, (k - m.cut) * tall) * m.back; if (d > a) { a = d; id = m.id; rim = Math.abs(over) * U } }
  const yb = y / 4.6 + (noise(s * 0.12, 21) - 0.5) * 0.8, yi = Math.floor(yb); for (const [c, w] of FALLS) { const q = Math.abs(s - c) / w + (noise(y * 0.35, c) - 0.5) * 0.35, f = smooth(1, 0.8, q); if (f) a = lerp(a, Math.min(a, 0.8 + 1.1 * lerp(slab(s * 1.5, yi, c), slab(s * 1.5, yi + 1, c), smooth(0.8, 1, yb - yi)) + 0.5 * (noise(s * 0.5, y * 0.12 + c) - 0.5)), f) }
  if (plain) return a
  // beds that stand a hand's breadth before or behind one another, corners knocked off, a face never quite flat
  const b = (y + (noise(s * 0.05, 7) - 0.5) * 2.6 + 1.6 * Math.sin(y * 0.41 + id)) / 5.4, bi = Math.floor(b), r = b - bi, some = smooth(0.4, 0.62, noise(s * 0.11 + 5, y * 0.09))
  a += (noise(id * 7.7 + 0.5, bi * 3.1 + 0.5) - 0.5) * 0.7 + lerp(slab(s, bi, id), slab(s, bi + 1, id), smooth(0.86, 1, r)) * 1.7 * some - 0.16 * smooth(0.05, 0, r) * some - 0.55 * smooth(0.5, 0.1, rim) * smooth(0.55, 0.62, noise(s * 0.4, y * 0.42)) + (noise(s * 0.2, y * 0.1) - 0.5) * 0.4 + (noise(s * 1.7, y * 1.3) - 0.5) * 0.1
  const [x, z, nx, nz] = along(s); for (const f of [0, 1]) a -= 0.16 * smooth(0.4, 0.1, Math.abs(y - flintAt(x + nx * 4, z + nz * 4, f)))
  let d = OUT + Math.max(-0.3, a * lerp(0.2, 1, e) - 1.0 * smooth(1.5, 0, Math.abs(y - foot - 0.9)) * smooth(0.35, 0.65, noise(s * 0.13, 3)))
  for (const [c, m] of CLEAR) d = Math.min(d, lerp(m, 20, smooth(1.8, 4.5, Math.abs(s - c))))
  if (y > foot + 0.6) { let h = 0; for (const v of [-2, -1, 0, 1, 2]) h += hillAt(s, Math.max(foot + 0.6, y + v * 0.9)) / 5; d = Math.max(d, h + 0.15) }
  for (const [c, w, h] of FALLS) { const g = h - Math.abs(s - c) / w * h * 0.72 - (y - foot) + (noise(s * 0.9, y * 0.9) - 0.5) * 1.5 + (noise(Math.floor(s * 1.4 + y * 0.6) * 3.7, Math.floor(y * 0.9 - s * 0.5) * 2.9) - 0.5) * 1.3; if (g > 0) d = Math.max(d, OUT + g * 1.45) }
  return y < CAVE.y ? Math.min(d, caveAt(x, z, nx, nz, y)) : d
}
/** Where the turf turns over the edge, and the height of the turf that runs on over the step. */
const lipAt = (s: number) => { const top = topAt(s); return Math.max(OUT - 0.2, faceAt(s, top - 1.3, top, footAt(s))) + 0.12 + (noise(s * 0.7, 6) - 0.5) * 0.3 }
/** The same from a table, for whoever asks many times a frame: how far out the turf reaches, and how much it sags. */
let rims: Float32Array | null = null
const rimAt = (s: number, k: 0 | 1) => { if (!rims) { rims = new Float32Array((CHALK_LEN * 5 + 2) * 2); for (let i = 0; i < rims.length / 2; i++) { rims[i * 2] = lipAt(i / 5); rims[i * 2 + 1] = brink(i / 5) } } const u = clamp(s * 5, 0, CHALK_LEN * 5), i = Math.floor(u) * 2; return lerp(rims[i + k], rims[i + 2 + k], u - i / 2) }
function capAt(s: number, d: number) { const [x, z, nx, nz] = along(s), g = (q: number, u = 0) => wideHeight(x + nx * q - nz * u, z + nz * q + nx * u), t = clamp((d - STEP) / 2.6, 0, 1); return Math.max(lerp(g(Math.min(d, STEP)) + 0.05, topAt(s) - rimAt(s, 1) * (1 - smooth(1, Math.max(2.6, rimAt(s, 0) - 1), d)), t), d < (rimAt(s, 1) < -0.1 ? 2 : 1) ? Math.max(g(d), g(d - 0.5), g(d + 0.4), g(d, 0.6), g(d, -0.6)) + 0.07 : -99) }

/** Towards both ends the turf over the step dives under the hill's own. */
const sink = (s: number, d: number, y: number) => { const k = 1 - smooth(3, 13, Math.min(s, CHALK_LEN - s)); if (!k) return y; const [x, z, nx, nz] = along(s), q = Math.min(d, -0.8); return lerp(y, Math.min(y, wideHeight(x + nx * q, z + nz * q) - 0.4), k) }

/** One stretch of the wall. aChalk: open sky 0..1, turf 0..1, metres below the edge, metres along. */
function wall(s0: number, s1: number, ds: number, dy: number, shrink = 0) {
  // columns stand on the corners of the masses, so that the corners are true
  const p = part(), hill: number[] = p.T = [], cols: number[] = []; { const n = Math.round((s1 - s0) / ds), fix = shrink ? [] : masses.flatMap(m => [m.c - m.w, m.c + m.w]).filter(f => f > s0 + ds && f < s1 - ds); for (let i = 0; i <= n; i++) { const s = lerp(s0, s1, i / n); if (!fix.some(f => Math.abs(f - s) < ds * 0.6)) cols.push(s) } for (const f of fix) cols.push(f - 0.05, f + 0.05); cols.sort((a, b) => a - b) }
  const n = cols.length, NY = Math.ceil(30 / dy), FLAT = 9, ROLL = [[-1.5, -0.03, 1], [-0.75, -0.12, 1], [-0.22, -0.34, 1], [0.04, -0.72, 0.8], [0, -1.15, 0.45]] as const, HEAD = FLAT + ROLL.length, rows = HEAD + NY, D = new Float32Array(n * NY)
  const info = cols.map((s, i) => { const top = topAt(s), foot = footAt(s), y0 = top - 1.5, h = (y0 - foot + 1.4) / (NY - 1); for (let r = 0; r < NY; r++) D[i * NY + r] = faceAt(s, y0 - r * h, top, foot); return { s, top, foot, y0, h } })
  if (shrink) { const E = D.slice(); for (let i = 0; i < n; i++) for (let r = 0; r < NY; r++) { let m = 99; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) m = Math.min(m, E[clamp(i + u, 0, n - 1) * NY + clamp(r + v, 0, NY - 1)]); D[i * NY + r] = m } } // what casts the shadow lies behind the face everywhere, or light and shade would tear
  const get = (i: number, r: number) => D[clamp(i, 0, n - 1) * NY + clamp(r, 0, NY - 1)]
  info.forEach(({ s, top, foot, y0, h }, i) => { const [X, Z, nx, nz] = along(s), tuck = 7 * (1 - smooth(0, 9, s)) + 7 * (1 - smooth(0, 9, CHALK_LEN - s)), x = X - nx * tuck, z = Z - nz * tuck /* both ends run into the hill */
    const put = (d: number, y: number, ao: number, turf: number, below: number) => { if (turf) y = sink(s, d, y); p.P.push(x + nx * (d - shrink), y, z + nz * (d - shrink)); const q = Math.min(d, INNER - 0.4); hill.push(x + nx * q, z + nz * q); p.A.push(ao, turf, below, s * U + d * 0.85 /* or the sides of the masses would show the pattern drawn out */) }
    const lip = lipAt(s), droop = 0.55 + 0.9 * noise(s * 0.33, 1)
    for (let c = 0; c < FLAT; c++) { const d = lerp(INNER, lip - 1.9, c / (FLAT - 1)); put(d, c ? capAt(s, d) : wideHeight(x + nx * d, z + nz * d) - 0.4, 1, 1, 0) }
    for (const [d, y, turf] of ROLL) put(lip + d, (d < -1 ? capAt(s, lip + d) : top) + y * droop, turf < 0.5 ? 0.8 : 1, turf, -y * droop)
    for (let r = 0; r < NY; r++) { const y = y0 - r * h, d = get(i, r); let a = 0; for (const [k, g] of [[1, 0.45], [2, 0.35], [5, 0.2]] as const) a += g * clamp(((get(i - k, r) + get(i + k, r)) / 2 - d) / (k * ds * U), -0.4, 1); a += 0.35 * clamp((get(i, r - 2) - d) / (2 * h), 0, 1); put(d, y, clamp(1.04 - a * 0.75, 0.25, 1) * lerp(0.55, 1, smooth(-0.2, 2.2, y - foot)), 0, top - y) } })
  if (!shrink) { p.N = new Float32Array(n * rows * 4); const F = new Float32Array(n * NY); info.forEach(({ s, top, foot, y0, h }, i) => { for (let r = 0; r < NY; r++) F[i * NY + r] = faceAt(s, y0 - r * h, top, foot, true) })
    info.forEach(({ s, h }, i) => { const [, , nx, nz] = along(s), a = i > 0 ? s - cols[i - 1] : 0, b = i < n - 1 ? cols[i + 1] - s : 0, l = a > b * 3 || !b ? i - 1 : i, r0 = b > a * 3 || !a ? i + 1 : i, L = l === i && r0 === i ? i - 1 : l, R = l === i && r0 === i ? i + 1 : r0 // at a corner each side keeps to its own face
      for (let r = 0; r < NY; r++) { const u = (F[R * NY + r] - F[L * NY + r]) / Math.max(.05, (cols[R] - cols[L]) * U), q = Math.max(0, r - 1), w = Math.min(NY - 1, r + 1), v = (F[i * NY + q] - F[i * NY + w]) / ((w - q) * h), k = 1 / Math.hypot(1, u, v), o = (i * rows + HEAD + r) * 4; p.N![o] = (nx - nz * u) * k; p.N![o + 1] = -v * k; p.N![o + 2] = (nz + nx * u) * k; p.N![o + 3] = .62 } }) }
  for (let i = 1; i < n; i++) for (let r = 1; r < rows; r++) { const a = (i - 1) * rows + r - 1, b = a + 1, c = a + rows, d = c + 1; p.I.push(a, b, c, c, b, d) }
  return p
}
/** The outline of a limb: seven planes round it, others in every bed, so that it breaks in edges and ledges. */
function prism(w: number, l: number, seed: number) {
  const u = l / 5.2 + 0.25 * Math.sin(w * 2 + seed), i = Math.floor(u), one = (b: number) => { let r = 1.25; for (let k = 0; k < 7; k++) { const h = (m: number) => { const v = Math.sin((k + 1) * 127.1 + b * 311.7 * m + seed * 74.7 * (m + 1)) * 43758.5; return v - Math.floor(v) }, a = (k + 0.6 * h(0) + 0.35 * (h(1) - 0.5)) / 7 * Math.PI * 2, c = Math.cos(w - a); if (c > 0.2) r = Math.min(r, (0.80 + 0.34 * h(0) + 0.20 * (h(1) - 0.5)) / c) } return r }
  return lerp(one(i), one(i + 1), smooth(0.88, 1, u - i))
}
/** The Needle's Eye: a buttress that walks out into the sea, and the stack it once reached. `path` with a radius at every point. */
function limb(path: readonly (readonly [number, number, number, number, number])[], seed: number, fine: number) {
  const p = part(), c = new THREE.CatmullRomCurve3(path.map(q => new THREE.Vector3(q[0], q[1], q[2]))), len = c.getLength(), n = Math.ceil(len / fine), m = Math.ceil(26 / fine), o = [0, 1], t = new THREE.Vector3(), q = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), flat = new THREE.Vector3(path.at(-1)![0] - path[0][0], 0, path.at(-1)![2] - path[0][2]); if (flat.lengthSq() < 9) flat.set(1, 0, 0.3); flat.normalize(); v.set(-flat.z, 0, flat.x)
  for (let i = 0; i <= n; i++) { const k = i / n, f = k * (path.length - 1), j = Math.min(path.length - 2, Math.floor(f)); c.getPoint(k, q); c.getTangent(k, t); u.crossVectors(v, t).normalize(); const r1 = lerp(path[j][3], path[j + 1][3], f - j), r2 = lerp(path[j][4], path[j + 1][4], f - j)
    for (let a = 0; a <= m; a++) { const w = a / m * Math.PI * 2, cu = Math.cos(w), cv = Math.sin(w), sq = prism(w, k * len, seed) // squarish, as chalk breaks
      let x = q.x + (u.x * cu * r1 + v.x * cv * r2) * sq, y = q.y + u.y * cu * r1 * sq, z = q.z + (u.z * cu * r1 + v.z * cv * r2) * sq; relief(x * 0.7 + z * 0.6 + seed, y, seed, o); const bed = Math.floor((y + 0.12 * x) / 2.9 + 0.3 * noise(x * 0.2, z * 0.2)), out = noise(bed * 3.7 + seed, w * 0.9) - 0.5, d = out * 1.5 * Math.min(1, r2 / 4) + o[0] * 0.3 * Math.min(1, r2 / 4) - 0.8 * smooth(1.4, 0, Math.abs(y - 0.9)); x += (u.x * cu + v.x * cv) * d; z += (u.z * cu + v.z * cv) * d; y += u.y * cu * d * 0.5
      const crown = smooth(0.6, 0.95, u.y * cu) * smooth(11, 14, y); p.P.push(x, y, z); p.A.push(o[1] * lerp(0.6, 1, smooth(0.8, 3, y)), crown, crown > 0.1 ? 0.2 : 4, w * (r1 + r2) / 2 + q.x) } }
  for (let i = 0; i < n; i++) for (let a = 0; a < m; a++) { const A = i * (m + 1) + a, B = A + 1, C = A + m + 1, D = C + 1; p.I.push(A, B, C, B, D, C) }
  return p
}
/** Blocks that came down, sharp ones on top and round ones in the wash. */
function blocks(ctx: Ctx, low: boolean) {
  const R = rng(815), p = part(), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler()
  const forms = new Map<string, Loose>(), form = (kind: number, n: number) => { const key = kind + ',' + n; let m = forms.get(key); if (!m) forms.set(key, m = loose(kind, 601 + kind * 16, .8, n)); return m }, N: number[] = []
  for (let k = 0; k < (low ? 260 : 900); k++) { const fell = k % 5 < 4, F = FALLS[k % FALLS.length], s = fell ? F[0] + (R() + R() - 1) * F[1] * 1.7 : R() * CHALK_LEN, drift = fell ? 1 : noise(s * 0.11, 3); if (drift < 0.3 + 0.36 * R() || chalkEnds(s) < 0.3 || CLEAR.some(c => Math.abs(c[0] - s) < 3)) continue
    const [x, z, nx, nz] = along(s), g0 = footAt(s), d = Math.max(fell ? OUT + 1 : 0, faceAt(s, g0 + (fell ? 3 * R() : 0.6), topAt(s), g0) - 0.2) + R() ** 2 * (fell ? 8 : 7) * drift, S = (0.14 + (fell ? 1.9 : 1.2) * R() ** 3.4 + 0.24 * R()) * (d > 10 ? 0.7 : 1), X = x + nx * d, Z = z + nz * d, up = heap(s, d), h = up > 0.15 ? Math.max(wideHeight(X, Z), g0 + up - 0.25) : wideHeight(X, Z), cuts = Array.from({ length: 10 }, () => { const c = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(); return [c, 0.38 + 0.30 * R()] as const }), b = p.P.length / 3, round = smooth(0.5, -0.3, h), m = form(k % LOOSE, low ? (S < 0.7 ? 2 : 4) : S < 0.35 ? 2 : S < 0.7 ? 4 : S < 1.2 ? 7 : 11); if (h < -0.8 || Math.hypot(X - CAVE.x, Z - CAVE.z) < CAVE.r + 0.8) continue; q.setFromEuler(e.set((R() - 0.5) * 0.5, R() * 6, (R() - 0.5) * 0.5)); const sx = S * (0.9 + 0.6 * R()), sy = S * (0.6 + 0.3 * R())
    for (let u = 0; u < m.P.length; u += 3) { v.set(m.P[u] * sx, m.P[u + 1] * sy * 1.25, m.P[u + 2] * S * 1.05).applyQuaternion(q); const y = h + S * (0.02 - 0.12 * round) + v.y; p.P.push(X + v.x, y, Z + v.z); p.A.push((smooth(-0.1, S * 0.8, y - h) * 0.6 + 0.4) * m.open[u / 3], 0, 6, X * 0.8 + Z * 0.6 + v.x); v.set(m.N[u] / sx, m.N[u + 1] / (sy * 1.25), m.N[u + 2] / (S * 1.05)).normalize().applyQuaternion(q); N.push(v.x, v.y, v.z, 1) }
    for (const j of m.I) p.I.push(j + b); if (S > 0.5) ctx.spaces.world.colliders.add({ kind: 'circle', x: X, z: Z, r: S * 0.95, y0: h - 1, y1: h + S * 0.75 }) }
  p.N = Float32Array.from(N); return p
}
const FRAG = /* glsl */`
uniform sampler2DArray uDetail; uniform sampler2D uGroundTex; varying vec3 vW, vWN; varying vec4 vC; varying vec2 vHill; vec3 cN; float cR;
float cH(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float cN2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(cH(i), cH(i+vec2(1,0)), f.x), mix(cH(i+vec2(0,1)), cH(i+vec2(1,1)), f.x), f.y); }
float cF(vec2 p){ return cN2(p) * .55 + cN2(p * 2.1 + 3.) * .28 + cN2(p * 4.3 + 9.) * .17; }
vec3 c33(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
// the flat faces chalk breaks into: xyz the tilt of the nearest cell, w how far to the next one
vec4 cP(vec3 p, out float tone){ vec3 i = floor(p - .5), f = p - i; float a = 9., b = 9.; vec3 id = vec3(0.); for (int k = 0; k < 8; k++){ vec3 g = vec3(k & 1, (k >> 1) & 1, k >> 2), r = g + .1 + .8 * c33(i + g) - f; float d = dot(r, r); if (d < a){ b = a; a = d; id = i + g; } else if (d < b) b = d; } tone = c33(id + 71.).x; return vec4(c33(id + 19.) * 2. - 1., sqrt(b) - sqrt(a)); }
vec3 chalkAlbedo(){
  vec3 N = normalize(vWN); float dist = length(cameraPosition - vW), near = 1. - smoothstep(14., 60., dist), s = vC.w; vec2 fp = vec2(s, vW.y); float flat_ = smoothstep(.45, .7, abs(N.y)); if (abs(N.y) > .6) fp = vW.xz;
  float m1 = cF(vW.xz * .06 + vW.y * .05), m2 = cF(fp * .55 + 4.), m3 = cF(fp * vec2(2.6, 3.4)); vec4 g = texture(uDetail, vec3(fp * .55, 1.)), g2 = texture(uDetail, vec3(fp * .17 + .3, 1.));
  // chalk is white only where it broke last week; the rest is cream, grey-green and streaked by rain
  vec3 c = mix(vec3(.49, .475, .45), vec3(.655, .635, .595), smoothstep(.25, .75, m2 * .6 + m1 * .4)); c *= .90 + .16 * m3; c *= mix(1., .80 + .4 * g.z, near * .7) * (.92 + .16 * g2.z);
  float streak = cF(vec2(s * .9, vW.y * .045 + 3.)); c *= mix(vec3(1.), vec3(.74, .715, .685), smoothstep(.52, .78, streak) * .22 * (1. - flat_)); c = mix(c, c * vec3(1.05, .90, .68), smoothstep(.6, .82, cF(vec2(s * .5 + 7., vW.y * .08))) * .22 * (1. - flat_));
  // flints: rows of dark knuckles along the beds
  float fu = (vW.x + vW.z) * .4; for (int k = 0; k < 2; k++){ float fy = 8.6 + 1.1 * sin(fu * .07) + .35 * sin(fu * .23) + float(k) * (8. + .6 * sin(fu * .09 + 1.)); vec2 q = vec2(s * 1.15, (vW.y - fy) * 1.9 + 50.); q += (vec2(cN2(fp * 2.3), cN2(fp * 2.3 + 7.)) - .5) * .5; vec2 i0 = floor(q); float fl = 0.;
    for (int m = 0; m < 9; m++){ vec2 c0 = i0 + vec2(m % 3 - 1, m / 3 - 1); float a = cH(c0 + float(k) * 17.), b = cH(c0 + 5.3); vec2 e = q - c0 - .2 - .6 * vec2(b, cH(c0 + 9.1)); float band = exp(-pow((c0.y - 49.5) * .62, 2.)); if (a < band * .5 * smoothstep(.38, .6, cF(vec2(s * .11, float(k) * 9. + 4.)))) fl = max(fl, smoothstep(.02, -.05, length(e * vec2(1., 1.5)) - .12 - .26 * b * b)); }
    c = mix(c, mix(vec3(.17, .175, .2), vec3(.34, .335, .34), m3), fl * .8 * smoothstep(1.4, 2.4, vC.z) * (1. - step(5.9, vC.z) * step(vC.z, 6.1))); }
  // buff clay under the turf, run down in tongues
  float deep = cF(vec2(s * .21, 2.)), clay = smoothstep(.25, -.25, vC.z - .5 - 5.2 * max(0., deep - .42) * (.5 + cF(vec2(s * 1.7, vW.y * .5))) - .5 * m3); c = mix(c, mix(vec3(.30, .19, .10), vec3(.50, .36, .21), m2) * (.8 + .4 * g.z), clay * mix(.35, .85, smoothstep(.35, .6, deep)) * (vC.y > .9 && vC.z < .02 ? .25 : 1.));
  // the sea's own band: green weed, then dark and wet
  float tideY = vW.y + (m2 - .5) * 1.5; c = mix(c, mix(vec3(.11, .15, .06), vec3(.24, .29, .13), m3), smoothstep(1.5, .5, tideY + step(5.5, vC.z) * .7) * .6); c *= mix(vec3(1.), vec3(.55, .58, .60), smoothstep(1.0, .1, tideY)); cR = mix(.93, .5, smoothstep(1., .1, tideY));
  if (vC.z > 5.5) c *= mix(vec3(.84, .82, .78), vec3(1.02, 1.01, .99), m2); // fallen blocks have weathered longer
  { float low = vW.y - .9 - 1.3 * cF(vec2(s * .35, 3.)); c *= mix(vec3(.60, .62, .60), vec3(1.), smoothstep(-.5, 1.1, low)); } // the damp foot
  // creases hold cool shade
  c *= mix(vec3(.62, .64, .69), vec3(1.), smoothstep(.1, .75, vC.x)); 
  vec3 bump = vec3(g.x - .5, g.y - .5, g.x - .5) * .8 * near + vec3(g2.x - .5, g2.y - .5, g2.x - .5) * .5; 
  // broken faces, large and small, softest where rain has run
  { float tA, tB, n1 = 1. - smoothstep(60., 170., dist), n2 = 1. - smoothstep(14., 50., dist); vec3 w = vW + (vec3(m2, m3, m2) - .5) * .35; vec4 A = cP(w * vec3(.45, .11, .45), tA), B = cP(w * vec3(1.35, .34, 1.35) + 7., tB);
    bump += A.xyz * vec3(.22, .05, .22) + B.xyz * vec3(.15, .06, .15) * n1; c *= mix(1., .94 + .12 * tA, .7);
    // hairline joints and crumbled grain
    vec2 gp = fp * vec2(3.1, 1.5); float g0 = cF(gp), gx = cF(gp + vec2(.18, 0.)) - g0, gy = cF(gp + vec2(0., .18)) - g0; vec3 along = normalize(vec3(N.z, 0., -N.x) + 1e-4); bump -= (along * gx + vec3(0., 1., 0.) * gy) * 1.5 * n2; }
  float turf = smoothstep(.35, .65, vC.y + (cF(vec2(s * 1.6, vW.y * 1.1)) - .5) * 1.1) * smoothstep(.1, .45, N.y + .5 * smoothstep(.02, .2, vC.z)) * mix(smoothstep(.42, .68, N.y + (m3 - .5) * .3), 1., smoothstep(.02, .1, vC.z)); vec3 gr = texture2D(uGroundTex, vHill / ${WIDE_SIZE}. + .5).rgb; float gm = max(gr.g, .02); gr = mix(vec3(.19, .25, .065), gr, smoothstep(-.02, .05, gr.g - gr.r)) * (.62 + .75 * cF(vW.xz * 3.1)) ; c = mix(c, gr * mix(vec3(.55, .6, .6), vec3(1.), smoothstep(-.1, .5, N.y)), turf);
  if (turf > .01){ vec4 tg = texture(uDetail, vec3(vW.xz * .62, 0.)); c *= mix(1., .45 + 1.1 * tg.z, turf * near); bump = mix(bump, vec3(tg.x - .5, 0., tg.y - .5) * 1.2 * near, turf); } { vec3 F = normalize(cross(dFdx(vW), dFdy(vW))); N = normalize(mix(N, F * sign(dot(F, N)), (vC.z > 5.5 ? .0 : .40) * (1. - turf) * smoothstep(3., 9., dist) * (1. - smoothstep(.12, .35, abs(N.y))))); } cN = normalize(N + bump); return c;
}`
export function chalkMaterial(ctx: Ctx) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); m.name = 'chalk'; m.customProgramCacheKey = () => 'chalk'
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uDetail: detailUniform, uGroundTex: { value: wideColour() } })
    s.vertexShader = 'attribute vec2 aHill; varying vec2 vHill; attribute vec4 aChalk; varying vec3 vW, vWN; varying vec4 vC;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = aChalk; vHill = aHill; vW = (modelMatrix * vec4(position, 1.)).xyz; vWN = mat3(modelMatrix) * normal;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + ATMOS_GLSL + FRAG).replace('#include <map_fragment>', 'diffuseColor.rgb = chalkAlbedo();').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = cR;').replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(cN, 0.)).xyz);')
      .replace('#include <aomap_fragment>', '#if NUM_DIR_LIGHTS > 0\nif (vC.y < .5) reflectedLight.directDiffuse *= smoothstep(.02, .46, dot(normalize(vNormal), directionalLights[0].direction)); // light goes by the planes, not by the grain\n#endif\nreflectedLight.indirectDiffuse *= mix(.35, 1., vC.x); if (vC.y < .5) reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, dot(reflectedLight.indirectDiffuse, vec3(.3, .55, .15)) * vec3(1.20, 1.27, 1.74), .85);') }
  void ctx; return m
}
/** Where the arch leaves the cliff. */
const [AX, AZ] = (() => { let b = CHALK[0]; for (const p of CHALK) if (Math.abs(p[0] - 296) < Math.abs(b[0] - 296)) b = p; return [b[0], b[1] - 7] })()
export function createChalk(ctx: Ctx) {
  const low = ctx.quality === 'low', mat = seeThrough(chalkMaterial(ctx)) /* critters: opens between the lens and the hero */, W = ctx.spaces.world, grp = new THREE.Group(); grp.name = 'chalk'; W.scene.add(grp)
  const add = (p: Part, name: string, cast?: Part) => { const m = new THREE.Mesh(mesh(p), mat); m.name = 'chalk:' + name; m.receiveShadow = true; grp.add(m); if (cast) { const c = shadowProxy(new THREE.Mesh(mesh(cast), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))); c.name = m.name + ':shadow'; grp.add(c) } else m.castShadow = true }
  const N = 4; for (let k = 0; k < N; k++) { const a = CHALK_LEN * k / N, b = CHALK_LEN * (k + 1) / N; add(wall(a, b, low ? 0.8 : 0.3, low ? 1 : 0.52), 'wall ' + k, wall(a, b, 0.55, 1, 0.3)) }
  const fine = low ? 1.3 : 0.62
  add(limb([[AX + 0, 13, AZ + 0, 8, 6], [AX + 3, 13.5, AZ + 11, 7, 5.5], [AX + 6, 14.2, AZ + 20, 4.5, 5], [AX + 8.8, 13.6, AZ + 28, 4.6, 5.3], [AX + 11, 11.6, AZ + 33.4, 6.3, 5.9], [AX + 12.4, 4.4, AZ + 36.2, 4.5, 5.0], [AX + 13, -5, AZ + 37, 6, 6.4]], 21, fine), 'arch')
  add(limb([[AX + 21, -5, AZ + 49, 6, 5.4], [AX + 21, 1, AZ + 49, 4.6, 4.1], [AX + 21.4, 7, AZ + 49, 4.7, 4], [AX + 21, 12, AZ + 48.6, 4, 3.6], [AX + 21.4, 16.5, AZ + 48.8, 3.1, 2.9], [AX + 21.4, 18.6, AZ + 48.8, 2.3, 2.2], [AX + 21.4, 19.3, AZ + 48.8, 0.2, 0.2]], 33, fine), 'needle')
  add(blocks(ctx, low), 'blocks')
  // the turf that runs out over the step can be walked on, and the foot of the wall stops whoever walks the beach
  const o: [number, number] = [0, 0]; W.platforms.add((x, z) => { if (x < 90 || x > 425 || z < 460 || z > 680) return -Infinity; chalkAt(x, z, o, 8); return o[0] > INNER && o[0] < 9 && o[0] < rimAt(o[1], 0) ? sink(o[1], o[0], capAt(o[1], o[0])) : -Infinity })
  for (let s = 6; s < CHALK_LEN - 6; s += 0.7) { const [x, z, nx, nz] = along(s), t = topAt(s), g = footAt(s); if (t - g < 1.6) continue; const d = Math.max(...[-0.8, 0, 0.6, 1.4].flatMap(q => [faceAt(s, g + q, t, g), faceAt(s + 0.3, g + q, t, g)])) - 1.2; W.colliders.add({ kind: 'circle', x: x + nx * d, z: z + nz * d, r: 1.4, y0: -9, y1: Math.max(t - 2, g + 1), noClimb: true }) }
  for (const [x, z, r] of [[AX + 12.5, AZ + 36, 4.4], [AX + 21, AZ + 49, 4.2]]) W.colliders.add({ kind: 'circle', x, z, r, y0: -9, y1: 12, noClimb: true })
}
