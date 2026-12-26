/* What tools/sieve.mjs cannot show: whether something comes late while the view moves. The lens goes along a path; at every step the same instant is drawn with and without the sieve (src/world/sieve.ts), which keeps its own memory from step to step as in play.
   node tools/sievemove.mjs [low|medium|high] [path name] . Prints each step where pixels differ, and how much of that is the hidden-by-land rule alone. */
import { open } from './lib.mjs'
const [q = 'low', only] = process.argv.slice(2), g = await open({ w: 640, h: 360, q })
// eye and heading (yaw 0 looks to -z) at t 0..1, how many steps, and how high the eye may already be off the ground
const PATHS = {
  'turn at the door': { n: 40, h: 10, at: t => [-8, 2.2, 71.5, t * 6.283, 0.12] },
  'high jump': { n: 40, h: 14, at: t => [-8, 2 + 34 * t * (1 - t), 74, 3.14 + t * 0.8, 0.15] },
  'jump at the bank': { n: 30, h: 9, at: t => [40, 2 + 30 * t * (1 - t), 52, 3.6, 0.1] },
  'balloon from the village': { n: 90, h: 16, at: t => [92 - 30 * t, 2 + 85 * t, 104 - 60 * t, 3.14 + t * 2.2, 0.25] },
  'the cliff basket': { n: 90, h: 11, at: t => [173, 2 + 60 * t, 548, t * 0.6, 0.1] },
  'the cliff basket, looking inland': { n: 60, h: 11, at: t => [173, 2 + 60 * t, 548, 3.14, 0.1] },
  'run up the downs': { n: 80, h: 17, at: t => [100 + 90 * t, 2, 300 + 140 * t, 2.6, 0.08] },
}
for (const [n, p] of Object.entries(PATHS)) {
  if (only && !n.includes(only)) continue
  const r = await g.page.evaluate(async ([list, hour]) => {
    const G = __game, c = G.ctx, R = c.renderer, T = G.THREE, W = c.spaces.world, { sieve } = await import('/src/world/sieve.ts'), cam = c.cam.camera, cv = document.createElement('canvas'), k = cv.getContext('2d', { willReadFrequently: true }); cv.width = R.domElement.width; cv.height = R.domElement.height
    const [x0, , z0] = list[0]; c.clock.hour = hour; c.player.teleport(x0, z0, 0); G.step(1, 0.1); const y0 = W.groundAt(x0, z0), take = off => { sieve.off = off; c.pipeline.render(c.space.scene, cam, 0); k.drawImage(R.domElement, 0, 0); return k.getImageData(0, 0, cv.width, cv.height).data }
    const out = { bad: [], most: 0, saved: 0, floor: 0, late: 0 }
    for (const [i, [x, y, z, yaw, down]] of list.entries()) {
      G.step(0.05, 0.05); cam.position.set(x, Math.max(y0 + y, W.groundAt(x, z) + 1.2), z); cam.lookAt(x - Math.sin(yaw) * 10, cam.position.y - down * 10, z - Math.cos(yaw) * 10); cam.updateMatrixWorld(true)
      sieve.pixel = 0; const h = take(false); sieve.pixel = 0.7; const b = take(false), s = R.info.render.calls, a = take(true), a2 = take(true), s0 = R.info.render.calls; out.saved += s0 - s
      let late = 0; for (let j = 0; j < a.length; j += 4) if (Math.max(Math.abs(a[j] - h[j]), Math.abs(a[j + 1] - h[j + 1]), Math.abs(a[j + 2] - h[j + 2])) > 8) late++; out.late += late; let d = 0, m = 0, at = 0, f = 0; for (let j = 0; j < a.length; j += 4) { const e = Math.max(Math.abs(a[j] - b[j]), Math.abs(a[j + 1] - b[j + 1]), Math.abs(a[j + 2] - b[j + 2])), e2 = Math.max(Math.abs(a[j] - a2[j]), Math.abs(a[j + 1] - a2[j + 1]), Math.abs(a[j + 2] - a2[j + 2])); if (e > 8) d++; if (e2 > 8) f++; if (e > m) { m = e; at = j / 4 } }
      out.floor = Math.max(out.floor, f); if (d) out.bad.push(`step ${i}: ${d} px, most ${m} at ${at % cv.width},${at / cv.width | 0}`)
    }
    sieve.off = false; return out
  }, [Array.from({ length: p.n }, (_, i) => p.at(i / (p.n - 1))), p.h])
  console.log(`${n}: ${p.n} pictures, ${Math.round(r.saved / p.n)} calls saved each, ${r.bad.length} differ, ${r.late} px of it by things behind the land come late (same drawing twice: at most ${r.floor} px)`); for (const b of r.bad.slice(0, 12)) console.log('   ' + b)
}
await g.close(); process.exit()
