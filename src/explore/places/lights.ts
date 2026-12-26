// Lamps along the main paths, wherever the way would be dark between two places, and the moths that come to them.
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { heightAt, pathCurves, pathDist, rng } from '../../world/layout.ts'
import { clearGround, treeList } from '../../world/flora/api.ts'
import { type Lamp, lamps, Place } from '../kit.ts'
import * as A from '../arch.ts'
import { LANE_OF, posts } from '../lanes.ts'
import { toadstool } from './tree.ts'

const GAP = 15, HUES = ['#e8638c', '#f3c04e', '#8f6fd0', '#f0e6f2']
export function pathLights(ctx: Ctx) {
  const r = rng(7117), cells = new Map<string, Place>(), lit = lamps.filter(l => l.power >= .5).map(l => [l.x, l.z] as [number, number]), cols = [...ctx.spaces.world.colliders], trees = treeList()
  const cell = (x: number, z: number) => { const i = Math.round(x / 70), j = Math.round(z / 70), k = `${i},${j}`; let p = cells.get(k); if (!p) cells.set(k, p = new Place(ctx, 'lights ' + k, i * 70, j * 70, 7200 + i * 31 + j, 210, 70)); return p }
  const free = (x: number, z: number) => { const h = heightAt(x, z); return h > .5 && Math.abs(heightAt(x + .5, z) - heightAt(x - .5, z)) < .45 && Math.abs(heightAt(x, z + .5) - heightAt(x, z - .5)) < .45 && !(Math.abs(x + 8) < 5 && z > 62 && z < 74) && !(x > -31 && x < -15 && z > 53 && z < 75)
    && !cols.some(c => { const dx = x - c.x, dz = z - c.z; if (c.kind === 'circle') return Math.hypot(dx, dz) < c.r + .75; const a = c.yaw ?? 0, X = dx * Math.cos(a) - dz * Math.sin(a), Z = dx * Math.sin(a) + dz * Math.cos(a); return Math.hypot(Math.max(0, Math.abs(X) - c.hx), Math.max(0, Math.abs(Z) - c.hz)) < .75 }) && !trees.some(t => Math.hypot(t.x - x, t.z - z) < t.trunk + .9) }
  let n = 0
  for (const [pi, path] of pathCurves.entries()) { let run = GAP * .6; for (let i = 1; i < path.length; i++) { const [ax, az] = path[i - 1], [cx, cz] = path[i], l = Math.hypot(cx - ax, cz - az) || 1, ux = (cx - ax) / l, uz = (cz - az) / l
    for (let d = 0; d < l; d += .6) { run += .6; if (run < GAP) continue; const X = ax + ux * d, Z = az + uz * d; if (lit.some(q => Math.hypot(q[0] - X, q[1] - Z) < GAP * .8)) continue
      for (const s of n % 2 ? [1, -1] : [-1, 1]) { let off = 1.9; while (off < 3 && pathDist(X - uz * s * off, Z + ux * s * off) < 1.85) off += .1; const x = X - uz * s * off, z = Z + ux * s * off; if (off >= 3 || !free(x, z)) continue
        const p = cell(x, z), lx = x - p.ox, lz = z - p.oz, y = p.h(lx, lz), yaw = Math.atan2(-(Z - z), X - x) // the arm reaches over the path
        const k = posts.length + 1, l = A.lampPost(p, lx, y, lz, 2.7, yaw, k); posts.push({ k, x: l.x, y: l.y, z: l.z, lane: LANE_OF[pi] ?? null, lamp: l }); clearGround(x, z, .55); lit.push([x, z]); run = 0
        if (n % 3 === 0) for (let k = 0; k < 3; k++) { const a = yaw + 2 + k * 1.1, e = .55 + r() * .25, tx = lx + Math.sin(a) * e, tz = lz + Math.cos(a) * e; toadstool(p, tx, p.h(tx, tz), tz, .18 + r() * .16, '#c08a4c', { glow: '#ffcb78', wild: true }) }
        else if (n % 3 === 1) A.pot(p, lx - Math.cos(yaw) * .55, y, lz + Math.sin(yaw) * .55, .3, '#b5694a', HUES[n % 4])
        n++; break } } } }
  for (const p of cells.values()) p.finish()
  moths(ctx)
}

