import type { CritterLook } from '../core/types.ts'
import type { Body, Pieces } from './body.ts'
export function dress(_b: Body, _l: CritterLook, _P: Pieces) {}
import * as THREE from 'three'
import type { FurUniforms } from './fur.ts'
/** Cloth, metal, horn and quills: vertex colour plus a small procedural weave. */
export function wearMaterial(_u: FurUniforms) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide })
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aMat; varying vec2 vMat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat = aMat;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vMat;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vMat.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMat.y > 3.5 ? .55 : 0.;')
  }
  m.customProgramCacheKey = () => 'critter-wear'; return m
}
