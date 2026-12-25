/**
 * Bounced light. A volume of probes follows the ground (6 levels from ankle to treetop, every 4 m). Each probe traces rays
 * through the height field and forest canopy on the GPU: open sky, sunlit ground and leaves, and the previous bounce, so
 * light keeps bouncing. A few rows are refreshed each frame as the sun moves.
 *
 * Stock lit materials get it automatically (it rides in three's LightProbeGrid slot). In your own shaders:
 *   uniforms: { ...giUniforms }   GLSL: ${GI_GLSL}
 *   vec3 E = giIrradiance(worldPos, worldNormal);   // multiply by albedo / PI
 *   float s = giSunFar(worldPos);                   // soft sun visibility past the shadow maps
 * Interior grids built with three's own LightProbeGridWebGL still work: they are told apart by resolution.y > 0.
 */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { WORLD_SIZE } from './layout.ts'
import { giField } from './fields.ts'
import { GROUND_GLSL, groundUniforms } from './groundcolor.ts'
import { SKY_GLSL, skyUniforms } from './sky.ts'
import { day } from './daylight.ts'
import { atmos } from './atmos.ts'
import { draw, pass, rt } from './gpu.ts'

const LV = 6, PAD = LV + 2, SL = 1 + 3 * PAD
const DECODE = /* glsl */`
float giLevel(float h){ return clamp(log2(max(h + .4, .2) / .8), 0., ${LV - 1}.); }
vec4 giMeta(highp sampler3D t, vec2 uv){ return textureLod(t, vec3(uv, .5 / ${SL}.), 0.); }
vec3 giEval(highp sampler3D t, vec3 wp, vec3 n){
  vec3 p = wp + n * vec3(1.6, .5, 1.6); vec2 uv = p.xz / ${WORLD_SIZE}. + .5; float l = giLevel(p.y - giMeta(t, uv).r) + 1.5;
  vec4 r = textureLod(t, vec3(uv, (1. + l) / ${SL}.), 0.), g = textureLod(t, vec3(uv, (1. + ${PAD}. + l) / ${SL}.), 0.), b = textureLod(t, vec3(uv, (1. + ${PAD * 2}. + l) / ${SL}.), 0.);
  vec4 s = vec4(.886227, vec3(1.023328) * n.yzx); return max(vec3(dot(r, s), dot(g, s), dot(b, s)), vec3(.0));
}
float giFar(highp sampler3D t, vec3 wp){ vec2 uv = wp.xz / ${WORLD_SIZE}. + .5; vec4 m = giMeta(t, uv); return mix(m.g, m.b, clamp((wp.y - m.r) / 9., 0., 1.)); }
`
const C = THREE.ShaderChunk as Record<string, string>
C.lightprobes_pars_fragment = C.lightprobes_pars_fragment
  .replace('bool isInsideLightProbeGrid(', DECODE + `float farShade(highp sampler3D t, vec3 res, vec3 wp, float vd){ if (res.y > 0.) return 1.; return mix(1., max(giFar(t, wp), .62 * uAtmos[6].w), smoothstep(uAtmos[6].x, uAtmos[6].y, vd)); }\nbool isInsideLightProbeGrid(`)
  .replace(/(bool isInsideLightProbeGrid\([^{]*\{)/, '$1\n\tif (probesResolution.y < 0.) return true;')
  .replace(/(vec3 getLightProbeGridIrradiance\([^{]*\{)/, '$1\n\tif (probesResolution.y < 0.) return giEval(probesSH, worldPos, worldNormal);')

export const giUniforms = { uGi: { value: null as THREE.Data3DTexture | null } }
export const GI_GLSL = `uniform highp sampler3D uGi;\n${DECODE}\nvec3 giIrradiance(vec3 wp, vec3 n){ return giEval(uGi, wp, n); }\nfloat giSunFar(vec3 wp){ return giFar(uGi, wp); }\n`

const FIELD = /* glsl */`uniform sampler2D uField; uniform vec3 uSun, uSunE;
vec4 fieldAt(vec2 p){ return textureLod(uField, p / ${WORLD_SIZE}. + .5, 0.); }
const float CAN0 = 3.5, CAN1 = 12.;`
const sunFrag = `${FIELD}
float vis(vec3 p){ float v = 1., od = 0., t = 1.2, pt = 0.; for (int i = 0; i < 26; i++){ vec3 q = p + uSun * t; vec4 f = fieldAt(q.xz); v = min(v, clamp((q.y - f.z) / (t * .06) + .5, 0., 1.)); float h = q.y - f.r; if (h > CAN0 && h < CAN1) od += f.g * (t - pt); pt = t; t *= 1.22; if (t > 190.) break; } return v * mix(.16, 1., exp(-od * .075)); }
void main(){ vec2 p = (vUv - .5) * ${WORLD_SIZE}.; float h = fieldAt(p).r; o = vec4(h, vis(vec3(p.x, h + .5, p.y)), vis(vec3(p.x, h + 9., p.y)), fieldAt(p).g); }`
const traceFrag = `layout(location=0) out vec4 oR; layout(location=1) out vec4 oG; layout(location=2) out vec4 oB; ${FIELD} uniform sampler2D uSunMap; uniform highp sampler3D uPrev; uniform float uHavePrev, uN; uniform vec3 uFloor;
${SKY_GLSL}
${GROUND_GLSL}
${DECODE}
void main(){
  float lv = floor(vUv.x * ${LV}.); vec2 c = vec2(fract(vUv.x * ${LV}.), vUv.y), p = (c - .5) * ${WORLD_SIZE}.; float base = fieldAt(p).r; vec3 org = vec3(p.x, base + .8 * exp2(lv) - .4, p.y);
  oR = oG = oB = vec4(0.); int N = int(uN);
  for (int i = 0; i < N; i++){
    float y = 1. - (float(i) + .5) * 2. / uN, r = sqrt(1. - y * y), a = float(i) * 2.3999632; vec3 d = vec3(cos(a) * r, y, sin(a) * r), L = vec3(0.); float T = 1., t = .7, pt = 0.; bool hit = false;
    for (int k = 0; k < 14; k++){
      vec3 q = org + d * t; vec4 f = fieldAt(q.xz); float h = q.y - f.r;
      if (h < 0.){ hit = true; vec2 u = q.xz / ${WORLD_SIZE}. + .5; vec4 g = groundAt(q.xz); vec3 al = mix(vec3(.27, .23, .18), g.rgb * .85, g.a); if (f.r > 58.) al = vec3(.6, .63, .7); if (f.r < 0.) al = vec3(.03, .09, .10);
        vec2 e = vec2(4., 0.); vec3 n = normalize(vec3(fieldAt(q.xz - e.xy).r - fieldAt(q.xz + e.xy).r, 8., fieldAt(q.xz - e.yx).r - fieldAt(q.xz + e.yx).r));
        vec3 E = uSunE * max(dot(n, uSun), 0.) * textureLod(uSunMap, u, 0.).g; if (uHavePrev > .5) E += giEval(uPrev, vec3(q.x, f.r + .3, q.z), n); else E += uHorizon * 1.6;
        L += T * al * E * .3183; break; }
      if (h > CAN0 && h < CAN1 && f.g > .02){ float tr = exp(-f.g * .15 * (t - pt)); float sv = textureLod(uSunMap, q.xz / ${WORLD_SIZE}. + .5, 0.).b; // leaves: green glow with the sun behind them
        vec3 leaf = vec3(.16, .30, .045); L += T * (1. - tr) * leaf * (uSunE * sv * .22 + (uZenith + uHorizon) * .55); T *= tr; }
      pt = t; t *= 1.48; if (q.y > 135. && d.y > 0.) break;
    }
    if (!hit) L += T * .85 * (d.y > 0. ? mix(skyBase(d), uHorizon * .95 + uZenith * .15, .25) : uHorizon * .5);
    L += uFloor * (1. - T); // light that finds its way through leaves in ways these few rays miss: under trees stays blue at night, teal by day
    vec4 sh = vec4(.282095, .488603 * d.yzx) * 12.566371 / uN; oR += L.r * sh; oG += L.g * sh; oB += L.b * sh;
  }
}`
const copyFrag = `uniform sampler2D uT; uniform float uL; void main(){ o = textureLod(uT, vec2((uL + vUv.x) / ${LV}., vUv.y), 0.); }`
let state: { step(): void }
export function createGi(ctx: Ctx) {
  const r = ctx.renderer, low = ctx.quality === 'low', W = low ? 64 : 128, field = giField()
  const sunE = { value: new THREE.Color() }, sun = { value: day.keyDir }, sunMap = rt(W, W), sh = new THREE.WebGLRenderTarget(W * LV, W, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, count: 3 })
  const vol = new THREE.WebGL3DRenderTarget(W, W, SL, { type: THREE.HalfFloatType, depthBuffer: false }); vol.texture.minFilter = vol.texture.magFilter = THREE.LinearFilter
  sh.scissorTest = true; const under = new THREE.Color()
  const sm = pass(sunFrag, { uField: { value: field }, uSun: sun, uSunE: sunE })
  const tm = pass(traceFrag, { ...skyUniforms, ...groundUniforms, uField: { value: field }, uSun: sun, uSunE: sunE, uSunMap: { value: sunMap.texture }, uPrev: { value: vol.texture }, uHavePrev: { value: 0 }, uFloor: { value: under }, uN: { value: low ? 20 : 40 } })
  const cm = pass(copyFrag, { uT: { value: null }, uL: { value: 0 } }), mm = pass('uniform sampler2D uT; void main(){ o = textureLod(uT, vUv, 0.); }', { uT: { value: sunMap.texture } })
  giDebug.sun = sunMap; giUniforms.uGi.value = vol.texture as any
  const grid: any = new (THREE.Light as any)(); Object.assign(grid, { isLightProbeGrid: true, type: 'LightProbeGrid', texture: vol.texture, boundingBox: new THREE.Box3(new THREE.Vector3(-1e4, -1e4, -1e4), new THREE.Vector3(1e4, 1e4, 1e4)), resolution: new THREE.Vector3(W, -LV, W), intensity: 1, priority: 0 })
  ctx.spaces.world.scene.add(grid)
  const copy = () => { draw(r, mm, vol as any, 0); for (let c = 0; c < 3; c++) { cm.uniforms.uT.value = sh.textures[c]; for (let s = 0; s < PAD; s++) { cm.uniforms.uL.value = Math.min(LV - 1, Math.max(0, s - 1)); draw(r, cm, vol as any, 1 + c * PAD + s) } } }
  const ROWS = 8; let tile = 0, seen = -1, wait = 0
  const trace = (t0: number, n: number) => { for (let t = t0; t < t0 + n; t++) { sh.scissor.set((t % LV) * W, (t / LV | 0) * W / ROWS, W, W / ROWS); draw(r, tm, sh) } }
  state = { step() {
    sunE.value.copy(day.key).multiplyScalar(day.keyI); { const n = ctx.clock.night, d = (1 - n) * Math.min(1, day.keyI / 6); under.setRGB(0.040 * n + 0.045 * d, 0.095 * n + 0.105 * d, 0.215 * n + 0.10 * d) }
    if (seen !== day.jumpId) { seen = day.jumpId; draw(r, sm, sunMap); for (let b = 0; b < 2; b++) { sh.scissor.set(0, 0, W * LV, W); draw(r, tm, sh); copy(); tm.uniforms.uHavePrev.value = 1 } tile = 0; wait = 0; return }
    if (tile === 0) { if (low && wait++ < 240) return; wait = 0; draw(r, sm, sunMap) }
    trace(tile, 1); if (++tile >= LV * ROWS) { tile = 0; copy() }
  } }
}
export function updateGi() { state.step(); atmos[24] = giFade[0]; atmos[25] = giFade[1] }
export const giDebug = { sun: null as THREE.WebGLRenderTarget | null }
export const giFade = [100, 126]
