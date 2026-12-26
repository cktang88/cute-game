/** Lamp halos (one draw call), a small pool of real lights that follows the player, chimney smoke, steam, drifting motes. */
import * as THREE from 'three'
import { onLamps } from './lanes.ts'
import type { Ctx } from '../core/types.ts'
import { uniforms, WIND_GLSL } from '../core/uniforms.ts'
import { lamps, type Lamp } from './kit.ts'

/** x, y, z, [scale] */
export const smokes: [number, number, number, number?][] = []
/** x, y, z, radius, count */
export const steams: [number, number, number, number, number][] = []
/** Falling petals: x, y, z, radius, height, count, colour */
export const petals: [number, number, number, number, number, number, string][] = []

/** Columns of sunlight: x, y, z, radius, count, height */
export const shafts: [number, number, number, number, number, number][] = []

/** Glows that move and pulse (lamp halos are fixed once built). One draw call; set() each frame. */
export function glows(n: number) {
  const P = new Float32Array(n * 3), C = new Float32Array(n * 3), S = new Float32Array(n), g = new THREE.BufferGeometry(), at = (a: Float32Array, k: number) => new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage)
  g.setAttribute('position', at(P, 3)); g.setAttribute('aC', at(C, 3)); g.setAttribute('aS', at(S, 1))
  const mesh = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uH: { value: 900 } },
    vertexShader: `attribute vec3 aC; attribute float aS; varying vec3 vC; uniform float uH; void main(){ vec4 p = modelViewMatrix*vec4(position,1.); vC = aC; p.xyz += normalize(-p.xyz)*min(aS*1.1, -p.z*.4); gl_Position = projectionMatrix*p; gl_PointSize = clamp(aS*2.4*projectionMatrix[1][1]*uH*.5/max(-p.z,.5), 2., 420.); if (dot(aC, vec3(1.)) < .01) gl_Position = vec4(2.,2.,2.,1.); }`,
    fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord-.5)*2.; if (d>1.) discard; float a = pow(max(0.,1.-d),2.6)*.45 + pow(max(0.,1.-d*3.2),2.)*.7; gl_FragColor = vec4(vC*a, 1.); }` }))
  mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.visible = false
  return { mesh, set(i: number, x: number, y: number, z: number, size: number, c: readonly number[], on: number) { P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; S[i] = size; for (let k = 0; k < 3; k++) C[i * 3 + k] = c[k] * on }, flush() { for (const k in g.attributes) g.attributes[k].needsUpdate = true } }
}

const FOG_V = '#include <fog_pars_vertex>', FOG_F = '#include <fog_pars_fragment>'
let pool: THREE.PointLight[] = [], cand: Lamp[] = [], t = 0
export function setupFx(ctx: Ctx) {
  const scene = ctx.spaces.world.scene, add = (m: THREE.Object3D, o = 5) => { m.frustumCulled = false; m.renderOrder = o; scene.add(m); return m }
  const U = () => THREE.UniformsUtils.merge([THREE.UniformsLib.fog])
  { const n = lamps.length, P = new Float32Array(n * 3), C = new Float32Array(n * 3), S = new Float32Array(n * 3); lamps.forEach((l, i) => { P.set([l.x, l.y, l.z], i * 3); C.set(l.c, i * 3); S.set([l.size, l.always ? 1 : 0, i * 1.7 % 6.28], i * 3) })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aC', new THREE.BufferAttribute(C, 3)); g.setAttribute('aS', new THREE.BufferAttribute(S, 3))
    const size = () => { let ch = false; lamps.forEach((l, i) => { const v = Math.fround(l.size * l.on); if (i < n && S[i * 3] !== v) { S[i * 3] = v; ch = true } }); if (ch) g.attributes.aS.needsUpdate = true }; onLamps(size); size()
    add(new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: uniforms.uTime, uNight: uniforms.uNight, uGolden: uniforms.uGolden, uH: { value: 900 } },
      vertexShader: `attribute vec3 aC, aS; varying vec3 vC; uniform float uTime, uNight, uGolden, uH; void main(){ vec4 p = modelViewMatrix*vec4(position,1.); float on = max(aS.y*(.35+.65*uNight), smoothstep(.1,.6,uNight+uGolden*.3)); float fl = .92+.08*sin(uTime*2.3+aS.z)*sin(uTime*3.9+aS.z*2.); vC = aC*on*fl*.6; p.xyz += normalize(-p.xyz)*min(.35, -p.z*.3); gl_Position = projectionMatrix*p; gl_PointSize = on*aS.x < .01 ? 0. : clamp(aS.x*2.4*projectionMatrix[1][1]*uH*.5/max(-p.z,.5), 2., 420.); if (on < .01) gl_Position = vec4(2.,2.,2.,1.); }`,
      fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord-.5)*2.; float a = pow(max(0.,1.-d),2.6)*.55 + pow(max(0.,1.-d*3.2),2.)*.7; gl_FragColor = vec4(vC*a, 1.); if (d>1.) discard; }` }))) }
  { // smoke and steam: soft puffs, instanced quads driven entirely in the shader
    const rows: number[][] = []; for (const s of smokes) for (let i = 0; i < 9; i++) rows.push([s[0], s[1], s[2], i / 9, 0, s[3] ?? 1]); for (const s of steams) for (let i = 0; i < s[4]; i++) { const a = i * 2.4, r = Math.sqrt((i + .5) / s[4]) * s[3]; rows.push([s[0] + Math.cos(a) * r, s[1], s[2] + Math.sin(a) * r, (i * .618) % 1, 1, 1.6]) }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = rows.length
    g.setAttribute('aO', new THREE.InstancedBufferAttribute(new Float32Array(rows.flatMap(r => r.slice(0, 3))), 3)); g.setAttribute('aK', new THREE.InstancedBufferAttribute(new Float32Array(rows.flatMap(r => r.slice(3))), 3))
    add(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: { ...U(), uTime: uniforms.uTime, uWind: uniforms.uWind, uSunColor: uniforms.uSunColor, uSkyColor: uniforms.uSkyColor, uNight: uniforms.uNight },
      vertexShader: `${WIND_GLSL}\n${FOG_V}\nattribute vec3 aO, aK; varying vec2 vP; varying float vA, vS, vT, vB; void main(){ vP = position.xy; vS = aK.x*17.; vT = aK.y > .5 ? 1. : 0.; float sp = aK.y > .5 ? .09 : .075, a = fract(aK.x + uTime*sp); vec3 c = aO; vec2 w = normalize(uWind); if (aK.y > .5) { c.y += a*2.6; c.xz += w*a*1.3 + .4*vec2(sin(uTime*.3+vS), cos(uTime*.23+vS)); } else { c.y += a*5.5*aK.z; c.xz += w*a*a*4.5 + vec2(sin(a*7.+uTime*.4), cos(a*5.+uTime*.3))*.25*a; } float r = (aK.y > .5 ? .7+a*1. : .16+a*1.05)*aK.z; vA = smoothstep(0.,.15,a)*(1.-a)*(aK.y > .5 ? .30 : .42); vec4 mvPosition = viewMatrix*vec4(c,1.); mvPosition.xy += position.xy*r; vB = aK.y > .5 ? smoothstep(.05,1.,c.y - aO.y + position.y*r) : 1.; gl_Position = projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
      fragmentShader: `uniform vec3 uSunColor, uSkyColor; uniform float uTime, uNight; varying vec2 vP; varying float vA, vS, vT, vB;\n${FOG_F}\nfloat h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
 void main(){ float d = length(vP); float m = n(vP*1.8+vS+uTime*.12)*.6 + n(vP*4.+vS)*.4; float a = smoothstep(1.,.15,d+(m-.5)*.7)*vA*vB; /* steam thins out before it meets the ground, or it is cut off in a straight line */ if (a < .004) discard; vec3 sun = mix(uSunColor, vec3(dot(uSunColor, vec3(.34)))*vec3(.94,1.,1.04), vT*.8); vec3 c = mix(uSkyColor*.75+.12+vT*.1, sun*.8+.15+vT*.12, .45+.3*vP.y)*(1.-uNight*.72); gl_FragColor = vec4(c, a);\n#include <colorspace_fragment>\n#include <fog_fragment>\n}` })), 6) }
  if (petals.length) { const rows: number[][] = [], col = new THREE.Color(); for (const s of petals) { col.set(s[6]); for (let i = 0; i < s[5]; i++) { const a = i * 2.39996, r = Math.sqrt((i + .5) / s[5]) * s[3]; rows.push([s[0] + Math.cos(a) * r, s[1], s[2] + Math.sin(a) * r, (i * .618) % 1, s[4], (i * .377) % 1, col.r, col.g, col.b]) } }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = rows.length
    for (const [n, a] of [['aO', 0], ['aK', 3], ['aC', 6]] as const) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(rows.flatMap(r => r.slice(a, a + 3))), 3))
    add(new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: true, uniforms: { ...U(), uTime: uniforms.uTime, uWind: uniforms.uWind, uSunColor: uniforms.uSunColor, uNight: uniforms.uNight },
      vertexShader: `${WIND_GLSL}\n${FOG_V}\nattribute vec3 aO, aK, aC; varying vec3 vC; varying vec2 vP; void main(){ vP = position.xy; float a = fract(aK.x + uTime*(.045+aK.z*.03)); vec3 c = aO; c.y += aK.y*(1.-a); float s = aK.z*40.; vec2 w = normalize(uWind); c.xz += w*a*5. + vec2(sin(uTime*.9+s), cos(uTime*.7+s*1.3))*.6*(.3+a); float t = uTime*(1.4+aK.z)+s; vec3 q = position*vec3(.07,.06,.06)*(a>.96?(1.-a)*25.:1.)*smoothstep(1.4,2.8,distance(cameraPosition,c)) /* none before the lens */; q.yz = mat2(cos(t),sin(t),-sin(t),cos(t))*q.yz; q.xy = mat2(cos(t*.7),sin(t*.7),-sin(t*.7),cos(t*.7))*q.xy; vC = aC*(.8+.35*sin(t)); vec4 mvPosition = viewMatrix*vec4(c+q,1.); gl_Position = projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
      fragmentShader: `uniform vec3 uSunColor; uniform float uNight; varying vec3 vC; varying vec2 vP;\n${FOG_F}\nvoid main(){ if (abs(vP.y) > .62*(1.-vP.x*vP.x)) discard; /* a leaf, pointed at both ends */ gl_FragColor = vec4(vC*(uSunColor*.75+.25)*(1.-.75*uNight), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}` })), 4) }
  if (shafts.length) { const rows: number[][] = []; for (const s of shafts) for (let i = 0; i < s[4]; i++) { const a = i * 2.39996, r = Math.sqrt((i + .5) / s[4]) * s[3]; rows.push([s[0] + Math.cos(a) * r, s[1] - 1, s[2] + Math.sin(a) * r, .5 + ((i * .618) % 1) * 1.1, s[5], i * 1.3]) }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = rows.length
    for (const [n, a] of [['aO', 0], ['aK', 3]] as const) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(rows.flatMap(r => r.slice(a, a + 3))), 3))
    add(new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: uniforms.uTime, uSunDir: uniforms.uSunDir, uSunColor: uniforms.uSunColor, uNight: uniforms.uNight },
      vertexShader: `uniform vec3 uSunDir; uniform float uTime; attribute vec3 aO, aK; varying vec2 vP; varying float vA; void main(){ vec3 d = normalize(uSunDir + vec3(0.,.35,0.)), c = aO + d*position.y*aK.y; vec3 v = normalize(cameraPosition - c), s = normalize(cross(d, v)); c += s*position.x*aK.x*(1.+position.y*.4); vP = position.xy; float dist = distance(cameraPosition, aO); vA = (.55+.45*sin(uTime*.35+aK.z))*smoothstep(3.,9.,dist)*(1.-smoothstep(55.,95.,dist)); gl_Position = projectionMatrix*viewMatrix*vec4(c,1.); }`,
      fragmentShader: `uniform vec3 uSunColor; uniform float uNight; varying vec2 vP; varying float vA; void main(){ float a = pow(max(0.,1.-abs(vP.x)),2.)*smoothstep(0.,.12,vP.y)*(1.-smoothstep(.45,1.,vP.y))*vA*.085*(1.-uNight*.9); gl_FragColor = vec4(uSunColor*a, 1.); }` })), 7) }
  const k = ctx.quality === 'high' ? 3 : ctx.quality === 'medium' ? 2 : 0; for (let i = 0; i < k; i++) { const l = new THREE.PointLight('#ffb060', 0, 11, 1.7); l.position.set(0, -50, 0); scene.add(l); pool.push(l) }
  cand = lamps.filter(l => l.power > 0)
}
export function updateFx(ctx: Ctx, dt: number) {
  if (!pool.length) return
  const u = ctx.uniforms, on = Math.min(1, Math.max(0, (u.uNight.value + u.uGolden.value * .25 - .15) * 2)); t -= dt
  if (t <= 0) { t = .25; const p = ctx.player.position; for (const l of cand) (l as any).d = (l.x - p.x) ** 2 + (l.y - p.y) ** 2 + (l.z - p.z) ** 2; cand.sort((a, b) => (a as any).d - (b as any).d)
    pool.forEach((q, i) => { const cur = (q as any).lamp as Lamp | undefined, want = cand.slice(0, pool.length); if (cur && want.includes(cur)) return; const free = want.find(w => !pool.some(o => (o as any).lamp === w)); if (free) (q as any).next = free; else if (!cur) (q as any).next = want[i] }) }
  for (const q of pool as any[]) { // fade out, move, fade in, so lights never pop
    const n = q.next as Lamp | undefined; if (n && q.intensity > .02 && q.lamp) { q.intensity = Math.max(0, q.intensity - dt * 24); continue }
    if (n) { q.lamp = n; q.next = undefined; q.position.set(n.x, n.y, n.z); q.color.setRGB(...n.c); q.intensity = 0 }
    const L = q.lamp as Lamp | undefined, tgt = L ? L.power * 9 * L.on * (L.always ? Math.max(on, .5) : on) * (.95 + .05 * Math.sin(ctx.time * 7 + L.x)) : 0; q.intensity += (tgt - q.intensity) * Math.min(1, dt * 5)
  }
}
