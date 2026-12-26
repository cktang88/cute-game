/**
 * WHAT ONE LEAVES IN THE SNOW when one slides over it. Tracks stay for the whole run and longer: the print map only knows 64 m, this remembers the strokes
 * and presses them again when one comes back (until snow has filled them).
 *
 *   track(kind, x, z, x2, z2, edge = 0)      from x2, z2 to x, z, each half metre or so. 'ski': one ski, call it for each; 'board'; 'sledge': both runners.
 *                                            edge -1..1: how hard it is tipped, + towards the right of the way it goes. A flat ski is broad and shallow, an edge narrow and deep.
 *   spray(x, y, z, dx, dz, amount)           powder off an edge: thrown towards dx, dz (length = metres a second), amount 0..1. Call it each frame while it carves.
 */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { filled, inWindow, press } from './prints.ts'
import { skyUniforms } from './sky.ts'

export type Slide = 'ski' | 'board' | 'sledge' | /** a snowball being rolled: `edge` is how broad it presses, in metres */ 'ball'
const KEEP = 4000, L = new Float32Array(KEEP * 7), IN = new Uint8Array(KEEP); let n = 0, head = 0, cur = 0
function lay(x: number, z: number, x2: number, z2: number, size: number, depth: number) { const i = head; head = (head + 1) % KEEP; n = Math.min(KEEP, n + 1); L.set([x, z, x2, z2, size, depth, filled.now], i * 7); IN[i] = 1; press('furrow', x, z, 0, size, depth, x2, z2) }
export function track(kind: Slide, x: number, z: number, x2: number, z2: number, edge = 0) {
  const dx = x - x2, dz = z - z2, l = Math.hypot(dx, dz); if (l < 0.02 || l > 6) return; const e = Math.min(1, Math.abs(edge)), rx = -dz / l, rz = dx / l
  if (kind === 'ball') { lay(x, z, x2, z2, edge, 0.85); return }
  if (kind === 'sledge') for (const s of [-0.27, 0.27]) lay(x + rx * s, z + rz * s, x2 + rx * s, z2 + rz * s, 0.08, 0.7)
  else { const w = kind === 'ski' ? 0.11 : 0.27, o = edge * w * 0.45; lay(x + rx * o, z + rz * o, x2 + rx * o, z2 + rz * o, w * (1 - 0.5 * e), 0.45 + 0.5 * e) }
}
/** A few hundred strokes a frame are looked at: whatever has come back into the window is pressed again. */
function remember() {
  for (let k = 0; k < 500 && k < n; k++) { cur = (cur + 1) % n; const o = cur * 7, here = inWindow(L[o], L[o + 1]); if (!here) IN[cur] = 0; else if (!IN[cur]) { const d = L[o + 5] - (filled.now - L[o + 6]); if (d > 0.05 && !press('furrow', L[o], L[o + 1], 0, L[o + 4], d, L[o + 2], L[o + 3])) return; IN[cur] = 1 } }
}
const CAP = 2600, P = new Float32Array(CAP * 4), V = new Float32Array(CAP * 4); let at = 0, dirty = false, until = 0, points: THREE.Points | null = null, time = 0, step = 0.016, owed = 0; const last = { x: 1e9, y: 0, z: 0, t: -9 }
/** Flecks a second at full amount, whatever the frame rate. */
const RATE = 1900
export function spray(x: number, y: number, z: number, dx: number, dz: number, amount: number) {
  const a = Math.min(1, amount), v = Math.hypot(dx, dz) || 1, on = time - last.t < 0.12 && Math.hypot(x - last.x, z - last.z) < 1.6 // still the same carve: the sheet leaves the snow all along the way since the last frame
  owed = Math.min(160, owed + a * RATE * step)
  while (owed >= 1) { owed--; const i = at * 4, k = on ? Math.random() : 0, r = Math.random(), mist = Math.random() < 0.12, out = mist ? 0.30 + 0.75 * r : 0.35 + 1.15 * Math.sqrt(r), b = (Math.random() - 0.5) * 0.5; at = (at + 1) % CAP
    P[i] = x + (last.x - x) * k + (Math.random() - 0.5) * 0.06; P[i + 1] = (on ? y + (last.y - y) * k : y) + 0.02; P[i + 2] = z + (last.z - z) * k + (Math.random() - 0.5) * 0.06; P[i + 3] = time - step * k
    V[i] = dx * out - dz * b * 0.35; V[i + 1] = v * (mist ? 0.25 + 0.55 * r : 0.25 + 0.95 * r * (0.55 + 0.45 * Math.random())) * (0.45 + 0.55 * a); V[i + 2] = dz * out + dx * b * 0.35; V[i + 3] = (mist ? 0.55 + 0.2 * r : 0.30 + 0.40 * Math.random()) * (mist ? -1 : 1); dirty = true; until = time + 1 }
  last.x = x; last.y = y; last.z = z; last.t = time
}
export function setupSnowplay(ctx: Ctx) {
  P.fill(-99); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(CAP * 3), 3)); g.setAttribute('aP', new THREE.BufferAttribute(P, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aV', new THREE.BufferAttribute(V, 4).setUsage(THREE.DynamicDrawUsage))
  const m = new THREE.ShaderMaterial({ name: 'powder', transparent: true, depthWrite: false, toneMapped: false, uniforms: { ...skyUniforms, uT: { value: 0 }, uPx: { value: 1 } },
    // a life below nought marks mist: large, faint, between the flecks
    vertexShader: /* glsl */`attribute vec4 aP, aV; uniform float uT, uPx; varying float vA, vM, vR;
void main(){ float t = uT - aP.w, life = abs(aV.w), k = t / life; vM = step(aV.w, 0.); vR = fract(life * 91.7 + aP.x * 13.1); vec3 p = aP.xyz + aV.xyz * (1. - exp(-t * 3.)) / 3. - vec3(0., mix(3.4, .5, vM) * t * t, 0.); p.y = max(p.y, aP.y - .05); vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v;
  if (t < 0. || k > 1.) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; vA = 0.; return; } float px = uPx * mix(.012 + .020 * vR + (vR > .93 ? .035 : 0.), .26 + .75 * k, vM) / -v.z; gl_PointSize = clamp(px, 1.5, 120.); vA = (1. - k * k) * mix(.92 * min(1., px / 1.5), .30 * smoothstep(0., .12, k), vM); }`,
    fragmentShader: /* glsl */`uniform vec3 uKey, uHorizon, uZenith; varying float vA, vM, vR; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard; vec3 sky = vec3(dot(uHorizon * .6 + uZenith * .3, vec3(.2126, .7152, .0722))) * vec3(.95, 1., 1.10), key = mix(vec3(dot(uKey, vec3(.3333))), uKey, .45); // snow in the air is lit from all sides: hardly any shade, and it does not take the evening's full colour
  gl_FragColor = vec4(sky * 1.05 + key * mix(.80 + .35 * vR, .78, vM), vA * mix(smoothstep(1., .35, r), (1. - r) * (1. - r), vM)); }` })
  points = new THREE.Points(g, m); points.name = 'powder'; points.frustumCulled = false; points.visible = false; points.userData.noAO = true; points.userData.lod = false; ctx.spaces.world.scene.add(points)
}
export function updateSnowplay(ctx: Ctx) {
  if (!points) return; step = Math.min(0.05, Math.max(0.001, ctx.time - time)); time = ctx.time; if (n) remember()
  points.visible = time < until; if (!points.visible) return
  const m = points.material as THREE.ShaderMaterial; m.uniforms.uT.value = time; m.uniforms.uPx.value = ctx.renderer.domElement.height / (2 * Math.tan(ctx.cam.camera.fov * Math.PI / 360))
  if (dirty) { points.geometry.attributes.aP.needsUpdate = true; points.geometry.attributes.aV.needsUpdate = true; dirty = false }
}
