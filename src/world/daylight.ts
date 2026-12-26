/** The colour script: every hour's light is chosen, not computed. Drives ctx.uniforms, clock.night/golden and the air. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { clamp, smooth } from './layout.ts'
import { atmos } from './atmos.ts'
import { auroraTonight, uAur, updateAurora } from './aurora.ts'
import { landAt, WIDE, type LandWeights } from './lands.ts'
const lw = {} as LandWeights; let bright = 0

type Key = [h: number, key: string, keyI: number, zenith: string, horizon: string, glow: string, ground: string, fog: string, dist: number, low: number, exposure: number, sat: number]
/*        hour  key light        zenith     horizon    glow       ground     fog       dist  low   exp  sat */
const K: Key[] = [
  [0,     '#b3bcff', 2.05, '#19235f', '#3f539a', '#8c9ce0', '#33355f', '#3a4a90', 0.9, 1.6, 1.40, 1.03],
  [4.3,   '#b3bcff', 2.00, '#222c70', '#6f6bb0', '#c99ac0', '#38385e', '#4c5698', 1.0, 3.0, 1.36, 1.02],
  [5.0,   '#c79bb0', 0.02, '#33498c', '#c98fa6', '#ffb27c', '#36405a', '#8b86ac', 1.3, 5.0, 1.20, 1.04],
  [5.7,   '#ff9d66', 4.60, '#4576c2', '#f9bfa2', '#ffb96a', '#565a52', '#a9a6cc', 0.72, 3.4, 1.10, 1.13],
  [7.0,   '#ffc88c', 7.80, '#3f86d2', '#f2dcc0', '#ffdc98', '#6b6f4c', '#b9c6dc', 0.85, 3.2, 1.14, 1.07],
  [9.5,   '#ffecc8', 8.40, '#3a80d2', '#bfe0f0', '#fff0c8', '#76803f', '#a9cde6', 0.86, 1.4, 1.02, 1.08],
  [13.0,  '#fff1d6', 8.60, '#2c74cc', '#b2daee', '#fff6dc', '#78843f', '#9ecbe8', 0.72, 0.7, 1.02, 1.09],
  [16.2,  '#ffcf80', 9.60, '#337bca', '#c9e2e8', '#ffe6ac', '#7c7f3f', '#b2c4d4', 0.95, 1.3, 0.98, 1.08],
  [17.8,  '#ffc168', 9.00, '#3f7cc6', '#f5dcb0', '#ffcf74', '#7f7240', '#b9b8cc', 0.80, 1.4, 1.02, 1.12],
  [18.7,  '#ffa54c', 8.00, '#4270bc', '#ffc890', '#ffa648', '#7b6141', '#93a0cc', 0.80, 1.5, 1.10, 1.14],
  [19.3,  '#ff9058', 4.20, '#4168b8', '#f8b898', '#ff9a58', '#625a54', '#8c92c0', 0.80, 1.5, 1.26, 1.07],
  [19.72, '#ec9a84', 2.30, '#3c6abf', '#c8b6d4', '#ff9d74', '#56585f', '#7886bc', 0.84, 1.7, 1.34, 1.05],
  [19.9,  '#c8b0d0', 0.02, '#3a6ac4', '#b6b4e0', '#ff9e80', '#4a5668', '#6c80ba', 0.85, 1.8, 1.42, 1.04], // sun gone, moon not up: a short spell, or one walks in the dark
  [20.15, '#aab0f4', 1.60, '#3763b4', '#a8aada', '#d8a4a0', '#425066', '#6078b4', 0.9, 1.9, 1.44, 1.04],
  [20.7,  '#a2b0fa', 2.10, '#2f3f8e', '#8088cc', '#a8a8d8', '#2e4262', '#4864a4', 1.0, 2.2, 1.44, 1.03],
  [22.0,  '#b3bcff', 2.05, '#19235f', '#3f539a', '#8c9ce0', '#33355f', '#3a4a90', 0.9, 1.8, 1.40, 1.03],
  [24,    '#b3bcff', 2.05, '#19235f', '#3f539a', '#8c9ce0', '#33355f', '#3a4a90', 0.9, 1.6, 1.40, 1.03],
]
/* Where the sun is: hour, elevation, azimuth clockwise from north. It rises over the falls and sets across the lake. */
const SUN = [[4.6, -6, 52], [5, 0, 58], [5.7, 9, 72], [7, 22, 98], [9.5, 33.5, 128], [12.6, 47, 182], [15.5, 29, 252], [17.5, 17, 292], [18.5, 16.5, 316], [19.3, 9, 330], [19.9, 1, 338], [20.4, -7, 343]]
const MOON = [[19.5, 4, 100], [21, 22, 125], [24.4, 44, 195], [27.5, 26, 262], [29.2, 6, 290]]
const D = Math.PI / 180
function arc(t: number[][], h: number, out: THREE.Vector3) {
  h = clamp(h, t[0][0], t[t.length - 1][0]); let i = 0; while (i < t.length - 2 && h > t[i + 1][0]) i++
  const f = (h - t[i][0]) / (t[i + 1][0] - t[i][0]), g = (c: number) => { const a = t[Math.max(0, i - 1)], b = t[i], d = t[i + 1], e = t[Math.min(t.length - 1, i + 2)], w = d[0] - b[0]
    const m0 = a === b ? d[c] - b[c] : (d[c] - a[c]) / (d[0] - a[0]) * w, m1 = e === d ? d[c] - b[c] : (e[c] - b[c]) / (e[0] - b[0]) * w, f2 = f * f, f3 = f2 * f
    return (2 * f3 - 3 * f2 + 1) * b[c] + (f3 - 2 * f2 + f) * m0 + (3 * f2 - 2 * f3) * d[c] + (f3 - f2) * m1 }
  const el = g(1) * D, az = g(2) * D
  return out.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el))
}
const keys = K.map(k => ({ h: k[0], c: [k[1], k[3], k[4], k[5], k[6], k[7]].map(s => new THREE.Color(s)), n: [k[2], k[8], k[9], k[10], k[11]] }))

