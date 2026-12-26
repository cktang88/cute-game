/**
 * SAND AS A LUMP. A castle is a list of things done to one body of sand: a mould turned out, a cut, a drip, a trench. They are played in order into a grid of
 * distances (metres to the surface, negative inside), so what stands on something grows into it, a cut goes through all that is there, and undo plays the list again
 * without its last line. A skin is drawn over the grid: one mesh a castle, whatever is in it. No three.js here; snow could be made of the same.
 */
export type Mould = 'tower' | 'keep' | 'wall' | 'stair' | 'dome' | 'house' | 'spire' | 'gate'
export type Cut = 'window' | 'door' | 'crenel' | 'line' | 'pat' | 'scoop'
/** One thing done. x, y, z from the castle's middle, y its foot; a: which way it is turned; f: how firmly it was pressed, 0..1; s: its own accident; p: the way a spade went, x y z after one another. */
export interface Op { k: Mould | Cut | 'drip' | 'dig' | 'heap' | /** something stuck on, not sand: `id` is what */ 'deco'; x: number; y: number; z: number; a: number; f: number; s: number; p?: number[]; /** goes with the one before it: one stroke, one undo */ j?: 1; id?: string; /** deco: which way is out */ n?: [number, number, number]; /** mould: how much of its foot had nothing under it, 0..1 */ v?: number; /** mould: how wide, where it stands on another and is packed narrower than the bucket, 0..1 */ w?: number }
export const isMould = (k: string): k is Mould => k in SIZE
/** Half width, height, half depth. */
export const SIZE: Record<Mould, [number, number, number]> = { tower: [0.2, 0.36, 0.2], keep: [0.24, 0.41, 0.24], wall: [0.32, 0.24, 0.075], stair: [0.12, 0.25, 0.2], dome: [0.17, 0.17, 0.17], house: [0.17, 0.27, 0.13], spire: [0.165, 0.3, 0.165], gate: [0.24, 0.36, 0.11] }
const { abs, max, min, sqrt, sin, cos, hypot, floor, PI, exp } = Math, TAU = PI * 2
export const hash = (n: number) => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s) }

