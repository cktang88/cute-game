/** The final image: HDR scene, mirror, ambient occlusion with a colour bounce, bloom, sun shafts, focus blur, grade, antialiasing. */
import { lakeInSight } from './wide/veil.ts'
import * as THREE from 'three'
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js'
import type { Ctx, Pipeline } from '../core/types.ts'
import { draw, pass, rt } from './gpu.ts'
import { day } from './daylight.ts'
import { frame, waterMeshes } from './water.ts'
import { mirrorSees } from '../core/many.ts'
import { sift } from './sieve.ts'
import { reflectedView } from './receivers.ts'
import { MirrorQuery } from './mirrorQuery.ts'
import { WaterView } from './waterView.ts'
import { WATER_LEVEL, heightGrid, lakeDistAt, riverDistAt } from './layout.ts'

const DEPTH = /* glsl */`uniform sampler2D uD; uniform vec2 uNF; uniform mat4 uInvP; float lin(float z){ return uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x)); }
vec3 vpos(vec2 uv, float z){ vec4 p = uInvP * vec4(vec3(uv, z) * 2. - 1., 1.); return p.xyz / p.w; } vec3 vpos(vec2 uv){ return vpos(uv, textureLod(uD, uv, 0.).r); }`
const aoFrag = `uniform sampler2D uC; uniform vec2 uPx; uniform float uProj, uRad, uTaps; uniform vec3 uFallA, uFallB; ${DEPTH}
void main(){ vec2 vUv = (floor(vUv / uPx) + .5) * uPx; float z = textureLod(uD, vUv, 0.).r; if (z >= .99999){ o = vec4(0., 0., 0., 1.); return; } vec3 P = vpos(vUv, z); if (-P.z > 170.){ o = vec4(0., 0., 0., 1.); return; }
  vec3 l = P - vpos(vUv - vec2(uPx.x, 0.)), r = vpos(vUv + vec2(uPx.x, 0.)) - P, d = P - vpos(vUv - vec2(0., uPx.y)), u = vpos(vUv + vec2(0., uPx.y)) - P;
  vec3 N = cross(abs(l.z) < abs(r.z) ? l : r, abs(d.z) < abs(u.z) ? d : u); float nl = length(N); if (!(nl > 0.)){ o = vec4(0., 0., 0., 1.); return; } N /= nl; float R = uRad * (1. + -P.z * .035), pr = min(uProj * R / -P.z, .22), n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) , occ = 0.; vec3 gi = vec3(0.);
  float T = uTaps; for (float i = 0.; i < T; i++){ float k = (i + n) / T, a = (i + n * 7.) * 2.3999632; vec2 uv = vUv + vec2(cos(a), sin(a) * uPx.y / uPx.x) * pr * k * k * 1. + vec2(cos(a), sin(a)) * uPx * 1.2; vec3 v = vpos(uv) - P; float q = dot(v, v), c = dot(v, N) / sqrt(q + 1e-5);
    float w = smoothstep(.06, .5, c) * (1. - smoothstep(R * R * .3, R * R * 1.6, q)); occ += w; gi += min(textureLod(uC, uv, 0.).rgb, 3.) * w; }
  float fade = 1. - smoothstep(90., 170., -P.z);
  // falling water and mist hold no depth: without this the rocks behind them draw dark rings on top
  { vec3 e = uFallB - uFallA, q = P - uFallA; float k = clamp(dot(q, e) / max(dot(e, e), 1e-3), 0., 1.); fade *= smoothstep(6., 11., length(q - e * k) - (1. - k) * 4.); } o = vec4(gi / T * fade, 1. - clamp(occ / T * 1.75, 0., 1.) * fade); if (any(isnan(o)) || any(isinf(o))) o = vec4(0., 0., 0., 1.); }`
