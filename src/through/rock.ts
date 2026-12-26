/** The walls of the way through, drawn from the one field in way.ts, eight metres of it at a time. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { heightAt } from '../world/layout.ts'
import { noise3 } from '../world/rock/noise.ts'
import { massifDist } from '../world/rock/massif.ts'
import { PALETTES, stoneMaterial } from '../world/rock/material.ts'
import { DIR, HALL, POOL, air, along, floorAt, slabs, xz } from './way.ts'

const cl = (x: number, a: number, b: number) => x < a ? a : x > b ? b : x
/** Metres to whatever is solid here, below nought within it: the mountain, less the way through, and the slabs at the way in. */
export function solid(u: number, y: number, v: number, proud = 0) {
  const a = air(u, y, v); let w = -9; if (proud) proud -= .5 * cl((a - 1) / .35, 0, 1) // the rim dips under the ground and the mountain, so that they meet in a line of their own
  if (u < 228 || u > 296) { if (a > 1.7 && u > 222) return -a; const [x, z] = xz(u, v); const low = proud && (u < 212 || u > 311) ? .5 * cl((floorAt(u, v) - y - .28) / .2, 0, 1) : 0 /* under the grass before the sill */; w = Math.min((y - heightAt(x, z)) * .85 - (proud - low) * .6, slabs(u, y, v)); if (u > 228 && w > -.5 && w > -a) w = Math.min(w, massifDist(x, y, z) - proud)
    // a lip: the edge between hill and hollow is worn round, and swells a little before it turns in
    const e = (a - .5) / .38; w -= .16 * Math.exp(-e * e) * (.35 + noise3(u * .9, y * .9, v * .9 + 4)) * cl((y - floorAt(u, v) - .3) / .8, 0, 1); const r = .95, k = Math.max(0, 1 - Math.abs(-a - w) / r); return Math.max(-a, w) + k * k * r / 4 }
  return Math.max(-a, w)
}
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]] as const
function tile(u0: number, u1: number, cell: number) {
  let lo = 1e9, hi = -1e9, vl = 1e9, vh = -1e9; const a = [0, 0, 0, 0] as [number, number, number, number]
  for (let u = u0; u <= u1; u += 1) { along(u, a); const hall = u > 239 && u < 265; lo = Math.min(lo, a[1] - 1.3); hi = Math.max(hi, hall ? 28.6 : a[1] + a[3] + 1.2); const w = a[2] + (hall ? 1.5 : 1.7); vl = Math.min(vl, a[0] - w - .6); vh = Math.max(vh, a[0] + w + .6) }
  if (u0 < 220) { vl = Math.min(vl, -9.5); vh = Math.max(vh, 10); hi = Math.max(hi, 19) } lo = Math.floor(lo / cell) * cell; vl = Math.floor(vl / cell) * cell // all tiles on one grid
  const n1 = Math.round((u1 - u0) / cell), nu = n1 + 2, ny = Math.ceil((hi - lo) / cell) + 1, nv = Math.ceil((vh - vl) / cell) + 1, D = new Float32Array(nu * ny * nv).fill(NaN), sy = nu, sz = nu * ny, S = 4
  const at = (i: number, j: number, k: number): [number, number, number] => [u0 + (i - 1) * cell, lo + j * cell, vl + k * cell], live: number[] = []
  // only the blocks a wall can run through are worked out
  for (let k = 0; k < nv - 1; k += S) for (let j = 0; j < ny - 1; j += S) for (let i = 0; i < nu - 1; i += S) { const m = at(i + S / 2, j + S / 2, k + S / 2); if (Math.abs(solid(m[0], m[1], m[2], .05)) > cell * S * .87 * 1.35 + 1) continue; live.push(i, j, k)
    for (let c = k; c <= Math.min(nv - 1, k + S); c++) for (let q = j; q <= Math.min(ny - 1, j + S); q++) for (let b = i; b <= Math.min(nu - 1, i + S); b++) { const o = c * sz + q * sy + b; if (D[o] !== D[o]) { const p = at(b, q, c); D[o] = solid(p[0], p[1], p[2], .05) } } }
  // slopes and shade are read off the same grid; only where it was left out is the field asked again
  const look = (u: number, y: number, v: number) => { const a = (u - u0) / cell + 1, b = (y - lo) / cell, c = (v - vl) / cell, i = Math.floor(a), j = Math.floor(b), k = Math.floor(c); if (i < 0 || j < 0 || k < 0 || i >= nu - 1 || j >= ny - 1 || k >= nv - 1) return solid(u, y, v, .05); const x = a - i, w = b - j, z = c - k, o = k * sz + j * sy + i, r = ((D[o] * (1 - x) + D[o + 1] * x) * (1 - w) + (D[o + sy] * (1 - x) + D[o + sy + 1] * x) * w) * (1 - z) + ((D[o + sz] * (1 - x) + D[o + sz + 1] * x) * (1 - w) + (D[o + sz + sy] * (1 - x) + D[o + sz + sy + 1] * x) * w) * z; return r === r ? r : solid(u, y, v, .05) }
  const P: number[] = [], N: number[] = [], T: number[] = [], F: number[] = [], I: number[] = [], id = new Int32Array(D.length).fill(-1), each = (f: (i: number, j: number, k: number, q: number) => void) => { for (let n = 0; n < live.length; n += 3) for (let k = live[n + 2]; k < Math.min(nv - 1, live[n + 2] + S); k++) for (let j = live[n + 1]; j < Math.min(ny - 1, live[n + 1] + S); j++) for (let i = live[n]; i < Math.min(nu - 1, live[n] + S); i++) f(i, j, k, k * sz + j * sy + i) }
  each((i, j, k, q) => {
    const c = [D[q], D[q + 1], D[q + sy], D[q + sy + 1], D[q + sz], D[q + sz + 1], D[q + sz + sy], D[q + sz + sy + 1]]; let m = 0; for (const e of c) if (e < 0) m++; if (!m || m === 8) return
    let x = 0, y = 0, z = 0, w = 0; for (const [a, b] of EDGES) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; w++ }
    const [u, h, v] = at(i + x / w, j + y / w, k + z / w), near = air(u, h, v); if (near > 1.45 && !(u < 222 && slabs(u, h, v) < .3)) return // the open hillside stays the ground's own
    const e = .16, g = [look(u + e, h, v) - look(u - e, h, v), look(u, h + e, v) - look(u, h - e, v), look(u, h, v + e) - look(u, h, v - e)], l = Math.hypot(g[0], g[1], g[2]) || 1; g[0] /= l; g[1] /= l; g[2] /= l
    let open = 1; for (const [r, f] of [[.3, .9], [.8, .42], [1.6, .16]]) open -= Math.max(0, r - look(u + g[0] * r, h + g[1] * r, v + g[2] * r)) * f
    const [X, Z] = xz(u, v), under = near < 1.45 ? cl(1 - (h - floorAt(u, v)) / .3, 0, 1) * cl((g[1] - .55) / .25, 0, 1) : 0, wet = cl(1.25 - Math.hypot(u - POOL.u, v - POOL.v) / 3.2, 0, 1) * cl(1.5 - (h - HALL.y) / 5, .25, 1) * (u > 240 && u < 264 ? 1 : 0)
    id[q] = P.length / 3; P.push(X, h, Z); N.push(DIR[0] * g[0] - DIR[1] * g[2], g[1], DIR[1] * g[0] + DIR[0] * g[2]); T.push(.25, .5, .5, cl(open, .12, 1)); F.push(under, wet)
  })
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { a = id[a]; b = id[b]; c = id[c]; d = id[d]; if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? I.push(a, c, b, c, a, d) : I.push(a, b, c, c, d, a) }
  each((i, j, k, q) => { if (!i || !j || !k || i > n1) return; const v = D[q] < 0; if (v !== D[q + 1] < 0) quad(q - sy - sz, q - sz, q, q - sy, !v); if (v !== D[q + sy] < 0) quad(q - 1 - sz, q - 1, q, q - sz, !v); if (v !== D[q + sz] < 0) quad(q - 1 - sy, q - sy, q, q - 1, !v) })
  if (!I.length) return null
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aStone', new THREE.Float32BufferAttribute(T, 4)); g.setAttribute('aFloor', new THREE.Float32BufferAttribute(F, 2)); g.setIndex(I); g.computeBoundingSphere(); return g
}
/** The mountain's own stone, worn smooth below by water, with trodden sand and grit along the bottom. */
function caveMaterial() {
  const m = stoneMaterial(PALETTES.mountain, .55, [0, 0, 0], 1), was = m.onBeforeCompile; m.name = 'way through'
  m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.vertexShader = 'attribute vec2 aFloor; varying vec2 vFl;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFl = aFloor;')
    s.fragmentShader = s.fragmentShader.replace('varying vec4 vStone;', 'varying vec4 vStone; varying vec2 vFl;').replace('diffuseColor.rgb = stonePaint(vSP, normalize(vSN), vStone, vFace);', /* glsl */`diffuseColor.rgb = stonePaint(vSP, normalize(vSN), vStone, vFace);
{ float d = distance(cameraPosition, vSP), nr = smoothstep(14., 3., d), a = sN(vSP * 1.3), b = sN(vSP * 7.), c = sN(vSP * 31.), g = smoothstep(.30, .62, vFl.x + (a - .5) * .5 + (b - .5) * .25);
  vec3 sand = mix(vec3(.30, .255, .20), vec3(.44, .385, .30), a * .6 + b * .4) * mix(1., .78 + .44 * c, nr); float peb = smoothstep(.70, .76, sN(vSP * vec3(19., 9., 19.) + 40.)) * nr; sand = mix(sand, mix(vec3(.40, .39, .40), vec3(.62, .57, .50), sN(vSP * 3.7)), peb * .5);
  diffuseColor.rgb = mix(diffuseColor.rgb, sand, g); sNrm = normalize(mix(sNrm, normalize(vSN) + (vec3(c, .5, sN(vSP * 31. + 9.)) - .5) * .35 * nr, g));
  float w = clamp(vFl.y * 1.3 + (b - .5) * .4, 0., 1.); diffuseColor.rgb *= mix(vec3(1.), vec3(.50, .55, .62), w); sRough = mix(sRough, .34, w); }`) }
  m.customProgramCacheKey = () => 'way through'; return m
}
export const stats = { tris: 0, ms: 0, each: [] as number[] }
/** Built a tile at a time; `breathe` between them. */
export async function buildRock(ctx: Ctx, into: THREE.Object3D, breathe: () => Promise<void>) {
  const mat = caveMaterial(), cell = ctx.quality === 'low' ? .42 : .32, L = cell * 25
  for (let u = 204; u < 321; u += L) { const t = performance.now(), g = tile(u, u + L, cell); const ms = performance.now() - t; stats.ms += ms; stats.each.push(Math.round(ms)); if (g) { const m = new THREE.Mesh(g, mat); m.name = 'way through ' + Math.round(u); m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.lod = false; m.userData.u = u; into.add(m); stats.tris += g.index!.count / 3 } await breathe() }
}
