import { createGrip, withGrip } from './grip.ts'
import * as THREE from 'three'
import type { CritterLook } from '../core/types.ts'
import { uniforms } from '../core/uniforms.ts'
import { CUTE } from './cute.ts'
import { rng } from '../world/layout.ts'

let strand: THREE.Data3DTexture | null = null
/** Tiling volume of hair cores: r = nearness to a hair's axis, g = that hair's random number, b,a = soft noise. */
export function strandTexture() {
  if (strand) return strand
  const N = 64, C = 14, d = new Uint8Array(N * N * N * 4), r = rng(77), s = N / C
  const g = new Float32Array(8 * 8 * 8 * 2).map(() => r()), cub = (t: number) => t * t * (3 - 2 * t)
  for (let z = 0, q = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, q += 4) for (let c = 0; c < 2; c++) {
    const X = x / 8, Y = y / 8, Z = z / 8, i = X | 0, j = Y | 0, k = Z | 0, u = cub(X - i), v = cub(Y - j), w = cub(Z - k); let t = 0
    for (let e = 0; e < 8; e++) t += g[((((k + (e >> 2)) & 7) * 8 + ((j + ((e >> 1) & 1)) & 7)) * 8 + ((i + (e & 1)) & 7)) * 2 + c] * (e & 1 ? u : 1 - u) * ((e >> 1) & 1 ? v : 1 - v) * (e >> 2 ? w : 1 - w)
    d[q + 2 + c] = t * 255
  }
  const R = s * 0.78, W = Math.ceil(R)
  for (let k = 0; k < C; k++) for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) {
    const x = (i + r()) * s, y = (j + r()) * s, z = (k + r()) * s, id = r() * 255
    for (let c = -W; c <= W; c++) for (let b = -W; b <= W; b++) for (let a = -W; a <= W; a++) {
      const X = Math.floor(x) + a, Y = Math.floor(y) + b, Z = Math.floor(z) + c, v = 255 * (1 - Math.hypot(X - x, Y - y, Z - z) / R); if (v <= 0) continue
      const q = ((((Z + N) % N) * N + (Y + N) % N) * N + (X + N) % N) * 4; if (v > d[q]) { d[q] = v; d[q + 1] = id }
    }
  }
  strand = new THREE.Data3DTexture(d, N, N, N); strand.format = THREE.RGBAFormat; strand.wrapS = strand.wrapT = strand.wrapR = THREE.RepeatWrapping
  strand.minFilter = THREE.LinearMipmapLinearFilter; strand.magFilter = THREE.LinearFilter; strand.generateMipmaps = true; strand.needsUpdate = true
  return strand
}

/** 1 in the house, whose lamps are far dimmer than the valley sun: coats must not outshine the room. Set once a frame by the camera. */
export const indoors = { value: 0 }
export function createFurUniforms() {
  return { ...createGrip(),
    uBase: { value: new THREE.Color() }, uBelly: { value: new THREE.Color() }, uAccent: { value: new THREE.Color() }, uDark: { value: new THREE.Color() },
    uMaskTex: { value: null as THREE.Texture | null }, uStrand: { value: strandTexture() as THREE.Texture }, uHeadC: { value: new THREE.Vector3() }, /** where the toes of a paw begin, the height of the middle one, half its width; 0 for wings and hooves */ uToe: { value: new THREE.Vector3() },
    uShells: { value: 0 }, uFluff: { value: 1 }, uDens: { value: 9 }, uWet: { value: 0 }, uLag: { value: new THREE.Vector3() }, uPattern: { value: 0 }, uSkin: { value: 0 }, /** time, and how hard it blows from in front */ uWind: { value: new THREE.Vector2() }, /** a breath blown up into the fringe */ uPuff: { value: 0 }, uTime: uniforms.uTime, uEyeP: { value: new THREE.Vector4(0, 9, 0, 0.05) }, /** brow: raise, tilt (inner end up), strength, how pale */ /** one brow above the other, thickness */ uBrowP: { value: new THREE.Vector2(0, 1) }, uBrow: { value: new THREE.Vector4() }, /** locks widen as their number drops */ uLockW: { value: 1 }, /** scarf (0 or 1); bag (0 none, 1 satchel, 2 on the back) */ uWrap: { value: new THREE.Vector2() }, /** cheek apple (x mirrored), and how far a smile lifts it */ uCheek: { value: new THREE.Vector3() }, uSmile: { value: 0 }, uBlush: { value: CUTE.blush }, /** height, radius of a hat pressing the crown down (radius 0: none) */ uHat: { value: new THREE.Vector2(9, 0) },
    uSunDirW: uniforms.uSunDir, uIndoor: indoors, uNight: uniforms.uNight,
  }
}
export type FurUniforms = ReturnType<typeof createFurUniforms>

