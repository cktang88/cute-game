import * as THREE from 'three'
import { uniforms, WIND_GLSL } from '../../core/uniforms.ts'
import { L } from './paint.ts'
import { CROWN_GLSL } from './crownlight.ts'
import { TILE_GLSL, grain, grit } from '../rock/grain.ts'
import { TRAMPLE_GLSL, trampleUniforms } from '../trample.ts'
/** Shared by all flora: the main camera position (also valid in shadow passes) and the painted layers. */
export const shared = { uGrain: grain, uGrit: grit, uEye: { value: new THREE.Vector3() }, uLayers: { value: null as THREE.Texture | null } }

export const NOISE_GLSL = /* glsl */`
float fh(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float fnoise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
 return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z); }`
/** Interleaved gradient noise: the dither used for LOD crossfades. */
export const IGN = 'float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056,.00583715)))); }'

/** How open a crown is at a point: 0 where it would hide the player or fill the lens, 1 where it is whole. Leaves and the fruit among them both follow it. */
export const GAP_GLSL = /* glsl */`
float crownGap(vec3 w, vec3 eye, vec3 player){ vec3 pd = player+vec3(0.,.55,0.)-eye; float pl = dot(pd,pd), t = dot(w-eye,pd)/max(pl,.01), g = smoothstep(1.4, 3.2, distance(eye,w));
  return pl < 200. && t > 0. && t < .95 ? g*smoothstep(.75, 1.9, distance(w,eye+pd*t)) : g; }`

