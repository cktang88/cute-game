import * as THREE from 'three'
/**
 * What happens inside a glass, seen from the side: a small upright sheet of fluid. x is -1..1 across, y is 0..1 of the glass's inside height.
 * Heavy things sink, hot thin ones stay on top, and a stream dives until it is spent; the layers and the smoke between them come from that alone.
 * Dye: r coffee, g milk, b whatever else the drink has (syrup, matcha, chocolate), a fine air.
 */
export interface Jet { /** where it lands, -1..1 */ x: number; /** how fast the glass fills, in heights a second */ fill: number; /** 0 laid down softly .. 1 dropped from high up */ force: number; dye: [number, number, number, number] }
export const CUBES = 7
const VERT = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }'
const HEAD = /* glsl */`precision highp float; varying vec2 u; uniform vec4 uBox; /* half width, height, level 0..1, time */ vec2 pos(vec2 q){ return vec2((q.x*2.-1.)*uBox.x,q.y*uBox.y); } vec2 tex(vec2 p){ return vec2(p.x/uBox.x*.5+.5,p.y/uBox.y); }
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
`
const VW = 48, VH = 96, DW = 256, DH = 512
export class Flow {
  /** half width and height of the inside, in the counter's units */ half = 0.7; tall = 2.6; level = 0; private was = 0; private t = 0; private awake = 0
  /** how heavy: coffee, milk, the third thing, air */ weight = new THREE.Vector4(-0.3, 0.5, 1.6, -1.2)
  /** hot drinks stir themselves: how fast everything becomes one colour, 0 never */ even = 0
  /** what is in the glass altogether, a share each: gathering here and there loses some, and this puts it right */ private mean = new THREE.Vector4()
  /** cubes in the way: x, y (counter's units), half size, turn */ readonly cubes = Array.from({ length: CUBES }, () => new THREE.Vector4(9, 9, 0, 0))
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private quad: THREE.Mesh; private s = new THREE.Scene(); private box = { value: new THREE.Vector4() }
  private vel: THREE.WebGLRenderTarget[]; private prs: THREE.WebGLRenderTarget[]; private dye: THREE.WebGLRenderTarget[]; private div: THREE.WebGLRenderTarget
  private M: Record<'force' | 'diverge' | 'jacobi' | 'project' | 'advect' | 'flat', THREE.ShaderMaterial>
  constructor(private r: THREE.WebGLRenderer) {
    const rt = (w: number, h: number) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false }), px = `vec2(${(1 / VW).toFixed(6)},${(1 / VH).toFixed(6)})`
    this.vel = [rt(VW, VH), rt(VW, VH)]; this.prs = [rt(VW, VH), rt(VW, VH)]; this.div = rt(VW, VH); this.dye = [rt(DW, DH), rt(DW, DH)]
    const mat = (f: string, u: Record<string, unknown> = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: HEAD + f, uniforms: { uBox: this.box, ...Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])) }, depthTest: false, depthWrite: false, toneMapped: false })
    // nothing passes the walls, the floor or the surface: a neighbour out there answers with the pressure here
    const at = 'float at(vec2 q,float c){ return q.x<0.||q.x>1.||q.y<0.||q.y>uBox.z?c:texture2D(tP,q).x; }'
    this.M = {
      flat: mat('uniform vec4 c; void main(){ gl_FragColor=c; }', { c: new THREE.Vector4() }),
      force: mat(/* glsl */`uniform sampler2D tV,tC; uniform float dt; uniform vec4 uJet; /* x, speed, radius, reach */ uniform vec4 uW,uStir,uCube[${CUBES}]; void main(){ vec2 p=pos(u); if(u.y>uBox.z){ gl_FragColor=vec4(0.); return; } vec2 v=texture2D(tV,u).xy; v=texture2D(tV,tex(p-v*dt)).xy*exp(-dt*.55);
        vec4 c=texture2D(tC,u); v.y-=dot(c,uW)*dt*2.6; vec2 q=p*3.1+vec2(0.,uBox.w*.7); float e=.35; vec2 cu=vec2(noise(q+vec2(0,e))-noise(q-vec2(0,e)),noise(q-vec2(e,0))-noise(q+vec2(e,0))); v+=cu*length(v)*dt*6.5;
        float top=uBox.z*uBox.y-p.y,dx=p.x-uJet.x-(sin(uBox.w*5.+top*3.)*.07+sin(uBox.w*2.1-top*5.)*.09)*top; float w=uJet.z*(1.+top*.55); float g=exp(-dx*dx/(w*w))*smoothstep(uJet.w,uJet.w*.35,top); v.y=mix(v.y,-uJet.y,clamp(g*dt*22.*step(.001,uJet.y),0.,1.));
        vec2 d=p-uStir.xy; v=mix(v,uStir.zw,clamp(exp(-dot(d,d)*9.)*dt*18.*step(.001,dot(uStir.zw,uStir.zw)),0.,1.));
        for(int i=0;i<${CUBES};i++){ vec2 b=p-uCube[i].xy; float s=sin(uCube[i].w),k=cos(uCube[i].w); b=abs(vec2(k*b.x+s*b.y,k*b.y-s*b.x))-uCube[i].z; v*=mix(1.,.25,smoothstep(.06,-.04,max(b.x,b.y))*step(.01,uCube[i].z)); }
        float l=length(v); v*=min(1.,3.5/max(l,1e-3)); gl_FragColor=vec4(v,0.,1.); }`, { tV: null, tC: null, dt: 0, uJet: new THREE.Vector4(), uW: this.weight, uStir: new THREE.Vector4(), uCube: this.cubes }),
      diverge: mat(`uniform sampler2D tV; vec2 V(vec2 q){ return q.x<0.||q.x>1.||q.y<0.||q.y>uBox.z?-texture2D(tV,u).xy:texture2D(tV,q).xy; } void main(){ vec2 h=${px}; gl_FragColor=vec4((V(u+vec2(h.x,0)).x-V(u-vec2(h.x,0)).x+(V(u+vec2(0,h.y)).y-V(u-vec2(0,h.y)).y))*.5,0,0,1); }`, { tV: null }),
      jacobi: mat(`uniform sampler2D tP,tD; ${at} void main(){ vec2 h=${px}; float c=texture2D(tP,u).x; gl_FragColor=vec4((at(u+vec2(h.x,0),c)+at(u-vec2(h.x,0),c)+at(u+vec2(0,h.y),c)+at(u-vec2(0,h.y),c)-texture2D(tD,u).x)*.25,0,0,1); }`, { tP: null, tD: null }),
      project: mat(`uniform sampler2D tP,tV; ${at} void main(){ vec2 h=${px}; float c=texture2D(tP,u).x; vec2 g=vec2(at(u+vec2(h.x,0),c)-at(u-vec2(h.x,0),c),at(u+vec2(0,h.y),c)-at(u-vec2(0,h.y),c))*.5; gl_FragColor=vec4((texture2D(tV,u).xy-g)*step(u.y,uBox.z),0,1); }`, { tP: null, tV: null }),
      advect: mat(/* glsl */`uniform sampler2D tC,tV; uniform float dt,uWas,uIn,uEven; uniform vec4 uJet,uDye,uMean; const vec2 N=vec2(${DW}.,${DH}.);
        vec4 cubic(vec2 q){ vec2 s=q*N,c=floor(s-.5)+.5,f=s-c; vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2,o=w2/w12; vec2 a=(c-1.)/N,b=(c+o)/N,d=(c+2.)/N;
          vec4 r=texture2D(tC,vec2(b.x,a.y))*w12.x*w0.y+texture2D(tC,vec2(a.x,b.y))*w0.x*w12.y+texture2D(tC,b)*w12.x*w12.y+texture2D(tC,vec2(d.x,b.y))*w3.x*w12.y+texture2D(tC,vec2(b.x,d.y))*w12.x*w3.y; return clamp(r/(w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y),0.,1.2); }
        void main(){ vec2 p=pos(u),k=texture2D(tV,u).xy,q=tex(p-texture2D(tV,tex(p-k*dt*.5)).xy*dt); q.x=clamp(q.x,.004,.996); float top=max(.002,uWas-.0014); q.y=clamp(q.y,.002,top); vec4 c=cubic(q); if(uWas<.004) c=uDye; else c=mix(c,uDye,.45*step(uWas,u.y)*step(u.y,uBox.z)*step(.0001,uIn));
          if(uEven>0.&&u.y<uBox.z){ vec4 m=vec4(0.); for(int i=0;i<8;i++){ float a=float(i)*2.4+uBox.w*7.,l=.05+.035*float(i); vec2 e=tex(p+vec2(cos(a),sin(a))*l); /* a moving spoon fetches from the whole glass, not from next door */ if(uEven>4.5) e.y=mix(e.y,(float(i)+fract(uBox.w*3.7+u.x*5.))*.125*top,.6); m+=texture2D(tC,vec2(clamp(e.x,.01,.99),clamp(e.y,.004,top))); } c=mix(c,m*.125,1.-exp(-dt*uEven)); c=mix(c,uMean,1.-exp(-dt*max(0.,uEven-.5)*.6)); }
          float dep=uBox.z*uBox.y-p.y,dx=p.x-uJet.x,w=uJet.z*1.15; float g=exp(-dx*dx/(w*w))*smoothstep(uJet.w*.5,0.,dep)*step(0.,dep); c=mix(c,uDye,clamp(g*uIn,0.,1.)); gl_FragColor=c; }`, { tC: null, tV: null, dt: 0, uWas: 0, uIn: 0, uEven: 0, uJet: new THREE.Vector4(), uDye: new THREE.Vector4(), uMean: new THREE.Vector4() }),
    }
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.M.flat); this.quad.frustumCulled = false; this.s.add(this.quad)
  }
  get materials() { return Object.values(this.M) as THREE.Material[] }
  /** one of the pictures it draws into, for compiling */ get target() { return this.dye[1] }
  get texture() { return this.dye[0].texture }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.s, this.cam) }
  private guard(f: () => void) { const r = this.r, t = r.getRenderTarget(), a = r.autoClear, s = r.shadowMap.needsUpdate; r.autoClear = false; r.shadowMap.needsUpdate = false; f(); r.setRenderTarget(t); r.autoClear = a; r.shadowMap.needsUpdate = s }
  /** An empty glass, or one already filled to `level` with one thing. */
  reset(half: number, tall: number, level = 0, dye: Jet['dye'] = [0, 0, 0, 0]) { this.half = half; this.tall = tall; this.level = this.was = level; this.mean.set(...dye); this.awake = 0; this.guard(() => { const c = this.M.flat.uniforms.c.value as THREE.Vector4; c.set(0, 0, 0, 0); for (const t of [...this.vel, ...this.prs]) this.pass(this.M.flat, t); c.set(...dye); for (const t of this.dye) this.pass(this.M.flat, t) }) }
  /** `stir`: a spoon at x, y (counter's units) moving at vx, vy */
  step(dt: number, jet: Jet | null, stir: { x: number; y: number; vx: number; vy: number } | null = null) {
    this.t += dt; if (jet || stir) this.awake = 5; else if ((this.awake -= dt) <= 0) return
    const M = this.M, J = M.force.uniforms.uJet.value as THREE.Vector4, A = M.advect.uniforms; this.was = this.level; if (jet) this.level = Math.min(1, this.level + jet.fill * dt); if (jet && this.level > this.was) { const k = (this.level - this.was) / this.level, m = this.mean, d = jet.dye; m.set(m.x + (d[0] - m.x) * k, m.y + (d[1] - m.y) * k, m.z + (d[2] - m.z) * k, m.w + (d[3] - m.w) * k) } (A.uMean.value as THREE.Vector4).copy(this.mean)
    this.box.value.set(this.half, this.tall, Math.max(this.level, 0.004), this.t); const deep = this.level * this.tall, rad = 0.07 + 0.05 * (jet?.force ?? 0)
    if (jet) { J.set(jet.x * this.half * 0.8, 0.5 + 2.4 * jet.force, rad, Math.min(deep, 0.35 + 1.9 * jet.force)); (A.uDye.value as THREE.Vector4).set(...jet.dye) } else { J.set(0, 0, rad, 0.3); J.y = 0 } (A.uJet.value as THREE.Vector4).copy(J); (M.force.uniforms.uStir.value as THREE.Vector4).set(stir?.x ?? 0, stir?.y ?? 0, stir?.vx ?? 0, stir?.vy ?? 0)
    // as much new liquid goes into the stream as the glass rises by
    A.uIn.value = jet ? Math.min(0.9, 0.75 * (this.level - this.was) * this.tall * this.half * 2 / Math.max(1e-3, rad * 1.15 * 1.77 * Math.max(0.05, J.w * 0.25))) : 0; A.uWas.value = this.was; A.uEven.value = this.even
    const swap = (a: THREE.WebGLRenderTarget[]) => { const t = a[0]; a[0] = a[1]; a[1] = t }
    this.guard(() => {
      const f = M.force.uniforms; f.tV.value = this.vel[0].texture; f.tC.value = this.dye[0].texture; f.dt.value = dt; this.pass(M.force, this.vel[1]); swap(this.vel); M.diverge.uniforms.tV.value = this.vel[0].texture; this.pass(M.diverge, this.div); M.jacobi.uniforms.tD.value = this.div.texture
      for (let i = 0; i < 12; i++) { M.jacobi.uniforms.tP.value = this.prs[0].texture; this.pass(M.jacobi, this.prs[1]); swap(this.prs) }
      M.project.uniforms.tP.value = this.prs[0].texture; M.project.uniforms.tV.value = this.vel[0].texture; this.pass(M.project, this.vel[1]); swap(this.vel); A.tC.value = this.dye[0].texture; A.tV.value = this.vel[0].texture; A.dt.value = dt; this.pass(M.advect, this.dye[1]); swap(this.dye)
    })
  }
}
