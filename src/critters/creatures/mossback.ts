/**
 * Moss-backs, of the Elderwood. Asleep they are a hill with ferns on it, and only somebody who looks twice finds the face. Hum to one and it
 * wakes, its flowers open, it gets up on four slow legs and comes along for as long as the tune lasts. Then it lies down where it is.
 *
 *   const m = createMossback(ctx, { x, z, yaw, r: 30 })     anywhere, at any time; r is how far from there it will go
 *   m.hum()                 what the player's "Hum to it" does
 *   m.covers(point)         0 to 1: how much of that spot lies in its shadow, by sun or by moon: for doors that open to the right shadow
 *   m.up                    0 lying .. 1 standing;  m.x, m.z, m.yaw say where, and may be saved and given back
 *   event 'moss-back-settled' { mossback, x, z }, each time it has lain down
 * One can sit on its back. Then it goes where you look.
 */
import * as THREE from 'three'
import type { Carry, Collider, Ctx, Interactable } from '../../core/types.ts'
import { heightAt, rng, waterAt } from '../../world/layout.ts'
import { day } from '../../world/daylight.ts'
import { bar } from '../../play/bar.ts'
import { quiet } from '../../core/interact.ts'
import { ball, tube } from '../body.ts'
import { Field, type Part } from '../sdf.ts'

type CircleCollider = Extract<Collider, { kind: 'circle' }>
const cl = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = (h: string) => new THREE.Color(h), ss = (a: number, b: number, x: number) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const STONE = C('#8d8172'), PALE = C('#b9ab92'), BLUSH = C('#d98a70'), MOSS = C('#5d7a26'), DEEP = C('#2c4a1c'), LIGHT = C('#9fb544'), DARK = C('#1d120e')
/** hip, knee, sole of the front left leg and so on; the bones of the animal in its standing pose */
const HIP = [[0.98, 0.98, 1.12], [-0.98, 0.98, 1.12], [1.02, 0.98, -1.2], [-1.02, 0.98, -1.2]] as const, KNEE = 0.52, SOLE = 0.1, NECK = [0, 1.15, 1.35] as const, SEAT = V(0, 2.3, -0.15)
const A = V(), B = V(), D = V(), E = new THREE.Euler(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), M = new THREE.Matrix4(), ONE = V(1, 1, 1), S3 = V(), DOWN = V(0, -1, 0), UP = V(0, 1, 0)

const NOISE = `float h3(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float rough3(vec3 p){ return n3(p * 3.) * .5 + n3(p * 7.3) * .3 + n3(p * 17.) * .2; }`
/** Stone below, moss above, and between them an edge as ragged as moss makes it. */
const hide = () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }); m.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aMoss; varying float vMoss; varying vec3 vO, vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMoss = aMoss; vO = position; vON = normal;')
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMoss; varying vec3 vO, vON;\n' + NOISE + '\nfloat hgt(vec3 p, float moss){ return mix(n3(p * 9.) * .5 + n3(p * 24.) * .3 + n3(p * 61.) * .2, n3(p * 15.) * .45 + n3(p * vec3(48., 30., 48.)) * .35 + n3(p * 105.) * .35, moss); }')
    .replace('#include <color_fragment>', `#include <color_fragment>
      float big = rough3(vO), fine = 1. - smoothstep(.004, .02, length(fwidth(vO))), moss = smoothstep(.44, .58, vMoss + (big - .5) * .75), h0 = hgt(vO, moss), lich = smoothstep(.55, .8, n3(vO * 5.3 + 7.)) * (1. - smoothstep(.72, .85, n3(vO * 21. + 2.)));
      vec3 stone = diffuseColor.rgb * (.5 + .62 * h0 + .22 * (big - .5) + .14); stone = mix(stone, vec3(.72, .69, .5), lich * .22); stone *= mix(1., .55, smoothstep(.3, .44, vMoss + (big - .5) * .75) * (1. - moss));
      vec3 green = mix(vec3(.075, .16, .045), vec3(.40, .50, .12), clamp(h0 * .8 + (big - .5) * 1.3 + vON.y * .2 - .12, 0., 1.)); diffuseColor.rgb = mix(stone, green, moss);`)
    .replace('#include <normal_fragment_maps>', `vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hx = dFdx(h0), hy = dFdy(h0), dt = dot(dpx, cross(dpy, normal)); vec3 sg = sign(dt) * (hx * cross(dpy, normal) + hy * cross(normal, dpx)); normal = normalize(abs(dt) * normal - sg * mix(.012, .03, moss) * fine);`)
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vec3(.7, 1., .5) * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.5) * .12 * moss + diffuseColor.rgb * .05 * (1. - moss);') }
  m.customProgramCacheKey = () => 'mossback2'; return m }
type Bag = { P: number[]; N: number[]; K: number[]; I: number[] }
const bag = (): Bag => ({ P: [], N: [], K: [], I: [] })
const vert = (b: Bag, p: THREE.Vector3, n: THREE.Vector3, c: THREE.Color, k = 1) => { b.P.push(p.x, p.y, p.z); b.N.push(n.x, n.y, n.z); b.K.push(c.r * k, c.g * k, c.b * k); return b.P.length / 3 - 1 }
const built = (b: Bag) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.K, 3)); g.setIndex(b.I); return g }
const join = (list: [THREE.BufferGeometry, THREE.Color | ((x: number, y: number, z: number) => THREE.Color)][]) => { const b = bag(); for (const [g, c] of list) { const o = b.P.length / 3, p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) vert(b, A.fromBufferAttribute(p, i), B.fromBufferAttribute(n, i), typeof c === 'function' ? c(p.getX(i), p.getY(i), p.getZ(i)) : c); const x = g.index!; for (let i = 0; i < x.count; i++) b.I.push(x.getX(i) + o); g.dispose() } return built(b) }
/** A leaf along `dir` from p: a folded lozenge, pale at the tip. */
const leaf = (b: Bag, p: THREE.Vector3, dir: THREE.Vector3, up: THREE.Vector3, len: number, w: number, c0: THREE.Color, c1: THREE.Color) => { const side = V().crossVectors(dir, up).normalize().multiplyScalar(w), n = V().crossVectors(side, dir).normalize().multiplyScalar(0.5).add(up).normalize(), mid = p.clone().addScaledVector(dir, len * 0.45), tip = p.clone().addScaledVector(dir, len).addScaledVector(up, -len * 0.12), a = vert(b, p, n, c0), l = vert(b, mid.clone().add(side).addScaledVector(n, w * 0.35), n, c0.clone().lerp(c1, 0.6)), r = vert(b, mid.clone().sub(side).addScaledVector(n, w * 0.35), n, c0.clone().lerp(c1, 0.6)), m = vert(b, mid, n, c0.clone().lerp(c1, 0.3)), t = vert(b, tip, n, c1); b.I.push(a, m, l, m, t, l, a, r, m, m, r, t) }

