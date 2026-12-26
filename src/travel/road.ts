/**
 * The road net for the wagon: every path of layout.ts at one metre, nudged clear of whatever stands beside it, with the stops.
 * A Track is one drive along it: smooth, every half metre, with the height of the deck or the ground.
 */
import type { Collider, Ctx } from '../core/types.ts'
import { curve, heightAt, PATHS, pathDist, poi, type V2, waterAt } from '../world/layout.ts'

export interface Stop { id: string; name: string; node: number; x: number; z: number; /** the way the road runs here */ yaw: number; /** the bell post */ px: number; pz: number; /** the road ends before the place itself */ short?: boolean }
interface Node { x: number; z: number; to: number[] }
export const nodes: Node[] = [], stops: Stop[] = []
/** Half the width it needs, with a hand to spare. The bridge has a little less, and it goes over in the middle. */
const CLEAR = 1.25, HIGH = 2.7
/** Where it stops: a little before each place, where the road is level and open. */
const AT: Record<string, V2> = { home: [1, 77.8], village: [77, 103.2], pier: [35, -14.5], log: [-55, 8], greattree: [-111, -67], grove: [-124, 18.5], mushrooms: [-167, 96], grotto: [-140, -126], stones: [-24, -170], arches: [16, -135], overlook: [57, -152.5], lavender: [171, 39], falls: [150, -86], springs: [145, 124], windmill: [120, 169.5], blossom: [-50, 153] }
/** The ramp to the Kite Overlook is too steep for a loaded wagon: the road ends at its foot. */
const FOOT = [72, -164], SHORT = new Set(['overlook'])

