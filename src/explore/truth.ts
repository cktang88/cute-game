// Collision that agrees with the eye. A place says where its solid things stand (`solid`, `wall`); this measures, from the very triangles that are drawn,
// how high each one really is and where it starts, and makes its top something to stand on. So a rail can be jumped, a roof landed on, a bridge walked under.
import { heightAt } from '../world/layout.ts'
import type { Collider } from '../core/types.ts'

/** What was measured: for the sweep (tools/collide.mjs). `none`: a collider with nothing drawn where it stands. */
export const truths: { place: string; c: Collider; was: [number | undefined, number | undefined]; none?: boolean; small?: boolean }[] = []
export const spent = { ms: 0, tris: 0 }
interface Geo { pos: number[]; idx: number[] }
const CELL = .25, OUT = .7
interface Roof { x0: number; z0: number; nx: number; nz: number; h: Float32Array }
type Item = { c: Collider; lx: number; lz: number; cs: number; sn: number; hx: number; hz: number; span: number[]; roof: Roof | null; top: number; X0: number; X1: number; Z0: number; Z1: number; lo: number; hi: number }

/** Clip a triangle to |x|<=hx, |z|<=hz; the heights it covers in there, or null. */
const A = new Float64Array(48), B = new Float64Array(48)
let lo = 0, hi = 0
function clip(n: number, hx: number, hz: number) {
  let P = A, Q = B
  for (let e = 0; e < 4; e++) { const ax = e < 2 ? 0 : 2, s = e & 1 ? -1 : 1, lim = e < 2 ? hx : hz; let m = 0
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, da = lim - s * P[i * 3 + ax], db = lim - s * P[j * 3 + ax]; if (da >= 0) { Q[m * 3] = P[i * 3]; Q[m * 3 + 1] = P[i * 3 + 1]; Q[m * 3 + 2] = P[i * 3 + 2]; m++ } if (da * db < 0) { const t = da / (da - db); for (let k = 0; k < 3; k++) Q[m * 3 + k] = P[i * 3 + k] + (P[j * 3 + k] - P[i * 3 + k]) * t; m++ } }
    if (m < 3) return false; n = m; const T = P; P = Q; Q = T }
  lo = Infinity; hi = -Infinity; for (let i = 0; i < n; i++) { const y = P[i * 3 + 1]; if (y < lo) lo = y; if (y > hi) hi = y } return true
}

