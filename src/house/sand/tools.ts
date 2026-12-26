/** The moulds one holds in the paw, the small things one makes on the spot, and the pictures in the tray: all of them made of the sand itself. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Ctx } from '../../core/types.ts'
import { type Mould, type Op, Field, FORM, isMould, SIZE } from './field.ts'
import { sandMaterial } from './look.ts'

export function skinOf(f: Field, into = new THREE.BufferGeometry()) {
  const q = f.gather(); into.setAttribute('position', new THREE.BufferAttribute(q.P, 3)); into.setAttribute('normal', new THREE.BufferAttribute(q.N, 3)); into.setAttribute('aSand', new THREE.BufferAttribute(q.A, 2)); into.setIndex(new THREE.BufferAttribute(q.I, 1)); into.computeBoundingSphere(); return into
}
const TIN: Record<Mould, string> = { tower: '#c8412f', keep: '#2f6f9f', wall: '#d99a2b', gate: '#3d8a6a', stair: '#8a5aa0', dome: '#d8d2c0', house: '#c96a3a', spire: '#3a8f9a' }, shells = new Map<Mould, THREE.Group>()
/** Painted tin, a finger thicker than what comes out of it, with a wire handle hanging at the rim. It stands as it is pressed: upside down. */
export function shell(k: Mould) {
  let g = shells.get(k); if (g) return g; g = new THREE.Group(); const [w, h, d] = SIZE[k], f = new Field(0.014, () => -1, Math.hypot(w, d) + 0.06, h + 0.08), F = FORM[k]
  f.shape((x, y, z) => Math.max(F(x, y, z) - 0.011, 0.004 - y)); f.skin(); const tin = new THREE.MeshStandardMaterial({ color: TIN[k], roughness: 0.34, metalness: 0.12, envMapIntensity: 1.1 }), geo = skinOf(f), m = new THREE.Mesh(geo, tin); m.castShadow = true; g.add(m)
  const wire = new THREE.MeshStandardMaterial({ color: '#8d8a80', roughness: 0.35, metalness: 0.8 }), r = Math.max(w, d) + 0.012, a = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0045, 6, 36, Math.PI), wire); a.position.y = 0.022; a.rotation.x = 1.25; a.scale.z = 1; g.add(a); shells.set(k, g); return g
}
/** A little of what each tool does, for its picture. */
const show: Record<string, Op[]> = (() => {
  const o = (k: Op['k'], x = 0, y = 0, z = 0, a = 0, x2: Partial<Op> = {}): Op => ({ k, x, y, z, a, f: 1, s: 3 + x * 9 + z * 5, ...x2 })
  return { window: [o('keep'), o('window', 0, 0.2, 0.215)], door: [o('keep'), o('door', 0, 0.01, 0.225)], crenel: [o('wall', 0, 0, 0), o('crenel', 0, 0.2, 0)], line: [o('keep'), o('line', -0.02, 0.1, 0.225), o('line', 0.03, 0.17, 0.222), o('line', -0.03, 0.24, 0.219)], scoop: [o('dome'), o('scoop', 0.07, 0.13, 0.1)], pat: [o('scoop', 0, 0.036, 0.1), o('scoop', 0.045, 0.036, 0.125), o('scoop', -0.045, 0.036, 0.125), o('scoop', -0.15, 0.04, 0.01), o('scoop', -0.055, 0.04, -0.055), o('scoop', 0.055, 0.04, -0.055), o('scoop', 0.15, 0.04, 0.01)], take: [o('keep'), o('scoop', 0.2, 0.36, 0.2), o('scoop', 0.12, 0.38, 0.22), o('scoop', 0.22, 0.3, 0.14), o('scoop', 0.2, 0.33, 0.06), o('heap', 0.3, 0, 0.3, 0, { f: 0.4 })], heap: [o('heap', 0, 0, 0), o('heap', 0, 0.09, 0), o('heap', 0.02, 0.17, 0), o('heap', 0, 0.24, 0.01)], drip: [o('drip', 0, 0, 0, 0, { f: 0.75 }), o('drip', 0.13, 0, 0.05, 0, { f: 0.4 }), o('drip', -0.12, 0, 0.07, 0, { f: 0.3 })], dig: [o('dig', 0, 0, 0, 0, { p: [-0.3, 0, 0.02, -0.1, 0, 0.1, 0.12, 0, 0.06, 0.3, 0, -0.06] })] }
})()
let icons: THREE.MeshStandardMaterial | null = null
/** Pictures of the tools come from the same place as those of all other things: ctx.items.icon('sand:tower'). */
export function pictures(ctx: Ctx) {
  ctx.items.family('sand:', id => { const k = id.slice(5); if (!isMould(k as Mould) && !show[k] && !FREE[k]) return null; return { id, name: k, category: 'decor', desc: '', value: 0, rarity: 0, color: '#e0c48c', build: () => { const g = new THREE.Group(); if (FREE[k]) { g.add(free(k)); return g } const f = new Field(0.016, () => k === 'dig' || k === 'heap' || k === 'pat' || k === 'take' ? 0 : -0.04, 0.46, 0.5); for (const o of isMould(k as Mould) ? [{ k: k as Mould, x: 0, y: 0, z: 0, a: 0, f: 1, s: 4 }] : show[k]) f.add(o); f.skin(); icons ??= sandMaterial(); icons.userData.u.uDry.value = 0.75; const m = new THREE.Mesh(skinOf(f), icons); m.scale.setScalar(2.2); g.add(m); return g } } })
}
/** Things nobody has to have picked up: a scrap of cloth on a twig, a stub of candle, two or three sticks across a moat. */
export const FREE: Record<string, { name: string; tip: string }> = { flag: { name: 'Flag', tip: 'A twig and a scrap of cloth' }, candle: { name: 'Candle', tip: 'Lit when it gets dark' }, bridge: { name: 'Bridge', tip: 'Lies across a moat' } }
const COLS = ['#c8412f', '#2f6f9f', '#d99a2b', '#3d8a6a', '#e8dcc0', '#8a5aa0']
/** Plain small things share one coat; its colours are in the points. */
export const BITS = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), GLOW = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true }); BITS.name = 'sand bits'; GLOW.name = 'sand flames'
const dyed = (g: THREE.BufferGeometry, c: string, k = 1) => { g = g.index ? g.toNonIndexed() : g; const q = new THREE.Color(c).multiplyScalar(k), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) q.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g }
export function free(k: string, seed = 0): THREE.Object3D {
  const g = new THREE.Group(), one = (l: THREE.BufferGeometry[], m: THREE.Material = BITS) => { const e = new THREE.Mesh(mergeGeometries(l), m); e.castShadow = m === BITS; e.receiveShadow = m === BITS; g.add(e) }
  if (k === 'flag') {
    const n = 8, c = new THREE.BufferGeometry(), P: number[] = [], I: number[] = []; for (let i = 0; i <= n; i++) { const u = i / n, w = 0.036 * (1 - u * 0.92); for (const v of [-1, 1]) P.push(0.004 + u * 0.115, 0.142 + v * w - u * 0.008, Math.sin(u * 5 + seed) * 0.011 * u); if (i < n) I.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3) }
    c.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); c.setIndex(I); const flat = c.toNonIndexed(); flat.computeVertexNormals(); one([dyed(new THREE.CylinderGeometry(0.0035, 0.0045, 0.21, 6).translate(0, 0.08, 0), '#8f7a5e'), dyed(flat, COLS[Math.floor(seed) % COLS.length])]); return g }
  if (k === 'candle') { one([dyed(new THREE.CylinderGeometry(0.013, 0.0145, 0.055, 12).translate(0, 0.0235, 0), '#efe3c8'), dyed(new THREE.CylinderGeometry(0.001, 0.001, 0.01, 5).translate(0, 0.055, 0), '#2b221b')]); one([dyed(new THREE.SphereGeometry(0.0062, 8, 8).scale(1, 2.1, 1).translate(0, 0.068, 0), '#ffb347', 5)], GLOW); return g }
  one([0, 1, 2].map(i => dyed(new THREE.CylinderGeometry(0.009 + i % 2 * 0.003, 0.012, 0.34 - i * 0.02, 7).rotateX(Math.PI / 2).rotateY((i - 1) * 0.07).translate((i - 1) * 0.024, 0.008 + i % 2 * 0.004, 0), i % 2 ? '#a3937a' : '#8f7a5e'))); return g
}
/** Standing on its blade, the grip 0.74 up. */
export function spade() {
  const s: THREE.BufferGeometry[] = [dyed(new THREE.CylinderGeometry(0.014, 0.014, 0.62, 10).translate(0, 0.42, 0), '#c8a06a'), dyed(new THREE.CapsuleGeometry(0.017, 0.11, 4, 10).rotateZ(Math.PI / 2).translate(0, 0.735, 0), '#b5442f')], blade = new THREE.Shape(); blade.moveTo(-0.075, 0.12); blade.lineTo(0.075, 0.12); blade.lineTo(0.07, -0.02); blade.quadraticCurveTo(0.05, -0.1, 0, -0.12); blade.quadraticCurveTo(-0.05, -0.1, -0.07, -0.02); s.push(dyed(new THREE.ExtrudeGeometry(blade, { depth: 0.006, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2 }).translate(0, 0, -0.003), '#2f6f9f')); const m = new THREE.Mesh(mergeGeometries(s), BITS); m.castShadow = m.receiveShadow = true; return m
}
export function bucketAndSpade() {
  const g = new THREE.Group(), b = shell('tower').clone(), m = spade()
  b.position.set(0, 0.12, 0); b.rotation.set(0.2, 0.4, 1.35); m.position.set(0.34, 0.0, 0.12); m.rotation.set(-0.28, 0.5, 0.14); g.add(b, m); return g
}
/** Everything stuck on a castle in as few pieces as the coats allow. */
export function fuse(all: THREE.Object3D[], into: THREE.Group) {
  const by = new Map<string, { m: THREE.Material; l: THREE.BufferGeometry[]; cast: boolean }>()
  for (const o of all) { o.updateMatrixWorld(true); o.traverse(q => { const e = q as THREE.Mesh; if (!e.isMesh || !e.visible || Array.isArray(e.material)) return; let m = e.material as THREE.MeshStandardMaterial, g = e.geometry.clone().applyMatrix4(e.matrixWorld); if (g.userData.lodFull && g.index) g.setIndex(new THREE.BufferAttribute(g.index.array.slice(0, g.userData.lodFull), 1))
    if (m.isMeshStandardMaterial && m !== BITS && !m.map && !m.normalMap && !m.transparent && !(m as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial && m.type === 'MeshStandardMaterial' && !m.vertexColors && !Object.hasOwn(m, 'onBeforeCompile')) { g = dyed(g, '#' + m.color.getHexString()); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(a)) g.deleteAttribute(a); m = BITS }
    const key = m.uuid + Object.keys(g.attributes).sort().join() + !!g.index, b = by.get(key) ?? { m, l: [], cast: e.castShadow }; b.l.push(g); by.set(key, b) }) }
  for (const b of by.values()) { const g = b.l.length > 1 ? mergeGeometries(b.l) : b.l[0]; if (!g) continue; const e = new THREE.Mesh(g, b.m); e.castShadow = b.m !== GLOW; e.receiveShadow = b.m !== GLOW; into.add(e) }
}
