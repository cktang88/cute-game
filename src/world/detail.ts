/** Close-up surface textures, painted once on the GPU into a mip-mapped texture array. rg = normal xy, b = height, a = tone. */
import * as THREE from 'three'
import { NOISE_GLSL, draw, pass, rt } from './gpu.ts'
export const LAYER = { turf: 0, soil: 1, rock: 2, shore: 3, litter: 4, water: 5 }
const frag = `uniform int uL; ${NOISE_GLSL}
float stones(vec2 p, float per, float rough, out float tone){ vec4 w = wor(p, per); float e = w.y - w.x; tone = h21(w.zw + 3.); float keep = step(rough, h21(w.zw + 17.)); return keep * smoothstep(.02, .42, e) * (.5 + .5 * tone); }
vec2 S(vec2 u){ // x height, y tone
  if (uL == 0){ // turf: thousands of short combed strokes over soft tufts
    float h = 0., tn = 0.; vec2 w = vec2(vfbm(u * 6., 6., 3), vfbm(u * 6. + 3.7, 6., 3)) - .5;
    for (int i = 0; i < 5; i++){ float f = 22. + 6. * float(i); vec2 q = u * f + float(i) * 3.3 + w * 3., id = floor(q); float ang = (h21(mod(id, f) + float(i) * 13.) - .5) * 1.7; vec2 c = fract(q) - .5; c = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * c;
      float b = smoothstep(.17, .02, abs(c.x) * (1.2 + 1.4 * (c.y + .5))) * smoothstep(.5, .3, abs(c.y)) * (.55 + .45 * (c.y + .5)); if (b > h){ h = b; tn = h21(mod(id, f) + 40.); } }
    float tuft = vfbm(u * 10., 10., 4); return vec2(h * .62 + tuft * .5, mix(tuft, tn, h * .6)); }
  if (uL == 1){ // worn dirt with pebbles pressed into it
    float t1, t2, t3; float b = vfbm(u * 8., 8., 5), s = stones(u * 13., 13., .86, t1), m = stones(u * 30. , 30., .74, t2), g = stones(u * 60., 60., .3, t3);
    float h = b * .34 + g * .1; float tn = .3 + b * .35; h = max(h, m * .55); tn = mix(tn, .45 + .4 * t2, smoothstep(.25, .4, m)); h = max(h, s * .95); tn = mix(tn, .5 + .5 * t1, smoothstep(.22, .38, s)); return vec2(h, tn); }
  if (uL == 2){ // rock: chiselled planes at three sizes, cracked where they meet
    vec2 w = vec2(vfbm(u * 5., 5., 3), vfbm(u * 5. + 2.3, 5., 3)) - .5; float h = 0., tn = 0., cr = 1.; 
    for (int i = 0; i < 3; i++){ float f = i == 0 ? 4. : i == 1 ? 9. : 21., am = i == 0 ? .78 : i == 1 ? .17 : .10; vec2 q = u * f + w * (i == 0 ? .32 : .4), ip = floor(q), fp = fract(q); float a = 9., b = 9.; vec2 id, off;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = vec2(x, y), c = mod(ip + g, f), o = h22(c + float(i) * 57.); vec2 r = g + o - fp; r.x *= i == 1 ? 1.5 : .58; float d = length(r); if (d < a){ b = a; a = d; id = c; off = r; } else if (d < b) b = d; }
      vec2 t = h22(id + 31.) - .5; h += am * (h21(id + 5.) * .7 + dot(off, t) * 1.25 + .15); tn += am * h21(id + 11.); cr *= mix(1., smoothstep(0., .07, b - a), i == 0 ? .75 : .12); }
    float n = vfbm(u * 24., 24., 4); return vec2((h * .85 + n * .12) * (.62 + .38 * cr), tn * .65 + n * .35); }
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
void main(){ o = vec4(S(vUv), 0., 1.); }`
// normals come from the painted heights, so each surface is worked out once and not three times
const normFrag = `uniform sampler2D uH; uniform int uL; uniform float uPx; void main(){ ivec2 i = ivec2(gl_FragCoord.xy); int n = textureSize(uH, 0).x; vec2 s = texelFetch(uH, i, 0).xy; float k = uL == 5 ? .035 : uL == 2 ? .03 : .018;
  float hx = texelFetch(uH, ivec2((i.x + 1) % n, i.y), 0).x, hy = texelFetch(uH, ivec2(i.x, (i.y + 1) % n), 0).x; vec2 g = (s.x - vec2(hx, hy)) / uPx * k; g /= sqrt(1. + dot(g, g)); o = vec4(g * .5 + .5, clamp(s, 0., 1.)); }`
let tex: THREE.Texture
export function detailTexture(r?: THREE.WebGLRenderer, n = 1024) {
  if (tex) return tex
  const t = new THREE.WebGLArrayRenderTarget(n, n, 6, { depthBuffer: false, generateMipmaps: true }); tex = t.texture
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.anisotropy = 8
  const uL = { value: 0 }, h = rt(n, n, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), m = pass(frag, { uL }), nm = pass(normFrag, { uL, uH: { value: h.texture }, uPx: { value: 1 / n } })
  for (let i = 0; i < 6; i++) { uL.value = i; draw(r!, m, h); draw(r!, nm, t as any, i) }
  m.dispose(); nm.dispose(); h.dispose(); return tex
}
