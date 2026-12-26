/**
 * Where the lens looks from on a ride, worked out for the whole way before it begins, since the road is known: as clear as can be of posts, walls and
 * rising ground, always from the same distance, and never turning faster than STEP a stage. A reacting lens dodges late, and quickly; this one drifts.
 */
import type { Collider } from '../core/types.ts'
import { heightAt } from '../world/layout.ts'
import { grove, TREES } from '../gather/orchard.ts'
import { along, type Track } from './road.ts'

const TAU = Math.PI * 2, YAWS = 48, STEP = TAU / YAWS, PITCH = [0.17, 0.32, 0.5], N = YAWS * PITCH.length, wrap = (a: number) => a - Math.round(a / TAU) * TAU
/** The lens aims this far before the front axle, so that the animal has road ahead of it in the picture. */
export const AHEAD = 1
export interface Path { /** metres of road a stage */ each: number; yaw: Float32Array; pitch: Float32Array; s0: number; L: number }
/** What has to be seen: the back of the wagon, whoever sits in it, the animal; metres before the point aimed at, and how much each matters. */
const SEEN = [[-3.2, 0.6], [-1.3, 1.5], [1.4, 1.2]]
/** How much something round, `h` high above the point aimed at, stands before them. */
function over(X: number, Z: number, r: number, dx: number, dz: number, flat: number, hx: number, hz: number, h: number, up: number) {
  let v = 0; const lx = dx * flat, lz = dz * flat
  for (const [m, k] of SEEN) { // from there to the lens
    const ax = hx * m, az = hz * m, ex = lx - ax, ez = lz - az, l = Math.hypot(ex, ez), f = ((X - ax) * ex + (Z - az) * ez) / l; if (f < 0.8 || f > l + r || h < up * Math.min(f, l) * 0.9 - 0.7) continue
    const off = Math.abs((X - ax) * ez - (Z - az) * ex) / l - r; if (off < 0.5) v += k * Math.min(1, (0.5 - off) / 0.5) * (f > l - 2.5 ? 1.6 : 1)
  }
  return v
}
/** `each`: metres driven in half a second at full speed, so that one step a stage is 15 degrees a second. `skip`: the wagon's own colliders. */
export function plan(T: Track, L: number, each: number, wide: number, all: Iterable<Collider>, skip: Collider[], from = T.s0): Path {
  const n = Math.max(2, Math.ceil((T.s1 - from) / each) + 1), cost = new Float32Array(N), best = new Float32Array(N).fill(0), next = new Float32Array(N), back = new Int16Array(n * N), P = { x: 0, y: 0, z: 0 }, Q = { x: 0, y: 0, z: 0 }
  const grid = new Map<number, Collider[]>(), key = (i: number, j: number) => (i + 4096) * 8192 + j + 4096, G = 12
  for (const c of all) { if (skip.includes(c)) continue; const r = (c.kind === 'circle' ? c.r : Math.hypot(c.hx, c.hz)) + L + 1; for (let i = Math.floor((c.x - r) / G); i <= Math.floor((c.x + r) / G); i++) for (let j = Math.floor((c.z - r) / G); j <= Math.floor((c.z + r) / G); j++) { const k = key(i, j), l = grid.get(k); if (l) l.push(c); else grid.set(k, [c]) } }
  // crowns have no colliders: fruit trees and berry bushes by their size
  const leaves: [number, number, number, number][] = []; for (const g of ['wild', 'garden']) for (const t of grove(g)) { const k = TREES[t.id]; if (k && t.s > 0.3) leaves.push([t.x, t.z, k.spec.w * 0.62 * t.s * 0.45, t.y + k.spec.h * 0.62 * t.s]) }
  for (let i = 0; i < n; i++) {
    const s = Math.min(T.s1, from + i * each); along(T, s, P); along(T, s - 1.2, Q); const head = Math.atan2(P.x - Q.x, P.z - Q.z), x = P.x + Math.sin(head) * AHEAD, y = P.y + 1.75, z = P.z + Math.cos(head) * AHEAD, near = grid.get(key(Math.floor(x / G), Math.floor(z / G))) ?? [], green = leaves.filter(l => Math.hypot(l[0] - x, l[1] - z) < L + 3), hx = Math.sin(head), hz = Math.cos(head)
    for (let j = 0; j < YAWS; j++) {
      const a = j * STEP, dx = Math.sin(a), dz = Math.cos(a), o = Math.abs(wrap(a - head - Math.PI)), side = Math.abs(o - 1.6) * 0.3 + Math.max(0, o - 2.3) * 1.2 + Math.max(0, 1 - o) * 2 // a little ahead of it, so that one sees a face; from behind only when nothing else will do
      const g1 = heightAt(x + dx * L * 0.35, z + dz * L * 0.35), g2 = heightAt(x + dx * L * 0.68, z + dz * L * 0.68), g3 = heightAt(x + dx * L, z + dz * L)
      for (let p = 0; p < PITCH.length; p++) {
        const up = Math.tan(PITCH[p]), flat = L * Math.cos(PITCH[p]); let bad = side + p * 0.12
        bad += Math.max(0, g1 + 0.2 - y - up * flat * 0.35) * 2 + Math.max(0, g2 + 0.35 - y - up * flat * 0.68) * 2.5 + Math.max(0, g3 + 0.8 - y - up * flat) * 3
        for (const l of green) if (l[3] > y - 1.2) { const v = over(l[0] - x, l[1] - z, l[2], dx, dz, flat, hx, hz, l[3] - y, up); if (v > 0) bad += v * 1.1 }
        for (const c of near) {
          const X = c.x - x, Z = c.z - z, f = X * dx + Z * dz, l = X * dz - Z * dx, low = c.y0 ?? -60, top = c.y1 ?? 60
          if (c.kind === 'circle') {
            const h = y + up * Math.min(flat, Math.max(0, f)); if (top < h - 0.9 || low > h + 1.6) continue
            if (c.r < 0.2) { const far = flat - f; /* from the lens */ if (far > 0.1 && far < 5 && Math.abs(l) < far * wide + 0.9) bad += far < 3.6 ? 1.1 * (1 - far / 5) : 0.25 * (1 - far / 5); continue }
            bad += over(X, Z, c.r + 0.15, dx, dz, flat, hx, hz, top - y, up) * 1.8
          } else {
            const q = Math.cos(c.yaw ?? 0), w = Math.sin(c.yaw ?? 0), ox = -(X * q - Z * w), oz = -(X * w + Z * q), ux = dx * q - dz * w, uz = dx * w + dz * q, HX = c.hx + 0.35, HZ = c.hz + 0.35; let t0 = 1.1, t1 = flat + 0.4
            if (Math.abs(ux) < 1e-5) { if (Math.abs(ox) > HX) continue } else { const a = (-HX - ox) / ux, b = (HX - ox) / ux; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)) }
            if (Math.abs(uz) < 1e-5) { if (Math.abs(oz) > HZ) continue } else { const a = (-HZ - oz) / uz, b = (HZ - oz) / uz; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)) }
            if (t0 < t1 && y + up * t0 < top && y + up * t1 > low) bad += 4
          }
        }
        cost[j * PITCH.length + p] = bad
      }
    }
    for (let j = 0; j < YAWS; j++) for (let p = 0; p < PITCH.length; p++) {
      let b = 1e9, at = 0; if (i === 0) b = 0; else for (let e = -1; e <= 1; e++) for (let k = Math.max(0, p - 1); k <= Math.min(PITCH.length - 1, p + 1); k++) { const m = (j + e + YAWS) % YAWS * PITCH.length + k, v = best[m] + (e ? 0.12 : 0) + (k !== p ? 0.18 : 0); if (v < b) { b = v; at = m } }
      const m = j * PITCH.length + p; next[m] = b + cost[m]; back[i * N + m] = at
    }
    best.set(next)
  }
  let m = 0; for (let k = 1; k < N; k++) if (best[k] < best[m]) m = k
  const yaw = new Float32Array(n), pitch = new Float32Array(n); for (let i = n - 1; i >= 0; i--) { yaw[i] = Math.floor(m / PITCH.length) * STEP; pitch[i] = PITCH[m % PITCH.length]; m = back[i * N + m] }
  for (let i = 1; i < n; i++) yaw[i] = yaw[i - 1] + wrap(yaw[i] - yaw[i - 1])
  for (const a of [yaw, pitch]) for (let k = 0; k < 5; k++) { let b = a[0]; for (let i = 1; i < n - 1; i++) { const c = a[i]; a[i] = (b + 2 * c + a[i + 1]) / 4; b = c } } // no step feels like a step
  return { each, yaw, pitch, s0: from, L }
}
/** The way to look at `s` metres along. */
export function lensAt(p: Path, s: number, out: { yaw: number; pitch: number }) { const n = p.yaw.length, f = Math.min(n - 1.001, Math.max(0, (s - p.s0) / p.each)), i = f | 0, k = f - i; out.yaw = p.yaw[i] + (p.yaw[i + 1] - p.yaw[i]) * k; out.pitch = p.pitch[i] + (p.pitch[i + 1] - p.pitch[i]) * k; return out }
