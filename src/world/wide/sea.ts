/** The water of the outer lands: one sheet at sea level that rises and falls with the tide, and one for the streams and pools that lie higher. */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { curve, smooth, type V2 } from '../maths.ts'
import { WIDE_HALF } from '../lands.ts'
import { chalkAt, chalkEnds, shoreZ, STREAMS } from './plan.ts'
import { streamLevel, tide, tideFelt, wideHeight } from './ground.ts'

const inValley = (x: number, z: number) => Math.abs(x) < 256 && Math.abs(z) < 256
const courses = STREAMS.map(s => { const c = curve(s.pts, 6), X = c.map(p => p[0]), Z = c.map(p => p[1]), m = s.w + 12; return { s, c, b: [Math.min(...X) - m, Math.max(...X) + m, Math.min(...Z) - m, Math.max(...Z) + m] } })
/** Which way the water runs at a place, and how fast. */
function current(x: number, z: number, o: number[]) {
  let best = 1e9, bx = 0, bz = 0, w = 1, fall = 0
  for (const { s, c, b } of courses) if (x > b[0] && x < b[1] && z > b[2] && z < b[3]) for (let i = 1; i < c.length; i++) { const d = (c[i][0] - x) ** 2 + (c[i][1] - z) ** 2; if (d < best) { best = d; bx = c[i][0] - c[i - 1][0]; bz = c[i][1] - c[i - 1][1]; w = s.w; fall = s.from - s.to } }
  const l = Math.hypot(bx, bz) || 1, v = smooth(w + 5, w * 0.6, Math.sqrt(best)) * (fall > 0 ? 1.5 : 0.55); o[0] = bx / l * v; o[1] = bz / l * v
}
const c2: [number, number] = [0, 0]
/** 0..1: the sea is milky with chalk for some way before the white cliffs. */
const milk = (x: number, z: number) => { chalkAt(x, z, c2, 90); return c2[0] < 0 ? 0 : smooth(84, 6, c2[0]) * chalkEnds(c2[1]) }
/** 0..1: how open the water lies to the swell. Behind a bar or an island, and up a creek, it hardly breaks. */
const open = (x: number, z: number) => { let o = 0; for (const [a, b] of [[0, 1], [0.6, 0.8], [-0.6, 0.8]]) { let top = -9; for (let d = 8; d <= 88; d += 8) top = Math.max(top, wideHeight(Math.min(WIDE_HALF, Math.max(-WIDE_HALF, x + a * d)), Math.min(WIDE_HALF, z + b * d))); o += smooth(0.5, -0.7, top) / 3 } return 0.12 + 0.88 * o }
/** aFlow: the current, 1 where banks and not open sky are mirrored (below 0: chalk in the water), how far the swell is felt. aTide: how far the tide is, which also comes where no swell does. */
export function wideWaterMeshes(ctx: Ctx, material: (kind: 'sea' | 'stream') => THREE.Material) {
  const T = 128, out: THREE.Mesh[] = [], o = [0, 0], scene = ctx.spaces.world.scene
  const build = (name: string, step: number, mat: THREE.Material, level: (x: number, z: number) => number, x0: number, z0: number, size: number, flow: boolean) => {
    const n = size / step, P: number[] = [], A: number[] = [], D: number[] = [], I: number[] = [], id = new Map<number, number>()
    const wet = (x: number, z: number) => { for (let j = 0; j <= 2; j++) for (let i = 0; i <= 2; i++) { const X = x + i * step / 2, Z = z + j * step / 2, l = level(X, Z); if (l > wideHeight(X, Z) - 0.12) return true } return false }
    const at = (i: number, j: number) => { const k = j * (n + 1) + i; let v = id.get(k); if (v === undefined) {
      const x = x0 + i * step, z = z0 + j * step; let l = level(x, z); if (Number.isNaN(l)) { let s = 0, w = 0; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]]) { const q = level(x + a * step, z + b * step); if (!Number.isNaN(q)) { s += q; w++ } } l = w ? s / w : 0 }
      v = P.length / 3; id.set(k, v); P.push(x, l, z); const south = z - shoreZ(x), felt = flow ? 0 : tideFelt(x, z); o[0] = o[1] = 0; if (flow || south < 0) current(x, z, o); A.push(o[0], o[1], flow || south < -30 ? 1 : -milk(x, z), flow || !felt ? 0 : felt * open(x, z)); D.push(felt) } return v }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = x0 + i * step, z = z0 + j * step; if (inValley(x + step / 2, z + step / 2) || !wet(x, z)) continue; const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1); I.push(a, c, b, b, c, d) }
    if (!I.length) return
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aFlow', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aTide', new THREE.Float32BufferAttribute(D, 1)); g.setIndex(I); add(g, mat, name)
  }
  const add = (g: THREE.BufferGeometry, mat: THREE.Material, name: string) => { g.computeBoundingSphere(); g.boundingSphere!.radius += 2; const m = new THREE.Mesh(g, mat); m.name = name; m.renderOrder = -100; m.userData.noReflect = true; m.userData.lod = false; m.matrixAutoUpdate = false; scene.add(m); out.push(m) }
  const sea = material('sea'), stream = material('stream')
  for (let z = -WIDE_HALF; z < WIDE_HALF; z += T) for (let x = -WIDE_HALF; x < WIDE_HALF; x += T) {
    if (z >= 128) build('water sea', 4, sea, (X, Z) => Z > 200 ? 0 : -1e9, x, z, T, false)
    build('water stream', 2, stream, streamLevel, x, z, T, true)
  }
  // on to the horizon
  { const P: number[] = [], A: number[] = [], D: number[] = [], I: number[] = [], M = WIDE_HALF, xs = [-4600, -2700, -1600, -1100, -M, -M / 2, 0, M / 2, M, 1100, 1600, 2700, 4600], zs = [M - 72, M, 950, 1300, 2100, 3400, 5400]
    for (const z of zs) for (const x of xs) { P.push(x, 0, z); A.push(0, 0, 0, 1); D.push(1) }
    const w = xs.length; for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < w - 1; i++) { if (j === 0 && xs[i] >= -M && xs[i + 1] <= M) continue; const a = j * w + i; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aFlow', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aTide', new THREE.Float32BufferAttribute(D, 1)); g.setIndex(I); add(g, sea, 'water sea far') }
  return out
}
export const uTide = { get value() { return tide.level }, set value(_v: number) { } }
export type { V2 }
