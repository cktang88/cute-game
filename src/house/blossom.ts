/**
 * A white wall at the upper end of Blossom Walk, with a round gate and two pierced windows. The goat's stones run through the gate and one sees them go on up the mountain inside the circle;
 * the way to the cleft (src/through) passes through it as well. The left window looks at the cleft, the right one along the wood. Nobody says a word about it.
 * Made of the same pieces as the one Sable sells (items/jiangnan.ts), at the size such a wall really has.
 */
import * as THREE from 'three'
import type { Collider, Ctx } from '../core/types.ts'
import { clearGround } from '../world/flora/api.ts'
import { removeShrubs } from '../world/flora/scatter.ts'
import { Build, WOODS } from './geo.ts'
import { FURN } from './items/kit.ts'
import { D, TOP, foot, leaner, pierced, wall } from './items/jiangnan.ts'
export const GATE = { x: -57, z: 187.6, yaw: -0.12, k: 1.35 }
/** What stands there from west to east, middle and width in the wall's own metres. */
const PARTS: [kind: 'plain' | 'rings' | 'ice' | 'gate', w: number][] = [['plain', 0.5], ['rings', 1.6], ['gate', 3], ['plain', 0.35], ['ice', 1.6], ['plain', 0.4]]
const WEST = -3.6, HALF = 0.56 /* half the opening at the height of a small animal */
let ctx: Ctx, built: THREE.Object3D | null = null, y = 0
function build() {
  const b = new Build(), opt = (next: [boolean, boolean]) => ({ cloth: WOODS.oak, cloth2: WOODS.oak, wood: WOODS.oak, lit: false, next }); let x = WEST
  leaner(() => PARTS.forEach(([kind, w], i) => { const next: [boolean, boolean] = [i > 0, i < PARTS.length - 1]; b.push(x + w / 2, 0, 0); if (kind === 'plain') { wall(b, w, () => { }, 1.3, () => 0, next); foot(b, -w / 2, w / 2) } else if (kind === 'gate') FURN.get('moon-gate')!.build(b, opt(next)); else pierced(b, next, kind === 'ice'); b.pop(); x += w }))
  // it goes on into the ground, which falls away a little to the west
  b.mat({ c: '#8d8f88', c2: '#6f7a62', r: 0.95, l: 'stone' }).box(x - WEST - 0.02, 0.5, D + 0.07, (x + WEST) / 2, -0.5, 0, { b: 0.01 })
  const g = b.done(); g.name = 'moon gate wall'; g.position.set(GATE.x, y, GATE.z); g.rotation.y = GATE.yaw; g.scale.setScalar(GATE.k); g.updateMatrixWorld(true); return g
}
export function setupBlossom(c: Ctx) {
  ctx = c; const W = ctx.spaces.world, k = GATE.k, co = Math.cos(GATE.yaw), si = Math.sin(GATE.yaw), at = (u: number, v = 0) => [GATE.x + (u * co + v * si) * k, GATE.z + (-u * si + v * co) * k] as const; y = W.groundAt(GATE.x, GATE.z) - 0.1
  const end = WEST + PARTS.reduce((t, p) => t + p[1], 0), mid = WEST + PARTS.slice(0, 2).reduce((t, p) => t + p[1], 0) + 1.5, solid = (a: number, e: number) => { const [x, z] = at((a + e) / 2); W.colliders.add({ kind: 'box', x, z, hx: (e - a) / 2 * k, hz: (D / 2 + 0.03) * k, yaw: GATE.yaw, y0: y - 1, y1: y + (TOP + 0.45) * k, noClimb: true } as Collider) }
  solid(WEST, mid - HALF); solid(mid + HALF, end)
  for (let u = WEST; u <= end; u += 0.3) { const [x, z] = at(u); clearGround(x, z, 0.42) } for (let v = -1.2; v <= 1.2; v += 0.4) { const [x, z] = at(mid, v); clearGround(x, z, 0.6) } removeShrubs(...at(mid), 2.2); for (const u of [WEST + 0.8, end - 1]) removeShrubs(...at(u), 1.3)
}
/** Built when somebody comes near enough to see it, put out when nobody can. */
export function tickBlossom() { const p = ctx.player.position, d = ctx.space.id === 'world' ? Math.hypot(p.x - GATE.x, p.z - GATE.z) : 999; if (!built && d < 120) ctx.spaces.world.scene.add(built = build()); if (built) built.visible = d < 170 }
