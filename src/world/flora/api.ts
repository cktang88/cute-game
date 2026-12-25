/** Public face of the flora stream. Safe to call at any time after import; the forest is computed once and never changes. */
import { theStand, type Tree } from './place.ts'
import { SPEC, poise, stretch, type Kind } from './trees.ts'
export type { Kind, Tree }
export interface TreeInfo { x: number; y: number; z: number; kind: Kind; /** metres */ height: number; /** trunk radius at chest height */ trunk: number; /** height where the crown starts */ crown: number }
let list: TreeInfo[] | null = null
/** Every tree inside the playable valley (not the pines on the mountain walls). */
export function treeList(): TreeInfo[] {
  return list ??= theStand().trees.filter(t => !t.rim).map(t => ({ x: t.x, y: t.y, z: t.z, kind: t.kind, height: t.height * stretch(poise(t.kind, t.x, t.z).tall), trunk: SPEC[t.kind].trunk * t.s, crown: SPEC[t.kind].h * SPEC[t.kind].clear * t.s * stretch(poise(t.kind, t.x, t.z).tall) }))
}
/** Trees that make sense to shake: grown, but not giants. Shake one with shakeTree. */
export const shakeables = () => treeList().filter(t => t.kind !== 'elder' && t.kind !== 'pine' && t.height > 4)
type Shake = (x: number, z: number) => void
let shaker: Shake = () => {}
export const _setShaker = (f: Shake) => { shaker = f }
/** Bursts a few leaves or petals out of the tree at x,z. */
export const shakeTree: Shake = (x, z) => shaker(x, z)

// ---- clearing: a half-metre mask of ground where nothing small may grow
const N = 1024
export const clearMask = new Uint8Array(N * N).fill(255)
let version = 0
export const clearVersion = () => version
function stamp(x: number, z: number, r: number, v: number, square: boolean) {
  const i0 = Math.max(0, Math.round((x - r + 256) * 2)), i1 = Math.min(N - 1, Math.round((x + r + 256) * 2 - 1)), j0 = Math.max(0, Math.round((z - r + 256) * 2)), j1 = Math.min(N - 1, Math.round((z + r + 256) * 2 - 1))
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (square || ((i + 0.5) / 2 - 256 - x) ** 2 + ((j + 0.5) / 2 - 256 - z) ** 2 < r * r) clearMask[j * N + i] = v
  version++
}
/** Remove grass, flowers and litter from a patch (tilled soil, a placed bench). Cheap; takes effect next frame. Trees stay. */
export const clearGround = (x: number, z: number, r: number, square = false) => stamp(x, z, r, 0, square)
/** Let it grow back. */
export const restoreGround = (x: number, z: number, r: number, square = false) => stamp(x, z, r, 255, square)
export const isClear = (x: number, z: number) => clearMask[Math.min(N - 1, Math.max(0, Math.floor((z + 256) * 2))) * N + Math.min(N - 1, Math.max(0, Math.floor((x + 256) * 2)))] === 0
