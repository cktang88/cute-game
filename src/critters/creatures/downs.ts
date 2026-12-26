/**
 * Downland sheep: the woolly-faced, short-legged kind that belongs on chalk. Ears straight out, a broad dark nose, a mouth that smiles by itself, dense crinkled wool.
 * Shapes, wool, seven faces and seven habits; sheep.ts keeps the flock.   createSheep(ctx, { breed: 'down', ... })
 */
import * as THREE from 'three'
import { rng } from '../../world/layout.ts'
import { at, ball, tube } from '../body.ts'
import { Field, type Part } from '../sdf.ts'
import { sculpt } from './crabs.ts'
import { eyeBall } from './frogs.ts'
import { leaf, looseSeed, type Sheep } from './sheep.ts'

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), C = (h: string) => new THREE.Color(h), cl = THREE.MathUtils.clamp, ss = (a: number, b: number, x: number) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
const WOOL = C('#fff3dc'), SHADE = C('#d9bfa0'), FACE = C('#ecd8c2'), MUZZLE = C('#fbeedd'), NOSE = C('#5b3b3a'), MOUTH = C('#4a2a2a'), BLUSH = C('#f0a08e'), HOOF = C('#4a3632')

/** What tells one from another: size, wool, face, ears (lower than 0 hang), and how large the eyes are. (Never half-shut eyes: a lid straight across looks cross.) In the order of the almanac. */
export const faceTint = (i: number) => C(FACES[i % 7].face).multiply(FACE)
export const FACES = [
  { size: 1.02, wool: '#f6ead6', face: '#e6d6c8', ear: -0.35, eye: 1 },      // Not Today
  { size: 0.96, wool: '#fffaf0', face: '#ffffff', ear: 0.35, eye: 1.08 },      // Perhaps
  { size: 1.06, wool: '#efe3d2', face: '#c4ad9c', ear: -0.1, eye: 1 },      // After You
  { size: 1.12, wool: '#fff0d8', face: '#f6e6d4', ear: -0.6, eye: 0.96 },   // In a Minute
  { size: 1, wool: '#fdf4e6', face: '#d9c4b2', ear: 0.55, eye: 1.14 },         // Pardon
  { size: 0.98, wool: '#e2d2c0', face: '#94796c', ear: 0.15, eye: 1.04 },   // Thank You
  { size: 0.74, wool: '#fffdf6', face: '#fff4e8', ear: 0.1, eye: 1.2 },        // Yes
] as const

