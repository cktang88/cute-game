/** The seed bar: everything you can plant, in sight whenever there is a bed to plant it in. A choice is good for one planting; nothing stays in hand. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { padActive } from '../ui/hud.ts'
import { lazyIcon } from '../ui/journal.ts'
import { sound } from './fx.ts'
import { baseId, isPerfect } from './models.ts'
import { GROW, growOf, kindOf } from './plants.ts'
import { point } from './point.ts'

/** Where the first one of each kind comes from, in the words of somebody giving directions. */
export const WHERE: Record<string, string> = {
  daisy: 'Any open meadow', poppy: 'Open grass near your house, and at Lavender Steps', lavender: 'Here and there near your house. A whole hillside of it at Lavender Steps', foxglove: 'Where a wood begins', bluebell: 'In the shade of the woods', sunflower: 'By the mill, round Mosswick, and a few near your house', moonbell: 'After dark, at the Listening Stones and by the Old Mother', 'evening-primrose': 'After dark, in the grass near your house',
  chanterelle: 'Deep in the woods', porcini: 'Under the trees', flyagaric: 'Under the trees', morel: 'By the Old Mother and the Fallen Giant', glowcap: 'After dark, in Hushwood',
  carrot: 'Wild round Mosswick, or from Nettle\'s cart there', cabbage: 'Wild round Mosswick, or from Nettle\'s cart there', pumpkin: 'Between Mosswick and the mill, or from Nettle\'s cart', tomato: 'At the Steaming Terraces, or from Nettle\'s cart in Mosswick', strawberry: 'In the grass near your house', blueberry: 'Bushes higher up, under the trees', blackberry: 'Bushes at the edge of the woods', cloudberry: 'High up, round Kite Overlook', 'moon-melon': 'After dark, near your house',
  wheat: 'All round the mill', oats: 'By the mill and the Steaming Terraces', apple: 'Trees by Mosswick and the Old Mother', plum: 'Trees along Blossom Walk', pear: 'Trees at Lavender Steps', hazelnut: 'Hazels at Lavender Steps and by the mill', chestnut: 'Chestnuts at the Steaming Terraces', acorn: 'Under any oak',
}
const ORDER = Object.keys(GROW), rank = (id: string) => { const i = ORDER.indexOf(kindOf(id)); return (i < 0 ? 99 : i) * 4 + (kindOf(id) !== baseId(id) ? 2 : 0) + (isPerfect(id) ? 1 : 0) }
type Bed = 'bed' | 'tree'
/** Sorted once a day, what you own first. In between every kind keeps its place and its number, also when it has run out. */
const places: Record<Bed, string[]> = { bed: [], tree: [] }
let resort = true
/** What went in last: only where the cursor starts, never planted unasked. */
const last: Record<Bed, string | null> = { bed: null, tree: null }, known = new Set<string>()
let ctx: Ctx, el: HTMLElement, info: HTMLElement, row: HTMLElement, deeds: HTMLElement, foot: HTMLElement, sort: Bed = 'bed', order: string[] = [], drawn = '', shown = false, peek: string | null = null, note = '', noteT = 0
let asking: { done: (id: string) => void; unlock: () => void; armed: boolean; stick: number; at?: THREE.Vector3 } | null = null, put: ((id: string) => void) | null = null, cards = false; const V = new THREE.Vector3()
const name = (id: string) => ctx.items.get(id).name, is = (id: string, b: Bed) => { const g = growOf(id); return !!g && ctx.items.has(id) && !!ctx.items.get(id).growsInto && (g.form === 'tree') === (b === 'tree') }
const have = (b: Bed) => ctx.inventory.all().filter(i => i.n > 0 && is(i.id, b)).map(i => i.id).sort((x, y) => rank(x) - rank(y))
const tell = (id: string) => { const g = growOf(id)!, n = ctx.inventory.count(id); return n ? `<b>${name(id)}</b>, ${n} left. ${isPerfect(id) ? 'A perfect one is likelier to give another. ' : ''}${kindOf(id) === 'moon-melon' ? 'Flowers after dark. ' : ''}Likes ${name(g.likes).toLowerCase()} beside it. ${g.hours < 2.3 ? 'Quick' : g.hours < 3.3 ? 'Steady' : 'Takes its time'}${g.again ? ', keeps giving' : ''}` : `<b>${name(id)}</b>, none left. ${WHERE[kindOf(id)] ?? 'Out in the valley'}` }

