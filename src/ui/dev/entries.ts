/** What the developer panel can do on its own: places, time, things, and whole situations set up in one tap. Other streams add theirs with `dev()`. */
import type { Ctx, SpaceId } from '../../core/types.ts'
import { devMove, type DevEntry } from '../../core/dev.ts'
import { save } from '../../core/save.ts'
import { settings, setSettings } from '../../core/settings.ts'
import { valley, WORKS, type Work } from '../../core/valley.ts'
import { heightAt, inBounds, POIS, waterAt } from '../../world/layout.ts'
import { SPECIES, speciesDef } from '../../critters/species.ts'
import { WARDROBE } from '../../critters/wear.ts'
import { openMirror } from '../../critters/mirror.ts'
import { places } from '../../explore/kit.ts'
import { DANCE } from '../../explore/places/village.ts'
import { found, state as known } from '../../explore/state.ts'
import { mapLoaded, openMap } from '../../explore/map.ts'
import { gardenPlots } from '../../gather/garden.ts'
import { GROW, growOf } from '../../gather/plants.ts'
import { home, own, STYLES, style, type StyleId } from '../../house/home.ts'
import { moveTo } from '../../house/index.ts'
import { decor, toggle as decorate } from '../../house/decorate.ts'
import { chooseHouse, openPlan } from '../../house/rooms.ts'
import { owned, room, ROOMS, SPOTS, type RoomId } from '../../house/plan.ts'
import { FLOORS, TIMBERS, WALLS } from '../../house/surfaces.ts'
import { shopTest } from '../../shop/index.ts'
import { STEPS, type Step } from '../../shop/ansel.ts'
import { registerMet } from '../../shop/talk.ts'
import { bodies, snap, stopAt, type Body } from '../../shop/folk.ts'
import { DESIGNS } from '../../shop/jewelry/designs.ts'
import { decode, DETAILS, encode, FORM_INFO, FORMS, GEMS, METAL_INFO, METALS, type Piece } from '../../shop/jewelry/spec.ts'
import { fresh, person, S, wear } from '../../shop/state.ts'
import { customers, fairOf, STALL } from '../../shop/trade.ts'
import { BOARD } from '../../shop/wants.ts'
import { openBuyer, openSeller } from '../../shop/sellers.ts'
import { cap } from '../dom.ts'
import { leadEntries } from './leads.ts'
import { homeward, press } from '../homeward.ts'
import { journal } from '../journal.ts'
import { panels } from '../panels.ts'

