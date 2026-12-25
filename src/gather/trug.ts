/** The harvest basket. It hops along beside you while you work down a bed, the crop tumbles in and heaps up, and when you stop it comes with you. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { heightAt } from '../world/layout.ts'
import { at, C, hash1, mix, n3, Sculpt, TAU, type P3, type Surf } from './geo.ts'
import { plantMat } from './materials.ts'
import { buildItem } from './models.ts'
import { burst, ease, ringPop, sound, take, tween } from './fx.ts'

/** A willow basket about 0.9 m long: rods woven in and out of uprights, a roped rim, and a bound hoop to carry it by. */
export function trugModel() {
  const s = new Sculpt(0.8), a = C('#7d5630'), b = C('#c99a5c'), hi = C('#ecd09a'), dark = C('#3a2617'), L = 0.45, W = 0.31, H = 0.27, U = 26, ROWS = 9, wood: Surf = [0.16, 0, 0, 0]
  const R = (y: number) => 0.7 + 0.3 * Math.sin(Math.min(1, y / H) * 1.45), at3 = (q: number, y: number, o = 0): P3 => { const k = R(y); return [Math.sin(q) * (L * k + o), y, Math.cos(q) * (W * k + o)] }
  // a dark lining, so the gaps between the rods read as gaps
  s.surface({ nu: 40, nv: 8, close: true, s: [0.02, 0, 0, 0], p: (u, v) => v < 0.35 ? [Math.sin(u * TAU) * L * R(0) * (v / 0.35), 0.03, Math.cos(u * TAU) * W * R(0) * (v / 0.35)] : at3(u * TAU, 0.03 + (v - 0.35) / 0.65 * (H - 0.04), -0.012), c: (_u, v) => mix(dark, a, v * 0.35) })
  for (let r = 0; r < ROWS; r++) { const y = 0.018 + r / ROWS * (H - 0.03), n = U * 3, h = hash1(r * 3); s.tube(Array.from({ length: n + 1 }, (_, i): P3 => { const q = i / n * TAU; return at3(q, y + 0.004 * Math.sin(q * 3 + r), 0.013 * Math.cos(q * U / 2 + r * Math.PI)) }), 0.0165, (_u, v) => mix(mix(a, b, 0.35 + h * 0.4 + 0.25 * Math.cos(v * TAU * U / 2 + r * Math.PI)), hi, n3(v * 40, r, 1) * 0.35), { nu: 6, nv: n, s: wood }) }
  for (let i = 0; i < U; i++) { const q = i / U * TAU; s.tube([at3(q, 0.0), at3(q, H * 0.5), at3(q, H + 0.012)], 0.012, mix(a, b, hash1(i) * 0.6), { nu: 5, nv: 5, s: wood }) }
  for (const f of [0, Math.PI]) s.tube(Array.from({ length: 105 }, (_, i): P3 => { const q = i / 104 * TAU, t = q * 13 + f; return at3(q, H + 0.012 + 0.017 * Math.sin(t), 0.017 * Math.cos(t)) }), 0.018, (_u, v) => mix(mix(a, b, 0.55 + 0.35 * Math.sin(v * TAU * 13 + f)), hi, 0.25), { nu: 6, nv: 104, s: wood }) // the rope of the rim
  const hoop = (t: number): P3 => { const q = (t - 0.5) * 3.5; return [0, H * 0.72 + Math.cos(q) * 0.36 + 0.06, Math.sin(q) * W * 1.03] }; s.tube(Array.from({ length: 15 }, (_, i) => hoop(i / 14)), (t, q) => 0.027 * (1 + 0.13 * Math.cos(q + t * TAU * 21)), (u, v) => mix(mix(a, b, 0.5 + 0.5 * Math.cos((u + v * 21) * TAU)), hi, 0.2), { nu: 9, nv: 90, s: wood })
  for (const e of [-1, 1]) for (let k = 0; k < 3; k++) s.tube(Array.from({ length: 9 }, (_, i): P3 => { const q = i / 8 * TAU; return [Math.sin(q) * 0.047, H - 0.03 + k * 0.022 + Math.cos(q) * 0.008, e * W * 1.0 + Math.cos(q) * 0.043] }), 0.0095, hi, { nu: 5, nv: 16, s: wood })
  return s.geometry()
}
const MOST = 40, REST = 1.5 // models shown in the heap; seconds without a new thing before it comes to you
let ctx: Ctx, box: THREE.Group, heap: THREE.Group, out = false, leaving = false, quiet = 0, flying = 0, /** 0 to 1 as it arrives */ born = 1, hop = 1, bounce = 9, landed = 0
const from = new THREE.Vector3(), to = new THREE.Vector3(), count = new Map<string, number>(), V = new THREE.Vector3(), V2 = new THREE.Vector3()
export const trug = {
  get out() { return out }, get heaped() { return landed },
  setup(c: Ctx) { ctx = c; box = new THREE.Group(); box.name = 'gather:trug'; heap = new THREE.Group(); const m = new THREE.Mesh(trugModel(), plantMat); m.castShadow = c.quality !== 'low'; m.receiveShadow = true; box.add(m, heap); box.visible = false; c.spaces.world.scene.add(box); c.events.on('space', () => away()) },
  /** Something from the bed goes in: it jumps out of `p`, falls into the heap, and is yours as it lands. */
  drop(id: string, p: THREE.Vector3, o: { delay?: number; size?: number; up?: number } = {}) {
    if (!out || leaving) { away(); out = true; box.visible = true; spot(box.position); hop = 1; bounce = 9; born = 0; box.scale.setScalar(0.01); box.rotation.set(0, ctx.player.yaw + Math.PI / 2, 0); sound('place', box.position, 1.1, 0.5) }
    quiet = 0; flying++; const m = buildItem(id, 1), S = Math.min(0.34, o.size ?? 0.3), start = p.clone(), q = landed + flying - 1, ring = q % 9, layer = Math.floor(q / 9), a = q * 2.4, r = 0.21 * Math.sqrt((ring + 0.4) / 9) * Math.max(0.35, 1 - layer * 0.16); m.visible = false; ctx.spaces.world.scene.add(m)
    const rest = V.set(Math.sin(a) * r * 1.45, 0.17 + layer * S * 0.4 + (1 - r / 0.21) * 0.05, Math.cos(a) * r * 0.9).clone(), end = new THREE.Vector3(), lie = [1.1 + hash1(q) * 0.9, hash1(q + 3) * 6, (hash1(q + 5) - 0.5) * 1.2]
    tween(0.46, k => {
      m.visible = true; end.copy(rest).applyAxisAngle(UP, box.rotation.y).add(box.position); m.position.lerpVectors(start, end, k); m.position.y += Math.sin(k * Math.PI) * (o.up ?? 0.95) + (1 - k) * 0.1
      // it turns into exactly the pose it will lie in, so nothing jumps as it lands
      const st = 1 + 0.3 * Math.cos(k * Math.PI) * (1 - k), s = S * Math.min(1, 0.45 + k * 4); m.scale.set(s / Math.sqrt(st), s * st, s / Math.sqrt(st)); m.rotation.set(lie[0] * k, box.rotation.y * k + lie[1] + (1 - k) * -4.5, lie[2] * k)
    }, () => {
      m.removeFromParent(); flying--; count.set(id, (count.get(id) ?? 0) + 1); take(id, 1, end.lengthSq() ? end : start)
      if (!out || leaving) return; landed++; quiet = 0; bounce = 0; if (landed > MOST) return
      m.position.copy(rest); m.scale.setScalar(S); m.rotation.set(lie[0], lie[1], lie[2]); heap.add(m)
    }, o.delay ?? 0)
  },
  update(dt: number) {
    if (!out || leaving) return; const p = ctx.player.position; bounce += dt; if (flying === 0) quiet += dt
    if (hop >= 1 && (Math.hypot(p.x - box.position.x, p.z - box.position.z) > 1.75 || bounce > 0.5 && hidden())) { from.copy(box.position); spot(to); hop = 0 }
    if (hop < 1) { hop = Math.min(1, hop + dt * 3.4); box.position.lerpVectors(from, to, ease.io(hop)); box.position.y += Math.sin(hop * Math.PI) * 0.34; box.rotation.z = Math.sin(hop * TAU) * 0.13; if (hop === 1) { bounce = 0; sound('place', box.position, 0.9 - Math.min(0.3, landed * 0.01), 0.35); burst('dust', box.position, { n: 4, speed: 0.8, up: 0.3, size: 0.28, colors: ['#a98a66'] }) } }
    const w = Math.exp(-bounce * 7) * Math.cos(bounce * 24) * 0.13; if (born < 1) born = Math.min(1, born + dt * 3.2); const b = born < 1 ? 0.01 + 0.99 * ease.back(born) : 1; box.scale.set(b * (1 + w * 0.6), b * (1 - w), b * (1 + w * 0.6))
    if (quiet > REST || Math.hypot(p.x - box.position.x, p.z - box.position.z) > 7) carryOff()
  },
}
/** Has walking on, or turning the camera, put the hero between you and the basket? */
const hidden = () => { const p = ctx.player.position, e = ctx.cam.camera.position, b = box.position, d = Math.hypot(b.x - p.x, b.z - p.z) * Math.hypot(e.x - p.x, e.z - p.z); return d > 0 && ((b.x - p.x) * (e.x - p.x) + (b.z - p.z) * (e.z - p.z)) / d < -0.72 && Math.hypot(spot(V).x - b.x, V.z - b.z) > 0.5 }
const UP = new THREE.Vector3(0, 1, 0)
/** On open ground beside the hero, on whichever side the camera sees best: never in a bed, never hidden behind them. */
function spot(v: THREE.Vector3) {
  const m = ctx.player.velocity, p = V2.copy(ctx.player.position).addScaledVector(m, 0.35), e = ctx.cam.camera.position, view = Math.atan2(e.x - p.x, e.z - p.z); let best = -9 // where the hero is going, not where they were
  for (let i = 0; i < 24; i++) { const a = view + i * Math.PI / 6, far = i < 12 ? 0.95 : 1.3, x = p.x + Math.sin(a) * far, z = p.z + Math.cos(a) * far; let s = -Math.abs(Math.cos(a - view) - 0.15) - (i < 12 ? 0 : 0.12) // square to the view, a touch nearer than the hero
    for (const c of ctx.spaces.world.colliders) { const dx = x - c.x, dz = z - c.z; if (Math.abs(dx) > 5 || Math.abs(dz) > 5) continue; if (c.kind === 'circle') { if (Math.hypot(dx, dz) < c.r + 0.36) s -= 3 } else { const cs = Math.cos(c.yaw ?? 0), sn = Math.sin(c.yaw ?? 0); if (Math.abs(dx * cs - dz * sn) < c.hx + 0.34 && Math.abs(dx * sn + dz * cs) < c.hz + 0.34) s -= 3 } }
    if (s > best) { best = s; v.set(x, 0, z) } }
  v.y = heightAt(v.x, v.z) + 0.06; return v
}
function away() { out = leaving = false; landed = 0; quiet = 0; count.clear(); heap?.clear(); if (box) { box.visible = false; box.scale.setScalar(1); box.rotation.z = 0 } }
function carryOff() {
  leaving = true; const n = [...count.values()].reduce((a, b) => a + b, 0), kinds = [...count].sort((a, b) => b[1] - a[1]); from.copy(box.position)
  if (n >= 6) ctx.ui.toast(`${n} in the basket: ${kinds.slice(0, 3).map(([id, k]) => `${k} ${ctx.items.get(id).name.toLowerCase()}`).join(', ')}${kinds.length > 3 ? ' and more' : ''}`, { icon: ctx.items.icon(kinds[0][0]), kind: 'good' })
  tween(0.5, k => { if (!leaving) return; const p = ctx.player.position, h = k < 0.35 ? 0 : (k - 0.35) / 0.65, e = h * h; box.position.set(from.x + (p.x - from.x) * e, from.y + ease.out(Math.min(1, k / 0.35)) * 0.45 + e * 0.15, from.z + (p.z - from.z) * e); box.scale.setScalar(1 - 0.85 * e); box.rotation.z = Math.sin(k * 14) * 0.06 }, () => { if (!leaving) return; V.copy(ctx.player.position).y += 0.55; sound('pick', V, 0.7, 0.8); if (n >= 6) sound('gem', V, 0.9, 0.35); ringPop(V, '#ffe9a8', 0.8 + Math.min(1, n * 0.05)); burst('leaf', V, { n: 6, speed: 1.3, up: 1.3, size: 0.09, life: 0.6, colors: ['#8fc24c', '#d6ec8a'] }); away() })
}
