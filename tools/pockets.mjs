/** Every spot of the house (or a square of the valley: world x z half) where one can stand: nobody is held there for long, and no step is a leap. node tools/pockets.mjs part/of [world x z half] */
import { open } from './lib.mjs'
const [part, of] = (process.argv[2] ?? '0/1').split('/').map(Number), w = process.argv[3] === 'world' ? process.argv.slice(4).map(Number) : null, g = await open({ w: 320, h: 180, q: 'low' })
const r = await g.page.evaluate(async ([part, of, w]) => {
  const G = __game, c = G.ctx, P = c.player, bad = [], H = 1 / 30; let n = 0, k = 0; globalThis.requestAnimationFrame = () => 0; c.renderer.render = () => {}; const end = performance.now() + 85e3
  if (!w) { void c.enter('house', 0, 3, Math.PI); for (let i = 0; i < 90; i++) { G.step(1 / 30); if (i % 15 === 0) await new Promise(r => setTimeout(r, 20)) } if (c.ui.openPanel) c.ui.close(); G.step(.3) }
  const sp = c.space, [cx, cz, hw] = w ?? [0, 0, 14], spots = []; for (let x = cx - hw; x <= cx + hw; x += .4) for (let z = cz - hw; z <= cz + hw; z += .4) if (Number.isFinite(sp.groundAt(x, z, 1)) && k++ % of === part) spots.push([x, z])
  for (let i = spots.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [spots[i], spots[j]] = [spots[j], spots[i]] }
  for (const [x, z] of spots) { if (performance.now() > end) break; n++; let best = 0, worst = 0, at = ''
    for (let q = 0; q < 4 && best < 1; q++) { P.teleport(x, z, 0); P.tick(H); const a = P.position.clone(), l = a.clone(); c.cam.yaw = q * Math.PI / 2 + .3; c.input.simulate('forward', true)
      for (let i = 0; i < 60; i++) { P.tick(H); const d = Math.hypot(P.position.x - l.x, P.position.z - l.z); if (d > worst) { worst = d; at = P.position.toArray().map(v => v.toFixed(1)) } l.copy(P.position); best = Math.max(best, Math.hypot(P.position.x - a.x, P.position.z - a.z)) } c.input.simulate('forward', false) }
    for (let q = 0; q < 8 && best < .7; q++) { P.teleport(x, z, 0); P.tick(H); const a = P.position.clone(); c.cam.yaw = q * Math.PI / 4; c.input.simulate('forward', true); for (let i = 0; i < 90; i++) { P.tick(H); best = Math.max(best, Math.hypot(P.position.x - a.x, P.position.z - a.z)) } c.input.simulate('forward', false) }
    if (best < .7) bad.push(`held at ${x.toFixed(1)},${z.toFixed(1)}: ${best.toFixed(2)} m in 3 s, whichever way`); if (worst > .5) bad.push(`leap of ${worst.toFixed(2)} m from ${x.toFixed(1)},${z.toFixed(1)} at ${at}`) }
  return [n, spots.length, bad] }, [part, of, w])
console.log(r[2].slice(0, +(process.env.ALL ?? 24)).join('\n')); console.log(`${r[0]} of ${r[1]} spots, ${r[2].length} bad`); await g.close(); process.exit(r[2].length ? 1 : 0)
