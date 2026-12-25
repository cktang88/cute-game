/** The slow half of lod.ts: pure arrays in, pure arrays out, so it can run in a worker. */
const CELL = 14, SIZE = [0, .075, .24, .6]
export interface Cell { x: number; y: number; z: number; r: number; at: number; lv: Uint32Array[] }
export interface Built { at: Attrs; cells: Cell[] }

/** Pull vertices together on a grid of `s` metres, keeping separate ones for each facing and surface. Appends to `out`, returns the new triangles. */
class Cluster {
  key = new Float64Array(0); val = new Int32Array(0); mask = 0
  reset(n: number) { let c = 1024; while (c < n * 2) c *= 2; if (this.key.length < c) { this.key = new Float64Array(c); this.val = new Int32Array(c) } this.mask = c - 1; this.val.fill(-1, 0, c) }
  slot(k: number) { let h = (Math.imul(k | 0, 0x9E3779B1) ^ Math.imul((k / 4294967296) | 0, 0x85EBCA6B)) >>> 0; h = (h ^ h >>> 15) & this.mask; while (this.val[h] >= 0 && this.key[h] !== k) h = (h + 1) & this.mask; this.key[h] = k; return h }
}
const A = new Cluster(), B = new Cluster()
export type Attrs = Record<string, { a: Float32Array; n: number }>
/** Returns the coarse vertices (packed like the originals) and triangles that index into them. */
export function simplify(at: Attrs, count: number, idx: ArrayLike<number>, s: number, flags?: (i: number) => number): { at: Attrs; idx: number[] } {
  const P = at.position.a, N = at.normal.a, M = at.aMat?.a, names = Object.keys(at), out: Record<string, number[]> = {}, map = new Int32Array(count).fill(-1); for (const k of names) out[k] = []
  let x0 = 1e9, y0 = 1e9, z0 = 1e9; for (let i = 0; i < idx.length; i++) { const v = idx[i] * 3; if (P[v] < x0) x0 = P[v]; if (P[v + 1] < y0) y0 = P[v + 1]; if (P[v + 2] < z0) z0 = P[v + 2] }
  // where each grid cell's vertex sits: the mean of what is in it, whichever way it faces, so surfaces stay closed
  const seen = new Uint8Array(count), cell = new Int32Array(count), sum: number[] = [], w: number[] = [], nn: number[] = [], cc: number[] = []; let nc = 0, nv = 0; A.reset(idx.length); B.reset(idx.length)
  for (let i = 0; i < idx.length; i++) { const v = idx[i]; if (seen[v]) continue; seen[v] = 1; const X = Math.floor((P[v * 3] - x0) / s + .37), Y = Math.floor((P[v * 3 + 1] - y0) / s + .37), Z = Math.floor((P[v * 3 + 2] - z0) / s + .37), k = (X * 2048 + Y) * 2048 + Z
    let h = A.slot(k); if (A.val[h] < 0) { A.val[h] = nc++; sum.push(0, 0, 0, 0) } const c = A.val[h]; cell[v] = c; sum[c * 4] += P[v * 3]; sum[c * 4 + 1] += P[v * 3 + 1]; sum[c * 4 + 2] += P[v * 3 + 2]; sum[c * 4 + 3]++
    const nx = N[v * 3], ny = N[v * 3 + 1], nz = N[v * 3 + 2], ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), f = ay >= ax && ay >= az ? (ny > 0 ? 0 : 1) : ax >= az ? (nx > 0 ? 2 : 3) : nz > 0 ? 4 : 5, m = (M ? M[v * 4] * 2 + (M[v * 4 + 3] !== 0 ? 1 : 0) : 0) + (flags ? flags(v) * 32 : 0)
    h = B.slot((c * 6 + f) * 128 + m); let q = B.val[h]; if (q < 0) { q = B.val[h] = nv++; for (const n of names) for (let j = 0; j < at[n].n; j++) out[n].push(at[n].a[v * at[n].n + j]); w.push(0); nn.push(0, 0, 0); cc.push(c); if (out.color) out.color[q * 3] = out.color[q * 3 + 1] = out.color[q * 3 + 2] = 0 }
    map[v] = q; w[q]++; nn[q * 3] += nx; nn[q * 3 + 1] += ny; nn[q * 3 + 2] += nz; if (at.color) { const C = at.color.a; out.color[q * 3] += C[v * 3]; out.color[q * 3 + 1] += C[v * 3 + 1]; out.color[q * 3 + 2] += C[v * 3 + 2] } }
  for (let q = 0; q < nv; q++) { const c = cc[q] * 4, l = Math.hypot(nn[q * 3], nn[q * 3 + 1], nn[q * 3 + 2]) || 1; for (let j = 0; j < 3; j++) { out.position[q * 3 + j] = sum[c + j] / sum[c + 3]; out.normal[q * 3 + j] = nn[q * 3 + j] / l; if (at.color) out.color[q * 3 + j] /= w[q] } }
  const tri: number[] = []; A.reset(idx.length)
  for (let i = 0; i < idx.length; i += 3) { const a = idx[i], b = idx[i + 1], c = idx[i + 2], p = cell[a], q = cell[b], r = cell[c]; if (p === q || q === r || p === r) continue
    const u = map[a], v = map[b], t = map[c], lo = Math.min(u, v, t), hi = Math.max(u, v, t), h = A.slot((lo * 131072 + (u + v + t - lo - hi)) * 131072 + hi); if (A.val[h] >= 0) continue; A.val[h] = 1; tri.push(u, v, t) }
  return { at: Object.fromEntries(names.map(k => [k, { a: new Float32Array(out[k]), n: at[k].n }])), idx: tri }
}

