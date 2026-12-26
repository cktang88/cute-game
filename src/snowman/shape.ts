/**
 * A SNOWMAN AS A LUMP. Balls that were really rolled, each with its own unevenness (a coarse map of how far its skin stands off in every direction), and small lumps pressed on:
 * ears, a tail, a muzzle. All of it is one distance (metres to the surface, negative inside), so the balls grow together where they were packed, and one skin is drawn over
 * everything. Sizes in metres, y up, 0 at the ground it stands on. No three.js here.
 */
export interface Ball { x: number; y: number; z: number; r: number; /** how it lies, x y z w */ q: number[]; /** its own accident */ s: number; /** how far out it stands in each direction, see `pack` */ w: string }
export type Lump = 'point' | 'long' | 'round' | 'muzzle' | 'snout' | 'stub' | 'brush' | 'paw' | 'dent'
/** One thing done to it. x y z where; n: which way is out; a: turned about that; k: how large. */
export interface Op { t: Lump | 'thing'; id?: string; x: number; y: number; z: number; n: number[]; a: number; k: number; /** from whose bag */ own?: 1; /** who added it, if it was not the player */ by?: string }
export interface Man { id: number; x: number; y: number; z: number; /** the ground's slope under it */ gx: number; gz: number; /** how the ground differs from that slope, 0.7 m out, in eight directions */ gr?: number[]; balls: Ball[]; ops: Op[]; /** when somebody last worked on it, in days */ day: number; /** 0..1 new snow lying on it */ cap: number; /** which way is its front */ yaw: number; name?: string; /** a loose ball that does not go away */ stay?: 1; /** days it had a visitor */ seen?: number }
const { abs, max, min, sqrt, sin, cos, hypot, floor, PI, exp, round } = Math
export const hash = (n: number) => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - floor(s) }
const NB = 32, NT = new Float32Array(NB ** 3); { let q = 7; for (let i = 0; i < NT.length; i++) { q = (q * 1103515245 + 12345) & 0x7fffffff; NT[i] = (q >> 8 & 0xffff) / 65535 * 2 - 1 } }
export function noise3(x: number, y: number, z: number) {
  const i = floor(x), j = floor(y), k = floor(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); const M = NB - 1, i0 = i & M, i1 = i + 1 & M, j0 = (j & M) * NB, j1 = (j + 1 & M) * NB, k0 = (k & M) * NB * NB, k1 = (k + 1 & M) * NB * NB
  const a = NT[i0 + j0 + k0] + (NT[i1 + j0 + k0] - NT[i0 + j0 + k0]) * u, b = NT[i0 + j1 + k0] + (NT[i1 + j1 + k0] - NT[i0 + j1 + k0]) * u, c = NT[i0 + j0 + k1] + (NT[i1 + j0 + k1] - NT[i0 + j0 + k1]) * u, d = NT[i0 + j1 + k1] + (NT[i1 + j1 + k1] - NT[i0 + j1 + k1]) * u; return (a + (b - a) * v) + ((c + (d - c) * v) - (a + (b - a) * v)) * w
}
const smin = (a: number, b: number, k: number) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25 }, smax = (a: number, b: number, k: number) => -smin(-a, -b, k)

