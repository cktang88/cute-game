/* Developer mode: presses every action of every entry in the panel and fails on any error, wherever it comes from.
   node tools/devtest.mjs [words to match] [--group Shop] [--find "ripe"] [--part 1/3] [--shots dir] [--quick]      (--quick: the first action of each entry only) */
import { createServer } from 'vite'
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')
const arg = k => { const i = process.argv.indexOf('--' + k); return i < 0 ? '' : process.argv[i + 1] ?? '' }, quick = process.argv.includes('--quick'), shots = arg('shots'), [pn, pm] = (arg('part') || '1/1').split('/').map(Number)
const s = await createServer({ logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } }); await s.listen(); const u = `http://127.0.0.1:${s.httpServer.address().port}/`
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 960, height: 540 } }); let bad = 0, heard = []; const words = (process.argv[2] ?? '').startsWith('--') ? '' : (process.argv[2] ?? '').toLowerCase()
const quiet = /^\[dev\]|ReadPixels|GPU stall|AudioContext/; p.on('console', m => { if (m.type() === 'error' && !quiet.test(m.text())) heard.push(m.text().slice(0, 400)) }); p.on('pageerror', e => heard.push(e.message + ' ' + (e.stack ?? '').split('\n')[1]))
await p.addInitScript(() => { localStorage.setItem('mosswick-settings', JSON.stringify({ dev: true })) })
await p.goto(u + '?test=1&q=low'); await p.waitForFunction('window.__ready', null, { timeout: 180000 })
const say = (ok, n, more = '') => { if (!ok) bad++; if (!ok || !/^\w[^>]*>/.test(n)) console.log(ok ? 'ok  ' : 'FAIL', n, more) }
say(await p.evaluate(() => !!window.__dev && !document.querySelector('.title') && !!document.querySelector('[data-id=dev]')), 'the panel is there, and no title in the way')
const n = await p.evaluate(() => { __dev.again.reload = () => { window.__reloads = (window.__reloads ?? 0) + 1 }; __dev.wipe.reload = __dev.again.reload; __dev.show(true); return __dev.all().length })
const first = heard.splice(0); if (first.length) say(false, 'starting', first.join(' | ')); if (shots) mkdirSync(shots, { recursive: true })
const list = (await p.evaluate(() => __dev.all().map((e, i) => ({ i, g: e.group, l: e.label, a: Object.keys(e.actions) })))).filter(e => (!arg('group') || e.g === arg('group')) && (!words || `${e.g} ${e.l}`.toLowerCase().includes(words)) && (!arg('find') || `${e.g} ${e.l}`.toLowerCase().includes(arg('find').toLowerCase()))).filter((_, i) => i % pm === pn - 1); let done = 0
for (const e of list) for (const a of quick ? e.a.slice(0, 1) : e.a) {
  const t = Date.now(), r = await p.evaluate(async ([i, l, a]) => {
    const g = __game, E = __dev.all().find((e, k) => k === i && e.label === l) ?? __dev.all().find(e => e.label === l); g.errors.clear?.(); let ok = null; const T0 = Date.now(); __dev.run(E, a).then(v => { ok = v }); await new Promise(r => setTimeout(r)); while (ok === null && Date.now() - T0 < 20000) { g.step(1 / 15, 1 / 15); await new Promise(r => setTimeout(r, 4)) } ok ??= 'it never came back'; await new Promise(r => setTimeout(r, 30)); g.step(0.6, 1 / 15); const p = g.ctx.player.position, st = (() => { try { return E.state?.() ?? '' } catch (x) { return 'state threw: ' + x.message } })()
    return { ok, why: __dev.errors.get(`${E.group}: ${E.label}`), nan: !Number.isFinite(p.x + p.y + p.z), st, up: [...g.errors] }
  }, [e.i, e.l, a]).catch(x => ({ ok: false, why: 'the page fell over: ' + x.message.slice(0, 200) }))
  done++; if (shots && (e.g === 'Try it')) { await p.evaluate(() => { __game.step(1.5); for (let i = 0; i < 3; i++) { __game.step(0.1); __game.render() } }); await p.waitForTimeout(400); await p.screenshot({ path: `${shots}/${(e.l + '-' + a).replace(/[^\w]+/g, '-').toLowerCase()}.jpg`, type: 'jpeg', quality: 80 }) }
  const h = [...new Set(heard.splice(0))]; say(r.ok === true && !r.nan && !h.length && !/threw/.test(r.st ?? ''), `${e.g} > ${e.l} > ${a}`, [r.why, r.nan && 'the player is nowhere', r.st?.includes('threw') && r.st, ...h].filter(Boolean).join(' | ')); if (Date.now() - t > 9000) console.log('slow', Date.now() - t, 'ms', e.l, a)
}
console.log(`pressed ${done} of the actions of ${list.length} entries (${n} in all), ${bad} failed`); await b.close(); await s.close(); process.exit(bad ? 1 : 0)
