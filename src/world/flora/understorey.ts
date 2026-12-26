import { underMassif } from '../rock/massif.ts'
import { HEWN_AT } from '../rock/hewn.ts'
import { ledges } from '../cliffs.ts'
import { took } from '../rock/cliff.ts'
import { topOf } from '../rock/stack.ts'
import { HALF, POIS, asItWas, clamp, cleared, fbm, heightAt, lakeDistAt, noise, pathDist, rng, smooth } from '../layout.ts'
import { fields, waterDist, zone } from './fields.ts'
import { shutsView } from './place.ts'
import { grown, inUpperChannel } from '../gorge.ts'
import type { PlantId } from './plants.ts'
import { Bag, BURIED, onSlope } from './scatter.ts'
/** A boulder cannot lie on a wall. */
const steep = (x: number, z: number) => Math.hypot(heightAt(x + .8, z) - heightAt(x - .8, z), heightAt(x, z + .8) - heightAt(x, z - .8)) > 1.9
type RGB = readonly [number, number, number]
/** Ribbon of one species: a winding contour of noise, so drifts have direction and edges instead of confetti. */
const ribbon = (x: number, z: number, seed: number, f: number, w: number) => 1 - smooth(w * 0.4, w, Math.abs(fbm(x * f + seed * 13.7, z * f + seed * 5.1, 2) - 0.5))
/** Sown on the ground as it was before the passes were cut, so nothing in the valley moves; what stood on cut ground is buried, and still keeps its place from whatever is sown later. */
/** The turn that shows a stone's front to the nearest way, or to the lake where none is near. */
export function facing(x: number, z: number) { let best = 28, a = Math.atan2(-z, -x); for (let r = 3; r < 34; r += 3) for (let i = 0; i < 24; i++) { const b = i * .2618, d = pathDist(x + Math.cos(b) * r, z + Math.sin(b) * r) + r * .5; if (d < best) { best = d; a = b } } return Math.PI / 2 - a }
export function plantBags(density: number): Map<PlantId, Bag> {
  const bags = asItWas(() => sowAll(density))
  for (const [k, { a }] of bags) {
    const stone = /^(rock|stone)/.test(k), solid = stone || k.startsWith('log')
    const dry = /^(sapling|bush|bramble|broad|fern|clover|bluebell|lilium|toadstool|browncap|glowcap|seed)/.test(k)
    for (let i = 0; i < a.length; i += 8) {
      const x = a[i], z = a[i + 2]
      if (cleared(x, z, solid ? a[i + 3] : 0) || stone && steep(x, z) || underMassif(x, z)) a[i + 1] = BURIED
      // Preserve the slots and the ground bounds. Scatter skips zero scales.
      else if (dry && inUpperChannel(x, z, a[i + 1])) a[i + 3] = 0
    }
  }
  return bags
}
function sowAll(density: number): Map<PlantId, Bag> {
  const F = fields(), r = rng(777), bags = new Map<PlantId, Bag>(), st = grown(), bag = (k: PlantId) => { let b = bags.get(k); if (!b) bags.set(k, b = new Bag()); return b }
  const jit = (v: number, w = 0): RGB => { const a = 1 + (r() - 0.5) * v; return [a * (1 + w), a, a * (1 - w)] }
  const grad = (x: number, z: number, e: number) => onSlope((heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e), (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e)), FLAT = /^(pebbles|leaves|petals|clover|moss|dock|twigs|cones|needles|husks|rock|stone|log|stump)/
  /** Half the daisies and poppies come from a second plant: other heights, buds, seed pods, flowers going over. */
  const twin = (k: PlantId, x: number, z: number): PlantId => (k === 'daisy' || k === 'poppy') && Math.abs(Math.sin(x * 12.9 + z * 78.2) * 437.5) % 1 < 0.5 ? (k + '1') as PlantId : k
  const DROPPED = new Bag()
  const SHADY = /^(fern|bush|bramble|clover|dock|broad|strap|moss|sapling)/  // leaves under trees grow deeper and cooler
  /** One flower leads each stretch of open meadow; the others only pass through. Borders beside paths stay mixed. 1 where k leads, towards 0 where it does not. */
  const leads = (k: PlantId, x: number, z: number) => { const i = ['daisy', 'poppy', 'buttercup', 'cornflower'].indexOf(k); return i < 0 || pathDist(x, z) < 13 ? 1 : clamp(1.5 - Math.abs(clamp(noise(x * 0.027 + 40, z * 0.027 + 15) * 2 - 0.5, 0, 1) * 3 - i) * 1.1, 0.26, 1) }, dice = (x: number, z: number) => Math.abs(Math.sin(x * 53.1 + z * 27.7) * 9173.3) % 1
  const put = (k: PlantId, x: number, z: number, s: number, t: RGB = jit(0.24), dy = 0, lean = 0.12) => { if (SHADY.test(k)) { const f = F.forest(x, z); t = [t[0] * (1 - 0.3 * f), t[1] * (1 - 0.2 * f), t[2] * (1 - 0.05 * f)] } return (leads(k, x, z) < dice(x, z) ? DROPPED : bag(twin(k, x, z))).add(x, heightAt(x, z) + dy, z, s, r() * 6.283, t, FLAT.test(k) ? grad(x, z, 0.8) : r() * lean, r()) }
  const openHome = (x: number, z: number) => Math.hypot(x + 8, z - 62) < 25
  const flats = POIS.filter(p => p.flatR !== undefined && p.id !== 'home')
  const solid = (x: number, z: number) => flats.some(p => Math.hypot(x - p.x, z - p.z) < p.flatR! * 0.92)
  // ---- walk the valley in 2 m steps
  for (let cz = -240; cz < 240; cz += 2) for (let cx = -240; cx < 240; cx += 2) {
    if (cx * cx + cz * cz > 240 * 240) continue
    const f = F.forest(cx, cz), m = F.meadow(cx, cz), w = F.moist(cx, cz), sl = F.slope(cx, cz), h0 = heightAt(cx, cz); if (h0 < -3 || sl > 0.5) continue
    const wd = waterDist(cx, cz), pd = pathDist(cx, cz), home = openHome(cx, cz), poi = solid(cx, cz), hush = zone('grove', cx, cz, 30, 60), lav = zone('lavender', cx, cz, 27, 36), blos = zone('blossom', cx, cz, 26, 48), hollow = zone('mushrooms', cx, cz, 26, 50), east = smooth(60, 130, cx), north = smooth(-70, -150, cz)
    const at = (n: number, fn: (x: number, z: number) => void, clear = 1.9) => { n *= density; for (let k = Math.floor(n) + (r() < n % 1 ? 1 : 0); k > 0; k--) { const x = cx + r() * 2, z = cz + r() * 2; if (pathDist(x, z) > clear && heightAt(x, z) > 0.55) fn(x, z) } }
    const patch = noise(cx * 0.09 + 5, cz * 0.09 + 40), patch2 = noise(cx * 0.07 + 80, cz * 0.07 + 2)
    if (!home && !poi) {
      const fernD = f * (0.24 + 0.75 * smooth(0.42, 0.75, patch) * (0.5 + w)) + hush * 0.34 * smooth(0.25, 0.6, patch) + hollow * 0.3 * patch + (wd < 9 && wd > 0.5 ? 0.12 : 0)
      at(fernD, (x, z) => { const t = 1 + (r() - 0.5) * 0.25; put((['fern0', 'fern1', 'fern2', 'fern3'] as const)[Math.floor(r() * 3.99)], x, z, (0.42 + r() * r() * 1.05) * (1 + hush * 0.35), hollow > 0.4 ? [0.8 * t, 1.02 * t, 1.25 * t] : hush > 0.3 ? [0.92 * t, 1.05 * t, 0.95 * t] : [t, t, t * 0.95]) })
      const edge = f * (1 - f) * 4
      at((edge * 0.2 + f * 0.022) * smooth(0.3, 0.62, patch2), (x, z) => put(r() < 0.55 ? 'bush0' : 'bush1', x, z, 0.8 + r() * 0.75, east > 0.5 && r() < 0.4 ? [1.5, 0.95, 0.6] : jit(0.25, 0.04), -0.05), 3)
      at(edge * 0.09 * smooth(0.5, 0.75, patch), (x, z) => put('bramble', x, z, 0.8 + r() * 0.5, jit(0.2), -0.06), 3.2)
      at(f * 0.75 * (1 - hollow * 0.6), (x, z) => put('leaves', x, z, 0.8 + r() * 0.5, east > 0.5 ? [1.35, 0.9, 0.7] : jit(0.3), 0, 0), 1.2)
      at(f * 0.028 * smooth(0.45, 0.7, w + patch * 0.3) + hollow * 0.05 + hush * 0.02, (x, z) => put(r() < 0.35 ? 'toadstool' : 'browncap', x, z, 0.8 + r() * 0.9, jit(0.2), 0, 0.1))
      at((hush * 0.16 + hollow * 0.12) * smooth(0.4, 0.6, patch2 * 0.5 + w * 0.5), (x, z) => put('glowcap', x, z, 0.8 + r() * 1.1, jit(0.2), 0, 0.1))
      at(f * (0.28 + 0.4 * smooth(0.4, 0.6, patch2)), (x, z) => { const v = r(); put(v < 0.45 ? 'clover' : v < 0.75 ? 'dock0' : v < 0.9 ? 'pebbles' : 'strap', x, z, 0.55 + r() * 0.6, jit(0.25)) }, 1.6)
      at(f * 0.05 * smooth(0.45, 0.7, w) + hush * 0.13 * smooth(0.5, 0.72, noise(cx * 0.2 + 3, cz * 0.2)) + (wd > 0.6 && wd < 7 ? 0.09 : 0), (x, z) => put(r() < 0.6 ? 'broad0' : 'broad1', x, z, 0.8 + r() * 0.8, jit(0.18)), 1.9)
      at(f * (0.12 + 0.5 * smooth(0.42, 0.66, w)) + hush * 0.3, (x, z) => put(r() < 0.5 ? 'moss0' : 'moss1', x, z, 0.65 + r() * r() * 1.1, jit(0.22), 0, 0), 1.35)
      // woodland flowers
      const bb = f * smooth(0.5, 0.62, fbm(cx * 0.035 + 9, cz * 0.035 + 21, 2)) * (1 - hollow) * (1 - north * 0.6) + hush * smooth(0.44, 0.56, patch2) * 0.9
      at(bb * bb * 3.2 * (0.35 + noise(cx * 0.31, cz * 0.31)), (x, z) => { const v = r(); put('bluebell', x, z, 0.62 + r() * 0.75, [0.92 + v * 0.2, 0.95, 1.1]) })
      at((edge * 0.12 + hush * 0.05) * smooth(0.55, 0.72, patch), (x, z) => put('foxglove', x, z, 0.8 + r() * 0.4, r() < 0.25 ? [1.18, 1.35, 1.12] : jit(0.12)))
      // waterside
      if (wd > -1.5 && wd < 11) { const near = 1 - smooth(1.5, 7, wd); at(near * 0.55 * smooth(0.35, 0.65, patch), (x, z) => put(r() < 0.6 ? 'strap' : r() < 0.65 ? 'iris' : 'lilium', x, z, 0.9 + r() * 0.6)); at(near * 0.16, (x, z) => put('pebbles', x, z, 0.9 + r() * 0.8, jit(0.25), 0, 0), 1.2) }
    }
    const turf = 0.55 * Math.sin(cx * 0.37 + 0.37 + Math.sin(cz * 0.21 + 0.21) * 2) * Math.sin(cz * 0.33 + 0.33 + Math.sin(cx * 0.17 + 0.17) * 2.4) + 0.45 * Math.sin((cx + 1) * 0.13 + 1.3) * Math.cos((cz + 1) * 0.11 + Math.sin((cx + 1) * 0.09)), short = smooth(-0.1, -0.36, turf)
    if (short > 0 && f < 0.4 && !home && lav < 0.3 && sl < 0.4 && h0 > 0.6) { at(short * 1.1, (x, z) => put('clover', x, z, 0.85 + r() * 0.6, jit(0.2), 0, 0), 1.7); at(short * 0.55 * smooth(0.45, 0.6, noise(cx * 0.4, cz * 0.4 + 9)), (x, z) => put(patch > 0.5 ? 'daisy' : 'buttercup', x, z, 0.42 + r() * 0.25, jit(0.08)), 2) }
    const core = 0.12 + 2.1 * smooth(0.4, 0.75, noise(cx * 0.3 + 11, cz * 0.3 + 5)) // dense hearts, thinning edges
    // meadows: every species keeps its own ribbon and its own part of the valley
    if (!poi && lav < 0.4 && f < 0.5) {
      const o = (1 - f) * (1 - smooth(0.36, 0.5, sl)) * (home ? 0.12 : 1) * smooth(0.7, 2.5, wd), g = 0.35 + m, south = smooth(-20, 60, cz) * (1 - east)
      at(o * g * core * 1.0 * ribbon(cx, cz, 1, 0.016, 0.075) * (1 - blos * 0.4), (x, z) => put('daisy', x, z, 0.55 + r() * 0.8, jit(0.08)))
      at(o * g * core * 1.15 * ribbon(cx, cz, 2, 0.013, 0.065) * (0.3 + south * 0.9), (x, z) => put('poppy', x, z, 0.55 + r() * 0.8, [1 + r() * 0.15, 0.8 + r() * 0.5, 1]))
      at(o * g * core * 0.8 * ribbon(cx, cz, 3, 0.017, 0.065) * (0.35 + east), (x, z) => put('cornflower', x, z, 0.55 + r() * 0.8, jit(0.15)))
      at(o * g * core * 0.95 * ribbon(cx, cz, 4, 0.02, 0.08) * (0.45 + w), (x, z) => put('buttercup', x, z, 0.55 + r() * 0.8, jit(0.08)))
      // paths of mixed flowers winding through the open grass, one species leading at a time
      if (!home) { const lead = (['daisy', 'cornflower', 'buttercup', 'poppy', 'lupin'] as const)[Math.floor(noise(cx * 0.03 + 21, cz * 0.03 + 63) * 4.99)]; at(o * 0.95 * ribbon(cx, cz, 9, 0.034, 0.085) * (0.4 + core * 0.6), (x, z) => put(r() < 0.72 ? lead : r() < 0.6 ? 'daisy' : 'cornflower', x, z, 0.55 + r() * 0.65, jit(0.1))) }
      at(o * (0.2 + 0.4 * patch2), (x, z) => put(r() < 0.7 ? 'dock0' : 'dock1', x, z, 0.75 + r() * 0.8, jit(0.3)), 1.6)
      const lk = 1 - smooth(6, 30, Math.abs(lakeDistAt(cx, cz) - 9))
      at(o * (0.55 * ribbon(cx, cz, 5, 0.018, 0.035) * (0.5 + north) + lk * 0.8 * smooth(0.5, 0.66, patch)), (x, z) => { const v = r(), pk = noise(x * 0.06, z * 0.06 + 33) > 0.6; put('lupin', x, z, 0.58 + r() * 0.75, pk ? [1.75, 0.95, 0.98] : [0.92 + v * 0.22, 0.95 + v * 0.1, 1.04]) })
      const tall = smooth(0.52, 0.66, fbm(cx * 0.03 + 60, cz * 0.03 + 8, 2)) * (home ? 0 : 1); at(o * (0.05 + tall * 0.75) * (1 - blos * 0.6), (x, z) => put(r() < 0.6 ? 'seedA' : 'seedB', x, z, 0.8 + r() * 0.5, jit(0.18)))
      at((1 - f) * (home ? 0.5 : 0.1 + 0.34 * smooth(0.5, 0.7, patch2)) * (1 - tall), (x, z) => put('clover', x, z, 0.8 + r() * 0.5, jit(0.2), 0, 0), 1.7)
      at(o * 0.013 * (1 + north * 1.5 + m), (x, z) => { const s = 0.3 + r() * r() * 1.1; put((['rock0', 'rock1', 'rock2'] as const)[Math.floor(r() * 3)], x, z, s, jit(0.25, 0.03), -s * 0.18, 0.1) }, 4)
      at((home ? 0 : 1) * o * 0.034 * smooth(0.52, 0.74, patch2), (x, z) => { for (let k = 0, n = 3 + r() * 3, a = r() * 6; k < n; k++, a += 1.1 + r()) { const q = k ? 0.7 + r() * 0.7 : 0, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (pathDist(X, Z) > 3) put(k % 3 ? 'bush0' : 'bush1', X, Z, k ? 0.4 + r() * 0.45 : 0.9 + r() * 0.5, jit(0.3), -0.05) } }, 3.5)
    }
    // village greens and landmark lawns: low daisies, buttercups and clover in loose pools
    if (poi && lav < 0.4 && blos < 0.4) { const g = smooth(0.46, 0.66, patch) * (1 - smooth(0.2, 0.34, sl)); at(g * 0.5, (x, z) => put(patch2 > 0.52 ? 'daisy' : 'buttercup', x, z, 0.5 + r() * 0.3, jit(0.1)), 2); at(0.14 + g * 0.3, (x, z) => put('clover', x, z, 0.7 + r() * 0.5, jit(0.2), 0, 0), 1.7); at(0.07, (x, z) => put(r() < 0.5 ? 'dock0' : 'seedB', x, z, 0.55 + r() * 0.4, jit(0.2)), 2.2) }
    // path verges, so the walk itself is always dressed
    if (pd > 1.4 && pd < 4.5 && !poi && lav < 0.5) { at(0.1, (x, z) => put('pebbles', x, z, 0.6 + r() * 0.5, jit(0.3, 0.04), 0, 0), 1.25)
      if (!home) { const k = Math.floor(noise(cx * 0.045 + 70, cz * 0.045) * 4.99); at(0.26 * (1 - f * 0.6) * smooth(0.36, 0.6, patch), (x, z) => put((['daisy', 'buttercup', 'lupin', 'poppy', 'cornflower'] as const)[k], x, z, 0.75 + r() * 0.4, jit(0.1))); at(0.07, (x, z) => put(f > 0.3 || north > 0.5 ? 'fern0' : 'strap', x, z, 0.6 + r() * 0.4)) } }
    if (blos > 0.05 && !home) at(blos * 0.85, (x, z) => put('petals', x, z, 0.8 + r() * 0.5, jit(0.08), 0, 0), 0)
  }
  // ---- lavender in rows that follow the terraces
  for (let row = -17; row <= 17; row++) for (let i = -32; i < 32; i += 0.62 / density) { const x = 184 + i + (r() - 0.5) * 0.12, z = 26 + row * 1.9 + Math.sin(i * 0.09) * 2.4, d = Math.hypot(x - 184, z - 26); if (d > 33 - 4 * noise(x * 0.2, z * 0.2) || pathDist(x, z) < 2.3 || F.slope(x, z) > 0.3 || d < 7.5 || noise(i * 0.16 + row * 3, row) < 0.13) continue; const v = noise(x * 0.12, z * 0.12); put('lavender', x, z, 0.95 + r() * 0.35, [0.9 + v * 0.25, 0.92, 1.02 + v * 0.1], 0, 0.06) }
  // ---- water's edge
  for (let i = 0; i < 26000 * density; i++) { const x = (r() - 0.5) * 420, z = (r() - 0.5) * 470, h = heightAt(x, z); if (h > 0.4 || h < -2.4 || Math.hypot(x, z) > 236) continue; if (Math.hypot(x - 44, z + 22) < 13 || Math.hypot(x - 43, z - 97) < 12 || Math.hypot(x - 128, z + 112) < 24) continue
    const c = noise(x * 0.07 + 4, z * 0.07 + 9); if (h > -0.5 && c > 0.5) put('reeds', x, z, 0.75 + r() * 0.5, jit(0.2), 0, 0.05); else if (h < -0.6 && h > -2.2 && c < 0.47 && lakeDistAt(x, z) < 4) { const b = bag(r() < 0.5 ? 'lily0' : 'lily1'); b.add(x, 0.015, z, 0.9 + r() * 0.8, r() * 6.28, jit(0.2), 0, r()) } }
  for (let i = 0; i < 5200; i++) { const x = (r() - 0.5) * 420, z = (r() - 0.5) * 470, d = waterDist(x, z), h = heightAt(x, z); if (d < -4 || d > 3.5 || h > 34 || pathDist(x, z) < 3 || Math.hypot(x, z) > 236 || noise(x * 0.11, z * 0.11 + 70) < 0.45) continue; if (Math.hypot(x - 44, z + 22) < 11) continue; const s = 0.25 + r() * r() * 0.95; put(r() < 0.7 ? 'stone' : 'rock2', x, z, s, [0.86 + r() * 0.2, 0.9 + r() * 0.2, 0.98 + r() * 0.2], -s * 0.2, 0.05) }
  // ---- reed stands along the waterline: runs of ten or twenty metres standing in the shallows, tall in the middle, irises and sedge behind them, open water between. Own dice.
  { const q = rng(5150), set = (k: PlantId, x: number, z: number, s: number, dy = 0) => { const e = 0.85 + q() * 0.3; bag(k).add(x, heightAt(x, z) + dy, z, s, q() * 6.283, [e, e, e * 0.95], q() * 0.08, q()) }
    for (let Z = -232; Z < 232; Z += 4) for (let X = -224; X < 224; X += 4) { if (Math.abs(waterDist(X + 2, Z + 2)) > 9 || Math.hypot(X, Z) > 234) continue
      for (let i = 0; i < 44 * density; i++) { const x = X + q() * 4, z = Z + q() * 4, v = q(), u = q(), h = heightAt(x, z); if (h > 0.6 || h < -0.7 || pathDist(x, z) < 2.4) continue
        if (Math.hypot(x - 44, z + 22) < 13 || Math.hypot(x - 43, z - 97) < 12 || Math.hypot(x - 128, z + 112) < 24) continue
        const n = smooth(0.48, 0.62, noise(x * 0.075 + 24, z * 0.075 + 61)); if (n <= 0) continue
        if (h < 0.12) { if (v < 0.62 * n) set('reeds', x, z, 0.3 + (0.35 + 0.65 * u) * (0.25 + 0.6 * n)) } else if (v < 0.26 * n) set(u < 0.42 ? 'strap' : u < 0.72 ? 'iris' : u < 0.88 ? 'reeds' : 'broad0', x, z, 0.6 + q() * 0.5) } } }
  // ---- the beach: sedge creeping down, shingle in bands, silvered driftwood on the tide line
  for (let gz = -120; gz < 236; gz++) for (let gx = -10; gx < 170; gx++) { if (r() > 0.8 * density) continue; const x = gx + r(), z = gz + r(), h = heightAt(x, z); if (h < 0.08 || h > 2.2) continue; const d = waterDist(x, z); if (d < -3 || d > 14 || Math.hypot(x, z) > 236 || pathDist(x, z) < 2.2 || F.slope(x, z) > 0.4) continue
    const c = noise(x * 0.12 + 40, z * 0.12), e = noise(x * 0.3, z * 0.3 + 60), v = r()
    if (c > 0.36 && h > 0.2 && v < 0.6 * smooth(0.36, 0.6, c)) put(v < 0.07 ? 'seedA' : v < 0.28 ? 'reeds' : v < 0.34 ? 'fern0' : 'strap', x, z, v < 0.28 && v >= 0.07 ? 0.45 + r() * 0.3 : 0.6 + r() * 0.55, jit(0.25, -0.03))
    else if (e > 0.45 && v > 0.5) put('pebbles', x, z, 0.8 + r() * 1.1, [0.95 + r() * 0.3, 0.97 + r() * 0.25, 1.02 + r() * 0.2], -0.01, 0)
    else if (v < 0.012 && pathDist(x, z) > 5) { const s = 0.2 + r() * 0.24; bag('log0').add(x, heightAt(x, z) - 0.04, z, s, r() * 6.28, [1.7, 1.65, 1.6], grad(x, z, 1.2), r()) } }
  // ---- boulders in families: a big one, its children, ferns in the lee
  for (let i = 0; i < 260; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 232, x = Math.cos(a) * d, z = Math.sin(a) * d, h = heightAt(x, z); if (h < 1 || pathDist(x, z) < 5.5 || openHome(x, z) || solid(x, z) || zone('lavender', x, z, 30, 40) > 0 || r() > 0.25 + smooth(8, 26, h) * 0.7) continue
    const n = 2 + Math.floor(r() * 4), S = 0.9 + r() * 1.1; for (let k = 0; k < n; k++) { const b = r() * 6.28, q = k ? S * (0.8 + r()) : 0, s = k ? S * (0.2 + r() * 0.4) : S, X = x + Math.cos(b) * q, Z = z + Math.sin(b) * q; if (pathDist(X, Z) < 2.6 + s) continue; put((['rock0', 'rock1', 'rock2'] as const)[(i + k) % 3], X, Z, s, jit(0.18, 0.03), -s * 0.22, 0.12); if (k) put('fern0', X + 0.5, Z + 0.4, 0.6 + r() * 0.3) } }
  // ---- what the forest left behind
  for (const l of st.logs) { const b = bag(l.s > 0.95 ? 'log1' : 'log0'), s = clamp(l.s, 0.55, 1.15); b.add(l.x, heightAt(l.x, l.z) - 0.08, l.z, s, l.yaw, jit(0.15), grad(l.x, l.z, 2.2), r()); for (let k = 0; k < 5; k++) { const a = r() * 6.28, x = l.x + Math.cos(a) * 1.6, z = l.z + Math.sin(a) * 1.6; if (pathDist(x, z) > 2) put(k < 3 ? 'fern1' : 'browncap', x, z, 0.7 + r() * 0.4) } }
  for (const s of st.stumps) { put('stump', s.x, s.z, clamp(s.s, 0.6, 1.3), jit(0.15)); if (r() < 0.6) put('browncap', s.x + 0.6, s.z + 0.3, 0.9) }
  for (const s of st.saplings) if (pathDist(s.x, s.z) > 2.6) put(s.kind === 'birch' || s.kind === 'pine' ? 'sapling1' : 'sapling0', s.x, s.z, s.s, s.kind === 'maple' ? [1.7, 0.8, 0.5] : s.kind === 'cherry' ? [1.2, 0.9, 1.1] : jit(0.2))
  for (const t of st.trees) { if (t.rim) continue; const n = t.kind === 'elder' ? 8 : t.kind === 'pine' || t.kind === 'cherry' ? 1 : 2; for (let k = 0; k < n; k++) { const a = r() * 6.28, d = (t.kind === 'elder' ? 1.9 : 0.8) * t.s + r() * 1.6, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d; if (pathDist(x, z) > 2) put(t.kind === 'cherry' ? 'daisy' : r() < 0.7 ? 'fern1' : 'clover', x, z, 0.65 + r() * 0.5) } }
  // ---- the forest floor: each tree drops its own things, heaviest near the trunk and downwind
  const DROP = { oak: ['twigs', 'husks'], beech: ['husks', 'twigs'], birch: ['twigs'], maple: ['twigs'], willow: ['twigs'], cherry: [], elder: ['twigs', 'husks', 'twigs'], pine: ['needles', 'cones', 'needles', 'twigs'] } as Record<string, PlantId[]>
  for (const t of st.trees) { if (t.rim) continue; const l = DROP[t.kind]; for (let k = 0; k < l.length * (t.kind === 'pine' ? 3 : 4); k++) { const a = r() * 6.28, d = (0.7 + r() * r() * (t.kind === 'elder' ? 7 : 3.4)) * t.s, x = t.x + Math.cos(a) * d + 0.8, z = t.z + Math.sin(a) * d + 0.35; if (pathDist(x, z) > 1 && heightAt(x, z) > 0.4) put(l[k % l.length], x, z, 0.8 + r() * 0.6, jit(0.25), 0, 0) } }
  for (const g of st.logs) for (let k = 0; k < 3; k++) put(k ? 'twigs' : 'husks', g.x - 0.7 + r() * 0.6, g.z - 0.4 + (r() - 0.5) * 1.6, 0.9, jit(0.2), 0, 0)
  // ---- every stone wears a skirt of growth, so nothing sits on the grass like a prop
  for (const k of ['rock0', 'rock1', 'rock2', 'stone'] as const) { const b = bags.get(k); if (!b) continue; for (let i = 0; i < b.a.length; i += 8) { const s = b.a[i + 3], n = s < 0.35 ? 1 : 3 + Math.round(s * 3); if (b.a[i + 1] < 0.3) continue; for (let q = 0; q < n; q++) { const a = r() * 6.28, d = s * (0.85 + r() * 0.3), x = b.a[i] + Math.cos(a) * d, z = b.a[i + 2] + Math.sin(a) * d; if (pathDist(x, z) > 1.8 && heightAt(x, z) > 0.4) put((['dock0', 'clover', 'fern0', 'seedA', 'strap'] as const)[Math.floor(r() * 4.99)], x, z, 0.4 + r() * 0.35 + s * 0.15) } } }
  // ---- a few border flowers round the home lawn
  for (let i = 0; i < 150; i++) { const a = r() * 6.28, d = 23.5 + r() * 4.5, x = -8 + Math.cos(a) * d, z = 62 + Math.sin(a) * d; if (pathDist(x, z) < 2.6 || noise(a * 3, 4) < 0.42) continue; put((['lupin', 'foxglove', 'daisy', 'lavender', 'cornflower'] as const)[Math.floor(noise(a * 4 + 9, 8) * 4.99)], x, z, 0.8 + r() * 0.3) }
  // ---- the leaders close ranks: each brings a neighbour or two of its own kind
  { const q = rng(3301); for (const k of ['daisy', 'poppy', 'buttercup', 'cornflower', 'daisy1', 'poppy1'] as const) { const b = bags.get(k), id = k.replace('1', '') as PlantId; if (!b) continue; for (let i = 0, n = b.a.length; i < n; i += 8) { const x0 = b.a[i], z0 = b.a[i + 2]; if (leads(id, x0, z0) < 0.72 || (pathDist(x0, z0) < 13 && q() < 0.75)) continue; for (let c = 0; c < 2; c++) { const a = q() * 6.283, d = 0.35 + q() * 0.75, x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d, e = 0.92 + q() * 0.16; if (pathDist(x, z) > 2) bag(twin(id, x, z)).add(x, heightAt(x, z), z, b.a[i + 3] * (0.75 + q() * 0.45), q() * 6.283, [e, e, e], q() * 0.14, q()) } } } }
  // ---- company for the grass: cow parsley in loose drifts, sorrel and seeding grasses singly between. Own dice, so nothing else moves.
  { const q = rng(9091), set = (k: PlantId, x: number, z: number, s: number, t: RGB) => bag(k).add(x, heightAt(x, z), z, s, q() * 6.283, t, q() * 0.14, q())
    for (let i = 0; i < 30000 * density; i++) { const x = (q() - 0.5) * 460, z = (q() - 0.5) * 460, v = q(), u = q(); if (Math.hypot(x, z) > 232 || pathDist(x, z) < 2.1 || openHome(x, z) || solid(x, z) || waterDist(x, z) < 1.2 || heightAt(x, z) < 0.7 || F.slope(x, z) > 0.42 || zone('lavender', x, z, 30, 38) > 0.1) continue
      const f = F.forest(x, z), n = noise(x * 0.055 + 14, z * 0.055 + 90), e = 0.88 + u * 0.24
      if (f < 0.55 && v < 0.62 * smooth(0.56, 0.7, n)) set('umbel', x, z, 0.7 + u * 0.5, [e, e, e]); else if (f < 0.3 && v > 0.86) set('sorrel', x, z, 0.75 + u * 0.55, [e, e * 0.97, e]); else if (f < 0.3 && v > 0.76) set(u < 0.5 ? 'seedA' : 'seedB', x, z, 0.7 + u * 0.4, [e, e, e]) } }
  // ---- low cover: the open green between tufts gets clover, plantain, moss and a few fallen leaves in patches of one kind. Own dice.
  { const q = rng(6143), set = (k: PlantId, x: number, z: number, s: number) => { const e = 0.82 + q() * 0.3; bag(k).add(x, heightAt(x, z), z, s, q() * 6.283, [e, e, e * 0.95], FLAT.test(k) ? grad(x, z, 0.8) : 0, q()) }
    for (let i = 0; i < 52000 * density; i++) { const x = (q() - 0.5) * 460, z = (q() - 0.5) * 460, v = q(); if (Math.hypot(x, z) > 230 || pathDist(x, z) < 1.55 || waterDist(x, z) < 0.8 || heightAt(x, z) < 0.7 || F.slope(x, z) > 0.5 || zone('lavender', x, z, 30, 38) > 0.1) continue
      const f = F.forest(x, z), n = noise(x * 0.13 + 33, z * 0.13 + 5), m = noise(x * 0.11 + 71, z * 0.11 + 48); if (Math.max(n, m) < (openHome(x, z) ? 0.44 : pathDist(x, z) < 3.4 ? 0.38 : 0.5)) continue
      set(f > 0.35 && v < 0.3 ? (v < 0.15 ? 'moss0' : 'moss1') : f > 0.15 && v < 0.5 ? 'leaves' : openHome(x, z) ? (v < 0.75 ? 'clover' : v < 0.9 ? 'dock0' : 'moss0') : n > m ? 'clover' : v < 0.75 ? 'dock0' : 'dock1', x, z, (pathDist(x, z) < 3 ? 0.42 : 0.6) + q() * 0.6) } }
  // ---- (explore) the fox's clearing: ferns through it, and ferns, litter and moss cushions banked against its two boulders. Own dice, so nothing else moves.
  { const q = rng(4207), set = (k: PlantId, x: number, z: number, s: number, dy = 0) => { if (pathDist(x, z) > 2) bag(k).add(x, heightAt(x, z) + dy, z, s, q() * 6.283, [0.85 + q() * 0.3, 0.9 + q() * 0.25, 0.8 + q() * 0.25], FLAT.test(k) ? grad(x, z, 0.8) : q() * 0.12, q()) }, ferns = ['fern0', 'fern1', 'fern2', 'fern3'] as const
    for (let i = 0; i < 120 * density; i++) { const a = q() * 6.283, d = 3 + Math.sqrt(q()) * 19, x = -136 + Math.cos(a) * d, z = 22 + Math.sin(a) * d; if (noise(x * 0.15, z * 0.15) > 0.42) set(ferns[i % 4], x, z, 0.6 + q() * 0.7) }
    for (const [x, z, R] of [[-124, 30, 1.55], [-125.9, 32.4, 0.9]]) for (let i = 0; i < 30 * R; i++) { const a = q() * 6.283, d = R * (1.08 + q() * 0.4), k = q(); set(k < 0.2 ? ferns[i % 4] : k < 0.68 ? 'leaves' : k < 0.8 ? 'twigs' : i % 2 ? 'moss0' : 'moss1', x + Math.cos(a) * d, z + Math.sin(a) * d, k < 0.2 ? 0.4 + q() * 0.35 : 0.6 + q() * 0.5) } }
  // ---- what grows on the rock: every open tread of the cliffs carries a cushion, a tuft let down over the edge, a fern, sometimes a flower. Own dice.
  { const q = rng(8128); for (const [x, y, z] of ledges) { const v = q(), n = 3 + Math.floor(q() * 4), wet = noise(x * 0.21 + 4, z * 0.21 + y * 0.3); if (noise(x * 0.24 + 60, y * 0.4 + z * 0.24) < 0.42) continue
    for (let k = 0; k < n; k++) { const u = q(), id: PlantId = k === 0 ? (v < 0.5 ? (u < 0.5 ? 'moss0' : 'moss1') : v < 0.62 ? 'bush0' : 'fern2') : u < 0.36 ? 'trail' : u < 0.78 ? (['fern0', 'fern1', 'fern3'] as const)[Math.floor(q() * 2.99)] : wet > 0.5 ? 'bluebell' : u < 0.9 ? 'daisy' : 'buttercup', a = q() * 6.283, d = k ? 0.15 + q() * 0.5 : 0, s = /^moss/.test(id) ? 0.7 + q() * 0.6 : id === 'bush0' ? 0.45 + q() * 0.35 : /^fern/.test(id) ? 0.7 + q() * 0.7 : id === 'trail' ? 1 + q() * 0.9 : 0.8 + q() * 0.4
      bag(id).add(x + Math.cos(a) * d, y - 0.03, z + Math.sin(a) * d, id === 'trail' ? s * 0.5 : s, q() * 6.283, [0.86, 0.95, 0.92], q() * 0.12, q()) } } }
  // ---- over the edge: where a ledge of the stone kit ends in a drop, grass spills over the rim, ivy hangs down the face, a fern leans out. Own dice.
  { const q = rng(5519), hang = (k: PlantId, x: number, y: number, z: number, yaw: number, s: number, e: number) => bag(k).add(x, y, z, s, ((yaw % 6.2832) + 6.2832) % 6.2832, [e, e * 1.02, e * 0.95], 0, q())
    const top = (x: number, z: number) => { let h = heightAt(x, z); for (const b of took.blocks) if (Math.hypot(b.x - x, b.z - z) < b.w + b.d) h = Math.max(h, topOf(b.solids, x, z)); return h }
    for (const [x, y, z] of ledges) { const a = q(), c = q(), d = q(); let best = null, bd = 1e9; for (const b of took.blocks) if (b.tread && Math.abs(b.y1 - y) < 1.2) { const l = Math.hypot(b.x - x, b.z - z); if (l < bd && l < b.w + b.d) { bd = l; best = b } } if (!best || bd < 0.5) continue
      // the way with the deepest drop, starting from straight away from the middle of the stone
      const w0 = Math.atan2(z - best.z, x - best.x); let way = w0, deep = -1; for (const t of [0, 0.5, -0.5, 1, -1]) { const g = y - top(x + Math.cos(w0 + t) * 0.8, z + Math.sin(w0 + t) * 0.8) - Math.abs(t) * 0.3; if (g > deep) { deep = g; way = w0 + t } } if (deep < 0.7) continue
      const ox = Math.cos(way), oz = Math.sin(way), yaw = -way, e = 0.86 + c * 0.24
      if (a < 0.86) hang('spill', x + ox * 0.05, y - 0.05, z + oz * 0.05, yaw + (d - 0.5) * 0.4, 0.75 + c * 0.6, e)
      // and its neighbours along the same edge, as far as the stone goes
      for (const t of [-0.95, 0.95]) { const u = q(), X = x - oz * t - ox * 0.06, Z = z + ox * t - oz * 0.06, Y = topOf(best.solids, X, Z); if (u < 0.8 && Math.abs(Y - y) < 0.3 && Y > heightAt(X, Z) + 0.3 && top(X, Z) < Y + 0.15) hang('spill', X, Math.max(Y + 0.04, y - 0.2), Z, yaw + (u - 0.4) * 0.5, 0.7 + u * 0.5, e) }
      if (deep > 1.3 && noise(x * 0.17 + 9, z * 0.17 + y * 0.11) > 0.4) hang(d < 0.6 ? 'ivy0' : 'ivy1', x + ox * 0.02, y - 0.04, z + oz * 0.02, yaw + (c - 0.5) * 0.3, Math.min(1.5, 0.7 + deep * 0.16) * (0.8 + d * 0.4), e)
      if (c > 0.6) hang((['fern0', 'fern1', 'fern3'] as const)[Math.floor(d * 2.99)], x - oz * 0.4, y - 0.04, z + ox * 0.4, d * 6, 0.45 + a * 0.4, e) ; else if (c < 0.22) for (let k = 0; k < 3; k++) hang(d < 0.4 ? 'bluebell' : d < 0.75 ? 'daisy' : 'buttercup', x - ox * (0.1 + 0.2 * k) - oz * (k - 1) * 0.35, y, z - oz * (0.1 + 0.2 * k) + ox * (k - 1) * 0.35, k * 2 + d * 6, 0.45 + q() * 0.25, 1) } }
  // ---- no blank slopes: wherever 5 m of open ground came out empty, a small group moves in: a leader, its company, now and then a stone. Own dice.
  { const q = rng(2718), C = 5, M = 96, full = new Uint8Array(M * M), cell = (v: number) => clamp(Math.floor((v + HALF) / C), 0, M - 1)
    for (const [k, b] of bags) if (!/^(clover|dock|moss|leaves|petals|twigs|cones|needles|husks|pebbles|seed|sorrel)/.test(k)) for (let i = 0; i < b.a.length; i += 8) { const o = cell(b.a[i + 2]) * M + cell(b.a[i]); full[o] = Math.min(255, full[o] + 1) }
    const LEAD = ['lupin', 'umbel', 'bush0', 'foxglove', 'fern2', 'cornflower'] as const, WITH = [['daisy', 'dock1', 'lupin'], ['buttercup', 'umbel', 'seedB'], ['fern0', 'foxglove', 'dock0'], ['fern1', 'broad0', 'dock1'], ['fern0', 'bluebell', 'broad1'], ['daisy', 'cornflower', 'seedA']] as const
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const v = q(), w = q(), X = i * C - HALF + 1 + q() * 3, Z = j * C - HALF + 1 + q() * 3; if (full[j * M + i] > 4 || v > 0.92 * Math.min(1, density * 1.4)) continue
      if (Math.hypot(X, Z) > 228 || pathDist(X, Z) < 3 || openHome(X, Z) || solid(X, Z) || waterDist(X, Z) < 1.5 || heightAt(X, Z) < 0.8 || F.slope(X, Z) > 0.45 || zone('lavender', X, Z, 32, 40) > 0) continue
      const L = Math.floor(clamp(noise(X * 0.04 + 7, Z * 0.04 + 52) * 1.6 - 0.3, 0, 0.99) * 6), n = 4 + Math.floor(w * 6)
      for (let k = 0; k < n; k++) { const a = k * 2.4 + v * 9, d = k ? 0.35 + q() * 1.5 : 0, x = X + Math.cos(a) * d, z = Z + Math.sin(a) * d, id: PlantId = k < 1 + w * 2 ? LEAD[L] : WITH[L][Math.floor(q() * 2.99)], e = 0.88 + q() * 0.24; if (pathDist(x, z) > 2.2) bag(id).add(x, heightAt(x, z), z, (k ? 0.6 : 0.95) + q() * 0.4, q() * 6.283, [e, e, e], FLAT.test(id) ? grad(x, z, 0.8) : q() * 0.14, q()) }
      if (w > 0.6) { const S = 0.3 + q() * 0.5, x = X + 0.9, z = Z - 0.6; if (pathDist(x, z) > 3) bag(w > 0.8 ? 'rock1' : 'rock0').add(x, heightAt(x, z) - S * 0.2, z, S, q() * 6.283, [1, 1, 0.95], 0.08, q()) } } }
  // ---- lights of the night, with their own dice: evening stars in small companies beside the paths, glow caps where a path goes under trees
  { const q = rng(6021), b = bag('moonflower'), g = bag('glowcap')
    for (let i = 0; i < 15000; i++) { const x = (q() - 0.5) * 440, z = (q() - 0.5) * 440, v = q(), n = 2 + Math.floor(q() * 4), pd = pathDist(x, z); if (pd < 1.9 || pd > 3.3 || openHome(x, z) || Math.hypot(x, z) > 225 || solid(x, z) || waterDist(x, z) < 1 || heightAt(x, z) < 0.7 || F.slope(x, z) > 0.4) continue
      const wood = F.forest(x, z); if (v > 0.5 + wood * 0.2) continue
      for (let j = 0; j < n; j++) { const a = q() * 6.28, d = 0.25 + q() * 0.75, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, s = 0.75 + q() * 0.5; if (pathDist(X, Z) < 1.6) continue; (wood > 0.55 && v < 0.35 ? g : b).add(X, heightAt(X, Z), Z, s, q() * 6.283, [0.94 + 0.12 * q(), 0.96, 1.04 - 0.1 * q()], 0.05, q()) } } }
  for (const [k, b] of bags) if (/^(bush|bramble|sapling|umbel|foxglove)/.test(k)) { const a = b.a; b.a = []; for (let i = 0; i < a.length; i += 8) if (!shutsView(a[i], a[i + 2])) for (let j = 0; j < 8; j++) b.a.push(a[i + j]) }
  // ---- every loose stone gets one of the eight shapes and lies half in the ground; a large one has two middling ones and gravel at its foot. Own dice, places as they were.
  { const q = rng(9311), all: number[][] = []; for (const k of ['rock0', 'rock1', 'rock2'] as const) { const b = bag(k); for (let i = 0; i < b.a.length; i += 8) all.push(b.a.slice(i, i + 8)); b.a = [] }
    const lay = (a: number[], kind: number) => { a[1] -= a[3] * 0.16; bag(('rock' + kind) as PlantId).a.push(...a) }
    /* open meadow keeps no single pale lumps: there the stones cut by hand below stand, in few places */ const open = (x: number, z: number) => F.forest(x, z) < .15 && waterDist(x, z) > 5 && [0, 1, 2, 3].every(k => Math.abs(heightAt(x + [3, -3, 0, 0][k], z + [0, 0, 3, -3][k]) - heightAt(x, z)) < 1)
    for (const a of all) { const [x, , z, s] = a, kind = Math.floor(q() * 7.99); if (Math.abs(a[1] - heightAt(x, z)) < s && s > .3 && open(x, z)) continue; if (s > 1.35) a[3] = 1.35 + (s - 1.35) * 0.5; lay(a, kind); if (s < 0.85 || Math.abs(a[1] - heightAt(x, z)) > s) continue
      let w = q() * 6.283; for (let k = 0; k < 2; k++, w += 0.9 + q() * 1.2) { const S = a[3] * (k ? 0.24 + 0.12 * q() : 0.40 + 0.14 * q()), d = a[3] * 0.86 + S * 0.62, X = x + Math.cos(w) * d, Z = z + Math.sin(w) * d; if (pathDist(X, Z) < 2.6 + S || solid(X, Z) || waterDist(X, Z) < 0.3) continue; lay([X, heightAt(X, Z) - S * 0.12, Z, S, q() * 6.283, a[5], q() * 0.2, q()], Math.floor(q() * 7.99)) }
      for (let k = 0; k < 3; k++) { const v = w - 1 + k * 0.8, d = a[3] * (1 + 0.25 * q()), X = x + Math.cos(v) * d, Z = z + Math.sin(v) * d; if (pathDist(X, Z) > 1.6) bag('pebbles').add(X, heightAt(X, Z) - 0.02, Z, 0.7 + q() * 0.6, q() * 6.283, [1, 1, 1], grad(X, Z, 0.8), q()) } } }
  // ---- stones cut by hand, each where it says something: [x, z, size, turn]
  for (const [kind, x, z, s, turn] of HEWN_AT) { const k = 'hewn' + kind as PlantId, w = turn ?? facing(x, z); for (const [id, { a }] of bags) if (!id.startsWith('hewn')) for (let i = 0; i < a.length; i += 8) if (Math.hypot(a[i] - x, a[i + 2] - z) < s * (/^(clover|trail)/.test(id) ? 1.1 : 1.7)) a[i + 3] = 0 /* nothing grows through a stone, or hides it */
    bag(k).add(x, heightAt(x, z) - .02, z, s, w, [1, 1, 1], 0, .5); for (let i = 0; i < 2; i++) { const a = -w + .9 + i * 1.5, X = x + Math.cos(a) * s * 1.25, Z = z + Math.sin(a) * s * 1.25; bag('pebbles').add(X, heightAt(X, Z) - .02, Z, .8, i * 2, [1, 1, 1], grad(X, Z, .8), .3) }
    for (const [a, d, p, q] of [[kind ? 2.95 : 2.4, .98, 'broad0', .8], [kind ? 3.7 : 2.0, .92, 'fern0', kind ? .7 : .5], [5.6, 1.02, 'broad1', .8], [.35, 1.0, 'fern2', .42]] as [number, number, PlantId, number][]) { const X = x + Math.cos(a - w) * s * d, Z = z + Math.sin(a - w) * s * d; bag(p).add(X, heightAt(X, Z) - .02, Z, q, a * 9, [1, 1, 1], .05, .4) } }
  void HALF; return bags
}
