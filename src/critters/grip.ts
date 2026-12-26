/**
 * Paws that close round a handle.
 * The toes are short, so the shader draws them out a little and bends them round towards the pads, and the pads give way where the handle lies.
 * The rig turns the paw across the handle and moves it so that the handle lies in the bend. Whoever holds something says only along which way it runs: `Carry.bars` or `rig.bars`.
 * A hand at rest: fingers outwards along x, one above the other along y, pads towards +z.
 */
import * as THREE from 'three'

/** Where the bend begins, and the middle of what is held: from the middle of the hand, for a hand of the common size. */
export const HOLD = { x: 0.018, y: -0.018, z: 0.047 }
export const createGrip = () => ({ /** how closed the left and the right paw are, 0 .. 1 */ uGrip: { value: new THREE.Vector2() }, /** the middle of the hand at rest, and its size; 0 for hooves and wings */ uPaw: { value: new THREE.Vector4() } })
export const GRIP_HEAD = /* glsl */`
uniform vec2 uGrip; uniform vec4 uPaw;
void gripped(inout vec3 p, inout vec3 n) {
  float s = p.x < 0. ? -1. : 1., g = s > 0. ? uGrip.x : uGrip.y, k = uPaw.w; if (g < .004 || k < .01) return;
  vec3 q = (vec3(p.x * s, p.yz) - uPaw.xyz) / k; if (q.x < -.06 || dot(q, q) > .0225) return; vec3 m = vec3(n.x * s, n.yz);
  float in0 = smoothstep(-.06, -.01, q.x), d = q.z - .012; if (d > 0.) { q.z -= d * .58 * g * in0; m.z *= 1. + .8 * g * in0; } // the pads give way
  float u = q.x - ${HOLD.x}; if (u > 0.) { u *= 1. + .75 * g; float r = .035 / g, a = min(u / r, 2.5), e = u - a * r, c = max(r - (q.z - .012), .006), S = sin(a), C = cos(a);
    q.x = ${HOLD.x} + c * S + e * C; q.z = .012 + r - c * C + e * S; m.xz = vec2(m.x * C - m.z * S, m.x * S + m.z * C); }
  p = q * k + uPaw.xyz; p.x *= s; n = normalize(vec3(m.x * s, m.yz));
}
`
/** Into a standard vertex shader whose '#include <begin_vertex>' has been filled in already: the normal first, for the light; the finished place last. */
export const withGrip = (v: string) => v.replace('#include <common>', '#include <common>\n' + GRIP_HEAD)
  .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 openN = objectNormal; { vec3 q = position; gripped(q, objectNormal); }')
  .replace('#include <begin_vertex>', '#include <begin_vertex>\nobjectNormal = openN;')
  .replace('#include <morphtarget_vertex>', '{ vec3 n = objectNormal; gripped(transformed, n); }\n#include <morphtarget_vertex>')

const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4()
/** How a hand lies on a handle: across it, the back of the hand turned outwards and up. `arm`: the way the forearm points; `side`: 1 left, -1 right. */
export function lieOn(out: THREE.Quaternion, bar: THREE.Vector3, arm: THREE.Vector3, side: number) {
  Y.copy(bar).normalize(); X.copy(arm).addScaledVector(Y, -arm.dot(Y)); if (X.lengthSq() < 0.03) X.set(-side, 0, 0.6).addScaledVector(Y, side * Y.x - 0.6 * Y.z); X.normalize().multiplyScalar(side)
  Z.crossVectors(X, Y); if (Z.x * -side * 0.8 - Z.y * 0.6 + Z.z * 0.25 < 0) { Y.negate(); Z.negate() } return out.setFromRotationMatrix(M.makeBasis(X, Y, Z))
}
/** From the middle of the hand to the middle of what it holds. */
export const inside = (out: THREE.Vector3, q: THREE.Quaternion, side: number, k: number) => out.set(side * HOLD.x * k, HOLD.y * k, HOLD.z * k).applyQuaternion(q)
