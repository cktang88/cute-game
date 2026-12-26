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
const CAP = 900, P = new Float32Array(CAP * 4), V = new Float32Array(CAP * 4); let at = 0, dirty = false, until = 0, points: THREE.Points | null = null, time = 0, owed = 0
export function spray(x: number, y: number, z: number, dx: number, dz: number, amount: number) {
  owed += Math.min(1, amount) * 9; const v = Math.hypot(dx, dz) || 1
  while (owed >= 1) { owed--; const i = at * 4, a = Math.random(), b = Math.random() - 0.5, up = 0.3 + 0.75 * Math.random(); at = (at + 1) % CAP
    P[i] = x + b * 0.25; P[i + 1] = y + 0.03; P[i + 2] = z + (Math.random() - 0.5) * 0.25; P[i + 3] = time - Math.random() * 0.02; V[i] = dx * (0.25 + 1.1 * a) - dz * b * 0.9; V[i + 1] = v * up * (0.5 + 0.5 * amount); V[i + 2] = dz * (0.25 + 1.1 * a) + dx * b * 0.9; V[i + 3] = 0.6 + 0.9 * Math.random(); dirty = true; until = time + 2 }
}
export function setupSnowplay(ctx: Ctx) {
  P.fill(-99); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(CAP * 3), 3)); g.setAttribute('aP', new THREE.BufferAttribute(P, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aV', new THREE.BufferAttribute(V, 4).setUsage(THREE.DynamicDrawUsage))
  const m = new THREE.ShaderMaterial({ name: 'powder', transparent: true, depthWrite: false, toneMapped: false, uniforms: { ...skyUniforms, uT: { value: 0 }, uPx: { value: 1 } },
    vertexShader: /* glsl */`attribute vec4 aP, aV; uniform float uT, uPx; varying float vA, vS, vR;
void main(){ float t = uT - aP.w, k = t / aV.w, big = fract(aV.w * 37.); vec3 p = aP.xyz + aV.xyz * (1. - exp(-t * 2.2)) / 2.2 - vec3(0., mix(2.2, .55, big) * t * t, 0.); p.y = max(p.y, aP.y); vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; vS = big; vR = fract(aV.w * 91.);
  if (t < 0. || k > 1.) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; vA = 0.; return; } gl_PointSize = min(uPx * mix(.05, .34 + .95 * k, big * big) / -v.z, 90.); vA = (1. - k) * smoothstep(0., .06, t) * mix(1., .42, big * big); }`,
    fragmentShader: /* glsl */`uniform vec3 uKey, uHorizon, uZenith, uKeyDir; varying float vA, vS, vR; void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard; float lit = .5 + .5 * dot(normalize(vec3(q.x, -q.y, .6)), normalize((viewMatrix * vec4(uKeyDir, 0.)).xyz)); gl_FragColor = vec4(vec3(dot(uHorizon * .6 + uZenith * .3, vec3(.2126, .7152, .0722))) * mix(vec3(.62, .74, 1.10), vec3(.94, 1., 1.16), lit) + uKey * (.10 + .80 * lit * lit) * mix(.75, 1.1, fract(vR * 7.)), vA * smoothstep(1., mix(.5, 0., vS), r)); }` })
  points = new THREE.Points(g, m); points.name = 'powder'; points.frustumCulled = false; points.visible = false; points.userData.noAO = true; points.userData.lod = false; ctx.spaces.world.scene.add(points)
}
export function updateSnowplay(ctx: Ctx) {
  if (!points) return; time = ctx.time; if (n) remember()
  points.visible = time < until; if (!points.visible) return
  const m = points.material as THREE.ShaderMaterial; m.uniforms.uT.value = time; m.uniforms.uPx.value = ctx.renderer.domElement.height / (2 * Math.tan(ctx.cam.camera.fov * Math.PI / 360))
  if (dirty) { points.geometry.attributes.aP.needsUpdate = true; points.geometry.attributes.aV.needsUpdate = true; dirty = false }
}
