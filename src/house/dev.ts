/** Developer mode for the house: go anywhere, build anything, furnish a room by chance, and watch the set pieces. Nothing here runs in the real game. */
import type { Ctx } from '../core/types.ts'
import { dev, type DevEntry } from '../core/dev.ts'
import { save } from '../core/save.ts'
import { type Placed, STYLES, furn, home, kids, own, refresh, shell, style, toWorld, type StyleId } from './home.ts'
import { FURN, type Collection, type Furn } from './items/index.ts'
import { HOUSE, ROOMS, SPOTS, inRoom, owned, planChanged, room, type Room, type RoomId } from './plan.ts'
import { evict, rehang, tidy, why } from './place.ts'
import { giftFor, startFor } from './starts.ts'
import { FLOORS, TIMBERS, WALLS } from './surfaces.ts'
import { decor, toggle } from './decorate.ts'
import { endRaise } from './raise.ts'
import { visit } from './rooms.ts'
import { zoneNow } from './light.ts'
import { putOn } from './tea.ts'
import { oven } from './oven.ts'

const FREE: RoomId[] = ['hall', 'living', 'kitchen', 'bedroom'], pick = <T>(a: readonly T[]) => a[Math.random() * a.length | 0], PANELS = ['homes', 'house-plan', 'arrange']
let move: (id: StyleId, fresh: boolean) => void
/** Whatever is going on in the house ends first: builders, decorating, an open choice of house. */
const quiet = (c: Ctx) => { endRaise(); if (decor.on) toggle(false); home.chosen = true; if (PANELS.includes(c.ui.openPanel ?? '')) c.ui.close(c.ui.openPanel!) }
/** Somewhere to stand, as near the middle as the furniture allows. */
function clear(r: Room): [number, number] {
  const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, C = home.ctx.spaces.house.colliders
  for (let i = 0; i < 500; i++) { const a = i * 2.4, d = 0.16 * Math.sqrt(i) * 1.5, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (!inRoom(r, x, z, 0.4)) continue; let hit = false; for (const o of C) { if (o.kind === 'circle') { if (Math.hypot(x - o.x, z - o.z) < o.r + 0.35) hit = true; continue } const q = Math.cos(o.yaw ?? 0), s = Math.sin(o.yaw ?? 0), dx = x - o.x, dz = z - o.z; if (Math.abs(dx * q - dz * s) < o.hx + 0.35 && Math.abs(dx * s + dz * q) < o.hz + 0.35) hit = true } if (!hit) return [x, z] }
  return [cx, cz]
}
const stand = async (c: Ctx, x: number, z: number, yaw: number, zone: Room['zone']) => { if (c.space.id === 'house' && zoneNow() === zone) c.player.teleport(x, z, yaw); else await c.enter('house', x, z, yaw) }
const inside = async (c: Ctx) => { quiet(c); if (c.space.id !== 'house') await c.enter('house', SPOTS.front.x, SPOTS.front.z, SPOTS.front.yaw) }
/** Built and dressed, if it was not there yet. Bramble House has no terrace, so asking for one moves you to the Fernery. */
function have(id: RoomId, full = true) { if (owned.has(id)) return; if (id === 'terrace') { move('fernery', false); if (!home.items.some(p => p.room === id)) furnish(id); return } own(id); giftFor(id, full); home.dirty.add(id); home.relight = true; refresh(true) }
async function goTo(c: Ctx, id: RoomId) { await inside(c); have(id); const r = room(id), [x, z] = clear(r); await stand(c, x, z, r.zone === 'main' ? Math.PI : id === 'attic' ? -Math.PI / 2 : Math.PI / 2, r.zone) }
// ---------------------------------------------------------------- a room by chance
/** Colours that sit well together: covers, trimmings, the wood of the room and a second one. */
const PALETTES: { cloth: string[]; trim: string[]; wood: string[] }[] = [
  { cloth: ['oat', 'moss', 'vine', 'bottle'], trim: ['chalk', 'vine', 'gold'], wood: ['oak', 'walnut'] }, { cloth: ['chalk', 'denim', 'ticking', 'oat'], trim: ['bbloom', 'ticking', 'denim'], wood: ['drift', 'white'] },
  { cloth: ['oat', 'rose', 'bloom', 'rticking'], trim: ['bloom', 'chalk', 'rose'], wood: ['cherry', 'cream'] }, { cloth: ['boucle', 'char', 'tan', 'oat'], trim: ['boucle', 'tan'], wood: ['ash', 'black'] },
  { cloth: ['teal', 'plum', 'gold', 'inkv'], trim: ['dvine', 'gold'], wood: ['walnut', 'black'] }, { cloth: ['rust', 'oat', 'moss', 'tan'], trim: ['ggingham', 'chalk', 'rust'], wood: ['oak', 'olive'] },
]
const COLS: Collection[] = ['Hedgerow', 'Harbour', 'Midnight', 'Orchard', 'Atelier', 'Wildwood', 'Saltings'], span = (a: number, b: number, lo: number, hi: number) => a >= b * lo - 0.02 && a <= b * hi + 0.02
/** Could b do a's job in a's place? */
const like = (a: Furn, b: Furn) => a.id !== b.id && !b.id.startsWith('_') && a.group === b.group && a.kind === b.kind && !a.use && !b.use && !a.hold === !b.hold && !a.bed === !b.bed && !a.lamp === !b.lamp && !a.fire === !b.fire && !a.tall === !b.tall && !a.seats === !b.seats && !a.face === !b.face && /bookcase/.test(a.id) === /bookcase/.test(b.id)
  && span(b.size[0], a.size[0], 0.72, 1.12) && span(b.size[2], a.size[2], 0.72, 1.12) && span(b.size[1], a.size[1], 0.6, 1.35)
