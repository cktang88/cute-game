/**
 * Snow owlets, of Whitecap. White on white: sat on a branch or a drift with snow on their heads, all there is to see is two eyes.
 * Run, and the eyes shut, and then there is nothing at all. Go softly, or stand, and they open again and turn to follow you.
 * Say hello to one and it shakes off its snow and flies to the roost, where those who have been found sit in a row and lean.
 *
 *   const o = createOwlets(ctx, { seats: [{ x, z, y?, yaw? }], roost: [{ x, z, y?, yaw? }] })     y: the top of what they sit on
 *   event 'owlet-found' { owlets, owlet, found, of }
 */
import * as THREE from 'three'
import type { Ctx, Interactable } from '../../core/types.ts'
import { rng } from '../../world/layout.ts'
import { at, ball } from '../body.ts'
import type { Player } from '../player.ts'
import { Field, type Part } from '../sdf.ts'
import { sculpt } from './crabs.ts'
import { furry, NOISE } from './foxes.ts'
import { eyeBall, skin as damp } from './frogs.ts'

export interface Perch { x: number; z: number; /** height of the perch; the ground if left out */ y?: number; yaw?: number }
type Mode = 'hide' | 'shake' | 'fly' | 'roost'
export interface Owlet { mode: Mode; seat: Perch; x: number; y: number; z: number; yaw: number; t: number; seed: number; size: number; /** 1: eyes shut, not here */ shy: number; snow: number; look: number; nod: number; tilt: number; tiltTo: number; next: number; blink: number; wing: number; flap: number; from: THREE.Vector3; to: Perch | null; long: number; squash: number; squashV: number; joy: number; hop: number; lean: number; order: number; use: Interactable }
export interface OwletOptions { seats: Perch[]; roost: Perch[]; /** how many have been found already, for a saved game */ found?: number; fixed?: () => boolean; onFound?: (o: Owlet, found: number) => void }