const VERT = /* glsl */`
attribute vec4 iPos; attribute vec4 iRot; attribute vec4 aCol; attribute vec2 aUv; attribute vec3 aCorner; attribute vec4 aData;
uniform vec3 uEye; uniform vec4 uPlayer; uniform vec4 uLod; uniform float uBend, uNight; uniform vec2 uBody; uniform vec3 uSunDir;
varying vec4 vCol; varying vec2 vUv2; flat varying vec3 vInfo; flat varying vec2 vFade; varying vec3 vWp, vOp; varying vec4 vOpen;
${WIND_GLSL}${TRAMPLE_GLSL}${GAP_GLSL}
vec3 unpackTint(float f){ return vec3(floor(f/65536.), mod(floor(f/256.),256.), mod(f,256.))/127.5; }
// The seed also says that a plant has been picked (+2) and that only its cap takes the tint (+4), that its petals wear a colour of their own (+8) that they glow (+16), and that a double form stands in its place (+32); see picks.ts.
#define SEED mod(iRot.w, 2.)
#define PICKED (mod(iRot.w, 4.) > 1.5)
#define DRESSED (mod(iRot.w, 16.) > 7.5)
vec3 rotY(vec3 p, float a){ float c=cos(a), s=sin(a); return vec3(c*p.x+s*p.z, p.y, c*p.z-s*p.x); }
// 1 where something would stand between the camera and the player, or right in front of the lens: q is a point, r its half width.
float inWay(vec3 q, float r, float tall){ vec3 a = uEye, b = uPlayer.xyz+vec3(0.,.2,0.); vec2 d = b.xz-a.xz; float L = dot(d,d), e = distance(q.xz,a.xz);
  float lens = (1.-smoothstep(r*.5+.35,r*.5+1.1,e))*(1.-smoothstep(q.y+tall,q.y+tall*1.2+.3,a.y-.35)); if (L > 200. || L < .5) return lens;
  float t = dot(q.xz-a.xz,d)/L, h = distance(q.xz, a.xz+d*t), y = mix(a.y,b.y,clamp(t,0.,1.)), back = (1.-t)*sqrt(L);
  return max(lens, smoothstep(-.02,.06,t)*smoothstep(.1,.55,back+r*.3)*(1.-smoothstep(r+.35,r+.8,h))*(1.-smoothstep(q.y+tall,q.y+tall*1.2+.2,y))); }
vec3 plantPos(){
  float dist = distance(uEye, iPos.xyz); if (iRot.z > 50. && iRot.z < 500.) dist /= clamp(iPos.w,1.,1.35); // a taller tree keeps its detail for longer
  if (uBend > 1e-3) dist += SEED*1.2; // each plant changes its level at a distance of its own, never a whole patch at once
  vFade = vec2(1.-smoothstep(uLod.x,uLod.y,dist), 1.-smoothstep(uLod.z,uLod.w,dist));
  if (uLod.y <= 0.) vFade.x = 0.;
  float live = step(.001, vFade.y)*step(vFade.x, .999), s = iPos.w*live, grow = 1.;
  // Leaf cards never dither between levels: the new ones swell while the old ones shrink, each in its own moment.
  bool leafy = aData.w > 4.9 && aData.w < 5.99, face = aData.w < 4.9 && aCorner.z > .5;
  if (face || leafy) { float h = fract(dot(position, vec3(12.99,7.23,3.71)) + SEED*7.), last = step(uLod.w*.1, uLod.w-uLod.z);
    float a = uLod.y <= 0. ? 1. : smoothstep(0., .5, (dist/uLod.y-.9)*10. - h*.4), b = last > .5 ? vFade.y : 1.-smoothstep(0., .5, (dist/uLod.w-.9)*10. - .5 + h*.4 - .4);
    grow = a*b; s = iPos.w*step(.001, grow); vFade = vec2(0.,1.); }
  else if (uLod.w-uLod.z > uLod.w*.1) { s *= smoothstep(0., .8, vFade.y); vFade.y = 1.; }
  // Plants swap levels the same way, whole: the new one swells up inside the old one, which then sinks away. No dither pattern up close.
  if (uBend > 0. && !face && !leafy) { s *= smoothstep(0., .5, 1.-vFade.x)*smoothstep(0., .5, vFade.y); vFade = vec2(0.,1.); }
  if (uBend > 0.) s *= 1.-inWay(iPos.xyz, iPos.w*uBody.x, iPos.w*uBody.y);
  // Real flowers (blossom.ts, a bend too small to see): there only close by, never between the camera and the player.
  if (uBend > 0. && uBend < 1e-3) { float e = distance(uEye, iPos.xyz); vec3 pd = uPlayer.xyz+vec3(0.,.55,0.)-uEye; float pl = dot(pd,pd), t = dot(iPos.xyz-uEye,pd)/max(pl,.01); s = iPos.w*(1.-smoothstep(2.4,3.3,e))*smoothstep(.35,.8,e); if (pl < 200. && t > 0. && t < .95) s *= smoothstep(.5,1.,distance(iPos.xyz,uEye+pd*t)); }
  if ((PICKED && (abs(aData.w-3.) < .1 || abs(aData.w-4.2) < .05)) || iRot.w > 31.5) s = 0.;
  bool tree = iRot.z > 50. && iRot.z < 500.; float tall = tree ? .88+floor(iRot.z-100.)*.005 : 1., tip = tree ? fract(iRot.z)*.3 : iRot.z;
  float gd = fract(SEED*5.31); bool moonf = abs(aData.w-4.7) < .04; vec3 lp = rotY((moonf ? position + normal*aUv.y*.05*(1.-smoothstep(.45,.95,uNight+.12*sin(SEED*40.))) : position)*vec3(.86+.28*gd,tall,.86+.28*gd), iRot.x)*s; if (iRot.z > 500.) { float k = iRot.z-1000.; vec2 gr = vec2(floor(k/256.), mod(k,256.))/127.5-1.; lp.y += dot(gr, lp.xz); } else lp.xz += tip*lp.y*vec2(cos(SEED*40.), sin(SEED*40.));
  if (iRot.x > 6.2832 && aData.w < 4.9) { float k = floor(iRot.x/6.2831853)-1.; lp.y += dot(vec2(mod(k,64.), floor(k/64.))/31.5-1., lp.xz)*(1.-smoothstep(.1,1.1,lp.y)); } // the foot of a tree lies along the slope
  vec3 w = iPos.xyz + lp;
  vec2 g = windAt(vec3(iPos.x,0.,iPos.z) + lp*.35);
  w.xz += g*aData.x*s; w.y -= dot(g,g)*aData.x*s*.5;
  float ph = dot(position, vec3(3.1,2.3,4.7)) + SEED*30.;
  float gust = .35 + 1.6*length(g);
  w += vec3(sin(uTime*2.1+ph), cos(uTime*2.6+ph*1.3)*.6, sin(uTime*1.7+ph*.7))*aData.y*gust*s;
  // Whoever walked here pushed it over; it leans as an arc and keeps its length.
  if (uBend > 0. && lp.y > 0.) { vec4 tr = trampleAt(iPos.xz); vec2 a = tr.xy*uBend*1.25; if (dot(a,a) > 1e-4) { vec3 o = arcBend(a, lp.y, max(s*.9,.35)); w += vec3(o.x, o.y-lp.y, o.z); } }
#ifndef FLORA_DEPTH
  if (leafy) { float e = distance(uEye,w), g = crownGap(w, uEye, uPlayer.xyz); if (aCorner.z == 1. && e < 3.2) g = min(g, smoothstep(.7, 1.7, e)*(.45+.55*smoothstep(1.9, 3.2, e)));
    // The crown thins to scattered sprays and never to bare limbs; only the lens and the player's own outline stay clear.
    vec3 pd = uPlayer.xyz+vec3(0.,.55,0.)-uEye; float t = clamp(dot(w-uEye,pd)/max(dot(pd,pd),.01),0.,1.), some = step(.62, fract(dot(position, vec3(7.13,3.77,11.9))))*.62*smoothstep(1.5,2.8,e)*smoothstep(.35,.75,distance(w,uEye+pd*t));
    grow *= max(g, some); }
#endif
  if (leafy && aCorner.z == 1.) w += (vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*aCorner.x + vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*aCorner.y)*s*grow;
  else if (leafy) w += rotY(aCorner*vec3(.86+.28*gd,1.,.86+.28*gd), iRot.x)*s*grow;
  if (face) {
    vec3 R = vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), U = vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
    if (aCorner.z > 1.5) { U = vec3(0.,1.,0.); R = normalize(vec3(R.x,0.,R.z)+vec3(1e-4,0.,0.)); }
    grow *= smoothstep(.7, 3., distance(uEye, w));
    if (uBend <= 0.) grow *= 1.-inWay(w-vec3(0.,.5,0.), .35, 1.);
    float tw = aCorner.z > 1.5 ? 0. : sin(uTime*1.3+ph)*.05*gust, c = cos(tw), n = sin(tw); vec2 q = mat2(c,n,-n,c)*aCorner.xy*s*grow;
    w += R*q.x + U*q.y;
  }
  return w;
}`
export const COMMON_FRAG = /* glsl */`
precision highp sampler2DArray;
uniform sampler2DArray uLayers; varying vec4 vCol; varying vec2 vUv2; flat varying vec3 vInfo; flat varying vec2 vFade; varying vec3 vWp, vOp; varying vec4 vOpen;
${IGN}
vec4 layerTex(){
  vec2 q = vUv2*512.; vec2 dx = dFdx(q), dy = dFdy(q); float lod = max(0., .5*log2(max(dot(dx,dx),dot(dy,dy))));
  vec4 t = texture(uLayers, vec3(vUv2, vInfo.x)); t.a *= 1.+min(lod,4.)*.15; if (mod(vInfo.z, 4.) > 1.5 && t.r > t.g) t.rgb = vec3(.2,.36,.12)+t.r*.2; return t; }
vec3 triLayer(vec3 p, vec3 n, float layer){ vec3 b = pow(abs(n), vec3(4.)); b /= b.x+b.y+b.z;
  return texture(uLayers, vec3(p.zy,layer)).rgb*b.x + texture(uLayers, vec3(p.xz,layer)).rgb*b.y + texture(uLayers, vec3(p.xy,layer)).rgb*b.z; }
uniform vec3 uSunDir;
// Holes in the crown's shadow, read along the sunbeam so front and back agree.
bool dapple(vec3 p){ vec3 u = normalize(cross(uSunDir, vec3(.31,.02,.95))), v = cross(uSunDir, u); vec2 q = vec2(dot(p,u), dot(p,v)); vec2 w = q + .35*vec2(sin(q.y*2.3+1.), sin(q.x*2.7)); float a = sin(w.x*4.1+sin(w.y*1.7)*1.4)*sin(w.y*4.7+sin(w.x*1.3)*1.6), g = sin(q.x*.8+1.7)*sin(q.y*.7+.4), c = sin(w.x*9.3+w.y*4.)*sin(w.y*10.1-w.x*3.); return a*.75 + c*.3 + g*.45 > .5; }
// Levels hand over patch by patch on the plant itself, never in a screen of dots.
float patchy(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); vec4 a = vec4(0.); for (int k = 0; k < 4; k++) { vec2 o = vec2(float(k&1), float(k>>1)); vec3 q = i+vec3(o,0.); a[k] = mix(fract(sin(dot(q,vec3(12.99,78.23,37.72)))*4375.5), fract(sin(dot(q+vec3(0,0,1),vec3(12.99,78.23,37.72)))*4375.5), f.z); } return mix(mix(a.x,a.y,f.x), mix(a.z,a.w,f.x), f.y); }
void lodDiscard(){ if (vFade.y > .999 && vFade.x < .001) return; float n = .1+.8*patchy(vWp*1.7); if (n >= vFade.y || n < vFade.x) discard; }`

