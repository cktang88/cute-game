/** Pictures for the tray: ears, tails and things as they really look, made by the same code. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { Body, type Lump, type Op, skin } from './shape.ts'
import { snowMaterial } from './look.ts'
import { SCARVES, thing, THINGS } from './things.ts'

export const LUMPS: Record<Lump, { name: string; tip: string }> = { point: { name: 'Pointed ear', tip: 'Foxes and cats' }, long: { name: 'Long ear', tip: 'Rabbits, chiefly' }, round: { name: 'Round ear', tip: 'Bears, and mice' }, muzzle: { name: 'Muzzle', tip: 'Where a nose sits better' }, brush: { name: 'Brush', tip: 'A fox is not finished without' }, snout: { name: 'Snout', tip: 'Drawn out to a point. Foxes insist' }, stub: { name: 'Stub tail', tip: 'Or a cheek' }, paw: { name: 'Paw', tip: 'Arms and feet' }, dent: { name: 'Thumb', tip: 'Presses a hollow' } }
let mat: THREE.MeshStandardMaterial | null = null
export function pictures(ctx: Ctx) {
  ctx.items.family('snow:', id => { const k = id.slice(5); if (!(k in LUMPS) && !(k in THINGS)) return null; return { id, name: k, category: 'decor', desc: '', value: 0, rarity: 0, color: '#b9cfe0', build: () => {
    const g = new THREE.Group(), lump = k in LUMPS, t = THINGS[k], q0 = [0, 0, 0, 1], ball = { x: 0, y: 0.3, z: 0, r: 0.24, q: q0, s: 3, w: '' }, white = (ops: Op[], c = 0.014) => { const s = skin(new Body({ balls: [ball], ops, gx: 0, gz: 0 }), c), o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(s.P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(s.N, 3)); o.setAttribute('aSnow', new THREE.BufferAttribute(s.A, 2)); o.setIndex(new THREE.BufferAttribute(s.I, 1)); mat ??= snowMaterial(); g.add(new THREE.Mesh(o, mat)) }
    const op = (t: Op['t'], n: number[], a = 0, k = 1.25): Op => ({ t, id: '', x: n[0] * 0.24, y: 0.3 + n[1] * 0.24, z: n[2] * 0.24, n, a, k })
    if (lump) { const l = k as Lump; white(l === 'point' || l === 'long' || l === 'round' ? [op(l, [-0.42, 0.85, 0.3]), op(l, [0.42, 0.85, 0.3])] : l === 'brush' ? [op(l, [0.8, -0.2, 0.55])] : l === 'snout' ? [op(l, [0.35, 0, 0.94])] : l === 'stub' ? [op(l, [0.7, 0.1, 0.7])] : l === 'paw' ? [op(l, [-0.5, -0.2, 0.84]), op(l, [0.5, -0.2, 0.84])] : [op(l, [0, 0, 1])]) }
    else if (k.startsWith('scarf-') && SCARVES[k.slice(6)]) { white([], 0.02); g.add(thing(ctx, { t: 'thing', id: k, x: 0, y: 0.3, z: 0.24, n: [0, 0, 1], a: 0, k: 1 }, new Body({ balls: [ball], ops: [], gx: 0, gz: 0 }))) }
    else { const m = thing(ctx, { t: 'thing', id: k, x: 0, y: 0, z: 0, n: t.on === 'top' ? [0, 1, 0] : [0.55, 0.25, 0.8], a: 0.3, k: 1 }, new Body({ balls: [], ops: [], gx: 0, gz: 0 })); g.add(m) }
    const b = new THREE.Box3().setFromObject(g), s = b.getSize(new THREE.Vector3()), f = 0.8 / Math.max(s.x, s.y, s.z); g.scale.setScalar(f); g.position.copy(b.getCenter(new THREE.Vector3())).multiplyScalar(-f); g.position.y += s.y * f / 2; const w = new THREE.Group(); w.add(g); return w } } })
}
