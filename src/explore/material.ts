/** One material for nearly everything we build. The surface (wood, stone, plaster...) is a vertex attribute,
 *  so a whole village can be a single draw call. Patterns are procedural, evaluated in local metres. */
import { GAP_GLSL } from '../world/flora/material.ts'
import { pictureOnly } from '../core/onCard.ts'
import * as THREE from 'three'
import { LIT, uLit } from './lanes.ts'
import { FUSED_AT, fusable } from '../core/fuse.ts'
import { uniforms, WIND_GLSL } from '../core/uniforms.ts'
import { seeThrough, uVeil, VEIL_GLSL } from '../critters/veil.ts'

/** Surface ids for aMat.x */
export const S = { plain: 0, wood: 1, stone: 2, plaster: 3, cloth: 4, metal: 5, ashlar: 6, window: 7, glow: 8, bark: 9, travertine: 10, thatch: 11, fungus: 12, silk: 13, /** for the smallest creatures: wool felt, a painted glaze a little worn, a wing one sees through */ felt: 14, glaze: 15, gauze: 16 } as const
export type Surf = keyof typeof S

const NOISE = /* glsl */`
float xh(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float xn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(xh(i),xh(i+vec3(1,0,0)),f.x),mix(xh(i+vec3(0,1,0)),xh(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(xh(i+vec3(0,0,1)),xh(i+vec3(1,0,1)),f.x),mix(xh(i+vec3(0,1,1)),xh(i+vec3(1,1,1)),f.x),f.y),f.z); }
float xf(vec3 p){ return xn(p)*.55 + xn(p*2.13+7.1)*.29 + xn(p*4.4+3.7)*.16; }
`
export type UberKind = 'static' | 'creature'
function patch(m: THREE.MeshStandardMaterial, kind: UberKind) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uVeil, uLit, uTime: uniforms.uTime, uWind: uniforms.uWind, uNight: uniforms.uNight, uGolden: uniforms.uGolden, uSkyColor: uniforms.uSkyColor, uSunDir: uniforms.uSunDir, uSunColor: uniforms.uSunColor })
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', /* glsl */`#include <common>
${kind === 'creature' ? '' : WIND_GLSL}
${FUSED_AT}
attribute vec4 aMat; attribute vec2 aUv; varying vec4 vMt; varying vec2 vM; varying vec3 vOp; varying vec3 vWn;
${kind === 'creature' ? 'attribute vec3 aAnim; uniform float uTime;' : `uniform vec4 uLit[${LIT}];`}`)
      .replace('#include <beginnormal_vertex>', /* glsl */`#include <beginnormal_vertex>
${kind === 'creature' ? /* glsl */`
float wing = step(50., aUv.x), tail = step(50., aUv.y);
float fa = wing * aAnim.x * sign(position.x); float fc = cos(fa), fs = sin(fa);
objectNormal.xy = mat2(fc, fs, -fs, fc) * objectNormal.xy;` : ''}`)
      .replace('#include <color_vertex>', kind === 'creature' ? /* glsl */`vColor = vec4(color.rgb, 1.);
#ifdef USE_INSTANCING_COLOR
 vColor.rgb *= mix(vec3(1.), instanceColor.rgb, smoothstep(.55, .85, min(color.r, min(color.g, color.b)))); // only white takes the dye
#endif` : '#include <color_vertex>')
      .replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
${kind === 'creature' ? /* glsl */`
transformed.xy = mat2(fc, fs, -fs, fc) * transformed.xy; transformed *= 1. - wing * step(aAnim.x, -1.3); // folded away
transformed.x += tail * aAnim.y * (-position.z) ;` : /* glsl */`
if (aMat.y < 0.) { vec3 wp_ = (FUSED_AT*vec4(transformed,1.)).xyz; vec2 w_ = windAt(wp_); transformed.xz += w_ * -aMat.y; transformed.y += sin(uTime*2.3 + wp_.x*2. + wp_.z*1.7)*.03*aMat.y; }`}
vMt = aMat; vM = aUv; vOp = position; ${kind === 'creature' ? '' : 'if (aMat.w < -9.) { int k_ = int(-aMat.w*.1); vMt.w = (aMat.w + float(k_)*10.)*uLit[k_/4][k_ - k_/4*4]; } // a lamp of the lanes, which may be out'}
vec3 wn_ = objectNormal;
#ifdef USE_INSTANCING
 wn_ = mat3(instanceMatrix) * wn_; vOp += vec3(float(gl_InstanceID) * 3.7);
