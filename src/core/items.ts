import * as THREE from 'three'
import { printTones } from './print.ts'
import type { ItemCategory, ItemDef, ItemsApi } from './types.ts'
const defs = new Map<string, ItemDef>(), icons = new Map<string, string>(), families: [string, (id: string) => ItemDef | null][] = []
function find(id: string) {
  let d = defs.get(id); if (d) return d
  for (const [p, make] of families) if (id.startsWith(p) && (d = make(id) ?? undefined)) { defs.set(id, d); return d }
}
let r: THREE.WebGLRenderer | null = null
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.01, 200)
// Product photography: a warm key, weak cool fill, a crisp rim, and tone mapping that keeps the colour.
scene.add(new THREE.HemisphereLight('#e8f1ff', '#6d6a55', 0.85))
for (const [c, i, x, y, z] of [['#fff0d6', 2.3, 2.2, 4, 3], ['#cfe0ff', 1.5, -3.5, 2.5, -2.5]] as const) { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scene.add(l) }
const SIZE = 192, BIG = 320; let flat: HTMLCanvasElement, trim: HTMLCanvasElement
/** Crops to the picture itself, so small and spindly things fill their frame as well as round ones. */
function cropped(c: HTMLCanvasElement) {
  flat ??= Object.assign(document.createElement('canvas'), { width: BIG, height: BIG }); trim ??= Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE })
  const f = flat.getContext('2d', { willReadFrequently: true })!, t = trim.getContext('2d')!; f.clearRect(0, 0, BIG, BIG); f.drawImage(c, 0, 0, BIG, BIG)
  const im = f.getImageData(0, 0, BIG, BIG), d = im.data; printTones(im); f.putImageData(im, 0, 0); let x0 = BIG, y0 = BIG, x1 = 0, y1 = 0
  for (let y = 0; y < BIG; y += 2) for (let x = 0; x < BIG; x += 2) if (d[(y * BIG + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
  t.clearRect(0, 0, SIZE, SIZE); if (x1 <= x0) return trim.toDataURL()
  const s = Math.max(x1 - x0, y1 - y0) + 16, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; t.imageSmoothingQuality = 'high'
  // A thin ink contour, as if each picture had been cut and printed: the silhouette, stamped in a ring behind it.
  const put = (dx = 0, dy = 0) => t.drawImage(flat, cx - s / 2, cy - s / 2, s, s, dx, dy, SIZE, SIZE); for (let a = 0; a < 12; a++) put(Math.cos(a / 12 * 6.283) * 1.7, Math.sin(a / 12 * 6.283) * 1.7)
  t.globalCompositeOperation = 'source-in'; t.fillStyle = '#14302f'; t.fillRect(0, 0, SIZE, SIZE); t.globalCompositeOperation = 'source-over'; put(); return trim.toDataURL()
}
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
    if (!r) { r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(BIG, BIG); r.toneMapping = THREE.NeutralToneMapping }
    const o = items.model(id); scene.add(o); o.updateMatrixWorld(true)
    const b = new THREE.Box3().setFromObject(o), s = b.getBoundingSphere(new THREE.Sphere())
    const dist = s.radius / Math.sin(THREE.MathUtils.degToRad(12)) * 0.96
    cam.position.copy(s.center).add(new THREE.Vector3(0.5, 0.42, 1).normalize().multiplyScalar(dist)); cam.lookAt(s.center)
    r.render(scene, cam); const u = cropped(r.domElement); scene.remove(o); icons.set(id, u); return u
  },
}
