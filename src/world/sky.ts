/** Sky dome: gradient, sun, moon, stars, aurora, high cirrus, and ray-marched cumulus kept in a slowly refreshed panorama. */
import { atmos } from './atmos.ts'
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { day } from './daylight.ts'
import { NOISE_GLSL, draw, pass, rt } from './gpu.ts'

export const skyUniforms = {
  uZenith: { value: day.zenith }, uHorizon: { value: day.horizon }, uGlow: { value: day.glow }, uSunTrue: { value: day.sunTrue }, uMoonDir: { value: day.moonDir },
  uKey: { value: new THREE.Color() }, uStars: { value: 0 }, uAurora: { value: 0 }, uShower: { value: 0 }, uMistSky: { value: new THREE.Vector4() }, uGoldenSky: { value: 0 }, uMoonKey: { value: 0 }, uSkyTime: { value: 0 },
  uCloudA: { value: null as THREE.Texture | null }, uCloudB: { value: null as THREE.Texture | null }, uCloudMix: { value: 1 }, uKeyDir: { value: day.keyDir },
}
/** vec3 skyBase(dir): the clear sky. vec4 skyClouds(dir): premultiplied cloud colour. vec3 skyAll(dir): both, no sun disk (for reflections). */
export const SKY_GLSL = /* glsl */`
uniform vec3 uZenith, uHorizon, uGlow, uSunTrue, uKey, uMoonDir, uKeyDir; uniform float uMoonKey, uGoldenSky; uniform sampler2D uCloudA, uCloudB; uniform float uCloudMix;
vec3 skyBase(vec3 d){
  float y = max(d.y, 0.), s = max(dot(d, uSunTrue), 0.), up = smoothstep(-.12, .06, uSunTrue.y);
  vec3 c = mix(uHorizon, uZenith, 1. - pow(1. - y, 3.2));
  // the sunward side of the horizon warms first and widest
  float side = dot(normalize(d.xz + 1e-5), normalize(uSunTrue.xz + 1e-5)) * .5 + .5;
  c = mix(c, uGlow, up * pow(1. - y, 7.) * side * side * (.12 + .55 * uGoldenSky));
  c += uGlow * up * (pow(s, 6.) * .10 + pow(s, 42.) * .24 + pow(s, 320.) * .5);
  float m = max(dot(d, uMoonDir), 0.); c += vec3(.35, .5, .9) * uMoonKey * (pow(m, 24.) * .10 + pow(m, 240.) * .22);
  return c;
}
vec2 cloudUv(vec3 d){ return vec2(atan(d.z, d.x) / 6.2831853 + .5, sqrt(clamp(asin(clamp(d.y, 0., 1.)) / 1.5707963, 0., 1.))); }
// the march is jittered per texel; four taps between texels average that away, or it shows as bristles along the flat undersides
vec4 cloudTex(vec2 uv){ vec2 e = .8 / vec2(textureSize(uCloudA, 0)); vec4 a = vec4(0.), b = vec4(0.); for (int i = 0; i < 4; i++){ vec2 q = uv + e * vec2(i < 2 ? -1. : 1., (i & 1) == 0 ? -1. : 1.); if (uCloudMix < 1.) a += textureLod(uCloudA, q, 0.); b += textureLod(uCloudB, q, 0.); } return mix(a, b, uCloudMix) * .25; }
vec4 skyClouds(vec3 d){
  if (d.y < .004) return vec4(0.);
  vec4 t = cloudTex(cloudUv(d)); if (t.a < .004) return vec4(0.);
  float s = max(dot(d, uKeyDir), 0.), lit = t.r / t.a, amb = t.g / t.a, haze = t.b / t.a;
  vec3 shade = mix(uZenith * .62 + uHorizon * .30, uHorizon * .92 + uZenith * .12, amb);
  vec3 sun = uKey * (1. + .5 * pow(s, 4.));
  vec3 c = shade * (.50 + .5 * amb) + sun * lit * .84;
  c += sun * pow(s, 14.) * (1. - t.a) * t.a * 2.4;           // silver lining
  c = mix(c, skyBase(d), haze);                               // distance
  return vec4(c, 1.) * smoothstep(0., .97, t.a) * smoothstep(.004, .05, d.y);
}
vec3 skyAll(vec3 d){ vec3 c = skyBase(d); vec4 k = skyClouds(d); return c * (1. - k.a) + k.rgb; }
`
const VOL = 48
const noiseFrag = `uniform float uZ; ${NOISE_GLSL}
float w3(vec3 p, float per){ vec3 i = floor(p), f = fract(p); float a = 9.; for (int z=-1;z<=1;z++) for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++){ vec3 g = vec3(x,y,z); vec3 r = g + h33(mod(i + g, per) + 3.) - f; a = min(a, dot(r, r)); } return 1. - sqrt(a); }
float n3(vec3 p, float per){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); float r = 0.; for (int k=0;k<8;k++){ vec3 g = vec3(k&1, (k>>1)&1, (k>>2)&1); vec3 w = mix(1.-f, f, g); r += w.x*w.y*w.z*h33(mod(i+g, per)+7.).x; } return r; }
void main(){ vec3 p = vec3(vUv, uZ);
  float pn = n3(p*4.,4.)*.5 + n3(p*8.,8.)*.3 + n3(p*16.,16.)*.2;
  float a = w3(p*4.,4.)*.6 + w3(p*8.,8.)*.4, b = w3(p*8.,8.)*.6 + w3(p*16.,16.)*.4, c = n3(p*12.,12.)*.6 + n3(p*24.,24.)*.4;
  o = vec4(pn, a, b, c); }`
