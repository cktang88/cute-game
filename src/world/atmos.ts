/**
 * Air and light that every material shares, without any material having to know.
 * Patches three's own shader chunks once, so stock Standard/Lambert/Phong/Toon materials (and ShaderMaterials with
 * fog:true or lights:true) get aerial perspective, drifting cloud shadows, soft far shadows and bounced light.
 * Import this before any material compiles.
 */
import * as THREE from 'three'

/** vec4 x 24. A Float32Array survives UniformsUtils.clone by reference, which is what keeps it global. */
export const atmos = new Float32Array(100); atmos[20] = 5.25; atmos[21] = 13.2 // the first morning opens with home in the sun and shade across the near lawn
export const atmosUniform = { value: atmos }
/* 0 key light dir, cloud shadow strength | 1 haze colour toward the sun, its strength | 2 horizon fog colour, distance density
   3 high fog colour, height-fog density | 4 height falloff, base height, on, night | 5 cloud offset xz, scale, coverage | 6 far-shadow start, end, shade tint, depth of day shade | 7 player's chest xyz, strength of the night fill | 8 a gap in the clouds laid near the player: xz, strength, and by midday the strength of a shade laid beside it | 9 that shade: xz, how many lamps, - | 10 to 23 lamps near the player: xyz, brightness (lamps.ts) */

