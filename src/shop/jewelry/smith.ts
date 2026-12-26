import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { studioEnv } from '../painted.ts'
import { uniforms } from '../../core/uniforms.ts'
import { type Cut, type Detail, type Finish, type Gem, type Metal, type Setting } from './spec.ts'
import { depthOf, isRound, jewelFine, jewelLight, rimOf, skinOf, stoneMesh, sunk } from './gems.ts'
/** The smith: metals, wire, plates, settings and ornaments. What is made with them is in model.ts and in forms/. */
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
// ---------------------------------------------------------------- materials
export { studioEnv }
const mats = new Map<string, THREE.MeshStandardMaterial>()
/** Raised scrolls in staggered rows, laid on whichever of the three planes a face is nearest to. 1 is the top of the work, 0 the ground. */
const CHASE = `#include <common>
      uniform mat3 normalMatrix; varying float vPlain; varying vec3 vObj, vOn; float jwRelief, jwBroad;
      float chase(vec3 o){ vec3 n = abs(vOn); vec2 p = (n.y > n.x && n.y > n.z ? o.xz : n.x > n.z ? o.zy : o.xy) * 6.6; float row = floor(p.y); p.x += .5*mod(row,2.); vec2 c = floor(p), d = fract(p)-.5; float w = mod(c.x+row,2.)*2.-1., r = length(d), a = atan(d.y,d.x)*w;
        float s = abs(fract(r*4.2 - a*.15915494) - .5), b = min(.16, max(length(dFdx(o)), length(dFdy(o)))*16.), curl = smoothstep(.38+b,.2-b,s), sunk = smoothstep(.42+b*.25,.385-b*.25,r); return mix(1., curl, sunk); } // one large scroll, cut into plain metal, with plain metal round it`
const CARRY = (sh: { vertexShader: string }) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPlain; varying float vPlain; varying vec3 vObj, vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position; vOn = normal; vPlain = aPlain;') }
const RELIEF = `{ // broad faces are chased all over, fine wire is left polished
        float px = max(length(dFdx(vObj)), length(dFdy(vObj))), bend = length(fwidth(vOn)) / max(px, 1e-5); jwBroad = (1.-smoothstep(12., 30., bend)) * (1.-smoothstep(.007, .02, px)) * (1.-vPlain); jwRelief = 1.;
        if (jwBroad > .01) { float h0 = chase(vObj), e = .0012; vec3 g = vec3(chase(vObj+vec3(e,0,0)), chase(vObj+vec3(0,e,0)), chase(vObj+vec3(0,0,e))) - h0; vec3 gv = normalMatrix*(g/e); gv -= normal*dot(gv, normal); gv *= .024*jwBroad; normal = normalize(normal - gv*min(1., .8/max(length(gv),1e-4))); jwRelief = mix(1., h0, jwBroad); } }`
