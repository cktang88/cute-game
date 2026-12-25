import * as THREE from 'three'
import type { ItemCategory, ItemDef, ItemsApi } from './types.ts'
const defs = new Map<string, ItemDef>(), icons = new Map<string, string>(), families: [string, (id: string) => ItemDef | null][] = []
function find(id: string) {
  let d = defs.get(id); if (d) return d
  for (const [p, make] of families) if (id.startsWith(p) && (d = make(id) ?? undefined)) { defs.set(id, d); return d }
}
let r: THREE.WebGLRenderer | null = null
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.01, 200)
scene.add(new THREE.HemisphereLight('#fff6e8', '#8a7a68', 1.9))
for (const [c, i, x, y, z] of [['#fff1d8', 3, 2, 4, 3], ['#bcd4ff', 1.3, -3, 2, -2]] as const) { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scene.add(l) }
export const items: ItemsApi = {
  register(l) { for (const d of l) defs.set(d.id, { ...defs.get(d.id), ...d }) },
  family(p, f) { families.push([p, f]) },
  get(id) { const d = find(id); if (!d) throw new Error(`Unknown item "${id}"`); return d },
  has: id => !!find(id),
  list: (c?: ItemCategory) => [...defs.values()].filter(d => !c || d.category === c),
  model(id) {
    const d = items.get(id); if (d.build) return d.build()
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 2), new THREE.MeshStandardMaterial({ color: d.color, roughness: 0.6 })); m.position.y = 0.4; m.castShadow = true
    return new THREE.Group().add(m)
  },
  icon(id) {
    if (icons.has(id)) return icons.get(id)!
    if (!r) { r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(144, 144); r.toneMapping = THREE.ACESFilmicToneMapping }
    const o = items.model(id); scene.add(o); o.updateMatrixWorld(true)
    const b = new THREE.Box3().setFromObject(o), s = b.getBoundingSphere(new THREE.Sphere())
    const dist = s.radius / Math.sin(THREE.MathUtils.degToRad(12)) * 0.96
    cam.position.copy(s.center).add(new THREE.Vector3(0.5, 0.42, 1).normalize().multiplyScalar(dist)); cam.lookAt(s.center)
    r.render(scene, cam); const u = r.domElement.toDataURL(); scene.remove(o); icons.set(id, u); return u
  },
}
