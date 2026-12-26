/** Nobody can miss the beginning: within two minutes Dorrit finds you, wherever you have got to, and says what is wrong and what to do first. After that, whoever you talk to points you at the story for as long as you are following none of it. */
import type { Ctx } from '../core/types.ts'
import { leads } from '../core/leads.ts'
import { valley, type Work } from '../core/valley.ts'
import { waterAt } from '../world/layout.ts'
import { bubble } from './bubble.ts'
import { body, needed, release, send, willing, type Body } from './folk.ts'
import { CALL, WAIT, HAIL, MATTER, OWN, POINT } from './people/hail.ts'
import { did, person, S, searching, warm } from './state.ts'
import { LEFT, easy, arrivals, pointers, registerMet, speak, talking } from './talk.ts'
import { enough, hear, spoke } from './works.ts'

let c: Ctx, t = 0, out: Body | null = null, since = 0, slow = 0, knocked = false, called = 0, rest = 0, waits = false
/** Tests and tools play for hours without wanting to be spoken to. */
export const hail = { on: !/[?&]test\b/.test(location.search), converse: (_c: Ctx, _b: Body): Promise<void> => Promise.resolve() }
const WORKS: Work[] = ['footbridge', 'wheel', 'fountain', 'mill', 'bell', 'lamps', 'lost']
/** You know of nothing that is broken, and nobody has told you: also true of a game begun long ago. */
const lost = () => !S.did.includes('hail') && !WORKS.some(w => valley.has(w) || S.known.includes(w)) && unheard()
const unheard = () => { const f = leads.get('footbridge'); return !f || f.state === 'hidden' || f.unread }
const free = () => !c.ui.openPanel && !talking() && !c.input.locked
const dry = (x: number, z: number) => { const w = waterAt(x, z), g = c.spaces.world.groundAt(x, z); return Math.abs(g - c.player.position.y) < 5 && !(w !== null && w > g) }
/** Somewhere behind you, on dry land, `r` away. */
function behind(r: number) { const p = c.player.position, e = c.cam.camera.position, a0 = Math.atan2(e.x - p.x, e.z - p.z); for (const k of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, 3.1]) { const x = p.x + Math.sin(a0 + k) * r, z = p.z + Math.cos(a0 + k) * r; if (dry(x, z)) return { x, z } } return null }
const beside = (b: Body) => { const p = c.player.position, d = Math.hypot(b.pos.x - p.x, b.pos.z - p.z) || 1; return { x: p.x + (b.pos.x - p.x) / d * 1.5, z: p.z + (b.pos.z - p.z) / d * 1.5, yaw: 0 } }
const put = (b: Body, q: { x: number; z: number }) => { b.pos.set(q.x, c.spaces.world.groundAt(q.x, q.z), q.z); b.inside = false; b.seated = 0 }

