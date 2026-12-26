/** The real piece on a real animal: the same model as on the bench, made light, and fitted to whoever has it on by measuring them. */
import * as THREE from 'three'
import type { CritterLook } from '../../core/types.ts'
import { adorn, jewelsOf } from '../../critters/index.ts'
import { BONE_OF, env } from '../../critters/rig.ts'
import { BONES } from '../../critters/species.ts'
import { getBody, type Body } from '../../critters/body.ts'
import { Field } from '../../critters/sdf.ts'
import { lineOf, type Line } from './forms/neck.ts'
import { SWAYS, metalMaterial, partsWorn } from './model.ts'
import { swinging } from './swing.ts'
import { uniforms } from '../../core/uniforms.ts'
import { chained, decode, PLACE_OF, type Form, type Piece } from './spec.ts'

type P3 = [number, number, number]; type Kind = Parameters<typeof getBody>[0]
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
/** Everything within one `cell` goes to one place; what collapses is dropped. A thin sheet's front and back end up in the same places but stay two surfaces, each with its own normals, so nothing gets a hole. */
function* lighten(g: THREE.BufferGeometry, cell: number): Slices<THREE.BufferGeometry> {
  const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, n = q.attributes.normal, c = q.attributes.color, h = q.attributes.aPlain, H: number[] = [], at = new Map<number, number>(), S: number[] = [], K: number[] = [], sides: number[][] = [], of: number[] = [], N: number[] = [], C: number[] = [], M: number[] = [], ix: number[] = []
  const rep = (i: number, fx: number, fy: number, fz: number) => {
    const k = (Math.round(p.getX(i) / cell) + 5e4) * 1e10 + (Math.round(p.getY(i) / cell) + 5e4) * 1e5 + Math.round(p.getZ(i) / cell) + 5e4; let s = at.get(k); if (s === undefined) { s = K.length; at.set(k, s); K.push(0); S.push(0, 0, 0); sides.push([]) } K[s]++; S[s * 3] += p.getX(i); S[s * 3 + 1] += p.getY(i); S[s * 3 + 2] += p.getZ(i)
    let j = sides[s].find(v => { const l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1; return (N[v * 3] * fx + N[v * 3 + 1] * fy + N[v * 3 + 2] * fz) / l > -0.1 }); if (j === undefined) { j = of.length; of.push(s); sides[s].push(j); N.push(0, 0, 0); M.push(0); if (h) H.push(h.getX(i)); if (c) C.push(0, 0, 0) }
    M[j]++; N[j * 3] += n.getX(i); N[j * 3 + 1] += n.getY(i); N[j * 3 + 2] += n.getZ(i); if (c) { C[j * 3] += c.getX(i); C[j * 3 + 1] += c.getY(i); C[j * 3 + 2] += c.getZ(i) } return j }
  const had = new Set<number>(), T: number[] = [], A = V(), B = V(), D = V()
  for (let i = 0; i < p.count; i += 3) { if (i % 6000 === 5997) yield; A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1).sub(A); D.fromBufferAttribute(p, i + 2).sub(A); B.cross(D).normalize(); T.push(rep(i, B.x, B.y, B.z), rep(i + 1, B.x, B.y, B.z), rep(i + 2, B.x, B.y, B.z)) }
  const P = (v: number, o: THREE.Vector3) => { const s = of[v]; return o.set(S[s * 3] / K[s], S[s * 3 + 1] / K[s], S[s * 3 + 2] / K[s]) }
  yield; for (let i = 0; i < T.length; i += 3) {
    let [a, b, d] = [T[i], T[i + 1], T[i + 2]]; if (of[a] === of[b] || of[b] === of[d] || of[a] === of[d]) continue
    P(a, A); P(b, B).sub(A); P(d, D).sub(A); B.cross(D); let f = 0; for (const v of [a, b, d]) f += B.x * N[v * 3] + B.y * N[v * 3 + 1] + B.z * N[v * 3 + 2]; if (f < 0) [b, d] = [d, b] // turned over by the squeezing
    const r = [of[a], of[b], of[d]], m = r.indexOf(Math.min(...r)), k = (r[m] * 2e5 + r[(m + 1) % 3]) * 2e5 + r[(m + 2) % 3]; if (had.has(k)) continue; had.add(k); ix.push(a, b, d)
  }
  const O = new Float32Array(of.length * 3); of.forEach((_, v) => { P(v, A).toArray(O, v * 3); const l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1; for (let e = 0; e < 3; e++) { N[v * 3 + e] /= l; if (c) C[v * 3 + e] /= M[v] } })
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(O, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (c) o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); if (h) o.setAttribute('aPlain', new THREE.Float32BufferAttribute(H, 1)); o.setIndex(ix); return o
}
const cache = new Map<string, THREE.Object3D>()
/** The point of a stem that is deep in somebody's hair is left off, or it would come out at the jaw. */
function blunt(o: THREE.Object3D) {
  const b = new THREE.Box3().setFromObject(o), cut = b.min.x + (b.max.x - b.min.x) * ((() => { let n = 0; o.traverse(q => { if ((q as THREE.Mesh).isMesh) n++ }); return n })() > 3 ? 0.36 : 0.33)
  // only the stem itself is cut through. Anything hanging from it goes or stays whole, stones and all
  const gone: THREE.Object3D[] = [], c = new THREE.Vector3(); o.updateMatrixWorld(true)
  const hung = new Set<THREE.Object3D>(); o.traverse(m => { if (m.parent && hung.has(m.parent)) hung.add(m); else if (m.userData.swing) { hung.add(m); if (c.setFromMatrixPosition(m.matrixWorld).x < cut) gone.push(m) } })
  o.traverse(m => { const q = m as THREE.Mesh; if (!q.isMesh || hung.has(q)) return; if ((q.material as THREE.ShaderMaterial).isShaderMaterial) { if (c.setFromMatrixPosition(q.matrixWorld).x < cut) gone.push(q); return } if (q.geometry.index || !q.geometry.attributes.color) return
    const g = q.geometry, x = g.attributes.position, up: number[] = [], at = new Map<string, number>(), of = new Int32Array(x.count), find = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }, keep: number[] = []
    for (let i = 0; i < x.count; i++) { const k = `${Math.round(x.getX(i) * 2e4)},${Math.round(x.getY(i) * 2e4)},${Math.round(x.getZ(i) * 2e4)}`; let v = at.get(k); if (v === undefined) { at.set(k, v = up.length); up.push(v) } of[i] = v }
    for (let i = 0; i < x.count; i += 3) { const a = find(of[i]); up[find(of[i + 1])] = a; up[find(of[i + 2])] = find(a) }
    const lo = new Map<number, number>(), hi = new Map<number, number>(); for (let i = 0; i < x.count; i++) { const r = find(of[i]), v = x.getX(i); lo.set(r, Math.min(lo.get(r) ?? 9, v)); hi.set(r, Math.max(hi.get(r) ?? -9, v)) }
    for (let i = 0; i < x.count; i += 3) { const r = find(of[i]), a = lo.get(r)!, e = hi.get(r)!; if (e - a > 0.25 ? Math.max(x.getX(i), x.getX(i + 1), x.getX(i + 2)) > cut : (a + e) / 2 > cut) keep.push(i, i + 1, i + 2) }
    if (keep.length === x.count) return; const n = new THREE.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k] as THREE.BufferAttribute, s = a.itemSize, A = new Float32Array(keep.length * s); keep.forEach((v, i) => { for (let e = 0; e < s; e++) A[i * s + e] = a.array[v * s + e] }); n.setAttribute(k, new THREE.BufferAttribute(A, s)) } q.geometry = n })
  gone.forEach(q => q.removeFromParent())
}
/** Work that has to be done first, in small pieces: thrown by `light` while a piece is being got ready between frames. */
class Missing { constructor(public work: Slices) {} }
type Slices<T = void> = Generator<void, T, void>
let patient = false
const run = <T>(g: Slices<T>): T => { for (;;) { const r = g.next(); if (r.done) return r.value } }
function light(...a: Parameters<typeof recipe>) { const { key, make } = recipe(...a); if (!cache.has(key)) { if (patient) throw new Missing(make()); run(make()) } return cache.get(key)!.clone() }
/** The same, stopping for breath instead. */
function* lit(...a: Parameters<typeof recipe>): Slices<THREE.Object3D> { const { key, make } = recipe(...a); if (!cache.has(key)) yield* make(); return cache.get(key)!.clone() }
function recipe(p: Piece, part: 'all' | 'L' | 'R', s: number, who = '', round?: Line) {
  const low = env.quality === 'low', most = (round ? low ? 4000 : 14000 : p.design ? low ? 2000 : 7000 : low ? 1000 : 3200) * 3, key = JSON.stringify([p, part, s.toFixed(2), low, who])
  const make = function* (): Slices {
    const done = partsWorn(p, part, round); yield; const o: THREE.Object3D = done(); yield; if (p.form === 'hairpin' && p.design && p.design !== 'clip' && p.design !== 'comb' && p.design !== 'bodkin' && p.design !== 'blossom' && who !== 'frog') blunt(o); const all: THREE.Mesh[] = []; o.traverse(m => { m.castShadow = false; if ((m as THREE.Mesh).isMesh) all.push(m as THREE.Mesh) }); for (const q of all) if ((q.geometry.index?.count ?? q.geometry.attributes.position.count) > (p.design ? most : 900)) { let cell = (p.design ? 0.0008 : low ? 0.0035 : 0.0026) / s, g = yield* lighten(q.geometry, cell); while (g.index!.count > most && cell * s < 0.012) {
      // the same steps of a quarter each, but those that cannot be enough are left out
      cell *= 1.25 ** Math.max(1, Math.floor(Math.log(g.index!.count / most) / Math.log(1.25) / 2) - 1); g = yield* lighten(q.geometry, Math.min(cell, 0.015 / s)) } q.geometry = g }
    cache.set(key, o); if (cache.size > 90) cache.delete(cache.keys().next().value!) }
  return { key, make }
}
/** An earring is smaller than the ear it hangs from: the side of a square as large as the largest of them. */
const BIGGEST = 0.125
/** Earrings that sit on a post, flat against the ear; the others hang from a wire through it. */
const POSTS = new Set(['long', 'jhumka', 'girandole', 'tassel', 'leaf'])
/** What is worn close, above the paws. */
const HIGH = new Set(['choker', 'torc', 'collar', 'riviere', 'bib', 'festoon', 'beads'])

