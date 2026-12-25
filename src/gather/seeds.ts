/** The seed bar: everything you can plant, in sight whenever there is a bed to plant it in, and nothing chosen for you. */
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
/** Every kind keeps the place and the number it was first given, also when it has run out. */
const places: Record<Bed, string[]> = { bed: [], tree: [] }
let chosenAt = -1
const chosen: Record<Bed, string | null> = { bed: null, tree: null }, known = new Set<string>()
let ctx: Ctx, el: HTMLElement, info: HTMLElement, row: HTMLElement, deeds: HTMLElement, foot: HTMLElement, sort: Bed = 'bed', order: string[] = [], drawn = '', shown = false, peek: string | null = null, note = '', noteT = 0
let asking: { done: (id: string) => void; unlock: () => void; armed: boolean; stick: number } | null = null
const name = (id: string) => ctx.items.get(id).name, is = (id: string, b: Bed) => { const g = growOf(id); return !!g && ctx.items.has(id) && !!ctx.items.get(id).growsInto && (g.form === 'tree') === (b === 'tree') }
const have = (b: Bed) => ctx.inventory.all().filter(i => i.n > 0 && is(i.id, b)).map(i => i.id).sort((x, y) => rank(x) - rank(y))
const tell = (id: string) => { const g = growOf(id)!, n = ctx.inventory.count(id); return n ? `<b>${name(id)}</b>, ${n} left. ${isPerfect(id) ? 'A perfect one is likelier to give another. ' : ''}${kindOf(id) === 'moon-melon' ? 'Flowers after dark. ' : ''}Likes ${name(g.likes).toLowerCase()} beside it. ${g.hours < 2.3 ? 'Quick' : g.hours < 3.3 ? 'Steady' : 'Takes its time'}${g.again ? ', keeps giving' : ''}` : `<b>${name(id)}</b>, none left. ${WHERE[kindOf(id)] ?? 'Out in the valley'}` }

