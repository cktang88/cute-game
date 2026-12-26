/** How baking is come by (docs/refs/guidance.md): Bettony writes, leaves flour by the range, and the steps lead to the first loaf and the first tart sold. */
import { leads, type Spot, type Step } from '../core/leads.ts'
import type { Ctx } from '../core/types.ts'
import { wildSpawns } from '../gather/wild.ts'
import { S, rolling } from '../shop/state.ts'
import { STALL } from '../shop/trade.ts'
import { STEP } from '../cafe/tart/fruit.ts'
import { RECIPES } from './recipes.ts'
import { spot as range } from './kitchen.ts'
import { B, knows, learn, ready } from './state.ts'
/** What each says over the first of a kind. */
const FIRST: Record<string, string> = { tilly: 'Tilly turned it over, looked at the bottom, and nodded. That is a speech, from Tilly.', osric: 'Osric said it could have been darker. Osric came back to look at it again.', bettony: 'Bettony has bought it to be sure, pet. She did not say of what.', nettle: 'Nettle paid, smelled it, and went quiet for a whole minute.', fennimore: 'Fennimore calls it an acquisition. There was jam on his whiskers, or something like it.', dorrit: 'Dorrit ate the corner on the way home. The corner was most of it.', marlow: 'Marlow says it will do. He said the same of the sunrise.', barnaby: 'Barnaby carried it off in both paws, as if it were asleep.', isolde: 'Isolde held it to the light first. It took the light well.', sable: 'Sable has written it down, with the weight.', wick: 'Wick asked how it was done. Then how it was *really* done.' }
const DOOR: Spot = { x: -8, z: 66.5 }, GIFT = 3
/** Any fruit will do; the nearest that is ripe is where the mark goes. */
function fruit(c: Ctx): Spot | null { const p = c.player.position; let best: Spot | null = null, d = 1e9; for (const s of wildSpawns) if (s.on && s.id in STEP) { const q = Math.hypot(s.x - p.x, s.z - p.z); if (q < d) { d = q; best = { x: s.x, z: s.z } } } return best }
export function setupLead(c: Ctx) {
  /** out in the valley the way is to the door, indoors to the range itself */ const stove = (): Spot => c.space.id === 'house' && range.position.y > -50 ? { x: range.position.x, z: range.position.z, space: 'house' } : DOOR
  const held = () => Math.max(0, ...Object.keys(STEP).map(f => c.inventory.count(f) + 0))
  leads.add({
    id: 'bake', title: 'Something in the oven', who: 'Bettony',
    letter: 'The cart brought me twice the flour I asked for, pet, and I do jam, not bread. Three sacks are standing by the range in your kitchen.\nPick three of any one fruit on your way home, plums if you can, and make a tart. Then a loaf. Put them on your stall and see who comes running. It has been a long year for crusts.',
    status: () => B.sold ? 'done' : B.gift || B.made.tart || B.made.country || B.doughs.length ? 'open' : B.wrote >= 0 ? 'new' : 'hidden', at: () => DOOR,
    steps: (): Step[] => {
      const tart = !!B.made.tart, loaf = !!B.made.country, d = B.doughs.find(q => q.r === 'country'), n = Math.min(3, held())
      return [
        { text: 'Pick three of any one fruit', count: `${n} of 3`, done: tart || n >= 3, at: fruit(c) },
        { text: 'Bake a fruit tart at the range in your kitchen', done: tart, at: stove() },
        { text: 'Knead a country loaf at the range', done: loaf || !!d, at: stove() },
        { text: d && !ready(c, d) ? 'Leave the dough an hour or so, then see to it' : 'Shape the loaf and bake it', done: loaf, at: stove() },
        { text: 'Put them on your stall in the village', done: S.stock.some(q => q?.id.startsWith('bk_')), at: { x: STALL.x, z: STALL.z } },
        { text: 'Go about your day; it will sell', done: false, at: { x: STALL.x, z: STALL.z } },
      ]
    },
  })
  const jars = () => c.inventory.all().filter(q => q.id.startsWith('bk_jam.')).length, most = () => Math.max(0, ...Object.keys(STEP).map(f => c.inventory.count(f)))
  leads.add({
    id: 'jam', title: 'Six of any one fruit', who: 'Bettony',
    letter: 'I said I would never, pet, but you have sold thirteen things out of that oven and people have started to talk, so here it is. Six of any one fruit, or three and three. As much sugar as you dare. Stir until the spoon leaves a track.\nMake it at your own range. Then put a jar on your stall. Not beside mine.',
    status: () => !knows('jam') ? 'hidden' : B.jam ? 'done' : B.made.jam || most() >= 6 ? 'open' : 'new', at: () => DOOR,
    steps: (): Step[] => { const made = !!B.made.jam, n = Math.min(6, most()), out = S.stock.some(q => q?.id.startsWith('bk_jam')); return [
      { text: 'Pick six of any one fruit', count: `${n} of 6`, done: made || n >= 6, at: fruit(c) },
      { text: 'Make jam at your kitchen range', done: made, at: stove() },
      { text: 'Put a jar on your stall', done: out || made && !jars(), at: { x: STALL.x, z: STALL.z } },
      { text: 'Go about your day; it will sell', done: false, at: { x: STALL.x, z: STALL.z } },
    ] },
  })
  c.events.on('sale', s => { if (s.id.startsWith('bk_jam')) B.jam = true; const kind = s.id.split('.')[0]; if (!B.first[kind]) { B.first[kind] = { who: s.buyer, for: s.petals, day: Math.floor(c.clock.day) }; if (s.id.startsWith('bk_') && !['bk_country', 'bk_tart'].includes(kind)) c.ui.toast(FIRST[s.buyer.toLowerCase()] ?? 'Gone before the lid was straight.', { title: `${s.buyer} bought your first ${c.items.get(s.id).name.toLowerCase()}, ${s.petals} petals`, icon: s.id, kind: 'good' }) } if (!s.id.startsWith('bk_')) return; B.sold++; for (const r of RECIPES) if (r.after && B.sold >= r.after && learn(r.id)) c.ui.toast(`${r.who} has told you how it is done. ${r.desc}`, { title: `You can bake ${/^(baguette|scone|turnover|sponge|mooncake|cinnamon knot|galette|honey cake)$/.test(r.name) ? r.name + 's' : r.name}`, icon: `bk_${r.id}.g`, kind: 'good' }); if (s.id.startsWith('bk_tart.') && learn('pie')) c.ui.toast('Bettony heard about the tart. "Now put a lid on it, pet." A pie takes two flour and four fruit, one kind or two', { title: 'You can bake a pie', icon: 'bk_pie.plum.g', kind: 'good' }) })
}
/** One letter a morning for everybody. On the first day this one waits its turn; on the second it is there when you wake, whatever else came, while the range is still a few steps away (one blind player never heard that there was baking; another heard at half past nine, and had already gone out). */
export function leadTick(c: Ctx) {
  if (B.wrote >= 0) { if (!B.gift && c.space.id === 'house' && !c.ui.openPanel) { B.gift = true; c.inventory.add('flour', GIFT); c.ui.toast('Three sacks of flour by the range, and a paw print in the dust', { icon: c.items.icon('flour'), kind: 'good' }) } return }
  if (!rolling() || B.sold) return; const D = Math.floor(c.clock.day), H = c.clock.hour; if (B.since < 0) B.since = D
  if (H < (D > 1 ? 5.5 : 7.5) || H > 21 || c.ui.openPanel || S.mailDay >= D && D < 2) return
  B.wrote = S.mailDay = D; leads.refresh(); c.save.write()
}
