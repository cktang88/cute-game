/** Nettle's cart (she sells) and Fennimore's table (he buys). */
import { designCards, designSample } from './jewelry/eye.ts'
import type { Ctx } from '../core/types.ts'
import { lazyIcon } from '../ui/journal.ts'
import { uiIcon } from '../ui/icons.ts'
import { DETAIL_INFO, FORM_INFO, type Detail, type Form } from './jewelry/spec.ts'
import { style } from './jewelry/bench.ts'
import { demand, demandNote, noteSale, table } from './market.ts'
import { forSale, sendFor } from './after.ts'
import { afford, did, h, S, warm } from './state.ts'
import { reward, sample, services } from './talk.ts'
const CSS = `.shop-ware { display: grid; grid-template-columns: 58px 1fr auto; gap: 12px; align-items: center; padding: 9px 0; border-bottom: 1.25px solid var(--line) } .shop-ware .cell { width: 58px } .shop-ware p { font-size: 15px; line-height: 1.25 } .shop-ware .btn { min-width: 84px }
.shop-deal { display: flex; flex-direction: column; gap: 4px } .shop-deal .shop-ware .btns { display: flex; gap: 6px } .shop-deal .count { font-weight: 700; color: var(--ink-faint); font-size: 14px }
@media (max-width: 620px) { .shop-ware { grid-template-columns: 58px minmax(0, 1fr) auto } .shop-ware:has(> .btns) { grid-template-columns: 58px minmax(0, 1fr); row-gap: 6px } .shop-ware > .btns { grid-column: 2; display: flex; gap: 6px; justify-content: flex-end } }`
let styled = false
const mix = (d: number, k: number) => { const x = Math.sin(d * 91.7 + k * 37.3) * 43758.5453; return x - Math.floor(x) }
const price = (n: number) => { const p = h('span', 'price'); p.innerHTML = uiIcon('petal'); p.append(String(n)); return p }
interface Ware { id: string; cost: number; n: number }
export function stockOf(ctx: Ctx): Ware[] {
  const d = ctx.clock.day; if (S.seller.day !== d) S.seller = { day: d, sold: {} }
  const w: Ware[] = [], put = (id: string, k: number, n: number) => { if (ctx.items.has(id)) w.push({ id, cost: Math.max(1, Math.round(ctx.items.get(id).value * k)), n: n - (S.seller.sold[id] ?? 0) }) }
  const grow = ['carrot', 'tomato', 'cabbage', 'pumpkin', 'strawberry', 'sunflower', 'bluebell', 'foxglove', 'blueberry', 'poppy']; const a = Math.floor(mix(d, 1) * 4), b = 4 + Math.floor(mix(d, 2) * 6); put(grow[a], 1.05, 6); put(grow[(a + 1) % 4], 1.05, 6); put(grow[b], 1.1, 4)
  put('driftwood', 1.25, 6); put('silver', 1.2, 4); if (S.sold > 3 || S.made > 4) put('gold', 1.2, 2); put('quartz', 1.15, 2); put('jade', 1.15, 2); const g = ['amber', 'amethyst', 'aquamarine', 'emerald', 'moonstone'][Math.min(4, Math.floor(mix(d, 3) * (3 + S.tier)))]; put(g, 1.3, 1); if (S.people.bettony?.met) put('jam', 1, 2)
  return w
}
export const CARDS: { form?: Form; detail?: Detail; cost: number; note: string }[] = [{ form: 'brooch', cost: 90, note: 'A pattern card. The pin goes at the back, she says, and looks at you as if you were about to ask.' }, { detail: 'wave', cost: 130, note: 'Somebody drew it on a long journey. You can tell where the road was bad.' }, { form: 'hairpin', cost: 110, note: 'From a cousin in the south who puts her whole hair up with one stick. Nettle has tried it. She does not wish to discuss it.' }, { form: 'lock', cost: 150, note: 'For a new baby, or anybody you would like to keep. The clouds go on top.' }, { detail: 'ginkgo', cost: 120, note: 'A pressed leaf, folded into a receipt. Trace it twice and it stops looking like a duck\'s foot.' }, { detail: 'knot', cost: 140, note: 'Two pages of diagrams and one of apology. Comes with the silk.' },
  { form: 'anklet', cost: 70, note: 'The card is damp at the bottom. She says that is how you know it was tested.' }, { form: 'cuff', cost: 80, note: 'For ears of any height. There is a drawing of an owl on the back, looking doubtful.' }, { form: 'tail', cost: 100, note: 'There is a note about frogs in the margin. It only says *ankle*.' }, { form: 'clasp', cost: 120, note: 'Left half on one side of the card, right half on the other. You have to fold it.' }, { form: 'belt', cost: 160, note: 'Nettle wore hers for a week and was asked the time by everybody. It was seven minutes out.' }]
