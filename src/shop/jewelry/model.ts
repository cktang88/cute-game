import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { uniforms } from '../../core/uniforms.ts'
import { hash, type Detail, type Gem, type Metal, type Piece } from './spec.ts'
import { isDome, jewelLight, stoneMesh, stoneShape } from './gems.ts'

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
// ---------------------------------------------------------------- materials
let env: THREE.DataTexture | null = null
/** A small painted studio: warm key, cool fill, dark floor and a few flags. Equirect, so every renderer can use it. */
export function studioEnv() {
  if (env) return env
  const w = 128, h = 64, a = new Float32Array(w * h * 4), d = V(0, 0, 0), k = [[0.55, 0.72, 0.42, 0.86, 17, 15.5, 13], [-0.72, 0.42, 0.35, 0.9, 8, 9.6, 12], [0.1, 0.3, -0.95, 0.9, 9, 6.4, 4.4], [-0.2, 0.9, -0.3, 0.95, 5, 5, 5]]
  k.forEach(q => { const l = Math.hypot(q[0], q[1], q[2]); q[0] /= l; q[1] /= l; q[2] /= l })
  const s = (e0: number, e1: number, v: number) => { const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0))); return t * t * (3 - 2 * t) }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const th = (j + 0.5) / h * Math.PI, ph = (i + 0.5) / w * Math.PI * 2; d.set(Math.sin(th) * Math.cos(ph), -Math.cos(th), Math.sin(th) * Math.sin(ph))
    const lo = s(-0.5, 0.1, d.y), hi = s(0, 0.7, d.y), c = [0.03 + 0.3 * lo, 0.024 + 0.2 * lo, 0.035 + 0.14 * lo]
    c[0] += (0.5 - c[0]) * hi; c[1] += (0.62 - c[1]) * hi; c[2] += (0.8 - c[2]) * hi
    const flag = 1 - 0.75 * s(0.02, 0.1, d.y) * s(0.42, 0.3, d.y) * s(0.1, 0.4, Math.sin(ph * 3 + 0.4)); for (let q = 0; q < 3; q++) c[q] *= flag
    for (const q of k) { const f = s(q[3], q[3] + 0.04, d.x * q[0] + d.y * q[1] + d.z * q[2]); c[0] += q[4] * f; c[1] += q[5] * f; c[2] += q[6] * f }
    a.set([c[0], c[1], c[2], 1], (j * w + i) * 4)
  }
  env = new THREE.DataTexture(a, w, h, THREE.RGBAFormat, THREE.FloatType); env.mapping = THREE.EquirectangularReflectionMapping; env.magFilter = env.minFilter = THREE.LinearFilter; env.needsUpdate = true; return env
}
const mats = new Map<string, THREE.MeshStandardMaterial>()
export function metalMaterial(m: Metal, q: number) {
  const k = m + (m === 'grass' ? '' : q); let r = mats.get(k); if (r) return r
  r = m === 'grass' ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 })
    : new THREE.MeshStandardMaterial({ color: m === 'gold' ? '#ffc35a' : '#d3d9e2', metalness: 1, roughness: [0.3, 0.2, 0.12][q], envMap: studioEnv() })
  mats.set(k, r); return r
}
/** Keeps metal and stones in step with the hour. Called once a frame by the shop. */
export function jewelTick() {
  jewelLight.value = 1 - 0.52 * uniforms.uNight.value
  for (const [k, m] of mats) if (k !== 'grass') m.envMapIntensity = (k.startsWith('silver') ? 0.5 : 0.72) * jewelLight.value
}
/** Lights metal and stones as if at noon for one render elsewhere (the bench). Returns the undo. */
export function jewelLightOverride(v: number) { const a = jewelLight.value, set = (x: number) => { jewelLight.value = x; for (const [k, m] of mats) if (k !== 'grass') m.envMapIntensity = 1.05 * x }; set(v); return () => set(a) }
// ---------------------------------------------------------------- smithing
const GRASS = ['#9db05a', '#b9c06a', '#c9bd78', '#7f9a4a'], WOOD = ['#a8937a', '#8d7862', '#c2b096']
class Smith {
  parts: THREE.BufferGeometry[] = []; stones: THREE.Object3D[] = []; n = 0
  constructor(public metal: Metal) {}
  put(g: THREE.BufferGeometry, color = '#ffffff', m?: THREE.Matrix4) {
    if (m) g.applyMatrix4(m); const c = new THREE.Color(this.metal === 'grass' ? color : '#ffffff'), n = g.attributes.position.count, a = new Float32Array(n * 3), p = g.attributes.position
    for (let i = 0; i < n; i++) { const v = this.metal === 'grass' ? 0.86 + 0.28 * Math.abs(Math.sin(p.getX(i) * 31 + p.getY(i) * 47 + p.getZ(i) * 23)) : 1; a[i * 3] = c.r * v; a[i * 3 + 1] = c.g * v; a[i * 3 + 2] = c.b * v }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); this.parts.push(g)
  }
  /** A wire along points: drawn metal, or three plaited blades of grass. taper 0..1 thins the ends. */
  wire(pts: THREE.Vector3[], r: number, o: { closed?: boolean; taper?: number; m?: THREE.Matrix4; flat?: number; seg?: number; wood?: boolean } = {}) {
    const curve = new THREE.CatmullRomCurve3(pts, o.closed), seg = o.seg ?? Math.max(12, Math.min(110, Math.round(curve.getLength() / r * 0.9)))
    if (this.metal !== 'grass' || o.wood || r < 0.012) { this.put(tube(curve, seg, r * (this.metal === 'grass' ? 1.1 : 1), 8, !!o.closed, o.taper ?? 0), o.wood ? WOOD[this.n++ % 3] : GRASS[this.n++ % 4], o.m); return }
    const fr = curve.computeFrenetFrames(seg * 2, !!o.closed), L = curve.getLength(), turns = Math.max(2, Math.round(L / (r * 7)))
    for (let k = 0; k < 3; k++) {
      const q: THREE.Vector3[] = []
      for (let i = 0; i < seg * 2 + (o.closed ? 0 : 1); i++) { const t = i / (seg * 2), a = t * turns * Math.PI * 2 + k * Math.PI * 2 / 3, tp = 1 - (o.taper ?? 0) * Math.pow(Math.abs(t * 2 - 1), 3); q.push(curve.getPointAt(t).addScaledVector(fr.normals[i], Math.cos(a) * r * 0.62 * tp).addScaledVector(fr.binormals[i], Math.sin(a * 2) * r * 0.42 * tp)) }
      this.put(tube(new THREE.CatmullRomCurve3(q, o.closed), seg * 2, r * 0.58, 5, !!o.closed, (o.taper ?? 0) * 0.7), GRASS[(k + this.n) % 4], o.m)
    }
    this.n++
  }
  bead(p: THREE.Vector3, r: number, m?: THREE.Matrix4) { this.put(new THREE.SphereGeometry(r, 10, 8).translate(p.x, p.y, p.z), WOOD[this.n++ % 3], m) }
  /** Sets a stone with its table facing `dir`; `long` runs the stone's longer axis. */
  set(g: Gem, at: THREE.Vector3, dir: THREE.Vector3, size: number, long = V(0, 1, 0)) {
    const y = dir.clone().normalize(), z = long.clone().addScaledVector(y, -long.dot(y)).normalize(), x = new THREE.Vector3().crossVectors(y, z), m = new THREE.Matrix4().makeBasis(x, y, z).setPosition(at)
    const st = stoneMesh(g), [sx, sz] = stoneShape[g]; st.applyMatrix4(m.clone().multiply(new THREE.Matrix4().makeScale(size, size, size))); this.stones.push(st)
    const ell = (r: number, yy: number, n = 28) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return V(Math.cos(a) * r * size * sx, yy * size, Math.sin(a) * r * size * sz) })
    if (isDome(g)) {
      const prof = [[0.93, -0.34], [1.0, -0.3], [1.06, -0.16], [1.07, 0.03], [1.03, 0.09], [0.98, 0.07], [0.99, -0.1], [0.4, -0.3]].map(q => new THREE.Vector2(q[0], q[1]))
      if (this.metal === 'grass') { this.wire(ell(1.08, -0.05), size * 0.13, { closed: true, m }); this.wire(ell(0.8, -0.26), size * 0.1, { closed: true, m }) }
      else { this.put(new THREE.LatheGeometry(prof.reverse(), 36).scale(size * sx, size, size * sz), '#fff', m); for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; this.bead(V(Math.cos(a) * 1.11 * size * sx, -0.2 * size, Math.sin(a) * 1.11 * size * sz), size * 0.062, m) } }
      return
    }
    this.wire(ell(0.74, -0.34), size * 0.07, { closed: true, m, seg: 32 }); this.wire(ell(0.42, -0.68), size * 0.06, { closed: true, m, seg: 24 })
    const N = size > 0.1 ? 6 : 4
    for (let i = 0; i < N; i++) {
      const a = (i + 0.5) / N * Math.PI * 2, c = Math.cos(a) * sx, s = Math.sin(a) * sz, q = (r: number, yy: number) => V(c * r * size, yy * size, s * r * size)
      this.wire([q(0.38, -0.72), q(0.74, -0.36), q(1.03, -0.02), q(1.0, 0.15), q(0.86, 0.25)], size * 0.07, { m, seg: 12, wood: true }); if (this.metal !== 'grass') this.bead(q(0.86, 0.25), size * 0.085, m)
    }
  }
  /** Ornament growing along +x from the origin, in the xy plane, `L` long. */
  ornament(d: Detail, L: number, m: THREE.Matrix4, r: number) {
    if (d === 'leaf') for (const [x, a, s] of [[0, 0.5, 1], [0.12, -0.42, 0.82]] as const) this.leaf(L * 0.72 * s, m.clone().multiply(new THREE.Matrix4().makeTranslation(L * x, 0, 0)).multiply(new THREE.Matrix4().makeRotationZ(a)))
    else if (d === 'wave') for (const o of [0, 1]) this.wire(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return V(t * L * 1.05, Math.sin(t * Math.PI * 3 + o * Math.PI) * L * 0.15 * (1 - t * 0.75), o * r * 0.5) }), r * (o ? 0.55 : 0.8), { m, taper: 0.6 })
    else if (d === 'filigree') {
      const sc = (x: number, y: number, R: number, s: number) => this.wire(Array.from({ length: 20 }, (_, i) => { const t = i / 19, a = t * Math.PI * 3.1, q = R * (1 - t * 0.82); return V(x + R - Math.cos(a) * q, y + s * Math.sin(a) * q, 0) }), r * 0.42, { m, taper: 0.35 })
      sc(0, 0, L * 0.24, 1); sc(0, 0, L * 0.24, -1); sc(L * 0.42, L * 0.05, L * 0.15, 1); sc(L * 0.42, -L * 0.05, L * 0.15, -1)
      for (const [x, y, k] of [[0.5, 0, 1], [0.8, 0, 0.9], [0.92, 0, 0.65], [0.36, 0.25, 0.7], [0.36, -0.25, 0.7], [0.66, 0.16, 0.6], [0.66, -0.16, 0.6]]) this.bead(V(x * L, y * L, 0), r * 0.75 * k, m)
    }
  }
  leaf(l: number, m: THREE.Matrix4) {
    const nx = 12, ny = 4, pos: number[] = [], idx: number[] = []
    for (const s of [1, -1]) for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
      const t = i / nx, w = Math.sin(Math.pow(t, 0.75) * Math.PI) * 0.24 * (1 - t * 0.15), v = j / ny * 2 - 1
      const vein = Math.cos((t * 9 - Math.abs(v) * 2.4) * 2) * 0.008 * (1 - Math.abs(v))
      pos.push(t * l, v * w * l + Math.sin(t * 2.4) * 0.06 * l, (Math.abs(v) * 0.09 + Math.sin(t * 3) * 0.07 + s * (0.02 * (1 - v * v) + 0.004) + vein * s) * l)
    }
    const o = (nx + 1) * (ny + 1)
    for (const s of [0, 1]) for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = s * o + i * (ny + 1) + j, b = a + ny + 1; s ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals()
    this.put(g, GRASS[this.n++ % 4], m); this.wire([V(-0.05 * l, 0, 0), V(l * 0.4, Math.sin(0.96) * 0.06 * l, 0.085 * l), V(l * 0.96, 0.045 * l, 0.03 * l)], l * 0.022, { m, taper: 0.7, seg: 10 })
  }
  chain(pts: THREE.Vector3[], r: number) {
    if (this.metal === 'grass') { this.wire(pts, r * 0.8); return }
    const c = new THREE.CatmullRomCurve3(pts), n = Math.round(c.getLength() / (r * 2.5)), up = V(0, 0, 1), q = new THREE.Quaternion(), m = new THREE.Matrix4()
    for (let i = 0; i <= n; i++) { const t = i / n, tan = c.getTangentAt(t); q.setFromUnitVectors(V(1, 0, 0), tan); m.compose(c.getPointAt(t), q, V(1, 1, 1)); this.put(new THREE.TorusGeometry(r, r * 0.3, 5, 10).scale(1.35, 0.85, 1).rotateX(i % 2 ? Math.PI / 2 * 0.85 : 0.15), '#fff', m) }
    void up
  }
  done(q: number) {
    const g = new THREE.Group(), geo = mergeGeometries(this.parts.map(p => p.index ? p.toNonIndexed() : p))!, me = new THREE.Mesh(geo, metalMaterial(this.metal, q)); me.castShadow = true; me.receiveShadow = this.metal === 'grass'; g.add(me, ...this.stones)
    const b = new THREE.Box3().setFromObject(me), s = 1 / Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z), inner = new THREE.Group(); inner.add(...g.children)
    inner.scale.setScalar(s); inner.position.set(-(b.max.x + b.min.x) / 2 * s, -b.min.y * s, -(b.max.z + b.min.z) / 2 * s); return new THREE.Group().add(inner)
  }
}
function tube(c: THREE.Curve<THREE.Vector3>, seg: number, r: number, rad: number, closed: boolean, taper: number) {
  const g = new THREE.TubeGeometry(c, seg, r, rad, closed)
  if (taper) { const p = g.attributes.position, v = V(0, 0, 0), ce = V(0, 0, 0); for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, ce); const k = 1 - taper * Math.pow(Math.abs(i / seg * 2 - 1), 3); for (let j = 0; j <= rad; j++) { const q = i * (rad + 1) + j; v.fromBufferAttribute(p, q).sub(ce).multiplyScalar(k).add(ce); p.setXYZ(q, v.x, v.y, v.z) } } }
  return g
}
const at = (x: number, y: number, z: number, rz = 0, ry = 0, rx = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)
const circle = (n: number, f: (a: number) => THREE.Vector3) => Array.from({ length: n }, (_, i) => f(i / n * Math.PI * 2))

