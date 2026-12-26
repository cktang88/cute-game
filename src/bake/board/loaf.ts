/** The loaf on the board: rounded, floured, cut with a blade, and watched through the oven door. Units as the cafe's: the loaf is about 1 across the shoulders. */
import * as THREE from 'three'
import { FLAKES, salt } from './salt.ts'
import { Toppings } from './toppings.ts'
import { Coals } from './oven.ts'
import { Dressing, Glow } from './set.ts'
import { settings } from '../../core/settings.ts'
import { lookOf, type Look } from '../looks.ts'
import { indoors, NOISE_SUMS, Paw, room, S, steelMaterial, V, woodMaterial } from '../../cafe/cup/kit.ts'
import { lens } from '../../cafe/cup/lens.ts'
/** The map covers -W..W of the board. */
const Q = 256, W = 1.25, R = 1.0, REACH = 0.3
export type View = 'shape' | 'flour' | 'score' | 'oven' | 'done'
const CELLS = `vec3 cells(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,id=0.,r=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=vec2(h1(i+g),h1(i+g+31.))*.8+.1; float d=length(g+o-f); if(d<a){ a=d; id=h1(i+g+7.); r=h1(i+g+3.); } } return vec3(a,id,r); }`
/** The inside of the loaf where a cut opened: x how deep a bubble goes, y the strands between. Really hollow, in the shape as well as in the colour. */
const CRUMB = `vec2 crumbAt(vec2 p){ vec2 q=p+(vec2(f1(p*6.),f1(p*6.+7.))-.5)*.16; vec3 a=cells(q*7.5),b=cells(q*15.+3.); return vec2(max(smoothstep(.62*(.35+.65*a.z),.06,a.x)*step(.34,a.y),.55*smoothstep(.46*(.4+.6*b.z),.08,b.x)*step(.30,b.y)),1.-smoothstep(.0,.16,abs(f1(q*7.+11.)-.5))); }`
/** Shape of the loaf, the same in the vertex shader for the place and for its two neighbours. d: direction on the unit sphere. */
const SHAPE = /* glsl */`
uniform float uRound,uBake,uSquash,uCrack,uLift; uniform vec2 uLean; uniform vec3 uForm; uniform float uDent,uWide,uPoint,uTin,uLump; uniform vec3 uSize; uniform sampler2D tCut;
${CELLS}
${CRUMB}
vec4 cutAt(vec2 p){ return texture2D(tCut,p/${(2 * W).toFixed(2)}+.5); }
/** how far a cut has opened here: half its width */
float gape(vec4 m){ return pow(m.b,.62)*mix(.012,.115*uWide,smoothstep(.02,.38,uBake)); }
vec3 loafAt(vec3 d){
  float up=max(d.y,0.),side=pow(max(0.,1.-d.y*d.y),d.y<0.?.07:mix(.40,.17,uTin*smoothstep(.3,1.,uRound))),len=max(1e-4,length(d.xz)); vec2 a=d.xz/len;
  float spring=smoothstep(.02,.34,uBake),r=${R.toFixed(2)}*side*(1.-.05*spring);
  /* nobody shapes a perfect dome */ { float t=atan(a.y,a.x); r*=1.+.030*sin(t+.8)+.026*sin(t*2.+2.1)+.012*sin(t*5.); }
  { vec2 b=pow(abs(a)+1e-4,vec2(3.4)); r*=mix(1.,1./pow(b.x+b.y,1./3.4),uForm.z*smoothstep(.3,1.,uRound)); } r*=1.-uForm.x*smoothstep(.72,-.1,d.y)*(.17+.075*cos(atan(a.y,a.x)*12.))*smoothstep(.5,1.,uRound);
  /* a dough that has proved is slack, not ragged; only the ones nobody kneaded are lumps */ float rag=(1.-uRound)*mix(.30,1.,step(.95,uCrack)); r*=1.+rag*(.10*sin(atan(a.y,a.x)*3.+d.y*3.)+.07*sin(atan(a.y,a.x)*7.+1.)+.05*(f1(a*3.+d.y)-.5));
  float h=mix(.36,.50,uRound)+.17*spring; vec3 p=vec3(a.x*r,d.y>0.?.16+h*pow(up,mix(.88,.42,uDent)):.16*(1.+d.y),a.y*r);
  { float q=length(p.xz-vec2(.045,.03)*uForm.x),t=step(0.,d.y)*smoothstep(.45,1.,uRound); p.y+=uForm.x*t*(.19*sqrt(max(0.,1.-q*q/.2304))-.075*exp(-pow((q-.51)/.06,2.)));
    float f=abs(p.x)-.35; p.y-=uForm.y*t*(.17*exp(-pow(f/.075,2.))+.05*smoothstep(0.,.5,f))*smoothstep(1.05,.75,abs(p.z)); }
  if(uDent>.5) p.y-=smoothstep(.0,.3,d.y)*(cutAt(p.xz).a*.29-.05*sin(p.x*7.+1.)*sin(p.z*6.)*smoothstep(.02,.3,uBake));
  { float l=smoothstep(.02,.38,uBake); p*=1.+l*(.050*(f1(d.xz*2.6+d.y*2.)-.5)+.022*(f1(d.xz*7.+d.y*5.)-.5)); }
  { float k=smoothstep(.3,1.,uRound),x=min(1.,abs(p.x)); p.z*=1.-uPoint*k*.78*pow(x,2.6); p.y*=1.-uPoint*k*.42*pow(x,3.); vec3 L=d*4.2; p*=1.+uLump*k*step(0.,d.y)*(.13*(f1(L.xz+L.y*.7)-.5)+.07*(f1(L.xz*2.3+L.y*2.)-.5)); }
  p.y*=1.+.055*a.x*side+.03*a.y*side;
  p.y+=rag*.12*(f1(d.xz*4.)-.5)*step(0.,d.y); p.y*=1.-.22*uSquash; p.xz*=1.+.09*uSquash; p.xz+=uLean*p.y*.5;
  float top=smoothstep(.0,.30,d.y); vec4 m=cutAt(p.xz); float e=m.r*${REACH.toFixed(2)},g=gape(m),s=m.g*2.-1.;
  float in_=1.-smoothstep(g*.25,g+.035,e); p.y-=top*in_*(.018+.050*spring)*m.b; if(in_*top*spring*m.b>.02){ vec2 cr=crumbAt(p.xz*uSize.xz); p.y+=top*in_*spring*m.b*(.022*cr.y-.075*cr.x)/uSize.y; }
  // one lip lifts away and stands: the ear
  float lip=smoothstep(g*.55,g+.030,e)*(1.-smoothstep(g+.02,g+.17,e))*smoothstep(-.3,.5,s)*m.b; p.y+=top*lip*uLift*(.080+.035*f1(d.xz*6.))*spring*smoothstep(1.02,.55,length(p.xz)); 
  p.y+=top*(1.-smoothstep(g,g+.16,e))*(1.-in_)*step(s,0.)*.025*spring*m.b; return p; }`
