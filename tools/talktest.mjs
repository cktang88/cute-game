/* A key that opened a talk, or hurried it, never answers it; notices wait while somebody speaks. node tools/talktest.mjs */
import { open } from './lib.mjs'
const g = await open({ w: 1100, h: 620, q: 'low' }), p = g.page; let bad = 0
const ok = (v, n, x) => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x ?? '')) }
const run = async s => { for (let t = 0; t < s; t += .05) { await p.evaluate(() => __game.step(.05, .05)); await p.waitForTimeout(50) } }
await p.evaluate(() => { __game.step(1, .05); const c = __game.ctx; if (c.ui.openPanel) c.ui.close(); const P = c.player.position; window.got = []; c.interactables.add({ space: 'world', position: P.clone(), radius: 3, priority: 50, prompt: () => 'Talk', interact() { c.ui.dialogue([{ who: 'Tilly', text: 'Yes.' }], ['First', 'Second']).then(v => got.push(v)) } }); __game.step(.2, .05) })
// E goes down and stays down, repeating as a keyboard does
await p.keyboard.down('e'); for (let i = 0; i < 40; i++) { await run(.05); await p.keyboard.down('e') } ok(await p.evaluate(() => got.length === 0 && !!document.querySelector('.opt')), 'held for three seconds, it answers nothing', await p.evaluate(() => [got, !!document.querySelector('.opt')]))
await p.keyboard.up('e'); await run(.5); await p.keyboard.press('e'); await run(.3); ok(await p.evaluate(() => got[0] === 0), 'let go and pressed again, it does', await p.evaluate(() => got))
// notices
const see = () => p.evaluate(() => [...document.querySelectorAll('.toast')].filter(t => { const c = getComputedStyle(t); return t.offsetParent !== null && c.visibility !== 'hidden' && +c.opacity > .1 }).map(t => t.innerText.replace(/\s+/g, ' ')))
await run(.5); await p.evaluate(() => { const c = __game.ctx; c.ui.dialogue([{ who: 'Tilly', text: 'Listen.' }], ['Yes']); for (const n of ['one', 'two', 'three']) c.ui.toast('Notice ' + n) }); await run(1.5); const during = await see(); ok(!during.length, 'no notice over a talk', during)
await run(6); await p.keyboard.press('1'); await run(1.2); const after = await see(); ok(after.length >= 1, 'they come when it is over, none lost', after)
const err = g.logs.filter(l => /^(error|pageerror)/.test(l)); ok(!err.length, 'no errors', err.slice(0, 3)); await g.close(); process.exit(bad ? 1 : 0)
