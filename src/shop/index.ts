import * as THREE from 'three'
import { setupThreads, threadsTest, threadsTick } from './threads.ts'
import { PLACES } from './places.ts'
import type { Collider, Ctx, System } from '../core/types.ts'
import { registerItemAction } from '../ui/registry.ts'
import { heightAt, POIS } from '../world/layout.ts'
import { clearGround } from '../world/flora/api.ts'
import { LEARNT, setupUnlock, hintFor, hintOf, shut } from './unlock.ts'
import { collectionTick, setupCollection, trays } from './collection.ts'
import { openTrays, trayPage } from './tray.ts'
import { hints, benchTest, benchTick, openBench } from './jewelry/bench.ts'
import './jewelry/tryall.ts'
import { registerJewelry } from './jewelry/index.ts'
import { jewelTick } from './jewelry/model.ts'
import { Kit, kitTick, stone, T } from './kit.ts'
import { bubbleTick } from './bubble.ts'
import { chessStool } from '../explore/places/small.ts'
import { setupWeek } from './week.ts'
import { hail, hailTest, hailTick, setupHail } from './hail.ts'
import { lostTest, lostTick, setupLost } from './lost.ts'
import { setupFish } from './fish.ts'
import { setupWearing } from './jewelry/wearing.ts'
import { wearTick } from './jewelry/worn.ts'
import { arrive, bodies, club, setupFolk, spot, type Body, updateFolk, willing } from './folk.ts'
import { registerKeepsakes } from './keepsakes.ts'
import { pellTest, pellTick, setupPell } from './pell.ts'
import { flockTest, flockTick, setupFlock } from './flock.ts'
import { boatsTest, boatsTick, setupBoats } from './boats.ts'
import { asidesTick, setupAsides } from './asides.ts'
import { drawerLoaded, drawerTest, drawerTick, setupDrawer } from './drawer.ts'
import { setupSnowhat, snowhatTest, snowhatTick } from './snowhat.ts'
import { bowsTest } from './bows.ts'
import { cottageTest, cottageTick, setupCottage } from './cottage.ts'
import { hareTick, setupHare } from './hare.ts'
import { hobdayTest, hobdayTick, setupHobday } from './hobday.ts'
import { leadsTest, leadsTick, setupLeads } from './leads.ts'
import { setupWorks, worksTest, worksTick } from './works.ts'
import { afterTest, afterTick, setupAfter } from './after.ts'
import { anselTest, anselTick, setupAnsel } from './ansel.ts'
import { openingTick, setupOpening } from './opening.ts'
import { buildBench, buildBuyer, buildCart } from './props.ts'
import { openBuyer, openSeller, setupSellers } from './sellers.ts'
import type { Stop } from './people/types.ts'
import { did, initState, person, redress, S, unwear, wear, wornAll } from './state.ts'
import { costTick, keep, type Block } from './cost.ts'
import './jewelry/worn.ts'
import { found } from '../explore/state.ts'
import { breath, converse, makeGood, registerMet, reward, setupTalk, talkTick } from './talk.ts'
import { dress, invite, raise, setupStall, tend, tradeTick, wareAt } from './trade.ts'
import { answers, strays, openBoard, refill, setupBoard } from './wants.ts'
export { openBench, buildBench, openTrays, trayPage, trays }

