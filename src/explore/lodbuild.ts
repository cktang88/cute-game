/** The slow half of lod.ts: pure arrays in, pure arrays out, so it can run in a worker. */
import { half, HALVES } from '../core/half.ts'
const CELL = 14, SIZE = [0, .075, .24, .6]
export interface Cell { x: number; y: number; z: number; r: number; at: number; lv: (Uint32Array | Uint16Array)[] }
export interface Built { at: Attrs; cells: Cell[] }

/** Sixteen bits where they will do. */
export const short = (a: Uint32Array | Uint16Array, verts: number) => verts > 65535 ? a : new Uint16Array(a)
/** Pull vertices together on a grid of `s` metres, keeping separate ones for each facing and surface. Appends to `out`, returns the new triangles. */
class Cluster {
  key = new Float64Array(0); val = new Int32Array(0); mask = 0
  reset(n: number) { let c = 1024; while (c < n * 2) c *= 2; if (this.key.length < c) { this.key = new Float64Array(c); this.val = new Int32Array(c) } this.mask = c - 1; this.val.fill(-1, 0, c) }
  slot(k: number) { let h = (Math.imul(k | 0, 0x9E3779B1) ^ Math.imul((k / 4294967296) | 0, 0x85EBCA6B)) >>> 0; h = (h ^ h >>> 15) & this.mask; while (this.val[h] >= 0 && this.key[h] !== k) h = (h + 1) & this.mask; this.key[h] = k; return h }
}
const A = new Cluster(), B = new Cluster()
export type Attrs = Record<string, { a: Float32Array; n: number }>
/** Returns the coarse vertices (packed like the originals) and triangles that index into them. */
export function simplify(at: Attrs, count: number, idx: ArrayLike<number>, s: number, flags?: (i: number) => number, /** which piece a corner belongs to: pieces never share one */ part?: ArrayLike<number>, /** gets the number of the triangle each new one was */ from?: number[]): { at: Attrs; idx: number[]; part: Int32Array } {
  const P = at.position.a, N = at.normal.a, M = at.aMat?.a, names = Object.keys(at), out: Record<string, number[]> = {}, map = new Int32Array(count).fill(-1); for (const k of names) out[k] = []
  let x0 = 1e9, y0 = 1e9, z0 = 1e9; for (let i = 0; i < idx.length; i++) { const v = idx[i] * 3; if (P[v] < x0) x0 = P[v]; if (P[v + 1] < y0) y0 = P[v + 1]; if (P[v + 2] < z0) z0 = P[v + 2] }
  // where each grid cell's vertex sits: the mean of what is in it, whichever way it faces, so surfaces stay closed
  const seen = new Uint8Array(count), cell = new Int32Array(count), sum: number[] = [], w: number[] = [], nn: number[] = [], cc: number[] = []; let nc = 0, nv = 0; A.reset(idx.length); B.reset(idx.length)
  for (let i = 0; i < idx.length; i++) { const v = idx[i]; if (seen[v]) continue; seen[v] = 1; const X = Math.floor((P[v * 3] - x0) / s + .37), Y = Math.floor((P[v * 3 + 1] - y0) / s + .37), Z = Math.floor((P[v * 3 + 2] - z0) / s + .37), k = ((part ? part[v] : 0) * 1024 + X) * 1048576 + Y * 1024 + Z
    let h = A.slot(k); if (A.val[h] < 0) { A.val[h] = nc++; sum.push(0, 0, 0, 0) } const c = A.val[h]; cell[v] = c; sum[c * 4] += P[v * 3]; sum[c * 4 + 1] += P[v * 3 + 1]; sum[c * 4 + 2] += P[v * 3 + 2]; sum[c * 4 + 3]++
    const nx = N[v * 3], ny = N[v * 3 + 1], nz = N[v * 3 + 2], ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), f = ay >= ax && ay >= az ? (ny > 0 ? 0 : 1) : ax >= az ? (nx > 0 ? 2 : 3) : nz > 0 ? 4 : 5, m = (M ? M[v * 4] * 2 + (M[v * 4 + 3] !== 0 ? 1 : 0) : 0) + (flags ? flags(v) * 32 : 0)
    h = B.slot((c * 6 + f) * 128 + m); let q = B.val[h]; if (q < 0) { q = B.val[h] = nv++; for (const n of names) for (let j = 0; j < at[n].n; j++) out[n].push(at[n].a[v * at[n].n + j]); w.push(0); nn.push(0, 0, 0); cc.push(c); if (out.color) out.color[q * 3] = out.color[q * 3 + 1] = out.color[q * 3 + 2] = 0 }
    map[v] = q; w[q]++; nn[q * 3] += nx; nn[q * 3 + 1] += ny; nn[q * 3 + 2] += nz; if (at.color) { const C = at.color.a; out.color[q * 3] += C[v * 3]; out.color[q * 3 + 1] += C[v * 3 + 1]; out.color[q * 3 + 2] += C[v * 3 + 2] } }
  for (let q = 0; q < nv; q++) { const c = cc[q] * 4, l = Math.hypot(nn[q * 3], nn[q * 3 + 1], nn[q * 3 + 2]) || 1; for (let j = 0; j < 3; j++) { out.position[q * 3 + j] = sum[c + j] / sum[c + 3]; out.normal[q * 3 + j] = nn[q * 3 + j] / l; if (at.color) out.color[q * 3 + j] /= w[q] } }
  const tri: number[] = []; A.reset(idx.length)
  for (let i = 0; i < idx.length; i += 3) { const a = idx[i], b = idx[i + 1], c = idx[i + 2], p = cell[a], q = cell[b], r = cell[c]; if (p === q || q === r || p === r) continue
    const u = map[a], v = map[b], t = map[c], lo = Math.min(u, v, t), hi = Math.max(u, v, t), h = A.slot((lo * 131072 + (u + v + t - lo - hi)) * 131072 + hi); if (A.val[h] >= 0) continue; A.val[h] = 1; tri.push(u, v, t); from?.push(i / 3) }
  const po = new Int32Array(nv); if (part) for (let i = 0; i < idx.length; i++) po[map[idx[i]]] = part[idx[i]]
  return { at: Object.fromEntries(names.map(k => [k, { a: new Float32Array(out[k]), n: at[k].n }])), idx: tri, part: po }
}

