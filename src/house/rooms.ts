/** The plan of the house: rooms to add, and the choice of house itself. */
import type { Ctx } from '../core/types.ts'
import { uiIcon } from '../ui/icons.ts'
import { type Placed, home, own, refresh, style } from './home.ts'
import { clearWay, openHomes } from './homes.ts'
import { ROOMS, SIDES, SPOTS, away, openingsOn, owned, room, sideOrigin, type Room, type RoomId, type Side } from './plan.ts'
import { toWorld } from './home.ts'
import { decor, lookAt } from './decorate.ts'
import { giftFor } from './starts.ts'
import { raise } from './raise.ts'
import { zoneNow } from './light.ts'
import { STYLES } from './styles.ts'
import { WAYS, green, shutCard } from './shut.ts'
const E = (t: string, c = '', h = '') => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; return e }
/** What a room costs today. The first one anybody adds, whichever it is, costs what an evening's selling brings in and no materials: after that they know what they are saving for. */
export const FIRST = 120
export const firstRoom = () => !ROOMS.some(r => r.cost && !away(r.id) && owned.has(r.id))
export const bill = (id: RoomId): { cost: number; mats: [string, number][] } => { const r = room(id); return r.cost && firstRoom() ? { cost: FIRST, mats: [] } : r }
export const missing = (ctx: Ctx, id: RoomId) => { const r = bill(id), out: string[] = []; if (ctx.inventory.petals < r.cost) out.push('petals'); for (const [m, n] of r.mats) if (ctx.inventory.count(m) < n) out.push(m); return out.map(m => WAYS[m] ?? '').filter(Boolean) }
const lack = (ctx: Ctx, id: RoomId) => { const r = bill(id), out: string[] = []; if (ctx.inventory.petals < r.cost) out.push(`${r.cost - ctx.inventory.petals} more petals`); for (const [m, n] of r.mats) { const d = n - ctx.inventory.count(m); if (d > 0) out.push(`${d} more ${ctx.items.get(m).name.toLowerCase()}`) } return out }
/** Pay for a room and have it. With `watch`, it is built in front of you. */
export function expand(ctx: Ctx, id: RoomId, watch = false) { const r = room(id), due = bill(id), miss = lack(ctx, id); if (owned.has(id)) return false; if (miss.length) { ctx.ui.toast(`The builders would like ${miss.join(' and ')}.`, { icon: 'home' }); return false } ctx.inventory.petals -= due.cost; for (const [m, n] of due.mats) ctx.inventory.remove(m, n); const from = home.next; own(id); clearWay(); giftFor(id); ctx.audio.play('coin'); if (watch) void visit(ctx, id, home.items.filter(p => p.u >= from)); else { home.dirty.add(id); home.relight = true; refresh(true); ctx.audio.play('craft'); ctx.ui.banner(r.name, r.blurb) } ctx.events.emit('house:expand', { room: id }); ctx.save.write(); return true }
/** A room is looked at from its own floor, so go there first. */
export async function visit(ctx: Ctx, id: RoomId, gifts: Placed[]) { if (room(id).zone !== zoneNow()) { const s = id === 'attic' ? SPOTS.atticIn : id === 'cellar' ? SPOTS.cellarIn : { x: 0, z: 3, yaw: 0 }; home.dirty.add(id); await ctx.enter('house', s.x, s.z, s.yaw) } raise(ctx, id, gifts) }
/** Just inside a door of the room, looking in. */
function inside(r: Room) {
  if (r.id === 'attic') return SPOTS.atticIn; if (r.id === 'cellar') return SPOTS.cellarIn; const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2
  for (const s of Object.keys(SIDES) as Side[]) for (const o of openingsOn(r, s)) if (/door|arch|french|open/.test(o.mode)) { const [ox, oz] = sideOrigin(r, s), [x, z] = toWorld({ x: ox, z: oz, r: SIDES[s].yaw }, o.u, 1); return { x, z, yaw: Math.atan2(cx - x, cz - z) } }
  return { x: cx, z: cz, yaw: 0 }
}
export function openPlan(ctx: Ctx, first: RoomId | null = null, leave = () => {}) {
  const el = E('div', 'house-plan'), left = E('div'), side = E('div', 'col'); el.append(left, side); let on: RoomId = first ?? ROOMS.find(r => r.cost && !owned.has(r.id))?.id ?? 'living'
  const where = (id: RoomId): [number, number, number, number] => { const r = room(id); return id === 'attic' ? [-9.9, -16.6, 7.6, 4.1] : id === 'cellar' ? [-9.9, 12.4, 7.6, 4.1] : [r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0] }
  const draw = () => {
    const list = ROOMS.filter(r => !away(r.id) && (r.id !== 'terrace' || style.id !== 'bramble')); left.innerHTML = `<svg viewBox="-17 -17.6 34.4 34.9" role="img" aria-label="Plan of the house">${list.map(r => { const [x, y, w, h] = where(r.id), o = owned.has(r.id); return `<rect data-id="${r.id}" x="${x}" y="${y}" width="${w}" height="${h}" rx=".12" fill="${r.id === on ? 'var(--marigold)' : o ? 'var(--paper)' : 'transparent'}" stroke="var(--ink)" stroke-width="${o ? 0.22 : 0.1}" ${o ? '' : 'stroke-dasharray=".4 .3"'}/>` + r.name.replace(' and jam', '').split(' ').map((t, i, a) => `<text x="${x + w / 2}" y="${y + h / 2 + (i - (a.length - 1) / 2) * 0.78 + 0.2}">${t}</text>`).join('') }).join('')}</svg>`
    left.querySelectorAll('rect').forEach(q => { q.onclick = () => { on = q.dataset.id as RoomId; ctx.audio.play('ui-click'); draw() } }); const r = room(on), o = owned.has(on); side.replaceChildren(E('div', 'h1', r.name), E('p', 'soft', r.blurb))
    if (!o) { const due = bill(on), short = lack(ctx, on), c = E('div', 'row'); c.style.flexWrap = 'wrap'; c.innerHTML = `<span class="chip price">${uiIcon('petal')}${due.cost}</span>` + due.mats.map(([m, n]) => `<span class="chip">${Math.min(n, ctx.inventory.count(m))} of ${n} ${ctx.items.get(m).name}</span>`).join(''); const b = E('button', 'btn main', 'Send for the builders') as HTMLButtonElement; b.setAttribute('aria-disabled', String(short.length > 0)); const need = `Still needed: ${short.join(', ')}.`; b.onclick = () => { if (lack(ctx, on).length) { ctx.audio.play('ui-click'); ctx.ui.toast(need, { icon: 'home' }); return } ctx.ui.close('house-plan'); expand(ctx, on, true) }; side.append(c, b); if (firstRoom()) side.append(E('p', 'soft', `Your first room is ${FIRST} petals, whichever you choose. The builders would like to be asked again.`)); if (short.length) side.append(shutCard(ctx, { name: 'Still needed', note: `${short.join(', ')}.`, how: missing(ctx, on).join(' '), spot: ctx.inventory.petals < due.cost ? green() : null }, '', () => { ctx.ui.close('house-plan'); leave() })) } else { const go = E('button', 'btn main', decor.on && r.zone === zoneNow() ? 'Look at it' : 'Go there') as HTMLButtonElement; go.onclick = () => { ctx.ui.close('house-plan'); if (decor.on && r.zone === zoneNow()) lookAt(r); else { leave(); const s = inside(r); void ctx.enter('house', s.x, s.z, s.yaw) } }; side.append(E('p', '', 'Built, swept and yours.'), go) }
    const g = E('div', 'grow'), m = E('button', 'btn', `${uiIcon('home')}Move house`) as HTMLButtonElement; m.onclick = () => openHomes(ctx); side.append(g, E('p', 'soft', `This is ${style.name}. You have the keys to ${['no', 'one', 'two', 'three', 'four', 'five'][STYLES.length - 1]} more, and a room built here is built in all of them.`), m)
  }; draw(); ctx.ui.open({ id: 'house-plan', title: 'Rooms', element: el, width: 'wide' })
}
/** Kept for the developer's list. */
export const chooseHouse = (ctx: Ctx, fresh: boolean) => { if (fresh) home.chosen = false; openHomes(ctx) }
