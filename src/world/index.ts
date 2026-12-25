import './atmos.ts'
import * as THREE from 'three'
import type { Ctx, System } from '../core/types.ts'
import { updateDaylight } from './daylight.ts'
import { createSky, updateSky } from './sky.ts'
import { createTerrain, updateTerrain } from './terrain.ts'
import { createGi, updateGi } from './gi.ts'
import { createSun, updateSun } from './sun.ts'
import { createWater, updateWater } from './water.ts'
import { createMist, updateMist } from './mist.ts'
import { updateContact } from './contact.ts'
import { createFalls, updateFalls } from './falls.ts'
export { createPipeline } from './pipeline.ts'

const eye = new THREE.Vector3()
export const worldSystems: System[] = [
  { name: 'sky', setup(ctx: Ctx) { updateDaylight(ctx, 0); createSky(ctx); ctx.spaces.world.scene.fog = new THREE.Fog('#cfe0e6', 60, 2000) },
    update(ctx, dt) { updateDaylight(ctx, dt); if (ctx.space.id === 'world') updateSky(ctx, dt) } },
  { name: 'terrain', setup(ctx) { createTerrain(ctx) }, update(ctx) { if (ctx.space.id === 'world') { updateTerrain(ctx, eye.setFromMatrixPosition(ctx.cam.camera.matrixWorld)); updateContact(ctx) } } },
  { name: 'water', setup(ctx) { createWater(ctx); createFalls(ctx); createMist(ctx) }, update(ctx, dt) { if (ctx.space.id === 'world') { updateWater(ctx, dt); updateFalls(ctx); updateMist(ctx, ctx.cam.camera.position) } } },
  { name: 'light', setup(ctx) { createSun(ctx); createGi(ctx) }, update(ctx) { updateSun(); if (ctx.space.id === 'world') updateGi() } },
]
