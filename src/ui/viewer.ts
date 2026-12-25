/** One small renderer for turning models in panels and for portraits. */
import * as THREE from 'three'
import { printTones } from '../core/print.ts'
let r: THREE.WebGLRenderer | null = null, cur: THREE.Object3D | null = null, spin = 0, drag = 0, vel = 0, live = false
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.01, 200), pivot = new THREE.Group(), centre = new THREE.Vector3(); let dist = 4
scene.add(pivot, new THREE.HemisphereLight('#e8f1ff', '#6d6a55', 0.9))
for (const [c, i, x, y, z] of [['#fff0d6', 2.4, 2.2, 4, 3], ['#cfe0ff', 1.6, -3.5, 2.5, -2.5]] as const) { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scene.add(l) }
function renderer() {
  if (!r) {
    r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.toneMapping = THREE.NeutralToneMapping; const c = r.domElement; c.className = 'viewer'; c.style.touchAction = 'none'
    c.addEventListener('pointerdown', e => { drag = e.clientX; c.setPointerCapture(e.pointerId); c.dataset.d = '1' }); c.addEventListener('pointerup', () => { delete c.dataset.d })
    c.addEventListener('pointermove', e => { if (c.dataset.d) { vel = (e.clientX - drag) * 0.6; spin += (e.clientX - drag) * 0.012; drag = e.clientX } })
  }
  return r
}
function frame(o: THREE.Object3D) { o.updateMatrixWorld(true); const s = new THREE.Box3().setFromObject(o).getBoundingSphere(new THREE.Sphere()); centre.copy(s.center); dist = s.radius / Math.sin(THREE.MathUtils.degToRad(12)) * 0.88 }
/** Shows a model turning slowly. Put the returned canvas where you like. */
export function show(o: THREE.Object3D, size = 260) {
  const g = renderer(); g.setPixelRatio(Math.min(2, devicePixelRatio * 1.25)); g.setSize(size, size); if (cur) pivot.remove(cur)
  frame(o); cur = o; o.position.sub(new THREE.Vector3(centre.x, 0, centre.z)); centre.x = centre.z = 0; pivot.add(o); spin = -0.4; vel = 0; live = true; tick(0, true); return g.domElement
}
export function hide() { live = false; if (cur) pivot.remove(cur); cur = null }
export function tick(dt: number, still = false) {
  if (!live || !r || !cur) return; vel *= Math.exp(-dt * 3); if (!r.domElement.dataset.d) spin += dt * ((still ? 0 : 0.5) + vel * 0.4)
  pivot.rotation.y = spin; cam.position.set(0, centre.y + dist * 0.36, dist * 0.93); cam.lookAt(centre); r.render(scene, cam)
}
/** Pulls a render towards print: a few even tones, a little more ink in the shadows, and a cut ink contour. */
function printed(src: HTMLCanvasElement, size: number) {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c }, a = mk(), x = a.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.filter = `blur(${size / 330}px)`; x.drawImage(src, 0, 0, size, size); x.filter = 'none'
  const im = x.getImageData(0, 0, size, size); printTones(im, 4, 0.9, 0.08)
  x.putImageData(im, 0, 0); const ink = mk(), y = ink.getContext('2d')!; y.drawImage(a, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#14302f'; y.fillRect(0, 0, size, size)
  const out = mk(), z = out.getContext('2d')!; for (let n = 0; n < 16; n++) z.drawImage(ink, Math.cos(n / 16 * 6.283) * size / 110, Math.sin(n / 16 * 6.283) * size / 110); z.drawImage(a, 0, 0); return out.toDataURL()
}
/** Still picture of any object, looking at a point and from a distance. */
export function snapshot(o: THREE.Object3D, at: THREE.Vector3, d: number, size = 256, side = -0.42, up = 0.09, roll = 0) {
  const g = renderer(), old = g.getSize(new THREE.Vector2()), pr = g.getPixelRatio(), vis = pivot.visible; pivot.visible = false; g.setPixelRatio(1); g.setSize(size * 2, size * 2); scene.add(o); o.updateMatrixWorld(true)
  cam.position.copy(at).add(new THREE.Vector3(d * side, d * up, d * 0.92)); const rim = new THREE.DirectionalLight('#ffe9c8', 1.6), rim2 = new THREE.DirectionalLight('#bfe0ff', 1.3); rim.position.set(-3, 3, -2.5); rim2.position.set(3.5, 2, -2); scene.add(rim, rim2); cam.lookAt(at); cam.rotateZ(roll); g.render(scene, cam); scene.remove(rim, rim2); const u = printed(g.domElement, size); scene.remove(o); pivot.visible = vis; g.setPixelRatio(pr); g.setSize(old.x, old.y); if (live) tick(0, true); return u
}
