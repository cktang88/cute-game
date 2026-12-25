/** The land: chunked 1/2/4 m LOD mesh on the layout grid, a layered painterly material, and the ranges beyond the rim. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { GRID, HALF, WORLD_SIZE, clamp, curve, fbm, heightAt, heightGrid, noise, smooth, RIVER, UPPER_RIVER } from './layout.ts'
import { GROUND_GLSL, groundUniforms } from './groundcolor.ts'
import { normalTexture } from './fields.ts'
import { detailTexture } from './detail.ts'

const CH = 64, NC = WORLD_SIZE / CH
export const detailUniform = { value: null as THREE.Texture | null }

const COLOR = /* glsl */`
uniform sampler2D uNrm; uniform sampler2DArray uDetail; uniform float uTime, uFar;
varying vec3 vW; varying vec3 vWN;
${GROUND_GLSL}
float tHash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float tN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(tHash(i), tHash(i+vec2(1,0)), f.x), mix(tHash(i+vec2(0,1)), tHash(i+vec2(1,1)), f.x), f.y); }
float tF(vec2 p){ return tN(p) * .55 + tN(p * 2.1 + 3.) * .28 + tN(p * 4.3 + 9.) * .17; }
// two offset, turned copies blended by slow noise: the tile never shows
vec4 det(vec2 uv, float l, vec2 dx, vec2 dy){
  float k = tN(uv * .37 + l * 7.) * 6., i = floor(k), f = smoothstep(.25, .75, fract(k));
  vec2 oa = sin(vec2(3., 7.) * (i + 0.)) * 9.7, ob = sin(vec2(3., 7.) * (i + 1.)) * 9.7;
  return mix(textureGrad(uDetail, vec3(uv + oa, l), dx, dy), textureGrad(uDetail, vec3(uv + ob, l), dx, dy), f);
}
vec3 tNrm; float tRough, tAO, tCaus;
void tLayer(inout vec3 c, inout vec2 n, inout float h, vec3 col, vec4 d, float w, float str){ // height-aware blend keeps edges crisp and natural
  float a = smoothstep(.32, .68, w + (d.z - h) * .55 * (1. - abs(w * 2. - 1.)) ); c = mix(c, col, a); n = mix(n, (d.xy * 2. - 1.) * str, a); h = mix(h, d.z, a); }
vec3 terrainAlbedo(){
  vec2 p = vW.xz; float dist = length(cameraPosition - vW); vec4 nt = texture2D(uNrm, p / ${WORLD_SIZE}.0 + .5);
  vec3 N = normalize(vWN);
  #ifndef BACKDROP
  { vec2 q = nt.xy * 2. - 1.; vec3 M = vec3(q.x, sqrt(max(.02, 1. - dot(q, q))), q.y); N = normalize(mix(N, M, .75)); }
  #endif
  float slope = 1. - N.y, m1 = tF(p * .045), m2 = tF(p * .31 + 5.), m3 = tN(p * 1.7);
  float near = 1. - smoothstep(24., 75., dist), mid = 1. - smoothstep(60., 220., dist);
  vec2 dx = dFdx(p), dy = dFdy(p); tAO = 1.; tRough = .95; tCaus = 0.;
  #ifdef BACKDROP
  vec4 g = vec4(mix(vec3(.055, .17, .07), vec3(.16, .27, .085), m1), 1.); float path = 9., forest = smoothstep(.42, .6, tF(p * .012 + 3.)) , wet = 9.;
  #else
  vec4 g = groundAt(p); float path = nt.z * 12., forest = nt.w, wet = vW.y - (vW.y > 25. && p.x > 100. ? 30. : 0.);
  #endif
  // ---- turf
  vec4 t = det(p * .62, 0., dx * .62, dy * .62), tb = det(p * .083, 0., dx * .083, dy * .083);
  float stroke = mix(.5, t.z, mid), clump = tb.z;
  vec3 col = g.rgb; vec3 tip = col * vec3(1.34, 1.22, .86) + vec3(.015, .02, 0.), low = col * vec3(.50, .66, .74);
  col = mix(low, tip, smoothstep(.12, .85, stroke * .55 + clump * .55 + (m2 - .5) * .35)); col = mix(col, col * vec3(1.12, 1.04, .8), smoothstep(.5, .8, m1) * .5);
  vec2 n2 = (t.xy * 2. - 1.) * .8 * near + (tb.xy * 2. - 1.) * .35; float h = t.z * .7;
  if (forest > .05){ vec4 d = det(p * .55, 4., dx * .55, dy * .55); vec3 lf = mix(vec3(.105, .066, .03), mix(vec3(.30, .165, .055), vec3(.21, .20, .06), step(.6, d.w)), d.w * d.z * 1.5); lf = mix(lf, col * .85, smoothstep(.45, .7, m2) * .75);
    tLayer(col, n2, h, lf, d, forest * .8 * smoothstep(.25, .6, m2 + forest * .3), 1. * near); }
  // ---- bare soil where turf gives out, then the path worn through it
  #ifndef BACKDROP
  float pe = path + (m2 - .5) * 1.5 + (m3 - .5) * .5, dirt = 1. - smoothstep(1.15, 2.15, pe); dirt = max(dirt, (1. - smoothstep(0., .5, g.a)) * .72 * step(wet, 60.));
  if (dirt > .01){ vec4 d = det(p * .42, 1., dx * .42, dy * .42); vec3 dry = mix(vec3(.30, .20, .115), vec3(.46, .345, .21), smoothstep(.2, .8, m1 * .6 + m3 * .4)), peb = mix(vec3(.30, .29, .28), vec3(.56, .50, .42), d.w);
    float worn = 1. - smoothstep(0., 1.0, path + (m2 - .5)); vec3 s = mix(dry * (.55 + .8 * d.w), peb, smoothstep(.42, .62, d.z)); s = mix(s, s * 1.14 + .02, worn * .6); s = mix(s, col * .8, smoothstep(.62, .8, tF(p * .9 + 40.)) * .6 * smoothstep(.5, 1.6, pe));
    tLayer(col, n2, h, s, d, dirt, 1.5 * near); tRough = mix(tRough, .88, dirt); }
  #endif
  vec3 Nw = N;
  // ---- rock: triplanar, bedded, mossy where it faces up
  float rockW = smoothstep(.20, .36, slope + (m2 - .5) * .13 + (clump - .5) * .10);
  float up = 0.;
  #ifndef BACKDROP
  rockW = max(rockW * smoothstep(-1., .8, wet), smoothstep(46., 64., vW.y + m1 * 14.) * .85);
  #else
  rockW = max(rockW, smoothstep(70., 190., vW.y + m1 * 90.));
  #endif
  if (rockW > .01){
    vec3 b = pow(abs(N), vec3(5.)); b /= b.x + b.y + b.z; float sc = BSC; vec3 q = vW * sc, qx = dFdx(q), qy = dFdy(q);
    vec4 rx = b.x > .02 ? det(q.zy, 2., qx.zy, qy.zy) : vec4(.5), rz = b.z > .02 ? det(q.xy, 2., qx.xy, qy.xy) : vec4(.5), ry = b.y > .02 ? det(q.xz, 2., qx.xz, qy.xz) : vec4(.5);
    vec4 r = rx * b.x + ry * b.y + rz * b.z; vec3 q2 = q * .19; vec4 big = b.x > b.z ? textureGrad(uDetail, vec3(q2.zy, 2.), qx.zy * .19, qy.zy * .19) : textureGrad(uDetail, vec3(q2.xy, 2.), qx.xy * .19, qy.xy * .19);
    float bed = vW.y * SSC + (tF(p * .05 * BSC * 4.) - .5) * 5.; float st = tN(vec2(bed, m1 * 2.)) * .65 + tN(vec2(bed * 3.1, 7.)) * .35;
    vec3 rc = mix(vec3(.150, .150, .165), vec3(.40, .355, .30), smoothstep(.2, .8, st)); rc = mix(rc, vec3(.36, .25, .175), smoothstep(.62, .85, tF(p * .06 + vW.y * .05)) * .45);
    rc *= .42 + .75 * r.z + .55 * big.z; rc += (r.w - .5) * .07; rc = max(rc, .012);
    vec3 rn = normalize(N + (vec3(0., rx.y - .5, rx.x - .5) * b.x + vec3(ry.x - .5, 0., ry.y - .5) * b.y + vec3(rz.x - .5, rz.y - .5, 0.) * b.z) * 2.6 * mix(.35, 1., mid) + vec3(big.x - .5, big.y - .5, big.x - .5) * vec3(1., .6, -1.) * 1.1);
    up = smoothstep(.45, .8, N.y + (r.z - .5) * .35 + (m2 - .5) * .45) * (1. - smoothstep(40., 60., vW.y)) ; float moss = up * .85 + smoothstep(.55, .8, m1) * .25 * (1. - r.z);
    rc = mix(rc, mix(vec3(.075, .13, .035), vec3(.21, .27, .07), r.z), clamp(moss, 0., .9));
    float a = smoothstep(.3, .7, rockW + (r.z - h) * .4 * (1. - abs(rockW * 2. - 1.))); col = mix(col, rc, a); Nw = normalize(mix(N, rn, a)); n2 *= 1. - a; tRough = mix(tRough, .8 + .15 * up, a); tAO *= mix(1., .55 + .45 * smoothstep(.1, .5, r.z), a * mid);
  }
  // ---- shore: shingle, wet sand, lake bed
  #ifndef BACKDROP
  float sh = 1. - smoothstep(.45, 1.15, wet + (m2 - .5) * .9); sh *= 1. - smoothstep(.30, .5, slope) * step(0., wet);
  if (sh > .01){ vec4 d = det(p * .36, 3., dx * .36, dy * .36); vec3 sand = mix(vec3(.44, .36, .24), vec3(.60, .51, .36), d.z + m2 * .3), peb = mix(vec3(.17, .18, .20), vec3(.55, .50, .45), d.w); float pw = smoothstep(.36, .52, d.z) ; vec3 s = mix(sand * (.7 + .5 * d.w), peb, pw);
    s = mix(s, mix(vec3(.10, .17, .08), s, .45), smoothstep(-.6, -3., wet) * smoothstep(.35, .65, m2));
    float a = smoothstep(.3, .7, sh); col = mix(col, s, a); n2 = mix(n2, (d.xy * 2. - 1.) * 1.3 * near, a); Nw = normalize(mix(Nw, N, a));
    float lap = .14 + .05 * sin(uTime * .8 + p.x * .3 + p.y * .23) + (m2 - .5) * .12, w = 1. - smoothstep(lap, lap + .16, wet); col *= mix(vec3(1.), vec3(.52, .54, .56), w * a); tRough = mix(tRough, mix(.9, .28, w * step(0., wet + .1)), a); }
  #endif
  #ifndef BACKDROP
  if (wet < 0.){ vec2 cu = (p + vW.y * .4) * .19; float c1 = texture(uDetail, vec3(cu + uTime * vec2(.021, .013), 5.)).w, c2 = texture(uDetail, vec3(cu * 1.13 + vec2(.4) - uTime * vec2(.017, .019), 5.)).w; tCaus = (min(c1, c2) * 5.5 - .25) * smoothstep(0., -.35, wet) * smoothstep(-6., -1., wet) * exp(-dist * .012); }
  #endif
  // ---- snow settles on high ledges
  float sn = smoothstep(SNOW0, SNOW1, vW.y + (m1 - .5) * SNOWV + (m2 - .5) * 8.) * smoothstep(.52, .30, 1. - Nw.y + (1. - N.y) * .25);
  if (sn > .01){ col = mix(col, vec3(.80, .85, .93) * (.93 + .1 * m3), sn); Nw = normalize(mix(Nw, N, sn * .7)); tRough = mix(tRough, .62, sn); tAO = mix(tAO, 1., sn); n2 *= 1. - sn; }
  tNrm = normalize(Nw + vec3(n2.x, 0., n2.y) * smoothstep(.1, .5, Nw.y)); tAO *= mix(1., .62 + .5 * smoothstep(.05, .6, h), near * (1. - rockW) * .8);
  return col;
}`
export function terrainMaterial(ctx: Ctx, backdrop = false) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 })
  m.name = backdrop ? 'backdrop' : 'terrain'
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, groundUniforms, { uNrm: { value: normalTexture() }, uDetail: detailUniform, uTime: ctx.uniforms.uTime, uFar: { value: 0 } })
    s.defines = { ...(s as any).defines }
    const D = backdrop ? '#define BACKDROP\n#define BSC .022\n#define SSC .035\n#define SNOW0 190.\n#define SNOW1 300.\n#define SNOWV 190.\n' : '#define BSC .16\n#define SSC .42\n#define SNOW0 60.\n#define SNOW1 78.\n#define SNOWV 26.\n'
    s.vertexShader = 'varying vec3 vW; varying vec3 vWN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz; vWN = normal;')
    s.fragmentShader = D + s.fragmentShader.replace('#include <common>', '#include <common>\n' + COLOR)
      .replace('#include <map_fragment>', 'diffuseColor.rgb = terrainAlbedo();')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = tRough;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(tNrm, 0.)).xyz);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= tAO; reflectedLight.directDiffuse *= mix(1., tAO, .35) * (1. + tCaus); reflectedLight.indirectSpecular *= tAO;')
  }
  m.customProgramCacheKey = () => m.name
  return m
}

