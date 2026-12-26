/** The thread of smoke over the fire on the pass: from day 3 it can be seen from the village, and says that somebody is up there. One ribbon that turns to the lens, drawn by the shader alone. */
import * as THREE from 'three'
import { uniforms } from '../../core/uniforms.ts'
const N = 36, TALL = 180
export function passSmoke(x: number, y: number, z: number) {
  const pos: number[] = [], idx: number[] = []; for (let i = 0; i <= N; i++) { for (const s of [-1, 1]) pos.push(s, i / N, 0); if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx)
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: uniforms.uTime, uWind: uniforms.uWind, uSunColor: uniforms.uSunColor, uSkyColor: uniforms.uSkyColor, uNight: uniforms.uNight, uO: { value: new THREE.Vector3(x, y, z) } },
    vertexShader: `uniform float uTime; uniform vec2 uWind; uniform vec3 uO; varying vec2 vP; varying float vN; void main(){ float t = position.y, h = t*${TALL.toFixed(1)}; vec2 w = normalize(uWind + vec2(1e-4)); vec3 c = uO + vec3(0., h, 0.); c.xz += w*(t*t*46.) + vec2(sin(h*.09 - uTime*.32), cos(h*.07 - uTime*.27))*(.15 + t*3.2); vec2 v = normalize(cameraPosition.xz - c.xz + vec2(1e-4)); float far = distance(cameraPosition, uO); c.xz += vec2(v.y, -v.x)*position.x*(.22 + t*4.2)*(1. + 1.5*smoothstep(120., 420., far)); vP = vec2(position.x, t); vN = far; gl_Position = projectionMatrix*viewMatrix*vec4(c, 1.); }`,
    fragmentShader: `uniform vec3 uSunColor, uSkyColor; uniform float uTime, uNight; varying vec2 vP; varying float vN; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2)))*43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main(){ float m = n(vec2(vP.x*1.3, vP.y*22. - uTime*.35))*.6 + n(vec2(vP.x*2.6 + 7., vP.y*60. - uTime*.8))*.4, a = smoothstep(1., .1, abs(vP.x) + (m - .5)*.8)*smoothstep(0., .02, vP.y)*pow(1. - vP.y, .6)*mix(.3, .92, smoothstep(120., 420., vN)); if (a < .004) discard; vec3 c = mix(uSkyColor*.7 + .2, uSunColor*.75 + .2, .55 + .25*vP.x)*(1. - uNight*.75); gl_FragColor = vec4(c, a);
#include <colorspace_fragment>
}` }))
  m.frustumCulled = false; m.renderOrder = 6; return m
}
