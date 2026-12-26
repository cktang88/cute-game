/** Which designs you know, how the next one is learnt, who leans which way, and a designer's eye for "Surprise me". */
import type { Ctx } from '../../core/types.ts'
import { S } from '../state.ts'
import { DESIGNS, SIZE_INFO, designOf, type Design } from './designs.ts'
import { chained, SMOOTH, FORMS, GEMS, encode, hash, type Chain, type Cut, type Detail, type Finish, type Form, type Gem, type Metal, type Piece, type Setting, type Size } from './spec.ts'

export const knows = (f: Form, d: Design) => !!d.known || S.designs.includes(`${f}.${d.id}`)
export const knownDesigns = (f: Form) => DESIGNS[f].filter(d => knows(f, d))
/** Ounces, near enough: how many pieces of metal a size takes. */
export const metalFor = (p: Pick<Piece, 'design' | 'size'>) => p.design ? ({ s: 1, m: 1, l: 2, xl: 3 } as const)[p.size ?? 'm'] : 1
/** A piece that shows a design off, for its picture on a card. */
export const designSample = (f: Form, id: string) => { const d = designOf(f, id)!, n = Math.max(d.stones[0], Math.min(3, d.stones[1])), h = hash(id), a = GEMS[h % 8], b = GEMS[(h + 3) % 8], stones = Array.from({ length: n }, (_, i) => i ? b : a); return encode({ form: f, design: id, size: 'm', metal: h % 3 ? 'gold' : 'silver', stones, cuts: stones.map((_, i) => i ? 'round' : 'oval'), setting: 'rim', finish: 'bright', detail: 'plain', quality: 1 }) }
/** Learns `form.design`. False if it was known, or there is no such thing. */
export function learnDesign(ctx: Ctx, key: string, msg = 'A new design, for the bench at home or the one by the stall.') {
  const [f, id] = key.split('.') as [Form, string], d = DESIGNS[f] && designOf(f, id); if (!d || knows(f, d)) return false
  S.designs.push(key); S.untried.push(key as Form); ctx.ui.toast(msg, { kind: 'good', title: `${d.label}, for ${f === 'earrings' ? 'the ears' : `a ${f}`}`, icon: designSample(f, id) }); return true
}
/** What practice would teach next: cheapest first, in the form just made, or another you know. */
export const nextDesign = (f: Form): string | null => { for (const g of [f, ...S.forms]) { const d = DESIGNS[g].filter(x => !knows(g, x)).sort((a, b) => a.add - b.add)[0]; if (d) return `${g}.${d.id}` } return null }
/** Two designs a day on the cart, other ones every third day. */
export function designCards(day: number) {
  const all = S.forms.flatMap(f => DESIGNS[f].filter(d => !knows(f, d)).map(d => ({ key: `${f}.${d.id}`, form: f, d }))), k = Math.floor(day / 3)
  return all.sort((a, b) => hash(a.key + k) - hash(b.key + k)).slice(0, 2).map(x => ({ ...x, cost: 40 + x.d.add * 4 }))
}
/** Who likes it big, and who likes which shapes. Small sums: the stones still matter most. */
const LEAN: Record<string, { size: [number, number, number, number]; likes: string[]; not?: string[] }> = {
  tilly: { size: [0.05, 0.08, 0, -0.1], likes: ['beads', 'leaf', 'cluster', 'coil', 'hoop', 'locket'], not: ['cocktail', 'girandole'] },
  osric: { size: [0, 0.05, 0.05, -0.05], likes: ['signet', 'long', 'crescent', 'drop', 'moon', 'station'], not: ['odd'] },
  bettony: { size: [-0.08, 0, 0.1, 0.12], likes: ['cluster', 'chandelier', 'cocktail', 'dome', 'jhumka', 'collar', 'festoon'], not: ['threader', 'open'] },
  nettle: { size: [0.12, 0.04, -0.05, -0.12], likes: ['huggie', 'stack', 'stud', 'open', 'climber'], not: ['girandole', 'cocktail'] },
  fennimore: { size: [-0.12, 0, 0.1, 0.15], likes: ['cocktail', 'girandole', 'toi', 'full', 'signet', 'riviere', 'medal'], not: ['beads'] },
  dorrit: { size: [0.1, 0.06, -0.03, -0.12], likes: ['threader', 'open', 'poesy', 'climber', 'half'], not: ['chandelier'] },
  marlow: { size: [0.04, 0.08, 0, -0.08], likes: ['hoop', 'coil', 'signet', 'poesy', 'torc', 'medal'], not: ['tassel'] },
  barnaby: { size: [0.04, 0.05, 0.04, 0], likes: ['poesy', 'leaf', 'crescent', 'trilogy', 'dome', 'lavalier', 'moon'], not: ['odd'] },
  isolde: { size: [-0.05, 0.03, 0.1, 0.1], likes: ['girandole', 'chandelier', 'tassel', 'long', 'crossover', 'toi', 'choker', 'sautoir', 'pair'], not: ['signet'] },
  sable: { size: [0.06, 0.1, 0, -0.15], likes: ['solitaire', 'half', 'signet', 'drop', 'stud', 'solo', 'choker'], not: ['odd', 'jhumka', 'tassel'] },
  wick: { size: [0.1, 0.05, 0, -0.08], likes: ['coil', 'jhumka', 'odd', 'threader', 'stack', 'tassel'], not: ['cocktail'] },
}
export const leaning = (who: string, p: Piece) => { const l = p.design ? LEAN[who] : undefined; return l ? l.size[(['s', 'm', 'l', 'xl'] as Size[]).indexOf(p.size ?? 'm')] + (l.likes.includes(p.design!) ? 0.16 : l.not?.includes(p.design!) ? -0.16 : 0) : 0 }
/** Stones that look well beside each other, main one first. */
const BESIDE: Record<Gem, Gem[]> = { quartz: ['moonstone', 'jade', 'amethyst'], amber: ['jade', 'moonstone', 'aquamarine'], amethyst: ['moonstone', 'jade', 'quartz'], aquamarine: ['moonstone', 'quartz', 'amber'], emerald: ['moonstone', 'amber', 'quartz'], moonstone: ['aquamarine', 'amethyst', 'emerald'], sunopal: ['moonstone', 'aquamarine', 'jade'], jade: ['amber', 'quartz', 'moonstone'], pearl: ['carnelian', 'seaglass', 'jade'], seaglass: ['pearl', 'quartz', 'aquamarine'], carnelian: ['pearl', 'jade', 'moonstone'], malachite: ['pearl', 'amber', 'carnelian'] }
const WARM: Gem[] = ['amber', 'quartz', 'sunopal', 'jade', 'emerald', 'carnelian', 'malachite'], BUSY: Detail[] = ['filigree', 'knot', 'crystal', 'moons'], FULL: Setting[] = ['lotus', 'ruyi', 'pearls', 'moongate']
/** Something good out of what is in the bag: one stone leads, the others agree with it, and only one thing at a time is loud. */
export function surprise(bag: (g: Gem) => number, metals: Metal[], rnd = Math.random): Omit<Piece, 'quality'> | null {
  const any = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)], have = GEMS.filter(g => bag(g) > 0); if (!have.length || !metals.length) return null
  const total = have.reduce((a, g) => a + bag(g), 0), forms = S.forms.filter(f => (FORMS as readonly string[]).includes(f)), form = any(forms), D = any(knownDesigns(form).filter(d => d.stones[0] <= total)) as Design | undefined
  const main = any(have), left = new Map(have.map(g => [g, bag(g)])), use = (g: Gem) => { left.set(g, left.get(g)! - 1); return g }, stones = [use(main)], n = Math.min(total, Math.max(D?.stones[0] ?? 1, any([1, 1, 3, 3, 5].filter(k => k <= (D?.stones[1] ?? 3)))))
  const second = [...BESIDE[main], main, ...have].find(g => (left.get(g) ?? 0) >= n - 1) ?? null
  while (stones.length < n) { const g = second && left.get(second)! > 0 ? second : [...BESIDE[main], ...have].find(x => (left.get(x) ?? 0) > 0); if (!g) break; stones.push(use(g)) }
  const bead = (g: Gem): Cut => g === 'pearl' ? 'bead' : 'dome', smooth = ['jade', 'moonstone', 'amber', 'sunopal', 'carnelian', 'malachite'].includes(main), lead: Cut = SMOOTH.has(main) ? bead(main) : any(smooth ? ['dome', 'oval', 'dome', 'pear'] : ['round', 'oval', 'cushion', 'pear', 'step']), side: Cut = stones[1] && ['jade', 'moonstone'].includes(stones[1]) ? 'dome' : 'round', cuts = stones.map((g, i) => !i ? lead : SMOOTH.has(g) ? bead(g) : side)
  const metal = any(metals.filter(m => m !== 'grass').length && rnd() < 0.85 ? metals.filter(m => m === (WARM.includes(main) ? 'gold' : 'silver')).concat(metals.filter(m => m !== 'grass')) : metals), loud = rnd()
  // a fancy seat, or fancy work, or many stones: never all three
  const setting = stones.length < 4 && loud < 0.4 ? any(FULL) : any(['rim', 'claw', 'rim'] as Setting[]), quiet = S.details.filter(d => !BUSY.includes(d)), detail = loud < 0.4 || stones.length > 4 ? 'plain' : any(loud > 0.8 ? S.details : quiet)
  const finish: Finish = metal === 'grass' ? 'bright' : detail === 'plain' ? any(['bright', 'bright', 'old']) : any(['bright', 'old', 'kingfisher'])
  return { form, metal, stones, cuts, setting, finish, detail, ...(D ? { design: D.id, size: any(['s', 'm', 'm', 'l'] as Size[]), ...(chained(form, D.id) && stones.length < 4 ? { chain: any(['cable', 'cable', 'curb', 'box', 'rope', 'bar'] as Chain[]) } : {}) } : {}) }
}
export { SIZE_INFO }
