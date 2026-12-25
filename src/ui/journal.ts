/** The naturalist's notebook: what you have found, where you were standing, who you have met, what you fancy doing next. */
import * as THREE from 'three'
import type { Ctx, ItemCategory, ItemDef } from '../core/types.ts'
import { POIS } from '../world/layout.ts'
import { btn, cap, el, esc, partOfDay, word } from './dom.ts'
import { uiIcon } from './icons.ts'
import { labelArt } from './labels.ts'
import { people } from './registry.ts'
import { snapshot } from './viewer.ts'

interface Seen { d: number; h: number; at: string; n: number; /** a perfect specimen has been grown */ best?: boolean }
interface Goal { t: string; k?: string; done?: number }
interface Data { seen: Record<string, Seen>; places: Record<string, { d: number; h: number }>; people: Record<string, { d: number; h: number; at: string; n: number }>; goals: Goal[]; sales: number; earned: number }
const blank = (): Data => ({ seen: {}, places: {}, people: {}, goals: [], sales: 0, earned: 0 })
let data = blank(), ctx: Ctx, tab = 'plants', pick = '', fresh = new Set<string>(); const firstNow = new Set<string>()
/** Perfect specimens share the page of the ordinary kind. */
const plain = (id: string) => id.replace(/^perfect-/, '')

/** Latin name, and where to look: the clue shown until it is found. */
const FIELD: Record<string, [string, string]> = {
  apple: ['Malus domestica', 'An old orchard tree, near a gate somebody stopped closing.'], plum: ['Prunus domestica', 'Look up, late in the day.'], pear: ['Pyrus communis', 'Heavy boughs, warm walls.'],
  blackberry: ['Rubus fruticosus', 'Along the paths, defended.'], strawberry: ['Fragaria vesca', 'Low down, sunny banks.'], blueberry: ['Vaccinium myrtillus', 'Under the pines, at ankle height.'], cloudberry: ['Rubus chamaemorus', 'High, wet and out of the way.'],
  acorn: ['Quercus robur', 'Wherever there is an oak and a lack of squirrels.'], hazelnut: ['Corylus avellana', 'Woodland edges.'], chestnut: ['Castanea sativa', 'Beneath broad crowns. Mind your paws.'], pinecone: ['Pinus sylvestris', 'Up the slopes, everywhere, underfoot.'],
  chanterelle: ['Cantharellus cibarius', 'Mossy shade, a day after nobody told you.'], porcini: ['Boletus edulis', 'Near old trees that keep to themselves.'], flyagaric: ['Amanita muscaria', 'You will not miss it.'], morel: ['Morchella esculenta', 'Damp hollows. Those who know do not say.'], glowcap: ['Mycena chlorophos', 'Somewhere dark enough to notice.'],
  daisy: ['Leucanthemum vulgare', 'Any meadow worth the name.'], poppy: ['Papaver rhoeas', 'Open ground, bright mornings.'], lavender: ['Lavandula angustifolia', 'Follow the bees east.'], foxglove: ['Digitalis purpurea', 'Woodland edges, standing very straight.'], bluebell: ['Hyacinthoides non-scripta', 'Under old trees, in company.'], sunflower: ['Helianthus annuus', 'Somewhere with nothing in the way of the sky.'], waterlily: ['Nymphaea alba', 'Where the lake forgets to move.'], moonbell: ['Campanula lunaris', 'Not by day.'],
  carrot: ['Daucus carota', 'Grow your own.'], pumpkin: ['Cucurbita maxima', 'Grow your own. Clear some space.'], tomato: ['Solanum lycopersicum', 'Grow your own, against a warm wall.'], cabbage: ['Brassica oleracea', 'Grow your own.'],
  driftwood: ['Lignum errans', 'The shore, after weather.'], feather: ['Garrulus glandarius', 'Beneath where the jays argue.'], riverstone: ['Schist, mostly', 'Where the water has had centuries.'], silver: ['Argentum', 'In rock, in threads.'], gold: ['Aurum', 'In rock, seldom.'],
  quartz: ['Silicon dioxide, blushing', 'The commonest seam, and none the worse for it.'], amber: ['Fossil resin', 'Near very old roots.'], amethyst: ['Quartz, iron, patience', 'Inside dull stones.'], aquamarine: ['Beryl, blue-green', 'Rock that hears water.'], emerald: ['Beryl, chromium', 'Deep, and well behaved about it.'], moonstone: ['Feldspar, layered', 'Hollow hills.'], sunopal: ['Hydrated silica', 'High rock that keeps the evening.'],
}
const near = () => { const p = ctx.player.position; if (ctx.space.id === 'house') return 'indoors'; let b = '', bd = 60; for (const q of POIS) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; b = q.name } } return b ? 'near ' + b : p.x > 60 ? 'in the eastern meadows' : p.z < -60 ? 'in the northern woods' : 'on the way somewhere' }
const stamp = () => ({ d: ctx.clock.day, h: +ctx.clock.hour.toFixed(1) })
const when = (s: { d: number; h: number }) => `day ${s.d}, ${partOfDay(s.h)}`
const PLANTS: ItemCategory[] = ['flower', 'mushroom', 'fruit', 'nut', 'crop'], ROCKS: ItemCategory[] = ['gem', 'material'], THINGS: ItemCategory[] = ['keepsake', 'jewelry']
const CATN: Record<string, string> = { flower: 'Flowers', mushroom: 'Fungi', fruit: 'Fruit', nut: 'Nuts and cones', crop: 'From the garden', gem: 'Stones that shine', material: 'Stones and oddments', keepsake: 'Keepsakes', jewelry: 'Made at the bench', furniture: 'Furniture', decor: 'Decoration', seed: 'Seeds' }
export const catName = (c: string) => CATN[c] ?? cap(c)
export const latin = (id: string) => FIELD[plain(id)]?.[0]

