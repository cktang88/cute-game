/** The first word of the snow: once the Cold Door has opened (world/wide/whitehare.ts), Fennimore sits at his table one morning with snow on his hat. No letter, no task, no mark: he says it if you pass, or if you talk to him, and that is all. */
import * as THREE from 'three'
import { dev } from '../core/dev.ts'
import type { Ctx } from '../core/types.ts'
import { Batch } from '../explore/kit.ts'
import { uber } from '../explore/material.ts'
import { canGo } from '../world/layout.ts'
import { DAY } from '../world/wide/whitehare.ts'
import { bubble } from './bubble.ts'
import { body } from './folk.ts'
import { did, person, S } from './state.ts'
import { news } from './talk.ts'

const FROM = 9.2, TO = 13, TOLD = 'co-snowhat'
let cap: THREE.Mesh | null = null, slow = 0, passed = -1, pretend = false
/** The way must be there: while Snow Cross is shut nobody speaks of it. */
const way = () => pretend || canGo(-60, -450), day = (c: Ctx) => Math.floor(c.clock.day)
const morning = (c: Ctx) => way() && c.clock.day >= DAY && c.clock.hour >= FROM && c.clock.hour < TO
const told = () => { const m = S.did.find(d => d.startsWith(TOLD + '@')); return m ? +m.slice(TOLD.length + 1) : -1 }
/** On the crown and the brim of a felt hat, in the measures of critters/wear.ts, tipped back as the hat is. */
function build() {
  const b = new Batch(9620); b.use('plain', '#eef3fa', { v: 0.02, rough: 0.95 }); b.blob(0.088, 0.034, 0.085, 0, 0.098, 0, { d: 3, amp: 0.1 }); b.blob(0.045, 0.026, 0.04, 0.03, 0.12, 0.012, { d: 2, amp: 0.1 })
  for (const [a, w, r] of [[0.5, 0.05, 0.148], [1.15, 0.035, 0.15], [2.3, 0.055, 0.146], [3.5, 0.045, 0.15], [4.4, 0.05, 0.147], [5.6, 0.03, 0.15]]) b.blob(w, 0.018, 0.026, Math.sin(a) * r, 0.004, Math.cos(a) * r, { d: 2, amp: 0.12, ry: a })
  const m = b.mesh(uber); m.name = 'shop:snow on the hat'; m.castShadow = true; return m
}
export function setupSnowhat(c: Ctx) {
  news.unshift((x, b) => b.v.id === 'fennimore' && morning(x) && told() < 0 && person('fennimore').met ? async () => { did(`${TOLD}@${day(x)}`); return { line: 'It is *snowing*, my dear, behind that old door at the top of the pass. I went up to look for one minute, and I appear to have brought some back.', n: 0 } } : null)
  dev({ group: 'People', label: 'Snow on Fennimore\'s hat', find: 'snow cross door fennimore hat', state: () => !way() ? 'Only once Snow Cross can be walked to' : S.did.some(d => d.startsWith(TOLD)) ? 'Told' : 'In the morning, from day 3', actions: { 'This morning': x => { pretend = true; S.did = S.did.filter(d => !d.startsWith(TOLD)); passed = -1; x.clock.day = Math.max(DAY, x.clock.day); x.clock.hour = 10 } } }); void c
}
export function snowhatTick(c: Ctx, dt: number) {
  if ((slow -= dt) > 0) return; slow = 0.3; const b = body('fennimore'), t = told(), on = morning(c) && (t < 0 || t === day(c)) && !b.inside && !!b.rig, head = on ? b.rig!.root.getObjectByName('head') : null
  if (!head) { cap?.removeFromParent(); return }
  cap ??= build(); if (cap.parent !== head) { const hat = SIT; cap.position.set(0, hat.y, hat.z); cap.rotation.x = hat.tilt; cap.scale.setScalar(hat.k); head.add(cap) }
  const p = c.player.position; if (t < 0 && passed !== day(c) && !b.busy && !c.ui.openPanel && !c.input.locked && Math.hypot(p.x - b.pos.x, p.z - b.pos.z) < 7) { passed = day(c); bubble(c, 'fennimore', () => b.pos.clone().setY(b.pos.y + (b.rig?.height ?? 1) + 0.12), 'It is *snowing*, my dear. Behind that old door, up on the pass.', 5) }
}
/** Where the hat sits on a fox's head. */
export const SIT = { y: 0.4, z: -0.022, tilt: -0.16, k: 1.18 }
export const snowhatTest = { SIT, pretend: (on: boolean) => { pretend = on }, get cap() { return cap } }
