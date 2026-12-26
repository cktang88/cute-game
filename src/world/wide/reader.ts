/** Somebody at the first board of the Saltings: Tansy, who reads the note on the shelf every day and has nothing whatever to do with it. The first person one meets there, and the one who knows what is up the road. */
import * as THREE from 'three'
import type { Collider, CritterLook, CritterRig, Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { wideHeight } from './ground.ts'
import { DOWN } from './kitedown.ts'
import { cellarTest } from './reddoor.ts'
import { SHELF } from './shelf.ts'

const LOOK: CritterLook = { species: 'hedgehog', base: '#7a5a41', belly: '#ecd9b8', accent: '#54402f', eyes: '#2a1c14', size: 0.9, fluff: 0.8, scarf: '#2f7f8c' }
const S = { met: false, day: -1, n: 0 }
const FIRST = ['Good morning. I am not waiting for anybody. I am reading.', 'It is one note. I am a thorough reader.']
/** One a day, in this order and then round again. */
const DAYS: readonly (readonly string[])[] = [
  ['Whoever leaves things here has very good handwriting. I say that as a stranger to them.'],
  ['Yesterday somebody took what was here and left something better. It has quite upset the system.'],
  ['People ask whether it is me. I ask them whether I look like a person with hazelnuts to spare.', 'I do have hazelnuts to spare. That proves nothing.'],
  ['I came early today, to see who does it. There was nobody here but me, putting the jar straight.'],
  ['The rule is to take one and leave one. Nobody has ever written down what happens if you only take. I think about it at night.'],
]
/** What is up the road, by what you have seen of it. */
const road = (): string[] => {
  if (!DOWN.key && !cellarTest.SAVE.tried && !DOWN.knocks) return ['The lighthouse, if you keep to the path. Before it a red door in the hill, which is locked.', 'It has been locked for seven years. The key is on Kite Down, in plain sight, which is the best place to keep a thing from a sheep.']
  if (!DOWN.key) return ['You have been at the door, then. Everybody tries the handle.', 'Go up to Kite Down and take the string. Five bells. Lean on the big one until it tells you something.']
  if (DOWN.key < 3) return [DOWN.key === 1 ? 'I heard the big bell. Look in the grass under it, and look twice. Red is a poor colour in a poppy field.' : 'You have the key. I can see it from here. Everybody can see it from here, it is very red.']
  if (!cellarTest.SAVE.days) return ['You opened it and did not turn the cheeses? They have been lying on the same side for seven years. Think how you would feel.']
  return ['The cliff path, past the lighthouse. It ends at a bench over the white bay. Somebody put it exactly where one runs out of things to say.', 'And if you find a flat stone on the way, there is a cairn at the fork that is short of a few.']
}
const LEAVES = ['Me? No. I have never seen this shelf before in my life.', 'Mind the left corner of the roof. It drips. I am told.']
let rig: CritterRig | null = null, solid: Collider | null = null, busy = false, still = 0; const at = new THREE.Vector3(), face = new THREE.Vector3()
const side = -1.35, out = 0.72, yaw = SHELF.yaw + Math.PI - 0.62
const here = (c: Ctx) => busy || c.clock.hour >= 7 && c.clock.hour < 19.5
async function talk(c: Ctx) {
  if (busy || !rig) return; busy = true; const r = rig, say = async (lines: readonly string[], ask?: string[]) => { let k = 0; for (let i = 0; i < lines.length; i++) { r.talk(true); setTimeout(() => r.talk(false), lines[i].length * 32); k = await c.ui.dialogue([{ who: 'Tansy', text: lines[i], mood: 'neutral' }], i === lines.length - 1 ? ask : undefined) } r.talk(false); return k }
  { // both from the side, the shelf between them and the hill behind: whoever listens must not stand before whoever speaks
    const P = c.player.position, dx = P.x - at.x, dz = P.z - at.z, l = Math.hypot(dx, dz) || 1, mx = (P.x + at.x) / 2, mz = (P.z + at.z) / 2, s = (SHELF.x - mx) * dz - (SHELF.z - mz) * dx > 0 ? -1 : 1, D = c.cam.camera.aspect > 1 ? 2.5 : 3.6, eye = new THREE.Vector3(mx + s * dz / l * D + dx / l * 0.5, 0, mz - s * dx / l * D + dz / l * 0.5)
    eye.y = Math.max(wideHeight(eye.x, eye.z) + 0.5, at.y + 0.95); c.player.turnTo?.(at); c.cam.focus({ position: eye, target: new THREE.Vector3(mx, at.y + 0.42, mz), fov: 38, soft: 0.5 })
  }
  try {
    const day = c.clock.day, lines = !S.met ? FIRST : S.day !== day ? DAYS[S.n++ % DAYS.length] : ['Still here. It is a long note, if one reads it slowly.']; S.met = true; S.day = day
    for (let ask = ['What is up the road?', 'Do you leave these?', 'Good day'], l: readonly string[] = lines; ;) { const k = ask[await say(l, ask)]; if (k === undefined || k === 'Good day') break; l = k[0] === 'W' ? road() : LEAVES; ask = ask.filter(a => a !== k) }
    void r.act('wave'); c.save.write()
  } finally { c.cam.focus(null); busy = false }
}
export function createReader(ctx: Ctx) {
  const C = Math.cos(SHELF.yaw), N = Math.sin(SHELF.yaw), x = SHELF.x + C * side + N * out, z = SHELF.z - N * side + C * out; at.set(x, wideHeight(x, z), z)
  solid = { kind: 'circle', x, z, r: 0.34, y0: at.y - 1, y1: at.y + 1.1, noClimb: true }
  ctx.interactables.add({ space: 'world', position: at.clone().setY(at.y + 0.6), radius: 1.75, priority: 2, prompt: () => !rig || busy ? null : S.met ? 'Talk to Tansy' : 'Talk to somebody who is reading', interact: () => { void talk(ctx) } })
  ctx.save.slice<typeof S>('tansy', { save: () => S, load: d => { Object.assign(S, { met: false, day: -1, n: 0 }, d) } })
  dev({ group: 'Valley', label: 'Tansy, at the shelf', find: 'saltings board reader somebody first', state: () => rig ? 'there' : 'at home', actions: { Go: c => c.player.teleport(x + N * 1.6, z + C * 1.6, SHELF.yaw + Math.PI) } })
}
export function updateReader(ctx: Ctx, dt: number) {
  if (!solid) return; const P = ctx.player.position, d = Math.hypot(P.x - at.x, P.z - at.z), W = ctx.spaces.world, want = d < (rig ? 95 : 80) && here(ctx)
  if (want && !rig) { rig = ctx.makeCritter(LOOK); rig.root.name = 'tansy'; rig.root.position.copy(at); rig.root.rotation.y = yaw; W.scene.add(rig.root); W.colliders.add(solid) }
  // whoever goes home does it while nobody looks
  else if (!want && rig && d > 30) { rig.root.removeFromParent(); rig = null; W.colliders.delete(solid) }
  if (!rig) return; still += dt; if (d > 45 && still < 0.2) return
  const near = d < 4.5, to = near && busy ? Math.atan2(P.x - at.x, P.z - at.z) : yaw, r = rig.root.rotation; r.y += Math.atan2(Math.sin(to - r.y), Math.cos(to - r.y)) * (1 - Math.exp(-still * 6)); rig.lookAt(near ? face.set(P.x, P.y + 0.7, P.z) : null); rig.update(Math.min(still, 0.1), { speed: 0, grounded: true }); still = 0
}
export const readerTest = { S, LOOK, get there() { return !!rig }, at }
