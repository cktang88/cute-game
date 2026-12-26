import * as THREE from 'three'
import { NOISE, noise } from './kit.ts'
/** Steam as it hangs in the light: one soft sheet that turns to the camera, with torn wisps climbing through it. `amount` 0..1 or a little more. */
export function plume(wide = 1.5, tall = 2.6) {
  const u = { tNoi: noise(), uT: { value: 0 }, uA: { value: 0 }, uS: { value: new THREE.Vector2(wide, tall) } }
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: u, vertexShader: 'varying vec2 v; uniform vec2 uS; void main(){ v=uv; vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),c=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),up=normalize(c+vec3(0.,.8,0.)); vec3 p=(modelMatrix*vec4(0.,0.,0.,1.)).xyz+r*(uv.x-.5)*uS.x+up*(uv.y-.04)*uS.y; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader: `varying vec2 v; uniform float uT,uA; ${NOISE} void main(){ float y=v.y,x=(v.x-.5)*2.; float sway=(f1(vec2(y*1.1-uT*.32,3.))-.47)*1.5*y; float w=mix(.40,.85,y); x-=sway; vec2 q=vec2(x*1.5,y*1.7-uT*.62); vec2 k=vec2(f1(q*1.2+5.),f1(q*1.2+11.))-.47; float a=f1(q+k*1.6),b=f1(q*2.3+k*2.4+vec2(0.,-uT*.5)); float d=smoothstep(.36,.72,a*.72+b*.36); float e=smoothstep(w,w*.15,abs(x))*smoothstep(0.,.10,y)*pow(max(0.,1.-y),1.25); gl_FragColor=vec4(vec3(.96,.98,1.),min(.85,d*e*uA*1.25)); }` })
  const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); o.frustumCulled = false; o.renderOrder = 9
  return { mesh: o, tick(t: number, amount: number) { u.uT.value = t; u.uA.value = amount; o.visible = amount > 0.01 } }
}
