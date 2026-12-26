/** The snowmen that stand about: kept as balls and what was put on them, drawn when somebody is near. They get softer as the days go, and new snow lies on them; they never fall. */
import * as THREE from 'three'
import type { Collider, Ctx } from '../core/types.ts'
import { fuse } from '../house/sand/tools.ts'
import { clearGround } from '../world/flora/api.ts'
import { WIDE } from '../world/lands.ts'
import { falling } from '../world/prints.ts'
import { drawnHeight, wideReady } from '../world/wide/ground.ts'
import { type Ball, Body, type Man, type Op, skin } from './shape.ts'
import { snowMaterial } from './look.ts'
import { thing } from './things.ts'

export const snow = { list: [] as Man[], n: 0, /** balls rolled, snowmen finished */ made: 0, told: [] as string[], /** the one at Snow Cross that somebody left half done has been put there */ first: 0 }
export const MOST = 12
export interface Live { m: Man; g: THREE.Group; mat: THREE.MeshStandardMaterial; near: THREE.Mesh; far: THREE.Mesh; deco: THREE.Group; body: Body; solid: Collider[]; soft: number; farDue: boolean }
export const live = new Map<number, Live>()
let ctx: Ctx; export const bind = (c: Ctx) => { ctx = c }
export const day = () => ctx.clock.day + ctx.clock.hour / 24
export const cell = () => (ctx.quality === 'low' ? 0.034 : ctx.quality === 'medium' ? 0.028 : 0.024) * (work.id ? 1 : 1.15)
/** Whether it is more than a ball somebody left lying. */
export const isMan = (m: Man) => m.balls.length > 1 || m.ops.length > 0
export const softOf = (m: Man) => 0.85 * (1 - Math.exp(-Math.max(0, day() - m.day - 0.7) / 9))
/** Which one is being worked on: it is drawn as it changes. */
export const work = { id: 0 }

function put(mesh: THREE.Mesh, b: Body, c: number) { const s = skin(b, c), g = mesh.geometry; g.setAttribute('position', new THREE.BufferAttribute(s.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(s.N, 3)); g.setAttribute('aSnow', new THREE.BufferAttribute(s.A, 2)); g.setIndex(new THREE.BufferAttribute(s.I, 1)); g.computeBoundingSphere(); g.computeBoundingBox() }
export function lively(m: Man): Live {
  let l = live.get(m.id); if (l) return l; const mat = snowMaterial(), mk = () => { const o = new THREE.Mesh(new THREE.BufferGeometry(), mat); o.castShadow = o.receiveShadow = true; o.userData.lod = false; return o }, g = new THREE.Group(); g.name = 'snowman'; g.position.set(m.x, m.y, m.z)
  l = { m, g, mat, near: mk(), far: mk(), deco: new THREE.Group(), body: new Body(m), solid: [], soft: 0, farDue: true }; g.add(l.near, l.far, l.deco); l.far.visible = false; ctx.spaces.world.scene.add(g); live.set(m.id, l); clearGround(m.x, m.z, 0.9); rebuild(l); return l
}
export function unlive(id: number) { const l = live.get(id); if (!l) return; l.g.removeFromParent(); l.near.geometry.dispose(); l.far.geometry.dispose(); wipe(l.deco); l.mat.dispose(); for (const s of l.solid) ctx.spaces.world.colliders.delete(s); live.delete(id) }
const wipe = (g: THREE.Group) => { g.traverse(o => { (o as THREE.Mesh).geometry?.dispose() }); g.clear() }
/** Drawn anew after something was done to it. `only` things: the snow itself is as it was. */
export function rebuild(l: Live, only = false) {
  l.soft = work.id === l.m.id ? 0 : softOf(l.m); if (!only) { l.body = new Body(l.m, l.soft); put(l.near, l.body, cell()); l.farDue = true; const W = ctx.spaces.world; for (const s of l.solid) W.colliders.delete(s); l.solid = l.body.b.map(o => ({ kind: 'circle', x: l.m.x + o.x, z: l.m.z + o.z, r: o.r * 0.95, y0: l.m.y + o.y - o.r - 0.4, y1: l.m.y + o.y + o.r, noClimb: true }) as Collider); for (const s of l.solid) W.colliders.add(s) }
  wipe(l.deco); const all = l.m.ops.filter(o => o.t === 'thing').map(o => placed(o, l)); if (all.length) fuse(all, l.deco)
}
/** A thing where it sits, on the snow as it is now. */
export function placed(o: Op, l: Pick<Live, 'body'>) { return thing(ctx, o, l.body) }
export const newMan = (x: number, z: number, balls: Ball[], ops: Op[] = []): Man => { const h = (a: number, b: number) => drawnHeight(x + a, z + b), m: Man = { id: ++snow.n, x: +x.toFixed(3), y: +h(0, 0).toFixed(3), z: +z.toFixed(3), gx: +((h(0.4, 0) - h(-0.4, 0)) / 0.8).toFixed(3), gz: +((h(0, 0.4) - h(0, -0.4)) / 0.8).toFixed(3), balls, ops, day: day(), cap: 0, yaw: 0 }; m.gr = Array.from({ length: 8 }, (_, i) => { const a = i / 4 * Math.PI, X = Math.sin(a) * 0.7, Z = Math.cos(a) * 0.7; return +(h(X, Z) - m.y - m.gx * X - m.gz * Z).toFixed(3) }); snow.list.push(m); return m }
export function drop(m: Man) { snow.list = snow.list.filter(o => o !== m); unlive(m.id) }
export const nearestMan = (x: number, z: number, r: number) => snow.list.filter(m => Math.hypot(m.x - x, m.z - z) < r + (m.balls[0]?.r ?? 0)).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0] as Man | undefined

