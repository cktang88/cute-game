/** How to come by what is still shut at the bench: who teaches it, where they are, how far along you are. All of it is read from the data, so that a new form, pattern, design or stone explains itself.
 *  `hintFor` gives the words, `hintCard` the card, `remind` makes it a lead. Other streams may use `hintCard` with a Hint of their own. */
import type { Ctx } from '../core/types.ts'
import { leads, type Spot } from '../core/leads.ts'
import { found } from '../explore/state.ts'
import { seamList } from '../gather/seams.ts'
import { wildSpawns } from '../gather/wild.ts'
import { poi, POIS } from '../world/layout.ts'
import { ready as ordered } from './ansel.ts'
import { bodies, body } from './folk.ts'
import { hints, style } from './jewelry/bench.ts'
import { DESIGNS, designOf } from './jewelry/designs.ts'
import { designCards, knows } from './jewelry/eye.ts'
import { decode, DETAIL_INFO, DETAILS, FORM_INFO, FORMS, GEM_INFO, VALLEY_GEMS, METAL_INFO, METALS, type Detail, type Form, type Gem, type Metal } from './jewelry/spec.ts'
import { PEOPLE } from './people/index.ts'
import type { Villager } from './people/types.ts'
import { CARDS, stockOf } from './sellers.ts'
import { h, person, S } from './state.ts'
import { seen } from './taste.ts'
import { BOARD } from './wants.ts'

export type Shut = 'form' | 'detail' | 'design' | 'metal' | 'gem' | 'finish' | 'chain' | 'cut' | 'full' | 'sprig'
export interface Hint {
  /** kind:id, for the reminder */ key: string; name: string; /** what it is good for */ note: string; /** where it comes from and how far along you are */ how: string
  /** it could be had, or brought a step nearer, today */ soon: boolean; /** where to go. None: nothing to go and find */ spot: Spot | null
  /** for the line under the day, verb first, about 34 letters */ step: string; /** the lead's title */ title: string
}
/** Places that teach a pattern by being found. */
export const LEARNT: [place: string, detail: Detail][] = [['grotto', 'crystal'], ['stones', 'moons']]
const N = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], num = (n: number) => N[n] ?? String(n), Cap = (t: string) => t.replace(/^./, c => c.toUpperCase())
const THEY: Record<string, [string, string]> = { isolde: ['She', 'her'], sable: ['She', 'her'], nettle: ['She', 'her'] }, they = (id: string) => THEY[id] ?? ['They', 'them']
const petals = (ctx: Ctx, cost: number) => ctx.inventory.petals >= cost ? `${cost} petals, which you have.` : `${cost} petals. You are ${cost - ctx.inventory.petals} short.`
const at = (id: string): Spot | null => { const b = bodies.find(q => q.v.id === id); return b ? { x: b.inside ? b.v.home.x : b.pos.x, z: b.inside ? b.v.home.z : b.pos.z } : null }
const by = (q: { x: number; z: number }) => { const p = POIS.reduce((a, b) => Math.hypot(b.x - q.x, b.z - q.z) < Math.hypot(a.x - q.x, a.z - q.z) ? b : a); return p.name.replace(/^The /, 'the ') }
const clock = (t: number) => { const k = Math.floor(t); return `${t % 1 >= 0.4 ? 'half past ' : ''}${num((k + 11) % 12 + 1)}` }
/** Where somebody keeps to, and when, from their own day. */
const cartHours = () => { const d = PEOPLE.find(v => v.id === 'nettle')!.day, i = d.findIndex(s => s.at === 'cart'), j = d.map(s => s.at).lastIndexOf('cart'); return [d[i].h, d[j + 1]?.h ?? 24] as const }
function cart(ctx: Ctx) { const [a, b] = cartHours(), t = ctx.clock.hour, open = t >= a && t < b; return { open, say: open ? 'Her cart is out now.' : `Her cart is out from ${clock(a)} in the morning until ${clock(b)}.` } }

