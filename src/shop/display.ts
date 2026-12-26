/** Shop furniture for one piece of jewelry: a padded bust, silk over a wedge, a slotted ring tray, a bar for earrings. Nothing on the stall balances by itself. */
import * as THREE from 'three'
import { Kit, sheet, T, V, weave, wood } from './kit.ts'
import { whenPainted } from './painted.ts'
import type { Form } from './jewelry/spec.ts'
const VELVET = '#5b3550', PLUSH = '#7a4b68', LINEN = '#ffe2ae', WALNUT = '#6d4a35', BRASS = '#c99a4a'
// finer than sacking, and it keeps a little of the warmth that bounces about under a red awning
let lin: THREE.MeshStandardMaterial | null = null
const linen = () => { if (lin) return lin; const n = weave().normalMap!.clone(); n.wrapS = n.wrapT = THREE.RepeatWrapping; n.repeat.set(3, 3); n.needsUpdate = true; whenPainted(() => { n.needsUpdate = true }); return lin = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.95, normalMap: n, normalScale: new THREE.Vector2(0.4, 0.4), emissive: '#ff9a55', emissiveIntensity: 0.13 }) }
/** `piece` is about one unit tall with its foot at the origin. Returns piece and stand together, foot at the origin, about 0.36 tall at most. */
/** Bands that have things hanging from them, which must hang down on the stall as well. */
const HANGS = new Set(['charm', 'bells', 'bell', 'drop', 'chain'])
export function display(piece: THREE.Object3D, form: Form, design = ''): THREE.Group {
  const g = new THREE.Group(), k = new Kit(form.length * 7 + 3), p = new THREE.Group(); p.add(piece); const b = new THREE.Box3().setFromObject(piece), s = b.getSize(new THREE.Vector3())
  const foot = (r: number) => k.lathe([[0, 0], [r, 0], [r * 1.04, 0.007], [r * 0.94, 0.017], [r * 0.3, 0.022], [0, 0.022]], WALNUT)
  /** How much the piece keeps the light from the cloth right behind it: 0 to 1 at a place in its own plane, a little below and beside what casts it. Painted into the cloth, so it costs nothing to draw. */
  const shade = () => {
    const c = 0.0055, n = 96, a = new Float32Array(n * n), q = V(0, 0, 0), inv = new THREE.Matrix4(); p.updateWorldMatrix(true, true); inv.copy(p.matrixWorld).invert()
    piece.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh || o.parent instanceof THREE.LOD && o.parent.levels[0].object !== o) return; const w = inv.clone().multiply(m.matrixWorld), P = m.geometry.attributes.position, step = Math.max(1, Math.floor(P.count / 20000)); for (let i = 0; i < P.count; i += step) { q.fromBufferAttribute(P, i).applyMatrix4(w); const x = Math.round((q.x + 0.004) / c + n / 2), y = Math.round((q.y - 0.007) / c + 12); if (x >= 0 && x < n && y >= 0 && y < n) a[y * n + x] = 1 } })
    for (let r = 0; r < 6; r++) for (const d of [1, n]) { let was = 0; for (let i = d; i < n * n - d; i++) { const v = a[i]; a[i] = (d === 1 ? was : a[i - d]) * 0.25 + v * 0.5 + a[i + d] * 0.25; was = v } }
    return (x: number, y: number) => { const X = x / c + n / 2, Y = y / c + 12, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j; if (i < 0 || j < 0 || i > n - 2 || j > n - 2) return 0; const k = j * n + i; return Math.min(1, (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + n] * (1 - u) + a[k + n + 1] * u) * v) }
  }
  const ink = new THREE.Color(), dim = (c: string, k: number) => '#' + ink.set(c).lerp(new THREE.Color('#5a2f2c'), Math.min(0.85, k * 0.95)).getHexString()
  let deep = 0 // half the piece's thickness, once scaled
  const lean = (tilt: number, y: number, z: number, lift: number, off: number) => { const m = new THREE.Matrix4().makeRotationX(-tilt).setPosition(0, y, z); p.quaternion.setFromAxisAngle(V(1, 0, 0), -tilt); p.position.copy(V(0, lift, off).applyMatrix4(m)); return m }
  /** neck and shoulders, padded, leaning back a little */
  const bust = (w: number, h: number, c: string) => {
    const under = shade(), m = lean(0.26, 0.014, 0.03, 0.036, 0.043 + deep), wide = (v: number) => { const n = Math.min(1, Math.max(0, (v - 0.5) / 0.34)), q = n * n * (3 - 2 * n); return w * 0.5 * ((0.8 + 0.2 * Math.sin(Math.min(1, v / 0.5) * Math.PI * 0.5)) * (1 - q) + q * (0.4 + 0.1 * Math.max(0, v - 0.84) / 0.16)) }
    for (const side of [1, -1]) k.add(linen(), sheet(36, 40, (u, v) => { const x = u * 2 - 1, e = Math.min(1, Math.min(v, 1 - v) * 14); return V(x * wide(v) * (0.9 + 0.1 * e), v * h, side * (side > 0 ? 0.052 : 0.024) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x), 2.3)), 0.55) * Math.sqrt(e) * (side > 0 ? 0.78 + 0.22 * Math.sin(Math.min(1, v / 0.62) * Math.PI) + 0.14 * Math.exp(-(((Math.abs(x) - 0.42) / 0.2) ** 2) - ((v - 0.3) / 0.17) ** 2) : 1)) }, () => 0, (u, v) => { const x = Math.abs(u * 2 - 1); const base = x > 0.93 || v < 0.03 || v > 0.97 ? '#c79a5c' : c; return side > 0 ? dim(base, under((u * 2 - 1) * wide(v), v * h - 0.036)) : base }), '#fff', m.clone())
    k.lathe([[0, 0], [0.095, 0], [0.1, 0.008], [0.088, 0.016], [0.05, 0.022], [0, 0.022]], WALNUT, T(0, 0, 0.01)); k.rod([V(0, h * 0.7, -0.02), V(0, h * 0.35, -0.06), V(0, 0.01, -0.045)].map((q, i) => i < 2 ? q.applyMatrix4(m) : q), 0.007, WALNUT, wood())
  }
  /** a length of silk thrown over a wedge */
  const silk = (w: number, h: number, tilt: number, c: string, d: string) => {
    const under = shade(); lean(tilt, 0.022, 0.05, 0.012, 0.008 + deep); const m = new THREE.Matrix4().makeRotationX(-tilt).setPosition(0, 0.022, 0.05), sg = (q: number) => Math.sign(q) * Math.pow(Math.abs(q), 0.55), o = V(0, 0, 0)
    k.add(linen(), sheet(96, 34, (u, v) => { const a = u * Math.PI * 2, x = sg(Math.cos(a)) * w / 2, y = h / 2 + sg(Math.sin(a)) * h / 2; const t = Math.min(1, v / 0.62), q = Math.max(0, (v - 0.62) / 0.38), pad = 0.0045 * (1 - t ** 6) + Math.sin(x * t * 23 + y * 9) * 0.0016; o.set(x * t, h / 2 + (y - h / 2) * t, pad).applyMatrix4(m); if (q > 0) { const f = 0.5 + 0.5 * Math.sin(a * 11 + Math.sin(a * 3) * 1.4), g = q * q * (0.018 + 0.034 * f), l = Math.hypot(Math.cos(a), Math.sin(a)); o.x += Math.cos(a) / l * g; o.z -= Math.sin(a) / l * g; o.y *= 1 - q * (0.94 + 0.06 * f); o.y += q * 0.003 } return o.clone() }, () => 0, (u, v) => { if (v > 0.95) return '#d6ab58'; const a = u * Math.PI * 2, t = Math.min(1, v / 0.62); return dim(v > 0.62 ? d : c, under(sg(Math.cos(a)) * w / 2 * t, h / 2 + sg(Math.sin(a)) * h / 2 * t - 0.012)) }), '#fff')
  }
  if (form === 'ring') { // upright in the slot of a little padded tray
    const f = 0.3 / Math.max(s.y, s.x); piece.scale.multiplyScalar(f); for (const [z, d] of [[0.077, 0.108], [-0.036, 0.104]]) k.cushion(0.285, d, 0.088, PLUSH, T(0, 0.062, z), linen()) // two pillows with the slot between them
    k.plank(0.31, 0.02, 0.24, WALNUT, T(0, 0.01, 0.025)); for (const z of [0.14, -0.09]) k.plank(0.31, 0.042, 0.014, WALNUT, T(0, 0.026, z)); for (const x of [-0.15, 0.15]) k.plank(0.232, 0.042, 0.014, WALNUT, T(x, 0.026, 0.025, Math.PI / 2)); p.position.set(0, 0.026, 0.004); p.rotation.set(0.16, 0, 0); g.rotation.y = 0.42 // the ring stands in the slot, along it
  } else if (form === 'earrings') { const f = Math.min(0.26 / s.y, 0.3 / s.x), H = s.y * f; piece.scale.multiplyScalar(f); let post: number[] | undefined; piece.traverse(o => { post ??= o.userData.post }); const y = post ? 0.034 + post[1] * f - 0.009 : H + 0.036, z = post ? post[2] * f : -0.012, S = post ? z - 0.022 : z; foot(0.08); k.rod([V(0, 0.015, S), V(0, y + 0.009, S)], 0.008, WALNUT, wood()); k.rod([V(-s.x * f * 0.56, y, z), V(0, y + (post ? 0 : 0.006), z), V(s.x * f * 0.56, y, z)], 0.0065, BRASS); if (post) k.rod([V(0, y, S), V(0, y, z)], 0.006, BRASS); p.position.set(0, 0.034, 0) } // studs go through the bar, hooks hang over it
  else if (form === 'pendant' || form === 'lock') { const f = Math.min(0.33 / s.y, 0.27 / s.x), H = s.y * f; piece.scale.multiplyScalar(f); deep = s.z * f * 0.5; bust(0.29, H + 0.06, PLUSH) }
  else if (form === 'hairpin') { const f = 0.36 / s.x; piece.scale.multiplyScalar(f); deep = s.z * f * 0.5; silk(0.38, s.y * f + 0.015, 0.72, '#4f7a72', '#3f655f') }
  else if (form === 'brooch' || form === 'clasp' || form === 'belt' || form === 'cuff') { const f = Math.min(0.25 / s.x, 0.27 / s.y); piece.position.x -= (b.min.x + b.max.x) / 2 * f; piece.scale.multiplyScalar(f); deep = s.z * f * 0.5; silk(Math.min(0.29, s.x * f + 0.03), s.y * f + 0.015, 0.6, PLUSH, VELVET) }
  else { // round things sit on a padded cone, slid down until it stops them: it is as wide each way as this piece is inside
    const f = 0.27 / Math.max(s.x, s.z), n = 48, mid = b.getCenter(V(0, 0, 0)), pts: number[] = [], ys: number[] = [], q = V(0, 0, 0); piece.updateWorldMatrix(true, true)
    piece.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; const a = m.geometry.attributes.position, step = Math.max(1, Math.floor(a.count / 6000)); for (let i = 0; i < a.count; i += step) { q.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); pts.push(q.x - mid.x, q.z - mid.z); ys.push(q.y - b.min.y) } })
    const inner = (cz: number) => { const r = Array(n).fill(9) as number[]; for (let i = 0; i < pts.length; i += 2) { const x = pts[i], z = pts[i + 1] - cz, k = Math.floor((Math.atan2(x, z) / 6.2832 + 1) * n) % n; r[k] = Math.min(r[k], Math.hypot(x, z)) } return r }
    let cz = 0, best = 0; for (let c = -0.12; c <= 0.121; c += 0.02) { const w = Math.min(...inner(c * s.z)); if (w > best) { best = w; cz = c * s.z } }
    const raw = inner(cz), typical = [...raw].sort((a, c) => a - c)[n >> 1], full = raw.map(v => v > typical * 1.35 ? typical : v), low = full.map((_, i) => Math.min(...[-2, -1, 0, 1, 2].map(d => full[(i + d + n) % n]))), R = low.map((_, i) => [-2, -1, 0, 1, 2].reduce((a, d) => a + low[(i + d + n) % n], 0) / 5 * f * 1.012)
    const H = s.y * f, band = ys.filter((_, i) => Math.hypot(pts[i * 2], pts[i * 2 + 1] - cz) < typical * 1.08).sort((a, c) => a - c), yb = (band[band.length >> 1] ?? s.y / 2) * f, big = Math.max(...R), press = (y: number, lo: number, hi: number) => y > lo && y < hi ? 0.8 : Math.exp(-(((y < lo ? lo - y : y - hi) / 0.011) ** 2)) * 0.8, swell = (y: number, e: number) => Math.exp(-(((y - e) / 0.014) ** 2))
    const rollAt = (w: number) => { const a = w * n, i = Math.floor(a) % n, g = a - Math.floor(a); return R[i] * (1 - g) + R[(i + 1) % n] * g }, turn = new THREE.Matrix4()
    if (form !== 'circlet' && s.y < 0.5 * Math.max(s.x, s.z) && !HANGS.has(design)) { // a plain band goes round a velvet roll lying on its side, with its best stone up towards whoever is buying
      const ext = 0.042, high = big + 0.03; turn.makeRotationX(-0.62).setPosition(0, high, 0).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)).multiply(new THREE.Matrix4().makeTranslation(0, -H / 2, 0))
      k.add(linen(), sheet(n * 2, 40, (u, v) => { const w = u * Math.PI * 2, e = Math.min(1, Math.min(v, 1 - v) / 0.16), y = v < 0.16 ? -ext - 0.012 + e * 0.012 : v > 0.84 ? H + ext + 0.012 - e * 0.012 : -ext + (v - 0.16) / 0.68 * (H + ext * 2), r = rollAt(u) * Math.sin(e * Math.PI / 2) ** 0.8 * (1 + 0.04 * swell(y, -0.013) + 0.04 * swell(y, H + 0.013)); return V(Math.sin(w) * r, y, Math.cos(w) * r).applyMatrix4(turn) }, () => 0, (_u, v) => { const y = -ext + (v - 0.16) / 0.68 * (H + ext * 2); return v < 0.1 || v > 0.9 ? VELVET : dim(PLUSH, press(y, 0, H)) }), '#fff')
      const X = H / 2 + ext * 0.72; k.plank(X * 2 + 0.05, 0.016, big * 1.5, WALNUT, T(0, 0.008, 0)); for (const e of [-1, 1]) k.plank(big * 0.9, 0.04, 0.014, WALNUT, T(e * X, 0.03, 0, Math.PI / 2))
      piece.position.set(piece.position.x - mid.x * f, piece.position.y - b.min.y * f, piece.position.z - (mid.z + cz) * f); piece.scale.multiplyScalar(f); turn.decompose(p.position, p.quaternion, V(1, 1, 1))
    } else { // what has things hanging from it sits low on a small dome, and shows its own far side
      const at = 0.03, y0 = at + yb, up = Math.min(0.075, big * 0.6), ring = form === 'circlet', lift = (e: number) => ring ? Math.sin(Math.min(1, e * 1.6) * Math.PI) * 0.016 - 0.03 * e : Math.sin(e * Math.PI / 2) * up; turn.makeRotationX(0.3).setPosition(0, 0.026, -0.012)
      k.add(linen(), sheet(n * 2, 34, (u, v) => { const w = u * Math.PI * 2, c = Math.min(1, v / 0.4), e = Math.max(0, (v - 0.4) / 0.6), y = c * y0 + lift(e), r = rollAt(u) * (e > 0 ? ring ? 1 - e : Math.cos(e * Math.PI / 2) ** 0.75 : 0.92 + 0.08 * c); return V(Math.sin(w) * r, y, Math.cos(w) * r).applyMatrix4(turn) }, () => 0, (_u, v) => dim(v > 0.4 && !(ring && v > 0.62) ? PLUSH : VELVET, press(v < 0.4 ? v / 0.4 * y0 : y0 + (v - 0.4) * 0.1, y0 - 0.01, y0 + 0.004))), '#fff')
      foot(0.1); piece.position.set(piece.position.x - mid.x * f, piece.position.y - b.min.y * f, piece.position.z - (mid.z + cz) * f); piece.scale.multiplyScalar(f); p.position.copy(V(0, at, 0).applyMatrix4(turn)); p.rotation.x = 0.3
    }
  }
  const st = k.build(); st.name = 'stand'; p.name = 'ware'; g.add(st, p); return g
}
