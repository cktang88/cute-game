import * as THREE from 'three'
import type { CritterLook } from '../core/types.ts'
const mat = (c: string, r = 0.6, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m })
const wood = mat('#8a5e3a', 0.65), steel = mat('#b9c2c6', 0.32, 0.55), brass = mat('#c99a4a', 0.35, 0.6), enamel = mat('#4f7f78', 0.35)
const me = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; return o }
const kinds: Record<string, () => THREE.Object3D> = {
  cup() { const g = new THREE.Group(), glaze = new THREE.MeshStandardMaterial({ color: '#f1ead9', roughness: 0.25, side: THREE.DoubleSide }), blue = new THREE.MeshStandardMaterial({ color: '#3f6488', roughness: 0.3 }), p = [[0.001, -0.032], [0.02, -0.032], [0.032, -0.018], [0.038, 0.006], [0.04, 0.034]].map(q => new THREE.Vector2(q[0], q[1])); g.add(me(new THREE.LatheGeometry(p, 24), glaze, 0, 0.05, 0.02), me(new THREE.TorusGeometry(0.04, 0.0028, 6, 28).rotateX(Math.PI / 2), blue, 0, 0.084, 0.02), me(new THREE.TorusGeometry(0.017, 0.0045, 7, 16, 4), glaze, -0.046, 0.053, 0.02)); return g },
  trowel() { const g = new THREE.Group(), bl = new THREE.SphereGeometry(0.05, 14, 10); bl.scale(0.8, 1.5, 0.22); g.add(me(new THREE.CapsuleGeometry(0.014, 0.09, 4, 10), wood, 0, 0.0, 0.0), me(new THREE.CylinderGeometry(0.006, 0.008, 0.07, 8), brass, 0, -0.085, 0), me(bl, steel, 0, -0.17, 0)); return g },
  can() { const g = new THREE.Group(); g.add(me(new THREE.CylinderGeometry(0.072, 0.085, 0.13, 20), enamel, 0, -0.03, 0), me(new THREE.TorusGeometry(0.073, 0.006, 8, 24), brass, 0, 0.035, 0, Math.PI / 2), me(new THREE.CylinderGeometry(0.011, 0.018, 0.17, 10), enamel, 0, 0.01, 0.13, 0.95), me(new THREE.CylinderGeometry(0.032, 0.014, 0.03, 14), brass, 0, 0.065, 0.205, 0.95), me(new THREE.TorusGeometry(0.06, 0.008, 8, 20, Math.PI), brass, 0, 0.04, 0, 0, Math.PI / 2)); return g },
  pick() { const g = new THREE.Group(), c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.03, -0.13), new THREE.Vector3(0, 0.012, -0.06), new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(0, 0.012, 0.06), new THREE.Vector3(0, -0.03, 0.13)]), h = new THREE.TubeGeometry(c, 20, 1, 8), p = h.attributes.position, q = new THREE.Vector3(); for (let i = 0; i <= 20; i++) { c.getPointAt(i / 20, q); const r = 0.004 + 0.016 * (1 - Math.abs(i / 10 - 1) ** 1.5); for (let j = 0; j <= 8; j++) { const k = i * 9 + j; p.setXYZ(k, q.x + (p.getX(k) - q.x) * r, q.y + (p.getY(k) - q.y) * r, q.z + (p.getZ(k) - q.z) * r) } } g.add(me(new THREE.CylinderGeometry(0.012, 0.015, 0.36, 10), wood, 0, 0.1, 0), me(h, steel, 0, 0.265, 0), me(new THREE.CylinderGeometry(0.02, 0.02, 0.045, 10), brass, 0, 0.275, 0)); return g },
  hammer() { const g = new THREE.Group(); g.add(me(new THREE.CylinderGeometry(0.009, 0.012, 0.18, 10), wood, 0, 0.05, 0), me(new THREE.CylinderGeometry(0.02, 0.022, 0.075, 14), brass, 0, 0.145, 0, Math.PI / 2)); return g },
}
export const toolMesh = (k: string) => kinds[k]()

