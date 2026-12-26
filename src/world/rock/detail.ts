/** Build the index ranges and bounds where we carve the stone. Only the buffers
 * and small draw metadata need to cross from the worker to the renderer. */
import * as THREE from 'three'
import { clamp, lerp } from '../maths.ts'
import { type Mesh, mesh } from './solid.ts'
import { type Block, type Turf, blades, skinSlowly, turf } from './stack.ts'

/** The same metre grid and interpolation as layout.heightAt. Importing layout
 * in a worker would generate the entire world again. */
export function valleyGround(heights: Readonly<Float32Array>) {
  const grid = Math.sqrt(heights.length), half = (grid - 1) / 2
  return (x: number, z: number) => {
    // Future cliffs outside the valley need the main thread's wide terrain.
    if (Math.abs(x) >= half || Math.abs(z) >= half) throw new RangeError('outside valley')
    const fx = clamp(x + half, 0, grid - 1.001), fz = clamp(z + half, 0, grid - 1.001)
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * grid + i
    return lerp(lerp(heights[k], heights[k + 1], u), lerp(heights[k + grid], heights[k + grid + 1], u), v)
  }
}

export interface Packed {
  P: Float32Array; N: Float32Array; S: Float32Array; I: Uint32Array
  from: number[]; count: number[]; box: THREE.Box3; sphere: THREE.Sphere
}
export function pack(parts: (Mesh | Packed)[]): Packed {
  const from: number[] = [], count: number[] = []
  const sum = (k: keyof Mesh) => parts.reduce((n, m) => n + m[k].length, 0)
  const P = new Float32Array(sum('P')), N = new Float32Array(sum('N')), S = new Float32Array(sum('S')), I = new Uint32Array(sum('I'))
  let v = 0, i = 0
  for (const m of parts) {
    from.push(i); count.push(m.I.length)
    P.set(m.P, v * 3); N.set(m.N, v * 3); S.set(m.S, v * 4)
    for (const k of m.I) I[i++] = k + v
    v += m.P.length / 3
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(P, 3))
  g.computeBoundingBox(); g.computeBoundingSphere()
  return { P, N, S, I, from, count, box: g.boundingBox!, sphere: g.boundingSphere! }
}

export interface Tile {
  indices: number[]; low: boolean; far: Packed
  cover?: { coarse: Packed; blade: number; seed: number }
}
export interface Detail { stone: Packed; sod?: Packed; tufts?: Packed }
export function* refine(blocks: Block[], { indices, low, far, cover }: Tile, ground: (x: number, z: number) => number): Generator<void, Detail> {
  const only = new Set(indices.map(i => blocks[i])), middle = mesh()
  yield* skinSlowly(blocks, 1, ground, middle, only)
  if (low) return { stone: pack([middle, far]) }
  const near = mesh()
  yield* skinSlowly(blocks, 0, ground, near, only)
  const result: Detail = { stone: pack([near, middle, far]) }
  if (!cover) return result
  const fine: Turf = { ...mesh(), roots: [] }
  for (const block of only) {
    yield
    const part = turf(blocks, 0, ground, new Set([block])), n = fine.P.length / 3
    for (const v of part.P) fine.P.push(v)
    for (const v of part.N) fine.N.push(v)
    for (const v of part.S) fine.S.push(v)
    for (const v of part.I) fine.I.push(v + n)
    fine.roots.push(...part.roots)
  }
  yield
  result.sod = pack([fine, cover.coarse])
  if (cover.blade) {
    yield
    const thin = fine.roots.filter((_, k) => k % 2 === 0)
    result.tufts = pack([blades(fine.roots, 7, cover.blade, cover.seed), blades(thin, 4, cover.blade * 1.25, cover.seed)])
  }
  return result
}
