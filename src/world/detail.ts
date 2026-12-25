/** Close-up surface textures, painted once on the GPU into a mip-mapped texture array. rg = normal xy, b = height, a = tone. */
import * as THREE from 'three'
import { NOISE_GLSL, draw, pass, rt } from './gpu.ts'
export const LAYER = { turf: 0, soil: 1, rock: 2, shore: 3, litter: 4, water: 5 }
const frag = `uniform int uL; ${NOISE_GLSL}
float stones(vec2 p, float per, float rough, out float tone){ vec4 w = wor(p, per); float e = w.y - w.x; tone = h21(w.zw + 3.); float keep = step(rough, h21(w.zw + 17.)); return keep * smoothstep(.02, .42, e) * (.5 + .5 * tone); }
// loose strands, one or none per cell but free to lie across its neighbours, so no grid shows
float strands(vec2 u, float per, float seed, float len, float wid, out float tone){ vec2 p = u * per, ip = floor(p), fp = fract(p); float best = 0.; tone = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = vec2(x, y), c = mod(ip + g, per), o = h22(c + seed), q = fp - g - o; float r = h21(c + seed + 50.), an = r * 6.2831853; q = mat2(cos(an), -sin(an), sin(an), cos(an)) * q; q.y += (o.x - .5) * .16 * q.x * q.x / len;
    float l = len * (.5 + .5 * o.y), v = smoothstep(wid * 2., wid * .4, abs(q.y)) * smoothstep(l, l * .8, abs(q.x)) * (.6 + .4 * fract(r * 17.)); if (v > best){ best = v; tone = fract(r * 31.); } } return best; }
vec2 S(vec2 u){ // x height, y tone
  // turf and forest floor hold nothing larger than a few centimetres: broad variation comes from world noise in the terrain shader, which never repeats
  if (uL == 0){ // under grass: plain mottled crumbs, no blade or leaf. The real ones are flora's
    vec4 a = wor(u * 38., 38.), b = wor(u * 83., 83.); float ca = h21(a.zw + 5.), cb = h21(b.zw + 8.), n = vfbm(u * 44., 44., 4);
    float h = .12 + n * .42 + smoothstep(.6, .1, a.x) * .26 * ca + smoothstep(.6, .1, b.x) * .16 * cb; return vec2(h, .25 + n * .3 + .25 * ca); }
  if (uL == 1){ // worn dirt with pebbles pressed into it
    float t1, t2, t3; float b = vfbm(u * 8., 8., 5), s = stones(u * 13., 13., .86, t1), m = stones(u * 30. , 30., .74, t2), g = stones(u * 60., 60., .3, t3);
    float h = b * .34 + g * .1; float tn = .3 + b * .35; h = max(h, m * .55); tn = mix(tn, .45 + .4 * t2, smoothstep(.25, .4, m)); h = max(h, s * .95); tn = mix(tn, .5 + .5 * t1, smoothstep(.22, .38, s)); return vec2(h, tn); }
  if (uL == 2){ // rock: chiselled planes at three sizes, cracked where they meet
    vec2 w = vec2(vfbm(u * 5., 5., 3), vfbm(u * 5. + 2.3, 5., 3)) - .5; float h = 0., tn = 0., cr = 1.; 
    for (int i = 0; i < 3; i++){ float f = i == 0 ? 4. : i == 1 ? 9. : 21., am = i == 0 ? .80 : i == 1 ? .13 : .07; vec2 q = u * f + w * (i == 0 ? .32 : .4), ip = floor(q), fp = fract(q); float a = 9., b = 9.; vec2 id, off;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = vec2(x, y), c = mod(ip + g, f), o = h22(c + float(i) * 57.); vec2 r = g + o - fp; r.x *= i == 1 ? 1.5 : .58; float d = length(r); if (d < a){ b = a; a = d; id = c; off = r; } else if (d < b) b = d; }
      vec2 t = h22(id + 31.) - .5; h += am * (h21(id + 5.) * .7 + dot(off, t) * 1.25 + .15); tn += am * h21(id + 11.); cr *= mix(1., smoothstep(0., .07, b - a), i == 0 ? .75 : 0.); }
    float n = vfbm(u * 24., 24., 4); return vec2((h * .85 + n * .12) * (.62 + .38 * cr), tn * .65 + n * .35); }
  if (uL == 3){ // shore: raked sand, scattered shingle
    float t1, t2; vec2 w = vec2(vfbm(u * 4., 4., 3), vfbm(u * 4. + 1.7, 4., 3)); float r = sin((u.y * 14. + w.x * 2.2) * 6.2831853) * .5 + .5, gr = vn(u * 200., 200.);
    float s = stones(u * 14., 14., .72, t1), m = stones(u * 34., 34., .66, t2); float h = r * .16 + gr * .07 + w.y * .18, tn = .35 + .2 * gr + .15 * w.y; h = max(h, m * .5); tn = mix(tn, .4 + .6 * t2, smoothstep(.2, .3, m)); h = max(h, s * .8); tn = mix(tn, .3 + .7 * t1, smoothstep(.2, .3, s)); return vec2(h, tn); }
  if (uL == 4){ // forest floor: crumbly soil, needles, a few twigs
    float t1, t2, t3; vec4 a = wor(u * 34., 34.), b = wor(u * 71., 71.); float ca = h21(a.zw + 5.), cb = h21(b.zw + 8.);
    float h = vfbm(u * 40., 40., 3) * .3 + smoothstep(.55, .1, a.x) * .42 * ca + smoothstep(.55, .1, b.x) * .24 * cb, tn = .16 + .2 * ca * smoothstep(.6, .2, a.x) + .14 * cb;
    float n1 = strands(u, 17., 21., .72, .018, t1) * step(.45, t1), n2 = strands(u, 29., 33., .8, .024, t2) * step(.5, t2), tw = strands(u, 7., 45., .6, .03, t3) * step(.72, t3);
    if (n1 > .1){ h = max(h, .42 + .22 * n1); tn = mix(tn, .5 + .35 * t1, n1); } if (n2 > .1){ h = max(h, .36 + .2 * n2); tn = mix(tn, .42 + .3 * t2, n2); } if (tw > .1){ h = max(h, .5 + .4 * tw); tn = mix(tn, .38, tw); }
    return vec2(h, tn); }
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