// ------------------------------------------------------------------ how a ball is uneven: G x G directions, folded out of an octahedron
export const G = 14, CELLS = G * G
/** The directions of the cells, x y z after one another. */
export const DIRS = new Float32Array(CELLS * 3); for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { let u = (i + 0.5) / G * 2 - 1, v = (j + 0.5) / G * 2 - 1; const y = 1 - abs(u) - abs(v); if (y < 0) { const p = (1 - abs(v)) * (u < 0 ? -1 : 1), q = (1 - abs(u)) * (v < 0 ? -1 : 1); u = p; v = q } const l = hypot(u, y, v); DIRS.set([u / l, y / l, v / l], (j * G + i) * 3) }
const LO = 0.7, HI = 1.3
export const pack = (w: Float32Array) => { let s = ''; for (const v of w) s += String.fromCharCode(35 + round(max(0, min(1, (v - LO) / (HI - LO))) * 56)); return s }
export const unpack = (s: string) => { const w = new Float32Array(CELLS).fill(1); for (let i = 0; i < CELLS && i < s.length; i++) w[i] = LO + (s.charCodeAt(i) - 35) / 56 * (HI - LO); return w }
const fold = (w: Float32Array, i: number, j: number) => { if (i < 0) { i = -1 - i; j = G - 1 - j } else if (i >= G) { i = 2 * G - 1 - i; j = G - 1 - j } if (j < 0) { j = -1 - j; i = G - 1 - i } else if (j >= G) { j = 2 * G - 1 - j; i = G - 1 - i } return w[j * G + i] }
/** How far out, for a direction that need not be 1 long. */
export function outAt(w: Float32Array, x: number, y: number, z: number) {
  const l = abs(x) + abs(y) + abs(z) || 1; let u = x / l, v = z / l; if (y < 0) { const p = (1 - abs(v)) * (u < 0 ? -1 : 1), q = (1 - abs(u)) * (v < 0 ? -1 : 1); u = p; v = q } u = (u * 0.5 + 0.5) * G - 0.5; v = (v * 0.5 + 0.5) * G - 0.5
  const i = floor(u), j = floor(v); let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (fold(w, i, j) * (1 - a) + fold(w, i + 1, j) * a) * (1 - b) + (fold(w, i, j + 1) * (1 - a) + fold(w, i + 1, j + 1) * a) * b
}
/** Metres the skin stands off by itself: knobs where the snow was lumpy, flakes where it broke. p from the ball's middle, in its own frame. */
/** What the thaw does to the size of ball i of n: the foot takes in what runs down from above. */
export const thaw = (i: number, n: number, soft: number) => 1 + soft * (n > 1 && i === 0 ? 0.13 : n > 1 && i === n - 1 ? -0.17 : -0.06)
export const rough = (x: number, y: number, z: number, s: number, soft = 0) => { const a = noise3(x * 5.2 + s, y * 5.2, z * 5.2 + s * 3), b = noise3(x * 14 + s * 2, y * 14 + s, z * 14), c = noise3(x * 33, y * 33 + s, z * 33); return (a * 0.024 + b * 0.0068 + c * 0.0024) * (1 - 0.45 * soft) - soft * 0.022 * max(0, b * c * 1.6 + b * 0.6 - 0.25) }

