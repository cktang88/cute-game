import * as THREE from 'three'
import { uniforms } from '../../core/uniforms.ts'
import { GEM_INFO, SMOOTH, type Cut, type Gem } from './spec.ts'
/**
 * Real cut stones. Each faceted gem is a convex solid given by its facet planes: the mesh is built from them, and the
 * fragment shader traces the refracted ray through the same planes with total internal reflection, absorption and
 * dispersion. Moonstone, amber and sun opal are polished domes with their own inner light.
 */
export interface Facet { n: THREE.Vector3; d: number; /** 0..7, or -1 for the table */ sector: number }
export const MAX_FACETS = 42
const facet = (phi: number, tilt: number, r: number, y: number, up: number, sx = 1, sz = 1): Facet => {
  // plane whose normal leans `tilt` from vertical, touching the circle of radius r at height y
  const n = new THREE.Vector3(Math.cos(phi) * Math.sin(tilt), up * Math.cos(tilt), Math.sin(phi) * Math.sin(tilt)), d0 = Math.sin(tilt) * r + up * Math.cos(tilt) * y
  n.x /= sx; n.z /= sz; const l = n.length(); n.divideScalar(l)
  return { n, d: d0 / l, sector: ((Math.floor((phi / (Math.PI * 2)) * 8 + 1e-4) % 8) + 8) % 8 }
}
const D = Math.PI / 180
function brilliant(sx: number, sz: number): Facet[] {
  const f: Facet[] = [{ n: new THREE.Vector3(0, 1, 0), d: 0.36, sector: -1 }]
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, b = a + Math.PI / 8
    f.push(facet(a, 36 * D, 0.99, 0.05, 1, sx, sz), facet(b, 44 * D, 1.0, 0.05, 1, sx, sz), facet(a, 42 * D, 0.99, -0.03, -1, sx, sz), facet(b, 49 * D, 0.985, -0.03, -1, sx, sz), facet(b, 24 * D, 0.72, 0.245, 1, sx, sz))
  }
  return f
}
function step(sx: number, sz: number): Facet[] {
  const f: Facet[] = [{ n: new THREE.Vector3(0, 1, 0), d: 0.3, sector: -1 }]
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 , cor = i % 2 ? 1.17 : 0.95
    f.push(facet(a, 62 * D, cor, 0.03, 1, sx, sz), facet(a, 36 * D, cor * 0.93, 0.16, 1, sx, sz), facet(a, 58 * D, cor, -0.03, -1, sx, sz), facet(a, 38 * D, cor * 0.8, -0.36, -1, sx, sz))
  }
  return f
}
/** Shapes that are not ellipses: `h` is how far the outline reaches in a direction, so any convex outline can be cut. */
function shaped(h: (phi: number) => number, warp = 0, table = 0.34): Facet[] {
  const f: Facet[] = [{ n: new THREE.Vector3(0, 1, 0), d: table, sector: -1 }]
  const put = (phi: number, tilt: number, k: number, y: number, up: number, sector: number) => { const s = Math.sin(tilt * D), c = Math.cos(tilt * D); f.push({ n: new THREE.Vector3(Math.cos(phi) * s, up * c, Math.sin(phi) * s), d: s * h(phi) * k + c * up * y, sector }) }
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, b = a - warp * Math.sin(2 * a) / 2, m = i % 2; put(b, m ? 46 : 39, 1, 0.05, 1, i >> 1); put(b, m ? 50 : 44, m ? 0.985 : 0.99, -0.03, -1, i >> 1); if (m) put(b, 24, 0.73, 0.235, 1, i >> 1) }
  return f
}
/** Outline reach by direction. The long way is z; pears point to +z, which settings turn upward. */
const REACH: Record<Cut, (phi: number) => number> = (() => {
  const el = (a: number, b: number) => (p: number) => Math.hypot(Math.cos(p) * a, Math.sin(p) * b), R = 1.33, c = 0.74
  return {
    round: el(1, 1), oval: el(0.84, 1.1), step: el(0.8, 1.1), dome: el(0.9, 1.08), bead: el(0.92, 0.92), peace: el(1.04, 1.04), gourd: el(0.74, 1.12),
    cushion: (p: number) => 0.42 * (Math.abs(Math.cos(p)) + Math.abs(Math.sin(p))) + 0.5,
    pear: (p: number) => Math.max(0.78 - 0.3 * Math.sin(p), 1.18 * Math.sin(p)),
    marquise: (p: number) => { const L = Math.sqrt(R * R - c * c), s = Math.abs(Math.sin(p)); return s < L / R ? R - c * Math.abs(Math.cos(p)) : L * s },
  }
})()
const rims = new Map<Cut, Float32Array>()
/** Distance from the middle to the edge of a cut at angle `a`, for settings that follow the stone. */
export function rimOf(cut: Cut, a: number) {
  let t = rims.get(cut)
  if (!t) { t = new Float32Array(96); const h = REACH[cut]; for (let i = 0; i < 96; i++) { let r = 9; for (let j = -40; j <= 40; j++) { const d = j / 40 * 1.35; r = Math.min(r, h(i / 96 * Math.PI * 2 + d) / Math.cos(d)) } t[i] = r } rims.set(cut, t) }
  const x = ((a / (Math.PI * 2)) % 1 + 1) % 1 * 96, i = Math.floor(x), f = x - i; return t[i % 96] * (1 - f) + t[(i + 1) % 96] * f
}
/** Facets for a cut, or null when it is polished round. */
export function facetsOf(cut: Cut): Facet[] | null {
  return cut === 'round' ? brilliant(1, 1) : cut === 'oval' ? brilliant(0.84, 1.1) : cut === 'step' ? step(0.8, 1.1) : cut === 'cushion' ? shaped(REACH.cushion) : cut === 'pear' ? shaped(REACH.pear) : cut === 'marquise' ? shaped(REACH.marquise, 0.5, 0.28) : null
}
export const isRound = (c: Cut) => c === 'dome' || c === 'bead' || c === 'peace' || c === 'gourd'
/** How far a cut reaches below its girdle, so the seat can clear it. */
export const depthOf = (c: Cut) => c === 'dome' ? 0.2 : c === 'peace' ? 0.24 : c === 'bead' ? 0.92 : c === 'gourd' ? 0.74 : 0.9
/** A gourd's outline: how wide, how far along. */
const GOURD = [[0, -1.12], [0.3, -1.08], [0.62, -0.86], [0.74, -0.52], [0.66, -0.16], [0.4, 0.13], [0.3, 0.25], [0.4, 0.42], [0.47, 0.62], [0.38, 0.86], [0.17, 1.02], [0.07, 1.12], [0, 1.14]]
let gourd: number[][] | null = null
const known = new Map<Cut, Facet[] | null>(), planes = (c: Cut) => { let f = known.get(c); if (f === undefined) known.set(c, f = facetsOf(c)); return f }
/** How deep a point lies inside a stone, in girdle radii; 0 or less is outside. */
export function sunk(cut: Cut, x: number, y: number, z: number) {
  const fs = planes(cut); if (fs) { let d = 9; for (const f of fs) d = Math.min(d, f.d - f.n.x * x - f.n.y * y - f.n.z * z); return d }
  if (cut === 'bead') return 0.92 - Math.hypot(x, y, z)
  if (cut === 'peace') return (1 - Math.hypot((Math.hypot(x, z) - 0.67) / 0.37, y / 0.24)) * 0.24
  if (cut === 'gourd') {
    if (!gourd) { const c = new THREE.SplineCurve(GOURD.map(q => new THREE.Vector2(q[0], q[1]))); gourd = Array.from({ length: 45 }, (_, i) => { const q = c.getPoint(i / 44); return [Math.max(0, q.x), q.y] }) }
    const q = Math.hypot(x, y); let d = 9, inn = false; for (let i = 0; i < 44; i++) { const [a, b] = gourd[i], [c, e] = gourd[i + 1], ux = c - a, uy = e - b, t = Math.max(0, Math.min(1, ((q - a) * ux + (z - b) * uy) / (ux * ux + uy * uy))); d = Math.min(d, Math.hypot(q - a - ux * t, z - b - uy * t)); if (z >= b && z < e) inn = q < a + (z - b) / (e - b) * ux } return inn ? d : -d
  }
  const r = rimOf('dome', Math.atan2(z, x)); return y < -0.08 ? Math.min(y + 0.2, (r - Math.hypot(x, z)) * 0.9) : (1 - Math.hypot(Math.hypot(x, z) / r, (y + 0.08) / 0.66)) * 0.6
}
const skins = new Map<Cut, Float32Array>(), SA = 48, SY = 60
/** How far from the middle the stone's surface is, in direction `a` at height `y`: 0 where there is no stone. Metal that keeps outside this never runs through it. */
export function skinOf(cut: Cut, a: number, y: number) {
  let t = skins.get(cut)
  if (!t) { t = new Float32Array(SA * (SY + 1)); for (let i = 0; i < SA; i++) for (let j = 0; j <= SY; j++) { const b = i / SA * Math.PI * 2, yy = j / SY * 2 - 1, c = Math.cos(b), s = Math.sin(b); let r = 1.5; while (r > 0 && sunk(cut, c * r, yy, s * r) < 0) r -= 0.02; if (r > 0) { let lo = r, hi = r + 0.02; for (let k = 0; k < 5; k++) { const m = (lo + hi) / 2; if (sunk(cut, c * m, yy, s * m) < 0) hi = m; else lo = m } r = lo } t[i * (SY + 1) + j] = Math.max(0, r) } skins.set(cut, t) }
  if (y <= -1 || y >= 1) return 0; const u = ((a / (Math.PI * 2)) % 1 + 1) % 1 * SA, v = (y + 1) / 2 * SY, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, q = (m: number, n: number) => t![(m % SA) * (SY + 1) + n]
  return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g
}
/** What a stone looks like while it is still under the wheel. Same sectors, so cuts can arrive one at a time. */
export const roseFacets = () => brilliant(0.98, 0.98)
/** The rough: a lumpy solid slightly larger than the cut, one plane set per sector. */
export function roughFacets(seed: number): Facet[] {
  const f: Facet[] = [{ n: new THREE.Vector3(0.1, 1, -0.05).normalize(), d: 0.62, sector: -1 }]; let s = seed
  const r = () => (s = (s * 16807 + 11) % 2147483647) / 2147483647
  for (let i = 0; i < 8; i++) for (const up of [1, -1]) f.push({ ...facet((i + 0.15 + r() * 0.7) / 8 * Math.PI * 2, (48 + r() * 26) * D, 1.14 + r() * 0.14, 0, up), sector: i })
  return f
}
/** Convex solid from planes. Flat normals. */
export function solid(fs: Facet[]): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], v = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3()
  for (const f of fs) {
    // clip a big quad by every other plane
    t1.crossVectors(f.n, Math.abs(f.n.y) > 0.9 ? v.set(1, 0, 0) : v.set(0, 1, 0)).normalize(); t2.crossVectors(f.n, t1)
    let poly = [[-4, -4], [4, -4], [4, 4], [-4, 4]].map(([a, b]) => new THREE.Vector3().copy(f.n).multiplyScalar(f.d).addScaledVector(t1, a).addScaledVector(t2, b))
    for (const g of fs) {
      if (g === f || !poly.length) continue
      const out: THREE.Vector3[] = []
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length], da = g.n.dot(a) - g.d, db = g.n.dot(b) - g.d
        if (da <= 1e-7) out.push(a)
        if ((da < -1e-7 && db > 1e-7) || (da > 1e-7 && db < -1e-7)) out.push(a.clone().lerp(b, da / (da - db)))
      }
      poly = out
    }
    for (let i = 1; i < poly.length - 1; i++) for (const p of [poly[0], poly[i], poly[i + 1]]) { pos.push(p.x, p.y, p.z); nor.push(f.n.x, f.n.y, f.n.z) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.computeBoundingSphere(); return g
}
/** Smooth bodies: a cabochon, a bead with its drill hole, a peace ring, a gourd lying along z. */
function body(cut: Cut) {
  const v = (x: number, y: number) => new THREE.Vector2(x, y)
  if (cut === 'bead') return new THREE.SphereGeometry(0.92, 40, 28)
  if (cut === 'peace') { const p: THREE.Vector2[] = []; for (let i = 0; i <= 36; i++) { const a = i / 36 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); p.push(v(0.67 + Math.sign(c) * Math.pow(Math.abs(c), 0.8) * 0.37, Math.sign(s) * Math.pow(Math.abs(s), 0.9) * 0.24)) } return new THREE.LatheGeometry(p, 64) }
  if (cut === 'gourd') { const p: THREE.Vector2[] = [], at = GOURD; const c = new THREE.SplineCurve(at.map(q => v(q[0], q[1]))); for (let i = 0; i <= 44; i++) { const q = c.getPoint(i / 44); p.push(v(Math.max(0, q.x), q.y)) } return new THREE.LatheGeometry(p, 40).rotateX(Math.PI / 2) }
  return dome()
}
function dome() {
  const p: THREE.Vector2[] = [new THREE.Vector2(0, -0.2), new THREE.Vector2(0.9, -0.2)]
  for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI / 2; p.push(new THREE.Vector2(Math.cos(a), Math.sin(a) * 0.66 - 0.08)) }
  p[p.length - 1].x = 0
  return new THREE.LatheGeometry(p, 40).scale(0.9, 1, 1.08)
}

