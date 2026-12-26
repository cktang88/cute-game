// Does the hero ever move backwards? Angle between where it moves and where it faces. Usage: node tools/facing.mjs [url of a served build or dev server]
import { createRequire } from 'node:module'; const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 180 } })
p.on('pageerror', e => console.log('ERR', e.message))
await p.goto((process.argv[2] ?? 'http://127.0.0.1:5173/') + '?test&fresh&q=low'); await p.waitForFunction('window.__ready', null, { timeout: 100000 })
const res = await p.evaluate(() => {
  const g = window.__game, c = g.ctx, P = c.player, key = (k, d) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: k, key: k, bubbles: true })), out = []
  const all = ['KeyW','KeyS','KeyA','KeyD','ShiftLeft','Space'], off = () => all.forEach(k => key(k, 0))
  // where the body as drawn points, not where the game thinks it does: they were once opposite
  const face = (o = P.object) => { o.updateMatrixWorld(true); const e = o.matrixWorld.elements; return [Math.atan2(e[8], e[10]), e[5] / Math.hypot(e[4], e[5], e[6])] }
  const run = (name, sec, each) => { let bad = 0, worst = 0, longest = 0, cur = 0, moved = 0; for (let i = 0; i < sec * 30; i++) { each?.(i); const x = P.position.x, z = P.position.z; g.step(1 / 30); const dx = P.position.x - x, dz = P.position.z - z, v = Math.hypot(dx, dz) * 30; moved += v / 30
      if (v > 1) { let d = Math.atan2(dx, dz) - face()[0]; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * 57.3; if (d > 100) { bad++; cur++; longest = Math.max(longest, cur); worst = Math.max(worst, d) } else cur = 0 } else cur = 0 }
    out.push(`${name}: backwards ${(bad / 30).toFixed(2)}s of ${sec}s, longest ${(longest / 30).toFixed(2)}s, worst ${worst.toFixed(0)} deg, moved ${moved.toFixed(1)}m`) }
  const start = () => { off(); P.teleport(60, 96, 0); g.step(0.5) }
  // a new look put on while facing any way (closing the mirror does it) must leave the body upright and pointing where it goes
  { let bad = 0; const turnOf = c.makeCritter(P.look), rigs = [['player', P.object, () => P.setLook({ ...P.look }), y => { P.yaw = y }], ['critter', turnOf.root, () => turnOf.setLook({ ...P.look }), y => { turnOf.root.rotation.y = y }]]
    for (const [, o, dress, turn] of rigs) for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.01; turn(a); dress(); for (let j = 0; j < 8; j++) { const y = j * Math.PI / 4; turn(y); const [f, up] = face(o); if (up < 0.99 || Math.cos(f - y) < 0.99) bad++ } o.rotation.x = 0; if (face(o)[1] < 0.99) bad++ }
    out.push(`dressed facing each way: ${bad ? 'FAIL ' + bad : 'ok'}, body turned wrong ${bad} of 144`) }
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
  const over = () => { off(); P.teleport(60, 96, 0); g.step(.1); P.position.y += 14; g.step(1 / 60, 1 / 60) }, glide = (name, sec, f) => { over(); key('KeyW', 1); key('Space', 1); g.step(.8); out.push('state ' + P.state); run(name, sec, f) }
  glide('gliding, W/S flipped each second', 5, i => { key('Space', 1); if (i % 30 === 0) { const w = (i / 30) % 2 === 1; key('KeyW', w); key('KeyS', !w) } })
  glide('gliding with gusts, A/D flipped', 5, i => { key('Space', 1); key('ShiftLeft', i % 40 < 3); if (i % 24 === 0) { const w = (i / 24) % 2 === 1; key('KeyW', 0); key('KeyA', w); key('KeyD', !w) } })
  off(); P.teleport(44, -46, 0); g.step(1.5); out.push('state ' + P.state); key('KeyW', 1); run('swimming, W/S flipped each second', 6, i => { if (i % 30 === 0) { const w = (i / 30) % 2 === 0; key('KeyW', w); key('KeyS', !w) } })
  start(); key('ShiftLeft', 1); key('KeyW', 1); { const s = g.step; run('sprint at 20 frames a second', 4, i => { if (i % 15 === 0) { const w = (i / 15) % 2 === 0; key('KeyW', w); key('KeyS', !w) } if (i % 2) s(1 / 20, 1 / 20) }) }
  // the feet on the ground must sweep back under the body, or it looks like a moonwalk: where the lower foot goes, against the way the body goes
  start(); for (const [n, sh] of [['walk', 0], ['run', 1]]) { off(); g.step(.4); key('ShiftLeft', sh); key('KeyW', 1); g.step(1); const f = ['footL', 'footR'].map(b => { let q; P.object.traverse(o => { if (o.name === b) q = o }); return q }); if (!f[0] || !f[1]) { out.push('feet: no bones by name'); break } let ok = 0, bad = 0, last = null; for (let i = 0; i < 60; i++) { g.step(1 / 60, 1 / 60); P.object.updateMatrixWorld(true); const s = Math.sin(P.yaw), c = Math.cos(P.yaw), e = f.map(b => { const m = b.matrixWorld.elements; return [m[13], (m[12] - P.position.x) * s + (m[14] - P.position.z) * c] }), k = e[0][0] < e[1][0] ? 0 : 1; if (last && last.k === k && Math.abs(e[0][0] - e[1][0]) > .03) e[k][1] < last.z ? ok++ : bad++; last = { k, z: e[k][1] } } out.push(`${n}: grounded foot sweeps back ${ok}, forward ${bad}`); if (bad > ok * .25) out.push('FAIL moonwalk') }
  // sitting: from all round a seat, on from the front, body the right way, off forwards
  { const V = P.position.constructor, X = 60, Z = 96, Y = c.space.groundAt(X, Z) + .45, yaw = .7; let worst = 0, jump = 0; for (let k = 0; k < 8; k++) { off(); const a = k * Math.PI / 4; P.teleport(X + Math.sin(a) * 1.3, Z + Math.cos(a) * 1.3, a + Math.PI); g.step(.2); P.sit(new V(X, Y, Z), yaw); let x = P.position.x, z = P.position.z; for (let i = 0; i < 150; i++) { g.step(1 / 60, 1 / 60); jump = Math.max(jump, Math.hypot(P.position.x - x, P.position.z - z)); x = P.position.x; z = P.position.z } let d = Math.abs(Math.atan2(Math.sin(P.yaw - yaw), Math.cos(P.yaw - yaw))) * 57.3; worst = Math.max(worst, d, Math.hypot(x - X, z - Z) * 100) } key('KeyW', 1); g.step(.6); const fwd = (P.position.x - X) * Math.sin(yaw) + (P.position.z - Z) * Math.cos(yaw); off(); out.push(`sitting from 8 sides: worst error ${worst.toFixed(1)} (deg or cm), biggest step in 1/60 s ${jump.toFixed(3)} m; getting up went ${fwd.toFixed(2)} m forwards, state ${P.state}`); if (worst > 5 || jump > .09) out.push('FAIL sitting') }
  off(); return out.join('\n')
}); console.log(res); await b.close(); const long = [...res.matchAll(/longest ([\d.]+)s/g)].some(m => +m[1] > .15); if (long || /FAIL/.test(res)) { console.log('FAILED'); process.exit(1) }
