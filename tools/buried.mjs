/* Is anything one can use, or any run down the grass, inside or on top of a mountain it was not built on? Asks the mountains themselves (massifDepth, massifTop), so roofs, trees and bridges do not count. node tools/buried.mjs */
import { open } from './lib.mjs'
const g = await open({ w: 320, h: 180, q: 'low' }), r = await g.page.evaluate(async () => { const { massifTop, massifDepth } = await import('/src/world/rock/massif.ts')
  const c = __game.ctx, L = __game.layout, out = []; let n = 0
  for (const i of c.interactables) { const q = i.position; if (i.space !== 'world' || !Number.isFinite(q.x)) continue; n++; const over = massifDepth(q.x, q.y, q.z); if (over > .3) { let t = null; try { t = i.prompt() } catch { /* not now */ } out.push(`${t ?? '(silent now)'} at ${q.toArray().map(v => v.toFixed(1)).join(', ')}: ${over.toFixed(1)} m inside the mountain`) } }
  for (const { r } of __play.sledge.courses) { let deep = 0, m = 0; for (let k = 1; k < r.pts.length; k++) for (let f = 0; f < 1; f += .1) { const x = r.pts[k - 1][0] * (1 - f) + r.pts[k][0] * f, z = r.pts[k - 1][1] * (1 - f) + r.pts[k][1] * f, e = massifTop(x, z) - L.heightAt(x, z); if (e > 1) m += Math.hypot(r.pts[k][0] - r.pts[k - 1][0], r.pts[k][1] - r.pts[k - 1][1]) / 10; deep = Math.max(deep, e) } n++; if (m > 1) out.push(`${r.name}: ${m.toFixed(0)} m of the run under stone, up to ${deep.toFixed(0)} m`) }
  return { n, out }
})
for (const o of r.out) console.log('FAIL', o); console.log(`${r.n} things, ${r.out.length} buried`); await g.close(); process.exit(r.out.length ? 1 : 0)
