/** Field notes, "Orders": Ansel's order book lying open. Ruled ledger paper, his hand, and a tick where something is finished. What it holds comes from registerOrders. */
import type { Ctx } from '../core/types.ts'
import { el, esc, word } from './dom.ts'
import { lazyIcon, portrait } from './journal.ts'
import { orderBook, type Order } from './registry.ts'

export const hasBook = () => !!orderBook()
/** *so* is a later note of his, in the other ink. */
const say = (s: string) => esc(s.trim()).replace(/\*(.+?)\*/g, '<i>$1</i>')
/** One stroke of a pen: down, a wait at the bottom, and away. */
const TICK = '<svg class="pen" viewBox="0 0 64 56" role="img" aria-label="Done"><path pathLength="1" d="M7 31q6 3 12 17Q31 21 58 5"/></svg>'
const ticked = new Set<string>()
const pic = (ctx: Ctx, id: string) => { const i = el('img'); i.alt = ''; if (ctx.items.has(id)) lazyIcon(i, id); return i }
function takes(ctx: Ctx, o: Order) {
  const t = el('ul', 'takes'); t.setAttribute('aria-label', 'What it takes')
  if (o.done) { if (o.gave) { const li = el('li', 'gave'); li.append(pic(ctx, o.gave)); t.append(li) } return t }
  if (o.made) { const li = el('li', 'gave'); li.append(pic(ctx, o.made.item), el('span', 'pencil', say(o.made.note))); t.append(li); return t }
  for (const n of o.needs) { const li = el('li', n.have ? '' : 'none'); li.append(pic(ctx, n.item), el('span', '', `<b>${esc(n.name)}</b>${n.have ? `I have ${n.have === 1 ? 'one' : word(n.have)}` : 'None yet'}`)); t.append(li) }
  return t
}
export function ordersPage(ctx: Ctx, page: HTMLElement) {
  const b = orderBook()!, sheet = el('div', 'scroll ledger'); page.classList.add('one'); page.append(sheet); sheet.tabIndex = 0; sheet.setAttribute('aria-label', 'The order book')
  /* the open ones first, whatever the page number: they are what anybody opens it for */ const past = el('ul', 'past'); for (const p of b.past) past.append(el('li', '', say(p)))
  for (const o of b.orders) {
    const a = el('article', `entry${o.done ? ' done' : ''}${o.done && !ticked.has(o.who) ? ' fresh' : ''}`), t = el('div', 'said', `<h3>${esc(o.who)}</h3><p>${say(o.what)} ${say(o.paid)}</p>${o.margin && !o.done ? `<p class="margin">${say(o.margin)}</p>` : ''}`), f = el('span', 'led-face'); if (o.done) ticked.add(o.who)
    const u = portrait(o.who); if (u) { const i = el('img'); i.alt = ''; i.src = u; f.append(i) }
    a.append(f, t, takes(ctx, o), el('span', 'box', o.done ? TICK : '')); sheet.append(a)
  }
  if (b.stuck) sheet.append(el('div', 'wet', '<p>Two pages have got wet here and stuck together. They might come apart if they were left to dry.</p>'))
  sheet.append(el('p', 'sig', say(b.sig)), past)
}
