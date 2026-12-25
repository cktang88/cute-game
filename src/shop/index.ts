import type { System } from '../core/types.ts'
import { benchTick, openBench } from './jewelry/bench.ts'
import { registerJewelry } from './jewelry/index.ts'
import { jewelTick } from './jewelry/model.ts'
import { kitTick } from './kit.ts'
import { initState, S, wear } from './state.ts'
export { openBench }
export { buildBench } from './props.ts'
export const shopSystems: System[] = [{
  name: 'shop',
  setup(ctx) { registerJewelry(ctx); initState(ctx, () => { if (S.worn) wear(ctx, S.worn) }) },
  update(_ctx, dt) { jewelTick(); kitTick(); benchTick(dt) },
}]
