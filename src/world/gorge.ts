// The forest is grown by a seeded simulation that reads the ground, so any change to the ground would replant the whole valley.
// Grow it once on the hill as it was before Silver Thread's gorge was cut, then fit only the trees that stand on changed ground.
import { asItWas, beforeGorge, cleared, heightAt, slopeAt, UPPER_WATER, waterAt } from './layout.ts'
import { roadDist } from './wide/ground.ts'
import { SPEC } from './flora/trees.ts'
import { fields } from './flora/fields.ts'
import { theStand, type Stand } from './flora/place.ts'

let whole: Stand | null = null, felled: Stand['trees'] = []
/** Where trees made way for a pass: solid far below ground, so nothing sown later takes the place and moves the rest. */
export const ghosts = () => felled.map(t => ({ kind: 'circle' as const, x: t.x, z: t.z, r: SPEC[t.kind].trunk * t.s * 1.12 + 0.06, y0: -99, y1: -98 }))
/** The forest with the trees that made way for the passes still in it. Whatever is sown among trees with shared dice reads this one, so that nothing moves. */
export const grown = () => whole ?? theStand()
// Leave the wet fringe alone. The stand and the understorey use different
// snapshots of the forest, so apply this after each has finished seeding.
export const inUpperChannel = (x: number, z: number, base = heightAt(x, z)) => base > 20 && base < UPPER_WATER - .3 && waterAt(x, z) === UPPER_WATER

/** Must run before anything else asks for the forest. */
export function growForest() {
  const st = beforeGorge(() => { fields(); return theStand() }), was = (x: number, z: number) => beforeGorge(() => heightAt(x, z))
  // the stone beds of Veil Falls (cliffs.ts) stand out from the slope, and swallow whatever grew on it
  const inRock = (x: number, z: number) => { const px = x - 133.2, pz = z + 125.4, s = px * .944 + pz * .33, o = pz * .944 - px * .33; if (s < -36 || s > 46 || o < -4 || o > 18) return false; const h = heightAt(x, z); return heightAt(x + .86, z - 2.45) - h > 2.6 || h - heightAt(x - .86, z + 2.45) > 2.6 }
  const fit = <T extends { x: number; z: number; y?: number }>(l: T[]) => { let n = 0
    for (const t of l) { if (inRock(t.x, t.z)) continue; const d = heightAt(t.x, t.z) - was(t.x, t.z); if (d !== 0 && (d < -0.5 || slopeAt(t.x, t.z) > 0.5)) continue; if (t.y !== undefined) t.y += d; l[n++] = t }
    l.length = n }
  asItWas(() => { fit(st.trees); fit(st.saplings); fit(st.logs); fit(st.stumps) })
  // then the passes, if they are open: a tree on a road or on a steep cut is gone, one on a gentle cut goes down with its ground
  whole = { trees: st.trees.map(t => ({ ...t })), saplings: [...st.saplings], logs: [...st.logs], stumps: [...st.stumps] }
  const fell = <T extends { x: number; z: number; y?: number }>(l: T[], rooted = false) => {
    let n = 0
    for (const t of l) {
      if (rooted && inUpperChannel(t.x, t.z)) continue
      if (cleared(t.x, t.z)) {
        const d = heightAt(t.x, t.z) - asItWas(() => heightAt(t.x, t.z))
        if (roadDist(t.x, t.z) < 3.6 || d < -0.5 || slopeAt(t.x, t.z) > 0.5) continue
        if (t.y !== undefined) t.y += d
      }
      l[n++] = t
    }
    l.length = n
  }
  const left = whole.trees; fell(st.trees, true); { const k = new Set(st.trees.map(t => `${t.x},${t.z}`)); felled = left.filter(t => !t.rim && !k.has(`${t.x},${t.z}`)) }
  fell(st.saplings, true); fell(st.logs); fell(st.stumps)
}
