import { behindHill } from '../world/wide/hills.ts'
import type * as THREE from 'three'
import type { Ctx, System } from '../core/types.ts'
import { Place, places } from './kit.ts'
import { home } from './places/home.ts'
import { style } from '../house/styles.ts'
import { POIS } from '../world/layout.ts'
import { village } from './places/village.ts'
import { bridge, pier } from './places/water.ts'
import { fallenLog, greatTree, grove } from './places/tree.ts'
import { aqueduct, falls, grotto, stones } from './places/stone.ts'
import { blossom, lavender, mushrooms, overlook, springs, windmill } from './places/farm.ts'
import { small } from './places/small.ts'
import { beacons } from './places/beacons.ts'
import { updateLod } from './lod.ts'
import { updateWild, wild } from './wild.ts'
import { setupFx, updateFx } from './fx.ts'
import { pathLights, updateMoths } from './places/lights.ts'
import { buildTearoom } from './places/tearoom.ts'
import { aloft } from './places/aloft.ts'
import { wideReady } from '../world/wide/ground.ts'
import { glassTime } from './makers.ts'
import { elderwood } from './places/elderwood.ts'
import { saltings } from './places/saltings.ts'
import { calls, callsEarly } from './places/calls.ts'
import { over } from './places/over.ts'
import { signs } from './places/signs.ts'
import { afloat } from './places/afloat.ts'
import { lampwork } from './places/lampwork.ts'
import { updateAir } from './air.ts'
import { letterbox } from './places/letterbox.ts'
import { villageFountain } from './places/fountain.ts'
import { waterwheel } from './places/wheel.ts'
import { footbridge } from './places/works.ts'
import { updateMending } from './mend.ts'
import { updateSites } from './site.ts'
import { registerKeepsakes } from './keepsakes.ts'
import { mapLoaded, setupMap, updateMap } from './map.ts'
import { saveState } from './state.ts'

/** Dev only: ?xp=home,village builds just those places, for quick looks. */
const only = new URLSearchParams(location.search).get('xp')?.split(',')
const build = (name: string, f: (ctx: Ctx) => void): System => ({ name: 'explore-' + name, setup: ctx => { if (!only || only.includes(name)) f(ctx) } })
const MIRRORED = new Set(['pier', 'falls', 'bridge', 'home', 'village', 'greattree', 'arches', 'footbridge', 'wheel'])
let tick = 0, dressed = 'bramble'
/** The house outside follows the house inside. */
function redress(ctx: Ctx) {
  dressed = style.id; const q = POIS.find(p => p.id === 'home')!; q.name = style.name; if (only && !only.includes('home')) return
  places.find(p => p.id === 'home')?.drop(); Place.again = true; home(ctx, style.id); Place.again = false
}
/** Places whose light reaches over the hills. */
const SEEN_FAR = new Set(['lighthouse', 'tidemirror'])
/** Signs seen from afar, beside what play has built: set up after it. */
export const callsSystem: System = build('calls-late', calls)
export const exploreSystems: System[] = [
  { name: 'explore-items', setup(ctx) { registerKeepsakes(ctx); saveState(ctx, mapLoaded) } },
  build('home', home), build('village', village), build('bridge', bridge), build('pier', pier), build('greattree', greatTree), build('log', fallenLog), build('grove', grove),
  build('grotto', grotto), build('stones', stones), build('arches', aqueduct), build('falls', falls),
  build('letterbox', letterbox), build('lavender', lavender), build('springs', springs), build('mushrooms', mushrooms), build('blossom', blossom), build('overlook', overlook), build('windmill', windmill), build('beacons', beacons), build('small', small), build('works', footbridge), build('wheel', waterwheel), build('fountain', villageFountain), build('tearoom', buildTearoom), build('aloft', aloft), build('afloat', afloat), build('signs', signs), build('over', over), build('calls', callsEarly), { name: 'explore-lands', setup: (ctx: Ctx) => { for (const [n, f] of [['saltings', saltings], ['elderwood', elderwood]] as const) if (only ? only.includes(n) : wideReady()) f(ctx) } } /* on the bench only, until world lays the ground */, build('lights', pathLights), build('lampwork', lampwork),
  { name: 'explore', setup: setupFx, update(ctx, dt) {
    if (style.id !== dressed) redress(ctx)
    updateFx(ctx, dt); updateLod(ctx); updateMoths(ctx, dt); updateMending(ctx, dt); glassTime.value = ctx.time; updateAir(ctx, dt); updateSites(ctx, dt)
    const c = ctx.cam.camera.position; const again = tick++ % 12 === 0
    for (const p of places) {
      if (again) { p.dist = Math.hypot(c.x - p.ox, c.z - p.oz); const k = ctx.quality === 'low' ? .7 : 1; p.group.visible = p.dist < p.far * k && (p.far > 5e5 || SEEN_FAR.has(p.id) || !behindHill(c, p.group)); const s = p.dist < p.near * k; for (const o of p.small) o.visible = s
        // Past this the atmosphere's soft far shadows stand in for ours, and only the landmarks by the water are worth mirroring.
        const cast = p.dist < 78 * k; if (cast !== p.cast) { p.cast = cast; const mirror = MIRRORED.has(p.id); p.group.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { if (m.userData.cast === undefined) { m.userData.cast = m.castShadow; if (!mirror || p.small.includes(o) || p.small.includes(o.parent!)) m.userData.noReflect = true } m.castShadow = cast && m.userData.cast } }) } }
      if (p.group.visible) for (const m of p.movers) m(ctx, dt, p.dist)
    }
  } },
  { name: 'explore-wild', setup(ctx) { if (!only || only.includes('wild')) wild(ctx) }, update: updateWild },
  { name: 'explore-map', setup: setupMap, update: updateMap },
]
