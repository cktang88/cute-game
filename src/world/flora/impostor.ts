/** Far trees: every shape is photographed once from eight sides and from above into one atlas, and each distant tree is then a single card.
 *  The atlas holds no colour or light, only what crown shading needs (leaf tone, normal, openness), so a card is lit by the same code as the
 *  tree it stands for: sun, sky, dusk and night all agree. All far trees of all kinds are one draw call. */
import * as THREE from 'three'
import { squeeze } from '../../core/squeeze.ts'
import { uniforms, WIND_GLSL } from '../../core/uniforms.ts'
import { COMMON_FRAG, CROWN_LIGHT, NOISE_GLSL, SNOW_SHADE, shared } from './material.ts'
import { CROWN_GLSL } from './crownlight.ts'

const SIDES = 8, VIEWS = SIDES + 1, SHAPES = 24, TILT = 0.17
export interface Shape { geo: THREE.BufferGeometry; kind: number }
/** Right and up of a picture taken from azimuth a, and the direction towards the viewer. */
function basis(view: number) { const top = view === SIDES, a = top ? 0 : view / SIDES * Math.PI * 2, e = top ? Math.PI / 2 : TILT, D = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), R = new THREE.Vector3(Math.sin(a), 0, -Math.cos(a)); return { D, R, U: R.clone().cross(D.clone().negate()) } }
/** Half width, half height, middle height. */
function bounds(g: THREE.BufferGeometry): THREE.Vector3 {
  const P = g.attributes.position, C = g.attributes.aCorner, n = P.count; let y0 = 1e9, y1 = -1e9, w = 0, h = 0
  for (let i = 0; i < n; i++) { if (P.getY(i) < -0.15) continue; const y = P.getY(i) + C.getY(i); y0 = Math.min(y0, y); y1 = Math.max(y1, y) } const cy = (y0 + y1) / 2
  for (let i = 0; i < n; i++) { if (P.getY(i) < -0.15) continue; const r = Math.hypot(P.getX(i) + C.getX(i), P.getZ(i) + (C.getZ(i) === 1 ? 0 : C.getZ(i))); w = Math.max(w, r); h = Math.max(h, Math.abs(P.getY(i) + C.getY(i) - cy) * Math.cos(TILT) + r * Math.sin(TILT) * 0.6) }
  return new THREE.Vector3(w * 1.08, h * 1.05, cy)
}
const SHOT_V = /* glsl */`
in vec4 aCol; in vec2 aUv; in vec3 aCorner; in vec4 aData; uniform vec3 uR, uU, uD, uBox; uniform vec2 uHalf; out vec4 vC; out vec2 vT; flat out vec2 vI; flat out float vH; out vec3 vN, vP;
void main(){ vec3 p = position; bool leaf = aData.w > 4.9 && aData.w < 5.99; vH = .5;
  // Few big clumps and many small ones: single leaves vanish at a distance, uneven clumps still break the outline and the surface.
  if (leaf) { vH = fract(sin(dot(floor(position*50.), vec3(12.99,78.23,37.7)))*4375.5); p += (vH > .72 ? 1.1+vH*.9 : .72+vH*.45)*(aCorner.z == 1. ? uR*aCorner.x + uU*aCorner.y : aCorner) + normal*(vH > .72 ? .16 : 0.)*length(aCorner); }
  vC = aCol; vT = aUv; vI = aData.zw; vN = normal; vP = position; vec3 q = p - vec3(0.,uBox.z,0.); gl_Position = vec4(dot(q,uR)/uHalf.x, dot(q,uU)/uHalf.y, -dot(q,uD)/(uBox.x+uBox.y)*.9, 1.); }`
