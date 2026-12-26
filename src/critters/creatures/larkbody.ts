/**
 * The skylark's body: shapes, feathers and pose. larks.ts gives it a mind.
 * Built after one fluffed up against the cold: a ball with a head on it. What says "skylark" is the streaked brown back, the streaks that stop halfway down a pale breast, the little crest that goes up when it is interested, and white along both edges of the tail.
 * A pale brow is what makes real ones look cross, so here it is a soft patch behind the eye and never a line over it.
 */
import * as THREE from 'three'
import { tube } from '../body.ts'
import { Field, type Part } from '../sdf.ts'
import { sculpt } from './crabs.ts'
import { eyeBall } from './frogs.ts'
import { bare, coat, darkEye, hair } from './harebody.ts'

const cl = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), C = (h: string) => new THREE.Color(h), ss = (a: number, b: number, x: number) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
const TAN = C('#c39a68'), BACK = C('#8d6a48'), BUFF = C('#ecc995'), CREAM = C('#fff3df'), DARK = C('#5a4030'), BILL = C('#8b6650'), LEG = C('#d79f7c'), BLUSH = C('#f0a07c'), WHITE = C('#fffaf0')
/** Flat feathered things: a grid of points with a colour each, seen from both sides. */
function sheet(A: number, B: number, f: (u: number, v: number, T: THREE.Color) => [number, number, number]) {
  const P: number[] = [], K: number[] = [], I: number[] = [], T = new THREE.Color(); for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { P.push(...f(i / A, j / B, T)); K.push(T.r, T.g, T.b) } for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const o = i * (B + 1) + j, k = o + B + 1; I.push(o, o + 1, k, o + 1, k + 1, k) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); g.setAttribute('aRough', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3).fill(0.9), 1)); return g
}
/** The same for the other side: mirrored for good, for a mirrored instance would be lit from within. */
const other = (g0: THREE.BufferGeometry) => { const g = g0.clone().scale(-1, 1, 1), i = g.index!; for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 1)); i.setX(k + 1, a) } g.computeVertexNormals(); return g }
/** Length of the inner half of a wing, shoulder to wrist, and of the outer one. */
const IN = 0.085, OUT = 0.115
function make(low: boolean) {
  const q = low ? 1.7 : 1, two = (f: (s: number) => Part) => [f(1), f(-1)]
  // a ball, a little longer behind; 0 is its middle
  const body = coat([{ bone: 0, a: [0, 0, 0.004], r: [0.058, 0.057, 0.064] }, { bone: 0, a: [0, 0.008, -0.052], r: [0.04, 0.036, 0.05], k: 0.05 }, { bone: 0, a: [0, 0.034, 0.03], r: [0.043, 0.04, 0.04], k: 0.05 }], 0.0095 * q, (x, y, z, T) => {
    const up = ss(-0.004, 0.022, y - 0.35 * z - 0.12 * Math.abs(x)), band = ss(-0.022, 0.004, y - 0.1 * z); T.copy(CREAM).lerp(BUFF, band * 0.95).lerp(TAN, up).lerp(BACK, up * ss(0.03, 0.055, y - 0.3 * z) * 0.55); return 0.0095 + 0.004 * (1 - up) })
  const skull: Part[] = [{ bone: 0, a: [0, 0.026, 0.004], r: [0.046, 0.044, 0.045] }, ...two(s => ({ bone: 0, a: [s * 0.02, 0.012, 0.018], r: [0.026, 0.023, 0.026], k: 0.02 }))], ex = 0.0262, ey = 0.0275
  const head = coat(skull, 0.0075 * q, (x, y, z, T) => { const ax = Math.abs(x), eye = Math.hypot(ax - ex, y - ey), f = ss(0, 0.02, z)
    const throat = ss(0.012, 0.0, y - 0.1 * ax) * ss(-0.02, 0.012, z), cheek = ss(0.022, 0.012, Math.hypot(ax - 0.041, (y - 0.014) * 1.1)) * ss(-0.02, 0, z), brow = ss(0.019, 0.007, Math.hypot(z - 0.002, (y - 0.047) * 1.5)) * ss(0.018, 0.03, ax)
    T.copy(TAN).lerp(BACK, 0.45 * ss(0.045, 0.068, y)).lerp(CREAM, Math.max(throat, 0.4 * brow, 0.22 * ss(0.021, 0.014, eye) * f)).lerp(BLUSH, 0.55 * cheek)
    return lerp(0.0085, 0.0012, Math.max(0.95 * ss(0.021, 0.014, eye) * f, ss(0.017, 0.008, Math.hypot(ax, y - 0.018)) * ss(0.03, 0.04, z))) })
  const face = new Field(skull), on = (x: number, y: number, out: number) => { const h = face.ray([x * 1.3, y, 0.3], [-x * 0.3 / 0.26, 0, -1])!; return V(h.p[0] + h.n[0] * out, h.p[1] + h.n[1] * out, h.p[2] + h.n[2] * out) }
  // a short bill, and the corners of it turned up
  const bz = on(0, 0.0185, 0).z, smile = (s: number) => tube([V(s * 0.0035, 0.0165, bz + 0.004), on(s * 0.0085, 0.0162, 0.0012), on(s * 0.0125, 0.0185, 0.001)], () => 0.0009, 4, 4)
  const bill = (y: number, l: number, r: number) => tube([V(0, y, bz - 0.006), V(0, y - 0.0004, bz + l * 0.45), V(0, y - 0.0022, bz + l)], t => r * (1 - t * t) + 0.0006, 5, low ? 6 : 9)
  const trim = sculpt([{ bone: 0, a: [0, 9, 0], r: [0.004, 0.004, 0.004] }], 0.02, () => DARK, [[bill(0.0195, 0.0185, 0.0058), BILL, 0.4], [bill(0.0158, 0.0145, 0.0044), BILL.clone().lerp(CREAM, 0.25), 0.4], [smile(1), DARK, 0.6], [smile(-1), DARK, 0.6]])
  // five or six short feathers on the crown, foot at 0, laid back when it is at ease
  const crest = sheet(low ? 5 : 8, low ? 4 : 10, (u, v, T) => { const s = v * 2 - 1, tooth = 0.72 + 0.28 * Math.abs(Math.sin(v * Math.PI * 2.5 + Math.PI / 2)), l = 0.032 * u * tooth * (1 - 0.35 * s * s); T.copy(TAN).lerp(BACK, 0.35 + 0.5 * u); return [s * 0.014 * (1 - 0.25 * u), l, -0.35 * l - 0.006 * s * s] })
  // the wing at rest: a drop against the flank, with the feathers' edges painted on
  const flank = (y: number, z: number) => { const ball = 1 - (y / 0.0665) ** 2 - ((z - 0.004) / 0.0735) ** 2, back = 1 - ((y - 0.008) / 0.0465) ** 2 - ((z + 0.052) / 0.0605) ** 2; return Math.max(0.0675 * Math.sqrt(Math.max(0, ball)), 0.0505 * Math.sqrt(Math.max(0, back)), 0.026) }, folded = sheet(low ? 7 : 14, low ? 6 : 12, (u, v, T) => { const s = v * 2 - 1, w = 0.031 * Math.sin(Math.PI * Math.min(1, 0.2 + 0.8 * u) ** 1.05) ** 0.7 * (1 - 0.35 * u) + 0.0012, row = Math.abs(((u * 4.2 + 0.55 * s * s) % 1) - 0.12); T.copy(TAN).lerp(BACK, 0.5 + 0.4 * u).lerp(DARK, 0.3 * ss(0.4, 1, u)).lerp(BUFF, 0.8 * ss(0.15, 0.02, row) * ss(0.02, 0.15, u)); const X = -s * w - 0.02 * u + 0.004, Z = 0.034 - 0.118 * u; return [flank(X, Z) + 0.0075 + 0.0055 * (1 - s * s) + 0.004 * u, X, Z] })
  // the open wing in two halves; each lies along x, front edge at z = 0
  const wing = (l: number, outer: boolean) => sheet(low ? 5 : 10, low ? 3 : 7, (u, v, T) => { const chord = outer ? 0.078 * (1 - 0.62 * u * u * u) : 0.07 + 0.008 * u, notch = 0.006 * Math.abs(Math.sin(u * Math.PI * (outer ? 4 : 3))), z = 0.004 * Math.sin(u * 3) * (1 - v) - (chord - notch * v) * v - (outer ? 0.02 * u * u * (1 - v) : 0); T.copy(TAN).lerp(BACK, 0.55).lerp(DARK, 0.42 * ss(0.4, 0.95, v)).lerp(CREAM, 0.85 * ss(0.9, 1, v)).lerp(BUFF, 0.6 * ss(0.12, 0, Math.abs(v - 0.42))); return [u * l, 0.008 * Math.sin(v * Math.PI) * (1 - 0.5 * u), z] })
  const tail = sheet(low ? 4 : 7, low ? 6 : 12, (u, v, T) => { const s = v * 2 - 1; T.copy(BACK).lerp(DARK, 0.45 * u).lerp(WHITE, ss(0.62, 0.78, Math.abs(s))); return [s * (0.009 + 0.011 * u), -0.004 * s * s, -u * (0.064 + 0.006 * Math.abs(s) - 0.01 * ss(0.3, 0, Math.abs(s)))] })
  // a leg from the ground up, and three toes
  const leg = sculpt([{ bone: 0, a: [0, 9, 0], r: [0.004, 0.004, 0.004] }], 0.02, () => LEG, [[tube([V(0, 0.05, -0.006), V(0, 0.026, -0.009), V(0, 0.003, 0)], () => 0.0029, 4, 6), LEG, 0.7], ...[-0.5, 0, 0.5].map(a => [tube([V(0, 0.003, 0), V(Math.sin(a) * 0.012, 0.0032, Math.cos(a) * 0.012), V(Math.sin(a) * 0.021, 0.0012, Math.cos(a) * 0.021)], t => 0.0026 - 0.0012 * t, 3, 5), LEG, 0.7] as [THREE.BufferGeometry, THREE.Color, number]), [tube([V(0, 0.003, 0), V(0, 0.0015, -0.017)], t => 0.0022 - 0.001 * t, 2, 5), LEG, 0.7]])
  return { body, head, trim, crest, folded, inner: wing(IN, false), outer: wing(OUT, true), tail, leg, eye: eyeBall(low), eyeAt: on(ex, ey, -0.0105) }
}
/** The hares' hair, short, with a lark's dark streaks along the body in place of their ticking. */
const feathers = () => { const m = hair(), f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f.call(m, s, r); const a = /tick = smoothstep.*?;/; if (!a.test(s.fragmentShader)) console.error('larkbody: the streaks found no place in the hares\' hair'); s.fragmentShader = s.fragmentShader.replace(a, 'tick = 1.9 * smoothstep(.54, .66, .6 * n3(vO * vec3(300., 210., 46.) + 9.) + .4 * n3(vO * vec3(150., 120., 30.))) * smoothstep(.93, .7, lum) * smoothstep(.003, .008, vLen) * smoothstep(-.035, .0, vO.y) * (1. + .3 * far);') }; m.customProgramCacheKey = () => 'larkfeathers4'; return m }