const seenOf = (l: ItemDef[]) => l.filter(d => data.seen[d.id]).length
/** Things worth fancying. None is given to you; you choose, or write your own. */
const IDEAS: { k: string; t: string; of: number; now(): number }[] = [
  { k: 'fungi', t: 'Find five kinds of mushroom', of: 5, now: () => ctx.items.list('mushroom').filter(d => data.seen[d.id]).length },
  { k: 'walk', t: 'Stand in eight places worth naming', of: 8, now: () => Object.keys(data.places).length },
  { k: 'posy', t: 'Pick every flower at least once', of: 8, now: () => ctx.items.list('flower').filter(d => data.seen[d.id] && FIELD[d.id]).length },
  { k: 'save', t: 'Have five hundred petals and no plans for them', of: 500, now: () => ctx.inventory.petals },
  { k: 'folk', t: 'Learn six neighbours by name', of: 6, now: () => Object.keys(data.people).length },
  { k: 'moon', t: 'Stay up for the moonbells', of: 1, now: () => data.seen.moonbell ? 1 : 0 },
  { k: 'sell', t: 'Sell ten things from the stall', of: 10, now: () => data.sales },
  { k: 'gems', t: 'Own one of every gem, briefly', of: 7, now: () => ctx.items.list('gem').filter(d => data.seen[d.id]).length },
  { k: 'high', t: 'See the whole valley at once', of: 1, now: () => data.places.overlook ? 1 : 0 },
]
export const journal = {
  /** True the first time an item is ever picked up. */
  firstTime: (id: string) => firstNow.has(plain(id)),
  /** Where and when it was first found, in words. */
  found: (id: string) => { const s = data.seen[plain(id)]; return s ? `${cap(when(s))}, ${s.at}` : '' },
  placeCount: () => Object.keys(data.places).length,
  setup(c: Ctx) {
    ctx = c
    c.events.on('item:add', d => { const id = plain(d.id), s = data.seen[id]; if (s) { s.n += d.n; if (id !== d.id) s.best = true; return } data.seen[id] = { ...stamp(), at: near(), n: d.n, best: id !== d.id || undefined }; fresh.add(id); firstNow.add(id); setTimeout(() => firstNow.delete(id)); checkGoals() })
    c.events.on('poi:discover', d => { data.places[d.id] ??= stamp(); checkGoals() })
    c.events.on('talk', d => { const p = data.people[d.who]; if (p) p.n++; else { data.people[d.who] = { ...stamp(), at: near(), n: 1 }; checkGoals() } })
    c.events.on('sale', d => { data.sales++; data.earned += d.petals; checkGoals() }); c.events.on('petals', () => checkGoals())
    c.save.slice<Data>('journal', { save: () => data, load: d => { data = { ...blank(), ...d } } })
  },
  open(t?: string) { if (t) tab = t; const e = el('div', 'journal'); draw(e); ctx.ui.open({ id: 'journal', title: 'Field notes', element: e, width: 'wide', side: 'center' }) },
}
function checkGoals() { if (!data) return; for (const g of data.goals) if (g.k && !g.done) { const i = IDEAS.find(x => x.k === g.k); if (i && i.now() >= i.of) { g.done = ctx.clock.day; ctx.ui.toast(`${g.t}. Done, then.`, { kind: 'good', icon: 'goal' }) } } }

