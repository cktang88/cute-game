/** A painted wooden fish on a tall pole, turning with the wind: here one can fish. It stands behind every rod and is seen over reeds and boulders. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { settings } from '../core/settings.ts'
import { bake } from './bake.ts'
export interface Sign { at: THREE.Vector3; /** close: somebody fishes here, and it would stand before the lens */ tick(close?: boolean): void }
const HIGH = 3.7, PAINT = [['#c8402c', '#f2e3bd'], ['#1f6f78', '#f2e3bd'], ['#d99a26', '#7a2f22'], ['#2f5f8f', '#f0d9a0'], ['#a8325a', '#f2e3bd']]
let wood: THREE.MeshStandardMaterial[] = []
const mat = (c: string) => { let m = wood.find(m => m.name === c); if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }); m.name = c; wood.push(m) } return m }
/** Carved out of a board, 1.25 m long, nose to +z: body, back fin and tail in one outline, the paint on both faces. */
function fish(i: number) {
  const [a, b] = PAINT[i % PAINT.length], out: THREE.Mesh[] = [], plate = (pts: number[][], c: string, d: number, curve = true) => { const s = new THREE.Shape(); if (curve) { s.moveTo(pts[0][0], pts[0][1]); s.splineThru([...pts.slice(1), pts[0]].map(p => new THREE.Vector2(p[0], p[1]))) } else s.setFromPoints(pts.map(p => new THREE.Vector2(p[0], p[1]))); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -d / 2); g.rotateY(-Math.PI / 2); out.push(new THREE.Mesh(g, mat(c))) }
  plate([[0.6, 0.01], [0.42, 0.15], [0.12, 0.2], [-0.2, 0.13], [-0.4, 0.045], [-0.4, -0.045], [-0.2, -0.13], [0.12, -0.19], [0.42, -0.14]], a, 0.05)
  plate([[-0.36, 0.04], [-0.66, 0.24], [-0.57, 0], [-0.66, -0.24], [-0.36, -0.04]], b, 0.034, false); plate([[0.24, 0.17], [0.02, 0.33], [-0.18, 0.12]], b, 0.034, false); plate([[0.1, -0.17], [-0.06, -0.3], [-0.14, -0.13]], b, 0.034, false)
  for (const [x, h] of [[0.2, 0.15], [0.05, 0.165], [-0.1, 0.13]]) plate([[x + 0.03, h], [x + 0.07, 0], [x + 0.03, -h], [x - 0.02, -h], [x + 0.02, 0], [x - 0.02, h]], b, 0.064, false)
  const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.09, 16).rotateZ(Math.PI / 2), mat('#f4ecd6')), dot = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.1, 12).rotateZ(Math.PI / 2), mat('#1c2422')); eye.position.set(0, 0.045, 0.41); dot.position.copy(eye.position); out.push(eye, dot); return out
}
export function makeSign(ctx: Ctx, x: number, y: number, z: number, i: number): Sign {
  const g = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, HIGH + 0.4, 9, 6), mat('#8a6a4a')), p = pole.geometry.attributes.position; for (let k = 0; k < p.count; k++) { const h = p.getY(k); p.setX(k, p.getX(k) + 0.03 * Math.sin(h * 1.7 + i * 2)); p.setZ(k, p.getZ(k) + 0.025 * Math.cos(h * 1.3 + i)) } pole.geometry.computeVertexNormals(); pole.position.y = HIGH / 2 - 0.2
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), mat('#c79a45')); knob.position.set(0.03 * Math.sin(HIGH / 2 * 1.7 + i * 2), HIGH + 0.36, 0); const spike = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.56, 8), mat('#4b4f52')); spike.position.set(knob.position.x, HIGH + 0.1, 0); const bands = [0.55, 0.72].map(h => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.053, 0.055, 0.07, 10), mat(PAINT[i % PAINT.length][0])); m.position.set(0.03 * Math.sin((h - HIGH / 2) * 1.7 + i * 2), h * 1.6, 0); return m })
  const post = bake([pole, knob, spike, ...bands]), vane = bake(fish(i)); vane.position.set(knob.position.x, HIGH + 0.1, 0); g.add(post, vane); g.position.set(x, y, z); g.name = 'fish-sign'; const W = ctx.spaces.world; W.scene.add(g); W.colliders.add({ kind: 'circle', x, z, r: 0.09, y0: y - 1, y1: y + HIGH })
  return { at: g.position, tick(close = false) { const c = ctx.cam.camera.position, d = Math.hypot(c.x - x, c.z - z); g.visible = d < 170 && !(close && d < 9); if (!g.visible) return; const t = settings.reducedMotion ? 0 : ctx.time; vane.rotation.y = 0.9 + i * 0.7 + 0.35 * Math.sin(t * 0.31 + i * 2) + 0.12 * Math.sin(t * 0.9 + i) } }
}
