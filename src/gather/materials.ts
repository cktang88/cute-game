/** Two materials cover everything that grows or glitters. Per-vertex aSurf picks gloss, translucency, glow and metal. */
import { fusable } from '../core/fuse.ts'
import { seeThrough, uVeil, VEIL_GLSL } from '../critters/veil.ts'
import * as THREE from 'three'
import { uniforms as U, WIND_GLSL } from '../core/uniforms.ts'
import { GAP_GLSL } from '../world/flora/material.ts'
const ENV = /* glsl */`
uniform vec3 uSunDir, uSunColor, uSkyColor, uGroundColor; uniform float uNight;
/** A tiny made-up studio: sky, bright horizon, ground, a window and the sun. */
vec3 envAt(vec3 d){
  float h = d.y; vec3 sky = mix(vec3(0.95,0.93,0.86), vec3(0.42,0.62,0.95), smoothstep(0.0,0.8,h)); vec3 gr = mix(vec3(0.62,0.55,0.36), vec3(0.10,0.12,0.08), smoothstep(0.0,-0.7,h));
  vec3 c = mix(gr, sky, smoothstep(-0.06,0.10,h));
  c += vec3(1.0,0.96,0.88) * smoothstep(0.80,0.90, dot(d, normalize(vec3(-0.55,0.62,0.55)))) * 1.6;
  c += vec3(1.0,0.9,0.7) * pow(max(dot(d, uSunDir),0.0), 90.0) * 5.0;
  return c * mix(1.0, 0.42, uNight);
}`
const wire = (s: any, o: object) => { for (const k of ['uSunDir', 'uSunColor', 'uSkyColor', 'uGroundColor', 'uNight', 'uTime', 'uWind', 'uPlayer'] as const) s.uniforms[k] = U[k]; Object.assign(s.uniforms, o) }

