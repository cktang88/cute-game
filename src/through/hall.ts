/**
 * What there is in the hall: a pool under five dripping stones, a bench somebody left with a lantern beside it, and a piece of the Makers' wall with five hands cut into it.
 * One of the hands is the size of the hero's own. Whoever puts a paw in it hears what the drops have been trying to play all along.
 * And at the way in: petals from Blossom Walk, which the draught takes along.
 */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import * as A from '../explore/arch.ts'
import { Place, places, rgb, type P3 } from '../explore/kit.ts'
import { uber, poolMat } from '../explore/material.ts'
import { bench } from '../explore/places/home.ts'
import { pool } from '../explore/places/stone.ts'
import { found } from '../explore/state.ts'
import { tone } from '../explore/sound.ts'
import { plantGuest } from '../world/flora/api.ts'
import { indoorLamps } from '../world/lamps.ts'
import { heightAt } from '../world/layout.ts'
import { CRACK, DRIPS, HALL, POOL, YAW, air, along, floorAt, way, xz } from './way.ts'

/** u, v and the stone each drop falls from */
const FROM: [number, number, number][] = [0, 1, 2].map(i => [DRIPS[i][0], DRIPS[i][1], DRIPS[i][2] - DRIPS[i][4]] as [number, number, number]).concat([[249.1, 7.1, 18.6], [250.4, 5.6, 18.9]])
/** e minor without its half steps, low to high: what the five drops are tuned to */
const NOTE = [329.63, 392, 440, 587.33, 659.25]
/** which drop, and how many beats until the next */
const TUNE: [number, number][] = [[1, 1], [2, 1], [4, 2], [3, 1], [2, 1], [1, 2], [0, 1], [1, 1], [2, 2], [1, 1], [2, 1], [4, 1.5], [3, .5], [4, 3], [2, 1], [1, 1], [0, 3]]
const BEAT = .46, FIT = 2
const HANDS: { s: number; y: number; toes: number; long: number; w: number; say: string }[] = [
  { s: 1.35, y: 1.62, toes: 5, long: 1.5, w: .85, say: 'Five long fingers. There is room in it for both paws and lunch.' },
  { s: .8, y: 1.0, toes: 4, long: 1.05, w: .62, say: 'A narrow one, that never kept still for long. The edge is a little smudged.' },
  { s: 1, y: .92, toes: 4, long: .62, w: 1, say: '' },
  { s: 1.1, y: 1.38, toes: 3, long: 1.7, w: .34, say: 'Three toes, very long. Somebody stood on one leg to do this.' },
  { s: .42, y: .66, toes: 4, long: .7, w: .9, say: 'This one is hardly bigger than a hazelnut. It has been cut with the most care of all.' },
]
export function hall(ctx: Ctx) {
  const [ox, oz] = xz(HALL.u, HALL.v), p = new Place(ctx, 'through', ox, oz, 1071, 70, 60), b = p.b, L = (u: number, y: number, v: number): P3 => [HALL.v - v, y, u - HALL.u], F = (u: number, v: number) => floorAt(u, v)
  places.splice(places.indexOf(p), 1) /* seen or not by where one is, not by how far (below) */; b.push(0, 0, 0, YAW); p.w.push(0, 0, 0, YAW)
  const mat = (c: string, em = 0) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: em, roughness: .4 }), own = (g: THREE.BufferGeometry, m: THREE.Material, q: P3, ry = 0) => { const o = new THREE.Mesh(g, m); o.position.copy(p.world(...q)).sub(p.group.position); o.rotation.y = YAW + ry; p.group.add(o); return o }

  const before = new Set(ctx.interactables)
  // ---- the pool, and the drops
  { const q = L(POOL.u, 0, POOL.v); pool(p, q[0], POOL.y + .03, q[2], POOL.r + .28, '#2f7f80', .3, .2) }
  const drop = new THREE.InstancedMesh(new THREE.SphereGeometry(.032, 8, 6).scale(1, 1.5, 1), new THREE.MeshBasicMaterial({ color: '#cfeef2' }), 10), rings = new THREE.InstancedMesh(new THREE.RingGeometry(.93, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#a9dfe4', transparent: true, opacity: .4, depthWrite: false, blending: THREE.AdditiveBlending }), 12)
  for (const m of [drop, rings]) { m.frustumCulled = false; m.matrixAutoUpdate = true; for (let i = 0; i < m.count; i++) m.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); p.group.add(m) }
  const falling: { i: number; t: number; vol: number }[] = [], wet: { x: number; z: number; t: number; v: number }[] = [], spot = FROM.map(([u, v, y]) => { const w = p.world(...L(u, y, v)); return { x: w.x - ox, z: w.z - oz, y, far: Math.sqrt(2 * (y - POOL.y) / 9.8) } })
  /** The drop lands `after` seconds from now, whatever its way is. */
  const queue: { i: number; at: number; vol: number }[] = [], let_ = (i: number, after: number, vol: number) => queue.push({ i, at: ctx.time + Math.max(0, after - spot[i].far), vol })

  // ---- a bench somebody left, and a light beside it
  { const u = 256.1, v = -.7, f = F(u, v), ry = Math.atan2(-(POOL.v - v), POOL.u - u); b.push(...L(u, f, v), ry); bench(p, '#7c6a54', 1.5); p.last!.y0 = f - 1; p.last!.y1 = f + 1.2; p.seat(0, f * 0 + .5, .02, 0, 'Sit and listen'); b.pop() }
  const LU = 254.5, LV = -1.55, lf = F(LU, LV); b.push(...L(LU, lf - .12, LV), .4); b.use('stone', A.GREYSTONE[1], { moss: .2 }); b.box(.62, .56, .52, 0, .26, 0, .2, .02, 0, .06, .03); p.solid(0, 0, .4, lf - 1, lf + .6); const lamp = A.lantern(p, 0, .60, 0, .82, { power: 1.6, col: '#3a352c' }); lamp.always = true; lamp.c = rgb('#ffa646'); b.pop()
  const flame = own(new THREE.CylinderGeometry(.128, .098, .27, 6), new THREE.MeshBasicMaterial({ color: '#ffc46a' }), [HALL.v - LV, lf + .63, LU - HALL.u]); flame.position.y += 0
  const lit = () => found.has('tw-lamp')
  p.use(HALL.v - LV, lf + .7, LU - HALL.u, 1.7, () => lit() ? 'Put the lantern out' : 'Light the lantern', () => { if (lit()) { found.delete('tw-lamp'); ctx.audio.play('place') } else { found.add('tw-lamp'); ctx.audio.play('lamp'); if (!found.has('tw-lamp1')) { found.add('tw-lamp1'); ctx.ui.toast('There is oil in it. Whoever left it meant to come back, or meant you to.', { kind: 'info' }) } } })

  // ---- the wall
  const W0 = 249.2, W1 = 253.6, WM = (W0 + W1) / 2, wf = F(WM, -2.4); let face = -9
  for (let u = W0; u <= W1; u += .4) for (let y = .4; y < 2.5; y += .35) { let v = 1; while (v > -7 && air(u, wf + y, v) < 0) v -= .05; face = Math.max(face, v) }
  face = Math.min(face, -2.1) + .02; const rim: THREE.MeshStandardMaterial[] = [], at: P3[] = []
  b.push(...L(WM, wf - .25, face), -Math.PI / 2); { const w = W1 - W0; b.push(-w / 2, 0, 0); A.blocks(b, w, 2.75, { cols: ['#b7ab92', '#a99f8b', '#c0b397', '#a39b8c'], course: .52, len: 1.0, depth: .9, moss: .2, keep: (x, y) => y < 2.1 || Math.abs(x - w / 2) < w / 2 - .5 }); b.pop(); p.wall(0, -.45, w / 2, .47, 0, wf - 1, wf + 2.6)
    HANDS.forEach((h, i) => { const x = -1.66 + i * .83, y = .25 + h.y, R = .13 + .17 * h.s, ell = (cx: number, cy: number, rx: number, ry: number, a = 0) => Array.from({ length: 18 }, (_, k) => { const t = k / 18 * 6.2832, X = Math.cos(t) * rx, Y = Math.sin(t) * ry; return [cx + X * Math.cos(a) - Y * Math.sin(a), cy + X * Math.sin(a) + Y * Math.cos(a)] as [number, number] })
      b.push(x, y, .03, 0, Math.PI / 2); b.use('stone', '#cabfa5', { moss: .02, v: .03 }); b.lathe([[0, 0], [R + .09, 0], [R + .09, .03], [R + .05, .05], [R + .02, .04], [R, .022], [0, .022]].map(q => q as [number, number]), 0, 0, 0, 30); b.pop()
      // lathe turns about y: laid on its back it is a dish in the wall
      at.push([0, 0, 0]); const w0 = p.world(x, y, .06); at[i] = [w0.x, w0.y, w0.z]
      const mark = (grow: number, z: number, c: string) => { b.push(x, y - h.s * .05, z, 0, 0, 0, h.s); b.use('stone', c, { moss: 0, v: .02 }); b.prism(ell(0, -.03, .095 * h.w + grow, .085 + grow), .02); for (let k = 0; k < h.toes; k++) { const a = (k - (h.toes - 1) / 2) * (h.toes === 3 ? .6 : .5), r = .105 + .05 * h.long; b.prism(ell(-Math.sin(a) * r * (.75 + .4 * h.w), Math.cos(a) * r - .01, .028 + grow, .036 * h.long + grow, a), .02) } b.pop() }
      mark(.008, .078, '#efe5cd'); mark(0, .082, '#4f483f')
      const m = mat('#4fb6d8', 0); rim.push(m); const o = own(new THREE.TorusGeometry(R + .055, .014, 6, 48), m, [0, 0, 0]); o.position.set(w0.x - ox, w0.y, w0.z - oz); o.rotation.y = YAW - Math.PI / 2
    }) } b.pop()
  const glow = HANDS.map(() => 0), sky = p.lamp(HALL.v - face - .7, wf + 1.6, WM - HALL.u, '#5fc4e6', 2.2, 0, true); sky.on = 0
  let playing = -1, next = 0, idle = 2, last = -1, sung = 0
  HANDS.forEach((h, i) => { const q = at[i], l = p.use(0, 0, 0, i === FIT ? 1.75 : 1.5, () => playing >= 0 ? null : i === FIT ? 'Put your paw in the hand' : 'Try the hand', () => {
    glow[i] = 1; let_(i, .7, .5); void ctx.player.act('place', l.position)
    if (i !== FIT) { ctx.ui.toast(h.say, { kind: 'info' }); return }
    playing = 0; next = ctx.time + 1.5; if (!found.has('tw-hand')) { found.add('tw-hand'); ctx.ui.toast('It fits. It has been waiting quite a while, and says so in water.', { kind: 'good' }) }
  }); l.position.set(q[0], q[1], q[2]) })

  // ---- where the sun comes in things grow
  for (const [u, v, s, k] of [[254.9, 6.3, 1.7, 0], [255.8, 5.2, 1.3, 1], [253.9, 7.0, 1.5, 2], [255.4, 7.1, 1.8, 3], [252.3, 7.5, 1.1, 1], [253.4, 6.2, .9, 0], [256.5, 6.2, 1.5, 2], [247.3, 7.7, 1.0, 3], [254.4, 5.7, .8, 3], [256.4, 7.0, 1.4, 0], [251.5, 4.3, .6, 2]] as const) if (air(u, F(u, v) + .4, v) < -.05) { const [x, z] = xz(u, v); plantGuest(('fern' + k) as 'fern0', x, z, s, [.95, 1.05, .9], F(u, v) - .02) }
  const shaft = (() => { const g = new THREE.CylinderGeometry(.55, 1.25, 10.4, 20, 1, true), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uSun: ctx.uniforms.uSunColor, uNight: ctx.uniforms.uNight, uTime: ctx.uniforms.uTime }, vertexShader: 'varying vec2 vU; varying float vR; void main(){ vU = uv; vec4 p = modelViewMatrix * vec4(position, 1.); vR = abs(dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform vec3 uSun; uniform float uNight, uTime; varying vec2 vU; varying float vR; void main(){ float s = .75 + .25 * sin(vU.x * 44. + uTime * .13) * sin(vU.x * 19. - uTime * .09); gl_FragColor = vec4(uSun * vec3(.9, .95, .85) * pow(vR, 2.4) * s * smoothstep(0., .18, vU.y) * (.35 + .65 * vU.y) * .085 * (1. - .9 * uNight), 1.); }' })
    const o = own(g, m, [0, 0, 0]), top = p.world(...L(CRACK.u, 21, CRACK.v)), end = p.world(...L(CRACK.u - .22 * 10.3, 10.7, CRACK.v - .13 * 10.3)); o.position.copy(top).add(end).multiplyScalar(.5).sub(p.group.position); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.sub(end).normalize()); o.renderOrder = 6; return o })()

  // ---- petals: some lie where they have come to rest, some are on their way in
  const lie = 46, fly = 26, petals = new THREE.InstancedMesh((() => { const g = new THREE.CircleGeometry(.055, 7); g.scale(.72, 1, 1); g.rotateX(-Math.PI / 2); return g })(), new THREE.MeshLambertMaterial({ color: '#f2b6c6', side: THREE.DoubleSide }), lie + fly), D = new THREE.Object3D(), r = p.r, seed = Array.from({ length: fly }, () => [r(), r() - .5, r(), r()])
  petals.name = 'petals on the draught'; petals.frustumCulled = false; ctx.spaces.world.scene.add(petals)
  const low = (u: number, v: number) => { const [x, z] = xz(u, v); return u < 206 ? heightAt(x, z) : u < 212 ? Math.min(heightAt(x, z), floorAt(u, v)) : floorAt(u, v) }
  for (let i = 0; i < lie; i++) { const t = i / lie, u = i > lie - 6 ? 309 + r() * 6 : 205 + 34 * t * t + r() * 2, a = along(u), v = a[0] + (r() - .5) * 1.5 * a[2], [x, z] = xz(u, v); D.position.set(x, low(u, v) + .025, z); D.rotation.set((r() - .5) * .5, r() * 6, (r() - .5) * .5); D.scale.setScalar(.8 + r() * .5); D.updateMatrix(); petals.setMatrixAt(i, D.matrix) }

  for (const i of ctx.interactables) if (!before.has(i)) { const was = i.prompt; i.prompt = () => way.inside ? was() : null } // not for whoever walks over the top
  // everything stands inside the hill, so nothing of the usual finish (soil, damp feet, answers) is wanted
  p.attach(p.b.mesh(uber, false)); const water = p.w.mesh(poolMat, false); p.attach(water); ctx.spaces.world.scene.add(p.group)
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(); let lampK = lit() ? 1 : 0, mine = false
  return (dt: number) => {
    const P = ctx.player.position, u = way.u, near = way.inside && u > 226 && u < 282
    // lamps burn in here whatever the hour; others who switch them (moths, tuesday) are never in here at the same time
    if (way.inside && u > 216 && u < 306) { indoorLamps.on = 1; mine = true } else if (mine) { mine = false; indoorLamps.on = 0 }
    const e = ctx.cam.camera.position, q0 = (e.x - xz(208, 0)[0]) ** 2 + (e.z - xz(208, 0)[1]) ** 2, outer = q0 < 55 * 55 && u < 236; petals.visible = outer || u > 285 || !way.inside && Math.hypot(e.x - xz(312, 6)[0], e.z - xz(312, 6)[1]) < 40
    if (outer) { for (let i = 0; i < fly; i++) { const s = seed[i], a = (s[0] + ctx.time * (.045 + .02 * s[2])) % 1, pu = 188 + a * 42, k = Math.min(1, Math.max(0, (pu - 190) / 17)), c = along(pu), pv = (pu < 205 ? 0 : c[0]) + s[1] * 2 * ((1 - k) * 4.5 + k * c[2] * .6) + .25 * Math.sin(ctx.time * .8 + s[3] * 20), [x, z] = xz(pu, pv), hop = .18 + (.5 + .5 * Math.sin(a * 22 + s[3] * 9)) * (.35 + .8 * s[2]); D.position.set(x, low(pu, pv) + hop, z); D.rotation.set(ctx.time * (1 + s[2]) + s[3] * 6, s[0] * 9 + ctx.time * .7, ctx.time * 1.3); D.scale.setScalar(Math.min(1, a * 9, (1 - a) * 7)); D.updateMatrix(); petals.setMatrixAt(lie + i, D.matrix) } petals.instanceMatrix.needsUpdate = true }
    p.group.visible = way.inside && u > 222 && u < 285 || Math.hypot(e.x - ox, e.z - oz) < 24 && e.y < 24
    lampK += ((lit() ? 1 : 0) - lampK) * Math.min(1, dt * 5); lamp.on = lampK; flame.visible = lampK > .05; flame.scale.setScalar(.9 + .1 * lampK)
    if (!near) { queue.length = falling.length = 0; playing = -1; return }
    // by itself it drips, now one and now another, and nearly makes something of it
    const T = ctx.time; if (playing < 0 && (idle -= dt) <= 0) { let i = Math.floor(r() * 5); if (i === last) i = (i + 2) % 5; last = i; let_(i, 1.4, .2); idle = found.has('tw-hand') && r() < .4 ? .9 : 1.5 + r() * 2.2 }
    if (playing >= 0) { while (playing < TUNE.length && T > next - 1.6) { const [i, n] = TUNE[playing]; let_(i, next - T, .55); hum.push([next, i]); next += n * BEAT; playing++ } if (playing >= TUNE.length && T > next + .8) { playing = -1; idle = 4; sung = 1 } }
    while (hum.length && hum[0][0] <= T) glow[hum.shift()![1]] = 1
    for (let i = queue.length - 1; i >= 0; i--) if (queue[i].at <= T) { falling.push({ i: queue[i].i, t: T - queue[i].at, vol: queue[i].vol }); queue.splice(i, 1) }
    for (let i = falling.length - 1; i >= 0; i--) { const f = falling[i], s = spot[f.i]; f.t += dt; if (f.t >= s.far) { falling.splice(i, 1); wet.push({ x: s.x, z: s.z, t: 0, v: f.vol }); if (wet.length > 12) wet.shift(); const d = Math.hypot(P.x - ox - s.x, P.z - oz - s.z); tone(ctx, NOTE[f.i] * (f.vol > .4 ? 1 : 2), f.vol > .4 ? 2.6 : 1.6, f.vol * Math.max(.15, 1 - d / 24), 'glass') } }
    for (let i = 0; i < 10; i++) { const f = falling[i]; if (f) M.makeTranslation(spot[f.i].x, spot[f.i].y - 4.9 * f.t * f.t, spot[f.i].z); else M.makeScale(0, 0, 0); drop.setMatrixAt(i, M) } drop.instanceMatrix.needsUpdate = true
    for (let i = wet.length - 1; i >= 0; i--) { wet[i].t += dt; if (wet[i].t > 2) wet.splice(i, 1) }
    for (let i = 0; i < 12; i++) { const w = wet[i]; if (w) { const k = 1 - (1 - w.t / 2) ** 2; M.compose(V.set(w.x, POOL.y + .045 + i * .001, w.z), Q, S.setScalar((.1 + .8 * k) * (w.v > .4 ? 1.15 : .8) * (w.t > 1.8 ? 0 : 1))) } else M.makeScale(0, 0, 0); rings.setMatrixAt(i, M) } rings.instanceMatrix.needsUpdate = true
    let sum = 0; const rest = found.has('tw-hand') ? .22 : .0; glow.forEach((g, i) => { glow[i] = Math.max(0, g - dt * .8); const k = Math.max(rest, glow[i]); rim[i].color.setHex(0x3c5a62); rim[i].emissiveIntensity = k * 1.9; sum += k }); sky.on = Math.min(1, sum * .3); sung = Math.max(0, sung - dt)
  }
}
const hum: [number, number][] = []
