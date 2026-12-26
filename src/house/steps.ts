/** Moving a piece by keyboard: the same rules as the pointer, one step at a time. */
import { type Placed, ext, furn, home, kids, local, toWorld } from './home.ts'
import { OPENINGS, ROOMS, SIDES, openingsOn, owned, room, roomAt, sideLen, sideOrigin, type Room, type Side } from './plan.ts'
import { zoneNow } from './light.ts'
import { along, faceIn, findSpot, perch, pin, settle, sides, wallH, why } from './place.ts'
const STEP = 0.25, FINE = 0.05
const near = (a: number, b: number) => Math.abs(Math.sin((a - b) / 2)) < 0.1
/** The rooms on this floor that you have. */
export const here = () => ROOMS.filter(r => owned.has(r.id) && r.zone === zoneNow())
/** Pieces of a room in the order you would point them out: round the walls from the north, each with what stands on it, lamps overhead last. */
export function tour(r: Room): Placed[] {
  const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, turn = (p: Placed) => (Math.atan2(p.x - cx, cz - p.z) + Math.PI * 2) % (Math.PI * 2), mine = home.items.filter(p => p.room === r.id), top = mine.filter(p => !p.p || !mine.some(q => q.u === p.p))
  return top.sort((a, b) => +(furn(a).kind === 'ceiling') - +(furn(b).kind === 'ceiling') || turn(a) - turn(b)).flatMap(p => [p, ...kids(p.u)])
}
const windows = () => here().flatMap(r => sides.flatMap(s => openingsOn(r, s).filter(o => o.primary && !['arch', 'door', 'front'].includes(o.mode) && !o.shape).map(o => ({ r, s, o }))))
function dress(p: Placed, w: ReturnType<typeof windows>[0]) { const [ox, oz] = sideOrigin(w.r, w.s), a = SIDES[w.s].yaw, [x, z] = toWorld({ x: ox, z: oz, r: a }, w.o.u, 0); Object.assign(p, { room: w.r.id, side: w.s, win: w.o.id, x, z, y: 0, r: a }) }
function onWall(p: Placed, r: Room, s: Side, u: number, y: number, free: boolean) {
  const [ox, oz] = sideOrigin(r, s), [x, z] = toWorld({ x: ox, z: oz, r: SIDES[s].yaw }, u, 0); pin(p, r, s, x, y, z, free); const f = furn(p) // a chimney breast in the way is hung on instead
  for (const q of home.items) { const g = furn(q); if (!g.face || q.room !== r.id || home.lifted.has(q.u) || !near(q.r, p.r)) continue; const [lx] = local(q, p.x, p.z), c = p.y + f.size[1] / 2; if (Math.abs(lx) > g.size[0] / 2 || c < g.face.y0 || c > g.face.y1 + 0.3) continue; const [fx, fz] = toWorld(q, Math.max(-g.size[0] / 2 + f.size[0] / 2, Math.min(g.size[0] / 2 - f.size[0] / 2, lx)), g.face.z); Object.assign(p, { x: fx, z: fz, y: Math.max(g.face.y0 + 0.04, Math.min(g.face.y1 - f.size[1], p.y)), r: q.r, p: q.u, side: undefined }); return }
}
/** The wall a hung thing belongs to, and how far along it. */
function hung(p: Placed): { s: Side; u: number } { const s = p.side ?? sides.find(q => near(SIDES[q].yaw, p.r)) ?? 'n'; return { s, u: along({ ...p, side: s }) } }
/** The highest top under a small thing, if there is one to stand on. */
function shelfAt(p: Placed, x: number, z: number): boolean {
  let best: Placed | null = null, by = -1, bt = 0; for (const q of home.items) { const f = furn(q); if (!f.tops?.length || home.lifted.has(q.u) || q.room !== (roomAt(x, z)?.id ?? p.room)) continue; const [lx, lz] = local(q, x, z); for (const t of f.tops) if (Math.abs(lx - (t.x ?? 0)) <= t.hx + 0.02 && Math.abs(lz - (t.z ?? 0)) <= t.hz + 0.02 && !(t.h && t.h < furn(p).size[1] - 0.02)) { const y = q.y + t.y, same = q.u === p.p && Math.abs(y - p.y) < 0.02 ? 9 : 0; if (y + same > by) { by = y + same; bt = y; best = q } } }
  return !!best && perch(p, best, { x, y: bt, z })
}
/** One step right (dx) or towards you (dy) as seen with the camera at `yaw`. False when there is nowhere to go. */
export function step(p: Placed, dx: number, dy: number, yaw: number, fine: boolean, auto: boolean): boolean {
  const f = furn(p), d = fine ? FINE : STEP, was = [p.x, p.y, p.z, p.r, p.win].join(); const moved = () => [p.x, p.y, p.z, p.r, p.win].join() !== was
  if (f.kind === 'window') { const l = windows(), i = l.findIndex(w => w.o.id === p.win && w.r.id === p.room); if (!l.length) return false; dress(p, l[(i + (dx || dy) + l.length) % l.length]); return moved() }
  if (f.kind === 'wall') {
    const r = room(p.room), { s, u } = hung(p), c = p.y + f.size[1] / 2; if (dy) { onWall(p, r, s, u, c - dy * (fine ? 0.02 : 0.1), true); return moved() }
    const a = SIDES[s].yaw, k = Math.cos(a - yaw) < -0.02 ? -dx : dx, L = sideLen(r, s), h = f.size[0] / 2 + 0.05; let v = u + k * d
    if (v > L - h + 0.001 || v < h - 0.001) { if (Math.abs(u - (k > 0 ? L - h : h)) > 0.02) v = k > 0 ? L - h : h; else { if (r.ceil === 'open') return false; const n = sides[(sides.indexOf(s) + k + 4) % 4]; onWall(p, r, n, k > 0 ? h : sideLen(r, n) - h, c, true); return moved() } }
    onWall(p, r, s, v, c, true); if (!moved()) onWall(p, r, s, u + k * (f.size[0] / 2 + 0.3), c, true); return moved()
  }
  const q = Math.round(yaw / (Math.PI / 2)) * Math.PI / 2, wx = Math.round(dx * Math.cos(q) + dy * Math.sin(q)), wz = Math.round(-dx * Math.sin(q) + dy * Math.cos(q)), x0 = p.x, z0 = p.z
  for (const k of [d, d * 1.6, 0.6, 0.9, 1.2, 1.6, 2]) { // a snap can hold a piece in place; the second try steps past it, the later ones through the wall into the next room
    const x = x0 + wx * k, z = z0 + wz * k; if (k > 0.5 && !(roomAt(x, z) && owned.has(roomAt(x, z)!.id) && roomAt(x, z)!.id !== p.room)) continue
    if (f.kind === 'small' && shelfAt(p, x, z)) { if (moved()) return true; continue } settle(p, x, z, fine); if (auto && !fine) { const a = faceIn(p); if (a !== null && !near(a, p.r)) { p.r = a; settle(p, x, z) } }
    if ((p.x - x0) * wx + (p.z - z0) * wz > 0.01 || Math.abs(p.y - +was.split(',')[1]) > 0.01) return true
  }
  return moved()
}
/** Up or down one shelf of whatever a small thing stands on. */
export function shelf(p: Placed, d: number): boolean { const q = home.items.find(i => i.u === p.p); if (!q || furn(p).kind !== 'small') return false; const ys = [...new Set(furn(q).tops!.filter(t => !t.h || t.h >= furn(p).size[1] - 0.02).map(t => q.y + t.y))].sort((a, b) => a - b), i = ys.findIndex(y => Math.abs(y - p.y) < 0.02) + d; return ys[i] !== undefined && perch(p, q, { x: p.x, y: ys[i], z: p.z }) }
/** Put a piece somewhere sensible in a room: on a table, on the wall you are looking at, on free floor. */
export function offer(p: Placed, r: Room, yaw: number): boolean {
  const f = furn(p), cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2; p.p = undefined
  if (f.kind === 'window') { const l = windows(), m = [...l.filter(w => w.r === r), ...l]; for (const w of m) { dress(p, w); if (!why(p)) return true } return false }
  if (f.kind === 'wall') { for (const s of [...sides].sort((a, b) => Math.cos(SIDES[b].yaw - yaw) - Math.cos(SIDES[a].yaw - yaw))) { if (r.ceil === 'open' && s !== 'n') continue; const L = sideLen(r, s), [x, z] = toWorld({ x: sideOrigin(r, s)[0], z: sideOrigin(r, s)[1], r: SIDES[s].yaw }, L / 2, 0); for (const y of [1.55, 1.9, 2.3]) if (y < wallH(r, s, x, z)) for (let i = 0; i < 2 * L / STEP; i++) { onWall(p, r, s, L / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * STEP, y, true); if (!why(p)) return true } } return false }
  // tables and counters nearest the middle first: on top of a cupboard nobody would find it again
  const tops = f.kind !== 'small' ? [] : home.items.filter(q => q.room === r.id && furn(q).kind === 'floor' && !home.lifted.has(q.u) && !q.p).flatMap(q => (furn(q).tops ?? []).map(t => { const y = q.y + t.y; return { q, t, k: Math.hypot(q.x - cx, q.z - cz) + (y > 1.4 ? 50 : y < 0.35 ? 20 : 0) } })).sort((a, b) => a.k - b.k)
  for (const { q, t } of tops) for (const k of [0, -0.5, 0.5, -0.85, 0.85]) { const [x, z] = toWorld(q, (t.x ?? 0) + k * t.hx, t.z ?? 0); if (perch(p, q, { x, y: q.y + t.y, z }) && !why(p)) return true }
  p.p = p.side = undefined; p.room = r.id; return findSpot(p, cx, cz)
}
/** Where a piece is, in words. */
export function whereabouts(p: Placed): string {
  const r = room(p.room), f = furn(p), q = home.items.find(i => i.u === p.p), W = { n: 'north', e: 'east', s: 'south', w: 'west' }; if (q) return `on the ${furn(q).name.toLowerCase()}`; if (f.kind === 'window') return `at the ${OPENINGS.some(o => o.id === p.win) && p.side ? W[p.side] : ''} window`; if (f.kind === 'wall') return p.side ? `on the ${W[p.side]} wall, ${along(p).toFixed(1)} m along and ${(p.y + f.size[1] / 2).toFixed(1)} m up` : 'off the wall'
  const e = ext(p), l: [string, number][] = [['north', p.z - r.z0], ['south', r.z1 - p.z], ['west', p.x - r.x0], ['east', r.x1 - p.x]]; l.sort((a, b) => a[1] - b[1]); const close = l.filter(w => w[1] < Math.max(e.hx, e.hz) + 0.45); if (close.length > 1) return `in the ${[close[0][0], close[1][0]].sort((a, b) => +/east|west/.test(a) - +/east|west/.test(b)).join('-')} corner`; const o = l.find(w => /east|west/.test(w[0]) !== /east|west/.test(l[0][0]))!, m = `${o[1].toFixed(1)} m from the ${o[0]}`; return close.length ? `by the ${close[0][0]} wall, ${m}` : `${l[0][1].toFixed(1)} m from the ${l[0][0]} wall, ${m}`
}
