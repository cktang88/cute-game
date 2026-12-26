/** The bag: a wall of small labels, and the thing itself turning in your paw. */
import { bandArt } from './labels.ts'
import * as THREE from 'three'
import type { Ctx, Interactable, ItemDef } from '../core/types.ts'
import { btn, el, esc } from './dom.ts'
import { uiIcon } from './icons.ts'
import { catName, journal, latin, lazyIcon } from './journal.ts'
import { itemActions, registerItemAction } from './registry.ts'
import { hide, show } from './viewer.ts'
const RAR = ['Common', 'Uncommon', 'Rare', 'Seldom seen'], RVAR = ['common', 'uncommon', 'rare', 'legend']
/** Common wild flowers, greens and twigs share one tab and one cell, so a walk through the meadow does not bury the rest. */
const WILD = 'From the meadow', kind = (d: ItemDef) => d.tags?.includes('wild') ? 'wild' : d.category
const ORDER = ['wild', 'flower', 'mushroom', 'fruit', 'nut', 'baked', 'crop', 'seed', 'gem', 'material', 'jewelry', 'fish', 'keepsake', 'decor', 'furniture']
let cat = 'all', sort = 'new', sel = '', recent: string[] = [], root: HTMLElement | null = null, ctx: Ctx
const SORTS: [string, string][] = [['new', 'Latest'], ['name', 'Name'], ['value', 'Worth'], ['rarity', 'Rarity']]
const MUNCH = ['Gone. No regrets.', 'That was the good one.', 'You had plans for that. Never mind.', 'Eaten standing up, as is traditional.', 'A small private occasion.']
let dropped: { id: string; x: number; z: number; space: 'world' | 'house' }[] = []
function lay(d: typeof dropped[0], pop = false) {
  const sp = ctx.spaces[d.space], y = sp.groundAt(d.x, d.z), m = ctx.items.model(d.id), g = new THREE.Group(), b = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()), k = ctx.items.get(d.id).category === 'furniture' ? 1 : 0.42 / Math.max(b.x, b.y, b.z, 0.01)
  m.scale.multiplyScalar(k); g.add(m); g.position.set(d.x, y, d.z); g.rotation.y = d.x * 7; sp.scene.add(g)
  const it: Interactable = { space: d.space, position: new THREE.Vector3(d.x, y + 0.2, d.z), radius: 1.5, prompt: () => `Pick up ${ctx.items.get(d.id).name.toLowerCase()}`, interact() { ctx.interactables.delete(it); sp.scene.remove(g); dropped = dropped.filter(o => o !== d); ctx.audio.play('pick', { at: it.position }); ctx.inventory.add(d.id, 1, it.position.clone()) } }
  ctx.interactables.add(it); if (pop) ctx.audio.play('place', { at: it.position })
}
export const bag = {
  setup(c: Ctx) {
    ctx = c
    c.events.on('item:add', d => { recent = [d.id, ...recent.filter(i => i !== d.id)]; if (root?.isConnected) draw() }); c.events.on('item:remove', () => { if (root?.isConnected) draw() })
    c.save.slice('bag', { save: () => ({ recent: recent.slice(0, 120), dropped }), load: d => { recent = d.recent ?? []; dropped = d.dropped ?? []; dropped.filter(o => c.items.has(o.id)).forEach(o => lay(o)) } })
    registerItemAction({ id: 'eat', label: 'Eat', icon: 'eat', when: d => ['fruit', 'crop', 'nut', 'mushroom'].includes(d.category), run(id) {
      if (id === 'flyagaric') { c.ui.toast('The label says admire. You admire it.', { icon: id }); return false }
      if (!c.inventory.remove(id)) return; c.ui.close('bag'); c.player.act('eat').then(() => { c.audio.play('pluck', { pitch: 0.8 }); c.ui.toast(MUNCH[Math.floor(Math.random() * MUNCH.length)], { icon: id }) }) } })
    registerItemAction({ id: 'drop', label: 'Put down', icon: 'drop', when: d => d.category !== 'furniture', run(id) {
      if (!c.inventory.remove(id)) return; const p = c.player.position, a = c.player.yaw + (Math.random() - 0.5) * 0.9, o = { id, x: p.x + Math.sin(a) * 0.9, z: p.z + Math.cos(a) * 0.9, space: c.space.id }; dropped.push(o); lay(o, true); return false } })
  },
  open() { root = el('div', 'bag'); draw(); ctx.ui.open({ id: 'bag', title: 'Bag', element: root, width: 'wide', side: 'right', onClose: () => { hide(); root = null } }) },
}
function draw() {
  const r = root!, y = r.querySelector('.scroll')?.scrollTop ?? 0, all = ctx.inventory.all().filter(o => o.n > 0 && ctx.items.has(o.id)).map(o => ({ ...o, d: ctx.items.get(o.id) })), cats = ORDER.filter(c => all.some(o => kind(o.d) === c)); if (cat !== 'all' && !cats.includes(cat)) cat = 'all'
  const f = (document.activeElement as HTMLElement)?.dataset?.f; r.innerHTML = ''
  r.append(el('header', 'band bagband', `${bandArt('bag')}<h2>What I picked up</h2>`)); const head = el('div', 'bag-head'), tabs = el('div', 'tabs icons')
  for (const c of ['all', ...cats]) { const b = btn(uiIcon(c === 'wild' ? 'leaf' : c), () => { ctx.audio.play('ui-click'); cat = c; draw() }, ''); const name = c === 'all' ? 'Pockets' : c === 'wild' ? WILD : catName(c); b.dataset.tip = name; if (c === cat) b.append(el('span', '', name)); b.setAttribute('aria-label', name); b.setAttribute('aria-selected', String(c === cat)); b.dataset.f = 't' + c; tabs.append(b) }
  head.append(tabs); r.append(head)
  const loose = all.every(o => HOUSE.includes(kind(o.d)) || kind(o.d) === 'wild') // nothing but house things: show them after all
  if (!all.length) { r.append(el('div', 'empty-bag', `${uiIcon('bag')}<h3 class="h1">Nothing but lint</h3><p class="soft">Go outside. Pick something up.</p>`)); hide(); return }
  const shows = (o: { d: ItemDef }) => cat === 'all' ? loose || !HOUSE.includes(o.d.category) && kind(o.d) !== 'wild' : kind(o.d) === cat
  const list = all.filter(shows).sort((a, b) => sort === 'name' ? a.d.name.localeCompare(b.d.name) : sort === 'value' ? b.d.value - a.d.value : sort === 'rarity' ? b.d.rarity - a.d.rarity || a.d.name.localeCompare(b.d.name) : (recent.indexOf(a.id) + 999) % 999 - (recent.indexOf(b.id) + 999) % 999)
  if (!list.some(o => o.id === sel)) sel = list[0].id
  const split = el('div', 'split'), left = el('div', 'col leftcol'), sorts = el('div', 'row sorts', `<span class="soft grow">${all.filter(o => shows(o) || cat === 'all' && kind(o.d) === 'wild').reduce((s, o) => s + o.n, 0)} in all</span>`)
  for (const [k, n] of SORTS) { const b = btn(n, () => { ctx.audio.play('ui-click'); sort = k; draw() }, 'chip' + (k === sort ? ' on' : '')); b.dataset.f = 's' + k; b.setAttribute('aria-pressed', String(k === sort)); sorts.append(b) }
  const sc = el('div', 'scroll'), grid = el('div', 'grid'); sc.append(grid); left.append(sorts, sc)
  for (const o of list) { const b = btn(`<img alt=""><span class="n">${o.n}</span>`, () => { if (sel !== o.id) ctx.audio.play('ui-hover'); sel = o.id; draw() }, 'cell' + (o.id === sel ? ' on' : '')); if (o.id === sel) b.dataset.focus = ''; b.dataset.cat = o.d.category; b.dataset.r = String(o.d.rarity); b.dataset.f = 'i' + o.id; b.title = o.d.name; b.setAttribute('aria-label', `${o.d.name}, ${o.n}`); lazyIcon(b.querySelector('img')!, o.id); grid.append(b) }
  const wild = cat === 'all' && !loose ? all.filter(o => kind(o.d) === 'wild') : []; if (wild.length) { const n = wild.reduce((s, o) => s + o.n, 0), b = btn(`<img alt=""><span class="n">${n}</span>`, () => { ctx.audio.play('ui-click'); cat = 'wild'; draw() }, 'cell'); b.dataset.cat = 'flower'; b.dataset.f = 'twild'; b.title = `${WILD}: ${wild.length} kinds`; b.setAttribute('aria-label', `${WILD}: ${wild.length} kinds, ${n} in all`); lazyIcon(b.querySelector('img')!, wild.sort((a, b2) => b2.n - a.n)[0].id); grid.append(b) }
  split.append(left, detail(ctx.items.get(sel), ctx.inventory.count(sel))); r.append(split); sc.scrollTop = y
  if (f) r.querySelector<HTMLElement>(`[data-f="${f}"]`)?.focus({ preventScroll: true })
}
let shown = ''
/** Things for the house stay on their own tab, so forty paintings never bury the apples. */
const HOUSE = ['furniture', 'decor']
function detail(d: ItemDef, n: number) {
  const e = el('aside', 'detail'), stage = el('div', 'plate live'); stage.dataset.cat = d.category
  // the print first; press it to take the real thing out and turn it
  const old = document.querySelector<HTMLCanvasElement>('canvas.viewer'); if (shown === d.id && old?.isConnected) stage.append(old); else { hide(); shown = ''; const p = btn(`<img alt="" src="${ctx.items.icon(d.id)}">`, () => { ctx.audio.play('ui-click'); p.replaceWith(show(ctx.items.model(d.id), 258)); shown = d.id }, 'takeout'); p.dataset.f = 'turn'; p.title = 'Take it out and turn it'; p.setAttribute('aria-label', `Turn ${d.name} around`); stage.append(p) }
  e.append(stage, el('div', 'about', `<h3 class="h1">${esc(d.name)}</h3>${latin(d.id) ? `<p class="latin">${latin(d.id)}</p>` : ''}<div class="row facts"><span class="chip" style="color:var(--r-${RVAR[d.rarity]})">${RAR[d.rarity]}</span>${d.value ? `<span class="chip"><span class="price">${uiIcon('petal')}${d.value}</span></span>` : '<span class="chip">Not for sale</span>'}<span class="chip num">${n} held</span></div><p class="desc">${esc(d.desc)}</p>${d.made ? `<p class="soft where">You made it<br><b>${esc(d.made)}</b></p>` : journal.found(d.id) ? `<p class="soft where">First found<br><b>${journal.found(d.id)}</b></p>` : ''}`))
  const acts = el('div', 'acts'), l = itemActions.filter(a => a.when(d, ctx)); l.sort((a, b) => +(b.main ?? 0) - +(a.main ?? 0))
  l.forEach((a, i) => { const b = btn(`${uiIcon(a.icon ?? 'hand')}${esc(a.label)}`, () => { if (a.run(d.id, ctx) === false) draw(); else ctx.ui.close('bag') }, 'btn' + (i === 0 && a.id !== 'drop' ? ' main' : '')); b.dataset.f = 'a' + a.id; acts.append(b) })
  e.append(acts); return e
}
