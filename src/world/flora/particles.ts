import * as THREE from 'three'
import type { Ctx } from '../../core/types.ts'
import { WIND_GLSL } from '../../core/uniforms.ts'
import { clamp, heightAt, noise, poi, rng } from '../layout.ts'
import { fields } from './fields.ts'
import { shared } from './material.ts'
import { theStand } from './place.ts'
import { lamps } from '../../explore/kit.ts'
import { onCull } from './scatter.ts'
import { _setShaker } from './api.ts'
const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g }
const FALL_V = /* glsl */`
attribute vec4 iA; attribute vec4 iB; varying vec3 vC; varying vec2 vQ; varying float vL; varying float vD; uniform vec3 uEye; uniform vec3 uSunDir;
${WIND_GLSL}
void main(){ float life = iB.x, t = fract((uTime+iB.y)/life), h = iA.w; vec3 p = iA.xyz; vec2 w = windAt(vec3(p.x,0.,p.z));
  float fall = min(1., t*1.25); p.y += h*(1.-fall)+.04; p.xz += normalize(uWind)*fall*h*.55 + w*2.*fall + vec2(sin(uTime*1.3+iB.y*9.), cos(uTime*1.1+iB.y*7.))*.4*sin(fall*3.14);
  float a = (uTime*1.7+iB.y*13.)*(1.-step(1.,fall)) + iB.y*5., b = fall < 1. ? sin(uTime*2.3+iB.y*5.)*1.1 : 1.45; vec3 q = vec3(position.x, position.y*.8, 0.)*iB.z*smoothstep(0.,.06,t)*smoothstep(1.,.94,t);
  float cb=cos(b), sb=sin(b), ca=cos(a), sa=sin(a); q = vec3(q.x, q.y*cb, q.y*sb); vec3 n = vec3(0.,-sb,cb); q = vec3(ca*q.x+sa*q.z, q.y, ca*q.z-sa*q.x); n = vec3(sa*n.z,n.y,ca*n.z);
  float pk = floor(iB.w); vC = vec3(floor(pk/65536.),mod(floor(pk/256.),256.),mod(pk,256.))/255.; vQ = position.xy; vL = .55+.45*abs(dot(n,uSunDir)); vD = distance(uEye,p); gl_Position = projectionMatrix*viewMatrix*vec4(p+q,1.); }`
