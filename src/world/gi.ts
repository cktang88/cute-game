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
import { WIDE, WIDE_SIZE } from './lands.ts'
import { wideColour } from './wide/look.ts'
import { giField } from './fields.ts'
import { GROUND_GLSL, groundUniforms } from './groundcolor.ts'
import { SKY_GLSL, skyUniforms } from './sky.ts'
import { day } from './daylight.ts'
import { atmos } from './atmos.ts'
import { dayGlsl } from '../through/way.ts'
import { draw, pass, rt } from './gpu.ts'

const LV = 6, PAD = LV + 2, SL = 1 + 3 * PAD
/** With the outer lands the probes are a window of 512 m that travels with the player; each keeps its texel (the map wraps round), so only new ground is traced anew.
 *  The window's middle is written into one more slice. In the valley it stays at 0,0 and every probe is where it always was. */
const DEEP = SL + (WIDE ? 1 : 0)
const DECODE = /* glsl */`
${WIDE ? dayGlsl : ''}
vec2 giUv(highp sampler3D t, vec2 p){ ${WIDE ? `vec2 c = texelFetch(t, ivec3(0, 0, ${SL}), 0).xy; return fract(clamp(p, c - 254., c + 254.) / ${WORLD_SIZE}. + .5);` : `return p / ${WORLD_SIZE}. + .5;`} }
float giLevel(float h){ return clamp(log2(max(h + .4, .2) / .8), 0., ${LV - 1}.); }
vec4 giMeta(highp sampler3D t, vec2 uv){ return textureLod(t, vec3(uv, .5 / ${DEEP}.), 0.); }
vec3 giEval(highp sampler3D t, vec3 wp, vec3 n){
  vec3 p = wp + n * vec3(1.6, .5, 1.6); vec2 uv = giUv(t, p.xz); float l = giLevel(p.y - giMeta(t, uv).r) + 1.5;
  vec4 r = textureLod(t, vec3(uv, (1. + l) / ${DEEP}.), 0.), g = textureLod(t, vec3(uv, (1. + ${PAD}. + l) / ${DEEP}.), 0.), b = textureLod(t, vec3(uv, (1. + ${PAD * 2}. + l) / ${DEEP}.), 0.);
  vec4 s = vec4(.886227, vec3(1.023328) * n.yzx); vec3 E = max(vec3(dot(r, s), dot(g, s), dot(b, s)), vec3(.0));${WIDE ? ' float day, un = underRock(wp, giMeta(t, uv).r, day); if (un > 0.) E = E * mix(1., day, un) + un * (1. - day) * (vec3(.62, .54, .47) + max(vec3(0.), .886227 * vec3(r.x, g.x, b.x)) * crackLight(wp, n)); // through the mountain (src/through)' : ''}
  return E;
}
float giFar(highp sampler3D t, vec3 wp){ vec2 uv = giUv(t, wp.xz); vec4 m = giMeta(t, uv); float f = mix(m.g, m.b, clamp((wp.y - m.r) / 9., 0., 1.));${WIDE ? ' float day, un = underRock(wp, m.r, day); f *= 1. - un * (1. - smoothstep(.55, .95, day));' : ''} return f; }
`
const C = THREE.ShaderChunk as Record<string, string>
C.lightprobes_pars_fragment = C.lightprobes_pars_fragment
  .replace('bool isInsideLightProbeGrid(', DECODE + `float farShade(highp sampler3D t, vec3 res, vec3 wp, float vd){ if (res.y > 0.) return 1.; float sh = mix(1., max(giFar(t, wp), .62 * uAtmos[6].w), smoothstep(uAtmos[6].x, uAtmos[6].y, vd));${WIDE ? ' float day, un = underRock(wp, giMeta(t, giUv(t, wp.xz)).r, day); sh *= 1. - un * (1. - smoothstep(.55, .95, day));' : ''} return sh; }\nbool isInsideLightProbeGrid(`)
  .replace(/(bool isInsideLightProbeGrid\([^{]*\{)/, '$1\n\tif (probesResolution.y < 0.) return true;')
  .replace(/(vec3 getLightProbeGridIrradiance\([^{]*\{)/, '$1\n\tif (probesResolution.y < 0.) return giEval(probesSH, worldPos, worldNormal);')

export const giUniforms = { uGi: { value: null as THREE.Data3DTexture | null } }
export const GI_GLSL = `uniform highp sampler3D uGi;\n${DECODE}\nvec3 giIrradiance(vec3 wp, vec3 n){ return giEval(uGi, wp, n); }\nfloat giSunFar(vec3 wp){ return giFar(uGi, wp); }\n`

const FIELD = /* glsl */`uniform sampler2D uField; uniform vec3 uSun, uSunE;
uniform vec2 uMid; const float FW = ${WIDE ? WIDE_SIZE : WORLD_SIZE}.;
vec4 fieldAt(vec2 p){ return textureLod(uField, p / FW + .5, 0.); }
/** The place in the world a texel stands for just now, and back. */
vec2 placeOf(vec2 c){ vec2 p = (c - .5) * ${WORLD_SIZE}.; return p + ${WORLD_SIZE}. * floor((uMid - p) / ${WORLD_SIZE}. + .5); }
vec2 texelOf(vec2 p){ return ${WIDE ? 'fract(clamp(p, uMid - 254., uMid + 254.)' : '(p'} / ${WORLD_SIZE}. + .5); }
const float CAN0 = 3.5, CAN1 = 12.;`
const sunFrag = `${FIELD}
float vis(vec3 p){ float v = 1., od = 0., t = 1.2, pt = 0.; for (int i = 0; i < 26; i++){ vec3 q = p + uSun * t; vec4 f = fieldAt(q.xz); v = min(v, clamp((q.y - f.z) / (t * .06) + .5, 0., 1.)); float h = q.y - f.r; if (h > CAN0 && h < CAN1) od += f.g * (t - pt); pt = t; t *= 1.22; if (t > 190.) break; } return v * mix(.16, 1., exp(-od * .075)); }
void main(){ vec2 p = placeOf(vUv); float h = fieldAt(p).r; o = vec4(h, vis(vec3(p.x, h + .5, p.y)), vis(vec3(p.x, h + 9., p.y)), fieldAt(p).g); }`
const traceFrag = `layout(location=0) out vec4 oR; layout(location=1) out vec4 oG; layout(location=2) out vec4 oB; ${FIELD} uniform sampler2D uSunMap${WIDE ? ', uGroundWide' : ''}; uniform highp sampler3D uPrev; uniform float uHavePrev, uN; uniform vec3 uFloor;
${SKY_GLSL}
${GROUND_GLSL}
${DECODE}
void main(){
  float lv = floor(vUv.x * ${LV}.); vec2 c = vec2(fract(vUv.x * ${LV}.), vUv.y), p = placeOf(c); float base = fieldAt(p).r; vec3 org = vec3(p.x, base + .8 * exp2(lv) - .4, p.y);
  oR = oG = oB = vec4(0.); int N = int(uN);
  for (int i = 0; i < N; i++){
    float y = 1. - (float(i) + .5) * 2. / uN, r = sqrt(1. - y * y), a = float(i) * 2.3999632; vec3 d = vec3(cos(a) * r, y, sin(a) * r), L = vec3(0.); float T = 1., t = .7, pt = 0.; bool hit = false;
    for (int k = 0; k < 14; k++){
      vec3 q = org + d * t; vec4 f = fieldAt(q.xz); float h = q.y - f.r;
      if (h < 0.){ hit = true; vec2 u = texelOf(q.xz); vec4 g = ${WIDE ? 'max(abs(q.x), abs(q.z)) > 256. ? textureLod(uGroundWide, q.xz / FW + .5, 2.) : groundAt(q.xz)' : 'groundAt(q.xz)'}; vec3 al = mix(vec3(.27, .23, .18), g.rgb * .85, g.a); if (f.r > 58.) al = vec3(.6, .63, .7); if (f.r < 0.) al = ${WIDE ? 'max(abs(q.x), abs(q.z)) > 256. ? mix(vec3(.25, .215, .16), vec3(.05, .09, .10), smoothstep(-.4, -2.2, f.r)) : vec3(.03, .09, .10)' : 'vec3(.03, .09, .10)'};
        vec2 e = vec2(4., 0.); vec3 n = normalize(vec3(fieldAt(q.xz - e.xy).r - fieldAt(q.xz + e.xy).r, 8., fieldAt(q.xz - e.yx).r - fieldAt(q.xz + e.yx).r));
        vec3 E = uSunE * max(dot(n, uSun), 0.) * textureLod(uSunMap, u, 0.).g; if (uHavePrev > .5) E += giEval(uPrev, vec3(q.x, f.r + .3, q.z), n); else E += uHorizon * 1.6;
        L += T * al * E * .3183; break; }
      if (h > CAN0 && h < CAN1 && f.g > .02){ float tr = exp(-f.g * .15 * (t - pt)); float sv = textureLod(uSunMap, texelOf(q.xz), 0.).b; // leaves: green glow with the sun behind them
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
  const vol = new THREE.WebGL3DRenderTarget(W, W, DEEP, { type: THREE.HalfFloatType, depthBuffer: false }); vol.texture.minFilter = vol.texture.magFilter = THREE.LinearFilter
  if (WIDE) { vol.texture.wrapS = vol.texture.wrapT = sunMap.texture.wrapS = sunMap.texture.wrapT = THREE.RepeatWrapping }
  sh.scissorTest = true; const mid = { value: new THREE.Vector2() }, midPass = WIDE ? pass('uniform vec2 uMid; void main(){ o = vec4(uMid, 0., 1.); }', { uMid: mid }) : null; const under = new THREE.Color()
  const sm = pass(sunFrag, { uField: { value: field }, uSun: sun, uSunE: sunE, uMid: mid })
  const tm = pass(traceFrag, { ...skyUniforms, ...groundUniforms, uField: { value: field }, uSun: sun, uSunE: sunE, uMid: mid, ...(WIDE ? { uGroundWide: { value: wideColour() } } : {}), uSunMap: { value: sunMap.texture }, uPrev: { value: vol.texture }, uHavePrev: { value: 0 }, uFloor: { value: under }, uN: { value: low ? 20 : 40 } })
  const cm = pass(copyFrag, { uT: { value: null }, uL: { value: 0 } }), mm = pass('uniform sampler2D uT; void main(){ o = textureLod(uT, vUv, 0.); }', { uT: { value: sunMap.texture } })
  giDebug.sun = sunMap; giUniforms.uGi.value = vol.texture as any
  const grid: any = new (THREE.Light as any)(); Object.assign(grid, { isLightProbeGrid: true, type: 'LightProbeGrid', texture: vol.texture, boundingBox: new THREE.Box3(new THREE.Vector3(-1e4, -1e4, -1e4), new THREE.Vector3(1e4, 1e4, 1e4)), resolution: new THREE.Vector3(W, -LV, W), intensity: 1, priority: 0 })
  ctx.spaces.world.scene.add(grid)
  const copy = () => { draw(r, mm, vol as any, 0); for (let c = 0; c < 3; c++) { cm.uniforms.uT.value = sh.textures[c]; for (let s = 0; s < PAD; s++) { cm.uniforms.uL.value = Math.min(LV - 1, Math.max(0, s - 1)); draw(r, cm, vol as any, 1 + c * PAD + s) } } if (midPass) draw(r, midPass, vol as any, SL) }
  /** Near the valley the window stays on the valley; outside it follows in steps of 32 m. True when it has jumped. */
  const follow = () => { const p = ctx.player.position, m = mid.value, k = Math.min(1, Math.max(0, (Math.hypot(p.x, p.z) - 200) / 60)), x = Math.round(p.x * k / 32) * 32, z = Math.round(p.z * k / 32) * 32, far = Math.hypot(x - m.x, z - m.y); if (far < 40) return false; m.set(x, z); return far > 110 }
  const ROWS = 8, AT_ONCE = /[?&]test=1/.test(location.search); let tile = 0, seen = -1, wait = 0, rush = 0; const lastAt = new THREE.Vector2()
  const trace = (t0: number, n: number) => { for (let t = t0; t < t0 + n; t++) { sh.scissor.set((t % LV) * W, (t / LV | 0) * W / ROWS, W, W / ROWS); draw(r, tm, sh) } }
  state = { step() {
    sunE.value.copy(day.key).multiplyScalar(day.keyI); { const n = ctx.clock.night, d = (1 - n) * Math.min(1, day.keyI / 6); under.setRGB(0.120 * n + 0.045 * d, 0.140 * n + 0.105 * d, 0.290 * n + 0.10 * d) }
    const jumped = WIDE && (tile === 0 || seen !== day.jumpId || Math.hypot(ctx.player.position.x - lastAt.x, ctx.player.position.z - lastAt.y) > 60) && follow(); if (WIDE) lastAt.set(ctx.player.position.x, ctx.player.position.z)
    // only the clock has jumped: two rounds over 24 frames, not in one that stands still for it
    if (seen !== day.jumpId && seen >= 0 && !jumped && !AT_ONCE) { seen = day.jumpId; tile = 0; rush = 2 }
    if (seen !== day.jumpId || jumped) { rush = 0; seen = day.jumpId; draw(r, sm, sunMap); for (let b = 0; b < 2; b++) { sh.scissor.set(0, 0, W * LV, W); draw(r, tm, sh); copy(); tm.uniforms.uHavePrev.value = 1 } tile = 0; wait = 0; return }
    if (tile === 0) { if (low && !rush && wait++ < 240) return; wait = 0; draw(r, sm, sunMap) }
    const n = rush ? 4 : 1; trace(tile, n); if ((tile += n) >= LV * ROWS) { tile = 0; if (rush) rush--; copy() }
  } }
}
export function updateGi() { state.step(); atmos[24] = giFade[0]; atmos[25] = giFade[1] }
export const giDebug = { sun: null as THREE.WebGLRenderTarget | null }
export const giFade = [100, 126]
