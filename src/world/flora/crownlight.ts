import { KIND_COUNT, PALETTE } from './palette.ts'
const arr = (n: string, i: 0 | 1 | 2) => `vec3 ${n}(int k){ vec3 c[${KIND_COUNT}] = vec3[${KIND_COUNT}](${PALETTE.map(p => `vec3(${p[i].map(v => v.toFixed(4)).join(',')})`).join(', ')}); return c[clamp(k,0,${KIND_COUNT - 1})]; }`
/** Crown shading: broad light and shade first (from the baked openness), single leaves second, glow at the rim last. */
export const CROWN_GLSL = /* glsl */`
uniform vec4 uPlayer; float gCrown = 0., gTone = 1.; vec4 gOpen = vec4(0.); vec2 gTip = vec2(0.); vec3 gLit = vec3(1.), gDim = vec3(1.), gGlo = vec3(1.);
${arr('palLit', 0)}
${arr('palDim', 1)}
${arr('palGlow', 2)}
vec3 wallTex(vec3 q, vec3 b){ return texture(uLayers, vec3(q.zy,vInfo.x)).rgb*b.x + texture(uLayers, vec3(q.xz,vInfo.x)).rgb*b.y + texture(uLayers, vec3(q.xy,vInfo.x)).rgb*b.z; }
// Colours of one leaf texel, from a real tree or from a picture of one.
void crownTexel(float tone, vec2 tip, vec4 open, inout vec3 alb, inout float ao){
  int k = int(fract(vInfo.y)*16.+.5); gCrown = 1.; gTone = tone; gTip = tip; gOpen = open; if (k == 8) { gTip *= .25; gTone = .55+gTone*.4; }
  float hue = fnoise(vOp*.55+vInfo.z*19.)-.5 + gTip.x*.16 + smoothstep(.45,.6,gTip.x)*.22;
  vec3 warm = vec3(1.+hue*.4, 1.+hue*.04, 1.-hue*.3);
  float patches = smoothstep(.3,.7,fnoise(vOp*.42+vInfo.z*31.)); warm *= mix(vec3(.9,.98,1.12), vec3(1.1,1.02,.86), patches);
  if (k == 9) warm = mix(vec3(1.), warm, .45); // a thicket is one plant, not many colours
  gLit = palLit(k)*vCol.rgb*warm; gDim = palDim(k)*mix(vec3(1.),vCol.rgb,.6)*mix(vec3(1.),warm,.5); gGlo = palGlow(k)*vCol.rgb; ao = open.w; alb = gLit; }
void crownSurface(vec4 tx, inout vec3 wn, inout vec3 alb, inout float ao){
  bool hull = vInfo.y > 5.99;
  float dc = distance(vWp, cameraPosition);
  if (hull) { // The wall shows leaves of a readable size at any distance, and the same picture cuts a leafy rim into its outline.
    vec3 gx = dFdx(vWp), gy = dFdy(vWp), gn = cross(gx, gy); gn = normalize(gn*sign(dot(gn, wn))/max(length(gn), 1e-9)+wn*.5); // project by the real surface, or the leaves smear
    vec3 b = pow(abs(gn), vec3(5.)); b /= b.x+b.y+b.z; float l = log2(max(dc/26., 1.)), f = floor(l); vec3 q = vOp*(int(fract(vInfo.y)*16.+.5) == 9 ? 1.05 : .36)*exp2(-f);
    tx.rgb = mix(wallTex(q, b), wallTex(q*.5+.37, b), smoothstep(.5, 1., l-f));
    float face = dot(normalize(cameraPosition-vWp), wn); if (!gl_FrontFacing || tx.r < 1.02-1.6*face) discard; }
  else if (tx.a < .5) discard;
  if (hull) { float open = 1.-smoothstep(.8, 2.8, dc);
  // Between the camera and the player the wall opens along its painted leaves; the sprays in front of it shrink (material.ts).
  vec3 pd = uPlayer.xyz+vec3(0.,.55,0.)-cameraPosition; float pl = dot(pd, pd); if (pl < 200.) { float t = dot(vWp-cameraPosition, pd)/pl; if (t > 0. && t < .93) open = max(open, smoothstep(1.7, .8, distance(vWp, cameraPosition+pd*t))); }
    if (open > 0. && open*1.15 > clamp((tx.r-.3)*2., .05, 1.1)) discard; }
  float ht = clamp(.6+(tx.r-.56)*1.9, .12, 1.); crownTexel(hull ? mix(ht, .35+.65*ht, smoothstep(16.,34.,dc)) : tx.r, tx.gb*2.-1., hull ? vOpen*(1.+.15*smoothstep(16.,34.,dc))+vec4(0.,0.,0.,.1*smoothstep(16.,34.,dc)) : vOpen, alb, ao); }
float crownOpen(vec3 l){ return gOpen.w + dot(gOpen.xyz, l); }
vec3 crownSun(vec3 L, vec3 c, vec3 n, vec3 v){
  vec3 lw = inverseTransformDirection(L, viewMatrix), T = normalize(vec3(n.y+.01, -n.x, .02));
  float leaf = dot(normalize(vec3(gTip, 1.3)), normalize(vec3(dot(L, T), dot(L, cross(n, T)), 1.))) - .75;
  float low = 1.-smoothstep(.1, .5, uSunDir.y), top = smoothstep(.15, 1.15, crownOpen(vec3(0.,1.,0.))); float o = crownOpen(lw) + leaf*.5 + (gTone-.72)*.35 - .1 - .62*low - .62*(1.-top), s = smoothstep(.15, 1.35, o), hi = smoothstep(1.05, 2.05, o); s *= .35+.65*smoothstep(.2, .52, gOpen.w);
  float back = saturate(-dot(v, L)), edge = 1.-abs(dot(n, v)), open = crownOpen(lw), leafy = vInfo.y > 5.99 ? .55*gTone : 1.;
  float glow = pow(back, 2.5)*smoothstep(.3, .9, open+.3)*mix(.05+.95*edge*edge*edge, .22+.5*edge, low)*1.15 + leafy*pow(back, 1.5)*.1*gOpen.w;
  gLit = mix(gLit, dot(gLit, vec3(.35,.5,.15))*vec3(1.75,1.25,.35), .1*low);
  // Three values: shade, a full mid green, and warm pale tips where a leaf squarely meets the light.
  vec3 tip = mix(gLit, vec3(dot(gLit, vec3(.4,.5,.1))), .28-.24*low)*vec3(1.5, 1.28, 1.12);
  c = mix(c, vec3(dot(c, vec3(.3,.55,.15))), .18);
  c *= mix(vec3(1.2,.93,.52), vec3(1.), 1.-low)*(1.+.35*low);
  if (int(fract(vInfo.y)*16.+.5) == 11) glow += .34*pow(back, 1.6)*smoothstep(.45,1.15,open)*smoothstep(.4,.95,gTone)*(1.-.4*s); // thin flat sprays of cedar
  if (int(fract(vInfo.y)*16.+.5) == 5) glow += (.1+.5*pow(back, 1.5))*smoothstep(-.1,.7,open)*(1.-.5*s); // petals are thin: light soaks through
  if (uNight > 0. && int(fract(vInfo.y)*16.+.5) != 5) { gLit = mix(gLit, dot(gLit, vec3(.3,.55,.15))*vec3(.42,1.05,.95), .65*uNight); gLit *= 1.-.5*uNight; tip = mix(tip, gLit*1.2, .85*uNight); }
  return c*RECIPROCAL_PI*(mix(gLit*.74, tip, hi)*s*mix(.34+.86*gTone, .9, .7*uNight)*.56 + mix(gGlo, dot(gGlo, vec3(.35,.5,.15))*vec3(1.3,1.,.5), .55*low)*glow*gTone*(1.-.5*low)); }
vec3 crownSky(vec3 irr, vec3 n, vec3 v){ int k0 = int(fract(vInfo.y)*16.+.5);
  vec3 up = normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); float ao = saturate(.16+gOpen.w*1.4), sky = saturate(crownOpen(vec3(0.,1.,0.)));
  vec3 e = irr*.85 + uSkyColor*(.35+1.1*sky)*(1.-.9*uNight) + uSunColor*(k0 == 5 ? vec3(.24,.2,.22) : vec3(.30,.36,.10))*(1.-sky)*.8*(1.-.95*uNight) + uNight*vec3(.40,.38,.80)*(.05+.3*sky+1.15*smoothstep(.2,1.4,crownOpen(uSunDir)));
  // Sun that has found its way in lies in warm patches on the leaves inside a canopy.
  if (vInfo.y < 5.99) e += uSunColor*vec3(.5,.55,.16)*smoothstep(.56,.74,fnoise(vWp*1.15))*(1.-smoothstep(.35,.8,sky))*(1.-uNight)*smoothstep(.15,.4,uSunDir.y)*.9;
  if (k0 == 5) e = mix(e, vec3(dot(e, vec3(.3,.5,.2)))*vec3(1.06,.95,1.1), .8);
  float leaf = mix(.12+1.18*gTone + gTip.y*.34, .86, .85*uNight)*(vInfo.y > 5.99 ? mix(.8, 1.05, smoothstep(16.,34.,distance(vWp,cameraPosition))) : 1.);
 float dusk = (1.-smoothstep(.1,.5,uSunDir.y))*(1.-uNight); vec3 dim = mix(gDim, dot(gDim, vec3(.3,.5,.2))*vec3(.95,.8,1.45), .16*dusk);
  vec3 c = e*RECIPROCAL_PI*dim*mix(k0 == 5 ? vec3(.5,.36,.46) : mix(vec3(.27,.31,.46), vec3(.1,.17,.3), smoothstep(30.,55.,distance(vWp,cameraPosition))*(1.-.6*uNight)), vec3(1.), mix(ao*ao*.6+ao*.4, .3+.6*ao, .6*uNight))*leaf;
  if (k0 != 5) c = mix(c, dot(c, vec3(.3,.55,.15))*vec3(.46,1.06,1.12), .72*uNight)*(1.-.42*uNight);   // moonlit leaves are a dark blue-green: pale blue on top reads as frost
  // By day skylight on green leaves goes to mint: hold shade at a quiet blue-green.
  if (k0 != 5) { float lc = dot(c, vec3(.25,.62,.13)), mint = smoothstep(.45,.85,c.b/max(c.g,1e-4))*step(c.r,c.g); c = mix(c, lc*vec3(.80,1.10,.62), .7*mint*(1.-uNight)); }
  if (k0 == 6) c = mix(c, dot(c, vec3(.3,.58,.12))*vec3(1.75,.86,.42), .65*(1.-uNight));   // maples are russet in shade, not signal red
  if (k0 == 5) c *= vec3(1.24,1.03,1.04)*mix(vec3(1.), vec3(.42,.5,.68), uNight);
  c *= mix(vec3(1.18,.92,1.3), vec3(1.), max(uNight, smoothstep(.1,.5,uSunDir.y)));
  c += uNight*pow(1.-saturate(dot(n,v)),3.)*vec3(.02,.034,.045)*sky; return c; }
`
