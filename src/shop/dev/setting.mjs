/* The setting step, frame by frame, at the real bench: node src/shop/dev/setting.mjs NAME id[,id] : one row per piece, seven moments, the fifth and sixth while the light goes over it; and how long each takes by touches and by holding. */
import { open } from '../../../tools/lib.mjs'
import { createRequire } from 'node:module'
const [name = 'SET', ids = ''] = process.argv.slice(2), g = await open({ w: 900, h: 560, q: 'medium' }), p = g.page, rows = []
p.on('pageerror', e => { console.log('FAIL ' + e.message); process.exitCode = 1 })
await p.evaluate(() => { const c = window.__game.ctx; c.renderer.render = () => {}; for (const k of ['quartz', 'moonstone', 'jade', 'amber', 'emerald', 'aquamarine', 'amethyst', 'sunopal', 'pearl']) c.inventory.add(k, 60); for (const k of ['gold', 'silver', 'driftwood']) c.inventory.add(k, 60) })
for (const id of ids.split(',')) {
  const r = await p.evaluate(async id => {
    const c = window.__game.ctx, X = window.__shop, B = await import('/src/shop/jewelry/bench.ts'), J = await import('/src/shop/jewelry/spec.ts'), pc = J.decode(id), T = B.benchTest, last = q => [...document.querySelectorAll(q)].at(-1), box = v => { last('.sb-stage').style.display = v ? '' : 'none' }, tick = d => { X.benchTick(d) }, pics = [], wait = ms => new Promise(r => setTimeout(r, ms))
    if (!X.S.forms.includes(pc.form)) X.S.forms.push(pc.form); X.S.designs.push(`${pc.form}.${pc.design}`); if (!X.S.details.includes(pc.detail)) X.S.details.push(pc.detail); c.ui.close?.(); B.draft(pc); B.openBench(c)
    for (let i = 0; i < 200 && last('.sb-stage').classList.contains('wait'); i++) { tick(0.02); await new Promise(r => setTimeout(r, 100)) }
    const cut = () => { T.start(); for (let i = 0; T.phase === 'cut' && i < 4000; i++) { if (Math.abs(T.aim()) < 0.06) T.tap(); tick(0.02) } }, snap = () => { box(1); tick(0.0001); pics.push(document.querySelector('.sb-canvas').toDataURL('image/jpeg', 0.9)); box(0) }
    box(0); cut(); if (T.phase !== 'set') return { fail: 'phase ' + T.phase }; const n = last('.sb-pips').querySelectorAll('i').length, title = last('.sb-cap .h1').textContent; tick(0.02); snap()
    let t = 0; for (let k = 0; k < n; k++) { T.tap(); for (let i = 0; i < 18; i++) { tick(1 / 60); t += 1 / 60; if (k === 0 && i === 7) snap() } if (k === Math.floor(n / 2) || k === n - 1) snap() }
    while (T.phase === 'set' && t < 30) { tick(1 / 60); t += 1 / 60; if (pics.length === 4 && last('.sb-pips').children.length === 0) { box(1); for (let i = 0; i < 9; i++) { tick(1 / 15); t += 1 / 15; if (i === 4 || i === 8) pics.push(document.querySelector('.sb-canvas').toDataURL('image/jpeg', 0.9)) } box(0) } } for (let i = 0; i < 6; i++) tick(1 / 60); snap()
    // again, held down
    c.ui.close('bench'); await wait(400); B.draft(pc); B.openBench(c); box(0); cut(); let h = 0; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true })); while (T.phase === 'set' && h < 30) { tick(1 / 60); h += 1 / 60 } window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }))
    box(1); c.ui.close('bench'); await wait(400); return { title, n, t, h, end: T.phase, pics }
  }, id)
  if (r.fail || r.end !== 'done') { console.log('FAIL', id.slice(0, 50), r.fail ?? r.end, r.t, r.h); process.exitCode = 1; if (!r.pics) continue }
  console.log(`${id.slice(3, 40)}  ${r.title}: ${r.n} touches, ${r.t.toFixed(1)} s by touches, ${r.h.toFixed(1)} s held`); rows.push(r.pics)
}
// the offer to have it always done, the way back, and "Do it for me"
const offer = await p.evaluate(async id => {
  const c = window.__game.ctx, X = window.__shop, S = X.S, B = await import('/src/shop/jewelry/bench.ts'), J = await import('/src/shop/jewelry/spec.ts'), T = B.benchTest, pc = J.decode(id), out = [], wait = ms => new Promise(r => setTimeout(r, ms)), f = pc.form, btn = t => [...document.querySelectorAll('.sb button')].filter(b => b.textContent.startsWith(t)).at(-1)
  const go = async () => { c.ui.close('bench'); await wait(400); B.draft(pc); B.openBench(c); [...document.querySelectorAll('.sb-stage')].at(-1).style.display = 'none'; T.start(); for (let i = 0; T.phase === 'cut' && i < 4000; i++) { if (Math.abs(T.aim()) < 0.06) T.tap(); X.benchTick(0.02) } if (T.phase !== 'set') out.push('FAIL not at the setting: ' + T.phase) }, end = () => { let t = 0; while (T.phase === 'set' && t < 30) { X.benchTick(1 / 60); t += 1 / 60 } if (T.phase !== 'done') out.push('FAIL it never ends'); return t.toFixed(1) }
  S.byHand = {}; S.helped = []
  for (let k = 0; k < 2; k++) { await go(); if (btn('Always do')) out.push('FAIL offered after ' + k); for (let i = 0; i < 20; i++) { T.tap(); X.benchTick(0.2) } end() } if (S.byHand[f] !== 2) out.push('FAIL counted ' + JSON.stringify(S.byHand))
  await go(); btn('Do it for me')?.click(); out.push('Do it for me: ' + end() + ' s'); if (S.byHand[f] !== 2) out.push('FAIL that was not by hand')
  await go(); const b = btn('Always do'); if (!b) out.push('FAIL no offer after two'); else { out.push('offer: ' + b.textContent); b.click() } end(); if (!S.helped.includes(f)) out.push('FAIL not kept')
  await go(); if (btn('Do it for me') || btn('Always do')) out.push('FAIL still asking'); out.push('always: ' + end() + ' s')
  c.ui.close('bench'); await wait(400); B.draft(pc); B.openBench(c); [...document.querySelectorAll('.sb .tabs button')].find(x => /Setting/.test(x.textContent))?.click(); await wait(50); const back = btn('Set it by hand again'); if (!back) out.push('FAIL no way back'); else { back.click(); if (S.helped.includes(f)) out.push('FAIL still helped') } c.ui.close('bench'); return out
}, ids.split(',')[0]); for (const l of offer) { console.log(l); if (/^FAIL/.test(l)) process.exitCode = 1 }
await p.setContent(`<body style="margin:0;background:#222">${rows.map(r => `<div style="display:flex">${r.map(u => `<img src="${u}" style="width:300px;height:270px;object-fit:cover">`).join('')}</div>`).join('')}`); await p.setViewportSize({ width: 2100, height: 270 * rows.length }); await p.waitForTimeout(400); await p.screenshot({ path: `.shots/${name}.jpg`, type: 'jpeg', quality: 90 }); console.log(`.shots/${name}.jpg`); await g.close?.(); process.exit()
