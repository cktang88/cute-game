import * as THREE from 'three'
import type { Body } from './body.ts'
import type { Persona } from './personas.ts'
import { B } from './species.ts'

/** Two glossy domes with an iris that sits behind the surface, painted lids, and catch lights. */
export function eyeGeometry(b: Body, who: Persona) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [], R = 14, S = 40, asp = b.def.eye.asp ?? 1.04
  const parts: [number, boolean][] = [] // eyeball, lashes, eyeball, lashes: the simpler copy may thin the balls, never the lashes
  b.eyes.map(e => ({ ...e, r: e.r * who.eye })).forEach((e, s) => {
    parts.push([idx.length, false])
    const rt = new THREE.Vector3(0, 1, 0).cross(e.n).normalize(), up = e.n.clone().cross(rt), o = pos.length / 3, q = new THREE.Vector3(), n = new THREE.Vector3()
    for (let i = 0; i <= R; i++) for (let j = 0; j < S; j++) {
      const t = Math.sin(i / R * Math.PI / 2), a = j / S * Math.PI * 2, u = Math.cos(a) * t, v = Math.sin(a) * t, h = Math.sqrt(Math.max(0, 1 - t * t))
      q.copy(e.p).addScaledVector(rt, u * e.r).addScaledVector(up, v * e.r * asp).addScaledVector(e.n, h * e.r * 0.4); n.copy(e.n).multiplyScalar(h / 0.4 + 0.02).addScaledVector(rt, u).addScaledVector(up, v / asp).normalize()
      pos.push(q.x, q.y, q.z); nor.push(n.x, n.y, n.z); uv.push(u, v, s ? -1 : 1); si.push(B.head, 0, 0, 0); sw.push(1, 0, 0, 0)
      if (i < R) { const j2 = (j + 1) % S; idx.push(o + i * S + j, o + (i + 1) * S + j, o + (i + 1) * S + j2, o + i * S + j, o + (i + 1) * S + j2, o + i * S + j2) }
    }
    parts.push([idx.length, true])
    if (who.lashes) for (const [at, L] of [[0.6, 0.22], [0.3, 0.3]]) { // three lashes off the outer corner. An aEye.z past 2 means lash
      const q0 = s ? Math.PI - at : at, o2 = pos.length / 3, P = (a: number, k: number, h: number) => { q.copy(e.p).addScaledVector(rt, Math.cos(a) * e.r * k).addScaledVector(up, Math.sin(a) * e.r * asp * k).addScaledVector(e.n, h * e.r); pos.push(q.x, q.y, q.z); nor.push(e.n.x, e.n.y, e.n.z); uv.push(0, 0, 3); si.push(B.head, 0, 0, 0); sw.push(1, 0, 0, 0) }
      const w = 0.075; P(q0 - w, 0.93, 0.2); P(q0 + w, 0.93, 0.2); P(q0 + (s ? -0.16 : 0.16), 1 + L, 0.34); idx.push(o2, o2 + 1, o2 + 2, o2, o2 + 2, o2 + 1) }
  })
  const g = new THREE.BufferGeometry(), a = (n: string, v: number[], s: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(v, s))
  a('position', pos, 3); a('normal', nor, 3); a('aEye', uv, 3); a('skinWeight', sw, 4); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setIndex(idx); g.userData.parts = parts; return g
}
export const createFaceUniforms = () => ({
  uIris: { value: new THREE.Color() }, uLid: { value: new THREE.Color() }, uGaze: { value: new THREE.Vector2() }, uPupil: { value: 0.5 },
  /** upper lid, lower lid (0 open .. 1 shut), tilt (+ worried, - cross) */ uLids: { value: new THREE.Vector3(0.06, 0, 0) }, uRound: { value: 0 }, /** two front teeth */ uTeeth: { value: 0 },
  /** straight lid, upright pupil, light in the iris */ uWho: { value: new THREE.Vector3(0, 0, 1) },
  /** curve, open, width, smirk */ uMouth: { value: new THREE.Vector4(0.6, 0, 1, 0) }, uLip: { value: new THREE.Color('#2a1614') },
})
export type FaceUniforms = ReturnType<typeof createFaceUniforms>
export function eyeMaterial(u: FaceUniforms) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.07 })
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aEye; varying vec3 vEye; varying vec3 vRt; varying vec3 vUp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEye = aEye;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec3 n0 = normalize(vec3(aEye.z * .3, 0., 1.)); vec4 r = vec4(normalize(vec3(n0.z, 0., -n0.x)), 0.), w = vec4(0., 1., 0., 0.);
        #ifdef USE_SKINNING
          r = bindMatrixInverse * skinMatrix * bindMatrix * r; w = bindMatrixInverse * skinMatrix * bindMatrix * w;
        #endif
        vRt = normalize((modelViewMatrix * r).xyz); vUp = normalize((modelViewMatrix * w).xyz); }`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec3 uIris, uLid, uLids, uWho; uniform vec2 uGaze; uniform float uPupil, uRound; varying vec3 vEye; varying vec3 vRt; varying vec3 vUp; float lidM; float lashM;`)
      .replace('#include <color_fragment>', /* glsl */`
        vec2 e = vEye.xy; vec3 vd = normalize(vViewPosition); vec2 view = vec2(dot(vd, vRt), dot(vd, vUp));
        float dome = sqrt(max(0., 1. - dot(e, e)));
        vec2 ip = e - uGaze * .2 - view * .12 * dome; // iris lies below the wet surface
        float r = length(ip) / .9, rp = length(ip * vec2(1. + 1.15 * uWho.y, 1. - .22 * uWho.y)) / .9, a = atan(ip.y, ip.x), px = fwidth(r) * 1.3 + .008;
        float fib = .5 + .5 * sin(a * 23. + sin(a * 7.) * 2.); fib = mix(fib, .5 + .5 * sin(a * 41. + 1.7), .4);
        float pr = uPupil; float pup = smoothstep(pr + .05 + px, pr - .03, rp);
        vec3 ir = mix(uIris, vec3(dot(uIris, vec3(.33))) * vec3(1.15, .95, .8), .15); vec3 c = ir * (.5 + .3 * fib * smoothstep(.25, .8, r));
        float low = smoothstep(.25, -.75, ip.y + .25 * abs(ip.x)); c *= 1.05 + 3. * low * low; c = mix(vec3(dot(c, vec3(.3, .6, .1))), c, .86); c += uIris * low * smoothstep(1.05, .5, r) * .9; // light pooling low in the iris
        c *= min(uWho.z, 2.4); c = mix(c, uIris * .12, smoothstep(mix(.8, .92, step(1.5, uWho.z)), 1., r)); c = mix(c, vec3(.012, .008, .008) + uIris * low * low * 1.9, pup);
        c = mix(c, vec3(.32, .29, .27), smoothstep(1. - px, 1. + px, r) * .55);
        c *= .5 + .5 * smoothstep(.95, .1, e.y + .2 * abs(e.x));
        // lids: two soft curves that meet a little below the middle
        float sx = e.x * vEye.z; // toward the outside of the face
        float arch = 1. - e.x * e.x * .62 * (1. - uWho.x * .85), top = mix(1.02, -.24, uLids.x) , bot = mix(-1.04, -.2, uLids.y);
        float up = top * (top > 0. ? arch : 1.) - (top <= 0. ? (1. - arch) * -.55 : 0.) - uLids.z * sx * .5, lo = -1.04 + uLids.y * (1.06 - .95 * e.x * e.x); // a smiling lid arches upward; curved the other way it is an eye bag
       
        float fw = fwidth(e.y) + .004;
        float shut = smoothstep(.0, .06, uLids.x + uLids.y - .02);
        lidM = max(smoothstep(up - fw, up + fw, e.y), smoothstep(lo + fw, lo - fw, e.y) * step(.01, uLids.y));
        lashM = max(smoothstep(.1, .04, abs(e.y - up)) * smoothstep(.0, .2, uLids.x), smoothstep(.07, .02, abs(e.y - lo)) * smoothstep(.02, .3, uLids.y));
        c *= 1. - .55 * smoothstep(up - .34, up, e.y) ;
        if (uLids.y > .01 && e.y < lo - .035 && uLids.x + uLids.y < .9) discard; /* the cheek pushes up from below: it is the fur itself that shows, not a painted lid */ vec3 lc = uLid * (.8 + .3 * dome) * (.82 + .3 * (.5 + .5 * sin(e.x * 58. + sin(e.y * 21.) * 2.)) * (.6 + .4 * sin(e.y * 37. + e.x * 9.))) * mix(.72, 1.08, smoothstep(0., .22, abs(e.y - up))); lc *= 1. - .3 * uWho.x * smoothstep(.09, .02, abs(e.y - up - .2 - .1 * (1. - e.x * e.x))); c = mix(c, lc, lidM); c = mix(c, vec3(.03, .015, .015), lashM * .92);
        c *= 1. - .75 * smoothstep(.9, 1., length(e)) * (1. - lidM * .5);
        if (uRound > .01) { // eyes shut with delight: only one dark arch is drawn (1 upward, 2 a blink or sleep), and the fur of the face shows round it
          float ar = uRound > 1.5 ? -.42 + .5 * e.x * e.x : .3 - .62 * e.x * e.x, ln = smoothstep(.15, .1, abs(e.y - ar) + .05 * e.x * e.x) * smoothstep(.9, .8, abs(e.x)); if (uRound > .5) { if (ln < .5) discard; c = vec3(.035, .018, .016); lidM = 1.; lashM = 1.; } }
        if (vEye.z > 2.) { c = vec3(.03, .015, .015); lidM = 1.; lashM = 1.; }
        diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.07, .85, max(lidM, lashM));')
      .replace('#include <opaque_fragment>', /* glsl */`{
        float wet = (1. - lidM) * (1. - lashM); vec3 amb = reflectedLight.indirectDiffuse / max(diffuseColor.rgb, vec3(.01)), key = vec3(0.);
        #if NUM_SUN_LIGHTS > 0
          key = sunLights[0].color * .2;
        #elif NUM_DIR_LIGHTS > 0
          key = directionalLights[0].color * .2;
        #endif
        vec3 L = clamp(amb * .55 + key * .16, vec3(.55), vec3(1.6));
        vec2 k = e - view * .3; // the reflections slide against the iris as you move
        float q = 1.45 * smoothstep(.29, .2, length((k - vec2(-.25, .35)) * vec2(1., .88)));
        q += .8 * smoothstep(.13, .09, length(k - vec2(.3, -.36)));
        float sky = smoothstep(.05, .95, k.y) * smoothstep(1., .72, length(e)) * .16;
        float rim = pow(1. - saturate(dot(normal, vd)), 3.) * .22;
        outgoingLight += wet * L * (q * 1.15 + (sky + rim) * vec3(.75, .88, 1.)); if (vEye.z > 2.) outgoingLight = vec3(.02, .01, .01); }
        #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'critter-eye23'; return m
}
/** A patch of skin under the nose that the mouth is drawn on. */
export function mouthGeometry(b: Body) {
  const m = b.def.mouth, W = m.w * 1.9, H = m.wide ? m.w * 0.85 : m.w * 1.55, nx = 26, ny = 18, pos: number[] = [], nor: number[] = [], uv: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [], ok: boolean[] = []
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx * 2 - 1, v = j / ny * 2 - 1, x = u * W * (m.wide ? 1 : 1), y = m.y + v * H, h = b.field.ray([x * 1.6, y - 0.03, 0.75], [-x * 0.6 / 0.5, 0.03 / 0.5, -1].map((q, _, a) => q / Math.hypot(...a)) as any)
    const p = h?.p ?? [x, y, 0], n = h?.n ?? [0, 0, 1]; ok.push(!!h && n[2] > 0.05)
    pos.push(p[0] + n[0] * 0.0065, p[1] + n[1] * 0.0065, p[2] + n[2] * 0.0065); nor.push(...n); uv.push(u * W / m.w, v * H / m.w); si.push(B.head, 0, 0, 0); sw.push(1, 0, 0, 0)
    if (i && j) { const q = j * (nx + 1) + i, A = q - nx - 2, C = q - nx - 1, D = q - 1; if (ok[q] && ok[A] && ok[C] && ok[D]) idx.push(A, C, q, A, q, D) }
  }
  const g = new THREE.BufferGeometry(), a = (n: string, v: number[], s: number) => g.setAttribute(n, new THREE.Float32BufferAttribute(v, s))
  a('position', pos, 3); a('normal', nor, 3); a('aM', uv, 2); a('skinWeight', sw, 4); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setIndex(idx); return g
}
export function mouthMaterial(u: FaceUniforms, wide: boolean) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.5, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aM; varying vec2 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = aM;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${wide ? '#define WIDE\n' : ''}uniform vec4 uMouth; uniform float uTeeth; uniform vec3 uLip; varying vec2 vM;`)
      .replace('#include <color_fragment>', /* glsl */`
        vec2 p = vM; p.y -= uMouth.w * p.x * .18; float w = uMouth.z, x = abs(p.x) / w, aa = fwidth(p.y) + .012;
        #ifdef WIDE
          float curve = (x * x * .34 - .1) * uMouth.x; float th = .05 + .012 * sin(x * 3.1); float phil = 0.; float drop = uMouth.y * 1.05 * sqrt(max(0., 1. - x * x));
        #else
          // the soft w of an animal's lip: two little hammocks hung from the nose
          float ham = -.2 * sin(min(x, 1.) * 3.14159) ; float curve = mix(-.24 * x * x + .06, ham + .1 * x * x, smoothstep(-.6, .5, uMouth.x)) + max(0., uMouth.x) * .2 * x * x; float th = .072;
          float phil = smoothstep(th + aa, th - aa, abs(p.x)) * step(0., p.y - curve) * smoothstep(.62, .5, p.y); float drop = uMouth.y * .95 * sqrt(max(0., 1. - min(1., x * x * 1.7)));
        #endif
        float ends = smoothstep(1.03, .9, x);
        float line = smoothstep(th + aa, th - aa, abs(p.y - curve)) * ends;
        float lo = curve - drop; float inside = smoothstep(curve + aa, curve - aa, p.y) * smoothstep(lo - aa, lo + aa, p.y) * step(.02, uMouth.y) * step(x, 1.);
        float lip = smoothstep(th + aa, th - aa, abs(p.y - lo)) * step(.02, drop);
        float al = max(max(line, phil * .9), max(inside, lip)); 
        float tng = smoothstep(.36, .3, length(vec2(p.x / w * .9, (p.y - lo) / max(.2, drop * 1.6)))) * inside;
        vec3 c = mix(uLip, vec3(.2, .03, .035), inside * (1. - lip) * (1. - line)); c = mix(c, vec3(.72, .24, .24), tng * (1. - lip));
        float sh = smoothstep(th + .16, th, abs(p.y - curve + .05)) * smoothstep(1.15, .7, x) * .3; 
        if (uTeeth > .5) { float ax = abs(p.x) / uTeeth, bx = max(abs(ax - .155) - .115, abs((p.y + .01) / uTeeth + .15) - .15), tt = smoothstep(aa, -aa, bx) * step(p.y, curve - .03), ed = smoothstep(.055 + aa, .02, bx) * step(p.y, curve); al = max(al, ed * .45); c = mix(c, vec3(1.25, 1.2, 1.1), tt); al = max(al, tt); } // two front teeth, hanging from the lip
        diffuseColor = vec4(c, max(al * .96, sh));`)
  }
  m.customProgramCacheKey = () => 'critter-mouth9' + wide; return m
}
