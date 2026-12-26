/** The one at Snow Cross that somebody left half done: two balls and two arms, the head lying a little way off, and a carrot in the snow. It is how one learns it. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { hamletTest, MAN } from '../world/wide/hamlet.ts'
import { drawnHeight, wideReady } from '../world/wide/ground.ts'
import { Rolling } from './ball.ts'
import { newMan, snow } from './men.ts'
import { Body, gain, type Lump, type Man, type Op } from './shape.ts'
import { thing } from './things.ts'

const q = new THREE.Quaternion(), v = new THREE.Vector3(), front = -2.6, CARROT = { x: MAN.x - 1.15, z: MAN.z - 1.1 }
/** A ball as if somebody had rolled it to that size. */
export function rolled(r: number, s: number, x: number, y: number, z: number) { const b = new Rolling({ r: 0.09, s }, 6); for (let d = 0; b.r < r && d < 60; d += 0.05) { const a = Math.sin(d * 0.9 + s) * 2 + d * 0.3; b.q.premultiply(q.setFromAxisAngle(v.set(Math.cos(a), 0, -Math.sin(a)), 0.05 / b.r)); b.r = gain(b.w, b.r, 0.05, b.down(), 1) } const o = b.ball(x, y, z); b.free(); return o }
/** Puts something on ball i, `a` round from the front, `up` from its middle. */
export function on(m: Man, i: number, t: Lump | 'thing', id: string, a: number, up: number, yaw = m.yaw, k = 1): Op { const B = new Body(m), b = m.balls[i], w = yaw + a, n = [Math.sin(w) * Math.cos(up), Math.sin(up), Math.cos(w) * Math.cos(up)], p = B.onto([b.x + n[0] * b.r, b.y + n[1] * b.r, b.z + n[2] * b.r], n), o: Op = { t, id, x: p[0], y: p[1], z: p[2], n, a: id.startsWith('scarf') ? w : 0, k }; m.ops.push(o); return o }
let mesh: THREE.Object3D | null = null, done = false
export const first = { get man() { return snow.list.find(m => m.id === snow.first) }, get open() { const m = this.man; return !!m && m.balls.length < 3 } }
export function firstTick(ctx: Ctx) {
  if (!wideReady()) return
  if (!snow.first && !done) { done = true; const had = hamletTest.S.man, m = newMan(MAN.x, MAN.z, [rolled(0.47, 3, 0, 0.40, 0), rolled(0.34, 8, 0.02, 1.07, 0.01)]); m.yaw = front; snow.first = m.id
    if (had > 0) m.balls.push(rolled(0.25, 5, 0, 1.57, 0)); else { const h = newMan(MAN.x - 1.7, MAN.z - 0.5, [rolled(0.25, 5, 0, 0.21, 0)]); h.stay = 1 }
    on(m, 1, 'thing', 'twig', 1.45, 0.3); on(m, 1, 'thing', 'twig', -1.5, 0.42); for (const u of [0.42, 0.02, -0.4]) on(m, 1, 'thing', 'coal', 0.03 * (u > 0.1 ? 1 : -1), u)
    if (had > 1) { on(m, 2, 'thing', 'coal', -0.33, 0.22); on(m, 2, 'thing', 'coal', 0.33, 0.22); for (const a of [-0.4, -0.2, 0, 0.2, 0.4]) on(m, 2, 'thing', 'pebble', a, -0.4 + Math.abs(a) * 0.25, front, 0.7) } if (had > 2) on(m, 2, 'thing', 'carrot', 0, 0.02); if (had > 3) on(m, 2, 'thing', 'scarf-ink', 0.3, 0); if (had > 2) snow.told.push('carrot') }
  const lies = !snow.told.includes('carrot'); if (lies && !mesh) { const y = drawnHeight(CARROT.x, CARROT.z); mesh = new THREE.Group(); mesh.add(thing(ctx, { t: 'thing', id: 'carrot', x: 0, y: 0, z: 0, n: [-0.30, -0.9, -0.25], a: 0, k: 1.15 }, new Body({ balls: [], ops: [], gx: 0, gz: 0 }))); mesh.position.set(CARROT.x, y + 0.11, CARROT.z); mesh.name = 'carrot in the snow'; ctx.spaces.world.scene.add(mesh)
    ctx.interactables.add({ space: 'world', position: mesh.position.clone().setY(y + 0.3), radius: 1.3, prompt: () => snow.told.includes('carrot') ? null : 'Pick up the carrot', interact: () => { snow.told.push('carrot'); ctx.inventory.add('carrot', 1); ctx.audio.play('pick'); ctx.ui.toast('Somebody had plans for this.', { kind: 'good' }) } }) }
  if (mesh) mesh.visible = lies
}
/** After a save has been read, it may have to be put there again. */
export const firstAgain = () => { done = false }