const blurFrag = `uniform sampler2D uA; uniform vec2 uPx; ${DEPTH} void main(){ float z = lin(textureLod(uD, vUv, 0.).r); vec4 s = vec4(0.); float w = 0.; for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++){ vec2 uv = vUv + (vec2(x, y) + .5) * uPx; float d = lin(textureLod(uD, uv, 0.).r), k = exp(-abs(d - z) * 6. / (z * .06 + .3)); s += textureLod(uA, uv, 0.) * k; w += k; } o = s / max(w, 1e-4); o = mix(vec4(0., 0., 0., 1.), o, smoothstep(2., 6., w)); }` // a lone pixel at a leaf's edge has no neighbours to average with: trust it less
const downFrag = `uniform sampler2D uT; uniform vec2 uPx; uniform float uFirst; vec3 s(vec2 d){ vec3 c = textureLod(uT, vUv + d * uPx, 0.).rgb; if (uFirst > .5){ c = min(max(c, 0.), 24.); if (any(isnan(c))) c = vec3(0.); float l = max(c.r, max(c.g, c.b)); c *= 1. / (1. + l * .25); } return c; }
void main(){ vec3 c = s(vec2(0.)) * .125 + (s(vec2(-1,-1)) + s(vec2(1,-1)) + s(vec2(-1,1)) + s(vec2(1,1))) * .125 + (s(vec2(-2,0)) + s(vec2(2,0)) + s(vec2(0,-2)) + s(vec2(0,2))) * .0625 + (s(vec2(-2,-2)) + s(vec2(2,-2)) + s(vec2(-2,2)) + s(vec2(2,2))) * .03125; if (uFirst > .5){ float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.62, 1.25, l); } o = vec4(c, 1.); }`
const upFrag = `uniform sampler2D uT, uB; uniform vec2 uPx; uniform float uK; vec3 s(vec2 d){ return textureLod(uT, vUv + d * uPx, 0.).rgb; } void main(){ vec3 c = s(vec2(0.)) * 4. + (s(vec2(1,0)) + s(vec2(-1,0)) + s(vec2(0,1)) + s(vec2(0,-1))) * 2. + s(vec2(1,1)) + s(vec2(-1,1)) + s(vec2(1,-1)) + s(vec2(-1,-1)); o = vec4(c / 16. * uK + textureLod(uB, vUv, 0.).rgb, 1.); }`
const rayMask = `uniform sampler2D uC, uD; uniform vec2 uSun; uniform float uAsp; void main(){ float z = textureLod(uD, vUv, 0.).r; vec2 d = (vUv - uSun) * vec2(uAsp, 1.); vec3 c = min(textureLod(uC, vUv, 0.).rgb, 3.); o = vec4(z >= .99999 ? c * smoothstep(.75, 0., length(d)) : vec3(0.), 1.); }`
const rayBlur = `uniform sampler2D uT; uniform vec2 uSun; uniform float uLen; void main(){ vec2 d = (uSun - vUv) * uLen; vec3 c = vec3(0.); float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), w = 0.; for (int i = 0; i < 10; i++){ float k = (float(i) + n) / 10., a = 1. - k * .55; c += textureLod(uT, vUv + d * k, 0.).rgb * a; w += a; } o = vec4(c / w, 1.); }`
const dofFrag = `uniform sampler2D uC; uniform float uFocus, uAmt; uniform vec2 uPx; ${DEPTH} float coc(float z){ return clamp((abs(z - uFocus) - uFocus * .22) / max(uFocus, z) * 1.5, 0., 1.) * uAmt; }
void main(){ float z = lin(textureLod(uD, vUv, 0.).r), c0 = coc(z); vec3 s = textureLod(uC, vUv, 0.).rgb; float w = 1.; for (int i = 1; i < 40; i++){ float r = sqrt(float(i) / 40.) * 11., a = float(i) * 2.3999632; vec2 uv = vUv + vec2(cos(a), sin(a)) * r * uPx; float zz = lin(textureLod(uD, uv, 0.).r), c = coc(zz); if (zz > z) c = min(c, c0 * 1.5); float k = smoothstep(r - 1.5, r + 1.5, c * 11.); s += min(textureLod(uC, uv, 0.).rgb, 6.) * k; w += k; } o = vec4(s / w, 1.); }`
const finalFrag = `uniform sampler2D uC, uAO, uBloom, uRays; uniform float uAOn, uBloomK, uRayK, uExp, uSat, uNight, uGold, uWorld, uTime, uFx; uniform vec3 uRayC; uniform vec2 uPx;
float gtToe = 1.42;
vec3 gt(vec3 x){ const float P = 1., a = 1.06, m = .21, l = .40; float c = gtToe; float l0 = (P - m) * l / a, S0 = m + l0, S1 = m + a * l0, C2 = a * P / (P - S1), CP = -C2 / P; vec3 w0 = 1. - smoothstep(0., m, x), w2 = step(m + l0, x), w1 = 1. - w0 - w2; return m * pow(x / m, vec3(c)) * w0 + (m + a * (x - m)) * w1 + (P - (P - S1) * exp(CP * (x - S0))) * w2; }
vec3 enc(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
void main(){ vec3 c = max(textureLod(uC, vUv, 0.).rgb, 0.); if (any(isnan(c))) c = vec3(0.);
  if (uNight * uWorld > .01){ // calm surfaces after dark: small steps between neighbouring pixels melt, outlines and everything lamplit or furry stay
    float l0 = log2(dot(c, vec3(.3, .5, .2)) + .004), W = 1.; vec3 s = c; vec2 R = max(uPx, vec2(uPx.x / uPx.y, 1.) / 800.);
    for (int i = 0; i < 12; i++){ float a = float(i) * 2.39996, r = .7 + 1.9 * sqrt(float(i) / 12.); vec3 t = min(max(textureLod(uC, vUv + vec2(cos(a), sin(a)) * r * R, 0.).rgb, 0.), 60.); float d = log2(dot(t, vec3(.3, .5, .2)) + .004) - l0, k = exp(-d * d * 1.1); if (k >= 0.){ s += t * k; W += k; } }
    float warm = smoothstep(.12, .45, (c.r - max(c.g, c.b)) / max(c.r, 1e-4)); c = mix(c, s / W, .56 * uNight * (1. - warm)); }
  if (uAOn > .5){ vec4 a = textureLod(uAO, vUv, 0.); if (uWorld < .5) a = mix(vec4(0., 0., 0., 1.), a, .65); float l = dot(c, vec3(.2126, .7152, .0722)); vec3 ao = pow(vec3(a.a), vec3(1.12, 1.03, .88)); ao = mix(ao, vec3(1.), smoothstep(.5, 2.2, l) * .7); c = c * ao + a.rgb * (c / (l + .12)) * .16; }
  c += textureLod(uBloom, vUv, 0.).rgb * uBloomK; c += textureLod(uRays, vUv, 0.).rgb * uRayC * uRayK; c *= uExp;
  vec2 q = vUv - .5; c *= 1. - dot(q, q) * .52;
  { float m = max(c.r, max(c.g, c.b)), k = m > .9 ? (.9 + 1.15 * (1. - exp(-(m - .9) * .45))) / m : 1.; c *= mix(1., k, uNight * uWorld); } // after dark a lantern keeps its colour instead of burning out
  float nk = .5 * uNight * uWorld, nw = smoothstep(0., .35, (c.r - c.b) / max(max(c.r, max(c.g, c.b)), 1e-4)); // night is a hue, not darkness: lift what no lamp reaches and turn it blue-violet; nw = lamplit or warm-coloured
  c *= 1. + nk * .62 * (1. - smoothstep(.12, .45, max(c.r, max(c.g, c.b)))) * (1. - .75 * nw);
  { float lim = mix(c.r, c.b, .58); c.g = mix(c.g, min(c.g, lim + max(c.g - lim, 0.) * .35), min(1., 2. * nk) * smoothstep(.08, .45, (c.b - c.r) / max(c.b, 1e-4))); } // turquoise turns blue; what is really green stays green
  c *= mix(vec3(1.), vec3(1.14, .95, 1.16), nk * (1. - nw)); gtToe = 1.42 + .10 * nk; c += nk * uNight * vec3(.0050, .0042, .0105) * (1. - smoothstep(0., .05, max(c.r, max(c.g, c.b)))); // timber, fences and hollows end in plum, not black
  vec3 t = gt(c); float L = dot(c, vec3(.2126, .7152, .0722)); vec3 h = c / max(L, 1e-4) * gt(vec3(L)); t = mix(t, clamp(h, 0., 1.), .28);
  float l = dot(t, vec3(.2126, .7152, .0722)); t = mix(vec3(l), t, uSat * (1. + .36 * nk * (1. - nw))); { float ch = max(t.r, max(t.g, t.b)) - min(t.r, min(t.g, t.b)); t = mix(t, vec3(l) * vec3(1.02, .97, 1.12), nk * .8 * smoothstep(.78, .98, ch / max(t.b, 1e-3)) * step(max(t.r, t.g), t.b)); t = mix(t, vec3(l) * vec3(.86, 1.02, 1.12), nk * .9 * smoothstep(.04, .30, t.g - max(t.r, t.b))); } // navy and plum, not royal blue; moonlit grass keeps a little green, not a midday one
  { float hiC = max(t.r, t.g), y = smoothstep(.25, .75, (min(t.r, t.g) - t.b) / max(hiC, .02)) * smoothstep(-.02, .10, (t.g - t.r) / max(t.g, .02)) * uWorld * (1. - smoothstep(.45, .85, l) * .6); t = mix(t, t * vec3(.80, .90, 1.) + vec3(0., .008, .055) * smoothstep(0., .3, l), y * .38); } // lime toward olive and sea green
  { float gn = smoothstep(.03, .22, (t.g - max(t.r, t.b)) / max(t.g, .02)) * uWorld * (1. - uNight), gl = dot(t, vec3(.2126, .7152, .0722)), dk = 1. - smoothstep(.05, .32, gl); // plants step back so that the animal, the flowers and the lamps carry the colour
    t = mix(t, mix(vec3(gl), t, .87 - .05 * dk) * mix(vec3(1.), vec3(.90, .92, 1.03), dk), gn); }
  if (uNight > .01) { float mx = max(t.r, max(t.g, t.b)), tq = smoothstep(.08, .45, (min(t.g, t.b) - t.r) / max(mx, .02)) * smoothstep(-.35, .05, (t.g - t.b) / max(mx, .02)), cw = smoothstep(.34, .8, l) * smoothstep(.03, -.06, t.r - t.b) * (1. - smoothstep(.93, 1., l)); // moonlit leaves stay blue, and white flowers do not shine by themselves
    t = mix(t, mix(vec3(l), t, .80) * vec3(.86, .86, 1.10), tq * uNight * uWorld); t *= 1. - .48 * cw * uNight * uWorld; }
  // split tone: cool violet shade, light keeps the colour of its hour
  vec3 sh = mix(vec3(.96, .985, 1.09), vec3(1.02, .95, 1.10), uGold), hi = mix(vec3(1.02, 1.005, .97), vec3(1.05, 1.0, .92), uGold); sh = mix(sh, vec3(.90, .98, 1.14), uNight); hi = mix(hi, vec3(.98, 1.0, 1.03), uNight);
  t *= mix(vec3(1.), mix(sh, hi, smoothstep(.08, .62, l)), mix(.35, 1., uWorld)); t += vec3(.004, .005, .012) * (1. - l) * uWorld;
  o = vec4(enc(clamp(t, 0., 1.)) + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255., 1.); }`
