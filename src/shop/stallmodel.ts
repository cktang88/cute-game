import * as THREE from 'three'
import { smooth } from '../world/layout.ts'
import { T, V, Kit, cloth, iron, leather, paintwood, paper, sheet, stone, velvet, wood } from './kit.ts'
/** Local space: origin on the ground, front to +z. Spots are where goods sit. */
export interface Spot { p: THREE.Vector3; /** which upgrade opens it */ tier: 0 | 1 | 2 }
export const SPOTS: Spot[] = [
  ...[-1.72, -0.86, 0, 0.86, 1.72].map(x => ({ p: V(x, 0.685, 0.98), tier: 0 as const })),
  { p: V(0, 0.925, 0.5), tier: 0 }, ...[-1.34, -0.66, 0.66, 1.34].map(x => ({ p: V(x, 0.925, 0.5), tier: 1 as const })),
  ...[-1.05, -0.35, 0.35, 1.05].map(x => ({ p: V(x, 1.165, 0.05), tier: 2 as const })),
]
export const OAK = '#b98e5f', DARK = '#7d5a3e', PALE = '#d9b98a', ROSE = '#b23a55', CREAM = '#f5e8cf', SPRUCE = '#2c5d56', MUSTARD = '#d99a34', /** what lies under the goods: bread, silver and stones all look well on it, even in the shade */ SAGE = '#d9c49a', LIME = '#efe3c8'
const strip = (u: number, n: number, a: string, b: string) => Math.floor(u * n) % 2 ? a : b