/** Day and night dimming for everything precious, shared with the metals. Set by jewelTick(). */
export const jewelLight = { value: 1 }
/** 1 where stones are looked at closely: four looks into each point instead of one. */
export const jewelFine = { value: 0 }
/** how cloudy a stone is, even when it is cut */
const MILK: Partial<Record<Gem, number>> = { jade: 0.86, pearl: 0.95, seaglass: 0.8, carnelian: 0.7, malachite: 1, moonstone: 0.62, sunopal: 0.3 }
const COMMON = /* glsl */`
uniform vec3 uSunDir, uSunColor; uniform float uLight, uTime; 
vec3 gemEnv(vec3 d){
  vec3 c = mix(vec3(.045,.04,.06), vec3(.62,.5,.4), smoothstep(-.6,.12,d.y));
  c = mix(c, vec3(.72,.92,1.25), smoothstep(0.,.75,d.y));
  c += vec3(1.,.9,.74) * 7. * smoothstep(.93,.965,dot(d, normalize(vec3(.55,.72,.42))));
  c += vec3(.75,.88,1.) * 4. * smoothstep(.95,.975,dot(d, normalize(vec3(-.72,.42,.35))));
  c += vec3(1.,.72,.55) * 3. * smoothstep(.955,.975,dot(d, normalize(vec3(.1,.3,-.95))));
  float s = sin(d.x*9.+1.)*sin(d.y*11.+2.)*sin(d.z*10.); c += vec3(1.,.96,.9) * 2.4 * pow(max(s,0.),5.);
  c += uSunColor * 5. * smoothstep(.985,.997,dot(d, uSunDir));
  c *= 1. - .55*smoothstep(.25,.6,abs(d.x))*step(abs(d.y-.15),.16);
  return c * uLight;
}`
const VERT = /* glsl */`
varying vec3 vP, vN, vCam; varying mat3 vRot;
void main(){ vP = position; vN = normal; mat4 inv = inverse(modelMatrix); vCam = (inv*vec4(cameraPosition,1.)).xyz;
  vRot = mat3(normalize(modelMatrix[0].xyz), normalize(modelMatrix[1].xyz), normalize(modelMatrix[2].xyz));
  gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`