const SHOT_F = /* glsl */`
precision highp float; precision highp sampler2DArray; uniform sampler2DArray uLayers; uniform vec3 uR, uU, uD, uBox; in vec4 vC; in vec2 vT; flat in vec2 vI; flat in float vH; in vec3 vN, vP; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
${NOISE_GLSL}
vec3 tri(vec3 q, vec3 b){ return texture(uLayers, vec3(q.zy,vI.x)).rgb*b.x + texture(uLayers, vec3(q.xz,vI.x)).rgb*b.y + texture(uLayers, vec3(q.xy,vI.x)).rgb*b.z; }
void main(){ if (vP.y < -.1) discard; vec3 n = normalize(vN); // nothing below ground in the picture
  vec4 tx = texture(uLayers, vec3(vT, vI.x)); float tone = tx.r; bool tuft = abs(fract(vI.y)-.5) < .03 && vI.y > 4.9;
  if (vI.y > 5.99) { vec3 b = pow(abs(n), vec3(5.)); b /= b.x+b.y+b.z; tone = tri(vP*.36, b).r; if (tone < 1.02-1.6*dot(uD,n)) discard; tone = clamp(.6+(tone-.56)*1.9, .12, 1.); }
  else if (vI.y > 4.9) { if (tx.a < .5) discard; tone = (tone + (tx.g-.5)*.16)*(.72+.5*fract(vH*7.3)); }
  vec2 nn = vec2(dot(n,uR), dot(n,uU));
  if (abs(vI.y-4.25) < .1) { o0 = vec4(.055, nn*.5+.5, 1.); o1 = vec4(sqrt(clamp(vC.rgb*vec3(.54,.55,.60)*mix(.5,1.,vC.a)*mix(.72,1.,smoothstep(-.2,.7,n.y)),0.,1.)), 1.); }
  else if (vI.y < 4.9 || tuft) { float m = smoothstep(.62,.85,1.-vC.a+(fnoise(vP*2.3)-.5)*.5+n.y*.2); vec3 c = mix(tx.rgb*vC.rgb*mix(.8,1.35,tx.g), mix(vec3(.05,.09,.025),vec3(.16,.22,.05),fnoise(vP*5.)), tuft ? .8 : m*.45); c *= mix(.45,1.,smoothstep(-.05,.6,vP.y))*mix(1.,.3,smoothstep(.22,.5,vP.y/(uBox.z+uBox.y))); c *= min(1., .3/max(.01, dot(c, vec3(.3,.59,.11)))); // and pale bark does not shout through the haze
    // limbs stand in the shade of their crown
    o0 = vec4(0., nn*.5+.5, 1.); o1 = vec4(sqrt(clamp(c,0.,1.)), 1.); }
  else { o0 = vec4(.3+.7*clamp(tone,0.,1.), nn*.5+.5, 1.); o1 = vec4(vC.rgb*.36+.5, vC.a); } }`
// Shrinks a double-size picture and spreads its edge colours into the empty part, so no dark fringe appears when a tree gets small.
const FIT_F = /* glsl */`
precision highp float; uniform sampler2D t0, t1; uniform vec2 uAt; uniform float uSize; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){ vec2 uv = (gl_FragCoord.xy-uAt)/uSize; vec4 a = textureLod(t0, uv, 1.), b = textureLod(t1, uv, 1.); float cov = a.a;
  for (int i = 2; i < 10 && a.a < .02; i++) { a = textureLod(t0, uv, float(i)); b = textureLod(t1, uv, float(i)); }
  float k = 1./max(a.a, .004); o0 = vec4(a.rgb*k, cov); o1 = b*k; }`

