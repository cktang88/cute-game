/**
 * The light in the world for the quest being followed (docs/refs/guidance.md, section 2): a soft shaft with petals drifting down through it.
 * A point gets a slim shaft; a search area (spot.r) a wide, faint one with petals over the whole circle. Gone within 12 m, or inside the area.
 * Only outdoors, only with settings.guide 'full'. Walls hide it like anything else. Three draw calls, about 100 triangles, nothing when unused.
 */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { leads, type Spot } from '../core/leads.ts'
import { settings } from '../core/settings.ts'
import { heightAt, poi, rng, waterAt } from './layout.ts'

const U = { uT: { value: 0 }, uA: { value: 0 }, uC: { value: new THREE.Color() }, uSize: { value: new THREE.Vector2(1, 1) }, uWide: { value: 0 }, uCover: { value: 0.42 }, uPx: { value: 600 } }
const blend = { transparent: true, depthWrite: false, uniforms: U, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const // light that also covers a little, so it shows against a bright sky
const DAY = new THREE.Color('#ffe2a0'), NIGHT = new THREE.Color('#ffb45e')
const home = poi('home'), door: Spot = { x: home.x, z: home.z + 5 } // something indoors: the front door, as on the maps
const RINGS = 18; let floor: THREE.BufferGeometry | null = null, laid = { x: 1e9, z: 1e9, s: 0 }
let grp: THREE.Group | null = null, lit = 0, at = { x: 1e9, z: 1e9, r: 0 }, theirs: THREE.Object3D | undefined, look = 0
/** The light on the ground follows the ground. As one flat disc it hung in the air wherever the land falls away from the middle, and a player beneath it saw a level haze across the picture. */
function lay(y0: number) {
  const s = U.uSize.value.x * 1.3; if (!floor || laid.x === at.x && laid.z === at.z && Math.abs(s / laid.s - 1) < 0.04) return; laid = { x: at.x, z: at.z, s }
  const P = floor.attributes.position as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) { const x = at.x + P.getX(i) * s, z = at.z + P.getZ(i) * s; P.setY(i, Math.max(heightAt(x, z), waterAt(x, z)) - y0) } P.needsUpdate = true
}
function make(ctx: Ctx) {
  grp = new THREE.Group(); grp.name = 'Followed light'
  const quad = new THREE.PlaneGeometry(2, 1, 1, 8); quad.translate(0, 0.5, 0)
  const shaft = new THREE.Mesh(quad, new THREE.ShaderMaterial({ ...blend, side: THREE.DoubleSide, name: 'followed shaft',
    vertexShader: 'uniform vec2 uSize; varying vec2 vQ; void main(){ vQ = vec2(position.x, position.y); vec3 o = modelMatrix[3].xyz, v = normalize(vec3(cameraPosition.x - o.x, 0., cameraPosition.z - o.z)); gl_Position = projectionMatrix * viewMatrix * vec4(o + vec3(v.z, 0., -v.x) * position.x * uSize.x * (.72 + 1.1 * position.y) + vec3(0., position.y * uSize.y, 0.), 1.); }',
    fragmentShader: `uniform float uT, uA, uWide, uCover; uniform vec3 uC; varying vec2 vQ;
      void main(){ float x = vQ.x, y = vQ.y, s = .72 + .16 * sin(x * 5.3 + uT * .21 + 1.) + .12 * sin(x * 11.7 - uT * .34); // slow rays, never an edge
        float body = exp(-x * x * mix(7., 3.2, uWide)) * smoothstep(1., .62, abs(x)), core = exp(-x * x * 60.) * (1. - uWide);
        float a = (body * s * .62 + core * .30) * pow(1. - y, 1.7) * smoothstep(0., .05, y) * uA; gl_FragColor = vec4(uC * a, min(a * uCover, 1.)); }` }))
  // on the ground: a glow under a point, a soft rim around a search area
  const disc = new THREE.RingGeometry(0, 1, 48, RINGS); disc.rotateX(-Math.PI / 2); floor = disc
  const pool = new THREE.Mesh(disc, new THREE.ShaderMaterial({ ...blend, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor /* it lights what lies there: added light covered grass and shade like a beige floor */, name: 'followed pool', polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: 'uniform vec2 uSize; varying vec2 vQ; void main(){ vQ = position.xz; gl_Position = projectionMatrix * viewMatrix * vec4(modelMatrix[3].xyz + vec3(position.x, 0., position.z) * uSize.x * 1.3 + vec3(0., position.y + .25, 0.), 1.); }',
    fragmentShader: 'uniform float uA, uWide; uniform vec3 uC; varying vec2 vQ; void main(){ float q = length(vQ), a = mix(pow(max(1. - q * q, 0.), 2.) * .8, .14 * smoothstep(1., .7, q) + .42 * smoothstep(.56, .84, q) * smoothstep(1., .84, q), uWide) * uA; gl_FragColor = vec4(uC * a, 0.); }' }))
  const n = ctx.quality === 'low' ? 18 : 34, r = rng(4711), P = new Float32Array(n * 3); for (let i = 0; i < P.length; i++) P[i] = r()
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3))
  const petals = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, name: 'followed petals',
    vertexShader: `uniform float uT, uA, uPx; uniform vec2 uSize; varying float vA, vR, vF;
      void main(){ float s = position.z, t = fract(position.y - uT * (.020 + .016 * s)), a = position.x * 6.2832 + uT * (.16 + .12 * s); vec3 w = modelMatrix[3].xyz; float r = sqrt(s) * uSize.x * .8;
        w += vec3(cos(a) * r + .35 * sin(uT * .9 + s * 40.), t * min(uSize.y * .5, 14.), sin(a) * r + .35 * cos(uT * .7 + s * 60.)); vec4 e = viewMatrix * vec4(w, 1.);
        vA = smoothstep(0., .08, t) * smoothstep(1., .7, t) * min(1., uA * 1.6); vR = position.x * 6.2832 + sin(uT * (.8 + s) + s * 30.) * 1.4; vF = .45 + .55 * abs(sin(uT * (1.1 + s) + position.x * 20.));
        gl_Position = projectionMatrix * e; gl_PointSize = clamp(.34 * projectionMatrix[1][1] * uPx * .5 / max(-e.z, .5), 4., 34.); }`,
    fragmentShader: `varying float vA, vR, vF; void main(){ vec2 q = (gl_PointCoord - .5) * 2.; float c = cos(vR), s = sin(vR); q = vec2(q.x * c - q.y * s, q.x * s + q.y * c); q.y /= vF; // a petal: round at one end, drawn to a point at the other, tumbling
      float w = .62 * sqrt(max(0., 1. - q.x * q.x)) * (.62 + .38 * q.x), d = w - abs(q.y); if (d < 0.) discard; gl_FragColor = vec4(mix(vec3(.86, .34, .46), vec3(1., .80, .82), smoothstep(-.9, .6, q.x)) * (.8 + .3 * vF), vA * smoothstep(0., .12, d)); }` }))
  for (const o of [pool, shaft, petals]) { o.frustumCulled = false; o.renderOrder = 4; o.userData.noReflect = true; o.raycast = () => {}; grp.add(o) }
  ctx.spaces.world.scene.add(grp)
}
export function updateLeadLight(ctx: Ctx, dt: number) {
  const l = settings.guide === 'full' && ctx.space.id === 'world' ? leads.now : null, q = l && l.id !== 'pin' ? l.spot : null, s = q && (q.space ?? 'world') !== 'world' ? door : q
  if (!grp && ctx.time > 0.3) { make(ctx); grp!.visible = false } // there from the start, so that its shaders are ready
  if (!s && lit < 0.01) { if (grp) grp.visible = false; lit = 0; return }
  if ((look -= dt) <= 0) { look = 5; theirs = ctx.spaces.world.scene.getObjectByName('lead light') } // explore's first version: one light at a time
  if (theirs) { if (grp) grp.visible = false; return }
  if (!grp) make(ctx)
  const P = ctx.player.position; let want = 0
  if (s) {
    const near = Math.max(12, s.r ?? 0), d = Math.hypot(s.x - P.x, s.z - P.z); want = Math.min(1, Math.max(0, (d - near) / 12))
    if (Math.hypot(s.x - at.x, s.z - at.z) > 0.5 || (s.r ?? 0) !== at.r) { if (lit < 0.02) { at.x = s.x; at.z = s.z; at.r = s.r ?? 0 } else want = 0 } // it goes out here before it comes up there
  }
  lit += (want - lit) * Math.min(1, dt * 2.2); grp!.visible = lit > 0.01; if (!grp!.visible) return
  const cam = ctx.cam.camera.position, d = Math.hypot(cam.x - at.x, cam.z - at.z), wide = at.r > 8 ? 1 : 0, n = ctx.clock.night
  grp!.position.set(at.x, Math.max(heightAt(at.x, at.z), waterAt(at.x, at.z)), at.z); grp!.updateMatrixWorld()
  U.uT.value = ctx.time; U.uWide.value = wide; U.uPx.value = ctx.renderer.domElement.height; U.uC.value.copy(DAY).lerp(NIGHT, n).multiplyScalar(1.9 - 1.1 * n); U.uCover.value = 0.42 - 0.3 * n
  // stronger from afar
  U.uA.value = lit * (wide ? 0.85 : 0.95 + 0.6 * Math.min(1, Math.max(0, (d - 30) / 50))); U.uSize.value.set(wide ? at.r * 1.15 : Math.min(9, 2.4 + d * 0.02), wide ? 16 + d * 0.06 : 18 + d * 0.1)
  lay(grp!.position.y)
}
