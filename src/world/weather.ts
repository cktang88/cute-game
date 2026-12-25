/**
 * Weather that a story can ask for. Set `weather.mist` to 1 and mist rises on the valley floor within about a minute; set it to 0 and it lifts.
 * In it you see about 35 m; lit windows and lamps glow through from further off, and high places stand clear above it.
 * It is not saved: whoever wants it sets it again after a load. Outdoors only. `weather.now` is what is drawn at this moment.
 */
import type { Ctx } from '../core/types.ts'
import { atmos } from './atmos.ts'
import { day } from './daylight.ts'
export const weather = { /** Wanted, 0 to 1. */ mist: 0, /** Shown, 0 to 1. */ now: 0 }
export function updateWeather(ctx: Ctx, dt: number) {
  const to = Math.min(1, Math.max(0, weather.mist)), d = to - weather.now
  // when the hour jumps (sleep, load) it is simply there or gone
  weather.now = day.jumped ? to : weather.now + Math.sign(d) * Math.min(Math.abs(d), dt / 55)
  const k = weather.now; atmos[96] = ctx.space.id === 'world' ? k * k * (3 - 2 * k) : 0
}
