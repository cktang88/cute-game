/**
 * Ski glasses: one wide lens drawn round the face, a slim bar along the brow, a narrow strap. Down over the eyes on the slope, pushed up
 * on the brow everywhere else. One looks through the lens, so whoever wears them still has a face.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { tube, type Body } from './body.ts'

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), cl = THREE.MathUtils.clamp, ss = (a: number, b: number, x: number) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
let pane: THREE.MeshStandardMaterial | null = null, bar: THREE.MeshStandardMaterial | null = null
const lensMat = () => { if (pane) return pane; const m = pane = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0, transparent: true, side: THREE.DoubleSide, depthWrite: false }); m.name = 'ski lens'
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vL;')
    .replace('#include <opaque_fragment>', `float fr_ = pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.5), g_ = vL.x * 1.5 + vL.y * .33 + normal.x * .35, sh_ = smoothstep(.62, .66, g_) * smoothstep(.86, .82, g_) + .6 * smoothstep(.91, .93, g_) * smoothstep(.99, .97, g_);
      outgoingLight = mix(outgoingLight, outgoingLight * 1.15 + vec3(.55, .60, .66) * .5, sh_ * .55 + fr_ * .35); diffuseColor.a = clamp(mix(.40, .74, smoothstep(.05, .95, vL.y)) + fr_ * .4 + sh_ * .12, 0., .94);\n#include <opaque_fragment>`) }; m.customProgramCacheKey = () => 'skilens1'; return m }
const barMat = () => bar ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, side: THREE.DoubleSide })
export interface Shades { group: THREE.Group; /** 0 on the brow .. 1 over the eyes */ set(down: number): void; dispose(): void }