// ------------------------------------------------------------------ the body
interface B { x: number; y: number; z: number; r: number; w: Float32Array; s: number; /** world to its own frame */ m: number[] }
interface P { t: Lump; x: number; y: number; z: number; k: number; /** right, up, out: rows */ m: number[]; reach: number }
const turn = (q: number[]) => { const [x, y, z, w] = q; return [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)] }
/** right, up, out for something pressed on: `up` leans towards the sky, `a` turns it about `out`. */
export function frame(n: number[], a: number) {
  let [x, y, z] = n; const l = hypot(x, y, z) || 1; x /= l; y /= l; z /= l; let rx = z, rz = -x, q = hypot(rx, rz); if (q < 0.12) { rx = 1; rz = 0; q = 1 } rx /= q; rz /= q; // right lies level
  const ux = y * rz, uy = z * rx - x * rz, uz = -y * rx, c = cos(a), s = sin(a); return [rx * c + ux * s, uy * s, rz * c + uz * s, ux * c - rx * s, uy * c, uz * c - rz * s, x, y, z]
}
const REACH: Record<Lump, number> = { point: 0.3, long: 0.46, round: 0.22, muzzle: 0.22, snout: 0.28, stub: 0.2, brush: 0.62, paw: 0.24, dent: 0.12 }
const ell = (x: number, y: number, z: number, a: number, b: number, c: number) => { const k = hypot(x / a, y / b, z / c); return (k - 1) * min(a, b, c) }
/** r to the side, u up, o out of the skin. */
function lump(t: Lump, r: number, u: number, o: number): number {
  switch (t) {
    case 'point': { const h = 0.25, v = max(0, min(1, (u + 0.05) / (h + 0.05))), f = max(0, min(1, (u + 0.09) / 0.12)), w = (0.098 * (1 - v) + 0.002) * f * (2 - f), c = o + 0.02 + 0.10 * v * v; const d = max(hypot(max(abs(r) - w, 0), c) - 0.043 * (1 - 0.52 * v), u - h, -u - 0.09) * 0.8; return smax(d, -ell(r, u - 0.06, o - 0.052, 0.046, 0.08, 0.032), 0.02) }
    case 'long': { const h = 0.37, v = max(0, min(1, (u + 0.05) / (h + 0.05))), w = 0.052 * sin(PI * min(1, 0.22 + 0.72 * v)) + 0.008, c = o + 0.015 + 0.09 * v * v; const d = max(hypot(max(abs(r) - w, 0), c) - 0.036 * (1 - 0.2 * v), u - h, -u - 0.08) * 0.8; return smax(d, -ell(r, u - 0.18, o - 0.03 + 0.05 * v, 0.026, 0.12, 0.022), 0.012) }
    case 'round': return smax(ell(r, u - 0.045, o + 0.015, 0.092, 0.098, 0.05), -ell(r, u - 0.05, o - 0.045, 0.052, 0.058, 0.03), 0.014)
    case 'muzzle': return ell(r, u, o - 0.015, 0.115, 0.082, 0.095)
    case 'snout': { const t = max(0, min(1, (o + 0.02) / 0.19)), q = o + 0.02 - 0.19 * t; return (hypot(r / (1 + 0.22 * (1 - t)), u + 0.022 * t - 0.012, q) - (0.098 - 0.062 * t)) * 0.85 } // drawn out between two paws, down to where the nose goes
    case 'stub': return hypot(r, u, o - 0.055) - 0.088
    case 'paw': { const d = ell(r + 0.012 * sin(u * 17), u, o - 0.012, 0.066, 0.112, 0.062); return smax(d, -ell(abs(r) - 0.024, u + 0.095, o - 0.055, 0.011, 0.045, 0.03), 0.014) } // pressed on, not laid on; two strokes of a thumb for the toes
    case 'dent': return hypot(r, u, o - 0.012) - 0.05
    case 'brush': { let d = 9; for (let i = 0; i <= 5; i++) { const v = i / 5, R = 0.05 + 0.078 * sin(PI * min(1, 0.05 + 0.86 * v)) - (i === 5 ? 0.036 : 0); d = smin(d, hypot(r, u - 0.40 * v ** 1.7, o - 0.02 - 0.30 * sin(v * 1.9)) - R, 0.07) } return d }
  }
}
/** The parts of a man after `soft` 0..1 of melting: everything a little lower, rounder and grown together, and nothing ever down. */
export class Body {
  /** the balls as they were rolled, before any thaw */ raw: { x: number; y: number; z: number; r: number }[] = []; /** for a while only the balls count: a scarf goes round a neck, not round a tail */ bare = false; b: B[] = []; p: P[] = []; readonly soft: number; low = -0.12; top = 0; wide = 0; private gx: number; private gz: number; private gr?: number[]; private lx = 0; private lz = 0
  constructor(m: Pick<Man, 'balls' | 'ops' | 'gx' | 'gz' | 'gr'>, soft = 0) {
    this.soft = soft; this.gx = m.gx; this.gz = m.gz; this.gr = m.gr; this.raw = m.balls; { const a = (m.balls[0]?.s ?? 0) * 2.4; this.lx = Math.sin(a); this.lz = Math.cos(a) } const w = m.balls.map(o => unpack(o.w)); for (const a of w) for (let i = 0; i < CELLS; i++) a[i] = 1 + (a[i] - 1) * (1 - 0.6 * soft)
    m.balls.forEach((o, i) => { const c = this.sink([o.x, o.y, o.z]); this.b.push({ x: c[0], y: c[1], z: c[2], r: o.r * thaw(i, m.balls.length, soft), w: w[i], s: o.s, m: turn(o.q) }) })
    for (const o of m.ops) if (o.t !== 'thing') { const c = this.sink([o.x, o.y, o.z]), k = o.k * (1 - 0.12 * soft); this.p.push({ t: o.t, x: c[0], y: c[1], z: c[2], k, m: frame(o.t === 'point' || o.t === 'long' || o.t === 'round' ? [o.n[0], o.n[1] * 0.35, o.n[2]] : o.n, o.a), reach: REACH[o.t] * k + 0.06 }) }
    for (const o of this.b) { this.top = max(this.top, o.y + o.r * 1.2); this.wide = max(this.wide, hypot(o.x, o.z) + o.r * 1.25 + 0.3) } for (const o of this.p) { this.top = max(this.top, o.y + o.reach); this.wide = max(this.wide, max(abs(o.x), abs(o.z)) + o.reach) } if (this.b[0]) this.low = min(-0.1, this.b[0].y - this.b[0].r)
  }
  /** Where a point of it has come down to. */
  sink(p: number[]) { const s = this.soft, k = 1 - 0.17 * s, l = 0.10 * s * p[1]; return [p[0] + l * this.lx, p[1] * k, p[2] + l * this.lz] }
  ground(x: number, z: number) { const s = this.gx * x + this.gz * z, G = this.gr; if (!G) return s; const a = (Math.atan2(x, z) / PI * 4 + 8) % 8, i = Math.floor(a), f = a - i; return s + (G[i % 8] * (1 - f) + G[(i + 1) % 8] * f) * min(1.6, (x * x + z * z) / 0.49) }
  at(x: number, y: number, z: number): number {
    let d = 9; const { soft } = this, join = 0.05 + 0.115 * soft
    for (const o of this.b) { const X = x - o.x, Y = y - o.y, Z = z - o.z, l = sqrt(X * X + Y * Y + Z * Z); let e = l - o.r; if (e < 0.24 && e > -0.3 * o.r - 0.05) { const m = o.m, u = m[0] * X + m[1] * Y + m[2] * Z, v = m[3] * X + m[4] * Y + m[5] * Z, w = m[6] * X + m[7] * Y + m[8] * Z, R = o.r * outAt(o.w, u, v, w); e = l - R; if (e < 0.06 && e > -0.06) e -= rough(u, v, w, o.s, soft); e *= 0.9 } else e = max(e - 0.12, e < 0 ? e : 0) + (e < 0 ? 0 : 0.0); d = d > 8 ? e : smin(d, e, join) }
    if (!this.bare && this.gr && this.b[0] && y < this.b[0].y + 0.1) { const g = y - this.ground(x, z), o = this.b[0], q = hypot(x - o.x, z - o.z), R = o.r * 0.74, h = 0.6 + 0.8 * noise3(x * 2.6 + o.s, 0.5, z * 2.6), t = max(0, q - R) / (0.115 + 0.05 * h + 0.05 * soft), lie = (0.12 + 0.05 * soft) * h * exp(-t * t) - 0.016 - 0.10 * max(0, q - R - 0.12) + noise3(x * 15, y * 15, z * 15) * 0.012; if (g < 0.4) d = smin(d, max((g - lie) * 0.85, q - R - 0.62), 0.09 + 0.05 * soft) } // the snow it was pressed into, thrown up a little round its foot
    if (!this.bare) for (const o of this.p) { const X = x - o.x, Y = y - o.y, Z = z - o.z; const far = sqrt(X * X + Y * Y + Z * Z) - o.reach; if (far > 0) { if (o.t !== 'dent') d = min(d, far + 0.05); continue } const m = o.m, i = 1 / o.k, r = (m[0] * X + m[1] * Y + m[2] * Z) * i, u = (m[3] * X + m[4] * Y + m[5] * Z) * i, w = (m[6] * X + m[7] * Y + m[8] * Z) * i, e = lump(o.t, r, u, w) * o.k; if (o.t === 'dent') d = smax(d, -e, 0.02); else d = smin(d, e + rough(X, Y, Z, 3, soft) * 0.7, (o.t === 'paw' ? 0.042 : o.t === 'stub' || o.t === 'muzzle' ? 0.05 : 0.03) + 0.05 * soft) }
    return d
  }
  slope(x: number, y: number, z: number, e = 0.012): [number, number, number] { const a = this.at(x + e, y, z) - this.at(x - e, y, z), b = this.at(x, y + e, z) - this.at(x, y - e, z), c = this.at(x, y, z + e) - this.at(x, y, z - e), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l] }
  /** Where a ray first meets it, or -1. */
  hit(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, far = 9) { let t = 0; for (let n = 0; n < 140 && t < far; n++) { const d = this.at(ox + dx * t, oy + dy * t, oz + dz * t); if (d < 0.0015) return t; t += max(0.003, d * 0.75) } return -1 }
  /** The point of the skin next to p, going along n. */
  onto(p: number[], n: number[]) { if (!this.b.length) return p; let [x, y, z] = p; for (let i = 0; i < 24; i++) { const d = this.at(x, y, z); if (abs(d) < 0.0015) break; const s = max(-0.05, min(0.05, d * 0.8)); x -= n[0] * s; y -= n[1] * s; z -= n[2] * s } return [x, y, z] }
}
export interface Skin { P: Float32Array; N: Float32Array; A: Float32Array; I: Uint32Array }
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]] as const, S = 8
/** One skin: a point in every cell the surface runs through, drawn to where it runs. Blocks far from the surface are passed over. A: how much sky it sees, height over the ground. */
export function skin(b: Body, cell: number): Skin {
  const W = b.wide + cell * 2, x0 = -W, y0 = b.low - cell * 2, nx = Math.ceil(2 * W / cell / S) * S + 1, ny = Math.ceil((b.top - y0 + cell * 3) / cell / S) * S + 1, D = new Float32Array(nx * nx * ny).fill(9), sy = nx, sz = nx * ny, half = S * cell / 2, live = new Uint8Array(D.length), blocks: number[] = []
  for (let k = 0; k < nx - 1; k += S) for (let j = 0; j < ny - 1; j += S) for (let i = 0; i < nx - 1; i += S) { const cx = x0 + i * cell + half, cy = y0 + j * cell + half, cz = x0 + k * cell + half; if (cy + half < b.ground(cx, cz) - 0.12 || abs(b.at(cx, cy, cz)) > half * 1.75 + 0.05) continue; blocks.push(i, j, k); for (let c = k; c <= k + S; c++) for (let q = j; q <= j + S; q++) { let o = (c * ny + q) * nx + i; for (let a = i; a <= i + S; a++, o++) if (!live[o]) { live[o] = 1; D[o] = b.at(x0 + a * cell, y0 + q * cell, x0 + c * cell) } } }
  const P: number[] = [], N: number[] = [], A: number[] = [], I: number[] = [], id = new Int32Array(D.length).fill(-1)
  for (let n = 0; n < blocks.length; n += 3) for (let k = blocks[n + 2]; k < blocks[n + 2] + S; k++) for (let j = blocks[n + 1]; j < blocks[n + 1] + S; j++) for (let i = blocks[n]; i < blocks[n] + S; i++) {
    const q = (k * ny + j) * nx + i, c = [D[q], D[q + 1], D[q + sy], D[q + sy + 1], D[q + sz], D[q + sz + 1], D[q + sz + sy], D[q + sz + sy + 1]]; let m = 0; for (let e = 0; e < 8; e++) if (c[e] < 0) m++; if (m === 0 || m === 8) continue
    let x = 0, y = 0, z = 0, w = 0; for (const [a, e] of EDGES) if (c[a] < 0 !== c[e] < 0) { const t = c[a] / (c[a] - c[e]); x += (a & 1) + ((e & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((e >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((e >> 2) - (a >> 2)) * t; w++ }
    x = x0 + (i + x / w) * cell; y = y0 + (j + y / w) * cell; z = x0 + (k + z / w) * cell; const g = y - b.ground(x, z), s = b.slope(x, y, z, cell * 0.6); let ao = 1; for (const [h, f] of [[0.05, 3.4], [0.13, 1.7], [0.28, 0.7]]) ao -= max(0, h - min(b.at(x + s[0] * h, y + s[1] * h, z + s[2] * h), g + s[1] * h + 0.02)) * f
    // where it runs out it is lit as the ground is, or one would see a rim
    if (g < 0.13) { const e = 0.08, G = [b.ground(x - e, z) - b.ground(x + e, z), 2 * e, b.ground(x, z - e) - b.ground(x, z + e)], l = hypot(...G), f = 1 - max(0, min(1, (g - 0.012) / 0.118)), k = f * f * (3 - 2 * f); for (const h of [0, 1, 2]) s[h] += (G[h] / l - s[h]) * k; const m = hypot(...s) || 1; for (const h of [0, 1, 2]) s[h] /= m; ao += (1 - ao) * k * 0.45 }
    id[q] = P.length / 3; P.push(x, y, z); N.push(s[0], s[1], s[2]); A.push(max(0.2, ao), g)
  }
  const quad = (a: number, c: number, e: number, f: number, flip: boolean) => { a = id[a]; c = id[c]; e = id[e]; f = id[f]; if (a < 0 || c < 0 || e < 0 || f < 0) return; if (flip) I.push(a, e, c, e, a, f); else I.push(a, c, e, e, f, a) }
  for (let n = 0; n < blocks.length; n += 3) for (let k = blocks[n + 2]; k < blocks[n + 2] + S; k++) for (let j = blocks[n + 1]; j < blocks[n + 1] + S; j++) for (let i = blocks[n]; i < blocks[n] + S; i++) { if (!i || !j || !k) continue; const q = (k * ny + j) * nx + i, v = D[q] < 0; if (v !== D[q + 1] < 0) quad(q - sy - sz, q - sz, q, q - sy, !v); if (v !== D[q + sy] < 0) quad(q - 1 - sz, q - 1, q, q - sz, !v); if (v !== D[q + sz] < 0) quad(q - 1 - sy, q - sy, q, q - 1, !v) }
  return { P: new Float32Array(P), N: new Float32Array(N), A: new Float32Array(A), I: new Uint32Array(I) }
}

// ------------------------------------------------------------------ rolling
/** Where the snow it is pushed through is taken up. d: metres rolled; dn: which way is down, in the ball's own frame. Gives back the new radius. `deep` 0..1: how much there is to take. */
export function gain(w: Float32Array, r: number, d: number, dn: number[], deep: number) {
  const lane = 2 * sqrt(2 * r * 0.05), dr = d * deep * lane * 0.05 * 1.9 / (4 * PI * r * r) * max(0, min(1, (0.64 - r) / 0.1)), wide = max(0.10, min(0.6, 0.07 / r)); let sum = 0, all = 0; const g = new Float32Array(CELLS)
  for (let i = 0; i < CELLS; i++) { const c = DIRS[i * 3] * dn[0] + DIRS[i * 3 + 1] * dn[1] + DIRS[i * 3 + 2] * dn[2]; sum += g[i] = exp(-(1 - c) / wide) }
  const k = dr / r * CELLS / sum, even = min(1, d * 0.35 / r * 0.42); for (let i = 0; i < CELLS; i++) { w[i] += g[i] * k; w[i] += (1 - w[i]) * even * (abs(w[i] - 1) > 0.1 ? 1 : 0.35); all += w[i] } all /= CELLS; for (let i = 0; i < CELLS; i++) w[i] = max(LO + 0.05, min(HI - 0.05, w[i] / all)); return r * all
}
export const mass = (r: number) => 4.19 * r ** 3
/** What somebody would take it for, from what is on it. */
export type Kin = 'rabbit' | 'fox' | 'cat' | 'mouse' | 'bear' | 'somebody'
export function kin(m: Man): Kin { const n = (t: Lump) => m.ops.filter(o => o.t === t).length; if (n('long') > 1) return 'rabbit'; if (n('point') > 1) return n('brush') || n('snout') ? 'fox' : 'cat'; if (n('round') > 1) return m.balls.some(b => b.r > 0.36) ? 'bear' : 'mouse'; return 'somebody' }
