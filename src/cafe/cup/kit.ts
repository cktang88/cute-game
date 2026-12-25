import * as THREE from 'three'
/** What every station shares: the kitchen's light, the counter, the porcelain, the player's paws. Units: the big cup's mouth has radius 1. */
export const TAU = Math.PI * 2, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), S = THREE.MathUtils.smoothstep, L = THREE.MathUtils.lerp
/** The cup's inside: height 0..H to radius. The mouth is 1 across the half. */
export const H = 1.2, inner = (y: number) => y <= 0 ? 0 : y >= H ? 1 : Math.pow(1 - Math.pow(1 - y / H, 2.5), 0.56)
export const NOISE = /* glsl */`float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float n1(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float f1(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n1(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s; }`

/** A kitchen in the morning, as the porcelain and steel see it: one tall window, warm plaster, a dark counter. */
export function room(r: THREE.WebGLRenderer, hard = false) {
  const s = new THREE.Scene(), add = (w: number, h: number, c: string, k: number, p: THREE.Vector3) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.copy(p); m.up.set(0, 1, Math.abs(p.y) > 6 ? 1 : 0); m.lookAt(0, 0, 0); s.add(m) }
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 d; void main(){ float y=normalize(d).y; vec3 c=mix(vec3(.30,.25,.20),vec3(.62,.56,.48),smoothstep(-.1,.9,y)); c=mix(c,mix(vec3(.34,.21,.13),vec3(.13,.075,.045),smoothstep(-.15,-.95,y))*(.8+.35*sin(atan(d.x,d.z)*3.+1.)),smoothstep(.02,-.10,y)); gl_FragColor=vec4(c,1.); }' })))
  for (const x of [-1, 1]) for (const y of [0, 1]) add(2.5, 2.7, '#e8f1ff', 16, V(-7 + x * 1.35, 5 + y * 2.9, -6.5 - x * 1.4)); add(6, 5, '#ffe6c8', 2.2, V(7, 4, 5)); add(5, 4, '#fff1dd', 1.8, V(-5, 3, 8)); add(10, 0.7, '#3b2618', 0.5, V(0, 2.2, -11))
  // what steel wants to see: near-black beside near-white, all the way round
  if (hard) for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + 0.3, d = i % 2 ? 9 : 10; add(1.1 + (i * 7 % 4) * 0.7, i % 2 ? 9 : 7, i % 2 ? '#0c0806' : i % 4 ? '#fff2e0' : '#cfdcea', i % 2 ? 1 : 1.5, V(Math.cos(a) * d, i % 3 - 0.5, Math.sin(a) * d)) }
  if (hard) for (let i = 0; i < 7; i++) add(2.2 - (i % 3) * 0.6, 24, i % 2 ? '#e9dcc6' : '#4a3020', i % 2 ? 0.62 : 0.8, V((i - 3) * 2.3, -7, 0.01 * i))
  const p = new THREE.PMREMGenerator(r), t = p.fromScene(s, hard ? 0.004 : 0.012).texture; p.dispose(); return t
}
/** A furred arm and paw: shells of cut strands over a smooth form, in the player's own coat. Points along -z from the wrist. */
export class Paw {
  group = new THREE.Group(); private u = { uFur: { value: new THREE.Color('#b5602f') }, uTip: { value: new THREE.Color('#e9b98c') } }
  constructor(right: boolean, grip = false) {
    const sd = (x: number, y: number, z: number) => {
      const el = (cx: number, cy: number, cz: number, a: number, b: number, c: number) => { const q = Math.hypot((x - cx) / a, (y - cy) / b, (z - cz) / c); return (q - 1) * Math.min(a, b, c) }
      const arm = () => { const t = Math.min(1, Math.max(0, (z - 0.05) / 2.2)), r = 0.3 + 0.12 * t; return Math.hypot(x - (right ? 0.28 : -0.28) * t * t, y - t * 0.06, Math.min(0, z - 0.05)) - r }
      let d = arm(); const o = right ? -1 : 1; for (const e of grip ? [el(0, 0.02, -0.08, 0.41, 0.3, 0.42), ...[-0.31, 0, 0.31].flatMap((c, i) => [el(c, 0.07, -0.43, 0.150, 0.18, 0.22), el(c * 1.05, -0.07 - (i === 1 ? 0 : 0.03), -0.63 - (i === 1 ? 0.06 : 0), 0.158, 0.2, 0.16), el(c * 1.02, -0.28, -0.52, 0.145, 0.15, 0.15)]), el(o * 0.40, -0.16, -0.30, 0.13, 0.14, 0.2)] : [el(0, 0.02, -0.08, 0.41, 0.3, 0.42), el(-0.27, 0.03, -0.44, 0.15, 0.17, 0.2), el(-0.3, -0.13, -0.60, 0.135, 0.17, 0.15), el(0, 0.06, -0.52, 0.16, 0.18, 0.21), el(0, -0.11, -0.70, 0.145, 0.18, 0.155), el(0.27, 0.03, -0.44, 0.15, 0.17, 0.2), el(0.3, -0.13, -0.60, 0.135, 0.17, 0.15), el(o * 0.42, -0.06, -0.16, 0.14, 0.14, 0.24)]) { const h = Math.max(0.022 - Math.abs(d - e), 0) / 0.022; d = Math.min(d, e) - h * h * 0.0055 } return d }
    // rings along a line that stays inside the form, each point marched outwards to its skin; closed at the paw, open at the elbow (out of the picture)
    const N = 84, M = 72, sp = new THREE.BufferGeometry(), P = new Float32Array((N + 1) * (M + 1) * 3), ix: number[] = []
    for (let i = 0; i <= N; i++) { const k = i / N, a = Math.min(1, k * 1.5) * Math.PI / 2, tip = k * 1.5 < 1, z0 = tip ? -0.12 : 4.6 * (k - 1 / 1.5) / (1 - 1 / 1.5) - 0.12, u = Math.max(0, (z0 - 0.05) / 2.2), cx = (right ? 0.28 : -0.28) * u * u; for (let j = 0; j <= M; j++) { const q = j / M * TAU, s = tip ? Math.sin(a) : 1, d = V(Math.cos(q) * s, Math.sin(q) * s, tip ? -Math.cos(a) : 0); let t = 0.02; for (let n = 0; n < 60; n++) t += Math.max(0.002, -sd(cx + d.x * t, u * 0.06 + d.y * t, z0 + d.z * t) * 0.6) * (sd(cx + d.x * t, u * 0.06 + d.y * t, z0 + d.z * t) < 0 ? 1 : 0); P.set([cx + d.x * t, u * 0.06 + d.y * t, z0 + d.z * t], (i * (M + 1) + j) * 3); if (i < N && j < M) { const v = i * (M + 1) + j; ix.push(v, v + 1, v + M + 1, v + 1, v + M + 2, v + M + 1) } } }
    sp.setAttribute('position', new THREE.BufferAttribute(P, 3)); sp.setIndex(ix); sp.computeVertexNormals(); { /* how deep in a fold: the skin's distance to a larger ball */ const ao = new Float32Array(P.length / 3), n = sp.attributes.normal; for (let i = 0; i < ao.length; i++) { let o = 0; for (const [r, w] of [[0.05, 0.4], [0.11, 0.6]]) o += w * Math.min(1, Math.max(0, sd(P[i * 3] + n.getX(i) * r, P[i * 3 + 1] + n.getY(i) * r, P[i * 3 + 2] + n.getZ(i) * r) / r)); ao[i] = o } sp.setAttribute('fold', new THREE.BufferAttribute(ao, 1)) } { const n = sp.attributes.normal; for (let i = 0; i <= N; i++) { const A = i * (M + 1), B = A + M, v = V(n.getX(A) + n.getX(B), n.getY(A) + n.getY(B), n.getZ(A) + n.getZ(B)).normalize(); n.setXYZ(A, v.x, v.y, v.z); n.setXYZ(B, v.x, v.y, v.z) } for (let j = 0; j <= M; j++) n.setXYZ(j, 0, 0, -1) }
    for (let i = 0; i < 22; i++) {
      const k = i / 21, m = new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide, alphaToCoverage: true }); m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, this.u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vN0; attribute float fold; varying float vF;').replace('#include <begin_vertex>', `vF=fold; vO=position; vN0=normal; vec3 transformed=position+normal*${(k * 0.055).toFixed(4)}+vec3(0.,-.02,-.055)*${(k * k).toFixed(4)};`)
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO,vN0; varying float vF; uniform vec3 uFur,uTip; ${NOISE}`).replace('#include <map_fragment>', `vec3 w=pow(abs(normalize(vN0)),vec3(5.)); w/=w.x+w.y+w.z; vec2 a=w.x>.5?vO.zy:w.y>.5?vO.xz:vO.xy; a+=(f1(a*7.)-.5)*.07*${k.toFixed(3)}; a+=(vec2(f1(a*3.),f1(a*3.+9.))-.5)*.16; vec2 g=floor(a*60.); float len=h1(g+17.)*.6+.3+.35*(f1(a*4.)-.4); float cd=length(fract(a*60.)-.5+(vec2(h1(g+3.),h1(g+8.))-.5)*.62); ${i ? `float wd=.66*(1.-${k.toFixed(3)}/max(len,.01)),fw=fwidth(a.x+a.y)*60.*.5+.02; fw=min(fw,.16); diffuseColor.a=smoothstep(-fw,fw,wd-cd); if(diffuseColor.a<.3||wd<.03) discard;` : ''}
          float tone=f1(a*5.); diffuseColor.rgb=mix(uFur*.34,mix(uFur,uTip,.12+.55*tone),${(0.2 + 0.8 * k).toFixed(3)}); diffuseColor.rgb*=mix(.94,1.07,h1(g))*mix(vec3(.30,.24,.22),vec3(1.),smoothstep(.25,.95,vF));`) }; m.customProgramCacheKey = () => 'cafe-paw' + i
      const q = new THREE.Mesh(sp, m); q.castShadow = i === 8; q.receiveShadow = true; this.group.add(q)
    }
  }
  coat(base: string, tip: string) { { const c = this.u.uFur.value.set(base), g = (c.r + c.g + c.b) / 3; c.lerp(new THREE.Color(g, g, g), 0.34) }; this.u.uTip.value.set(tip) }
}
/** Oiled walnut, darker where something stands within radius a, back to itself at b. */
export function woodMaterial(a: number, b: number) {
    const wood = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, envMapIntensity: 0.7 }); wood.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position.xy;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vW; float wd; ${NOISE}`).replace('#include <map_fragment>', `
      { vec2 p=vW,p0=vW; float b=floor(p.y/2.3+.18); p.x+=b*7.3; float gap=smoothstep(.012,.03,abs(fract(p.y/2.3+.18)-.5)*-2.3+1.15); float w=f1(vec2(p.x*.22,p.y*.9)+b*9.); float ring=sin((p.y*4.6+w*8.+b*2.)*6.2831853)*.5+.5; float fib=f1(vec2(p.x*2.2,p.y*120.)),pore=smoothstep(.70,.86,n1(vec2(p.x*9.,p.y*190.)+b)); wd=fib; vec3 c=mix(vec3(.115,.058,.032),vec3(.215,.118,.066),ring*.55+fib*.45); c*=.80+.5*f1(p*.5+b*4.); c*=1.-.3*pore*smoothstep(.45,.7,f1(p*.8+b)); float ao=length(p0*vec2(1.,1.)); c*=mix(.30,1.,smoothstep(${a.toFixed(2)},${b.toFixed(2)},ao)); diffuseColor.rgb=c*mix(.25,1.,gap); }`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness-.12+wd*.35;') }
    return wood
}
/** The cup and its handle. */
export function cupMeshes(glaze: THREE.Material) {
    const prof: THREE.Vector2[] = [], P = (x: number, y: number) => prof.push(new THREE.Vector2(x, y)), th = (y: number) => 0.075 + 0.05 * Math.pow(1 - Math.min(1, y / H), 2)
    for (let i = 0; i <= 26; i++) { const y = H * Math.pow(i / 26, 1.6); P(Math.max(0.0001, inner(y)), y) } for (let i = 1; i < 8; i++) { const a = i / 8 * Math.PI; P(1 + 0.0375 - Math.cos(a) * 0.0375, H + Math.sin(a) * 0.036) }
    for (let i = 26; i >= 3; i--) { const y = H * Math.pow(i / 26, 1.6); P(inner(y) + th(y), y) } P(0.56, -0.05); P(0.55, -0.14); P(0.52, -0.155); P(0.48, -0.14); P(0.46, -0.08); P(0.0001, -0.07)
    const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 128), glaze); body.castShadow = body.receiveShadow = true;
    const hp = new THREE.CatmullRomCurve3([V(-1.02, 0.97, 0), V(-1.2, 1.03, 0), V(-1.44, 0.93, 0), V(-1.47, 0.68, 0), V(-1.3, 0.44, 0), V(-1.04, 0.35, 0), V(-0.9, 0.36, 0)]), hg = new THREE.TubeGeometry(hp, 48, 0.095, 16), q = hg.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) * 1.45); hg.computeVertexNormals(); const handle = new THREE.Mesh(hg, glaze); handle.castShadow = handle.receiveShadow = true; handle.rotation.y = -1.05;
    return [body, handle]
}
/** The game lights every material with its weather, its hour and its street lamps. The counter has a kitchen's own light, so it is told that nothing is happening outside. */
const calm = { value: new Float32Array(128) } // floats, as atmos.ts has them: a new Vector4 is not zero, its w is 1
export function indoors(s: THREE.Scene) {
  const seen = new Set<THREE.Material>(); s.traverse(o => { const m = (o as THREE.Mesh).material; for (const q of Array.isArray(m) ? m : m ? [m] : []) seen.add(q) })
  for (const m of seen) { if ((m as THREE.ShaderMaterial).isShaderMaterial) continue; const f = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (sh, r) => { f.call(m, sh, r); sh.uniforms.uAtmos = calm }; m.customProgramCacheKey = () => 'indoors|' + key }
}
/** A steel milk jug standing on its base: 1.88 tall, spout towards -z, handle towards +z. The lip is one clean fold that begins half way up the body. */
export function jugMeshes(steel: THREE.Material) {
  const prof = [[0.0001, 0], [0.74, 0], [0.8, 0.04], [0.83, 0.12], [0.82, 0.5], [0.76, 0.95], [0.66, 1.4], [0.62, 1.7], [0.635, 1.82], [0.662, 1.85], [0.672, 1.878], [0.655, 1.902], [0.628, 1.898], [0.612, 1.872], [0.592, 1.7], [0.63, 1.4], [0.73, 0.95], [0.79, 0.5], [0.79, 0.1], [0.0001, 0.06]].map(a => new THREE.Vector2(a[0], a[1])), g = new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(110).map(v => new THREE.Vector2(Math.max(0.0001, v.x), v.y)), 160, Math.PI / 2), q = g.attributes.position
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), rr = Math.hypot(x, z); if (rr < 0.01) continue; const a = Math.atan2(x, -z), k = S(y, 0.8, 1.88), n = 0.62 - 0.36 * k, b = 1 / (1 + (a / n) ** 2) ** 2, f = 1 + k * k * b * 0.55 - k * 0.035 * Math.exp(-(((Math.abs(a) - 1) / 0.4) ** 2)); q.setXYZ(i, x * f * (1 - 0.12 * k * b), y + k * k * k * b * 0.12, z * f) }
  g.computeVertexNormals(); { const n = g.attributes.normal, R = 110 + 1; for (let j = 0; j < R; j++) { const a = j, b = 160 * R + j; if (b >= n.count) break; const v = V(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z) } }
  const shell = new THREE.Mesh(g, steel), c = new THREE.CatmullRomCurve3([V(0, 1.56, 0.60), V(0, 1.60, 0.78), V(0, 1.57, 1.02), V(0, 1.40, 1.20), V(0, 1.05, 1.24), V(0, 0.72, 1.12), V(0, 0.52, 0.94), V(0, 0.46, 0.78)]), h = new THREE.TubeGeometry(c, 72, 0.05, 28), p = h.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * 2.1); h.computeVertexNormals(); const out: THREE.Mesh[] = [shell, new THREE.Mesh(h, steel)]
  // where the strap is brazed to the body
  for (const [y, z, t] of [[1.55, 0.635, 0.1], [0.46, 0.822, -0.02]]) { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), steel); o.scale.set(0.17, 0.15, 0.035); o.position.set(0, y, z); o.rotation.x = t; out.push(o) }
  for (const o of out) o.castShadow = o.receiveShadow = true; return out
}
/** Steel as it is: a clear mirror with a little breath on it. */
export const steelMaterial = (env: THREE.Texture) => new THREE.MeshPhysicalMaterial({ color: '#dcdad6', metalness: 1, roughness: 0.12, envMap: env, envMapIntensity: 1, side: THREE.DoubleSide })
