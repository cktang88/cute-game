/* Esc leaves a talk that may be left, at once and at any point, and only that. node tools/leavetest.mjs */
import { open } from './lib.mjs'
let bad = 0; const ok = (v, n, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)) }
for (const [w, h, touch] of [[1280, 720, false], [390, 844, true]]) {
  const g = await open({ w, h, q: 'low', touch }), p = g.page, step = s => p.evaluate(s => __game.step(s, 0.05), s), L = [{ who: 'Bettony', text: 'The first line, which is long enough to be interrupted somewhere in the middle of it.' }, { who: 'Bettony', text: 'And a second?' }]
  await step(1); await p.evaluate(() => { const c = __game.ctx; if (c.ui.openPanel) c.ui.close(); __game.step(1, 0.05) })
  const start = (o, ch) => p.evaluate(([L, o, ch]) => { window.__r = 'open'; __game.ctx.ui.dialogue(L, ch, o).then(v => { window.__r = v }) }, [L, o, ch]), st = async () => { await p.waitForTimeout(120); return p.evaluate(() => ({ r: __r, panel: __game.ctx.ui.openPanel, talk: __ui.talk.active, locked: __game.ctx.input.locked })) }, esc = async () => { await p.keyboard.press('Escape'); await step(0.1) }
  const gone = s => s.r === -1 && !s.panel && !s.talk && !s.locked
  await start({ leave: true }, ['Yes', 'No']); await step(0.4); if (!touch) await p.screenshot({ path: '.shots/leave.jpg', type: 'jpeg' }); if (touch) { await p.evaluate(() => __game.render()); await p.locator('.dlg-leave').tap(); await step(0.1) } else await esc(); let s = await st(); ok(gone(s), 'left in the middle of a line', s)
  await start({ leave: true }, ['Yes', 'No']); await step(9); await p.evaluate(() => __ui.talk.advance()); await step(3); ok(await p.evaluate(() => !!document.querySelector('.dlg .opt')), 'the answers are up'); await p.screenshot({ path: `.shots/leave-${w}.jpg`, type: 'jpeg' }); await esc(); s = await st(); ok(gone(s), 'left at the answers', s)
  await start(undefined, ['Yes', 'No']); await step(0.4); ok(await p.evaluate(() => getComputedStyle(document.querySelector('.dlg-leave')).display === 'none'), 'no button where one may not leave'); await esc(); s = await st(); ok(s.r === 'open' && s.talk && !s.panel, 'a talk that may not be left stays', s); await p.waitForTimeout(500); await step(0.5); await p.keyboard.press('2'); await step(0.2); s = await st(); ok(s.r === 1, 'and is answered as before', s)
  await start({ leave: true }, []); await p.evaluate(L => { __game.ctx.ui.dialogue(L).then(() => { window.__q = 1 }) }, L); await step(0.3); await esc(); s = await st(); ok(s.r === -1 && s.talk, 'one waiting behind it begins', s); for (let i = 0; i < 6 && (await st()).talk; i++) await esc(); s = await st(); ok(!s.talk && !s.panel, 'and ends', s)
  await esc(); s = await st(); ok(s.panel === 'pause', 'Esc afterwards opens the pause', s); console.log(g.logs.filter(l => /^(error|pageerror)/.test(l)).slice(0, 3)); await g.close()
}
process.exit(bad ? 1 : 0)
