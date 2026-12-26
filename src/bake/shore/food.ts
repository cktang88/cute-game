/** What is held over the beach fire or laid on its stone. Every one is brown exactly where it has been warm: the colour is kept by angle on a stick, and by side on the stone. */
import * as THREE from 'three'
import { n3 } from '../../explore/kit.ts'
export type Dish = 'mallow' | 'apple' | 'bread' | 'fish'
export const N = 28
type RGB = [number, number, number]
const lin = (h: string): RGB => { const c = new THREE.Color(h); return [c.r, c.g, c.b] }, ramp = (l: [number, string][]) => { const q = l.map(([k, h]) => [k, lin(h)] as const); return (v: number, o: RGB) => { let i = 0; while (i < q.length - 2 && v > q[i + 1][0]) i++; const [a, A] = q[i], [b, B] = q[i + 1], t = Math.min(1, Math.max(0, (v - a) / (b - a))); for (let k = 0; k < 3; k++) o[k] = A[k] + (B[k] - A[k]) * t } }
const SKIN: Record<Dish, (v: number, o: RGB) => void> = {
  mallow: ramp([[0, '#fbf2ea'], [0.3, '#fae6c2'], [0.6, '#f0c37a'], [0.85, '#d08f45'], [1.1, '#85481f'], [1.45, '#3a221a']]),
  apple: ramp([[0, '#c23428'], [0.35, '#b8482a'], [0.7, '#a35a2a'], [1, '#6e3a1c'], [1.4, '#3a2218']]),
  bread: ramp([[0, '#efdfbd'], [0.35, '#ecca8c'], [0.65, '#d2954a'], [1, '#8a5226'], [1.4, '#452a18']]),
  fish: ramp([[0, '#3f7033'], [0.4, '#5d7431'], [0.75, '#7a6536'], [1, '#6a4a28'], [1.4, '#38281c']]),
}
/** Leaves, crust and sugar all take the colour in patches. */
const patch = (x: number, y: number, z: number, f: number) => n3(x * f + 3, y * f, z * f) * 0.6 + n3(x * f * 2.7, y * f * 2.7 + 9, z * f * 2.7) * 0.4
/** A broad leaf: one rib down the middle and thinner ones slanting off it. */
const vein = (x: number, z: number) => Math.max(Math.exp(-((z / 0.007) ** 2)), 0.7 * Math.exp(-((((((x * 15 - Math.abs(z) * 9) % 1) + 1) % 1 - 0.5) / 0.09) ** 2)))
export interface Food { dish: Dish; root: THREE.Group; /** turns round the stick, or over on the stone */ turn: THREE.Group; brown: Float32Array; /** what one sees of it: mean, and how uneven */ mean(): number; uneven(): number; paint(): void; free(): void }
const STICK = new THREE.CylinderGeometry(0.009, 0.013, 1.5, 7).rotateX(Math.PI / 2).translate(0, 0, -0.68)
export function food(dish: Dish): Food {
  const root = new THREE.Group(), turn = new THREE.Group(), flat = dish === 'bread' || dish === 'fish', brown = new Float32Array(flat ? 2 : N), P: number[] = [], I: number[] = [], who: number[] = [], pat: number[] = [], lines: number[] = []; root.add(turn)
  if (!flat) { // round the stick, which runs along z
    const L = 22, cut = dish === 'mallow' ? (t: number) => { const u = t * 2 - 1; return [Math.max(0, 1 - Math.abs(u) ** 7) ** 0.4 * 0.088, u * 0.088] } : (t: number) => { const a = (1 - t) * Math.PI, r = 0.125; return [Math.sin(a) * r * (1 + 0.05 * Math.cos(a)), Math.cos(a) * r * 0.92 - 0.045 * Math.sign(Math.cos(a)) * Math.exp(-((Math.sin(a) / 0.28) ** 2))] }
    for (let i = 0; i <= L; i++) for (let j = 0; j <= N; j++) { const a = (j % N) / N * Math.PI * 2, [r, z] = cut(i / L), f = dish === 'apple' ? 1 + 0.02 * Math.cos(a * 5) : 1; P.push(Math.cos(a) * r * f, Math.sin(a) * r * f, z); who.push(j % N); pat.push(patch(Math.cos(a) * r, Math.sin(a) * r, z, 22)) }
    for (let i = 0; i < L; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; I.push(a, a + 1, b, a + 1, b + 1, b) }
  } else { const A = 96, R = 26, W = dish === 'bread' ? 0.3 : 0.33, D = dish === 'bread' ? 0.3 : 0.15 // two skins, sewn at the edge
    for (const s of [1, -1]) { const o = P.length / 3; for (let i = 0; i <= R; i++) for (let j = 0; j <= A; j++) { const a = (j % A) / A * Math.PI * 2, r = i / R, e = dish === 'bread' ? 1 + 0.05 * n3(Math.cos(a) * 2, Math.sin(a) * 2, 4) : 1 - 0.18 * Math.max(0, Math.cos(a)) ** 6, x = Math.cos(a) * r * W * e, z = Math.sin(a) * r * D * e, dome = dish === 'bread' ? 0.028 * Math.sqrt(1 - r ** 4) + 0.016 * Math.max(0, n3(x * 19, 2 + s * 5, z * 19) - 0.05) * (1 - r * r) : 0.062 * Math.sqrt(1 - r * r) - 0.007 * vein(x, z) * (1 - r) + 0.006 * n3(x * 8, s, z * 14); P.push(x, s * dome, z); who.push(s > 0 ? 0 : 1); pat.push(patch(x, s, z, dish === 'bread' ? 13 : 9)); lines.push(dish === 'fish' ? vein(x, z) : 0) }
      for (let i = 0; i < R; i++) for (let j = 0; j < A; j++) { const a = o + i * (A + 1) + j, b = a + A + 1; if (s > 0) I.push(a, a + 1, b, a + 1, b + 1, b); else I.push(a, b, a + 1, a + 1, b, b + 1) } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(P.length), 3)); g.setIndex(I); g.computeVertexNormals()
  if (!flat) { const q = g.getAttribute('normal') as THREE.BufferAttribute; for (let i = 0; i <= 22; i++) { const a = i * (N + 1), b = a + N; const x = q.getX(a) + q.getX(b), y = q.getY(a) + q.getY(b), z = q.getZ(a) + q.getZ(b), l = Math.hypot(x, y, z) || 1; q.setXYZ(a, x / l, y / l, z / l); q.setXYZ(b, x / l, y / l, z / l) } }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: dish === 'apple' ? 0.32 : dish === 'mallow' ? 0.62 : 0.85, side: flat ? THREE.DoubleSide : THREE.FrontSide }), m = new THREE.Mesh(g, mat); m.castShadow = true; turn.add(m)
  const extra: THREE.Mesh[] = [], add = (q: THREE.BufferGeometry, c: string, to: THREE.Object3D) => { const e = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })); e.castShadow = true; to.add(e); extra.push(e); return e }
  if (!flat) add(STICK.clone(), '#8a6a48', turn); if (dish === 'apple') add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0.07), new THREE.Vector3(0.008, 0, 0.13), new THREE.Vector3(0.026, 0, 0.165)]), 8, 0.006, 6), '#5a3f28', turn)
  if (dish === 'fish') for (const x of [-0.13, 0.1]) { const p = Array.from({ length: 26 }, (_, i) => { const a = i / 26 * Math.PI * 2, k = Math.sqrt(1 - (x / 0.33) ** 2); return new THREE.Vector3(x + 0.004 * Math.sin(a * 3), Math.sin(a) * (0.072 * k + 0.004), Math.cos(a) * (0.15 * k + 0.003)) }); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), 40, 0.007, 6, true), '#c9b98a', turn) }
  const C = g.getAttribute('color') as THREE.BufferAttribute, o: RGB = [0, 0, 0], skin = SKIN[dish], nz = g.getAttribute('position')
  const mean = () => brown.reduce((a, b) => a + b, 0) / brown.length
  return { dish, root, turn, brown, mean, uneven: () => { const a = mean(); return Math.sqrt(brown.reduce((s, b) => s + (b - a) ** 2, 0) / brown.length) },
    paint() { const a = mean(); for (let i = 0; i < who.length; i++) { const v0 = brown[who[i]], end = flat ? 0 : Math.max(0, Math.abs(nz.getZ(i)) / 0.088 - 0.8) * 3, v = end > 0 ? v0 + (a * 0.8 - v0) * Math.min(1, end) : v0; skin(Math.max(0, v + pat[i] * 0.42 * Math.min(1, v * 2.2) * (v > 1 ? 0.4 : 1)), o); const q = lines[i] ? 1 + 0.55 * lines[i] : 1; C.setXYZ(i, o[0] * q, o[1] * q, o[2] * q) } C.needsUpdate = true; if (dish === 'mallow') { const k = Math.min(1, a); turn.scale.set(1 + 0.16 * k, 1 + 0.16 * k, 1 + 0.05 * k); m.position.y = 0 } if (dish === 'bread') turn.scale.y = 1 + 0.75 * Math.min(1, a * 1.4) },
    free() { root.removeFromParent(); g.dispose(); mat.dispose(); for (const e of extra) { e.geometry.dispose(); (e.material as THREE.Material).dispose() } } }
}
