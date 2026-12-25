/** The house: interior, light, furniture and decorating. */
import * as THREE from 'three'
import type { Ctx, System } from '../core/types.ts'
import { HU } from './mats.ts'
import { FURN } from './items/index.ts'
import { ROOMS, SPOTS, houseGround, inRoom, owned, planChanged, room, roomAt, type Room, type RoomId } from './plan.ts'
import { ceilAt } from './shell.ts'
import { air, airLight, buildOutside, clockLight, outsideLight, sampleAt, state, sun, sunCol, zoneNow } from './light.ts'
import { DEFAULT_LOOKS, LIVE, SHELL, batches, flameMat, home, model, openZone, optsFor, own, refresh, shell, type Placed } from './home.ts'
import { Build } from './geo.ts'
import { dayOne, giftFor } from './starts.ts'
import { snaps } from './art.ts'
import { decor, decorSystem } from './decorate.ts'
import { useSystem, wire } from './use.ts'
export { houseGround }
let key: THREE.DirectionalLight, hemi: THREE.HemisphereLight, lamp: THREE.PointLight, outside: THREE.Group | null = null, lastHour = -9, pending: (() => void)[] | null = null
const cuts = new Map<string, { n: [number, number]; d: number; a: number; to: number; room: string; side: string }>(), lastCam = new THREE.Vector3(), tmpC = new THREE.Color(); let ceilTo = 0, focusRoom: Room | null = null
/** Things to build, in small steps, so the game never hitches while you are out in the valley. */
function plan() { pending = [() => { outside = buildOutside(); home.scene.add(outside) }, ...[...owned].map(id => () => shell(id)), ...[...owned].map(id => () => { home.dirty.add(id); refresh(true) }), () => { home.ready = true; openZone('main'); refresh(true) }] }
export function finishBuild() { if (!pending) plan(); while (pending!.length) pending!.shift()!() }
const target = (cam: THREE.Camera) => {   // which walls stand between the camera and the room being looked at
  const f = decor.on ? decor.target : home.ctx.player.position, r = roomAt(f.x, f.z, -0.2) ?? focusRoom; if (!r) return; focusRoom = r; const c = cam.position
  for (const v of cuts.values()) v.to = 0
  for (const [s, n, d] of [['e', [1, 0], r.x1], ['w', [-1, 0], -r.x0], ['s', [0, 1], r.z1], ['n', [0, -1], -r.z0]] as [string, [number, number], number][]) { const out = c.x * n[0] + c.z * n[1] > d - 0.12; if (!out) continue; const k = r.id + s; let v = cuts.get(k); if (!v) cuts.set(k, v = { n, d, a: 0, to: 1, room: r.id, side: s }); v.to = 1 }
  ceilTo = c.y > (inRoom(r, c.x, c.z) ? ceilAt(r, c.z) : r.ceil === 'slope' || r.ceil === 'vault' ? 1.5 : r.h) - 0.25 ? 1 : 0
}
const apply = (dt: number) => { HU.uCeil.value += (ceilTo - HU.uCeil.value) * Math.min(1, dt * 9); if (Math.abs(ceilTo - HU.uCeil.value) < 0.01) HU.uCeil.value = ceilTo; let i = 0; for (const [k, v] of cuts) { v.a += Math.sign(v.to - v.a) * Math.min(Math.abs(v.to - v.a), dt * 4.5); if (v.a <= 0 && !v.to) { cuts.delete(k); continue } if (i < 6) HU.uCut.value[i++].set(v.n[0], v.n[1], v.d, v.a * 1.01) } for (; i < 6; i++) HU.uCut.value[i].w = 0
  for (const [k, b] of batches) { const [rid, s] = k.split('|'); if (room(rid as RoomId).zone !== zoneNow()) { b.g.visible = false; continue } if (s) { const v = cuts.get(rid + s); b.g.visible = !(v && v.a > 0.5) } else b.g.visible = true } }
