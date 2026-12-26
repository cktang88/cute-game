/** Inside a bread oven: worn bricks, coals heaped along the back and the sides, and what they do to the light. */
import * as THREE from 'three'
import { NOISE_SUMS } from '../../cafe/cup/kit.ts'
const COALS = 150
export class Coals {
  o = new THREE.Group(); private u = { uT: { value: 0 }, uOn: { value: 0 }, uFoot: { value: new THREE.Vector2(1, 1) } }; private lumps: THREE.InstancedMesh
  /** wide, deep: where the clear floor ends */
  constructor(wide: number, deep: number) {
    const fm = new THREE.MeshStandardMaterial({ roughness: 1, transparent: true }); fm.onBeforeCompile = sh => { Object.assign(sh.uniforms, this.u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=position.xz;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vH; uniform float uT,uOn; uniform vec2 uFoot; float hot; ${NOISE_SUMS}`).replace('#include <map_fragment>', `
      vec2 q=vH*vec2(.86,1.55)+(vec2(f1(vH*2.3),f1(vH*2.3+7.))-.5)*.10; q.x+=mod(floor(q.y),2.)*.5; vec2 e=min(fract(q),1.-fract(q)); float mor=smoothstep(.012,.075,min(e.x*1.16,e.y*.65)+(f1(vH*11.)-.5)*.03),bt=h1(floor(q));
      vec3 c=mix(vec3(.30,.115,.050),vec3(.42,.215,.115),bt)*(.62+.75*f1(vH*4.)); c=mix(vec3(.085,.050,.036),c,mor); c=mix(c,vec3(.44,.37,.31),smoothstep(.52,.78,f1(vH*2.1+9.))*.40); c*=mix(1.,.42,smoothstep(.45,.75,f1(vH*1.1+4.)));
      float edge=max(abs(vH.x)-${wide.toFixed(2)},-vH.y-${deep.toFixed(2)}); c=mix(c,vec3(.05,.04,.036),smoothstep(-.35,.1,edge+(f1(vH*3.)-.5)*.5)); c*=smoothstep(3.4,1.0,edge);
      float r=length(vH/uFoot); c*=mix(.10,1.,smoothstep(.86,1.02,r))*mix(.45,1.,smoothstep(.95,1.7,r)); hot=exp(-max(0.,-edge)*1.7)*(.75+.25*sin(uT*1.3+vH.x*2.)); diffuseColor.rgb=c; diffuseColor.a*=uOn;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.27,.05)*hot*.22*diffuseColor.rgb*3.;') }
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 44).rotateX(-Math.PI / 2), fm); floor.receiveShadow = true; this.o.add(floor)
    const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 0.80 + 0.16 * Math.sin(v.x * 3.1 + v.y * 2.3) + 0.12 * Math.sin(v.y * 4.7 - v.z * 3.9 + 1) + 0.05 * Math.sin(v.x * 11 + v.z * 9); v.multiplyScalar(k); v.y = Math.max(-0.7, Math.min(0.72, v.y)); p.setXYZ(i, v.x, v.y, v.z) } g.computeVertexNormals()
    const cm = new THREE.MeshStandardMaterial({ roughness: 1 }); cm.onBeforeCompile = sh => { Object.assign(sh.uniforms, this.u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vW; varying float vId;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vId=fract(float(gl_InstanceID)*.618); vW=(instanceMatrix*vec4(position,1.)).xyz;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO,vW; varying float vId; uniform float uT,uOn; float hot; ${NOISE_SUMS}`).replace('#include <map_fragment>', `
      vec2 w=vO.xz*1.7+vO.y*1.3+vId*40.; float f=f1(w*2.6),n=f1(w),up=smoothstep(-.1,.75,vO.y+(n-.5)*.7); vec3 c=mix(vec3(.030,.022,.020),vec3(.40,.35,.31),up*smoothstep(.30,.62,f)*.85); c*=smoothstep(-.05,.35,vW.y);
      float low=smoothstep(.34,-.02,vW.y+(n-.5)*.18),crack=smoothstep(.055,.0,abs(f1(w*1.4+3.)-.5))*(1.-up*.6),breathe=.70+.30*sin(uT*(.6+vId)+vId*40.); hot=(low*1.15+crack*.55*step(.35,vId))*breathe; diffuseColor.rgb=c*uOn;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=mix(vec3(.75,.055,.004),vec3(1.,.40,.07),smoothstep(.5,1.3,hot))*hot*1.25*uOn;') }
    const M = new THREE.Matrix4(), E = new THREE.Euler(), rnd = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s) }; const l = this.lumps = new THREE.InstancedMesh(g, cm, COALS)
    for (let i = 0; i < COALS; i++) { const back = i < COALS * 0.58, side = i % 2 ? 1 : -1, d = rnd(i, 1) ** 1.4 * 1.7, s = 0.15 + 0.20 * rnd(i, 2); const x = back ? (rnd(i, 3) - 0.5) * 9 : side * (wide + 0.12 + d), z = back ? -deep - 0.12 - d : -deep + rnd(i, 4) * (deep + 2.6); M.makeRotationFromEuler(E.set(rnd(i, 5) * 0.9, rnd(i, 6) * 6.3, rnd(i, 7) * 0.9)).scale(new THREE.Vector3(s * 1.25, s * (0.75 + 0.4 * rnd(i, 8)), s)).setPosition(x, s * 0.45 + d * 0.22 * rnd(i, 9), z); l.setMatrixAt(i, M) }
    l.frustumCulled = false; this.o.add(l); this.o.visible = false
  }
  /** What stands on the bricks: half its length and half its width, for the dark under it. */
  foot(x: number, z: number) { this.u.uFoot.value.set(x, z) }
  set(on: number, t: number) { this.u.uOn.value = on; this.u.uT.value = t; this.o.visible = on > 0.02; this.lumps.visible = on > 0.35 }
}