interface Chunk { mesh: THREE.Mesh; geo: THREE.BufferGeometry[]; cx: number; cz: number; lod: number }
const chunks: Chunk[] = []
function buildChunks(scene: THREE.Scene, mat: THREE.Material) {
  const n = CH + 1, V = n * n + 4 * n
  // one index buffer per LOD, shared by every chunk; skirts hide the cracks
  const idx = [1, 2, 4].map(s => {
    const o: number[] = []; for (let j = 0; j < CH; j += s) for (let i = 0; i < CH; i += s) { const a = j * n + i, b = a + s, c = a + s * n, d = c + s; if (((i + j) / s) & 1) o.push(a, c, b, b, c, d); else o.push(a, c, d, a, d, b) }
    for (let e = 0; e < 4; e++) for (let i = 0; i < CH; i += s) { const top = (k: number) => e === 0 ? k : e === 1 ? CH * n + k : e === 2 ? k * n : k * n + CH, sk = n * n + e * n, a = top(i), b = top(i + s), c = sk + i, d = sk + i + s; if (e === 0 || e === 3) o.push(a, b, c, b, d, c); else o.push(a, c, b, b, c, d) }
    return new THREE.BufferAttribute(new Uint16Array(o), 1)
  })
  for (let cj = 0; cj < NC; cj++) for (let ci = 0; ci < NC; ci++) {
    const P = new Float32Array(V * 3), N = new Float32Array(V * 3); let lo = 1e9, hi = -1e9
    const put = (v: number, gi: number, gj: number, drop: number) => {
      const k = gj * GRID + gi, h = heightGrid[k], l = heightGrid[gj * GRID + Math.max(0, gi - 1)], r = heightGrid[gj * GRID + Math.min(GRID - 1, gi + 1)], u = heightGrid[Math.max(0, gj - 1) * GRID + gi], d = heightGrid[Math.min(GRID - 1, gj + 1) * GRID + gi]
      const nx = l - r, nz = u - d, q = 1 / Math.hypot(nx, 2, nz); P[v * 3] = gi - HALF; P[v * 3 + 1] = h - drop; P[v * 3 + 2] = gj - HALF; N[v * 3] = nx * q; N[v * 3 + 1] = 2 * q; N[v * 3 + 2] = nz * q; lo = Math.min(lo, h - drop); hi = Math.max(hi, h)
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) put(j * n + i, ci * CH + i, cj * CH + j, 0)
    for (let e = 0; e < 4; e++) for (let i = 0; i < n; i++) put(n * n + e * n + i, ci * CH + (e < 2 ? i : e === 2 ? 0 : CH), cj * CH + (e === 0 ? 0 : e === 1 ? CH : i), 2.5)
    const pa = new THREE.BufferAttribute(P, 3), na = new THREE.BufferAttribute(N, 3), c = new THREE.Vector3((ci + 0.5) * CH - HALF, (lo + hi) / 2, (cj + 0.5) * CH - HALF)
    const sph = new THREE.Sphere(c, Math.hypot(CH / 2, CH / 2, (hi - lo) / 2)), box = new THREE.Box3(new THREE.Vector3(c.x - CH / 2, lo, c.z - CH / 2), new THREE.Vector3(c.x + CH / 2, hi, c.z + CH / 2))
    const geo = idx.map(ix => { const g = new THREE.BufferGeometry(); g.setAttribute('position', pa); g.setAttribute('normal', na); g.setIndex(ix); g.boundingSphere = sph; g.boundingBox = box; return g })
    const mesh = new THREE.Mesh(geo[2], mat); mesh.receiveShadow = true; mesh.castShadow = true; mesh.name = 'terrain'; mesh.matrixAutoUpdate = false; scene.add(mesh)
    chunks.push({ mesh, geo, cx: c.x, cz: c.z, lod: 2 })
  }
}
/** Both rivers carried on past the edge of the map, so the water never just stops. */
export const valleyCurves = { south: curve([...RIVER.slice(-2), [40, 420], [-30, 700], [40, 1100], [0, 1700]] as any, 12), east: curve([[700, -20], [470, -70], ...UPPER_RIVER.slice(0, 2)] as any, 12) }
/** Mountains outside the playable square: near hills, a middle range, and one far wall of peaks. */
const ridge = (x: number, z: number, oct: number) => { let s = 0, a = 0.5, n = 0, w = 1; for (let i = 0; i < oct; i++) { let r = 1 - Math.abs(noise(x, z) * 2 - 1); r = r * r * w; w = clamp(r * 1.6, 0, 1); s += a * r; n += a; a *= 0.5; const t = x; x = x * 1.7 + z * 1.1 + 13.1; z = z * 1.7 - t * 1.1 + 7.7 } return s / n }
function buildBackdrop(scene: THREE.Scene, mat: THREE.Material) {
  const per = 512, S = [0, 5, 12, 22, 36, 54, 76, 104, 138, 178, 226, 282, 346, 420, 500, 590, 690, 800, 920, 1050, 1190, 1340, 1500, 1670, 1850, 2050, 2270, 2500, 2760, 3050]
  const P: number[] = [], I: number[] = [], sr = valleyCurves.south, er = valleyCurves.east
  const near = (l: readonly (readonly [number, number])[], x: number, z: number) => { let m = 1e9; for (const p of l) m = Math.min(m, (p[0] - x) ** 2 + (p[1] - z) ** 2); return Math.sqrt(m) }
  for (let k = 0; k < S.length; k++) for (let a = 0; a <= per; a++) {
    const t = (a % per) / per * 4, e = Math.floor(t), f = (t - e) * 2 - 1, c = [[f, -1], [1, f], [-f, 1], [-1, -f]][e], ex = c[0] * HALF, ez = c[1] * HALF
    // square at the seam, easing to a circle
    const L = Math.hypot(ex, ez), r = L + S[k], w = smooth(0, 500, S[k]), R = r * (1 - w) + (HALF * 1.2 + S[k]) * w, x = ex / L * R, z = ez / L * R, d = S[k]
    const ang = Math.atan2(z, x)
    let h = 60 + 90 * fbm(x * 0.006 + 3, z * 0.006, 4) * smooth(0, 160, d)
    h += 330 * ridge(x * 0.0030 + 9, z * 0.0030 + 4, 6) * smooth(120, 620, d) * (0.75 + 0.35 * Math.sin(ang * 5 + 1))
    h += (560 + 260 * Math.sin(ang * 3 + 2.1) + 130 * Math.sin(ang * 7)) * (0.35 + 0.9 * ridge(x * 0.0013 + 2, z * 0.0013 + 8, 6)) * smooth(900, 1900, d)
    h -= smooth(2200, 3050, d) * 500
    const vs = d < 900 && z > 200 ? near(sr, x, z) : 1e9, ve = d < 420 && x > 200 ? near(er, x, z) : 1e9
    h = h + (Math.max(-3, -3 + (vs - 9) * 1.1) - h) * (1 - smooth(16, 130, vs)) * (1 - smooth(500, 900, d))
    h = h + (Math.max(28, 28 + (ve - 8) * 0.9) - h) * (1 - smooth(14, 90, ve)) * (1 - smooth(200, 420, d))
    h = heightAt(ex, ez) * (1 - smooth(0, 70, d)) + h * smooth(0, 70, d)
    P.push(x, h, z)
    if (k && a < per) { const q = per + 1, i = k * q + a; I.push(i - q, i, i - q + 1, i - q + 1, i, i + 1) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals()
  // splice the seam normals
  const N = g.attributes.normal, q = per + 1; for (let k = 0; k < S.length; k++) { const a = k * q, b = a + per, v = new THREE.Vector3().fromBufferAttribute(N, a).add(new THREE.Vector3().fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z) }
  if (N.getY(5) < 0) { const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, t) } for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)) }
  const m = new THREE.Mesh(g, mat); m.name = 'backdrop'; m.frustumCulled = false; m.matrixAutoUpdate = false; scene.add(m)
}
export function createTerrain(ctx: Ctx) {
  detailUniform.value = detailTexture(ctx.renderer, ctx.quality === 'high' ? 1024 : 512)
  const s = ctx.spaces.world.scene; buildChunks(s, terrainMaterial(ctx)); buildBackdrop(s, terrainMaterial(ctx, true))
}
export function updateTerrain(ctx: Ctx, cam: THREE.Vector3) {
  const [a, b] = ctx.quality === 'high' ? [90, 210] : ctx.quality === 'medium' ? [60, 140] : [40, 90]
  for (const c of chunks) {
    const d = Math.max(Math.abs(c.cx - cam.x), Math.abs(c.cz - cam.z)) - CH / 2, h = c.lod, bias = 6
    const l = d < a + (h === 0 ? bias : 0) ? 0 : d < b + (h <= 1 ? bias : 0) ? 1 : 2
    if (l !== h) { c.lod = l; c.mesh.geometry = c.geo[l] }
  }
}
