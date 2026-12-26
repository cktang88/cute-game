/**
 * THE MAP. Pure, deterministic, no three.js. Everything that needs to know where the ground,
 * water, paths, forest or points of interest are reads it from here.
 * Units are metres. +x east, +z south, y up. WORLD_SIZE is the valley's square, centred on 0,0. With ?wide the country goes on outside it:
 * heightAt, waterAt, slopeAt, normalAt and canGo answer there too (wide/ground.ts, wide/plan.ts); everything else here is about the valley alone.
 */
import { EROSION } from './erosion.ts'
import { clamp, curve, fbm, lerp, noise, smooth, type V2 } from './maths.ts'
import { landHere } from './wide/soil.ts'
import { landAt, type LandId, NO_WIDE, OPEN, SNOW_OPEN, WIDE_HALF } from './lands.ts'
import { loadWideGround, roadDist, wideHeight, wideReady, wideWater } from './wide/ground.ts'
import { coldDoor, crossAt, inDoorway, shoreZ } from './wide/plan.ts'
export { clamp, curve, fbm, lerp, noise, rng, smooth, type V2 } from './maths.ts'
export const WORLD_SIZE = 512
export const HALF = WORLD_SIZE / 2
/** Lake + lower river surface. */
export const WATER_LEVEL = 0
/** Surface of the river on the north-east plateau, which falls into the lake. */
export const UPPER_WATER = 30

export interface Poi {
  id: string; name: string; x: number; z: number
  /** discovery radius */ r: number
  /** ground is flattened to `flat` height within `flatR` when set */ flat?: number; flatR?: number
  blurb: string
}
export const POIS: Poi[] = [
  { id: 'home', name: 'Bramble House', x: -8, z: 62, r: 26, flat: 6, flatR: 26, blurb: 'Yours. The deed was in the teapot.' },
  { id: 'village', name: 'Mosswick', x: 92, z: 104, r: 34, flat: 5, flatR: 32, blurb: 'Eleven residents, one opinion about jam.' },
  { id: 'pier', name: 'Lantern Pier', x: 44, z: -22, r: 16, flat: 1.6, flatR: 10, blurb: 'Someone still lights them every evening.' },
  { id: 'falls', name: 'Veil Falls', x: 128, z: -112, r: 30, blurb: 'Loud enough to think in.' },
  { id: 'greattree', name: 'The Old Mother', x: -122, z: -84, r: 36, flat: 16, flatR: 22, blurb: 'She was here before the valley had a name.' },
  { id: 'grove', name: 'Hushwood', x: -136, z: 22, r: 34, blurb: 'The light comes down in columns.' },
  { id: 'grotto', name: 'Glimmer Grotto', x: -150, z: -146, r: 24, flat: 14, flatR: 15, blurb: 'The hill is hollow, and it glitters.' },
  { id: 'stones', name: 'The Listening Stones', x: -36, z: -182, r: 24, flat: 13, flatR: 17, blurb: 'They hum at dusk. Nobody asks why.' },
  { id: 'arches', name: 'Broken Aqueduct', x: 26, z: -128, r: 28, blurb: 'Built to carry water. Now it carries ivy.' },
  { id: 'lavender', name: 'Lavender Steps', x: 184, z: 26, r: 34, blurb: 'You will smell of it for days.' },
  { id: 'springs', name: 'Steaming Terraces', x: 160, z: 130, r: 28, flat: 11, flatR: 13, blurb: 'Clothing optional. You are a small animal.' },
  { id: 'mushrooms', name: 'Lamplight Hollow', x: -174, z: 122, r: 30, flat: 4, flatR: 18, blurb: 'Mushrooms the size of umbrellas, and brighter.' },
  { id: 'blossom', name: 'Blossom Walk', x: -62, z: 168, r: 32, blurb: 'It has been the last week of spring here for years.' },
  { id: 'overlook', name: 'Kite Overlook', x: 116, z: -170, r: 24, flat: 38, flatR: 14, blurb: 'The whole valley, all at once.' },
  { id: 'windmill', name: 'Tilly\'s Mill', x: 104, z: 174, r: 24, flat: 11, flatR: 13, blurb: 'It grinds slowly, and so does Tilly.' },
  { id: 'log', name: 'Fallen Giant', x: -66, z: -8, r: 20, blurb: 'The Old Mother\'s sister. Now a very long garden.' },
]
export const poi = (id: string) => POIS.find(p => p.id === id)!

