import * as THREE from 'three'
import { CupSim, type Milk, type Pour } from './sim.ts'

const TAU = Math.PI * 2, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), S = THREE.MathUtils.smoothstep, L = THREE.MathUtils.lerp
/** The cup's inside: height 0..H to radius. The mouth is 1 across the half. */
const H = 1.2, inner = (y: number) => y <= 0 ? 0 : y >= H ? 1 : Math.pow(1 - Math.pow(1 - y / H, 2.5), 0.56)
const NOISE = /* glsl */`float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float n1(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float f1(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n1(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s; }`

/** A kitchen in the morning, as the porcelain and steel see it: one tall window, warm plaster, a dark counter. */
function room(r: THREE.WebGLRenderer) {
  const s = new THREE.Scene(), add = (w: number, h: number, c: string, k: number, p: THREE.Vector3) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.copy(p); m.lookAt(0, 0, 0); s.add(m) }
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 d; void main(){ float y=normalize(d).y; vec3 c=mix(vec3(.30,.25,.20),vec3(.62,.56,.48),smoothstep(-.1,.9,y)); c=mix(c,vec3(.10,.060,.035),smoothstep(.02,-.12,y)); gl_FragColor=vec4(c,1.); }' })))
  for (const x of [-1, 1]) for (const y of [0, 1]) add(2.5, 2.7, '#e8f1ff', 9, V(-7 + x * 1.35, 5 + y * 2.9, -6.5 - x * 1.4)); add(6, 5, '#ffe6c8', 2.2, V(7, 4, 5)); add(5, 4, '#fff1dd', 1.8, V(-5, 3, 8)); add(10, 0.7, '#3b2618', 0.5, V(0, 2.2, -11))
  const p = new THREE.PMREMGenerator(r), t = p.fromScene(s, 0.012).texture; p.dispose(); return t
}
/** A furred arm and paw: shells of cut strands over a smooth form, in the player's own coat. Points along -z from the wrist. */
export class Paw {
  group = new THREE.Group(); private u = { uFur: { value: new THREE.Color('#b5602f') }, uTip: { value: new THREE.Color('#e9b98c') } }
  constructor(right: boolean) {
    const sd = (x: number, y: number, z: number) => {
      const el = (cx: number, cy: number, cz: number, a: number, b: number, c: number) => { const q = Math.hypot((x - cx) / a, (y - cy) / b, (z - cz) / c); return (q - 1) * Math.min(a, b, c) }, k = 0.09
      const arm = () => { const t = Math.min(1, Math.max(0, (z - 0.05) / 2.2)), r = 0.3 + 0.12 * t; return Math.hypot(x - (right ? 0.28 : -0.28) * t * t, y - t * 0.06, Math.min(0, z - 0.05)) - r }
      let d = arm(); for (const e of [el(0, 0, -0.06, 0.4, 0.31, 0.42), el(-0.24, -0.02, -0.40, 0.14, 0.15, 0.2), el(-0.02, 0.01, -0.47, 0.15, 0.16, 0.21), el(0.2, -0.02, -0.42, 0.14, 0.15, 0.2), el(right ? -0.4 : 0.4, -0.1, -0.1, 0.13, 0.13, 0.24)]) { const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25 } return d }
    // rings along a line that stays inside the form, each point marched outwards to its skin; closed at the paw, open at the elbow (out of the picture)
    const N = 60, M = 44, sp = new THREE.BufferGeometry(), P = new Float32Array((N + 1) * (M + 1) * 3), ix: number[] = []
    for (let i = 0; i <= N; i++) { const k = i / N, a = Math.min(1, k * 2.4) * Math.PI / 2, tip = k * 2.4 < 1, z0 = tip ? -0.1 : 2.3 * (k - 1 / 2.4) / (1 - 1 / 2.4) - 0.1, u = Math.max(0, (z0 - 0.05) / 2.2), cx = (right ? 0.28 : -0.28) * u * u; for (let j = 0; j <= M; j++) { const q = j / M * TAU, s = tip ? Math.sin(a) : 1, d = V(Math.cos(q) * s, Math.sin(q) * s, tip ? -Math.cos(a) : 0); let t = 0.02; for (let n = 0; n < 60; n++) t += Math.max(0.002, -sd(cx + d.x * t, u * 0.06 + d.y * t, z0 + d.z * t) * 0.6) * (sd(cx + d.x * t, u * 0.06 + d.y * t, z0 + d.z * t) < 0 ? 1 : 0); P.set([cx + d.x * t, u * 0.06 + d.y * t, z0 + d.z * t], (i * (M + 1) + j) * 3); if (i < N && j < M) { const v = i * (M + 1) + j; ix.push(v, v + 1, v + M + 1, v + 1, v + M + 2, v + M + 1) } } }
    sp.setAttribute('position', new THREE.BufferAttribute(P, 3)); sp.setIndex(ix); sp.computeVertexNormals(); { const n = sp.attributes.normal; for (let i = 0; i <= N; i++) { const A = i * (M + 1), B = A + M, v = V(n.getX(A) + n.getX(B), n.getY(A) + n.getY(B), n.getZ(A) + n.getZ(B)).normalize(); n.setXYZ(A, v.x, v.y, v.z); n.setXYZ(B, v.x, v.y, v.z) } for (let j = 0; j <= M; j++) n.setXYZ(j, 0, 0, -1) }
    for (let i = 0; i < 18; i++) {
      const k = i / 17, m = new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide }); m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, this.u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vN0;').replace('#include <begin_vertex>', `vO=position; vN0=normal; vec3 transformed=position+normal*${(k * 0.085).toFixed(4)}+vec3(0.,-.02,-.05)*${(k * k).toFixed(4)};`)
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO,vN0; uniform vec3 uFur,uTip; ${NOISE}`).replace('#include <map_fragment>', `vec3 w=pow(abs(normalize(vN0)),vec3(5.)); w/=w.x+w.y+w.z; vec2 a=w.x>.5?vO.zy:w.y>.5?vO.xz:vO.xy; vec2 g=floor(a*52.); float len=h1(g+17.)*.75+.25; float cd=length(fract(a*52.)-.5); ${i ? `if(len<${k.toFixed(3)}||cd>.62*(1.-${k.toFixed(3)}/len*.8)) discard;` : ''}
          float tone=f1(a*5.); diffuseColor.rgb=mix(uFur*.5,mix(uFur,uTip,.16+.45*tone),${(0.2 + 0.8 * k).toFixed(3)}); diffuseColor.rgb*=mix(.92,1.1,h1(g));`) }; m.customProgramCacheKey = () => 'cafe-paw' + i
      const q = new THREE.Mesh(sp, m); q.castShadow = i === 9; q.receiveShadow = true; this.group.add(q)
    }
  }
  coat(base: string, tip: string) { { const c = this.u.uFur.value.set(base), g = (c.r + c.g + c.b) / 3; c.lerp(new THREE.Color(g, g, g), 0.22) }; this.u.uTip.value.set(tip) }
}
export interface Look { /** porcelain glaze outside */ glaze: string; band: string; /** 0 coffee, 1 matcha */ green: number }

/** The counter in the morning: one renderer kept between visits. Units: the cup's mouth has radius 1. */
export class CupStage {
  r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); s = new THREE.Scene(); cam = new THREE.PerspectiveCamera(24, 1, 0.1, 60); sim: CupSim
  cup = new THREE.Group(); jug = new THREE.Group(); paws = [new Paw(true), new Paw(false)]; private surf: THREE.Mesh; private stream: THREE.Mesh; private rim = new Float32Array(97); private yc = 0
  /** 0..1 how full; the cup starts with the coffee in it */ level = 0.26; tilt = 0; /** how much milk is already mixed in under the crema */ mixed = 0
  u = { tDye: { value: null as THREE.Texture | null }, uMix: { value: 0 }, uGreen: { value: 0 }, uT: { value: 0 }, uLand: { value: new THREE.Vector4() } }
  private glaze: THREE.MeshPhysicalMaterial; private inside: THREE.MeshPhysicalMaterial; private lift = 1; private show = 0; private at = V(0.5, 0, 0.6); t = 0; private pos: THREE.BufferAttribute
  constructor(n = 1024) {
    const r = this.r; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.domElement.className = 'cf-canvas'
    this.sim = new CupSim(r, n); const env = room(r); this.s.environment = env; this.s.environmentIntensity = 0.95; this.s.add(new THREE.HemisphereLight('#fff3e2', '#6b4a33', 0.55)); this.s.background = new THREE.Color('#1c120c')
    const key = new THREE.DirectionalLight('#fff0d8', 2.0); key.position.set(-4.4, 6.2, -3.4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 16 }); this.s.add(key)
    // counter: oiled walnut
    const wood = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, envMapIntensity: 0.7 }); wood.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position.xy;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vW; float wd; ${NOISE}`).replace('#include <map_fragment>', `
      { vec2 p=vW; float b=floor(p.y/2.3+.18); p.x+=b*7.3; float gap=smoothstep(.012,.03,abs(fract(p.y/2.3+.18)-.5)*-2.3+1.15); float w=f1(vec2(p.x*.22,p.y*.9)+b*9.); float ring=sin((p.y*4.6+w*8.+b*2.)*6.2831853)*.5+.5; float fib=f1(vec2(p.x*2.2,p.y*120.)),pore=smoothstep(.70,.86,n1(vec2(p.x*9.,p.y*190.)+b)); wd=fib; vec3 c=mix(vec3(.115,.058,.032),vec3(.215,.118,.066),ring*.55+fib*.45); c*=.80+.5*f1(p*.5+b*4.); c*=1.-.3*pore; diffuseColor.rgb=c*mix(.25,1.,gap); }`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness-.12+wd*.35;') }
    const top = new THREE.Mesh(new THREE.PlaneGeometry(26, 18).rotateX(-Math.PI / 2), wood); (top.geometry.attributes.position as THREE.BufferAttribute); { const g = new THREE.PlaneGeometry(26, 18); top.geometry = g; top.rotation.x = -Math.PI / 2 } top.receiveShadow = true; top.position.y = -0.62; this.s.add(top)
    // the cup
    this.glaze = new THREE.MeshPhysicalMaterial({ color: '#f4f0e8', roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.08, side: THREE.DoubleSide }); this.inside = this.glaze.clone()
    const prof: THREE.Vector2[] = [], P = (x: number, y: number) => prof.push(new THREE.Vector2(x, y)), th = (y: number) => 0.075 + 0.05 * Math.pow(1 - Math.min(1, y / H), 2)
    for (let i = 0; i <= 26; i++) { const y = H * Math.pow(i / 26, 1.6); P(Math.max(0.0001, inner(y)), y) } for (let i = 1; i < 8; i++) { const a = i / 8 * Math.PI; P(1 + 0.0375 - Math.cos(a) * 0.0375, H + Math.sin(a) * 0.036) }
    for (let i = 26; i >= 3; i--) { const y = H * Math.pow(i / 26, 1.6); P(inner(y) + th(y), y) } P(0.56, -0.05); P(0.55, -0.14); P(0.52, -0.155); P(0.48, -0.14); P(0.46, -0.08); P(0.0001, -0.07)
    const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 128), this.glaze); body.castShadow = body.receiveShadow = true; this.cup.add(body)
    const hp = new THREE.CatmullRomCurve3([V(-1.02, 0.97, 0), V(-1.2, 1.03, 0), V(-1.44, 0.93, 0), V(-1.47, 0.68, 0), V(-1.3, 0.44, 0), V(-1.04, 0.35, 0), V(-0.9, 0.36, 0)]), hg = new THREE.TubeGeometry(hp, 48, 0.095, 16), q = hg.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) * 1.45); hg.computeVertexNormals(); const handle = new THREE.Mesh(hg, this.glaze); handle.castShadow = handle.receiveShadow = true; handle.rotation.y = -1.05; this.cup.add(handle)
    // what is in it
    const sg = new THREE.BufferGeometry(), A = 96, R = 14, uv = new Float32Array((A + 1) * (R + 1) * 2), idx: number[] = []; for (let i = 0; i <= R; i++) for (let j = 0; j <= A; j++) { const k = i * (A + 1) + j, a = j / A * TAU, s = Math.pow(i / R, 0.8); uv[k * 2] = Math.cos(a) * s; uv[k * 2 + 1] = -Math.sin(a) * s; if (i < R && j < A) idx.push(k, k + 1, k + A + 1, k + 1, k + A + 2, k + A + 1) }
    this.pos = new THREE.BufferAttribute(new Float32Array((A + 1) * (R + 1) * 3), 3); const nn = new Float32Array((A + 1) * (R + 1) * 3); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; sg.setAttribute('position', this.pos); sg.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); sg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); sg.setIndex(idx)
    const sm = new THREE.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.16, side: THREE.DoubleSide }); sm.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, this.u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=uv;')
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vS; uniform sampler2D tDye; uniform float uMix,uGreen,uT; uniform vec4 uLand; float bub,milky; ${NOISE}
        vec4 dy(vec2 p){ return texture2D(tDye,p/1.04*.5+.5); }
        /* a scatter of tiny bubbles: x = lens height, y = dark ring */ vec2 bubbles(vec2 p,float s,float dens){ vec2 g=p*s,i=floor(g),f=fract(g)-.5; float h=h1(i),r=.10+.28*h1(i+5.); if(h>dens) return vec2(0.); vec2 o=(vec2(h1(i+9.),h1(i+13.))-.5)*.4; float d=length(f-o)/r; return vec2(sqrt(max(0.,1.-d*d))*r,smoothstep(.55,.95,d)*smoothstep(1.25,1.,d)); }`)
        .replace('#include <map_fragment>', `vec4 d=dy(vS); float e=length(vS); milky=smoothstep(.12,.88,d.r); float thin=d.r*(1.-d.r)*4.;
          vec3 dark=mix(vec3(.150,.050,.014),vec3(.100,.135,.018),uGreen),lite=mix(vec3(.340,.135,.040),vec3(.215,.275,.040),uGreen),tanA=mix(vec3(.375,.195,.078),vec3(.300,.385,.085),uGreen),tanB=mix(vec3(.560,.355,.170),vec3(.450,.540,.170),uGreen);
          vec3 crema=mix(mix(lite,dark,smoothstep(.25,.85,d.g)),mix(tanB,tanA,smoothstep(.2,.85,d.g)),uMix); crema*=1.+(f1(vS*85.)-.5)*.13;
          vec3 milk=mix(vec3(.905,.835,.700),vec3(.935,.890,.790),smoothstep(.75,1.,d.r)); vec3 halo=mix(crema,milk,.42)*vec3(1.03,1.,.88); vec3 col=mix(crema,milk,milky); col=mix(col,halo,thin*.35);
          vec2 b1=bubbles(vS,46.,.10*(1.-milky*.85)+d.b*.5*milky),b2=bubbles(vS+3.,21.,.018+d.b*.22*milky); bub=b1.x/46.+b2.x/21.; col*=1.-(b1.y*.22+b2.y*.30)*(1.-.6*milky);
          col=mix(col,crema*.62,smoothstep(.955,1.,e)*.55*(1.-milky*.6)); diffuseColor.rgb=col;`)
        .replace('#include <normal_fragment_maps>', `{ const float h=.004; vec2 g=vec2(dy(vS+vec2(h,0.)).r-dy(vS-vec2(h,0.)).r,dy(vS+vec2(0.,h)).r-dy(vS-vec2(0.,h)).r)/(2.*h)*.0052; vec2 w=vec2(f1(vS*7.+uT*.05),f1(vS*7.+20.-uT*.04))-.5; g+=w*.030; g+=vec2(dFdx(bub),dFdy(bub))*0.;
          vec2 dl=vS-uLand.xy; float dd=length(dl); g+=dl/max(dd,1e-3)*sin(dd*46.-uT*17.)*exp(-dd*9.)*.10*uLand.z; float e=length(vS); g+=vS/max(e,1e-3)*smoothstep(.93,1.,e)*.5; vec3 nw=normalize(vec3(-g.x,1.,g.y)); normal=normalize((viewMatrix*vec4(nw,0.)).xyz); }`)
        .replace('#include <clearcoat_normal_fragment_begin>', '#ifdef USE_CLEARCOAT\nvec3 clearcoatNormal=normal;\n#endif')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.5,milky);') }
    this.surf = new THREE.Mesh(sg, sm); this.surf.receiveShadow = true; this.surf.frustumCulled = false; this.s.add(this.surf, this.cup)
    // steel jug: origin at the tip of the spout, which points to -z
    const jp: THREE.Vector2[] = [[0.0001, 0], [0.74, 0], [0.8, 0.04], [0.83, 0.12], [0.82, 0.5], [0.76, 0.95], [0.66, 1.4], [0.62, 1.7], [0.64, 1.86], [0.655, 1.875], [0.645, 1.88], [0.615, 1.86], [0.59, 1.7], [0.63, 1.4], [0.73, 0.95], [0.79, 0.5], [0.79, 0.1], [0.0001, 0.06]].map(a => new THREE.Vector2(a[0], a[1])), smooth = new THREE.SplineCurve(jp).getPoints(90).map(v => new THREE.Vector2(Math.max(0.0001, v.x), v.y)), jg = new THREE.LatheGeometry(smooth, 96), jq = jg.attributes.position
    for (let i = 0; i < jq.count; i++) { const x = jq.getX(i), y = jq.getY(i), z = jq.getZ(i), a = Math.atan2(x, -z), k = S(y, 1.05, 1.88), b = Math.exp(-((a / 0.27) ** 2)), pinch = Math.exp(-(((Math.abs(a) - 0.62) / 0.3) ** 2)), rr = Math.hypot(x, z), f = 1 + k * (b * 0.62 - pinch * 0.04); if (rr > 0.01) jq.setXYZ(i, x * f, y + k * k * b * 0.09, z * f) } jg.computeVertexNormals()
    const steel = new THREE.MeshPhysicalMaterial({ color: '#d5d3cf', metalness: 1, roughness: 0.2, envMapIntensity: 1.5, side: THREE.DoubleSide, anisotropy: 0.5, anisotropyRotation: Math.PI / 2 }), inn = new THREE.Group(); const shell = new THREE.Mesh(jg, steel); shell.castShadow = true; inn.add(shell)
    const jh = new THREE.CatmullRomCurve3([V(0, 1.62, 0.6), V(0, 1.72, 0.86), V(0, 1.62, 1.12), V(0, 1.2, 1.2), V(0, 0.72, 1.12), V(0, 0.42, 0.95), V(0, 0.4, 0.8)]), jhg = new THREE.TubeGeometry(jh, 60, 0.05, 28), jhq = jhg.attributes.position; for (let i = 0; i < jhq.count; i++) jhq.setX(i, jhq.getX(i) * 2); jhg.computeVertexNormals(); const jhm = new THREE.Mesh(jhg, steel); jhm.castShadow = true; inn.add(jhm)
    inn.position.set(0, -1.955, 1.05); this.jug.add(inn); this.s.add(this.jug)
    const [pr, pl] = this.paws; pr.group.scale.setScalar(0.92); this.s.add(pr.group); pl.group.scale.setScalar(0.92); this.s.add(pl.group)
    const mm = new THREE.MeshPhysicalMaterial({ color: '#f3ead8', roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.15 }); this.stream = new THREE.Mesh(new THREE.BufferGeometry(), mm); this.stream.castShadow = true; this.stream.frustumCulled = false; { const g = this.stream.geometry, N = 26, M = 14, ix: number[] = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * (M + 1) * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((N + 1) * (M + 1) * 3), 3)); for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const k = i * (M + 1) + j; ix.push(k, k + M + 1, k + 1, k + 1, k + M + 1, k + M + 2) } g.setIndex(ix) } this.s.add(this.stream)
    this.sim.reset(1); this.settle()
  }
  look(l: Partial<Look> & { fur?: string; tip?: string }) { if (l.glaze) this.glaze.color.set(l.glaze); if (l.green !== undefined) this.u.uGreen.value = l.green; if (l.fur) for (const p of this.paws) p.coat(l.fur, l.tip ?? l.fur) }
  begin(seed: number, dark: number) { this.sim.reset(seed, dark); this.level = 0.26; this.mixed = 0; this.settle() }
  /** Lay the liquid flat inside the leaning cup. */
  private settle() {
    const e = this.level; this.tilt = 0.42 * (1 - S(e, 0.35, 0.99)); const c = Math.cos(this.tilt), s = Math.sin(this.tilt), piv = 0.55; this.cup.rotation.x = this.tilt; this.cup.position.set(0, piv - piv * c, -piv * s)
    this.yc = Math.min(H * (0.30 + 0.645 * e), piv + (H - piv) * c - s - 0.05); const A = 96, R = 14, p = this.pos
    for (let j = 0; j <= A; j++) { const a = j / A * TAU, x = Math.cos(a), z = Math.sin(a); let lo = 0, hi = 1.5; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2, Y = this.yc - piv, Z = z * m, cy = Y * c + Z * s + piv, cz = -Y * s + Z * c; if (cy < H && Math.hypot(x * m, cz) < inner(cy)) lo = m; else hi = m } this.rim[j] = lo; for (let i = 0; i <= R; i++) { const k = Math.pow(i / R, 0.8); p.setXYZ(i * (A + 1) + j, x * lo * k * 1.004, this.yc + (i === R ? 0.012 : 0), z * lo * k * 1.004) } } p.needsUpdate = true
  }
  private reach(x: number, z: number) { const a = ((Math.atan2(z, x) / TAU) % 1 + 1) % 1 * 96, i = Math.floor(a); return L(this.rim[i], this.rim[i + 1], a - i) }
  /** Pointer (-1..1 across the canvas) to a place on the surface. */
  aim(nx: number, ny: number, out: THREE.Vector2) { const v = V(nx, ny, 0.5).unproject(this.cam).sub(this.cam.position), t = (this.yc - this.cam.position.y) / v.y, x = this.cam.position.x + v.x * t, z = this.cam.position.z + v.z * t, r = Math.hypot(x, z), k = this.reach(x, z), q = Math.min(0.93, r / k); return out.set(r ? x / r * q : 0, r ? -z / r * q : 0) }
  /** Moves the world on by dt with the hand here. `rest` = the jug is put aside. */
  step(dt: number, p: Pour | null, milk: Milk, hold: { x: number; y: number; rest?: boolean } | null) {
    this.t += dt; const pouring = !!p && p.flow > 0.01, h = pouring ? 1 - p!.float : hold?.rest ? 1.2 : 0.75
    const k = this.reach(p?.x ?? hold?.x ?? 0.4, -(p?.y ?? hold?.y ?? -0.6)), tx = (p?.x ?? hold?.x ?? 0.5) * k, tz = -(p?.y ?? hold?.y ?? -0.6) * k, f = 1 - Math.exp(-dt * (pouring ? 40 : 12)); this.at.x += (tx - this.at.x) * f; this.at.z += (tz - this.at.z) * f; this.lift += (h - this.lift) * (1 - Math.exp(-dt * 9)); this.show += ((pouring ? 0.35 + 0.65 * p!.flow : 0) - this.show) * (1 - Math.exp(-dt * 16))
    const steps = Math.max(1, Math.round(dt * 60)); const o = p && { ...p }; for (let i = 0; i < steps; i++) { if (p && o) { const back = dt * (1 - (i + 1) / steps); o.x = p.x - p.vx * back; o.y = p.y - p.vy * back } this.sim.step(dt / steps, o, milk) } this.settle()
    const l = this.u.uLand.value; l.set(p?.x ?? l.x, p?.y ?? l.y, this.show * (0.35 + 0.65 * Math.min(1, this.lift)), 0); this.u.uMix.value = S(this.mixed, 0, 1); this.u.uT.value = this.t
  }
  pose() {
    const y = this.yc + 0.10 + this.lift * 0.62, back = 0.13 + this.lift * 0.10, yaw = 0.8; this.jug.position.set(this.at.x + Math.sin(yaw) * back, y, this.at.z + Math.cos(yaw) * back); const pour = 1.02 + 0.16 * this.show + (1 - this.level) * 0.1 - (this.show < 0.05 ? 0.22 : 0); this.jug.rotation.set(0, 0, 0); this.jug.rotation.order = 'YXZ'; this.jug.rotation.y = yaw; this.jug.rotation.x = -pour; this.jug.updateMatrixWorld(true)
    const g = this.jug.localToWorld(V(1.12, -1.15, 1.1)), pr = this.paws[0].group; pr.position.copy(g); pr.rotation.set(0.1, yaw + 0.75, 1.15); const pl = this.paws[1].group; pl.position.set(-1.02, 0.12, 0.72); pl.rotation.set(0.05, -0.62, -0.75)
    // the milk: gathers in the spout, falls, thins as it falls
    const o = V(0, -0.02, 0.05), a = this.jug.localToWorld(V(0, -0.17, 0.82)), b = this.jug.localToWorld(o.clone()), e = V(this.at.x, this.yc - 0.02, this.at.z), m = V(L(b.x, e.x, 0.75), L(b.y, e.y, 0.35), L(b.z, e.z, 0.75)), c = new THREE.CatmullRomCurve3([a, b, m, e], false, 'centripetal'), N = 26, M = 14, P = this.stream.geometry.attributes.position, Q = this.stream.geometry.attributes.normal, w = this.show, side = V(Math.cos(yaw), 0, -Math.sin(yaw)), T = V(0, 0, 0), C = V(0, 0, 0), U = V(0, 0, 0)
    for (let i = 0; i <= N; i++) { const t = i / N; c.getPoint(t, C); c.getTangent(t, T); U.crossVectors(side, T).normalize(); const r0 = L(0.36, 0.062, S(t, 0, 0.5)) * (1 - 0.25 * this.lift * t) + 0.05 * S(t, 0.9, 1) * (1 - this.lift), rx = r0 * w, ry = r0 * w * L(0.22, 1, S(t, 0.15, 0.55)); for (let j = 0; j <= M; j++) { const q = j / M * TAU, cx = Math.cos(q), sy = Math.sin(q), k = i * (M + 1) + j; P.setXYZ(k, C.x + side.x * cx * rx + U.x * sy * ry, C.y + side.y * cx * rx + U.y * sy * ry, C.z + side.z * cx * rx + U.z * sy * ry); Q.setXYZ(k, side.x * cx + U.x * sy, side.y * cx + U.y * sy, side.z * cx + U.z * sy) } } P.needsUpdate = Q.needsUpdate = true; this.stream.visible = w > 0.03
  }
  /** The pattern as a picture from straight above: for the cup in somebody's hand, and for the wall. */
  snapshot(size: number) {
    const c = document.createElement('canvas'); c.width = c.height = size; const keep = [this.jug.visible, this.stream.visible, ...this.paws.map(p => p.group.visible)]; this.jug.visible = this.stream.visible = this.paws[0].group.visible = this.paws[1].group.visible = false
    const o = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20); o.position.set(0, 10, 0); o.up.set(0, 0, -1); o.lookAt(0, 0, 0); this.u.tDye.value = this.sim.texture; const w = new THREE.Vector2(), pr = this.r.getPixelRatio(); this.r.getSize(w); this.r.setPixelRatio(1); this.r.setSize(size, size, false); this.r.setRenderTarget(null); this.r.render(this.s, o); c.getContext('2d')!.drawImage(this.r.domElement, 0, 0); this.r.setPixelRatio(pr); this.r.setSize(w.x, w.y, false)
    this.jug.visible = keep[0]; this.stream.visible = keep[1]; this.paws[0].group.visible = keep[2]; this.paws[1].group.visible = keep[3]; return c.toDataURL('image/jpeg', 0.86)
  }
  view = { x: 0, y: 7.2, z: 3.7, tx: 0, ty: 0.6, tz: 0.16 }
  draw(w: number, h: number) {
    const pr = Math.min(devicePixelRatio, 2), c = this.r.domElement; if (c.width !== Math.floor(w * pr) || c.height !== Math.floor(h * pr)) { this.r.setPixelRatio(pr); this.r.setSize(w, h, false) } const v = this.view, a = w / h; this.cam.aspect = a; this.cam.fov = a < 1 ? 24 / Math.max(0.5, a) : 24; this.cam.updateProjectionMatrix(); this.cam.position.set(v.x, v.y, v.z); this.cam.lookAt(v.tx, v.ty, v.tz); this.cam.updateMatrixWorld()
    this.pose(); this.u.tDye.value = this.sim.texture; this.r.setRenderTarget(null); this.r.render(this.s, this.cam)
  }
}
