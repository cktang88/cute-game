/** Shop furniture for one piece of jewelry: a linen board, a ring cone, a bar for earrings. Nothing on the stall balances by itself. */
import * as THREE from 'three'
import { Kit, T, V, weave, wood } from './kit.ts'
import type { Form } from './jewelry/spec.ts'
const LINEN = '#ffe2ae', WALNUT = '#6d4a35', BRASS = '#c99a4a'
// finer than sacking, and it keeps a little of the warmth that bounces about under a red awning
let lin: THREE.MeshStandardMaterial | null = null
const linen = () => { if (lin) return lin; const n = weave().normalMap!.clone(); n.wrapS = n.wrapT = THREE.RepeatWrapping; n.repeat.set(3, 3); n.needsUpdate = true; return lin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, normalMap: n, normalScale: new THREE.Vector2(0.4, 0.4), emissive: '#ff9a55', emissiveIntensity: 0.13 }) }
/** `piece` is about one unit tall with its foot at the origin. Returns piece and stand together, foot at the origin, about 0.36 tall at most. */
export function display(piece: THREE.Object3D, form: Form): THREE.Group {
  const g = new THREE.Group(), k = new Kit(form.length * 7 + 3), p = new THREE.Group(); p.add(piece); const b = new THREE.Box3().setFromObject(piece), s = b.getSize(new THREE.Vector3())
  const foot = (r: number) => k.lathe([[0, 0], [r, 0], [r * 1.04, 0.007], [r * 0.94, 0.017], [r * 0.3, 0.022], [0, 0.022]], WALNUT)
  /** a padded board leaning back by `tilt`, with a little ledge; pieces rest against its face */
  const board = (w: number, h: number, tilt: number, lift: number, c = LINEN) => {
    const m = new THREE.Matrix4().makeRotationX(-tilt).setPosition(0, 0.012, 0.045); k.add(linen(), new THREE.BoxGeometry(w, h, 0.02, 12, 10, 2).translate(0, h / 2, -0.012), c, m.clone())
    k.plank(w + 0.03, 0.016, 0.034, WALNUT, m.clone().multiply(T(0, 0.004, 0.004))); for (const x of [-1, 1]) k.plank(0.014, h, 0.03, WALNUT, m.clone().multiply(T(x * (w / 2 + 0.006), h / 2, -0.012))); k.plank(w + 0.026, 0.014, 0.03, WALNUT, m.clone().multiply(T(0, h + 0.004, -0.012))); k.rod([V(0, h * Math.cos(tilt) * 0.8, 0.045 - h * Math.sin(tilt) * 0.8 - 0.02), V(0, 0.01, 0.03 - h * Math.sin(tilt) - 0.07)], 0.007, WALNUT, wood())
    p.quaternion.setFromAxisAngle(V(1, 0, 0), -tilt); p.position.copy(V(0, lift, 0.012).applyMatrix4(m))
  }
  if (form === 'ring') { // slipped over a cone, stone to the front
    const f = 0.27 / Math.max(s.y, s.x); piece.scale.multiplyScalar(f); const r = s.x * f * 0.4; foot(0.085); k.lathe([[0, 0.02], [r * 1.22, 0.02], [r * 1.16, 0.05], [r * 0.62, 0.21], [r * 0.4, 0.232], [0, 0.236]], LINEN, undefined, linen()); p.rotation.x = Math.PI / 2 - 0.16; p.position.set(0, 0.105, -r - 0.012)
  } else if (form === 'earrings') { const f = Math.min(0.26 / s.y, 0.3 / s.x), H = s.y * f; piece.scale.multiplyScalar(f); foot(0.08); k.rod([V(0, 0.015, -0.012), V(0, H + 0.045, -0.012)], 0.008, WALNUT, wood()); k.rod([V(-s.x * f * 0.56, H + 0.036, -0.012), V(0, H + 0.042, -0.012), V(s.x * f * 0.56, H + 0.036, -0.012)], 0.0065, BRASS); p.position.set(0, 0.034, 0) }
  else if (form === 'pendant' || form === 'lock') { const f = Math.min(0.33 / s.y, 0.27 / s.x), H = s.y * f; piece.scale.multiplyScalar(f); board(0.23, H + 0.07, 0.3, 0.032, form === 'lock' ? '#f6d29a' : LINEN); const m = new THREE.Matrix4().makeRotationX(-0.3).setPosition(0, 0.012, 0.045); k.rod([V(0, H + 0.02, -0.01), V(0, H + 0.022, 0.03)].map(q => q.applyMatrix4(m)), 0.007, BRASS) }
  else if (form === 'hairpin') { const f = 0.36 / s.x; piece.scale.multiplyScalar(f); board(0.39, s.y * f + 0.05, 0.5, 0.028) }
  else if (form === 'brooch') { const f = 0.25 / s.x; piece.scale.multiplyScalar(f); board(0.29, s.y * f + 0.07, 0.42, 0.038) }
  else { // round things lie on a fat linen roll
    const f = 0.29 / Math.max(s.x, s.z); piece.scale.multiplyScalar(f); const r = s.x * f * 0.33; k.add(linen(), new THREE.LatheGeometry([[0, -0.17], [r * 0.7, -0.17], [r, -0.13], [r * 1.02, 0], [r, 0.13], [r * 0.7, 0.17], [0, 0.17]].map(q => new THREE.Vector2(q[0], q[1])), 28).scale(1, 1, 0.8).rotateX(Math.PI / 2 - 0.62), LINEN, T(0, r * 0.8 + 0.07, 0)); foot(0.1); p.rotation.x = 0.92; p.position.set(0, r * 0.8 + 0.09, -0.02); piece.position.y -= s.y * f * 0.5
  }
  const st = k.build(); st.name = 'stand'; g.add(st, p); return g
}
