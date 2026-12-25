import * as THREE from 'three'
/** Shared by reference: put these exact objects in your materials' uniforms and they stay current. */
export const uniforms = {
  uTime: { value: 0 },
  /** Direction from the ground TO the sun (or moon at night). */
  uSunDir: { value: new THREE.Vector3(0.5, 0.7, 0.4).normalize() },
  uSunColor: { value: new THREE.Color('#fff0d0') },
  uSkyColor: { value: new THREE.Color('#9cc7ee') },
  uGroundColor: { value: new THREE.Color('#7c8a4e') },
  uFogColor: { value: new THREE.Color('#cfe0e6') },
  uNight: { value: 0 },
  uGolden: { value: 0 },
  /** xz wind direction * strength. Gusts are computed from uTime in WIND_GLSL. */
  uWind: { value: new THREE.Vector2(0.8, 0.35) },
  /** xyz = player feet, w = radius that bends grass. */
  uPlayer: { value: new THREE.Vector4(0, 0, 0, 0.7) },
}
export type SharedUniforms = typeof uniforms
/** One wind for everything. Returns an xz offset in metres for a point 1 m off the ground; scale it by height. */
export const WIND_GLSL = /* glsl */`
uniform float uTime; uniform vec2 uWind;
vec2 windAt(vec3 wp){
  vec2 d = normalize(uWind); float s = length(uWind);
  float g = sin(dot(wp.xz, d)*0.12 - uTime*1.1) * 0.5 + 0.5;
  g *= 0.55 + 0.45*sin(dot(wp.xz, vec2(-d.y,d.x))*0.07 + uTime*0.37);
  float f = sin(uTime*3.1 + wp.x*0.9 + wp.z*1.3) * 0.18 + sin(uTime*5.3 + wp.x*2.1 - wp.z*1.7) * 0.07;
  return d * s * (g*0.32 + f*0.35 + 0.05);
}`