// a small block of soft noise that repeats, so that a whole castle costs no sines
const NB = 32, NT = new Float32Array(NB * NB * NB); { let q = 7; for (let i = 0; i < NT.length; i++) { q = (q * 1103515245 + 12345) & 0x7fffffff; NT[i] = (q >> 8 & 0xffff) / 65535 * 2 - 1 } }
export function noise3(x: number, y: number, z: number) {
  const i = floor(x), j = floor(y), k = floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const M = NB - 1, i0 = i & M, i1 = i + 1 & M, j0 = (j & M) * NB, j1 = (j + 1 & M) * NB, k0 = (k & M) * NB * NB, k1 = (k + 1 & M) * NB * NB
  const a = NT[i0 + j0 + k0] + (NT[i1 + j0 + k0] - NT[i0 + j0 + k0]) * u, b = NT[i0 + j1 + k0] + (NT[i1 + j1 + k0] - NT[i0 + j1 + k0]) * u, c = NT[i0 + j0 + k1] + (NT[i1 + j0 + k1] - NT[i0 + j0 + k1]) * u, d = NT[i0 + j1 + k1] + (NT[i1 + j1 + k1] - NT[i0 + j1 + k1]) * u
  return (a + (b - a) * v) + ((c + (d - c) * v) - (a + (b - a) * v)) * w
}
/** Two lumps that have grown together over k metres. */
const smin = (a: number, b: number, k: number) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25 }, smax = (a: number, b: number, k: number) => -smin(-a, -b, k)
const box = (x: number, y: number, z: number, w: number, h: number, d: number, r: number) => { const a = abs(x) - w + r, b = abs(y) - h + r, c = abs(z) - d + r; return hypot(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - r }
const cone = (x: number, y: number, z: number, r0: number, r1: number, h: number, r: number) => { const q = sqrt(x * x + z * z), s = (r0 - r1) / h, l = 1 / sqrt(1 + s * s), a = (q - (r0 - s * y)) * l + r, b = max(-y, y - h) + r; return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - r }
/** The moulds, standing at 0 and going a little into the ground. Teeth and rims are part of the bucket, as on the beach. */
export const FORM: Record<Mould, (x: number, y: number, z: number) => number> = {
  tower(x, y, z) { const q = sqrt(x * x + z * z); let d = cone(x, y + 0.05, z, 0.202, 0.16, 0.41, 0.01); d = smin(d, hypot(q - 0.17, (y - 0.262) * 1.2) - 0.017, 0.018); if (y > 0.25) { d = smax(d, -max(q - 0.112, 0.312 - y), 0.008); const a = Math.atan2(z, x) / TAU * 6, c = abs(a - Math.round(a)) / 6 * TAU * 0.155; d = smax(d, -max(c - 0.028, 0.306 - y, 0.09 - q), 0.008) } return d },
  keep(x, y, z) { const s = 0.232 - 0.05 * y, c = (v: number) => { const t = v / 0.15 + 0.5; return abs(t - Math.round(t)) * 0.15 }; let d = box(x, y - 0.175, z, s, 0.235, s, 0.01); d = smin(d, box(x, y - 0.315, z, s + 0.013, 0.012, s + 0.013, 0.01), 0.018); if (y > 0.3) { d = smax(d, -max(max(abs(x), abs(z)) - 0.158, 0.362 - y), 0.008); d = smax(d, -max(c(x) - 0.03, 0.356 - y), 0.008); d = smax(d, -max(c(z) - 0.03, 0.356 - y), 0.008) } return d },
  wall(x, y, z) { let d = box(x, y - 0.095, z, 0.325, 0.145, 0.078 - 0.06 * y, 0.01); if (y > 0.13) { const t = (x + 0.325) / 0.1625, c = abs(t - Math.round(t)) * 0.1625; d = smax(d, -max(c - 0.032, 0.188 - y), 0.008) } return d },
  stair(x, y, z) { let d = 9; for (let i = 0; i < 5; i++) d = min(d, box(x, y - 0.025 * (i + 1) + 0.025, z - 0.2 + 0.04 * (i + 1) + (0.2 - 0.04 * i) - 0.2 + 0.0, 0.12, 0.025 * (i + 1) + 0.025, 0.2 - 0.04 * i, 0.006)); return d },
  dome(x, y, z) { const q = hypot(x, max(y, 0) * 0.98, z); return smin(max(q - 0.158, -y - 0.05), cone(x, y + 0.05, z, 0.172, 0.17, 0.085, 0.01), 0.015) },
  house(x, y, z) { const b = box(x, y - 0.05, z, 0.15, 0.1, 0.11, 0.008), r = max((abs(z) * 0.78 + (y - 0.265) * 0.63) , abs(x) - 0.168, 0.135 - y) ; return smin(b, r, 0.01) },
  spire(x, y, z) { const q = sqrt(x * x + z * z); return smin(cone(x, y + 0.03, z, 0.17, 0.166, 0.06, 0.01), max((q - 0.155 * max(0, 1 - y / 0.31)) * 0.88, -y - 0.03, y - 0.3), 0.012) },
  gate(x, y, z) { let d = box(x, y - 0.14, z, 0.235, 0.21, 0.1, 0.01); d = smin(d, box(x, y - 0.262, z, 0.245, 0.012, 0.112, 0.01), 0.02); if (y > 0.26) { const t = (x + 0.235) / 0.1567, c = abs(t - Math.round(t)) * 0.1567; d = smax(d, -max(c - 0.03, 0.3 - y), 0.008) } const w = y < 0.12 ? abs(x) - 0.085 : hypot(x, y - 0.12) - 0.085; return smax(d, -max(w, -0.004 - y), 0.012) },
}
/** Metres round an op that it can touch, and its lowest and highest. */
export function reach(o: Op): [number, number, number, number, number, number] {
  if (isMould(o.k)) { const [w, h, d] = SIZE[o.k], r = hypot(w, d) + 0.08; return [o.x - r, o.v ? LOW : o.y - 0.12, o.z - r, o.x + r, o.y + h + 0.08, o.z + r] }
  if (o.k === 'deco') return [9, 9, 9, 9, 9, 9]
  if (o.k === 'dig') { const p = o.p!, r = 0.24, b = [9, 9, 9, -9, -9, -9] as [number, number, number, number, number, number]; for (let i = 0; i < p.length; i += 3) for (let c = 0; c < 3; c++) { b[c] = min(b[c], p[i + c]); b[c + 3] = max(b[c + 3], p[i + c]) } return [b[0] - r, b[1] - 0.36, b[2] - r, b[3] + r, b[4] + 0.12, b[5] + r] }
  if (o.k === 'drip') return [o.x - 0.24, o.y - 0.1, o.z - 0.24, o.x + 0.24, o.y + 0.7, o.z + 0.24]
  const r = o.k === 'heap' ? 0.42 : 0.2; return [o.x - r, o.y - r, o.z - r, o.x + r, o.y + r, o.z + r]
}
const DRIPS = 96, dr = new Float32Array(DRIPS * 4)
/** What the sand is after `o`, where it was `d` before. */
function act(o: Op, d: number, x: number, y: number, z: number, /** how far sideways it is here to the sand it stands on */ sup: number, /** height of the beach here */ g = 0): number {
  let X = x - o.x, Y = y - o.y, Z = z - o.z; const c = cos(o.a), s = sin(o.a), lx = X * c - Z * s, lz = X * s + Z * c, soft = 1 - o.f
  if (isMould(o.k)) {
    // lightly pressed: it settles, its corners go, a piece of the rim stays in the bucket
    const K = o.w ?? 1, w = SIZE[o.k][0] * K, h = SIZE[o.k][1], sag = 1 - 0.09 * soft, lean = soft * 0.05 * (hash(o.s) - 0.5), n = noise3(x * 13 + o.s * 9, y * 13, z * 13), m = noise3(x * 37, y * 37 + o.s * 5, z * 37)
    let e = FORM[o.k]((lx - lean * Y) / (1 + soft * 0.05) / K, Y / sag, lz / (1 + soft * 0.05) / K) * K + n * (0.0025 + 0.009 * soft) + m * (0.0015 + 0.0035 * soft)
    if (soft > 0.25) for (let i = 0; i < 4; i++) { const a = hash(o.s + i * 3.1) * TAU, q = w * (0.85 + 0.35 * hash(o.s + i)); if (hash(o.s + i * 7.7) < soft * 1.1) e = smax(e, (0.03 + 0.05 * soft * hash(o.s + i * 5)) - hypot(lx - cos(a) * q, Y - h * (0.82 + 0.2 * hash(o.s + i * 2)), lz - sin(a) * q), 0.02) }
    // what juts out over the edge of the piece below has nothing to hold it: it breaks off straight, a finger's breadth out, and lies at the bottom as a loose pile
    if (sup > 0.02) { e = smax(e, sup - 0.035 - 0.07 * max(Y, 0) + n * 0.012 + m * 0.006, 0.008)
      if (o.v && Y < 0.04) { const F = FORM[o.k](lx / K, 0.08, lz / K) * K, k = o.v * max(0, 1 - max(0, F) / 0.09); if (k > 0.01) { const t = 0.24 * k * exp(-(((sup - 0.05) / 0.13) ** 2)); d = smin(d, (y - g - t + 0.015) * 0.75 + n * 0.016 + m * 0.012, 0.03) } } }
    // where it stands on something it has run out a little at the foot
    return smin(d, e, 0.012 + 0.034 * exp(-max(Y, 0) * 22) + 0.012 * soft)
  }
  switch (o.k) {
    case 'window': { const w = Y < 0.025 ? abs(lx) - 0.034 : hypot(lx, Y - 0.025) - 0.034, e = max(w, -Y - 0.055, abs(lz) - 0.09); return smax(d, -e, 0.004) }
    case 'door': { const w = Y < 0.09 ? abs(lx) - 0.052 : hypot(lx, Y - 0.09) - 0.052, e = max(w, -Y + 0.004, abs(lz) - 0.07); return smax(d, -e, 0.008) }
    case 'crenel': return smax(d, -box(lx, Y - 0.03, lz, 0.036, 0.075, 0.12, 0.006), 0.006)
    case 'line': return smax(d, -(hypot(max(abs(lx) - 0.09, 0), Y, lz) - 0.023), 0.004)
    case 'scoop': return smax(d, 0.05 - hypot(X, Y, Z), 0.012)
    // the flat of a paw: what stands proud goes in, what is hollow fills a little
    case 'pat': { const q = hypot(X, Z), k = exp(-q * q / 0.0098); return q > 0.19 ? d : max(d, d + (Y + 0.004 - d) * k * (Y > -0.05 ? 1 : 0)) }
    case 'heap': { const q = hypot(X, Z), r = 0.3, t = 0.13 * (0.5 + o.f * 0.5) * max(0, 1 - q / r) ** 1.3; return smin(d, max((Y - t) * 0.8 + noise3(x * 17, y * 17, z * 17) * 0.008 + max(0, q - r) * 0.7, sup - 0.03), 0.05) }
    case 'drip': { const q = hypot(X, Z), T = o.f * 0.56 + 0.05; let e = (Y - 0.075 * max(0, 1 - q / 0.2) ** 1.5) * 0.8 + max(0, q - 0.19) * 0.7; e = max(e, sup - 0.02); const t = Y / T; if (Y > -0.04 && t < 1.15) e = smin(e, q - (0.07 * max(0, 1 - t) ** 1.25 + 0.004), 0.02); for (let i = 0; i < drn; i++) { const p = i * 4, y1 = Y - dr[p + 1]; if (y1 > 0.05 || y1 < -0.05) continue; e = smin(e, hypot(X - dr[p], y1 * 1.25, Z - dr[p + 2]) - dr[p + 3], 0.007) } return smin(d, e, 0.02) }
    case 'dig': { const [q, gy] = along(o.p!, x, z), h = y - gy, R = sqrt(x * x + z * z) /* it ends where the trodden ends: beyond that the beach is somebody else's */, n = noise3(x * 11, y * 11, z * 11) * 0.012
      // what comes out lies along both sides, but nobody throws it into a trench that is there already
      if (q > 0.09) { let free = 1; for (const e of before) if (e !== o) free = min(free, max(0, (along(e.p!, x, z)[0] - 0.1) * 14)); const bank = (h - 0.046 * free * min(1, max(0, (1.27 - R) * 9)) * exp(-((q - 0.16) ** 2) / 0.0019)) * 0.8 + max(0, q - 0.21) + n * 0.5 + (1 - free) * 0.05; d = smin(d, bank, 0.02) }
      /* its bottom is level, however the beach slopes, or water would stand at one end only */ return smax(d, -max(q - 0.085 - max(h, -0.13) * 0.35 + n, max(gy - 0.27, LOW + 0.05, min(gy - 0.13, low - 0.115)) - y + n * 0.5, h - 0.07, (R - 1.17 - h * 0.6) * 0.86 + n), 0.03) }
  }
  return d
}
/** Metres from a dug line, and how high the ground was there. */
const near2: [number, number] = [0, 0]; let before: Op[] = [], /** the lowest ground a spade went through */ low = 9
function along(p: number[], x: number, z: number) { let b = 1e9, g = p[1]; for (let i = 0; i < p.length; i += 3) { const j = i + 3 < p.length ? i + 3 : i, ux = p[j] - p[i], uz = p[j + 2] - p[i + 2], l = ux * ux + uz * uz, t = l > 1e-7 ? min(1, max(0, ((x - p[i]) * ux + (z - p[i + 2]) * uz) / l)) : 0, q = hypot(x - p[i] - ux * t, z - p[i + 2] - uz * t); if (q < b) { b = q; g = p[i + 1] + (p[j + 1] - p[i + 1]) * t } } near2[0] = b; near2[1] = g; return near2 }
/** The sheet of water that lies in what was dug: corners of little squares along the way the spade went, never out over the beach. */
export function sheet(ops: Op[], c = 0.045): number[] {
  const P: number[] = [], n = Math.ceil(1.22 / c), k = 2 * n + 1, on = new Uint8Array(k * k), digs = ops.filter(o => o.k === 'dig'); for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const x = (i - n) * c, z = (j - n) * c; if (hypot(x, z) < 1.22) for (const o of digs) if (along(o.p!, x, z)[0] < 0.15) { on[j * k + i] = 1; break } }
  for (let j = 0; j < k - 1; j++) for (let i = 0; i < k - 1; i++) { const q = j * k + i; if (on[q] && on[q + 1] && on[q + k] && on[q + k + 1]) { const x = (i - n) * c, z = (j - n) * c; P.push(x, 0, z, x, 0, z + c, x + c, 0, z, x + c, 0, z, x, 0, z + c, x + c, 0, z + c) } } return P
}
/** Wet sand let fall drop by drop: thick and lumpy below, a needle above. `f` is how long it was let fall. */
let drn = 0
function layDrip(o: Op) { const T = o.f * 0.56 + 0.05; drn = Math.round(26 + 70 * o.f); for (let i = 0; i < drn; i++) { const t = (i + 0.5) / drn, y = t ** 1.15, a = i * 2.4 + hash(o.s + i) * 1.6, w = 0.076 * (1 - y) ** 1.2 * (0.82 + 0.36 * hash(o.s + i * 1.3)); dr[i * 4] = cos(a) * w; dr[i * 4 + 1] = y * T + 0.006; dr[i * 4 + 2] = sin(a) * w; dr[i * 4 + 3] = (0.021 * (1 - y) + 0.0085) * (0.8 + 0.5 * hash(o.s + i * 2.1)) } }

