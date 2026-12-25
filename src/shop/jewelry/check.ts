/** Proof that a piece is one thing: every part touches the rest, stones are not run through, and the hole for the finger is free.
 *  Works on the parts as made, before they are melted together, and measures the real triangles. Used by dev/connect.mjs. */
import * as THREE from 'three'
import { sunk } from './gems.ts'
import type { Made } from './smith.ts'

export interface Tri { t: Float32Array; b: Float32Array; box: number[] }
/** Triangles and their boxes. */
export function soup(g: THREE.BufferGeometry): Tri {
  const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, t = new Float32Array(n * 3), b = new Float32Array(n * 2), box = [9, 9, 9, -9, -9, -9]
  for (let i = 0; i < n; i++) { const k = ix ? ix.getX(i) : i; t[i * 3] = p.getX(k); t[i * 3 + 1] = p.getY(k); t[i * 3 + 2] = p.getZ(k) }
  for (let i = 0; i < n / 3; i++) for (let a = 0; a < 3; a++) { const x = t[i * 9 + a], y = t[i * 9 + 3 + a], z = t[i * 9 + 6 + a], lo = Math.min(x, y, z), hi = Math.max(x, y, z); b[i * 6 + a] = lo; b[i * 6 + 3 + a] = hi; if (lo < box[a]) box[a] = lo; if (hi > box[a + 3]) box[a + 3] = hi }
  return { t, b, box }
}
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cl = (x: number) => x < 0 ? 0 : x > 1 ? 1 : x
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
/** Squared distance between two segments. */
function segseg(p: number[], p2: number[], q: number[], q2: number[]) {
  const d1 = sub(p2, p), d2 = sub(q2, q), r = sub(p, q), a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r); let s = 0, t = 0
  if (a < 1e-14 && e < 1e-14) return dot(r, r)
  if (a < 1e-14) t = cl(f / e); else { const c = dot(d1, r); if (e < 1e-14) s = cl(-c / a); else { const b = dot(d1, d2), den = a * e - b * b; s = den > 1e-14 ? cl((b * f - c * e) / den) : 0; t = (b * s + f) / e; if (t < 0) { t = 0; s = cl(-c / a) } else if (t > 1) { t = 1; s = cl((b - c) / a) } } }
  const x = r[0] + d1[0] * s - d2[0] * t, y = r[1] + d1[1] * s - d2[1] * t, z = r[2] + d1[2] * s - d2[2] * t; return x * x + y * y + z * z
}
/** Squared distance from a point to a triangle's inside, or 9 if it projects outside (the edges are measured apart). */
function pt(p: number[], a: number[], b: number[], c: number[]) { const n = cross(sub(b, a), sub(c, a)), l = dot(n, n); if (l < 1e-20) return 9; const w = sub(p, a); if (dot(cross(sub(b, a), w), n) < 0 || dot(cross(sub(c, b), sub(p, b)), n) < 0 || dot(cross(sub(a, c), sub(p, c)), n) < 0) return 9; const h = dot(w, n); return h * h / l }
function pierce(p: number[], q: number[], a: number[], b: number[], c: number[]) { const n = cross(sub(b, a), sub(c, a)), d = dot(n, sub(q, p)); if (Math.abs(d) < 1e-16) return false; const t = dot(n, sub(a, p)) / d; if (t < 0 || t > 1) return false; const x = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]; return dot(cross(sub(b, a), sub(x, a)), n) >= 0 && dot(cross(sub(c, b), sub(x, b)), n) >= 0 && dot(cross(sub(a, c), sub(x, c)), n) >= 0 }
const V3 = (t: Float32Array, i: number) => [t[i], t[i + 1], t[i + 2]]
/** Do two surfaces come within `tol`? With `least`, the exact smallest distance (never more than `cap`). `at` hears of every touch. */
export function gap(A: Tri, B: Tri, tol: number, cap = tol, at?: (x: number, y: number, z: number) => void) {
  for (let a = 0; a < 3; a++) if (A.box[a] - cap > B.box[a + 3] || B.box[a] - cap > A.box[a + 3]) return cap * 1.0001
  const near = (X: Tri, Y: Tri) => { const o: number[] = []; for (let i = 0, n = X.b.length / 6; i < n; i++) { let ok = true; for (let a = 0; a < 3; a++) if (X.b[i * 6 + a] - cap > Y.box[a + 3] || X.b[i * 6 + 3 + a] + cap < Y.box[a]) { ok = false; break } if (ok) o.push(i) } return o }
  const ia = near(A, B); if (!ia.length) return cap * 1.0001; const ib = near(B, A).sort((x, y) => B.b[x * 6] - B.b[y * 6]); let best = cap, wide = 0; for (const j of ib) wide = Math.max(wide, B.b[j * 6 + 3] - B.b[j * 6])
  for (const i of ia) {
    const lo = A.b[i * 6] - best - wide, hi = A.b[i * 6 + 3] + best; let s = 0, e = ib.length; while (s < e) { const m = (s + e) >> 1; if (B.b[ib[m] * 6] < lo) s = m + 1; else e = m }
    let pa: number[][] | null = null
    for (let k = s; k < ib.length; k++) {
      const j = ib[k]; if (B.b[j * 6] > hi) break; let ok = true; for (let a = 0; a < 3; a++) if (A.b[i * 6 + a] - best > B.b[j * 6 + 3 + a] || B.b[j * 6 + a] - best > A.b[i * 6 + 3 + a]) { ok = false; break } if (!ok) continue
      pa ??= [V3(A.t, i * 9), V3(A.t, i * 9 + 3), V3(A.t, i * 9 + 6)]; const q = [V3(B.t, j * 9), V3(B.t, j * 9 + 3), V3(B.t, j * 9 + 6)]; let d = 9
      for (let u = 0; u < 3; u++) { d = Math.min(d, pt(pa[u], q[0], q[1], q[2]), pt(q[u], pa[0], pa[1], pa[2])); for (let v = 0; v < 3; v++) d = Math.min(d, segseg(pa[u], pa[(u + 1) % 3], q[v], q[(v + 1) % 3])); if (pierce(pa[u], pa[(u + 1) % 3], q[0], q[1], q[2]) || pierce(q[u], q[(u + 1) % 3], pa[0], pa[1], pa[2])) d = 0 }
      d = Math.sqrt(d); if (d < best) best = d; if (d <= tol) { if (!at) return d; at((pa[0][0] + pa[1][0] + pa[2][0]) / 3, (pa[0][1] + pa[1][1] + pa[2][1]) / 3, (pa[0][2] + pa[1][2] + pa[2][2]) / 3) }
    }
  }
  return best < cap ? best : cap * 1.0001
}
/** Is a point inside a closed surface? Counts crossings along +x, a little askew. */
function within(p: number[], T: Tri) { for (let a = 0; a < 3; a++) if (p[a] < T.box[a] || p[a] > T.box[a + 3]) return false; let n = 0; const q = [p[0] + 5, p[1] + 0.0137, p[2] + 0.0071]; for (let i = 0; i < T.t.length; i += 9) if (pierce(p, q, V3(T.t, i), V3(T.t, i + 3), V3(T.t, i + 6))) n++; return n % 2 === 1 }