export function setupHail(ctx: Ctx) {
  c = ctx
  arrivals.push(b => b === out && lost() ? easy(() => tell(b).catch(e => { if (e === LEFT) { done(); rest = 120 } /* not now: she comes again */ throw e })) : null)
  pointers.push(b => point(b))
}
async function tell(b: Body) {
  const p = person('dorrit'), H = HAIL(p.met), a = H.ask[await speak(c, b, H.open, H.ask.map(q => q[0]))]; warm('dorrit', (a[2] ?? 0) + 3); if (!p.met) { p.met = true; p.metDay = Math.floor(c.clock.day); registerMet() }
  const e = H.ask2[await speak(c, b, [...a[1], ...H.middle], H.ask2.map(q => q[0]))]; warm('dorrit', e[2] ?? 0); await speak(c, b, e[1], ['I will have a look.'])
  did('hail'); did('w-fb-d1'); hear.known('footbridge'); leads.propose('footbridge', true); p.flags = [...p.flags.filter(f => !/^w\d/.test(f)), 'w' + Math.floor(c.clock.day)]; done(); c.save.write()
}
/** Only at the very beginning does she start to talk by herself. Later she stands by you, waves, and it is your key that begins it: no talk takes the controls from somebody who pressed nothing. */
const early = () => c.clock.day === 1 && c.clock.hour < 14
function done() { if (!out) return; const b = out; out = null; if (waits) { waits = false; b.it.priority = 1; rest = Math.max(rest, 90) } b.pace = undefined; willing.delete(b); release(c, b) }
/** One line about whose trouble is waiting, for somebody who is following nothing of the story. It starts there and then. */
function point(b: Body): (() => string) | null {
  if (searching()) return null; const n = leads.now, busy = n && n.main && n.id !== 'workbox' && !n.unread; if (busy) return null
  const open = leads.list().filter(l => l.main && MATTER[l.id]), l = open.find(q => q.state === 'open') ?? open.find(q => q.state === 'new') ?? null, id = l?.id ?? (valley.has('footbridge') ? null : 'footbridge'); if (!id) return null
  if (n && !n.main && l && !l.unread) return null // you chose something else, knowing of this
  const m = MATTER[id]; if (enough(id as Work, b.v.id)) return null; return () => { spoke(id as Work, b.v.id); if (WORKS.includes(id as Work)) hear.known(id as Work); else leads.read(id); leads.propose(id, true); return m.id === b.v.id ? String(OWN[id]) : String(POINT[b.v.id](m.who, m.what)) }
}
export function hailTick(dt: number) {
  if (!hail.on) return; if ((slow += dt) < 0.25) return; const d = slow; slow = 0
  if (lost()) needed.add('dorrit'); else needed.delete('dorrit')
  if (!lost() || searching()) { if (out && out.busy !== 'talk') done(); return }
  const p = c.player, b = body('dorrit'); if (p.carried) { if (out && out.busy !== 'talk') { rest = 8; done() } return } // riding off in something: nobody runs after a wagon
  if (!out) {
    if (rest > 0) { rest -= d; return } if (free()) t += d
    if (c.space.id !== 'world') { if (t > 45 && !knocked && free()) { knocked = true; c.audio.play('step-wood', { pitch: 0.7 }); c.ui.toast('Somebody is knocking at your door, very fast.') } return }
    if (t < 40 || !free() || !/idle|walk|run|sit|action/.test(p.state) || c.clock.hour < 6 && c.clock.hour > 0.5 || b.busy) return
    const q = Math.hypot(b.pos.x - p.position.x, b.pos.z - p.position.z) < 26 && !b.inside ? b.pos : behind(knocked ? 7 : 24); if (!q) return
    out = b; b.busy = 'shop'; b.pace = 1.7; put(b, q); send(b, beside(b)); since = 0; called = 0; willing.add(b); return
  }
  if (b.busy === 'talk') return; since += d
  if (c.space.id !== 'world' || since > 75) { knocked = c.space.id !== 'world'; rest = knocked ? 0 : 25; done(); return }
  const D = Math.hypot(b.pos.x - p.position.x, b.pos.z - p.position.z), to = beside(b)
  if (D < 21 && called < 2 && since > called * 6) bubble(c, 'dorrit', () => b.pos.clone().setY(b.pos.y + (b.rig?.height ?? 1) + 0.05), CALL[called++], 4)
  if (D < 2.6 && b.rig && free() && /idle|walk|run|sit/.test(p.state)) {
    if (early()) { void hail.converse(c, b); return }
    if (!waits) { waits = true; b.it.priority = 3; void b.rig.act('wave'); bubble(c, 'dorrit', () => b.pos.clone().setY(b.pos.y + (b.rig?.height ?? 1) + 0.05), WAIT, 5) }
  }
  if (since > 22 && D > 16 || b.there && D > 5 && since > 8) { const q = behind(11); if (q) { put(b, q); since = Math.max(since, 23) } }
  if (Math.hypot(b.dest.x - p.position.x, b.dest.z - p.position.z) > 3 || b.there) send(b, to)
}
export const hailTest = { point, state: () => ({ out: !!out, waits, t, since, lost: lost() }), hail }
