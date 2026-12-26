/** A fireplace on the west shore of the Saltings: a ring of stones, three logs that were trees somewhere else, and a tin of Bettony's. Driftwood lies about; three pieces make a fire, and it burns until morning. */
import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { Batch, Place, n3, spline, type Lamp, type P3 } from '../../explore/kit.ts'
import { glows } from '../../explore/fx.ts'
import { uber } from '../../explore/material.ts'
import { clearGround } from '../../world/flora/api.ts'
import { removeShrubs } from '../../world/flora/scatter.ts'
import { rng } from '../../world/layout.ts'

/** the middle of the fire. Whoever sits on the first log looks along `yaw`: over the fire, at the sea and the last of the sun */
export const F = { x: -218, y: 0, z: 588, yaw: -Math.PI / 4 }
export const S = { /** pieces laid */ wood: 0, /** burning until this game hour, counted from the beginning */ until: -1, /** pieces picked up, and on which day */ got: [] as number[], day: -1, /** things made here */ made: {} as Record<string, number>, /** golden all round */ gold: 0, /** who has been, and how often */ came: {} as Record<string, number>, /** talks already heard */ told: [] as string[] }
export const hours = (c: Ctx) => c.clock.day * 24 + c.clock.hour
export const lit = (c: Ctx) => S.until > hours(c)
const cs = Math.cos(F.yaw), sn = Math.sin(F.yaw)
/** From the fire's own metres (x to the right hand of nobody in particular, z away from the first log) to the world. */
export const at = (x: number, y: number, z: number, v = new THREE.Vector3()) => v.set(F.x + x * cs + z * sn, F.y + y, F.z - x * sn + z * cs)
export const STONE = { x: 0.78, y: 0.225, z: -0.62 }
let own: Place | null = null, logs: THREE.Mesh[] = [], embers: THREE.Mesh, flame: THREE.Mesh, glow: ReturnType<typeof glows>, lamp: Lamp, take = 0, air = 0
/** 0 cold .. 1 a good blaze; after a while it settles by itself */ export let heat = 0
/** `low`: somebody is cooking. One cooks over embers: the flames draw back to the far side and leave room */ export const fire = { low: 0 }; let low = 0
const U = { t: { value: 0 }, k: { value: 0 }, low: { value: 0 }, day: { value: 0 } }
const NOISE = 'float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }'

/** A limb the sea has had for a while: thick at one end, one stump of a branch, worn smooth. */
export function limb(b: Batch, a: P3, z: P3, r: number, seed: number) {
  const q = rng(seed), m = (k: number, j: number): P3 => [a[0] + (z[0] - a[0]) * k + (q() - 0.5) * j, a[1] + (z[1] - a[1]) * k + (q() - 0.5) * j * 0.5, a[2] + (z[2] - a[2]) * k + (q() - 0.5) * j], p = spline([a, m(0.3, r), m(0.65, r * 1.2), z], 40)
  b.tube(p, (t, w) => r * (1 - 0.42 * t) * (0.55 + 0.45 * Math.min(1, t * 14, (1 - t) * 14)) * (1 + 0.13 * Math.sin(w * 2 + t * 6 + seed) + 0.05 * Math.sin(w * 5 + t * 9) + 0.022 * Math.sin(w * 13 + t * 7)), 34)
  const s = m(0.55, 0), u = q() * 6.283, l = r * 1.9; b.tube(spline([s, [s[0] + Math.cos(u) * l * 0.5, s[1] + l * 0.5, s[2] + Math.sin(u) * l * 0.5], [s[0] + Math.cos(u) * l * 1.1, s[1] + l * 0.72, s[2] + Math.sin(u) * l * 1.1]], 7), t => r * (0.42 - 0.2 * t), 7)
}
const GREY = ['#c9beac', '#b3a897', '#d5ccba', '#a99d8c']

