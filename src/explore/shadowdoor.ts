/**
 * A door that opens to the right shadow. A round stone door with an outline cut into it, a lamp low in the ground before it, and between the two whatever throws the shadow:
 * things on turning stones, or the player. The shadow is drawn for real: everything that casts is flattened from the lamp on to the door and drawn into a small picture, which the door wears.
 * All in the frame of the door: x to the right as you face it, y up, z out towards the lamp, the foot of the door at the origin.
 */
import * as THREE from 'three'
import type { Ctx } from '../core/types.ts'
import { Batch, type P3, Place } from './kit.ts'
import { uber } from './material.ts'
import { bronze, PALE } from './makers.ts'
import { ease, over } from './mend.ts'

const PX = 384, project = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uInv: { value: new THREE.Matrix4() }, uLamp: { value: new THREE.Vector3() }, uC: { value: new THREE.Vector3() } }, vertexShader: /* glsl */`
  #include <common>
  #include <skinning_pars_vertex>
  uniform mat4 uInv; uniform vec3 uLamp, uC;
  void main(){
    #include <skinbase_vertex>
    vec3 transformed = position;
    #include <skinning_vertex>
    vec4 w = modelMatrix * vec4(transformed, 1.); vec3 p = (uInv * w).xyz; float t = max(.02, (uLamp.z - p.z) / uLamp.z); vec2 q = uLamp.xy + (p.xy - uLamp.xy) / t;
    gl_Position = vec4((q - uC.xy) / uC.z, p.z > uLamp.z - .15 || p.z < 0. ? 2. : 0., 1.);
  }`, fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }' })

