/** Real flowers for the last three metres: cupped, five notched petals, a dark throat and a few stamens. Beyond that a blossom tree is painted cards.
 *  One small pool of clusters follows the camera; the cards shrink away (material.ts) where these swell up. */
import * as THREE from 'three'
import type { Quality } from '../../core/types.ts'
import { rng } from '../layout.ts'
import { Builder, MODE, hex, mix3, norm, type V } from './geo.ts'
import { Bag, STRIDE, onCull } from './scatter.ts'
import { floraMaterial } from './material.ts'
/** A tree in flower: its leaf level and the numbers its instance was planted with. */
export interface Bearer { geo: THREE.BufferGeometry; x: number; y: number; z: number; s: number; yaw: number; /** height stretch */ tall: number; tip: number; seed: number; tint: readonly [number, number, number] }
/** Anything that plants blossom trees adds a source; it reports the trees whose foot is within r of the camera. */
export const bearers: ((e: THREE.Vector3, r: number, found: (b: Bearer) => void) => void)[] = []
const REACH = 3.3, SLACK = 0.9, frac = (v: number) => v - Math.floor(v)
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const PALE = hex('#ffe8ea'), ROSE = hex('#f49ab4'), THROAT = hex('#b02452'), GOLD = hex('#f2c04a'), STALK = hex('#8a6a45')
function flower(b: Builder, at: V, up: V, R: number, r: () => number, rich: boolean) {
  const X = norm(cross(Math.abs(up[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], up)), Y = cross(up, X), a0 = r() * 6.283, cup = 0.5 + 0.35 * r()
  const P = (a: number, d: number, h: number): V => { const c = Math.cos(a) * d, s = Math.sin(a) * d; return [at[0] + (X[0] * c + Y[0] * s + up[0] * h) * R, at[1] + (X[1] * c + Y[1] * s + up[1] * h) * R, at[2] + (X[2] * c + Y[2] * s + up[2] * h) * R] }
  // distance out, half width as an angle, height of the midline, how much the edges curl up
  const rows = rich ? [[0.07, 0.3, 0, 0], [0.4, 0.5, 0.1, 0.06], [0.78, 0.55, 0.3, 0.12], [1, 0.27, 0.46, 0.05]] : [[0.07, 0.3, 0, 0], [0.62, 0.56, 0.2, 0.1], [1, 0.27, 0.45, 0.05]]
  for (let k = 0; k < 5; k++) { const a = a0 + k / 5 * 6.283 + (r() - 0.5) * 0.12, big = 0.92 + 0.16 * r(), dip = (r() - 0.5) * 0.12, tone = 0.94 + 0.1 * r(), id: number[] = []
    rows.forEach(([d, w, h, curl], j) => { const last = j === rows.length - 1, c0 = d < 0.1 ? THROAT : mix3(ROSE, PALE, Math.min(1, (d - 0.25) * 1.5)), c: V = [c0[0] * tone, c0[1] * tone, c0[2] * tone]
      for (const e of [-1, 0, 1]) { const D = d * big * (last && !e ? 0.86 : 1), H = (h + (e ? curl : 0)) * cup * 1.5 + dip * d, p = P(a + e * w, D, H), t = norm([up[0] - (Math.cos(a) * X[0] + Math.sin(a) * Y[0]) * cup * d + e * 0.18 * (Math.sin(a) * X[0] - Math.cos(a) * Y[0]), up[1] - (Math.cos(a) * X[1] + Math.sin(a) * Y[1]) * cup * d + e * 0.18 * (Math.sin(a) * X[1] - Math.cos(a) * Y[1]), up[2] - (Math.cos(a) * X[2] + Math.sin(a) * Y[2]) * cup * d + e * 0.18 * (Math.sin(a) * X[2] - Math.cos(a) * Y[2])])
        id.push(b.v(p, { n: t, c, ao: 0.55 + 0.45 * d, uv: [2.5 + e * 0.45, d], mode: MODE.petal, flutter: 0.004 * d })) } })
    for (let j = 0; j < rows.length - 1; j++) for (let e = 0; e < 2; e++) { const q = j * 3 + e; b.quad(id[q], id[q + 1], id[q + 4], id[q + 3]) } }
  for (let k = 0, n = rich ? 5 : 3; k < n; k++) { const a = a0 + k / n * 6.283 + r() * 0.5, d = 0.2 + 0.16 * r(), h = 0.42 + 0.16 * r(), foot = P(a, 0.03, 0.02), w = 0.13, t = 0.055, put = (p: V, c: V) => b.v(p, { n: up, c, uv: [0.5, 0.5], mode: MODE.petal })
    b.tri(put(P(a - w, d, h), ROSE), put(P(a + w, d, h), ROSE), put(foot, THROAT))
    b.quad(put(P(a - 0.3, d - t, h), GOLD), put(P(a + 0.3, d - t, h), GOLD), put(P(a + 0.24, d + t, h + 0.05), GOLD), put(P(a - 0.24, d + t, h + 0.05), GOLD)) }
}
/** An umbel: flowers on short stalks looking every way, so turning it about the vertical is all the variety it needs. */
function umbel(rich: boolean): THREE.BufferGeometry {
  const b = new Builder(), r = rng(77), n = rich ? 6 : 5
  for (let i = 0; i < n; i++) { const y = 0.8 - 1.45 * (i + 0.5) / n, a = i * 2.4 + r() * 0.5, m = Math.sqrt(1 - y * y), up: V = [Math.cos(a) * m, y, Math.sin(a) * m], L = 0.07 + 0.045 * r(), at: V = [up[0] * L, up[1] * L, up[2] * L], side = norm(cross(up, [0.3, 1, 0.2])), f = (p: V, k: number) => b.v([p[0] + side[0] * k, p[1] + side[1] * k, p[2] + side[2] * k], { n: up, c: STALK, mode: MODE.petal })
    b.tri(f([0, 0, 0], -0.004), f([0, 0, 0], 0.004), f(at, 0)); flower(b, at, norm([up[0] + (r() - 0.5) * 0.4, up[1] + (r() - 0.5) * 0.4, up[2] + (r() - 0.5) * 0.4]), 0.042 + 0.014 * r(), r, rich) }
  return b.build()
}
/** Where the painted sprays of a level sit: position, openness. */
const spots = new WeakMap<THREE.BufferGeometry, Float32Array>()
function spotsOf(g: THREE.BufferGeometry): Float32Array { let s = spots.get(g); if (s) return s
  const P = g.attributes.position.array, K = g.attributes.aCorner.array, D = g.attributes.aData.array, C = g.attributes.aCol.array, out: number[] = []
  for (let i = 0; i < P.length / 3; i++) if (D[i * 4 + 3] > 4.9 && D[i * 4 + 3] < 5.99 && K[i * 3 + 2] === 1) { out.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], C[i * 4 + 3]); i += 3 }
  spots.set(g, s = new Float32Array(out)); return s }
