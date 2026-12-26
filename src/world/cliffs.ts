/** Cliffs for Veil Falls and Silver Thread's gorge. The height grid can only slope; the stone kit stands real masses of rock in front of it. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { GORGE, heightAt, lerp, smooth } from './layout.ts'
import { rng } from './maths.ts'
import { blunt, crack } from './rock/kit.ts'
import { ledges, raise } from './rock/cliff.ts'
import type { V3 } from './rock/solid.ts'
import type { Block } from './rock/stack.ts'

export { ledges }

/** The two great columns left of the falls came out as twins: one is broken off lower and slants to the pool, the other has lost the whole of its outer shoulder. */
function broken(blocks: Block[]) {
  const r = rng(62), done = new Set<Block>(); for (const b of blocks) b.solids = b.solids.map(c => blunt(r, c))
  blocks.forEach((b, i) => { if (done.has(b) || b.loose || b.w < 4 || b.y1 - b.y0 < 4.5) return; const wall = blocks[i + 1]?.w > b.w && Math.hypot(blocks[i + 1].x - b.x, blocks[i + 1].z - b.z) < b.w ? blocks[i + 1] : null, k = crack(r, b.solids[0], b.yaw, wall?.solids)
    b.solids = k.parts.map(c => blunt(r, c)); if (wall) { wall.solids = k.behind; done.add(wall) } })
}
function hew(blocks: Block[]) {
  const cut = (x: number, z: number, n: V3, at: V3) => { const l = Math.hypot(...n), u = n.map(v => v / l) as V3; for (const b of blocks) if (!b.loose && Math.hypot(b.x - x, b.z - z) < 1.6) { b.solids = b.solids.map(k => [...k, { n: u, d: u[0] * at[0] + u[1] * at[1] + u[2] * at[2], w: 1 }]); b.y1 = Math.min(b.y1, at[1] + b.w * .3) } }
  cut(102, -135.3, [.30, .93, .22], [102, 20.5, -135.3]); cut(102, -135.3, [-.62, .30, .72], [100.2, 15.5, -132.4])
  cut(146.75, -113.75, [-.33, 0, .944], [146.4, 7, -112.6]) // a buried stone whose corner stood out of the turf like a tooth
  cut(100.2, -142.4, [-.80, .52, .30], [97.6, 23, -140])
}

export function createCliffs(ctx: Ctx, grp: THREE.Group, lip: THREE.Vector2, out: THREE.Vector2, side: THREE.Vector2) {
  // Veil Falls: both wings of the wall, stacked from the stone kit
  const at = (s: number) => [lip.x + side.x * s + out.x * 17, lip.y + side.y * s + out.y * 17] as const, into = () => [-out.x, -out.y] as const, wet: [number, number, number] = [130.8, -118.6, 15]
  for (const [name, s0, s1, seed] of [['Veil cliff west', -56, -6.4, 5], ['Veil cliff east', 8.2, 60, 11]] as const) raise(ctx, grp, name, { s0, s1, seed, reach: 30, tall: 8, wide: 6, size: s => lerp(.28, 1, smooth(-57, -37, s) * smooth(66, 48, s)), at, into, h: heightAt, hew }, { wet })
  // Silver Thread's gorge: the same stone on both sides of the water, from the mouth up past the second step
  const [c, sn] = GORGE.dir, foot = GORGE.at(GORGE.basin + 5, GORGE.mid(GORGE.basin + 5)), across = (x: number, z: number) => { const r = x * c + z * sn; return Math.abs(z * c - x * sn - GORGE.mid(r)) - lerp(7.5, 3.6, smooth(205, 216, r)) }
  for (const w of [-1, 1]) raise(ctx, grp, w < 0 ? 'Gorge cliff south' : 'Gorge cliff north', { s0: 186, s1: 223, seed: 23 + w, reach: 24, tall: 12, wide: 8, deep: .6, fill: 2, hew: broken, size: s => lerp(.45, 1, smooth(185, 196, s)), at: r => GORGE.at(r, GORGE.mid(r)), into: () => [-sn * w, c * w], h: heightAt, free: (x, z, r) => across(x, z) > r * .55 }, { wet: [foot[0], foot[1], 17] })
}
