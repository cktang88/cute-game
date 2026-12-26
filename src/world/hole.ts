/** Round places in the beach that somebody else draws: the trodden sand a castle stands on (src/house/sand). terrain.ts leaves its own ground out there, so that a moat can go down into it. */
import * as THREE from 'three'
export const HOLES = 4
/** x, z, radius; 0 when there is none. The nearest ones to the player. */
export const holeUniforms = { uHoleAt: { value: Array.from({ length: HOLES }, () => new THREE.Vector4()) } }
export const HOLE_GLSL = /* glsl */`uniform vec4 uHoleAt[${HOLES}];
bool dugOut(vec2 p){ for (int i = 0; i < ${HOLES}; i++) { vec2 q = p - uHoleAt[i].xy; if (dot(q, q) < uHoleAt[i].z * uHoleAt[i].z) return true; } return false; }`
