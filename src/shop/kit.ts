/** Carpentry, cloth and lamp-making for everything the shop stream builds. Parts are merged per material. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { fbm, noise, rng, smooth, clamp } from '../world/layout.ts'
import { uniforms, WIND_GLSL } from '../core/uniforms.ts'

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
type Px = (u: number, v: number) => { c: [number, number, number]; h: number; r?: number }
/** Tileable-enough painted texture with matching normal and roughness maps. */
function paint(size: number, f: Px, bump: number) {
  const col = new Uint8ClampedArray(size * size * 4), H = new Float32Array(size * size), nor = new Uint8ClampedArray(size * size * 4), rgh = new Uint8ClampedArray(size * size * 4)
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const k = j * size + i, p = f(i / size, j / size); H[k] = p.h; const q = k * 4; col[q] = p.c[0] * 255; col[q + 1] = p.c[1] * 255; col[q + 2] = p.c[2] * 255; rgh[q] = rgh[q + 3] = col[q + 3] = 255; rgh[q + 1] = (p.r ?? 0.8) * 255 }
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const w = size - 1, o = j * size, dx = (H[o + (i + w) % size] - H[o + (i + 1) % size]) * bump, dy = (H[(j + w) % size * size + i] - H[(j + 1) % size * size + i]) * bump, l = 1 / Math.sqrt(dx * dx + dy * dy + 1), q = (o + i) * 4
    nor[q] = (dx * l * 0.5 + 0.5) * 255; nor[q + 1] = (dy * l * 0.5 + 0.5) * 255; nor[q + 2] = (l * 0.5 + 0.5) * 255; nor[q + 3] = 255
  }
  const t = (d: Uint8ClampedArray, srgb: boolean) => { const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d')!.putImageData(new ImageData(d as any, size, size), 0, 0); const x = new THREE.CanvasTexture(c); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 8; if (srgb) x.colorSpace = THREE.SRGBColorSpace; return x }
  return { map: t(col, true), normalMap: t(nor, false), roughnessMap: t(rgh, false) }
}
/** Periodic noise: blends two copies so the seam vanishes. */
const per = (u: number, v: number, fx: number, fy: number, o = 3, s = 0) => {
  const w = u > 0.8 ? smooth(0.8, 1, u) : 0, z = v > 0.8 ? smooth(0.8, 1, v) : 0, x = u * fx + s, y = v * fy + s; let a = fbm(x, y, o) // most of the tile needs only the one copy
  if (w) a = a * (1 - w) + fbm(x - fx, y, o) * w
  if (z) { let b = fbm(x, y - fy, o); if (w) b = b * (1 - w) + fbm(x - fx, y - fy, o) * w; a = a * (1 - z) + b * z }
  return a
}
const mats = new Map<string, THREE.MeshStandardMaterial>()
const lazy = (k: string, f: () => THREE.MeshStandardMaterial) => () => { let m = mats.get(k); if (!m) { m = f(); m.name = 'shop-' + k; mats.set(k, m) } return m }
export const wood = lazy('wood', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, normalScale: new THREE.Vector2(0.9, 0.9), ...paint(384, (u, v) => {
  // u runs along the grain
  const warp = per(u, v, 2.2, 3, 3) * 0.16, y = v + warp, ring = Math.sin(y * 44 + per(u, v, 3, 9, 3, 7) * 7) * 0.5 + 0.5, fine = per(u, v, 6, 120, 2, 31), crack = smooth(0.70, 0.79, per(u, v, 3, 46, 2, 77))
  const g = 0.80 + ring * 0.09 + (fine - 0.5) * 0.16 - crack * 0.15, w = per(u, v, 3, 5, 3, 15)
  return { c: [clamp(g * (0.98 + w * 0.12), 0, 1), clamp(g * (0.84 + w * 0.12), 0, 1), clamp(g * (0.68 + w * 0.16), 0, 1)], h: ring * 0.3 + fine * 0.3 - crack * 0.8, r: 0.72 + 0.2 * fine + crack * 0.1 }
}, 2.2) }))
/** Painted wood: worn at the edges by the vertex colour, brush marks in the relief. */
export const paintwood = lazy('paint', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, normalScale: new THREE.Vector2(0.6, 0.6), ...paint(256, (u, v) => {
  const s = per(u, v, 4, 90, 2, 3), b = per(u, v, 5, 6, 4, 40), chip = smooth(0.71, 0.74, per(u, v, 12, 22, 3, 60)); const g = 0.86 + (s - 0.5) * 0.12 + (b - 0.5) * 0.22
  return { c: chip ? [g * 0.72, g * 0.62, g * 0.5] : [g, g, g], h: s * 0.6 - chip * 0.9, r: 0.55 + b * 0.25 + chip * 0.2 }
}, 1.8) }))
export const cloth = lazy('cloth', () => {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.95, sheen: 0.35, sheenRoughness: 0.7, sheenColor: new THREE.Color('#fff1dc'), ...weave() })
  // the hem stirs with everybody else's wind, and sun comes through the canvas
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime: uniforms.uTime, uWind: uniforms.uWind, uSunDir: uniforms.uSunDir, uSunColor: uniforms.uSunColor })
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${WIND_GLSL}\nattribute float aLoose; varying vec3 vWn2;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n{ vec3 w=(modelMatrix*vec4(position,1.)).xyz; vec2 q=windAt(w); transformed.xz += q*aLoose*.35; transformed.y += (sin(uTime*2.3+w.x*2.1)+sin(uTime*3.7+w.z*3.))*.012*aLoose; }\nvWn2 = normalize(mat3(modelMatrix)*normal);`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSunDir,uSunColor; varying vec3 vWn2;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float th = max(0., -dot(vWn2*(gl_FrontFacing?1.:-1.), uSunDir)); totalEmissiveRadiance += diffuseColor.rgb*diffuseColor.rgb*uSunColor*th*.55; }')
  }
  return m
})
let wv: ReturnType<typeof paint> | null = null
export const weave = () => wv ??= paint(256, (u, v) => { const a = Math.sin(u * Math.PI * 32), b = Math.sin(v * Math.PI * 32), o = (Math.floor(u * 32) + Math.floor(v * 32)) % 2 ? Math.abs(a) : Math.abs(b), n = per(u, v, 5, 5, 3); const g = 0.84 + o * 0.12 + (n - 0.5) * 0.2; return { c: [g, g, g], h: o * 0.5, r: 0.95 } }, 1)
export const velvet = lazy('velvet', () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 1, sheen: 1, sheenRoughness: 0.38, sheenColor: new THREE.Color('#a96a88'), normalMap: weave().normalMap, normalScale: new THREE.Vector2(0.38, 0.38) }))
export const iron = lazy('iron', () => new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.75, roughness: 0.5 }))
export const stone = lazy('stone', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, ...paint(256, (u, v) => { const a = per(u, v, 6, 6, 5), b = per(u, v, 30, 30, 3, 9), l = smooth(0.6, 0.7, per(u, v, 9, 9, 4, 50)); const g = 0.6 + a * 0.4 + (b - 0.5) * 0.3; return { c: [g * (1 - l * 0.25), g * (0.98 - l * 0.04), g * (0.93 - l * 0.4)], h: a * 1.6 + b, r: 0.9 } }, 2.4) }))
export const paper = lazy('paper', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide }))
export const leather = lazy('leather', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide, normalMap: weave().normalMap, normalScale: new THREE.Vector2(0.1, 0.1) }))
/** Lamp glass. Glows from dusk on. */
export const glow = lazy('glow', () => new THREE.MeshStandardMaterial({ color: '#ffe3b0', emissive: '#ffb14e', emissiveIntensity: 0.3, roughness: 0.3 }))
const halos: THREE.SpriteMaterial[] = []; let haloTex: THREE.Texture | null = null
export function kitTick() { const n = Math.max(uniforms.uNight.value, uniforms.uGolden.value * 0.35); const m = mats.get('glow'); if (m) m.emissiveIntensity = 0.35 + n * 5; for (const h of halos) h.opacity = n * 0.55 }

export class Kit {
  private by = new Map<THREE.Material, THREE.BufferGeometry[]>(); extra: THREE.Object3D[] = []; r: () => number
  constructor(seed: number) { this.r = rng(seed) }
  /** Adds geometry with a tint. Darkens undersides and the lowest centimetres a little: grime and contact. */
  add(mat: THREE.Material, g0: THREE.BufferGeometry, color: string, m?: THREE.Matrix4, edge?: (i: number) => number) {
    const g = g0.index ? g0.toNonIndexed() : g0; if (m) g.applyMatrix4(m); const n = g.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3), e = g.getAttribute('aEdge') as THREE.BufferAttribute | undefined, N = g.attributes.normal, P = g.attributes.position, own = g.getAttribute('color')
    for (let i = 0; i < n; i++) { if (own) c.fromBufferAttribute(own as THREE.BufferAttribute, i); let k = 1 - 0.28 * Math.max(0, -N.getY(i)) - 0.22 * smooth(0.25, 0, P.getY(i)); k *= 0.94 + 0.12 * noise(P.getX(i) * 3 + 9, P.getY(i) * 3 + P.getZ(i) * 3); const w = e ? e.getX(i) : edge?.(i) ?? 0; a[i * 3] = (c.r + (0.62 - c.r) * w) * k; a[i * 3 + 1] = (c.g + (0.47 - c.g) * w) * k; a[i * 3 + 2] = (c.b + (0.32 - c.b) * w) * k }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('aEdge'); if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2))
    if (mat !== cloth()) g.deleteAttribute('aLoose'); else if (!g.getAttribute('aLoose')) g.setAttribute('aLoose', new THREE.BufferAttribute(new Float32Array(n), 1))
    if (!this.by.has(mat)) this.by.set(mat, []); this.by.get(mat)!.push(g); return this
  }
  /** A sawn board, length along x, with eased, dented edges and a slight bow. Centred. */
  plank(l: number, h: number, d: number, color: string, m: THREE.Matrix4, mat: THREE.Material = wood(), wear = 0.5) { return this.add(mat, plankGeo(l, h, d, this.r, wear), color, m) }
  /** Board between two points. */
  beam(a: THREE.Vector3, b: THREE.Vector3, h: number, d: number, color: string, mat: THREE.Material = wood()) {
    const x = b.clone().sub(a), l = x.length(); x.normalize(); const up = Math.abs(x.y) > 0.9 ? V(0, 0, 1) : V(0, 1, 0), z = new THREE.Vector3().crossVectors(x, up).normalize(), y = new THREE.Vector3().crossVectors(z, x)
    return this.plank(l, h, d, color, new THREE.Matrix4().makeBasis(x, y, z).setPosition(a.clone().add(b).multiplyScalar(0.5)), mat)
  }
  rod(pts: THREE.Vector3[], r: number, color: string, mat: THREE.Material = iron(), rad = 7, seg = 0) { const c = new THREE.CatmullRomCurve3(pts); return this.add(mat, new THREE.TubeGeometry(c, seg || Math.max(6, pts.length * 6), r, rad), color) }
  lathe(p: [number, number][], color: string, m?: THREE.Matrix4, mat: THREE.Material = wood(), seg = 24) { return this.add(mat, new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), seg), color, m) }
  /** Padded velvet cushion with a soft dimple, w x d, top at ~h. */
  cushion(w: number, d: number, h: number, color: string, m: THREE.Matrix4, mat: THREE.Material = velvet()) {
    const g = new THREE.BoxGeometry(w, h, d, 14, 4, 10), p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w * 2, y = p.getY(i) / h * 2, z = p.getZ(i) / d * 2, e = Math.pow(Math.abs(x), 4) + Math.pow(Math.abs(z), 4), puff = Math.sqrt(Math.max(0, 1 - Math.min(1, e * 0.5))), cr = Math.max(0, Math.abs(x * z) - 0.55); p.setXYZ(i, p.getX(i) * (1 - 0.06 * y * y), p.getY(i) * (0.35 + 0.65 * puff) - (y > 0 ? 0.18 * h * Math.exp(-(x * x + z * z) * 3) : 0) + cr * h * 0.1, p.getZ(i) * (1 - 0.06 * y * y)) }
    g.computeVertexNormals(); return this.add(mat, g, color, m)
  }
  lantern(at: THREE.Vector3, s = 1) {
    const T = (y: number) => new THREE.Matrix4().makeScale(s, s, s).setPosition(at.x, at.y + y * s, at.z)
    this.add(iron(), new THREE.LatheGeometry([[0, 0.31], [0.02, 0.31], [0.028, 0.285], [0.06, 0.262], [0.125, 0.225], [0.13, 0.212], [0.1, 0.21], [0.0, 0.21]].map(q => new THREE.Vector2(q[0], q[1])).reverse(), 16), '#3d3a3c', T(0))
    this.add(iron(), new THREE.LatheGeometry([[0, -0.02], [0.09, -0.02], [0.115, 0], [0.115, 0.018], [0.09, 0.03], [0, 0.03]].map(q => new THREE.Vector2(q[0], q[1])), 16), '#3d3a3c', T(0))
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, x = Math.cos(a), z = Math.sin(a); this.add(iron(), new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(x * 0.095, 0.02, z * 0.095), V(x * 0.112, 0.12, z * 0.112), V(x * 0.1, 0.215, z * 0.1)]), 8, 0.007, 5), '#4a4543', T(0)) }
    this.add(iron(), new THREE.TorusGeometry(0.04, 0.007, 6, 16), '#3d3a3c', T(0.345))
    const g = new THREE.Mesh(new THREE.LatheGeometry([[0.05, 0.03], [0.082, 0.06], [0.09, 0.12], [0.08, 0.18], [0.05, 0.21]].map(q => new THREE.Vector2(q[0], q[1])), 18), glow()); g.applyMatrix4(T(0)); this.extra.push(g)
    if (!haloTex) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,196,110,.9)'); q.addColorStop(0.25, 'rgba(255,170,80,.32)'); q.addColorStop(1, 'rgba(255,150,60,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); haloTex = new THREE.CanvasTexture(c); haloTex.colorSpace = THREE.SRGBColorSpace }
    const hm = new THREE.SpriteMaterial({ map: haloTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }); halos.push(hm); const h = new THREE.Sprite(hm); h.position.set(at.x, at.y + 0.12 * s, at.z); h.scale.setScalar(1.9 * s); this.extra.push(h); return this
  }
  /** Irregular flagstones settled in the turf. */
  flags(cx: number, cz: number, w: number, d: number, y: (x: number, z: number) => number, color = '#a9a294') {
    const s = 0.62; for (let j = 0; j < d / s; j++) for (let i = 0; i < w / s; i++) {
      const x = cx - w / 2 + (i + 0.5 + (j % 2) * 0.35) * s + (this.r() - 0.5) * 0.12, z = cz - d / 2 + (j + 0.5) * s + (this.r() - 0.5) * 0.12; if (this.r() < 0.12 && (i === 0 || j === 0 || i > w / s - 2)) continue
      const n = 26, R = s * (0.47 + this.r() * 0.09), q0 = this.r() * 6, q1 = this.r() * 6, el = 0.85 + this.r() * 0.25, pts = Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2, rr = R * (1 + 0.09 * Math.sin(a * 2 + q0) + 0.07 * Math.sin(a * 3 + q1) + 0.03 * Math.sin(a * 7 + q0)) / Math.pow(Math.pow(Math.abs(Math.cos(a)), 3) + Math.pow(Math.abs(Math.sin(a)), 3), 0.2); return [Math.cos(a) * rr * el, Math.sin(a) * rr / el] }), pos: number[] = [], idx: number[] = [], uv: number[] = []
      const rings = [[1.02, -0.08], [1, 0.0], [0.965, 0.018], [0.9, 0.026], [0.5, 0.03]]
      for (const [k, h] of rings) for (const [px, pz] of pts) { pos.push(px * k, h, pz * k); uv.push((x + px * k) * 0.8, (z + pz * k) * 0.8) } pos.push(0, 0.032, 0); uv.push(x * 0.8, z * 0.8)
      for (let q = 0; q < 4; q++) for (let k = 0; k < n; k++) { const a = q * n + k, b = q * n + (k + 1) % n; idx.push(a, a + n, b, b, a + n, b + n) } for (let k = 0; k < n; k++) idx.push(4 * n + k, 5 * n, 4 * n + (k + 1) % n)
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals()
      this.add(stone(), g, new THREE.Color(color).offsetHSL((this.r() - 0.5) * 0.04, 0, (this.r() - 0.5) * 0.1).getStyle(), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((this.r() - 0.5) * 0.05, 0, (this.r() - 0.5) * 0.05)).setPosition(x, y(x, z) + 0.01, z))
    }
    return this
  }
  build() {
    const g = new THREE.Group()
    for (const [m, l] of this.by) { const me = new THREE.Mesh(mergeGeometries(l)!, m); me.castShadow = me.receiveShadow = true; g.add(me) }
    if (this.extra.length) g.add(...this.extra); return g
  }
}
export const T = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z)
export function plankGeo(l: number, h: number, d: number, r: () => number, wear: number) {
  const nx = Math.max(2, Math.min(14, Math.round(l / 0.22))), g = new THREE.BoxGeometry(l, h, d, nx, 4, 4), p = g.attributes.position, uv = g.attributes.uv, N = g.attributes.normal, e = new Float32Array(p.count), s = r() * 90, o = r(), bow = (r() - 0.5) * 0.012 * Math.min(l, 1.3), tw = (r() - 0.5) * 0.02, c = Math.min(h, d, 0.1) * 0.24, v = V(0, 0, 0)
  const hy = h / 2, hz = d / 2, hx = l / 2
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const nX = Math.abs(N.getX(i)) > 0.5, nY = Math.abs(N.getY(i)) > 0.5
    uv.setXY(i, (nX ? v.z : v.x) * 0.55 + o, (nY ? v.z : v.y) * 0.9 + s * 0.13 + (nX ? 0.4 : 0))
    // push the outer rows onto a rounded edge
    const iy = Math.max(0, Math.abs(v.y) - (hy - c)), iz = Math.max(0, Math.abs(v.z) - (hz - c)), ix = Math.max(0, Math.abs(v.x) - (hx - c)), k = Math.hypot(ix, iy, iz)
    if (k > c) { const f = c / k, dent = 1 - 0.5 * smooth(0.55, 0.8, noise(v.x * 5 + s, v.y * 9 + v.z * 9)); v.x = Math.sign(v.x) * (hx - c + ix * f) || v.x; if (ix <= 0) v.x = p.getX(i); v.y = iy > 0 ? Math.sign(v.y) * (hy - c + iy * f * dent) : v.y; v.z = iz > 0 ? Math.sign(v.z) * (hz - c + iz * f * dent) : v.z; e[i] = wear * (0.35 + 0.5 * noise(v.x * 6 + s, v.z * 6 + v.y * 6)) }
    const t = v.x / hx; v.y += bow * (1 - t * t) + v.z * tw * t + (noise(v.x * 2.4 + s, v.z * 3) - 0.5) * Math.min(h * 0.1, 0.008); v.z += (noise(v.x * 2 + s + 40, v.y * 3) - 0.5) * Math.min(d * 0.05, 0.008); p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals(); smoothSeams(g); g.setAttribute('aEdge', new THREE.BufferAttribute(e, 1)); return g
}
/** Average normals across the box's split edges, so eased edges catch light instead of creasing. */
function smoothSeams(g: THREE.BufferGeometry) {
  const p = g.attributes.position, n = g.attributes.normal, m = new Map<string, number[]>()
  for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`; const a = m.get(k); a ? a.push(i) : m.set(k, [i]) }
  for (const a of m.values()) if (a.length > 1) { let x = 0, y = 0, z = 0; for (const i of a) { x += n.getX(i); y += n.getY(i); z += n.getZ(i) } const l = Math.hypot(x, y, z) || 1; for (const i of a) n.setXYZ(i, x / l, y / l, z / l) }
}
/** Sheet of cloth from a function of (u,v) 0..1; `loose` says how freely each point moves; `col` picks stripes. */
export function sheet(nu: number, nv: number, f: (u: number, v: number) => THREE.Vector3, loose: (u: number, v: number) => number, col: (u: number, v: number) => string, tile = 3) {
  const g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position, uv = g.attributes.uv, a = new Float32Array(p.count), c = new Float32Array(p.count * 3), k = new THREE.Color()
  for (let i = 0; i < p.count; i++) { const u = uv.getX(i), v = 1 - uv.getY(i), q = f(u, v); p.setXYZ(i, q.x, q.y, q.z); a[i] = loose(u, v); k.set(col(u, v)); c.set([k.r, k.g, k.b], i * 3); uv.setXY(i, u * tile * 2, v * tile) }
  g.setAttribute('aLoose', new THREE.BufferAttribute(a, 1)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g
}