type Entry = Omit<DevEntry, 'group'> & { group: DevEntry['group'] | 'Try it' }
export type { Entry }
let ctx: Ctx
const num = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`
/** Reload into the same spot, for things that only notice at the start. Tests count these instead of doing them. */
export const again = { reload: () => { if (!ctx.save.write()) throw Error('Could not save. Check browser storage and try again.'); (window as any).__nosave = true; location.reload() } }
/** Whatever is open, closed: a page, the decorating tools, the mouse. */
export function clear() { if (decor.on) decorate(false); for (let i = 0; i < 4 && panels.id; i++) ctx.ui.close(); document.exitPointerLock?.() }
async function put(space: SpaceId, x: number, z: number, yaw = 0) { clear(); if (ctx.space.id !== space) await ctx.enter(space, x, z, yaw); else ctx.player.teleport(x, z, yaw) }
/** A dry, clear spot a few steps from something, facing it. */
export async function beside(x: number, z: number, r = 4, from = 0) {
  let best = [x, z + r], score = -1e9
  for (const k of [1, 1.6, 2.4, 0.6]) for (let i = 0; i < 16; i++) {
    const a = from + i / 16 * 6.283, X = x + Math.sin(a) * r * k, Z = z + Math.cos(a) * r * k; if (!inBounds(X, Z)) continue
    const h = heightAt(X, Z), wet = waterAt(X, Z) - h; let s = -Math.abs(h - heightAt(x, z)) * 0.6 - (wet > 0.3 ? 9 : 0) - Math.abs(k - 1) * 2 - (i > 8 ? 16 - i : i) * 0.05
    for (const c of ctx.spaces.world.colliders) { const d = Math.hypot(c.x - X, c.z - Z) - (c.kind === 'circle' ? c.r : Math.hypot(c.hx, c.hz)); if (d < 0.6) { s -= 8; break } } if (s > score) { score = s; best = [X, Z] }
  }
  await put('world', best[0], best[1], Math.atan2(x - best[0], z - best[1]))
}
export const goTo = (x: number, z: number) => { for (let i = 0; i < 400 && !inBounds(x, z); i++) { x *= 0.98; z *= 0.98 } return put('world', x, z, ctx.player.yaw) }
export const setHour = (h: number) => { ctx.clock.hour = ((h % 24) + 24) % 24; if (h < 24) snap(ctx) }
/** Every day in between really passes, so plants grow and news goes round. */
export function setDay(d: number) { d = Math.max(1, Math.floor(d)); while (ctx.clock.day < d) { ctx.clock.day++; ctx.events.emit('day', { day: ctx.clock.day }) } if (ctx.clock.day !== d) { ctx.clock.day = d; ctx.events.emit('day', { day: d }) } snap(ctx) }
const inside = async (id: RoomId) => { home.chosen = true; if (!owned.has(id)) own(id); const r = room(id), s = id === 'attic' ? SPOTS.atticIn : id === 'cellar' ? SPOTS.cellarIn : { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 + 0.8, yaw: Math.PI }; clear(); await ctx.enter('house', s.x, s.z, s.yaw) }
/** Into the bag in one go: added one by one, four hundred things would each announce themselves. */
export const give = (ids: string[], n: number) => { const d = save.peek('inventory'), m = new Map<string, number>(d.items); for (const i of ids) m.set(i, (m.get(i) ?? 0) + n); d.items = [...m]; save.put('inventory', d) }
export const everything = (n: number) => give(ctx.items.list().filter(d => !d.id.startsWith('jw_')).map(d => d.id), n)
export const rich = (n: number) => { ctx.inventory.petals = Math.max(0, ctx.inventory.petals + n) }

// ---------------------------------------------------------------- the garden, set through what it saves
type Row = [number, string | null, number, number, number, number, string, number]
const beds = () => Object.keys(GROW).filter(i => ctx.items.has(i) && growOf(i)!.form !== 'tree'), fruit = () => Object.keys(GROW).filter(i => ctx.items.has(i) && growOf(i)!.form === 'tree')
function plant(f: (row: Row, i: number, tree: boolean) => Row, all = true) { const d = save.peek('garden'); if (all) d.owned = d.owned.map(() => true); d.t = ctx.clock.day * 24 + ctx.clock.hour; d.plots = d.plots.map((r: Row, i: number) => f(r, i, i >= 48)); save.put('garden', d) }
const crop = (i: number, tree: boolean) => { const l = tree ? fruit() : beds(); return l[i % l.length] }
const ripe = (i: number, tree: boolean, stage = 4, wet = 11): Row => { const id = crop(i, tree); return [1, id, stage, 0, wet, 0, id, i % 3] }
const seeds = (n = 20) => give(ctx.items.list().filter(d => d.growsInto && !d.id.startsWith('perfect-')).map(d => d.id), n)
const toGarden = () => { const p = gardenPlots[12] ?? gardenPlots[0]; return put('world', p.x + 1.5, p.z, -Math.PI / 2) }
const growing = () => { const l = gardenPlots.filter(p => p.id); return `${num(l.length, 'plant')}, ${l.filter(p => p.stage === 4).length} ripe, ${l.filter(p => p.stage < 4 && p.wet <= 0.2).length} thirsty` }

// ---------------------------------------------------------------- jewelry and the stall
const learn = () => { S.forms = [...FORMS]; S.details = [...DETAILS]; S.designs = Object.entries(DESIGNS).flatMap(([f, l]) => l.map(d => `${f}.${d.id}`)) }
const stones = (n = 12) => give([...new Set([...GEMS, ...METALS.map(m => METAL_INFO[m].item), 'feather', 'driftwood', 'riverstone'])].filter(i => ctx.items.has(i)), n)
const piece = (i: number, o: Partial<Piece> = {}): string => encode({ form: FORMS[i % FORMS.length], metal: METALS[1 + i % 2], stones: [GEMS[(i * 3) % GEMS.length]], detail: DETAILS[(i * 7) % DETAILS.length], quality: (i % 3) as 0 | 1 | 2, ...o })
const stall = () => { S.opening = Math.max(3, S.opening); shopTest.raise(ctx); shopTest.dress(ctx) }
const stock = () => { const things = ['apple', 'lavender', 'amethyst', 'carrot', 'moonstone']; for (let i = 0; i < 14; i++) { const id = i % 3 === 2 ? things[(i / 3 | 0) % things.length] : piece(i); S.stock[i] = { id, price: fairOf(ctx, id) } } stall() }
const callers = async (n: number) => { let k = 0; for (let i = 0; i < n * 4 && k < n; i++) { const b = bodies[(i * 5 + 2) % bodies.length]; if (shopTest.invite(ctx, b.v.id, true)) k++ } if (!k) throw Error('Nobody was free to come. Is anything on the stall?') }
/** The edge of the dancing green, looking across it at the clock and the inn. */
const green = () => put('world', DANCE.x - 1.5, DANCE.z + 1.5, 2.36)
const atStall = () => put('world', STALL.x - 5.5, STALL.z + 5.5, Math.atan2(5.5, -5.5))

// ---------------------------------------------------------------- the villagers
const fetchBody = (b: Body, n = 0) => { const p = ctx.player.position, a = ctx.player.yaw + n; const x = p.x + Math.sin(a) * 2, z = p.z + Math.cos(a) * 2; b.busy = null; b.stop = stopAt(b.v, ctx.clock.hour); b.inside = false; b.path = []; b.dest = { x, z, yaw: a + Math.PI }; b.pos.set(x, ctx.spaces.world.groundAt(x, z), z); b.yaw = a + Math.PI; b.there = true; b.look = null }
const visit = async (b: Body) => { if (b.inside) { await beside(b.pos.x, b.pos.z, 3); fetchBody(b) } else await beside(b.pos.x, b.pos.z, 2.2, b.yaw) }
const befriend = (id: string, f: number) => { if (!f) delete S.people[id]; else { const p = person(id); p.f = f; if (!p.met) { p.met = true; p.metDay = ctx.clock.day } registerMet() } }

// ---------------------------------------------------------------- Ansel's order book
const STORY: Record<Step, [string, () => void | Promise<void>]> = {
  paper: ['the slip under the notices', () => put('world', BOARD.x - 1.6, BOARD.z - 1.8, Math.atan2(1.6, 1.8))],
  key: ['the jackdaw and the key', () => { found.delete('nest'); while (ctx.inventory.count('ks-key')) ctx.inventory.remove('ks-key'); return beside(32.5, 88.6, 4) }],
  tin: ['the tin behind the plaster', () => { ctx.inventory.add('ks-key', ctx.inventory.count('ks-key') ? 0 : 1); return inside('library') }],
  osric: ['moonstone for the pier', () => { ctx.inventory.add(piece(0, { form: 'pendant', metal: 'silver', stones: ['moonstone'], detail: 'plain' })); const b = bodies.find(q => q.v.id === 'osric')!; return visit(b) }],
  jade: ['the green stone in the hill', () => { while (ctx.inventory.count('jade')) ctx.inventory.remove('jade'); return beside(-150, -146, 14) }],
  ring: ['a jade ring for nobody', () => { for (const k of ['nettle', 'fennimore']) if (S.people[k]) S.people[k].gifts = S.people[k].gifts.filter(g => decode(g)?.form !== 'ring'); ctx.inventory.add(piece(0, { form: 'ring', metal: 'gold', stones: ['jade'], detail: 'plain' })); return visit(bodies.find(q => q.v.id === 'nettle')!) }],
  white: ['white lavender', () => { while (ctx.inventory.count('lavender-white')) ctx.inventory.remove('lavender-white'); ctx.inventory.add('lavender', 20); return toGarden() }],
  circlet: ['the circlet for Isolde', () => { if (S.people.isolde) S.people.isolde.gifts = S.people.isolde.gifts.filter(g => decode(g)?.form !== 'circlet'); ctx.inventory.add('lavender-white', 1); ctx.inventory.add(piece(0, { form: 'circlet', metal: 'silver', stones: ['moonstone'], detail: 'plain' })); return visit(bodies.find(q => q.v.id === 'isolde')!) }],
  evening: ['the Long Evening', () => { setHour(18.6); return green() }],
  kettle: ['the kettle', () => { ctx.clock.hour = 9; return inside('kitchen') }],
}
/** Everything before a step counts as done two days ago, so the step itself is open now. */
async function jump(s: Step) { const i = STEPS.indexOf(s), d = ctx.clock.day; if (d < 6) setDay(6); const t = ctx.clock.day; learn(); stall(); S.tale = { ...fresh().tale, done: STEPS.slice(0, i), told: i ? ['paper', 'bettony'] : [], day: t - 2, since: t - 5, lamp: t - 3 }; if (ctx.clock.hour < 8 || ctx.clock.hour > 19) ctx.clock.hour = 10; await STORY[s][1](); snap(ctx) }

// ---------------------------------------------------------------- puzzles
const PUZZLES: [string, string, string, number, number, number?][] = [ // key, name, words to find it by, where
  ['stones', 'The Listening Stones', 'moonstone notes tune', -36, -182, 12], ['grotto', 'Glimmer Grotto', 'jade phrase crystals sing', -150, -146, 14], ['fountain', 'The aqueduct\'s sluices', 'water gates village fountain', 26, -128, 10], ['sundial', 'The sundial', 'ninth stone clock noon', 0, 0], ['chess', 'Chess with Sable', 'moves mate board', 65, 98.6], ['frogs', 'The frogs', 'choir order', -96, 118], ['fox', 'The fox', 'statue mossy', 0, 0], ['trail', 'The night trail', 'lights follow glow', -66, 44], ['ring', 'The mushroom ring', 'fairy toadstools', -196, 30], ['spring', 'The spring', 'water', -64, -98], ['door', 'The small door', 'knock tree', -34, 44], ['races', 'The duck races', 'ducks boats', 128, 142], ['piano', 'The piano in the wood', 'music keys', -58, -124], ['bell', 'The bell in the wood', 'ring', -176, -96], ['well', 'The well', 'petal wish', 66, 146], ['nest', 'The jackdaw\'s nest', 'key', 32.5, 88.6], ['kite', 'The lost kite', 'overlook', 116, -170, 8], ['picnic', 'The picnic', 'blanket', 12, 34], ['nook', 'The reading nook', 'book', -92, 34], ['easel', 'The easel', 'painting', 22, -48], ['threshold', 'The door with no house', 'threshold', -44, -62], ['bottle', 'The bottle', 'letter shore', 0, 0], ['rod', 'The fishing rod', 'pier', 44, -22, 6],
]
const spotOf = (k: string, x: number, z: number): [number, number] | null => { const p = places.find(q => q.id === k); return p && (p.ox || p.oz) ? [p.ox, p.oz] : x || z ? [x, z] : null }
const forget = (k: string) => { found.delete(k); for (const t in known.tally) if (t === k || t.startsWith(k)) delete known.tally[t]; if (k === 'grotto') delete known.tally.geode; if (k === 'stones') delete known.tally.lily }

/** Every entry this file brings. Built once the game is up; the lists inside follow whatever the other streams have by then. */
/** Leads other streams register after us get their buttons too. */
export let moreLeads = () => {}
export function build(c: Ctx): Entry[] {
  ctx = c; const all: Entry[] = [], add = (...e: Entry[]) => { all.push(...e) }
  add(
    { group: 'Try it', label: 'Farm: ripe, thirsty and empty beds', find: 'garden plants harvest water seeds', state: growing, actions: { Try: async () => { plant((_r, i, tree) => tree ? ripe(i, true) : i < 24 ? ripe(i, false) : i < 32 ? ripe(i, false, 2, 0) : i < 40 ? [1, null, 0, 0, 0, 0, '', 0] : [0, null, 0, 0, 0, 0, '', 0]); seeds(); setHour(10); await toGarden() } } },
    { group: 'Try it', label: 'Jewelry: the bench, every stone and metal', find: 'gem ring workbench craft', state: () => `${S.forms.length} forms, ${S.details.length} patterns`, actions: { Try: async () => { stones(); learn(); S.opening = Math.max(3, S.opening); if (ctx.items.has('lavender-white')) ctx.inventory.add('lavender-white', 1); await put('world', 86.3, 100.2, Math.PI); shopTest.bench(ctx) } } },
    { group: 'Try it', label: 'House: every room, furniture and paint', find: 'decorate rooms interior', state: () => `${style.name}, ${num([...owned].length, 'room')}`, actions: { Try: async () => { furnish(); await inside('living'); if (!decor.on) decorate(true) }, 'Just look': async () => { furnish(); await inside('living') } } },
    { group: 'Try it', label: 'Shop: a full stall at noon, with customers', find: 'stall sell trade customers', state: () => num(customers(), 'customer'), actions: { Try: async () => { S.tier = 2; stock(); setHour(12); await atStall(); await callers(3) } } },
    { group: 'Try it', label: 'Night in the village', find: 'lamps lanterns dark', actions: { Try: async () => { setHour(21.4); await green() }, 'At dusk': async () => { setHour(19.4); await green() } } },
    { group: 'Try it', label: 'Night by the lake', find: 'pier lanterns stars', actions: { Try: async () => { setHour(22); await beside(44, -22, 14) } } },
    { group: 'Try it', label: 'The Long Evening', find: 'party dance lanterns ending', actions: { Try: () => jump('evening') } },
    { group: 'Try it', label: 'Everybody at once, all friends', find: 'villagers faces animals', actions: { Try: async () => { setHour(11); await green(); bodies.forEach((b, i) => { befriend(b.v.id, 60); fetchBody(b); const a = (i / (bodies.length - 1) - 0.5) * 1.7 + ctx.player.yaw, p = ctx.player.position; b.pos.set(p.x + Math.sin(a) * 5.4, 0, p.z + Math.cos(a) * 5.4); b.pos.y = ctx.spaces.world.groundAt(b.pos.x, b.pos.z); b.yaw = a + Math.PI; b.dest = { x: b.pos.x, z: b.pos.z, yaw: b.yaw } }) } } },
    { group: 'Try it', label: 'The first morning, from the letter', find: 'beginning opening start', state: () => S.opening ? 'opened' : 'not opened', actions: { Try: async () => { S.opening = 0; setHour(9.5); await put('world', -3.6, 74.4, Math.PI * 1.15) } } },
    { group: 'Try it', label: 'Everything in the bag, and money', find: 'items rich inventory', state: () => `${num(ctx.inventory.all().length, 'kind')}, ${ctx.inventory.petals} petals`, actions: { Try: () => { everything(5); rich(9999) } } },
  )
  // Go
  add({ group: 'Go', label: 'Fly, through anything', find: 'noclip ghost float', state: () => devMove.fly ? 'On. Space up, F down, Shift faster' : 'Off', actions: { 'On or off': () => { devMove.fly = !devMove.fly; if (!devMove.fly && ctx.space.id === 'world') ctx.player.teleport(ctx.player.position.x, ctx.player.position.z, ctx.player.yaw) }, 'Up 20 m': () => { devMove.fly = true; ctx.player.position.y += 20 } } },
    { group: 'Go', label: 'Pace', find: 'speed fast run', state: () => `${devMove.speed} times`, actions: { Usual: () => { devMove.speed = 1 }, 'Twice': () => { devMove.speed = 2 }, 'Four times': () => { devMove.speed = 4 } } },
    { group: 'Go', label: 'The map', find: 'teleport click anywhere', state: () => `A click on it ${devMove.map ? 'takes you there' : 'flies a kite'}. ${known.places.size} of ${POIS.length} places known`, actions: { Open: () => { clear(); openMap() }, 'Show it all': () => { for (const p of POIS) known.places.add(p.id); known.fog.fill(1); known.rev++; mapLoaded() }, 'Forget it all': () => { known.places.clear(); known.fog.fill(0); known.rev++; mapLoaded() }, 'Click: go or kite': () => { devMove.map = devMove.map ? null : mapGo } } },
    { group: 'Go', label: 'Home, at the door', find: 'house outside', actions: { Go: () => put('world', -8, 76, Math.PI) } }, { group: 'Go', label: 'The garden', find: 'farm beds', actions: { Go: toGarden } }, { group: 'Go', label: 'The stall', find: 'shop green', actions: { Go: atStall } }, { group: 'Go', label: 'The notice board', find: 'wants', actions: { Go: STORY.paper[1] } })
  for (const p of POIS) if (p.id !== 'home') add({ group: 'Go', label: p.name, find: `${p.id} ${p.blurb}`, actions: { Go: () => beside(p.x, p.z, Math.min(12, p.r * 0.45)) } })
  for (const r of ROOMS) add({ group: 'House', label: r.name, find: `room ${r.id} go`, state: () => owned.has(r.id) ? 'Built' : r.id === 'terrace' ? 'Not in Bramble House; going there moves you to the next one' : 'Not built', actions: { Go: () => { if (r.id === 'terrace' && style.id === 'bramble') moveTo(STYLES[1].id as StyleId, true); return inside(r.id) } } })
  // Time
  for (const [t, h, f] of [['First light', 5.4, 'dawn sunrise'], ['Morning', 9.5, ''], ['Noon', 12.5, 'midday'], ['Golden hour', 17.8, 'evening sunset'], ['Dusk', 19.4, 'blue hour'], ['Night', 22, 'dark'], ['The small hours', 2.5, 'midnight']] as const) add({ group: 'Time', label: t, find: f + ' hour clock', state: () => clockText(h), actions: { Set: () => setHour(h) } })
  // Farm: the garden itself is gather's (src/gather/dev.ts); here only one row of each crop, so that a crop can be found by name
  for (const id of [...beds(), ...fruit()]) add({ group: 'Farm', label: ctx.items.get(id).name, find: `grow ${id} ${growOf(id)!.form}`, actions: { 'A row, growing': () => { const tree = growOf(id)!.form === 'tree'; plant((r, i, t) => t !== tree ? r : tree || i % 8 < 5 ? [1, id, tree ? i % 5 : i % 8, 0, 11, 0, id, i % 3] : r); return toGarden() } } })
  // Jewelry
  add({ group: 'Jewelry', label: 'The bench', find: 'workbench craft', actions: { Open: async () => { await put('world', 86.3, 100.2, Math.PI); shopTest.bench(ctx) } } }, { group: 'Jewelry', label: 'Stones and metals, a dozen each', find: 'gems silver gold', actions: { Have: () => stones() } },
    { group: 'Jewelry', label: 'What you know', find: 'forms patterns learn', state: () => `${S.forms.length} of ${FORMS.length} forms, ${S.details.length} of ${DETAILS.length} patterns`, actions: { 'Learn all': learn, 'Forget all': () => { const f = fresh(); S.forms = f.forms; S.details = f.details; S.designs = []; S.untried = [] } } },
    { group: 'Jewelry', label: 'Finished pieces', find: 'ring pendant ready made', actions: { 'A dozen different': () => { for (let i = 0; i < 12; i++) ctx.inventory.add(piece(i)) } } })
  for (const f of FORMS) add({ group: 'Jewelry', label: `${FORM_INFO[f].label}: try it on`, find: f + ' wear', actions: { Wear: () => { const id = piece(FORMS.indexOf(f), { form: f, quality: 2 }); ctx.inventory.add(id); wear(ctx, id) } } })
  // House
  add({ group: 'House', label: 'Decorate', find: 'furniture catalogue', actions: { 'Go and start': async () => { if (ctx.space.id !== 'house') await inside('living'); clear(); decorate(true) } } }, { group: 'House', label: 'All rooms, furniture and paint', state: () => `${owned.size} rooms, ${home.known.length} finishes paid for`, actions: { Have: furnish, 'Back to day one': async () => { const d = save.peek('house'); d.owned = []; d.known = []; save.put('house', d); moveTo('bramble', true); await inside('hall') } } }, { group: 'House', label: 'The plan of the rooms', find: 'builders', actions: { Open: () => { clear(); openPlan(ctx) } } }, { group: 'House', label: 'Choosing a house', actions: { Open: () => { clear(); chooseHouse(ctx, false) } } })
  for (const s of STYLES) add({ group: 'House', label: s.name, find: 'style house ' + s.id, state: () => style.id === s.id ? 'You live here' : '', actions: { 'Move in': async () => { clear(); moveTo(s.id, true); await inside('living') } } })
  // Shop
  add({ group: 'Shop', label: 'The stall', find: 'tier shelf upgrade', state: () => `Size ${S.tier + 1}, ${S.stock.filter(Boolean).length} things out`, actions: { 'Size 1': () => { S.tier = 0; stall() }, 'Size 2': () => { S.tier = 1; stall() }, 'Size 3': () => { S.tier = 2; stall() }, Fill: stock, Empty: () => { S.stock = S.stock.map(() => null); stall() } } },
    { group: 'Shop', label: 'Customers', state: () => `${num(customers(), 'customer')} now, ${S.sold} sold so far`, actions: { 'Call one': async () => { if (!S.stock.some(Boolean)) stock(); await atStall(); await callers(1) }, 'Call three': async () => { if (!S.stock.some(Boolean)) stock(); await atStall(); await callers(3) } } },
    { group: 'Shop', label: 'Nettle\'s cart', find: 'buy seller', actions: { Open: () => { clear(); openSeller(ctx) } } }, { group: 'Shop', label: 'Fennimore buys', find: 'sell', actions: { Open: () => { clear(); if (!ctx.inventory.all().length) everything(2); openBuyer(ctx) } } }, { group: 'Shop', label: 'The notice board', find: 'wants orders', actions: { Open: () => { clear(); shopTest.openBoard(ctx) } } },
    { group: 'Shop', label: 'The shop, from the start', state: () => `Opening ${S.opening} of 3`, actions: { Reset: () => { save.put('shop', fresh()); stall(); S.opening = 0 } } })
  // Puzzles
  for (const [k, name, find, x, z, r] of PUZZLES) { const at = spotOf(k, x, z); add({ group: 'Puzzles', label: name, find: `${k} ${find}`, state: () => found.has(k) ? 'Solved' : 'Not solved', actions: { ...(at ? { Go: () => beside(at[0], at[1], r ?? 4) } : {}), 'Reset and reload': () => { forget(k); again.reload() } } }) }
  add({ group: 'Puzzles', label: 'All puzzles', state: () => `${found.size} solved`, actions: { 'Reset and reload': () => { for (const k of [...found]) forget(k); again.reload() } } })
  // Valley
  add({ group: 'Valley', label: 'Everything that can be mended', find: 'works all', state: () => `${valley.count} of ${Object.keys(WORKS).length} mended`, actions: { 'Mend all': () => { for (const w in WORKS) valley.mend(w as Work) }, 'Break all': () => { for (const w in WORKS) valley.undo(w as Work) } } }, { group: 'Valley', label: 'The page in the field notes', find: 'journal mended what works again', state: () => valley.count ? '' : 'Comes with the first thing mended', actions: { Open: () => { clear(); if (!valley.count) valley.mend('footbridge'); journal.open('mended') } } },
    { group: 'Valley', label: 'The bell', find: 'sound hours ring', actions: { 'Ring it': () => ctx.audio.play('bell') } })
  for (const w of Object.keys(WORKS) as Work[]) add({ group: 'Valley', label: WORKS[w], find: 'mend works ' + w, state: () => valley.has(w) ? `Mended on day ${valley.since(w)}` : 'Broken', actions: { Mend: () => { valley.mend(w) }, Break: () => { valley.undo(w) } } })
  // Story
  STEPS.forEach((s, i) => add({ group: 'Story', label: `${i + 1}. ${cap(STORY[s][0])}`, find: `ansel order book step ${s}`, state: () => S.tale.done.includes(s) ? 'Done' : shopTest.ansel.step() === s ? 'You are here' : '', actions: { 'Jump here': () => jump(s) } }))
  // People
  add({ group: 'People', label: 'Everybody', find: 'friends', state: () => `${Object.values(S.people).filter(p => p.met).length} met`, actions: { 'All friends': () => { for (const b of bodies) befriend(b.v.id, 100) }, 'All strangers': () => { for (const b of bodies) befriend(b.v.id, 0) }, 'Back to their day': () => { for (const b of bodies) b.busy = null; snap(ctx) } } })
  for (const b of bodies) add({ group: 'People', label: b.v.name, find: `${b.v.role} ${b.v.look.species} villager`, state: () => { const p = S.people[b.v.id]; return `${b.inside ? 'At home' : 'Out'}, ${p?.met ? `friendship ${Math.round(p.f)}` : 'not met'}` }, actions: { Go: () => visit(b), 'Bring here': async () => { if (ctx.space.id !== 'world') await put('world', -8, 76, 0); fetchBody(b) }, Talk: async () => { clear(); if (ctx.space.id !== 'world') await put('world', 92, 108, 0); fetchBody(b); void shopTest.converse(ctx, b) }, 'Best friend': () => befriend(b.v.id, 100), Stranger: () => befriend(b.v.id, 0) } })
  // Looks
  add({ group: 'Looks', label: 'The mirror', find: 'clothes wardrobe', actions: { Open: () => { clear(); openMirror(ctx) } } }, { group: 'Looks', label: 'Dressed up, at random', actions: { Again: () => { const a = <T,>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)], sp = a(SPECIES), { name: _n, ...co } = a(speciesDef(sp).coats); ctx.player.setLook({ ...ctx.player.look, ...co, species: sp, hat: a(Object.keys(WARDROBE.hat)), scarf: a(Object.keys(WARDROBE.scarf)), glasses: a([undefined, ...Object.keys(WARDROBE.glasses)]), bag: a([undefined, ...Object.keys(WARDROBE.bag)]) }) }, Nothing: () => ctx.player.setLook({ ...ctx.player.look, hat: undefined, scarf: undefined, glasses: undefined, bag: undefined, necklace: undefined }) } })
  for (const s of SPECIES) add({ group: 'Looks', label: speciesDef(s).name, find: 'animal species ' + s, state: () => ctx.player.look.species === s ? 'You' : '', actions: Object.fromEntries(speciesDef(s).coats.map(({ name, ...co }) => [name, () => ctx.player.setLook({ ...ctx.player.look, ...co, species: s })])) })
  // Checks
  add({ group: 'Checks', label: 'Picture quality', find: 'graphics low medium high', state: () => `Now ${ctx.quality}. Changing it reloads`, actions: Object.fromEntries((['low', 'medium', 'high'] as const).map(q => [cap(q), () => { setSettings({ quality: q }); again.reload() }])) },
    { group: 'Checks', label: 'Hide the interface', find: 'clean screenshot ui', state: () => document.documentElement.classList.contains('dev-bare') ? 'Hidden, all but this' : 'Shown', actions: { 'On or off': () => { document.documentElement.classList.toggle('dev-bare') } } },
    { group: 'Checks', label: 'Save now', state: () => 'Every half minute it saves by itself', actions: { Save: () => { if (!ctx.save.write()) throw Error('Could not save. Check browser storage and try again.') }, 'Reload from it': () => again.reload() } }, { group: 'Checks', label: 'This test save, from nothing', find: 'reset fresh new', actions: { 'Clear and reload': () => { ctx.save.clear(); (window as any).__nosave = true; try { sessionStorage.setItem('mosswick-begin', '1') } catch { /* fine */ } wipe.reload() } } },
    { group: 'Checks', label: 'Reduced motion', state: () => settings.reducedMotion ? 'On' : 'Off', actions: { 'On or off': () => setSettings({ reducedMotion: !settings.reducedMotion }) } },
    { group: 'Checks', label: 'Sounds', find: 'audio hear', actions: Object.fromEntries((['step-grass', 'step-stone', 'step-wood', 'splash', 'pluck', 'dig', 'water', 'plant', 'grow', 'mine', 'gem', 'coin', 'craft', 'sell', 'discover', 'solved', 'rustle', 'set', 'nearer', 'amiss', 'kettle', 'bell', 'cup', 'tamp', 'ting', 'gust', 'scramble', 'letter', 'done', 'pin', 'lamp', 'cast', 'plop', 'nibble', 'bite', 'fish-out', 'fish-in', 'star', 'wagon-bell', 'harness', 'ice-drop', 'ice-crack', 'glass-set', 'glass-slide', 'sip', 'beans', 'rope', 'ask', 'answer', 'mirror-wake', 'sea-in', 'crab', 'crab-take', 'crab-row', 'dough', 'dent', 'oil', 'crust', 'step-sand', 'step-snow', 'handbell', 'bleat', 'turf', 'turf-land', 'lark', 'snow-spray', 'snow-land', 'skate-push', 'chair-bar', 'ice-sing', 'sand-scoop', 'sand-pat', 'sand-turn', 'sand-lift', 'sand-carve'] as const).map(s => [cap(s.replace('-', ', ')), () => ctx.audio.play(s)])) },
    { group: 'Checks', label: 'The waltz', find: 'music evening', state: () => '', actions: { Play: () => ctx.audio.evening(true), Stop: () => ctx.audio.evening(false) } })
  add({ group: 'Go', label: 'Hold B to go home', find: 'fast travel teleport back trip', state: () => homeward.back ? 'a way back is waiting' : `${Math.round(homeward.far)} m from the door`, actions: { 'Far away, hold it now': async () => { await put('world', 96, 104); press('dev') }, 'Hold it here': () => { clear(); press('dev') } } })
  moreLeads = leadEntries(add, clear); moreLeads()
  return all
}
export const wipe = { reload: () => location.reload() }
export const mapGo = (x: number, z: number) => { void goTo(x, z) }
export const clockText = (h: number) => { const m = Math.floor(h * 60 + 0.001); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }
/** Everything a house can have: rooms with their furniture, one or two of each piece to place, every finish paid for. */
function furnish() {
  (globalThis as any).__house.showcase(); home.chosen = true; home.known = [...WALLS, ...FLOORS, ...TIMBERS].map(f => f.id); give(ctx.items.list().filter(d => (d.category === 'furniture' || d.category === 'decor') && !ctx.inventory.count(d.id)).map(d => d.id), 2); rich(9999)
}
