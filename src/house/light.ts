/** Daylight, lamps and bounce, baked into small 3D textures on the CPU, plus the real sun, sunbeams, dust and the garden outside. */
import * as THREE from 'three'
import { GU } from './garden.ts'
import { uniforms } from '../core/uniforms.ts'
import { rng, noise } from '../world/layout.ts'
import { HU } from './mats.ts'
import { ROOMS, ZONES, inRoom, owned, passages, room, roomAt, WALL, type Room, type ZoneId } from './plan.ts'
import { emitters, type Emitter } from './shell.ts'
import { home } from './home.ts'
import { finish } from './surfaces.ts'
export interface Glow { x: number; y: number; z: number; c: THREE.Color; e: number; r: number; fire?: boolean }
const STEP = 0.32
export const sun = new THREE.Vector3(0.4, 0.6, 0.6), sunCol = new THREE.Color(), state = { day: 1, golden: 0, lamp: 0, sunI: 4 }
let zone: ZoneId = 'main', nx = 1, ny = 1, nz = 1, sky = new Uint8Array(4), lc = new Uint8Array(4), ld = new Uint8Array(4), rooms: Room[] = [], ems: Emitter[] = [], solid: number[][] = []
/** Nearest walkable spot, so voxels inside a wall borrow light from the right side. */
const cell = (x: number, z: number) => { let bx = x, bz = z, bd = 1e9, br: Room | null = null; for (const r of rooms) { const cx = Math.max(r.x0 + 0.05, Math.min(r.x1 - 0.05, x)), cz = Math.max(r.z0 + 0.05, Math.min(r.z1 - 0.05, z)), d = (cx - x) ** 2 + (cz - z) ** 2; if (d < bd) { bd = d; bx = cx; bz = cz; br = r } } return { x: bx, z: bz, r: br, d: bd } }
let cells: ReturnType<typeof cell>[] = []
const blocked = (ax: number, az: number, bx: number, bz: number) => { for (const [x0, z0, x1, z1] of solid) { if (x0 === x1) { if ((ax - x0) * (bx - x0) >= 0) continue; const z = az + (bz - az) * (x0 - ax) / (bx - ax); if (z > z0 && z < z1) return true } else { if ((az - z0) * (bz - z0) >= 0) continue; const x = ax + (bx - ax) * (z0 - az) / (bz - az); if (x > x0 && x < x1) return true } } return false }
const tex3 = (d: Uint8Array) => { const t = new THREE.Data3DTexture(d as any, nx, ny, nz); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t }
export function setZone(z: ZoneId) {
  zone = z; const Z = ZONES[z]; nx = Math.ceil((Z.x1 - Z.x0) / STEP); ny = Math.ceil(Z.h / STEP); nz = Math.ceil((Z.z1 - Z.z0) / STEP); rooms = ROOMS.filter(r => r.zone === z && owned.has(r.id)); ems = emitters(rooms); solid = []
  const ps = passages(); for (const r of rooms) for (const [x0, z0, x1, z1] of [[r.x0, r.z0 - WALL, r.x1, r.z0 - WALL], [r.x0, r.z1 + WALL, r.x1, r.z1 + WALL], [r.x0 - WALL, r.z0, r.x0 - WALL, r.z1], [r.x1 + WALL, r.z0, r.x1 + WALL, r.z1]]) { const v = x0 === x1, cuts = ps.filter(p => v ? Math.abs(p.x - x0) < 0.1 && p.z > z0 && p.z < z1 : Math.abs(p.z - z0) < 0.1 && p.x > x0 && p.x < x1).map(p => v ? [p.z - p.hz, p.z + p.hz] : [p.x - p.hx, p.x + p.hx]).sort((a, b) => a[0] - b[0]); let c = v ? z0 : x0; for (const [a, b] of [...cuts, [v ? z1 : x1, 0]]) { if (a > c) solid.push(v ? [x0, c, x0, a] : [c, z0, a, z0]); c = b } }
  cells = []; for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) cells.push(cell(Z.x0 + (i + 0.5) * STEP, Z.z0 + (k + 0.5) * STEP))
  sky = new Uint8Array(nx * ny * nz * 4); lc = new Uint8Array(sky.length); ld = new Uint8Array(sky.length); for (let i = 0; i < ld.length; i++) if (i % 4 < 3) ld[i] = 128
  HU.uVolMin.value.set(Z.x0, 0, Z.z0); HU.uVolInv.value.set(1 / (nx * STEP), 1 / (ny * STEP), 1 / (nz * STEP)); for (const [u, d] of [[HU.tSky, sky], [HU.tLampC, lc], [HU.tLampD, ld]] as const) { u.value.dispose(); u.value = tex3(d) }
  bakeSky()
}
const gains = new Map<string, number>()
/** Window light: solid angle of each opening, blocked by walls, plus what the room itself scatters. */
function bakeSky() {
  const amb = new Map<string, number>(); for (const r of rooms) { let a = 0; for (const e of ems) if (e.room === r.id) a += e.w * e.h * e.k; amb.set(r.id, Math.min(0.62, 0.055 + a / ((r.x1 - r.x0) * (r.z1 - r.z0)) * 0.85)) }
  const am2 = new Map<string, number>(); for (const r of rooms) { let s = 0, n = 0; for (const p of passages()) { const q = rooms.filter(o => p.x > o.x0 - 0.4 && p.x < o.x1 + 0.4 && p.z > o.z0 - 0.4 && p.z < o.z1 + 0.4); if (q.includes(r)) for (const o of q) if (o !== r) { s += amb.get(o.id)!; n++ } } am2.set(r.id, amb.get(r.id)! + (n ? s / n * 0.25 : 0)) }
  const raw = new Float32Array(nx * ny * nz), sum = new Map<string, [number, number]>()
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    const c = cells[k * nx + i]; if (!c.r || c.d > 0.6) continue; const open = c.r.ceil === 'open', base = open ? 0.24 : am2.get(c.r.id)! * (c.r.id === 'cafe' ? 0.24 : 1), vis: [Emitter, number][] = []
    for (const e of ems) { const dx = e.x - c.x, dz = e.z - c.z; if (dx * dx + dz * dz > 110) continue; if (e.room === c.r.id) { vis.push([e, 1]); continue } let v = 0; for (const t of [-0.36, 0, 0.36]) if (!blocked(c.x, c.z, e.x + e.n[0] * 0.25 + e.t[0] * e.w * t, e.z + e.n[2] * 0.25 + e.t[2] * e.w * t)) v += 1 / 3; if (v) vis.push([e, v]) }
    for (let j = 0; j < ny; j++) { const y = (j + 0.5) * STEP; let I = base, X = 0, Y = base * (open ? 0.6 : 0.12), Z2 = 0
      for (const [e, v] of vis) { const dx = e.x - c.x, dy = e.y - y, dz = e.z - c.z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2), cs = Math.max(0.03, -(dx * e.n[0] + dy * e.n[1] + dz * e.n[2]) / d), A = e.w * e.h * e.k, q = v * cs * A / (d2 + A * 0.45 + 0.25) * 1.05; I += q; X += dx / d * q; Y += dy / d * q; Z2 += dz / d * q }
      const o = ((k * ny + j) * nx + i) * 4, w = 127 / I; sky[o] = 128 + X * w; sky[o + 1] = 128 + Y * w; sky[o + 2] = 128 + Z2 * w; raw[o / 4] = I; if (y < 2.2) { const s = sum.get(c.r.id) ?? [0, 0]; s[0] += I; s[1]++; sum.set(c.r.id, s) } }
  }
  // the eye adapts to a room: big windows read as bright and soft, never as fog
  gains.clear(); for (const [id, [s, n]] of sum) gains.set(id, room(id as any).ceil === 'open' ? 1 : Math.min(id === 'cafe' && ems.some(e => (e as any).beam) ? 1.15 : 2, Math.pow(0.2 / (s / n), 0.8)))
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const c = cells[k * nx + i]; if (!c.r) continue; const q = gains.get(c.r.id) ?? 1; for (let j = 0; j < ny; j++) { const o = (k * ny + j) * nx + i; sky[o * 4 + 3] = Math.min(255, Math.sqrt(raw[o] * q / 4) * 255) } }
  HU.tSky.value.needsUpdate = true
}
const F = { r: new Float32Array(0), g: new Float32Array(0), b: new Float32Array(0), x: new Float32Array(0), y: new Float32Array(0), z: new Float32Array(0), bo: new Float32Array(0), fi: new Float32Array(0) }
/** Lamps, fires, and the glow thrown back up by patches of sun. */
export function bakeLamps(ls: Glow[]) {
  if (!cells.length) return // the house is still going up and no zone is open: opening one lights it
  const n = nx * ny * nz, Z = ZONES[zone]; if (F.r.length !== n) for (const k in F) (F as any)[k] = new Float32Array(n); else for (const k in F) (F as any)[k].fill(0)
  const add = (l: { x: number; y: number; z: number; e: number; r: number }, soft: number, f: (o: number, q: number, dx: number, dy: number, dz: number) => void) => {
    const lr = rooms.find(r => inRoom(r, l.x, l.z, -0.2)), i0 = Math.max(0, Math.floor((l.x - l.r - Z.x0) / STEP)), i1 = Math.min(nx - 1, Math.ceil((l.x + l.r - Z.x0) / STEP)), k0 = Math.max(0, Math.floor((l.z - l.r - Z.z0) / STEP)), k1 = Math.min(nz - 1, Math.ceil((l.z + l.r - Z.z0) / STEP))
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const c = cells[k * nx + i]; if (!c.r || c.d > 0.6) continue; const dx = l.x - c.x, dz = l.z - c.z, h2 = dx * dx + dz * dz; if (h2 > l.r * l.r || (c.r !== lr && blocked(c.x, c.z, l.x, l.z))) continue
      for (let j = 0; j < ny; j++) { const dy = l.y - (j + 0.5) * STEP, d2 = h2 + dy * dy, w = Math.max(0, 1 - d2 / (l.r * l.r)), q = l.e * w * w / (soft + d2), d = Math.sqrt(d2) + 0.05; f((k * ny + j) * nx + i, q, dx / d, dy / d, dz / d) } }
  }
  for (const l of ls) add(l, 0.34, l.fire ? (o, q) => { F.fi[o] += q * 1.5 } : (o, q, dx, dy, dz) => { F.r[o] += q * l.c.r; F.g[o] += q * l.c.g; F.b[o] += q * l.c.b; F.x[o] += dx * q; F.y[o] += dy * q; F.z[o] += dz * q })
  if (state.day > 0.05) for (const e of ems) { const cs = -(sun.x * e.n[0] + sun.y * e.n[1] + sun.z * e.n[2]); if (cs < 0.06) continue; const r = rooms.find(q => q.id === e.room)!, t = Math.min(e.y / Math.max(0.05, sun.y), 12), x = Math.max(r.x0 + 0.3, Math.min(r.x1 - 0.3, e.x - sun.x * t)), z = Math.max(r.z0 + 0.3, Math.min(r.z1 - 0.3, e.z - sun.z * t)); add({ x, y: 0.12, z, e: Math.min(2.4, cs * e.w * e.h * 0.42), r: 6.5 }, 1.5, (o, q) => { F.bo[o] += q }) }
  // what the walls hand back: every lamp lifts its whole room a little
  const fill = new Map<string, [number, number, number]>(); for (const l of ls) { const r = rooms.find(q => inRoom(q, l.x, l.z)); if (!r || r.ceil === 'open') continue; const q = l.e * (l.fire ? 0.12 : 1) * (r.id === 'cafe' ? 0.18 : 2.7) / ((r.x1 - r.x0) * (r.z1 - r.z0)), f = fill.get(r.id) ?? [0, 0, 0]; f[0] += q * l.c.r; f[1] += q * l.c.g; f[2] += q * l.c.b; fill.set(r.id, f) }
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const c = cells[k * nx + i], f = c.r && fill.get(c.r.id); if (f) for (let j = 0; j < ny; j++) { const o = (k * ny + j) * nx + i; F.r[o] += f[0]; F.g[o] += f[1]; F.b[o] += f[2] } }
  for (let o = 0; o < n; o++) { const k = o * 4, i = Math.max(1e-4, (F.r[o] + F.g[o] + F.b[o]) / 3), s = Math.hypot(F.x[o], F.y[o], F.z[o]) + 1e-5, w = Math.min(1, s / i) / s * 127; lc[k] = Math.min(255, Math.sqrt(F.r[o] / 6) * 255); lc[k + 1] = Math.min(255, Math.sqrt(F.g[o] / 6) * 255); lc[k + 2] = Math.min(255, Math.sqrt(F.b[o] / 6) * 255); lc[k + 3] = Math.min(255, Math.sqrt(F.bo[o] / 4) * 255); ld[k] = 128 + F.x[o] * w; ld[k + 1] = 128 + F.y[o] * w; ld[k + 2] = 128 + F.z[o] * w; ld[k + 3] = Math.min(255, Math.sqrt(F.fi[o] / 4) * 255) }
  HU.tLampC.value.needsUpdate = HU.tLampD.value.needsUpdate = true
}
const col = (h: string) => new THREE.Color(h), C = { sunLow: col('#ff9a4e'), sunHi: col('#fff0d8'), skyDay: col('#f3eee4'), skyGold: col('#ffd9b4'), skyNight: col('#4a62a8'), ambDay: col('#f4e2cf'), ambNight: col('#4a5684'), moon: col('#8fb0ff') }, sm = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
/** Everything that follows the clock. */
/** A shower outside the tearoom, 0..1. */
export const WET = { k: 0, /** a shut room, where all there is comes off one patch of sun */ shut: 0 }
export function clockLight(h: number, time: number) {
  const day = sm(5.3, 7.2, h) * (1 - sm(18.6, 20.4, h)), t = Math.max(0.03, Math.min(0.97, (h - 5.6) / 13.8)), a = Math.PI * t, low = 1 - Math.sin(a); state.day = day; state.golden = day * sm(0.35, 0.85, low)
  if (day > 0.02) sun.set(Math.cos(a) * 0.95, 0.1 + 0.4 * Math.sin(a), 0.1 + 0.72 * Math.sin(a)).normalize(); else sun.set(0.8, 0.5, 0.2).normalize()
  sunCol.copy(C.sunHi).lerp(C.sunLow, state.golden); if (day <= 0.02) sunCol.copy(C.moon); state.sunI = day > 0.02 ? (4.0 + state.golden * 4.6) * Math.sqrt(day) : 1.7
  state.lamp = zone === 'cellar' ? 1 : 0.3 + 0.7 * (sm(16.6, 19, h) + 1 - sm(5.8, 7.8, h)); state.lamp = Math.min(1, state.lamp)
  HU.uSkyE.value.copy(C.skyNight).multiplyScalar(1.7 * (1 - day)).add(tmp.copy(C.skyDay).lerp(C.skyGold, state.golden * 0.75).multiplyScalar(5.1 * day * (1 - state.golden * 0.55))); HU.uBounceE.value.copy(sunCol).multiply(tmp.set('#e8c79c')).multiplyScalar(state.sunI * 0.45 * (day > 0.02 ? 1 : 0.4))
  HU.uAmbE.value.copy(C.ambNight).multiplyScalar(1.45).lerp(tmp.copy(C.ambDay).multiplyScalar(0.28), day).lerp(tmp.copy(C.ambNight).multiplyScalar(0.62), state.golden * 0.55); if (zone === 'cellar') HU.uAmbE.value.set('#6a5444').multiplyScalar(0.55)
  HU.uLampK.value = state.lamp; const fl = 0.86 + 0.09 * Math.sin(time * 7.3) * Math.sin(time * 3.1) + 0.05 * Math.sin(time * 17); HU.uFireE.value.set('#ff9a5c').multiplyScalar(2.0 * fl * (0.35 + 0.65 * state.lamp))
  if (zone === 'cafe') HU.uAmbE.value.multiplyScalar(0.2 + 0.24 * day).multiply(tmp.set('#ffffff').lerp(WARM, WET.shut))
  if (WET.k > 0.001 && zone === 'cafe') { const k = WET.k * day; state.sunI *= 1 - 0.93 * k; HU.uBounceE.value.multiplyScalar(1 - 0.9 * k); HU.uSkyE.value.lerp(tmp.set('#c9d6da').multiplyScalar(3.3), k); HU.uLampK.value = Math.max(HU.uLampK.value, 0.62 * k) }
}
/** Eyes get used to a dark room: between bottle-green walls everything is lit up to about twice as much, in a second or so. */
let eye = 1, eyeRoom = '', eyeTo = 1
export function grow(p: { x: number; z: number }, dt: number) {
  const r = roomAt(p.x, p.z), L = r && home.looks[r.id], k = L ? L.wall + L.trim + L.floor : ''
  if (L && k !== eyeRoom) { eyeRoom = k; const l = (id: string) => { tmp.set(finish(id).swatch); return tmp.r * 0.3 + tmp.g * 0.59 + tmp.b * 0.11 }; eyeTo = Math.max(1, Math.min(2.1, (0.27 / (l(L.wall) * 0.45 + l(L.trim) * 0.3 + l(L.floor) * 0.25 + 0.02)) ** 0.5)) }
  eye += (eyeTo - eye) * Math.min(1, dt * 2.4); for (const u of [HU.uSkyE, HU.uBounceE, HU.uAmbE]) u.value.multiplyScalar(eye); HU.uLampK.value *= 1 + (eye - 1) * 0.6
}
const tmp = new THREE.Color(), WARM = new THREE.Color(2.1, 1.62, 1.12)
/** Average light at a point, for things that do not use the house materials (animals, flowers). */
export function sampleAt(x: number, y: number, z: number, out: THREE.Color) { const Z = ZONES[zone], i = Math.max(0, Math.min(nx - 1, Math.floor((x - Z.x0) / STEP))), j = Math.max(0, Math.min(ny - 1, Math.floor(y / STEP))), k = Math.max(0, Math.min(nz - 1, Math.floor((z - Z.z0) / STEP))), o = ((k * ny + j) * nx + i) * 4, q = (v: number, m: number) => (v / 255) ** 2 * m; out.copy(HU.uSkyE.value).multiplyScalar(q(sky[o + 3], 4)); const L = HU.uLampK.value; out.r += q(lc[o], 6) * L; out.g += q(lc[o + 1], 6) * L; out.b += q(lc[o + 2], 6) * L; out.add(tmp.copy(HU.uBounceE.value).multiplyScalar(q(lc[o + 3], 4))).add(tmp.copy(HU.uFireE.value).multiplyScalar(q(ld[o + 3], 4))).add(HU.uAmbE.value); return out }
// ---------------------------------------------------------------- sunbeams and dust
const BU = { uSun: { value: sun }, uCol: { value: new THREE.Color() }, uTime: uniforms.uTime, uCut: HU.uCut }
const beamMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: BU, vertexShader: `attribute vec3 iC,iT,iU,iN; attribute vec2 iS; attribute float iK,iG; uniform vec3 uSun; varying vec3 vW; varying vec3 vP; varying float vA; void main(){ float up=uSun.y; vec3 p=iC+iT*(iK-.5)*iS.x*.94+iU*(position.y)*iS.y; float L=min(7.,p.y/max(.08,up)); p-=uSun*position.x*L; vP=vec3(position.x,position.y+.5,iK); vW=p; vA=smoothstep(.04,.3,-dot(uSun,iN))*(1.-.6*abs(iK*2.-1.))*iG; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
  fragmentShader: `uniform vec3 uCol; uniform float uTime; uniform vec4 uCut[6]; varying vec3 vW,vP; varying float vA; float n(vec3 p){ return .5+.5*sin(p.x*2.1+sin(p.y*1.7+uTime*.21)*1.3+uTime*.13)*sin(p.z*1.9-uTime*.17+p.y); } void main(){ for(int i=0;i<6;i++) if(uCut[i].w>.5&&dot(uCut[i].xy,vW.xz)>uCut[i].z) discard; float bars=.72+.28*smoothstep(.0,.25,abs(fract(vP.y*4.)-.5)); float a=vA*smoothstep(0.,.18,vP.y)*smoothstep(1.,.82,vP.y)*smoothstep(1.,.35,vP.x)*smoothstep(0.,.05,vP.x)*(.55+.6*n(vW))*bars*smoothstep(.5,4.5,distance(cameraPosition,vW)); gl_FragColor=vec4(uCol*a,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })
const dustMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...BU, uPx: { value: 1 } }, vertexShader: `attribute vec3 iC,iT,iU,iN; attribute vec2 iS; attribute vec4 rnd; uniform vec3 uSun; uniform float uTime,uPx; varying float vA; void main(){ float t=fract(rnd.z+uTime*.012*(rnd.w-.5)); vec3 p=iC+iT*(rnd.x-.5)*iS.x+iU*(rnd.y-.5)*iS.y; float L=min(6.,p.y/max(.08,uSun.y)); p-=uSun*t*L; p+=vec3(sin(uTime*.31+rnd.x*40.),sin(uTime*.23+rnd.y*50.),cos(uTime*.27+rnd.z*60.))*.09; vA=smoothstep(.04,.3,-dot(uSun,iN))*smoothstep(0.,.1,t)*smoothstep(1.,.8,t)*(.4+.6*pow(.5+.5*sin(uTime*(.6+rnd.w)+rnd.x*60.),3.)); vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(uPx*(.007+.006*rnd.w)/-m.z,1.,7.); }`,
  fragmentShader: `uniform vec3 uCol; varying float vA; void main(){ float d=length(gl_PointCoord-.5); float a=vA*smoothstep(.5,.1,d); gl_FragColor=vec4(uCol*a*9.,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })
export const air = new THREE.Group()
/** Windows on one wall share their glow, or a wall of glass fills the room with fog. */
const wall = (e: Emitter) => ems.reduce((s, o) => s + (o.room === e.room && o.n[0] * e.n[0] + o.n[1] * e.n[1] + o.n[2] * e.n[2] > 0.9 ? o.w * o.h : 0), 0)
export function buildAir() {
  air.clear(); const N = 9, E = ems, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -0.5, 0, 1, -0.5, 0, 1, 0.5, 0, 0, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const A: Record<string, number[]> = { iC: [], iT: [], iU: [], iN: [], iS: [], iK: [], iG: [] }, D: Record<string, number[]> = { iC: [], iT: [], iU: [], iN: [], iS: [], rnd: [], position: [] }, r = rng(77)
  for (const e of E) { const big = e.n[1] < -0.9; for (let k = 0; k < N; k++) { A.iC.push(e.x, e.y, e.z); A.iT.push(...e.t); A.iU.push(...e.up); A.iN.push(...e.n); A.iS.push(e.w, e.h); A.iK.push((k + 0.5) / N); A.iG.push(Math.min(1, 3.2 / (e.w * e.h)) * Math.min(1, 4.5 / wall(e)) * ((e as any).beam ?? 1) * (e.room === 'lighthouse' ? 0.55 : 1)) } for (let k = 0; k < (big ? 90 : 26 + e.w * e.h * 10 + ((e as any).beam ?? 0) * 40); k++) { D.iC.push(e.x, e.y, e.z); D.iT.push(...e.t); D.iU.push(...e.up); D.iN.push(...e.n); D.iS.push(e.w, e.h); D.rnd.push(r(), r(), r(), r()); D.position.push(0, 0, 0) } }
  for (const k in A) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(A[k]), k === 'iS' ? 2 : k === 'iK' || k === 'iG' ? 1 : 3)); g.instanceCount = E.length * N; const m = new THREE.Mesh(g, beamMat); m.frustumCulled = false; m.renderOrder = 6; const dg = new THREE.BufferGeometry(); for (const k in D) dg.setAttribute(k, new THREE.Float32BufferAttribute(D[k], k === 'iS' ? 2 : k === 'rnd' ? 4 : 3)); const p = new THREE.Points(dg, dustMat); p.frustumCulled = false; p.renderOrder = 7; air.add(m, p)
}
export function airLight(h: number) { BU.uCol.value.copy(sunCol).multiplyScalar(state.day > 0.02 ? state.day * (0.011 + 0.072 * state.golden) : 0.014); dustMat.uniforms.uPx.value = h; air.visible = true }
// ---------------------------------------------------------------- outside
export const OUT = GU; Object.assign(GU, { uTop: { value: col('#8db9e4') }, uHor: { value: col('#e4ecec') }, uSunC: { value: sunCol }, uSun: { value: sun }, uDay: { value: 1 }, uGold: { value: 0 }, uTime: uniforms.uTime })
const domeF = `uniform vec3 uTop,uHor,uSunC,uSun; uniform float uDay,uGold,uTime; varying vec3 vD; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } float fb(vec2 p){ return n(p)*.5+n(p*2.1+3.)*.28+n(p*4.3+7.)*.15+n(p*9.+1.)*.07; }
void main(){ vec3 d=normalize(vD); float a=atan(d.z,d.x)*3.; vec3 c=mix(uHor,uTop,pow(clamp(d.y*1.5,0.,1.),.6)); float s=max(0.,dot(d,uSun)); c+=uSunC*(pow(s,6.)*.22+pow(s,60.)*.5)*(.15+uDay);
 vec2 cp=d.xz/(d.y+.22); float cl=smoothstep(.5,.72,fb(cp*1.3+uTime*.004)); c=mix(c,mix(uHor*1.05,uSunC,.35)*(.3+.75*uDay),cl*.75*smoothstep(.02,.2,d.y)); if(uDay<.5){ vec2 q=d.xz/(d.y+.4)*70.,g=floor(q); float k=h(g); c+=step(.988,k)*(.35+.65*fract(k*3571.))*smoothstep(.2,.04,length(fract(q)-.3-.4*vec2(h(g+7.),h(g+19.))))*(.5-uDay)*smoothstep(.1,.5,d.y)*1.3; }
 vec3 day=vec3(uDay*.93+.07); float y=d.y; vec3 haze=mix(uHor,uTop,.25);
 float m0=.17+.11*fb(vec2(a*1.1,1.))+.05*abs(n(vec2(a*5.,2.))-.5), m1=.1+.09*fb(vec2(a*1.7+9.,4.)), m2=.05+.05*fb(vec2(a*3.+4.,7.))+.012*n(vec2(a*40.,3.)), m3=.025+.035*fb(vec2(a*6.+2.,9.))+.02*n(vec2(a*60.,5.));
 float sd=dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(uSun.x,0.,uSun.z)))*.5+.5; vec3 lit=mix(vec3(1.),uSunC,.5)*day;
 if(y<m0) c=mix(haze,vec3(.42,.5,.62)*lit,.42)+.06*n(vec2(a*20.,y*60.))*uDay; if(y<m1) c=mix(haze,mix(vec3(.3,.44,.42),vec3(.45,.55,.38),fb(vec2(a*9.,y*50.)))*lit,.62); if(y<m2) c=mix(haze,mix(vec3(.2,.34,.2),vec3(.46,.56,.24),fb(vec2(a*24.,y*140.)))*lit,.8); if(y<m3) c=mix(vec3(.12,.24,.14),vec3(.42,.55,.2),fb(vec2(a*50.,y*220.)))*lit;
 gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`
export function buildOutside() {
  const G = new THREE.Group(); G.name = 'outside'; const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: OUT, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }', fragmentShader: domeF })); dome.frustumCulled = false; dome.renderOrder = -10; G.add(dome)
  void noise; return G
}
export function outsideLight() { const d = state.day; OUT.uDay.value = d; OUT.uGold.value = state.golden; OUT.uTop.value.set('#1d2f66').lerp(tmp.set('#6fa6de').lerp(col2.set('#7f8fc0'), state.golden * 0.6), d); OUT.uHor.value.set('#44619c').lerp(tmp.set('#dfeaee').lerp(col2.set('#ffcf9a'), state.golden * 0.85), d) }
const col2 = new THREE.Color()
/** In the lighthouse: where its stairs come out. */
export const stairs = { to: null as { x: number; z: number } | null }
export const zoneNow = () => zone
