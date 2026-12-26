/** The fields on the chalk downs: flint walls with a rounded cope, a gate wherever a road goes through, a sheepfold and a dew pond. The lines are WALLS in plan.ts. */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { ATMOS_GLSL } from '../atmos.ts'
import { curve, lerp, noise, rng, smooth } from '../maths.ts'
import { detailUniform } from '../terrain.ts'
import { createBeacon } from './beacon.ts'
import { addTimber, part, timber, type Part, type V3 } from './drift.ts'
import { roadDist, wideHeight } from './ground.ts'
import { createShelf } from './shelf.ts'
import { chalkAt, SITES, WALLS } from './plan.ts'

/** Half the profile, foot to cope: metres out, metres up, and round again. */
const RING: readonly (readonly [number, number])[] = [[0.27, -0.35], [0.24, 0.3], [0.21, 0.74], [0.25, 0.76], [0.25, 0.82], [0.12, 0.84], [-0.12, 0.84], [-0.25, 0.82], [-0.25, 0.76], [-0.21, 0.74], [-0.24, 0.3], [-0.27, -0.35]]
const FRAG = /* glsl */`
varying vec3 vW, vNw; varying vec3 vK; vec3 kBump; float kR;
float kH(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 kH2(vec2 p){ return vec2(kH(p), kH(p + 41.7)); }
float kN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(kH(i), kH(i+vec2(1,0)), f.x), mix(kH(i+vec2(0,1)), kH(i+vec2(1,1)), f.x), f.y); }
/** Knobs of flint: x how far to the middle, y to the next one, z which. */
vec3 knob(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9., id = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = vec2(x, y), o = kH2(i + g) * .7 + .15; float d = length((g + o - f) * vec2(1., 1.12)); if (d < a){ b = a; a = d; id = kH(i + g + 7.); } else if (d < b) b = d; } return vec3(a, b, id); }
float dome(vec2 p){ vec3 k = knob(p); return smoothstep(.02, .30, k.y - k.x); }
vec3 flint(vec3 N){
  float dist = length(cameraPosition - vW), near = 1. - smoothstep(9., 45., dist); vec2 q = vec2(vK.x + (kN(vK.xy * 2.3) - .5) * .16, vK.y + (kN(vK.xy * 2.1 + 9.) - .5) * .12) * vec2(9.5, 11.); q.y += (floor(q.x * .13) * .37); bool cope = vK.y > .75;
  vec3 k = knob(q); float d = smoothstep(.02, .30, k.y - k.x); float rind = smoothstep(.55, .8, kN(q * 1.7 + k.z * 9.));
  vec3 stone = mix(vec3(.155, .16, .17), vec3(.29, .295, .30), k.z); stone = mix(stone, vec3(.36, .27, .18), step(.86, k.z)); stone = mix(stone, vec3(.62, .60, .54), max(rind * .6, step(k.z, .13) * .7)); vec3 mortar = vec3(.40, .375, .32);
  vec3 c = mix(mortar, stone * (.75 + .35 * d), smoothstep(.12, .5, d)); c = mix(vec3(.33, .325, .315), c, max(near, .35));
  float e = .09; kBump = vec3(dome(q + vec2(e, 0.)) - d, dome(q + vec2(0., e)) - d, 0.) * near * .9;
  if (cope){ float br = fract(vK.x * 4.6), gap = smoothstep(.0, .07, br) * smoothstep(1., .93, br), id = kH(vec2(floor(vK.x * 4.6), 3.)); c = mix(vec3(.30, .28, .25), mix(vec3(.27, .20, .16), vec3(.42, .33, .26), id), mix(.8, gap, near)) * (.7 + .3 * id + .3 * kN(vW.xz * 9.)); kBump = vec3((smoothstep(.75, 1., br) - smoothstep(.25, 0., br)) * .7, (kN(vK.xy * vec2(23., 31.)) - .5) * .6, 0.) * near; }
  if (vK.z > 5.){ float id = kH(vec2(vK.x, 3.)); c = mix(vec3(.25, .235, .22), vec3(.47, .44, .385), id) * (.72 + .5 * kN(vW.xz * 11. + vW.y * 9.)); c = mix(c, vec3(.17, .175, .185), step(.72, id) * .8); kBump = vec3(kN(vW.xz * 17. + vW.y * 13.) - .5, kN(vW.zx * 19. + vW.y * 11.) - .5, 0.) * near * .8; }
  float moss = smoothstep(.50, .72, kN(vW.xz * 1.3 + vW.y) * .7 + .3 * kN(vW.xz * 6.) + (cope ? .10 : -.06) + smoothstep(.35, .0, vK.y) * .22); c = mix(c, mix(vec3(.13, .17, .045), vec3(.30, .31, .10), kN(vW.xz * 14.)), moss * .85);
  c = mix(c, vec3(.60, .47, .16), smoothstep(.80, .88, kN(vW.xz * 3.7 + 11.)) * .55 * float(cope)); c *= mix(.62, 1., smoothstep(-.1, .32, vK.y)); kR = .92; return c;
}`
function flintMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); m.name = 'flint wall'; m.customProgramCacheKey = () => m.name
  m.onBeforeCompile = s => { s.uniforms.uDetail = detailUniform
    s.vertexShader = 'attribute vec3 aWall; varying vec3 vW, vNw, vK;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = aWall; vW = position; vNw = normal;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + ATMOS_GLSL + FRAG).replace('#include <map_fragment>', 'diffuseColor.rgb = flint(normalize(vNw));').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = kR;')
      .replace('#include <normal_fragment_maps>', '{ vec3 n = normalize(vNw), t = normalize(cross(vec3(0., 1., 0.), n) + 1e-4), u = cross(n, t); normal = normalize((viewMatrix * vec4(normalize(n - t * kBump.x - u * kBump.y), 0.)).xyz); }') }
  return m
}
const o2: [number, number] = [0, 0]
/** May a wall stand here? */
const free = (x: number, z: number) => { if (roadDist(x, z) < 2.7 || wideHeight(x, z) < 4) return false; chalkAt(x, z, o2, 12); return !(o2[0] > -9 && o2[0] < 20) && SITES.every(s => Math.hypot(s.x - x, s.z - z) > s.flat + 1.5) }
function gate(p: Part, a: V3, b: V3, open: number, seed: number) {
  const R = rng(seed), W = 2.9, base = Math.atan2(b[2] - a[2], b[0] - a[0]), w = base + open, X = Math.cos(w), Z = Math.sin(w), at = (u: number, y: number): V3 => [a[0] + X * u, a[1] + y, a[2] + Z * u]
  for (const q of [a, b]) timber(p, [q[0], q[1] - 0.5, q[2]], [q[0] + 0.02, q[1] + 1.35, q[2]], 0.11, 0.1, { sides: 8, segs: 4, rough: 0.1, seed: R(), square: true })
  for (const y of [0.22, 0.42, 0.62, 0.84, 1.1]) timber(p, at(0.12, y), at(W, y - 0.03), y > 1 ? 0.05 : 0.04, 0.04, { sides: 8, segs: 3, flat: 0.45, rough: 0.08, seed: R(), square: true })
  for (const u of [0.14, W - 0.04]) timber(p, at(u, 0.12), at(u, u < 1 ? 1.3 : 1.14), 0.055, 0.05, { sides: 8, segs: 2, flat: 0.7, rough: 0.08, seed: R(), square: true }); timber(p, at(0.16, 0.24), at(W - 0.1, 1.04), 0.04, 0.04, { sides: 8, segs: 3, flat: 0.45, rough: 0.08, seed: R(), square: true })
}
export function createDowns(ctx: Ctx) {
  const W = ctx.spaces.world, mat = flintMaterial(), wood = part(), n = RING.length
  WALLS.forEach((line, li) => {
    const c = curve(line, 0.4), run: (readonly [number, number])[] = []; let P: number[] = [], A: number[] = [], I: number[] = [], along = li * 50, last: V3 | null = null
    const flush = () => { if (!P.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aWall', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.name = 'flint wall'; m.castShadow = m.receiveShadow = true; W.scene.add(m); P = []; A = []; I = [] }
    const build = () => {
      const m = run.length; if (m < 5) { run.length = 0; return }
      const s0 = P.length / 3
      for (let i = 0; i < m; i++) { const [x, z] = run[i], a = run[Math.max(0, i - 1)], b = run[Math.min(m - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, h = wideHeight(x, z)
        along += i ? Math.hypot(x - run[i - 1][0], z - run[i - 1][1]) : 0; const old = smooth(0.62, 0.8, noise(along * 0.045 + li * 7, 5)), tall = 1 - 0.5 * old + (noise(along * 0.6, li) - 0.5) * 0.12, lean = (noise(along * 0.12, li + 4) - 0.5) * 0.14
        for (const [u, y] of RING) { const Y = (y > 0 ? y * tall : y) + (y > 0.8 ? (noise(along * 4.4, u * 3 + li) - 0.5) * 0.11 : 0), U = u + lean * Math.max(0, y) + (y > 0.1 && y < 0.7 ? (noise(along * 1.7, y * 9 + (u > 0 ? 3 : 0)) - 0.5) * 0.05 : 0); P.push(x - dz * U, h + Y, z + dx * U); A.push(along, y, u) }
        if (i) for (let k = 0; k < n - 1; k++) { const v = s0 + (i - 1) * n + k; I.push(v, v + 1, v + n, v + 1, v + n + 1, v + n) }
        if (i % 4 === 1 && i < m - 1) W.colliders.add({ kind: 'box', x, z, hx: 0.95, hz: 0.25, yaw: Math.atan2(-dz, dx), y0: h - 1, y1: h + tall - 0.05 }) }
      // the cope: rough stones on edge, no two alike
      { let q = 0.12, i = 0, id = li * 1000; const Q = rng(910 + li * 37 + m); let done = 0
        while (i < m - 1) { const [ax, az] = run[i], [bx, bz] = run[i + 1], l = Math.hypot(bx - ax, bz - az) || 1; if (q - done > l) { done += l; i++; continue }
          const t = (q - done) / l, dx = (bx - ax) / l, dz = (bz - az) / l, long = 0.13 + Q() * 0.15, v = (s0 + i * n + 5) * 3, w = v + n * 3, y = lerp(P[v + 1], P[w + 1], t), cx = lerp((P[v] + P[v + 3]) / 2, (P[w] + P[w + 3]) / 2, t), cz = lerp((P[v + 2] + P[v + 5]) / 2, (P[w + 2] + P[w + 5]) / 2, t); id++
          if (Q() > 0.045) { const hi = 0.15 + Q() * 0.13, wide = 0.21 + Q() * 0.07, tip = (Q() - 0.5) * 0.12, turn = (Q() - 0.5) * 0.35, ux = dx - dz * turn, uz = dz + dx * turn, off = (Q() - 0.5) * 0.06, C: V3[] = []
            for (const [a, b, k] of [[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]) { const A = a * long / 2 * (k ? 0.72 + Q() * 0.2 : 1) + k * tip, B = b * wide * (k ? 0.5 + Q() * 0.32 : 1) + off; C.push([cx + ux * A - uz * B, y - 0.05 + k * hi * (0.82 + Q() * 0.3) + (k ? 0.04 : 0), cz + uz * A + ux * B]) }
            for (const f of [[4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]]) { const e = P.length / 3; for (const c of f) { P.push(...C[c]); A.push(id, 0.9, 9) } I.push(e, e + 1, e + 2, e, e + 2, e + 3) } }
          q += long + 0.015 } }
      for (const [i, flip] of [[0, false], [m - 1, true]] as const) { const e = P.length / 3, b = s0 + i * n; for (let k = 0; k < n; k++) { P.push(P[(b + k) * 3], P[(b + k) * 3 + 1], P[(b + k) * 3 + 2]); A.push(along + (RING[k][0]), RING[k][1], 0) } for (let k = 1; k < n - 1; k++) { if (flip) I.push(e, e + k, e + k + 1); else I.push(e, e + k + 1, e + k) } }
      const f = run[0], e = run[m - 1], fh = wideHeight(f[0], f[1]), A0: V3 = [f[0], fh, f[1]]
      if (last && Math.hypot(last[0] - f[0], last[2] - f[1]) < 14 && roadDist((last[0] + f[0]) / 2, (last[2] + f[1]) / 2) < 2.7) gate(wood, last, A0, 1.75, 700 + li * 13 + m)
      last = [e[0], wideHeight(e[0], e[1]), e[1]]; run.length = 0
    }
    for (const [x, z] of c) { if (free(x, z)) { run.push([x, z]); if (run.length > 130) { const keep = run[run.length - 1]; build(); flush(); last = null; run.push(keep) } } else build() } build(); flush()
  })
  // hurdles set in a ring for a flock that is somewhere else
  { const R = rng(515), cx = 222, cz = 420, r = 6.5, N = 13; for (let i = 0; i < N - 1; i++) { const a = i / N * 6.283, b = (i + 0.94) / N * 6.283, p = (w: number, y: number): V3 => { const x = cx + Math.cos(w) * r, z = cz + Math.sin(w) * r; return [x, wideHeight(x, z) + y, z] }
    for (const w of [a, b]) timber(wood, p(w, -0.3), p(w, 1.1), 0.045, 0.035, { sides: 7, segs: 3, rough: 0.16, seed: R() }); for (const y of [0.25, 0.45, 0.66, 0.9]) timber(wood, p(a, y), p(b, y + (R() - 0.5) * 0.05), 0.026, 0.022, { sides: 6, segs: 3, rough: 0.2, seed: R() }); const q = p((a + b) / 2, 0); W.colliders.add({ kind: 'box', x: q[0], z: q[2], hx: 1.4, hz: 0.12, yaw: -((a + b) / 2 + Math.PI / 2), y0: q[1] - 1, y1: q[1] + 1 }) } }
  // somewhere to sit: by the first bend, and at the edge of the land with the coast in front
  const flat = (x: number, z: number, y: number): V3 => [x, wideHeight(x, z) + y, z]
  for (const [i, x, z, yaw] of [[0, 97, 394, -2.0], [1, 249, 586, 1.35], [2, 229, 421, 1.9]] as const) {
    const rx = Math.cos(yaw), rz = -Math.sin(yaw), fx = Math.sin(yaw), fz = Math.cos(yaw), y0 = Math.max(...[-1, 1].map(s => wideHeight(x + rx * s * 0.7, z + rz * s * 0.7))), at = (u: number, y: number, f = 0): V3 => [x + rx * u + fx * f, y0 + y, z + rz * u + fz * f]
    for (const u of [-0.62, 0.62]) { timber(wood, at(u, -0.5), at(u, 0.4), 0.17, 0.15, { sides: 10, segs: 4, rough: 0.12, seed: 0.3 + i + u }); timber(wood, at(u, 0.3, -0.2), at(u * 1.02, 0.98, -0.34), 0.05, 0.04, { sides: 8, segs: 3, square: true, rough: 0.1, seed: i + 0.1 }) }
    timber(wood, at(-0.95, 0.44), at(0.97, 0.45), 0.2, 0.19, { sides: 10, segs: 8, flat: 0.28, rough: 0.09, seed: 0.7 + i, square: true }); timber(wood, at(-0.88, 0.86, -0.3), at(0.9, 0.84, -0.3), 0.1, 0.09, { sides: 8, segs: 8, flat: 0.35, rough: 0.12, seed: 0.9 + i, square: true })
    W.colliders.add({ kind: 'box', x, z, hx: 0.95, hz: 0.25, yaw, y0: y0 - 1, y1: y0 + 0.5 }); const pos = new THREE.Vector3(...at(0, 0.5)); ctx.interactables.add({ space: 'world', position: pos, radius: 1.7, priority: -1, prompt: () => ctx.player.state === 'sit' ? null : 'Sit a while', interact: () => ctx.player.sit(pos.clone(), yaw, true) })
  }
  { // the beacon: three legs, a ladder and an iron basket that has been cold for seven years
    const x = 233, z = 556, y = wideHeight(x, z), leg = (k: number, h: number): V3 => { const a = k * 2.0944 + 0.4, r = 1.35 * (1 - h / 5.4); return h < 0.1 ? flat(x + Math.cos(a) * r, z + Math.sin(a) * r, -0.4) : [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r] }
    for (let k = 0; k < 3; k++) { timber(wood, leg(k, 0), leg(k, 4.5), 0.13, 0.09, { segs: 6, rough: 0.12, seed: k + 0.2 }); for (const h of [1.2, 2.7]) timber(wood, leg(k, h), leg(k + 1, h + 0.1), 0.055, 0.05, { segs: 3, rough: 0.14, seed: k + h }); W.colliders.add({ kind: 'circle', x: leg(k, 0)[0], z: leg(k, 0)[2], r: 0.18 }) }
    for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, p = (r: number, h: number): V3 => [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r], q = (r: number, h: number): V3 => [x + Math.cos(a + 0.4488) * r, y + h, z + Math.sin(a + 0.4488) * r]; timber(wood, p(0.34, 4.35), p(0.62, 5.25), 0.024, 0.02, { sides: 6, segs: 2, rough: 0.05, seed: k }); for (const [r, h] of [[0.36, 4.4], [0.5, 4.85], [0.62, 5.24]]) timber(wood, p(r, h), q(r, h), 0.024, 0.024, { sides: 6, segs: 1, rough: 0.05, seed: k + h }) }
    const R = rng(77); for (let k = 0; k < 9; k++) { const a = R() * 6.283; timber(wood, [x + Math.cos(a) * 0.4, y + 4.5 + R() * 0.3, z + Math.sin(a) * 0.4], [x - Math.cos(a) * 0.45, y + 4.75 + R() * 0.45, z - Math.sin(a) * 0.4], 0.06, 0.05, { sides: 7, segs: 3, rough: 0.2, seed: R() }) }
  }
  fingerpost(ctx, wood); createShelf(ctx, wood); createBeacon(ctx)
  addTimber(ctx, wood, 'gates')
}
/** Where the ways part under the hare. The arms point along the first stretch of each road. */
function fingerpost(ctx: Ctx, wood: Part) {
  const W = ctx.spaces.world, x = 80.2, z = 350.4, y = wideHeight(x, z), arms = [['Lighthouse & cliff', 0.76, 2.2], ['The shore, by the pans', -0.66, 1.87], ['Home', 3.42, 2.2]] as const
  timber(wood, [x, y - 0.6, z], [x + 0.03, y + 2.55, z], 0.1, 0.085, { sides: 8, segs: 6, rough: 0.07, seed: 0.41, square: true }); W.colliders.add({ kind: 'circle', x, z, r: 0.16 })
  const R = 128, cv = document.createElement('canvas'); cv.width = 700; cv.height = R * 4; const g = cv.getContext('2d')!, t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  const draw = () => { g.fillStyle = '#d9d2c0'; g.fillRect(0, 0, 700, R * 4); for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(90,78,60,${0.03 + (i * 37 % 10) / 130})`; g.fillRect(i * 193 % 900, i * 61 % (R * 4), 200 + i * 71 % 500, 1 + i % 3) } g.fillStyle = '#2b2a28'; g.textAlign = 'center'; g.textBaseline = 'middle'
    arms.forEach(([s], i) => { let px = 92; do g.font = `600 ${px}px "Iowan Old Style", Palatino, Georgia, serif`; while (g.measureText(s).width > 610 && (px -= 4)); g.fillText(s, 350, R * (i + 0.54)) }); t.needsUpdate = true }
  draw(); void document.fonts?.ready.then(draw)
  const P: number[] = [], U: number[] = [], w = 1.35, h = 0.25
  arms.forEach(([, yaw, up], r) => { const ux = Math.sin(yaw), uz = Math.cos(yaw); for (const s of [1, -1]) { const at = (a: number, b: number, d = 0.125) => { P.push(x + ux * a - uz * s * d, y + up + b, z + uz * a + ux * s * d); U.push(s > 0 ? a / w : 1 - a / w, 1 - (r + 0.5 - b / h) / 4) }, tri = (a: [number, number], b: [number, number], c: [number, number]) => { for (const q of s > 0 ? [a, b, c] : [a, c, b]) at(...q) }
    const q0 = -0.18, e = w, m = h / 2; tri([q0, -m], [e, -m], [e, m]); tri([q0, -m], [e, m], [q0, m]); tri([e, -m], [e + 0.16, 0], [e, m]) } })
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, side: THREE.DoubleSide })); m.name = 'fingerpost'; m.castShadow = m.receiveShadow = true; W.scene.add(m)
}