const marchFrag = `uniform sampler3D uVol; uniform vec3 uL; uniform vec2 uDrift; uniform float uCover;
const float B = 1250., H = 3000., CELL = 5000.;
vec3 ch(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
float smn(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
// one cloud per cell: a wide flat-bottomed bank, then broad shoulders, then a few low heads of unequal size. Every head sits on something wider, so no necks, ears or pairs
float heapOf(vec3 p, vec2 c){
  vec3 r = ch(c + 11.); float far = length((c + .5) * CELL - uDrift); if (r.x > uCover * smoothstep(3000., 4400., far)) return 900.;
  float S = mix(1150., 1800., r.y) * (.9 + .15 * smoothstep(4000., 14000., far)); vec3 q = p - vec3((c.x + .5) * CELL + (r.z - .5) * 700., B, (c.y + .5) * CELL + (r.x * 9.7 - floor(r.x * 9.7) - .5) * 700.); if (length(q.xz) > S * 1.75) return length(q.xz) - S * 1.5;
  float ang = r.y * 37.7, ca = cos(ang), sa = sin(ang); q.xz = mat2(ca, sa, -sa, ca) * q.xz; q.x -= q.y * .18;
  float peak = mix(-.34, .34, fract(r.z * 7.3)), tall = 1.0 + .6 * fract(r.x * 23.1), d = 900.;
  for (int k = 0; k < 14; k++){ vec3 h = ch(c * 3. + float(k) * 7.7 + 40.); float u, v, y, rr;
    if (k < 6){ u = (float(k) - 2.5) * .37 + (h.x - .5) * .2; v = (h.y - .5) * .8; rr = (.30 + .14 * h.z) * (1. - .30 * abs(u)); y = .02 + .06 * h.x; }
    else if (k < 10){ u = mix((float(k) - 7.5) * .36, peak, .45) + (h.x - .5) * .22; v = (h.y - .5) * .55; rr = .27 + .13 * h.z; y = (.24 + .13 * h.x - .22 * abs(u - peak)) * tall; }
    else { u = peak + (h.x - .5) * .52; v = (h.y - .5) * .4; rr = .17 + .13 * h.z; y = (.44 + .20 * h.y - .45 * abs(u - peak)) * tall; }
    d = smn(d, length((q - vec3(u, y, v) * S) * vec3(.9, 1.08, 1.)) - rr * S, .09 * S); }
  // torn scraps drifting beside it
  for (int k = 0; k < 4; k++){ vec3 h = ch(c * 5. + float(k) * 3.1 + 90.); vec2 e = vec2(cos(h.x * 6.28), sin(h.x * 6.28)) * (1.12 + .3 * h.y); d = min(d, (length((q - vec3(e.x, .10 + .14 * h.z, e.y) * S) * vec3(.62, 1.5, .8)) - (.05 + .08 * h.z) * S)); }
  return d;
}
// a cloud reaches up to 1150 m over the edge of its cell, so the nearest cell on either side is asked as well: without them it ends in a straight wall, seen edge on in the four quarters of the sky
float heap(vec3 p){ vec2 q = p.xz / CELL, c = floor(q), n = sign(fract(q) - .5), e = (.5 - abs(fract(q) - .5)) * CELL; float d = heapOf(p, c);
  if (e.x < 1600.) d = min(d, heapOf(p, c + vec2(n.x, 0.))); if (e.y < 1600.) d = min(d, heapOf(p, c + vec2(0., n.y))); if (max(e.x, e.y) < 1600.) d = min(d, heapOf(p, c + n)); return d; }
float gD = 0.;
float dens(vec3 p, bool fine){
  gD = 0.; if (p.y < B - 20. || p.y > B + H) return 0.; p.xz += uDrift; float d = heap(p); gD = d; if (d > 400.) return 0.; float h = clamp((p.y - B) / 900., 0., 1.);
  d += (textureLod(uVol, vec3(p.x * .00021, p.y * .00034, p.z * .00021) + .37, 0.).r - .5) * 380. * h;      // big slow warp: breaks round outlines
  vec3 sh = vec3(p.x * .00016, p.y * .0011, p.z * .00042); d += smoothstep(.52, .70, textureLod(uVol, sh, 0.).r) * 210. * smoothstep(.15, .7, h);   // sheared wisps
  d += (1. - textureLod(uVol, p * .00058, 0.).g) * 420. * (.30 + .70 * h) - 185.; d += ((1. - textureLod(uVol, p * .00115 + .2, 0.).b) * 330. - 150.) * (.3 + .7 * h); if (fine) d += (1. - textureLod(uVol, p * .0021, 0.).b) * 150. - 66.;
  float torn = smoothstep(.40, .66, textureLod(uVol, p * vec3(.00013, .0003, .00013) + .61, 0.).r); // one side crisp, another frayed into the blue
  return clamp(-d / mix(95., 520., torn), 0., 1.) * smoothstep(-10., 80., p.y - B - 70. * textureLod(uVol, p * .0006, 0.).b);
}
void main(){
  float el = vUv.y * vUv.y * 1.5707963, az = (vUv.x - .5) * 6.2831853; vec3 d = vec3(cos(az) * cos(el), sin(el), sin(az) * cos(el));
  o = vec4(0.); if (d.y < .012) return;
  float R = 60000., t0 = B / d.y, t1 = (B + H) / d.y; if (t0 > 34000.) return; t1 = min(t1, t0 + 14000.);
  const int N = 110; float dt, t = t0, j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  float T = 1., lit = 0., amb = 0., dep = 0., cs = dot(d, uL), ph = mix(1., .55 / pow(1.6 - 1.2 * cs, 1.5) + .45, .6);
  dt = 60. + t0 * .0045; t += dt * mix(.5, j, .55);
  // long strides through clear air, short ones in cloud
  for (int i = 0; i < N; i++){
    if (t > t1) break; vec3 p = d * t; float q = dens(p, true), go = q < .01 ? clamp(gD - 370., dt, 420.) : dt; t += go; if (q < .01) continue;
    float od = 0., s = 60.; vec3 lp = p; for (int k = 0; k < 5; k++){ lp += uL * s; od += dens(lp, k < 2) * s; s *= 1.7; }
    float e = exp(-od * .0085) * .84 + exp(-od * .0016) * .12; e *= 1. - .55 * exp(-q * 9.);
    float h = clamp((p.y - B) / H, 0., 1.), up = dens(p + vec3(0., 160., 0.), false);
    float a = (.18 + .82 * smoothstep(0., .5, h)) * (1. - .45 * up);
    float st = 1. - exp(-q * dt * .011), w = T * st; lit += w * e * ph; amb += w * a; dep += w * smoothstep(5000., 30000., t); T *= 1. - st; if (T < .02) break;
  }
  float al = 1. - T; al = smoothstep(.02, .98, al) ; float k = al / max(1. - T, 1e-3);
  o = vec4(lit * k, amb * k, dep * k, al);
}`
const domeFrag = /* glsl */`
precision highp float; varying vec3 vDir; uniform float uStars, uAurora, uShower, uSkyTime; uniform vec4 uMistSky;
${SKY_GLSL}
${NOISE_GLSL}
float cirrus(vec3 d){ vec2 p = d.xz / (d.y + .14) * 1.4 + uSkyTime * vec2(.0011, .0005); vec2 w = vec2(vfbm(p * 1.3, 4096., 3), vfbm(p * 1.3 + 9., 4096., 3)) - .5;
  float n = vfbm(vec2(p.x * 1.2 + p.y * .5, p.y * 5. - p.x * 1.7) + w * 2.6, 4096., 4), c = vfbm(p * .55 + 20., 4096., 2); return smoothstep(.47, .82, n) * smoothstep(.42, .7, c) * smoothstep(.02, .25, d.y); }
void main(){
  vec3 d = normalize(vDir), c = skyBase(d);
  float n1 = vfbm(d.xz * 34. / (d.y + .25), 4096., 2) - .5, n2 = vfbm(d.xz * 34. / (d.y + .25) + 40., 4096., 2) - .5;
  float ci = cirrus(d); c = mix(c, mix(uHorizon, uKey, .42) * 1.06, ci * .42 * (1. - .75 * uStars));
  vec4 k = skyClouds(normalize(d + vec3(n1, n2 * .6, -n1) * .010));
  if (uStars > .01 && d.y > -.02){
    vec3 a = abs(d); vec2 q = a.y > .6 ? d.xz / a.y : (a.x > a.z ? d.yz / a.x + 5. : d.xy / a.z + 11.);
    float st = 0.; for (int i = 0; i < 2; i++){ vec2 g = q * (i == 0 ? 42. : 95.), id = floor(g), h = h22(id + float(i) * 71.), f = fract(g) - .2 - .6 * h; float r = h21(id + 9.);
      float b = pow(r, i == 0 ? 7. : 4.) * (.7 + .3 * sin(uSkyTime * (1. + 3. * h.x) + 40. * h.y)); st += b * smoothstep(i == 0 ? .075 : .11, 0., length(f)) * (i == 0 ? 2.6 : .7); }
    { vec2 g = q * 9., id = floor(g), h = h22(id + 317.), f = fract(g) - .25 - .5 * h; float r = h21(id + 53.), l = length(f); if (r > .84) { float tw = .72 + .28 * sin(uSkyTime * (.5 + .8 * h.x) + 40. * h.y); // a few large ones that twinkle slowly
      c += uStars * smoothstep(.02, .2, d.y) * tw * mix(vec3(1., .86, .66), vec3(.72, .84, 1.2), h.y) * (smoothstep(.030, .008, l) * 2.6 + .22 * exp(-l * l * 420.)); } }
    for (int i = 0; i < 2; i++){ // a shooting star now and then; on some nights a shower
      float T = i == 0 ? mix(83., 9., uShower) : mix(131., 6.5, uShower), n = floor(uSkyTime / T), t = (uSkyTime - n * T) / 1.3; if (t > 1.) continue;
      vec2 h = h22(vec2(n, float(i) * 7. + 3.)); float az = h.x * 6.2832; vec3 A = normalize(vec3(cos(az), .55 + .5 * h.y, sin(az))), B = normalize(A + vec3(-sin(az), -.45, cos(az)) * (.42 + .3 * h.y)), ax = normalize(cross(A, B)), si = cross(ax, A);
      float u = atan(dot(d, si), dot(d, A)) / acos(clamp(dot(A, B), -1., 1.)), v = abs(dot(d, ax)), b = u - t * 1.15, tail = smoothstep(-.42, 0., b) * step(b, 0.);
      c += uStars * vec3(.92, .96, 1.15) * 3.2 * tail * tail * smoothstep(.0034, .0004, v / max(.25, tail)) * smoothstep(1., .65, t) * step(0., u) * step(0., dot(d, A)); }
    float band = exp(-pow(dot(d, normalize(vec3(.55, .42, -.72))) * 3.2, 2.)), mw = band * vfbm(d.xz * 5. + d.y * 3., 4096., 4);
    c += uStars * smoothstep(0., .25, d.y) * (st * (.55 + 2. * band) * vec3(.9, .95, 1.1) + vec3(.16, .2, .4) * mw * mw * 1.5);
  }
  if (uAurora > .01 && d.y > .03){ // curtains: a few sheets of folded light
    vec3 au = vec3(0.); float jt = .3 + .4 * h21(gl_FragCoord.xy); // no ordered noise here: it reads as a printed dot screen
    for (int i = 0; i < 40; i++){ float t = (float(i) + jt) / 40., h = 1. + t * 1.15; vec2 p = d.xz / d.y * h * .55; float f = vn(p * 1.1 + vec2(uSkyTime * .02, 0.), 4096.) * 2.4;
      float r = abs(sin(p.x * 1.4 + p.y * .7 + f * 2.2 + uSkyTime * .03)); float s = pow(1. - r, 7.) * (.35 + .65 * vn(p * vec2(7., 2.) + uSkyTime * .25, 4096.));
      au += s * mix(vec3(.10, .95, .52), vec3(.55, .22, .95), t * t) * exp(-t * 1.6) * .52; }
    c += au * .19 * uAurora * smoothstep(.03, .3, d.y) * smoothstep(1., .55, d.y) * smoothstep(.35, -.45, d.z);
  }
  // sun and moon, behind the clouds
  float s = dot(d, uSunTrue); c += uKey * (1. - uMoonKey) * (smoothstep(.99952, .99972, s) * 9. + smoothstep(.9985, .9998, s) * .5);
  float m = dot(d, uMoonDir); if (uMoonDir.y > 0. && m > .8) c += uStars * vec3(.62, .70, 1.) * (.22 * exp((m - 1.) * 420.) + .10 * exp((m - 1.) * 45.)) * smoothstep(-.02, .1, uMoonDir.y); if (m > .998 && uMoonDir.y > 0.){ vec3 x = normalize(cross(uMoonDir, vec3(0., 1., 0.))), y = cross(x, uMoonDir); vec2 p = vec2(dot(d, x), dot(d, y)) / .050; float r = length(p);
    float disk = smoothstep(1., .95, r), mar = vfbm(p * 2.2 + 5., 4096., 3); vec3 n = vec3(p, sqrt(max(0., 1. - r * r))); float ph = smoothstep(-.15, .5, dot(n, normalize(vec3(-.55, .25, .75))));
    c = mix(c, vec3(1., .97, .88) * (.16 + 1.0 * ph * (1. - .42 * smoothstep(.42, .66, mar))), disk * smoothstep(-.02, .1, uMoonDir.y)); }
  c = c * (1. - k.a) + k.rgb;
  if (d.y < 0.) c = mix(c, uHorizon, min(1., -d.y * 6.));
  if (uMistSky.w > .001) c = mix(uMistSky.rgb, c, exp(-uMistSky.w * .092 * exp(-max(cameraPosition.y - 7., 0.) * .085) / (.085 * max(d.y, .012)))); // valley mist, as in atmos.ts
  gl_FragColor = vec4(c, 1.);
}`
let clouds: { step(dt: number): void }
export function createSky(ctx: Ctx) {
  const r = ctx.renderer, vol = new THREE.WebGL3DRenderTarget(VOL, VOL, VOL, { depthBuffer: false }), vt = vol.texture
  vt.wrapS = vt.wrapT = vt.wrapR = THREE.RepeatWrapping; vt.minFilter = vt.magFilter = THREE.LinearFilter
  const nm = pass(noiseFrag, { uZ: { value: 0 } }); for (let i = 0; i < VOL; i++) { nm.uniforms.uZ.value = (i + 0.5) / VOL; draw(r, nm, vol as any, i) } nm.dispose()
  const [W, H, TX, TY] = ctx.quality === 'high' ? [2560, 640, 16, 10] : ctx.quality === 'medium' ? [1536, 384, 12, 8] : [1024, 256, 8, 8]
  const mk = () => { const t = rt(W, H, { type: THREE.UnsignedByteType }); t.texture.wrapS = THREE.RepeatWrapping; t.scissorTest = true; return t }
  const maps = [mk(), mk(), mk()], L = new THREE.Vector3()
  const mm = pass(marchFrag, { uVol: { value: vt }, uL: { value: L }, uDrift: { value: new THREE.Vector2() }, uCover: { value: 0.6 } })
  let cur = 0, tile = 0, drift = 0, seen = -1, fade = 1, still = 0, hurry = false, quick = false
  const ALL = TX * TY, AT_ONCE = typeof location === 'undefined' || /[?&]test=1/.test(location.search)
  const bake = (t: number, n: number, m = maps[(cur + 1) % 3]) => { for (let k = t; k < t + n; k++) { const i = k * 37 % (TX * TY) /* low and high tiles by turns: those near the horizon cost most */; m.scissor.set(i % TX * W / TX, (i / TX | 0) * H / TY, W / TX, H / TY); draw(r, mm, m) } }
  const show = (a: number, b: number) => { skyUniforms.uCloudA.value = maps[a].texture; skyUniforms.uCloudB.value = maps[b].texture }
  const aim = () => { L.copy(day.keyDir); mm.uniforms.uDrift.value.set(-drift * 7 + ctx.clock.day * 5300, -drift * 3); mm.uniforms.uCover.value = 0.9 + 0.14 * Math.sin(ctx.clock.day * 2.4) - 0.35 * day.aurora - 0.2 * ctx.clock.night }
  clouds = { step(dt) {
    drift += dt
    if (seen !== day.jumpId && seen >= 0 && !AT_ONCE) {
      // Keep jumps during play spread over twenty frames, even if the
      // player skips ahead during the first cloud cycle.
      seen = day.jumpId; aim(); tile = still = 0; hurry = quick = true
    }
    if (seen !== day.jumpId) {
      // Behind the loading screen and in fixed test views the complete
      // panorama is needed together. Submit it as one full draw.
      seen = day.jumpId; aim(); cur = (cur + 1) % 3
      const m = maps[cur]; m.scissor.set(0, 0, W, H); draw(r, mm, m)
      show(cur, cur); tile = 0; skyUniforms.uCloudMix.value = fade = 1
      // Keep the original timing without baking the exact same light,
      // cover and drift again during the first tiled sweep.
      still = ALL + 1
      return
    }
    if (still) { if (--still === 0) { aim(); fade = 0 } return }
    fade = Math.min(1, fade + dt / (quick ? 0.4 : 1.6))
    if (tile < ALL) { const n = hurry ? Math.min(ALL - tile, Math.ceil(ALL / 20)) : 1; bake(tile, n); tile += n }
    else if (fade >= 1) { const old = cur; cur = (cur + 1) % 3; show(old, cur); fade = 0; tile = 0; quick = hurry; hurry = false; aim() }
    skyUniforms.uCloudMix.value = fade
  } }
  const g = new THREE.SphereGeometry(1, 48, 24), mat = new THREE.ShaderMaterial({ name: 'sky', uniforms: skyUniforms, side: THREE.BackSide, depthWrite: false, toneMapped: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position * 100., 1.); gl_Position = p.xyww; }`, fragmentShader: domeFrag })
  const dome = new THREE.Mesh(g, mat); dome.frustumCulled = false; dome.renderOrder = 900; dome.name = 'sky'; dome.userData.noAO = true; dome.userData.lod = false
  ctx.spaces.world.scene.add(dome)
  skyUniforms.uSkyTime = ctx.uniforms.uTime as any; mat.uniforms.uSkyTime = ctx.uniforms.uTime
}
export function updateSky(ctx: Ctx, dt: number) {
  skyUniforms.uKey.value.copy(day.key).multiplyScalar(Math.min(1.35, day.keyI * 0.18))
  skyUniforms.uStars.value = ctx.clock.night; skyUniforms.uAurora.value = day.aurora; skyUniforms.uShower.value = day.shower; { const f = day.fog, l = (f.r * 0.3 + f.g * 0.5 + f.b * 0.2) * 0.32; skyUniforms.uMistSky.value.set((f.r * 0.68 + l * 1.05) * 1.1, (f.g * 0.68 + l) * 1.1, (f.b * 0.68 + l * 1.12) * 1.1, atmos[96]) } skyUniforms.uGoldenSky.value = ctx.clock.golden; skyUniforms.uMoonKey.value = day.moonKey ? Math.min(1, day.keyI) : 0
  clouds.step(dt)
}
