/** The page at the range: what is asked for, what can be made again with one press, what can be made now, what wants fetching; and beside it the one that is chosen. */
import './page.css'
import type { Ctx } from '../core/types.ts'
import { weekday } from '../core/week.ts'
import { S } from '../shop/state.ts'
import { body } from '../shop/talk.ts'
import { answers, WANTS } from '../shop/wants.ts'
import { btn, cap, el, esc } from '../ui/dom.ts'
import { lazyIcon } from '../ui/journal.ts'
import { focusables } from '../ui/panels.ts'
import { valley } from '../core/valley.ts'
import { best, filling, plain } from './fillings.ts'
import { encode } from './goods.ts'
import { again, alsoHere, awake, bakeAgain, CAN, canAgain, count, enough, finishLoaf, flour, flourCard, fruits, jarCard, many, most, per, start, titled, trayRow, WHERE, WORD } from './kitchen.ts'
import { have } from './orders.ts'
import { recipe, RECIPES, type Recipe } from './recipes.ts'
import { B, knows, now, ready } from './state.ts'
const known = () => RECIPES.filter(r => CAN.includes(r.id) && knows(r.id)), name = (r: Recipe) => r.id === 'tart' ? 'Fruit tart' : titled(r)
const can = (c: Ctx, r: Recipe) => enough(c, r) && (!r.fill || !!fruits(c, r).length) && (r.id !== 'sourdough' || awake(c))
const usual = (c: Ctx, r: Recipe) => encode(r.id, r.fill ? [fruits(c, r)[0] ?? (r.fill.only ? 'hazelnut' : 'plum')] : [], 'g')
const ordered = (r: Recipe) => B.order?.r === r.id
/** Papers on the notice board that a bake would answer. Only those that ask for something to eat: a yellow loaf is not what Wick means by yellow. */
const EATEN = ['party', 'apology']
const board = (c: Ctx, id: string) => { const open = S.wants.map(w => w.key).filter(k => EATEN.includes(k)); if (!open.length) return []; const yes = answers(c, [id]).filter(a => open.includes(a[0] as string) && (a[1] as number) > 0).map(a => a[0]); return WANTS.filter(w => yes.includes(w.key)) }
/** The first thing it is short of, in a word or two. */
const short = (c: Ctx, r: Recipe) => { const k = Object.entries(r.needs).find(([i, n]) => count(c, i) < n * many(r))?.[0]; return k ? c.items.get(k).name.toLowerCase() : r.fill && !fruits(c, r).length ? r.fill.only ? 'nuts' : 'fruit' : 'the starter' }
let root: HTMLElement | null = null, chosen = ''
const picks: string[] = []
/** `id` opens it at one recipe. */
export function openKitchen(c: Ctx, id?: string) {
  if (id) { if (id !== chosen) picks.length = 0; chosen = id } if (root?.isConnected && c.ui.openPanel === 'bake') { draw(c); return }
  picks.length = 0; if (!id) { const l = known(), o = l.find(r => ordered(r) && have(c) < B.order!.n && can(c, r)); chosen = (o ?? l.find(r => r.id === chosen && can(c, r)) ?? /* the first thing of all is a tart, as Bettony's letter has it */ l.find(r => r.id === 'tart' && !B.made.tart && can(c, r)) ?? l.find(r => can(c, r)) ?? l[0]).id }
  root = el('div', 'bakery'); draw(c); c.ui.open({ id: 'bake', title: 'Baking', element: root, width: 'wide', side: 'right', onClose: () => { root = null } })
}
function draw(c: Ctx) {
  const r = root!, y = r.querySelector('.scroll')?.scrollTop ?? 0, z = r.querySelector('.about')?.scrollTop ?? 0, had = r.contains(document.activeElement) ? document.activeElement as HTMLElement : null, was = had && key(had), same = r.dataset.id === chosen
  const left = el('div', 'col leftcol'), sc = el('div', 'col scroll'), split = el('div', 'split'); left.append(sc); split.append(left, detail(c)); list(c, sc); r.replaceChildren(split); r.dataset.id = chosen; sc.scrollTop = y; if (same) r.querySelector('.about')!.scrollTop = z
  /* the paw stays on the same button; if that one is gone or off, on something that only looks, never on the next thing that bakes */
  if (had) (focusables(r).find(b => key(b) === was) ?? r.querySelector<HTMLElement>('.bk-tile.on'))?.focus({ preventScroll: true })
}
const key = (e: HTMLElement) => e.dataset.f ?? e.dataset.tray ?? `${e.closest('.card')?.querySelector('.h2')?.textContent}|${e.textContent}`
function tile(c: Ctx, id: string, title: string, under: string, f: string, go: () => void, badge = '') {
  const b = btn(`<span class="cell"><img alt="">${badge && `<span class="n">${badge}</span>`}</span><b>${esc(title)}</b><small>${under}</small>`, go, 'bk-tile'); (b.firstElementChild as HTMLElement).dataset.cat = 'baked'; b.dataset.f = f; lazyIcon(b.querySelector('img')!, id); return b
}
function list(c: Ctx, sc: HTMLElement) {
  const l = known(), head = (t: string, note = '') => sc.append(el('div', 'bk-head', `<span class="h2">${t}</span>${note && `<span class="soft">${note}</span>`}`)), grid = (...t: HTMLElement[]) => { const g = el('div', 'bk-grid'); g.append(...t); sc.append(g) }
  const show = (r: Recipe) => () => { c.audio.play('ui-hover'); if (chosen !== r.id) picks.length = 0; chosen = r.id; draw(c); if (root!.querySelector('.split')!.scrollHeight > root!.clientHeight + 4) root!.querySelector('.detail')!.scrollIntoView({ block: 'nearest' }) }
  for (const d of B.doughs) { const r = recipe(d.r)!, ok = ready(c, d), wait = (r.prove ?? 0) - (now(c) - d.at), k = el('div', 'card marigold'); k.append(el('div', 'h2', `${d.n ? `${cap(WORD[d.n])} times ${titled(r).toLowerCase()}` : titled(r)}, under a cloth`), el('p', 'soft', ok ? 'It has doubled, and is looking out from under the edge.' : wait > 1 ? 'Rising. More than an hour yet. Go and do something else.' : 'Rising. Less than an hour yet.')); if (ok) { const b = btn('Shape it and bake it', () => { c.ui.close('bake'); void finishLoaf(c, d) }, 'btn main'); b.dataset.focus = ''; const row = el('div', 'row'); row.append(b); if (B.last[d.r]) row.append(btn('Bake it like last time', () => bakeAgain(c, d), 'btn')); k.append(row) } sc.append(k) }
  if (flour(c) < 2) sc.append(flourCard(c))
  const o = B.order, asked: HTMLElement[] = [], line = (r: Recipe, who: string, text: string, f: string) => { const b = btn(`<span class="cell"><img alt=""></span><span><b>${esc(who)}</b><br>${esc(text)}</span>`, show(r), 'bk-ask'); (b.firstElementChild as HTMLElement).dataset.cat = 'baked'; b.dataset.f = f; b.classList.toggle('on', chosen === r.id); lazyIcon(b.querySelector('img')!, usual(c, r)); asked.push(b) }
  if (o && knows(o.r)) { const r = recipe(o.r)!, n = have(c), who = body(o.who)?.v.name ?? 'Somebody'; line(r, `${who}, by ${weekday(o.day)}`, n >= o.n ? `${name(r)}. It is in your bag, and wants delivering.` : `${o.n > 1 ? `${cap(WORD[o.n])} of these: ` : ''}${o.n > 1 ? name(r).toLowerCase() : name(r)}${o.salt ? ', with sea salt on it' : ''}. ${n ? `${cap(WORD[n])} of them in your bag. ` : ''}${can(c, r) ? 'You can make it now.' : `It wants ${short(c, r)}.`}`, 'ask') }
  const papers = new Set<string>(); for (const r of [...l].sort((a, b) => +can(c, b) - +can(c, a) || c.items.get(usual(c, a)).value - c.items.get(usual(c, b)).value)) { for (const w of board(c, usual(c, r))) if (!papers.has(w.key)) { papers.add(w.key); line(r, `${body(w.by)?.v.name ?? 'Somebody'}, on the notice board`, `${w.text} ${c.inventory.all().some(i => i.id.startsWith('bk_') && board(c, i.id).includes(w)) ? 'Something in your bag would do.' : 'Anything out of your oven would do.'}`, 'paper' + w.key) } }
  if (asked.length) { head('Asked for'); sc.append(...asked) }
  const re = l.filter(r => canAgain(c, r)).sort((a, b) => +ordered(b) - +ordered(a) || B.made[b.id] - B.made[a.id]).slice(0, 5)
  if (re.length) { head('The same again', 'One press. Your paws know the way.'); grid(...re.map(r => { const q = B.last[r.id], id = encode(r.id, q.fills, q.tone), n = r.makes * many(r), t = tile(c, id, c.items.get(id).name, r.prove ? 'dough, for later' : `${n > 1 ? n + ', at ' : ''}about ${c.items.get(id).value}${n > 1 ? ' each' : ' petals'}`, 'again' + r.id, () => again(c, r), n > 1 ? `+${n}` : ''); t.setAttribute('aria-label', `The same again: ${n > 1 ? n + ' of ' : ''}${c.items.get(id).name}`); return t })) }
  const bag = (r: Recipe) => c.inventory.all().reduce((a, i) => a + (i.id.startsWith(`bk_${r.id}.`) ? i.n : 0), 0)
  const plainTile = (r: Recipe, off: boolean) => { const n = bag(r), t = tile(c, usual(c, r), name(r), off ? `wants ${esc(short(c, r))}` : `${r.makes > 1 ? r.makes + ', at ' : ''}about ${c.items.get(usual(c, r)).value}${r.makes > 1 ? ' each' : ' petals'}`, 'r' + r.id, show(r), n ? String(n) : ''); t.classList.toggle('off', off); t.classList.toggle('on', chosen === r.id); t.setAttribute('aria-pressed', String(chosen === r.id)); t.dataset.recipe = r.id; if (n) t.title = `${n} in your bag`; return t }
  const yes = l.filter(r => can(c, r)), no = l.filter(r => !can(c, r)); if (yes.length) { head('You can make now'); grid(...yes.map(r => plainTile(r, false))) }
  if (no.length) { head('Something is missing', 'Choose one to see where it is found.'); grid(...no.map(r => plainTile(r, true))) }
  if (flour(c) >= 2 && !valley.has('mill')) { const k = flourCard(c); k.classList.remove('marigold'); sc.append(k) }; sc.append(jarCard(c)); const also = alsoHere(c); if (also.childElementCount) sc.append(also)
  const locked = RECIPES.filter(r => CAN.includes(r.id) && !knows(r.id) && !/^(walnutbread|sourdough)$/.test(r.id)).sort((a, b) => (a.after ?? 99) - (b.after ?? 99)); if (locked.length) { head('Not yet'); const u = el('div', 'bk-not'); for (const r of locked) u.append(el('p', '', `<b>${name(r)}</b> <span class="soft">${esc(r.how)}${r.after ? ` (${Math.min(B.sold, r.after)} of ${r.after})` : ''}</span>`)); sc.append(u) }
}
function detail(c: Ctx) {
  const r = recipe(chosen)!, k = el('aside', 'detail card'), about = el('div', 'about'), acts = el('div', 'acts'), ok = enough(c, r), fr = fruits(c, r), asleep = r.id === 'sourdough' && !awake(c), first = B.first['bk_' + r.id]
  const im = el('img', 'bk-pic') as HTMLImageElement; im.alt = ''; lazyIcon(im, usual(c, r)); const price = el('p', 'bk-price'), worth = (id: string) => { price.textContent = `${r.makes > 1 ? `${r.makes} at a time, about` : 'About'} ${c.items.get(id).value} petals${r.makes > 1 ? ' each' : ''}` }; worth(usual(c, r))
  const need = Object.entries(r.needs).map(([i, n]) => { const h = count(c, i), w = n * many(r); return `<li class="${h < w ? 'no' : ''}"><span>${w} ${esc(c.items.get(i).name.toLowerCase())}</span><span class="soft">${h ? `${h} in the bag` : 'none in the bag'}</span></li>` }); if (r.fill) need.push(`<li class="${fr.length ? '' : 'no'}">${r.fill.each * many(r)} ${most(r) > 1 ? 'of one fruit, or of two together' : `of any one ${r.fill.only ? 'nut' : 'fruit'}`}</li>`)
  about.append(im, el('div', 'h2', name(r)), el('p', 'soft', esc(r.desc)), price); if (ordered(r)) about.append(el('p', '', `<b>${esc(body(B.order!.who)?.v.name ?? 'Somebody')} asked for ${B.order!.n > 1 ? `${WORD[B.order!.n]} of these` : 'this'}, by ${weekday(B.order!.day)}.</b>`)); about.append(el('ul', 'bk-needs', need.join('')))
  const main = (t: string, go: () => void, on: boolean) => { const b = btn(t, go, 'btn main'); b.disabled = !on; b.dataset.f = 'main'; if (on && !B.doughs.some(d => ready(c, d))) b.dataset.focus = ''; acts.append(b); return b }
  if (!r.fill) {
    main(asleep ? B.jar ? `${esc(B.jar.name)} is asleep` : 'It needs a starter first' : r.prove ? 'Make the dough' : 'Make it now', () => start(c, r, []), ok && !asleep)
    if (r.id === 'country' && !knows('walnutbread')) for (const id of fruits(c, recipe('walnutbread')!)) { const q = btn(`What if ${esc(c.items.get(id).name.toLowerCase())}s went in?`, () => start(c, recipe('walnutbread')!, [id]), 'btn'); q.disabled = !ok; acts.append(q) }
  } else if (fr.length) {
    const two = most(r) > 1, ask = !ok ? `The ${r.fill.only ? 'nuts are' : 'fruit is'} here. The ${short(c, r)} is not.` : two ? 'One, or two together?' : 'Which?', says = el('p', 'bk-says', ask), g = el('div', 'grid'), few = c.inventory.all().filter(i => filling(i.id) && !fr.includes(i.id) && (!r.fill!.only || r.fill!.only.includes(plain(i.id)))).slice(0, 4); for (let i = picks.length; i--;) if (!fr.includes(picks[i])) picks.splice(i, 1); if (!picks.length && fr.length === 1) picks.push(fr[0])
    const go = main('', () => start(c, r, [...picks]), false), fresh = () => { const n = per(r, picks.length), on = ok && picks.length > 0 && picks.every(q => c.inventory.count(q) >= n), id = picks.length ? encode(r.id, picks, 'g') : usual(c, r); go.disabled = !on; go.textContent = !ok ? `It wants ${short(c, r)}` : !picks.length ? `Choose the ${r.fill!.only ? 'nuts' : 'fruit'}` : on ? `Make the ${c.items.get(id).name.toLowerCase()}` : picks.length < 2 && two ? 'Not enough of it for a whole one. Add another' : 'Not quite enough'; if (on) go.dataset.focus = ''; lazyIcon(im, id); worth(id); for (const q of g.querySelectorAll('button')) { const v = picks.includes(q.dataset.id!); q.classList.toggle('on', v); q.setAttribute('aria-pressed', String(v)) } }
    for (const id of fr) { const d = c.items.get(id), b = btn(`<img alt=""><span class="n">${c.inventory.count(id)}</span>`, () => { c.audio.play('ui-click'); const i = picks.indexOf(id); if (i >= 0) { /* the only one stays: a second press on it is somebody making sure */ if (picks.length > 1) picks.splice(i, 1) } else { if (picks.length >= (two ? 2 : 1)) picks.shift(); picks.push(id) } fresh() }, 'cell'); b.dataset.id = id; b.dataset.f = 'f' + id; b.dataset.cat = d.category; b.setAttribute('aria-label', d.name); /* its name, in the line above, under the mouse or the keyboard */ const over = () => { says.textContent = d.name; says.classList.add('on') }, off = () => { says.textContent = ask; says.classList.remove('on') }; b.onmouseenter = b.onfocus = over; b.onmouseleave = () => { if (document.activeElement !== b) off() }; b.onblur = off; if (best(id)) b.dataset.r = '1'; b.disabled = !ok; lazyIcon(b.querySelector('img')!, id); g.append(b) }
    fresh(); about.append(says, g); if (few.length) about.append(el('p', 'soft', `Too few to join in: ${esc(few.map(i => `${i.n} ${c.items.get(i.id).name.toLowerCase()}`).join(', '))}. It takes ${per(r, most(r))} of each.`))
  } else { main(`It wants ${short(c, r)}`, () => {}, false); about.append(el('p', 'bk-where', r.fill.only ? 'Hazels grow along the forest edge.' : 'Plums and apples hang in the orchard trees; berries in the hedges.')) }
  if (!ok) about.append(el('p', 'bk-where', Object.entries(r.needs).filter(([i, n]) => count(c, i) < n * many(r)).map(([i]) => WHERE[i] ?? '').join(' '))); if (first) about.append(el('p', 'soft', `The first went to ${esc(first.who)}, for ${first.for} petals.`)); if (B.made[r.id]) acts.append(trayRow(c, r)); k.append(about, acts); return k
}
