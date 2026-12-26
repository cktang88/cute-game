/** The very first meeting, with the ordered thing in the bag already: bread and a ring must count as the order, never as a present. And an old save in which the bread was swallowed is put right, once. */
import { open } from '../../../tools/lib.mjs'
const g = await open({ w: 900, h: 600, q: 'low' }), P = g.page
console.log(await P.evaluate(async () => {
  const c = __game.ctx, G = __game, X = __shop, T = __bake, S = X.S, I = c.inventory, out = [], ok = (n, v) => out.push((v ? 'ok   ' : 'FAIL ') + n); if (c.ui.openPanel) c.ui.close(c.ui.openPanel); S.opening = 9; await c.enter('world', 92, 100, Math.PI)
  const said = []; let want = /./; c.ui.dialogue = async (l, ch) => { said.push(...l.map(q => q.text)); if (!ch) return 0; const i = ch.findIndex(q => want.test(q)); return i < 0 ? ch.length - 1 : i }
  const body = id => X.bodies.find(b => b.v.id === id), talk = async (b, w) => { want = w; const n = said.length; b.inside = false; b.rig ??= c.makeCritter(b.v.look); await c.enter('world', b.pos.x + 1.3, b.pos.z); await X.converse(c, b); G.step(.5); return said.slice(n) }, fresh = id => { delete S.people[id] }
  // bread, asked for in the same breath
  Object.assign(T.B, { sold: 20, known: ['soda', 'milk', 'focaccia'], order: null, asked: -9 }); let who = null, d = 10; for (; d < 80 && !who; d++) { c.clock.day = d; c.clock.hour = 11; who = X.bodies.find(b => b.v.id !== 'dorrit' && T.wish(c, b.v.id)?.n === 1) ?? null } const b = who, w = T.wish(c, b.v.id), id = `bk_${w.r}${w.r === 'tart' ? '.plum' : ''}.g`; I.add(id, 1); fresh(b.v.id); let p = I.petals
  const r = await talk(b, /your order/); ok(`${b.v.name} asks for ${w.r} at the first meeting, and gets it: ${r.at(-1)}`, !T.B.order && !I.count(id) && I.petals - p === Math.round(c.items.get(id).value * 1.25) && !S.people[b.v.id].gifts.length)
  // the ring that nobody ordered
  const { encode } = await import('/src/shop/jewelry/spec.ts'), jade = encode({ form: 'ring', metal: 'silver', stones: ['jade'], detail: 'plain', quality: 1 })
  Object.assign(S.tale, { done: ['paper', 'key', 'tin', 'osric', 'jade'], day: 1, since: 1 }); ok('the ring is wanted', X.ansel.ready(c) === 'ring'); { I.add(jade, 1); fresh('nettle'); await talk(body('nettle'), /on order, I think/); ok('Nettle gets the ring at the first meeting', S.tale.done.includes('ring') && !I.count(jade)) }
  // an old save
  const day = c.clock.day, old = (gifts, flags, metDay, n = 1) => { S.people.tilly = { ...S.people[b.v.id], gifts, flags, metDay, met: true }; T.B.order = { who: 'tilly', r: 'focaccia', n, day: day + 3 }; p = I.petals; G.step(1.2); return [!T.B.order, I.petals - p] }, v = Math.round(c.items.get('bk_focaccia.g').value * 1.25)
  ok('a swallowed bread is paid for', String(old(['bk_focaccia.g'], ['gift' + day], day)) === `true,${v}`); G.step(1.2); ok('and only once', I.petals - p === v)
  ok('a present on another day is a present', String(old(['bk_focaccia.g'], ['gift' + (day - 1)], day - 1)) === 'false,0'); ok('another bread is another bread', String(old(['bk_soda.g'], ['gift' + day], day)) === 'false,0'); return out.join('\n')
})); console.log(g.logs.filter(l => /^(error|pageerror)/.test(l)).join('\n').slice(0, 900) || 'no errors'); await g.close()
