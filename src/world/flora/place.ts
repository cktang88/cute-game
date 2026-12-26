import { POIS, clamp, heightAt, noise, pathCurves, pathDist, poi, rng, smooth, type V2 } from '../layout.ts'
import { fields, waterDist, zone } from './fields.ts'
import type { Kind } from './trees.ts'
export interface Tree { x: number; y: number; z: number; kind: Kind; variant: number; /** size multiplier */ s: number; yaw: number; age: number; height: number; rim?: boolean; /** something solid was built where it stood: neither drawn nor listed, but the plants around keep their places */ gone?: boolean }
export interface Stand { trees: Tree[]; saplings: { x: number; z: number; s: number; kind: Kind }[]; logs: { x: number; z: number; yaw: number; s: number }[]; stumps: { x: number; z: number; s: number }[] }
interface Bio { crown: number; tol: number; /** light needed as a seedling */ life: number; spread: number; h: number }
const BIO: Record<Kind, Bio> = {
  oak: { crown: 4.9, tol: 0.42, life: 14, spread: 14, h: 11.5 }, birch: { crown: 2.3, tol: 0.62, life: 8, spread: 18, h: 11 }, pine: { crown: 2.8, tol: 0.5, life: 13, spread: 14, h: 16 }, beech: { crown: 4.1, tol: 0.2, life: 14, spread: 9, h: 14 },
  willow: { crown: 4.3, tol: 0.5, life: 10, spread: 12, h: 8.6 }, cherry: { crown: 3.7, tol: 0.5, life: 10, spread: 8, h: 6.6 }, maple: { crown: 3.6, tol: 0.38, life: 11, spread: 12, h: 9.4 }, elder: { crown: 7.2, tol: 0.3, life: 40, spread: 8, h: 19 },
}
/** Views worth keeping: nothing tall may stand in these corridors (from, to, half width at the far end). */
const VIEWS: [V2, V2, number][] = [
  [[-8, 76], [96, -56], 11], [[-8, 76], [-60, 30], 8], [[18, 0], [128, -112], 12], [[44, -22], [128, -112], 16], [[-66, -8], [-122, -84], 9], [[-44, 24], [-122, -84], 7], [[38, 96], [92, 104], 9], [[62, 102], [104, 174], 9],
  [[-86, -136], [-36, -182], 8], [[-6, -152], [26, -128], 8], [[116, -170], [40, -40], 30], [[160, 50], [184, 26], 9], [[176, -20], [128, -112], 10], [[-22, 116], [-62, 168], 7], [[92, 104], [160, 130], 8], [[184, 26], [96, -40], 14], [[-120, 158], [-174, 122], 6], [[-122, -84], [-60, -20], 9], [[-122, -26], [-122, -84], 15], [[-136, 10], [-122, -84], 10],
]
/** Sightlines from the paths to the skyline landmarks (explore/places/beacons.ts). Cut after the forest has grown, so no other tree moves. From, to, half width at the far end. */
const SIGHT: [V2, V2, number][] = [[[-86, -136], [-54, -93], 5], [[-92, -40], [-54, -93], 6], [[-100, 12], [-121, 44], 5], [[-155, 58], [-121, 44], 5], [[-6, -152], [6, -174], 7], [[72, -164], [6, -174], 7], [[-122, -84], [-198, -56], 8], [[-136, 22], [-205, -52], 8], [[-120, 158], [-168, 122], 6], [[-22, 116], [-121, 44], 7], [[-84, 169], [-20, 195], 6], [[-22, 116], [-20, 195], 6],
  /* the lake from Kite Overlook */ [[116, -170], [94, -62], 30], [[116, -153], [114, -171], 9], [[108, -163], [125, -158], 9], /* the hot pools are too hot for roots */ [[162, 130.300], [181, 133.200], 7.5], [[181, 133.200], [163, 130.500], 6.5], /* the sunflower keeps its own clearing, and shows from the path */ [[-40, 146], [-20, 195], 10], [[-20, 195], [-45, 150], 9], [[-20, 197], [-22, 178], 9], [[-28, 188], [-13, 190], 9], /* the mill's front yard: room to look up at the sails and to push the pole round */ [[99, 179], [107, 186], 7], [[99, 178], [112, 181], 4.5], /* one oak that kept the afternoon sun off the waterwheel */ [[24.5, 98], [25.5, 98], 1], /* flying in to the top of the aqueduct, and standing on it */ [[14, -140], [36, -156], 7]]
