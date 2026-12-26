import * as THREE from 'three'
import { pictureOnly } from '../../core/onCard.ts'
import type { Ctx } from '../../core/types.ts'
import { WIND_GLSL } from '../../core/uniforms.ts'
import { GROUND_GLSL, groundUniforms } from '../groundcolor.ts'
import { TRAMPLE_GLSL, trampleUniforms } from '../trample.ts'
import { GRID, HALF, POIS, clamp, fbm, heightAt, heightGrid, lakeDistAt, noise, pathDist, rng, smooth } from '../layout.ts'
import { clearMask, clearVersion, wideMask } from './api.ts'
import { landAt, WIDE, WIDE_HALF, WIDE_SIZE } from '../lands.ts'
import { STEP, WGRID, wideGrid } from '../wide/ground.ts'
import { forestIn, wideColour } from '../wide/look.ts'
import { GIANT_GLSL, giantUniforms } from '../wide/giant.ts'
import { siteAt } from '../wide/soil.ts'
import { roadDist } from '../wide/ground.ts'
import { HEWN_AT } from '../rock/hewn.ts'
import { fields, zone } from './fields.ts'
import { IGN, LIGHT_GLSL, shared } from './material.ts'
import { onCull } from './scatter.ts'
/** R height scale, G dryness, B trodden (mown), A forest shade. 2 m map. */
function meadowMap() {
  const N = 256, d = new Uint8Array(N * N * 4), F = fields()
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + 0.5) * 2 - HALF, z = (j + 0.5) * 2 - HALF, f = F.forest(x, z), k = (j * N + i) * 4
    const home = 1 - smooth(20, 34, Math.hypot(x + 8, z - 62)); let mown = home
    for (const p of POIS) if (p.flatR && p.id !== 'home') mown = Math.max(mown, (1 - smooth(p.flatR * 0.6, p.flatR * 1.15, Math.hypot(x - p.x, z - p.z))) * 0.42)
    mown = Math.max(mown, zone('lavender', x, z, 30, 38) * 0.7, zone('blossom', x, z, 20, 46) * 0.45)
    let tall = 0.42 + 0.75 * smooth(0.38, 0.68, fbm(x * 0.03 + 60, z * 0.03 + 8, 2)) + 0.25 * (1 - smooth(2, 12, Math.abs(lakeDistAt(x, z) - 4)))
    { const vq = Math.hypot(x - 92, z - 103), pd = pathDist(x, z); tall *= (0.12 + 0.88 * smooth(8, 15, vq + 3 * noise(x * 0.3, z * 0.3))) * (0.3 + 0.7 * smooth(1.2, 5, pd)) }
    for (const [, sx, sz, s] of HEWN_AT) tall = Math.min(tall, .22 + smooth(1.3 * s, 3.4 * s, Math.hypot(x - sx, z - sz))) // people sit here: the grass is short
    d[k] = 255 * clamp(tall * (1 - mown * 0.68) * (1 - f * 0.45), 0.05, 1); d[k + 1] = 255 * smooth(0.45, 0.75, fbm(x * 0.021 + 5, z * 0.021 + 77, 3)) * (1 - f); d[k + 2] = 255 * mown; d[k + 3] = 255 * f }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return pictureOnly(t)
}
/** The same for the outer lands, 4 m: salt turf is short, reeds' neighbours are tall, the Amberlands are dry. */
function wideMeadow() {
  const N = WIDE_SIZE / 4, d = new Uint8Array(N * N * 4), w = landAt(0, 0)
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + 0.5) * 4 - WIDE_HALF, z = (j + 0.5) * 4 - WIDE_HALF, k = (j * N + i) * 4, f = forestIn(x, z), mown = siteAt(x, z) * 0.6, a = smooth(0.38, 0.68, fbm(x * 0.03 + 60, z * 0.03 + 8, 2)), dry = smooth(0.45, 0.75, fbm(x * 0.021 + 5, z * 0.021 + 77, 3)); landAt(x, z, w); const b = smooth(0.4, 0.62, fbm(x * 0.105 + 21, z * 0.105 + 47, 2)) // rough patches 5 to 10 m across
    const tall = w.valley * (0.42 + 0.75 * a) + w.saltings * (0.3 + 0.3 * a + 0.62 * b) + w.drowned * (0.7 + 0.5 * a) + w.elderwood * (0.4 + 0.3 * a) + w.heath * (0.3 + 0.3 * a) + w.amber * (0.6 + 0.6 * a) + w.whitecap * 0.3
    d[k] = 255 * clamp(tall * (1 - mown * 0.68) * (1 - f * 0.45) * (0.3 + 0.7 * smooth(1.2, 5, roadDist(x, z))), 0.05, 1); d[k + 1] = 255 * clamp(dry * (1 - f) + w.amber * 0.8 + w.saltings * 0.2 * a, 0, 1); d[k + 2] = 255 * mown; d[k + 3] = 255 * f }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return pictureOnly(t)
}
function patch(tile: number, blades: number, seg: number, seed: number) {
  const r = rng(seed), g = new THREE.InstancedBufferGeometry(), V = seg * 2 + 1, pos = new Float32Array(blades * V * 3), rnd = new Float32Array(blades * V * 4), idx: number[] = []
  for (let b = 0; b < blades; b++) { const x = r() * tile, z = r() * tile, q = [r(), r(), r(), r()]
    for (let v = 0; v < V; v++) { const k = b * V + v, t = v === V - 1 ? 1 : Math.floor(v / 2) / seg, s = v === V - 1 ? 0 : v % 2 ? 1 : -1; pos.set([x, t + (s > 0 ? 2 : s < 0 ? 0 : 4), z], k * 3); rnd.set(q, k * 4) }
    for (let i = 0; i < seg - 1; i++) { const o = b * V + i * 2; idx.push(o, o + 1, o + 3, o, o + 3, o + 2) } const o = b * V + (seg - 1) * 2; idx.push(o, o + 1, o + 2) }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(blades * V * 3), 3, true)); g.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 4)); g.setIndex(idx); return g
}
const VERT = /* glsl */`
attribute vec4 aRnd; attribute vec3 iTile; uniform float uTileSize; uniform vec4 uRange; uniform float uWide, uSward, uNight; uniform vec3 uEye; uniform vec4 uPlayer; uniform vec3 uSunDir;
uniform highp sampler2D uHeight; uniform sampler2D uMeadow, uClear; varying vec3 vG; varying vec4 vB; varying vec3 vGn;
#ifdef WIDE
uniform highp sampler2D uWideH; uniform sampler2D uWideG, uWideM, uWideC;
float hOut(ivec2 p){ return texelFetch(uWideH, clamp(p, ivec2(0), ivec2(${WGRID - 1})), 0).r; }
#endif
// Short turf in rounded patches a few metres across: understorey.ts puts clover and daisies there.
float turf(vec2 p){ return .55*sin(p.x*.37+sin(p.y*.21)*2.)*sin(p.y*.33+sin(p.x*.17)*2.4) + .45*sin(p.x*.13+1.3)*cos(p.y*.11+sin(p.x*.09)); }
float drift(vec2 p){ return .6*sin(p.x*.11+sin(p.y*.083)*1.9)*cos(p.y*.097+sin(p.x*.061)*2.3) + .4*sin(p.x*.31-p.y*.17+sin(p.y*.23)*1.4); }
${WIND_GLSL}${GROUND_GLSL}${TRAMPLE_GLSL}
float hAt(ivec2 p){ return texelFetch(uHeight, clamp(p, ivec2(0), ivec2(${GRID - 1})), 0).r; }
// The tallest a blade may stand here and still leave the player in view: under the line from the lens to the feet, and low around the lens.
float headroom(vec3 p){ vec3 a = uEye, b = uPlayer.xyz; vec2 d = b.xz-a.xz; float L = dot(d,d), e = distance(p.xz,a.xz), cap = max(a.y-p.y-.5, .13) + max(0.,e-.8)*.6;
  if (L < 200. && L > .5) { float t = dot(p.xz-a.xz,d)/L, h = distance(p.xz,a.xz+d*t), line = max(mix(a.y,b.y+.12,clamp(t,0.,1.))-p.y, .07);
    cap = min(cap, line + 3.*smoothstep(.4,1.15,h) + 3.*smoothstep(-.15,.25,(t-1.)*sqrt(L)) + 3.*smoothstep(0.,.3,-t*sqrt(L))); }
  return min(cap, .5 + 2.5*smoothstep(1.1,3.4,distance(p.xz,b.xz))); }
float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
vec3 gN; vec4 bladePos(){
  float side = position.y >= 3.9 ? 0. : position.y >= 1.9 ? 1. : -1., t = position.y - (side == 0. ? 4. : side > 0. ? 2. : 0.); t = clamp(t,0.,1.);
  vec2 l = position.xz; if (iTile.z > .5) l = vec2(l.y, uTileSize-l.x); if (iTile.z > 1.5) l = uTileSize-l;
  vec2 xz = iTile.xy + l;
  vec2 q = xz + ${HALF.toFixed(1)}; ivec2 i = ivec2(floor(q)); vec2 f = q-vec2(i);
  float a,b,c,d, spacing = 1.;
  #ifdef WIDE
  bool away = max(abs(xz.x),abs(xz.y)) > 255.;
  if (away) {
    spacing = ${STEP.toFixed(1)}; q = (xz + ${WIDE_HALF.toFixed(1)})/spacing; i = ivec2(floor(q)); f = q-vec2(i);
    a = hOut(i); b = hOut(i+ivec2(1,0)); c = hOut(i+ivec2(0,1)); d = hOut(i+ivec2(1,1));
  } else
  #endif
  { a = hAt(i); b = hAt(i+ivec2(1,0)); c = hAt(i+ivec2(0,1)); d = hAt(i+ivec2(1,1)); }
  float y = mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
  float dist = distance(uEye, vec3(xz.x,y,xz.y));
  float keep = smoothstep(uRange.x,uRange.y,dist+(aRnd.x-.5)*uRange.y*.2)*(1.-smoothstep(uRange.z,uRange.w,dist+(aRnd.x-.5)*uRange.w*.2));
  // Every vertex of a blade shares its foot and random seed. When its width
  // would be zero the whole blade can skip wind, trampling, lighting and colour.
  if (keep < .01) return vec4(0.);
  #ifdef WIDE
  vec4 g = away ? textureLod(uWideG, xz/${WIDE_SIZE.toFixed(1)}+.5, 0.) : groundAt(xz), m = away ? texture2D(uWideM, xz/${WIDE_SIZE.toFixed(1)}+.5) : texture2D(uMeadow, xz/512.+.5);
  #else
  vec4 g = groundAt(xz), m = texture2D(uMeadow, xz/512.+.5);
  #endif
  if (uSward > .5) g.a = smoothstep(.02,.4,g.a);
  #ifdef WIDE
  if (away) { vec3 gc = giantCut(xz, .12); g.a *= 1.-smoothstep(.1,.6,gc.x); g.rgb = mix(g.rgb, g.rgb*vec3(1.55,1.34,.92)+vec3(.07,.06,.03), gc.y*.9); g.a *= 1.-.45*gc.y; } // the chalk giant (wide/giant.ts)
  #endif
  keep *= step(aRnd.y*.92+.04, mix(g.a, smoothstep(0.,.45,g.a), m.a)); 
  float cl;
  #ifdef WIDE
  if (away) keep *= step(fract(aRnd.x*7.31), 1.-.78*smoothstep(.12,.5,m.a));   // under old trees grass is thin and the litter shows
  if (away) cl = texture2D(uWideC, (xz+(aRnd.zw-.5)*.5)/${WIDE_SIZE.toFixed(1)}+.5).r;
  else
  #endif
  cl = texture2D(uClear, (xz+(aRnd.zw-.5)*(.45+.25*uSward))/512.+.5).r;
  keep *= step(.25, cl);   // cleared ground has a ragged edge
  if (keep < .01) return vec4(0.);
  vec3 gn = normalize(vec3(mix(a-b,c-d,f.y), spacing, mix(a-c,b-d,f.x)));
  // Clumps: neighbours lean together and share a height, so the meadow has tufts and partings.
  vec2 cw = xz*.85 + vec2(sin(xz.y*1.7),cos(xz.x*1.9))*.35, cid = floor(cw); float ch = mix(hash2(cid), aRnd.z, .35), ca = hash2(cid+7.)*6.283;
  float tuss = 1., stand = .5, lawn = 0.;
  #ifdef WIDE
  if (away) { float th = hash2(floor(cw*.62)+31.); tuss = mix(.72, 1.75, smoothstep(.55,.95,th)*(1.-m.b));
    // The downs are a patchwork: long standing hay in drifts, sheep-short lawn between, each some ten metres across, with ragged edges.
    float pw = drift(xz*2.6+53.) + .45*drift(xz.yx*6.1+11.) + (ch-.5)*.5; stand = smoothstep(-.1,.28,pw)*(1.-m.b)*(1.-m.a); lawn = smoothstep(-.12,-.45,pw)*(1.-m.a); tuss *= mix(1.,1.65,stand)*mix(1.,mix(.45,.95,smoothstep(7.,15.,dist)),lawn); }   // here and there a tussock stands up out of the turf
  #endif
  float thatch = step(aRnd.w, .36); float h = m.r*mix(mix(.42,1.05,aRnd.z), .16+.3*aRnd.z, thatch)*mix(.6,1.45,ch*ch)*(1.+.42*drift(xz.yx*1.7+31.))*tuss*mix(.58,1.,smoothstep(-.42,-.12,turf(xz)+(ch-.5)*.22))*.95*keep*smoothstep(0.,.9,g.a);
  if (uSward < .5) h = max(h, mix(.07,.17,aRnd.z)*mix(.7,1.3,ch)*(1.+smoothstep(12.,60.,dist)*.9)*smoothstep(5.,14.,dist)*keep*smoothstep(0.,.4,g.a));   // mown lawns still have a pile
  // The sward: a low, dense mat of leaning turf under the tall blades, so no smooth ground shows between them up close.
  if (uSward > .5) h = mix(.12,.32,aRnd.z*aRnd.z)*mix(.65,1.3,ch)*keep*smoothstep(0.,.4,g.a);
  if (cl < .75) h = min(h, mix(.05,.12,aRnd.z)*mix(.75,1.2,ch));   // trimmed turf round the café tables
  float w = uWide*mix(.42,1.95,aRnd.w*aRnd.w*aRnd.w)*(1.+dist*.012)*(1.-t*t*.82)*mix(1.,.8,m.b);
  float ang = aRnd.x*6.283; vec2 lean = normalize(vec2(cos(ang),sin(ang))*.7 + vec2(cos(ca),sin(ca)));
  vec2 wind = windAt(vec3(xz.x,0.,xz.y)); float gust = length(wind);
  // Wind, habit and footsteps add up to one lean, then the blade bends once, as an arc of constant length.
  vec4 tr = trampleAt(xz); vec2 bow = lean*(mix(.3,1.05,aRnd.w)+uSward*.5)*(1.+1.1*step(.86,aRnd.x))*(1.-.7*tr.z) + wind*2.1*(1.-.8*tr.z) + tr.xy*2.7;
  h *= 1.-.45*smoothstep(.1,.6,tr.z)-.35*tr.w; if (dist < 16.) { float cap = max(headroom(vec3(xz.x,y,xz.y)), uSward*.2); w *= mix(.16,1.,max(uSward,min(1.,cap/max(h,.01)))); h = min(h, cap); } vec3 arc = arcBend(bow, t*h, h);
  float foot = 1.-smoothstep(0.,.3,t); w *= 1.-.55*foot;   // blades leave the ground narrow and in its colour
  vec3 view = normalize(vec3(uEye.x-xz.x,0.,uEye.z-xz.y)+1e-4); vec2 face = normalize(mix(vec2(-lean.y,lean.x), vec2(view.z,-view.x)*sign(dot(vec2(-lean.y,lean.x),vec2(view.z,-view.x))+1e-4), .55));
  vec3 p = vec3(xz.x,y-.02,xz.y); p += arc; p.xz += face*side*w*.5;
  // Rounded normals, tipped back toward the ground's so the field shades as one soft surface.
  vec3 bn = normalize(vec3(-lean.x*t*.8,1.,-lean.y*t*.8)); gN = normalize(gn*1.5 + bn*.45 + vec3(face.x,0.,face.y)*side*.42 + vec3(wind.x,0.,wind.y)*-.9*t);
  float hush = uNight*smoothstep(2.,8.,dist); gN = normalize(mix(gN, gn, .7*uNight+.22*hush));   // by night the field is one soft surface, near and far alike
  float far = smoothstep(18.,95.,dist); vec3 gc = g.rgb;
  #ifdef WIDE
  if (away) gc = mix(gc, dot(gc, vec3(.3,.6,.1))*vec3(1.02,1.16,.5), .85*smoothstep(.7,.95, gc.b/max(gc.g,.01)));   // where the ground wears its flowers' colour the blades between them stay green
  #endif
  float dry = m.g*mix(.6,1.2,aRnd.z)*(.35+.65*smoothstep(.35,.7,m.r));
  vec3 tip = mix(gc*vec3(1.42,1.2,1.12), vec3(.5,.46,.2), .24*(1.-m.a)); tip = mix(tip, vec3(.62,.5,.23), dry*.42); tip *= mix(vec3(.74,.93,1.12), vec3(1.2,1.06,.8), ch)*mix(.82,1.15,aRnd.w);
  vec3 root = gc*mix(mix(vec3(.36,.47,.46), vec3(.62,.68,.55), thatch), vec3(.72,.8,.78), max(far,m.b*.6));
  if (uSward > .5) { root = gc*vec3(.4,.52,.48); tip = mix(gc*mix(vec3(.9,1.05,.95),vec3(2.15,1.75,1.15),aRnd.x*aRnd.x), tip, .3); }
  #ifdef WIDE
  if (away) { tip = mix(tip, gc*mix(vec3(1.05,1.12,.9), vec3(1.85,1.6,1.), aRnd.z*aRnd.z)*mix(.8,1.2,ch), uSward*.6); root = mix(root, gc*vec3(.8,.88,.84), mix(.6, .4, uSward)); }   // on short downland turf a tuft starts in the ground's own colour
  #endif
  vG = mix(root, mix(tip, gc*1.12, far*.75), pow(t, mix(uSward > .5 ? .75 : 1.55,.7,far)));
  // Beyond the reach of real flowers a few blades carry their colours, so far banks still show drifts.
  vG = mix(vG, mix(vec3(.2,.15,.07), vec3(.5,.42,.2), t), step(.93,fract(aRnd.w*17.3+aRnd.x*5.1))*.7*(1.-far));   // last year's blades
  // Drifts of different grasses: blue-green fescue, lime meadow grass, ripe gold. Ragged edges, because each tuft chooses.
  float sw = drift(xz) + (ch-.5)*.3; vec3 hue = mix(vec3(.7,1.,1.1), vec3(1.), smoothstep(-.6,-.2,sw)); hue = mix(hue, vec3(1.2,1.12,.72), smoothstep(.1,.38,sw)); hue = mix(hue, vec3(1.5,1.14,.66), smoothstep(.55,.8,sw));
  vG *= mix(vec3(1.), hue, (.45+.55*t)*(1.-.75*m.a)*mix(1.,.8,far));
  float pool = smoothstep(-.35,.45,drift(xz.yx*.55+17.)+(ch-.5)*.35); vG *= mix(mix(vec3(.56,.68,.74),vec3(1.06,1.02,.94),pool), vec3(1.), max(far*.6, max(uSward*.6, m.b*.7)));   // the field has quiet dark stretches and bright ones
  vG *= mix(vec3(1.), vec3(.6,.76,.88), m.a*(1.-far*.7));   // under trees the floor drops into cool, deep green
  #ifdef WIDE
  if (away) { vG = mix(vG, gc*mix(.92,1.12,t), lawn*.55*(1.-uSward)); vG *= mix(vec3(1.), vec3(1.42,1.24,.66), lawn*.85*(1.-uNight)); vG = mix(vG, mix(gc*vec3(.62,.74,.78), vec3(.6,.5,.29)*mix(.85,1.25,aRnd.z), smoothstep(.35,1.,t+far*.3)*mix(.35,1.,aRnd.w)), stand*.78*(1.-uNight)*(1.-uSward*.35)); }
  #endif
  vG = mix(vG, gc*mix(.62,.42,m.a), foot*.75*(1.-far)*(1.-uSward));
  float dr = abs(sin(xz.x*.043+sin(xz.y*.031)*2.1)*cos(xz.y*.052+sin(xz.x*.027)*1.7)), fl = smoothstep(55.,95.,dist)*step(aRnd.y,.34)*(1.-smoothstep(.1,.24,dr))*(1.-m.a)*(1.-m.b);
  vG = mix(vG, aRnd.z<.4 ? vec3(.62,.6,.55) : aRnd.z<.75 ? vec3(.36,.27,.62) : vec3(.68,.5,.1), fl*t*.85);
  vG = mix(vG, vG*vec3(1.6,1.42,1.5)+vec3(.05,.055,.03), smoothstep(.06,.4,max(length(tr.xy),tr.z*.8))*(.25+.75*t));   // flattened blades show their paler backs
  { vec3 even = gc*mix(vec3(.8,.84,.8), vec3(.98,1.02,.94), t); vG = mix(vG, even, uNight*mix(.88,.94,hush)); }
  #ifdef WIDE
  if (away) vG = mix(vG, dot(vG, vec3(.3,.6,.1))*vec3(1.02,1.06,.62), .55*(1.-uNight))*mix(.86, 1., uNight);   // open downs in full sun: salt-bleached, not neon
  #endif
  vG *= 1. + gust*t*.95*(1.-m.a)*(1.-.6*uNight);                                              // gusts silver the meadow as they roll over
  vB = vec4(t, mix(max(mix(.35,1.,t),max(foot*.72,uSward*.86)),1.,far*.8), mix(.95,.35,far), side); vGn = gn; return vec4(p,1.); }`
