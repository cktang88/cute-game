/**
 * HOW THE SNOW LIES round the hamlet at Snow Cross: scooped out where the wind strikes a wall, heaped a little way off and in a long tail behind it, a collar
 * round every pole, and lanes trodden from door to door. One small map, drawn once from where the houses and lamps stand; terrain.ts reads it as relief.
 * rg: how it tips the ground (x, z), b: trodden, a: sheltered, so no wind ripples.
 */
import * as THREE from 'three'
import { clamp, smooth } from './maths.ts'
import { CHAIR, TARN } from './wide/plan.ts'
import { HOUSES, LAMPS, MAN, RACK } from './wide/hamlet.ts'

const N = 512, SIZE = 128, X0 = -94, Z0 = -468, TIP = 0.9
/** The way the wind goes, x and z. */
export const WIND = [0.86, 0.51] as const
export const lieUniforms = { uLie: { value: new THREE.DataTexture(new Uint8Array([128, 128, 0, 0]), 1, 1) as THREE.DataTexture } }
export const LIE_GLSL = /* glsl */`
uniform sampler2D uLie;
/** xy: slope, z: trodden, w: sheltered. Nothing outside the hamlet. */
vec4 snowLie(vec2 p){ vec2 u = (p - vec2(${X0}., ${Z0}.)) / ${SIZE}., e = abs(u - .5); if (max(e.x, e.y) > .497) return vec4(0.); vec4 t = textureLod(uLie, u, 0.); return vec4((t.rg * 255. - 128.) / 127. * ${TIP}, t.ba) * smoothstep(.497, .46, max(e.x, e.y)); }`