export const seeds = {
  get asking() { return !!asking }, get shown() { return shown },
  has: (tree: boolean) => have(tree ? 'tree' : 'bed').length > 0,
  /** The last one has just gone in. */
  out(id: string) { note = `That was the last of the ${name(id).toLowerCase()}.${have(sort).length ? ' Choose what goes in next' : ''}`; noteT = 8; if (ctx.items.has(id)) sound('ui-close', ctx.player.position) },
  save: () => ({ last: { ...last }, known: [...known], places: { bed: [...places.bed], tree: [...places.tree] } }),
  load(d?: { last?: Record<Bed, string | null>; known: string[]; places?: Record<Bed, string[]> }) { for (const b of ['bed', 'tree'] as Bed[]) { places[b] = (d?.places?.[b] ?? []).filter(i => growOf(i)); last[b] = d?.last?.[b] ?? null } resort = true; drawn = ''; known.clear(); d?.known.forEach(k => { if (GROW[k]) known.add(k) }) },
  setup(c: Ctx) {
    ctx = c; el = document.createElement('div'); el.className = 'gs'; el.setAttribute('role', 'toolbar'); el.setAttribute('aria-label', 'Seeds')
    el.innerHTML = '<p class="gs-info"></p><div class="gs-row"></div><div class="gs-end"><p class="gs-foot"></p><div class="gs-deeds"></div></div>'; [info, row, foot, deeds] = ['info', 'row', 'foot', 'deeds'].map(k => el.querySelector<HTMLElement>('.gs-' + k)!); c.ui.root.append(el)
    c.events.on('day', () => { resort = true }); c.events.on('gather', e => { if (GROW[kindOf(e.id)]) known.add(kindOf(e.id)) }); c.events.on('crop:harvest', e => { if (GROW[kindOf(e.id)]) known.add(kindOf(e.id)) })
    row.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('.cell'); if (b) press(b.dataset.id!, true) }); row.addEventListener('pointerover', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('.cell'); peek = b?.dataset.id ?? null }); row.addEventListener('pointerleave', () => { peek = null })
    addEventListener('keydown', key, true)
    addEventListener('wheel', e => { if (!shown || ctx.ui.openPanel || !(e.target === ctx.renderer.domElement || el.contains(e.target as Node))) return; if (!asking) return; e.preventDefault(); e.stopPropagation(); const t = performance.now(); if (t < wheelAt || !e.deltaY) return; wheelAt = t + 70; turn(e.deltaY > 0 ? 1 : -1) }, { capture: true, passive: false })
    addEventListener('pointerdown', e => { if (asking && !el.contains(e.target as Node)) { e.stopPropagation(); cancel() } }, true)
  },
  /** Stops and asks, at the square itself. Good for this one planting. */
  ask(tree: boolean, done: (id: string) => void, at?: THREE.Vector3) {
    if (asking || !have(tree ? 'tree' : 'bed').length) return; sort = tree ? 'tree' : 'bed'; rebuild(); noteT = 0; asking = { done, unlock: ctx.input.lock('seeds'), armed: false, stick: 0, at }
    const l = last[sort]; peek = l && ctx.inventory.count(l) ? l : owned()[0] ?? null; ctx.audio.play('ui-open')
  },
  update(dt: number, o: { /** a bed or a tree pit beside you that could take a seed */ show: Bed | null; /** a number plants here, at once */ put: ((id: string) => void) | null; /** so does a click on a card */ cards: boolean; title: string; /** what the foot says */ foot: string; /** buttons for the whole bed */ deeds?: { label: string; run: () => void; main?: boolean; off?: boolean }[] }) {
    put = o.put; cards = o.cards; noteT -= dt; const b = asking ? sort : o.show, any = !!b && (have(b).length > 0 || [...known].some(k => is(k, b))), on = any || !!o.foot || !!o.deeds?.length
    if (b && any && (!shown || b !== sort)) { sort = b; rebuild() } shown = any; for (const i of have('bed')) known.add(kindOf(i)); for (const i of have('tree')) known.add(kindOf(i))
    el.classList.toggle('on', on && !ctx.ui.openPanel); el.classList.toggle('ask', !!asking); el.classList.toggle('finger', point.finger); ctx.ui.root.classList.toggle('seedbar', on)
    if (any) draw(); row.hidden = !any
    const text = !any ? '' : asking ? `<b class="h2">What goes in here?</b>${peek ? ` <span>${tell(peek)}</span>` : ''}` : noteT > 0 && !peek ? note : peek ? tell(peek) : have(sort).length ? o.title : 'Nothing to plant yet. Any crop is its own seed'
    if (info.innerHTML !== text) info.innerHTML = text; info.hidden = !text && !o.deeds?.length
    const f = asking ? padActive() ? '<kbd>Left</kbd><kbd>Right</kbd> choose, <kbd>X</kbd> plant, <kbd>B</kbd> not now' : point.finger ? 'Tap one. Tap beside it for not now' : '<kbd>E</kbd>, a click or a number plants it. Wheel or arrows choose, <kbd>Esc</kbd> not now' : o.foot
    if (foot.innerHTML !== f) foot.innerHTML = f; foot.hidden = !f
    const sig = (o.deeds ?? []).map(d => d.label + !!d.off).join('|'); if (deeds.dataset.sig !== sig) { deeds.dataset.sig = sig; deeds.replaceChildren(...(o.deeds ?? []).map((d, i) => { const q = document.createElement('button'); q.className = `btn small${d.main ? ' main' : ''}`; q.textContent = d.label; q.disabled = !!d.off; q.onclick = () => runs[i]?.(); return q })) } runs = (o.deeds ?? []).map(d => d.run); deeds.hidden = !sig || !!asking
    place(); if (!asking) return; const I = ctx.input, hold = I.down('interact'), x = I.move.x, y = -I.move.y // a pad moves along the cards and between the rows
    if (!asking.armed) { if (!hold) asking.armed = true; return } if (I.pressed('cancel')) { cancel(); return } if (I.pressed('interact')) { confirm(); return }
    if (padActive()) { if (Math.hypot(x, y) < 0.4) asking.stick = 0; else if ((asking.stick -= dt) <= 0) { asking.stick = 0.24; if (Math.abs(x) >= Math.abs(y)) turn(Math.sign(x)); else jump(Math.sign(y)) } }
  },
}
let wheelAt = 0, runs: (() => void)[] = []
/** What is new goes to the end; the rest stays put until tomorrow. */
function rebuild() { if (resort) { resort = false; for (const b of ['bed', 'tree'] as Bed[]) places[b] = [...have(b), ...places[b].filter(i => !ctx.inventory.count(i))] } const l = places[sort]; for (const id of [...have(sort), ...ORDER.filter(k => known.has(k) && is(k, sort))]) if (!l.includes(id)) l.push(id); order = l; drawn = '' }
/** While asking beside a bed, the choice hangs over the very square, or under it when there is no room above. */
function place() {
  const at = asking?.at, s = el.style; if (!at) { if (s.top) { s.left = s.top = s.bottom = ''; } return }
  const z = parseFloat(getComputedStyle(ctx.ui.root).zoom) || 1, w = innerWidth / z, h = innerHeight / z, W = el.offsetWidth, H = el.offsetHeight; V.copy(at).project(ctx.cam.camera)
  const x = (V.x * 0.5 + 0.5) * w, y = (0.5 - V.y * 0.5) * h, up = y - H - 44, down = y + 52; s.left = `${Math.min(w - W / 2 - 10, Math.max(W / 2 + 10, x)).toFixed(0)}px`; s.bottom = 'auto'; s.top = `${Math.max(10, Math.min(h - H - 10, up >= 10 ? up : down)).toFixed(0)}px`
}
function draw() {
  if (have(sort).some(id => !order.includes(id))) rebuild()
  const on = asking ? peek : null, sig = sort + on + order.map(i => i + ctx.inventory.count(i)).join(); if (sig === drawn) return
  const ids = [...row.children].map(c => (c as HTMLElement).dataset.id).join(); drawn = sig
  if (ids !== order.join()) row.replaceChildren(...order.map(id => { const b = document.createElement('button'), im = document.createElement('img'), d = ctx.items.get(id); b.className = 'cell'; b.dataset.id = id; b.dataset.cat = d.category; if (d.rarity) b.dataset.r = String(d.rarity); im.alt = ''; const t = document.createElement('span'), n = document.createElement('span'), k = document.createElement('kbd'); t.className = 'gs-name'; t.textContent = d.name; n.className = 'n'; b.append(im, n, t, k); lazyIcon(im, id); return b }))
  let k = 0; for (const c of row.children as HTMLCollectionOf<HTMLElement>) { const id = c.dataset.id!, n = ctx.inventory.count(id); c.classList.toggle('on', id === on); c.classList.toggle('none', !n); c.querySelector('.n')!.textContent = String(n); const kb = c.querySelector('kbd')!; kb.textContent = ++k < 10 ? String(k) : ''; kb.hidden = !kb.textContent; c.setAttribute('aria-label', `${name(id)}, ${n || 'none'}${n ? '' : ' left. ' + (WHERE[kindOf(id)] ?? '')}`); c.setAttribute('aria-pressed', String(id === on)); if (id === on) row.scrollTo({ left: c.offsetLeft - row.offsetLeft - row.clientWidth / 2 + 34, top: c.offsetTop - row.offsetTop - row.clientHeight / 2 + 44 }) }
}
const owned = () => order.filter(i => ctx.inventory.count(i))
function turn(d: number) { const l = owned(); if (!asking || !l.length) return; const i = l.indexOf(peek ?? ''); peek = l[i < 0 ? 0 : (i + d + l.length) % l.length]; ctx.audio.play('ui-hover') }
/** A row up or down, to the nearest card there is something of. */
function jump(d: number) { const c = [...row.children] as HTMLElement[], a = c.find(k => k.dataset.id === peek); if (!a) return; const l = c.filter(k => ctx.inventory.count(k.dataset.id!) && Math.sign(k.offsetTop - a.offsetTop) === d); if (!l.length) { turn(d); return } l.sort((p, q) => Math.abs(p.offsetTop - a.offsetTop) - Math.abs(q.offsetTop - a.offsetTop) || Math.abs(p.offsetLeft - a.offsetLeft) - Math.abs(q.offsetLeft - a.offsetLeft)); peek = l[0].dataset.id!; ctx.audio.play('ui-hover') }
/** A card or its number: plants it where you were asked, or in what is marked. Never remembers it for later. */
function press(id: string, card: boolean) {
  if (!ctx.inventory.count(id)) { peek = id; ctx.audio.play('ui-hover'); return } if (asking) { ctx.audio.play('ui-click'); peek = id; confirm(); return }
  if (put && (cards || !card)) { ctx.audio.play('ui-click'); last[sort] = id; peek = null; noteT = 0; put(id) } else { peek = null; note = cards || document.documentElement.classList.contains('bed-view') ? 'First mark the empty squares it should go in' : 'Go up to an empty square first, then choose'; noteT = 4; ctx.audio.play('ui-hover') }
}
function confirm() { const a = asking, id = peek; if (!a || !id || !ctx.inventory.count(id)) return; asking = null; peek = null; last[sort] = id; setTimeout(a.unlock, 40); a.done(id) }
function cancel() { const a = asking; if (!a) return; asking = null; peek = null; ctx.audio.play('ui-close'); setTimeout(a.unlock, 40) }
function key(e: KeyboardEvent) {
  if (!shown || ctx.ui.openPanel || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
  const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)
  if (n) { const id = order[+n[1] - 1]; if (id && !e.repeat) press(id, false); e.preventDefault(); e.stopPropagation(); return } if (!asking) return
  if (['KeyW', 'ArrowUp'].includes(e.code)) jump(-1); else if (['KeyS', 'ArrowDown'].includes(e.code)) jump(1); else if (['KeyA', 'ArrowLeft'].includes(e.code)) turn(-1); else if (['KeyD', 'ArrowRight', 'KeyF', 'Tab'].includes(e.code)) { if (!e.repeat || e.code !== 'KeyF') turn(1) } else if (['KeyE', 'Enter', 'Space'].includes(e.code)) { if (!e.repeat) confirm() } else if (e.code === 'Escape') cancel(); else return
  e.preventDefault(); e.stopPropagation()
}
