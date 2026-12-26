import * as THREE from 'three'
import { uniforms } from '../core/uniforms.ts'
import { FINISH } from './finish.ts'
import { detailArray, LAYER_SCALE } from './tex.ts'
/** One light model for everything in the house: soft baked daylight, lamp glow and sun bounce live in 3D textures (see light.ts). */
const v3d = () => { const t = new THREE.Data3DTexture(new Uint8Array([128, 128, 128, 128]), 1, 1, 1); t.needsUpdate = true; return t }
const c1 = () => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t }
export const HU = {
  uHouse: { value: 0 }, tSky: { value: v3d() as THREE.Data3DTexture }, tLampC: { value: v3d() as THREE.Data3DTexture }, tLampD: { value: v3d() as THREE.Data3DTexture }, tContact: { value: c1() as THREE.Texture },
  uVolMin: { value: new THREE.Vector3() }, uVolInv: { value: new THREE.Vector3(1, 1, 1) },
  uSkyE: { value: new THREE.Color(1, 1, 1) }, uBounceE: { value: new THREE.Color(0, 0, 0) }, uFireE: { value: new THREE.Color(0, 0, 0) }, uAmbE: { value: new THREE.Color(0.2, 0.2, 0.2) },
  tRoom: { value: null as THREE.CubeTexture | null }, uRoomA: { value: new THREE.Vector3() }, uRoomB: { value: new THREE.Vector3() }, uRoomC: { value: new THREE.Vector3() }, uRoomK: { value: 0 },
  uLampK: { value: 0.4 }, uCut: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4(1, 0, 1e6, 0)) }, uKeep: { value: [0, 1, 2].map(() => new THREE.Vector4(1, 1, 0, 0)) }, uRise: { value: new THREE.Vector4() }, uAside: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(1, 1, 0, 0)) }, uAsideK: { value: new THREE.Vector4() }, /** how high up each of them reaches */ uAsideY: { value: new THREE.Vector4(1e3, 1e3, 1e3, 1e3) }, /** the player's middle, and how far whatever hides them has given way */ uVeil: { value: new THREE.Vector4() }, uRiseY: { value: 1e3 }, /** critters: a wall close behind the hero, with the lens in or beyond it: all in the square `uBack` but outside `uBackIn` is open, by so much */ uBack: { value: new THREE.Vector4(1, 1, 0, 0) }, uBackIn: { value: new THREE.Vector4() }, uBackK: { value: 0 }, uCeil: { value: 0 }, uTime: uniforms.uTime,
}
export const PARS = /* glsl */`
uniform highp sampler3D tSky, tLampC, tLampD; uniform sampler2D tContact; uniform vec3 uVolMin, uVolInv, uSkyE, uBounceE, uFireE, uAmbE; uniform samplerCube tRoom; uniform vec3 uRoomA, uRoomB, uRoomC; uniform float uRoomK; uniform float uHouse, uLampK, uCeil, uTime; uniform vec4 uCut[6], uKeep[3], uRise, uAside[4]; uniform vec4 uAsideK, uAsideY; uniform vec4 uVeil, uBack, uBackIn; uniform float uRiseY, uBackK;
varying vec3 vHW;
${FINISH}
float hIgn(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715)))); }
bool hIn(vec4 r){ return all(greaterThan(vHW.xz,r.xy))&&all(lessThan(vHW.xz,r.zw)); }
/** Rooms beside the open one stay whole: nothing in them is cut. */
bool hKept(){ return hIn(uKeep[0])||hIn(uKeep[1])||hIn(uKeep[2]); }
/** 0..1: how far the room this point is in has been put away. */
float hGone(){ if(uHouse<0.5||hKept()) return 0.0; float g=0.0; for(int i=0;i<6;i++) if(dot(uCut[i].xy,vHW.xz)>uCut[i].z) g=max(g,uCut[i].w); return min(g,1.0); }
void hCut(float bias, float keep){ if(uHouse<0.5) return; if(uRiseY<900.0&&hIn(uRise)&&vHW.y>uRiseY-0.5*hH(floor(vec3(vHW.x+vHW.z,0.0,0.0)*3.2))) discard; float n=hIgn(gl_FragCoord.xy); if(vHW.y>0.006) for(int i=0;i<4;i++) if(n<uAsideK[i]&&vHW.y<uAsideY[i]&&hIn(uAside[i])) discard; if(uVeil.w>0.001&&vHW.y>0.04){ vec3 d=uVeil.xyz-cameraPosition,q=vHW-cameraPosition; float L=length(d),t=dot(q,d)/(L*L); if(t<1.0-0.3/L&&n<uVeil.w*(1.0-smoothstep(0.8,1.0,length(q-d*t)/(0.08+0.78*max(t,0.0))))) discard; } if(uBackK>0.001&&vHW.y>0.04&&n<uBackK&&hIn(uBack)&&!hIn(uBackIn)) discard; if(vHW.y<keep||hKept()) return; for(int i=0;i<6;i++){ vec4 c=uCut[i]; if(c.w>0.001 && dot(c.xy,vHW.xz)>c.z-bias && n<c.w) discard; } }
/** The room itself, seen in something shiny: the picture is bent to fit the walls. */
vec3 hRoom(vec3 r, float rough, vec3 other){ if(uRoomK<0.5||any(lessThan(vHW,uRoomA-0.25))||any(greaterThan(vHW,uRoomB+0.25))) return other; vec3 q=clamp(vHW,uRoomA+0.02,uRoomB-0.02), t=max((uRoomA-q)/r,(uRoomB-q)/r); return textureLod(tRoom,q+r*min(t.x,min(t.y,t.z))-uRoomC,rough*6.5).rgb; }
vec3 hIrr(vec3 n, vec3 r, float rough, vec3 f0, vec2 dfg, float ao, out vec3 spec){
  vec3 q=(vHW+n*0.17-uVolMin)*uVolInv; vec4 s=texture(tSky,q), lc=texture(tLampC,q), ld=texture(tLampD,q);
  float si=s.a*s.a*4.0; si*=0.55+0.62*si; vec3 sd=s.xyz*2.0-1.0, l=lc.rgb*lc.rgb*6.0*uLampK, dd=ld.xyz*2.0-1.0; float bo=lc.a*lc.a*4.0, fi=ld.a*ld.a*4.0;
  if(vHW.y<0.09&&n.y>0.5) { float gn=hGone(); ao*=mix(texture(tContact,q.xz).r,1.0,gn); l*=1.0-gn*0.7; fi*=1.0-gn; }
  vec3 warmth=vec3(1.0,0.93,0.84);
  vec3 E=uSkyE*si*(0.42+0.58*max(0.0,1.0+1.05*dot(n,sd)))+l*(0.36+0.64*max(0.0,1.0+0.95*dot(n,dd)))+uBounceE*bo*(1.0-0.45*n.y)+uFireE*fi+uAmbE*mix(vec3(1.0),warmth,0.5-0.5*n.y)*(0.85+0.15*n.y);
  E*=ao; E*=mix(vec3(1.0),vec3(1.2,1.08,0.9),smoothstep(0.3,1.0,-n.y)*step(2.3,vHW.y));
  float sh=mix(60.0,2.0,sqrt(rough)); float dl=length(dd)+1e-3;
  vec3 env=uSkyE*si*(0.35+1.1*pow(max(0.0,0.5+0.5*dot(r,normalize(sd+1e-3))),mix(14.0,2.0,rough))*(rough<0.35?0.75+0.5*smoothstep(-0.1,0.1,sin(r.x*9.0+r.z*7.0)*sin(r.y*8.0)):1.0));
  env+=l*(0.3+pow(max(0.0,dot(r,dd/dl)),sh)*mix(5.0,1.0,rough)*dl)+uBounceE*bo*0.6*(1.0-0.5*r.y)+uFireE*fi*0.6+uAmbE;
  spec=env*0.42*(f0*dfg.x+dfg.y)*mix(ao,1.0,0.3);
  return E; }
`
const NOPOINT = THREE.ShaderChunk.lights_fragment_begin.replace('#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )', '#if 0')
/** Sun that only just skims a surface fades out, before its own shadow map starts to stripe it. */
const SUN = NOPOINT.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= smoothstep( 0.03, 0.24, dot( nonPerturbedNormal, directLight.direction ) );')
if (SUN === NOPOINT) console.warn('house: sun chunk changed')
const LIGHT = /* glsl */`
{ vec3 wn=normalize((vec4(normal,0.0)*viewMatrix).xyz), vd=normalize((vec4(normalize(vViewPosition),0.0)*viewMatrix).xyz);
  vec3 F0=mix(vec3(0.04),diffuseColor.rgb,metalnessFactor), sp; float hAO=1.0;
  HOUSE_AO
  HOUSE_FLOOR
  if(uHouse>0.5){ vec3 E=hIrr(wn,reflect(-vd,wn),material.roughness,F0,material.dfg,hAO,sp);
    reflectedLight.indirectDiffuse=E*diffuseColor.rgb*(1.0-metalnessFactor)*RECIPROCAL_PI; float gl=max(metalnessFactor,smoothstep(0.4,0.22,material.roughness)); if(gl>0.01){ vec3 k=F0*material.dfg.x+material.dfg.y; sp=mix(sp*(1.0+0.7*metalnessFactor),hRoom(reflect(-vd,wn),material.roughness,sp*(1.0+0.7*metalnessFactor)/max(k,vec3(1e-3)))*k*1.25*mix(hAO,1.0,0.4),gl); } reflectedLight.indirectSpecular=sp; }
  else { vec3 r=reflect(-vd,wn); reflectedLight.indirectSpecular+=F0*mix(vec3(0.35,0.3,0.26),vec3(1.0,0.98,0.95),smoothstep(-0.4,0.8,r.y+0.35*sin(r.x*5.0)*sin(r.z*4.0)))*(0.25+0.75*metalnessFactor)*0.8*(1.0-0.5*roughnessFactor); /* out of doors: the wood's light is green, but a white wall under it still reads as white */ reflectedLight.indirectDiffuse=mix(vec3(dot(reflectedLight.indirectDiffuse,vec3(0.3,0.59,0.11))),reflectedLight.indirectDiffuse,0.55)*vec3(1.2,1.17,1.12); }
  HOUSE_POST
}`
export interface PatchOpts { cut?: 'shell' | 'item' | 'ceil' | 'floor'; ao?: string; post?: string; vertPars?: string; vert?: string; fragPars?: string; color?: string; normal?: string; rough?: string }
export function patch<T extends THREE.MeshStandardMaterial>(m: T, o: PatchOpts = {}): T {
  const cut = o.cut === 'shell' ? 'hCut(0.16,0.13);' : o.cut === 'item' ? 'hCut(-0.02,-1.0); if(uHouse>0.5&&hIgn(gl_FragCoord.xy)>smoothstep(0.3,0.75,length(vViewPosition))) discard;' : o.cut === 'ceil' ? 'if(uHouse>0.5&&hIgn(gl_FragCoord.xy)<uCeil) discard; hCut(0.0,-1.0);' : o.cut === 'floor' ? 'if(uHouse>0.5&&(vHW.y>0.006&&hIgn(gl_FragCoord.xy)<hGone()||uRiseY<0.0&&hIn(uRise)&&hH(floor(vec3(vHW.xz*vec2(1.3,5.0),1.0)))>uRiseY+1.0)) discard;' : ''
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, HU, (m.userData.u ?? {}))
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vHW;\n${o.vertPars ?? ''}`).replace('#include <project_vertex>', `#include <project_vertex>\n{ vec4 hp=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nhp=instanceMatrix*hp;\n#endif\nvHW=(modelMatrix*hp).xyz; }\n${o.vert ?? ''}`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${PARS}\n${o.fragPars ?? ''}`)
      .replace('#include <clipping_planes_fragment>', cut).replace('#include <color_fragment>', `#include <color_fragment>\n${o.color ?? ''}\n${o.cut === 'floor' ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(0.3,0.59,0.11)))*vec3(0.62,0.6,0.58),hGone()*0.55);' : ''}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${o.rough ?? ''}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${o.cut === 'floor' ? '#ifdef USE_BUMPMAP\n{ vec2 bw=fwidth(vBumpMapUv)*1024.0; normal=normalize(mix(normal,nonPerturbedNormal,smoothstep(0.7,2.2,max(bw.x,bw.y)))); }\n#endif' : ''}\n${o.normal ?? ''}`)
      .replace('#include <lights_fragment_begin>', SUN).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + LIGHT.replace('HOUSE_AO', o.ao ?? '').replace('HOUSE_FLOOR', o.cut === 'floor' ? 'if(uHouse>0.5&&vHW.y<0.09&&wn.y>0.5){ float ct=mix(texture(tContact,((vHW+wn*0.17-uVolMin)*uVolInv).xz).r,1.0,hGone()); reflectedLight.directDiffuse*=mix(0.45,1.0,ct); } F0=mix(F0,vec3(0.11),smoothstep(0.34,0.16,material.roughness));' : '').replace('HOUSE_POST', o.post ?? ''))
  }
  m.customProgramCacheKey = () => JSON.stringify(o)
  return m
}
const uberOpts = (cut: PatchOpts['cut'], dbl: boolean): PatchOpts => ({
  cut, vertPars: 'attribute vec3 color2; attribute vec4 surf; varying vec3 vC2; varying vec4 vSurf; varying vec2 vDUv;', vert: 'vC2=color2; vSurf=surf; vDUv=uv;',
  fragPars: `uniform mediump sampler2DArray tDetail; varying vec3 vC2; varying vec4 vSurf; varying vec2 vDUv; vec4 hT; const float LS[19]=float[19](${LAYER_SCALE.map(v => v.toFixed(2)).join(',')});`,
  color: `{ int L=int(vSurf.z+0.5); hT=texture(tDetail,vec3(vDUv*LS[L],float(L))); diffuseColor.rgb=mix(vColor.rgb,vC2,hT.a)*(hT.r*2.0)*0.86; float hv=hN(vHW*1.7)*0.65+hN(vHW*6.1)*0.35-0.5; diffuseColor.rgb*=1.0+hv*vec3(0.24,0.27,0.32); }`,
  rough: 'roughnessFactor=clamp(vSurf.x+(hT.b-0.5)*0.5*(1.0-vSurf.y*0.4),0.05,1.0); metalnessFactor=vSurf.y; { int L3=int(vSurf.z+0.5); float fe=(L3==17||vSurf.y>0.3)?fEdge(normalize(vNormal),vViewPosition):0.0; if(vSurf.y>0.3) fMetal(diffuseColor.rgb,roughnessFactor,fe,vHW); else if(L3==17) fPaint(diffuseColor.rgb,roughnessFactor,fe,vHW); }',
  normal: `{ int L2=int(vSurf.z+0.5); vec2 hw=fwidth(vDUv*LS[L2]); float hh=hT.g*0.011*(1.0-0.85*smoothstep(0.012,0.05,max(hw.x,hw.y))); if((L2==2||L2==16||(L2>=9&&L2<=12))&&vSurf.w>0.05&&vSurf.w<2.0){ hh+=fFold(vHW)*(L2==16?0.6:1.0); } vec2 dh=vec2(dFdx(hh),dFdy(hh)); if(L2==18){ vec2 du=vDUv*LS[18],ux=dFdx(du),uy=dFdy(du); dh=vec2(textureGrad(tDetail,vec3(du+ux,18.0),ux,uy).g-hT.g,textureGrad(tDetail,vec3(du+uy,18.0),ux,uy).g-hT.g)*0.014; } vec3 vS=normalize(dFdx(-vViewPosition)),vT=normalize(dFdy(-vViewPosition)); vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition); vec3 R1=cross(sy,normal),R2=cross(normal,sx); float d=dot(sx,R1)*faceDirection; vec3 g=sign(d)*(dh.x*R1+dh.y*R2)/max(abs(d),1e-9); g*=min(1.0,0.55/max(length(g),1e-4)); normal=normalize(normal-g); }`,
  ao: 'hAO*=mix(1.0,mix(0.62,1.0,smoothstep(0.0,0.42,vHW.y)),(1.0-smoothstep(0.45,0.9,abs(wn.y)))*step(uHouse,1.5)); hAO*=1.0-0.22*smoothstep(0.0,0.95,-wn.y);',
  post: `float sheen=min(vSurf.w,1.0); float fr=fFuzz(normal,normalize(vViewPosition)); float vel=(int(vSurf.z+0.5)==3?1.0:0.0)*sheen; reflectedLight.indirectDiffuse*=(1.0-0.22*vel)*(1.0+sheen*fr*(1.6+1.2*vel)); reflectedLight.directDiffuse*=(1.0-0.15*vel)*(1.0+sheen*fr*(1.0+0.4*vel));
    if(vSurf.w>=2.0){ float e=vSurf.w-2.0; vec3 g=vColor.rgb*(0.75+hT.r*0.5); if(e>=4.0) totalEmissiveRadiance+=g*(e-3.0)*(0.88+0.12*sin(uTime*9.0+vHW.x*13.0)*sin(uTime*6.3+vHW.z*17.0)); else totalEmissiveRadiance+=g*e*uLampK; }` + (dbl ? 'reflectedLight.indirectDiffuse*=1.1;' : ''),
})
const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p)
const mk = (cut: PatchOpts['cut'], side: THREE.Side) => { const m = std({ vertexColors: true, side }); m.userData.u = { get tDetail() { return { value: detailArray() } } }; const p = patch(m, uberOpts(cut, side === THREE.DoubleSide)); return p }
/** Everything solid, leafy or sheer in the house uses one of these. Vertex data carries the colours and finish. */
export const M = {
  solid: mk('item', THREE.FrontSide), leaf: mk('item', THREE.DoubleSide), trim: mk('shell', THREE.DoubleSide), ceil: mk('ceil', THREE.DoubleSide), ground: mk('floor', THREE.FrontSide),
  glass: patch(std({ vertexColors: true, transparent: true, opacity: 0.22, roughness: 0.06, metalness: 0, depthWrite: false }), { cut: 'item', post: 'float gf=pow(1.0-saturate(abs(dot(normal,normalize(vViewPosition)))),3.0); float big=1.0-step(1.5,uHouse); reflectedLight.indirectDiffuse*=0.25; reflectedLight.directDiffuse*=0.1; diffuseColor.a=clamp(0.06+gf*0.8+dot(reflectedLight.directSpecular+reflectedLight.indirectSpecular,vec3(0.3)),0.0,0.92);' }),
}
M.trim.name = 'house-trim'
for (const k in M) (M as any)[k].userData.shared = true
