/** What the sea and people have left along the Saltings: groynes worn down by the tides, driftwood on the high-water line, paling half buried in the dunes, mooring posts in the creeks. All of it old grey wood, one mesh to a kind. */
import { seeThrough } from '../../critters/veil.ts'
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { ATMOS_GLSL } from '../atmos.ts'
import { clamp, lerp, noise, rng, smooth, type V2 } from '../maths.ts'
import { detailUniform } from '../terrain.ts'
import { outwards } from '../lands.ts'
import { roadDist, wideHeight } from './ground.ts'
import { shoreZ, SITES } from './plan.ts'

export type V3 = readonly [number, number, number]
export interface Part { P: number[]; W: number[]; I: number[] }
export const part = (): Part => ({ P: [], W: [], I: [] })
const a = new THREE.Vector3(), b = new THREE.Vector3(), t = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3()
/** A round, a post or a board from one point to another. `flat` squeezes it across, `rough` gnaws at it. aWood: metres along, turn 0..1, seed, 1 on a sawn end. */
export function timber(p: Part, from: V3, to: V3, r0: number, r1: number, o: { sides?: number; segs?: number; flat?: number; rough?: number; seed: number; bend?: number; square?: boolean }) {
  const { sides = 8, segs = 4, flat = 1, rough = 0.12, seed, bend = 0, square = false } = o; a.set(...from); b.set(...to); t.subVectors(b, a); const len = t.length(); t.normalize()
  u.set(0, 1, 0); if (Math.abs(t.y) > 0.8) u.set(Math.sin(seed * 9), 0, Math.cos(seed * 9)); v.crossVectors(t, u).normalize(); u.crossVectors(v, t).normalize(); const at = p.P.length / 3
  for (let i = 0; i <= segs; i++) { const k = i / segs, r = lerp(r0, r1, k), sag = Math.sin(k * Math.PI) * bend
    for (let j = 0; j <= sides; j++) { const w = j / sides * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), q = square ? 0.92 / Math.max(Math.abs(c), Math.abs(s)) : 1, n = 1 + (noise(k * len * 1.7 + seed * 31, (j % sides) * 1.3 + seed * 7) - 0.5) * 2 * rough, x = c * r * q * n, y = s * r * q * n * flat; p.P.push(a.x + t.x * len * k + v.x * y + u.x * (x + sag), a.y + t.y * len * k + v.y * y + u.y * (x + sag), a.z + t.z * len * k + v.z * y + u.z * (x + sag)); p.W.push(k * len, j / sides, seed, 0) } }
  for (let i = 0; i < segs; i++) for (let j = 0; j < sides; j++) { const A = at + i * (sides + 1) + j, B = A + 1, C = A + sides + 1; p.I.push(A, B, C, B, C + 1, C) }
  for (const [ring, dir] of [[0, -1], [segs, 1]] as const) { const base = p.P.length / 3, s0 = at + ring * (sides + 1); let cx = 0, cy = 0, cz = 0
    for (let j = 0; j < sides; j++) { const k = (s0 + j) * 3; cx += p.P[k]; cy += p.P[k + 1]; cz += p.P[k + 2]; p.P.push(p.P[k], p.P[k + 1], p.P[k + 2]); p.W.push(0, j / sides, seed, 1) }
    p.P.push(cx / sides + t.x * dir * r0 * 0.06, cy / sides + t.y * dir * r0 * 0.06, cz / sides + t.z * dir * r0 * 0.06); p.W.push(0, 0, seed, 0.2); for (let j = 0; j < sides; j++) { const q = (j + 1) % sides; if (dir > 0) p.I.push(base + j, base + q, base + sides); else p.I.push(base + q, base + j, base + sides) } }
}
const FRAG = /* glsl */`
uniform sampler2DArray uDetail; varying vec3 vW; varying vec4 vD; vec3 dBump; float dRough;
float dH(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float dN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(dH(i), dH(i+vec2(1,0)), f.x), mix(dH(i+vec2(0,1)), dH(i+vec2(1,1)), f.x), f.y); }
float grain(vec2 q){ return dN(q * vec2(1.3, 46.)) * .5 + dN(q * vec2(3.1, 120.) + 7.) * .3 + dN(q * vec2(.6, 14.) + 3.) * .2; }
vec3 driftAlbedo(vec3 N){
  float near = 1. - smoothstep(10., 40., length(cameraPosition - vW)); vec2 q = vec2(vD.x + vD.z * 17., vD.y * .55 + vD.z); q.y += (dN(vec2(q.x * 1.1, vD.z * 9.)) - .5) * .05; float g = mix(.5, grain(q), near), crack = smoothstep(.30, .16, dN(q * vec2(.9, 30.) + 21.)) * near;
  vec3 c = mix(vec3(.165, .150, .135), vec3(.37, .350, .325), g * .75 + .25 * dN(vW.xz * 2.3 + vD.z * 5.)); c *= .82 + .36 * dH(vec2(vD.z, 4.)); c *= mix(1., 1.5, smoothstep(5., 9., vW.y)); // up on the downs no tide keeps it dark
  c = mix(c, vec3(.055, .045, .038), crack * .8); c = mix(c, c * vec3(.62, .52, .42), vD.w * .6);
  float wet = vW.y + (dN(vW.xz * 3.) - .5) * .5, weed = smoothstep(.95, .25, wet) * smoothstep(.35, .6, dN(vec2(vD.x * 3.1, vD.y * 5. + vD.z)) + .25 * smoothstep(.5, .0, wet)); c = mix(c, mix(vec3(.05, .075, .02), vec3(.15, .19, .055), g), weed * .85); c *= mix(.52, 1., smoothstep(.1, .8, wet)); dRough = mix(.92, .5, smoothstep(.7, .1, wet));
  c = mix(c, vec3(.62, .60, .56), smoothstep(.80, .9, dN(vec2(vD.x * 24., vD.y * 30. + vD.z))) * smoothstep(1.0, .5, wet) * smoothstep(-.1, .2, wet) * near * .8); // barnacles
  float e = .012, gy = mix(.5, grain(q + vec2(0., e)), near) - g; dBump = N + normalize(cross(N, vec3(.31, .9, .2)) + 1e-4) * gy * -.9; return c;
}`
function driftMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); m.name = 'driftwood'; m.customProgramCacheKey = () => 'driftwood'
  m.onBeforeCompile = s => { s.uniforms.uDetail = detailUniform; s.vertexShader = 'attribute vec4 aWood; varying vec3 vW, vNw; varying vec4 vD;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvD = aWood; vW = position; vNw = normal;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + ATMOS_GLSL + 'varying vec3 vNw;\n' + FRAG).replace('#include <map_fragment>', 'diffuseColor.rgb = driftAlbedo(normalize(vNw));').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = dRough;').replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(normalize(dBump), 0.)).xyz);') }
  return seeThrough(m) // critters: opens between the lens and the hero
}
let wood: THREE.Material | null = null
export function addTimber(ctx: Ctx, p: Part, name: string, mat: THREE.Material = wood ??= driftMaterial()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.P, 3)); g.setAttribute('aWood', new THREE.Float32BufferAttribute(p.W, 4)); g.setIndex(p.I); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.name = 'drift:' + name; m.castShadow = m.receiveShadow = true; ctx.spaces.world.scene.add(m) }
const clear = (x: number, z: number, r: number) => roadDist(x, z) > r && SITES.every(s => Math.hypot(s.x - x, s.z - z) > 5 + r)
export function createDrift(ctx: Ctx) {
  const W = ctx.spaces.world, mat = wood ??= driftMaterial(), R = rng(4417), hard = (x: number, z: number, r: number, y0: number, y1: number) => W.colliders.add({ kind: 'circle', x, z, r, y0, y1, noClimb: true })
  const add = (p: Part, name: string) => addTimber(ctx, p, name, mat)
  // groynes: posts down the beach into the sea, boards between them, fewer the further out
  for (const [gx, lean] of [[-176, 0.05], [-128, -0.04], [138, 0.1], [192, 0.02], [246, -0.06], [352, 0.05]] as const) { const p = part(), z0 = shoreZ(gx) - 13, N = 24, tops: V3[] = []
    for (let i = 0; i < N; i++) { const z = z0 + i * 1.75, x = gx + (z - z0) * lean + (R() - 0.5) * 0.16, h = wideHeight(x, z), k = i / N, top = Math.max(h + 0.35, lerp(2.5, 0.45, k) + (R() - 0.5) * 0.4) * (R() < 0.12 ? 0.8 : 1), gone = h > 2.6 || h < -1.9 || top - h > 3 || !clear(x, z, 1.8); tops.push([x, gone ? -99 : top, z]); if (gone) continue
      timber(p, [x, h - 0.6, z], [x + (R() - 0.5) * 0.2, top, z + (R() - 0.5) * 0.2], 0.17, 0.12 + 0.03 * R(), { sides: 10, segs: 5, rough: 0.16, seed: R(), square: true }); hard(x, z, 0.3, h - 1, top) }
    for (let i = 1; i < N; i++) { const A = tops[i - 1], B = tops[i]; if (A[1] < -9 || B[1] < -9) continue; const lo = Math.min(wideHeight(A[0], A[2]), wideHeight(B[0], B[2])), hi = Math.min(A[1], B[1]) - 0.12
      for (let y = lo - 0.05; y < hi; y += 0.235) { if (R() < 0.08 + 0.5 * smooth(0.35, 1, i / N) * smooth(lo, hi, y)) continue; const s = i & 1 ? 0.13 : 0.15, d = (R() - 0.5) * 0.05, slip = R() < 0.07 ? -0.35 : 0; timber(p, [A[0] + s, y + d, A[2] - 0.12], [B[0] + s, y - d + slip, B[2] + 0.12], 0.125, 0.12, { sides: 8, segs: 3, flat: 0.3, rough: 0.2, seed: R(), square: true }) }
      if (hi - lo > 0.4) hard((A[0] + B[0]) / 2, (A[2] + B[2]) / 2, 0.55, lo - 1, hi) }
    if (p.I.length) add(p, 'groyne') }
  // driftwood lies along the last high tides, big butts with their roots on and many small sticks
  { const p = part(); for (let k = 0, n = 0; k < 1500 && n < 190; k++) { const x = -400 + R() * 900, z = shoreZ(x) - 26 + R() * 24, h = wideHeight(x, z); if (h < 0.35 || h > 1.5 || noise(x * 0.045 + 5, 3) < 0.4 + 0.2 * R() || !clear(x, z, 1.6)) continue; n++
    const big = R() < 0.16, L = big ? 2.4 + 2.8 * R() : 0.4 + 1.3 * R() * R() + 0.3, r = big ? 0.17 + 0.13 * R() : 0.022 + 0.035 * R(), w = R() * 0.9 - 0.45 + (R() < 0.3 ? 1.4 : 0), dx = Math.cos(w), dz = Math.sin(w), X = x + dx * L, Z = z + dz * L, H = wideHeight(X, Z), sd = R()
    timber(p, [x, h + r * 0.55, z], [X, H + r * (big ? 0.7 : 0.4) + (R() < 0.2 ? 0.25 * L * 0.3 : 0), Z], r, r * (0.45 + 0.3 * R()), { sides: big ? 12 : 6, segs: big ? 12 : 5, rough: 0.2, seed: sd, bend: L * (R() - 0.3) * 0.05 })
    if (big) { for (let q = 0; q < 6; q++) { const an = q / 6 * 6.28 + R(), l = r * (2 + 2.2 * R()), ox = -dx * l * 0.55, uy = Math.sin(an), s = Math.cos(an); timber(p, [x + dx * 0.05, h + r * 0.6, z + dz * 0.05], [x + ox - dz * s * l, Math.max(h - 0.1, h + r * 0.6 + uy * l), z - dz * l * 0.55 + dx * s * l], r * 0.42, r * 0.09, { sides: 6, segs: 5, rough: 0.25, seed: R(), bend: l * 0.14 }) }
      for (let q = 0; q < 2; q++) { const f = 0.35 + 0.5 * R(), s = R() < 0.5 ? -1 : 1, l = 0.3 + 0.8 * R(), bx = lerp(x, X, f), bz = lerp(z, Z, f), by = lerp(h, H, f) + r * 0.7; timber(p, [bx, by, bz], [bx - dz * s * l * 0.7 + dx * l * 0.4, by + l * 0.5, bz + dx * s * l * 0.7 + dz * l * 0.4], r * 0.4, r * 0.12, { sides: 6, segs: 4, rough: 0.2, seed: R(), bend: 0.05 }) }
      for (let q = 0; q <= L; q += 0.7) hard(x + dx * q, z + dz * q, r + 0.05, h - 1, h + r * 1.6) } }
    add(p, 'wood') }
  // chestnut paling against the walking dunes; the dunes have won here and there
  { const p = part(), runs: readonly (readonly V2[])[] = [[[262, 392], [276, 396], [290, 402], [304, 404], [320, 402]], [[322, 372], [334, 380], [348, 384]]]
    for (const run of runs) for (let i = 1; i < run.length; i++) { const [ax, az] = outwards(...run[i - 1]), [bx, bz] = outwards(...run[i]), L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, n = Math.floor(L / 0.15); let px = 0, py = -99, pz = 0
      for (let k = 0; k < n; k++) { const f = k * 0.15, x = ax + dx * f, z = az + dz * f + 0.25 * Math.sin(f * 0.5), h = wideHeight(x, z), tilt = (noise(x * 0.16, z * 0.16) - 0.5) * 1.1, post = k % 14 === 0; if (!clear(x, z, 2) || (!post && (noise(x * 0.22, 9) < 0.34 || R() < 0.07))) { py = -99; continue }
        const tall = (post ? 1.25 : 0.95 + 0.14 * R()) * (0.7 + 0.5 * noise(x * 0.1, z * 0.1)), X = x - dz * tilt * tall * 0.6 + (R() - 0.5) * 0.06, Z = z + dx * tilt * tall * 0.6, y = h + tall; timber(p, [x, h - 0.25, z], [X, y, Z], post ? 0.055 : 0.024, post ? 0.045 : 0.014, { sides: post ? 7 : 4, segs: 2, flat: post ? 1 : 0.55, rough: 0.18, seed: R() }); if (post) hard(x, z, 0.12, h - 1, y)
        const wx = lerp(x, X, 0.72), wy = lerp(h, y, 0.72), wz = lerp(z, Z, 0.72); if (py > -9) timber(p, [px, py, pz], [wx, wy, wz], 0.006, 0.006, { sides: 3, segs: 1, rough: 0, seed: 0.1 }); px = wx; py = wy; pz = wz } }
    add(p, 'paling') }
  // mooring posts in the creeks, in twos and threes, each leaning its own way
  { const p = part(); for (let k = 0, n = 0; k < 3000 && n < 24; k++) { const x = -380 + R() * 460, z = 300 + R() * 280, h = wideHeight(x, z); if (h > -0.35 || h < -1.1 || z > shoreZ(x) - 18 || !clear(x, z, 4)) continue; let bank = false; for (const [q, w] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) bank ||= wideHeight(x + q, z + w) > 0.7; if (!bank) continue; n++
    for (let q = 0, m = 2 + Math.floor(R() * 3); q < m; q++) { const X = x + (R() - 0.5) * 3, Z = z + (R() - 0.5) * 3, H = wideHeight(X, Z), top = clamp(0.9 + 1.3 * R(), 0.6, 2.2); timber(p, [X, H - 0.6, Z], [X + (R() - 0.5) * 0.5, top, Z + (R() - 0.5) * 0.5], 0.13, 0.085, { sides: 9, segs: 6, rough: 0.2, seed: R() }); hard(X, Z, 0.2, H - 1, top) } }
    add(p, 'posts') }
}
