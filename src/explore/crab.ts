/** The crabs of the Saltings: mitten claws, eyes on stalks, and an old lamp where others wear a shell. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { Batch, type P3 } from './kit.ts'
import { uber } from './material.ts'

/** Looks along +z. Height about 0.6 m times `s`. `house`: a ship's lamp on its back, or bare. */
export function crab(seed: number, s: number, col: string, house: 'lamp' | 'bare' = 'lamp') {
  const g = new THREE.Group(), body = new THREE.Group(), q = new Batch(seed), dark = '#8e3a28', pale = '#f1cfa8'; g.scale.setScalar(s); g.add(body); g.name = 'crab'
  q.use('plain', col, { rough: .45, v: .03 }); q.blob(.27, .155, .2, 0, .24, .04, { d: 5, amp: .03 }); q.use('plain', pale, { rough: .6, v: .02 }); q.blob(.22, .1, .165, 0, .18, .06, { d: 4, amp: 0 })
  for (const e of [-1, 1]) { q.use('plain', col, { rough: .5 }); q.tube([[e * .09, .32, .15], [e * .105, .4, .18], [e * .11, .455, .185]], .022, 6); q.use('plain', '#15120f', { rough: .06, v: 0 }); q.ball(.062, e * .112, .49, .19, 1, 3); q.use('glow', '#ffffff', { em: .8, v: 0 }); q.ball(.018, e * .112 - .02, .515, .238, 1, 1); q.ball(.009, e * .112 + .022, .478, .246, 1, 1); q.use('plain', '#ef9f86', { v: 0 }); q.blob(.035, .018, .012, e * .15, .25, .2, { d: 2, amp: 0 }) }
  q.use('plain', dark, { v: 0 }); q.tube([[-.035, .235, .238], [0, .222, .245], [.035, .235, .238]], .007, 5)
  if (house === 'lamp') { q.push(0, .3, -.13, 0, -.38); q.use('metal', '#4b5a55', { rough: .5, v: .06 }); q.lathe([[0, 0], [.17, 0], [.19, .04], [.17, .08], [.15, .08]], 0, 0, 0, 16); q.lathe([[.17, .34], [.19, .37], [.1, .47], [.05, .5], [0, .51]], 0, 0, 0, 16); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; q.beam([Math.cos(a) * .165, .06, Math.sin(a) * .165], [Math.cos(a) * .165, .36, Math.sin(a) * .165], .018, .018) } q.tube(Array.from({ length: 9 }, (_, i) => [Math.cos(i / 8 * Math.PI) * .07, .49 + Math.sin(i / 8 * Math.PI) * .09, 0] as P3), .012, 5); q.use('glow', '#ffd08a', { em: .7, v: .02 }); q.lathe([[0, .08], [.13, .08], [.145, .2], [.13, .34], [0, .34]], 0, 0, 0, 14); q.pop() }
  const m = q.mesh(uber); body.add(m)
  const leg = (side: number, k: number) => { const b = new Batch(seed + 10 + k), l = new THREE.Group(); b.use('plain', k % 2 ? col : dark, { rough: .5, v: .04 }); b.tube([[0, 0, 0], [side * .13, .07, 0], [side * .23, -.04, .01], [side * .26, -.17, .02]], t => .034 - .02 * t, 6); l.add(b.mesh(uber)); l.position.set(side * .19, .19, .1 - k * .085); body.add(l); return l }
  const legs = [-1, 1].flatMap(e => [0, 1, 2].map(k => leg(e, k)))
  const claws = [-1, 1].map(e => { const b = new Batch(seed + 30 + e), c = new THREE.Group(), z = e > 0 ? 1.15 : .92; b.use('plain', col, { rough: .42, v: .03 }); b.tube([[0, 0, 0], [e * .07, -.01, .08], [e * .06, .03, .17]], .035, 7); b.blob(.085 * z, .075 * z, .11 * z, e * .05, .06, .24, { d: 4, amp: .02 }); b.use('plain', pale, { rough: .5 }); b.blob(.035 * z, .03 * z, .075 * z, e * .05 - .035, .075, .34, { d: 3, amp: 0 }); b.blob(.03 * z, .025 * z, .06 * z, e * .05 + .035, .05, .335, { d: 3, amp: 0 }); c.add(b.mesh(uber)); c.position.set(e * .2, .23, .13); body.add(c); return c })
  let up = 0, ph = seed % 7
  return { g, body, wave() { up = 1.6 }, /** run: 0 stands, 1 goes sideways at full tilt */ step(c: Ctx, dt: number, run: number) {
    ph += dt * (run ? 16 : 0); up = Math.max(0, up - dt); const t = c.time + seed; body.position.y = run ? Math.abs(Math.sin(ph)) * .025 : Math.sin(t * 1.7) * .006; body.rotation.z = run ? Math.sin(ph) * .05 : 0
    legs.forEach((l, i) => { l.rotation.z = run ? Math.sin(ph + i * 2.1) * .35 : Math.sin(t * .8 + i) * .02; l.rotation.y = run ? Math.cos(ph + i * 2.1) * .3 : 0 }); claws.forEach((l, i) => { l.rotation.x = -.15 - (i ? Math.min(1, up * 3) * (.9 + Math.sin(t * 14) * .25) : 0) + Math.sin(t * 1.3 + i * 2) * .07; l.rotation.y = Math.sin(t * .9 + i) * .06 }) } }
}
