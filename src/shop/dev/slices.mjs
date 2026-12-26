/* Putting something on for the first time must not stop the game: how long is the longest piece of the work, how long does it take in all, and are the old things worn until then? node src/shop/dev/slices.mjs id,id,.. */
import { open } from '../../../tools/lib.mjs'
const ids = (process.argv[2] ?? '').split(',').filter(Boolean), g = await open({ w: 300, h: 200, q: 'medium' }), p = g.page; p.on('pageerror', e => { console.log('FAIL ' + e.message); process.exitCode = 1 })
const out = await p.evaluate(async ids => {
  window.__game.ctx.renderer.render = () => {}; const c = window.__game.ctx, P = c.player, X = await import('/src/shop/jewelry/worn.ts'), W = await import('/src/shop/state.ts'), out = [], on = () => { const s = new Set(); P.object.traverse(o => { if (o.name === 'shop:worn') s.add(o.userData.id) }); return [...s].sort().join() }
  while (X.calm.waiting) X.wearTick(50); X.calm.on = true; let worst = 0
  for (const id of ids) {
    const was = on(); let t = performance.now(); W.wear(c, id); const first = performance.now() - t; if (on() !== was) out.push('FAIL the old things went before the new were ready: ' + was + ' > ' + on())
    const l = []; while (X.calm.waiting) { t = performance.now(); X.wearTick(0); l.push(performance.now() - t) } l.sort((a, b) => b - a); worst = Math.max(worst, l[0] ?? 0); if (on() !== W.wornAll().sort().join()) out.push('FAIL not everything is on: ' + on())
    out.push(`${id.slice(3, 16)}  at once ${first | 0} ms, ${l.length} slices, ${l.reduce((a, x) => a + x, 0) | 0} ms, longest ${l.slice(0, 5).map(x => x | 0).join(' ')}`)
  }
  const n = on(); P.setLook({ ...P.look, hat: 'straw' }); if (X.calm.waiting || on() !== n) out.push('FAIL a hat makes it wait'); W.wear(c, ids[0]); W.wear(c, ''); if (on()) out.push('FAIL not all off'); while (X.calm.waiting) X.wearTick(50); if (on()) out.push('FAIL back again after taking off'); return out
}, ids); console.log(out.join('\n')); if (out.some(l => /^FAIL/.test(l))) process.exitCode = 1; await g.close(); process.exit()
