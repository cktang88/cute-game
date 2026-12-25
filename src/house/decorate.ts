import * as THREE from 'three'
import type { System } from '../core/types.ts'
export const decor = { on: false, target: new THREE.Vector3() }
export const decorSystem: System = { name: 'house-decor', setup() {}, update() {} }
