import * as THREE from 'three'
/** What every station shares: the kitchen's light, the counter, the porcelain, the player's paws. Units: the big cup's mouth has radius 1. */
export const TAU = Math.PI * 2, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), S = THREE.MathUtils.smoothstep, L = THREE.MathUtils.lerp
/** The cup's inside: height 0..H to radius. The mouth is 1 across the half. */
export const H = 1.2, inner = (y: number) => y <= 0 ? 0 : y >= H ? 1 : Math.pow(1 - Math.pow(1 - y / H, 2.5), 0.56)
const RAW = /* glsl */`float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }`
/** Noise by sums, for the few materials that are also seen in the valley. */
export const NOISE_SUMS = /* glsl */`${RAW}
float n1(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float f1(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n1(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s; }`
/** The same two noises out of one picture: a look instead of sixteen sums, and it does not shimmer far away. `indoors` hands the picture to every material. h1 is one random number to a whole-numbered place. */
export const NOISE = /* glsl */`uniform highp sampler2D tNoi; ${RAW}
float n1(vec2 p){ return texture2D(tNoi,p*.03125).g; } float f1(vec2 p){ return texture2D(tNoi,p*.03125).r; }`
const noi: { value: THREE.DataTexture | null } = { value: null }
/** 32 units square, and it meets itself at the edges. */
export function noise() {
  if (noi.value) return noi; const N = 1024, U = 32, d = new Uint8Array(N * N * 4), sum = new Float32Array(N * N); let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  for (let o = 0; o < 4; o++) { const c = U << o, step = N / c, amp = 0.5 / (1 << o), g = new Float32Array(c * c).map(rnd), k = Float32Array.from({ length: step }, (_, i) => { const f = i / step; return f * f * (3 - 2 * f) }); for (let y = 0; y < N; y++) { const j = Math.floor(y / step), v = k[y % step], a = j * c, b = (j + 1) % c * c; for (let i = 0; i < c; i++) { const n = (i + 1) % c, l = g[a + i] + (g[b + i] - g[a + i]) * v, r = g[a + n] + (g[b + n] - g[a + n]) * v, q = y * N + i * step; for (let x = 0; x < step; x++) { const h = l + (r - l) * k[x]; sum[q + x] += amp * h; if (!o) d[(q + x) * 4 + 1] = h * 255 } } } }
  for (let i = 0; i < sum.length; i++) d[i * 4] = sum[i] * 255
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; noi.value = t; return noi
}

