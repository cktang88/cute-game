/** Where a road runs beside a drop, a fence stands between the two: posts and two poles, found from the ground itself, so that no road of any land needs one drawn for it. It holds against walking and running; whoever jumps with the umbrella may leave. */
import type { Ctx } from '../../core/types.ts'
import { canGo, heightAt } from '../layout.ts'
import { rng } from '../maths.ts'
import { addTimber, part, timber, type V3 } from './drift.ts'
import { ROADS, roadCurves } from './plan.ts'

const EVERY = 0.75, FALL = 1.45
export const guardTest = { lines: [] as V3[][] }
export function createGuards(ctx: Ctx) {
  const W = ctx.spaces.world, R = rng(77120)
  const crossed = (own: number, x: number, z: number) => roadCurves.some((c, r) => { if (r === own) return false; for (let i = 1; i < c.length; i++) { const [ax, az] = c[i - 1], [bx, bz] = c[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < 2.4) return true } return false })
  roadCurves.forEach((c, own) => { const lines: V3[][] = [], p = part()
    const q: number[][] = []; let rest = 0
    for (let i = 1; i < c.length; i++) { const [ax, az] = c[i - 1], [bx, bz] = c[i], l = Math.hypot(bx - ax, bz - az) || 1; let s = rest; for (; s < l; s += EVERY) q.push([ax + (bx - ax) * s / l, az + (bz - az) * s / l, (bx - ax) / l, (bz - az) / l]); rest = s - l }
    for (const side of [-1, 1]) {
      // how far from the middle the ground breaks off, or 0
      const at = q.map(([x, z, tx, tz]) => { if (!canGo(x, z)) return 0; const h0 = heightAt(x, z), h = (o: number) => heightAt(x - tz * o * side, z + tx * o * side); for (let o = 0.9; o <= 4.4; o += 0.25) { const a = h(o); if (Math.abs(a - h0) > 1.4) return 0; if (a - h(o + 0.8) > 0.8 && a - h(o + 1.7) > FALL) { const m = Math.max(0.95, o - 0.2); return crossed(own, x - tz * m * side, z + tx * m * side) ? 0 : m } } return 0 })
      // short gaps are closed, single points forgotten
      for (let i = 0; i < at.length; i++) if (!at[i]) { let a = i; while (a > 0 && !at[a]) a--; let b = i; while (b < at.length - 1 && !at[b]) b++; if (at[a] && at[b] && b - a < 9) { const from = at[a], to = at[b]; for (let k = a + 1; k < b; k++) at[k] = from + (to - from) * (k - a) / (b - a) } }
      for (let i = 0; i < q.length; i++) { if (!at[i]) continue; let j = i; while (j < q.length && at[j]) j++; const a = Math.max(0, i - 2), b = Math.min(q.length - 1, j + 1)
        if (j - i > 3) { const line: V3[] = []; for (let k = a; k <= b; k += 2) { let m = 9; for (let d = -2; d <= 2; d++) m = Math.min(m, at[Math.min(j - 1, Math.max(i, k + d))]); const [x, z, tx, tz] = q[k], X = x - tz * m * side, Z = z + tx * m * side; line.push([X, heightAt(X, Z), Z]) } if (line.length > 1) lines.push(line) }
        i = j }
    }
  for (const line of lines) { let run = 9
    line.forEach((v, i) => { if (i) run += Math.hypot(v[0] - line[i - 1][0], v[2] - line[i - 1][2]); if (run > 1.9 || i === line.length - 1) { run = 0; timber(p, [v[0], v[1] - 0.3, v[2]], [v[0] + (R() - 0.5) * 0.08, v[1] + 1.02 + R() * 0.1, v[2] + (R() - 0.5) * 0.08], 0.062, 0.05, { sides: 7, segs: 2, rough: 0.14, seed: R() }) }
      if (!i) return; const o = line[i - 1]; for (const h of [0.45, 0.86]) timber(p, [o[0], o[1] + h, o[2]], [v[0], v[1] + h, v[2]], 0.038, 0.038, { sides: 6, segs: 1, rough: 0.06, seed: R() })
      const dx = v[0] - o[0], dz = v[2] - o[2], hi = Math.max(o[1], v[1]); W.colliders.add({ kind: 'box', x: (o[0] + v[0]) / 2, z: (o[2] + v[2]) / 2, hx: Math.hypot(dx, dz) / 2 + 0.05, hz: 0.07, yaw: -Math.atan2(dz, dx), y0: Math.min(o[1], v[1]) - 0.4, y1: hi + 2.6, rail: true, noClimb: true, hop: hi + 0.95 }) }) }
  guardTest.lines.push(...lines); if (lines.length) addTimber(ctx, p, 'guard ' + ROADS[own].id) })
}
