/* node src/cafe/dev/wand.mjs [shots]   does the steam wand go through the steel? Measures, in every frame from the bottle to the two taps, how much room there is between the wand and the jug's wall (jug units, less than 0 is through it); with shots, a close picture every so often in .shots/wand-*.jpg */
import { open } from '../../../tools/lib.mjs'; import { mkdirSync } from 'node:fs'; mkdirSync('.shots', { recursive: true })
const shots = process.argv[2] === 'shots', g = await open({ w: 1000, h: 680, q: shots ? 'medium' : 'low', params: '&cup=192' }), P = g.page; let n = 0
await P.exposeFunction('shoot', async () => { await P.screenshot({ path: `.shots/wand-${String(n++).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 90, timeout: 60000 }) })
const R = await P.evaluate(async shots => {
  const T = await import('/@id/three'), nap = n => new Promise(r => setTimeout(r, n)), out = []; void __cafe.openMilk(__game.ctx)
  for (const round of ['first', 'second', 'low paw', 'high paw', 'by itself']) {
    if (round !== 'first') { [...document.querySelectorAll('.cf button')].find(b => b.textContent === 'Fresh milk').click() }
    let worst = 9, at = '', shown = -1
    for (let i = 0; i < 900; i++) { const c = __cafe.counter; if (document.querySelector('.cf.wait')) { c.blind = true; __game.step(1 / 30, 1 / 30); await nap(15); i--; continue }
      const b = c.bar, st = __cafe.steam, t = i / 30, say = document.querySelector('.cf .words')?.innerText ?? ''; if (round === 'by itself' && i === 1) [...document.querySelectorAll('.cf button')].find(b => b.textContent === 'Do this step for me').click()
      c.hand.x = 0; c.hand.y = round === 'low paw' ? Math.max(-1, -t) : round === 'high paw' ? Math.min(1, t) : 0; c.hand.down = round !== 'by itself' && st.phase === 'steam' && i % 200 > 8 && !/^Let go/.test(say) && !st.over
      const see = shots && round === 'first' && t > shown + .45; if (see) shown = t; c.blind = !see; __game.step(1 / 30, 1 / 30); if (see) await shoot()
      const j = b.jug, w = b.wand; if (!j.visible) continue; j.updateMatrixWorld(true); w.updateMatrixWorld(true); const steel = j.children[0], ray = new T.Raycaster(), inv = j.matrixWorld.clone().invert(); steel.material.side = 2
      // along the wand: the pipe, the grip round it, the tip
      for (let k = 0; k <= 60; k++) { const L = 1.35 + .6, u = k / 60 * L, low = u < 1.35, y = low ? u - 1.35 : u - 1.35 - 1.05, r = u < .27 ? .09 : u > 1.14 ? .105 : .06, p = new T.Vector3(0, y, 0).applyMatrix4((low ? w.children.find(o => o.type === 'Group') : w).matrixWorld), q = p.clone().applyMatrix4(inv); if (q.y < 0.02 || q.y > 1.98) continue
        const a = new T.Vector3(0, q.y, 0), d = q.clone().sub(a), l = d.length(); if (l < 1e-3) continue; ray.set(a.clone().applyMatrix4(j.matrixWorld), d.clone().normalize().transformDirection(j.matrixWorld)); const hit = ray.intersectObject(steel, false)[0]; if (!hit) continue; const wall = hit.distance / j.scale.x, room = wall - l - r / j.scale.x; if (Math.abs(l - wall) > .9) { /* right outside, not near */ if (l > wall) continue } if (l - r / j.scale.x > wall + .05) continue
        if (room < worst) { worst = room; at = `${t.toFixed(2)} s, ${st.phase}${st.over ? ' over' : ''}, jug height ${q.y.toFixed(2)}, wand part ${y.toFixed(2)}` } }
      if (st.over && i % 200 > 60) { let u = 0; while (u++ < 40) { c.blind = true; __game.step(1 / 30, 1 / 30) } break } if (i % 10 === 0) await nap(0) }
    out.push([round, +worst.toFixed(3), at]) }
  return out }, shots)
for (const r of R) console.log(r[1] > 0 ? 'pass' : 'FAIL', ...r); console.log(g.logs.filter(l => /^(error|pageerror)/.test(l)).join('\n') || 'no errors'); await g.close()