export function createBlossoms(scene: THREE.Scene, quality: Quality) {
  const rich = quality === 'high', MAX = rich ? 420 : 200, bag = new Bag(), src = umbel(rich), geo = new THREE.InstancedBufferGeometry(), size = quality === 'low' ? 1.5 : 1.15
  for (const k in src.attributes) geo.setAttribute(k, src.attributes[k]); geo.setIndex(src.index)
  const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(MAX * STRIDE), STRIDE); buf.setUsage(THREE.DynamicDrawUsage)
  geo.setAttribute('iPos', new THREE.InterleavedBufferAttribute(buf, 4, 0)); geo.setAttribute('iRot', new THREE.InterleavedBufferAttribute(buf, 4, 4)); geo.instanceCount = 0
  const mesh = new THREE.Mesh(geo, floraMaterial([-1, 0, 1e5, 2e5], 5e-4)); mesh.name = 'flora:blossom'; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.visible = false; mesh.receiveShadow = true; mesh.userData.noReflect = true; scene.add(mesh)
  onCull((planes, e) => { bag.a.length = 0; const R = REACH + SLACK
    const found = (b: Bearer) => { const A = spotsOf(b.geo), c = Math.cos(b.yaw), s = Math.sin(b.yaw), w = 0.86 + 0.28 * frac(b.seed * 5.31), lx = b.tip * Math.cos(b.seed * 40), lz = b.tip * Math.sin(b.seed * 40)
      for (let i = 0; i < A.length && bag.n < MAX; i += 4) { const px = A[i] * w, py = A[i + 1] * b.tall * b.s, pz = A[i + 2] * w, x = b.x + (c * px + s * pz) * b.s + lx * py, y = b.y + py, z = b.z + (c * pz - s * px) * b.s + lz * py
        if ((x - e.x) ** 2 + (y - e.y) ** 2 + (z - e.z) ** 2 > R * R) continue
        let off = false; for (let k = 0; k < 4; k++) { const p = planes[k], n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < -1) { off = true; break } } if (off) continue
        const h = frac(A[i] * 37.7 + A[i + 2] * 91.3), o = 0.72 + 0.4 * Math.min(1, A[i + 3] * 1.4), t = b.tint
        bag.add(x, y, z, size * (0.85 + 0.35 * h), h * 6.2, [t[0] * o * 1.18, t[1] * o * (0.84 + 0.1 * h), t[2] * o * 0.92], 0, h) } }
    for (const f of bearers) f(e, 9, found)
    const n = bag.n; geo.instanceCount = n; mesh.visible = n > 0; if (n) { (buf.array as Float32Array).set(bag.a); buf.clearUpdateRanges(); buf.addUpdateRange(0, n * STRIDE); buf.needsUpdate = true } })
}