const FALL_F = /* glsl */`varying vec3 vC; varying vec2 vQ; varying float vL; varying float vD; uniform vec3 uSunColor, uSkyColor, uFogColor; uniform float uNight;
void main(){ float r = length(vQ*vec2(1.25-.3*vQ.y,1.)); if (r > .95) discard; vec3 c = vC*(uSunColor*vL*mix(1.,.12,uNight)+uSkyColor*mix(.35,.12,uNight)); c = mix(c,uFogColor,smoothstep(40.,260.,vD)*.6); gl_FragColor = vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
const MOTE_V = /* glsl */`
attribute vec4 iA; attribute vec4 iB; uniform vec3 uEye; uniform vec3 uSunDir; uniform float uNight, uStill; uniform vec4 uPlayer; uniform sampler2D uWood; uniform highp sampler2D uLow; varying vec2 vQ; varying vec4 vC;
${WIND_GLSL}
void main(){ vec3 box = vec3(34.,1.,34.); vec2 d = normalize(uWind); vec3 p = iA.xyz*box; p.xz += d*uTime*.35; vec2 c = uEye.xz; p.xz = mod(p.xz-c+17.,34.)-17.+c; vec4 wd = texture2D(uWood, p.xz/512.+.5); float g = texture2D(uLow, p.xz/512.+.5).r*96.-8.;
  float fly = step(iB.x,.42), ph = iB.y*40.; p.y = max(g,-.05) + mix(.4+iA.y*5.5, .3+iA.y*1.9, fly) + sin(uTime*.6+ph)*.35;
  p += vec3(sin(uTime*.5+ph),0.,cos(uTime*.43+ph*1.7))*mix(.35,1.1,fly);
  // Fireflies are curious: whoever stands still for a while gets company.
  { vec2 to = uPlayer.xz-p.xz; float L = length(to)+1e-3; p.xz += to/L*fly*uStill*smoothstep(10.,5.,L)*max(L-1.5-iB.w*1.6,0.)*.7; }
  vec3 v = normalize(p-uEye); float dist = distance(p,uEye), sun = pow(max(dot(v,uSunDir),0.),3.);
  float seed = (1.-fly)*(.22+1.5*sun)*(1.-uNight)*mix(.75,1.,wd.r), blink = pow(.5+.5*sin(uTime*(.6+.5*iB.z)+ph),2.), glow = fly*uNight*blink*(.35+.65*smoothstep(.15,.6,wd.r));
  float s = mix(.011+.014*iB.w, .07, fly), a = max(seed,glow); s *= a > .01 ? 1. : 0.; a *= smoothstep(.8,2.,dist)*smoothstep(17.,12.,dist);
  s = max(s, dist*.0014); vC = vec4(mix(vec3(1.,.95,.8), vec3(1.38,1.7,.52), fly), a*mix(.8,1.,fly)); vQ = position.xy;
  vec3 R = vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), U = vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); gl_Position = projectionMatrix*viewMatrix*vec4(p+(R*position.x+U*position.y)*s*mix(1.6,2.6,fly),1.); }`
const MOTE_F = /* glsl */`varying vec2 vQ; varying vec4 vC; void main(){ float r = dot(vQ,vQ); if (r > 1.) discard; float q = sqrt(r), core = exp(-q*q*70.), a = vC.r > 1.2 ? core*3.+.1*pow(1.-q,3.) : pow(1.-r,2.5); gl_FragColor = vec4(vC.rgb*(1.+a), a*vC.a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
const MOTH_V = /* glsl */`
attribute vec4 iA; uniform vec3 uEye; uniform float uTime, uNight; varying float vK;
vec3 way(float t, float s){ return vec3(sin(t*1.9+s)+.5*sin(t*4.3+s*2.), .55*sin(t*2.7+s*3.)+.3*sin(t*5.9+s), cos(t*1.6+s*1.7)+.5*cos(t*3.8+s))*(.24+.2*fract(s*3.7)); }
void main(){ float s = iA.w, t = uTime*(.8+.4*fract(s)); vec3 o = way(t,s), d = normalize(way(t+.05,s)-o+1e-4); vec3 c = iA.xyz+o; float near = distance(c,uEye), z = .034*step(near,30.)*step(.4,near)*smoothstep(.3,.7,uNight);
  float f = sin(uTime*34.+s*9.)*.95+.25, side = sign(position.x)*abs(position.x); vec3 r = normalize(cross(vec3(0.,1.,0.),d)+1e-4), up = cross(d,r); vec3 w = c + (r*side*cos(f) + up*abs(position.x)*sin(f) - d*position.z)*z;
  vK = 1.2-min(length(o),1.); gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }`
const MOTH_F = /* glsl */`varying float vK; void main(){ gl_FragColor = vec4(vec3(.95,.72,.46)*vK, 1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function createParticles(ctx: Ctx, scene: THREE.Scene) {
  const u = ctx.uniforms, r = rng(99), k = ctx.quality === 'low' ? 0.4 : 1, pack = (h: string) => new THREE.Color(h).getHex(THREE.LinearSRGBColorSpace)
  const base = { uTime: u.uTime, uWind: u.uWind, uSunDir: u.uSunDir, uSunColor: u.uSunColor, uSkyColor: u.uSkyColor, uFogColor: u.uFogColor, uNight: u.uNight, uEye: shared.uEye }
  // ---- petals under the cherries, a slow leaf-fall everywhere else
  const A: number[] = [], B: number[] = []
  for (const t of theStand().trees) { if (t.rim || t.kind === 'pine') continue; const ch = t.kind === 'cherry', n = Math.round((ch ? 26 : t.kind === 'maple' ? 6 : 2) * k), R = (ch ? 4.2 : 4) * t.s
    for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * R, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d; A.push(x, heightAt(x, z), z, t.height * (0.45 + 0.4 * r())); B.push(9 + r() * 9, r() * 100, ch ? 0.045 + r() * 0.02 : 0.07, pack(ch ? ['#ffe3ec', '#fbc6d8', '#fff2f5'][i % 3] : t.kind === 'maple' ? ['#e07a35', '#c94f30'][i % 2] : ['#b9b848', '#c99a45'][i % 2])) } }
  // Sixty spare leaves for shakeTree.
  const spare = A.length / 4, SP = 60; for (let i = 0; i < SP; i++) { A.push(0, -500, 0, 1); B.push(1e6, 0, 0, 0) }
  const g = quad(), ia = new THREE.InstancedBufferAttribute(new Float32Array(A), 4), ib = new THREE.InstancedBufferAttribute(new Float32Array(B), 4); g.setAttribute('iA', ia); g.setAttribute('iB', ib)
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: base, vertexShader: FALL_V, fragmentShader: FALL_F, side: THREE.DoubleSide })); m.frustumCulled = false; m.name = 'flora:petals'; m.userData.noReflect = true; scene.add(m)
  let next = 0; const cols: Record<string, string> = { cherry: '#ffd9e6', maple: '#e07a35' }
  _setShaker((x, z) => { const t = theStand().trees.reduce((a, b) => (a.x - x) ** 2 + (a.z - z) ** 2 < (b.x - x) ** 2 + (b.z - z) ** 2 ? a : b); for (let i = 0; i < 20; i++) { const j = spare + next; next = (next + 1) % SP; const a = Math.random() * 6.28, d = Math.random() * 2.4, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, life = 5 + Math.random() * 3; ia.setXYZW(j, X, heightAt(X, Z), Z, t.height * (0.35 + 0.3 * Math.random())); ib.setXYZW(j, life, -ctx.time - 0.1 + life * 0.05, 0.075, pack(cols[t.kind] ?? '#a9c24a')) } ia.needsUpdate = ib.needsUpdate = true })
  // ---- seeds and pollen by day, fireflies by night: one cloud that travels with the camera
  const N = 256, d = new Uint8Array(N * N * 4), lo = new Uint8Array(N * N), F = fields(), H = 256
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + 0.5) * 2 - H, z = (j + 0.5) * 2 - H, ho = poi('mushrooms'); d[(j * N + i) * 4] = 255 * clamp(F.forest(x, z) + (Math.hypot(x - ho.x, z - ho.z) < 34 ? 0.8 : 0) + (noise(x * 0.05, z * 0.05) > 0.7 ? 0.25 : 0), 0, 1); lo[j * N + i] = 255 * clamp((heightAt(x, z) + 8) / 96, 0, 1) }
  const wood = new THREE.DataTexture(d, N, N); wood.minFilter = wood.magFilter = THREE.LinearFilter; wood.needsUpdate = true; const low = new THREE.DataTexture(lo, N, N, THREE.RedFormat); low.minFilter = low.magFilter = THREE.LinearFilter; low.needsUpdate = true
  const n = Math.round(620 * k), q = quad(), a1 = new Float32Array(n * 4).map(() => r()), b1 = new Float32Array(n * 4).map(() => r()); q.setAttribute('iA', new THREE.InstancedBufferAttribute(a1, 4)); q.setAttribute('iB', new THREE.InstancedBufferAttribute(b1, 4))
  const mm = new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: { ...base, uWood: { value: wood }, uLow: { value: low }, uStill: { value: 0 }, uPlayer: u.uPlayer }, vertexShader: MOTE_V, fragmentShader: MOTE_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); mm.frustumCulled = false; mm.renderOrder = 5; mm.name = 'flora:motes'; mm.userData.noReflect = true; scene.add(mm)
  // ---- moths round the lamps: two or three each, never leaving their light
  const still = (mm.material as THREE.ShaderMaterial).uniforms.uStill; let moths: THREE.Mesh | undefined, px = 0, pz = 0, last = ctx.time, held = 0
  onCull(() => { const p = ctx.player.position, dt = clamp(ctx.time - last, 0, 0.1); last = ctx.time; held = Math.hypot(p.x - px, p.z - pz) > 0.02 ? 0 : held + dt; px = p.x; pz = p.z; still.value += ((held > 3 ? 1 : 0) - still.value) * Math.min(1, dt * 0.7)
    if (moths) { moths.visible = u.uNight.value > 0.3; return } if (u.uNight.value < 0.3 || !lamps.length) return
    const M: number[] = []; for (const l of lamps) if (l.power > 0.3 && !l.always && l.c[0] > l.c[2] * 1.5) for (let i = 0; i < (ctx.quality === 'low' ? 1 : 3); i++) M.push(l.x, l.y, l.z, r() * 100)
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, -0.35, 1, 0, -0.9, 0.75, 0, 0.75, 0, 0, 0.3, -1, 0, -0.9, -0.75, 0, 0.75]), 3)); g.setIndex([0, 1, 2, 0, 2, 3, 0, 5, 4, 0, 3, 5]); g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(M), 4))
    moths = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: base, vertexShader: MOTH_V, fragmentShader: MOTH_F, side: THREE.DoubleSide })); moths.frustumCulled = false; moths.name = 'flora:moths'; moths.userData.noReflect = true; scene.add(moths) })
}
