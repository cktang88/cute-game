/** What lies on a loaf, each a thing of its own and half sunk in the crust: oats, seeds, walnuts, and tomatoes with rosemary. They stand where the loaf's own shape puts them, and rise and brown with it. */
import * as THREE from 'three'
import { n3 } from '../../gather/geo.ts'
type RGB = [number, number, number]
export type Kind = 'oats' | 'seeds' | 'nuts' | 'dents' | 'flour' | 'none'
const rnd = (i: number) => { const q = Math.sin(i * 127.1 + 11.7) * 43758.5453; return q - Math.floor(q) }
/** a ball pushed into another shape */
const ball = (nu: number, nv: number, f: (x: number, y: number, z: number) => RGB) => { const g = new THREE.SphereGeometry(1, nu, nv), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(p.getX(i), p.getY(i), p.getZ(i))); g.computeVertexNormals(); return g }
/** rolled flat and curled a little, with a crease along it */ const flake = () => ball(16, 6, (x, y, z) => { const e = 1 + 0.10 * Math.sin(x * 4 + z * 3) + 0.08 * Math.sin(z * 7 - x * 5); return [x * 0.98 * e, y * 0.09 + 0.16 * x * x - 0.10 * z * z - 0.05 * Math.exp(-((z / 0.12) ** 2)) * (y > 0 ? 1 : 0), z * 0.84 * e] })
/** a drop, pointed at one end */ const drop = () => ball(9, 7, (x, y, z) => { const k = 0.58 * (1 - 0.62 * Math.max(0, x)); return [x * 1.12, y * 0.42 * k * 1.3, z * k] })
/** half a walnut: two lobes and a great many folds */ const nut = () => ball(36, 24, (x, y, z) => { const f = 0.92 + 0.42 * (n3(x * 2.2 + 4, y * 2.2, z * 2.2) - 0.5) + 0.34 * (Math.abs(n3(x * 4.2 + 9, y * 4.2, z * 4.2) - 0.5) - 0.12) - 0.20 * Math.exp(-((z / 0.13) ** 2)); return [x * 1.12 * f, y * 0.8 * f, z * 0.92 * f] })
/** a small tomato cut across, its skin wrinkled by the heat */ const tomato = () => ball(28, 16, (x, y, z) => { const a = Math.atan2(z, x), r = 1 + 0.045 * Math.sin(a * 9 + y * 3) + 0.05 * Math.sin(a * 4 + 1); return [x * r, y * 0.52 - 0.05 * Math.exp(-((x * x + z * z) / 0.3)) * (y > 0 ? 1 : 0), z * r] })
const needle = () => new THREE.CapsuleGeometry(0.10, 1.8, 3, 6).rotateZ(Math.PI / 2)
interface Lot { on: Kind; n: number; geo: () => THREE.BufferGeometry; /** length, height, width */ size: RGB; vary: number; /** how much of it stays under the crust */ sunk: number; tint: string[]; rough: number; /** strewn by the player, or there from the start */ strewn: boolean; /** how far down the sides, 0 the crown .. 1 the board */ low: number; cast: boolean }
const LOTS: Lot[] = [
  { on: 'oats', n: 760, geo: flake, size: [0.054, 0.034, 0.048], vary: 0.5, sunk: 0.04, tint: ['#f6e6c4', '#eed6a6', '#fbf0d8', '#e6c892'], rough: 0.95, strewn: true, low: 1, cast: false },
  { on: 'seeds', n: 820, geo: drop, size: [0.040, 0.040, 0.040], vary: 0.55, sunk: 0.15, tint: ['#f0d8a4', '#e6c58a', '#6c7440', '#8f7a5e', '#f3e2bc', '#5e3a20'], rough: 0.5, strewn: true, low: 1, cast: false },
  { on: 'nuts', n: 17, geo: nut, size: [0.105, 0.105, 0.105], vary: 0.7, sunk: 0.30, tint: ['#a98660', '#94704a', '#b5936a'], rough: 0.7, strewn: false, low: 0.92, cast: true },
  { on: 'dents', n: 11, geo: tomato, size: [0.10, 0.10, 0.10], vary: 0.35, sunk: 0.12, tint: ['#d23a18', '#c22a12', '#e05a22'], rough: 0.22, strewn: false, low: 0.62, cast: true },
  { on: 'dents', n: 64, geo: needle, size: [0.036, 0.036, 0.036], vary: 0.5, sunk: -0.1, tint: ['#4c5c2c', '#5f6e38', '#3c4a26'], rough: 0.7, strewn: false, low: 0.75, cast: false },
]
export class Toppings extends THREE.Group {
  private made = new Map<Lot, THREE.Mesh>()
  constructor(private u: Record<string, { value: unknown }>, private shape: string, private reach: number) { super() }
  show(k: Kind) { for (const l of LOTS) { let m = this.made.get(l); if (l.on === k && !m) { this.made.set(l, m = this.make(l)); this.add(m) } if (m) m.visible = l.on === k } }
  private make(l: Lot) {
    const g = new THREE.InstancedBufferGeometry(), base = l.geo(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('normal', base.attributes.normal); g.instanceCount = l.n
    const at = new Float32Array(l.n * 4), hue = new Float32Array(l.n * 3), big = new Float32Array(l.n * 2), c = new THREE.Color()
    for (let i = 0; i < l.n; i++) { const a = i * 2.39996 + (rnd(i) - 0.5) * 0.7, q = Math.min(1, Math.sqrt((i + 0.5) / l.n) * l.low + (rnd(i + 50) - 0.5) * 0.08), y = l.strewn && i % 5 < 2 ? 0.04 + 0.7 * rnd(i + 121) : Math.sqrt(Math.max(0.004, 1 - Math.max(0, q) ** 2.5)), k = Math.sqrt(1 - y * y); at.set([Math.cos(a) * k, y, Math.sin(a) * k, rnd(i + 90) * 6.283], i * 4); c.set(l.tint[Math.floor(rnd(i + 7) * l.tint.length)]).multiplyScalar(0.85 + 0.3 * rnd(i + 17)); hue.set([c.r, c.g, c.b], i * 3); big.set([1 + (rnd(i + 33) - 0.5) * l.vary, rnd(i + 71)], i * 2) }
    g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('aHue', new THREE.InstancedBufferAttribute(hue, 3)); g.setAttribute('aBig', new THREE.InstancedBufferAttribute(big, 2))
    const f = (n: number) => n.toFixed(4), head = `#include <common>\nattribute vec4 aAt; attribute vec3 aHue; attribute vec2 aBig; varying vec3 vHue; varying float vUp; ${this.shape}`, place = `vec3 D=normalize(aAt.xyz),T1=normalize(cross(vec3(0.,1.,0.),D)+vec3(1e-4,0.,0.)),T2=cross(D,T1),pC=loafAt(D);
      vec3 ax=normalize((loafAt(normalize(D+T1*.05))-loafAt(normalize(D-T1*.05)))*uSize+vec3(1e-5,0.,0.)),bx=(loafAt(normalize(D+T2*.05))-loafAt(normalize(D-T2*.05)))*uSize,Nn=normalize(cross(bx,ax)+vec3(0.,1e-5,0.)); if(dot(Nn,D+vec3(0.,.3,0.))<0.) Nn=-Nn; vec3 zx=cross(ax,Nn),X=ax*cos(aAt.w)+zx*sin(aAt.w),Z=cross(X,Nn);
      vec4 cm=cutAt(pC.xz); float free=cm.b<.02?1.:smoothstep(gape(cm)+.01,gape(cm)+.05,cm.r*${f(this.reach)}),here=${l.strewn ? 'step(aBig.y,min(1.,cm.a*1.5+uFull*uFull*.75)*.96)' : 'smoothstep(.55,.95,uRound)'}*free; vHue=aHue; vUp=position.y;
      vec3 sz=vec3(${l.size.map(f).join(',')})*aBig.x*here;`
    const vert = (s: string) => s.replace('#include <common>', head)
    const m = new THREE.MeshStandardMaterial({ roughness: l.rough }); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, this.u); sh.vertexShader = vert(sh.vertexShader).replace('#include <beginnormal_vertex>', `${place} vec3 objectNormal=(X*normal.x+Nn*normal.y+Z*normal.z)*uSize;`).replace('#include <begin_vertex>', `vec3 transformed=pC+(X*position.x*sz.x+Nn*(position.y-(${f(l.sunk)}))*sz.y+Z*position.z*sz.z)/uSize;`)
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHue; varying float vUp; uniform float uBake;').replace('#include <map_fragment>', '/* dark where it goes into the crust, toasted as the loaf is */ diffuseColor.rgb=vHue*mix(vec3(1.),vec3(.82,.66,.50),uBake)*mix(.42,1.08,smoothstep(-.35,.55,vUp));') }
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; o.castShadow = l.cast; if (l.cast) { const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = sh => { Object.assign(sh.uniforms, this.u); sh.vertexShader = vert(sh.vertexShader).replace('#include <begin_vertex>', `${place} vec3 transformed=pC+(X*position.x*sz.x+Nn*(position.y-(${f(l.sunk)}))*sz.y+Z*position.z*sz.z)/uSize;`) }; o.customDepthMaterial = d }
    m.customProgramCacheKey = () => 'bake-top-' + LOTS.indexOf(l); if (o.customDepthMaterial) o.customDepthMaterial.customProgramCacheKey = () => 'bake-top-d' + LOTS.indexOf(l); return o
  }
}
