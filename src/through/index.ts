/** The way through the ring of mountains (way.ts): what holds one in there, what one stands on, and when it is drawn. Its things are in hall.ts. */
import * as THREE from 'three'
import type { Ctx, System } from '../core/types.ts'
import { dev } from '../core/dev.ts'
import { heightAt } from '../world/layout.ts'
import { wideReady } from '../world/wide/ground.ts'
import { clearGround } from '../world/flora/api.ts'
import { removeShrubs } from '../world/flora/scatter.ts'
import { found } from '../explore/state.ts'
import { hall } from './hall.ts'
import { buildRock, solid, stats } from './rock.ts'
import { YAW, ZONE, air, along, floorAt, slabs, uv, way, xz } from './way.ts'

const q: [number, number] = [0, 0], here = (x: number, z: number) => { uv(x, z, q); return q[0] > ZONE.u0 && q[0] < ZONE.u1 && Math.abs(q[1] - 1) < ZONE.v }
/** In the way itself, not on the mountain over it. */
export const within = (x: number, y: number, z: number) => here(x, z) && q[0] > 207.4 && q[0] < 319 && y < heightAt(x, z) + (q[0] < 222 || q[0] > 305 ? 1.5 : -.8) && y > 6 && air(q[0], Math.max(y, floorAt(q[0], q[1])) + .7, q[1]) < .4
/** Its floor at a place, whatever lies above; -Infinity beside it. */
function floor(x: number, z: number) { if (!here(x, z) || q[0] < 206 || q[0] > 319) return -Infinity; let f = floorAt(q[0], q[1]); if (q[0] < 212 || q[0] > 310) f = Math.min(f, heightAt(x, z) + .04) /* the sill runs out into the ground */; return air(q[0], f + .5, q[1]) < .25 ? f : -Infinity }
let group: THREE.Group | null = null, things: ((dt: number) => void) | null = null
/** said once each, on the way */
const WORDS: [string, number, number, string][] = [['tw-in', 212, 224, 'There is a draught in here, and it is going somewhere. The petals seem to know.'], ['tw-salt', 272, 292, 'It smells of salt, and of something frying a long way off.']]
export const throughSystems: System[] = [{
  name: 'the way through',
  async setup(ctx: Ctx) {
    if (!wideReady()) return; const W = ctx.spaces.world, ground = W.groundAt, clamp = W.clamp, shut = W.shut
    W.groundAt = (x, z, y = Infinity) => { const f = floor(x, z); if (f === -Infinity) { const g = ground.call(W, x, z, y); if (g > y + .6 && here(x, z) && q[0] > 209 && q[0] < 317) { const a = along(q[0]); if (Math.abs(q[1] - a[0]) < a[2] + 4 && y > a[1] - 1 && y < a[1] + 16) return a[1] } /* within the stone beside it: nobody, and no lens, is lifted on to the mountain */ return g } const top = heightAt(x, z); if (q[0] < 219.5 || q[0] > 304.5 || top - f < 1.6 || y + .6 < top) { const g = ground.call(W, x, z, y); return q[0] < 219.5 || q[0] > 304.5 || g > y + .6 || g >= top - .01 ? f : Math.max(f, g) } return ground.call(W, x, z, y) }
    // held by the stone that is drawn, at the height of shins, belly and ears
    const push = (p: THREE.Vector3) => { let [u, v] = uv(p.x, p.z), moved = false; const e = .08, R = .34; for (let n = 0; n < 6; n++) { let worst = 0, gu = 0, gv = 0; for (const h of [.42, .75, 1.05]) { const y = p.y + h, d = R - solid(u, y, v); if (d <= worst) continue; const a = solid(u + e, y, v) - solid(u - e, y, v), b = solid(u, y, v + e) - solid(u, y, v - e), l = Math.hypot(a, b); if (l < 1e-3) continue; worst = d; gu = a / l; gv = b / l } if (worst < .004) break; const s = Math.min(worst, .22); u += gu * s; v += gv * s; moved = true } if (moved) { const [x, z] = xz(u, v); p.x = x; p.z = z } }
    W.clamp = p => { if (within(p.x, p.y, p.z)) push(p); else { clamp.call(W, p); if (here(p.x, p.z) && q[0] < 222 && slabs(q[0], p.y + .7, q[1]) < .4) push(p) } }
    W.shut = (x, y, z) => !within(x, y, z) && !!shut?.call(W, x, y, z)
    /** the hero is in it or just before one of its mouths, not on the mountain */ const below = () => { const P = ctx.player.position; return here(P.x, P.z) && P.y < along(q[0])[1] + 6 && (q[0] < 222 || q[0] > 303 || within(P.x, P.y, P.z)) }
    W.stone = (x, y, z) => { if (!here(x, z)) return false; const f = floorAt(q[0], q[1]); return y > f - 3 && y < f + 20 && below() && (here(x, z), solid(q[0], y, q[1]) < .24) }
    W.open = p => { if (!below() || !here(p.x, p.z) || q[0] < 209 || q[0] > 316 || p.y > floorAt(q[0], q[1]) + 15) return; let [u, v] = uv(p.x, p.z), y = p.y; const e = .1; for (let n = 0; n < 8; n++) { const d = .30 - solid(u, y, v); if (d < .004) break; const a = solid(u + e, y, v) - solid(u - e, y, v), b = solid(u, y + e, v) - solid(u, y - e, v), c = solid(u, y, v + e) - solid(u, y, v - e), l = Math.hypot(a, b, c) || 1, s = Math.min(d, .5); u += a / l * s; y += b / l * s; v += c / l * s } const [x, z] = xz(u, v); p.set(x, y, z) }
    const pipe = new MessageChannel(), wait: (() => void)[] = []; pipe.port1.onmessage = () => wait.shift()?.()
    group = new THREE.Group(); group.name = 'the way through'; W.scene.add(group); await buildRock(ctx, group, () => new Promise<void>(r => { wait.push(r); pipe.port2.postMessage(0) })); pipe.port1.close()
    for (let u = 208.5; u < 222; u += 1) { const [x, z] = xz(u, .13 * 2); clearGround(x, z, u < 210 ? 1.2 : 1.7); removeShrubs(x, z, 3) } for (let u = 208; u < 218; u += 1) for (let v = -11; v < 11; v += 1) if (slabs(u, heightAt(...xz(u, v)) + .15, v) < .1) { const [x, z] = xz(u, v); clearGround(x, z, .8); removeShrubs(x, z, 1.2) } for (const u of [198, 201, 204, 207]) { const [x, z] = xz(u, 0); removeShrubs(x, z, 2.2) }
    for (let u = 304; u < 346; u += 2) { const [x, z] = xz(u, 6 - Math.max(0, u - 316) * .12); if (u < 321) clearGround(x, z, u > 314 ? 1.6 : 2.6); removeShrubs(x, z, u < 330 ? 4.5 : 3) }
    things = hall(ctx)
    const go = (u: number, back = false) => (c: Ctx) => { const a = along(u), [x, z] = xz(u, u < 208 ? 0 : a[0]); c.player.teleport(x, z, YAW + (back ? Math.PI : 0), u > 208 && u < 315 ? floorAt(u, a[0]) + .2 : undefined) }
    dev({ group: 'Travel', label: 'The way through', find: 'cave cleft tunnel mountain ring saltings passage', state: () => `${Math.round(stats.tris / 1000)}k triangles, ${Math.round(stats.ms)} ms`, actions: { 'In front': go(200), Hall: go(246), 'Before the sea': go(296), 'Sea side': go(326, true) } })
    ;(globalThis as any).__way = { way, stats, solid, air, along, floorAt, uv, xz, YAW, within, go: (u: number, back = false) => go(u, back)(ctx), group }
  },
  update(ctx, dt) {
    if (!group) return; const P = ctx.player.position, e = ctx.cam.camera.position; way.inside = ctx.space.id === 'world' && within(P.x, P.y, P.z); way.u = way.inside ? uv(P.x, P.z)[0] : 0
    things?.(dt); if (way.inside) for (const [k, a, b, t] of WORDS) if (way.u > a && way.u < b && !found.has(k)) { found.add(k); ctx.ui.toast(t, { kind: 'info' }) }
    const [u, v] = uv(e.x, e.z), in_ = within(e.x, e.y, e.z) || way.inside
    for (const m of group.children) { const t = m.userData.u; if (t === undefined) continue; const far = Math.hypot(Math.max(0, t - u, u - t - 8), v); m.visible = in_ ? far < 60 : t < 245 ? Math.hypot(210 - u, v) < 190 && u < 240 : t > 275 ? Math.hypot(310 - u, v - 6) < 260 && u > 285 : false }
  },
}]
