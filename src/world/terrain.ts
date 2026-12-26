/** The land: chunked 1/2/4 m LOD mesh on the layout grid, a layered painterly material, and the ranges beyond the rim. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { GRID, HALF, WORLD_SIZE, heightGrid } from './layout.ts'
import { GROUND_GLSL, groundUniforms } from './groundcolor.ts'
import { normalTexture } from './fields.ts'
import { ATMOS_GLSL } from './atmos.ts'
import { detailTexture } from './detail.ts'
import { buildBackdrop, farUniforms } from './backdrop.ts'
import { shadowProxy } from './sun.ts'
import { Many, type Piece } from '../core/many.ts'
import { CONTACT_GLSL, contactUniforms, OUTER_GLSL, outerUniforms } from './contact.ts'
import { TRAMPLE_GLSL, trampleUniforms } from './trample.ts'
import { PRINT_GLSL, printUniforms } from './prints.ts'
import { HOLE_GLSL, holeUniforms } from './hole.ts'
import { createBars } from './wide/bars.ts'
import { createGuards } from './wide/guard.ts'
import { createOldWood } from './wide/oldwood.ts'
import { createRootGate } from './wide/rootgate.ts'
import { createWhiteHare } from './wide/whitehare.ts'
import { createHamlet } from './wide/hamlet.ts'
import { bakeLie, LIE_GLSL, lieUniforms } from './snowlie.ts'
import { createSnowCross } from './wide/snowcross.ts'
import { createDowns } from './wide/downs.ts'
import { GIANT_GLSL, giantUniforms, setupGiant } from './wide/giant.ts'
import { ghosts, growForest } from './gorge.ts'
import { landAt, WIDE, WIDE_SIZE, WIDE_HALF } from './lands.ts'
import { STEP, streamPaint, WGRID, wideGrid } from './wide/ground.ts'
import { wideColour, wideNormals } from './wide/look.ts'
import { createDrift } from './wide/drift.ts'
import { createChalk } from './wide/chalk.ts'
import { chalkNear, landHere, sandAt } from './wide/soil.ts'
import { SKY_GLSL, skyUniforms } from './sky.ts'
import { uTide } from './wide/sea.ts'

const CH = 64
export const detailUniform = { value: null as THREE.Texture | null }

const COLOR = /* glsl */`
uniform sampler2D uNrm; uniform sampler2DArray uDetail; uniform float uTime; uniform sampler2D uFarMap;
varying vec3 vW; varying vec3 vWN;
${GROUND_GLSL}
${CONTACT_GLSL}
float tHash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float tN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(tHash(i), tHash(i+vec2(1,0)), f.x), mix(tHash(i+vec2(0,1)), tHash(i+vec2(1,1)), f.x), f.y); }
// short straight strokes lying every way, one to a cell: fallen needles
float needles(vec2 p){ vec2 i = floor(p), f = fract(p) - .5; float a = tHash(i) * 3.1416, b = tHash(i + 37.); vec2 t = vec2(cos(a), sin(a)); f -= (vec2(b, tHash(i + 71.)) - .5) * .3; vec2 q = vec2(dot(f, t), dot(f, vec2(-t.y, t.x))); return smoothstep(.055, .025, abs(q.y)) * smoothstep(.42, .36, abs(q.x)) * (.45 + .55 * b); }
float tF(vec2 p){ return tN(p) * .55 + tN(p * 2.1 + 3.) * .28 + tN(p * 4.3 + 9.) * .17; }
// two offset, turned copies blended by slow noise: the tile never shows
vec4 det(vec2 uv, float l, vec2 dx, vec2 dy){
  float k = tN(uv * .37 + l * 7.) * 6., i = floor(k), f = smoothstep(.25, .75, fract(k));
  vec2 oa = sin(vec2(3., 7.) * (i + 0.)) * 9.7, ob = sin(vec2(3., 7.) * (i + 1.)) * 9.7;
  return mix(textureGrad(uDetail, vec3(uv + oa, l), dx, dy), textureGrad(uDetail, vec3(uv + ob, l), dx, dy), f);
}
// the same for rock, but the higher surface wins: a cross-fade would show two sets of cracks through each other
vec4 detR(vec2 uv, vec2 dx, vec2 dy){
  float k = tN(uv * .37 + 14.) * 6., i = floor(k), f = fract(k);
  vec4 a = textureGrad(uDetail, vec3(uv + sin(vec2(3., 7.) * i) * 9.7, RL), dx, dy), b = textureGrad(uDetail, vec3(uv + sin(vec2(3., 7.) * (i + 1.)) * 9.7, RL), dx, dy);
  return mix(a, b, smoothstep(.46, .54, f + (b.z - a.z) * .6 * (1. - abs(f * 2. - 1.))));
}
vec3 h33(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
// the big planes a cliff breaks into: nearest of eight jittered cells, each with its own tilt. xyz tilt, w distance to the crack
vec4 planes(vec3 p, out float tone){ vec3 i = floor(p - .5), f = p - i; float a = 9., b = 9.; vec3 id = vec3(0.); for (int k = 0; k < 8; k++){ vec3 g = vec3(k & 1, (k >> 1) & 1, k >> 2), r = g + .15 + .7 * h33(i + g) - f; float d = dot(r, r); if (d < a){ b = a; a = d; id = i + g; } else if (d < b) b = d; } vec3 h = h33(id + 71.); tone = h.x; return vec4(h33(id + 19.) * 2. - 1., sqrt(b) - sqrt(a)); }
float seg(vec2 p, vec2 a, vec2 b){ p -= a; b -= a; return length(p - b * clamp(dot(p, b) / dot(b, b), 0., 1.)); }
bool upperBed(vec2 p){ return p.x > 118. && dot(p - vec2(133.2, -125.4), vec2(-.33, .944)) < 0. && min(min(seg(p, vec2(262, -120), vec2(222, -140)), seg(p, vec2(222, -140), vec2(184, -128))), min(seg(p, vec2(184, -128), vec2(156, -134)), seg(p, vec2(156, -134), vec2(132, -122)))) < 11.; }
//WIDEGLSL
vec3 tNrm; float tRough, tAO, tCaus, tFilm = 0., tSnow = 0., tTrod = 0.;
#ifdef WIDE
/** Height of the snow's own skin, metres: broad smooth swells, each octave turned so that no line runs on. */
float snowSkin(vec2 p, float near){ return .85 * tN(mat2(.80, .60, -.60, .80) * p * .105 + 3.) + .26 * tN(mat2(.28, .96, -.96, .28) * p * .27 + 17.) + .05 * tN(mat2(.62, -.78, .78, .62) * p * .83) + .006 * near * tN(p * 7.); }
/** Ripples the wind combs into a slope that faces it, in patches: short crests that bend, end and begin again, steep on the far side. */
vec2 snowRipple(vec2 p){ const vec2 w = vec2(.86, .51); float b = tN(p * .55 + 5.), c = tN(p * 1.3 + 31.), f = dot(p, w) * 4.6 + b * 7. + c * 2.4; return w * (cos(f) + .35 * cos(2. * f + .9)) * smoothstep(.22, .60, tN(p * vec2(.9, 1.1) + 50.)) * .085; }
/** Glitter: single flakes that lie fixed in the world. Each has a tilt of its own and lights up slowly as one passes, so it neither swims nor flickers; far off, fewer and larger ones stand for many. */
float glint(vec2 p, vec3 H, float dist){ float o = log2(max(dist * .0034, .011)), o0 = floor(o), f = o - o0, s = 0.; for (int k = 0; k < 2; k++){ float c = exp2(o0 + float(k)); vec2 q = p / c, i = floor(q); i = mod(i, 4096.); float r = aHash(i + .5); if (r < mix(.50, .62, smoothstep(5., 14., dist))) continue; float r1 = aHash(i + 17.3), r2 = aHash(i + 53.9);
  vec2 d = fract(q) - vec2(.3 + .4 * r1, .3 + .4 * r2); vec3 n = normalize(vec3((r1 - .5) * 1.5, 1., (r2 - .5) * 1.5)); s += smoothstep(.27, .08, length(d)) * smoothstep(.945, .995, dot(n, H)) * (r - .42) * 1.8 * (k == 0 ? 1. - f : f); } return s; }
#endif
void tLayer(inout vec3 c, inout vec2 n, inout float h, vec3 col, vec4 d, float w, float str){ // height-aware blend keeps edges crisp and natural
  float a = smoothstep(.32, .68, w + (d.z - h) * .55 * (1. - abs(w * 2. - 1.)) ); c = mix(c, col, a); n = mix(n, (d.xy * 2. - 1.) * str, a); h = mix(h, d.z, a); }
vec3 terrainAlbedo(){
  vec2 p = vW.xz; float dist = length(cameraPosition - vW); vec4 nt = texture2D(uNrm, p / ${WORLD_SIZE}.0 + .5);
  vec3 N = normalize(vWN);
  #if !defined(BACKDROP) && !defined(PROP)
  { vec2 q = nt.xy * 2. - 1.; vec3 M = vec3(q.x, sqrt(max(.02, 1. - dot(q, q))), q.y); N = normalize(mix(N, M, .75)); }
  #endif
  #ifdef BACKDROP
  { vec4 f = texture2D(uFarMap, p / FARW + .5); vec3 M = normalize(vec3(f.y, 1., f.z)); N = normalize(mix(N, M, ${WIDE ? 'smoothstep(800., 1080., length(p))' : 'smoothstep(340., 620., length(p))'})); }
  #endif
  float slope = 1. - N.y, m1 = tF(p * .045), m2 = tF(p * .31 + 5.), m3 = tN(p * 1.7);
  float near = 1. - smoothstep(24., 75., dist), mid = 1. - smoothstep(60., 220., dist);
  vec2 dx = dFdx(p), dy = dFdy(p); tAO = 1.; tRough = .95; tCaus = 0.;
  #ifdef WIDE
  vec4 g = groundAt(p); float path = nt.z * 12., forest = nt.w, wet = vW.y - vLv.x - (p.y > 300. && vLv.x < .3 ? uTide : 0.);
  g.a = clamp(g.a + ((tF(p * .31 + 5.) - .5) * .9 + (tN(p * 1.7) - .5) * .5 + (tN(p * 6.1) - .5) * .5) * smoothstep(.02, .2, g.a) * smoothstep(.98, .7, g.a), 0., 1.);
  #elif defined(BACKDROP)
  vec4 g = vec4(mix(FARGRASS, m1), 1.); float path = 9., forest = smoothstep(.42, .6, tF(p * .012 + 3.)) , wet = 9.;
  #else
  vec4 g = groundAt(p); float path = nt.z * 12., forest = nt.w, wet = vW.y - (vW.y > 25. && vW.y < 34. && upperBed(p) ? 30. : 0.);
  #endif
  // ---- turf
  vec4 t = det(p * .62, 0., dx * .62, dy * .62);
  float close = 1. - smoothstep(4., 11., dist); if (close > .01){ vec2 u = mat2(.8, .6, -.6, .8) * p * 2.3; vec4 f = textureGrad(uDetail, vec3(u, 0.), dx * 2.3, dy * 2.3); t = mix(t, vec4(t.xy + f.xy - .5, t.z * .55 + f.z * .55, t.w), close); } // grain at your feet
  float stroke = mix(.4, t.z, mid), clump = tF(p * .8 + 21.);
  vec3 col = g.rgb; vec3 tip = col * vec3(1.10, 1.12, .92) + vec3(.015, .02, 0.), low = col * vec3(.50, .66, .74);
  col = mix(low, tip, smoothstep(.12, .85, stroke * .55 + clump * .55 + (m2 - .5) * .35)); col = mix(col, col * vec3(1.12, 1.04, .8), smoothstep(.5, .8, m1) * .5);
  col *= mix(vec3(1.), vec3(1.04, 1.30, .64), uAtmos[7].w * g.a); // moonlit soil keeps to the green of the blades above it
  vec2 n2 = (t.xy * 2. - 1.) * .8 * near + (vec2(m3, m2) - .5) * .22; float h = t.z * .7;
  vec3 ct = vec3(0.);
  #if !defined(BACKDROP) && !defined(PROP) && !defined(WIDE)
  ct = contactAt(p + (vec2(m3, m2) - .5) * .7);
  #endif
  #ifdef WIDE
  ct = contactOut(p + (vec2(m3, m2) - .5) * .7); vec4 trod = dist < 24. ? trampleAt(p) : vec4(0.); float tread = clamp(max(trod.z, trod.w * .8), 0., 1.); vec4 prn = dist < 40. ? printAt(p, (cameraPosition - vW) / max(dist, .01), uAtmos[0].xyz, mix(.06, .165, vLa.w), dist) : vec4(0., 0., 0., 1.);
  #endif
  if (forest > .05 || ct.z > .05){ vec4 d = det(p * .8, 4., dx * .8, dy * .8);
    // soil under trees: dark and damp in the hollows, dry crumbs and needles on the rises, moss coming up through it in soft patches
    float hum = tF(p * .55 + 60.), dry = smoothstep(.36, .66, hum + (m1 - .5) * .5), moss = smoothstep(.50, .64, tF(p * .42 + 90.) * .8 + m3 * .2 + (d.z - .35) * .22);
    vec3 lf = mix(mix(vec3(.082, .058, .040), vec3(.140, .096, .058), dry), mix(vec3(.150, .098, .055), vec3(.300, .205, .115), dry), smoothstep(.15, .72, d.w) * mix(.35, 1., smoothstep(.35, .6, tF(p * 1.1 + 33.)))); lf *= .72 + .7 * smoothstep(.1, .6, d.z);
    lf = mix(lf, mix(vec3(.040, .075, .018), vec3(.135, .195, .045), smoothstep(.1, .55, d.z)) * (.8 + .4 * m1), moss * .85); tRough = mix(.72, .97, max(dry, moss));
    tLayer(col, n2, h, lf, d, max(forest * .8 * smoothstep(.25, .6, m2 + forest * .3), smoothstep(.1, .5, forest) * smoothstep(.25, .8, ct.z) * smoothstep(.1, .5, m2 + ct.z * .35)), 1. * near); }
  float dirt0 = 0.;
  // ---- bare soil where turf gives out, then the path worn through it
  #ifndef BACKDROP
  float pe = path + (m2 - .5) * 1.5 + (m3 - .5) * .5, dirt = 1. - smoothstep(1.15, 2.15, pe);
  #ifdef WIDE
  dirt = 1. - smoothstep(.7 + .15 * vLa.x, 2.7 - 1.05 * vLa.x, mix(pe, path + (m2 - .5) * .35 + (m3 - .5) * .3, vLa.x) + (tN(p * 5.3) - .5) * mix(.9, .4, vLa.x) + (tF(p * .09 + 7.) - .5) * .7 * vLa.x); // sand strays into the grass, grass into the sand
  #endif
  dirt = max(dirt, (1. - smoothstep(0., .5, g.a)) * .72 * step(wet, 60.));
  if (dirt > .01){ vec4 d = det(p * .62, 1., dx * .62, dy * .62);
    #ifdef WIDE
    d = mix(d, vec4(.5, .5, .5, .30 + .40 * tN(p * 31.)), smoothstep(.04, .22, vLb.z)); // no clods and chips where the soil is sand
    #endif
    vec3 dry = mix(vec3(.30, .20, .115), vec3(.46, .345, .21), smoothstep(.2, .8, m1 * .6 + m3 * .4)), peb = mix(vec3(.23, .20, .17), vec3(.44, .38, .30), d.w);
    dry *= mix(vec3(.50, .56, .60), vec3(1.), smoothstep(.6, 2.6, wet + m2)); { vec2 gq = abs(p - vec2(-27.7, 66.2)) - vec2(11.7, 10.7) + (m2 - .5) * 2.; dry = mix(dry, dry * vec3(.42, .36, .34), 1. - smoothstep(-.6, .9, max(gq.x, gq.y))); } // the home garden has been dug and fed for years
    #ifdef WIDE
    dry = mix(dry, dry * vec3(1.30, .84, .52), vLb.y); dry = mix(dry, vec3(.60, .52, .38) * (.7 + .5 * d.w), clamp(vLb.z + vLa.x * .6, 0., 1.)); dry = mix(dry, dry * vec3(.50, .46, .42), clamp(vLa.y + vLa.z * .7 + vLb.x * .5, 0., 1.)); dry = mix(dry, vec3(.43, .335, .235) * (.8 + .4 * d.w), vLa.z * .8); dry = mix(dry, vec3(.72, .77, .84), vLa.w); peb = mix(peb, dry * 1.1, .6);
    #endif
    float rut = exp(-pow((path + (m3 - .5) * .22 - .72) * 4.4, 2.)); float worn = 1. - smoothstep(0., 1.0, path + (m2 - .5)); vec3 s = mix(dry * (.55 + .8 * d.w), peb, smoothstep(.42, .62, d.z)); s = mix(s, s * 1.14 + .02, worn * .6); s = mix(s, col * .8, smoothstep(.62, .8, tF(p * .9 + 40.)) * .6 * smoothstep(.5, 1.6, pe));
    s *= 1. - .34 * rut * mix(.6, 1., m2); s = mix(s, col * .78, smoothstep(.34, .05, path + (m3 - .5) * .5 + (m2 - .5) * .5) * .75); tLayer(col, n2, h, s, d, dirt, 1.5 * near); tRough = mix(tRough, .88, dirt); dirt0 = dirt; }
  #endif
  #ifdef WIDE
  // ---- the floor of the old forest: years of red needles, a root under them here and there, moss in cushions on top
  float oldK = smoothstep(.18, .5, vLa.z) * (1. - smoothstep(.15, .7, g.a + (m2 - .5) * .5)) * (1. - dirt * smoothstep(2.3, 1.3, path + (m2 - .5) * .9)) * step(.5, wet);
  if (oldK > .01){ vec4 d = det(p * .8, 4., dx * .8, dy * .8); float hug = smoothstep(15., 4., dist), nd = 0.; if (hug > .0) nd = max(needles(p * 5.2), max(needles(p * 6.1 + 17.3) * .85, needles(p * 7.4 + 41.7) * .7)); nd = mix(.34, nd, hug);
    vec3 s = mix(vec3(.050, .036, .028), vec3(.098, .068, .048), d.w * .6 + m3 * .4); s = mix(s, vec3(.215, .140, .082), nd * .8); s = mix(s, s * vec3(1.5, 1.42, 1.25) + vec3(.012, .009, .004), smoothstep(.56, .76, tF(p * .23 + 33.) + (m3 - .5) * .3) * .6); s *= .74 + .5 * m1;
    float rt = abs(tF(p * .16 + (m2 - .5) * .16 + 21.) - .5), root = smoothstep(.022, .004, rt) * smoothstep(.45, .6, tF(p * .05 + 4.)); s = mix(s, vec3(.17, .115, .085) * (.7 + .7 * d.w), root * .8);
    float cu = smoothstep(.57, .70, tF(p * .42 + 71.) * .75 + m2 * .35 + root * .12); s = mix(s, mix(vec3(.07, .13, .03), vec3(.21, .30, .075), smoothstep(.3, .8, d.w * .5 + m3 * .5)), cu * .92);
    col = mix(col, s, oldK); n2 = mix(n2, (d.xy * 2. - 1.) * 1.0 * near, oldK); h = mix(h, .4 + .4 * cu, oldK); tRough = mix(tRough, .95, oldK); dirt0 *= 1. - oldK * cu; }
  #endif
  // ---- where things stand: damp soil, then moss creeping out from the base
  if (ct.x + ct.y > .02){ float mo = smoothstep(.25, .7, ct.y * 1.1 + (m2 - .5) * .9 + (h - .4) * .3) * .75; col *= mix(vec3(1.), vec3(.62, .64, .66), ct.x * max(dirt0, forest * .6)); col = mix(col, mix(vec3(.05, .095, .028), vec3(.17, .235, .06), h), mo); }
  vec3 Nw = N; float rockW = 0.;
  #ifdef WIDE
  // ---- sand: dry and pale above the tide, ribbed and shining where it has just left
  float sandK = smoothstep(.25, .75, vLb.z + (m2 - .5) * .25) * (1. - smoothstep(.35, .75, g.a)), sandN = 0.;
  if (sandK > .01){ float y = vW.y, sea = smoothstep(4., 3., y) * step(300., p.y), hug = smoothstep(60., 25., dist);
    float damp = sea * smoothstep(.75, .15, y + (m2 - .5) * .5), soak = sea * smoothstep(.34, .02, y - uTide + (m2 - .5) * .22);
    float gn = smoothstep(9., 2.5, dist), gm = smoothstep(26., 8., dist), lump = tN(p * 5.3), fine = tN(p * 31.); vec4 d = vec4(.5, .5, .5, .30 + .40 * (lump * .6 + fine * .4)); // grain: what lies loose, finer the nearer one is
    if (gm > .01) { vec2 k = p * 31.; d.xy += (vec2(tN(k + 5.), tN(k.yx + 60.)) - .5) * .5 * gm; k = p * 96.; d.xy += (vec2(tN(k), tN(k.yx + 33.)) - .5) * .9 * gn; }
    vec3 dry = mix(vec3(.44, .375, .275), vec3(.585, .515, .395), smoothstep(.2, .8, m1 * .5 + m2 * .5)); dry = mix(dry, dry * vec3(1.06, .74, .54), vLb.y);
    vec3 s = dry * (.80 + .34 * d.w); s = mix(s, vec3(.36, .31, .235) * (.80 + .34 * d.w), damp); s = mix(s, vec3(.245, .215, .17), soak);
    // ribs: finger-wide ones from the wind, hand-wide ones from the ebb
    vec2 rp = p + (vec2(tF(p * .16), tF(p * .16 + 40.)) - .5) * 2.6; float wk = dot(rp, vec2(.8, -.6)) * 19. + tN(p * 1.3) * 2.4, tk = dot(rp, vec2(.23, .97)) * 11. + tN(p * .7) * 2.6; float wr = sin(wk), tr = sin(tk), even = smoothstep(.12, .02, slope), wa = (1. - damp) * smoothstep(.38, .62, tF(p * .11 + 8.)) * smoothstep(26., 9., dist), ta = damp * even * smoothstep(.36, .56, tF(p * .06 + 30.)) * hug;
    wa *= 1. - tread; ta *= 1. - tread; // paws scuff the ribs flat and leave a churned, darker track
    n2 = mix(n2, vec2(.8, -.6) * cos(wk) * .26 * wa + (vec2(tN(p * 6.5), tN(p * 6.5 + 31.)) - .5) * .4 * tread + vec2(.23, .97) * cos(tk) * .42 * ta + vec2(0.), sandK); s *= 1. + .10 * wr * wa + .16 * tr * ta; s *= mix(vec3(1.), vec3(.56, .60, .68), ct.x * .8) * (1. - .16 * prn.z); soak = max(soak, damp * prn.z * .8);
    if (gn > .01) { vec2 c = floor(p * 170.); float g1 = tHash(c), g2 = tHash(c + 91.); s *= 1. + gn * (g1 - .5) * .30; s = mix(s, vec3(.15, .11, .08), gn * step(.965, g2) * .5); s = mix(s, vec3(.80, .74, .64), gn * step(g2, .045) * .5); }
    // shells and bits of them, a few to the step, most along the line the last tides reached
    if (gm > .01) { float line = .10 + .30 * sea * smoothstep(.55, .30, abs(y - uTide - .55)); vec2 q = p * 3.1, c = floor(q), f = fract(q); float h0 = tHash(c + 7.); if (h0 < line) { float h1 = tHash(c + 19.), h2 = tHash(c + 43.), an = h1 * 6.283; vec2 o = f - vec2(.25 + .5 * h2, .25 + .5 * tHash(c + 57.)), oo = o; o = mat2(cos(an), sin(an), -sin(an), cos(an)) * o; float sz = .035 + .065 * h2 * h2, l = length(o * vec2(1., 1.35) + vec2(0., .3 * abs(o.x))) / sz, in1 = smoothstep(1., .82, l) * gm;
      vec3 sc = mix(vec3(.72, .66, .58), h1 < .3 ? vec3(.60, .36, .30) : h1 < .5 ? vec3(.24, .23, .27) : vec3(.70, .60, .44), .55); s = mix(s * (1. - .35 * smoothstep(1.5, .9, l) * gm), sc * (.80 + .20 * sin(atan(o.x, o.y + sz) * 22.)), in1); d.xy += oo / sz * .5 * in1; } }
    // water left behind: in the hollows between ribs, in long pools, and as a film where the last wave ran out
    float pool = damp * smoothstep(.15, .04, slope) * smoothstep(.56, .64, tF(p * vec2(.05, .085) + 3.) + (m2 - .5) * .10 - tr * .035 * ta), film = max(pool, soak * smoothstep(.2, .06, slope) * (.55 + .45 * smoothstep(.3, .6, m2))); s = mix(s, vec3(.20, .185, .15), pool * .8); n2 += (d.xy * 2. - 1.) * .30 * (1. - soak) * sandK; n2 *= 1. - sandK * min(1., film * 1.3);
    // the wrack line: weed, shells and small stones where the last high tide turned
    float wrk = sea * smoothstep(.16, .0, abs(y - .62 + (m1 - .5) * .5 + (m2 - .5) * .28)) * smoothstep(.46, .62, tF(p * 1.9 + 5.) + (m2 - .5) * .2); s = mix(s, vec3(.075, .058, .035) * (.7 + .8 * d.w), wrk * .85 * mix(.5, 1., hug)); float sp = tN(p * 19.); s = mix(s, vec3(.66, .60, .54) * (.8 + .4 * m3), smoothstep(.90, .95, sp) * step(.55, tN(p * .7 + 9.)) * sea * smoothstep(22., 8., dist) * .6);
    col = mix(col, s, sandK); h = mix(h, .5, sandK); tRough = mix(tRough, mix(.96, mix(.6, .35, soak), damp), sandK); tFilm = film * sandK; sandN = sandK; dirt0 *= 1. - sandK; }
  #endif
  #ifdef WIDE
  // ---- salt mud: what the creeks and pans of the marsh are cut into, dark, cracked where it dries, shining where it does not
  float mudK = smoothstep(.95, .5, vW.y + (m2 - .5) * .5) * smoothstep(.35, .7, vLa.x + vLa.y) * smoothstep(250., 270., p.y) * (1. - sandN) * (1. - smoothstep(.4, .8, g.a));
  if (mudK > .01){ vec4 d = det(p * .5, 1., dx * .5, dy * .5); float low = smoothstep(.45, -.15, vW.y + (m2 - .5) * .3), weed = smoothstep(.52, .66, tF(p * .8 + 50.)) * (1. - low);
    vec3 s = mix(vec3(.25, .215, .165), vec3(.105, .092, .075), low) * (.78 + .4 * d.w); s = mix(s, vec3(.12, .14, .045), weed * .6); col = mix(col, s, mudK); n2 = mix(n2, (d.xy * 2. - 1.) * .7 * near * (1. - low), mudK); tRough = mix(tRough, mix(.85, .32, low), mudK); tFilm = max(tFilm, mudK * low * smoothstep(.25, .08, slope) * (.35 + .65 * smoothstep(.4, .6, m2))); dirt0 *= 1. - mudK; }
  #endif
  // ---- the chalk giant: a trench filled with rammed chalk, or, not weeded, a paler shape in the turf
  #ifdef WIDE
  { vec3 gc = giantCut(p + (vec2(m3, tN(p * 3.1 + 5.)) - .5) * .34, max(.10, fwidth(p.x) + fwidth(p.y)));
    if (gc.x + gc.y > .01){ float e = smoothstep(-.75, -.05, gc.z), weed = smoothstep(.60, .78, tF(p * 1.3 + 17.) + (m3 - .5) * .3);
      col = mix(col, mix(col * vec3(1.55, 1.34, .92) + vec3(.07, .06, .03), vec3(.50, .48, .42), smoothstep(.50, .62, tF(p * .34 + 12.) * .7 + tN(p * 1.7) * .35) * .85), gc.y * .9);
      vec4 d = det(p * .5, 1., dx * .5, dy * .5); vec3 s = mix(vec3(.44, .43, .395), vec3(.62, .61, .575), smoothstep(.25, .75, d.w * .5 + m2 * .35 + m1 * .25)); s *= mix(1., .66, e * (.6 + .4 * m3)); { vec4 fl = det(p * .47 + 9., 3., dx * .47, dy * .47); s = mix(s, mix(vec3(.13, .135, .15), vec3(.40, .39, .37), fl.w), smoothstep(.46, .56, fl.z) * smoothstep(.52, .66, tF(p * .6 + 70.)) * .8 * mix(.4, 1., near)); } s = mix(s, vec3(.24, .30, .10), weed * .22 * e);
      col = mix(col, s, gc.x); n2 = mix(n2, (d.xy * 2. - 1.) * .55 * near, gc.x); h = mix(h, .5, gc.x); tRough = mix(tRough, .95, gc.x); dirt0 = max(dirt0, gc.x); } }
  #endif
  // ---- rock: triplanar, bedded, mossy where it faces up
  rockW = smoothstep(.17, .31, slope + (m2 - .5) * .13 + (clump - .5) * .10);
  #ifdef WIDE
  // chalk downs: rain cuts white rills into the turf, sheep walk level tracks across it
  float chk = smoothstep(.35, .8, max(vLa.x, vLb.w)), rill = .5, fineR = .5; if (chk > .01){ vec2 ax = normalize(N.xz + 1e-4); float k = smoothstep(.3, .7, ax.x * ax.x);
    rill = mix(tF(vec2(p.x * .30 + m2, vW.y * .05)), tF(vec2(p.y * .30 + m2, vW.y * .05 + 9.)), k); fineR = mix(tN(vec2(p.x * 1.9, vW.y * .22)), tN(vec2(p.y * 1.9, vW.y * .22 + 5.)), k);
    rockW = mix(rockW, smoothstep(.36, .44, slope + ((rill - .5) * .9 + (m2 - .5) * .22 + (fineR - .5) * .16) * smoothstep(.24, .36, slope)), chk);
    float ty = vW.y * 1.15 + tF(p * .09) * 5. + (m2 - .5) * .5, trk = smoothstep(.62, .95, sin(ty * 6.2832) * .5 + .5) * smoothstep(.05, .16, slope) * smoothstep(.35, .6, tF(p * .05 + 13.)) * chk * mid; col *= 1. - .30 * trk; col = mix(col, vec3(.40, .37, .30), trk * .35 * smoothstep(.5, .7, m2)); n2 -= N.xz * trk * .5; }
  rockW *= 1. - smoothstep(.2, .5, vLb.z); rockW *= smoothstep(38., 46., length(p - vec2(122., 313.)));
  rockW *= 1. - smoothstep(.35, .7, vLa.w) * smoothstep(.56, .42, slope + (m2 - .5) * .16); // snow lies on all but a wall
  // banks in the old forest: moss holds on to anything short of a wall, wet earth and roots show through where it has slid
  float bankK = smoothstep(.18, .5, vLa.z) * smoothstep(.12, .24, slope);
  if (bankK > .01){ vec2 ax = normalize(N.xz + 1e-4); float k = smoothstep(.3, .7, ax.x * ax.x); vec2 q0 = vec2(p.x, vW.y), q1 = vec2(p.y, vW.y); float run = mix(tN(q0 * vec2(.55, .22) + m2 * .4), tN(q1 * vec2(.55, .22) + 9. + m2 * .4), k), fine = mix(tN(q0 * vec2(3.1, 2.3)), tN(q1 * vec2(3.1, 2.3) + 5.), k);
    float slid = smoothstep(.60, .72, run * .65 + tF(p * .13 + 3.) * .35 + (fine - .5) * .22) * smoothstep(.16, .32, slope); vec4 d = det(p * .62, 1., dx * .62, dy * .62);
    vec3 mo = mix(vec3(.040, .078, .022), vec3(.165, .235, .058), smoothstep(.25, .8, d.w * .35 + fine * .4 + tF(p * .5) * .3)), ea = mix(vec3(.070, .046, .032), vec3(.18, .118, .076), d.w * .6 + fine * .4); vec3 s = mix(mo, ea, slid); s *= mix(.70, 1.06, smoothstep(.3, .7, run)); col = mix(col, s, bankK); n2 = mix(n2, (d.xy * 2. - 1.) * 1.1 * near + (vec2(fine, tN(p * 2.7)) - .5) * .8, bankK); h = mix(h, .5, bankK); dirt0 *= 1. - bankK; rockW *= 1. - smoothstep(.18, .5, vLa.z) * smoothstep(.62, .5, slope + (m2 - .5) * .12); }
  #endif
  float up = 0.;
  #ifndef BACKDROP
  rockW = max(rockW * smoothstep(-1., .8, wet), ALP * smoothstep(46., 64., vW.y + m1 * 14.) * .85 * mix(smoothstep(.05, .17, slope + (m2 - .5) * .12 + (clump - .5) * .10), 1., smoothstep(84., 112., vW.y + m1 * 14.))); // alpine turf holds on wherever it is not steep
  #else
  rockW = max(rockW, smoothstep(70., 190., vW.y + m1 * 90.));
  #endif
  #ifdef PROP
  rockW = 1.;
  #endif
  if (rockW > .01){
    vec3 b = pow(abs(N), vec3(5.)); b /= b.x + b.y + b.z; float sc = BSC; vec3 q = vW * sc;
    #ifdef CLIFF
    q *= vec3(1., 1.4, 1.); q += vRock.y * vec3(3.1, 1.7, 5.3); // the beds themselves are geometry: the print only adds flat, broken grain, different on every block
    #endif
    vec3 qx = dFdx(q), qy = dFdy(q);
    vec4 rx = b.x > .02 ? detR(q.zy, qx.zy, qy.zy) : vec4(.5), rz = b.z > .02 ? detR(q.xy, qx.xy, qy.xy) : vec4(.5), ry = b.y > .02 ? detR(q.xz, qx.xz, qy.xz) : vec4(.5);
    { vec3 bh = b + vec3(rx.z, ry.z, rz.z) * .45 * step(.02, b); bh = max(bh - max(bh.x, max(bh.y, bh.z)) + .10, 0.); b = bh / (bh.x + bh.y + bh.z); }
    vec4 r = rx * b.x + ry * b.y + rz * b.z; vec3 q2 = q * .19; vec4 big = b.x > b.z ? textureGrad(uDetail, vec3(q2.zy, RL), qx.zy * .19, qy.zy * .19) : textureGrad(uDetail, vec3(q2.xy, RL), qx.xy * .19, qy.xy * .19);
    float bed = vW.y * SSC + (tF(p * .05 * BSC * 4.) - .5) * 5.; float st = mix(tF(q.xz * 1.3 + q.y * 2.1), tN(vec2(bed, m1 * 2.)) * .65 + tN(vec2(bed * 3.1, 7.)) * .35, .38);
    vec3 rc = mix(vec3(.150, .150, .165), vec3(.40, .355, .30), smoothstep(.2, .8, st)); rc = mix(rc, vec3(.36, .25, .175), smoothstep(.62, .85, tF(p * .06 + vW.y * .05)) * .45);
    #ifdef WIDE
    { // red beds in the Amberlands, one colour lying on another; white chalk with lines of flint by the sea
      float ly = vW.y * .42 + (tF(p * .035) - .5) * 5., la = fract(ly * .23), lb = tN(vec2(ly * 1.7, 3.)); vec3 red = mix(vec3(.46, .17, .085), vec3(.66, .34, .17), smoothstep(.2, .7, lb)); red = mix(red, vec3(.76, .58, .40), smoothstep(.72, .80, la) * smoothstep(1., .92, la)); red = mix(red, vec3(.34, .10, .07), smoothstep(.36, .42, la) * smoothstep(.56, .50, la) * .7);
      rc = mix(rc, red * (.8 + .4 * st), vLb.y); float fl = smoothstep(.86, .95, fract(vW.y * .36 + (m1 - .5) * .7)) * smoothstep(.42, .6, m3); vec3 chalk = mix(vec3(.55, .545, .52), vec3(.66, .65, .62), st) * mix(vec3(1.), vec3(.93, .95, .84), smoothstep(.5, .8, m2) * .6); rc = mix(rc, mix(chalk, vec3(.20, .20, .21), fl * .75), max(vLb.w, smoothstep(.35, .8, vLa.x))); }
    #endif
    float pz = smoothstep(.16, .74, r.z), bz = smoothstep(.2, .7, big.z); rc *= mix(.9, mix(.86, .34 + .92 * pz, .18 + .82 * mid) * mix(.42 + .92 * bz, .80 + .32 * bz, mid), CALM); rc = mix(rc, rc * vec3(1.16, .98, .80), smoothstep(.45, .7, r.w)); rc = mix(rc, rc * vec3(.74, .88, 1.12), smoothstep(.55, .3, big.w) * .7);
    #ifdef WIDE
    rc = mix(rc, mix(vec3(.50, .49, .455), vec3(.62, .605, .57), st) * (.86 + .22 * r.w) * mix(vec3(.72, .72, .74), vec3(1.05), smoothstep(.2, .7, fineR * .5 + rill * .5)), smoothstep(.2, .7, max(vLb.w, vLa.x)) * .85); // chalk crumbles: it has no slabs
    #endif
    #ifdef CLIFF
    rc *= (.70 + .5 * vRock.y) * mix(.45, 1., vRock.x); rc = mix(rc, rc * vec3(1.12, .97, .82), step(.6, fract(vRock.y * 7.3)) * .6);
    #endif
    float plainK = 0.;
    #if !defined(BACKDROP)
    // the hill behind the stacked stone (rock/): the same paint and nothing else, three values by the way it faces and a few slanting strokes
    { vec3 sq = vec3(vW.x + vW.y * .55, vW.y - vW.x * .3 - vW.z * .25, vW.z + vW.y * .4); float sb = tF(vec2(sq.x + sq.z, sq.y * 1.6) * .30), sf = N.y + (sb - .5) * .3;
      vec3 sc3 = mix(vec3(.125, .133, .20), vec3(.366, .332, .278), smoothstep(-.42, .10, sf)); sc3 = mix(sc3, vec3(.60, .55, .45), smoothstep(.45, .85, sf)); sc3 *= mix(.86, 1.06, smoothstep(.36, .6, sb)) * (.95 + .10 * m3);
      #ifdef WIDE
      float own = (1. - max(vLb.y, max(vLb.w, vLa.x))) * CALM;
      #else
      float own = 1.;
      #endif
      rc = mix(rc, sc3, own); r = mix(r, vec4(.5), own * .85); big = mix(big, vec4(.5), own * .85); plainK = own; }
    #endif
    float seep = smoothstep(.62, .95, tN(vec2(p.x * .33 + p.y * .21, vW.y * .035 + 3.)) * .7 + m2 * .4) * smoothstep(.75, .35, N.y); rc *= mix(vec3(1.), vec3(.50, .56, .52), seep * .8); rc = max(rc, .012);
    vec3 rn = normalize(N + (vec3(0., rx.y - .5, rx.x - .5) * b.x + vec3(ry.x - .5, 0., ry.y - .5) * b.y + vec3(rz.x - .5, rz.y - .5, 0.) * b.z) * 3.6 * (1. - .95 * plainK) * mix(.35, 1., mid) + vec3(big.x - .5, big.y - .5, big.x - .5) * vec3(1., .6, -1.) * mix(1.3, BIGN, mid)); rn = normalize(mix(N, rn, CALM));
    #ifdef BACKDROP
    { float t1, t2; vec3 w = vW * BSC + (tF(p * .4 * BSC) - .5) * 1.2; vec4 A = planes(w * vec3(.62, .40, .62), t1), B = planes(w * vec3(2.1, 1.3, 2.1) + 7., t2); rn = normalize(rn + (A.xyz * vec3(1., .8, 1.) * FACET + B.xyz * .30 * mid)); rc *= mix(1., .80 + .40 * t1, FACET * 1.6) * (.88 + .24 * t2) * mix(1., .62 + .38 * smoothstep(0., .07, A.w), .8 * CRACK) * mix(1., .75 + .25 * smoothstep(0., .08, B.w), mid * CRACK); }
    #endif
    float wetK = 0.;
    #ifndef BACKDROP
    { vec2 fq = p - vec2(133.2, -125.4); float fs = abs(dot(fq, vec2(.944, .33))), fo = dot(fq, vec2(-.33, .944)), soak = (1. - smoothstep(9., 20., fs + (m2 - .5) * 8. + (tN(vec2(p.x * .4 + p.y * .3, vW.y * .08)) - .5) * 9.)) * smoothstep(-2., 0., fo) * smoothstep(26., 17., fo) * smoothstep(33., 29., vW.y + (m2 - .5) * 3.);
      // Silver Thread's gorge: spray keeps the rock dark and shining beside the water, drying outward and upward in ragged tongues
      float gr = dot(p, vec2(-0.96126, -0.27564)), gq = (244.5 - gr) / 55.5, gt = abs(dot(p, vec2(0.27564, -0.96126)) - sin(gq * 5.2) * 2.4 - sin(gq * 13.) * .7); soak = max(soak, (1. - smoothstep(2.5, 9.5, gt + (m2 - .5) * 6. + (tN(vec2(p.x * .5 + p.y * .4, vW.y * .09)) - .5) * 5.)) * smoothstep(192., 199., gr) * smoothstep(236., 226., gr));
      rc *= mix(vec3(1.), vec3(.105, .135, .155) * (.6 + .8 * r.z), soak); wetK = soak; rc = mix(rc, rc * vec3(.62, 1.12, .60), soak * smoothstep(.52, .72, tN(vec2(p.x * .7 + p.y * .5, vW.y * .16 + 9.))) * .7); tRough = mix(tRough, .27, soak); }
    #endif
    up = smoothstep(.34, .72, N.y + (r.z - .5) * .4 + (m2 - .5) * .7) * (1. - smoothstep(64., 96., vW.y + (m1 - .5) * 20.)) ; float moss = up * .85 + smoothstep(.55, .8, m1) * .25 * (1. - r.z) * smoothstep(.15, .45, N.y);
    rc = mix(rc, mix(vec3(.075, .13, .035), vec3(.21, .27, .07), r.z), clamp(moss, 0., .9) * MOSSY * mix(1., smoothstep(.08, .34, r.z), mid) * (1. - .55 * wetK));
    #ifdef CLIFF
    rc *= mix(.22, 1., smoothstep(.40, .80, vRock.x)); // creases stay dark whatever grows in them
    #endif
    float a = smoothstep(.3, .7, rockW + (r.z - h) * .4 * (1. - abs(rockW * 2. - 1.))); col = mix(col, rc, a); Nw = normalize(mix(N, rn, a)); n2 *= 1. - a; tRough = mix(tRough, .8 + .15 * up, a); tAO *= mix(1., .55 + .45 * smoothstep(.1, .5, r.z), a * mid);
  }
  // blades stand up and face a low sun, so turf catches far more of it than flat ground would
  Nw = normalize(Nw + uAtmos[0].xyz * .40 * (1. - rockW) * (1. - uAtmos[4].w * .5));
  // ---- shore: shingle, wet sand, lake bed
  #ifndef BACKDROP
  float sh = 1. - smoothstep(.45, 1.0, wet + (m2 - .5) * 1.1 + (m1 - .5) * 2.4); sh *= 1. - smoothstep(.30, .5, slope) * step(0., wet);
  #ifdef WIDE
  sh *= 1. - smoothstep(.2, .6, max(vLb.z, mudK));
  #endif
  #ifdef PROP
  float wl = (1. - smoothstep(.25, .8, wet + (m3 - .5) * .3)) * smoothstep(-1.6, -1., wet); col *= mix(1., .5, wl); tRough = mix(tRough, .3, wl); sh = 0.;
  #endif
  if (sh > .01){ vec4 d = det(p * .36, 3., dx * .36, dy * .36); vec3 sand = mix(vec3(.33, .295, .225), vec3(.53, .47, .36), d.z + m2 * .3), peb = mix(vec3(.17, .18, .20), vec3(.55, .50, .45), d.w); float pw = smoothstep(.36, .52, d.z) ; vec3 s = mix(sand * (.7 + .5 * d.w), peb, pw);
    s = mix(s, mix(vec3(.10, .17, .08), s, .45), smoothstep(-.6, -3., wet) * smoothstep(.35, .65, m2));
    float a = smoothstep(.3, .7, sh); col = mix(col, s, a); n2 = mix(n2, (d.xy * 2. - 1.) * 1.3 * near, a); Nw = normalize(mix(Nw, N, a));
    float shin = (1. - smoothstep(.02, .55, abs(wet - .10) + (tN(p * .55 + 3.) - .5) * .9)) * near * .5 + (1. - smoothstep(.02, .55, abs(wet - .10) + (tN(p * .55 + 3.) - .5) * .9)) * .5; { vec4 d2 = det(p * .21 + 5., 3., dx * .21, dy * .21); vec3 st = mix(vec3(.13, .145, .165), vec3(.44, .41, .37), d2.w) * (.55 + .6 * smoothstep(.40, .62, d2.z)); col = mix(col, st, shin * smoothstep(.34, .50, d2.z) * a); } // shingle gathers where the waves sort it, in patches
    float lap = .20 + .05 * sin(uTime * .8 + p.x * .3 + p.y * .23) + (m2 - .5) * .34, w = 1. - smoothstep(lap, lap + .16, wet); w = max(w, .45 * (1. - smoothstep(lap + .1, lap + .75, wet))); col *= mix(vec3(1.), vec3(.40, .43, .47), w * a); tRough = mix(tRough, mix(.9, .28, w * step(0., wet + .1)), a); }
  #endif
  #ifndef BACKDROP
  if (wet < 0.){ vec2 cu = (p + vW.y * .4) * .19; float c1 = texture(uDetail, vec3(cu + uTime * vec2(.021, .013), 5.)).w, c2 = texture(uDetail, vec3(cu * 1.13 + vec2(.4) - uTime * vec2(.017, .019), 5.)).w; tCaus = (min(c1, c2) * 4.2 - .25) * smoothstep(0., -.35, wet) * smoothstep(-3.6, -.7, wet) * exp(-dist * .028) * CAUS * (1. - .85 * exp(-length(p - vec2(130.4, -117.6)) * .05)); }
  #endif
  // ---- snow settles on high ledges
  #ifdef WIDE
  { float bare = smoothstep(.45, .75, vLa.w) * smoothstep(.80, .62, N.y); if (bare > .01){ float bed = vW.y * .43 + p.x * .07 + p.y * .03 + (m1 - .5) * 6. + (m2 - .5) * 1.4, k = fract(bed), b2 = tN(vec2(bed * 2.7, (p.x - p.y) * .16)); vec3 rk = mix(vec3(.17, .19, .235), vec3(.36, .375, .42), .25 + .5 * b2 + .25 * m3) * (.62 + .38 * smoothstep(0., .16, k)); col = mix(col, rk, bare); tRough = mix(tRough, .8, bare); } } // cold grey rock in beds, never brown earth
  #endif
  float sn = smoothstep(SNOW0, SNOW1, vW.y + (m1 - .5) * SNOWV + (m2 - .5) * 8.) * smoothstep(.52 + CLING * .24, .30 + CLING * .24, 1. - Nw.y + (1. - N.y) * .25) * smoothstep(.56 - CLING * .16, .74 - CLING * .18, N.y);
  #ifdef WIDE
  sn *= vLa.w; { float led = fract(vW.y * .43 + p.x * .07 + p.y * .03 + (m1 - .5) * 6. + (m2 - .5) * 1.4) - .55 * smoothstep(.42, .62, tN(p * .13 + 7.)); sn = max(sn, smoothstep(.45, .75, vLa.w) * max(smoothstep(.40, .56, N.y + (m2 - .5) * .16), smoothstep(.70, .86, led + (m3 - .5) * .2) * smoothstep(.16, .34, N.y))); } sn = max(sn, smoothstep(.36, .60, vLa.w + (m1 - .5) * .34 + (m2 - .5) * .24) * smoothstep(.56, .80, N.y + (m2 - .5) * .10) * (1. - .55 * (1. - smoothstep(.8, 2.2, path + (m2 - .5)))));
  #endif
  if (sn > .01){ col = mix(col, SNOW * (.93 + .1 * m3), sn); Nw = normalize(mix(Nw, N, sn * .7)); tRough = mix(tRough, .62, sn); tAO = mix(tAO, 1., sn); n2 *= 1. - sn; h = mix(h, .45, sn);
  #ifdef WIDE
  tSnow = sn; col *= mix(1., .93 + .14 * tN(p * 46.) * tN(p * 21. + 9.) * 2., sn * smoothstep(9., 3., dist)); if (dist < 140.){ float e = max(.08, dist * .005), nr = smoothstep(14., 4., dist); vec4 lie = snowLie(p); vec2 q = vec2(e, 0.), g = vec2(snowSkin(p + q.xy, nr) - snowSkin(p - q.xy, nr), snowSkin(p + q.yx, nr) - snowSkin(p - q.yx, nr)) / (2. * e) * smoothstep(140., 60., dist) * mix(1., .4, smoothstep(.06, .28, slope));
    float open = smoothstep(.50, .68, tN(p * .042 + 11.)) * smoothstep(.03, .13, -dot(N.xz, vec2(.86, .51))) * (1. - lie.w) * smoothstep(48., 22., dist); if (open > .01) g += snowRipple(p) * open;
    g = mix(g, g * .35 + (vec2(tN(p * 3.1), tN(p * 3.1 + 40.)) - .5) * .34 * smoothstep(40., 15., dist), lie.z) + lie.xy; float gr = smoothstep(11., 3., dist); if (gr > .01) { vec2 k = p * 34.; g += ((vec2(tN(k), tN(k.yx + 70.)) - .5) * .10 + (vec2(tN(k * 2.7 + 9.), tN(k.yx * 2.7 + 33.)) - .5) * .15) * gr; } n2 -= g * sn * (1. - .7 * prn.z); col *= mix(vec3(1.), vec3(.84, .88, .94), lie.z * sn); }
  #endif
  }
  tAO *= 1. - .55 * ct.x * ct.x;
  #ifdef WIDE
  tTrod = prn.z; { float so = max(max(sandK, mudK), sn); n2 += prn.xy * so; col *= mix(vec3(1.), mix(vec3(prn.w), mix(vec3(.62, .74, .92), vec3(1.), prn.w) * mix(vec3(1.), vec3(.60, .73, .93), smoothstep(.1, .8, prn.z)), sn), so); tAO *= mix(1., prn.w, so * .6); }
  #endif
  #ifdef SHORE
  { float so = max(smoothstep(.3, .7, sh), dirt0) * (1. - rockW) * step(0., wet) * smoothstep(.85, .5, wet) * step(dist, 40.); if (so > .01){ vec4 pr = printAt(p, (cameraPosition - vW) / max(dist, .01), uAtmos[0].xyz, .06, dist); n2 = n2 * (1. - .6 * pr.z * so) + pr.xy * so; col *= mix(1., pr.w * (1. - .18 * pr.z), so); tAO *= mix(1., pr.w, so * .6); } }
  #endif
  tNrm = normalize(Nw + vec3(n2.x, 0., n2.y) * smoothstep(.1, .5, Nw.y)); tAO *= mix(1., .62 + .5 * smoothstep(.05, .6, h), near * (1. - rockW) * .8);
  return col;
}`
/** Snow is not white. Light enters it and comes out again further on: lit faces are cream (apricot under a low sun), what turns away goes blue-violet by itself, hollows keep some blue light, and white is left to the glitter. */
const SNOW_LIGHT = /* glsl */`
if (tSnow > .01){ vec3 snL = uAtmos[0].xyz, snV = normalize(cameraPosition - vW); float snD = distance(cameraPosition, vW), snN = dot(tNrm, snL), snA = max(dot(diffuseColor.rgb, vec3(.333)), .01), snS = dot(reflectedLight.directDiffuse, vec3(.333)) / snA, day = 1. - uAtmos[4].w;
  float snF = smoothstep(-.10, 1.05, snN); vec3 snK = mix(vec3(.56, .64, .96), vec3(1.0, .965, .90), smoothstep(.15, .66, snN)) * mix(.42, 1.10, snF);
  reflectedLight.directDiffuse *= mix(vec3(1.), mix(vec3(1.), snK, day), tSnow);
  vec3 snI = reflectedLight.indirectDiffuse; float snG = dot(snI, vec3(.2126, .7152, .0722)); snI = mix(snI, snG * mix(vec3(.98, 1.0, 1.10), vec3(.79, .92, 1.50), day), .82 * (1. - min(uAtmos[24].z, .9))) * (.72 + .45 * max(dot(tNrm, vec3(0., 1., 0.)), 0.)); snI += snI * vec3(-.10, .05, .35) * tTrod; snI *= mix(vec3(1.), vec3(.74, .86, .58), min(uAtmos[24].z, 1.)); // under the aurora the violet steps back, so that its green can be seen on the snow
  reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, snI, tSnow);
  float snQ = glint(vW.xz, normalize(snV + snL), snD) * (1. - .8 * tTrod) * smoothstep(60., 25., snD); reflectedLight.directSpecular += snQ * tSnow * vec3(1., .97, .92) * (.25 + 2.2 * snS) * mix(2.4, 3.4, day);
}`
/** `prop`: for loose boulders, which use their own normals instead of the land's. */
export function terrainMaterial(ctx: Ctx, backdrop = false, prop = false, cliff = false, wide = false) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 })
  const shore = WIDE && !wide && !backdrop && !prop && !cliff // the valley's own beach takes prints too
  m.name = wide ? 'terrain wide' : backdrop ? 'backdrop' : cliff ? 'cliff' : prop ? 'boulder' : 'terrain'
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, groundUniforms, contactUniforms, { uNrm: { value: normalTexture() }, uDetail: detailUniform, uTime: ctx.uniforms.uTime, ...farUniforms }, wide ? { ...skyUniforms, ...outerUniforms, ...trampleUniforms, ...printUniforms, ...lieUniforms, ...holeUniforms, ...giantUniforms, uTide, uNrm: { value: wideNormals() }, uGroundTex: { value: wideColour() } } : shore ? printUniforms : {})
    s.defines = { ...(s as any).defines }
    const D = backdrop ? (WIDE ? '#define FARGRASS vec3(.075, .145, .045), vec3(.20, .245, .08)\n' : '#define FARGRASS vec3(.055, .17, .07), vec3(.16, .27, .085)\n') + '#define BACKDROP\n#define FARW 6400.\n#define BSC .022\n#define BIGN 1.1\n#define FACET .34\n#define CALM .5\n#define SSC .035\n#define SNOW0 190.\n#define SNOW1 300.\n#define SNOWV 190.\n' : (wide ? '#define BSC .31\n' : '#define BSC .125\n') + '#define BIGN .45\n#define FACET .62\n#define CALM 1.\n#define SSC .42\n#define SNOW0 84.\n#define SNOW1 100.\n#define SNOWV 26.\n'
    const LAND = wide ? '#define WIDE\n#define RL 1.\n#define CRACK .15\n#define CAUS .4\n#define SNOW mix(vec3(.80, .85, .93), mix(vec3(.50, .58, .72), vec3(.64, .69, .76), smoothstep(.3, .7, m1 * .6 + m2 * .4)), vLa.w)\n#define ALP (vLa.w + vLb.x * .4)\n#define CLING vLa.w\n#define MOSSY (1. - max(vLb.y, vLb.w))\nvarying vec4 vLa, vLb; varying vec2 vLv;\n' : '#define RL 2.\n#define CRACK 1.\n#define CAUS 1.\n#define SNOW vec3(.80, .85, .93)\n#define ALP 1.\n#define CLING 0.\n#define MOSSY 1.\n', colour = wide ? COLOR.replaceAll(`/ ${WORLD_SIZE}.0`, `/ ${WIDE_SIZE}.0`) : COLOR
    s.vertexShader = (wide ? 'attribute vec4 aLa, aLb; attribute float aLv; varying vec4 vLa, vLb; varying vec2 vLv;\n' : '') + (cliff ? 'attribute vec2 aRock; varying vec2 vRock;\n' : '') + 'varying vec3 vW; varying vec3 vWN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (wide ? 'vLa = aLa; vLb = aLb; vLv = vec2(aLv);\n' : '') + (cliff ? 'vRock = aRock;\n' : '') + 'vW = (modelMatrix * vec4(position, 1.)).xyz; vWN = mat3(modelMatrix) * normal;')
    // The land and distant ranges use multi-draw solely for index ranges.
    // Every piece shares the identity transform. Skip five vertex texture
    // reads for the batch id and matrix. Fused boulders need their matrices.
    if (!prop && !cliff) s.vertexShader = '#undef USE_BATCHING\n' + s.vertexShader
    s.fragmentShader = (cliff ? '#define CLIFF\nvarying vec2 vRock;\n' : '') + LAND + (prop ? '#define PROP\n' : '') + (shore ? '#define SHORE\n' : '') + D + s.fragmentShader.replace('#include <common>', '#include <common>\n' + ATMOS_GLSL + (wide ? SKY_GLSL + TRAMPLE_GLSL + PRINT_GLSL + LIE_GLSL + HOLE_GLSL + GIANT_GLSL + 'uniform float uTide;\n' : shore ? PRINT_GLSL : '') + colour.replace('//WIDEGLSL', wide ? OUTER_GLSL : ''))
      .replace('#include <map_fragment>', (wide ? 'if (dugOut(vW.xz)) discard;\n' : '') + 'diffuseColor.rgb = terrainAlbedo();')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = tRough;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(tNrm, 0.)).xyz);')
      .replace('#include <emissivemap_fragment>', wide ? '#include <emissivemap_fragment>\nif (tFilm > .01){ vec3 V = normalize(cameraPosition - vW), Nf = normalize(tNrm * vec3(.25, 1., .25)), R = reflect(-V, Nf); R.y = abs(R.y) + .01; float F = .03 + .97 * pow(1. - max(dot(Nf, V), 0.), 5.); diffuseColor.rgb *= 1. - F * tFilm; totalEmissiveRadiance += skyAll(normalize(R)) * F * tFilm; }' : '#include <emissivemap_fragment>')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= tAO; reflectedLight.directDiffuse *= mix(1., tAO, .35) * (1. + tCaus); reflectedLight.indirectSpecular *= tAO;' + (wide ? SNOW_LIGHT : ''))
  }
  m.customProgramCacheKey = () => m.name
  return m
}