/** Pale moths round the five nearest lamps. When you walk on they leave the old lamp and flutter after the next. */
let tickMoths: ((ctx: Ctx, dt: number) => void) | null = null
export const updateMoths = (ctx: Ctx, dt: number) => tickMoths?.(ctx, dt)
function moths(ctx: Ctx) {
  const N = ctx.quality === 'low' ? 20 : 34, r = rng(88), at = new Float32Array(N * 4), g = new THREE.InstancedBufferGeometry()
  // two wings, each a forewing and a hindwing, hinged on the body
  const P: number[] = [], I: number[] = []; for (const s of [-1, 1]) for (const q of [[[0, 0, .5], [.75, 0, 1], [1.05, 0, .5], [.55, 0, -.05]], [[0, 0, .1], [.6, 0, .05], [.62, 0, -.55], [.12, 0, -.7]]]) { const k = P.length / 3; for (const v of q) P.push(v[0] * s, v[1], v[2]); I.push(k, k + 1, k + 2, k, k + 2, k + 3) }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const A4 = new THREE.InstancedBufferAttribute(at, 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aAt', A4); g.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: N }, () => r())), 1)); g.instanceCount = N
  const u = { uT: { value: 0 }, uOn: { value: 0 } }, mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u,
    vertexShader: 'attribute vec4 aAt; attribute float aS; varying vec3 vC; uniform float uT; void main(){ float f = sin(uT*(26.+aS*9.)+aS*40.)*.95+.25, c = cos(f), s = sin(f); vec3 q = position; q = vec3(q.x*c, abs(q.x)*s, q.z)*(.045+.03*aS); float a = aAt.w; q.xz = mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz; vC = mix(vec3(1.,.86,.6), vec3(.95,.95,1.), aS)*(.55+.3*abs(position.x)); gl_Position = projectionMatrix*viewMatrix*vec4(aAt.xyz+q,1.); }',
    fragmentShader: 'varying vec3 vC; uniform float uOn; void main(){ if (fract(dot(floor(gl_FragCoord.xy), vec2(.5,.25))+.1) > uOn) discard; gl_FragColor = vec4(vC,1.); }' }))
  mesh.frustumCulled = false; mesh.visible = false; mesh.name = 'moths'; mesh.userData.noReflect = true; ctx.spaces.world.scene.add(mesh)
  const pool = lamps.filter(l => l.power >= .2 && l.c[0] > l.c[2] * 1.5), near: Lamp[] = [], M = Array.from({ length: N }, () => ({ x: 0, y: -99, z: 0, a: r() * 6.28, w: (r() < .5 ? -1 : 1) * (1.6 + r() * 2.2), R: .22 + r() * .5, p: r() * 9 })); let wait = 0
  tickMoths = (c, dt) => { const on = c.space.id === 'world' ? Math.min(1, Math.max(0, c.clock.night * 1.6 - .3)) : 0; mesh.visible = on > .01; if (!mesh.visible) return; u.uOn.value = on; u.uT.value = c.time
    const q = c.player.position; if ((wait -= dt) <= 0) { wait = .5; near.length = 0; for (const l of pool) { if (l.on < .1) continue; const d = Math.hypot(l.x - q.x, l.z - q.z); if (d > 32) continue; let i = near.length; while (i > 0 && Math.hypot(near[i - 1].x - q.x, near[i - 1].z - q.z) > d) i--; near.splice(i, 0, l); if (near.length > 5) near.length = 5 } }
    if (!near.length) { mesh.visible = false; return }
    for (let i = 0; i < N; i++) { const m = M[i], l = near[i % near.length]; m.a += m.w * dt * (1 + .5 * Math.sin(c.time * 1.3 + m.p)); const R = m.R * (1 + .45 * Math.sin(c.time * 2.1 + m.p * 3)), x = l.x + Math.cos(m.a) * R, z = l.z + Math.sin(m.a) * R, y = l.y + .1 + Math.sin(c.time * 1.7 + m.p * 5) * .3 + .1 * Math.sin(c.time * 7 + m.p), far = Math.hypot(x - m.x, z - m.z)
      if (far > 34) { m.x = x; m.y = y; m.z = z } const k = Math.min(1, dt * (far > 1.5 ? 1.1 : 7)), dx = (x - m.x) * k, dz = (z - m.z) * k; m.x += dx; m.y += (y - m.y) * k; m.z += dz; at[i * 4] = m.x; at[i * 4 + 1] = m.y; at[i * 4 + 2] = m.z; at[i * 4 + 3] = Math.atan2(dx, dz) }
    A4.needsUpdate = true }
}
