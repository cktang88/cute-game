// Can every ribbon be followed? From each take-off a hero opens the umbrella and flies to its landing, by way of warm air where the straight line is too long, without a gust. node tools/glides.mjs
import { open } from './lib.mjs'
const { page, close } = await open({ w: 160, h: 90, q: 'low' })
const r = await page.evaluate(async () => {
  const g = __game, c = g.ctx, P = c.player, sp = c.spaces.world, { updrafts } = await import('/src/explore/air.ts'), { found } = await import('/src/explore/state.ts'), { places } = await import('/src/explore/kit.ts'), out = []
  c.clock.hour = 11; const key = (k, d) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: k, key: k === 'Space' ? ' ' : k, bubbles: true }))
  for (const [from, to, via] of [['overlook', 'rock', -1], ['belfry', 'shelf', 1], ['oldmother', 'nest', -1], ['boat', 'cap', 2], ['springs', 'roof', 0]]) {
    const e = places.find(p => p.id === 'edge-' + from), t = places.find(p => p.id === 'aloft-' + to), u = updrafts[via], pole = [...sp.colliders].find(q => q.noClimb && Math.hypot(q.x - e.ox, q.z - e.oz) < .05), way = Math.atan2((u ?? { x: t.ox }).x - e.ox, (u ? u.z : t.oz) - e.oz)
    P.teleport(e.ox, e.oz, way); P.position.set(e.ox + Math.sin(way) * 1.3, pole.y0 + 1.6, e.oz + Math.cos(way) * 1.3); g.step(.05); const y0 = P.position.y; let up = u ? 1 : 0, top = 0, over = 0, s = 0; key('Space', 1); key('KeyW', 1); const log = []
    for (; s < 90; s += 1 / 30) { const q = up === 1 ? u : { x: t.ox, z: t.oz }, dx = q.x - P.position.x, dz = q.z - P.position.z, d = Math.hypot(dx, dz); c.cam.yaw = Math.atan2(-dx, -dz)
      if (up === 1 && d < 2) up = 2, log.push(`at the warm air ${P.position.y.toFixed(1)}`)
      if (up === 2) { if (P.position.y > u.y1 - 5.5 || s > 60) { up = 0; log.push(`left it at ${P.position.y.toFixed(1)}`) } else c.cam.yaw = Math.atan2(-(u.x - P.position.x), -(u.z - P.position.z)) }
if (up === 0) { const v = (P.velocity.x * dx + P.velocity.z * dz) / (d || 1); key('KeyW', d > .3 && v < Math.min(8, Math.sqrt(9 * d) - .6)); if (d < .9 && Math.hypot(P.velocity.x, P.velocity.z) < 2.2) { if (!over) over = P.position.y; key('Space', 0) } else key('Space', 1) }
      g.step(1 / 30); if (s > 1 && P.state !== 'glide' && P.velocity.y === 0) break }
    key('Space', 0); key('KeyW', 0); g.step(.6); const d = Math.hypot(P.position.x - t.ox, P.position.z - t.oz)
    out.push(`${found.has('al-' + to) ? 'ok  ' : 'FAIL'} ${from} > ${to}: from ${y0.toFixed(1)} m, ${log.join(', ')}, over it at ${over.toFixed(1)}, down after ${s.toFixed(0)} s at ${P.position.y.toFixed(1)} m, ${d.toFixed(1)} m from the kite`) }
  return out
}); console.log(r.join('\n')); await close(); process.exit(r.some(l => l.startsWith('FAIL')) ? 1 : 0)
