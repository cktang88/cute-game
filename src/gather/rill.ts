/** The garden rill: a little stone gutter along the north beds. Dry since the wheel stopped; once the wheel turns it runs, and the row beside it waters itself. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { uniforms as U } from '../core/uniforms.ts'
import { valley } from '../core/valley.ts'
import { heightAt } from '../world/layout.ts'
import { at, C, hash1, mix, mul, n3, Sculpt, ss, TAU, type P3 } from './geo.ts'
import { after, burst, ringPop, sound, tween } from './fx.ts'

export const RILL = { z: 72.69, x0: -18.05, x1: -32.15, /** half the width of the water */ w: 0.115 }
const Y = (x: number) => { let y = 0; for (let i = -2; i <= 2; i++) y += heightAt(x + i * 0.5, RILL.z) / 5; return y }, L = RILL.x0 - RILL.x1, SPOUTS = [-22.9, -21.9, -26.6, -25.6, -30.3, -29.3], WALKS = [-24.25, -27.95]
/** Kerbs of worn stone, a gravel bed, two slabs to step over, a spout stone where it comes in and a basin where it sinks away. */
export function rillModel() {
  const s = new Sculpt(0.75), far = s.d < 0.1, mid = s.d < 0.3, A = C('#8f8a7e'), B = C('#c9c2b0'), moss = C('#6f8f42'), n = far ? 14 : 46
  s.surface({ nu: 4, nv: far ? 14 : 60, s: [0.2, 0, 0, 0], p: (u, v) => { const x = RILL.x0 - v * L; return [x, Y(x) + 0.03 + 0.012 * n3(x * 14, u * 5, 1), RILL.z + (u - 0.5) * 0.27] }, c: (u, v) => mix(C('#6e6250'), C('#b5a88c'), n3(v * 190, u * 7, 3)) })
  for (const side of [-1, 1]) for (let i = 0; i < n; i++) { // kerbstones, no two the same length
    const t0 = (i + (hash1(i * 3 + side) - 0.5) * 0.5) / n, t1 = (i + 1 + (hash1(i * 3 + 3 + side) - 0.5) * 0.5) / n, x = RILL.x0 - (t0 + t1) / 2 * L, l = (t1 - t0) * L / 2 - 0.007, h = 0.115 + hash1(i * 7 + side) * 0.028, k = hash1(i * 11 + side), z = RILL.z + side * (RILL.w + 0.048)
    s.surface({ nu: far ? 4 : 16, nv: far ? 2 : 5, close: true, s: [0.14, 0, 0, 0], m: at(x, Y(x), z, (k - 0.5) * 0.06, 0, (hash1(i + 40) - 0.5) * 0.05), p: (u, v) => { const q = (u + 0.125) * TAU, e = 5, c = Math.cos(q), d = Math.sin(q), r = Math.pow(Math.abs(c) ** e + Math.abs(d) ** e, -1 / e), t = v < 0.55 ? 1 : v < 0.8 ? 0.94 : 0; return [c * r * l * (t || 0.02), v < 0.3 ? -0.05 : v < 0.55 ? h * 0.8 : h + (t ? 0 : 0.006), d * r * 0.05 * (t || 0.02)] }, c: (_u, v, p) => mix(mul(mix(A, B, k * 0.7 + n3(p[0] * 9 + i, p[1] * 9, p[2] * 9) * 0.4), v < 0.3 ? 0.6 : 1), moss, ss(0.5, 0.75, n3(x * 1.7 + p[0], side * 3, p[2] * 8 + 2)) * 0.7) })
  }
  if (!far) for (let i = 0; i < (mid ? 90 : 260); i++) { const x = RILL.x0 - hash1(i + 5) * L, z = RILL.z + (hash1(i + 800) - 0.5) * 0.2, r = 0.012 + hash1(i + 90) ** 2 * 0.022; s.ball(r, mix(C('#8c8578'), C('#e2d8c2'), hash1(i * 3)), { nu: 6, nv: 4, s: [0.4, 0, 0, 0], m: at(x, Y(x) + 0.045, z, 0, i, 0, [1.3, 0.7, 1]) }) }
  for (const x of WALKS) s.surface({ nu: 24, nv: 6, close: true, s: [0.14, 0, 0, 0], m: at(x, Y(x) + 0.125, RILL.z, 0.01, 0.03, 0.01), p: (u, v) => { const q = u * TAU, c = Math.cos(q), d = Math.sin(q), r = Math.pow(Math.abs(c) ** 6 + Math.abs(d) ** 6, -1 / 6) * (1 + 0.03 * Math.sin(u * 40)), t = v < 0.5 ? 1 : v < 0.8 ? 0.95 : 0; return [c * r * 0.46 * t, v < 0.25 ? 0 : v < 0.5 ? 0.05 : 0.062, d * r * 0.21 * t] }, c: (_u, v, p) => mix(mix(A, B, 0.35 + n3(p[0] * 8, p[1] * 8 + x, p[2] * 8) * 0.6), moss, ss(0.6, 0.8, n3(p[0] * 5 + x, 1, p[2] * 5)) * 0.6 * (v > 0.3 ? 1 : 0)) })
  for (const x of SPOUTS) s.surface({ nu: 5, nv: 3, s: [0.3, 0, 0, 0], p: (u, v) => [x + (u - 0.5) * 0.1, Y(x) + 0.125 + 0.03 * Math.abs(u - 0.5) * 2 - v * 0.012, RILL.z - 0.1 - v * 0.17], c: (_u, v) => mix(C('#a5623f'), C('#d18a62'), v) }) // clay lips that let a little into the bed
  // the spout stone at the fence, and the basin at the other end
  s.with(at(RILL.x0 + 0.12, Y(RILL.x0), RILL.z), () => { for (let i = 0; i < 5; i++) s.ball(0.17 - i * 0.012, (_u, v, p) => mix(mix(A, B, n3(p[0] * 9 + i, p[1] * 9, p[2] * 9)), moss, ss(0.6, 1, v) * 0.6), { nu: 14, nv: 10, s: [0.12, 0, 0, 0], m: at(i === 4 ? 0.04 : 0.02, i === 4 ? 0.34 : 0.05 + (i >> 1) * 0.14, i === 4 ? 0 : (i & 1 ? 1 : -1) * 0.17, 0, i, 0, [0.85, 0.62, 1.05]), f: (a, b, c) => 0.86 + 0.28 * n3(a * 2 + i, b * 2, c * 2) }) })
  s.lathe([[0, 0.02], [0.2, 0.03], [0.25, 0.1], [0.27, 0.145], [0.33, 0.14], [0.36, 0.06], [0.37, -0.05]], (_u, _v, p) => mix(mix(A, B, n3(p[0] * 8, p[1] * 8, p[2] * 8)), moss, ss(0.62, 0.8, n3(p[0] * 4, 5, p[2] * 4)) * 0.7), { nu: 28, nv: 14, s: [0.14, 0, 0, 0], m: at(RILL.x1 - 0.1, Y(RILL.x1), RILL.z) })
  return s.geometry()
}
/** Last autumn's leaves, lying in the dry channel until the water takes them. */
function leaves() { const s = new Sculpt(0.6), col = ['#a8642e', '#c98a3c', '#8a5a34', '#b8763a']; for (let i = 0; i < 46; i++) { const x = RILL.x0 - 0.3 - hash1(i + 17) * (L - 0.6); s.leaf({ m: at(x, Y(x) + 0.05 + hash1(i) * 0.02, RILL.z + (hash1(i + 60) - 0.5) * 0.16, 1.45, i * 2.4, 0), len: 0.09 + hash1(i + 9) * 0.05, w: 0.035, bend: 0.5, c: C(col[i % 4]), c2: C(col[(i + 1) % 4]), veins: 0, nu: 2, nv: 4, s: [0.1, 0.3, 0, 0] }) } return s.geometry() }
const uFill = { value: 0 }
function water() {
  const P: number[] = [], I: number[] = [], n = 70; for (let i = 0; i <= n; i++) { const x = RILL.x0 - i / n * L; for (const q of [-1, 1]) P.push(x, Y(x) + 0.085, RILL.z + q * (RILL.w + 0.012)); if (i < n) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) } }
  const k = P.length / 3, bx = RILL.x1 - 0.1; P.push(bx, Y(RILL.x1) + 0.088, RILL.z); for (let i = 0; i <= 20; i++) { const a = i / 20 * TAU; P.push(bx + Math.sin(a) * 0.255, Y(RILL.x1) + 0.088, RILL.z + Math.cos(a) * 0.255); if (i) I.push(k, k + i, k + i + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I)
  const m = new THREE.MeshStandardMaterial({ color: '#5d9a96', roughness: 0.1, metalness: 0, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
  m.onBeforeCompile = s => {
    s.uniforms.uTime = U.uTime; s.uniforms.uFill = uFill; s.uniforms.uSky = U.uSkyColor
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = position;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vR; uniform float uTime, uFill; uniform vec3 uSky;
      float rh(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); } float rn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(rh(i),rh(i+vec2(1,0)),f.x), mix(rh(i+vec2(0,1)),rh(i+vec2(1,1)),f.x), f.y); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      float along = ${RILL.x0.toFixed(2)} - vR.x; if (along > uFill) discard; float side = (vR.z - ${RILL.z.toFixed(2)}) / ${RILL.w.toFixed(3)}, flow = along - uTime * 0.55;
      vec2 rq = vec2(flow * 7.0, side * 1.6 + sin(flow * 3.0) * 0.4); float r0 = rn(rq), rx = rn(rq + vec2(0.25, 0.0)) - r0, rz = rn(rq + vec2(0.0, 0.25)) - r0; normal = normalize(normal + mat3(viewMatrix) * vec3(rx * 0.9, 0.0, rz * 0.7));`)
      .replace('#include <opaque_fragment>', `float glim = smoothstep(0.66, 0.86, rn(vec2(flow * 3.4, side * 3.2)) * 0.6 + rn(vec2(flow * 11.0, side * 5.0)) * 0.5); float lip = smoothstep(0.75, 1.0, abs(side)) * step(along, ${L.toFixed(2)}) * rn(vec2(flow * 9.0, 2.0)); float head = smoothstep(0.35, 0.0, uFill - along) * step(uFill, ${(L + 0.4).toFixed(2)});
      vec3 bright = mix(vec3(0.75, 0.92, 0.95), uSky, 0.3) * (0.35 + 0.65 * smoothstep(0.0, 0.6, dot(outgoingLight, vec3(0.4)) * 2.0)); outgoingLight = mix(outgoingLight, bright, clamp(glim * 0.5 + lip * 0.45 + head * 0.8, 0.0, 0.9)); diffuseColor.a = mix(diffuseColor.a, 1.0, clamp(glim + lip + head, 0.0, 1.0) * 0.6);
      #include <opaque_fragment>`)
  }
  const mesh = new THREE.Mesh(g, m); mesh.name = 'gather:rill'; mesh.receiveShadow = true; mesh.renderOrder = 2; mesh.userData.noReflect = true; mesh.visible = false; return mesh
}
const FULL = L + 0.6
let on = false, waiting = false, seen = 0, running = false, wetMesh: THREE.Mesh, litter: THREE.Mesh, ctx: Ctx, reach = (_x: number) => {}
/** How far along the water has come: x of its front, or null while it is dry. */
export const rill = {
  get on() { return on && !waiting && !running },
  /** `arrive` runs as the first water passes x. */
  setup(c: Ctx, mat: THREE.Material, arrive: (x: number) => void) {
    ctx = c; reach = arrive; wetMesh = water(); litter = new THREE.Mesh(leaves(), mat); litter.receiveShadow = true; litter.name = 'gather:rill leaves'; c.spaces.world.scene.add(wetMesh, litter)
    valley.watch('wheel', (now, fresh) => { on = now; waiting = now && fresh; running = false; uFill.value = now && !fresh ? FULL : 0; wetMesh.visible = now && !fresh; litter.visible = !now || fresh; litter.position.set(0, 0, 0) })
  },
  /** The first water waits for you to be there to see it. */
  update(dt: number) {
    if (!on) return; const p = ctx.player.position, d = Math.hypot(p.x - THREE.MathUtils.clamp(p.x, RILL.x1, RILL.x0), p.z - RILL.z)
    seen = waiting && ctx.space.id === 'world' && d < 13 && !ctx.input.locked && ctx.cam.camera.position.distanceToSquared(p) < 200 ? seen + dt : 0 // not while the camera is away at the wheel
    if (seen > 0.8) { seen = 0; waiting = false; running = true; wetMesh.visible = true; const V = new THREE.Vector3(); let last = -1; sound('water', V.set(RILL.x0, Y(RILL.x0) + 0.1, RILL.z), 0.8, 1)
      tween(6, k => { if (!on || !running) return; const a = k * FULL; uFill.value = a; const x = RILL.x0 - Math.min(L, a); V.set(x, Y(x) + 0.12, RILL.z); if (Math.floor(a * 3) > last) { last = Math.floor(a * 3); burst('drop', V, { n: 4, speed: 0.6, up: 1, size: 0.07, life: 0.4, gravity: 6, radius: 0.06, colors: ['#e6fbff', '#a4e2f7'] }); burst('leaf', V, { n: 1, speed: 0.6, up: 0.9, size: 0.1, life: 0.9, colors: ['#a8642e', '#c98a3c'] }); if (last % 5 === 0) sound('water', V, 1 + k * 0.3, 0.6) } litter.position.set(-Math.min(1, k * 2) * 0.6, -k * 0.09, 0); reach(x) }, () => { if (!running) return; running = false; litter.visible = false; ringPop(V, '#cfeef6', 1.6); sound('discover', V, 1.1, 0.6); after(0.4, () => ctx.ui.toast('The rill is running. The row beside it will look after itself', { kind: 'good' })) }) }
    if (this.on && d < 9 && Math.random() < dt * 0.35) { const x = SPOUTS[Math.floor(Math.random() * 6)]; sound('water', new THREE.Vector3(x, Y(x), RILL.z), 1.7 + Math.random() * 0.3, 0.12) }
  },
}