/** Walkable paths, as smooth polylines through these points. */
export const PATHS: V2[][] = [
  [[-8, 74], [18, 84], [38, 96], [62, 102], [92, 104]],                              // home > bridge > village
  [[-8, 74], [-22, 52], [-8, 22], [18, 0], [44, -22]],                               // home > pier
  [[-22, 52], [-44, 24], [-66, -8], [-92, -40], [-122, -84]],                        // home > log > great tree
  [[-66, -8], [-100, 12], [-136, 22], [-160, 66], [-174, 122]],                      // log > grove > mushrooms
  [[-122, -84], [-134, -114], [-150, -146]],                           // great tree > grotto
  [[-122, -84], [-86, -136], [-36, -182], [-6, -152], [26, -128]],                   // great tree > stones > arches
  [[26, -128], [48, -146], [72, -164], [94, -178], [116, -170]],                    // arches > up the ramp > overlook
  [[92, 104], [132, 78], [160, 50], [184, 26]],                                      // village > lavender
  [[92, 104], [124, 114], [160, 130], [140, 162], [104, 174]],                       // village > springs > mill
  [[-8, 74], [-22, 116], [-62, 168], [-120, 158], [-174, 122]],                      // home > blossom > mushrooms
  [[184, 26], [176, -20], [164, -64], [146, -92]],                                   // lavender > foot of the falls
]
export const LAKE = { x: 96, z: -56, rx: 62, rz: 50 }
/** Lower river: lake outflow, south between home and village, off the map. */
export const RIVER: V2[] = [[70, -22], [60, 14], [40, 48], [44, 92], [28, 130], [36, 176], [20, 220], [26, 262]]
export const RIVER_W = 6.5
/** Upper river, on the plateau. Ends at the lip of the falls. */
export const UPPER_RIVER: V2[] = [[262, -120], [222, -140], [184, -128], [156, -134], [132, -122]]
export const UPPER_RIVER_W = 4.5
export const BRIDGE = { x: 43, z: 97, len: 20, yaw: 0.25 }

export const pathCurves = PATHS.map(p => curve(p))
export const riverCurve = curve(RIVER)
export const upperRiverCurve = curve(UPPER_RIVER)

export const GRID = WORLD_SIZE + 1
/** Distance field to a set of polylines, exact within `reach` metres and `reach` beyond. Splatted, so it is cheap. */
function field(lines: readonly V2[][], reach: number) {
  const g = new Float32Array(GRID * GRID).fill(reach * reach)
  for (const l of lines) for (let s = 0; s < l.length - 1; s++) {
    const [ax, az] = l[s], [bx, bz] = l[s + 1], dx = bx - ax, dz = bz - az, q = dx * dx + dz * dz || 1
    const i0 = Math.max(0, Math.floor(Math.min(ax, bx) - reach + HALF)), i1 = Math.min(GRID - 1, Math.ceil(Math.max(ax, bx) + reach + HALF))
    const j0 = Math.max(0, Math.floor(Math.min(az, bz) - reach + HALF)), j1 = Math.min(GRID - 1, Math.ceil(Math.max(az, bz) + reach + HALF))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = i - HALF, z = j - HALF, t = clamp(((x - ax) * dx + (z - az) * dz) / q, 0, 1)
      const d = (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2, k = j * GRID + i
      if (d < g[k]) g[k] = d
    }
  }
  for (let k = 0; k < g.length; k++) g[k] = Math.sqrt(g[k])
  return g
}
const P = field(pathCurves, 30), RV = field([riverCurve], 30), UP = field([upperRiverCurve], 24)
const riverDist = (x: number, z: number) => sample(RV, x, z)
const upperDist = (x: number, z: number) => sample(UP, x, z)
/** <0 inside the lake, >0 outside, roughly metres */
const lakeDist = (x: number, z: number) => {
  const a = Math.atan2(z - LAKE.z, x - LAKE.x), wob = 1 + 0.1 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 5)
  return (Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) / wob - 1) * 54
}
/** Pool at the foot of Veil Falls. Water at lake level. */
export const PLUNGE = { x: 127, z: -115, r: 7.5 }
const segDist = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - ax - dx * t, z - az - dz * t) }
/** 0 = valley floor, 1 = on the north-east plateau. Steep where it meets the lake, a ramp to the west. */
function plateau(x: number, z: number) {
  const w = (fbm(x * 0.03, z * 0.03, 3) - 0.5) * 16
  // signed distance to the cliff line running from (84,-128) to (262,-70)
  // buttresses and clefts along the face, except where the falls come over
  const d = -(z + 122 - (x - 128) * 0.35 + w * 0.6) + ((fbm(x * 0.09 + 3, z * 0.05, 3) - 0.5) * 11 + Math.abs(noise(x * 0.21, 4) - 0.5) * 5 - 1.2) * smooth(6, 15, Math.abs(x - 132))
  // the rock breaks in ledges
  const c0 = smooth(-3, 9, d), ct = c0 * 4 + (noise(x * 0.07 + 20, z * 0.07) - 0.5) * 0.9, ledge = clamp((Math.floor(ct) + smooth(0.3, 0.72, ct - Math.floor(ct))) / 4, 0, 1)
  const cliff = c0 <= 0 || c0 >= 1 ? c0 : lerp(c0, ledge, 0.75 * smooth(0, 0.12, c0) * smooth(1, 0.88, c0))
  const ramp = smooth(44, 130, x + w * 0.4)          // gentle climb from the west
  return cliff * ramp
}

