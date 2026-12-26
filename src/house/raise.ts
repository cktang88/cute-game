/** A new room goes up while you watch: the view stands in a corner of the new room, walls rise, furniture lands, lamps come on, and you are given it back. */
import * as THREE from 'three'
import type { Ctx, System } from '../core/types.ts'
import { settings } from '../core/settings.ts'
import { uiIcon } from '../ui/icons.ts'
import { HU } from './mats.ts'
import { type Placed, furn, home, model, refresh, work } from './home.ts'
import { room, type RoomId } from './plan.ts'
import { state } from './light.ts'
import { ceilAt } from './shell.ts'
/** While `on`, the view belongs to the builders, and `at` is the middle of the new room. */
export const stage = { on: false, at: new THREE.Vector3(), begin: () => {}, /** the view the room was shown from, for whoever takes over */ end: (_yaw: number, _pitch: number, _d: number) => {} }
const OUT = 1.5, UP = 4.1, BACK = 1.3, ease = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
interface Gift { p: Placed; g: THREE.Group; at: number; landed: boolean }
let run: { ctx: Ctx; id: RoomId; t: number; gifts: Gift[]; lamps: Placed[]; lit: number; stop: number; skip: boolean; beat: number; yaw: number; d: number; un: () => void; card: HTMLElement | null; quick: boolean } | null = null
// ---------------------------------------------------------------- dust from the work
const N = 320, pos = new Float32Array(N * 3).fill(-99), vel = new Float32Array(N * 3), age = new Float32Array(N).fill(1), geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)).setAttribute('aT', new THREE.BufferAttribute(age, 1)); let slot = 0
const dust = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uL: { value: 1 } }, vertexShader: 'attribute float aT; varying float t; void main(){ t=aT; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=(160.+520.*aT)*projectionMatrix[1][1]/-m.z; }', fragmentShader: 'uniform float uL; varying float t; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(.93,.86,.74)*uL,pow(max(0.,1.-d),1.5)*.22*(1.-t)*smoothstep(0.,.08,t)); }' })); dust.frustumCulled = false; dust.renderOrder = 8; dust.visible = false
export const puff = (x: number, y: number, z: number, n: number, v: number) => { for (let i = 0; i < n * 2; i++) { const k = slot = (slot + 1) % N, a = Math.random() * 6.283; pos[k * 3] = x + (Math.random() - 0.5) * 0.5; pos[k * 3 + 1] = y + 0.05 + Math.random() * 0.25; pos[k * 3 + 2] = z + (Math.random() - 0.5) * 0.5; vel[k * 3] = Math.cos(a) * v; vel[k * 3 + 1] = 0.25 + Math.random() * 0.5; vel[k * 3 + 2] = Math.sin(a) * v; age[k] = 0 } }
// ---------------------------------------------------------------- the work
export function raise(ctx: Ctx, id: RoomId, gifts: Placed[]) {
  if (run) finish(); const r = room(id), quick = settings.reducedMotion, lamps = gifts.filter(p => furn(p).lamp && !p.off); stage.begin(); lamps.forEach(p => { p.off = true })
  const own = gifts.filter(p => !p.p), G: Gift[] = own.map((p, i) => { const g = model(p); g.traverse(o => { o.castShadow = true }); g.visible = false; home.scene.add(g); return { p, g, at: UP + 0.1 + i * 0.5, landed: false } }); gifts.forEach(p => home.lifted.add(p.u))
  // by night, and below ground, the builders bring lanterns: one to a corner
  if (state.day < 0.5 || state.golden > 0.4 && id !== 'conservatory' || id === 'cellar') for (const [kx, kz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const p: Placed = { u: -1 - work.length, id: 'storm-lantern', room: id, x: r.x0 + 0.45 + kx * (r.x1 - r.x0 - 0.9), y: 0, z: r.z0 + 0.45 + kz * (r.z1 - r.z0 - 0.9), r: kx + kz * 2 }, g = model(p); work.push(p); home.scene.add(g); crew.push(g) }
  home.dirty.add(id); home.relight = true; refresh(true)
  const lit = UP + 0.55 + own.length * 0.5, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2; stage.on = true; stage.at.set(cx, 0, cz); HU.uRise.value.set(r.x0 - 0.15, r.z0 - 0.15, r.x1 + 0.15, r.z1 + 0.15); HU.uRiseY.value = -1; home.scene.add(dust); dust.visible = true
  // seen from the garden side, so the rest of the house stands behind it
  const yaw = r.zone === 'main' ? Math.atan2(cx, cz - 1.5) + (id === 'conservatory' ? -0.75 : 0.3) : 0.5; run = { ctx, id, t: quick ? lit - 0.01 : id === 'cafe' ? UP - 0.5 : 0, gifts: G, lamps, lit, stop: lit + (quick ? 2.6 : 3.4), skip: false, beat: OUT, yaw, d: Math.max(r.x1 - r.x0, r.z1 - r.z0) * 1.3 + 2.4, un: ctx.input.lock('raise'), card: null, quick }; document.documentElement.classList.add('house-raising'); document.exitPointerLock?.()
}
const crew: THREE.Object3D[] = [], leave = () => { if (!work.length) return; work.length = 0; crew.splice(0).forEach(g => home.scene.remove(g)); home.relight = true }
const land = (q: Gift) => { q.landed = true; q.g.visible = true; const f = furn(q.p), w = Math.max(f.size[0], f.size[2]) / 2; run!.ctx.audio.play('place', { pitch: 1.2 - Math.min(0.5, f.size[0] * 0.2) }); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; puff(q.p.x + Math.cos(a) * w, q.p.y, q.p.z + Math.sin(a) * w, 1, 0.5) } }
const settle = () => { const R = run!; if (!R.gifts.length && !R.lamps.length) return; for (const q of R.gifts) home.scene.remove(q.g); R.gifts = []; for (const p of R.lamps) p.off = undefined; R.lamps = []; for (const p of home.items) if (p.room === R.id) home.lifted.delete(p.u); home.dirty.add(R.id); home.relight = true; refresh(true) }
function show() { const R = run!, r = room(R.id), e = document.createElement('div'); e.className = 'house-raised'; e.setAttribute('role', 'status'); e.innerHTML = `<small>${uiIcon('home')}${R.id === 'cafe' ? 'All yours' : 'New room'}</small><h2>${r.name}</h2><p>${r.blurb}</p>`; R.ctx.ui.root.append(e); R.card = e; R.ctx.audio.play('discover') }
/** Straight to the end, if there is anything going on. */
export const endRaise = () => { if (run) finish() }
/** The dark blink between two places. */
const CUT = 0.4; let veiled = false; const veil = (on: boolean) => { if (on === veiled) return; veiled = on; document.getElementById('fade')?.classList.toggle('on', on) }
function finish() { const R = run!; veil(false); leave(); settle(); HU.uRiseY.value = 1e3; stage.on = false; run = null; dust.visible = false; home.scene.remove(dust); R.card?.remove(); document.documentElement.classList.remove('house-raising'); R.un(); home.rev++; R.ctx.save.write() }
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), L = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0), PITCH = 0.8
export const raiseSystem: System = {
  name: 'house-raise',
  setup(ctx) { const skip = (e: Event) => { if (!run) return; if (e instanceof KeyboardEvent) { if (e.repeat || !['Escape', 'Space', 'Enter', 'KeyE'].includes(e.code)) return; e.stopImmediatePropagation() } if (run.t > 0.6) run.skip = true }; addEventListener('keydown', skip, true); addEventListener('pointerdown', skip, true); ctx.events.on('space', () => { if (run) finish() }) },
  update(ctx, dt) {
    const R = run; if (!R) return; if (ctx.space.id !== 'house') { finish(); return }
    // a click moves on: first to the finished room, then back to the game
    if (R.skip) { R.skip = false; if (R.t < R.lit) R.t = R.lit; else if (R.t < R.stop) R.t = R.stop } else R.t += Math.min(dt, 0.1); const t = R.t, r = room(R.id)
    HU.uRiseY.value = R.id === 'cafe' ? 1e3 : t < OUT ? -1 + ease((t - 0.7) / (OUT - 0.7)) : t < UP ? ease((t - OUT) / (UP - OUT)) * (r.h + 1.2) : 1e3
    if (t < UP && t > R.beat) { R.beat += 0.31; const k = Math.random() * 4 | 0, u = Math.random(), x = k < 2 ? r.x0 + u * (r.x1 - r.x0) : k === 2 ? r.x0 : r.x1, z = k > 1 ? r.z0 + u * (r.z1 - r.z0) : k ? r.z0 : r.z1; ctx.audio.play('craft', { pitch: 0.8 + 0.45 * (t - OUT) / (UP - OUT), volume: 0.7 }); puff(x, Math.min(HU.uRiseY.value, r.h), z, 7, 0.7) }
    for (const q of R.gifts) { const s = t - q.at; if (s < 0) continue; q.g.visible = true; const fall = Math.max(0, 1.1 * (1 - (s / 0.26) ** 2)); if (!fall && !q.landed) land(q); const b = s < 0.26 ? 0 : Math.exp(-(s - 0.26) * 6) * Math.cos((s - 0.26) * 19) * 0.07, k = furn(q.p).k ?? 1; q.g.position.y = q.p.y + fall; q.g.scale.set(k * (1 + b * 0.6), k * (1 - b), k * (1 + b * 0.6)) }
    if (t >= R.lit) settle(); if (t >= R.lit && !R.card) show(); if (t >= R.stop && R.card && !R.card.classList.contains('out')) { R.card.classList.add('out'); stage.end(R.yaw + 0.16, PITCH, R.d) }
    // the lamps come up warm, then settle to the hour
    if (t >= R.lit) { const k = ease((t - R.lit) / 0.5) * (1 - ease((t - R.stop) / BACK)); HU.uLampK.value += Math.max(0, 1.5 - HU.uLampK.value) * k }
    dust.material.uniforms.uL.value = 0.35 + 0.65 * (1 - ctx.clock.night); for (let i = 0; i < N; i++) if (age[i] < 1) { age[i] = Math.min(1, age[i] + dt / 1.3); for (let k = 0; k < 3; k++) pos[i * 3 + k] += vel[i * 3 + k] * dt; vel[i * 3] *= 1 - dt * 1.8; vel[i * 3 + 2] *= 1 - dt * 1.8 } geo.attributes.position.needsUpdate = geo.attributes.aT.needsUpdate = true
    // there and back again behind a blink, never through a wall
    veil(t < CUT || t > R.stop && t < R.stop + CUT)
    const w = t > CUT && t < R.stop + CUT ? 1 : 0, C = ctx.cam.camera, yaw = settings.calmCamera || settings.reducedMotion ? R.yaw : R.yaw - 0.16 + 0.32 * ease(t / R.stop), cp = Math.cos(PITCH); P.set(Math.max(r.x0 + 0.4, Math.min(r.x1 - 0.4, stage.at.x + Math.sin(yaw) * cp * R.d)), Math.min(r.ceil === 'open' ? 3.2 : 9, 0.7 + Math.sin(PITCH) * R.d), Math.max(r.z0 + 0.4, Math.min(r.z1 - 0.4, stage.at.z + Math.cos(yaw) * cp * R.d))); if (r.ceil !== 'open') P.y = Math.min(P.y, ceilAt(r, P.z, P.x) - 0.6); L.set(stage.at.x, 0.7, stage.at.z); Q.setFromRotationMatrix(M4.lookAt(P, L, UPV)); C.position.lerp(P, w); C.quaternion.slerp(Q, w); C.fov += (62 - C.fov) * w; C.updateProjectionMatrix(); C.updateMatrixWorld()
    if (t >= R.stop + CUT + 0.05) finish()
  },
}
