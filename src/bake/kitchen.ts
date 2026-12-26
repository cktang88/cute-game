/** At the range: choose what to bake, bake it by hand, take it with you. */
import * as THREE from 'three'
import { suits } from './board/salt.ts'
import { openCounter } from '../cafe/counter.ts'
import { tart } from '../cafe/tart/bake.ts'
import { STEP } from '../cafe/tart/fruit.ts'
import type { Ctx, Interactable } from '../core/types.ts'
import { weekday } from '../core/week.ts'
import { valley } from '../core/valley.ts'
import { body } from '../shop/talk.ts'
import { did } from '../gather/guide.ts'
import { ext, home, toWorld } from '../house/home.ts'
import { oven } from '../house/oven.ts'
import { room } from '../house/plan.ts'
import { btn, cap, el, esc } from '../ui/dom.ts'
import { focusables } from '../ui/panels.ts'
import { lazyIcon } from '../ui/journal.ts'
import { buns, flat, jam, knead, loaf, plait, pie } from './board/hands.ts'
import { shrimps } from './board/shrimps.ts'
import { cake } from './board/cake.ts'
import { sweet, type Sweet } from './board/sweet.ts'
import { galette } from './board/galette.ts'
import { honeycake } from './board/honey.ts'
import { small } from './board/small.ts'
import { patch } from '../house/mats.ts'
import { lookOf } from './looks.ts'
import { best, filling, plain } from './fillings.ts'
import { encode, type Tone } from './goods.ts'
import { recipe, RECIPES, type Recipe } from './recipes.ts'
import { B, JAR, knows, learn, NAP, now, ready, type Dough } from './state.ts'
let busy = false
/** The two flours do the same work here; the plain one goes first. */
const flour = (c: Ctx) => c.inventory.count('flour') + c.inventory.count('flour-fine')
const count = (c: Ctx, id: string) => id === 'flour' ? flour(c) : c.inventory.count(id)
const take = (c: Ctx, id: string, n: number) => { if (id !== 'flour') { c.inventory.remove(id, n); return } const a = Math.min(n, c.inventory.count('flour')); if (a) c.inventory.remove('flour', a); if (n > a) c.inventory.remove('flour-fine', n - a) }
/** How many at once: one, until it has been made by hand. */
const tray: Record<string, number> = {}, many = (r: Recipe) => B.made[r.id] ? tray[r.id] ?? 1 : 1, WORD = ['', 'one', 'two', 'three']
export const enough = (c: Ctx, r: Recipe) => Object.entries(r.needs).every(([k, n]) => count(c, k) >= n * many(r))
/** Of each fruit, for the whole tray. */
const per = (r: Recipe, kinds: number, n = many(r)) => n * Math.ceil(r.fill!.each / Math.max(1, kinds))
/** How many kinds go in together. The cafe's tart takes one. */
const most = (r: Recipe) => r.id === 'tart' ? 1 : r.fill?.kinds ?? 0
/** Fruit in the bag that this can be filled with. */
export const fruits = (c: Ctx, r: Recipe) => r.fill ? c.inventory.all().map(i => i.id).filter(id => filling(id) && (!r.fill!.only || r.fill!.only.includes(plain(id))) && (!/^(tart|sponge)$/.test(r.id) || plain(id) in STEP) && c.inventory.count(id) >= per(r, most(r))) : []
const spend = (c: Ctx, r: Recipe, fills: string[]) => { for (const [k, n] of Object.entries(r.needs)) take(c, k, n * many(r)); for (const f of fills) c.inventory.remove(f, per(r, fills.length)) }
function finish(c: Ctx, r: Recipe, fills: string[], tone: Tone, note = '', n = many(r), pinch = false) {
  if (r.group === 'bread') did('baked') // Tilly's first bread is this one too
  if (pinch) pinch = c.inventory.remove('sea-salt', n); const id = encode(r.id, fills, tone, pinch), first = !B.made[r.id]; B.made[r.id] = (B.made[r.id] ?? 0) + r.makes * n; B.last[r.id] = { tone, fills: [...fills], ...pinch && { salt: true } }; c.inventory.add(id, r.makes * n); c.events.emit('craft', { id }); const name = c.items.get(id).name
  if (learn(r.id)) c.ui.toast('Nobody showed you that one. It is yours now.', { title: `You have invented ${name.toLowerCase()}`, icon: id, kind: 'good' }); else c.ui.toast(first ? `${name}. The first of its kind from this kitchen` : n > 1 ? `${name}, a tray of ${WORD[n]}` : note || name, { icon: c.items.icon(id), kind: 'good' })
}
/** The loaf looks as it was cut last, in the world and in its picture. */
function keepCuts(c: Ctx, r: Recipe, cuts?: number[][]) { if (!cuts) return; B.cuts[r.id] = cuts; for (const i of c.inventory.all()) if (i.id.startsWith(`bk_${r.id}.`)) c.items.redraw(i.id); for (const t of ['p', 'g', 'd', 'ps', 'gs', 'ds']) c.items.redraw(`bk_${r.id}.${t}`) }
/** Is there a pinch for each of the tray, and does it suit. */
const salty = (c: Ctx, r: Recipe, n = 1) => suits(r.id) && c.inventory.count('sea-salt') >= n
const titled = (r: Recipe) => cap(r.id === 'walnutbread' ? 'nut bread' : r.name)
async function byHand<T>(title: string, c: Ctx, f: (k: ReturnType<typeof openCounter>) => Promise<T>) { if (busy) return null; busy = true; let out: T | null = null; await new Promise<void>(res => { const k = openCounter(c, title, res); void f(k).then(v => { out = v; k.close() }) }); busy = false; return out as T | null }
/** Dough from the bag to under the cloth. Nothing is taken until it is covered. */
async function mix(c: Ctx, r: Recipe, fills: string[]) {
  const w = await byHand(titled(r), c, k => k.run(knead(r.id === 'walnutbread' && fills[0] ? filling(fills[0])!.word.toLowerCase() + 's' : ''))); if (w === null) return
  spend(c, r, fills); did('kneaded'); if (r.id === 'sourdough' && B.jar) B.jar.fed = now(c); B.doughs.push({ r: r.id, fills, at: now(c), work: w, ...many(r) > 1 && { n: many(r) } }); c.ui.toast('Under a cloth, by the range. An hour or two, or as long as you like: it waits for you', { icon: c.items.icon('flour') })
}
async function finishLoaf(c: Ctx, d: Dough) { const r = recipe(d.r)!, o = await byHand(titled(r), c, k => k.run(r.form === 'plait' ? plait(salty(c, r, d.n)) : r.form === 'flat' ? flat(salty(c, r, d.n)) : r.form === 'melon' || r.form === 'steamed' ? buns(d.fills) : loaf(!!d.fills.length, lookOf(d.r), salty(c, r, d.n)))); if (!o || !B.doughs.includes(d)) return; B.doughs.splice(B.doughs.indexOf(d), 1); keepCuts(c, r, o.cuts); finish(c, r, d.fills, o.tone, o.note, d.n ?? 1, o.salt) }
/** Your paws know the way: nothing to do by hand, and it comes out as it did before. */
function again(c: Ctx, r: Recipe) {
  const l = B.last[r.id]; if (!l || !enough(c, r)) return; const n = many(r); spend(c, r, l.fills); did('kneaded'); if (r.id === 'sourdough' && B.jar) B.jar.fed = now(c)
  if (r.prove) { B.doughs.push({ r: r.id, fills: [...l.fills], at: now(c), work: 1, ...n > 1 && { n } }); c.audio.play('set'); c.ui.toast('Kneaded, and under a cloth. Your paws did it while you thought of something else', { icon: c.items.icon('flour') }) } else { c.audio.play('ting', { volume: 0.7 }); finish(c, r, l.fills, l.tone, '', n) }
  c.save.write(); openKitchen(c)
}
function bakeAgain(c: Ctx, d: Dough) { const r = recipe(d.r)!, l = B.last[d.r]; if (!l || !B.doughs.includes(d)) return; B.doughs.splice(B.doughs.indexOf(d), 1); c.audio.play('ting', { volume: 0.7 }); finish(c, r, d.fills, l.tone, '', d.n ?? 1, l.salt && salty(c, r, d.n)); c.save.write(); openKitchen(c) }
/** How many, and the same again. */
function trayRow(c: Ctx, r: Recipe, asleep: boolean) {
  const row = el('div', 'row'), l = B.last[r.id]; for (const n of [1, 2, 3]) { const b = btn(String(n), () => { tray[r.id] = n; openKitchen(c) }, many(r) === n ? 'btn main' : 'btn'); b.dataset.tray = r.id + n; b.setAttribute('aria-pressed', String(many(r) === n)); b.setAttribute('aria-label', `${cap(WORD[n])} at once`); row.append(b) }
  if (l) { const b = btn(l.fills.length ? `Same again: ${c.items.get(encode(r.id, l.fills, l.tone)).name.toLowerCase()}` : 'Same again', () => again(c, r), 'btn'); b.disabled = asleep || !enough(c, r) || l.fills.some(f => c.inventory.count(f) < per(r, l.fills.length)); b.style.cssText = 'white-space:normal;flex:1 1 100%;max-width:100%'; row.style.flexWrap = 'wrap'; row.append(b) } return row
}
async function makeTart(c: Ctx, r: Recipe, fills: string[]) { const o = await byHand('Tart', c, k => k.run(tart(plain(fills[0])))); if (!o) return; spend(c, r, fills); finish(c, r, fills, 'g', o.note) }
async function makePie(c: Ctx, r: Recipe, fills: string[]) { const o = await byHand('Pie', c, k => k.run(pie(fills))); if (!o) return; spend(c, r, fills); finish(c, r, fills, o.tone, o.note) }
async function makeJam(c: Ctx, r: Recipe, fills: string[]) { const o = await byHand('Jam', c, k => k.run(jam(fills))); if (!o) return; spend(c, r, fills); finish(c, r, fills, o.tone, o.note) }
async function makeToast(c: Ctx, r: Recipe) { const o = await byHand('Shrimps', c, k => k.run(shrimps())); if (!o) return; spend(c, r, []); finish(c, r, [], 'g', o.note) }
async function makeCake(c: Ctx, r: Recipe, fills: string[]) { const o = await byHand('Cake', c, k => k.run(cake(fills, r.id === 'crown'))); if (!o) return; spend(c, r, fills); finish(c, r, fills, o.tone, o.note) }
async function makeSweet(c: Ctx, r: Recipe, fills: string[]) { const o = await byHand(r.form === 'knot' ? 'Cinnamon knots' : 'Mooncakes', c, k => k.run(sweet(r.form as Sweet, fills))); if (!o) return; spend(c, r, fills); finish(c, r, fills, o.tone, o.note) }
async function makeRound(c: Ctx, r: Recipe, fills: string[]) { const o = await byHand(cap(r.name), c, k => k.run(r.form === 'galette' ? galette(fills) : honeycake())); if (!o) return; spend(c, r, fills); finish(c, r, fills, o.tone, o.note) }
async function makeSmall(c: Ctx, r: Recipe, fills: string[]) { const o = await byHand(r.form === 'scone' ? 'Scones' : 'Turnovers', c, k => k.run(small(r.form as 'scone' | 'turnover', fills))); if (!o) return; spend(c, r, fills); finish(c, r, fills, o.tone, o.note) }
/** No yeast, no waiting: mixed, shaped and baked in one go. */
async function makeQuick(c: Ctx, r: Recipe) { const o = await byHand(titled(r), c, k => k.run(loaf(false, lookOf(r.id)))); if (!o) return; keepCuts(c, r, o.cuts); spend(c, r, []); did('kneaded'); finish(c, r, [], o.tone, o.note) }
const start = (c: Ctx, r: Recipe, fills: string[]) => { c.ui.close('bake'); void (r.prove ? mix : r.form === 'jar' ? makeJam : r.form === 'pie' ? makePie : r.form === 'toast' ? makeToast : r.form === 'sponge' ? makeCake : /^(scone|turnover)$/.test(r.form) ? makeSmall : /^(knot|mooncake)$/.test(r.form) ? makeSweet : /^(galette|honeycake)$/.test(r.form) ? makeRound : r.group === 'bread' ? makeQuick : makeTart)(c, r, fills) }
const CAN = ['country', 'tart', 'pie', 'walnutbread', 'sourdough', 'soda', 'milk', 'baguette', 'oatloaf', 'brioche', 'seeded', 'focaccia', 'rye', 'plait', 'sweetbun', 'steamed', 'flat', 'jam', 'shrimptoast', 'sponge', 'crown', 'scone', 'turnover', 'knot', 'mooncake', 'galette', 'honeycake']
/** Where to go for what is missing. */
const WHERE: Record<string, string> = { get flour() { return valley.has('mill') ? 'Flour comes from wheat, two ears to a sack, at the hopper by Tilly\'s mill.' : 'It takes flour, and there is none to spare. You can send for a sack, at the top of this page.' }, oats: 'Oats grow between the mill and the village.', sunflower: 'Sunflowers stand round the mill.', poppy: 'Poppies are all over the meadow.', 'giant-strawberry': 'Giant strawberries turn up where the sun lies all afternoon. Not often.', honey: 'The lavender bees can spare some honey, once a day.', shrimps: 'Shrimps live off the Long Flats. There is a net there for anybody, under the red fish.', tomato: 'Tomatoes grow in a garden bed. Nettle has the seeds.' }
const awake = (c: Ctx) => !!B.jar && now(c) - B.jar.fed < NAP
/** The jar by the range. It wants a name, a day, and now and then a spoon of flour; baking with it counts. */
function jarCard(c: Ctx) {
  const k = el('div', 'card'), j = B.jar, feed = () => { take(c, 'flour', 1); B.jar!.fed = now(c); c.audio.play('rustle'); c.save.write(); openKitchen(c) }, has = flour(c) > 0
  if (!j) {
    const nm = document.createElement('input'), b = btn('Begin it', () => { if (!flour(c)) return; take(c, 'flour', 1); B.jar = { name: nm.value.trim() || 'Gerald', begun: now(c), fed: now(c) }; c.save.write(); c.ui.toast(`${B.jar.name} is in the jar, doing nothing yet. Give it a day`, { icon: c.items.icon('flour') }); openKitchen(c) }, 'btn'); b.disabled = !has
    nm.className = 'field'; nm.placeholder = 'It needs a name'; nm.setAttribute('aria-label', 'Name of the starter'); nm.maxLength = 18; nm.onkeydown = e => e.stopPropagation(); k.append(el('div', 'h2', 'An empty jar'), el('p', 'soft', 'One flour, some water, and patience. In a day it is a starter, and you can bake sourdough.'), nm, b); return k
  }
  const age = now(c) - j.begun, nap = !awake(c); k.append(el('div', 'h2', esc(j.name)), el('p', 'soft', age < JAR ? `In the jar, thinking. ${age < 8 ? 'A bubble. Possibly two.' : age < 16 ? 'It has begun to smell of apples.' : 'It climbs the glass when nobody looks.'} Ready in ${Math.ceil(JAR - age)} hour${JAR - age > 1 ? 's' : ''}.` : nap ? 'Asleep, under a layer of something. A spoon of flour wakes it.' : `${Math.floor(age / 24)} day${age >= 48 ? 's' : ''} old, and lively.`)); if (nap) { const b = btn(`Feed ${esc(j.name)}`, feed, 'btn'); b.disabled = !has; k.append(b) } return k
}
/** Dearer than Fennimore pays for it and cheap enough to live by (a loaf takes two and brings about fifty): until the mill turns, flour comes over the hills by the sack. */
const SACK = 16
function flourCard(c: Ctx) {
  const mill = valley.has('mill'), n = flour(c), k = el('div', 'card marigold'); k.append(el('div', 'h2', n ? `${n > 1 ? `${cap(WORD[n] ?? String(n))} sacks` : 'One sack'} of flour left` : 'No flour'), el('p', 'soft', mill ? WHERE.flour + (knows('jam') ? ' Jam does without.' : '') : `Tilly's mill is standing still, so it comes over the hills, ${SACK} petals a sack. A loaf takes two, a tart one.${knows('jam') ? ' Jam does without.' : ''}`)); if (mill) return k
  const row = el('div', 'row'); for (const q of [1, 3]) { const b = btn(`${q > 1 ? 'Three sacks' : 'A sack'}, ${q * SACK} petals`, () => { if (c.inventory.petals < q * SACK) return; c.inventory.petals -= q * SACK; c.inventory.add('flour', q); c.audio.play('coin'); c.save.write(); openKitchen(c) }, 'btn'); b.disabled = c.inventory.petals < q * SACK; row.append(b) } k.append(row); return k
}
/** The range is a range too: whatever else can be done at it has its button here, so that one word at the stove is enough. */
function alsoHere(c: Ctx) { const row = el('div', 'row'); for (const i of c.interactables) { if (i === spot || i.space !== 'house' || Math.hypot(i.position.x - spot.position.x, i.position.z - spot.position.z) > 1.1) continue; const t = i.prompt(); if (t && /fire|kettle/i.test(t)) row.append(btn(esc(t), () => { c.ui.close('bake'); i.interact() }, 'btn quiet')) } return row }
let page: HTMLElement | null = null
/** What is on the table, what could be, and what it would take. */
export function openKitchen(c: Ctx) {
  const root = el('div', 'col scroll'), pic = (id: string, cls = 'cell') => { const b = btn('<img alt="">', () => {}, cls); lazyIcon(b.querySelector('img')!, id); b.dataset.cat = c.items.get(id).category; b.title = c.items.get(id).name; b.setAttribute('aria-label', b.title); return b }
  for (const d of B.doughs) { const r = recipe(d.r)!, ok = ready(c, d), left = (r.prove ?? 0) - (now(c) - d.at), k = el('div', 'card marigold'); k.append(el('div', 'h2', `${d.n ? `${cap(WORD[d.n])} times ${titled(r).toLowerCase()}` : titled(r)}, under a cloth`), el('p', 'soft', ok ? 'It has doubled, and is looking out from under the edge.' : left > 1 ? 'Rising. More than an hour yet. Go and do something else.' : 'Rising. Less than an hour yet.')); if (ok) { const b = btn('Shape it and bake it', () => { c.ui.close('bake'); void finishLoaf(c, d) }, 'btn main'); b.dataset.focus = ''; const row = el('div', 'row'); row.append(b); if (B.last[d.r]) row.append(btn('Bake it like last time', () => bakeAgain(c, d), 'btn')); k.append(row) } root.append(k) }
  let nuts: string[] = []; const locked: HTMLElement[] = []
  if (flour(c) < (valley.has('mill') ? 2 : 6)) root.append(flourCard(c)); if (B.jar || flour(c)) root.append(jarCard(c))
  const now_ = (r: Recipe) => knows(r.id) && enough(c, r) && (!r.fill || !!fruits(c, r).length)
  const wanted = (r: Recipe) => B.order?.r === r.id && knows(r.id)
  for (const r of RECIPES.filter(q => CAN.includes(q.id)).sort((a, b) => +wanted(b) - +wanted(a) || +now_(b) - +now_(a))) {
    if (!knows(r.id)) { if (r.id !== 'walnutbread') { const q = el('div', 'card'); q.append(el('div', 'h2', `${cap(r.name)}, not yet`), el('p', 'soft', esc(r.how) + (r.after ? ` (${Math.min(B.sold, r.after)} of ${r.after})` : ''))); if (r.id !== 'sourdough') locked.push(q) } continue } const k = el('div', wanted(r) ? 'card marigold' : 'card'), ok = enough(c, r), fr = fruits(c, r), needs = Object.entries(r.needs).map(([i, n]) => `${n * many(r)} ${c.items.get(i).name.toLowerCase()} <span class="soft">(${count(c, i)} in the bag)</span>`)
    const im = el('img') as HTMLImageElement; im.alt = ''; im.style.cssText = 'float:right;width:112px;height:112px;margin:-6px -4px 0 8px'; lazyIcon(im, encode(r.id, r.fill ? [fr[0] ?? (r.fill.only ? 'walnut' : 'plum')] : [], 'g')); k.append(im, el('div', 'h2', cap(r.id === 'tart' ? 'fruit tart' : r.id === 'walnutbread' ? 'nut bread' : r.name)), el('p', wanted(r) ? '' : 'soft', wanted(r) ? `<b>${esc(body(B.order!.who)?.v.name ?? 'Somebody')} asked for ${B.order!.n > 1 ? `${WORD[B.order!.n]} of these` : 'this'}, by ${weekday(B.order!.day)}.</b>` : esc(r.desc)), el('p', '', needs.join(', ') + (r.fill ? `${needs.length ? ', and ' : ''}${r.fill.each * many(r)} ${most(r) > 1 ? 'of one fruit, or of two together' : `of any one ${r.fill.only ? 'nut' : 'fruit'}`}` : '')))
    if (!r.fill && r.id !== 'country') { const asleep = r.id === 'sourdough' && !awake(c), b = btn(asleep ? B.jar ? `${esc(B.jar.name)} is asleep` : 'It needs a starter first' : r.prove ? 'Make the dough' : 'Make it now', () => start(c, r, []), 'btn main'); b.disabled = !ok || asleep; k.append(b) }
    else if (r.id === 'country') { nuts = knows('walnutbread') ? [] : fruits(c, recipe('walnutbread')!); const row = el('div', 'row'); const b = btn('Make the dough', () => start(c, r, []), 'btn main'); b.disabled = !ok; if (ok) b.dataset.focus ??= ''; row.append(b); for (const id of nuts) { const q = btn(`What if ${esc(c.items.get(id).name.toLowerCase())}s went in?`, () => start(c, recipe('walnutbread')!, [id]), 'btn'); q.disabled = !ok; row.append(q) } k.append(row) }
    else { const g = el('div', 'grid'); for (const id of fr) { const b = pic(id); b.dataset.id = id; b.append(el('span', 'n', String(c.inventory.count(id)))); b.disabled = !ok; b.onclick = () => start(c, r, [id]); if (best(id)) b.dataset.r = '1'; g.append(b) } if (most(r) > 1 && fr.length && ok) {
        const pick: string[] = [], go = btn('Choose the fruit', () => start(c, r, [...pick]), 'btn main'), show = () => { const need = per(r, pick.length), can = pick.length > 0 && pick.every(q => c.inventory.count(q) >= need); go.disabled = !can; go.textContent = !pick.length ? 'Choose the fruit' : can ? `Make the ${c.items.get(encode(r.id, pick, 'g')).name.toLowerCase()}` : pick.length < 2 ? 'Not enough of it for a whole one. Add another' : 'Not quite enough' }
        for (const b of g.querySelectorAll('button')) { const id = b.dataset.id!; b.setAttribute('aria-pressed', 'false'); b.onclick = () => { c.audio.play('ui-click'); const i = pick.indexOf(id); if (i >= 0) pick.splice(i, 1); else { if (pick.length > 1) pick.shift(); pick.push(id) } for (const q of g.querySelectorAll('button')) { const on = pick.includes(q.dataset.id!); q.classList.toggle('on', on); q.setAttribute('aria-pressed', String(on)) } show() } }
        const few = c.inventory.all().filter(i => filling(i.id) && !fr.includes(i.id) && (!r.fill!.only || r.fill!.only.includes(plain(i.id)))).slice(0, 4); show(); k.append(el('p', '', 'One, or two together?'), g, ...few.length ? [el('p', 'soft', `Too few to join in: ${esc(few.map(i => `${i.n} ${c.items.get(i.id).name.toLowerCase()}`).join(', '))}. It takes ${per(r, most(r))} of each.`)] : [], go, ...B.first['bk_' + r.id] ? [el('p', 'soft', `The first went to ${esc(B.first['bk_' + r.id].who)}, for ${B.first['bk_' + r.id].for} petals.`)] : [], ...B.made[r.id] ? [trayRow(c, r, false)] : []); root.append(k); continue
      }
      k.append(fr.length ? el('p', '', ok ? 'Which?' : 'The fruit is here. The flour is not.') : el('p', 'soft', r.fill!.only ? 'Hazels grow along the forest edge.' : 'Plums and apples hang in the orchard trees; berries in the hedges.'), g) }
    if (!ok) k.append(el('p', 'soft', Object.entries(r.needs).filter(([i, n]) => count(c, i) < n * many(r)).map(([i]) => WHERE[i] ?? '').join(' '))); const f1 = B.first['bk_' + r.id]; if (f1) k.append(el('p', 'soft', `The first went to ${esc(f1.who)}, for ${f1.for} petals.`)); if (B.made[r.id]) k.append(trayRow(c, r, r.id === 'sourdough' && !awake(c))); root.append(k)
  }
  if (!B.jar && !flour(c)) root.append(jarCard(c)); const also = alsoHere(c); if (also.childElementCount) root.append(also); root.append(...locked)
  /* drawn again after a press: the same place on the page, and the paw on the same button. The page before it is still fading out, so it is asked first and by name */
  const old = c.ui.openPanel === 'bake' ? page : null, place = old?.scrollTop || old?.closest('.panel-body')?.scrollTop || 0, key = (e: Element | null) => e instanceof HTMLElement ? e.dataset.tray ?? `${e.closest('.card')?.querySelector('.h2')?.textContent}|${e.textContent}` : '', had = old?.contains(document.activeElement) ? document.activeElement as HTMLElement : null, was = key(had), nth = old && had ? focusables(old).indexOf(had) : -1
  c.ui.open({ id: 'bake', title: 'Baking', element: root, width: 'narrow', side: 'right' }); page = root
  if (old) { root.scrollTop = root.closest('.panel-body')!.scrollTop = place; if (had) { const l = focusables(root); (l.find(b => key(b) === was) ?? l[Math.min(nth, l.length - 1)])?.focus({ preventScroll: true }) } }
}
/** The range always says "Bake something": a stove that says nothing is a stove with nothing in it (a blind player gave up here). What is missing is on the page. */
export function kitchenTick(c: Ctx) {
  if (B.jar && now(c) - B.jar.begun >= JAR && learn('sourdough')) c.ui.toast(`${B.jar.name} has reached the top of the jar`, { title: 'You can bake sourdough', icon: 'bk_sourdough.g', kind: 'good' })
  if (c.inventory.count('shrimps') && learn('shrimptoast')) c.ui.toast('Butter, a pan, and the end of a loaf. Take them to the range', { title: 'You can make potted shrimps on toast', icon: 'bk_shrimptoast.g', kind: 'good' })
  if (c.inventory.count('giant-strawberry') && learn('crown')) c.ui.toast('It would look very well on something. Take it to the range', { title: 'You can make a giant strawberry cake', icon: 'bk_crown.g', kind: 'good' })
  if (c.space.id !== 'house') return; const p = home.items.find(q => q.id === 'range' && !home.lifted.has(q.u)); showBowl(c, p); const k = p ? null : room('kitchen'); /* no range: the middle of the kitchen will do, on a camping stove nobody mentions */ if (p) { const [x, z] = toWorld(p, 0, 0); spot.position.set(x, p.y, z) } else spot.position.set((k!.x0 + k!.x1) / 2, 0, (k!.z0 + k!.z1) / 2); if (!c.interactables.has(spot)) c.interactables.add(spot)
}
/** What the toast promised: a bowl under a cloth, by the range, for as long as there is dough. */
let bowl: THREE.Group | null = null
function crock() {
  const g = new THREE.Group(), cloth = new THREE.LatheGeometry([[0.001, 0.182], [0.06, 0.180], [0.11, 0.160], [0.150, 0.138], [0.166, 0.120], [0.170, 0.104], [0.180, 0.082]].map(q => new THREE.Vector2(...q as [number, number])), 80), P = cloth.attributes.position, col: number[] = [], a = new THREE.Color('#efe6d2'), b = new THREE.Color('#5f7f86')
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z), A = Math.atan2(z, x), out = Math.max(0, r - 0.155) / 0.025; P.setXYZ(i, x * (1 + out * 0.07 * Math.sin(A * 9)), P.getY(i) - out * 0.022 * Math.cos(A * 4) + 0.004 * Math.sin(A * 3 + r * 40), z * (1 + out * 0.07 * Math.sin(A * 9))); const q = Math.abs(((x * 14 + 50) % 1) - 0.5) < 0.09 ? b : a; col.push(q.r, q.g, q.b) } cloth.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); cloth.computeVertexNormals()
  const pot = new THREE.LatheGeometry([[0.001, 0], [0.085, 0], [0.092, 0.012], [0.135, 0.065], [0.160, 0.120], [0.163, 0.132], [0.152, 0.134]].map(q => new THREE.Vector2(...q as [number, number])), 56); for (const o of [new THREE.Mesh(pot, patch(new THREE.MeshStandardMaterial({ color: '#c89a62', roughness: 0.35 }), { cut: 'item' })), new THREE.Mesh(cloth, patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }), { cut: 'item' }))]) { o.castShadow = o.receiveShadow = true; g.add(o) } return g
}
function showBowl(c: Ctx, p: (typeof home.items)[number] | undefined) { const on = !!p && B.doughs.length > 0; if (!on) { if (bowl) bowl.visible = false; return } if (!bowl) c.space.scene.add(bowl = crock()); else if (bowl.parent !== c.space.scene) c.space.scene.add(bowl); const e = ext(p!), [x, z] = toWorld(p!, e.hx - 0.3, 0.02); bowl.visible = true; bowl.position.set(x, p!.y + e.h, z); bowl.rotation.y = p!.r }
let ctx: Ctx
export const spot: Interactable = { space: 'house', position: new THREE.Vector3(0, -99, 0), radius: 1.75, priority: 0.32, prompt: () => busy || oven.loaf ? null : B.doughs.some(d => ready(ctx, d)) ? 'See to the dough' : B.doughs.length && !flour(ctx) ? 'Look at the dough' : 'Bake something', interact: () => openKitchen(ctx) }
export const setupKitchen = (c: Ctx) => { ctx = c }