export const houseSystem: System = {
  name: 'house',
  setup(ctx: Ctx) {
    home.ctx = ctx; home.scene = ctx.spaces.house.scene; const s = home.scene; s.add(SHELL, LIVE, air); s.background = null; s.fog = null
    key = new THREE.DirectionalLight('#fff', 4); key.castShadow = ctx.quality !== 'low' || true; const ms = ctx.quality === 'high' ? 4096 : ctx.quality === 'medium' ? 2048 : 1024; key.shadow.mapSize.set(ms, ms); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.025; key.shadow.radius = 2.5; s.add(key, key.target); hemi = new THREE.HemisphereLight('#fff', '#a58a70', 1); s.add(hemi); lamp = new THREE.PointLight('#ffc58a', 0, 6, 2); s.add(lamp)
    s.onBeforeRender = (_r, _s, cam) => { HU.uHouse.value = 1; if (!home.ready) return; target(cam); if (lastCam.distanceToSquared(cam.position) > 2.2) { apply(9); } lastCam.copy(cam.position) }; s.onAfterRender = () => { HU.uHouse.value = 0 }
    ctx.items.register([...FURN.values()].map(f => ({ id: f.id, name: f.name, category: ['Paintings', 'Curios', 'Plants', 'Textiles', 'Rugs'].includes(f.group) || f.kind === 'small' ? 'decor' as const : 'furniture' as const, desc: f.desc, value: f.price, rarity: (f.price > 300 ? 3 : f.price > 150 ? 2 : f.price > 60 ? 1 : 0) as 0 | 1 | 2 | 3, color: '#b98a57', tags: ['house', f.group.toLowerCase(), f.col.toLowerCase()].filter(Boolean), build: () => { const b = new Build(); f.build(b, optsFor(f, {})); return b.done() } })))
    dayOne()
    ctx.save.slice('house', {
      save: () => ({ v: 1, items: home.items.map(p => ({ ...p, x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3), r: +p.r.toFixed(4) })), next: home.next, owned: [...owned], looks: home.looks, snaps }),
      load: (d: any) => { home.items = (d.items as Placed[]).filter(p => FURN.has(p.id)); home.next = d.next; owned.clear(); for (const r of ROOMS) if (!r.cost || d.owned.includes(r.id)) owned.add(r.id); planChanged(); home.looks = { ...structuredClone(DEFAULT_LOOKS), ...d.looks }; snaps.splice(0, 99, ...(d.snaps ?? [])); pending = null; home.shells.forEach(g => SHELL.remove(g)); home.shells.clear(); batches.forEach(b => LIVE.remove(b.g)); batches.clear(); if (outside) { home.scene.remove(outside); outside = null } home.ready = false },
    })
    ctx.events.on('space', ({ id }) => { if (id !== 'house') return; finishBuild(); const p = ctx.player.position, z = roomAt(p.x, p.z)?.zone ?? 'main'; if (z !== zoneNow()) { openZone(z) } refresh(true); lastHour = -9; lastCam.set(1e5, 0, 0) })
    wire(ctx)
    ;(globalThis as any).__house = { home, own, room, showcase: () => { for (const r of ROOMS) if (!owned.has(r.id)) { owned.add(r.id); planChanged(); giftFor(r.id, true) } home.ready = false; plan(); finishBuild(); refresh(true) }, decor, FURN, SPOTS, model }
  },
  update(ctx, dt) {
    if (ctx.space.id !== 'house') { if (!pending) plan(); if (pending!.length && ctx.time > 4) pending!.shift()!(); return }
    if (!home.ready) finishBuild()
    const h = ctx.clock.hour; clockLight(h, ctx.time); if (Math.abs(h - lastHour) > 0.3) { lastHour = h; home.relight = true } refresh(); flameMat.uniforms.uTime.value = ctx.time; outsideLight(); airLight(ctx.renderer.domElement.height)
    const z = zoneNow(), cx = z === 'main' ? 0.3 : z === 'attic' ? 60.3 : -60.8, cz = z === 'main' ? -2.4 : 0, hw = z === 'main' ? 19 : 7; key.target.position.set(cx, 0, cz); key.position.copy(key.target.position).addScaledVector(sun, 40); const c = key.shadow.camera; if (c.right !== hw) { c.left = -hw; c.right = hw; c.top = hw; c.bottom = -hw; c.near = 5; c.far = 80; c.updateProjectionMatrix() } key.color.copy(sunCol); key.intensity = state.sunI
    const p = ctx.player.position; sampleAt(p.x, 0.8, p.z, tmpC); const m = Math.max(tmpC.r, tmpC.g, tmpC.b, 0.01); hemi.color.copy(tmpC).multiplyScalar(1 / m); hemi.groundColor.copy(hemi.color).multiplyScalar(0.55); hemi.intensity = m * 1.15; lamp.intensity = 0
    apply(dt)
  },
}
export const houseSystems: System[] = [houseSystem, useSystem, decorSystem]
