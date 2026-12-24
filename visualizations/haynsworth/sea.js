// The sea and the sky. The sky is a baked picture (sky.jpg: upper hemisphere, u = true bearing / 360,
// v = sqrt(elevation / 90), stored as sqrt(linear / 1.8)). The sea is a polar grid that follows the camera, moved by
// eight long waves; the short waves are a slope map drawn each frame whose mips keep the slopes' spread, so far water
// glitters as it should. Units: feet, x east, y up, z south.
const SKY_GLSL = `
uniform sampler2D uSky;
vec3 skyAt(vec3 d, float lod){ float az=atan(d.x,-d.z)/6.2831853; float el=asin(clamp(d.y,0.,1.))/1.5707963;
  vec3 c=textureLod(uSky,vec2(fract(az),clamp(sqrt(el),.004,.996)),lod).rgb; return c*c*1.8; }`;

function noiseTexture(n = 256) {           // four channels of periodic fractal noise
  let s = 11; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
  const out = new Uint8Array(n * n * 4);
  for (let c = 0; c < 4; c++) {
    const a = new Float32Array(n * n); let amp = 1;
    for (let cells = 4 << (c > 1 ? 1 : 0); cells <= 128; cells *= 2, amp *= .55) {
      const g = Float32Array.from({ length: cells * cells }, R), k = cells / n;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const u = x * k, v = y * k, i = u | 0, j = v | 0; let f = u - i, h = v - j; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h);
        const i1 = (i + 1) % cells, j1 = (j + 1) % cells;
        a[y * n + x] += amp * ((g[j * cells + i] * (1 - f) + g[j * cells + i1] * f) * (1 - h) + (g[j1 * cells + i] * (1 - f) + g[j1 * cells + i1] * f) * h);
      }
    }
    let lo = 1e9, hi = -1e9; for (const v of a) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    for (let i = 0; i < a.length; i++) out[i * 4 + c] = 255 * (a[i] - lo) / (hi - lo);
  }
  const t = new THREE.DataTexture(out, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// wind from the north, 12 knots (the task group's diary: "Surface winds northerly 8 to 16 knots ... Moderate sea")
const LONG = [[210, .95, 184], [168, .8, 172], [131, .62, 196], [104, .5, 163], [83, .38, 189], [66, .3, 208], [53, .24, 176], [42, .18, 151]]
  .map(([len, amp, toward], i) => { const k = 2 * Math.PI / len, b = toward * Math.PI / 180; return { x: Math.sin(b) * k, z: -Math.cos(b) * k, a: amp, w: Math.sqrt(32.2 * k), p: i * 2.4 }; });
function seaHeight(x, z, t) { return LONG.reduce((h, w) => h + w.a * Math.sin(w.x * x + w.z * z - w.w * t + w.p), 0); }

const WAKE_N = 512, WAKE_L0 = -4500, WAKE_L1 = 200;

function makeSea(renderer, skyTex, sunDir, noise) {
  // ---- the slope map
  const N = 44, L = 170, W = []; let s = 5; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
  while (W.length < N) {
    const m = 3 * Math.exp(2.55 * R()), b = Math.PI + (R() + R() + R() - 1.5) * 1.15;
    const kx = Math.round(Math.sin(b) * m), kz = Math.round(-Math.cos(b) * m); if (!kx && !kz) continue;
    W.push(new THREE.Vector4(kx, kz, .027 * (.5 + R()), R() * 6.283));
  }
  const type = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const rt = new THREE.WebGLRenderTarget(256, 256, { type, format: THREE.RGBAFormat, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, anisotropy: 8 });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { W: { value: W }, t: { value: 0 } }, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 v; uniform vec4 W[${N}]; uniform float t;
      void main(){ vec2 s=vec2(0.); for(int i=0;i<${N};i++){ vec4 w=W[i]; float k=length(w.xy); s+=w.xy/k*w.z*cos(6.2831853*dot(w.xy,v)-sqrt(32.2*6.2831853*k/${L}.)*t+w.w); }
        gl_FragColor=vec4(s*.5+.5,dot(s,s)*4.,1.); }` }));
  const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.Camera();

  // ---- the grid
  const RINGS = 300, SEG = 512, pos = new Float32Array((RINGS + 1) * SEG * 3), idx = [];
  for (let i = 0; i <= RINGS; i++) { const r = i === 0 ? 0 : 3 * Math.pow(60000, (i - 1) / (RINGS - 1)); for (let j = 0; j < SEG; j++) { const a = j / SEG * 2 * Math.PI, o = (i * SEG + j) * 3; pos[o] = Math.cos(a) * r; pos[o + 1] = r; pos[o + 2] = Math.sin(a) * r; } }
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SEG; j++) { const a = i * SEG + j, b = i * SEG + (j + 1) % SEG; idx.push(a, b, a + SEG, b, b + SEG, a + SEG); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);

  const wake = new Float32Array(WAKE_N * 4), wakeTex = new THREE.DataTexture(wake, WAKE_N, 1, THREE.RGBAFormat, THREE.FloatType);
  wakeTex.minFilter = wakeTex.magFilter = THREE.NearestFilter;
  const u = {
    uSky: { value: skyTex }, uSun: { value: sunDir }, uT: { value: 0 }, uCen: { value: new THREE.Vector2() }, uSlope: { value: rt.texture }, uNoise: { value: noise },
    uLong: { value: LONG.map(w => new THREE.Vector4(w.x, w.z, w.a, w.p)) }, uW: { value: LONG.map(w => w.w) }, uPix: { value: .001 },
    uShip: { value: new THREE.Vector2() }, uFwd: { value: new THREE.Vector2(1, 0) }, uWake: { value: wakeTex },
    uShadow: { value: null }, uShadowM: { value: new THREE.Matrix4() }, uMirror: { value: null }, uMirrorM: { value: new THREE.Matrix4() },
    uPlane: { value: new THREE.Vector4(0, -1, 0, 0) }, uGlow: { value: new THREE.Vector4(0, 0, 0, 0) },
  };
  const mat = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide,
    vertexShader: `uniform vec2 uCen; uniform float uT; uniform vec4 uLong[8]; uniform float uW[8]; varying vec3 vP;
      void main(){ float r=position.y; vec2 p=uCen+position.xz; float h=0.; vec2 q=vec2(0.); float sp=r*.0125+.5;
        for(int i=0;i<8;i++){ vec4 w=uLong[i]; float k=length(w.xy); float f=w.z*(1.-smoothstep(.12,.34,sp*k/6.2831853)); float a=dot(w.xy,p)-uW[i]*uT+w.w; h+=f*sin(a); q+=w.xy/k*f*.8*cos(a); }
        vP=vec3(p.x+q.x,h,p.y+q.y); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: `${SKY_GLSL}
      #include <packing>
      varying vec3 vP; uniform vec3 uSun; uniform float uT,uPix; uniform sampler2D uSlope,uNoise,uWake,uShadow,uMirror; uniform mat4 uShadowM,uMirrorM;
      uniform vec4 uLong[8]; uniform float uW[8]; uniform vec2 uShip,uFwd; uniform vec4 uPlane,uGlow;
      float shade(vec3 p){ vec4 c=uShadowM*vec4(p,1.); c.xyz/=c.w; if(c.x<.01||c.x>.99||c.y<.01||c.y>.99) return 1.; float s=0.; for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1)-.5,float(i>>1)-.5)/1100.; s+=step(c.z-.0015,unpackRGBAToDepth(texture2D(uShadow,c.xy+o))); } return s*.25; }
      vec4 wakeAt(float l){ float x=clamp((l-(${WAKE_L0}.))/(${WAKE_L1 - WAKE_L0}.),0.,1.)*${WAKE_N - 1}.; int i=int(x); return mix(texelFetch(uWake,ivec2(i,0),0),texelFetch(uWake,ivec2(min(i+1,${WAKE_N - 1}),0),0),fract(x)); }
      void main(){
        vec3 V=cameraPosition-vP; float D=length(V); V/=D; float foot=D*uPix/max(V.y,.05);
        vec2 s=vec2(0.); float var=.0085;
        for(int i=0;i<8;i++){ vec4 w=uLong[i]; float k=length(w.xy); float f=1.-smoothstep(.15,.5,foot*k/6.2831853); float a=dot(w.xy,vP.xz)-uW[i]*uT+w.w; float m=w.z*k; s+=w.xy/k*m*f*cos(a); var+=m*m*.5*(1.-f*f); }
        // the wake, in the ship's frame
        vec2 d=vP.xz-uShip; float l=dot(d,uFwd), w=dot(d,vec2(-uFwd.y,uFwd.x)); float foam=0., calm=0.; vec2 extra=vec2(0.);
        vec4 n1=texture2D(uNoise,vP.xz/61.), n2=texture2D(uNoise,vP.xz/213.+.37), n3=texture2D(uNoise,vP.xz/17.3);
        if(l>${WAKE_L0 + 20}.&&l<196.&&abs(w)<1700.){
          vec4 k=wakeAt(l); float lat=w-k.r, h=abs(lat), hb=k.g, b=186.-l, sg=sign(lat);
          float wob=(n1.g-.5)*3.5;
          if(b>-4.){ float bb=max(b,0.);
            float crest=1.5+bb*.27; float wd=1.8+bb*.045; float ridge=exp(-pow((h+wob*.6-crest)/wd,2.))*exp(-bb/150.)*smoothstep(-4.,6.,b);
            foam+=1.25*ridge+.75*smoothstep(crest+1.,crest-3.-bb*.1,h)*exp(-bb/75.);
            extra+=vec2(-uFwd.y,uFwd.x)*sg*(crest-h)/wd*ridge*.35;
            float kel=bb*.34; float kr=exp(-pow((h-kel)/(9.+bb*.05),2.))*exp(-bb/1500.)*smoothstep(30.,150.,bb);
            float ph=(bb*.55+h*1.2)*.105; extra+=normalize(uFwd*.6+vec2(-uFwd.y,uFwd.x)*sg)*cos(ph)*.085*kr; foam+=.30*kr*smoothstep(.55,1.,sin(ph));
            float tr=smoothstep(kel,kel*.7,h)*exp(-bb/1200.); extra+=uFwd*cos(bb*.0575)*.03*tr; }
          if(b<374.) foam+=.95*exp(-max(h-hb,0.)/2.6)*step(0.,b)*(.55+.45*exp(-b/90.));
          float a=b-366.; if(a>0.){ float wd=12.+a*.030+wob*(1.+a*.004); float in1=smoothstep(wd,wd*.55,h); foam+=in1*(1.35*exp(-a/420.)+.62*exp(-a/2600.))+.5*exp(-pow((h-wd)/(2.5+a*.006),2.))*exp(-a/900.); calm=in1*.75*exp(-a/3500.); } }
        vec2 wp=vP.xz+(n2.rg-.5)*16.; vec4 t1=texture2D(uSlope,wp/${L}.); mat2 r2=mat2(.956,.292,-.292,.956); vec4 t2=texture2D(uSlope,r2*wp/47.3+.31);
        vec2 s1=(t1.rg*2.-1.), s2=(t2.rg*2.-1.); float gust=.55+.75*n2.r;
        vec2 fs=(s1*1.05+transpose(r2)*s2*.8)*(1.-calm)*gust; float keep=mix(.30,.92,smoothstep(.0,.45,V.y)); s=s*mix(.6,1.,keep)+fs*keep+extra; var+=dot(fs,fs)*(1.-keep*keep);
        var+=(max(t1.b*.25-dot(s1,s1),0.)*1.1+max(t2.b*.25-dot(s2,s2),0.)*.9)*(1.-calm)*gust*gust;
        vec3 n=normalize(vec3(-s.x,1.,-s.y)); float nv=dot(n,V); if(nv<.02){ n=normalize(n+V*(.02-nv)); nv=.02; }
        float sig=sqrt(var); float F=.02+.98*pow(1.-nv,5.*exp(-2.69*sig))/(1.+22.7*pow(sig,1.5));
        vec3 r=reflect(-V,n); r.y=abs(r.y)+.25*sig; r=normalize(r);
        vec3 refl=skyAt(r,clamp(11.4+log2(sig),6.,7.7))*.94;
        float sh=shade(vP);
        if(uPlane.y>0.){ vec2 c=uPlane.xz-uSun.xz*uPlane.y/uSun.y; vec2 q=vP.xz-c; float ch=cos(uPlane.w), sn=sin(uPlane.w); q=vec2(q.x*ch-q.y*sn,q.x*sn+q.y*ch); float pn=2.+uPlane.y*.012;
          float body=max(abs(q.y)-2.,abs(q.x+4.)-15.), wing=max(abs(q.x)-3.5,abs(q.y)-18.), tail=max(abs(q.x+18.)-1.8,abs(q.y)-7.); sh*=1.-.75*smoothstep(pn,-pn*.5,min(body,min(wing,tail))); }
        // mirrored ship and aircraft
        vec4 mc=uMirrorM*vec4(vP.x,0.,vP.z,1.); vec2 mu=mc.xy/mc.w+vec2(n.x+n.z,-abs(n.x+n.z)*.8)*vec2(.05,.05); vec4 mr=texture2D(uMirror,mu); refl=mix(refl,mr.rgb/max(mr.a,.01),mr.a*.62);
        // light come back out of the water
        float sss=pow(max(dot(V,-normalize(uSun+n*.35)),0.),3.)*.0; float up=.5+.5*clamp(vP.y*.18+s1.y*.4,-1.,1.);
        vec3 body=mix(vec3(.0035,.026,.058),vec3(.008,.058,.088),up)*(.42+.58*sh)+vec3(.02,.11,.11)*foam*.10;
        // the sun's glitter
        vec3 H=normalize(uSun+V); float hz=max(H.y,.05); float al=max(var*2.,.0009); vec2 hs=-H.xz/H.y-s; float Dn=exp(-dot(hs,hs)/al)/(3.14159*al*hz*hz*hz*hz);
        vec3 sun=vec3(3.4,3.2,2.9)*min(Dn*(.02+.98*pow(1.-max(dot(H,V),0.),5.))/(4.*max(nv,.12)),14.)*sh;
        vec3 c=mix(body,refl,F)+sun;
        // whitecaps, few at this wind, then all the foam together
        float cap=smoothstep(.80,.94,texture2D(uNoise,vec2(vP.x/150.,vP.z/64.)).g*.6+n1.b*.4+vP.y*.014)*.75*(1.-smoothstep(8.,60.,foot)); foam+=cap;
        float tex=n1.r*.55+n3.g*.45; float fa=clamp(foam,0.,1.12); float cov=smoothstep(1.02-fa*.95,1.32-fa*.95,tex+.18)*min(fa*1.6,1.); cov=mix(cov,fa*.62,smoothstep(3.,18.,foot));
        vec3 fc=vec3(.86,.90,.92)*(.33+.62*sh*(.7+.3*n3.r)); c=mix(c,fc,clamp(cov,0.,.95)*(.72+.28*smoothstep(.25,.7,tex)));
        vec2 gq=vP.xz-uGlow.xy; c+=vec3(1.,.42,.12)*uGlow.z*exp(-dot(gq,gq)/(uGlow.w*uGlow.w+1.))*(.02+.35*F);
        // air between
        float air=1.-exp(-D/78000.); c=mix(c,skyAt(normalize(vec3(-V.x,.012,-V.z)),3.),air);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false;
  return { mesh, u, wake, wakeTex, type,
    drawSlopes(t) { quad.material.uniforms.t.value = t; const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(qs, qc); renderer.setRenderTarget(old); } };
}

function makeSky(skyTex, sunDir) {
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uSky: { value: skyTex }, uSun: { value: sunDir }, uLod: { value: 0 }, uDisc: { value: 1 } },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `${SKY_GLSL} varying vec3 d; uniform vec3 uSun; uniform float uLod,uDisc; void main(){ vec3 v=normalize(d); vec3 c=skyAt(v,uLod); if(v.y<0.) c=mix(c,vec3(.03,.09,.14),smoothstep(0.,-.05,v.y)); float m=dot(v,uSun); c+=uDisc*vec3(1.,.95,.86)*(40.*smoothstep(.99993,.99998,m)+.6*pow(max(m,0.),1200.)); gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), mat); m.frustumCulled = false; m.renderOrder = -10; return m;
}
