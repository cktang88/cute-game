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
    k.plank(0.31, 0.02, 0.24, WALNUT, T(0, 0.01, 0.025)); for (const z of [0.14, -0.09]) k.plank(0.31, 0.042, 0.014, WALNUT, T(0, 0.026, z)); for (const x of [-0.15, 0.15]) k.plank(0.232, 0.042, 0.014, WALNUT, T(x, 0.026, 0.025, Math.PI / 2)); p.position.set(0, 0.026, 0.004); p.rotation.set(0.16, 0, 0); g.rotation.y = 0.42 // the ring stands in the slot, along it
  } else if (form === 'earrings') { const f = Math.min(0.26 / s.y, 0.3 / s.x), H = s.y * f; piece.scale.multiplyScalar(f); let post: number[] | undefined; piece.traverse(o => { post ??= o.userData.post }); const y = post ? 0.034 + post[1] * f - 0.009 : H + 0.036, z = post ? post[2] * f : -0.012, S = post ? z - 0.022 : z; foot(0.08); k.rod([V(0, 0.015, S), V(0, y + 0.009, S)], 0.008, WALNUT, wood()); k.rod([V(-s.x * f * 0.56, y, z), V(0, y + (post ? 0 : 0.006), z), V(s.x * f * 0.56, y, z)], 0.0065, BRASS); if (post) k.rod([V(0, y, S), V(0, y, z)], 0.006, BRASS); p.position.set(0, 0.034, 0) } // studs go through the bar, hooks hang over it
  else if (form === 'pendant' || form === 'lock') { const f = Math.min(0.33 / s.y, 0.27 / s.x), H = s.y * f; piece.scale.multiplyScalar(f); deep = s.z * f * 0.5; bust(0.31, H + 0.085, LINEN) }
  else if (form === 'hairpin') { const f = 0.36 / s.x; piece.scale.multiplyScalar(f); deep = s.z * f * 0.5; silk(0.4, s.y * f + 0.03, 0.72, '#a9d3bd', '#7fb49c') }
  else if (form === 'brooch' || form === 'clasp' || form === 'belt' || form === 'cuff') { const f = Math.min(0.25 / s.x, 0.27 / s.y); piece.position.x -= (b.min.x + b.max.x) / 2 * f; piece.scale.multiplyScalar(f); deep = s.z * f * 0.5; silk(0.3, s.y * f + 0.03, 0.6, '#f3cfa6', '#d9a877') }
  else { // round things sit on a padded cone, slid down until it stops them: it is as wide each way as this piece is inside
    const f = 0.27 / Math.max(s.x, s.z), n = 48, mid = b.getCenter(V(0, 0, 0)), pts: number[] = [], q = V(0, 0, 0); piece.updateWorldMatrix(true, true)
    piece.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; const a = m.geometry.attributes.position, step = Math.max(1, Math.floor(a.count / 6000)); for (let i = 0; i < a.count; i += step) { q.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); pts.push(q.x - mid.x, q.z - mid.z) } })
    const inner = (cz: number) => { const r = Array(n).fill(9) as number[]; for (let i = 0; i < pts.length; i += 2) { const x = pts[i], z = pts[i + 1] - cz, k = Math.floor((Math.atan2(x, z) / 6.2832 + 1) * n) % n; r[k] = Math.min(r[k], Math.hypot(x, z)) } return r }
    let cz = 0, best = 0; for (let c = -0.12; c <= 0.121; c += 0.02) { const w = Math.min(...inner(c * s.z)); if (w > best) { best = w; cz = c * s.z } }
    const raw = inner(cz), typical = [...raw].sort((a, c) => a - c)[n >> 1], full = raw.map(v => v > typical * 1.35 ? typical : v), low = full.map((_, i) => Math.min(...[-2, -1, 0, 1, 2].map(d => full[(i + d + n) % n]))), R = low.map((_, i) => [-2, -1, 0, 1, 2].reduce((a, d) => a + low[(i + d + n) % n], 0) / 5 * f * 0.985)
    const at = 0.055, H = s.y * f, top = at + H + 0.035, tilt = 0.34, turn = new THREE.Matrix4().makeRotationX(tilt).setPosition(0, 0.03, -0.02), wide = (y: number) => 1 - 0.2 * Math.max(0, (y - at) / (top - at)) + 0.1 * Math.max(0, (at - y) / at)
    k.add(linen(), sheet(n * 2, 26, (u, v) => { const a = u * n, i = Math.floor(a) % n, g = a - Math.floor(a), r = R[i] * (1 - g) + R[(i + 1) % n] * g, w = u * Math.PI * 2, c = Math.min(1, v / 0.72), e = Math.max(0, (v - 0.72) / 0.28), y = c * (top - 0.02) + Math.sin(e * Math.PI / 2) * 0.02; return V(Math.sin(w) * r * wide(y) * Math.cos(e * Math.PI / 2) ** 0.6, y, Math.cos(w) * r * wide(y) * Math.cos(e * Math.PI / 2) ** 0.6).applyMatrix4(turn) }, () => 0, () => LINEN), '#fff')
    foot(0.11); piece.position.set(piece.position.x - mid.x * f, piece.position.y - b.min.y * f, piece.position.z - (mid.z + cz) * f); piece.scale.multiplyScalar(f); p.position.copy(V(0, at, 0).applyMatrix4(turn)); p.rotation.x = tilt
  }
  const st = k.build(); st.name = 'stand'; g.add(st, p); return g
}