/** Measures `cs` against `geo` (coordinates relative to ox, oz) and returns the platform of all their tops. */
export function measure(id: string, ox: number, oz: number, cs: Collider[], geo: Geo[], more?: () => Geo[]): ((x: number, z: number) => number) | null {
  if (!cs.length) return null; const t0 = performance.now(), G = 2, grid = new Map<number, Item[]>(), key = (i: number, j: number) => (i + 4096) * 8192 + j + 4096
  const items = cs.map(c => { const a = c.kind === 'box' ? c.yaw ?? 0 : 0, k = c.kind === 'box', hx = k ? c.hx : c.r * .8, hz = k ? c.hz : c.r * .8, it: Item = { c, lx: c.x - ox, lz: c.z - oz, cs: Math.cos(a), sn: Math.sin(a), hx, hz, span: [], roof: null, top: -Infinity, X0: 0, X1: 0, Z0: 0, Z1: 0, lo: Infinity, hi: -Infinity }
    const big = Math.min(hx, hz) > .5, out = big ? OUT : 0, rx = Math.abs(it.cs) * hx + Math.abs(it.sn) * hz + out, rz = Math.abs(it.sn) * hx + Math.abs(it.cs) * hz + out
    if (big) { const nx = Math.ceil((hx + OUT) * 2 / CELL) + 1, nz = Math.ceil((hz + OUT) * 2 / CELL) + 1; it.roof = { x0: -(nx - 1) / 2 * CELL, z0: -(nz - 1) / 2 * CELL, nx, nz, h: new Float32Array(nx * nz).fill(-Infinity) } }
    it.X0 = it.lx - rx; it.X1 = it.lx + rx; it.Z0 = it.lz - rz; it.Z1 = it.lz + rz
    for (let i = Math.floor((it.lx - rx) / G); i <= Math.floor((it.lx + rx) / G); i++) for (let j = Math.floor((it.lz - rz) / G); j <= Math.floor((it.lz + rz) / G); j++) { const q = key(i, j); let l = grid.get(q); if (!l) grid.set(q, l = []); l.push(it) } return it })
  const hit = new Set<Item>()
  const pass = (geo: Geo[], only?: Set<Item>) => { for (const { pos, idx } of geo) for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, d = idx[t + 2] * 3, x0 = Math.min(pos[a], pos[b], pos[d]), x1 = Math.max(pos[a], pos[b], pos[d]), z0 = Math.min(pos[a + 2], pos[b + 2], pos[d + 2]), z1 = Math.max(pos[a + 2], pos[b + 2], pos[d + 2]), i0 = Math.floor(x0 / G), i1 = Math.floor(x1 / G), j0 = Math.floor(z0 / G), j1 = Math.floor(z1 / G)
    let cand: Iterable<Item>; if (i0 === i1 && j0 === j1) { const l = grid.get(key(i0, j0)); if (!l) continue; cand = l } else { hit.clear(); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const l = grid.get(key(i, j)); if (l) for (const q of l) hit.add(q) } if (!hit.size) continue; cand = hit }
    for (const q of cand) { if (only && !only.has(q)) continue; if (x1 < q.X0 || x0 > q.X1 || z1 < q.Z0 || z0 > q.Z1) continue; spent.tris++; for (let k = 0; k < 3; k++) { const v = k === 0 ? a : k === 1 ? b : d, dx = pos[v] - q.lx, dz = pos[v + 2] - q.lz; A[k * 3] = dx * q.cs - dz * q.sn; A[k * 3 + 1] = pos[v + 1]; A[k * 3 + 2] = dx * q.sn + dz * q.cs }
      if (q.roof) { const R = q.roof, ax = A[0], ay = A[1], az = A[2], bx = A[3], by = A[4], bz = A[5], cx = A[6], cy = A[7], cz = A[8], D = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz) // rasterise the tops
        if (Math.abs(D) > 1e-7) { const u0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - R.x0) / CELL)), u1 = Math.min(R.nx - 1, Math.floor((Math.max(ax, bx, cx) - R.x0) / CELL)), w0 = Math.max(0, Math.ceil((Math.min(az, bz, cz) - R.z0) / CELL)), w1 = Math.min(R.nz - 1, Math.floor((Math.max(az, bz, cz) - R.z0) / CELL))
          for (let w = w0; w <= w1; w++) for (let u = u0; u <= u1; u++) { const x = R.x0 + u * CELL, z = R.z0 + w * CELL, l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / D, l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / D; if (l1 < -.001 || l2 < -.001 || l1 + l2 > 1.001) continue; const y = l1 * ay + l2 * by + (1 - l1 - l2) * cy, o = w * R.nx + u; if (y > R.h[o]) R.h[o] = y } } }
      if (Math.min(A[1], A[4], A[7]) >= q.lo && Math.max(A[1], A[4], A[7]) <= q.hi) continue // says nothing new
      if (clip(3, q.hx, q.hz)) { q.span.push(lo, hi); if (q.lo > q.hi) { q.lo = lo; q.hi = hi } else if (lo <= q.hi && hi >= q.lo) { if (lo < q.lo) q.lo = lo; if (hi > q.hi) q.hi = hi } } } } }
  pass(geo); if (more) { const bare = new Set(items.filter(q => { const g = heightAt(q.c.x, q.c.z) + .3; for (let i = 1; i < q.span.length; i += 2) if (q.span[i] > g) return false; return true })); if (bare.size) pass(more(), bare) } // a table under a dust sheet, a crystal that slides: drawn apart from the rest
  for (const q of items) { const c = q.c, was: [number | undefined, number | undefined] = [c.y0, c.y1], g = heightAt(c.x, c.z), n = q.span.length / 2, rec = { place: id, c, was } as (typeof truths)[number]; truths.push(rec); if (!n) { rec.none = true; continue }
    // pile the heights that touch; take the pile that stands on the ground, or, for a thing up on a deck, the one its own range names
    const o = Array.from({ length: n }, (_, i) => i).sort((i, j) => q.span[i * 2] - q.span[j * 2]), piles: [number, number][] = []; for (const i of o) { const a = q.span[i * 2], b = q.span[i * 2 + 1], l = piles.at(-1); if (l && a < l[1] + .3) l[1] = Math.max(l[1], b); else piles.push([a, b]) }
    const from = c.y0 !== undefined && c.y0 > -50 ? c.y0 : null, pile = from !== null ? piles.find(p => p[1] > from + .1 && p[0] < (c.y1 ?? Infinity)) : piles.find(p => p[0] < g + .35 && p[1] > g + .12) ?? piles.find(p => p[1] > g + .12); if (!pile) { rec.none = true; continue }
    if (from === null && pile[0] > g + 1.1) c.y0 = pile[0] - .05
    let top = pile[1]
    if (q.roof) { // broad: as high as its edge; what rises inside (a ridge, a frog on a fountain) is ground of its own
      const R = q.roof, e: number[] = []; for (let w = 0; w < R.nz; w++) for (let u = 0; u < R.nx; u++) { const x = Math.abs(R.x0 + u * CELL), z = Math.abs(R.z0 + w * CELL), y = R.h[w * R.nx + u]; if (c.kind === 'box' ? x < c.hx && z < c.hz && (x > c.hx - .4 || z > c.hz - .4) : Math.abs(Math.hypot(x, z) - c.r + .22) < .2) { if (y > g) e.push(y) } }
      if (e.length > 5) { e.sort((a, b) => a - b); top = Math.min(top, e[Math.floor(e.length * .3)]) } else q.roof = null
      if (q.roof) for (let w = 0; w < R.nz; w++) for (let u = 0; u < R.nx; u++) { const x = Math.abs(R.x0 + u * CELL), z = Math.abs(R.z0 + w * CELL), inside = c.kind === 'box' ? x < c.hx && z < c.hz : Math.hypot(x, z) < c.r; if (!inside && R.h[w * R.nx + u] < top - .4) R.h[w * R.nx + u] = -Infinity } }
    if (top < g + .1 && from === null) { rec.small = true }
    if (!c.rail && (c.y1 === undefined || top - .06 < c.y1)) c.y1 = top - .06
    q.top = top }
  const tops = items.filter(q => q.top > -Infinity && !q.c.noClimb), cells = new Map<number, Item[]>(); if (!tops.length) return null
  for (const q of tops) { const w = q.roof ? OUT : .16, rx = Math.abs(q.cs) * q.hx + Math.abs(q.sn) * q.hz + w, rz = Math.abs(q.sn) * q.hx + Math.abs(q.cs) * q.hz + w; for (let i = Math.floor((q.lx - rx) / G); i <= Math.floor((q.lx + rx) / G); i++) for (let j = Math.floor((q.lz - rz) / G); j <= Math.floor((q.lz + rz) / G); j++) { const k = key(i, j), l = cells.get(k); if (l) l.push(q); else cells.set(k, [q]) } }
  spent.ms += performance.now() - t0
  return (x, z) => { const l = cells.get(key(Math.floor((x - ox) / G), Math.floor((z - oz) / G))); if (!l) return -Infinity; let h = -Infinity
    for (const q of l) { const dx = x - ox - q.lx, dz = z - oz - q.lz, u = dx * q.cs - dz * q.sn, w = dx * q.sn + dz * q.cs
      if (q.roof) { const R = q.roof, i = (u - R.x0) / CELL, j = (w - R.z0) / CELL, i0 = Math.floor(i), j0 = Math.floor(j); if (i0 < 0 || j0 < 0 || i0 >= R.nx - 1 || j0 >= R.nz - 1) continue; const fi = i - i0, fj = j - j0; let s = 0, k = 0, m = -Infinity; for (let a = 0; a < 4; a++) { const v = R.h[(j0 + (a >> 1)) * R.nx + i0 + (a & 1)], f = (a & 1 ? fi : 1 - fi) * (a >> 1 ? fj : 1 - fj); if (v > m && f > .02) m = v; if (v > -1e9) { s += v * f; k += f } } if (k < .3) continue; s /= k; if (m - s > .6) s = m; if (s > h) h = s }
      else { const c = q.c, ok = c.kind === 'circle' ? u * u + w * w < Math.max(.16, c.r) ** 2 : Math.abs(u) < Math.max(.16, c.hx) && Math.abs(w) < Math.max(.16, c.hz); if (ok && q.top > h) h = q.top } }
    return h }
}
