/** The naturalist's notebook: what you have found, where you were standing, who you have met, what you fancy doing next. */
import * as THREE from 'three'
import { rare } from '../gather/rare.ts'
import type { Ctx, ItemCategory, ItemDef } from '../core/types.ts'
import { ground, pairs, plant, tall } from './plate.ts'
import { POIS, riverDistAt } from '../world/layout.ts'
import { anyMended, mendedPage } from './mended.ts'
import { hasBook, ordersPage } from './orders.ts'
import { lettersPage, unread } from './letters.ts'
import { fishPage, hasFish } from './fishpage.ts'
import { songPage } from './songpage.ts'
import { landPage, meetLands, type Met } from './landpage.ts'
import { leads } from '../core/leads.ts'
import { btn, cap, el, esc, partOfDay, word, dated } from './dom.ts'
import { uiIcon } from './icons.ts'
import { bandArt, hasLabel, labelArt, miniMap } from './labels.ts'
import { face, hasFace, self } from './faces.ts'
import { settings } from '../core/settings.ts'
import { padActive } from './hud.ts'
import { givenDrawings, errands, people, registerPerson, wish } from './registry.ts'
import { PEOPLE } from '../shop/people/index.ts'
import { snapshot } from './viewer.ts'

interface Seen { x?: number; z?: number; d: number; h: number; at: string; n: number; /** a perfect specimen has been grown */ best?: boolean; /** where one was last picked up */ last?: { d: number; h: number; at: string } }
interface Goal { t: string; k?: string; done?: number }
interface Data { seen: Record<string, Seen>; places: Record<string, { d: number; h: number }>; people: Record<string, Seen>; goals: Goal[]; /** the six lands stood in */ lands?: Met; sales: number; earned: number; /** what you call yourself, if you have said */ me?: string }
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
  daisy: ['Leucanthemum vulgare', 'Any meadow worth the name.'], poppy: ['Papaver rhoeas', 'Open ground, bright mornings.'], lavender: ['Lavandula angustifolia', 'Follow the bees east.'], foxglove: ['Digitalis purpurea', 'Woodland edges, standing very straight.'], bluebell: ['Hyacinthoides non-scripta', 'Under old trees, in company.'], sunflower: ['Helianthus annuus', 'Somewhere with nothing in the way of the sky.'], waterlily: ['Nymphaea alba', 'Where the lake forgets to move.'], moonbell: ['Campanula lunaris', 'Not by day.'], 'evening-primrose': ['Oenothera biennis', 'Round the house, once the lamps are lit.'],
  cornflower: ['Centaurea cyanus', 'Out in the open grass, among the poppies.'], buttercup: ['Ranunculus acris', 'Damp meadows. Bring your chin.'], lupin: ['Lupinus perennis', 'Tall and purple, where the grass is long.'], 'cow-parsley': ['Anthriscus sylvestris', 'White lace beside the paths.'], sorrel: ['Rumex acetosa', 'Red haze over the meadow.'], iris: ['Iris sibirica', 'With its feet in the water.'], 'meadow-lily': ['Lilium bulbiferum', 'Orange, freckled, where the light comes through.'], moonflower: ['Oenothera lunae', 'Low and pale, in Lamplight Hollow.'], clover: ['Trifolium pratense', 'In the lawn. Look down.'],
  browncap: ['Agrocybe praecox', 'In the leaves, minding its business.'], glimmercap: ['Mycena minor', 'Small lights in the dark wood.'], reed: ['Phragmites australis', 'Round the edges of the lake.'], fern: ['Dryopteris filix-mas', 'Anywhere the sun gives up.'], seedhead: ['Rumex obtusifolius', 'Brown spires, end of the season.'], twig: ['Ramus delapsus', 'Under any tree. Under all of them.'],
  'coffee-cherry': ['Coffea arabica', 'Under the glass by your potting shed. Never let it go thirsty.'], 'tea-leaves': ['Camellia sinensis', 'The Steaming Terraces. Best while the dew is on.'], honey: ['Mel lavandulae', 'Ask at Lavender Steps, late in the afternoon.'],
  wheat: ['Triticum aestivum', 'Run wild round the mill. Grow your own.'], oats: ['Avena sativa', 'Between the mill and the village, whispering.'], flour: ['What the stones are for', 'Tilly\'s Mill, once it turns.'], 'flour-fine': ['The same, only better', 'Perfect wheat, and the mill.'], bread: ['Flour, water, an afternoon', 'Your own oven.'], 'bread-fine': ['Flour, water, pride', 'Your own oven, on a good day.'],
  carrot: ['Daucus carota', 'Grow your own.'], pumpkin: ['Cucurbita maxima', 'Grow your own. Clear some space.'], 'moon-melon': ['Cucumis lunae', 'Near home, after dark. Follow the moths.'], tomato: ['Solanum lycopersicum', 'Grow your own, against a warm wall.'], cabbage: ['Brassica oleracea', 'Grow your own.'],
  driftwood: ['Lignum errans', 'The shore, after weather.'], feather: ['Garrulus glandarius', 'Beneath where the jays argue.'], riverstone: ['Schist, mostly', 'Where the water has had centuries.'], silver: ['Argentum', 'In rock, in threads.'], gold: ['Aurum', 'In rock, seldom.'],
  quartz: ['Silicon dioxide', 'The commonest seam, and none the worse for it.'], amber: ['Fossil resin', 'Near very old roots.'], amethyst: ['Quartz, iron, patience', 'Inside dull stones.'], aquamarine: ['Beryl, blue-green', 'Rock that hears water.'], emerald: ['Beryl, chromium', 'Deep, and well behaved about it.'], moonstone: ['Feldspar, layered', 'Hollow hills.'], sunopal: ['Hydrated silica', 'High rock that keeps the evening.'],
}
const near = () => { const p = ctx.player.position; if (ctx.space.id === 'house') return 'indoors'; let b = '', bd = 60; for (const q of POIS) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; b = q.name } } if (riverDistAt(p.x, p.z) < 15) return b ? 'by the river, near ' + b : 'by the river'; return b ? 'near ' + b : p.x > 60 ? 'in the eastern meadows' : p.z < -60 ? 'in the northern woods' : 'on the way somewhere' }
const spot = () => ctx.space.id === 'house' ? { x: POIS[0].x, z: POIS[0].z } : { x: Math.round(ctx.player.position.x), z: Math.round(ctx.player.position.z) }
const stamp = () => ({ d: ctx.clock.day, h: +ctx.clock.hour.toFixed(1) })
const when = (s: { d: number; h: number }) => `${dated(s.d)}, ${partOfDay(s.h)}`
const PLANTS: ItemCategory[] = ['flower', 'mushroom', 'fruit', 'nut', 'crop'], ROCKS: ItemCategory[] = ['gem', 'material'], THINGS: ItemCategory[] = ['keepsake', 'jewelry']
const CATN: Record<string, string> = { flower: 'Flowers', mushroom: 'Fungi', fruit: 'Fruit', nut: 'Nuts and cones', baked: 'Baked', crop: 'From the garden', gem: 'Stones that shine', material: 'Stones and oddments', keepsake: 'Keepsakes', jewelry: 'Made at the bench', furniture: 'Furniture', decor: 'Decoration', seed: 'Seeds' }
export const catName = (c: string) => CATN[c] ?? cap(c)
export const latin = (id: string) => FIELD[plain(id)]?.[0]

