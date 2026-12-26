/** The feel kit: tweens, springs, particles, glints, contact timing and the pickup that flies to you. */
import * as THREE from 'three'
import type { Ctx, Sfx, System } from '../core/types.ts'
import { settings } from '../core/settings.ts'
import { buildItem } from './models.ts'
import { Sculpt, C, mix, hash1 } from './geo.ts'
import { plantMat } from './materials.ts'
export const ease = {
  out: (t: number) => 1 - (1 - t) ** 3, in: (t: number) => t * t * t, io: (t: number) => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2,
  back: (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2,
  /** settles at 1 with a couple of wobbles */ spring: (t: number) => t >= 1 ? 1 : 1 - Math.exp(-6.5 * t) * Math.cos(t * 15),
}
type Tw = { t: number; d: number; f: (k: number) => void; end?: () => void }
const tws = new Set<Tw>()
/** f gets 0..1 over d seconds of game time, after an optional delay. */
export function tween(d: number, f: (k: number) => void, end?: () => void, delay = 0) { const t = { t: -delay, d, f, end }; tws.add(t); return () => tws.delete(t) }
export const after = (s: number, f: () => void) => tween(s, () => {}, f)
let ctx: Ctx
const actions = { busy: 0 }
export const busy = () => ctx.time < actions.busy
/** Plays the body animation and calls f at its contact, or after `max` seconds if the animation is slow or missing. */
export function contact(kind: Parameters<Ctx['player']['act']>[0], p: THREE.Vector3, f: () => void, max = 0.42, min = 0.12) {
  let done = false, ready = false; const t0 = ctx.time; actions.busy = t0 + max + 0.06; const go = () => { if (!done) { done = true; f() } }
  ctx.player.act(kind, p).then(() => { ready = true }, () => { ready = true }); const stop = tween(max, () => { if (ready && ctx.time - t0 >= min) { stop(); go() } }, go)
}

// ---------------------------------------------------------------- particles
export type Puff = 'dust' | 'leaf' | 'spark' | 'drop' | 'petal' | 'ring'
const N = 700, P = new Float32Array(N * 3), V = new Float32Array(N * 3), K = new Float32Array(N * 4), CO = new Float32Array(N * 3), life = new Float32Array(N), max = new Float32Array(N), grav = new Float32Array(N), floor = new Float32Array(N), sz = new Float32Array(N); let head = 0, live = 0
const KIND: Record<Puff, number> = { dust: 0, leaf: 1, spark: 2, drop: 3, petal: 1, ring: 5 }
let pts: THREE.Points
const pointMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, fog: false, uniforms: { uH: { value: 720 }, uLight: { value: 1 } },
  vertexShader: `attribute vec4 aK; attribute vec3 aC; varying vec4 vK; varying vec3 vC; uniform float uH; void main(){ vK = aK; vC = aC; vec4 m = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * m; gl_PointSize = min(aK.y * uH * projectionMatrix[1][1] * 0.5 / max(-m.z, 0.2), 400.0); }`,
  fragmentShader: `varying vec4 vK; varying vec3 vC; uniform float uLight;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9,78.2)))*43758.5); }
  void main(){ vec2 p = gl_PointCoord*2.0-1.0; float a = 0.0; vec3 c = vC; float k = vK.x, an = vK.w, cs = cos(an), sn = sin(an); vec2 q = mat2(cs,-sn,sn,cs)*p; float lit = uLight;
    if (k < 0.5) { float r = length(p); float n = 0.5 + 0.5*sin(q.x*5.0 + 2.0*sin(q.y*4.0)); a = smoothstep(1.0,0.25,r + n*0.22) * 0.55; c *= 0.86 + 0.26*(-p.y); }
    else if (k < 1.5) { q.y *= 1.0 + 1.6*abs(sin(an*1.7)); q.y += q.x*q.x*0.3; float w = 0.42*(1.0-q.x*q.x); a = smoothstep(0.05,-0.03,abs(q.y)-w); c *= 0.8 + 0.4*step(q.y,0.0) ; }
    else if (k < 2.5) { float d = abs(q.x)*abs(q.y); float r = length(p); a = smoothstep(0.055,0.0,d)*smoothstep(1.0,0.1,r) + smoothstep(0.35,0.0,r); c *= 1.0 + 1.6*smoothstep(0.4,0.0,r); lit = 1.0; }
    else if (k < 3.5) { float r = length(p*vec2(1.5,1.0)); a = smoothstep(0.75,0.55,r)*0.85; c += 0.5*smoothstep(0.3,0.0,length(p-vec2(-0.15,-0.25))); }
    else { float r = length(p); a = smoothstep(0.09,0.0,abs(r-0.86)) ; lit = 1.0; }
    a *= vK.z; if (a < 0.01) discard; gl_FragColor = vec4(c*lit, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
})
const tc = new THREE.Color()
export interface BurstOpts { /** a push along x and z, metres a second */ vx?: number; vz?: number; n?: number; speed?: number; up?: number; size?: number; life?: number; spread?: number; gravity?: number; colors?: string[]; radius?: number }
export function burst(kind: Puff, p: THREE.Vector3, o: BurstOpts = {}) {
  const n = Math.round((o.n ?? 8) * (settings.reducedMotion ? 0.5 : 1)), cs = o.colors ?? ['#ffffff'], gy = ctx.space.groundAt(p.x, p.z, p.y) + 0.03
  for (let i = 0; i < n; i++) {
    const k = head; head = (head + 1) % N; if (life[k] <= 0) live++; const a = Math.random() * 6.283, s = (o.speed ?? 2) * (0.45 + Math.random() * 0.75), r = (o.radius ?? 0.12) * Math.sqrt(Math.random())
    P[k * 3] = p.x + Math.cos(a) * r; P[k * 3 + 1] = p.y + (Math.random() - 0.5) * r; P[k * 3 + 2] = p.z + Math.sin(a) * r; const sp = o.spread ?? 1
    V[k * 3] = Math.cos(a) * s * sp + (o.vx ?? 0); V[k * 3 + 1] = (o.up ?? 1.6) * (0.5 + Math.random() * 0.8); V[k * 3 + 2] = Math.sin(a) * s * sp + (o.vz ?? 0)
    life[k] = max[k] = (o.life ?? 0.6) * (0.7 + Math.random() * 0.6); sz[k] = (o.size ?? 0.14) * (0.65 + Math.random() * 0.7); grav[k] = o.gravity ?? (kind === 'spark' ? 1.5 : kind === 'dust' ? -0.2 : kind === 'leaf' || kind === 'petal' ? 2.2 : 9); floor[k] = gy
    tc.set(cs[(Math.random() * cs.length) | 0]); CO.set([tc.r, tc.g, tc.b], k * 3); K[k * 4] = KIND[kind]; K[k * 4 + 3] = Math.random() * 6.28
  }
  if (n) pts.geometry.attributes.aC.needsUpdate = true
}
/** An expanding flat ring facing the camera: a soft "yes". */
export function ringPop(p: THREE.Vector3, color: string, size = 1) { burst('ring', p, { n: 1, speed: 0, up: 0, radius: 0, size, life: 0.34, gravity: 0, colors: [color] }) }

// ---------------------------------------------------------------- solid chips: soil crumbs and stone shards
const CN = 72, chips: { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; w: THREE.Vector3; t: number; s: number; f: number }[] = []; let chipMesh: THREE.InstancedMesh, chipHead = 0, chipsLive = false
export function chipBurst(p: THREE.Vector3, color: string, o: { n?: number; speed?: number; up?: number; size?: number } = {}) {
  for (let i = 0; i < (o.n ?? 6); i++) { const c = chips[chipHead], a = Math.random() * 6.283, s = (o.speed ?? 2.4) * (0.4 + Math.random() * 0.7); c.p.copy(p); c.v.set(Math.cos(a) * s, (o.up ?? 3) * (0.6 + Math.random() * 0.6), Math.sin(a) * s); c.w.set(Math.random() * 14 - 7, Math.random() * 14 - 7, Math.random() * 14 - 7); c.t = 1.1 + Math.random() * 0.5; c.s = (o.size ?? 0.08) * (0.5 + Math.random()); c.f = ctx.space.groundAt(p.x, p.z, p.y); chipMesh.setColorAt(chipHead, tc.set(color).multiplyScalar(0.8 + Math.random() * 0.5)); chipHead = (chipHead + 1) % CN }
  chipMesh.instanceColor!.needsUpdate = true; chipsLive = true
}

// ---------------------------------------------------------------- pickups
export const chain = { n: 0, t: 0 }
/** After bread: until when (day * 24 + hour), and how often a run brings one more. Without it, every sixth. */
export const fed = { until: 0, every: 4 }
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]
export const note = (n: number) => 2 ** (SCALE[Math.min(SCALE.length - 1, n)] / 12)
const sound = (s: Sfx, at: THREE.Vector3, pitch = 1, volume = 1) => ctx.audio.play(s, { at, pitch, volume })
export { sound }
/** Into the bag, now: a note that climbs while the run lasts, and one extra for every sixth, or sooner after bread. */
/** What is yours but still in the air. It is saved with the game, so closing the page at that moment loses nothing: on loading, you simply have it. `id` may be 'petals'. Call the answer when it has arrived; `part` when some of it has. */
const owed = new Set<{ id: string; n: number }>()
export function owe(id: string, n = 1) { const t = { id, n }; owed.add(t); return (part = Infinity) => { t.n -= part; if (!(t.n > 0)) owed.delete(t) } }
export const oweSlice = (c: Ctx) => c.save.slice<[string, number][]>('owed', { save: () => [...owed].map(t => [t.id, t.n]), load: l => { owed.clear(); for (const [id, n] of l) if (id === 'petals') c.inventory.petals += n; else if (c.items.has(id)) c.inventory.add(id, n) } })
/** When a square of the garden was last worked: nothing else asks for the same key in the middle of it. */
export const hands = { worked: -99 }
export function take(id: string, count: number, p: THREE.Vector3, silent = false) {
  const def = ctx.items.get(id); chain.n = ctx.time < chain.t ? chain.n + 1 : 0; chain.t = ctx.time + 3.2
  const bonus = !/^(flour|bread)/.test(id) /* made, not picked */ && chain.n > 0 && chain.n % (fed.until > ctx.clock.day * 24 + ctx.clock.hour ? fed.every : 6) === 0 ? 1 : 0, n = count + bonus; ctx.inventory.add(id, n, p.clone()); ctx.events.emit('gather', { id, n })
  if (!silent) sound(def.category === 'gem' ? 'gem' : 'pick', p, note(chain.n), 0.85); burst('spark', p, { n: bonus ? 14 : 4, speed: 1.1, up: 0.8, size: 0.1, life: 0.35, colors: ['#fff6d8', def.color] })
  if (bonus) { ringPop(p, '#ffe08a', 1.5); ctx.ui.toast(`In the rhythm. One extra ${def.name.toLowerCase()}`, { icon: ctx.items.icon(id), kind: 'good' }) }
}
const chest = new THREE.Vector3(), q0 = new THREE.Vector3()
let carry = 0
/** The item pops out of `from`, hangs a moment, then arcs into the player. Chains raise the pitch; every sixth in a run brings one more. */
export function collect(id: string, from: THREE.Vector3, o: { n?: number; delay?: number; size?: number; up?: number; hang?: number; silent?: boolean; model?: THREE.Object3D; quiet?: boolean } = {}) {
  const m = o.model ?? buildItem(id, 1), S = o.size ?? 0.46, a0 = Math.random() * 6.28, out = 0.18 + Math.random() * 0.16, sx = Math.cos(a0) * out, sz2 = Math.sin(a0) * out, up = o.up ?? 0.75, hang = o.hang ?? 0.26, D = hang + 0.3, start = from.clone(), space = ctx.space, scene = space.scene
  m.visible = false; scene.add(m); carry++; const here = owe(id, o.n ?? 1)
  tween(D, k => {
    m.visible = true; const t = k * D; if (t < hang) { // pop: stretch up, squash at the top
      const h = t / hang, y = ease.out(h) * up; m.position.set(start.x + sx * h, start.y + y, start.z + sz2 * h); const st = 1 + 0.35 * Math.cos(h * Math.PI) * (1 - h * 0.4), s = S * ease.back(Math.min(1, h * 2.4)); m.scale.set(s / Math.sqrt(st), s * st, s / Math.sqrt(st)); m.rotation.set(0, a0 + h * 2.2, (1 - h) * 0.3)
    } else {
      const h = (t - hang) / 0.3, e = h * h * (2.2 - 1.2 * h); chest.copy(ctx.player.position); chest.y += 0.55; q0.set(start.x + sx, start.y + up, start.z + sz2)
      m.position.lerpVectors(q0, chest, e); m.position.y += Math.sin(h * Math.PI) * 0.28; const s = S * (1 - 0.72 * e); m.scale.set(s * 0.88, s * 1.2, s * 0.88); m.rotation.y = a0 + 2.2 + h * 5
    }
  }, () => {
    scene.remove(m); carry--; here(); take(id, o.n ?? 1, m.position, o.silent)
  }, o.delay ?? 0)
}
export const carrying = () => carry

// ---------------------------------------------------------------- glints: a slow wink on things worth walking to
const GN = 90, GP = new Float32Array(GN * 3), GC = new Float32Array(GN * 4); let glints: THREE.Points, gCount = 0
export const glint = {
  begin() { gCount = 0 }, add(x: number, y: number, z: number, seed: number, rare: number) { if (gCount < GN) { GP.set([x, y, z], gCount * 3); GC.set([seed, rare, 0, 0], gCount * 4); gCount++ } },
  end() { glints.geometry.setDrawRange(0, gCount); glints.geometry.attributes.position.needsUpdate = true; glints.geometry.attributes.aG.needsUpdate = true },
}
export const fxSystem: System = {
  name: 'gather-fx',
  setup(c) {
    ctx = c; oweSlice(c); const g = new THREE.BufferGeometry(), dyn = (a: Float32Array, n: number) => { const b = new THREE.BufferAttribute(a, n); b.setUsage(THREE.DynamicDrawUsage); return b }
    P.fill(-999); g.setAttribute('position', dyn(P, 3)); g.setAttribute('aK', dyn(K, 4)); g.setAttribute('aC', dyn(CO, 3)); pts = new THREE.Points(g, pointMat); pts.frustumCulled = false; pts.renderOrder = 5; pts.visible = false; c.spaces.world.scene.add(pts)
    const s = new Sculpt(1); s.ball(0.5, (_u, v, p) => mix(C('#c9c3ba'), C('#ffffff'), v * 0.6 + hash1(Math.round(p[0] * 9)) * 0.4), { nu: 7, nv: 5, f: (x, y, z) => 0.62 + 0.55 * hash1(Math.round(x * 3) * 7 + Math.round(y * 3) * 13 + Math.round(z * 3) * 29) }); chipMesh = new THREE.InstancedMesh(s.geometry(), plantMat, CN); chipMesh.frustumCulled = false; chipMesh.castShadow = true; chipMesh.count = CN; chipMesh.visible = false; c.spaces.world.scene.add(chipMesh)
    for (let i = 0; i < CN; i++) { chips.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(i, i * 2, 0), w: new THREE.Vector3(), t: 0, s: 0, f: 0 }); chipMesh.setColorAt(i, tc.set('#fff')) }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', dyn(GP, 3)); gg.setAttribute('aG', dyn(GC, 4)); glints = new THREE.Points(gg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: c.uniforms.uTime, uPlayer: c.uniforms.uPlayer, uH: pointMat.uniforms.uH },
      vertexShader: `attribute vec4 aG; uniform float uTime, uH; uniform vec4 uPlayer; varying float vA, vR; void main(){ float d = distance(position.xz, uPlayer.xz); float t = fract(uTime*0.27 + aG.x); float w = smoothstep(0.0,0.05,t)*smoothstep(0.17,0.06,t); vR = aG.y; vA = w * smoothstep(3.0,6.0,d) * smoothstep(40.0,24.0,d); vec4 m = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*m; gl_PointSize = vA < 0.01 ? 0.0 : (0.30 + 0.12*aG.y)*uH*projectionMatrix[1][1]*0.5/max(-m.z,0.5); }`,
      fragmentShader: `varying float vA, vR; void main(){ vec2 p = gl_PointCoord*2.0-1.0; float r = length(p); float a = smoothstep(0.05,0.0,abs(p.x)*abs(p.y))*smoothstep(1.0,0.0,r) + smoothstep(0.3,0.0,r)*0.8; gl_FragColor = vec4(mix(vec3(1.0,0.97,0.85), vec3(1.0,0.82,0.45), vR/3.0)*a*vA*1.3, 1.0); }`,
    })); glints.frustumCulled = false; glints.renderOrder = 6; c.spaces.world.scene.add(glints)
    c.events.on('space', () => { const s = c.space.scene; s.add(pts); s.add(chipMesh); glints.visible = c.space.id === 'world' })
  },
  update(c, dt) {
    for (const t of [...tws]) { t.t += dt; if (t.t < 0) continue; const k = Math.min(1, t.t / t.d); t.f(k); if (k >= 1 && tws.delete(t)) t.end?.() }
    pointMat.uniforms.uH.value = c.renderer.domElement.height; pointMat.uniforms.uLight.value = 1 - 0.72 * c.uniforms.uNight.value
    pts.visible = live > 0
    if (live) {
      live = 0; for (let i = 0; i < N; i++) { if (life[i] <= 0) continue; life[i] -= dt; const j = i * 3, q = i * 4; if (life[i] <= 0) { P[j + 1] = -999; K[q + 1] = 0; continue } live++
        const k = 1 - life[i] / max[i], kd = K[q], dr = kd === 1 ? 2.2 : kd === 0 ? 3 : 0.8, f = Math.exp(-dr * dt); V[j] *= f; V[j + 2] *= f; V[j + 1] = V[j + 1] * (kd === 1 ? f : 1) - grav[i] * dt; P[j] += V[j] * dt; P[j + 1] += V[j + 1] * dt; P[j + 2] += V[j + 2] * dt
        if (P[j + 1] < floor[i]) { P[j + 1] = floor[i]; V[j] *= 0.3; V[j + 2] *= 0.3; V[j + 1] = 0; if (kd === 3) life[i] = Math.min(life[i], 0.05) }
        K[q + 1] = sz[i] * (kd === 5 ? 0.35 + ease.out(k) : kd === 0 ? 0.6 + k * 1.3 : kd === 2 ? 1 - k * 0.6 : 1); K[q + 2] = kd === 5 ? 1 - k : Math.min(1, (1 - k) * 2.5); K[q + 3] += dt * (kd === 1 ? 4 : kd === 2 ? 2 : 0.4) }
      const a = pts.geometry.attributes; a.position.needsUpdate = true; a.aK.needsUpdate = true
    }
    if (chipsLive) { chipsLive = false; chipMesh.visible = true; for (let i = 0; i < CN; i++) { const h = chips[i]; if (h.t > 0) { chipsLive = true; h.t -= dt; h.v.y -= 13 * dt; h.p.addScaledVector(h.v, dt); if (h.p.y < h.f + h.s * 0.3) { h.p.y = h.f + h.s * 0.3; h.v.y *= -0.35; h.v.x *= 0.55; h.v.z *= 0.55; h.w.multiplyScalar(0.5) } h.r.x += h.w.x * dt; h.r.y += h.w.y * dt } const s = h.t > 0 ? h.s * Math.min(1, h.t * 4) : 0; M.compose(h.p, Q.setFromEuler(h.r), S1.setScalar(s)); chipMesh.setMatrixAt(i, M) } chipMesh.instanceMatrix.needsUpdate = true; if (!chipsLive) chipMesh.visible = false }
  },
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S1 = new THREE.Vector3()