export const HALF = 1.44, LOW = -0.34, TALL = 1.75
/** The trodden round the castle stands on: inside `PLOT` the beach itself is left out and this is drawn, out to a ragged `RIM`. */
export const PLOT = 1.26, RIM = 1.4
/** Its height, from the beach as it was: level in the middle, paw-worn, and running out into the beach at the edge. */
export function trodden(h: number, x: number, z: number) {
  const q = hypot(x, z), t = min(1, max(0, (1.2 - q) / 0.32)), k = t * t * (3 - 2 * t); if (!k) return h; let y = h * (1 - k) + noise3(x * 5 + 3, 0.5, z * 5) * 0.011 * k + noise3(x * 14, 2.5, z * 14 + 5) * 0.005 * k
  // where somebody walked round it while building
  for (let i = 0; i < 26; i++) { const a = i * 0.2417 * (1 + 0.06 * hash(i)), r = 1.0 + (i % 2 ? 0.055 : -0.055) + 0.05 * (hash(i + 9) - 0.5), dx = x - cos(a) * r, dz = z - sin(a) * r, d2 = dx * dx + dz * dz; if (d2 < 0.02) y -= 0.022 * k * exp(-d2 / 0.0021) - 0.006 * k * exp(-((sqrt(d2) - 0.075) ** 2) / 0.0004) } return y
}
const B = 12
export interface Skin { P: number[]; N: number[]; A: number[]; I: number[] }
export class Field {
  cell: number; nx: number; ny: number; d: Float32Array; g: Float32Array; ops: Op[] = []; private hot: Uint8Array; private bx: number; private by: number; private skins: (Skin | null)[]; private dirty = new Set<number>()
  /** `ground`: height of the beach round the castle's middle, seen from the middle. */
  constructor(cell: number, ground: (x: number, z: number) => number, readonly HALF = 1.4, readonly TALL = 1.75, /** draws the ground it stands on as well */ readonly plot = false) {
    this.cell = cell; this.bx = Math.ceil(HALF * 2 / cell / B); this.by = Math.ceil((TALL - LOW) / cell / B); this.nx = this.bx * B + 1; this.ny = this.by * B + 1
    this.g = new Float32Array(this.nx * this.nx); for (let k = 0; k < this.nx; k++) for (let i = 0; i < this.nx; i++) { const x = this.X(i), z = this.X(k), h = ground(x, z); this.g[k * this.nx + i] = plot ? trodden(h, x, z) : h }
    this.d = new Float32Array(this.nx * this.nx * this.ny); this.hot = new Uint8Array(this.d.length); this.skins = Array(this.bx * this.bx * this.by).fill(null); this.play(0, this.nx - 1, 0, this.ny - 1, 0, this.nx - 1); if (plot) this.mark(0, this.nx - 1, 0, Math.ceil((0.7 - LOW) / cell), 0, this.nx - 1)
  }
  /** How high the ground is that it stands on. */
  ground(x: number, z: number) { const { nx, g } = this, u = min(nx - 1.001, max(0, (x + this.HALF) / this.cell)), w = min(nx - 1.001, max(0, (z + this.HALF) / this.cell)), i = u | 0, k = w | 0, a = u - i, b = w - k, q = k * nx + i; return (g[q] * (1 - a) + g[q + 1] * a) * (1 - b) + (g[q + nx] * (1 - a) + g[q + nx + 1] * a) * b }
  X(i: number) { return i * this.cell - this.HALF } Y(j: number) { return j * this.cell + LOW }
  private play(i0: number, i1: number, j0: number, j1: number, k0: number, k1: number) {
    const { nx, ny, d, g, hot } = this, box: [number, number, number, number, number, number] = [this.X(i0), this.Y(j0), this.X(k0), this.X(i1), this.Y(j1), this.X(k1)]
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) { let q = (k * ny + j) * nx + i0; for (let i = i0; i <= i1; i++, q++) { d[q] = this.Y(j) - g[k * nx + i]; hot[q] = this.plot && this.X(i) ** 2 + this.X(k) ** 2 < RIM * RIM ? 1 : 0 } }
    before = []; low = 9; for (const o of this.ops) { if (o.k === 'dig') { before.push(o); for (let i = 1; i < o.p!.length; i += 3) low = min(low, o.p![i]) } const r = reach(o); if (r[0] > box[3] || r[3] < box[0] || r[1] > box[4] || r[4] < box[1] || r[2] > box[5] || r[5] < box[2]) continue; if (o.k === 'drip') layDrip(o)
      const a = max(i0, floor((r[0] + this.HALF) / this.cell)), b = min(i1, Math.ceil((r[3] + this.HALF) / this.cell)), c = max(j0, floor((r[1] - LOW) / this.cell)), e = min(j1, Math.ceil((r[4] - LOW) / this.cell)), f = max(k0, floor((r[2] + this.HALF) / this.cell)), h = min(k1, Math.ceil((r[5] + this.HALF) / this.cell))
      const w = b - a + 1, held = isMould(o.k) || o.k === 'drip' || o.k === 'heap', jb = min(ny - 1, max(0, Math.round((o.y - 0.03 - LOW) / this.cell))), sup = new Float32Array(held ? w * (h - f + 1) : 0); if (held) for (let k = f; k <= h; k++) for (let i = a; i <= b; i++) sup[(k - f) * w + i - a] = d[(k * ny + jb) * nx + i]
      for (let k = f; k <= h; k++) { const z = this.X(k); for (let j = c; j <= e; j++) { const y = this.Y(j); let q = (k * ny + j) * nx + a; for (let i = a; i <= b; i++, q++) { const was = d[q], v = act(o, was, this.X(i), y, z, held ? sup[(k - f) * w + i - a] : -1, g[k * nx + i]); if (abs(v - was) > 0.0025) { d[q] = v; hot[q] = 1 } } } } }
  }
  /** Not sand but any shape at all, for the moulds themselves. */
  shape(f: (x: number, y: number, z: number) => number) { const { nx, ny } = this; for (let k = 0, q = 0; k < nx; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) { this.d[q] = f(this.X(i), this.Y(j), this.X(k)); this.hot[q] = 1 } this.mark(0, nx - 1, 0, ny - 1, 0, nx - 1) }
  /** Do it, or take the last one back. Says what was touched. */
  add(o: Op) { this.ops.push(o); this.again(reach(o)) }
  undo(): Op | undefined { const o = this.ops.pop(); if (o) this.again(reach(o)); return o }
  /** Plays a stretch of the list afresh, after it was changed by hand. */
  again(r: number[] = [-9, -9, -9, 9, 9, 9]) {
    const { cell, nx, ny, HALF } = this, lo = (v: number, o: number) => max(0, floor((v - o) / cell) - 1), a = lo(r[0], -HALF), b = min(nx - 1, lo(r[3], -HALF) + 3), c = lo(r[1], LOW), e = min(ny - 1, lo(r[4], LOW) + 3), f = lo(r[2], -HALF), h = min(nx - 1, lo(r[5], -HALF) + 3); if (b < a || h < f || e < c) return; this.play(a, b, c, e, f, h)
    this.mark(a, b, c, e, f, h)
  }
  private mark(a: number, b: number, c: number, e: number, f: number, h: number) {
    for (let k = max(0, floor((f - 2) / B)); k <= min(this.bx - 1, floor((h + 1) / B)); k++) for (let j = max(0, floor((c - 2) / B)); j <= min(this.by - 1, floor((e + 1) / B)); j++) for (let i = max(0, floor((a - 2) / B)); i <= min(this.bx - 1, floor((b + 1) / B)); i++) this.dirty.add((k * this.by + j) * this.bx + i)
  }
  /** Metres to the sand from a point beside the castle's middle. */
  at(x: number, y: number, z: number) {
    const { nx, ny, d, cell } = this, u = min(nx - 1.001, max(0, (x + this.HALF) / cell)), v = min(ny - 1.001, max(0, (y - LOW) / cell)), w = min(nx - 1.001, max(0, (z + this.HALF) / cell)), i = u | 0, j = v | 0, k = w | 0, a = u - i, b = v - j, c = w - k, q = (k * ny + j) * nx + i, r = q + nx * ny
    const l = (p: number) => d[p] + (d[p + 1] - d[p]) * a, m = l(q) + (l(q + nx) - l(q)) * b, n = l(r) + (l(r + nx) - l(r)) * b; return m + (n - m) * c
  }
  /** Where a ray first meets the sand, or -1. */
  hit(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, far = 12) {
    let t = 0; const inside = (v: number, d: number, l: number, h: number) => d ? [min((l - v) / d, (h - v) / d), max((l - v) / d, (h - v) / d)] : v < l || v > h ? [1e9, -1e9] : [-1e9, 1e9], a = inside(ox, dx, -this.HALF, this.HALF), b = inside(oy, dy, LOW, this.TALL), c = inside(oz, dz, -this.HALF, this.HALF); t = max(0, a[0], b[0], c[0]) + 1e-4; const end = min(a[1], b[1], c[1], far)
    for (let n = 0; n < 160 && t < end; n++) { const v = this.at(ox + dx * t, oy + dy * t, oz + dz * t); if (v < 0.002) return t; t += max(0.004, v * 0.7) } return -1
  }
  slopeAt(x: number, y: number, z: number, e = this.cell): [number, number, number] { const a = this.at(x + e, y, z) - this.at(x - e, y, z), b = this.at(x, y + e, z) - this.at(x, y - e, z), c = this.at(x, y, z + e) - this.at(x, y, z - e), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l] }
  /** The highest sand over a spot. */
  top(x: number, z: number, from = this.TALL - 0.05) { let y = from; for (let n = 0; n < 200 && y > LOW + 0.02; n++) { const v = this.at(x, y, z); if (v < 0.003) return y; y -= max(0.004, v * 0.75) } return y }
  /** Skins the bricks that changed. True when something did. */
  skin(limit = 1e9) { let n = 0; for (const b of this.dirty) { if (n++ >= limit) break; this.dirty.delete(b); this.skins[b] = this.brick(b) } return n > 0 }
  get busy() { return this.dirty.size }
  private ids = new Int32Array((B + 2) ** 3)
  /** One brick: a point in every cell the surface runs through, drawn to where it runs, and a square across every edge it cuts. */
  private brick(n: number): Skin | null {
    const { nx, ny, d, hot, cell, ids } = this, bi = n % this.bx, bj = floor(n / this.bx) % this.by, bk = floor(n / this.bx / this.by), i0 = bi * B, j0 = bj * B, k0 = bk * B, S = B + 1, P: number[] = [], N: number[] = [], A: number[] = [], I: number[] = [], sy = nx, sz = nx * ny
    ids.fill(-1); let any = false
    for (let k = 0; k <= B; k++) for (let j = 0; j <= B; j++) for (let i = 0; i <= B; i++) {
      const X = i0 + i - 1, Y = j0 + j - 1, Z = k0 + k - 1; if (X < 0 || Y < 0 || Z < 0 || X >= nx - 1 || Y >= ny - 1 || Z >= nx - 1) continue
      const q = (Z * ny + Y) * nx + X, c = [d[q], d[q + 1], d[q + sy], d[q + sy + 1], d[q + sz], d[q + sz + 1], d[q + sz + sy], d[q + sz + sy + 1]]; let m = 0; for (let e = 0; e < 8; e++) if (c[e] < 0) m++; if (m === 0 || m === 8) continue
      if (!(hot[q] | hot[q + 1] | hot[q + sy] | hot[q + sy + 1] | hot[q + sz] | hot[q + sz + 1] | hot[q + sz + sy] | hot[q + sz + sy + 1])) continue
      let x = 0, y = 0, z = 0, w = 0; for (const [a, b] of EDGES) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; w++ }
      x = this.X(X) + x / w * cell; y = this.Y(Y) + y / w * cell; z = this.X(Z) + z / w * cell; const s = this.slopeAt(x, y, z, cell * 0.75), g = this.g[Z * nx + X]
      // how much sky it sees, from how far the sand stands off along its own direction
      let ao = 1; for (const [h, k2] of [[0.03, 5], [0.07, 2.6], [0.15, 1.1]]) ao -= max(0, h - this.at(x + s[0] * h, y + s[1] * h, z + s[2] * h)) * k2
      ids[(k * S + j) * S + i] = P.length / 3; P.push(x, y, z); N.push(s[0], s[1], s[2]); A.push(y - g, max(0.12, ao)); any = true
    }
    if (!any) return null
    const quad = (a: number, b: number, c: number, e: number, flip: boolean) => { const p = ids[a], q = ids[b], r = ids[c], s = ids[e]; if (p < 0 || q < 0 || r < 0 || s < 0) return; if (flip) I.push(p, r, q, r, p, s); else I.push(p, q, r, r, s, p) }
    // every edge belongs to one brick: the one its lower end lies in
    for (let k = 1; k <= B; k++) for (let j = 1; j <= B; j++) for (let i = 1; i <= B; i++) { const X = i0 + i - 1, Y = j0 + j - 1, Z = k0 + k - 1; if (X >= nx - 1 || Y >= ny - 1 || Z >= nx - 1) continue; const q = (Z * ny + Y) * nx + X, v = d[q] < 0, o = (k * S + j) * S + i
      if (v !== d[q + 1] < 0) quad(o - S - S * S, o - S * S, o, o - S, !v); if (v !== d[q + sy] < 0) quad(o - 1 - S * S, o - 1, o, o - S * S, !v); if (v !== d[q + sz] < 0) quad(o - 1 - S, o - S, o, o - 1, !v) }
    return I.length ? { P, N, A, I } : null
  }
  /** All bricks in one piece. */
  gather() { let v = 0, n = 0; for (const s of this.skins) if (s) { v += s.P.length / 3; n += s.I.length } const P = new Float32Array(v * 3), N = new Float32Array(v * 3), A = new Float32Array(v * 2), I = new Uint32Array(n); let a = 0, b = 0; for (const s of this.skins) if (s) { P.set(s.P, a * 3); N.set(s.N, a * 3); A.set(s.A, a * 2); for (let i = 0; i < s.I.length; i++) I[b + i] = s.I[i] + a; a += s.P.length / 3; b += s.I.length } return { P, N, A, I } }
}
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]] as const
