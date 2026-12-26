// node src/world/dev/wide.mjs : without the wide ground nothing in the valley changes; with it the valley itself still does not, only its rim and the six passes.
import assert from 'node:assert/strict'
import * as L from '../layout.ts'
import { STREAMS, SITES, ROADS, roadCurves } from '../wide/plan.ts'
import { tide } from '../wide/ground.ts'
const before = L.heightGrid.slice(), wet = []; for (let z = -250; z <= 250; z += 5) for (let x = -250; x <= 250; x += 5) wet.push(L.waterAt(x, z))
const t = performance.now(); await L.loadWide(); const ms = performance.now() - t
const pass = roadCurves.filter((_, i) => ROADS[i].pass), off = (x, z) => { let d = 1e9; for (const c of pass) for (const p of c) d = Math.min(d, Math.hypot(p[0] - x, p[1] - z)); return d }
let moved = 0, worst = 0, where; for (let j = 0; j < L.GRID; j++) for (let i = 0; i < L.GRID; i++) { const x = i - L.HALF, z = j - L.HALF, d = Math.abs(L.heightGrid[j * L.GRID + i] - before[j * L.GRID + i]); if (d < 0.03 || Math.hypot(x, z) > 236) continue; if (off(x, z) > 45) assert.fail(`ground moved ${d.toFixed(2)} m at ${x},${z}`); moved++; if (d > worst) { worst = d; where = [x, z] } }
for (const p of L.POIS) for (let a = 0; a < 6.3; a += 0.4) for (const r of [0, 6, 12]) { const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, i = Math.round(x) + L.HALF, j = Math.round(z) + L.HALF, d = Math.abs(L.heightGrid[j * L.GRID + i] - before[j * L.GRID + i]); assert(d < 0.6, `${p.id} moved ${d.toFixed(2)} m at ${x.toFixed()},${z.toFixed()}`) }
for (const c of L.pathCurves) for (const [x, z] of c) { const i = Math.round(x) + L.HALF, j = Math.round(z) + L.HALF, d = Math.abs(L.heightGrid[j * L.GRID + i] - before[j * L.GRID + i]); assert(d < 0.6, `path moved ${d.toFixed(2)} at ${x.toFixed()},${z.toFixed()}`) }
let k = 0; for (let z = -250; z <= 250; z += 5) for (let x = -250; x <= 250; x += 5, k++) if (Math.hypot(x, z) < 236) assert.equal(L.waterAt(x, z), wet[k], `water changed at ${x},${z}`)
// the seam: no step where the two grids meet
let step = 0; for (let a = -255; a <= 255; a += 0.5) for (const [x, z, dx, dz] of [[a, 256, 0, 1], [a, -256, 0, 1], [256, a, 1, 0], [-256, a, 1, 0]]) step = Math.max(step, Math.abs(L.heightAt(x + dx * 0.001, z + dz * 0.001) - L.heightAt(x - dx * 0.001, z - dz * 0.001)))
assert(step < 0.05, `step of ${step} m at the seam`)
// every road can be walked, and every place stood on
ROADS.forEach((r, i) => { for (const [x, z] of roadCurves[i]) { assert(L.canGo(x, z), `${r.id} is barred at ${x.toFixed()},${z.toFixed()}`); const w = L.waterAt(x, z) - L.heightAt(x, z); assert(w < 0.7, `${r.id}: ${w.toFixed(2)} m of water at ${x.toFixed()},${z.toFixed()}`) } })
for (const p of SITES) assert(L.canGo(p.x, p.z) && (p.h < 0) === (L.waterAt(p.x, p.z) > -Infinity), `${p.id} is wet or barred`)
for (const s of STREAMS) for (const [x, z] of s.pts) if (Math.hypot(x, z) > 256 && Math.abs(z) < 580 && !L.pathCurves.length) assert(L.waterAt(x, z) > -Infinity, `${s.id} is dry at ${x},${z}`)
const sea = L.waterAt(-60, 655), flat = [-60, 612]; assert.equal(sea, 0); tide.level = -1.3; assert.equal(L.waterAt(...flat), -Infinity, 'the flats do not fall dry'); assert.equal(L.waterAt(96, -56), 0, 'the tide reaches the lake'); tide.level = 0
{ const { soilAt, soil } = await import('../wide/soil.ts'), o = soil(), t = performance.now(); let n = 0; for (let x = -760; x < 760; x += 13) for (let z = -760; z < 760; z += 13, n++) { soilAt(x, z, o); const s = o.grass + o.sand + o.shingle + o.mud + o.chalk + o.rock + o.snow + o.earth; assert(Math.abs(s - 1) < 1e-6, `soil adds up to ${s}`) } console.log(`soilAt ${((performance.now() - t) * 1000 / n).toFixed(1)} us`); assert(soilAt(411, 524).sand > 0.5 && soilAt(0, -540).snow > 0.5) }
console.log(`ok. loaded in ${ms.toFixed()} ms; ${moved} m2 inside the valley moved, all within 45 m of a pass, most ${worst.toFixed(1)} m at ${where}; seam ${(step * 100).toFixed(1)} cm`)