/** Where explore sets solid things after the trees: the ring of stones round the grotto, and three single places. Middle, from and to so many metres. */
const BUILT: [number, number, number, number][] = [[-151, -146, 8, 17.5], [170.9, 138.8, 0, 1.5], [180.8, 123.5, 0, 1.5], [24.4, -207.9, 0, 1.5]]
/** Near either end of a sightline, where a bush would fill the view. */
export function shutsView(x: number, z: number) { return SIGHT.some(([a, b, w]) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), u = ((x - a[0]) * dx + (z - a[1]) * dz) / L; return u > -1.5 && u < L + 1.5 && (u < 30 || u > L - 14) && Math.abs((x - a[0]) * dz - (z - a[1]) * dx) / L < 1.5 + w * u / L }) }
function onSight(x: number, z: number, pad: number) {
  for (const [a, b, w] of SIGHT) { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < 1.5 + w * t + pad) return true }
  return false
}
function inView(x: number, z: number, pad: number) {
  for (const [a, b, w] of VIEWS) { const dx = b[0] - a[0], dz = b[1] - a[1], q = dx * dx + dz * dz, t = ((x - a[0]) * dx + (z - a[1]) * dz) / q; if (t < 0.02 || t > 1) continue; if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < 2.5 + w * t + pad) return true }
  return false
}
/** The skyline of the wood: groups of tall trees, ordinary cover, and openings where only young ones stand. Size alone, so no tree changes place. */
function relief(x: number, z: number, vary: number) { const c = noise(x * 0.036 + 11, z * 0.036 + 5), d = noise(x * 0.09 + 31, z * 0.09), up = smooth(0.52, 0.72, c * 0.7 + d * 0.3), gap = smooth(0.44, 0.34, c * 0.65 + d * 0.35); return (0.66 + 0.46 * vary + 0.34 * up) * (1 - (0.2 + 0.45 * vary) * gap) }
/** How well each kind likes a spot: soil moisture, altitude, slope, and which corner of the valley it is. */
function suit(k: Kind, x: number, z: number, m: number, h: number, sl: number): number {
  const north = smooth(-60, -150, z), east = smooth(50, 130, x) * smooth(-10, 50, z), hush = zone('grove', x, z, 30, 62), drift = noise(x * 0.022 + k.length * 9.7, z * 0.022 + k.charCodeAt(0)) * 1.1
  switch (k) {
    case 'oak': return (0.5 + drift) * (1 - north * 0.7) * (1 - hush * 0.6) * (1 - 0.6 * smooth(0.75, 1, m))
    case 'birch': return (0.22 + drift) * (0.65 + 0.5 * smooth(8, 20, h)) * (1 - hush * 0.9) * (1 - 0.5 * east)
    case 'pine': return (0.05 + drift * 0.45) * (0.25 + 1.6 * north + 1.3 * smooth(12, 26, h) + sl) * (1 - hush) * (1 - 0.6 * m)
    case 'beech': return (0.3 + drift) * (0.7 + hush * 1.2 + 0.7 * zone('mushrooms', x, z, 34, 60)) * (1 - north * 0.5)
    case 'maple': return (0.02 + drift * 0.6) * (0.25 + 2.1 * east + 0.8 * zone('greattree', x, z, 40, 70))
    case 'willow': return m > 0.72 ? (m - 0.55) * 1.6 : 0
    case 'elder': return hush * 1.4 + zone('mushrooms', x, z, 26, 52) * 0.35
    case 'cherry': return zone('blossom', x, z, 30, 56) * 1.9
  }
}
const ALL: Kind[] = ['oak', 'birch', 'pine', 'beech', 'maple', 'willow', 'elder', 'cherry']
interface Ind { x: number; z: number; k: Kind; age: number; max: number; crown: number; dead: boolean; fixed: boolean; s: number }
let stand: Stand | null = null
/** A forest with a history: pioneers arrive, shade each other out, seed near themselves, grow old, fall, and nurse saplings on their logs. */
export function theStand(): Stand {
  if (stand) return stand
  const F = fields(), r = rng(4242), C = 8, W = 72, grid: Ind[][] = Array.from({ length: W * W }, () => []), all: Ind[] = [], logs: Stand['logs'] = [], stumps: Stand['stumps'] = [], nurse: V2[] = []
  const cell = (x: number, z: number) => clamp(Math.floor(z / C + W / 2), 0, W - 1) * W + clamp(Math.floor(x / C + W / 2), 0, W - 1)
  const around = (x: number, z: number, R: number, f: (t: Ind, d: number) => void) => { const n = Math.ceil(R / C), ci = Math.floor(x / C + W / 2), cj = Math.floor(z / C + W / 2); for (let j = Math.max(0, cj - n); j <= Math.min(W - 1, cj + n); j++) for (let i = Math.max(0, ci - n); i <= Math.min(W - 1, ci + n); i++) for (const t of grid[j * W + i]) if (!t.dead) { const d = Math.hypot(t.x - x, t.z - z); if (d < R) f(t, d) } }
  const ok = (x: number, z: number, k: Kind) => {
    if (Math.hypot(x, z) > 246 || pathDist(x, z) < (k === 'elder' ? 5 : 3.4)) return false
    if (Math.hypot(x + 8, z - 62) < 27) return false
    for (const q of POIS) if (q.id !== 'grove' && q.id !== 'blossom' && Math.hypot(x - q.x, z - q.z) < (q.flatR ?? 11) + BIO[k].crown * 0.7) return false
    return !inView(x, z, BIO[k].crown * 0.75) }
  const crown = (t: Ind) => BIO[t.k].crown * t.s * Math.min(1, 0.2 + t.age / 7)
  const add = (x: number, z: number, k: Kind, age: number, fixed = false, s = 0.82 + r() * 0.36) => { const t: Ind = { x, z, k, age, max: BIO[k].life * (0.7 + 0.8 * r()), crown: 0, dead: false, fixed, s }; t.crown = crown(t); all.push(t); grid[cell(x, z)].push(t); return t }
  const free = (x: number, z: number, d: number) => { let y = true; around(x, z, 12, (t, q) => { if (q < d + t.crown * 0.62) y = false }); return y }
  const best = (x: number, z: number) => { const m = F.moist(x, z), h = heightAt(x, z), sl = F.slope(x, z); let b: Kind = 'oak', bs = -1; for (const k of ALL) { const v = suit(k, x, z, m, h, sl) * (0.55 + 0.9 * r()); if (v > bs) { bs = v; b = k } } return b }
  // ---- composed trees first: the forest has to grow around them
  const put = (x: number, z: number, k: Kind, s: number) => { if (heightAt(x, z) > 0.45 && pathDist(x, z) > 3.2 && !inView(x, z, BIO[k].crown * 0.4) && free(x, z, BIO[k].crown * s * 0.5)) add(x, z, k, 12, true, s) }
  { // Blossom Walk: an avenue that loosens into an orchard
    for (const c of [pathCurves[9]]) for (let i = 0; i < c.length - 1; i++) { const [x, z] = c[i], d = Math.hypot(x + 62, z - 168); if (d > 62 || i % 2) continue; const dx = c[i + 1][0] - x, dz = c[i + 1][1] - z, l = Math.hypot(dx, dz) || 1
      for (const m of [1, -1]) { if (r() < d / 90) continue; const o = 4.6 + r() * 2.2 + (d > 38 ? r() * 5 : 0); put(x - dz / l * o * m + (r() - 0.5) * 1.6, z + dx / l * o * m + (r() - 0.5) * 1.6, 'cherry', 0.92 + r() * 0.34) } }
    for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = 13 + r() * 28; put(-62 + Math.cos(a) * d, 168 + Math.sin(a) * d * 0.8, 'cherry', 0.8 + r() * 0.4) } }
  { const g = poi('grove'); for (let i = 0; i < 90; i++) { const a = r() * 6.28, d = 9 + Math.sqrt(r()) * 33; put(g.x + Math.cos(a) * d, g.z + Math.sin(a) * d, 'elder', 0.78 + r() * 0.42) } }
  for (let i = 0; i < 2200; i++) { const x = (r() - 0.5) * 400, z = (r() - 0.5) * 460, d = waterDist(x, z); if (d < 1.2 || d > 6 || heightAt(x, z) > 5 || noise(x * 0.045, z * 0.045 + 60) < 0.46) continue; if (Math.hypot(x - 44, z + 22) < 15 || Math.hypot(x - 43, z - 97) < 15) continue; put(x, z, 'willow', 0.8 + r() * 0.4) }
  for (const [x, z, k, s] of [[-34, 88, 'oak', 1.25], [16, 48, 'oak', 1.15], [-52, 104, 'oak', 1.35], [-86, 96, 'oak', 1.2], [66, 88, 'maple', 1.15], [120, 92, 'maple', 1.2], [78, 132, 'maple', 1.1], [128, 128, 'maple', 1.05], [150, 66, 'oak', 1.2], [148, 20, 'maple', 1.25], [160, 2, 'oak', 1.15], [150, 104, 'maple', 1.15], [-24, 6, 'birch', 1.2], [-20, 9, 'birch', 1], [-23, 11, 'birch', 0.9], [30, 16, 'birch', 1.1], [33, 13, 'birch', 0.95], [-96, -20, 'oak', 1.2], [-72, -160, 'pine', 1.1], [-62, -168, 'pine', 0.9], [8, -168, 'pine', 1.15], [46, -118, 'birch', 1.1], [49, -121, 'birch', 0.95], [84, -152, 'pine', 1.1], [90, 152, 'oak', 1.1], [-108, 128, 'beech', 1.2]] as [number, number, Kind, number][]) put(x, z, k, s)
  // ---- pioneers, then ten seasons of competition
  for (let i = 0; i < 2600; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 246, x = Math.cos(a) * d, z = Math.sin(a) * d, f = F.forest(x, z); if (r() > f * 0.75 + (f > 0 && noise(x * 0.05 + 3, z * 0.05) > 0.72 ? 0.05 : 0)) continue; const k = best(x, z); if (ok(x, z, k) && free(x, z, 1.5)) add(x, z, k, 1 + Math.floor(r() * 9)) }
  for (let gen = 0; gen < 9; gen++) {
    const n = all.length
    for (let i = 0; i < n; i++) { const t = all[i]; if (t.dead) continue; t.age++; t.crown = crown(t); if (t.fixed) continue
      let shade = 0; around(t.x, t.z, 13, (o, d) => { if (o === t) return; const reach = o.crown + t.crown * 0.6; if (d < reach && (o.crown > t.crown || o.fixed)) shade += (1 - d / reach) * (o.fixed ? 1.4 : 1) })
      if (shade > 1.25 - BIO[t.k].tol) { if (t.age > 5) (r() < 0.4 ? stumps.push({ x: t.x, z: t.z, s: BIO[t.k].h / 12 }) : 0); t.dead = true; continue }
      if (t.age > t.max) { t.dead = true; const s = BIO[t.k].h / 13; if (logs.length < 170 && r() < 0.55) { logs.push({ x: t.x, z: t.z, yaw: r() * 6.28, s }); nurse.push([t.x, t.z]) } else stumps.push({ x: t.x, z: t.z, s }); continue }
      if (t.age > 4 && all.length < 9000) for (let q = 0; q < 2; q++) { const a = r() * 6.283, d = t.crown * 0.7 + r() * r() * BIO[t.k].spread, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d
        const f = F.forest(x, z); if (r() > f || !ok(x, z, t.k) || r() > suit(t.k, x, z, F.moist(x, z), heightAt(x, z), F.slope(x, z)) * 1.3) continue; if (free(x, z, 0.8)) add(x, z, t.k, 0) } }
    for (const [x, z] of nurse) if (r() < 0.35) { const a = r() * 6.28, X = x + Math.cos(a) * 2.2, Z = z + Math.sin(a) * 2.2, k = best(X, Z); if (F.forest(X, Z) > 0.2 && ok(X, Z, k) && free(X, Z, 0.4)) add(X, Z, k, 0) }
    for (const c of grid) for (let i = c.length - 1; i >= 0; i--) if (c[i].dead) c.splice(i, 1)
  }
  const trees: Tree[] = [], saplings: Stand['saplings'] = []
  for (const t of all) { if (t.dead) continue; if (t.age < 4) { saplings.push({ x: t.x, z: t.z, s: 0.5 + t.age * 0.32 + r() * 0.3, kind: t.k }); continue }
    const vary = Math.abs(Math.sin(t.x * 12.9 + t.z * 78.2) * 43758.5) % 1, s = t.s * Math.min(1.06, 0.42 + t.age * 0.066) * (t.fixed ? 1 : t.k === 'elder' ? 0.7 + 0.55 * vary : relief(t.x, t.z, vary)); trees.push({ x: t.x, z: t.z, y: heightAt(t.x, t.z) - 0.05, kind: t.k, variant: Math.floor(r() * 3), s, yaw: r() * 6.283, age: t.age, height: BIO[t.k].h * s }) }
  // ---- pines climb the valley walls until it gets too steep
  for (let i = 0; i < 9000; i++) { const a = r() * 6.283, d = 206 + r() * 49, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) > 252 || Math.abs(z) > 252) continue
    const h = heightAt(x, z), sl = F.slope(x, z); if (h < 6 || h > 74 || sl > 0.5 || waterDist(x, z) < 4 || pathDist(x, z) < 6) continue; if (r() > (1 - smooth(34, 74, h)) * (1 - smooth(0.26, 0.5, sl)) * (0.25 + 1.1 * noise(x * 0.04, z * 0.04 + 9))) continue
    if (!free(x, z, 1.1) || inView(x, z, 0)) continue
    const t = add(x, z, h < 16 && r() < 0.3 ? 'birch' : 'pine', 9), s = 0.42 + r() * r() * 0.95; t.crown = 1.9; trees.push({ x, z, y: h - 0.25, kind: t.k, variant: Math.floor(r() * 3), s, yaw: r() * 6.283, age: 9, height: BIO[t.k].h * s, rim: true }) }
  const far = <T extends { x: number; z: number }>(l: T[], d: number) => l.filter(q => pathDist(q.x, q.z) > d && !trees.some(t => Math.abs(t.x - q.x) < 1.6 && Math.abs(t.z - q.z) < 1.6))
  return stand = { trees: trees.filter(t => !BUILT.some(([x, z, a, b]) => { const d = Math.hypot(t.x - x, t.z - z); return d >= a && d < b }) && !onSight(t.x, t.z, BIO[t.kind].crown * t.s * 0.6)), saplings, logs: far(logs, 5).filter((_, i) => i % 2 === 0), stumps: far(stumps, 3.4).filter((_, i) => i % 5 === 0) }
}
