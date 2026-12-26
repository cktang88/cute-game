/* node src/bake/dev/tarts.mjs [fruit ...]   the shared tart with fruit that has no picture of its own, laid by the quick way */
import { open } from '../../../tools/lib.mjs'
const l = process.argv.slice(2), g = await open(process.env.BIG ? { w: 1500, h: 940, q: 'medium' } : { w: 960, h: 600, q: 'low' }), P = g.page
for (const f of l.length ? l : ['quince', 'cherry', 'fig', 'walnut']) {
  console.log(f, await P.evaluate(async f => { const c = __game.ctx; if (c.ui.openPanel) c.ui.close(c.ui.openPanel); const { TartStage } = await import('/src/cafe/tart/scene.ts'), { wreath } = await import('/src/cafe/tart/fruit.ts'), { tart, callIt } = await import('/src/cafe/tart/bake.ts'), { openCounter } = await import('/src/cafe/counter.ts'); const k = openCounter(c, 'Tart', () => {}); k.run(tart(f)); for (let i = 0; i < 100 && document.querySelector('.cf.wait'); i++) { __game.step(.05); await new Promise(r => setTimeout(r, 100)) } const b = k.tart; b.rim.fill(1); b.baked = 1; b.cream = 1; b.fruit = f; b.pieces = wreath(f); b.showing = true; b.glaze = 1; k.blind = true; for (let i = 0; i < 40; i++) b.draw(.1, 900, 600, true); k.blind = false; const E = document.querySelector('.cf').getBoundingClientRect(); b.draw(.05, E.width, E.height); window.__hold = k; return callIt(b.pieces, f)[0] }, f))
  await P.screenshot({ path: `.shots/tart-${f}.jpg`, type: 'jpeg', quality: 90, timeout: 60000 })
}
console.log(g.logs.filter(l => /^(error|pageerror)/.test(l)).join('\n').slice(0, 1500) || 'no errors'); await g.close()
