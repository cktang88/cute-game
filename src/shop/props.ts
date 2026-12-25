/** The bench, the cart, the buying table, the notice board, the letter: everything that is not the stall. */
import * as THREE from 'three'
import { T, V, Kit, cloth, iron, leather, paintwood, paper, sheet, stone, velvet, wood } from './kit.ts'
import { CREAM, DARK, OAK, PALE, awning, jar, pot, sprig } from './stallmodel.ts'
type G = (x: number, z: number) => number
/** Jeweller's bench: half-moon cut-out, leather apron slung beneath, peg, lamp, loupe, tiny drawers. 1.8 x 0.85, front to +z. */
export function buildBench(ground: G = () => 0, outdoors = false) {
  const k = new Kit(71); if (outdoors) k.flags(0, 0.4, 2.6, 2.2, ground)
  for (const x of [-0.8, 0.8]) for (const z of [-0.28, 0.24]) k.beam(V(x * 1.03, -0.03, z * 1.05), V(x, 0.58, z), 0.09, 0.09, OAK)
  k.beam(V(-0.8, 0.14, -0.28), V(0.8, 0.14, -0.28), 0.06, 0.04, DARK); for (const x of [-0.8, 0.8]) k.beam(V(x, 0.18, -0.28), V(x, 0.18, 0.24), 0.05, 0.04, DARK)
  // top with the half-moon
  const s = new THREE.Shape(); s.moveTo(-0.95, -0.38); s.lineTo(0.95, -0.38); s.quadraticCurveTo(0.98, 0, 0.95, 0.36); s.lineTo(0.42, 0.37); s.bezierCurveTo(0.36, 0.08, -0.36, 0.08, -0.42, 0.37); s.lineTo(-0.95, 0.36); s.quadraticCurveTo(-0.98, 0, -0.95, -0.38)
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelSize: 0.014, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 20 }).rotateX(Math.PI / 2), uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.6, p.getZ(i) * 1.1 + p.getY(i))
  k.add(wood(), g, PALE, T(0, 0.63, 0)); k.beam(V(-0.84, 0.52, -0.3), V(0.84, 0.52, -0.3), 0.1, 0.035, OAK)
  // slung leather to catch filings
  k.add(leather(), sheet(20, 10, (u, v) => { const x = (u - 0.5) * 0.86, z = 0.36 - v * 0.42; return V(x, 0.56 - Math.sin(u * Math.PI) * Math.sin(v * Math.PI * 0.8 + 0.4) * 0.2, z) }, () => 0, () => '#a5663c'), '#fff')
  k.plank(0.2, 0.05, 0.11, OAK, T(0, 0.645, 0.2, Math.PI / 2)); k.lathe([[0, 0], [0.03, 0], [0.034, 0.05], [0.02, 0.06], [0, 0.06]], '#b8b4ac', T(0.09, 0.65, 0.02), iron(), 14)
  // hutch of small drawers
  k.plank(1.7, 0.035, 0.24, OAK, T(0, 1.0, -0.27)); for (const x of [-0.84, -0.28, 0.28, 0.84]) k.plank(0.34, 0.22, 0.03, OAK, T(x, 0.82, -0.27, Math.PI / 2, 0, 0).multiply(T(0, 0, 0, 0, 0, Math.PI / 2)))
  const C = ['#8a4a4f', '#41685f', '#c79a4b', '#5d5a86', '#a8764e', '#7f8f58']
  for (let c = 0; c < 3; c++) for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) { const x = -0.56 + c * 0.56 + (i - 1) * 0.175, y = 0.735 + r * 0.155; if (c === 1 && r === 1) continue; k.plank(0.165, 0.14, 0.2, C[(c * 2 + r + i) % 6], T(x, y, -0.265 + (c === 2 && i === 0 && !r ? 0.07 : 0)), paintwood(), 0.5); k.lathe([[0, 0], [0.011, 0.003], [0.014, 0.014], [0, 0.022]], '#dcb65e', T(x, y, -0.163 + (c === 2 && i === 0 && !r ? 0.07 : 0), 0, Math.PI / 2), iron(), 10) }
  // velvet tray with sorted stones, tools in a pot, a loupe, a stitched notebook
  k.plank(0.36, 0.035, 0.24, DARK, T(-0.64, 0.665, 0.14, 0.15)).cushion(0.32, 0.2, 0.04, '#37456e', T(-0.64, 0.692, 0.14, 0.15))
  const gem = (x: number, z: number, r: number, c: string) => k.add(leather(), new THREE.CylinderGeometry(r * 0.6, r, r * 0.5, 8).translate(0, r * 0.25, 0), c, T(x, 0.712, z, k.r() * 3)); [['#e9a0b6', -0.73, 0.17], ['#8a4fd0', -0.66, 0.1], ['#5cc7d6', -0.58, 0.16], ['#e8a03c', -0.55, 0.07], ['#37a873', -0.7, 0.07]].forEach(([c, x, z]) => gem(x as number, z as number, 0.024, c as string))
  pot(k, 0.68, 0.64, 0.02, 0.62, '#5f7f86'); ['#a9713f', '#c94f45', '#4f6e8a', '#caa15a'].forEach((c, i) => { const a = i * 1.6; k.rod([V(0.68, 0.68, 0.02), V(0.68 + Math.cos(a) * 0.04, 0.83, 0.02 + Math.sin(a) * 0.04)], 0.011, '#a9a7a2', iron(), 6, 2); k.rod([V(0.68 + Math.cos(a) * 0.04, 0.83, 0.02 + Math.sin(a) * 0.04), V(0.68 + Math.cos(a) * 0.062, 0.93, 0.02 + Math.sin(a) * 0.062)], 0.018, c, paintwood(), 8, 3) })
  k.plank(0.2, 0.03, 0.27, '#7a3b45', T(0.42, 0.66, 0.2, -0.3), leather(), 0.2); k.plank(0.185, 0.022, 0.255, '#f0e6cc', T(0.423, 0.661, 0.2, -0.3), paper(), 0)
  k.rod([V(-0.36, 0.64, -0.06), V(-0.36, 0.86, -0.08), V(-0.2, 0.98, 0.02), V(-0.1, 0.9, 0.08)], 0.011, '#b08d45'); k.lantern(V(-0.1, 0.56, 0.08).add(V(0, 0.01, 0)), 0.001); k.add(iron(), new THREE.TorusGeometry(0.055, 0.009, 8, 24), '#c9a24f', T(-0.09, 0.85, 0.1, 0.3, -0.4))
  k.lathe([[0, 0], [0.055, 0], [0.06, 0.012], [0.02, 0.03], [0.02, 0.1], [0.0, 0.1]], '#c9a24f', T(0.36, 1.015, -0.26), iron()); k.lathe([[0, 0], [0.022, 0], [0.022, 0.12], [0.006, 0.135], [0, 0.135]], '#f3e7cc', T(0.36, 1.11, -0.26), paper(), 12)
  jar(k, -0.62, 1.018, -0.27, 0.95, '#8f2f3a'); pot(k, -0.05, 1.018, -0.27, 0.6, '#c57b56'); sprig(k, V(-0.05, 1.12, -0.27), 0.17, 16, '#6f9a4e', '#f4d9e2', 0.6)
  if (outdoors) { // a little roof of its own: Ansel worked through the rain
    for (const x of [-1.02, 1.02]) k.beam(V(x * 1.03, -0.1, -0.5), V(x, 2.08, -0.46), 0.11, 0.11, OAK).beam(V(x, 1.98, -0.52), V(x * 1.02, 1.8, 0.62), 0.07, 0.07, DARK); k.beam(V(-1.15, 2.06, -0.46), V(1.15, 2.06, -0.46), 0.1, 0.1, OAK)
    awning(k, -1.22, 1.22, [2.16, -0.6], [1.84, 0.74], 7, '#3f7a72', CREAM, 0.17); k.rod([V(1.0, 1.84, 0.5), V(1.0, 1.79, 0.6), V(1.0, 1.72, 0.62)], 0.01, '#3d3a3c'); k.lantern(V(1.0, 1.36, 0.62), 0.9)
    k.lathe([[0, 0.4], [0.2, 0.4], [0.21, 0.385], [0.19, 0.36], [0, 0.36]], PALE, T(0, 0, 0.72)); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.28 + 0.4; k.beam(V(Math.cos(a) * 0.19, 0, 0.72 + Math.sin(a) * 0.19), V(Math.cos(a) * 0.1, 0.37, 0.72 + Math.sin(a) * 0.1), 0.04, 0.04, OAK) }
    pot(k, -1.2, 0, 0.5, 1.15, '#b8674a'); sprig(k, V(-1.2, 0.23, 0.5), 0.34, 26, '#6d9a55', '#8f7bd0', 0.4)
  } else k.extra.splice(0) // the tiny placeholder lamp stays outdoors
  return k.build()
}
function wheel(k: Kit, x: number, y: number, z: number, r: number) {
  k.add(wood(), new THREE.TorusGeometry(r, 0.05, 8, 36), OAK, T(x, y, z)); k.add(iron(), new THREE.TorusGeometry(r + 0.045, 0.014, 6, 36).scale(1, 1, 2.6), '#4a4648', T(x, y, z)); k.lathe([[0, -0.09], [0.07, -0.09], [0.085, -0.05], [0.085, 0.05], [0.07, 0.09], [0, 0.09]], DARK, T(x, y, z, 0, Math.PI / 2))
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; k.beam(V(x + Math.cos(a) * 0.07, y + Math.sin(a) * 0.07, z), V(x + Math.cos(a) * (r - 0.02), y + Math.sin(a) * (r - 0.02), z), 0.045, 0.035, PALE) }
}
/** Nettle's cart: hoards in every direction. Faces +z, ~2.6 wide. */
export function buildCart(ground: G = () => 0) {
  const k = new Kit(83); k.flags(0, 0.5, 3.4, 2.8, ground, '#b0a690')
  for (const z of [-0.62, 0.62]) for (const x of [-0.78, 0.82]) wheel(k, x, 0.42, z, 0.36)
  for (const z of [-0.42, 0.42]) k.beam(V(-1.25, 0.5, z), V(1.35, 0.5, z), 0.09, 0.08, DARK); for (let i = 0; i < 9; i++) k.plank(1.05, 0.045, 0.29, i % 2 ? PALE : OAK, T(-1.2 + i * 0.3, 0.57, 0, Math.PI / 2))
  const R = '#3f6f8f'; for (const z of [-0.5, 0.5]) for (let i = 0; i < 2; i++) k.plank(2.6, 0.13, 0.04, i ? '#e6c36a' : R, T(0, 0.67 + i * 0.14, z), paintwood(), 0.5); for (const x of [-1.3, 1.3]) for (let i = 0; i < 2; i++) k.plank(1.0, 0.13, 0.04, i ? '#e6c36a' : R, T(x, 0.67 + i * 0.14, 0, Math.PI / 2), paintwood(), 0.5)
  // bins of seed, heaped
  const heap = (x: number, z: number, w: number, d: number, c: string, n: number, r: number) => { k.plank(w, 0.2, d, DARK, T(x, 0.78, z), wood(), 0.3); k.cushion(w * 0.92, d * 0.9, 0.12, c, T(x, 0.9, z), leather()); for (let i = 0; i < n; i++) { const a = (k.r() - 0.5) * w * 0.8, b = (k.r() - 0.5) * d * 0.75; k.add(leather(), new THREE.SphereGeometry(r, 6, 5).scale(1.3, 0.8, 1), new THREE.Color(c).offsetHSL((k.r() - 0.5) * 0.04, 0, (k.r() - 0.5) * 0.2).getStyle(), T(x + a, 0.955 - (a * a + b * b) * 0.6, z + b, k.r() * 3, k.r())) } }
  heap(-1.0, 0.24, 0.48, 0.42, '#c9a25a', 30, 0.022); heap(-0.48, 0.24, 0.48, 0.42, '#6d4a34', 34, 0.018); heap(0.04, 0.24, 0.48, 0.42, '#e6d6ad', 30, 0.02); heap(0.56, 0.24, 0.48, 0.42, '#8a9a4e', 26, 0.026); heap(1.05, 0.24, 0.42, 0.42, '#b5532f', 24, 0.024)
  // racks of paper packets behind, a hoop roof over
  for (let r = 0; r < 3; r++) { k.plank(2.5, 0.03, 0.12, OAK, T(0, 1.03 + r * 0.24, -0.36)); k.plank(2.5, 0.05, 0.02, DARK, T(0, 1.09 + r * 0.24, -0.29)); // each sort in its own bundle, some sold down to the last, some leaning, some put back by customers
    let x = -1.18; while (x < 1.12) { const c = ['#d9694f', '#e8b84a', '#6fa08b', '#d58aa6', '#7b87c4', '#eadcb8', '#a9553c'][Math.floor(k.r() * 7)], n = 1 + Math.floor(k.r() * 4), w = 0.115 + k.r() * 0.05, h = 0.15 + k.r() * 0.075, tilt = (k.r() - 0.5) * 0.34 * (n < 3 ? 1 : 0.3)
      for (let q = 0; q < n; q++) { const dx = q * (0.018 + k.r() * 0.016), z = -0.375 + (n - q) * -0.004 + q * 0.02, rz = tilt + (k.r() - 0.5) * 0.08; k.plank(w, h, 0.014, c, T(x + w / 2 + dx, 1.045 + h / 2 + r * 0.24, z, (k.r() - 0.5) * 0.14, -0.14, rz), paper(), 0); if (q === n - 1) k.plank(w * 0.62, h * 0.36, 0.005, '#f7efd9', T(x + w / 2 + dx, 1.05 + h * 0.52 + r * 0.24, z + 0.012, 0, -0.14, rz), paper(), 0).plank(w * 0.98, 0.02, 0.006, '#7a4a34', T(x + w / 2 + dx, 1.045 + h * 0.93 + r * 0.24, z - 0.002, 0, -0.14, rz), paper(), 0) }
      x += w + 0.05 + (k.r() < 0.28 ? 0.1 + k.r() * 0.16 : k.r() * 0.05) } }
  for (const x of [-1.27, 1.27]) { k.beam(V(x, 0.6, -0.46), V(x, 2.12, -0.46), 0.08, 0.08, OAK).beam(V(x, 0.6, 0.48), V(x, 1.86, 0.48), 0.07, 0.07, OAK) } k.beam(V(-1.4, 2.12, -0.46), V(1.4, 2.12, -0.46), 0.08, 0.08, OAK).beam(V(-1.4, 1.86, 0.48), V(1.4, 1.86, 0.48), 0.07, 0.07, OAK)
  awning(k, -1.5, 1.5, [2.22, -0.62], [1.88, 0.86], 9, '#d79a34', CREAM, 0.18)
  // things she will not sell: a birdcage, a copper pan, a chair
  k.rod([V(1.12, 1.82, 0.5), V(1.12, 1.7, 0.56)], 0.008, '#333'); k.lathe([[0, 0], [0.09, 0], [0.118, 0.012], [0.132, 0.045], [0.138, 0.047], [0.137, 0.052], [0.127, 0.048], [0.112, 0.018], [0.086, 0.008], [0, 0.008]], '#d98a52', T(1.12, 1.45, 0.6, 0, Math.PI / 2), iron()); k.beam(V(1.12, 1.57, 0.6), V(1.12, 1.74, 0.58), 0.03, 0.014, '#7b5234')
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28, x = -1.1, z = 0.6, c = Math.cos(a), s = Math.sin(a); k.rod([V(x + c * 0.1, 1.36, z + s * 0.1), V(x + c * 0.105, 1.5, z + s * 0.105), V(x + c * 0.07, 1.61, z + s * 0.07), V(x, 1.65, z)], 0.004, '#c7a75b', iron(), 4, 10) } k.lathe([[0, 0], [0.108, 0], [0.108, 0.02], [0, 0.02]], '#c7a75b', T(-1.1, 1.35, 0.6), iron()); k.rod([V(-1.1, 1.64, 0.6), V(-1.1, 1.78, 0.52)], 0.005, '#333')
  const c = T(1.95, 0, 0.35, -0.5), q = (x: number, y: number, z: number) => V(x, y, z).applyMatrix4(c); for (const x of [-0.15, 0.15]) { k.beam(q(x, 0, 0.14), q(x * 0.95, 0.36, 0.13), 0.035, 0.035, '#8a5a3c').beam(q(x, 0, -0.14), q(x, 0.82, -0.2), 0.035, 0.035, '#8a5a3c') } k.plank(0.36, 0.035, 0.34, '#a06c48', c.clone().multiply(T(0, 0.37, 0))); for (let i = 0; i < 3; i++) k.plank(0.3, 0.06, 0.02, '#a06c48', c.clone().multiply(T(0, 0.5 + i * 0.12, -0.155 - i * 0.02)))
  for (const [x, z, s] of [[-1.75, 0.5, 1], [-1.65, 0.05, 0.85], [1.55, 0.75, 0.75]]) { k.add(cloth(), new THREE.LatheGeometry([[0, 0], [0.17, 0.01], [0.215, 0.12], [0.2, 0.3], [0.13, 0.39], [0.16, 0.45], [0.1, 0.43], [0.09, 0.39]].map(e => new THREE.Vector2(e[0] * s, e[1] * s)), 20), '#cbb58a', T(x, 0, z, 0, 0.06, 0.05)); k.rod(Array.from({ length: 12 }, (_, i) => V(x + Math.cos(i / 11 * 6.4) * 0.137 * s, 0.39 * s, z + Math.sin(i / 11 * 6.4) * 0.137 * s)), 0.012 * s, '#8b6a42', leather(), 5) }
  k.lantern(V(-0.2, 1.42, 0.62), 0.9); k.rod([V(-0.2, 1.74, 0.62), V(-0.2, 1.84, 0.55)], 0.008, '#333'); return k.build()
}
/** Fennimore's table: rug, scales, a trunk on its end, a small brass everything. Faces +z. */
export function buildBuyer(ground: G = () => 0) {
  const k = new Kit(97); k.flags(0, 0.45, 3.2, 2.6, ground, '#9c9aa0')
  k.add(cloth(), sheet(40, 24, (u, v) => V((u - 0.5) * 2.9, 0.052 + Math.sin(u * 13) * 0.004, (v - 0.5) * 2.0 + 0.5), () => 0, (u, v) => { const x = Math.abs(u - 0.5) * 2, z = Math.abs(v - 0.5) * 2, e = Math.max(x, z); if (e > 0.94) return '#e6cf9b'; if (e > 0.82) return '#27475a'; if (e > 0.77) return '#e6cf9b'; const d = x * 1.3 + z; return d < 0.32 ? '#e0a64a' : d < 0.42 ? '#27475a' : Math.floor(d * 7) % 2 ? '#93313a' : '#a63d40' }, 5), '#fff')
  for (const x of [-0.95, 0.95]) for (const z of [-0.26, 0.26]) k.lathe([[0, 0], [0.035, 0], [0.05, 0.05], [0.03, 0.1], [0.045, 0.28], [0.028, 0.42], [0.045, 0.47], [0.045, 0.55], [0, 0.55]], DARK, T(x, 0.03, z)); k.plank(2.2, 0.06, 0.78, '#8b5a3c', T(0, 0.6, 0)); k.plank(1.9, 0.1, 0.03, DARK, T(0, 0.53, 0.3))
  k.add(velvet(), sheet(50, 12, (u, v) => { const x = (u - 0.5) * 1.5; if (v < 0.6) return V(x, 0.637, -0.36 + v / 0.6 * 0.76); const t = (v - 0.6) / 0.4; return V(x * (1 + t * 0.02), 0.637 - t * 0.24 * (1 + 0.2 * Math.cos(u * 6.28 * 2)), 0.41 + Math.sin(u * 40) * 0.015 * t) }, () => 0, (_u, v) => v > 0.94 ? '#e0b24f' : '#274d57'), '#fff')
  // scales
  const B = '#d6aa4e'; k.lathe([[0, 0], [0.13, 0], [0.135, 0.02], [0.05, 0.05], [0.02, 0.09], [0.016, 0.38], [0.03, 0.4], [0.012, 0.44], [0, 0.45]], B, T(-0.05, 0.64, 0.02), iron()); k.rod([V(-0.33, 1.01, 0.02), V(-0.05, 1.045, 0.02), V(0.23, 1.06, 0.02)], 0.011, B)
  for (const [x, y] of [[-0.33, 1.01], [0.23, 1.06]]) { for (let i = 0; i < 3; i++) { const a = i / 3 * 6.28; k.rod([V(x, y, 0.02), V(x + Math.cos(a) * 0.095, y - 0.2, 0.02 + Math.sin(a) * 0.095)], 0.003, B, iron(), 4, 2) } k.lathe([[0, 0], [0.06, 0.006], [0.1, 0.03], [0.104, 0.032], [0.06, 0.012], [0, 0.008]], B, T(x, y - 0.23, 0.02), iron()) }
  k.add(leather(), new THREE.SphereGeometry(0.036, 10, 8), '#c04a62', T(-0.33, 0.83, 0.02)); k.lathe([[0, 0], [0.03, 0], [0.03, 0.04], [0.012, 0.048], [0.014, 0.062], [0, 0.064]], B, T(0.23, 0.845, 0.02), iron())
  // standing trunk with drawers, hung with nothing in particular
  const trunk = (x: number, z: number, w: number, h: number, d: number, ry: number, c: string, y = 0) => { const m = T(x, y, z, ry); k.plank(w, h, d, c, m.clone().multiply(T(0, h / 2, 0)), leather(), 0.5); for (const q of [-0.3, 0.3]) k.plank(0.05, h * 1.012, d * 1.02, '#6a4630', m.clone().multiply(T(q * w, h / 2, 0)), leather(), 0.3); for (const a of [-1, 1]) for (const b of [0, 1]) for (const e of [-1, 1]) k.add(iron(), new THREE.SphereGeometry(0.03, 8, 6), B, m.clone().multiply(T(a * w * 0.485, b * h * 0.96 + 0.01, e * d * 0.485))); k.plank(0.07, 0.07, 0.02, B, m.clone().multiply(T(0, h * 0.68, d * 0.51)), iron(), 0.1) }
  trunk(-1.5, -0.25, 0.8, 0.46, 0.5, 0.2, '#9a5b38'); trunk(-1.48, -0.25, 0.66, 0.34, 0.42, -0.08, '#46646a', 0.47); trunk(-1.5, -0.22, 0.42, 0.22, 0.3, 0.35, '#b98a4a', 0.82); trunk(1.5, -0.2, 0.62, 0.95, 0.45, -0.25, '#7f3b3c')
  k.lathe([[0, 0], [0.09, 0], [0.1, 0.02], [0.05, 0.05], [0.09, 0.17], [0.12, 0.24], [0.07, 0.34], [0.09, 0.38], [0.075, 0.38], [0, 0.3]], '#3f7186', T(0.78, 0.63, -0.1), stone()); sprig(k, V(0.78, 0.98, -0.1), 0.3, 16, '#7f9a58', '#e07b4a', 0.25)
  k.add(iron(), new THREE.TorusGeometry(0.16, 0.022, 10, 36), B, T(-0.75, 0.86, -0.18, 0.3, -0.12)); k.add(leather(), new THREE.CircleGeometry(0.15, 28), '#bcd2d6', T(-0.75, 0.86, -0.178, 0.3, -0.12)); k.beam(V(-0.75, 0.63, -0.2), V(-0.75, 0.72, -0.18), 0.04, 0.03, B, iron())
  jar(k, 0.42, 0.637, 0.2, 0.85, '#8a2a38'); k.lathe([[0, 0], [0.05, 0], [0.055, 0.01], [0.012, 0.03], [0.012, 0.09], [0, 0.09]], B, T(0.55, 0.64, -0.2), iron()); k.lathe([[0, 0], [0.02, 0], [0.02, 0.13], [0, 0.145]], '#f3e7cc', T(0.55, 0.72, -0.2), paper(), 12)
  // umbrella, because he expects weather
  k.beam(V(1.02, 0, -0.55), V(0.96, 2.5, -0.5), 0.045, 0.045, DARK); k.add(cloth(), sheet(64, 10, (u, v) => { const a = u * 6.2832, n = Math.abs(Math.sin(a * 4)), r = v * 1.75 * (1 - 0.07 * (1 - n) * v); return V(0.9 + Math.cos(a) * r, 2.52 - v * v * 0.55 - (v > 0.9 ? 0.05 : 0) + (1 - n) * 0.05 * v, -0.42 + Math.sin(a) * r) }, (_u, v) => v * v * 0.3, u => Math.floor(u * 7.9999) % 2 ? '#274d57' : '#d9a441', 4), '#fff'); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; k.rod([V(0.96, 2.46, -0.48), V(0.9 + Math.cos(a) * 1.0, 2.31, -0.42 + Math.sin(a) * 1.0), V(0.9 + Math.cos(a) * 1.62, 2.0, -0.42 + Math.sin(a) * 1.62)], 0.012, DARK, wood(), 5, 8) }
  return k.build()
}
/** Notice board with a mossy little roof. Faces +z. */
export function buildBoard(ground: G = () => 0) {
  const k = new Kit(113); k.flags(0, 0.5, 2.2, 1.4, ground); for (const x of [-0.78, 0.78]) k.beam(V(x * 1.03, -0.2, 0), V(x, 1.78, 0), 0.13, 0.13, OAK)
  for (let i = 0; i < 5; i++) k.plank(1.5, 0.19, 0.045, i % 2 ? '#c49a68' : PALE, T(0, 0.72 + i * 0.19, 0)); k.beam(V(-0.85, 0.6, 0.02), V(0.85, 0.6, 0.02), 0.07, 0.09, DARK).beam(V(-0.85, 1.62, 0.02), V(0.85, 1.62, 0.02), 0.07, 0.09, DARK)
  for (const s of [1, -1]) for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) { const z = s * (0.07 + r * 0.13), y = 1.98 - r * 0.085; k.plank(0.27, 0.19, 0.028, new THREE.Color('#8b9a78').offsetHSL((k.r() - 0.5) * 0.08, 0, (k.r() - 0.5) * 0.12).getStyle(), T(-0.95 + i * 0.27 + (r % 2) * 0.06, y, z, 0, -s * 1.0), wood(), 0.3) } k.rod([V(-1.05, 2.04, 0), V(0, 2.02, 0), V(1.05, 2.04, 0)], 0.045, '#75855f', wood())
  pot(k, -1.05, 0, 0.25, 1.2); sprig(k, V(-1.05, 0.24, 0.25), 0.34, 26, '#5f9050', '#ffffff', 0.4); k.lantern(V(0.98, 1.3, 0.12), 0.85); k.rod([V(0.78, 1.72, 0.02), V(0.92, 1.74, 0.1), V(0.98, 1.62, 0.12)], 0.012, '#3d3a3c'); return k.build()
}
/** Ansel's workbox with a letter on it. */
export function buildBox() {
  const k = new Kit(131); k.plank(0.62, 0.3, 0.42, '#8a5b3f', T(0, 0.17, 0), wood(), 0.7); k.plank(0.66, 0.07, 0.46, '#9d6b49', T(0, 0.35, 0), wood(), 0.7); for (const x of [-0.2, 0.2]) k.plank(0.05, 0.345, 0.44, '#c9a24f', T(x, 0.18, 0), iron(), 0.1); k.plank(0.08, 0.09, 0.03, '#d9b25a', T(0, 0.28, 0.22), iron(), 0.1)
  k.plank(0.3, 0.008, 0.2, '#f7efda', T(0.03, 0.394, 0.03, 0.3), paper(), 0); k.add(leather(), new THREE.CylinderGeometry(0.028, 0.032, 0.012, 14), '#a62c43', T(0.03, 0.403, 0.03)); pot(k, -0.52, 0, 0.1, 1); sprig(k, V(-0.52, 0.2, 0.1), 0.26, 20, '#6d9a55', '#f0a9bd', 0.4); return k.build()
}
