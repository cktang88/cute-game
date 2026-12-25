import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { studioEnv } from '../painted.ts'
import { uniforms } from '../../core/uniforms.ts'
import { cutOf, hash, type Cut, type Detail, type Finish, type Gem, type Metal, type Piece, type Setting } from './spec.ts'
import { depthOf, isRound, jewelLight, rimOf, stoneMesh } from './gems.ts'

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
// ---------------------------------------------------------------- materials
export { studioEnv }
const mats = new Map<string, THREE.MeshStandardMaterial>()
export function metalMaterial(m: Metal, q: number, f: Finish = 'bright') {
  const old = f === 'old' && m !== 'grass', k = m + (m === 'grass' ? '' : q) + (old ? 'old' : ''); let r = mats.get(k); if (r) return r
  r = m === 'grass' ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 })
    : new THREE.MeshStandardMaterial({ color: old ? m === 'gold' ? '#f3a83a' : '#b4bac2' : m === 'gold' ? '#ffc35a' : '#d3d9e2', metalness: 1, roughness: old ? 0.44 - q * 0.04 : [0.24, 0.13, 0.07][q], envMap: studioEnv() })
  if (m !== 'grass') r.onBeforeCompile = sh => {
    // metal is nothing but what it reflects, so it reads the studio itself, sharp, and not the small blurred copy
    sh.uniforms.uStudio = { value: studioEnv() }
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uStudio;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 rd = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix); vec2 su = vec2(atan(rd.z, rd.x) * .15915494 + .5, asin(clamp(rd.y, -1., 1.)) * .31830989 + .5);
        float fr = pow(1. - saturate(dot(normal, geometryViewDir)), 5.), lod = sqrt(material.roughness) * 6. - .8 + log2(1. + length(fwidth(normal)) * 24.) * .5;
        reflectedLight.indirectSpecular = mix(material.specularColorBlended, vec3(1.), fr * .6) * textureLod(uStudio, su, max(0., lod)).rgb * envMapIntensity; }`)
    // old gold: a soft skin of hammer marks and sand, fixed to the piece
    if (!old) return
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 q = vObj*58.; vec3 a = sin(q+sin(q.yzx*.63)*1.7), b = fract(sin(vec3(dot(floor(vObj*420.),vec3(12.99,78.23,37.7)),dot(floor(vObj*420.),vec3(39.3,11.1,83.1)),dot(floor(vObj*420.),vec3(73.1,52.2,9.1))))*43758.5)-.5; normal = normalize(normal + a*.075 + b*.10); }')
  }
  if (m !== 'grass') r.customProgramCacheKey = () => 'jw-metal' + (old ? '-old' : '')
  mats.set(k, r); return r
}
/** Pearl, enamel and silk: the things a piece is made of that are neither metal nor stone. */
function extra(k: 'pearl' | 'enamel' | 'silk') {
  let r = mats.get(k); if (r) return r
  r = k === 'pearl' ? new THREE.MeshPhysicalMaterial({ color: '#cfc0b6', roughness: 0.34, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.18, sheen: 0.6, sheenColor: new THREE.Color('#ffc9d8'), sheenRoughness: 0.4, envMap: studioEnv() })
    : k === 'enamel' ? new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.06, envMap: studioEnv(), side: THREE.DoubleSide })
      : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })
  mats.set(k, r); return r
}
const amp = (k: string) => k.startsWith('silver') ? 0.5 : k === 'pearl' ? 0.2 : k === 'enamel' ? 0.3 : k === 'silk' ? 0.2 : 0.72
/** Keeps metal and stones in step with the hour. Called once a frame by the shop. */
export function jewelTick() {
  jewelLight.value = 1 - 0.52 * uniforms.uNight.value
  for (const [k, m] of mats) if (k !== 'grass') m.envMapIntensity = amp(k) * jewelLight.value
}
/** Lights metal and stones as if at noon for one render elsewhere (the bench). Returns the undo. */
export function jewelLightOverride(v: number) { const a = jewelLight.value, set = (x: number) => { jewelLight.value = x; for (const [k, m] of mats) if (k !== 'grass') m.envMapIntensity = (amp(k) < 0.4 ? amp(k) * 1.4 : 1.05) * x }; set(v); return () => set(a) }
// ---------------------------------------------------------------- smithing
const GRASS = ['#9db05a', '#b9c06a', '#c9bd78', '#7f9a4a'], WOOD = ['#a8937a', '#8d7862', '#c2b096']
type Stone = { g: Gem; cut: Cut }
/** Kingfisher blue: teal at the root, deep sky at the tip, a little uneven like real enamel. */
const BLUE = ['#0a5f8f', '#0f86b4', '#123f9c'].map(c => new THREE.Color(c))
class Smith {
  parts: THREE.BufferGeometry[] = []; stones: THREE.Object3D[] = []; n = 0; en: THREE.BufferGeometry[] = []; pl: THREE.BufferGeometry[] = []; silk: THREE.BufferGeometry[] = []; glaze = false
  constructor(public metal: Metal, public setting: Setting | undefined, public finish: Finish, public thread = '#c1272d') {}
  /** Parts made inside take the enamel, when the piece is enamelled. */
  enamel(f: () => void) { this.glaze = this.finish === 'kingfisher' && this.metal !== 'grass'; f(); this.glaze = false }
  tinted(g: THREE.BufferGeometry, to: THREE.BufferGeometry[], c: (x: number, y: number, z: number, o: THREE.Color) => void, m?: THREE.Matrix4) {
    if (m) g.applyMatrix4(m); const p = g.attributes.position, a = new Float32Array(p.count * 3), o = new THREE.Color()
    for (let i = 0; i < p.count; i++) { c(p.getX(i), p.getY(i), p.getZ(i), o); a.set([o.r, o.g, o.b], i * 3) } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); to.push(g)
  }
  /** One head of white lavender, from `a` leaning to `b`: a green stem, and buds in rings that get smaller. */
  lavender(a: THREE.Vector3, b: THREE.Vector3, size: number) {
    const d = b.clone().sub(a), L = d.length(); d.normalize(); const u = V(0.3, 0.1, 1).cross(d).normalize(), w = d.clone().cross(u), leaf = new THREE.Color('#7f9a6c'), white = new THREE.Color('#fffdf6'), lilac = new THREE.Color('#cfc6e6'), c = new THREE.CatmullRomCurve3([a.clone().addScaledVector(d, -L * 0.45), a, b])
    this.tinted(tube(c, 10, size * 0.16, 5, false, 0.4), this.silk, (_x, _y, _z, o) => { o.copy(leaf) })
    for (let i = 0; i < 6; i++) { const t = i / 5, n = i > 4 ? 1 : 5, R = size * (0.85 - t * 0.5); for (let j = 0; j < n; j++) { const q = j / n * 6.283 + i * 0.63, dir = u.clone().multiplyScalar(Math.cos(q)).addScaledVector(w, Math.sin(q)), p = a.clone().addScaledVector(d, L * (0.08 + t * 0.95)).addScaledVector(dir, n > 1 ? R * 0.75 : 0), up = d.clone().addScaledVector(dir, 0.75).normalize(), m = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), up), V(1, 1, 1)); this.tinted(new THREE.SphereGeometry(size * (0.5 - t * 0.14), 7, 5).scale(0.8, 1.5, 0.8), this.silk, (_x, y, _z, o) => { o.copy(lilac).lerp(white, Math.max(0, Math.min(1, 0.55 + y / size))) }, undefined); this.silk[this.silk.length - 1].applyMatrix4(m) } }
  }
  pearl(p: THREE.Vector3, r: number, m?: THREE.Matrix4) { const g = new THREE.SphereGeometry(r, 14, 10).translate(p.x, p.y, p.z); if (m) g.applyMatrix4(m); g.deleteAttribute('uv'); this.pl.push(g) }
  cord(pts: THREE.Vector3[], r: number, closed = false, m?: THREE.Matrix4, seg = 0) {
    const c = new THREE.CatmullRomCurve3(pts, closed), L = c.getLength(), d = new THREE.Color(this.thread), l = d.clone().offsetHSL(0.01, 0, 0.09)
    this.tinted(new THREE.TubeGeometry(c, seg || Math.min(160, Math.round(L / r * 1.1)), r, 6, closed), this.silk, (x, y, z, o) => { o.copy(d).lerp(l, 0.5 + 0.5 * Math.sin((x + y * 1.3 + z) / r * 1.6)) }, m)
  }
  /** A silk tassel hanging from p, L long: metal cap, bound neck, loose skirt. */
  tassel(p: THREE.Vector3, L: number) {
    const r = L * 0.13; this.put(new THREE.LatheGeometry([[0, 0], [0.45, -0.05], [0.85, -0.45], [1.05, -1.0], [0.9, -1.1]].reverse().map(q => new THREE.Vector2(q[0] * r, q[1] * r)), 20).translate(p.x, p.y, p.z)); this.bead(V(p.x, p.y + r * 0.35, p.z), r * 0.42)
    for (let i = 0; i < 34; i++) { const a = i * 2.39996, q = Math.sqrt((i + 0.5) / 34), x = Math.cos(a) * q * r, z = Math.sin(a) * q * r, l = L * (0.97 + 0.06 * Math.sin(i * 7.1)); this.cord([V(p.x + x * 0.85, p.y - r * 0.9, p.z + z * 0.85), V(p.x + x * 0.8, p.y - L * 0.35, p.z + z * 0.8), V(p.x + x * 1.0, p.y - L * 0.7, p.z + z * 1.0), V(p.x + x * 1.25, p.y - l, p.z + z * 1.25)], r * 0.15, false, undefined, 8) }
    this.wire(circle(16, t => V(p.x + Math.cos(t) * r * 0.86, p.y - r * 1.5, p.z + Math.sin(t) * r * 0.86)), r * 0.13, { closed: true })
  }
  /** Endless flat knot in silk, radius R, in the xy plane. */
  knot(R: number, m: THREE.Matrix4) { this.cord(Array.from({ length: 96 }, (_, i) => { const t = i / 96 * Math.PI * 6, q = R * (0.62 + 0.38 * Math.cos(t * 4 / 3)); return V(Math.cos(t) * q, Math.sin(t) * q, Math.sin(t * 8 / 3) * R * 0.09) }), R * 0.1, true, m) }
  /** A domed plate whose outline is a union of circles (clouds, ruyi heads, locks), with a wire around it. Faces +z. */
  plate(cs: number[][], cx: number, cy: number, th: number, wire: number, m: THREE.Matrix4, back = true, inset = 0) {
    const N = 120, edge = Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a); let q = 0; for (const [x, y, r] of cs) { const ox = cx - x, oy = cy - y, b = ox * dx + oy * dy, d = b * b - ox * ox - oy * oy + r * r; if (d > 0) q = Math.max(q, -b + Math.sqrt(d)) } return V(cx + dx * q, cy + dy * q, 0) }), M = 6, pos: number[] = [], idx: number[] = []
    for (const s of back ? [1, -1] : [1]) for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) { const t = j / M, e = edge[i]; pos.push(cx + (e.x - cx) * t, cy + (e.y - cy) * t, s * th * (0.35 + 0.65 * (1 - t ** 5))) }
    for (let s = 0; s < (back ? 2 : 1); s++) for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const o = s * (M + 1) * N, a = o + j * N + i, b = o + j * N + (i + 1) % N, c = a + N, d = b + N; s ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); this.put(g, GRASS[this.n++ % 4], m)
    const gz = this.glaze; this.glaze = false; this.wire(edge, wire, { closed: true, m, wood: true, seg: N }); if (inset) this.wire(edge.map(e => V(cx + (e.x - cx) * inset, cy + (e.y - cy) * inset, th * 0.86)), wire * 0.55, { closed: true, m, wood: true, seg: N }); this.glaze = gz
  }
  /** A ruyi cloud head pointing along +x, L long. */
  ruyi(L: number, m: THREE.Matrix4) {
    this.enamel(() => this.plate([[0.3, 0.27, 0.25], [0.3, -0.27, 0.25], [0.62, 0, 0.34], [0.2, 0, 0.2]].map(q => q.map(v => v * L)), 0.4 * L, 0, 0.09 * L, 0.035 * L, m))
    for (const k of [-1, 1]) this.wire(Array.from({ length: 16 }, (_, i) => { const t = i / 15, a = t * Math.PI * 2.6 - 0.5, q = 0.17 * (1 - t * 0.8); return V((0.3 + Math.cos(a) * q) * L, k * (0.27 + Math.sin(a) * q) * L, 0.1 * L) }), 0.025 * L, { m, taper: 0.3, wood: true })
  }
  /** Lotus petal, from its root at the origin out along +x and curling up +z. */
  petal(L: number, W: number, rise: number, m: THREE.Matrix4) {
    if (this.metal !== 'grass') { // gold wire round the edge and up the veins, as cloisonne has
      const gz = this.glaze; this.glaze = false; const P = (t: number, v: number, o = 0) => { const w = Math.pow(Math.sin(Math.pow(t, 0.62) * Math.PI), 0.8) * W * (1 - 0.1 * t) + 0.02 * W; return V(L * Math.sin(t * 1.5), v * w, rise * (1 - Math.cos(t * 1.75)) * 0.85 + v * v * w * 0.55 + o * L) }, line = (q: THREE.Vector3[], seg: number, r: number) => this.put(tube(new THREE.CatmullRomCurve3(q), seg, r * L, 4, false, 0.4), '#fff', m)
      line([0.04, 0.2, 0.4, 0.62, 0.8, 0.93, 1].map(t => P(t, 1)).concat([0.93, 0.8, 0.62, 0.4, 0.2, 0.04].map(t => P(t, -1))), 26, 0.017); for (const v of gz ? [-0.42, 0, 0.42] : [0]) line([0.1, 0.4, 0.7, v ? 0.82 : 0.92].map((t, i) => P(t, v * (i === 3 ? 0.5 : 1), 0.013)), 7, 0.009); this.glaze = gz
    }
    const nx = 10, ny = 6, pos: number[] = [], idx: number[] = []
    for (const s of [1, -1]) for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const t = i / nx, v = j / ny * 2 - 1, w = Math.pow(Math.sin(Math.pow(t, 0.62) * Math.PI), 0.8) * W * (1 - 0.1 * t) + 0.02 * W; pos.push(L * Math.sin(t * 1.5) , v * w, rise * (1 - Math.cos(t * 1.75)) * 0.85 + v * v * w * 0.55 + s * 0.012 * L * (1 - v * v * 0.8)) }
    const o = (nx + 1) * (ny + 1); for (const s of [0, 1]) for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = s * o + i * (ny + 1) + j, b = a + ny + 1; s ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); this.put(g, GRASS[this.n++ % 4], m)
  }
  /** A ginkgo fan on its stalk. */
  fan(L: number, m: THREE.Matrix4) {
    const na = 36, nr = 6, pos: number[] = [], idx: number[] = [], edge: THREE.Vector3[] = []
    const at = (a: number, t: number, s: number) => { const n = a / 1.12, R = L * 0.62 * (1 - 0.26 * Math.exp(-n * n * 60) - 0.1 * n * n + 0.022 * Math.sin(a * 17)); return V(L * 0.36 + Math.cos(a) * R * t, Math.sin(a) * R * t, (Math.sin(a * 26) * 0.012 * t + Math.sin(a * 2.4 + 0.6) * 0.09 * t * t + s * 0.012) * L) }
    for (const s of [1, -1]) for (let i = 0; i <= na; i++) for (let j = 0; j <= nr; j++) { const p = at((i / na * 2 - 1) * 1.12, j / nr, s); pos.push(p.x, p.y, p.z) }
    const o = (na + 1) * (nr + 1); for (const s of [0, 1]) for (let i = 0; i < na; i++) for (let j = 0; j < nr; j++) { const a = s * o + i * (nr + 1) + j, b = a + nr + 1; s ? idx.push(a, b, a + 1, b, b + 1, a + 1) : idx.push(a, a + 1, b, b, a + 1, b + 1) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); this.enamel(() => this.put(g, GRASS[this.n++ % 4], m))
    for (let i = 0; i <= 30; i++) edge.push(at((i / 30 * 2 - 1) * 1.12, 1, 0)); this.wire([V(L * 0.36, 0, 0), ...edge, V(L * 0.36, 0, 0)], L * 0.018, { m, wood: true, seg: 70 }); this.wire([V(-0.04 * L, -0.03 * L, 0), V(L * 0.2, 0.02 * L, 0.01 * L), V(L * 0.38, 0, 0)], L * 0.03, { m, wood: true, seg: 10 })
  }
  put(g: THREE.BufferGeometry, color = '#ffffff', m?: THREE.Matrix4) {
    if (this.glaze) { const k = 9.7; this.tinted(g, this.en, (x, y, z, o) => { const v = Math.sin(x * k + y * 4.1) * 0.5 + Math.sin(y * k * 1.3 - z * 7) * 0.5; o.copy(BLUE[1]).lerp(v > 0 ? BLUE[0] : BLUE[2], Math.abs(v) * 0.75) }, m); return }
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
  /** How high above a band a stone must sit for its seat to rest on the metal. */
  seat({ cut }: Stone, size: number) { const k = this.setting ?? 'claw', d = depthOf(cut), lo = k === 'lotus' && size > 0.095 ? Math.min(0.78, d + 0.12) * 0.74 + 0.1 : (k === 'rim' || k === 'pearls' || k === 'ruyi') && cut !== 'bead' && cut !== 'gourd' ? Math.min(0.36, d * 0.5 + 0.2) + 0.02 : isRound(cut) && cut !== 'bead' && cut !== 'gourd' ? d + 0.12 : k === 'moongate' ? 0.6 : 0.78; return 0.035 + lo * size }
  /** Sets a stone with its table facing `dir`; `long` runs the stone's longer axis (and a pear's point). */
  set({ g, cut }: Stone, at: THREE.Vector3, dir: THREE.Vector3, full: number, long = V(0, 1, 0)) {
    const small = full < 0.095, round = isRound(cut), want = this.setting ?? (cut === 'dome' ? 'rim' : 'claw')
    const kind: Setting = small ? want === 'pearls' || want === 'ruyi' ? 'rim' : want === 'moongate' || want === 'lotus' ? 'claw' : want : want, size = full * { claw: 1, rim: 0.96, pearls: 0.82, lotus: 0.74, ruyi: 0.7, moongate: 0.72, unseen: 1.03 }[kind]
    const y = dir.clone().normalize(), z = long.clone().addScaledVector(y, -long.dot(y)).normalize(), x = new THREE.Vector3().crossVectors(y, z), base = new THREE.Matrix4().makeBasis(x, y, z).setPosition(at)
    const m = kind === 'moongate' ? base.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.42 * size)) : base
    const st = stoneMesh(g, cut); st.applyMatrix4(m.clone().multiply(new THREE.Matrix4().makeScale(size, size, size))); this.stones.push(st)
    /** a point beside the stone: k times its outline, plus `out` */
    const by = (a: number, k: number, yy: number, out = 0) => { const q = rimOf(cut, a) * k + out; return V(Math.cos(a) * q * size, yy * size, Math.sin(a) * q * size) }, ell = (k: number, yy: number, n = 40, out = 0) => Array.from({ length: n }, (_, i) => by(i / n * Math.PI * 2, k, yy, out)), dp = depthOf(cut)
    /** even steps along the outline, not in angle, so rows of beads stay regular */
    const along = (n: number, k: number, yy: number, out: number) => new THREE.CatmullRomCurve3(ell(k, yy, 72, out), true).getSpacedPoints(n).slice(0, n), girth = Array.from({ length: 48 }, (_, i) => rimOf(cut, i / 48 * Math.PI * 2)).reduce((a, b) => a + b, 0) / 48 * Math.PI * 2
    const loft = (prof: number[][]) => {
      const N = 72, pos: number[] = [], idx: number[] = []; for (const [k, yy] of prof) for (let i = 0; i < N; i++) { const p = by(i / N * Math.PI * 2, 1, yy, k); pos.push(p.x, p.y, p.z) }
      for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N; idx.push(a, a + N, b, b, a + N, b + N) } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setIndex(idx); ge.computeVertexNormals(); this.put(ge, '#fff', m)
    }
    const collar = (beads: boolean) => {
      const lo = -Math.min(0.36, dp * 0.5 + 0.2)
      if (this.metal === 'grass') { this.wire(ell(1, -0.05, 28, 0.08), size * 0.13, { closed: true, m }); this.wire(ell(0.8, lo + 0.06, 28), size * 0.1, { closed: true, m }) }
      else { loft([[-0.55, lo + 0.05], [0.01, lo + 0.03], [0.08, lo + 0.12], [0.09, 0.05], [0.05, 0.12], [-0.01, 0.1], [0.0, -0.08], [-0.5, lo + 0.08]]); if (round && dp > 0.45) loft([[0.02, lo + 0.08], [-0.35, -dp * 0.62], [-0.8, -dp - 0.06], [-0.97, -dp - 0.07]]); if (beads) for (const p of along(Math.round(girth * 3.6), 1, lo + 0.13, 0.12)) this.bead(p, size * 0.062, m) }
    }
    const claws = (N: number, r: number) => {
      const lo = -Math.min(0.72, dp * 0.8 + 0.06), mid = lo * 0.5, tip = cut === 'bead' ? 0.42 : 0.25, inn = cut === 'bead' ? 0.93 : 0.86; if (!round) { this.wire(ell(0.74, mid, 28), size * r, { closed: true, m, seg: 36 }); this.wire(ell(0.42, lo + 0.04, 28), size * r * 0.86, { closed: true, m, seg: 24 }) } else this.wire(ell(0.7, lo, 28), size * r, { closed: true, m, seg: 32 })
      const start = cut === 'pear' || cut === 'marquise' ? Math.PI / 2 : Math.PI / N, near = (a: number) => a
      for (let i = 0; i < N; i++) { const a = near(start + i / N * Math.PI * 2); this.wire([by(a, round ? 0.7 : 0.38, lo), by(a, round ? 0.95 : 0.74, mid - 0.02), by(a, 1.03, -0.02), by(a, 1.0, tip * 0.6, 0.01), by(a, inn, tip)], size * r, { m, seg: 12, wood: true }); if (this.metal !== 'grass') this.bead(by(a, inn, tip), size * r * 1.22, m) }
    }
    /** polished Chinese shapes are bound rather than clawed: gold around jade */
    const bind = () => {
      if (cut === 'peace') { for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; for (const o of [-0.07, 0, 0.07]) this.wire(circle(14, t => by(a + o * 1.4, 1, Math.sin(t) * 0.27, -0.37 + Math.cos(t) * 0.42)), size * 0.036, { closed: true, m, seg: 20, wood: true }) } return true }
      if (cut === 'gourd') { this.wire(circle(24, t => V(Math.cos(t) * 0.33 * size, Math.sin(t) * 0.33 * size, 0.25 * size)), size * 0.06, { closed: true, m, wood: true }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; this.wire([V(0, 0, 1.2), V(Math.cos(a) * 0.17, Math.sin(a) * 0.17, 1.06), V(Math.cos(a) * 0.37, Math.sin(a) * 0.37, 0.9)].map(p => p.multiplyScalar(size)), size * 0.05, { m, seg: 8, wood: true }) } this.bead(V(0, 0, 1.2 * size), size * 0.1, m); this.bead(V(0, 0, -1.14 * size), size * 0.08, m); return true }
      if (cut === 'bead') { for (const e of [1, -1]) { for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, q = (t: number, r: number) => V(Math.cos(a) * Math.sin(t) * r * size, Math.sin(a) * Math.sin(t) * r * size, e * Math.cos(t) * r * size); this.wire([q(0.08, 0.98), q(0.35, 0.97), q(0.6, 0.95)], size * 0.075, { m, seg: 8, wood: true }); this.bead(q(0.62, 0.95), size * 0.07, m) } this.bead(V(0, 0, e * size), size * 0.11, m) } return true }
      return false
    }
    if (kind === 'rim') collar(true)
    else if (kind === 'claw') { if (!bind()) claws(size > 0.1 ? 6 : 4, 0.07); else if (dir.y > 0.7) collar(false) }
    else if (kind === 'unseen') { if (!bind()) claws(4, 0.034) }
    else if (kind === 'pearls') { collar(false); const n = Math.round(girth * 2.55); for (const p of along(n, 1, -0.06, 0.25)) this.pearl(p, size * 0.165, m); this.wire(ell(1, -0.17, 40, 0.24), size * 0.05, { closed: true, m, wood: true }) }
    else if (kind === 'lotus') {
      if (!bind()) claws(6, 0.05)
      const lo = -Math.min(0.78, dp + 0.12); for (const [n, len, w, off, up] of [[8, 1.3, 0.42, 0, 0.5], [8, 1.62, 0.42, 0.5, 0.12]]) for (let i = 0; i < n; i++) { const a = (i + off) / n * Math.PI * 2, k = 0.55 + 0.45 * rimOf(cut, a), X = V(Math.cos(a), 0, Math.sin(a)), Y = V(-Math.sin(a), 0, Math.cos(a)); const f = m.clone().multiply(new THREE.Matrix4().makeBasis(X, Y.negate(), V(0, 1, 0)).setPosition(0, (lo - off * 0.1) * size, 0)); this.enamel(() => this.petal(len * k * size * 1.12, w * size * 1.12, (up + Math.abs(lo) * 0.62) * size, f)) }
      this.bead(V(0, lo * size, 0), size * 0.16, m)
    } else if (kind === 'ruyi') { collar(false); const n = 4; for (let i = 0; i < n; i++) { const a = Math.PI / 4 + i / n * Math.PI * 2, X = V(Math.cos(a), 0, Math.sin(a)), Y = V(-Math.sin(a), 0, Math.cos(a)).negate(), p = by(a, 1, -0.04, -0.1); this.ruyi(size * 0.98, m.clone().multiply(new THREE.Matrix4().makeBasis(X, Y, V(0, 1, 0)).setPosition(p))) } for (let i = 0; i < n; i++) this.bead(by(i / n * Math.PI * 2, 1, -0.05, 0.24), size * 0.12, m) }
    else if (kind === 'moongate') {
      if (!bind()) claws(4, 0.05); const R = 1.62 * size, w = (r: number, t: number, yy: number) => this.wire(circle(64, a => V(Math.cos(a) * r, yy * size, Math.sin(a) * r)), t * size, { closed: true, m: base })
      w(R, 0.085, 0); w(R - 0.17 * size, 0.035, 0.02); if (this.metal !== 'grass') for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; this.bead(V(Math.cos(a) * (R - 0.095 * size), 0.03 * size, Math.sin(a) * (R - 0.095 * size)), 0.04 * size, base) }
      for (const a of [-0.9, -Math.PI + 0.9, -Math.PI / 2]) { const p = by(a, 0.95, -0.1), q = V(p.x, p.y, p.z - 0.42 * size), l = Math.hypot(q.x, q.z); this.wire([q, V(q.x / l * R, 0, q.z / l * R)], 0.05 * size, { m: base, seg: 5, wood: true }) }
    }
  }
  /** Ornament growing along +x from the origin, in the xy plane, `L` long. */
  ornament(d: Detail, L: number, m: THREE.Matrix4, r: number) {
    if (d === 'leaf') this.enamel(() => { for (const [x, a, s] of [[0, 0.5, 1], [0.12, -0.42, 0.82]] as const) this.leaf(L * 0.72 * s, m.clone().multiply(new THREE.Matrix4().makeTranslation(L * x, 0, 0)).multiply(new THREE.Matrix4().makeRotationZ(a))) })
    else if (d === 'wave') for (const o of [0, 1]) this.wire(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return V(t * L * 1.05, Math.sin(t * Math.PI * 3 + o * Math.PI) * L * 0.15 * (1 - t * 0.75), o * r * 0.5) }), r * (o ? 0.55 : 0.8), { m, taper: 0.6 })
    else if (d === 'bamboo') {
      const y = (t: number) => Math.sin(t * 1.5) * 0.1 * L; this.wire(Array.from({ length: 8 }, (_, i) => V(i / 7 * L * 0.92, y(i / 7), 0)), r * 1.0, { m, wood: true }); for (const t of [0.12, 0.4, 0.68, 0.98]) { const g = new THREE.TorusGeometry(r * 1.02, r * 0.34, 6, 12).rotateY(Math.PI / 2).translate(t * L * 0.92, y(t), 0); this.put(g, WOOD[1], m) }
      this.enamel(() => { for (const [t, a, k] of [[0.4, 0.75, 0.55], [0.42, 0.3, 0.6], [0.7, -0.62, 0.5], [0.72, -0.2, 0.56], [0.98, 0.35, 0.42]]) this.leaf(L * k, m.clone().multiply(new THREE.Matrix4().makeTranslation(t * L * 0.92, y(t), r * 0.6)).multiply(new THREE.Matrix4().makeRotationZ(a)).multiply(new THREE.Matrix4().makeScale(1, 0.52, 0.9))) })
    } else if (d === 'cloud') {
      this.enamel(() => this.plate([[0.3, 0.02, 0.17], [0.54, 0.12, 0.2], [0.78, 0.02, 0.15], [0.5, -0.05, 0.16], [0.12, -0.04, 0.09]].map(q => q.map(v => v * L)), 0.5 * L, 0.02 * L, r * 0.5, r * 0.5, m))
      const curl = (x: number, yy: number, R: number, a0: number, s: number) => this.wire(Array.from({ length: 20 }, (_, i) => { const t = i / 19, a = a0 + s * t * Math.PI * 2.9, q = R * (1 - t * 0.85); return V((x + Math.cos(a) * q) * L, (yy + Math.sin(a) * q) * L, r * 0.62) }), r * 0.4, { m, taper: 0.3, wood: true })
      curl(0.54, 0.12, 0.15, -2.2, -1); curl(0.3, 0.02, 0.115, -0.6, 1); curl(0.78, 0.02, 0.105, 3.6, -1); this.wire([V(-0.02, -0.05, 0), V(0.14, -0.13, 0), V(0.4, -0.2, 0), V(0.68, -0.17, 0), V(1.06, -0.05, 0)].map(p => p.multiplyScalar(L)), r * 0.55, { m, taper: 0.7 })
    } else if (d === 'ginkgo') { this.fan(L * 0.92, m.clone().multiply(new THREE.Matrix4().makeRotationZ(0.22))); this.fan(L * 0.6, m.clone().multiply(new THREE.Matrix4().makeTranslation(L * 0.06, -L * 0.05, r * 0.7)).multiply(new THREE.Matrix4().makeRotationZ(-0.72))) }
    else if (d === 'knot') { this.knot(L * 0.33, m.clone().multiply(new THREE.Matrix4().makeTranslation(L * 0.42, 0, 0))); this.bead(V(L * 0.04, 0, 0), r * 1.1, m); this.bead(V(L * 0.82, 0, 0), r * 1.3, m); this.bead(V(L * 0.42, 0, 0), r * 0.9, m) }
    else if (d === 'crystal') { // a spray of six-sided points, each cut clean, on a bed of grains
      this.enamel(() => { for (const [a, l, w, x, z] of [[0.04, 1, 0.095, 0, 0.5], [0.42, 0.74, 0.078, 0.02, 0], [-0.36, 0.66, 0.07, 0.02, 0.2], [0.86, 0.46, 0.06, 0, -0.1], [-0.8, 0.4, 0.056, 0, 0]]) {
        const R = w * L, H = l * L, tip = R * 2.3, ps: number[] = [], P = (i: number, X: number, q: number): number[] => { const b = i * Math.PI / 3 + a * 5; return [X, Math.cos(b) * q, Math.sin(b) * q * 0.86] }, top = [H, R * 0.22, R * 0.12]
        for (let i = 0; i < 6; i++) { const c0 = H - tip * (0.82 + (i % 3) * 0.12), c1 = H - tip * (0.82 + ((i + 1) % 6 % 3) * 0.12), A = P(i, 0, R * 0.72), B = P(i + 1, 0, R * 0.72), C = P(i + 1, c1, R), D = P(i, c0, R); ps.push(...A, ...B, ...C, ...A, ...C, ...D, ...D, ...C, ...top) }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.computeVertexNormals(); this.put(g, WOOD[this.n++ % 3], m.clone().multiply(new THREE.Matrix4().makeTranslation(x * L, 0, z * r)).multiply(new THREE.Matrix4().makeRotationZ(a)))
      } }); for (const [x, y, k] of [[0.02, 0.08, 1], [0.04, -0.07, 0.9], [-0.02, 0, 1.1], [0.1, 0.17, 0.6], [0.09, -0.15, 0.55], [0.14, 0.02, 0.6]]) this.bead(V(x * L, y * L, r * 0.6), r * 0.75 * k, m)
    } else if (d === 'moons') { // five moons on one bent wire: the lit part a dome, the rest only a ring
      const T = L * 1.22, y = (x: number) => 0.16 * Math.sin(x * Math.PI) * T; this.wire(Array.from({ length: 12 }, (_, i) => V(i / 11 * T * 0.95, y(i / 11), -r * 0.5)), r * 0.42, { m, wood: true, seg: 24 })
      for (const [x, q, k] of [[0.08, 0.082, 0.45], [0.275, 0.106, 0], [0.525, 0.15, -1], [0.775, 0.106, 0], [0.97, 0.082, 0.45]]) {
        const s = x > 0.6 ? -1 : 1, R = q * T, M = m.clone().multiply(new THREE.Matrix4().makeTranslation(x * T, y(x), 0)), nu = 20, nv = 8, ps: number[] = [], ix: number[] = []
        for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const a = (i / nu - 0.5) * Math.PI, X = Math.cos(a) * (k + (1 - k) * j / nv), Y = Math.sin(a); ps.push(s * X * R, Y * R, Math.sqrt(Math.max(0, 1 - X * X - Y * Y)) * R * 0.55) }
        for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; s > 0 ? ix.push(a, a + 1, b, b, a + 1, b + 1) : ix.push(a, b, a + 1, b, b + 1, a + 1) }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setIndex(ix); g.computeVertexNormals(); this.enamel(() => this.put(g, GRASS[this.n++ % 4], M))
        this.wire(circle(36, t => V(Math.cos(t) * R, Math.sin(t) * R, 0)), r * 0.32, { closed: true, m: M, wood: true }); if (k > -1) this.wire(Array.from({ length: 10 }, (_, i) => { const a = (i / 9 - 0.5) * Math.PI; return V(s * k * Math.cos(a) * R, Math.sin(a) * R, Math.sqrt(Math.max(0, (1 - k * k) * Math.cos(a) ** 2)) * R * 0.55) }), r * 0.2, { m: M, wood: true })
      }
    } else if (d === 'filigree') {
      const sc = (x: number, y: number, R: number, s: number) => this.wire(Array.from({ length: 20 }, (_, i) => { const t = i / 19, a = t * Math.PI * 3.1, q = R * (1 - t * 0.82); return V(x + R - Math.cos(a) * q, y + s * Math.sin(a) * q, 0) }), r * 0.42, { m, taper: 0.35 })
      sc(0, 0, L * 0.24, 1); sc(0, 0, L * 0.24, -1); sc(L * 0.42, L * 0.05, L * 0.15, 1); sc(L * 0.42, -L * 0.05, L * 0.15, -1)
      for (const [x, y, k] of [[0.5, 0, 1], [0.8, 0, 0.9], [0.92, 0, 0.65], [0.36, 0.25, 0.7], [0.36, -0.25, 0.7], [0.66, 0.16, 0.6], [0.66, -0.16, 0.6]]) this.bead(V(x * L, y * L, 0), r * 0.75 * k, m)
    }
  }
  leaf(l: number, m: THREE.Matrix4) {
    const gz = this.glaze, nx = 12, ny = 4, pos: number[] = [], idx: number[] = []
    for (const s of [1, -1]) for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
      const t = i / nx, w = Math.sin(Math.pow(t, 0.75) * Math.PI) * 0.24 * (1 - t * 0.15), v = j / ny * 2 - 1
      const vein = Math.cos((t * 9 - Math.abs(v) * 2.4) * 2) * 0.008 * (1 - Math.abs(v))
      pos.push(t * l, v * w * l + Math.sin(t * 2.4) * 0.06 * l, (Math.abs(v) * 0.09 + Math.sin(t * 3) * 0.07 + s * (0.02 * (1 - v * v) + 0.004) + vein * s) * l)
    }
    const o = (nx + 1) * (ny + 1)
    for (const s of [0, 1]) for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = s * o + i * (ny + 1) + j, b = a + ny + 1; s ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals()
    this.put(g, GRASS[this.n++ % 4], m); this.glaze = false; this.wire([V(-0.05 * l, 0, 0), V(l * 0.4, Math.sin(0.96) * 0.06 * l, 0.085 * l), V(l * 0.96, 0.045 * l, 0.03 * l)], l * 0.022, { m, taper: 0.7, seg: 10 }); this.glaze = gz
  }
  chain(pts: THREE.Vector3[], r: number) {
    if (this.metal === 'grass') { this.wire(pts, r * 0.8); return }
    const c = new THREE.CatmullRomCurve3(pts), n = Math.round(c.getLength() / (r * 2.5)), up = V(0, 0, 1), q = new THREE.Quaternion(), m = new THREE.Matrix4()
    for (let i = 0; i <= n; i++) { const t = i / n, tan = c.getTangentAt(t); q.setFromUnitVectors(V(1, 0, 0), tan); m.compose(c.getPointAt(t), q, V(1, 1, 1)); this.put(new THREE.TorusGeometry(r, r * 0.3, 5, 10).scale(1.35, 0.85, 1).rotateX(i % 2 ? Math.PI / 2 * 0.85 : 0.15), '#fff', m) }
    void up
  }
  done(q: number) {
    const one = (l: THREE.BufferGeometry[]) => mergeGeometries(l.map(p => p.index ? p.toNonIndexed() : p))!, g = new THREE.Group(), me = new THREE.Mesh(one(this.parts), metalMaterial(this.metal, q, this.finish)); me.castShadow = true; me.receiveShadow = this.metal === 'grass'; g.add(me, ...this.stones)
    for (const [l, k] of [[this.en, 'enamel'], [this.pl, 'pearl'], [this.silk, 'silk']] as const) if (l.length) { const x = new THREE.Mesh(one(l), extra(k)); x.castShadow = true; g.add(x) }
    if (body) return g
    const b = new THREE.Box3().setFromObject(g), s = 1 / Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z), inner = new THREE.Group(); inner.add(...g.children)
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
/** While a piece is built to be worn: 'all', or the one earring. Its own small display chain is left off and it keeps its drawing's size. */
let body: '' | 'all' | 'L' | 'R' = ''
export function buildWorn(p: Piece, part: 'all' | 'L' | 'R' = 'all') { body = part; try { return make(p) } finally { body = '' } }
/** Silk that flatters each stone. */
const THREAD: Record<Gem, string> = { quartz: '#2c7f78', amber: '#8a1f2b', amethyst: '#c79a2c', aquamarine: '#c8382f', emerald: '#c8262d', moonstone: '#28508f', sunopal: '#1f6f73', jade: '#c1272d' }
function make(p: Piece) {
  const stones: Stone[] = p.stones.map((g, i) => ({ g, cut: cutOf(p, i) })), s = new Smith(p.metal, p.setting, p.finish ?? 'bright', THREAD[p.stones[0]]), [a, b, c] = stones, n = stones.length, d = p.detail, F = V(0, 0, 1), side = hash(key(p)) % 2 ? 1 : -1
  if (p.form === 'ring') {
    const R = 0.36
    if (p.metal === 'grass') s.wire(circle(40, t => V(Math.cos(t) * R, Math.sin(t) * R, 0)), 0.042, { closed: true })
    else {
      // a comfortable band: rounded outside, wider at the shoulders
      const g = new THREE.TorusGeometry(R, 0.04, 12, 72), q = g.attributes.position
      for (let i = 0; i < q.count; i++) { const an = Math.atan2(q.getY(i), q.getX(i)), top = Math.max(0, Math.sin(an)), k = 1.25 + top * top * (n > 1 ? 0.9 : 0.35); const thin = 0.72 + 0.28 * (0.5 + 0.5 * Math.sin(an)), rr = Math.hypot(q.getX(i), q.getY(i)), n2 = R - 0.03 + (rr - R + 0.03) * thin; q.setXYZ(i, q.getX(i) / rr * n2, q.getY(i) / rr * n2, q.getZ(i) * k * thin) } g.computeVertexNormals(); s.put(g)
      // grain along both edges of the shoulders, and a cut line round the middle that stops short of the stone
      for (const z of [-1, 1]) for (let i = 0; i < 17; i++) for (const e of [-1, 1]) { const t = Math.PI / 2 + e * (0.3 + i * 0.062), w = 0.034 + 0.016 * Math.max(0, Math.sin(t)); s.bead(V(Math.cos(t) * (R + 0.033), Math.sin(t) * (R + 0.033), z * w), 0.0085 * (1 - i * 0.022)) }
      if (d !== 'plain') for (const z of [-1, 1]) s.wire(circle(40, t => V(Math.cos(t) * (R + 0.012), Math.sin(t) * (R + 0.012), z * (0.052 + 0.02 * Math.max(0, Math.sin(t))))), 0.011, { closed: true })
    }
    if (n === 2) { s.set(a, V(-0.12, R + s.seat(a, 0.15) - 0.01, 0.05), V(-0.22, 1, 0.12), 0.15, V(1, 0, 1)); s.set(b, V(0.13, R + s.seat(b, 0.135) - 0.02, -0.05), V(0.24, 1, -0.05), 0.135, V(1, 0, 1)) }
    else { s.set(a, V(0, R + s.seat(a, 0.21), 0), V(0, 1, 0), 0.21, F); if (n === 3) for (const [g, k] of [[b, -1], [c, 1]] as const) { const t = Math.PI / 2 - k * 0.62; s.set(g, V(Math.cos(t) * (R + s.seat(g, 0.094)), Math.sin(t) * (R + s.seat(g, 0.094)), 0), V(Math.cos(t), Math.sin(t), 0), 0.094, F) } }
    if (d !== 'plain') for (const k of [-1, 1]) {
      const t = Math.PI / 2 - k * (n === 1 ? 0.5 : 0.92), O = V(Math.cos(t) * (R + 0.05), Math.sin(t) * (R + 0.05), 0), Y = F, X = V(k * Math.sin(t), -k * Math.cos(t), 0), Z = new THREE.Vector3().crossVectors(X, Y)
      s.ornament(d, 0.3, new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(O), 0.021)
      if (d === 'filigree') s.ornament(d, 0.17, at(k * 0.2, R - 0.02, 0.055, k > 0 ? -1.0 : Math.PI + 1.0), 0.016)
    }
  } else if (p.form === 'pendant') {
    const top = 0.36
    if (!body) s.chain(Array.from({ length: 25 }, (_, i) => { const t = i / 24 * Math.PI * 2; return V(Math.sin(t) * 0.2 * (1 - 0.32 * Math.cos(t / 2) ** 8 - 0.32 * Math.sin(t / 2 + Math.PI / 2) ** 8), top + 0.2 - Math.cos(t) * 0.19, -0.02 - 0.05 * Math.sin(t / 2)) }), 0.0125)
    s.wire(circle(14, t => V(0, top - 0.005 + Math.sin(t) * 0.03, Math.cos(t) * 0.024)), 0.011, { closed: true }); s.bead(V(0, top - 0.045, 0), 0.016)
    const big = n === 1 ? 0.15 : 0.12; let y = top - 0.05 - big * 1.12; s.set(a, V(0, y, 0), F, big)
    if (n === 1) { s.wire([V(0, y - big * 1.1, 0), V(0, y - big * 1.3, 0)], 0.01); s.bead(V(0, y - big * 1.38, 0), 0.02) }
    if (n > 1) for (const x of n === 3 ? [-0.055, 0.065] : [0]) { const y0 = y - big * 1.02; s.wire([V(x * 0.55, y0 + 0.012, 0), V(x, y0 - 0.035, 0)], 0.009, { seg: 6 }); s.wire(circle(12, t => V(x + Math.cos(t) * 0.004, y0 - 0.03 + Math.sin(t) * 0.02, Math.cos(t) * 0.02)), 0.0065, { closed: true, seg: 18 }); s.bead(V(x * 0.55, y0 + 0.004, 0), 0.015) }
    if (n > 1) { s.set(b, V(n === 3 ? -0.055 : 0, y - big * 1.12 - 0.07, 0), F, 0.062); if (c) s.set(c, V(0.065, y - big * 1.12 - 0.085, 0), F, 0.052) }
    if (d === 'knot') { const yy = y - big * 1.12 - (n === 1 ? 0.1 : 0.2); s.cord([V(0, yy + 0.05, 0), V(0, yy - 0.02, 0)], 0.008); s.knot(0.055, at(0, yy - 0.05, 0)); s.tassel(V(0, yy - 0.135, 0), 0.26) }
    else if (d !== 'plain') { s.ornament(d, 0.17, at(big * 0.98, y, -0.015, 0.25), 0.015); s.ornament(d, 0.17, at(-big * 0.98, y, -0.015, Math.PI - 0.25), 0.015) }
  } else if (p.form === 'earrings') {
    for (const k of [-1, 1]) {
      if (body === (k > 0 ? 'R' : 'L')) continue
      const x = k * 0.23, M = (y: number, rz: number) => at(x, y, -0.01, rz)
      s.wire([V(x, 0.64, 0), V(x, 0.76, 0.03), V(x, 0.85, -0.01), V(x, 0.8, -0.085), V(x, 0.62, -0.1)], 0.012, { seg: 26 }); s.bead(V(x, 0.63, 0), 0.022)
      const main = n === 1 ? 0.13 : 0.11, st = k === -side || n < 3 ? [a, b, c] : [a, c, b]; let y = 0.6 - main * 1.1; s.wire([V(x, 0.625, 0), V(x, 0.6 - main * 0.12, 0)], 0.009, { seg: 5 })
      s.set(st[0], V(x, y, 0), F, main); if (d !== 'plain' && d !== 'knot') for (const q of [-1, 1]) s.ornament(d, d === 'moons' ? 0.08 : 0.105, at(x + q * main * (/pear|marquise|gourd/.test(st[0].cut) ? 0.6 : 0.88), y + main * 0.34, -0.01, q > 0 ? 0.36 : Math.PI - 0.36), 0.011)
      y -= main * 1.15
      for (const g of st.slice(1, n)) { s.wire([V(x, y + 0.01, 0), V(x, y - 0.03, 0)], 0.009); y -= 0.03 + 0.07; s.set(g, V(x, y, 0), F, 0.065); y -= 0.075 }
      s.wire([V(x, y + (n === 1 ? 0.03 : 0.02), 0), V(x, y - 0.025, 0)], 0.008, { seg: 5 }); s.bead(V(x, y - 0.025, 0), 0.02); if (d === 'knot') { s.knot(0.045, at(x, y - 0.09, 0)); s.tassel(V(x, y - 0.155, 0), 0.24) }
    }
  } else if (p.form === 'brooch') {
    const O = 0.32, tilt = 0
    s.wire(circle(44, t => V(Math.cos(t) * 0.42, O + Math.sin(t) * 0.29, tilt)), 0.03, { closed: true }); s.wire(circle(44, t => V(Math.cos(t) * 0.35, O + Math.sin(t) * 0.225, 0.012)), 0.013, { closed: true })
    if (p.metal !== 'grass') for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 2; s.bead(V(Math.cos(t) * 0.386, O + Math.sin(t) * 0.257, 0.016), 0.0125) }
    const pl = n === 1 ? [[0, 0, 0.165]] : n === 2 ? [[-0.09, 0.035, 0.12], [0.12, -0.035, 0.1]] : [[0, 0.02, 0.135], [-0.2, -0.045, 0.078], [0.2, -0.045, 0.078]]
    pl.forEach(([x, y, r], i) => s.set(stones[i], V(x, O + y, 0.04 + r * 0.35), V(x * 0.6, y * 0.5 + 0.05, 1), r, V(n === 1 ? 1 : 0.4, 1, 0)))
    s.wire([V(-0.36, O - 0.02, -0.045), V(0, O - 0.03, -0.06), V(0.37, O - 0.02, -0.045)], 0.014)                                          // the pin
    if (d === 'plain') for (const k of [-1, 1]) s.wire([V(k * 0.16, O, 0), V(k * 0.35, O, 0)], 0.018)
    else for (const k of [0, 1]) { const t = k * Math.PI; s.ornament(d, 0.25, at(k ? -0.13 : 0.13, O + 0.09, 0.03, t + (k ? -0.35 : 0.35)), 0.016); s.ornament(d, 0.25, at(k ? -0.13 : 0.13, O - 0.09, 0.03, t + (k ? 0.35 : -0.35)), 0.016) }
  } else if (p.form === 'hairpin') {
    // a long pin rising to the right; the head flowers at the top and two strings tremble under it
    const A = V(-0.56, 0.03, 0), H = V(0.26, 0.56, 0), D = H.clone().sub(A).normalize(), ang = Math.atan2(D.y, D.x), big = n === 1 ? 0.13 : 0.115
    s.wire([A, A.clone().lerp(H, 0.35).add(V(0.006, -0.012, 0)), A.clone().lerp(H, 0.7).add(V(0.004, -0.008, 0)), H], 0.02, { seg: 60, taper: 0.55 }); for (const t of [0.7, 0.74, 0.78]) { const g = new THREE.TorusGeometry(0.022, 0.0075, 8, 18).rotateY(Math.PI / 2).rotateZ(ang), q = A.clone().lerp(H, t); s.put(g.translate(q.x, q.y, 0), WOOD[0]) }
    if (n > 1) { const w = V(-D.y, D.x, 0); s.set(b, H.clone().addScaledVector(w, 0.165).addScaledVector(D, -0.05).setZ(0.02), V(-0.1, 0.1, 1), 0.075, w); if (c) s.set(c, H.clone().addScaledVector(w, -0.165).addScaledVector(D, -0.03).setZ(0.02), V(0.1, -0.1, 1), 0.075, w); s.wire([H.clone().addScaledVector(w, 0.17), H.clone().addScaledVector(D, -0.03), H.clone().addScaledVector(w, c ? -0.17 : -0.02)], 0.013) }
    s.set(a, H.clone().addScaledVector(D, 0.05).setZ(0.05), V(0.05, 0.08, 1), big, D)
    if (d !== 'plain' && d !== 'knot') { s.ornament(d, 0.27, at(H.x + D.x * 0.12, H.y + D.y * 0.12, 0.0, ang + 0.95), 0.015); s.ornament(d, 0.27, at(H.x + D.x * 0.12, H.y + D.y * 0.12, 0.0, ang - 0.55), 0.015); s.ornament(d, 0.2, at(H.x - D.x * 0.1, H.y - D.y * 0.1, 0.0, ang + 2.3), 0.013) }
    if (d === 'knot') { const q = A.clone().lerp(H, 0.8); s.cord([V(q.x, q.y, 0.01), V(q.x + 0.01, q.y - 0.05, 0.02)], 0.008); s.knot(0.055, at(q.x + 0.01, q.y - 0.1, 0.02)); s.tassel(V(q.x + 0.01, q.y - 0.18, 0.02), 0.25) }
    else [[0.02, 0.2], [0.1, 0.27]].forEach(([dx, L], i) => { const x = H.x + dx, y = H.y - 0.1 + dx * 0.55; s.chain([V(x, y, 0.01), V(x + 0.002, y - L * 0.5, 0.012), V(x, y - L, 0.01)], 0.0085); s.pearl(V(x, y - L * 0.5, 0.012), 0.017); s.pearl(V(x, y - L - 0.028, 0.01), i ? 0.031 : 0.026); s.bead(V(x, y - L - 0.002, 0.01), 0.013) })
  } else if (p.form === 'lock') {
    // a ruyi-headed lock on a fine chain, three little bells under it
    const O = 0.36; s.enamel(() => s.plate([[-0.19, 0.075, 0.125], [0.19, 0.075, 0.125], [0, 0.13, 0.13], [-0.1, -0.02, 0.15], [0.1, -0.02, 0.15], [0, -0.13, 0.115]], 0, 0, 0.055, 0.015, at(0, O, 0), true, 0.87))
    if (d === 'plain' || d === 'knot') for (const k of [-1, 1]) for (const [x, y, R, u] of [[0.2, 0.075, 0.055, 1], [0.16, -0.075, 0.04, -1]]) if (!(b && u > 0)) s.wire(Array.from({ length: 18 }, (_, i) => { const t = i / 17, q = 1.2 + t * Math.PI * 2.7, w = R * (1 - t * 0.82); return V(k * (x + Math.cos(q) * w), O + y + u * Math.sin(q) * w, 0.056) }), 0.0062, { taper: 0.4, wood: true })
    for (const k of [-1, 1]) { s.wire(circle(14, t => V(k * 0.245, O + 0.2 + Math.sin(t) * 0.027, Math.cos(t) * 0.022)), 0.009, { closed: true, wood: true }); if (!body) s.chain([V(k * 0.245, O + 0.215, 0), V(k * 0.235, O + 0.38, -0.012), V(k * 0.15, O + 0.52, -0.018), V(0, O + 0.58, -0.02)], 0.0125); s.bead(V(k * 0.243, O + 0.25, 0), 0.022) }
    s.set(a, V(0, O + 0.0, 0.065), F, n === 1 ? 0.115 : 0.1, V(0, 1, 0)); if (b) { s.set(b, V(-0.215, O + 0.03, 0.05), V(-0.2, 0, 1), 0.058); s.set(c ?? b, V(0.215, O + 0.03, 0.05), V(0.2, 0, 1), 0.058) }
    if (d !== 'plain' && d !== 'knot') { s.ornament(d, b ? 0.13 : 0.16, at(0.125, O + (b ? -0.075 : -0.01), 0.05, b ? -0.35 : 0.1), 0.011); s.ornament(d, b ? 0.13 : 0.16, at(-0.125, O + (b ? -0.075 : -0.01), 0.05, Math.PI + (b ? 0.35 : -0.1), 0, 0), 0.011) }
    for (const k of [-1, 0, 1]) { if (d === 'knot' && !k) { s.knot(0.05, at(0, O - 0.3, 0)); s.tassel(V(0, O - 0.37, 0), 0.24); continue } const x = k * 0.115, y = O - (k ? 0.175 : 0.24); s.chain([V(x, y, 0), V(x, y - 0.03, 0), V(x, y - 0.065, 0)], 0.008); s.put(new THREE.LatheGeometry([[0, 0], [0.012, -0.002], [0.022, -0.018], [0.025, -0.04], [0.034, -0.058], [0.03, -0.06], [0.02, -0.04]].reverse().map(q => new THREE.Vector2(q[0], q[1])), 20).translate(x, y - 0.066, 0)); s.bead(V(x, y - 0.13, 0), 0.0125) }
  } else if (p.form === 'circlet') {
    const R = 0.47, open = 0.55, arc = (y: (t: number) => number, r = R) => Array.from({ length: 41 }, (_, i) => { const t = -Math.PI / 2 + open + i / 40 * (Math.PI * 2 - open * 2); return V(Math.cos(t) * r, y(Math.pow(Math.max(0, Math.cos((t - Math.PI / 2) / 1)), 3)), Math.sin(t) * r) })
    s.wire(arc(f => 0.12 - f * 0.03), 0.022); s.wire(arc(f => 0.175 + f * 0.16), 0.016)
    for (const e of [open, -open]) s.bead(V(Math.cos(-Math.PI / 2 + e) * R, 0.145, Math.sin(-Math.PI / 2 + e) * R), 0.042)
    for (let i = 1; i < 16; i++) { const t = -Math.PI / 2 + open + i / 16 * (Math.PI * 2 - open * 2), f = Math.max(0, Math.cos(t - Math.PI / 2)) ** 3; if (Math.abs(t - Math.PI / 2) > 0.3) s.wire([V(Math.cos(t) * R, 0.12 - f * 0.03, Math.sin(t) * R), V(Math.cos(t) * R, 0.175 + f * 0.16, Math.sin(t) * R)], 0.009, { seg: 3 }) }
    const put = (g: Stone, th: number, y: number, r: number) => { const t = Math.PI / 2 - th; s.set(g, V(Math.cos(t) * (R + 0.02), y, Math.sin(t) * (R + 0.02)), V(Math.cos(t), 0.12, Math.sin(t)), r) }
    put(a, 0, 0.235, 0.115); if (b) { put(b, -0.42, 0.19, 0.068); put(c ?? b, 0.42, 0.19, 0.068) }
    if (d !== 'plain') for (const k of [-1, 1]) for (const [th, L] of [[b ? 0.6 : 0.3, 0.2], [b ? 1.02 : 0.78, 0.16]]) { const t = Math.PI / 2 - k * th, X = V(k * Math.sin(t), 0.12, -k * Math.cos(t)).normalize(), Z = V(Math.cos(t), 0, Math.sin(t)), Y = new THREE.Vector3().crossVectors(Z, X); s.ornament(d, L, new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(Math.cos(t) * (R + 0.025), 0.2, Math.sin(t) * (R + 0.025)), 0.014) }
    // white lavender, tucked through the bars on both sides and leaning back from the stone
    if (p.sprig) for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { const th = k * ((b ? 0.62 : 0.36) + i * 0.33), t0 = Math.PI / 2 - th, t1 = t0 - k * 0.3, r = R + 0.045, y = 0.2 - i * 0.012; s.lavender(V(Math.cos(t0) * r, y - 0.02, Math.sin(t0) * r), V(Math.cos(t1) * (r + 0.03), y + 0.12 - (i % 2) * 0.05, Math.sin(t1) * (r + 0.03)), 0.05) }
  } else {
    const R = 0.45, el = (t: number, y: number, r = R) => V(Math.cos(t) * r, 0.16 + y, Math.sin(t) * r * 0.86)
    if (p.metal === 'grass') s.wire(circle(48, t => el(t, 0)), 0.042, { closed: true })
    else { s.wire(circle(48, t => el(t, 0.05)), 0.02, { closed: true }); s.wire(circle(48, t => el(t, -0.05)), 0.02, { closed: true }); for (let i = 0; i < 30; i++) { const t = i / 30 * Math.PI * 2; i % 2 ? s.bead(el(t, 0), 0.024) : s.wire([el(t, 0.05), el(t, -0.05)], 0.011, { seg: 2 }) } }
    const put = (g: Stone, th: number, r: number) => { const t = Math.PI / 2 - th; s.set(g, el(t, 0, R + 0.03), V(Math.cos(t), 0.18, Math.sin(t)), r) }
    put(a, 0, 0.13); if (b) { put(b, -0.46, 0.082); put(c ?? b, 0.46, 0.082) }
    if (d !== 'plain') for (const k of [-1, 1]) { const t = Math.PI / 2 - k * (b ? 0.7 : 0.36), X = V(k * Math.sin(t), 0, -k * Math.cos(t) * 0.86).normalize(), Z = V(Math.cos(t), 0, Math.sin(t)).normalize(); s.ornament(d, 0.24, new THREE.Matrix4().makeBasis(X, new THREE.Vector3().crossVectors(Z, X), Z).setPosition(el(t, 0, R + 0.04)), 0.017) }
  }
  return s.done(p.quality)
}
const key = (p: Piece) => p.form + p.stones.join() + p.detail
