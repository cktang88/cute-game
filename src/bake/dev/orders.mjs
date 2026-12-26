/** Orders ahead: every neighbour asks in good English, the order is kept in the save, and it is paid on the day and after it. */
import { open } from '../../../tools/lib.mjs'
const g = await open({ w: 900, h: 600, q: 'low' }), P = g.page
console.log(await P.evaluate(async () => {
  const c = __game.ctx, G = __game, X = __shop, T = __bake, out = [], fail = m => out.push('FAIL ' + m), S = X.S; if (c.ui.openPanel) c.ui.close(c.ui.openPanel)
  await c.enter('world', 92, 100, Math.PI); S.opening = 9
  const said = []; let pick = ch => ch.length - 1; c.ui.dialogue = async (l, ch) => { said.push(...l.map(q => q.text)); if (ch) out.push('   [' + ch.join(' | ') + ']'); return ch ? pick(ch) : 0 }
  for (const b of X.bodies) S.people[b.v.id] = { f: 1, seen: [], story: 99, storyDay: 0, bought: [], gifts: [], flags: [], lastTalk: -9, met: true, ...S.people[b.v.id], met: true }
  T.B.sold = 20; T.B.known = ['soda', 'milk', 'baguette', 'oatloaf', 'brioche', 'pie']; T.B.jar = { name: 'Agnes', begun: 0, fed: 0 }
  const talk = async b => { const n = said.length; b.inside = false; b.rig ??= c.makeCritter(b.v.look); await c.enter('world', b.pos.x + 1.3, b.pos.z); await X.converse(c, b); G.step(.5); return said.slice(n) }
  let asked = 0, days = 0
  for (const b of X.bodies) for (const late of [false, true]) {
    T.B.order = null; T.B.asked = -9; let w = null, d = 10; for (; d < 80 && !(w = (c.clock.day = d, c.clock.hour = 11, T.wish(c, b.v.id))); d++); if (!w) { fail(b.v.id + ' never asks'); continue }
    const a = await talk(b); if (!T.B.order) { out.push(b.v.id + ' was busy with: ' + a.join(' / ')); T.B.order = w } else { asked++; if (!late) out.push(b.v.id + ': ' + a.at(-1)) }
    const o = { ...T.B.order }, id = T.encode ? (o.r === 'tart' || o.r === 'pie' ? `bk_${o.r}.plum.g` : `bk_${o.r}.g`) : ''
    c.save.write(); if (!Object.values(localStorage).some(v => v.includes('"order":' + JSON.stringify(o)))) fail('the order is not in the save')
    c.inventory.add(id, o.n); c.clock.day = o.day + (late ? 2 : 0); const p0 = c.inventory.petals; pick = ch => { const i = ch.findIndex(q => /your order/.test(q)); return i < 0 ? ch.length - 1 : i }
    let r = await talk(b); if (T.B.order) r = await talk(b) /* something of the story came first */; pick = ch => ch.length - 1; if (T.B.order) { fail(`${b.v.id} did not take ${o.n} ${id}: ${r.join(' / ')}`); c.inventory.remove(id, o.n); continue }
    const got = c.inventory.petals - p0, want = Math.round(c.items.get(id).value * o.n * 1.25); if (got !== want) fail(`${b.v.id} paid ${got}, not ${want}`); if (c.inventory.count(id)) fail('left over ' + id); out.push(`   ${late ? 'late' : 'in time'}, ${got}: ${r.at(-1)}`)
  }
  { let n = 0; T.B.order = null; T.B.asked = -9; for (let d = 100; d < 160; d++) { c.clock.day = d; const w = X.bodies.map(b => T.wish(c, b.v.id)).find(Boolean); if (w) { n++; T.B.asked = d } } days = n }
  out.push(`asked in talk ${asked} of 22; ${days} days in 60 with somebody asking`); if (/undefined|\{\w*\}/.test(said.join())) fail('a hole in a line'); return out.join('\n')
}))
console.log(g.logs.filter(l => /^(error|pageerror)/.test(l)).join('\n').slice(0, 900) || 'no errors'); await g.close()
