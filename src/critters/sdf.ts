/** Smooth-blended distance fields and a sparse surface-nets mesher. Critter bodies are sculpted from these so every joint is one continuous skin. */
export type P3 = readonly [number, number, number]
export interface Part {
  bone: number
  /** ellipsoid: a = centre, r = radii, rot = euler. cone: capsule from a to b with radii r[0], r[1]. */
  a: P3; b?: P3; r: readonly number[]; rot?: P3
  /** blend radius with everything before it */ k?: number
  /** carve instead of add */ cut?: boolean
  /** hair length in metres and the way it lies */ len?: number; flow?: P3
  tag?: string
}
interface C { p: Part; cx: number; cy: number; cz: number; R: number; m: Float64Array | null; k: number; ba: number[]; l2: number }
export class Field {
  parts: C[]
  constructor(parts: Part[]) {
    this.parts = parts.map(p => {
      const b = p.b, c = b ? [(p.a[0] + b[0]) / 2, (p.a[1] + b[1]) / 2, (p.a[2] + b[2]) / 2] : p.a
      const ba = b ? [b[0] - p.a[0], b[1] - p.a[1], b[2] - p.a[2]] : [0, 0, 0], l2 = ba[0] ** 2 + ba[1] ** 2 + ba[2] ** 2
      let m: Float64Array | null = null
      if (p.rot) { // inverse of Rz*Ry*Rx = transpose
        const [x, y, z] = p.rot, a = Math.cos(x), s = Math.sin(x), e = Math.cos(y), f = Math.sin(y), g = Math.cos(z), h = Math.sin(z)
        m = new Float64Array([g * e, h * e, -f, g * f * s - h * a, h * f * s + g * a, e * s, g * f * a + h * s, h * f * a - g * s, e * a])
      }
      return { p, cx: c[0], cy: c[1], cz: c[2], R: b ? Math.sqrt(l2) / 2 + Math.max(p.r[0], p.r[1]) : Math.max(...p.r), m, k: p.k ?? 0.04, ba, l2 }
    })
  }
  /** Distance to one part. */
  one(c: C, x: number, y: number, z: number) {
    const p = c.p, r = p.r; let X = x - p.a[0], Y = y - p.a[1], Z = z - p.a[2]
    if (p.b) {
      const t = Math.max(0, Math.min(1, (X * c.ba[0] + Y * c.ba[1] + Z * c.ba[2]) / (c.l2 || 1))); X -= c.ba[0] * t; Y -= c.ba[1] * t; Z -= c.ba[2] * t
      return Math.sqrt(X * X + Y * Y + Z * Z) - (r[0] + (r[1] - r[0]) * t)
    }
    const m = c.m; if (m) { const a = m[0] * X + m[1] * Y + m[2] * Z, b = m[3] * X + m[4] * Y + m[5] * Z; Z = m[6] * X + m[7] * Y + m[8] * Z; X = a; Y = b }
    const ax = X / r[0], ay = Y / r[1], az = Z / r[2], k0 = Math.sqrt(ax * ax + ay * ay + az * az), k1 = Math.sqrt((ax / r[0]) ** 2 + (ay / r[1]) ** 2 + (az / r[2]) ** 2)
    return k1 < 1e-9 ? -Math.min(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1
  }
  at(x: number, y: number, z: number) {
    let d = 9
    for (const c of this.parts) {
      const k = c.k, dx = x - c.cx, dy = y - c.cy, dz = z - c.cz
      if (!c.p.cut) { const q = d + k + c.R; if (q > 0 && dx * dx + dy * dy + dz * dz > q * q) continue }
      const e = this.one(c, x, y, z)
      if (c.p.cut) { const h = Math.max(k - Math.abs(-e - d), 0) / k; d = Math.max(d, -e) + h * h * k * 0.25 }
      else { const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25 }
    }
    return d
  }
  grad(x: number, y: number, z: number, o: number[] | Float32Array, i = 0) {
    const e = 0.004, a = this.at(x + e, y - e, z - e), b = this.at(x - e, y - e, z + e), c = this.at(x - e, y + e, z - e), d = this.at(x + e, y + e, z + e)
    const nx = a - b - c + d, ny = -a - b + c + d, nz = -a + b - c + d, l = Math.hypot(nx, ny, nz) || 1
    o[i] = nx / l; o[i + 1] = ny / l; o[i + 2] = nz / l
  }
  /** March from o along unit d to the surface. */
  ray(o: P3, d: P3, max = 2): { p: [number, number, number]; n: [number, number, number] } | null {
    let t = 0
    for (let i = 0; i < 90 && t < max; i++) {
      const s = this.at(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t)
      if (s < 0.0006) { const p: [number, number, number] = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t], n: [number, number, number] = [0, 0, 0]; this.grad(...p, n); return { p, n } }
      t += s * 0.75
    }
    return null
  }
  /** From inside, out to the last surface in direction d. */
  out(o: P3, d: P3, max = 0.9) { return this.ray([o[0] + d[0] * max, o[1] + d[1] * max, o[2] + d[2] * max], [-d[0], -d[1], -d[2]], max * 1.2) }
  /** From inside, the first way out in direction d. */
  exit(o: P3, d: P3, max = 0.6): [number, number, number] {
    let a = 0, b = 0.01; while (b < max && this.at(o[0] + d[0] * b, o[1] + d[1] * b, o[2] + d[2] * b) < 0) { a = b; b += 0.012 }
    for (let i = 0; i < 7; i++) { const m = (a + b) / 2; if (this.at(o[0] + d[0] * m, o[1] + d[1] * m, o[2] + d[2] * m) < 0) a = m; else b = m }
    return [o[0] + d[0] * a, o[1] + d[1] * a, o[2] + d[2] * a]
  }
  mesh(cell: number) {
    const lo = [9, 9, 9], hi = [-9, -9, -9]
    for (const c of this.parts) if (!c.p.cut) [c.cx, c.cy, c.cz].forEach((v, i) => { lo[i] = Math.min(lo[i], v - c.R - cell * 2); hi[i] = Math.max(hi[i], v + c.R + cell * 2) })
    const B = 4, nb = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / cell / B)), nx = nb[0] * B + 1, ny = nb[1] * B + 1, nz = nb[2] * B + 1
    const g = new Float32Array(nx * ny * nz).fill(1), on = new Uint8Array(nb[0] * nb[1] * nb[2]), id = new Int32Array(nx * ny * nz).fill(-1)
    const reach = cell * B * 0.87 * 1.7
    for (let k = 0; k < nb[2]; k++) for (let j = 0; j < nb[1]; j++) for (let i = 0; i < nb[0]; i++) {
      const d = this.at(lo[0] + (i + 0.5) * B * cell, lo[1] + (j + 0.5) * B * cell, lo[2] + (k + 0.5) * B * cell)
      if (Math.abs(d) > reach) { if (d < 0) for (let c = 0; c <= B; c++) for (let b = 0; b <= B; b++) for (let a = 0; a <= B; a++) { const q = ((k * B + c) * ny + j * B + b) * nx + i * B + a; if (g[q] === 1) g[q] = -1 } continue }
      on[(k * nb[1] + j) * nb[0] + i] = 1
      for (let c = 0; c <= B; c++) for (let b = 0; b <= B; b++) for (let a = 0; a <= B; a++) {
        const x = i * B + a, y = j * B + b, z = k * B + c, q = (z * ny + y) * nx + x
        if (g[q] === 1 || g[q] === -1) g[q] = this.at(lo[0] + x * cell, lo[1] + y * cell, lo[2] + z * cell)
      }
    }
    const pos: number[] = [], idx: number[] = [], cells: number[] = []
    const off = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      if (!on[((k >> 2) * nb[1] + (j >> 2)) * nb[0] + (i >> 2)]) continue
      const q = (k * ny + j) * nx + i; let m = 0; for (let c = 0; c < 8; c++) if (g[q + off[c]] < 0) m |= 1 << c
      if (m === 0 || m === 255) continue
      let x = 0, y = 0, z = 0, n = 0
      for (const [a, b] of E) { const u = g[q + off[a]], v = g[q + off[b]]; if ((u < 0) === (v < 0)) continue; const t = u / (u - v); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++ }
      id[q] = pos.length / 3; cells.push(q); pos.push(lo[0] + (i + x / n) * cell, lo[1] + (j + y / n) * cell, lo[2] + (k + z / n) * cell)
    }
    const quad = (a: number, b: number, c: number, d: number, f: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (f) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c) }
    for (const q of cells) {
      const s = g[q] < 0
      if (s !== g[q + 1] < 0) quad(id[q], id[q - nx], id[q - nx - nx * ny], id[q - nx * ny], !s)
      if (s !== g[q + nx] < 0) quad(id[q], id[q - nx * ny], id[q - nx * ny - 1], id[q - 1], !s)
      if (s !== g[q + nx * ny] < 0) quad(id[q], id[q - 1], id[q - 1 - nx], id[q - nx], !s)
    }
    const P = new Float32Array(pos), N = new Float32Array(pos.length)
    for (let i = 0; i < P.length; i += 3) {
      for (let it = 0; it < 2; it++) { this.grad(P[i], P[i + 1], P[i + 2], N, i); const d = Math.max(-cell, Math.min(cell, this.at(P[i], P[i + 1], P[i + 2]))) * 0.85; P[i] -= N[i] * d; P[i + 1] -= N[i + 1] * d; P[i + 2] -= N[i + 2] * d }
      this.grad(P[i], P[i + 1], P[i + 2], N, i)
    }
    // Orient by the field: flip if the first faces disagree with the gradient.
    let vote = 0
    for (let t = 0; t < idx.length; t += 3 * 37) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3; const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; vote += Math.sign((uy * vz - uz * vy) * N[a] + (uz * vx - ux * vz) * N[a + 1] + (ux * vy - uy * vx) * N[a + 2]) }
    if (vote < 0) for (let t = 0; t < idx.length; t += 3) { const s = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = s }
    return { position: P, normal: N, index: idx }
  }
}