const fxaaFrag = `uniform sampler2D uT; uniform vec2 uPx; float L(vec3 c){ return dot(c, vec3(.299, .587, .114)); } void main(){ vec3 m = textureLod(uT, vUv, 0.).rgb; float a = L(textureLod(uT, vUv + vec2(-1,-1)*uPx, 0.).rgb), b = L(textureLod(uT, vUv + vec2(1,-1)*uPx, 0.).rgb), c = L(textureLod(uT, vUv + vec2(-1,1)*uPx, 0.).rgb), d = L(textureLod(uT, vUv + vec2(1,1)*uPx, 0.).rgb), e = L(m), lo = min(e, min(min(a,b),min(c,d))), hi = max(e, max(max(a,b),max(c,d)));
  if (hi - lo < max(.04, hi * .1)){ o = vec4(m, 1.); return; } vec2 g = vec2(-((a+b)-(c+d)), (a+c)-(b+d)); g = clamp(g / (min(abs(g.x), abs(g.y)) + max((a+b+c+d) * .03, .008)), -8., 8.) * uPx; vec3 A = .5 * (textureLod(uT, vUv - g / 6., 0.).rgb + textureLod(uT, vUv + g / 6., 0.).rgb), B = A * .5 + .25 * (textureLod(uT, vUv - g * .5, 0.).rgb + textureLod(uT, vUv + g * .5, 0.).rgb); float l = L(B); o = vec4(l < lo || l > hi ? A : B, 1.); }`

