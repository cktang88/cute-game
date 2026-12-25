import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { uniforms } from '../core/uniforms.ts'

/** Puffs, droplets, grass bits and paw prints. Written once when born, then animated on the GPU. */
const N = 360, F = 90
export function createFx(ctx: Ctx) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = N
  const attr = (n: string, s: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a }
  const P = attr('aP', 4), V = attr('aV', 4), C = attr('aC', 4) // position+birth, velocity+life, colour+kind (0 puff, 1 drop, 2 blade)
  for (let i = 0; i < N; i++) P.setW(i, -99)
  const m = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })
  m.onBeforeCompile = s => {
    s.uniforms.uTime = uniforms.uTime
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aP, aV, aC; uniform float uTime; varying vec4 vC; varying vec2 vQ; varying float vA;')
      .replace('#include <begin_vertex>', /* glsl */`float age = uTime - aP.w, u = clamp(age / aV.w, 0., 1.); float k = aC.w; vQ = position.xy; vC = aC; vA = step(0., age) * step(age, aV.w);
        float drag = k < .5 ? 2.6 : k < 1.5 ? .4 : k < 2.5 ? 1.6 : 1.1, grav = k < .5 ? -.35 : k < 1.5 ? 9. : k < 2.5 ? 3.2 : .5; vec3 c = aP.xyz + aV.xyz * (1. - exp(-drag * age)) / drag; c.y -= .5 * grav * age * age; if (k > 2.5) { float w = age * 5.5 + aP.x * 7.; c.xz += vec2(cos(w), sin(w)) * (.55 - .25 * u); }
        float sz = (k < .5 ? mix(.07, .26, sqrt(u)) : k < 1.5 ? .016 : k < 2.5 ? .03 : .052) * vA; vA *= k < .5 ? (1. - u) * (1. - u) * .5 : smoothstep(1., .7, u);
        vec2 q = position.xy * sz; if (k > 1.5) { float a = age * 7. + aP.x * 9.; q = mat2(cos(a), sin(a), -sin(a), cos(a)) * (q * vec2(k < 2.5 ? .28 : .5 * abs(sin(age * 5. + aP.z * 5.)) + .08, 1.)); } if (k > .5 && k < 1.5) { q.y *= 1.6; }
        vec3 rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); vec3 transformed = c + rt * q.x + up * q.y;`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vC; varying vec2 vQ; varying float vA;')
      .replace('#include <color_fragment>', 'float rr = dot(vQ, vQ); if (rr > 1. || vA < .004) discard; diffuseColor.rgb = vC.rgb; diffuseColor.a = vA * (vC.a < .5 ? smoothstep(1., .0, rr) : vC.a < 1.5 ? .55 + .4 * rr : 1.);')
      .replace('#include <opaque_fragment>', 'if (vC.a > .5 && vC.a < 1.5) outgoingLight = outgoingLight * 1.3 + smoothstep(.35, .0, length(vQ - vec2(-.3, .35))) * outgoingLight * 2.;\n#include <opaque_fragment>')
  }
  const cloud = new THREE.Mesh(g, m); cloud.frustumCulled = false; cloud.userData.noReflect = true; cloud.renderOrder = 3
  // paw prints
  const fg = new THREE.InstancedBufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1], 3)); fg.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); fg.setIndex([0, 1, 2, 0, 2, 3]); fg.instanceCount = F
  const FA = new THREE.InstancedBufferAttribute(new Float32Array(F * 4), 4), FB = new THREE.InstancedBufferAttribute(new Float32Array(F * 4), 4); fg.setAttribute('aA', FA); fg.setAttribute('aB', FB); for (let i = 0; i < F; i++) FB.setW(i, -999)
  const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { uTime: uniforms.uTime },
    vertexShader: /* glsl */`attribute vec4 aA, aB; uniform float uTime; varying vec2 vQ; varying float vA; void main(){ vQ = position.xz; float age = uTime - aB.w; vA = smoothstep(26., 6., age) * step(0., age); float c = cos(aA.w), s = sin(aA.w); vec2 q = position.xz * .085; vec3 p = vec3(c * q.x + s * q.y, 0., -s * q.x + c * q.y); p.y = .018 - (aB.x * p.x + aB.z * p.z) / max(aB.y, .3); gl_Position = projectionMatrix * viewMatrix * vec4(aA.xyz + p * step(.001, vA), 1.); }`,
    fragmentShader: /* glsl */`varying vec2 vQ; varying float vA; float b(vec2 c, vec2 r){ return smoothstep(1.15, .7, length((vQ - c) / r)); } void main(){ float a = b(vec2(0., -.18), vec2(.42, .36)) + b(vec2(-.42, .3), vec2(.16, .2)) + b(vec2(0., .46), vec2(.17, .21)) + b(vec2(.42, .3), vec2(.16, .2)); if (a * vA < .01) discard; gl_FragColor = vec4(.09, .055, .04, min(a, 1.) * vA * .42); }` })
  const prints = new THREE.Mesh(fg, fm); prints.frustumCulled = false; prints.userData.noReflect = true; ctx.spaces.world.scene.add(prints)
  let i = 0, j = 0; const c = new THREE.Color(), r = Math.random
  const one = (x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, kind: number) => { P.setXYZW(i, x, y, z, uniforms.uTime.value); V.setXYZW(i, vx, vy, vz, life); C.setXYZW(i, c.r, c.g, c.b, kind); P.needsUpdate = V.needsUpdate = C.needsUpdate = true; i = (i + 1) % N }
  return {
    space() { ctx.space.scene.add(cloud) },
    dust(p: THREE.Vector3, n: number, power = 1, color = '#c9b28a') { for (let q = 0; q < n; q++) { c.set(color).multiplyScalar(0.85 + r() * 0.3); const a = r() * 6.28, s = (0.4 + r() * 0.9) * power; one(p.x + Math.cos(a) * 0.1, p.y + 0.05, p.z + Math.sin(a) * 0.1, Math.cos(a) * s, 0.35 + r() * 0.5 * power, Math.sin(a) * s, 0.45 + r() * 0.4, 0) } },
    drops(p: THREE.Vector3, n: number, power = 1, spread = 1) { for (let q = 0; q < n; q++) { c.set('#dff1f4'); const a = r() * 6.28, s = (0.5 + r()) * power * spread; one(p.x + Math.cos(a) * 0.14, p.y + 0.05, p.z + Math.sin(a) * 0.14, Math.cos(a) * s, (0.9 + r() * 1.5) * power, Math.sin(a) * s, 0.45 + r() * 0.35, 1) } },
    grass(p: THREE.Vector3, n: number, vx: number, vz: number) { for (let q = 0; q < n; q++) { c.set(r() < 0.7 ? '#86a84a' : '#d8c98a'); one(p.x + (r() - 0.5) * 0.3, p.y + 0.06, p.z + (r() - 0.5) * 0.3, vx * 0.2 + (r() - 0.5) * 1.2, 1 + r() * 1.2, vz * 0.2 + (r() - 0.5) * 1.2, 0.5 + r() * 0.35, 2) } },
    /** one leaf or petal carried round and up on a gust */
    leaves(p: THREE.Vector3, vx: number, vz: number) { c.set(['#e9a9b0', '#f3dccb', '#8fae4e', '#c9b24a', '#d98f55'][r() * 5 | 0]); one(p.x + (r() - 0.5) * 0.3, p.y - 0.5 + r() * 0.5, p.z + (r() - 0.5) * 0.3, vx * (1.5 + r() * 0.3), 4 + r() * 2.2, vz * (1.5 + r() * 0.3), 0.9 + r() * 0.6, 3) },
    print(x: number, y: number, z: number, yaw: number, n: readonly number[]) { FA.setXYZW(j, x, y, z, yaw); FB.setXYZW(j, n[0], n[1], n[2], uniforms.uTime.value); FA.needsUpdate = FB.needsUpdate = true; j = (j + 1) % F },
  }
}
export type Fx = ReturnType<typeof createFx>
