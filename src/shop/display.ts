/** Shop furniture for one piece of jewelry: a padded bust, silk over a wedge, a slotted ring tray, a bar for earrings. Nothing on the stall balances by itself. */
import * as THREE from 'three'
import { Kit, sheet, T, V, weave, wood } from './kit.ts'
import { whenPainted } from './painted.ts'
import type { Form } from './jewelry/spec.ts'
const LINEN = '#ffe2ae', WALNUT = '#6d4a35', BRASS = '#c99a4a'
// finer than sacking, and it keeps a little of the warmth that bounces about under a red awning
let lin: THREE.MeshStandardMaterial | null = null
const linen = () => { if (lin) return lin; const n = weave().normalMap!.clone(); n.wrapS = n.wrapT = THREE.RepeatWrapping; n.repeat.set(3, 3); n.needsUpdate = true; whenPainted(() => { n.needsUpdate = true }); return lin = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.95, normalMap: n, normalScale: new THREE.Vector2(0.4, 0.4), emissive: '#ff9a55', emissiveIntensity: 0.13 }) }
/** `piece` is about one unit tall with its foot at the origin. Returns piece and stand together, foot at the origin, about 0.36 tall at most. */
export function display(piece: THREE.Object3D, form: Form): THREE.Group {
  const g = new THREE.Group(), k = new Kit(form.length * 7 + 3), p = new THREE.Group(); p.add(piece); const b = new THREE.Box3().setFromObject(piece), s = b.getSize(new THREE.Vector3())
  const foot = (r: number) => k.lathe([[0, 0], [r, 0], [r * 1.04, 0.007], [r * 0.94, 0.017], [r * 0.3, 0.022], [0, 0.022]], WALNUT)
  let deep = 0 // half the piece's thickness, once scaled
  const lean = (tilt: number, y: number, z: number, lift: number, off: number) => { const m = new THREE.Matrix4().makeRotationX(-tilt).setPosition(0, y, z); p.quaternion.setFromAxisAngle(V(1, 0, 0), -tilt); p.position.copy(V(0, lift, off).applyMatrix4(m)); return m }
  /** neck and shoulders, padded, leaning back a little */
  const bust = (w: number, h: number, c: string) => {
    const m = lean(0.26, 0.014, 0.03, 0.036, 0.043 + deep), wide = (v: number) => { const n = Math.min(1, Math.max(0, (v - 0.5) / 0.34)), q = n * n * (3 - 2 * n); return w * 0.5 * ((0.8 + 0.2 * Math.sin(Math.min(1, v / 0.5) * Math.PI * 0.5)) * (1 - q) + q * (0.4 + 0.1 * Math.max(0, v - 0.84) / 0.16)) }
    for (const side of [1, -1]) k.add(linen(), sheet(36, 40, (u, v) => { const x = u * 2 - 1, e = Math.min(1, Math.min(v, 1 - v) * 14); return V(x * wide(v) * (0.9 + 0.1 * e), v * h, side * (side > 0 ? 0.052 : 0.024) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x), 2.3)), 0.55) * Math.sqrt(e) * (side > 0 ? 0.78 + 0.22 * Math.sin(Math.min(1, v / 0.62) * Math.PI) + 0.14 * Math.exp(-(((Math.abs(x) - 0.42) / 0.2) ** 2) - ((v - 0.3) / 0.17) ** 2) : 1)) }, () => 0, (u, v) => { const x = Math.abs(u * 2 - 1); return x > 0.93 || v < 0.03 || v > 0.97 ? '#b98a58' : c }), '#fff', m.clone())
    k.lathe([[0, 0], [0.095, 0], [0.1, 0.008], [0.088, 0.016], [0.05, 0.022], [0, 0.022]], WALNUT, T(0, 0, 0.01)); k.rod([V(0, h * 0.7, -0.02), V(0, h * 0.35, -0.06), V(0, 0.01, -0.045)].map((q, i) => i < 2 ? q.applyMatrix4(m) : q), 0.007, WALNUT, wood())
  }
  /** a length of silk thrown over a wedge */
  const silk = (w: number, h: number, tilt: number, c: string, d: string) => {
    lean(tilt, 0.022, 0.05, 0.012, 0.009 + deep); const m = new THREE.Matrix4().makeRotationX(-tilt).setPosition(0, 0.022, 0.05), sg = (q: number) => Math.sign(q) * Math.pow(Math.abs(q), 0.55), o = V(0, 0, 0)
    k.add(linen(), sheet(110, 16, (u, v) => { const a = u * Math.PI * 2, x = sg(Math.cos(a)) * w / 2, y = h / 2 + sg(Math.sin(a)) * h / 2; const t = Math.min(1, v / 0.62), q = Math.max(0, (v - 0.62) / 0.38), pad = 0.006 * (1 - t ** 6) + Math.sin(x * t * 23 + y * 9) * 0.0016; o.set(x * t, h / 2 + (y - h / 2) * t, pad).applyMatrix4(m); if (q > 0) { const f = 0.5 + 0.5 * Math.sin(a * 11 + Math.sin(a * 3) * 1.4), g = q * q * (0.018 + 0.034 * f), l = Math.hypot(Math.cos(a), Math.sin(a)); o.x += Math.cos(a) / l * g; o.z -= Math.sin(a) / l * g; o.y *= 1 - q * (0.94 + 0.06 * f); o.y += q * 0.003 } return o.clone() }, () => 0, (_u, v) => v > 0.95 ? '#d6ab58' : v > 0.62 ? d : c), '#fff')
  }
  if (form === 'ring') { // upright in the slot of a little padded tray
    const f = 0.3 / Math.max(s.y, s.x); piece.scale.multiplyScalar(f); for (const [z, d] of [[0.077, 0.108], [-0.036, 0.104]]) k.cushion(0.285, d, 0.088, '#f2dcb4', T(0, 0.062, z), linen()) // two pillows with the slot between them
    k.plank(0.31, 0.02, 0.24, WALNUT, T(0, 0.01, 0.025)); for (const z of [0.14, -0.09]) k.plank(0.31, 0.042, 0.014, WALNUT, T(0, 0.026, z)); for (const x of [-0.15, 0.15]) k.plank(0.232, 0.042, 0.014, WALNUT, T(x, 0.026, 0.025, Math.PI / 2)); p.position.set(0, 0.026, 0.004); p.rotation.set(0.16, 0.42, 0)
  } else if (form === 'earrings') { const f = Math.min(0.26 / s.y, 0.3 / s.x), H = s.y * f; piece.scale.multiplyScalar(f); foot(0.08); k.rod([V(0, 0.015, -0.012), V(0, H + 0.045, -0.012)], 0.008, WALNUT, wood()); k.rod([V(-s.x * f * 0.56, H + 0.036, -0.012), V(0, H + 0.042, -0.012), V(s.x * f * 0.56, H + 0.036, -0.012)], 0.0065, BRASS); p.position.set(0, 0.034, 0) }
  else if (form === 'pendant' || form === 'lock') { const f = Math.min(0.33 / s.y, 0.27 / s.x), H = s.y * f; piece.scale.multiplyScalar(f); deep = s.z * f * 0.5; bust(0.31, H + 0.085, LINEN) }
  else if (form === 'hairpin') { const f = 0.36 / s.x; piece.scale.multiplyScalar(f); deep = s.z * f * 0.5; silk(0.4, s.y * f + 0.03, 0.72, '#a9d3bd', '#7fb49c') }
  else if (form === 'brooch') { const f = 0.25 / s.x; piece.scale.multiplyScalar(f); deep = s.z * f * 0.5; silk(0.3, s.y * f + 0.03, 0.6, '#f3cfa6', '#d9a877') }
  else { // round things lie on a fat linen roll
    const f = 0.29 / Math.max(s.x, s.z); piece.scale.multiplyScalar(f); const r = s.x * f * 0.33; k.add(linen(), new THREE.LatheGeometry([[0, -0.17], [r * 0.7, -0.17], [r, -0.13], [r * 1.02, 0], [r, 0.13], [r * 0.7, 0.17], [0, 0.17]].map(q => new THREE.Vector2(q[0], q[1])), 28).scale(1, 1, 0.8).rotateX(Math.PI / 2 - 0.62), LINEN, T(0, r * 0.8 + 0.07, 0)); foot(0.1); p.rotation.x = 0.92; p.position.set(0, r * 0.8 + 0.09, -0.02); piece.position.y -= s.y * f * 0.5
  }
  const st = k.build(); st.name = 'stand'; g.add(st, p); return g
}
