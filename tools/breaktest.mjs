/* Every deed of the garden and the gathering, broken off in the middle with real keys: Esc, bag, map, build, journal, midnight, a second press, being carried elsewhere.
   Afterwards nothing may be locked, stuck or doubled, and the deed must still be possible.   node tools/breaktest.mjs [fps=60] [only=harvest] */
import { open } from './lib.mjs'
const o = Object.fromEntries(process.argv.slice(2).map(a => a.split('='))), fps = +(o.fps ?? 60)
const { page, logs, close } = await open({ w: 160, h: 90, q: 'low' }), K = page.keyboard
await page.evaluate(async fps => {
  const c = window.__game.ctx, [g, sd, se, rf, wl, mk, w, cp] = await Promise.all(['garden', 'seeds', 'seams', 'rarefinds', 'wild', 'market', 'wheel', 'compost'].map(f => import(`/src/gather/${f}.ts`))), inter = await import('/src/core/interact.ts')
  const plots = g.gardenPlots, T = window.T = {
    go(s) { for (let i = 0; i < s * fps; i++) window.__game.step(1 / fps) }, at(x, z, d) { const y = Math.atan2(-1, 0); c.player.teleport(x + d, z, -Math.PI / 2); c.cam.yaw = Math.PI / 2; void y; T.go(1.2) },
    trip: () => [mk.barrowTest.trip, mk.barrowTest.gone, mk.barrowTest.here, [...mk.barrowTest.load], mk.barrowTest.due], free: () => [c.input.locked && 'keys locked', c.ui.openPanel && `panel ${c.ui.openPanel} open`, w.wheelOpen() && 'ring open', sd.seeds.asking && 'still asking for a seed', plots.some(p => p.pull) && 'a square stuck in mid-pull', c.space.id !== 'world' && `in ${c.space.id}`, ![c.player.position.x, c.player.position.y].every(Number.isFinite) && 'no position'].filter(Boolean).join(', '),
    prompt: () => inter.interaction?.current?.prompt?.() ?? null, clean() { for (const p of plots) if (!p.tree && p.bed < 2) Object.assign(p, { tilled: true, id: 'carrot', out: 'carrot', stage: 1, prog: 0, wet: 9, pull: 0, big: false, odd: null, done: 255 /* nothing to do there */, care: 0 }); Object.assign(T.mid, { id: null, out: null, stage: 0, done: 0 }); c.clock.hour = 10; if (!mk.barrowTest.trip) mk.barrowTest.load.clear(); else c.save.put('barrow', { load: [], due: 0, gone: false, slip: null }); T.go(0.3) }, mid: plots.find(p => p.bed === 1 && !p.tree), c,
    set: {
      harvest() { T.clean(); Object.assign(T.mid, { id: 'carrot', out: 'carrot', stage: 4 }); T.at(T.mid.x, T.mid.z, 0.9); return () => T.mid.id === null },
      plant() { T.clean(); c.inventory.add('sunflower', 5); T.at(T.mid.x, T.mid.z, 0.9); return () => !!T.mid.id },
      water() { T.clean(); Object.assign(T.mid, { id: 'carrot', out: 'carrot', stage: 1, wet: 0 }); T.at(T.mid.x, T.mid.z, 0.9); return () => T.mid.wet > 5 || T.mid.stage > 1 },
      till() { T.clean(); T.mid.tilled = false; T.at(T.mid.x, T.mid.z, 0.9); return () => T.mid.tilled },
      giant() { T.clean(); Object.assign(T.mid, { id: 'pumpkin', out: 'pumpkin', stage: 4, big: true }); T.at(T.mid.x, T.mid.z, 0.9); return () => T.mid.id === null },
      seam() { T.clean(); const s = se.seamList.find(s => s.gem !== 'jade' && s.back <= c.clock.day && Math.abs(s.x) < 200); s.back = 0; T.at(s.x, s.z, 1.5); return () => s.back > 0 },
      rare() { T.clean(); rf.rareDev.clear(); c.player.teleport(-30, 90, 0); T.go(1); const l = rf.rareDev.show('giant-strawberry'), q = c.save.peek('rare').live[0]; T.at(q[1], q[2], 1.2); void l; return () => !c.save.peek('rare').live.length },
      shake() { T.clean(); const s = wl.wildSpawns.find(s => s.id === 'blackberry' && s.fruit); s.back = 0; s.on = true; s.fruit.fill(1); T.at(s.x, s.z, 1.3); return () => s.fruit.some(f => !f) },
      heap() { T.clean(); c.inventory.add('clover', 9); T.at(cp.HEAP.x - 2.4, cp.HEAP.z, 1.2); const n = cp.heapState().green; return () => cp.heapState().green > n || cp.heapState().ready > 0 },
      barrow() { T.clean(); c.inventory.add('carrot', 9); T.at(mk.barrowTest.at.x - 2.3, mk.barrowTest.at.z, 1.1); return null },
      purse() { T.clean(); c.save.put('barrow', { load: [], due: 0, gone: false, slip: { rows: [['carrot', 9, 50]], total: 50 } }); c.save.put('barrow', { load: [], due: c.clock.day * 24, gone: false, slip: { rows: [['carrot', 9, 50]], total: 50 } }); T.at(mk.barrowTest.at.x - 2.3, mk.barrowTest.at.z, 1.1); const p = c.inventory.petals; T.sum = () => c.inventory.petals - p; return () => c.inventory.petals - p >= 50 },
      show() { T.clean(); const s = g.gardenSlots.find(s => s.id) ?? g.gardenSlots[0]; T.at(s.x, s.z, 1); return null },
    },
  }
}, fps)
const go = async s => { await page.evaluate(s => T.go(s), s); await new Promise(r => setTimeout(r, 45)) /* some locks let go by the real clock */ }, key = async k => { await K.down(k); await go(0.07); await K.up(k); await go(0.05) }
const BREAKS = { 'Esc': () => key('Escape'), 'bag': () => key('i'), 'map': () => key('m'), 'build': () => key('b'), 'journal': () => key('j'), 'twice': () => key('e'), 'view from above': () => key('r'), 'midnight': () => page.evaluate(() => { T.c.clock.hour = 23.999; T.go(0.5) }), 'elsewhere': () => page.evaluate(() => { T.c.player.teleport(0, 0, 0); T.go(0.3) }), 'two panels': async () => { await K.down('i'); await K.down('m'); await go(0.1); await K.up('i'); await K.up('m') } }
let bad = 0, n = 0
for (const deed of await page.evaluate(() => Object.keys(T.set))) { if (o.only && !o.only.split(',').includes(deed)) continue
  for (const [name, brk] of Object.entries(BREAKS)) for (const wait of [0.05, 0.4]) {
    n++; const why = []; const pr = await page.evaluate(d => { T.done = T.set[d](); return T.prompt() }, deed); if (!pr) why.push('no prompt to begin with ' + await page.evaluate(() => JSON.stringify([T.free(), [T.c.player.position.x, T.c.player.position.z].map(v => +v.toFixed(1)), T.c.clock.hour, T.trip?.()])))
    await key('e'); if (deed === 'plant') await key('1'); await go(wait); await brk(); await go(0.6)
    for (let i = 0; i < 4; i++) if (await page.evaluate(() => T.free())) { await key('Escape'); await go(i < 2 ? 0.5 : 3) }
    await go(2.5); if (await page.evaluate(() => T.c.ui.openPanel)) { await key('Escape'); await go(1) } /* the slip comes when the petals have */ const f = await page.evaluate(() => T.free()); if (f) why.push(f)
    if (name !== 'elsewhere' && !why.length) { // carry on: it is done, or can be done now
      for (let i = 0; i < 12 && !(await page.evaluate(() => !T.done || T.done())); i++) { if (deed === 'heap' && await page.evaluate(() => T.free())) { await key('Enter'); continue } await key('e'); if (deed === 'plant') await key('1'); if (deed === 'heap') await key('Enter'); await go(1) }
      if (!(await page.evaluate(() => !T.done || T.done()))) why.push('cannot be finished: ' + await page.evaluate(() => `${T.prompt()} ${T.free()}`)); await key('Escape'); await key('Escape'); await go(0.6); for (let i = 0; i < 3 && await page.evaluate(() => T.c.ui.openPanel); i++) { await key('Escape'); await go(0.5) }
    }
    if (deed === 'purse') { await go(3); const s = await page.evaluate(() => T.sum()); if (s !== 50 && !(name === 'midnight' && s >= 50)) why.push(`paid ${s} of 50`) }
    if (o.slow) console.log(name, wait, Math.round(performance.now() / 1000))
    if (why.length) { bad++; console.log(`FAIL ${deed}, ${name} after ${wait} s: ${why.join('; ')}`); await page.evaluate(() => { T.c.ui.close?.(); T.go(1) }) }
  }
  console.log(`     ${deed} done`)
}
const err = [...new Set(logs.filter(l => /^(error|pageerror)/.test(l)))]; if (err.length) { bad++; console.log('FAIL errors\n' + err.slice(0, 5).join('\n').slice(0, 1500)) } console.log(`${n - bad} of ${n} at ${fps} frames`); await close(); process.exit(bad ? 1 : 0)