export const ATMOS_GLSL = /* glsl */`
#ifndef ATMOS
#define ATMOS
uniform vec4 uAtmos[25]; // 24.x: valley mist, weather.ts; 24.y: fill in the Elderwood's shade, daylight.ts; 24.z and w: aurora
float aHash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float aNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(aHash(i), aHash(i+vec2(1,0)), f.x), mix(aHash(i+vec2(0,1)), aHash(i+vec2(1,1)), f.x), f.y); }
/** 1 in the open, less under a drifting cloud. */
float cloudShade(vec3 wp){
  if (uAtmos[0].w <= 0.) return 1.;
  vec2 p = (wp.xz + uAtmos[0].xz / max(uAtmos[0].y, .3) * (300. - wp.y)) * uAtmos[5].z + uAtmos[5].xy;
  float n = aNoise(p) * .62 + aNoise(p * 2.3 + 7.) * .38;
  vec2 mk = wp.xz - vec2(88., 97.); n -= .30 * exp(-dot(mk, mk) * .0022); // the market always stands in a gap between the clouds
  mk = wp.xz - uAtmos[8].xy; n -= uAtmos[8].z * exp(-dot(mk, mk) * .0040); mk = wp.xz - uAtmos[9].xy; n = mix(n, max(n, .74 + (n - .4) * .35), uAtmos[8].w * exp(-dot(mk, mk) * .0036)); // a gap and a shade laid on the ground near whoever is looking (daylight.ts)
  return 1. - uAtmos[0].w * mix(1., .80, smoothstep(250., 300., max(abs(wp.x), abs(wp.z)))) * smoothstep(uAtmos[5].w, uAtmos[5].w + .14, n);
}
/** Thickness of the valley mist (weather.ts) along d metres in direction v: a layer that thins out above the floor. */
float mistAlong(float y, float vy, float d, float amount){
  float k = vy * .085; k = abs(k) < 1e-4 ? 1e-4 : k;
  return amount * exp(-max(y - 7., 0.) * .085) * (.092 * clamp((1. - exp(-clamp(d * k, -30., 30.))) / k, 0., 4000.) + .016 * max(d - 20., 0.)); // from inside, hilltops go too
}
/** Aerial perspective: rgb inscatter and per-channel transmittance. */
void airAlong(vec3 cam, vec3 wp, out vec3 T, out vec3 I){
  vec3 v = wp - cam; float d = length(v); v /= max(d, 1e-3);
  float b = uAtmos[4].x, k = v.y * b; k = abs(k) < 1e-5 ? 1e-5 : k;
  float hd = uAtmos[3].w * exp(-(cam.y - uAtmos[4].y) * b) * clamp((1. - exp(-clamp(d * k, -30., 30.))) / k, 0., 6000.) * (.45 + 1.25 * smoothstep(.25, .8, aNoise(wp.xz * .0075 + uAtmos[5].xy * .6)));
  float dd = uAtmos[2].w * max(0., d - 18.);
  T = exp(-dd * vec3(.72, 1., 1.32) - hd);
  float mi = uAtmos[24].x > .001 ? mistAlong(cam.y, v.y, max(d - 7., 0.), uAtmos[24].x) * (.8 + .4 * aNoise(wp.xz * .03 + uAtmos[5].xy * 3.)) : 0.; T *= exp(-mi);
  float s = max(dot(v, uAtmos[0].xyz), 0.);
  I = mix(uAtmos[2].rgb, uAtmos[3].rgb, clamp(v.y * 2.2, 0., 1.));
  I = mix(I, uAtmos[1].rgb, clamp(uAtmos[1].w * (pow(s, 5.) * .75 + pow(s, 28.) * .5), 0., .92));
}
vec3 applyAir(vec3 c, vec3 cam, vec3 wp){ if (uAtmos[4].z < .5) return c; vec3 T, I; airAlong(cam, wp, T, I);
  float vd = distance(cam, wp), dk = uAtmos[6].w * smoothstep(14., 75., vd) * (1. - smoothstep(.16, .5, dot(c, vec3(.2126, .7152, .0722)))); c *= 1. + dk * vec3(1.25, .82, .18); // by day far shade opens up; one gain for light and dark alike, so the crowns keep their form
  { float l = dot(c, vec3(.2126, .7152, .0722)), hot = smoothstep(.1, .6, (c.r - max(c.g, c.b)) / max(c.r, .02)), mint = smoothstep(.0, .3, (min(c.g, c.b) - c.r) / max(c.g, .02)); // colour steps back with distance, reds and mint first, so that hills stay behind roofs
    c = mix(c, l * vec3(1.03, 1., .93), smoothstep(28., 170., vd) * (.16 + .30 * hot + .26 * mint)); }
  if (uAtmos[24].x > .001) { I = mix(I, mix(uAtmos[2].rgb, vec3(dot(uAtmos[2].rgb, vec3(.3, .5, .2))) * vec3(1.05, 1., 1.12), .32) * 1.1, uAtmos[24].x); T = mix(T, sqrt(T), uAtmos[24].x * smoothstep(1., 2.5, max(c.r, c.g))); } // what shines is seen from further
  float hi = smoothstep(40., 190., wp.y - cam.y) * smoothstep(.45, .95, uAtmos[6].w) * (1. - uAtmos[24].x); T = mix(T, max(T, vec3(.57, .53, .495)), hi); I *= 1. - .20 * hi; // by day (towards evening the old haze was liked better) a high range stays stone and a little darker than the sky behind it, or its shaded faces are the sky's own blue and the snow hangs in the air
  return c * T + I * (1. - T); }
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
// After dark, faces near the player always read: a little warm fill from the viewer's side and a cool moon edge. Flat ground takes only a trace of it.
C.lights_fragment_end += `
#ifdef RE_IndirectDiffuse
// shade has its own colour: light that only arrives by bouncing picks up the material on the way, greens lean to blue-green, earths and woods to wine
if (uAtmos[6].z > .001) { vec3 stA = max(diffuseColor.rgb, vec3(.004)); float stL = dot(stA, vec3(.2126, .7152, .0722)); vec3 stT = pow(stA / stL, vec3(.38));
	float stG = clamp((stA.g - max(stA.r, stA.b)) / stA.g * 3., 0., 1.), stW = clamp((stA.r - stA.b) / stA.r * 1.4, 0., 1.) * (1. - stG); stT *= mix(mix(vec3(1.), vec3(.84, 1., 1.30), stG), vec3(1.05, .95, 1.16), stW);
	stT /= max(dot(stT * stA, vec3(.2126, .7152, .0722)) / stL, .01); reflectedLight.indirectDiffuse *= mix(vec3(1.), stT, uAtmos[6].z); }