/** Origin at the paws. A patchwork umbrella, or one very good leaf. */
export const GLIDERS = ['patchwork', 'leaf'] as const
/** `stem`: how much longer the handle is than the common one. */
export function gliderFor(l: CritterLook, stem = 0): THREE.Object3D { const g = canopy(l, stem), leaf = l.glider ? l.glider === 'leaf' : /frog|mouse|hedgehog/.test(l.species); g.userData.charms = charms(g, leaf); return g }
/** Three little glass leaves along the back edge, where the player sees them: one glows for every gust still in hand. */
function charms(g: THREE.Object3D, leaf: boolean) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.055, -0.05, 0, -0.14); s.quadraticCurveTo(-0.055, -0.05, 0, 0)
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -0.006)
  return [-1, 0, 1].map(i => {
    const a = -Math.PI / 2 + i * 0.42, x = leaf ? i * 0.2 : Math.cos(a) * 0.68, z = leaf ? -0.62 + Math.abs(i) * 0.05 : Math.sin(a) * 0.68, y = leaf ? 0.17 : 0.25
    const m = new THREE.MeshStandardMaterial({ color: '#e8b04a', roughness: 0.25, emissive: '#ffb53d', emissiveIntensity: 1.6 }), o = new THREE.Group(); o.position.set(x, y, z)
    o.add(me(new THREE.CylinderGeometry(0.003, 0.003, 0.07, 5), brass, 0, -0.03, 0)); const k = me(geo, m, 0, -0.06, 0); o.add(k); g.add(o); return { o, k, m, lit: 1 }
  })
}
export type Charm = ReturnType<typeof charms>[number]
function canopy(l: CritterLook, stem: number): THREE.Object3D {
  const kind = l.glider ?? (l.species === 'frog' || l.species === 'mouse' || l.species === 'hedgehog' ? 'leaf' : 'patchwork'), g = new THREE.Group()
  if (kind === 'leaf') {
    const nx = 28, nz = 40, pos: number[] = [], col: number[] = [], idx: number[] = [], a = new THREE.Color('#7fa648'), c = new THREE.Color('#d8e29a'), d = new THREE.Color('#4f7a34')
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const u = i / nx * 2 - 1, v = j / nz, w = 0.62 * Math.sin(Math.PI * Math.min(1, v * 0.94 + 0.06)) ** 0.62 * (1 - 0.25 * v), x = u * w, z = (v - 0.45) * 1.55, vein = Math.abs(((v - Math.abs(u) * 0.3) * 11) % 1 - 0.5)
      pos.push(x, 0.36 - 0.3 * u * u * w - 0.42 * (v - 0.45) ** 2 + Math.min(Math.abs(u) * 0.1, 0.02) + 0.008 * vein + 0.012 * Math.sin(v * 22 + u) * Math.abs(u), z)
      const q = a.clone().lerp(d, 0.35 * Math.abs(u)).lerp(c, Math.max(0, 1 - Math.abs(u) * 22) * 0.9 + (vein > 0.44 ? 0.35 : 0)); col.push(q.r, q.g, q.b)
      if (i && j) { const k = j * (nx + 1) + i; idx.push(k - nx - 2, k - 1, k, k - nx - 2, k, k - nx - 1) }
    }
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); h.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); h.setIndex(idx); h.computeVertexNormals()
    g.add(me(h, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, emissive: '#5d7a20', emissiveIntensity: 0.12 })))
    const s = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.06 - stem, 0), new THREE.Vector3(0, 0.12, -0.01), new THREE.Vector3(0, 0.36, -0.06)]); g.add(me(new THREE.TubeGeometry(s, 12, 0.014, 8), mat('#a9b868')))
    return g
  }
  const P = ['#b5563e', '#e6cf9c', '#5b7f7a', '#d99a55', '#8a5a6e', '#7d8f56', '#efe3cb', '#44607c'], ribs = 8, seg = 8, R = 0.72, pos: number[] = [], col: number[] = [], idx: number[] = []
  const pt = (a: number, t: number, sag: number) => { const r = R * t, k = 1 - sag * 0.09 * t * t; return [Math.cos(a) * r * k, 0.62 - 0.36 * t ** 1.9 - sag * 0.02 * t, Math.sin(a) * r * k] }
  for (let i = 0; i < ribs; i++) for (let row = 0; row < 3; row++) { // each patch has its own cloth
    const c = new THREE.Color(P[(i * 3 + row * 5 + (i >> 1)) % P.length]), c2 = c.clone().lerp(new THREE.Color('#fff4de'), 0.35), o = pos.length / 3, style = (i * 7 + row * 3) % 3
    for (let v = 0; v <= seg; v++) for (let u = 0; u <= seg; u++) {
      const t = Math.max(0.02, (row + v / seg) / 3), a = (i + u / seg) / ribs * Math.PI * 2, m = u / seg * 2 - 1; pos.push(...pt(a, t, 1 - m * m))
      const st = u === 0 || u === seg || v === 0 || v === seg, q = st ? c.clone().multiplyScalar(0.6) : style === 0 ? (((u >> 1) + (v >> 1)) % 2 ? c : c2) : style === 1 ? (v % 3 ? c : c2) : c; col.push(q.r, q.g, q.b)
      if (u && v) { const k = o + v * (seg + 1) + u; idx.push(k - seg - 2, k, k - 1, k - seg - 2, k - seg - 1, k) }
    }
  }
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); h.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); h.setIndex(idx); h.computeVertexNormals()
  g.add(me(h, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, emissive: '#6a4a30', emissiveIntensity: 0.12 })))
  g.add(me(new THREE.CylinderGeometry(0.011, 0.011, 0.74 + stem, 10), wood, 0, 0.28 - stem / 2, 0), me(new THREE.SphereGeometry(0.022, 12, 10), brass, 0, 0.66, 0), me(new THREE.TorusGeometry(0.035, 0.012, 8, 16, Math.PI), wood, 0.035, -0.09 - stem, 0, Math.PI))
  for (let i = 0; i < ribs; i++) { const a = i / ribs * Math.PI * 2, e = pt(a, 0.98, 0); g.add(me(new THREE.SphereGeometry(0.011, 8, 6), brass, e[0], e[1], e[2])) }
  return g
}
