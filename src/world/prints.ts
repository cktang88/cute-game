/**
 * PRINTS: soft ground sinks under whoever walks on it, and remembers. One map of 64 m that travels with the player, about 3 cm a texel, addressed by
 * world position modulo the window, so nothing is resampled as it moves. It is drawn into only when something presses it, so it costs nothing to stand still.
 * r = how deep, g = the rim pushed up round it. Snow, sand, mud and ash read it in terrain.ts as relief: each has its own depth.
 *
 *   press(kind, x, z, yaw, size, depth, x2?, z2?)     size: metres long; depth 0..1; yaw: where the toes point; a furrow began at x2, z2
 *
 * Calls on grass, stone or paving return at once. The tide wipes what it covers, everything else fills slowly, faster while it snows or rains.
 */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { draw, pass, rt } from './gpu.ts'
import { heightAt, slopeAt, WATER_LEVEL } from './layout.ts'
import { smooth } from './maths.ts'
import { WIDE, WIDE_SIZE } from './lands.ts'
import { wideReady } from './wide/ground.ts'
import { wideHeights } from './wide/look.ts'
import { uTide } from './wide/sea.ts'
import { soil, soilAt } from './wide/soil.ts'

export type PrintKind = 'paw' | 'hoof' | 'bird' | 'furrow' | 'body'
const KINDS: PrintKind[] = ['paw', 'hoof', 'bird', 'furrow', 'body'], SIZE = 64, CAP = 96, CELL = 2
export const printUniforms = { uPrint: { value: null as THREE.Texture | null }, /** the window's middle; 1 when there is anything in it */ uPrintAt: { value: new THREE.Vector3() }, uPrintPx: { value: 1 / 32 } }
export const PRINT_GLSL = /* glsl */`
uniform sampler2D uPrint; uniform vec3 uPrintAt; uniform float uPrintPx;
/** Below 0: pressed in. Above: the rim. In parts of the soil's own depth. */
float printH(vec2 xz){ vec2 t = textureLod(uPrint, xz * ${(1 / SIZE).toFixed(6)}, 0.).rg; return t.g * .5 * (1. - t.r) - t.r; }
/** xy: how it tips the ground, z: how deep here, w: what light still gets in. D: metres a full print goes down. */
/** Snow is soft: a deep print, but no wall in it stands steep and its floor is even. */
vec4 printAt(vec2 xz, vec3 V, vec3 L, float D, float dist){
  vec2 e = abs(xz - uPrintAt.xy); float k = uPrintAt.z * (1. - smoothstep(26., 30., max(e.x, e.y))) * (1. - smoothstep(24., 40., dist)); if (k <= .01) return vec4(0., 0., 0., 1.);
  vec2 slide = V.xz / max(V.y, .22); float z = 0.; for (int i = 0; i < 4; i++) z = mix(z, max(-printH(xz - slide * z), 0.) * D, .7);
  vec2 q = xz - slide * z, s = vec2(max(uPrintPx * (D > .10 ? 1.9 : 1.), dist * .0016), 0.); float h = printH(q);
  vec2 g = vec2(printH(q + s.xy) - printH(q - s.xy), printH(q + s.yx) - printH(q - s.yx)) * D / (2. * s.x);
  vec2 sun = L.xz / max(L.y, .12); float dark = 0.; for (int i = 1; i <= 3; i++){ float t = float(i) * .33 * D; dark = max(dark, printH(q + sun * t) * D - h * D - t); }
  g /= 1. + length(g) * (D > .10 ? .95 : .35); return vec4(-g * k, max(-h, 0.) * k, 1. - k * (.5 * smoothstep(0., .5 * D, dark) + .22 * max(-h, 0.)));
}`
const vert = /* glsl */`in vec4 iA; in vec4 iB; out vec2 vQ; flat out vec4 vB; flat out float vLen;
void main(){ vec2 c = position.xy * 2. - 1., f = vec2(sin(iA.z), cos(iA.z)), r = vec2(f.y, -f.x); float len = iB.w, wide = iB.x > 2.5 && iB.x < 3.5 ? iA.w * .5 + .16 : iA.w * .95 + .06, tall = iB.x > 2.5 && iB.x < 3.5 ? len * .5 + iA.w * .5 + .16 : wide;
  vQ = c * vec2(wide, tall); vB = vec4(iB.xyz, iA.w); vLen = len; vec2 p = iA.xy + r * vQ.x + f * vQ.y; gl_Position = vec4(p / ${SIZE}. * 2. - 1., 0., 1.); }`
