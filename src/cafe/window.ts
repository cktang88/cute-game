import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { tearoom } from '../explore/places/tearoom.ts'
/** What one sees through the big window while the tearoom is open: a room with depth, drawn on one pane. Lamps, shelves with cups and tins, the back of the machine. */
export function lightWindow(ctx: Ctx) {
  const W = 3.02, H = 1.34, eye = { value: new THREE.Vector3() }, u = { uEye: eye, uT: { value: 0 } }, m = new THREE.MeshStandardMaterial({ color: '#000000', roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
      varying vec3 vL; uniform vec3 uEye; uniform float uT;
      float hh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
      float bx(vec2 p,vec2 b,float w){ vec2 d=abs(p)-b; return smoothstep(w,-w,max(d.x,d.y)); }
      vec3 room(vec3 o,vec3 d){ const float DEEP=1.7; vec3 lo=vec3(-1.75,-.95,-DEEP),hi=vec3(1.75,1.0,.0); vec3 t3=(mix(lo,hi,step(0.,d))-o)/d; float t=min(t3.x,min(t3.y,t3.z)); vec3 p=o+d*t; float w=max(.004,fwidth(p.x)+fwidth(p.y)); vec3 c=vec3(.52,.37,.22);
        if(t==t3.z){ // the back wall: green panels below, two shelves above, and what stands on them
          c=mix(vec3(.10,.19,.15),vec3(.60,.44,.27),smoothstep(-.12-w,-.12+w,p.y)); for(int s=0;s<2;s++){ float y0=.12+float(s)*.42; c*=1.-.38*smoothstep(.16,0.,y0-.025-p.y)*step(p.y,y0-.025); c=mix(c,vec3(.24,.12,.06),bx(p.xy-vec2(0.,y0-.012),vec2(1.42,.014),w)); float g=.155,i=floor(p.x/g),r=hh(vec2(i,float(s))),hgt=.05+.075*r; if(abs(i*g+g*.5)<1.36&&r>.14){ vec2 q=vec2(p.x-(i+.5)*g,p.y-y0-hgt); vec3 k=r<.42?vec3(.88,.82,.70):r<.6?vec3(.20,.36,.32):r<.78?vec3(.66,.28,.20):vec3(.80,.58,.24); float a=bx(q,vec2(.038+.018*hh(vec2(i,3.)),hgt),w); c=mix(c,k*(.72+.5*smoothstep(.05,-.05,q.x)),a); } }
          c=mix(c,vec3(.09,.17,.13),bx(p.xy-vec2(-.72,-.30),vec2(.42,.24),w)); c=mix(c,vec3(.74,.55,.24),bx(p.xy-vec2(-.72,-.05),vec2(.45,.022),w)); }
        else if(t==t3.x) c=vec3(.50,.36,.22)*(.72+.2*step(.5,fract(p.z*3.))); else if(t==t3.y) c=d.y<0.?vec3(.20,.10,.05):vec3(.34,.24,.15);
        // the counter between, and two lamps over it
        { float q=(-.95-o.z)/d.z; vec3 s=o+d*q; if(q<t){ float a=bx(s.xy-vec2(.1,-.72),vec2(1.6,.36),w); c=mix(c,vec3(.13,.080,.050)*(1.+.8*smoothstep(-.42,-.36,s.y)),a); if(a>.5) p=s; } }
        float lit=0.; vec3 gl=vec3(0.); for(int i=0;i<3;i++){ vec3 l=vec3(-1.+float(i)*1.0,.56,-.85); lit+=1./(.32+dot(p-l,p-l)*1.5); float k=dot(l-o,d)/dot(d,d); vec3 n=o+d*k-l; float r=length(n); gl+=vec3(1.,.70,.36)*(exp(-r*r*90.)*2.4+exp(-r*r*9.)*.20); }
        return c*vec3(1.,.74,.46)*lit*.62+gl; }`)
      .replace('#include <emissivemap_fragment>', `{ vec3 d=normalize(vL-uEye); vec3 c=room(vec3(vL.xy,-.001),d); float fr=pow(1.-abs(d.z),3.); float st=smoothstep(.05,.0,abs(fract((vL.x+vL.y*.55)*.42+.2)-.5)-.13); c=mix(c,vec3(.55,.66,.70),.05+.30*fr+.05*st); totalEmissiveRadiance=c*1.15; }`)
  }; m.customProgramCacheKey = () => 'cafe-window'
  const o = new THREE.Mesh(new THREE.PlaneGeometry(W, H), m), d = tearoom.door; o.position.set(d.x - 3.3, d.y + 1.39, d.z - 0.0235); o.rotation.y = Math.PI; o.visible = false; ctx.spaces.world.scene.add(o)
  const c = new THREE.Vector3(); return (dt: number) => { o.visible = tearoom.open; if (!o.visible) return; u.uT.value += dt; eye.value.copy(o.worldToLocal(c.copy(ctx.cam.camera.position))) }
}
