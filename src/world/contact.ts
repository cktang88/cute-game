/**
 * CONTACT MAP: how things sit in the ground. One half-metre map of the whole valley that says, around every base,
 * how shaded, how mossy and damp, and how littered the ground is. The terrain draws all three, and grass that reads groundAt()
 * darkens by it without asking; flora can scatter by it.
 *
 * Trees and everything with a collider are stamped for you (colliders a moment after they are added or removed). For anything else:
 *   stampContact(x, z, r)                                         a round base of radius r
 *   stampContactBox(x, z, hx, hz, yaw)                            a wall or a crate; same yaw as a box collider
 *   last argument, all optional: { shade, moss, litter: 0..1 strength, spread: metres the litter reaches }
 * Reading it on the CPU: contactAt(x, z) -> [shade, moss, litter], 0..1, one shared array, copy it if you keep it.
 *   Trees are in it from the first call, so it is safe at setup. The rest arrives after the first frame: watch contactVersion().
 * Reading it in a shader: spread `contactUniforms`, paste CONTACT_GLSL, then vec3 c = contactAt(worldXZ).
 */
import * as THREE from 'three'
import type { Collider, Ctx } from '../core/types.ts'
import { HALF, WORLD_SIZE, heightAt } from './layout.ts'
import { treeList } from './flora/api.ts'
import { _setGround, groundTexture } from './groundcolor.ts'
import { draw, pass, rt } from './gpu.ts'
import { WIDE, WIDE_HALF, WIDE_SIZE } from './lands.ts'

const N = 1024, PER = N / WORLD_SIZE
export interface ContactOpt { shade?: number; moss?: number; litter?: number; spread?: number }
type Shape = { x: number; z: number; hx: number; hz: number; r: number; c: number; s: number; o: ContactOpt }
let map: Uint8Array | null = null, tex: THREE.DataTexture | null = null, version = 0
const byHand: Shape[] = [], known = new Map<Collider, Shape>(), out = [0, 0, 0]
/** The outer lands, one texel to the metre. */
let outer: Uint8Array | null = null, outTex: THREE.DataTexture | null = null
const away = (x: number, z: number) => Math.abs(x) > HALF || Math.abs(z) > HALF
function write(m: Uint8Array, q: Shape, half = HALF, PER = N / WORLD_SIZE) {
  if (WIDE && half === HALF && away(q.x, q.z)) return write(outer ??= new Uint8Array(N * N * 4), q, WIDE_HALF, N / WIDE_SIZE)
  const o = q.o, spread = o.spread ?? 1, reach = q.r + Math.hypot(q.hx, q.hz) + Math.max(3, spread * 1.6), sh = (o.shade ?? 1) * 255, mo = (o.moss ?? 0.7) * 255, li = (o.litter ?? 0.2) * 255, fall = 2.6 / (1 + Math.min(0.8, q.r * 0.6))
  const at = (v: number) => Math.min(N - 1, Math.max(0, Math.round((v + half) * PER - 0.5)))
  for (let j = at(q.z - reach), j1 = at(q.z + reach); j <= j1; j++) for (let i = at(q.x - reach), i1 = at(q.x + reach); i <= i1; i++) {
    const dx = (i + 0.5) / PER - half - q.x, dz = (j + 0.5) / PER - half - q.z, u = Math.max(0, Math.abs(dx * q.c - dz * q.s) - q.hx), v = Math.max(0, Math.abs(dx * q.s + dz * q.c) - q.hz), d = Math.max(0, Math.hypot(u, v) - q.r), k = (j * N + i) * 4
    m[k] = Math.max(m[k], sh * Math.exp(-d * fall)); m[k + 1] = Math.max(m[k + 1], mo * Math.exp(-d * d * 0.9)); m[k + 2] = Math.max(m[k + 2], li * Math.exp(-((d / spread) ** 2)))
  }
}
function grid() {
  if (map) return map
  map = new Uint8Array(N * N * 4)
  for (const t of treeList()) write(map, round(t.x, t.z, t.trunk * 1.15, { shade: 0.95, moss: 0.9, litter: 0.9, spread: 1.1 + Math.min(3.2, t.trunk * 3.4) }))
  for (const q of byHand) write(map, q); for (const q of known.values()) write(map, q)
  return map
}
const round = (x: number, z: number, r: number, o: ContactOpt): Shape => ({ x, z, hx: 0, hz: 0, r, c: 1, s: 0, o })
const changed = () => { version++; if (tex) tex.needsUpdate = true; if (outTex) outTex.needsUpdate = true }
const add = (q: Shape) => { byHand.push(q); if (map) write(map, q); changed() }
export const stampContact = (x: number, z: number, r: number, o: ContactOpt = {}) => add(round(x, z, r, o))
export const stampContactBox = (x: number, z: number, hx: number, hz: number, yaw = 0, o: ContactOpt = {}) => add({ x, z, hx, hz, r: 0, c: Math.cos(yaw), s: Math.sin(yaw), o })
export const contactVersion = () => version
export function contactAt(x: number, z: number) {
  const g = grid(); if (WIDE && away(x, z)) { const m = outer; if (!m) return out.fill(0); const c = (v: number) => Math.min(N - 1, Math.max(0, Math.floor((v + WIDE_HALF) * N / WIDE_SIZE))), k = (c(z) * N + c(x)) * 4; out[0] = m[k] / 255; out[1] = m[k + 1] / 255; out[2] = m[k + 2] / 255; return out }
  const m = g, c = (v: number) => Math.min(N - 1, Math.max(0, Math.floor((v + HALF) * PER))), k = (c(z) * N + c(x)) * 4
  out[0] = m[k] / 255; out[1] = m[k + 1] / 255; out[2] = m[k + 2] / 255; return out
}
function texture() {
  if (tex) return tex
  tex = new THREE.DataTexture(grid(), N, N, THREE.RGBAFormat); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true; return tex
}
export const contactUniforms = { uContact: { get value() { return texture() }, set value(_v: THREE.Texture) { } }, /** 1, or 0 to compare without it */ uContactOn: { value: 1 } }
export const outerUniforms = { uContactOut: { get value() { grid(); if (!outTex) { outTex = new THREE.DataTexture(outer ??= new Uint8Array(N * N * 4), N, N, THREE.RGBAFormat); outTex.minFilter = outTex.magFilter = THREE.LinearFilter; outTex.needsUpdate = true } return outTex }, set value(_v: THREE.Texture) { } } }
export const OUTER_GLSL = `uniform sampler2D uContactOut; vec3 contactOut(vec2 xz){ return texture2D(uContactOut, xz / ${WIDE_SIZE.toFixed(1)} + .5).rgb * uContactOn; }\n`
export const CONTACT_GLSL = /* glsl */`
uniform sampler2D uContact; uniform float uContactOn;
vec3 contactAt(vec2 xz){ return texture2D(uContact, xz / ${WORLD_SIZE.toFixed(1)} + .5).rgb * uContactOn; }
`
const composeFrag = `uniform sampler2D uG, uContact; uniform float uContactOn; out vec4 o;
void main(){ vec4 g = textureLod(uG, vUv, 0.); vec3 c = textureLod(uContact, vUv, 0.).rgb * uContactOn; float deep = max(c.r * c.r, c.b * .25);
  g.rgb *= mix(vec3(1.), vec3(.46, .56, .46), deep); o = g; }`
