/** The floor plan. Pure data and queries. Metres, y up, front door faces +z (south). Attic and cellar sit far off to the side. */
export type RoomId = 'hall' | 'living' | 'kitchen' | 'bedroom' | 'library' | 'conservatory' | 'studio' | 'gallery' | 'bathroom' | 'attic' | 'cellar' | 'terrace' | 'cafe' | 'lighthouse' | 'clockroom' | 'chambers'
export type Side = 'n' | 's' | 'e' | 'w'
export type ZoneId = 'main' | 'attic' | 'cellar' | 'cafe' | 'lighthouse' | 'clockroom' | 'chambers'
export interface Room {
  id: RoomId; name: string; zone: ZoneId; x0: number; x1: number; z0: number; z1: number; h: number
  ceil: 'beams' | 'flat' | 'coffer' | 'glass' | 'lantern' | 'slope' | 'vault' | 'gable' | 'slats' | 'bower' | 'open'; /** wall height where the ceiling slopes */ eave?: number
  /** lower wall treatment */ lower: 'dado' | 'tall' | 'tongue' | 'tile' | 'brick' | 'none'
  cost: number; mats: [string, number][]; blurb: string; /** a round room: its box is the square round it */ round?: boolean
}
const R = (id: RoomId, name: string, zone: ZoneId, b: [number, number, number, number], h: number, ceil: Room['ceil'], lower: Room['lower'], cost: number, mats: [string, number][], blurb: string): Room => ({ id, name, zone, x0: b[0], x1: b[1], z0: b[2], z1: b[3], h, ceil, lower, cost, mats, blurb })
export const ROOMS: Room[] = [
  R('hall', 'Entrance hall', 'main', [-2.4, 2.4, -3.4, 6.4], 3.4, 'flat', 'dado', 0, [], 'Where the boots live.'),
  R('living', 'Living room', 'main', [-9.9, -2.7, -0.4, 6.4], 3.4, 'beams', 'dado', 0, [], 'A fire, a chair, no appointments.'),
  R('kitchen', 'Kitchen', 'main', [2.7, 10.3, -0.4, 6.4], 3.4, 'beams', 'tongue', 0, [], 'Most conversations end up here.'),
  R('bedroom', 'Bedroom', 'main', [2.7, 9.1, -6.9, -0.7], 3.3, 'flat', 'dado', 0, [], 'East light. You have been warned.'),
  R('library', 'Library', 'main', [-9.9, -2.7, -6.9, -0.7], 3.5, 'coffer', 'tall', 450, [['driftwood', 6], ['feather', 1]], 'For books, and for hiding from guests among books.'),
  R('conservatory', 'Conservatory', 'main', [-16.3, -10.2, 0, 6], 3.0, 'glass', 'brick', 600, [['riverstone', 10]], 'Outdoors, with a door.'),
  R('bathroom', 'Bathroom', 'main', [4.9, 9.1, -11.3, -7.2], 3.3, 'flat', 'tile', 380, [['riverstone', 8]], 'A long bath is a kind of thinking.'),
  R('studio', 'Studio', 'main', [10.6, 16.6, -0.4, 6.4], 3.8, 'beams', 'none', 700, [['driftwood', 10]], 'Big windows, forgiving floor.'),
  R('gallery', 'Gallery', 'main', [-2.4, 2.4, -11.3, -3.7], 3.9, 'lantern', 'dado', 850, [['silver', 2], ['riverstone', 6]], 'One long room for everything you cannot stop looking at.'),
  R('attic', 'Attic bedroom', 'attic', [56, 64.6, -3.4, 3.4], 3.9, 'slope', 'tongue', 550, [['driftwood', 8], ['feather', 2]], 'Rain sounds better up here.'),
  R('cellar', 'Wine and jam cellar', 'cellar', [-65, -56.6, -3.2, 3.2], 3.3, 'vault', 'brick', 320, [['riverstone', 12]], 'It stays the same temperature whatever anybody says.'),
  R('terrace', 'Garden terrace', 'main', [-9.9, -2.7, 6.7, 10.9], 3.4, 'open', 'none', 0, [], 'Outdoors, but with chairs.'),
  // not in the house at all: the tearoom on the green. Seen the same way round as the building outside, whose front is +z here
  R('cafe', 'The tearoom', 'cafe', [125.2, 134.8, -3.5, 3.5], 3.55, 'beams', 'tongue', 0, [], 'It smells of rain, sugar and somebody having had an idea.'),
  // the foot of the lighthouse in the Saltings (tower.ts): only there while somebody is inside
  { ...R('lighthouse', 'The lighthouse', 'lighthouse', [156.9, 163.1, -3.1, 3.1], 4.4, 'beams', 'none', 0, [], 'Everything in it is round, except the days.'), round: true },
  // behind the dial of the village clock (clockroom.ts): Wick's, and there only while somebody is inside
  { ...R('clockroom', 'Behind the clock', 'clockroom', [187.0, 193.0, -3.1, 3.1], 4.5, 'gable', 'tongue', 0, [], 'It is always a little late up here.'), eave: 2.15 },
  // under the inn's northern dormer (chambers.ts): Sable's, on the same terms
  { ...R('chambers', 'Chambers', 'chambers', [217.2, 222.8, -2.7, 2.7], 3.7, 'gable', 'tongue', 0, [], 'It smells of ink, and slightly of jam.'), eave: 2.35 },
]
export const room = (id: RoomId) => ROOMS.find(r => r.id === id)!
export const WALL = 0.15
export interface Opening {
  id: string; kind: 'arch' | 'door' | 'window' | 'french' | 'front' | 'garden'
  shape?: 'gable' | 'moon'; shapeAlt?: 'moon'; slope?: number; /** walk-through in the middle of a glass wall */ gap?: number; altSill?: number; altHead?: number
  a: RoomId; side: Side; b?: RoomId
  /** centre along the wall in world units (x for n/s walls, z for e/w walls) */ c: number
  w: number; sill: number; head: number; arched?: boolean
  /** what the hole is while room b has not been built */ alt?: 'window'
  /** glazing bars across, up */ bars?: [number, number]
}
const o = (id: string, kind: Opening['kind'], a: RoomId, side: Side, c: number, w: number, sill: number, head: number, x: Partial<Opening> = {}): Opening => ({ id, kind, a, side, c, w, sill, head, ...x })
export const OPENINGS: Opening[] = [
  o('front', 'front', 'hall', 's', 0, 1.3, 0, 2.5, { arched: true }),
  o('hall-s1', 'window', 'hall', 's', -1.6, 0.62, 0.9, 2.45, { bars: [2, 4] }), o('hall-s2', 'window', 'hall', 's', 1.6, 0.62, 0.9, 2.45, { bars: [2, 4] }),
  o('hall-living', 'arch', 'hall', 'w', 3.4, 2.0, 0, 2.55, { b: 'living', arched: true }),
  o('hall-kitchen', 'arch', 'hall', 'e', 3.4, 2.0, 0, 2.55, { b: 'kitchen', arched: true }),
  o('hall-bedroom', 'door', 'hall', 'e', -2.0, 1.05, 0, 2.25, { b: 'bedroom' }),
  o('hall-gallery', 'arch', 'hall', 'n', 0.55, 1.7, 0, 2.6, { b: 'gallery', arched: true, alt: 'window', bars: [4, 5] }),
  o('living-s', 'window', 'living', 's', -6.3, 3.0, 0.55, 2.7, { bars: [6, 4] }),
  o('living-w', 'french', 'living', 'w', 3.0, 1.9, 0, 2.7, { b: 'conservatory', alt: 'window', bars: [4, 5] }),
  o('living-library', 'arch', 'living', 'n', -4.0, 1.5, 0, 2.5, { b: 'library', arched: true }),
  o('kitchen-s', 'window', 'kitchen', 's', 5.0, 2.2, 1.0, 2.7, { bars: [4, 3] }), o('kitchen-s2', 'window', 'kitchen', 's', 8.2, 2.2, 1.0, 2.7, { bars: [4, 3] }),
  o('kitchen-studio', 'arch', 'kitchen', 'e', 3.4, 1.5, 0, 2.5, { b: 'studio', arched: true, alt: 'window', bars: [4, 4] }),
  o('bedroom-e1', 'window', 'bedroom', 'e', -5.0, 1.5, 0.75, 2.6, { bars: [3, 4] }), o('bedroom-e2', 'window', 'bedroom', 'e', -2.5, 1.5, 0.75, 2.6, { bars: [3, 4] }),
  o('bedroom-n', 'window', 'bedroom', 'n', 3.75, 1.0, 0.75, 2.6, { bars: [2, 4] }),
  o('bedroom-bath', 'door', 'bedroom', 'n', 7.9, 1.05, 0, 2.25, { b: 'bathroom' }),
  o('library-n', 'window', 'library', 'n', -6.3, 2.4, 0.55, 2.7, { arched: true, bars: [4, 5] }), o('library-w', 'window', 'library', 'w', -3.8, 1.5, 0.75, 2.7, { bars: [3, 5] }),
  o('cons-s', 'window', 'conservatory', 's', -13.25, 5.5, 0.6, 2.8, { bars: [9, 3] }), o('cons-n', 'window', 'conservatory', 'n', -13.25, 5.5, 0.6, 2.8, { bars: [9, 3] }), o('cons-w', 'window', 'conservatory', 'w', 3.0, 5.4, 0.6, 2.8, { bars: [9, 3] }),
  o('studio-s', 'window', 'studio', 's', 13.6, 3.8, 0.85, 3.2, { bars: [6, 5] }), o('studio-n', 'window', 'studio', 'n', 13.6, 3.8, 0.85, 3.2, { bars: [6, 5] }), o('studio-e', 'window', 'studio', 'e', 3.0, 2.0, 0.85, 3.2, { arched: true, bars: [4, 5] }),
  o('bath-n', 'window', 'bathroom', 'n', 7.0, 1.7, 0.95, 2.6, { arched: true, bars: [4, 4] }), o('bath-e', 'window', 'bathroom', 'e', -9.2, 1.0, 1.1, 2.5, { bars: [2, 3] }),
  o('gallery-n', 'window', 'gallery', 'n', 0, 1.8, 0.6, 3.1, { arched: true, bars: [4, 6] }),
  o('attic-e', 'window', 'attic', 'e', 0, 2.2, 0.6, 2.8, { arched: true, bars: [4, 5] }), o('attic-w', 'window', 'attic', 'w', 0, 1.6, 0.7, 2.6, { arched: true, bars: [4, 4] }),
  o('cellar-e', 'window', 'cellar', 'e', 1.6, 1.0, 1.75, 2.4, { bars: [3, 2] }),
  o('cafe-door', 'front', 'cafe', 's', 126.8, 1.2, 0, 2.6, { arched: true }), o('cafe-s', 'window', 'cafe', 's', 131.2, 4.6, 0.95, 3.1, { bars: [8, 4] }), o('cafe-e1', 'window', 'cafe', 'e', -1.55, 1.3, 1.15, 3.0, { arched: true, bars: [3, 4] }), o('cafe-e2', 'window', 'cafe', 'e', 1.55, 1.3, 1.0, 3.0, { arched: true, bars: [3, 4] }), o('cafe-w', 'window', 'cafe', 'w', 0, 1.7, 1.3, 3.0, { shape: 'moon', bars: [4, 4] }), o('cafe-n', 'window', 'cafe', 'n', 132.35, 1.3, 1.25, 2.85, { bars: [3, 4] }),
  o('tower-door', 'front', 'lighthouse', 's', 160, 1.22, 0, 2.55, { arched: true }), o('tower-e', 'window', 'lighthouse', 'e', 0, 0.8, 2.0, 3.35, { arched: true, bars: [2, 3] }), o('tower-n', 'window', 'lighthouse', 'n', 160, 1.05, 1.04, 2.3, { arched: true, bars: [2, 3] }), o('sable-w', 'window', 'chambers', 'w', 0, 1.5, 0.8, 2.0, { bars: [2, 2] }), o('clock-dial', 'window', 'clockroom', 's', 190, 2.5, 0.92, 3.42, { shape: 'moon', bars: [1, 1] }), o('clock-n', 'window', 'clockroom', 'n', 190, 0.9, 2.55, 3.45, { shape: 'moon', bars: [2, 2] }), o('tower-w', 'window', 'lighthouse', 'w', 0, 1.0, 1.5, 3.0, { arched: true, bars: [2, 3] }),
]
/** Stairs climb north along the hall's west wall. */
export const STAIR = { x0: -2.4, x1: -1.25, z0: -3.1, z1: 1.0, steps: 15, rise: 0.226 }
export const SPOTS = {
  front: { x: 0, z: 5.5, yaw: Math.PI }, door: { x: 0, z: 6.0 }, stairFoot: { x: -1.75, z: 1.55 }, cellarDoor: { x: -0.95, z: -1.7 },
  attic: { x: 57.3, z: 2.3, yaw: Math.PI / 2 }, cellar: { x: -57.7, z: -2.2, yaw: -Math.PI / 2 },
  /** Where you arrive: far enough in for the view to stand back. */ atticIn: { x: 60.2, z: 1.6, yaw: Math.PI / 2 }, cellarIn: { x: -60.6, z: -1.7, yaw: -Math.PI / 2 },
}
/** Not in the house at all: other people's places. */
export const away = (id: string) => id === 'cafe' || theirs(id)
/** Somebody else's home: nothing in it is yours, none of it is saved or decorated. */
export const theirs = (id: string) => id === 'lighthouse' || id === 'clockroom' || id === 'chambers'
/** The rooms of the house itself. */
export const HOUSE = ROOMS.filter(r => !away(r.id))
export const owned = new Set<RoomId>(['hall', 'living', 'kitchen', 'bedroom'])
/** Along-wall unit u and inward normal for each side. Local x runs along the wall, local z points into the room. */
export const SIDES: Record<Side, { yaw: number }> = { n: { yaw: 0 }, s: { yaw: Math.PI }, w: { yaw: Math.PI / 2 }, e: { yaw: -Math.PI / 2 } }
export const sideLen = (r: Room, s: Side) => s === 'n' || s === 's' ? r.x1 - r.x0 : r.z1 - r.z0
export const sideOrigin = (r: Room, s: Side): [number, number] => s === 'n' ? [r.x0, r.z0] : s === 's' ? [r.x1, r.z1] : s === 'w' ? [r.x0, r.z1] : [r.x1, r.z0]
/** World coordinate along the wall -> local u (0..len). */
export const toU = (r: Room, s: Side, c: number) => s === 'n' ? c - r.x0 : s === 's' ? r.x1 - c : s === 'w' ? r.z1 - c : c - r.z0
export const OPP: Record<Side, Side> = { n: 's', s: 'n', e: 'w', w: 'e' }
export interface SideOpening extends Opening { u: number; mode: 'arch' | 'door' | 'window' | 'french' | 'front' | 'garden'; primary: boolean }
/** Openings that exist right now in one wall of a room. */
export function openingsOn(r: Room, s: Side): SideOpening[] {
  const out: SideOpening[] = []
  for (const q of OPENINGS) {
    const prim = q.a === r.id && q.side === s, sec = q.b === r.id && OPP[q.side] === s
    if (!prim && !sec) continue
    const open = !q.b || (owned.has(q.b) && owned.has(q.a))
    if (!open && (!q.alt || sec)) continue
    const mode = open ? q.kind : 'window'
    const alt = !open ? { sill: q.altSill ?? 0.75, head: q.altHead ?? Math.min(q.head, 2.6), shape: q.shapeAlt ?? q.shape } : {}
    out.push({ ...q, ...alt, u: toU(r, s, q.c), mode, primary: prim })
  }
  return out
}
/** The nearest point to x, z that is at least m from the walls. */
export const within = (r: Room, x: number, z: number, m = 0): [number, number] => { if (!r.round) return [Math.max(r.x0 + m, Math.min(r.x1 - m, x)), Math.max(r.z0 + m, Math.min(r.z1 - m, z))]; const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, d = Math.hypot(x - cx, z - cz), k = (r.x1 - r.x0) / 2 - m; return d <= k ? [x, z] : [cx + (x - cx) / d * k, cz + (z - cz) / d * k] }
export const inRoom = (r: Room, x: number, z: number, m = 0) => r.round ? Math.hypot(x - (r.x0 + r.x1) / 2, z - (r.z0 + r.z1) / 2) <= (r.x1 - r.x0) / 2 - m : x >= r.x0 + m && x <= r.x1 - m && z >= r.z0 + m && z <= r.z1 - m
export function roomAt(x: number, z: number, m = 0): Room | null { for (const r of ROOMS) if (owned.has(r.id) && inRoom(r, x, z, m)) return r; return null }
/** Doorway rectangles between owned rooms, for walking and for keeping clear. */
export function passages() {
  return OPENINGS.filter(q => q.b && owned.has(q.b) && owned.has(q.a)).map(q => {
    const r = room(q.a), ns = q.side === 'n' || q.side === 's', line = q.side === 'n' ? r.z0 - WALL : q.side === 's' ? r.z1 + WALL : q.side === 'w' ? r.x0 - WALL : r.x1 + WALL
    return { id: q.id, x: ns ? q.c : line, z: ns ? line : q.c, hx: ns ? (q.gap ?? q.w) / 2 : WALL + 0.02, hz: ns ? WALL + 0.02 : (q.gap ?? q.w) / 2 }
  })
}
let pass: ReturnType<typeof passages> | null = null
export const planChanged = () => { pass = null }
/** Interior floor height, or -Infinity outside the walls. */
export function houseGround(x: number, z: number) {
  if (roomAt(x, z)) return 0
  for (const p of pass ??= passages()) if (Math.abs(x - p.x) <= p.hx && Math.abs(z - p.z) <= p.hz) return 0
  return -Infinity
}
/** Can what is at b be used from a: the same room, or a straight line through an open doorway. What hangs on a wall, or stands in its thickness, belongs to the room it is nearest to. */
export function inReach(ax: number, az: number, bx: number, bz: number) {
  if (houseGround(ax, az) < 0) return true // not standing in a room at all: nothing to go by
  if (houseGround(bx, bz) < 0) { let best = 0.7, x = bx, z = bz; for (const r of ROOMS) { if (!owned.has(r.id)) continue; const [qx, qz] = within(r, bx, bz, 0.03), d = Math.hypot(qx - bx, qz - bz); if (d < best) { best = d; x = qx; z = qz } } if (best === 0.7) return true; bx = x; bz = z }
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.05); for (let i = 1; i < n; i++) if (houseGround(ax + (bx - ax) * i / n, az + (bz - az) * i / n) < 0) return false
  return true
}
export const ZONES: Record<ZoneId, { x0: number; x1: number; z0: number; z1: number; h: number }> = {
  main: { x0: -16.8, x1: 17, z0: -11.8, z1: 11.4, h: 6.6 }, attic: { x0: 55.5, x1: 65.1, z0: -3.9, z1: 3.9, h: 4.25 }, cellar: { x0: -65.5, x1: -56.1, z0: -3.7, z1: 3.7, h: 3.5 }, cafe: { x0: 124.7, x1: 135.3, z0: -4, z1: 4, h: 3.9 }, lighthouse: { x0: 156.4, x1: 163.6, z0: -3.6, z1: 3.6, h: 4.8 }, clockroom: { x0: 186.5, x1: 193.5, z0: -3.6, z1: 3.6, h: 4.9 }, chambers: { x0: 216.7, x1: 223.3, z0: -3.2, z1: 3.2, h: 4.1 },
}
