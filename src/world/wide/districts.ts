/** Which part of a land one is in: numbers from 0 to 1 that add up to 1 inside the land, soft at their edges. Pure, no three.js. The ground's colour, the plants and what lies about should all ask here, so that they agree. */
import { fbm, smooth, type V2 } from '../maths.ts'
import { SITES, STREAMS } from './plan.ts'

const at = (id: string) => { const s = SITES.find(q => q.id === id)!; return [s.x, s.z] as const }
const toLine = (P: readonly V2[], x: number, z: number) => { let d = 1e9; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], dx = P[i][0] - ax, dz = P[i][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)) } return d }
export interface Elder { /** tall red trunks far apart, needles, almost nothing else */ trunks: number; /** along the stream: wet, black soil, ferns over one's head */ gorge: number; /** the Makers' fallen city: pale paving under moss */ city: number; /** round the tower trees: bare root and bark, light from far above */ crowns: number }
const CITY = at('elder-city'), TOWERS = at('elder-towers'), LAST = at('elder-last'), BROOK = STREAMS.find(s => s.id === 'elder-water')!.pts
/** Only means something where landAt(x, z).elderwood is more than nothing. */
export function elderAt(x: number, z: number, o: Elder = { trunks: 1, gorge: 0, city: 0, crowns: 0 }) {
  const n = (fbm(x * 0.03 + 9, z * 0.03 + 4, 2) - 0.5) * 34; let left = 1; const take = (v: number) => { const t = left * v; left -= t; return t }
  o.city = take(smooth(88, 58, Math.hypot(x - CITY[0], z - CITY[1]) + n)); o.gorge = take(smooth(46, 22, toLine(BROOK, x, z) + n * 0.6)); o.crowns = take(Math.max(smooth(84, 50, Math.hypot(x - TOWERS[0], z - TOWERS[1]) + n), smooth(60, 34, Math.hypot(x - LAST[0], z - LAST[1]) + n))); o.trunks = left; return o
}
/** 0..1 how much of Elderwood's floor is needles and roots, not moss and leaves. */
export function litterAt(x: number, z: number, e: Elder = elderAt(x, z)) { const a = fbm(x * 0.045 + 61, z * 0.045 + 17, 3), b = fbm(x * 0.13 + 5, z * 0.13 + 77, 2), v = a * 0.65 + b * 0.35; return e.trunks * smooth(0.60, 0.47, v) + e.crowns * smooth(0.66, 0.5, v) + e.gorge * 0.8 * smooth(0.46, 0.36, v) + e.city * 0.7 * smooth(0.5, 0.4, v) }
/** The first sight of the Stone Face: from the bend of the pass road to the hill it rests on, a ride where a giant fell and took its neighbours along. 0..1 how open it is. */
export const RIDE = { x: -316, z: -42, tx: -396, tz: -262 }
export function rideAt(x: number, z: number, pad = 0) {
  if (x > -280 || x < -430 || z > -30 || z < -275) return 0
  const dx = RIDE.tx - RIDE.x, dz = RIDE.tz - RIDE.z, L = Math.hypot(dx, dz), t = Math.min(1, Math.max(0, ((x - RIDE.x) * dx + (z - RIDE.z) * dz) / (L * L))), d = Math.hypot(x - RIDE.x - dx * t, z - RIDE.z - dz * t), w = 7 + 13 * t + pad
  return d < w ? 1 : d > w + 5 ? 0 : 1 - (d - w) / 5
}
