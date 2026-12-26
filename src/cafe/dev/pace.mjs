/* node src/cafe/dev/pace.mjs [coffee|matcha|skip]   how many seconds of play each step takes when it makes itself, the second time with "same again", and when skipped. Nothing is drawn. */
import { open } from '../../../tools/lib.mjs'
const g = await open({ w: 480, h: 300, q: 'low', params: '&cup=96' }), P = g.page
const which = process.argv[2] ?? 'coffee'; P.on('console', m => /^pace/.test(m.text()) && console.log(m.text())); P.on('pageerror', e => console.log(e.message))
console.table(await P.evaluate(async which => {
  const cafe = __game.systems.find(s => s.name === 'cafe'), step = () => cafe.update(__game.ctx, 1 / 40), out = [], nap = n => new Promise(r => setTimeout(r, n)), press = t => { const b = [...document.querySelectorAll('.cf button')].find(b => b.textContent === t); if (!b) throw new Error(`no "${t}" among ` + [...document.querySelectorAll('.cf button')].map(b => b.textContent)); b.click() }
  const cook = async (name, kind, how) => { const drink = kind === 'matcha' ? __cafe.openMatcha(__game.ctx) : __cafe.openCoffee(__game.ctx), c = __cafe.counter; c.blind = true; for (let i = 0; i < 400 && document.querySelector('.cf.wait'); i++) { step(); await nap(20) }
    const row = { drink: name }; let t = 0, done = null; const until = performance.now() + 24000; drink.then(d => { done = d ?? 'none' }); how(press, c)
    for (let i = 0; i < 6000 && !done && performance.now() < until; i++) { const k = document.querySelector('.cf.wait') ? 'wait' : __cafe.where?.() ?? 'all'; step(); if (k === 'wait') { await nap(10); continue } t += 1 / 40; if (!(k in row)) console.log('pace', k, (performance.now() / 1000).toFixed(1)); row[k] = +((row[k] ?? 0) + 1 / 40).toFixed(2); if (i % 4 === 0) await nap(0); how(null, c, i) } row.total = +t.toFixed(1); row.made = done?.art?.name ?? done?.shot?.taste ?? String(!!done); if (!done) c.close(); out.push(row); await nap(300) }
  if (which === 'coffee') await cook('coffee, all by itself', 'coffee', p => p && p('Make the whole cup for me'))
  if (which === 'matcha') await cook('matcha, all by itself', 'matcha', p => p && p('Make the whole cup for me'))
  const skip = (p, c) => { for (const b of document.querySelectorAll('.cf button')) if (['Skip', 'Do this step for me', 'On to the milk', 'On to the glass', 'Pour it', 'Set it down'].includes(b.textContent)) { b.click(); break } }
  if (which === 'skip') await cook('coffee, everything skipped', 'coffee', (p, c) => skip(p, c)); return out }, which))
console.log(g.logs.filter(l => /^(error|pageerror)/.test(l)).join('\n') || 'no errors'); await g.close()