let base = -1
let ground: { t: THREE.WebGLRenderTarget; m: THREE.ShaderMaterial } | null = null, drawn = -1
function compose(ctx: Ctx) {
  ground ??= { t: rt(N, N, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), m: pass(composeFrag, { uG: { value: groundTexture() }, ...contactUniforms }) }
  const was = ctx.renderer.getRenderTarget(); draw(ctx.renderer, ground.m, ground.t); ctx.renderer.setRenderTarget(was); _setGround(ground.t.texture); drawn = version; base = groundTexture().version
}
/** For before and after shots. */
export function showContact(ctx: Ctx, on: boolean) { contactUniforms.uContactOn.value = on ? 1 : 0; compose(ctx) }
/** Stamp new colliders; if one has gone, draw the map afresh. */
let next = 0
export function updateContact(ctx: Ctx) {
  if (ctx.time < next && base === groundTexture().version) return; next = ctx.time + 1
  const cs = ctx.spaces.world.colliders; let gone = false, fresh = false
  for (const c of known.keys()) if (!cs.has(c)) { known.delete(c); gone = true }
  for (const c of cs) {
    if (known.has(c)) continue
    const big = c.kind === 'circle' ? c.r > 14 : c.hx > 30 || c.hz > 30, y = heightAt(c.x, c.z); if (big || y < -0.4 || (c.y0 ?? -1e9) > y + 0.8) continue
    const q = c.kind === 'circle' ? round(c.x, c.z, c.r, { shade: c.r > 1.8 ? 0.85 : 0.6, moss: 0.5, litter: 0, spread: 0.8 }) : { x: c.x, z: c.z, hx: c.hx, hz: c.hz, r: 0, c: Math.cos(c.yaw ?? 0), s: Math.sin(c.yaw ?? 0), o: { shade: 0.9, moss: 0.6, litter: 0, spread: 0.8 } }
    known.set(c, q); fresh = true; if (map && !gone) write(map, q)
  }
  if (gone && map) { map.fill(0); outer?.fill(0); const m = map; map = null; const f = grid(); m.set(f); map = m }
  if (gone || fresh) changed()
  if (drawn !== version || base !== groundTexture().version) compose(ctx)
}