/** A kitchen in the morning, as the porcelain and steel see it: one tall window, warm plaster, a dark counter. */
const rooms = new WeakMap<THREE.WebGLRenderer, { gen: THREE.PMREMGenerator; map: Map<string, THREE.Texture> }>()
export function room(r: THREE.WebGLRenderer, hard = false, /** which way the window shines back out of a liquid */ glint?: THREE.Vector3) {
  let kept = rooms.get(r); if (!kept) rooms.set(r, kept = { gen: new THREE.PMREMGenerator(r), map: new Map() }); const key = `${hard}${glint?.toArray() ?? ''}`, had = kept.map.get(key); if (had) return had
  const s = new THREE.Scene(), add = (w: number, h: number, c: string, k: number, p: THREE.Vector3) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.copy(p); m.up.set(0, 1, Math.abs(p.y) > 6 ? 1 : 0); m.lookAt(0, 0, 0); s.add(m) }
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 d; void main(){ float y=normalize(d).y; vec3 c=mix(vec3(.30,.25,.20),vec3(.62,.56,.48),smoothstep(-.1,.9,y)); c=mix(c,mix(vec3(.34,.21,.13),vec3(.13,.075,.045),smoothstep(-.15,-.95,y))*(.8+.35*sin(atan(d.x,d.z)*3.+1.)),smoothstep(.02,-.10,y)); gl_FragColor=vec4(c,1.); }' })))
  for (const x of [-1, 1]) for (const y of [0, 1]) add(2.5, 2.7, '#e8f1ff', 16, V(-7 + x * 1.35, 5 + y * 2.9, -6.5 - x * 1.4)); add(6, 5, '#ffe6c8', 2.2, V(7, 4, 5)); add(5, 4, '#fff1dd', 1.8, V(-5, 3, 8)); add(10, 0.7, '#3b2618', 0.5, V(0, 2.2, -11))
  if (glint) for (const x of [-1, 1]) for (const y of [-1, 1]) { const g = glint.clone().normalize().multiplyScalar(11), sx = V(0, 0, 0).crossVectors(g, V(0, 0, 1)).normalize(), sy = V(0, 0, 0).crossVectors(sx, g).normalize(); add(0.62, 0.86, '#f1f5ff', 10, g.addScaledVector(sx, x * 0.36).addScaledVector(sy, y * 0.5)) }
  // what steel wants to see: near-black beside near-white, all the way round
  if (hard) for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + 0.3, d = i % 2 ? 9 : 10; add(1.1 + (i * 7 % 4) * 0.7, i % 2 ? 9 : 7, i % 2 ? '#0c0806' : i % 4 ? '#fff2e0' : '#cfdcea', i % 2 ? 1 : 1.5, V(Math.cos(a) * d, i % 3 - 0.5, Math.sin(a) * d)) }
  if (hard) for (let i = 0; i < 7; i++) add(2.2 - (i % 3) * 0.6, 24, i % 2 ? '#e9dcc6' : '#4a3020', i % 2 ? 0.62 : 0.8, V((i - 3) * 2.3, -7, 0.01 * i))
  const t = kept.gen.fromScene(s, hard ? 0.004 : 0.012).texture; kept.map.set(key, t); s.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose() } }); return t
}
const SHELLS = 9, skins: Record<string, THREE.BufferGeometry> = {}
/** The form of a paw and forearm. Rings along a line that stays inside it, each point marched outwards to the skin; closed at the paw, open at the elbow (out of the picture). */
function skinOf(right: boolean, grip: boolean, long: number) {
  const o = right ? -1 : 1, side = -o, balls = grip ? [[0, 0.02, -0.08, 0.41, 0.3, 0.42], ...[-0.31, 0, 0.31].flatMap((c, i) => [[c, 0.07, -0.43, 0.150, 0.18, 0.22], [c * 1.05, -0.07 - (i === 1 ? 0 : 0.03), -0.63 - (i === 1 ? 0.06 : 0), 0.158, 0.2, 0.16], [c * 1.02, -0.28, -0.52, 0.145, 0.15, 0.15]]), [o * 0.40, -0.16, -0.30, 0.13, 0.14, 0.2]] : [[0, 0.02, -0.08, 0.41, 0.3, 0.42], [-0.27, 0.03, -0.44, 0.15, 0.17, 0.2], [-0.3, -0.13, -0.60, 0.135, 0.17, 0.15], [0, 0.06, -0.52, 0.16, 0.18, 0.21], [0, -0.11, -0.70, 0.145, 0.18, 0.155], [0.27, 0.03, -0.44, 0.15, 0.17, 0.2], [0.3, -0.13, -0.60, 0.135, 0.17, 0.15], [o * 0.42, -0.06, -0.16, 0.14, 0.14, 0.24]]
  const key = `${right}${grip}${long}`, had = skins[key]; if (had) return had
  const sd = (x: number, y: number, z: number) => { const t = Math.min(1, Math.max(0, (z - 0.05) / 2.2)), ax = x - side * 0.28 * t * t, ay = y - t * 0.06, az = Math.min(0, z - 0.05); let d = Math.sqrt(ax * ax + ay * ay + az * az) - 0.3 - 0.12 * t; for (const b of balls) { const p = (x - b[0]) / b[3], q = (y - b[1]) / b[4], r = (z - b[2]) / b[5], e = (Math.sqrt(p * p + q * q + r * r) - 1) * Math.min(b[3], b[4], b[5]), h = Math.max(0.022 - Math.abs(d - e), 0) / 0.022; d = Math.min(d, e) - h * h * 0.0055 } return d }
  const N = 64, M = 42, g = new THREE.BufferGeometry(), P = new Float32Array((N + 1) * (M + 1) * 3), ix: number[] = []
  for (let i = 0; i <= N; i++) { const k = i / N, a = Math.min(1, k * 1.3) * Math.PI / 2, tip = k * 1.3 < 1, z0 = tip ? -0.12 : /* bare to the elbow, which is out of the picture */ (4.7 + long) * ((k * 1.3 - 1) / 0.3) ** 1.6 - 0.12, u = Math.min(1, Math.max(0, (z0 - 0.05) / 2.2)), cx = side * 0.28 * u * u, cy = u * 0.06; for (let j = 0; j <= M; j++) { const q = j / M * TAU, s = tip ? Math.sin(a) : 1, dx = Math.cos(q) * s, dy = Math.sin(q) * s, dz = tip ? -Math.cos(a) : 0; let t = 0.02; for (let n = 0; n < 60; n++) { const e = sd(cx + dx * t, cy + dy * t, z0 + dz * t); if (e > -0.0004) break; t += Math.max(0.002, -e * 0.6) } P.set([cx + dx * t, cy + dy * t, z0 + dz * t], (i * (M + 1) + j) * 3); if (i < N && j < M) { const v = i * (M + 1) + j; ix.push(v, v + 1, v + M + 1, v + 1, v + M + 2, v + M + 1) } } }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); const n = g.attributes.normal
  { /* how deep in a fold: the skin's distance to a larger ball */ const ao = new Float32Array(P.length / 3); for (let i = 0; i < ao.length; i++) { let o = 0; for (const [r, w] of [[0.05, 0.4], [0.11, 0.6]]) o += w * Math.min(1, Math.max(0, sd(P[i * 3] + n.getX(i) * r, P[i * 3 + 1] + n.getY(i) * r, P[i * 3 + 2] + n.getZ(i) * r) / r)); ao[i] = o } g.setAttribute('fold', new THREE.BufferAttribute(ao, 1)) }
  for (let i = 0; i <= N; i++) { const A = i * (M + 1), B = A + M, v = V(n.getX(A) + n.getX(B), n.getY(A) + n.getY(B), n.getZ(A) + n.getZ(B)).normalize(); n.setXYZ(A, v.x, v.y, v.z); n.setXYZ(B, v.x, v.y, v.z) } for (let j = 0; j <= M; j++) n.setXYZ(j, 0, 0, -1)
  return skins[key] = g
}
/** A furred arm and paw: shells of cut strands over a smooth form, in the player's own coat. Points along -z from the wrist. */
export class Paw {
  group = new THREE.Group(); private u = { uFur: { value: new THREE.Color('#b5602f') }, uTip: { value: new THREE.Color('#e9b98c') } }
  constructor(right: boolean, grip = false, long = 0) {
    const skin = skinOf(right, grip, long), /* fur has no shine, so the cheap light will do; what the room adds is told to it below */ m = new THREE.MeshLambertMaterial({ alphaToCoverage: true }), T = SHELLS - 1
    // all the shells are one mesh, drawn from the skin outwards; k is 0 at the skin, 1 at the tips
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, this.u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vN0; varying float vF,vK; attribute float fold;').replace('#include <begin_vertex>', `vK=float(gl_InstanceID)/${T}.; vF=fold; vO=position; vN0=normal; vec3 transformed=position+normal*vK*.055+vec3(0.,-.02,-.055)*vK*vK;`)
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO,vN0; varying float vF,vK; uniform vec3 uFur,uTip; ${NOISE}`).replace('#include <map_fragment>', `vec3 w=pow(abs(normalize(vN0)),vec3(5.)); w/=w.x+w.y+w.z; vec2 a=w.x>.5?vO.zy:w.y>.5?vO.xz:vO.xy,a0=a; a+=(f1(a*7.)-.5)*.07*vK; a+=(vec2(f1(a*3.),f1(a*3.+9.))-.5)*.16; vec2 g=floor(a*60.);
          if(vK>.01){ float len=h1(g+17.)*.6+.3+.35*(f1(a*4.)-.4),wd=.66*(1.-vK/max(len,.01)); if(wd<.03) discard; float cd=length(fract(a*60.)-.5+(vec2(h1(g+3.),h1(g+8.))-.5)*.62),fw=min(fwidth(a.x+a.y)*60.*.5+.02,.16); diffuseColor.a=smoothstep(-fw,fw,wd-cd); if(diffuseColor.a<.3) discard; }
          diffuseColor.rgb=mix(uFur*.34,mix(uFur,uTip,.16+.74*f1(a0*5.)),.2+.8*vK); diffuseColor.rgb*=mix(.86,1.16,h1(g))*mix(vec3(.30,.24,.22),vec3(1.),smoothstep(.25,.95,vF));`).replace('#include <emissivemap_fragment>', 'vec3 up_=normalize((vec4(normal,0.)*viewMatrix).xyz); vec3 en_=(mix(vec3(.30,.20,.14),vec3(.72,.67,.62),up_.y*.5+.5)+vec3(.62,.66,.70)*pow(max(0.,dot(up_,vec3(-.62,.52,-.58))),1.5))*.95; totalEmissiveRadiance+=diffuseColor.rgb*en_*.46+en_*vec3(.030,.027,.024)*vF;') }; m.customProgramCacheKey = () => 'cafe-paw'
    const fur = new THREE.InstancedMesh(skin, m, SHELLS), I = new THREE.Matrix4(); for (let i = 0; i < SHELLS; i++) fur.setMatrixAt(i, I); fur.frustumCulled = false; fur.receiveShadow = true; this.group.add(fur)
    const dark = new THREE.Mesh(skin, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); dark.castShadow = true; this.group.add(dark)
  }
  coat(base: string, tip: string) { { const c = this.u.uFur.value.set(base), g = (c.r + c.g + c.b) / 3; c.lerp(new THREE.Color(g, g, g), 0.22) }; this.u.uTip.value.set(tip) }
}
/** Oiled walnut, darker where something stands within radius a, back to itself at b. */
export function woodMaterial(a: number, b: number) {
    const wood = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, envMapIntensity: 0.7 }); wood.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position.xy;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vW; float wd; ${NOISE}`).replace('#include <map_fragment>', `
      { vec2 p=vW,p0=vW; float b=floor(p.y/2.3+.18); p.x+=b*7.3; float gap=smoothstep(.012,.03,abs(fract(p.y/2.3+.18)-.5)*-2.3+1.15); float w=f1(vec2(p.x*.22,p.y*.9)+b*9.); float ring=sin((p.y*4.6+w*8.+b*2.)*6.2831853)*.5+.5; float fib=f1(vec2(p.x*2.2,p.y*120.)),pore=smoothstep(.70,.86,n1(vec2(p.x*9.,p.y*190.)+b)); wd=fib; vec3 c=mix(vec3(.115,.058,.032),vec3(.215,.118,.066),ring*.34+fib*.45+.12); c*=.86+.42*f1(p*.5+b*4.); c*=1.-.3*pore*smoothstep(.45,.7,f1(p*.8+b)); float ao=length(p0*vec2(1.,1.)); c*=mix(.30,1.,smoothstep(${a.toFixed(2)},${b.toFixed(2)},ao)); diffuseColor.rgb=c*mix(.25,1.,gap); }`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness-.12+wd*.35;') }; /* the two numbers are in the shader, so they are in its name too: without this every table wears the shadow of whichever was made first */ wood.customProgramCacheKey = () => `cafe-wood-${a}-${b}`
    return wood
}
/** The cup and its handle. */
export function cupMeshes(glaze: THREE.Material) {
    const prof: THREE.Vector2[] = [], P = (x: number, y: number) => prof.push(new THREE.Vector2(x, y)), th = (y: number) => 0.075 + 0.05 * Math.pow(1 - Math.min(1, y / H), 2)
    for (let i = 0; i <= 26; i++) { const y = H * Math.pow(i / 26, 1.6); P(Math.max(0.0001, inner(y)), y) } for (let i = 1; i < 8; i++) { const a = i / 8 * Math.PI; P(1 + 0.0375 - Math.cos(a) * 0.0375, H + Math.sin(a) * 0.036) }
    for (let i = 26; i >= 3; i--) { const y = H * Math.pow(i / 26, 1.6); P(inner(y) + th(y), y) } P(0.56, -0.05); P(0.55, -0.14); P(0.52, -0.155); P(0.48, -0.14); P(0.46, -0.08); P(0.0001, -0.07)
    const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), glaze); body.castShadow = body.receiveShadow = true;
    const hp = new THREE.CatmullRomCurve3([V(-1.02, 0.97, 0), V(-1.2, 1.03, 0), V(-1.44, 0.93, 0), V(-1.47, 0.68, 0), V(-1.3, 0.44, 0), V(-1.04, 0.35, 0), V(-0.9, 0.36, 0)]), hg = new THREE.TubeGeometry(hp, 32, 0.095, 12), q = hg.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) * 1.45); hg.computeVertexNormals(); const handle = new THREE.Mesh(hg, glaze); handle.castShadow = handle.receiveShadow = true; handle.rotation.y = -1.05;
    // two green lines from a brush: one on the lip, and a band under it that is not quite even
    const line = (pts: [number, number][], m: THREE.Material, w: number) => { const g = new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), 96), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), top = i % pts.length < pts.length / 2 ? -1 : 1; if (w) p.setY(i, p.getY(i) + top * w * (Math.sin(a * 3 + 1) + 0.6 * Math.sin(a * 7 + 2) + 0.4 * Math.sin(a * 17))) } g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o }
    const lip: [number, number][] = []; for (let i = 0; i <= 12; i++) { const a = (0.12 + 0.36 * i / 12) * Math.PI; lip.push([1 + 0.0375 - Math.cos(a) * 0.0395, H + Math.sin(a) * 0.0385]) }
    const band: [number, number][] = []; for (let i = 0; i <= 5; i++) { const y = H - 0.135 + 0.055 * i / 5; band.push([inner(y) + th(y) + 0.0025, y]) }
    const paint = (c: string) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.08, side: THREE.DoubleSide })
    return [body, handle, line(lip, paint('#4f8a7e'), 0.0012), line(band, paint('#4f8a7e'), 0.0035)]
}
/** The game lights every material with its weather, its hour and its street lamps. The counter has a kitchen's own light, so it is told that nothing is happening outside. */
const calm = { value: new Float32Array(128) } // floats, as atmos.ts has them: a new Vector4 is not zero, its w is 1
export function indoors(s: THREE.Scene) {
  const seen = new Set<THREE.Material>(); s.traverse(o => { const m = (o as THREE.Mesh).material; for (const q of Array.isArray(m) ? m : m ? [m] : []) seen.add(q) })
  for (const m of seen) { if ((m as THREE.ShaderMaterial).isShaderMaterial) continue; const f = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (sh, r) => { f.call(m, sh, r); sh.uniforms.uAtmos = calm; sh.uniforms.tNoi = noise() }; m.customProgramCacheKey = () => 'indoors|' + key }
}
/** A steel milk jug standing on its base: 1.88 tall, spout towards -z, handle towards +z. The lip is one clean fold that begins half way up the body. */
export function jugMeshes(steel: THREE.Material) {
  const prof = [[0.0001, 0], [0.74, 0], [0.8, 0.04], [0.83, 0.12], [0.82, 0.5], [0.76, 0.95], [0.66, 1.4], [0.62, 1.7], [0.635, 1.82], [0.662, 1.85], [0.672, 1.878], [0.655, 1.902], [0.628, 1.898], [0.612, 1.872], [0.592, 1.7], [0.63, 1.4], [0.73, 0.95], [0.79, 0.5], [0.79, 0.1], [0.0001, 0.06]].map(a => new THREE.Vector2(a[0], a[1])), g = new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(64).map(v => new THREE.Vector2(Math.max(0.0001, v.x), v.y)), 96, Math.PI / 2), q = g.attributes.position
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), rr = Math.hypot(x, z); if (rr < 0.01) continue; const a = Math.atan2(x, -z), k = S(y, 0.8, 1.88), n = 0.62 - 0.36 * k, b = 1 / (1 + (a / n) ** 2) ** 2, f = 1 + k * k * b * 0.55 - k * 0.035 * Math.exp(-(((Math.abs(a) - 1) / 0.4) ** 2)); q.setXYZ(i, x * f * (1 - 0.12 * k * b), y + k * k * k * b * 0.12, z * f) }
  g.computeVertexNormals(); { const n = g.attributes.normal, R = 64 + 1; for (let j = 0; j < R; j++) { const a = j, b = 96 * R + j; if (b >= n.count) break; const v = V(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z) } }
  const shell = new THREE.Mesh(g, steel), c = new THREE.CatmullRomCurve3([V(0, 1.56, 0.60), V(0, 1.60, 0.78), V(0, 1.57, 1.02), V(0, 1.40, 1.20), V(0, 1.05, 1.24), V(0, 0.72, 1.12), V(0, 0.52, 0.94), V(0, 0.46, 0.78)]), h = new THREE.TubeGeometry(c, 40, 0.05, 14), p = h.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * 2.1); h.computeVertexNormals(); const out: THREE.Mesh[] = [shell, new THREE.Mesh(h, steel)]
  // where the strap is brazed to the body
  for (const [y, z, t] of [[1.55, 0.635, 0.1], [0.46, 0.822, -0.02]]) { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), steel); o.scale.set(0.17, 0.15, 0.035); o.position.set(0, y, z); o.rotation.x = t; out.push(o) }
  for (const o of out) o.castShadow = o.receiveShadow = true; return out
}
/** Steel as it is: a clear mirror with a little breath on it. */
export const steelMaterial = (env: THREE.Texture, chrome = false) => { if (chrome) return new THREE.MeshPhysicalMaterial({ color: '#e6e5e2', metalness: 1, roughness: 0.05, envMap: env, envMapIntensity: 1.15, side: THREE.DoubleSide }); const m = new THREE.MeshPhysicalMaterial({ color: '#dcdad6', metalness: 1, roughness: 0.12, envMap: env, envMapIntensity: 1, side: THREE.DoubleSide }); m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; ${NOISE}`).replace('#include <map_fragment>', 'float br=f1(vec2(atan(vO.x,vO.z)*2.5,vO.y*70.)),sm=f1(vO.xy*2.3+vO.z*1.7); diffuseColor.rgb*=.93+.12*br;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness+.13*br*br+.10*smoothstep(.45,.75,sm);') }; m.customProgramCacheKey = () => 'cafe-steel'; return m }

/** The inside of the bread oven, seen from its door: a brick hearth, and coals raked to the back and the sides. `wide`, `deep`: the clear space in the middle. */
export function hearth(wide: number, deep: number) {
  const u = { uT: { value: 0 }, uOn: { value: 0 } }, m = new THREE.MeshStandardMaterial({ roughness: 1, transparent: true }); m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=position.xz;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vH; uniform float uT,uOn; float coal,glow; ${NOISE}
      vec3 cell(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.,id=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),o=vec2(h1(i+g),h1(i+g+31.))*.8+.1; float d=length(g+o-f); if(d<a){ b=a; a=d; id=h1(i+g+7.); } else if(d<b) b=d; } return vec3(a,b-a,id); }`)
      .replace('#include <map_fragment>', `vec2 q=vH*vec2(1.15,2.1); q.x+=mod(floor(q.y),2.)*.5; vec2 e=min(fract(q),1.-fract(q)); float mor=smoothstep(.02,.055,min(e.x/1.15*1.4,e.y/2.1*1.4)),bt=h1(floor(q)); vec3 c=mix(vec3(.05,.035,.03),mix(vec3(.24,.105,.055),vec3(.34,.19,.11),bt),mor)*(.7+.6*f1(vH*5.)); c*=mix(1.,.45,smoothstep(.45,.8,f1(vH*1.3+4.)));
        float edge=max((abs(vH.x)-${wide.toFixed(2)})*1.0,(-vH.y-${deep.toFixed(2)})*1.0)+(f1(vH*1.9)-.5)*.55; coal=smoothstep(-.02,.10,edge); vec3 k=cell(vH*3.1),k2=cell(vH*6.3+5.); float lump=smoothstep(.0,.16,k.y)*(.55+.45*smoothstep(0.,.2,k2.y)); vec3 ash=mix(vec3(.035,.028,.026),vec3(.30,.27,.25),smoothstep(.5,.85,f1(vH*7.+k.z*9.)));
        c=mix(c,ash*lump,coal); float pulse=.65+.35*sin(uT*(.7+k.z)+k.z*40.); glow=coal*((1.-smoothstep(.0,.22,k.y))*1.6+smoothstep(.45,.75,f1(vH*4.+vec2(uT*.05,k.z*8.)))*.8*(1.-.5*k.z))*pulse+(1.-coal)*exp(-max(0.,-edge)*2.4)*.10; float back=smoothstep(1.4,3.4,edge); /* the far wall, black with soot */ c=mix(c,vec3(.03,.02,.017),back); glow*=1.-back; diffuseColor.rgb=c; diffuseColor.a*=uOn;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=mix(vec3(1.,.16,.015),vec3(1.,.52,.12),clamp(glow-.5,0.,1.))*glow*1.25;') }
  const o = new THREE.Mesh(new THREE.PlaneGeometry(26, 44).rotateX(-Math.PI / 2), m); o.receiveShadow = true; o.visible = false
  return { o, set(on: number, t: number) { u.uOn.value = on; u.uT.value = t; o.visible = on > 0.02 } }
}
