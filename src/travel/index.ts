/** The wagon that takes you along the roads, and the bell posts that call it. */
import * as THREE from 'three'
import type { Ctx, System } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { uber } from '../explore/material.ts'
import { leads } from '../core/leads.ts'
import { S, rolling } from '../shop/state.ts'
import { LETTER, NAME } from './lines.ts'
import { state } from '../explore/state.ts'
import { heightAt } from '../world/layout.ts'
import { makePost } from './model.ts'
import { buildRoad, stops, type Stop } from './road.ts'
import { bubble } from '../shop/bubble.ts'
export { barrowSpot, fetchBarrow } from './wagon.ts'
import { call, open, setupWagon, updateWagon, w, wagonTest } from './wagon.ts'

const swing: number[] = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1); const stand: THREE.Matrix4[] = []; let posts0: THREE.InstancedMesh, bells: THREE.InstancedMesh, arm: readonly number[], hinges: { x: number; y: number; z: number; yaw: number }[] = []
function posts(ctx: Ctx) {
  const M = makePost(), post = new THREE.InstancedMesh(M.post, uber, stops.length), S = ctx.spaces.world; bells = new THREE.InstancedMesh(M.bell, uber, stops.length); arm = M.arm; post.name = 'bell posts'; bells.name = 'bells'
  stops.forEach((s, i) => {
    const y = heightAt(s.px, s.pz) - 0.04, yaw = Math.atan2(s.x - s.px, s.z - s.pz) - Math.PI / 2 // the arm reaches towards the road
    e.set(0, yaw, 0); q.setFromEuler(e); stand.push(new THREE.Matrix4().compose(p.set(s.px, y, s.pz), q, one)); hinges.push({ x: s.px + Math.cos(yaw) * arm[0], y: y + arm[1], z: s.pz - Math.sin(yaw) * arm[0], yaw }); swing.push(0)
    S.colliders.add({ kind: 'circle', x: s.px, z: s.pz, r: 0.16, y0: y - 1, y1: y + 2.3, noClimb: true })
    ctx.interactables.add({ space: 'world', position: new THREE.Vector3(s.px, y + 1, s.pz), radius: 2.1, priority: 1, prompt: () => w.aboard || w.mode === 'wait' && w.at === s || w.mode === 'come' && w.to === s ? null : 'Ring for the wagon', interact: () => ring(ctx, s, i) })
  })
  for (const o of [post, bells]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; S.scene.add(o) } posts0 = post; hang(0, ctx)
}
const q3 = new THREE.Vector3(), pick = ['Small bells answer, down the road. It is coming.', 'Bells, round the bend. It is on its way.']; let n = 0
function ring(ctx: Ctx, s: Stop, i: number) {
  swing[i] = 1; const h = hinges[i]; ctx.audio.play('wagon-bell', { at: p.set(h.x, h.y, h.z) }); void ctx.player.act('pluck', new THREE.Vector3(h.x, h.y - 0.9, h.z))
  if (!open()) { ctx.ui.toast('Nobody answers. The wagon sleeps from eleven to six.', { kind: 'info' }); return } call(s); bubble(ctx, 'post', () => q3.set(h.x, h.y + 0.55, h.z), pick[n++ % pick.length], 4)
}
/** One letter a morning for everybody (docs/refs/guidance.md). This one waits until the box by the door is done with, and lets the story's own go first. */
let wrote = -1
function post(ctx: Ctx) {
  const D = Math.floor(ctx.clock.day), H = ctx.clock.hour; if (wrote >= 0 || w.rides || !rolling() || H < 8 || H > 20 || S.mailDay >= D || ctx.ui.openPanel) return; wrote = S.mailDay = D; leads.refresh()
}
/** Only the posts near enough to be seen are drawn; the bells among them swing out. */
let time = 0, sortT = 0; const near: number[] = []
function hang(dt: number, ctx: Ctx) {
  time += dt; let any = false
  if ((sortT -= dt) <= 0) { sortT = 0.5; any = true; const c = ctx.cam.camera.position; near.length = 0; hinges.forEach((h, i) => { if (Math.hypot(h.x - c.x, h.z - c.z) < 85) near.push(i) }); near.forEach((i, k) => posts0.setMatrixAt(k, stand[i])); posts0.count = bells.count = near.length; posts0.visible = bells.visible = near.length > 0; posts0.instanceMatrix.needsUpdate = true }
  for (let k = 0; k < near.length; k++) { const i = near[k], h = hinges[i]; if (swing[i] < 0.004 && !any) continue; any = true; swing[i] *= Math.exp(-dt * 0.55); e.set(Math.sin(time * 7) * swing[i], h.yaw, Math.sin(time * 6.1) * swing[i] * 0.3); q.setFromEuler(e); bells.setMatrixAt(k, m.compose(p.set(h.x, h.y, h.z), q, one)) }
  if (any) bells.instanceMatrix.needsUpdate = true
}

export const travelSystems: System[] = [{
  name: 'travel',
  setup(ctx) {
    { const e = document.createElement('style'); e.textContent = '.carried .hint{display:none!important}'; document.head.append(e) } // no walking lessons while somebody else does the walking
    buildRoad(ctx); posts(ctx); setupWagon(ctx); (window as unknown as { __travel?: unknown }).__travel = wagonTest
    ctx.save.slice<{ n: number; m: boolean; w?: number }>('travel', { save: () => ({ n: w.rides, m: w.met, w: wrote }), load: d => { wrote = d.w ?? -1; w.rides = d.n ?? 0; w.met = !!d.m } })
    const home = stops[0]; leads.add({ id: 'wagon', title: 'The bell at your gate', who: NAME, letter: LETTER, status: () => w.rides ? 'done' : wrote >= 0 ? w.met || w.mode === 'come' ? 'open' : 'new' : 'hidden', at: () => ({ x: home.px, z: home.pz }), steps: () => [
      { text: 'Ring the bell by the road', done: w.met || w.mode === 'come' || w.mode === 'wait' && !!w.at }, { text: 'Climb in and say where to', done: w.rides > 0, at: { x: w.x, z: w.z } }] })
    dev({ group: 'Travel', label: 'The wagon', find: 'bell post ride fast travel cart capybara', state: () => `${w.mode}${w.at ? ' at ' + w.at.name : ''}, ${w.rides} rides`, actions: {
      'To the nearest bell': c => { const P = c.player.position, s = [...stops].sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]; c.player.teleport(s.px + (s.px - s.x) * 0.4, s.pz + (s.pz - s.z) * 0.4, Math.atan2(s.x - s.px, s.z - s.pz)) },
      'Know every place': () => { for (const s of stops) state.places.add(s.id) }, 'Bell at home': c => { const s = stops[0]; c.player.teleport(s.px + 1, s.pz + 0.8, 0); call(s) } } })
  },
  update(ctx, dt) { post(ctx); hang(dt, ctx); updateWagon(dt) },
}]