export interface Atlas { /** gives the picture sheet back; the shapes stay the caller's */ dispose(): void; t0: THREE.Texture; t1: THREE.Texture; box: THREE.Vector3[]; kind: number[]; size: number; /** pictures side by side */ slots: number }
export function shoot(gl: THREE.WebGLRenderer, shapes: (Shape | undefined)[], size: number, slots = SHAPES): Atlas {
  const opt = (mips: boolean) => ({ count: 2, generateMipmaps: mips, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, colorSpace: THREE.NoColorSpace }) as const
  const big = new THREE.WebGLRenderTarget(size * 2, size * 2, opt(true)), atlas = new THREE.WebGLRenderTarget(size * slots, size * VIEWS, { ...opt(false), depthBuffer: false })
  const u = { uLayers: shared.uLayers, uR: { value: new THREE.Vector3() }, uU: { value: new THREE.Vector3() }, uD: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3() }, uHalf: { value: new THREE.Vector2() } }
  const shot = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: SHOT_V, fragmentShader: SHOT_F, uniforms: u, side: THREE.DoubleSide }), f = { t0: { value: big.textures[0] }, t1: { value: big.textures[1] }, uAt: { value: new THREE.Vector2() }, uSize: { value: size } }
  const fit = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FIT_F, uniforms: f, depthTest: false, depthWrite: false })
  const cam = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fit), one = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(quad.geometry, shot), s1 = new THREE.Scene(), s2 = new THREE.Scene(); quad.frustumCulled = one.frustumCulled = false; s1.add(one); s2.add(quad)
  const was = { rt: gl.getRenderTarget(), auto: gl.autoClear, col: gl.getClearColor(new THREE.Color()), a: gl.getClearAlpha(), sh: gl.shadowMap.autoUpdate }; gl.autoClear = false; gl.shadowMap.autoUpdate = false; gl.setClearColor(0, 0)
  const box = Array.from({ length: SHAPES }, () => new THREE.Vector3(1, 1, 1)); atlas.scissorTest = true; atlas.scissor.set(0, 0, atlas.width, atlas.height); gl.setRenderTarget(atlas); gl.clear()
  shapes.forEach((q, i) => { if (!q) return; box[i] = bounds(q.geo); u.uBox.value.copy(box[i]); one.geometry = q.geo
    for (let v = 0; v < VIEWS; v++) { const b = basis(v); u.uR.value.copy(b.R); u.uU.value.copy(b.U); u.uD.value.copy(b.D); u.uHalf.value.set(box[i].x, v === SIDES ? box[i].x : box[i].y); shot.uniformsNeedUpdate = true
      gl.setRenderTarget(big); gl.clear(); gl.render(s1, cam)
      atlas.viewport.set(i * size, v * size, size, size); atlas.scissor.copy(atlas.viewport); f.uAt.value.set(i * size, v * size); fit.uniformsNeedUpdate = true
      if (i === LAST(shapes) && v === VIEWS - 1) for (const t of atlas.textures) t.generateMipmaps = true
      gl.setRenderTarget(atlas); gl.render(s2, cam) } })
  gl.setRenderTarget(was.rt); gl.autoClear = was.auto; gl.setClearColor(was.col, was.a); gl.shadowMap.autoUpdate = was.sh; big.dispose(); shot.dispose(); fit.dispose(); quad.geometry.dispose()
  const [t0, t1] = atlas.textures.map(t => squeeze(gl, t)), small = t0 !== atlas.textures[0]; if (small) atlas.dispose()
  return { t0, t1, box, kind: Array.from({ length: SHAPES }, (_, i) => shapes[i]?.kind ?? 0), size, slots, dispose: () => { if (small) { t0.dispose(); t1.dispose() } else atlas.dispose() } }
}
const LAST = (s: unknown[]) => { let k = 0; s.forEach((q, i) => { if (q) k = i }); return k }