/** Turn on focus blur by hand (photo mode): metres from the camera, or null. Dialogue framing through cam.focus does it alone. */
export const photo = { focus: null as number | null }
export function createPipeline(ctx: Ctx): Pipeline {
  const r = ctx.renderer, gl = r.getContext() as WebGL2RenderingContext, q = ctx.quality, hi = q === 'high', low = q === 'low'
  r.toneMapping = THREE.NoToneMapping; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false
  const size = r.getDrawingBufferSize(new THREE.Vector2()), U = (o: Record<string, any>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]))
  const withDepth = () => { const t = rt(8, 8, { depthBuffer: true }); t.depthTexture = new THREE.DepthTexture(8, 8, THREE.UnsignedIntType); return t }
  const main = withDepth(), under = low ? null : withDepth(), mirror = low ? null : rt(8, 8, { depthBuffer: true })
  const aoA = rt(8, 8), aoB = rt(8, 8), NB = low ? 4 : 6, dn = Array.from({ length: NB }, () => rt(8, 8, { type: THREE.HalfFloatType })), up = Array.from({ length: NB - 1 }, () => rt(8, 8)), rA = rt(8, 8), rB = rt(8, 8), dofT = rt(8, 8), ldr = rt(8, 8, { type: THREE.UnsignedByteType })
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true
  const NF = new THREE.Vector2(), inv = new THREE.Matrix4(), sun = new THREE.Vector2(), dU = { uD: { value: main.depthTexture }, uNF: { value: NF }, uInvP: { value: inv } }
  const mAO = pass(aoFrag, { ...dU, ...U({ uC: main.texture, uPx: new THREE.Vector2(), uProj: 1, uRad: 0.75, uTaps: hi ? 14 : 8, uFallA: new THREE.Vector3(), uFallB: new THREE.Vector3() }) }), mBl = pass(blurFrag, { ...dU, ...U({ uA: aoA.texture, uPx: new THREE.Vector2() }) })
  const mDn = pass(downFrag, U({ uT: null, uPx: new THREE.Vector2(), uFirst: 0 })), mUp = pass(upFrag, U({ uT: null, uB: null, uPx: new THREE.Vector2(), uK: 0.85 }))
  const mRm = pass(rayMask, { ...U({ uC: main.texture, uD: main.depthTexture, uAsp: 1 }), uSun: { value: sun } }), mRb = pass(rayBlur, { ...U({ uT: null, uLen: 0.3 }), uSun: { value: sun } })
  const mDo = pass(dofFrag, { ...dU, ...U({ uC: main.texture, uFocus: 5, uAmt: 0, uPx: new THREE.Vector2() }) })
  const mFi = pass(finalFrag, { ...U({ uC: main.texture, uAO: aoB.texture, uBloom: up[0].texture, uRays: black, uAOn: low ? 0 : 1, uBloomK: 0.1, uRayK: 0, uRayC: new THREE.Color(1, 1, 1), uExp: 1, uSat: 1, uNight: 0, uGold: 0, uWorld: 1, uTime: 0, uFx: 0, uPx: new THREE.Vector2() }) }), mFx = pass(fxaaFrag, U({ uT: ldr.texture, uPx: new THREE.Vector2() }))
  const smaa = low ? null : new SMAAPass(); if (smaa) smaa.renderToScreen = true
  frame.uScene.value = under?.texture ?? black; frame.uDepth.value = under?.depthTexture ?? black; frame.uMirror.value = mirror?.texture ?? black; frame.uNF.value = NF
  const fit = () => {
    r.getDrawingBufferSize(size); const w = Math.max(8, size.x), h = Math.max(8, size.y), S = (t: THREE.WebGLRenderTarget, d: number) => t.setSize(Math.max(2, Math.ceil(w / d)), Math.max(2, Math.ceil(h / d)))
    S(main, 1)
    // setSize disposes the framebuffer. The refraction copy uses it directly,
    // so it must be allocated again even though we never draw into it.
    if (under) { S(under, 1); r.initRenderTarget(under) }
    if (mirror) S(mirror, hi ? 2 : 3); if (!low) { S(aoA, 2); S(aoB, 2); S(rA, 4); S(rB, 4) } if (dofT.width > 8) S(dofT, 1); S(ldr, 1); dn.forEach((t, i) => S(t, 2 << i)); up.forEach((t, i) => S(t, 2 << i)); smaa?.setSize(w, h)
    mAO.uniforms.uPx.value.set(1 / w, 1 / h); mBl.uniforms.uPx.value.set(2 / w, 2 / h); mDo.uniforms.uPx.value.set(1080 / h / w * 1, 1080 / h / h).multiplyScalar(h / 1080); mFx.uniforms.uPx.value.set(1 / w, 1 / h); mFi.uniforms.uPx.value.set(1 / w, 1 / h); mRm.uniforms.uAsp.value = w / h; frame.uRes.value.set(w, h)
  }
  fit()
  // focus blur follows cinematic framing
  let focus: { position: THREE.Vector3; target: THREE.Vector3; sharp?: number; soft?: number } | null = null, amt = 0, amtAt = 0; const cf = ctx.cam.focus; ctx.cam.focus = f => { focus = f; cf.call(ctx.cam, f) }
  // refraction: copy the opaque scene the moment the first water surface is about to draw
  let copied = false, inMain = false, cold: THREE.Object3D[] | null = null, rest = 0, looks = 0; const had = new Set<string>()
  if (under) frame.copy = () => { if (copied || !inMain) return; copied = true
    const p = r.properties as any, a = p.get(main).__webglFramebuffer, b = p.get(under).__webglFramebuffer; if (!a || !b) return
    r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, a); r.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, b); gl.blitFramebuffer(0, 0, main.width, main.height, 0, 0, main.width, main.height, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); r.state.bindFramebuffer(gl.FRAMEBUFFER, a) }
  // What is in the valley but not yet in view: its shaders are made ready from the start, one at a time with a pause after each, not in the frame that first shows it
  const warm = (scene: THREE.Scene, cam: THREE.Camera) => {
    if (rest-- > 0) return
    if (!cold?.length) { if (looks++ > 5) { looks = 9; return } rest = looks > 1 ? 60 : 0; /* what came into the valley since */ cold = []; scene.traverse(o => { const m = o as THREE.Mesh, q = m.material as THREE.Material | undefined; if (!q || Array.isArray(q)) return; const k = [q.uuid, (m as any).isInstancedMesh, (m as any).instanceColor != null, (m as any).isSkinnedMesh, (m as any).isBatchedMesh, m.receiveShadow, m.geometry.attributes.color?.itemSize, !!m.geometry.attributes.normal].join(); if (!had.has(k)) { had.add(k); cold!.push(o) } }); cold.reverse(); return }
    const n = r.info.programs!.length, t = performance.now()
    while (cold.length && r.info.programs!.length === n && performance.now() - t < 2) { const o = cold.pop()!, own = o.children; if (!o.parent) continue; o.children = []; void r.compileAsync(o, cam, scene).catch(() => {}); o.children = own }
    if (r.info.programs!.length > n) rest = 5
  }
  // planar mirror at lake level
  const mc = new THREE.PerspectiveCamera(), v3 = new THREE.Vector3(), look = new THREE.Vector3(), pl = new THREE.Plane(), cp = new THREE.Vector4(), Q = new THREE.Vector4(), fr = new THREE.Frustum(), pm = new THREE.Matrix4(), hidden: THREE.Object3D[] = [], skip: THREE.Object3D[] = [], solid: THREE.Mesh[] = [], thin: THREE.InstancedMesh[] = [], sph = new THREE.Sphere(); let scan = -9
  // a thing can only show in the mirror if there is water where its reflection would land
  const ball = new THREE.Sphere(), mirrored = (o: THREE.Mesh) => {
    const im = o as unknown as THREE.InstancedMesh, sk = o as THREE.SkinnedMesh; if (sk.isSkinnedMesh) { if (!sk.boundingSphere && !o.geometry.boundingSphere) return true; sph.copy(sk.boundingSphere ?? o.geometry.boundingSphere!) } else if (im.isInstancedMesh) { if (!im.boundingSphere) im.computeBoundingSphere(); sph.copy(im.boundingSphere!) } else { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); sph.copy(o.geometry.boundingSphere!) }
    return shows(ball.copy(sph).applyMatrix4(o.matrixWorld))
  }
  const shows = (sph: THREE.Sphere) => {
    const { x, y, z } = sph.center, R = sph.radius, dx = x - v3.x, dz = z - v3.z, d = Math.hypot(dx, dz); if (R > 150 || !(R > 0)) return true
    if (!fr.intersectsSphere(sph) || R < d * 0.022 || y + R < WATER_LEVEL) return false
    const lo = v3.y / (v3.y + Math.max(0.05, y + R)), hi = v3.y / (v3.y + Math.max(0.05, y - R)), n = 2 + Math.min(10, Math.ceil(d * (hi - lo) / Math.max(4, R)))
    for (let i = 0; i <= n; i++) { const t = lo + (hi - lo) * i / n, wx = v3.x + dx * t, wz = v3.z + dz * t; if (lakeDistAt(wx, wz) < R * 0.6 + 4 || riverDistAt(wx, wz) < R * 0.6 + 12) return true }
    return false
  }
  const occlusion = new MirrorQuery(gl)
  let lake: WaterView | undefined
  const reflect = (scene: THREE.Scene, cam: THREE.PerspectiveCamera) => {
    frame.uMirrorOn.value = 0; if (!mirror || !waterMeshes[0]?.visible || !lakeInSight()) return; v3.setFromMatrixPosition(cam.matrixWorld); if (v3.y < WATER_LEVEL + 0.05) return
    fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); if (!fr.intersectsBox(waterMeshes[0].geometry.boundingBox!)) return
    if (!lake) {
      const water = waterMeshes[0], before = water.onBeforeRender, after = water.onAfterRender
      lake = new WaterView(water.geometry, heightGrid)
      water.onBeforeRender = function (...args) {
        before.apply(this, args)
        if (inMain && frame.uMirrorOn.value) occlusion.begin()
      }
      water.onAfterRender = function (...args) { occlusion.end(); after.apply(this, args) }
    }
    if (!lake.visible(fr, v3)) return
    if (occlusion.reuse(cam, day.jumpId)) { frame.uMirrorOn.value = 1; return }
    mc.position.set(v3.x, 2 * WATER_LEVEL - v3.y, v3.z); look.set(0, 0, -1).transformDirection(cam.matrixWorld); look.y *= -1; look.add(mc.position); mc.up.set(0, 1, 0).transformDirection(cam.matrixWorld); mc.up.y *= -1; mc.up.negate(); mc.up.set(-mc.up.x, -mc.up.y, -mc.up.z)
    mc.up.y = Math.abs(mc.up.y); mc.lookAt(look); mc.near = cam.near; mc.far = cam.far; mc.updateMatrixWorld(); mc.projectionMatrix.copy(cam.projectionMatrix)
    const M = frame.uMirrorMat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); M.multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse)
    pl.set(look.set(0, 1, 0), -(WATER_LEVEL - 0.12)).applyMatrix4(mc.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant)
    const e = mc.projectionMatrix.elements; Q.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(Q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w; mc.projectionMatrixInverse.copy(mc.projectionMatrix).invert()
    // Preserve the camera and texel grid. Clip fragments to the part that can
    // be sampled, and test the same sub-frustum when listing the geometry.
    const w = mirror.width, h = mirror.height, rect = lake.scissor(M, w, h, mirror.scissor)
    mirror.scissorTest = rect.z < w || rect.w < h
    pm.set(w / rect.z, 0, 0, (w - 2 * rect.x - rect.z) / rect.z,
      0, h / rect.w, 0, (h - 2 * rect.y - rect.w) / rect.w, 0, 0, 1, 0, 0, 0, 0, 1)
    fr.setFromProjectionMatrix(pm.multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse))
    if (Math.abs(ctx.time - scan) > 1.4) { scan = ctx.time; skip.length = solid.length = thin.length = 0; scene.traverse(o => { if (o.userData.noReflect) skip.push(o); else if ((o as THREE.Mesh).isMesh && o.frustumCulled && !o.children.length && !(o as any).isMany) solid.push(o as THREE.Mesh); if (o.name === 'far trees') thin.push(o as THREE.InstancedMesh) }) }
    hidden.length = 0; for (const o of skip) if (o.visible) { o.visible = false; hidden.push(o) }
    for (const o of solid) if (o.visible && !mirrored(o)) { o.visible = false; hidden.push(o) }
    const all = thin.map(o => o.count); for (const o of thin) o.count = Math.ceil(o.count * 0.45); mirrorSees.test = shows
    r.setRenderTarget(mirror); r.clear(); r.render(scene, mc); mirrorSees.test = null; thin.forEach((o, i) => { o.count = all[i] }); for (const o of hidden) o.visible = true; frame.uMirrorOn.value = 1
  }
  return {
    render(scene, camera, dt) {
      const cam = camera as THREE.PerspectiveCamera, world = scene === ctx.spaces.world.scene; r.info.reset()
      if (world && (cam.far < 4800 || cam.near < 0.12)) { cam.near = Math.max(cam.near, 0.15); cam.far = 4800; cam.updateProjectionMatrix() }
      cam.updateMatrixWorld(); NF.set(cam.near, cam.far); inv.copy(cam.projectionMatrixInverse); const uv = mFi.uniforms, tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping
      const shadows = r.shadowMap.autoUpdate; if (world) { r.shadowMap.autoUpdate = false; reflect(scene, cam); r.shadowMap.autoUpdate = shadows }
      reflectedView.camera = world && frame.uMirrorOn.value ? mc : null
      copied = false; frame.uCopyOn.value = under ? 1 : 0; r.setRenderTarget(main); r.clear(); if (world) warm(scene, cam); inMain = true; if (world) sift(cam, main.height); r.render(scene, cam); sift(null); inMain = false
      let src = main.texture
      if (!low) { mAO.uniforms.uProj.value = cam.projectionMatrix.elements[5] * 0.5; mAO.uniforms.uRad.value = world ? 0.8 : 0.45; const fa = mAO.uniforms.uFallA.value.set(131, world ? 0 : -1e4, -120), fb = mAO.uniforms.uFallB.value.set(133, world ? 30 : -1e4 + 1, -125); fa.applyMatrix4(cam.matrixWorldInverse); fb.applyMatrix4(cam.matrixWorldInverse); draw(r, mAO, aoA); draw(r, mBl, aoB) }
      { amt += ((photo.focus !== null ? 1 : focus && !low /* there only when somebody asks for it, in the photo camera */ ? focus.soft ?? 1 : 0) - amt) * Math.min(1, Math.max(dt, ctx.time - amtAt) * 5); amtAt = ctx.time // by the game's time: a test page draws seldom, and would stay blurred long after a talk
        if (amt > 0.02) { if (dofT.width !== main.width || dofT.height !== main.height) dofT.setSize(main.width, main.height) /* the first time it is wanted */; if (focus) v3.setFromMatrixPosition(cam.matrixWorld), mDo.uniforms.uFocus.value = focus.sharp ?? v3.distanceTo(focus.target); if (photo.focus !== null) mDo.uniforms.uFocus.value = photo.focus; mDo.uniforms.uAmt.value = amt * (world ? 1 : 0.7); draw(r, mDo, dofT); src = dofT.texture } }
      uv.uC.value = src
      for (let i = 0; i < NB; i++) { const s = i ? dn[i - 1] : main; mDn.uniforms.uT.value = i ? s.texture : src; mDn.uniforms.uPx.value.set(1 / s.width, 1 / s.height); mDn.uniforms.uFirst.value = i ? 0 : 1; draw(r, mDn, dn[i]) }
      for (let i = NB - 2; i >= 0; i--) { const s = i === NB - 2 ? dn[NB - 1] : up[i + 1]; mUp.uniforms.uT.value = s.texture; mUp.uniforms.uB.value = dn[i].texture; mUp.uniforms.uPx.value.set(1 / s.width, 1 / s.height); draw(r, mUp, up[i]) }
      let rk = 0; uv.uRays.value = black
      if (!low && world && day.keyI > 0.1) { v3.setFromMatrixPosition(cam.matrixWorld).addScaledVector(day.moonKey ? day.moonDir : day.sunTrue, 1000).project(cam); look.set(0, 0, -1).transformDirection(cam.matrixWorld); const f = look.dot(day.moonKey ? day.moonDir : day.sunTrue)
        if (f > 0.15) { sun.set(v3.x * 0.5 + 0.5, v3.y * 0.5 + 0.5); const off = Math.max(Math.abs(v3.x), Math.abs(v3.y)); rk = (1 - THREE.MathUtils.smoothstep(off, 1, 2.2)) * (day.moonKey ? 0.10 : 0.16 + 0.24 * ctx.clock.golden)
          if (rk > 0.004) { draw(r, mRm, rA); mRb.uniforms.uT.value = rA.texture; mRb.uniforms.uLen.value = 0.9; draw(r, mRb, rB); mRb.uniforms.uT.value = rB.texture; mRb.uniforms.uLen.value = 0.22; draw(r, mRb, rA); uv.uRays.value = rA.texture } } }
      uv.uRayK.value = rk; uv.uRayC.value.copy(day.glow).lerp(day.key, 0.5); uv.uWorld.value = world ? 1 : 0; uv.uExp.value = world ? day.exposure : 1 + 0.3 * ctx.clock.night; uv.uSat.value = world ? day.sat : 1.03; uv.uNight.value = world ? ctx.clock.night : 0; uv.uGold.value = world ? ctx.clock.golden : 0; uv.uBloomK.value = world ? 0.10 + 0.05 * ctx.clock.golden - 0.055 * ctx.clock.night : 0.08
      draw(r, mFi, ldr); if (smaa) smaa.render(r, null as any, ldr as any, 0, false); else draw(r, mFx, null)
      r.setRenderTarget(null); r.toneMapping = tm
    },
    resize() { occlusion.invalidate(); fit() },
  }
}