#endif
vWn = normalize(mat3(FUSED_AT) * wn_);`)
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', /* glsl */`#include <common>
varying vec4 vMt; varying vec2 vM; varying vec3 vOp; varying vec3 vWn; uniform float uTime, uNight, uGolden; uniform vec3 uSkyColor, uSunDir, uSunColor;
${NOISE}
float tuft(vec3 p) { float a = xn(p*13.+5.), b = xn(p*29.+1.), c = xn(p*61.); return a*.5 + b*.32 + c*.18; } // cushions, and the ragged tips on them
float mossAt(vec3 p, float d) { if (vMt.y > 0. && vMt.x > 1.5 && vMt.x < 2.5) { // on worked stone: thick in some places, worn through to the stone in others, never a coat of paint
    float up = max(vWn.y, 0.), lie = xf(p*1.25+17.), bare = xf(p*2.6+70.); return smoothstep(0., .16, vMt.y*1.2 + up*.40*min(1.,vMt.y*3.) - .58 - (lie-.5)*1.7 - smoothstep(.44,.66,bare)*(.30+.45*up) + (tuft(p)-.5)*mix(.35,.95,d)); }
   return vMt.y <= 0. ? 0. : smoothstep(.0, .22, vMt.y*1.25 + vWn.y*.42*min(1.,vMt.y*3.) - .55 - (mix(xf(p*1.25+17.), xf(vec3(p.x*1.7,p.y*.45,p.z*1.7)+17.), .55)-.5)*1.5 + (xn(p*9.+3.)-.5)*.30 + (xn(p*31.)-.5)*.16*d); }
float reliefAt(float id, vec3 p, vec2 M, float d) { float h = 0.;
  if (id > 1.5 && id < 2.5) { vec3 wp = p + (xf(p*1.1+3.)-.5)*1.3; float cr = (1.-smoothstep(.0,.006,abs(xf(wp*.8+40.)-.5)))*smoothstep(.5,.7,xn(p*.8+9.)); h = xf(p*2.3)*.05 + xn(p*19.)*.005 - cr*.012; }
  else if (id > 8.5 && id < 9.5) { float w = xf(vec3(M.x*.75, M.y*.9, 2.))*.55, r = abs(fract(M.y*2.1 + w) - .5)*2., rr = abs(fract(M.y*4.7 + w*2.3 + .55*xn(vec3(M.x*2.,M.y*3.,6.))) - .5)*2., bk = smoothstep(.62,.75,xn(vec3(M.x*5., M.y*3.2+w, 12.)));
    h = smoothstep(.0,.34,r)*(.72+.28*smoothstep(0.,.3,rr))*(1.-.5*bk)*.04 + xn(vec3(M.x*2.4, M.y*17., 3.))*.008; }
  float g = mossAt(p, d); if (g > 0.) h = mix(h, h*.4, g) + g*(.018 + .018*xf(p*3.4+2.) + .030*tuft(p)*d); return h*d; }
