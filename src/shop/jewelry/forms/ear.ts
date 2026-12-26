/** Fifteen pairs of earrings. Each function makes one earring round x = 0; `k` is 1 for the left ear and -1 for the right. */
import * as THREE from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { outward, polished, Smith, V, WOOD, at, circle, type Stone } from '../smith.ts'
import { SIZES, type Detail, type Piece } from '../spec.ts'
import { DOWN, EYE, F, LOW, UP, X, carve, flat, flower, halo, hangStone, hook, lathe, over, post, strand, swell, top as crown, wide } from './parts.ts'

interface Ear { s: Smith; st: Stone[]; n: number; d: Detail; k: number; /** by size: small, medium, large, statement */ z: <T>(...v: [T, T, T, T]) => T }
const P = Math.PI
/** Stone i, or none if the maker did not have that many. */
const some = (c: Ear, from: number) => c.st.slice(from)
/** Sizes a round row so that a pair of stones faces a pair: the i-th from the middle. */
const mirror = (st: Stone[], i: number, mid: number) => st.length ? st[Math.abs(i - mid) % st.length] : undefined

const EARS: Record<string, (c: Ear) => void> = {
  stud({ s, st, n, d, z }) {
    const r = z(0.062, 0.078, 0.098, 0.125), c = V(0, 0.6, 0); let R: number
    if (n > 1) R = flower(s, c, st[0], r, st.slice(1), r * z(0.42, 0.44, 0.46, 0.46), { n: n === 2 ? z(5, 6, 7, 8) : n === 3 ? z(6, 6, 8, 8) : n === 4 ? 6 : undefined })
    else { s.set(st[0], V(0, 0.6, over(s, st[0], r)), F, r, V(0, 1, 0), { back: true }); R = s.reach(st[0], r, UP); for (const a of [0, 0.7, UP, 2.4]) R = Math.max(R, s.reach(st[0], r, a)); if (z(0, 1, 1, 1)) { R += 0.012; halo(s, c, R, z(0, 0.0065, 0.008, 0.01), 8, r * 0.34); R += z(0, 0.018, 0.022, 0.027) } }
    if (z(0, 0, 1, 1) && n === 1) { const m = z(0, 0, 14, 16), q = z(0, 0, 0.013, 0.017); for (let i = 0; i < m; i++) { const a = i / m * P * 2, e = R + q * 0.8; s.pearl(V(Math.cos(a) * e, 0.6 + Math.sin(a) * e, 0), q) } R += q * 1.8 }
    if (carve(d)) for (const a of z([UP], [0.9, P - 0.9], [0.6, UP, P - 0.6], [0.35, 1.0, P - 1.0, P - 0.35])) { const u = V(Math.cos(a), Math.sin(a), 0); s.wire([c.clone().addScaledVector(u, r * 0.34).setZ(-0.001), c.clone().addScaledVector(u, R).setZ(-0.001)], 0.007, { seg: 4, wood: true }); s.grow(d, c.clone().addScaledVector(u, R - 0.004).setZ(-0.001), z(0.07, 0.085, 0.1, 0.12), a, 0.0095) }
    post(s, V(0, 0.6, 0), 0.17, r * 0.44); if (d === 'knot') { const e = V(0, 0.6 - R - 0.012, 0); s.wire([V(0, 0.6 - r * 0.34, -0.001), V(0, e.y + 0.012, -0.001)], 0.007, { seg: 4, wood: true }); s.eye(e, F, 0.016, 0.0052); s.silkDrop(e, z(0.032, 0.038, 0.045, 0.052), z(0.15, 0.19, 0.24, 0.3)) }
  },
  drop({ s, st, n, d, z }) {
    const r = z(0.066, 0.088, 0.115, 0.15), r2 = r * 0.5, e = hook(s, 0, 0.6, z(0.8, 0.9, 1, 1.1)), body = (E: THREE.Vector3, g: Stone) => hangStone(s, E, g, r, {
      lugs: d === 'knot' || n > 2 ? [LOW] : [], tips: d === 'knot' || n > 2 ? [] : [[LOW, r * 0.14]], stubs: carve(d) ? [0.55, P - 0.55] : [],
      then: ({ eyes, ends }) => { if (carve(d)) { s.grow(d, ends[0], r * 0.95, 0.42, 0.0095); s.grow(d, ends[1], r * 0.95, P - 0.42, 0.0095) } if (n > 2) hangStone(s, eyes[1], st[2], r * 0.4, { lugs: d === 'knot' ? [LOW] : [], tips: d === 'knot' ? [] : [[LOW, 0.011]], then: k => { if (d === 'knot') s.silkDrop(k.eyes[1], 0.036, 0.2, EYE) } }); else if (d === 'knot') s.silkDrop(eyes[1], r * 0.4, r * 2.1, EYE) } })
    if (n > 1) hangStone(s, e, st[1], r2, { lugs: [LOW], then: ({ eyes }) => { body(eyes[1], st[0]) } }); else if (z(0, 0, 1, 1)) strand(s, e, [['bead', 0.012], ['pearl', z(0, 0, 0.02, 0.026)], ['bead', 0.012]], { more: E => { body(E, st[0]) } }); else body(e, st[0])
  },
  long({ s, st, n, d, z }) {
    // a small stone at the ear, a jointed line, and the weight at the bottom
    const r = z(0.052, 0.062, 0.076, 0.096), m = z(1, 2, 3, 4), top = st[1] ?? st[0], rt = r * 0.72; const e = crown(s, top, rt, 0.8, { lugs: [LOW] }).eyes[0]
    const foot = (E: THREE.Vector3) => hangStone(s, E, st[0], r * 1.18, { lugs: d === 'knot' ? [LOW] : [], stubs: carve(d) ? [0.7, P - 0.7] : [], tips: d === 'knot' ? [] : [[LOW, 0.013]], then: ({ eyes, ends }) => { if (carve(d)) { s.grow(d, ends[0], r * 1.3, 1.05, 0.0095); s.grow(d, ends[1], r * 1.3, P - 1.05, 0.0095) } if (d === 'knot') s.silkDrop(eyes[1], r * 0.55, r * 3.2, EYE) } })
    const link = (E: THREE.Vector3, i: number): void => {
      if (i === m) { foot(E); return } const g = st[2 + i % Math.max(1, n - 2)]
      if (n > 2) { hangStone(s, E, g, r * (0.5 - 0.07 * i + 0.012 * i * i), { lugs: [LOW], then: k => link(k.eyes[1], i + 1) }); return }
      // a chased bar, square to the light, with a collar at each end
      s.hang(V(E.x, E.y - EYE, E.z), () => { const L = r * (1.15 + i * 0.12), q = s.jump(E, DOWN, X, EYE, EYE * 0.32, EYE * 1.12, EYE * 0.32), a = V(0, q.y - EYE, E.z), b = V(0, a.y - L, E.z); s.eye(q, F, EYE, EYE * 0.32); s.put(new THREE.CylinderGeometry(0.0115, 0.0115, L, 4, 1).rotateY(P / 4).translate(0, (a.y + b.y) / 2, E.z), WOOD[0]); for (const y of [a.y - 0.003, b.y + 0.003, (a.y + b.y) / 2]) s.grains(circle(12, t => V(Math.cos(t) * 0.0125, y, E.z + Math.sin(t) * 0.0125)), 0.0046, true); s.bead(V(0, a.y, E.z), 0.0095); const f = V(0, b.y - EYE, E.z); s.eye(f, F, EYE, EYE * 0.32); link(f, i + 1) })
    }; link(e, 0)
  },
  hoop({ s, st, d, z, n }) {
    // drawn wire, thick below and thin at the ear, one end hooked into an eye on the other
    const R = z(0.12, 0.165, 0.225, 0.3), w = z(0.0125, 0.0145, 0.0175, 0.021), c = V(0, 0.75 - R, 0), H = (a: number, q = R, y = 0) => V(Math.cos(a) * q, c.y + Math.sin(a) * q, y), thick = (a: number) => w * (0.42 + 0.58 * Math.pow(Math.max(0, 0.5 - 0.5 * Math.sin(a)), 0.55))
    const N = 90, a0 = UP + 0.16, T = P * 2 - 0.3, g = new THREE.BufferGeometry(), ps: number[] = [], ix: number[] = []
    for (let i = 0; i <= N; i++) { const a = a0 + i / N * T, t = thick(a) * (i === 0 || i === N ? 0.4 : 1); for (let j = 0; j <= 12; j++) { const b = j / 12 * P * 2, p = H(a, R + Math.cos(b) * t); ps.push(p.x, p.y, Math.sin(b) * t) } } for (let i = 0; i < N; i++) for (let j = 0; j < 12; j++) { const q = i * 13 + j; ix.push(q, q + 13, q + 1, q + 1, q + 13, q + 14) }
    g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setIndex(ix); g.computeVertexNormals(); s.put(g, WOOD[0]); const e0 = H(a0), e1 = H(a0 + T); s.eye(e0.clone().add(V(-0.006, -0.002, 0)), F, 0.0125, 0.0046); s.wire([e1.clone().add(V(0.006, -0.002, 0)), e1.clone().lerp(e0, 0.5).add(V(0, 0.004, 0)), e0.clone().add(V(-0.004, 0.002, 0.002)), e0.clone().add(V(-0.012, -0.004, -0.013))], 0.0052, { seg: 18, wood: true }); s.lobe = V(0, 0.752, 0)
    // stones along the bottom, a grain collar and a bead at the end of the row
    const m = n === 1 ? 1 : n === 2 ? 3 : n % 2 ? n : n + 1, mid = (m - 1) / 2, r0 = z(0.036, 0.046, 0.06, 0.078) * (m > 3 ? 0.82 : 1), size = (i: number) => r0 * Math.pow(0.86, Math.abs(i - mid)); let row = 0
    const collar = (a: number, k = 1) => { const t = thick(a), u = V(Math.cos(a), Math.sin(a), 0); s.grains(circle(16, b => H(a, R + Math.cos(b) * (t + 0.003), Math.sin(b) * (t + 0.003))), 0.0058 * k, true); void u }
    s.fit(j => { for (const e of [0, 1, -1]) { let a = 0; for (let i = e ? 1 : 0; i <= (e ? mid : 0); i++) { const g = mirror(st, mid + i, mid)!, r = size(mid + i); if (i) a += (s.reach(mirror(st, mid + i - 1, mid)!, size(mid + i - 1), 0) + s.reach(g, r, 0) + 0.012) / R * (1 + j * 0.05); const t = LOW + e * a, u = V(Math.cos(t), Math.sin(t), 0); s.set(g, H(t, R, thick(t) * 0.85 + s.base(g, r)), F, r, u, { back: true }); row = Math.max(row, a + s.reach(g, r, 0) / R) } } }, 10)
    row += 0.07; for (const e of [-1, 1]) { const q = z(0.014, 0.017, 0.021, 0.026); collar(LOW + e * row); s.bead(H(LOW + e * (row + (q + 0.004) / R)), q); collar(LOW + e * (row + (q * 2 + 0.008) / R)); let a = row + (q * 2 + 0.016) / R
      if (carve(d)) s.fit(i => { const t = LOW + e * (a + 0.02 + i * 0.04), T = V(-Math.sin(t) * e, Math.cos(t) * e, 0); s.ornament(d, z(0.075, 0.09, 0.11, 0.135), new THREE.Matrix4().makeBasis(T, V(-T.y, T.x, 0), F).setPosition(H(t, R, thick(t) * 0.7)), 0.009) }) }
    if (d === 'knot') { const e = V(0, c.y - R - w - 0.013, 0); s.eye(e, F, 0.0145, 0.0048); s.silkDrop(e, z(0.026, 0.032, 0.04, 0.05), z(0.13, 0.17, 0.22, 0.28), 0.0145) }
  },
  huggie({ s, st, d, z, n, k }) {
    // a short wide band closed on a hinge; turned a little so the row of stones can be seen
    const R = z(0.062, 0.076, 0.096, 0.12), W = z(0.026, 0.032, 0.04, 0.05), T = z(0.011, 0.013, 0.016, 0.02), yaw = new THREE.Matrix4().makeRotationY(k * 0.62).setPosition(0, 0.72 - R, 0), Q = (a: number, q = R, x = 0) => V(x, Math.sin(a) * q, Math.cos(a) * q).applyMatrix4(yaw), k0 = s.made.length
    const prof = [[-W, 0], [-W * 0.92, T * 0.8], [-W * 0.6, T], [W * 0.6, T], [W * 0.92, T * 0.8], [W, 0], [W * 0.9, -T * 0.5], [-W * 0.9, -T * 0.5], [-W, 0]], band = (a0: number, a1: number) => { const M = 60, ps: number[] = [], ix: number[] = []; for (let i = 0; i <= M; i++) { const a = a0 + (a1 - a0) * i / M; for (const [x, y] of prof) { const p = Q(a, R + y, x); ps.push(p.x, p.y, p.z) } } const w = prof.length; for (let i = 0; i < M; i++) for (let j = 0; j < w - 1; j++) { const q = i * w + j; ix.push(q, q + w, q + 1, q + 1, q + w, q + w + 1) } for (const [i, f] of [[0, 1], [M, 0]]) for (let j = 1; j < w - 2; j++) f ? ix.push(i * w, i * w + j, i * w + j + 1) : ix.push(i * w, i * w + j + 1, i * w + j); let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setIndex(ix); s.put(polished(toCreasedNormals(outward(g), 0.7)), WOOD[0]) }
    band(LOW - 0.35, UP - 0.12); band(UP + 0.62, P + UP - 0.38) // front and back; the post crosses the gap at the top
    const hinge = LOW - 0.365; s.wire([Q(hinge, R + 0.002, -W * 0.95), Q(hinge, R + 0.002, W * 0.95)], T * 0.95, { seg: 4, wood: true }); s.wire([Q(UP - 0.13, R + T * 0.2), Q(UP + 0.2, R + 0.002), Q(UP + 0.64, R + T * 0.2)], 0.0068, { seg: 10, wood: true }); s.lobe = Q(UP + 0.25)
    for (const x of [-1, 1]) s.grains(Array.from({ length: 30 }, (_, i) => Q(LOW - 0.25 + i / 29 * (P - 0.05), R + T * 0.72, x * W * 0.86)), T * 0.36)
    const m = n === 1 ? z(3, 3, 5, 5) : n === 2 ? z(3, 5, 5, 7) : n === 4 ? 7 : n === 3 ? 5 : 9, mid = (m - 1) / 2, r = Math.min(W * 0.82, R * 2.3 / m * 0.62); void k0
    for (let i = 0; i < m; i++) { const a = (i - mid) / m * 2.5 - 0.02, g = mirror(st, i, mid)!, o = Q(a, 1).sub(Q(a, 0)), r1 = r * (1 - 0.05 * Math.abs(i - mid)), rr = r1 * Math.min(1, W * 0.93 / Math.max(wide(s, g, r1), s.reach(g, r1, UP), s.reach(g, r1, LOW))), p = Q(a, R + T * 0.8);
      // each stone has a seat of its own on the band, with a beaded edge
      { const M = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), o)), q = Q(a, R + T * 0.2); lathe(s, [[0, 0.63], [0.76, 0.63], [0.86, 0.5], [0.98, 0], [0, -0.2]].reverse(), T, q, 24, M.clone().scale(V(rr / T * 0.9, 1, rr / T * 0.9))) }
      s.set(g, p.addScaledVector(o, s.base(g, rr)), o, rr, V(0, 1, 0).applyMatrix4(new THREE.Matrix4().extractRotation(yaw)).multiplyScalar(Math.cos(a)).addScaledVector(F, -Math.sin(a) * 0.5), { back: true }) }
    if (d !== 'plain') { const e = Q(LOW, R + T + 0.0125); s.eye(e, F, 0.0145, 0.0046); if (d === 'knot') s.silkDrop(e, z(0.026, 0.03, 0.036, 0.044), z(0.13, 0.16, 0.2, 0.26), 0.0145); else s.hang(V(e.x, e.y - 0.0145, e.z), () => { const E = s.jump(e, DOWN, X, 0.0145, 0.0046, 0.016, 0.0046, 0.0145, 0.0046), L = z(0.075, 0.09, 0.115, 0.145); s.eye(E, F, 0.0145, 0.0046); s.bead(V(E.x, E.y - 0.02, E.z), 0.0095); s.ornament(d, L, at(E.x, E.y - 0.022, E.z, LOW), 0.0095) }) }
  },
  chandelier({ s, st, n, d, z }) {
    // the frame: arches in rows, each row one longer than the last, on a rail with an eye under every post
    const rows = z(1, 2, 2, 3), g = z(0.066, 0.068, 0.082, 0.082), e = hook(s, 0, 0.78, 1), r0 = z(0.046, 0.052, 0.062, 0.074)
    hangStone(s, e, st[0], r0, { lugs: [LOW], then: ({ eyes }) => {
      const E0 = eyes[1]; s.hang(V(0, E0.y - EYE, E0.z), () => {
        const E = s.jump(E0, DOWN, X, EYE, EYE * 0.32, EYE * 1.12, EYE * 0.32); s.eye(E, F, EYE, EYE * 0.32); let y = E.y - EYE; const zz = E.z, w = 0.0072, half = (i: number) => (i + 2) * g * 0.5; let x1 = 0
        for (let i = 0; i < rows + 1; i++) {
          const m = i + 1, h = g * 0.95, yb = y - h; x1 = m * g / 2
          for (let j = 0; j < m; j++) { const x = (j - (m - 1) / 2) * g; s.wire(Array.from({ length: 13 }, (_, q) => { const a = q / 12 * P; return V(x + Math.cos(a) * g * 0.5, yb + Math.pow(Math.sin(a), 0.8) * h, zz) }), w, { seg: 26 }); const pr = g * 0.27; s.wire([V(x, y, zz), V(x, yb, zz)], 0.0034, { seg: 4, wood: true }); s.bead(V(x, yb + h * 0.46 + pr, zz), 0.0065); s.bead(V(x, yb + h * 0.46 - pr, zz), 0.0065); s.pearl(V(x, yb + h * 0.46, zz), pr); s.bead(V(x, y - 0.002, zz + 0.002), 0.0105); for (const f of [-1, 1]) s.bead(V(x + f * g * 0.36, y - h * 0.3, zz + 0.003), 0.0085) }
          s.wire([V(-x1 - 0.008, yb, zz), V(x1 + 0.008, yb, zz)], w * 0.95, { seg: 12, wood: true }); y = yb
        } void half
        for (const f of [-1, 1]) { s.bead(V(f * (x1 + 0.012), y, zz), 0.0115); if (carve(d)) s.grow(d, V(f * (x1 + 0.014), y + 0.002, zz), g * 1.35, f > 0 ? 0.75 : P - 0.75, 0.0095) }
        // the drops: the middle one longest and heaviest
        const m = rows === 3 ? 7 : rows === 2 ? 5 : 3, mid = (m - 1) / 2, sp = (x1 * 2) / m; for (let j = 0; j < m; j++) {
          const x = (j - mid) * sp, o = Math.abs(j - mid), q = V(x, y - 0.0125, zz), g0 = n > 1 ? st[1 + o % (n - 1)] : undefined, rs = Math.min(sp * 0.47 / (g0 ? wide(s, g0, 0.05) / 0.05 : 1), g * 0.42); s.eye(q, F, 0.0115, 0.0042); const g1 = g0
          if (!o && d === 'knot') { s.silkDrop(q, sp * (s.metal === 'grass' ? 0.17 : 0.27), g * (s.metal === 'grass' ? 2.4 : 3), 0.0115); continue }
          strand(s, q, o ? [['bead', 0.0085]] : [['bead', 0.0085], ['pearl', g * 0.2], ['bead', 0.0085]], { R: 0.0115, more: E => { if (g1) hangStone(s, E, g1, rs, { R: 0.0115, eye: Math.min(0.0115, rs * 0.33), tips: [[LOW, 0.0085]] }); else strand(s, E, [['pearl', rs * (o ? 0.85 : 1)], ['bead', 0.007]], { R: 0.0115 }) } })
        }
      })
    } })
  },
  jhumka({ s, st, n, d, z }) {
    const r = z(0.044, 0.052, 0.062, 0.076), petals = z(8, 9, 10, 12), c = V(0, 0.86, 0), rest = st.slice(1, 1 + Math.max(0, n - 2)); let R = flower(s, c, st[0], r, rest, r * z(0.44, 0.44, 0.44, 0.42), { n: petals })
    if (z(0, 0, 1, 1)) { halo(s, c, R * 0.82, 0.0085, petals, r * 0.5); R += 0.006 } post(s, V(0, 0.86, 0), 0.17, r * 0.44); if (carve(d)) for (const a of z([UP], [1.1, P - 1.1], [0.9, UP, P - 0.9], [0.7, 1.3, P - 1.3, P - 0.7])) { const u = V(Math.cos(a), Math.sin(a), 0), q = c.clone().addScaledVector(u, R - 0.004); s.wire([c.clone().addScaledVector(u, r * 0.36), q], 0.0075, { seg: 4, wood: true }); s.grow(d, q, r * 1.3, a, 0.0095) }
    const e = V(0, 0.86 - R - 0.006, 0); s.wire([V(0, 0.86 - r * 0.34, -0.003), V(0, e.y + EYE, -0.001)], 0.008, { seg: 5, wood: true }); s.eye(e, F, EYE, EYE * 0.32)
    s.hang(V(0, e.y - EYE, 0), () => {
      const E = s.jump(e, DOWN, X, EYE, EYE * 0.32, EYE * 1.2, EYE * 0.34), B = R * z(0.72, 0.74, 0.76, 0.78), H = B * 1.05, y = E.y - EYE; s.eye(E, F, EYE, EYE * 0.32); s.bead(V(0, y - 0.004, 0), 0.0135); s.grains(circle(12, t => V(Math.cos(t) * 0.017, y - 0.012, Math.sin(t) * 0.017)), 0.0055, true)
      // the bell: a domed shell, gold ribs, a dark inside
      const out = (t: number) => [Math.sin(t * 1.5) * B * 0.985 + 0.004, y - 0.008 - (1 - Math.cos(t * 1.5)) * H * 0.98]; const shell = (off: number, flip: boolean) => { const p = Array.from({ length: 13 }, (_, i) => { const [a, b] = out(i / 12); return new THREE.Vector2(Math.max(0, a - off), b - off * 0.6) }); const g = new THREE.LatheGeometry(flip ? p : p.reverse(), 40); g.userData.lining = flip; return g }
      s.enamel(() => s.put(shell(0, false), WOOD[0])); if (!s.worn) { s.shade = 0.42; s.put(shell(0.004, true), WOOD[1]); s.shade = 1 }
      const rb = z(8, 10, 12, 12), yb = out(1)[1]; for (let i = 0; i < rb; i++) { const a = i / rb * P * 2; s.wire([0.12, 0.35, 0.6, 0.82, 1].map(t => { const [q, h] = out(t); return V(Math.cos(a) * (q + 0.001), h, Math.sin(a) * (q + 0.001)) }), 0.0042, { seg: 12, wood: true }); { const c0 = a + P / rb, w = P / rb * 0.72, arch = [[0, 0.93], [0.2, 0.62], [0.55, 0.42], [1, 0.3], [0.55, 0.42], [0.2, 0.62], [0, 0.93]].map(([u, t], i) => { const [q, h] = out(t), g = c0 + (i < 3 ? -1 : i > 3 ? 1 : 0) * w * (1 - u); return V(Math.cos(g) * (q + 0.0012), h, Math.sin(g) * (q + 0.0012)) }); if (!s.worn) s.wire(arch, 0.0026, { seg: 26, wood: true }) } const b = a + P / rb, [q, h] = out(0.66); lathe(s, [[0, 0.5], [0.6, 0.36], [1, 0]], 0.0105, V(Math.cos(b) * (q - 0.002), h, Math.sin(b) * (q - 0.002)), 12, new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(Math.cos(b), 0.45, Math.sin(b)).normalize()))) }
      const rim = (q: number, h: number, w: number) => s.twist(circle(48, t => V(Math.cos(t) * q, h, Math.sin(t) * q)), w, { closed: true }); rim(out(1)[0], yb, 0.0068); const [q8, h8] = out(0.86); s.grains(circle(48, t => V(Math.cos(t) * (q8 + 0.002), h8, Math.sin(t) * (q8 + 0.002))), 0.0056, true)
      // pearls round the rim, then a smaller round inside, and one last thing in the middle
      const tier = (Rr: number, y0: number, m: number, pr: number) => { for (let i = 0; i < m; i++) { const a = i / m * P * 2, p = V(Math.cos(a) * Rr, y0 - 0.0105, Math.sin(a) * Rr); s.eye(p, V(-Math.sin(a), 0, Math.cos(a)).cross(V(0, 1, 0)), 0.0085, 0.0034); s.wire([V(p.x, p.y - 0.008, p.z), V(p.x, p.y - 0.02 - pr * 2, p.z)], 0.0034, { seg: 3, wood: true }); s.pearl(V(p.x, p.y - 0.0165 - pr, p.z), pr); s.bead(V(p.x, p.y - 0.0185 - pr * 2, p.z), 0.0062) } }
      const m1 = z(11, 13, 16, 20), pr = Math.min(0.022, B * P / m1 * 0.92); tier(out(1)[0], yb - 0.003, m1, pr)
      const R2 = B * 0.55, y2 = yb - 0.012; s.wire([V(0, y - 0.02, 0), V(0, y2 - 0.004, 0)], 0.0052, { seg: 6, wood: true }); for (let i = 0; i < 3; i++) { const a = i / 3 * P; s.wire([V(Math.cos(a) * out(1)[0], yb + 0.001, Math.sin(a) * out(1)[0]), V(Math.cos(a) * R2, y2, Math.sin(a) * R2), V(-Math.cos(a) * R2, y2, -Math.sin(a) * R2), V(-Math.cos(a) * out(1)[0], yb + 0.001, -Math.sin(a) * out(1)[0])], 0.0042, { seg: 10, wood: true }) }
      let low = y2; if (z(0, 1, 1, 1)) { s.wire(circle(30, t => V(Math.cos(t) * R2, y2, Math.sin(t) * R2)), 0.005, { closed: true, wood: true }); const y3 = y2 - pr * 1.9 - 0.016; for (let i = 0; i < 3; i++) { const a = i / 3 * P * 2 + 0.3; s.wire([V(Math.cos(a) * R2, y2, Math.sin(a) * R2), V(Math.cos(a) * R2 * 0.92, y3, Math.sin(a) * R2 * 0.92)], 0.0036, { seg: 4, wood: true }) } s.wire(circle(30, t => V(Math.cos(t) * R2 * 0.92, y3, Math.sin(t) * R2 * 0.92)), 0.0048, { closed: true, wood: true }); tier(R2 * 0.92, y3, z(0, 7, 8, 10), pr * 0.92) } void low
      const f = V(0, y2 - 0.0145, 0); s.eye(f, F, 0.0125, 0.0045); const deep = z(0.02, 0.055, 0.062, 0.07); if (d === 'knot') strand(s, f, [['bead', 0.008]], { R: 0.0125, lead: deep, more: q => s.silkDrop(q, B * 0.36, B * 1.8, 0.0125) }); else strand(s, f, [['bead', 0.0105]], { R: 0.0125, lead: deep, more: q => { if (n > 1) hangStone(s, q, st[n - 1], r * 0.7, { R: 0.0125, tips: [[LOW, 0.0095]] }); else strand(s, q, [['pearl', pr * 1.25], ['bead', 0.0085]], { R: 0.0125 }) } })
    }, 0.6)
  },
  crescent({ s, st, n, d, z }) {
    // a lune in open wirework hung by its horns from a wire that goes through the ear
    const R = z(0.1, 0.13, 0.17, 0.22), c = V(0, 0.52, 0), out = (a: number, q = R) => V(Math.cos(a) * q, c.y + Math.sin(a) * q, 0), Ri = R * 0.72, up = R * 0.36, inn = (a: number, e = 0) => V(Math.cos(a) * (Ri + e), c.y + up + Math.sin(a) * (Ri + e), 0), A = 0.36, Bq = Math.asin((Math.sin(A) * R - up) / Ri), w = z(0.0085, 0.01, 0.012, 0.0145)
    // where both curves meet at the horns
    const hx = Math.cos(A) * R, hy = c.y + Math.sin(A) * R, arcO = Array.from({ length: 33 }, (_, i) => out(A - i / 32 * (P + 2 * A))), inner = Array.from({ length: 33 }, (_, i) => { const t = i / 32, a = Bq - t * (P + 2 * Bq); return inn(a) }); inner[0] = V(hx, hy, 0); inner[32] = V(-hx, hy, 0); s.wire(arcO, w, { seg: 80 }); s.wire(inner, w * 0.8, { seg: 70 }); s.grains(arcO.map(p => p.clone().sub(c).multiplyScalar(1 + w * 1.55 / R).add(c)), w * 0.62)
    s.shade = 0.6; const mid = (t: number) => { const a = A - t * (P + 2 * A), o = out(a), q = c.clone().add(V(0, up, 0)), dir = o.clone().sub(q).normalize(); return [o, q.clone().addScaledVector(dir, Ri)] }; { const ps: number[] = [], ix: number[] = []; const faces = s.worn ? [1] : [1, -1]; for (const f of faces) for (let i = 0; i <= 40; i++) { const [o, p] = mid(0.03 + i / 40 * 0.94); for (let j = 0; j <= 4; j++) { const v = o.clone().lerp(p, j / 4); ps.push(v.x, v.y, f * 0.0035) } } for (let f = 0; f < faces.length; f++) for (let i = 0; i < 40; i++) for (let j = 0; j < 4; j++) { const q = f * 41 * 5 + i * 5 + j; f ? ix.push(q, q + 5, q + 1, q + 1, q + 5, q + 6) : ix.push(q, q + 1, q + 5, q + 1, q + 6, q + 5) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setIndex(ix); g.computeVertexNormals(); if (s.finish === 'kingfisher') s.shade = 1; s.enamel(() => s.put(g, WOOD[0])) } s.shade = 1
    for (const f of [-1, 1]) { const p = V(f * hx, hy, 0); s.bead(p, w * 1.5); s.eye(p.clone().add(V(0, w * 1.5 + 0.009, 0)), F, 0.0125, 0.0046) }
    // stones on the lune, then scrolls and grains out to the horns
    const m = n === 1 ? 1 : n === 2 ? 3 : n % 2 ? n : n + 1, half = (m - 1) / 2, wide = (R - Ri + up) * 0.5, r = (i: number) => wide * 0.86 * Math.pow(0.7, Math.abs(i - half)), on = (t: number, zz: number) => { const [o, p] = mid(t); return o.lerp(p, 0.5).setZ(zz) }
    let used = 0; s.fit(j => { let t = 0; for (let i = 0; i <= half; i++) for (const f of i ? [1, -1] : [1]) { const g = mirror(st, half + i, half)!, q = r(half + i); if (f > 0) t = i ? t + (s.reach(g, q, 0) + s.reach(mirror(st, half + i - 1, half)!, r(half + i - 1), 0) + 0.008 + j * 0.004) / (R * (P + 2 * A)) * 1.12 : 0; const a = 0.5 + f * t, p = on(a, 0.0045 + s.base(g, q)), [o, h] = mid(a); s.set(g, p, F, q, h.sub(o), { back: true }); used = t + s.reach(g, q, 0) / (R * 4) } }, 10)
    for (const f of [-1, 1]) for (let t = used + 0.05, i = 0; t < 0.44; i++) { const [o, p] = mid(0.5 + f * t), h = o.distanceTo(p) * 0.34; if (h < 0.008) break; const q = o.clone().lerp(p, 0.5).setZ(0.005); s.wire(Array.from({ length: 14 }, (_, j) => { const u = j / 13, a = u * P * 2.6 + (i % 2) * P, k = h * (1 - u * 0.8); return V(q.x + Math.cos(a) * k * f, q.y + Math.sin(a) * k, 0.005) }), 0.0038, { seg: 24, wood: true }); s.bead(q, 0.0062); t += h * 2.15 / (R * (P + 2 * A)) }
    // bosses or drops along the outer edge
    const b = z(3, 5, 5, 7), eyes: THREE.Vector3[] = []; for (let i = 0; i < b; i++) { const a = LOW + (i - (b - 1) / 2) * z(0.62, 0.42, 0.44, 0.33), p = out(a, R + w * 2.2 + 0.008); s.bead(out(a, R + w * 1.4), w * 0.9); s.eye(p, F, 0.0115, 0.0042); eyes.push(p) }
    eyes.forEach((p, i) => { const o = Math.abs(i - (b - 1) / 2); if (!o && d === 'knot') s.silkDrop(p, R * 0.24, R * 1.3, 0.0115); else strand(s, p, [['pearl', w * (o ? 1.15 : 1.5)], ...(o ? [] : [['bead', w * 0.8] as ['bead', number]])], { R: 0.0115 * 0.85 }) })
    if (carve(d)) for (const f of [-1, 1]) { const p = V(f * hx, hy, 0).add(V(f * w * 1.3, 0, 0)); s.grow(d, p, R * 0.52, f > 0 ? -0.25 : P + 0.25, 0.0095) }
    // the ear wire: hinged at one horn, hooked at the other
    const y = hy + w * 1.5 + 0.009, x = hx, top = R * 1.02; s.lobe = V(0, y + top, 0); s.wire([V(-x, y + 0.0125, -0.0105), V(-x, y - 0.0005, -0.0145), V(-x, y - 0.0125, -0.003), V(-x - 0.001, y + 0.001, 0.009), ...Array.from({ length: 19 }, (_, i) => { const a = P - 0.12 - i / 18 * (P - 0.24); return V(Math.cos(a) * x * 1.01, y + Math.pow(Math.sin(a), 0.9) * top, 0.003) }), V(x, y + 0.001, 0.009), V(x, y - 0.0125, -0.002), V(x, y - 0.004, -0.014), V(x, y + 0.012, -0.017)], 0.0062, { seg: 90, wood: true })
  },
  climber({ s, st, d, z, k }) {
    // a branch that follows the edge of the ear: post at the foot, a hook behind the top
    const n = z(3, 5, 6, 7), r0 = z(0.044, 0.05, 0.058, 0.07), H = z(0.26, 0.36, 0.46, 0.58), C = (t: number) => V(k * (H * 0.34 * Math.sin(t * 1.7) - 0.02), 0.4 + H * (t - 0.12 * t * t), 0), w = z(0.0085, 0.0095, 0.011, 0.013), pts = Array.from({ length: 12 }, (_, i) => C(i / 11)); s.wire(pts, w, { seg: 60, taper: 0 })
    const L = new THREE.CatmullRomCurve3(pts).getLength(), T = (t: number) => C(Math.min(1, t + 0.02)).sub(C(Math.max(0, t - 0.02))).normalize(), at1: number[] = []; let t = 0
    const rr = (i: number, j: number, f = fill): number => r0 * f * Math.pow(0.86, i) * (1 - j * 0.045), step = (i: number, j: number, f = fill): number => (s.reach(st[(i - 1) % st.length], rr(i - 1, j, f), UP) + s.reach(st[i % st.length], rr(i, j, f), LOW) + 0.007 + j * 0.0015) / L; let fill = 1, sum = 0; for (let i = 1; i < n; i++) sum += step(i, 0, 1); fill = Math.min(1.35, (0.93 - s.reach(st[(n - 1) % st.length], rr(n - 1, 0, 1), UP) / L) / sum)
    s.fit(j => { t = 0; at1.length = 0; for (let i = 0; i < n; i++) { const g = st[i % st.length], r = rr(i, j); if (i) t += step(i, j); const u = t; at1.push(u); s.set(g, C(u).setZ(over(s, g, r, w * 1.15)), F, r, T(u), { back: true }) } }, 12)
    // leaves or whatever is chosen, from the branch between the stones, left and right in turn
    for (let i = 0; i < n - 1; i++) { const u = (at1[i] + at1[i + 1]) / 2 + 0.01, q = T(u), f = i % 2 ? 1 : -1, a = Math.atan2(q.y, q.x) + f * 0.95, p = C(u); if (carve(d)) s.grow(d, p, z(0.075, 0.085, 0.1, 0.12) * (1 - i * 0.06), a, 0.0085); else { const e = p.clone().add(V(Math.cos(a) * r0 * 0.72, Math.sin(a) * r0 * 0.72, 0)); s.wire([p, e], 0.0055, { seg: 6, wood: true }); s.pearl(e, r0 * 0.2 * (1 - i * 0.07)) } }
    const foot = C(0), top = C(1); post(s, V(foot.x, foot.y, -w * 0.6), 0.15); s.bead(top.clone().setZ(0), w * 1.35); const b = k * -1; s.wire([top.clone().setZ(-w * 0.4), top.clone().add(V(b * 0.004, 0.018, -0.03)), top.clone().add(V(b * 0.008, 0.004, -0.062)), top.clone().add(V(b * 0.01, -0.06, -0.066)), top.clone().add(V(b * 0.004, -0.1, -0.056))], 0.0068, { seg: 26, wood: true })
    if (d === 'knot') { const e = V(foot.x, foot.y - s.reach(st[0], r0, LOW) - 0.012, 0); s.wire([V(foot.x, foot.y, -0.002), V(e.x, e.y + 0.014, 0)], 0.0065, { seg: 4, wood: true }); s.eye(e, F, 0.0145, 0.0047); s.silkDrop(e, r0 * 0.62, r0 * 3.2, 0.0145) }
  },
  cluster({ s, st, d, z }) {
    // a bunch: two leaves, a stalk, and berries packed as tight as they grow, on wires that bow forward in the middle
    const rows = z([2, 1], [3, 2, 1], [3, 4, 3, 2, 1], [4, 5, 4, 3, 2, 1]), r = z(0.04, 0.04, 0.036, 0.036), e = hook(s, 0, 0.76, 1)
    s.hang(V(0, e.y - EYE, 0), () => {
      const E = s.jump(e, DOWN, X, EYE, EYE * 0.32, EYE * 1.12, EYE * 0.32), y0 = E.y - EYE, G = r * 2.04, ys = rows.map((_, i) => y0 - r * 1.25 - i * G * 0.866), W = rows.reduce((a, m) => Math.max(a, m), 1) * G / 2, yc = (ys[0] + ys[ys.length - 1]) / 2, H = (ys[0] - ys[ys.length - 1]) / 2 + r
      const Z = (x: number, y: number) => r * 0.95 * Math.max(0, 1 - (x / W) ** 2 * 0.8 - ((y - yc) / H) ** 2 * 0.8), berry = (q: Stone) => r * r / Math.max(...Array.from({ length: 12 }, (_, i) => s.reach(q, r, i / 12 * P * 2))); s.eye(E, F, EYE, EYE * 0.32)
      s.twist([V(0, y0 + 0.002, 0), V(0.004, y0 - 0.02, 0), ...ys.map(y => V(0, y, Z(0, y)))], 0.0065)
      let i = 0; rows.forEach((m, a) => {
        const w = (m - 1) / 2 * G; if (m > 1) s.wire(Array.from({ length: 9 }, (_, j) => { const x = (j / 4 - 1) * w; return V(x, ys[a], Z(x, ys[a])) }), 0.006, { seg: 24, wood: true })
        for (let j = 0; j < m; j++) { const x = (j - (m - 1) / 2) * G, q = V(x, ys[a], Z(x, ys[a])), c = st[i++ % st.length]; if (st.length < 3 && (j * 2 + a) % 5 === 3) { s.bead(q, r * 0.4); s.pearl(q.clone().add(V(0, 0, r * 0.9)), r * 0.97) } else { const f = berry(c); s.set(c, q.clone().add(V(0, 0, 0.0014 + over(s, c, f, 0.0068))), F, f, V(0, 1, 0), { back: true }) } }
        // a grain between every two berries of a row, above and below, where the wires cross
        for (let j = 0; j + 1 < m; j++) { const x = (j - (m - 2) / 2) * G; s.bead(V(x, ys[a], Z(x, ys[a])), r * 0.24) }
      })
      for (const f of [-1, 1]) if (d === 'plain' || d === 'knot' || d === 'leaf') for (const [L, a, h] of [[1, 0.1, 0.014], [0.66, 0.62, 0.006]]) s.fit(j => s.leaf(z(0.1, 0.13, 0.155, 0.19) * L, at(0, y0 - 0.008, h - 0.006, f > 0 ? -0.12 + a + j * 0.06 : P + 0.12 - a - j * 0.06))); else s.grow(d, V(0, y0 - 0.008, 0.002), z(0.09, 0.11, 0.13, 0.155), f > 0 ? 0.12 : P - 0.12, 0.0095)
      // one tendril, because vines always have one
      s.wire([V(0, y0 - 0.006, 0), ...Array.from({ length: 21 }, (_, j) => { const t = (j + 1) / 21, a = t * P * 3.4; return V(0.012 + t * 0.045 + Math.sin(a) * 0.009, y0 + t * 0.03 + Math.cos(a) * 0.009, 0.014 + Math.sin(a) * 0.004) })], 0.0036, { seg: 60, wood: true, taper: 0.3 })
      if (d === 'knot') { const l = ys[ys.length - 1], q = V(0, l - r * 1.06 - EYE, Z(0, l)); s.wire([V(0, l, q.z), V(0, q.y + EYE, q.z)], 0.006, { seg: 4, wood: true }); s.eye(q, F, EYE, EYE * 0.32); s.silkDrop(q, r * 0.85, r * 4.4, EYE) }
    })
  },
  girandole({ s, st, n, d, z }) {
    const r = z(0.044, 0.052, 0.064, 0.08), B = z(0.1, 0.125, 0.16, 0.2), top = st[0], g1 = st[1] ?? st[0], pear = (i: number) => st[n > 2 ? 2 + i % (n - 2) : i ? 0 : n - 1]
    const e = crown(s, top, r, 0.86, { lugs: [LOW] }).eyes[0], zz = e.z
    s.hang(V(0, e.y - EYE, zz), () => {
      const E = s.jump(e, DOWN, X, EYE, EYE * 0.32, EYE * 1.12, EYE * 0.32), y = E.y - B * 0.36, rb = r * 0.62, c = V(0, y, zz), w = z(0.0065, 0.0075, 0.009, 0.011); s.eye(E, F, EYE, EYE * 0.32); s.wire([V(0, E.y - EYE, zz), V(0, y, zz)], w, { seg: 4, wood: true })
      // the bow: two loops and two tails of ribbon, edged with rope
      for (const f of [-1, 1]) {
        const loop = [V(0, y, zz), V(f * B * 0.45, y + B * 0.42, zz), V(f * B * 0.98, y + B * 0.34, zz), V(f * B * 0.9, y - B * 0.06, zz), V(f * B * 0.4, y - B * 0.12, zz), V(0, y, zz)], tail = [V(0, y, zz), V(f * B * 0.3, y - B * 0.32, zz), V(f * B * 0.72, y - B * 0.5, zz)]; s.twist(loop, w); s.wire(loop.map(p => V(p.x * 0.72 + f * B * 0.075, y + (p.y - y) * 0.6 + B * 0.035, zz)), w * 0.6, { seg: 40, closed: false }); s.wire([V(f * B * 0.02, y, zz), V(f * B * 0.4, y + B * 0.12, zz), V(f * B * 0.96, y + B * 0.16, zz)], w * 0.6, { seg: 12, wood: true }); s.twist(tail, w * 0.9)
        s.bead(tail[2], w * 1.3); s.grains([V(f * B * 0.32, y + B * 0.105, zz + w * 0.7), V(f * B * 0.62, y + B * 0.15, zz + w * 0.7), V(f * B * 0.93, y + B * 0.165, zz + w * 0.7)], w * 0.55)
        const q = V(f * B * 0.72, y - B * 0.5 - w * 1.3 - 0.0105, zz); s.eye(q, F, 0.0125, 0.0044); hangStone(s, q, pear(1), r * 0.78, { R: 0.0125, tips: [[LOW, 0.0095]] }); if (carve(d)) s.grow(d, V(f * B * 0.95, y + B * 0.3, zz), B * 0.55, f > 0 ? 0.5 : P - 0.5, 0.009)
      }
      s.set(g1, V(0, y, zz + over(s, g1, rb, w * 1.1)), F, rb, V(0, 1, 0), { back: true }); const need = wide(s, pear(0), r * 1.02) + wide(s, pear(1), r * 0.78) + 0.02, q = V(0, y - B * (need > B * 0.72 ? 0.5 : 0.62) - (need > B * 0.72 ? s.reach(pear(1), r * 0.78, UP) + s.reach(pear(1), r * 0.78, LOW) + 0.03 : 0), zz); s.wire([c, V(0, q.y + 0.0125, zz)], w * 0.85, { seg: 5, wood: true }); s.eye(q, F, EYE, EYE * 0.32); if (d === 'knot') s.silkDrop(q, r * 0.6, r * 3.6, EYE); else hangStone(s, q, pear(0), r * 1.02, { tips: [[LOW, 0.0125]] })
    })
  },
  tassel({ s, st, n, d, z }) {
    const r = z(0.05, 0.06, 0.074, 0.092), top = st[0], L = z(0.17, 0.23, 0.31, 0.4), q = z(0.0075, 0.0082, 0.0092, 0.0105), m = z(9, 11, 13, 15); const K = crown(s, top, r, 0.84, { lugs: [LOW], stubs: carve(d) ? [0.8, P - 0.8] : [] })
    const e = K.eyes[0], zz = e.z, cap = z(0.026, 0.031, 0.037, 0.046); if (carve(d)) K.ends.forEach((q, i) => s.grow(d, q, r * 1.25, i ? P - 0.55 : 0.55, 0.0095))
    const hangCap = (E0: THREE.Vector3) => s.hang(V(0, E0.y - EYE, zz), () => {
      const E = s.jump(E0, DOWN, X, EYE, EYE * 0.32, EYE * 1.12, EYE * 0.32), y = E.y - EYE + 0.002; s.eye(E, F, EYE, EYE * 0.32); s.enamel(() => lathe(s, [[0, 0.02], [0.3, 0], [0.62, -0.16], [0.92, -0.62], [1, -1.15], [0.94, -1.3], [0.6, -1.3], [0, -1.2]].reverse(), cap, V(0, y, zz), 32)); for (const [h, k] of [[-0.62, 0.95], [-1.2, 1.02]]) s.grains(circle(30, t => V(Math.cos(t) * cap * k, y + h * cap, zz + Math.sin(t) * cap * k)), 0.0052, true)
      // each thread goes down, round, and comes back up into the cap, strung with seed pearls
      const y1 = y - cap * 1.24; for (let i = 0; i < m; i++) { const a = i / m * P * 2, sp = 0.55 + 0.45 * (i % 2), o = V(Math.cos(a), 0, Math.sin(a)), t = V(-o.z, 0, o.x), len = L * (0.9 + 0.1 * Math.cos(i * 2.4)), wide = cap * (1.0 + sp * 0.95), pt = (f: number, h: number, k: number) => { const u = k + Math.sin(h * 2.6 + i * 1.9) * cap * 0.16 * h; return V(o.x * f + t.x * u, y1 - h * len, zz + o.z * f + t.z * u) }, cu = new THREE.CatmullRomCurve3([pt(cap * 0.55, -0.02, -cap * 0.12), pt(wide * 0.8, 0.45, -cap * 0.26), pt(wide, 0.84, -cap * 0.34), pt(wide * 1.08, 1, 0), pt(wide, 0.84, cap * 0.34), pt(wide * 0.8, 0.45, cap * 0.26), pt(cap * 0.55, -0.02, cap * 0.12)]), N = Math.round(cu.getLength() / (q * 1.94)); for (let j = 0; j <= N; j++) s.pearl(cu.getPointAt(j / N), q) }
      s.shade = 0.5; s.put(new THREE.CylinderGeometry(cap * 0.66, cap * 0.66, 0.006, 24).translate(0, y1 + 0.004, zz), WOOD[1]); s.shade = 1
      if (d === 'knot') s.cord(circle(16, t => V(Math.cos(t) * cap * 1.02, y - cap * 0.9, zz + Math.sin(t) * cap * 1.02)), 0.0055, true)
    }); if (n > 1) hangStone(s, e, st[1], r * 0.55, { lugs: [LOW], then: k => hangCap(k.eyes[1]) }); else hangCap(e)
  },
  threader({ s, st, n, d, z }) {
    // one chain: up the front, over through the ear, and down behind to a bar
    const L = z(0.2, 0.3, 0.42, 0.58), r = z(0.036, 0.042, 0.052, 0.066), y = 0.9, w = 0.0068; s.lobe = V(0, y, -0.02); s.wire([V(0, y - 0.045, 0.027), V(0, y - 0.016, 0.024), V(0, y, 0), V(0, y - 0.016, -0.024), V(0, y - 0.045, -0.027)], 0.0052, { seg: 24, wood: true })
    const a = V(0, y - 0.045 - 0.0095, 0.027), b = V(0, y - 0.045 - 0.0095, -0.027); s.eye(a, F, 0.0115, 0.0042); s.eye(b, F, 0.0115, 0.0042)
    const line = (e: THREE.Vector3, len: number, end: (e: THREE.Vector3) => void) => s.hang(V(0, e.y - 0.0115, e.z), () => { const E = s.jump(e, DOWN, X, 0.0115, 0.0042, 0.0115, 0.0042, 0.0115, 0.0042), y1 = E.y - len; s.eye(E, F, 0.0115, 0.0042); s.chain([V(0, E.y - 0.0125, e.z), V(0, E.y - len / 2, e.z), V(0, y1 + 0.0115, e.z)], w); const q = V(0, y1, e.z); s.eye(q, F, 0.0115, 0.0042); end(q) })
    line(a, L, q => { hangStone(s, q, st[0], r, { R: 0.0115, lugs: n > 1 || d === 'knot' ? [LOW] : [], tips: n > 1 || d === 'knot' ? [] : [[LOW, 0.01]], stubs: carve(d) && !(s.metal === 'grass' && st[0].cut === 'gourd') ? [UP - 0.75, UP + 0.75] : [], then: ({ eyes, ends }) => { if (carve(d) && ends[1]) { s.grow(d, ends[0], r * 1.7, 0.5, 0.008); s.grow(d, ends[1], r * 1.7, P - 0.5, 0.008) } if (n > 1) hangStone(s, eyes[1], st[1], r * 0.68, { R: 0.0115, tips: d === 'knot' ? [] : [[LOW, 0.0085]], lugs: d === 'knot' ? [LOW] : [], then: k => { if (d === 'knot') s.silkDrop(k.eyes[1], r * 0.6, r * 3.2, 0.0115) } }); else if (d === 'knot') s.silkDrop(eyes[1], r * 0.7, r * 3.8, 0.0115) } }) })
    // behind, only the needle that went through, hanging straight
    s.hang(V(0, b.y - 0.0115, b.z), () => { const T = s.jump(b, DOWN, X, 0.0115, 0.0042, 0.0115, 0.0042, 0.0115, 0.0042), B = L * 0.55; s.eye(T, F, 0.0115, 0.0042); s.wire([V(0, T.y - 0.0115, b.z), V(0, T.y - B, b.z)], 0.0068, { seg: 8, taper: 0.3, wood: true }); s.bead(V(0, T.y - 0.015, b.z), 0.0095); s.bead(V(0, T.y - B, b.z), 0.0082) })
  },
  leaf({ s, st, n, d, z, k }) {
    // a set stone on the ear, a hinge with its pin, and one large leaf below it with raised veins
    const r = z(0.042, 0.05, 0.06, 0.074), L = z(0.2, 0.27, 0.35, 0.46), W = L * 0.36, top = st[0]; crown(s, top, r, 0.84); const y = 0.84 - s.reach(top, r, LOW) - 0.016
    s.wire([V(0, 0.84 - r * 0.34, -0.003), V(0, y + 0.004, 0)], 0.0085, { seg: 5, wood: true }); for (const f of [-1, 1]) s.wire([V(f * 0.012, y, 0), V(f * 0.03, y, 0)], 0.0105, { seg: 3, wood: true }); s.wire([V(-0.034, y, 0), V(0.034, y, 0)], 0.0052, { seg: 3, wood: true }); s.wire([V(-0.021, y + 0.004, 0), V(0, y + 0.02, -0.001), V(0.021, y + 0.004, 0)], 0.0068, { seg: 12, wood: true }); for (const f of [-1, 1]) s.bead(V(f * 0.034, y, 0), 0.0078)
    s.hang(V(0, y, 0), () => {
      s.wire([V(-0.0095, y, 0), V(0.0095, y, 0)], 0.0105, { seg: 3, wood: true }); const y0 = y - 0.012, bend = (t: number) => k * Math.sin(t * 2.2) * L * 0.07, edge = (t: number) => Math.pow(Math.sin(Math.pow(t, 0.72) * P), 0.85) * W * (1 + 0.045 * Math.cos(t * 44)) * (1 - 0.16 * t), Q = (t: number, v: number, zz = 0) => V(bend(t) + v * edge(t), y0 - t * L, zz + 0.018 * Math.cos(v * 1.5) * Math.sin(t * P) + 0.012 * Math.sin(t * 2.6))
      const N = 48, M = 8, ps: number[] = [], ix: number[] = []; const faces = s.worn ? [1] : [1, -1]; for (const f of faces) for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const v = j / M * 2 - 1, t = 0.02 + i / N * 0.97, p = Q(t, v, f * 0.0032); ps.push(p.x, p.y, p.z) } const o = (N + 1) * (M + 1); for (let f = 0; f < faces.length; f++) for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const q = f * o + i * (M + 1) + j, b = q + M + 1; f ? ix.push(q, q + 1, b, b, q + 1, b + 1) : ix.push(q, b, q + 1, b, b + 1, q + 1) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setIndex(ix); g.computeVertexNormals(); s.shade = s.finish === 'kingfisher' ? 1 : 0.72; s.enamel(() => s.put(g, '#8da653')); s.shade = 1
      const E = (v: number) => Array.from({ length: 25 }, (_, i) => Q(0.02 + i / 24 * 0.97, v)), w = z(0.0045, 0.0052, 0.0062, 0.0075); for (const f of [-1, 1]) s.twist(E(f), w); s.wire([V(0, y, 0), ...Array.from({ length: 12 }, (_, i) => Q(0.02 + i / 11 * 0.97, 0, 0.004))], w * 1.15, { seg: 40, wood: true }); const vs = z(4, 5, 6, 7)
      for (let i = 0; i < vs; i++) for (const f of [-1, 1]) { const t = 0.1 + i / vs * 0.66; s.wire([Q(t, 0, 0.003), Q(t + 0.05, f * 0.45, 0.003), Q(Math.min(0.97, t + 0.13), f * 0.95, 0.003)], w * 0.62, { seg: 10, wood: true }) }
      const rest = st.slice(1); let kk = s.made.length; if (rest.length) for (let i = 0; i < z(1, 2, 3, 3); i++) { const g = rest[i % rest.length], t = 0.2 + i * 0.22, q = r * 0.42 * (1 - i * 0.12); s.set(g, Q(t, 0, 0.004).add(V(0, 0, 0.0015 + over(s, g, q, w * 1.15))), F, q, V(0, 1, 0), { back: true }) } else for (let i = 0; i < vs; i++) s.bead(Q(0.1 + i / vs * 0.66, 0, 0.0075), w * 1.35); void kk; void n
      if (d === 'knot') { const p = Q(0.99, 0), e = V(p.x, p.y - 0.014, p.z); s.eye(e, F, 0.0145, 0.0046); s.silkDrop(e, r * 0.6, r * 3.2, 0.0145) } else if (carve(d)) for (const f of [-1, 1]) s.grow(d, V(0, y0 - 0.002, 0.002), L * 0.34, f > 0 ? -0.35 : P + 0.35, 0.0085); else s.bead(Q(0.99, 0), w * 1.6)
    }, 0.8)
  },
  odd({ s, st, n, d, z, k }) {
    // one ring and one line, cut from the same cloth: on one side the ring is large, on the other the line is long
    const r = z(0.044, 0.056, 0.072, 0.094), big = st[0], small = st[1] ?? st[0], w = z(0.0095, 0.011, 0.0135, 0.0165)
    const ringAt = (E: THREE.Vector3, R: number, g: Stone | null, q: number, after?: (e: THREE.Vector3) => void) => s.hang(V(0, E.y - EYE, E.z), () => { const T = s.jump(E, DOWN, X, EYE, EYE * 0.32, EYE * 1.12, EYE * 0.32), c = V(0, T.y - EYE - R - w * 0.2, E.z); s.eye(T, F, EYE, EYE * 0.32); swell(s, c, R, UP, P * 2, a => w * (0.8 + 0.75 * (0.5 - 0.5 * Math.sin(a - (g ? 0.62 : 0)))) * (1 + 0.05 * Math.sin(a * 7 + 1) * Math.sin(a * 4))); s.grains(circle(12, t => V(Math.cos(t) * w * 0.9, c.y + R + w * 0.7, c.z + Math.sin(t) * w * 0.9)), 0.005, true); if (g) { const a = -0.95; s.set(g, V(Math.cos(a) * R, c.y + Math.sin(a) * R, c.z + over(s, g, q, w * 1.5)), F, q, V(Math.cos(a), Math.sin(a), 0), { back: true }); if (carve(d)) for (const f of [1, -1]) s.fit(i => { const t = a + f * (s.reach(g, q, 0) / R + 0.06 + i * 0.05), T2 = V(-Math.sin(t) * f, Math.cos(t) * f, 0); s.ornament(d, r * 1.25, new THREE.Matrix4().makeBasis(T2, V(-T2.y, T2.x, 0), F).setPosition(V(Math.cos(t) * R, c.y + Math.sin(t) * R, c.z + w * 0.7)), 0.0095) }) } if (after) { const e = V(0, c.y - R - w * 1.42 - 0.008, c.z); s.eye(e, F, EYE, EYE * 0.32); after(e) } })
    if (k > 0) { const e = hook(s, 0, 0.8, 0.9); ringAt(e, z(0.095, 0.125, 0.165, 0.215), big, r * 0.92, d === 'knot' ? e => s.silkDrop(e, r * 0.6, r * 3.4, EYE) : n > 2 ? e => { hangStone(s, e, st[2], r * 0.55, { tips: [[LOW, 0.0105]] }) } : undefined) }
    else { const e = hook(s, 0, 0.8, 0.9), L = z(0.1, 0.16, 0.23, 0.32); ringAt(e, z(0.032, 0.04, 0.05, 0.064), null, 0, E => s.hang(V(0, E.y - EYE, E.z), () => { const T = s.jump(E, DOWN, X, EYE, EYE * 0.32, EYE * 1.12, EYE * 0.32), y1 = T.y - EYE - L; s.eye(T, F, EYE, EYE * 0.32); s.wire([V(0, T.y - EYE, E.z), V(0, y1, E.z)], w * 0.72, { seg: 10, wood: true }); s.bead(V(0, T.y - EYE - 0.004, E.z), w * 1.05); for (const h of [0.32, 0.5, 0.68]) s.grains(circle(12, t => V(Math.cos(t) * w * 0.8, T.y - EYE - L * h, E.z + Math.sin(t) * w * 0.8)), 0.0048, true); const q = V(0, y1 - EYE * 0.9, E.z); s.eye(q, F, EYE, EYE * 0.32); hangStone(s, q, small, r * 0.9, { tips: n > 3 ? [] : [[LOW, 0.0115]], lugs: n > 3 ? [LOW] : [], then: K => { if (n > 3) hangStone(s, K.eyes[1], st[3], r * 0.5, { tips: [[LOW, 0.0095]] }) } }) })) }
  },
}
/** The pair: made one at a time, then moved apart as far as they are wide. */
export function ears(s: Smith, p: Piece, st: Stone[], only: '' | 'all' | 'L' | 'R') {
  const i = SIZES.indexOf(p.size ?? 'm'), z = (<T,>(...v: T[]) => v[i]) as Ear['z'], B = new THREE.Box3(), pair = [1, -1].filter(k => only !== (k > 0 ? 'R' : 'L')), done: { k: number; from: number; to: number; u0: number; u1: number; half: number; lobe: THREE.Vector3 }[] = []
  for (const k of pair) { const from = s.made.length, u0 = s.units.length; EARS[p.design!]({ s, st: k > 0 ? st : st, n: st.length, d: p.detail, k, z }); B.makeEmpty(); for (const m of s.made.slice(from)) { m.g.computeBoundingBox(); B.union(m.g.boundingBox!) } done.push({ k, from, to: s.made.length, u0, u1: s.units.length, half: Math.max(-B.min.x, B.max.x), lobe: s.lobe.clone() }) }
  if (only === 'L' || only === 'R') return
  const w = Math.max(...done.map(q => q.half)) + z(0.035, 0.04, 0.045, 0.05); for (const q of done) s.shift(q.from, q.u0, V(q.k * w, 0, 0), q.to, q.u1)
}
void some; void at
