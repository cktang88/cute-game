/**
 * What stands between the lens and the hero lets you see through: a soft, grainy opening the size of the hero, in everything built (explore's `uber` material), and whatever touches the lens goes too.
 * Always there, never switched: it moves with the hero, so nothing blinks. Only the player's own view has it: not reflections, not shadows, not little scenes in panels.
 */
import * as THREE from 'three'
import type { Space } from '../core/types.ts'

/** The hero's middle as the lens sees it (metres right, up and, negative, ahead), and how open: 0..1; above 1 the opening is that many times as wide, for a lens that stands in a wall. */
export const uVeil = { value: new THREE.Vector4(0, 0, -5, 0) }
/** For a fragment shader of the standard kind, before main; then `veil();` in it. */
export const VEIL_GLSL = /* glsl */`uniform vec4 uVeil;
void veil() { if (uVeil.w < .01) return; float zf = vViewPosition.z, zh = -uVeil.z, gap = zh - zf; if (gap < .12 || zf < .02) return;
  vec2 d = (-vViewPosition.xy * zh / zf - uVeil.xy) / (vec2(.50, .66) * max(1., uVeil.w)); float up = dot((viewMatrix * vec4(0., 1., 0., 0.)).xyz, -vViewPosition - uVeil.xyz); /* the floor stays whole */ float a = smoothstep(1., .72, length(d)) * smoothstep(.12, .4, gap) * smoothstep(-.50, -.34, up); a = max(a, smoothstep(.42, .26, length(vViewPosition)));
  if (fract(52.98 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711, .00584)))) < a * uVeil.w * 1.02) discard; }`
const mid = new THREE.Vector3(), at = new THREE.Vector4(), done = new WeakSet<THREE.Scene>()
/** Every frame: where the hero's middle is, and whether there is an opening at all. */
export function setVeil(space: Space, camera: THREE.Camera, p: THREE.Vector3, size: number, open: number) {
  at.set(p.x, p.y + 0.6 * size, p.z, open); if (done.has(space.scene)) return
  done.add(space.scene); const s = space.scene, before = s.onBeforeRender, after = s.onAfterRender
  s.onBeforeRender = function (r, sc, cam, ...rest) { before.call(this, r, sc, cam, ...rest); if (cam !== camera || !at.w) { uVeil.value.w = 0; return } mid.set(at.x, at.y, at.z).applyMatrix4(cam.matrixWorldInverse); uVeil.value.set(mid.x, mid.y, mid.z, mid.z < -0.5 ? at.w : 0) }
  s.onAfterRender = function (...a) { after.apply(this, a); uVeil.value.w = 0 }
}
/** Lets a standard material of one's own take part. Call it once, after its `onBeforeCompile` is set. */
export function seeThrough<M extends THREE.Material>(m: M): M {
  const own = m.onBeforeCompile, key = m.customProgramCacheKey
  m.onBeforeCompile = function (s, r) { own.call(m, s, r); s.uniforms.uVeil = uVeil; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + VEIL_GLSL).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nveil();') }
  m.customProgramCacheKey = () => key.call(m) + '|veil1'; return m
}
/** Where the lens and the hero stood in the last frame, for whoever is alive and may be standing between them; `open` as in setVeil, 0 while somebody talks or rides. */
export const sight = { eye: new THREE.Vector3(0, 1e4, 0), hero: new THREE.Vector3(0, 1e4, 0), open: 0, talk: false }
const seg = new THREE.Vector3(), to = new THREE.Vector3()
/** 0..1: how much somebody of this height, with their feet at x, y, z, is in the way. */
export function inTheWay(x: number, y: number, z: number, size: number) {
  const { eye, hero } = sight; if (sight.talk || Math.abs(x - eye.x) + Math.abs(z - eye.z) > 14 || Math.abs(y - eye.y) > 6) return 0
  to.set(x, y + 0.62 * size, z).sub(eye); const near = 1 - Math.min(1, Math.max(0, (to.length() - (sight.open ? 1.15 : 0.75)) / 0.45)); if (!sight.open) return near
  seg.copy(hero).sub(eye); const L = seg.length() || 1, t = to.dot(seg) / L; if (t < 0.2 || t > L - 0.55) return near
  const off = Math.sqrt(Math.max(0, to.lengthSq() - t * t)); return Math.max(near, 1 - Math.min(1, Math.max(0, (off - 0.5 * size) / 0.25)))
}
/** A whole animal thins out to a hint of itself: `gone` 0..1 is shared by all its materials. */
export function thinned<M extends THREE.Material>(m: M, gone: { value: number }): M {
  const own = m.onBeforeCompile, key = m.customProgramCacheKey
  m.onBeforeCompile = function (s, r) { own.call(m, s, r); s.uniforms.uGone = gone; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGone;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (uGone > .01 && fract(52.98 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711, .00584)))) < uGone * .86) discard;') }
  m.customProgramCacheKey = () => key.call(m) + '|thin1'; return m
}
