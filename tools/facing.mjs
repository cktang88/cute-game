// Does the hero ever move backwards? Angle between where it moves and where it faces. Usage: node tools/facing.mjs [url of a served build or dev server]
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 180 } })
p.on('pageerror', e => console.log('ERR', e.message))
await p.goto((process.argv[2] ?? 'http://127.0.0.1:5173/') + '?test&fresh&q=low'); await p.waitForFunction('window.__ready', null, { timeout: 100000 })
console.log(await p.evaluate(() => {
  const g = window.__game, c = g.ctx, P = c.player, key = (k, d) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: k, key: k, bubbles: true })), out = []
  const all = ['KeyW','KeyS','KeyA','KeyD','ShiftLeft','Space'], off = () => all.forEach(k => key(k, 0))
  const run = (name, sec, each) => { let bad = 0, worst = 0, longest = 0, cur = 0, moved = 0; for (let i = 0; i < sec * 30; i++) { each?.(i); const x = P.position.x, z = P.position.z; g.step(1 / 30); const dx = P.position.x - x, dz = P.position.z - z, v = Math.hypot(dx, dz) * 30; moved += v / 30
      if (v > 1) { let d = Math.atan2(dx, dz) - P.yaw; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * 57.3; if (d > 100) { bad++; cur++; longest = Math.max(longest, cur); worst = Math.max(worst, d) } else cur = 0 } else cur = 0 }
    out.push(`${name}: backwards ${(bad / 30).toFixed(2)}s of ${sec}s, longest ${(longest / 30).toFixed(2)}s, worst ${worst.toFixed(0)} deg, moved ${moved.toFixed(1)}m`) }
  const start = () => { off(); P.teleport(60, 96, 0); g.step(0.5) }
  start(); out.push('locked ' + c.input.locked + ' panel ' + c.ui.openPanel)
  key('KeyW', 1); run('forward', 2); off(); key('KeyS', 1); run('then back', 2)
  start(); key('ShiftLeft', 1); run('sprint, W/S flipped each 0.5s', 6, i => { if (i % 15 === 0) { const w = (i / 15) % 2 === 0; key('KeyW', w); key('KeyS', !w) } })
  start(); key('ShiftLeft', 1); run('sprint, A/D flipped each 0.4s', 6, i => { if (i % 12 === 0) { const w = (i / 12) % 2 === 0; key('KeyA', w); key('KeyD', !w) } })
  start(); key('KeyW', 1); run('walking, camera spun', 5, i => { if (i % 20 === 0) c.cam.yaw += Math.PI * 0.95 })
  start(); key('KeyW', 1); run('jumping, reversed in air', 5, i => { key('Space', i % 30 < 4); if (i % 30 === 8) { const w = (i / 30 | 0) % 2 === 0; key('KeyW', w); key('KeyS', !w) } })
  start(); key('KeyW', 1); const T = c.player.position.clone(); run('running from a thing picked every 0.8s', 5, i => { if (i % 24 === 0) { T.set(P.position.x - Math.sin(P.yaw) * .8, P.position.y, P.position.z - Math.cos(P.yaw) * .8); P.act('pluck', T) } })
  start(); key('KeyW', 1); run('watering fixed spot, leaving', 4, i => { if (i === 0) T.copy(P.position).add({ x: 0, y: 0, z: 0.8 }); if (i % 24 === 0) P.act('water', T) })
  start(); run('things 0.1m away, standing', 4, i => { if (i % 30 === 0) { T.set(P.position.x + .1, P.position.y, P.position.z); P.act('pluck', T) } })
  start(); key('KeyS', 1); run('running at the camera', 4)
  off(); return out.join('\n')
})); await b.close()