/** `fluff` is the thickness of the coat on the head, `hat` how far a hat stands out there. The group hangs on the head's bone. */
export function skiGlasses(b: Body, fluff: number, hat: number, tint: [string, string] = ['#5c2a66', '#f0803c'], frame = '#f4f0e6'): Shades {
  const hc = V(b.def.hc[0], b.def.hc[1], b.def.hc[2]), E = b.eyes[0], r = E.r, ey = (b.eyes[0].p.y + b.eyes[1].p.y) / 2, ez = Math.atan2(Math.abs(E.p.x), E.p.z - hc.z), flat = Math.hypot(E.p.x, E.p.z - hc.z), A = Math.min(1.42, ez + Math.asin(cl(r / flat, 0, 0.8)) * 1.45 + 0.1), N = 44, M = 10
  const topAt = (a: number) => ey + r * (1.16 + 0.20 * Math.abs(a / A)) - r * 0.72 * ss(0.76, 1, Math.abs(a / A)), low = Math.max(ey - r * 0.25, Math.min(ey + r * 0.5, b.def.nose.y + b.def.nose.h * 0.7 + 0.012)), botAt = (a: number) => { const u = Math.abs(a / A), notch = Math.exp(-((a / Math.max(0.12, ez * 0.5)) ** 2)); return THREE.MathUtils.lerp(ey - r * 1.1, low, notch) + r * 1.42 * ss(0.58, 1, u) }
  // how far out it has to stand: clear of the cheeks, the bridge of the nose and, above all, the eyes
  const need: number[] = []; for (let i = 0; i <= N; i++) { const a = (i / N * 2 - 1) * A, s = Math.sin(a), c = Math.cos(a); let R = 0; for (let j = 0; j <= 6; j++) { const y = botAt(a) + (topAt(a) - botAt(a)) * j / 6, q = b.field.ray([s * 0.9, y, hc.z + c * 0.9], [-s, 0, -c]); if (q) R = Math.max(R, Math.hypot(q.p[0], q.p[2] - hc.z) + fluff * 0.45) }
    for (const e of b.eyes) { const o = e.p.clone().addScaledVector(e.n, r * 0.1), px = o.x, pz = o.z - hc.z, along = px * s + pz * c, off = Math.abs(px * c - pz * s); if (off < r) R = Math.max(R, along + Math.sqrt(r * r - off * off) * 0.75) } need.push(R + 0.012) }
  let R = need.map((_, i) => Math.max(...need.slice(Math.max(0, i - 3), i + 4))); { const x = R.map((q, i) => { const a = (i / N * 2 - 1) * A; return [Math.sin(a) * q, Math.cos(a) * q] }) // a lens bends one way only: over the hollows, never into them
    for (let it = 0; it < 60; it++) for (let i = 1; i < N; i++) { const a = (i / N * 2 - 1) * A, p = x[i - 1], q = x[i + 1], dx = q[0] - p[0], dz = q[1] - p[1], den = Math.sin(a) * dz - Math.cos(a) * dx, k = den ? (p[0] * dz - p[1] * dx) / den : 0; if (k > R[i]) { R[i] = k; x[i] = [Math.sin(a) * k, Math.cos(a) * k] } } }
  for (let it = 0; it < 4; it++) R = R.map((q, i) => Math.max(need[i], (R[Math.max(0, i - 1)] + 2 * q + R[Math.min(N, i + 1)]) / 4))
  const on = (u: number, v: number, off = 0) => { const a = (u * 2 - 1) * A, i = u * N, k = Math.min(N - 1, i | 0), q = R[k] + (R[k + 1] - R[k]) * (i - k) + off - 0.010 * (v * 2 - 1) ** 2; return V(Math.sin(a) * q, botAt(a) + (topAt(a) - botAt(a)) * v - hc.y, Math.cos(a) * q) }
  const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [], c0 = new THREE.Color(tint[0]), c1 = new THREE.Color(tint[1]), c = new THREE.Color()
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const p = on(i / N, j / M); pos.push(p.x, p.y, p.z); uv.push(i / N, j / M); c.copy(c1).lerp(c0, ss(0.05, 0.95, j / M)); col.push(c.r, c.g, c.b); if (i && j) { const q = i * (M + 1) + j; idx.push(q - M - 2, q - 1, q, q - M - 2, q, q - M - 1) } }
  const lens = new THREE.BufferGeometry(); lens.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lens.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); lens.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); lens.setIndex(idx); lens.computeVertexNormals()
  const paint = (g: THREE.BufferGeometry, h: string) => { const k = new THREE.Color(h), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); const o = new THREE.BufferGeometry(); o.setAttribute('position', g.attributes.position); o.setAttribute('normal', g.attributes.normal); o.setAttribute('color', new THREE.BufferAttribute(a, 3)); o.setIndex(g.index); return o }
  const row = (v: number) => Array.from({ length: 33 }, (_, i) => on(i / 32, v, 0.001)), bits = [paint(tube(row(1), t => 0.0062 + 0.0034 * Math.sin(t * Math.PI), 60, 8), frame), paint(tube(row(0), 0.0032, 60, 6), frame)]
  // the strap: from one hinge round the back to the other, a finger wide
  { const w = 0.0125, y0 = (on(1, 0).y + on(1, 1).y) / 2, P: number[] = [], I: number[] = [], K = 40, end = on(1, 0.5), hu = Math.atan2(end.x, end.z), last = Math.hypot(end.x, end.z); for (let i = 0; i <= K; i++) { const a = hu + (Math.PI * 2 - 2 * hu) * i / K, s = Math.sin(a), cc = Math.cos(a), t = Math.min(i, K - i) / 5, y = y0 + 0.012 * Math.sin(i / K * Math.PI), q = b.field.ray([s * 0.9, y + hc.y, hc.z + cc * 0.9], [-s, 0, -cc]); let k = q ? Math.hypot(q.p[0], q.p[2] - hc.z) + fluff * 1.25 + 0.012 : last; if (b.field.ray([s * 0.9, y + hc.y, hc.z + cc * 0.9], [-s, 0, -cc]) && k > 0.4) k = 0.4; k = THREE.MathUtils.lerp(last - 0.003, k, cl(t, 0, 1)); for (const h of [-1, 1]) P.push(s * k, y + h * w, cc * k); if (i) { const n = i * 2; I.push(n - 2, n, n - 1, n - 1, n, n + 1) } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); bits.push(paint(g, '#39465c')) }
  const solid = mergeGeometries(bits)!, group = new THREE.Group(), turn = new THREE.Group(), a = new THREE.Mesh(solid, barMat()), l = new THREE.Mesh(lens, lensMat()); a.castShadow = false; l.renderOrder = 3; for (const o of [a, l]) o.userData.always = o.userData.alone = true /* on somebody who moves: never sieved out (world/sieve.ts) nor welded to others (core/fuse.ts) */; turn.add(a, l); group.add(turn); group.name = 'ski glasses'
  const h = b.def.rest.head; group.position.set(hc.x - h[0], hc.y - h[1], hc.z - h[2])
  // pushed up: turned about the middle of the head until the lower edge is clear of the eyes, and as far out as the brow or the hat asks
  const want = ey + r * 1.55 - hc.y, p0 = on(0.5 + 0.5 * ez / A, 0), R0 = Math.hypot(p0.y, p0.z), back = Math.asin(cl(want / R0, -0.95, 0.95)) - Math.atan2(p0.y, p0.z), out = V(0, 0, 0); let big = 1
  for (let i = 4; i <= N - 4; i += 4) for (let j = 0; j <= M; j += 2) { out.copy(on(i / N, j / M)).applyAxisAngle(V(1, 0, 0), -back); const L = out.length(), q = b.field.exit([hc.x, hc.y, hc.z], [out.x / L, out.y / L, out.z / L]), d = Math.hypot(q[0] - hc.x, q[1] - hc.y, q[2] - hc.z); if (d < 0.36) big = Math.max(big, (d + fluff * 0.8 + 0.008 + hat) / L) }
  big = Math.min(big, 1.22)
  return { group, set(down) { const k = 1 - cl(down, 0, 1); turn.rotation.x = -back * k; turn.scale.setScalar(1 + (big - 1) * k + 0.05 * Math.sin(k * Math.PI)) }, dispose() { solid.dispose(); lens.dispose(); group.removeFromParent() } }
}
