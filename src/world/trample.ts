/**
 * TRAMPLE MAP: ground that remembers who walked on it. A 32 m window that follows the player, 8 texels per metre.
 * Texels are addressed by world position modulo the window, so nothing is resampled (or blurred) as it moves.
 *
 * To use it in a material: spread `trampleUniforms` into its uniforms, include TRAMPLE_GLSL, then in the vertex shader
 *   vec4 t = trampleAt(worldRoot.xz);   // xy: lean, direction * 0..1    z: how flattened 0..1    w: wear 0..1, fades over a minute
 * Grass: rotate the blade by t.xy (see arcBend) and shorten it a little by t.z. Soil, sand, snow: use t.w for prints and scuffs.
 * Anything returned by ctx.makeCritter already walks on it. Add other things with `tramplers.add(...)`.
 */
import * as THREE from 'three'
import type { Ctx, System } from '../core/types.ts'
import { draw, pass, rt } from './gpu.ts'
import { setupPrints, updatePrints } from './prints.ts'
/** Prints and furrows in snow, sand and mud: see prints.ts. */
export { press, type PrintKind } from './prints.ts'

const N = 256, PER_M = 8, SIZE = N / PER_M, MAX = 16, STEP = 1 / 60
export interface Trampler { object: THREE.Object3D; radius: number; /** 0..1 how hard it presses */ weight: number }
export const tramplers = new Set<Trampler>()

export const trampleUniforms = {
  uTrA: { value: null as THREE.Texture | null }, uTrB: { value: null as THREE.Texture | null },
  /** window centre x, z; 1 when live */ uTrWin: { value: new THREE.Vector3() },
}
export const TRAMPLE_GLSL = /* glsl */`
uniform highp sampler2D uTrA, uTrB; uniform vec3 uTrWin;
vec4 trampleAt(vec2 xz){
  vec2 e = abs(xz - uTrWin.xy); float k = uTrWin.z * (1. - smoothstep(${(SIZE / 2 - 3).toFixed(1)}, ${(SIZE / 2 - 0.5).toFixed(1)}, max(e.x, e.y)));
  if (k <= 0.) return vec4(0.);
  vec2 uv = xz * ${(1 / SIZE).toFixed(6)}; return vec4(textureLod(uTrA, uv, 0.).xy, textureLod(uTrB, uv, 0.).xy) * k;
}
/** Point at height h on a blade that curves evenly until its tip (at height H) has turned by |lean| radians.
 *  Length is preserved exactly: returns the offset from the root, xz sideways and y up. */
vec3 arcBend(vec2 lean, float h, float H){
  float a = length(lean); if (a < 1e-3 || H <= 0.) return vec3(0., h, 0.);
  a = min(a, 2.2); float c = a / H; vec2 s = normalize(lean) * (1. - cos(c * h)) / c; return vec3(s.x, sin(c * h) / c, s.y);
}
`
const stepFrag = /* glsl */`
layout(location=0) out vec4 oA; layout(location=1) out vec4 oB;
uniform sampler2D uA, uB; uniform vec2 uC, uC0; uniform vec4 uSeg[${MAX}]; uniform vec4 uP[${MAX}]; uniform int uN; uniform float uDt, uReset;
vec2 cell(vec2 t, vec2 c){ vec2 lo = c - ${N / 2}.; return lo + mod(t - lo, ${N}.); }
void main(){
  ivec2 ti = ivec2(gl_FragCoord.xy); vec2 t = vec2(ti), i = cell(t, uC); vec4 a = texelFetch(uA, ti, 0), b = texelFetch(uB, ti, 0);
  if (uReset > .5 || any(notEqual(i, cell(t, uC0)))){ a = vec4(0.); b = vec4(0.); }
  vec2 w = (i + .5) / ${PER_M}., lean = a.xy, vel = a.zw; float press = b.x, wear = b.y;
  // stays down while flattened, then springs up with a little wobble as the press lets go
  press *= exp(-uDt * .42); wear *= exp(-uDt * .03); float up = 1. - smoothstep(.08, .42, press);
  vel += (-lean * mix(1.5, 46., up) - vel * mix(9., 5., up)) * uDt; lean += vel * uDt;
  for (int k = 0; k < uN; k++){
    vec2 p0 = uSeg[k].xy, p1 = uSeg[k].zw, d = p1 - p0; float l2 = dot(d, d), s = l2 > 1e-6 ? clamp(dot(w - p0, d) / l2, 0., 1.) : 1.;
    vec2 q = w - (p0 + d * s); float r = uP[k].x, D = length(q); if (D > r) continue;
    float f = (1. - smoothstep(r * .35, r, D)) * uP[k].y; vec2 dir = q / max(D, .02) + uP[k].zw; dir /= max(length(dir), .3);
    vec2 to = dir * f; float hit = clamp(f * 1.6, 0., 1.);
    if (dot(to, to) > dot(lean, lean) * .5) { lean = mix(lean, to, hit * .45); vel *= 1. - hit; }
    press = max(press, f); wear = min(1., wear + f * f * uDt * 1.4 * min(1., sqrt(l2) / uDt * .5));
  }
  float m = length(lean); if (m > 1.) lean /= m;
  oA = vec4(lean, vel); oB = vec4(press, wear, 0., 1.);
}`

