/** Bedded cliffs for Veil Falls and Silver Thread's gorge. The height grid can only slope, so these shells hang real beds of stone on it: broken blocks, treads you can see the top of, undercuts with shade below. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { GORGE, clamp, fbm, heightAt, lerp, noise, pathDist, rng, smooth } from './layout.ts'
import { ledges, raise } from './rock/cliff.ts'
import type { V3 } from './rock/solid.ts'
import type { Block } from './rock/stack.ts'
import { shadowProxy, shadowRule } from './sun.ts'
import { terrainMaterial } from './terrain.ts'

/** A stretch of cliff seen along s: `at(s)` stands in the open, `into(s)` points level into the hill, `jut(s, y)` says how boldly the rock may stand out there (0 hides it in the ground). */
interface Face { s0: number; s1: number; y0: number; y1: number; reach: number; seed: number; flip: boolean; at(s: number): readonly [number, number]; into(s: number): readonly [number, number]; jut(s: number, y: number): number }
interface Bed { y: number; h: number; joints: number[]; out: number[]; tone: number[]; yaw: number[]; lean: number[]; cleft: number[]; set: number }

function beds(f: Face): Bed[] {
  const R = rng(f.seed), all: Bed[] = []; let y = f.y0, thick = false
  while (y < f.y1) { // a few massive beds with thin, crumbling ones between them
    thick = thick ? R() < .3 : R() < .72; const h = thick ? 2.2 + 5 * R() * R() + R() : .4 + .9 * R(), joints: number[] = [], out: number[] = [], tone: number[] = [], yaw: number[] = [], lean: number[] = [], cleft: number[] = [], w = thick ? 7.2 : 3.4; let s = f.s0 - 3 * R()
    while (s < f.s1 + 6) { joints.push(s); out.push((R() - .5) * (thick ? 1.7 : 1) - (R() < .14 ? 1.5 : 0)); tone.push(R()); yaw.push((R() - .5) * .62); lean.push((R() - .42) * .55); cleft.push(R() < .4 ? .06 : .2 + .5 * R()); s += w * (.22 + 2.3 * R() * R() * R() + .5 * R()) }
    all.push({ y, h, joints, out, tone, yaw, lean, cleft, set: thick ? .55 + .5 * R() : -.35 - .45 * R() }); y += h
  }
  return all
}
const ROWS: [number, number][] = [[0, -.62], [.05, -.12], [.13, 0], [.36, .03], [.62, .02], [.86, 0], [.95, -.09], [1, -.34]], ROWS_LOW: [number, number][] = [[0, -.5], [.1, 0], [.88, 0], [1, -.3]]