/** Snow has one blue in the shade, near or far, whatever green stands round it. */
export const SNOW_SHADE = 'float l = dot(outgoingLight, vec3(.25,.65,.1)); outgoingLight = mix(outgoingLight, l*vec3(1.1,1.0,.94), .5); outgoingLight = mix(l*vec3(.85,1.03,1.27)*1.1, outgoingLight, smoothstep(.28,.72,l)*(1.-uNight))*vec3(1.,.97,1.09);'
/** Trunks and boughs dissolve close to the lens, and where they stand between it and the player, as leaves and house walls do (critters, for the camera). */
const BARK_VEIL = /* glsl */`
void barkVeil(){ vec3 d = vWp-cameraPosition, p = uPlayer.xyz+vec3(0.,.5,0.)-cameraPosition; float L = length(p); if (L > 10.) return; float t = dot(d,p)/max(L*L,.01), r = length(d-p*t);
  float k = max(1.-smoothstep(.8,2.1,length(d)), (1.-smoothstep(.45,1.15,r))*step(0.,t)*step(t,.94))*(1.-smoothstep(8.,10.,L)); if (k > .01 && ign(gl_FragCoord.xy) < k*1.02) discard; }
// Snow opens in clean round holes instead, as if it had fallen there: dots would show on white.
void snowVeil(){ vec3 d = vWp-cameraPosition, p = uPlayer.xyz+vec3(0.,.5,0.)-cameraPosition; float L = length(p); if (L > 10.) return; float t = dot(d,p)/max(L*L,.01), r = length(d-p*t);
  float k = max(1.-smoothstep(.7,1.7,length(d)), (1.-smoothstep(.6,1.4,r))*step(0.,t)*step(t,.94))*(1.-smoothstep(8.,10.,L)); if (k > .01 && patchy(vWp*5.)*.8+.12 < k) discard; }
`