interface Chunk { cx: number; cz: number; lod: number; /** a hard step runs through it: never drawn coarser */ keep?: boolean; /** metres along a side */ size: number }
const chunks: Chunk[] = []
const CAST = new THREE.MeshBasicMaterial()
/** One index buffer per LOD, shared by every chunk; skirts hide the cracks. */
let index: THREE.BufferAttribute[] | null = null
const indices = () => index ??= [1, 2, 4].map(s => {
  const n = CH + 1, o: number[] = []; for (let j = 0; j < CH; j += s) for (let i = 0; i < CH; i += s) { const a = j * n + i, b = a + s, c = a + s * n, d = c + s; if (((i + j) / s) & 1) o.push(a, c, b, b, c, d); else o.push(a, c, d, a, d, b) }
  for (let e = 0; e < 4; e++) for (let i = 0; i < CH; i += s) { const top = (k: number) => e === 0 ? k : e === 1 ? CH * n + k : e === 2 ? k * n : k * n + CH, sk = n * n + e * n, a = top(i), b = top(i + s), c = sk + i, d = sk + i + s; if (e === 0 || e === 3) o.push(a, b, c, b, d, c); else o.push(a, c, b, b, c, d) }
  return new THREE.BufferAttribute(new Uint16Array(o), 1)
})
// out here: made in the builder, these would keep all its arrays alive with them
const levelOf = (mine: Chunk[]): Many['level'] => (i, pass) => pass === 'mirror' ? Math.min(2, mine[i].lod + 1) : mine[i].lod, always = (l: number) => () => l
/** `H`: heights, `side` of them a row, every `step` metres. `skip`: chunks somebody else draws. `more`: further numbers per point. */
function buildChunks(scene: THREE.Scene, mat: THREE.Material, lens: () => THREE.Camera, fine: boolean, H: Readonly<Float32Array>, side: number, step: number, skip: (cx: number, cz: number) => boolean = () => false, more?: (V: number, at: (f: (v: number, x: number, z: number) => void) => void) => Record<string, THREE.BufferAttribute>) {
  const n = CH + 1, V = n * n + 4 * n, idx = indices().map(a => a.array), size = CH * step, half = (side - 1) * step / 2, NC = (side - 1) / CH, at: [number, number, number, number][] = []
  for (let cj = 0; cj < NC; cj++) for (let ci = 0; ci < NC; ci++) { const mx = (ci + 0.5) * size - half, mz = (cj + 0.5) * size - half; if (!skip(mx, mz)) at.push([ci, cj, mx, mz]) }
  // every chunk in one buffer, and every chunk's indices for each level after one another: the whole land is one call a pass
  const K = at.length, P = new Float32Array(V * 3 * K), N = new Float32Array(V * 3 * K), per = idx.reduce((s, a) => s + a.length, 0), I = new Uint32Array(per * K), pieces: Piece[] = [], casts: Piece[] = [], mine: Chunk[] = []
  at.forEach(([ci, cj, mx, mz], c) => {
    const b = c * V; let lo = 1e9, hi = -1e9
    const put = (w: number, gi: number, gj: number, drop: number) => {
      const v = b + w, k = gj * side + gi, h = H[k], l = H[gj * side + Math.max(0, gi - 1)], r = H[gj * side + Math.min(side - 1, gi + 1)], u = H[Math.max(0, gj - 1) * side + gi], d = H[Math.min(side - 1, gj + 1) * side + gi]
      const nx = l - r, nz = u - d, q = 1 / Math.hypot(nx, 2 * step, nz); P[v * 3] = gi * step - half; P[v * 3 + 1] = h - drop; P[v * 3 + 2] = gj * step - half; N[v * 3] = nx * q; N[v * 3 + 1] = 2 * step * q; N[v * 3 + 2] = nz * q; lo = Math.min(lo, h - drop); hi = Math.max(hi, h)
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) put(j * n + i, ci * CH + i, cj * CH + j, 0)
    for (let e = 0; e < 4; e++) for (let i = 0; i < n; i++) put(n * n + e * n + i, ci * CH + (e < 2 ? i : e === 2 ? 0 : CH), cj * CH + (e === 0 ? 0 : e === 1 ? CH : i), 2.5 * step)
    const lv: [number, number][] = []; let o = c * per; for (const a of idx) { lv.push([o, a.length]); for (let i = 0; i < a.length; i++) I[o++] = a[i] + b }
    const box = new THREE.Box3(new THREE.Vector3(mx - size / 2, lo, mz - size / 2), new THREE.Vector3(mx + size / 2, hi, mz + size / 2))
    const piece = { sph: box.getBoundingSphere(new THREE.Sphere()), box, lv }
    pieces.push(piece); mine.push({ cx: mx, cz: mz, lod: 2, size, keep: more && mx > 0 && mx < 448 && (mz > 448 || mz + size / 2 > 500 && mx - size / 2 < 120) /* the white cliffs, from their western end on */ })
    if (hi - lo > 5) casts.push(piece)
  })
  const g = new THREE.BufferGeometry(), extra = more?.(V * K, f => { for (let v = 0; v < V * K; v++) f(v, P[v * 3], P[v * 3 + 2]) }); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); for (const k in extra) g.setAttribute(k, extra[k]); g.setIndex(new THREE.BufferAttribute(I, 1))
  // one step coarser in the lake mirror: ripples hide it
  const mesh = new Many(g, mat, pieces, levelOf(mine), lens); mesh.receiveShadow = true; mesh.name = 'terrain'; mesh.matrixAutoUpdate = false; scene.add(mesh)
  // hills throw their shadow from a coarser, slightly sunken copy, so they never streak themselves
  const cast = shadowProxy(new Many(g, CAST, casts, always(step > 1 ? 1 : 2), lens)); cast.name = 'terrain:shadow'; cast.position.y = fine ? -0.6 : -0.9; cast.updateMatrix(); cast.matrixAutoUpdate = false; scene.add(cast)
  chunks.push(...mine)
}
/** How much of each land every point has, for the ground's paint: a = saltings, drowned, elderwood, snow; b = heath, amber, dune, chalk. aLv: the water it is wet from. */
function landPaint(V: number, at: (f: (v: number, x: number, z: number) => void) => void) {
  const a = new Uint8Array(V * 4), b = new Uint8Array(V * 4), lv = new Float32Array(V), w = landAt(0, 0), lp = streamPaint()
  at((v, x, z) => {
    landHere(x, z, w); a.set([w.saltings * 255, w.drowned * 255, w.elderwood * 255, w.whitecap * 255], v * 4)
    b.set([w.heath * 255, w.amber * 255, sandAt(x, z) * 255, chalkNear(x, z) * 255], v * 4)
    lv[v] = lp[Math.round((z + WIDE_HALF) / STEP) * WGRID + Math.round((x + WIDE_HALF) / STEP)]
  })
  return { aLa: new THREE.BufferAttribute(a, 4, true), aLb: new THREE.BufferAttribute(b, 4, true), aLv: new THREE.BufferAttribute(lv, 1) }
}
export function createTerrain(ctx: Ctx) {
  growForest(); for (const g of ghosts()) ctx.spaces.world.colliders.add(g)
  detailUniform.value = detailTexture(ctx.renderer, ctx.quality === 'high' ? 1024 : 512)
  const s = ctx.spaces.world.scene, lens = () => ctx.cam.camera; buildChunks(s, terrainMaterial(ctx), lens, ctx.quality === 'high', heightGrid, GRID, 1)
  if (WIDE) buildChunks(s, terrainMaterial(ctx, false, false, false, true), lens, ctx.quality === 'high', wideGrid(), WGRID, STEP, (x, z) => Math.abs(x) < HALF && Math.abs(z) < HALF, landPaint)
  if (WIDE) { createChalk(ctx); createDrift(ctx); createBars(ctx); createGuards(ctx); createDowns(ctx); setupGiant(ctx); createSnowCross(ctx); createHamlet(ctx); createWhiteHare(ctx); bakeLie(); createRootGate(ctx); createOldWood(ctx) }
  buildBackdrop(ctx, terrainMaterial(ctx, true))
}
export function updateTerrain(ctx: Ctx, cam: THREE.Vector3) {
  const [a, b] = ctx.quality === 'high' ? [64, 190] : ctx.quality === 'medium' ? [60, 140] : [6, 70]
  for (const c of chunks) {
    const d = Math.max(Math.abs(c.cx - cam.x), Math.abs(c.cz - cam.z)) - c.size / 2, h = c.lod, bias = 6
    const l = d < a + (h === 0 ? bias : 0) ? 0 : d < b + (h <= 1 ? bias : 0) ? 1 : 2
    if (c.keep) { c.lod = 0; continue }
    c.lod = l
  }
}
