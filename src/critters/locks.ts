import * as THREE from 'three'
import { rng } from '../world/layout.ts'

/** Six rows of a tapering strip: x across (-1..1), y from root to tip. The last row is a single point. */
const ROWS = [0, 0.3, 0.58, 0.82, 1]
/**
 * Locks of hair laid over the shell coat, all one instanced draw. Each grows from a point on the skin along the lie of the
 * hair, and they gather where a real coat is long: tail, cheeks, ruff, elbows, back of the head. Shuffled, so that drawing only the
 * first so many thins them evenly.
 */
export function growLocks(g: THREE.BufferGeometry, bones: readonly string[], count: number) {
  const p = g.attributes.position, n = g.attributes.normal, fu = g.attributes.aFur, mk = g.attributes.aMask, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, ix = g.index!, r = rng(31)
  const A = new THREE.Vector3(), D = new THREE.Vector3(), E = new THREE.Vector3(), cdf: number[] = []; let sum = 0
  const want = (i: number) => {
    const bone = bones[si.getX(i)], len = fu.getW(i), z = p.getZ(i), head = mk.getW(i)
    if (bone.startsWith('hand')) return len > 0.002 ? 1.7 : 0 // paws are small, and the nearest thing to the lens: thick with short hair
    const w = bone.startsWith('tail') ? 2.6 : /ear|tip|hand|foot/.test(bone) ? 0 : bone === 'head' ? Math.min(1, Math.max(0, -z / 0.05)) : /fore|shin/.test(bone) ? 0.6 : bone === 'chest' ? (z > 0 ? 0 : 0.7) : z < 0 ? 0.95 : 0.7
    return w * Math.max(0, Math.min(1, (len - 0.009) / 0.016)) * (head > 0.5 && len < 0.014 ? 0 : 1)
  }
  for (let t = 0; t < ix.count; t += 3) {
    const [a, b, c] = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)]
    A.fromBufferAttribute(p, a); D.fromBufferAttribute(p, b).sub(A); E.fromBufferAttribute(p, c).sub(A); sum += D.cross(E).length() * (want(a) + want(b) + want(c)) / 3; cdf.push(sum)
  }
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), fur = new Float32Array(count * 4), msk = new Float32Array(count * 4), sI = new Uint16Array(count * 4), sW = new Float32Array(count * 4), rnd = new Float32Array(count * 4)
  for (let k = 0; k < count; k++) {
    const q = r() * sum; let lo = 0, hi = cdf.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cdf[m] < q) lo = m + 1; else hi = m }
    const v = [ix.getX(lo * 3), ix.getX(lo * 3 + 1), ix.getX(lo * 3 + 2)]; let a = r(), b = r(); if (a + b > 1) { a = 1 - a; b = 1 - b } const w = [1 - a - b, a, b]
    const mix = (o: Float32Array, at: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, s: number) => { for (let c = 0; c < s; c++) o[k * s + c] = w[0] * at.getComponent(v[0], c) + w[1] * at.getComponent(v[1], c) + w[2] * at.getComponent(v[2], c) }
    mix(pos, p, 3); mix(nor, n, 3); mix(fur, fu, 4); mix(msk, mk, 4)
    const near = v[w.indexOf(Math.max(...w))]; for (let c = 0; c < 4; c++) { sI[k * 4 + c] = si.getComponent(near, c); sW[k * 4 + c] = sw.getComponent(near, c) }
    // trimmed round the face and over the crown, let go at the cheeks and down the back
    const bn = bones[sI[k * 4]], X = Math.abs(pos[k * 3]), Z = pos[k * 3 + 2], cheek = Math.min(1, Math.max(0, (X - 0.17) / 0.07)) * (pos[k * 3 + 1] < 0.83 ? 1 : 0.35)
    fur[k * 4 + 3] *= bn === 'head' ? (Z > 0.03 ? 0.4 + 0.26 * cheek : 0.62) : bn.startsWith('tail') ? 0.78 : bn.startsWith('hand') ? 0.72 : /arm|fore|thigh|shin|leg/.test(bn) ? 0.5 : bn === 'chest' && Z > 0 ? 0.8 : 0.58
    rnd.set([r(), r(), r(), r()], k * 4)
  }
  // tails first, so a coat drawn with fewer locks still has a full brush
  const ord = Array.from({ length: count }, (_, k) => [r() * (bones[sI[k * 4]].startsWith('tail') ? 0.4 : 1), k]).sort((a, b) => a[0] - b[0])
  for (const [o, n] of [[pos, 3], [nor, 3], [fur, 4], [msk, 4], [sI, 4], [sW, 4], [rnd, 4]] as [Float32Array, number][]) { const c = o.slice(); ord.forEach(([, k], j) => { for (let q = 0; q < n; q++) o[j * n + q] = c[k * n + q] }) }
  const strip: number[] = [], idx: number[] = []; ROWS.forEach((v, j) => { if (j < ROWS.length - 1) strip.push(-1, v, 1, v); else strip.push(0, 1) })
  for (let j = 0; j < ROWS.length - 2; j++) idx.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2); idx.push(6, 7, 8)
  const o = new THREE.InstancedBufferGeometry(), I = (name: string, a: Float32Array | Uint16Array, s: number) => o.setAttribute(name, new THREE.InstancedBufferAttribute(a, s))
  o.setIndex(idx); o.setAttribute('aStrip', new THREE.Float32BufferAttribute(strip, 2)); I('position', pos, 3); I('normal', nor, 3); I('aFur', fur, 4); I('aMask', msk, 4); I('skinIndex', sI, 4); I('skinWeight', sW, 4); I('aRnd', rnd, 4)
  o.instanceCount = count; return o
}
export const LOCK_TRIS = 7
