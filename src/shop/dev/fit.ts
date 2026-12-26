// Does anything float on anybody, or drown in them? Every design on every animal, posed, measured against the bent skin and not the model at rest.
import * as THREE from 'three'
import { makeCritter } from '../../critters/index.ts'
import { env } from '../../critters/rig.ts'
import { SPECIES } from '../../critters/species.ts'
import { decode, encode, sample } from '../jewelry/spec.ts'
import { getBody } from '../../critters/body.ts'
import { DESIGNS } from '../jewelry/designs.ts'
import '../jewelry/worn.ts'
const q = new URLSearchParams(location.search), cam = new THREE.PerspectiveCamera(), V = () => new THREE.Vector3(), C = 0.05; cam.position.set(0, 1, 3); env.camera = cam
let h = 7; const r = () => (h = (h * 16807) % 2147483647) / 2147483647, of = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)]
const list = q.get('ids')?.split(',') ?? Object.entries(DESIGNS).filter(([f]) => !q.get('form') || q.get('form') === f).flatMap(([f, D]) => D.map((d, i) => encode(sample(i, of as any, f as any, d.id)))), on = q.get('on')?.split(',') ?? [...SPECIES]
export interface Fault { sp: string; id: string; what: string; by: number }
const faults: Fault[] = []; let n = 0
const look = (species: string) => ({ species, base: '#888888', belly: '#ffffff', accent: '#444444', eyes: '#222222', size: 1, fluff: 0.5 })
for (const sp of on) { const k = makeCritter({ ...look(sp) } as any)
  for (const id of list) {
    const p = decode(id)!, bad = (what: string, by: number) => faults.push({ sp, id, what, by: +by.toFixed(3) }); n++
    try { k.setLook({ ...look(sp), necklace: id } as any) } catch (e) { bad('broke: ' + (e as Error).message.slice(0, 60), 9); continue } for (let i = 0; i < 12; i++) k.update(0.05, { speed: 0, grounded: true }); k.root.updateMatrixWorld(true)
    let sk: THREE.SkinnedMesh | null = null; const worn: THREE.Object3D[] = []; k.root.traverse(o => { if (!sk && (o as THREE.SkinnedMesh).isSkinnedMesh && o.name !== 'shop:worn') sk = o as THREE.SkinnedMesh; if (o.name === 'shop:worn') worn.push(o) })
    if (!worn.length) { bad('nothing is worn', 9); continue }
    const S = sk as unknown as THREE.SkinnedMesh, np = S.geometry.attributes.position.count, P: THREE.Vector3[] = []; for (let i = 0; i < np; i++) P.push(S.localToWorld(S.getVertexPosition(i, V())))
    // the skin's triangles by cell, each as its three corners, middle and outward normal
    const ix = S.geometry.index!, cells = new Map<string, number[]>(), T: { a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3; n: THREE.Vector3 }[] = [], key = (x: number, y: number, z: number) => `${x},${y},${z}`, cnt = Math.min(ix.count, S.geometry.drawRange.count)
    for (let i = 0; i < cnt; i += 3) { const a = P[ix.getX(i)], b = P[ix.getX(i + 1)], c = P[ix.getX(i + 2)], nn = V().subVectors(b, a).cross(V().subVectors(c, a)); if (nn.lengthSq() < 1e-14) continue; T.push({ a, b, c, n: nn.normalize() }); const lo = V().copy(a).min(b).min(c).divideScalar(C).floor(), hi = V().copy(a).max(b).max(c).divideScalar(C).floor(); for (let x = lo.x; x <= hi.x; x++) for (let y = lo.y; y <= hi.y; y++) for (let z = lo.z; z <= hi.z; z++) { const K = key(x, y, z); let l = cells.get(K); if (!l) cells.set(K, l = []); l.push(T.length - 1) } }
    const tri = new THREE.Triangle(), cp = V(), best = V(); /** how far outside the skin; less than 0 is inside; 0.1 is far */
    const out = (v: THREE.Vector3) => { let d = 0.1, s = 1; const X = Math.floor(v.x / C), Y = Math.floor(v.y / C), Z = Math.floor(v.z / C), seen = new Set<number>(); for (let x = -2; x < 3; x++) for (let y = -2; y < 3; y++) for (let z = -2; z < 3; z++) for (const i of cells.get(key(X + x, Y + y, Z + z)) ?? []) { if (seen.has(i)) continue; seen.add(i); const t = T[i]; tri.set(t.a, t.b, t.c).closestPointToPoint(v, cp); const e = cp.distanceTo(v); if (e < d - 1e-6 || (e < d + 1e-6 && Math.abs(V().subVectors(v, cp).dot(t.n)) > Math.abs(V().subVectors(v, best).dot(t.n)))) { d = e; best.copy(cp); s = V().subVectors(v, cp).dot(t.n) < 0 ? -1 : 1 } } return d * s }
    const hair = Math.max(...getBody(sp as any).def.parts.filter(q => q.tag?.startsWith(p.form === 'tail' ? 'tail' : /ear|hair|cuff|circ/.test(p.form) && p.form !== 'ring' ? 'head' : p.form === 'anklet' ? 'shin' : /ring|bracelet/.test(p.form) ? 'hand' : 'chest')).map(q => q.len ?? 0), 0) * 0.93 // the coat, standing
    { // every stone still has its metal beside it
      const M: THREE.Vector3[] = [], G: { v: THREE.Vector3; r: number }[] = []; for (const w of worn) w.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; if ((m.material as THREE.ShaderMaterial).isShaderMaterial) G.push({ v: m.getWorldPosition(V()), r: m.getWorldScale(V()).x }); else { const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) M.push(m.localToWorld(V().fromBufferAttribute(a, i))) } })
      for (const g of G) { let d = 9; for (const v of M) { d = Math.min(d, v.distanceToSquared(g.v)); if (d < g.r * g.r) break } if (Math.sqrt(d) > g.r * 1.5 + 0.002) bad('a stone with no metal near it', Math.sqrt(d) / g.r) }
    }
    const sides = p.form === 'earrings' ? worn : [null]
    for (const side of sides) { let near = 9, sunk = 0, all = 0, stones = 0, lost = 0; const band: THREE.Vector3[] = []; let root: THREE.Object3D | null = null
      for (const w of side ? [side] : worn) w.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; const strap = (m as THREE.SkinnedMesh).isSkinnedMesh, a = m.geometry.attributes.position, step = Math.max(1, Math.floor(a.count / 500)), stone = (m.material as THREE.ShaderMaterial).isShaderMaterial; if (strap) { for (let i = 0; i < a.count; i += 5) { const v = m.localToWorld((m as THREE.SkinnedMesh).getVertexPosition(i, V())); const g = out(v); if (g > 0.03) bad('strap stands off', g) } return } root ??= w
        if (stone) { stones++; const v = m.localToWorld(V().set(0, 0.45, 0)); if (out(v) < -0.004) lost++ }
        for (let i = 0; i < a.count; i += step) { const v = m.localToWorld(V().fromBufferAttribute(a, i)), g = out(v); near = Math.min(near, Math.abs(g)); if (!stone) { all++; if (g < -0.012) sunk++; if (/ring|bracelet|anklet|tail/.test(p.form) && p.form !== 'earrings') band.push(v) } } })
      if (near > (p.form === 'ring' || p.form === 'bracelet' ? 0.012 : 0.006) + hair * 0.35) bad('touches nobody', near); if (lost / stones > (p.form === 'hairpin' ? 0.25 : 0.34)) bad(`${lost} of ${stones} stones under the skin`, lost / stones); const may = p.design === 'huggie' ? 0.8 /* it goes through the ear */ : p.form === 'pendant' || p.form === 'lock' ? 0.5 : p.form === 'hairpin' ? 0.62 : /ring|bracelet|anklet|tail/.test(p.form) ? 0.6 : 0.4; if (sunk / all > may) bad('mostly inside', sunk / all)
      if (band.length && root) { // the inner side of a band, all the way round
        const box = new THREE.Box3().setFromPoints(band.map(v => root!.worldToLocal(v.clone()))), R = root as THREE.Object3D, ax = p.form === 'ring' ? 'z' : 'y', o1 = 'x', o2 = p.form === 'ring' ? 'y' : 'z', near8 = Array(8).fill(9); void box
        const cy = 0; for (const v of band) { const l = R.worldToLocal(v.clone()), a = Math.floor((Math.atan2(l[o2] - cy, l[o1]) / Math.PI / 2 + 1) % 1 * 8), g = out(v); near8[a] = Math.min(near8[a], Math.max(0, g)) } void ax
        const w = Math.max(...near8.filter(v => v < 9)); if (w > 0.022 + hair * 0.8) bad('band stands off', w) }
    }
  } ;(k as any).dispose?.() }
;(window as any).__fit = { n, faults }; (window as any).__ready = true
