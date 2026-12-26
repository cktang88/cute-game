/** Orders ahead: now and then a neighbour asks for something by name and by a day. One at a time; a late one is simply late. */
import { leads, type Spot, type Step } from '../core/leads.ts'
import type { Ctx } from '../core/types.ts'
import { weekday } from '../core/week.ts'
import { S, warm } from '../shop/state.ts'
import { body, news, orders, type Last } from '../shop/talk.ts'
import { fairOf } from '../shop/trade.ts'
import { suits } from './board/salt.ts'
import { decodeBake } from './goods.ts'
import { spot } from './kitchen.ts'
import { recipe, RECIPES } from './recipes.ts'
import { B, knows } from './state.ts'
import { bakeScore } from './taste.ts'
const DOOR: Spot = { x: -8, z: 66.5 }, REST = 2, DUE = 3
/** How each of them asks ({} is what, by what day), and what they say when it comes. */
const SAY: Record<string, [string, string, string]> = {
  tilly: ['I want {}. By {day}. I have cleared a shelf.', 'That is it. That is the shelf full.', 'It was {day} we said. The shelf waited. So did I.'],
  osric: ['One wonders whether {} could be had by {day}. One has been wondering for some time.', 'Splendid. I shall have it by the lamp, and tell nobody.', 'Ah. I had begun to think I dreamt it. Better late than stale.'],
  bettony: ['Could you do me {} for {day}, pet? I have company, and I have told them it is mine.', 'Lovely. I shall take all the credit, and you take the money.', 'The company has gone, pet. All the more for me.'],
  nettle: ['Order. {}. {day}. I have written it down twice, in case.', 'Received. I have counted it. It is all there.', 'Late. I have written that down as well. It smells very good, though.'],
  fennimore: ['My dear, {} by {day}, if your oven is willing? I am expecting to be hungry.', 'Oh, that is handsome. I shall eat it standing up.', 'I was hungry on {day}, and I am hungry now. No harm done.'],
  dorrit: ['Could I have {} for {day}? It is for the round. All right, it is for me, on the round.', 'Brilliant. I can eat that and run.', 'No bother, I am late for everything myself.'],
  marlow: ['Fancy {}. {day} would do. River makes a fellow peckish.', 'Now that is worth tying up for.', '{day} came and went. So did the tide. Cheers all the same.'],
  barnaby: ['Um. If you are baking. Could there be {}? By {day}? I will try to remember I asked.', 'Oh! Did I ask for that? I am so glad I did.', 'I forgot it was {day}. So we are both all right.'],
  isolde: ['I shall need {} on {day}. Do not dress it up. I shall see to that.', 'Yes. That will do very well.', 'It is not {day}. It is, however, very good.'],
  sable: ['I hereby request {}, to be delivered by {day}.', 'The order is fulfilled. The court is hungry.', 'The deadline has passed. In view of the smell, no action will be taken.'],
  wick: ['Would it be a trouble to do {} by {day}? If it is, forget I said. If it is not, please do not.', 'You did it. I had a sandwich ready, in case. I shall give that to the ducks.', 'It is fine, honestly. I had only looked out of the window a few times.'],
}
/** Where to look first. */
const PLACE: Record<string, string> = { tilly: 'At the mill most of the day, on the green towards four.', osric: 'At the pier when the lamps are lit; before that, at home, asleep.', bettony: 'At her jam table by the green, or in the brambles before noon.', nettle: 'At the seed cart by the green, all day.', fennimore: 'At his table by the green, all day.', dorrit: 'All over; at the notice board early and late.', marlow: 'On the river bank, mostly.', barnaby: 'At the hot springs; on the green after two.', isolde: 'In the lavender, or on the green at midday.', sable: 'On the wall, nearly always.', wick: 'Under the village clock, mornings and late afternoons.' }
const NUMBER = ['none', 'one', 'two', 'three']
const many = (r: string, n: number) => { const w = r === 'tart' ? 'fruit tart' : recipe(r)!.name; return n === 1 ? `${/^[aeiou]/.test(w) ? 'an' : 'a'} ${w}` : `${NUMBER[n]} ${/(baguette|bun|pie|tart|sponge|scone|turnover|knot|galette|cake|root)$/.test(w) ? w + 's' : /loaf$/.test(w) ? w.replace(/loaf$/, 'loaves') : `loaves of ${w}`}` }
/** A recipe's name alone may need its loaf: "a soda bread" is nobody's idea of an order. */
const said = (r: string, n: number, salt = false): string => salt ? said(r, n) + ' with sea salt on it' : r === 'jam' ? 'a jar of jam' : r === 'lotus' ? n > 1 ? `${NUMBER[n]} plates of osmanthus lotus root` : 'a plate of osmanthus lotus root' : r === 'flat' ? n > 1 ? `${NUMBER[n]} flatbreads` : 'a flatbread' : n === 1 && /(bread|dough)$/.test(recipe(r)!.name) ? `a loaf of ${recipe(r)!.name}` : many(r, n)
const isIt = (id: string) => !!B.order && decodeBake(id)?.r.id === B.order.r && (!B.order.salt || !!decodeBake(id)!.salt)
/** how many of what was ordered are in the bag */
export const have = (c: Ctx) => c.inventory.all().reduce((a, i) => a + (isIt(i.id) ? i.n : 0), 0)
const hash = (s: string, d: number) => { let h = Math.imul(d + 5, 2654435761); for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 2246822519); return (h ^ h >>> 15) >>> 0 }
/** Whether this one has something in mind today, and what: of the things you can bake, one they would cross the green for. */
export function wish(c: Ctx, who: string) {
  const D = Math.floor(c.clock.day); if (B.order || B.sold < 3 || D < B.asked + REST || !SAY[who] || hash(who, D) % 3) return null
  const l = RECIPES.filter(r => knows(r.id) && !/^(walnutbread|crown|honeycake)$/.test(r.id) && (r.id !== 'sourdough' || !!B.jar)).map(r => ({ r, k: bakeScore(who, r.fill ? `bk_${r.id}.plum.g` : `bk_${r.id}.g`) })).sort((a, b) => b.k - a.k).slice(0, 3); if (!l.length) return null
  /* he works by the water and has seen the pans whiten */ const s = who === 'marlow' && c.inventory.count('sea-salt') ? RECIPES.filter(r => knows(r.id) && suits(r.id)) : []; if (s.length) return { who, r: s[hash(who + 's', D) % s.length].id, n: 1, day: D + DUE, salt: true }
  const r = l[hash(who + 'r', D) % l.length].r; return { who, r: r.id, n: r.group === 'bread' && hash(who + 'n', D) % 2 ? 2 : 1, day: D + DUE }
}
const words = (t: string, r: string, n: number, day: number, salt = false) => { const s = t.replace('{}', said(r, n, salt)).replaceAll('{day}', weekday(day)); return s.replace(/(^|[.!?] )([a-z])/g, (_, a, b) => a + b.toUpperCase()) }
let seen: typeof B.order = null
/** Before this was mended, a bread carried to a first meeting was taken as a present and the order stayed open. In an older save such an order counts as delivered. */
function mend(c: Ctx) {
  const o = B.order; if (o === seen) return; seen = o; if (!o || o.n > 1) return; const p = S.people[o.who], day = o.day - DUE, id = p?.gifts.at(-1); if (!p || !id || p.metDay !== day || !p.flags.includes('gift' + day) || !isIt(id)) return
  B.order = seen = null; warm(o.who, 4); c.inventory.petals += Math.round(fairOf(c, id) * 1.25); c.ui.toast(`${body(o.who)?.v.name ?? 'Your customer'} did have it all along. Here is what it was worth`, { title: 'Your order arrived', icon: id, kind: 'good' })
}
export function setupOrders(c: Ctx) {
  news.push((ctx, b) => { const w = wish(ctx, b.v.id); return w ? async (): Promise<Last> => { B.order = seen = w; B.asked = Math.floor(ctx.clock.day); leads.refresh(); return { line: words(SAY[w.who][0], w.r, w.n, w.day, w.salt), n: 0 } } : null })
  orders.push((ctx, b) => { const o = B.order; if (!o || o.who !== b.v.id || have(ctx) < o.n) return null; return { label: `Here is your order: ${said(o.r, o.n, o.salt)}.`, fits: isIt, async take(id) {
    let pay = fairOf(ctx, id), left = o.n - 1; for (const i of [...ctx.inventory.all()]) while (left && isIt(i.id) && ctx.inventory.remove(i.id)) { pay += fairOf(ctx, i.id); left-- }
    const late = Math.floor(ctx.clock.day) > o.day; B.order = null; B.asked = Math.floor(ctx.clock.day); warm(b.v.id, late ? 2 : 4); leads.refresh(); return { line: words(SAY[o.who][late ? 2 : 1], o.r, o.n, o.day, o.salt), n: 1, gives: { petals: Math.round(pay * 1.25) } }
  } } })
  const at = (): Spot | null => { const b = B.order && body(B.order.who); return b ? { x: b.pos.x, z: b.pos.z } : DOOR }
  leads.add({ id: 'bake-order', title: 'An order', who: 'Your oven', letter: '',
    status: () => { mend(c); const o = B.order, l = leads.get('bake-order'), v = o && body(o.who)?.v; if (l && o && v) { l.who = v.name; l.letter = `${words(SAY[o.who][0], o.r, o.n, o.day, o.salt)}\n\n${v.name}: ${v.role.toLowerCase()}. ${PLACE[o.who]} The light on the map follows.` } return o ? 'open' : 'hidden' }, at,
    steps: (): Step[] => { const o = B.order; if (!o) return []; const n = have(c), who = body(o.who)?.v.name ?? 'them'; return [
      { text: `Bake ${said(o.r, o.n, o.salt)} in your kitchen for ${who}, by ${weekday(o.day)} if you can`, count: `${Math.min(n, o.n)} of ${o.n}`, done: n >= o.n, at: c.space.id === 'house' && spot.position.y > -50 ? { x: spot.position.x, z: spot.position.z, space: 'house' } : DOOR },
      { text: `Take ${o.n > 1 ? 'them' : 'it'} to ${who}`, done: false, at: at() } ] } })
}
