// node src/world/dev/prints.mjs : prints stay while the window travels, are gone once it has left them, cost nothing on grass, and the tide wipes them.
import assert from 'node:assert/strict'
import { open } from '../../../tools/lib.mjs'
const g = await open({ w: 480, h: 270, q: 'medium', params: '&wide=all' })
const r = await g.page.evaluate(async () => {
  const G = __game, c = G.ctx, P = await import('/src/world/prints.ts'), T = await import('/src/world/trample.ts'), W = await import('/src/world/wide/ground.ts'), out = {}, go = (x, z) => { c.player.teleport(x, z, 0); G.step(0.1) }
  let x0 = 0, z0 = 0; for (let x = -240; x < 420 && !x0; x += 5) for (let z = 540; z < 640; z += 3) if (P.softAt(x, z) > 0.8 && P.softAt(x + 20, z) > 0.8 && W.wideHeight(x, z) > 0.5 && c.space.waterAt(x, z) < -99) { x0 = x; z0 = z; break }
  const read = (x = x0, z = z0) => +P.readPrint(c, x, z).toFixed(2); out.at = [x0, z0]; go(x0 + 2, z0)
  T.press('body', x0, z0, 0, 1, 1); G.step(0.1); out.fresh = read(); go(x0 + 26, z0 + 2); out.kept = read(); go(x0 + 27, z0 + 27); out.corner = read(); go(x0 + 70, z0); go(x0 + 2, z0); out.left = read()
  T.press('body', x0, z0, 0, 1, 1); G.step(0.1); out.again = read(); G.step(20); out.later = read()
  let gx = 0, gz = 0; for (let x = 100; x < 200 && !gx; x += 5) for (let z = 380; z < 500; z += 5) if (P.softAt(x, z) < 0.1) { gx = x; gz = z; break } go(gx, gz); T.press('body', gx, gz, 0, 1, 1); G.step(0.1); out.grass = read(gx, gz)
  // low on the beach: pressed while bare, wiped when the sea is back
  W.tide.level = -1.3; let lz = z0; while (W.wideHeight(x0, lz) > -0.25 && lz < 700) lz++; go(x0, lz); T.press('body', x0, lz, 0, 1, 1); G.step(0.1); out.low = [W.wideHeight(x0, lz).toFixed(2), P.softAt(x0, lz), read(x0, lz)]; W.tide.level = 0; for (let i = 0; i < 100; i++) G.step(0.1); out.wiped = read(x0, lz)
  return out
}); console.log(JSON.stringify(r)); await g.close()
assert(r.fresh > 0.8 && r.kept > 0.75 && r.corner > 0.75, 'a print does not stay'); assert.equal(r.left, 0); assert(r.again > 0.8 && r.later > 0.7, 'it fills too fast'); assert.equal(r.grass, 0); assert(r.low[2] > 0.5 && r.wiped === 0, 'the tide does not wipe'); console.log('ok')