export const seeds = {
  get asking() { return !!asking }, get shown() { return shown },
  has: (tree: boolean) => have(tree ? 'tree' : 'bed').length > 0,
  /** The seed that would go in now, or null if you have not said, or have run out of what you said. With a single kind in the bag and nothing said there is nothing to ask. */
  pick(tree: boolean): string | null { const b: Bed = tree ? 'tree' : 'bed', c = chosen[b]; if (c) return ctx.inventory.count(c) ? c : null; const l = have(b); return l.length === 1 ? l[0] : null },
  choose(id: string) { if (!growOf(id)) return; chosen[growOf(id)!.form === 'tree' ? 'tree' : 'bed'] = id; chosenAt = ctx.time; peek = null; noteT = 0 },
  /** When you last said what goes in. */ get said() { return chosenAt },
  /** The last one has just gone in. */
  out(id: string) { note = `That was the last of the ${name(id).toLowerCase()}.${have(sort).length ? ' Choose what goes in next' : ''}`; noteT = 8; if (ctx.items.has(id)) sound('ui-close', ctx.player.position) },
  save: () => ({ chosen: { ...chosen }, known: [...known], places: { bed: [...places.bed], tree: [...places.tree] } }),
  load(d?: { chosen: Record<Bed, string | null>; known: string[]; places?: Record<Bed, string[]> }) { chosenAt = -1; for (const b of ['bed', 'tree'] as Bed[]) places[b] = (d?.places?.[b] ?? []).filter(i => growOf(i)); drawn = ''; chosen.bed = d?.chosen.bed ?? null; chosen.tree = d?.chosen.tree ?? null; known.clear(); d?.known.forEach(k => { if (GROW[k]) known.add(k) }) },
  setup(c: Ctx) {
    ctx = c; el = document.createElement('div'); el.className = 'gs'; el.setAttribute('role', 'toolbar'); el.setAttribute('aria-label', 'Seeds')
    el.innerHTML = '<p class="gs-info"></p><div class="gs-row"></div><div class="gs-end"><p class="gs-foot"></p><div class="gs-deeds"></div></div>'; [info, row, foot, deeds] = ['info', 'row', 'foot', 'deeds'].map(k => el.querySelector<HTMLElement>('.gs-' + k)!); c.ui.root.append(el)
    c.events.on('gather', e => { if (GROW[kindOf(e.id)]) known.add(kindOf(e.id)) }); c.events.on('crop:harvest', e => { if (GROW[kindOf(e.id)]) known.add(kindOf(e.id)) })
    row.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('.cell'); if (b) press(b.dataset.id!) }); row.addEventListener('pointerover', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('.cell'); peek = b?.dataset.id ?? null }); row.addEventListener('pointerleave', () => { peek = null })
    addEventListener('keydown', key, true)
    addEventListener('wheel', e => { if (!shown || ctx.ui.openPanel || !(e.target === ctx.renderer.domElement || el.contains(e.target as Node))) return; if (!live && !asking && !el.contains(e.target as Node)) return; e.preventDefault(); e.stopPropagation(); const t = performance.now(); if (t < wheelAt || !e.deltaY) return; wheelAt = t + 70; turn(e.deltaY > 0 ? 1 : -1) }, { capture: true, passive: false })
    addEventListener('pointerdown', e => { if (asking && !el.contains(e.target as Node)) { e.stopPropagation(); cancel() } }, true)
  },
  /** Stops and asks. Nothing goes in until somebody has said what. */
  ask(tree: boolean, done: (id: string) => void, first?: string) {
    if (asking || !have(tree ? 'tree' : 'bed').length) return; sort = tree ? 'tree' : 'bed'; rebuild(); noteT = 0; asking = { done, unlock: ctx.input.lock('seeds'), armed: false, stick: 0 }
    if (!order.includes(chosen[sort] ?? '') || !ctx.inventory.count(chosen[sort]!)) peek = order.find(i => ctx.inventory.count(i)) ?? null; else peek = chosen[sort]; if (first && ctx.inventory.count(first)) peek = first; ctx.audio.play('ui-open')
  },
  update(dt: number, o: { /** a bed or a tree pit beside you that could take a seed */ show: Bed | null; /** the chosen square is one that wants planting: the wheel is ours */ live: boolean; /** what the foot says */ foot: string; /** buttons for the whole bed */ deeds?: { label: string; run: () => void; main?: boolean; off?: boolean }[] }) {
    live = o.live; noteT -= dt; const b = asking ? sort : o.show, any = !!b && (have(b).length > 0 || [...known].some(k => is(k, b))), on = any || !!o.foot || !!o.deeds?.length
    if (b && any && (!shown || b !== sort)) { sort = b; rebuild() } shown = any; for (const i of have('bed')) known.add(kindOf(i)); for (const i of have('tree')) known.add(kindOf(i))
    el.classList.toggle('on', on && !ctx.ui.openPanel); el.classList.toggle('ask', !!asking); el.classList.toggle('finger', point.finger); ctx.ui.root.classList.toggle('seedbar', on)
    if (any) draw(); row.hidden = !any
    const want = asking || noteT > 0 ? '' : seeds.pick(sort === 'tree'), text = !any ? '' : asking ? `<b class="h2">What goes in here?</b>${peek ? ` <span>${tell(peek)}</span>` : ''}` : noteT > 0 && !peek ? note : peek ? tell(peek) : want ? tell(want) : have(sort).length ? 'Choose what to plant' : 'Nothing to plant yet. Any crop is its own seed'
    if (info.innerHTML !== text) info.innerHTML = text; info.hidden = !text && !o.deeds?.length
    const f = asking ? padActive() ? '<kbd>Left</kbd><kbd>Right</kbd> choose, <kbd>X</kbd> plant, <kbd>B</kbd> not now' : point.finger ? 'Tap one. Tap beside it for not now' : '<kbd>1</kbd> to <kbd>9</kbd> or wheel choose, <kbd>E</kbd> or a click plants, <kbd>Esc</kbd> not now' : (any && have(sort).length > 1 ? padActive() ? '<kbd>Y</kbd> other seeds. ' : point.finger ? '' : '<kbd>1</kbd> to <kbd>9</kbd>, <kbd>F</kbd> or wheel for other seeds. ' : '') + o.foot
    if (foot.innerHTML !== f) foot.innerHTML = f; foot.hidden = !f
    const sig = (o.deeds ?? []).map(d => d.label + !!d.off).join('|'); if (deeds.dataset.sig !== sig) { deeds.dataset.sig = sig; deeds.replaceChildren(...(o.deeds ?? []).map((d, i) => { const q = document.createElement('button'); q.className = `btn small${d.main ? ' main' : ''}`; q.textContent = d.label; q.disabled = !!d.off; q.onclick = () => runs[i]?.(); return q })) } runs = (o.deeds ?? []).map(d => d.run); deeds.hidden = !sig || !!asking
    if (!asking) return; const I = ctx.input, hold = I.down('interact'), x = I.move.x + I.move.y * -1 // a pad, or the walking keys, move along the bar
    if (!asking.armed) { if (!hold) asking.armed = true; return } if (I.pressed('cancel')) { cancel(); return } if (I.pressed('interact')) { confirm(); return }
    if (padActive()) { if (Math.abs(x) < 0.3) asking.stick = 0; else if ((asking.stick -= dt) <= 0) { asking.stick = 0.24; turn(Math.sign(x)) } }
  },
}
let live = false, wheelAt = 0, runs: (() => void)[] = []
/** What is new goes to the end; nothing ever moves. */
function rebuild() { const l = places[sort]; for (const id of [...have(sort), ...ORDER.filter(k => known.has(k) && is(k, sort))]) if (!l.includes(id)) l.push(id); order = l; drawn = '' }
function draw() {
  if (have(sort).some(id => !order.includes(id))) rebuild()
  const on = asking ? peek : seeds.pick(sort === 'tree') ?? chosen[sort], sig = sort + on + order.map(i => i + ctx.inventory.count(i)).join(); if (sig === drawn) return
  const ids = [...row.children].map(c => (c as HTMLElement).dataset.id).join(); drawn = sig
  if (ids !== order.join()) row.replaceChildren(...order.map(id => { const b = document.createElement('button'), im = document.createElement('img'), d = ctx.items.get(id); b.className = 'cell'; b.dataset.id = id; b.dataset.cat = d.category; if (d.rarity) b.dataset.r = String(d.rarity); im.alt = ''; const t = document.createElement('span'), n = document.createElement('span'), k = document.createElement('kbd'); t.className = 'gs-name'; t.textContent = d.name; n.className = 'n'; b.append(im, n, t, k); lazyIcon(im, id); return b }))
  let k = 0; for (const c of row.children as HTMLCollectionOf<HTMLElement>) { const id = c.dataset.id!, n = ctx.inventory.count(id); c.classList.toggle('on', id === on); c.classList.toggle('none', !n); c.querySelector('.n')!.textContent = String(n); const kb = c.querySelector('kbd')!; kb.textContent = ++k < 10 ? String(k) : ''; kb.hidden = !kb.textContent; c.setAttribute('aria-label', `${name(id)}, ${n || 'none'}${n ? '' : ' left. ' + (WHERE[kindOf(id)] ?? '')}`); c.setAttribute('aria-pressed', String(id === on)); if (id === on) row.scrollTo({ left: c.offsetLeft - row.clientWidth / 2 + 34, behavior: 'smooth' }) }
}
const owned = () => order.filter(i => ctx.inventory.count(i))
function turn(d: number) { const l = owned(); if (!l.length) return; const now = asking ? peek : chosen[sort] ?? seeds.pick(sort === 'tree'), i = l.indexOf(now ?? ''), id = l[i < 0 ? d > 0 ? 0 : l.length - 1 : (i + d + l.length) % l.length]; ctx.audio.play('ui-hover'); if (asking) peek = id; else seeds.choose(id) }
function press(id: string) { if (!ctx.inventory.count(id)) { peek = id; ctx.audio.play('ui-hover'); return } ctx.audio.play('ui-click'); if (asking) { peek = id; confirm() } else seeds.choose(id) }
function confirm() { const a = asking, id = peek; if (!a || !id || !ctx.inventory.count(id)) return; asking = null; seeds.choose(id); setTimeout(a.unlock, 40); a.done(id) }
function cancel() { const a = asking; if (!a) return; asking = null; peek = null; ctx.audio.play('ui-close'); setTimeout(a.unlock, 40) }
function key(e: KeyboardEvent) {
  if (!shown || ctx.ui.openPanel || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
  const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)
  if (n) { const id = order[+n[1] - 1]; if (id) { if (asking) { peek = id; ctx.audio.play('ui-hover') } else press(id) } e.preventDefault(); e.stopPropagation(); return } if (!asking) return
  if (['KeyA', 'ArrowLeft', 'ArrowUp'].includes(e.code)) turn(-1); else if (['KeyD', 'ArrowRight', 'ArrowDown', 'KeyF', 'Tab'].includes(e.code)) { if (!e.repeat || e.code !== 'KeyF') turn(1) } else if (['KeyE', 'Enter', 'Space'].includes(e.code)) { if (!e.repeat) confirm() } else if (e.code === 'Escape') cancel(); else return
  e.preventDefault(); e.stopPropagation()
}
