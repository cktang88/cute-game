/**
 * What the world itself says from afar, since the map says nothing (docs/refs/guidance.md). Each sign is made of the thing one can do there, and none is a marker:
 * a stone nobody threw goes hopping over the lake; feathers come down through the light in Hushwood; pebbles stand in small towers on the Fallen Giant;
 * lavender hangs drying over the road; a drawing gets loose above the picnic blanket; the wet sand spits; a thread of smoke stands over the seals' beach.
 */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { dev } from '../../core/dev.ts'
import { tide } from '../../world/wide/ground.ts'
import { giantTest } from '../../play/giant.ts'
import { hushTest } from '../../play/hush.ts'
import { picnicTest } from '../../play/picnic.ts'
import { shellTest } from '../../play/shells.ts'
import { skipTest } from '../../play/skip.ts'
import { F as FIRE } from '../../bake/shore/fire.ts'
import { heightAt, pathDist, waterAt } from '../../world/layout.ts'
import { wideReady } from '../../world/wide/ground.ts'
import { glows, shafts } from '../fx.ts'
import { uniforms } from '../../core/uniforms.ts'
import { Batch, type P3, Place, rgb, spline } from '../kit.ts'
import { uber, uberDouble } from '../material.ts'

const WHITE = rgb('#dff2f4'), GOLD = rgb('#ffe2a0')
/** Flat stones, the large ones below, each a little askew. */
function tower(b: Batch, x: number, y: number, z: number, n: number, w: number, hues = ['#d9d5ca', '#c4c6c4', '#e6e0d2', '#b9b4a8']) { for (let i = 0, h = y; i < n; i++) { const k = 1 - i / n * .62, t = w * .34 * (.8 + .4 * b.r()); b.use('stone', hues[i % hues.length], { v: .05 }); b.blob(w * k * .5, t * .55, w * k * .42, x + (b.r() - .5) * w * .1, h + t * .45, z + (b.r() - .5) * w * .1, { d: 10, amp: .07, f: 3, ry: b.r() * 6 }); h += t * .88 } }

/** Smoke and sunbeams are laid down once, before play has built its places. */
export function callsEarly() { shafts.push([-125.6, 6.1, 10.1, 2.4, 9, 17]) }
/** The rest stands where play has put its things, so it comes after them. */
export function calls(ctx: Ctx) {
  skipping(ctx); feathers(ctx); pebbles(ctx); garland(ctx); drawings(ctx); if (wideReady()) { spits(ctx); thread(ctx) }
  dev({ group: 'Checks', label: 'Signs in the world', find: 'calls sign afar guide', actions: Object.fromEntries((['falls', 'lake'] as const).map((n, i) => ['Skipping, ' + n, (c: Ctx) => { const p = skipTest.SPOTS[i].pos; c.player.teleport(p.x, p.z, skipTest.SPOTS[i].yaw) }])) })
}