// painters' shade: what the sun does not reach drops most of a stop and cools, so sunlit patches read as pools. The player keeps their light.
if (uAtmos[6].w > .001) { vec3 psP = ((vec4(geometryPosition, 1.) - viewMatrix[3]) * viewMatrix).xyz; float psA = max(dot(diffuseColor.rgb, vec3(.2126, .7152, .0722)), .004), psS = dot(reflectedLight.directDiffuse, vec3(.2126, .7152, .0722)) / psA * PI;
	float psK = uAtmos[6].w * (1. - smoothstep(.15, 2.2, psS)) * mix(.25, 1., smoothstep(.9, 2.2, distance(psP, uAtmos[7].xyz))); psK *= 1. - .65 * smoothstep(22., 80., distance(psP, cameraPosition)); float psU = smoothstep(-.1, .75, (vec4(geometryNormal, 0.) * viewMatrix).y);
	reflectedLight.indirectDiffuse *= mix(vec3(1.), mix(vec3(1.08, .95, .80), mix(vec3(.50, .59, .73), vec3(.70, .77, .86), uAtmos[9].w), psU), psK);
	reflectedLight.indirectDiffuse *= 1. + vec3(1.45, 1.32, 1.10) * (uAtmos[9].w * (1. - smoothstep(.15, 2.2, psS)) * smoothstep(58., 36., distance(psP.xz, vec2(92., 108.)))); // pale walls and cobbles all round the green throw light into its shade
	// the hill behind the green looks away from the sun all day: a fill light of its own, so that it is a wood in daylight and not a dark wall
	float psH = smoothstep(95., 45., distance(psP.xz, vec2(140., 152.))); if (psH > 0.) reflectedLight.indirectDiffuse *= 1. + vec3(1.75, 1.25, .15) * mix(.45, 1.55, smoothstep(-.4, .8, dot((vec4(geometryNormal, 0.) * viewMatrix).xyz, vec3(-.35, .80, -.49)))) * (uAtmos[6].w * psH * smoothstep(20., 45., distance(psP, cameraPosition)) * (1. - smoothstep(.02, .6, psS)));
	} // what stands upright catches warm light thrown back by the ground
// under the Elderwood's crowns, from late afternoon until morning: one sees where one walks (24.y, by where the player stands)
if (uAtmos[24].y > .001) { float odS = dot(reflectedLight.directDiffuse, vec3(.2126, .7152, .0722)) / max(dot(diffuseColor.rgb, vec3(.2126, .7152, .0722)), .004) * PI, odU = smoothstep(-.1, .8, (vec4(geometryNormal, 0.) * viewMatrix).y);
	reflectedLight.indirectDiffuse *= 1. + uAtmos[24].y * (1. - smoothstep(.3, 3., odS)) * mix(vec3(.8, .75, 1.), vec3(2.7, 2.6, 2.9), odU); }
// the aurora lies on the land: slow fields of green and violet from the north and above (24.z strength, 24.w its time)
if (uAtmos[24].z > .004) { vec3 auP = ((vec4(geometryPosition, 1.) - viewMatrix[3]) * viewMatrix).xyz, auD = (vec4(geometryNormal, 0.) * viewMatrix).xyz; float auQ = smoothstep(.34, .74, aNoise(auP.xz * vec2(.012, .024) + vec2(uAtmos[24].w * .9, 3.)) * .75 + aNoise(auP.xz * .047 + vec2(5., uAtmos[24].w * 1.4)) * .25), auV = aNoise(auP.xz * .010 + vec2(7., uAtmos[24].w * .6));
	RE_IndirectDiffuse(mix(vec3(.20, 1.0, .12), vec3(.62, .30, .80), smoothstep(.52, .80, auV)) * uAtmos[24].z * (.04 + 1.5 * auQ) * .36 * clamp(.45 + .55 * dot(auD, vec3(0., .78, -.62)), 0., 1.), geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); }