/** Extra sky state, for this folder and anyone drawing sky or water. Colours are linear radiance. */
export const day = {
  sunTrue: new THREE.Vector3(0, 1, 0), moonDir: new THREE.Vector3(0, -1, 0), keyDir: new THREE.Vector3(0, 1, 0), key: new THREE.Color(), keyI: 1,
  zenith: new THREE.Color(), horizon: new THREE.Color(), glow: new THREE.Color(), ground: new THREE.Color(), fog: new THREE.Color(),
  exposure: 1, sat: 1, aurora: 0, /** 1 on a night of shooting stars, one in five, never together with the aurora */ shower: 0, moonKey: false,
  /** Set when the hour jumps (sleep, load, tests): caches must refill at once. */ jumped: true, jumpId: 0,
}
let last = -99, settle = 0
const at = { x: 0, y: 0, k: 1 }
const tmp = new THREE.Color()
export function updateDaylight(ctx: Ctx, dt: number) {
  const h = ctx.clock.hour, gap = Math.abs(h - last)
  day.jumped = last < 0 || Math.min(gap, 24 - gap) > 0.12; if (day.jumped) day.jumpId++; last = h
  let i = 0; while (i < keys.length - 2 && h > keys[i + 1].h) i++
  const a = keys[i], b = keys[i + 1], t = clamp((h - a.h) / (b.h - a.h), 0, 1), s = t * t * (3 - 2 * t)
  ;[day.key, day.zenith, day.horizon, day.glow, day.ground, day.fog].forEach((c, k) => c.copy(a.c[k]).lerp(b.c[k], s))
  const n = a.n.map((v, k) => v + (b.n[k] - v) * s)
  day.keyI = n[0]; day.exposure = n[3]; day.sat = n[4]
  arc(SUN, h, day.sunTrue); arc(MOON, h < 12 ? h + 24 : h, day.moonDir)
  if (h > 5.4 && h < 19) day.moonDir.y = -0.5
  day.moonKey = h < 5 || h >= 19.9
  day.keyDir.copy(day.moonKey ? day.moonDir : day.sunTrue); if (day.keyDir.y < 0.13) { day.keyDir.y = 0.13; day.keyDir.normalize() }
  const night = clamp(h < 12 ? 1 - smooth(4.4, 5.9, h) : smooth(18.9, 20.7, h), 0, 1)
  const golden = clamp(Math.max(smooth(16.6, 18.3, h) * (1 - smooth(19.0, 19.7, h)), smooth(5, 5.7, h) * (1 - smooth(6.6, 8, h)) * 0.8), 0, 1)
  ctx.clock.night = night; ctx.clock.golden = golden
  { const P = ctx.player?.position, cap = WIDE && P && ctx.space?.id === 'world' ? landAt(P.x, P.z, lw).whitecap : 0; bright += (cap - bright) * (day.jumped ? 1 : Math.min(1, dt * 0.8)); day.aurora = updateAurora(ctx, h, night, dt, bright); atmos[98] = ctx.space?.id === 'world' ? uAur.value[0] * bright : 0; atmos[99] = uAur.value[2] }
  day.shower = !auroraTonight() && (Math.imul(ctx.clock.day + (h < 12 ? -1 : 0) + 3, 2654435761) >>> 0) % 5 === 2 ? 1 : 0
  const u = ctx.uniforms
  u.uSunDir.value.copy(day.keyDir); u.uSunColor.value.copy(day.key); u.uNight.value = night; u.uGolden.value = golden
  u.uSkyColor.value.copy(day.zenith).lerp(day.horizon, 0.45); u.uGroundColor.value.copy(day.ground); u.uFogColor.value.copy(day.fog)
  // the air
  const A = atmos; A[0] = day.keyDir.x; A[1] = day.keyDir.y; A[2] = day.keyDir.z; A[3] = (0.70 + 0.14 * smooth(8.5, 10.5, h) * smooth(16.5, 14.5, h)) * (1 - night * 0.85) * (0.4 + 0.6 * smooth(0.18, 0.42, day.keyDir.y))
  tmp.copy(day.glow).lerp(day.key, 0.3).multiplyScalar(day.moonKey ? 0.5 : 1.05); A[4] = tmp.r; A[5] = tmp.g; A[6] = tmp.b; A[7] = day.moonKey ? 0.35 : 0.46 + 0.2 * golden
  A[8] = day.fog.r; A[9] = day.fog.g; A[10] = day.fog.b; A[11] = n[1] * 0.00105
  tmp.copy(day.zenith).lerp(day.horizon, 0.6); A[12] = tmp.r; A[13] = tmp.g; A[14] = tmp.b; A[15] = n[2] * 0.0011
  const P = ctx.player?.position
  if (P && ctx.cam) { // light arranged for the picture: a gap in the clouds 15 m on, shade behind. It is laid on the ground and stays there; once the player is well past, it thins out and forms again where they are
    const out = Math.hypot(P.x - at.x, P.z - at.y); if (day.jumped || out > 90) settle = 0.6; else settle -= dt // after a jump the camera needs a moment to swing round
    if (settle > 0 || (out > 34 && at.k <= 0)) {
      const e = ctx.cam.camera.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1, fx = -e[8] / l, fz = -e[10] / l
      at.x = P.x; at.y = P.z; A[32] = P.x + fx * 15; A[33] = P.z + fz * 15; A[36] = P.x - fx * 10.5; A[37] = P.z - fz * 10.5; if (settle > 0) at.k = 1
    }
    at.k = clamp(at.k + (out > 34 && settle <= 0 ? -dt : dt) / 5, 0, 1); const k = at.k * at.k * (3 - 2 * at.k)
    A[34] = 0.34 * (1 - night) * k; A[35] = smooth(9, 10.5, h) * smooth(16.5, 14.5, h) * k
  }
   A[28] = P ? P.x : 0; A[29] = P ? P.y + 0.7 : 0; A[30] = P ? P.z : 0; A[26] = ctx.space?.id === 'world' && !(globalThis as any).__noTint ? 1 : 0; A[27] = A[26] * (1 - night) * (1 - 0.85 * golden); A[31] = P && ctx.space?.id === 'world' ? night : 0
  A[39] = smooth(8.3, 9.6, h) * smooth(16.6, 15, h) // open, clear shade in the middle of the day
  day.exposure *= 1 - bright * (0.45 - 0.20 * night - 0.12 * golden) // the eye narrows on snow
  if (WIDE && P && A[26]) { landAt(P.x, P.z, lw); A[97] = lw.elderwood * Math.max(0.45 * golden, smooth(18.7, 19.6, h), smooth(6.4, 5.2, h)) * (1 - 0.35 * night) } else A[97] = 0
  A[16] = 0.075; A[17] = 2; A[18] = 1; A[19] = night
  A[20] -= u.uWind.value.x * dt * 0.022; A[21] -= u.uWind.value.y * dt * 0.022; A[22] = 0.0082; A[23] = 0.49 - 0.015 * smooth(9.8, 11.5, h) * smooth(16, 14, h)
}
