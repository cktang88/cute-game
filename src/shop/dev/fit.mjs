/* Does anything float on anybody? Every design on every animal, measured on the posed skin: node src/shop/dev/fit.mjs [--form ring] [--on fox,owl] [--ids a,b] [--top 40]. Exits 1 on a fault. */
import { createServer } from 'vite'
import { createRequire } from 'node:module'
const pw = createRequire('/opt/node22/lib/node_modules/')('playwright'), arg = k => { const i = process.argv.indexOf('--' + k); return i < 0 ? '' : process.argv[i + 1] }, t0 = Date.now()
const s = await createServer({ logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } }); await s.listen()
const b = await pw.chromium.launch(), on = arg('on') ? arg('on').split(',') : 'redpanda,fox,bunny,otter,hedgehog,badger,mouse,squirrel,frog,owl,deer,cat'.split(','), all = []; let n = 0
const one = async sp => { const p = await b.newPage(); p.on('pageerror', e => { console.log(sp, e.message); process.exit(1) }); await p.goto(`http://127.0.0.1:${s.httpServer.address().port}/src/shop/dev/fit.html?on=${sp}&form=${arg('form')}${arg('ids') ? '&ids=' + arg('ids') : ''}`, { waitUntil: 'commit' }); await p.waitForFunction('window.__ready===true', null, { timeout: 900000 }); const r = await p.evaluate('window.__fit'); n += r.n; all.push(...r.faults); await p.close() }
await Promise.all([0, 1, 2].map(async () => { while (on.length) await one(on.shift()) })); await b.close(); await s.close()
const by = new Map(); for (const f of all) { const k = `${f.id.split('_')[1]}.${/_d-([a-z]+)/.exec(f.id)?.[1]} | ${f.what.replace(/^\d+ of \d+/, 'some')}`, o = by.get(k) ?? { on: new Set(), by: 0, id: '' }; o.on.add(f.sp); if (f.by >= o.by) { o.by = f.by; o.id = f.id } by.set(k, o) }
for (const [k, o] of [...by].sort((a, b) => b[1].on.size - a[1].on.size).slice(0, +(arg('top') || 60))) console.log(`${k}  worst ${o.by}  on ${[...o.on].join(' ')}`)
console.log(`${n} dressings, ${new Set(all.map(f => f.sp + f.id)).size} with faults, ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(all.length ? 1 : 0)
