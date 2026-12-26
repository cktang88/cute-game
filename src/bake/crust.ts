/** The skin of a bake out in the world, drawn dot by dot, so that it is crust near to as well: plates of flour, freckles, rings, the soft inside of a cut, jam behind glass.
 *  aBake = what sort of skin; how far from the middle of a cut (1 = its edge); sea salt over it or not. The vertices' own colours are for the printed picture in the bag; aTint is what the world sees. */
import * as THREE from 'three'
import { FLAKES } from './board/salt.ts'
import { NOISE_SUMS } from '../cafe/cup/kit.ts'
import { plantMat } from '../gather/materials.ts'
export const SKIN = { none: 0, crust: 1, cracked: 2, rings: 3, dusted: 4, glaze: 5, jam: 6, cloth: 7, flat: 8 } as const
const m = plantMat.clone() as THREE.MeshStandardMaterial
m.onBeforeCompile = (s, r) => {
  plantMat.onBeforeCompile.call(plantMat, s, r)
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aBake,aTint; varying vec3 vBake,vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBake=aBake; vNo=normal;').replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb=aTint;')
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vBake; varying vec3 vNo; float bump_; ${NOISE_SUMS} ${FLAKES}
    vec4 cellsB(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.,id=0.,q=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=vec2(h1(i+g),h1(i+g+31.))*.8+.1; float d=length(g+o-f); if(d<a){ b=a; a=d; id=h1(i+g+7.); q=h1(i+g+3.); } else b=min(b,d); } return vec4(a,id,q,b-a); }`)
    .replace('void main() {', 'void main() { bump_=0.;')
    .replace('#include <color_fragment>', `#include <color_fragment>
    { float kd=floor(vBake.x+.5); if(kd>.5&&kd<5.5){
        vec3 P=vObj,D=normalize(P-vec3(0.,.12,0.)); float l=max(1e-4,length(P.xz)); vec2 w=P.xz/l*(l+.30*(1.-D.y))*2.2; float near=1.-smoothstep(.006,.022,length(fwidth(vObj)));
        float n=f1(w*3.1),fi=f1(w*13.),mi=f1(w*40.),up=smoothstep(-.2,.95,D.y),foot=1.-smoothstep(.0,.16,P.y); vec3 c=diffuseColor.rgb;
        if(kd<4.5){ // bread: pale where it stood, darkest on the shoulder, a few blisters
          c*=mix(1.34,.52,smoothstep(.28,.82,up*.42+n*.66)); c=mix(c,c*vec3(1.25,1.02,.80),smoothstep(.5,.75,f1(w*1.4+5.))*.5); c=mix(c,c*vec3(1.16,1.12,1.04),foot*.5); c*=.88+.24*fi;
          vec4 b=cellsB(w*10.+fi*.6); float bl=smoothstep(.34*(.4+b.z),.06,b.x)*step(.74,b.y)*near; c=mix(c,c*(b.z>.6?.62:1.30),bl*.6); bump_+=bl*.0022+(fi-.5)*.0045+(mi-.5)*.0015*near; }
        else { // brushed with egg: darker on top, a fine mottle, no freckles
          c*=mix(1.18,.56,smoothstep(.25,.95,up*.75+(n-.5)*.7)); c*=.93+.14*fi; bump_+=(f1(w*8.)-.5)*.0035+(mi-.5)*.0008*near; }
        vec3 flour=vec3(.86,.77,.62);
        if(kd>1.5&&kd<2.5){ vec4 k=cellsB(w*2.7+vec2(f1(w*4.),f1(w*4.+8.))*1.3); float wide=.5+.8*f1(w*1.7+4.),g=1.-smoothstep(.03*wide,.115*wide+.02,k.w+(fi-.5)*.10); float du=(.62+.38*smoothstep(.3,.6,n))*(.72+.5*smoothstep(.30,.66,mi*.6+fi*.4))*smoothstep(-.45,.15,D.y); float pale=smoothstep(.10,.24,dot(diffuseColor.rgb,vec3(.33))); vec3 fl=mix(flour,c*2.1,mix(.80,.36,pale)); du*=mix(.80,1.,pale);
          vec3 warm=mix(c*.62,vec3(.36,.17,.06),.45); c=mix(c,fl*(.90+.18*k.z),min(.94,du)); c=mix(c,warm*(.8+.4*fi),g*.92); bump_-=g*.016; }
        if(kd>2.5&&kd<3.5){ float rg=.5+.5*sin(l*88.+f1(P.xz*7.)*2.2),fl=smoothstep(.22,.36,P.y)*smoothstep(.34,.72,rg*.62+mi*.34+n*.22-.06); fl*=smoothstep(1.2,2.4,vBake.y)*.55+.25; c=mix(c,flour,fl); }
        if(kd>3.5&&kd<4.5){ float fl=smoothstep(.25,.42,P.y)*smoothstep(.42,.70,n*.5+mi*.35+.16); c=mix(c,flour*.8,fl*.45); }
        float d=vBake.y; if(d<1.35){ float in_=1.-smoothstep(.90,1.02,d+(fi-.5)*.12),web=smoothstep(.35,.7,f1(P.xz*24.)); vec4 h=cellsB(P.xz*mix(30.,46.,step(.5,f1(P.xz*6.)))+fi); float ho=smoothstep(.40*h.z+.06,.04,h.x)*step(.45,h.y)*near;
          vec3 cr=mix(vec3(.90,.72,.44),vec3(.78,.53,.25),web*.6); cr=mix(cr,cr*vec3(.80,.66,.50),ho*.8); cr=mix(cr,vec3(.52,.25,.08),smoothstep(.35,1.,d)*.72); cr*=.80+.20*smoothstep(0.,.8,d); cr*=mix(vec3(1.),clamp(diffuseColor.rgb*2.4,0.,1.),.35);
          c=mix(c,c*.60,(1.-in_)*(1.-smoothstep(1.,1.32,d))*.4); bump_+=(1.-in_)*(1.-smoothstep(1.,1.3,d))*.006; c=mix(c,cr,in_); bump_-=in_*(.010+ho*.004); }
        diffuseColor.rgb=c; }
      else if(kd>6.5&&kd<7.5){ vec2 q=abs(fract(vObj.xz*5.5)-.5),aw=fwidth(vObj.xz*5.5)+.01; float a=smoothstep(.25-aw.x,.25+aw.x,q.x),b=smoothstep(.25-aw.y,.25+aw.y,q.y); diffuseColor.rgb=mix(vec3(.90,.83,.70),vec3(.37,.022,.02),(a+b)*.5); }
      else if(kd>7.5){ /* flatbread: scorched where a bubble touched the iron, floury between */ vec2 w=vObj.xz*2.3+step(.075,vObj.y)*4.; float n=f1(w*3.),f=f1(w*14.); vec4 a=cellsB(w*2.4+f1(w*2.)*.5),b=cellsB(w*5.6+3.); float s1=smoothstep(.50*(.5+.6*a.z),.04,a.x+(f-.5)*.18)*step(.30,a.y),s2=smoothstep(.40,.05,b.x+(f-.5)*.2)*step(.55,b.y),k=clamp(max(s1,s2*.75)*mix(.7,1.25,vBake.y),0.,1.); vec3 c=diffuseColor.rgb*(.88+.26*n); c=mix(c,vec3(.50,.25,.09),smoothstep(.05,.65,k)*.85); c=mix(c,vec3(.17,.065,.025),smoothstep(.62,1.05,k)*.8); c=mix(c,c*vec3(.72,.55,.38),smoothstep(.34,.43,length(vObj.xz))); diffuseColor.rgb=c; bump_+=k*.008+(f-.5)*.003; }
      else if(kd>5.5){ // jam: dark in the depth of the jar, alight at its edges, with bits of fruit in it
        vec3 V=normalize(isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition)); float e=1.-abs(dot(normalize(vNormal),V)); vec2 q=vec2(atan(vObj.z,vObj.x)*1.3,vObj.y*5.); vec4 b=cellsB(q*2.+f1(q*2.)),t=cellsB(q*5.); vec3 j=diffuseColor.rgb; if(vBake.y>.5){ j*=mix(.80,1.55,smoothstep(.15,.75,e)); j*=mix(1.,.62,smoothstep(.36,.18,b.x)*step(.45,b.y)); j=mix(j,j*1.6+vec3(.10,.05,.01),smoothstep(.16,.08,t.x)*step(.72,t.y)*.7); j=mix(j,vec3(.80,.86,.82),smoothstep(.86,.97,e)*.55); vec3 vn=normalize(vNormal); /* the window, bent round the glass */ j=mix(j,vec3(1.,.95,.86),.62*smoothstep(.16,.05,abs(vn.x+.52+.04*sin(vObj.y*9.)))*smoothstep(.05,.12,vObj.y)*smoothstep(.40,.30,vObj.y)); }
        diffuseColor.rgb=j; } if(kd<5.5) diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.3,.59,.11))*vec3(1.42,.96,.56),kd>.5?.42:0.); if(kd<5.5||kd>7.5) /* grass throws green up under pale dough */ diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,.91,.94),1.-smoothstep(-.3,.55,vNo.y)); if(vBake.z>.5){ float sf=flakes(vObj.xz*2.4,smoothstep(.45,.9,vNo.y)*step(.05,vObj.y)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.98,.96,.92)*(.8+.35*sf),step(.05,sf)); bump_+=sf*.006; } }`)
    .replace('float roughnessFactor = mix(0.92, 0.2, clamp(vSurf.x,0.0,1.0));', 'float roughnessFactor = mix(0.92, 0.2, clamp(vSurf.x,0.0,1.0)); if(vBake.x>4.5&&vBake.x<5.5) roughnessFactor+=.22*f1(vObj.xz*13.);')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>')
  const at = s.fragmentShader.indexOf('totalEmissiveRadiance += env'), i = s.fragmentShader.lastIndexOf('vec3 Nw', at)
  if (i > 0) s.fragmentShader = s.fragmentShader.slice(0, i) + `if(bump_!=0.){ vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px); float dt=dot(px,r1),sz=length(px)/max(1e-6,length(dFdx(vObj))); vec3 gd=sign(dt)*(dFdx(bump_)*r1+dFdy(bump_)*r2)*sz; normal=normalize(abs(dt)*normal-gd*1.5); }\n        ` + s.fragmentShader.slice(i)
}
m.customProgramCacheKey = () => 'bake-crust'
export const bakeMat = m