/** Straw: broad faces are plaited, over one and under one; stems are left as they grew. In the shade it stays straw and does not go blue. */
const PLAIT = (sh: { vertexShader: string; fragmentShader: string }) => { CARRY(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform mat3 normalMatrix; varying float vPlain; varying vec3 vObj, vOn; float jwBroad;
      vec3 plait(vec3 o){ vec3 n = abs(vOn); vec2 p = (n.y > n.x && n.y > n.z ? o.xz : n.x > n.z ? o.zy : o.xy) * 24.; p = vec2(p.x+p.y, p.x-p.y)*.7071; vec2 c = floor(p), d = fract(p)-.5; float over = mod(c.x+c.y, 2.); if (over > .5) d = d.yx; float strand = over > .5 ? c.x : c.y + 37.;
        return vec3(sqrt(max(0., 1.-4.3*d.y*d.y)) * (.5+.5*cos(d.x*3.0)), fract(sin(strand*12.99)*43758.5), d.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float px = max(length(dFdx(vObj)), length(dFdy(vObj))), bend = length(fwidth(vOn)) / max(px, 1e-5); jwBroad = (1.-smoothstep(12., 30., bend)) * (1.-vPlain);
        if (jwBroad > .01) { vec3 w = plait(vObj); float near = 1.-smoothstep(.009, .022, px); vec3 tone = mix(vec3(.94,.86,.66), vec3(1.12,1.02,.80), w.y) * (1.+.10*sin(w.z*40.)*near); diffuseColor.rgb *= mix(vec3(1.), tone * mix(vec3(.80), mix(vec3(.20,.13,.08), vec3(1.08), smoothstep(.05,.7,w.x)), near), jwBroad); } }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (jwBroad > .01) { float px = max(length(dFdx(vObj)), length(dFdy(vObj))), h0 = plait(vObj).x, e = .002; vec3 g = vec3(plait(vObj+vec3(e,0,0)).x, plait(vObj+vec3(0,e,0)).x, plait(vObj+vec3(0,0,e)).x) - h0; vec3 gv = normalMatrix*(g/e); gv -= normal*dot(gv, normal); gv *= .014*jwBroad*(1.-smoothstep(.009,.022,px)); normal = normalize(normal - gv*min(1., .9/max(length(gv),1e-4))); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 L = vec3(.3,.6,.1); float y = dot(reflectedLight.indirectDiffuse, L); reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, diffuseColor.rgb * vec3(1.08,1.,.86) * y / max(.02, dot(diffuseColor.rgb, L)), .7); }`) }
/** Where a light carried past a finished piece is, from left to right as you see it; far away at all other times. */
export const jewelSweep = { value: 99 }
export function metalMaterial(m: Metal, q: number, f: Finish = 'bright') {
  const old = f === 'old' && m !== 'grass', k = m + (m === 'grass' ? '' : q) + (old ? 'old' : ''); let r = mats.get(k); if (r) return r
  r = m === 'grass' ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 })
    : new THREE.MeshStandardMaterial({ vertexColors: true, color: old ? m === 'gold' ? '#dc9b42' : '#969da8' : m === 'gold' ? '#f3b25a' : '#a2abbc', metalness: 1, roughness: old ? 0.44 - q * 0.04 : [0.24, 0.13, 0.07][q], envMap: studioEnv() })
  if (m === 'grass') { r.onBeforeCompile = PLAIT; r.customProgramCacheKey = () => 'jw-straw' }
  if (m !== 'grass') r.onBeforeCompile = sh => {
    // metal is nothing but what it reflects, so it reads the studio itself, sharp, and not the small blurred copy
    sh.uniforms.uStudio = { value: studioEnv() }; sh.uniforms.uSweep = jewelSweep
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uStudio; uniform float uSweep;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 rd = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix); vec2 su = vec2(atan(rd.z, rd.x) * .15915494 + .5, asin(clamp(rd.y, -1., 1.)) * .31830989 + .5);
        float fr = pow(1. - saturate(dot(normal, geometryViewDir)), 5.), turn = length(fwidth(normal)), lod = sqrt(material.roughness) * 6. - .8 + log2(1. + turn * 24.) * mix(.5, 1.25, smoothstep(.25, 1.2, turn)); // a wire one or two points wide takes the light of the whole room, not one spark of it
        vec3 room = max(textureLod(uStudio, su, max(0., lod)).rgb, textureLod(uStudio, su, 12.).rgb * (.17 + .1 * normal.y)); room = max(mix(room, room * room * 1.55 / (.5 + room), .6), textureLod(uStudio, su, 5.).rgb * .18 + textureLod(uStudio, su, 12.).rgb * (.17 + .1 * normal.y)); // darks darker, lights as they were
        #if NUM_HEMI_LIGHTS > 0
          { vec3 sky = mix(hemisphereLights[0].groundColor, hemisphereLights[0].skyColor, smoothstep(-.35, .45, rd.y)); room *= mix(vec3(1.), sky / max(.001, dot(sky, vec3(.3, .6, .1))), .38); } // the place it is in: blue from above, warm or green from below
        #endif
        room *= mix(.42, 1., smoothstep(.12, .8, dot(vColor.rgb, vec3(.34)))); room = mix(room, room*.55 + textureLod(uStudio, su, 5.).rgb*.42 + textureLod(uStudio, su, 12.).rgb*.3, jwBroad) * mix(vec3(.2,.125,.09), vec3(1.), jwRelief); { float y = dot(room, vec3(.3,.55,.15)); room *= mix(.62, 1.12, smoothstep(.12, .95, y)); } // // little gets into a corner, and less gets out
        #if NUM_DIR_LIGHTS > 0 && NUM_SPOT_LIGHTS == 0
          { // a light side and a dark side, whatever the room says, and the light side has the colour of the sun: gold and silver both turn warm in the evening
            vec3 sun = directionalLights[0].color; float sl = max(sun.r, max(sun.g, sun.b)), side = smoothstep(-.35, .85, dot(normal, directionalLights[0].direction)); vec3 hue = sl > .05 ? sun / sl : vec3(1.); room *= mix(vec3(.43,.38,.39) * mix(vec3(1.), hue, .6), hue * 1.12, side); }
        #endif
        float pass = (-vViewPosition.x + vViewPosition.y*.22 - uSweep) / .11; pass = exp(-pass*pass);
        float tiny = smoothstep(.35, 1.1, turn); vec3 calm = textureLod(uStudio, su, 5.).rgb * .75 + textureLod(uStudio, su, 12.).rgb * .8; calm *= clamp(dot(room, vec3(.3,.55,.15)) * 1.5, .5, 1.05); room = mix(room, calm, tiny * .8); reflectedLight.directSpecular *= 1. - .85 * tiny; vec3 own = mix(material.specularColorBlended, diffuse * .92, tiny * .7); // too small to hold a picture: one quiet colour, not sparks
        reflectedLight.indirectSpecular = mix(own, vec3(1.), fr * .6 * (1. - tiny)) * (room * (1. + 1.5*pass) + .22*pass) * envMapIntensity; } // even a flat face keeps some of the room's light`)
    // old gold: a soft skin of hammer marks and sand, fixed to the piece
    if (!old) { // not a mirror: a hand has been over it
      CARRY(sh)
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', CHASE).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 q = vObj*46.; normal = normalize(normal + sin(q+sin(q.yzx*.63)*1.7)*.022); }' + RELIEF); return }
    CARRY(sh)
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', CHASE).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + RELIEF + '{ vec3 q = vObj*58.; vec3 a = sin(q+sin(q.yzx*.63)*1.7), b = sin(vObj*610.+sin(vObj.zxy*370.)*2.)*(1.-smoothstep(.0008,.004,fwidth(vObj.x)+fwidth(vObj.y))); normal = normalize(normal + a*.06 + b*.035); }')
  }
  if (m !== 'grass') r.customProgramCacheKey = () => 'jw-metal13' + (old ? '-old' : '')
  mats.set(k, r); return r
}
/** Pearl, enamel and silk: the things a piece is made of that are neither metal nor stone. */
export function extra(k: 'pearl' | 'enamel' | 'silk') {
  let r = mats.get(k); if (r) return r
  r = k === 'pearl' ? new THREE.MeshPhysicalMaterial({ vertexColors: true, color: '#cdb698', roughness: 0.3, metalness: 0.12, clearcoat: 0.8, clearcoatRoughness: 0.12, iridescence: 0.35, iridescenceIOR: 1.5, sheen: 0.5, sheenColor: new THREE.Color('#ffc4cf'), sheenRoughness: 0.35, envMap: studioEnv() })
    : k === 'enamel' ? new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.06, envMap: studioEnv(), side: THREE.DoubleSide })
      : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })
  if (k === 'pearl') { // light goes into a pearl and comes back from many skins: a soft picture of the room, a dark turn at the edge, rose in the middle and green round it
    r.onBeforeCompile = sh => { sh.uniforms.uStudio = { value: studioEnv() }
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uStudio;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 rd = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix); vec2 su = vec2(atan(rd.z, rd.x) * .15915494 + .5, asin(clamp(rd.y, -1., 1.)) * .31830989 + .5); float nv = saturate(dot(normal, geometryViewDir));
          vec3 orient = mix(vec3(.72, .93, .86), vec3(1.06, .84, .86), smoothstep(.25, .85, nv)); float turn = mix(.3, 1., smoothstep(0., .75, nv));
          reflectedLight.directDiffuse *= .5 * turn; reflectedLight.indirectDiffuse *= .5 * turn;
          reflectedLight.indirectSpecular += (textureLod(uStudio, su, 3.6).rgb * orient * .42 + textureLod(uStudio, su, .8).rgb * (.07 + .4 * pow(1. - nv, 4.))) * diffuseColor.rgb * envMapIntensity * 3.; }`) }
    r.customProgramCacheKey = () => 'jw-pearl'
  }
  if (k === 'enamel') { // clear colour over a chased ground: pale where the metal comes up under it, deep where it pools
    r.onBeforeCompile = sh => {
      CARRY(sh)
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', CHASE).replace('#include <color_fragment>', `#include <color_fragment>
        { float px = max(length(dFdx(vObj)), length(dFdy(vObj))), h = mix(.75, chase(vObj), (1.-smoothstep(.006, .02, px))*(1.-vPlain)); diffuseColor.rgb = mix(diffuseColor.rgb*vec3(.55,.66,.86), diffuseColor.rgb*vec3(1.05,1.12,1.02)+vec3(.03,.05,.02), h); }`) }
    r.customProgramCacheKey = () => 'jw-enamel2'
  }
  mats.set(k, r); return r
}
const amp = (k: string) => k.startsWith('silver') ? 1.05 : k === 'pearl' ? 0.3 : k === 'enamel' ? 0.42 : k === 'silk' ? 0.2 : 1.12
/** Keeps metal and stones in step with the hour. Called once a frame by the shop. */
export function jewelTick() {
  jewelLight.value = 1 - 0.52 * uniforms.uNight.value
  for (const [k, m] of mats) if (k !== 'grass') m.envMapIntensity = amp(k) * jewelLight.value
}
/** Lights metal and stones as if at noon for one render elsewhere (the bench). Returns the undo. */
export function jewelLightOverride(v: number) { const a = jewelLight.value, was = jewelFine.value, set = (x: number) => { jewelLight.value = x; for (const [k, m] of mats) if (k !== 'grass') m.envMapIntensity = (amp(k) < 0.5 ? amp(k) * 1.1 : 1.05) * x }; set(v); jewelFine.value = 1; return () => { set(a); jewelFine.value = was } }
// ---------------------------------------------------------------- smithing
export const GRASS = ['#9db05a', '#b9c06a', '#c9bd78', '#7f9a4a'], WOOD = ['#d9c190', '#bfa277', '#e6d5ac']
export type Stone = { g: Gem; cut: Cut }
/** Kingfisher blue: teal at the root, deep sky at the tip, a little uneven like real enamel. */
const BLUE = ['#0a5f8f', '#0f86b4', '#123f9c'].map(c => new THREE.Color(c))
/** One thing the smith made: a wire, a bead, a stone. `who` is filled in only while the connection test watches. */
export type Stuff = 'metal' | 'enamel' | 'pearl' | 'silk' | 'stone'
export interface Made { g: THREE.BufferGeometry; who: string; of: Stuff; unit: number; /** a plate with a hole sawn under each stone, which nobody can see */ sawn?: boolean; /** which stone it holds */ seat?: { n: number; kind: Setting }; stone?: { cut: Cut; m: THREE.Matrix4; mesh: THREE.Mesh } }
/** Too narrow to be chased: left polished. */
export const polished = (g: THREE.BufferGeometry) => { g.userData.plain = 1; return g }
/** Turns every triangle over. */
const flip = (g: THREE.BufferGeometry) => { const ix = g.index; if (ix) { const a = ix.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t } ix.needsUpdate = true; return g } for (const k in g.attributes) { const q = g.attributes[k] as THREE.BufferAttribute, a = q.array, s = q.itemSize; for (let i = s; i < a.length; i += s * 3) for (let e = 0; e < s; e++) { const t = a[i + e]; a[i + e] = a[i + s + e]; a[i + s + e] = t } } return g }
/** A mirror also turns the triangles over, and then only the far side of a thing is drawn. */
const lay = (g: THREE.BufferGeometry, m: THREE.Matrix4) => { g.applyMatrix4(m); return m.determinant() < 0 ? flip(g) : g }
/** For a closed body, indexed: makes sure that its outside is outside, whichever way round its outline was drawn. */
export function outward(g: THREE.BufferGeometry) {
  const p = g.attributes.position, ix = g.index!, c = V(0, 0, 0), u = V(0, 0, 0), v = V(0, 0, 0), w = V(0, 0, 0); g.computeBoundingBox(); g.boundingBox!.getCenter(c); let vol = 0
  for (let i = 0; i < ix.count; i += 3) vol += u.fromBufferAttribute(p, ix.getX(i)).sub(c).dot(v.fromBufferAttribute(p, ix.getX(i + 1)).sub(c).cross(w.fromBufferAttribute(p, ix.getX(i + 2)).sub(c)))
  if (vol < 0) { flip(g); const n = g.attributes.normal; if (n) for (let i = 0; i < n.array.length; i++) n.array[i] *= -1 } return g
}
/** Something that hangs and may swing: its own rigid body, held at `pivot` by its parent. */
export interface Unit { up: number; pivot: THREE.Vector3; free: number }
export const watch = { on: false }
const maker = () => watch.on ? (new Error().stack ?? '').split('\n').slice(3, 9).map(l => /at (?:new )?(?:\w+\.)?(\w+) \(/.exec(l)?.[1] ?? '').filter(w => w && !/^(put|tinted|note|Array|forge|look|processTicksAndRejections|map|forEach|from)$/.test(w)).join('<') || 'frame' : ''
export class Smith {
  made: Made[] = []; units: Unit[] = [{ up: -1, pivot: V(0, 0, 0), free: 0 }]; unit = 0; n = 0; glaze = false; /** the enamel in use: root, middle, tip */ paint = BLUE; /** 1 is polished; less is the dark that gathers in the depths */ shade = 1; /** seen from across a room: no insides, no backs */ worn = false; /** made of few triangles from the start, because it has many parts */ far = false; /** where the ear, or whatever carries it, goes through */ lobe = V(0, 0, 0); /** a straight post goes through the ear, not a hook */ posted = false
  note(g: THREE.BufferGeometry, of: Stuff, stone?: Made['stone']) { if (g.userData.plain) g.setAttribute('aPlain', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1)); this.made.push({ g, who: maker(), of, unit: this.unit, stone, seat: this.seating }) }
  /** the stone being set */ seating?: { n: number; kind: Setting }; private sat = 0
  /** What f makes hangs from `pivot` and swings by itself. */
  hang(pivot: THREE.Vector3, f: () => void, free = 1) { const was = this.unit; this.units.push({ up: was, pivot: pivot.clone(), free }); this.unit = this.units.length - 1; f(); this.unit = was }
  constructor(public metal: Metal, public setting: Setting | undefined, public finish: Finish, public thread = '#c1272d') {}
  /** Moves everything made since part `k` and swinging thing `u` sideways. */
  shift(k: number, u: number, d: THREE.Vector3, k1 = this.made.length, u1 = this.units.length) { const m = new THREE.Matrix4().makeTranslation(d.x, d.y, d.z); for (const o of this.made.slice(k, k1)) { o.g.applyMatrix4(m); o.g.computeBoundingBox(); if (o.stone) { o.stone.m.premultiply(m); o.stone.mesh.position.add(d) } } for (const q of this.units.slice(u, u1)) q.pivot.add(d) }
  /** Turns and moves everything made since part `k`: flat work is easier to make lying down. */
  turn(k: number, m: THREE.Matrix4, u = this.units.length) { for (const q of this.units.slice(u)) q.pivot.applyMatrix4(m); for (const o of this.made.slice(k)) { lay(o.g, m); o.g.computeBoundingBox(); if (o.stone) { o.stone.m.premultiply(m); o.stone.mesh.applyMatrix4(m) } } }
  /** Bends everything made since part `k` round the z axis: what was flat, along x at height 0, lies along a circle of radius `q` from angle `th` (measured from the top), going right (k=1) or left. */
  bend(k: number, q: number, th: number, way: number) {
    for (const o of this.made.slice(k)) { const p = o.g.getAttribute('position') as THREE.BufferAttribute, n = o.g.getAttribute('normal') as THREE.BufferAttribute | undefined
      for (let i = 0; i < p.count; i++) { const a = th + p.getX(i) / q, r = q + p.getZ(i), S = Math.sin(a), C = Math.cos(a); p.setXYZ(i, way * S * r, C * r, -way * p.getY(i)); if (n) { const x = n.getX(i), y = n.getY(i), z = n.getZ(i); n.setXYZ(i, way * (C * x + S * z), -S * x + C * z, -way * y) } }
      p.needsUpdate = true; if (n) n.needsUpdate = true; o.g.computeBoundingBox() }
  }
  /** Two wires twisted into a rope. */
  twist(pts: THREE.Vector3[], r: number, o: { closed?: boolean; taper?: number; pitch?: number } = {}) {
    if (this.metal === 'grass') { this.wire(pts, r * 0.9, o); return }
    const c = new THREE.CatmullRomCurve3(pts, o.closed), L = c.getLength(), turns = Math.max(2, Math.round(L / (r * (o.pitch ?? 5.5)))), n = Math.min(260, turns * 8), f = c.computeFrenetFrames(n, !!o.closed)
    for (const k of [0, 1]) { const q = Array.from({ length: n + (o.closed ? 0 : 1) }, (_, i) => { const t = i / n, a = t * turns * Math.PI * 2 + k * Math.PI, w = r * 0.52 * (1 - (o.taper ?? 0) * Math.abs(t * 2 - 1) ** 3); return c.getPointAt(t).addScaledVector(f.normals[i], Math.cos(a) * w).addScaledVector(f.binormals[i], Math.sin(a) * w) }); this.put(tube(new THREE.CatmullRomCurve3(q, o.closed), n, r * 0.56, 5, !!o.closed, o.taper ?? 0)) }
  }
  /** Grains soldered in a row along a line, touching one another and the line. */
  grains(pts: THREE.Vector3[], r: number, closed = false, gap = 1) { const c = new THREE.CatmullRomCurve3(pts, closed), n = Math.max(2, Math.round(c.getLength() / (r * 1.96 * gap))); c.getSpacedPoints(n).slice(0, closed ? n : n + 1).forEach(p => { const k = this.made.length; this.bead(p, r); if (this.clash(k)) this.made.length = k }) } // none where a stone already is
  /** Does anything made since part `k` run into a stone, or a stone made since into anything? */
  clash(k: number, deep = 0.13) {
    const v = new THREE.Vector3(), inv = new THREE.Matrix4(), c = new THREE.Vector3()
    for (let i = 0; i < this.made.length; i++) {
      const st = this.made[i].stone; if (!st) continue; inv.copy(st.m).invert(); c.setFromMatrixPosition(st.m); const R = st.m.getMaxScaleOnAxis() * 1.34
      for (let j = i < k ? k : 0; j < this.made.length; j++) { const o = this.made[j]; if (j === i || o.sawn) continue; o.g.computeBoundingBox(); if (o.g.boundingBox!.distanceToPoint(c) > R) continue; const p = o.g.attributes.position; for (let q = 0; q < p.count; q++) if (sunk(st.cut, (v.fromBufferAttribute(p, q).applyMatrix4(inv)).x, v.y, v.z) > deep) return true }
    } return false
  }
  /** Makes something, and if it runs into a stone takes it back and tries again a little further off. */
  fit<T>(f: (i: number) => T, most = 14, deep = 0.12): T { for (let i = 0; ; i++) { const k = this.made.length, u = this.units.length, n = this.n, r = f(i); if (i >= most - 1 || !this.clash(k, deep)) return r; this.made.length = k; this.units.length = u; this.n = n } }
  /** An ornament on a stalk from `e`, growing in direction `t`, as near the stone as it can be. Where there is no room for one it is left out. */
  grow(d: Detail, e: THREE.Vector3, L: number, t: number, r: number) {
    for (let i = 0; i < 12; i++) { const k = this.made.length, n = this.n, q = V(e.x + Math.cos(t) * i * 0.011, e.y + Math.sin(t) * i * 0.011, e.z); if (i) this.wire([e, q], r * 0.6, { seg: 4, wood: true }); this.ornament(d, L * (1 - i * 0.035), at(q.x, q.y, q.z, t), r); if (!this.clash(k, 0.1)) return true; this.made.length = k; this.n = n }
    return false
  }
  /** Parts made inside take the enamel, when the piece is enamelled. */
  enamel(f: () => void) { this.glaze = this.finish === 'kingfisher' && this.metal !== 'grass'; f(); this.glaze = false }
  tinted(g: THREE.BufferGeometry, to: Stuff, c: (x: number, y: number, z: number, o: THREE.Color) => void, m?: THREE.Matrix4) {
    if (m) lay(g, m); const p = g.attributes.position, a = new Float32Array(p.count * 3), o = new THREE.Color()
    for (let i = 0; i < p.count; i++) { c(p.getX(i), p.getY(i), p.getZ(i), o); a.set([o.r, o.g, o.b], i * 3) } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); this.note(g, to)
  }
  /** One head of white lavender, from `a` leaning to `b`: a green stem, and buds in rings that get smaller. */
  lavender(a: THREE.Vector3, b: THREE.Vector3, size: number, from?: THREE.Vector3) {
    const d = b.clone().sub(a), L = d.length(); d.normalize(); const u = V(0.3, 0.1, 1).cross(d).normalize(), w = d.clone().cross(u), leaf = new THREE.Color('#6f9160'), pale = new THREE.Color('#b9cba4'), white = new THREE.Color('#fffdf6'), lilac = new THREE.Color('#a99cd0'), root = from ?? a.clone().addScaledVector(d, -L * 0.45), c = new THREE.CatmullRomCurve3([root, a, b])
    this.tinted(tube(c, 10, size * 0.17, 5, false, 0.4), 'silk', (_x, _y, _z, o) => { o.copy(leaf) })
    // narrow leaves from low on the stem, folded along the rib and bending over
    const at0 = c.getPointAt(0.3), l = L * 0.95; for (const k of [-1, 1]) {
      const X = d.clone().addScaledVector(u, k * 0.55).normalize(), Z = w.clone(), Y = Z.clone().cross(X).normalize(), ps: number[] = [], ix: number[] = [], nx = 7
      for (const f of [1, -1]) for (let i = 0; i <= nx; i++) for (let e = -1; e <= 1; e++) { const t = i / nx, h = (Math.sin(Math.pow(t, 0.7) * Math.PI) * 0.085 + 0.012 * (1 - t)) * l, q = at0.clone().addScaledVector(X, t * l).addScaledVector(Y, e * h - k * t * t * l * 0.16).addScaledVector(Z, Math.abs(e) * h * 0.5 + f * 0.0028); ps.push(q.x, q.y, q.z) }
      const o = (nx + 1) * 3; for (const f of [0, 1]) for (let i = 0; i < nx; i++) for (let e = 0; e < 2; e++) { const p = f * o + i * 3 + e, q = p + 3; f ? ix.push(p, p + 1, q, q, p + 1, q + 1) : ix.push(p, q, p + 1, q, q + 1, p + 1) }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setIndex(ix); g.computeVertexNormals(); let n = 0; this.tinted(g, 'silk', (_x, _y, _z, o) => { o.copy(leaf).lerp(pale, n++ % 3 === 1 ? 0.75 : 0.1) })
    }
    // buds in rings with the stem showing between them
    for (let i = 0; i < 7; i++) { const t = i / 6, n = i > 5 ? 1 : 4, s = size * (0.36 - t * 0.11); for (let j = 0; j < n; j++) { const q = j / n * 6.283 + i * 0.8, dir = u.clone().multiplyScalar(Math.cos(q)).addScaledVector(w, Math.sin(q)), p = a.clone().addScaledVector(d, L * (0.02 + t * 1.0)).addScaledVector(dir, n > 1 ? s * 0.85 : 0), up = d.clone().addScaledVector(dir, 0.6).normalize(), m = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), up), V(1, 1, 1)); this.tinted(new THREE.SphereGeometry(s, 6, 5).scale(0.72, 1.45, 0.72), 'silk', (_x, y, _z, o) => { o.copy(lilac).lerp(white, Math.max(0, Math.min(1, 0.45 + y / s * 0.55))) }, undefined); this.made[this.made.length - 1].g.applyMatrix4(m) } }
  }
  /** No two are the same: a little pinker, a little greyer, not quite round. */
  pearl(p: THREE.Vector3, r: number, m?: THREE.Matrix4) {
    const w = Math.sin(this.made.length * 12.9898) * 43758.5453, a = w - Math.floor(w), b = (a * 7.31) % 1, g = new THREE.SphereGeometry(r, this.far ? 9 : r < 0.011 ? 8 : 18, this.far ? 6 : r < 0.011 ? 6 : 12).scale(1 - 0.025 * a, 1, 1 - 0.03 * b).translate(p.x, p.y, p.z); if (m) g.applyMatrix4(m); g.deleteAttribute('uv')
    const n = g.attributes.position.count, N = g.attributes.normal, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const l = 0.84 + 0.16 * N.getY(i) + 0.08 * (a - 0.5); c[i * 3] = l * (1.01 + 0.03 * b); c[i * 3 + 1] = l * (0.99 - 0.03 * b); c[i * 3 + 2] = l * (0.96 + 0.08 * (a - 0.5)) } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.note(g, 'pearl')
  }
  cord(pts: THREE.Vector3[], r: number, closed = false, m?: THREE.Matrix4, seg = 0) {
    const c = new THREE.CatmullRomCurve3(pts, closed), L = c.getLength(), d = new THREE.Color(this.thread), l = d.clone().offsetHSL(0.01, 0, 0.09)
    this.tinted(tube(c, seg || Math.min(160, Math.round(L / r * 1.1)), r, 6, closed, 0), 'silk', (x, y, z, o) => { o.copy(d).lerp(l, 0.5 + 0.5 * Math.sin((x + y * 1.3 + z) / r * 1.6)) }, m)
  }
  /** A silk tassel hanging from p, L long: metal cap, bound neck, loose skirt. */
  tassel(p: THREE.Vector3, L: number) {
    const r = L * 0.13; this.put(new THREE.LatheGeometry([[0, 0], [0.45, -0.05], [0.85, -0.45], [1.05, -1.0], [0.9, -1.1]].reverse().map(q => new THREE.Vector2(q[0] * r, q[1] * r)), 20).translate(p.x, p.y, p.z)); this.bead(V(p.x, p.y + r * 0.35, p.z), r * 0.42)
    for (let i = 0; i < 34; i++) { const a = i * 2.39996, q = Math.sqrt((i + 0.5) / 34), x = Math.cos(a) * q * r, z = Math.sin(a) * q * r, l = L * (0.97 + 0.06 * Math.sin(i * 7.1)); this.cord([V(p.x + x * 0.85, p.y - r * 0.9, p.z + z * 0.85), V(p.x + x * 0.8, p.y - L * 0.35, p.z + z * 0.8), V(p.x + x * 1.0, p.y - L * 0.7, p.z + z * 1.0), V(p.x + x * 1.25, p.y - l, p.z + z * 1.25)], r * 0.15, false, undefined, 8) }
    this.wire(circle(16, t => V(p.x + Math.cos(t) * r * 0.86, p.y - r * 1.5, p.z + Math.sin(t) * r * 0.86)), r * 0.13, { closed: true })
  }
  /** A stone that only cord holds: `y` is the way its face looks. */
  bare({ g, cut }: Stone, at: THREE.Vector3, size: number, y = V(0, 0, 1), z = V(0, 1, 0)) { const st = stoneMesh(g, cut); st.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z).setPosition(at).multiply(new THREE.Matrix4().makeScale(size, size, size))); st.updateMatrix(); this.note(st.geometry.clone().applyMatrix4(st.matrix), 'stone', { cut, m: st.matrix.clone(), mesh: st }) }
  /** A vajra knot (jingang jie) round cords that run through it from `a` to `b`: one turn leaning left over one leaning right, drawn tight. `face` is the side it shows, `w` the cord. */
  vajra(a: THREE.Vector3, b: THREE.Vector3, face: THREE.Vector3, w: number) {
    const y = b.clone().sub(a), L = y.length(); y.normalize(); const z = face.clone().addScaledVector(y, -face.dot(y)).normalize(), x = new THREE.Vector3().crossVectors(y, z), n = Math.max(2, Math.round(L / (w * 1.3))), R = w * 1.75
    for (let i = 0; i < n; i++) { const c = a.clone().addScaledVector(y, L * (i + 0.5) / n), k = i % 2 ? 1 : -1; this.cord(circle(14, t => { const u = Math.cos(t), v = Math.sin(t); return c.clone().addScaledVector(x, u * R).addScaledVector(z, v * R * 0.8).addScaledVector(y, k * u * w * 0.6) }), w, true, undefined, this.far ? 14 : 30) }
  }
  /** Endless flat knot in silk, radius R, in the xy plane. */
  knot(R: number, m: THREE.Matrix4) { this.cord(Array.from({ length: 96 }, (_, i) => { const t = i / 96 * Math.PI * 6, q = R * (0.62 + 0.38 * Math.cos(t * 4 / 3)); return V(Math.cos(t) * q, Math.sin(t) * q, Math.sin(t * 8 / 3) * R * 0.09) }), R * 0.1, true, m) }
  /** A domed plate whose outline is a union of circles (clouds, ruyi heads, locks), with a wire around it. Faces +z. */
  plate(cs: number[][], cx: number, cy: number, th: number, wire: number, m: THREE.Matrix4, back = true, inset = 0) {
    const N = 120, edge = Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a); let q = 0; for (const [x, y, r] of cs) { const ox = cx - x, oy = cy - y, b = ox * dx + oy * dy, d = b * b - ox * ox - oy * oy + r * r; if (d > 0) q = Math.max(q, -b + Math.sqrt(d)) } return V(cx + dx * q, cy + dy * q, 0) }), M = 6, pos: number[] = [], idx: number[] = []
    for (const s of back ? [1, -1] : [1]) for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) { const t = j / M, e = edge[i]; pos.push(cx + (e.x - cx) * t, cy + (e.y - cy) * t, s * th * (0.35 + 0.65 * (1 - t ** 5))) }
    for (let s = 0; s < (back ? 2 : 1); s++) for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const o = s * (M + 1) * N, a = o + j * N + i, b = o + j * N + (i + 1) % N, c = a + N, d = b + N; s ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d) }
    if (back) for (let i = 0; i < N; i++) { const a = M * N + i, b = M * N + (i + 1) % N, o = (M + 1) * N; idx.push(a, a + o, b, b, a + o, b + o) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); this.put(g, GRASS[this.n++ % 4], m)
    const gz = this.glaze; this.glaze = false; this.wire(edge, wire, { closed: true, m, wood: true, seg: N }); if (inset) this.wire(edge.map(e => V(cx + (e.x - cx) * inset, cy + (e.y - cy) * inset, th * 0.86)), wire * 0.55, { closed: true, m, wood: true, seg: N }); this.glaze = gz
  }
  /** A ruyi cloud head pointing along +x, L long. */
  ruyi(L: number, m: THREE.Matrix4) {
    this.enamel(() => this.plate([[0.3, 0.27, 0.25], [0.3, -0.27, 0.25], [0.62, 0, 0.34], [0.2, 0, 0.2]].map(q => q.map(v => v * L)), 0.4 * L, 0, 0.09 * L, 0.035 * L, m))
    for (const k of [-1, 1]) this.wire(Array.from({ length: 16 }, (_, i) => { const t = i / 15, a = t * Math.PI * 2.6 - 0.5, q = 0.17 * (1 - t * 0.8); return V((0.3 + Math.cos(a) * q) * L, k * (0.27 + Math.sin(a) * q) * L, 0.1 * L) }), 0.025 * L, { m, taper: 0.3, wood: true })
  }
  /** Lotus petal, from its root at the origin out along +x and curling up +z. */
  petal(L: number, W: number, rise: number, m: THREE.Matrix4) {
    if (this.metal !== 'grass') { // gold wire round the edge and up the veins, as cloisonne has
      const gz = this.glaze; this.glaze = false; const P = (t: number, v: number, o = 0) => { const w = Math.pow(Math.sin(Math.pow(t, 0.62) * Math.PI), 0.8) * W * (1 - 0.1 * t) + 0.02 * W; return V(L * Math.sin(t * 1.5), v * w, rise * (1 - Math.cos(t * 1.75)) * 0.85 + v * v * w * 0.55 + o * L) }, line = (q: THREE.Vector3[], seg: number, r: number) => this.put(tube(new THREE.CatmullRomCurve3(q), seg, r * L, 4, false, 0.4), '#fff', m)
      line([0.04, 0.2, 0.4, 0.62, 0.8, 0.93, 1].map(t => P(t, 1)).concat([0.93, 0.8, 0.62, 0.4, 0.2, 0.04].map(t => P(t, -1))), 26, 0.017); for (const v of gz ? [-0.42, 0, 0.42] : [0]) line([0.1, 0.4, 0.7, v ? 0.82 : 0.92].map((t, i) => P(t, v * (i === 3 ? 0.5 : 1), 0.013)), 7, 0.009); this.glaze = gz
    }
    const nx = 10, ny = 6, pos: number[] = [], idx: number[] = []
    for (const s of [1, -1]) for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const t = i / nx, v = j / ny * 2 - 1, w = Math.pow(Math.sin(Math.pow(t, 0.62) * Math.PI), 0.8) * W * (1 - 0.1 * t) + 0.02 * W; pos.push(L * Math.sin(t * 1.5) , v * w, rise * (1 - Math.cos(t * 1.75)) * 0.85 + v * v * w * 0.55 + s * 0.012 * L * (1 - v * v * 0.8)) }
    const o = (nx + 1) * (ny + 1); for (const s of [0, 1]) for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = s * o + i * (ny + 1) + j, b = a + ny + 1; s ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.userData.plain = 1; this.put(g, GRASS[this.n++ % 4], m)
  }
  /** A ginkgo fan on its stalk. */
  fan(L: number, m: THREE.Matrix4) {
    const na = 36, nr = 6, pos: number[] = [], idx: number[] = [], edge: THREE.Vector3[] = []
    const at = (a: number, t: number, s: number) => { const n = a / 1.12, R = L * 0.62 * (1 - 0.26 * Math.exp(-n * n * 60) - 0.1 * n * n + 0.022 * Math.sin(a * 17)); return V(L * 0.36 + Math.cos(a) * R * t, Math.sin(a) * R * t, (Math.sin(a * 26) * 0.012 * t + Math.sin(a * 2.4 + 0.6) * 0.09 * t * t + s * 0.012) * L) }
    for (const s of [1, -1]) for (let i = 0; i <= na; i++) for (let j = 0; j <= nr; j++) { const p = at((i / na * 2 - 1) * 1.12, j / nr, s); pos.push(p.x, p.y, p.z) }
    const o = (na + 1) * (nr + 1); for (const s of [0, 1]) for (let i = 0; i < na; i++) for (let j = 0; j < nr; j++) { const a = s * o + i * (nr + 1) + j, b = a + nr + 1; s ? idx.push(a, b, a + 1, b, b + 1, a + 1) : idx.push(a, a + 1, b, b, a + 1, b + 1) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.userData.plain = 1; this.enamel(() => this.put(g, GRASS[this.n++ % 4], m))
    for (let i = 0; i <= 30; i++) edge.push(at((i / 30 * 2 - 1) * 1.12, 1, 0)); this.wire([V(L * 0.36, 0, 0), ...edge, V(L * 0.36, 0, 0)], L * 0.018, { m, wood: true, seg: 70 }); this.wire([V(-0.04 * L, -0.03 * L, 0), V(L * 0.2, 0.02 * L, 0.01 * L), V(L * 0.38, 0, 0)], L * 0.03, { m, wood: true, seg: 10 })
  }
  put(g: THREE.BufferGeometry, color = '#ffffff', m?: THREE.Matrix4) {
    if (this.glaze) { const k = 9.7; this.tinted(g, 'enamel', (x, y, z, o) => { const v = Math.sin(x * k + y * 4.1) * 0.5 + Math.sin(y * k * 1.3 - z * 7) * 0.5; o.copy(this.paint[1]).lerp(v > 0 ? this.paint[0] : this.paint[2], Math.abs(v) * 0.75) }, m); return }
    if (m) lay(g, m); const c = new THREE.Color(this.metal === 'grass' ? color : '#ffffff').multiplyScalar(this.shade), n = g.attributes.position.count, a = new Float32Array(n * 3), p = g.attributes.position
    for (let i = 0; i < n; i++) { const v = this.metal === 'grass' ? 0.86 + 0.28 * Math.abs(Math.sin(p.getX(i) * 31 + p.getY(i) * 47 + p.getZ(i) * 23)) : 1; a[i * 3] = c.r * v; a[i * 3 + 1] = c.g * v; a[i * 3 + 2] = c.b * v }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); this.note(g, 'metal')
  }
  /** A wire along points: drawn metal, or three plaited blades of grass. taper 0..1 thins the ends. */
  wire(pts: THREE.Vector3[], w0: number, o: { closed?: boolean; taper?: number; m?: THREE.Matrix4; flat?: number; seg?: number; wood?: boolean } = {}) {
    const r = this.worn ? Math.max(w0, 0.0112) : w0, curve = new THREE.CatmullRomCurve3(pts, o.closed), seg = o.seg ?? Math.max(12, Math.min(110, Math.round(curve.getLength() / r * 0.9)))
    if (this.metal !== 'grass' || o.wood || r < 0.012) { this.put(tube(curve, this.far ? Math.max(o.closed ? 8 : 2, Math.round(seg * 0.6)) : seg, r * (this.metal === 'grass' ? 1.1 : 1), this.far ? 5 : 8, !!o.closed, o.taper ?? 0), o.wood ? WOOD[this.n++ % 3] : GRASS[this.n++ % 4], o.m); return }
    const fr = curve.computeFrenetFrames(seg * 2, !!o.closed), L = curve.getLength(), turns = Math.max(2, Math.round(L / (r * 7)))
    for (let k = 0; k < 3; k++) {
      const q: THREE.Vector3[] = []
      for (let i = 0; i < seg * 2 + (o.closed ? 0 : 1); i++) { const t = i / (seg * 2), a = t * turns * Math.PI * 2 + k * Math.PI * 2 / 3, tp = 1 - (o.taper ?? 0) * Math.pow(Math.abs(t * 2 - 1), 3); q.push(curve.getPointAt(t).addScaledVector(fr.normals[i], Math.cos(a) * r * 0.62 * tp).addScaledVector(fr.binormals[i], Math.sin(a * 2) * r * 0.42 * tp)) }
      this.put(tube(new THREE.CatmullRomCurve3(q, o.closed), seg * 2, r * 0.58, 5, !!o.closed, (o.taper ?? 0) * 0.7), GRASS[(k + this.n) % 4], o.m)
    }
    this.n++
  }
  bead(p: THREE.Vector3, r: number, m?: THREE.Matrix4) { if (this.far) { if (r > 0.0055) this.put(new THREE.SphereGeometry(r, r < 0.02 ? 6 : 10, r < 0.02 ? 4 : 7).translate(p.x, p.y, p.z), WOOD[this.n++ % 3], m); return } this.put(new THREE.SphereGeometry(r, r < 0.0095 ? 8 : r < 0.02 ? 10 : 18, r < 0.0095 ? 6 : r < 0.02 ? 8 : 12).translate(p.x, p.y, p.z), WOOD[this.n++ % 3], m) }
  /** The setting a stone really gets: small ones cannot carry the big flowers. */
  kindOf({ cut }: Stone, full: number): Setting { const w = this.setting ?? (cut === 'dome' ? 'rim' : 'claw'); return full >= 0.095 ? w : w === 'pearls' || w === 'ruyi' ? 'rim' : w === 'moongate' || w === 'lotus' ? 'claw' : w }
  /** How high above a band a stone sits when it stands on its own foot. */
  seat(st: Stone, full: number) { const k = this.kindOf(st, full); return footOf(st.cut, k) * full * SCALE[k] }
  /** How far a set stone reaches in direction `a` across its face (0 is right, a quarter turn is along `long`), measured on the real metal. */
  reach(st: Stone, full: number, a: number) {
    const k = this.kindOf(st, full), id = [this.metal === 'grass', k, st.cut, full < 0.095, full > 0.1, Math.round(a * 50)].join(); let r = reaches.get(id)
    if (r === undefined) { const s = new Smith(this.metal, k, 'bright'), c = Math.cos(a), d = Math.sin(a); s.set(st, V(0, 0, 0), V(0, 1, 0), full, V(0, 0, 1)); r = 0; for (const m of s.made) { const p = m.g.attributes.position; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) * d - p.getZ(i) * c) < 0.13 * full) r = Math.max(r, p.getX(i) * c + p.getZ(i) * d) } reaches.set(id, r /= full) }
    return r * full
  }
  /** From a stone's middle to the under side of the washer on its back. */
  base(st: Stone, full: number) {
    const k = this.kindOf(st, full), id = ['b', this.metal === 'grass', k, st.cut, full > 0.1].join(); let r = reaches.get(id)
    if (r === undefined) { const s = new Smith(this.metal, k, 'bright'); s.set(st, V(0, 0, 0), V(0, 1, 0), full, V(0, 0, 1)); r = 0; for (const m of s.made) if (!m.stone) { m.g.computeBoundingBox(); r = Math.max(r, -m.g.boundingBox!.min.y) } if (isRound(st.cut) || k === 'rim' || k === 'pearls' || k === 'ruyi') r = Math.max(r, (depthOf(st.cut) + (isRound(st.cut) ? 0.03 : 0)) * full * SCALE[k]); reaches.set(id, r = r / full + 0.035 * SCALE[k]) }
    return r * full
  }
  /** Radius of the middle of the washer on a stone's back: whatever carries the stone should meet it there. */
  hub({ g, cut }: Stone, full: number) { const k = this.kindOf({ g, cut }, full), inn = k === 'lotus' || cut === 'bead' || cut === 'gourd' ? 0 : cut === 'peace' ? 0.42 : 0.32, out = !inn ? 0.5 : cut === 'peace' ? 0.94 : isRound(cut) ? 0.84 : 0.64; return (inn ? (inn + out) / 2 : 0.4) * full * SCALE[k] }
  /** Silk hanging from an eye: a loop, an endless knot, a tassel. */
  silkDrop(e: THREE.Vector3, R: number, L: number, eyeR = 0.016) {
    const r = eyeR * 0.32, w = R * 0.1, q = eyeR * 0.95; this.hang(V(e.x, e.y - eyeR, e.z), () => { const c = V(e.x, e.y - eyeR + r + w - q, e.z); this.cord(circle(12, t => V(c.x, c.y + Math.cos(t) * q, c.z + Math.sin(t) * q)), w, true, undefined, 24); const k = V(e.x, c.y - q - R + w * 0.4, e.z); this.knot(R, at(k.x, k.y, k.z)); this.tassel(V(e.x, k.y - R - w * 0.4 - L * 0.13 * 0.6, e.z), L) })
  }
  /** What makes a brooch a brooch, on its back: a hinge, a pin, and a catch it springs into. From a to b, both on the metal, `z` behind it. */
  pin(a: THREE.Vector3, b: THREE.Vector3, z: number, r = 0.011) {
    const d = b.clone().sub(a).normalize(), u = V(-d.y, d.x, 0), A = a.clone().setZ(a.z - z), B = b.clone().setZ(b.z - z), rot = new THREE.Matrix4().makeBasis(d, u, V(0, 0, 1))
    for (const k of [-1, 1]) this.wire([a.clone().addScaledVector(u, k * r * 2.1).setZ(a.z), A.clone().addScaledVector(u, k * r * 2.1)], r * 0.95, { seg: 5, wood: true }); this.wire([A.clone().addScaledVector(u, -r * 3), A.clone().addScaledVector(u, r * 3)], r * 0.85, { seg: 5, wood: true })
    this.wire([A.clone().addScaledVector(d, -r * 1.2), A.clone().lerp(B, 0.5).setZ(A.z - r * 0.8), B.clone().addScaledVector(d, r * 5)], r * 0.85, { taper: 0.35, seg: 40, wood: true }); this.eye(A, u, r * 1.7, r * 0.85)
    this.wire([[0, 0, z], [0, 0.6, z * 0.5], [0, 1.6, 0], [0, 0.6, -r * 2], [0, -0.7, -r * 1.75], [0, -1.6, -r * 0.4]].map(([x, y, q]) => V(x, y * r, q).applyMatrix4(rot).add(B)), r * 0.8, { seg: 24, wood: true })
  }
  /** From a stone's middle to the middle of the eye it hangs by. */
  eyeOut(st: Stone, full: number, a: number, R = 0.016) { return Math.max(this.reach(st, full, a) + R * 0.55, rimOf(st.cut, a) * full * SCALE[this.kindOf(st, full)] + R * 1.224) }
  /** A closed ring of round wire. `axis` is the way you would look through it. */
  eye(c: THREE.Vector3, axis: THREE.Vector3, R: number, r: number, stretch?: THREE.Vector3) { const g = new THREE.TorusGeometry(R, this.worn ? Math.max(r, 0.0085) : r, 8, 22), u = axis.clone().normalize(), y = stretch ? stretch.clone().addScaledVector(u, -stretch.dot(u)).normalize() : (Math.abs(u.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).addScaledVector(u, -(Math.abs(u.y) > 0.9 ? u.x : u.y)).normalize(); this.put(g, WOOD[this.n++ % 3], new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, u), y, u).setPosition(c)) }
  /** A jump ring through an eye at `from`, and where the eye under it must be: every ring lies on the wire of the next, as they do when they hang. */
  jump(from: THREE.Vector3, way: THREE.Vector3, axis: THREE.Vector3, R = 0.016, r = 0.005, Rj = R * 1.1, rj = r, to = R, tr = r) {
    const d = way.clone().normalize(), c = from.clone().addScaledVector(d, R - r + Rj - rj + 0.0006); this.eye(c, axis, Rj, rj); return c.clone().addScaledVector(d, to - tr + Rj - rj - 0.0006)
  }
  /** Sets a stone with its table facing `dir`; `long` runs the stone's longer axis (and a pear's point). */
  set({ g, cut }: Stone, at: THREE.Vector3, dir: THREE.Vector3, full: number, long = V(0, 1, 0), o: { foot?: boolean; back?: boolean; lugs?: number[]; eye?: number; stubs?: number[]; tips?: number[][] } = {}): { eyes: THREE.Vector3[]; ends: THREE.Vector3[] } {
    const round = isRound(cut), kind = this.kindOf({ g, cut }, full), size = full * SCALE[kind]
    const y = dir.clone().normalize(), z = long.clone().addScaledVector(y, -long.dot(y)).normalize(), x = new THREE.Vector3().crossVectors(y, z), low = Math.max(0, Math.min(0.42, 1.36 - rimOf(cut, -Math.PI / 2))), base = new THREE.Matrix4().makeBasis(x, y, z).setPosition(o.foot && kind === 'moongate' ? at.clone().addScaledVector(z, low * size) : at)
    const m = kind === 'moongate' ? base.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -low * size)) : base
    const before = this.seating; this.seating = { n: ++this.sat, kind }; const st = stoneMesh(g, cut); st.applyMatrix4(m.clone().multiply(new THREE.Matrix4().makeScale(size, size, size))); st.updateMatrix(); this.note(st.geometry.clone().applyMatrix4(st.matrix), 'stone', { cut, m: st.matrix.clone(), mesh: st })
    /** a point beside the stone: k times its outline, plus `out` */
    const by = (a: number, k: number, yy: number, out = 0) => { const q = rimOf(cut, a) * k + out; return V(Math.cos(a) * q * size, yy * size, Math.sin(a) * q * size) },
      /** the same, but never inside the stone: `r` is the metal's own radius */
      off = (a: number, k: number, yy: number, r: number, out = 0) => { const q = Math.max(rimOf(cut, a) * k + out, skinOf(cut, a, yy) + r * 0.72); return V(Math.cos(a) * q * size, yy * size, Math.sin(a) * q * size) }, ring = (k: number, yy: number, r: number, n = 40, out = 0) => Array.from({ length: n }, (_, i) => off(i / n * Math.PI * 2, k, yy, r, out)), ell = (k: number, yy: number, n = 40, out = 0) => Array.from({ length: n }, (_, i) => by(i / n * Math.PI * 2, k, yy, out)), dp = depthOf(cut)
    /** even steps along the outline, not in angle, so rows of beads stay regular */
    const along = (n: number, k: number, yy: number, out: number) => new THREE.CatmullRomCurve3(ell(k, yy, 72, out), true).getSpacedPoints(n).slice(0, n), girth = Array.from({ length: 48 }, (_, i) => rimOf(cut, i / 48 * Math.PI * 2)).reduce((a, b) => a + b, 0) / 48 * Math.PI * 2
    const loft = (prof: number[][]) => {
      const N = 72, pos: number[] = [], idx: number[] = []; for (const [k, yy] of prof) for (let i = 0; i < N; i++) { const p = off(i / N * Math.PI * 2, 1, yy, 0.01, k); pos.push(p.x, p.y, p.z) }
      for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N; idx.push(a, a + N, b, b, a + N, b + N) } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setIndex(idx); outward(ge).computeVertexNormals(); this.put(ge, '#fff', m)
    }
    const collar = (beads: boolean) => {
      const lo = -Math.min(0.36, dp * 0.5 + 0.2)
      if (this.metal === 'grass') { this.wire(ring(1, -0.05, 0.13, 28, 0.08), size * 0.13, { closed: true, m }); this.wire(ring(0.8, lo + 0.06, 0.13, 28), size * 0.1, { closed: true, m }); if (!round && (o.back || o.foot)) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; this.wire([off(a, 0.8, lo + 0.06, 0.08), off(a, 0.5, (lo - dp) / 2, 0.08), off(a, 0.42, -dp + 0.02, 0.08)], size * 0.07, { m, seg: 8, wood: true }) } }
      else { loft([[-0.55, lo + 0.05], [0.01, lo + 0.03], [0.08, lo + 0.12], [0.09, 0.05], [0.05, 0.12], [-0.01, 0.1], [0.0, -0.08], [-0.5, lo + 0.08]]); if (round && dp > 0.45) loft([[0.02, lo + 0.08], [-0.35, -dp * 0.62], [-0.8, -dp - 0.06], [-0.97, -dp - 0.07]]); if (!round && (o.back || o.foot)) loft([[0.04, lo + 0.1], [-0.16, (lo - dp) / 2], [-0.42, -dp - 0.02], [-0.52, -dp - 0.02], [-0.3, (lo - dp) / 2]]); if (beads) for (const p of along(Math.round(girth * (this.far ? 3.6 : 8.6)), 1, lo + 0.13, this.far ? 0.098 : 0.08)) this.bead(p, size * (this.far ? 0.062 : 0.047), m) }
    }
    const claws = (N: number, r: number, base = -Math.min(0.72, dp * 0.8 + 0.06)) => {
      const lo = -Math.min(0.72, dp * 0.8 + 0.06), mid = lo * 0.5, tip = cut === 'bead' ? 0.42 : 0.25, inn = cut === 'bead' ? 0.93 : 0.86; if (!round) { this.wire(ring(0.74, mid, r, 28), size * r, { closed: true, m, seg: 36 }); this.wire(ring(0.42, base + 0.04, r, 28), size * r * 0.86, { closed: true, m, seg: 24 }) } else this.wire(ring(0.7, base, r, 28), size * r, { closed: true, m, seg: 32 })
      /** where the claw comes over the edge and lies down: just on the stone, never in it */
      const lie = (a: number) => { let y = tip; while (y > 0 && skinOf(cut, a, y) < rimOf(cut, a) * inn * 0.97) y -= 0.02; while (y < 0.6 && skinOf(cut, a, y) > rimOf(cut, a) * inn) y += 0.02; return y }
      const start = cut === 'pear' || cut === 'marquise' ? Math.PI / 2 : Math.PI / N
      for (let i = 0; i < N; i++) { const a = start + i / N * Math.PI * 2, t = lie(a) + r * 0.45, end = by(a, inn, t); this.wire([off(a, round ? 0.7 : 0.38, base, r), off(a, round ? 0.95 : 0.74, mid - 0.02, r), off(a, 1.03, -0.02, r), off(a, 1.0, t * 0.6, r, 0.01), end], size * r, { m, seg: 12, wood: true }); if (this.metal !== 'grass') this.bead(end, size * r * 1.22, m) }
    }
    /** polished Chinese shapes are bound rather than clawed: gold around jade */
    const bind = () => {
      if (cut === 'peace') { for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; for (const o of [-0.07, 0, 0.07]) this.wire(circle(14, t => by(a + o * 1.4, 1, Math.sin(t) * 0.27, -0.37 + Math.cos(t) * 0.42)), size * 0.036, { closed: true, m, seg: 20, wood: true }) } return true }
      if (cut === 'gourd') { this.wire(circle(24, t => V(Math.cos(t) * 0.33 * size, Math.sin(t) * 0.33 * size, 0.25 * size)), size * 0.06, { closed: true, m, wood: true }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; this.wire([V(0, 0, 1.2), V(Math.cos(a) * 0.17, Math.sin(a) * 0.17, 1.06), V(Math.cos(a) * 0.37, Math.sin(a) * 0.37, 0.9)].map(p => p.multiplyScalar(size)), size * 0.05, { m, seg: 8, wood: true }) } this.bead(V(0, 0, 1.2 * size), size * 0.1, m); this.bead(V(0, 0, -1.14 * size), size * 0.08, m); return true }
      if (cut === 'bead') { for (const e of [1, -1]) { for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, q = (t: number, r: number) => V(Math.cos(a) * Math.sin(t) * r * size, Math.sin(a) * Math.sin(t) * r * size, e * Math.cos(t) * r * size); this.wire([q(0.08, 0.98), q(0.35, 0.97), q(0.6, 0.95)], size * 0.075, { m, seg: 8, wood: true }); this.bead(q(0.62, 0.95), size * 0.07, m) } this.bead(V(0, 0, e * size), size * 0.11, m) } return true }
      return false
    }
    if (kind === 'rim') collar(true)
    else if (kind === 'claw') { if (!bind()) this.worn && size > 0.1 ? claws(4, 0.115) : claws(size > 0.1 ? 6 : 4, 0.07); else if (o.foot) collar(false) }
    else if (kind === 'unseen') { if (!bind()) claws(4, 0.034) }
    else if (kind === 'pearls') { collar(false); const n = Math.round(girth * 2.55); for (const p of along(n, 1, -0.06, 0.25)) this.pearl(p, size * 0.165, m); this.wire(ell(1, -0.17, 40, 0.24), size * 0.05, { closed: true, m, wood: true }) }
    else if (kind === 'lotus') {
      const lo = -Math.min(0.78, dp + 0.12) - dropOf(cut); if (!bind()) claws(6, 0.05, lo + (round ? 0.24 : 0.14)); else this.wire([V(0, lo * size, 0), V(0, -skinDown(cut) * size, 0)], size * 0.2, { m, seg: 4, wood: true })
      for (const [n, len, w, off, up] of [[8, 1.3, 0.42, 0, 0.5], [8, 1.62, 0.42, 0.5, 0.12]]) for (let i = 0; i < n; i++) { const a = (i + off) / n * Math.PI * 2, k = 0.55 + 0.45 * rimOf(cut, a), X = V(Math.cos(a), 0, Math.sin(a)), Y = V(-Math.sin(a), 0, Math.cos(a)); const f = m.clone().multiply(new THREE.Matrix4().makeBasis(X, Y.negate(), V(0, 1, 0)).setPosition(0, (lo - off * 0.1) * size, 0)); this.enamel(() => this.petal(len * k * size * 1.12, w * size * 1.12, (up + Math.abs(lo) * 0.62) * size, f)) }
      this.bead(V(0, Math.min(lo, -skinDown(cut) - 0.08) * size, 0), size * 0.16, m)
    } else if (kind === 'ruyi') { collar(false); const n = 4; for (let i = 0; i < n; i++) { const a = Math.PI / 4 + i / n * Math.PI * 2, X = V(Math.cos(a), 0, Math.sin(a)), Y = V(-Math.sin(a), 0, Math.cos(a)).negate(), p = off(a, 1, -0.08, 0.02, 0.03); this.ruyi(size * 0.98, m.clone().multiply(new THREE.Matrix4().makeBasis(X, Y, V(0, 1, 0)).setPosition(p))) } for (let i = 0; i < n; i++) this.bead(by(i / n * Math.PI * 2, 1, -0.05, 0.165), size * 0.12, m) }
    else if (kind === 'moongate') {
      if (!bind()) claws(4, 0.05); const R = 1.62 * size, w = (r: number, t: number, yy: number) => this.wire(circle(64, a => V(Math.cos(a) * r, yy * size, Math.sin(a) * r)), t * size, { closed: true, m: base })
      w(R, 0.085, 0); w(R - 0.17 * size, 0.035, 0.02); if (this.metal !== 'grass') for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; this.bead(V(Math.cos(a) * (R - 0.095 * size), 0.03 * size, Math.sin(a) * (R - 0.095 * size)), 0.04 * size, base) }
      for (const a of [-0.9, -Math.PI + 0.9, -Math.PI / 2]) { const p = off(a, 0.95, -0.1, 0.03), q = V(p.x, p.y, p.z - low * size), l = Math.hypot(q.x, q.z); this.wire([q, V(q.x / l * R, 0, q.z / l * R)], 0.05 * size, { m: base, seg: 5, wood: true }) }
    }
    if (o.foot) { // four legs gather under the stone into one small foot, which is what is soldered to the band
      const yb = -footOf(cut, kind), lo = -Math.min(0.72, dp * 0.8 + 0.06), cl = -Math.min(0.36, dp * 0.5 + 0.2), bound = cut === 'peace' || cut === 'gourd' || cut === 'bead', from = (a: number) => kind === 'rim' || kind === 'pearls' || kind === 'ruyi' ? off(a, 1, cl + 0.08, 0.06, 0.02) : bound ? off(a, 0, -0.1, 0.05) : round ? off(a, 0.7, lo, 0.05) : off(a, 0.42, lo + 0.04, 0.05)
      if (kind !== 'lotus') for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, p = from(a), q = Math.hypot(p.x, p.z), h = (yb + 0.05) * size, mid = off(a, 0.15, (p.y / size + yb) / 2, 0.07); this.wire([p, V(mid.x, mid.y, mid.z), V(p.x / q * 0.14 * size, h, p.z / q * 0.14 * size)], size * 0.062, { m, seg: 10, wood: true }) }
      this.put(new THREE.LatheGeometry([[0, 0], [0.2, 0], [0.25, 0.03], [0.24, 0.07], [0.15, 0.1], [0, 0.11]].map(q => new THREE.Vector2(q[0] * size, (q[1] + yb) * size)), 20), WOOD[1], m)
    }
    if (o.back) { // an open washer behind, as the back of a real piece is open under a cut stone
      const h = -this.base({ g, cut }, full) / size, inn = kind === 'lotus' || cut === 'bead' || cut === 'gourd' ? 0 : cut === 'peace' ? 0.42 : 0.32, out = !inn ? 0.5 : cut === 'peace' ? 0.94 : round ? 0.84 : 0.64
      this.put(new THREE.LatheGeometry([[inn, 0], [out - 0.03, 0], [out, 0.03], [out - 0.03, 0.08], [inn, 0.08], [inn, 0]].map(q => new THREE.Vector2(q[0] * size, (q[1] + h) * size)), 36), WOOD[1], m)
      if (cut === 'gourd' && kind !== 'lotus' && kind !== 'rim' && kind !== 'pearls' && kind !== 'ruyi') for (const k of [-1, 1]) this.wire([V(k * 0.35, 0, 0.25), V(k * 0.36, -0.3, 0.25), V(k * 0.22, h + 0.04, 0.2)].map(q => q.multiplyScalar(size)), size * 0.06, { m, seg: 10, wood: true })
    }
    const collared = kind === 'rim' || kind === 'pearls' || kind === 'ruyi', lo2 = -Math.min(0.72, dp * 0.8 + 0.06), h = -0.06, reach = (a: number) => this.reach({ g, cut }, full, a), P = (a: number, q: number, yy = h * size) => V(Math.cos(a) * q, yy, Math.sin(a) * q).applyMatrix4(base)
    /** where something can be soldered to the gallery, under the stone's edge */
    const root = (a: number, w = 0.05) => kind === 'moongate' ? P(a, 1.62 * size) : (collared ? off(a, 1, h, 0, 0.04) : cut === 'gourd' ? Math.abs(Math.cos(a)) > 0.5 ? V(Math.sign(Math.cos(a)) * 0.33 * size, 0, 0.25 * size) : by(a, 1, 0) : cut === 'bead' ? by(a, 1.03, 0) : cut === 'peace' ? by(a, 1, h) : round ? off(a, 0.7, lo2 - Math.max(0, w - 0.07), 0.05) : off(a, 0.74, lo2 * 0.5, Math.max(0.05, w * 1.4))).applyMatrix4(m)
    /** a bead or a jade ring has no gallery: one more turn of wire carries what hangs from it */
    const belt = (a: number) => { if (collared) return; if (cut === 'bead') this.wire(circle(40, t => V(Math.cos(a) * Math.cos(t), Math.sin(t), Math.sin(a) * Math.cos(t)).multiplyScalar(0.955 * size)), size * 0.05, { closed: true, m, wood: true }); if (cut === 'peace') this.wire(circle(14, t => by(a, 1, Math.sin(t) * 0.27, -0.37 + Math.cos(t) * 0.42)), size * 0.045, { closed: true, m, seg: 20, wood: true }) }
    const eyes: THREE.Vector3[] = [], ends: THREE.Vector3[] = []
    /** a flat-backed stone has a corner to go round */
    const skirt = (a: number, w: number) => cut !== 'dome' || collared ? [] : [off(a, 1, -dp - w * 0.35, w * 1.5, w * 0.5).applyMatrix4(m)]
    const rim = (a: number) => rimOf(cut, a) * size, under = (a: number, r: number) => { const w = r / size; return off(a, 0.98, -0.1 - w, w * 1.4).applyMatrix4(m) }
    const seen = (a: number) => Math.PI - a // angles are given as you see them from the front
    for (const a of (o.lugs ?? []).map(seen)) { const R = o.eye ?? 0.016, r = R * 0.32, out = this.eyeOut({ g, cut }, full, a, R), e = P(a, out); belt(a); this.wire(round || collared || kind === 'moongate' ? [root(a, r * 1.1 / size), ...skirt(a, r * 1.1 / size), P(a, out - R * 0.95)] : [root(a, r * 1.1 / size), under(a, r), P(a, out - R * 0.95)], r * 1.1, { seg: 8, wood: true }); this.eye(e, y, R, r); eyes.push(e) }
    /** from the gallery to the edge, going round the stone and not through it */
    const way = (a: number, r: number) => { if (kind === 'moongate') return [root(a)]; if (cut === 'gourd' && !collared && Math.abs(Math.cos(a)) > 0.5) { const w = Math.cos(a) > 0 ? 0.65 : Math.PI - 0.65, d = Math.atan2(Math.sin(a - w), Math.cos(a - w)); return [root(a), ...[0.25, 0.5, 0.75].map(q => by(w + d * q, 1.1, 0).applyMatrix4(m))] } return round || collared ? [root(a, r / size), ...skirt(a, r / size)] : [root(a, r / size), under(a, r)] }
    for (const a of (o.stubs ?? []).map(seen)) { const e = P(a, Math.max(reach(a) * 0.99, rim(a) + 0.006)); belt(a); this.wire([...way(a, 0.0075), e], 0.0075, { seg: 8, wood: true }); ends.push(e) }
    for (const [a, r] of (o.tips ?? []).map(([a, r]) => [seen(a), r])) { const e = P(a, Math.max(reach(a) + r * 0.75, rim(a) + r * 0.96)); belt(a); this.wire([...way(a, Math.max(0.005, r * 0.35)), e], Math.max(0.005, r * 0.35), { seg: 8, wood: true }); this.bead(e, r) }
    this.seating = before; return { eyes, ends }
  }
  /** Ornament growing along +x from the origin, in the xy plane, `L` long. */
  ornament(d: Detail, L: number, m: THREE.Matrix4, r: number) {
    if (d === 'leaf') this.enamel(() => { for (const [x, a, s] of [[0, 0.5, 1], [0.12, -0.42, 0.82]] as const) this.leaf(L * 0.72 * s, m.clone().multiply(new THREE.Matrix4().makeTranslation(L * x, 0, 0)).multiply(new THREE.Matrix4().makeRotationZ(a))) })
    else if (d === 'wave') for (const o of [0, 1]) this.wire(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return V(t * L * 1.05, Math.sin(t * Math.PI * 3 + o * Math.PI) * L * 0.15 * (1 - t * 0.75), o * r * 0.5) }), r * (o ? 0.55 : 0.8), { m, taper: 0.6 })
    else if (d === 'bamboo') {
      const y = (t: number) => Math.sin(t * 1.5) * 0.1 * L; this.wire(Array.from({ length: 8 }, (_, i) => V(i / 7 * L * 0.92, y(i / 7), 0)), r * 1.0, { m, wood: true }); for (const t of [0.12, 0.4, 0.68, 0.98]) { const g = new THREE.TorusGeometry(r * 1.02, r * 0.34, 6, 12).rotateY(Math.PI / 2).translate(t * L * 0.92, y(t), 0); this.put(g, WOOD[1], m) }
      this.enamel(() => { for (const [t, a, k] of [[0.4, 0.75, 0.55], [0.42, 0.3, 0.6], [0.7, -0.62, 0.5], [0.72, -0.2, 0.56], [0.98, 0.35, 0.42]]) this.leaf(L * k, m.clone().multiply(new THREE.Matrix4().makeTranslation(t * L * 0.92, y(t), r * 0.25)).multiply(new THREE.Matrix4().makeRotationZ(a)).multiply(new THREE.Matrix4().makeScale(1, 0.52, 0.9))) })
    } else if (d === 'cloud') {
      this.enamel(() => this.plate([[0.3, 0.02, 0.17], [0.54, 0.12, 0.2], [0.78, 0.02, 0.15], [0.5, -0.05, 0.16], [0.12, -0.04, 0.09]].map(q => q.map(v => v * L)), 0.5 * L, 0.02 * L, r * 0.5, r * 0.5, m))
      const curl = (x: number, yy: number, R: number, a0: number, s: number) => this.wire(Array.from({ length: 20 }, (_, i) => { const t = i / 19, a = a0 + s * t * Math.PI * 2.9, q = R * (1 - t * 0.85); return V((x + Math.cos(a) * q) * L, (yy + Math.sin(a) * q) * L, r * 0.62) }), r * 0.4, { m, taper: 0.3, wood: true })
      curl(0.54, 0.12, 0.15, -2.2, -1); curl(0.3, 0.02, 0.115, -0.6, 1); curl(0.78, 0.02, 0.105, 3.6, -1); this.wire([V(-0.02, -0.05, 0), V(0.14, -0.13, 0), V(0.4, -0.2, 0), V(0.68, -0.17, 0), V(1.06, -0.05, 0)].map(p => p.multiplyScalar(L)), r * 0.55, { m, taper: 0.7 })
    } else if (d === 'ginkgo') { this.fan(L * 0.92, m.clone().multiply(new THREE.Matrix4().makeRotationZ(0.22))); this.fan(L * 0.6, m.clone().multiply(new THREE.Matrix4().makeTranslation(L * 0.06, -L * 0.05, r * 0.7)).multiply(new THREE.Matrix4().makeRotationZ(-0.72))); this.bead(V(L * 0.03, -L * 0.03, r * 0.35), r * 0.95, m) }
    else if (d === 'knot') { this.knot(L * 0.33, m.clone().multiply(new THREE.Matrix4().makeTranslation(L * 0.42, 0, 0))); this.bead(V(L * 0.04, 0, 0), r * 1.1, m); this.bead(V(L * 0.82, 0, 0), r * 1.3, m); this.bead(V(L * 0.42, 0, 0), r * 0.9, m) }
    else if (d === 'crystal') { // a spray of six-sided points, each cut clean, on a bed of grains
      this.enamel(() => { for (const [a, l, w, x, z] of [[0.04, 1, 0.095, 0, 0.5], [0.42, 0.74, 0.078, 0.02, 0], [-0.36, 0.66, 0.07, 0.02, 0.2], [0.86, 0.46, 0.06, 0, -0.1], [-0.8, 0.4, 0.056, 0, 0]]) {
        const R = w * L, H = l * L, tip = R * 2.3, ps: number[] = [], P = (i: number, X: number, q: number): number[] => { const b = i * Math.PI / 3 + a * 5; return [X, Math.cos(b) * q, Math.sin(b) * q * 0.86] }, top = [H, R * 0.22, R * 0.12]
        for (let i = 0; i < 6; i++) { const c0 = H - tip * (0.82 + (i % 3) * 0.12), c1 = H - tip * (0.82 + ((i + 1) % 6 % 3) * 0.12), A = P(i, 0, R * 0.72), B = P(i + 1, 0, R * 0.72), C = P(i + 1, c1, R), D = P(i, c0, R); ps.push(...A, ...B, ...C, ...A, ...C, ...D, ...D, ...C, ...top) }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.computeVertexNormals(); this.put(g, WOOD[this.n++ % 3], m.clone().multiply(new THREE.Matrix4().makeTranslation(x * L, 0, z * r)).multiply(new THREE.Matrix4().makeRotationZ(a)))
      } }); for (const [x, y, k] of [[0.02, 0.08, 1], [0.04, -0.07, 0.9], [-0.02, 0, 1.1], [0.1, 0.17, 0.6], [0.09, -0.15, 0.55], [0.14, 0.02, 0.6]]) this.bead(V(x * L, y * L, r * 0.6), r * 0.75 * k, m)
    } else if (d === 'moons') { // five moons on one bent wire: the lit part a dome, the rest only a ring
      const T = L * 1.22, y = (x: number) => 0.16 * Math.sin(x * Math.PI) * T; this.wire(Array.from({ length: 12 }, (_, i) => V(i / 11 * T * 0.95, y(i / 11), -r * 0.5)), r * 0.42, { m, wood: true, seg: 24 })
      for (const [x, q, k] of [[0.08, 0.082, 0.45], [0.275, 0.106, 0], [0.525, 0.15, -1], [0.775, 0.106, 0], [0.97, 0.082, 0.45]]) {
        const s = x > 0.6 ? -1 : 1, R = q * T, M = m.clone().multiply(new THREE.Matrix4().makeTranslation(x * T, y(x), 0)), nu = 20, nv = 8, ps: number[] = [], ix: number[] = []
        for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const a = (i / nu - 0.5) * Math.PI, X = Math.cos(a) * (k + (1 - k) * j / nv), Y = Math.sin(a); ps.push(s * X * R, Y * R, Math.sqrt(Math.max(0, 1 - X * X - Y * Y)) * R * 0.55) }
        for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; s > 0 ? ix.push(a, a + 1, b, b, a + 1, b + 1) : ix.push(a, b, a + 1, b, b + 1, a + 1) }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setIndex(ix); g.computeVertexNormals(); this.enamel(() => this.put(g, GRASS[this.n++ % 4], M))
        this.wire(circle(36, t => V(Math.cos(t) * R, Math.sin(t) * R, 0)), r * 0.32, { closed: true, m: M, wood: true }); if (k > -1) this.wire(Array.from({ length: 10 }, (_, i) => { const a = (i / 9 - 0.5) * Math.PI; return V(s * k * Math.cos(a) * R, Math.sin(a) * R, Math.sqrt(Math.max(0, (1 - k * k) * Math.cos(a) ** 2)) * R * 0.55) }), r * 0.2, { m: M, wood: true })
      }
    } else if (d === 'filigree') {
      const sc = (x: number, y: number, R: number, s: number) => this.wire(Array.from({ length: 20 }, (_, i) => { const t = i / 19, a = t * Math.PI * 3.1, q = R * (1 - t * 0.82); return V(x + R - Math.cos(a) * q, y + s * Math.sin(a) * q, 0) }), r * 0.42, { m, taper: 0.35 })
      this.wire([V(-r * 0.5, 0, 0), V(L * 0.5, 0, 0), V(L * 0.92, 0, 0)], r * 0.36, { m, taper: 0.4 }); sc(0, 0, L * 0.24, 1); sc(0, 0, L * 0.24, -1); sc(L * 0.42, L * 0.05, L * 0.15, 1); sc(L * 0.42, -L * 0.05, L * 0.15, -1)
      for (const [x, k] of [[0.5, 1], [0.8, 0.9], [0.92, 0.65]]) this.bead(V(x * L, 0, 0), r * 0.75 * k, m)
      // the small grains sit on the outside of the scrolls, touching
      for (const [x, y, R, t, k] of [[0, 0, L * 0.24, 0.24, 0.7], [L * 0.42, L * 0.05, L * 0.15, 0.24, 0.6]]) for (const e of [1, -1]) { const a = t * Math.PI * 3.1, q = R * (1 - t * 0.82), o = q + r * (0.36 + 0.62 * k); this.bead(V(x + R - Math.cos(a) * o, e * (y + Math.sin(a) * o), 0), r * 0.75 * k, m) }
    }
  }
  leaf(l: number, m: THREE.Matrix4) {
    const gz = this.glaze, nx = 12, ny = 4, pos: number[] = [], idx: number[] = []
    for (const s of [1, -1]) for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
      const t = i / nx, w = Math.sin(Math.pow(t, 0.75) * Math.PI) * 0.24 * (1 - t * 0.15), v = j / ny * 2 - 1
      const vein = Math.cos((t * 9 - Math.abs(v) * 2.4) * 2) * 0.008 * (1 - Math.abs(v))
      pos.push(t * l, v * w * l + Math.sin(t * 2.4) * 0.06 * l, (Math.abs(v) * 0.09 + Math.sin(t * 3) * 0.07 + s * (0.02 * (1 - v * v) + 0.004) + vein * s) * l)
    }
    const o = (nx + 1) * (ny + 1)
    for (const s of [0, 1]) for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = s * o + i * (ny + 1) + j, b = a + ny + 1; s ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); g.userData.plain = 1
    this.put(g, GRASS[this.n++ % 4], m); this.glaze = false; this.wire([V(-0.05 * l, 0, 0), V(l * 0.4, Math.sin(0.96) * 0.06 * l, 0.085 * l), V(l * 0.96, 0.045 * l, 0.03 * l)], l * 0.022, { m, taper: 0.7, seg: 10 }); this.glaze = gz
  }
  chain(pts: THREE.Vector3[], r: number, closed = false) {
    if (this.metal === 'grass') { this.wire(pts, r * 0.8); return }
    const c = new THREE.CatmullRomCurve3(pts), n = Math.round(c.getLength() / (r * 2.5)), up = V(0, 0, 1), q = new THREE.Quaternion(), m = new THREE.Matrix4()
    for (let i = 0; i <= n - +closed; i++) { const t = i / n, tan = c.getTangentAt(t); q.setFromUnitVectors(V(1, 0, 0), tan); m.compose(c.getPointAt(t), q, V(1, 1, 1)); this.put(new THREE.TorusGeometry(r, r * 0.3, 5, 10).scale(1.35, 0.85, 1).rotateX(i % 2 ? Math.PI / 2 * 0.85 : 0.15), '#fff', m) }
    void up
  }
  /** Melts the parts together, one mesh for each material; with `alive`, one set for each thing that swings. */
  /** Oxide and dust stay where a cloth cannot reach: every surface looks out along its normal, and is darker the more of the piece it sees close by. */
  patina() {
    const cell = 0.0105, at = new Set<number>(), K = (x: number, y: number, z: number) => (Math.floor(x / cell) + 512) * 1048576 + (Math.floor(y / cell) + 512) * 1024 + Math.floor(z / cell) + 512, v = new THREE.Vector3()
    for (const m of this.made) { const p = (m.stone ? m.g : m.g).attributes.position; for (let i = 0; i < p.count; i++) at.add(K(p.getX(i), p.getY(i), p.getZ(i))) }
    const deep = this.finish === 'old' ? 1.25 : 1
    for (const m of this.made) {
      const c = m.g.attributes.color; if (!c || (m.of !== 'metal' && m.of !== 'enamel' && m.of !== 'pearl')) continue; const p = m.g.attributes.position, n = m.g.attributes.normal, k = m.of === 'metal' ? 1 : 0.6
      for (let i = 0; i < p.count; i++) {
        let o = 0; for (const [d, w] of [[1.7, 0.4], [2.8, 0.33], [4.2, 0.27]]) { v.set(p.getX(i) + n.getX(i) * d * cell, p.getY(i) + n.getY(i) * d * cell, p.getZ(i) + n.getZ(i) * d * cell); if (at.has(K(v.x, v.y, v.z))) o += w } if (!o) continue
        o = Math.min(0.85, o * k * deep); c.setXYZ(i, c.getX(i) * (1 - o * 0.76), c.getY(i) * (1 - o * 0.85), c.getZ(i) * (1 - o * 0.9))
      }
    }
  }
  /** Light does not reach everywhere: between links, under stones, in the corners. Every point looks round for its neighbours and is darkened by what it finds. */
  depths() {
    const h = 0.021, b = new THREE.Box3(), v = new THREE.Vector3(); for (const m of this.made) { m.g.computeBoundingBox(); b.union(m.g.boundingBox!) } b.expandByScalar(h * 6)
    const nx = Math.ceil((b.max.x - b.min.x) / h), ny = Math.ceil((b.max.y - b.min.y) / h), nz = Math.ceil((b.max.z - b.min.z) / h); if (!(nx * ny * nz < 6e6)) return; const full = new Uint8Array(nx * ny * nz), at = (x: number, y: number, z: number) => Math.floor((x - b.min.x) / h) + nx * (Math.floor((y - b.min.y) / h) + ny * Math.floor((z - b.min.z) / h))
    for (const m of this.made) { const p = m.g.attributes.position; for (let i = 0; i < p.count; i++) full[at(p.getX(i), p.getY(i), p.getZ(i))] = 1 }
    for (const m of this.made) { if (m.stone) continue; const p = m.g.attributes.position, n = m.g.attributes.normal, c = m.g.attributes.color as THREE.BufferAttribute | undefined; if (!n || !c) continue
      for (let i = 0; i < p.count; i++) { const X = n.getX(i), Y = n.getY(i), Z = n.getZ(i), x = p.getX(i), y = p.getY(i), z = p.getZ(i); let k = 0
        v.set(Y, Z, X).cross(b.min.clone().set(X, Y, Z)).normalize(); const a = v.x, d = v.y, e = v.z, A = Y * e - Z * d, D = Z * a - X * e, E = X * d - Y * a
        for (const [q, w] of [[2.3, 1.3], [4.2, 0.7]]) { if (full[at(x + X * h * q, y + Y * h * q, z + Z * h * q)]) k += w; for (let j = 0; j < 4; j++) { const f = j & 1 ? 0.75 : 0, g = j & 1 ? 0 : 0.75, s = j > 1 ? -1 : 1; if (full[at(x + (X * 0.75 + (a * f + A * g) * s) * h * q, y + (Y * 0.75 + (d * f + D * g) * s) * h * q, z + (Z * 0.75 + (e * f + E * g) * s) * h * q)]) k += w } }
        if (k < 1 && m.of === 'metal' && this.metal !== 'grass') { // nothing close by: an edge or a crown, and hands and cloth have been over it
          let bare = 0; for (const [f, g] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) if (!full[at(x + (a * f + A * g - X * 0.55) * h * 2.1, y + (d * f + D * g - Y * 0.55) * h * 2.1, z + (e * f + E * g - Z * 0.55) * h * 2.1)]) bare++
          if (bare > 1) { const s = 1 + 0.09 * (bare - 1); c.setXYZ(i, c.getX(i) * s, c.getY(i) * s, c.getZ(i) * s) } }
        const l = 1 - 0.84 * Math.min(1, k / 6) ** 0.8; if (l < 1) c.setXYZ(i, c.getX(i) * l, c.getY(i) * l * (0.94 + 0.06 * l), c.getZ(i) * l * (0.86 + 0.14 * l)) } }
  }
  done(q: number, own = false, alive = false) {
    if (!this.worn) this.patina(); this.depths()
    const g = new THREE.Group(), into = this.units.map(() => g as THREE.Object3D), by = new Map<string, THREE.BufferGeometry[]>()
    if (alive) this.units.forEach((u, i) => { if (!i) return; const o = new THREE.Group(), up = this.units[u.up]; o.position.copy(u.pivot).sub(u.up ? up.pivot : V(0, 0, 0)); const low = this.made.filter(m => m.unit === i).reduce((a, m) => { m.g.computeBoundingBox(); return Math.min(a, m.g.boundingBox!.min.y) }, u.pivot.y); o.userData.swing = { long: Math.max(0.03, u.pivot.y - low), free: u.free, seed: i * 1.7 }; into[u.up].add(o); into[i] = o })
    for (const m of this.made) { const i = alive ? m.unit : 0, p = this.units[i].pivot; if (m.stone) { const st = m.stone.mesh; if (i) st.position.sub(p); into[i].add(st) } else { const k = i + m.of; (by.get(k) ?? by.set(k, []).get(k)!).push(m.g.index ? m.g.toNonIndexed() : m.g) } }
    for (const l of by.values()) if (l.some(g => g.attributes.aPlain)) for (const g of l) if (!g.attributes.aPlain) g.setAttribute('aPlain', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)) // leaves have their own veins; the rest may be chased
    for (const [k, l] of by) { const i = parseInt(k), of = k.slice(String(i).length) as Stuff, me = new THREE.Mesh(mergeGeometries(l)!, of === 'metal' ? metalMaterial(this.metal, q, this.finish) : extra(of as 'pearl')), p = this.units[i].pivot; if (i) me.geometry.translate(-p.x, -p.y, -p.z); me.castShadow = true; me.receiveShadow = of === 'metal' && this.metal === 'grass'; into[i].add(me) }
    if (own) return g
    const b = new THREE.Box3().setFromObject(g), s = 1 / Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z), inner = new THREE.Group(); inner.add(...g.children)
    inner.scale.setScalar(s); inner.position.set(-(b.max.x + b.min.x) / 2 * s, -b.min.y * s, -(b.max.z + b.min.z) / 2 * s); const out = new THREE.Group().add(inner); if (this.posted) out.userData.post = this.lobe.clone().multiplyScalar(s).add(inner.position).toArray(); return out
  }
}
/** How far under a stone its lowest point in the middle is. */
const skinDown = (cut: Cut) => cut === 'peace' ? 0.24 : depthOf(cut)
const reaches = new Map<string, number>(), SCALE: Record<Setting, number> = { claw: 1, rim: 0.96, pearls: 0.82, lotus: 0.74, ruyi: 0.7, moongate: 0.72, unseen: 1.03 }
/** From a stone's middle down to the sole of its foot, in girdle radii. */
const footOf = (cut: Cut, k: Setting) => k === 'lotus' ? -Math.min(-Math.min(0.78, depthOf(cut) + 0.12) - dropOf(cut), -skinDown(cut) - 0.08) + 0.12 : Math.max(skinDown(cut), k === 'claw' || k === 'unseen' || k === 'moongate' ? Math.min(0.72, depthOf(cut) * 0.8 + 0.06) : Math.min(0.36, depthOf(cut) * 0.5 + 0.2)) + 0.17
const drops = new Map<Cut, number>()
/** How much lower a lotus must open so that no petal cuts the stone sitting in it. */
export function dropOf(cut: Cut) {
  let d = drops.get(cut); if (d !== undefined) return d; const lo0 = -Math.min(0.78, depthOf(cut) + 0.12)
  for (d = 0; d < 0.6; d += 0.04) { let deep = 0; for (const [len, o, up] of [[1.3, 0, 0.5], [1.62, 0.5, 0.12]]) for (let i = 0; i < 8; i++) { const a = (i + o) / 8 * Math.PI * 2, k = 0.55 + 0.45 * rimOf(cut, a), L = len * k * 1.12, rise = up + Math.abs(lo0 - d) * 0.62; for (let j = 1; j <= 10; j++) for (const v of [-0.8, 0, 0.8]) { const t = j / 10, w = Math.pow(Math.sin(Math.pow(t, 0.62) * Math.PI), 0.8) * 0.47 * (1 - 0.1 * t), X = L * Math.sin(t * 1.5), Y = v * w, Z = lo0 - d - o * 0.1 + rise * (1 - Math.cos(t * 1.75)) * 0.85 + v * v * w * 0.55; deep = Math.max(deep, sunk(cut, Math.cos(a) * X - Math.sin(a) * Y, Z, Math.sin(a) * X + Math.cos(a) * Y)) } } if (deep < 0.06) break }
  drops.set(cut, d); return d
}
function pipe(c: THREE.Curve<THREE.Vector3>, seg: number, r: number, rad: number, closed: boolean, taper: number) {
  const g = new THREE.TubeGeometry(c, seg, r, rad, closed)
  if (taper) { const p = g.attributes.position, v = V(0, 0, 0), ce = V(0, 0, 0); for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, ce); const k = 1 - taper * Math.pow(Math.abs(i / seg * 2 - 1), 3); for (let j = 0; j <= rad; j++) { const q = i * (rad + 1) + j; v.fromBufferAttribute(p, q).sub(ce).multiplyScalar(k).add(ce); p.setXYZ(q, v.x, v.y, v.z) } } }
  return g
}
/** Drawn wire. Open ends are rounded over, as a file leaves them. */
export function tube(c: THREE.Curve<THREE.Vector3>, seg: number, r: number, rad: number, closed: boolean, taper: number) {
  const g = pipe(c, seg, r, rad, closed, taper); if (closed) return g
  const p = g.attributes.position, P = Array.from(p.array), N = Array.from(g.attributes.normal.array), I = Array.from(g.index!.array), a = V(0, 0, 0), t = V(0, 0, 0), v = V(0, 0, 0)
  for (const e of [0, 1]) {
    c.getPointAt(e, a); c.getTangentAt(e, t); if (!e) t.negate(); const k = e * seg * (rad + 1), w = v.fromBufferAttribute(p, k).distanceTo(a), o = P.length / 3
    for (const [s, q] of [[1, 0], [0.72, 0.42]]) for (let j = 0; j <= rad; j++) { v.fromBufferAttribute(p, k + j).sub(a).multiplyScalar(s); const x = v.clone().normalize().multiplyScalar(s).addScaledVector(t, 0.35 + q).normalize(); v.add(a).addScaledVector(t, w * q); P.push(v.x, v.y, v.z); N.push(x.x, x.y, x.z) }
    v.copy(a).addScaledVector(t, w * 0.62); P.push(v.x, v.y, v.z); N.push(t.x, t.y, t.z); const z = P.length / 3 - 1
    for (let j = 0; j < rad; j++) { const A = o + j, B = A + rad + 1; e ? I.push(A, A + 1, B, A + 1, B + 1, B, B, B + 1, z) : I.push(A, B, A + 1, A + 1, B, B + 1, B, z, B + 1) }
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); o.setIndex(I); return o
}
export const at = (x: number, y: number, z: number, rz = 0, ry = 0, rx = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)
export const circle = (n: number, f: (a: number) => THREE.Vector3) => Array.from({ length: n }, (_, i) => f(i / n * Math.PI * 2))
