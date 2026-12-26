/** The rare varieties: which there are, when each likes to turn up, and how it differs from its everyday sort. Their models are the everyday ones repainted, swollen, doubled or lit, so they can always be told as kin. rarefinds.ts puts them in the wild. */
import * as THREE from 'three'
import type { ItemDef } from '../core/types.ts'
import { forestAt, heightAt, poi } from '../world/layout.ts'
import { at, C, mix, Sculpt, ss, type RGB } from './geo.ts'
import { extraParts, itemParts, rareOf, soloParts, type Part } from './models.ts'
import { gemMat } from './materials.ts'

export interface When { hour: number; day: number; x: number; z: number; /** open water near by */ wet: boolean }
type P = { /** 0..1 up, -0.5..0.5 across */ x: number; y: number; z: number; /** how light, 0..1 within this model */ l: number; leaf: boolean }
interface Look { paint?: (c: RGB, p: P) => RGB; /** glow 0..1 by place */ glow?: (p: P) => number; /** fatter than its kin */ squat?: number; twin?: number; /** its everyday sort beside it, so a picture shows the size */ beside?: boolean; make?: (d: number) => THREE.BufferGeometry }
export interface Rare extends Look { id: string; of: string; name: string; desc: string; /** for the gap in the herbarium */ hint: string; /** metres, its longest side */ size: number; great?: boolean; /** 0 not now, 1 as good a time as any, more: it likes this */ when?: (w: When) => number; /** soft light round it: colour, metres, share of it by day */ halo?: [string, number, number]; arms?: boolean }

const ramp = (a: string, b: string, c?: string) => { const A = C(a), B = C(b), D = c ? C(c) : B; return (l: number) => l < 0.6 ? mix(A, B, l / 0.6) : mix(B, D, (l - 0.6) / 0.4) }
/** New colours for all but the leaves and stalks. */
const petals = (a: string, b: string, c?: string) => { const r = ramp(a, b, c); return (o: RGB, p: P): RGB => p.leaf ? o : r(p.l) }
const all = (a: string, b: string, c?: string) => { const r = ramp(a, b, c); return (_o: RGB, p: P): RGB => r(p.l) }
const frost = (o: RGB, p: P): RGB => mix(o, C('#eef8ff'), 0.35 + 0.6 * ss(0.25, 0.8, p.l * 0.6 + p.y * 0.4))
const dawn = (w: When) => w.hour >= 4.8 && w.hour < 8.5 ? 4 : 0, dark = (w: When) => w.hour > 20 || w.hour < 5 ? 3 : 0, dusk = (w: When) => w.hour > 17.5 && w.hour < 22 ? 3 : 0.3
const deep = (w: When) => ss(0.45, 0.8, forestAt(w.x, w.z)) * 2, sunny = (w: When) => w.hour > 9 && w.hour < 17 ? 1.6 : 0.4, high = (w: When) => heightAt(w.x, w.z) > 14 ? 2.4 : 0.3, by = (id: string, r: number) => (w: When) => { const q = poi(id); return Math.hypot(w.x - q.x, w.z - q.z) < r ? 3 : 0.25 }, water = (w: When) => w.wet ? 2.4 : 0.2