function open(ctx: Ctx, id: string, title: string, draw: (e: HTMLElement) => void) { if (!styled) { style(CSS); styled = true } const e = h('div', 'shop-deal'); e.dataset.nopick = '' /* the E that ended the talk buys and sells nothing */; draw(e); ctx.ui.open({ id, title, element: e, width: 'narrow', side: 'right' }) }
const cell = (ctx: Ctx, id: string) => { const d = ctx.items.get(id), c = h('div', 'cell'), im = h('img'); lazyIcon(im, id); im.alt = ''; c.dataset.cat = d.category; c.append(im); return c }
const purse = (ctx: Ctx) => { const r = h('div', 'row soft', 'In your purse'); r.append(price(ctx.inventory.petals)); return r }
export function openSeller(ctx: Ctx) {
  const draw = (e: HTMLElement) => {
    e.replaceChildren(purse(ctx))
    for (const w of stockOf(ctx)) {
      const d = ctx.items.get(w.id), b = h('button', 'btn small'); b.append(price(w.cost)); b.disabled = w.n < 1 || ctx.inventory.petals < w.cost; b.setAttribute('aria-label', `Buy ${d.name} for ${w.cost}`)
      b.onclick = () => { if (stockOf(ctx).find(q => q.id === w.id)?.n !== w.n || w.n < 1 || !afford(ctx, w.cost)) return; S.seller.sold[w.id] = (S.seller.sold[w.id] ?? 0) + 1; ctx.inventory.add(w.id); ctx.audio.play('coin'); warm('nettle', 0.15); if (d.category === 'seed') did('seeds'); draw(e) }
      e.append(h('div', 'shop-ware', '', [cell(ctx, w.id), h('div', '', '', [h('div', 'h2', d.name), h('p', 'soft', w.n < 1 ? 'Gone. She is pretending not to mind.' : d.growsInto && d.category !== 'fruit' ? `${d.desc} Good to plant.` : d.desc)]), b]))
    }
    for (const x of forSale()) {
      const b = h('button', 'btn small'); b.append(price(x.cost)); b.disabled = ctx.inventory.petals < x.cost; b.setAttribute('aria-label', `Send for ${x.name.toLowerCase()}, ${x.cost} petals`); b.onclick = () => { if (!forSale().includes(x) || !afford(ctx, x.cost)) return; sendFor(ctx, x.id); ctx.audio.play('coin'); draw(e) }
      const i = h('div', 'cell'); i.innerHTML = uiIcon(x.id === 'sign' ? 'home' : 'journal'); e.append(h('div', 'shop-ware', '', [i, h('div', '', '', [h('div', 'h2', x.name), h('p', 'soft', x.note)]), b]))
    }
    for (const c of CARDS) {
      if (c.form && S.forms.includes(c.form) || c.detail && S.details.includes(c.detail)) continue
      const b = h('button', 'btn small'); b.append(price(c.cost)); b.disabled = ctx.inventory.petals < c.cost; b.onclick = () => { if (c.form && S.forms.includes(c.form) || c.detail && S.details.includes(c.detail) || !afford(ctx, c.cost)) return; reward(ctx, null, { form: c.form, detail: c.detail }); draw(e) }
      const i = cell(ctx, sample(c.form, c.detail)); e.append(h('div', 'shop-ware', '', [i, h('div', '', '', [h('div', 'h2', c.form ? `How to make ${FORM_INFO[c.form].label.toLowerCase().replace(/^(?=[aeiou])/, "an ").replace(/^(?!an )/, "a ")}` : `The ${DETAIL_INFO[c.detail!].label.toLowerCase()} pattern, for jewelry`), h('p', 'soft', c.note)]), b]))
    }
    for (const c of designCards(ctx.clock.day)) {
      const b = h('button', 'btn small'); b.append(price(c.cost)); b.disabled = ctx.inventory.petals < c.cost; b.onclick = () => { if (S.designs.includes(c.key) || !afford(ctx, c.cost)) return; reward(ctx, null, { design: c.key }); draw(e) }
      e.append(h('div', 'shop-ware', '', [cell(ctx, designSample(c.form, c.d.id)), h('div', '', '', [h('div', 'h2', `A drawing: ${c.d.label.toLowerCase()}, for ${c.form === 'earrings' ? 'the ears' : FORM_INFO[c.form].label.toLowerCase().replace(/^(?=[aeiou])/, 'an ').replace(/^(?!an )/, 'a ')}`), h('p', 'soft', c.d.note)]), b]))
    }
  }
  open(ctx, 'seller', 'Nettle\'s cart', draw)
}
const FANCY = ['flower', 'mushroom', 'gem', 'fruit', 'jewelry', 'nut', 'crop'] as const, WANT: Record<string, string> = { flower: 'Flowers, today. I have promised somebody an effect.', mushroom: 'Mushrooms. Do not ask which duke.', gem: 'Stones. Cut, uncut. I am feeling mineral.', fruit: 'Fruit. I am told it is good for one, and I would like to sell that idea to somebody.', jewelry: 'Jewelry, naturally. I have a gap in the velvet and it is making me sad.', nut: 'Nuts. Nettle must never know.', crop: 'Vegetables, honestly presented. I know. I surprised myself.' }
export const fancy = (ctx: Ctx) => FANCY[Math.floor(mix(ctx.clock.day, 5) * FANCY.length)]
export const offer = (ctx: Ctx, id: string, ahead = 0) => { const d = ctx.items.get(id); return Math.max(1, Math.round(d.value * (d.category === fancy(ctx) ? 1 : 0.75) * demand(ctx, id, ahead))) }
/** What he really pays for n of them, the tenth at less than the first. */
export const total = (ctx: Ctx, id: string, n: number) => { let s = 0; for (let k = 0; k < n; k++) s += offer(ctx, id, k); return s }
/** Asks once more, on the button itself. Moving away is a no. */
function sure(b: HTMLButtonElement, ask: string, yes: () => void) { let armed = 0; const was = [...b.childNodes], label = b.getAttribute('aria-label'), no = () => { armed = 0; b.replaceChildren(...was); if (label) b.setAttribute('aria-label', label) }; b.onclick = () => { if (armed) { if (performance.now() - armed > 350) yes(); return } armed = performance.now(); b.setAttribute('aria-label', 'Sure? ' + label); b.replaceChildren(ask + ' ', price(+(was.map(n => n.textContent).join(' ').match(/(\d+)\s*$/)?.[1] ?? 0))) }; b.onblur = () => { if (armed) no() }; b.onpointerleave = () => { if (armed) no() } }
export function openBuyer(ctx: Ctx) {
  const draw = (e: HTMLElement) => {
    const f = fancy(ctx), card = h('div', 'card lilac'), dear = (id: string) => ['gem', 'jewelry'].includes(ctx.items.get(id).category), T = table(ctx); card.append(h('p', '', WANT[f])); if (T.left <= 0) card.append(h('p', 'soft', 'He is out of petals for stones and jewelry until ' + (T.left > -110 ? 'tomorrow' : 'the day after tomorrow') + '. He will still take the fruit.')); e.replaceChildren(purse(ctx), card)
    const l = ctx.inventory.all().filter(i => { const d = ctx.items.get(i.id); return d.value > 0 && d.category !== 'furniture' && d.category !== 'keepsake' }).sort((a, b) => +(ctx.items.get(b.id).category === f) - +(ctx.items.get(a.id).category === f) || offer(ctx, b.id) - offer(ctx, a.id)); if (!l.length) e.append(h('p', 'soft', 'You have nothing he can pretend not to want.'))
    for (const i of l) {
      const d = ctx.items.get(i.id), o = offer(ctx, i.id), b = h('button', 'btn small'); b.append(price(o)); b.setAttribute('aria-label', `Sell ${d.name} for ${o}`); b.disabled = dear(i.id) && T.left <= 0; const go = (n: number) => { if (!ctx.inventory.remove(i.id, n)) return; const sum = total(ctx, i.id, n); if (dear(i.id)) T.left -= sum; noteSale(ctx, i.id, n); ctx.inventory.petals += sum; ctx.audio.play('sell'); ctx.events.emit('sale', { id: i.id, petals: sum, buyer: 'Fennimore' }); warm('fennimore', 0.1 * n); draw(e) }; i.id.startsWith('perfect-') ? sure(b, 'Your perfect one, for', () => go(1)) : b.onclick = () => go(1)
      if (i.n > 1) b.prepend('One for '); const bs = h('div', 'btns', '', [b]); if (i.n > 1 && !(dear(i.id) && (T.left <= 0 || total(ctx, i.id, i.n) > 200))) { const all = h('button', 'btn small quiet', `All ${i.n} for`); all.append(price(total(ctx, i.id, i.n))); all.setAttribute('aria-label', `Sell all ${i.n} for ${total(ctx, i.id, i.n)}`); sure(all, `Yes, all ${i.n}, for`, () => go(i.n)); bs.append(all) }
      e.append(h('div', 'shop-ware', '', [cell(ctx, i.id), h('div', '', '', [h('div', 'h2', d.name), h('div', 'count', demandNote(ctx, i.id) || (d.category === f ? 'Wanted today, at the full price' : i.n > 1 ? `${i.n} in the bag` : 'One in the bag'))]), bs]))
    }
  }
  open(ctx, 'buyer', 'Fennimore\'s table', draw)
}
export function setupSellers() { services.nettle = { label: 'What is on the cart?', run: openSeller }; services.fennimore = { label: 'I have a few things to sell.', run: openBuyer } }
