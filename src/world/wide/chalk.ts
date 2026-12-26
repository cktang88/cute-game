/** The white cliffs of the Saltings. The ground's grid can only slope, so the bake makes one hard step (tools/wide.mjs) and this wall stands before it: flutes and buttresses, beds of flint, a buff cap under the turf, fallen blocks at the foot. The turf runs on over the step to a lip of its own. */
import { seeThrough } from '../../critters/veil.ts'
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { ATMOS_GLSL } from '../atmos.ts'
import { clamp, fbm, lerp, noise, rng, smooth, type V2 } from '../maths.ts'
import { shadowProxy } from '../sun.ts'
import { detailUniform } from '../terrain.ts'
import { WIDE_SIZE } from '../lands.ts'
import { CHALK, CHALK_LEN, chalkAt, chalkEnds } from './plan.ts'
import { wideHeight } from './ground.ts'
import { wideColour } from './look.ts'

/** The wall stands this far before the line, so the step in the ground is always behind it. */
const OUT = 2.7, INNER = -3.8
const lines = CHALK.map((_, i) => { const a = CHALK[Math.max(0, i - 2)], b = CHALK[Math.min(CHALK_LEN, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] as V2 })
const along = (s: number) => { const i = clamp(Math.floor(s), 0, CHALK_LEN - 1), t = s - i, a = CHALK[i], b = CHALK[i + 1], m = lines[i], n = lines[i + 1], nx = lerp(m[0], n[0], t), nz = lerp(m[1], n[1], t), l = Math.hypot(nx, nz); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), nx / l, nz / l] as const }
let tops: Float32Array | null = null
/** Height of the turf at the edge. */
function topAt(s: number) {
  if (!tops) { const raw = CHALK.map((_, i) => { const [x, z, nx, nz] = along(i); return wideHeight(x + nx * -4.6, z + nz * -4.6) }); tops = Float32Array.from(raw, (_, i) => { let a = 0, w = 0; for (let k = -3; k <= 3; k++) { const v = raw[i + k]; if (v !== undefined) { a += v * (4 - Math.abs(k)); w += 4 - Math.abs(k) } } return a / w }) }
  const i = clamp(Math.floor(s), 0, CHALK_LEN - 1); return lerp(tops[i], tops[i + 1], s - i) - 1.8 * (1 - smooth(0, 10, Math.min(s, CHALK_LEN - s))) // the ends dive under the turf
}
/** Which way the beds lie: they dip a little to the east. */
const bedAt = (s: number, y: number) => (y + s * 0.02 + (noise(s * 0.05, 7) - 0.5) * 1.1) / 2.5
/** Straight planes that meet in upright edges, as jointed chalk breaks: a line from one random knot to the next. */
function edges(s: number, w: number, seed: number) { const u = s / w, i = Math.floor(u), k = (j: number) => { const v = Math.sin(j * 127.1 + seed * 311.7) * 43758.5; return v - Math.floor(v) }, a = i + 0.25 + 0.5 * k(i), l = u < a ? i - 1 : i, A = l + 0.25 + 0.5 * k(l), B = l + 1.25 + 0.5 * k(l + 1); return lerp(k(l + 50), k(l + 51), (u - A) / (B - A)) - 0.5 }
/** How far the face stands out at a place, and how much light a crease there loses. */
function relief(s: number, y: number, seed: number, o: number[]) {
  const big = (fbm(s * 0.06 + seed, y * 0.02, 2) - 0.5) * 2 + edges(s + (noise(y * 0.07, seed) - 0.5) * 3, 5.6, seed) * 3.3 + edges(s * 1.02 + y * 0.09, 2.1, seed + 9) * 1.05, wob = (noise(s * 0.09 + 5, y * 0.11 + seed) - 0.5) * 1.5
  // gullies that rain has cut from top to bottom, and finer flutes between them
  const g = 1 - Math.abs(2 * noise((s + wob * 1.4) * 0.17 + seed * 3, 0.5 + y * 0.012) - 1), gully = smooth(0.88, 0.99, g), f = 1 - Math.abs(2 * noise((s + wob) * 0.62 + 40, y * 0.05 + seed) - 1), flute = smooth(0.8, 0.98, f)
  // where a slab has lately come away the face is flat, sharp-edged and set back
  const b = bedAt(s, y), r = b - Math.floor(b), tall = b * 0.42 + noise(s * 0.11, 31) * 1.4, k = Math.floor(tall), cell = Math.floor((s + 3 * noise(k * 3.7, 2) + (noise(y * 0.5, s * 0.2) - 0.5) * 0.7) / 3.4), slab = noise(cell * 1.7 + 0.5, k * 1.3 + seed + 0.5), fresh = smooth(0.52, 0.6, noise(s * 0.07 + 9, y * 0.09 + seed)), step = (slab - 0.5) * 1.5 * (0.25 + 0.75 * fresh)
  const ledge = smooth(0, 0.1, r) * smooth(1, 0.72, r) * 0.17 * smooth(0.35, 0.7, noise(s * 0.16, Math.floor(b) * 5.3))
  o[0] = big + step + ledge - gully * (0.7 + 1.5 * noise(s * 0.05, 13)) - flute * 0.3 * (1 - fresh * 0.7) + (noise(s * 1.9, y * 1.7) - 0.5) * 0.2; o[1] = clamp(1 - gully * 0.6 - flute * 0.18 - (1 - smooth(0, 0.12, r)) * 0.1, 0, 1)
}
interface Part { P: number[]; A: number[]; I: number[] }
const part = (): Part => ({ P: [], A: [], I: [] })
const mesh = (p: Part) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.P, 3)); g.setAttribute('aChalk', new THREE.Float32BufferAttribute(p.A, 4)); g.setIndex(p.I); g.computeVertexNormals(); return g }

