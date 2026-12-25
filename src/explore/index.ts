import type { Ctx, System } from '../core/types.ts'
import { places } from './kit.ts'
import { home } from './places/home.ts'
import { village } from './places/village.ts'
import { bridge, pier } from './places/water.ts'
import { setupFx, updateFx } from './fx.ts'

/** Dev only: ?xp=home,village builds just those places, for quick looks. */
const only = new URLSearchParams(location.search).get('xp')?.split(',')
const build = (name: string, f: (ctx: Ctx) => void): System => ({ name: 'explore-' + name, setup: ctx => { if (!only || only.includes(name)) f(ctx) } })
let tick = 0
export const exploreSystems: System[] = [
  build('home', home), build('village', village), build('bridge', bridge), build('pier', pier),
  { name: 'explore', setup: setupFx, update(ctx, dt) {
    updateFx(ctx, dt)
    const c = ctx.cam.camera.position; const again = tick++ % 12 === 0
    for (const p of places) {
      if (again) { p.dist = Math.hypot(c.x - p.ox, c.z - p.oz); const k = ctx.quality === 'low' ? .7 : 1; p.group.visible = p.dist < p.far * k; const s = p.dist < p.near * k; for (const o of p.small) o.visible = s }
      if (p.group.visible) for (const m of p.movers) m(ctx, dt, p.dist)
    }
  } },
]