const cl = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), C = (h: string) => new THREE.Color(h), ss = (a: number, b: number, x: number) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const DARK = C('#241a1c'), NECK = 0.15
let shapes: ReturnType<typeof make> | null = null
/** Masks: red how white, green flecks, blue the warm face. */
function make(low: boolean) {
  const q = low ? 1.55 : 1
  const body = furry([{ bone: 0, a: [0, 0.095, 0], r: [0.112, 0.1, 0.105] }, { bone: 0, a: [0, 0.155, 0.004], r: [0.102, 0.075, 0.094], k: 0.07 }, { bone: 0, a: [0, 0.07, -0.1], r: [0.045, 0.022, 0.04], k: 0.05 }], 0.0185 * q, (x, y, z) => [1, 0.8 * ss(0.03, -0.03, z) * ss(0.02, 0.06, y), 0.35 * ss(0.03, 0.09, z), 0.034])
  const skull: Part[] = [{ bone: 0, a: [0, 0.062, 0], r: [0.118, 0.096, 0.104] }, { bone: 0, a: [0, 0.03, 0.03], r: [0.112, 0.055, 0.075], k: 0.05 }, ...[1, -1].map(s => ({ bone: 0, a: [s * 0.05, 0.055, 0.068], r: [0.055, 0.056, 0.04], k: 0.03 }) as Part)]
  const ring = (x: number, y: number) => Math.min(Math.hypot(x - 0.049, y - 0.055), Math.hypot(x + 0.049, y - 0.055))
  const head = furry(skull, 0.0145 * q, (x, y, z) => { const f = ss(0.03, 0.06, z), d = ring(x, y), disc = ss(0.074, 0.058, d) * f, blush = 0.9 * ss(0.03, 0.012, Math.hypot(Math.abs(x) - 0.074, (y - 0.006) * 1.3)) * f, rim = ss(0.056, 0.066, d) * ss(0.082, 0.07, d) * f; return [1, Math.max(0.65 * rim * ss(-0.01, 0.06, y), 0.9 * ss(0.1, 0.14, y) * (1 - disc)), disc + blush, lerp(lerp(0.032, 0.012, disc), 0.002, ss(0.05, 0.041, d) * f)] })
  const face = new Field(skull), on = (x: number, y: number, out = 0.003) => { const h = face.ray([x * 1.2, y, 0.5], [-x * 0.2 / 0.4, 0, -1])!; return V(h.p[0] + h.n[0] * out, h.p[1] + h.n[1] * out, h.p[2] + h.n[2] * out) }
  const none: Part[] = [{ bone: 0, a: [0, 9, 0], r: [0.004, 0.004, 0.004] }], T = new THREE.Color(), b = on(0, 0.034, 0), HORN = C('#e2a24a'), TIP = C('#8c5a2c')
  // a small round beak
  const beak = new THREE.SphereGeometry(1, low ? 9 : 14, low ? 7 : 10); { const p = beak.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), w = 0.0125 * (y < 0 ? 1 - 0.62 * -y : 1); p.setXYZ(i, p.getX(i) * w, y * 0.0165, p.getZ(i) * 0.013 * (1 + 0.45 * (y < 0 ? -y : 0))) } beak.computeVertexNormals() }
  const trim = sculpt(none, 0.02, () => DARK, [[at(beak, b.x, b.y, b.z + 0.008), (_x: number, y: number) => T.copy(HORN).lerp(TIP, 0.7 * ss(0.03, 0.018, y)), 0.4]])
  // a wing: a mitten of down with three round fingers, along -y from the shoulder
  const wing = furry([{ bone: 0, a: [0, -0.012, 0], r: [0.02, 0.03, 0.04] }, { bone: 0, a: [0, -0.055, -0.006], r: [0.016, 0.045, 0.042], k: 0.03 }, ...[0.022, -0.004, -0.03].map((z, i) => ({ bone: 0, a: [0, -0.09 - 0.008 * i, z - 0.006], r: [0.01, 0.024, 0.014], k: 0.012 }) as Part)], 0.0125 * q, (_x, y) => [1, 0.9 * ss(-0.04, -0.09, y), 0, 0.017])
  const foot = sculpt(none, 0.02, () => DARK, [1, 0, -1].map(k => [at(ball(0.011, 0.85, 0.75, 1.7, low ? 7 : 10), k * 0.014, 0.006, 0.012 - Math.abs(k) * 0.004, 0, k * 0.4), C('#d9b48a'), 0.7]))
  const pat = (r: number, h: number, w: number) => { const g = new THREE.SphereGeometry(1, low ? 14 : 24, low ? 8 : 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), k = 1 + w * Math.sin(a * 3 + 0.7) + w * 0.6 * Math.sin(a * 5 + 2); p.setXYZ(i, x * r * k, (y > 0 ? y : y * 0.25) * h, z * r * k) } g.computeVertexNormals(); return g }
  return { body, head, trim, wing, foot, cap: pat(0.082, 0.04, 0.07), drift: pat(0.17, 0.055, 0.09), eye: eyeBall(low), eyeAt: on(0.049, 0.055, -0.021) }
}
const down = (time: { value: number }, layers: number) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }); m.onBeforeCompile = s => { s.uniforms.uTime = time
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLen, aHot; varying float vS, vHid; varying vec3 vO;').replace('#include <begin_vertex>', `vS = float(gl_InstanceID % ${layers}) / ${(layers - 1).toFixed(1)}; vHid = aHot; vO = position; vec3 transformed = position + normal * aLen * vS; transformed.y -= aLen * vS * vS * .22;`)
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vS, vHid; varying vec3 vO; uniform float uTime;\n' + NOISE)
    .replace('#include <color_fragment>', `
      float px = length(fwidth(vO)), hair = n3(vO * vec3(300., 230., 300.)), lock = n3(vO * 80.), h = hair * .55 + lock * .45, far = smoothstep(.0012, .004, px); float cut = mix(h, .5 + .1 * (ign(gl_FragCoord.xy) - .5), far); if (vS > .01 && cut < .16 + vS * .5) discard;
      float fleck = smoothstep(.56, .66, n3(vO * vec3(62., 95., 62.))) * vColor.g * (1. - vHid * .85); vec3 coat = mix(vec3(.93, .95, .985), vec3(.99, .925, .84), vColor.b * (1. - .35 * vHid)); coat = mix(coat, vec3(.99, .74, .66), smoothstep(1.02, 1.7, vColor.b) * .6); coat = mix(coat, vec3(.50, .49, .56), fleck * .75); diffuseColor.rgb = coat * mix(.7, 1.03, smoothstep(0., .8, vS)) * (.93 + .12 * lock);`)
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += coat * vec3(.84, .78, 1.) * (.13 + .16 * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.));') }
  m.customProgramCacheKey = () => 'owldown2' + layers; return m }