type P = readonly [number, number]
/** A point in front of a house's door, `v` metres off. */
const door = (i: number, v: number): P => { const o = HOUSES[i], yaw = Math.atan2(o.to[0] - o.x, o.to[1] - o.z), u = o.kind === 'bakery' ? o.w / 2 - 0.95 : o.kind === 'hut' ? -0.9 : -o.w / 2 + 1.15, w = o.d / 2 + v; return [o.x + u * Math.cos(yaw) + w * Math.sin(yaw), o.z - u * Math.sin(yaw) + w * Math.cos(yaw)] }
/** From every door to the middle, and on to the lift and the ice. */
export function lanes(): P[][] {
  const mid: P = [-37, -419], out = (i: number, ...via: P[]): P[] => [door(i, 0.7), door(i, 2.6), ...via]
  return [out(0, [-54, -423], mid), out(1, mid), out(2, [-27, -427], mid), out(3, [-23, -406], [-30, -410.5], mid), out(4, [-48, -405], [-43, -413], mid), out(5, [-2, -434], [-16, -432], [-27, -427]), [[-54, -423], [-66, -424], [CHAIR.low[0] + 4, CHAIR.low[1] - 1]], [[RACK.x + 1.5, RACK.z - 2], [-58, -420], [-54, -423]], [[-2, -434], [8, -441], [TARN.x - 19, TARN.z + 18]]]
}
/** Rounded off, so nobody turns a corner like a surveyor. */
const round = (p: P[]) => { let q = p; for (let k = 0; k < 3; k++) { const o: P[] = [q[0]]; for (let i = 0; i < q.length - 1; i++) { const [a, b] = [q[i], q[i + 1]]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]) } o.push(q[q.length - 1]); q = o } return q }
export function bakeLie() {
  if (!LAMPS.length) return
  const H = new Float32Array(N * N), trod = new Float32Array(N * N), calm = new Float32Array(N * N), px = SIZE / N
  const over = (x0: number, z0: number, x1: number, z1: number, f: (k: number, x: number, z: number) => void) => { for (let j = Math.max(0, Math.floor((z0 - Z0) / px)); j < Math.min(N, (z1 - Z0) / px); j++) for (let i = Math.max(0, Math.floor((x0 - X0) / px)); i < Math.min(N, (x1 - X0) / px); i++) f(j * N + i, X0 + (i + 0.5) * px, Z0 + (j + 0.5) * px) }
  for (const o of HOUSES) { const yaw = Math.atan2(o.to[0] - o.x, o.to[1] - o.z), c = Math.cos(yaw), s = Math.sin(yaw)
    over(o.x - 15, o.z - 15, o.x + 15, o.z + 15, (k, x, z) => { const dx = x - o.x, dz = z - o.z, u = Math.abs(dx * c - dz * s) - o.w / 2, v = Math.abs(dx * s + dz * c) - o.d / 2, d = Math.hypot(Math.max(u, 0), Math.max(v, 0)), l = Math.hypot(dx, dz) || 1, lee = (dx * WIND[0] + dz * WIND[1]) / l, off = Math.abs(dx * WIND[1] - dz * WIND[0])
      const near = Math.exp(-d * d / 0.5), heap = Math.exp(-((d - 1.7) ** 2) / 1.3)
      H[k] += (0.30 + 0.16 * lee) * heap - 0.22 * near * (0.5 - 0.5 * lee) + 0.34 * Math.max(0, lee) * Math.exp(-d / 4.5) * smooth(4.4, 1.2, off) * smooth(0, 1.4, d); calm[k] = Math.max(calm[k], smooth(12, 4, d)) }) }
  for (const [x0, z0, r] of [...LAMPS.map(l => [l[0], l[2], 0.16] as const), [MAN.x, MAN.z, 0.7] as const, [RACK.x, RACK.z, 0.5] as const]) over(x0 - 4, z0 - 4, x0 + 4, z0 + 4, (k, x, z) => { const dx = x - x0, dz = z - z0, d = Math.max(0, Math.hypot(dx, dz) - r), a = dx * WIND[0] + dz * WIND[1], b = dx * WIND[1] - dz * WIND[0]; H[k] += 0.16 * Math.exp(-((d - 0.45) ** 2) / 0.12) + (a > 0 ? 0.15 * Math.exp(-a / 1.3 - b * b / (0.10 + a * 0.09)) * smooth(0, 0.6, a) : 0) })
  const near = new Float32Array(N * N).fill(9); for (const lane of lanes()) { const q = round(lane); for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]], vx = b[0] - a[0], vz = b[1] - a[1], L = vx * vx + vz * vz || 1; over(Math.min(a[0], b[0]) - 3, Math.min(a[1], b[1]) - 3, Math.max(a[0], b[0]) + 3, Math.max(a[1], b[1]) + 3, (k, x, z) => { const t = clamp(((x - a[0]) * vx + (z - a[1]) * vz) / L, 0, 1); near[k] = Math.min(near[k], Math.hypot(x - a[0] - vx * t, z - a[1] - vz * t)) }) } }
  for (let k = 0; k < N * N; k++) { const x = (k % N) * px, z = Math.floor(k / N) * px, d = near[k] + 0.16 * Math.sin(x * 1.3 + z * 0.7) + 0.10 * Math.sin(z * 2.9 - x * 1.9), t = smooth(1.05, 0.55, d); trod[k] = t; calm[k] = Math.max(calm[k], smooth(3, 1.2, d)); H[k] = H[k] * (1 - 0.8 * t) - 0.12 * t + 0.055 * Math.exp(-((d - 1.25) ** 2) / 0.09) }
  const D = new Uint8Array(N * N * 4), at = (i: number, j: number) => H[clamp(j, 0, N - 1) * N + clamp(i, 0, N - 1)], put = (v: number) => Math.round(128 + 127 * clamp(v / TIP, -1, 1))
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i; D[k * 4] = put((at(i + 1, j) - at(i - 1, j)) / (2 * px)); D[k * 4 + 1] = put((at(i, j + 1) - at(i, j - 1)) / (2 * px)); D[k * 4 + 2] = trod[k] * 255; D[k * 4 + 3] = calm[k] * 255 }
  const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; lieUniforms.uLie.value.dispose(); lieUniforms.uLie.value = t
}
