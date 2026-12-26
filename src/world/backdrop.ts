/** Everything past the playable square: foothills, a middle range and a wall of high peaks, weathered by an erosion filter, with forested lower slopes. */
import * as THREE from 'three'
import { Many, type Piece } from '../core/many.ts'
import type { Ctx } from '../core/types.ts'
import { lerp } from './maths.ts'
import { landAt, WIDE, WIDE_HALF } from './lands.ts'
import { shoreZ } from './wide/plan.ts'
import { HALF as INNER, RIVER, UPPER_RIVER, clamp, curve, fbm, heightAt, noise, normalAt, rng, smooth } from './layout.ts'
import { NOISE_GLSL, draw, pass, rt } from './gpu.ts'

const FARW = 6400
/** Where the ground one can reach ends and the picture of the far ranges begins. */
const HALF = WIDE ? WIDE_HALF : INNER
const w7 = landAt(0, 0)
export const farUniforms = { uFarMap: { value: null as THREE.Texture | null } }
/** Both rivers carried on past the edge of the map, so the water never just stops. */
export const valleyCurves = { south: curve([...RIVER.slice(-2), [40, 420], [-30, 700], [40, 1100], [0, 1700]] as any, 12), east: curve([[700, -20], [470, -70], ...UPPER_RIVER.slice(0, 2)] as any, 12) }

// Gullies that follow the slope: cosine stripes aligned downhill in jittered cells, stacked in octaves (after Clay John and Rune Johansen's published idea).
const heightFrag = `${NOISE_GLSL}
vec3 nd(vec2 p){ vec2 i = floor(p), f = fract(p), u = f*f*f*(f*(f*6.-15.)+10.), du = 30.*f*f*(f*(f-2.)+1.); float a = h21(i+99.), b = h21(i+vec2(1,0)+99.), c = h21(i+vec2(0,1)+99.), d = h21(i+vec2(1,1)+99.);
  return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y, du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx)); }
vec3 ero(vec2 p, vec2 dir){ vec2 ip = floor(p), fp = fract(p); vec3 va = vec3(0.); float wt = 0.; for (int j=-2;j<=1;j++) for (int i=-2;i<=1;i++){ vec2 o = vec2(i,j), h = h22(ip - o + 300.) * .5; vec2 pp = fp + o - h; float d = dot(pp,pp), w = exp(-d*2.); wt += w; float m = dot(pp, dir) * 6.2831853; va += vec3(cos(m), -sin(m) * (pp*0. + dir)) * w; } return va / wt; }
vec3 mount(vec2 p){ // height and slope of the smooth ranges
  float r = length(p), an = atan(p.y, p.x); vec2 w = p + (vec2(nd(p*.0016).x, nd(p*.0016+7.).x) - .5) * 260.; vec3 s = vec3(0.); float a = .5, f = .00115, n = 0.; mat2 R = mat2(1.); 
  for (int i = 0; i < 4; i++){ vec3 g = nd(R * w * f + float(i)*13.); float v = 1. - abs(g.x*2.-1.); vec2 dv = -sign(g.x*2.-1.) * 2. * g.yz * f; s += a * vec3(v*v, 2.*v*(dv * R)); n += a; a *= .42; f *= 2.1; R = mat2(.8,.6,-.6,.8) * R; } s /= n;
  float A = 130. + 230. * smoothstep(420., 1000., r) + (330. + 190. * sin(an*3.+2.1) + 120. * sin(an*7.+.6)) * smoothstep(1100., 2100., r); float B = 26. + 60. * smoothstep(300., 600., r) + 150. * smoothstep(1300., 2200., r);
  return vec3(s.x * A + B, s.yz * A); }
void main(){ vec2 p = (vUv - .5) * ${FARW}.; vec3 m = mount(p); float sl = length(m.yz); vec2 dir = m.zy * vec2(1., -1.) / (sl + .35) * 1.5; vec3 h = vec3(0.); float a = .5, f = 1. / 210.; 
  for (int i = 0; i < 5; i++){ h += ero(p * f, dir + h.zy * vec2(1., -1.) * .55) * a * vec3(1., 1., 1.); a *= .5; f *= 2.; }
  float r = length(p); o = vec4(m.x + h.x * smoothstep(.02, .7, sl) * (34. + 62. * smoothstep(700., 1700., r)) - smoothstep(2500., 3150., r) * 700., 0., 0., 1.); }`