export function setFurColors(u: FurUniforms, l: CritterLook) {
  u.uBase.value.set(l.base); u.uBelly.value.set(l.belly); u.uAccent.value.set(l.accent)
  u.uDark.value.set(l.base).multiplyScalar(0.05).lerp(new THREE.Color('#120b0a'), 0.65)
  for (const c of [u.uBase.value, u.uBelly.value, u.uAccent.value]) { const m = 0.3 * c.r + 0.6 * c.g + 0.1 * c.b, k = c === u.uBelly.value ? 0.1 : 0.05; if (m < k) { const f = (k - m) * 0.9; c.r += f * 1.12; c.g += f * 0.97; c.b += f * 0.95 } } // even black fur is a warm charcoal: the face and the arms have to show
  if (l.species === 'squirrel' && l.base === '#a8502a') u.uBase.value.lerp(new THREE.Color('#6e3a1e'), 0.55) // chestnut, so nobody takes them for the fox
  if (l.species === 'cat') { const c = u.uBelly.value, m = 0.3 * c.r + 0.6 * c.g + 0.1 * c.b; if (m < 0.16) { c.lerp(new THREE.Color('#d8c6c0'), 0.66); u.uBase.value.setRGB(0.026, 0.025, 0.034) } } // a black cat wears a pale muzzle, bib and mittens, or its face is only two eyes
  u.uFluff.value = 0.5 + l.fluff * 0.85
}

