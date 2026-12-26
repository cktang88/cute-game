/** The rods that stand about. One mesh each until somebody picks one up. */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { settings } from '../core/settings.ts'
import { ripple } from '../world/water.ts'
import type { Play } from './play.ts'
import { heightAt } from '../world/layout.ts'
import { wideReady } from '../world/wide/ground.ts'
import { makeSign, type Sign } from './sign.ts'
import { clearGround } from '../world/flora/api.ts'
import { bake } from './bake.ts'
import { makeFloat, makeRest, makeStool, Rod } from './rod.ts'
import { fishLog } from './log.ts'
import { rodSpots, type RodSpot } from './spots.ts'
import { bestYaw } from './water.ts'
export { bake }
const HINT = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uT: { value: 0 } },
  vertexShader: 'varying float vY, vD; void main(){ vec4 w = modelMatrix * vec4(position, 1.), e = viewMatrix * w; vY = w.y; vD = -e.z; gl_Position = projectionMatrix * e; }',
  fragmentShader: 'varying float vY, vD; uniform float uT; void main(){ float b = fract(vY * .5 - uT * .28); b = smoothstep(.4, .75, b) * smoothstep(1., .8, b); float a = (.22 + .9 * b) * smoothstep(26., 16., vD); gl_FragColor = vec4(vec3(1., .5, .08) * a, a); }' })