const frag = /* glsl */`precision highp float; in vec2 vQ; flat in vec4 vB; flat in float vLen; out vec4 o;
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + 1.), f.x), f.y); }
float el(vec2 p, vec2 r){ float k = length(p / r); return (k - 1.) * min(r.x, r.y); }
float seg(vec2 p, vec2 a, vec2 b){ vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
void main(){
  float kind = vB.x, dep = vB.y, L = vB.w, w = vn(vQ * 26. + vB.z * 91.) - .5, w2 = vn(vQ * 9. + vB.z * 37.) - .5; vec2 q = vQ + vec2(w2, vn(vQ * 9. + vB.z * 53.) - .5) * L * .05; float sd, d, rim = 1.;
  if (kind < .5){ // a broad pad and four toes in one soft hollow
    float pad = el(q - vec2(0., -.17 * L), vec2(.28, .22) * L), toe = 1e3; toe = min(toe, el(q - vec2(-.35, .10) * L, vec2(.095, .125) * L)); toe = min(toe, el(q - vec2(-.13, .33) * L, vec2(.10, .13) * L)); toe = min(toe, el(q - vec2(.13, .33) * L, vec2(.10, .13) * L)); toe = min(toe, el(q - vec2(.35, .10) * L, vec2(.095, .125) * L));
    sd = el(q - vec2(0., .02 * L), vec2(.50, .50) * L); d = .34 * smoothstep(.08, -.10, sd / L) + .66 * smoothstep(.035, -.055, min(pad, toe) / L); rim = 1. + .7 * smoothstep(0., -.5, q.y / L);
  } else if (kind < 1.5){ float a = el(q - vec2(-.21, 0.) * L, vec2(.17, .46) * L), b = el(q - vec2(.21, 0.) * L, vec2(.17, .46) * L); sd = min(a, b); d = smoothstep(.05, -.10, sd / L);
  } else if (kind < 2.5){ sd = min(min(seg(q, vec2(0., -.45) * L, vec2(0., .48) * L), seg(q, vec2(0., -.08) * L, vec2(-.33, .32) * L)), seg(q, vec2(0., -.08) * L, vec2(.33, .32) * L)) - .035 * L; d = smoothstep(.05, -.03, sd / L); rim = .5;
  } else if (kind < 3.5){ vec2 a = vec2(0., vLen * .5); sd = seg(q, -a, a) - L * .5 + w2 * .05; d = smoothstep(L * .12, -L * .32, sd) * (.86 + .28 * w2); rim = 1.2;
  } else { sd = el(q, vec2(.36, .48) * L); d = smoothstep(.06, -.20, sd / L); }
  float reach = kind > 2.5 && kind < 3.5 ? .085 : .10 * L + .02, u = (sd - reach * .75) / reach, r = exp(-u * u * 2.6) * rim * (.7 + 1.2 * w) * (.75 + .6 * w2);
  o = vec4(clamp(d * dep * (1. + .16 * w), 0., 1.), clamp(r * dep * .62, 0., 1.), 0., 1.); }`
/** What the tide has covered goes, the rest fills by a hair, here and there. */
const fillFrag = /* glsl */`uniform sampler2D uH; uniform vec2 uMid; uniform float uTide, uFill, uSeed; out vec4 o;
void main(){ vec2 p = vUv * ${SIZE}.; p += ${SIZE}. * floor((uMid - p) / ${SIZE}. + .5); float h = textureLod(uH, p / ${WIDE_SIZE}. + .5, 0.).r, r = fract(sin(dot(floor(gl_FragCoord.xy) + uSeed, vec2(12.9898, 78.233))) * 43758.5453);
  o = vec4(p.y > 300. && h < uTide + .10 ? 1. : floor(uFill + r) / 255.); }`

