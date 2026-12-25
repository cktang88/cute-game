/** Developer mode for the animals and for getting about. Nothing here runs in the real game. */
import * as THREE from 'three'
import { dev, type DevEntry } from '../core/dev.ts'
import type { CritterLook, CritterRig, Ctx, Species, System } from '../core/types.ts'
import { BRIDGE } from '../world/layout.ts'
import { ACTS } from './acts.ts'
import { MOVE, MOVE0 } from './moves.ts'
import { DEFAULT_LOOK } from './player.ts'
import { createRig, living, type CritterRigX } from './rig.ts'
import { SPECIES, speciesDef } from './species.ts'
import { WARDROBE } from './wear.ts'

const SAND = [42.5, -31.6, -1.35] as const
const MOODS = ['neutral', 'happy', 'surprised', 'sad', 'sleepy', 'smug'] as const
let row: { rig: CritterRig; name: string; look: CritterLook }[] = [], names = ''
const away = () => { for (const r of row) { r.rig.root.removeFromParent(); (r.rig as CritterRigX).dispose() } row = [] }
/** The nearest other animal in this place, wherever it came from. */
const nearest = (c: Ctx) => { let best: CritterRigX | null = null, d = 60; for (const r of living) { let o: THREE.Object3D | null = r.root; while (o?.parent) o = o.parent; if (o !== c.space.scene || !r.root.visible) continue; const e = r.root.position.distanceTo(c.player.position); if (e < d) { d = e; best = r } } return best }
const step = (label: string, k: keyof typeof MOVE & keyof typeof MOVE0, by: number, unit: string, find = ''): DevEntry => ({ group: 'Moving', label, find, state: () => `${+(MOVE[k] as number).toFixed(2)} ${unit}`, actions: { Less: () => { (MOVE[k] as number) = Math.max(0, MOVE[k] as number - by) }, More: () => { (MOVE[k] as number) += by }, 'As made': () => { (MOVE[k] as number) = MOVE0[k] as number } } })
/** Stands the player on the highest thing at a place, looking out. */
const perch = (x: number, z: number, yaw: number) => async (c: Ctx) => { if (c.space.id !== 'world') await c.enter('world', x, z, yaw); else c.player.teleport(x, z, yaw) }

