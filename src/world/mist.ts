/** Mist that gathers in the low ground: over the lake at dawn. bank() can add more places; Hushwood, Lamplight Hollow and the terraces were tried and lost their blind comparison. Drifts with the wind, thins as the day warms. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { heightAt, lakeDistAt, poi, rng, smooth, waterAt } from './layout.ts'
import { ATMOS_GLSL } from './atmos.ts'
import { GI_GLSL } from './gi.ts'
import { waterUniforms } from './water.ts'

const HEAD = /* glsl */`precision highp sampler2DArray; uniform sampler2DArray uDetail; uniform float uTime; uniform vec3 uSunE, uKeyDir;
${ATMOS_GLSL}
${GI_GLSL}
`
// aP: root xyz, seed. aS: half width, half height, rise in metres, speed of its life
const VERT = /* glsl */`attribute vec4 aP, aS; varying vec2 vQ; varying float vA, vS, vZ, vB; varying vec3 vP; uniform float uTime; uniform vec2 uWind;
void main(){ float life = fract(uTime * aS.w + aP.w * 7.31), g = .75 + .5 * life; vec3 c = aP.xyz + vec3(0., aS.y * .55 + aS.z * life, 0.); c.xz += uWind * (life - .5) * (.42 / aS.w) * .32;
  vA = smoothstep(0., .25, life) * (1. - smoothstep(.6, 1., life)); vS = aP.w * 17.; vec3 v = (viewMatrix * vec4(c, 1.)).xyz; vec2 r = aS.xy * g; vec3 up = (viewMatrix * vec4(0., 1., 0., 0.)).xyz; v += vec3(position.x * r.x, 0., 0.) + up * position.y * r.y;
  vB = c.y + position.y * r.y - aP.y; vZ = -v.z; vQ = position.xy; vP = c + vec3(0., position.y * r.y, 0.); gl_Position = projectionMatrix * vec4(v, 1.); }`
const FRAG = /* glsl */`${HEAD} varying vec2 vQ; varying float vA, vS, vZ, vB; varying vec3 vP; uniform sampler2D uDepth; uniform vec2 uRes, uNF; uniform float uAmt; uniform vec3 uGlow;
void main(){ float d = length(vQ); if (d > 1.) discard; float zz = textureLod(uDepth, gl_FragCoord.xy / uRes, 0.).r; zz = uNF.x * uNF.y / (uNF.y - zz * (uNF.y - uNF.x));
  float soft = smoothstep(0., 4., zz - vZ) * smoothstep(1.5, 10., vZ), n = texture(uDetail, vec3(vQ * vec2(.22, .10) + vS + vec2(uTime * .004, 0.), 5.)).z, m = texture(uDetail, vec3(vQ * vec2(.41, .19) - vS, 5.)).z;
  float a = pow(1. - d * d, 1.6) * smoothstep(.30, .80, n * .65 + m * .45) * vA * soft * uAmt * smoothstep(-.1, 1.3, vB + (m - .5) * .8) * smoothstep(.34, .66, aNoise(vP.xz * .035 + uAtmos[5].xy * 3.)); if (a < .004) discard;
  vec3 V = normalize(cameraPosition - vP); float f = pow(max(dot(-V, uKeyDir), 0.), 5.); vec3 c = giIrradiance(vP, vec3(0., 1., 0.)) * .36 + uSunE * giSunFar(vP) * cloudShade(vP) * .3183 * (.24 + 1.0 * f) + uGlow;
  gl_FragColor = vec4(applyAir(c, cameraPosition, vP), a); }`

interface Bank { mesh: THREE.Mesh; amt: { value: number }; glow: { value: THREE.Color }; x: number; z: number; reach: number; at(h: number): number; lamp: THREE.Color }
const banks: Bank[] = []
/** Rises before dawn, burns off by `gone`, creeps back after dusk to `night`. */
const tide = (h: number, gone: number, night: number) => Math.max(smooth(3.2, 5.6, h) * (1 - smooth(gone - 2.6, gone, h)), night * Math.max(smooth(19.5, 22, h), 1 - smooth(3.5, 5.5, h)))
export function createMist(ctx: Ctx) {
  const low = ctx.quality === 'low', k = low ? 0.35 : ctx.quality === 'medium' ? 0.7 : 1, quad = new THREE.PlaneGeometry(2, 2)
  const bank = (name: string, x: number, z: number, reach: number, n: number, ok: (x: number, z: number, y: number) => boolean, size: [number, number], rise: number, life: number, at: Bank['at'], lamp = '#000000') => {
    const R = rng(name.length * 991 + 7), P: number[] = [], S: number[] = [], c: [number, number, number][] = []
    for (let i = 0; i < n * 40 && c.length < n * 3; i++) { const a = R() * 6.283, r = reach * Math.sqrt(R()), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, y = Math.max(heightAt(px, pz), waterAt(px, pz)); if (ok(px, pz, y)) c.push([px, y, pz]) }
    // of three times as many places as we need, keep the lowest: mist pools
    c.sort((p, q) => p[1] - q[1]); c.length = Math.min(c.length, Math.round(n * k))
    for (const [px, y, pz] of c) { const big = R() ** 2, w = size[0] * (0.55 + 1.0 * big); P.push(px, y, pz, R()); S.push(w, size[1] * (0.6 + 1.3 * big), rise, life * (0.8 + 0.4 * R())) }
    const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.attributes.position = quad.attributes.position; g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(P), 4)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(S), 4)); g.instanceCount = c.length
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, heightAt(x, z) + 2, z), reach + size[0] * 2)
    const amt = { value: 0 }, glow = { value: new THREE.Color() }, mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'mist bank', vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...waterUniforms, uWind: ctx.uniforms.uWind, uAmt: amt, uGlow: glow }, transparent: true, depthWrite: false, toneMapped: false }))
    mesh.name = `mist:${name}`; mesh.renderOrder = 18; mesh.userData.noReflect = true; mesh.visible = false; mesh.matrixAutoUpdate = false; ctx.spaces.world.scene.add(mesh); banks.push({ mesh, amt, glow, x, z, reach, at, lamp: new THREE.Color(lamp) })
  }
  const pier = poi('pier')
  bank('lake', pier.x + 18, pier.z - 26, 78, 90, (x, z) => lakeDistAt(x, z) < -3, [13, 1.9], 0.8, 0.016, h => 0.20 * tide(h, 9.6, 0.3))
}
export function updateMist(ctx: Ctx, eye: THREE.Vector3) {
  for (const b of banks) { b.amt.value = b.at(ctx.clock.hour); b.mesh.visible = b.amt.value > 0.015 && Math.hypot(eye.x - b.x, eye.z - b.z) < b.reach + 170; b.glow.value.copy(b.lamp).multiplyScalar(ctx.clock.night) }
}
