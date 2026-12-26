import './atmos.ts'
import * as THREE from 'three'
import type { Ctx, System } from '../core/types.ts'
import { updateDaylight } from './daylight.ts'
import { auroraSave } from './aurora.ts'
import { setupIce, updateIce } from './ice.ts'
import { setupSnowplay, updateSnowplay } from './snowplay.ts'
import { updateWeather } from './weather.ts'
export { weather } from './weather.ts'
import { createSky, updateSky } from './sky.ts'
import { updateBeacon } from './wide/beacon.ts'
import { updateLifts } from './wide/lift.ts'
import { updateOldWood } from './wide/oldwood.ts'
import { updateRootGate } from './wide/rootgate.ts'
import { updateWhiteHare } from './wide/whitehare.ts'
import { updateHamlet } from './wide/hamlet.ts'
import { updateChairs } from './wide/snowcross.ts'
import { updateVeil } from './wide/veil.ts'
import { updateReader } from './wide/reader.ts'
import { updateStops } from './wide/stops.ts'
import { updateKiteDown } from './wide/kitedown.ts'
import { updateRedDoor } from './wide/reddoor.ts'
import { updateShelf } from './wide/shelf.ts'
import { createTerrain, updateTerrain } from './terrain.ts'
import { createGi, updateGi } from './gi.ts'
import { giField } from './fields.ts'
import { createSun, updateSun } from './sun.ts'
import { createWater, createWideWater, updateWater } from './water.ts'
import { createMist, updateMist } from './mist.ts'
import { setupLamps, updateLamps } from './lamps.ts'
import { updateLeadLight } from './leadlight.ts'
import { updateContact } from './contact.ts'
import { createShore } from './shore.ts'
import { askMassif, raiseMassif, updateMassif } from './rock/massif.ts'
import { createFalls, updateFalls } from './falls.ts'
import { buildRock } from './rock/cliff.ts'
import { landAt, WIDE } from './lands.ts'
import { shoreZ } from './wide/plan.ts'
import { tide } from './wide/ground.ts'
import { partColour, wideColour } from './wide/look.ts'
import { useLands } from '../ui/audio/lands.ts'
export { createPipeline } from './pipeline.ts'

// Moonlight's sides (atmos.ts) are for crowns, walls and cliffs; on a million blades they only read as frost, so the grass opts out before its first draw.
let opted = false, lit = false
const optOut = (ctx: Ctx) => { opted = true; ctx.spaces.world.scene.traverse(o => { if (/^flora:grass/.test(o.name)) { const m = (o as THREE.Mesh).material as THREE.Material; m.defines = { ...m.defines, NO_MOON_SIDE: '' }; m.needsUpdate = true } }) }
const eye = new THREE.Vector3()
const weights = landAt(0, 0); useLands((x, z) => landAt(x, z, weights), (x, z) => WIDE ? Math.max(0, shoreZ(x) + tide.level / -1.3 * 70 - z) : 999)
export const worldSystems: System[] = [
  { name: 'sky', setup(ctx: Ctx) { ctx.save.slice('aurora', auroraSave); updateDaylight(ctx, 0); createSky(ctx); ctx.spaces.world.scene.fog = new THREE.Fog('#cfe0e6', 60, 2000) },
    update(ctx, dt) { updateDaylight(ctx, dt); updateWeather(ctx, dt); updateLeadLight(ctx, dt); if (ctx.space.id === 'world') updateSky(ctx, dt) } },
  { name: 'terrain', setup(ctx) { createTerrain(ctx) }, update(ctx, dt) { if (ctx.space.id === 'world') { updateBeacon(ctx, dt); updateShelf(ctx); updateKiteDown(ctx, dt); updateLifts(ctx, dt); updateStops(ctx, dt); updateReader(ctx, dt); updateChairs(ctx, dt); updateHamlet(ctx); updateWhiteHare(ctx, dt); updateRootGate(ctx, dt); updateOldWood(ctx, dt); updateVeil(ctx); updateRedDoor(ctx, dt); updateTerrain(ctx, eye.setFromMatrixPosition(ctx.cam.camera.matrixWorld)); updateContact(ctx) } } },
  { name: 'water', async setup(ctx) { createWater(ctx); askMassif(ctx); createFalls(ctx); await buildRock(); await raiseMassif(ctx); createShore(ctx); createMist(ctx) }, update(ctx, dt) { if (ctx.space.id === 'world') { updateWater(ctx, dt); updateMassif(ctx); updateFalls(ctx); updateMist(ctx, ctx.cam.camera.position) } } },
  ...(WIDE ? [{ name: 'outer water', setup(ctx: Ctx) { createWideWater(ctx); setupIce(ctx); setupSnowplay(ctx) }, update(ctx: Ctx, dt: number) { if (ctx.space.id === 'world') { updateIce(ctx, dt); updateSnowplay(ctx) } } }] : []),
  ...(WIDE ? [1, 2, 3, 4].map(k => ({ name: 'outer colours ' + k, setup() { if (k < 4) partColour(k); else wideColour() } })) : []), // each big map in a step of its own, so the loading bar never stands still
  { name: 'light map', setup() { giField() } },
  { name: 'light', setup(ctx) { createSun(ctx); createGi(ctx) }, update(ctx, dt) { if (!opted) optOut(ctx); if (!lit) { lit = true; setupLamps(ctx) } updateLamps(ctx, dt); updateSun(); if (ctx.space.id === 'world') updateGi() } },
]