export interface ShadowDoor {
  /** where the lamp is, in the frame of the door; move it and the shadow follows */ lamp: THREE.Vector3
  /** what throws shadows besides the player */ casters: THREE.Object3D[]
  /** something has moved: draw the shadow again */ dirty(): void
  /** where a point of the frame falls on the door */ fall(x: number, y: number, z: number): [number, number]
  open(now?: boolean): void; shut(): void; isOpen: boolean; /** light of the blue lines, 0 to 1 */ lit(k: number): void; leaf: THREE.Group; tick(ctx: Ctx, dt: number): void
}
/** `mark` draws the outline into a batch (origin in the middle of the door, facing +z); `glass` the same in glass. `r`: the door's radius. Call with p.b pushed to the frame. */
export function shadowDoor(p: Place, seed: number, r: number, lamp: P3, mark: (b: Batch) => void, glass: (b: Batch) => void, roll: 1 | -1 = 1): ShadowDoor {
  const cy = r + .12, lb = new Batch(seed), frame = p.b.m.clone(), group = new THREE.Group(); frame.decompose(group.position, group.quaternion, group.scale); p.attach(group)
  // the door is a millstone that rolls in a trough
  lb.push(0, 0, 0, 0, Math.PI / 2); lb.use('stone', '#ddd0b0', { moss: .05, v: .03 }); lb.lathe([[0, -.46], [r - .05, -.46], [r, -.41], [r, -.05], [r - .05, 0], [r - .16, 0], [r - .19, -.03], [0, -.03]], 0, 0, 0, 64); lb.pop(); lb.push(0, 0, -.03); mark(lb); lb.pop()
  const leaf = new THREE.Group(); leaf.position.set(0, cy, .5); leaf.add(lb.mesh(uber)); const gb = new Batch(seed + 1); gb.push(0, 0, -.02); glass(gb); const lines = gb.mesh(uber, false); lines.visible = false; leaf.add(lines); group.add(leaf)
  const b = p.b, L2 = r * 2.35; b.use('stone', '#cbbd99', { moss: .3 }); b.box(L2 + r * 2, .2, .95, roll * L2 / 2, .02, .28, 0, 0, 0, .05, .01); bronze(b, .1); b.box(L2 + r * 1.9, .05, .1, roll * L2 / 2, .125, .28, 0, 0, 0, .01)
  b.use('stone', PALE[2], { moss: .3 }); b.box(.5, .55, .8, roll * (L2 + r * 1.02), .3, .28, 0, 0, 0, .08, .02)
  // the picture of the shadow, and the light it is cut out of
  const rt = new THREE.WebGLRenderTarget(PX, PX, { depthBuffer: false }), scene = new THREE.Scene(), cam = new THREE.Camera(), W = r * 1.35; scene.overrideMaterial = project; scene.matrixWorldAutoUpdate = false
  const M = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, uniforms: { uT: { value: rt.texture }, uK: { value: 1 }, uNight: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: /* glsl */`
    varying vec2 vU; uniform sampler2D uT; uniform float uK, uNight;
    void main(){ float s = 0.; for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) s += texture2D(uT, vU + vec2(i, j) * .0028).r; s /= 25.;
      float d = length(vU - .5) * 2., pool = 1. - smoothstep(.62, 1., d);
      gl_FragColor = vec4(vec3(1., .74, .4) * pool * (1. - s) * mix(.3, .34, uNight) * uK, 1. - .74 * pool * s * uK); }` })
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, W * 2), M); pool.position.set(0, cy, .53); pool.renderOrder = 3; pool.castShadow = false; group.add(pool)
  let need = true, was = new THREE.Vector3(), roll01 = 0; const at = new THREE.Vector3(...lamp), inv = new THREE.Matrix4(), v = new THREE.Vector3(), clear = new THREE.Color()
  const place = () => { leaf.position.x = roll * L2 * roll01; leaf.rotation.z = -roll * L2 * roll01 / r }
  const D: ShadowDoor = { lamp: at, casters: [], isOpen: false, leaf, dirty: () => { need = true }, fall: (x, y, z) => { const t = (at.z - z) / (at.z - .5); return [at.x + (x - at.x) / t, at.y + (y - at.y) / t] },
    lit: k => { lines.visible = k > .01 }, shut() { D.isOpen = false; roll01 = 0; place(); lines.visible = false; M.uniforms.uK.value = 1 },
    open(now) { D.isOpen = true; lines.visible = true; if (now) { roll01 = 1; place(); M.uniforms.uK.value = 0; return } over(3.4, t => { roll01 = ease(t); M.uniforms.uK.value = Math.max(0, 1 - t * 1.6); place() }) },
    tick(ctx, _dt) {
      group.getWorldPosition(v); const e = ctx.cam.camera.position; if (M.uniforms.uK.value < .01 || Math.hypot(e.x - v.x, e.z - v.z) > 70) return; M.uniforms.uNight.value = ctx.clock.night
      const P = ctx.player; inv.copy(group.matrixWorld).invert(); v.copy(P.position).applyMatrix4(inv); const near = v.z > .3 && v.z < at.z - .2 && Math.abs(v.x) < 6 && v.y < 5; if (!need && !near && was.y < 0) return; need = false; was.set(0, near ? 1 : -1, 0)
      project.uniforms.uInv.value.copy(inv).premultiply(new THREE.Matrix4().makeTranslation(0, 0, -.5)); project.uniforms.uLamp.value.set(at.x, at.y, at.z - .5); project.uniforms.uC.value.set(0, cy, W); project.uniformsNeedUpdate = true
      // borrowed for the length of one drawing, not moved: they keep their own parents
      const R = ctx.renderer, old = R.getRenderTarget(), a = R.getClearAlpha(); R.getClearColor(clear); scene.children = near ? [...D.casters, P.object] : [...D.casters]; const cull: THREE.Object3D[] = []; for (const c of scene.children) { c.updateWorldMatrix(true, true); c.traverse(o => { if (o.frustumCulled) { cull.push(o); o.frustumCulled = false } }) }
      R.setRenderTarget(rt); R.setClearColor(0, 1); const au = R.autoClear, sh = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.autoClear = false; R.clear(true, false, false); R.render(scene, cam); R.autoClear = au; R.shadowMap.autoUpdate = sh; R.setRenderTarget(old); R.setClearColor(clear, a); scene.children = []; for (const o of cull) o.frustumCulled = true } }
  ;(D as unknown as { rt: unknown }).rt = rt; return D
}
/** The Makers' lamp: a bronze bowl in the ground with a round of glass that has kept the sun. Origin at the glass. */
export function sunLamp(b: Batch) { bronze(b, .1); b.lathe([[0, -.42], [.3, -.42], [.46, -.2], [.5, .06], [.44, .1], [.4, .02], [0, -.1]], 0, 0, 0, 24); bronze(b, .9); b.push(0, 0, 0, 0, -.35); b.lathe([[.3, -.02], [.36, 0], [.3, .05]], 0, 0, 0, 24); b.pop(); b.use('glow', '#ffd58a', { em: 1, v: 0 }); b.ball(.24, 0, .02, 0, 1, 3) }
