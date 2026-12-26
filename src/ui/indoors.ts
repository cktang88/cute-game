/** The way indoors: which doorway or stair comes next. Rooms and openings are the house's own (src/house/plan.ts). */
import { OPENINGS, owned, passages, room, roomAt, SPOTS, type RoomId } from '../house/plan.ts'
export interface Door { x: number; z: number; /** metres from where one stands to the end, by way of the doors */ far: number }
const FRONT = { x: 0, z: 6.2 }
/** From one place in the house to another, or to the front door when `to` is null. Null where there is nothing to point at: the same room, or no way there. */
export function nextDoor(from: { x: number; z: number }, to: { x: number; z: number } | null): Door | null {
  const a = roomAt(from.x, from.z); if (!a) return null; let end = to ?? FRONT, b = to ? roomAt(to.x, to.z) : room('hall'), more = 0; if (!b) return null
  if (a.zone !== b.zone) { // a stair first: the attic and the cellar lie elsewhere altogether
    if (a.zone !== 'main') { if (a.id !== 'attic' && a.id !== 'cellar') return null; const s = SPOTS[a.id], x = s.x + (a.id === 'attic' ? -0.9 : 0.8); return { x, z: s.z, far: Math.hypot(x - from.x, s.z - from.z) } }
    if (b.id !== 'attic' && b.id !== 'cellar') return null; const s = SPOTS[b.id]; more = Math.hypot(end.x - s.x, end.z - s.z); end = b.id === 'attic' ? SPOTS.stairFoot : SPOTS.cellarDoor; b = room('hall')
    if (a === b) return { ...end, far: Math.hypot(end.x - from.x, end.z - from.z) + more }
  }
  if (a === b) return to ? null : { ...end, far: Math.hypot(end.x - from.x, end.z - from.z) }
  const at = new Map(passages().map(p => [p.id, p])), ways = OPENINGS.filter(o => o.b && owned.has(o.a) && owned.has(o.b)), back = new Map<RoomId, string>(), seen = new Set<RoomId>([b.id]), queue: RoomId[] = [b.id]
  while (queue.length && !seen.has(a.id)) { const r = queue.shift()!; for (const o of ways) { const n = o.a === r ? o.b! : o.b === r ? o.a : null; if (n && !seen.has(n)) { seen.add(n); back.set(n, o.id); queue.push(n) } } }
  let r = a.id, far = more, q: { x: number; z: number } = from, first: Door | null = null
  while (r !== b.id) { const id = back.get(r), p = id && at.get(id); if (!p) return null; far += Math.hypot(p.x - q.x, p.z - q.z); q = p; first ??= { x: p.x, z: p.z, far: 0 }; const o = ways.find(w => w.id === id)!; r = o.a === r ? o.b! : o.a }
  if (!first) return null; first.far = far + Math.hypot(end.x - q.x, end.z - q.z); return first
}
