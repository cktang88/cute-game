/** Whatever looks pickable is pickable: the flowers, small mushrooms, reeds, ferns, cones and twigs that flora grows. Point at one or stand by it and press; keep the key down and walk, and you go on picking the same kind. */
import * as THREE from 'three'
import type { Ctx, Interactable, System } from '../core/types.ts'
import { interaction, shown } from '../core/interact.ts'
import { pickable, takePlant, type PickKind, type PlantSpot } from '../world/flora/api.ts'
import { heightAt, waterAt } from '../world/layout.ts'
import { busy, collect, contact, hands, sound } from './fx.ts'
import { point } from './point.ts'
import { aim, pickSpawn, spawnAlong, spawnNear, type Spawn } from './wild.ts'
/** Fetched once the game runs: fishing leads round to the shop, which must be read first. */
let fish: typeof import('../fish/index.ts') | null = null

/** What each kind is in the bag, and what the prompt calls it. `low`: small stuff that lies everywhere, so it only speaks up at your feet. */
const KINDS: Record<PickKind, { id: string; say: string; n?: number; low?: boolean; dry?: boolean }> = {
  daisy: { id: 'daisy', say: 'Pick daisies' }, cornflower: { id: 'cornflower', say: 'Pick cornflowers' }, buttercup: { id: 'buttercup', say: 'Pick buttercups' }, poppy: { id: 'poppy', say: 'Pick poppies' }, bluebell: { id: 'bluebell', say: 'Pick bluebells' }, lavender: { id: 'lavender', say: 'Cut lavender' }, foxglove: { id: 'foxglove', say: 'Pick foxgloves' }, lupin: { id: 'lupin', say: 'Pick lupins' }, umbel: { id: 'cow-parsley', say: 'Pick cow parsley' }, sorrel: { id: 'sorrel', say: 'Pick sorrel' }, iris: { id: 'iris', say: 'Pick water flags' }, lilium: { id: 'meadow-lily', say: 'Pick freckled lilies' }, waterlily: { id: 'waterlily', say: 'Pick a water lily' }, moonflower: { id: 'moonflower', say: 'Pick moonflowers' },
  toadstool: { id: 'flyagaric', say: 'Pick fly agarics' }, browncap: { id: 'browncap', say: 'Pick brown caps' }, glowcap: { id: 'glimmercap', say: 'Pick glimmercaps' }, bramble: { id: 'blackberry', say: 'Pick blackberries', n: 2 }, reeds: { id: 'reed', say: 'Cut reeds' }, dock: { id: 'seedhead', say: 'Pick seed heads', dry: true },
  fern: { id: 'fern', say: 'Cut fern', low: true }, clover: { id: 'clover', say: 'Pick clover', low: true }, cone: { id: 'pinecone', say: 'Pick up pine cones', low: true, dry: true }, twig: { id: 'twig', say: 'Gather twigs', low: true, dry: true }, husk: { id: 'acorn', say: 'Pick up acorns', low: true, dry: true },
}
/** How far you can point (the hero walks the last steps), with the view held by the mouse, and without pointing. */
const FAR = 3.6, CENTRE = 2.9, NEAR = 1.45, REACH = 1.3
let ctx: Ctx, plant: PlantSpot | null = null, pointed = false, told = 0
const at = new THREE.Vector3(), here = new THREE.Vector3()
/** A walk to something out of reach, and the picking that goes on while the key stays down. */
let trip: { x: number; z: number; t: number; reach: number; then: () => void } | null = null, run: { kind: PickKind | null; id: string; next: number; n: number } | null = null
const copy = (s: PlantSpot | null) => s && { ...s }, flat = (x: number, z: number) => Math.hypot(x - ctx.player.position.x, z - ctx.player.position.z)
/** For the tests. */
export const meadowAim = { get plant() { return plant }, get pointed() { return pointed }, get run() { return run }, get trip() { return !!trip }, KINDS }

