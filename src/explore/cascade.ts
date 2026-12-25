// Small falling water (sluices, a leak, a fountain's rims) in the shader of the big falls, so it frays into strands and runs. Its shader works in world space.
import * as THREE from 'three'
import { sheetFrag, sheetVert } from '../world/falls.ts'
import { frame, waterUniforms } from '../world/water.ts'
import { n3, type Place } from './kit.ts'

// the big falls ripple by a hand's breadth and thin out a hand's breadth before rock: far too much for a sheet this small
const vert = sheetVert.replace('* .10 + sin(', '* .012 + sin(').replace('* .05) * smoothstep(0., .6, w)', '* .008) * smoothstep(0., .6, w)'), frag = sheetFrag.replace('smoothstep(0., .16, gap', 'smoothstep(-.05, .03, gap')
export interface Drop { x: number; y: number; z: number; /** half width */ w: number; /** 0 where it runs level, 1 in free fall */ dr: number; /** white water, 0..1 */ burst: number }
/** Water along `path` (world coordinates, from the lip down). `side` is the unit direction across it, `out` the way it leaps. grow(0..1) lets it out from the lip. */
export function cascade(p: Place, path: Drop[], side: readonly [number, number], out: readonly [number, number], o: { seed?: number; layers?: number; slow?: number; wide?: number /* 4 or more, or it breaks into drops */; open?: number; /** how far it parts into strands: .1 stays whole */ fray?: number } = {}) {
  const seed = o.seed ?? 1, slow = o.slow ?? 2.2, M = 8, all: THREE.Mesh[] = [], grp = new THREE.Group(); grp.position.set(-p.ox, 0, -p.oz)
  for (let q = 0; q < (o.layers ?? 2); q++) {
    const P: number[] = [], U: number[] = [], F: number[] = [], N: number[] = [], I: number[] = []; let t = .12
    path.forEach((s, i) => { if (i) { const a = path[i - 1], l = Math.hypot(s.x - a.x, s.y - a.y, s.z - a.z), v = 1.3 + Math.sqrt(2 * 9.8 * Math.max(0, path[0].y - s.y)); t += l / v * slow }
      for (let j = 0; j <= M; j++) { const u = j / M * 2 - 1, k = u * s.w * (q ? .8 : 1) * (1 + .22 * n3(t * 2 + seed + q * 7, u * 1.5, 2) * (.3 + s.dr)), f = s.dr * (q * .05 + .07 * (1 - u * u) + .06 * n3(u * 2.4 + seed, t * 1.4, q * 3))
        P.push(s.x + side[0] * k + out[0] * f, s.y + q * .012 + .02 * (1 - u * u) * (1 - s.dr), s.z + side[1] * k + out[1] * f); N.push(out[0] * (.3 + s.dr), 1.1 - s.dr * .7, out[1] * (.3 + s.dr)); U.push(j / M, i / (path.length - 1)); F.push(.2 + t, s.dr * (o.fray ?? .8), seed + q * 4.3, s.burst); if (i && j) { const a = i * (M + 1) + j; I.push(a - M - 2, a - M - 1, a - 1, a - 1, a - M - 1, a) } } })
    for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]); N[i] /= l; N[i + 1] /= l; N[i + 2] /= l }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aFall', new THREE.Float32BufferAttribute(F, 4)); g.setIndex(I); g.computeBoundingSphere()
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'cascade', defines: { THREAD: '' }, vertexShader: vert, fragmentShader: frag, uniforms: { ...waterUniforms, uOpen: { value: (o.open ?? -.16) + q * .14 }, uWide: { value: o.wide ?? 5 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }))
    m.name = 'cascade'; m.renderOrder = -90 + q; m.frustumCulled = false; m.onBeforeRender = () => frame.copy?.(); m.position.set(0, 0, 0); all.push(m); grp.add(m)
  }
  p.attach(grp, true)
  return { grow(k: number) { for (const m of all) { m.visible = k > .02; m.geometry.setDrawRange(0, Math.ceil((path.length - 1) * Math.min(1, k)) * M * 6) } } }
}

/** Drops thrown up where water lands: x, y, z (place coordinates), reach, how many. `on` 0..1 per spot. */
export function splashes(p: Place, spots: readonly (readonly [number, number, number, number, number])[]) {
  const A: number[] = [], B: number[] = []; spots.forEach((s, k) => { for (let i = 0; i < s[4]; i++) { A.push(s[0], s[1], s[2]); B.push(k, (i * .618) % 1, i * 2.4, s[3]) } })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(B, 4))
  const on = new Float32Array(8), m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: waterUniforms.uTime, uOn: { value: on }, uL: { value: 1 } },
    vertexShader: 'attribute vec4 aK; varying float vA; uniform float uTime, uOn[8]; float h(float x){ return fract(sin(x*91.7)*4375.5); } void main(){ float n = uTime*1.7 + aK.y*7., c = floor(n), t = fract(n)*.62, a = aK.z + h(c+aK.z)*6.3, v = .35+.65*h(c*1.7+aK.y); vec3 q = position + vec3(cos(a)*aK.w*v*t*2.2, (1.9*v+.5)*aK.w*2.2*t - 4.9*t*t, sin(a)*aK.w*v*t*2.2); vec4 e = modelViewMatrix*vec4(q,1.); gl_Position = projectionMatrix*e; float on = uOn[int(aK.x+.5)]; vA = on*smoothstep(.62,.3,t)*smoothstep(0.,.05,t); gl_PointSize = clamp((.009+.013*h(aK.z))*projectionMatrix[1][1]*900./max(-e.z,.4), 1., 9.); if (vA < .01) gl_Position = vec4(2.,2.,2.,1.); }',
    fragmentShader: 'varying float vA; uniform float uL; void main(){ float d = length(gl_PointCoord-.5)*2.; if (d > 1.) discard; gl_FragColor = vec4(vec3(.86,.95,1.)*uL, vA*(1.-d*d)*.7); }' })); m.frustumCulled = false; m.renderOrder = 4; p.attach(m, true)
  return { mesh: m, on, night(n: number) { (m.material as THREE.ShaderMaterial).uniforms.uL.value = 1 - n * .55 } }
}