/** One of the arrangements the houses come with, with pieces changed for others of their size, in one family of colours. */
function furnish(id: RoomId) {
  const rest = home.items.filter(p => p.room !== id), lay = (sid: string) => { home.items = []; if (GIFTED(id)) { giftFor(id, true); tidy(); rehang() } else { startFor(sid); home.items = home.items.filter(p => p.room === id) } const lost = evict().length; return { items: home.items, lost } }
  const order = STYLES.map(s => s.id).sort(() => Math.random() - 0.5); let best = lay(order[0]); for (const s of order.slice(1)) { if (best.lost < 2 && best.items.length) break; const n = lay(s); if (!best.items.length || n.items.length && n.lost < best.lost) best = n }
  home.items = best.items; const col = pick(COLS), pal = pick(PALETTES), main = pick(pal.wood), cover = new Map<string, string>(), used = new Set(home.items.map(p => p.id))
  for (const p of [...home.items]) {
    const f = furn(p), art = f.group === 'Paintings'; if (!kids(p.u).length && !p.fill?.length && f.kind !== 'window' && Math.random() < 0.75) {
      const l = [...FURN.values()].filter(q => like(f, q) && !(art && used.has(q.id))), own = l.filter(q => q.col === col), to = pick(own.length ? own : l)
      if (to) { const was = { id: p.id, x: p.x, y: p.y, z: p.z }; p.id = to.id; if (f.kind === 'wall') p.y += (f.size[1] - to.size[1]) / 2; else if (f.kind === 'floor') { const d = (to.size[2] - f.size[2]) / 2; p.x += Math.sin(p.r) * d; p.z += Math.cos(p.r) * d } if (why(p)) Object.assign(p, was); else { used.add(to.id); p.cloth = p.cloth2 = p.wood = undefined } }
    }
    // a set stays a set: every chair of one kind wears the same
    const g = furn(p); if (art || g.kind === 'window') continue; if (g.cloth) { if (!cover.has(g.id)) cover.set(g.id, pick(pal.cloth)); p.cloth = cover.get(g.id); if (g.cloth2) { if (!cover.has(g.id + '2')) cover.set(g.id + '2', pick(pal.trim)); p.cloth2 = cover.get(g.id + '2') } } if (g.wood && g.kind === 'floor') { if (!cover.has(g.id + 'w')) cover.set(g.id + 'w', Math.random() < 0.75 ? main : pick(pal.wood)); p.wood = cover.get(g.id + 'w') }
  }
  home.items = rest.concat(home.items); const looks = STYLES.map(s => s.looks[id]).filter(l => l && JSON.stringify(l) !== JSON.stringify(home.looks[id])); if (looks.length) home.looks[id] = { ...pick(looks) }; if (home.ready) shell(id); home.dirty.add(id); home.relight = true; refresh(true)
}
const GIFTED = (id: RoomId) => id !== 'terrace' && !FREE.includes(id)
/** Everything in the room goes to Put away, and what the vases and cabinets held goes back in the bag. */
function empty(c: Ctx, id: RoomId) {
  for (const p of home.items) if (p.room === id) { c.inventory.add(p.id, 1); if (p.cloth || p.cloth2 || p.wood) home.dye[p.id] = { cloth: p.cloth, cloth2: p.cloth2, wood: p.wood }; for (const [f] of p.fill ?? []) if (c.items.has(f)) c.inventory.add(f, 1) }
  home.items = home.items.filter(p => p.room !== id); home.dirty.add(id); home.relight = true; refresh(true)
}
async function reset(c: Ctx) {
  await inside(c); if (zoneNow() !== 'main') await c.enter('house', SPOTS.front.x, SPOTS.front.z, SPOTS.front.yaw)
  for (const i of [...c.inventory.all()]) if (FURN.has(i.id)) c.inventory.remove(i.id, i.n)
  owned.clear(); FREE.forEach(r => owned.add(r)); planChanged(); home.items = []; home.sets = {}; home.setsRev++; home.pics = {}; home.known = []; home.bought = {}; home.unbooked = false; home.dye = {}; home.lifted.clear(); oven.loaf = null; move('bramble', true); c.player.teleport(SPOTS.front.x, SPOTS.front.z, SPOTS.front.yaw)
}
/** The range, or the kitchen as it came if there is none. */
async function atRange(c: Ctx) { await inside(c); const find = () => home.items.find(p => p.id === 'range'); if (!find()) asItCame('kitchen'); const p = find()!, r = room(p.room), [x, z] = toWorld(p, 0.35, furn(p).size[2] / 2 + 0.6), [a, b] = inRoom(r, x, z, 0.3) ? [x, z] : clear(r); await stand(c, a, b, Math.atan2(p.x - a, p.z - b), r.zone) }
function asItCame(id: RoomId) { const rest = home.items.filter(p => p.room !== id); home.items = []; startFor(style.id); home.items = rest.concat(home.items.filter(p => p.room === id)); home.dirty.add(id); home.relight = true; refresh(true) }
/** A kettle, with somewhere hot to stand; if neither is left, the kitchen is furnished as it came. */
async function kettle(c: Ctx) {
  await inside(c); const find = () => home.items.find(p => furn(p).use === 'kettle' && !home.lifted.has(p.u)); let k = find(); if (!k) { asItCame('kitchen'); k = find() } if (!k) throw new Error('There is no kettle in the house.')
  const r = room(k.room), host = home.items.find(q => q.u === k!.p), [x, z] = host ? toWorld(host, 0, furn(host).size[2] / 2 + 0.6) : [k.x, k.z + 0.9], ok = inRoom(r, x, z, 0.3), [a, b] = ok ? [x, z] : clear(r); await stand(c, a, b, Math.atan2(k.x - a, k.z - b), r.zone); putOn(k)
}
const things = (id: RoomId) => home.items.filter((p: Placed) => p.room === id).length
export function houseDev(_c: Ctx, moveTo: typeof move) {
  move = moveTo; const paid = ROOMS.filter(r => r.cost), all = [...WALLS, ...FLOORS, ...TIMBERS], wares = [...FURN.keys()].filter(id => !id.startsWith('_'))
  const rooms: DevEntry[] = HOUSE.map(r => ({ group: 'House', label: r.name, find: `room ${r.id} go visit teleport furnish random decorate empty builders ceremony`, state: () => owned.has(r.id) ? `${things(r.id)} things in it` : r.id === 'terrace' ? 'Not part of Bramble House. Any button here moves you to the Fernery' : 'Not built. Any button here builds it', actions: {
    Go: c => goTo(c, r.id), Furnish: async c => { await inside(c); have(r.id); furnish(r.id); await goTo(c, r.id) }, Empty: async c => { await inside(c); have(r.id); empty(c, r.id); await goTo(c, r.id) },
    'Watch it built': async c => { await inside(c); have(r.id); if (!things(r.id)) furnish(r.id); await visit(c, r.id, home.items.filter(p => p.room === r.id)) } } }))
  dev(
    { group: 'House', label: 'Rooms', find: 'open unlock all build expand', state: () => `${paid.filter(r => owned.has(r.id)).length} of ${paid.length} extra rooms built`, actions: { 'Build all': async c => { await inside(c); for (const r of paid) have(r.id) }, 'Furnish all': async c => { await inside(c); for (const r of ROOMS) if (owned.has(r.id)) furnish(r.id); await goTo(c, 'living') } } },
    { group: 'House', label: 'Which house', find: 'switch change style ' + STYLES.map(s => s.name).join(' '), state: () => style.name, actions: Object.fromEntries(STYLES.map(s => [s.name, async (c: Ctx) => { await inside(c); if (s.id !== style.id) move(s.id, false); await goTo(c, 'living') }])) },
    { group: 'House', label: 'Furniture', find: 'all catalogue storage put away chairs beds paintings', state: () => `${wares.filter(id => home.ctx.inventory.count(id) > 0).length} of ${wares.length} kinds put away`, actions: { 'One of each': c => { const d = save.peek('inventory'), m = new Map<string, number>(d.items); for (const id of wares) if (!m.get(id)) m.set(id, 1); save.put('inventory', { ...d, items: [...m] }) } } },
    { group: 'House', label: 'Wallpaper and floors', find: 'paint walls finishes woodwork', state: () => `${all.filter(f => home.known.includes(f.id)).length} of ${all.length} finishes`, actions: { 'Own them all': () => { home.known = [...new Set([...home.known, ...all.map(f => f.id)])] } } },
    { group: 'House', label: 'Kettle', find: 'tea guest whistle evening scene', state: () => home.items.some(p => furn(p).use === 'kettle') ? 'On the range' : 'No kettle. The button puts the kitchen back', actions: { 'Put it on': kettle } },
    { group: 'House', label: 'Oven', find: 'bake bread loaf flour range kitchen', state: () => oven.loaf ? oven.t > 12 ? 'A loaf is ready' : 'A loaf is in' : `${home.ctx.inventory.count('flour')} flour in the bag`, actions: { 'Flour and range': async c => { if (c.inventory.count('flour') < 2) c.inventory.add('flour', 2); await atRange(c) } } },
    { group: 'House', label: 'Whole house', find: 'reset start over first', state: () => `${home.items.length} things in ${owned.size} rooms`, actions: { Reset: reset, 'Reset and choose': async c => { await reset(c); home.chosen = false; await c.enter('house', SPOTS.front.x, SPOTS.front.z, SPOTS.front.yaw) } } },
    ...rooms,
  )
}