let shapes: ReturnType<typeof make> | null = null
function make(low: boolean) {
  const rnd = rng(4711), hill: Part[] = [
    { bone: 0, a: [0, 1.22, -0.1], r: [1.42, 1.02, 1.9] }, { bone: 0, a: [0.12, 1.55, -0.5], r: [1.12, 0.92, 1.2], k: 0.5 }, { bone: 0, a: [-0.25, 1.5, 0.55], r: [0.95, 0.75, 0.9], k: 0.4 }, { bone: 0, a: [0, 0.98, -1.75], r: [0.62, 0.46, 0.5], k: 0.5 },
    ...HIP.flatMap(([x, y, z], i) => [{ bone: 2 + i * 2, a: [x, y + 0.05, z], b: [x * 1.03, KNEE, z], r: [0.5, 0.4], k: 0.32 }, { bone: 3 + i * 2, a: [x * 1.03, KNEE, z], b: [x * 1.03, 0.2, z + 0.03], r: [0.39, 0.4], k: 0.12 }, { bone: 3 + i * 2, a: [x * 1.03, 0.13, z + 0.07], r: [0.46, 0.14, 0.47], k: 0.14 }, ...[-0.24, 0, 0.24].map(q => ({ bone: 3 + i * 2, a: [x * 1.03 + q, 0.11, z + 0.47 - Math.abs(q) * 0.35], r: [0.12, 0.1, 0.12], k: 0.05 }))] as Part[]),
    { bone: 1, a: [0, 1.15, 1.35], b: [0, 1.2, 2.05], r: [0.72, 0.6], k: 0.45 },
    { bone: 1, a: [0, 1.24, 2.38], r: [0.84, 0.68, 0.7], k: 0.2 }, { bone: 1, a: [0, 0.98, 2.78], r: [0.6, 0.36, 0.42], k: 0.28 }, ...[1, -1].flatMap(s => [{ bone: 1, a: [s * 0.5, 0.98, 2.68], r: [0.3, 0.27, 0.3], k: 0.2 }, { bone: 1, a: [s * 0.18, 1.66, 2.78], b: [s * 0.62, 1.58, 2.6], r: [0.16, 0.12], k: 0.18 }] as Part[]), { bone: 1, a: [0, 1.16, 3.14], r: [0.15, 0.1, 0.1], k: 0.09 },
  ], f = new Field(hill), m = f.mesh(low ? 0.085 : 0.056), n = [0, 0, 0], cnt = m.position.length / 3, moss = new Float32Array(cnt), col = new Float32Array(cnt * 3), si = new Uint16Array(cnt * 4), sw = new Float32Array(cnt * 4), T = C('#fff')
  // which bone has hold of each point: by nearness, two at the most
  const byBone = new Map<number, Field>(); for (const p of hill) if (!byBone.has(p.bone)) byBone.set(p.bone, new Field(hill.filter(q => q.bone === p.bone).map(q => ({ ...q, k: 0.05 }))))
  for (let i = 0; i < cnt; i++) {
    const x = m.position[i * 3], y = m.position[i * 3 + 1], z = m.position[i * 3 + 2]; n[0] = m.normal[i * 3]; n[1] = m.normal[i * 3 + 1]; n[2] = m.normal[i * 3 + 2]
    const d = [...byBone].map(([b, g]) => [b, Math.max(0, g.at(x, y, z))] as const).sort((a, b) => a[1] - b[1]), k = d[0][0] === 1 || d[1][0] === 1 ? 0.3 : 0.13, w = 0.5 * cl(1 - (d[1][1] - d[0][1]) / k, 0, 1); si.set([d[0][0], d[1][0], 0, 0], i * 4); sw.set([1 - w, w, 0, 0], i * 4)
    const head = ss(1.7, 2.0, z), leg = ss(0.75, 0.5, y), face = head * ss(2.35, 2.62, z) * ss(1.72, 1.56, y)
    moss[i] = lerp(ss(0.5, 1.15, y + n[1] * 0.45) * 1.15, 0.12 + ss(-0.1, 0.75, n[1]) * 0.8, head) * (1 - leg) * (1 - face) + face * 0.02
    T.copy(STONE).lerp(PALE, 0.5 * face + 0.3 * leg); T.lerp(BLUSH, 0.75 * ss(0.24, 0.06, Math.hypot(Math.abs(x) - 0.6, (y - 1.02) * 1.25)) * ss(2.5, 2.7, z)); T.multiplyScalar(0.8 + 0.2 * ss(-0.6, 0.2, n[1])); col.set([T.r, T.g, T.b], i * 3)
  }
  const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.BufferAttribute(m.position, 3)); body.setAttribute('normal', new THREE.BufferAttribute(m.normal, 3)); body.setAttribute('color', new THREE.BufferAttribute(col, 3)); body.setAttribute('aMoss', new THREE.BufferAttribute(moss, 1)); body.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); body.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); body.setIndex(m.index)
  // the moss that stands up, sown over the green parts; over the brow it is long and hangs down like a fringe
  const area: number[] = []; let sum = 0; for (let t = 0; t < m.index.length; t += 3) { const [a, b, c] = [0, 1, 2].map(q => m.index[t + q] * 3); A.set(m.position[b] - m.position[a], m.position[b + 1] - m.position[a + 1], m.position[b + 2] - m.position[a + 2]); B.set(m.position[c] - m.position[a], m.position[c + 1] - m.position[a + 1], m.position[c + 2] - m.position[a + 2]); const g = moss[a / 3]; sum += A.cross(B).length() * (g > 0.55 ? 1 : 0); area.push(sum) }
  const sown: { bone: number; m: THREE.Matrix4; c: THREE.Color }[] = [], want = low ? 1500 : 3600
  for (let i = 0; i < want; i++) { const r = rnd() * sum; let a = 0, b = area.length - 1; while (a < b) { const q = (a + b) >> 1; if (area[q] < r) a = q + 1; else b = q } const v = m.index[a * 3] * 3, w = m.index[a * 3 + 1] * 3, u = m.index[a * 3 + 2] * 3, k0 = Math.sqrt(rnd()), k1 = rnd(), P = V(), N = V(); for (const [j, k] of [[v, 1 - k0], [w, k0 * (1 - k1)], [u, k0 * k1]]) { P.x += m.position[j] * k; P.y += m.position[j + 1] * k; P.z += m.position[j + 2] * k; N.x += m.normal[j] * k; N.y += m.normal[j + 1] * k; N.z += m.normal[j + 2] * k }
    N.normalize(); const brow = ss(1.5, 1.62, P.y) * ss(2.5, 2.75, P.z), dir = N.clone().addScaledVector(DOWN, 0.35 + 1.1 * brow).addScaledVector(V(0, 0, 1), 0.45 * brow).normalize(), s = (0.85 + rnd() * 0.65) * (1 + 0.5 * brow); Q.setFromUnitVectors(UP, dir).multiply(Q2.setFromAxisAngle(UP, rnd() * 6.3))
    sown.push({ bone: P.z > 1.75 ? 1 : 0, m: new THREE.Matrix4().compose(P.addScaledVector(N, -0.012), Q, S3.set(s, s * (0.8 + rnd() * 0.6), s)), c: C('#fff').lerp(LIGHT, rnd() * 0.4).multiplyScalar(0.7 + 0.6 * rnd()) }) }
  const tb = bag(); for (let k = 0; k < 6; k++) { const a = k * 2.4, l = 0.07 + 0.05 * ((k * 7) % 5) / 5, o = k ? 0.036 : 0, p = V(Math.cos(a) * o, 0, Math.sin(a) * o), out = V(Math.cos(a), 0, Math.sin(a)), w = V(-out.z, 0, out.x), n = out.clone().multiplyScalar(0.35).add(UP).normalize(), row = (t: number, wd: number, c: THREE.Color) => { const q = p.clone().addScaledVector(UP, l * (t - 0.22 * t * t)).addScaledVector(out, l * 0.5 * t * t); return [vert(tb, q.clone().addScaledVector(w, wd), n, c), vert(tb, q.addScaledVector(w, -wd), n, c)] }, r0 = row(0, 0.014, C('#456a20')), r1 = row(0.6, 0.0215, C('#7a9c30')), r2 = row(1, 0.0085, C('#b9cf58')); tb.I.push(r0[0], r0[1], r1[0], r0[1], r1[1], r1[0], r1[0], r1[1], r2[0]) }
  // ferns
  const fb = bag(); for (let k = 0; k < 8; k++) { const a = k * 0.785 + rnd() * 0.4, out = V(Math.cos(a), 0, Math.sin(a)), L = 0.5 + rnd() * 0.24, pts: THREE.Vector3[] = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(out.clone().multiplyScalar(L * (0.12 * t + 0.85 * t * t)).addScaledVector(UP, L * (1.15 * t - 0.95 * t * t))) }
    for (let i = 1; i < 11; i++) { const t = i / 10, d = pts[i].clone().sub(pts[i - 1]).normalize(), side = V().crossVectors(d, UP).normalize(), nn = V().crossVectors(side, d).normalize(), l = L * 0.34 * Math.sin(Math.min(1, t * 1.05 + 0.13) * Math.PI) ** 0.8 + 0.012; for (const s of [1, -1]) leaf(fb, pts[i], side.clone().multiplyScalar(s).addScaledVector(d, 0.45).normalize(), nn, l, L * 0.036, C('#4f8428'), C('#b4d250')); const w = side.clone().multiplyScalar(0.008), j = vert(fb, pts[i - 1].clone().add(w), nn, C('#5c6b2a')); vert(fb, pts[i - 1].clone().sub(w), nn, C('#5c6b2a')); vert(fb, pts[i], UP, C('#7c8f38')); fb.I.push(j, j + 1, j + 2) } }
  // a white wood star, for when it is awake
  const sb = bag(); for (let k = 0; k < 7; k++) { const a = k * Math.PI * 2 / 7; leaf(sb, V(0, 0.1, 0), V(Math.cos(a), 0.75, Math.sin(a)).normalize(), UP, 0.066, 0.02, C('#fff6e6'), C('#ffffff')) } for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.4; leaf(sb, V(0, 0.02, 0), V(Math.cos(a), 0.5, Math.sin(a)).normalize(), UP, 0.09, 0.022, C('#3c6a24'), C('#7fa83c')) }
  const star = join([[built(sb), (x, y, z) => y > 0.095 ? T.set('#fff8ea').lerp(C('#ffd7dc'), 0.35 * ss(0.04, 0.08, Math.hypot(x, z))) : T.set('#5d8a30')], [(() => { const g = ball(0.013, 1, 0.8, 1, 5); g.translate(0, 0.106, 0); return g })(), C('#f3b93c')], [tube([V(0, -0.02, 0), V(0.004, 0.05, 0), V(0, 0.1, 0)], 0.0035, 4, 4), C('#6f8f3a')]])
  const cap = new THREE.LatheGeometry([[0, 0.17], [0.05, 0.165], [0.085, 0.14], [0.1, 0.105], [0.088, 0.1], [0.05, 0.112], [0, 0.114]].map(v => new THREE.Vector2(v[0], v[1])), 16); cap.computeVertexNormals()
  const stool = join([[cap, (x, y, z) => y > 0.112 && Math.hypot(x, z) < 0.095 ? T.set('#c9713d').lerp(C('#e8b06a'), ss(0.03, 0.1, Math.hypot(x, z))) : T.set('#f3e3c4')], [tube([V(0, -0.03, 0), V(0.004, 0.05, 0), V(0, 0.125, 0)], t => 0.027 - 0.011 * t, 6, 8), C('#f0dfc0')]])
  // the young birch that has taken root
  const wood = [V(0, -0.1, 0), V(0.05, 0.4, 0.02), V(0, 0.85, 0.05), V(0.06, 1.3, 0.02), V(0.04, 1.7, 0)], lb = bag(), sticks: [THREE.BufferGeometry, THREE.Color][] = [[tube(wood, t => 0.052 * (1 - t * 0.8), 16, 8), C('#e6dcc8')]], bands: [THREE.BufferGeometry, THREE.Color][] = [0.2, 0.42, 0.66, 0.93].map((y, i) => { const g = ball(0.046 - y * 0.018, 1, 0.16, 1, 10); g.translate(0.03 + 0.02 * Math.sin(y * 5), y, 0.02); return [g, C(i & 1 ? '#4a4038' : '#6a5c50')] })
  for (let k = 0; k < 11; k++) { const y = 0.7 + k * 0.09, a = k * 2.4, d = V(Math.cos(a), 0.55, Math.sin(a)).normalize(), l = 0.52 - k * 0.028, s = V(0.03, y, 0.03), e = s.clone().addScaledVector(d, l); sticks.push([tube([s, s.clone().addScaledVector(d, l * 0.5), e], t => 0.013 * (1 - t * 0.7), 5, 5), C('#8a7a64')])
    for (let j = 0; j < (low ? 16 : 30); j++) { const t = 0.3 + 0.75 * rnd(), p = s.clone().addScaledVector(d, l * t).add(V((rnd() - 0.5) * 0.24, (rnd() - 0.5) * 0.2, (rnd() - 0.5) * 0.24)), q = V(rnd() - 0.5, -0.35 * rnd(), rnd() - 0.5).normalize(), o = p.clone().sub(V(0.03, 1.2, 0.03)).normalize(); leaf(lb, p, q, o, 0.125, 0.048, C('#6f9a2c'), C(rnd() < 0.18 ? '#e2c04a' : '#a9c24a')) } }
  const birch = join([...sticks, ...bands]), crown = built(lb)
  // face: eyes with lids of stone, a smile, the two curled fern shoots that stand on the crown
  const on = (x: number, y: number, out = 0) => { const h = f.ray([x, y, 4.2], [0, 0, -1], 3)!; return V(...h.p).addScaledVector(V(...h.n), out) }
  const mouth = join([[tube([-0.36, -0.3, -0.2, -0.08, 0, 0.08, 0.2, 0.3, 0.36].map(x => on(x, 0.9 + 0.62 * x * x + 0.02 * ss(0.3, 0.36, Math.abs(x)), 0.004)), t => 0.0165 * (0.35 + 0.75 * Math.sin(t * Math.PI)), low ? 16 : 28, 6), DARK], ...[1, -1].map(s => { const g = ball(0.024, 0.8, 1, 0.5, 8), p = on(s * 0.062, 1.17, 0.002); g.translate(p.x, p.y, p.z); return [g, DARK] as [THREE.BufferGeometry, THREE.Color] })])
  const eyeAt = [1, -1].map(s => on(s * 0.4, 1.33, -0.085)), er = 0.198, seg = low ? 18 : 28
  const eye = join([[ball(er, 1, 1.06, 0.92, seg), (x, y, z) => { const w = ss(0.02, -0.12, y) * ss(0.05, 0.14, z); return T.copy(DARK).lerp(C('#8a4a1e'), w * 0.8) }]]), glint = join([[(() => { const g = ball(0.054, 1, 1.15, 0.35, 12); g.translate(-0.058, 0.082, 0.16); return g })(), C('#ffffff')], [(() => { const g = ball(0.02, 1, 1, 0.4, 8); g.translate(0.06, -0.072, 0.166); return g })(), C('#ffe6c4')]])
  const lid = new THREE.SphereGeometry(er * 1.09, seg, 10, 0, Math.PI * 2, 0, Math.PI / 2); lid.scale(1, 1.06, 0.95); const rim = Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI; return V(Math.cos(a) * er * 1.09, -0.004, Math.sin(a) * er * 1.055) })
  const lids = join([[lid, (x, y) => T.copy(STONE).lerp(PALE, 0.4).multiplyScalar(0.86 - 0.12 * ss(0.05, 0, y))], [tube(rim, t => 0.0095 * (0.4 + 0.7 * Math.sin(t * Math.PI)), low ? 12 : 22, 6), C('#5a463a')]])
  const curl: THREE.Vector3[] = [V(0, -0.1, 0), V(0, 0.1, 0.01), V(0, 0.25, 0.02)]; for (let i = 0; i <= 22; i++) { const a = i / 22 * 9.6, r = 0.105 * (1 - i / 22 * 0.86); curl.push(V(0, 0.34 + Math.sin(a) * r, 0.02 + 0.105 - Math.cos(a) * r)) }
  const shoot = join([[tube(curl, t => 0.026 * (1 - t * 0.55), low ? 26 : 44, 6), (x, y) => T.set('#5f8a2c').lerp(C('#b5cc5c'), ss(0.1, 0.42, y))]])
  return { f, body, sown, tuft: built(tb), fern: built(fb), star, stool, birch, crown, mouth, eye, glint, lids, shoot, eyeAt }
}
export interface MossbackOptions { x: number; z: number; yaw?: number; /** how far from there it goes, 30 */ r?: number; size?: number }
interface Leg { foot: THREE.Vector3; from: THREE.Vector3; to: THREE.Vector3; t: number; phase: number }

