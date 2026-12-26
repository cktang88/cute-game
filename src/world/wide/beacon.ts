/** The beacon on the knoll above the sea. Its basket has been cold for seven years; anybody may light it, and it burns until the morning. */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { lamp, type Lamp } from '../../explore/kit.ts'
import { lampsChanged } from '../../explore/lanes.ts'
import { smooth } from '../maths.ts'
import { wideHeight } from './ground.ts'

declare module '../../core/events.ts' { interface GameEvents { /** world: the beacon on the downs has been lit, for the how manieth time */ 'beacon-lit': { times: number } } }
export const BEACON = { x: 233, z: 556, top: 4.6 }
/** Hours since midnight of day 0 at which the fire goes out; 0 = cold. */
let until = 0, times = 0, heat = 0, light: Lamp | null = null, fire: THREE.Mesh | null = null
const T = { value: 0 }, K = { value: 0 }, now = (c: Ctx) => c.clock.day * 24 + c.clock.hour
export const beaconBurns = (c: Ctx) => now(c) < until
const VERT = /* glsl */`attribute vec3 aF; uniform float uT, uK; varying vec2 vU; varying float vS; void main(){ vU = uv; vS = aF.z; vec4 p = modelViewMatrix * vec4(aF.x, 0., aF.y, 1.); vec4 q = modelViewMatrix * vec4(aF.x, uv.y * (1.1 + .5 * fract(aF.z * 7.)) * uK, aF.y, 1.); q.x += (uv.x - .5) * .95 * uK; gl_Position = projectionMatrix * q; }`
const FRAG = /* glsl */`uniform float uT, uK; varying vec2 vU; varying float vS; float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
void main(){ float t = uT * 1.5 + vS * 40.; vec2 p = vU; p.x += (n(vec2(p.x * 3. + vS * 9., p.y * 2.4 - t)) - .5) * .5 * p.y; float edge = abs(p.x - .5) * 2. / (1.02 - p.y * .95 + .001), a = (1. - smoothstep(.25, 1., edge)) * (1. - smoothstep(.35, 1., p.y + (n(vec2(p.x * 6., p.y * 4. - t * 1.6)) - .5) * .6)); a *= smoothstep(0., .10, p.y);
  vec3 c = mix(vec3(1., .20, .02), vec3(1., .62, .16), smoothstep(.15, .6, a)); c = mix(c, vec3(1., .9, .62), smoothstep(.6, .95, a)); gl_FragColor = vec4(c * a * 1.7 * uK, 1.); }`
export function createBeacon(ctx: Ctx) {
  const y = wideHeight(BEACON.x, BEACON.z), g = new THREE.BufferGeometry(), P: number[] = [], U: number[] = [], F: number[] = [], I: number[] = []
  for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? 0.26 : 0, b = i * 4; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(0, v, 0); U.push(u, v); F.push(Math.cos(a) * r, Math.sin(a) * r, (i * 0.381) % 1) } I.push(b, b + 1, b + 2, b, b + 2, b + 3) }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aF', new THREE.Float32BufferAttribute(F, 3)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 1.8)
  fire = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uT: T, uK: K }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); fire.name = 'beacon fire'; fire.position.set(BEACON.x, y + BEACON.top, BEACON.z); fire.renderOrder = 4; fire.visible = false; ctx.spaces.world.scene.add(fire)
  light = lamp(BEACON.x, y + BEACON.top + 0.7, BEACON.z, '#ff9a45', 3.2, 2.2, true); light.on = 0
  ctx.interactables.add({ space: 'world', position: new THREE.Vector3(BEACON.x, y + 0.6, BEACON.z), radius: 2.6, prompt: () => beaconBurns(ctx) ? null : times ? 'Light the beacon again' : 'Light the beacon', interact: () => {
    // from any hour of the day it lasts until six the next morning
    const h = ctx.clock.hour; until = (ctx.clock.day + (h < 4 ? 0 : 1)) * 24 + 6; times++; ctx.audio.play('lamp', { pitch: 0.6 }); ctx.events.emit('beacon-lit', { times })
    ctx.ui.toast(times === 1 ? 'Seven years of dry sticks catch at once. It will burn until morning.' : h > 7 && h < 17 ? 'It burns. By daylight it is mostly a gesture.' : 'It burns. Somebody out there now knows where the edge is.')
  } })
  ctx.save.slice('beacon', { save: () => ({ until, times }), load: (d: { until?: number; times?: number }) => { until = d.until ?? 0; times = d.times ?? 0 } })
}
export function updateBeacon(ctx: Ctx, dt: number) {
  if (!fire || !light) return; const want = beaconBurns(ctx) ? 1 : 0; if (heat === want && !want) return
  heat = want > heat ? Math.min(1, heat + dt / 2.5) : Math.max(0, heat - dt / 4); T.value += dt; K.value = smooth(0, 1, heat); fire.visible = heat > 0; if (Math.abs(light.on - K.value) > 0.01 || (heat === want && light.on !== K.value)) { light.on = K.value; lampsChanged() }
}
