/** Nobody is ever held: who pushes for a while, is blocked nearly all round and gets nowhere, comes out where they last walked freely, in the dark of a short fade. A corner or a dead end does not count: there one can still walk away. */
import type { Ctx, System } from '../core/types.ts'
import { heading } from './moves.ts'

const WIDE = 2.6, PUSH = 0.8, MOVED = 1.7, KEEP = 24
type Crumb = { x: number; y: number; z: number; yaw: number; space: string }
let crumbs: Crumb[] = [], ax = 0, az = 0, space = '', tried = 0, dir = -1, since = 0, sx = 0, sz = 0, /** where one was up to 0.4 s ago */ lx = 0, lz = 0, nx = 0, nz = 0, lt = 0, busy = false
/** the eight ways, those found blocked */
const shut = new Set<number>()
/** how often it was needed since the page was opened, for tests */
export const rescue = { n: 0 }
const anchor = (x: number, z: number) => { ax = x; az = z; tried = 0; shut.clear() }

/** the most ways side by side that were not found blocked: three together are a way out nobody has tried yet */
const gap = () => { let most = 0, run = 0; for (let i = 0; i < 16; i++) most = Math.max(most, run = shut.has(i % 8) ? 0 : run + 1); return most }
async function out(ctx: Ctx) {
  const p = ctx.player.position, good = (c: Crumb) => c.space === space && Math.hypot(c.x - p.x, c.z - p.z) > 5 && Math.abs(c.y - ctx.space.groundAt(c.x, c.z)) < 1; let i = crumbs.length - 1; while (i >= 0 && !good(crumbs[i])) i--; if (i < 0) { anchor(p.x, p.z); return }
  const c = crumbs[i]; crumbs.length = i + 1 /* later ones may lie in the trap */; busy = true; rescue.n++
  const un = ctx.input.lock('rescue'), fade = document.getElementById('fade'), test = new URLSearchParams(location.search).has('test'); fade?.classList.add('on'); if (!test) await new Promise(r => setTimeout(r, 420))
  if (ctx.space.id === c.space && !ctx.player.carried) { ctx.player.teleport(c.x, c.z, c.yaw); ctx.ui.toast('That was a tight spot. You squeeze out the way you came in.', { kind: 'info' }) }
  anchor(c.x, c.z); fade?.classList.remove('on'); un(); busy = false
}

export const rescueSystem: System = {
  name: 'rescue', update(ctx, dt) {
    const P = ctx.player, p = P.position, on = ctx.space.id === 'world' /* no nook of the house holds anybody: tools/pockets.mjs */ && !busy && !ctx.input.locked && !ctx.ui.openPanel && !P.carried && P.state !== 'sit' && P.state !== 'glide'
    if (space !== ctx.space.id) { space = ctx.space.id; anchor(p.x, p.z) } if (!on) { dir = -1; return }
    if (Math.hypot(p.x - ax, p.z - az) > WIDE) { anchor(p.x, p.z); if (P.state === 'walk' || P.state === 'run') { crumbs.push({ x: p.x, y: p.y, z: p.z, yaw: P.yaw, space }); if (crumbs.length > KEEP) crumbs.shift() } }
    const w = heading; if (w.mag < 0.4) { dir = -1; return }
    const d = ((Math.round(Math.atan2(w.x, w.z) / (Math.PI / 4)) % 8) + 8) % 8; tried += dt
    if (d !== dir) { dir = d; since = 0; sx = p.x; sz = p.z } else { if (ctx.time - lt > 0.2) { lt = ctx.time; lx = nx; lz = nz; nx = p.x; nz = p.z } if ((since += dt) > PUSH) { if (Math.hypot(p.x - sx, p.z - sz) < MOVED && Math.hypot(p.x - lx, p.z - lz) < 0.12 /* not only slow: at a stop */) shut.add(d); else shut.delete(d); since = 0; sx = p.x; sz = p.z } }
    if (shut.size >= 6 && tried > 6 || shut.size === 5 && tried > 12 && gap() < 3) void out(ctx)
  },
}
