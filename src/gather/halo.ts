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

/** A narrow shaft of light standing on something special, taller than bushes, with dust climbing in it. Thins out as you come close, but never goes out: whoever runs past it still finds it. */
const S = 6, sm = new THREE.ShaderMaterial({
  name: 'shaft', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uNight: U.uNight, uTime: U.uTime },
  vertexShader: `attribute vec4 aAt, aTint; varying vec2 vU; varying vec3 vC; varying float vK, vS; uniform float uNight;
  void main(){ vU = uv; vS = aAt.x * 7.1; vec3 b = aAt.xyz, to = cameraPosition - b; float d = length(to.xz); vec2 side = normalize(vec2(to.z, -to.x)); float h = uv.y * 8.5; vec3 p = b + vec3(side.x, 0., side.y) * position.x * (aAt.w + h * 0.07) + vec3(0.13 * h, h - 0.15, 0.05 * h);
  vC = aTint.xyz; vK = mix(.4, 1., smoothstep(4., 13., d)) * smoothstep(.8, 2.4, d) * (1. - smoothstep(48., 66., d)) * mix(2.5, 1., uNight); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
  fragmentShader: `varying vec2 vU; varying vec3 vC; varying float vK, vS; uniform float uTime;
  float H(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  void main(){ float x = abs(vU.x * 2. - 1.), e = 1. - x * x; e *= e; float up = smoothstep(0., .02, vU.y) * mix(.45, 1., smoothstep(.1, .24, vU.y)) * pow(1. - vU.y, 1.15);
    float ray = .8 + .2 * sin(vU.x * 21. + vS + uTime * .25) * sin(vU.x * 9. - uTime * .17);
    vec2 g = vec2(vU.x * 7., vU.y * 26. - uTime * .55), c = floor(g), f = fract(g) - .5; float k = H(c + vS), t = uTime * .8 + k * 40.; f += .28 * vec2(sin(t), cos(t * .7)); float dust = step(.55, k) * smoothstep(.24, .05, length(f)) * (.55 + .45 * sin(t * 2.3));
    float a = e * up * (.36 * ray + .30 * exp(-x * x * 14.) + dust * 1.7) * vK; if (a < .003) discard; gl_FragColor = vec4(vC * a, min(.62, a * .55));
    #include <colorspace_fragment>
  }`,
})
const sg = new THREE.InstancedBufferGeometry(), sq = new THREE.PlaneGeometry(2, 1); sg.index = sq.index; sg.setAttribute('position', sq.attributes.position); sg.setAttribute('uv', sq.attributes.uv)
const SA = new THREE.InstancedBufferAttribute(new Float32Array(S * 4), 4), ST = new THREE.InstancedBufferAttribute(new Float32Array(S * 4), 4); sg.setAttribute('aAt', SA); sg.setAttribute('aTint', ST); sg.instanceCount = 0
export const shafts = Object.assign(new THREE.Mesh(sg, sm), { frustumCulled: false, renderOrder: 6, visible: false }); shafts.userData.noReflect = true
/** All of them at once: where, how wide, which colour. */
export function setShafts(l: { x: number; y: number; z: number; w: number; c: string }[]) { const n = Math.min(S, l.length); for (let i = 0; i < n; i++) { SA.setXYZW(i, l[i].x, l[i].y, l[i].z, l[i].w); col.set(l[i].c); ST.setXYZW(i, col.r, col.g, col.b, 1) } sg.instanceCount = n; shafts.visible = n > 0; SA.needsUpdate = ST.needsUpdate = true }