const seenOf = (l: ItemDef[]) => l.filter(d => data.seen[d.id]).length
/** Things worth fancying. None is given to you; you choose, or write your own. */
const IDEAS: { k: string; t: string; of: number; now(): number }[] = [
  { k: 'fungi', t: 'Find five kinds of mushroom', of: 5, now: () => ctx.items.list('mushroom').filter(d => data.seen[d.id]).length },
  { k: 'walk', t: 'Stand in eight places worth naming', of: 8, now: () => Object.keys(data.places).length },
  { k: 'posy', t: 'Pick eight kinds of flower', of: 8, now: () => ctx.items.list('flower').filter(d => data.seen[d.id] && FIELD[d.id]).length },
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
  /** A small map marking where it was first found, or nothing. */
  map: (id: string) => { const s = data.seen[plain(id)]; return s?.x === undefined ? '' : miniMap(s.x, s.z!) },
  portrait,
  metLands: () => data.lands ??= {},
  /** Every frame: has one of the six lands just been reached? */
  lands: (dt: number) => meetLands(ctx, data.lands ??= {}, dt),
  /** Where and when it was first found, in words. */
  found: (id: string) => { const s = data.seen[plain(id)]; return s ? `${cap(when(s))}, ${s.at}` : '' },
  get me() { return data.me ?? '' }, set me(n: string) { data.me = n.trim() || undefined }, met: () => Object.keys(data.people).length, self,
  placeCount: () => Object.keys(data.places).length,
  setup(c: Ctx) {
    ctx = c; for (const p of PEOPLE) registerPerson(p)
    c.events.on('item:add', d => { const id = plain(d.id), s = data.seen[id]; if (s) { s.n += d.n; if (d.from) s.last = { ...stamp(), at: near() }; if (id !== d.id) s.best = true; return } data.seen[id] = { ...stamp(), ...spot(), at: near(), n: d.n, best: id !== d.id || undefined }; fresh.add(id); firstNow.add(id); setTimeout(() => firstNow.delete(id)); checkGoals() })
    c.events.on('poi:discover', d => { data.places[d.id] ??= stamp(); checkGoals() })
    c.events.on('talk', e => { const d = { who: PEOPLE.find(q => q.id === e.who)?.name ?? e.who }, p = data.people[d.who]; if (p) p.n++; else { data.people[d.who] = { ...stamp(), ...spot(), at: near(), n: 1 }; checkGoals() } })
    c.events.on('sale', d => { data.sales++; data.earned += d.petals; checkGoals() }); c.events.on('petals', () => checkGoals())
    void fetchTrays(); c.save.slice<Data>('journal', { save: () => data, load: d => { data = { ...blank(), ...d } } })
  },
  get tab() { return tab }, open(t?: string, p?: string) { if (t) { tab = t; pick = p ?? '' } else if (padActive() ? unread().length : false) { tab = 'letters'; pick = '' } else if (tab === 'letters' && !padActive()) { tab = 'plants'; pick = '' } /* letters have a button of their own, except on a pad */ const e = el('div', 'journal'); draw(e); ctx.ui.open({ id: 'journal', title: 'Field notes', element: e, width: 'wide', side: 'center', onClose: () => { fresh.clear(); giveBack() } }) },
}
function checkGoals() { if (!data) return; for (const g of data.goals) if (g.k && !g.done) { const i = IDEAS.find(x => x.k === g.k); if (i && i.now() >= i.of) { g.done = ctx.clock.day; ctx.ui.toast(`${g.t}. Done, then.`, { kind: 'good', icon: 'goal' }) } } }

