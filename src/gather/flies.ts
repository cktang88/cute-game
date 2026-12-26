/** Golden ones, unlike the green ones of every summer night (flora/particles.ts): fireflies that keep company with what lies in Elderwood. Real ones: small points, each on its own way, seen from far between the trunks. (halo.ts makes pools, and lets near ones flow together.) One draw call. */
import * as THREE from 'three'
import { uniforms as U } from '../core/uniforms.ts'

const N = 420, A = new THREE.BufferAttribute(new Float32Array(N * 4), 4), P = new THREE.BufferAttribute(new Float32Array(N * 3), 3), g = new THREE.BufferGeometry(); g.setAttribute('position', P); g.setAttribute('aFly', A); g.setDrawRange(0, 0)
const still = { value: 0 }
const m = new THREE.ShaderMaterial({
  name: 'flies', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uNight: U.uNight, uTime: U.uTime, uStill: still, uTall: { value: 720 } },
  vertexShader: `attribute vec4 aFly; varying float vK; uniform float uNight, uTime, uStill, uTall;
  void main(){ float k = aFly.x, i = aFly.y, high = aFly.z, t = mix(uTime, 7., uStill), s = k * 6.283; float up = high > .5 ? .5 + 3. * fract(i * .381966 + t * .035) : .55 + .5 * fract(i * .618);
    vec3 p = position + vec3(sin(t * (.33 + k * .3) + s) * (.45 + .4 * k), up + .16 * sin(t * .9 + s * 2.), cos(t * (.41 + k * .2) + s * 1.7) * (.45 + .4 * k));
    vec4 v = viewMatrix * vec4(p, 1.); float d = -v.z, ends = high > .5 ? smoothstep(3.5, 2.9, up) * smoothstep(.5, .8, up) : 1.; float b = .5 + .5 * sin(t * (1.1 + k * 1.3) + s * 3.); vK = ends * (.25 + .75 * b * b) * smoothstep(aFly.w, aFly.w * .7, d) * smoothstep(.6, 2., d) * mix(.8, 1.25, uNight);
    gl_Position = projectionMatrix * v; gl_PointSize = max(uTall * .018, uTall * .46 / max(d, 1.)) * step(.01, vK); }`,
  fragmentShader: `varying float vK; void main(){ float r = length(gl_PointCoord - .5) * 2.; float a = (exp(-r * r * 20.) * 3. + .42 * pow(max(1. - r, 0.), 2.)) * vK; if (a < .004) discard; gl_FragColor = vec4(mix(vec3(1., .52, .08), vec3(1., .9, .55), exp(-r * r * 26.)) * a, 1.); }`,
})
export const flies = Object.assign(new THREE.Points(g, m), { frustumCulled: false, renderOrder: 6, visible: false, name: 'gather:flies' }); flies.userData.noReflect = true
flies.onBeforeRender = r => { m.uniforms.uTall.value = r.domElement.height }
/** Nearest first, please: they are given out until none are left. */
export function setFlies(l: { x: number; y: number; z: number; high: boolean; far: number }[], calm: boolean) {
  let n = 0; still.value = calm ? 1 : 0; for (const f of l) for (let i = 0, many = f.high ? 11 : 4; i < many && n < N; i++) { const k = Math.abs(Math.sin(f.x * 12.9 + f.z * 7.3 + i * 4.1) * 43.7) % 1; P.setXYZ(n, f.x, f.y, f.z); A.setXYZW(n++, k, i, f.high ? 1 : 0, f.far) }
  g.setDrawRange(0, n); flies.visible = n > 0; P.needsUpdate = A.needsUpdate = true
}