// lamplight: warm pools on the ground, on walls and on fur, from the lamps nearest the player
if (uAtmos[9].z > .5) { vec3 lmP = ((vec4(geometryPosition, 1.) - viewMatrix[3]) * viewMatrix).xyz, lmN = (vec4(geometryNormal, 0.) * viewMatrix).xyz; float lmE = 0., lmR = 0.; vec3 lmV = normalize(cameraPosition - lmP); float lmF = pow(1. - clamp(dot(lmN, lmV), 0., 1.), 3.5); int lmC = int(uAtmos[9].z);
	for (int i = 0; i < 14; i++) { if (i >= lmC) break; vec4 lm = uAtmos[10 + i]; vec3 lmD = lm.xyz - lmP; float lmQ = dot(lmD, lmD); if (lmQ > 120. || lm.w <= 0.) continue; float lmW = 1. - lmQ / 120.; lmD *= inversesqrt(lmQ + .02); lmW *= lm.w * lmW / (.55 + lmQ * lmQ * .020 + lmQ * .1); lmE += lmW * clamp(dot(lmN, lmD) * .62 + .38, 0., 1.); lmR += lmW * smoothstep(.1, -.7, dot(lmV, lmD)); }
	if (lmE > .002) RE_IndirectDiffuse(vec3(1., .60, .30) * 6.5 * lmE / (1. + lmE * .55), geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
#ifdef HOLD
	reflectedLight.indirectSpecular += vec3(1., .50, .19) * lmF * min(lmR * 1.6, .55);
#endif
} // and a warm edge on whoever stands before a lamp
if (uAtmos[7].w > .001) { vec3 nfP = ((vec4(geometryPosition, 1.) - viewMatrix[3]) * viewMatrix).xyz; float nfW = uAtmos[7].w * smoothstep(3.2, .8, distance(nfP, uAtmos[7].xyz));
	#ifdef HOLD
	nfW = max(nfW, uAtmos[7].w); // villagers are lit like the player
	#endif
	#ifndef NO_MOON_SIDE
	vec3 mnN = (vec4(geometryNormal, 0.) * viewMatrix).xyz; float mnK = uAtmos[7].w * (1. - nfW) * (1. - .85 * smoothstep(.80, .98, mnN.y));
	if (mnK > .01) { // the moon has a side: crowns, walls and cliffs turn from cool light to deep shade, and neighbours are not equally bright
		float mnS = dot(mnN, uAtmos[0].xyz), mnV = clamp(dot(geometryNormal, geometryViewDir), 0., 1.);
		#ifndef FLAT_SHADED
		mnV = max(mnV, abs(dot(normalize(vNormal), geometryViewDir))); // the rim follows the form, not every bump of the bark
		#endif
		vec2 mnQ = nfP.xz * .105, mnI = floor(mnQ), mnF = mnQ - mnI; mnF *= mnF * (3. - 2. * mnF);
		#define MNH(o) fract(sin(dot(mnI + o, vec2(41.3, 289.1))) * 4375.85)
		float mnH = smoothstep(75., 45., distance(nfP.xz, vec2(100., 128.))) * smoothstep(9., 24., distance(nfP, cameraPosition)); reflectedLight.indirectDiffuse *= 1. + mnK * mnH * vec3(1.5, 1.35, 1.1); // the slope behind the village lies in the moon's shade: more sky there
		float mnT = max(smoothstep(62., 34., distance(nfP.xz, vec2(-136., 22.))), .7 * smoothstep(26., 14., distance(nfP.xz, vec2(-66., -8.)))); reflectedLight.indirectDiffuse *= 1. + mnK * mnT * mix(vec3(1.9, 1.75, 1.5), vec3(3.0, 2.8, 2.9), smoothstep(8., 34., distance(nfP, cameraPosition))); // Hushwood and the Fallen Giant: great trunks read as blue-violet, never black
		float mnB = mix(mix(MNH(vec2(0.)), MNH(vec2(1., 0.)), mnF.x), mix(MNH(vec2(0., 1.)), MNH(vec2(1.)), mnF.x), mnF.y), mnL = smoothstep(-.35, .75, mnS), mnG = mix(.70, 1.0, smoothstep(.2, .8, mnB));
		reflectedLight.indirectDiffuse *= mix(vec3(1.), mix(mix(vec3(1.7, 1.5, 1.9), vec3(.50, .50, .70), smoothstep(8., 34., distance(nfP, cameraPosition))), vec3(.86, .86, .96), mnL) * mnG, mnK); reflectedLight.directDiffuse *= 1. + mnK * (mnG * 1.2 - 1.); reflectedLight.directSpecular *= 1. - .8 * mnK; /* no frost on bark and moss */
		reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, dot(reflectedLight.directDiffuse, vec3(.2126, .7152, .0722)) * vec3(.94, .92, 1.30), .25 * mnK); // moonlight is silver: it carries little of a leaf's own colour
		RE_IndirectDiffuse(mnK * mnG * vec3(.34, .52, .92) * pow(1. - mnV, 4.) * smoothstep(.1, .7, mnS) * .7, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); }
	#endif
	if (nfW > .001) { vec3 nfN = (vec4(geometryNormal, 0.) * viewMatrix).xyz; float nfV = clamp(dot(geometryNormal, geometryViewDir), 0., 1.), nfUp = 1. - .8 * smoothstep(.75, .98, nfN.y);
		RE_IndirectDiffuse(nfW * nfUp * (vec3(.72, .56, .50) * (.35 + .75 * nfV) + vec3(.50, .72, 1.25) * pow(1. - nfV, 3.) * 1.8 * (.5 + .5 * nfN.y)), geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); } }
