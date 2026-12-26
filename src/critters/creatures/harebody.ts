/**
 * The hare's body: shapes, coat and pose. hares.ts gives it a mind.
 * Built after a leveret, not a grown hare: a grown one has a gaunt face, a pale ring round a yellow eye and a brow like a frown. What says "hare" is the ears with their black tips, the long hind feet, the russet chest and a tail black above and white below.
 */
import * as THREE from 'three'
import { at, ball, tube } from '../body.ts'
import { Field, type Part } from '../sdf.ts'
import { sculpt } from './crabs.ts'
import { NOISE } from './foxes.ts'
import { eyeBall, skin as damp } from './frogs.ts'

const cl = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), C = (h: string) => new THREE.Color(h), ss = (a: number, b: number, x: number) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
const TAN = C('#bd9166'), BACK = C('#7d5f47'), RUSSET = C('#c98a58'), CREAM = C('#fff0da'), BLUSH = C('#f2a08a'), INK = C('#2b1a1c'), NOSE = C('#a9605a'), MOUTH = C('#5c3029'), INNER = C('#e9a08c')
type Paint = (x: number, y: number, z: number, T: THREE.Color) => number
/** A piece with hair on it: real colours, and how long the hair is (returned by `paint`). */
export function coat(parts: Part[], cell: number, paint: Paint) {
  const f = new Field(parts), m = f.mesh(cell), P = [...m.position], N: number[] = [], K: number[] = [], L: number[] = [], n = [0, 0, 0], T = new THREE.Color()
  for (let i = 0; i < P.length; i += 3) { f.grad(P[i], P[i + 1], P[i + 2], n); N.push(n[0], n[1], n[2]); L.push(paint(P[i], P[i + 1], P[i + 2], T)); K.push(T.r, T.g, T.b) }
  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['color', K, 3], ['aLen', L, 1]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex([...m.index]); return g
}
const EAR = 0.215
function make(low: boolean) {
  const q = low ? 1.6 : 1, none: Part[] = [{ bone: 0, a: [0, 9, 0], r: [0.004, 0.004, 0.004] }], two = (f: (s: number) => Part) => [f(1), f(-1)]
  // hips: a round haunch on each side, a high soft back
  const hips = coat([{ bone: 0, a: [0, 0.018, 0.02], r: [0.088, 0.088, 0.115] }, ...two(s => ({ bone: 0, a: [s * 0.058, -0.022, 0.012], r: [0.052, 0.078, 0.084], k: 0.03 })), { bone: 0, a: [0, 0.012, 0.115], r: [0.074, 0.076, 0.075], k: 0.07 }], 0.0175 * q, (x, y, z, T) => { T.copy(TAN).lerp(BACK, 0.85 * ss(0.02, 0.085, y)).lerp(CREAM, ss(-0.045, -0.075, y + 0.25 * Math.abs(x)) * 0.9); return 0.017 })
  const chest = coat([{ bone: 0, a: [0, 0, 0], r: [0.077, 0.08, 0.085] }, { bone: 0, a: [0, 0.052, 0.042], r: [0.061, 0.062, 0.058], k: 0.05 }, { bone: 0, a: [0, 0.004, -0.08], r: [0.077, 0.079, 0.078], k: 0.07 }], 0.0165 * q, (x, y, z, T) => { const f = ss(0.0, 0.055, z + 0.35 * (0.03 - y)) * ss(0.085, 0.05, Math.abs(x)); T.copy(TAN).lerp(BACK, 0.85 * ss(0.02, 0.085, y - z * 0.7)).lerp(RUSSET, f).lerp(CREAM, ss(-0.058, -0.08, y + 0.5 * Math.max(0, z)) * 0.8); return 0.016 + 0.013 * f })
  // the head of a young one: a ball, full cheeks low down, a short soft muzzle
  const skull: Part[] = [{ bone: 0, a: [0, 0.05, 0.035], r: [0.1, 0.096, 0.096] }, ...two(s => ({ bone: 0, a: [s * 0.055, 0.012, 0.062], r: [0.052, 0.044, 0.05], k: 0.045 })), ...two(s => ({ bone: 0, a: [s * 0.017, 0.007, 0.118], r: [0.026, 0.022, 0.024], k: 0.03 })), { bone: 0, a: [0, 0.028, 0.115], r: [0.024, 0.02, 0.024], k: 0.03 }]
  const eyeXY = [0.057, 0.047]
  const head = coat(skull, 0.0125 * q, (x, y, z, T) => { const ax = Math.abs(x), front = ss(0.02, 0.07, z), muzzle = ss(0.05, 0.026, Math.hypot(ax * 0.85, (y - 0.008) * 1.15)) * ss(0.09, 0.115, z), jaw = ss(0.004, -0.022, y - 0.1 * ax) * ss(-0.04, 0.03, z), eye = Math.hypot(ax - eyeXY[0], y - eyeXY[1])
    // cream under the eye and a soft dab over it, never a ring
    const dab = 0.75 * ss(0.017, 0.006, Math.hypot(ax - 0.046, (y - 0.103) * 1.5)) * front, under = 0.55 * ss(0.03, 0.012, Math.hypot(ax - 0.066, (y - 0.006) * 1.2)) * front
    T.copy(TAN).lerp(BACK, 0.75 * ss(0.075, 0.135, y + 0.2 * (0.05 - z))).lerp(CREAM, Math.max(muzzle, jaw * 0.9, dab, under)).lerp(BLUSH, 0.45 * ss(0.026, 0.006, Math.hypot(ax - 0.085, (y - 0.012) * 1.2)) * front)
    return lerp(0.0125 + 0.012 * ss(0.07, 0.1, ax) * ss(0.04, 0.01, y), 0.0025, Math.max(ss(0.1, 0.13, z), 0.97 * ss(0.052, 0.036, eye) * ss(0.05, 0.09, z))) })
  const face = new Field(skull), on = (x: number, y: number, out = 0.003) => { const h = face.ray([x * 1.3, y, 0.5], [-x * 0.3 / 0.34, 0, -1])!; return V(h.p[0] + h.n[0] * out, h.p[1] + h.n[1] * out, h.p[2] + h.n[2] * out) }
  const K = low ? 7 : 12, half = (s: number) => tube(Array.from({ length: K + 1 }, (_, i) => { const t = i / K; return on(s * t * 0.031, 0.0015 - 0.0055 * Math.sin(Math.min(1, t * 1.2) * Math.PI) + 0.01 * t * t, 0.0019) }), t => 0.0013 + 0.0005 * Math.sin(t * Math.PI), K, 5), nose = on(0, 0.024, 0.0005)
  const trim = sculpt(none, 0.02, () => INK, [[half(1), MOUTH, 0.6], [half(-1), MOUTH, 0.6], [tube([on(0, 0.016, 0.0018), on(0, 0.009, 0.0018), on(0, 0.0015, 0.0018)], 0.0014, 4, 5), MOUTH, 0.6], [at(ball(0.0105, 1.25, 0.8, 0.75, 12), nose.x, nose.y, nose.z), NOSE, 0.3]])
  // an ear of its own, foot at 0: a long spoon, cupped forward, black at the tip
  const ear = () => { const T = new THREE.Color(), P: number[] = [], K: number[] = [], I: number[] = [], A = low ? 9 : 16, B = low ? 5 : 8; for (const back of [0, 1]) { const o0 = P.length / 3; for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { const u = i / A, v = j / B * 2 - 1, w = 0.0345 * Math.sin(Math.PI * Math.min(1, 0.17 + u * 0.83) ** 0.92) ** 0.62 + 0.001, d = 0.6 * w * v * v - back * (0.0035 + 0.011 * (1 - v * v) * (1 - u * 0.6)); P.push(v * w * (1 - 0.12 * v * v), u * EAR, d - 0.018 * u * u); const tip = ss(0.77, 0.85, u + 0.03 * Math.abs(v)); if (back) T.copy(TAN).lerp(BACK, 0.45 * ss(0.4, 0, u)); else T.copy(INNER).lerp(CREAM, Math.min(1, 0.9 * ss(0.4, 0.8, Math.abs(v)) + 0.35 * u)); T.lerp(INK, tip * (back ? 1 : 0.9)); K.push(T.r, T.g, T.b) }
    for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const o = o0 + i * (B + 1) + j, k = o + B + 1; if (back) I.push(o, k, o + 1, o + 1, k, k + 1); else I.push(o, o + 1, k, o + 1, k + 1, k) } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); const n = P.length / 3; g.setAttribute('aRough', new THREE.Float32BufferAttribute(new Float32Array(n).fill(0.9), 1)); return g }
  const tail = coat([{ bone: 0, a: [0, 0, -0.02], r: [0.026, 0.024, 0.03] }, { bone: 0, a: [0, 0.006, -0.05], r: [0.022, 0.021, 0.024], k: 0.02 }], 0.0125 * q, (_x, y, _z, T) => { T.copy(CREAM).lerp(INK, ss(0.008, 0.017, y)); return 0.018 })
  // legs hang from 0 to -1 and are stretched to where the foot is
  const fore = coat([{ bone: 0, a: [0, -0.01, 0], b: [0, -0.165, 0], r: [0.029, 0.0165] }, { bone: 0, a: [0, -0.183, 0.008], r: [0.0215, 0.016, 0.028], k: 0.014 }], 0.012 * q, (_x, y, _z, T) => { T.copy(RUSSET).lerp(CREAM, 0.55 * ss(-0.165, -0.185, y)); return 0.008 })
  const shank = coat([{ bone: 0, a: [0, -0.01, 0], b: [0, -0.1, 0], r: [0.042, 0.019] }], 0.014 * q, (_x, _y, _z, T) => { T.copy(TAN); return 0.01 })
  const foot = coat([{ bone: 0, a: [0, 0.019, -0.055], b: [0, 0.017, 0.06], r: [0.019, 0.022] }, { bone: 0, a: [0, 0.017, 0.074], r: [0.025, 0.017, 0.027], k: 0.02 }], 0.012 * q, (_x, y, z, T) => { T.copy(RUSSET).lerp(CREAM, Math.max(0.5 * ss(0.05, 0.085, z), ss(0.012, 0.004, y))); return 0.008 })
  return { hips, chest, head, trim, ear: ear(), tail, fore, shank, foot, eye: eyeBall(low), eyeAt: on(eyeXY[0], eyeXY[1], -0.0215) }
}
/** Short dense hair in a few shells, ticked with dark like a real hare's; from afar only its colour is left. */
export const hair = () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }); m.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLen, aS; varying float vS, vLen; varying vec3 vO;').replace('#include <begin_vertex>', 'vS = aS; vLen = aLen; vO = position; /* below 0: no hair is drawn over this one, so it wears the outer colour itself */ vec3 transformed = position + normal * aLen * abs(aS); transformed.y -= aLen * aS * aS * .25;')
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS, vLen; varying vec3 vO;\n' + NOISE)
    .replace('#include <color_fragment>', `#include <color_fragment>
      float far = smoothstep(.0012, .004, length(fwidth(vO))), fineH = n3(vO * vec3(340., 240., 340.)), lock = n3(vO * 90.), h = mix(fineH * .62 + lock * .38, .5 + .1 * (ign(gl_FragCoord.xy) - .5), far); if (vS > .01 && h < .16 + vS * .52) discard;
      float lum = dot(diffuseColor.rgb, vec3(.3, .6, .1)), tick = smoothstep(.5, .72, n3(vO * vec3(130., 60., 130.) + 9.)) * smoothstep(.03, .1, lum) * smoothstep(.75, .4, lum) * smoothstep(.006, .012, vLen);
      diffuseColor.rgb *= mix(.6, 1.08, smoothstep(0., .85, abs(vS))) * (.9 + .2 * lock); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.5, .42, .4), tick * .55 * (1. - .6 * far));`)
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vec3(1.1, .9, .72) * (.05 + .34 * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.4));') }; m.customProgramCacheKey = () => 'harehair2'; return m }
export const bare = () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRough; varying float vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = aRough;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vR;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vR;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .72, .55) * .1;') }; m.customProgramCacheKey = () => 'harebare1'; return m }