let slow = 0
export function menTick(dt: number) {
  if (!WIDE || !wideReady() || ctx.space.id !== 'world') return; const P = ctx.player.position, eye = ctx.cam.camera.position
  if ((slow -= dt) < 0) { slow = 0.5; let built = false; const now = day()
    for (const m of [...snow.list]) { const d = Math.hypot(m.x - P.x, m.z - P.z), snows = falling.now > 0; m.cap = Math.max(0, Math.min(1, m.cap + (snows ? 0.5 / 100 : -0.5 / 1400)))
      if (!isMan(m) && !m.stay && work.id !== m.id && now - m.day > 1.5 && d > 40) { drop(m); continue } // a ball nobody came back for has gone into the snow again
      if (d < 110 && !live.has(m.id)) { if (!built) { lively(m); built = true } } else if (d > 135 && live.has(m.id) && work.id !== m.id) unlive(m.id); else { const l = live.get(m.id); if (l && work.id !== m.id && !built) { if (Math.abs(softOf(m) - l.soft) > 0.05) { rebuild(l); built = true } else if (l.farDue && d > 9) { put(l.far, l.body, 0.075); l.farDue = false; built = true } } } } }
  for (const l of live.values()) { const d = l.g.position.distanceTo(eye), u = l.mat.userData.u, far = d > 20 && !l.farDue && work.id !== l.m.id; l.far.visible = far; l.near.visible = !far; l.deco.visible = d < 70; u.uCap.value = l.m.cap; u.uOld.value = l.soft }
}
const f3 = (v: number) => +v.toFixed(3)
export const saving = () => ({ ...snow, list: snow.list.map(m => ({ ...m, day: f3(m.day), cap: +m.cap.toFixed(2), ops: m.ops.map(o => ({ ...o, x: f3(o.x), y: f3(o.y), z: f3(o.z), n: o.n.map(f3), a: f3(o.a), k: f3(o.k) })) })) })
export function loading(d: Partial<typeof snow>) { for (const id of [...live.keys()]) unlive(id); Object.assign(snow, { list: [], n: 0, made: 0, told: [], first: 0 }, d) }