const TABS: [string, string, string][] = [['plants', 'Herbarium', 'flower'], ['rocks', 'Minerals', 'gem'], ['places', 'Places', 'pin'], ['people', 'Neighbours', 'person'], ['things', 'Keepsakes', 'keepsake'], ['goals', 'Intentions', 'goal']]
function draw(root: HTMLElement) {
  const y = root.querySelector('.scroll')?.scrollTop ?? 0; root.innerHTML = ''
  const tabs = el('div', 'tabs'); tabs.setAttribute('role', 'tablist')
  for (const [k, n, i] of TABS) { const b = btn(uiIcon(i) + `<span>${n}</span>`, () => { ctx.audio.play('ui-click'); tab = k; pick = ''; draw(root); root.querySelector<HTMLElement>('[aria-selected=true]')?.focus() }, ''); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(k === tab)); if (k === tab) b.dataset.focus = ''; tabs.append(b) }
  const page = el('div', 'split book'); root.append(tabs, page)
  if (tab === 'plants') specimens(page, root, PLANTS); else if (tab === 'rocks') specimens(page, root, ROCKS); else if (tab === 'things') specimens(page, root, THINGS)
  else if (tab === 'places') places(page, root); else if (tab === 'people') folk(page, root); else goals(page, root)
  const s = root.querySelector('.scroll'); if (s) s.scrollTop = y
}
function specimens(page: HTMLElement, root: HTMLElement, cats: ItemCategory[]) {
  const list = el('div', 'scroll sheet'), side = el('aside', 'note'); page.append(list, side)
  const defs = ctx.items.list().filter(d => cats.includes(d.category) && plain(d.id) === d.id), known = defs.filter(d => data.seen[d.id])
  // Made and kept things are never hinted at in advance: only what you own is listed.
  const secret = cats === THINGS, shownDefs = secret ? known : defs
  if (!shownDefs.length) { list.append(el('p', 'blank', 'Nothing kept yet. Give it an afternoon.')); return }
  if (!shownDefs.some(d => d.id === pick)) pick = (known.sort((a, b) => stampOf(b.id) - stampOf(a.id))[0] ?? shownDefs[0]).id
  for (const c of cats) {
    const l = shownDefs.filter(d => d.category === c); if (!l.length) continue
    list.append(el('h3', 'h2 sect', `<span>${catName(c)}</span><span class="soft num">${secret ? l.length : `${seenOf(l)} of ${l.length}`}</span>`)); const g = el('div', 'specs')
    for (const d of l) {
      const s = data.seen[d.id], b = btn(s ? `<img alt="" loading="lazy"><b>${esc(d.name)}</b>` : `<span class="gone">${uiIcon(c)}</span><b class="soft">Not yet</b>`, () => { ctx.audio.play('ui-click'); fresh.delete(d.id); pick = d.id; draw(root); root.querySelector<HTMLElement>('.spec.on')?.focus() }, `spec${d.id === pick ? ' on' : ''}${s ? '' : ' un'}${fresh.has(d.id) ? ' new' : ''}`)
      b.dataset.cat = c; if (s) lazyIcon(b.querySelector('img')!, d.id); g.append(b)
    }
    list.append(g)
  }
  const d = ctx.items.get(pick), s = data.seen[pick], f = FIELD[pick]
  side.innerHTML = s ? `<div class="plate" data-cat="${d.category}"><img alt="" src="${ctx.items.icon(pick)}"></div><h3 class="h1">${esc(d.name)}</h3>${f ? `<p class="latin">${f[0]}</p>` : ''}<p class="desc">${esc(d.desc)}</p><dl><dt>First found</dt><dd>${cap(when(s))}, ${s.at}</dd><dt>Since then</dt><dd>${s.n === 1 ? 'Just the one' : cap(word(s.n)) + ' in all'}</dd>${s.best ? '<dt>Best specimen</dt><dd>Perfect. No notes.</dd>' : ''}${d.value ? `<dt>Goes for about</dt><dd><span class="price">${uiIcon('petal')}${d.value}</span></dd>` : ''}</dl>`
    : `<div class="plate un"><span class="gone">${uiIcon(d.category)}</span></div><h3 class="h1">A gap in the page</h3><p class="desc">${esc(f?.[1] ?? d.tags?.includes('cross') ? 'Not a wild thing. Two good neighbours in a flower bed, perhaps, and some patience.' : 'No notes. Somebody should look into that.')}</p>`
}
const stampOf = (id: string) => { const s = data.seen[id]; return s ? s.d * 24 + s.h : 0 }
const idle: (() => void)[] = []; let busy = false
/** Icons are rendered from real models, so make them a few at a time. */
export function lazyIcon(img: HTMLImageElement, id: string) { idle.push(() => { if (img.isConnected) img.src = ctx.items.icon(id) }); if (!busy) { busy = true; const go = () => { const t = performance.now(); while (idle.length && performance.now() - t < 10) idle.shift()!(); idle.length ? setTimeout(go) : (busy = false) }; setTimeout(go) } }
function places(page: HTMLElement, root: HTMLElement) {
  const list = el('div', 'scroll sheet'), side = el('aside', 'note'); page.append(list, side); const n = Object.keys(data.places).length
  if (!POIS.some(p => p.id === pick)) pick = POIS.filter(p => data.places[p.id]).sort((a, b) => data.places[b.id].d * 24 + data.places[b.id].h - data.places[a.id].d * 24 - data.places[a.id].h)[0]?.id ?? POIS[0].id
  list.append(el('h3', 'h2 sect', `<span>The valley, collected</span><span class="soft num">${n} of ${POIS.length}</span>`)); const g = el('div', 'album')
  for (const p of POIS) { const s = data.places[p.id], b = btn(s ? `${labelArt(p.id)}<b>${esc(p.name)}</b>` : `<span class="gone">${uiIcon('pin')}</span>`, () => { ctx.audio.play('ui-click'); pick = p.id; draw(root); root.querySelector<HTMLElement>('.lab.on')?.focus() }, `lab${s ? '' : ' un'}${p.id === pick ? ' on' : ''}`); if (!s) b.setAttribute('aria-label', 'Not found yet'); g.append(b) }
  list.append(g); const p = POIS.find(q => q.id === pick)!, s = data.places[pick], home = POIS[0], dx = p.x - home.x, dz = p.z - home.z, dir = `${Math.abs(dz) > Math.abs(dx) * 0.5 ? (dz < 0 ? 'north' : 'south') : ''}${Math.abs(dx) > Math.abs(dz) * 0.5 ? (dx < 0 ? 'west' : 'east') : ''}`
  side.innerHTML = s ? `<div class="plate art">${labelArt(p.id)}</div><h3 class="h1">${esc(p.name)}</h3><p class="desc">${esc(p.blurb)}</p><dl><dt>First seen</dt><dd>${cap(when(s))}</dd>${p.id === 'home' ? '' : `<dt>From the house</dt><dd>${cap(dir)}, ${Math.round(Math.hypot(dx, dz) / 10) * 10} metres or so</dd>`}</dl>` : `<div class="plate un"><span class="gone">${uiIcon('pin')}</span></div><h3 class="h1">Unlabelled</h3><p class="desc">There is an empty space here about the size of somewhere ${dir} of the house.</p>`
}
const portraits = new Map<string, string>()
function portrait(name: string) { const p = people.get(name); if (!p?.look) return ''; if (!portraits.has(name)) { try { const r = ctx.makeCritter(p.look); for (let i = 0; i < 8; i++) r.update(0.05, { speed: 0, grounded: true }); portraits.set(name, snapshot(r.root, new THREE.Vector3(0, r.height * 0.7, 0), r.height * 2.3)) } catch (e) { console.warn('[portrait]', e); return '' } } return portraits.get(name)! }
function folk(page: HTMLElement, root: HTMLElement) {
  const list = el('div', 'scroll sheet'), side = el('aside', 'note'); page.append(list, side); const ids = Object.keys(data.people)
  if (!ids.length) { list.append(el('p', 'blank', 'No neighbours noted. They have certainly noted you.')); return } if (!ids.includes(pick)) pick = ids[ids.length - 1]
  list.append(el('h3', 'h2 sect', `<span>People you could ask for sugar</span><span class="soft num">${people.size ? `${ids.length} of ${Math.max(ids.length, people.size)}` : ids.length}</span>`)); const g = el('div', 'specs')
  ids.forEach((n, i) => { const src = portrait(n), b = btn(`${src ? `<img alt="" src="${src}">` : `<span class="gone">${uiIcon('person')}</span>`}<b>${esc(n)}</b>`, () => { ctx.audio.play('ui-click'); pick = n; draw(root); root.querySelector<HTMLElement>('.spec.on')?.focus() }, 'spec' + (n === pick ? ' on' : '')); b.dataset.cat = ['fruit', 'gem', 'jewelry', 'flower', 'crop', 'material'][i % 6]; g.append(b) }); list.append(g)
  const s = data.people[pick], p = people.get(pick), src = portrait(pick); side.innerHTML = `<div class="plate" data-cat="${['fruit', 'gem', 'jewelry', 'flower', 'crop', 'material'][ids.indexOf(pick) % 6]}">${src ? `<img alt="" src="${src}">` : `<span class="gone">${uiIcon('person')}</span>`}</div><h3 class="h1">${esc(pick)}</h3>${p?.role ? `<p class="latin">${esc(p.role)}</p>` : ''}${p?.note ? `<p class="desc">${esc(p.note)}</p>` : ''}<dl><dt>Met</dt><dd>${cap(when(s))}, ${s.at}</dd><dt>Conversations</dt><dd>${cap(word(s.n))}</dd></dl>`
}
function goals(page: HTMLElement, root: HTMLElement) {
  const list = el('div', 'scroll sheet'), side = el('aside', 'note'); page.append(list, side)
  list.append(el('h3', 'h2 sect', '<span>Things I mean to do</span>')); const mine = el('div', 'goals')
  if (!data.goals.length) mine.append(el('p', 'blank', 'Nothing. A respectable plan. If that changes, borrow an idea or write your own.'))
  data.goals.forEach((g, i) => { const d = IDEAS.find(x => x.k === g.k), now = d ? Math.min(d.of, d.now()) : 0, r = el('div', 'goal' + (g.done ? ' done' : ''))
    const tick = btn(g.done ? uiIcon('check') : '', () => { if (d) return; g.done = g.done ? undefined : ctx.clock.day; ctx.audio.play(g.done ? 'place' : 'ui-click'); draw(root) }, 'tick'); tick.disabled = !!d; tick.setAttribute('aria-label', g.done ? 'Done' : 'Mark as done')
    r.append(tick, el('div', 'grow', `<span>${esc(g.t)}</span>${g.done ? `<small class="soft">Done on day ${g.done}</small>` : d && d.of > 1 ? `<small class="soft num">${now} of ${d.of}</small><i class="prog"><i style="width:${now / d.of * 100}%"></i></i>` : ''}`))
    const x = btn(uiIcon('close'), () => { data.goals.splice(i, 1); ctx.audio.play('ui-close'); draw(root) }, 'let'); x.setAttribute('aria-label', 'Let it go'); x.title = 'Let it go'; r.append(x); mine.append(r) })
  const form = el('form', 'row jot'), f = el('input', 'field'); f.placeholder = 'Something of my own'; f.maxLength = 80; f.setAttribute('aria-label', 'Something of my own'); const add = el('button', 'btn', 'Write it down'); form.append(f, add); form.onsubmit = e => { e.preventDefault(); if (!f.value.trim()) return; data.goals.push({ t: f.value.trim() }); ctx.audio.play('place'); draw(root); root.querySelector<HTMLInputElement>('.jot input')?.focus() }
  list.append(mine, form); side.append(el('h3', 'h2', 'Ideas, if wanted'))
  const ideas = IDEAS.filter(i => !data.goals.some(g => g.k === i.k) && i.now() < i.of).slice(0, 5); if (!ideas.length) side.append(el('p', 'soft', 'You have thought of everything.'))
  for (const i of ideas) side.append(btn(`<span class="grow">${esc(i.t)}</span>${uiIcon('plus')}`, () => { data.goals.push({ t: i.t, k: i.k }); ctx.audio.play('place'); draw(root) }, 'idea'))
}