const slopeFrag = `uniform sampler2D uH; uniform float uE; void main(){ float h = textureLod(uH, vUv, 0.).r, k = 1. / (2. * uE * ${FARW}.); vec2 e = vec2(uE, 0.); o = vec4(h, (textureLod(uH, vUv - e, 0.).r - textureLod(uH, vUv + e, 0.).r) * k, (textureLod(uH, vUv - e.yx, 0.).r - textureLod(uH, vUv + e.yx, 0.).r) * k, 1.); }`

function spruceTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d')!, R = rng(5)
  // full, tall and thin on a bare trunk, lopsided, squat, broad, leaning, crooked, and a dead one
  for (let v = 0; v < 8; v++) {
    const ox = 64 + v * 128, top = [8, 4, 26, 52, 60, 14, 10, 30][v], base = [236, 168, 206, 222, 240, 210, 230, 215][v], wide = [1, 0.62, 1.05, 1.12, 1.25, 0.8, 0.9, 0.5][v], bend = (y: number) => v === 5 ? (236 - y) * 0.12 - 12 : v === 6 ? 7 * Math.sin(y * 0.03) : 0; g.strokeStyle = '#2c2118'; g.lineWidth = 4; g.beginPath(); g.moveTo(ox, 254); g.lineTo(ox + bend(60), v === 3 ? 56 : v === 4 ? 70 : v === 7 ? 26 : 40); g.stroke()
    for (let y = top; y < base; y += 2.2) { const t = (y - top) / (base - top), cx = ox + bend(y), w = (5 + 46 * wide * Math.pow(t, 0.82)) * (0.62 + 0.38 * Math.sin(y * (0.3 + v * 0.05) + v * 2 + 1.5 * Math.sin(y * 0.11))) * (0.75 + 0.4 * R()); for (let k = 0; k < (v === 7 ? (R() < 0.35 ? 1 : 0) : 7); k++) { const s = R() < 0.5 ? -1 : 1, l = w * (0.35 + 0.65 * R()) * (v === 2 && s < 0 ? 0.55 : 1), sh = 0.32 + 0.5 * R() + 0.22 * (l / w); g.strokeStyle = `rgb(${54 * sh + 8 | 0},${98 * sh + 10 | 0},${62 * sh + 12 | 0})`; g.lineWidth = 1.6 + 2.2 * R(); g.beginPath(); g.moveTo(cx + s * l * 0.15, y); g.quadraticCurveTo(cx + s * l * 0.6, y + 2, cx + s * l, y + 5 + 9 * t * (0.6 + R())); g.stroke() } }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}