const FRAG = /* glsl */`
#define N ${MAX_FACETS}
uniform vec4 uF[N]; uniform int uCount; uniform vec3 uColor; uniform float uIor, uDense, uRough, uGlow, uMilk, uFine; uniform vec3 uBill;
varying vec3 vP, vN, vCam; varying mat3 vRot;
${COMMON}
float h13(vec3 p){ p = fract(p*.1031); p += dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float nz(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
vec3 gem(vec3 vP){
  vec3 rd = normalize(vP - vCam), n = normalize(vN), eye = vRot*-rd;
  if (uRough > .01) n = normalize(n + uRough*.55*(vec3(nz(vP*7.),nz(vP*7.+9.),nz(vP*7.+21.))-.5));
  float c0 = clamp(-dot(rd,n),0.,1.), F = .05 + .6*pow(1.-c0,5.);
  vec3 sky = gemEnv(vRot*reflect(rd,n)); vec3 col = F * sky / (1. + 1.1*max(sky.r,sky.b)) * (1.-uRough*.8) * mix(.28, 1., smoothstep(.7, 1.5, max(sky.r,sky.b))); // a flat face flashes, but is not painted over
  vec3 r = refract(rd,n,1./uIor), p = vP, T = vec3(1.-F), sig = -log(max(uColor,vec3(.02)))*uDense*1.55, lit = vec3(0.);
  for (int b=0;b<5;b++){
    float t = 1e3; vec3 hn = vec3(0,1,0);
    for (int i=0;i<N;i++){ if (i>=uCount) break; float q = dot(uF[i].xyz,r); if (q>1e-4){ float s = (uF[i].w-dot(uF[i].xyz,p))/q; if (s>1e-4 && s<t){ t=s; hn=uF[i].xyz; } } }
    if (t > 50.) break;
    p += r*t; T *= exp(-sig*t);
    float ci = dot(r,hn), k = 1.-uIor*uIor*(1.-ci*ci);
    if (k > 0.) {
      float f = .06 + .94*pow(max(1.-sqrt(k),0.),4.);
      vec3 er = refract(r,-hn,uIor*.985), eg = refract(r,-hn,uIor), eb = refract(r,-hn,uIor*1.018);
      if (dot(er,er)<.5) er = eg; if (dot(eb,eb)<.5) eb = eg;
      vec3 o = vRot*eg; float you = 1. - .8*smoothstep(.8,.96,dot(o,eye)); // whoever looks stands in the light: that is where the dark facets come from
      lit += T*(1.-f)*you*vec3(gemEnv(vRot*er).r, gemEnv(o).g, gemEnv(vRot*eb).b); T *= f;
    }
    r = reflect(r,-hn); if (max(T.r,max(T.g,T.b))<.03) break;
  }
  { float y = max(lit.r,max(lit.g,lit.b)); lit *= mix(.38, 1.25, smoothstep(.06,.85,y)); } // white beside black, not one even tone
  // never let a stone go dead: a little of its own colour lives inside
  lit += uColor*uColor * (.07 + .17*uGlow) * uLight * (.6 + .8*max(dot(vRot*n, normalize(vec3(.4,.8,.4))),0.)) + T*uColor*.25*uLight;
  { vec3 wn = vRot*n, deep = uColor * mix(vec3(1.), uColor / max(uColor.r, max(uColor.g, uColor.b)), .6); float own = fract(sin(dot(floor(n*7.+.5), vec3(12.9,78.2,37.7)))*43758.5); lit = max(lit, deep * uLight * (.10 + .16*own + .24*max(wn.y, 0.)));
    lit += (deep*.9 + .12) * uLight * smoothstep(.93, .985, dot(wn, normalize(eye + vec3(-.30,.62,.10)))) * (1.-uMilk); } // in the shade its darkest facet is still its own colour
  vec3 frosted = mix(uColor, vec3(.86,.84,.82), .35) * (.3 + .62*max(dot(vRot*n,normalize(vec3(.5,.75,.4))),0.)) * (.75+.5*nz(vP*4.)) * uLight;
  if (uMilk > 0.) { vec3 wn = vRot*n, L = normalize(vec3(.5,.75,.42)); float wrap = clamp((dot(wn,L)+.6)/1.6,0.,1.), deep = nz(vP*2.6+vRot[0]), cl = .8+.3*nz(vP*5.+3.);
    vec3 body = uColor*(.22+.72*wrap)*cl*uLight + uBill*pow(max(dot(normalize(vRot*vP+vec3(0,.35,0)),normalize(vec3(-.35,.6,.75))),0.),3.)*(.6+.8*deep)*uLight; lit = mix(lit, body, uMilk); }
  return col + mix(lit, frosted, uRough*.86);
}
void main(){
  vec3 col; if (uFine > .5) { vec3 a = dFdx(vP)*.25, b = dFdy(vP)*.25; col = (min(gem(vP+a+b*.5),vec3(3.)) + min(gem(vP-a-b*.5),vec3(3.)) + min(gem(vP+b-a*.5),vec3(3.)) + min(gem(vP-b+a*.5),vec3(3.)))*.25; } else col = gem(vP);
  gl_FragColor = vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
const DOME = /* glsl */`
uniform vec3 uColor; uniform int uKind; uniform float uMilk, uSeed, uSet; varying vec3 vP, vN, vCam; varying mat3 vRot;
${COMMON}
vec3 h33(vec3 p){ p = vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453); }
vec3 spec(float h){ return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.); }
float uWin(vec3 v){ vec3 L = normalize(vec3(.5,.75,.42)), X = normalize(cross(vec3(0,1,0),L)), Y = cross(L,X); vec2 q = vec2(dot(v,X),dot(v,Y))/max(dot(v,L),.05); if (dot(v,L)<.05) return 0.; vec2 a = smoothstep(vec2(.24,.32),vec2(.17,.25),abs(q)); float bar = 1.-.55*smoothstep(.035,.012,abs(q.x)); return .85*a.x*a.y*bar*(.7+.5*q.y); } // a window in it, not a dot
float seg(vec3 o, vec3 d, vec3 c){ vec3 w=c-o; return length(w-d*dot(w,d)); }
void main(){
  vec3 rd = normalize(vP-vCam), n = normalize(vN), r = refract(rd,n,.66), L = normalize(vec3(.5,.75,.42));
  vec3 wn = vRot*n; float c0 = clamp(-dot(rd,n),0.,1.), F = .045+.955*pow(1.-c0,5.), nl = max(dot(wn,L),0.);
  float th = clamp(dot(-r,n),0.,1.); vec3 col;
  float back = pow(max(dot(vRot*r,-normalize(L*vec3(1,.2,1))),0.),2.);           // light arriving through the far side
  if (uKind==0) {        // amber
    vec3 deep = vec3(.30,.055,.004), hot = vec3(1.0,.36,.03);
    float g = smoothstep(-.35,.6,-(vP.y) + .5*dot(vP.xz,normalize(vec2(-.6,-.5)))) ;
    col = mix(deep,hot,clamp(-.05+g*.6+back*.55+.22*nl,0.,1.));
    float bub = 0.; for (int i=0;i<4;i++){ vec3 c=(h33(vec3(float(i),2.,5.))-.5)*vec3(1.1,.4,1.1)+vec3(0.,.1,0.); float s=seg(vP,r,c); bub += smoothstep(.05,.035,s)*.35 - smoothstep(.03,.0,s)*.2; } col += hot*bub;
    float gnat = min(seg(vP,r,vec3(.30,.10,-.22))*1.5, seg(vP,r,vec3(.34,.11,-.25))); gnat = min(gnat, seg(vP,r,vec3(.40,.11,-.29))*1.3); // small, and off to one side
    float wing = seg(vP,r,vec3(.34,.17,-.29)); col = mix(col, col*.6, smoothstep(.11,.05,wing)*.5); col = mix(col, vec3(.10,.035,.01), smoothstep(.045,.025,gnat)*.85);
  } else if (uKind==1) { // moonstone
    vec3 v = vRot*r; float bill = pow(max(dot(normalize(vRot*vP*vec3(1,.6,1)+vec3(0,.3,0)), normalize(vec3(-L.x,L.y*.8,-L.z)+vec3(0,0,.7))),0.),5.);
    float inner = pow(max(dot(reflect(v,wn),normalize(L+vec3(-.5,0,.2))),0.),3.);
    col = vec3(.22,.25,.33)*(.35+.5*nl) + vec3(.12,.12,.15)*back; col += vec3(.10,.30,.95)*(bill*1.0+inner*.5); col += vec3(.6,.8,1.)*pow(bill,4.)*.8;
  } else if (uKind==3) { // jade, and any clear stone polished round: light soaks in and wanders
    vec3 q = vP*1.7 + r*.35; float cl = .5+.5*sin(q.x*2.3+sin(q.z*1.9+q.y*2.7)*1.6+uSeed), fib = .5+.5*sin(q.z*5.+sin(q.x*3.1+uSeed)*2.), vein = pow(1.-abs(sin(q.x*1.7+q.z*2.6+sin(q.y*3.+q.x*2.3+uSeed*2.)*1.3)),7.);
    float wrap = clamp((dot(wn,L)+.55)/1.55,0.,1.), thin = pow(1.-c0,1.6);
    vec3 deep = uColor*uColor*mix(.55,.20,uMilk)*vec3(.72,1.,.86), lit = mix(uColor, vec3(.86,.95,.84), .12+.14*cl+.30*uMilk*smoothstep(.45,.95,.5+.5*sin(q.x*1.3+q.y*2.1+sin(q.z*1.7+q.x*1.1+uSeed)*1.8)));
    col = mix(deep, lit, clamp(wrap*.82+back*.42+thin*.20*uMilk,0.,1.)); col *= .80+.28*cl*uMilk+.06*fib*uMilk; col = mix(col, uColor*uColor*vec3(.45,.95,.62)*(.35+.6*wrap), vein*.13*uMilk); col += vec3(.75,1.,.72)*pow(cl,6.)*.10*uMilk*(.4+wrap) + uColor*vec3(.7,1.05,.7)*pow(back,1.5)*.45*uMilk;
    col = mix(col, col*(.55+1.1*back)+uColor*pow(back,2.)*.6, 1.-uMilk);         // clear stones gather the light low and opposite
    col += uColor*.16*pow(max(dot(r,-L*vec3(1,.4,1)),0.),2.);
  } else if (uKind==4) { // pearl: no depth, but colours that slide over it
    float wrap = clamp((dot(wn,L)+.7)/1.7,0.,1.), e = 1.-c0; vec3 sheen = mix(vec3(1.,.80,.84), vec3(.86,.97,.95), smoothstep(-.6,.7,wn.y+.5*wn.x+.25*sin(vP.x*3.+vP.z*4.)));
    col = mix(vec3(.30,.22,.24), vec3(.84,.74,.68), smoothstep(.1,1.,wrap)); col = mix(col, col*sheen, .3+.5*e); col += vec3(.22,.19,.18)*pow(max(dot(reflect(vRot*rd,wn),L),0.),5.); col += sheen*sheen*.13*pow(e,2.);
  } else if (uKind==6) { // carnelian: an ember, darker where it is thick, with a cloud or two in it
    float cl = .5+.5*sin(vP.x*2.6+sin(vP.z*2.1+vP.y*3.)*1.7+uSeed); vec3 q = vRot*vP; float g = smoothstep(-.7,.9,-q.y*.8+.35*q.x);
    col = mix(vec3(.20,.012,.004), vec3(.86,.13,.018), clamp(.12+g*.42+back*.5+.30*nl,0.,1.)); col *= .84+.24*cl;
  } else if (uKind==7) { // malachite: bands laid down one round the other, light and dark, about two or three middles
    vec3 q = vP*1.15 + .16*sin(vP.zxy*3.1+uSeed); float a = length(q-vec3(.55,.2,.35)), b = length(q-vec3(-.6,.1,-.45))*1.12, d = min(a,b), t = d*5.2, i = floor(t), w = fract(t), own = fract(sin(i*12.9+uSeed)*43758.5);
    float band = mix(own, fract(sin((i+1.)*12.9+uSeed)*43758.5), smoothstep(.72,.98,w)), wrap = clamp((dot(wn,L)+.5)/1.5,0.,1.); vec3 dark = vec3(.004,.085,.045), pale = vec3(.12,.56,.32);
    col = mix(dark, pale, band*.85+.05); col = mix(col, dark, .75*smoothstep(.10,.0,abs(w-.72))); col *= .32+.85*wrap; F *= .6;
  } else if (uKind==5) { // sea glass: frosted by the tide, lit through its thin edge
    float wrap = clamp((dot(wn,L)+.6)/1.6,0.,1.), pit = .5+.25*sin(vP.x*31.+sin(vP.z*27.)*2.)+.25*sin(vP.z*37.+sin(vP.y*29.)*2.);
    col = mix(uColor*uColor*.55, mix(uColor,vec3(.8,.95,.88),.2), clamp(wrap*.75+back*.5,0.,1.)); col += uColor*pow(1.-c0,1.5)*.22*(.4+wrap); col *= .93+.12*pit; F *= .12;
  } else {               // sun opal
    vec3 body = mix(vec3(.55,.11,.03), vec3(.95,.38,.16), clamp(.35+.6*nl+.4*back,0.,1.)); col = body*(.45+.45*nl);
    for (int l=0;l<2;l++){
      vec3 q = (vP + r*(.10+.22*float(l)))*(3.4+float(l)*1.9)+float(l)*17., ip=floor(q), fp=fract(q); float m1=9., m2=9.; vec3 id=vec3(0.);
      for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(x,y,z), o=h33(ip+g), dd=g+o-fp; float ds=dot(dd,dd); if(ds<m1){m2=m1;m1=ds;id=ip+g;} else if(ds<m2)m2=ds; }
      vec3 k=h33(id+3.7), ax=normalize(k-.5+vec3(0,.25,0)); float fl=pow(abs(dot(ax,normalize(vRot*(-rd)+L))),5.);
      col += spec(fract(k.x*.9+.35*dot(ax,rd)+.02)) * fl * smoothstep(0.,.12,sqrt(m2)-sqrt(m1)) * (l==0?1.9:1.);
    }
  }
  if (uSet > .5) { float q = smoothstep(-.12,.2,vP.y); col *= mix(.38,1.,q); col += uColor*uColor*.5*(1.-q)*pow(max(dot(normalize(vec3(wn.x,0.,wn.z)+1e-4),-normalize(vec3(L.x,0.,L.z))),0.),2.); } // it sits down in its metal: dark round the foot, and a pool of light on the far side
  col *= uLight; { vec3 e = gemEnv(vRot*reflect(rd,n)); col += F*e/(1. + .6*max(e.r,max(e.g,e.b))); } // the sun in it is a glint, not a hole
  { float sp = dot(reflect(vRot*rd,wn),L); col += vec3(1.,.97,.9)*uLight*(uKind==5 ? .05*smoothstep(.7,1.,sp) : .12*smoothstep(.86,1.,sp) + uWin(reflect(vRot*rd,wn))); }
  gl_FragColor = vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