function away(c: Collider, x: number, z: number): [number, number, number] {
  if (c.kind === 'circle') { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz) || 1e-3; return [d - c.r, dx / d, dz / d] }
  const a = c.yaw ?? 0, q = Math.cos(a), w = Math.sin(a), dx = x - c.x, dz = z - c.z, X = dx * q - dz * w, Z = dx * w + dz * q, ox = Math.abs(X) - c.hx, oz = Math.abs(Z) - c.hz
  let gx: number, gz: number, d: number
  if (ox > 0 || oz > 0) { const ex = Math.max(0, ox) * Math.sign(X), ez = Math.max(0, oz) * Math.sign(Z); d = Math.hypot(ex, ez); gx = ex / d; gz = ez / d } else if (ox > oz) { d = ox; gx = Math.sign(X); gz = 0 } else { d = oz; gx = 0; gz = Math.sign(Z) }
  return [d, gx * q + gz * w, -gx * w + gz * q]
}
const cell = new Map<number, Collider[]>(), id = (i: number, j: number) => (i + 64) * 256 + j + 64, off = [0, 0]
/** How far and which way to step aside here, into off. */
function push(x: number, z: number) {
  off[0] = off[1] = 0; const near = cell.get(id(Math.floor(x / 8), Math.floor(z / 8))); if (!near) return; const y = Math.max(heightAt(x, z), waterAt(x, z))
  for (const c of near) { if ((c.y1 ?? 60) < y + 0.2 || (c.y0 ?? -60) > y + HIGH) continue; const [d, gx, gz] = away(c, x, z); if (d < CLEAR) { off[0] += gx * (CLEAR - d); off[1] += gz * (CLEAR - d) } }
}
const LAV = PATHS.find(p => p[0][0] === 92 && p[1][0] === 132)!
export function buildRoad(ctx: Ctx) {
  const key = new Map<string, number>(), name = (x: number, z: number) => `${x.toFixed(2)},${z.toFixed(2)}`, ends = new Set<string>(PATHS.flatMap(p => p.map(q => name(q[0], q[1]))))
  for (const p of PATHS) {
    if (p === LAV) continue; let last = -1; const cut = p.findIndex(q => q[0] === FOOT[0] && q[1] === FOOT[1])
    for (const [x, z] of curve(cut > 0 ? p.slice(0, cut + 1) : p, 1)) { // joints of two paths are the same point
      const k = name(x, z), had = ends.has(k) ? key.get(k) : undefined, i = had ?? nodes.push({ x, z, to: [] }) - 1; key.set(k, i)
      if (last >= 0 && last !== i) { nodes[last].to.push(i); nodes[i].to.push(last) } last = i
    }
  }
  // the lavender road starts between two market stalls: a wagon goes round behind them
  { let last = nearest(102, 107); for (const [x, z] of [...curve([[nodes[last].x, nodes[last].z], [105.5, 104.5], [106.3, 99.5], [107.6, 95]], 1).slice(1), ...curve(LAV, 1).filter(q => q[1] < 94)]) { const k = name(x, z), had = ends.has(k) ? key.get(k) : undefined, i = had ?? nodes.push({ x, z, to: [] }) - 1; key.set(k, i); nodes[last].to.push(i); nodes[i].to.push(last); last = i }
    for (const j of PATHS) if (j !== LAV && name(...j[0]) === name(...LAV[LAV.length - 1])) { const i = key.get(name(...j[0]))!; if (i !== last) { nodes[last].to.push(i); nodes[i].to.push(last) } } }
  // clear of walls, posts and trunks that lean into the road
  const big = [...ctx.spaces.world.colliders]
  for (const c of big) { const r = (c.kind === 'circle' ? c.r : Math.hypot(c.hx, c.hz)) + CLEAR; for (let i = Math.floor((c.x - r) / 8); i <= Math.floor((c.x + r) / 8); i++) for (let j = Math.floor((c.z - r) / 8); j <= Math.floor((c.z + r) / 8); j++) { const k = id(i, j), l = cell.get(k); if (l) l.push(c); else cell.set(k, [c]) } }
  for (let pass = 0; pass < 14; pass++) for (const n of nodes) {
    push(n.x, n.z); let px = off[0], pz = off[1]
    if (n.to.length === 2) { const a = nodes[n.to[0]], b = nodes[n.to[1]]; px += ((a.x + b.x) / 2 - n.x) * 0.5; pz += ((a.z + b.z) / 2 - n.z) * 0.5 }
    n.x += px * 0.6; n.z += pz * 0.6
  }
  for (const [k, [x, z]] of Object.entries(AT)) {
    const node = nearest(x, z), n = nodes[node], a = nodes[n.to[0]], b = nodes[n.to[1] ?? node], yaw = Math.atan2(b.x - a.x, b.z - a.z); let px = n.x, pz = n.z, bs = -1e9
    for (const s of [1, -1]) for (const w of [2.3, 2.7, 3.2]) for (const f of [0, 1.2, -1.2, 2.4]) { // beside the road, on level ground, clear of everything
      const X = n.x + Math.cos(yaw) * w * s + Math.sin(yaw) * f, Z = n.z - Math.sin(yaw) * w * s + Math.cos(yaw) * f; let room = 2; for (const c of big) if (Math.abs(c.x - X) < 14 && Math.abs(c.z - Z) < 14) room = Math.min(room, away(c, X, Z)[0])
      const score = Math.min(room, 1.2) * 4 - Math.abs(heightAt(X, Z) - heightAt(n.x, n.z)) * 3 - w - Math.abs(f) * 0.2 + Math.min(0, pathDist(X, Z) - 1.9) * 6 - (waterAt(X, Z) > heightAt(X, Z) - 0.1 ? 50 : 0); if (score > bs) { bs = score; px = X; pz = Z }
    }
    stops.push({ id: k, name: poi(k).name, node, x: n.x, z: n.z, yaw, px, pz, short: SHORT.has(k) })
  }
}
export function nearest(x: number, z: number) { let b = 0, bd = 1e9; for (let i = 0; i < nodes.length; i++) { const d = (nodes[i].x - x) ** 2 + (nodes[i].z - z) ** 2; if (d < bd) { bd = d; b = i } } return b }

