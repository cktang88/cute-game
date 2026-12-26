/** The two leads the farm has: a first day in the garden, and the first loaf. Steps are read from the garden itself, so doing things in another order is fine. */
import type { Ctx } from '../core/types.ts'
import { leads, type Spot, type Step } from '../core/leads.ts'
import { valley } from '../core/valley.ts'
import { LOAF, HOP } from './bread.ts'
import { wildSpawns } from './wild.ts'

type Deed = 'been' | 'pulled' | 'dug' | 'planted' | 'watered' | 'slept' | 'picked' | 'kneaded' | 'baked'
const deeds = new Set<Deed>()
/** Something was done for the first time. */
export function did(d: Deed) { if (!deeds.has(d)) deeds.add(d) }
interface Bed { x: number; z: number; tilled: boolean; id: string | null; stage: number; wet: number; bed: number; tree: boolean }
/** Out in the valley the way is to your door, indoors to the bed itself. */
/** Fetched once the game runs: the house imports us in turn, and must be read first. */
let H: typeof import('../house/home.ts') | null = null
const bedSpot = (c: Ctx): Spot => { const b = c.space.id === 'house' ? H?.home.items.find(p => H!.furn(p)?.bed) : null; return b ? { x: b.x, z: b.z, space: 'house' } : DOOR }
const rangeSpot = (c: Ctx): Spot => { const b = c.space.id === 'house' ? H?.home.items.find(p => p.id === 'range') : null; return b ? { x: b.x, z: b.z, space: 'house' } : DOOR }
const GATE: Spot = { x: -20, z: 67.45 }, DOOR: Spot = { x: -8, z: 66.5 }, spot = (p?: { x: number; z: number }): Spot | null => p ? { x: p.x, z: p.z } : null
export function guideSetup(c: Ctx, plots: readonly Bed[], mine: (b: number) => boolean) {
  void import('../house/home.ts').then(m => { H = m })
  c.save.slice<{ deeds: Deed[] }>('farm-guide', { save: () => ({ deeds: [...deeds] }), load: d => { deeds.clear(); d.deeds.forEach(q => deeds.add(q)) } })
  c.events.on('crop:plant', () => did('planted')); c.events.on('crop:harvest', () => did(deeds.has('slept') ? 'picked' : 'pulled')); c.events.on('day', () => { if (deeds.has('planted') && deeds.has('watered')) did('slept') })
  const beds = () => plots.filter(p => !p.tree && mine(p.bed)), n = (...ids: string[]) => ids.reduce((a, id) => a + c.inventory.count(id), 0)
  const day1 = (): Step[] => {
    const all = beds(), has = (d: Deed) => deeds.has(d), planted = has('planted'), ripe = all.find(p => p.id && p.stage === 4), empty = all.filter(p => p.bed === 1), dug = empty.filter(p => p.tilled || p.id).length, thirsty = all.filter(p => p.id && p.stage < 4), dry = thirsty.find(p => p.wet <= 0.2)
    if (planted && !dry) did('watered') // rain did it, or the soil was damp already
    { const q = c.player.position; if (c.space.id === 'world' && q.x > -32.4 && q.x < -19.2 && q.z > 61 && q.z < 74.5) did('been') }
    const done = has('picked'), slept = done || has('slept')
    return [
      { text: 'Go through the rose arch', done: done || has('been') || has('pulled') || planted, at: GATE },
      { text: 'Pull a carrot. It is its own seed', done: slept || has('pulled') || planted, at: spot(all.find(p => p.stage === 4 && p.id === 'carrot') ?? ripe) },
      { text: 'Dig four squares of the empty bed', done: slept || planted || dug >= 4, count: `${Math.min(4, dug)} of 4`, at: spot(empty.find(p => !p.tilled) ?? empty[0]) },
      { text: 'Plant something in the dug soil', done: slept || planted, at: spot(all.find(p => p.tilled && !p.id) ?? empty[0]) },
      { text: 'Water what is dry in the beds', done: slept || has('watered') && !dry, count: dry ? `${thirsty.filter(p => p.wet <= 0.2).length} left` : undefined, at: spot(dry ?? empty[0]) },
      c.clock.hour >= 6 && c.clock.hour < 17 ? { text: 'Leave it to grow until evening', done: slept, at: bedSpot(c), short: 'It does that by itself. Or take a nap, that passes the time' } : { text: 'Go to bed, it grows overnight', done: slept, at: bedSpot(c) },
      { text: ripe ? 'Pick what has ripened' : dry ? 'Water it once more' : 'Give it a few more hours', done, at: spot(ripe ?? dry ?? empty[0]) },
    ]
  }
  leads.add({
    id: 'garden', title: 'Your first day in the garden', who: 'Dorrit', letter: 'The last tenant left carrots in, and they\'re ready. It\'s round the side of your house, through the rose arch. Pull one, it\'s its own seed, and then dig the empty bed next to it. I run past every morning, so I\'ll see. Dorrit.',
    status: () => { const s = day1(); return deeds.has('picked') || !deeds.size && c.clock.day > 4 /* an old save that knows all this */ ? 'done' : s[0].done ? 'open' : 'new' }, at: () => GATE, steps: day1,
  })
  const wheat = () => n('wheat', 'perfect-wheat'), flour = () => Math.max(n('flour'), n('flour-fine'))
  leads.add({
    id: 'bread', title: 'The first bread', who: 'Tilly', letter: 'The stones are turning, so I need something to put under them. Wheat. It has gone wild all round my mill. Bring four ears to the hopper by my door, and you go home with flour for a loaf. Tilly.',
    status: () => { if (n('bread', 'bread-fine')) did('baked'); return deeds.has('baked') ? 'done' : !valley.has('mill') ? 'hidden' : wheat() || flour() || deeds.has('kneaded') ? 'open' : 'new' }, at: () => ({ x: HOP.x, z: HOP.z }),
    steps: () => {
      const in_ = deeds.has('kneaded'), f = in_ || flour() >= LOAF, need = LOAF * 2 - Math.min(LOAF, flour()) * 2, p = c.player.position, near = wildSpawns.filter(s => s.id === 'wheat' && s.on).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]
      return [
        { text: 'Gather wheat', count: `${Math.min(need, wheat())} of ${need}`, done: f || wheat() >= need, at: spot(near) },
        { text: 'Tip it into the hopper at the mill', done: f, at: { x: HOP.x, z: HOP.z } },
        { text: 'Bake a loaf in your kitchen', done: in_, at: rangeSpot(c) },
        { text: 'When the dough has risen, see to it at the range', done: false, at: rangeSpot(c) },
      ]
    },
  })
}