/** The card itself: corners only, the shader does the rest. */
export function cardGeometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g }
const CARD_V = /* glsl */`
attribute vec4 iPos; attribute vec4 iRot; uniform vec3 uEye, uSunDir; uniform vec4 uLod; uniform vec3 uBox[${SHAPES}]; uniform float uKind[${SHAPES}];
varying vec4 vCol; varying vec2 vUv2; flat varying vec3 vInfo; flat varying vec2 vFade; varying vec3 vWp, vOp; varying vec4 vOpen; varying vec2 vCard; flat varying vec4 vSee; flat varying vec3 vR, vU, vD; flat varying vec4 vHalf;
${WIND_GLSL}
vec3 unpackTint(float f){ return vec3(floor(f/65536.), mod(floor(f/256.),256.), mod(f,256.))/127.5; }
vec3 cardPos(){ int code = int(floor(iRot.z)), k = code%32; float tall = .88+float(code/32)*.005, lean = fract(iRot.z)*.3; vec3 box = uBox[k]*vec3(1.,tall,tall); float s = iPos.w, gd = fract(iRot.w*5.31), dist = distance(uEye, iPos.xyz)/clamp(s,1.,1.35);
  vFade = vec2(1.-smoothstep(uLod.x,uLod.y,dist), 1.-smoothstep(uLod.z,uLod.w,dist));
  vec3 c = iPos.xyz + vec3(lean*box.z*s*cos(iRot.w*40.),box.z*s,lean*box.z*s*sin(iRot.w*40.)), to = cameraPosition - c; float L = length(to); vec3 D = to/L; vec2 h = normalize(D.xz+vec2(1e-5,0.));
  float top = smoothstep(.6,.92,D.y), az = atan(h.y,h.x) + iRot.x, v = fract(az/6.2831853)*${SIDES}.; // the tree's own yaw turns the view the other way
  float w = smoothstep(.15,.85,fract(v)); vSee = vec4(floor(v), mod(floor(v)+1.,${SIDES}.), w, top);
  vR = vec3(h.y,0.,-h.x); vU = cross(vR,-D); vD = D; float wide = .86+.28*gd, squash = max(.72, sqrt(1.-D.y*D.y)/cos(${TILT}));
  vHalf = vec4(box.x*wide, box.y*squash, az, float(k)); vec2 q = position.xy*vec2(vHalf.x, mix(vHalf.y, max(vHalf.y,vHalf.x), step(.001,top))); vCard = q;
  // While it takes over from the real tree the card stands in front of it, then it steps back to the trunk; its size on screen stays the same.
  float ahead = box.x*s*.9*(1.-smoothstep(uLod.y*1.12, uLod.y*1.3, dist)), z = (L-ahead)/L;
  vec3 p = c + D*ahead + (vR*q.x + vU*q.y)*s*z; float up = max(0.,q.y+box.z)*s; p.xz += lean*q.y*s*vec2(cos(iRot.w*40.), sin(iRot.w*40.)); p.xz += windAt(vec3(iPos.x,0.,iPos.z))*up*.06;
  vCol = vec4(unpackTint(iRot.y),iRot.x); vUv2 = vec2(0.); vInfo = vec3(0., 5.+uKind[k]/16., iRot.w); vOp = vec3(vCard*s,0.)+iRot.w*17.; vOpen = vec4(0.); return p; }`
const CARD_F = /* glsl */`
uniform sampler2D uT0, uT1; uniform float uTile, uSlots; varying vec2 vCard; flat varying vec4 vSee; flat varying vec3 vR, vU, vD; flat varying vec4 vHalf;
vec3 turn(vec3 p, float a){ float c = cos(a), n = sin(a); return vec3(c*p.x+n*p.z, p.y, c*p.z-n*p.x); }
void tile(vec2 uv, float view, float w, float lod, inout vec4 a, inout vec4 b){ if (w < .004) return; float m = exp2(lod)*.5/uTile; if (any(lessThan(uv,vec2(0.))) || any(greaterThan(uv,vec2(1.)))) return; uv = (vec2(vHalf.w,view)+clamp(uv,m,1.-m))/vec2(uSlots,${VIEWS}.);
  vec4 x = textureLod(uT0, uv, lod); float c = x.a*w; a += vec4(x.rgb*c, c); b += textureLod(uT1, uv, lod)*c; }`
