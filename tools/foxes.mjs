// Ember foxes: asleep by day, three breaths wake one, it comes along, lights every wick it passes, goes back to its ash; up by itself at night.
import { open } from './lib.mjs'
const g = await open({ w: 320, h: 200, q: 'low' })
const out = await g.page.evaluate(async () => {
  const G = __game, c = G.ctx, P = c.player, r = [], ok = (n, v, x = '') => r.push(`${v ? 'ok  ' : 'FAIL'} ${n} ${x}`); globalThis.requestAnimationFrame = () => 0; c.renderer.render = () => {}
  const { createFoxes } = await import('/src/critters/creatures/index.ts'); c.clock.hour = 10; await c.enter('world', -6, 38, 0); G.step(1)
  let night = 0, lit = 0, woke = 0; c.events.on('fox-lit', () => lit++); c.events.on('fox-awake', () => woke++)
  const f = createFoxes(c, { x: -3, z: 44, r: 5, count: 3, awake: () => night }), step = s => { for (let t = 0; t < s; t += 1 / 30) { G.step(1 / 30); f.update(1 / 30) } }, s = f.foxes[0], up = () => f.foxes.filter(q => q.mode !== 'sleep').length
  P.teleport(s.x + .9, s.z, 0); step(5); ok('by day all of them sleep', up() === 0, `${up()} up`)
  s.use.interact(); step(2); ok('one breath only warms it', s.mode === 'sleep' && s.warm > .25, s.warm.toFixed(2)); step(16); ok('left alone it cools again', s.warm < .04, s.warm.toFixed(2))
  for (let i = 0; i < 3; i++) { s.use.interact(); step(1.6) } ok('three breaths wake it, and only it', up() === 1 && s.mode !== 'sleep' && woke === 1 && s.follow); step(4)
  // a walk of twenty metres past four wicks
  const W = [0, 1, 2, 3].map(i => f.wick(P.position.x + 3 + i * 4, P.position.z + (i % 2 ? 1.4 : -1.4))); let far = 0, jump = 0, sunk = 0, nan = 0, px = s.x, pz = s.z
  for (let i = 0; i < 900; i++) { const wait = f.wicks.some(w => !w.lit && w.x < P.position.x + .5), still = wait || P.position.x > W[3].x + 2; P.teleport(P.position.x + (still ? 0 : .08), P.position.z, Math.PI / 2); P.velocity.set(still ? 0 : 2.4, 0, 0); G.step(1 / 30); f.update(1 / 30); far = Math.max(far, Math.hypot(s.x - P.position.x, s.z - P.position.z)); jump = Math.max(jump, Math.hypot(s.x - px, s.z - pz)); px = s.x; pz = s.z; sunk = Math.max(sunk, Math.abs(s.y - c.spaces.world.groundAt(s.x, s.z, s.y + .5))); if (![s.x, s.y, s.z, s.yaw].every(Number.isFinite)) nan++ }
  ok('it lit every wick on the way', f.lit === 4 && lit === 4, `${f.lit} of 4`); ok('it stayed near', far < 7, far.toFixed(1) + ' m'); ok('no leaps', jump < .4, jump.toFixed(2) + ' m a frame'); ok('feet on the ground', sunk < .12, sunk.toFixed(3) + ' m'); ok('all numbers finite', !nan)
  s.use.interact(); ok('stroked, it is glad', s.joy > 0); step(3)
  s.follow = false; step(25); ok('let go by day, it is back in its ash', s.mode === 'sleep' && Math.hypot(s.x - s.bed.x, s.z - s.bed.z) < .3, `${Math.hypot(s.x - s.bed.x, s.z - s.bed.z).toFixed(2)} m`)
  night = 1; step(8); ok('at night all are up', up() === 3); const at = f.foxes.map(q => [q.x, q.z]); let max = 0, off = 0; for (let i = 0; i < 40; i++) { step(1); max = Math.max(max, ...f.foxes.map((q, k) => Math.hypot(q.x - at[k][0], q.z - at[k][1]))); off = Math.max(off, ...f.foxes.map(q => Math.hypot(q.x + 3, q.z - 44))) } ok('they wander', max > 1, max.toFixed(1) + ' m'); ok('and stay at home', off < 9, off.toFixed(1) + ' m')
  night = 0; step(35); ok('in the morning they lie down', up() === 0, `${up()} up`)
  const tri = f.group.children.reduce((a, m) => a + (m.geometry.index ? Math.min(m.geometry.drawRange.count, m.geometry.index.count) / 3 * m.count : 0), 0); ok('triangles for three foxes, all passes', tri < 200000, String(tri))
  const t0 = performance.now(); for (let i = 0; i < 300; i++) f.update(1 / 30); r.push(`     ${((performance.now() - t0) / 300).toFixed(3)} ms a frame`)
  const n = c.interactables.size; f.dispose(); ok('cleared away', c.interactables.size === n - 3); return r })
console.log(out.join('\n')); console.log(g.errors?.length ? g.errors : 'no errors'); await g.close(); process.exit(out.some(l => l.startsWith('FAIL')) ? 1 : 0)
