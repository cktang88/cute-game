/** The one key light: sun by day, moon by night, with two texel-snapped shadow cascades that follow the camera. */
import * as THREE from 'three'
import { SunLight } from 'three/addons/lights/SunLight.js'
import type { Ctx } from '../core/types.ts'
import { day } from './daylight.ts'
import { giFade } from './gi.ts'
let light: SunLight
export function createSun(ctx: Ctx) {
  light = new SunLight('#fff', 1); light.castShadow = true
  const q = ctx.quality, n = q === 'high' ? 2048 : q === 'medium' ? 1536 : 1024, far = q === 'high' ? 130 : q === 'medium' ? 90 : 60
  light.shadow.mapSize.set(n, n); light.shadow.camera.far = far; light.shadow.camera.near = 0.5; light.shadow.radius = q === 'low' ? 1 : 1.7; light.shadow.bias = -0.00035; light.shadow.normalBias = 0.05
  giFade[0] = far * 0.78; giFade[1] = far * 0.97
  ctx.spaces.world.scene.add(light)
}
export function updateSun() { light.color.copy(day.key); light.intensity = day.keyI; light.position.copy(day.keyDir) }
