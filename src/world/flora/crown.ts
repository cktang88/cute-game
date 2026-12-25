/** Sculpted crowns. Leaf masses are joined by a distance field, skinned with a coarse opaque hull and shingled with leaf sprays.
 *  Every vertex carries how open the crown is in each direction (four numbers), so the lit side follows the sun. */
import { MODE, norm, type Builder, type V } from './geo.ts'
export interface Mass { p: V; r: number; /** height as a share of width */ q: number }
export interface Skin { p: V; n: V; o: readonly [number, number, number, number]; rank: number; size: number; roll: number; low: number }
const DIRS: V[] = Array.from({ length: 18 }, (_, i) => { const y = 1 - (i + 0.5) / 9, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r] })
export class Crown {
  lo: number[]; hi: number[]; /** masses that matter where we are working */ private near: Mass[]
  constructor(public m: Mass[], /** the big masses, which cast the broad shade */ public big: Mass[], public k: number, public rough: number, public seed: number) {
    this.near = m; this.lo = [0, 1, 2].map(a => Math.min(...m.map(q => q.p[a] - q.r * (a === 1 ? Math.max(1, q.q) : 1))) - 0.5); this.hi = [0, 1, 2].map(a => Math.max(...m.map(q => q.p[a] + q.r * (a === 1 ? Math.max(1, q.q) : 1))) + 0.5)
  }
  /** Smooth union of flattened balls; undersides are flatter than tops. Creases stay readable because k is small. */
  d(x: number, y: number, z: number) {
    let d = 1e3; const k = this.k
    for (const q of this.near) { const dx = x - q.p[0], dz = z - q.p[2], dy0 = y - q.p[1], sq = dy0 < 0 ? q.q * 0.72 : q.q, dy = dy0 / sq, far = Math.abs(dy0) - q.r - k * 2; if (far > d) continue
      const l = Math.sqrt(dx * dx + dy * dy + dz * dz), e = (l - q.r) * (0.5 + 0.5 * sq), h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25 }
    return d - this.rough * 0.42 * Math.sin(x * 1.7 + this.seed + y * 0.8) * Math.sin(z * 1.9 - y * 1.1 + this.seed * 2)
  }
  grad(p: V, d0 = this.d(p[0], p[1], p[2])): V { const e = 0.07, [x, y, z] = p; return norm([this.d(x + e, y, z) - d0, this.d(x, y + e, z) - d0, this.d(x, y, z + e) - d0]) }
  /** Openness as a first-order function of direction: x y z slope, w average. */
  open(p: V, n: V): readonly [number, number, number, number] {
    let w = 0, X = 0, Y = 0, Z = 0; const ox = p[0] + n[0] * 0.3, oy = p[1] + n[1] * 0.3, oz = p[2] + n[2] * 0.3
    for (const d of DIRS) { let v = 1
      for (const q of this.big) { const cx = q.p[0] - ox, cy = (q.p[1] - oy), cz = q.p[2] - oz, t = cx * d[0] + cy * d[1] + cz * d[2]; if (t <= 0) continue
        const m2 = cx * cx + cy * cy + cz * cz - t * t, R = q.r * 1.02; if (m2 >= R * R) continue; const s = 1 - Math.sqrt(Math.max(0, m2)) / R; v *= 1 - Math.min(1, s * 2.4) * Math.min(1, t / (R * 0.5)); if (v < 0.02) break }
      w += v; X += v * d[0]; Y += v * d[1]; Z += v * d[2] }
    // Part of the slope belongs to the whole crown, so light rolls over it as one volume and not mass by mass.
    const k = 0.62 * 3 / DIRS.length, g = (i: number) => 0.62 * (p[i] - (this.lo[i] + this.hi[i]) / 2) / ((this.hi[i] - this.lo[i]) / 2); return [X * k + g(0), Y * k + g(1) * 0.85, Z * k + g(2), w / DIRS.length]
  }
  /** Naive surface nets. */
  hull(cell: number, inset = 0) {
    const n = [0, 1, 2].map(a => Math.ceil((this.hi[a] - this.lo[a]) / cell) + 2), [nx, ny, nz] = n, at = (i: number, j: number, k: number) => (k * ny + j) * nx + i, f = new Float32Array(nx * ny * nz), P: V[] = [], id = new Int32Array(nx * ny * nz).fill(-1), T: number[] = []
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) f[at(i, j, k)] = this.d(this.lo[0] + i * cell, this.lo[1] + j * cell, this.lo[2] + k * cell) + inset
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let c = 0, x = 0, y = 0, z = 0
      const e = (a: number, b: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number) => { const u = f[a], v = f[b]; if (u < 0 === v < 0) return; const t = u / (u - v); c++; x += ax + (bx - ax) * t; y += ay + (by - ay) * t; z += az + (bz - az) * t }
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { e(at(i, j + a, k + b), at(i + 1, j + a, k + b), 0, a, b, 1, a, b); e(at(i + a, j, k + b), at(i + a, j + 1, k + b), a, 0, b, a, 1, b); e(at(i + a, j + b, k), at(i + a, j + b, k + 1), a, b, 0, a, b, 1) }
      if (c) { id[at(i, j, k)] = P.length; P.push([this.lo[0] + (i + x / c) * cell, this.lo[1] + (j + y / c) * cell, this.lo[2] + (k + z / c) * cell]) } }
    const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? T.push(a, c, b, a, d, c) : T.push(a, b, c, a, c, d) }
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = f[at(i, j, k)] < 0
      if (s !== f[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s)
      if (s !== f[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s)
      if (s !== f[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s) }
    return { P, T }
  }
  /** Even points over the visible surface, in an order where any prefix is still even. */
  skin(spacing: number, r: () => number): Skin[] {
    const out: Skin[] = [], g = spacing, grid = new Map<number, V[]>(), key = (p: V) => Math.floor(p[0] / g + 64) * 16384 + Math.floor(p[1] / g + 64) * 128 + Math.floor(p[2] / g + 64), y0 = this.lo[1], H = this.hi[1] - y0
    for (const q of this.m) { this.near = this.m.filter(o => Math.hypot(o.p[0] - q.p[0], o.p[1] - q.p[1], o.p[2] - q.p[2]) < o.r + q.r + this.k * 2); const N = Math.ceil(11 * q.r * q.r / (g * g)), a0 = r() * 6.28
      for (let i = 0; i < N; i++) { const u = 1 - 2 * (i + 0.5) / N, w = Math.sqrt(1 - u * u), a = a0 + i * 2.39996; let p: V = [q.p[0] + Math.cos(a) * w * q.r, q.p[1] + u * q.r * (u < 0 ? q.q * 0.72 : q.q), q.p[2] + Math.sin(a) * w * q.r]
        let d = this.d(...p); if (d < -this.k * 0.6) continue; let n = this.grad(p, d); for (let s = 0; s < 3 && Math.abs(d) > 0.05; s++) { p = [p[0] - n[0] * d * 1.1, p[1] - n[1] * d * 1.1, p[2] - n[2] * d * 1.1]; d = this.d(...p) } if (Math.abs(d) > 0.2) continue
        const kx = Math.floor(p[0] / g + 64), ky = Math.floor(p[1] / g + 64), kz = Math.floor(p[2] / g + 64); let ok = true
        for (let A = -1; A < 2 && ok; A++) for (let B = -1; B < 2 && ok; B++) for (let C = -1; C < 2 && ok; C++) { const l = grid.get((kx + A) * 16384 + (ky + B) * 128 + kz + C); if (l) for (const o of l) if ((o[0] - p[0]) ** 2 + (o[1] - p[1]) ** 2 + (o[2] - p[2]) ** 2 < g * g) { ok = false; break } }
        if (!ok) continue; const h = key(p); let l = grid.get(h); if (!l) grid.set(h, l = []); l.push(p); n = this.grad(p, d)
        out.push({ p, n, o: this.open(p, n), rank: 0, size: 0.8 + 0.45 * r(), roll: r(), low: Math.min(1, Math.max(0, (p[1] - y0) / H)) }) } }
    this.near = this.m; for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]] } out.forEach((q, i) => { q.rank = i / out.length })
    return out
  }
}
export interface Look { layer: number; wall: number; kind: number; /** 0 lies flat .. 1 stands out */ stand: number; /** how much tips hang */ hang: number; aspect?: number; /** blossom: round clusters that face the viewer (corner z = 1 marks them) */ comb?: boolean; puff?: boolean }
/** One leaf spray: a quad rooted on the hull, tip leaning out and down like a shingle. Which of the four painted sprays comes from roll. */
export function spray(b: Builder, s: Skin, size: number, L: Look, sway: number) {
  const n = s.n, a = s.roll * 6.283, up: V = Math.abs(n[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], T = norm([up[1] * n[2] - up[2] * n[1], up[2] * n[0] - up[0] * n[2], up[0] * n[1] - up[1] * n[0]]), B: V = [n[1] * T[2] - n[2] * T[1], n[2] * T[0] - n[0] * T[2], n[0] * T[1] - n[1] * T[0]]
  // Azimuth is random near the top and settles downhill on the flanks.
  const side = Math.sqrt(Math.max(0, 1 - n[1] * n[1])) * L.hang, c0 = Math.cos(a), s0 = Math.sin(a) - side * 1.5, m = Math.hypot(c0, s0) || 1, t: [number, number, number] = [(T[0] * c0 + B[0] * s0) / m, (T[1] * c0 + B[1] * s0) / m, (T[2] * c0 + B[2] * s0) / m]
  if (L.comb) { const q = Math.hypot(s.p[0], s.p[2]) || 1, g = (s.roll - 0.5) * 1.3, ox = (s.p[0] * Math.cos(g) - s.p[2] * Math.sin(g)) / q, oz = (s.p[0] * Math.sin(g) + s.p[2] * Math.cos(g)) / q, dn = -0.45 + 0.3 * ((s.roll * 13) % 1), k = ox * n[0] + dn * n[1] + oz * n[2]; if (Math.abs(k) < 0.9) { const e = norm([ox - n[0] * k * 0.8, dn - n[1] * k * 0.8, oz - n[2] * k * 0.8]); t[0] = e[0]; t[1] = e[1]; t[2] = e[2] } } // needles sweep out along the bough and droop
  const st = L.stand * (0.55 + 0.9 * ((s.roll * 7.3) % 1)), u = norm([t[0] + n[0] * st, t[1] + n[1] * st, t[2] + n[2] * st]), w: V = norm([n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]])
  const h = size * s.size, W = h * (L.aspect ?? 1) * 0.5, cell = Math.floor(s.roll * 97) % 4, cx = (cell & 1) * 0.5, cy = (cell >> 1) * 0.5, id: number[] = [], sink = 0.24
  const pc = Math.cos(a) * h * 0.5, ps = Math.sin(a) * h * 0.5
  for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) id.push(b.v(s.p, { n, c: [s.o[0], s.o[1], s.o[2]], ao: s.o[3], uv: [cx + (x * 0.5 + 0.5) * 0.5, cy + y * 0.5], corner: L.puff ? [x * pc - (y * 2 - 1) * ps, x * ps + (y * 2 - 1) * pc, 1] : [w[0] * x * W + u[0] * h * (y - sink), w[1] * x * W + u[1] * h * (y - sink), w[2] * x * W + u[2] * h * (y - sink)], sway, flutter: y ? 0.03 : 0.004, layer: L.layer, mode: MODE.spray + L.kind / 16 }))
  b.quad(id[0], id[1], id[2], id[3])
}
export function hullInto(b: Builder, C: Crown, cell: number, inset: number, L: Look, sway: (y: number) => number, /** smaller loose pieces are dropped */ crumb = 28) {
  const { P, T: all } = C.hull(cell, inset), base = b.count
  // Crumbs of wall that lost their mass would hang in the air as slabs: keep only pieces of some size.
  const up = P.map((_, i) => i), root = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }, size = new Map<number, number>(), T: number[] = []
  for (let i = 0; i < all.length; i += 3) { up[root(all[i])] = root(all[i + 1]); up[root(all[i + 1])] = root(all[i + 2]) }
  for (let i = 0; i < all.length; i += 3) { const k = root(all[i]); size.set(k, (size.get(k) ?? 0) + 1) }
  for (let i = 0; i < all.length; i += 3) if (size.get(root(all[i]))! >= crumb) T.push(all[i], all[i + 1], all[i + 2])
  for (const p of P) { const n = C.grad(p), o = C.open(p, n); b.v(p, { n, c: [o[0], o[1], o[2]], ao: o[3], uv: [0, 0], sway: sway(p[1]), flutter: 0, layer: L.wall, mode: MODE.hull + L.kind / 16 }) }
  for (const i of T) b.i.push(base + i)
}

