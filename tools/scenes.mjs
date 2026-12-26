/* The six talks after the great repairs and the dance, in the built page with real keys and real reloads:
   nobody takes the keys or the lens unasked, whoever loads finds them again, E listens, and what was heard is not offered twice.
   node tools/scenes.mjs [dist=folder of another build] [nobuild=1] [only=mill]     some minutes */
import { readFileSync } from 'node:fs'
import { launch, make, sleep } from './player.mjs'
const o = Object.fromEntries(process.argv.slice(2).map(a => a.split(/=(.*)/s).slice(0, 2))); if (!o.nobuild) await make()
const AT = { bridge: ['footbridge', 59, 11.8, 10], follow: ['wheel', 53, 88.5, 10], frog: ['fountain', 91, 110.5, 11], mill: ['mill', 109, 176, 11], bell: ['bell', -46, -81, 11], lamps: ['lamps', -6, 81, 19] }, ids = Object.keys(AT).filter(k => !o.only || o.only.split(',').includes(k))
const save = JSON.parse(readFileSync('tools/saves/rich.json', 'utf8')), day = save.clock.day ?? save.clock.d ?? 3
save.valley = Object.fromEntries(['footbridge', 'wheel', 'mill', 'fountain', 'lost', 'lamps', 'bell'].map(k => [k, Math.max(1, Math.floor(day) - 1)])); save.shop.lost = { ...save.shop.lost, home: true, found: true }
save.shop.did = [...save.shop.did.filter(k => !/^w-|^evening$/.test(k)), 'hail', 'w-fb-knot']; save.shop.opening = 3; save.shop.tale = { ...save.shop.tale, done: ['paper', 'key', 'tin'] }
const g = await launch({ look: false, ...o, w: 640, h: 360, save: JSON.stringify(save) }), p = g.page; let bad = 0; const ok = (v, name, x = '') => { if (!v) bad++; console.log(`${v ? 'ok   ' : 'WRONG'} ${name} ${v ? '' : typeof x === 'string' ? x : JSON.stringify(x)}`) }
const start = async () => { await g.begin(); await p.evaluate(() => { const c = __game.ctx, f = c.cam.focus.bind(c.cam); window.__lens = 0; c.cam.focus = v => { if (v) window.__lens++; f(v) } }) }
const st = () => p.evaluate(() => ({ prompt: document.querySelector('.prompt.on')?.textContent ?? '', locks: [...__locks.values()], panel: __game.ctx.ui.openPanel, talk: !!__ui.talk.active, opts: document.querySelectorAll('.dlg.on .opt').length, lens: window.__lens, said: __shop.S.did.filter(k => k.startsWith('w-')), works: __shop.works.state(), busy: __shop.bodies.filter(b => b.busy).map(b => b.v.id + ' ' + b.busy) }))
const go = ([, x, z, h]) => p.evaluate(([x, z, h]) => { const c = __game.ctx; if (c.ui.openPanel) c.ui.close(); c.clock.hour = h; c.player.teleport(x, z, 0); window.__lens = 0 }, [x, z, h])
/** `s` seconds of the game, not of the machine: some come from the other end of the village */
const offered = async (want, s = 75) => { const time = () => p.evaluate(() => __game.ctx.time), t0 = await time(); do { const q = await st(); if (want.test(q.prompt)) return q; await sleep(400) } while (await time() - t0 < s); return null }
const listen = /Listen to/
await start()
for (const id of ids) { await go(AT[id]); const q = await offered(listen); ok(q, `${id}: two stand there and may be listened to`, await st()); if (!q) continue; await sleep(8000); const r = await st(); ok(!r.lens && !r.locks.length && !r.talk, `${id}: nothing starts without a key`, r) }
await g.save(); await g.reload(); await start()
for (const id of ids) {
  await go(AT[id]); ok(await offered(listen), `${id}: there again after loading`, await st())
  await p.keyboard.press('e', { delay: 60 }); await sleep(1500); const m = await st(); ok(m.talk || m.locks.length, `${id}: E listens`, m); if (id === ids[0]) { await g.save(); await g.reload(); await start(); await go(AT[id]); ok(await offered(listen), `${id}: loaded in the middle of it, it is there again`, await st()); await p.keyboard.press('e', { delay: 60 }); await sleep(1200) }
  let n = 0, q; for (; n < 90; n++) { q = await st(); if (!q.talk && !q.locks.length && q.said.includes('w-' + id)) break; await p.keyboard.press('e', { delay: 50 }); await sleep(450) } ok(n < 90, `${id}: ends, and lets go`, q)
}
await g.save(); await g.reload(); await start()
for (const id of ids) { await go(AT[id]); ok(!await offered(listen, 12), `${id}: heard once, not offered again`) }
if (!o.only || o.only.includes('dance')) { // the dance on the green, when all three orders are done
  { const a = JSON.parse(await g.save()); a.shop.tale = { ...a.shop.tale, done: ['paper', 'key', 'tin', 'ring', 'jade', 'osric', 'white', 'circlet'], day: 1 }; await p.evaluate(v => { window.__nosave = true; localStorage.setItem('mosswick-save-1', v) }, JSON.stringify(a)); await g.reload(); await start() }
  const green = [0, 91, 104, 18.7]; await go(green); const q = await offered(/Stay for the dance/, 120); ok(q, 'the dance: may be stayed for', await st())
  if (q) { await sleep(8000); let r = await st(); ok(!r.lens && !r.locks.length, 'the dance: nothing starts without a key', r); await p.keyboard.press('e', { delay: 60 }); await sleep(4000); r = await st(); ok(r.lens || r.locks.length || r.talk, 'the dance: E begins it', r); await g.save(); await g.reload(); await start(); await go(green); ok(await offered(/Stay for the dance/, 120), 'the dance: loaded in the middle, it is there again', await st())
    // stay, one turn with a neighbour, then walk off: that is the end of it
    const stage = () => p.evaluate(() => __shop.ansel.evening.state()), done = () => p.evaluate(() => __shop.S.tale.done.includes('evening')); await p.keyboard.press('e', { delay: 60 }); let n = 0, q = null, turn = false
    for (; n < 200; n++) { q = await stage(); if (q.yours > 0) turn = true; if (turn && q.yours <= 0) break; if (!(q.yours > 0)) await p.keyboard.press('e', { delay: 50 }); await sleep(600) } r = await st(); ok(turn && n < 200 && !r.locks.length, 'the dance: a turn, and the keys are yours again', { r, q })
    await p.evaluate(() => __game.ctx.player.teleport(30, 60, 0)); await sleep(3000); r = await st(); ok(await done() && !r.locks.length && (await stage()).stage === '', 'the dance: whoever walks off has been there', { r, q: await stage() })
    await g.save(); await g.reload(); await start(); await go(green); ok(!await offered(/Stay for the dance/, 40), 'the dance: once') } }
ok(!g.logs.length, 'no errors in the page', g.logs.slice(0, 3)); await g.close(); console.log(`${bad} faults`); process.exit(bad ? 1 : 0)