const COAST: [string, string, number, number, number, number][] = [['tideway', 'the tideway', 24, 444, 1.96, 5], ['boats', 'the river mouth', -8, 538, 1.96, 5], ['shore', 'the sea', 69.5, 659, 0.02, 6]]
const wrap = (a: number) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2
export interface Site { spot: RodSpot; yaw: number; group: THREE.Group; go(): THREE.Vector3; start(): void }
export function setupSites(ctx: Ctx, play: Play) {
  const W = ctx.spaces.world, sites: Site[] = [], ticks: (() => void)[] = []
  // our own, at good water that had none: x, z, and which way
  for (const [id, at, x, z, yaw, reach] of [['lake', 'the lake', 47.4, -62, 2.2, 5], ['falls', 'below the falls', 115.4, -101, 1.5, 4.6]] as const) { const y = W.groundAt(x, z), F = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), S = new THREE.Vector3(-F.z, 0, F.x), p = (f: number, s: number, h: number) => { const q = new THREE.Vector3(x, 0, z).addScaledVector(F, f).addScaledVector(S, s); q.y = W.groundAt(q.x, q.z) + h; return q }; clearGround(x, z, 1.3); const st = makeStool(); st.position.set(x, y, z); const m = bake([st]); W.scene.add(m); const fl = p(reach, 0.5, 0); fl.y = W.waterAt(fl.x, fl.z); const over = p(0.95, 0.62, 0.62), butt = p(0.05, 0.6, 0.1); rodSpots.push({ id, at, seat: new THREE.Vector3(x, y + 0.44, z), butt, over, float: fl, rest: true }) }
  // the end of the pier: on the edge, legs over the water, between the flowers and the ladder
  { const F = new THREE.Vector3(0.747, 0, -0.664), S = new THREE.Vector3(0.664, 0, 0.747), p = (f: number, s: number, y: number) => new THREE.Vector3(44, y, -22).addScaledVector(F, f).addScaledVector(S, s), d = p(24.6, 1.8, 0), y = W.groundAt(d.x, d.z, 3); rodSpots.push({ id: 'pier', at: 'the end of the pier', seat: p(25.95, 1.85, y + 0.12), from: p(25.2, 1.85, y), butt: p(24.7, 1.0, y + 0.1), over: p(25.8, 1.02, y + 0.6), float: p(32, 2.6, 0), high: true, rest: true }) }
  // the coast: two on the tideway, one by the sea. Their water comes and goes, so the seat is above high water
  if (wideReady()) for (const [id, at, x, z, yaw, reach] of COAST) { const y = W.groundAt(x, z), F = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), S = new THREE.Vector3(-F.z, 0, F.x), p = (f: number, s: number, h: number) => { const q = new THREE.Vector3(x, 0, z).addScaledVector(F, f).addScaledVector(S, s); q.y = W.groundAt(q.x, q.z) + h; return q }; clearGround(x, z, 2.3); for (const [f, q] of [[-2.6, 0], [-4.4, 0.4], [1.6, 0.4]]) { const g = p(f, q, 0); clearGround(g.x, g.z, f > 0 ? 1.3 : 1.5) } /* a trodden way to it from behind */ const st = makeStool(); st.position.set(x, y, z); W.scene.add(bake([st])); const fl = p(reach, 0.5, 0); fl.y = W.waterAt(fl.x, fl.z); rodSpots.push({ id, at, seat: new THREE.Vector3(x, y + 0.44, z), butt: p(0.05, 0.6, 0.1), over: p(0.95, 0.62, 0.62), float: fl, rest: true, high: y > 1 }) }
  const signs: Sign[] = []
  for (const s of rodSpots) if (s.stool && s.seat) { const st = makeStool(); st.position.set(s.seat.x, s.seat.y - 0.44, s.seat.z); W.scene.add(bake([st])) }
  rodSpots.forEach((s, i) => {
    const colors = ['#d23a32', '#e2502a', '#eeb02e', '#d8343c', '#f06a2a'], r = new Rod(colors[i % 5]), g = new THREE.Group(), dir = s.over.clone().sub(s.butt).normalize(); r.pose(s.butt, dir, s.float, 0.02, i * 0.3)
    const still = bake(r.kids); still.name = 'rod-' + s.id; g.add(still); if (s.rest) { const y = W.groundAt(s.over.x, s.over.z, s.over.y), t = makeRest(s.over.y - y, i + 3); t.position.set(s.over.x, y, s.over.z); t.rotation.y = Math.atan2(dir.x, dir.z); g.add(bake([t])) }
    // until somebody has caught their first fish, a slow warm light goes up the rod: it can be used
    const hint = new THREE.Mesh((still as THREE.Mesh).geometry, HINT); hint.userData.noReflect = true; hint.renderOrder = 3; hint.visible = false; g.add(hint); ticks.push(() => { hint.visible = rod.visible && !fishLog.total && settings.guide === 'full'; HINT.uniforms.uT.value = settings.reducedMotion ? 0 : ctx.time })
    const f = bake([makeFloat(colors[i % 5])]), rod = new THREE.Group(); rod.add(still, f, r.line); g.add(rod); W.scene.add(g); const at = s.float.clone(), top = at.clone()
    const from = s.from ?? s.seat ?? s.butt, want = Math.atan2(s.float.x - from.x, s.float.z - from.z), yaw = bestYaw(from.x, from.z, want) ?? want
    if (s.sign !== false) { const f = s.seat ?? s.butt, c = Math.cos(yaw), n = Math.sin(yaw); let bx = f.x, bz = f.z, by = -1e9; for (const [q, b] of [[-1.7, -1.1], [-1.7, -1.9], [1.9, -1.3], [0, -2.6], [-1.2, -0.2]]) { const x = f.x + n * b - c * q, z = f.z + c * b + n * q, y = W.groundAt(x, z, f.y + 0.6); if (y > W.waterAt(x, z) + 0.05 && Math.abs(y - f.y) < 1.3) { bx = x; bz = z; by = y; break } } if (by > -1e8) { const g = makeSign(ctx, bx, by, bz, i); signs.push(g) } }
    let next = 0, look = 0; ticks.push(() => { if (!rod.visible) return; if (s.float.z > 300 && ctx.time > look) { look = ctx.time + 1; const w = W.waterAt(at.x, at.z); at.y = w > -1e3 ? w : heightAt(at.x, at.z) + 0.05 } /* the tide */ const p = ctx.cam.camera.position, d = Math.hypot(p.x - at.x, p.z - at.z); r.line.visible = d < 45; if (d > 70) return; const k = settings.reducedMotion ? 0 : 1; f.position.set(at.x, at.y + 0.012 * k * Math.sin(ctx.time * 1.7 + i), at.z); f.rotation.set(0.07 * k * Math.sin(ctx.time * 1.2 + i), 0, 0.08 * k * Math.cos(ctx.time + i)); if (r.line.visible) r.string(top.copy(f.position).setY(f.position.y + 0.2), 0.7, p, at.y); if (d < 30 && ctx.time > next) { next = ctx.time + 3 + Math.random() * 5; ripple(at.x, at.z, 0.16) } })
    const site: Site = { spot: s, yaw, group: rod, go: () => from.clone(), start: () => play.start({ seat: s.seat, yaw, turn: s.high ? 0.6 : 0.8, high: s.high, color: colors[i % 5], rest: { butt: s.butt, over: s.over }, far: s.high ? 10 : 9, onStart: () => { rod.visible = false; if (!s.seat) ctx.player.yaw = yaw }, onEnd: () => { rod.visible = true; /* legs back over the wall, or getting up means getting wet */ if (s.high) ctx.player.yaw = yaw + Math.PI } }) }; sites.push(site)
    ctx.interactables.add({ space: 'world', position: from.clone(), radius: 2.5, prompt: () => play.busy ? null : 'Fish here', interact: () => site.start(), priority: 1 })
  })
  ticks.push(() => { for (const g of signs) g.tick(play.busy) })
  void wrap; return { sites, tick() { for (const t of ticks) t() } }
}