/** Out here: made in the builder, these would keep all its arrays alive with them. */
const whole = () => 0, lensOf = (ctx: Ctx) => () => ctx.cam.camera
export function buildBackdrop(ctx: Ctx, mat: THREE.Material) {
  const scene = ctx.spaces.world.scene, r = ctx.renderer, T = ctx.quality === 'low' ? 384 : ctx.quality === 'medium' ? 512 : 800
  const hT = rt(T, T, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), sT = rt(T, T, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
  const hm = pass(heightFrag), sm = pass(slopeFrag, { uH: { value: hT.texture }, uE: { value: 1 / T } }); draw(r, hm, hT); draw(r, sm, sT)
  let px = new Float32Array(T * T * 4); r.readRenderTargetPixels(hT, 0, 0, T, T, px); r.setRenderTarget(null); hm.dispose(); sm.dispose(); hT.dispose(); farUniforms.uFarMap.value = sT.texture
  const far = (x: number, z: number) => { const u = clamp((x / FARW + 0.5) * T - 0.5, 0, T - 1.01), v = clamp((z / FARW + 0.5) * T - 0.5, 0, T - 1.01), i = u | 0, j = v | 0, a = u - i, b = v - j, k = (j * T + i) * 4; return (px[k] * (1 - a) + px[k + 4] * a) * (1 - b) + (px[k + T * 4] * (1 - a) + px[k + T * 4 + 4] * a) * b }
  const near = (l: readonly (readonly [number, number])[], x: number, z: number) => { let m = 1e9; for (const p of l) m = Math.min(m, (p[0] - x) ** 2 + (p[1] - z) ** 2); return Math.sqrt(m) }
  const rim = new Map<number, number>(), edgeAt = (x: number, z: number) => { const k = Math.round((x + HALF) / 6) * 1000 + Math.round((z + HALF) / 6); let h = rim.get(k); if (h === undefined) rim.set(k, h = heightAt(x, z)); return h }
  const height = (x: number, z: number, d: number, edge: number) => {
    let h = far(x, z)
    if (WIDE) { // open sea in the south between two headlands, high snow in the north, low dry tables in the east
      const l = landAt(x, z, w7), bay = noise(x * 0.0026 + 3, z * 0.0026 + 8) - 0.5, sea = z - shoreZ(clamp(x, -750, 750)) - Math.max(0, Math.abs(x) - 700) * 0.62 + bay * 300 * smooth(20, 260, d) + (noise(x * 0.012, z * 0.012) - 0.5) * 46
      h = h * (0.62 + 0.45 * l.whitecap - 0.24 * l.amber - 0.3 * l.saltings - 0.25 * l.drowned) + 30 * l.whitecap
      // headlands: the land rises towards its edge, breaks off in two steps with a ledge between them, and stands in the sea
      const by = smooth(-420, -60, sea) * smooth(120, 420, d); h += by * (26 + 90 * smooth(-0.1, 0.3, bay)); const ledge = 0.34 + 0.12 * noise(x * 0.01 + 50, z * 0.01)
      const top = smooth(-52, -30, sea), foot = smooth(-16, 4, sea), k = d < 60 ? smooth(-90, 30, sea) : top * (1 - ledge) + foot * ledge; h = h + (-14 - h) * k
      return edge + (h - edge) * smooth(0, lerp(90 + 230 * (l.drowned + l.saltings), 40, smooth(-70, 0, sea)), d)
    }
    const vs = d < 900 && z > 200 ? near(valleyCurves.south, x, z) : 1e9, ve = d < 420 && x > 200 ? near(valleyCurves.east, x, z) : 1e9
    h += (Math.max(-3, -3 + (vs - 9) * 1.1 + (noise(x * 0.05, z * 0.05) - 0.5) * vs * 0.4) - h) * (1 - smooth(16, 150, vs)) * (1 - smooth(500, 900, d)); h += (Math.max(28, 28 + (ve - 8) * 0.9) - h) * (1 - smooth(14, 90, ve)) * (1 - smooth(200, 420, d))
    return edge + (h - edge) * smooth(0, 90, d)
  }
  // the light on the ranges comes from a map of slopes: in the wide country it is taken again from the finished shapes, or it lights hills that are not there
  if (WIDE) {
    const at = (i: number, j: number) => { const x = ((i + 0.5) / T - 0.5) * FARW, z = ((j + 0.5) / T - 0.5) * FARW, m = Math.max(Math.abs(x), Math.abs(z)); if (m < HALF || m > 2300) return px[(j * T + i) * 4]; const q = HALF / m, ex = x * q, ez = z * q; return height(x, z, Math.hypot(x, z) * (1 - q), edgeAt(ex, ez)) }
    const F = new Float32Array(T * T), half = new Uint16Array(T * T * 4), k = T / (2 * FARW), f16 = THREE.DataUtils.toHalfFloat; for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) F[j * T + i] = at(i, j)
    for (let j = 1; j < T - 1; j++) for (let i = 1; i < T - 1; i++) { const n = j * T + i, o = n * 4; half[o] = f16(F[n]); half[o + 1] = f16((F[n - 1] - F[n + 1]) * k); half[o + 2] = f16((F[n - T] - F[n + T]) * k); half[o + 3] = 15360 }
    const t = new THREE.DataTexture(half, T, T, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null as never }; farUniforms.uFarMap.value = t; sT.dispose()
  }
  const per = ctx.quality === 'low' ? 384 : 768, S: number[] = [0]; for (let s = 0, w = ctx.quality === 'low' ? 8 : 5; s < 3000; w *= ctx.quality === 'low' ? 1.075 : 1.045) { s += w; S.push(s) }
  const V = S.length * (per + 1), P = new Float32Array(V * 3), I = new Uint32Array((S.length - 1) * per * 6), q = per + 1, SEC = 48; let n = 0
  for (let a = 0; a <= per; a++) {
    const t = (a % per) / per * 4, e = Math.floor(t), f = (t - e) * 2 - 1, ex = [f, 1, -f, -1][e] * HALF, ez = [-1, f, 1, -f][e] * HALF, L = Math.hypot(ex, ez), eh = heightAt(ex, ez)
    for (let k = 0; k < S.length; k++) { const w = smooth(0, 500, S[k]), rr = (L + S[k]) * (1 - w) + (HALF * 1.2 + S[k]) * w, x = ex / L * rr, z = ez / L * rr, i = k * q + a; P[i * 3] = x; P[i * 3 + 1] = height(x, z, S[k], eh); P[i * 3 + 2] = z; if (k && a < per) { n = ((a / per * SEC | 0) * (per / SEC) + a % (per / SEC)) * (S.length - 1) * 6 + (k - 1) * 6; I[n++] = i - q; I[n++] = i - q + 1; I[n++] = i; I[n++] = i - q + 1; I[n++] = i + 1; I[n++] = i } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeVertexNormals(); g.boundingSphere = null; const N = g.attributes.normal, va = new THREE.Vector3(), vb = new THREE.Vector3()
  for (let k = 0; k < S.length; k++) { const a = k * q, b = a + per; va.fromBufferAttribute(N, a).add(vb.fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, va.x, va.y, va.z); N.setXYZ(b, va.x, va.y, va.z) }
  for (let a = 0; a <= per; a++) { const w = normalAt(clamp(P[a * 3], 1 - HALF, HALF - 1), clamp(P[a * 3 + 2], 1 - HALF, HALF - 1), 1); N.setXYZ(a, ...w) }
  // Small angular wedges keep the unseen side of the mountains off the GPU.
  // Neighbours follow one another in the index buffer and share a command.
  const each = I.length / SEC, wedges: Piece[] = []; for (let k = 0; k < SEC; k++) { const b = new THREE.Box3(), at = new THREE.Vector3(); for (let i = k * each; i < (k + 1) * each; i++) b.expandByPoint(at.fromArray(P, I[i] * 3)); wedges.push({ sph: b.getBoundingSphere(new THREE.Sphere()), box: b, lv: [[k * each, each]] }) }
  { const m = new Many(g, mat, wedges, whole, lensOf(ctx)); m.contiguous = true; m.name = 'backdrop'; m.matrixAutoUpdate = false; scene.add(m) }

  // ---- spruce on the slopes, thinning with height. Cards, only ever seen from afar.
  const R = rng(911), want = ctx.quality === 'high' ? 15000 : ctx.quality === 'medium' ? 8000 : 3500, sect = 12, buckets: number[][] = Array.from({ length: sect }, () => [])
  for (let i = 0, got = 0; i < want * 9 && got < want; i++) {
    const a = R() * Math.PI * 2, rr = (WIDE ? 760 : 246) + 820 * Math.pow(R(), 1.7), x = Math.cos(a) * rr, z = Math.sin(a) * rr, inside = Math.abs(x) < HALF - 2 && Math.abs(z) < HALF - 2; let h: number, ny: number
    if (inside) { h = heightAt(x, z); ny = normalAt(x, z, 2)[1]; if (h > 2.5 + (heightAt(x + 9, z) + heightAt(x - 9, z) + heightAt(x, z + 9) + heightAt(x, z - 9)) / 4) continue } else { const mx = Math.max(Math.abs(x), Math.abs(z)), ex = x / mx * HALF, ez = z / mx * HALF, d = (Math.hypot(x, z) - Math.hypot(ex, ez)), eh = heightAt(ex, ez), H = (X: number, Z: number) => height(X, Z, Math.max(0, d), eh); h = H(x, z); const dx = H(x + 5, z) - h, dz = H(x, z + 5) - h; ny = 5 / Math.hypot(dx, 5, dz) }
    if (h < 2 || (WIDE ? landAt(x, z, w7).amber + w7.heath > 0.5 || z > 520 : h > 27 && h < 31 && x > 200) || ny < 0.6 + 0.2 * R() || h > 105 + 90 * R() + rr * 0.07 || fbm(x * 0.011, z * 0.011, 3) < 0.45 + 0.07 * R()) continue
    buckets[(a / Math.PI / 2 * sect) | 0].push(x, h, z, R(), R()); got++
  }
  // three crossed cards with normals bent outward, so a stand shades like round crowns
  const c = new THREE.BufferGeometry(), cp: number[] = [], cn: number[] = [], cu: number[] = [], ci: number[] = []; for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3, dx = Math.cos(a), dz = Math.sin(a), b = cp.length / 3; for (const [s, y] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { cp.push(dx * s * 0.24, y, dz * s * 0.24); const nn = new THREE.Vector3(dx * s, 0.75, dz * s).normalize(); cn.push(nn.x, nn.y, nn.z); cu.push(s * 0.0625 + 0.0625, y) } ci.push(b, b + 1, b + 2, b + 2, b + 1, b + 3) }
  c.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); c.setAttribute('normal', new THREE.Float32BufferAttribute(cn, 3)); c.setAttribute('uv', new THREE.Float32BufferAttribute(cu, 2)); c.setIndex(ci)
  const tm = new THREE.MeshLambertMaterial({ map: spruceTexture(), alphaTest: 0.24, side: THREE.DoubleSide }); tm.onBeforeCompile = s => {
    s.vertexShader = 'varying float vH;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvH = position.y; vMapUv.x += floor(fract(instanceMatrix[3].x * 7.31) * 8.) * .125;')
    s.fragmentShader = 'varying float vH;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= .6 + .65 * vH;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (!gl_FrontFacing) normal = -normal;')
  }
  const o = new THREE.Object3D(), col = new THREE.Color()
  for (const b of buckets) { if (!b.length) continue; const im = new THREE.InstancedMesh(c, tm, b.length / 5); for (let i = 0; i < b.length; i += 5) { const s = (6.5 + 7 * b[i + 3]) * (0.75 + 0.95 * smooth(0.35, 0.7, noise(b[i] * 0.03, b[i + 2] * 0.03 + 7))); o.position.set(b[i], b[i + 1] - 0.6, b[i + 2]); o.rotation.set((b[i + 3] - 0.5) * 0.13, b[i + 4] * 6.28, 0); o.scale.set(s * (0.85 + 0.4 * b[i + 4]), s, s * (0.85 + 0.4 * b[i + 4])); o.updateMatrix(); im.setMatrixAt(i / 5, o.matrix); im.setColorAt(i / 5, col.setHSL(0.27 + 0.12 * b[i + 4], 0.35, 0.56 + 0.4 * ((b[i + 3] * 7.7) % 1))) } im.name = 'far trees'; im.computeBoundingSphere(); im.receiveShadow = false; scene.add(im) }
  px = new Float32Array(0) // the trees' material lives on, and all that is made in here with it
}
