/** One square of ground may have holes in it: a trench that was dug. House fills it in (src/house/sand); terrain.ts leaves the ground out where `uHole` says more than a half. */
import * as THREE from 'three'
export const holeUniforms = { uHole: { value: null as THREE.Texture | null }, /** middle x z, half a side, 1 while there is one */ uHoleAt: { value: new THREE.Vector4(0, 0, 1, 0) } }
export const HOLE_GLSL = /* glsl */`uniform sampler2D uHole; uniform vec4 uHoleAt;
bool dugOut(vec2 p){ if (uHoleAt.w < .5) return false; vec2 q = (p - uHoleAt.xy) / uHoleAt.z; return max(abs(q.x), abs(q.y)) < 1. && textureLod(uHole, q * .5 + .5, 0.).r > .5; }`
