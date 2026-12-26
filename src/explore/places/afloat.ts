// Paper lanterns on the lake. By day they lie moored in a huddle at the pier; at dusk Osric lets them go, and they wander out over the water until morning.
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { heightAt, POIS } from '../../world/layout.ts'
import { Batch, Place, rgb } from '../kit.ts'
import { uber } from '../material.ts'
import { glows } from '../fx.ts'

export function afloat(ctx: Ctx) {
  const q = POIS.find(p => p.id === 'pier')!, p = new Place(ctx, 'afloat', q.x, q.z, 8501, 230, 230), N = 14, b = new Batch(8502)
  b.use('wood', '#8a6a48', { v: .05 }); b.lathe([[0, -.05], [.26, -.05], [.3, .02], [.27, .05], [0, .05]], 0, 0, 0, 14); b.use('glow', '#ffc987', { em: -1.5, v: .02 }); b.lathe([[0, .05], [.15, .05], [.21, .18], [.215, .32], [.16, .47], [0, .47]], 0, 0, 0, 12)
  b.use('wood', '#5a4434'); for (const [r, y] of [[.158, .06], [.226, .25], [.165, .47]] as const) b.lathe([[r, y - .012], [r + .014, y], [r, y + .012]], 0, 0, 0, 12); b.lathe([[.07, .47], [.165, .475], [.165, .485], [.07, .49]], 0, 0, 0, 12)
  const mesh = new THREE.InstancedMesh(b.mesh(uber).geometry, uber, N); mesh.castShadow = false; mesh.frustumCulled = false; mesh.name = 'afloat'; p.attach(mesh)
  const halo = glows(N), C = rgb('#ffb867'); p.attach(halo.mesh)
  // where each one ends up: off the pier's head and along the far bank, always over water deep enough to float in
  const deep = (x: number, z: number) => heightAt(x, z) < -.7 && Math.hypot(x - 104, z + 66) > 6, out: [number, number][] = []; for (let i = 0; out.length < N && i < 900; i++) { const a = i * 2.39996, r = 9 + Math.sqrt(i) * 2.1, x = 66 + Math.cos(a) * r * 1.2, z = -42 + Math.sin(a) * r * .8; if (deep(x, z) && deep(x + 1.6, z) && deep(x, z + 1.6) && deep(x - 1.6, z - 1.6) && !out.some(o => Math.hypot(o[0] - x, o[1] - z) < 7)) out.push([x, z]) }
  let home: [number, number] = [q.x + 14, q.z - 8]; for (let i = 0; i < 400; i++) { const a = i * 2.39996, r = 3 + Math.sqrt(i) * .5, x = q.x + 8 + Math.cos(a) * r, z = q.z - 6 + Math.sin(a) * r; if (deep(x, z) && deep(x + 1.4, z) && deep(x, z + 1.4) && deep(x - 1.4, z) && deep(x, z - 1.4) && ![...ctx.spaces.world.colliders].some(c => Math.hypot(c.x - x, c.z - z) < 1.8 + (c.kind === 'circle' ? c.r : Math.hypot(c.hx, c.hz)))) { home = [x, z]; break } }
  const m = new THREE.Matrix4(), v = new THREE.Vector3(), s1 = new THREE.Vector3(1, 1, 1), e = new THREE.Euler(), u = new THREE.Quaternion()
  p.movers.push(c => {
    const h = c.clock.hour, t = c.time, night = Math.min(1, c.clock.night * 1.6)
    for (let i = 0; i < N; i++) { const lag = i / N * .7, k0 = h > 12 ? (h - 18.3 - lag) / 1.6 : 1 - (h - 4.6 - lag) / 1.4, k = k0 <= 0 ? 0 : k0 >= 1 ? 1 : k0 * k0 * (3 - 2 * k0), o = out[i] ?? home, a = i * 2.4, hx = home[0] + Math.cos(a) * (.3 + Math.sqrt(i) * .3), hz = home[1] + Math.sin(a) * (.3 + Math.sqrt(i) * .3)
      const x = hx + (o[0] + Math.sin(t * .05 + i * 1.7) * 1.5 - hx) * k, z = hz + (o[1] + Math.cos(t * .041 + i * 2.3) * 1.5 - hz) * k, y = Math.sin(t * 1.1 + i * 1.9) * .025
      v.set(x - p.ox, y, z - p.oz); e.set(Math.sin(t * .9 + i) * .045, i + t * .04, Math.cos(t * .8 + i * 2) * .045); mesh.setMatrixAt(i, m.compose(v, u.setFromEuler(e), s1)); halo.set(i, v.x, y + .28, v.z, .95, C, night * (.42 + .06 * Math.sin(t * 2.3 + i * 2))) }
    mesh.instanceMatrix.needsUpdate = true; halo.mesh.visible = night > .02; halo.flush()
  })
  p.finish()
}