/** The frogs' eye with half the amber: a hare with yellow eyes is a stare. */
export const darkEye = () => { const m = damp('eye'), f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('warm * .95)', 'warm * .42)') }; m.customProgramCacheKey = () => 'hareeye1'; return m }

/** How one stands. Everything eases, so set it and let it come. */
export interface Pose {
  x: number; y: number; z: number; yaw: number; size: number; /** upright on its haunches 0..1 */ sit: number; /** pressed into the grass, ears along the back 0..1 */ low: number; /** 0 still .. 1 a full gallop, and how far through a bound (radians: 0 stretched, pi gathered) */ run: number; phase: number
  /** off the ground, for a leap; and a twist in it */ lift: number; twist: number; look: number; nod: number; tilt: number; /** ears: 0 up, 1 laid back; each its own turn */ ears: number; earL: number; earR: number; shut: number; tail: number; /** a paw up to the face 0..1 */ wash: number; /** a hind foot raised to thump */ thump: number; breath: number; tint: THREE.Color
}
export const LAYERS = 6
let shapes: ReturnType<typeof make> | null = null
const COUNT = { hips: 1, chest: 1, head: 1, tail: 1, fore: 2, shank: 2, foot: 2 } as const
type Furred = keyof typeof COUNT
/** The meshes for `n` of them. `begin()`, then `put(pose, metres from the camera)` for each, then `end()`. */
export function hareMeshes(n: number, low: boolean) {
  const S = shapes ??= make(low), group = new THREE.Group(), mats = { hair: hair(), bare: bare(), eye: darkEye() }, top = low ? 3 : LAYERS
  const inst = (g0: THREE.BufferGeometry, m: THREE.Material, c: number, cast: boolean) => { const i = new THREE.InstancedMesh(g0.clone(), m, c); i.castShadow = cast; i.receiveShadow = true; i.frustumCulled = false; i.count = 0; i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); i.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(c * 3).fill(1), 3); group.add(i); return i }
  // the skin casts the shadow, the hair does not: two meshes of each
  const skin = {} as Record<Furred, THREE.InstancedMesh>, shell = {} as Record<Furred, THREE.InstancedMesh>
  for (const k of Object.keys(COUNT) as Furred[]) { skin[k] = inst(S[k], mats.hair, n * COUNT[k], true); shell[k] = inst(S[k], mats.hair, n * COUNT[k] * (top - 1), false); for (const x of [skin[k], shell[k]]) x.geometry.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(x.instanceMatrix.count), 1)) }
  const trim = inst(S.trim, mats.bare, n, false), ear = inst(S.ear, mats.bare, n * 2, true), eye = inst(S.eye, mats.eye, n * 2, false); eye.instanceColor = null
  for (const [k, z] of [['aSkin', 3], ['aBack', 3], ['aK', 1], ['aHeld', 1]] as const) eye.geometry.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * 2 * z), z))
  const all = [...Object.values(skin), ...Object.values(shell), trim, ear, eye], root = new THREE.Matrix4(), hip = new THREE.Matrix4(), che = new THREE.Matrix4(), hd = new THREE.Matrix4(), m = new THREE.Matrix4(), A = V(0, 0, 0), B = V(0, 0, 0), D = V(0, 0, 0), Q = new THREE.Quaternion(), E = new THREE.Euler(), one = V(1, 1, 1), s3 = V(1, 1, 1), DOWN = V(0, -1, 0)
  const lid = C('#c08a58')
  const local = (out: THREE.Matrix4, x: number, y: number, z: number, rx: number, ry: number, rz: number, from: THREE.Matrix4) => out.compose(A.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), one).premultiply(from)
  let shells = 1, tint = one as unknown as THREE.Color
  const add = (k: Furred, M: THREE.Matrix4) => { const a = skin[k], b = shell[k]; a.setMatrixAt(a.count, M); a.setColorAt(a.count, tint); (a.geometry.attributes.aS as THREE.InstancedBufferAttribute).setX(a.count++, shells ? 0 : -0.75); for (let l = 1; l <= shells; l++) { b.setMatrixAt(b.count, M); b.setColorAt(b.count, tint); (b.geometry.attributes.aS as THREE.InstancedBufferAttribute).setX(b.count++, l / shells) } }
  /** A limb from a to b, both in the hare's own space. */
  const limb = (k: Furred, a: THREE.Vector3, b: THREE.Vector3, rest: number) => { D.copy(b).sub(a); const l = D.length() || 1e-3; Q.setFromUnitVectors(DOWN, D.multiplyScalar(1 / l)); m.compose(a, Q, s3.set(1, l / rest, 1)).premultiply(root); add(k, m) }
  const ha = V(0, 0, 0), hb = V(0, 0, 0)
  return {
    group, begin() { for (const x of all) x.count = 0 },
    end() { for (const x of all) { x.visible = x.count > 0; if (!x.count) continue; x.instanceMatrix.needsUpdate = true; if (x.instanceColor) x.instanceColor.needsUpdate = true; for (const a of Object.values(x.geometry.attributes)) if (a instanceof THREE.InstancedBufferAttribute) a.needsUpdate = true } },
    put(p: Pose, away: number) {
      shells = away > 26 ? 0 : away > 12 ? 1 : away > 6 ? Math.min(3, top - 1) : top - 1; tint = p.tint
      const g = Math.cos(p.phase), sw = Math.sin(p.phase), r = p.run, sit = p.sit * (1 - r), lo = p.low * (1 - r), st = 1 + 0.24 * g * r - 0.06 * lo
      root.compose(A.set(p.x, p.y + p.lift, p.z), Q.setFromEuler(E.set(0, p.yaw, p.twist, 'YXZ')), s3.setScalar(p.size))
      const hy = 0.148 - 0.03 * sit - 0.042 * lo + r * (0.03 + 0.03 * Math.cos(p.phase * 2)), hz = -0.09 - 0.012 * sit, ph = -0.08 - 0.78 * sit + 0.1 * lo + r * (-0.16 + 0.24 * g), pc = -0.06 - 0.62 * sit + 0.1 * lo + r * (0.1 - 0.2 * g)
      local(hip, 0, hy, hz, ph, 0, 0, root); add('hips', hip)
      // the chest sits on the front of the hips, both in the hare's space
      const cy = hy + 0.02 * Math.cos(ph) + 0.158 * st * Math.sin(-ph), cz = hz + 0.158 * st * Math.cos(ph) + 0.02 * Math.sin(ph); m.compose(A.set(0, cy, cz), Q.setFromEuler(E.set(pc, 0, 0, 'YXZ')), s3.set(1 + 0.012 * p.breath, 1 + 0.012 * p.breath, 1)); che.copy(root).multiply(m); add('chest', che)
      const hyy = cy + 0.076 * Math.cos(pc) - 0.066 * Math.sin(pc) * 1 - 0.02 * lo, hzz = cz + 0.066 * Math.cos(pc) + 0.076 * Math.sin(pc) + 0.02 * r; local(hd, 0, hyy, hzz, p.nod - 0.1 * r, p.look, p.tilt, root); add('head', hd)
      trim.setMatrixAt(trim.count, hd); trim.setColorAt(trim.count++, one as unknown as THREE.Color)
      for (const s of [1, -1]) { const back = lerp(0, 1, p.ears), turn = s > 0 ? p.earL : p.earR; local(m, s * (0.043 + 0.004 * back), 0.128 - 0.012 * back, 0.012 - 0.022 * back, -0.12 - 1.5 * back, s * (0.28 + 0.35 * back) + turn, -s * (0.16 + 0.1 * back), hd); ear.setMatrixAt(ear.count, m); ear.setColorAt(ear.count++, tint) }
      const eg = eye.geometry.attributes, kk = p.shut; for (const s of [1, -1]) { const c = eye.count; m.compose(A.set(s * (S.eyeAt.x - 0.001 * kk), S.eyeAt.y, S.eyeAt.z - 0.006 * kk), Q.setFromEuler(E.set(0, s * 0.36, 0, 'YXZ')), s3.set(0.86, 0.94, 0.86)).premultiply(hd); eye.setMatrixAt(c, m); (eg.aSkin as THREE.InstancedBufferAttribute).setXYZ(c, lid.r * tint.r, lid.g * tint.g, lid.b * tint.b); (eg.aBack as THREE.InstancedBufferAttribute).setXYZ(c, lid.r, lid.g, lid.b); (eg.aK as THREE.InstancedBufferAttribute).setX(c, kk); eye.count++ }
      local(m, 0, 0.03, -0.088, 0.5 - 1.3 * p.tail - 0.5 * sit, 0, 0, hip); add('tail', m)
      for (const s of [1, -1]) {
        const lag = s * 0.32 * r, G = Math.cos(p.phase + lag), W = Math.sin(p.phase + lag)
        // fore leg: under the chest; reaching when stretched, back under the belly when gathered
        ha.set(s * 0.038, cy - 0.028 * Math.cos(pc) + 0.03 * Math.sin(-pc), cz + 0.03 * Math.cos(pc)); hb.set(s * (0.036 + 0.008 * lo), 0.004, ha.z + 0.012 + 0.05 * lo - 0.012 * sit); hb.z += r * (0.02 + 0.2 * G); hb.y += r * (0.1 * Math.max(0, -W) + 0.05 * Math.max(0, G)); const w = p.wash * (0.5 + 0.5 * Math.sin(p.breath * 3 + (s > 0 ? 0 : 0.5))); if (p.wash > 0.02) { hb.lerp(B.set(s * 0.03, hyy - 0.03 + 0.05 * w, hzz + 0.13), p.wash) } if (p.lift > 0.02) { hb.y += 0.03; hb.z += 0.02 } limb('fore', ha, hb, 0.195)
        // hind leg: the long foot flat on the ground, or trailing behind a bound
        const up = r * cl((G + 0.6) / 1.6, 0, 1) * 1.25, fz = hz + 0.045 - r * (0.02 + 0.2 * G) + 0.01 * sit, fy = 0.002 + r * (0.1 * Math.max(0, W) + 0.075 * up) + (s > 0 ? p.thump * 0.05 : 0) + (p.lift > 0.02 ? 0.02 : 0), fx = s * (0.066 + 0.012 * sit), fp = up - r * 0.35 * Math.max(0, -G) - (s > 0 ? p.thump * 0.35 : 0)
        local(m, fx, fy, fz, fp, s * 0.1, 0, root); add('foot', m); ha.set(s * 0.062, hy - 0.035, hz + 0.01); hb.set(fx, fy + 0.02 + Math.sin(fp) * 0.055, fz - Math.cos(fp) * 0.055); limb('shank', ha, hb, 0.105) }
    },
    dispose() { group.removeFromParent(); for (const x of all) { x.geometry.dispose(); x.dispose() } for (const x of Object.values(mats)) x.dispose() },
  }
}
export const newPose = (tint = '#ffffff'): Pose => ({ x: 0, y: 0, z: 0, yaw: 0, size: 1.15, sit: 0, low: 0, run: 0, phase: 0, lift: 0, twist: 0, look: 0, nod: 0, tilt: 0, ears: 0, earL: 0, earR: 0, shut: 0, tail: 0, wash: 0, thump: 0, breath: 0, tint: C(tint) })
