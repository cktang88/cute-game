/** Take one, leave one: a roofed shelf on two posts at Saltings Cross. Somebody has put something on it every morning, with a note. What you leave there is gone the next day, and thanked for by name. */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { Batch } from '../../explore/kit.ts'
import { uber } from '../../explore/material.ts'
import { part, timber, type Part, type V3 } from './drift.ts'
import { wideHeight } from './ground.ts'

const LEFT: readonly (readonly [string, number, string])[] = [
  ['apple', 2, 'The note says: I had too many. I still have too many.'],
  ['sea-salt', 1, 'The note says: From the pans. Not from the sheep.'],
  ['feather', 1, 'The note says: Found this. It did not look finished with, but nobody came back.'],
  ['hazelnut', 3, 'The note says: Four hazelnuts. There are three. Somebody is honest, but not at once.'],
  ['driftwood', 2, 'The note says: The sea left these. I am only passing them on.'],
  ['lavender', 2, 'The note says: For the drawer, or for the nerves.'],
  ['daisy', 3, 'The note says: These were in the way of my chair.'],
  ['amber', 1, 'The note says: I thought it was toffee. Mind your teeth.'],
]
/** Thanks for what was left, `#` for the thing. The signed ones only from people you have met. */
const THANKS: readonly (readonly [string, string])[] = [
  ['', 'Thank you for the #. I did not need it. That is why I am so pleased.'],
  ['nettle', 'The # is worth more than you think. I am telling you now that it is gone. Nettle'],
  ['', 'I took the #. I have told nobody. It is the best thing that has happened since Tuesday.'],
  ['bettony', 'Was it you, pet, with the #? It has gone to a good home. Mine. Bettony'],
  ['', 'The # and I are getting on well. Thank you.'],
  ['osric', 'One found the #. One was, briefly, moved. Osric'],
  ['', 'Thank you for the #. I left the shelf tidier than I found it, which was not difficult.'],
  ['pell', 'I had the #. Seven years I have walked past this shelf. Pell'],
]
let taken = -1, jar: THREE.Group | null = null, last = '', left = '', leftOn = -1, times = 0, shown: THREE.Object3D | null = null
/** Anything one could do without: no keepsakes, nothing that is not for sale because somebody is waiting for it. */
export const canLeave = (ctx: Ctx) => ctx.inventory.all().filter(i => i.n > 0 && ctx.items.has(i.id) && ctx.items.get(i.id).category !== 'keepsake' && ctx.items.get(i.id).value > 0).map(i => i.id)
export function leave(ctx: Ctx, id: string) {
  if (leftOn === ctx.clock.day || !canLeave(ctx).includes(id) || !ctx.inventory.remove(id)) return false
  left = id; leftOn = ctx.clock.day; ctx.audio.play('place'); return true
}
const named = (ctx: Ctx, id: string) => { const n = ctx.items.has(id) ? ctx.items.get(id).name : 'thing'; return n.replace(/^(The|A|An) /, '').replace(/^[A-Z](?=[a-z ])/, c => c.toLowerCase()) }
async function thank(ctx: Ctx) {
  const id = left; left = ''; const { person } = await import('../../shop/state.ts'), known = THANKS.filter(t => !t[0] || person(t[0]).met), say = known[times++ % known.length][1]
  ctx.ui.toast(say.replace('#', named(ctx, id)), { title: 'A note about yesterday', icon: id })
}
export const SHELF = { x: 79, z: 361.5, yaw: 3.35 }
export function createShelf(ctx: Ctx, wood: Part) {
  const W = ctx.spaces.world, { x, z, yaw } = SHELF, y = Math.max(...[-0.6, 0.6].map(u => wideHeight(x + Math.cos(yaw) * u, z - Math.sin(yaw) * u))), at = (u: number, h: number, f = 0): V3 => [x + Math.cos(yaw) * u + Math.sin(yaw) * f, y + h, z - Math.sin(yaw) * u + Math.cos(yaw) * f]
  const board = (a: V3, b: V3, r: number, flat: number, seed: number) => timber(wood, a, b, r, r, { sides: 8, segs: 5, flat, rough: 0.05, seed, square: true })
  for (const u of [-0.55, 0.55]) { board(at(u, -0.5, -0.08), at(u * 0.98, 1.72, -0.08), 0.07, 1, 0.2 + u); timber(wood, at(u, 0.6, -0.04), at(u, 0.84, 0.2), 0.035, 0.035, { sides: 7, segs: 2, rough: 0.08, seed: u + 3 }) }
  board(at(-0.72, 0.88, 0), at(0.72, 0.89, 0), 0.03, 1, 0.61); board(at(-0.72, 0.88, 0.13), at(0.73, 0.88, 0.13), 0.06, 0.4, 0.33); board(at(-0.7, 0.89, -0.03), at(0.71, 0.89, -0.03), 0.075, 0.33, 0.47); board(at(-0.71, 0.88, 0.26), at(0.7, 0.89, 0.26), 0.06, 0.4, 0.71)
  for (const h of [1.05, 1.2, 1.36]) board(at(-0.62, h, -0.15), at(0.62, h + 0.01, -0.15), 0.02, 1, h)
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) board(at(-0.86 + 0.02 * i, 1.93 - i * 0.075, s * (0.05 + i * 0.105) + 0.02), at(0.86 - 0.015 * i, 1.93 - i * 0.075, s * (0.05 + i * 0.105) + 0.02), 0.07 - 0.004 * i, 0.62, i * 0.17 + s)
  { // painted boards on the roof: from the road it must not be a bench
    const b = new Batch(9620); b.push(x, y, z, yaw); for (const s of [1, -1]) for (let i = 0; i < 4; i++) { b.use('wood', i % 2 ? '#b5382c' : '#c4473a', { v: 0.05 }); b.box(1.86, 0.028, 0.15, 0, 2.0 - i * 0.075, s * (0.06 + i * 0.108) + 0.02, 0, s * 0.62, 0, 0.008, 0.004) } b.use('wood', '#efe7d4'); b.box(1.9, 0.05, 0.07, 0, 2.05, 0.02, 0, 0, 0, 0.012); b.use('wood', '#c9b48c'); b.box(1.0, 0.2, 0.035, 0, 1.55, 0.02, 0, 0, 0, 0.012); b.use('plain', '#f6f0e0', { v: 0 }); b.box(0.7, 0.035, 0.008, 0, 1.58, 0.042, 0, 0, 0, 0.003); b.box(0.46, 0.028, 0.008, 0, 1.51, 0.042, 0, 0, 0, 0.003); b.pop(); W.scene.add(b.mesh(uber)) }
  W.colliders.add({ kind: 'box', x, z, hx: 0.75, hz: 0.25, yaw, y0: y - 1, y1: y + 1.9 })
  jar = new THREE.Group(); const clay = new THREE.MeshStandardMaterial({ color: '#a8613c', roughness: 0.55 }), cloth = new THREE.MeshStandardMaterial({ color: '#d9cfae', roughness: 0.95, side: THREE.DoubleSide }), paper = new THREE.MeshStandardMaterial({ color: '#efe6cd', roughness: 0.9, side: THREE.DoubleSide })
  const pot = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.085, 0], [0.115, 0.05], [0.12, 0.11], [0.1, 0.17], [0.078, 0.195], [0.082, 0.215]].map(([a, b]) => new THREE.Vector2(a, b)), 28), clay), P: THREE.Vector2[] = [[0, 0.232], [0.07, 0.228], [0.09, 0.214], [0.092, 0.19], [0.125, 0.165]].map(([a, b]) => new THREE.Vector2(a, b)), lid = new THREE.LatheGeometry(P, 36), v = lid.attributes.position
  for (let i = 0; i < v.count; i++) { const r = Math.hypot(v.getX(i), v.getZ(i)), a = Math.atan2(v.getZ(i), v.getX(i)); if (r > 0.1) { const k = 1 + 0.12 * Math.sin(a * 9); v.setXYZ(i, v.getX(i) * k, v.getY(i) + 0.01 * Math.sin(a * 9 + 1), v.getZ(i) * k) } } lid.computeVertexNormals()
  const note = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.09).rotateX(-1.25), paper); note.position.set(0.2, 0.045, 0.06); jar.add(pot, new THREE.Mesh(lid, cloth), note); jar.traverse(o => { o.castShadow = o.receiveShadow = true }); jar.position.set(...at(-0.12, 0.925, 0.1)); jar.rotation.y = yaw; W.scene.add(jar)
  ctx.interactables.add({ space: 'world', position: new THREE.Vector3(...at(0, 0.9, 0.2)), radius: 2.6, prompt: () => taken !== ctx.clock.day ? 'Take what was left for you' : leftOn !== ctx.clock.day && canLeave(ctx).length ? 'Leave something for somebody' : null, interact: () => {
    if (taken === ctx.clock.day) { if (leftOn !== ctx.clock.day) void choose(ctx); return }
    const [id, n, say] = LEFT[ctx.clock.day % LEFT.length]; taken = ctx.clock.day; if (left && leftOn < ctx.clock.day) void thank(ctx)
    ctx.inventory.add(id, n, new THREE.Vector3(...at(0, 1, 0.1))); ctx.audio.play('pick'); ctx.ui.toast(say, { title: 'Take one, leave one', icon: id }) } })
  ctx.save.slice('cross-shelf', { save: () => ({ taken, left, leftOn, times }), load: (d: { taken?: number; left?: string; leftOn?: number; times?: number }) => { taken = d.taken ?? -1; left = d.left ?? ''; leftOn = d.leftOn ?? -1; times = d.times ?? 0; last = '' } })
}
async function choose(ctx: Ctx) {
  const { pickGrid } = await import('../../shop/talk.ts'), e = document.createElement('div'), p = document.createElement('p'); p.className = 'soft'; p.textContent = 'One thing. It will be gone in the morning, and somebody will be glad of it.'
  e.append(p, pickGrid(ctx, canLeave(ctx), id => { if (leave(ctx, id)) { ctx.ui.close('shelf'); ctx.ui.toast(`You leave the ${named(ctx, id)}, and walk off as if it had nothing to do with you.`, { icon: id }) } })); ctx.ui.open({ id: 'shelf', title: 'Leave one', element: e, width: 'narrow' })
}
const box = new THREE.Box3(), size = new THREE.Vector3()
/** The jar is back every morning; what you left stands there until then. */
export function updateShelf(ctx: Ctx) {
  if (!jar) return; const day = ctx.clock.day, k = `${taken === day}${leftOn === day ? left : ''}`; if (k === last) return; last = k; jar.visible = taken !== day; shown?.removeFromParent(); shown = null
  const d = leftOn === day && left && ctx.items.has(left) ? ctx.items.get(left) : null, m = d?.build?.(); if (!m) return
  shown = new THREE.Group(); box.setFromObject(m).getSize(size); m.scale.multiplyScalar(0.26 / Math.max(size.x, size.y, size.z, 0.01)); box.setFromObject(m); m.position.y -= box.min.y; shown.add(m); shown.position.copy(jar.position); shown.rotation.y = SHELF.yaw; shown.traverse(o => { o.castShadow = o.receiveShadow = true }); ctx.spaces.world.scene.add(shown)
}
export const shelfItems = LEFT.map(l => l[0])