export function createOwlets(ctx: Ctx, o: OwletOptions) {
  const low = ctx.quality === 'low', LAY = low ? 8 : 15, S = shapes ??= make(low), n = o.seats.length, R = rng(Math.round(o.seats[0].x * 7 + o.seats[0].z * 3) + 5), group = new THREE.Group(), W = ctx.spaces.world, P = ctx.player as Player, T = ctx.uniforms.uTime; group.name = 'snow-owlets'
  const mats = { down: down(T, LAY), trim: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), eye: damp('eye'), snow: new THREE.MeshStandardMaterial({ color: '#eef3fb', roughness: 0.85, emissive: '#5f7396', emissiveIntensity: 0.12 }) }
  const inst = (g0: THREE.BufferGeometry, m: THREE.Material, c: number, cast = false) => { const g = g0.clone(); g.setAttribute('aHot', new THREE.InstancedBufferAttribute(new Float32Array(c), 1)); const i = new THREE.InstancedMesh(g, m, c); i.castShadow = cast; i.receiveShadow = true; i.frustumCulled = false; i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(i); return i }
  const M = { body: inst(S.body, mats.down, n * LAY), head: inst(S.head, mats.down, n * LAY), wing: inst(S.wing, mats.down, n * 2 * LAY), trim: inst(S.trim, mats.trim, n), foot: inst(S.foot, mats.trim, n * 2), eye: inst(S.eye, mats.eye, n * 2), cap: inst(S.cap, mats.snow, n), drift: inst(S.drift, mats.snow, n) }
  const sh = [S.body, S.head].map(g => { const i = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), n); i.castShadow = true; i.frustumCulled = false; group.add(i); return i })
  { const g = M.eye.geometry; for (const k of ['aSkin', 'aBack']) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * 6), 3)); for (const k of ['aK', 'aHeld']) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 1)) }
  const NP = 70, pg = new THREE.BufferGeometry(), dots = Array.from({ length: NP }, () => ({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, t: 0, d: 1, s: 0 })); let nd = 0; pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3)); pg.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(NP * 2), 2))
  const points = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uH: { value: 1 }, uL: { value: 1 } }, vertexShader: 'attribute vec2 aS; varying float vA; uniform float uH; void main(){ vA = aS.y; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = uH * aS.x * projectionMatrix[1][1] / gl_Position.w; }', fragmentShader: 'varying float vA; uniform float uL; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.93, .96, 1.) * uL, vA * smoothstep(1., .35, r)); }' })); points.frustumCulled = false; group.add(points)
  const puff = (x: number, y: number, z: number, v: number, up: number, k: number) => { while (k--) { const d = dots[nd++ % NP], a = R() * 6.283; d.x = x + Math.cos(a) * 0.07; d.y = y; d.z = z + Math.sin(a) * 0.07; d.vx = Math.cos(a) * v * R(); d.vz = Math.sin(a) * v * R(); d.vy = up * R(); d.t = d.d = 0.7 + 0.6 * R(); d.s = 0.02 + 0.035 * R() } }
  const top = (p: Perch) => p.y ?? W.groundAt(p.x, p.z, 1e9), mid = o.roost.reduce((a, r) => a.add(V(r.x, 0, r.z)), V(0, 0, 0)).divideScalar(Math.max(1, o.roost.length)), owlets: Owlet[] = []; let found = 0
  const A = V(0, 0, 0), s3 = V(0, 0, 0), Q = new THREE.Quaternion(), E = new THREE.Euler(), root = new THREE.Matrix4(), hd = new THREE.Matrix4(), m = new THREE.Matrix4()
  const hoot = (w: Owlet, volume = 0.4) => ctx.audio.play('talk', { at: A.set(w.x, w.y + 0.2, w.z), pitch: 0.95 + 0.25 * ((w.seed * 3.3) % 1), volume })
  const settle = (w: Owlet) => { const r = w.to!; w.mode = 'roost'; w.t = 0; w.x = r.x; w.z = r.z; w.y = top(r); w.yaw = r.yaw ?? w.yaw; w.snow = 0 }
  o.seats.forEach((seat, i) => { const y = top(seat), yaw = seat.yaw ?? R() * 6.283, g = W.groundAt(seat.x, seat.z, 1e9), w: Owlet = { mode: 'hide', seat, x: seat.x, y, z: seat.z, yaw, t: R() * 9, seed: R() * 40, size: 1 + 0.18 * R(), shy: 0, snow: 1, look: 0, nod: 0, tilt: 0, tiltTo: 0, next: 1 + R() * 3, blink: 1 + R() * 3, wing: 0, flap: 0, from: V(0, 0, 0), to: null, long: 1, squash: 0, squashV: 0, joy: 0, hop: 1, lean: 0, order: -1,
    use: { space: 'world', position: V(seat.x, Math.min(y, g + 0.3), seat.z), radius: 1.9, priority: 1, prompt: () => o.fixed?.() ? null : w.mode === 'hide' && w.shy < 0.5 ? 'Say hello, very quietly' : w.mode === 'roost' && w.joy <= 0 ? 'Stroke the owlet' : null, interact() {
      if (w.mode === 'hide' && w.shy < 0.5) { w.to = o.roost[found % o.roost.length]; w.order = found++; w.mode = 'shake'; w.t = 0; void P.act('wave' as Parameters<typeof P.act>[0]); hoot(w); ctx.events.emit('owlet-found', { owlets: api, owlet: w, found, of: n }); o.onFound?.(w, found) } else if (w.mode === 'roost') { w.joy = 2.2; void P.act('place', V(w.x, w.y + 0.2, w.z)); hoot(w, 0.3) } } } }
    owlets.push(w); ctx.interactables.add(w.use); if (i < (o.found ?? 0)) { w.to = o.roost[found % o.roost.length]; w.order = found++; settle(w); w.use.position.set(w.x, w.y, w.z) } })
  function update(dt: number) {
    if (ctx.space.id !== 'world') { group.visible = false; return } const cam = ctx.cam.camera.position; group.visible = owlets.some(w => Math.hypot(cam.x - w.x, cam.z - w.z) < 80); if (!group.visible) return
    dt = Math.min(dt, 0.05); const u = (points.material as THREE.ShaderMaterial).uniforms, h = ctx.clock.hour; u.uH.value = ctx.renderer.domElement.height; u.uL.value = lerp(0.42, 1.05, ss(5.5, 7.5, h) * ss(20, 18, h))
    owlets.forEach((w, i) => { think(w, dt); pose(w, i, dt) }); for (const x of Object.values(M)) { x.instanceMatrix.needsUpdate = true; x.geometry.attributes.aHot.needsUpdate = true } for (const x of sh) x.instanceMatrix.needsUpdate = true; for (const k of ['aSkin', 'aK']) M.eye.geometry.attributes[k].needsUpdate = true
    const p = pg.attributes.position as THREE.BufferAttribute, sz = pg.attributes.aS as THREE.BufferAttribute; dots.forEach((d, i) => { if (d.t > 0) { d.t -= dt; const k = Math.exp(-dt * 2.5); d.vx *= k; d.vz *= k; d.vy += (-0.7 - d.vy) * (1 - k); d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt } const k = Math.max(0, d.t / d.d); p.setXYZ(i, d.x, d.y, d.z); sz.setXY(i, k ? d.s : 0, Math.min(1, k * 2.5)) }); p.needsUpdate = sz.needsUpdate = true
  }
  function think(w: Owlet, dt: number) {
    w.t += dt; w.joy = Math.max(0, w.joy - dt); w.hop = Math.min(1, w.hop + dt / 0.36); const px = P.position.x - w.x, pz = P.position.z - w.z, pd = Math.hypot(px, pz) || 1e-3, pv = Math.hypot(P.velocity.x, P.velocity.z)
    if (w.mode === 'hide') { const loud = pv > 4.4 && pd < 15; w.shy = cl(w.shy + (loud ? 5 : -0.42) * dt, 0, 1); if (loud) w.shy = Math.max(w.shy, 0.5) }
    else if (w.mode === 'shake') { w.shy = 0; if (w.t > 0.25 && w.snow > 0) { w.snow = Math.max(0, w.snow - dt * 1.6); if (R() < 0.6) puff(w.x, w.y + 0.3, w.z, 0.9, 0.9, 1) } if (w.t > 1.7) { w.mode = 'fly'; w.t = 0; w.from.set(w.x, w.y, w.z); const to = w.to!; w.long = Math.max(1.1, Math.hypot(to.x - w.x, to.z - w.z, top(to) - w.y) / 5.2); puff(w.x, w.y + 0.05, w.z, 1.2, 0.5, 14); ctx.audio.play('rustle', { at: A.set(w.x, w.y, w.z), pitch: 1.6, volume: 0.4 }) } }
    else if (w.mode === 'fly') { const to = w.to!, k = cl(w.t / w.long, 0, 1), e = k * k * (3 - 2 * k), ty = top(to), arc = 0.9 + 0.09 * w.long * 5.2; w.x = lerp(w.from.x, to.x, e); w.z = lerp(w.from.z, to.z, e); w.y = lerp(w.from.y, ty, e) + Math.sin(k * Math.PI) ** 0.8 * arc; const a = Math.atan2(to.x - w.from.x, to.z - w.from.z), end = ss(0.86, 1, k); w.yaw += wrap(lerp(a, a + wrap((to.yaw ?? a) - a), end) - w.yaw) * (1 - Math.exp(-dt * 7)); if (k >= 1) { settle(w); w.squashV = -2.6; puff(w.x, w.y + 0.03, w.z, 0.8, 0.4, 7); w.use.position.set(w.x, Math.min(w.y, W.groundAt(w.x, w.z, 1e9) + 0.3), w.z)
      if (found === n && owlets.every(q => q.mode === 'roost')) owlets.forEach(q => { q.next = 0.6 + q.order * 0.22; q.joy = 0 }) } }
    // heads go over to one side, all of them owls
    if ((w.next -= dt) < 0) { const v = R(); w.next = 1.6 + R() * 3.4; w.tiltTo = v < 0.4 ? 0 : (R() < 0.5 ? -1 : 1) * (0.25 + 0.4 * R()); if (w.mode === 'roost') { if (v > 0.8) w.hop = 0; if (pd < 9 && R() < 0.3) hoot(w, 0.18) } }
  }
  const part = (i: THREE.InstancedMesh, k: number, x: THREE.Matrix4, hid: number) => { const a = i.geometry.attributes.aHot as THREE.InstancedBufferAttribute; for (let l = 0; l < LAY; l++) { i.setMatrixAt(k * LAY + l, x); a.setX(k * LAY + l, hid) } }
  function pose(w: Owlet, i: number, dt: number) {
    const ease = (k: number) => 1 - Math.exp(-dt * k), s = w.size, sk = w.mode === 'shake' ? ss(0.2, 0.4, w.t) * ss(1.25, 0.95, w.t) : 0, fly = w.mode === 'fly' ? 1 : 0, ready = w.mode === 'shake' ? ss(1.25, 1.6, w.t) : 0, wx = Math.sin(w.t * 36) * sk, hop = Math.sin(w.hop * Math.PI), shut0 = w.shy >= 0.5 ? 1 : 0
    w.squashV += (-w.squash * 170 - w.squashV * 10) * dt; w.squash = cl(w.squash + w.squashV * dt, -0.2, 0.2); const breath = Math.sin(w.t * 2.1 + w.seed), low1 = 0.16 * shut0 + 0.14 * ready, sy = (1 + w.squash) * (1 + 0.016 * breath) * (1 - low1) * (1 + 0.1 * fly), fat = 1 + 0.4 * low1 + 0.1 * sk - w.squash * 0.5, wob = fly * 0.05 * Math.sin(w.t * 20)
    // on the roost they lean upon whoever sits beside them
    w.lean += ((w.mode === 'roost' ? (w.order % 2 ? 0.1 : -0.1) : 0) - w.lean) * ease(2); root.compose(A.set(w.x, w.y + wob + hop * 0.07 * s, w.z), Q.setFromEuler(E.set(fly * 0.5 * ss(0, 0.15, w.t / w.long) * ss(1, 0.8, w.t / w.long), w.yaw, wx * 0.16 + w.lean + 0.03 * Math.sin(w.t * 0.7 + w.seed), 'YXZ')), s3.set(s * fat, s * sy, s * fat)); part(M.body, i, root, w.snow); sh[0].setMatrixAt(i, root)
    // ---- the head: turns much further than ours does
    const px = P.position.x - w.x, pz = P.position.z - w.z, pd = Math.hypot(px, pz), see = pd < 13 && !fly && !shut0, a = wrap(Math.atan2(px, pz) - w.yaw), back = Math.abs(a) > 2.3, idle = Math.sin(w.t * 0.35 + w.seed) > 0.72 && w.mode === 'roost'
    w.look += ((see && !back && !idle ? a : fly ? 0 : 0.9 * Math.sin(w.t * 0.4 + w.seed)) - w.look) * ease(shut0 ? 0 : 5.5); w.nod += ((see && !back ? -cl(Math.atan2(P.position.y + 0.55 - w.y - 0.25, Math.max(0.4, pd)), -0.6, 0.5) : fly ? -0.35 : 0) - w.nod) * ease(5); w.tilt += ((w.joy > 0 ? 0.35 * Math.sin(w.t * 5) : shut0 || fly ? 0 : w.tiltTo) - w.tilt) * ease(7)
    const bobx = w.mode !== 'hide' || !see ? 0 : 0.012 * Math.sin(w.t * 1.9 + w.seed); hd.compose(A.set(bobx, NECK - 0.012 * shut0 + 0.004 * breath, 0.008), Q.setFromEuler(E.set(w.nod, w.look, w.tilt + wx * 0.45, 'YXZ')), s3.setScalar(1)).premultiply(root); part(M.head, i, hd, w.snow); sh[1].setMatrixAt(i, hd); M.trim.setMatrixAt(i, hd)
    w.blink -= dt; if (w.blink < -0.2) w.blink = 1.8 + ((w.seed * 13 + w.t) % 3.2); const shut = Math.max(shut0, w.blink < 0 ? Math.sin(-w.blink / 0.2 * Math.PI) : 0, w.joy > 0 ? ss(0, 0.25, w.joy) : 0, sk, w.mode === 'shake' ? 0 : 0)
    for (const e of [0, 1]) { const g = e ? -1 : 1, p = S.eyeAt, k = i * 2 + e, t = M.eye.geometry.attributes; m.compose(A.set(g * p.x, p.y, p.z - 0.008 * shut), Q.setFromEuler(E.set(0, g * 0.2, 0, 'YXZ')), s3.set(1.02, 1.02, 0.92)).premultiply(hd); M.eye.setMatrixAt(k, m); (t.aK as THREE.InstancedBufferAttribute).setX(k, shut); (t.aSkin as THREE.InstancedBufferAttribute).setXYZ(k, 0.9, 0.87, 0.83)
      // ---- wings, tucked in; out for balance; and beating
      w.flap += (Math.max(fly, ready * 0.35, w.joy > 0 ? 0.12 : 0, hop * 0.4) - w.flap) * ease(12) * 0.5; const beat = Math.sin(w.t * 21) * 0.75 * fly, lift = 0.1 + w.flap * (1.45 + beat) + sk * 0.35, big = 1 + 0.75 * w.flap; m.compose(A.set(g * 0.094, 0.165, -0.004), Q.setFromEuler(E.set(0.1 * (1 - fly), 0, g * lift, 'YXZ')), s3.set(1, big, 1 + 0.35 * w.flap)).premultiply(root); part(M.wing, i * 2 + e, m, w.snow)
      m.compose(A.set(g * 0.042, fly ? 0.0 : 0.002, fly ? -0.02 : 0.062), Q.setFromEuler(E.set(fly * 1.0, g * 0.25, 0)), s3.setScalar(1 - 0.999 * w.snow)).premultiply(root); M.foot.setMatrixAt(k, m) }
    // ---- its snow
    m.compose(A.set(0.006, 0.152, -0.012), Q.setFromEuler(E.set(-0.1, w.seed, 0)), s3.setScalar(Math.max(1e-4, w.snow))).premultiply(hd); M.cap.setMatrixAt(i, m); const at0 = w.seat; m.compose(A.set(at0.x, top(at0) - 0.004, at0.z), Q.setFromEuler(E.set(0, w.seed, 0)), s3.set(s, s * lerp(0.45, 1, w.snow), s)); M.drift.setMatrixAt(i, m)
  }
  const api = { group, owlets, update, get found() { return found }, mid,
    dispose() { group.removeFromParent(); for (const w of owlets) ctx.interactables.delete(w.use); for (const x of Object.values(M)) { x.geometry.dispose(); x.dispose() } for (const x of sh) { (x.material as THREE.Material).dispose(); x.dispose() } for (const x of Object.values(mats)) x.dispose(); pg.dispose(); (points.material as THREE.Material).dispose() } }
  W.scene.add(group); return api
}
export type Owlets = ReturnType<typeof createOwlets>