float gH, gR, gMo; vec3 gEm;
${VEIL_GLSL}`)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
veil(); // critters: what stands between the lens and the hero opens softly
{
  float id = floor(vMt.x + .5), px = length(fwidth(vOp)), det = 1. - smoothstep(.02, .16, px); vec3 p = vOp;
  vec3 c = diffuseColor.rgb; gH = 0.; gR = vMt.z; gEm = vec3(0.);
  float big = xf(p*.55 + 11.);
  if (id < .5) { float n = xf(p*7.); c *= .80 + .40*n; c *= 1. - .22*smoothstep(.66,.74,xn(p*31.))*det; c = mix(c, c*vec3(1.08,.98,.86), smoothstep(.45,.7,xf(p*2.1+4.))*.6); gR = clamp(gR + (n-.5)*.35, .05, 1.); gH = n*.004*det; }
  else if (id < 1.5) { // wood: grain along u, silvered where big noise says so
    float g = xn(vec3(vM.x*.9, vM.y*22., 1.) + 5.), k = xn(vec3(vM.x*.6, vM.y*5., 4.));
    float ring = sin((vM.y*26. + k*7. + sin(vM.x*1.3)*.7)); 
    c *= mix(1., .74 + .34*g + .07*ring, det); c = mix(c, vec3(dot(c, vec3(.35,.45,.2)))*vec3(1.05,1.05,1.0), .28*smoothstep(.45,.75,big));
    gH = (g*.6 + ring*.12)*.011*det; }
  else if (id < 2.5) { // field stone
    float n = xf(p*2.3), f = xn(p*19.); c *= .72 + .5*n; c *= mix(1., .86 + .28*f, det);
    float li = smoothstep(.62,.72,xf(p*1.4+31.)); c = mix(c, c*vec3(1.16,1.13,.86)+vec3(.05,.055,.02), li*.7);
    vec3 wp = p + (xf(p*1.1+3.)-.5)*1.3; float cn = abs(xf(wp*.8+40.)-.5), cr = (1.-smoothstep(.0,.006,cn))*smoothstep(.5,.7,xn(p*.8+9.));
    float fc = xf(wp*1.3+21.), sp = smoothstep(.70,.78,xn(p*13.+6.)), ls = smoothstep(.70,.74,xf(p*4.5+60.)); c *= .90 + .2*fc; c = mix(c, c*.72, sp*.5*det); c = mix(c, vec3(.60,.60,.44)*(.7+.5*f), ls*.55);
    c *= 1.-cr*.6*max(det,.4); gR = max(gR, .9); gH = (n*.03 + f*.006 - cr*.018)*det; }
  else if (id < 3.5) { // limewash: blotched, streaked by rain, damp at the foot, and fallen away to the brick here and there
    float n = xf(p*1.3), f = xn(p*9.), h = dot(p.xz, normalize(vec2(vWn.z, -vWn.x) + 1e-4)); c *= .84 + .26*n; c *= mix(1., .93+.12*f, det);
    float st = smoothstep(.5,.85,xn(vec3(h*3.4, p.y*.28, 2.)))*smoothstep(.35,.7,xf(vec3(h*.6,p.y*.4,8.))); c = mix(c, c*vec3(.74,.71,.60), st*.75);
    c = mix(c, c*vec3(.84,.80,.70), .6*smoothstep(.5,.8,big)); float cr = xf(vec3(h*.42, p.y*.5, vWn.x*3.+17.)) + (xn(p*7.)-.5)*.07, ex = smoothstep(.70,.715,cr); 
    vec2 bq = vec2(h/.30 + step(1., mod(p.y/.13, 2.))*.5, p.y/.13), bf = fract(bq); float jo = smoothstep(.0,.12,min(bf.x,1.-bf.x)*2.)*smoothstep(.0,.2,min(bf.y,1.-bf.y)*2.), bt = xh(vec3(floor(bq),4.));
    vec3 bk = mix(vec3(.30,.135,.085), vec3(.46,.27,.16), bt)*(.75+.4*f); bk = mix(vec3(.42,.37,.29), bk, jo); c = mix(c*(1.-.32*smoothstep(.645,.70,cr)), bk, ex);
    gH = (f*.006 + n*.012 - ex*.03 + ex*jo*.012)*max(det,.3); }
  else if (id < 4.5) { /* a parasol against the lens gets out of the way, as leaves do */ if (smoothstep(1.5, 1.7, length(vViewPosition)) < fract(52.98*fract(dot(floor(gl_FragCoord.xy), vec2(.06711, .00584))))) discard; float w = sin(vM.x*260.)*sin(vM.y*260.)*smoothstep(1.9, .7, max(fwidth(vM.x), fwidth(vM.y))*260.); /* gone before it can turn into dots */ c *= .95 + .1*xn(p*4.) + .06*w*det; gH = w*.0008*det; }
  else if (id < 5.5) { float n = xf(p*3.); c *= .85 + .3*n; gR = mix(gR, gR+.3, smoothstep(.5,.7,n)); }
  else if (id < 6.5) { // coursed blocks, u along wall, v up
    float row = floor(vM.y/.42), u = vM.x/.82 + fract(row*.5)*1. + xh(vec3(row,1.,2.))*.35, col = floor(u);
    vec2 q = vec2(fract(u), fract(vM.y/.42)); vec2 e = min(q,1.-q)*vec2(.82,.42); float mo = smoothstep(.012,.045,min(e.x,e.y) + (xn(p*8.)-.5)*.018);
    float t = xh(vec3(col,row,9.)); float n = xf(p*2.6);
    c *= (.72 + .3*t + .28*n); c = mix(c, c*mix(vec3(1.08,1.,.88),vec3(.92,.98,1.06),xh(vec3(col,row,3.))), .7); c = mix(c*.62, c, mix(.8, mo, max(det,.35)));
    gH = (mo*.03 + n*.02)*det; }
  else if (id < 7.5) { // window glass: vM is a per-window seed
    float on = smoothstep(.12,.5,uNight + uGolden*.32) * step(.18, fract(vM.x*7.31)); 
    vec3 v = normalize(vViewPosition); float fr = pow(1.-abs(dot(v, normalize(vNormal))), 3.);
    float ref = smoothstep(.35,.65, xn(vec3(p.x*.8+p.z*.8, p.y*.9 - p.x*.4, 3.)));
    c = mix(vec3(.05,.085,.10), uSkyColor*.55, .16 + .3*ref + .5*fr); gR = .12;
    float fl = .93 + .07*sin(uTime*(1.1+fract(vM.x*3.7)) + vM.x*40.);
    gEm = mix(vec3(1.,.50,.17), vec3(1.,.66,.32), xn(p*1.8)) * on * fl * (1.25 + .5*xn(p*vec3(2.5,1.2,2.5))); c = mix(c, vec3(.25,.12,.04), on*.8); }
  else if (id < 8.5) { vec3 v = normalize(vViewPosition); float fr = pow(1.-abs(dot(v, normalize(vNormal))), 1.6);
    float vein = xf(p*2.6 + vec3(0.,-uTime*.05,0.)); c *= .75 + .5*vein; gEm = c * (.55 + 1.1*fr + .5*vein); }
  else if (id < 9.5) { // bark: ridges run along u
    float w = xf(vec3(vM.x*.75, vM.y*.9, 2.))*.55; float r = abs(fract(vM.y*2.1 + w) - .5)*2., rr = abs(fract(vM.y*4.7 + w*2.3 + .55*xn(vec3(vM.x*2.,vM.y*3.,6.))) - .5)*2.;
    float r2 = xn(vec3(vM.x*2.4, vM.y*17., 3.)), bk = smoothstep(.62,.75,xn(vec3(vM.x*5., vM.y*3.2+w, 12.))); float h = smoothstep(.0,.34,r)*(.72+.28*smoothstep(0.,.3,rr))*(1.-.5*bk);
    // long furrows broken into plates, then flakes and grain for when you stand beside it
    // two sizes of plate that change over in patches; furrows wander, and only some are cut across, on the slant, so nothing lines up into planks
    float sw = (xf(vec3(vM.x*1.3, vM.y*2.1, 27.))-.5)*2.6 + (xn(vec3(vM.x*4.3, vM.y*6., 23.))-.5)*.9, turn = smoothstep(.40,.60,xn(vec3(vM.x*.7, vM.y*1.7, 33.))), pl = 0., fl = 0.;
    for (int k = 0; k < 2; k++) { float wt = k == 0 ? 1.-turn : turn; if (wt < .01) continue; float a_ = vM.y*(k == 0 ? 8.4 : 4.9) + sw + w*3., col_ = floor(a_), f = fract(a_), cu = vM.x*(k == 0 ? 2.1 : 1.3)*(.7 + .7*xh(vec3(col_, 3., 1.))) + xh(vec3(col_, 7., 2.))*5. + f*.55 + xn(vec3(vM.x*7., vM.y*11., 4.))*.7, row = floor(cu), g_ = fract(cu);
      float cut = step(.45, xh(vec3(row, col_, 5.))), wd = .10 + .22*xn(vec3(vM.x*3., col_*2.3, 6.)); pl += wt*smoothstep(0., wd, min(f,1.-f))*mix(1., smoothstep(0., .13, g_)*.55 + .45, cut); fl += wt*xh(vec3(row, col_, 8.)); }
    float gr = xn(vec3(vM.x*13., vM.y*70., 5.)); h *= mix(1., .42 + .58*pl, det); c *= 1. + det*((fl-.5)*.34 + (gr-.5)*.3);
    c *= mix(.84, .34 + .62*h + .34*(r2-.35), max(det,.45)); c = mix(c, c*vec3(1.16,1.05,.84), smoothstep(.45,.75,big)); c += vec3(.05,.045,.035)*smoothstep(.75,1.,h)*r2*det;
    gH = (h*.06 + r2*.010 + gr*.006*det)*max(det,.25); }
  else if (id < 10.5) { float l = sin(p.y*34. + xf(p*1.6)*9.); c *= .9 + .07*l + .14*xf(p*2.); c = mix(c, c*vec3(1.05,.86,.66), smoothstep(.5,.75,xf(vec3(p.x*.9,p.y*.25,p.z*.9)))*.55); gH = l*.008*det; }
  else if (id > 13.5 && id < 14.5) { // felt: fibres laid every way, a paler nap that catches the light round the edge
    float fd = 1.-smoothstep(.0012,.005,px), a = xn(p*vec3(420.,150.,190.)+3.), b = xn(p*vec3(170.,440.,210.)+9.), n = xf(p*52.); c *= .84 + .28*n; c *= 1. + ((a+b)*.5-.5)*.62*fd; c = mix(c, c*vec3(1.07,1.,.9), smoothstep(.45,.7,xf(p*21.+4.)));
    float nap = pow(1.-abs(dot(normalize(vViewPosition), normalize(vNormal))), 2.2); c += (c*.75 + .055)*nap*(.75 + .5*a); gR = 1.; }
  else if (id > 14.5 && id < 15.5) { // glaze: brushed on by hand, thin where it was held, finely crazed
    float fd = 1.-smoothstep(.0008,.004,px), n = xf(p*24.+2.), br = xn(vec3(p.x*40.+p.y*70., p.y*18., p.z*40.)), w = smoothstep(.56,.70,xf(p*33.+30.)); c *= .80 + .30*n + .14*(br-.5); c = mix(c, c*.55+vec3(.36,.31,.23), w*.55);
    float cz = abs(xf(p*85.+50.)-.5); c *= 1.-.20*(1.-smoothstep(.0,.018,cz))*fd; c *= 1.-.35*smoothstep(.71,.76,xn(p*150.))*fd; gR = mix(gR, .72, w) + (br-.5)*.18; }
  else if (id > 15.5) { // a wing of gauze: more air than wing, brighter seen aslant, a breath of colour in it
    float sl = 1.-abs(dot(normalize(vViewPosition), normalize(vNormal))); if (vMt.w > -.5 && fract(52.98*fract(dot(floor(gl_FragCoord.xy), vec2(.06711,.00584)))) > .40 + .45*sl) discard;
    c = mix(c, c*(.72 + .5*cos(vec3(0.,2.1,4.2) + sl*7. + p.x*26. + p.z*19.)*.5 + .2), .45); gR = .16; }
  else if (id > 12.5) { // balloon cloth: u across a gore (0..1), v metres up it; puckered at the seams, lit through by the sun and by the burner
    float s = min(vM.x, 1.-vM.x), w = xn(vec3(vM.x*3., vM.y*1.1, 3.)), pk = sin(vM.y*17. + w*7. + vM.x*3.)*exp(-s*11.), fo = xn(vec3(vM.x*9. + w*2., vM.y*.55, 9.)), th = sin(vM.x*900.)*sin(vM.y*420.)*(1.-smoothstep(.0012,.003,px));
    c *= .86 + .2*w + .10*(fo-.5) + .10*pk; c *= 1. - .34*smoothstep(.035,.0,s) - .22*smoothstep(.012,.0,abs(fract(vM.y*.5)-.5)*.5); c *= 1. + .03*th*det;
    gH = (pk*.020 + fo*.05 + w*.05)*max(det,.35); vec3 sv = normalize((viewMatrix*vec4(uSunDir,0.)).xyz), vd = normalize(-vViewPosition);
    float thr = pow(max(dot(vd, sv), 0.), 2.)*.55 + max(-dot(vWn, uSunDir), 0.)*.30 + .10, seam = .45 + .55*smoothstep(.0,.05,s), low = exp(-max(p.y-3.,0.)*.38);
    vec3 cs = c*(.55 + c*.9); gEm = cs*uSunColor*thr*seam*(.75+.5*fo)*(1.-uNight*.9) + cs*vec3(1.,.72,.42)*seam*(low*2.1 + .035)*(uNight + .25*uGolden)*(.92 + .08*sin(uTime*9.) + .06*sin(uTime*23.)); }
  else if (id > 11.5) { // flesh of a mushroom: u round the cap, v from rim to crown; fibres, bruises, a pale edge
    float fib = xn(vec3(vM.x*7., vM.y*.8, 3.)), fine = xn(vec3(vM.x*26., vM.y*1.4, 7.)), blot = xf(p*1.5);
    c *= .60 + .34*fib + .16*fine*det + .28*blot; c = mix(c, c*vec3(.62,.50,.46), smoothstep(.5,.8,blot)*.55);
    vec3 v = normalize(vViewPosition); float fr = pow(1.-abs(dot(v, normalize(vNormal))), 2.2); c = mix(c, c*1.35+vec3(.05,.04,.03), fr*.7);
    gR = .5 + .3*fib; gH = (fib*.022 + fine*.006 + blot*.03)*det; gEm = c*(.03 + uNight*.10); }
  else if (vM.x > 90.) { // thatch where the knife went through: straw ends, packed in yealms, darker between
    vec2 q = vec2(vM.x-100., vM.y); float ends = xn(vec3(q*vec2(120.,105.), 2.)), e2 = xn(vec3(q*vec2(34.,26.), 6.)), ye = xf(vec3(q.x*5., q.y*2.6, 9.)), la = smoothstep(.0,.2,abs(fract(q.x*7.5 + ye*1.3)-.5));
    c *= mix(.86, .50 + .62*ends + .24*e2, det)*(.66 + .5*ye)*(.82 + .18*la); c = mix(c, c*vec3(.86,.84,.80), smoothstep(.5,.75,xf(p*1.4))); gH = (ends*.005 + e2*.007 + la*.008)*det; }
  else { // thatch laid: straws in bundles, each bundle its own weathering
    float bu = floor(vM.y*6.5 + xn(vec3(vM.x*1.4, vM.y*2., 8.))*1.6 + floor(vM.x*1.55)*.37), sd = xh(vec3(bu, floor(vM.x*1.55), 4.)), g = xn(vec3(vM.x*2.6 + sd*9., vM.y*62. + vM.x*(sd-.5)*9., 2.)), g2 = xn(vec3(vM.x*.8,vM.y*9.,5.)); c *= .80 + .32*sd; c = mix(c, vec3(dot(c, vec3(.34,.5,.16)))*vec3(1.02,1.,.92), .5*smoothstep(.42,.72,xf(p*.7+7.))); c *= mix(.92,.62+.55*g,det)*(.78+.42*g2); c = mix(c, c*vec3(1.12,.92,.66), smoothstep(.45,.75,xf(p*.9))*.5); gH = (g*.02 + g2*.02)*det; }
  // moss: settles on what faces up, creeps along damp noise
  gMo = mossAt(p, det);
  if (gMo > 0.) { float mf = xn(p*26.), mg = xf(p*3.4+2.); float tf = mix(.5, tuft(p), det); vec3 mc = mix(vec3(.030,.066,.014), vec3(.175,.255,.055), clamp((tf-.5)*1.7 + .12 + mg*.62 + .12*mf, 0., 1.)); c = mix(c, mc, gMo*.94); gR = mix(gR,1.,gMo); c *= 1.-.35*smoothstep(0.,.35,gMo)*(1.-smoothstep(.35,.9,gMo)); gH += gMo*(.022 + .005*mf*det + .02*mg); gEm *= 1.-gMo; }
  float em = vMt.w >= 0. ? vMt.w : -vMt.w*smoothstep(.1,.55,uNight + uGolden*.25);
  gEm = (id > 6.5 && id < 7.5) || id > 11.5 ? gEm : id > 7.5 && id < 8.5 ? gEm*em : c*em;
  diffuseColor.rgb = c;
}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gR, .05, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = (vMt.x > 4.5 && vMt.x < 5.5) ? .75*(1.-gMo) : 0.;')
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); float id_ = floor(vMt.x+.5), hx, hy, px_ = length(fwidth(vOp)); if ((id_ == 2. || id_ == 9. || vMt.y > .12) && id_ != 7. && px_ < .12) { float d_ = 1.-smoothstep(.02,.16,px_), h0 = reliefAt(id_, vOp, vM, d_); hx = reliefAt(id_, vOp + dFdx(vOp), vM + dFdx(vM), d_) - h0; hy = reliefAt(id_, vOp + dFdy(vOp), vM + dFdy(vM), d_) - h0; if (gMo < .5 && id_ != 2. && id_ != 9.) { hx += dFdx(gH); hy += dFdy(gH); } } else { hx = dFdx(gH); hy = dFdy(gH); }
  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1);
  vec3 gr = sign(dt)*(hx*r1 + hy*r2); float lim = abs(dt)*1.1; float gl = length(gr); if (gl > lim) gr *= lim/gl;
  normal = normalize(abs(dt)*normal - gr); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 totalEmissiveRadiance += gEm;`)
  }
  m.customProgramCacheKey = () => 'mw-uber4-' + kind
}
const mk = (kind: UberKind, o: THREE.MeshStandardMaterialParameters = {}) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, ...o }); patch(m, kind); return m }
export const uber = fusable(mk('static'))
/** Thin things seen from both sides: cloth, petals, paper. */
export const uberDouble = fusable(mk('static', { side: THREE.DoubleSide }))
export const creature = mk('creature', { side: THREE.DoubleSide })

