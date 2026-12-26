/** A plaited loaf: three ropes of dough, the outer ones carried over the middle, brushed with egg and baked. */
import * as THREE from 'three'
import { FLAKES, salt } from './salt.ts'
import { NOISE_SUMS, S, TAU } from '../../cafe/cup/kit.ts'
import { lens } from '../../cafe/cup/lens.ts'
import { HALF, lanes, strand, type Cross } from '../plait.ts'
import { Bench } from './bench.ts'
const BIG = 1.28, SEG = 110, PRO = 18, BAND = 20
export const MOST = 9
export class PlaitStage extends Bench {
  l: Cross[] = []; /** the one in the paw: how far across, or none */ held: Cross | null = null; tuck = 0; tucked = false; colour = 0; egg = new Float32Array(BAND)
  private g = new THREE.BufferGeometry(); private rested = ''; private pu = { uEgg: { value: this.egg } }; private brush = new THREE.Group()
  constructor(r: THREE.WebGLRenderer) {
    super(r, [0.7, 2.6], [2.35, 1.6]); this.oven.foot(1.95, 0.80); const N = 3 * (SEG + 1) * (PRO + 1), ix: number[] = []; this.g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); this.g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); this.g.setAttribute('way', new THREE.BufferAttribute(new Float32Array(N * 3), 3))
    for (let s = 0; s < 3; s++) for (let i = 0; i < SEG; i++) for (let j = 0; j < PRO; j++) { const q = (s * (SEG + 1) + i) * (PRO + 1) + j; ix.push(q, q + PRO + 1, q + 1, q + 1, q + PRO + 1, q + PRO + 2) } this.g.setIndex(ix)
    const o = this.put(this.g, this.dough()); o.frustumCulled = false; o.position.y = -0.055; o.scale.setScalar(BIG)
    { const w = new THREE.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.5 }), h = new THREE.MeshStandardMaterial({ color: '#e9d9b4', roughness: 0.9 }); this.put(new THREE.CapsuleGeometry(0.035, 0.9, 6, 12).rotateX(Math.PI / 2).translate(0, 0, 0.62), w, this.brush); this.put(new THREE.CylinderGeometry(0.10, 0.075, 0.24, 18, 3).scale(1, 1, 0.42).rotateX(Math.PI / 2).translate(0, 0, 0.08), h, this.brush); this.brush.visible = false; this.s.add(this.brush) }
    this.ready()
  }
  private dough() { const m = new THREE.MeshPhysicalMaterial({ roughness: 0.6, sheen: 0.4, sheenColor: new THREE.Color('#ffe2ae'), clearcoat: 1, clearcoatRoughness: 0.24, side: THREE.DoubleSide }); m.onBeforeCompile = sh => { Object.assign(sh.uniforms, this.u, this.pu, salt); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 way; varying vec3 vO,vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vW=way;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO,vW; uniform float uBake,uEgg[${BAND}]; uniform float uSalt; float b_,egg_; ${NOISE_SUMS} ${FLAKES}`).replace('#include <map_fragment>', `
      vec2 w=vec2(vO.x*1.1+vW.z*5.,vW.y*.55); float n=f1(w*3.),f=f1(w*15.),g=f1(w*48.),up=clamp(vW.x,0.,1.); { float q=clamp((vO.x/${(2 * HALF).toFixed(2)}+.5)*${BAND}.-.5,0.,${BAND - 1}.); int i=int(q); int j=min(i+1,${BAND - 1}); egg_=mix(uEgg[i],uEgg[j],fract(q))*smoothstep(-.15,.35,vW.x+(f-.5)*.4); }
      vec3 raw=mix(vec3(.90,.76,.50),vec3(.96,.86,.64),n)*(.95+.08*f); raw=mix(raw,raw*vec3(1.02,.88,.55),egg_*.55);
      /* the high places first; where one strand tore away from another it stays pale */ float k=clamp(uBake*(.05+1.22*pow(up,.85)+.20*egg_)+((n-.5)*.42+(f-.5)*.12)*uBake,0.,1.); vec3 a=vec3(.80,.47,.155),b=vec3(.45,.165,.045),c=vec3(.13,.042,.018); vec3 br=k<.42?mix(raw,a,k/.42):k<.76?mix(a,b,(k-.42)/.34):mix(b,c,(k-.76)/.24); vec3 col=mix(raw,br,smoothstep(0.,.07,uBake));
      float tear=smoothstep(.24,.05,abs(vW.x-.02)+(f-.5)*.16)*smoothstep(.12,.4,uBake); col=mix(col,mix(vec3(.93,.80,.52),vec3(.80,.52,.24),smoothstep(.45,1.,uBake))*(.88+.24*f1(vec2(vO.x*26.,vW.y*3.))),tear*.62);
      /* sesame, where the egg would hold it */ vec2 sp=vec2(vO.x*13.+vW.z*3.,vW.y*4.6),si=floor(sp),sf=fract(sp)-.5; float an=h1(si+3.)*6.28; sf-=(vec2(h1(si),h1(si+7.))-.5)*.5; sf=mat2(cos(an),sin(an),-sin(an),cos(an))*sf; float se=smoothstep(1.,.75,length(sf*vec2(4.2,7.5)))*step(.62,h1(si+11.))*step(.35,egg_)*smoothstep(.25,.6,up); col=mix(col,mix(vec3(.96,.88,.68),vec3(.84,.62,.32),uBake)*(1.1-.5*length(sf*vec2(4.2,7.5))),se);
      col*=mix(.55,1.,smoothstep(.0,.16,vO.y)); b_=(f-.5)*.012*uBake+(g-.5)*.0025+tear*f1(vec2(vO.x*26.,vW.y*3.))*.006+se*.014; if(uSalt>.5){ float sf=flakes(vO.xz*1.1,smoothstep(.15,.7,vW.x)); col=mix(col,vec3(.98,.96,.92)*(.75+.35*sf),step(.05,sf)); b_+=sf*.022; } diffuseColor.rgb=col;`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.80,.34,egg_);').replace('#include <normal_fragment_maps>', '{ vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px); float dt=dot(px,r1); normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(b_)*r1+dFdy(b_)*r2)*1.3); }').replace('#include <clearcoat_normal_fragment_maps>', 'clearcoatNormal=normal;').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=egg_*.8;').replace('void main() {', 'void main() { b_=0.; egg_=0.;') }; return m }
  reset() { this.l = []; this.held = null; this.tuck = this.colour = this.lean = this.k = 0; this.tucked = this.hot = this.showing = false; this.egg.fill(0); this.rested = '' }
  /** Take hold of an outer one, from the back or the front. */
  grab(side: -1 | 1) { if (this.l.length < MOST) this.held = { side, t: 0 } }
  drop(done: boolean) { if (this.held && done) this.l.push(this.held); this.held = null }
  get eggy() { let n = 0; for (const e of this.egg) n += Math.min(1, e); return n / BAND }
  wipe(dt: number, x: number) { const c = (x / (2 * HALF) + 0.5) * BAND; for (let i = 0; i < BAND; i++) { const d = Math.abs(i + 0.5 - c); if (d < 2.6) this.egg[i] = Math.min(1, this.egg[i] + dt * 7 * (1 - d / 2.6)) } }
  /** the paw, in the plait's own measure */ place(out: THREE.Vector2) { return out.copy(this.at).divideScalar(BIG) }
  /** Where the next crossing will be: the paw belongs about here. */
  get edge() { return this.tucked ? 0 : Math.min(1.1, -HALF + 0.12 + (this.l.length + 1.6) * 0.27) }
  private lie() {
    const l = this.held ? [...this.l, this.held] : this.l, key = l.map(c => c.side + c.t.toFixed(3)).join() + this.tuck.toFixed(3) + S(this.colour, 0.02, 0.35).toFixed(3); if (key === this.rested) return; this.rested = key; const L = lanes(l), P = this.g.attributes.position, N = this.g.attributes.normal, W = this.g.attributes.way, plump = 1 + 0.17 * S(this.colour, 0.02, 0.35), a: [number, number, number] = [0, 0, 0], b: [number, number, number] = [0, 0, 0], T = new THREE.Vector3(), Z = new THREE.Vector3(), B = new THREE.Vector3(), q = new THREE.Vector3()
    for (let s = 0, k = 0; s < 3; s++) for (let i = 0; i <= SEG; i++) { const e = i / SEG * 2 - 1, x = Math.sin(e * Math.PI / 2) * 0.35 * HALF + e * 0.65 * HALF; strand(l, L, s, x + 0.012, this.tuck, plump, b); strand(l, L, s, x, this.tuck, plump, a); T.set(0.012, b[0] - a[0], b[1] - a[1]).normalize(); Z.set(-T.z, 0, T.x).normalize(); B.crossVectors(Z, T); if (B.y < 0) B.negate(); const r = a[2] * (i && i < SEG ? 1 : 0.05); for (let j = 0; j <= PRO; j++, k++) { const A = j / PRO * TAU, c = Math.cos(A), n = Math.sin(A); q.copy(Z).multiplyScalar(c).addScaledVector(B, n); const y = a[0] + q.y * r * 0.9; P.setXYZ(k, x + q.x * r, Math.max(0.004, y), a[1] + q.z * r); N.setXYZ(k, q.x, q.y, q.z); W.setXYZ(k, n, A / TAU * 6, s + 1) } }
    P.needsUpdate = N.needsUpdate = W.needsUpdate = true; lens.touch(this.s)
  }
  draw(dt: number, w: number, h: number, blind = false, brushing = false) {
    for (const c of this.l) c.t = Math.min(1, c.t + dt * 4.5); this.tuck += ((this.tucked ? 1 : 0) - this.tuck) * (1 - Math.exp(-dt * 5)); if (this.tucked && this.tuck > 0.998) this.tuck = 1; this.u.uBake.value = this.colour; this.lie()
    this.shoot(dt, w, h, brushing ? [0.92, 0.66] : [0.78, 0.50], blind); this.brush.visible = brushing && this.paw.group.visible; if (brushing) { this.brush.position.set(this.at.x, this.pawY - 0.20, this.at.y - 0.02); this.brush.rotation.set(-0.42, 0.1, 0) }
  }
}
