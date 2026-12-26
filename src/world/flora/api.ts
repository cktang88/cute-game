/** Public face of the flora stream. Safe to call at any time after import; the forest is computed once and never changes. */
import { hex } from './geo.ts'
import { runDist } from './runs.ts'
import { WIDE, WIDE_HALF, WIDE_SIZE } from '../lands.ts'
import { theStand, type Tree } from './place.ts'
import { SPEC, poise, stretch, type Kind } from './trees.ts'
export type { Kind, Tree }
export interface TreeInfo { x: number; y: number; z: number; kind: Kind; /** metres */ height: number; /** trunk radius at chest height */ trunk: number; /** height where the crown starts */ crown: number }
let list: TreeInfo[] | null = null
export const _relist = () => { list = null }
/** Every tree inside the playable valley (not the pines on the mountain walls). */
export function treeList(): TreeInfo[] {
  return list ??= theStand().trees.filter(t => !t.rim && !t.gone).map(t => ({ x: t.x, y: t.y, z: t.z, kind: t.kind, height: t.height * stretch(poise(t.kind, t.x, t.z).tall), trunk: SPEC[t.kind].trunk * t.s, crown: SPEC[t.kind].h * SPEC[t.kind].clear * t.s * stretch(poise(t.kind, t.x, t.z).tall) }))
}
/** Trees that make sense to shake: grown, but not giants. Shake one with shakeTree. */
export const shakeables = () => treeList().filter(t => t.kind !== 'elder' && t.kind !== 'pine' && t.height > 4)
type Shake = (x: number, z: number) => void
let shaker: Shake = () => {}
export const _setShaker = (f: Shake) => { shaker = f }
/** Bursts a few leaves or petals out of the tree at x,z. */
export const shakeTree: Shake = (x, z) => shaker(x, z)

/** Real plants for the other streams, instead of painted cards: they sway, shrink near the lens and have close-up petals. Call during setup.
 *  tint multiplies the colour (lupin is violet; [1.75, 0.95, 0.98] makes it pink, [1.7, 1.6, 1.1] near white). y defaults to the ground. */
export type GuestKind = 'lupin' | 'foxglove' | 'daisy' | 'poppy' | 'buttercup' | 'cornflower' | 'bluebell' | 'umbel' | 'fern0' | 'fern1' | 'fern2' | 'fern3' | 'strap' | 'broad0' | 'seedA' | 'trail' | 'reeds' | 'capspot' | 'capplain' | 'capglow'
export const _guests = new Map<GuestKind, number[]>()
export function plantGuest(kind: GuestKind, x: number, z: number, scale = 0.8, tint: readonly [number, number, number] = [1, 1, 1], y?: number) { let l = _guests.get(kind); if (!l) _guests.set(kind, l = []); l.push(x, y ?? NaN, z, scale, ...tint) }

/** One mushroom s metres tall that can be picked, in the look and size of explore's toadstool(). World x and z; y defaults to the ground. Call during setup. */
export function plantMushroom(x: number, z: number, s: number, cap = '#c7402f', o: { spots?: boolean; glow?: string; y?: number } = {}) { const c = hex(cap); plantGuest(o.glow ? 'capglow' : o.spots === false ? 'capplain' : 'capspot', x, z, s, [c[0] * 0.72, c[1] * 0.72, c[2] * 0.72], o.y) }
/** What the player could pick here, and picking it; see picks.ts. */
export { dressPlant, pickable, takePlant, type PickKind, type PlantSpot, type RareLook } from './picks.ts'

// ---- clearing: a half-metre mask of ground where nothing small may grow
const N = 1024
export const clearMask = new Uint8Array(N * N).fill(255)
/** Lawns where people stand among furniture: clearing them leaves short turf (128) instead of bare ground. x0, z0, x1, z1 */
const TRIM = [[89, 111, 97, 118]]
/** The same for the outer lands, one metre a texel. */
export const wideMask = new Uint8Array(WIDE ? WIDE_SIZE * WIDE_SIZE : 0).fill(255)
const trimmed = (x: number, z: number) => TRIM.some(t => x > t[0] && z > t[1] && x < t[2] && z < t[3])
/** Where many sledges ran the turf is worn short, not gone. */
const worn = (x: number, z: number) => runDist(x, z) < 3
let version = 0
export const clearVersion = () => version
/** Every change beyond the valley, in order: x, z, reach, and 1 when the ground grows back. */
export const wideTouches: number[] = []
function stamp(x: number, z: number, r: number, v: number, square: boolean) {
  const i0 = Math.max(0, Math.round((x - r + 256) * 2)), i1 = Math.min(N - 1, Math.round((x + r + 256) * 2 - 1)), j0 = Math.max(0, Math.round((z - r + 256) * 2)), j1 = Math.min(N - 1, Math.round((z + r + 256) * 2 - 1))
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (square || ((i + 0.5) / 2 - 256 - x) ** 2 + ((j + 0.5) / 2 - 256 - z) ** 2 < r * r) clearMask[j * N + i] = v === 0 && trimmed((i + 0.5) / 2 - 256, (j + 0.5) / 2 - 256) ? 128 : v
  if (WIDE && Math.max(Math.abs(x), Math.abs(z)) + r > 255) { wideTouches.push(x, z, r, v ? 1 : 0); const M = WIDE_SIZE, H = WIDE_HALF, R = Math.max(r, 0.5), at = (v: number) => Math.min(M - 1, Math.max(0, Math.floor(v + H)))
    for (let j = at(z - R); j <= at(z + R); j++) for (let i = at(x - R); i <= at(x + R); i++) if (square || (i + 0.5 - H - x) ** 2 + (j + 0.5 - H - z) ** 2 < R * R) wideMask[j * M + i] = v === 0 && worn(i + 0.5 - H, j + 0.5 - H) ? 128 : v }
  version++
}
/** Remove grass, flowers and litter from a patch (tilled soil, a placed bench). Cheap; takes effect next frame. Trees stay. */
export const clearGround = (x: number, z: number, r: number, square = false) => stamp(x, z, r, 0, square)
/** Let it grow back. */
export const restoreGround = (x: number, z: number, r: number, square = false) => stamp(x, z, r, 255, square)
export const isClear = (x: number, z: number) => WIDE && Math.max(Math.abs(x), Math.abs(z)) > 255 ? wideMask[Math.min(WIDE_SIZE - 1, Math.max(0, Math.floor(z + WIDE_HALF))) * WIDE_SIZE + Math.min(WIDE_SIZE - 1, Math.max(0, Math.floor(x + WIDE_HALF)))] < 200 : clearMask[Math.min(N - 1, Math.max(0, Math.floor((z + 256) * 2))) * N + Math.min(N - 1, Math.max(0, Math.floor((x + 256) * 2)))] < 200

let stands: ((x: number, z: number, r?: number) => boolean) | null = null
export const _stands = (f: typeof stands) => { stands = f }
/** Do all of an outer land's giants within r metres of here stand yet? A pass can keep its gate shut until they do. Always true without ?wide. */
export const forestStands = (x: number, z: number, r = 120) => !WIDE || !!stands?.(x, z, r)