function shell(f: Face, step: number, rows: [number, number][], shrink = 0) {
  const layers = beds(f), n = Math.round((f.s1 - f.s0) / step) + 1, nr = layers.length * rows.length, D = .35, nd = Math.ceil(f.reach / D), P: number[] = [], T: number[] = [], ok: number[] = [], I: number[] = []
  // for each column: how far in from the open the ground first stands above a height
  const prof: { far: Float32Array; top: number }[] = []
  for (let i = 0; i < n; i++) { const s = f.s0 + i * step, [ax, az] = f.at(s), [dx, dz] = f.into(s), far = new Float32Array(Math.ceil(f.y1 - f.y0) + 8).fill(1e3); let top = -99
    for (let k = 0; k <= nd; k++) { const h = heightAt(ax + dx * k * D, az + dz * k * D); if (h > top) { for (let q = Math.max(0, Math.ceil(top - f.y0 + 2)); q <= h - f.y0 + 2 && q < far.length; q++) far[q] = k * D - (k ? D * (h - (q + f.y0 - 2)) / Math.max(h - top, .01) : 0); top = h } } prof.push({ far, top }) }
  const depth = (i: number, y: number) => { const a = prof[clamp(i, 0, n - 1)], q = clamp(Math.min(y, a.top - .3) - f.y0 + 2, 0, a.far.length - 2), k = Math.floor(q), u = q - k, A = a.far[k], B = a.far[k + 1]; return B > 900 ? A : lerp(A, B, u) }
  // a few clefts run through every bed, so the wall falls into towers instead of courses
  const C = rng(f.seed + 5), clefts: number[][] = []; for (let s = f.s0 + 4 + 5 * C(); s < f.s1; s += 7 + 9 * C()) clefts.push([s, .5 + .8 * C(), .9 + 1.3 * C(), (C() - .5) * .16])
  const soft = (i: number, y: number) => (depth(i - 2, y) + depth(i - 1, y) + 2 * depth(i, y) + depth(i + 1, y) + depth(i + 2, y)) / 6
  layers.forEach((b, li) => {
    // pull the two nearest columns to either side of every joint so the break is a clean cleft
    const S = Array.from({ length: n }, (_, i) => f.s0 + i * step), edge = new Uint8Array(n); for (const j of b.joints) { const k = Math.floor((j - f.s0) / step); if (k > 0 && k < n - 2) { S[k] = j - .05; S[k + 1] = j + .05; edge[k] = edge[k + 1] = 1 } }
    rows.forEach(([v, set], ri) => { for (let i = 0; i < n; i++) {
      const s = S[i]; let q = 0; while (q < b.joints.length - 1 && b.joints[q + 1] <= s) q++
      const warp = (noise(s * .07 + f.seed, 2.5) - .5) * 3.2 + (noise(s * .31, f.seed + li * .02) - .5) * .5, yb = b.y + warp, one = smooth(.50, .60, noise(s * .075 + f.seed * 3, li * .9 + .5)), y = yb + v * b.h - (v > .9 ? b.tone[q] * .32 * Math.min(b.h, 2.4) * (1 - one) : 0), top = prof[i].top, low = soft(i, Math.max(yb, f.y0 - 1)), high = soft(i, yb + b.h), jut = f.jut(s, y)
      const steep = smooth(6.5, 3.2, low - 0 > high ? low - high : high - low), show = Math.min(steep, 1) * smooth(top + .4, top - .8, y) * smooth(0, .25, jut)
      const bulge = (fbm(s * .085 + f.seed, y * .045, 3) - .42) * 6.4, wide = (b.joints[q + 1] ?? s + 2) - b.joints[q], mid = s - b.joints[q] - wide / 2, cs = Math.abs(noise(s * .62 + li * 7, y * .5 + b.tone[q] * 9) - .5) * -.9 + .16, chip = Math.max(0, Math.abs(mid) / wide + Math.abs(v - .5) * .9 - (.62 + .3 * b.tone[q])) * 1.5, grain = cs - chip
      let out = (Math.max(bulge, -.6) + lerp(b.out[q] + b.set + clamp(mid * b.yaw[q], -.8, .8) - (v - .5) * b.h * b.lean[q] * .6, .35, one * .9)) * jut + .1 + .45 * jut + set * (.3 + .7 * jut) * (1 - one * .85) + grain - edge[i] * b.cleft[q] * (1 - one * .8) * Math.min(1, jut + .2) - shrink; for (const [cs0, cw, cd, tilt] of clefts) { const e = Math.abs(s - cs0 - tilt * (y - f.y0) - (noise(y * .5, cs0) - .5) * 1.2); if (e < cw * 2) out -= cd * smooth(cw * 1.6, cw * .5, e) * jut }
      out = lerp(-1.6, out, show)
      const d = lerp(soft(i, y), low, show) - out, [ax, az] = f.at(s), [dx, dz] = f.into(s); P.push(ax + dx * d, Math.min(y, top + .15), az + dz * d)
      T.push(clamp(lerp(Math.min(.42 + .58 * smooth(0, .3, v), v > .99 ? .4 : 1), 1, one * .5) * (1 - .7 * edge[i] * b.cleft[q] * (1 - one)), 0, 1), b.tone[q]); ok.push(show > .02 && y > f.y0 - 3 ? 1 : 0)
    } })
  })
  for (let j = 1; j < nr; j++) for (let i = 1; i < n; i++) { const a = j * n + i, b = a - 1, c = a - n, d = c - 1; if (!(ok[a] || ok[b] || ok[c] || ok[d])) continue; if (f.flip) I.push(d, b, a, d, a, c); else I.push(d, a, b, d, c, a) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aRock', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); return g
}

export { ledges }

/** The two great columns left of the falls came out as twins: one is broken off lower and slants to the pool, the other has lost the whole of its outer shoulder. */
function hew(blocks: Block[]) {
  const cut = (x: number, z: number, n: V3, at: V3) => { const l = Math.hypot(...n), u = n.map(v => v / l) as V3; for (const b of blocks) if (!b.loose && Math.hypot(b.x - x, b.z - z) < 1.6) { b.solids = b.solids.map(k => [...k, { n: u, d: u[0] * at[0] + u[1] * at[1] + u[2] * at[2], w: 1 }]); b.y1 = Math.min(b.y1, at[1] + b.w * .3) } }
  cut(102, -135.3, [.30, .93, .22], [102, 20.5, -135.3]); cut(102, -135.3, [-.62, .30, .72], [100.2, 15.5, -132.4])
  cut(100.2, -142.4, [-.80, .52, .30], [97.6, 23, -140])
}

export function createCliffs(ctx: Ctx, grp: THREE.Group, lip: THREE.Vector2, out: THREE.Vector2, side: THREE.Vector2) {
  const low = ctx.quality === 'low', mat = terrainMaterial(ctx, false, true, true), faces: [string, Face][] = []
  // Veil Falls: both wings of the wall, stacked from the stone kit
  const at = (s: number) => [lip.x + side.x * s + out.x * 17, lip.y + side.y * s + out.y * 17] as const, into = () => [-out.x, -out.y] as const, wet: [number, number, number] = [130.8, -118.6, 15]
  for (const [name, s0, s1, seed] of [['Veil cliff west', -56, -6.4, 5], ['Veil cliff east', 8.2, 60, 11]] as const) raise(ctx, grp, name, { s0, s1, seed, reach: 30, tall: 8, wide: 6, size: s => lerp(.28, 1, smooth(-57, -37, s) * smooth(66, 48, s)), at, into, h: heightAt, hew: seed === 5 ? hew : undefined }, { wet })
  // the gorge: one shell on each side, from the mouth up past the second step
  const [c, sn] = GORGE.dir; for (const w of [-1, 1]) faces.push([w < 0 ? 'Gorge cliff south' : 'Gorge cliff north', { s0: 185, s1: 234, y0: 12, y1: 78, reach: 16, seed: 23 + w, flip: w > 0, at: r => GORGE.at(r, GORGE.mid(r)), into: () => [-sn * w, c * w], jut: r => smooth(185, 190, r) * smooth(234, 229, r) * lerp(lerp(.35, 1, smooth(190, 199, r)), .42, smooth(203, 213, r)) }])
  for (const [name, f] of faces) {
    const m = new THREE.Mesh(shell(f, low ? 1.1 : .5, low ? ROWS_LOW : ROWS), mat); m.name = name; m.receiveShadow = true; grp.add(m)
    { const p = m.geometry.attributes.position, nn = m.geometry.attributes.normal; let next = 0; for (let i = 0; i < p.count; i++) if (nn.getY(i) > .72 && --next < 0) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y > heightAt(x, z) + .4) { ledges.push([x, y, z]); next = 6 } } }
    // stand the player off wherever the foot of the shell comes out past the ground it hangs on
    const p = m.geometry.attributes.position, seen = new Set<string>()
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), key = `${Math.round(x)},${Math.round(z)}`; if (seen.has(key)) continue; const h = heightAt(x, z); if (y < h + .3 || y > h + 1.5 || h > 22 || pathDist(x, z) < 2.2) continue; seen.add(key); ctx.spaces.world.colliders.add({ kind: 'circle', x, z, r: .6, y0: h - 1, y1: y + 1.5 }) }
    const cast = shadowProxy(new THREE.Mesh(shell(f, low ? 1.6 : 1, ROWS_LOW, .12), new THREE.MeshBasicMaterial())); cast.name = name + ':shadow'; if (low) shadowRule(cast, { within: 45 }); grp.add(cast)
  }
}
