/** The sea off the west shore at night: whatever stirs it lights it. The oars, the boat's wake, paws in the shallows. It fades by itself in a few seconds. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { heightAt, waterAt } from '../world/layout.ts'
const N = 900, from = new Float32Array(N * 3), born = new Float32Array(N * 4); let pts: THREE.Points | null = null, at = 0, last = -99, dirty = false; const was = new THREE.Vector3()
const U = { uTime: { value: 0 }, uDark: { value: 0 }, uPx: { value: 600 } }
export const gleamTest = { get lit() { return U.uTime.value - last < 6 ? Math.min(at, N) : 0 }, U }
/** One stir at x, z: `n` lights within `r`; `soft`: how much of it is broad glow rather than sparks. */
export function stir(x: number, z: number, n: number, r: number, soft = 0.3) {
  if (!pts || U.uDark.value < 0.05) return; const y = waterAt(x, z); if (y < -1e3) return
  for (let i = 0; i < n; i++) { const k = at++ % N, a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r, s = Math.random() < soft; from[k * 3] = x + Math.sin(a) * d; from[k * 3 + 1] = y + 0.03; from[k * 3 + 2] = z + Math.cos(a) * d; born[k * 4] = U.uTime.value + Math.random() * 0.15; born[k * 4 + 1] = s ? 0.3 + Math.random() * 0.22 : 0.02 + Math.random() * 0.035; born[k * 4 + 2] = s ? 0.2 : 1; born[k * 4 + 3] = s ? 2.2 + Math.random() : 2.5 + Math.random() * 3 }
  last = U.uTime.value; dirty = true
}
export function setupGleam(ctx: Ctx) {
  const g = new THREE.BufferGeometry(); born.fill(-99); g.setAttribute('position', new THREE.BufferAttribute(from, 3)); g.setAttribute('aB', new THREE.BufferAttribute(born, 4))
  pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U,
    vertexShader: `attribute vec4 aB; uniform float uTime, uPx; varying float vA, vS; void main(){ float t = (uTime - aB.x) / aB.w; vec3 p = position; float s = fract(aB.y * 917.); p.x += sin(uTime * .5 + s * 40.) * .08 * t; p.z += cos(uTime * .43 + s * 31.) * .08 * t; vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; { vec4 n = q; n.z += aB.y * .9 + .05; vec4 k = projectionMatrix * n; gl_Position.z = k.z / k.w * gl_Position.w; } /* lies on the water, is not cut by it */ vS = aB.z; vA = t < 0. || t > 1. ? 0. : smoothstep(0., .06, t) * (1. - t) * (1. - t) * (aB.z > .5 ? .6 + .4 * sin(uTime * 5. + s * 60.) : 1.); gl_PointSize = vA > 0. ? clamp(aB.y * (1. + t * .5) * uPx / -q.z, 1.5, 180.) : 0.; }`,
    fragmentShader: `uniform float uDark; varying float vA, vS; void main(){ vec2 c = gl_PointCoord * 2. - 1.; c.y *= vS > .5 ? 1. : 2.; float d = 1. - dot(c, c); if (d <= 0. || vA <= 0.) discard; gl_FragColor = vec4(mix(vec3(.05, .55, .8), vec3(.35, 1., .95), vS) * d * d * vA * uDark * (vS > .5 ? 1.6 : .2), 1.); }` }))
  pts.name = 'strand-gleam'; pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 5; pts.userData.lod = false; pts.userData.noAO = true; pts.userData.noReflect = true; ctx.spaces.world.scene.add(pts)
}
export function gleamTick(ctx: Ctx, near: boolean) {
  if (!pts) return; U.uTime.value = ctx.time; U.uDark.value = near ? Math.max(0, Math.min(1, ctx.clock.night * 1.3 - 0.15)) : 0; pts.visible = U.uDark.value > 0.05 && ctx.time - last < 6; if (dirty) { dirty = false; pts.geometry.attributes.position.needsUpdate = true; pts.geometry.attributes.aB.needsUpdate = true }
  U.uPx.value = ctx.renderer.domElement.height / (2 * Math.tan(ctx.cam.camera.fov * Math.PI / 360))
  const P = ctx.player.position; if (U.uDark.value < 0.05 || ctx.player.carried || Math.hypot(P.x - was.x, P.z - was.z) < 0.22) return; was.copy(P); const w = waterAt(P.x, P.z); if (w > heightAt(P.x, P.z) + 0.03 && P.y < w + 0.15) stir(P.x, P.z, 14, 0.45, 0.2)
}
