/** The plan of the house: rooms to add, and the choice of house itself. */
import type { Ctx } from '../core/types.ts'
import { uiIcon } from '../ui/icons.ts'
import { type Placed, home, own, refresh, style } from './home.ts'
import { openHomes } from './homes.ts'
import { ROOMS, SPOTS, away, owned, room, type RoomId } from './plan.ts'
import { giftFor } from './starts.ts'
import { raise } from './raise.ts'
import { zoneNow } from './light.ts'
const E = (t: string, c = '', h = '') => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; return e }
const lack = (ctx: Ctx, id: RoomId) => { const r = room(id), out: string[] = []; if (ctx.inventory.petals < r.cost) out.push(`${r.cost - ctx.inventory.petals} more petals`); for (const [m, n] of r.mats) { const d = n - ctx.inventory.count(m); if (d > 0) out.push(`${d} more ${ctx.items.get(m).name.toLowerCase()}`) } return out }
/** Pay for a room and have it. With `watch`, it is built in front of you. */
export function expand(ctx: Ctx, id: RoomId, watch = false) { const r = room(id), miss = lack(ctx, id); if (owned.has(id)) return false; if (miss.length) { ctx.ui.toast(`The builders would like ${miss.join(' and ')}.`, { icon: 'home' }); return false } ctx.inventory.petals -= r.cost; for (const [m, n] of r.mats) ctx.inventory.remove(m, n); const from = home.next; own(id); giftFor(id); ctx.audio.play('coin'); if (watch) void visit(ctx, id, home.items.filter(p => p.u >= from)); else { home.dirty.add(id); home.relight = true; refresh(true); ctx.audio.play('craft'); ctx.ui.banner(r.name, r.blurb) } ctx.events.emit('house:expand', { room: id }); ctx.save.write(); return true }
/** A room is looked at from its own floor, so go there first. */
export async function visit(ctx: Ctx, id: RoomId, gifts: Placed[]) { if (room(id).zone !== zoneNow()) { const s = id === 'attic' ? SPOTS.atticIn : id === 'cellar' ? SPOTS.cellarIn : { x: 0, z: 3, yaw: 0 }; home.dirty.add(id); await ctx.enter('house', s.x, s.z, s.yaw) } raise(ctx, id, gifts) }
export function openPlan(ctx: Ctx, first: RoomId | null = null) {
  const el = E('div', 'house-plan'), left = E('div'), side = E('div', 'col'); el.append(left, side); let on: RoomId = first ?? ROOMS.find(r => r.cost && !owned.has(r.id))?.id ?? 'living'
  const where = (id: RoomId): [number, number, number, number] => { const r = room(id); return id === 'attic' ? [-9.9, -16.6, 7.6, 4.1] : id === 'cellar' ? [2.7, -16.6, 7.6, 4.1] : [r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0] }
  const draw = () => {
    const list = ROOMS.filter(r => !away(r.id) && (r.id !== 'terrace' || style.id !== 'bramble')); left.innerHTML = `<svg viewBox="-17 -17.6 34.4 29.6" role="img" aria-label="Plan of the house">${list.map(r => { const [x, y, w, h] = where(r.id), o = owned.has(r.id); return `<rect data-id="${r.id}" x="${x}" y="${y}" width="${w}" height="${h}" rx=".12" fill="${r.id === on ? 'var(--marigold)' : o ? 'var(--paper)' : 'transparent'}" stroke="var(--ink)" stroke-width="${o ? 0.22 : 0.1}" ${o ? '' : 'stroke-dasharray=".4 .3"'}/>` + r.name.replace(' and jam', '').split(' ').map((t, i, a) => `<text x="${x + w / 2}" y="${y + h / 2 + (i - (a.length - 1) / 2) * 0.78 + 0.2}">${t}</text>`).join('') }).join('')}</svg>`
    left.querySelectorAll('rect').forEach(q => { q.onclick = () => { on = q.dataset.id as RoomId; ctx.audio.play('ui-click'); draw() } }); const r = room(on), o = owned.has(on); side.replaceChildren(E('div', 'h1', r.name), E('p', 'soft', r.blurb))
    if (!o) { const c = E('div', 'row'); c.style.flexWrap = 'wrap'; c.innerHTML = `<span class="chip price">${uiIcon('petal')}${r.cost}</span>` + r.mats.map(([m, n]) => `<span class="chip">${Math.min(n, ctx.inventory.count(m))} of ${n} ${ctx.items.get(m).name}</span>`).join(''); const b = E('button', 'btn main', 'Send for the builders') as HTMLButtonElement; b.disabled = lack(ctx, on).length > 0; b.onclick = () => { if (lack(ctx, on).length) return; ctx.ui.close('house-plan'); expand(ctx, on, true) }; side.append(c, b); if (b.disabled) side.append(E('p', 'soft', `Still needed: ${lack(ctx, on).join(', ')}.`)) } else side.append(E('p', '', 'Built, swept and yours.'))
    const g = E('div', 'grow'), m = E('button', 'btn', `${uiIcon('home')}Your homes`) as HTMLButtonElement; m.onclick = () => openHomes(ctx); side.append(g, E('p', 'soft', `This is ${style.name}. You have the keys to three more, and a room built here is built in all of them.`), m)
  }; draw(); ctx.ui.open({ id: 'house-plan', title: 'Rooms', element: el, width: 'wide' })
}
/** Kept for the developer's list. */
export const chooseHouse = (ctx: Ctx, fresh: boolean) => { if (fresh) home.chosen = false; openHomes(ctx) }