/** 0 for close by, 1 for a few metres off (and for low quality), 2 for afar. The bumps are the same ones, so nobody changes shape. */
export function downShapes(level: number) {
  const low = level > 0, q = [1, 1.7, 2.7][level], T = new THREE.Color(), R = rng(88), n = V(0, 0, 0)
  const bumps = (c: THREE.Vector3, r: THREE.Vector3, m: number, s: number, k: number, keep: (n: THREE.Vector3) => boolean = () => true): Part[] => { const out: Part[] = []; for (let i = 0; i < m; i++) { const y = 1 - 2 * (i + 0.5) / m, w = Math.sqrt(1 - y * y), t = i * 2.39996; n.set(Math.cos(t) * w + (R() - 0.5) * 0.24, y + (R() - 0.5) * 0.24, Math.sin(t) * w + (R() - 0.5) * 0.24).normalize(); if (!keep(n)) continue; const e = s * (0.7 + 0.6 * R()); out.push({ bone: 0, a: [c.x + n.x * r.x, c.y + n.y * r.y, c.z + n.z * r.z], r: [e, e, e], k }) } return out }
  const wool = (y0: number, y1: number) => (x: number, y: number) => T.copy(WOOL).lerp(SHADE, 0.75 * ss(y1, y0, y) + 0 * x)
  const B = V(0, 0.335, -0.025), BR = V(0.222, 0.198, 0.27)
  const body = sculpt([{ bone: 0, a: [B.x, B.y, B.z], r: [BR.x, BR.y, BR.z] }, { bone: 0, a: [0, 0.385, 0.15], r: [0.125, 0.125, 0.12], k: 0.06 }, ...bumps(B, BR, 62, 0.052, 0.034), ...bumps(V(0, 0.385, 0.15), V(0.125, 0.125, 0.115), 26, 0.034, 0.018, v => v.z > -0.2)], 0.0245 * q, wool(0.14, 0.36), [], 0.9)
  const skull: Part[] = [{ bone: 0, a: [0, 0.035, 0.07], r: [0.117, 0.108, 0.108] }, { bone: 0, a: [0, -0.004, 0.11], r: [0.1, 0.068, 0.086], k: 0.05 }, { bone: 0, a: [0, -0.02, 0.166], r: [0.066, 0.05, 0.058], k: 0.045 }]
  // wool all over the head but for the eyes and the muzzle: a tuft between the ears, full cheeks
  const H = V(0, 0.036, 0.055), HR = V(0.115, 0.108, 0.105), open = (v: THREE.Vector3) => v.z > 0.3 && v.y < 0.6 && !(Math.abs(v.x) > 0.74 && v.y < 0.05)
  const cap = sculpt([{ bone: 0, a: [0, 0.045, 0.03], r: [0.114, 0.106, 0.098] }, ...bumps(H, HR, 64, 0.031, 0.014, v => !open(v)), { bone: 0, a: [0, 0.142, 0.1], r: [0.046, 0.034, 0.04], k: 0.02 }, { bone: 0, a: [0.034, 0.15, 0.068], r: [0.036, 0.032, 0.036], k: 0.014 }, { bone: 0, a: [-0.036, 0.146, 0.07], r: [0.036, 0.032, 0.036], k: 0.014 }], 0.0165 * q, wool(-0.09, 0.05), [], 0.9)
  const face = new Field(skull), on = (x: number, y: number, out = 0.001) => { const h = face.ray([x * 1.3, y, 0.5], [-x * 0.3 / 0.34, 0, -1])!; return V(h.p[0] + h.n[0] * out, h.p[1] + h.n[1] * out, h.p[2] + h.n[2] * out) }
  // the smile runs up into the cheeks; a line goes down to it from the nose
  const K = [14, 8, 4][level], half = (s: number) => tube(Array.from({ length: K + 1 }, (_, i) => { const t = i / K; return on(s * t * 0.042, -0.042 - 0.009 * Math.sin(t * Math.PI) + 0.017 * t * t) }), t => 0.0017 + 0.0009 * Math.sin(t * Math.PI), K, 5), line = tube([on(0, -0.022), on(0, -0.032), on(0, -0.042)], () => 0.0018, 4, 5)
  const nose = on(0, -0.006, -0.004)
  const head = sculpt(skull, 0.0135 * q, (x, y, z) => { const ax = Math.abs(x); T.copy(FACE).lerp(MUZZLE, 0.95 * ss(0.085, 0.035, Math.hypot(x * 0.9, (y + 0.022) * 1.1)) * ss(0.1, 0.15, z)); return T.lerp(BLUSH, 0.5 * ss(0.034, 0.008, Math.hypot(ax - 0.09, (y + 0.02) * 1.2)) * ss(0.06, 0.1, z)) },
    [[half(1), MOUTH, 0.6], [half(-1), MOUTH, 0.6], [line, MOUTH, 0.6], [at(ball(0.0165, 1.35, 0.82, 0.6, [16, 12, 7][level]), nose.x, nose.y, nose.z), NOSE, 0.32], ...[1, -1].flatMap(s => [[leaf(s, 0), (x: number) => T.copy(C('#eda193')).lerp(FACE, ss(0.17, 0.22, Math.abs(x))), 0.75], [leaf(s, 1), FACE, 0.75]] as [THREE.BufferGeometry, THREE.Color, number][])], 0.75)
  const bud = sculpt([{ bone: 0, a: [0, 0.35, -0.31], r: [0.042, 0.05, 0.036] }, { bone: 0, a: [0, 0.31, -0.325], r: [0.034, 0.04, 0.03], k: 0.02 }], 0.02 * q, wool(0.26, 0.36), [], 0.9)
  const leg = sculpt([{ bone: 0, a: [0, 0.03, 0], b: [0, -0.07, 0], r: [0.04, 0.032] }, { bone: 0, a: [0, -0.085, 0], r: [0.036, 0.026, 0.036], k: 0.014 }, { bone: 0, a: [0, -0.125, 0.006], r: [0.028, 0.026, 0.032], k: 0.008 }], 0.0145 * q, (_, y) => T.copy(WOOL).lerp(FACE, ss(-0.07, -0.1, y)).lerp(HOOF, ss(-0.11, -0.116, y)), [], 0.75)
  return { core: body, head, bud, leg, wool: new THREE.PlaneGeometry(1e-4, 1e-4) as THREE.BufferGeometry, cap, seed: looseSeed(), eye: level > 1 ? ball8() : eyeBall(low), eyeAt: on(0.066, 0.027, -0.0265) }
}
const ball8 = () => sculpt([{ bone: 0, a: [0, 9, 0], r: [0.006, 0.006, 0.006] }], 0.03, () => C('#2a1418'), [[ball(0.0435, 1, 1.05, 0.95, 10), C('#2a1418'), 0.5]])
/** Dense wool: curls a couple of centimetres across, darker between them. From afar they melt into one soft surface. */
export const fleece = () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }); m.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying mat3 vT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position; vT = normalMatrix * mat3(instanceMatrix);')
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vO; varying mat3 vT; vec3 h33(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
    vec4 curl(vec3 x){ vec3 i = floor(x), f = fract(x), d = vec3(0.); float a = 9.; for (int q = 0; q < 27; q++) { vec3 o = vec3(q % 3 - 1, (q / 3) % 3 - 1, q / 9 - 1), r = o + .15 + .7 * h33(i + o) - f; float l = dot(r, r); if (l < a) { a = l; d = -r; } } return vec4(d, sqrt(a)); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec4 cu = curl(vO * 78.); float fine = 1. - smoothstep(.25, .9, length(fwidth(vO)) * 78.), ring = .5 + .5 * sin(cu.w * 17. + atan(cu.y, cu.x) * 1.); diffuseColor.rgb *= mix(1., mix(1.03, .86, smoothstep(.3, .9, cu.w)) * (.97 + .05 * ring), fine);`)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + vT * cu.xyz * .5 * fine);')
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .9, .78) * (.1 + .42 * pow(1. - saturate(dot(normalize(vNormal), normalize(vViewPosition))), 2.2));') }; m.customProgramCacheKey = () => 'fleece3'; return m }

/** What a habit needs to know. `to`: where it wants to be; the flock code walks it there. */
export interface Mind { dt: number; /** from the sheep to the player */ px: number; pz: number; pd: number; pv: number; /** the bell is still in its ears: where it rang */ bell: { x: number; z: number } | null; /** somebody opens an umbrella at it */ brolly: boolean; /** nobody of the others is nearer to where they are going */ first: boolean; R: () => number }
/** Changes where it goes, how fast, and which way it looks. Returns true when the habit has had its say and the common life of grazing waits. */
export function habit(i: number, s: Sheep, m: Mind): boolean {
  const { px, pz, pd, dt } = m, go = (x: number, z: number, v: number) => { s.gx = x; s.gz = z; s.pace = v; s.graze = 0; s.wait = 2 }, stay = () => { s.gx = s.x; s.gz = s.z; s.graze = 0; s.wait = Math.max(s.wait, 1) }
  s.mind = Math.max(0, s.mind - dt); const away = Math.atan2(-px, -pz)
  if (m.brolly && pd < 5.5) { s.rest = false; go(s.x - px / pd * 3, s.z - pz / pd * 3, pd < 3 ? 1.7 : 1.1); return true } // nobody, whatever their name, walks into an umbrella
  const b = m.bell, near = b ? Math.hypot(b.x - s.x, b.z - s.z) : 0
  if (b) switch (i % 7) {
    case 3: if (!s.rest && s.mind <= 0) { s.rest = true } stay(); return true                                                       // In a Minute lies down when called
    case 6: s.rest = false; if (near > 13) { stay(); s.face = Math.atan2(b.x - s.x, b.z - s.z); return true } go(s.x - (b.x - s.x) / (near || 1) * 4, s.z - (b.z - s.z) / (near || 1) * 4, 2.1); return true          // Yes runs away
    case 2: if (m.first && near < 40) { stay(); s.face = Math.atan2(b.x - s.x, b.z - s.z); return true } break                      // After You lets somebody else go first
    case 4: if (s.told < 2) { stay(); s.face = Math.atan2(px, pz); return true } }                                                  // Pardon has to be told twice
  if (b) { if (near > 2.2 + 0.25 * i) go(b.x, b.z, near > 5 ? 2.7 : near > 3.4 ? 1.7 : 1); else { stay(); s.face = Math.atan2(px, pz) } return true }
  switch (i % 7) {
    case 0: if (pd < 7) { if (s.wait > 0 || s.graze) { stay(); s.graze = s.t % 14 < 8 ? 1 : 0 } s.face = away; return true } break   // Not Today: its back, whichever side you come from
    case 1: if (s.mind > 0) { stay(); s.tilt = 1; return true } s.tilt = 0; if (pd < 6 && m.pv > 0.5 && pd > 1.3) { go(s.x + px / pd * 2, s.z + pz / pd * 2, 1.2); if ((s.steps += s.speed * dt) > 4) { s.steps = 0; s.mind = 7 } return true } break // Perhaps: ten steps, then a think
    case 3: if (s.rest && pd > 8) { s.rest = false; s.mind = 20 } if (s.rest) { stay(); return true } break
    case 4: if (pd < 7 && pd > 0.85) { go(s.x + px, s.z + pz, 0.9); return true } if (pd <= 0.85) { stay(); s.face = Math.atan2(px, pz); return true } break
    case 6: if (s.mind > 6 && pd < 6) { go(s.x - px / pd * 3, s.z - pz / pd * 3, 2.1); return true } if (pd > 3.2 && s.mind <= 0) { s.rest = true; stay(); return true } if (s.rest) { stay(); if (pd < 1.7) { s.rest = false; s.mind = 9; go(s.x - px / pd * 4, s.z - pz / pd * 4, 2.1) } return true } break
  }
  return false
}