/** For pictures: puts the hopping stones at this second of their round. */
const hooks: ((t: number) => void)[] = []; (globalThis as { __calls?: unknown }).__calls = hooks
// ---- a stone nobody threw
function skipping(ctx: Ctx) { for (const s of skipTest.SPOTS) { const X = s.pos.x, Z = s.pos.z, p = new Place(ctx, 'call-skip-' + s.id, X, Z, 9400, 150, 70), dx = Math.sin(s.yaw), dz = Math.cos(s.yaw), HOPS = 7
  for (const [side, back, n, w] of [[1.7, .5, 7, .62], [2.35, .1, 4, .44], [1.9, 1.35, 3, .36]]) { const x = dz * side - dx * back, z = -dx * side - dz * back; if (heightAt(X + x, Z + z) < waterAt(X + x, Z + z) + .04) continue; tower(p.b, x, p.h(x, z), z, n, w); p.solo(x, z, w * .5) }
  const at = Array.from({ length: HOPS }, (_, i) => 4.5 + 4.6 * i - .27 * i * i).filter(d => waterAt(X + dx * d, Z + dz * d) > heightAt(X + dx * d, Z + dz * d) + .05); if (at.length < 3) { p.finish(); continue }
  const ring = new THREE.RingGeometry(.87, 1, 56).rotateX(-Math.PI / 2), m = new THREE.InstancedMesh(ring, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), at.length * 2), M = new THREE.Matrix4(), C = new THREE.Color(); m.frustumCulled = false; m.renderOrder = 4; p.attach(m)
  const g = glows(at.length * 6 + 1); p.attach(g.mesh); g.mesh.position.set(-X, 0, -Z); const y = waterAt(X + dx * at[0], Z + dz * at[0]) + .03, when = at.map((_, i) => i * .42 - .012 * i * i), stone = new Batch(9401); stone.use('stone', '#5f6b70'); stone.blob(.13, .05, .11, 0, 0, 0, { d: 8, amp: .05 }); const st = stone.mesh(uber, false, false); p.attach(st)
  for (let i = 0; i <= at.length * 6; i++) g.set(i, X, y, Z, .1, WHITE, 0); let t = 3; hooks.push(v => { t = v })
  p.movers.push((c, dt) => { if ((t += dt) > 15) { t = 0 } const day = .75 - .5 * c.clock.night, end = when.at(-1)! + .1, shown = t < 7 && !skipTest.S.on; m.visible = g.mesh.visible = shown; st.visible = shown && t < end; if (!shown) return
    at.forEach((d, i) => { const q = t - when[i]; for (const k of [0, 1]) { const u = q - k * .5, on = u > 0 ? Math.max(0, 1 - u / 3.2) : 0, r = .25 + u * (1.2 - i * .06); m.setMatrixAt(i * 2 + k, M.makeScale(r, 1, r).setPosition(dx * d, y, dz * d)); m.setColorAt(i * 2 + k, C.setRGB(1.05, 1.25, 1.25).multiplyScalar(on * on * day)) }
      for (let k = 0; k < 6; k++) { const a = k * 1.05 + i, v = q * 1.1, h = 2.6 * q - 4.9 * q * q; g.set(i * 6 + k, X + dx * d + Math.cos(a) * v * .7, y + h, Z + dz * d + Math.sin(a) * v * .7, .3, WHITE, q > 0 && h > 0 ? day * 1.3 : 0) } })
    let i = when.findIndex(w => w > t); if (i < 0) i = when.length; const a = i ? at[i - 1] : 0, e = at[i] ?? a, w0 = i ? when[i - 1] : -.42, k = Math.min(1, (t - w0) / ((when[i] ?? w0 + .4) - w0)), d = a + (e - a) * k; st.position.set(dx * d, y + Math.sin(k * Math.PI) * (.75 - i * .07) + (i ? 0 : .5 * (1 - k)), dz * d); st.rotation.y = t * 22
    g.set(at.length * 6, X + st.position.x, st.position.y, Z + st.position.z, .3, WHITE, t < end ? day : 0); g.flush(); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true
    for (let i = 0; i < at.length; i++) if (t >= when[i] && t - dt < when[i] && Math.hypot(c.player.position.x - X, c.player.position.z - Z) < 60) c.audio.play('plop', { at: new THREE.Vector3(X + dx * at[i], y, Z + dz * at[i]), volume: .35, pitch: 1.3 + i * .06 }) })
  p.finish() } }

