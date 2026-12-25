/** Something to do at every place (docs/refs/activities.md). Each activity has its own file; explore keeps the buildings. */
import type { System } from '../core/types.ts'
import { swing, swingTest, swingTick } from './swing.ts'
import { kite, kiteTest, kiteTick } from './kite.ts'
import { balloon, balloonTest, balloonTick } from './balloon.ts'
export const playSystems: System[] = [{
  name: 'play', setup(ctx) { balloon(ctx); swing(ctx); kite(ctx); (window as unknown as { __play?: unknown }).__play = { balloon: balloonTest, swing: swingTest, kite: kiteTest } }, update(ctx, dt) { balloonTick(ctx, dt); swingTick(ctx, dt); kiteTick(ctx, dt) },
}]
