/** Close-up surface textures, painted once on the GPU into a mip-mapped texture array. rg = normal xy, b = height, a = tone. */
import * as THREE from 'three'
import { NOISE_GLSL, draw, pass } from './gpu.ts'
export const LAYER = { turf: 0, soil: 1, rock: 2, shore: 3, litter: 4, water: 5 }
const frag = `uniform int uL; uniform float uPx; ${NOISE_GLSL}
float stones(vec2 p, float per, float rough, out float tone){ vec4 w = wor(p, per); float e = w.y - w.x; tone = h21(w.zw + 3.); float keep = step(rough, h21(w.zw + 17.)); return keep * smoothstep(.02, .42, e) * (.5 + .5 * tone); }
vec2 S(vec2 u){ // x height, y tone
  if (uL == 0){ // turf: thousands of short combed strokes over soft tufts
    float h = 0., tn = 0.; vec2 w = vec2(vfbm(u * 6., 6., 3), vfbm(u * 6. + 3.7, 6., 3)) - .5;
    for (int i = 0; i < 5; i++){ float f = 22. + 6. * float(i); vec2 q = u * f + float(i) * 3.3 + w * 3., id = floor(q); float ang = (h21(mod(id, f) + float(i) * 13.) - .5) * 1.7; vec2 c = fract(q) - .5; c = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * c;
      float b = smoothstep(.17, .02, abs(c.x) * (1.2 + 1.4 * (c.y + .5))) * smoothstep(.5, .3, abs(c.y)) * (.55 + .45 * (c.y + .5)); if (b > h){ h = b; tn = h21(mod(id, f) + 40.); } }
    float tuft = vfbm(u * 10., 10., 4); return vec2(h * .62 + tuft * .5, mix(tuft, tn, h * .6)); }
  if (uL == 1){ // worn dirt with pebbles pressed into it
    float t1, t2, t3; float b = vfbm(u * 8., 8., 5), s = stones(u * 11., 11., .52, t1), m = stones(u * 27. , 27., .45, t2), g = stones(u * 60., 60., .3, t3);
    float h = b * .34 + g * .1; float tn = .3 + b * .35; h = max(h, m * .55); tn = mix(tn, .45 + .4 * t2, smoothstep(.25, .4, m)); h = max(h, s * .95); tn = mix(tn, .5 + .5 * t1, smoothstep(.22, .38, s)); return vec2(h, tn); }
  if (uL == 2){ // rock: bedded, chipped, cracked
    vec2 w = vec2(vfbm(u * 5., 5., 4), vfbm(u * 5. + 2.3, 5., 4)) - .5; vec4 c = wor(u * vec2(4., 7.) + w * 1.6, 28.);
    vec2 q = u + w * .12; vec4 a = wor(q * 5., 5.), d = wor(q * 13., 13.); float cr = smoothstep(0., .10, a.y - a.x), cr2 = smoothstep(0., .12, d.y - d.x);
    float bed = vn(vec2(u.x * 2. + w.x, u.y * 18. + w.y * 5.), 18.); float n = vfbm(u * 14., 14., 5), facet = h21(a.zw + 5.) * .5 + h21(d.zw) * .3;
    float h = facet * .5 + n * .35 + bed * .25; h *= .55 + .45 * cr; h *= .8 + .2 * cr2; return vec2(h, n * .5 + bed * .3 + facet * .3); }
  if (uL == 3){ // shore: raked sand, scattered shingle
    float t1, t2; vec2 w = vec2(vfbm(u * 4., 4., 3), vfbm(u * 4. + 1.7, 4., 3)); float r = sin((u.y * 14. + w.x * 2.2) * 6.2831853) * .5 + .5, gr = vn(u * 200., 200.);
    float s = stones(u * 14., 14., .72, t1), m = stones(u * 34., 34., .66, t2); float h = r * .16 + gr * .07 + w.y * .18, tn = .35 + .2 * gr + .15 * w.y; h = max(h, m * .5); tn = mix(tn, .4 + .6 * t2, smoothstep(.2, .3, m)); h = max(h, s * .8); tn = mix(tn, .3 + .7 * t1, smoothstep(.2, .3, s)); return vec2(h, tn); }
  if (uL == 4){ // forest floor: overlapping leaves, twigs, moss
    float h = vfbm(u * 9., 9., 4) * .4, tn = .25; for (int i = 0; i < 4; i++){ float f = 15. + 5. * float(i); vec2 q = u * f + float(i) * 5.1, id = floor(q), o = h22(mod(id, f) + float(i) * 7.); float an = o.x * 6.28; vec2 c = fract(q) - .5 - (o - .5) * .3; c = mat2(cos(an), -sin(an), sin(an), cos(an)) * c;
      float l = 1. - length(c * vec2(1., 2.1 + 1.6 * abs(c.x))) / .38; if (l > 0. && o.y > .3){ float v = .45 + .12 * float(i) + .25 * l - .18 * smoothstep(.03, 0., abs(c.y)); if (v > h){ h = v; tn = .35 + .65 * h21(mod(id, f) + 31.); } } } return vec2(h, tn); }
  // water: x = wavelets, y = caustic web
  vec2 w = vec2(vn(u * 6., 6.), vn(u * 6. + 2.5, 6.)) - .5; vec4 a = wor(u * 7. + w * 1.1, 7.); float web = pow(1. - smoothstep(0., .34, a.y - a.x), 2.2);
  return vec2(vfbm(u * 5. + w * .7, 5., 5), web);
}
void main(){ vec2 s = S(vUv); float e = uPx, k = uL == 5 ? .035 : uL == 2 ? .03 : .018; float hx = S(vUv + vec2(e, 0.)).x, hy = S(vUv + vec2(0., e)).x;
  vec2 n = (s.x - vec2(hx, hy)) / e * k; n /= sqrt(1. + dot(n, n)); o = vec4(n * .5 + .5, clamp(s, 0., 1.)); }`
let tex: THREE.Texture
export function detailTexture(r?: THREE.WebGLRenderer, n = 1024) {
  if (tex) return tex
  const t = new THREE.WebGLArrayRenderTarget(n, n, 6, { depthBuffer: false, generateMipmaps: true }); tex = t.texture
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.anisotropy = 8
  const m = pass(frag, { uL: { value: 0 }, uPx: { value: 1 / n } })
  for (let i = 0; i < 6; i++) { m.uniforms.uL.value = i; draw(r!, m, t as any, i) }
  m.dispose(); return tex
}