function rawHeight(x: number, z: number, dPath: number) {
  const r = Math.hypot(x, z), ang = Math.atan2(z, x)
  let h = 3.2 + fbm(x * 0.011 + 5, z * 0.011 + 2, 4) * 13 - 3 + (fbm(x * 0.05, z * 0.05, 3) - 0.5) * 2.2
  h += smooth(60, 200, -x) * smooth(20, 190, -z) * 13                // north-west rises
  h += smooth(110, 210, x) * smooth(-20, 120, z) * 8                 // eastern steps
  const lav = smooth(46, 10, Math.hypot(x - 192, (z - 26) * 0.9))    // lavender terraces
  if (lav > 0) { const t = h / 2.2; h = lerp(h, (Math.floor(t) + smooth(0.55, 0.95, t - Math.floor(t))) * 2.2, lav) }
  const p = plateau(x, z)
  h = lerp(h, 32.5 + (fbm(x * 0.03, z * 0.03, 3) - 0.5) * 5, p)
  // paths ease the ground under them
  // rim mountains
  const rim = 208 + 14 * Math.sin(ang * 3 + 0.6) + 10 * Math.sin(ang * 7)
  const m = smooth(rim, rim + 62, r)
  if (m > 0) h += m * (38 + 54 * fbm(x * 0.018, z * 0.018, 5)) * (1 - 0.55 * smooth(24, 8, riverDist(x, z)))
  // flats
  for (const q of POIS) if (q.flat !== undefined) {
    const d = Math.hypot(x - q.x, z - q.z)
    if (d < q.flatR! * 2.1) h = lerp(q.flat, h, smooth(q.flatR! * 0.85, q.flatR! * 2.1, d))
  }
  // upper river
  const ud = upperDist(x, z)
  if (ud < 16) h = lerp(h, Math.min(h, lerp(UPPER_WATER - 1.5, 32.4, smooth(UPPER_RIVER_W * 0.5, UPPER_RIVER_W + 5, ud))), smooth(0.35, 0.8, p))
  // lake and river
  const ld = lakeDist(x, z)
  if (ld < 26) h = Math.min(lerp(-7, h, smooth(-32, 0, ld)), lerp(h, lerp(-7, 0.9, smooth(-30, 3, ld)) , 1 - smooth(0, 26, ld) * 1)) * (p > 0.5 ? 0 : 1) + (p > 0.5 ? h : 0)
  // plunge pool under Veil Falls, and the short run from it to the lake
  const pd = Math.min(Math.hypot((x - PLUNGE.x) * 0.8, z - PLUNGE.z) - PLUNGE.r, segDist(x, z, PLUNGE.x, PLUNGE.z, 119, -84) - 4.2)
  if (pd < 9 && z > -124.5) h = Math.min(h, lerp(-2.6, Math.max(h, 1.1), smooth(-4, 6.5, pd + (noise(x * 0.4, z * 0.4) - 0.5) * 2)))
  const rd = riverDist(x, z)
  if (rd < 26 && z > -36) {
    const bank = lerp(-2.4, 1.1, smooth(RIVER_W * 0.35, RIVER_W + 2.5, rd))
    h = Math.min(h, lerp(bank, Math.max(h, bank), smooth(RIVER_W, 26, rd)))
  }
  // small ground detail away from paths
  h += (noise(x * 0.35, z * 0.35) - 0.5) * 0.35 * smooth(2, 8, dPath)
  return h
}

