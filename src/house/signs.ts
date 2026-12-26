/** A small painted board over every way through the house, with the name of the room behind it. One mesh, one picture for all of them. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { furn, home, toWorld } from './home.ts'
import { HOUSE, OPENINGS, OPP, SIDES, STAIR, openingsOn, owned, room, sideOrigin, type RoomId, type Side } from './plan.ts'
import { along, wallH } from './place.ts'
import { pictureMat } from './art.ts'
const W = 0.92, H = 0.23, D = 0.022, COLS = 2, ROWS = 8
let mesh: THREE.Mesh | null = null, had = '', tex: THREE.CanvasTexture | null = null, mat: THREE.Material | null = null
function paint() {
  const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = c.height = 1024; const w = c.width / COLS, h = c.height / ROWS; g.textAlign = 'center'; g.textBaseline = 'middle'
  HOUSE.forEach((r, i) => {
    const x = i % COLS * w, y = Math.floor(i / COLS) * h, t = r.name.replace(/^the /i, ''); g.fillStyle = '#f0e2c2'; g.fillRect(x, y, w, h); for (let k = 0; k < 26; k++) { g.fillStyle = k % 2 ? '#b9975a1c' : '#fff8e430'; g.fillRect(x, y + (k * 37 % 128), w, 1 + k % 3) } // brush marks
    g.strokeStyle = '#24463f'; g.lineWidth = 6; g.strokeRect(x + 10, y + 10, w - 20, h - 20); g.fillStyle = '#c9a35a'; for (const s of [29, w - 29]) { g.beginPath(); g.arc(x + s, y + h / 2, 6, 0, 7); g.fill() }
    let z = 74; do g.font = `400 ${z}px "Dela Gothic One", "Arial Black", sans-serif`; while (g.measureText(t).width > w - 92 && (z -= 2) > 20); g.fillStyle = '#1d3b35'; g.fillText(t, x + w / 2, y + h / 2 + 3)
  }); return c
}
/** Hangs them anew when rooms, walls or what hangs on them have changed. */
export function hangSigns() {
  const spots: { to: RoomId; x: number; y: number; z: number; r: number; k: number }[] = []
  for (const q of OPENINGS) if (q.b && owned.has(q.a) && owned.has(q.b)) for (const [from, to, side] of [[q.a, q.b, q.side], [q.b, q.a, OPP[q.side]]] as [RoomId, RoomId, Side][]) {
    const r = room(from), o = openingsOn(r, side).find(p => p.id === q.id); if (!o || o.mode === 'garden' || o.mode === 'window' || r.ceil === 'open' || r.ceil === 'glass') continue
    const y = o.head + 0.17, [ox, oz] = sideOrigin(r, side), a = SIDES[side].yaw, [x, z] = toWorld({ x: ox, z: oz, r: a }, o.u, 0.03); if (y + H > wallH(r, side, x, z) - 0.05) continue
    if (home.items.some(p => { const f = furn(p); return p.room === from && p.side === side && (f.kind === 'wall' || f.kind === 'window') && !home.lifted.has(p.u) && Math.abs(along(p) - o.u) < (f.size[0] + W) / 2 && p.y < y + H && p.y + f.size[1] > y })) continue // the picture was there first
    spots.push({ to, x, y, z, r: a, k: 1 })
  }
  if (owned.has('attic')) spots.push({ to: 'attic', x: STAIR.x0 + 0.03, y: 1.85, z: 1.68, r: Math.PI / 2, k: 0.62 })
  if (owned.has('cellar')) spots.push({ to: 'cellar', x: STAIR.x1 + 0.075, y: 1.5, z: -1.7, r: Math.PI / 2, k: 0.62 })
  const key = spots.map(s => `${s.to}${s.x.toFixed(2)},${s.y.toFixed(2)},${s.z.toFixed(2)}`).join(); if (key === had && mesh?.parent) return; had = key
  if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh = null } if (!spots.length) return
  if (!tex) { tex = new THREE.CanvasTexture(paint()); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; mat = pictureMat(tex, 0); void document.fonts?.load('74px "Dela Gothic One"').then(() => { tex!.image = paint(); tex!.needsUpdate = true }, () => {}) }
  const list = spots.map(s => {
    const g = new THREE.BoxGeometry(W * s.k, H * s.k, D), uv = g.attributes.uv, n = g.attributes.normal, i = HOUSE.findIndex(r => r.id === s.to), u0 = i % COLS / COLS, v0 = 1 - (Math.floor(i / COLS) + 1) / ROWS
    for (let j = 0; j < uv.count; j++) { const f = n.getZ(j) > 0.5; uv.setXY(j, u0 + (f ? uv.getX(j) : 0.008) / COLS, v0 + (f ? uv.getY(j) : 0.03) / ROWS) } // edges and back in the board's own paint
    return g.rotateY(s.r).translate(s.x, s.y + H * s.k / 2, s.z) })
  mesh = new THREE.Mesh(mergeGeometries(list), mat!); list.forEach(g => g.dispose()); mesh.name = 'house:signs'; mesh.receiveShadow = true; home.scene.add(mesh)
}
