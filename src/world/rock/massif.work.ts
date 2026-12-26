/** The mountains of the rim, worked out away from the frame: the kit's own stone and weathering at a fifth of the size, then blown up. */
import { clamp, rng } from '../maths.ts'
import { type Packed, pack } from './detail.ts'
import { wear } from './weather.ts'
import { type Cut, hull, mesh, unit } from './solid.ts'
import { block, blunt, cleave } from './kit.ts'
import { type Block, placed, skinSlowly } from './stack.ts'

/** Ground in metres, `side` points a row, `step` apart, and how much room there is at each before a path, a road or water. */
export interface Rim { ground: Float32Array; room: Float32Array; side: number; step: number; /** real metres to one of the kit's */ unit: number; /** no mountains nearer to the middle than this */ inner: number; low: boolean; /** masses to stand first, before the rest is filled in, all looking the same way: middle, width, depth, how far above the ground there, and on which side (-1, 1) a corner has come down */ great: [x: number, z: number, w: number, d: number, rise: number, broken: number][]; yaw: number; parts: number; /** single boulders: middle and width */ wedged: [x: number, z: number, s: number][] }
export interface Massif { tiles: { near: Packed; far: Packed; shade: Packed }[]; blocks: Block[] }

export const FIRM = 1.87
export function carve(q: Rim): Massif {
  const was = wear.firm; wear.firm = FIRM; try { return cut(q) } finally { wear.firm = was }
}
function cut(q: Rim): Massif {
  const half = (q.side - 1) / 2 * q.step, U = q.unit
  const read = (A: Float32Array, x: number, z: number) => { const u = clamp((x * U + half) / q.step, 0, q.side - 1.001), v = clamp((z * U + half) / q.step, 0, q.side - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * q.side + i; return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + q.side] * (1 - a) + A[k + q.side + 1] * a) * b }
  const h = (x: number, z: number) => read(q.ground, x, z) / U, r = rng(71), r2 = rng(19) /* for what is done to them afterwards, so that no mountain changes its shape by it */, blocks: Block[] = [], C = 4, near = new Map<string, Block[]>()
  const around = (x: number, z: number) => near.get(Math.floor(x / C) + ',' + Math.floor(z / C)) ?? [], covered = (x: number, y: number, z: number) => around(x, z).some(b => b.solids.some(k => k.every(c => c.n[0] * x + c.n[1] * y + c.n[2] * z < c.d - .1)))
  // every steep piece of ground, the highest first: each gets a buttress turned down the slope, unless one already hides it
  const steep: [number, number, number][] = []; for (let j = 2; j < q.side - 2; j++) for (let i = 2; i < q.side - 2; i++) { const k = j * q.side + i, x = i * q.step - half, z = j * q.step - half, R = Math.hypot(x, z); if (R < q.inner || R > 335 || q.room[k] <= 0) continue
    const G = q.ground, s = Math.max(Math.abs(G[k + 2] - G[k - 2]), Math.abs(G[k + 2 * q.side] - G[k - 2 * q.side])) / (4 * q.step), lo = Math.min(G[k + 2], G[k - 2], G[k + 2 * q.side], G[k - 2 * q.side]); if (s > .85 || G[k] - lo > 5) steep.push([x / U, z / U, G[k] / U + r() * .8]) }
  steep.sort((a, b) => b[2] - a[2])
  for (const [size0, gap] of [[0, 0], [3.8, 5], [2.5, 3.1], [1.6, 2.1], [.9, 1.1]] as const) { const set: Block[] = []
    for (const it of size0 ? steep : q.great) { const [x, z] = it, first = !size0, [, , W, D, rise, broken] = first ? it as Rim['great'][number] : [0, 0, 0, 0, 0, 0], size = size0 || (W + D) / 4, ground = h(x, z); if (!first && (covered(x, ground, z) || set.some(b => { const X = x - b.x, Z = z - b.z, down = X * Math.sin(b.yaw) + Z * Math.cos(b.yaw), side = X * Math.cos(b.yaw) - Z * Math.sin(b.yaw); return side * side + down * down * (down > 0 ? .30 : .8) < gap * gap }))) continue
      const e = size * .8, gx = h(x + e, z) - h(x - e, z), gz = h(x, z + e) - h(x, z - e), yaw = first ? q.yaw + (r() - .5) * .16 : Math.atan2(-gx, -gz), fx = Math.sin(yaw), fz = Math.cos(yaw), w = W || size * (1.5 + .8 * r()), d = D || size * (2.0 + .6 * r()), fwd = first ? 0 : size * .35
      if (!first && read(q.room, x, z) < size * U * .8) continue
      let hi = ground, lo = ground; for (let a = 0; a < 8; a++) { const c = Math.cos(a * .785), s = Math.sin(a * .785); hi = Math.max(hi, h(x + c * size * .35, z + s * size * .35)); lo = Math.min(lo, h(x + fx * size * .4 + c * size, z + fz * size * .4 + s * size)) }
      let clear = true; { const mx = x + fx * size * .35, mz = z + fz * size * .35; for (let a = 0; a < 25 && clear; a++) { const u = (a % 5 - 2) * .29 * w, v = (Math.floor(a / 5) - 2) * .29 * d; if (read(q.room, mx + fz * u + fx * v, mz - fx * u + fz * v) < 3.5) clear = false } }
      const top = first ? ground + rise : hi + size * (size > 3 ? .2 + .45 * r() : .10 + .45 * r()), y0 = lo - size * 1.5, H = top - y0; if (H < size * 1.1 || !clear && !first) continue
      const cx = x + fx * fwd, cz = z + fz * fwd, small = Math.min(w, H, d); let c = block(r, [w, H, d], { lean: .10, corners: 2 + Math.floor(r() * 3), flakes: 1 + Math.floor(r() * 3), taper: .10 + .10 * r() })
      for (let n = 0; n < 2; n++) { const a = (n ? 1 : -1) * (.5 + .5 * r()), u = unit([a, .55 + .7 * r(), .25 + .5 * r()]); let m = -1e9; for (const p of hull(c, .01).at) m = Math.max(m, p[0] * u[0] + p[1] * u[1] + p[2] * u[2]); c = [...c, { n: u, d: m - small * (.14 + .34 * r()), w: 1.3 }] } // slanting shoulders: no two tops alike
      if (broken) { const u = unit([broken * .75, .55, .62]); let m = -1e9; for (const p of hull(c, .01).at) m = Math.max(m, p[0] * u[0] + p[1] * u[1] + p[2] * u[2]); c = [...c, { n: u, d: m - small * .62, w: 1.3 }] }
      // the great ones have come apart along one and the same direction, and every piece has settled by itself
      let bits = [c]; const main = first && it === q.great[0]
      if (main) { const n = unit([1, -.16, .2]); let lo = 1e9, hi = -1e9, top = -1e9, at = 0; for (const p of hull(c, .01).at) { const k = p[0] * n[0] + p[1] * n[1] + p[2] * n[2]; lo = Math.min(lo, k); hi = Math.max(hi, k); if (p[1] > top) { top = p[1]; at = k } } const f = clamp((at - lo) / (hi - lo), .3, .7), a = f - .2, b = f + .2; const [l, rest] = cleave(r2, c, n, a, .02 * small, 0); bits = [l, ...cleave(r2, rest, n, (b - a) / (1 - a), .02 * small, 0)] }
      else if (first) for (const at of [.27, .36, .48]) { const l = bits.pop()!, n = unit([1, -.16, .2]); bits.push(...cleave(r2, l, n, at + (r2() - .5) * .09, .02 * small, 0)) }
      // of the greatest mass one piece keeps its height and is the summit; its neighbours stop well below it, the farther the lower
      const high = bits.map(k => Math.max(...hull(k, .01).at.map(p => p[1]))), summit = high.indexOf(Math.max(...high))
      if (first) bits = bits.map((k, i) => { const u = unit([(r2() - .5) * .5, 1, .3 + .3 * r2()]), f = unit([(r2() - .5) * .2, .1, 1]); let m = -1e9, o = -1e9; for (const p of hull(k, .01).at) { m = Math.max(m, p[0] * u[0] + p[1] * u[1] + p[2] * u[2]); o = Math.max(o, p[0] * f[0] + p[1] * f[1] + p[2] * f[2]) }
        const front: Cut = { n: f, d: o - small * [.02, .16, .05, .2][i % 4], w: 1.1 }; if (i === summit) return blunt(r2, [...k, front], .3)
        const low = main ? Math.max(0, high[i] - (high[summit] - rise * (i < summit ? .24 : .36))) : small * [.1, .05, .03, .16][i % 4]; return [...k, { n: u, d: m - low * u[1], w: 1.3 }, front] })
      else bits = bits.map(k => blunt(r2, k, .36))
      const turned = yaw + (r() - .5) * .5, tipX = -(.02 + .08 * r()), tipZ = (r() - .5) * .12
      const b: Block = { solids: bits.map(k => placed(k, turned, tipX, tipZ, [cx, y0, cz])), x: cx, z: cz, s: 0, w, d, yaw, y0, y1: top, bevel: clamp(small * .04, .06, .2), seed: blocks.length * 13 + 5, tread: false, loose: false }; blocks.push(b); set.push(b)
      const R = Math.max(w, d) * .75; for (let i = Math.floor((cx - R) / C); i <= Math.floor((cx + R) / C); i++) for (let j = Math.floor((cz - R) / C); j <= Math.floor((cz + R) / C); j++) { const k = i + ',' + j, l = near.get(k); if (l) l.push(b); else near.set(k, [b]) } } }
  // what came down lies at the feet: fans of it under every third mass, large pieces farthest out; more under the broken corner
  for (const [i, b] of [...blocks].entries()) { const fan = q.great.findIndex(g => g[5] && g[0] === b.x && g[1] === b.z), n = fan >= 0 ? 34 : b.w > 2.6 && i % 3 === 0 ? 9 : 0, side = fan >= 0 ? q.great[fan][5] * .55 : (r() - .5) * .7, fx = Math.sin(b.yaw + side), fz = Math.cos(b.yaw + side)
    for (let k = 0; k < n; k++) { const far = r() ** .8, out = b.d * .5 + far * (fan >= 0 ? 5 : 2.6), off = (r() - .5) * b.w * (.5 + .5 * far), x = b.x + fx * out + fz * off, z = b.z + fz * out - fx * off, S = (.16 + .62 * r() ** 2.2) * (.6 + .6 * far) * (fan >= 0 ? 1.15 : 1)
      if (read(q.room, x, z) < S * U + 2.5 || covered(x, h(x, z) + S * .3, z)) continue
      if (Math.hypot(h(x + .4, z) - h(x - .4, z), h(x, z + .4) - h(x, z - .4)) > .75) continue
      const v: [number, number, number] = [S * (1 + .5 * r()), S * (.6 + .35 * r()), S], y0 = h(x, z) - v[1] * .3, yaw = r() * 6.28
      blocks.push({ solids: [placed(block(r, v, { corners: 3, flakes: 1, taper: .1 }), yaw, (r() - .5) * .4, (r() - .5) * .4, [x, y0, z])], x, z, s: 0, w: v[0], d: v[2], yaw, y0, y1: y0 + v[1], bevel: clamp(S * .06, .02, .08), seed: blocks.length * 13 + 5, tread: false, loose: true }) } }
  for (const [x, z, S] of q.wedged) { const y0 = h(x, z) - S * .35; blocks.push({ solids: [placed(block(r2, [S * 1.2, S * 1.1, S], { corners: 3, flakes: 2, taper: .1 }), r2() * 6.28, .1, -.12, [x, y0, z])], x, z, s: 0, w: S * 1.2, d: S, yaw: 0, y0, y1: y0 + S * 1.1, bevel: .06, seed: blocks.length * 13 + 5, tread: false, loose: true }) }
  const parts: number[][] = Array.from({ length: q.parts }, () => []); for (const [i, b] of blocks.entries()) parts[Math.floor((Math.atan2(b.z, b.x) / 6.2832 + 1) % 1 * q.parts)].push(i)
  const skin = (only: Set<Block>, level: number, grow = 0) => { const m = mesh(); for (const _ of skinSlowly(blocks, level, h, m, only, grow)); for (let i = 0; i < m.P.length; i++) m.P[i] *= U; return pack([m]) }
  return { blocks, tiles: parts.filter(l => l.length).map(l => { const only = new Set(l.map(i => blocks[i])); return { near: skin(only, q.low ? 3 : 1), far: skin(only, 3), shade: skin(new Set([...only].filter(b => !b.loose || Math.min(b.w, b.d, b.y1 - b.y0) > .45)), 4, -.1) } }) }
}
