/** Something to do at every place (docs/refs/activities.md). Each activity has its own file; explore keeps the buildings. */
import type { System } from '../core/types.ts'
import { swing, swingTest, swingTick } from './swing.ts'
import { kite, kiteTest, kiteTick } from './kite.ts'
import { boat, boatTest, boatTick } from './boat.ts'
import { balloon, balloonTest, balloonTick } from './balloon.ts'
export const playSystems: System[] = [{
  name: 'play', setup(ctx) { balloon(ctx); swing(ctx); kite(ctx); boat(ctx); (window as unknown as { __play?: unknown }).__play = { balloon: balloonTest, swing: swingTest, kite: kiteTest, boat: boatTest } }, update(ctx, dt) { balloonTick(ctx, dt); swingTick(ctx, dt); kiteTick(ctx, dt); boatTick(ctx, dt) },
}]