function build(ctx: Ctx) {
  F.y = ctx.spaces.world.groundAt(F.x, F.z, 60); clearGround(F.x, F.z, 3.4); removeShrubs(F.x, F.z, 5)
  const p = own = new Place(ctx, 'beach-fire', F.x, F.z, 7710, 260, 90), b = p.b, up = (x: number, z: number) => { const w = at(x, 0, z); return ctx.spaces.world.groundAt(w.x, w.z, 60) - F.y }
  b.push(0, F.y, 0, F.yaw)
  // the ring: beach cobbles, no two alike, blackened on the inside
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + b.r() * 0.16, r = 0.56 + b.r() * 0.05, s = 0.13 + b.r() * 0.05; b.use('stone', ['#a9a498', '#8f8c86', '#bdb5a4', '#9a8f86'][i % 4], { v: 0.08 }); b.blob(s, s * 0.68, s * 0.84, Math.cos(a) * r, 0.05, Math.sin(a) * r, { d: 3, amp: 0.1, ry: a + b.r() }) }
  b.use('plain', '#4a4038', { v: 0.03, rough: 1 }); b.lathe([[0.5, 0.012], [0.3, 0.035], [0, 0.045]], 0, 0, 0, 26, 0.1); b.use('plain', '#8d7f6b', { v: 0.03, rough: 1 }); b.lathe([[1.02, 0.004], [0.8, 0.012], [0.5, 0.012]], 0, 0, 0, 30, 0.12)
  // the baking stone, half over the fire
  b.use('plain', '#77726c', { v: 0.03, rough: 0.95 }); b.blob(0.42, 0.075, 0.34, STONE.x, 0.15, STONE.z, { d: 4, amp: 0.05, ry: 0.5 }); for (const [x, z] of [[0.58, -0.42], [0.98, -0.62], [0.74, -0.86]]) { b.use('stone', '#96918a', { v: 0.08 }); b.blob(0.1, 0.09, 0.1, x, 0.05, z, { d: 2, amp: 0.12 }) }
  // three logs to sit on, open towards the sea
  const seat = (a: P3, z: P3, i: number) => { b.use('wood', GREY[i], { v: 0.05 }); limb(b, [a[0], up(a[0], a[2]) + a[1], a[2]], [z[0], up(z[0], z[2]) + z[1], z[2]], 0.2, 7720 + i); for (const k of [0.12, 0.5, 0.88]) p.solo(a[0] + (z[0] - a[0]) * k, a[2] + (z[2] - a[2]) * k, 0.2, F.y - 1, F.y + 0.4) }
  seat([-1.25, 0.13, -1.95], [1.35, 0.13, -1.85], 0); seat([-2.05, 0.13, -1.1], [-1.95, 0.13, 1.25], 1); seat([2.0, 0.13, 1.2], [2.1, 0.13, -1.05], 2); p.solo(0, 0, 0.62, F.y - 1, F.y + 0.4)
  // the tin, and a jar of sticks
  b.use('metal', '#b5432f', { v: 0.02, rough: 0.45 }); b.cyl(0.13, 0.13, 0.2, -1.42, up(-1.42, -1.45), -1.45, 22); b.use('metal', '#f0e4c8', { v: 0.02, rough: 0.5 }); b.cyl(0.133, 0.133, 0.07, -1.42, up(-1.42, -1.45) + 0.07, -1.45, 22); b.use('metal', '#a03a28', { v: 0.02, rough: 0.4 }); b.cyl(0.137, 0.137, 0.035, -1.42, up(-1.42, -1.45) + 0.19, -1.45, 22)
  b.use('stone', '#7c8f95', { v: 0.03 }); b.lathe([[0.0, 0], [0.085, 0.0], [0.11, 0.1], [0.09, 0.22], [0.1, 0.26], [0.085, 0.255], [0.07, 0.2]], -1.72, up(-1.72, -1.72), -1.72, 20); for (let k = 0; k < 6; k++) { b.use('wood', ['#8a6a48', '#a17c55', '#6f553c'][k % 3], { v: 0.1 }); const a = k * 1.1; b.tube([[-1.72 + Math.cos(a) * 0.02, up(-1.72, -1.72) + 0.03, -1.72 + Math.sin(a) * 0.02], [-1.72 + Math.cos(a) * 0.07, 0.35, -1.72 + Math.sin(a) * 0.07], [-1.72 + Math.cos(a) * 0.17, 0.86 + 0.08 * Math.sin(k * 4), -1.72 + Math.sin(a) * 0.17]], 0.011, 6) }
  b.pop(); lamp = p.lamp(0, F.y + 0.95, 0, '#ff9a42', 2.0, 2.4, true); lamp.on = 0; p.finish()
  const w = ctx.spaces.world.scene
  // three pieces of driftwood leaning together
  logs = [0, 1, 2].map(i => { const q = new Batch(7730 + i), a = i * 2.094 + 0.5; q.use('wood', GREY[i + 1], { v: 0.05 }); limb(q, [Math.cos(a) * 0.4, 0.05, Math.sin(a) * 0.4], [-Math.cos(a) * 0.08, 0.56, -Math.sin(a) * 0.08], 0.075, 7740 + i); const m = q.mesh(uber); m.name = 'beach fire log'; m.position.set(F.x, F.y, F.z); m.visible = false; w.add(m); return m })
  { const l: THREE.BufferGeometry[] = [], r = rng(7750); for (let i = 0; i < 46; i++) { const a = i * 2.4, d = 0.37 * Math.sqrt(i / 46), s = 0.045 + r() * 0.035; l.push(new THREE.DodecahedronGeometry(s, 0).rotateX(r() * 3).rotateZ(r() * 3).scale(1.3, 0.75, 1).rotateY(r() * 6).translate(Math.cos(a) * d, 0.055 + 0.055 * (1 - d / 0.37) + r() * 0.03, Math.sin(a) * d)) }
    const P: number[] = [], N: number[] = [], K: number[] = []; l.forEach((g, i) => { P.push(...g.getAttribute('position').array as Float32Array); N.push(...g.getAttribute('normal').array as Float32Array); for (let j = g.getAttribute('position').count; j--;) K.push(i / 46) }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1))
    embers = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'attribute float aK; varying float vK; varying vec3 vP, vN; void main(){ vK=aK; vP=position; vN=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying float vK; varying vec3 vP, vN; uniform float t, k; ${NOISE} void main(){ float low=1.-smoothstep(.06,.2,vP.y), p=.55+.45*sin(t*(1.1+vK*1.7)+vK*40.), e=n(vP.xz*26.+vec2(0.,t*.25)+vK*9.); float g=k*clamp(low*.55+p*.5+e*.5-.35-.35*max(0.,vN.y),0.,1.); vec3 ash=mix(vec3(.05,.045,.045),vec3(.3,.28,.27),smoothstep(.45,.8,e)*(.3+.7*max(0.,vN.y))); gl_FragColor=vec4(ash*(1.-.6*k)+mix(vec3(1.,.13,.015),vec3(1.,.52,.12),g)*g*g*3.4,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); embers.position.set(F.x, F.y, F.z); embers.name = 'beach fire embers'; w.add(embers) }
  // the flames turn to whoever looks, round the upright axis only. Three sheets, one behind the other, each with its own dance
  { const g = new THREE.BufferGeometry(), P: number[] = [], T: number[] = [], K: number[] = [], I: number[] = []; for (let s = 0; s < 3; s++) { const o = s * 4; for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(x, y, 0); T.push(x * 0.5 + 0.5, y); K.push(s) } I.push(o, o + 1, o + 2, o, o + 2, o + 3) }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('aS', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I)
    flame = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: U,
      vertexShader: 'attribute float aS; varying vec2 vU; varying float vS; uniform float k, low; void main(){ vU=uv; vS=aS; vec3 c=(modelMatrix*vec4(0.,0.,0.,1.)).xyz, d=cameraPosition-c; d.y=0.; d=normalize(d); vec3 r=vec3(d.z,0.,-d.x); float b=(.55+.6*k)*(1.-.62*low); c-=d*.16*low; vec3 p=c+r*position.x*(.42+.06*aS)*(.8+.3*k)+vec3(0.,position.y*(1.02-.2*aS)*b,0.)+d*(aS-1.)*.13; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
      fragmentShader: `varying vec2 vU; varying float vS; uniform float t, k, day; ${NOISE} void main(){ vec2 p=vU; float T=t*1.25+vS*17., y=p.y, x=(p.x-.5)*2.; x+=(n(vec2(x*1.7+vS*5.,y*2.3-T*1.6))-.5)*1.15*y+(n(vec2(vS*3.,y*5.-T*2.6))-.5)*.4*y; float w=0.; for(int i=0;i<4;i++){ float q=float(i), c=(q-1.5)*.34+.07*sin(T*.9+q*2.4), H=.5+.5*n(vec2(q*4.7+vS*9.,T*.75)); H*=1.-.35*abs(c); float u=y/H; float hw=.27*sqrt(max(0.,min(1.,u*7.)))*pow(max(0.,1.-u),.72); float d=abs(x-c)/(hw+.001); if(u<1.) w=max(w,(1.-smoothstep(.15,1.,d))*(1.-u*.62)); }
w*=.72+.55*n(vec2(x*4.+vS*3.,y*5.-T*3.1)); w*=smoothstep(0.,.1,y); w*=smoothstep(0.,.25,k); vec3 c=mix(vec3(.95,.12,.015),vec3(1.,.34,.04),smoothstep(.08,.5,w)); c=mix(c,vec3(1.,.62,.16),smoothstep(.5,.95,w)); c=mix(c,vec3(1.,.9,.6),smoothstep(.95,1.3,w)); float a=smoothstep(.03,.45,w); gl_FragColor=vec4(c*a*(1.15+.75*day),a*(.25+.5*day)*.9);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); flame.position.set(F.x, F.y + 0.1, F.z); flame.frustumCulled = false; flame.renderOrder = 4; flame.visible = false; flame.name = 'beach fire flames'; w.add(flame) }
  glow = glows(30); glow.mesh.name = 'beach fire sparks'; w.add(glow.mesh)
}
/** What the sea has left between here and the water: six pieces a day, never far, never wet. */
const bits: { x: number; y: number; z: number; m: THREE.Mesh }[] = []
export const near = { i: -1, pos: new THREE.Vector3(0, -99, 0) }
function strew(ctx: Ctx) {
  const W = ctx.spaces.world, r = rng(7790), C = [...W.colliders].filter(c => Math.hypot(c.x - F.x, c.z - F.z) < 34)
  for (let t = 0; t < 900 && bits.length < 6; t++) { const n = bits.length, a = r() * 6.283, d = n < 3 ? 4.6 + r() * 4 : 9 + r() * 14, x = F.x + Math.cos(a) * d, z = F.z + Math.sin(a) * d, h = W.groundAt(x, z, 60); if (h < (n < 3 ? 1.05 : 0.7) || W.waterAt(x, z) > h - 0.3 || Math.abs(W.groundAt(x + 0.5, z, 60) - h) + Math.abs(W.groundAt(x, z + 0.5, 60) - h) > 0.22 || bits.some(q => Math.hypot(q.x - x, q.z - z) < 4) || C.some(c => Math.hypot(c.x - x, c.z - z) < 1.4)) continue
    const b = new Batch(7800 + n); b.use('wood', GREY[n % 4], { v: 0.05 }); limb(b, [-0.36, 0.05, 0], [0.36, 0.06, 0.05], 0.07, 7810 + n); const m = b.mesh(uber); m.position.set(x, h, z); m.rotation.y = r() * 6.283; m.name = 'driftwood for the fire'; W.scene.add(m); clearGround(x, z, 0.8); bits.push({ x, y: h, z, m }) }
}
export const strewn = () => bits
export function pickUp(ctx: Ctx) { const i = near.i; if (i < 0) return; near.i = -1; S.got.push(i); bits[i].m.visible = false; near.pos.y = -99; ctx.inventory.add('driftwood', 1, new THREE.Vector3(bits[i].x, bits[i].y + 0.2, bits[i].z)); void ctx.player.act('pick', new THREE.Vector3(bits[i].x, bits[i].y, bits[i].z)); const n = 3 - S.wood - ctx.inventory.count('driftwood'); if (!lit(ctx)) ctx.ui.toast(n > 0 ? `Dry, and light as bread. ${n === 1 ? 'One more' : 'Two more'}, and there is a fire in it.` : 'That is a fire. The ring of stones is waiting.', { kind: 'info' }) }
/** Everything the bag has, as far as it is wanted. */
export async function lay(ctx: Ctx) { const n = Math.min(3 - S.wood, ctx.inventory.count('driftwood')); for (let i = 0; i < n; i++) { if (!ctx.inventory.remove('driftwood', 1)) break; S.wood++; ctx.audio.play('place', { pitch: 0.85 + i * 0.12, at: at(0, 0.2, 0) }); await ctx.player.act('place', at(0, 0.3, 0)) } ctx.save.write() }
export async function light(ctx: Ctx) { const o = at(0, 0.3, 0); ctx.audio.play('lamp', { at: o }); await ctx.player.act('strike', o); S.until = Math.floor(ctx.clock.day) * 24 + (ctx.clock.hour < 5 ? 6 : 30); take = 0.001; await ctx.player.act('blow', o); ctx.save.write() }
/** For tests. */ export const douse = () => { S.until = -1; S.wood = 0; heat = 0 }
export function setupFire(ctx: Ctx) { build(ctx); strew(ctx) }
const sparks = Array.from({ length: 26 }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 9, l: 1 })); let nextSpark = 0
export function fireTick(ctx: Ctx, dt: number) {
  if (!own) return; const P = ctx.player.position, d = Math.hypot(P.x - F.x, P.z - F.z), on = lit(ctx), day = Math.floor(ctx.clock.day)
  if (S.day !== day) { S.day = day; S.got = [] } if (S.until >= 0 && !on && S.wood) { S.wood = 0; S.until = -1; take = 0 }
  if (on) take += dt; const want = !on ? 0 : take < 3 ? take / 3 : 0.62 + 0.38 * Math.exp(-Math.max(0, take - 40) / 40); heat += (want - heat) * Math.min(1, dt * 1.6); lamp.on = heat * (1 - 0.68 * low) * (0.93 + 0.07 * n3(ctx.time * 3, 1, 1))
  const see = ctx.space.id === 'world' && d < 240; logs.forEach((m, i) => { m.visible = see && i < S.wood }); embers.visible = see && d < 90; flame.visible = see && heat > 0.02; bits.forEach((q, i) => { q.m.visible = see && d < 110 && !S.got.includes(i) }); glow.mesh.visible = see && heat > 0.02; if (!see) return
  U.t.value = ctx.time % 1000; low += (fire.low - low) * Math.min(1, dt * 1.8); U.low.value = low; U.k.value = heat; U.day.value = 1 - Math.min(1, ctx.clock.night * 2 + ctx.clock.golden * 0.5)
  near.i = -1; let e = 1.5; if (!S.got.includes(-1)) bits.forEach((q, i) => { const l = Math.hypot(q.x - P.x, q.z - P.z); if (l < e && !S.got.includes(i)) { e = l; near.i = i } }); if (near.i >= 0) near.pos.set(bits[near.i].x, bits[near.i].y + 0.15, bits[near.i].z); else near.pos.y = -99
  if (heat < 0.02) return
  if ((nextSpark -= dt * heat) < 0) { nextSpark = 0.1 + Math.random() * 0.35; const q = sparks.find(s => s.t > s.l); if (q) { const a = Math.random() * 6.283; Object.assign(q, { x: Math.cos(a) * 0.16, y: 0.3 + Math.random() * 0.3, z: Math.sin(a) * 0.16, vx: (Math.random() - 0.5) * 0.4, vy: 0.9 + Math.random() * 1.1, vz: (Math.random() - 0.5) * 0.4, t: 0, l: 0.8 + Math.random() * 1.5 }) } }
  const wx = ctx.uniforms.uWind.value.x * 0.25, wz = ctx.uniforms.uWind.value.y * 0.25; sparks.forEach((q, i) => { q.t += dt; const k = q.t < q.l ? 1 - q.t / q.l : 0; if (k) { q.vx += (wx + Math.sin(ctx.time * 7 + i) * 0.5 - q.vx) * dt; q.vz += (wz + Math.cos(ctx.time * 6 + i * 2) * 0.5 - q.vz) * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt } glow.set(i, F.x + q.x, F.y + q.y, F.z + q.z, 0.028, [2.4, 0.95, 0.22], k * (0.6 + 0.4 * Math.sin(ctx.time * 30 + i))) })
  const dusk = Math.min(1, ctx.clock.night * 1.5 + ctx.clock.golden * 0.6), fl = heat * (0.9 + 0.1 * n3(ctx.time * 4, 5, 2)); glow.set(26, F.x, F.y + 0.45, F.z, 1.5, [0.8, 0.3, 0.08], fl * 0.42 * dusk); glow.set(27, F.x, F.y + 0.2, F.z, 2.6, [0.6, 0.2, 0.05], fl * 0.25 * dusk); glow.set(28, F.x, F.y + 0.9, F.z, 5 + Math.min(5, d * 0.08), [0.7, 0.26, 0.08], fl * dusk * Math.min(0.3, Math.max(0, d - 8) * 0.02)); glow.flush()
  if (d < 26 && (air -= dt) < 0) { air = 0.5 + Math.random() * 1.8; ctx.audio.play('crust', { at: at(0, 0.3, 0), volume: 0.16 + 0.12 * heat, pitch: 0.6 + Math.random() * 0.35 }) }
}
