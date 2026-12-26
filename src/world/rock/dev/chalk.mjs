/* The white cliffs: drops the hero on the turf at the edge, and walks them from the beach straight at the wall with real keys.   node src/world/rock/dev/chalk.mjs [0|1] */
import { open } from '../../../../tools/lib.mjs'
const part = +(process.argv[2] ?? 0), g = await open({ w: 200, h: 120, q: 'low', params: '&wide' }), P = g.page
await P.evaluate(async () => { const G = __game, { CHALK: C, CHALK_LEN: N } = await import('/src/world/wide/plan.ts'), T = G.THREE, ms = G.ctx.spaces.world.scene.getObjectByName('chalk').children.filter(m => /wall \d$/.test(m.name)), ray = new T.Raycaster(); for (const m of ms) { m.updateMatrixWorld(true); m.material = new T.MeshBasicMaterial({ side: 2 }) }
  const hit = (x, y, z, dx, dy, dz, far) => { ray.set(new T.Vector3(x, y, z), new T.Vector3(dx, dy, dz)); ray.far = far; for (const m of ms) m.layers.set(0); return ray.intersectObjects(ms, false)[0]?.distance ?? Infinity }
  // in the stone: most of what one sees all round is the back of the wall. In a cleft it is the front
  const within = (x, y, z) => { let back = 0, seen = 0; for (let k = 0; k < 16; k++) { const w = k / 16 * 6.283, d = new T.Vector3(Math.cos(w), 0, Math.sin(w)); ray.set(new T.Vector3(x, y, z), d); ray.far = 40; const h = ray.intersectObjects(ms, false)[0]; if (h) { seen++; if (h.face.normal.dot(d) > 0) back++ } } return +(back / Math.max(1, seen)).toFixed(2) }
  window.__ch = { within, N, at: i => { const a = C[i - 2], b = C[i + 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [C[i][0], C[i][1], -(b[1] - a[1]) / l, (b[0] - a[0]) / l] }, hit, top: (x, z) => Math.max(G.layout.heightAt(x, z), 60 - hit(x, 60, z, 0, -1, 0, 80)) } })
const n = await P.evaluate(() => __ch.N); let bad = 0
for (let i = 10 + part * 6; i < n - 8; i += 12) {
  const top = await P.evaluate(i => { const [X, Z, nx, nz] = __ch.at(i), p = __game.ctx.player, r = []; for (const d of [-2.5, 0, 2]) { const x = X + nx * d, z = Z + nz * d; p.teleport(x, z); p.position.y = __ch.top(x, z) + .5; __game.step(.7, 1 / 15); const e = p.position.y - __ch.top(p.position.x, p.position.z); r.push(+e.toFixed(2)) } return r }, i)
  await P.evaluate(i => { const [X, Z, nx, nz] = __ch.at(i), p = __game.ctx.player; p.teleport(X + nx * 13, Z + nz * 13, Math.atan2(-nx, -nz)); __game.step(.3, 1 / 15) }, i)
  await P.keyboard.down('KeyW')
  const w = await P.evaluate(i => { const [X, Z, nx, nz] = __ch.at(i), p = __game.ctx.player.position; __game.step(5, 1 / 15); const q = p.y + .7, x = p.x + nx * 14, z = p.z + nz * 14, h = __ch.hit(x, q, z, -nx, 0, -nz, 40); return { out: +((p.x - X) * nx + (p.z - Z) * nz).toFixed(1), y: +p.y.toFixed(1), gap: +(h - 14).toFixed(2), back: __ch.within(p.x, q, p.z) } }, i)
  await P.keyboard.up('KeyW'); const off = top.some(e => Math.abs(e) > .45) || w.gap < -.35 && w.back > .5 && w.y < 5; // higher up they stand on the Sea Cave's roof
  if (off) bad++; console.log(i, 'turf', top.join(' '), 'beach', JSON.stringify(w), off ? 'BAD' : '')
}
console.log('bad', bad); await g.close(); process.exit(bad ? 1 : 0)