export const RARES: Rare[] = [
  { id: 'giant-strawberry', of: 'strawberry', name: 'Giant wild strawberry', desc: 'Still smug. Now with reason.', hint: 'Where the sun lies all afternoon, one berry sometimes refuses to stop.', size: 1.05, squat: 1.16, beside: true, great: true, when: sunny, arms: true },
  { id: 'giant-porcini', of: 'porcini', name: 'Giant penny bun', desc: 'A small, delicious building, now with an upstairs.', hint: 'Deep in the wood, where nobody has asked it to stop.', size: 0.95, squat: 1.12, beside: true, great: true, when: deep, arms: true },
  { id: 'giant-acorn', of: 'acorn', name: 'Grandfather acorn', desc: 'The oak inside is already giving advice.', hint: 'The oldest tree drops one every few years, and pretends it did not.', size: 0.62, squat: 1.14, beside: true, great: true, when: by('greattree', 60), arms: true },
  { id: 'giant-pinecone', of: 'pinecone', name: 'Giant pine cone', desc: 'Fell last Tuesday. They heard it at the mill.', hint: 'High up, under the tallest firs. Mind your head.', size: 0.66, squat: 1.1, beside: true, when: high, arms: true },
  { id: 'giant-daisy', of: 'daisy', name: 'Dinner plate daisy', desc: 'Loves you. Has room to go into detail.', hint: 'Open meadow, bright day. You could eat off it.', size: 1.15, squat: 1.25, beside: true, when: sunny, arms: true },
  { id: 'giant-browncap', of: 'browncap', name: 'Toad\'s parasol', desc: 'Fits one toad, seated, with a book.', hint: 'By the water, where a toad would want some shade.', size: 0.7, squat: 1.2, beside: true, when: water, arms: true },
  { id: 'lantern-chanterelle', of: 'chanterelle', name: 'Lantern chanterelle', desc: 'The secret it smells of is that it glows.', hint: 'It looks like any other until the light goes.', size: 0.5, paint: petals('#e06a10', '#ffb43c', '#fff0a8'), glow: p => 0.35 + 0.65 * p.y, when: dark, halo: ['#ffb14a', 2.3, 0.12] },
  { id: 'lit-bluebell', of: 'bluebell', name: 'Lamplit bluebell', desc: 'Rings, and also answers the door.', hint: 'After dark in the wood, one bell in ten thousand is at home.', size: 0.62, paint: petals('#3f6cf0', '#8fd0ff', '#f0fbff'), glow: p => p.leaf ? 0.05 : 0.85, when: dark, halo: ['#7fb4ff', 2.2, 0.12] },
  { id: 'glowworm-fern', of: 'fern', name: 'Glow-worm fern', desc: 'The glow-worms left. It kept up the habit.', hint: 'Night, ferns, patience.', size: 0.85, paint: all('#1f6a4a', '#5fd08a', '#eaffb0'), glow: p => ss(0.35, 0.9, p.y) * 0.9, when: dark, halo: ['#9dffa8', 2, 0.1] },
  { id: 'rosy-glowcap', of: 'glowcap', name: 'Rosy glowcap', desc: 'Reads by its own light. Romances.', hint: 'Among the blue ones in the hollow, one that blushes.', size: 0.6, paint: petals('#d8487c', '#ff9cc0', '#ffe9f0'), glow: p => 0.3 + 0.6 * p.y, when: w => dark(w) * by('mushrooms', 60)(w), halo: ['#ff8fc0', 2.4, 0.15] },
  { id: 'ember-morel', of: 'morel', name: 'Ember morel', desc: 'Warm to the touch. Do not put it down on paper.', hint: 'At dusk, near the fallen log, something is still smouldering.', size: 0.52, great: true, paint: (_o, p) => mix(C('#2a1614'), C('#ff7a1e'), ss(0.55, 0.1, p.l)), glow: p => ss(0.5, 0.1, p.l), when: dusk, halo: ['#ff7a3a', 2.2, 0.3] },
  { id: 'snow-strawberry', of: 'strawberry', name: 'Snow strawberry', desc: 'White all through. Tastes, unfairly, of pineapple.', hint: 'Early, before it can be embarrassed into turning red.', size: 0.4, paint: (o, p) => p.leaf ? o : p.l > 0.72 ? C('#d8333f') : mix(C('#f3dcd2'), C('#fffaf2'), p.l), when: w => dawn(w) + 0.5 },
  { id: 'vixen-foxglove', of: 'foxglove', name: 'Vixen foxglove', desc: 'White gloves. Going somewhere.', hint: 'At the edge of the wood, dressed for the evening.', size: 1.3, paint: petals('#f1d3a8', '#fff3e2', '#ffffff'), when: dusk },
  { id: 'midnight-poppy', of: 'poppy', name: 'Midnight poppy', desc: 'Black silk. Declines to discuss it.', hint: 'Up on the hill at midnight, a gap in the dark, shaped like a flower.', size: 0.75, paint: petals('#0c0710', '#2b1734', '#6a4a86'), when: w => dark(w) + 0.25 },
  { id: 'widows-cap', of: 'flyagaric', name: 'Widow\'s cap', desc: 'A fly agaric in mourning. Still do not eat it.', hint: 'Deep in the wood stands one that never wears red.', size: 0.62, paint: (_o, p) => p.l > 0.62 ? C('#fffaf0') : mix(C('#17131a'), C('#4a4150'), p.l), when: deep },
  { id: 'cloudflower', of: 'cornflower', name: 'Cloudflower', desc: 'The weather, in a size you can carry.', hint: 'High meadows, among the blue ones.', size: 0.62, paint: petals('#c4d4ee', '#f4f8ff', '#ffffff'), when: high },
  { id: 'ink-lily', of: 'waterlily', name: 'Ink lily', desc: 'Writes beautifully. Never about itself.', hint: 'Still water, late. It opens when the pink ones close.', size: 0.95, great: true, paint: petals('#0b0a24', '#2c2470', '#a58cf0'), glow: p => !p.leaf && p.l > 0.8 ? 0.5 : 0, when: w => dark(w) + dusk(w) },
  { id: 'golden-acorn', of: 'acorn', name: 'Golden acorn', desc: 'Squirrels have stopped speaking over less.', hint: 'Look where the squirrels look when they think nobody is looking.', size: 0.34, paint: all('#a8620a', '#f0b42a', '#fff2a8'), glow: () => 0.1, when: deep },
  { id: 'golden-lupin', of: 'lupin', name: 'Opening night lupin', desc: 'Has finally found the right opera.', hint: 'Late light, open grass, a great deal of gold.', size: 1.3, paint: petals('#e08a10', '#ffd23a', '#fff6c0'), when: w => sunny(w) + dusk(w) * 0.5 },
  { id: 'gilt-cap', of: 'browncap', name: 'Gilt cap', desc: 'A plain mushroom that came into money.', hint: 'Under trees, among a dozen brown ones, pretending nothing has happened.', size: 0.42, paint: (o, p) => p.y > 0.45 ? mix(C('#b86e0c'), C('#ffe07a'), p.l) : o, glow: p => p.y > 0.45 ? 0.08 : 0, when: deep },
  { id: 'firebird-feather', of: 'feather', name: 'Firebird feather', desc: 'Still warm. You did not see whose.', hint: 'Something flies over at sunset and is a little careless.', size: 0.72, great: true, paint: (_o, p) => mix(mix(C('#ffe9a0'), C('#ff9a1e'), ss(0.1, 0.5, p.y)), C('#d2201e'), ss(0.55, 0.95, p.y)), glow: p => 0.25 + 0.35 * p.y, when: dusk, halo: ['#ff9a4a', 1.8, 0.35] },
  { id: 'harlequin-poppy', of: 'poppy', name: 'Harlequin poppy', desc: 'Could not choose. Did not have to.', hint: 'In the thick of the poppies, one that has been at the paint.', size: 0.78, paint: (o, p) => p.leaf ? o : Math.sin(Math.atan2(p.z, p.x) * 13) > 0.1 ? mix(C('#c9201c'), C('#f04a30'), p.l) : C('#fff6ec'), when: sunny },
  { id: 'painted-daisy', of: 'daisy', name: 'Dipped daisy', desc: 'Somebody was careful with the brush.', hint: 'Early, while the paint is wet.', size: 0.72, paint: (o, p) => p.leaf || p.l < 0.5 ? o : mix(C('#fffaf2'), C('#ec5a94'), ss(0.12, 0.34, Math.hypot(p.x, p.z))), when: w => dawn(w) + 0.6 },
  { id: 'tiger-flag', of: 'iris', name: 'Tiger flag', desc: 'Stripes, a chin, no apology.', hint: 'In the reeds. It sees you first.', size: 0.95, paint: (o, p) => p.leaf ? o : Math.sin(p.y * 46 + p.x * 9) > 0.15 ? C('#ff9a1c') : C('#2a1420'), when: water },
  { id: 'wishing-stone', of: 'riverstone', name: 'Wishing stone', desc: 'One white ring, all the way round. That is the rule.', hint: 'Turn over enough stones at the water. The ring must not have a gap.', size: 0.42, paint: (_o, p) => Math.abs(p.y - 0.42 - p.x * 0.35) < 0.055 ? C('#fffdf5') : mix(C('#2f3a48'), C('#6d7f94'), p.l), when: water },
  { id: 'frosted-lavender', of: 'lavender', name: 'Frosted lavender', desc: 'For nerves of steel.', hint: 'The first hour of the day, before the sun gets round to it.', size: 0.85, paint: frost, glow: p => 0.12 * p.l, when: dawn, halo: ['#cfe6ff', 1.4, 0.3] },
  { id: 'silver-fern', of: 'fern', name: 'Silver fern', desc: 'Older than flowers, and has kept the good cutlery.', hint: 'Dawn, in the shade, where the cold sits longest.', size: 0.85, paint: (_o, p) => mix(C('#7f9ba0'), C('#f6fdff'), p.l), glow: p => 0.12 * p.l, when: dawn, halo: ['#dcefff', 1.4, 0.3] },
  { id: 'rime-lace', of: 'cow-parsley', name: 'Rime lace', desc: 'Lace, by the metre, ironed by the night.', hint: 'Down by the lane at first light. By nine it is only parsley.', size: 1.25, paint: frost, glow: p => 0.16 * p.l, when: dawn, halo: ['#dcefff', 1.6, 0.3] },
  { id: 'hand-in-hand', of: 'chanterelle', name: 'Hand in hand', desc: 'Two chanterelles, one stem, no secrets left.', hint: 'Where the chanterelles stand close, two are standing closer.', size: 0.56, twin: 0.42, when: deep },
  { id: 'twin-caps', of: 'browncap', name: 'Twin caps', desc: 'They finish each other\'s sentences. Both are plain.', hint: 'On mossy ground, somebody is seeing double. It is you.', size: 0.46, twin: 0.34 },
  { id: 'two-faced-daisy', of: 'daisy', name: 'Two-headed daisy', desc: 'Loves you. Loves you not. Simultaneously.', hint: 'By a village path, a flower looking both ways before crossing.', size: 0.78, twin: 0.5, when: by('village', 70) },
  { id: 'four-clover', of: 'clover', name: 'Four-leaved clover', desc: 'Four. You checked twice.', hint: 'You will have to look down. For quite a while.', size: 0.4, make: clover4 },
  { id: 'full-moonbell', of: 'moonbell', name: 'Full moonbell', desc: 'Stayed up until it was the moon.', hint: 'Beside the Listening Stones, when even the owls have gone in.', size: 1, great: true, paint: petals('#ffd98a', '#fff6d8', '#ffffff'), glow: p => p.leaf ? 0.05 : 0.95, when: w => dark(w) * by('stones', 70)(w), halo: ['#fff0c0', 3, 0.15] },
  { id: 'tuesday-buttercup', of: 'buttercup', name: 'Tuesday buttercup', desc: 'Blue. Only on Tuesdays. It will not be drawn on why.', hint: 'You have been looking on the wrong day.', size: 0.6, paint: petals('#1a7fd0', '#5fd0ff', '#e6fbff'), when: w => w.day % 7 === 2 ? 5 : 0 },
]
const by1 = new Map(RARES.map(r => [r.id, r]))
export const rare = (id: string) => by1.get(id)

