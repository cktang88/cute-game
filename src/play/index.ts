/** Something to do at every place (docs/refs/activities.md). Each activity has its own file; explore keeps the buildings. */
import type { Ctx, System } from '../core/types.ts'
import { type Doing, doings } from '../core/doings.ts'
import { quiet } from '../core/interact.ts'
import { perch } from '../critters/camera.ts'
import { flown } from '../explore/places/farm.ts'
import { basin } from '../explore/places/stone.ts'
import { running } from '../explore/places/fountain.ts'
import { swing, swingTest, swingTick } from './swing.ts'
import { kite, kiteTest, kiteTick } from './kite.ts'
import { boat, boatTest, boatTick } from './boat.ts'
import { tuesday, tuesdayTest, tuesdayTick } from './tuesday.ts'
import { hammock, hammockTest, hammockTick } from './hammock.ts'
import { skip, skipTest, skipTick } from './skip.ts'
import { giant, giantTest, giantTick } from './giant.ts'
import { hush, hushTest, hushTick } from './hush.ts'
import { bark, barkTest, barkTick } from './bark.ts'
import { caps, capsTest, capsTick } from './caps.ts'
import { lavender, lavenderTest, lavenderTick } from './lavender.ts'
import { soak, soakTest, soakTick } from './soak.ts'
import { picnic, picnicTest, picnicTick } from './picnic.ts'
import { shells, shellsTick, shellTest } from './shells.ts'
import { hare, hareTest, hareTick } from './hare.ts'
import { sledge, sledgeTest, sledgeTick } from './sledge.ts'
import { leap, leapTest, leapTick } from './leap.ts'
import { pair, pairTest, pairTick } from './pair.ts'
import { slopes, slopesTest, slopesTick } from './slopes.ts'
import { snow, snowTest, snowTick } from './snow.ts'
import { moths, mothsTest, mothsTick } from './moths.ts'
import { pictures, picturesTest } from './pictures.ts'
import { glanceTick } from './still.ts'
import { tune, tuneTest, tuneTick } from './tune.ts'
import { steam, steamTest, steamTick } from './steam.ts'
import { balloon, balloonTest, balloonTick } from './balloon.ts'
/** For the map: one line for each, at the spot where one starts. */
function list(_: Ctx) {
  const at = (place: string, p: { x: number; z: number } | null | undefined, text: string, when?: Doing['when']) => { if (p) doings.push({ place, x: p.x, z: p.z, text, when }) }, T = tuesdayTest.by(1)
  at('home', balloonTest.D, 'Fly the balloon'); at('greattree', swingTest.board, 'Swing on the long rope'); at('greattree', T, 'Knock at the small door, on Tuesdays'); at('overlook', flown.pegs[0]?.at, 'Fly a kite'); at('pier', boatTest.home, 'Row out on the lake')
  at('falls', skipTest.SPOTS[0].pos, 'Skip flat stones'); at('pier', skipTest.SPOTS[1].pos, 'Skip flat stones'); at('log', giantTest.path?.getPointAt(0), 'Walk her length with a pebble on your head'); at('grove', hushTest.AT, 'Sit still, and see who comes'); at('arches', basin, 'Sail bark boats down the channel', running)
  at('mushrooms', capsTest.CAPS[capsTest.CAPS.length - 1], 'Bounce from cap to cap'); at('lavender', lavenderTest.pergola.at, 'Cut lavender, and tie it in bundles'); at('springs', soakTest.PANS[1], 'Soak, and talk to whoever gets in'); at('salt-flats', shellTest.on ? shellTest.ARCH : null, 'Look for shells at low tide'); at('salt-way', hareTest.on ? hareTest.SAVE : null, 'Take the turf off something large'); for (const c of sledgeTest.courses) at({ long: 'salt-way', short: 'salt-light', bend: 'salt-pans', far: 'salt-dunes' }[c.r.id]!, c.top, 'Go down the grass on a tea tray'); at('salt-down', leapTest.on ? leapTest.LINE : null, 'Hold on to a bed sheet, and run'); at('blossom', picnicTest.AT, 'Draw what you see from the blanket')
}
export const playSystems: System[] = [{
  name: 'play', setup(ctx) { balloon(ctx); swing(ctx); kite(ctx); boat(ctx); tuesday(ctx); hammock(ctx); skip(ctx); giant(ctx); hush(ctx); bark(ctx); caps(ctx); lavender(ctx); soak(ctx); picnic(ctx); shells(ctx); hare(ctx); sledge(ctx); leap(ctx); snow(ctx); slopes(ctx); pair(ctx); steam(ctx); moths(ctx); tune(ctx); pictures(ctx); list(ctx); (window as unknown as { __play?: unknown }).__play = { /** for tests: what an activity must have given back when it is over */ held: () => ({ hides: !!quiet.hides, bar: !!document.querySelector('.pl-bar.on') && !/umbrella/.test(document.querySelector('.pl-bar.on')!.textContent ?? ''), perch: !!perch.eye, carried: !!ctx.player.carried, locked: ctx.input.locked, panel: ctx.ui.openPanel }), balloon: balloonTest, shells: shellTest, hare: hareTest, sledge: sledgeTest, leap: leapTest, snow: snowTest, slopes: slopesTest, pair: pairTest, steam: steamTest, moths: mothsTest, tune: tuneTest, pictures: picturesTest, swing: swingTest, kite: kiteTest, boat: boatTest, tuesday: tuesdayTest, hammock: hammockTest, skip: skipTest, giant: giantTest, hush: hushTest, bark: barkTest, caps: capsTest, lavender: lavenderTest, soak: soakTest, picnic: picnicTest } }, update(ctx, dt) { balloonTick(ctx, dt); swingTick(ctx, dt); kiteTick(ctx, dt); boatTick(ctx, dt); tuesdayTick(ctx, dt); hammockTick(ctx, dt); skipTick(ctx, dt); giantTick(ctx, dt); hushTick(ctx, dt); barkTick(ctx, dt); capsTick(ctx, dt); lavenderTick(ctx, dt); soakTick(ctx, dt); picnicTick(ctx, dt); shellsTick(ctx, dt); hareTick(ctx, dt); sledgeTick(ctx, dt); leapTick(ctx, dt); snowTick(ctx, dt); slopesTick(ctx, dt); pairTick(ctx, dt); steamTick(ctx, dt); mothsTick(ctx, dt); tuneTick(ctx, dt); glanceTick(dt) },
}]
