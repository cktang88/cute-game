/** Public face of the flora stream. Safe to call at any time after import; the forest is computed once and never changes. */
import { theStand, type Tree } from './place.ts'
import { SPEC, type Kind } from './trees.ts'
export type { Kind, Tree }
export interface TreeInfo { x: number; y: number; z: number; kind: Kind; /** metres */ height: number; /** trunk radius at chest height */ trunk: number; /** height where the crown starts */ crown: number }
let list: TreeInfo[] | null = null
/** Every tree inside the playable valley (not the pines on the mountain walls). */
export function treeList(): TreeInfo[] {
  return list ??= theStand().trees.filter(t => !t.rim).map(t => ({ x: t.x, y: t.y, z: t.z, kind: t.kind, height: t.height, trunk: SPEC[t.kind].trunk * t.s, crown: SPEC[t.kind].h * SPEC[t.kind].clear * t.s }))
}
/** Trees that make sense to shake: grown, but not giants. Shake one with shakeTree. */
export const shakeables = () => treeList().filter(t => t.kind !== 'elder' && t.kind !== 'pine' && t.height > 4)
type Shake = (x: number, z: number) => void
let shaker: Shake = () => {}
export const _setShaker = (f: Shake) => { shaker = f }
/** Bursts a few leaves or petals out of the tree at x,z. */
export const shakeTree: Shake = (x, z) => shaker(x, z)