let map: THREE.WebGLRenderTarget | null = null, mesh: THREE.Mesh | null = null, fill: THREE.ShaderMaterial | null = null, N = 2048
const A = new Float32Array(CAP * 4), B = new Float32Array(CAP * 4), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); let count = 0, any = false, cx = 1e9, cz = 1e9, seed = 0
const S = soil(), mod = (v: number) => ((v % SIZE) + SIZE) % SIZE
/** 0..1: how soft the ground is here. */
export function softAt(x: number, z: number) {
  if (!WIDE || !wideReady()) return 0
  if (Math.abs(x) < 256 && Math.abs(z) < 256) { const up = heightAt(x, z) - WATER_LEVEL; return up < 0 || up > 0.8 ? 0 : smooth(0.8, 0.45, up) * smooth(0.5, 0.3, slopeAt(x, z)) } // the shore of the lake and the river
  soilAt(x, z, S); return S.above < 0 && S.sand + S.mud < 0.2 ? 0 : Math.min(1, S.sand + S.snow + S.mud + S.shingle * 0.8)
}
function put(k: number, tx: number, tz: number, yaw: number, size: number, depth: number, len: number) { if (count >= CAP) return; const i = count++ * 4; A[i] = tx; A[i + 1] = tz; A[i + 2] = yaw; A[i + 3] = size; B[i] = k; B[i + 1] = depth; B[i + 2] = seed; B[i + 3] = len }
let mine = true
/** Something presses the ground. See the top of the file. False: the frame's list is full. */
export function press(kind: PrintKind, x: number, z: number, yaw: number, size: number, depth: number, x2?: number, z2?: number) { if (kind !== 'furrow') mine = false; stamp(kind, x, z, yaw, size, depth, x2, z2); return count < CAP - 8 }
/** How much has fallen into every print since the start, 1 = a full one is gone. */
export const filled = { now: 0 }
export const inWindow = (x: number, z: number) => Math.abs(x - cx) <= 28 && Math.abs(z - cz) <= 28
function stamp(kind: PrintKind, x: number, z: number, yaw: number, size: number, depth: number, x2 = x, z2 = z) {
  if (!map || Math.abs(x - cx) > 29 || Math.abs(z - cz) > 29) return; const soft = softAt(x, z); if (soft < 0.3) return
  if (kind === 'paw' && S.snow > 0.5 && (Math.abs(x) > 256 || Math.abs(z) > 256)) stamp('body', x, z, yaw, size * 1.5, depth * 0.52) // snow gives way all round the paw: a deep soft hole, the toes at the bottom of it
  let len = 0; if (kind === 'furrow') { const dx = x - x2, dz = z - z2; len = Math.hypot(dx, dz); if (len > 6) return; if (len > 0.01) yaw = Math.atan2(dx, dz); x = (x + x2) / 2; z = (z + z2) / 2 }
  seed = (seed * 16807 + 0.317) % 1; const k = KINDS.indexOf(kind), r = size + len / 2 + 0.3, u = mod(x), v = mod(z), d = Math.min(1, depth * soft * (kind === 'paw' && S.snow > 0.5 && (Math.abs(x) > 256 || Math.abs(z) > 256) ? 0.5 : 1))
  for (const a of [0, -SIZE, SIZE]) if (u + a > -r && u + a < SIZE + r) for (const b of [0, -SIZE, SIZE]) if (v + b > -r && v + b < SIZE + r) put(k, u + a, v + b, yaw, size, d, len)
}
export function setupPrints(ctx: Ctx) {
  if (!WIDE) return
  N = ctx.quality === 'low' ? 1024 : 2048; map = rt(N, N, { type: THREE.UnsignedByteType, format: THREE.RGFormat, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }); printUniforms.uPrint.value = map.texture; printUniforms.uPrintPx.value = SIZE / N
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3])
  for (const [n, a] of [['iA', A], ['iB', B]] as const) g.setAttribute(n, new THREE.InstancedBufferAttribute(a, 4).setUsage(THREE.DynamicDrawUsage))
  const max = { blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, side: THREE.DoubleSide } as const
  mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vert, fragmentShader: frag, ...max })); mesh.frustumCulled = false
  fill = pass(fillFrag, { uH: { value: wideHeights() }, uMid: { value: new THREE.Vector2() }, uTide, uFill: { value: 0 }, uSeed: { value: 0 } }, { blending: THREE.CustomBlending, blendEquation: THREE.ReverseSubtractEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false })
}
const was = new THREE.Color()
function wipe(r: THREE.WebGLRenderer, x: number, z: number, w: number, h: number) { map!.scissorTest = true; map!.scissor.set(x, z, w, h); r.setRenderTarget(map); r.clear(true, false, false); map!.scissorTest = false }
/** Strips the window leaves behind are wiped, so that they are fresh when they come in on the other side. */
function follow(r: THREE.WebGLRenderer, x: number, z: number) {
  const X = Math.round(x / CELL) * CELL, Z = Math.round(z / CELL) * CELL; if (X === cx && Z === cz) return
  if (any) { r.getClearColor(was); const a = r.getClearAlpha(), t = r.getRenderTarget(); r.setClearColor(0, 0); const px = N / SIZE, dx = X - cx, dz = Z - cz
    if (Math.abs(dx) >= SIZE || Math.abs(dz) >= SIZE) { wipe(r, 0, 0, N, N); any = false }
    else { for (let i = 0; i < Math.abs(dx); i += CELL) wipe(r, mod(dx > 0 ? cx + SIZE / 2 + i : cx - SIZE / 2 - i - CELL) * px, 0, CELL * px, N); for (let i = 0; i < Math.abs(dz); i += CELL) wipe(r, 0, mod(dz > 0 ? cz + SIZE / 2 + i : cz - SIZE / 2 - i - CELL) * px, N, CELL * px) }
    r.setRenderTarget(t); r.setClearColor(was, a) }
  cx = X; cz = Z; printUniforms.uPrintAt.value.set(cx, cz, any ? 1 : 0)
}
/** Whoever lets snow or rain fall says so here: prints then fill in two minutes. */
export const falling = { now: 0 }
let walked = 0, side = 1, lx = 0, lz = 0, next = 0, tideWas = 0
export function updatePrints(ctx: Ctx, dt: number) {
  if (!map) return
  const r = ctx.renderer, p = ctx.player.position; follow(r, p.x, p.z)
  if (mine) { const dx = p.x - lx, dz = p.z - lz, d = Math.hypot(dx, dz); lx = p.x; lz = p.z // until critters press for themselves
    if (d > 2.5 || p.y - ctx.space.groundAt(p.x, p.z, p.y) > 0.2) walked = 0; else if ((walked += d) > 0.52) { walked = 0; side = -side; const yaw = Math.atan2(dx, dz); stamp('paw', p.x + Math.cos(yaw) * 0.13 * side, p.z - Math.sin(yaw) * 0.13 * side, yaw - side * 0.12, 0.27, 0.95) } }
  const t = r.getRenderTarget()
  if (count) { const g = mesh!.geometry as THREE.InstancedBufferGeometry; g.instanceCount = count; for (const n of ['iA', 'iB']) (g.attributes[n] as THREE.BufferAttribute).needsUpdate = true
    const ac = r.autoClear, sh = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false; r.setRenderTarget(map); r.render(mesh!, cam); r.autoClear = ac; r.shadowMap.autoUpdate = sh; count = 0; any = true; printUniforms.uPrintAt.value.z = 1 }
  // about twenty minutes to fill in still weather, a tenth of that in falling snow or rain
  filled.now += (falling.now > 0 ? 17 : 1.7) / 255 / 8 * dt
  if (any && (ctx.time > next || uTide.value > tideWas + 0.03)) { next = ctx.time + 8; tideWas = uTide.value; const u = fill!.uniforms; u.uMid.value.set(cx, cz); u.uFill.value = falling.now > 0 ? 17 : 1.7; u.uSeed.value = (ctx.time * 7) % 997; draw(r, fill!, map) } else if (uTide.value < tideWas) tideWas = uTide.value
  r.setRenderTarget(t)
}
/** For tests: how deep the ground is pressed at a place, 0..1. */
export function readPrint(ctx: Ctx, x: number, z: number) { const b = new Uint8Array(4), px = N / SIZE; ctx.renderer.readRenderTargetPixels(map!, Math.floor(mod(x) * px), Math.floor(mod(z) * px), 1, 1, b); return b[0] / 255 }
