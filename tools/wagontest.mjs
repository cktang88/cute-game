/* The wagon, broken on purpose, with real keys on the normal page: node tools/wagontest.mjs [save.json] [bells|ride|late|air|busy] . Without a part, all of them, two at a time, about four minutes. */
import { readFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { launch, make, sleep } from './player.mjs'
const PARTS = ['bells', 'ride', 'late', 'air', 'busy'], part = process.argv.slice(2).find(a => PARTS.includes(a)), file = process.argv.slice(2).find(a => a.endsWith('.json'))
if (!part) { await make(); const t0 = Date.now(), c = [], left = [...PARTS], run = q => new Promise(r => { let t = ''; const k = spawn(process.execPath, [import.meta.filename, ...(file ? [file] : []), q]); k.stdout.on('data', d => { t += d }); k.stderr.on('data', d => { t += d }); k.on('close', v => { console.log(`-- ${q}, ${((Date.now() - t0) / 1000).toFixed(0)} s\n${t.trim()}`); r(v) }) })
  await Promise.all([0, 1].map(async () => { while (left.length) c.push(await run(left.shift())) })) // two at a time: each takes up to 4 GB with software drawing
  process.exit(c.some(Boolean) ? 1 : 0) }
let bad = 0, s; const ok = (v, n, x = '') => { if (!v) bad++; console.log((v ? 'ok    ' : 'WRONG ') + n + (x === '' ? '' : '  ' + (typeof x === 'string' ? x : JSON.stringify(x)))) }
const g = await launch({ look: false, w: 640, h: 360, save: file ? readFileSync(file, 'utf8') : null }), p = g.page
const ev = (f, a) => p.evaluate(f, a), key = async k => { await p.keyboard.press(k, { delay: 60 }); await sleep(260) }
const st = () => ev(() => { const c = __game.ctx, { w } = __travel, q = c.player.position; return { mode: w.mode, at: w.at?.id, to: w.to?.id, aboard: w.aboard, petals: c.inventory.petals, panel: c.ui.openPanel, carried: !!c.player.carried, locked: c.input.locked, space: c.space.id, x: q.x, y: q.y, z: q.z, ground: c.space.groundAt(q.x, q.z, q.y + 0.6), hour: c.clock.hour, focus: !!c.cam.focused } })
const until = async (f, sec = 6) => { for (let t = 0; t < sec; t += 0.1) { if (await ev(f)) return true; await sleep(100) } return false }
/** faster than life */ const step = s => ev(s => __game.step(s, s > 8 ? 1 / 12 : 1 / 30), s)
const come = async () => { for (let i = 0; i < 12 && (await st()).mode === 'come'; i++) await step(4) }
/** somebody has something to say: hear them out */ const listen = async () => { for (let i = 0; i < 60; i++) { if (!await ev(() => { const c = __game.ctx; if (c.input.locked && __ui.talk.active) { const o = document.querySelector('.dlg.on .opt'); if (o) o.click(); return true } return c.input.locked && !c.ui.openPanel })) return; await key('e') } }
const set = (h, petals) => ev(([h, n]) => { const c = __game.ctx; c.clock.hour = h; if (n != null) c.inventory.petals = n; c.ui.close?.(); }, [h, petals])
/** beside the post, facing it, then E */ const ring = async i => { await ev(i => { const c = __game.ctx, T = __travel, s = T.stops[i], k = 0.55; c.player.teleport(s.px + (s.px - s.x) * k, s.pz + (s.pz - s.z) * k, Math.atan2(s.x - s.px, s.z - s.pz)); T.w.mode = 'away'; T.w.at = T.w.to = null }, i); await step(0.4); await listen(); await sleep(150); await key('e') }
const board = async () => { await ev(() => { const c = __game.ctx, w = __travel.w, a = w.yaw + Math.PI / 2; c.player.teleport(w.x + Math.sin(a) * 1.9, w.z + Math.cos(a) * 1.9, a + Math.PI) }); await step(0.3); await listen(); await sleep(120); for (let i = 0; i < 3 && !(await st()).aboard; i++) await key('e'); await until(() => __travel.w.mode === 'seated' && __game.ctx.ui.openPanel === 'wagon', 5) }
const ride = async (i, id = 'lavender') => { await ring(i); await come(); await board(); await ev(id => { const w = { lavender: 'Lavender', village: 'Village', home: 'Take me home' }[id]; [...document.querySelectorAll('.wagon-to button')].find(b => b.textContent.toLowerCase().includes(w.toLowerCase()))?.click() }, id); const y = await until(() => __travel.w.mode === 'ride', 4); await sleep(900); return y }
const feet = async n => { const s = await st(); ok(!s.aboard && !s.carried && !s.locked && Math.abs(s.y - s.ground) < 0.4, n + ': on the ground and free', s); return s }

await g.begin()
if (file) { await ev(() => { const S = __shop.S; if (!S.did.includes('hail')) S.did.push('hail'); __game.ctx.player.teleport(77, 101, 0) }); await step(6); await listen(); await step(6); await listen() }
// the opening is somebody else's test: the mirror, the choice of a house, and Dorrit
if (!file) { await until(() => __game.ctx.ui.openPanel === 'mirror', 12); await ev(() => { const S = __shop.S; if (!S.did.includes('hail')) S.did.push('hail') }); for (let i = 0; i < 20; i++) { await ev(() => { const c = __game.ctx; if (c.ui.openPanel) c.ui.close() }); await sleep(300) } }
await set(10, 100); const N = await ev(() => __travel.stops.length)
if (part === 'bells') {
for (let i = 0; i < N; i++) { await set(10); await ring(i); const a = await st(); await come(); const b = await st(), id = await ev(i => __travel.stops[i].id, i); if (a.mode !== 'come' || b.mode !== 'wait' || b.at !== id) ok(false, `bell ${id}`, { a: a.mode, b: b.mode, at: b.at }) } ok(true, `rang ${N} bells`)
// choosing nothing
await ring(0); await come(); await board(); ok((await st()).panel === 'wagon', 'the list opens'); await key('Escape'); ok((await st()).mode === 'seated', 'Esc closes the list, still seated', (await st()).mode); await key('f'); await step(2); await feet('not going after all')
}
if (part === 'ride') {
// pause on the way, and getting off early
await set(10, 100); ok(await ride(0), 'off to the lavender'); s = await st(); const fare = 100 - s.petals; ok(fare > 0, 'paid', fare); await key('Escape'); ok(!!(await st()).panel, 'Esc on the way opens the pause page', (await st()).panel); await key('Escape'); ok(!(await st()).panel && (await st()).mode === 'ride', 'and again goes on'); await step(3)
for (const [k, n] of [['m', 'map'], ['i', 'bag'], ['j', 'journal']]) { await key(k); const a = await st(); await key('Escape'); const b = await st(); ok(b.mode === 'ride' && !b.panel, `${n} on the way (${a.panel})`, b.panel ?? '') }
// reload on the way
const before = (await st()).petals; await ev(() => __game.ctx.save.write()); await g.reload(); await g.begin(); s = await feet('reload on the way'); ok(s.petals === before + fare, 'the fare is back after a reload', { had: before, fare, now: s.petals })
// hold B on the way
await set(10, 100); ok(await ride(0), 'off again'); await step(4); await p.keyboard.down('b'); await sleep(1700); await p.keyboard.up('b'); await until(() => !__game.ctx.input.locked && !__travel.w.aboard, 6); await sleep(1500); s = await feet('hold B on the way'); ok(Math.hypot(s.x + 8, s.z - 69.5) < 8, 'at the front door', [s.x, s.z]); ok(s.petals > 85, 'most of the fare is back', s.petals)
}
if (part === 'late') {
// doze, late: past closing time and past midnight
await set(22.9, 100); ok(await ride(0), 'a last ride before eleven'); await step(1); await key('e'); await until(() => __travel.w.mode !== 'ride', 5); await step(4); s = await feet('dozed to the lavender past closing'); ok(Math.hypot(s.x - (await ev(() => __travel.stops.find(q => q.id === 'lavender').x)), s.z - (await ev(() => __travel.stops.find(q => q.id === 'lavender').z))) < 8, 'and is there')
await set(2); await ring(0); s = await st(); ok(s.mode === 'away', 'at two at night nobody comes', s.mode)
// into the house while it is on its way
await set(12); await ring(0); await ev(() => { void __game.ctx.enter('house', 0, 2, 0) }); await until(() => __game.ctx.space.id === 'house', 5); await sleep(900); /* the first time, the choice of a house */ await ev(() => { const c = __game.ctx; if (c.ui.openPanel) c.ui.close() }); await step(40); ok((await st()).space === 'house', 'indoors while it comes', (await st()).mode); await ev(() => { void __game.ctx.enter('world', -8, 69.5, 0) }); await until(() => __game.ctx.space.id === 'world' && !__game.ctx.input.locked, 5); await step(1); await feet('out again')
// nothing in the purse
await set(12, 0); await ev(() => { const v = __game.ctx.inventory; for (const i of v.all()) if (__game.ctx.items.get(i.id).category === 'flower') v.remove(i.id, i.n) }); ok(await ride(0, 'village'), 'without petals or a flower it takes you too'); ok((await st()).petals === 0, 'and owes nothing', (await st()).petals); await key('e'); await until(() => __travel.w.mode !== 'ride', 5); await step(4); await feet('in the village')
// the market barrow
const B = f => ev(async f => { const T = __travel; T.w.mode = 'away'; const a = T.fetchBarrow(true); if (f) __game.step(45, 1 / 12); return { a, mode: T.w.mode, at: T.w.at?.id, spot: T.barrowSpot() } }, f)
await set(18); s = await B(true); ok(s.a && s.at === 'home' && s.spot, 'comes for the barrow', s); await step(200); ok((await st()).at === 'home', 'and stands there'); await ev(() => __travel.fetchBarrow(false)); await set(3); s = await B(false); ok(!s.a, 'not at three at night')
}
if (part === 'air') {
const place = async t => { await key('m'); await until(() => __game.ctx.ui.openPanel === 'map', 3); await sleep(300); await p.evaluate(() => [...document.querySelectorAll('button')].find(b => b.offsetParent && /Go to a place I know/.test(b.textContent))?.click()); await sleep(300); await p.evaluate(t => [...document.querySelectorAll('[data-list=places] button')].find(b => b.textContent.includes(t))?.click(), t); await sleep(300); const y = await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => b.offsetParent && /Go there now/.test(b.textContent)); b?.click(); return !!b }); await until(() => !__game.ctx.input.locked && !__game.ctx.ui.openPanel, 8); await sleep(1500); return y }
await ev(() => { __travel.places.add('lavender') })
await set(11, 100); ok(await ride(0), 'in the wagon'); await step(3); ok(await place('Lavender'), 'a place chosen on the map on the way'); s = await feet('gone from the wagon by the map'); ok(await ev(() => { const c = __game.ctx, q = __travel.stops.find(s => s.id === 'lavender'); return Math.hypot(c.player.position.x - q.x, c.player.position.z - q.z) < 45 }), 'and is there', [s.x, s.z]); ok(s.petals > 85, 'with most of the fare', s.petals)
const up = async () => { await ev(() => { const b = __play.balloon, D = b.D, c = __game.ctx; Object.assign(b.S, { mode: 'moored', x: D.x, y: D.y, z: D.z, vx: 0, vy: 0, vz: 0, aboard: false }); c.player.teleport(D.x, D.z + 2.2, Math.PI) }); await step(0.4); await sleep(150); await key('e'); await step(14); return ev(() => __play.balloon.S.aboard && __play.balloon.S.mode) }
ok(await up() === 'fly', 'up in the balloon'); await key('Escape'); await key('Escape'); ok(await ev(() => __play.balloon.S.mode) === 'fly', 'Esc twice, still flying'); await key('e'); await until(() => __game.ctx.ui.openPanel === 'balloon', 3); await p.evaluate(() => [...document.querySelectorAll('button')].find(b => /Take me home/.test(b.textContent))?.click()); await sleep(300); await step(1); await key('e'); await sleep(900); await step(30); s = await feet('the balloon home'); ok(Math.hypot(s.x + 14, s.z - 72) < 32, 'near the house', [s.x, s.z])
await up(); await p.keyboard.down('b'); await sleep(1700); await p.keyboard.up('b'); await until(() => !__play.balloon.S.aboard && !__game.ctx.input.locked, 6); await sleep(1500); await feet('hold B in the balloon')
await up(); await place('Lavender'); await feet('gone from the balloon by the map')
await up(); await ev(() => __game.ctx.save.write()); await g.reload(); await g.begin(); await step(1); await feet('reload in the balloon')
}
if (part === 'busy') {
// in the middle of a talk when it comes: beside the bell, somebody who has something to say
await set(11, 100); await ring(0); const who = await ev(() => { const c = __game.ctx, T = __travel, q = T.stops[0], b = __shop.bodies.filter(b => !b.inside && !b.busy).sort((a, b) => Math.hypot(a.pos.x - q.px, a.pos.z - q.pz) - Math.hypot(b.pos.x - q.px, b.pos.z - q.pz))[0]; if (!b) return null; window.__who = b; const x = q.px + (q.px - q.x) * 0.9, z = q.pz + (q.pz - q.z) * 0.9; b.path = []; b.pos.set(x, c.space.groundAt(x, z, 99), z); b.dest = { x, z, yaw: 0 }; b.there = true; c.player.teleport(x + 1.1, z, -Math.PI / 2); return b.v.id })
ok(!!who, 'somebody to talk to', who ?? ''); await sleep(150); await key('e'); for (let i = 0; i < 4 && !await ev(() => __ui.talk.active); i++) await key('e'); ok(await ev(() => !!__ui.talk.active), 'talking', (await st()).mode); s = await st(); ok(s.mode === 'come', 'while it is on its way', s.mode)
await come(); s = await st(); ok(s.mode === 'wait' && s.locked && await ev(() => !!__ui.talk.active), 'it comes, and the talk goes on', { mode: s.mode, locked: s.locked }); await step(60); s = await st(); ok(s.mode === 'wait', 'a minute later it still waits', s.mode)
for (let i = 0; i < 5 && (await st()).locked; i++) { await listen(); if ((await st()).panel) await key('Escape') /* the talk may end in a page, to give a present */; await until(() => !__game.ctx.input.locked, 2) } s = await st(); ok(!s.aboard && !s.locked, 'the last word does not climb in', s.locked ? { ...s, locks: await ev(() => [...__locks.values()]), says: await ev(() => document.querySelector('.dlg.on')?.innerText) } : s.mode); await board(); ok((await st()).panel === 'wagon', 'and then one climbs in'); await key('Escape'); await key('f'); await step(2); await feet('after the talk')
// carried by something else when it comes: along the Fallen Giant, and off again
await set(11, 100); await ring(0); await ev(() => { const c = __game.ctx, i = [...c.interactables].find(i => /Walk her length/.test(i.prompt?.() ?? '')); window.__it = i; if (i) c.player.teleport(i.position.x + 0.6, i.position.z, -Math.PI / 2) }); await step(0.4); await sleep(150); await key('e'); await sleep(300); s = await st(); ok(s.carried, 'busy with something that holds you', await ev(() => window.__it?.prompt?.() ?? document.querySelector('.prompt')?.textContent)); await come(); s = await st(); ok(s.mode !== 'come' && s.carried && !s.aboard, 'it comes without fetching you from there', { mode: s.mode, carried: s.carried }); await key('e'); await step(2); await feet('let go')
await ring(0); await come(); await board(); ok((await st()).panel === 'wagon', 'and the wagon takes you afterwards'); await key('Escape'); await key('f'); await step(2); await feet('done')
}
const left = await ev(() => ({ locks: [...__locks.values()], sounds: [...__sounds.values()] })); ok(!left.locks.length, 'no key held by anybody', left)
ok(!g.logs.length, 'no errors', g.logs.slice(0, 5)); console.log(bad ? `${bad} wrong` : 'all well'); await g.close(); process.exit(bad ? 1 : 0)