/** Which corners hang together: the number of its piece for every corner, and the size of each piece. */
export function pieces(P: ArrayLike<number>, idx: ArrayLike<number>, count: number): { of: Int32Array; n: number; size: Float32Array } {
  const up = new Int32Array(count).fill(-1), at = new Map<string | number, number>(), top = (a: number) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a }
  let x0 = 1e9, y0 = 1e9, z0 = 1e9; for (let i = 0; i < idx.length; i++) { const v = idx[i] * 3; if (P[v] < x0) x0 = P[v]; if (P[v + 1] < y0) y0 = P[v + 1]; if (P[v + 2] < z0) z0 = P[v + 2] }
  for (let i = 0; i < idx.length; i++) { const v = idx[i]; if (up[v] >= 0) continue; const k = (Math.round((P[v * 3] - x0) * 1000) * 131072 + Math.round((P[v * 3 + 1] - y0) * 1000)) * 131072 + Math.round((P[v * 3 + 2] - z0) * 1000), q = at.get(k); if (q === undefined) { at.set(k, v); up[v] = v } else up[v] = q }
  for (let i = 0; i < idx.length; i += 3) { const a = top(idx[i]); up[top(idx[i + 1])] = a; up[top(idx[i + 2])] = a }
  const name = new Int32Array(count).fill(-1), of = new Int32Array(count); let n = 0; for (let i = 0; i < idx.length; i++) { const r = top(idx[i]); if (name[r] < 0) name[r] = n++; of[idx[i]] = name[r] }
  const b = new Float32Array(n * 6); for (let i = 0; i < n; i++) b.fill(1e9, i * 6, i * 6 + 3).fill(-1e9, i * 6 + 3, i * 6 + 6); for (let i = 0; i < idx.length; i++) { const k = of[idx[i]] * 6; for (let j = 0; j < 3; j++) { const x = P[idx[i] * 3 + j]; if (x < b[k + j]) b[k + j] = x; if (x > b[k + 3 + j]) b[k + 3 + j] = x } }
  const size = new Float32Array(n); for (let i = 0; i < n; i++) size[i] = Math.hypot(b[i * 6 + 3] - b[i * 6], b[i * 6 + 4] - b[i * 6 + 1], b[i * 6 + 5] - b[i * 6 + 2]); return { of, n, size }
}
const cross = (P: ArrayLike<number>, a: number, b: number, c: number, o: number[]) => { a *= 3; b *= 3; c *= 3; const x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], u = P[c] - P[a], v = P[c + 1] - P[a + 1], w = P[c + 2] - P[a + 2]; o[0] = y * w - z * v; o[1] = z * u - x * w; o[2] = x * v - y * u; return Math.hypot(o[0], o[1], o[2]) }
type Level = { at: Attrs; idx: number[]; part: Int32Array }
const join = (a: Level, b: Level): Level => { const na = a.at.position.a.length / 3, at: Attrs = {}; for (const k in a.at) { const q = new Float32Array(a.at[k].a.length + b.at[k].a.length); q.set(a.at[k].a); q.set(b.at[k].a, a.at[k].a.length); at[k] = { a: q, n: a.at[k].n } } const part = new Int32Array(a.part.length + b.part.length); part.set(a.part); part.set(b.part, a.part.length); return { at, idx: a.idx.concat(b.idx.map(i => i + na)), part } }
const only = (l: Level, idx: number[]): Level => { const to = new Map<number, number>(), src: number[] = [], out = idx.map(i => { let q = to.get(i); if (q === undefined) { to.set(i, q = src.length); src.push(i) } return q }), at: Attrs = {}; for (const k in l.at) { const n = l.at[k].n, q = new Float32Array(src.length * n); src.forEach((v, i) => { for (let j = 0; j < n; j++) q[i * n + j] = l.at[k].a[v * n + j] }); at[k] = { a: q, n } } return { at, idx: out, part: Int32Array.from(src, v => l.part[v]) } }
/**
 * A coarser version nobody would call broken. Rounding does no harm to an oak, but what is thinner than the rounding (a pane, a picket, a hoop) falls in on
 * itself and comes out as shards. So every piece is looked at afterwards: has it kept its surface, and does it still face the way it did? If not it is
 * rounded half as much, and if that does not help it stays as it was. Only specks may go. (As coarsen() in core/lod.ts, which cannot be used in a worker.)
 */