const TABS: [string, string, string][] = [['letters', 'Letters', 'letter'], ['plants', 'Herbarium', 'flower'], ['rocks', 'Minerals', 'gem'], ['fish', 'Fish', 'fish'], ['places', 'Places', 'pin'], ['lands', 'Lands', 'map'], ['people', 'Neighbours', 'person'], ['things', 'Keepsakes', 'keepsake'], ['trays', 'Trays', 'jewelry'], ['mended', 'Mended', 'mend'], ['orders', 'Orders', 'orders'], ['songs', 'Songbook', 'sound'], ['goals', 'Intentions', 'goal']]
const HEAD: Record<string, string> = { letters: 'What people have asked', fish: 'What came up', songs: 'What was playing', plants: 'Things that grow', rocks: 'Things underfoot', places: 'The valley, collected', lands: 'Over the rim', people: 'The neighbours', trays: 'All my own work', mended: 'What works again', orders: 'Ansel’s order book', things: 'Kept for no reason', goals: 'Things I mean to do' }
/** The shop's collection of everything made. Fetched once all is running: the shop itself needs this file, and a plain import would go round in a circle. */
let shopTrays: { page: typeof import('../shop/tray.ts').trayPage; count(): number } | null = null
const fetchTrays = () => Promise.all([import('../shop/tray.ts'), import('../shop/collection.ts')]).then(([a, b]) => { shopTrays = { page: a.trayPage, count: () => b.trays.all().length } })
/** The trays borrow the one jewelry stage: handed back before anything else is drawn. */
let borrowed: (() => void) | null = null
const giveBack = () => { const f = borrowed; borrowed = null; f?.() }
function draw(root: HTMLElement) {
  giveBack()
  const y = root.querySelector('.scroll')?.scrollTop ?? 0; root.innerHTML = ''
  const tabs = el('div', 'tabs'); tabs.setAttribute('role', 'tablist')
  const closed = (k: string) => k === 'mended' && !anyMended() || k === 'orders' && !hasBook() || k === 'fish' && !hasFish() || k === 'trays' && !shopTrays?.count() || k === 'lands' && !Object.keys(data.lands ??= {}).length; if (closed(tab)) tab = 'goals'
  for (const [k, n, i] of TABS) { if (closed(k)) continue; const b = btn(uiIcon(i) + `<span>${n}</span>`, () => { ctx.audio.play('ui-click'); tab = k; pick = ''; draw(root); root.querySelector<HTMLElement>('[aria-selected=true]')?.focus() }, ''); b.setAttribute('role', 'tab'); b.setAttribute('aria-label', n); b.dataset.tip = n; b.setAttribute('aria-selected', String(k === tab)); if (k === tab) b.dataset.focus = ''; tabs.append(b) }
  const page = el('div', 'split book'); root.append(el('header', 'band ' + tab, `${bandArt(tab)}<h2>${HEAD[tab]}</h2>`), tabs, page)
  if (tab === 'plants') specimens(page, root, PLANTS); else if (tab === 'rocks') specimens(page, root, ROCKS); else if (tab === 'things') specimens(page, root, THINGS)
  else if (tab === 'places') places(page, root); else if (tab === 'lands') landPage(ctx, page, data.lands ??= {}, when, pick, id => { pick = id; draw(root); root.querySelector<HTMLElement>('.lab.on')?.focus() }); else if (tab === 'people') folk(page, root); else if (tab === 'mended') mendedPage(ctx, page, pick, w => { pick = w; draw(root); root.querySelector<HTMLElement>('.stamp.on')?.focus() }); else if (tab === 'orders') ordersPage(ctx, page); else if (tab === 'songs') songPage(ctx, page); else if (tab === 'trays') page.classList.add('one', 'traypage'), borrowed = shopTrays!.page(ctx, page); else if (tab === 'fish') fishPage(ctx, page, pick, id => { pick = id; draw(root); root.querySelector<HTMLElement>('.swims.on')?.focus() }); else if (tab === 'letters') lettersPage(ctx, page, pick, id => { pick = id; draw(root); root.querySelector<HTMLElement>('.env.on')?.focus() }); else goals(page, root)
  const s = root.querySelector('.scroll'); if (s) s.scrollTop = y
}
function specimens(page: HTMLElement, root: HTMLElement, cats: ItemCategory[]) {
  const list = el('div', 'scroll sheet'), side = el('aside', 'jnote'); page.append(list, side)
  const defs = ctx.items.list().filter(d => cats.includes(d.category) && plain(d.id) === d.id), known = defs.filter(d => data.seen[d.id])
  // Made and kept things are never hinted at in advance: only what you own is listed.
  const secret = cats === THINGS, shownDefs = secret ? known : defs
  if (!shownDefs.length) { list.append(el('p', 'blank', 'Nothing kept yet. Give it an afternoon.')); return }
  if (!shownDefs.some(d => d.id === pick)) pick = (known.sort((a, b) => cats.indexOf(a.category) - cats.indexOf(b.category) || stampOf(b.id) - stampOf(a.id))[0] ?? cats.flatMap(c => shownDefs.filter(d => d.category === c))[0] ?? shownDefs[0]).id
  for (const c of cats) {
    const l = shownDefs.filter(d => d.category === c); if (!l.length) continue
    list.append(el('h3', 'h2 sect', `<span>${catName(c)}</span><span class="soft num">${secret ? l.length : `${seenOf(l)} of ${l.length}`}</span>`)); const g = el('div', 'plot'); const high = Math.max(...l.map(tall)) + 10; g.style.backgroundImage = ground(secret, high); g.style.setProperty('--stand', high + 'px')
    for (const d of l) {
      const s = data.seen[d.id], two = pairs(d), b = btn(`<span class="stand">${'<img alt="">'.repeat(two ? 2 : 1)}</span><b>${s ? esc(d.name) : '?'}</b>`, () => { ctx.audio.play('ui-click'); fresh.delete(d.id); pick = d.id; draw(root); root.querySelector<HTMLElement>('.spec.on')?.focus() }, `spec${d.id === pick ? ' on' : ''}${s ? '' : ' un'}${fresh.has(d.id) ? ' new' : ''}`); if (!s) b.setAttribute('aria-label', 'Not found yet')
      g.append(b); plant(ctx, [...b.querySelectorAll('img')], d, !s)
    }
    list.append(g)
  }
  const d = ctx.items.get(pick), s = data.seen[pick], f = FIELD[pick]
  side.innerHTML = s ? `<div class="plate" data-cat="${d.category}"><img alt="" src="${ctx.items.icon(pick)}"></div><h3 class="h1">${esc(d.name)}</h3>${f ? `<p class="latin">${f[0]}</p>` : ''}<p class="desc">${esc(d.desc)}</p><dl><dt>First found</dt><dd>${cap(when(s))}, ${s.at}</dd>${s.x === undefined ? '' : miniMap(s.x, s.z!)}<dt>Since then</dt><dd>${s.n === 1 ? 'Just the one' : cap(word(s.n)) + ' in all'}</dd>${s.best ? '<dt>Best specimen</dt><dd>Perfect. No notes.</dd>' : ''}${d.value ? `<dt>Goes for about</dt><dd><span class="price">${uiIcon('petal')}${d.value}</span></dd>` : ''}</dl>`
    : `<div class="plate un"><span class="gone">${uiIcon(d.category)}</span></div><h3 class="h1">A gap in the page</h3><p class="desc">${esc(f?.[1] ?? rare(d.id)?.hint ?? (d.tags?.includes('cross') ? 'Not a wild thing. Two good neighbours in a flower bed, perhaps, and some patience.' : 'No notes. Somebody should look into that.'))}</p>`
}
const stampOf = (id: string) => { const s = data.seen[id]; return s ? s.d * 24 + s.h : 0 }
const idle: (() => void)[] = []; let busy = false
/** Icons are rendered from real models, so make them a few at a time. */
const made = new Set<string>()
export function lazyIcon(img: HTMLImageElement, id: string) { if (made.has(id)) { img.src = ctx.items.icon(id); return } idle.push(() => { if (img.isConnected) { img.src = ctx.items.icon(id); made.add(id) } }); if (!busy) { busy = true; const go = () => { const t = performance.now(); while (idle.length && performance.now() - t < 10) try { idle.shift()!() } catch (e) { console.error('[picture]', e) } idle.length ? setTimeout(go) : (busy = false) }; setTimeout(go) } }
function places(page: HTMLElement, root: HTMLElement) {
  const list = el('div', 'scroll sheet'), side = el('aside', 'jnote'); page.append(list, side); const n = Object.keys(data.places).length
  if (!POIS.some(p => p.id === pick)) pick = POIS.filter(p => data.places[p.id]).sort((a, b) => data.places[b.id].d * 24 + data.places[b.id].h - data.places[a.id].d * 24 - data.places[a.id].h)[0]?.id ?? POIS[0].id
  list.append(el('h3', 'h2 sect', `<span>Places worth naming</span><span class="soft num">${n} of ${POIS.length}</span>`)); const g = el('div', 'album')
  for (const p of POIS) { const s = data.places[p.id], b = btn(s ? `${labelArt(p.id)}<b>${esc(p.name)}</b>` : `<span class="gone">${uiIcon('pin')}</span>`, () => { ctx.audio.play('ui-click'); pick = p.id; draw(root); root.querySelector<HTMLElement>('.lab.on')?.focus() }, `lab${s ? '' : ' un'}${p.id === pick ? ' on' : ''}`); if (!s) b.setAttribute('aria-label', 'Not found yet'); g.append(b) }
  list.append(g); const p = POIS.find(q => q.id === pick)!, s = data.places[pick], home = POIS[0], dx = p.x - home.x, dz = p.z - home.z, dir = `${Math.abs(dz) > Math.abs(dx) * 0.5 ? (dz < 0 ? 'north' : 'south') : ''}${Math.abs(dx) > Math.abs(dz) * 0.5 ? (dx < 0 ? 'west' : 'east') : ''}`
  side.innerHTML = s ? `<div class="plate art">${labelArt(p.id)}</div><h3 class="h1">${esc(p.name)}</h3><p class="desc">${esc(p.blurb)}</p><dl><dt>First seen</dt><dd>${cap(when(s))}</dd>${p.id === 'home' ? '' : `<dt>From the house</dt><dd>${cap(dir)}, ${Math.round(Math.hypot(dx, dz) / 10) * 10} metres or so</dd>`}</dl>${miniMap(p.x, p.z)}` : `<div class="plate un"><span class="gone">${uiIcon('pin')}</span></div><h3 class="h1">Unlabelled</h3><p class="desc">There is an empty space here about the size of somewhere ${dir} of the house.</p>`
}
/** Each mood is also a way of holding yourself: how far you turn, from where we look, how the head tips, how close. */
const POSE: Record<string, [number, number, number, number]> = { neutral: [-0.42, 0.09, 0, 2], happy: [-0.3, -0.02, 0.1, 1.9], surprised: [-0.16, 0.02, -0.04, 2.05], sad: [-0.62, 0.3, -0.09, 1.95], sleepy: [-0.5, 0.2, 0.14, 1.95], smug: [0.36, 0.0, -0.09, 1.9] }
const portraits = new Map<string, string>()
/** Head and shoulders of someone, in a mood. Empty if we do not know what they look like. */
export function portrait(name: string, mood: Parameters<import('../core/types.ts').CritterRig['mood']>[0] | 'own' = 'neutral') {
  if (hasFace(name)) return face(name, mood, settings.reducedMotion); if (mood === 'own') mood = 'neutral'; const p = people.get(name), k = name + mood; if (!p?.look) return ''; if (portraits.has(k)) return portraits.get(k)!
  try { const po = POSE[mood], r = ctx.makeCritter(p.look); r.mood(mood); for (let i = 0; i < 14; i++) r.update(0.05, { speed: 0, grounded: true }); const u = snapshot(r.root, new THREE.Vector3(0, r.height * 0.71, 0), r.height * po[3] * 1.13, 400, po[0], po[1], po[2], name); portraits.set(k, u); return u } catch (e) { console.warn('[portrait]', e); return '' }
}
const HUE = ['fruit', 'gem', 'jewelry', 'flower']
function folk(page: HTMLElement, root: HTMLElement) {
  const list = el('div', 'scroll sheet'), side = el('aside', 'jnote'); page.append(list, side); const met = Object.keys(data.people), all = [...new Set([...people.keys(), ...met])]
  if (!all.includes(pick)) pick = met[met.length - 1] ?? all[0]
  list.append(el('h3', 'h2 sect', `<span>People you could ask for sugar</span><span class="soft num">${met.length} of ${all.length}</span>`)); const g = el('div', 'folk')
  all.forEach((n, i) => { const s = data.people[n], p = people.get(n), src = portrait(n), b = btn(`<span class="face${s ? '' : ' shade'}">${src ? `<img alt="" src="${src}">` : uiIcon('person')}</span><b>${s ? esc(n) : 'Somebody'}</b><small>${s ? esc(p?.role ?? 'Neighbour') : 'Not introduced'}</small>`, () => { ctx.audio.play('ui-click'); pick = n; draw(root); root.querySelector<HTMLElement>('.person.on')?.focus() }, 'person' + (n === pick ? ' on' : '') + (s ? '' : ' un')); b.dataset.cat = HUE[i % 4]; g.append(b) }); list.append(g)
  const s = data.people[pick], p = people.get(pick), src = portrait(pick); if (!s) { side.innerHTML = `<div class="plate un"><span class="face shade">${src ? `<img alt="" src="${src}">` : uiIcon('person')}</span></div><h3 class="h1">Somebody</h3><p class="desc">You have seen the shape of them. An introduction would help.</p>`; return }
  side.innerHTML = `<div class="plate bust" data-cat="${HUE[all.indexOf(pick) % 4]}">${src ? `<img alt="" src="${src}">` : `<span class="gone">${uiIcon('person')}</span>`}</div><h3 class="h1">${esc(pick)}</h3>${p?.role ? `<p class="latin">${esc(p.role)}</p>` : ''}${p?.note ? `<p class="desc">${esc(p.note)}</p>` : ''}<dl><dt>Met</dt><dd>${cap(when(s))}, ${s.at}</dd>${s.x === undefined ? '' : miniMap(s.x, s.z!)}<dt>Conversations</dt><dd>${cap(word(s.n))}</dd></dl>`
  const d = givenDrawings.get(pick); if (d) { const f = el('figure', 'drawn', `<img alt="Your drawing" src="${d.url}" style="display:block;width:100%;rotate:-1deg;box-shadow:0 3px 10px #0004"><figcaption class="desc" style="margin-top:12px">${esc(d.said)}</figcaption>`); f.style.margin = '18px 0 6px'; side.append(f) }
}
/** Every intention gets a picture; your own get whichever print suits their first letter. */
const PIC: Record<string, string> = { fungi: 'mushrooms', walk: 'overlook', posy: 'posy', save: 'petals', folk: 'village', moon: 'moon', sell: 'stall', gems: 'grotto', high: 'arches' }
const WORDS: [RegExp, string][] = [[/lantern|lamp|light|night/i, 'lanterns'], [/petal|save|money|rich/i, 'petals'], [/sell|stall|shop|buy|trade/i, 'stall'], [/flower|garden|grow|plant|pick|vase/i, 'posy'], [/moon|star|stay up/i, 'moon'], [/mushroom|fung/i, 'mushrooms'], [/gem|crystal|ring|jewel/i, 'grotto'], [/house|room|paint|home|sofa|chair/i, 'home'], [/swim|lake|fish|pier/i, 'pier'], [/friend|visit|talk|neighbour|meet/i, 'village'], [/tree|wood|climb/i, 'greattree']]
const picOf = (g: Goal) => PIC[g.k ?? ''] ?? WORDS.find(w => w[0].test(g.t))?.[1] ?? ['falls', 'grove', 'stones', 'blossom', 'springs', 'log', 'greattree'][g.t.length % 7]
const em = (s: string) => esc(s).replace(/\*(.+?)\*/g, '<em>$1</em>')
function goals(page: HTMLElement, root: HTMLElement) {
  const list = el('div', 'scroll sheet'), side = el('aside', 'jnote'); page.append(list, side)
  const mine = el('div', 'goals scroll'), asks = errands.flatMap(f => f()), own = wish()
  for (const l of leads.list().filter(q => q.state === 'open' || q.state === 'new')) { const b = btn(`<div class="gp">${l.who && hasFace(l.who) ? `<img alt="" src="${face(l.who)}">` : uiIcon(l.state === 'new' ? 'letter' : 'lead')}</div><div class="grow"><small><b>${esc(l.title)}</b></small><span>${l.unread ? `There is a letter${l.who ? ` from ${esc(l.who)}` : ''}.` : `${esc(l.step?.text ?? 'Go and see.')}${l.step?.count ? ` <b class="num">${esc(l.step.count)}</b>` : ''}`}</span></div>`, () => { ctx.audio.play('ui-click'); tab = 'letters'; pick = l.id; draw(root) }, 'goal ask lead' + (l === leads.now ? ' on' : '')); mine.append(b) }
  if (own) mine.append(el('p', 'wish' + (own.quiet ? ' quiet' : ''), em(own.text)))
  for (const a of asks) {
    const held = a.ok ? ctx.inventory.all().filter(i => ctx.items.has(i.id) && a.ok!(i.id)) : [], n = held.reduce((t, i) => t + i.n, 0)
    // of the things you have met that would do, the one seen most recently
    const last = (id: string) => { const s = data.seen[id]; return s.last ?? s }, known = a.ok ? Object.keys(data.seen).filter(id => ctx.items.has(id) && a.ok!(id)).sort((x, y) => last(y).d * 24 + last(y).h - last(x).d * 24 - last(x).h)[0] : undefined
    mine.append(el('div', 'goal ask', `<div class="gp">${hasFace(a.who) ? `<img alt="" src="${face(a.who)}">` : labelArt('stall')}</div><div class="grow"><small><b>${esc(a.who)}</b>${a.ok ? ', on the notice board' : ''}</small><span>${em(a.text)}</span>${a.ok ? `<small class="held">${n ? `${n === 1 ? 'One thing' : cap(word(n)) + ' things'} in the bag would do: ${held.slice(0, 2).map(i => esc(ctx.items.get(i.id).name.toLowerCase())).join(', ')}${held.length > 2 ? ' and others' : ''}.` : 'Nothing in the bag would do.'}</small>${known ? `<small class="soft">${esc(ctx.items.get(known).name)}, last found ${esc(when(last(known)))}, ${esc(last(known).at)}.</small>` : ''}` : ''}</div>`))
  }
  if (!data.goals.length && !asks.length && !own && !mine.children.length) mine.append(el('p', 'blank', 'Nothing. A respectable plan. If that changes, borrow an idea or write your own.'))
  data.goals.forEach((g, i) => { const d = IDEAS.find(x => x.k === g.k), now = d ? Math.min(d.of, d.now()) : 0, r = el('div', 'goal' + (g.done ? ' done' : ''))
    const tick = btn(g.done ? uiIcon('check') : '', () => { if (d) return; g.done = g.done ? undefined : ctx.clock.day; ctx.audio.play(g.done ? 'place' : 'ui-click'); draw(root) }, 'tick'); tick.disabled = !!d; tick.setAttribute('aria-label', g.done ? 'Done' : 'Mark as done')
    r.insertAdjacentHTML('beforeend', `<div class="gp">${labelArt(picOf(g))}</div>`); r.append(tick, el('div', 'grow', `<span>${esc(g.t)}</span>${g.done ? `<small class="soft">Done on ${dated(g.done)}</small>` : d && d.of > 1 ? `<small class="soft num">${now} of ${d.of}</small><i class="prog"><i style="width:${now / d.of * 100}%"></i></i>` : ''}`))
    const x = btn(uiIcon('close'), () => { data.goals.splice(i, 1); ctx.audio.play('ui-close'); draw(root) }, 'let'); x.setAttribute('aria-label', 'Let it go'); x.title = 'Let it go'; r.append(x); mine.append(r) })
  const form = el('form', 'row jot'), f = el('input', 'field'); f.placeholder = 'Something of my own'; f.maxLength = 80; f.setAttribute('aria-label', 'Something of my own'); const add = el('button', 'btn main', 'Write it down'); form.append(f, add); form.onsubmit = e => { e.preventDefault(); if (!f.value.trim()) return; data.goals.push({ t: f.value.trim() }); ctx.audio.play('place'); draw(root); root.querySelector<HTMLInputElement>('.jot input')?.focus() }
  list.className = 'wishlist'; list.append(mine, form); side.append(el('h3', 'h2 sect', '<span>Ideas, if wanted</span>'))
  const ideas = IDEAS.filter(i => !data.goals.some(g => g.k === i.k) && i.now() < i.of).slice(0, 4); if (!ideas.length) side.append(el('p', 'soft', 'You have thought of everything.'))
  page.classList.add('wishes'); const deck = el('div', 'deck'); side.append(deck)
  for (const i of ideas) deck.append(btn(`<span class="gp">${labelArt(PIC[i.k])}</span><span class="grow">${esc(i.t)}</span>${uiIcon('plus')}`, () => { data.goals.push({ t: i.t, k: i.k }); ctx.audio.play('place'); draw(root) }, 'idea'))
}