const unit = (v: P3): P3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l] }
/** z points out along `n`, y as near to `up` as it can. */
const facing = (n: THREE.Vector3, up: THREE.Vector3) => { const x = V().crossVectors(up, n).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, V().crossVectors(n, x), n)) }

/** Leather with a paler worn edge and a row of thread along each side; ribbon has only its edge. */
function stitched(color: string, thread: boolean) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d')!; x.fillStyle = color; x.fillRect(0, 0, 64, 64)
  x.fillStyle = 'rgba(20,8,4,.45)'; x.fillRect(0, 0, 64, 4); x.fillRect(0, 60, 64, 4); x.fillStyle = 'rgba(255,214,160,.16)'; x.fillRect(0, 5, 64, 3); x.fillRect(0, 24, 64, 16); x.fillRect(0, 56, 64, 3)
  if (thread) for (const y of [13, 46]) { x.fillStyle = 'rgba(20,8,4,.5)'; x.fillRect(10, y + 3, 44, 4); x.fillStyle = '#efd3a0'; x.fillRect(12, y, 40, 5) }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t
}
const leather: Record<string, THREE.Material> = {}
/** Hangs `look.necklace` on the bones of `root`, if it is one of ours. The bones are new after every change of look, so critters calls this again each time. */
function* hang(root: THREE.Object3D, look: CritterLook, /** which of its places to try, the usual one first */ nudge = 0, /** there is a belt under it */ belted = false): Slices {
  const id = look.necklace, p = id ? decode(id) : null; if (!p) return
  if (p.form === 'ring' && p.design) p.size = p.size === 's' ? 'm' : p.size === 'm' ? 'l' : 'xl' // seen from five steps away: the head of a ring is drawn larger on a paw than on the bench
  // what is worn presses the hair down under it, so it sits a third of the way into the coat and not on top
  const b = getBody(look.species as Kind), d = b.def, R = d.rest, hair = (tag: string) => Math.max(0, ...d.parts.filter(q => q.tag === tag).map(q => q.len ?? 0)) * (0.5 + look.fluff * 0.85) * 0.28 + 0.004, fluff = hair('head'), coat = hair('chest'), paw = hair('hand')
  let tailBone = 'tail1'; const tailLong = d.tailPts.reduce((a, q, i, T) => i && q.r > 0.003 && T[i - 1].r > 0.003 ? a + Math.hypot(...q.p.map((v, j) => v - T[i - 1].p[j])) : a, 0)
  const put = (bone: 'head' | 'chest' | 'handL' | 'foreL' | 'hips' | 'shinL' | 'shinR' | 'earL' | 'earR' | 'tail', at: THREE.Vector3, q: THREE.Quaternion | null, s: number, part: 'all' | 'L' | 'R' = 'all', off = V()) => { const B = root.getObjectByName(bone === 'tail' ? tailBone : bone); if (!B) return null; const g = new THREE.LOD(), o = light(p, part, s, p.form === 'hairpin' ? look.species === 'frog' && p.design === 'branch' ? 'frog' : '-' : ''); g.name = 'shop:worn'; const lobe = o.userData.lobe as P3 | undefined; if (lobe) o.position.set(-lobe[0], -lobe[1], -lobe[2]); else o.position.copy(off); g.addLevel(o, 0); g.addLevel(new THREE.Object3D(), 16); g.scale.setScalar(s); g.position.copy(at).sub(V(...(R[(bone === 'tail' ? tailBone : bone) as keyof typeof R] as P3))); if (q) g.quaternion.copy(q); B.add(g); return g }
  /** a strip of leather or ribbon round the body at height `y`, `h` half as wide */
  const strap = (y: number, h: number, color: string) => {
    let sk: THREE.SkinnedMesh | null = null; root.traverse(o => { if (!sk && (o as THREE.SkinnedMesh).isSkinnedMesh) sk = o as THREE.SkinnedMesh }); if (!sk) return; const S = sk as THREE.SkinnedMesh
    // it bends as the body does, because every point of it goes with the piece of skin beneath
    const n = 48, P: number[] = [], I: number[] = [], SI: number[] = [], SW: number[] = [], NN: number[] = [], UV: number[] = [], belt = h > 0.015, sit = coat * (belt ? 0.72 : 0.68), bg = b.skins[0].attributes, bp = bg.position, si = bg.skinIndex, sw = bg.skinWeight, near: number[] = []; for (let i = 0; i < bp.count; i++) if (Math.abs(bp.getY(i) - y) < 0.03) near.push(i)
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, u: P3 = [Math.sin(a), 0, Math.cos(a)]; for (const [dy, o, f, t] of [[-h, -0.018, -1, 0], [-h, 0.0045, -1, 0], [-h, 0.0045, -0.3, 0], [h, 0.0045, 0.3, 1], [h, 0.0045, 1, 1], [h, -0.018, 1, 1]]) { // a flat strap: a face and two cut edges
      const e = b.torso.exit([0, y + dy, 0], u), g = [0, 0, 0]; b.torso.grad(...e as P3, g); const k = sit + o, N1 = V(...g as P3).multiplyScalar(1 - Math.abs(f)).add(V(0, f, 0)).normalize(); NN.push(N1.x, N1.y, N1.z); UV.push(i / n * 26, t); const x = e[0] + g[0] * k, Y = e[1] + g[1] * k, z = e[2] + g[2] * k; P.push(x, Y, z)
      let c = -1, m = 9; for (const v of near) { let w = 0; for (let q = 0; q < 4; q++) if (si.getComponent(v, q) < 2) w += sw.getComponent(v, q); if (w < 0.6) continue; const f = (bp.getX(v) - x) ** 2 + (bp.getY(v) - Y) ** 2 + (bp.getZ(v) - z) ** 2; if (f < m) { m = f; c = v } }
      let W = 0; const w = [0, 0]; if (c >= 0) for (let q = 0; q < 4; q++) { const B = si.getComponent(c, q), f = sw.getComponent(c, q); if (B < 2) { w[B] += f; W += f } } if (!W) W = w[0] = 1; SI.push(0, 1, 0, 0); SW.push(w[0] / W, w[1] / W, 0, 0) } }
    for (let i = 0; i < n; i++) for (const j of [0, 2, 4]) { const q = i * 6 + j; I.push(q, q + 6, q + 1, q + 1, q + 6, q + 7) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); g.setIndex(I); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2))
    const m = new THREE.SkinnedMesh(g, leather[color] ??= new THREE.MeshStandardMaterial({ map: stitched(color, belt), roughness: 0.62, side: THREE.DoubleSide })); m.bind(S.skeleton, S.bindMatrix); m.boundingSphere = S.boundingSphere; m.name = 'shop:worn'; m.receiveShadow = true; m.frustumCulled = false; root.getObjectByName('hips')?.add(m)
  }
  /** A few hundred points of a piece, in its own space. */
  const dots = (o: THREE.Object3D, use: (v: THREE.Vector3) => boolean = () => true, max = 90) => { const all: THREE.Vector3[] = []; o.updateMatrixWorld(true); o.traverse(q => { const m = q as THREE.Mesh; if (!m.isMesh) return; const a = m.geometry.attributes.position, step = Math.max(1, Math.floor(a.count / 160)); for (let i = 0; i < a.count; i += step) { const v = V().fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); if (use(v)) all.push(v) } }); const s = Math.max(1, Math.floor(all.length / max)); return all.filter((_, i) => i % s === 0) }
  /** Slides a placed piece until its nearest point rests `gap` off this body: neither hovering nor lost inside. */
  const rest = (g: THREE.LOD | null, body: { at(x: number, y: number, z: number): number; grad(x: number, y: number, z: number, out: number[]): void }, gap: number, bone: keyof typeof R, only?: (v: THREE.Vector3) => boolean) => {
    if (!g) return; const o = g.levels[0].object, up = o.parent; up?.remove(o); const pts = dots(o, only, 600).map(v => v.multiply(g.scale).applyQuaternion(g.quaternion)); up?.add(o); const b0 = V(...R[bone] as P3), n = [0, 0, 0]
    for (let i = 0; i < 8; i++) { let m = 9, c: THREE.Vector3 | null = null; for (const v of pts) { const f = body.at(v.x + g.position.x + b0.x, v.y + g.position.y + b0.y, v.z + g.position.z + b0.z); if (f < m) { m = f; c = v } } if (!c || Math.abs(m - gap) < 0.0008) return; body.grad(c.x + g.position.x + b0.x, c.y + g.position.y + b0.y, c.z + g.position.z + b0.z, n); g.position.add(V(...n as P3).multiplyScalar((gap - m) * 0.9)) }
  }
  /** How wide the hole of a band is, in its own space. */
  const bore = (o: THREE.Object3D, y: 'y' | 'z') => { const l = dots(o, () => true, 1200).map(v => Math.hypot(v.x, y === 'z' ? v.y : v.z)).sort((a, b) => a - b); return l[Math.floor(l.length * 0.04)] }
  if (p.form === 'circlet') {
    // a frog keeps its eyes where a circlet goes, so its circlet is a small one that rests on top of them both
    if (look.species === 'frog') { const s = 0.36, down = (x: number, z: number) => b.field.ray([x, d.top + 0.6, z], [0, -1, 0])?.p[1] ?? -9; let hi = -9, z = d.hc[2]; for (let x = 0; x < 0.24; x += 0.02) for (let q = -0.15; q < 0.2; q += 0.02) { const y = down(x, d.hc[2] + q); if (y > hi) { hi = y; z = d.hc[2] + q } }
      let y = -9; for (const v of dots(light(p, 'all', s), () => true, 900)) y = Math.max(y, down(v.x * s, z + v.z * s) - v.y * s); put('head', V(0, y - 0.008, z), null, s); return }
    // high on the brow, under the roots of the ears and low at the back of the head, measured on the head without its ears
    const skull = new Field(d.parts.filter(q => !q.tag?.startsWith('ear'))), y = d.top - 0.088, z = d.hc[2], front = skull.ray([0, y, z + 0.6], [0, 0, -1])?.p[2] ?? 0.2, fall = 0.11, back = skull.ray([0, y - fall, z - 0.6], [0, 0, 1])?.p[2] ?? -0.18, lean = Math.atan2(fall, front - back), pad = 0.012 + fluff, r = 0.47, zc = (front + back) / 2, half = (front - back) / 2 + pad
    const side = Math.max(...[-0.6, -0.3, 0, 0.3, 0.6].map(t => (skull.ray([0.7, y - fall * (0.5 - t / 2), zc + t * half], [-1, 0, 0])?.p[0] ?? 0) / Math.sqrt(1 - t * t)))
    const sx = (side + pad) / r, sz = half / Math.cos(lean) / r, sy = (sx + sz) / 2 * 0.95, g = put('head', V(0, y - fall / 2 - 0.16 * sy, zc), null, sx); if (g) { g.scale.set(sx, sy, sz); g.rotation.x = -lean }
  } else if ((p.form === 'pendant' || p.form === 'lock') && p.design) {
    // made to measure: the same links, laid round this neck, each lying flat on whoever is under it
    const B = root.getObjectByName('chest'); if (!B) return; const lock = p.form === 'lock', s = lock ? 0.43 : 0.5, high = HIGH.has(p.design), c: P3 = [0, look.scarf ? 0.515 : high ? 0.55 : 0.545, 0.01], drop = look.scarf ? 0.6 : high ? 0.16 : lock ? 0.46 : 0.5, n = 48, off = coat * 0.4 + 0.007
    // every point of the chain on the skin, drawn into a V by what hangs from it
    const pts: THREE.Vector3[] = [], one = (i: number) => { const a = i / n * Math.PI * 2, v = high ? Math.cos(a) : Math.cos(a) * 0.5 + (1 - 2 * Math.min(a, Math.PI * 2 - a) / Math.PI) * 0.5, u = unit([Math.sin(a), v * -drop, Math.cos(a) * 0.91]), e = b.torso.exit(c, u), g = [0, 0, 0]; b.torso.grad(...e as P3, g); return V(...e as P3).addScaledVector(V(...g as P3).normalize(), off) }; for (let i = 0; i < n; i++) { pts.push(one(i)); if (i % 4 === 3) yield }
    // and what hangs does not stand off plumb in the air: it lies back on the slope of the chest, so 'down' for the whole piece is down that slope
    const low = p.design === 'sautoir' || p.design === 'lavalier' || p.design === 'pair' || p.design === 'bib' || p.design === 'moon' ? 0.18 : lock ? 0.27 : 0.12, f0 = pts[0], front = (y: number) => { const t = b.torso.exit([0, y, 0], [0, 0, 1])[2], f = b.field.ray([0, y, 0.8], [0, 0, -1])?.p[2] ?? t; return (f < t + 0.06 ? Math.max(t, f) : t) + off + (belted && y < 0.36 ? coat * 0.4 + 0.012 : 0) }, long = p.design === 'sautoir' || p.design === 'lavalier' || p.design === 'pair', first = long ? 0.1 : low, tilt = THREE.MathUtils.clamp(Math.atan2(front(f0.y - first) - f0.z, first), 0, 0.7), T = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -tilt), back = T.clone().invert(), out = V(0, 0, 1).applyQuaternion(T), dn = V(0, -1, 0).applyQuaternion(T)
    let push = 0; for (let q = 0.1; q <= 1; q += 0.1) { const w = f0.clone().addScaledVector(dn, (long ? 0.05 : low) * q); push = Math.max(push, (front(w.y) - w.z) * Math.cos(tilt)); yield } const rows = p.design === 'festoon' || p.design === 'moon' || p.design === 'bib'; const round = look.species === 'mouse' ? 0.024 : 0; push += Math.max(0, 0.016 - coat * 0.4) + (long ? 0 : round * 0.5); if (lock) push += 0.016; if (rows) push += 0.016; if (p.design === 'medal') push += 0.006
    const near = (q: THREE.Vector3) => THREE.MathUtils.smoothstep(q.z / Math.max(1e-4, Math.hypot(q.x, q.z)), lock ? 0.4 : rows ? -0.2 : 0.72, lock ? 0.78 : rows ? 0.6 : 0.98)
    pts.forEach(q => q.addScaledVector(out, push * near(q)))
    const skin = (q: THREE.Vector3) => { const w = q.clone().multiplyScalar(s).applyQuaternion(T), g = [0, 0, 0], m = off - b.torso.at(w.x, w.y, w.z); if (m <= 0) return q; b.torso.grad(w.x, w.y, w.z, g); return w.addScaledVector(V(...g as P3).normalize(), m).applyQuaternion(back).multiplyScalar(1 / s) }
    const line = lineOf(pts.map(q => q.applyQuaternion(back).multiplyScalar(1 / s)), true, () => V(0, 0, 1), skin); line.N = u => { const q = line.P(u), w = q.clone().multiplyScalar(s).applyQuaternion(T), g = [0, 0, 0]; b.torso.grad(w.x, w.y, w.z, g); const f = near(w); return V(...g as P3).normalize().applyQuaternion(back).lerp(V(w.x, 0, w.z).normalize(), f).normalize() }
    const o = yield* lit(p, 'all', s, look.species + look.fluff + !!look.scarf + (belted ? 'belt' : ''), line)
    if (long) { // a long drop is made of links, so it follows the round of the belly as far as the widest place, and falls straight from there
      const F0 = pts[0], sag: number[] = []; let far = -9; for (let i = 0; i <= 40; i++) { const w = V(0, F0.y * s, F0.z * s).applyQuaternion(T).addScaledVector(dn, i * 0.01); far = Math.max(far, front(w.y) + 0.008 + round); sag.push(i < 4 ? 0 : (far - w.z) * Math.cos(tilt)); if (i % 4 === 3) yield } for (let k = 0; k < 6; k++) for (let i = 1; i < 40; i++) sag[i] = (sag[i - 1] + sag[i] * 2 + sag[i + 1]) / 4
      const at = (y: number) => { const t = Math.min(39.99, Math.max(0, (F0.y - y) * s * 100)), i = Math.floor(t); return (sag[i] + (sag[i + 1] - sag[i]) * (t - i)) / s }
      o.traverse(q => { const m = q as THREE.Mesh; if (!m.isMesh) return; if ((m.material as THREE.ShaderMaterial).isShaderMaterial) { const y = m.position.y, d = 0.02 / s; m.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.atan2(at(y - d) - at(y + d), d * 2))); m.position.z += at(y); return }
        if (m.geometry.userData.laid) return; m.geometry.userData.laid = true; const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) + at(a.getY(i))); m.geometry.computeBoundingSphere() }) // this shape is this wearer's own, and laid once
    }
    const g = new THREE.LOD(); g.name = 'shop:worn'; g.addLevel(o, 0); g.addLevel(new THREE.Object3D(), 16); g.scale.setScalar(s); g.quaternion.copy(T); g.position.set(-R.chest![0], -R.chest![1], -R.chest![2]); B.add(g)
  } else if (p.form === 'pendant' || p.form === 'lock') {
    // a chain round the neck, lying on the chest, and the piece from the front of it
    const lock = p.form === 'lock', c: P3 = [0, look.scarf ? 0.515 : 0.535, 0.01], n = 40, pts = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, u = unit([Math.sin(a), Math.cos(a) * (look.scarf ? -0.6 : -0.42), Math.cos(a) * 0.91]), e = b.torso.exit(c, u), k = coat + 0.006; return V(e[0] + u[0] * k, e[1] + u[1] * k, e[2] + u[2] * k) })
    const B = root.getObjectByName('chest'); if (!B) return; const rest = V(...R.chest as P3), curve = new THREE.CatmullRomCurve3(pts, true), tube = new THREE.TubeGeometry(curve, env.quality === 'low' ? 44 : 80, p.metal === 'grass' ? 0.0065 : 0.0045, env.quality === 'low' ? 4 : 5, true).translate(-rest.x, -rest.y, -rest.z); tube.deleteAttribute('uv')
    const m = new THREE.Mesh(tube, metalMaterial(p.metal, p.quality, p.finish)); m.name = 'shop:worn'; m.receiveShadow = true; B.add(m)
    const f = pts[0], s = lock ? 0.3 : 0.32, top = lock ? 0.56 : 0.36, y = f.y - 0.004, z = Math.max(...[0.03, 0.07, 0.11].map(q => b.torso.exit([0, y - q, 0], [0, 0, 1])[2])) + coat + 0.01; put('chest', V(0, y, Math.max(f.z, z)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.05, 0, 0)), s, 'all', V(0, -top, 0))
  } else if (p.form === 'brooch') {
    const [bx, by, bz] = [[-0.36, look.scarf ? 0.41 : 0.445, 0.93], [-0.55, 0.425, 0.83], [-0.5, 0.39, 0.87], [-0.68, 0.41, 0.73], [0.55, 0.42, 0.83], [0.68, 0.4, 0.73]][nudge], u = unit([bx, 0, bz]), h = b.torso.out([0, by, 0], u); if (!h) return; const N = V(...h.n).setY(0.12).normalize(); rest(put('chest', V(...h.p).addScaledVector(N, coat + 0.008), facing(N, V(0.12, 1, 0)), 0.23, 'all', V(0, -0.32, 0)), b.torso, coat * 0.3, 'chest')
  } else if (p.form === 'clasp') {
    // at the throat, where a cloak would close, on a ribbon
    strap(0.522, 0.011, '#7a2f3d')
    const h = b.torso.out([0, 0.515, 0], [0, 0, 1]); if (h) rest(put('chest', V(...h.p).addScaledVector(V(...h.n), coat + 0.014), facing(V(...h.n), V(0, 1, 0)), 0.42, 'all', V(0, -0.32, 0)), b.torso, -0.004, 'chest')
  } else if (p.form === 'belt') {
    // at the waist, a little to one side if it has something hanging; clear of the roundest place under it
    const x = (p.design === 'buckle' || p.design === 'swags' ? 0 : 0.055) + [0, 0.05, 0.085, 0.115, 0.14][nudge], y = 0.315, z = Math.max(...[0, 0.04, 0.08, 0.12].map(q => b.torso.exit([x, y - q, 0], [0, 0, 1])[2])), z0 = p.design === 'buckle' ? b.torso.exit([x, y, 0], [0, 0, 1])[2] : z; strap(y, 0.026, '#6b3a20'); const g = put('hips', V(x, y + (p.design === 'buckle' ? 0 : 0.012), z0 + coat * 0.8 + (p.design === 'buckle' ? 0.012 : 0.01)), new THREE.Quaternion().setFromEuler(new THREE.Euler(p.design === 'buckle' ? Math.atan2(b.torso.exit([x, y + 0.06, 0], [0, 0, 1])[2] - b.torso.exit([x, y - 0.06, 0], [0, 0, 1])[2], 0.12) : 0, x * 2.2, 0)), p.design === 'buckle' ? 0.29 : 0.21, 'all', V(0, -0.6, 0)); rest(g, b.torso, coat * 0.72 + 0.0025, 'hips')
  } else if (p.form === 'anklet' || (p.form === 'tail' && tailLong < 0.24)) {
    // round the shin above the foot. Whoever has no tail wears a tail ring there as well, and says nothing about it
    const k = p.form === 'tail' ? -1 : 1, leg = d.parts.find(q => q.tag === 'shin' && q.a[0] * k > 0)!, a = V(...leg.a as P3), e = V(...leg.b as P3), up = a.clone().sub(e).normalize(), t = 0.5, fz = V(0.5 * k, 0, 0.87), z = fz.addScaledVector(up, -fz.dot(up)).normalize()
    // as wide as the shin itself; the belly above and the other leg do not count
    const x = V().crossVectors(up, z), r = THREE.MathUtils.lerp(leg.r[1], leg.r[0], t) + hair('shin') * 0.6 + 0.005
    const g = put(k > 0 ? 'shinL' : 'shinR', e.clone().lerp(a, t), new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, z)), r / bore(light(p, 'all', 0.15), 'y'), 'all', V(0, -0.16, 0)); if (g) g.scale.y *= p.design === 'charm' || p.design === 'bells' || p.form === 'tail' ? 1 : 1.35
  } else if (p.form === 'tail') {
    const T = d.tailPts, far = T.findIndex((q, j) => j > 0 && q.r > 0.003 && (T[j + 1]?.r ?? 0) > 0.003 && V(...q.p as P3).distanceTo(V(...T[0].p as P3)) > 0.05), i = T[far + 3]?.r > 0.003 ? far + 2 : T[far + 2]?.r > 0.003 ? far + 1 : far, A = V(...T[i].p as P3), B = V(...T[i + 1].p as P3), t = hair('tail2') > 0.03 ? 0.6 : 0.3, r = THREE.MathUtils.lerp(T[i].r, T[i + 1].r, t), up = B.clone().sub(A).normalize(), n = Math.abs(up.z) > 0.8 ? V(0, 1, 0) : V(0.35, 0, -0.94), z = n.addScaledVector(up, -n.dot(up)).normalize()
    tailBone = 'tail' + i; put('tail', A.lerp(B, t), new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(up, z), up, z)), Math.max(0.02, r + hair('tail' + i) * 0.9 + 0.004) / bore(light(p, 'all', 0.2), 'y'), 'all', V(0, -0.16, 0))?.scale.multiply(V(1, p.design === 'bell' || p.design === 'bow' ? 1.3 : 2, 1))
  } else if (p.form === 'cuff') {
    // over the outer edge of the left ear, half way up
    const e = V(...R.earL as P3), tip = V(...R.tipL as P3), long = tip.clone().sub(e), up = long.clone().normalize(), side = V(1, 0, 0).addScaledVector(up, -up.x).normalize(), m = e.clone().addScaledVector(long, long.length() < 0.09 ? 0.65 : 0.45), h = b.field.ray(m.clone().addScaledVector(side, 0.4).toArray() as P3, side.clone().negate().toArray() as P3); if (!h) return
    const z = side.clone().multiplyScalar(0.8).add(V(0, 0, 0.6)); z.addScaledVector(up, -z.dot(up)).normalize(); const wide = THREE.MathUtils.clamp(m.distanceTo(V(...h.p)) / 0.075, 0.6, 1); rest(put('earL', V(...h.p).addScaledVector(side, -0.016), new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(up, z), up, z)), 0.38 * wide), long.length() < 0.09 || wide < 0.8 ? b.field : new Field(d.parts.filter(q => q.tag?.startsWith('ear'))), -0.008, 'earL')
  } else if (p.form === 'earrings') {
    const ears = new Field(d.parts.filter(q => q.tag?.startsWith('ear'))), skull = new Field(d.parts.filter(q => !q.tag?.startsWith('ear')))
    for (const k of [1, -1] as const) { const fluff = hair('head') * 1.7, e = R.earL as P3, y = Math.min(e[1] - 0.02, d.hc[1] + 0.09), h = b.field.ray([k * 0.7, y, e[2] + 0.045], [-k, 0, 0]); if (!h) continue; const X = (q: number) => Math.abs(b.field.ray([k * 0.7, y - q, e[2] + 0.045], [-k, 0, 0])?.p[0] ?? 0), wide = Math.max(X(0), X(0.05), X(0.1))
      const eared = look.species !== 'frog' && look.species !== 'owl'
      if (p.design) {
        // through the lowest edge of the ear that is clear of the head; then it swings out just as far as the head under it makes it
        const c = V(k * (e[0] + ((R.tipL as P3)[0] - e[0]) * 0.75), e[1] + ((R.tipL as P3)[1] - e[1]) * 0.75, e[2]); let A: THREE.Vector3 | null = null, side: THREE.Quaternion | null = null
        const flat = p.design === 'stud' || p.design === 'climber' || p.design === 'huggie'
        if (eared) for (let a = -1.1; a < 0.9 && !A; a += 0.1) { const u = V(k * Math.cos(a), Math.sin(a), 0), q = ears.exit(c.toArray() as P3, u.toArray() as P3); if (skull.at(...q as P3) > 0.022 + fluff * 0.5) A = V(...q as P3).addScaledVector(u, -0.022) }
        if (eared && A) { const f = b.field.ray([A.x, A.y, A.z + 0.3], [0, 0, -1]); if (f) A.z = f.p[2] - 0.002 }
        else { const f = b.field.ray([k * 0.7, y, e[2] + 0.03], [-k, 0, 0]); if (!f) continue; A = V(...f.p).addScaledVector(V(...f.n), fluff * 0.3 - 0.004); if (flat) side = facing(V(...f.n), V(0, 1, 0)) } // no ear to speak of: clipped to the feathers, or the skin, beside the face
        const holes: THREE.Vector3[] = []; let turned = k * 0.5
        if (!flat) { // every point along the outer edge of the ear, or the side of a head without ears, where a button would be seen: the one the drop hangs straightest from
          if (eared) for (const f of [0.35, 0.5, 0.65, 0.8]) for (let a = -0.9; a < 0.75; a += 0.15) { const m = V(k * (e[0] + ((R.tipL as P3)[0] - e[0]) * f), e[1] + ((R.tipL as P3)[1] - e[1]) * f, e[2]), u = V(k * Math.cos(a), Math.sin(a), 0), q = ears.exit(m.toArray() as P3, u.toArray() as P3); if (skull.at(...q as P3) < 0.03 + fluff * 0.5) continue; const B = V(...q as P3).addScaledVector(u, -0.03), g = b.field.ray([B.x, B.y, B.z + 0.3], [0, 0, -1]); if (g) holes.push(B.setZ(g.p[2] + 0.006)); yield }
          else for (let j = 0; j < 4; j++) { const g = b.field.ray([k * 0.7, y - j * 0.03, e[2] + 0.07], [-k, 0, 0]); if (!g) continue; holes.push(V(...g.p).addScaledVector(V(...g.n), fluff * 0.3 + 0.002)); if (!j) turned = Math.atan2(g.n[0], g.n[2]) }
        }
        const wide0 = new THREE.Box3().setFromObject(yield* lit(p, k > 0 ? 'L' : 'R', 0.44)).getSize(V()), s = p.design === 'climber' ? THREE.MathUtils.clamp(c.distanceTo(A) / 0.075, 0.55, eared ? 1 : 0.6) * 0.4 : Math.min(eared ? 0.44 : 0.38, BIGGEST / Math.sqrt(wide0.x * wide0.y)), part = k > 0 ? 'L' : 'R', o = yield* lit(p, part, s), lobe = V(...(o.userData.lobe ?? [0, 0, 0]) as P3), pts = dots(o).map(v => v.sub(lobe).multiplyScalar(s)), yaw = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), turned), w = V(), q = new THREE.Quaternion()
        let best = side ?? yaw, cost = 1e9; if (!flat) for (const H of holes.length ? holes : [A]) for (const az of [0, 0.4, 0.8, 1.2]) { yield; for (let th = 0; th < 1.2; th += 0.07) { q.setFromAxisAngle(V(0, -1, 0).cross(V(k * Math.cos(az), 0, Math.sin(az))).normalize(), th).multiply(yaw); let deep = 0, bad = th * 0.012 + (H.y - (holes[0] ?? A).y) * 0.01; for (const v of pts) { w.copy(v).applyQuaternion(q).add(H); if (w.y > H.y - 0.02) continue; const inside = Math.max(0, fluff * 0.75 + 0.012 - skull.at(w.x, w.y, w.z)); deep = Math.max(deep, inside); bad += inside / pts.length; if (eared && w.z < d.hc[2] + 0.05) bad += Math.min(0.05, Math.max(0, fluff * 0.5 - skull.at(w.x, w.y, d.hc[2] + 0.05))) * 0.5 / pts.length /* hidden behind the head from in front */ } bad += deep * 1.6; if (bad < cost) { cost = bad; best = q.clone(); A = H } } }
        const on = eared ? k > 0 ? 'earL' : 'earR' : 'head'; rest(put(on, A, best, s, part), b.field, flat ? -0.004 : -0.002, on, v => v.y > -0.1 && (flat || v.z > 0)); continue
      }
      put('head', V(k * (wide + fluff * 0.45 - 0.004), y, h.p[2] + 0.045), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, k * 0.75, 0)), 0.25, k > 0 ? 'L' : 'R', V(-k * 0.23, -0.78, 0)) }
  } else if (p.form === 'hairpin') {
    // laid along the head in front of the left ear, slanting up to it: the stem runs into the hair, the ornament rests on it
    const c: P3 = [0, d.hc[1], d.hc[2]], [swing, sink] = [[0, 0], [0, 0.14], [0.08, 0.1], [0, 0.26], [0.12, 0]][nudge], dir0: P3 = look.species === 'frog' ? p.design === 'branch' ? [0, 1, -0.1] : [0.94, 0.3, 0.42] : p.design === 'sway' || p.design === 'bodkin' || p.design === 'blossom' ? (R.earL as P3)[0] > 0.19 ? [0.86, 0.42, 0.5] : [0.92, 0.6, 0.2] : [0.74, 0.64, 0.46], dir: P3 = [dir0[0] * Math.cos(swing) - dir0[2] * Math.sin(swing), dir0[1] - sink, dir0[2] * Math.cos(swing) + dir0[0] * Math.sin(swing)]; let n: ReturnType<typeof b.field.ray> = null
    for (let low = 0; low < 0.4; low += 0.05) { const u = unit([dir[0], dir[1] - low, dir[2]]), h = b.field.exit(c, u); n = b.field.ray([h[0] + u[0] * 0.4, h[1] + u[1] * 0.4, h[2] + u[2] * 0.4], [-u[0], -u[1], -u[2]]); if (n && n.n[0] * u[0] + n.n[1] * u[1] + n.n[2] * u[2] > 0.88) break } // not on the ear, but under it
    if (!n) return
    const frog = look.species === 'frog' && p.design === 'branch', N = frog ? V(0, 0.25, 0.97) : V(...n.n), flat = p.design === 'clip', comb = p.design === 'comb', s = look.species === 'frog' && !frog ? 0.27 : 0.36, q = facing(N, V(frog ? 0.2 : 0, 1, 0)), off = V(frog ? -0.1 : flat || comb ? 0 : -0.2, frog ? -0.42 : flat ? -0.5 : -0.62, 0), at = V(...n.p).addScaledVector(frog ? V(0, 1, 0) : N, frog ? 0.03 : 0)
    if (p.design === 'branch' && frog) { let y = -9; for (const v of dots(light(p, 'all', s, 'frog'), () => true, 600)) { v.add(off).multiplyScalar(s).applyQuaternion(q); y = Math.max(y, (b.field.ray([at.x + v.x, d.top + 0.6, at.z + v.z], [0, -1, 0])?.p[1] ?? -9) - v.y) } at.y = y - 0.006 } // across the two of them
    if (!frog) { // tried on: turned and lifted until the ornament lies along the head with no part of it lost inside. Only the stem goes in
      const o = light(p, 'all', s, '-'), box = new THREE.Box3().setFromObject(o), hung = p.design === 'sway' || p.design === 'blossom' || p.design === 'bodkin', x0 = box.min.x + (box.max.x - box.min.x) * (flat || comb ? 0 : hung ? 0.12 : 0.5), y0 = comb ? box.min.y + (box.max.y - box.min.y) * 0.6 : -9, pts = dots(o, v => v.x > x0 && v.y > y0, 80).map(v => v.add(off).multiplyScalar(s)), w = V(), t = new THREE.Quaternion(), clear = fluff * 0.4 + 0.005
      let cost = 1e9, bq = q.clone(), bl = 0; for (const yaw of flat || comb ? [0, -0.2, 0.2] : hung ? [-0.2, 0, 0.2, 0.4] : [-1, -0.8, -0.6]) for (const pitch of comb ? [0.4, 0.6, 0.8] : [-0.5, -0.3, -0.1, 0.1, 0.3]) { yield; t.copy(q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0))); const T = pts.map(v => v.clone().applyQuaternion(t).add(at)); for (const lift of [0, 0.01, 0.02, 0.03, 0.045, 0.06]) { let bad = 0; for (const v of T) { w.copy(v).addScaledVector(N, lift); const g = b.field.at(w.x, w.y, w.z) - clear; bad += g < 0 ? -g * 30 : Math.max(0, g - 0.016) } if (bad < cost) { cost = bad; bq = t.clone(); bl = lift } } }
      q.copy(bq); at.addScaledVector(N, bl)
    }
    put('head', at, q, s, 'all', off)
  } else {
    // round the left paw itself, which keeps its shape however the arm bends: a ring round the middle of it, a bracelet where it begins. Closed all the way round, with the fur coming up on both sides
    const hp = d.parts.find(q => q.tag === 'hand' && q.a[0] > 0)!, H = V(...hp.a as P3), e = V(...R.foreL as P3), w = V(...R.handL as P3).sub(e).normalize(), up = w.clone().negate(), ring = p.form === 'ring', F = V(0.55, 0.45, 0.7), z = F.addScaledVector(up, -F.dot(up)).normalize().applyAxisAngle(up, 2.9), x = V().crossVectors(ring ? z : up, ring ? up : z)
    const wide = (hp.r[0] + (hp.r[1] ?? hp.r[0]) + (hp.r[2] ?? hp.r[0])) / 3, back = wide * (ring ? [-0.05, -0.2, -0.35, -0.35, -0.35][nudge] : [0.14, 0.3, 0.45, 0.6, 0.8][nudge]), off = V(0, ring ? 0 : -0.16, 0), inside = dots(light(p, 'all', 0.15), () => true, 1200).map(v => ring ? Math.hypot(v.x, v.y) : Math.hypot(v.x, v.z)).sort((a, b) => a - b), r = inside[Math.floor(inside.length * 0.04)], c = H.addScaledVector(w, -back)
    // measured on the skin that goes with this bone: where its middle is in that slice, and how wide it is
    const bg = b.skins[0].attributes, hi = d.parts.find(q => q.tag === 'hand' && q.a[0] > 0)!.bone, sx = V().crossVectors(up, z), P: [number, number][] = [], P0: [number, number][] = [], v = V(); for (let i = 0; i < bg.position.count; i++) { v.fromBufferAttribute(bg.position, i).sub(c); if (Math.abs(v.dot(up)) > 0.009 || v.length() > 0.125) continue; let f = 0; for (let e = 0; e < 4; e++) if (bg.skinIndex.getComponent(i, e) === hi) f += bg.skinWeight.getComponent(i, e); if (f > 0.3) P0.push([v.dot(sx), v.dot(z)]); if (f > 0.5 && v.length() <= 0.1) { const t = Math.hypot(f + (1 - f) * Math.cos(2.4), (1 - f) * Math.sin(2.4)); P.push([v.dot(sx) * t, v.dot(z) * t]) } } // when the arm hangs, the paw is turned 2.4 round against it (rig.ts) and the skin between them is wrung thinner
    // a paw is not round, so neither is what goes round it
    const span = (e: 0 | 1, S = P) => { if (S.length < 6) return [0, wide * 0.9]; const l = S.map(q => q[e]).sort((a, b) => a - b); return [(l[0] + l[l.length - 1]) / 2, (l[l.length - 1] - l[0]) / 2] }, [mx, ax] = span(0), [mz, az] = span(1), fit = (q: number) => (q * 0.97 + paw * (ring ? 0.45 : 0.45) + (ring ? 0 : 0.006)) / r, kx = fit(ax), kz = fit(az), k = (kx + kz) / 2; c.addScaledVector(sx, mx).addScaledVector(z, mz);
    const g = put('handL', c, new THREE.Quaternion().setFromRotationMatrix(ring ? new THREE.Matrix4().makeBasis(x, z, up) : new THREE.Matrix4().makeBasis(x, up, z)), k, 'all', off); if (g) ring ? g.scale.set(kx, kz, k) : g.scale.set(kx, k * (chained(p.form, p.design) || p.design === 'charm' ? 1.1 : 1.5), kz)
    if (g && !ring) { const [ox, bx] = span(0, P0), [oz, bz] = span(1, P0), d = V().addScaledVector(sx, ox - mx).addScaledVector(z, oz - mz); g.userData.wrung = [g.scale.x, g.scale.y, g.scale.z, ...g.position.toArray(), Math.max(1, fit(bx * 0.91) / kx), Math.max(1, fit(bz * 0.91) / kz), d.x, d.y, d.z] }
  }
}

