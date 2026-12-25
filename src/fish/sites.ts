/** The rods that stand about. One mesh each until somebody picks one up. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Ctx } from '../core/types.ts'
import { settings } from '../core/settings.ts'
import { ripple } from '../world/water.ts'
import type { Play } from './play.ts'
import { makeFloat, makeRest, Rod } from './rod.ts'
import { rodSpots, type RodSpot } from './spots.ts'
import { bestYaw } from './water.ts'
const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25 }), wrap = (a: number) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2
/** Several small meshes into one, their colours painted on. */
export function bake(list: THREE.Object3D[]) {
  const out: THREE.BufferGeometry[] = []; for (const o of list) { o.updateMatrixWorld(true); o.traverse(q => { const m = q as THREE.Mesh; if (!m.isMesh) return; const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(), n = g.attributes.position.count, c = (m.material as THREE.MeshStandardMaterial).color, src = (m.material as THREE.MeshStandardMaterial).vertexColors ? g.attributes.color : null, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { col[i * 3] = c.r * (src ? src.getX(i) : 1); col[i * 3 + 1] = c.g * (src ? src.getY(i) : 1); col[i * 3 + 2] = c.b * (src ? src.getZ(i) : 1) } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); g.applyMatrix4(m.matrixWorld); out.push(g) }) }
  const m = new THREE.Mesh(mergeGeometries(out), mat); m.castShadow = true; return m
}
export interface Site { spot: RodSpot; yaw: number; group: THREE.Group; go(): THREE.Vector3; start(): void }
export function setupSites(ctx: Ctx, play: Play) {
  const W = ctx.spaces.world, sites: Site[] = [], ticks: (() => void)[] = []
  rodSpots.forEach((s, i) => {
    const colors = ['#d23a32', '#2f7f8f', '#e0a22e', '#7a5aa8', '#3f8f5a'], r = new Rod(colors[i % 5]), g = new THREE.Group(), dir = s.over.clone().sub(s.butt).normalize(); r.pose(s.butt, dir, s.float, 0.02, i * 0.3)
    const still = bake(r.kids); still.name = 'rod-' + s.id; g.add(still); if (s.rest) { const y = W.groundAt(s.over.x, s.over.z), t = makeRest(s.over.y - y, i + 3); t.position.set(s.over.x, y, s.over.z); t.rotation.y = Math.atan2(dir.x, dir.z); g.add(bake([t])) }
    const f = bake([makeFloat(colors[i % 5])]), rod = new THREE.Group(); rod.add(still, f, r.line); g.add(rod); W.scene.add(g); const at = s.float.clone(), top = at.clone()
    const from = s.from ?? s.seat ?? s.butt, want = Math.atan2(s.float.x - from.x, s.float.z - from.z), yaw = bestYaw(from.x, from.z, want) ?? want
    let next = 0; ticks.push(() => { if (!rod.visible) return; const p = ctx.cam.camera.position, d = Math.hypot(p.x - at.x, p.z - at.z); r.line.visible = d < 45; if (d > 70) return; const k = settings.reducedMotion ? 0 : 1; f.position.set(at.x, at.y + 0.012 * k * Math.sin(ctx.time * 1.7 + i), at.z); f.rotation.set(0.07 * k * Math.sin(ctx.time * 1.2 + i), 0, 0.08 * k * Math.cos(ctx.time + i)); if (r.line.visible) r.string(top.copy(f.position).setY(f.position.y + 0.2), 0.7, p, at.y); if (d < 30 && ctx.time > next) { next = ctx.time + 3 + Math.random() * 5; ripple(at.x, at.z, 0.16) } })
    const site: Site = { spot: s, yaw, group: rod, go: () => from.clone(), start: () => play.start({ seat: s.seat, yaw, turn: s.high ? 0.6 : 0.8, high: s.high, far: s.high ? 10 : 9, onStart: () => { rod.visible = false; if (!s.seat) ctx.player.yaw = yaw }, onEnd: () => { rod.visible = true; /* legs back over the wall, or getting up means getting wet */ if (s.high) ctx.player.yaw = yaw + Math.PI } }) }; sites.push(site)
    ctx.interactables.add({ space: 'world', position: from.clone(), radius: 1.9, prompt: () => play.busy ? null : 'Fish here', interact: () => site.start(), priority: 1 })
  })
  void wrap; return { sites, tick() { for (const t of ticks) t() } }
}
