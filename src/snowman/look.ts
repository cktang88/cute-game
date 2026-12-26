/** Snow that has been pressed: the ground's own colours and light (terrain.ts, SNOW_LIGHT), with crumbs that stand off, blue where it is hollow, and new snow lying on top. */
import * as THREE from 'three'
const HELP = /* glsl */`
float smH(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float smN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(smH(i), smH(i + vec3(1,0,0)), f.x), mix(smH(i + vec3(0,1,0)), smH(i + vec3(1,1,0)), f.x), f.y), mix(mix(smH(i + vec3(0,0,1)), smH(i + vec3(1,0,1)), f.x), mix(smH(i + vec3(0,1,1)), smH(i + vec3(1,1,1)), f.x), f.y), f.z); }
/** Metres the crumbs stand off. */
float smGrain(vec3 p, float px, float lie){ float a = 1. - smoothstep(.0015, .006, px), b = 1. - smoothstep(.006, .022, px), c = 1. - smoothstep(.02, .07, px), k = smN(p * 27. + 5.); return (smN(p * 260.) * .0011 * a + smN(p * 96.) * .0022 * b + k * .0034 * c) * (1. - .75 * lie); }
`
export function snowMaterial() {
  const u = { /** 0..1 new snow on what faces up */ uCap: { value: 0 }, /** 0..1 melted and frozen again: smoother, glassier */ uOld: { value: 0 } }, m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 0 }); m.name = 'rolled snow'; m.userData.u = u
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = 'attribute vec2 aSnow; varying vec2 vSn; varying vec3 vSp, vSw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSn = aSnow; vSp = position; vSw = (modelMatrix * vec4(position, 1.)).xyz;')
    s.fragmentShader = `uniform float uCap, uOld; varying vec2 vSn; varying vec3 vSp, vSw; float smR, smLie;\n${HELP}` + s.fragmentShader
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
{ float px = length(fwidth(vSp)), big = smN(vSp * 6.), mid = smN(vSp * 21.), fine = smN(vSp * 120.); vec3 up = inverseTransformDirection(normalize(vNormal), viewMatrix);
  smLie = uCap * smoothstep(.30, .72, up.y + (mid - .5) * .35 + (big - .5) * .2);
  vec3 lay = mix(vec3(.52, .60, .73), vec3(.66, .71, .78), smoothstep(.25, .75, smN(vSp * 9.) * .6 + smN(vSp * 31.) * .4)); // as in world/snowstuff.ts
  vec3 c = mix(lay, vec3(.68, .735, .81), .55) * (.95 + .06 * mid + .05 * (fine - .5) * (1. - smoothstep(.004, .02, px)));
  float in_ = 1. - vSn.x; c = mix(c, c * vec3(.74, .85, 1.02), clamp(in_ * .8, 0., .6) * (1. - smLie)); // light that has gone a long way through it comes out blue
  c *= mix(1., .95 + .07 * smoothstep(.35, .7, big), 1. - smLie); c = mix(c, vec3(.70, .80, .94), uOld * .30 * (1. - smLie));
  float bit = smH(floor(vSp * 150.)); c = mix(c, vec3(.20, .17, .13), step(.9980, bit) * (1. - smoothstep(.002, .01, px)) * (1. - smLie) * .8); // what lay about came up with it
  c = mix(c, vec3(.83, .87, .94), smLie); c = mix(lay * .97, c, smoothstep(.0, .24, vSn.y + (big - .5) * .10)); // trodden at the foot, and so of the ground's own grey
  { float edge = vSn.y - .004 - .030 * smN(vSp * 85.) - .02 * mid; if (edge < 0. && px < .03) discard; } // it ends in crumbs, not in a line
  c = mix(c, c * vec3(.80, .82, .84), uOld * smoothstep(.52, .75, big) * .9); diffuseColor.rgb = c; smR = mix(.80, .62, smLie) - .25 * uOld; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = smR;')
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); float px = length(fwidth(vSp)); if (px < .07) { float h0 = smGrain(vSp, px, max(smLie, uOld * .7)), hx = smGrain(vSp + dFdx(vSp), px, max(smLie, uOld * .7)) - h0, hy = smGrain(vSp + dFdy(vSp), px, max(smLie, uOld * .7)) - h0; vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); vec3 gr = sign(dt) * (hx * r1 + hy * r2); float l = length(gr), lim = abs(dt) * .8; if (l > lim) gr *= lim / l; normal = normalize(abs(dt) * normal - gr); } }`)
      .replace('#include <aomap_fragment>', /* glsl */`{ vec3 L = uAtmos[0].xyz, V = normalize(cameraPosition - vSw), Nw_ = inverseTransformDirection(normal, viewMatrix); float day = 1. - uAtmos[4].w, D = distance(cameraPosition, vSw), nl = dot(Nw_, L), lit = dot(reflectedLight.directDiffuse, vec3(.333)) / max(dot(diffuseColor.rgb, vec3(.333)), .01);
  vec3 k = mix(vec3(.56, .64, .96), vec3(1., .965, .90), smoothstep(.15, .66, nl)) * mix(.42, 1.10, smoothstep(-.10, 1.05, nl)); reflectedLight.directDiffuse *= mix(vec3(1.), k, day) * mix(1., vSn.x, .35);
  vec3 I = reflectedLight.indirectDiffuse; float g = dot(I, vec3(.2126, .7152, .0722)); I = mix(I, g * mix(vec3(.98, 1., 1.10), vec3(.79, .92, 1.50), day), .82 * (1. - min(uAtmos[24].z, .9))) * (1.10 + .14 * Nw_.y); reflectedLight.indirectDiffuse = I * mix(.55, 1., vSn.x); reflectedLight.indirectSpecular *= vSn.x;
  vec3 q = vSp * 170., f = fract(q) - .5, i = floor(q); float r = smH(i), a = smH(i + 9.), b = smH(i + 23.); vec3 n = normalize(Nw_ + (vec3(r, a, b) - .5) * 1.5); reflectedLight.directSpecular += step(.55, r) * smoothstep(.45, .1, length(f)) * smoothstep(.02, .2, vSn.y) * smoothstep(.95, .995, dot(n, normalize(V + L))) * smoothstep(9., 3., D) * (.2 + 1.9 * lit) * vec3(1., .97, .92) * 2.2; }`)
  }; m.customProgramCacheKey = () => 'rolled snow'; return m
}