let live: { a: THREE.WebGLRenderTarget; b: THREE.WebGLRenderTarget; m: THREE.ShaderMaterial } | null = null
const last = new WeakMap<object, THREE.Vector3>(), p = new THREE.Vector3(), seen: Trampler[] = []
const inWorld = (o: THREE.Object3D | null, s: THREE.Object3D) => { while (o) { if (o === s) return true; o = o.parent } return false }
let acc = 0
export const trampleSystem: System = {
  name: 'trample',
  setup(ctx: Ctx) {
    const make = () => rt(N, N, { count: 2, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping })
    const seg = Array.from({ length: MAX }, () => new THREE.Vector4()), par = Array.from({ length: MAX }, () => new THREE.Vector4())
    live = { a: make(), b: make(), m: pass(stepFrag, { uA: { value: null }, uB: { value: null }, uC: { value: new THREE.Vector2(1e6, 1e6) }, uC0: { value: new THREE.Vector2(1e6, 1e6) }, uSeg: { value: seg }, uP: { value: par }, uN: { value: 0 }, uDt: { value: STEP }, uReset: { value: 1 } }) }
    tramplers.add({ object: ctx.player.object, radius: 0.62, weight: 1 }); setupPrints(ctx)
  },
  update(ctx, dt) {
    if (!live) return
    const on = ctx.space.id === 'world'; trampleUniforms.uTrWin.value.z = on ? 1 : 0; if (!on) return; updatePrints(ctx, dt)
    // Fixed steps, at most three a frame; a long hitch simply loses a little spring time.
    acc = Math.min(acc + dt, STEP * 3); const steps = Math.floor(acc / STEP + 1e-6); if (!steps) return; acc -= steps * STEP
    const u = live.m.uniforms, me = ctx.player.position; u.uC0.value.copy(u.uC.value); u.uC.value.set(Math.round(me.x * PER_M), Math.round(me.z * PER_M))
    seen.length = 0; for (const t of tramplers) { if (seen.length < MAX && inWorld(t.object, ctx.space.scene)) seen.push(t) }
    let n = 0
    for (const t of seen) {
      p.setFromMatrixPosition(t.object.matrixWorld); if (t.object === ctx.player.object) p.copy(me)
      const b = last.get(t) ?? last.set(t, p.clone()).get(t)!, dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz)
      // airborne, on a bridge, or out of the window: leaves no mark. A jump of more than 2.5 m is a teleport.
      const g = ctx.space.groundAt(p.x, p.z, p.y), land = p.y - g < 0.35 && Math.abs(p.x - me.x) < SIZE / 2 && Math.abs(p.z - me.z) < SIZE / 2
      if (land) { const j = d > 2.5; u.uSeg.value[n].set(j ? p.x : b.x, j ? p.z : b.z, p.x, p.z); const k = d > 1e-3 && !j ? 0.9 / d : 0; u.uP.value[n++].set(t.radius, t.weight, dx * k, dz * k) }
      b.copy(p)
    }
    u.uN.value = n
    for (let i = 0; i < steps; i++) {
      u.uA.value = live.a.textures[0]; u.uB.value = live.a.textures[1]; draw(ctx.renderer, live.m, live.b)
      const s = live.a; live.a = live.b; live.b = s; u.uC0.value.copy(u.uC.value); u.uReset.value = 0
    }
    ctx.renderer.setRenderTarget(null)
    trampleUniforms.uTrA.value = live.a.textures[0]; trampleUniforms.uTrB.value = live.a.textures[1]; trampleUniforms.uTrWin.value.set(me.x, me.z, 1)
  },
}
/** For tests: [leanX, leanZ, press, wear] at a world position. Slow (reads back from the GPU). */
export function readTrample(ctx: Ctx, x: number, z: number) {
  const o: number[] = [], i = ((Math.floor(x * PER_M) % N) + N) % N, j = ((Math.floor(z * PER_M) % N) + N) % N
  for (const k of [0, 1]) { const b = new Uint16Array(4); ctx.renderer.readRenderTargetPixels(live!.a, i, j, 1, 1, b, undefined, k); o.push(THREE.DataUtils.fromHalfFloat(b[0]), THREE.DataUtils.fromHalfFloat(b[1])) }
  return o
}
