/* Every different thing one can press E on, and every way to break it off: Esc, the other panels, B held for home, midnight.
   Afterwards the player must be free, able to walk, with the clock running, the picture clear and the camera beside them.
   node tools/seams.mjs [part=1/8] [only=words] [save=file.json] [space=house] [near=x,z,metres] [fps=60] [way=reload]     on the normal page, in real time; a part takes about two minutes */
import { readFileSync } from 'node:fs'
import { launch, make, sleep } from './player.mjs'
const o = Object.fromEntries(process.argv.slice(2).map(a => a.split(/=(.*)/s).slice(0, 2))), [part, of] = (o.part ?? '1/1').split('/').map(Number); if (o.save) o.save = readFileSync(o.save, 'utf8'); if (!o.nobuild) await make()
const g = await launch({ look: false, ...o }), p = g.page, KB = p.keyboard; await g.begin(); for (let i = 0; i < 24 && !(await p.evaluate(() => __game.ctx.ui.openPanel)); i++) await sleep(o.save ? 60 : 500) // a new game opens the mirror when it is ready
for (let i = 0; i < 4 && await p.evaluate(() => __game.ctx.ui.openPanel); i++) { await KB.press('Escape'); await sleep(400) }
if (o.space === 'house') { await p.evaluate(() => __game.ctx.enter('house', 0, 0)); await sleep(1500) }
const st = () => p.evaluate(() => { const c = __game.ctx, q = c.player.position, k = c.cam.camera.position, t = document.documentElement.classList; return { panel: c.ui.openPanel, locks: [...__locks.values()], talk: __ui.talk.active, opts: document.querySelectorAll('.dlg.on .opt').length, carried: !!c.player.carried, is: c.player.state, at: [q.x, q.y, q.z], space: c.space.id, paused: c.clock.paused, fade: document.getElementById('fade').classList.contains('on'), marks: ['panel-open', 'talking'].filter(x => t.contains(x)), far: Math.hypot(k.x - q.x, k.y - q.y, k.z - q.z), sounds: [...__sounds.values()] } })
const busy = s => s.panel || s.locks.length || s.talk || s.carried
/** Every prompt once: names and numbers taken out, so forty mushrooms are one thing. */
const all = await p.evaluate(() => { const c = __game.ctx, kinds = new Map(); for (const i of c.interactables) { if (i.space !== c.space.id) continue; let t = null; try { t = i.prompt() } catch (e) { t = 'throws: ' + e.message } if (!t) continue; const k = t.replace(/\d+/g, '#').replace(/^(Pick|Take the|Shake the|Chip out|Water|Pull|Mine|Gather) .*/, (m, v) => v); if (!kinds.has(k)) kinds.set(k, { k, t, x: i.position.x, y: i.position.y, z: i.position.z, r: i.radius, hold: i.hold ?? 0 }) } return [...kinds.values()] })
const [ax, az, ar] = (o.near ?? '').split(',').map(Number), here = o.near ? all.filter(q => Math.hypot(q.x - ax, q.z - az) < ar) : all
const mine = here.filter((q, i) => o.only ? q.t.toLowerCase().includes(o.only.toLowerCase()) : i % of === part - 1); console.log(`${here.length} different things, ${mine.length} here`)
let bad = 0; const fail = (q, how, m) => { bad++; console.log(`FAIL ${q.t} / ${how}: ${m}`) }
async function go(q) { // stands where its prompt shows
  if ((await st()).space !== (o.space ?? 'world')) { await p.evaluate(s => __game.ctx.enter(s, ...(s === 'house' ? [0, 0] : [-4, 76])), o.space ?? 'world'); await sleep(1500) } // the last thing was a door
  for (let n = 0; n < 10; n++) {
    await p.evaluate(([q, n]) => { const c = __game.ctx, a = n * 0.785, d = Math.min(1.4, q.r * 0.6) * (n > 7 ? 0.4 : 1), x = q.x + Math.sin(a) * d, z = q.z + Math.cos(a) * d; c.player.teleport(x, z, a + Math.PI) }, [q, n]); await sleep(130)
    if ((await p.evaluate(() => document.querySelector('.prompt')?.textContent ?? '')).includes(q.t)) return true
    q.saw = await p.evaluate(() => document.querySelector('.prompt')?.textContent + ' standing at ' + __game.ctx.player.position.toArray().map(v => v.toFixed(1)))
  } return false
}
async function free(q, how) {
  let s, n = 0, calm = 0; for (let most = 40; n < most && calm < 2; n++) { s = await st(); if (s.carried) most = Math.min(150, n + 40) /* a ride has its own length: count from its end */; if (!busy(s)) { calm++; await sleep(200); continue } calm = 0; if (s.opts) { await sleep(450); await KB.press(String(s.opts), { delay: 60 }) } else if (s.carried && !s.locks.length && !s.panel) await KB.press(n % 4 === 3 ? 'Space' : 'e', { delay: 60 }) /* the bar says which; E twice gets up */; else await KB.press('Escape', { delay: 60 }); await sleep(320) }
  if (calm < 2) return fail(q, how, (s.talk || s.locks.includes('dialogue') ? `held by a talk with ${await p.evaluate(() => document.querySelector('.dlg .who, .dlg b')?.textContent ?? 'somebody')}: ` : 'never lets go ') + JSON.stringify(s)), false
  await sleep(700); s = await st(); if (s.panel === 'pause') { await KB.press('Escape'); await sleep(300); s = await st() }
  if (busy(s)) { await sleep(2500); s = await st(); if (busy(s)) return free(q, how + ', and again') }
  if (s.far > 14) { await KB.down('w'); await sleep(1500); await KB.up('w'); await sleep(900); s = await st() } // a view held for some seconds, as through a spyglass, must end at the first step one takes
  if (s.paused) fail(q, how, 'the clock stays stopped'); if (s.fade) fail(q, how, 'the picture stays dark'); if (s.marks.length) fail(q, how, 'the interface stays ' + s.marks); if (s.far > 14 || s.far < 0.3) fail(q, how, `camera ${s.far.toFixed(1)} m away`)
  let far = 0; for (const k of ['w', 'a', 's', 'd']) { const a = (await st()).at; await KB.down(k); await p.evaluate(() => { const c = __game.ctx, t = c.time; return new Promise(r => { const w = performance.now(), f = () => c.time - t > 0.5 || performance.now() - w > 6000 ? r() : setTimeout(f, 30); f() }) }) /* the game's half second: a slow picture is no wall */; await KB.up(k); const b = (await st()).at; far = Math.max(far, Math.hypot(a[0] - b[0], a[2] - b[2])); if (far > 0.7) break }
  if (far < 0.4) fail(q, how, 'cannot walk ' + JSON.stringify(await st())); return true
}
const WAYS = {
  async esc() { await KB.press('Escape', { delay: 60 }); await sleep(300) },
  async panels() { for (const k of ['m', 'i', 'j', 'h']) { await KB.press(k); await sleep(40) } await sleep(400) },
  async home() { await KB.down('b'); await sleep(2600); await KB.up('b'); await sleep(1500) },
  async midnight() { await p.evaluate(() => { __game.ctx.clock.hour = 23.99 }); await sleep(2600); await p.evaluate(() => { __game.ctx.clock.hour = 10 }) },
}
if (o.way === 'reload') { // the page closed in the middle of it, and opened again: slow, so only when asked for
  for (const k in WAYS) delete WAYS[k]
  WAYS.reload = async q => {
    const mid = await st(); await g.reload(); await g.begin(); await sleep(3500) /* the picture comes down from the title */; const a = (await st()).at, d = Math.hypot(a[0] - q.from[0], a[2] - q.from[2])
    if (mid.space === 'world' && (d > 3 || Math.abs(a[1] - q.from[1]) > 1.2)) fail(q, 'reload', `was at ${q.from.map(v => v.toFixed(1))}, comes back at ${a.map(v => v.toFixed(1))}`)
  }
}
// a phone that puts the page away: whatever was done by then is kept
await p.evaluate(() => { window.__was = __game.ctx.inventory.petals; __game.ctx.inventory.petals = 777; Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden })
if (!(await p.evaluate(() => localStorage.getItem('mosswick-save-1') ?? '')).includes('777')) { bad++; console.log('FAIL nothing is saved when the page is put away') } await p.evaluate(() => { __game.ctx.inventory.petals = __was })
let seen = 0, lost = 0, before = null; const engaged = []
for (const q of mine) {
  try {
    if (!(await go(q))) { console.log(`     cannot reach: ${q.t} at ${q.x.toFixed(1)}, ${q.y.toFixed(1)}, ${q.z.toFixed(1)}; last saw ${q.saw}`); if (seen && ++lost > 3) { const s = await st(), t0 = await p.evaluate(() => __game.ctx.time); let still = true; for (let i = 0; i < 15 && still; i++) { await sleep(400); still = await p.evaluate(() => __game.ctx.time) === t0 } /* a loaded machine may take seconds for one frame */ if (busy(s) || still) { fail(q, `after ${before.t}`, 'nothing answers any more ' + JSON.stringify(s) + g.logs.slice(-2).join(' ').slice(0, 500)); await g.reload(); await g.begin() } lost = 0 } continue } lost = 0; before = q; const e0 = g.logs.length
    for (const how in WAYS) {
      if (how !== 'esc' && !(await go(q))) break; q.from = (await st()).at
      await KB.down('e'); await sleep(80 + q.hold * 1150); await KB.up('e'); await sleep(900); let s = await st(), on = busy(s) || s.is === 'sit'; for (let i = 0; i < 5 && !on; i++) { await sleep(500); s = await st(); on = busy(s) || s.is === 'sit' } // a letter opens when the paw has come back with it if (on && (how === 'esc' || how === 'reload')) engaged.push(`${q.t} [${s.panel ?? s.locks[0] ?? (s.carried ? 'carried' : s.is)}]`)
      if (!on && how === 'reload') break
      await WAYS[how](q); const ok = await free(q, how); if (!ok) { await g.reload(); await g.begin(); break } if (!on) break // over in a moment: nothing to break off
      if (o.space !== 'house' && (await st()).space === 'house') { await p.evaluate(() => __game.ctx.enter('world', -8, 72)); await sleep(700) } if (o.space === 'house' && (await st()).space !== 'house') { await p.evaluate(() => __game.ctx.enter('house', 0, 0)); await sleep(700) }
    }
    for (const l of new Set(g.logs.slice(e0))) fail(q, 'error', l.slice(0, 420)); seen++
  } catch (e) { fail(q, 'the test itself', e.message.split('\n')[0]) }
}
const left = (await st()).sounds; if (left.length > 4) { bad++; console.log('FAIL sounds that go on: ' + left.join(' ')) }
console.log(`held the player: ${engaged.join(' | ')}`); console.log(`${seen} tried, ${bad} faults`); await g.close(); process.exit(bad ? 1 : 0)