/** One stretch of the wall. aChalk: open sky 0..1, turf 0..1, metres below the edge, metres along. */
function wall(s0: number, s1: number, ds: number, dy: number, shrink = 0) {
  const p = part(), n = Math.round((s1 - s0) / ds) + 1; ds = (s1 - s0) / (n - 1); const NY = Math.ceil(33 / dy), CAP = 4, LIP = 3, rows = CAP + LIP + NY, o = [0, 1]
  const at = (s: number, y: number, top: number) => { relief(s, y, 3, o); const e = chalkEnds(s), lean = (top - y) * 0.085; return OUT + Math.max(-0.35, (o[0] + 1.1) * lerp(0.2, 1, e) * smooth(-0.5, 5, top - y) + lean - 0.9 * smooth(0.9, 0, Math.abs(y - 1.9) / 1.6) * smooth(0.35, 0.65, noise(s * 0.13, 3))) - shrink }
  for (let i = 0; i < n; i++) { const s = s0 + i * ds, [X, Z, nx, nz] = along(s), tuck = 7 * (1 - smooth(0, 9, s)) + 7 * (1 - smooth(0, 9, CHALK_LEN - s)), x = X - nx * tuck, z = Z - nz * tuck /* both ends run into the hill */, top = topAt(s) + 0.04, sunk = 1 - smooth(3, 13, Math.min(s, CHALK_LEN - s)), put = (d: number, y: number, ao: number, turf: number, below: number) => { if (sunk && turf) y = lerp(y, Math.min(y, wideHeight(x + nx * Math.min(d, -0.8), z + nz * Math.min(d, -0.8)) - 0.4), sunk); p.P.push(x + nx * d, y, z + nz * d); p.A.push(ao, turf, below, s) }
    const lip = OUT + 0.45 + (noise(s * 0.4, 6) - 0.5) * 1.5 + Math.max(0, at(s, top - 1.4, top) - OUT) * 0.75, sag = 0.12 + 0.5 * noise(s * 0.23, 1) ** 2
    for (let c = 0; c < CAP; c++) { const t = c / (CAP - 1), d = lerp(INNER, lip, t), h = wideHeight(x + nx * INNER, z + nz * INNER); put(d, (c === 0 ? h - 0.05 : lerp(h + 0.05, top, Math.min(1, t * 1.6))) - sag * t * t * t, 1, 1, 0) }
    put(lip + 0.07, top - sag - 0.16, 0.85, 1, 0.1); put(lip - 0.12, top - sag - 0.42, 0.45, 0.6, 0.4); put(Math.max(OUT - 0.3, lip - 0.5), top - sag - 0.62, 0.4, 0, 0.6)
    const foot = Math.min(wideHeight(x + nx * (OUT + 1.5), z + nz * (OUT + 1.5)), 2) - 1.4, y0 = top - sag - 0.8, rowsH = (y0 - foot) / (NY - 1)
    for (let r = 0; r < NY; r++) { const y = y0 - r * rowsH, d = at(s, y, top); put(d, y, o[1] * lerp(0.28, 1, smooth(-0.2, 2.6, y - foot - 1.4)), 0, top - y) } }
  for (let i = 1; i < n; i++) for (let r = 1; r < rows; r++) { const a = (i - 1) * rows + r - 1, b = a + 1, c = a + rows, d = c + 1; p.I.push(a, b, c, c, b, d) }
  return p
}
/** The Needle's Eye: a buttress that walks out into the sea, and the stack it once reached. `path` with a radius at every point. */
function limb(path: readonly (readonly [number, number, number, number, number])[], seed: number, fine: number) {
  const p = part(), c = new THREE.CatmullRomCurve3(path.map(q => new THREE.Vector3(q[0], q[1], q[2]))), len = c.getLength(), n = Math.ceil(len / fine), m = Math.ceil(26 / fine), o = [0, 1], t = new THREE.Vector3(), q = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), flat = new THREE.Vector3(path.at(-1)![0] - path[0][0], 0, path.at(-1)![2] - path[0][2]); if (flat.lengthSq() < 9) flat.set(1, 0, 0.3); flat.normalize(); v.set(-flat.z, 0, flat.x)
  for (let i = 0; i <= n; i++) { const k = i / n, f = k * (path.length - 1), j = Math.min(path.length - 2, Math.floor(f)); c.getPoint(k, q); c.getTangent(k, t); u.crossVectors(v, t).normalize(); const r1 = lerp(path[j][3], path[j + 1][3], f - j), r2 = lerp(path[j][4], path[j + 1][4], f - j)
    for (let a = 0; a <= m; a++) { const w = a / m * Math.PI * 2, cu = Math.cos(w), cv = Math.sin(w), sq = 1 / Math.pow(Math.abs(cu) ** 3 + Math.abs(cv) ** 3, 1 / 3) // squarish, as chalk breaks
      let x = q.x + (u.x * cu * r1 + v.x * cv * r2) * sq, y = q.y + u.y * cu * r1 * sq, z = q.z + (u.z * cu * r1 + v.z * cv * r2) * sq; relief(x * 0.7 + z * 0.6 + seed, y, seed, o); const d = o[0] * 0.62 * Math.min(1, r2 / 4) - 0.8 * smooth(1.4, 0, Math.abs(y - 0.9)); x += (u.x * cu + v.x * cv) * d; z += (u.z * cu + v.z * cv) * d; y += u.y * cu * d * 0.5
      const crown = smooth(0.6, 0.95, u.y * cu) * smooth(11, 14, y); p.P.push(x, y, z); p.A.push(o[1] * lerp(0.6, 1, smooth(0.8, 3, y)), crown, crown > 0.1 ? 0.2 : 4, w * (r1 + r2) / 2 + q.x) } }
  for (let i = 0; i < n; i++) for (let a = 0; a < m; a++) { const A = i * (m + 1) + a, B = A + 1, C = A + m + 1, D = C + 1; p.I.push(A, B, C, B, D, C) }
  return p
}
/** Blocks that came down, sharp ones on top and round ones in the wash. */
function blocks(ctx: Ctx, low: boolean) {
  const R = rng(815), p = part(), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler()
  const ball = (detail: number) => { const src = new THREE.IcosahedronGeometry(1, detail).attributes.position, key = new Map<string, number>(), ids: number[] = [], uniq: THREE.Vector3[] = []; for (let i = 0; i < src.count; i++) { v.fromBufferAttribute(src, i); const k = v.toArray().map(c => c.toFixed(3)).join(); let j = key.get(k); if (j === undefined) { key.set(k, j = uniq.length); uniq.push(v.clone()) } ids.push(j) } return { ids, uniq } }
  const big = ball(low ? 1 : 3), small = ball(1)
  for (let k = 0; k < (low ? 320 : 1700); k++) { const s = R() * CHALK_LEN, drift = noise(s * 0.11, 3); if (drift < 0.3 + 0.36 * R() || chalkEnds(s) < 0.3) continue
    const [x, z, nx, nz] = along(s), d = OUT + 1.4 + R() ** 2.6 * 13 * drift, S = (0.1 + 1.7 * R() ** 5 + 0.22 * R()) * (d > 10 ? 0.7 : 1), X = x + nx * d, Z = z + nz * d, h = wideHeight(X, Z), cuts = Array.from({ length: 9 }, () => { const c = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(); return [c, 0.36 + 0.34 * R()] as const }), b = p.P.length / 3, round = smooth(0.7, 0, h), { ids, uniq } = S < 0.42 ? small : big; if (h < -0.8) continue; q.setFromEuler(e.set(R() * 6, R() * 6, R() * 6)); const sx = S * (0.9 + 0.6 * R()), sy = S * (0.6 + 0.3 * R())
    for (const u of uniq) { let r = 1; for (const [c, w] of cuts) { const t = u.dot(c); if (t > 0.05) r = Math.min(r, w / t) } r = lerp(r, 0.8, round * 0.45) * (0.9 + 0.2 * noise(u.x * 3 + k, u.y * 3 + u.z * 2)); v.copy(u).multiplyScalar(r).applyQuaternion(q); const y = h + S * 0.1 + v.y * sy; p.P.push(X + v.x * sx, y, Z + v.z * S); p.A.push(smooth(-0.1, S * 0.8, y - h) * 0.6 + 0.4, 0, 6, X * 0.8 + Z * 0.6 + v.x * sx) }
    for (const j of ids) p.I.push(j + b); if (S > 0.5) ctx.spaces.world.colliders.add({ kind: 'circle', x: X, z: Z, r: S * 0.95, y0: h - 1, y1: h + S * 0.75 }) }
  return p
}
const FRAG = /* glsl */`
uniform sampler2DArray uDetail; uniform sampler2D uGroundTex; varying vec3 vW, vWN; varying vec4 vC; vec3 cN; float cR;
float cH(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float cN2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(cH(i), cH(i+vec2(1,0)), f.x), mix(cH(i+vec2(0,1)), cH(i+vec2(1,1)), f.x), f.y); }
float cF(vec2 p){ return cN2(p) * .55 + cN2(p * 2.1 + 3.) * .28 + cN2(p * 4.3 + 9.) * .17; }
vec3 c33(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
// the flat faces chalk breaks into: xyz the tilt of the nearest cell, w how far to the next one
vec4 cP(vec3 p, out float tone){ vec3 i = floor(p - .5), f = p - i; float a = 9., b = 9.; vec3 id = vec3(0.); for (int k = 0; k < 8; k++){ vec3 g = vec3(k & 1, (k >> 1) & 1, k >> 2), r = g + .1 + .8 * c33(i + g) - f; float d = dot(r, r); if (d < a){ b = a; a = d; id = i + g; } else if (d < b) b = d; } tone = c33(id + 71.).x; return vec4(c33(id + 19.) * 2. - 1., sqrt(b) - sqrt(a)); }
vec3 chalkAlbedo(){
  vec3 N = normalize(vWN); float dist = length(cameraPosition - vW), near = 1. - smoothstep(14., 60., dist), s = vC.w; vec2 fp = vec2(s, vW.y); if (N.y > .75) fp = vW.xz;
  float m1 = cF(vW.xz * .06 + vW.y * .05), m2 = cF(fp * .55 + 4.), m3 = cF(fp * vec2(2.6, 3.4)); vec4 g = texture(uDetail, vec3(fp * .55, 1.)), g2 = texture(uDetail, vec3(fp * .17 + .3, 1.));
  // chalk is white only where it broke last week; the rest is cream, grey-green and streaked by rain
  vec3 c = mix(vec3(.59, .58, .565), vec3(.76, .745, .72), smoothstep(.25, .75, m2 * .6 + m1 * .4)); c *= .90 + .16 * m3; c *= mix(1., .80 + .4 * g.z, near * .7) * (.92 + .16 * g2.z);
  float streak = cF(vec2(s * .9, vW.y * .045 + 3.)); c *= mix(vec3(1.), vec3(.74, .715, .685), smoothstep(.52, .78, streak) * .55); c = mix(c, c * vec3(1.05, .90, .68), smoothstep(.6, .82, cF(vec2(s * .5 + 7., vW.y * .08))) * .5);
  // flints: rows of dark knuckles along the beds
  float bd = (vW.y + s * .012 + (cN2(vec2(s * .05, 7.)) - .5) * 1.1 + 1.1 * sin(vW.y * .53 + 1.)) / 2.5, fr = abs(fract(bd + (cN2(vec2(s * .8, floor(bd))) - .5) * .13) - .5) * 2.5 + (cN2(fp * 9.) - .5) * .09, kn = cN2(vec2(s * mix(2.6, 6.5, cH(vec2(floor(bd), 3.))), floor(bd) * 7.)); float fl = smoothstep(.10, .05, fr + (1. - kn) * .13) * smoothstep(.45, .6, kn) * smoothstep(.42, .62, cN2(vec2(s * .31, floor(bd) * 3.))) * smoothstep(1., 2.2, vC.z); c = mix(c, vec3(.13, .135, .15), fl * .72 * (1. - smoothstep(90., 220., dist) * .5));
  // buff clay under the turf, run down in tongues
  float clay = smoothstep(2.6 + (cN2(vec2(s * .6, 2.)) - .5) * 3.6, .2, vC.z); c = mix(c, mix(vec3(.30, .19, .10), vec3(.50, .36, .21), m2) * (.8 + .4 * g.z), clay * .85);
  // the sea's own band: green weed, then dark and wet
  float tideY = vW.y + (m2 - .5) * 1.5; c = mix(c, mix(vec3(.11, .15, .06), vec3(.24, .29, .13), m3), smoothstep(1.5, .5, tideY + step(5.5, vC.z) * .7) * .6); c *= mix(vec3(1.), vec3(.55, .58, .60), smoothstep(1.0, .1, tideY)); cR = mix(.93, .5, smoothstep(1., .1, tideY));
  if (vC.z > 5.5) c *= mix(vec3(.62, .60, .57), vec3(.86, .85, .83), m2); // fallen blocks have weathered longer
  // creases hold cool shade
  c *= mix(vec3(.58, .62, .70), vec3(1.), smoothstep(.1, .85, vC.x)); 
  vec3 bump = vec3(g.x - .5, g.y - .5, g.x - .5) * .8 * near + vec3(g2.x - .5, g2.y - .5, g2.x - .5) * .5; 
  // broken faces, large and small, softest where rain has run
  { float tA, tB, n1 = 1. - smoothstep(60., 170., dist), n2 = 1. - smoothstep(14., 50., dist); vec3 w = vW + (vec3(m2, m3, m2) - .5) * .35; vec4 A = cP(w * vec3(.45, .11, .45), tA), B = cP(w * vec3(1.35, .34, 1.35) + 7., tB);
    bump += A.xyz * vec3(.34, .06, .34) + B.xyz * vec3(.20, .07, .20) * n1; c *= mix(1., .94 + .12 * tA, .7);
    // hairline joints and crumbled grain
    vec2 gp = fp * vec2(3.1, 1.5); float g0 = cF(gp), gx = cF(gp + vec2(.18, 0.)) - g0, gy = cF(gp + vec2(0., .18)) - g0; vec3 along = normalize(vec3(N.z, 0., -N.x) + 1e-4); bump -= (along * gx + vec3(0., 1., 0.) * gy) * 1.5 * n2; }
  float turf = smoothstep(.35, .65, vC.y + (m3 - .5) * .5) * smoothstep(-.2, .35, N.y + .3); vec3 gr = texture2D(uGroundTex, (vW.xz - N.xz * 4.) / ${WIDE_SIZE}. + .5).rgb; float gm = max(gr.g, .02); gr = mix(vec3(.17, .235, .07), gr, step(gr.r, gr.g)) * (.62 + .75 * cF(vW.xz * 3.1)) ; c = mix(c, gr * mix(vec3(.55, .6, .6), vec3(1.), smoothstep(-.1, .5, N.y)), turf);
  if (turf > .01){ vec4 tg = texture(uDetail, vec3(vW.xz * .62, 0.)); c *= mix(1., .45 + 1.1 * tg.z, turf * near); bump = mix(bump, vec3(tg.x - .5, 0., tg.y - .5) * 1.2 * near, turf); } cN = normalize(N + bump); return c;
}`
export function chalkMaterial(ctx: Ctx) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); m.name = 'chalk'; m.customProgramCacheKey = () => 'chalk'
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uDetail: detailUniform, uGroundTex: { value: wideColour() } })
    s.vertexShader = 'attribute vec4 aChalk; varying vec3 vW, vWN; varying vec4 vC;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = aChalk; vW = (modelMatrix * vec4(position, 1.)).xyz; vWN = mat3(modelMatrix) * normal;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + ATMOS_GLSL + FRAG).replace('#include <map_fragment>', 'diffuseColor.rgb = chalkAlbedo();').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = cR;').replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(cN, 0.)).xyz);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= mix(.35, 1., vC.x);') }
  void ctx; return m
}
/** Where the arch leaves the cliff. */
const [AX, AZ] = (() => { let b = CHALK[0]; for (const p of CHALK) if (Math.abs(p[0] - 296) < Math.abs(b[0] - 296)) b = p; return [b[0], b[1] - 7] })()
export function createChalk(ctx: Ctx) {
  const low = ctx.quality === 'low', mat = seeThrough(chalkMaterial(ctx)) /* critters: opens between the lens and the hero */, W = ctx.spaces.world, grp = new THREE.Group(); grp.name = 'chalk'; W.scene.add(grp)
  const add = (p: Part, name: string, cast?: Part) => { const m = new THREE.Mesh(mesh(p), mat); m.name = 'chalk:' + name; m.receiveShadow = true; grp.add(m); if (cast) { const c = shadowProxy(new THREE.Mesh(mesh(cast), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))); c.name = m.name + ':shadow'; grp.add(c) } else m.castShadow = true }
  const N = 4; for (let k = 0; k < N; k++) { const a = CHALK_LEN * k / N, b = CHALK_LEN * (k + 1) / N; add(wall(a, b, low ? 0.9 : 0.42, low ? 1.1 : 0.6), 'wall ' + k, wall(a, b, 1.5, 2.2, 0.9)) }
  const fine = low ? 1.3 : 0.62
  add(limb([[AX + 0, 13, AZ + 0, 8, 6], [AX + 3, 13.5, AZ + 11, 7, 5.5], [AX + 6, 14.4, AZ + 20, 4.6, 5], [AX + 8.6, 14, AZ + 28, 4.4, 5], [AX + 11.4, 10.5, AZ + 34, 5.2, 5.4], [AX + 12.4, 4, AZ + 36.4, 4.7, 5.2], [AX + 13, -5, AZ + 37, 6, 6.4]], 21, fine), 'arch')
  add(limb([[AX + 21, -5, AZ + 49, 6, 5.4], [AX + 21, 1, AZ + 49, 4.6, 4.1], [AX + 21.4, 7, AZ + 49, 4.7, 4], [AX + 21, 12, AZ + 48.6, 4, 3.6], [AX + 21.4, 16.5, AZ + 48.8, 3.1, 2.9], [AX + 21.4, 18.6, AZ + 48.8, 2.3, 2.2], [AX + 21.4, 19.3, AZ + 48.8, 0.2, 0.2]], 33, fine), 'needle')
  add(blocks(ctx, low), 'blocks')
  // the turf that runs out over the step can be walked on, and the foot of the wall stops whoever walks the beach
  const o: [number, number] = [0, 0]; W.platforms.add((x, z) => { if (x < 90 || x > 425 || z < 460 || z > 680) return -Infinity; chalkAt(x, z, o, 8); return o[0] > INNER && o[0] < OUT + 0.5 ? topAt(o[1]) : -Infinity })
  for (let s = 6; s < CHALK_LEN - 6; s += 1.2) { const [x, z, nx, nz] = along(s), t = topAt(s); if (t < 6) continue; W.colliders.add({ kind: 'circle', x: x + nx * 1.9, z: z + nz * 1.9, r: 1.9, y0: -9, y1: t - 2, noClimb: true }) }
  for (const [x, z, r] of [[AX + 12.5, AZ + 36, 4.4], [AX + 21, AZ + 49, 4.2]]) W.colliders.add({ kind: 'circle', x, z, r, y0: -9, y1: 12, noClimb: true })
}
