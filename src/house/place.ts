/** Where things may go, and where they would rather go. */
import { FURN, type Furn } from './items/index.ts'
import { type Placed, byU, ext, fixtures, furn, home, kids, local, obb, overlap, toWorld, type Obb } from './home.ts'
import { OPENINGS, ROOMS, SIDES, inRoom, openingsOn, owned, passages, room, roomAt, sideLen, sideOrigin, type Room, type Side } from './plan.ts'
import { ceilAt, shelved } from './shell.ts'
import { zoneNow } from './light.ts'
export const sides: Side[] = ['n', 'e', 's', 'w']
const corners = (o: Obb): [number, number][] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => toWorld(o, a * o.hx, b * o.hz) as [number, number])
const isTable = (f: Furn) => f.group === 'Tables' && f.size[1] > 0.6 || f.id === 'kitchen-island'
/** Chairs tuck under tables; everything else keeps to itself. */
const slack = (a: Furn, b: Furn) => a.group === 'Seating' && isTable(b) || b.group === 'Seating' && isTable(a) ? 0.34 : 0.03
export const wallH = (r: Room, s: Side, x: number, z: number) => r.ceil === 'gable' && (s === 'n' || s === 's') ? ceilAt(r, z, x) : r.ceil === 'slope' && (s === 'n' || s === 's') ? 1.5 : r.ceil === 'gable' ? r.eave! : r.h
/** Along-the-wall coordinate of a wall thing. */
export const along = (p: Placed) => { const [ox, oz] = sideOrigin(room(p.room), p.side!), a = SIDES[p.side!].yaw; return (p.x - ox) * Math.cos(a) - (p.z - oz) * Math.sin(a) }
/** Null when it fits; otherwise a short, polite reason. */
export function why(p: Placed): string | null {
  const f = furn(p), r = room(p.room), mine = new Set([p.u, ...kids(p.u).map(k => k.u)]); if (!owned.has(p.room)) return 'That room is still a plan.'
  if (f.kind === 'window') return !p.win ? 'It wants a window.' : home.items.some(q => q.u !== p.u && q.win === p.win && q.room === p.room && !home.lifted.has(q.u)) ? 'That window is already dressed.' : null
  if (p.p) { const q = byU(p.p); if (!q || mine.has(q.u)) return 'It needs something to stand on.'; if (f.kind === 'wall') { const u = local(q, p.x, p.z)[0]; return home.items.some(s => { const g = furn(s); return s.p === p.p && !mine.has(s.u) && !home.lifted.has(s.u) && g.kind === 'wall' && Math.abs(local(q, s.x, s.z)[0] - u) < (g.size[0] + f.size[0]) / 2 - 0.01 && s.y < p.y + f.size[1] - 0.01 && s.y + g.size[1] > p.y + 0.01 }) ? 'Something already hangs there.' : null } const t = furn(q).tops?.find(t => Math.abs(q.y + t.y - p.y) < 0.02); if (!t) return 'It needs something to stand on.'; if (t.h && t.h < f.size[1] - 0.02) return 'Too tall for that shelf.'
    const e = ext(p); for (const s of home.items) if (s.p === p.p && !mine.has(s.u) && Math.abs(s.y - p.y) < 0.05 && !home.lifted.has(s.u)) { const g = ext(s); if (Math.hypot(s.x - p.x, s.z - p.z) < (Math.min(e.hx, e.hz) + Math.min(g.hx, g.hz)) * 0.8) return 'A bit crowded.' } return null }
  if (f.kind === 'wall') { if (!p.side) return 'It wants a wall.'; if (r.ceil === 'open' && p.side !== 'n') return 'There is no wall there.'; const u = along(p), hw = f.size[0] / 2, y1 = p.y + f.size[1]; if (u - hw < 0.03 || u + hw > sideLen(r, p.side) - 0.03) return 'Runs into the corner.'; if (y1 > wallH(r, p.side, p.x, p.z) - (r.ceil === 'beams' || r.ceil === 'coffer' ? 0.28 : 0.06)) return 'Too high.'
    if (shelved(r.id, p.side) && f.id !== 'hanging-plant' && !p.win && y1 > 2.33 && p.y < 2.8) return 'The high shelf is there.'
    for (const o of openingsOn(r, p.side)) if (Math.abs(o.u - u) < o.w / 2 + hw + 0.07 && p.y < o.head + 0.1 && y1 > o.sill - 0.08) return 'There is a hole in the wall there.'
    for (const q of home.items) if (!mine.has(q.u) && !home.lifted.has(q.u) && q.room === p.room) { const g = furn(q); if (g.kind === 'wall' && !q.p && q.side === p.side && Math.abs(along(q) - u) < (g.size[0] + f.size[0]) / 2 - 0.01 && q.y < y1 - 0.01 && q.y + g.size[1] > p.y + 0.01) return 'Something already hangs there.'
      if (g.kind === 'floor' && !q.p && g.size[1] > p.y + 0.05) { const b = obb(q), w: Obb = { x: p.x, z: p.z, hx: hw, hz: 0.12, r: p.r }; if (overlap(b, w, 0.04)) return 'Something tall is in the way.' } } return null }
  const o = obb(p); if (f.kind === 'ceiling') { if (r.ceil === 'open') return 'Nothing to hang it from but weather.'; if (!inRoom(r, p.x, p.z, Math.min(0.2, o.hx * 0.5))) return 'Too close to the wall.'; return home.items.some(q => q.u !== p.u && q.room === p.room && furn(q).kind === 'ceiling' && !home.lifted.has(q.u) && Math.hypot(q.x - p.x, q.z - p.z) < 0.35) ? 'Two lamps, one hook.' : null }
  if (corners(o).some(([x, z]) => !inRoom(r, x, z, -0.02))) return 'It does not quite fit there.'; if (f.kind === 'rug') return null
  for (const x of fixtures(r)) if (overlap(o, x, f.kind === 'small' ? 0 : 0.05)) return passages().some(d => Math.abs(d.x - x.x) < 0.01 && Math.abs(d.z - x.z) < 0.01) ? 'That would block the way through.' : 'The house got there first.'
  // a step clear of a door on either side, or one cannot walk through it; wide openings leave room beside whatever stands there
  if (f.kind === 'floor' && f.size[1] > 0.25) for (const d of passages()) { const ns = d.hx > d.hz; if (Math.max(d.hx, d.hz) < 0.9 && inRoom(r, d.x, d.z, -0.5) && overlap(o, { x: d.x, z: d.z, hx: ns ? Math.min(d.hx, 0.42) : 0.95, hz: ns ? 0.95 : Math.min(d.hz, 0.42), r: 0 }, 0.02)) return WAY }
  for (const q of home.items) if (!mine.has(q.u) && !home.lifted.has(q.u) && !q.p && q.room === p.room) { const g = furn(q); if (g.kind !== 'floor' && g.kind !== 'small') continue; if (overlap(o, obb(q), slack(f, g))) return `The ${g.name.toLowerCase()} is there.` } return null
}
const G = 0.05, snap = (v: number, g = G) => Math.round(v / g) * g
/** Move a floor thing to the pointer: grid, then walls, then neighbours' edges, each only when close. */
export function settle(p: Placed, x: number, z: number, free = false) {
  const f = furn(p), r = roomAt(x, z, -0.35); if (!r || !owned.has(r.id) || r.zone !== zoneNow()) { p.x = x; p.z = z; return } p.room = r.id; p.p = undefined; p.y = 0; if (free) { p.x = x; p.z = z; return }
  p.x = snap(x); p.z = snap(z); if (f.kind === 'ceiling') { const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2; if (Math.abs(p.x - cx) < 0.22) p.x = cx; if (Math.abs(p.z - cz) < 0.22) p.z = cz; for (const q of home.items) if (q.u !== p.u && isTable(furn(q)) && Math.hypot(q.x - p.x, q.z - p.z) < 0.35) { p.x = q.x; p.z = q.z } p.y = Math.min(3.25, ceilAt(r, p.z, p.x)); return }
  const b = obb(p), c = corners({ ...b, x: 0, z: 0 }), hx = Math.max(...c.map(q => q[0])), hz = Math.max(...c.map(q => q[1])), D = f.kind === 'rug' ? 0.05 : 0.22, gap = f.kind === 'rug' ? 0.12 : 0.02
  if (p.x - hx < r.x0 + D) p.x = r.x0 + hx + gap; if (p.x + hx > r.x1 - D) p.x = r.x1 - hx - gap; if (p.z - hz < r.z0 + D) p.z = r.z0 + hz + gap; if (p.z + hz > r.z1 - D) p.z = r.z1 - hz - gap
  if (Math.abs(Math.sin(p.r * 2)) < 0.02) for (const q of home.items) { if (q.u === p.u || q.p || q.room !== p.room || furn(q).kind !== f.kind || Math.abs(Math.sin(q.r * 2)) > 0.02) continue; const e = corners({ ...obb(q), x: 0, z: 0 }), qx = Math.max(...e.map(k => k[0])), qz = Math.max(...e.map(k => k[1])); if (Math.abs(q.z - p.z) < qz + hz) { for (const s of [-1, 1]) { const t = q.x + s * (qx + hx + 0.005); if (Math.abs(t - p.x) < 0.1) p.x = t } if (Math.abs(q.z - p.z) < 0.1) p.z = q.z } if (Math.abs(q.x - p.x) < qx + hx) { for (const s of [-1, 1]) { const t = q.z + s * (qz + hz + 0.005); if (Math.abs(t - p.z) < 0.1) p.z = t } if (Math.abs(q.x - p.x) < 0.1) p.x = q.x } }
}
/** Face into the room when a piece is pushed against a wall. */
export function faceIn(p: Placed): number | null { const r = room(p.room), f = furn(p); if (f.kind !== 'floor' || Math.abs(f.size[0] - f.size[2]) < 0.08 && f.group !== 'Seating') return null; const D = Math.max(0.5, f.size[2] / 2 + 0.22), d: [Side, number][] = [['n', p.z - r.z0], ['s', r.z1 - p.z], ['w', p.x - r.x0], ['e', r.x1 - p.x]]; d.sort((a, b) => a[1] - b[1]); return d[0][1] < D ? SIDES[d[0][0]].yaw : null }
/** Stand a small thing on whatever surface is under the pointer. */
export function perch(p: Placed, q: Placed, hit: { x: number; y: number; z: number }) { const f = furn(p), g = furn(q); if (!g.tops?.length) return false; const [lx, lz] = local(q, hit.x, hit.z); let best = null as null | (typeof g.tops)[0], bd = 0.3; for (const t of g.tops) { if (t.h && t.h < f.size[1] - 0.02) continue; const d = Math.abs(q.y + t.y - hit.y) + Math.max(0, Math.abs(lx - (t.x ?? 0)) - t.hx) * 0.6 + Math.max(0, Math.abs(lz - (t.z ?? 0)) - t.hz) * 0.3; if (d < bd) { bd = d; best = t } } if (!best) return false; const t = best, cx = t.x ?? 0, cz = t.z ?? 0, x = Math.max(-t.hx, Math.min(t.hx, lx - cx)), z = Math.max(-t.hz, Math.min(t.hz, lz - cz)); const [wx, wz] = toWorld(q, cx + (Math.abs(x) < 0.04 ? 0 : x), cz + (Math.abs(z) < 0.03 ? 0 : z)); p.x = wx; p.z = wz; p.y = q.y + t.y; p.room = q.room; p.p = q.u; p.side = undefined; return true }
/** Hang a wall thing. Centres line up with neighbours, doors and windows, and eye level pulls gently. */
export function pin(p: Placed, r: Room, s: Side, x: number, y: number, z: number, free = false) {
  const f = furn(p), h = f.size[1], a = SIDES[s].yaw, [ox, oz] = sideOrigin(r, s); let u = (x - ox) * Math.cos(a) - (z - oz) * Math.sin(a), c = y; const L = sideLen(r, s); if (!free) { u = snap(u); c = snap(c); if (Math.abs(c - 1.55) < 0.1) c = 1.55; const marks = [L / 2, ...openingsOn(r, s).map(o => o.u)]; for (const q of home.items) if (q.room === r.id && !q.p && q.u !== p.u && furn(q).kind !== 'rug') { if (q.side === s && furn(q).kind === 'wall') { marks.push(along(q)); const qc = q.y + furn(q).size[1] / 2; if (Math.abs(qc - c) < 0.09) c = qc } else if (furn(q).kind === 'floor') { const e = ext(q), dist = s === 'n' ? q.z - r.z0 : s === 's' ? r.z1 - q.z : s === 'w' ? q.x - r.x0 : r.x1 - q.x; if (dist < Math.max(e.hx, e.hz) + 0.25) marks.push((q.x - ox) * Math.cos(a) - (q.z - oz) * Math.sin(a)) } } for (const m of marks) if (Math.abs(m - u) < 0.09) { u = m; break } const rail = r.lower === 'dado' || r.ceil === 'coffer' ? r.h - 0.63 : 99; if (f.kind === 'wall' && c + h / 2 > rail && c - h / 2 < rail + 0.05 && rail - h > 0.9) c = rail - h / 2 /* under the picture rail, not across it */ }
  u = Math.max(f.size[0] / 2 + 0.05, Math.min(L - f.size[0] / 2 - 0.05, u)); const [wx, wz] = toWorld({ x: ox, z: oz, r: a }, u, 0); p.room = r.id; p.side = s; p.p = undefined; p.x = wx; p.z = wz; p.r = a; p.y = Math.max(0.05, Math.min(wallH(r, s, wx, wz) - h - 0.08, c - h / 2))
}
/** First free spot for something bought and dropped in, spiralling out from a point. */
export function findSpot(p: Placed, x: number, z: number): boolean { for (let i = 0; i < 160; i++) { const a = i * 2.4, d = 0.16 * Math.sqrt(i) * 1.5; settle(p, x + Math.cos(a) * d, z + Math.sin(a) * d); if (!why(p)) return true } return false }
/** After a change of house: whatever no longer fits its wall or window goes to the tray. */
export function evict(): Placed[] { const out: Placed[] = []; for (const p of [...home.items]) { if (out.includes(p)) continue; const f = furn(p); if (f.kind === 'window') { const o = OPENINGS.find(q => q.id === p.win); if (o && !o.shape) continue } else if (!why(p)) { if (f.kind === 'ceiling') p.y = Math.min(3.25, ceilAt(room(p.room), p.z, p.x)); continue } else if (p.p) continue; out.push(p, ...kids(p.u)) } home.items = home.items.filter(p => !out.includes(p)); return out }
void FURN; void ROOMS
/** Ease anything poking through a wall back into its room, with whatever stands on it. */
export function tidy() { for (const p of home.items) { const f = furn(p); if (f.kind !== 'floor' || p.p) continue; const r = room(p.room), c = corners({ ...obb(p), x: 0, z: 0 }), hx = Math.max(...c.map(q => q[0])) + 0.015, hz = Math.max(...c.map(q => q[1])) + 0.015, dx = Math.max(r.x0 + hx, Math.min(r.x1 - hx, p.x)) - p.x, dz = Math.max(r.z0 + hz, Math.min(r.z1 - hz, p.z)) - p.z; if (dx || dz) for (const q of [p, ...kids(p.u)]) { q.x += dx; q.z += dz } } }
/** Hang the pictures one after another; whatever collides slides to the nearest free stretch of wall, or stays in its crate. */
export function rehang() {
  const list = home.items.filter(p => furn(p).kind === 'wall' && !p.p && p.side), out = new Set(list); home.items = home.items.filter(p => !out.has(p))
  for (const p of list) {
    home.items.push(p); const ns = p.side === 'n' || p.side === 's', k = ns ? 'x' : 'z', c0 = p[k], y0 = p.y; let best = 1e9, bc = c0, by = y0
    if (why(p)) { for (let i = -52; i <= 52; i++) for (const dy of [0, 0.25, -0.25, 0.5, -0.5, 0.8]) { const du = i * 0.05, cost = Math.abs(du) + Math.abs(dy) * 1.3; if (cost >= best) continue; p[k] = c0 + du; p.y = y0 + dy; if (p.y > 0.8 && !why(p)) { best = cost; bc = p[k]; by = p.y } } p[k] = bc; p.y = by
      if (best > 1e8) home.items = home.items.filter(q => q !== p && q.p !== p.u); else for (const q of kids(p.u)) { q[k] += bc - c0; q.y += by - y0 } }
  }
  const at = new Map(home.items.map((p, i) => [p.u, i])); home.items.sort((a, b) => (a.p ?? a.u) - (b.p ?? b.u) || at.get(a.u)! - at.get(b.u)!)
}
const HOLE = 'There is a hole in the wall there.', WAY = 'That would block the way through.'
/** A new room opens a wall. What hung or stood just there goes a little to the side, with everything on it; what finds no place is handed back for the bag. */
export function makeWay(): { moved: Placed[]; out: Placed[] } {
  const moved: Placed[] = [], out: Placed[] = []
  for (const p of home.items.filter(p => !p.p && [HOLE, WAY].includes(why(p) ?? ''))) {
    const was = { ...p }, ks = kids(p.u).map(k => ({ k, at: local(p, k.x, k.z), r: k.r - p.r, y: k.y - p.y })), place = () => { for (const { k, at, r, y } of ks) { const [x, z] = toWorld(p, at[0], at[1]); Object.assign(k, { x, z, r: p.r + r, y: p.y + y }); if (k.side) k.side = p.side } }
    let best = 1e9, to: Partial<Placed> | null = null; const f = furn(p), r = room(p.room), tryIt = (o: Partial<Placed>, cost: number) => { if (cost >= best) return; Object.assign(p, was, o); if (!why(p)) { best = cost; to = o } }
    if (p.side) { for (const s of [p.side, ...sides.filter(s => s !== was.side)]) { const L = sideLen(r, s), a = SIDES[s].yaw, [ox, oz] = sideOrigin(r, s), hw = f.size[0] / 2; for (let u = hw + 0.05; u < L - hw - 0.04; u += 0.1) { const [x, z] = toWorld({ x: ox, z: oz, r: a }, u, 0); for (const dy of [0, 0.25, -0.25]) if (was.y + dy > 0.8 || !dy) tryIt({ side: s, x, z, r: a, y: was.y + dy }, Math.hypot(x - was.x, z - was.z) + Math.abs(dy) * 1.3 + (s === was.side ? 0 : 1.5)) } } }
    else {
      // what had its back to a wall goes back to a wall, tall things nowhere else; and nothing ends up squarely before the new door
      const front = (x: number, z: number) => passages().some(d => inRoom(r, d.x, d.z, -0.5) && (d.hx > d.hz ? Math.abs(x - d.x) < d.hx + 0.1 && Math.abs(z - d.z) < 2 : Math.abs(z - d.z) < d.hz + 0.1 && Math.abs(x - d.x) < 2)) ? 1.5 : 0
      const gap = (s: Side, x: number, z: number) => { const [ox, oz] = sideOrigin(r, s), a = SIDES[s].yaw; return Math.abs((x - ox) * Math.sin(a) + (z - oz) * Math.cos(a)) }, back = sides.some(s => gap(s, was.x, was.z) < f.size[2] / 2 + 0.3 && Math.cos(was.r - SIDES[s].yaw) > 0.9)
      if (back) for (const s of sides) { const L = sideLen(r, s), a = SIDES[s].yaw, [ox, oz] = sideOrigin(r, s), hw = f.size[0] / 2; for (let u = hw + 0.05; u < L - hw - 0.04; u += 0.1) { const [x, z] = toWorld({ x: ox, z: oz, r: a }, u, f.size[2] / 2 + 0.03); tryIt({ x, z, r: a }, Math.hypot(x - was.x, z - was.z) + front(x, z)) } }
      if (!to && !(back && f.size[1] > 1)) for (let i = 1; i < 700; i++) { const a = i * 2.4, d = 0.1 * Math.sqrt(i) * 1.7, x = was.x + Math.cos(a) * d, z = was.z + Math.sin(a) * d; for (const t of [0, 1, -1]) tryIt({ x, z, r: was.r + t * Math.PI / 2 }, d + Math.abs(t) * 0.8 + front(x, z)) }
    }
    Object.assign(p, was, to ?? {}); if (to) { place(); moved.push(p) } else { out.push(p, ...kids(p.u)); home.items = home.items.filter(q => !out.includes(q)) }
  }
  return { moved, out }
}
