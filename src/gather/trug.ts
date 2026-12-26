/** The harvest basket. It hops along beside you while you work down a bed, the crop tumbles in and heaps up, and when you stop it comes with you. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { heightAt } from '../world/layout.ts'
import { at, C, hash1, mix, n3, Sculpt, TAU, type P3, type Surf } from './geo.ts'
import { plantMat } from './materials.ts'
import { buildItem } from './models.ts'
import { burst, ease, owe, ringPop, sound, take, tween } from './fx.ts'

/** A willow basket about 0.9 m long: thin rods of peeled and unpeeled willow, an open band of crossed bows, a plaited rim, and a bound hoop to carry it by. */
export function trugModel(d = 0.8) {
  const s = new Sculpt(d), bark = C('#5c3426'), a = C('#80583f'), b = C('#a98769'), hi = C('#d0bda3'), dark = C('#3a2519'), L = 0.45, W = 0.31, H = 0.29, U = 28, TOP = 0.165, ROWS = d < 0.5 ? 9 : 12, wood: Surf = [0.24, 0.05, 0, 0]
  const R = (y: number) => 0.7 + 0.3 * Math.sin(Math.min(1, y / H) * 1.45), at3 = (q: number, y: number, o = 0): P3 => { const k = R(y); return [Math.sin(q) * (L * k + o), y, Math.cos(q) * (W * k + o)] }, willow = (h: number) => h < 0.3 ? mix(bark, a, h * 2) : h < 0.8 ? mix(a, b, (h - 0.3) * 1.6) : mix(b, hi, (h - 0.8) * 3)
  s.surface({ nu: 40, nv: 8, close: true, s: [0.02, 0, 0, 0], p: (u, v) => v < 0.35 ? [Math.sin(u * TAU) * L * R(0) * (v / 0.35), 0.03, Math.cos(u * TAU) * W * R(0) * (v / 0.35)] : at3(u * TAU, 0.03 + (v - 0.35) / 0.65 * (H - 0.05), -0.02), c: (_u, v) => mix(dark, bark, v * 0.35) }) // a dark lining, so the gaps between the rods read as gaps
  // a bed of straw, so the first things in lie high enough to see
  s.surface({ nu: 28, nv: 6, close: true, s: [0.05, 0.1, 0, 0], p: (u, v) => { const q = (1 - u) * TAU, y = 0.15 + 0.035 * (1 - v * v) + 0.012 * n3(Math.sin(q) * v * 9, 3, Math.cos(q) * v * 9), k = R(0.15) * v * 0.97; return [Math.sin(q) * L * k, y, Math.cos(q) * W * k] }, c: (u, v) => mix(C('#5e4522'), C('#a88443'), n3(u * 40, v * 9, 4)) })
  for (let i = 0; i < (d < 0.5 ? 60 : 170); i++) { const q = i * 2.4, k = Math.sqrt(hash1(i + 70)) * 0.8, h = hash1(i * 3 + 8); s.leaf({ m: at(Math.sin(q) * L * k, 0.158 + 0.03 * (1 - k * k) + h * 0.012, Math.cos(q) * W * k, 1.35 + hash1(i + 9) * 0.3, h * 40, 0), len: 0.13 + h * 0.08, w: 0.0045, bend: 0.5 - hash1(i + 5), fold: 0, belly: 0.5, tip: 0.3, veins: 0, nu: 2, nv: 3, c: mix(C('#b8934c'), C('#ecd58e'), hash1(i + 31)), s: [0.3, 0.2, 0, 0] }) }
  for (let r = 0; r < ROWS; r++) { const y = 0.012 + r / (ROWS - 1) * (TOP - 0.012), n = U * 3, h = hash1(r * 3 + 1), th = 0.0078 + hash1(r + 40) * 0.0026
    s.tube(Array.from({ length: n + 1 }, (_, i): P3 => { const q = i / n * TAU; return at3(q, y + 0.0035 * Math.sin(q * 3 + r * 2) + 0.002 * Math.sin(q * 11 + r), 0.011 * Math.cos(q * U / 2 + r * Math.PI)) }), th * (d < 0.5 ? 1.35 : 1), (_u, v) => { const k = Math.floor(v * 3.99 + h); return mix(mix(willow((h + hash1(r * 7 + k) * 0.45) % 1), dark, 0.42 - 0.42 * Math.cos(v * TAU * U / 2 + r * Math.PI)), hi, n3(v * 60, r, 1) * 0.22) }, { nu: 5, nv: n, s: wood }) }
  for (let i = 0; i < U; i++) { const q = i / U * TAU, c = willow(hash1(i * 5)); s.tube([at3(q, 0.0), at3(q, TOP * 0.5), at3(q, TOP + 0.01)], 0.008, mix(c, dark, 0.25), { nu: 4, nv: 3, s: wood })
    for (const e of [-1, 1]) for (const w of d < 0.5 ? [0] : [-0.018, 0.018]) s.tube([0, 0.3, 0.65, 1].map((t): P3 => at3(q + e * TAU / U * 1.9 * t + w, TOP + (H - TOP) * Math.sin(t * 1.571), 0.006 * e)), 0.0066, mix(c, e > 0 ? hi : bark, 0.25), { nu: 4, nv: 6, s: wood }) } // each upright splits in two and bows over its neighbours
  for (let f = 0; f < 3; f++) s.tube(Array.from({ length: 121 }, (_, i): P3 => { const q = i / 120 * TAU, t = q * 15 + f / 3 * TAU; return at3(q, H + 0.008 + 0.012 * Math.sin(t), 0.015 * Math.cos(t)) }), 0.0115, (_u, v) => mix(willow(0.3 + f * 0.27), dark, 0.22 - 0.22 * Math.sin(v * TAU * 15 + f / 3 * TAU)), { nu: 5, nv: 120, s: wood }) // the plait of the rim
  const hoop = (t: number): P3 => { const q = (t - 0.5) * 3.5; return [0, H * 0.72 + Math.cos(q) * 0.36 + 0.06, Math.sin(q) * W * 1.03] }, band = (t: number) => { const k = t * 34 % 1; return k < 0.13 ? 1 : 0 }
  s.tube(Array.from({ length: 15 }, (_, i) => hoop(i / 14)), t => 0.0195 * (1 - 0.05 * band(t)), (u, v) => mix(mix(mix(b, hi, hash1(Math.floor(v * 34)) * 0.7), a, 0.3 * n3(u * 6, v * 50, 2)), bark, band(v) * 0.85), { nu: 8, nv: 238, s: [0.3, 0.05, 0, 0] }) // wound with split cane
  for (const e of [-1, 1]) for (let k = 0; k < 4; k++) s.tube(Array.from({ length: 9 }, (_, i): P3 => { const q = i / 8 * TAU; return [Math.sin(q) * 0.034 + (k - 1.5) * 0.005, H - 0.03 + k * 0.016 + Math.cos(q) * 0.008 * (k & 1 ? 1 : -1), e * W * 1.0 + Math.cos(q) * 0.033] }), 0.0068, willow(0.5 + k * 0.13), { nu: 4, nv: 14, s: wood })
  return s.geometry()
}
const ROUND = new Set(['tomato', 'pumpkin', 'cabbage', 'moon-melon', 'apple', 'plum']), MOST = 30, REST = 1.5 // models shown in the heap; seconds without a new thing before it comes to you
let ctx: Ctx, box: THREE.Group, heap: THREE.Group, out = false, leaving = false, quiet = 0, flying = 0, /** 0 to 1 as it arrives */ born = 1, hop = 1, bounce = 9, landed = 0
const from = new THREE.Vector3(), to = new THREE.Vector3(), count = new Map<string, number>(), V = new THREE.Vector3(), V2 = new THREE.Vector3()
export const trug = {
  get out() { return out }, get heaped() { return landed },
  setup(c: Ctx) { ctx = c; box = new THREE.Group(); box.name = 'gather:trug'; heap = new THREE.Group(); const m = new THREE.Mesh(trugModel(c.quality === 'low' ? 0.35 : 0.8), plantMat); m.castShadow = c.quality !== 'low'; m.receiveShadow = true; box.add(m, heap); box.visible = false; c.spaces.world.scene.add(box); c.events.on('space', () => away()) },
  /** Something from the bed goes in: it jumps out of `p`, falls into the heap, and is yours as it lands. */
  drop(id: string, p: THREE.Vector3, o: { delay?: number; size?: number; up?: number } = {}) {
    if (!out || leaving) { away(); out = true; box.visible = true; spot(box.position); hop = 1; bounce = 9; born = 0; box.scale.setScalar(0.01); box.rotation.set(0, ctx.player.yaw + Math.PI / 2, 0); sound('place', box.position, 1.1, 0.5) }
    const here = owe(id); quiet = 0; flying++; const m = buildItem(id, 1), S = Math.min(0.27, (o.size ?? 0.3) * (/berry|cherry|acorn|nut/.test(id) ? 0.5 : 0.76) * (0.9 + hash1(landed + flying + 1) * 0.3)) /* no two the same size */, start = p.clone(), q = landed + flying - 1; m.visible = false; ctx.spaces.world.scene.add(m)
    const end = new THREE.Vector3(), { rest, lie } = settle(id, S, q, m)
    tween(0.46, k => {
      m.visible = true; end.copy(rest).applyAxisAngle(UP, box.rotation.y).add(box.position); m.position.lerpVectors(start, end, k); m.position.y += Math.sin(k * Math.PI) * (o.up ?? 0.95) + (1 - k) * 0.1
      // it turns into exactly the pose it will lie in, so nothing jumps as it lands
      const st = 1 + 0.3 * Math.cos(k * Math.PI) * (1 - k), s = S * Math.min(1, 0.45 + k * 4); m.scale.set(s / Math.sqrt(st), s * st, s / Math.sqrt(st)); m.rotation.set(lie[0] * k, box.rotation.y * k + lie[1] + (1 - k) * -4.5, lie[2] * k)
    }, () => {
      m.removeFromParent(); flying--; here(); count.set(id, (count.get(id) ?? 0) + 1); take(id, 1, end.lengthSq() ? end : start)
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
const packed: { x: number; y: number; z: number; r: number }[] = [], EL = new THREE.Euler(), BB = new THREE.Box3(), B2 = new THREE.Box3()
/** Where the next thing comes to lie: the lowest free place, resting on the straw or on what is there already, clear of the rim and the hoop. */
function settle(id: string, S: number, q: number, m: THREE.Object3D) {
  const round = ROUND.has(id.replace('perfect-', '')), lie = round ? [(hash1(q) - 0.5) * 0.9, hash1(q + 3) * 6, (hash1(q + 5) - 0.5) * 0.9] : [1.3 + hash1(q) * 0.35, hash1(q + 3) * 6, (hash1(q + 5) - 0.5) * 0.5]
  BB.makeEmpty(); for (const o of m.children) { const g = (o as THREE.Mesh).geometry; if (!g.boundingBox) g.computeBoundingBox(); BB.union(B2.copy(g.boundingBox!)) } BB.getSize(V); const c = BB.getCenter(V2).clone().multiplyScalar(S).applyEuler(EL.set(lie[0], lie[1], lie[2])), r = Math.cbrt(V.x * V.y * V.z) * 0.5 * S * (round ? 0.94 : 0.8) // as a ball of about its bulk
  let best = 9, bx = 0, by = 0, bz = 0
  for (let i = 0; i < 60; i++) { const a = i * 2.39996 + q, k = Math.sqrt((i + 0.5) / 60), x = Math.sin(a) * k * Math.max(0.02, 0.41 - r), z = Math.cos(a) * k * Math.max(0.02, 0.275 - r); let y = 0.165 + r * 0.7
    for (const o of packed) { const d = Math.hypot(o.x - x, o.z - z), t = (o.r + r) * 0.86; if (d < t) y = Math.max(y, o.y + Math.sqrt(t * t - d * d)) }
    const hoop = Math.abs(x) < r + 0.02 && Math.hypot(z, (y - 0.27) * 0.86) + r > 0.31 ? 0.25 : 0, s = y + hoop + k * k * 0.05 * (y > 0.3 ? 1 : 0); if (s < best) { best = s; bx = x; by = y; bz = z } }
  packed.push({ x: bx, y: by, z: bz, r }); return { rest: new THREE.Vector3(bx, by, bz).sub(c), lie }
}
/** On open ground beside the hero, on whichever side the camera sees best: never in a bed, never hidden behind them. */
function spot(v: THREE.Vector3) {
  const m = ctx.player.velocity, p = V2.copy(ctx.player.position).addScaledVector(m, 0.35), e = ctx.cam.camera.position, view = Math.atan2(e.x - p.x, e.z - p.z); let best = -9 // where the hero is going, not where they were
  for (let i = 0; i < 24; i++) { const a = view + i * Math.PI / 6, far = i < 12 ? 0.95 : 1.3, x = p.x + Math.sin(a) * far, z = p.z + Math.cos(a) * far; let s = -Math.abs(Math.cos(a - view) - 0.15) - (i < 12 ? 0 : 0.12) // square to the view, a touch nearer than the hero
    for (const c of ctx.spaces.world.colliders) { const dx = x - c.x, dz = z - c.z; if (Math.abs(dx) > 5 || Math.abs(dz) > 5) continue; if (c.kind === 'circle') { if (Math.hypot(dx, dz) < c.r + 0.36) s -= 3 } else { const cs = Math.cos(c.yaw ?? 0), sn = Math.sin(c.yaw ?? 0); if (Math.abs(dx * cs - dz * sn) < c.hx + 0.34 && Math.abs(dx * sn + dz * cs) < c.hz + 0.34) s -= 3 } }
    if (s > best) { best = s; v.set(x, 0, z) } }
  v.y = heightAt(v.x, v.z) + 0.06; return v
}
function away() { out = leaving = false; landed = 0; quiet = 0; count.clear(); packed.length = 0; heap?.clear(); if (box) { box.visible = false; box.scale.setScalar(1); box.rotation.z = 0 } }
function carryOff() {
  leaving = true; const n = [...count.values()].reduce((a, b) => a + b, 0), kinds = [...count].sort((a, b) => b[1] - a[1]); from.copy(box.position)
  if (n >= 6) ctx.ui.toast(`${n} in the basket: ${kinds.slice(0, 3).map(([id, k]) => `${k} ${ctx.items.get(id).name.toLowerCase()}`).join(', ')}${kinds.length > 3 ? ' and more' : ''}`, { icon: ctx.items.icon(kinds[0][0]), kind: 'good' })
  tween(0.5, k => { if (!leaving) return; const p = ctx.player.position, h = k < 0.35 ? 0 : (k - 0.35) / 0.65, e = h * h; box.position.set(from.x + (p.x - from.x) * e, from.y + ease.out(Math.min(1, k / 0.35)) * 0.45 + e * 0.15, from.z + (p.z - from.z) * e); box.scale.setScalar(1 - 0.85 * e); box.rotation.z = Math.sin(k * 14) * 0.06 }, () => { if (!leaving) return; V.copy(ctx.player.position).y += 0.55; sound('pick', V, 0.7, 0.8); if (n >= 6) sound('gem', V, 0.9, 0.35); ringPop(V, '#ffe9a8', 0.8 + Math.min(1, n * 0.05)); burst('leaf', V, { n: 6, speed: 1.3, up: 1.3, size: 0.09, life: 0.6, colors: ['#8fc24c', '#d6ec8a'] }); away() })
}