/** Shared by the one rock being struck right now. xyz + reach of each blow, in the rock's own space. */
export const crack = { uHits: { value: [0, 1, 2, 3, 4].map(() => new THREE.Vector4(0, 0, 0, 0)) }, uCrackGlow: { value: new THREE.Color('#ffffff') }, uHeat: { value: 0 } }
function organic(o: { /** fruit on a tree: goes when the leaves round it make way for the camera */ fade?: boolean; wind?: boolean; gold?: boolean; crack?: boolean }) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, side: THREE.DoubleSide })
  m.onBeforeCompile = s => {
    wire(s, o.crack ? crack : {})
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aSurf; varying vec4 vSurf; varying vec3 vObj; varying vec3 vWp;\n${o.wind ? WIND_GLSL : ''}${o.wind || o.fade ? '\nuniform vec4 uPlayer;' : ''}${o.fade ? GAP_GLSL : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vSurf = aSurf; vObj = position; mat4 iMat = mat4(1.0);
      #ifdef USE_INSTANCING
        iMat = instanceMatrix;
      #endif
      #ifdef USE_BATCHING
        iMat = batchingMatrix;
      #endif
      ${o.fade ? 'transformed = mix(vec3(0.0, 0.95, 0.0), transformed, smoothstep(0.1, 0.7, crownGap((modelMatrix * iMat * vec4(0.0, 0.5, 0.0, 1.0)).xyz, cameraPosition, uPlayer.xyz)));' : ''}
      vec4 w0 = modelMatrix * iMat * vec4(transformed, 1.0);
      ${o.wind ? `{ float h = max(w0.y - (modelMatrix * iMat * vec4(0.,0.,0.,1.)).y, 0.0); vec2 wd = windAt(w0.xyz) * h * 0.55;
        vec2 away = w0.xz - uPlayer.xz; float dp = length(away); float push = smoothstep(uPlayer.w + 0.35, 0.1, dp) * step(abs(w0.y - uPlayer.y), 1.6); wd += away / max(dp, 0.05) * push * min(h, 0.5) * 0.5;
        mat3 lin = mat3(modelMatrix * iMat); float sc = dot(lin[0], lin[0]); vec3 dl = transpose(lin) * vec3(wd.x, -length(wd) * 0.25, wd.y) / sc; transformed += dl; }` : ''}
      vWp = w0.xyz;`)
    // thin petals seen from behind: push the shadow lookup towards the light, never away from it, or they speckle themselves
    s.vertexShader = s.vertexShader.replace('#include <shadowmap_vertex>', `#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0\n      if (aSurf.y > 0.03) { vec3 sn = inverseTransformDirection(transformedNormal, viewMatrix); transformedNormal *= sign(dot(sn, uSunDir) + 1e-4); worldPosition.xyz += uSunDir * 0.11; }\n#endif\n#include <shadowmap_vertex>`).replace('#include <common>', '#include <common>\nuniform vec3 uSunDir;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vSurf; varying vec3 vObj; varying vec3 vWp; uniform float uTime;\n${o.crack ? 'uniform vec4 uHits[5]; uniform vec3 uCrackGlow; uniform float uHeat;' : ''}\n${ENV}
      float oh(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float on(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f); return mix(mix(mix(oh(i),oh(i+vec3(1,0,0)),f.x),mix(oh(i+vec3(0,1,0)),oh(i+vec3(1,1,0)),f.x),f.y),mix(mix(oh(i+vec3(0,0,1)),oh(i+vec3(1,0,1)),f.x),mix(oh(i+vec3(0,1,1)),oh(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float g1 = on(vObj*22.0), g2 = on(vObj*70.0); diffuseColor.rgb *= 1.0 + (g1-0.5)*0.16*(1.0-vSurf.w) + (g2-0.5)*0.12*(1.0-vSurf.x)*step(vSurf.y,0.03);
        float rk = step(0.11,vSurf.x)*step(vSurf.x,0.21)*step(vSurf.y,0.03)*step(vSurf.w,0.05); if (rk > 0.5) { vec3 rp = vObj + (on(vObj*4.0)-0.5)*0.25; float fis = smoothstep(0.035,0.0,abs(on(rp*4.6)-0.5))*smoothstep(0.45,0.6,on(rp*2.3+7.0)); // fissures and flecks in stone
          diffuseColor.rgb *= (1.0-0.55*fis)*(0.86+0.28*on(vObj*vec3(46.0,58.0,46.0)))*(1.0+0.3*smoothstep(0.72,0.8,on(vObj*31.0+3.0))); }
        diffuseColor.rgb = max(mix(vec3(dot(diffuseColor.rgb, vec3(0.3,0.59,0.11))), diffuseColor.rgb, 1.16), 0.0) * 0.78 * (1.0 - 0.6*vSurf.w); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.92, 0.2, clamp(vSurf.x,0.0,1.0));')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.w * 0.35;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float mt = smoothstep(0.21, 0.13, vSurf.x) * step(vSurf.y, 0.03) * step(vSurf.w, 0.05) * smoothstep(0.03, 0.008, length(fwidth(vWp))); if (mt > 0.01) { // grain of stone, soil and old timber
        float hb = (on(vObj*15.0)*0.016 + on(vObj*vec3(38.0,30.0,38.0))*0.009 + abs(on(vObj*7.0+3.0)-0.5)*0.034) * mt * (0.12 + 0.9*step(vSurf.x, 0.06) + 1.98*step(0.11, vSurf.x)); vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float dt = dot(px, r1);
        vec3 gd = sign(dt) * (dFdx(hb)*r1 + dFdy(hb)*r2); normal = normalize(abs(dt)*normal - gd); } }`)
      .replace('#include <emissivemap_fragment>', `{
        vec3 Nw = inverseTransformDirection(normal, viewMatrix), Vw = normalize(isOrthographic ? vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]) : cameraPosition - vWp);
        float fr = pow(1.0 - clamp(dot(Nw, Vw), 0.0, 1.0), 3.0), day = mix(1.0, 0.16, uNight);
        vec3 env = envAt(reflect(-Vw, Nw));
        totalEmissiveRadiance += env * (0.03 + 0.42*fr) * vSurf.x * vSurf.x * 0.7 * day;                       // sheen of the sky on skins
        totalEmissiveRadiance += env * env * diffuseColor.rgb * vSurf.w * 1.9;                                       // metal
        float back = max(dot(-Nw, uSunDir), 0.0), through = pow(max(dot(-Vw, uSunDir), 0.0), 3.0);
        totalEmissiveRadiance += diffuseColor.rgb * uSunColor * vSurf.y * (back*0.34 + through*0.5 + 0.05) * day; // light through petals and leaves
        ${o.fade ? 'totalEmissiveRadiance += diffuseColor.rgb * mix(mix(0.16, 0.5, smoothstep(4.0, 14.0, length(vViewPosition))), 0.05, uNight); // hung fruit keeps its colour in the shade' : ''}
        totalEmissiveRadiance += diffuseColor.rgb * vSurf.z * (0.35 + 0.75*uNight) * (0.9 + 0.1*sin(uTime*1.7 + vObj.y*5.0));
        ${o.crack ? `{ float line = 0.0, core = 0.0, dark = 0.0, ps = length(fwidth(vObj)) * 0.8, me = (on(vObj*8.0)-0.5)*0.030 + (on(vObj*21.0)-0.5)*0.011; // meander is a distance, not an angle, so lines never curl into loops
          for (int i=0;i<5;i++) { if (uHits[i].w < 0.02) continue; vec3 hd = vObj - uHits[i].xyz, hn = normalize(uHits[i].xyz - vec3(0.0,0.25,0.0)), tu = normalize(cross(hn, vec3(0.13,1.0,0.21))), tv = cross(hn, tu); // fissures that run out from the blow and taper
            float rr = length(hd), tp = 1.0 - rr/(uHits[i].w*1.15); if (tp <= 0.0) { continue; } float th = atan(dot(hd,tv), dot(hd,tu))/6.2832 + me/max(rr,0.12) + float(i)*0.21;
            float a1 = abs(fract(th*5.0)-0.5)/5.0*6.2832*rr, a2 = abs(fract(th*11.0+0.3)-0.5)/11.0*6.2832*rr + 0.02*step(rr, uHits[i].w*0.3); float w0 = (0.012 + 0.024*uHeat)*tp, w = max(w0, ps*1.5), thin = min(1.0, w0/(ps*1.5));
            line = max(line, max(smoothstep(w, w*0.25, a1), smoothstep(w*0.7, w*0.1, a2)*0.6*smoothstep(0.35,0.7,tp))*thin*smoothstep(0.0,0.2,tp)); dark = max(dark, smoothstep(w*2.6, w, a1)*tp*thin); core = max(core, exp(-rr*rr*55.0)); }
          diffuseColor.rgb *= 1.0 - 0.7*dark; totalEmissiveRadiance += uCrackGlow * (line*(0.9+3.0*uHeat) + core*uHeat*1.6 + dark*uHeat*0.35) + vec3(1.0,0.9,0.8)*core*line*uHeat*2.0; }` : ''}
        ${o.gold ? `float gl = pow(1.0 - clamp(dot(Nw, Vw), 0.0, 1.0), 2.6); float sw = smoothstep(0.93,1.0, sin(dot(vWp, vec3(2.2,3.0,1.1)) * 2.0 - uTime*2.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0,0.72,0.22), 0.06 + gl*0.8); totalEmissiveRadiance += vec3(1.0,0.50,0.07) * (gl*0.8 + sw*0.22) * mix(1.0,0.55,uNight);` : ''}
      }`)
  }
  m.customProgramCacheKey = () => `mossgather-${!!o.fade}-${!!o.wind}-${!!o.gold}-${!!o.crack}`
  return m
}
/** Small still meshes of it are drawn together (core/fuse.ts); its vertex code knows batchingMatrix. */
export const plantMat = fusable(seeThrough(organic({}))), plantWindMat = organic({ wind: true }), goldMat = organic({ gold: true }), crackMat = seeThrough(organic({ crack: true }))
const onTree = new Map<THREE.Material, THREE.Material>([[plantMat, organic({ fade: true })], [goldMat, organic({ fade: true, gold: true })]])
/** The same material for something that hangs in a tree. */
export const hanging = (m: THREE.Material) => onTree.get(m) ?? m

/** Gems. aSurf = kind (0 facet, 1 amber, 2 moonstone, 3 opal), depth, sparkle, facet seed. Opaque, so no sorting trouble. */
export const gemMat = new THREE.ShaderMaterial({
  vertexColors: true, fog: true, side: THREE.DoubleSide,
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uSunDir: U.uSunDir, uSunColor: U.uSunColor, uSkyColor: U.uSkyColor, uGroundColor: U.uGroundColor, uNight: U.uNight, uTime: U.uTime, uVeil },
  vertexShader: /* glsl */`
    attribute vec4 aSurf; varying vec4 vSurf; varying vec3 vN, vWp, vC, vO, vNo; varying float vSeed;
    #include <fog_pars_vertex>
    #include <batching_pars_vertex>
    void main(){
      #include <batching_vertex>
      vSurf = aSurf; vC = color; vO = position; vNo = normal; vec3 transformed = position; mat4 iMat = mat4(1.0);
      #ifdef USE_INSTANCING
        iMat = instanceMatrix;
      #endif
      #ifdef USE_BATCHING
        iMat = batchingMatrix;
      #endif
      vec4 w = modelMatrix * iMat * vec4(position,1.0); vWp = w.xyz; vN = normalize(mat3(modelMatrix * iMat) * normal); vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: /* glsl */`
    varying vec4 vSurf; varying vec3 vN, vWp, vC, vO, vNo; uniform float uTime;
    #include <common>
    #include <fog_pars_fragment>
    ${ENV}
    vec3 vViewPosition;
    ${VEIL_GLSL}
    float h1(vec3 p){ p = fract(p*vec3(0.1031,0.1030,0.0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); }
    vec3 h33(vec3 p){ return vec3(h1(p), h1(p+17.1), h1(p+41.7)); }
    float ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f); return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); }
    vec3 cell(vec3 p, out float edge){ vec3 i = floor(p), f = fract(p), id = i; float a = 9.0, b = 9.0; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g = vec3(x,y,z); vec3 r = g + h33(i+g) - f; float d = dot(r,r); if(d<a){ b=a; a=d; id=i+g; } else if(d<b) b=d; } edge = sqrt(b)-sqrt(a); return h33(id+3.7); }
    vec3 inside(vec3 d, vec3 n){ // one refracted bounce off a hidden back facet
      vec3 q = floor(d*3.1 + vO*2.4 + 9.0); vec3 fn = normalize(h33(q) - 0.5); vec3 r = reflect(d, fn); return envAt(r) * (0.35 + 0.95*h1(q+5.0)); }
    vec3 hue(float t){ return 0.55 + 0.45*cos(6.2831*(t + vec3(0.0,0.33,0.67))); }
    void main(){
      vViewPosition = -(viewMatrix * vec4(vWp, 1.0)).xyz; veil(); // opens between the lens and the hero, like all that is built
      vec3 V = normalize(cameraPosition - vWp), N = normalize(vN); if(!gl_FrontFacing) N = -N; float nv = clamp(dot(N,V),0.0,1.0), fr = 0.05 + 0.95*pow(1.0-nv,4.0), light = mix(1.0,0.5,uNight);
      vec3 R = reflect(-V,N), H = normalize(V + uSunDir), base = vC, col; float kind = vSurf.x;
      if (kind < 0.5) {
        vec3 a = refract(-V,N,1.0/1.52), b = refract(-V,N,1.0/1.58), c = refract(-V,N,1.0/1.65);
        vec3 ins = vec3(inside(a,N).r, inside(b,N).g, inside(c,N).b);
        float veil = ns(vO*7.0)*0.6 + ns(vO*19.0)*0.4;
        vec3 deep = base*base*0.55, lit = base*1.15 + 0.10;
        col = mix(deep, lit, clamp(ins*0.62 + (1.0-nv)*0.15, 0.0, 1.0)) + base*ins*0.34;
        col += base * smoothstep(0.52,0.85,veil) * 0.22;                     // inclusions
        col *= 0.9 + 0.2*vSurf.w;                                            // each facet its own value
        // depth: healed cracks and cloudy veils that sit behind the surface and slide as you walk round
        vec3 far1 = vO + a*0.10, far2 = vO + a*0.24; float w1 = ns(far1*6.0), w2 = ns(far2*4.0 + 7.0);
        float crack1 = smoothstep(0.035, 0.0, abs(w1 - 0.5)) * smoothstep(0.45,0.7,ns(far1*3.0+3.0)), crack2 = smoothstep(0.05, 0.0, abs(w2 - 0.47)) * smoothstep(0.4,0.7,ns(far2*2.5));
        col += (base*0.6 + 0.4) * (crack1*0.5 + crack2*0.28); col = mix(col, deep*0.55, smoothstep(0.5,0.75,w2)*0.4*nv);
        float core = pow(nv, 2.2) * (0.35 + 0.65*ns(far2*5.0 + 2.0)); col += (base*1.3 + 0.12) * core * (0.42 + 0.35*uNight);  // a hot heart
        col += base * pow(max(dot(-N,uSunDir),0.0),1.5) * 0.35 * uSunColor; col += base * pow(nv, 3.0) * 0.42; // lit from within
      } else if (kind < 1.5) {
        float d = pow(nv,0.7); float swirl = ns(vO*vec3(4.0,7.0,4.0) + ns(vO*3.0)*2.0);
        col = mix(vec3(0.42,0.08,0.005), base*vec3(1.0,0.72,0.5), d*0.55 + swirl*0.4) ; col += vec3(1.0,0.55,0.12)*pow(max(dot(refract(-V,N,0.65),uSunDir)*0.5+0.5,0.0),4.0)*0.45;
        col += vec3(1.0,0.8,0.4)*smoothstep(0.74,0.95,ns(vO*13.0))*0.22; col += base*(1.0-smoothstep(-0.1,0.9,vNo.y))*0.35;
      } else if (kind < 2.5) {
        vec3 L = normalize(vec3(-0.35,0.75,0.5)); float s = pow(clamp(dot(normalize(N + refract(-V,N,0.66)*0.35), L),0.0,1.0), 2.2); float b2 = pow(clamp(dot(N, normalize(V*0.8 + vec3(0.25,0.5,0.0))),0.0,1.0), 5.0);
        col = base*vec3(0.36,0.42,0.52)*(0.55 + 0.45*nv) + vec3(0.12,0.38,1.0)*b2*0.85 + vec3(0.72,0.86,1.0)*s*0.34 + vec3(1.0,0.86,0.72)*pow(1.0-nv,2.0)*0.22 + ns(vO*6.0)*0.05; col += vec3(0.35,0.5,0.9)*uNight*0.5*b2;
      } else {
        float e; vec3 id = cell(vO*7.5 + refract(-V,N,0.66)*0.9, e); float e2; vec3 id2 = cell(vO*15.0 - V*0.7 + 4.0, e2);
        float t = id.x + dot(V, id-0.5)*0.9, on1 = smoothstep(0.25,0.8, sin(6.28*(id.y + dot(V,id.zxy-0.5)*0.8))*0.5+0.5), on2 = smoothstep(0.5,0.9, sin(6.28*(id2.y + dot(V,id2.zxy-0.5)))*0.5+0.5);
        vec3 fire = mix(vec3(1.0,0.28,0.10), hue(t*0.75+0.02), 0.62);
        col = base*vec3(0.62,0.34,0.26)*(0.6+0.4*nv); fire = pow(fire, vec3(1.8)); col = mix(col, fire*1.15, on1*smoothstep(0.0,0.16,e)*0.85) + pow(hue(id2.x+0.1), vec3(2.0))*on2*0.3; col = mix(col, vec3(0.95,0.36,0.12), 0.14) + vec3(1.0,0.45,0.15)*pow(1.0-nv,2.5)*0.4;
      }
      col = max(mix(vec3(dot(col, vec3(0.3,0.59,0.11))), col, 1.28), 0.0) * 0.74;
      col = col*light + envAt(R)*fr*0.62*light + uSunColor*pow(max(dot(N,H),0.0), 160.0)*1.8*(1.0-0.7*uNight);
      // sparkle: tiny flakes that catch the eye as it moves
      vec3 sp = floor(vO*26.0); float tw = h1(sp + floor(V*9.0)*7.0); vec2 sf = fract(vO.xy*26.0 + vO.z*13.0)-0.5; col += vec3(1.0,0.97,0.9) * step(0.985, tw) * smoothstep(0.35,0.0,length(sf)) * 2.6 * vSurf.z;
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
})