export interface LarkPose {
  x: number; y: number; z: number; yaw: number; size: number; /** nose up, radians */ pitch: number; roll: number; /** wings folded 0 .. 1 open */ fly: number; /** the wings' angle: up is above 0 */ flap: number; /** their tips trail behind the beat */ tip: number
  look: number; nod: number; tilt: number; /** 0 laid back .. 1 up */ crest: number; shut: number; /** the bill open, singing */ sing: number; tail: number; /** stooped to the ground 0..1 */ peck: number; /** steps, radians */ step: number; walk: number; puff: number; tint: THREE.Color
}
export const newLark = (tint = '#ffffff'): LarkPose => ({ x: 0, y: 0, z: 0, yaw: 0, size: 1.35, pitch: 0, roll: 0, fly: 0, flap: 0, tip: 0, look: 0, nod: 0, tilt: 0, crest: 0.3, shut: 0, sing: 0, tail: 0.2, peck: 0, step: 0, walk: 0, puff: 0, tint: C(tint) })
let shapes: ReturnType<typeof make> | null = null
/** The meshes for `n` of them. `begin()`, then `put(pose, metres from the camera)` for each, then `end()`. */
export function larkMeshes(n: number, low: boolean) {
  const S = shapes ??= make(low), group = new THREE.Group(), mats = { hair: feathers(), bare: bare(), eye: darkEye() }, top = low ? 2 : 5
  const inst = (g0: THREE.BufferGeometry, m: THREE.Material, c: number, cast: boolean) => { const i = new THREE.InstancedMesh(g0.clone(), m, c); i.castShadow = cast; i.receiveShadow = true; i.frustumCulled = false; i.count = 0; i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); i.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(c * 3).fill(1), 3); group.add(i); return i }
  const fur = (g: THREE.BufferGeometry, k: number, cast: boolean) => { const i = inst(g, mats.hair, n * k, cast); i.geometry.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(n * k), 1)); return i }
  const skin = { body: fur(S.body, 1, true), head: fur(S.head, 1, true) }, shell = { body: fur(S.body, top - 1, false), head: fur(S.head, top - 1, false) }, B = { trim: inst(S.trim, mats.bare, n, false), crest: inst(S.crest, mats.bare, n, false), folded: inst(S.folded, mats.bare, n, false), inner: inst(S.inner, mats.bare, n, true), outer: inst(S.outer, mats.bare, n, true), foldedL: inst(other(S.folded), mats.bare, n, false), innerL: inst(other(S.inner), mats.bare, n, true), outerL: inst(other(S.outer), mats.bare, n, true), tail: inst(S.tail, mats.bare, n, true), leg: inst(S.leg, mats.bare, n * 2, false) }, eye = inst(S.eye, mats.eye, n * 2, false); eye.instanceColor = null
  for (const [k, z] of [['aSkin', 3], ['aBack', 3], ['aK', 1], ['aHeld', 1]] as const) eye.geometry.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * 2 * z), z))
  const all = [...Object.values(skin), ...Object.values(shell), ...Object.values(B), eye], root = new THREE.Matrix4(), bd = new THREE.Matrix4(), hd = new THREE.Matrix4(), m = new THREE.Matrix4(), w = new THREE.Matrix4(), A = V(0, 0, 0), Q = new THREE.Quaternion(), E = new THREE.Euler(), s3 = V(1, 1, 1), lid = C('#c9a070'), white = C('#ffffff'); let tint = white, shells = 1
  const local = (out: THREE.Matrix4, from: THREE.Matrix4, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => out.compose(A.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), s3.set(sx, sy, sz)).premultiply(from)
  const add = (i: THREE.InstancedMesh, M: THREE.Matrix4, t = tint) => { i.setMatrixAt(i.count, M); i.setColorAt(i.count++, t) }
  const furred = (k: 'body' | 'head', M: THREE.Matrix4) => { const a = skin[k], b = shell[k]; (a.geometry.attributes.aS as THREE.InstancedBufferAttribute).setX(a.count, shells > 2 ? 0 : shells ? -0.4 /* few layers: what shows between them is not the dark of the down */ : -0.75); add(a, M); for (let l = 1; l <= shells; l++) { (b.geometry.attributes.aS as THREE.InstancedBufferAttribute).setX(b.count, l / shells); add(b, M) } }
  return {
    group, begin() { for (const x of all) x.count = 0 },
    end() { for (const x of all) { x.visible = x.count > 0; if (!x.count) continue; x.instanceMatrix.needsUpdate = true; if (x.instanceColor) x.instanceColor.needsUpdate = true; for (const a of Object.values(x.geometry.attributes)) if (a instanceof THREE.InstancedBufferAttribute) a.needsUpdate = true } },
    put(p: LarkPose, away: number) {
      shells = away > 16 ? 0 : away > 9 ? 1 : away > 5 ? Math.min(2, top - 1) : top - 1; tint = p.tint; const f = p.fly, g = 1 - f, puff = 1 + 0.1 * p.puff
      root.compose(A.set(p.x, p.y, p.z), Q.setFromEuler(E.set(0, p.yaw, 0, 'YXZ')), s3.setScalar(p.size))
      // standing it is a little upright; stooping turns the whole bird about its hips, as birds do
      const pit = -0.3 * g + 0.95 * p.peck * g - p.pitch, bob = g * 0.0035 * Math.abs(Math.sin(p.step)) * p.walk
      local(bd, root, 0, 0.092 - 0.012 * p.peck * g - 0.008 * p.puff * g + bob, 0, pit, 0, p.roll, puff, puff, 1 + 0.04 * p.puff); furred('body', bd)
      // the head keeps itself level
      const hy = 0.092 + 0.052 * Math.cos(pit) - 0.044 * Math.sin(pit) - 0.012 * p.peck * g - 0.012 * p.puff + bob - 0.012 * f, hz = 0.052 * Math.sin(pit) + 0.044 * Math.cos(pit) + 0.004 + 0.008 * f + g * p.walk * 0.007 * Math.sin(p.step * 2); local(hd, root, 0, hy - 0.004, hz, p.nod + 0.85 * p.peck * g - 0.35 * p.pitch, p.look, p.tilt + p.roll * 0.4); furred('head', hd); add(B.trim, hd, white)
      local(m, hd, 0, 0.062, 0.002, -1.25 + 1.1 * p.crest, 0, 0, 1, 0.8 + 0.3 * p.crest, 1); add(B.crest, m)
      const eg = eye.geometry.attributes; for (const s of [1, -1]) { const c = eye.count; local(m, hd, s * S.eyeAt.x, S.eyeAt.y, S.eyeAt.z - 0.002 * p.shut, 0, s * 0.42, 0, 0.375, 0.39, 0.38); eye.setMatrixAt(c, m); (eg.aSkin as THREE.InstancedBufferAttribute).setXYZ(c, lid.r, lid.g, lid.b); (eg.aBack as THREE.InstancedBufferAttribute).setXYZ(c, lid.r, lid.g, lid.b); (eg.aK as THREE.InstancedBufferAttribute).setX(c, p.shut); eye.count++ }
      local(m, bd, 0, 0.006, -0.088, -0.12 + 0.12 * g + 0.25 * p.peck * g, 0, 0, 1 + 2.2 * p.tail, 1, 1 + 0.15 * f); add(B.tail, m)
      for (const s of [1, -1]) {
        if (f < 0.5) { local(m, bd, 0, 0.004, 0); add(s > 0 ? B.folded : B.foldedL, m) }
        else { const k = 0.45 + 0.55 * cl(f * 2 - 1, 0, 1); local(w, bd, s * 0.036, 0.026, 0.026, 0, s * 0.12, s * p.flap, k, 1, k); add(s > 0 ? B.inner : B.innerL, w); local(m, w, s * IN, 0, 0, 0, s * 0.16, s * p.tip); add(s > 0 ? B.outer : B.outerL, m) }
        if (f < 0.9) { const o = p.walk * Math.sin(p.step + (s > 0 ? 0 : Math.PI)), up = p.walk * Math.max(0, Math.cos(p.step + (s > 0 ? 0 : Math.PI))); local(m, root, s * 0.021, 0.012 * up + 0.025 * f, 0.002 + 0.022 * o - 0.03 * f, 0.35 * up + 1.2 * f, s * 0.15, 0); add(B.leg, m, white) }
      }
    },
    dispose() { group.removeFromParent(); for (const x of all) { x.geometry.dispose(); x.dispose() } for (const x of Object.values(mats)) x.dispose() },
  }
}
