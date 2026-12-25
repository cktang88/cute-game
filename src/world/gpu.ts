/** Small helpers for drawing full-screen passes and baking textures on the GPU. */
import * as THREE from 'three'
const geo = new THREE.BufferGeometry()
geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
const mesh = new THREE.Mesh(geo); mesh.frustumCulled = false
export const FS_VERT = /* glsl */`out vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`
export function pass(frag: string, uniforms: Record<string, THREE.IUniform> = {}, o: Partial<THREE.ShaderMaterialParameters> = {}) {
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: FS_VERT, fragmentShader: `precision highp float; precision highp sampler3D; precision highp sampler2DArray; in vec2 vUv;\n${/out vec4 o\b|layout/.test(frag) ? '' : 'out vec4 o;\n'}${frag}`, uniforms, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, ...o })
}
export function draw(r: THREE.WebGLRenderer, m: THREE.Material, target: THREE.WebGLRenderTarget | null, layer = 0) {
  const ac = r.autoClear, sh = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false
  r.setRenderTarget(target, layer); mesh.material = m; r.render(mesh, cam); r.autoClear = ac; r.shadowMap.autoUpdate = sh
}
export const rt = (w: number, h: number, o: THREE.RenderTargetOptions = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o })
/** Tileable noise toolkit: every function takes the period it repeats over. */
export const NOISE_GLSL = /* glsl */`
vec3 h33(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p, float per){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.); vec2 j = mod(i + 1., per); i = mod(i, per);
  return mix(mix(h21(i), h21(vec2(j.x, i.y)), f.x), mix(h21(vec2(i.x, j.y)), h21(j), f.x), f.y); }
float vfbm(vec2 p, float per, int oct){ float s = 0., a = .5, n = 0.; for (int i = 0; i < oct; i++){ s += a * vn(p, per); n += a; a *= .5; p *= 2.; per *= 2.; } return s / n; }
/** xy = distance to nearest and second nearest, zw = id of the nearest cell */
vec4 wor(vec2 p, float per){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; vec2 id = vec2(0.);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = vec2(x, y), c = mod(i + g, per), o = h22(c); float d = length(g + o - f); if (d < a){ b = a; a = d; id = c; } else if (d < b) b = d; }
  return vec4(a, b, id); }
`
