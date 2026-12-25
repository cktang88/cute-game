// The forest is grown by a seeded simulation that reads the ground, so any change to the ground would replant the whole valley.
// Grow it once on the hill as it was before Silver Thread's gorge was cut, then fit only the trees that stand on changed ground.
import { beforeGorge, heightAt, slopeAt } from './layout.ts'
import { fields } from './flora/fields.ts'
import { theStand } from './flora/place.ts'

/** Must run before anything else asks for the forest. */
export function growForest() {
  const st = beforeGorge(() => { fields(); return theStand() }), was = (x: number, z: number) => beforeGorge(() => heightAt(x, z))
  const fit = <T extends { x: number; z: number; y?: number }>(l: T[]) => { let n = 0
    for (const t of l) { const d = heightAt(t.x, t.z) - was(t.x, t.z); if (d !== 0 && (d < -0.5 || slopeAt(t.x, t.z) > 0.5)) continue; if (t.y !== undefined) t.y += d; l[n++] = t }
    l.length = n }
  fit(st.trees); fit(st.saplings); fit(st.logs); fit(st.stumps)
}