export function pot(k: Kit, x: number, y: number, z: number, s: number, color = '#b8674a') {
  k.lathe([[0, 0], [0.1, 0], [0.115, 0.02], [0.145, 0.16], [0.165, 0.165], [0.17, 0.2], [0.15, 0.205], [0.14, 0.17], [0, 0.165]].map(([a, b]) => [a * s, b * s] as [number, number]), color, T(x, y, z), stone(), 20)
}
/** Trailing or upright greenery for pots and window boxes: many small bent leaves and round blooms. */
export function sprig(k: Kit, at: THREE.Vector3, s: number, n: number, leaf: string, bloom?: string, droop = 0.3) {
  const c = new THREE.Color()
  for (let i = 0; i < n; i++) {
    const a = k.r() * 6.28, up = 0.35 + k.r() * 0.65, L = s * (0.7 + k.r() * 0.6), d = V(Math.cos(a) * (1.1 - up * 0.6), up, Math.sin(a) * (1.1 - up * 0.6)).normalize(), pos: number[] = [], idx: number[] = [], side = V(-Math.sin(a), 0, Math.cos(a)), w = s * (0.12 + k.r() * 0.07)
    for (let j = 0; j <= 5; j++) { const t = j / 5, q = at.clone().addScaledVector(d, L * t); q.y -= droop * L * t * t * 1.4; const ww = Math.sin(Math.pow(t, 0.7) * Math.PI) * w + 0.004 * s; for (const e of [-1, 0, 1]) pos.push(q.x + side.x * ww * e, q.y - Math.abs(e) * -ww * 0.45, q.z + side.z * ww * e) }
    for (let j = 0; j < 5; j++) for (let e = 0; e < 2; e++) { const b = j * 3 + e; idx.push(b, b + 3, b + 1, b + 1, b + 3, b + 4) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
    const N = g.attributes.normal; for (let j = 0; j < N.count; j++) N.setXYZ(j, N.getX(j) * 0.4 + d.x * 0.4, Math.abs(N.getY(j)) * 0.4 + 0.6, N.getZ(j) * 0.4 + d.z * 0.4)
    const cl = new Float32Array(18 * 3), ba = c.set(leaf).offsetHSL((k.r() - 0.5) * 0.05, 0, (k.r() - 0.5) * 0.09).clone(); for (let j = 0; j < 18; j++) { const f = 0.62 + Math.floor(j / 3) / 5 * 0.6; cl.set([ba.r * f, ba.g * f, ba.b * f], j * 3) } g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); k.add(paper(), g, '#fff')
    if (bloom && i % 3 === 0) {
      const tip = at.clone().addScaledVector(d, L * 1.12); tip.y -= droop * L * 1.2 - s * 0.12; const R = s * 0.17
      for (let q = 0; q < 6; q++) { const b = q / 6 * 6.28 + i, pg = new THREE.SphereGeometry(R * 0.62, 7, 5).scale(1, 0.32, 0.62); k.add(paper(), pg, c.set(bloom).offsetHSL((k.r() - 0.5) * 0.04, 0, (k.r() - 0.5) * 0.12).getStyle(), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(d.z * 0.6, -b, 0.35 - d.x * 0.6, 'XYZ')).setPosition(tip.x + Math.cos(b) * R * 0.55, tip.y, tip.z + Math.sin(b) * R * 0.55)) }
      k.add(paper(), new THREE.SphereGeometry(R * 0.32, 7, 5), '#f0c04a', T(tip.x, tip.y + R * 0.14, tip.z))
    }
  }
}
export function jar(k: Kit, x: number, y: number, z: number, s: number, c: string, lid = CREAM) {
  k.add(leather(), new THREE.LatheGeometry([[0, 0], [0.07, 0], [0.082, 0.015], [0.084, 0.11], [0.066, 0.135], [0, 0.135]].map(q => new THREE.Vector2(q[0] * s, q[1] * s)), 16), c, T(x, y, z))
  k.add(cloth(), new THREE.LatheGeometry([[0, 0.168], [0.05, 0.166], [0.07, 0.15], [0.071, 0.135], [0.095, 0.108]].map(q => new THREE.Vector2(q[0] * s, q[1] * s)).reverse(), 18), lid, T(x, y, z)); k.add(leather(), new THREE.TorusGeometry(0.071 * s, 0.006 * s, 5, 16).rotateX(Math.PI / 2), DARK, T(x, y + 0.137 * s, z))
  k.add(paper(), new THREE.CylinderGeometry(0.086 * s, 0.086 * s, 0.05 * s, 10, 1, true, -0.6, 1.2), '#efe4c8', T(x, y + 0.062 * s, z))
}
/** Awning cloth: sags between rails, scalloped valance at the front. */
export function awning(k: Kit, x0: number, x1: number, back: [number, number], front: [number, number], n: number, a: string, b: string, drop = 0.26) {
  const w = x1 - x0, bays = Math.max(1, Math.round(w / 1.3))
  k.add(cloth(), sheet(n * 8, 14, (u, v) => { const sag = Math.sin(v * Math.PI) * 0.09 + Math.abs(Math.sin(u * Math.PI * bays)) * -0.045 * Math.sin(v * Math.PI * 0.9 + 0.3) + Math.sin(u * 40 + v * 5) * 0.004; return V(x0 + u * w, back[0] + (front[0] - back[0]) * v - sag, back[1] + (front[1] - back[1]) * v) }, (_u, v) => Math.sin(v * Math.PI) * 0.12, u => strip(u * 0.9999, n, a, b)), '#fff')
  k.add(cloth(), sheet(n * 10, 6, (u, v) => { const s = Math.abs(Math.sin(u * n * Math.PI)), d = drop * (0.6 + 0.4 * Math.pow(s, 0.6)); return V(x0 + u * w, front[0] - v * d, front[1] + 0.012 + Math.sin(u * n * Math.PI * 2) * 0.018 * v + v * 0.02) }, (_u, v) => v * 0.6, (u, v) => v > 0.8 ? MUSTARD : strip(u * 0.9999, n, a, b)), '#fff')
}
export function gemSign(k: Kit, m: THREE.Matrix4, w: number, h: number) {
  const at = (x: number, y: number, z: number, rz = 0) => m.clone().multiply(T(x, y, z, 0, 0, rz))
  // a board cut like a ribbon, with a carved ring and stone
  const sh = new THREE.Shape(), a = w / 2, b = h / 2; sh.moveTo(-a, -b * 0.7); sh.quadraticCurveTo(-a * 0.5, -b * 1.05, 0, -b * 1.15); sh.quadraticCurveTo(a * 0.5, -b * 1.05, a, -b * 0.7); sh.quadraticCurveTo(a * 0.94, 0, a, b * 0.75); sh.quadraticCurveTo(a * 0.4, b * 0.9, 0, b * 1.3); sh.quadraticCurveTo(-a * 0.4, b * 0.9, -a, b * 0.75); sh.quadraticCurveTo(-a * 0.94, 0, -a, -b * 0.7)
  const e = (d: number, s: number) => new THREE.ExtrudeGeometry(sh, { depth: d, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 16 }).scale(s, s, 1).translate(0, 0, -d / 2)
  k.add(wood(), e(0.05, 1), DARK, at(0, 0, 0)); for (const s of [1, -1]) { k.add(paintwood(), e(0.012, 0.92), SPRUCE, at(0, 0, s * 0.032)) }
  for (const s of [1, -1]) {
    const z = s * 0.052, gold = '#e2b04a'; k.add(paintwood(), new THREE.TorusGeometry(h * 0.27, h * 0.045, 10, 36), gold, at(0, -h * 0.1, z))
    for (let i = 0; i < 5; i++) { const x = (i - 2) * h * 0.085; k.add(paintwood(), new THREE.ConeGeometry(h * 0.075, h * 0.2, 4).rotateY(Math.PI / 4).scale(1, 1, 0.4), i % 2 ? '#f3bfc9' : '#e3819a', at(x, h * 0.28 - Math.abs(i - 2) * 0.0, z, Math.PI)) }
    k.add(paintwood(), new THREE.CylinderGeometry(h * 0.15, h * 0.23, h * 0.075, 6).scale(1, 1, 0.4), '#f7d3d9', at(0, h * 0.415, z))
    for (const q of [-1, 1]) for (let i = 0; i < 3; i++) { const t = i / 2, x = q * (h * 0.52 + t * w * 0.2); k.add(paintwood(), new THREE.SphereGeometry(h * 0.1, 10, 6).scale(1.5, 0.62, 0.25), CREAM, at(x, -h * 0.06 + Math.sin(t * 3) * h * 0.1, z, q * (0.7 - t * 0.9))); k.add(paintwood(), new THREE.SphereGeometry(h * 0.1, 10, 6).scale(1.3, 0.5, 0.25), '#a9c98a', at(x + q * 0.03, -h * 0.22 + Math.sin(t * 3) * h * 0.08, z, -q * (0.5 + t * 0.4))) }
  }
}
export function buildStall(tier: 0 | 1 | 2, ground: (x: number, z: number) => number = () => 0) {
  const k = new Kit(40 + tier), top = tier === 2
  k.flags(0, 1.5, 6.4, 5.6, ground)
  // ---- frame
  const fx = 2.42, bz = -1.15, fz = 1.28, fh = 2.02, bh = 2.72
  for (const x of [-fx, fx]) { k.beam(V(x * 1.02, -0.1, fz), V(x, fh, fz + 0.02), 0.15, 0.15, OAK).beam(V(x * 1.02, -0.1, bz), V(x, bh, bz), 0.15, 0.15, OAK); k.beam(V(x, fh - 0.05, fz + 0.1), V(x, bh - 0.05, bz - 0.12), 0.11, 0.11, DARK); for (const [z, h] of [[fz, fh], [bz, bh]]) { k.lathe([[0, 0], [0.13, 0], [0.14, 0.05], [0.12, 0.1], [0.1, 0.11]], '#8f897d', T(x * 1.02, -0.02, z), stone()); void h } }
  k.beam(V(-fx - 0.22, fh, fz), V(fx + 0.22, fh, fz), 0.14, 0.12, OAK).beam(V(-fx - 0.2, bh, bz), V(fx + 0.2, bh, bz), 0.14, 0.12, OAK)
  for (const x of [-fx, fx]) { const s = Math.sign(x); k.rod([V(x, fh - 0.62, fz), V(x - s * 0.16, fh - 0.36, fz), V(x - s * 0.52, fh - 0.06, fz)], 0.045, OAK, wood(), 8) }
  // ---- counter: panelled front, thick top, two or three velvet steps
  for (let i = 0; i < 12; i++) k.plank(0.54, 0.4, 0.045, i % 3 ? SPRUCE : '#336a61', T(-2.18 + i * 0.396, 0.27, 1.13, 0, 0, Math.PI / 2), paintwood(), 0.35)
  k.beam(V(-2.42, 0.06, 1.15), V(2.42, 0.06, 1.15), 0.12, 0.09, DARK).beam(V(-2.42, 0.51, 1.16), V(2.42, 0.51, 1.16), 0.07, 0.08, PALE)
  for (const x of [-2.38, 2.38]) { for (let i = 0; i < 4; i++) k.plank(0.54, 0.34, 0.04, SPRUCE, T(x, 0.27, 0.92 - i * 0.34, Math.PI / 2, 0, Math.PI / 2).multiply(new THREE.Matrix4()), paintwood(), 0.35) }
  for (const [z, d] of [[1.08, 0.32], [0.77, 0.3], [0.46, 0.31]]) k.plank(5.06, 0.07, d, PALE, T(0, 0.585, z), wood(), 0.6)
  const step = (y: number, z: number, w: number, d: number) => { k.plank(w, 0.24, 0.05, OAK, T(0, y - 0.13, z + d / 2 - 0.02)); for (const s of [-1, 1]) k.plank(d, 0.24, 0.05, OAK, T(s * (w / 2 - 0.03), y - 0.13, z, Math.PI / 2)); k.plank(w + 0.06, 0.045, d + 0.04, PALE, T(0, y, z), wood(), 0.6) }
  step(0.84, 0.5, 3.5, 0.42); if (tier === 2) step(1.08, 0.05, 2.9, 0.4)
  // velvet runner with a soft fold over the counter edge
  const tint = new THREE.Color(), fold = (u: number) => Math.pow(0.5 + 0.5 * Math.sin(u * 92 + Math.sin(u * 13) * 2.6 + Math.sin(u * 31) * 0.8), 0.7)
  const run = (w: number, y: number, z0: number, z1: number, drop: number, c: string) => k.add(cloth(), sheet(170, 10, (u, v) => { const x = (u - 0.5) * w, f = (fold(u) - 0.5) * 0.062 + Math.sin(u * 17 + 1) * 0.014; if (v < 0.6) return V(x, y + 0.008 + noiseish(u, v) * 0.004, z0 + (z1 - z0) * (v / 0.6)); const t = (v - 0.6) / 0.4; return V(x, y - t * drop + 0.01, z1 + 0.02 * Math.min(1, t * 5) + f * t) }, () => 0, (u, v) => '#' + tint.set(c).multiplyScalar(v < 0.6 ? 0.92 + 0.14 * noiseish(u, v) : 0.92 + (fold(u) - 0.55) * 0.75 * Math.min(1, (v - 0.6) * 5)).getHexString()), '#fff')
  /* the sun reaches this one: a shade deeper, or it burns out */ run(4.3, 0.631, 0.72, 1.245, 0.2, '#' + new THREE.Color(SAGE).multiplyScalar(0.62).getHexString()); run(3.1, 0.874, 0.36, 0.745, 0.1, SAGE); if (tier === 2) run(2.6, 1.114, -0.1, 0.295, 0.1, SAGE)
  // little plinths under every open spot
  for (const s of SPOTS) if (s.tier <= tier) k.lathe([[0, 0], [0.155, 0], [0.165, 0.012], [0.15, 0.03], [0.142, 0.036], [0, 0.036]], '#c79a5e', T(s.p.x, s.p.y - 0.062, s.p.z)).cushion(0.27, 0.23, 0.05, '#b07a52', T(s.p.x, s.p.y - 0.018, s.p.z))
  // ---- back: planks, a shelf of working clutter. A dark lining behind keeps daylight out of the joints
  k.plank(4.86, top ? 2.56 : 1.21, 0.012, '#4a3526', T(0, top ? 1.32 : 0.7, bz + 0.012), wood(), 0)
  for (let i = 0; i < 13; i++) k.plank(top ? 2.6 : 1.25, 0.375, 0.04, i % 4 === 1 ? '#e3d4b4' : i % 3 ? LIME : '#f3e9d2', T(-2.25 + i * 0.375, top ? 1.32 : 0.7, bz + 0.04, 0, 0, Math.PI / 2), wood())
  k.beam(V(-fx, 1.36, bz + 0.12), V(fx, 1.36, bz + 0.12), 0.05, 0.3, PALE); if (!top) k.beam(V(-fx, 1.33, bz), V(fx, 1.33, bz), 0.1, 0.1, DARK)
  // flour, by the sack, behind the counter (and in front of a tuft of the green that nobody can dig out)
  for (const [x, z, h, a] of [[-0.86, -0.5, 1.06, 0.2], [-0.46, -0.62, 0.9, 1.3]] as const) { const g = new THREE.LatheGeometry([[0, 0], [0.2, 0.01], [0.235, 0.12], [0.245, h * 0.45], [0.225, h * 0.72], [0.13, h * 0.86], [0.075, h * 0.9], [0.11, h * 0.96], [0.135, h], [0, h - 0.03]].map(q => new THREE.Vector2(q[0], q[1])), 30), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { uv.setXY(i, uv.getX(i) * 7, uv.getY(i) * 5); const X = p.getX(i), Z = p.getZ(i), y = p.getY(i) / h, t = Math.atan2(X, Z), f = 1 + 0.05 * Math.sin(t * 5 + y * 6 + a) + 0.12 * Math.max(0, y - 0.8) * Math.sin(t * 14); p.setX(i, X * f + 0.03 * Math.sin(y * 4 + a)); p.setZ(i, Z * f * 0.86) } g.computeVertexNormals(); k.add(cloth(), g, '#e6d3ab', T(x, 0, z, a)); k.add(leather(), new THREE.TorusGeometry(0.082, 0.012, 6, 20).rotateX(Math.PI / 2), '#9a4a34', T(x + 0.03 * Math.sin(3.6 + a), h * 0.895, z)) }
  { // limewashed, so that the day comes back from it; a slate, two towels, a board and a ladle on their hooks
    const z = bz + 0.075; k.plank(0.86, 0.44, 0.03, DARK, T(0.05, 1.05, z)).plank(0.78, 0.36, 0.012, '#33413f', T(0.05, 1.05, z + 0.016), stone(), 0); for (let i = 0; i < 4; i++) k.plank(0.5 - (i % 3) * 0.13, 0.014, 0.004, '#e9e6d8', T(0.02 - (i % 2) * 0.05, 1.16 - i * 0.075, z + 0.024), paper(), 0)
    k.rod([V(-2.2, 1.27, z + 0.03), V(2.2, 1.27, z + 0.03)], 0.012, '#3d3a3c', iron(), 6)
    for (const [x, c, w] of [[-1.42, '#b8433a', 0.36], [1.12, '#3f6a86', 0.4]] as const) k.add(cloth(), sheet(28, 12, (u, v) => V(x + (u - 0.5) * w * (1 - 0.08 * v), 1.285 - v * 0.52 + 0.012 * Math.sin(u * 9), z + 0.05 + 0.016 * Math.sin(u * 15 + v * 2)), () => 0, (_u, v) => v > 0.76 && v < 0.82 || v > 0.86 && v < 0.95 ? c : '#f6ecd6'), '#fff')
    k.lathe([[0, 0], [0.17, 0], [0.17, 0.02], [0, 0.02]], '#c08a50', T(-0.86, 1.02, z + 0.02, 0, Math.PI / 2), wood(), 26); k.beam(V(-0.86, 1.16, z + 0.03), V(-0.86, 1.28, z + 0.03), 0.04, 0.018, '#c08a50')
    k.rod([V(1.72, 1.27, z + 0.04), V(1.72, 0.92, z + 0.05)], 0.011, '#b98a45', iron(), 6); k.lathe([[0, 0], [0.05, 0.01], [0.075, 0.04], [0.078, 0.055]], '#c99a4a', T(1.72, 0.89, z + 0.09, 0, Math.PI / 2), iron(), 20)
  }
  const JAM = ['#8f1f35', '#5f2347', '#c65a2a', '#7a2436', '#b98a2c']
  ;[-2.1, -1.93, -1.75, -1.2, 1.32, 1.5, 1.98].forEach((x, i) => jar(k, x, 1.385, bz + 0.13 + (i % 2) * 0.03, 1 + (i % 3) * 0.12, JAM[i % 5], i % 2 ? CREAM : '#c9d6c3'))
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { k.plank(0.22, 0.12, 0.2, '#a87848', T(-0.55 + i * 0.235, 1.45 + j * 0.13, bz + 0.13)); k.lathe([[0, 0], [0.014, 0.004], [0.016, 0.016], [0, 0.024]], '#d9b25a', T(-0.55 + i * 0.235, 1.45 + j * 0.13, bz + 0.235, 0, Math.PI / 2), iron(), 10) }
  for (let i = 0; i < 4; i++) k.add(velvet(), new THREE.CylinderGeometry(0.042, 0.042, 0.42, 14).rotateZ(Math.PI / 2), ['#6b2440', '#2c4f66', '#c9b06a', '#486b4a'][i], T(0.62, 1.43 + (i > 2 ? 0.078 : 0), bz + 0.05 + (i % 3) * 0.088, 0.04 * i))
  k.lathe([[0, 0], [0.09, 0], [0.1, 0.02], [0.06, 0.1], [0.075, 0.2], [0.055, 0.24], [0.045, 0.24], [0, 0.2]], '#d8cfc0', T(1.78, 1.385, bz + 0.13), stone()); sprig(k, V(1.78, 1.6, bz + 0.13), 0.24, 14, '#6d8f4a', '#d8b4e6', 0.2)
  // ---- cover
  if (!top) {
    awning(k, -2.78, 2.78, [bh + 0.1, bz - 0.24], [fh + 0.1, fz + 0.62], 13, ROSE, CREAM)
    for (const x of [-fx, fx]) k.rod([V(x, fh - 0.02, fz), V(x, fh + 0.09, fz + 0.6)], 0.028, DARK, wood(), 6); k.rod([V(-2.8, fh + 0.08, fz + 0.6), V(0, fh + 0.07, fz + 0.6), V(2.8, fh + 0.08, fz + 0.6)], 0.028, DARK, wood(), 6)
  } else {
    // shingled roof with a kick at the eaves, gable to each side, small striped awning over the counter
    const ridge = 3.55, rz = 0.0, W = 2.95, prof = (t: number) => ridge - (ridge - 2.42) * Math.pow(t, 0.82)
    for (const s of [1, -1]) for (let r = 0; r < 9; r++) { const t = (r + 0.5) / 9, z = rz + s * t * 1.72, y = prof(t), sl = Math.atan2(prof(t - 0.05) - prof(t + 0.05), 0.172); for (let i = 0; i < 17; i++) { const x = -W + (i + 0.5 + (r % 2) * 0.5) * (W * 2 / 17); if (x > W) continue; k.plank(0.345 + k.r() * 0.03, 0.34, 0.03, new THREE.Color('#8fa39c').offsetHSL((k.r() - 0.5) * 0.06, 0.02, (k.r() - 0.5) * 0.12).getStyle(), T(x, y + 0.03 + k.r() * 0.012, z, 0, -s * (Math.PI / 2 - sl + 0.07)), wood(), 0.3) } }
    k.rod([V(-W - 0.05, ridge + 0.04, rz), V(0, ridge - 0.03, rz), V(W + 0.05, ridge + 0.04, rz)], 0.07, '#66807b', wood(), 9)
    for (const x of [-fx, fx]) { for (let i = 0; i < 6; i++) { const z = -0.95 + i * 0.38, h = prof(Math.abs(z) / 1.72) - 0.06, lo = i > 3 ? 1.95 : 0; k.plank(h - lo, 0.375, 0.05, i % 3 ? '#f0e2c6' : '#e8d8b8', T(x, (h + lo) / 2, z, Math.PI / 2, 0, Math.PI / 2), paintwood(), 0.3) } for (const s of [1, -1]) k.beam(V(x * 1.05, ridge - 0.05, 0), V(x * 1.05, prof(0.98) - 0.03, s * 1.68), 0.13, 0.06, DARK) }
    awning(k, -2.5, 2.5, [2.42, fz + 0.1], [2.02, fz + 0.86], 12, ROSE, CREAM, 0.2)
  }
  // ---- sign, lamps, company
  if (top) { gemSign(k, T(0, 2.86, 1.62, 0, -0.12), 1.15, 0.5) } else { gemSign(k, T(0, fh + 0.52, fz + 0.36, 0, -0.05), 1.15, 0.46); for (const x of [-0.42, 0.42]) k.beam(V(x, fh - 0.02, fz + 0.02), V(x, fh + 0.6, fz + 0.31), 0.05, 0.05, DARK) }
  const hook = (x: number) => { k.rod([V(x, fh - 0.14, fz + 0.08), V(x, fh - 0.17, fz + 0.24), V(x, fh - 0.26, fz + 0.26)], 0.012, '#3d3a3c'); k.lantern(V(x, fh - 0.26 - 0.38, fz + 0.26), 1.05) }
  hook(-1.95); hook(1.95)
  // crates and pots, never quite tidy
  const crate = (x: number, y: number, z: number, w: number, ry: number) => { for (let i = 0; i < 3; i++) for (const s of [1, -1]) { k.plank(w, 0.09, 0.025, PALE, T(x, y + 0.06 + i * 0.105, z, ry).multiply(T(0, 0, s * w * 0.36))); k.plank(w * 0.72, 0.09, 0.025, PALE, T(x, y + 0.06 + i * 0.105, z, ry).multiply(T(s * w * 0.5, 0, 0, Math.PI / 2))) } for (const a of [1, -1]) for (const b of [1, -1]) k.plank(0.34, 0.05, 0.05, OAK, T(x, y + 0.17, z, ry).multiply(T(a * w * 0.46, 0, b * w * 0.32, 0, 0, Math.PI / 2))); k.plank(w, 0.02, w * 0.68, DARK, T(x, y + 0.05, z, ry)) }
  crate(2.95, 0, 0.85, 0.52, 0.25); crate(2.88, 0.35, 0.8, 0.44, -0.2); pot(k, 2.86, 0.42, 0.8, 1.05); sprig(k, V(2.86, 0.62, 0.8), 0.3, 26, '#6f9a47', '#f2c14e', 0.55)
  pot(k, -2.86, 0.0, 1.35, 1.5, '#7d8f94'); sprig(k, V(-2.86, 0.3, 1.35), 0.42, 32, '#5f8d4a', '#e8879b', 0.45); pot(k, -2.95, 0, 0.92, 0.95); sprig(k, V(-2.95, 0.19, 0.92), 0.26, 20, '#7fa65a', '#fff3da', 0.6)
  if (tier) { pot(k, 2.75, 0, 1.45, 1.2, '#c98a5a'); sprig(k, V(2.75, 0.24, 1.45), 0.36, 28, '#4f8558', '#8f7bd0', 0.5) }
  // a broom, because somebody has to
  k.beam(V(-2.62, 0.05, bz + 0.5), V(-2.5, 1.5, bz + 0.2), 0.032, 0.032, PALE); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; k.rod([V(-2.6, 0.3, bz + 0.45), V(-2.62 + Math.cos(a) * 0.05, 0.16, bz + 0.48 + Math.sin(a) * 0.05), V(-2.63 + Math.cos(a) * 0.09, 0.01, bz + 0.5 + Math.sin(a) * 0.09)], 0.011, '#d8b765', paper(), 4, 4) }
  void smooth; return k.build()
}
const noiseish = (u: number, v: number) => Math.sin(u * 31 + v * 7) * Math.sin(v * 23 + u * 5)
