import type { System } from '../core/types.ts'
import { itemDefs } from './models.ts'
export const gatherSystems: System[] = [
  { name: 'gather-items', setup(ctx) { ctx.items.register(itemDefs(ctx.items.list())) } },
]
