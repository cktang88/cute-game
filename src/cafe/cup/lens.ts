import * as THREE from 'three'
/** A real lens over the counter: what is in the hand is sharp, what is behind it goes soft, and the corners fall away a little. */
export class Lens {
  private rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); private s = new THREE.Scene(); private c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private u = { tC: { value: this.rt.texture as THREE.Texture }, tD: { value: this.rt.depthTexture as THREE.Texture }, uR: { value: new THREE.Vector2() }, uN: { value: new THREE.Vector2() }, /* focus, how soft, how much stays sharp either side */ uF: { value: new THREE.Vector3(8, 0.045, 0.05) } }
  constructor() {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: /* glsl */`varying vec2 v; uniform sampler2D tC,tD; uniform vec2 uR,uN; uniform vec3 uF;
      float dist(vec2 p){ float z=texture2D(tD,p).x*2.-1.; return 2.*uN.x*uN.y/(uN.y+uN.x-z*(uN.y-uN.x)); }
      float soft(float d){ return min(.013,max(0.,abs(d-uF.x)/d-uF.z)*uF.y); }
      void main(){ float d=dist(v),c=soft(d),a=uR.x/uR.y; vec3 s=min(texture2D(tC,v).rgb,vec3(6.)); float w=1.; float big=c; for(int i=0;i<6;i++){ float q=float(i)*1.047; vec2 p=v+vec2(cos(q)/a,sin(q))*.009; float e=dist(p); if(e<d) big=max(big,soft(e)); }
        if(big*uR.y>.6) for(int i=1;i<34;i++){ float r=sqrt(float(i)/33.),q=float(i)*2.39996; vec2 p=v+vec2(cos(q)/a,sin(q))*r*big; float e=dist(p),k=soft(e); if(e>d) k=min(k,c*2.); float t=smoothstep(r*big-.0012,r*big+.0006,k); s+=min(texture2D(tC,p).rgb,vec3(6.))*t; w+=t; }
        s/=w; vec2 o=(v-.5)*vec2(min(a,1.5),1.); s*=1.-.42*smoothstep(.30,1.05,length(o)); gl_FragColor=vec4(s,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); m.frustumCulled = false; this.s.add(m)
  }
  /** Draws s to the screen, sharp at `at`. */
  shoot(r: THREE.WebGLRenderer, s: THREE.Scene, cam: THREE.PerspectiveCamera, at: THREE.Vector3, much = 0.045, sharp = 0.05) {
    const w = r.domElement.width, h = r.domElement.height; if (this.rt.width !== w || this.rt.height !== h) { this.rt.setSize(w, h); this.u.uR.value.set(w, h) } this.u.uN.value.set(cam.near, cam.far); this.u.uF.value.set(-at.clone().applyMatrix4(cam.matrixWorldInverse).z, much, sharp); r.setRenderTarget(this.rt); r.render(s, cam); r.setRenderTarget(null); r.render(this.s, this.c)
  }
}
export const lens = new Lens()
