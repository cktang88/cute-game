/** Something to do at every place (docs/refs/activities.md). Each activity has its own file; explore keeps the buildings. */
import type { System } from '../core/types.ts'
import { balloon, balloonTest, balloonTick } from './balloon.ts'
export const playSystems: System[] = [{
  name: 'play', setup(ctx) { balloon(ctx); (window as unknown as { __play?: unknown }).__play = { balloon: balloonTest } }, update(ctx, dt) { balloonTick(ctx, dt) },
}]
