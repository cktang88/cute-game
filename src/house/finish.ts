/**
 * MATERIAL FINISHES, as plain GLSL with no other needs, so any stream can paste them into its own shader.
 *   import { FINISH } from '../house/finish.ts'   then put FINISH next to your other fragment functions.
 * fEdge(n, p)      0..1 on rounded or bevelled edges. n: view normal before bumps, p: view position. Fades out with distance.
 * fPaint(c, r, e, w)   painted wood: brush drag, grime in the lows, chips to pale timber where e is high.
 * fMetal(c, r, e, w)   brass, copper, iron: tarnish, dull fingers, polish on the edges.
 * fFold(w)         height in metres of soft creases in cloth. Add it to your bump height.
 * fFuzz(n, v)      soft light on the edge of cloth. Multiply diffuse light by 1 + this.
 * c is colour, r roughness, w a position in metres that moves with the object, or the world position for things that stay put.
 */
export const FINISH = /* glsl */`
float hH(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
float hN(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(mix(hH(i),hH(i+vec3(1,0,0)),f.x),mix(hH(i+vec3(0,1,0)),hH(i+vec3(1,1,0)),f.x),f.y),mix(mix(hH(i+vec3(0,0,1)),hH(i+vec3(1,0,1)),f.x),mix(hH(i+vec3(0,1,1)),hH(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fEdge(vec3 n, vec3 p){ float px=length(fwidth(p)); return smoothstep(40.0,105.0,length(fwidth(n))/max(px,1e-5))*smoothstep(0.0034,0.0012,px); }
void fPaint(inout vec3 c, inout float r, float e, vec3 w){
  float a=hN(w*2.3), b=hN(w*17.0), g=hN(w*61.0), chip=smoothstep(0.52,0.62,b*0.55+g*0.45+e*0.22-0.1)*e;
  c*=1.0+(a-0.5)*0.16+(b-0.5)*0.07; c=mix(c,c*vec3(0.80,0.73,0.62),smoothstep(0.55,0.85,a*0.6+b*0.4)*0.4); c=mix(c,vec3(0.40,0.27,0.16)*(0.75+0.5*g),chip*0.85); r=clamp(r+(b-0.5)*0.22+chip*0.3,0.05,1.0); }
void fMetal(inout vec3 c, inout float r, float e, vec3 w){
  float a=hN(w*7.0), b=hN(w*23.0+4.0), d=hN(w*90.0), t=smoothstep(0.42,0.78,a*0.62+b*0.38)*(1.0-e*0.7);
  c=mix(c,c*vec3(0.55,0.45,0.40),t*0.6*smoothstep(0.05,0.3,max(c.r,c.g))); c*=1.0+e*0.25; r=clamp(r+t*0.2*smoothstep(0.05,0.3,max(c.r,c.g))+smoothstep(0.55,0.8,b)*0.08+(d-0.5)*0.05-e*0.05,0.06,1.0); }
float fFold(vec3 w){ vec3 q=w*vec3(5.2,3.4,5.2); q+=1.3*vec3(hN(q*0.7),hN(q*0.7+7.0),hN(q*0.7+13.0)); float f=1.0-abs(2.0*hN(q)-1.0); return f*f*0.017; }
float fFuzz(vec3 n, vec3 v){ return pow(1.0-clamp(dot(n,v),0.0,1.0),2.5); }
`