export function coarser(l: Level, s: number, size: Float32Array, tries = 1): Level {
  const n = size.length, was = new Float64Array(n), kept = new Float64Array(n), right = new Float64Array(n), from: number[] = [], q = simplify(l.at, l.part.length, l.idx, s, undefined, l.part, from), P = l.at.position.a, Q = q.at.position.a, u = [0, 0, 0], v = [0, 0, 0]
  for (let i = 0; i < l.idx.length; i += 3) was[l.part[l.idx[i]]] += cross(P, l.idx[i], l.idx[i + 1], l.idx[i + 2], u)
  for (let i = 0; i < q.idx.length; i += 3) { const k = q.part[q.idx[i]], a = cross(Q, q.idx[i], q.idx[i + 1], q.idx[i + 2], u), j = from[i / 3] * 3; cross(P, l.idx[j], l.idx[j + 1], l.idx[j + 2], v); kept[k] += a; if (u[0] * v[0] + u[1] * v[1] + u[2] * v[2] > 0) right[k] += a }
  const bad = new Uint8Array(n); let any = false; for (let k = 0; k < n; k++) if (was[k] && size[k] > s * .75 && (kept[k] < was[k] * .6 || kept[k] > was[k] * 1.5 || right[k] < kept[k] * .75)) { bad[k] = 1; any = true }
  if (!any) return q
  const good: number[] = [], rest: number[] = []; for (let i = 0; i < q.idx.length; i += 3) if (!bad[q.part[q.idx[i]]]) good.push(q.idx[i], q.idx[i + 1], q.idx[i + 2]); for (let i = 0; i < l.idx.length; i += 3) if (bad[l.part[l.idx[i]]]) rest.push(l.idx[i], l.idx[i + 1], l.idx[i + 2])
  const r = only(l, rest); return join(only(q, good), tries > 0 ? coarser(r, s / 2, size, tries - 1) : r)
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
      else { const w = pieces(P, l, n0); let a: Level = { at, idx: l, part: w.of }; for (let k = 1; k < 4; k++) { a = k < 3 ? coarser(a, SIZE[k], w.size) : simplify(a.at, a.part.length, a.idx, SIZE[k]) /* so far off that only the outline is seen */; c.lv.push(new Uint32Array(a.idx).map(v => v + n)); more.push(a.at); n += a.at.position.a.length / 3 } } }
    const out: Attrs = {}; for (const k in at) { const sz = at[k].n, a = new Float32Array(n * sz); a.set(at[k].a); let o = n0 * sz; for (const m of more) { a.set(m[k].a, o); o += m[k].a.length } out[k] = { a, n: sz } }
    for (const c of cells) c.lv = c.lv.map(l => short(l, n)); for (const k in out) if (HALVES.has(k)) out[k].a = half(out[k].a as Float32Array<ArrayBuffer>)
    return { at: out, cells }
}