/** Fewer, larger leaves. Fronds (strips of quads) are thinned the same way but keep their own points. Negative indices are new vertices. */
function thin(at: Attrs, l: number[], keep: number, k: number): { at: Attrs; idx: number[] } {
  const P = at.position.a, names = Object.keys(at), out: Record<string, number[]> = {}, idx: number[] = []; for (const n of names) out[n] = []; let c = 0, f = 0, m = 0
  for (let i = 0; i < l.length; i += 6) { const a = l[i]
    if (l[i + 5] === a + 3 && l[i + 2] === a + 2) { if (c++ % keep) continue; const v = [a, a + 1, a + 2, a + 3], mid = [0, 1, 2].map(j => (P[a * 3 + j] + P[a * 3 + 3 + j] + P[a * 3 + 6 + j] + P[a * 3 + 9 + j]) / 4)
      for (const q of v) for (const n of names) for (let j = 0; j < at[n].n; j++) { const y = at[n].a[q * at[n].n + j]; out[n].push(n === 'position' ? mid[j] + (y - mid[j]) * k : y) } for (const j of [0, 1, 2, 0, 2, 3]) idx.push(-(m + j) - 1); m += 4 }
    else if ((f++ >> 2) % keep === 0) idx.push(...l.slice(i, i + 6)) }
  return { at: Object.fromEntries(names.map(n => [n, { a: new Float32Array(out[n]), n: at[n].n }])), idx }
}
export function buildLevels(at: Attrs, src: ArrayLike<number>, leaf: boolean, ox: number, oz: number): Built {
  const P = at.position.a, n0 = P.length / 3, by = new Map<number, number[]>(), cells: Cell[] = [], more: Attrs[] = [], step = leaf ? 6 : 3; let n = n0
  for (let i = 0; i < src.length; i += step) { const v = src[i] * 3, k = (Math.floor(P[v] / CELL) + 64) * 256 + Math.floor(P[v + 2] / CELL) + 64; let l = by.get(k); if (!l) by.set(k, l = []); for (let j = 0; j < step; j++) l.push(src[i + j]) }
    for (const l of by.values()) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (const v of l) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z) }
      const c: Cell = { x: (x0 + x1) / 2 + ox, y: (y0 + y1) / 2, z: (z0 + z1) / 2 + oz, r: Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2, at: 0, lv: [new Uint32Array(l)] }; cells.push(c)
      if (leaf) { for (const [keep, k] of [[2, 1.38], [5, 2.05], [12, 3]]) { const s = thin(at, l, keep, k); for (let i = 0; i < s.idx.length; i++) if (s.idx[i] < 0) s.idx[i] = n - s.idx[i] - 1; c.lv.push(new Uint32Array(s.idx)); more.push(s.at); n += s.at.position.a.length / 3 } }
      else { let a = at, cnt = n0, ix: ArrayLike<number> = l; for (let k = 1; k < 4; k++) { const s = simplify(a, cnt, ix, SIZE[k]); c.lv.push(new Uint32Array(s.idx).map(v => v + n)); more.push(s.at); a = s.at; cnt = s.at.position.a.length / 3; ix = s.idx; n += cnt } } }
    const out: Attrs = {}; for (const k in at) { const sz = at[k].n, a = new Float32Array(n * sz); a.set(at[k].a); let o = n0 * sz; for (const m of more) { a.set(m[k].a, o); o += m[k].a.length } out[k] = { a, n: sz } }
    return { at: out, cells }
}
