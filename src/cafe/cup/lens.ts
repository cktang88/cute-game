import * as THREE from 'three'
import { crisp } from '../../core/crisp.ts'
/**
 * What every close-up is drawn with, and the one place that decides how finely.
 *   lens.fit(r, w, h)                size the canvas for this step of quality
 *   lens.shoot(r, scene, cam, at)    shadows if something moved, the picture, then a soft focus round `at`
 *   lens.touch(scene)                call it when geometry that casts a shadow changed shape (moving a mesh is noticed by itself)
 * The focus costs 6 looks at the picture per pixel; the wide blur is done on a quarter of them.
 */
const VERT = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', MOST = 0.013
interface Seen { lights: THREE.DirectionalLight[]; cast: THREE.Object3D[]; sum: number; dirty: boolean; ago: number; n: number }
const pass = (f: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: VERT, fragmentShader: `varying vec2 v; uniform sampler2D tC,tD,tB; uniform vec2 uR,uN; uniform vec3 uF; float dist(vec2 p){ float z=texture2D(tD,p).x*2.-1.; return 2.*uN.x*uN.y/(uN.y+uN.x-z*(uN.y-uN.x)); }\n/* how soft, 0..1 of the most there is; less than nothing in front of the focus */ float soft(float d){ return sign(d-uF.x)*min(1.,max(0.,abs(d-uF.x)/d-uF.z)*uF.y/${MOST}); }\n${f}` })
/** A real lens over the counter: what is in the hand is sharp, what is behind it goes soft, and the corners fall away a little. */
export class Lens {
  /** frames come slowly (core/crisp.ts has taken pixels away): fewer samples at an edge, a smaller shadow map */ private poor = false
  private rt = this.target(4, 4, 4); private half = [0, 1].map(() => new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false })); private s = new THREE.Scene(); private c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private quad: THREE.Mesh; private seen = new WeakMap<THREE.Scene, Seen>(); private at = new THREE.Vector3()
  private u: Record<string, THREE.IUniform> = { tC: { value: null }, tD: { value: null }, tB: { value: null }, uR: { value: new THREE.Vector2() }, uN: { value: new THREE.Vector2() }, /* focus, how soft, how much stays sharp either side */ uF: { value: new THREE.Vector3(8, 0.045, 0.05) }, /** 0 the picture .. 1 dark */ uDim: { value: 0 }, /** how far the corners fall away */ uEdge: { value: 0.42 } }
  private down = pass('void main(){ vec2 q=.5/uR; vec3 c=min(texture2D(tC,v).rgb,vec3(6.)); float a=soft(dist(v-q)),b=soft(dist(v+q)); gl_FragColor=vec4(c,abs(a)>abs(b)?a:b); }', this.u)
  private blur = pass(`void main(){ float a=uR.x/uR.y; vec4 o=texture2D(tC,v); float c=abs(o.a),big=c; for(int i=0;i<4;i++){ float q=float(i)*1.571+.6; float e=texture2D(tC,v+vec2(cos(q)/a,sin(q))*${(MOST * 0.7).toFixed(4)}).a; if(e<o.a-.05) big=max(big,abs(e)); }
    vec3 s=o.rgb; float w=1.,near=0.; if(big*uR.y*${MOST}>.5) for(int i=1;i<17;i++){ float r=sqrt(float(i)/16.),q=float(i)*2.39996; vec4 e=texture2D(tC,v+vec2(cos(q)/a,sin(q))*r*big*${MOST}); float k=abs(e.a); if(e.a>o.a) k=min(k,c*2.); float t=smoothstep(r*big-.10,r*big+.06,k); s+=e.rgb*t; w+=t; if(e.a<o.a-.05) near+=t; } gl_FragColor=vec4(s/w,near/16.); }`, this.u)
  private last = pass(`uniform float uDim,uEdge; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } void main(){ float a=uR.x/uR.y; vec4 b=texture2D(tB,v); float c=abs(soft(dist(v)))*${MOST}*uR.y; vec3 s=mix(min(texture2D(tC,v).rgb,vec3(6.)),b.rgb,max(smoothstep(.5,2.2,c),smoothstep(.06,.5,b.a))); vec2 o=(v-.5)*vec2(min(a,1.5),1.); s*=1.-uEdge*smoothstep(.30,1.05,length(o)); s*=1.-uDim; gl_FragColor=vec4(s,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(h(gl_FragCoord.xy)-.5)/255.; }`, this.u)
  constructor() { this.last.toneMapped = true; const m = this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.last); m.frustumCulled = false; this.s.add(m); this.s.matrixAutoUpdate = false }
  /** Eleven, eleven and ten bits: half the traffic of half floats, and the eye cannot tell. */
  private target(w: number, h: number, samples: number) { return new THREE.WebGLRenderTarget(w, h, { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, samples, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }) }
  /** 0 the picture .. 1 nothing */ get dim() { return this.u.uDim.value as number } set dim(k: number) { this.u.uDim.value = k }
  fit(r: THREE.WebGLRenderer, w: number, h: number) { const pr = crisp(), c = r.domElement; this.poor = pr < 0.95; if (c.width !== Math.floor(w * pr) || c.height !== Math.floor(h * pr)) { r.setPixelRatio(pr); r.setSize(w, h, false) } }
  touch(s: THREE.Scene) { const q = this.seen.get(s); if (q) q.dirty = true }
  /** The shadow map is drawn again only if something that casts one moved, and then every other frame at most. */
  shade(r: THREE.WebGLRenderer, s: THREE.Scene) {
    let q = this.seen.get(s); if (!q) { q = { lights: [], cast: [], sum: NaN, dirty: true, ago: 9, n: 0 }; const Q = q; s.traverse(o => { if (o.castShadow) { if ((o as THREE.DirectionalLight).isDirectionalLight) Q.lights.push(o as THREE.DirectionalLight); else Q.cast.push(o) } }); this.seen.set(s, q); s.matrixWorldAutoUpdate = false; r.shadowMap.autoUpdate = false }
    s.updateMatrixWorld(); let sum = 0; for (let i = 0; i < q.cast.length; i++) { const o = q.cast[i]; let on = o.visible; for (let p = o.parent; on && p; p = p.parent) on = p.visible; if (!on) continue; const e = o.matrixWorld.elements; sum += (i + 1) * (e[12] * 1.3 + e[13] * 1.7 + e[14] * 2.3 + e[0] + e[1] * 1.1 + e[2] * 1.9 + e[5] * 0.7 + e[6] * 0.9 + 1) }
    if (Math.abs(sum - q.sum) > 1e-3) { q.sum = sum; q.dirty = true } const size = this.poor ? 512 : 1024; for (const l of q.lights) if (l.shadow.mapSize.x !== size) { l.shadow.mapSize.set(size, size); l.shadow.map?.dispose(); l.shadow.map = null; q.dirty = true; q.ago = 9 }
    r.shadowMap.needsUpdate = q.dirty && ++q.ago > 1; if (r.shadowMap.needsUpdate) { q.dirty = false; q.ago = 0 } else if (!q.dirty) q.ago = 9
  }
  /** Draws s to the screen, sharp at `at`. */
  shoot(r: THREE.WebGLRenderer, s: THREE.Scene, cam: THREE.PerspectiveCamera | THREE.OrthographicCamera, at: THREE.Vector3, much = 0.045, sharp = 0.05, edge = 0.42) {
    this.u.uEdge.value = edge
    const w = r.domElement.width, h = r.domElement.height, u = this.u, n = this.poor ? 2 : 4
    if (this.rt.samples !== n) { this.rt.dispose(); this.rt.depthTexture?.dispose(); this.rt = this.target(w, h, n) } if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h); const hw = Math.ceil(w / 2), hh = Math.ceil(h / 2); if (this.half[0].width !== hw || this.half[0].height !== hh) for (const t of this.half) t.setSize(hw, hh)
    u.uN.value.set(cam.near, cam.far); u.uF.value.set(-this.at.copy(at).applyMatrix4(cam.matrixWorldInverse).z, much, sharp); this.shade(r, s); r.setRenderTarget(this.rt); r.render(s, cam); r.shadowMap.needsUpdate = false
    const go = (m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) => { this.quad.material = m; r.setRenderTarget(to); r.render(this.s, this.c) }, clear = r.autoClear; r.autoClear = false
    u.tD.value = this.rt.depthTexture; u.tC.value = this.rt.texture; u.uR.value.set(w, h); go(this.down, this.half[0]); u.tC.value = this.half[0].texture; u.uR.value.set(hw, hh); go(this.blur, this.half[1]); u.tC.value = this.rt.texture; u.tB.value = this.half[1].texture; u.uR.value.set(w, h); go(this.last, null); r.autoClear = clear
  }
  private tiny = this.target(8, 8, 0); private own: Promise<unknown> | null = null
  /** Compiles loose shaders for drawing into a target, without holding anybody up. */
  small(r: THREE.WebGLRenderer, l: THREE.Material[], to: THREE.WebGLRenderTarget | null = this.half[0]) { const s = new THREE.Scene(); for (const m of l) s.add(new THREE.Mesh(this.quad.geometry, m)); const t = r.getRenderTarget(); r.setRenderTarget(to); const p = r.compileAsync(s, this.c); r.setRenderTarget(t); return p }
  /** Everything a picture needs, before anybody looks at it: shaders on the driver's own threads, then one look, eight pixels wide, that sends up geometry, textures and shadow. A program belongs to the target it draws into, so it has to be compiled for this one. */
  async ready(r: THREE.WebGLRenderer, s: THREE.Scene, cam: THREE.Camera) {
    this.own ??= Promise.all([this.small(r, [this.down, this.blur]), this.small(r, [this.last], null)]); const t = r.getRenderTarget(); r.setRenderTarget(this.tiny); const p = r.compileAsync(s, cam); r.setRenderTarget(t); await Promise.all([p, this.own]); /* some drivers finish a program only when it is drawn with, and once for each number of samples */ const n = crisp() < 0.95 ? 2 : 4; if (this.tiny.samples !== n) { this.tiny.dispose(); this.tiny.depthTexture?.dispose(); this.tiny = this.target(8, 8, n) }
    const hid: THREE.Object3D[] = [], cull: THREE.Object3D[] = []; s.traverse(o => { if (!o.visible) { hid.push(o); o.visible = true } if (o.frustumCulled) { cull.push(o); o.frustumCulled = false } }); this.shade(r, s); r.shadowMap.needsUpdate = true; r.setRenderTarget(this.tiny); r.render(s, cam); r.setRenderTarget(t); r.shadowMap.needsUpdate = false; for (const o of hid) o.visible = false; for (const o of cull) o.frustumCulled = true; this.touch(s)
  }
}
export const lens = new Lens()
