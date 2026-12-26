/** Something to do at every place (docs/refs/activities.md). Each activity has its own file; explore keeps the buildings. */
import type { System } from '../core/types.ts'
import { swing, swingTest, swingTick } from './swing.ts'
import { kite, kiteTest, kiteTick } from './kite.ts'
import { boat, boatTest, boatTick } from './boat.ts'
import { tuesday, tuesdayTest, tuesdayTick } from './tuesday.ts'
import { hammock, hammockTest, hammockTick } from './hammock.ts'
import { skip, skipTest, skipTick } from './skip.ts'
import { giant, giantTest, giantTick } from './giant.ts'
import { hush, hushTest, hushTick } from './hush.ts'
import { balloon, balloonTest, balloonTick } from './balloon.ts'
export const playSystems: System[] = [{
  name: 'play', setup(ctx) { balloon(ctx); swing(ctx); kite(ctx); boat(ctx); tuesday(ctx); hammock(ctx); skip(ctx); giant(ctx); hush(ctx); (window as unknown as { __play?: unknown }).__play = { balloon: balloonTest, swing: swingTest, kite: kiteTest, boat: boatTest, tuesday: tuesdayTest, hammock: hammockTest, skip: skipTest, giant: giantTest, hush: hushTest } }, update(ctx, dt) { balloonTick(ctx, dt); swingTick(ctx, dt); kiteTick(ctx, dt); boatTick(ctx, dt); tuesdayTick(ctx, dt); hammockTick(ctx, dt); skipTick(ctx, dt); giantTick(ctx, dt); hushTick(ctx, dt) },
}]
