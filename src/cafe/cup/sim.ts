import * as THREE from 'three'
/**
 * The surface of one cup, as a fluid. The disc of radius 1 is the coffee; +y is away from the barista.
 *
 * Two flows are added together:
 *  1. Milk arriving (or a lifted stream diving and pulling the surface in after it) is potential flow in a disc, which has an exact answer:
 *     a source at p, its mirror image outside the rim at p/|p|^2, and an even return under the surface. No solver error, so bands stay clean.
 *  2. Momentum (the jug's forward push, the drag of a moving stream, swirls that carry on afterwards) is a small Navier-Stokes grid.
 * The dye (r = milk, g = how dark the crema is, b = froth) is carried at high resolution with a cubic filter, and the milk's edge is held
 * at a constant thinness by a phase-field step, because foam and crema do not dissolve into one another.
 */
export interface Pour {
  /** where the stream lands, in the disc */ x: number; y: number
  /** how fast that point moves, per second */ vx: number; vy: number
  /** 0..1 */ flow: number
  /** 1 = lies on top, 0 = dives */ float: number
}
export interface Milk { /** 0 thin .. 0.5 silk .. 1 stiff foam */ foam: number; /** 0 fine .. 1 soapy bubbles */ froth?: number }

/** Tuned by eye against photographs of real pours (docs/refs/cafe.md). */
export const TUNE = { grow: 0.34, pull: 0.95, r0: 0.03, r1: 0.055, thrust: 2, reach: 1.4, damp: 1.6, sharp: 0.01, eps: 0.6, drag: 0.45, skin: 5 }
const EXT = 1.04
const VERT = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }'
const HEAD = /* glsl */`precision highp float; varying vec2 u; const float EXT=1.04;
vec2 pos(vec2 q){ return (q*2.-1.)*EXT; } vec2 tex(vec2 p){ return p/EXT*.5+.5; }
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.1; a*=.5; } return s; }
`
/** Exact flow of a source of strength q (area per second) at s, smoothed inside radius r. */
const SOURCE = /* glsl */`uniform vec4 uSrc; /* xy, strength, radius */
vec2 sourceV(vec2 p){ vec2 d=p-uSrc.xy; float r2=dot(d,d),k=uSrc.w*uSrc.w; vec2 v=d/max(r2,k); float m=max(dot(uSrc.xy,uSrc.xy),1e-5); vec2 e=p-uSrc.xy/m; v+=e/max(dot(e,e),1e-4)-p; return v*uSrc.z/6.2831853; }
`
export class CupSim {
  readonly n: number; private vn = 96
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private quad: THREE.Mesh; private scene = new THREE.Scene()
  private dye: THREE.WebGLRenderTarget[]; private vel: THREE.WebGLRenderTarget[]; private prs: THREE.WebGLRenderTarget[]; private div: THREE.WebGLRenderTarget
  private M: Record<'init' | 'look' | 'force' | 'diverge' | 'jacobi' | 'project' | 'advect' | 'sharpen' | 'copy', THREE.ShaderMaterial>
  /** 0 a still spout, which pools; 1 a busy one, which throws milk forward */ private busy = 0
  /** seconds of movement left worth simulating */ private awake = 0
  private r: THREE.WebGLRenderer; private age = 0; private laid = 0; private dry = 1
  constructor(r: THREE.WebGLRenderer, n = 1024) {
    this.r = r; this.n = n; const rt = (s: number, f: THREE.PixelFormat = THREE.RGBAFormat) => new THREE.WebGLRenderTarget(s, s, { type: THREE.HalfFloatType, format: f, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false })
    this.dye = [rt(n), rt(n)]; this.vel = [rt(this.vn), rt(this.vn)]; this.prs = [rt(this.vn), rt(this.vn)]; this.div = rt(this.vn)
    const mat = (f: string, u: Record<string, unknown> = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: HEAD + f, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, toneMapped: false })
    const px = 1 / this.vn
    this.M = {
      copy: mat('uniform sampler2D t; void main(){ gl_FragColor=texture2D(t,u); }', { t: null }),
      // fresh crema: darker flecks ("tiger skin"), streaks round the cup from the pour, paler toward the wall
      init: mat(/* glsl */`uniform float seed,dark,milk; void main(){ vec2 p=pos(u); float r=length(p),a=atan(p.y,p.x); vec2 w=vec2(fbm(p*2.3+seed),fbm(p*2.3+seed+31.))-.5;
        float s=fbm(vec2(r*9.+w.x*5.,seed)+w*3.+p*1.2); float f=fbm(p*16.+w*7.+seed); float tone=.5+(s-.5)*.36+(f-.5)*.16; gl_FragColor=vec4(milk,clamp(tone+dark,0.,1.),0.,1.); }`, { seed: 0, dark: 0, milk: 0 }),
      // carry velocity, slow it, and push where the stream lands
      look: mat(`uniform sampler2D tC; void main(){ gl_FragColor=vec4(length(pos(u))<.97?texture2D(tC,u).r:0.,0.,0.,1.); }`, { tC: null }),
      force: mat(SOURCE + /* glsl */`uniform sampler2D tV; uniform float dt,damp; uniform vec4 uJet; /* target velocity, grip, radius */ void main(){ vec2 p=pos(u); vec2 v=texture2D(tV,u).xy; vec2 q=p-(v+sourceV(p))*dt; v=texture2D(tV,tex(q)).xy; v*=exp(-dt*damp);
        vec2 d=p-uSrc.xy; float g=exp(-dot(d,d)/(uJet.w*uJet.w)); v=mix(v,uJet.xy,clamp(g*uJet.z*dt,0.,1.)); float r=length(p); if(r>1.) v=vec2(0.); else { vec2 nn=p/max(r,1e-4); float e=smoothstep(.90,1.,r); v-=nn*dot(v,nn)*e; v*=1.-.35*e; } gl_FragColor=vec4(v,0.,1.); }`, { tV: null, dt: 0, damp: 0, uSrc: new THREE.Vector4(), uJet: new THREE.Vector4() }),
      diverge: mat(`uniform sampler2D tV; void main(){ const float h=${px}; float d=texture2D(tV,u+vec2(h,0)).x-texture2D(tV,u-vec2(h,0)).x+texture2D(tV,u+vec2(0,h)).y-texture2D(tV,u-vec2(0,h)).y; gl_FragColor=vec4(d*.5,0,0,1); }`, { tV: null }),
      // walls: a neighbour outside the disc answers with the pressure here, so nothing flows through the cup
      jacobi: mat(`uniform sampler2D tP,tD; float at(vec2 q,float c){ return length(pos(q))>1.?c:texture2D(tP,q).x; } void main(){ const float h=${px}; float c=texture2D(tP,u).x; gl_FragColor=vec4((at(u+vec2(h,0),c)+at(u-vec2(h,0),c)+at(u+vec2(0,h),c)+at(u-vec2(0,h),c)-texture2D(tD,u).x)*.25,0,0,1); }`, { tP: null, tD: null }),
      project: mat(`uniform sampler2D tP,tV; float at(vec2 q,float c){ return length(pos(q))>1.?c:texture2D(tP,q).x; } void main(){ const float h=${px}; float c=texture2D(tP,u).x; vec2 g=vec2(at(u+vec2(h,0),c)-at(u-vec2(h,0),c),at(u+vec2(0,h),c)-at(u-vec2(0,h),c))*.5; gl_FragColor=vec4(texture2D(tV,u).xy-g,0,1); }`, { tP: null, tV: null }),
      advect: mat(SOURCE + /* glsl */`uniform sampler2D tC,tV; uniform float dt,N; uniform float uRing; uniform vec4 uDrop; /* milk laid down, froth, mixing under, crema tone */
        vec2 vAt(vec2 p){ return texture2D(tV,tex(p)).xy+sourceV(p); }
        vec4 cubic(vec2 q){ vec2 s=q*N,c=floor(s-.5)+.5,f=s-c; vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2,o=w2/w12; vec2 a=(c-1.)/N,b=(c+o)/N,d=(c+2.)/N;
          vec4 r=texture2D(tC,vec2(b.x,a.y))*w12.x*w0.y+texture2D(tC,vec2(a.x,b.y))*w0.x*w12.y+texture2D(tC,b)*w12.x*w12.y+texture2D(tC,vec2(d.x,b.y))*w3.x*w12.y+texture2D(tC,vec2(b.x,d.y))*w12.x*w3.y; float w=w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y; r/=w;
          vec4 p0=texture2D(tC,c/N),p1=texture2D(tC,(c+vec2(1,0))/N),p2=texture2D(tC,(c+vec2(0,1))/N),p3=texture2D(tC,(c+1.)/N); return clamp(r,min(min(p0,p1),min(p2,p3)),max(max(p0,p1),max(p2,p3))); }
        void main(){ vec2 p=pos(u); if(length(p)>1.02){ gl_FragColor=texture2D(tC,tex(p/length(p)*.995)); return; } vec2 k=vAt(p); vec2 q=p-vAt(p-k*dt*.5)*dt; float l=length(q); if(l>.998) q*=.998/l; vec4 c=cubic(tex(q));
          float d=length(p-uSrc.xy); if(d>uSrc.w*7.){ gl_FragColor=c; return; } float n=fbm(p*30.+uSrc.xy*9.); float m=smoothstep(uSrc.w*1.02,uSrc.w*.86,d*(1.+(n-.5)*.10*uDrop.y)); c.r=mix(c.r,1.,m*uDrop.x); c.b=mix(c.b,uDrop.y,m*uDrop.x); /* a thread is thicker on one side than on the other, and thins out to nothing */ float w=fbm((p-uSrc.xy)/max(d,1e-3)*1.5+uSrc.xy*4.+7.); c.g=mix(c.g,clamp(uRing*(.25+1.5*w),0.,1.),m*uDrop.x);
          float g=exp(-d*d/(uSrc.w*uSrc.w*9.)); c.g=mix(c.g,uDrop.w+(n-.5)*.35,clamp(g*uDrop.z*dt,0.,1.)); gl_FragColor=c; }`, { tC: null, tV: null, dt: 0, N: n, uSrc: new THREE.Vector4(), uDrop: new THREE.Vector4(), uRing: 0 }),
      sharpen: mat(/* glsl */`uniform sampler2D tC; uniform float N,k,eps,cu; float c(vec2 o){ return texture2D(tC,u+o/N).r; }
        vec2 flux(vec2 o,vec2 ax,float a,float b,vec2 g){ float m=(a+b)*.5,l=length(g); return ax*(eps*(b-a)-m*(1.-m)*dot(g,ax)/max(l,.02)); }
        void main(){ vec4 t=texture2D(tC,u); if(length(pos(u))>1.01){ gl_FragColor=t; return; } float o=t.r,e=c(vec2(1,0)),w=c(vec2(-1,0)),n=c(vec2(0,1)),s=c(vec2(0,-1)),ne=c(vec2(1,1)),nw=c(vec2(-1,1)),se=c(vec2(1,-1)),sw=c(vec2(-1,-1));
          float fe=flux(vec2(0),vec2(1,0),o,e,vec2(e-o,(n+ne-s-se)*.25)).x,fw=flux(vec2(0),vec2(1,0),w,o,vec2(o-w,(n+nw-s-sw)*.25)).x,fn=flux(vec2(0),vec2(0,1),o,n,vec2((e+ne-w-nw)*.25,n-o)).y,fs=flux(vec2(0),vec2(0,1),s,o,vec2((e+se-w-sw)*.25,o-s)).y;
          /* the edge pulls itself smooth, as a skin does: torn chips and slivers close up, long thin lines stay */ vec2 g=vec2(e-w,n-s)*.5; float g2=dot(g,g)+1e-5,xx=e-2.*o+w,yy=n-2.*o+s,xy=(ne+sw-nw-se)*.25; float cv=clamp((xx*g.y*g.y-2.*xy*g.x*g.y+yy*g.x*g.x)/g2,-.5,.5);
          t.r=clamp(o+k*(fe-fw+fn-fs)+cu*cv,0.,1.); gl_FragColor=t; }`, { tC: null, N: n, k: 0.1, eps: 0.9, cu: 0 }),
    }
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.M.copy); this.quad.frustumCulled = false; this.scene.add(this.quad)
  }
  get materials() { return Object.values(this.M) as THREE.Material[] }
  get texture() { return this.dye[0].texture }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam) }
  private guard(f: () => void) { const t = this.r.getRenderTarget(), a = this.r.autoClear, s = this.r.shadowMap.autoUpdate; this.r.autoClear = false; this.r.shadowMap.autoUpdate = false; f(); this.r.setRenderTarget(t); this.r.autoClear = a; this.r.shadowMap.autoUpdate = s }
  /** A new cup. dark -0.4 .. 0.4: how the crema came out. */
  reset(seed = 1, dark = 0) { this.guard(() => { const i = this.M.init.uniforms; i.seed.value = seed * 7.31 % 97; i.dark.value = dark; i.milk.value = 0; this.pass(this.M.init, this.dye[0]); this.r.setClearColor(0, 0); for (const t of [...this.vel, ...this.prs]) { this.r.setRenderTarget(t); this.r.clear() } }); this.awake = 0; this.busy = 0 }
  private tiny: THREE.WebGLRenderTarget | null = null
  /** The middle of the milk that lies on top, left to right; NaN if there is hardly any. One small look, asked once before a cut. */
  middle() {
    const N = 48, b = new Uint8Array(N * N * 4); this.tiny ??= new THREE.WebGLRenderTarget(N, N, { depthBuffer: false }); this.guard(() => { this.M.look.uniforms.tC.value = this.dye[0].texture; this.pass(this.M.look, this.tiny!); this.r.readRenderTargetPixels(this.tiny!, 0, 0, N, N, b) })
    let m = 0, x = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = b[(j * N + i) * 4] / 255; if (v > 0.5) { m += v; x += v * i } } return m > 12 ? ((x / m + 0.5) / N * 2 - 1) * EXT : NaN
  }
  /** One fixed step of `dt` seconds. */
  step(dt: number, p: Pour | null, milk: Milk) {
    // one bad number would spread through the whole cup
    if (p && !Number.isFinite(p.x + p.y + p.vx + p.vy + p.flow + p.float)) p = null
    if (p && p.flow > 0) this.awake = 3; else if ((this.awake -= dt) <= 0) return
    const M = this.M, fl = p ? p.float : 0, q = p ? p.flow : 0, stiff = milk.foam
    // lying milk widens the surface; a diving stream pulls it in
    const src = M.force.uniforms.uSrc.value as THREE.Vector4, sink = (1 - fl) * q
    const T = TUNE, rad = T.r0 + T.r1 * Math.sqrt(q) * fl, sp = p ? Math.hypot(p.vx, p.vy) : 0; this.busy += (sp - this.busy) * Math.min(1, dt * (sp > this.busy ? 9 : 3)); const b = THREE.MathUtils.smoothstep(this.busy, 0.12, 0.8), strength = q * T.grow * (2.3 - 1.3 * b) * fl * fl - T.pull * sink
    src.set(p?.x ?? 0, p?.y ?? 0, strength, rad)
    const thrust = T.thrust * (0.22 + 0.78 * b) * q * fl * (1.15 - 0.3 * stiff), drag = 0.35 * fl + T.drag * (1 - fl)
    ;(M.force.uniforms.uJet.value as THREE.Vector4).set((p?.vx ?? 0) * drag * /* the cut goes through, it does not sweep aside */ (0.35 + 0.65 * fl), (p?.vy ?? 0) * drag + thrust, q > 0 ? 14 : 0, rad * T.reach)
    this.guard(() => {
      const swap = (a: THREE.WebGLRenderTarget[]) => { const t = a[0]; a[0] = a[1]; a[1] = t }
      M.force.uniforms.tV.value = this.vel[0].texture; M.force.uniforms.dt.value = dt; M.force.uniforms.damp.value = T.damp * (0.6 + 0.8 * stiff) * /* milk that is not being poured on comes to rest: old swirls would curl the cut */ (1 + 2.5 * (1 - fl)); this.pass(M.force, this.vel[1]); swap(this.vel)
      M.diverge.uniforms.tV.value = this.vel[0].texture; this.pass(M.diverge, this.div); M.jacobi.uniforms.tD.value = this.div.texture
      for (let i = 0; i < 12; i++) { M.jacobi.uniforms.tP.value = this.prs[0].texture; this.pass(M.jacobi, this.prs[1]); swap(this.prs) }
      M.project.uniforms.tP.value = this.prs[0].texture; M.project.uniforms.tV.value = this.vel[0].texture; this.pass(M.project, this.vel[1]); swap(this.vel)
      const a = M.advect.uniforms; a.tC.value = this.dye[0].texture; a.tV.value = this.vel[0].texture; a.dt.value = dt; (a.uSrc.value as THREE.Vector4).copy(src); (a.uDrop.value as THREE.Vector4).set(q > 0 ? THREE.MathUtils.smoothstep(fl, 0.35, 0.8) : 0, Math.max(0, stiff - 0.5) * 2 + (milk.froth ?? 0), sink * 5, 0.42)
      /* the stream drags threads of crema in with it: thin rings, never quite regular */ this.age += dt * (0.4 + q); if (q > 0.05 && fl > 0.6) { if (this.dry > 0.2) this.laid = 0; this.dry = 0; this.laid += dt } else this.dry += dt; { const g = this.age; a.uRing.value = q < 0.45 ? 0 : THREE.MathUtils.smoothstep(this.laid, 0.6, 0.95) * (1 - THREE.MathUtils.smoothstep(b, 0.05, 0.4)) * Math.pow(0.5 + 0.5 * Math.sin(g * 10.5 + 1.6 * Math.sin(g * 3.1) + 0.8 * Math.sin(g * 7.3)), 3.2) * Math.max(0.35, Math.exp(-Math.max(0, this.laid - 1.3) * 1.1)); /* and never quite white between them */ a.uRing.value = Math.max(a.uRing.value, 0.3 * (0.5 + 0.5 * Math.sin(g * 5.3 + 1.9 * Math.sin(g * 2.1)))) } this.pass(M.advect, this.dye[1]); swap(this.dye)
      M.sharpen.uniforms.k.value = T.sharp; M.sharpen.uniforms.eps.value = T.eps; M.sharpen.uniforms.cu.value = Math.min(0.2, T.skin * dt * this.n * this.n / 409600); M.sharpen.uniforms.tC.value = this.dye[0].texture; this.pass(M.sharpen, this.dye[1]); swap(this.dye)
    })
  }
  dispose() { this.tiny?.dispose(); for (const t of [...this.dye, ...this.vel, ...this.prs, this.div]) t.dispose(); for (const m of Object.values(this.M)) m.dispose(); this.quad.geometry.dispose() }
}