/** Sable's wall: dry stone, exactly the regulation height. Faces -z. */
function wall(x: number, z: number, yaw: number) {
  const k = new Kit(151), L = 2.6; for (let r = 0; r < 3; r++) { let u = -L / 2; while (u < L / 2 - 0.1) { const w = 0.26 + k.r() * 0.26, e = Math.min(w, L / 2 - u); k.plank(e - 0.015, 0.165, 0.42 - r * 0.03, new THREE.Color('#a39b8b').offsetHSL((k.r() - 0.5) * 0.05, 0, (k.r() - 0.5) * 0.12).getStyle(), T(u + e / 2, 0.06 + r * 0.16, (k.r() - 0.5) * 0.03, (k.r() - 0.5) * 0.06), stone(), 1.6); u += w } }
  for (let i = 0; i < 4; i++) k.plank(0.64, 0.085, 0.48, new THREE.Color('#b3ab99').offsetHSL(0, 0, (k.r() - 0.5) * 0.08).getStyle(), T(-0.97 + i * 0.65, 0.52, 0, (k.r() - 0.5) * 0.04), stone(), 1.4); const g = k.build(); g.position.set(x, heightAt(x, z), z); g.rotation.y = yaw; return g
}
function furnish(ctx: Ctx) {
  const W = ctx.spaces.world, put = (g: THREE.Object3D, x: number, z: number, yaw: number, name: string, shade: Block[], boxes: [number, number, number, number, number][]) => {
    g.position.set(x, heightAt(x, z), z); g.rotation.y = yaw; g.traverse(o => { o.userData.noReflect = true }); W.scene.add(g); keep(name, g, shade); const c = Math.cos(yaw), s = Math.sin(yaw)
    for (const [bx, bz, hx, hz, y1] of boxes) { const q: Collider = { kind: 'box', x: x + bx * c + bz * s, z: z - bx * s + bz * c, hx, hz, yaw, y1: g.position.y + y1 }; W.colliders.add(q) } }
  const gr = (x: number, z: number, yaw: number) => (lx: number, lz: number) => heightAt(x + lx * Math.cos(yaw) + lz * Math.sin(yaw), z - lx * Math.sin(yaw) + lz * Math.cos(yaw)) - heightAt(x, z)
  put(buildBench(gr(86, 97.6, 0.35), true), 86, 97.6, 0.35, 'bench', [[0, 0.62, 0, 1.8, 0.08, 0.9], [-0.8, 0.3, 0, 0.1, 0.6, 0.8], [0.8, 0.3, 0, 0.1, 0.6, 0.8], [0, 2.05, 0.1, 2.3, 0.06, 1.5, 0.22], [-1.05, 1, -0.5, 0.08, 2, 0.08], [1.05, 1, -0.5, 0.08, 2, 0.08]], [[0, 0, 0.95, 0.5, 1.4]]); put(buildCart(gr(75, 98, 0.45)), 75, 98, 0.45, 'cart', [[0, 0.72, 0, 2.7, 0.35, 1.1], [0, 2.05, 0.1, 3, 0.06, 1.5, 0.22], [0, 1.35, -0.38, 2.5, 0.75, 0.1], [-1.27, 1.2, 0.48, 0.07, 1.6, 0.07], [1.27, 1.2, 0.48, 0.07, 1.6, 0.07], [0, 0.35, 0.55, 2.2, 0.5, 0.06]], [[0, 0, 1.45, 0.62, 2]]); put(buildBuyer(gr(77.5, 109.4, Math.PI)), 77.5, 109.4, Math.PI, 'buyer', [[0, 0.5, 0, 2.2, 0.7, 0.8], [-1.5, 0.5, -0.25, 0.8, 1, 0.6], [1.5, 0.5, -0.2, 0.7, 0.9, 0.5]], [[0, 0, 1.15, 0.42, 1], [-1.5, -0.25, 0.42, 0.3, 1.2], [1.5, -0.2, 0.35, 0.28, 1]])
  put(wall(0, 0, 0), 93.9, 113.8, 0, 'wall', [[0, 0.28, 0, 2.6, 0.56, 0.4]], [[0, 0, 1.3, 0.2, 0.55]])
  for (const [x, z, r] of [[86.2, 98.2, 1.5], [87.6, 100, 1.3], [75.2, 98.6, 2], [76, 100.6, 1.6], [77.5, 108.8, 2], [78.6, 106.8, 1.5], [93.9, 113.2, 1.5]]) clearGround(x, z, r)
  for (const k of ['bettony', 'nettle', 'cart', 'clock', 'board', 'table', 'greenbench']) { const p = PLACES[k]; clearGround(p.x + Math.sin(p.yaw) * 1.1, p.z + Math.cos(p.yaw) * 1.1, 1.7) } // no poppy between you and a face
  const use = (x: number, z: number, r: number, label: string | (() => string | null), f: () => void, pr = 0.4) => ctx.interactables.add({ space: 'world', position: new THREE.Vector3(x, heightAt(x, z), z), radius: r, priority: pr, prompt: typeof label === 'string' ? () => label : label, interact: f })
  use(86.3, 98.5, 1.9, () => S.untried.length ? 'Try something new at the bench' : 'Sit down at the bench', () => openBench(ctx)); const there = (id: string, x: number, z: number) => () => { const b = bodies.find(q => q.v.id === id)!; return !person(id).met || b.inside || Math.hypot(b.pos.x - x, b.pos.z - z) > 6 ? null : id === 'nettle' ? 'Look over the cart' : 'Show Fennimore what you have' }
  use(75.4, 98.9, 2.1, there('nettle', 75, 98), () => openSeller(ctx), 1.2); use(77.5, 108.6, 2.1, there('fennimore', 77.5, 109.4), () => openBuyer(ctx), 1.2)
}
/** Patterns the valley teaches: what a solved puzzle looked like, worked in metal. */
let poiT = 0, lateT = 0, late = 0, loaded = false
/** Notes what the villagers may later say they saw: being up at night, and who was under the bridge with a hammer. */
function noticed(ctx: Ctx, dt: number) {
  if ((lateT -= dt) > 0) return; lateT = 1; collectionTick(ctx); club.on = found.has('chess') && Math.floor(ctx.clock.day) % 2 === 1; if (!ctx.ui.openPanel && ctx.space.id === 'world') for (const [k, detail] of LEARNT) if (found.has(k) && !S.details.includes(detail)) { reward(ctx, null, { detail }); break }
  const h = ctx.clock.hour; if (h > 4 && h < 23.2) { late = 0; return } if (++late > 20) did('late')
  if (ctx.space.id !== 'world' || S.did.includes('hammer') || h > 1.5 && h < 23) return; const b = bodies.find(q => q.v.id === 'marlow'); if (b?.there && b.stop?.at === 'bridge' && !b.inside && ctx.player.position.distanceTo(b.pos) < 26) did('hammer')
}
/** Places count as visited for conversation once you have stood in them. */
function visited(ctx: Ctx, dt: number) { if ((poiT -= dt) > 0 || ctx.space.id !== 'world') return; poiT = 1; const p = ctx.player.position; for (const q of POIS) if (Math.hypot(p.x - q.x, p.z - q.z) < q.r * 0.7 && !S.poi.includes(q.id)) S.poi.push(q.id) }
/** The far stool at the chess table, which explore puts down when it sets up. */
function seatSable() { const q = chessStool; PLACES.chess = { x: q.x, z: q.z, yaw: q.yaw, seat: q.y - heightAt(q.x, q.z) } }
export const shopTest = { drawer: drawerTest, bows: bowsTest, snowhat: snowhatTest, threads: threadsTest, ware: wareAt, ansel: anselTest, after: afterTest, works: worksTest, lost: lostTest, hail: hailTest, pell: pellTest, hobday: hobdayTest, flock: flockTest, cottage: cottageTest, boats: boatsTest, trays, openTrays, unlock: { hintFor, hintOf, shut }, leads: leadsTest, bench: openBench, benchTest, benchTick, S, bodies, converse, tend, dress, raise, invite, openSeller, openBuyer, openBoard, wants: answers, strays, place(b: Body, s: Stop) { b.stop = s; arrive((window as unknown as { __game: { ctx: Ctx } }).__game.ctx, b, spot(b.v, s.at)) } }
export const shopSystems: System[] = [{
  name: 'shop',
  setup(ctx) {
    registerJewelry(ctx); registerKeepsakes(ctx); furnish(ctx); setupStall(ctx); setupBoard(ctx); setupSellers(); setupOpening(ctx); setupAnsel(ctx); setupAfter(ctx); setupThreads(ctx); setupWorks(ctx); setupWeek(ctx); setupFish(ctx); setupWearing(ctx); setupLost(ctx); hail.converse = converse; setupHail(ctx); setupLeads(ctx); setupPell(ctx); setupHobday(ctx); setupHare(ctx); setupFlock(ctx); setupAsides(ctx); setupBoats(ctx); setupCottage(ctx); setupDrawer(ctx); setupSnowhat(ctx); setupUnlock(ctx); setupCollection(ctx); hints.trays = openTrays; refill(ctx); seatSable()
    setupTalk(ctx); setupFolk(ctx, b => { void converse(ctx, b) }, b => b.busy === 'shop' && !willing.has(b) || breath(ctx, b) ? null : person(b.v.id).met ? `Talk to ${b.v.name}` : 'Say hello')
    registerItemAction({ id: 'wear', label: 'Wear', icon: 'wear', main: true, when: d => d.category === 'jewelry' && !wornAll().includes(d.id), run: id => { wear(ctx, id); ctx.audio.play('place'); return false } }); registerItemAction({ id: 'unwear', label: 'Take it off', icon: 'wear', main: true, when: d => !!d.id && wornAll().includes(d.id), run: id => { unwear(ctx, id); ctx.audio.play('place'); return false } })
    initState(ctx, () => { redress(ctx); raise(ctx); dress(ctx); registerMet(); refill(ctx); drawerLoaded(); loaded = true })
    ctx.events.on('item:remove', d => { if (d.total < 1) unwear(ctx, d.id) }) // given away, sold or put on the stall: it is not on you any more
    ctx.events.on('poi:discover', d => { if (!S.poi.includes(d.id)) S.poi.push(d.id); S.lastPoi = { id: d.id, day: ctx.clock.day } }); ctx.events.on('sale', d => { S.lastSale = { id: d.id, buyer: d.buyer ?? '', day: ctx.clock.day }; if (d.buyer === 'Fennimore') did('fennimore') }); (window as unknown as { __shop?: unknown }).__shop = shopTest
  },
  update(ctx, dt) { if (loaded && !document.documentElement.classList.contains('at-title')) { loaded = false; makeGood(ctx) } jewelTick(); kitTick(); benchTick(dt); wearTick(); updateFolk(ctx, dt); talkTick(ctx, dt); tradeTick(ctx, dt); costTick(ctx, dt); openingTick(ctx, dt); anselTick(ctx, dt); afterTick(ctx, dt); worksTick(dt); lostTick(dt); hailTick(dt); leadsTick(ctx, dt); pellTick(dt); hobdayTick(dt); hareTick(dt); flockTick(dt); cottageTick(dt); drawerTick(ctx, dt); snowhatTick(ctx, dt); boatsTick(dt); asidesTick(ctx); threadsTick(ctx, dt); bubbleTick(ctx, dt); visited(ctx, dt); noticed(ctx, dt) },
}]