export function createGrass(ctx: Ctx, scene: THREE.Scene) {
  const hq = ctx.quality === 'high' ? 1 : ctx.quality === 'medium' ? 0.62 : 0.26, reach = ctx.quality === 'high' ? 1 : ctx.quality === 'medium' ? 0.82 : 0.6
  const height = new THREE.DataTexture(heightGrid as Float32Array<ArrayBuffer>, GRID, GRID, THREE.RedFormat, THREE.FloatType); height.minFilter = height.magFilter = THREE.NearestFilter; height.needsUpdate = true
  const meadow = meadowMap(), S2 = Math.SQRT2
  const clear = new THREE.DataTexture(clearMask, 1024, 1024, THREE.RedFormat); clear.needsUpdate = true; let seen = clearVersion()
  const tex = (t: THREE.DataTexture) => { t.needsUpdate = true; return t }, clearOut = WIDE ? tex(new THREE.DataTexture(wideMask, WIDE_SIZE, WIDE_SIZE, THREE.RedFormat)) : null
  // What the ground outside the valley grows, the most in each eight metres: a tile on snow, rock or sand would be laid only for the shader to throw every blade away.
  const CELL = 8, NB = WIDE_SIZE / CELL, most = new Uint8Array(NB * NB); if (WIDE) { const im = wideColour().image as { data: Uint8Array; width: number }, W = im.width, f = NB / W; for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const v = im.data[(j * W + i) * 4 + 3], k = Math.floor(j * f) * NB + Math.floor(i * f); if (v > most[k]) most[k] = v } }
  const bare = (x: number, z: number, T: number) => { const c = (v: number) => Math.min(NB - 1, Math.max(0, Math.floor((v + WIDE_SIZE / 2) / CELL))), r = T / 2 + 1.5; for (let j = c(z - r); j <= c(z + r); j++) for (let i = c(x - r); i <= c(x + r); i++) if (most[j * NB + i] > 9) return false; return true }
  const wide = WIDE ? { uWideH: { value: tex(new THREE.DataTexture(wideGrid() as Float32Array<ArrayBuffer>, WGRID, WGRID, THREE.RedFormat, THREE.FloatType)) }, uWideG: { value: wideColour() }, uWideM: { value: wideMeadow() }, uWideC: { value: clearOut } } : {}
  const levels: { tile: number; per: number; seg: number; wide: number; r: number[]; sward?: number }[] = [
    { tile: 2, per: 215, seg: 3, wide: 0.016, r: [-2, -1, 5.9, 8.3] }, { tile: 4, per: 58, seg: 2, wide: 0.0395, r: [5.2, 7.6, 10.5, 14] }, { tile: 4, per: 60, seg: 1, wide: 0.045, r: [10.5, 14, 21, 27] },
    { tile: 10, per: 13, seg: 1, wide: 0.14, r: [19, 27, 62, 80] }, { tile: 24, per: 2, seg: 1, wide: 0.42, r: [56, 76, 150, 190] },
    ...(ctx.quality === 'low' ? [] : [{ tile: 2, per: 380, seg: 2, wide: 0.029, r: [-2, -1, 3.2, 4.6], sward: 1 }, { tile: 4, per: 165, seg: 1, wide: 0.056, r: [2.8, 4.4, 12, 16], sward: 1 }]),
  ]
  /** Tiles wholly inside the wood: beyond some forty metres trunks and undergrowth hide what grows on their floor. */
  const F = fields(), deep = new Map<number, boolean>(), under = (x: number, z: number, T: number) => { const k = Math.round(x * 2) * 65536 + Math.round(z * 2) + T * 4e9; let v = deep.get(k); if (v === undefined) { v = true; for (const u of [-0.5, 0, 0.5]) for (const w of [-0.5, 0, 0.5]) if ((Math.max(Math.abs(x), Math.abs(z)) > HALF ? forestIn : F.forest)(x + u * T, z + w * T) < 0.72) v = false; deep.set(k, v) } return v }
  for (const [li, L] of levels.entries()) {
    const geo = patch(L.tile, Math.round(L.tile * L.tile * L.per * hq), L.seg, 31 + li), far = L.r[3] * reach, near = Math.max(0, L.r[0] * reach), max = Math.ceil((far * 2 / L.tile + 3) ** 2 * 0.75), buf = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); buf.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('iTile', buf); geo.instanceCount = 0
    const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), own = { uTileSize: { value: L.tile }, uRange: { value: new THREE.Vector4(...L.r).multiplyScalar(reach) }, uWide: { value: L.wide / Math.sqrt(hq) }, uSward: { value: L.sward ?? 0 }, uHeight: { value: height }, uMeadow: { value: meadow }, uClear: { value: clear } }
    mat.onBeforeCompile = s => {
      const u = ctx.uniforms; Object.assign(s.uniforms, { uTime: u.uTime, uWind: u.uWind, uPlayer: u.uPlayer, uSunDir: u.uSunDir, uSkyColor: u.uSkyColor, uNight: u.uNight, uSunColor: u.uSunColor, uEye: shared.uEye, uGroundTex: groundUniforms.uGroundTex }, own, wide, trampleUniforms, giantUniforms)
      s.vertexShader = (WIDE ? '#define WIDE\n' : '') + s.vertexShader.replace('#include <common>', '#include <common>\n' + (WIDE ? GIANT_GLSL : '') + VERT).replace('#include <beginnormal_vertex>', 'vec4 bp = bladePos(); if (bp.w == 0.) { gl_Position = vec4(2.,2.,2.,1.); return; } vec3 objectNormal = gN;').replace('#include <begin_vertex>', 'vec3 transformed = bp.xyz;')
        .replace('#include <shadowmap_vertex>', '#if defined( USE_SHADOWMAP )\nworldPosition.xyz += uSunDir*.12;\n#endif\n#include <shadowmap_vertex>')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vG; varying vec4 vB; varying vec3 vGn; uniform vec3 uSkyColor, uSunColor; uniform float uNight; float gAo = 1., gThin = 0., gWrap = .3, gRamp = .3; vec3 gGlow = vec3(.95,.95,.5);\n${IGN}`)
        .replace('#include <map_fragment>', 'vec3 gg = mix(vec3(dot(vG,vec3(.3,.59,.11))), vG, 1.05)*mix(vec3(.85,.88,.92), vec3(.98,.93,.85), vB.x); float calm = 1.-.95*uNight; gg = mix(gg, mix(gg*vec3(1.2,1.06,.6), dot(gg,vec3(.3,.59,.11))*vec3(.90,1.07,.50), .85), uNight); diffuseColor.rgb = gg*(1.+calm*(.3*smoothstep(.75,1.,abs(vB.w))-.22*smoothstep(.3,0.,abs(vB.w)))*smoothstep(.4,.95,vB.z)); gAo = mix(mix(.5,1.,vB.y), .84, .92*uNight); gFill = 1.1; gThin = mix(vB.x*vB.z*.8, .25, .9*uNight); diffuseColor.rgb *= 1.+calm*.13*sign(vB.w)*smoothstep(.0,.12,abs(vB.w))*smoothstep(.4,.95,vB.z);')
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;').replace('#include <lights_lambert_pars_fragment>', LIGHT_GLSL)
    }
    mat.customProgramCacheKey = () => 'flora-grass'
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.userData.noReflect = true; mesh.name = `flora:grass${li}`; scene.add(mesh)
    const T = L.tile, rad = T * S2 / 2 + 0.75, a = buf.array as Float32Array
    onCull((pl, e) => {
      let n = 0; const n0 = Math.floor((e.x - far) / T), n1 = Math.floor((e.x + far) / T), m0 = Math.floor((e.z - far) / T), m1 = Math.floor((e.z + far) / T)
      for (let j = m0; j <= m1; j++) for (let i = n0; i <= n1; i++) {
        const x = (i + 0.5) * T, z = (j + 0.5) * T; const away = Math.abs(x) > HALF - 4 || Math.abs(z) > HALF - 4; if (away && (!WIDE || Math.abs(x) > WIDE_HALF - 16 || Math.abs(z) > WIDE_HALF - 16)) continue
        const gi = Math.round(z + HALF) * GRID + Math.round(x + HALF), y = away ? heightAt(x, z) : heightGrid[gi], d = Math.hypot(x - e.x, y - e.y, z - e.z); if (d - rad > far || d + rad < near || y < -1.5 || (away && Math.abs(x) > HALF + T && bare(x, z, T)) || (away && Math.abs(z) > HALF + T && bare(x, z, T)) || (d > 42 && T > 5 && under(x, z, T))) continue
        let out = false; const m = rad + (0.6) + d * 0.03; for (let k = 0; k < 4; k++) { const p = pl[k], q = p.normal; if (q.x * x + q.y * y + q.z * z + p.constant < -m) { out = true; break } } if (out || n >= max) continue
        a[n * 3] = i * T; a[n * 3 + 1] = j * T; a[n * 3 + 2] = Math.floor(noise(i * 7.31, j * 3.77) * 2.999); n++ }
      geo.instanceCount = n; mesh.visible = n > 0; buf.clearUpdateRanges(); buf.addUpdateRange(0, n * 3); buf.needsUpdate = true })
  }
  return () => { if (seen !== clearVersion()) { seen = clearVersion(); clear.needsUpdate = true; if (clearOut) clearOut.needsUpdate = true } }
}