function patch(m: THREE.Material, lod: number[], bend: number, depth: boolean, body: [number, number]) {
  const own = { uLod: { value: new THREE.Vector4(...lod) }, uBend: { value: bend }, uBody: { value: new THREE.Vector2(...body) } }
  m.userData.lod = own.uLod.value
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime: uniforms.uTime, uWind: uniforms.uWind, uPlayer: uniforms.uPlayer, uSunDir: uniforms.uSunDir, uSkyColor: uniforms.uSkyColor, uNight: uniforms.uNight, uSunColor: uniforms.uSunColor }, shared, own, trampleUniforms)
    s.vertexShader = (depth ? '#define FLORA_DEPTH\n' : '') + s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT)
      .replace('#include <begin_vertex>', `vec3 transformed = plantPos(); vWp = transformed; vUv2 = aUv; vInfo = vec3(aData.z, aData.w, iRot.w); vCol = vec4(aCol.rgb*((mod(iRot.w, 8.) > 3.5 && abs(aData.w-4.) < .1) || abs(aData.w-4.25) < .1 ? vec3(1.) : unpackTint(iRot.y)), aCol.a); if (DRESSED) { bool petal = abs(aData.w-3.) < .1 || abs(aData.w-4.6) < .04; float top = max(aCol.r, max(aCol.g, aCol.b)); vCol.rgb = petal ? unpackTint(iRot.y)*(.55+.45*top) : aCol.rgb; if (petal && mod(iRot.w, 32.) > 15.5) vInfo.y = 4.6; } vOp = rotY(position, iRot.x)*iPos.w; vOpen = vec4(0.);
 if (aData.w > 4.9) { vCol.rgb = unpackTint(iRot.y); vOpen = vec4(rotY(aCol.rgb, iRot.x), aCol.a); }`)
    if (depth) {
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COMMON_FRAG).replace('#include <map_fragment>', 'if (vInfo.y > 5.99) { if (dapple(vWp)) discard; } else if (vInfo.y < .5 || vInfo.y > 2.5) { if (layerTex().a < .5) discard; }')
      return
    }
    s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', `vec3 objectNormal = rotY(normal, iRot.x);
        if (aData.w < 4.9 && aCorner.z > .5) { vec3 cr = vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), cu = vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vec2 k = aCorner.xy/max(length(aCorner.xy),1e-4); objectNormal = normalize(objectNormal + (cr*k.x + cu*k.y)*.38); }`)
      // Leaves look up shadow a little toward the sun, so a canopy shades the ground but not itself into noise.
      .replace('#include <shadowmap_vertex>', `#if defined( USE_SHADOWMAP )
        worldPosition.xyz += uSunDir*(aData.w > 4.9 ? iPos.w*7. : aCorner.z > .5 ? .15+iPos.w*6.*step(1.5,position.y) : .06);
        #endif
        #include <shadowmap_vertex>`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + TILE_GLSL + '\nuniform vec3 uSkyColor, uSunColor; uniform float uNight; float gAo = 1., gThin = 0., gWrap = 0., gRamp = 0.; vec3 gGlow = vec3(1.), gEmit = vec3(0.);\n' + COMMON_FRAG + NOISE_GLSL + CROWN_GLSL + BARK_VEIL)
      .replace('#include <map_fragment>', /* glsl */`
        lodDiscard(); vec4 tx = layerTex(); float mode = vInfo.y; vec3 wn = normalize(inverseTransformDirection(normalize(vNormal), viewMatrix)); vec3 alb = tx.rgb*vCol.rgb; if (mod(vInfo.z, 16.) > 7.5 && (abs(mode-3.) < .1 || abs(mode-4.6) < .04)) alb = vCol.rgb*(.4+.6*max(tx.r, max(tx.g, tx.b))); gAo = vCol.a; vec3 bump = vec3(0.);
        if (mode > .5 && mode < 2.5) barkVeil(); else if (abs(mode-4.25) < .1) snowVeil();
        if (mode > 4.9) crownSurface(tx, wn, alb, gAo); else
        if (mode < .5 || (mode > 2.5 && mode < 4.9)) { if (tx.a < .5) discard; if (distance(vWp, cameraPosition) < .4) discard; }
        // Real blades and petals carry uv.x in 2..3 across and 0..1 along: a midrib with side veins, or a fan of fine ones.
        if (mode < 4.4 && vUv2.x > 1.5 && vInfo.x < .5) { vec2 q = vec2((vUv2.x-2.5)*2., vUv2.y); float m = abs(q.x), aw = fwidth(q.y*7.)+.02;
          if (mode < .5) { float rib = 1.-smoothstep(.03,.1+fwidth(m),m), s1 = abs(fract(q.y*6.5-m*1.5)-.5)*2., sv = smoothstep(.72,.98,s1)*(1.-smoothstep(.25,.9,aw)); alb *= .9*mix(.93,1.1,smoothstep(.0,.8,1.-s1)); alb = mix(alb, alb*1.5+vec3(.03,.045,.01), max(rib,sv*.6)); gGloss = .3;
            // Lived-in leaves: blotches between the veins, a paler or browner margin, and a bite of rust here and there.
            float bl = fnoise(vec3(q.x*2.5+vWp.x*2., q.y*5., vWp.z*2.+q.y*2.)); alb *= .8+.42*bl; alb = mix(alb, vec3(.42,.27,.09), .55*smoothstep(.72,1.,m)*smoothstep(.45,.75,bl)*smoothstep(.35,1.,q.y)); }
          else if (mode > 2.5 && mode < 3.5) { float fine = 1.-smoothstep(.1,.4,fwidth(q.x)*3.), f = smoothstep(.8,1.,abs(sin(q.x*15.+sin(q.y*4.+q.x*3.)*.35)))*(.4+.6*fnoise(vec3(q.x*6.,q.y*2.,vWp.x*3.)))*smoothstep(.04,.25,q.y)*smoothstep(1.,.7,q.y)*fine; alb *= 1.-.3*f;
            alb *= mix(vec3(.5,.41,.46), vec3(.95,.94,.92), smoothstep(-.02,.45,q.y)); alb *= 1.+.16*smoothstep(.5,1.,q.y); alb *= 1.-.22*smoothstep(.45,.0,m)*smoothstep(.95,.3,q.y);                                  // a shaded throat, paler to the rim
            float e = max(m, smoothstep(.0,1.,q.y)*1.0), rim = smoothstep(.9,.97,e)*fine; alb *= 1.-.3*smoothstep(.7,.88,e)*(1.-rim)*fine; alb *= 1.+.45*rim;        // the edge has a thickness: a line of light with its own shadow inside
            alb *= .93+.14*fnoise(vec3(q.x*3.+vWp.x*4., q.y*3., vWp.z*4.)); alb *= 1.+.14*smoothstep(.65,1.,m); gGloss = .12; } }
        if (mode < .5) { alb = mix(vec3(dot(alb,vec3(.3,.59,.11))), alb, .85)*vec3(.89,.87,.89); gThin = 1.; gWrap = .2; gRamp = 1.; gGlow = vec3(1.1,1.05,.5); }
        else if (mode > 2.5 && mode < 3.5) { if (vInfo.x < .5) alb *= vUv2.x > 1.5 ? 1. : .92+.12*fnoise(vWp*30.); gThin = vUv2.x > 1.5 ? .5 : .9; gWrap = vUv2.x > 1.5 ? .3 : .55; gAo = mix(1.,gAo,.7); gGlow = vec3(1.1,.95,.95); }
        else if (mode > 4.5 && mode < 4.9) { gThin = .8; gWrap = .5; if (mode > 4.65) { alb *= mix(vec3(.3,.42,.24), vec3(.6), uNight); gEmit = alb*uNight*mix(.4,1.,gAo)*.5; } else { alb = mix(alb, vec3(dot(alb,vec3(.33)))*vec3(1.1,1.2,1.3), .3*uNight); gEmit = alb*uNight*alb*mix(.35,1.,gAo)*1.7; } }
        // By night colours sink a little toward moonlight, pale things most: no white dots, no turquoise.
        if (uNight > 0. && (mode < .5 || (mode > 2.5 && mode < 3.5))) { float lm = dot(alb, vec3(.25,.6,.15)); alb = mode < .5 ? mix(alb, mix(alb*vec3(1.2,1.04,.65), lm*vec3(.85,1.1,.48), .75), uNight) : mix(alb, vec3(lm), .1*uNight)*mix(vec3(1.), vec3(1.2,1.2,.74), uNight*smoothstep(.45,.15,1.-min(alb.r,min(alb.g,alb.b))/max(max(alb.r,max(alb.g,alb.b)),1e-3)));   // white petals read as cool cream under a violet moon
          float cap = mode < .5 ? .075 : mix(.2, .08, smoothstep(8.,30.,length(vViewPosition))); alb *= mix(1., cap/max(lm,cap), uNight*(mode < .5 ? .8 : .88)); gGloss *= 1.-.6*uNight; if ((vInfo.x > 1.5 && vInfo.x < 3.5) || abs(vInfo.x-${L.seedhead}.) < .5) alb *= 1.-.48*uNight; }
        if (abs(mode-4.) < .1) alb *= 1.-.35*uNight;
        if (abs(mode-4.25) < .1) { alb *= vec3(.62,.62,.65)*(.9+.1*fnoise(vWp*3.1)+.1*fnoise(vWp*34.)*(1.-smoothstep(4.,14.,length(vViewPosition)))); gAo = mix(1.,gAo,.7); gWrap = .3; gThin = 0.; }
        if (mode > .5 && mode < 2.5) {
          float near = 1.-smoothstep(14.,30.,length(vViewPosition)), n1 = fnoise(vWp*2.3), n2 = fnoise(vWp*9.), hgt = texture(uLayers, vec3(vUv2, vInfo.x), 2.).g*1.4;
          vec3 gStone = vec3(0.); float mossy, pile = fnoise(vWp*vec3(46.,mode>1.5?46.:17.,46.))*.5+fnoise(vWp*90.+3.)*.3*near; vec3 mt = mode > 1.5 ? mix(triLayer(vWp*1.7, wn, 30.), triLayer(vWp.zxy*.61+.3, wn, 30.), .3+.4*n1) : mix(triLayer(vWp*3.9, wn, 30.), triLayer(vWp.zxy*1.05+.3, wn, 30.), .35); float fz = mt.g, edge = (fz-.28)*.45;
          if (mode < 1.5) { float turnN = fnoise(vWp*vec3(.8,.35,.8)+11.), calm = smoothstep(.45,.75,fnoise(vWp*vec3(1.3,.6,1.3)+3.)); vec2 uv2 = vUv2*vec2(.47,.31)+vec2(turnN*.5,.37); vec3 wide = texture(uLayers, vec3(uv2, vInfo.x)).rgb, mean = textureLod(uLayers, vec3(vUv2, vInfo.x), 7.).rgb;
            float two = smoothstep(.38,.62,turnN); vec3 bk = mix(tx.rgb, wide, two); hgt = mix(hgt, texture(uLayers, vec3(uv2, vInfo.x), 2.).g*1.8, two)*(1.-.5*calm); alb = mix(bk, mean, abs(vInfo.x-24.) < .5 ? .72+.2*calm : .2+.45*calm)*vCol.rgb; }
          if (mode < 1.5 && abs(vInfo.x-24.) < .5) { float rg = fnoise(vWp*vec3(6.,40.,6.)+n1*4.)*.55+fnoise(vWp*vec3(34.,8.,34.))*.45; rg = mix(rg, fnoise(vWp*vec3(24.,5.,24.)), smoothstep(.35,.65,n1)); alb *= mix(1., .82+.36*rg, (.4+.6*near)*(1.-.5*uNight)); hgt += rg*.9*(1.-.75*uNight); }
          if (mode > 1.5) { float n3 = fnoise(vWp*.9+7.), strata = fnoise(vec3(vWp.x*.7,vWp.y*4.,vWp.z*.7)); hgt = n2*.5+n1*.5+strata*.4+fnoise(vWp*26.)*.22*near;
            // the same stone as the cliffs': one tile, one palette, light above and cool below
            float Y = vWp.y+fnoise(vWp*.16)*2.6+vWp.x*.10-vWp.z*.06, by = clamp((vCol.a-.5)*2.,0.,1.); float d1; float clus = smoothstep(.42,.66,fnoise(vec3(vWp.x*1.1,vWp.y*4.2,vWp.z*1.1)+13.)), nearP = near*(.22+.95*clus); /* grain and pits gather along a bed */
            bool hewn = mode > 2.2 && wn.y < .82; vec3 hT = normalize(vec3(wn.z,0.,-wn.x)+vec3(1e-4,0.,0.)), hB = cross(wn,hT); /* a stone cut by hand wears its grain along each face, not thrown on from the side */
            vec4 s1 = hewn ? sWorn(vec3(dot(vOp,hT),0.,0.), vec3(0.,0.,1.), dot(vOp,hB), 0., fnoise(vWp*.22+50.), fnoise(vWp*vec3(.42,.6,.42)+20.), nearP, distance(vWp, cameraPosition), d1) : sWorn(vWp, wn, Y, 0., fnoise(vWp*.22+50.), fnoise(vWp*vec3(.42,.6,.42)+20.), nearP, distance(vWp, cameraPosition), d1); if (hewn) s1.xyz = hT*s1.x+hB*s1.y; vec3 sn = normalize(wn-s1.xyz); gStone = s1.xyz;
            alb = mix(mix(vec3(.093,.107,.223), vec3(.332,.323,.337), smoothstep(-.5,0.,sn.y)), vec3(.585,.520,.410), smoothstep(.16,.74,sn.y)); alb = mix(alb, vec3(.462,.332,.216), smoothstep(.42,.75,fnoise(vWp*.16+31.))*.45)*(1.+s1.w*.5)*(1.-.42*d1)*(.92+.16*smoothstep(.42,.48,fnoise(vWp*vec3(1.1,1.9,1.1)+60.)*.6+fnoise(vWp*vec3(4.1,6.,4.1))*.4))*mix(.55,.72,n3);
            alb *= mix(vec3(.72,.76,.98), vec3(1.13,1.07,.96), smoothstep(-.15,.55,dot(sn,uSunDir))); alb *= mix(vec3(.46,.62,.42), vec3(1.), smoothstep(0.,.45,by+(n1-.5)*.3));
            if (mode > 2.2) { alb *= vCol.r; alb = mix(vec3(dot(alb,vec3(.3,.55,.15)))*vec3(1.05,1.,.98), alb, .86); } // every plane a shade of its own, and greyer than the sand
            { float w = clamp(vUv2.y*2.-1., 0., 1.), raw = clamp(1.-vUv2.y*2., 0., 1.); alb *= 1.+.34*w*smoothstep(-.35,.45,wn.y)*(.55+.9*n2); alb = mix(alb, alb*vec3(1.22,1.10,.96)+vec3(.015,.009,.0), raw); gEmit = alb*uSkyColor*vec3(.46,.58,.36)*(1.-smoothstep(-.1,.35,dot(sn,uSunDir)))*(1.-uNight)*(1.-by)*smoothstep(.55,-.2,sn.y); } // the grass throws its green up; worn edges carry the light; a fresh break is paler and warmer
            float li = smoothstep(.56,.64,fnoise(vWp*.42+90.)*.7+fnoise(vWp*2.7+11.)*.3+s1.w*.4); alb = mix(alb, vec3(.42,.45,.24), li*.35);
            mossy = .9*smoothstep(.50,.72,vUv2.x*.84+(n1-.5)*.85+(n2-.5)*.20+edge*.45)*smoothstep(.15,.45,wn.y); /* where water would stand, never a wash over a whole face */ }
          else { pile = fnoise(vWp*vec3(46.,17.,46.))*.5+fnoise(vWp*vec3(90.,38.,90.)+3.)*.3*near+fz*.35; float streak = fnoise(vWp*vec3(13.,3.6,13.)+n1*2.), tuft = mix(.5, fnoise(vWp*vec3(52.,34.,52.))*.6+fnoise(vWp*vec3(120.,80.,120.))*.4, near); mossy = smoothstep(.5-.05*uNight,.66+.06*uNight, (1.-vCol.a) + (n1-.5)*.3+(streak-.5)*.45+(tuft-.5)*mix(1.15,.35,uNight)+(pile-.5)*.3 + wn.y*.15); } alb *= mix(1., .6, smoothstep(.3,.6,mossy)*(1.-smoothstep(.6,.95,mossy)));
          if (mode < 1.5) { gAo = 1.; float k1 = abs(fnoise(vWp*vec3(7.,2.6,7.)+n1*2.)-.5)*2., k2 = abs(fnoise(vWp*vec3(19.,8.,19.)+n2)-.5)*2., crk = mix(.8, smoothstep(.02,.3,k1), .25+.75*near)*mix(1.,smoothstep(.0,.35,k2),.7*near); crk = mix(crk, .74, .55*smoothstep(.45,.75,fnoise(vWp*vec3(1.3,.6,1.3)+3.))); crk = mix(.72, crk, abs(vInfo.x-22.) < .5 || abs(vInfo.x-25.) < .5 ? 1. : .22); if (vInfo.x > 50.5) { float c1 = abs(fnoise(vWp*vec3(9.,.55,9.)+n1)-.5)*2., c2 = abs(fnoise(vWp*vec3(30.,1.6,30.)+n2)-.5)*2.; crk = mix(.3,1.,smoothstep(.03,.34,c1))*mix(1.,mix(.6,1.,smoothstep(0.,.4,c2)),.35+.65*near)*.95; } alb = mix(vec3(dot(alb,vec3(.35,.5,.15))), alb, .72)*mix(vec3(.72,.68,.74),vec3(1.62,1.56,1.46),crk)*(.85+.4*n1); hgt = hgt*.6+crk*.9; gEmit = alb*(uSkyColor*vec3(.42,.38,.36)+uSunColor*vec3(.09,.075,.05))*(1.-.93*uNight)*(1.-smoothstep(.3,.6,mossy)*.6) + alb*uNight*vec3(.05,.055,.095); }
          vec3 moss = mix(vec3(.045,.12,.055),vec3(.27,.38,.09), clamp(fz*.55+n1*.45+n2*.25+wn.y*.24-.1,0.,1.)); { float c = clamp(fnoise(vWp*3.1+5.)*.5+n2*.4+pile*.95+wn.y*.12-(mode > 1.5 ? .36 : .56),0.,1.); moss = mix(mix(vec3(.012,.04,.022),vec3(.075,.135,.028),smoothstep(0.,.45,c)),vec3(.25,.32,.075),smoothstep(.4,1.,c)); }
          alb = mix(alb, moss, mossy); if (mode < 1.5) alb *= mix(.38,1.,smoothstep(-.05,.5,vOp.y+(n1-.5)*.2)); hgt = mix(hgt, mode < 1.5 ? pile*1.6+n2*1.1 : pile*1.2+n2*.9, mossy);
          vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), N0 = normalize(vNormal); vec3 r1 = cross(py,N0), r2 = cross(N0,px); float det = dot(px,r1);
          bump = -sign(det)*(dFdx(hgt)*r1+dFdy(hgt)*r2)*near*(mode>1.5?.034:.06)/max(abs(det),1e-9); bump *= min(1., mix(1.3, mode < 1.5 ? .42 : 1.3, uNight)/max(length(bump),1e-4));   // by night a crest that catches the moon alone is a white fleck
          if (mode > 1.5) bump = bump*mossy-(viewMatrix*vec4(gStone,0.)).xyz*(1.-.8*mossy);
          if (mode < 1.5) bump *= (1.-.6*mossy)*(1.-.25*uNight);
          gThin = mode > 1.5 ? mossy*.12 : max(mossy*.25, .16); /* no light goes through stone */ gWrap = mossy*.3; if (mode < 1.5) gRim = .35; }
        diffuseColor.rgb = alb;`)
      .replace('#include <opaque_fragment>', /* glsl */`if (abs(vInfo.y-4.25) < .1) { ${SNOW_SHADE} } // snow has one blue in the shade, whatever green stands round it
#include <opaque_fragment>`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += gEmit;')
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal + bump); if (uNight > 0. && vInfo.x < .5 && vInfo.y < 1.) normal = normalize(mix(normal, normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), .92*uNight)); vec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_lambert_pars_fragment>', CROWN_LIGHT)
  }
  m.customProgramCacheKey = () => 'flora' + (depth ? 'D' : 'C')
}
/** Wrapped diffuse plus light coming through leaves and petals when you look toward the sun. */
export const LIGHT_GLSL = /* glsl */`
varying vec3 vViewPosition; float gGloss = 0., gFill = 0., gOnce = 1., gRim = 1.;
struct LambertMaterial { vec3 diffuseColor; float specularStrength; };
void RE_Direct_Lambert(const in IncidentLight directLight, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 gc, const in LambertMaterial material, inout ReflectedLight reflectedLight){
  float nl = dot(gn, directLight.direction), d = saturate((nl+gWrap)/(1.+gWrap)); d *= mix(1., d, gWrap*.6);
  float back = saturate(-dot(gv, directLight.direction)); float thru = gThin*(pow(back,4.)*.95 + .3*saturate(.35-nl))*mix(.4,1.,gAo);
  vec3 c = directLight.color*RECIPROCAL_PI*mix(vec3(1.+.7*gThin*d),mix(vec3(.85,1.05,1.),vec3(1.92,1.78,1.32),d),gRamp);
  c *= mix(vec3(1.),vec3(1.,.93,.97),gRamp); c *= 1.-uNight*smoothstep(.15,.25,gThin)*(.2+.68*gRamp);   // leaves do not cut each other up with moon shadows
  if (gGloss > 0.) { float sp = pow(saturate(dot(gn, normalize(directLight.direction+gv))), 26.); reflectedLight.directDiffuse += directLight.color*sp*gGloss*.16*(1.-.7*uNight); }
  reflectedLight.directDiffuse += c*material.diffuseColor*(d*mix(.38,1.,gAo)) + c*material.diffuseColor*gGlow*thru; }
void RE_IndirectDiffuse_Lambert(const in vec3 irradiance, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 gc, const in LambertMaterial material, inout ReflectedLight reflectedLight){
  // Leaves pass skylight down through the canopy, so shade under trees glows instead of going black.
  vec3 leafy = gThin*uSkyColor*mix(vec3(.62,.62,.6),vec3(.62,.86,.5),gRamp)*(.1+1.05*pow(gAo,1.4))*(1.-.92*uNight) + gThin*uSunColor*mix(vec3(.5,.44,.42),vec3(.4,.5,.08),gRamp)*gAo*gAo*(1.-.95*uNight);
  leafy += gFill*uSkyColor*vec3(.5,.85,.95)*(1.-.9*uNight);
  if (gGloss > 0.) reflectedLight.indirectDiffuse += gOnce*uSkyColor*gGloss*.05*pow(1.-saturate(dot(gn,gv)),2.)*gAo*(1.-.9*uNight);
  // Moonlight keeps a readable blue floor under the trees at night.
  leafy += uNight*mix(mix(vec3(.31,.33,.60),vec3(.38,.41,.70),gThin), vec3(1.38,1.5,1.25), smoothstep(0.,.25,gRamp))*(1.+1.7*(1.-smoothstep(0.,.25,gRamp))*smoothstep(.2,.45,gThin))*(.35+.65*gAo)*(.6+.4*gn.y)*(1.+1.*gRamp);
  float rim = pow(1.-saturate(dot(gn,gv)),3.)*saturate(gn.y+.5); float green = smoothstep(0.,.25,gRamp); reflectedLight.indirectDiffuse += gOnce*uNight*rim*vec3(.045,.05,.11)*gAo*(1.-green)*gRim;
  // This runs again for lamps, for the moon's side and near the player (atmos.ts): the floor belongs to the first call only.
  leafy *= gOnce; vec3 sky = irradiance*mix(vec3(1.), vec3(.95,1.12,.5), uNight*green*gOnce); gOnce = 0.;
  reflectedLight.indirectDiffuse += (sky+leafy)*BRDF_Lambert(material.diffuseColor)*mix(vec3(.3,.46,.6),vec3(1.),gAo)*mix(vec3(1.),vec3(.8,.96,1.08),gRamp); }
#define RE_Direct RE_Direct_Lambert
#define RE_IndirectDiffuse RE_IndirectDiffuse_Lambert
`
/** The same, with crowns (sprays and hulls) lit their own way. */
export const CROWN_LIGHT = LIGHT_GLSL.replace('  float nl', '  if (gCrown > .5) { reflectedLight.directDiffuse += crownSun(directLight.direction, directLight.color, gn, gv); return; }' + '\n  float nl').replace('  // Leaves pass', '  if (gCrown > .5) { reflectedLight.indirectDiffuse += crownSky(irradiance, gn, gv); return; }' + '\n  // Leaves pass')
const cache = new Map<string, THREE.Material>()
export function floraMaterial(lod: number[], bend = 0, depth = false, body: [number, number] = [0.5, 1.2]): THREE.Material {
  const k = lod.join() + bend + depth + '|' + body.join(); let m = cache.get(k)
  if (!m) { m = depth ? new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }) : new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); patch(m, lod, bend, depth, body); cache.set(k, m) }
  return m
}
