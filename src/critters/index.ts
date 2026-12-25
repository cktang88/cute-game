import * as THREE from 'three'
import type { Action, CameraApi, CritterLook, CritterRig, Ctx, InputApi, PlayerApi, System } from '../core/types.ts'
import { resolve } from '../core/space.ts'
// STUB: replaced by the critters stream (body, fur, animation, controller, camera, input).
export const DEFAULT_LOOK: CritterLook = { species: 'redpanda', base: '#c9622f', belly: '#3a2320', accent: '#f7ead6', eyes: '#3b2416', size: 1, fluff: 0.7 }
const KEYS: Record<string, Action> = { KeyW: 'forward', ArrowUp: 'forward', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'run', Space: 'jump', KeyE: 'interact', KeyF: 'secondary', KeyI: 'inventory', Tab: 'inventory', KeyM: 'map', KeyJ: 'journal', KeyR: 'rotate', Escape: 'cancel', KeyP: 'photo' }
const held = new Set<Action>(), fresh = new Set<Action>(), locks = new Set<object>()
export function createInput(_: Ctx): InputApi & { endFrame(): void } {
  const set = (a: Action, on: boolean) => { if (on) { if (!held.has(a)) fresh.add(a); held.add(a) } else held.delete(a) }
  addEventListener('keydown', e => { const a = KEYS[e.code]; if (a && !(e.target instanceof HTMLInputElement)) { set(a, true); if (e.code === 'Tab' || e.code === 'Space') e.preventDefault() } })
  addEventListener('keyup', e => { const a = KEYS[e.code]; if (a) set(a, false) }); addEventListener('blur', () => held.clear())
  return {
    get move() { const f = (a: Action) => held.has(a) ? 1 : 0; return { x: f('right') - f('left'), y: f('forward') - f('back') } },
    down: a => held.has(a), pressed: a => fresh.has(a), lock() { const k = {}; locks.add(k); return () => { locks.delete(k) } }, get locked() { return locks.size > 0 }, simulate: set, endFrame: () => fresh.clear(),
  }
}
export function createCamera(ctx: Ctx): CameraApi {
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 900), api: CameraApi = { camera, yaw: 0, pitch: 0.28, distance: 6, focus() {} }
  addEventListener('pointermove', e => { if (e.buttons && (e.target as HTMLElement).tagName === 'CANVAS') { api.yaw -= e.movementX * 0.005; api.pitch = Math.max(-0.2, Math.min(1.2, api.pitch + e.movementY * 0.004)) } })
  ctx.renderer.domElement.addEventListener('wheel', e => { api.distance = Math.max(2.5, Math.min(12, api.distance + e.deltaY * 0.005)) })
  return api
}
export function makeCritter(look: CritterLook): CritterRig {
  const root = new THREE.Group(), m = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.4, 8, 16), new THREE.MeshStandardMaterial({ color: look.base })); m.position.y = 0.52; root.add(m)
  return { root, height: 1.05, update() {}, async act() {}, mood() {}, talk() {}, lookAt() {}, setLook(l) { m.material.color.set(l.base) } }
}
export function createPlayer(ctx: Ctx): PlayerApi {
  const rig = makeCritter(DEFAULT_LOOK), position = rig.root.position, velocity = new THREE.Vector3()
  position.set(-8, 6, 76); ctx.spaces.world.scene.add(rig.root)
  return {
    position, velocity, yaw: Math.PI, object: rig.root, state: 'idle', look: DEFAULT_LOOK,
    teleport(x, z, yaw = 0) { position.set(x, ctx.space.groundAt(x, z), z); velocity.set(0, 0, 0); this.yaw = yaw; ctx.cam.yaw = yaw + Math.PI },
    async act() {}, sit() {}, setLook(l) { this.look = l; rig.setLook(l) },
  }
}
export const critterSystems: System[] = [{
  name: 'player',
  update(ctx, dt) {
    const p = ctx.player, m = ctx.input.locked ? { x: 0, y: 0 } : ctx.input.move, sp = ctx.input.down('run') ? 10 : 6, y = ctx.cam.yaw
    const dx = m.x * Math.cos(y) - m.y * Math.sin(y), dz = -m.x * Math.sin(y) - m.y * Math.cos(y), l = Math.hypot(dx, dz) || 1
    p.velocity.set(dx / l * sp, 0, dz / l * sp); p.position.addScaledVector(p.velocity, dt)
    if (m.x || m.y) p.yaw = Math.atan2(dx, dz)
    resolve(p.position, 0.35, ctx.space.colliders); ctx.space.clamp(p.position)
    p.position.y = ctx.space.groundAt(p.position.x, p.position.z, p.position.y); p.object.rotation.y = p.yaw
    const c = ctx.cam, t = p.position.clone().add(new THREE.Vector3(0, 1.1, 0)), cp = Math.cos(c.pitch)
    c.camera.position.set(t.x + Math.sin(c.yaw) * cp * c.distance, t.y + Math.sin(c.pitch) * c.distance, t.z + Math.cos(c.yaw) * cp * c.distance); c.camera.lookAt(t)
  },
}]