const VERT = /* glsl */`
attribute vec4 aFur; attribute vec4 aMask; /* how far something worn presses the hair down here; 0 where nobody has said */ attribute float aPress; varying float vPress;
uniform float uShells, uFluff, uWet; uniform float uSmile; uniform vec3 uLag, uCheek; uniform vec2 uHat, uWrap;
#ifdef LOCKS
#define HOLD .93
#else
#define HOLD .7
#endif
varying vec3 vP; varying vec4 vMask; varying float vH; varying float vLen; varying vec3 vCb;
#ifdef LOCKS
attribute vec2 aStrip; attribute vec4 aRnd; uniform float uTime, uLockW; varying vec3 vLk;
#endif
`
const FRAG = /* glsl */`
uniform vec3 uBase, uBelly, uAccent, uDark, uHeadC, uSunDirW, uToe; uniform sampler2D uMaskTex; uniform highp sampler3D uStrand;
uniform float uShells, uDens, uWet, uPattern, uSkin, uFluff, uIndoor, uNight; varying float vPress;
varying vec3 vP; varying vec4 vMask; varying float vH; varying float vLen; varying vec3 vCb;
#ifdef LOCKS
varying vec3 vLk;
#endif
vec3 coat(vec3 p, vec3 jit, float id){
  vec3 q = p + jit; vec3 m = vMask.rgb; vec3 hd = normalize(q - uHeadC);
  if (vMask.a > .01) { vec3 t = texture2D(uMaskTex, vec2(atan(hd.x, hd.z) * .15915494 + .5, hd.y * .5 + .5)).rgb; m = mix(m, t, smoothstep(.0, 1., vMask.a)); }
  vec3 c = uBase;
  if (uPattern > 0.) {
    float open = (1. - m.r) * (1. - m.g) * (1. - vMask.a);
    if (uPattern < 1.5) { // spots in loose rows along the back
      vec3 g = q * vec3(15., 13., 15.); vec3 i = floor(g + .5); vec3 h = fract(sin(vec3(dot(i, vec3(12.7, 31.1, 7.4)), dot(i, vec3(26.9, 18.3, 41.2)), dot(i, vec3(9.4, 27.7, 16.1)))) * 437.5);
      float d = length(g - i - (h - .5) * .35); c = mix(c, uSkin > .5 ? uBase * .5 : uBelly, open * smoothstep(.3, .22, d) * step(.25, h.x) * smoothstep(uSkin > .5 ? .06 : .02, -.05, q.z) * (uSkin > .5 ? .7 : .85));
    } else { float s = sin(q.y * 62. + sin(q.x * 14.) * 1.3 + q.z * 9.); c = mix(c, uAccent, open * .75 * smoothstep(.25, .75, s) * smoothstep(.05, -.02, q.z)); }
  }
  c = mix(c, uBelly, m.r); c = mix(c, uAccent, m.g); return mix(c, uDark, m.b);
}
`
/** Patches a standard material into critter hide: layer 0 is the skin, layers above it are hair. */
export function furMaterial(u: FurUniforms, shells: boolean, locks = false) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, side: locks ? THREE.DoubleSide : THREE.FrontSide }), DEF = (shells ? '#define SHELLS\n' : '') + (locks ? '#define LOCKS\n' : '')
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + DEF + VERT)
      .replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
        vP = position; vCb = aFur.xyz; vMask = aMask; float len = aFur.w * uFluff * (1. - .35 * uWet); len *= 1. + .4 * aMask.a * smoothstep(.12, -.05, position.z); len *= 1. - .22 * aMask.a * smoothstep(.09, -.05, position.z) * smoothstep(.84, .7, position.y); if (uHat.y > 0.) len *= 1. - .85 * aMask.a * smoothstep(uHat.x - .05, uHat.x - .01, position.y) * smoothstep(uHat.y + .02, uHat.y - .02, length(position.xz + vec2(0., .022))); 
        { // cloth holds the hair down: scarf ring and its two ends, the satchel's strap and pouch, a pack and its straps
              vec3 q = position; float hold = 0., front = step(0., q.z), torso = (1. - aMask.a) * smoothstep(-.24, -.2, q.z);
              if (uWrap.x > 0.) hold = max(smoothstep(.5, .54, q.y), front * smoothstep(.34, .37, q.y) * smoothstep(.085, .06, abs(q.x - .075)));
              if (uWrap.y > .5 && uWrap.y < 1.5) hold = max(hold, max(smoothstep(.055, .035, abs(dot(q.xy - vec2(.02, .425), vec2(.754, .656)))), smoothstep(.15, .11, length(q - vec3(.2, .27, .07)))));
              if (uWrap.y > 1.5) hold = max(hold, max(step(q.z, -.02) * smoothstep(.17, .13, abs(q.x)) * smoothstep(.27, .31, q.y), smoothstep(.05, .035, abs(abs(q.x) - .1)) * smoothstep(.36, .4, q.y)));
              len *= 1. - HOLD * hold * torso; }
        vPress = aPress; len *= 1. - .92 * smoothstep(.25, .8, aPress);
        vLen = len;
        #ifdef LOCKS
          { float v = aStrip.y, wet = uWet; vH = v; vLk = vec3(aStrip, aRnd.x);
            vec3 N = objectNormal, C = aFur.xyz - N * dot(aFur.xyz, N);  float cl = length(C); C = cl > .05 ? C / cl : normalize(cross(N, vec3(.3, .2, 1.)));
            vec3 S = normalize(cross(N, C)); C = normalize(C + S * (aRnd.y - .5) * .7); S = normalize(cross(N, C));
            float L = len * (1.3 + 1.35 * aRnd.z * aRnd.z) * mix(.72, 1., smoothstep(-.1, -.2, position.z)) * step(aMask.a, .3) /* the head keeps a clean soft outline; the tail keeps its tufts */, lift = mix(.62 + .3 * aRnd.w, .3, wet);
            // rises out of the coat, then lies over with the hair, the pull of the ground, the body's movement and the wind
            vec3 wind = vec3(sin(uTime * 1.7 + position.y * 5. + aRnd.x * 2.), 0., cos(uTime * 1.3 + position.x * 6.)) * .045;
            transformed += N * (len * .3 + L * lift * v * (1. - .42 * v)) + C * L * v * .72 + (uLag * 1.35 + wind - vec3(0., .24 + .3 * wet, 0.)) * L * v * v;
            float w = L * mix(.12, .07, wet) * uLockW * (.55 + .8 * aRnd.w) * (1. - .62 * v - .3 * v * v);
            transformed += S * aStrip.x * w;
            objectNormal = normalize(N + S * aStrip.x * .5 + C * .12); }
        #elif defined(SHELLS)
          vH = (float(gl_InstanceID) + 1.) / uShells;
          vec3 bend = aFur.xyz * (.95 + .5 * uWet) + uLag - vec3(0., .16, 0.); bend -= objectNormal * min(0., dot(bend, objectNormal));
          transformed += (objectNormal * vH + bend * vH * vH * .8) * len;
        #else
          vH = 0.; transformed += objectNormal * len * mix(.55, -.04, step(.5, uShells));
        #endif
        { vec3 ck = vec3(abs(position.x), position.yz) - uCheek; float a = aMask.a * uSmile * exp(-dot(ck, ck) / .0022); transformed += (objectNormal * .02 + vec3(0., .022, 0.)) * a; }`); s.vertexShader = withGrip(s.vertexShader)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uEyeP, uBrow; uniform vec2 uBrowP; uniform vec3 uCheek; uniform float uBlush;\n' + DEF + FRAG)
      .replace('#include <color_fragment>', /* glsl */`
        vec4 nz = texture(uStrand, vP * uDens * .11);
        vec3 clump = vec3(nz.b, nz.a, texture(uStrand, vP * uDens * .11 + .37).b) - .5;
        vec3 fine = vec3(texture(uStrand, vP * uDens * .42).ba, .5) - .5;
        vec4 st = texture(uStrand, vP * uDens + (clump * 1.9 + fine * .8) * vH * (.55 + 1.2 * uWet), -.7);
        // locks: hairs lean into tapering tufts a couple of centimetres across, which is what still reads from ten metres away
        vec3 lp = vP * uDens * .37 + clump * .22; lp -= vCb * dot(lp, vCb) * mix(.6, .1, vMask.a); float lock = texture(uStrand, lp + .13).r, lockL = smoothstep(.0, .7, lock); lockL = mix(lockL, .75, step(vLen, .012) * step(.5, vMask.a)); /* the muzzle is smooth; paws are not */
        // and big soft tufts over those. Far off, single hairs blur into one felt surface, so the locks and tufts take over the outline and the shading
        vec3 tq = vP * uDens * .145 + clump * .14; tq -= vCb * dot(tq, vCb) * mix(.35, .05, vMask.a); float tuft = smoothstep(.08, .7, texture(uStrand, tq + .31).r), far = smoothstep(.35, 1.5, length(fwidth(vP)) * uDens * 10.) * smoothstep(.012, .024, vLen);
        float cut = (.62 + .42 * lockL) * mix(1., .8 + .24 * tuft, smoothstep(.014, .03, vLen)); cut = mix(cut, .42 + .38 * lockL + .26 * tuft, far * .8);
        float hh = vH / ((.84 + .16 * st.g) * cut); float vS = vH; // the height the shading sees: level where the coat closes up, or the layers draw a map on the crown
        #ifdef LOCKS
          { // a lock is a handful of hairs that part toward the tip; far off they close up into one soft tuft
            float x = vLk.x * 2.6 + vLk.z * 17., cell = floor(x), h = fract(sin(cell * 91.7 + vLk.z * 437.) * 4375.5), fz = smoothstep(.6, 1.4, fwidth(x));
            float hair = abs(fract(x) - .5) * 2., tip = .62 + .38 * h; tip = mix(tip, .92, fz);
            if (fwidth(vLk.x) > 1.35) discard; // the tip ends where it gets thinner than a pixel and a half: past that it is only loose dots
            if (vH > tip || hair > mix(1.02, .1, pow(vH / tip, 1.7)) + fz * .4) discard;
            st.g = mix(h, .5, fz); lockL = .8; tuft = .6; }
        #endif
        #ifdef SHELLS
          if (vLen < .0016) discard;
          vec3 vd = normalize(vViewPosition); float calm = step(.5, vMask.a); float graze = smoothstep(mix(.45, .16, calm), mix(.75, .5, calm), 1. - min(abs(dot(normalize(vNormal), vd)), abs(dot(normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), vd)))); vS = mix(vH, .74, graze * calm); /* the layers lean, so their own surface has a say as well */ // seen edge on, the gaps between layers open into crumbs, so the coat closes up there
          if (mix(st.r, .25 + .6 * lockL, far * .6) < mix(.1, .66, pow(hh, 1.35)) * (1. - graze) || mix(hh / (1. - .22 * far), vH / mix(.62 + .3 * tuft, .74 + .17 * tuft, calm), graze) > 1.) discard;
        #endif
        vec3 fc = coat(vP, (clump * .035 + (st.g - .5) * .012) * (1. - uSkin), st.g);
        float lum = dot(fc, vec3(.3, .6, .1));
        if (uSkin < .5) {
          fc *= .97 + .06 * st.g; fc *= 1. + .05 * (nz.b - .5);
          
          #ifdef LOCKS
            float ao = mix(.72, 1.08, smoothstep(0., .8, vS));
          #else
            float ao = uShells > .5 ? mix(.76, 1.04, smoothstep(0., .7, vS)) : .92;
          #endif
          ao = mix(1., ao, smoothstep(.002, .012, vLen)); fc *= mix(1., .84 + .32 * st.g, step(vMask.a, .5) * smoothstep(.016, .01, vLen)); /* short hair casts hardly a shadow, so hair and hair differ in tone */
          fc *= mix(ao, 1., .25 * lum); fc *= mix(1., .97 + .05 * lockL, smoothstep(.006, .02, vLen)); fc *= mix(1., (.95 + .08 * lockL) * (.97 + .05 * tuft), far); fc = mix(fc, fc * 1.3 + vec3(.05, .036, .02), far * tuft * lockL * vS * .3); fc = mix(fc, fc * 1.16 + vec3(.034, .028, .022), smoothstep(.35, .95, vS));
          fc *= 1. - .08 * smoothstep(.45, .95, lum) * (1.5 - st.g); fc *= 1. - .5 * uWet; { float bk = vMask.a * smoothstep(.06, -.1, vP.z); fc *= mix(vec3(1.), vec3(.74, .64, .62), bk * smoothstep(.94, .7, vP.y) * (1. - smoothstep(.3, .6, lum))); } // the nape sits in the head's own shade
          fc *= mix(vec3(1.), vec3(.88, .82, .73), smoothstep(.32, .75, lum) * (.55 + .45 * vS)); // pale hair is cream, and its tips keep their shading in full sun
          fc += vec3(.046, .036, .034) * smoothstep(.12, .02, lum); // dark coats still have form
        } else { float mot = texture(uStrand, vP * 3.1).b, wart = texture(uStrand, vP * 2.2).r; fc *= mix(.92 + .3 * mot, 1., vMask.r * .85); float sp = smoothstep(.57, .6, mot) * (1. - vMask.r) * (1. - .6 * vMask.a); fc = mix(fc, fc * vec3(.5, .56, .5), sp * .5); fc = mix(fc, fc * 1.35, smoothstep(.5, .56, mot) * (1. - sp) * (1. - vMask.r) * .35); fc = mix(fc, fc * vec3(1.12, 1.05, .8), texture(uStrand, vP * 1.3).a * .7 * (1. - vMask.r)); fc *= .94 + .16 * smoothstep(.5, .9, wart); }
        if (uBrow.z > .01 && vMask.a > .5 && vP.z > 0.) { // two soft strokes over the eyes that come up only with feeling
          float R = uEyeP.w; vec2 q = vec2(abs(vP.x) - uEyeP.x * 1.02, vP.y - uEyeP.y - R * (1.36 + .7 * (uBrow.x + uBrowP.x * sign(vP.x)))); q.y += uBrow.y * q.x + q.x * q.x * 2.6 / R * .3;
          float s = smoothstep(1.3, .5, length(q / vec2(R * .62, R * .3 * uBrowP.y)) + (st.g - .5) * .2 + (st.b - .5) * .15) * min(1., uBrow.z * 1.45);
          fc = mix(fc, uBrow.w > .5 ? vec3(.8, .72, .6) : dot(fc, vec3(.3, .6, .1)) < .09 ? fc * 1.6 + .015 : fc * mix(vec3(.36, .33, .33), vec3(.42, .27, .19), smoothstep(.12, .45, 1. - fc.b / max(fc.r, .01))), s * (uBrow.w < -1.5 ? 0. : uBrow.w < -.5 ? .38 : .88)); }
        if (vMask.a > .5 && vP.z > 0.) { vec2 bq = (vec2(abs(vP.x), vP.y) - uCheek.xy - vec2(uEyeP.w * .62, -uEyeP.w * .02)) / vec2(uEyeP.w * .95, uEyeP.w * .62) / (1. - .22 * uSkin); float bl = uBlush * (1. + .5 * uSkin) * smoothstep(.02, .16, dot(fc, vec3(.3, .6, .1))) * mix(smoothstep(1.25, .1, length(bq)), smoothstep(1.15, .3, length(bq)), uSkin); fc = mix(fc, vec3(dot(fc, vec3(.3, .6, .1))) * mix(vec3(1.55, .72, .66), vec3(.9, .4, .42), uSkin) + vec3(.1, .012, .02) + uSkin * vec3(.4, .1, .14), min(.82, bl * (1. + .6 * uSkin))); }
        if (uToe.z > 0. && vMask.a < .3 && vP.z > -.1) { // the grooves between the toes, soft and drawn to a point up the paw
          float u = (abs(vP.x) - uToe.x) / uToe.z, v = abs(abs(vP.y - uToe.y) / uToe.z - 1. - .12 * max(u, 0.)) + (st.g - .5) * .14;
          fc *= mix(vec3(1.), vec3(.4, .31, .3), .72 * smoothstep(.0, .9, u) * smoothstep(mix(.16, .44, smoothstep(0., 1.4, u)), .02, v)); }
        fc *= mix(vec3(1.), vec3(.42, .36, .36), smoothstep(.1, .95, vPress)); // the shade under what is worn
        diffuseColor.rgb = fc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(.84, .7, vH), uSkin > .5 ? .56 : .3, max(uSkin * .85, uWet * .8));')
      .replace('#include <normal_fragment_maps>', /* glsl */`
        #ifdef LOCKS
          normal = normalize(vNormal);
        #endif
        vec3 geoN = normal;
        if (uSkin > .5) { vec3 g = vec3(texture(uStrand, vP * 2.2).r, texture(uStrand, vP * 6.).ba) - .45; normal = normalize(normal + g * .16); }
        if (uSkin < .5) { vec3 j = (vec3(st.g, st.b, fract(st.g * 7.3)) - .5); vec3 lk = vec3(texture(uStrand, lp + vec3(.15, .13, .13)).r, texture(uStrand, lp + vec3(.13, .15, .13)).r, texture(uStrand, lp + vec3(.13, .13, .15)).r) - lock;
          normal = normalize(normal + j * .14 - (viewMatrix * vec4(lk, 0.)).xyz * (.2 + .3 * far) * smoothstep(.006, .02, vLen) + (viewMatrix * vec4(uSunDirW, 0.)).xyz * .28); }`)
      .replace('#include <opaque_fragment>', /* glsl */`
        { float nv = saturate(dot(geoN, normalize(vViewPosition))); float rim = 1.35 * pow(1. - nv, 2.4) * (.35 + .65 * vH);
          float back = pow(saturate(dot(-normalize(vViewPosition), (viewMatrix * vec4(uSunDirW, 0.)).xyz) * .5 + .5), 2.);
          vec3 amb = reflectedLight.indirectDiffuse / max(diffuseColor.rgb, vec3(.02)); vec3 key = vec3(0.);
          { float green = .8 * max(0., amb.g - max(amb.r, amb.b)); amb.g -= green; outgoingLight.g -= green * diffuseColor.g; vec3 am0 = amb; amb = mix(vec3(dot(amb, vec3(.34, .46, .2))) * vec3(1.04, 1., .95), amb, .4); outgoingLight += (amb - am0) * diffuseColor.rgb; } // light off the grass, but not enough to look like a stain on pale fur
          #if NUM_SUN_LIGHTS > 0
            key = sunLights[0].color * .2;
          #elif NUM_DIR_LIGHTS > 0
            key = directionalLights[0].color * .2;
          #endif
          float k = uSkin > .5 ? .35 : 1., lum0 = dot(diffuseColor.rgb, vec3(.3, .6, .1)); // dark coats keep more of the sky's light, so arms and legs show
          // light that has bounced between hairs comes back stronger and more saturated than off a flat wall
          vec3 multi = diffuseColor.rgb * mix(vec3(dot(diffuseColor.rgb, vec3(.33))), diffuseColor.rgb, 1.2); outgoingLight += max(multi, 0.) * amb * .85 * k + diffuseColor.rgb * (amb * mix(1.15, .7, smoothstep(.04, .3, lum0)) + key * mix(.16, .05, smoothstep(.2, .6, lum0))) * k;
          { // a face with the sun behind it still has to be seen: whatever is darker than about half of full daylight is lifted toward it, softly, most where the surface turns to you
            const vec3 Y = vec3(.3, .6, .1); float E = dot(outgoingLight, Y) / max(dot(diffuseColor.rgb, Y), .012); vec3 want = (amb * 2.5 + key * .42) * vec3(1.06, 1., .92); float w = dot(want, Y); outgoingLight += diffuseColor.rgb * want / max(w, .001) * max(0., w - E) * (.4 + .5 * nv); }
          vec3 rimC = (diffuseColor.rgb * 1.05 + .09 * uSkin + .015) * rim * k * (1. - .82 * smoothstep(.16, .5, dot(diffuseColor.rgb, vec3(.3, .6, .1)))) /* pale hair needs no bright edge, it burns out */ * (amb * 1.5 + key * vec3(1.08, .96, .8) * back * mix(.2, .62, back));
          if (uSkin < .5) { // on hair the edge glow keeps the hair's own colour, and a lone far-off strand never outshines the coat behind it
            float body = max(dot(outgoingLight, vec3(.3, .6, .1)), .001), lit = dot(rimC, vec3(.3, .6, .1)), cap = body * mix(.8, .25, far) * (1. + 2.4 * back * back); rimC *= min(1., cap / max(lit, .001)); }
          outgoingLight += rimC;
          if (uSkin < .5) { float l = dot(outgoingLight, vec3(.3, .6, .1)), sat = 1. - outgoingLight.b / max(outgoingLight.r, .001); outgoingLight *= mix(vec3(1.), vec3(.92, 1.13, 1.05), smoothstep(.7, 1., sat) * smoothstep(.2, .6, l)); } // low sun on red hair goes to honey, not to neon
          outgoingLight = mix(outgoingLight, mix(vec3(dot(outgoingLight, vec3(.3, .6, .1))), outgoingLight, .86) * .66, uIndoor);
          { float n = uNight * (1. - uIndoor), l = dot(outgoingLight, vec3(.3, .6, .1)); outgoingLight = mix(outgoingLight, mix(vec3(l) * vec3(.95, 1., 1.15), outgoingLight, .93) * mix(.74, .55, smoothstep(.12, .5, l)), n); } } // at night a coat sinks with the grass round it, bright hair most
        #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'critter-fur69-' + shells + locks
  return m
}
