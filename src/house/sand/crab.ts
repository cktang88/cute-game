/** A few hours after a castle was built a very small crab moves in. It lives behind the door, under the gate or at a window, comes out to look round when all is quiet, and is gone again as soon as somebody hurries. */
import * as THREE from 'three'
import type { Ctx, System } from '../../core/types.ts'
import { at, ball, tube } from '../../critters/body.ts'
import { sculpt } from '../../critters/creatures/crabs.ts'
import { type Castle, isBuilt, live, sand, work } from './castles.ts'
import { hash, isMould, type Op, SIZE } from './field.ts'

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), C = (h: string) => new THREE.Color(h), CORAL = C('#e88c6c'), CREAM = C('#fbe9cd'), DARK = C('#1c0f12'), BLUSH = C('#ff9d92'), T = C('#fff')
let geo: [THREE.BufferGeometry, THREE.BufferGeometry] | null = null
/** Body and the arm it waves with, 0.44 wide; drawn at a fifth of that. */
function shape(): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const skin = (_x: number, y: number, z: number, n: number[]) => { T.copy(CORAL).lerp(CREAM, THREE.MathUtils.smoothstep(0.03 - y + 0.02 * n[1], 0, 0.05)); return T.lerp(BLUSH, 0.9 * THREE.MathUtils.smoothstep(0.045 - Math.hypot(Math.abs(_x) - 0.118, (y - 0.09) * 1.3), 0, 0.03) * (z > 0.05 ? 1 : 0)) }
  const extra: [THREE.BufferGeometry, THREE.Color, number][] = []
  for (const s of [-1, 1]) { extra.push([at(ball(0.04, 1, 1.15, 0.75, 12), s * 0.07, 0.225, 0.075), DARK, 0.1], [at(ball(0.012, 1, 1, 0.5, 8), s * 0.07 - 0.012, 0.245, 0.104), C('#ffffff'), 0.2]); for (let i = 0; i < 3; i++) { const z = 0.06 - i * 0.07, l = 0.3 - Math.abs(i - 1) * 0.02; extra.push([tube([V(s * 0.16, 0.06, z), V(s * (l - 0.05), 0.09, z * 1.3), V(s * l, 0.0, z * 1.5)], t => 0.026 - 0.01 * t, 7, 6), CORAL, 0.45]) } }
  extra.push([tube([-0.035, -0.018, 0, 0.018, 0.035].map(x => V(x, 0.085 + 12 * x * x, 0.166 - x * x * 3)), 0.0045, 8, 5), DARK, 0.3])
  const claw = (k: number) => [{ bone: 0, a: [0, 0, 0] as const, r: [0.036, 0.036, 0.036] }, { bone: 0, a: [0, 0.062 * k, 0] as const, r: [0.056 * k, 0.056 * k, 0.046 * k], k: 0.03 }, { bone: 0, a: [-0.03 * k, 0.088 * k, 0] as const, b: [-0.032 * k, 0.142 * k, 0] as const, r: [0.034 * k, 0.024 * k], k: 0.02 }, { bone: 0, a: [0.03 * k, 0.088 * k, 0] as const, b: [0.034 * k, 0.13 * k, 0] as const, r: [0.026 * k, 0.018 * k], k: 0.012 }]
  const small = sculpt(claw(0.8).map(p => ({ ...p, a: [...p.a] as [number, number, number], ...(p.b ? { b: [...p.b] as [number, number, number] } : {}) })), 0.016, () => T.copy(CORAL).lerp(CREAM, 0.25)), arm = sculpt(claw(1.25).map(p => ({ ...p, a: [...p.a] as [number, number, number], ...(p.b ? { b: [...p.b] as [number, number, number] } : {}) })), 0.018, () => T.copy(CORAL).lerp(CREAM, 0.25))
  at(small, -0.2, 0.09, 0.11, 0.5, 0, 0.35); extra.push([small, T.copy(CORAL).lerp(CREAM, 0.2).clone(), 0.45])
  return [sculpt([{ bone: 0, a: [0, 0.11, 0], r: [0.21, 0.105, 0.155] }, { bone: 0, a: [0.07, 0.19, 0.04], r: [0.05, 0.05, 0.05], k: 0.04 }, { bone: 0, a: [-0.07, 0.19, 0.04], r: [0.05, 0.05, 0.05], k: 0.04 }], 0.021, skin, extra), arm]
}
interface Home { x: number; y: number; z: number; /** which way is out */ a: number; peep: boolean }
/** Where one could live in it: a door before a gate before a window before the foot of a tower. */
export function home(c: Castle): Home | null {
  const f = (k: Op['k']) => c.ops.filter(o => o.k === k), pick = (l: Op[]) => l[Math.floor(hash(c.id * 3.7) * l.length)], d = pick(f('door')); if (d) return { x: d.x, y: d.y, z: d.z, a: d.a, peep: false }
  const g = pick(f('gate').filter(o => o.y < 0.1)); if (g) { const s = Math.cos(g.a) * g.z + Math.sin(g.a) * g.x > 0 ? 1 : -1; return { x: g.x + Math.sin(g.a) * 0.06 * s, y: g.y, z: g.z + Math.cos(g.a) * 0.06 * s, a: g.a + (s < 0 ? Math.PI : 0), peep: false } }
  const w = pick(f('window')); if (w) return { x: w.x, y: w.y - 0.012, z: w.z, a: w.a, peep: true }
  const t = pick(c.ops.filter(o => isMould(o.k) && o.y < 0.1 && o.k !== 'wall')); if (!t) return null; const a = Math.atan2(t.x, t.z + 0.001), r = SIZE[t.k as 'tower'][0]; return { x: t.x + Math.sin(a) * r, y: t.y, z: t.z + Math.cos(a) * r, a, peep: false }
}
const now = (c: Ctx) => c.clock.day + c.clock.hour / 24, q = new THREE.Vector3()
const S = { c: null as Castle | null, h: null as Home | null, n: 0, g: null as THREE.Group | null, arm: null as THREE.Mesh | null, out: 0, want: 0, side: 0, go: 0, wait: 2, wave: 0, slow: 0, yaw: 0 }
const gone = () => { S.g?.removeFromParent(); S.c = null }
export const crabSystem: System = {
  name: 'sand crab',
  setup(ctx) { ctx.events.on('space', gone) },
  update(ctx, dt) {
    if (ctx.space.id !== 'world') return; const P = ctx.player.position
    if ((S.slow -= dt) < 0) { S.slow = 0.7; const c = sand.list.find(c => Math.hypot(c.x - P.x, c.z - P.z) < 12 && work.id !== c.id && c.melt < 0.02 && now(ctx) - c.day > 0.12 && isBuilt(c)) ?? null
      if (c !== S.c || c && c.ops.length !== S.n) { gone(); const h = c && home(c), l = c && live.get(c.id); if (c && h && l) { S.c = c; S.h = h; S.n = c.ops.length; S.out = 0; S.want = 0; S.wait = 3; S.side = S.go = 0; geo ??= shape(); if (!S.g) { S.g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }), b = new THREE.Mesh(geo[0], m); S.arm = new THREE.Mesh(geo[1], m); S.arm.position.set(0.19, 0.1, 0.1); b.castShadow = true; S.g.add(b, S.arm); S.g.name = 'sand crab' } S.g.scale.setScalar(h.peep ? 0.17 : 0.24); l.g.add(S.g) } } }
    if (!S.c || !S.g || !S.h) return; const h = S.h, fx = Math.sin(h.a), fz = Math.cos(h.a); q.set(S.c.x + h.x, S.c.y, S.c.z + h.z); const d = Math.hypot(q.x - P.x, q.z - P.z), v = Math.hypot(ctx.player.velocity.x, ctx.player.velocity.z), scared = v > 3.2 && d < 5 || v > 0.6 && d < 1.9
    if (scared) { S.want = 0; S.wait = 2.5 + hash(ctx.time) * 2; S.wave = 0 } else if ((S.wait -= dt) < 0) { S.wait = 2.5 + hash(ctx.time) * 4; const r = hash(ctx.time * 1.7); if (!S.want) S.want = 1; else if (r < 0.15) S.want = 0; else if (r < 0.62 && !h.peep) S.go = (hash(ctx.time * 2.3) - 0.5) * 0.5; else if (d < 5) S.wave = 1.5 }
    // back in the doorway before it goes in: sideways, as crabs do
    const back = !S.want && Math.abs(S.side) > 0.015, go = S.want ? S.go : 0, step = Math.max(-1, Math.min(1, (go - S.side) * 20)) * dt * (scared || !S.want ? 0.5 : 0.13); S.side += step; S.out += Math.max(-dt * 3, Math.min(dt * 0.9, (back ? 1 : S.want) - S.out)); const walks = Math.abs(step) > dt * 0.02, e = h.peep ? -0.055 + S.out * 0.05 : -0.09 + S.out * (0.15 + Math.abs(S.side) * 0.1)
    S.g.visible = S.out > 0.02; const look = d < 6 && !walks && S.out > 0.8 ? Math.max(-0.9, Math.min(0.9, Math.atan2(Math.sin(Math.atan2(P.x - q.x, P.z - q.z) - h.a), Math.cos(Math.atan2(P.x - q.x, P.z - q.z) - h.a)))) : 0; S.yaw += (look - S.yaw) * Math.min(1, dt * 5)
    S.g.position.set(h.x + fx * e + fz * S.side, h.y + (walks ? Math.abs(Math.sin(ctx.time * 26)) * 0.004 : 0) + Math.sin(ctx.time * 2.2) * 0.0008, h.z + fz * e - fx * S.side); S.g.rotation.set(0, h.a + S.yaw, walks ? Math.sin(ctx.time * 26) * 0.07 : 0)
    S.wave = Math.max(0, S.wave - dt); S.arm!.rotation.set(0.35 - (S.wave ? 0.5 : 0), 0, S.wave ? -0.35 + Math.sin(ctx.time * 11) * 0.4 : -0.35)
    if (S.out > 0.95 && d < 3.4 && !sand.told.includes('crab')) { sand.told.push('crab'); ctx.ui.toast(h.peep ? 'Somebody has taken the room with the window. Stand still, and it looks out.' : 'Somebody has moved in. Stand still, and it comes out.') }
  },
}