export class LoafStage {
  s = new THREE.Scene(); cam = new THREE.PerspectiveCamera(26, 1, 0.1, 60); t = 0; view: View = 'shape'; at = new THREE.Vector2(0.9, 0.7); lean = 0
  /** 0 a slack lump .. 1 tight and round */ round = 0; /** 0 raw .. 1 very dark */ colour = 0; /** strokes of the blade, x and z in turn */ cuts: number[][] = []; /** how much of the top has flour on it */ dusted = 0
  private map = new Uint8Array(Q * Q * 4); private base = new Uint8Array(Q * Q * 4); private tex = new THREE.DataTexture(this.map, Q, Q, THREE.RGBAFormat)
  private u = { uRound: { value: 0 }, uBake: { value: 0 }, uSquash: { value: 0 }, uLean: { value: new THREE.Vector2() }, tCut: { value: this.tex }, uNuts: { value: 0 }, uTime: { value: 0 }, uForm: { value: new THREE.Vector3() }, uRings: { value: 1 }, uSize: { value: new THREE.Vector3(1, 1, 1) }, uDough: { value: new THREE.Color(1, 1, 1) }, uCrust: { value: new THREE.Color(1, 1, 1) }, uShine: { value: 0 }, uCrack: { value: 0 }, uBlis: { value: 1 }, uOats: { value: 0 }, uDent: { value: 0 }, uWide: { value: 1 }, uPoint: { value: 0 }, uTin: { value: 0 }, uLump: { value: 0 }, uFull: { value: 0 }, /** many cuts close together: each lip lifts a little, not one of them a lot */ uLift: { value: 1 } }
  look: Look = lookOf('')
  private bits: Toppings
  private loaf: THREE.Mesh; private board: THREE.Group; private peel: THREE.Mesh; private oven = new Coals(1.75, 1.6); private paw = new Paw(true, false, 7); private grip = new Paw(true, true, 7); private blade = new THREE.Group(); private sieve = new THREE.Group(); private key: THREE.DirectionalLight; private sky: THREE.HemisphereLight; private fire: THREE.PointLight[] = []; private k = 0; private show = 0; private pawY = 1.6; private framed = false; private turn = 0
  private glow = new Glow(this.s); private set = new Dressing()
  private dust: THREE.InstancedMesh; private dp = new Float32Array(260 * 7); private dn = 0; private steam: THREE.Mesh; private su = { uT: { value: 0 }, uOn: { value: 0 } }
  constructor(private r: THREE.WebGLRenderer) {
    const s = this.s; s.environment = room(r); s.background = new THREE.Color('#1c120c'); s.add(this.sky = new THREE.HemisphereLight('#fff3e2', '#6b4a33', 0.5)); const key = this.key = new THREE.DirectionalLight('#fff0d8', 2.3); key.position.set(-4.6, 4.0, -2.8); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 9; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; Object.assign(key.shadow.camera, { left: -3.6, right: 3.6, top: 3.6, bottom: -3.6, near: 1, far: 16 }); s.add(key)
    for (const x of [-2.2, 2.2]) { const f = new THREE.PointLight('#ffab62', 0, 9, 1.4); f.position.set(x, 1.7, -1.7); s.add(f); this.fire.push(f) }
    this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter; this.wipe()
    const top = new THREE.Mesh(new THREE.PlaneGeometry(26, 44), woodMaterial(0.3, 1.2)); top.rotation.x = -Math.PI / 2; top.position.y = -0.12; top.receiveShadow = true; s.add(top)
    this.board = this.makeBoard(); s.add(this.board); this.oven.o.position.y = 0.004; s.add(this.oven.o)
    const pm = new THREE.MeshStandardMaterial({ color: '#4a4038', roughness: 0.75 }); this.peel = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.28, 0.05, 80).translate(0, -0.024, 0), pm); this.peel.castShadow = this.peel.receiveShadow = true; s.add(this.peel)
    this.loaf = new THREE.Mesh(this.dome(), this.crust()); this.loaf.castShadow = this.loaf.receiveShadow = true; this.loaf.frustumCulled = false; s.add(this.loaf)
    this.loaf.customDepthMaterial = this.depth(); this.bits = new Toppings(this.u, `${NOISE_SUMS}\n${SHAPE}\nuniform float uFull;`, REACH); this.loaf.add(this.bits)
    this.dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.0075, 0), new THREE.MeshStandardMaterial({ color: '#fff8ea', roughness: 1 }), 260); this.dust.frustumCulled = false; s.add(this.dust)
    this.makeBlade(); this.makeSieve(); this.steam = this.makeSteam(); s.add(this.blade, this.sieve, this.steam, this.set.g); for (const p of [this.paw, this.grip]) { p.group.scale.setScalar(0.62); s.add(p.group); /* every other layer of fur: half the drawing, and it still looks like fur */ p.group.children.forEach((q, i) => { if (i < 22 && i % 2 && i !== 21) q.visible = false }) } indoors(s)
  }
  /** Rings by angle and height, close together on top where the blade goes. */
  private dome() { const N = 256, M = 156, P = new Float32Array((N + 1) * (M + 1) * 3), I: number[] = []; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const v = j / M, y = v < 0.12 ? -1 + v / 0.12 : Math.sin(((v - 0.12) / 0.88) ** 0.62 * Math.PI / 2), q = Math.sqrt(Math.max(0, 1 - y * y)), a = i / N * Math.PI * 2, k = j * (N + 1) + i; P.set([Math.cos(a) * q, y, Math.sin(a) * q], k * 3); if (i < N && j < M) I.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(P.slice(), 3)); g.setIndex(I); return g }
  private depth() { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, this.u); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${NOISE_SUMS}\n${SHAPE}`).replace('#include <begin_vertex>', 'vec3 transformed=loafAt(position);') }; return m }
  private crust() {
    const m = new THREE.MeshPhysicalMaterial({ roughness: 0.62, sheen: 0.3, sheenColor: new THREE.Color('#ffe9c4') }); m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, this.u, salt)
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vO,vD; ${NOISE_SUMS}\n${SHAPE}`).replace('#include <beginnormal_vertex>', `vec3 d0=normalize(position),tx=normalize(abs(d0.y)>.98?vec3(1.,0.,0.):cross(vec3(0.,1.,0.),d0)),tz=cross(d0,tx); const float E=.0085;
        vec3 pA=loafAt(normalize(d0+tx*E))-loafAt(normalize(d0-tx*E)),pB=loafAt(normalize(d0+tz*E))-loafAt(normalize(d0-tz*E)); vec3 objectNormal=normalize(cross(pB,pA)+vec3(0.,1e-6,0.)); if(dot(objectNormal,uDent>.5&&d0.y>.25?vec3(0.,1.,0.):vec3(d0.x,max(d0.y,.0)+.02,d0.z))<0.) objectNormal=-objectNormal; if(d0.y<-.9) objectNormal=vec3(0.,-1.,0.);`)
        .replace('#include <begin_vertex>', 'vec3 transformed=loafAt(position); vO=transformed; vD=position;')
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO,vD; uniform float uWide,uDent,uRound,uBake,uNuts,uShine,uCrack,uBlis,uOats,uRings; uniform vec3 uForm; uniform vec3 uSize,uDough,uCrust; uniform sampler2D tCut; uniform float uSalt; float bump_,wet_; ${NOISE_SUMS} ${FLAKES}
        ${CELLS} ${CRUMB}
        /** a cloth over the ball: from the crown outwards and down, without a seam */ vec2 wrap(vec3 p,vec3 d){ float l=max(1e-4,length(p.xz)); return p.xz/l*(l+.7*(1.-d.y)); }`)
        .replace('#include <map_fragment>', `
        vec2 w=wrap(vO*uSize,vD); vec4 m=texture2D(tCut,vO.xz/${(2 * W).toFixed(2)}+.5); float top=smoothstep(.0,.30,vD.y),e=m.r*${REACH.toFixed(2)},spring=smoothstep(.02,.38,uBake),g=pow(m.b,.62)*mix(.012,.115*uWide,spring),s=m.g*2.-1.;
        float in_=(1.-smoothstep(g*.80,g+.006,e))*top*step(.02,m.b),lip=smoothstep(g,g+.008,e)*(1.-smoothstep(g+.02,g+.10,e))*step(0.,s)*m.b*top*spring;
        float tip=smoothstep(g-.004,g+.004,e)*(1.-smoothstep(g+.006,g+.040,e))*step(0.,s)*m.b*top*spring; float n=f1(w*3.1),fi=f1(w*15.),mi=f1(w*46.); vec3 raw=mix(vec3(.84,.71,.51),vec3(.93,.84,.67),n); raw*=.93+.1*fi; raw=mix(raw,raw*vec3(.84,.76,.62),(1.-uRound)*smoothstep(.42,.62,fi)*.25); raw*=uDough;
        // dry ground: plates with floury edges
        vec3 ck=cells(w*3.3+vec2(f1(w*4.),f1(w*4.+8.))*1.5); float gap=uCrack*mix(.42,1.,spring)*smoothstep(mix(.40,.50,spring),mix(.88,.70,spring),ck.x+.22*(f1(w*11.)-.5))*(1.-in_);
        // the crust: patches, blisters, a darker crown and lips
        float up=smoothstep(-.25,.95,vD.y),k=clamp(uBake*1.16*(.44+.66*up)+((n-.5)*.75+(f1(w*1.3+5.)-.5)*.8+(fi-.5)*.30)*uBake*.8+lip*.50*uBake+tip*.55*uBake-gap*.30*uBake,0.,1.); k=mix(k,clamp(uBake*(.42+.62*up*up+.06*up)+((n-.5)*.34+(fi-.5)*.16)*uBake,0.,1.),uShine); { float qr=length(vO.xz); k=max(0.,k-uBake*(uForm.x*.34*exp(-pow((qr-.51)/.07,2.))*step(.1,vD.y)+uForm.y*.40*exp(-pow((abs(vO.x)-.35)/.075,2.))*step(.05,vD.y))); } vec3 b1=vec3(.72,.36,.125),b2=vec3(.37,.12,.034),b3=vec3(.085,.028,.014); b1=mix(b1,vec3(.80,.46,.15),uShine)*uCrust; b2*=mix(vec3(1.),uCrust,.6);
        vec3 br=k<.36?mix(raw,b1,k/.36):k<.70?mix(b1,b2,(k-.36)/.34):mix(b2,b3,(k-.70)/.30); vec3 c=mix(raw,br,smoothstep(0.,.06,uBake));
        vec3 q1=cells(w*8.5+f1(w*14.)*.5),q2=cells(w*19.+9.+f1(w*30.)*.5); float bl=smoothstep(.40*(.4+q1.z),.05,q1.x)*step(.70,q1.y)+.6*smoothstep(.36,.1,q2.x)*step(.62,q2.y); bl*=smoothstep(.16,.5,uBake)*(1.-in_)*smoothstep(.46,.62,f1(w*2.3+7.)+.04); bl*=min(1.,uBlis); bl=min(1.,bl*max(1.,uBlis)); c=mix(c,mix(c*1.28+vec3(.03,.012,.0),b3,step(.78,q1.z)),bl*.5);
        // where it stood on the stone it is paler, and what looks down goes red, not green; small bubbles all over the sides
        { float ft=(1.-smoothstep(.02,.20,vO.y))*smoothstep(.15,.5,uBake); c=mix(c,c*1.22+vec3(.05,.025,.005),ft*.55*(1.-uCrack)*(1.-.8*uForm.y)); vec3 sm=cells(w*15.+f1(w*9.)*.6); float sb=smoothstep(.46*(.5+.5*sm.z),.05,sm.x)*step(.62,sm.y)*smoothstep(.50,.64,f1(w*1.9+2.))*smoothstep(.2,.5,uBake)*(1.-in_)*(1.-uShine)*(1.-uCrack); c=mix(c,c*mix(vec3(1.22,1.16,1.05),vec3(.60,.52,.48),step(.7,sm.z)),sb*.7); bump_+=sb*.005*(.4+sm.z); c*=mix(vec3(1.10,.90,.80),vec3(1.),smoothstep(-.1,.45,vD.y)); }
        // where it tore open: pale, stretched, stringy, baking last
        vec2 T=vO.xz/2.50+.5,gr=vec2(texture2D(tCut,T+vec2(.012,0.)).r-texture2D(tCut,T-vec2(.012,0.)).r,texture2D(tCut,T+vec2(0.,.012)).r-texture2D(tCut,T-vec2(0.,.012)).r),tn=normalize(vec2(-gr.y,gr.x)+vec2(1e-4,2e-4)); tn*=sign(tn.y+.001);
        vec2 cw=(vO*uSize).xz; float along=dot(cw,normalize(tn*uSize.xz)),q0=clamp(e/max(g,1e-3),0.,1.),web=smoothstep(.36,.66,f1(vec2(along*5.,e*16.+f1(cw*4.)*1.2)));
        /* cream in the middle, stretched towards the edges, toasted where it stood highest; a few holes, no two alike */ vec3 crumb=mix(vec3(1.,.87,.62),vec3(.96,.72,.39),q0*.7+web*.3); float kb=smoothstep(.10,1.,uBake)*(.16+.50*q0*q0+(web-.5)*.12+smoothstep(.75,1.,uBake)*.3); crumb=mix(mix(raw*1.03,crumb,smoothstep(0.,.12,uBake)),vec3(.62,.32,.10),clamp(kb,0.,1.));
        vec2 cr=crumbAt(cw); float hole=cr.x*in_*smoothstep(.06,.30,uBake); web=mix(web,cr.y,.6); crumb*=mix(vec3(1.),vec3(.62,.36,.18),hole*.9); crumb*=.95+.08*f1(cw*16.);
        /* the lip throws a shadow in */ crumb*=mix(1.,.50,smoothstep(.45,1.,q0)*step(0.,s)*spring*smoothstep(.05,.4,uBake)); c=mix(c,crumb*mix(vec3(1.),vec3(.90,.76,.56),uCrack*smoothstep(.1,.4,uBake)),in_);
        // flour, lying in the rings the basket left
        float rr=length(vO.xz),ringz=.5+.5*sin(rr*56.+atan(vO.z,vO.x)+f1(vO.xz*3.)*1.6),fl=m.a*top*(1.-uDent)*(1.-in_)*(1.-lip*.75); ringz=mix(.62,ringz,uRings); float grain=f1(w*34.); fl=clamp(fl*(.34+.74*smoothstep(.15,.85,ringz)*(.55+.7*n))+fl*(grain-.5)*.9,0.,1.); c=mix(c,mix(vec3(.96,.93,.86),vec3(.90,.80,.63),smoothstep(.3,.9,uBake)),smoothstep(.12,.62,fl)*.90*max(0.,1.-uOats)); { /* dry loaves: the skin is dusted all over, and where it broke the crust shows warm */ float du=uCrack*(1.-gap)*(1.-in_)*smoothstep(-.35,.25,vD.y)*(.30+.62*smoothstep(.25,.62,f1(w*2.6+8.)*.6+fi*.4))*(.55+.75*smoothstep(.30,.66,grain*.6+mi*.4)); c=mix(c,mix(vec3(.93,.88,.78),vec3(.84,.76,.63),smoothstep(.3,.9,uBake))*mix(vec3(1.),uCrust*1.25,.45),min(.92,du)); vec3 wm=mix(raw*.92,mix(vec3(.66,.35,.13),vec3(.36,.15,.05),smoothstep(.45,1.,uBake))*mix(vec3(1.),uCrust*1.2,.5),smoothstep(.05,.35,uBake)); c=mix(c,wm*(.8+.45*fi),gap*.85); }
        // rolled oats, each lying its own way
        if(uOats>1.5){ vec2 sw=vec2(w.x*.8+w.y*.6,w.y*.8-w.x*.6)*vec2(11.,17.); vec3 s1=cells(sw),s2=cells(w*31.+3.); float ms=smoothstep(.0,.45,m.a)*top*(1.-in_)*(1.-.9*lip)*(1.-smoothstep(g+.05,g,e)),a1=step(1.-ms*.92,s1.y+.001)*smoothstep(.40,.34,s1.x),a2=step(1.-ms*.45,s2.y+.001)*smoothstep(.38,.30,s2.x); vec3 sc=s1.z<.38?vec3(.90,.76,.50):s1.z<.62?vec3(.42,.43,.20):s1.z<.80?vec3(.52,.42,.33):vec3(.36,.17,.07); sc*=mix(1.15,.74,uBake)*(.75+.5*smoothstep(.36,.0,s1.x)); c=mix(c,vec3(.055,.05,.065),a2); bump_+=a2*.007; }
        else if(uOats>0.){ /* meal between the flakes */ float ml=min(1.,m.a*1.4)*top*(1.-in_)*smoothstep(.40,.62,grain); c=mix(c,vec3(.86,.64,.36),ml*.55); }
        // oil in the dents, needles of rosemary, coins of tomato, salt
        if(uDent>.5){ float dn=m.a*top; vec2 rw=vec2(w.x*.55+w.y*.83,w.y*.55-w.x*.83); vec3 to=cells(w*2.3+4.),r1=cells(rw*vec2(4.2,15.)),r2=cells(vec2(rw.y,-rw.x)*vec2(4.,14.)+7.),sa=cells(w*21.); float tm=0.,ro=max(step(.90,r1.y)*smoothstep(.30,.22,r1.x),step(.92,r2.y)*smoothstep(.30,.22,r2.x))*top,sl=step(.80,sa.y)*smoothstep(.24,.17,sa.x)*top;
          c=mix(c,c*mix(vec3(1.22,1.02,.52),vec3(1.10,.86,.42),uBake),smoothstep(.05,.7,dn)*.85); vec3 tc=mix(vec3(.80,.12,.035),vec3(.90,.36,.12),smoothstep(.20,.05,to.x)*(.4+.6*f1(w*20.))); tc=mix(tc,vec3(.34,.05,.02),smoothstep(.20,.27,to.x)*(.3+.7*uBake)); tc*=mix(1.,.78,uBake); c=mix(c,tc,tm); c=mix(c,mix(vec3(.19,.27,.10),vec3(.13,.14,.05),uBake),ro); c=mix(c,vec3(.97,.95,.90),sl); bump_+=tm*.016+ro*.012+sl*.012; wet_=max(wet_,max(dn,tm)); }
        // burnt flour and shadow where it meets the board
        c*=mix(.62,1.,smoothstep(.0,.22,vO.y)); bump_-=gap*.035; bump_+=bl*.0038*(1.-uShine)+(mi-.5)*.0040*smoothstep(.1,.5,uBake)*smoothstep(.50,.68,f1(w*2.7+11.))*(1.-.8*uShine)+(f1(w*7.)-.5)*.02*smoothstep(.1,.5,uBake)*(1.-.75*uShine)+(fi-.5)*.012*(1.-uRound)+web*in_*.012*spring+smoothstep(.12,.62,fl)*.0025+(ringz-.5)*.005*top*m.a; wet_=max(wet_,(1.-smoothstep(.0,.25,uBake))*(1.-fl)); if(uSalt>.5){ float sf=flakes((vO*uSize).xz,smoothstep(.05,.75,vD.y)); c=mix(c,vec3(.98,.96,.92)*(.75+.35*sf),step(.05,sf)); bump_+=sf*.022; } diffuseColor.rgb=c;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.92,1.12,f1(vO.xz*3.7+vO.y*3.))*mix(mix(.74,mix(.52,.12,uDent),wet_),.24,uShine*smoothstep(.0,.3,uBake)*.95+uShine*.2);')
        .replace('#include <normal_fragment_maps>', `{ vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px); float dt=dot(px,r1); vec3 gd=sign(dt)*(dFdx(bump_)*r1+dFdy(bump_)*r2); normal=normalize(abs(dt)*normal-gd*1.6); }`)
        .replace('void main() {', 'void main() { bump_=0.; wet_=0.;')
    }; return m
  }
  private makeBoard() {
    const g = new THREE.Group(), bm = new THREE.MeshStandardMaterial({ color: '#d9b98a', roughness: 0.86 }); bm.onBeforeCompile = sh => { sh.uniforms.uSize = this.u.uSize; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; uniform vec3 uSize; ${NOISE_SUMS}`).replace('#include <map_fragment>', `vec2 p=vO.xz; float g=f1(vec2(p.x*1.1,p.y*24.))*.6+f1(vec2(p.x*3.,p.y*88.))*.4; vec3 c=mix(vec3(.40,.245,.12),vec3(.64,.44,.255),g); c*=1.-smoothstep(.012,.0,abs(fract(p.y*.8+.3)-.5))*.5; float r=length(p/uSize.xz); float fl=smoothstep(.60,.28,abs(f1(p*2.1+4.)-.52)*2.+max(0.,r-1.25)*.7)*(.5+.6*f1(p*13.)),grit=smoothstep(.60,.78,f1(p*46.))*smoothstep(2.1,1.,r)*.45; c=mix(c,vec3(.93,.88,.79),clamp(fl*.72+grit*.5,0.,.92)); c*=mix(vec3(.10,.045,.025),vec3(1.),smoothstep(.90,1.035,r))*mix(vec3(.66,.50,.40),vec3(1.),smoothstep(.96,1.55,r)); diffuseColor.rgb=c;`) }
    const sh = new THREE.Shape(), a = 2.35, b = 1.6, q = 0.24; sh.moveTo(-a + q, -b); sh.lineTo(a - q, -b); sh.quadraticCurveTo(a, -b, a, -b + q); sh.lineTo(a, b - q); sh.quadraticCurveTo(a, b, a - q, b); sh.lineTo(-a + q, b); sh.quadraticCurveTo(-a, b, -a, b - q); sh.lineTo(-a, -b + q); sh.quadraticCurveTo(-a, -b, -a + q, -b); const o = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 4, curveSegments: 10 }).rotateX(-Math.PI / 2).translate(0, -0.092, 0), bm); o.castShadow = o.receiveShadow = true; g.add(o); return g
  }
  /** A baker's blade: thin steel bowed over a stick. */
  private makeBlade() {
    const w = new THREE.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.5 }), st = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.05, 14).rotateX(Math.PI / 2).translate(0, 0, 0.66), w), sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.02, 0.17); sh.lineTo(0.42, 0.17); sh.lineTo(0.42, 0); sh.lineTo(0, 0)
    const bl = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.006, bevelEnabled: false }).rotateY(-Math.PI / 2), steelMaterial(room(this.r, true))); for (const o of [st, bl]) { o.castShadow = true; this.blade.add(o) }
  }
  private makeSieve() {
    const m = steelMaterial(room(this.r, true)); m.roughness = 0.35; const rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.022, 12, 60).rotateX(Math.PI / 2), m), bowl = new THREE.Mesh(new THREE.SphereGeometry(0.335, 40, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2.4), new THREE.MeshStandardMaterial({ color: '#cfc9bd', roughness: 0.6, metalness: 0.5, side: THREE.DoubleSide })), fl = new THREE.Mesh(new THREE.CircleGeometry(0.3, 40).rotateX(-Math.PI / 2).translate(0, -0.06, 0), new THREE.MeshStandardMaterial({ color: '#fbf4e6', roughness: 1 })), h = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.6, 12).rotateX(Math.PI / 2).translate(0, 0, 0.62), m); for (const o of [rim, bowl, fl, h]) { o.castShadow = true; this.sieve.add(o) }
  }
  private makeSteam() { const m = new THREE.ShaderMaterial({ uniforms: this.su, transparent: true, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; uniform float uT,uOn; ${NOISE_SUMS} void main(){ float a=0.,y=v.y; for(int i=0;i<4;i++){ float k=float(i),c=.5+(k-1.5)*.10+(n1(vec2(y*2.1-uT*.36,k*7.+uT*.07))-.5)*.75*y+.085*y*sin(y*9.-uT*.9+k*2.4),w=.030+.13*y*n1(vec2(y*3.-uT*.4,k*5.+2.)); float q=(v.x-c)/w; a+=exp(-q*q)*(.35+.65*n1(vec2(y*4.-uT*.9,k*3.)))*(.7+.3*sin(uT*.6+k*2.1)); } a*=smoothstep(.02,.22,y)*smoothstep(.95,.35,y); gl_FragColor=vec4(vec3(1.,.96,.9),min(.4,a*.10)*uOn); }` }); const o = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.6), m); o.position.set(0.05, 1.75, -0.35); o.rotation.x = -0.5; o.visible = false; return o }
  coat(a: string, b: string) { this.paw.coat(a, b); this.grip.coat(a, b) }
  private wipe() { for (let i = 0; i < Q * Q; i++) { this.map[i * 4] = 255; this.map[i * 4 + 1] = 128; this.map[i * 4 + 2] = 0; this.map[i * 4 + 3] = 0 } this.base.set(this.map); this.tex.needsUpdate = true }
  reset(nuts = false, look = lookOf('')) { this.look = look; this.loaf.rotation.set(0, 0, 0); /* the one before it was turned */ const q = this.u; q.uDough.value.set(look.dough); q.uCrust.value.set(look.crust); q.uShine.value = look.shine; q.uCrack.value = look.crack; q.uBlis.value = look.blister; q.uOats.value = look.top === 'oats' ? 1 : look.top === 'seeds' ? 2 : 0; q.uDent.value = look.dents ? 1 : 0; this.dents = 0; q.uForm.value.set(look.knob, look.folds, look.square); q.uPoint.value = look.point; q.uTin.value = look.tin; q.uLump.value = nuts ? Math.max(0.6, look.lump) : look.lump; this.bits.show(nuts ? 'nuts' : look.dents ? 'dents' : look.top); q.uRings.value = look.rings; q.uWide.value = look.gape; this.dress(); this.round = this.colour = this.dusted = this.lean = this.turn = 0; this.cuts = []; this.wipe(); this.view = 'shape'; this.u.uNuts.value = nuts ? 1 : 0 }
  /** It grows into its own shape as it is drawn round. */
  private dress() { const s = this.look.size, k = S(this.round, 0.1, 1), o = this.u.uSize.value.set(1 + (s[0] - 1) * k, 1 + (s[1] - 1) * k, 1 + (s[2] - 1) * k); this.loaf.scale.copy(o); this.peel.scale.set(Math.max(1, o.x * 0.9), 1, 1) }
  /** is there loaf at a place on the board */ over(p: THREE.Vector2) { const o = this.u.uSize.value; return Math.hypot(p.x / o.x, p.y / o.z) < 1.05 }
  get long() { return this.look.size[0] > 1.3 }
  /** Flour falls round x, z. */
  sift(x: number, z: number, n: number) {
    x /= this.u.uSize.value.x; z /= this.u.uSize.value.z
    const c = Q / 2, k = Q / (2 * W), r = 0.42 * k, X = c + x * k, Z = c + z * k; let sum = 0
    for (let j = Math.max(0, Z - r | 0); j < Math.min(Q, Z + r); j++) for (let i = Math.max(0, X - r | 0); i < Math.min(Q, X + r); i++) { const d = Math.hypot(i - X, j - Z) / r; if (d < 1) { const o = (j * Q + i) * 4 + 3; this.map[o] = this.base[o] = Math.min(235, this.map[o] + n * (1 - d * d) * (0.6 + 0.8 * Math.random())) } }
    for (let j = 0; j < Q; j += 8) for (let i = 0; i < Q; i += 8) if (Math.hypot(i - c, j - c) < 0.72 * k) sum += Math.min(1, this.map[(j * Q + i) * 4 + 3] / 110) * 64
    this.dusted = Math.min(1, sum / (Math.PI * (0.72 * k) ** 2)); this.tex.needsUpdate = true
  }
  /** how many dents have been pressed */ dents = 0
  /** A toe, straight down to the board. */
  dent(x: number, z: number) { const o = this.u.uSize.value, c = Q / 2, k = Q / (2 * W), r = 0.19; for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) { const d = Math.hypot(((i + 0.5 - c) / k) * o.x - x, ((j + 0.5 - c) / k) * o.z - z) / r; if (d < 1) { const q = (j * Q + i) * 4 + 3, v = 235 * (1 - S(d, 0.1, 1)); if (v > this.map[q]) this.map[q] = this.base[q] = v } } this.dents++; this.tex.needsUpdate = true; this.cast = -9 }
  begin() { this.base.set(this.map); this.cuts.push([]) }
  /** The stroke so far, drawn again from where it began: distance, side, and how deep, which fades at both ends. */
  draw_(x: number, z: number) {
    x /= this.u.uSize.value.x; z /= this.u.uSize.value.z; const l = this.cuts[this.cuts.length - 1]; if (!l) return; const n = l.length; if (n && Math.hypot(x - l[n - 2], z - l[n - 1]) < 0.045 || n > 160) return; l.push(x, z); if (n < 2) return; this.stroke(l)
  }
  private stroke(l: number[]) {
    const m = l.length / 2, c = Q / 2, k = Q / (2 * W), run = [0]; for (let i = 1; i < m; i++) run.push(run[i - 1] + Math.hypot(l[i * 2] - l[i * 2 - 2], l[i * 2 + 1] - l[i * 2 - 1])); const all = run[m - 1], fade = Math.min(0.28, all * 0.45); let x0 = 9, x1 = -9, z0 = 9, z1 = -9; for (let i = 0; i < m; i++) { x0 = Math.min(x0, l[i * 2]); x1 = Math.max(x1, l[i * 2]); z0 = Math.min(z0, l[i * 2 + 1]); z1 = Math.max(z1, l[i * 2 + 1]) }
    const I0 = Math.max(0, c + (x0 - REACH) * k | 0), I1 = Math.min(Q - 1, c + (x1 + REACH) * k | 0), J0 = Math.max(0, c + (z0 - REACH) * k | 0), J1 = Math.min(Q - 1, c + (z1 + REACH) * k | 0), deep = 0.62 * S(all, 0.05, 0.3) + 0.38 * S(all, 0.4, 1.3)
    // the lip lifts on the side away from the middle of the loaf, whichever way the stroke went
    const mi = m >> 1, tx = l[Math.min(m - 1, mi + 1) * 2] - l[Math.max(0, mi - 1) * 2], tz = l[Math.min(m - 1, mi + 1) * 2 + 1] - l[Math.max(0, mi - 1) * 2 + 1], way = tx * l[mi * 2 + 1] - tz * l[mi * 2] >= -0.02 * Math.hypot(tx, tz) ? 1 : -1
    for (let j = J0; j <= J1; j++) for (let i = I0; i <= I1; i++) {
      const x = (i + 0.5 - c) / k, z = (j + 0.5 - c) / k, o = (j * Q + i) * 4; let best = 9, side = 0, s = 0; for (let q = 1; q < m; q++) { const ax = l[q * 2 - 2], az = l[q * 2 - 1], bx = l[q * 2] - ax, bz = l[q * 2 + 1] - az, L2 = bx * bx + bz * bz || 1e-6, t = Math.min(1, Math.max(0, ((x - ax) * bx + (z - az) * bz) / L2)), d = Math.hypot(x - ax - bx * t, z - az - bz * t); if (d < best) { best = d; side = bx * (z - az) - bz * (x - ax); s = run[q - 1] + Math.sqrt(L2) * t } }
      const r = Math.min(255, best / REACH * 255), B = this.base; if (r < B[o]) { this.map[o] = r; this.map[o + 1] = side * way > 0 ? 255 : 0; this.map[o + 2] = 255 * deep * Math.sqrt(S(Math.min(s, all - s), -0.02, fade)) } else { this.map[o] = B[o]; this.map[o + 1] = B[o + 1]; this.map[o + 2] = B[o + 2] }
    }
    this.tex.needsUpdate = true
  }
  undo() { this.cuts.pop(); const keep = this.cuts, a = this.map.slice(); this.wipe(); for (let i = 3; i < a.length; i += 4) this.map[i] = this.base[i] = a[i]; this.cuts = []; for (const l of keep) { this.base.set(this.map); this.cuts.push(l); if (l.length >= 4) this.stroke(l) } this.tex.needsUpdate = true }
  puff(x: number, z: number, n: number, y = 0.12, wide = 0.3) { for (let i = 0; i < n; i++) { const o = (this.dn = (this.dn + 1) % 260) * 7, a = this.dn * 2.4, q = (this.dn * 0.618) % 1, r = Math.sqrt(q) * wide; this.dp.set([x + Math.cos(a) * r, y, z + Math.sin(a) * r, Math.cos(a) * 0.12, y > 0.5 ? -0.3 : 0.5 + q * 0.6, Math.sin(a) * 0.12, 1], o) } }
  /** The oven and the finished loaf are looked at from lower down. */
  private sink = 0
  private frame(w: number, h: number, dt: number) { const a = w / Math.max(1, h), c = this.cam, want = this.view === 'oven' || this.view === 'done' ? 1 : 0; const go = settings.calmCamera || settings.reducedMotion ? 1 : 1 - Math.exp(-dt * 2.6); /* a steady camera cuts instead of swinging */ this.turn += (want - this.turn) * go; const k = this.turn; this.sink += ((this.view === 'done' ? 1 : 0) - this.sink) * go; const q = this.sink; c.aspect = a; c.fov = a < 1.1 ? 2 * Math.atan(0.27 / a) * 57.2958 : 24; c.updateProjectionMatrix(); { const far = 1 + 0.42 * q * Math.max(0, this.look.size[0] - 1.5); c.position.set(0.15 - 0.5 * k, (6.0 - 2.9 * k - 0.28 * q) * far, (4.3 + 0.7 * k + 0.1 * q) * far) } c.lookAt(0.02, 0.22 + 0.12 * k + 0.10 * q, 0.12); c.updateMatrixWorld(); this.framed = true }
  aim(nx: number, ny: number, out: THREE.Vector2) { if (!this.framed) return out; const v = V(nx, ny, 0.5).unproject(this.cam).sub(this.cam.position), hit = (y: number) => { const t = (y - this.cam.position.y) / v.y; return [this.cam.position.x + v.x * t, this.cam.position.z + v.z * t] }; let [x, z] = hit(0.5); for (let i = 0; i < 5; i++) { const [a, b] = hit(this.height(x, z)); x = (x + a) / 2; z = (z + b) / 2 } return out.set(x, z) }
  height(x: number, z: number) { const o = this.u.uSize.value, q = Math.min(1, Math.hypot(x / o.x, z / o.z)); return o.y * (0.16 + (0.36 + 0.14 * this.round) * Math.pow(1 - q ** 2.5, 0.44)) }
  /** what the shape of the shadow hangs on, last time */ private cast = 0
  draw(dt: number, w: number, h: number, blind = false) {
    this.t += dt; lens.fit(this.r, w, h); this.frame(w, h, dt)
    const u = this.u, v = this.view, press = v === 'shape' ? this.lean : 0; u.uRound.value = this.round; u.uFull.value = this.dusted; u.uBake.value = this.colour; u.uSquash.value = press * (1.1 - 0.7 * this.round) * (this.look.dents && this.round > 0.4 ? 0.2 : 1); u.uLean.value.set(this.at.x, this.at.y).multiplyScalar(-0.10 * press); this.dress(); if (press > 0.5 && !this.long) this.loaf.rotation.y += dt * 1.6; else if (v !== 'shape') this.loaf.rotation.y = this.sink * (this.long ? -0.14 : this.look.mark === 'cross' ? 0.55 : this.look.mark === 'leaf' ? -0.25 : -0.6) /* turned a little, so that the cuts are what one sees */; this.loaf.rotation.x = this.sink * (this.long ? 0.05 : 0.09)
    const oven = v === 'oven'; this.k += ((oven ? 1 : 0) - this.k) * (1 - Math.exp(-dt * 3)); const e = this.k, fl = 1 + 0.06 * Math.sin(this.t * 7) + 0.04 * Math.sin(this.t * 17); this.oven.set(e, this.t); this.oven.foot(u.uSize.value.x * 1.04, u.uSize.value.z * 1.04); this.board.visible = e < 0.9; this.peel.visible = oven || e > 0.5; this.key.intensity = 2.3 - 1.75 * e; this.sky.intensity = 0.5 - 0.25 * e; this.s.environmentIntensity = 0.85 - 0.5 * e; for (const f of this.fire) f.intensity = 9 * e * fl
    this.show += ((oven || v === 'done' ? 0 : 1) - this.show) * (1 - Math.exp(-dt * 6)); const y0 = this.height(this.at.x, this.at.y), away = 1 - this.show, P = v === 'shape' ? this.paw.group : this.grip.group; this.paw.group.visible = v === 'shape' && this.show > 0.03; this.grip.group.visible = v !== 'shape' && this.show > 0.03; this.blade.visible = v === 'score' && this.show > 0.03; this.sieve.visible = v === 'flour' && this.show > 0.03
    const hover = v === 'shape' ? 0.42 - 0.26 * this.lean : v === 'flour' ? 0.72 : 0.20 - 0.21 * this.lean; this.pawY += (y0 + hover + away * 1.6 - this.pawY) * (1 - Math.exp(-dt * 18)); const x = this.at.x, z = this.at.y + away * 2.4, y = this.pawY
    if (v === 'shape') { P.position.set(x, y, z + 0.24); P.rotation.set(0.34 - 0.14 * this.lean, -0.2 - x * 0.12, 0) }
    else if (v === 'flour') { const j = this.lean * Math.sin(this.t * 34) * 0.03; this.sieve.position.set(x + j, y, z); P.position.set(x + j, y + 0.03, z + 1.12); P.rotation.set(0.2, -0.05, 0) }
    else { this.blade.position.set(x, y, z); this.blade.rotation.set(0.55, -0.5, 0.35); P.position.set(x - 0.42 + 0.02, y + 0.62, z + 0.92); P.rotation.set(0.5, -0.32, 0) }
    u.uLift.value = this.cuts.length > 2 ? 0.4 : 1; this.glow.set(this.sink, this.key, this.sky, this.s); this.steam.visible = v === 'done'; if (v === 'done' && !this.set.g.visible) this.set.lay(0, 1.2 * Math.max(1, u.uSize.value.x * 0.82), -0.12); this.set.g.visible = v === 'done'; this.su.uT.value = this.t; this.su.uOn.value += ((v === 'done' ? 1 : 0) - this.su.uOn.value) * (1 - Math.exp(-dt * 1.5))
    const X = new THREE.Matrix4(); for (let i = 0; i < 260; i++) { const o = i * 7, d = this.dp; if (d[o + 6] > 0) { d[o + 6] -= dt * 1.6; d[o + 4] -= dt * 2.4; for (let j = 0; j < 3; j++) d[o + j] += d[o + 3 + j] * dt; if (d[o + 1] < 0) d[o + 6] = 0 } const q = d[o + 6] > 0 ? 0.6 + 0.4 * d[o + 6] : 0; X.makeScale(q, q, q).setPosition(d[o], d[o + 1], d[o + 2]); this.dust.setMatrixAt(i, X) } this.dust.instanceMatrix.needsUpdate = true
    { const s = u.uRound.value * 3 + u.uBake.value * 5 + u.uSquash.value * 7 + u.uLean.value.x * 11 + u.uLean.value.y * 13 + this.loaf.rotation.y * 17; if (Math.abs(s - this.cast) > 1e-4) { this.cast = s; lens.touch(this.s) } }
    if (!blind) lens.shoot(this.r, this.s, this.cam, V(0, 0.45, 0.2), 0.03, 0.06)
  }
}
