// node src/world/dev/giant.mjs : the chalk giant clears where one works, counts only its own ground, and comes back from the save as it was left.
import assert from 'node:assert/strict'
const G = await import('../wide/giant.ts'), L = await import('../layout.ts'), W = await import('../wide/ground.ts'); await L.loadWide()
let slice; G.setupGiant({ save: { slice: (_, s) => { slice = s } } })
assert.equal(G.clearGiant(...G.giantPlace(20, -20), 2), 0, 'grass beside it counts for nothing'); assert.equal(G.giantDone(), 0)
const a = G.clearGiant(...G.giantPlace(-2, 2), 1.5); assert(a > 5 && a < 8, 'area ' + a); assert(G.clearGiant(...G.giantPlace(-2, 2), 1.5) < 0.01)
for (let u = -32; u < 0; u += 1) for (let v = -22; v < 22; v += 1) G.clearGiant(...G.giantPlace(u, v), 1.1)
const half = G.giantDone(), parts = G.giantParts(), d = JSON.parse(JSON.stringify(slice.save())); slice.load({ m: '', e: false }); assert.equal(G.giantDone(), 0); slice.load(d); assert(Math.abs(G.giantDone() - half) < 0.015, `${half} came back as ${G.giantDone()}`)
for (let u = -32; u < 32; u += 1) for (let v = -22; v < 22; v += 1) G.clearGiant(...G.giantPlace(u, v), 1.1); assert(G.giantDone() > 0.999); assert.equal(G.giantAt(G.EYE.x, G.EYE.z) > 0, true)
let steep = 0, lo = 99, hi = 0; for (let u = -28; u <= 28; u += 2) for (let v = -20; v <= 20; v += 2) { const p = G.giantPlace(u, v); steep = Math.max(steep, L.slopeAt(...p)); lo = Math.min(lo, L.heightAt(...p)); hi = Math.max(hi, L.heightAt(...p)); assert(W.roadDist(...p) > 3) }
console.log(`ok. half ${half.toFixed(2)} ${JSON.stringify(parts, (_, v) => typeof v === 'number' ? +v.toFixed(2) : v)}; save ${d.m.length} letters; steepest ${steep.toFixed(2)}, ${lo.toFixed(1)} to ${hi.toFixed(1)} m; eye ${G.EYE.x.toFixed(1)},${G.EYE.z.toFixed(1)} at ${L.heightAt(G.EYE.x, G.EYE.z).toFixed(1)}`)