/** How far the hair lies down under it. */
const SOFT: Partial<Record<Form, number>> = { earrings: 0.7, circlet: 0.8, belt: 0.85 }
/** Where a piece came to rest on somebody: a new hat does not mean that all of it is measured again. */
const placed = new Map<string, { cells: number[]; parts: { bone: string; o: THREE.Object3D }[] }>()
/** In how many places it may be worn, if something else is there already. */
const TRIES: Partial<Record<Form, number>> = { brooch: 6, belt: 5, hairpin: 5, bracelet: 5 }
/** The small cells of space that a worn piece fills, on the body at rest. A strap is not counted: things may lie on leather. */
function spots(o: THREE.Object3D): number[] {
  const all = new Set<number>(), v = V(), M = new THREE.Matrix4(), a = V(), c = V(), e = 0.009; if ((o as THREE.SkinnedMesh).isSkinnedMesh) return []
  o.traverse(q => { const m = q as THREE.Mesh; if (!m.isMesh) return; M.identity(); let bone = false; for (let u: THREE.Object3D | null = m; u && (!bone || (u as THREE.Bone).isBone); u = u.parent) { bone ||= !!(u as THREE.Bone).isBone; u.updateMatrix(); M.premultiply(u.matrix) }
    const p = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : p.count, at = (i: number, w: THREE.Vector3) => w.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(M); for (let i = 0; i < n; i += 3) { at(i, a); at(i + 1, c); at(i + 2, v); for (const w of [a, c, v, a.clone().add(c).add(v).divideScalar(3)]) all.add((Math.floor(w.x / e) + 200) * 160000 + (Math.floor(w.y / e) + 200) * 400 + Math.floor(w.z / e) + 200) } })
  return [...all]
}
const pressed = new Map<string, Body>()
/** This animal's own copy of its coat, with how near each hair's root is to what is worn. The meshes share everything but that one number. */
function* press(root: THREE.Object3D, look: CritterLook, b: Body): Slices<Body | undefined> {
  const key = [jewelsOf(look).join('+'), look.species, look.fluff, !!look.scarf].join(), had = pressed.get(key); if (had) return had; yield
  const cell = 0.04, grid = new Map<number, number[]>(), code = (x: number, y: number, z: number) => (Math.floor(x / cell) + 50) * 10000 + (Math.floor(y / cell) + 50) * 100 + Math.floor(z / cell) + 50, v = V(), M = new THREE.Matrix4(); let any = false
  root.traverse(o => { if (o.name !== 'shop:worn') return; const soft = o.userData.soft ?? 1; o.traverse(q => { const m = q as THREE.Mesh; if (!m.isMesh) return
    M.identity(); let bone = false; for (let u: THREE.Object3D | null = (m as THREE.SkinnedMesh).isSkinnedMesh ? null : m; u && (!bone || (u as THREE.Bone).isBone); u = u.parent) { bone ||= !!(u as THREE.Bone).isBone; u.updateMatrix(); M.premultiply(u.matrix) }
    const p = m.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / 3000)); for (let i = 0; i < p.count; i += step) { v.fromBufferAttribute(p, i).applyMatrix4(M); const k = code(v.x, v.y, v.z); let l = grid.get(k); if (!l) grid.set(k, l = []); if (l.length < 320) l.push(v.x, v.y, v.z, soft); any = true } }) })
  if (!any) return; yield
  const near = function* (g: THREE.BufferGeometry): Slices<THREE.BufferGeometry> {
    const p = g.attributes.position, out = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { if (i % 1500 === 1499) yield; const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let best = cell * cell, soft = 0; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) for (let e = -1; e < 2; e++) { const l = grid.get(code(x + a * cell, y + c * cell, z + e * cell)); if (l) for (let j = 0; j < l.length; j += 4) { const q = (l[j] - x) ** 2 + (l[j + 1] - y) ** 2 + (l[j + 2] - z) ** 2; if (q < best) { best = q; soft = l[j + 3] } } } out[i] = soft * (1 - THREE.MathUtils.smoothstep(Math.sqrt(best), 0.01, 0.03)) }
    const o = (g as THREE.InstancedBufferGeometry).isInstancedBufferGeometry ? Object.assign(new THREE.InstancedBufferGeometry(), { instanceCount: (g as THREE.InstancedBufferGeometry).instanceCount }) : new THREE.BufferGeometry()
    for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(g.index); o.setDrawRange(g.drawRange.start, g.drawRange.count); o.userData = g.userData; o.setAttribute('aPress', (p as THREE.InstancedBufferAttribute).isInstancedBufferAttribute ? new THREE.InstancedBufferAttribute(out, 1) : new THREE.BufferAttribute(out, 1)); return o
  }
  const skins: THREE.BufferGeometry[] = []; for (const g of b.skins) skins.push(yield* near(g)); const n = { ...b, skins, furNear: yield* near(b.furNear), furFar: yield* near(b.furFar), furCoarse: yield* near(b.furCoarse), furRough: yield* near(b.furRough), locks: b.locks && (yield* near(b.locks)) } as Body
  pressed.set(key, n); if (pressed.size > 24) pressed.delete(pressed.keys().next().value!); return n
}
/** Puts everything on. It stops for breath only where something is made for the first time: if it never does, all of it was there already. */
function* dress(root: THREE.Object3D, look: CritterLook, b: Body): Slices<Body | undefined> {
  const ids = jewelsOf(look).filter(id => decode(id)); if (!ids.length) return
  // the ones that can only be in one place first; the others look for room, and take the nearest place where they touch nothing
  const form = (id: string) => decode(id)!.form, last = (id: string) => ['ring', 'bracelet', 'belt', 'brooch', 'hairpin'].indexOf(form(id)), had = new Set<THREE.Object3D>(), taken = new Set<number>(), belted = ids.some(id => form(id) === 'belt')
  for (const id of [...ids].sort((a, c) => last(a) - last(c))) {
    const l = { ...look, necklace: id }, long = belted && PLACE_OF[form(id)] === 'neck', tries = ids.length > 1 ? TRIES[form(id)] ?? 1 : 1, on = function* (k: number): Slices<THREE.Object3D[]> {
      const key = [id, look.species, look.fluff, !!l.scarf, long, k, env.quality].join(); let h = placed.get(key)
      if (h) { let S: THREE.SkinnedMesh | undefined; root.traverse(q => { if ((q as THREE.SkinnedMesh).isSkinnedMesh) S ??= q as THREE.SkinnedMesh }); cells = h.cells; return h.parts.map(({ bone, o }) => { const c = o.clone(), sk = c as THREE.SkinnedMesh; if (sk.isSkinnedMesh) { sk.bind(S!.skeleton, S!.bindMatrix); sk.boundingSphere = S!.boundingSphere } root.getObjectByName(bone)!.add(c); return c }) }
      yield; let o: THREE.Object3D[] = []; for (;;) { let wait: Slices | null = null; const h = hang(root, l, k, long); try { for (;;) { patient = true; if (h.next().done) break; patient = false; yield } } catch (e) { if (!(e instanceof Missing)) throw e; wait = e.work } finally { patient = false }
        o = []; root.traverse(q => { if (q.name === 'shop:worn' && !had.has(q)) o.push(q) }); if (!wait) break; off(o); yield* wait }
      yield; cells = o.flatMap(spots); h = { cells, parts: o.map(q => ({ bone: q.parent!.name, o: q.clone() })) }; placed.set(key, h); if (placed.size > 160) placed.delete(placed.keys().next().value!); return o }, off = (o: THREE.Object3D[]) => { for (const q of o) q.removeFromParent() }
    let cells: number[] = [], best = 0, least = 1e9, mine: THREE.Object3D[] = []; for (let k = 0; k < tries; k++) { mine = yield* on(k); let n = 0; for (const c of cells) if (taken.has(c)) n++; if (n < least) { least = n; best = k } if (!n) break; if (k < tries - 1 || best !== k) off(mine); if (k === tries - 1 && best !== k) mine = yield* on(best) }
    for (const o of mine) { had.add(o); o.userData.soft = SOFT[form(id)] ?? 1; o.userData.touch = least; o.userData.id = id; if (o.userData.wrung) follow(o); const p = decode(id)!; if (SWAYS.has(`${p.form}.${p.design}`)) swinging(o, () => uniforms.uTime.value) } for (const c of cells) taken.add(c)
  }
  return yield* press(root, look, b)
}
/** The skin above a paw is wrung thin while the arm hangs, because the paw is turned against it (rig.ts), and is full again when the arm is lifted. What goes round it gives and takes with it, or it would sink in. */
function follow(o: THREE.Object3D) {
  const [sx, sy, sz, x, y, z, kx, kz, dx, dy, dz] = o.userData.wrung as number[], fore = o.parent?.parent?.children.find(c => c.name === 'foreL'), hand = o.parent, was = o.updateMatrixWorld, full = Math.cos(1.2); let at = -1; if (!fore || !hand) return
  o.updateMatrixWorld = function (force?: boolean) {
    const m = Math.max(0, Math.min(1, (Math.cos(fore.quaternion.angleTo(hand.quaternion) / 2) - full) / (1 - full))); if (Math.abs(m - at) > 0.004) { at = m; o.scale.set(sx * (1 + (kx - 1) * m), sy * (1 + (kx + kz - 2) / 4 * m), sz * (1 + (kz - 1) * m)); o.position.set(x + dx * m, y + dy * m, z + dz * m); o.matrixWorldNeedsUpdate = true } was.call(o, force)
  }
}
/** In the running game nothing is made in one go: whoever puts something new on keeps what they had until it is ready. Test pages have no frames to wait for. */
export const calm = { on: false, get waiting() { return jobs.size } }
const jobs = new Map<THREE.Object3D, { work: Slices<unknown>; then: () => void }>(), last = new WeakMap<THREE.Object3D, CritterLook>(), force = new WeakSet<THREE.Object3D>()
/** The bones as they are before anything moves, with nobody on them. */
function dummy(b: Body) {
  const R = b.def.rest as unknown as Record<string, number[]>, root = new THREE.Group(), body = new THREE.Group(), at: Record<string, THREE.Bone> = {}, bones = BONES.map(n => { const o = at[n] = new THREE.Bone(); o.name = n; return o }); root.add(body)
  for (const n of BONES) { const p = BONE_OF[n]; at[n].position.fromArray(R[n]); if (p) { at[n].position.sub(V(...R[p] as P3)); at[p].add(at[n]) } else body.add(at[n]) } root.updateMatrixWorld(true)
  const sk = new THREE.SkinnedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()); sk.bind(new THREE.Skeleton(bones), new THREE.Matrix4()); sk.boundingSphere = new THREE.Sphere(V(), 2); body.add(sk); return root
}
const strip = (root: THREE.Object3D) => { const l: THREE.Object3D[] = []; root.traverse(o => { if (o.name === 'shop:worn') l.push(o) }); for (const o of l) o.removeFromParent() }
adorn.worn = (root, look, b, again) => {
  jobs.delete(root); if (!calm.on || force.delete(root)) { last.set(root, look); return run(dress(root, look, b)) }
  const now = (l: CritterLook) => { const r = dress(root, l, b).next(); if (r.done) return { body: r.value }; strip(root); return null }, all = now(look); if (all) { last.set(root, look); return all.body }
  jobs.set(root, { work: dress(dummy(b), look, b), then: () => { force.add(root); again() } }); const had = last.get(root); return had?.species === look.species ? now(had)?.body : undefined
}
/** A few milliseconds of it every frame. */
export function wearTick(budget = 5) {
  const t0 = performance.now(); for (const [root, j] of jobs) { do if (j.work.next().done) { jobs.delete(root); j.then(); return } while (performance.now() - t0 < budget); return }
}