// ---- feathers in the light over the stump
function feathers(ctx: Ctx) { const { x: X, z: Z } = hushTest.AT, p = new Place(ctx, 'call-hush', X, Z, 9410, 130, 60), y = p.h(0, 0)
  const f = ['#f7f3e8', '#8fb3d9', '#e9dcc2', '#f7f3e8'].map((c, i) => { const q = new Batch(9411 + i); q.use('plain', c, { v: .04 }); const N = 8, w = (t: number) => .085 * Math.sin(Math.min(1, t * 1.15 + .1) * Math.PI * .96); for (let k = 0; k < N; k++) for (const s of [-1, 1]) { const a = k / N, e = (k + 1) / N, P = (t: number, v: number): P3 => [s * v * w(t), .07 * Math.sin(t * 3) - v * .02, (t - .5) * .62]; q.quad(P(a, 0), P(e, 0), P(e, 1), P(a, 1)) } q.use('plain', '#d9cba8'); q.tube([[0, 0, -.42], [0, .03, -.2], [0, .065, .2]], .008, 4); const m = q.mesh(uberDouble, true, false); m.scale.setScalar(2); p.attach(m); return m })
  p.movers.push(c => f.forEach((m, i) => { const T = 15, k = (c.time / T + i / 4) % 1, w = c.time * 1.5 + i * 2, r = 1.1 + .7 * Math.sin(i * 2.1); m.visible = k < .97; m.position.set(Math.cos(i * 1.7) * r + Math.sin(w) * .75, y + 1.0 + (1 - k) * 8.5 + .22 * Math.cos(w * 2), Math.sin(i * 1.7) * r + Math.cos(w * .8) * .3); m.rotation.set(.25 * Math.sin(w * 2), i + .5 * Math.sin(w * .7), -.75 * Math.cos(w), 'YXZ') })); p.finish() }

// ---- somebody has built small towers of pebbles along the Giant
function pebbles(ctx: Ctx) { const way = giantTest.path; if (!way) return; const a = way.getPointAt(0), p = new Place(ctx, 'call-log', a.x, a.z, 9420, 150, 70), t = new THREE.Vector3(); for (const [k, side, n, w] of [[.03, .8, 9, .95], [.16, -.75, 5, .55], [.31, .75, 7, .7], [.48, -.75, 5, .55], [.66, .75, 7, .7], [.84, -.75, 6, .6]]) { const q = way.getPointAt(k); way.getTangentAt(k, t); const l = Math.hypot(t.x, t.z) || 1; tower(p.b, q.x - a.x - t.z / l * side, q.y - .1, q.z - a.z + t.x / l * side, n, w, ['#efe9da', '#ddd8cb', '#f5f0e4']) } p.finish() }

// ---- lavender hung up to dry across the road
function garland(ctx: Ctx) { const Z0 = 22; let X0 = 177; for (let x = 160, d = 1e9; x < 200; x += .25) { const q = pathDist(x, Z0); if (q < d) { d = q; X0 = x } } const p = new Place(ctx, 'call-lavender', X0, Z0, 9430, 150, 70), b = p.b, W = 3.7, top = [-1, 1].map(s => { const x = s * W, y = p.h(x, 0); b.use('bark', '#8a7358', { moss: .1 }); b.tube([[x, y - .5, 0], [x + .04 * s, y + 1.7, .02], [x, y + 3.5, 0]], t => .085 - .02 * t, 9); b.use('cloth', '#f1e8d2', { v: 0 }); b.tube([[x - .09, y + 3.3, .02], [x, y + 3.34, .1], [x + .1, y + 3.3, .02]], .02, 5); p.solo(x, 0, .1); return [x, y + 3.36, 0] as P3 }), [A, B] = top
  const line = spline([A, [A[0] * .5 + B[0] * .5, (A[1] + B[1]) / 2 - .42, 0], B], 36); b.use('cloth', '#d8c79c'); b.tube(line, .014, 5); const D = p.d
  for (let i = 0; i < 8; i++) { const q = line[3 + i * 4], q2 = i % 2 ? 1 : .86; b.push(q[0], q[1], q[2], i * .9); b.use('cloth', '#f4ead2', { v: 0 }); b.tube([[0, 0, 0], [0, -.13 * q2, 0]], .012, 5); b.lathe([[.045, -.2 * q2], [.062, -.17 * q2], [.045, -.14 * q2]], 0, 0, 0, 10); for (const s of [-1, 1]) { D.use('cloth', '#f4ead2', { v: 0 }); D.push(q[0], q[1], q[2], i * .9); D.tri([0, -.17, .05], [s * .13, -.13, .07], [s * .12, -.24, .07]); D.pop() }
    for (let k = 0; k < 15; k++) { const a = k * 2.4, r = Math.sqrt(k / 15), x = Math.cos(a) * r, z = Math.sin(a) * r, L = (.5 + .12 * b.r()) * q2; b.use('plain', '#9aa878', { v: .06, em: .1 }); b.tube([[x * .03, -.16, z * .03], [x * .1, -.16 - L * .5, z * .1]], .008, 4); b.use('plain', ['#b18cf0', '#c6a8fa', '#9a78de'][k % 3], { v: .08, rough: .9, em: .15 }); b.tube([[x * .1, -.16 - L * .5, z * .1], [x * .135, -.16 - L * .78, z * .135], [x * .16, -.16 - L, z * .16]], t => .032 * (1 - .55 * t), 6) } b.pop() } p.finish() }