#endif`
if (!C.lights_fragment_begin.includes('sunWP')) console.error('[atmos] three changed its light chunk')
// Soft shadow edges without dots: three spins five taps by per-pixel noise, which we do not blur away. A fixed 5x5 tent in nine filtered taps is as soft and clean.
// Wide radii (indoors) keep three's own way.
{ const from = C.shadowmap_pars_fragment
  C.shadowmap_pars_fragment = from.replace(/float phi = interleavedGradientNoise\( gl_FragCoord\.xy \) \* PI2;\s*shadow = \(([\s\S]*?)\) \* 0\.2;/, (all: string) => `if (shadowRadius <= 1.) { vec2 e = texelSize * .75; // low
	shadow = (texture(shadowMap, vec3(shadowCoord.xy + e, shadowCoord.z)) + texture(shadowMap, vec3(shadowCoord.xy - e, shadowCoord.z)) + texture(shadowMap, vec3(shadowCoord.xy + vec2(e.x, -e.y), shadowCoord.z)) + texture(shadowMap, vec3(shadowCoord.xy + vec2(-e.x, e.y), shadowCoord.z))) * .25;
} else if (shadowRadius <= 2.) {
	vec2 q = shadowCoord.xy * shadowMapSize, b = floor(q + .5), f = q + .5 - b; b = (b - .5) * texelSize;
	vec3 wx = vec3(4. - 3. * f.x, 7., 1. + 3. * f.x), wy = vec3(4. - 3. * f.y, 7., 1. + 3. * f.y);
	vec3 ox = vec3((3. - 2. * f.x) / wx.x - 2., (3. + f.x) / 7., f.x / wx.z + 2.) * texelSize.x, oy = vec3((3. - 2. * f.y) / wy.x - 2., (3. + f.y) / 7., f.y / wy.z + 2.) * texelSize.y;
	#define TAP(i, j) wx[i] * wy[j] * texture(shadowMap, vec3(b + vec2(ox[i], oy[j]), shadowCoord.z))
	shadow = (TAP(0,0) + TAP(1,0) + TAP(2,0) + TAP(0,1) + TAP(1,1) + TAP(2,1) + TAP(0,2) + TAP(1,2) + TAP(2,2)) / 144.;
} else { ${all} }`)
  if (C.shadowmap_pars_fragment === from) console.error('[atmos] three changed its shadow filter') }
// Gaps in the canopy. Leaves more than 3 m up let the sun through along ragged shafts, so a closed wood still has pools of light on its floor; ferns, fences and the player inside a pool keep their shadows.
{ const D = THREE.ShaderLib.depth as any, from = D.vertexShader + D.fragmentShader
  D.vertexShader = D.vertexShader.replace('void main() {', 'varying vec4 vGap;\nvoid main() {').replace('#include <clipping_planes_vertex>', `#include <clipping_planes_vertex>
	vGap = vec4(0.);
	#ifdef FLORA_DEPTH
	{ vec3 gw = (mvPosition.xyz - viewMatrix[3].xyz) * mat3(viewMatrix); vGap = vec4(gw, gw.y - iPos.y); } // plants stand at iPos
	#endif`)
  D.fragmentShader = D.fragmentShader.replace('void main() {', ATMOS_GLSL + `varying vec4 vGap;
void main() {
	if (vGap.w > 3.) { vec2 gq = (vGap.xz - uAtmos[0].xz / max(uAtmos[0].y, .25) * (vGap.y - 6.)) / 12., gi = floor(gq), gc = vec2(aHash(gi + 3.), aHash(gi + 17.)) * .5 + .25; float gr = aHash(gi + 31.);
		if (gr > .30 && length((gq - gi - gc) * 12.) + (aNoise(gq * 9.) - .5) * 2.6 < 1.4 + 3.2 * gr * gr) discard; }`)
  if (!/vGap = vec4\(gw/.test(D.vertexShader) || D.vertexShader + D.fragmentShader === from) console.error('[atmos] three changed its depth shader') }
const add = { uAtmos: atmosUniform }
Object.assign(THREE.UniformsLib.fog, add); Object.assign(THREE.UniformsLib.lights, add)
for (const k in THREE.ShaderLib) { const u = (THREE.ShaderLib as any)[k].uniforms; if (u) u.uAtmos = atmosUniform }