export function createMossback(ctx: Ctx, o: MossbackOptions) {
  const low = ctx.quality === 'low', S = shapes ??= make(low), size = o.size ?? 1, R = rng(Math.round(o.x * 11 + o.z * 5) + 9), W = ctx.spaces.world, group = new THREE.Group(), home = o.r ?? 30; group.name = 'moss-back'
  const m = { x: o.x, z: o.z, y: heightAt(o.x, o.z), yaw: o.yaw ?? 0, up: 0, wake: 0, song: 0, v: 0, riding: false }
  // bones
  const bones = Array.from({ length: 10 }, () => new THREE.Bone()), at0 = [V(), V(...NECK), ...HIP.flatMap(([x, y, z]) => [V(x, y, z), V(x * 1.03, KNEE, z)])]; bones[0].add(bones[1]); for (let i = 0; i < 4; i++) { bones[0].add(bones[2 + i * 2]); bones[2 + i * 2].add(bones[3 + i * 2]) }
  bones.forEach((b, i) => b.position.copy(at0[i]).sub(b.parent instanceof THREE.Bone ? at0[bones.indexOf(b.parent)] : V()))
  const mats: THREE.Material[] = [], mat = <T extends THREE.Material>(x: T) => { mats.push(x); return x }, skin = mat(hide()), plant = mat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })), wet = mat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08 })), shine = mat(new THREE.MeshBasicMaterial({ vertexColors: true })), plain = mat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }))
  const hull = new THREE.SkinnedMesh(S.body, skin); hull.add(bones[0]); bones[0].updateMatrixWorld(true); hull.bind(new THREE.Skeleton(bones), new THREE.Matrix4()); hull.castShadow = hull.receiveShadow = true; hull.boundingSphere = new THREE.Sphere(V(0, 1, 0.3), 4.2); hull.boundingBox = new THREE.Box3(V(-2, -1, -3), V(2, 4, 4)); group.add(hull); group.scale.setScalar(size)
  const owned: THREE.InstancedMesh[] = [], many = (g: THREE.BufferGeometry, list: { m: THREE.Matrix4; c?: THREE.Color }[], bone: number, cast = false, mt: THREE.Material = plant) => { const x = new THREE.InstancedMesh(g, mt, Math.max(1, list.length)); x.count = list.length; M.makeTranslation(-at0[bone].x, -at0[bone].y, -at0[bone].z); const q = new THREE.Matrix4(); list.forEach((l, i) => { x.setMatrixAt(i, q.multiplyMatrices(M, l.m)); if (l.c) x.setColorAt(i, l.c) }); x.castShadow = cast; x.receiveShadow = true; x.computeBoundingSphere(); bones[bone].add(x); owned.push(x); return x }
  const carpet = [0, 1].map(b => { const l = S.sown.filter(t => t.bone === b); return { x: many(S.tuft, l, b), n: l.length } })
  const top = (x: number, z: number, s: number, lean = 0.5) => { const h = S.f.ray([x, 4, z], [0, -1, 0], 5); if (!h) return null; Q.setFromUnitVectors(UP, A.set(h.n[0] * lean, 1, h.n[2] * lean).normalize()).multiply(Q2.setFromAxisAngle(UP, R() * 6.3)); return { m: new THREE.Matrix4().compose(V(...h.p).addScaledVector(DOWN, 0.02), Q, V(s, s, s)), c: C('#fff').multiplyScalar(0.8 + 0.3 * R()) } }
  const some = (n: number, zed: () => number, s: () => number, lean?: number) => { const l: NonNullable<ReturnType<typeof top>>[] = []; for (let i = 0; i < n * 3 && l.length < n; i++) { const x = (R() - 0.5) * 2.1, z = zed(); if (Math.abs(x) < 0.42 && Math.abs(z - SEAT.z) < 0.45) continue; const t = top(x, z, s(), lean); if (t) l.push(t) } return l }
  many(S.fern, [top(-0.78, 0.62, 1.5), top(0.85, 0.4, 1.25), top(0.62, -1.15, 1.7), top(-0.95, -0.5, 1.15), top(-0.65, -1.5, 1.4), top(0.1, 1.15, 0.95), top(1.05, -0.45, 1.1)].filter(x => !!x), 0, true); many(S.stool, [...some(low ? 5 : 7, () => -0.6 - R() * 1.1, () => 1.1 + R() * 1)], 0, true, plain)
  const tree = top(-0.42, -0.85, 1, 0.25)!; many(S.birch, [tree], 0, true, plain); many(S.crown, [tree], 0, true)
  const starsAt = [...some(low ? 34 : 60, () => (R() - 0.55) * 3.1, () => 1.0 + R() * 0.6)], hats = Array.from({ length: 7 }, () => { const h = S.f.ray([(R() - 0.5) * 0.9, 4, 2.0 + R() * 0.6], [0, -1, 0], 5)!; Q.setFromUnitVectors(UP, A.set(h.n[0] * 0.6, 1, h.n[2] * 0.6).normalize()); return { m: new THREE.Matrix4().compose(V(...h.p).addScaledVector(DOWN, 0.02), Q, V(1, 1, 1).multiplyScalar(0.9 + R() * 0.5)) } }), stars = [many(S.star, starsAt, 0), many(S.star, hats, 1)], bed = stars.map(s => Array.from({ length: s.count }, (_, i) => { const q = new THREE.Matrix4(); s.getMatrixAt(i, q); return q }))
  const head = bones[1], put = (g: THREE.BufferGeometry, mt: THREE.Material, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(g, mt); e.position.set(x - NECK[0], y - NECK[1], z - NECK[2]); head.add(e); e.receiveShadow = true; return e }
  put(S.mouth, plain); const eyes = S.eyeAt.map((p, i) => { const e = put(S.eye, wet, p.x, p.y, p.z), g = put(S.glint, shine, p.x, p.y, p.z), l = put(S.lids, plain, p.x, p.y, p.z), b = put(S.lids, plain, p.x, p.y, p.z); for (const q of [e, g, l, b]) q.rotation.order = 'YXZ'; return { e, g, l, b, yaw: (i ? -1 : 1) * 0.3 } })
  const shoots = [1, -1].map(s => { const h = S.f.ray([s * 0.3, 4, 2.25], [0, -1, 0], 5)!, q = put(S.shoot, plain, h.p[0], h.p[1], h.p[2]); q.castShadow = true; q.scale.setScalar(1.15); return q })

  const legs: Leg[] = HIP.map((_, i) => ({ foot: V(), from: V(), to: V(), t: 1, phase: [0.25, 0.75, 0, 0.5][i] })), hipAt = (i: number, out: THREE.Vector3, ahead = 0) => { const [x, , z] = HIP[i], s = Math.sin(m.yaw), c = Math.cos(m.yaw), X = x * 1.03 * size, Z = z * size + ahead; return out.set(m.x + c * X + s * Z, 0, m.z - s * X + c * Z) }
  const plant0 = () => legs.forEach((l, i) => { hipAt(i, l.foot); l.foot.y = heightAt(l.foot.x, l.foot.z); l.t = 1 })
  plant0(); let t = R() * 20, phase = 0, linger = 0, pitch = 0, roll = 0, sway = 0, blink = 2, headYaw = 0, headPitch = 0, turn = 0, reply = 0, peek = 0, starK = -1, settled = true, tilt0 = 0, shootV = 0, camD = 0, notes: { t: number; pitch: number }[] = [], dead = false, obstacles: CircleCollider[] = [], look = 0
  const solid = [{ r: 1.42, z: 0.75 }, { r: 1.45, z: -0.85 }, { r: 0.85, z: 2.35 }].map(q => ({ c: { kind: 'circle', x: m.x, z: m.z, r: q.r * size, y0: -99, y1: 99 } as CircleCollider, z: q.z * size })), own = new Set<unknown>(solid.map(s => s.c)); for (const s of solid) W.colliders.add(s.c); W.scene.add(group)
  const headPos = V(), mid = V(), seat = V(), Pp = () => ctx.player.position, far = () => Math.hypot(Pp().x - headPos.x, Pp().z - headPos.z)
  const hum = () => { m.song = Math.min(16, m.song + 9); const base = [1, 1.122, 1.335, 1.498, 1.335][Math.floor(Math.random() * 5)]; [0, 4, 7, 4, 2].forEach((q, i) => notes.push({ t: i * 0.36, pitch: 0.92 * base * 2 ** (q / 12) })); reply = 2.3 }
  /** May it stand there? Its shoulders and its head want room. */
  const free = (x: number, z: number) => { if (Math.hypot(x - o.x, z - o.z) > home || waterAt(x, z) - heightAt(x, z) > 0.35) return false; return !obstacles.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 0.85 * size) }

  const use: Interactable = { space: 'world', position: headPos, radius: 9, turn: false, get priority() { return far() < 2.3 ? 1 : -1 }, prompt: () => m.riding || m.song > 9 ? null : m.wake < 0.3 && far() > 4.5 ? null : m.wake < 0.3 ? 'Hum to the hill' : 'Hum to it', interact: hum }
  const climb: Interactable = { space: 'world', position: mid, radius: 3, prompt: () => m.riding || m.up > 0.05 && m.up < 0.95 ? null : m.wake < 0.3 ? 'Climb the hill' : 'Climb on its back', interact: () => ride() }
  const seatAt = (p: THREE.Vector3) => p.copy(SEAT).applyMatrix4(bones[0].matrixWorld)
  function ride() {
    const P = ctx.player, from = P.position.clone(); let k = 0; m.riding = true; camD = ctx.cam.distance; ctx.cam.distance = Math.max(camD, 8.5); quiet.hides = () => true
    const c: Carry = { sit: true, air: true, off() { m.riding = false; bar(ctx, null); quiet.hides = null; ctx.cam.distance = camD }, at(dt, p) {
      seatAt(seat); k = Math.min(1, k + dt / 0.8); const e = ss(0, 1, k); p.lerpVectors(from, seat, e); p.y += Math.sin(e * Math.PI) * 0.7
      if (k >= 1 && !ctx.input.locked && !ctx.ui.openPanel) { if (ctx.input.pressed('jump')) { slide(); return m.yaw } if (ctx.input.pressed('interact') && m.song < 9) hum() }
      bar(ctx, [{ a: 'interact', label: m.song < 9 ? 'Hum' : 'It listens' }, { a: 'jump', label: 'Slide down' }]); return m.yaw } }
    P.carry(c)
  }
  function slide() { const P = ctx.player; for (const s of [1, -1, 0]) { const a = m.yaw + s * Math.PI / 2 + (s ? 0 : Math.PI), d = (s ? 2.15 : 3.3) * size; D.set(m.x + Math.sin(a) * d, 0, m.z + Math.cos(a) * d); if (waterAt(D.x, D.z) - heightAt(D.x, D.z) < 0.4 && !obstacles.some(c => Math.hypot(c.x - D.x, c.z - D.z) < c.r + 0.5) || !s) break } P.position.set(D.x, W.groundAt(D.x, D.z, Infinity), D.z); P.carry(null); ctx.audio.play('land', { at: P.position, volume: 0.35 }) }
  ctx.interactables.add(use); ctx.interactables.add(climb)

  function update(dt: number) {
    if (dead || dt <= 0) return; dt = Math.min(dt, 0.1); t += dt; const E1 = (r: number) => 1 - Math.exp(-dt * r), P = Pp(), here = ctx.space.id === 'world', dist = here ? far() : 99
    for (let i = notes.length; i--;) if ((notes[i].t -= dt) <= 0) { ctx.audio.play('talk', { at: P, pitch: notes[i].pitch, volume: 0.5 }); notes.splice(i, 1) }
    if (reply > 0 && (reply -= dt) <= 0) ctx.audio.play('talk', { at: headPos, pitch: 0.36, volume: 0.8 })
    // what it wants
    m.song = Math.max(0, m.song - dt); const listening = m.song > 0; linger = listening ? 5 : Math.max(0, linger - dt); m.wake += ((listening || linger > 0 ? 1 : 0) - m.wake) * E1(listening ? 1.4 : 0.45)
    const stand = listening && m.wake > 0.55 || linger > 0 && m.up > 0.5; m.up = cl(m.up + dt * (stand ? 1 / 3.4 : -1 / 4.2), 0, 1); if (m.up > 0.5) settled = false; else if (m.up === 0 && !settled) { settled = true; ctx.events.emit('moss-back-settled', { mossback: api, x: m.x, z: m.z }) }
    look -= dt; if (look < 0) { look = 0.7; obstacles = []; for (const c of W.colliders) if (c.kind === 'circle' && !own.has(c) && Math.hypot(c.x - m.x, c.z - m.z) < 7 && (c.y1 ?? 9e9) > m.y + 0.5 && (c.y0 ?? -9e9) < m.y + 2) obstacles.push(c) }
    // where it goes: to the singer, or where the rider looks
    let go = 0, want = 0; if (m.up > 0.97 && listening) { const err = wrap((m.riding ? ctx.cam.yaw + Math.PI : Math.atan2(P.x - m.x, P.z - m.z)) - m.yaw); want = cl(err * 0.9, -0.34, 0.34); if (Math.abs(err) < 0.04) want = 0; go = 0.62 * ss(1.25, 0.35, Math.abs(err)) * (m.riding ? 1 : ss(1.9, 3, dist)); const a = m.yaw; if (![1.6, 2.6, 3.4].every(d => free(m.x + Math.sin(a) * d * size, m.z + Math.cos(a) * d * size))) go = 0 }
    m.v += (go * size - m.v) * E1(1.6); if (m.v < 0.004) m.v = 0; turn += (want - turn) * E1(1.8); if (Math.abs(turn) < 0.002) turn = 0; m.yaw = wrap(m.yaw + turn * dt); m.x += Math.sin(m.yaw) * m.v * dt; m.z += Math.cos(m.yaw) * m.v * dt
    // four slow beats, one foot in the air at a time
    const T = 1.45, moving = m.v > 0.02 || Math.abs(turn) > 0.01; let owe = 0; legs.forEach((l, i) => { hipAt(i, A); owe = Math.max(owe, Math.hypot(A.x - l.foot.x, A.z - l.foot.z) * (l.t < 1 ? 0 : 1)) })
    if (moving || owe > 0.1 || legs.some(l => l.t < 1)) { const p0 = phase; phase = (phase + dt / T) % 1; legs.forEach((l, i) => {
      if (l.t >= 1) { const c = (l.phase - p0 + 1) % 1; if (c < dt / T + 1e-9) { hipAt(i, A, m.v * T * 0.42); const e = Math.hypot(A.x - l.foot.x, A.z - l.foot.z); if (e > 0.05) { l.t = 0; l.from.copy(l.foot) } } }
      if (l.t < 1) { l.t = Math.min(1, l.t + dt / (T * 0.23)); const left = (1 - l.t) * T * 0.23; hipAt(i, l.to, m.v * (left + T * 0.39)); l.to.y = heightAt(l.to.x, l.to.z); const e = ss(0, 1, l.t); l.foot.lerpVectors(l.from, l.to, e); l.foot.y += 0.2 * size * Math.sin(Math.PI * Math.min(1, l.t * 1.05)); if (l.t >= 1) { l.foot.copy(l.to); if (here && dist < 30) ctx.audio.play('step-dirt', { at: l.foot, pitch: 0.55, volume: 0.45 }) } } }) }
    // the hill itself
    const up = ss(0, 1, m.up), hs = legs.map((_, i) => { hipAt(i, A); return heightAt(A.x, A.z) }), y = (hs[0] + hs[1] + hs[2] + hs[3]) / 4; const first = m.y === 0; m.y = first ? y : m.y + (y - m.y) * E1(5)
    const lifted = legs.findIndex(l => l.t < 1), shift = lifted < 0 ? 0 : (HIP[lifted][0] > 0 ? 1 : -1) * Math.sin(legs[lifted].t * Math.PI); sway += (shift - sway) * E1(4); const listens = listening && m.v < 0.05 ? Math.sin(t * 1.9) * up : 0
    pitch += (-Math.atan2((hs[0] + hs[1] - hs[2] - hs[3]) / 2, 2.32 * size) * 0.85 - pitch) * E1(4); roll += (Math.atan2((hs[0] + hs[2] - hs[1] - hs[3]) / 2, 2 * size) * 0.7 - roll) * E1(4)
    const breath = Math.sin(t * lerp(0.75, 1.3, m.wake)), rise = Math.sin(Math.PI * up); group.position.set(m.x, m.y, m.z); group.rotation.y = m.yaw; const b = bones[0]
    b.position.set(-0.05 * sway * up, lerp(-0.78, -0.1, up) + breath * 0.012 + 0.02 * Math.abs(sway) * up, 0); b.rotation.set(pitch - 0.09 * rise, 0, roll + (0.026 * sway + 0.018 * listens) * up, 'YXZ'); const wide = 1 + breath * 0.007; b.scale.set(wide, 1 + breath * 0.012, wide); group.updateMatrixWorld(true)
    // legs: a hip, a knee, and the sole flat on the earth; lying down they are under it
    M.copy(b.matrixWorld).invert(); legs.forEach((l, i) => { A.copy(l.foot); A.y += SOLE * size - 0.66 * (1 - up) * size; A.applyMatrix4(M); const hip = at0[2 + i * 2], L0 = hip.y - KNEE, L1 = KNEE - SOLE; D.subVectors(A, hip); const d = cl(D.length(), 0.35, L0 + L1 - 0.004), a = Math.acos(cl((L0 * L0 + d * d - L1 * L1) / (2 * L0 * d), -1, 1)); D.normalize(); B.set(HIP[i][0] > 0 ? 0.35 : -0.35, 0, i < 2 ? 0.9 : 0.6); B.addScaledVector(D, -B.dot(D)).normalize(); D.multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)).normalize(); const u = bones[2 + i * 2], w = bones[3 + i * 2]; u.quaternion.setFromUnitVectors(DOWN, D); B.copy(D).multiplyScalar(L0).add(hip); D.subVectors(A, B).normalize(); Q.setFromUnitVectors(DOWN, D); w.quaternion.copy(u.quaternion).invert().multiply(Q) })
    // the head looks at whoever sings
    const attend = m.wake * (m.riding ? 0 : ss(12, 7, dist)); A.set(P.x, P.y + 0.75, P.z).applyMatrix4(M).sub(at0[1]); const ty = cl(Math.atan2(A.x, A.z), -0.62, 0.62) * (A.z > -0.5 ? 1 : 0.4) * attend + turn * 0.9, tp = lerp(0.02, -0.07 - cl(Math.atan2(A.y - 0.15, Math.hypot(A.x, A.z)) * attend, -0.32, 0.3) * 0.8, up * m.wake + (1 - up) * m.wake * 0.35); headYaw += (ty - headYaw) * E1(2.2); headPitch += (tp - headPitch) * E1(2.2)
    head.rotation.set(headPitch - 0.02 * breath * (1 - m.wake) + 0.03 * Math.abs(sway) * up, headYaw, 0.07 * listens - 0.02 * sway * up, 'YXZ')
    // eyes: shut in sleep, one of them opens a crack when somebody comes close; half shut with pleasure while it listens
    peek += ((m.wake < 0.2 && dist < 4 && dist > 0 && Math.sin(t * 0.5) > 0.1 ? 0.3 : 0) - peek) * E1(3); blink -= dt; if (blink < 0) blink = 2.5 + R() * 4; const bl = blink < 0.34 ? Math.sin(blink / 0.34 * Math.PI) : 0, joy = listening ? 0.38 * ss(0.7, 1, m.wake) : 0
    eyes.forEach((e, i) => { const open = cl(ss(0.1, 0.92, m.wake) + (i ? 0 : peek), 0, 1) * (1 - bl); A.set(P.x, P.y + 0.75, P.z).applyMatrix4(M); const gaze = attend * cl(Math.atan2(A.x, A.z) - headYaw, -0.3, 0.3); e.e.rotation.set(0, e.yaw * 0.7 + gaze, 0); e.g.rotation.copy(e.e.rotation); e.g.visible = open > 0.6; const slant = (i ? 1 : -1) * 0.1; e.l.rotation.set(lerp(0.5, -1.08, open), e.yaw, slant); e.b.rotation.set(lerp(0.5, 1.3, open) - joy, e.yaw, Math.PI + slant) })
    { const f = (m.v * 0.5 + headYaw - tilt0) * 6; shootV += (-f * 0.25 - shootV) * E1(5); tilt0 = headYaw; shoots.forEach((s, i) => s.rotation.set(lerp(0.75, -0.02, m.wake) + 0.05 * Math.sin(t * 1.7 + i) + 0.05 * Math.abs(sway), i ? 0.35 : -0.35, (i ? 1 : -1) * (0.22 + 0.2 * m.wake) + 0.06 * listens)) }
    if (Math.abs(m.wake - starK) > 0.004) { starK = m.wake; stars.forEach((s, j) => { bed[j].forEach((q, i) => { const k = ss(0, 0.5, m.wake * 1.5 - i / bed[j].length); s.setMatrixAt(i, M.copy(q).multiply(new THREE.Matrix4().makeScale(0.15 + 0.85 * k, 0.05 + 0.95 * k, 0.15 + 0.85 * k))) }); s.instanceMatrix.needsUpdate = true }) }
    { const q = ctx.cam.camera.position, k = lerp(1, 0.12, ss(16, 60, Math.hypot(q.x - m.x, q.z - m.z))); for (const x of carpet) x.x.count = Math.ceil(x.n * k) } // a hill far away needs less moss
    group.updateMatrixWorld(true); const s = Math.sin(m.yaw), c = Math.cos(m.yaw); for (const q of solid) { q.c.x = m.x + s * q.z; q.c.z = m.z + c * q.z; q.c.y1 = m.y + (q.z > 1.5 ? 1.2 + 0.7 * up : 1.7 + 0.75 * up) * size; q.c.y0 = m.y - 2 }
    headPos.set(m.x + s * 2.7 * size, m.y + 0.6, m.z + c * 2.7 * size); mid.set(m.x, m.y + 0.8, m.z)
    if (m.riding) seatAt(seat)
  }
  const ray = V(), eA = V()
  /** Is this spot in its shadow? Five looks at the light from about there. */
  function covers(p: { x: number; y: number; z: number }, wide = 0.3) {
    M.copy(bones[0].matrixWorld).invert(); ray.copy(day.keyDir).transformDirection(M); let n = 0
    for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { eA.set(p.x + a * wide, p.y + 0.02, p.z + b * wide).applyMatrix4(M); if ([[0, 1.32, -0.2, 1.42, 1.08, 1.95], [0, 1.24, 2.4, 0.84, 0.66, 0.78]].some(([x, y, z, rx, ry, rz]) => { const px = (eA.x - x) / rx, py = (eA.y - y) / ry, pz = (eA.z - z) / rz, dx = ray.x / rx, dy = ray.y / ry, dz = ray.z / rz, A2 = dx * dx + dy * dy + dz * dz, B2 = px * dx + py * dy + pz * dz, C2 = px * px + py * py + pz * pz - 1; return C2 < 0 || B2 < 0 && B2 * B2 >= A2 * C2 })) n++ } return n / 5
  }
  const api = { group, hum, update, covers, legs, bones, get x() { return m.x }, get z() { return m.z }, get y() { return m.y }, get yaw() { return m.yaw }, get up() { return m.up }, get wake() { return m.wake }, get speed() { return m.v }, get riding() { return m.riding }, get song() { return m.song }, head: headPos,
    dispose() { if (dead) return; if (m.riding) slide(); dead = true; ctx.interactables.delete(use); ctx.interactables.delete(climb); for (const s of solid) W.colliders.delete(s.c); W.scene.remove(group); for (const x of owned) x.dispose(); hull.skeleton.dispose(); for (const x of mats) x.dispose() } }
  update(1 / 30); return api
}
export type Mossback = ReturnType<typeof createMossback>