/** Somebody teaches it as part of their story. */
function taught(ctx: Ctx, v: Villager, n: number): Pick<Hint, 'how' | 'soon' | 'spot' | 'step'> {
  const p = person(v.id), [she, her] = they(v.id), D = Math.floor(ctx.clock.day), spot = at(v.id), step = v.story[Math.min(p.story, n)], need = v.story[n].need
  if (!p.met) return { how: `${v.name} knows how. You have not met yet. Look for ${her} ${spot ? `by ${by(spot)}` : 'in the village'}.`, soon: true, spot, step: `Say hello to ${v.name}` }
  const left = n - p.story, short = need - p.f, fine = !step.if || step.if(seen(ctx, v, body(v.id)?.stop?.at ?? '')), today = D > (p.metDay ?? 0) && !(p.day === D && p.told) && D - p.storyDay >= Math.max(1, step.days ?? 0) && p.f >= step.need && fine
  const bond = short > 30 ? p.story ? `${she} does not tell this to everybody, and you are still everybody.` : `${she} has to know you better first, and so far you have mostly said good morning.` : short > 12 ? `${she} has to know you better first: you are neighbours, not friends yet.` : short > 0 ? `You are nearly friends, and nearly is the slow part.` : 'You are friends, so it is only a matter of days now.'
  const like = Object.entries(v.taste.gems).sort((a, b) => b[1]! - a[1]!)[0]?.[0] as Gem | undefined, do_ = !fine ? step.until ?? '' : today ? left ? `There is something ${she.toLowerCase()} would tell you today.` : `${she} would show you today, if you asked how ${she.toLowerCase()} is.` : short > 0 ? `Talk to ${her} once a day${like ? `, or give ${her} something with ${GEM_INFO[like].label} in it` : ''}.` : `Look in on ${her} tomorrow.`
  return { how: `${v.name} knows how. ${bond}${left > 0 ? ` ${Cap(num(left))} other ${left > 1 ? 'things come first, each on a day' : 'thing comes first, on a day'} of its own.` : ''} ${do_}`.trim(), soon: today, spot, step: `${today ? 'Talk to' : 'Get to know'} ${v.name}${today ? '' : ' better'}` }
}
const nowhere = { spot: null, step: '', soon: false }
const an = (w: string) => (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w
/** What to do about it, or null when it is already yours to use. `form` is the one on the bench, for a design. */
export function hintFor(ctx: Ctx, kind: Shut, id: string): Hint | null {
  const key = `${kind}:${id}`, D = ctx.clock.day, c = cart(ctx)
  if (kind === 'form' || kind === 'detail') {
    const f = kind === 'form' ? id as Form : undefined, d = kind === 'detail' ? id as Detail : undefined; if (f ? S.forms.includes(f) : S.details.includes(d!)) return null
    const I = f ? FORM_INFO[f] : DETAIL_INFO[d!], low = I.label.toLowerCase(), base = { key, name: I.label, note: I.note, title: f ? `How to make ${an(low)}` : `The ${low} pattern` }
    if (f === 'circlet' && ordered(ctx) === 'white') return { ...base, how: 'There is a drawing of one in the order book, for the third order. It wants white lavender, which comes up beside daisies, sometimes. Grow the lavender and the drawing will make sense.', soon: true, spot: { x: poi('home').x, z: poi('home').z }, step: 'Grow lavender next to daisies' }
    const place = LEARNT.find(l => l[1] === d)?.[0]; if (place) { const q = poi(place); return { ...base, how: found.has(place) ? `You have been to ${q.name}, so it will come back to you as soon as you are outdoors.` : `Nobody teaches this one. You learn it by going to ${q.name.replace(/^The /, 'the ')} and looking up.`, soon: true, spot: { x: q.x, z: q.z }, step: `Go to ${q.name.replace(/^The /, 'the ')}` } }
    const card = CARDS.find(k => f ? k.form === f : k.detail === d)
    if (card) { const more = d === 'wave' && S.done.length < 4 ? ` Or help ${num(4 - S.done.length)} more ${S.done.length === 3 ? 'neighbour' : 'neighbours'} from the notice board, and it comes as thanks.` : ''; return { ...base, how: `Nettle has the pattern card for it. ${petals(ctx, card.cost)} ${c.say}${more}`, soon: ctx.inventory.petals >= card.cost, spot: at('nettle'), step: `Buy the ${low} card from Nettle` } }
    for (const v of PEOPLE) { const n = v.story.findIndex(s => f ? s.gives?.form === f : s.gives?.detail === d); if (n >= 0) return { ...base, ...taught(ctx, v, n) } }
    if (d === 'wave') return { ...base, how: 'The notice board.', soon: true, spot: BOARD, step: 'Read the notice board' }
    return null
  }
  if (kind === 'design') {
    const [f, k] = id.split('.') as [Form, string], d = designOf(f, k); if (!d || knows(f, d)) return null
    const what = f === 'earrings' ? 'earrings' : FORM_INFO[f].label.toLowerCase(), base = { key, name: d.label, note: d.note, title: `${d.label}, ${f === 'earrings' ? 'for the ears' : an(what)}` }
    if (!S.forms.includes(f)) { const w = hintFor(ctx, 'form', f)!; return { ...base, how: `First you would have to know how to make ${an(what)}. ${w.how}`, soon: false, spot: w.spot, step: w.step } }
    const on = designCards(D).find(q => q.key === id); if (on) return { ...base, how: `Nettle has a drawing of it on the cart today, and tomorrow she may not. ${petals(ctx, on.cost)} ${c.say}`, soon: ctx.inventory.petals >= on.cost, spot: at('nettle'), step: 'Buy the drawing from Nettle' }
    const i = DESIGNS[f].filter(q => !knows(f, q)).sort((a, b) => a.add - b.add).findIndex(q => q.id === k), n = (i + 1) * 2 - S.made % 2, some = f === 'earrings' ? n > 1 ? 'pairs of earrings' : 'pair of earrings' : n > 1 ? `${what}s` : what
    return { ...base, how: `Your hands work this one out. Every second piece you finish shows them something new, the simplest first: ${n === 1 ? `the next ${some} you make should do it` : `about ${num(n)} more ${some}`}. Nettle sometimes has a drawing, too, and it would be this one sooner or later.`, soon: n === 1, spot: { x: 86.3, z: 98.5 }, step: `Make ${n === 1 ? 'one more' : num(n) + ' more'} ${some}` }
  }
  if (kind === 'metal' || kind === 'gem') {
    const m = kind === 'metal' ? METAL_INFO[id as Metal] : null, item = m?.item ?? id; if (ctx.inventory.count(item) > 0) return null
    const it = ctx.items.get(item), low = it.name.toLowerCase(), base = { key, name: m?.label ?? it.name, note: m?.note ?? it.desc, title: Cap(m ? m.label : low) + ' for the bench' }, w = stockOf(ctx).find(q => q.id === item && q.n > 0), buy = w ? `Nettle has some on the cart today, ${petals(ctx, w.cost)} ${c.say}` : ''
    const from = ctx.space.id === 'world' ? ctx.player.position : { x: poi('home').x, z: poi('home').z }, near = <T extends { x: number; z: number }>(l: T[]) => l.reduce<T | null>((a, q) => !a || Math.hypot(q.x - from.x, q.z - from.z) < Math.hypot(a.x - from.x, a.z - from.z) ? q : a, null)
    if (item === 'driftwood') { const s = near(wildSpawns.filter(q => q.id === item)); return { ...base, how: `Grass is free, but it has to be woven round something, and that is driftwood. It lies along the water${s ? `, some of it near ${by(s)}` : ''}. ${buy}`.trim(), soon: true, spot: s && { x: s.x, z: s.z, r: 12, look: { item, say: 'Pale bare sticks on the ground by the water' } }, step: 'Pick up driftwood by the water' } }
    if (m) return { ...base, how: `${buy || (id === 'gold' ? 'Nettle brings gold once she has seen that you mean it: four things sold, or five made.' : 'Nettle has sold all of hers today, and will have more tomorrow.')} A seam in the hills gives up a nugget now and then as well${id === 'silver' ? ', if you strike it cleanly' : ', though not often'}.`, soon: !!w && ctx.inventory.petals >= w.cost, spot: at('nettle'), step: w ? `Buy ${m.label.toLowerCase()} from Nettle` : 'Strike a seam in the hills' }
    const all = seamList.filter(s => s.gem === id), out = all.filter(s => D >= s.back), s = near(out)
    return { ...base, how: [s ? `The nearest seam of it is by ${by(s)}. Stand close and strike it.` : all.length ? 'You have had every seam of it there is. They grow back in three or four days.' : '', buy].filter(Boolean).join(' '), soon: !!s || !!w && ctx.inventory.petals >= w.cost, spot: s ? { x: s.x, z: s.z, r: 12, look: { item: id, say: 'Its colour shows in the clefts of a grey rock, knee high' } } : w ? at('nettle') : null, step: s ? `Find ${/^[aeiou]/.test(low) ? 'an' : 'a'} ${low}` : w ? `Buy ${low} from Nettle` : 'Wait for the seams to grow back' }
  }
  if (kind === 'sprig') return { key, name: 'White lavender', note: 'Woven round a circlet, on both sides of the stone.', title: 'White lavender', how: 'It comes up beside daisies, sometimes. Plant lavender in the garden with daisies next to it, and look every morning.', soon: true, spot: { x: poi('home').x, z: poi('home').z }, step: 'Grow lavender next to daisies' }
  if (kind === 'finish') return { key, name: 'Not on grass', note: 'Grass comes as it is.', how: 'This is something done to metal. Choose silver or gold further up, and it is yours at once.', title: '', ...nowhere }
  if (kind === 'chain') return { key, name: 'Not in grass', note: 'Grass is plaited, whatever you ask of it.', how: 'A chain wants metal. Choose silver or gold on the first page, and every kind of chain is yours.', title: '', ...nowhere }
  if (kind === 'full') return { key, name: 'No room for it', note: 'This design has all the stones it can carry.', how: 'Press one of the stones below and take it out, or choose a design with more places in it.', title: '', ...nowhere }
  return { key, name: 'Nothing to cut yet', note: 'Every cut wants a stone.', how: 'Choose a stone first, from the row above. The hills have some if the bag does not.', title: '', ...nowhere }
}
/** The first thing a drawn piece still wants before you can make one like it. */
export function hintOf(ctx: Ctx, id: string): Hint | null { const p = decode(id); return p && (hintFor(ctx, 'form', p.form) ?? (p.design ? hintFor(ctx, 'design', `${p.form}.${p.design}`) : null) ?? hintFor(ctx, 'detail', p.detail)) }
/** Everything still shut that somebody or some place gives. For the test, and for the gaps in the collection. */
export const shut = (): [Shut, string][] => [...FORMS.map(f => ['form', f] as [Shut, string]), ...DETAILS.map(d => ['detail', d] as [Shut, string]), ...FORMS.flatMap(f => DESIGNS[f].map(d => ['design', `${f}.${d.id}`] as [Shut, string])), ...METALS.map(m => ['metal', m] as [Shut, string]), ...VALLEY_GEMS.map(g => ['gem', g] as [Shut, string])]

// ---------------------------------------------------------------- the reminder, a lead like any other
let ctx: Ctx
const mine = () => { if (!S.remind) return null; const i = S.remind.indexOf(':'); return hintFor(ctx, S.remind.slice(0, i) as Shut, S.remind.slice(i + 1)) }
export function setupUnlock(c: Ctx) {
  ctx = c; Object.assign(hints, { hintFor, hintOf, hintCard }); let last: Hint | null = null
  leads.add({ id: 'learn', title: 'Something for the bench', status: () => { if (!S.remind) return 'hidden'; last = mine(); if (!last) { S.remind = ''; return 'done' } leads.get('learn')!.title = last.title; return 'open' }, at: () => last?.spot ?? null, steps: () => last ? [{ text: last.step, done: false }] : [] })
}
export function remind(k: string) { S.remind = S.remind === k ? '' : k; leads.refresh(); if (S.remind) leads.follow('learn') }

// ---------------------------------------------------------------- the card
const CSS = `.shop-how{display:flex;flex-direction:column;gap:7px;padding:15px 17px 14px;border-radius:var(--radius-s);background:var(--panel);color:var(--ink);text-align:left;box-shadow:0 0 0 1.25px var(--line)}.shop-how .top{display:flex;gap:12px;align-items:center}.shop-how img{width:76px;height:76px;object-fit:contain;flex:none}.shop-how .h1{font-size:23px;line-height:1.1}.shop-how p{line-height:1.35}.shop-how .soft{font-size:var(--t-s)}.shop-how .row{gap:8px;flex-wrap:wrap;margin-top:3px}`
let styled = false
/** `pic` is an item id: shown when nothing larger shows the thing. */
export function hintCard(c: Ctx, x: Hint, pic = '') {
  if (!styled) { style(CSS); styled = true }
  const e = h('div', 'shop-how'), top = h('div', 'top'), words = h('div', '', '', [h('div', 'h1', x.name), h('div', 'soft', x.note)]); e.setAttribute('role', 'status')
  if (pic) { const im = h('img'); im.alt = ''; im.src = c.items.icon(pic); top.append(im) } top.append(words); e.append(top, h('p', '', x.how))
  if (x.step) {
    const row = h('div', 'row'), r = h('button', 'btn small'), draw = () => { const on = S.remind === x.key; r.textContent = on ? 'Reminding you' : 'Remind me'; r.setAttribute('aria-pressed', String(on)) }; draw(); r.onclick = () => { remind(x.key); c.audio.play(S.remind ? 'set' : 'ui-close'); draw() }
    if (x.spot) { const m = h('button', 'btn small quiet', 'Show me on the map'); m.onclick = () => { c.audio.play('ui-click'); c.ui.close(); c.events.emit('map:show', { x: x.spot!.x, z: x.spot!.z, name: x.step || x.name }) }; row.append(r, m) } else row.append(r)
    e.append(row)
  }
  return e
}
