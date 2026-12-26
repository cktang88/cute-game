/* Every work and puzzle, played with the real E key and disturbed on purpose. node tools/halfway.mjs [all | ids,with,commas] [wide] [plain|esc|map|home|walk|midnight|reload|mix] [20|60]
   After each step it presses Esc, M or holds B, walks off, lets midnight strike, or saves and loads the page. Then it looks: is what was done still done, is the next step offered, is the player free, has the camera come back, did anything throw? */
import { open } from './lib.mjs'
const arg = process.argv.slice(2), wide = arg.includes('wide'), how = arg.find(a => /^(plain|esc|map|home|walk|midnight|reload|mix)$/.test(a)) ?? 'mix', fps = +(arg.find(a => /^(20|60)$/.test(a)) ?? 20), only = arg.find(a => !/^(all|wide|plain|esc|map|home|walk|midnight|reload|mix|20|60)$/.test(a))?.split(',')
const g = await open({ w: 480, h: 320, q: 'low', params: wide ? '&wide' : '' }), page = g.page; let bad = 0, seenLogs = 0
const say = (ok, s) => { if (!ok) bad++; console.log(ok ? '     ' + s : 'FAIL ' + s) }
const setup = () => page.evaluate(async fps => {
  const G = __game, c = G.ctx, P = c.player, { interaction } = await import('/src/core/interact.ts'), { helping } = await import('/src/explore/site.ts'), { state } = await import('/src/explore/state.ts'), { mending } = await import('/src/explore/mend.ts'), { cloth } = await import('/src/explore/mend.ts'), H = window.H = { c, helping, state, interaction }
  H.run = async s => { let n = 0; for (let t = 0; t < s - 1e-6; t += 1 / fps) { G.step(1 / fps, 1 / fps); if (++n % 12 === 0) await new Promise(r => setTimeout(r)) } }
  H.site = id => helping.sites.find(s => s.id === id); H.next = s => s.parts.find(q => q.when() && q.due?.() !== false)
  H.wait = async s => { for (let i = 0; i < 24; i++) { if (s.done()) return null; const p = H.next(s); if (p) return p; await H.run(.75) } return null }
  // stands before the thing where one can stand and it is offered
  H.stand = async (s, p) => { const it = [...c.interactables].find(i => i.position === p.at() || i.position.distanceTo(p.at()) < .05), R = it?.radius ?? 2; for (const r of [.7, .45, .95]) for (let a = 0; a < 12; a++) { const o = p.at(), x = o.x + Math.sin(a * .5236) * R * r, z = o.z + Math.cos(a * .5236) * R * r; P.teleport(x, z, Math.atan2(o.x - x, o.z - z)); P.position.y = c.spaces.world.groundAt(x, z, o.y + .3); await H.run(.2); const cur = interaction.current; if (cur && Math.hypot(cur.position.x - p.at().x, cur.position.z - p.at().z) < 1.9 && !/^(Pick (?!up)|Cut reeds|Sit)/.test(interaction.label)) return interaction.label } return '' }
  // what a player would have brought along, and the hour at which there is something to do
  const HOUR = { frogs: 20.8, sundial: 18.2, lampjar: 20.8, trail: 22.5, tidestair: 11 }; H.hour = id => { c.clock.hour = HOUR[id] ?? 11 }
  H.bring = id => { const f = state.found, inv = c.inventory, one = i => { if (!inv.count(i)) inv.add(i, 1) }; for (const k of Object.keys(mending.wait)) mending.wait[k] = () => null /* the neighbours who help are the shop's own test */; cloth.ready = () => true; if (id === 'wheel') one('wheel-stone'); if (id === 'tidemirror') one('jw_ring_silver_moonstone_plain_1'); if (id === 'rootloom') { one('jw_ring_gold_amber_plain_1') } if (id === 'lampglass') f.add('grotto'); if (id === 'lampjar') f.add('frogs'); if (id === 'bell-note') f.add('stones'); if (id === 'bell-hour') f.add('sundial') }
  H.free = () => ({ locked: c.input.locked, state: P.state, panel: c.ui.openPanel ?? null, space: c.space.id })
}, fps)
await setup()
const E = (f, ...a) => page.evaluate(f, a), key = async (k, ms, down = true) => { await page.keyboard.down(k); await E(([s]) => H.run(s), ms); await page.keyboard.up(k); await E(() => H.run(.1)) }
const all = await E(() => H.helping.sites.map(s => s.id)), ids = only ? only.filter(i => all.includes(i)) : all, KINDS = how === 'mix' ? ['esc', 'reload', 'map', 'walk', 'home', 'midnight'] : [how]
let turn = 0
for (const id of ids) {
  let left = 40, still = 0, breath = /^(frogs|stones|grotto)$/.test(id) ? 1 : 0; console.log(`--- ${id}`)
  while (left--) {
    if (await E(() => H.c.ui.openPanel === 'pause')) await key('Escape', .3)
    const st = await E(async ([id]) => { const s = H.site(id); if (H.c.space.id !== 'world') await H.c.enter('world', s.x, s.z + 3, 0); H.hour(id); H.bring(id); H.c.player.teleport(s.x, s.z + 2, 0); await H.run(.6); const p = await H.wait(s); return { done: s.done(), over: s.over?.(), key: String(s.key()), say: p ? (typeof p.say === 'function' ? p.say() : p.say) : null, wait: s.wait?.() ?? null, go: !!p?.go } }, id)
    if (st.done) { console.log(`     ${id}: ${st.over === false ? 'nothing more to do for now' : 'done'}`); break }
    if (!st.say) { console.log(`     ${id}: nothing to handle${st.wait ? ` ("${st.wait}")` : ', and it says nothing'}`); break }
    const label = await E(async ([id]) => { const s = H.site(id), p = H.next(s); return p ? await H.stand(s, p) : '' }, id); if (!label) say(false, `${id}: nowhere to stand for "${st.say}"`)
    else await key('e', /hold/i.test(label) ? 2.5 : 1.2)
    let kind = KINDS[turn++ % KINDS.length]; if (kind === 'reload' && /^(frogs|stones|grotto)$/.test(id) && breath-- < 1) kind = 'walk'
    if (kind === 'esc') { await key('Escape', .2) } else if (kind === 'map') { await key('m', .2); await E(() => H.run(1)); await key('m', .2) } else if (kind === 'home') { await key('b', 1.8); await E(() => H.run(1)) } else if (kind === 'walk') await key('s', 1.5); else if (kind === 'midnight') await E(async () => { H.c.clock.hour = 23.999; await H.run(1) })
    // a wheel of jewels or a row of answers: the player chooses
    if (kind !== 'esc' && await E(() => !!document.querySelector('.gw-ring > *'))) { await page.locator('.gw-ring > *').first().click({ force: true, timeout: 5000 }).catch(() => {}); await E(() => H.run(1.5)) }
    if (id === 'chess' && kind !== 'esc') for (let i = 0; i < 10; i++) { const n = await E(() => { const t = H.state.tally.game ?? 0, want = [/over the bishop/, /takes the rook/, /all the way up/][t], b = [...document.querySelectorAll('button')].filter(b => b.offsetParent && want?.test(b.textContent)); if (b[0]) { b[0].click(); return 'chosen' } return '' }); await E(() => H.run(.5)); if (n) { await E(async () => { H.c.clock.hour = 23.999; await H.run(1); H.c.clock.hour = 9 }); break } await key('Enter', .2); await page.waitForTimeout(900) }
    // whatever stands open is closed as a player would
    for (let i = 0; i < 12; i++) { const f = await E(() => H.free()); if (!f.locked && !f.panel) break; await key(i % 3 === 2 ? 'Enter' : 'Escape', .25); await E(() => H.run(.6)) }
    await E(() => H.run(3)); let f = await E(() => H.free()); if (f.locked || f.panel || f.state === 'action') { await E(() => H.run(8)); f = await E(() => H.free()) } if (f.locked || f.panel || f.state === 'action') { say(false, `${id}, ${kind}: stuck after "${label}": ${JSON.stringify(f)}`); await E(() => { H.c.ui.openPanel && H.c.ui.close(H.c.ui.openPanel) }) }
    let now = await E(([id]) => { const s = H.site(id); return { key: String(s.key()), done: s.done() } }, id)
    if (now.key === st.key && !now.done && st.go) { await E(async ([id]) => { const s = H.site(id), p = H.next(s); if (p) { const o = p.at(); H.c.player.teleport(o.x + .8, o.z + .8, 0); p.go() } await H.run(4) }, id); if (await E(() => H.c.input.locked)) await key('Escape', .1); now = await E(([id]) => { const s = H.site(id); return { key: String(s.key()), done: s.done() } }, id) }
    const moved = now.key !== st.key || now.done; still = moved ? 0 : still + 1; console.log(`     ${id}, ${kind}: "${label}" ${moved ? `${st.key} > ${now.key}${now.done ? ', done' : ''}` : 'no progress'}`)
    if (kind === 'reload') {
      const was = await E(([id]) => { const s = H.site(id); H.c.save.write(); window.__nosave = true; return { key: String(s.key()), done: s.done(), found: [...H.state.found].length, next: !!H.next(s) } }, id)
      await page.goto(page.url().replace('&fresh=1', ''), { timeout: 240000 }); await page.waitForFunction('window.__ready===true', null, { timeout: 240000 }); await setup(); await E(() => H.run(1.5))
      const is = await E(async ([id]) => { const s = H.site(id); H.c.player.teleport(s.x, s.z + 2, 0); await H.run(1); const p = await H.wait(s); return { key: String(s.key()), done: s.done(), next: !!p } }, id); if (/^(frogs|stones|grotto)$/.test(id) && is.next) console.log(`     ${id}: a tune is one breath: after a reload it begins again`); else if (is.key !== was.key || is.done !== was.done || was.next && !is.next && !is.done) say(false, `${id}: after a reload ${JSON.stringify(was)} became ${JSON.stringify(is)}`)
    }
    for (const l of g.logs.slice(seenLogs)) if (/^(error|pageerror)/.test(l) && !/404|favicon/.test(l)) say(false, `${id}: ${l.slice(0, 260)}`); seenLogs = g.logs.length
    if (still >= 3) { console.log(`     ${id}: stands still at "${st.say}"`); break }
  }
}
console.log(bad ? `${bad} faults` : 'no faults'); await g.close(); process.exit(bad ? 1 : 0)