// ------------------------------------------------------------------ leaves
/** Atlas cells, 4 x 2 */
export const L = { broad: 0, ivy: 1, rose: 2, fern: 3, blossom: 4, /** no picture: a standing card of this kind plants one of flora's real flowers (see `flower` in kit.ts) */ flower: 5, grass: 6, reed: 7 } as const
function atlas() {
  const N = 256, c = document.createElement('canvas'); c.width = N * 4; c.height = N * 2; const g = c.getContext('2d')!
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647
  const cell = (i: number, f: () => void) => { g.save(); g.beginPath(); g.rect((i % 4) * N, (i >> 2) * N, N, N); g.clip(); g.translate((i % 4) * N + N / 2, (i >> 2) * N + N / 2); f(); g.restore() }
  const leaf = (x: number, y: number, a: number, l: number, w: number, v: number, warm = 0) => {
    g.save(); g.translate(x, y); g.rotate(a); const b = Math.round(150 + v * 105)
    const gr = g.createLinearGradient(0, 0, 0, -l); gr.addColorStop(0, `rgb(${b * .72},${b * .74},${b * .74})`); gr.addColorStop(1, `rgb(${Math.min(255, b + warm)},${b},${b * .92})`); g.fillStyle = gr
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-w, -l * .3, -w * .8, -l * .8, 0, -l); g.bezierCurveTo(w * .8, -l * .8, w, -l * .3, 0, 0); g.fill()
    g.strokeStyle = `rgba(255,255,255,.28)`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -2); g.lineTo(0, -l * .9); g.stroke(); g.restore()
  }
  cell(L.broad, () => { for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 72 * (1 - i / 90); leaf(Math.cos(a) * d, Math.sin(a) * d, a + 1.57 + (r() - .5) * 1.2, 34 + r() * 18, 13 + r() * 6, i / 46, 12) } })
  cell(L.ivy, () => { for (let i = 0; i < 20; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 82, x = Math.cos(a) * d, y = Math.sin(a) * d, q = 22 + r() * 13, t = r() * 6.28, v = .25 + i / 28
    for (const [da, l] of [[-1.25, .72], [1.25, .72], [-.62, .9], [.62, .9], [0, 1.25]]) leaf(x, y, t + da, q * l, q * .36, v) } })
  cell(L.rose, () => { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + r(), d = i ? 40 + r() * 40 : 0, x = Math.cos(a) * d, y = Math.sin(a) * d, q = 25 + r() * 12
    for (let k = 0; k < 5; k++) { for (let p = 0; p < 6; p++) { const t = p / 6 * 6.283 + k * .6, R = q * (1 - k * .19); const b = 255 - k * 20 - (p % 2) * 10; g.fillStyle = `rgb(${b},${b - 6},${b - 4})`; g.beginPath(); g.ellipse(x + Math.cos(t) * R * .46, y + Math.sin(t) * R * .46, R * .52, R * .44, t, 0, 7); g.fill() } }
    g.fillStyle = 'rgba(120,90,60,.5)'; g.beginPath(); g.arc(x, y, q * .1, 0, 7); g.fill() } })
  cell(L.fern, () => { g.strokeStyle = 'rgb(120,130,95)'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 127); g.lineTo(0, -110); g.stroke(); for (let i = 0; i < 19; i++) { const t = i / 19, y = 112 - t * 226, l = 112 * Math.pow(Math.sin(Math.min(1, t * .82 + .2) * 3.0), .8) + 5; for (const s of [-1, 1]) leaf(0, y, s * (1.2 - t * .4), l, 6.2 * (1 - t * .55) + 1.5, .5 + t * .5, 10) } })
  cell(L.blossom, () => { for (let i = 0; i < 30; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 92, x = Math.cos(a) * d, y = Math.sin(a) * d, q = 13 + r() * 8, t0 = r() * 6; for (let p = 0; p < 5; p++) { const t = t0 + p / 5 * 6.283, b = 205 + r() * 50; g.fillStyle = `rgb(${b},${b - 8},${b - 3})`; g.beginPath(); g.ellipse(x + Math.cos(t) * q * .6, y + Math.sin(t) * q * .6, q * .62, q * .46, t, 0, 7); g.fill() } g.fillStyle = 'rgb(215,160,120)'; g.beginPath(); g.arc(x, y, q * .2, 0, 7); g.fill() } })
  const blades = (n: number, w: number, sp: number) => { for (let i = 0; i < n; i++) { const x0 = (r() - .5) * 90, x1 = x0 + (r() - .5) * sp, h = 130 + r() * 105, b = 150 + r() * 100; g.fillStyle = `rgb(${b},${b},${b * .9})`; g.beginPath(); g.moveTo(x0 - w, 126); g.quadraticCurveTo(x0 - w * .6, 40, x1, 126 - h); g.quadraticCurveTo(x0 + w * 1.2, 40, x0 + w, 126); g.fill() } }
  cell(L.grass, () => blades(26, 5, 130)); cell(L.reed, () => { blades(12, 4, 60); for (let i = 0; i < 5; i++) { const x = (i - 2) * 24 + r() * 8, h = 150 + r() * 70; g.strokeStyle = 'rgb(170,180,130)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 126); g.lineTo(x, 126 - h); g.stroke(); g.fillStyle = 'rgb(150,100,70)'; g.beginPath(); g.ellipse(x, 126 - h + 16, 6.5, 22, 0, 0, 7); g.fill() } })
  // bleed colour outward so mips do not go dark at the edges
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data; for (let i = 0; i < a.length; i += 4) if (a[i + 3] < 8) { a[i] = a[i + 1] = a[i + 2] = 190; a[i + 3] = 0 }
  const t = new THREE.DataTexture(new Uint8Array(a.buffer), c.width, c.height, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true
  return pictureOnly(t)
}
let _leaf: THREE.MeshStandardMaterial | null = null, _depth: THREE.MeshDepthMaterial | null = null
const LEAF_VERT = /* glsl */`
{ vec3 wp = (FUSED_AT * vec4(transformed, 1.)).xyz; vec2 w = windAt(wp); transformed.xz += w * aSway; transformed.y -= dot(w,w)*aSway*.3; }`
export function leafMaterial() {
  if (_leaf) return _leaf
  const map = atlas()
  _leaf = new THREE.MeshStandardMaterial({ map, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.85 })
  _leaf.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uTime: uniforms.uTime, uWind: uniforms.uWind, uSunDir: uniforms.uSunDir, uSunColor: uniforms.uSunColor, uSkyColor: uniforms.uSkyColor, uNight: uniforms.uNight, uPlayer: uniforms.uPlayer })
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${FUSED_AT}\nattribute float aSway; varying vec3 vLn; varying vec3 vLw;\n${WIND_GLSL}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${LEAF_VERT}\nvLn = normalize(mat3(FUSED_AT)*objectNormal); vLw = (FUSED_AT*vec4(transformed,1.)).xyz;`)
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vLn; varying vec3 vLw; uniform vec3 uSunDir, uSunColor, uSkyColor; uniform float uNight; uniform vec4 uPlayer;\n${NOISE}${GAP_GLSL}`)
      // normals point out of the clump, not out of the card, and are not flipped on back faces
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize((viewMatrix*vec4(vLn,0.)).xyz); nonPerturbedNormal = normal;')
      .replace('#include <alphatest_fragment>', '{ float gap_ = crownGap(vLw, cameraPosition, uPlayer.xyz); if (gap_ < .98 && gap_ < xn(vLw*17.)*.8 + .1) discard; } /* out of the way of the lens and the player, as flora does it */ diffuseColor.a = smoothstep(.0,1.,(diffuseColor.a-.42)/max(fwidth(diffuseColor.a),.0001)+.5)*.6; if (diffuseColor.a < .3) discard; diffuseColor.a = 1.;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 { vec3 V = normalize(cameraPosition - vLw); float back = pow(max(dot(-V, uSunDir),0.),3.); float wrap = max(dot(vLn,-uSunDir)*.5+.35,0.);
   totalEmissiveRadiance += diffuseColor.rgb*vec3(1.15,1.1,.55)*uSunColor*(back*.55 + wrap*.10)*(1.-uNight*.85); totalEmissiveRadiance += diffuseColor.rgb*mix(vec3(dot(uSkyColor,vec3(.33))), uSkyColor, .25)*vec3(1.05,1.,.62)*(.10 + .08*max(vLn.y,0.))*(1.-uNight*.8); totalEmissiveRadiance += (diffuseColor.rgb*.8+.03)*vec3(.12,.20,.27)*uNight; }`)
  }
  _leaf.customProgramCacheKey = () => 'mw-leaf'
  _depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.42 })
  _depth.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uTime: uniforms.uTime, uWind: uniforms.uWind }); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${FUSED_AT}\nattribute float aSway;\n${WIND_GLSL}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${LEAF_VERT}`) }
  return fusable(seeThrough(_leaf)) // critters: pots and ivy open between the lens and the hero, like what they stand on
}
export const leafDepth = () => (leafMaterial(), _depth!)

