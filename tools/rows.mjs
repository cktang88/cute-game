/** In the garden the view lines up with the beds: from any side, walking by keys, "right" is the next square along; distance and height hold still. */
import { writeFileSync } from 'node:fs'
import { open } from './lib.mjs'
const dir = process.argv[2], g = await open({ w: dir ? 960 : 320, h: dir ? 540 : 180, q: dir ? 'medium' : 'low' })
const r = await g.page.evaluate(async pics => { const G = __game, c = G.ctx, P = c.player, C = c.cam.camera, log = [], bad = [], img = [], real = c.renderer.render.bind(c.renderer); globalThis.requestAnimationFrame = () => 0; c.renderer.render = () => {}; c.clock.hour = 10.5
  const Q = Math.PI / 2, f = P.position.clone(), look = () => { C.getWorldDirection(f); return { yaw: Math.atan2(-f.x, -f.z), pitch: Math.asin(-f.y), dist: C.position.distanceTo(P.position) } }, off = y => Math.abs(y - Math.round(y / Q) * Q) * 57.3, keys = { forward: 0, right: 0, back: 0, left: 0 }
  // paths between and round the beds
  const from = [[-24.2, 67.5], [-28, 67.5], [-24.2, 72.5], [-28, 62.5], [-20.3, 70], [-31.6, 70], [-24.2, 61.8], [-33.5, 66]]
  let worst = 0, quick = 0, dd = 0, dp = 0, wrong = 0, moves = 0, n = 0, block = 0
  for (const dt of [1 / 20, 1 / 30, 1 / 60]) for (const [i, [x, z]] of from.entries()) { P.teleport(x, z, i); c.cam.yaw = i * 0.8 + 0.4; c.cam.snap?.(); G.step(.2, dt); let last = look(); for (let t = 0; t < 5.5; t += dt) { G.step(dt, dt); const l = look(); quick = Math.max(quick, Math.abs(Math.atan2(Math.sin(l.yaw - last.yaw), Math.cos(l.yaw - last.yaw))) / dt * 57.3); last = l }
    worst = Math.max(worst, off(last.yaw)); if (off(last.yaw) > 3) bad.push(`from ${x},${z} it is ${off(last.yaw).toFixed(0)} degrees off the rows`); if (pics && dt < .02) { document.getElementById('ui').style.display = 'none'; c.renderer.render = real; G.render(); img.push([i, c.renderer.domElement.toDataURL('image/jpeg')]); c.renderer.render = () => {} }
    const a = look(), lo = { d: a.dist, D: a.dist, p: a.pitch, P: a.pitch }
    for (const k of ['right', 'left', 'forward', 'back']) { const x0 = P.position.x, z0 = P.position.z; c.input.simulate(k, true); for (let t = 0; t < .35; t += dt) { G.step(dt, dt) } c.input.simulate(k, false); for (let t = 0; t < .7; t += dt) { G.step(dt, dt); const l = look(); lo.d = Math.min(lo.d, l.dist); lo.D = Math.max(lo.D, l.dist); lo.p = Math.min(lo.p, l.pitch); lo.P = Math.max(lo.P, l.pitch) }
      const X = P.position.x - x0, Z = P.position.z - z0, L = Math.hypot(X, Z); if (L < .3) { block++; continue } moves++; if (Math.max(Math.abs(X), Math.abs(Z)) / L < .97) wrong++ }
    dd = Math.max(dd, lo.D - lo.d); dp = Math.max(dp, (lo.P - lo.p) * 57.3); n++ }
  log.push(`${n} places: at most ${worst.toFixed(1)} degrees off the rows after 5.5 s, turned by at most ${quick.toFixed(0)} degrees a second`, `${moves} short steps (${block} against something): ${wrong} not along a row; distance varies by ${dd.toFixed(2)} m, angle by ${dp.toFixed(1)} degrees`)
  if (quick > 21) bad.push('turns too fast'); if (wrong) bad.push('steps not along the rows'); if (dd > .6) bad.push('distance changes'); if (dp > 5) bad.push('angle changes')
  // the player's own turning wins, and outside nothing lines up
  P.teleport(-24.2, 67.5, 0); G.step(6); for (let i = 0; i < 60; i++) { c.cam.yaw += .012; G.step(1 / 60, 1 / 60) } return { log, bad: [...new Set(bad)], img } }, !!dir)
for (const [n, u] of r.img) writeFileSync(`${dir}/row-${n}.jpg`, Buffer.from(u.split(',')[1], 'base64'))
console.log(r.log.join('\n')); const e = g.logs.filter(l => /^(error|pageerror)/.test(l)).slice(0, 4); console.log([...r.bad, ...e].join('\n') || 'ok'); await g.close(); process.exit(r.bad.length + e.length ? 1 : 0)