/** The first plant a ray meets, by its height, or the one that grows where it lands. */
function along(ray: THREE.Ray, reach: number): { s: PlantSpot; t: number } | null {
  const o = ray.origin, d = ray.direction, p = ctx.player.position, L = Math.hypot(d.x, d.z) || 1e-3, mid = ((p.x - o.x) * d.x + (p.z - o.z) * d.z) / (L * L)
  for (let t = Math.max(0.4, mid - reach / L), end = Math.min(40, mid + reach / L); t < end; t += 0.18) {
    const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y > p.y + 4 || flat(x, z) > reach) continue; const g = Math.max(heightAt(x, z), waterAt(x, z)); if (y - g > 1.7) continue
    const low = y < g + 0.06, s = pickable(x, z, low ? 0.5 : 0.34); if (s && !(KINDS[s.kind].low && Math.hypot(s.x - x, s.z - z) > 0.28) && (low || y < s.y + s.height + 0.08)) return { s: copy(s)!, t }; if (low) return null
  }
  return null
}
/** Are you walking up to a person, or to something as good? Then the key is theirs, a few steps before it reaches them. A flower under the mouse is still picked. */
function somebody() {
  const p = ctx.player.position, y = ctx.player.yaw; for (const i of ctx.interactables) { if (i.space !== 'world') continue; const dx = i.position.x - p.x, dz = i.position.z - p.z; if (Math.abs(dx) > 5 || Math.abs(dz) > 5 || (i.priority ?? 0) < 1) continue; const d = Math.hypot(dx, dz); if (d < i.radius + 1.8 && d < 5 && dx * Math.sin(y) + dz * Math.cos(y) > d * 0.6 && i.prompt()) return true } return false
}
function choose() {
  if (ctx.space.id !== 'world' || trip || run) return
  if (ctx.input.locked) { plant = null; aim.s = null; return }
  if (!point.fresh && (plant || aim.s) && ctx.time > stale) return // still mouse, still hero: still the same flower
  stale = ctx.time + 0.4; const p = ctx.player.position; plant = null; aim.s = null; pointed = false
  if (point.mode === 'mouse' || point.mode === 'centre' && !somebody()) {
    const reach = point.mode === 'centre' ? CENTRE : FAR, a = along(point.ray, reach), b = spawnAlong(point.ray, reach); if (b && (!a || b.t < a.t + 0.5 /* the special one, when they stand together */)) { aim.s = b.s; aim.near = point.mode === 'mouse' ? 0.6 : 0.05; return } if (a) { plant = a.s; pointed = true; return }
  }
  if (ctx.player.state === 'run' || ctx.player.state === 'glide' || somebody()) return
  const s = pickable(p.x, p.z, NEAR, ctx.player.yaw); if (!s) return; const d = flat(s.x, s.z); if (KINDS[s.kind].low && d > 0.95) return
  const fx = p.x + Math.sin(ctx.player.yaw) * 2.5, fz = p.z + Math.cos(ctx.player.yaw) * 2.5; if (fish?.fishLog.rod && d > 0.7 && waterAt(fx, fz) > -Infinity) return // facing the water with a rod: that comes first
  plant = copy(s)
}
let stale = 0
const what = (s: PlantSpot) => { const k = KINDS[s.kind], best = `perfect-${k.id}`; return s.rare ? { id: ctx.items.has(best) ? best : k.id, n: ctx.items.has(best) ? 1 : 3 } : { id: k.id, n: k.n ?? 1 } }
function gather(s: PlantSpot, quick: boolean) {
  const w = what(s), k = KINDS[s.kind], f = new THREE.Vector3(s.x, s.y + Math.min(0.9, s.height * 0.6), s.z)
  const go = () => { if (!takePlant(s.id)) return; sound(k.dry ? 'pick' : 'pluck', f, 0.95 + Math.random() * 0.14, 0.75); for (let i = 0; i < w.n; i++) collect(w.id, f, { delay: i * 0.08, size: 0.4, up: quick ? 0.4 : 0.6, hang: quick ? 0.12 : 0.22 }) }
  if (quick) go(); else contact(k.dry ? 'pick' : 'pluck', at.copy(f).clone(), go, 0.42)
}
function first(s: PlantSpot) {
  if (busy()) return; const c = { ...s }, go = () => { gather(c, false); run = { kind: c.kind, id: KINDS[c.kind].id, next: ctx.time + 0.55, n: 1 }; plant = null; if (++told === 2) ctx.ui.toast('Keep the key down and walk: you go on picking the same kind', { icon: ctx.items.icon(KINDS[c.kind].id) }) }
  if (flat(c.x, c.z) <= REACH + 0.2) go(); else trip = { x: c.x, z: c.z, t: 0, reach: REACH, then: go }
}
/** The spawned ones come through here too, so they can be pointed at from further off and be the start of a run. */
aim.use = (s: Spawn, pick) => { const go = () => { pick(); run = { kind: (Object.keys(KINDS) as PickKind[]).find(k => KINDS[k].id === s.id) ?? null, id: s.id, next: ctx.time + 0.55, n: 1 }; aim.s = null }; if (flat(s.x, s.z) <= 1.5 || s.kind === 'lily' && flat(s.x, s.z) <= 2.2) go(); else trip = { x: s.x, z: s.z, t: 0, reach: 1.2, then: go } }
const RING = [0, 0, ...[0, 0.8, -0.8, 1.7, -1.7, 3.14].flatMap(a => [a, 0.75]), ...[0, 0.5, -0.5].flatMap(a => [a, 1.15])]
/** The next of the same kind in reach, the way you are going first. */
function another(kind: PickKind): PlantSpot | null {
  const p = ctx.player.position, y = ctx.player.yaw; let best: PlantSpot | null = null, bs = -9
  for (let i = 0; i < RING.length; i += 2) { const s = pickable(p.x + Math.sin(y + RING[i]) * RING[i + 1], p.z + Math.cos(y + RING[i]) * RING[i + 1], 0.42); if (!s || s.kind !== kind) continue; const d = flat(s.x, s.z), v = -d + (d < 0.3 ? 1 : ((s.x - p.x) * Math.sin(y) + (s.z - p.z) * Math.cos(y)) / d) * 0.5; if (v > bs) { bs = v; best = copy(s) } }
  return best
}
function work(dt: number) {
  const mv = ctx.input.move, walks = Math.hypot(mv.x, mv.y) > 0.1, p = ctx.player.position
  if (trip) {
    const d = flat(trip.x, trip.z), v = ctx.player.velocity; trip.t += dt; if (walks || trip.t > 2.5 || ctx.input.locked) { trip = null; return }
    if (d <= trip.reach) { v.x *= 0.3; v.z *= 0.3; const f = trip.then; trip = null; f() } else if (ctx.player.state !== 'action') { v.x = (trip.x - p.x) / d * 3.4; v.z = (trip.z - p.z) / d * 3.4 } return
  }
  if (!run) return; if (!ctx.input.down('interact') || ctx.input.locked || ctx.space.id !== 'world' || ctx.ui.openPanel) { run = null; return }
  if (ctx.time < run.next) return; const s = run.kind && another(run.kind), w = spawnNear(p.x, p.z, 1.4, run.id); if (!s && !w) return
  run.next = ctx.time + 0.24; run.n++; if (w && (!s || flat(w.x, w.z) < flat(s.x, s.z))) pickSpawn(w, true); else gather(s!, true)
}
export const meadowSystem: System = {
  name: 'gather-meadow',
  setup(c) {
    void import('../fish/index.ts').then(m => { fish = m })
    ctx = c; const it: Interactable = {
      wild: true, space: 'world', position: at, get radius() { return !plant && !run || !pointed && !run && ctx.time < hands.worked + 4 ? -1 : pointed ? FAR + 0.4 : NEAR + 0.1 }, get priority() { return !pointed ? plant && KINDS[plant.kind].low ? -0.5 /* clover and twigs never talk over a flower, and no flower over a hammock, a bell or a toadstool */ : -0.38 : point.mode === 'mouse' ? 0.6 : 0.04 },
      prompt: () => trip || run || !plant ? null : plant.rare ? `Pick the ${plant.rare.toLowerCase()}` : KINDS[plant.kind].say, interact: () => { if (plant) first(plant) },
    }
    c.interactables.add(it); let down: { x: number; y: number; t: number } | null = null; const cv = c.renderer.domElement
    // a click on what the mouse points at is as good as the key
    addEventListener('pointerdown', e => { down = e.target === cv && e.button === 0 && e.pointerType === 'mouse' && document.pointerLockElement !== cv ? { x: e.clientX, y: e.clientY, t: performance.now() } : null }, true)
    addEventListener('pointerup', e => { const d = down; down = null; if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 7 || performance.now() - d.t > 450 || point.mode !== 'mouse' || c.input.locked || c.ui.openPanel || interaction.busy || c.space.id !== 'world') return; const q = interaction.current; if (q && shown(q) && (q === it && pointed || aim.s?.it === q)) q.interact() }, true)
    c.events.on('space', () => { plant = null; trip = run = null }); c.save.slice<{ told: number }>('meadow', { save: () => ({ told }), load: d => { told = d.told } })
  },
  update(c, dt) { choose(); if (plant) at.set(plant.x, plant.y + Math.min(0.6, plant.height * 0.5), plant.z); if (interaction.busy) return; work(dt) },
}
