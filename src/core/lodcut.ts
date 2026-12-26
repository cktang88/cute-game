/** The arithmetic of core/lod.ts, without three, so that a worker can do it. */
/** Cluster sizes in metres. Each is used once it is about five pixels wide, so the error stays near two. */
export const CELLS = [0.04, 0.12, 0.35, 0.9]

/** Triangles left after snapping vertices to a grid. With `byNormal`, hard edges stay hard. */
export function cluster(pos: ArrayLike<number>, nor: ArrayLike<number> | null, idx: ArrayLike<number>, count: number, cell: number, from?: number[], /** the part each vertex belongs to: two parts never share a corner */ part?: ArrayLike<number>): number[] {
  const n = pos.length / 3, bits = Math.ceil(Math.log2(n * 2 + 2)), mask = (1 << bits) - 1, table = new Int32Array(mask + 1).fill(-1), id = new Int32Array(n), key: number[] = [], sum: number[] = [], inv = 1 / cell; let m = 0
  for (let i = 0; i < n; i++) {
    const x = Math.floor(pos[i * 3] * inv), y = Math.floor(pos[i * 3 + 1] * inv), z = Math.floor(pos[i * 3 + 2] * inv); let f = 0
    if (nor) { const a = nor[i * 3], b = nor[i * 3 + 1], c = nor[i * 3 + 2], A = Math.abs(a), B = Math.abs(b), C = Math.abs(c); f = A > B && A > C ? (a > 0 ? 1 : 2) : B > C ? (b > 0 ? 3 : 4) : c > 0 ? 5 : 6 } if (part) f += part[i] * 8
    let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(f, 2654435761)); h = (h ^ (h >>> 15)) & mask
    for (;;) { const t = table[h]; if (t < 0) { table[h] = m; key.push(x, y, z, f); sum.push(0, 0, 0, 0); id[i] = m++; break } const k = t * 4; if (key[k] === x && key[k + 1] === y && key[k + 2] === z && key[k + 3] === f) { id[i] = t; break } h = (h + 1) & mask }
    const s = id[i] * 4; sum[s] += pos[i * 3]; sum[s + 1] += pos[i * 3 + 1]; sum[s + 2] += pos[i * 3 + 2]; sum[s + 3]++
  }
  const rep = new Int32Array(m), best = new Float32Array(m).fill(Infinity)
  for (let i = 0; i < n; i++) { const c = id[i], s = c * 4, w = sum[s + 3], d = (pos[i * 3] - sum[s] / w) ** 2 + (pos[i * 3 + 1] - sum[s + 1] / w) ** 2 + (pos[i * 3 + 2] - sum[s + 2] / w) ** 2; if (d < best[c]) { best[c] = d; rep[c] = i } }
  const out: number[] = []
  for (let i = 0; i < count; i += 3) { const a = id[idx[i]], b = id[idx[i + 1]], c = id[idx[i + 2]]; if (a !== b && b !== c && a !== c) { out.push(rep[a], rep[b], rep[c]); from?.push(i) } }
  return out
}
/** Which triangles hang together (by place, not by vertex), with the size and surface of every such part. */
export interface Parts { of: Int32Array; /** the same for every vertex */ at: Int32Array; n: number; area: Float64Array; size: Float32Array }
export function partsOf(pos: ArrayLike<number>, idx: ArrayLike<number>, count: number, eps: number): Parts {
  const n = pos.length / 3, mask = (1 << Math.ceil(Math.log2(n * 2 + 2))) - 1, table = new Int32Array(mask + 1).fill(-1), up = new Int32Array(n), inv = 1 / eps
  const top = (a: number) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a }
  for (let i = 0; i < n; i++) { const x = Math.round(pos[i * 3] * inv), y = Math.round(pos[i * 3 + 1] * inv), z = Math.round(pos[i * 3 + 2] * inv); let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791); h = (h ^ (h >>> 15)) & mask
    for (;;) { const t = table[h]; if (t < 0) { table[h] = up[i] = i; break } if (Math.round(pos[t * 3] * inv) === x && Math.round(pos[t * 3 + 1] * inv) === y && Math.round(pos[t * 3 + 2] * inv) === z) { up[i] = t; break } h = (h + 1) & mask } }
  for (let i = 0; i < count; i += 3) { const a = top(idx[i]); up[top(idx[i + 1])] = a; up[top(idx[i + 2])] = a }
  const name = new Int32Array(n).fill(-1), of = new Int32Array(count / 3); let m = 0; for (let i = 0; i < count; i += 3) { const r = top(idx[i]); if (name[r] < 0) name[r] = m++; of[i / 3] = name[r] }
  const area = new Float64Array(m), size = new Float32Array(m), box = new Float32Array(m * 6); for (let i = 0; i < m; i++) box.fill(Infinity, i * 6, i * 6 + 3).fill(-Infinity, i * 6 + 3, i * 6 + 6)
  for (let i = 0; i < count; i += 3) { const k = of[i / 3]; const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, x = pos[b] - pos[a], y = pos[b + 1] - pos[a + 1], z = pos[b + 2] - pos[a + 2], u = pos[c] - pos[a], v = pos[c + 1] - pos[a + 1], w = pos[c + 2] - pos[a + 2]; area[k] += Math.sqrt((y * w - z * v) ** 2 + (z * u - x * w) ** 2 + (x * v - y * u) ** 2); for (let j = 0; j < 3; j++) for (let d = 0; d < 3; d++) { const v = pos[idx[i + j] * 3 + d]; if (v < box[k * 6 + d]) box[k * 6 + d] = v; if (v > box[k * 6 + 3 + d]) box[k * 6 + 3 + d] = v } }
  for (let k = 0; k < m; k++) size[k] = Math.hypot(box[k * 6 + 3] - box[k * 6], box[k * 6 + 4] - box[k * 6 + 1], box[k * 6 + 5] - box[k * 6 + 2])
  const at = new Int32Array(n); for (let i = 0; i < n; i++) at[i] = name[top(i)]
  return { of, at, n: m, area, size }
}
/** Triangles, and the part each belongs to. */
export interface Shell { idx: ArrayLike<number>; of: ArrayLike<number> }
/**
 * A coarser version nobody would call broken. Rounding is harmless to an oak, but whatever is thinner than the rounding (a book, a spoke, the rim
 * of a wheel) falls in on itself and comes out as shards. So every part is looked at afterwards: has it kept its surface and its size, and does it
 * still face the way it did? If not it is rounded half as much, and if that does not help it stays as it was a level `before`. Only specks may go.
 */
