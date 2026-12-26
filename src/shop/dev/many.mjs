/* Dressed up to the ears: one piece in every place, at random, on every animal, and does any of it run into another piece? node src/shop/dev/many.mjs [rounds] */
import { open } from '../../../tools/lib.mjs'
const g = await open({ w: 300, h: 200, q: 'low' }), p = g.page, rounds = +(process.argv[2] || 6); p.on('pageerror', e => { console.log('FAIL ' + e.message); process.exitCode = 1 })
const all = await p.evaluate(async rounds => {
  window.__game.ctx.renderer.render = () => {}
  const { SPECIES } = await import('/src/critters/species.ts'), { makeCritter } = await import('/src/critters/index.ts'), J = await import('/src/shop/jewelry/spec.ts'), out = []; let h = 11, n = 0, ms = 0; const r = () => (h = (h * 16807) % 2147483647) / 2147483647, of = a => a[Math.floor(r() * a.length)]
  const { DESIGNS } = await import('/src/shop/jewelry/designs.ts')
  for (const sp of SPECIES) { const k = makeCritter({ species: sp, base: '#888888', belly: '#ffffff', accent: '#444444', eyes: '#222222', size: 1, fluff: 0.5 })
    for (let i = 0; i < rounds; i++) { const jewels = J.PLACES.map(at => { const f = of(J.FORMS.filter(f => J.PLACE_OF[f] === at)); return J.encode(J.sample(Math.floor(r() * 9999), of, f, of(DESIGNS[f]).id)) }), t = performance.now(); k.setLook({ species: sp, base: '#888888', belly: '#ffffff', accent: '#444444', eyes: '#222222', size: 1, fluff: 0.5, jewels }); ms = Math.max(ms, performance.now() - t); n++
      const form = new Set(); k.root.traverse(o => { if (o.name === 'shop:worn' && o.userData.touch) form.add(o.userData.touch + ' ' + o.userData.id) }); for (const f of form) out.push(sp + ' ' + f); await new Promise(r => setTimeout(r)) } k.dispose?.() }
  return { out, n, ms }
}, rounds)
const by = {}; for (const l of all.out) { const [sp, n, id] = l.split(' '), [, f] = id.split('_'), k = `${f}.${/_d-([a-z]+)/.exec(id)?.[1]}`, o = by[k] ??= { n: 0, most: 0, on: new Set() }; o.n++; o.most = Math.max(o.most, +n); o.on.add(sp) }
for (const [k, o] of Object.entries(by).sort((a, b) => b[1].most - a[1].most)) console.log(`${k}: ${o.n} times, up to ${o.most} cells, ${[...o.on].join(' ')}`)
console.log(`${all.n} dressings of ${9} pieces, ${all.out.length} pieces still touch another, slowest ${all.ms.toFixed(0)} ms`); process.exit()
