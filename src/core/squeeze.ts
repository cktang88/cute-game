/**
 * TEXTURES IN A QUARTER OF THE ROOM. The game bakes its big textures itself, so nobody could compress them beforehand; this does it on the card, once, while loading:
 * every 4 x 4 pixels become one block of BC3 (two colours and the steps between them, and the same for alpha by itself), read back and handed over as a compressed
 * texture with all its small versions. Where the card does not know the format (most phones) nothing is changed.
 */
import * as THREE from 'three'

const FRAG = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
#ifdef DEEP
uniform sampler2DArray uT; uniform int uLayer;
#define AT(p) texelFetch(uT, ivec3(p, uLayer), uLod)
#else
uniform sampler2D uT;
#define AT(p) texelFetch(uT, p, uLod)
#endif
uniform int uLod; uniform bool uSrgb; uniform ivec2 uSize; out uvec4 o;
vec3 enc(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
const vec3 Q = vec3(31., 63., 31.);
uint pack(vec3 c){ uvec3 q = uvec3(clamp(floor(c * Q + .5), vec3(0.), Q)); return q.r << 11 | q.g << 5 | q.b; }
void main(){
  ivec2 b = ivec2(gl_FragCoord.xy) * 4; vec4 p[16]; vec3 mid = vec3(0.), low = vec3(1.), top = vec3(0.); float a0 = 0., a1 = 1.;
  for (int i = 0; i < 16; i++) { vec4 c = AT(min(b + ivec2(i & 3, i >> 2), uSize - 1)); if (uSrgb) c.rgb = enc(c.rgb); p[i] = c; mid += c.rgb; low = min(low, c.rgb); top = max(top, c.rgb); a0 = max(a0, c.a); a1 = min(a1, c.a); } mid /= 16.;
  // alpha: eight steps from the most to the least
  uint A0 = uint(a0 * 255. + .5), A1 = uint(a1 * 255. + .5); uvec2 ab = uvec2(0u); a0 = float(A0) / 255.; a1 = float(A1) / 255.;
  if (A0 > A1) for (int i = 0; i < 16; i++) { uint t = uint(clamp(floor((a0 - p[i].a) / (a0 - a1) * 7. + .5), 0., 7.)), k = t == 0u ? 0u : t == 7u ? 1u : t + 1u; int s = 16 + i * 3; if (s < 32) { ab.x |= k << s; if (s > 29) ab.y |= k >> (32 - s); } else ab.y |= k << (s - 32); }
  if (all(lessThan(top - low, vec3(.006)))) { o = uvec4(A0 | A1 << 8 | ab.x, ab.y, pack(mid) * 65537u, 0u); return; } // all one colour, as most of an empty sheet is
  // colour: the line the sixteen lie along best, its two ends, then the ends once more by least squares
  vec3 xx = vec3(0.), xy = vec3(0.); for (int i = 0; i < 16; i++) { vec3 d = p[i].rgb - mid; xx += d * d; xy += d.xxy * d.yzz; }
  vec3 ax = vec3(1.); { float m = max(xx.x, max(xx.y, xx.z)); ax = xx.x == m ? vec3(xx.x, xy.x, xy.y) : xx.y == m ? vec3(xy.x, xx.y, xy.z) : vec3(xy.y, xy.z, xx.z); }
  for (int i = 0; i < 4; i++) { vec3 v = vec3(dot(vec3(xx.x, xy.x, xy.y), ax), dot(vec3(xy.x, xx.y, xy.z), ax), dot(vec3(xy.y, xy.z, xx.z), ax)); float l = length(v); if (l < 1e-9) break; ax = v / l; } ax /= max(length(ax), 1e-6);
  float lo = 1e9, hi = -1e9; for (int i = 0; i < 16; i++) { float t = dot(p[i].rgb - mid, ax); lo = min(lo, t); hi = max(hi, t); }
  vec3 e0 = clamp(mid + ax * hi, 0., 1.), e1 = clamp(mid + ax * lo, 0., 1.);
  for (int n = 0; n < 1; n++) { vec3 d = e0 - e1; float dd = dot(d, d); if (dd < 1e-7) break; float aa = 0., bb = 0., cc = 0.; vec3 u = vec3(0.), v = vec3(0.);
    for (int i = 0; i < 16; i++) { float t = floor(clamp(dot(p[i].rgb - e1, d) / dd, 0., 1.) * 3. + .5) / 3., s = 1. - t; aa += t * t; bb += s * s; cc += t * s; u += t * p[i].rgb; v += s * p[i].rgb; }
    float det = aa * bb - cc * cc; if (det < 1e-4) break; e0 = clamp((u * bb - v * cc) / det, 0., 1.); e1 = clamp((v * aa - u * cc) / det, 0., 1.); }
  uint c0 = pack(e0), c1 = pack(e1); if (c0 < c1) { uint t = c0; c0 = c1; c1 = t; vec3 q = e0; e0 = e1; e1 = q; }
  e0 = vec3(c0 >> 11, c0 >> 5 & 63u, c0 & 31u) / Q; e1 = vec3(c1 >> 11, c1 >> 5 & 63u, c1 & 31u) / Q; uint ci = 0u; vec3 d = e0 - e1; float dd = dot(d, d);
  if (dd > 0.) for (int i = 0; i < 16; i++) { int t = int(clamp(floor(dot(p[i].rgb - e1, d) / dd * 3. + .5), 0., 3.)); ci |= (t == 3 ? 0u : t == 0 ? 1u : t == 2 ? 2u : 3u) << (i * 2); }
  o = uvec4(A0 | A1 << 8 | ab.x, ab.y, c0 | c1 << 16, ci);
}`
/** Bytes on the card before and after, for tools. */
export const squeezed = { before: 0, after: 0, ms: 0 }
/** `t` (eight bits a channel, on the card or ready to go there, with its small versions made) in a quarter of the room; `t` itself where the card cannot. The caller lets go of the old one. */
export function squeeze<T extends THREE.Texture>(r: THREE.WebGLRenderer, t: T, /** a second renderer (icons, viewer) shows it too: the page keeps the small copy to hand it over again */ keep = false): T {
  const im = t.image as { width: number; height: number; depth?: number }, W = im.width, H = im.height, D = (t as unknown as THREE.DataArrayTexture).isDataArrayTexture ? im.depth! : 0 /* a drawn picture says depth 1 and is flat */, srgb = t.colorSpace === THREE.SRGBColorSpace
  if (!r.extensions.has('WEBGL_compressed_texture_s3tc') || srgb && !r.extensions.has('WEBGL_compressed_texture_s3tc_srgb') || W % 4 || H % 4) return t
  const t0 = performance.now(), gl = r.getContext() as WebGL2RenderingContext, n = Math.floor(Math.log2(Math.max(W, H))) + 1, mips: { data: Uint8Array<ArrayBuffer>; width: number; height: number }[] = []
  const u = { uT: { value: t }, uLod: { value: 0 }, uLayer: { value: 0 }, uSrgb: { value: srgb }, uSize: { value: new THREE.Vector2() } }
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, defines: D ? { DEEP: '' } : {}, uniforms: u, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FRAG, depthTest: false, depthWrite: false })
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), cam = new THREE.Camera(), s = new THREE.Scene(), was = r.getRenderTarget(), sh = r.shadowMap.autoUpdate; quad.frustumCulled = false; s.add(quad); r.shadowMap.autoUpdate = false
  for (let l = 0; l < n; l++) {
    const w = Math.max(1, W >> l), h = Math.max(1, H >> l), bw = Math.ceil(w / 4), bh = Math.ceil(h / 4), one = bw * bh * 16, out = new Uint8Array(one * (D || 1)); u.uLod.value = l; u.uSize.value.set(w, h)
    const rt = new THREE.WebGLRenderTarget(bw, bh, { type: THREE.UnsignedIntType, format: THREE.RGBAIntegerFormat, internalFormat: 'RGBA32UI', depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
    for (let k = 0; k < (D || 1); k++) { u.uLayer.value = k; m.uniformsNeedUpdate = true; r.setRenderTarget(rt); r.render(s, cam); gl.readPixels(0, 0, bw, bh, gl.RGBA_INTEGER, gl.UNSIGNED_INT, new Uint32Array(out.buffer, k * one, one / 4)) }
    rt.dispose(); mips.push({ data: out, width: w, height: h }); squeezed.before += w * h * 4 * (D || 1); squeezed.after += out.length
  }
  r.setRenderTarget(was); r.shadowMap.autoUpdate = sh; m.dispose(); quad.geometry.dispose()
  const o = D ? new THREE.CompressedArrayTexture(mips as never, W, H, D, THREE.RGBA_S3TC_DXT5_Format) : new THREE.CompressedTexture(mips as never, W, H, THREE.RGBA_S3TC_DXT5_Format)
  o.wrapS = t.wrapS; o.wrapT = t.wrapT; o.minFilter = t.minFilter; o.magFilter = t.magFilter; o.anisotropy = t.anisotropy; o.colorSpace = t.colorSpace; o.name = t.name; o.generateMipmaps = false; o.needsUpdate = true
  r.initTexture(o); if (!keep) for (const q of mips) q.data = new Uint8Array(0); squeezed.ms += performance.now() - t0 // it is on the card now
  return o as unknown as T
}
