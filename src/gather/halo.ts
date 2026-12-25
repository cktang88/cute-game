/** Soft pools of light round things that glow after dark. One draw call; brightens whatever is behind it, so grass and bark pick up the colour. */
import * as THREE from 'three'
import { uniforms as U } from '../core/uniforms.ts'
const N = 96
const m = new THREE.ShaderMaterial({
  name: 'halo', transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, toneMapped: false, uniforms: { uNight: U.uNight, uTime: U.uTime },
  vertexShader: `attribute vec4 aAt, aTint; varying vec2 vU; varying vec3 vC; varying float vK; uniform float uNight, uTime;
  void main(){ vU = uv * 2.0 - 1.0; vK = max(uNight, aTint.w); vC = aTint.xyz * (0.92 + 0.08 * sin(uTime * 1.3 + aAt.x * 3.1)); vec4 v = viewMatrix * vec4(aAt.xyz, 1.0); v.xy += position.xy * aAt.w * step(0.02, vK); v.xyz *= 1.0 - min(0.5 * aAt.w, 1.1) / max(length(v.xyz), 2.0); gl_Position = projectionMatrix * v; }`,
  fragmentShader: `varying vec2 vU; varying vec3 vC; varying float vK;
  void main(){ float r = length(vU * vec2(1.0, 1.25)); float a = pow(max(1.0 - r, 0.0), 1.6) * 4.4; if (a < 0.01) discard; gl_FragColor = vec4(vC * a * vK, 1.0);}`,
})
const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv)
const A = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), T = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); g.setAttribute('aAt', A); g.setAttribute('aTint', T); g.instanceCount = 0
export const halo = Object.assign(new THREE.Mesh(g, m), { frustumCulled: false, renderOrder: 5 }); halo.userData.noReflect = true
let n = 0; const col = new THREE.Color(), GLOW: Record<string, [string, number]> = { glowcap: ['#62d4e6', 2.6], moonbell: ['#8fb0ff', 2], 'moon-melon': ['#a9b8ff', 1.7], 'moonbell-rose': ['#ff9fc4', 2] }
export const haloBegin = () => { n = 0 }
export const haloAdd = (x: number, y: number, z: number, r: number, c: string, day = 0) => { if (n >= N) return; const P = A.array as Float32Array; for (let i = 0; i < n; i++) if ((P[i * 4] - x) ** 2 + (P[i * 4 + 2] - z) ** 2 < 3.2) { P[i * 4] += (x - P[i * 4]) * 0.3; P[i * 4 + 2] += (z - P[i * 4 + 2]) * 0.3; P[i * 4 + 3] = Math.min(4, P[i * 4 + 3] + 0.25); return } A.setXYZW(n, x, y, z, r); col.set(c); T.setXYZW(n++, col.r, col.g, col.b, day) }
export const haloFor = (id: string, x: number, y: number, z: number, k = 1) => { const h = GLOW[id]; if (h) haloAdd(x, y, z, h[1] * k, h[0]) }
export const haloEnd = () => { g.instanceCount = n; halo.visible = n > 0; A.needsUpdate = T.needsUpdate = true }