/** Four hearts on a stalk, with a few of the usual three round its feet. */
function clover4(d: number) {
  const s = new Sculpt(d), G = C('#2f8a34'), g2 = C('#8fd455'), hearts = (n: number, x: number, y: number, z: number, L: number, lean: number) => {
    s.tube([[x * 0.3, 0, z * 0.3], [x * 0.7, y * 0.6, z * 0.7], [x, y, z]], 0.013, (_u, t) => mix(C('#5f9a3a'), C('#a9cf5a'), t), { nu: 7, nv: 7, s: [0.35, 0.75, 0, 0] })
    for (let i = 0; i < n; i++) s.with(at(x, y, z, lean, i / n * Math.PI * 2 + 0.4, 0).multiply(at(0, 0, 0, 1.25, 0, 0)), () => { for (const q of [-1, 1]) s.leaf({ m: at(q * L * 0.12, 0, 0, 0, 0, q * -0.22), len: L, w: L * 0.36, bend: -0.35, belly: 1.7, tip: 0.35, fold: 0.1, veins: 5, vein: 0.35, nu: 8, nv: 12, col: (_u: number, v: number) => mix(mix(G, g2, v * 0.8), C('#e4f7c0'), ss(0.42, 0.5, v) * ss(0.64, 0.56, v) * 0.85), s: [0.35, 0.75, 0, 0] }) })
  }
  hearts(4, 0, 0.62, 0, 0.36, 0.12); for (const [x, y, z, L] of [[0.34, 0.28, 0.12, 0.17], [-0.3, 0.33, 0.16, 0.18], [0.05, 0.24, -0.36, 0.16], [-0.24, 0.2, -0.24, 0.14]]) hearts(3, x, y, z, L, 0.2)
  return s.fit(1).geometry()
}
const cache = new Map<string, Part[]>(), v3 = new THREE.Vector3()
/** One item's parts, as single shapes at unit size. */
function build(r: Rare, lod: 0 | 1 | 2 | 3): Part[] {
  const base = (r.beside ? soloParts : itemParts)(r.of, lod), box = new THREE.Box3(); for (const p of base) { p.geo.computeBoundingBox(); box.union(p.geo.boundingBox!) } const sz = box.getSize(new THREE.Vector3()), S = Math.max(sz.x, sz.y, sz.z)
  const out = r.make ? [{ geo: r.make([1, 0.5, 0.25, 0.12][lod]), mat: base[0].mat, wind: base[0].wind }] : base.map(p => {
    const g = p.geo.clone(), c = g.attributes.color, q = g.attributes.position, a = g.attributes.aSurf, stone = p.mat === gemMat; let lo = 9, hi = 0; const lum = (i: number) => c.getX(i) * 0.3 + c.getY(i) * 0.59 + c.getZ(i) * 0.11, green = (i: number) => c.getY(i) > c.getX(i) * 1.12 && c.getY(i) > c.getZ(i) * 1.25
    for (let i = 0; i < c.count; i++) if (!green(i)) { const l = lum(i); lo = Math.min(lo, l); hi = Math.max(hi, l) }
    for (let i = 0; i < c.count; i++) {
      const leaf = green(i), P = { x: q.getX(i) / S, y: (q.getY(i) - box.min.y) / sz.y, z: q.getZ(i) / S, l: leaf ? Math.min(1, lum(i) * 2) : Math.sqrt(Math.max(0, lum(i) - lo) / Math.max(1e-4, hi - lo)), leaf }
      if (r.paint) { const n = r.paint([c.getX(i), c.getY(i), c.getZ(i)], P); c.setXYZ(i, n[0], n[1], n[2]) } if (r.glow && !stone) a.setZ(i, r.glow(P))
    }
    if (r.squat) g.scale(r.squat, 1, r.squat); return { geo: g, mat: p.mat, wind: p.wind }
  })
  let l: Part[] = out; const add = (m: THREE.Matrix4, src: Part[]) => { l = l.concat(src.map(p => ({ ...p, geo: p.geo.clone().applyMatrix4(m) }))) }
  if (r.twin) { const t = r.twin, two = out; l = []; add(at(-t * 0.5, 0, 0, 0, 0.3, 0.2), two); add(at(t * 0.5, -0.02, 0.02, 0, 0.9, -0.22, 0.9), two) }
  // one unit on its longest side, standing on the ground
  const b = new THREE.Box3(); for (const p of l) { p.geo.computeBoundingBox(); b.union(p.geo.boundingBox!) } b.getSize(v3); const k = 1 / Math.max(v3.x, v3.y, v3.z), m = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2))
  for (const p of l) { p.geo.applyMatrix4(m); p.geo.computeBoundingSphere(); p.geo.name = `rare:${r.id}:${lod}` } return l
}
export function rareParts(id: string, lod: 0 | 1 | 2 | 3 = 0): Part[] { const k = `${id}:${lod}`; let r = cache.get(k); if (!r) cache.set(k, r = build(by1.get(id)!, lod)); return r }
const group = (l: Part[], f: (m: THREE.Mesh) => void = () => {}) => { const g = new THREE.Group(); for (const p of l) { const m = new THREE.Mesh(p.geo, p.mat); m.castShadow = m.receiveShadow = true; f(m); g.add(m) } return g }
/** Alone, for the hand and the world. */
export const rareModel = (id: string, lod: 0 | 1 = 0) => group(rareParts(id, lod))
/** For pictures: the giants bring an everyday one along. */
function portrait(r: Rare) { const g = group(rareParts(r.id, 0)); if (!r.beside) return g; const k = 0.27, s = group(itemParts(r.of, 1)); s.scale.setScalar(k); s.position.set(0.44, 0, 0.36); s.rotation.y = 0.5; g.children.forEach(m => m.position.x -= 0.1); g.add(s); return g }

for (const r of RARES) rareOf[r.id] = r.of
extraParts.push((id, lod) => by1.has(id) ? rareParts(id, lod) : null)
export function rareDefs(get: (id: string) => ItemDef): ItemDef[] {
  return RARES.map(r => { const o = get(r.of); return { ...o, id: r.id, name: r.name, desc: r.desc, value: Math.max(r.great ? 160 : 60, Math.round(o.value * (r.great ? 9 : 5))), rarity: 3, growsInto: o.growsInto && r.id, tags: [...(o.tags ?? []).filter(t => t !== 'wild'), 'rare', ...(r.great ? ['great'] : []), ...(r.arms ? ['giant'] : []), ...(r.halo ? ['glow'] : [])], build: () => portrait(r) } })
}
