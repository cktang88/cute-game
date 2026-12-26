import * as THREE from 'three'
import { learnDesign } from './jewelry/eye.ts'
import type { Collider, CritterRig, Ctx, DialogueLine } from '../core/types.ts'
import { lazyIcon } from '../ui/journal.ts'
import { uiIcon } from '../ui/icons.ts'
import { errands, registerPerson } from '../ui/registry.ts'
import { homeName } from '../house/homes.ts'
import { style as homeStyle } from '../house/styles.ts'
import { bodies, body, face, freed, release, type Body } from './folk.ts'
import { applies, fill, IDLE, weight, type Idle } from './people/idle.ts'
import type { Say, Step, Talk } from './people/types.ts'
import { DETAIL_INFO, FORM_INFO, decode, encode, type Detail, type Form } from './jewelry/spec.ts'
import { h, now, person, S, searching, thursday, warm } from './state.ts'
import { base, score, seen } from './taste.ts'
import { PEOPLE } from './people/index.ts'
import { gone } from './collection.ts'
import { bubble, hush } from './bubble.ts'
import { barred, survey } from './sight.ts'

type Mood = Parameters<CritterRig['mood']>[0]
let on: { b: Body; lines?: number; near?: boolean; until: number; line?: number; t0?: number; shy?: boolean; /** where you stand until it is over */ x?: number; z?: number; /** it may be broken off here */ free?: boolean; /** you are in the way of the picture */ hide?: boolean } | null = null; const eye = new THREE.Vector3(), to = new THREE.Vector3(), mine = new THREE.Vector3(), theirs = new THREE.Vector3()
export const talking = () => !!on
/** Things a particular villager can also do for you: open the cart, buy from you, hand over a letter. */
export const services: Record<string, { label: string; run(ctx: Ctx): void }> = {}
export const specials: ((ctx: Ctx, b: Body) => (() => Promise<void>) | null)[] = []

/** the face each of them wears when nothing in particular is the matter */
const REST: Record<string, Mood> = { nettle: 'smug', sable: 'smug', fennimore: 'smug', dorrit: 'happy', tilly: 'happy', marlow: 'sleepy', barnaby: 'sleepy' }
/** Weight goes from foot to foot; they lean in for the good part, and back when it is their own business. */
let leanZ = 0, leanX = 0, leaned: Body | null = null
function sway(ctx: Ctx, dt: number) {
  const b = on?.b ?? leaned; if (!b?.rig) { leaned = null; leanX = leanZ = 0; return }
  const T = on ? ctx.time - (on.t0 ?? 0) : 9, i = on?.line ?? 0, live = !!on && !b.seated, k = 1 - Math.exp(-dt * 4)
  leanZ += ((live ? (i % 2 ? -1 : 1) * 0.055 : 0) - leanZ) * k; leanX += ((live ? on!.shy ? -0.05 : T < 2.2 ? 0.085 : 0.035 : 0) - leanX) * k
  b.rig.root.rotation.z = leanZ; b.rig.root.rotation.x = leanX; leaned = b
  if (!on && Math.abs(leanZ) + Math.abs(leanX) < 0.002) { b.rig.root.rotation.x = b.rig.root.rotation.z = 0; leaned = null; leanX = leanZ = 0 }
}

