import type { Ctx, System } from '../core/types.ts'
import { places } from './kit.ts'
import { home } from './places/home.ts'
import { village } from './places/village.ts'
import { bridge, pier } from './places/water.ts'
import { fallenLog, greatTree, grove } from './places/tree.ts'
import { aqueduct, falls, grotto, stones } from './places/stone.ts'
import { blossom, lavender, mushrooms, overlook, springs, windmill } from './places/farm.ts'
import { small } from './places/small.ts'
import { updateWild, wild } from './wild.ts'
import { setupFx, updateFx } from './fx.ts'
import { registerKeepsakes } from './keepsakes.ts'
import { mapLoaded, setupMap, updateMap } from './map.ts'
import { saveState } from './state.ts'

/** Dev only: ?xp=home,village builds just those places, for quick looks. */
const only = new URLSearchParams(location.search).get('xp')?.split(',')
const build = (name: string, f: (ctx: Ctx) => void): System => ({ name: 'explore-' + name, setup: ctx => { if (!only || only.includes(name)) f(ctx) } })
let tick = 0
export const exploreSystems: System[] = [
  { name: 'explore-items', setup(ctx) { registerKeepsakes(ctx); saveState(ctx, mapLoaded) } },
  build('home', home), build('village', village), build('bridge', bridge), build('pier', pier), build('greattree', greatTree), build('log', fallenLog), build('grove', grove),
  build('grotto', grotto), build('stones', stones), build('arches', aqueduct), build('falls', falls),
  build('lavender', lavender), build('springs', springs), build('mushrooms', mushrooms), build('blossom', blossom), build('overlook', overlook), build('windmill', windmill), build('small', small),
  { name: 'explore', setup: setupFx, update(ctx, dt) {
    updateFx(ctx, dt)
    const c = ctx.cam.camera.position; const again = tick++ % 12 === 0
    for (const p of places) {
      if (again) { p.dist = Math.hypot(c.x - p.ox, c.z - p.oz); const k = ctx.quality === 'low' ? .7 : 1; p.group.visible = p.dist < p.far * k; const s = p.dist < p.near * k; for (const o of p.small) o.visible = s }
      if (p.group.visible) for (const m of p.movers) m(ctx, dt, p.dist)
    }
  } },
  { name: 'explore-wild', setup(ctx) { if (!only || only.includes('wild')) wild(ctx) }, update: updateWild },
  { name: 'explore-map', setup: setupMap, update: updateMap },
]
