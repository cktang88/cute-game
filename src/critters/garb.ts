import * as THREE from 'three'
import type { CritterLook } from '../core/types.ts'
import { ball, at, tube, type Body, type Pieces } from './body.ts'
import type { P3 } from './sdf.ts'
import { B } from './species.ts'

/** Clothes for the body: the keepers' own. `coat` in a look; an unknown word is simply not worn. */
export const COATS = ['oilskin', 'compass', 'shawl', 'apron', 'blanket'] as const
type Bone = Parameters<Pieces['add']>[2]
type Tint = (a: number, y: number) => THREE.Color
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), C = (c: string) => new THREE.Color(c), cl = THREE.MathUtils.clamp, sm = THREE.MathUtils.smoothstep

export function coat(b: Body, l: CritterLook, P: Pieces) {
  if (!l.coat) return
  const t = b.torso, d = b.def, fluff = (d.skin === 'fur' ? 0.55 * Math.max(...d.parts.filter(q => q.tag === 'chest').map(q => q.len ?? 0)) : 0.012) * (0.5 + l.fluff * 0.85), kind = l.coat
  const trunk: Bone = (_x, y) => { const w = cl((y - 0.33) / 0.14, 0, 1); return { bones: [B.chest, B.hips, 0, 0], weights: [w, 1 - w, 0, 0] } }
  /** a point on the body, `a` round from the front, held `off` away from the fur */
  const on = (a: number, y: number, off: number) => { const e = t.exit([0, y, 0], [Math.sin(a), 0, Math.cos(a)]), o = off + fluff * 0.8 + 0.006; return V(e[0] + Math.sin(a) * o, y, e[2] + Math.cos(a) * o) }
  /** Cloth laid round the body from angle a0 to a1. `edge(u)` gives top and bottom at a place along it, `off(a, v)` how far it stands away. One layer: a second one inside would show through it in the simpler copy that is drawn far away. */
  const cloth = (a0: number, a1: number, n: number, m: number, edge: (a: number) => [number, number], off: (a: number, v: number) => number, tint: Tint, rough: number, weave: number, uvs = 90) => {
    const pos: number[] = [], col: number[] = [], uv: number[] = [], idx: number[] = [], M = m + 1
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, [y0, y1] = edge(a); for (let j = 0; j < M; j++) { const v = j / m, y = y0 + (y1 - y0) * v, p = on(a, y, off(a, v)), k = tint(a, y); pos.push(p.x, p.y, p.z); col.push(k.r, k.g, k.b); uv.push(a * 0.22, y) } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = i * M + j; idx.push(q, q + 1, q + M, q + 1, q + M + 1, q + M) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals()
    if (a1 - a0 > 6.28) { const q = g.attributes.normal; for (let j = 0; j < M; j++) { const e = n * M + j, s = V(q.getX(j) + q.getX(e), q.getY(j) + q.getY(e), q.getZ(j) + q.getZ(e)).normalize(); q.setXYZ(j, s.x, s.y, s.z); q.setXYZ(e, s.x, s.y, s.z) } }
    P.fine = a1 - a0 < 3; P.add(g, (_x, _y, _z, i) => new THREE.Color(col[i * 3], col[i * 3 + 1], col[i * 3 + 2]), trunk, rough, weave, uvs); P.fine = true
  }
  /** a cord or hem lying on the cloth */
  const cord = (pts: THREE.Vector3[], r: number, c: THREE.Color, rough = 0.8, weave = 0, closed = false) => P.add(tube(pts, r, pts.length * 2, 5, closed), c, trunk, rough, weave)
  const along = (a0: number, a1: number, n: number, y: (a: number) => number, off: number) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return on(a, y(a), off) })
  const PI = Math.PI
  if (kind === 'oilskin') { // stiff, shiny, far too neat: a flared skirt, a stand-up collar, a flap down the front with toggles
    const c = C('#f2b838'), dark = C('#c08224'), wood = C('#5b3820'), flare = (v: number) => 0.012 + 0.05 * v * v
    cord(along(-PI, PI, 44, () => 0.172, flare(1) + 0.001), 0.007, dark, 0.35); cloth(-PI, PI, 44, 7, () => [0.535, 0.17], (a, v) => flare(v) + 0.007 * v * Math.sin(a * 7), (_a, y) => y < 0.187 ? dark : c, 0.3, 0)
    cloth(-0.13, 0.17, 5, 7, () => [0.53, 0.175], (_a, v) => flare(v) + 0.011, () => C('#f8c750'), 0.3, 0)
    cloth(0.2, 2 * PI - 0.2, 36, 3, () => [0.585, 0.515], (_a, v) => 0.03 - 0.012 * v, () => c, 0.3, 0)
    for (const y of [0.455, 0.365, 0.275]) { const v = (0.535 - y) / 0.365, p = on(0.02, y, flare(v) + 0.022); P.add(at(new THREE.CapsuleGeometry(0.0075, 0.034, 3, 8).rotateZ(PI / 2), p.x, p.y, p.z), wood, trunk, 0.5); cord(along(-0.16, 0.2, 5, () => y, flare(v) + 0.017), 0.0032, C('#f3e3bd')) }
    for (const s of [1, -1]) cloth(s * 0.85 - 0.24, s * 0.85 + 0.24, 6, 3, () => [0.32, 0.268], (_a, v) => flare(0.62) + 0.013 + 0.006 * v, () => C('#f8c750'), 0.3, 0)
    for (const s of [1, -1]) { // short wide sleeves
      const r = Math.max(...d.parts.filter(q => q.tag === 'arm').map(q => q.r[0])) + fluff + 0.012, A = s > 0 ? B.armL : B.armR, F = s > 0 ? B.foreL : B.foreR, pts = [[0.115, 0.501], [0.16, 0.504], [0.2, 0.506], [0.235, 0.508], [0.262, 0.511]].map(([x, y]) => V(s * x, y, 0.004 + x * 0.03))
      P.add(tube(pts, q => r * (0.92 + 0.22 * q), 9, 12), (x) => Math.abs(x) > 0.25 ? dark : c, (x) => { const u = Math.abs(x), k = sm(u, 0.12, 0.17), f = sm(u, 0.215, 0.255); return { bones: [B.chest, A, F, 0], weights: [1 - k, k * (1 - f), k * f, 0] } }, 0.3) }
  } else if (kind === 'apron') { // linen, clay everywhere that hands go
    const linen = C('#e9dcc2'), clay = C('#b0623c'), old = C('#cfa184'), edge = C('#7f9a94'), smear = (a: number, y: number) => { const n = Math.sin(a * 9 + y * 31) * Math.sin(a * 5 - y * 47 + 1.7); return sm(n, 0.32, 0.6) * (y < 0.4 ? 0.85 : 0.35) }
    const tint: Tint = (a, y) => linen.clone().lerp(old, 0.25 * sm(y, 0.36, 0.2)).lerp(clay, smear(a, y))
    cloth(-1.35, 1.35, 30, 9, a => [0.335 + 0.012 * Math.cos(a), 0.155 + 0.02 * Math.abs(a)], (a, v) => 0.012 + 0.03 * v * v + 0.004 * v * Math.sin(a * 8), tint, 0.95, 2); cloth(-0.6, 0.6, 14, 6, a => [0.505 - 0.02 * a * a, 0.33], () => 0.011, tint, 0.95, 2)
    cloth(-0.42, 0.42, 10, 3, () => [0.3, 0.225], (_a, v) => 0.024 + 0.022 * v, (a, y) => tint(a + 1.3, y).multiplyScalar(0.93), 0.95, 2); cord(along(-0.42, 0.42, 9, () => 0.301, 0.027), 0.004, edge, 0.95)
    cord(along(-PI, PI, 40, () => 0.336, 0.016), 0.0075, edge, 0.95); for (const s of [1, -1]) cord([[0.56, 0.495], [0.72, 0.54], [1.1, 0.572], [1.7, 0.578], [2.4, 0.565], [PI, 0.555]].map(([a, y]) => on(s * a, y, 0.012)), 0.0075, edge, 0.95)
    for (const [x, L] of [[-0.12, 0.075], [-0.04, 0.09]] as const) { const p = on(x * 2, 0.275, 0.045); P.add(tube([p, p.clone().add(V(x * 0.1, L * 0.5, -0.006)), p.clone().add(V(x * 0.25, L, -0.01))], 0.0055, 5, 6), C('#8a5a34'), trunk, 0.7) }
  } else if (kind === 'shawl') { // knitted, crossed on the chest, long behind
    const wool = [C('#a583b5'), C('#ecd3dc'), C('#86ac9f')], tint: Tint = (a, y) => { const low = 0.34 - 0.1 * Math.max(0, -Math.cos(a)); const s = (y - low) * 34; return wool[s < 0.8 ? 1 : s < 1.6 ? 2 : s < 2.3 ? 1 : 0] }, low = (a: number) => 0.4 - 0.12 * Math.max(0, -Math.cos(a)) ** 1.5 - 0.05 * Math.max(0, Math.cos(a)) ** 6, off = (a: number, v: number) => 0.016 + 0.03 * v * Math.abs(Math.sin(a)) + 0.005 * v * Math.sin(a * 9)
    cloth(-PI, PI, 44, 7, a => [0.572, low(a)], off, tint, 0.98, 1, 95); cloth(-0.75, 0.5, 14, 4, a => [0.56 - 0.05 * (a + 0.75), 0.47 - 0.09 * (a + 0.75)], () => 0.03, () => wool[0].clone().multiplyScalar(1.12), 0.98, 1, 95)
    for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2, y = low(a), p = on(a, y, off(a, 1)); P.add(tube([p, p.clone().add(V(Math.sin(a) * 0.003, -0.015, Math.cos(a) * 0.003)), p.clone().add(V(Math.sin(a) * 0.002, -0.032, Math.cos(a) * 0.002))], 0.0036, 2, 4), wool[1], trunk, 0.98) }
    const p = on(0.12, 0.485, 0.042); P.add(at(new THREE.TorusGeometry(0.019, 0.005, 8, 20), p.x, p.y, p.z), C('#c99a4c'), trunk, 0.3, 4); P.add(tube([p.clone().add(V(-0.03, -0.01, 0.004)), p.clone().add(V(0.03, 0.012, 0.004))], 0.003, 2, 6), C('#c99a4c'), trunk, 0.3, 4)
  } else if (kind === 'blanket') { // a patchwork blanket held at the throat, open in front, down to the heels
    const patch = ['#3f4a78', '#c98a5a', '#8fa3c4', '#6b3f5c', '#e2cf9f', '#4e7480'].map(C), edge = C('#d9b56a'), open = 0.5
    const tint: Tint = (a, y) => { const u = Math.floor(a * 2.6 + 20), v = Math.floor(y * 14); return patch[(u * 5 + v * 7 + u * v) % 6] }
    const gap = (y: number) => open + 0.55 * sm(y, 0.5, 0.25); cloth(open, 2 * PI - open, 54, 10, a => { const f = Math.max(0, Math.cos(a)); return [0.575, 0.11 + 0.33 * f ** 2.2] }, (a, v) => 0.02 + 0.075 * v * v + 0.012 * v * Math.sin(a * 6), tint, 0.98, 1, 80); void gap
    cord(along(open, 2 * PI - open, 50, () => 0.572, 0.026), 0.012, edge, 0.98, 1); const p = on(0, 0.55, 0.034); cord([on(open, 0.568, 0.03), p, on(-open, 0.568, 0.03)], 0.007, edge, 0.95)
    for (const s of [1, -1]) { P.add(at(ball(0.016, 1.3, 0.8, 0.7, 10), p.x + s * 0.02, p.y, p.z + 0.006, 0, 0, s * 0.4), edge, trunk, 0.95); P.add(tube([p, p.clone().add(V(s * 0.012, -0.03, 0.006)), p.clone().add(V(s * 0.022, -0.062, 0.002))], 0.005, 4, 6), edge, trunk, 0.95) }
  } else if (kind === 'compass') { // brass, on a cord, as large as a biscuit
    const p = on(0, 0.415, 0.022), brass = C('#cf9a45'), cordC = C('#6b3a26'); cord([...[2.7, 1.9, 1.2, 0.7, 0.3].map(a => on(a, 0.575 - 0.13 * sm(a, 1.3, 0.1), 0.014)), p.clone().add(V(0, 0.05, 0)), ...[-0.3, -0.7, -1.2, -1.9, -2.7].map(a => on(a, 0.575 - 0.13 * sm(-a, 1.3, 0.1), 0.014))], 0.005, cordC)
    const put = (g: THREE.BufferGeometry, x: number, y: number, z: number, c: THREE.Color, r: number, w = 0) => P.add(at(g, p.x + x, p.y + y, p.z + z, -0.1), c, trunk, r, w); put(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 28).rotateX(PI / 2), 0, 0, 0, brass, 0.3, 4); put(new THREE.TorusGeometry(0.047, 0.007, 8, 32), 0, 0, 0.01, brass, 0.25, 4); put(new THREE.CylinderGeometry(0.041, 0.041, 0.004, 28).rotateX(PI / 2), 0, 0, 0.011, C('#f7ecd2'), 0.5)
    for (const [q, c] of [[0.6, '#b8402e'], [0.6 + PI, '#2f3c4e']] as const) { const g = new THREE.ConeGeometry(0.0075, 0.034, 4); g.translate(0, 0.017, 0); g.scale(1, 1, 0.3); g.rotateZ(q); put(g, 0, 0, 0.016, C(c), 0.4) } put(new THREE.TorusGeometry(0.011, 0.0035, 6, 16), 0, 0.057, 0, brass, 0.3, 4)
  }
  P.fine = false
}