// ---------------------------------------------------------------- baked grids (1 m)
const H = new Float32Array(GRID * GRID)
{
  for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
    const x = i - HALF, z = j - HALF, k = j * GRID + i
    H[k] = rawHeight(x, z, P[k])
  }
  // Grade the paths: smooth the profile along each one, limit its steepness, then blend the ground to it.
  const sum = new Float32Array(GRID * GRID), wt = new Float32Array(GRID * GRID)
  for (const raw of pathCurves) {
    const c = raw.flatMap((p, i) => i < raw.length - 1 ? [0, 0.5].map(t => [lerp(p[0], raw[i + 1][0], t), lerp(p[1], raw[i + 1][1], t)] as V2) : [p])
    const n = c.length, wet = c.map(q => sample(H, q[0], q[1]) < 0.9)
    let y = c.map(q => Math.max(1.2, sample(H, q[0], q[1])))
    const e0 = y[0], e1 = y[n - 1]
    for (let it = 0; it < 40; it++) y = y.map((v, i) => i === 0 ? e0 : i === n - 1 ? e1 : (y[i - 1] + 2 * v + y[i + 1]) / 4)
    for (let it = 0; it < 200; it++) for (let i = 1; i < n; i++) {
      const lim = 0.42 * Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]), d = y[i] - y[i - 1]
      if (Math.abs(d) > lim) { const f = (Math.abs(d) - lim) * Math.sign(d) / 2; if (i - 1 > 0) y[i - 1] += f; if (i < n - 1) y[i] -= f }
    }
    c.forEach((q, i) => {
      if (wet[i]) return
      const R = 9
      for (let gj = Math.ceil(q[1] - R + HALF); gj <= q[1] + R + HALF; gj++) for (let gi = Math.ceil(q[0] - R + HALF); gi <= q[0] + R + HALF; gi++) {
        if (gi < 0 || gj < 0 || gi >= GRID || gj >= GRID) continue
        const d2 = (gi - HALF - q[0]) ** 2 + (gj - HALF - q[1]) ** 2, w = 1 / (0.3 + d2 * d2), k = gj * GRID + gi
        if (d2 < R * R) { sum[k] += y[i] * w; wt[k] += w }
      }
    })
  }
  for (let k = 0; k < H.length; k++) if (wt[k] > 0) {
    const w = 1 - smooth(2.2, 8.5, P[k]); if (H[k] > 0.9) H[k] = lerp(H[k], sum[k] / wt[k], w)
  }
}
// Weathering: gullies, talus and ridgelines from an offline erosion run, already masked off paths, flats and shores.
if (EROSION && !(globalThis as any).__noErosion) {
  const b = atob(EROSION), n = 257, E = new Float32Array(n * n), at = (i: number, j: number) => E[clamp(j, 0, n - 1) * n + clamp(i, 0, n - 1)]
  for (let k = 0; k < n * n; k++) E[k] = (((b.charCodeAt(k * 2) | (b.charCodeAt(k * 2 + 1) << 8)) << 16) >> 16) / 100
  const mid = (a: number, c: number, d: number, e: number) => (-a + 9 * c + 9 * d - e) / 16
  for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
    const a = i >> 1, c = j >> 1, row = (y: number) => i & 1 ? mid(at(a - 1, y), at(a, y), at(a + 1, y), at(a + 2, y)) : at(a, y)
    H[j * GRID + i] += j & 1 ? mid(row(c - 1), row(c), row(c + 1), row(c + 2)) : row(c)
  }
}
/** Silver Thread's gorge, cut into the west rim after the weathering. `r` metres from the valley centre along DIR, `t` metres across it.
 *  The channel wanders with explore's fall. Basin at the foot, then three rock steps: shelves at r 213..219, 222..225 and from 227. */