const cache = new Map<string, THREE.Object3D>()
/** A new object for a piece. ~1 unit on its longest side, origin at bottom centre, face to +z. Geometry is shared between copies. */
export function buildPiece(p: Piece): THREE.Object3D {
  const key = JSON.stringify(p); let o = cache.get(key)
  if (!o) { o = make(p); cache.set(key, o); if (cache.size > 80) cache.delete(cache.keys().next().value!) }
  return o.clone()
}
function make(p: Piece) {
  const s = new Smith(p.metal), [a, b, c] = p.stones, n = p.stones.length, d = p.detail, F = V(0, 0, 1), side = hash(key(p)) % 2 ? 1 : -1
  if (p.form === 'ring') {
    const R = 0.36
    if (p.metal === 'grass') s.wire(circle(40, t => V(Math.cos(t) * R, Math.sin(t) * R, 0)), 0.042, { closed: true })
    else {
      // a comfortable band: rounded outside, wider at the shoulders
      const g = new THREE.TorusGeometry(R, 0.04, 12, 72), q = g.attributes.position
      for (let i = 0; i < q.count; i++) { const an = Math.atan2(q.getY(i), q.getX(i)), top = Math.max(0, Math.sin(an)), k = 1.25 + top * top * (n > 1 ? 0.9 : 0.35); q.setZ(i, q.getZ(i) * k) } g.computeVertexNormals(); s.put(g)
      if (d !== 'plain') for (const z of [-1, 1]) s.wire(circle(40, t => V(Math.cos(t) * (R + 0.012), Math.sin(t) * (R + 0.012), z * (0.052 + 0.02 * Math.max(0, Math.sin(t))))), 0.011, { closed: true })
    }
    if (n === 2) { s.set(a, V(-0.115, R + 0.12, 0.05), V(-0.22, 1, 0.12), 0.145, V(1, 0, 1)); s.set(b, V(0.125, R + 0.115, -0.05), V(0.24, 1, -0.05), 0.13, V(1, 0, 1)) }
    else { s.set(a, V(0, R + 0.17, 0), V(0, 1, 0), 0.19, F); if (n === 3) for (const [g, k] of [[b, -1], [c, 1]] as const) { const t = Math.PI / 2 - k * 0.62; s.set(g, V(Math.cos(t) * (R + 0.075), Math.sin(t) * (R + 0.075), 0), V(Math.cos(t), Math.sin(t), 0), 0.1, F) } }
    if (d !== 'plain') for (const k of [-1, 1]) {
      const t = Math.PI / 2 - k * (n === 1 ? 0.5 : 0.92), O = V(Math.cos(t) * (R + 0.05), Math.sin(t) * (R + 0.05), 0), Y = F, X = V(k * Math.sin(t), -k * Math.cos(t), 0), Z = new THREE.Vector3().crossVectors(X, Y)
      s.ornament(d, 0.3, new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(O), 0.021)
      if (d === 'filigree') s.ornament(d, 0.17, at(k * 0.2, R - 0.02, 0.055, k > 0 ? -1.0 : Math.PI + 1.0), 0.016)
    }
  } else if (p.form === 'pendant') {
    const top = 0.36
    s.chain(Array.from({ length: 25 }, (_, i) => { const t = i / 24 * Math.PI * 2; return V(Math.sin(t) * 0.27 * (1 - 0.32 * Math.cos(t / 2) ** 8 - 0.32 * Math.sin(t / 2 + Math.PI / 2) ** 8), top + 0.31 - Math.cos(t) * 0.3, -0.02 - 0.05 * Math.sin(t / 2)) }), 0.0125)
    s.wire(circle(14, t => V(0, top - 0.005 + Math.sin(t) * 0.03, Math.cos(t) * 0.024)), 0.011, { closed: true }); s.bead(V(0, top - 0.045, 0), 0.016)
    const big = n === 1 ? 0.15 : 0.12; let y = top - 0.05 - big * 1.12; s.set(a, V(0, y, 0), F, big)
    if (n === 1) { s.wire([V(0, y - big * 1.1, 0), V(0, y - big * 1.3, 0)], 0.01); s.bead(V(0, y - big * 1.38, 0), 0.02) }
    else { s.set(b, V(n === 3 ? -0.055 : 0, y - big * 1.12 - 0.07, 0), F, 0.062); if (c) s.set(c, V(0.065, y - big * 1.12 - 0.085, 0), F, 0.052) }
    if (d !== 'plain') { s.ornament(d, 0.17, at(big * 0.98, y, -0.015, 0.25), 0.015); s.ornament(d, 0.17, at(-big * 0.98, y, -0.015, Math.PI - 0.25), 0.015) }
  } else if (p.form === 'earrings') {
    for (const k of [-1, 1]) {
      const x = k * 0.23, M = (y: number, rz: number) => at(x, y, -0.01, rz)
      s.wire([V(x, 0.64, 0), V(x, 0.76, 0.03), V(x, 0.85, -0.01), V(x, 0.8, -0.085), V(x, 0.62, -0.1)], 0.012, { seg: 26 }); s.bead(V(x, 0.63, 0), 0.022)
      const main = n === 1 ? 0.13 : 0.11, st = k === -side || n < 3 ? [a, b, c] : [a, c, b]; let y = 0.6 - main * 1.1
      s.set(st[0], V(x, y, 0), F, main); if (d !== 'plain') { s.ornament(d, 0.115, M(y + 0.02, 0.55), 0.012); s.ornament(d, 0.115, M(y + 0.02, Math.PI - 0.55), 0.012) }
      y -= main * 1.15
      for (const g of st.slice(1, n)) { s.wire([V(x, y + 0.01, 0), V(x, y - 0.03, 0)], 0.009); y -= 0.03 + 0.07; s.set(g, V(x, y, 0), F, 0.065); y -= 0.075 }
      s.bead(V(x, y - 0.025, 0), 0.02)
    }
  } else if (p.form === 'brooch') {
    const O = 0.32, tilt = 0
    s.wire(circle(44, t => V(Math.cos(t) * 0.42, O + Math.sin(t) * 0.29, tilt)), 0.03, { closed: true }); s.wire(circle(44, t => V(Math.cos(t) * 0.35, O + Math.sin(t) * 0.225, 0.012)), 0.013, { closed: true })
    if (p.metal !== 'grass') for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 2; s.bead(V(Math.cos(t) * 0.386, O + Math.sin(t) * 0.257, 0.016), 0.0125) }
    const pl = n === 1 ? [[0, 0, 0.165]] : n === 2 ? [[-0.09, 0.035, 0.12], [0.12, -0.035, 0.1]] : [[0, 0.02, 0.135], [-0.2, -0.045, 0.078], [0.2, -0.045, 0.078]]
    pl.forEach(([x, y, r], i) => s.set(p.stones[i], V(x, O + y, 0.04 + r * 0.35), V(x * 0.6, y * 0.5 + 0.05, 1), r, V(n === 1 ? 1 : 0.4, 1, 0)))
    s.wire([V(-0.36, O - 0.02, -0.045), V(0, O - 0.03, -0.06), V(0.37, O - 0.02, -0.045)], 0.014)                                          // the pin
    if (d === 'plain') for (const k of [-1, 1]) s.wire([V(k * 0.16, O, 0), V(k * 0.35, O, 0)], 0.018)
    else for (const k of [0, 1]) { const t = k * Math.PI; s.ornament(d, 0.25, at(k ? -0.13 : 0.13, O + 0.09, 0.03, t + (k ? -0.35 : 0.35)), 0.016); s.ornament(d, 0.25, at(k ? -0.13 : 0.13, O - 0.09, 0.03, t + (k ? 0.35 : -0.35)), 0.016) }
  } else if (p.form === 'circlet') {
    const R = 0.47, open = 0.55, arc = (y: (t: number) => number, r = R) => Array.from({ length: 41 }, (_, i) => { const t = -Math.PI / 2 + open + i / 40 * (Math.PI * 2 - open * 2); return V(Math.cos(t) * r, y(Math.pow(Math.max(0, Math.cos((t - Math.PI / 2) / 1)), 3)), Math.sin(t) * r) })
    s.wire(arc(f => 0.12 - f * 0.03), 0.022); s.wire(arc(f => 0.175 + f * 0.16), 0.016)
    for (const e of [open, -open]) s.bead(V(Math.cos(-Math.PI / 2 + e) * R, 0.145, Math.sin(-Math.PI / 2 + e) * R), 0.042)
    for (let i = 1; i < 16; i++) { const t = -Math.PI / 2 + open + i / 16 * (Math.PI * 2 - open * 2), f = Math.max(0, Math.cos(t - Math.PI / 2)) ** 3; if (Math.abs(t - Math.PI / 2) > 0.3) s.wire([V(Math.cos(t) * R, 0.12 - f * 0.03, Math.sin(t) * R), V(Math.cos(t) * R, 0.175 + f * 0.16, Math.sin(t) * R)], 0.009, { seg: 3 }) }
    const put = (g: Gem, th: number, y: number, r: number) => { const t = Math.PI / 2 - th; s.set(g, V(Math.cos(t) * (R + 0.02), y, Math.sin(t) * (R + 0.02)), V(Math.cos(t), 0.12, Math.sin(t)), r) }
    put(a, 0, 0.235, 0.115); if (b) { put(b, -0.42, 0.19, 0.068); put(c ?? b, 0.42, 0.19, 0.068) }
    if (d !== 'plain') for (const k of [-1, 1]) for (const [th, L] of [[b ? 0.6 : 0.3, 0.2], [b ? 1.02 : 0.78, 0.16]]) { const t = Math.PI / 2 - k * th, X = V(k * Math.sin(t), 0.12, -k * Math.cos(t)).normalize(), Z = V(Math.cos(t), 0, Math.sin(t)), Y = new THREE.Vector3().crossVectors(Z, X); s.ornament(d, L, new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(Math.cos(t) * (R + 0.025), 0.2, Math.sin(t) * (R + 0.025)), 0.014) }
  } else {
    const R = 0.45, el = (t: number, y: number, r = R) => V(Math.cos(t) * r, 0.16 + y, Math.sin(t) * r * 0.86)
    if (p.metal === 'grass') s.wire(circle(48, t => el(t, 0)), 0.042, { closed: true })
    else { s.wire(circle(48, t => el(t, 0.05)), 0.02, { closed: true }); s.wire(circle(48, t => el(t, -0.05)), 0.02, { closed: true }); for (let i = 0; i < 30; i++) { const t = i / 30 * Math.PI * 2; i % 2 ? s.bead(el(t, 0), 0.024) : s.wire([el(t, 0.05), el(t, -0.05)], 0.011, { seg: 2 }) } }
    const put = (g: Gem, th: number, r: number) => { const t = Math.PI / 2 - th; s.set(g, el(t, 0, R + 0.03), V(Math.cos(t), 0.18, Math.sin(t)), r) }
    put(a, 0, 0.13); if (b) { put(b, -0.46, 0.082); put(c ?? b, 0.46, 0.082) }
    if (d !== 'plain') for (const k of [-1, 1]) { const t = Math.PI / 2 - k * (b ? 0.7 : 0.36), X = V(k * Math.sin(t), 0, -k * Math.cos(t) * 0.86).normalize(), Z = V(Math.cos(t), 0, Math.sin(t)).normalize(); s.ornament(d, 0.24, new THREE.Matrix4().makeBasis(X, new THREE.Vector3().crossVectors(Z, X), Z).setPosition(el(t, 0, R + 0.04)), 0.017) }
  }
  return s.done(p.quality)
}
const key = (p: Piece) => p.form + p.stones.join() + p.detail