export function coarsen(pos: ArrayLike<number>, nor: ArrayLike<number> | null, cell: number, P: Parts, full: Shell, before: Shell): Shell {
  const idx: number[] = [], of: number[] = []
  const round = (p: ArrayLike<number>, m: ArrayLike<number> | null, s: Shell, c: number, at: ArrayLike<number>, back?: number[]) => {
    const from: number[] = [], t = cluster(p, m, s.idx, s.idx.length, c, from, at), kept = new Float64Array(P.n), right = new Float64Array(P.n), box = new Float32Array(P.n * 6), bad = new Uint8Array(P.n); let any = false; for (let i = 0; i < P.n; i++) box.fill(Infinity, i * 6, i * 6 + 3).fill(-Infinity, i * 6 + 3, i * 6 + 6)
    for (let i = 0; i < t.length; i += 3) { const j = from[i / 3], k = s.of[j / 3]; let a = s.idx[j] * 3, b = s.idx[j + 1] * 3, d = s.idx[j + 2] * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], u = p[d] - p[a], v = p[d + 1] - p[a + 1], w = p[d + 2] - p[a + 2]; const X = y * w - z * v, Y = z * u - x * w, Z = x * v - y * u
      a = t[i] * 3; b = t[i + 1] * 3; d = t[i + 2] * 3; x = p[b] - p[a]; y = p[b + 1] - p[a + 1]; z = p[b + 2] - p[a + 2]; u = p[d] - p[a]; v = p[d + 1] - p[a + 1]; w = p[d + 2] - p[a + 2]; const A = y * w - z * v, B = z * u - x * w, C = x * v - y * u, dot = X * A + Y * B + Z * C; kept[k] += Math.sqrt(A * A + B * B + C * C); if (dot > 0) right[k] += dot / (Math.sqrt(X * X + Y * Y + Z * Z) || 1)
      for (let e = 0; e < 3; e++) for (let g = 0; g < 3; g++) { const v = p[t[i + e] * 3 + g]; if (v < box[k * 6 + g]) box[k * 6 + g] = v; if (v > box[k * 6 + 3 + g]) box[k * 6 + 3 + g] = v } }
    for (let i = 0; i < s.of.length; i++) { const k = s.of[i]; if (!bad[k] && P.size[k] > cell * 0.75 && (kept[k] < P.area[k] * 0.6 || kept[k] > P.area[k] * 1.5 || right[k] < kept[k] * 0.75 || Math.hypot(box[k * 6 + 3] - box[k * 6], box[k * 6 + 4] - box[k * 6 + 1], box[k * 6 + 5] - box[k * 6 + 2]) < P.size[k] * 0.8)) { bad[k] = 1; any = true } }
    for (let i = 0; i < t.length; i += 3) { const k = s.of[from[i / 3] / 3]; if (!bad[k]) { idx.push(back ? back[t[i]] : t[i], back ? back[t[i + 1]] : t[i + 1], back ? back[t[i + 2]] : t[i + 2]); of.push(k) } }
    return any ? bad : null
  }
  let bad = round(pos, nor, full, cell, P.at); if (!bad) return { idx, of }
  // the broken ones again, by themselves: only their own corners, so that a few books do not cost a whole library
  const to = new Map<number, number>(), back: number[] = [], mine: number[] = [], q: number[] = [], m: number[] = [], sub: number[] = [], who: number[] = []
  for (let i = 0; i < full.of.length; i++) if (bad[full.of[i]]) { who.push(full.of[i]); for (let j = 0; j < 3; j++) { const v = full.idx[i * 3 + j]; let n = to.get(v); if (n === undefined) { to.set(v, n = back.length); back.push(v); mine.push(P.at[v]); for (let d = 0; d < 3; d++) { q.push(pos[v * 3 + d]); if (nor) m.push(nor[v * 3 + d]) } } sub.push(n) } }
  bad = round(q, nor ? m : null, { idx: sub, of: who }, cell / 2, mine, back); if (bad) for (let i = 0; i < before.of.length; i++) if (bad[before.of[i]]) { idx.push(before.idx[i * 3], before.idx[i * 3 + 1], before.idx[i * 3 + 2]); of.push(before.of[i]) }
  return { idx, of }
}
/** Every coarser version of one mesh behind its full triangles, in one index; null when rounding saves nothing. */
export interface Cut { ix: Uint16Array | Uint32Array; start: number[]; count: number[] }
export interface Raw { pos: ArrayLike<number>; nor: ArrayLike<number> | null; src: ArrayLike<number>; full: number; /** metres to one unit */ scale: number }
export function cutLevels({ pos, nor, src, full, scale }: Raw): Cut | null {
  const P = partsOf(pos, src, full, 0.0005 / scale), whole: Shell = { idx: src, of: P.of }, parts: number[][] = [], start: number[] = [], count: number[] = []; let at = full, prev = full, ps = 0, last = whole
  for (const c of CELLS) { last = coarsen(pos, nor, c / scale, P, whole, last); const t = last.idx as number[]; if (t.length < prev * 0.75) { parts.push(t); ps = at; at += t.length; prev = t.length } start.push(ps); count.push(prev) }
  if (!parts.length) return null
  const ix = pos.length / 3 > 65535 ? new Uint32Array(at) : new Uint16Array(at); ix.set(src as any, 0); let o = full; for (const t of parts) { ix.set(t, o); o += t.length }
  return { ix, start, count }
}