export interface Report { parts: number; groups: { who: string[]; n: number; gap: number; at: number[] }[]; sunk: { who: string; depth: number }[]; hole: { who: string; depth: number }[]; bad: string[] }
/** The free cylinder a finger, wrist or neck needs: axis, middle, radius, half length. */
export interface Hole { axis: 'x' | 'y' | 'z'; at: [number, number, number]; r: number; h: number; /** squash of the second axis */ k?: number }
/** `mm` is the length of a millimetre in drawing units. */
export function inspect(made: Made[], mm: number, holes: Hole[] = [], deep = 0.17, units: { up: number; pivot: THREE.Vector3 }[] = []): Report {
  const T = made.map(m => soup(m.g)), up = made.map((_, i) => i), find = (i: number): number => up[i] === i ? i : (up[i] = find(up[i])), tol = 0.2 * mm, bad: string[] = []
  made.forEach((m, i) => { for (let k = 0; k < T[i].t.length; k++) if (!Number.isFinite(T[i].t[k])) { bad.push(`${m.who}: not a number`); break } })
  const order = T.map((_, i) => i).sort((a, b) => T[a].box[0] - T[b].box[0])
  for (let k = 0; k < order.length; k++) for (let l = k + 1; l < order.length; l++) { const a = order[k], b = order[l]; if (T[b].box[0] > T[a].box[3] + tol) break; if (find(a) === find(b)) continue; if (gap(T[a], T[b], tol) <= tol || within(V3(T[a].t, 0), T[b]) || within(V3(T[b].t, 0), T[a])) up[find(a)] = find(b) }
  // what hangs may touch what it hangs from at the joint and nowhere else, and never its neighbours; silk gives way
  const rub = new Map<string, number>(); if (units.length) made.forEach((a, i) => made.forEach((b, j) => {
    if (j <= i || a.unit === b.unit || a.of === 'silk' || b.of === 'silk') return; for (let k = 0; k < 3; k++) if (T[i].box[k] > T[j].box[k + 3] || T[j].box[k] > T[i].box[k + 3]) return
    const child = units[b.unit]?.up === a.unit ? b.unit : units[a.unit]?.up === b.unit ? a.unit : -1, p = child < 0 ? null : units[child].pivot; let far = 0
    gap(T[i], T[j], 0, 1e-6, (x, y, z) => { far = Math.max(far, p ? Math.hypot(x - p.x, y - p.y, z - p.z) : 9 * mm) }); if (far > 3 * mm) { const w = `${a.who || a.of} on ${b.who || b.of}`; rub.set(w, Math.max(rub.get(w) ?? 0, far / mm)) }
  })); for (const [w, d] of rub) bad.push(`rubs ${d.toFixed(1)} mm from the joint: ${w}`)
  const by = new Map<number, number[]>(); made.forEach((_, i) => { const r = find(i); by.set(r, [...(by.get(r) ?? []), i]) })
  const gs = [...by.values()].sort((a, b) => b.length - a.length), groups: Report['groups'] = []
  const far = (A: Tri, B: Tri) => Math.hypot(...[0, 1, 2].map(a => Math.max(0, A.box[a] - B.box[a + 3], B.box[a] - A.box[a + 3])))
  for (const g of gs.slice(1)) { let best = 4 * mm; const inn = new Set(g), pairs: number[][] = []; for (const i of g) for (let j = 0; j < made.length; j++) if (!inn.has(j)) { const d = far(T[i], T[j]); if (d < best) pairs.push([d, i, j]) } pairs.sort((x, y) => x[0] - y[0]); let left = 60; for (const [d, i, j] of pairs) { if (d >= best || !left--) break; best = Math.min(best, gap(T[i], T[j], 0, best)) } const b = T[g[0]].box; groups.push({ who: [...new Set(g.map(i => made[i].who))], n: g.length, gap: best / mm, at: [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2] }) }
  const deepest = new Map<string, number>(), v = new THREE.Vector3(); made.forEach((s, i) => { if (!s.stone) return; const inv = s.stone.m.clone().invert(); made.forEach((o, j) => { if (i === j || o.sawn) return; for (let a = 0; a < 3; a++) if (T[i].box[a] > T[j].box[a + 3] || T[j].box[a] > T[i].box[a + 3]) return; let d = 0; const q = o.g.attributes.position; for (let k = 0; k < q.count; k++) { v.fromBufferAttribute(q, k).applyMatrix4(inv); d = Math.max(d, sunk(s.stone!.cut, v.x, v.y, v.z)) } if (d > deep) { const w = `${o.stone ? 'stone' : o.who} in ${s.stone!.cut}`; deepest.set(w, Math.max(deepest.get(w) ?? 0, d)) } }) })
  const hole = new Map<string, number>(); for (const h of holes) made.forEach((o, i) => { const c = 'xyz'.indexOf(h.axis), a = (c + 1) % 3, b = (c + 2) % 3; let d = 0; const t = o.g.attributes.position.array; for (let k = 0; k < t.length; k += 3) { if (Math.abs(t[k + c] - h.at[c]) < h.h) d = Math.max(d, h.r - Math.hypot(t[k + a] - h.at[a], (t[k + b] - h.at[b]) / (h.k ?? 1))) } if (d > tol) hole.set(o.who || 'stone', Math.max(hole.get(o.who || 'stone') ?? 0, d / mm)) })
  return { parts: made.length, groups, sunk: [...deepest].map(([who, depth]) => ({ who, depth })), hole: [...hole].map(([who, depth]) => ({ who, depth })), bad }
}
