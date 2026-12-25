/* node src/bake/dev/keep.mjs   saving: dough under the cloth, bakes in the bag and on the stall, the letter. And the letter's own steps */
import { open } from '../../../tools/lib.mjs'
const g = await open({ w: 480, h: 300, q: 'low' })
console.log(await g.page.evaluate(async () => {
  const c = __game.ctx, B = __bake.B, S = __shop.S, L = __cafe.leads, out = [], ok = (n, v) => out.push((v ? 'ok   ' : 'FAIL ') + n), lead = () => L.list().find(l => l.id === 'bake'), step = () => { L.refresh(); return lead()?.step?.text }
  if (c.ui.openPanel) c.ui.close(c.ui.openPanel); ok('hidden at first', !lead() || lead().state === 'hidden'); S.opening = 3; S.mailDay = 0; c.clock.day = 5; c.clock.hour = 9; __game.step(1); L.refresh(); ok('the letter comes in the morning, day ' + B.wrote, lead()?.state === 'new' && S.mailDay === 5)
  ok('first: fruit, with a place (' + JSON.stringify(lead().spot) + ')', /fruit/.test(step()) && !!lead().spot); c.inventory.add('plum', 3); ok('then the tart', /tart/.test(step()))
  const f = c.inventory.count('flour'); await c.enter('house', 0, 0); __game.step(.5); if (c.ui.openPanel) c.ui.close(c.ui.openPanel); __game.step(.5); ok('flour by the range', c.inventory.count('flour') === f + 3)
  B.made.tart = 1; ok('then the loaf', /Knead/.test(step())); const t = c.clock.day * 24 + c.clock.hour; B.doughs.push({ r: 'country', fills: [], at: t, work: .8 }, { r: 'walnutbread', fills: ['hazelnut'], at: t, work: 1 }); ok('then patience', /Leave/.test(step()))
  c.inventory.add('bk_tart.plum.g'); c.inventory.add('bk_tart.perfect-plum.d', 2); S.stock[2] = { id: 'bk_country.g', price: 50 }
  const before = JSON.stringify([B, S.stock, c.inventory.all()]); window.__nosave = true; c.save.write(); B.doughs = []; B.made = {}; B.wrote = -1; B.gift = false; S.stock[2] = null; c.inventory.remove('bk_tart.plum.g'); c.inventory.remove('bk_tart.perfect-plum.d', 2); c.save.loadAll()
  ok('all of it comes back', JSON.stringify([B, S.stock, c.inventory.all()]) === before); if (JSON.stringify([B, S.stock, c.inventory.all()]) !== before) out.push(before, JSON.stringify([B, S.stock, c.inventory.all()]))
  c.clock.hour += 3; ok('after a while: shape it', /Shape/.test(step())); B.made.country = 1; S.stock[2] = null; ok('then the stall', /stall/.test(step())); c.events.emit('sale', { id: 'bk_country.g', petals: 50, buyer: 'Wick' }); L.refresh(); ok('done with the first sale', lead()?.state === 'done' || !lead())
  ok('a nonsense id is not an item', !c.items.has('bk_nothing.plum.g') && !c.items.has('bk_tart.stone.g')); ok('names: ' + ['bk_tart.apple.blackberry.g', 'bk_walnutbread.walnut.d', 'bk_tart.fig.cherry.g', 'bk_tart.perfect-plum.g'].map(i => c.items.get(i).name + ' ' + c.items.get(i).value).join(', '), true); return out.join('\n')
})); console.log(g.logs.filter(l => /^(error|pageerror)/.test(l)).join('\n').slice(0, 1500) || 'no errors'); await g.close()
