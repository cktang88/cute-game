/** At the range: choose what to bake, bake it by hand, take it with you. */
import * as THREE from 'three'
import { openCounter } from '../cafe/counter.ts'
import { tart } from '../cafe/tart/bake.ts'
import { STEP } from '../cafe/tart/fruit.ts'
import type { Ctx, Interactable } from '../core/types.ts'
import { did } from '../gather/guide.ts'
import { home, toWorld } from '../house/home.ts'
import { oven } from '../house/oven.ts'
import { room } from '../house/plan.ts'
import { btn, cap, el, esc } from '../ui/dom.ts'
import { lazyIcon } from '../ui/journal.ts'
import { knead, loaf, plait, pie } from './board/hands.ts'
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
export const enough = (c: Ctx, r: Recipe) => Object.entries(r.needs).every(([k, n]) => count(c, k) >= n)
/** How many kinds go in together. The cafe's tart takes one. */
const most = (r: Recipe) => r.id === 'tart' ? 1 : r.fill?.kinds ?? 0
/** Fruit in the bag that this can be filled with. */
export const fruits = (c: Ctx, r: Recipe) => r.fill ? c.inventory.all().map(i => i.id).filter(id => filling(id) && (!r.fill!.only || r.fill!.only.includes(plain(id))) && (r.id !== 'tart' || plain(id) in STEP) && c.inventory.count(id) >= Math.ceil(r.fill!.each / most(r))) : []
const spend = (c: Ctx, r: Recipe, fills: string[]) => { for (const [k, n] of Object.entries(r.needs)) take(c, k, n); for (const f of fills) c.inventory.remove(f, Math.ceil(r.fill!.each / fills.length)) }
function finish(c: Ctx, r: Recipe, fills: string[], tone: Tone, note = '') {
  if (r.group === 'bread') did('baked') // Tilly's first bread is this one too
  const id = encode(r.id, fills, tone), first = !B.made[r.id]; B.made[r.id] = (B.made[r.id] ?? 0) + r.makes; c.inventory.add(id, r.makes); c.events.emit('craft', { id }); const n = c.items.get(id).name
  if (learn(r.id)) c.ui.toast('Nobody showed you that one. It is yours now.', { title: `You have invented ${n.toLowerCase()}`, icon: id, kind: 'good' }); else c.ui.toast(first ? `${n}. The first of its kind from this kitchen` : note || n, { icon: c.items.icon(id), kind: 'good' })
}
async function byHand<T>(title: string, c: Ctx, f: (k: ReturnType<typeof openCounter>) => Promise<T>) { if (busy) return null; busy = true; let out: T | null = null; await new Promise<void>(res => { const k = openCounter(c, title, res); void f(k).then(v => { out = v; k.close() }) }); busy = false; return out as T | null }
/** Dough from the bag to under the cloth. Nothing is taken until it is covered. */
async function mix(c: Ctx, r: Recipe, fills: string[]) {
  const w = await byHand(cap(r.name), c, k => k.run(knead(fills[0] ? filling(fills[0])!.word.toLowerCase() + 's' : ''))); if (w === null) return
  spend(c, r, fills); did('kneaded'); if (r.id === 'sourdough' && B.jar) B.jar.fed = now(c); B.doughs.push({ r: r.id, fills, at: now(c), work: w }); c.ui.toast('Under a cloth, by the range. An hour or two, or as long as you like: it waits for you', { icon: c.items.icon('flour') })
}
async function finishLoaf(c: Ctx, d: Dough) { const r = recipe(d.r)!, o = await byHand(cap(r.name), c, k => k.run(r.form === 'plait' ? plait() : loaf(!!d.fills.length, lookOf(d.r)))); if (!o || !B.doughs.includes(d)) return; B.doughs.splice(B.doughs.indexOf(d), 1); finish(c, r, d.fills, o.tone, o.note) }
async function makeTart(c: Ctx, r: Recipe, fills: string[]) { const o = await byHand('Tart', c, k => k.run(tart(plain(fills[0])))); if (!o) return; spend(c, r, fills); finish(c, r, fills, 'g', o.note) }
async function makePie(c: Ctx, r: Recipe, fills: string[]) { const o = await byHand('Pie', c, k => k.run(pie(fills))); if (!o) return; spend(c, r, fills); finish(c, r, fills, o.tone, o.note) }
/** No yeast, no waiting: mixed, shaped and baked in one go. */
async function makeQuick(c: Ctx, r: Recipe) { const o = await byHand(cap(r.name), c, k => k.run(loaf(false, lookOf(r.id)))); if (!o) return; spend(c, r, []); did('kneaded'); finish(c, r, [], o.tone, o.note) }
const start = (c: Ctx, r: Recipe, fills: string[]) => { c.ui.close('bake'); void (r.prove ? mix : r.form === 'pie' ? makePie : r.group === 'bread' ? makeQuick : makeTart)(c, r, fills) }
const CAN = ['country', 'tart', 'pie', 'walnutbread', 'sourdough', 'soda', 'milk', 'baguette', 'oatloaf', 'brioche', 'seeded', 'focaccia', 'rye', 'plait']
/** Where to go for what is missing. */
const WHERE: Record<string, string> = { flour: 'Flour comes from wheat, two ears to a sack, at the hopper by Tilly\'s mill.', oats: 'Oats grow between the mill and the village.', sunflower: 'Sunflowers stand round the mill.', poppy: 'Poppies are all over the meadow.', tomato: 'Tomatoes grow in a garden bed. Nettle has the seeds.' }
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
/** What is on the table, what could be, and what it would take. */
export function openKitchen(c: Ctx) {
  const root = el('div', 'col scroll'), pic = (id: string, cls = 'cell') => { const b = btn('<img alt="">', () => {}, cls); lazyIcon(b.querySelector('img')!, id); b.dataset.cat = c.items.get(id).category; b.title = c.items.get(id).name; b.setAttribute('aria-label', b.title); return b }
  for (const d of B.doughs) { const r = recipe(d.r)!, ok = ready(c, d), left = (r.prove ?? 0) - (now(c) - d.at), k = el('div', 'card marigold'); k.append(el('div', 'h2', `${cap(r.name)}, under a cloth`), el('p', 'soft', ok ? 'It has doubled, and is looking out from under the edge.' : left > 1 ? 'Rising. More than an hour yet. Go and do something else.' : 'Rising. Less than an hour yet.')); if (ok) { const b = btn('Shape it and bake it', () => { c.ui.close('bake'); void finishLoaf(c, d) }, 'btn main'); b.dataset.focus = ''; k.append(b) } root.append(k) }
  let nuts: string[] = []; const locked: HTMLElement[] = []
  root.append(jarCard(c))
  for (const r of RECIPES.filter(q => CAN.includes(q.id))) {
    if (!knows(r.id)) { if (r.id !== 'walnutbread') { const q = el('div', 'card'); q.append(el('div', 'h2', `${cap(r.name)}, not yet`), el('p', 'soft', esc(r.how) + (r.after ? ` (${Math.min(B.sold, r.after)} of ${r.after})` : ''))); if (r.id !== 'sourdough') locked.push(q) } continue } const k = el('div', 'card'), ok = enough(c, r), fr = fruits(c, r), needs = Object.entries(r.needs).map(([i, n]) => `${n} ${c.items.get(i).name.toLowerCase()} <span class="soft">(${count(c, i)} in the bag)</span>`)
    const im = el('img') as HTMLImageElement; im.alt = ''; im.style.cssText = 'float:right;width:112px;height:112px;margin:-6px -4px 0 8px'; lazyIcon(im, encode(r.id, r.fill ? [fr[0] ?? (r.fill.only ? 'walnut' : 'plum')] : [], 'g')); k.append(im, el('div', 'h2', cap(r.id === 'tart' ? 'fruit tart' : r.id === 'walnutbread' ? 'nut bread' : r.name)), el('p', 'soft', esc(r.desc)), el('p', '', needs.join(', ') + (r.fill ? `, and ${r.fill.each} ${most(r) > 1 ? 'of one fruit, or of two together' : `of any one ${r.fill.only ? 'nut' : 'fruit'}`}` : '')))
    if (!r.fill && r.id !== 'country') { const asleep = r.id === 'sourdough' && !awake(c), b = btn(asleep ? B.jar ? `${esc(B.jar.name)} is asleep` : 'It needs a starter first' : r.prove ? 'Make the dough' : 'Make it now', () => start(c, r, []), 'btn main'); b.disabled = !ok || asleep; k.append(b) }
    else if (r.id === 'country') { nuts = knows('walnutbread') ? [] : fruits(c, recipe('walnutbread')!); const row = el('div', 'row'); const b = btn('Make the dough', () => start(c, r, []), 'btn main'); b.disabled = !ok; if (ok) b.dataset.focus ??= ''; row.append(b); for (const id of nuts) { const q = btn(`What if ${esc(c.items.get(id).name.toLowerCase())}s went in?`, () => start(c, recipe('walnutbread')!, [id]), 'btn'); q.disabled = !ok; row.append(q) } k.append(row) }
    else { const g = el('div', 'grid'); for (const id of fr) { const b = pic(id); b.dataset.id = id; b.append(el('span', 'n', String(c.inventory.count(id)))); b.disabled = !ok; b.onclick = () => start(c, r, [id]); if (best(id)) b.dataset.r = '1'; g.append(b) } if (most(r) > 1 && fr.length && ok) {
        const pick: string[] = [], go = btn('Choose the fruit', () => start(c, r, [...pick]), 'btn main'), show = () => { const need = Math.ceil(r.fill!.each / Math.max(1, pick.length)), can = pick.length > 0 && pick.every(q => c.inventory.count(q) >= need); go.disabled = !can; go.textContent = !pick.length ? 'Choose the fruit' : can ? `Make the ${c.items.get(encode(r.id, pick, 'g')).name.toLowerCase()}` : pick.length < 2 ? 'Not enough of it for a whole one. Add another' : 'Not quite enough' }
        for (const b of g.querySelectorAll('button')) { const id = b.dataset.id!; b.setAttribute('aria-pressed', 'false'); b.onclick = () => { c.audio.play('ui-click'); const i = pick.indexOf(id); if (i >= 0) pick.splice(i, 1); else { if (pick.length > 1) pick.shift(); pick.push(id) } for (const q of g.querySelectorAll('button')) { const on = pick.includes(q.dataset.id!); q.classList.toggle('on', on); q.setAttribute('aria-pressed', String(on)) } show() } }
        show(); k.append(el('p', '', 'One, or two together?'), g, go); root.append(k); continue
      }
      k.append(fr.length ? el('p', '', ok ? 'Which?' : 'The fruit is here. The flour is not.') : el('p', 'soft', r.fill!.only ? 'Hazels grow along the forest edge.' : 'Plums and apples hang in the orchard trees; berries in the hedges.'), g) }
    if (!ok) k.append(el('p', 'soft', Object.entries(r.needs).filter(([i, n]) => count(c, i) < n).map(([i]) => WHERE[i] ?? '').join(' '))); root.append(k)
  }
  root.append(...locked)
  c.ui.open({ id: 'bake', title: 'Baking', element: root, width: 'narrow', side: 'right' })
}
/** The range says "Bake something" when there is something to do it with; its own fire and kettle come first when there is not. */
export function kitchenTick(c: Ctx) {
  if (B.jar && now(c) - B.jar.begun >= JAR && learn('sourdough')) c.ui.toast(`${B.jar.name} has reached the top of the jar`, { title: 'You can bake sourdough', icon: 'bk_sourdough.g', kind: 'good' })
  if (c.space.id !== 'house') return; const p = home.items.find(q => q.id === 'range' && !home.lifted.has(q.u)), k = p ? null : room('kitchen'); /* no range: the middle of the kitchen will do, on a camping stove nobody mentions */ if (p) { const [x, z] = toWorld(p, 0, 0); spot.position.set(x, p.y, z) } else spot.position.set((k!.x0 + k!.x1) / 2, 0, (k!.z0 + k!.z1) / 2); if (!c.interactables.has(spot)) c.interactables.add(spot)
}
let ctx: Ctx
const spot: Interactable = { space: 'house', position: new THREE.Vector3(0, -99, 0), radius: 1.75, priority: 0.32, prompt: () => busy || oven.loaf ? null : B.doughs.some(d => ready(ctx, d)) ? 'See to the dough' : flour(ctx) ? 'Bake something' : B.doughs.length ? 'Look at the dough' : null, interact: () => openKitchen(ctx) }
export const setupKitchen = (c: Ctx) => { ctx = c }
