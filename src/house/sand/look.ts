/** What pressed sand looks like: grain that stands off the surface, bands of the scoops it came in, dark where it is damp and pale where the wind has been. */
import * as THREE from 'three'
export interface Stuff { /** colours when wet, damp and dry */ wet: string; damp: string; dry: string; /** how much single grains flash */ glint: number }
export const SAND: Stuff = { wet: 'vec3(.215, .180, .135)', damp: 'vec3(.355, .290, .205)', dry: 'vec3(.640, .550, .405)', glint: 0.35 }
export function sandMaterial(k: Stuff = SAND) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), u = { /** 0 fresh out of the bucket, 1 after an afternoon */ uDry: { value: 0.35 }, /** height of the sea, from the castle's foot */ uSea: { value: -9 } }
  m.name = 'sand'; m.userData.u = u; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = 'attribute vec2 aSand; varying vec2 vSand; varying vec3 vSp; varying vec3 vSn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSand = aSand; vSp = position; vSn = normal;')
    s.fragmentShader = /* glsl */`uniform float uDry, uSea; varying vec2 vSand; varying vec3 vSp; varying vec3 vSn;
float sh(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float sn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(sh(i), sh(i + vec3(1,0,0)), f.x), mix(sh(i + vec3(0,1,0)), sh(i + vec3(1,1,0)), f.x), f.y), mix(mix(sh(i + vec3(0,0,1)), sh(i + vec3(1,0,1)), f.x), mix(sh(i + vec3(0,1,1)), sh(i + vec3(1,1,1)), f.x), f.y), f.z); }
float sR, sDry;
/** Metres the grains stand out. */
float grain(vec3 p, float px){ float a = 1. - smoothstep(.0012, .0045, px), b = 1. - smoothstep(.005, .018, px), c = 1. - smoothstep(.012, .05, px); return sn(p * 330.) * .0011 * a + sn(p * 118.) * .0019 * b + sn(p * 39.) * .0017 * c; }
` + s.fragmentShader.replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
{ float px = length(fwidth(vSp)), big = sn(vSp * 7.), mid = sn(vSp * 23.), fine = sn(vSp * 210.), band = sin(vSp.y * 78. + big * 4. + mid * 1.2);
  // the wind dries the crown, the edges and what faces up; the foot draws water from below
  sDry = smoothstep(.0, 1., uDry * 1.5 - .42 + smoothstep(.0, .42, vSand.x) * .55 + max(vSn.y, 0.) * .16 + (vSand.y - .8) * .5 + (big - .5) * .5 + (mid - .5) * .24);
  vec3 c = mix(${k.damp}, ${k.dry}, sDry); c = mix(c, ${k.wet}, smoothstep(.05, -.02, vSand.x + (mid - .5) * .05 - uDry * .03) * .75);
  c = mix(c, ${k.wet} * .9, smoothstep(.05, .0, vSp.y - uSea + (mid - .5) * .03));
  c *= .90 + .18 * mid; c *= 1. + .055 * band * (1. - sDry * .5);
  float near = 1. - smoothstep(.0012, .006, px), g1 = sh(floor(vSp * 460.)), g2 = sh(floor(vSp * 460.) + 7.); c *= 1. + near * (g1 - .5) * .36 + (1. - smoothstep(.004, .02, px)) * (fine - .5) * .22; c = mix(c, vec3(.16, .11, .08), near * step(.955, g2) * .6); c = mix(c, vec3(.86, .80, .70), near * step(g2, .06) * .55);
  sR = mix(.72, 1., sDry); sR = mix(sR, .12, near * step(.988, g1) * ${k.glint.toFixed(2)}); diffuseColor.rgb = c * mix(vec3(.62, .52, .45), vec3(1.), smoothstep(.1, .9, vSand.y)); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = sR;')
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); float px = length(fwidth(vSp)); if (px < .05) { float h0 = grain(vSp, px), hx = grain(vSp + dFdx(vSp), px) - h0, hy = grain(vSp + dFdy(vSp), px) - h0; vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); vec3 gr = sign(dt) * (hx * r1 + hy * r2); float l = length(gr), lim = abs(dt) * .75; if (l > lim) gr *= lim / l; normal = normalize(abs(dt) * normal - gr); } }`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vSand.y; reflectedLight.directDiffuse *= mix(1., vSand.y, .3); reflectedLight.indirectSpecular *= vSand.y;')
  }; m.customProgramCacheKey = () => 'sand' + k.wet; return m
}
