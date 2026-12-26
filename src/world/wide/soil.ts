/** What the ground of the outer lands is made of, point by point: for whoever sows, places or walks there. Pure, no three.js; soilAt takes about four microseconds. */
import { lerp, clamp, fbm, noise, smooth } from '../maths.ts'
import { inwards, landAt } from '../lands.ts'
import { litterAt, rideAt } from './districts.ts'
import { CHAIR, crossAt, chalkAt, chalkEnds, runAt, shoreZ, SITES, tarnAt } from './plan.ts'
import { roadDist, streamLevel, wideHeight } from './ground.ts'

const w = landAt(0, 0), dn = { long: 0, bitten: 0, scar: 0 }
/** 0 flat .. 1 upright, over 4 m. */
export const wideSlope = (x: number, z: number) => { const a = wideHeight(x - 2, z) - wideHeight(x + 2, z), b = wideHeight(x, z - 2) - wideHeight(x, z + 2); return 1 - 4 / Math.hypot(a, 4, b) }
/** 0..1: dune sand, blown up behind the beach. */
export const duneAt = (x: number, z: number) => { if (x < 250 || z < 330) return 0; const [u, v] = inwards(x, z, o3); return smooth(250, 282, u) * (1 - smooth(372, 412, u)) * smooth(330, 352, v) * smooth(20, -4, z - shoreZ(x)) }
const o2: [number, number] = [0, 0], o3: [number, number] = [0, 0]
/** 0..1: at the foot of the white cliffs, or in their wall. */
export const chalkNear = (x: number, z: number) => { chalkAt(x, z, o2, 30); return o2[0] < -20 ? 0 : smooth(-2.6, -0.6, o2[0]) * smooth(26, 12, o2[0]) * chalkEnds(o2[1]) }
/** landAt, but the dunes belong to the Saltings also where the red country begins. */
export function landHere(x: number, z: number, o: ReturnType<typeof landAt>) { landAt(x, z, o); const d = duneAt(x, z); if (d) { o.saltings = Math.max(o.saltings, d); o.amber *= 1 - d } return o }
/** 0..1: loose sand: dunes, beaches and the flats the tide leaves. */
export function sandAt(x: number, z: number) { return Math.max(duneAt(x, z), smooth(lerp(-26, -46, smooth(84, 154, x)), lerp(-10, -14, smooth(84, 154, x)), z - shoreZ(x) + (noise(x * 0.06, z * 0.06) - 0.5) * 16) * smooth(2.9, 1.5, wideHeight(x, z)) * smooth(0.22, 0.12, wideSlope(x, z))) }
/** 0..1: the level ground of a place, where buildings, sights and people stand. Keep plants with trunks out of it, and tall ones low. */
export function siteAt(x: number, z: number) { let m = 0; for (const s of SITES) { const d = Math.hypot(x - s.x, z - s.z); if (d < s.flat * 1.3 + 3) m = Math.max(m, 1 - smooth(s.flat * 0.8, s.flat * 1.3 + 3, d)) } return m }
/** 0..1 how thickly trees should stand. Ground, light and map read the same number. */
export function wideForest(x: number, z: number) {
  const h = wideHeight(x, z), l = streamLevel(x, z); if (h < (l > 0 ? l + 0.3 : 0.5)) return 0
  landAt(x, z, w); const n = fbm(x * 0.016 + 40, z * 0.016 + 11, 3), stand = smooth(0.44, 0.62, n)
  let f = w.elderwood * (0.55 + 0.45 * stand) + w.drowned * 0.5 * stand + w.whitecap * 0.75 * smooth(0.48, 0.62, n) * smooth(104, 78, h) + w.heath * 0.12 * smooth(0.6, 0.7, n) + w.valley * 0.8 * stand
  // Snow Cross: trees stand between the runs, never on them, on the ice or under the chairs
  if (w.whitecap > 0) { const r = runAt(x, z); if (r > -60) { f = Math.max(f, 0.8 * smooth(0.36, 0.56, n) * smooth(-60, -40, r)); const dx = CHAIR.top[0] - CHAIR.low[0], dz = CHAIR.top[1] - CHAIR.low[1], q = dx * dx + dz * dz, t = clamp(((x - CHAIR.low[0]) * dx + (z - CHAIR.low[1]) * dz) / q, 0, 1); f *= smooth(-3, -7, r) * smooth(5, 8, Math.hypot(x - CHAIR.low[0] - dx * t, z - CHAIR.low[1] - dz * t)) } f *= smooth(-3, -7, tarnAt(x, z)) }
  f *= smooth(0.42, 0.25, wideSlope(x, z)) * smooth(2.5, 6.5, roadDist(x, z))
  // and thickly on the bank round it, steep or not
  if (z < -290) { const c = crossAt(x, z); if (c > -34 && c < 0) f = Math.max(f, 0.95 * smooth(-1, -5, c) * smooth(-34, -24, c) * smooth(3, 7, roadDist(x, z)) * smooth(0.55, 0.45, wideSlope(x, z)) * smooth(0.25, 0.5, noise(x * 0.07, z * 0.07 + 3))) }
  return clamp(f * (1 - siteAt(x, z)) * (1 - rideAt(x, z, 4)), 0, 1)
}
/** The open downs from afar: `long` 0..1 where grass has been left to grow, `bitten` where the flock has been, `scar` where the turf has slipped off the chalk. */
export function downsAt(x: number, z: number, h: number, sl: number, o = { long: 0, bitten: 0, scar: 0 }) {
  const in_ = smooth(60, 86, x) * smooth(262, 282, z) * smooth(6, 10, h); if (!in_) { o.long = o.bitten = o.scar = 0; return o }
  const wx = x + 9 * (noise(x * 0.06, z * 0.06 + 40) - 0.5), wz = z + 9 * (noise(x * 0.06 + 40, z * 0.06) - 0.5), a = noise(wx * 0.052 + 11, wz * 0.075 + 5), b = noise(wx * 0.045 + 70, wz * 0.06 + 23), c = noise(wx * 0.16 + 31, wz * 0.16 + 9), near = smooth(3.5, 7, roadDist(x, z))
  o.long = in_ * smooth(0.55, 0.63, a * 0.8 + c * 0.2); o.bitten = in_ * smooth(0.6, 0.68, b * 0.8 + c * 0.2) * (1 - o.long); o.scar = in_ * near * smooth(0.05, 0.09, sl) * smooth(0.72, 0.8, c + 0.5 * Math.max(0, b - 0.5)) * (1 - o.long); return o
}
export interface Soil {
  /** height of the ground */ h: number
  /** metres above the nearest water: high tide, stream or pool. Below 0 it is under water */ above: number
  slope: number
  /** metres to the middle of a road, stops at 14 */ road: number
  /** 0..1, see siteAt */ site: number
  /** what lies on top; these add up to 1 */ grass: number; sand: number; shingle: number; mud: number; chalk: number; rock: number; snow: number; earth: number
}
export const soil = (): Soil => ({ h: 0, above: 0, slope: 0, road: 0, site: 0, grass: 0, sand: 0, shingle: 0, mud: 0, chalk: 0, rock: 0, snow: 0, earth: 0 })
/** Pass `out` in loops. The same rules as the ground's own paint, so that marram stands on sand and heather on peat. */
export function soilAt(x: number, z: number, out: Soil = soil()): Soil {
  const h = out.h = wideHeight(x, z), l = streamLevel(x, z), a = out.above = h - (l > 0 ? l : 0), sl = out.slope = wideSlope(x, z), rd = out.road = roadDist(x, z); out.site = siteAt(x, z)
  landHere(x, z, w); const south = z - shoreZ(x), c = chalkNear(x, z), n = noise(x * 0.31, z * 0.31) - 0.5; let left = 1
  const take = (v: number) => { const t = left * clamp(v, 0, 1); left -= t; return t }
  out.chalk = take(c * smooth(0.17, 0.31, sl)); out.rock = take(smooth(0.19, 0.33, sl + n * 0.1))
  out.snow = take(smooth(0.36, 0.6, w.whitecap + n * 0.3)); out.earth = take(1 - smooth(1.2, 2.2, rd + n * 0.8))
  const shore = smooth(-46, -14, south), marsh = (w.saltings + w.drowned) * smooth(0.5, 0.1, a + n * 0.3)
  out.shingle = take(shore * Math.max(c, smooth(0.3, 0.7, x < 98 ? 0 : noise(x * 0.05, z * 0.05))) * smooth(2.4, 1.6, h)); out.sand = take(Math.max(duneAt(x, z), shore * smooth(2.2, 1.2, h) * (1 - 0.6 * smooth(-168, -308, x)))); out.mud = take(Math.max(marsh, smooth(0.35, 0.05, a)))
  out.earth += take(w.amber * 0.6 * smooth(0.5, 0.36, fbm(x * 0.07 + 3, z * 0.07 + 50, 2))); if (w.elderwood > 0.6) out.earth += take(litterAt(x, z) * smooth(0.6, 0.92, w.elderwood) * smooth(0.26, 0.12, sl)); if (w.saltings > 0.5 && x > 60) out.chalk += take(downsAt(x, z, h, sl, dn).scar); out.grass = left; return out
}