/** Esc, wherever a talk may be broken off: nothing after it is said or marked as said, so it can all be asked again. The box answers -1 (ui). */
export const LEFT = Symbol('left')
/** A special or an arrival in which nothing changes hands before its last word: it may be left too, and what it had marked as said is put back. */
export const easy = <F extends () => Promise<void>>(f: F): F => { light.add(f); return f }
const light = new WeakSet<() => Promise<void>>()
const marks = (id: string) => { const did = [...S.did], tale = JSON.stringify(S.tale), who = JSON.stringify(person(id)); return () => { S.did = did; S.tale = JSON.parse(tale); const p = person(id) as unknown as Record<string, unknown>; for (const k of Object.keys(p)) delete p[k]; Object.assign(p, JSON.parse(who)) } }
/** The neighbours call your house what it is now. (Letters and envelopes from before keep the name that is written on them.) */
export const athome = (l: string) => l.replace(/Bramble House/g, homeName(homeStyle.id).replace(/^The /, 'the ')).replace(/(^|[.?!] )the (?=[A-Z])/g, '$1The ')
export async function speak(ctx: Ctx, b: Body, lines: Say[], choices?: string[], n0 = 0) {
  let r = 0
  for (let i = 0; i < lines.length; i++) {
    const m = /^(\w+)\|/.exec(lines[i]), text = athome(m ? lines[i].slice(m[0].length) : lines[i]), mood = (m?.[1] ?? 'neutral') as Mood, face = mood === 'neutral' && !/^(No|Not)\b/.test(text) ? REST[b.v.id] ?? mood : mood
    b.rig?.mood(face); b.rig?.talk(true); if (on) { on.lines = (on.lines ?? 0) + 1; if (on.lines === 2 || on.lines === 1 && ctx.cam.camera.aspect < 1) close(ctx, b); on.until = ctx.time + text.length * 0.032 + 0.2; on.line = i + n0; on.t0 = ctx.time; on.shy = /^\.\.\.|^\(|\bI had\b|\bused to\b/.test(text) || mood === 'sad' }
    if (!b.seated && i && i % 2 && text.length > 34 && mood !== 'sad') void b.rig?.act('place') // hands, for emphasis
    const l: DialogueLine = { who: b.v.name, text, mood }; r = await ctx.ui.dialogue([l], i === lines.length - 1 ? choices : undefined, on?.free ? { leave: true } : undefined); if (r < 0) { if (on?.free) throw LEFT; r = 0 }
  }
  return r
}
/** Whether a point is in, or nearly in, something solid close to the player. */
function solids(ctx: Ctx, p: THREE.Vector3) {
  const cs: Collider[] = []; for (const c of ctx.space.colliders) if (Math.abs(c.x - p.x) < 9 && Math.abs(c.z - p.z) < 9) cs.push(c)
  return (x: number, z: number, y: number) => cs.some(c => { if (y > (c.y1 ?? 99) || y < (c.y0 ?? -99)) return false; if (c.kind === 'circle') return Math.hypot(x - c.x, z - c.z) < c.r + 0.25; const q = Math.cos(c.yaw ?? 0), s = Math.sin(c.yaw ?? 0), X = x - c.x, Z = z - c.z; return Math.abs(X * q - Z * s) < c.hx + 0.25 && Math.abs(X * s + Z * q) < c.hz + 0.25 })
}
const skull = new THREE.Vector3(), sz = new THREE.Vector3()
/** Their face, a quarter of a wide screen or half of a tall one, clear of the text below, with you out of the picture where there is room. */
function close(ctx: Ctx, b: Body) {
  const hb = b.rig?.root.getObjectByName('head'); if (!hb || !on) return; hb.updateWorldMatrix(true, false); hb.getWorldPosition(skull); const k = hb.getWorldScale(sz).x, w = 0.62 * k; skull.y += 0.26 * k
  const p = ctx.player.position, asp = ctx.cam.camera.aspect, frac = Math.min(0.45, 0.5 * asp), hit = solids(ctx, p), dx = p.x - skull.x, dz = p.z - skull.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, was = mine.copy(eye); let best = 1e9
  for (const s of [1, -1]) for (const a of [0.25, 0.55, 0.7, 0.85, 1, 1.15, 1.35]) for (const n of [1, 0.8, 0.62]) {
    const D = w / (2 * Math.tan(0.297) * frac) * n, t = w / (2 * D * frac), c = Math.cos(a), q = Math.sin(a) * s, vx = ux * c - uz * q, vz = uz * c + ux * q, x = skull.x + vx * D, z = skull.z + vz * D, y = Math.max(ctx.space.groundAt(x, z, p.y + 1) + 0.42, skull.y + 0.07 * k), cx = vz * w * 0.38, cz = -vx * w * 0.38
    let bad = Math.abs(a - 0.5) * 0.8 + (1 - n) * 2 + (hit(x, z, y) ? 8 : 0) + Math.hypot(was.x - x, was.z - z) * 0.12; for (let i = 0; i <= 5; i++) { const g = i / 5 * 0.85; if (hit(x + (skull.x - x) * g, z + (skull.z - z) * g, y)) bad += 2 }
    for (let i = -1; i <= 1; i++) if (bad < best && barred(x, y, z, skull.x + cx * i, skull.y - 0.05 * k, skull.z + cz * i)) bad += i ? 2.5 : 4; if (bad < best && barred(x, y, z, skull.x, skull.y - 0.2 * k, skull.z)) bad += 2.5; for (const i of [-1.25, 1.25]) if (bad < best && barred(x, y, z, skull.x + cx * i, skull.y - 0.12 * k, skull.z + cz * i)) bad += 1
    const rx = vz, rz = -vx, side = Math.sign((p.x - skull.x) * rx + (p.z - skull.z) * rz) || 1, X0 = side * 0.1 * t * asp // your side of the picture is the far side of their face
    for (const o of [null, ...bodies]) { if (o === b || o?.inside) continue; const P = o ? o.pos : p, ex = P.x - x, ez = P.z - z, dep = -(ex * vx + ez * vz); if (dep < 0.15 || o && dep > D + 1) continue; const lat = (ex * rx + ez * rz) / dep, rad = 0.42 * (o ? 1 : ctx.player.look.size) / dep, edge = t * asp; bad += Math.max(0, Math.min(1, (edge - Math.abs(lat) + rad) / edge)) * 4 }
    if (bad < best) { best = bad; eye.set(x, y, z); to.set(skull.x - rx * X0 * D, skull.y - (asp < 1 ? 0.5 : 0.34) * t * D, skull.z - rz * X0 * D); fv = 2 * Math.atan(t) * 180 / Math.PI }
  }
  { const ex = p.x - eye.x, ez = p.z - eye.z, vx = skull.x - eye.x, vz = skull.z - eye.z, l = Math.hypot(vx, vz) || 1, dep = (ex * vx + ez * vz) / l, lat = Math.abs(ex * vz - ez * vx) / l; on.hide = dep > -0.35 && lat < 0.5 * ctx.player.look.size + Math.max(0, dep) * Math.tan(fv * Math.PI / 360) * asp } /* no clear side, as on a gallery: then you are not drawn, rather than half of your face */
  on.near = true; ctx.cam.focus({ position: eye, target: to, fov: fv })
}
let fv = 34
/** A two-shot from whichever side is clear, a little over the player's shoulder. */
/** How much of the picture from here is only you: 0 none to speak of, 1 your cheek against the glass, or the back of your head in front of their face. */
function block(ctx: Ctx, x: number, z: number) {
  const s = ctx.player.look.size, ax = mine.x - x, az = mine.z - z, bx = theirs.x - x, bz = theirs.z - z, l = Math.hypot(bx, bz) || 1, dep = (ax * bx + az * bz) / l, lat = Math.abs(ax * bz - az * bx) / l, near = Math.max(0, Math.min(1, (1.35 * s - Math.hypot(ax, az)) / (0.6 * s)))
  return Math.max(near, dep > 0 && dep < l ? Math.max(0, Math.min(1, (0.75 * s - lat) / (0.4 * s))) : 0)
}
function frame(ctx: Ctx, b: Body) {
  const p = ctx.player.position; mine.set(p.x, p.y + 0.8 * ctx.player.look.size, p.z); theirs.copy(b.pos); theirs.y += (b.rig?.height ?? 1) * 0.72 + (b.seated > 0.1 ? 0.35 : 0)
  const dx = theirs.x - mine.x, dz = theirs.z - mine.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L; let best = -1e9
  const hit = solids(ctx, p); survey(ctx, theirs, 3.4, [ctx.player.object, ...bodies.flatMap(q => q.rig ? [q.rig.root] : [])])
  for (const s of [1, -1]) for (const a of [0.92, 0.7, 1.15, 0.5, 1.5]) for (const near of [1, 0.75, 0.55]) {
    const D = (1.95 + L * 0.42 + Math.max(0, (b.rig?.height ?? 1) - 1.1) * 1.4) * near, x = mine.x + ux * L * 0.5 + (-uz * s * Math.sin(a) - ux * Math.cos(a)) * D, z = mine.z + uz * L * 0.5 + (ux * s * Math.sin(a) - uz * Math.cos(a)) * D, y = Math.max(ctx.space.groundAt(x, z, p.y + 1) + 0.5, Math.max(mine.y, theirs.y) + 0.22)
    let bad = Math.abs(a - 0.92) * 0.6 + (1 - near) * 3 + (hit(x, z, y) ? 6 : 0); for (let k = 0; k <= 5; k++) { const t = k / 5 * 0.85; if (hit(x + (theirs.x - x) * t, z + (theirs.z - z) * t, y)) bad += 2 }
    bad += block(ctx, x, z) * 5
    if (-bad > best && barred(x, y, z, theirs.x, theirs.y, theirs.z)) bad += 4; if (-bad > best && barred(x, y, z, theirs.x, theirs.y - 0.25, theirs.z)) bad += 1.5; if (-bad > best && barred(x, y, z, mine.x, mine.y, mine.z)) bad += 1
    for (const o of bodies) if (o !== b && !o.inside) for (const e of [theirs, mine]) { const ux2 = e.x - x, uz2 = e.z - z, t = Math.max(0, Math.min(1, ((o.pos.x - x) * ux2 + (o.pos.z - z) * uz2) / (ux2 * ux2 + uz2 * uz2))); if (Math.hypot(o.pos.x - x - ux2 * t, o.pos.z - z - uz2 * t) < 0.75) bad += 1.5 } const now = ctx.cam.camera.position; bad += Math.hypot(now.x - x, now.z - z) * 0.03
    if (-bad > best) { best = -bad; eye.set(x, y, z) }
  }
  on!.hide = block(ctx, eye.x, eye.z) > 0.55
  to.copy(theirs).lerp(mine, on!.hide ? 0 : 0.29); to.y = theirs.y * 0.72 + mine.y * 0.28 - 0.12; ctx.cam.focus({ position: eye, target: to, fov: 33 })
}
/** Hands the view back on the side it was talking from, so the other head is never between you and the lens. */
function settle(ctx: Ctx) { veil(ctx, false); const p = ctx.player.position, y = Math.atan2(eye.x - p.x, eye.z - p.z), c = ctx.cam; c.yaw += Math.atan2(Math.sin(y - c.yaw), Math.cos(y - c.yaw)); c.focus(null) }
/** Something new to say, or null. Nothing is ever told twice: one step of a story, or two other things, is a day's worth, and nothing personal comes out on the day you meet. */
function choose(ctx: Ctx, b: Body): Talk | null {
  const v = b.v, p = person(v.id), D = Math.floor(ctx.clock.day), w = seen(ctx, v, b.stop?.at ?? ''), ok = (t: Talk) => !t.if || t.if(w), told = p.day === D ? p.told ?? 0 : 0; if (told >= 2) return null
  const st = v.story[p.story]; if (st && !told && D > (p.metDay ?? 0) && p.f >= st.need && D - p.storyDay >= Math.max(1, st.days ?? 0) && ok(st)) return st
  const fresh = v.talks.filter(t => !p.seen.includes(t.id) && ok(t)); return fresh.length ? fresh.reduce((a, t) => (t.hot ?? 0) > (a.hot ?? 0) ? t : a) : null
}
/** Says all of a talk but its last line, which is handed back so that whatever you can answer goes under it. */
async function run(ctx: Ctx, b: Body, t: Talk): Promise<Last> {
  const p = person(b.v.id), w = seen(ctx, b.v, b.stop?.at ?? ''), say = typeof t.say === 'function' ? t.say(w) : t.say, D = Math.floor(ctx.clock.day), step = b.v.story.includes(t as Step), ask = typeof t.ask === 'function' ? t.ask(w) : t.ask
  let rest = say; if (ask) { const a = ask[await speak(ctx, b, say, ask.map(a => a[0]))]; rest = a[1]; warm(b.v.id, a[2] ?? 1); if (a[3] && !p.flags.includes(a[3])) p.flags.push(a[3]) }
  await speak(ctx, b, rest.slice(0, -1))
  warm(b.v.id, 1); if (step) { p.story++; p.storyDay = D } else p.seen.push(t.id); if (t.gives) S.due = t.gives; p.told = step ? 2 : (p.day === D ? p.told ?? 0 : 0) + 1; p.day = D
  return { line: rest[rest.length - 1], n: rest.length - 1, gives: t.gives }
}
export interface Last { line: Say; n: number; gives?: Step['gives'] }
export const talkTest = { run }
/** A plain piece that shows a form or a pattern, for its picture. */
export const sample = (form: Form = 'pendant', detail: Detail = 'plain') => encode({ form, metal: 'silver', stones: ['moonstone'], detail, quality: 1 })
function learnt(ctx: Ctx, what: Form | Detail, title: string, msg: string, icon: string) { S.untried.push(what); ctx.ui.toast(msg, { kind: 'good', title, icon }) }
export function reward(ctx: Ctx, b: Body | null, g?: Step['gives']) {
  if (!g) return; S.due = undefined; const at = b?.pos.clone().setY(b.pos.y + 0.8)
  if (g.item && ctx.items.has(g.item)) ctx.inventory.add(g.item, 1, at)
  if (g.petals) { ctx.inventory.petals += g.petals; ctx.audio.play('coin') }
  if (g.form && !S.forms.includes(g.form)) { S.forms.push(g.form); learnt(ctx, g.form, FORM_INFO[g.form].label, 'You can make one now, at home or at the bench by the stall.', sample(g.form)) }
  if (g.detail && !S.details.includes(g.detail)) { S.details.push(g.detail); learnt(ctx, g.detail, DETAIL_INFO[g.detail].label, 'A new pattern, for the bench at home or the one by the stall.', sample(undefined, g.detail)) }
  if (g.design) learnDesign(ctx, g.design)
}
/** After a loading: what was promised when the page closed, and the forms and patterns of parts of the story that were heard before promises were kept. */
export function makeGood(ctx: Ctx) {
  const g = S.due; if (g) reward(ctx, null, g)
  for (const v of PEOPLE) for (const s of v.story.slice(0, S.people[v.id]?.story ?? 0)) { const { form, detail } = s.gives ?? {}; if (form && !S.forms.includes(form) || detail && !S.details.includes(detail)) reward(ctx, null, { form, detail }) }
}
/** Something new to say that is not a scene: said first, and the usual replies follow it. */
/** Something you can hold out to somebody, or ask for: always offered below, never the ready answer. */
export const shows: ((ctx: Ctx, b: Body) => [string, () => Promise<Last | null>] | null)[] = []
export const news: ((ctx: Ctx, b: Body) => (() => Promise<Last>) | null)[] = []
/** Somebody who has come to find you, and has it all ready to say. */
export const arrivals: ((b: Body) => (() => Promise<void>) | null)[] = []
/** A place to stand and talk: level, dry, clear of everything solid, and at a comfortable distance. Where you are, if that will do; else the nearest that does. Terraces are steep enough to slide down in the middle of a sentence. */
function standing(ctx: Ctx, b: Body): { x: number; z: number } | null {
  const p = ctx.player.position, sp = ctx.space, hit = solids(ctx, b.pos), gap = 0.95 + 0.3 * b.rig!.height, Y = b.pos.y, d0 = Math.hypot(p.x - b.pos.x, p.z - b.pos.z) || 1, a0 = Math.atan2(p.x - b.pos.x, p.z - b.pos.z)
  const flaw = (x: number, z: number) => { const g = sp.groundAt(x, z, Y + 1), e = 0.3, gx = (sp.groundAt(x + e, z, Y + 1) - sp.groundAt(x - e, z, Y + 1)) / (2 * e), gz = (sp.groundAt(x, z + e, Y + 1) - sp.groundAt(x, z - e, Y + 1)) / (2 * e), steep = Math.hypot(gx, gz), step = Math.abs(g - Y); let n = Math.max(0, steep - 0.45) * 6 + Math.max(0, step - 0.35) * 6 + (hit(x, z, g + 0.3) ? 9 : 0) + (sp.waterAt(x, z) - g > 0.15 ? 9 : 0); for (const o of bodies) if (o !== b && !o.inside && Math.hypot(o.pos.x - x, o.pos.z - z) < 0.75) n += 4; return n }
  if (d0 > gap - 0.1 && d0 < gap + 1.1 && Math.abs(p.y - Y) < 1 && Math.abs(p.y - sp.groundAt(p.x, p.z, p.y + 0.5)) < 0.1 && flaw(p.x, p.z) < 0.2) return null
  let best = 1e9, at = { x: p.x, z: p.z }; for (const r of [gap, gap + 0.3, gap + 0.6]) for (let i = 0; i < 24; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.2618, x = b.pos.x + Math.sin(a) * r, z = b.pos.z + Math.cos(a) * r, n = flaw(x, z) + Math.ceil(i / 2) * 0.12 + (r - gap) * 0.5; if (n < best) { best = n; at = { x, z } } }
  return at
}
function settleIn(ctx: Ctx, b: Body) { const q = standing(ctx, b), p = ctx.player; if (q) { p.teleport(q.x, q.z, p.yaw); if (p.position.y > b.pos.y + 1) p.position.y = ctx.space.groundAt(q.x, q.z, b.pos.y + 1) /* under a roof, not on it */ } on!.x = p.position.x; on!.z = p.position.z }
/** What anybody can add at the end when you are following nothing of the story: whom to see. */
export const pointers: ((b: Body) => (() => Say) | null)[] = []
const ended = new Map<Body, number>()
/** A breath after the last word, so that the key that ended a talk does not begin the next. */
export const breath = (ctx: Ctx, b: Body) => ctx.time - (ended.get(b) ?? -9) < 2.5
export async function converse(ctx: Ctx, b: Body) {
  if (on || !b.rig) return; freed.delete(b); let given = false; const p = person(b.v.id), un = ctx.input.lock('talk'), wasShop = b.busy === 'shop'; hush(b.v.id); b.busy = 'talk'; on = { b, until: 0 }
  // step back to a comfortable distance and face one another
  const pl = ctx.player; settleIn(ctx, b)
  pl.yaw = Math.atan2(b.pos.x - pl.position.x, b.pos.z - pl.position.z); frame(ctx, b)
  try {
    let last: Last | null = null, first = false, fresh = false, back: (() => void) | null = null; const story = async (f: () => Promise<void>) => { if (!light.has(f)) return whole(f); back = marks(b.v.id); await f(); back = null }; const come = arrivals.map(f => f(b)).find(Boolean), whole = async <T,>(f: () => Promise<T>) => { on!.free = false; try { return await f() } finally { if (on) on.free = true } } /* something changes hands, or somebody has come on purpose: heard to the end */
    try {
    on.free = true
    if (come) await story(come)
    else if (!p.met) { p.met = first = true; p.metDay = Math.floor(ctx.clock.day); registerPerson({ name: b.v.name, role: b.v.role, note: b.v.note, look: b.v.look }); void b.rig.act('wave'); const l = b.v.hallo?.(seen(ctx, b.v, b.stop?.at ?? '')) ?? b.v.hello, n = l.length - 1; fresh = true; const nw = news.map(f => f(ctx, b)).find(Boolean) /* what is wrong in the valley comes up at once, not the next time */; await speak(ctx, b, nw ? l : l.slice(0, n)); fresh = false; warm(b.v.id, 3); last = nw ? await nw() : { line: l[n], n } }
    else {
      const sp = specials.map(f => f(ctx, b)).find(Boolean)
      if (sp) await story(sp)
      else { const t = choose(ctx, b), D = Math.floor(ctx.clock.day); if (!t && p.day !== D) { p.day = D; p.told = 0; warm(b.v.id, 0.7) } const nw = news.map(f => f(ctx, b)).find(Boolean); last = nw ? await nw() : t ? await run(ctx, b, t) : { line: small(ctx, b), n: 0 } }
    }
    ctx.events.emit('talk', { who: b.v.name })
    { const pt: (() => Say) | null | undefined = last && pointers.map(f => f(b)).find(Boolean); if (pt && last) { await whole(() => speak(ctx, b, [last!.line], undefined, last!.n)); reward(ctx, b, last.gives); last = { line: pt(), n: last.n + 1 } } }
    let small2 = 0
    for (let loop = 0; last; loop++) {
      const opts: [string, () => Promise<Last | null>][] = [], hand: typeof opts = [] /* whatever leaves your bag: never the answer that is ready under your paw */, sv = services[b.v.id], more = first ? null : choose(ctx, b)
      if (more) opts.push(['And how is everything else?', async () => run(ctx, b, more)])
      if (sv) hand.push([sv.label, async () => { sv.run(ctx); beside(ctx, b); await shut(ctx); return null }]) // never the answer that is ready under your paw: whoever talks on with E bought two cabbages
      const od = order(ctx, b) /* at a first meeting too: what they have just asked for may be in the bag already */, fit = od ? held(ctx, od) : []
      if (od && fit.length) hand.push([od.label, async () => { const id = fit.length > 1 ? await present(ctx, b, fit) : fit[0]; if (!id || !ctx.inventory.remove(id)) return { line: KEPT[b.v.id], n: 0 }; ctx.audio.play('place'); return (await whole(() => od.take(id))) ?? null }])
      if (!first) for (const f of shows) { const o = f(ctx, b); if (o) hand.push([o[0], () => whole(o[1])]) }
      if (!given && (p.f >= 4 || gifts(ctx, b.v.id).some(i => meantFor.some(f => f(b.v.id, i.id)))) && gifts(ctx, b.v.id).length > 0) {
        hand.push(['I have something for you.', async () => { const id = await present(ctx, b, gifts(ctx, b.v.id).map(i => i.id)); if (!id || !await sure(ctx, b, id) || !ctx.inventory.remove(id)) return { line: KEPT[b.v.id], n: 0 }; if (od?.fits(id)) return (await whole(() => od.take(id))) ?? null; given = true; return whole(() => give(ctx, b, id)) }]) }
      const end = !opts.length && !hand.length, bye: typeof opts[0] = [['I will let you get on.', 'I should be going.', 'See you about.'][(p.seen.length + loop) % 3], async () => null], how = hand.length && !opts.length && small2 < 2 /* small talk runs out before it comes round again */
      if (how) opts.push(['And how are you?', async () => { small2++; return { line: small(ctx, b), n: 0 } }]); if (opts.length) opts.push(...hand, bye); else opts.push(bye, ...hand)
      const { line, n, gives }: Last = last, i = await speak(ctx, b, [line], end ? undefined : opts.map(o => o[0]), n).catch(e => { reward(ctx, b, gives); throw e }); reward(ctx, b, gives); last = end ? null : await opts[i][1]()
    }
    } catch (e) { if (e !== LEFT) throw e; if (fresh) p.met = false; (back as (() => void) | null)?.(); if (S.due) makeGood(ctx); void b.rig?.act('wave'); if (b.busy === 'talk') bubble(ctx, b.v.id, () => b.pos.clone().setY(b.pos.y + (b.rig?.height ?? 1) + 0.05), GOODBYE[b.v.id] ?? 'Another time.', 3) }
  } finally { p.lastTalk = now(ctx); ended.set(b, ctx.time); b.rig?.talk(false); b.rig?.mood('neutral'); on = null; settle(ctx); un(); const go = freed.delete(b)
    if (wasShop && !go) b.busy = 'shop'; else { b.busy = null; const s = b.stop; if (go || !b.path.length && !(s && b.there)) release(ctx, b); b.wait = 2.2 } }
}
/** A talk with somebody who does not live in the valley and has no day, no purse and no friendship to count: the same camera and manners, and `f` says it all. */
export async function tete(ctx: Ctx, b: Body, f: (say: (l: Say[], ask?: string[]) => Promise<number>) => Promise<void>, o: { /** they have been put where they are, camera and all */ staged?: boolean } = {}) {
  if (on || !b.rig) return; const un = ctx.input.lock('talk'), pl = ctx.player; b.busy = 'talk'; on = { b, until: 0 }
  if (!o.staged) { settleIn(ctx, b); pl.yaw = Math.atan2(b.pos.x - pl.position.x, b.pos.z - pl.position.z); frame(ctx, b) } else on.lines = 2 /* the scene has its own camera */; on.free = !o.staged
  try { await f((l, ask) => speak(ctx, b, l, ask)) } finally { b.rig?.talk(false); b.rig?.mood('neutral'); on = null; veil(ctx, false); if (o.staged) ctx.cam.focus(null); else settle(ctx); un(); b.busy = null }
}
/** Until nothing is open. By the clock on the wall, since a panel may be swapped for another on the way. */
const shut = (ctx: Ctx) => new Promise<void>(r => { const f = () => ctx.ui.openPanel ? void setTimeout(f, 50) : r(); f() })
/** The same face, moved over to make room for what is open next to it. */
function beside(ctx: Ctx, b: Body) {
  if (!on || !ctx.ui.openPanel) return; close(ctx, b); const vx = eye.x - skull.x, vz = eye.z - skull.z, D = Math.hypot(vx, vz) || 1, t = Math.tan(fv * Math.PI / 360), asp = ctx.cam.camera.aspect, k = asp > 1 ? 0.42 * t * asp : 0
  to.set(skull.x + vz * k, skull.y - (asp > 1 ? 0.1 : 0.7) * t * D, skull.z - vx * k); ctx.cam.focus({ position: eye, target: to, fov: fv })
}
/** Changed your mind. */
/** After a present that was not quite it: what would be. True to `taste` in their files. */
const RATHER: Record<string, Say> = {
  tilly: 'I like chestnuts. And purple stones, in silver.',
  osric: 'If one may be so bold, it is blackberries that one dreams of. Or a moonstone, in silver, to hang up and look at.',
  bettony: 'If you\'re ever passing a plum, though, pet? Or a strawberry? And I\'ve never once said no to a brooch.',
  nettle: 'Two things I wouldn\'t send back. Acorns. A green stone in gold.',
  fennimore: 'Between ourselves, my dear, a ripe plum will open most doors with me, and an opal in gold will have them off the hinges.',
  dorrit: 'If you find a carrot I can eat that running, and I\'ve always wanted earrings, blue ones, I mean look at these ears, there\'s room.',
  marlow: 'Driftwood\'s good. Blue stones. On a bit of plaited grass, not gold.',
  barnaby: 'I do like a waterlily, if you, um. Or a green stone. Something for on my head.',
  isolde: 'Bring me lavender next time. Or an amethyst to wear at the ear. I will turn my head, and you will see why.',
  sable: 'For future reference, I am partial to a chanterelle. In jewellery I favour silver, and nothing on it that has to be explained.',
  wick: 'If you ever have a, hazelnuts. Or a bit of amber. Sorry. Only if you were going that way.',
}
/** You are off, in the middle of it, and nobody minds. */
const GOODBYE: Record<string, string> = { tilly: 'It will keep.', osric: 'By all means. After you.', bettony: 'Off you go, pet. I\'ll still be here.', nettle: 'I\'ll remember where we were.', fennimore: 'Until later, my dear.', dorrit: 'Go, go, I know what that\'s like.', marlow: 'Right.', barnaby: 'Oh. Um. Goodbye.', isolde: 'Go. Walk well.', sable: 'Adjourned.', wick: 'No, you go, that\'s, sorry. Bye.' }
const KEPT: Record<string, Say> = {
  tilly: 'I will put my paw down.', osric: 'Quite all right. One was only being hopeful, in passing.', bettony: 'Changed your mind, pet? You keep it, then.', nettle: 'Nothing, then. I\'ll put that down as nothing.',
  fennimore: 'Ah. Show it and put it away again, my dear. I do that myself.', dorrit: 'No? Right. That was nine seconds, I can make that up.', marlow: 'Hm. Hold on to it, then.', barnaby: 'Oh. Um. I forget things as well.',
  isolde: 'Then keep it. And stand up straight.', sable: 'The matter is adjourned.', wick: 'No, that\'s, I wasn\'t holding it out for anything. I was checking for rain.' }
/** Whether this neighbour has asked for such a thing on the board; wants.ts knows. */
export const sought = { by: (_c: Ctx, _who: string, _id: string): boolean => false }
/** They hold out a paw and wait while you look in the bag. What they asked for lies on top. */
async function present(ctx: Ctx, b: Body, ids: string[]) {
  let got: string | null = null; const e = h('div', 'col'), l = [...ids].sort((a, c) => +sought.by(ctx, b.v.id, c) - +sought.by(ctx, b.v.id, a) || +c.startsWith('jw_') - +a.startsWith('jw_'))
  const no = h('button', 'btn small quiet', 'Keep it all') /* first, so that the key that talks on gives nothing away */; no.onclick = () => ctx.ui.close('gift'); no.style.alignSelf = 'start'
  e.append(h('p', 'soft', b.v.note), no, pickGrid(ctx, l, id => { got ??= id; ctx.ui.close('gift') })); b.rig?.talk(false); if (!b.seated) void b.rig?.act('place'); ctx.ui.open({ id: 'gift', title: `For ${b.v.name}`, element: e, width: 'narrow', side: 'right' })
  beside(ctx, b); await shut(ctx); if (on) close(ctx, b); return got
}
/** No news. A sale or a place gets remarked on by two people, then the village has had enough of it: something about the hour, what you have on, what you sold or where you have been, and not one they have used lately. */
function small(ctx: Ctx, b: Body): Say {
  const p = person(b.v.id), w = seen(ctx, b.v, b.stop?.at ?? ''), own = w.you ? b.v.named?.(w) ?? [] : [], used = p.idle ??= []
  const about = (k: string) => k === 'sold' ? S.lastSale : k && k === S.lastPoi?.id ? S.lastPoi : null, pool = [...IDLE[b.v.id].filter(i => applies(i[0], w) && !(searching() && /Barnaby/.test(i[1])) /* nobody chats about them on the night they are missing */ && (about(i[0])?.n ?? 0) < 2), ...own.map((l): Idle => ['mine', l]), ...b.v.small.map((l): Idle => ['', l])], left = pool.filter(i => !used.includes(i[1]))
  const pick = left.length ? left.reduce((a, i) => rank(i, ctx) > rank(a, ctx) ? i : a) : pool.reduce((a, i) => used.indexOf(i[1]) < used.indexOf(a[1]) ? i : a)
  const news = about(pick[0]); if (news) news.n = (news.n ?? 0) + 1
  p.idle = [...used.filter(l => l !== pick[1]), pick[1]]; return thursday(ctx.clock.day, String(fill(pick[1], w)))
}
/** News first, then a mix that changes by the hour. */
const rank = (i: Idle, ctx: Ctx) => { const x = Math.sin(i[1].length * 12.9 + i[1].charCodeAt(3) * 7.7 + Math.floor(now(ctx) * 24) * 3.1) * 4375.85; return weight(i[0]) + (x - Math.floor(x)) * 1.6 }
/** Something a villager has on order: taken in place of an ordinary present. */
export interface Order { label: string; fits(id: string): boolean; /** What they say last comes back, if the talk may go on after it. */ take(id: string): Promise<Last | void> }
export const orders: ((ctx: Ctx, b: Body) => Order | null)[] = []
const order = (ctx: Ctx, b: Body) => orders.map(f => f(ctx, b)).find(Boolean) ?? null, held = (ctx: Ctx, o: Order) => ctx.inventory.all().map(i => i.id).filter(o.fits)
/** Something you will want yourself: the last one of what a notice, an order or the letter in the workbox asks for. It is never put forward as a present. */
const needed = (ctx: Ctx, id: string) => ctx.inventory.count(id) < 2 && (S.opening < 3 && id.startsWith('jw_') || errands.some(f => f().some(e => e.ok?.(id))) || bodies.some(q => order(ctx, q)?.fits(id)))
/** What an errand is for is kept back, but not from the very one it is meant for (ansel.ts says who that is). */
export const meantFor: ((who: string, id: string) => boolean)[] = []
const gifts = (ctx: Ctx, who = '') => ctx.inventory.all().filter(i => !['material', 'furniture', 'decor', 'keepsake', 'seed'].includes(ctx.items.get(i.id).category) && (meantFor.some(f => f(who, i.id)) || !needed(ctx, i.id)))
/** Asked once, before anything that took work or would fetch a good price changes hands. */
async function sure(ctx: Ctx, b: Body, id: string) { const d = ctx.items.get(id); return !id.startsWith('jw_') && d.category !== 'gem' && d.value < 60 || await ctx.ui.dialogue([{ who: '', text: `${d.name}. On your stall it would fetch about ${d.value} petals. Give it to ${b.v.name}?` }], ['Keep it', 'Give it']) === 1 }
/** A grid of things from the bag. Shared by gifts and the notice board. */
export function pickGrid(ctx: Ctx, ids: string[], pick: (id: string) => void) {
  const g = h('div', 'grid'); g.dataset.nopick = '' /* no key gives away what nobody has chosen */; for (const id of ids) { const d = ctx.items.get(id), c = h('button', 'cell'), im = h('img'); c.dataset.cat = d.category; if (d.rarity) c.dataset.r = String(d.rarity); lazyIcon(im, id); im.alt = d.name; c.title = d.name; c.setAttribute('aria-label', d.name); c.append(im); const n = ctx.inventory.count(id); if (n > 1) c.append(h('span', 'n', String(n))); c.onclick = () => pick(id); g.append(c) } return g
}
/** Their face when they have it. The last of what they say is handed back, so that the talk goes on. */
async function give(ctx: Ctx, b: Body, id: string): Promise<Last> {
  const p = person(b.v.id), sc = score(b.v, id), jw = !!decode(id), today = p.flags.includes('gift' + ctx.clock.day); ctx.audio.play('place')
  if (jw) { p.gifts.push(id); gone(id, b.v.id, 0); if (sc > 0.25 || !p.wearing) wearIt(b, id) } else p.gifts.push(base(id)); if (p.gifts.length > 24) p.gifts.shift()
  p.flags = p.flags.filter(f => !/^gift\d/.test(f)); p.flags.push('gift' + ctx.clock.day); warm(b.v.id, today ? 0.5 : jw ? 4 + Math.max(0, sc) * 6 : sc > 0.4 ? 4 : 2)
  if (jw || sc >= 0.4) void b.rig?.act('cheer'); const ok = sc >= 0.35, g = b.v.gift, l = jw ? ok ? g.love : g.fine : ok ? g.goods : g.fine, n = l.length - 1; if (!ok) { await speak(ctx, b, l); return { line: RATHER[b.v.id], n: n + 1 } } await speak(ctx, b, l.slice(0, n)); return { line: l[n], n }
}
export function wearIt(b: Body, id: string) { person(b.v.id).wearing = id; b.rig?.setLook({ ...b.v.look, necklace: id }) }
let size = 0
/** You, drawn or not drawn, while somebody else is in the picture; only once the lens has arrived. */
function veil(ctx: Ctx, yes: boolean) { const o = ctx.player.object.scale; if (yes === size > 0) return; if (yes) { size = o.x; o.setScalar(size * 1e-3) } else { o.setScalar(size); size = 0 } }
export function talkTick(ctx: Ctx, dt: number) { sway(ctx, dt); veil(ctx, !!on?.hide && !ctx.ui.openPanel && ctx.cam.camera.position.distanceTo(eye) < 0.5); if (!on) return; const { b } = on, p = ctx.player.position; if (on.x !== undefined && !ctx.player.carried && ctx.player.state !== 'sit') { p.x = on.x; p.z = on.z!; ctx.player.velocity.x = ctx.player.velocity.z = 0 } /* nothing moves you while somebody is speaking to you */ if (ctx.time > on.until) b.rig?.talk(false); const turn = on.near ? 0.4 : 0; if (!b.seated) face(b, p.x + (eye.x - p.x) * turn, p.z + (eye.z - p.z) * turn, dt); const T = ctx.time - (on.t0 ?? 0), away = on.shy ? T > 0.25 && T < 2.4 : (on.line ?? 0) % 3 === 1 && T > 0.5 && T < 1.5, s = (on.line ?? 0) % 2 ? 1 : -1; b.rig?.lookAt(away ? mine.set(p.x + (p.z - b.pos.z) * 0.9 * s, p.y + (on.shy ? 0.25 : 1.15), p.z - (p.x - b.pos.x) * 0.9 * s) : on.near ? mine.set(p.x, eye.y, p.z).lerp(eye, 0.6) : mine.set(p.x, p.y + 0.8, p.z).lerp(eye, 0.3)) }
/** While they talk, plants shrink out of the way of the speaker as they otherwise do for you. Set just before drawing, after the main loop has set it to the player. */
export function setupTalk(ctx: Ctx) {
  const w = ctx.spaces.world.scene, was = w.onBeforeRender
  w.onBeforeRender = function (...a) { was.apply(this, a); if (on) { const p = on.b.pos, u = ctx.uniforms.uPlayer.value as THREE.Vector4; u.x = p.x; u.y = p.y; u.z = p.z } }
}
export function registerMet() { for (const v of PEOPLE) if (S.people[v.id]?.met) registerPerson({ name: v.name, role: v.role, note: v.note, look: v.look }) }
export { body }