// ---- a drawing gets loose over the blanket, and settles again
function drawings(ctx: Ctx) { const { x: X, z: Z } = picnicTest.AT, p = new Place(ctx, 'call-picnic', X, Z, 9440, 150, 70), y = p.h(0, 0), INK = ['#d9718f', '#3f7f8c', '#6f9a4e', '#c98a3a']
  const sheets = INK.map((ink, i) => { const q = new Batch(9441 + i), N = 6, P = (u: number, v: number, o = 0): P3 => [(u - .5) * .52, .05 * Math.sin(u * 4 + v * 2) + o, (v - .5) * .68]; q.use('plain', '#fffaf0', { v: 0, em: .3 }); for (let a = 0; a < N; a++) for (let c = 0; c < N; c++) q.quad(P(a / N, c / N), P(a / N, (c + 1) / N), P((a + 1) / N, (c + 1) / N), P((a + 1) / N, c / N)); for (const o of [.008, -.008]) { q.use('plain', ink, { v: 0 }); q.tube(Array.from({ length: 12 }, (_, k) => P(.15 + k / 11 * .7, .62 + .1 * Math.sin(k * 1.1 + i), o)), .012, 4); q.use('plain', INK[(i + 1) % 4], { v: 0 }); q.tube(Array.from({ length: 11 }, (_, k) => P(.5 + .16 * Math.cos(k / 10 * 6.283), .34 + .12 * Math.sin(k / 10 * 6.283), o)), .012, 4) } const m = q.mesh(uberDouble, true, false); p.attach(m); return m })
  p.movers.push(c => sheets.forEach((m, i) => { const T = 17, t = (c.time + i * .7) % T, k = t < 11 ? Math.sin(Math.min(1, t / 11) * Math.PI) : 0, a = t * .95 + i * 1.6, r = 1.6 * k * (1 + .3 * i); const rest = 1 - Math.min(1, k * 6), g = [-.75 + i * .06, .11 + i * .012, .95 - i * .05]; m.position.set(g[0] * rest + (g[0] + Math.cos(a) * r) * (1 - rest), y + g[1] + 5.2 * k * (.7 + .1 * i), g[2] * rest + (g[2] + Math.sin(a) * r) * (1 - rest)); m.rotation.set((1 - rest) * (.6 + .5 * Math.sin(t * 2.3 + i)), .3 + i * .15 - a * (1 - rest), (1 - rest) * .7 * Math.sin(t * 1.7 + i * 2), 'YXZ') })); p.finish() }