function cardMaterial(A: Atlas, lod: number[]): THREE.Material {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime: uniforms.uTime, uWind: uniforms.uWind, uPlayer: uniforms.uPlayer, uSunDir: uniforms.uSunDir, uSkyColor: uniforms.uSkyColor, uNight: uniforms.uNight, uSunColor: uniforms.uSunColor }, shared, { uLod: { value: new THREE.Vector4(...lod) }, uBox: { value: A.box }, uKind: { value: A.kind }, uT0: { value: A.t0 }, uT1: { value: A.t1 }, uTile: { value: A.size }, uSlots: { value: A.slots } })
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + CARD_V).replace('#include <begin_vertex>', 'vec3 transformed = cardPos(); vWp = transformed;')
      .replace('#include <shadowmap_vertex>', '#if defined( USE_SHADOWMAP )\n worldPosition.xyz += uSunDir*iPos.w*7.;\n #endif\n #include <shadowmap_vertex>')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSkyColor, uSunColor; uniform float uNight; float gAo = 1., gThin = 0., gWrap = 0., gRamp = 0.; float snowy = 0.; vec3 gGlow = vec3(1.), gEmit = vec3(0.);\n' + COMMON_FRAG + NOISE_GLSL + CROWN_GLSL + CARD_F)
      .replace('#include <map_fragment>', /* glsl */`
        // The card arrives leaf patch by leaf patch, not in a screen of dots.
        if (vFade.x > .002 && fnoise(vec3(vCard*4.5,vInfo.z*40.))*.8+.1 < vFade.x || fnoise(vec3(vCard*2.,vInfo.z*40.))*.8+.1 >= vFade.y) discard; vec2 su = vCard/vHalf.xy*.5+.5, tu = vec2(vCard.x*cos(vHalf.z)+vCard.y*sin(vHalf.z), vCard.y*cos(vHalf.z)-vCard.x*sin(vHalf.z))/vHalf.x*.5+.5, dx = dFdx(su), dy = dFdy(su);
        float lod = clamp(.5*log2(max(dot(dx,dx),dot(dy,dy))*uTile*uTile)-.8, 0., 4.5), top = vSee.w; vec4 a = vec4(0.), b = vec4(0.);
        tile(su, vSee.x, (1.-vSee.z)*(1.-top), lod, a, b); tile(su, vSee.y, vSee.z*(1.-top), lod, a, b); tile(tu, ${SIDES}., top, lod, a, b);
        if (a.a < .46) discard; a.rgb /= a.a; b /= a.a; vec2 nn = a.yz*2.-1.; vec3 wn = normalize(vR*nn.x + vU*nn.y + vD*sqrt(max(.02,1.-dot(nn,nn)))), alb;
        if (a.x < .1 || (a.x < .2 && min(b.r,b.b) > .52 && b.b > b.g)) { alb = b.rgb*b.rgb; gAo = 1.; gThin = .16; gEmit = alb*(uSkyColor*vec3(.42,.38,.36)+uSunColor*vec3(.09,.075,.05))*(1.-.93*uNight); if (a.x > .025) { snowy = 1.; gEmit = vec3(0.); gThin = 0.; gWrap = .3; } }
        else crownTexel(a.x < .29 ? .42 : clamp((a.x-.3)/.7,0.,1.), vec2(0.), vec4(turn((b.rgb-.5)/.36, vCol.a), b.a), alb, gAo);
        diffuseColor.rgb = alb*(1.-.3*uNight);`)
      .replace('#include <opaque_fragment>', `if (snowy > .5) { ${SNOW_SHADE} }\n#include <opaque_fragment>`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += gEmit;')
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize((viewMatrix*vec4(wn,0.)).xyz); vec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_lambert_pars_fragment>', CROWN_LIGHT)
  }
  m.customProgramCacheKey = () => 'floraCard'; return m
}
export const cards = (A: Atlas) => (lod: number[]) => cardMaterial(A, lod)
