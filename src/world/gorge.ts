// The forest is grown by a seeded simulation that reads the ground, so any change to the ground would replant the whole valley.
// Grow it once on the hill as it was before Silver Thread's gorge was cut, then fit only the trees that stand on changed ground.
import { beforeGorge, heightAt, slopeAt } from './layout.ts'
import { fields } from './flora/fields.ts'
import { theStand } from './flora/place.ts'
import { roadDist } from './wide/ground.ts'

/** Must run before anything else asks for the forest. */
export function growForest() {
  const st = beforeGorge(() => { fields(); return theStand() }), was = (x: number, z: number) => beforeGorge(() => heightAt(x, z))
  // the stone beds of Veil Falls (cliffs.ts) stand out from the slope, and swallow whatever grew on it
  const inRock = (x: number, z: number) => { const px = x - 133.2, pz = z + 125.4, s = px * .944 + pz * .33, o = pz * .944 - px * .33; if (s < -36 || s > 46 || o < -4 || o > 18) return false; const h = heightAt(x, z); return heightAt(x + .86, z - 2.45) - h > 2.6 || h - heightAt(x - .86, z + 2.45) > 2.6 }
  const fit = <T extends { x: number; z: number; y?: number }>(l: T[]) => { let n = 0
    for (const t of l) { if (inRock(t.x, t.z) || roadDist(t.x, t.z) < 3.6) continue; const d = heightAt(t.x, t.z) - was(t.x, t.z); if (d !== 0 && (d < -0.5 || slopeAt(t.x, t.z) > 0.5)) continue; if (t.y !== undefined) t.y += d; l[n++] = t }
    l.length = n }
  fit(st.trees); fit(st.saplings); fit(st.logs); fit(st.stumps)
}
