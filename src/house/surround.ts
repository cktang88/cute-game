/**
 * When the lens has to stand outside an outer wall, that wall opens, and past the corner of the room one would look into the flower bed by the house, as if it grew in the parlour.
 * So round the opening it is simply dark, like the edge of a stage. Just outside the wall the opening fills the whole picture, so nothing jumps as the lens goes through.
 */
import * as THREE from 'three'
import { roomAt, type Room } from './plan.ts'
const U = { uRoom: { value: new THREE.Vector4() }, uTop: { value: 3 }, uOut: { value: new THREE.Vector2() }, uInv: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uCol: { value: new THREE.Color('#15110e') } }, m4 = new THREE.Matrix4()
let quad: THREE.Mesh | null = null
function make() {
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'uniform mat4 uInv; varying vec3 vFar; void main(){ vec4 q = uInv * vec4(position.xy * 2., 1., 1.); vFar = q.xyz / q.w; gl_Position = vec4(position.xy * 2., 0., 1.); }',
    fragmentShader: /* glsl */`uniform vec4 uRoom; uniform float uTop; uniform vec2 uOut; uniform vec3 uEye, uCol; varying vec3 vFar;
/** How far inside the opening the look goes through the wall, metres at the wall. */
float through(float e, float d, float at, vec2 o, vec2 v, vec2 lo, vec2 hi){ float t = (at - e) / (abs(d) < 1e-5 ? 1e-5 : d); if (t <= 0.) return -1.; vec2 p = o + v * t, a = min(p - lo, hi - p); return min(a.x, a.y); }
void main(){ vec3 d = vFar - uEye; float k = -1.;
  if (uOut.x != 0.) k = max(k, through(uEye.x, d.x, uOut.x > 0. ? uRoom.y : uRoom.x, uEye.zy, d.zy, vec2(uRoom.z, -.03), vec2(uRoom.w, uTop)));
  if (uOut.y != 0.) k = max(k, through(uEye.z, d.z, uOut.y > 0. ? uRoom.w : uRoom.z, uEye.xy, d.xy, vec2(uRoom.x, -.03), vec2(uRoom.y, uTop)));
  float a = 1. - smoothstep(-.05, .02, k); if (a < .01) discard; gl_FragColor = vec4(uCol, a); }` })
  quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); quad.frustumCulled = false; quad.renderOrder = 999; quad.name = 'surround'; quad.visible = false; return quad
}
/** `f`: whom one looks at. */
export function surround(scene: THREE.Scene, cam: THREE.Camera, f: THREE.Vector3, on: boolean) {
  if (!quad) scene.add(make()); const c = cam.position, r: Room | null = on ? roomAt(f.x, f.z) : null
  if (!r || r.zone !== 'main' || roomAt(c.x, c.z)) { quad!.visible = false; return }
  const x = c.x < r.x0 ? -1 : c.x > r.x1 ? 1 : 0, z = c.z < r.z0 ? -1 : c.z > r.z1 ? 1 : 0; quad!.visible = !!(x || z); if (!quad!.visible) return
  U.uRoom.value.set(r.x0, r.x1, r.z0, r.z1); U.uTop.value = r.h; U.uOut.value.set(x, z); U.uEye.value.copy(c); U.uInv.value.copy(cam.matrixWorld).multiply(m4.copy((cam as THREE.PerspectiveCamera).projectionMatrix).invert())
}
