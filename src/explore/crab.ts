/** The crabs of the Saltings: a round velvet body on four stumps, two mittens, and an old lamp where others wear a shell. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { Batch, type P3 } from './kit.ts'
import { uber } from './material.ts'

/** Looks along +z. Height about 0.6 m times `s`. `house`: a ship's lamp on its back, or bare. */
export function crab(seed: number, s: number, col: string, house: 'lamp' | 'bare' = 'lamp') {
  const g = new THREE.Group(), body = new THREE.Group(), q = new Batch(seed), pale = '#f6dfbe'; g.scale.setScalar(s); g.add(body); g.name = 'crab'
  q.use('plain', col, { rough: .75, v: .03 }); q.blob(.29, .165, .21, 0, .26, .03, { d: 9, amp: 0 }); for (const e of [-1, 1]) q.blob(.062, .06, .056, e * .084, .405, .14, { d: 5, amp: 0 })
  q.use('plain', pale, { rough: .8, v: .02 }); q.blob(.235, .105, .185, 0, .195, .035, { d: 8, amp: 0 })
  q.use('plain', '#f59f90', { rough: .85, v: 0 }); for (const e of [-1, 1]) q.blob(.03, .021, .014, e * .15, .262, .2, { d: 4, amp: 0 })
  q.use('plain', '#15120f', { rough: .06, v: 0 }); for (const e of [-1, 1]) q.blob(.046, .053, .03, e * .09, .402, .186, { d: 6, amp: 0 }); q.use('glow', '#ffffff', { em: .8, v: 0 }); for (const e of [-1, 1]) q.ball(.0135, e * .09 - .013, .423, .211, 1, 2)
  q.use('plain', '#6b2f22', { v: 0 }); q.tube(Array.from({ length: 9 }, (_, i) => { const t = i / 4 - 1; return [t * .038, .292 + .012 * t * t, .2415 - .004 * t * t] as P3 }), .0052, 5)
  if (house === 'lamp') { q.push(0, .3, -.13, 0, -.38); q.use('metal', '#4b5a55', { rough: .5, v: .06 }); q.lathe([[0, 0], [.17, 0], [.19, .04], [.17, .08], [.15, .08]], 0, 0, 0, 16); q.lathe([[.17, .34], [.19, .37], [.1, .47], [.05, .5], [0, .51]], 0, 0, 0, 16); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; q.beam([Math.cos(a) * .165, .06, Math.sin(a) * .165], [Math.cos(a) * .165, .36, Math.sin(a) * .165], .018, .018) } q.tube(Array.from({ length: 9 }, (_, i) => [Math.cos(i / 8 * Math.PI) * .07, .49 + Math.sin(i / 8 * Math.PI) * .09, 0] as P3), .012, 5); q.use('glow', '#ffd08a', { em: .7, v: .02 }); q.lathe([[0, .08], [.13, .08], [.145, .2], [.13, .34], [0, .34]], 0, 0, 0, 14); q.pop() }
  const m = q.mesh(uber); body.add(m)
  const leg = (side: number, k: number) => { const b = new Batch(seed + 10 + k), l = new THREE.Group(); b.use('plain', col, { rough: .75, v: .03 }); b.tube([[0, .02, 0], [side * .012, -.06, 0], [side * .014, -.11, 0]], .06, 10); b.use('plain', pale, { rough: .8 }); b.blob(.066, .04, .07, side * .014, -.125, .006, { d: 5, amp: 0 }); l.add(b.mesh(uber)); l.position.set(side * .2, .17, k ? -.09 : .1); body.add(l); return l }
  const legs = [-1, 1].flatMap(e => [0, 1].map(k => leg(e, k)))
  const claws = [-1, 1].map(e => { const b = new Batch(seed + 30 + e), c = new THREE.Group(), z = e > 0 ? 1.12 : .95; b.use('plain', col, { rough: .75, v: .03 }); b.tube([[0, 0, 0], [e * .05, -.005, .05], [e * .06, .02, .1]], .045, 9); b.blob(.074 * z, .07 * z, .085 * z, e * .055, .035, .16, { d: 6, amp: 0 }); b.use('plain', pale, { rough: .8 }); b.tube([[e * .085, .06, .17], [e * .09, .115, .175], [e * .078, .165, .18]], t => (.043 - .014 * t) * z, 9); b.ball(.029 * z, e * .078, .165, .18, 1, 2); b.tube([[e * .03, .06, .18], [e * .022, .1, .185], [e * .03, .135, .19]], t => (.036 - .011 * t) * z, 9); b.ball(.025 * z, e * .03, .135, .19, 1, 2); c.add(b.mesh(uber)); c.position.set(e * .23, .22, .09); body.add(c); return c })
  let up = 0, ph = seed % 7
  return { g, body, wave() { up = 1.6 }, /** run: 0 stands, 1 goes sideways at full tilt */ step(c: Ctx, dt: number, run: number) {
    ph += dt * (run ? 11 : 0); up = Math.max(0, up - dt); const t = c.time + seed; body.position.y = run ? Math.abs(Math.sin(ph)) * .025 : Math.sin(t * 1.7) * .006; body.rotation.z = run ? Math.sin(ph) * .05 : 0
    legs.forEach((l, i) => { l.rotation.z = run ? Math.sin(ph + (i === 1 || i === 2 ? Math.PI : 0)) * .3 : 0; l.position.y = .16 + (run ? Math.max(0, Math.cos(ph + (i === 1 || i === 2 ? Math.PI : 0))) * .025 : 0) }); claws.forEach((l, i) => { l.rotation.x = -.15 - (i ? Math.min(1, up * 3) * (.9 + Math.sin(t * 14) * .25) : 0) + Math.sin(t * 1.3 + i * 2) * .07; l.rotation.y = Math.sin(t * .9 + i) * .06 }) } }
}