// ------------------------------------------------------------------ water for pools and little falls
/** aFlow: x = 0 still pool .. 1 falling sheet, y = foam 0..1. uv in metres. */
export const poolMat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 0.08, metalness: 0, depthWrite: false, side: THREE.DoubleSide })
poolMat.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, { uTime: uniforms.uTime, uSkyColor: uniforms.uSkyColor, uNight: uniforms.uNight })
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aFlow; attribute vec2 aUv; varying vec2 vF; varying float vFe; varying vec2 vU; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = aFlow; vFe = aFlow.x; vU = aUv; vP = (modelMatrix*vec4(position,1.)).xyz;')
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vF; varying float vFe; varying vec2 vU; varying vec3 vP; uniform float uTime, uNight; uniform vec3 uSkyColor;\n${NOISE}`)
    .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
 { vec2 vF = vec2(min(vF.x, 1.), vF.y); float edge_ = max(0., vFe - 1.); vec3 V = normalize(cameraPosition - vP); float fr = pow(1.-abs(V.y), 4.)*(1.-vF.x);
   float ca = xn(vec3(vP.xz*1.7, uTime*.45)) - xn(vec3(vP.zx*1.9+4., uTime*.38)); float caust = pow(1.-abs(ca), 7.)*smoothstep(.45,.8,xf(vec3(vP.xz*.35, uTime*.08)));
   float st = .55*xf(vec3(vU.x*4.2, vU.y*.24 + uTime*1.5, 1.)) + .45*xf(vec3(vU.x*11., vU.y*.42 + uTime*2.3, 7.)); float streak = smoothstep(.38,.68,st);
   vec3 c = diffuseColor.rgb; c = mix(c, uSkyColor, fr*.55); c *= mix(1., .72 + .5*xf(vec3(vP.xz*.5, uTime*.1)), 1.-vF.x); c += caust*.10*(1.-vF.x)*(1.-uNight*.7);
   float foam = clamp(vF.x*streak*.95 + smoothstep(.35,.75,vF.y + (xf(vec3(vP.xz*3.,uTime*.5))-.5)*.7)*vF.y*1.2, 0., 1.);
   diffuseColor.rgb = mix(c*mix(1.,.62,vF.x), vec3(.93,.97,1.)*mix(1.,.80,vF.x)*(1.-uNight*.55), foam); diffuseColor.a = mix(mix(.74,.42,vF.x), .95, foam); if (edge_ > 0.) diffuseColor.a *= 1.-smoothstep(.25,.85, edge_ + (st-.5)*1.5); }`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 { vec2 e = vec2(.05,0.); vec3 q = vec3(vP.xz*1.6, uTime*.6); float h0 = xf(q); normal = normalize(normal + (viewMatrix*vec4((h0-xf(q+e.xyy))*2.2,0.,(h0-xf(q+e.yxy))*2.2,0.)).xyz*(1.-vF.x)); }`)
    // white water stays white: the bounce off grass and moss would turn it green
    .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, vec3(dot(outgoingLight, vec3(.3,.55,.15)))*vec3(.93,1.,1.06), min(vF.x,1.)*.5);\n#include <opaque_fragment>')
}
poolMat.customProgramCacheKey = () => 'mw-pool'
/** Conservatory panes. */
export const glassMat = new THREE.MeshStandardMaterial({ color: '#cfe9ea', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false })
glassMat.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, { uSkyColor: uniforms.uSkyColor, uNight: uniforms.uNight })
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSkyColor; uniform float uNight;').replace('#include <opaque_fragment>', `{ float fr = pow(1.-abs(dot(normalize(vViewPosition), normal)),3.); outgoingLight = mix(outgoingLight, uSkyColor, fr*.7); diffuseColor.a = mix(diffuseColor.a, .75, fr); outgoingLight += vec3(1.,.55,.22)*uNight*.28; diffuseColor.a += uNight*.12; }\n#include <opaque_fragment>`)
}
