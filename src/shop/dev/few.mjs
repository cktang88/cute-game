/* At most three things to do lie on top, N goes round those, and the first day in the garden puts itself away: node src/shop/dev/few.mjs [picture] */
import { open } from '../../../tools/lib.mjs'
import { writeFileSync } from 'node:fs'
const g = await open({ w: 1100, h: 640, q: 'low' }); g.page.on('pageerror', e => { console.log('FAIL ' + e.message); process.exitCode = 1 })
const r = await g.page.evaluate(async pic => { const G = window.__game, c = G.ctx, S = window.__shop.S, out = [], fail = m => out.push('FAIL ' + m), { leads } = await import('/src/core/leads.ts'), real = c.renderer.render; c.renderer.render = () => {}
  c.clock.day = 1; c.clock.hour = 9; G.step(2); out.push('day 1 garden: ' + leads.get('garden').state); if (leads.get('garden').state === 'hidden') fail('gone on the first day')
  S.opening = 3; S.did.push('hail'); c.clock.day = 4; G.step(2); out.push('day 4 garden: ' + leads.get('garden').state); if (leads.get('garden').state !== 'hidden') fail('still there on day four')
  for (const id of ['scent', 'kite', 'moths', 'tune', 'floats']) { S.did.push(`th-${id}@4`); G.step(1) } const f = leads.front().map(l => l.id), n = leads.list().filter(l => l.state === 'open' || l.state === 'new').length; out.push(`${n} open, on top: ${f}`); if (f.length !== 3 || !f.includes('floats') || !f.includes(leads.now.id)) fail('on top: ' + f)
  const key = () => { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyN', key: 'n', bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyN', key: 'n', bubbles: true })); G.step(0.2) }, round = new Set(); for (let i = 0; i < 6; i++) { key(); round.add(leads.now?.id) } out.push('N goes round: ' + [...round]); if (round.size !== 3) fail(`N goes round ${round.size}`)
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyL', key: 'l', bubbles: true })); G.step(1); const env = document.querySelectorAll('.post .env:not(.past)').length, m = document.querySelector('.post-more')?.textContent; out.push(`letters: ${env} shown, "${m}"`); if (env > 4) fail(env + ' in the letters')
  return out }, 1)
for (const l of r) { console.log(l); if (l.startsWith('FAIL')) process.exitCode = 1 } if (process.argv[2]) await g.page.screenshot({ path: '.shots/few.png', timeout: 100000 }); await g.close(); process.exit()