/** Metres by road from one node to every other, and the way back. A binary heap; about 1700 nodes. */
export function reach(from: number): { d: Float32Array; via: Int32Array } {
  const d = new Float32Array(nodes.length).fill(1e9), via = new Int32Array(nodes.length).fill(-1), H: number[] = [from]; d[from] = 0
  const swap = (i: number, j: number) => { const t = H[i]; H[i] = H[j]; H[j] = t }
  while (H.length) {
    const i = H[0], e = H.pop()!; if (H.length) { H[0] = e; for (let k = 0; ;) { let m = k; for (const c of [2 * k + 1, 2 * k + 2]) if (c < H.length && d[H[c]] < d[H[m]]) m = c; if (m === k) break; swap(m, k); k = m } }
    for (const j of nodes[i].to) { const q = d[i] + Math.hypot(nodes[j].x - nodes[i].x, nodes[j].z - nodes[i].z); if (q < d[j] - 1e-4) { d[j] = q; via[j] = i; H.push(j); for (let k = H.length - 1; k > 0;) { const p = (k - 1) >> 1; if (d[H[p]] <= d[H[k]]) break; swap(p, k); k = p } } }
  }
  return { d, via }
}
export interface Track { x: Float32Array; y: Float32Array; z: Float32Array; n: number; /** metres along at which the front axle sets off, and stops */ s0: number; s1: number }
const STEP = 0.5, MORE = 7
/** Straight on past a node, away from another: along the road where there is one. */
function onward(i: number, before: number): V2[] {
  const out: V2[] = []; let a = nodes[before], n = i, left = MORE
  while (left > 0) {
    const p = nodes[n], dx = p.x - a.x, dz = p.z - a.z, l = Math.hypot(dx, dz) || 1; let best = -1, bc = 0.8; for (const j of nodes[n].to) { const q = nodes[j], m = Math.hypot(q.x - p.x, q.z - p.z) || 1, c = (dx * (q.x - p.x) + dz * (q.z - p.z)) / l / m; if (c > bc && nodes[j] !== a) { bc = c; best = j } }
    if (best < 0) { out.push([p.x + dx / l * left, p.z + dz / l * left]); break } a = p; left -= Math.hypot(nodes[best].x - p.x, nodes[best].z - p.z); n = best; out.push([nodes[n].x, nodes[n].z])
  }
  return out
}
export function track(ctx: Ctx, from: number, to: number): Track | null {
  const { via } = reach(to), L: number[] = [from]; while (L[L.length - 1] !== to) { const n = via[L[L.length - 1]]; if (n < 0) return null; L.push(n) } if (L.length < 3) return null
  const pts: V2[] = [...onward(from, L[1]).reverse(), ...L.map(i => [nodes[i].x, nodes[i].z] as V2), ...onward(to, L[L.length - 2])]
  let len = 0; const S = [0]; for (let i = 1; i < pts.length; i++) S.push(len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const n = Math.floor(len / STEP) + 1, x = new Float32Array(n), y = new Float32Array(n), z = new Float32Array(n)
  for (let i = 0, k = 0; i < n; i++) { const s = i * STEP; while (k < pts.length - 2 && S[k + 1] < s) k++; const t = Math.min(1, (s - S[k]) / (S[k + 1] - S[k] || 1)); x[i] = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * t; z[i] = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * t }
  const even = (a: Float32Array, k: number, i0 = 1, i1 = n - 1) => { for (let p = 0; p < k; p++) { let b = a[i0 - 1]; for (let i = i0; i < i1; i++) { const c = a[i]; a[i] = (b + 2 * c + a[i + 1]) / 4; b = c } } }
  for (const a of [x, z]) even(a, 30) // corners become bends, hairpins become loops, and none of them ends at a tree
  for (let p = 0; p < 60; p++) { let any = false; for (let i = 5; i < n - 5; i++) { let d = Math.atan2(x[i + 4] - x[i], z[i + 4] - z[i]) - Math.atan2(x[i] - x[i - 4], z[i] - z[i - 4]); d -= Math.round(d / 6.28318) * 6.28318; if (Math.abs(d) > 0.75) { any = true; for (const a of [x, z]) even(a, 3, Math.max(1, i - 12), Math.min(n - 1, i + 12)); i += 6 } } if (!any) break }
  for (let p = 0; p < 5; p++) { for (let i = 0; i < n; i++) { push(x[i], z[i]); x[i] += off[0] * 0.8; z[i] += off[1] * 0.8 } for (const a of [x, z]) even(a, p < 4 ? 5 : 2) }
  const W = ctx.spaces.world; let h = heightAt(x[0], z[0]) + 0.2; for (let i = 0; i < n; i++) { const g = W.groundAt(x[i], z[i], h + 0.1); h = y[i] = Number.isFinite(g) ? g : h }
  for (let p = 0; p < 4; p++) { let b = y[0]; for (let i = 1; i < n - 1; i++) { const c = y[i]; y[i] = (b + 2 * c + y[i + 1]) / 4; b = c } }
  return { x, y, z, n, s0: MORE, s1: (n - 1) * STEP - MORE }
}
export function along(t: Track, s: number, out: { x: number; y: number; z: number }) { const f = Math.min(t.n - 1.001, Math.max(0, s / STEP)), i = f | 0, k = f - i; out.x = t.x[i] + (t.x[i + 1] - t.x[i]) * k; out.y = t.y[i] + (t.y[i + 1] - t.y[i]) * k; out.z = t.z[i] + (t.z[i + 1] - t.z[i]) * k ; return out }