export const critterDev: System = {
  name: 'critter-dev',
  setup(ctx) {
    const wear = (label: string, slot: 'hat' | 'scarf' | 'glasses' | 'bag'): DevEntry => {
      const all: Record<string, string> = WARDROBE[slot], put = (v?: string) => ctx.player.setLook({ ...ctx.player.look, [slot]: v })
      return { group: 'Looks', label, find: 'wear clothes ' + Object.values(all).join(' '), state: () => all[ctx.player.look[slot] ?? ''] ?? 'None', actions: { None: () => put(), ...Object.fromEntries(Object.entries(all).map(([k, n]) => [n, () => put(k)])) } }
    }
    const kinds = [...SPECIES] as Species[], acts = Object.keys(ACTS)
    dev(
      { group: 'Looks', label: 'All twelve, in a row', find: 'line up villagers cute faces', state: () => row.length ? names : 'Nobody called', actions: {
        'As themselves': async c => { await sand(c); const { PEOPLE } = await import('../shop/people/index.ts'); line(c, [...PEOPLE.map(p => ({ name: p.name, look: { ...p.look } })), { name: 'Red panda', look: { ...DEFAULT_LOOK } }]) },
        'With nothing on': async c => { await sand(c); line(c, kinds.map(s => { const { name: _, ...k } = speciesDef(s).coats[0]; return { name: speciesDef(s).name, look: { species: s, size: 1, fluff: 0.7, ...k } } })) },
        'Here instead': c => { if (row.length) line(c, row.map(r => ({ name: r.name, look: r.look }))) },
        'Send them home': away } },
      { group: 'Looks', label: 'Be an animal', find: 'species become ' + kinds.join(' '), state: () => speciesDef(ctx.player.look.species).name, actions: { ...Object.fromEntries(kinds.map(s => [speciesDef(s).name, () => { const { name: _, ...k } = speciesDef(s).coats[0]; ctx.player.setLook({ ...ctx.player.look, species: s, ...k }) }])), 'Red panda, as begun': () => ctx.player.setLook({ ...DEFAULT_LOOK }) } },
      { group: 'Looks', label: 'Its coat', find: 'colour fur', state: () => speciesDef(ctx.player.look.species).coats.find(q => q.base === ctx.player.look.base)?.name ?? 'Its own', actions: { Next: () => { const l = ctx.player.look, cs = speciesDef(l.species).coats, { name: _, ...k } = cs[(cs.findIndex(q => q.base === l.base) + 1) % cs.length]; ctx.player.setLook({ ...l, ...k }) } } },
      wear('Hat', 'hat'), wear('Scarf', 'scarf'), wear('Glasses', 'glasses'), wear('Bag', 'bag'),
      { group: 'Looks', label: 'Do something, you', find: 'act animation ' + acts.join(' '), actions: Object.fromEntries(acts.map(a => [a, () => { void ctx.player.act(a as Parameters<typeof ctx.player.act>[0]) }])) },
      { group: 'Looks', label: 'Do something, them', find: 'act animation villager nearest', state: () => nearest(ctx) ? 'The nearest one' : 'Nobody near', actions: Object.fromEntries(acts.map(a => [a, () => { const r = nearest(ctx); void r?.act(a) }])) },
      { group: 'Looks', label: 'Feel something, you', find: 'mood face', actions: Object.fromEntries(MOODS.map(m => [m, () => (ctx.player as unknown as { rig: CritterRigX }).rig.mood(m)])) },
      { group: 'Looks', label: 'Feel something, them', find: 'mood face villager nearest row', state: () => row.length ? 'The whole row' : nearest(ctx) ? 'The nearest one' : 'Nobody near', actions: Object.fromEntries(MOODS.map(m => [m, () => { if (row.length) row.forEach(r => r.rig.mood(m)); else nearest(ctx)?.mood(m) }])) },
      { group: 'Moving', label: 'Endless gusts', find: 'umbrella glide updraft shift', state: () => MOVE.endless ? 'On' : `Off, ${MOVE.gusts} a flight`, actions: { 'On or off': () => { MOVE.endless = !MOVE.endless } } },
      { group: 'Moving', label: 'Every seat, every thing', find: 'sit bench chair facing turn use interact', state: () => went, actions: { 'Next seat': () => { next(ctx, true) }, 'Next thing to use': () => { next(ctx, false) } } },
      { group: 'Moving', label: 'Good places to jump off', find: 'bridge umbrella glide high teleport', actions: {
'The bridge': perch(BRIDGE.x - 1.5, BRIDGE.z - 1.5, Math.PI), 'Beacon over the Stones': perch(5.5, -174.5, 5.5), 'Beacon over Hushwood': perch(-119, 44.5, 2.4), 'The Old Mother': perch(-140, -83, 4.7), 'Steaming Terraces': perch(175, 137.5, 4.7) } },
      step('Late jump', 'coyote', 0.03, 's', 'coyote edge'), step('Early jump', 'buffer', 0.03, 's', 'buffer press'), step('Near miss', 'nudge', 0.05, 'm', 'nudge ledge'), step('Paws reach', 'reach', 0.1, 'm', 'climb ledge'), step('Tallest climb', 'tall', 0.1, 'm from the ground', 'climb'),
      step('Gust, up', 'gustUp', 0.5, 'm', 'umbrella'), step('Gust, along', 'gustPush', 0.5, 'm/s', 'umbrella'), step('Gusts a flight', 'gusts', 1, '', 'umbrella number'), step('Camera waits', 'wait', 0.1, 's', 'follow behind'), step('Camera briskness', 'brisk', 0.15, 'times', 'follow behind'),
    )
  },
  update(ctx, dt) {
    if (!row.length) return; const p = ctx.player.position; if (row[0].rig.root.parent !== ctx.space.scene || p.distanceTo(row[row.length >> 1].rig.root.position) > 40) return away()
    for (const r of row) r.rig.update(dt, { speed: 0, grounded: true })
  },
}
let went = '', turnNo = 0
/** Goes to the next seat and sits, or to the next thing that can be used and turns to it from behind. Uses nothing up. */
function next(c: Ctx, seat: boolean) {
  const all = [...c.interactables].filter(i => i.space === c.space.id); for (let k = 0; k < all.length; k++) {
    const i = all[turnNo++ % all.length], a = turnNo * 2.4, r = Math.min(1.1, i.radius * 0.7); c.player.teleport(i.position.x + Math.sin(a) * r, i.position.z + Math.cos(a) * r, a); const t = i.prompt(); if (!t || seat !== /^(sit|rest|soak|perch|get in)/i.test(t) || seat && /bench$/.test(t)) continue
    went = t; c.player.turnTo(i.position); if (seat) i.interact(); else void c.player.act('pick'); return }
}
/** Open sand by the pier, where no grass stands in front of anybody. */
const sand = perch(SAND[0], SAND[1], SAND[2])
function line(c: Ctx, who: { name: string; look: CritterLook }[]) {
  away(); const p = c.player.position, a = c.player.yaw, fx = Math.sin(a), fz = Math.cos(a)
  who.forEach((w, i) => { // one shallow bow, so that nobody stands behind anybody, all facing the player
    const b = (i - (who.length - 1) / 2) * 0.185, d = 5.4, x = p.x + (fx * Math.cos(b) - fz * Math.sin(b)) * d, z = p.z + (fz * Math.cos(b) + fx * Math.sin(b)) * d, rig = createRig(w.look)
    rig.root.position.set(x, c.space.groundAt(x, z, p.y + 1), z); rig.root.rotation.y = Math.atan2(p.x - x, p.z - z); rig.lookAt(c.player.position); c.space.scene.add(rig.root); row.push({ rig, ...w })
  })
  names = who.map(w => w.name).join(', ')
}