// ---- low water: what lies under the sand spits, and the wet sand gleams
function spits(ctx: Ctx) { const { x: X, z: Z } = shellTest.ARCH, p = new Place(ctx, 'call-shells', X, Z, 9450, 170, 80), N = 9, K = 7, g = glows(N * K + 14), top = heightAt, dry = (x: number, z: number) => tide.level < heightAt(x, z) + .35 /* a skin of water is still low tide */; g.mesh.position.set(-X, 0, -Z); p.attach(g.mesh)
  const at = Array.from({ length: N }, (_, i) => { const a = i * 2.4 + .6, r = 5 + 2.1 * i, x = X + Math.cos(a) * r, z = Z + Math.sin(a) * r; return { x, z, y: top(x, z), T: 5.2 + (i * 1.7) % 4, o: i * 1.9 } }), gleam = Array.from({ length: 14 }, (_, i) => { const a = i * 2.4, r = 3 + 1.5 * i, x = X + Math.cos(a) * r, z = Z + Math.sin(a) * r; return { x, z, y: top(x, z) + .06 } })
  for (let i = 0; i < N * K + 14; i++) { const q = at[i % N]; g.set(i, q.x, q.y, q.z, .1, WHITE, 0) } g.flush() /* the hills are asked whether they hide it: it must have a place from the first */
  p.movers.push(c => { g.mesh.visible = true; const day = 1 - .6 * c.clock.night; at.forEach((s, i) => { const t = (c.time + s.o) % s.T, on = dry(s.x, s.z); for (let k = 0; k < K; k++) { const q = t - k * .07, h = 6.4 * q - 4.9 * q * q; g.set(i * K + k, s.x + q * .35, s.y + h, s.z + q * .2, .17 + .015 * k, WHITE, on && q > 0 && h > 0 ? day * 1.1 : 0) } }); gleam.forEach((s, i) => { const w = Math.max(0, Math.sin(c.time * .9 + i * 2.7)); g.set(N * K + i, s.x, s.y, s.z, .42, GOLD, dry(s.x, s.z) ? w ** 6 * day * .9 : 0) }); g.flush() }); p.finish() }

// ---- the embers on the seals' beach never quite go out
function thread(ctx: Ctx) { const p = new Place(ctx, 'call-fire', FIRE.x, FIRE.z, 9460, 260, 120), y = p.h(0, 0) + .35
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 6, 40).translate(0, .5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: uniforms.uTime, uWind: uniforms.uWind, uNight: uniforms.uNight, uSunColor: uniforms.uSunColor, uSkyColor: uniforms.uSkyColor },
    vertexShader: `uniform float uTime; uniform vec2 uWind; varying vec2 vP; void main(){ float h = position.y; vP = vec2(position.x*2., h); vec3 c = vec3(0., h*15., 0.); float s = uTime*.55; c.xz += normalize(uWind)*(h*h*6.5) + vec2(sin(h*9.-s*2.1), cos(h*7.-s*1.7))*(.04+h*.75); vec4 w = modelMatrix*vec4(c,1.); vec3 e = normalize(cross(vec3(0.,1.,0.), cameraPosition-w.xyz)); w.xyz += e*position.x*(.42+3.4*h); gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uTime, uNight; uniform vec3 uSunColor, uSkyColor; varying vec2 vP; float n1(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec4 q=fract(sin(vec4(dot(i,vec2(12.9,78.2)),dot(i+vec2(1,0),vec2(12.9,78.2)),dot(i+vec2(0,1),vec2(12.9,78.2)),dot(i+vec2(1,1),vec2(12.9,78.2))))*43758.5); return mix(mix(q.x,q.y,f.x),mix(q.z,q.w,f.x),f.y); }
      void main(){ float h = vP.y, n = n1(vec2(vP.x*1.6, h*14.-uTime*.9))*.6+n1(vec2(vP.x*3.2+4., h*30.-uTime*1.5))*.4; float a = smoothstep(1.,.1,abs(vP.x)+(n-.5)*.9)*smoothstep(0.,.03,h)*pow(1.-h,.9)*.9; if (a < .004) discard; vec3 c = mix(uSkyColor*.42+.1, uSunColor*.5+.12, .4+.35*vP.x)*(1.-.7*uNight); c = mix(c, vec3(1.,.5,.22), (1.-smoothstep(0.,.05,h))*(.25+.6*uNight)); gl_FragColor = vec4(c, a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); m.frustumCulled = false; m.renderOrder = 6; m.position.y = y; p.attach(m); p.finish() }
