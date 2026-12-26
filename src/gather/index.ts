import type { System } from '../core/types.ts'
import { itemDefs } from './models.ts'
import { fxSystem } from './fx.ts'
import { wildSystem } from './wild.ts'
import { seamSystem } from './seams.ts'
import { gardenSystem } from './garden.ts'
import { breadSystem } from './bread.ts'
import { cupSystem } from './glasshouse.ts'
import { duskSystem } from './dusk.ts'
import { meadowSystem } from './meadow.ts'
import { gatherDev } from './dev.ts'
import { rareDefs } from './rare.ts'
import { rareSystem } from './rarefinds.ts'
import { shoreSystem } from './shore.ts'
import { coastSystem } from './coast.ts'
import { snowSystem } from './snow.ts'
import { awaySystem } from './away.ts'
export { bake, canBake, knead, takeLoaf } from './bread.ts'
export const gatherSystems: System[] = [
  { name: 'gather-items', setup(ctx) { ctx.items.register(itemDefs(ctx.items.list())); ctx.items.register(rareDefs(ctx.items.get)) } },
  fxSystem, wildSystem, seamSystem, gardenSystem, meadowSystem, rareSystem, shoreSystem, coastSystem, snowSystem, breadSystem, cupSystem, duskSystem, awaySystem, { name: 'gather-dev', setup: gatherDev },
]
