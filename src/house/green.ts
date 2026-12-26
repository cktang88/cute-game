/** What the tearoom's windows look out on: the real green, taken from where the building stands as you go in, and hung round the room. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { tearoom } from '../explore/places/tearoom.ts'
const N = 768, EYE = 1.75; let cc: THREE.CubeCamera | null = null, rt: THREE.WebGLCubeRenderTarget | null = null
const U = { tG: { value: null as THREE.CubeTexture | null }, uC: { value: new THREE.Vector3(130, EYE, 0) }, uK: { value: 1 }, uWet: { value: 0 }, /** -1 where the room looks the same way as the valley does, 1 where it is turned about */ uTurn: { value: 1 }, /** paving at the door */ uPave: { value: 1 }, /** how far off things are, squared */ uFar: { value: 190 }, /** daylight outside is brighter than the room */ uLift: { value: 1 }, uT: { value: new THREE.Color(1, 1, 1) } }
/** The view hangs on a drum round the room, so that things outside slide past the glazing bars as you walk. */
const drum = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; gl_Position.z=gl_Position.w*.99999; }',
  fragmentShader: `uniform samplerCube tG; uniform vec3 uC,uT; uniform float uK,uWet,uLift,uPave,uFar,uTurn; varying vec3 w; float gh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
/** Paving close by, where the picture has nothing sharp to offer: stones with grass between. */
vec3 pave(vec2 p){ vec2 g=floor(p*1.35),f=fract(p*1.35); float a=9.,b=9.,id=0.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 o=vec2(float(i),float(j)),c=g+o; vec2 q=o+vec2(gh(c),gh(c+7.3))*.7+.15-f; float l=dot(q,q); if(l<a){ b=a; a=l; id=gh(c+3.1); } else if(l<b) b=l; } float e=sqrt(b)-sqrt(a), s=smoothstep(.05,.16,e+.05*gh(floor(p*40.))); vec3 st=mix(vec3(.62,.56,.45),vec3(.42,.42,.4),id)*(.86+.22*smoothstep(.1,.5,e)+.1*gh(floor(p*22.))); vec3 gr=mix(vec3(.13,.22,.07),vec3(.27,.38,.12),gh(floor(p*vec2(46.,30.)))); return mix(gr,st,s*step(.12,id)); }
void main(){ vec3 d=normalize(w-cameraPosition), o=cameraPosition-uC; float a=dot(d.xz,d.xz),b=dot(o.xz,d.xz),c=dot(o.xz,o.xz)-uFar; float t=(-b+sqrt(max(0.,b*b-a*c)))/max(a,1e-4); float gg=-1.; vec3 h=o+d*t; if(d.y<0.&&uPave>.5){ float g=(-${EYE.toFixed(2)}-o.y)/d.y; if(g<t){ h=o+d*g; gg=g; } } vec3 q=normalize(h); q.y=max(q.y,uPave>.5?-.42:-.9); vec3 col=textureCube(tG,vec3(-q.x*uTurn,q.y,-q.z*uTurn)).rgb; if(gg>0.&&uPave>.5){ float r=length(h.xz*vec2(.85,1.)); float k=1.-smoothstep(7.,11.5,r+2.*gh(floor(h.xz*9.))*.3); if(k>0.){ vec3 l=vec3(0.); for(int i=0;i<4;i++){ float an=.5+float(i)*.7; l+=textureCube(tG,vec3(cos(an),-.22,-sin(an))).rgb; } float lum=clamp(dot(l,vec3(.083)),.004,1.2); col=mix(col,pave(h.xz)*lum*2.2*mix(vec3(1.),l/max(dot(l,vec3(.333)),1e-4),.35),k); } }
  { float g0=dot(col,vec3(.3,.55,.15)); col=mix(vec3(g0),col,1.-.22*uLift)*(1.+1.5*uLift)+uLift*vec3(.05,.052,.05); }
  float gy=dot(col,vec3(.3,.55,.15)); col=mix(col,mix(vec3(gy),col,.45)*vec3(.62,.7,.76)+vec3(.05,.06,.065),uWet); gl_FragColor=vec4(col*uK*uT,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); drum.position.set(130, 0, 0); drum.renderOrder = -9; drum.frustumCulled = false; drum.visible = false; drum.name = 'green'
let at = ''
function camera(ctx: Ctx) { if (!cc) { rt = new THREE.WebGLCubeRenderTarget(ctx.quality === 'low' ? 384 : N, { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearFilter }); cc = new THREE.CubeCamera(1, 700, rt); cc.coordinateSystem = ctx.renderer.coordinateSystem; cc.updateCoordinateSystem() } }
/** The same from any tower: each side seen from `r` metres out from the middle, so the walls are never in the way. Below there is only what lies below. */
export function takeView(ctx: Ctx, e: { x: number; y: number; z: number; r: number }, room: { x: number; turn: number } = { x: 160, turn: 1 }) {
  camera(ctx); at = 'tower'; U.uC.value.set(room.x, EYE, 0); U.uTurn.value = room.turn; drum.position.set(room.x, 0, 0); U.uPave.value = 0; U.uFar.value = 3400; U.uWet.value = 0; const R = ctx.renderer, was = R.getRenderTarget(), me = ctx.player.object.visible, v = new THREE.Vector3(); ctx.player.object.visible = false
  for (let f = 0; f < 6; f++) { const c = cc!.children[f] as THREE.PerspectiveCamera; c.getWorldDirection(v); const flat = Math.abs(v.y) < 0.5; cc!.position.set(e.x + (flat ? v.x * e.r : 0), e.y + (v.y > 0.5 ? 12 : 0), e.z + (flat ? v.z * e.r : e.r * (v.y < -0.5 ? -1 : 0))); cc!.updateMatrixWorld(true); c.near = 0.6; c.updateProjectionMatrix(); c.updateMatrixWorld(true); R.setRenderTarget(rt, f); R.clear(); R.render(ctx.spaces.world.scene, c) }
  R.setRenderTarget(was); ctx.player.object.visible = me; U.tG.value = rt!.texture; green.hour = ctx.clock.hour
}
export const green = { drum, /** hour it was taken */ hour: -99, view: U }
/** Take the picture. The valley has to be awake, so this happens on the doorstep, behind the fade. */
export function takeGreen(ctx: Ctx) {
  const other = at !== 'green'; at = 'green'; U.uC.value.set(130, EYE, 0); U.uTurn.value = 1; drum.position.set(130, 0, 0); U.uPave.value = 1; U.uFar.value = 190; if (!other && ctx.quality === 'low' && rt && Math.abs(green.hour - ctx.clock.hour) < 1) return
  camera(ctx)
  const { building: B, door } = tearoom, R = ctx.renderer, was = R.getRenderTarget(), me = ctx.player.object.visible;  ctx.player.object.visible = false
  // each side is seen from just outside its own window, so the building is never in its own way; the front stands clear of a hay rick
  const v = new THREE.Vector3()
  for (let f = 0; f < 6; f++) { if (f === 3) continue; const c = cc!.children[f] as THREE.PerspectiveCamera; c.getWorldDirection(v); const back = v.z > 0.9, side = Math.abs(v.x) > 0.9 ? Math.sign(v.x) : 0; if (side < 0) cc!.position.set(B.x - B.w / 2 - 1.4, door.y + EYE, B.z + 0.6); else cc!.position.set(back ? B.x : B.x + 3.4, door.y + EYE, back ? B.z + B.d / 2 + 1 : B.z - B.d / 2 - 2.4); cc!.updateMatrixWorld(true); c.near = 0.6; c.updateProjectionMatrix(); c.updateMatrixWorld(true); R.setRenderTarget(rt, f); R.clear(); R.render(ctx.spaces.world.scene, c) }
  R.setRenderTarget(was); ctx.player.object.visible = me; U.tG.value = rt!.texture; green.hour = ctx.clock.hour
}