/** A curtain of hanging shoots, rooted on the rim of a mass. */
export function strand(b: Builder, s: Skin, len: number, width: number, L: Look, sway: number) {
  const n = norm([s.n[0], 0.15, s.n[2]]), w = norm([s.n[2] + 0.4 * (s.roll - 0.5), 0, -s.n[0]]), u = Math.floor(s.roll * 97) % 4 * 0.25, id: number[] = [], seg = 2
  for (let j = 0; j <= seg; j++) for (const x of [-1, 1]) { const t = j / seg, out = 0.35 * Math.sin(t * 1.9) * len * 0.3; id.push(b.v(s.p, { n, c: [s.o[0], s.o[1] , s.o[2]], ao: s.o[3], uv: [u + (x * 0.5 + 0.5) * 0.25, 1 - t], corner: [w[0] * x * width / 2 + n[0] * out, 0.25 - len * t, w[2] * x * width / 2 + n[2] * out], sway: sway * (1 + t * 0.5), flutter: 0.1 * t * t, layer: L.layer, mode: MODE.spray + L.kind / 16 })) }
  for (let j = 0; j < seg; j++) b.quad(id[j * 2], id[j * 2 + 1], id[j * 2 + 3], id[j * 2 + 2])
}
/** A hull for tall crowns gathered round one stem: rings of outermost radii, so thin boughs survive at any triangle count. */
export function ringsInto(b: Builder, C: Crown, stem: (y: number) => V, rows: number, cols: number, inset: number, L: Look, sway: (y: number) => number) {
  const y0 = C.lo[1] + 0.55, y1 = C.hi[1] - 0.5, base = b.count, W = cols + 1
  for (let j = 0; j <= rows; j++) { const t = j / rows, y = y0 + (y1 - y0) * Math.pow(t, 0.92), c = stem(y)
    for (let k = 0; k <= cols; k++) { const a = ((k % cols) + (j % 2) * 0.5) / cols * 6.28319, ca = Math.cos(a), sa = Math.sin(a); let R = 0.05
      if (j < rows) for (let q = C.hi[0] - C.lo[0]; q > 0.1; q -= 0.22) if (C.d(c[0] + ca * q * 0.5, y, c[2] + sa * q * 0.5) < 0.12 - inset) { R = q * 0.5; break }
      if (rows < 13) R *= j % 2 ? 0.66 : 1.16 // few rings: skirts of boughs instead of a smooth spindle
      const p: V = [c[0] + ca * R, y - (rows < 13 && !(j % 2) && j > 0 ? 0.35 : 0), c[2] + sa * R], n = norm([ca, 0.45, sa]), o = C.open(p, n); b.v(p, { n, c: [o[0], o[1], o[2]], ao: o[3], uv: [0, 0], sway: sway(y), layer: L.wall, mode: MODE.hull + L.kind / 16 }) } }
  for (let j = 0; j < rows; j++) for (let k = 0; k < cols; k++) { const q = base + j * W + k; if (j % 2) { b.tri(q, q + W + 1, q + 1); if (j < rows - 1) b.tri(q, q + W, q + W + 1) } else { b.tri(q, q + W, q + 1); if (j < rows - 1) b.tri(q + 1, q + W, q + W + 1) } }
}
/** A hull for round crowns at a distance: a ball of f*f*20 triangles pulled in from outside onto the leaf masses. Always closed and always smooth. */
export function wrapInto(b: Builder, C: Crown, f: number, inset: number, L: Look, sway: (y: number) => number) {
  const c = [0, 1, 2].map(i => (C.lo[i] + C.hi[i]) / 2), e = [0, 1, 2].map(i => (C.hi[i] - C.lo[i]) / 2), g = (1 + Math.sqrt(5)) / 2, ids = new Map<string, number>()
  const I: V[] = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]]
  const at = (p: V) => { const u = norm(p), key = u.map(v => Math.round(v * 500)).join(), had = ids.get(key); if (had !== undefined) return had
    let t = 1.25; for (let i = 0; i < 40 && t > 0.12; i++) { const d = C.d(c[0] + u[0] * e[0] * t, c[1] + u[1] * e[1] * t, c[2] + u[2] * e[2] * t) + inset; if (d < 0.04) break; t -= Math.max(0.02, d * 0.6 / Math.max(...e)) }
    const q: V = [c[0] + u[0] * e[0] * t, c[1] + u[1] * e[1] * t, c[2] + u[2] * e[2] * t], G = C.grad(q), n = norm([G[0] + u[0] * 0.8, G[1] + u[1] * 0.8, G[2] + u[2] * 0.8]), o = C.open(q, n)
    const id = b.v(q, { n, c: [o[0], o[1], o[2]], ao: o[3], uv: [0, 0], sway: sway(q[1]), layer: L.wall, mode: MODE.hull + L.kind / 16 }); ids.set(key, id); return id }
  for (const [A, B, D] of [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]) {
    const P = (i: number, j: number) => at([0, 1, 2].map(k => (I[A][k] * (f - i - j) + I[B][k] * i + I[D][k] * j) / f) as unknown as V)
    for (let i = 0; i < f; i++) for (let j = 0; j < f - i; j++) { b.tri(P(i, j), P(i + 1, j), P(i, j + 1)); if (i + j < f - 1) b.tri(P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)) } }
}
