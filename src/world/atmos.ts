/**
 * Air and light that every material shares, without any material having to know.
 * Patches three's own shader chunks once, so stock Standard/Lambert/Phong/Toon materials (and ShaderMaterials with
 * fog:true or lights:true) get aerial perspective, drifting cloud shadows, soft far shadows and bounced light.
 * Import this before any material compiles.
 */
import * as THREE from 'three'

/** vec4 x 8. A Float32Array survives UniformsUtils.clone by reference, which is what keeps it global. */
export const atmos = new Float32Array(32); atmos[20] = 13.95; atmos[21] = 14.25 // the first morning opens with home in the sun and shade across the near lawn
export const atmosUniform = { value: atmos }
/* 0 key light dir, cloud shadow strength | 1 haze colour toward the sun, its strength | 2 horizon fog colour, distance density
   3 high fog colour, height-fog density | 4 height falloff, base height, on, night | 5 cloud offset xz, scale, coverage | 6 far-shadow start, end, -, - */

export const ATMOS_GLSL = /* glsl */`
#ifndef ATMOS
#define ATMOS
uniform vec4 uAtmos[8];
float aHash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float aNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(aHash(i), aHash(i+vec2(1,0)), f.x), mix(aHash(i+vec2(0,1)), aHash(i+vec2(1,1)), f.x), f.y); }
/** 1 in the open, less under a drifting cloud. */
float cloudShade(vec3 wp){
  if (uAtmos[0].w <= 0.) return 1.;
  vec2 p = (wp.xz + uAtmos[0].xz / max(uAtmos[0].y, .3) * (300. - wp.y)) * uAtmos[5].z + uAtmos[5].xy;
  float n = aNoise(p) * .68 + aNoise(p * 2.3 + 7.) * .32;
  return 1. - uAtmos[0].w * smoothstep(uAtmos[5].w, uAtmos[5].w + .2, n);
}
/** Aerial perspective: rgb inscatter and per-channel transmittance. */
void airAlong(vec3 cam, vec3 wp, out vec3 T, out vec3 I){
  vec3 v = wp - cam; float d = length(v); v /= max(d, 1e-3);
  float b = uAtmos[4].x, k = v.y * b; k = abs(k) < 1e-5 ? 1e-5 : k;
  float hd = uAtmos[3].w * exp(-(cam.y - uAtmos[4].y) * b) * clamp((1. - exp(-clamp(d * k, -30., 30.))) / k, 0., 6000.) * (.45 + 1.25 * smoothstep(.25, .8, aNoise(wp.xz * .0075 + uAtmos[5].xy * .6)));
  float dd = uAtmos[2].w * max(0., d - 18.);
  T = exp(-dd * vec3(.72, 1., 1.32) - hd);
  float s = max(dot(v, uAtmos[0].xyz), 0.);
  I = mix(uAtmos[2].rgb, uAtmos[3].rgb, clamp(v.y * 2.2, 0., 1.));
  I = mix(I, uAtmos[1].rgb, clamp(uAtmos[1].w * (pow(s, 5.) * .75 + pow(s, 28.) * .5), 0., .92));
}
vec3 applyAir(vec3 c, vec3 cam, vec3 wp){ if (uAtmos[4].z < .5) return c; vec3 T, I; airAlong(cam, wp, T, I); return c * T + I * (1. - T); }
#endif
`

const C = THREE.ShaderChunk as Record<string, string>
C.fog_pars_vertex = /* glsl */`
#ifdef USE_FOG
varying float vFogDepth; varying vec3 vFogWorld;
#endif`
C.fog_vertex = /* glsl */`
#ifdef USE_FOG
vFogDepth = -mvPosition.z; vFogWorld = transpose(mat3(viewMatrix)) * (mvPosition.xyz - viewMatrix[3].xyz);
#endif`
C.fog_pars_fragment = /* glsl */`
#ifdef USE_FOG
uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogWorld;
#ifdef FOG_EXP2
uniform float fogDensity;
#else
uniform float fogNear; uniform float fogFar;
#endif
${ATMOS_GLSL}
#endif`
C.fog_fragment = /* glsl */`
#ifdef USE_FOG
if (uAtmos[4].z > .5) gl_FragColor.rgb = applyAir(gl_FragColor.rgb, cameraPosition, vFogWorld);
else {
#ifdef FOG_EXP2
gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 1. - exp(-fogDensity*fogDensity*vFogDepth*vFogDepth));
#else
gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth));
#endif
}
#endif`
// Sun: cloud shadows, and heightfield shadows where the cascades end.
C.lights_pars_begin = ATMOS_GLSL + C.lights_pars_begin
C.lights_fragment_begin = C.lights_fragment_begin.replace(/(getSunShadow\([^;]*;\s*#endif)/, `$1
		{ vec3 sunWP = ((vec4(geometryPosition, 1.) - viewMatrix[3]) * viewMatrix).xyz; directLight.color *= cloudShade(sunWP);
		#if NUM_LIGHT_PROBE_GRIDS > 0
		if (receiveShadow) directLight.color *= farShade(probesSH[0], probesResolution[0], sunWP, vViewPosition.z);
		#endif
		}`)
if (!C.lights_fragment_begin.includes('sunWP')) console.error('[atmos] three changed its light chunk')
const add = { uAtmos: atmosUniform }
Object.assign(THREE.UniformsLib.fog, add); Object.assign(THREE.UniformsLib.lights, add)
for (const k in THREE.ShaderLib) { const u = (THREE.ShaderLib as any)[k].uniforms; if (u) u.uAtmos = atmosUniform }