const shared = () => ({ uSunDir: uniforms.uSunDir, uSunColor: uniforms.uSunColor, uTime: uniforms.uTime, uLight: jewelLight })
const TINT: Record<Gem, [string, number, number, number]> = { // colour, ior, density, glow
  quartz: ['#f4a3b8', 1.6, 0.55, 0.9], amethyst: ['#8f55c4', 1.62, 0.56, 0.7], aquamarine: ['#57cfe0', 1.6, 0.5, 0.7], emerald: ['#16b070', 1.62, 0.52, 0.7],
  jade: ['#5fb98a', 1.6, 0.75, 0.9], amber: ['#e88b1c', 1.55, 0.7, 1], moonstone: ['#cfdcf2', 1.55, 0.25, 1], sunopal: ['#ff9a5c', 1.55, 0.5, 1], pearl: ['#f2e8e4', 1.55, 0.3, 1], seaglass: ['#7fc7b2', 1.52, 0.5, 0.9], carnelian: ['#d2451f', 1.54, 0.7, 1], malachite: ['#1f9a6a', 1.6, 0.9, 0.6],
}
export function setFacets(m: THREE.ShaderMaterial, fs: Facet[]) { const a = m.uniforms.uF.value as THREE.Vector4[]; fs.forEach((f, i) => a[i].set(f.n.x, f.n.y, f.n.z, f.d)); m.uniforms.uCount.value = fs.length }
export function gemMaterial(g: Gem, fs: Facet[]) {
  const [c, ior, dense, glow] = TINT[g]
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...shared(), uF: { value: Array.from({ length: MAX_FACETS }, () => new THREE.Vector4()) }, uCount: { value: 0 }, uColor: { value: new THREE.Color(c) }, uIor: { value: ior }, uDense: { value: dense }, uRough: { value: 0 }, uFine: jewelFine, uMilk: { value: MILK[g] ?? 0 }, uBill: { value: new THREE.Color(g === 'moonstone' ? '#5b9dff' : g === 'jade' ? '#8fd8a8' : '#ff8a3a').multiplyScalar(g === 'moonstone' ? 0.9 : 0.25) }, uGlow: { value: glow } } })
  setFacets(m, fs); return m
}
const cache = new Map<string, THREE.ShaderMaterial>(), geos = new Map<string, THREE.BufferGeometry>()
const KIND: Partial<Record<Gem, number>> = { amber: 0, moonstone: 1, sunopal: 2, pearl: 4, seaglass: 5, carnelian: 6, malachite: 7 }, POLISH: Partial<Record<Gem, string>> = { jade: '#4fa577', quartz: '#ee8fab', amethyst: '#8d50cf', aquamarine: '#5fc6d6', emerald: '#1c9a62', carnelian: '#a5210a', malachite: '#1f9a6a' }
/** Girdle radius about 1, table up +y. Geometry and material are shared. */
export function stoneMesh(g: Gem, cut: Cut): THREE.Mesh {
  if (SMOOTH.has(g) && !isRound(cut)) cut = 'dome'; const k = g + cut, fs = isRound(cut) ? null : facetsOf(cut); let m = cache.get(k), geo = geos.get(cut)
  if (!geo) geos.set(cut, geo = fs ? solid(fs) : body(cut))
  if (!m) cache.set(k, m = fs ? gemMaterial(g, fs) : new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: DOME, uniforms: { ...shared(), uColor: { value: new THREE.Color(POLISH[g] ?? GEM_INFO[g].color) }, uKind: { value: KIND[g] ?? 3 }, uMilk: { value: g === 'jade' ? 1 : 0.25 }, uSeed: { value: g.length * 1.7 }, uSet: { value: cut === 'dome' ? 1 : 0 } } }))
  const o = new THREE.Mesh(geo, m); o.userData.lod = false; return o // one shape for every size, so its levels would fit only the first
}