export const GORGE = { dir: [Math.cos(196 / 57.2958), Math.sin(196 / 57.2958)] as V2, basin: 201.5, r: 6.5, floor: 13.2, water: 13.7,
  mid: (r: number) => { const q = (244.5 - r) / 55.5; return Math.sin(q * 5.2) * 2.4 + Math.sin(q * 13) * 0.7 },
  at: (r: number, t: number): V2 => { const [c, s] = GORGE.dir; return [c * r - s * t, s * r + c * t] } }
const uncut = H.slice()
{
  const [c, s] = GORGE.dir
  for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
    const x = i - HALF, z = j - HALF, r = x * c + z * s; if (r < 182 || r > 250) continue
    const across = z * c - x * s, t = across - GORGE.mid(r); if (Math.abs(t) > 34) continue
    const k = j * GRID + i, was = H[k], n = (fbm(x * 0.13, z * 0.13, 3) - 0.5) * 7, step = (a: number, b: number) => smooth(a, b, r + n * 0.35)
    // floor: outlet, basin, then up the steps; never above the hill it is cut from
    let f = GORGE.floor + 20.8 * step(209, 212.4) + smooth(212.4, 219, r) + 21 * step(219, 222) + smooth(222, 225, r) + 15 * step(225, 227.6)
    f = r > 226 ? Math.max(f, was - 4) : f; f -= 2 * smooth(GORGE.r, 1.5, Math.hypot(r - GORGE.basin, t)); f = Math.min(f, was - 2.5 * smooth(209, 214, r))
    const half = lerp(lerp(7.5, 8.2, smooth(186, 198, r)), 3.4, smooth(204, 216, r)) - 1.2 * smooth(222, 236, r), wall = lerp(4.5, 2.6, smooth(188, 200, r))
    // the walls break in ledges and stand a little proud of the slope
    const d = Math.abs(t) + n * 0.5 - half, w = clamp(d / wall, 0, 1), q = w * 3 + (noise(x * 0.17, z * 0.17) - 0.5) * 0.5, led = clamp((Math.floor(q) + smooth(0.35, 0.8, q - Math.floor(q))) / 3, 0, 1)
    const proud = 5.5 * smooth(188, 199, r) * (1 - smooth(222, 238, r)) * smooth(0, 3, d) * smooth(20, 5, d)
    const mouth = smooth(183, 189, r), top = 1 - smooth(240, 249, r)
    H[k] = lerp(was, lerp(f, was + proud, w <= 0 ? 0 : w >= 1 ? 1 : lerp(smooth(0, 1, w), led, 0.7)), mouth * top)
  }
}
export const heightGrid: Readonly<Float32Array> = H
function sample(g: Float32Array, x: number, z: number) {
  const fx = clamp(x + HALF, 0, WORLD_SIZE - 1e-3), fz = clamp(z + HALF, 0, WORLD_SIZE - 1e-3)
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * GRID + i
  return lerp(lerp(g[k], g[k + 1], u), lerp(g[k + GRID], g[k + GRID + 1], u), v)
}
/** Ground height (lake bed under water). */
let ground = H
const inside = (x: number, z: number) => x > -HALF && z > -HALF && x < HALF && z < HALF
export const heightAt = (x: number, z: number) => wideReady() && !inside(x, z) ? wideHeight(x, z) : sample(ground, x, z)
/** Runs `f` as if the gorge had never been cut, so seeded placement that tests the ground keeps its sequence and nothing elsewhere moves. */
export function beforeGorge<T>(f: () => T): T { const now = ground; ground = uncut; try { return f() } finally { ground = now } }
let old: typeof H | null = null
/** Runs `f` on the ground as it was before the passes were cut. Anything sown with shared dice must be sown in here, or one plant more or less at a pass moves everything sown after it. Then see to what stands where `cleared`. */
export function asItWas<T>(f: () => T): T { if (!old) return f(); const now = ground; ground = old; try { return f() } finally { ground = now } }
/** The ground here was cut for a pass, or a road runs over it: what was sown here has to go. */
export const cleared = (x: number, z: number, r = 0) => !!old && Math.max(Math.abs(x), Math.abs(z)) < HALF - 1 && (roadDist(x, z) < 3 + r || Math.abs(sample(H, x, z) - sample(old, x, z)) > 0.12)
/** Metres to the nearest path centre line (caps at 30). Paths are ~1.6 m half-width. */
export const pathDist = (x: number, z: number) => sample(P, x, z)
export function normalAt(x: number, z: number, e = 0.75): [number, number, number] {
  const nx = heightAt(x - e, z) - heightAt(x + e, z), nz = heightAt(x, z - e) - heightAt(x, z + e), l = Math.hypot(nx, 2 * e, nz)
  return [nx / l, 2 * e / l, nz / l]
}
/** 0 flat .. 1 vertical */
export const slopeAt = (x: number, z: number) => 1 - normalAt(x, z)[1]
/** Water surface height at a point, or -Infinity when dry. */
export function waterAt(x: number, z: number) {
  const h = heightAt(x, z)
  if (wideReady() && Math.hypot(x, z) > 250) return wideWater(x, z)
  if (h > 20 && upperDist(x, z) < UPPER_RIVER_W + 3 && h < UPPER_WATER) return UPPER_WATER
  return h < WATER_LEVEL ? WATER_LEVEL : -Infinity
}
/** Metres to river centre line (caps at 30 / 24). */
export const riverDistAt = riverDist
export const upperRiverDistAt = upperDist
export const lakeDistAt = lakeDist
/** 0..1 tree density. Zero on paths, water, cliffs, the home plot, the village, and open meadows. */
export function forestAt(x: number, z: number) {
  const h = heightAt(x, z); if (h < 0.8) return 0
  let f = smooth(0.46, 0.66, fbm(x * 0.016 + 40, z * 0.016 + 11, 3))
  const near = (id: string, r0: number, r1: number) => { const q = poi(id); return 1 - smooth(r0, r1, Math.hypot(x - q.x, z - q.z)) }
  f = Math.max(f, near('grove', 34, 62), near('mushrooms', 40, 60) * 0.8, near('greattree', 40, 64) * 0.6)
  f = Math.max(f, smooth(180, 215, Math.hypot(x, z)) * 0.85)
  for (const q of POIS) { if (q.id === 'grove') continue; const R = q.flatR ?? q.r * 0.55; f *= smooth(R * 0.8, R * 1.35, Math.hypot(x - q.x, z - q.z)) }
  f *= 1 - near('lavender', 34, 50)
  return clamp(f * smooth(2.4, 5.5, pathDist(x, z)) * (1 - smooth(0.22, 0.4, slopeAt(x, z))), 0, 1)
}
/** 0..1 how flowery an open patch is. */
export const meadowAt = (x: number, z: number) => clamp(smooth(0.42, 0.7, fbm(x * 0.03 + 90, z * 0.03 + 70, 3)) * (1 - forestAt(x, z)) * smooth(0.8, 2, heightAt(x, z)) * (1 - smooth(0.2, 0.35, slopeAt(x, z))) * smooth(1.6, 3, pathDist(x, z)), 0, 1)
/** Playable limit: the rim is too steep past here. */
export const inBounds = (x: number, z: number) => Math.hypot(x, z) < 236 && Math.abs(x) < 250 && Math.abs(z) < 250
/** Loads the ground outside the valley and opens the rim. Await it before anything is set up; without it all is as it always was. */
export async function loadWide() {
  if (wideReady()) return
  try { await loadWideGround() } catch (e) { if (typeof sessionStorage === 'undefined') throw e // the valley alone is better than no game: once more without the outer country
    console.warn('the country outside the valley is missing', e); sessionStorage.setItem(NO_WIDE, '1'); location.reload(); await new Promise(() => {})
  }
  // The valley's grid takes on what changed, the six passes and the far side of the rim, and keeps its own metre-fine detail everywhere else.
  const was = old = H.slice(), at = (i: number, j: number) => was[clamp(j, 0, GRID - 1) * GRID + clamp(i, 0, GRID - 1)]
  for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
    const x = i - HALF, z = j - HALF; if (x * x + z * z < 130 * 130) continue
    const a = i & ~1, c = j & ~1, u = (i & 1) / 2, v = (j & 1) / 2, two = lerp(lerp(at(a, c), at(a + 2, c), u), lerp(at(a, c + 2), at(a + 2, c + 2), u), v)
    const now = wideHeight(x, z), k = j * GRID + i, d = now - two, edge = smooth(240, 255, Math.max(Math.abs(x), Math.abs(z))) // at the seam both grids are the same surface
    if (Math.abs(d) > 0.02 || edge > 0) H[k] = now + (was[k] - two) * (1 - edge) * smooth(9, 3, Math.abs(d))
  }
  blunt()
}
/** The weathering left needles and blades a metre or two thin on the steep of the rim, where nobody walks. What is thinner than seven metres and stands out more than two goes; the mountains (rock/massif.ts) stand there instead. */
function blunt() {
  const N = 3, row = new Float32Array(H.length), low = new Float32Array(H.length), sweep = (A: Float32Array, B: Float32Array, dx: number, dz: number, f: (a: number, b: number) => number) => { for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) { let v = A[j * GRID + i]; for (let q = -N; q <= N; q++) v = f(v, A[clamp(j + q * dz, 0, GRID - 1) * GRID + clamp(i + q * dx, 0, GRID - 1)]); B[j * GRID + i] = v } }
  sweep(H, row, 1, 0, Math.min); sweep(row, low, 0, 1, Math.min); sweep(low, row, 1, 0, Math.max); sweep(row, low, 0, 1, Math.max)
  for (let j = 4; j < GRID - 4; j++) for (let i = 4; i < GRID - 4; i++) { const x = i - HALF, z = j - HALF, r = Math.hypot(x, z), k = j * GRID + i; if (r < 206) continue
    const a = x * GORGE.dir[0] + z * GORGE.dir[1], t = -x * GORGE.dir[1] + z * GORGE.dir[0]; if (a > 170 && a < 232 && Math.abs(t) < 34 || roadDist(x, z) < 12) continue
    const over = H[k] - low[k]; if (over > 2) H[k] = lerp(H[k], low[k] + 1, smooth(2, 4, over) * smooth(206, 212, r)) }
}
const lw = landAt(0, 0), KEYS = Object.keys(lw) as LandId[]
/** Whether the land behind the mountains in this direction may be walked. */
function openBehind(u: number, v: number) {
  if (OPEN.size === 7) return true; const x = u * 345, z = v * 345; landHere(x, z, lw); let shut = 0; for (const k of KEYS) if (!OPEN.has(k)) shut += lw[k]
  return shut <= 0.5 || SNOW_OPEN && crossAt(x, z) > 0
}
/** Where one may walk, swim and fly. In the valley the same as inBounds; seeded placement keeps to inBounds, so that nothing moves. */
export function canGo(x: number, z: number) {
  if (!wideReady() || x * x + z * z < 226 * 226) return inBounds(x, z)
  if (coldDoor.shut && inDoorway(x, z)) return false
  if (Math.abs(x) > WIDE_HALF - 14 || Math.abs(z) > WIDE_HALF - 14 || z > shoreZ(x) + 120) return false
  if (OPEN.size < 7) { landHere(x, z, lw); let shut = 0; for (const k of KEYS) if (!OPEN.has(k)) shut += lw[k]; if (shut > 0.5 && !(x > 84 && x < 470 && z > shoreZ(x) - 40) && !(SNOW_OPEN && crossAt(x, z) > 0)) return false } // the whole beach under the cliffs and dunes is the Saltings'
  // the rim: where the land behind it is open nothing holds but the rock that is there (rock/massif.ts). Where it is not, one still gets through by the passes only
  const r = Math.hypot(x, z); return r > 330 || openBehind(x / r, z / r) || roadDist(x, z) < 9 || landAt(x, z).valley < 0.4 || waterAt(x, z) > -Infinity || slopeAt(x, z) < 0.3
}
