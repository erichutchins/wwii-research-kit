// The sea. A polar grid that follows the camera, moved by eight long waves; the short waves are a slope map drawn each
// frame whose mips keep the slopes' spread, so far water glitters as it should. Wakes, torpedo tracks and firelight are
// worked out in the water's own shader. The same surface is drawn from below when the camera is under it.
// Units: feet, x east, y up, z south.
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


// The reports call the sea moderate, then moderately choppy. The wind, 8 to 9 knots from 217 degrees, is ERA5's, a modern
// reconstruction, so the waves' direction is a guess with a reason; their shapes are ours. SHOW.waves turns them, in degrees.
const LONG = [[240, 1.05, 31], [186, .85, 48], [139, .66, 20], [108, .5, 57], [84, .38, 38], [66, .28, 12], [53, .22, 66], [42, .17, 30]]
  .map(([len, amp, toward], i) => { const k = 2 * Math.PI / len, b = (toward + (SHOW.waves || 0)) * RAD; return { x: Math.sin(b) * k, z: -Math.cos(b) * k, a: amp, w: Math.sqrt(32.2 * k), p: i * 2.4 }; });
const seaHeight = (x, z, t) => LONG.reduce((h, w) => h + w.a * Math.sin(w.x * x + w.z * z - w.w * t + w.p), 0);
const most = f => Math.max(0, ...Object.values(ACTS).map(f)), MAXS = clamp(most(A => A.ships.length + 1), 10, 24), MAXK = Math.max(6, most(A => A.torps.length)), MAXF = 3, TRAIL = 22;   // wakes, torpedoes and fires at once; stretches in a wake

function makeSea(renderer, noise) {
  const N = 44, L = 170, W = []; let s = 5; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
  while (W.length < N) { const m = 3 * Math.exp(2.55 * R()), b = 37 * RAD + (R() + R() + R() - 1.5) * 1.15, kx = Math.round(Math.sin(b) * m), kz = Math.round(-Math.cos(b) * m); if (!kx && !kz) continue; W.push(new THREE.Vector4(kx, kz, .024 * (.5 + R()), R() * 6.283)); }
  const rt = new THREE.WebGLRenderTarget(256, 256, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false, anisotropy: 8 });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { W: { value: W }, t: { value: 0 } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 v; uniform vec4 W[${N}]; uniform float t;
      void main(){ vec2 s=vec2(0.); for(int i=0;i<${N};i++){ vec4 w=W[i]; float k=length(w.xy); s+=w.xy/k*w.z*cos(6.2831853*dot(w.xy,v)-sqrt(32.2*6.2831853*k/${L}.)*t+w.w); } gl_FragColor=vec4(s*.5+.5,dot(s,s)*4.,1.); }` }));
  const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.Camera();
  const RINGS = 260, SEG = 448, pos = new Float32Array((RINGS + 1) * SEG * 3), idx = [];
  for (let i = 0; i <= RINGS; i++) { const r = i === 0 ? 0 : 3 * Math.pow(60000, (i - 1) / (RINGS - 1)); for (let j = 0; j < SEG; j++) { const a = j / SEG * 2 * Math.PI, o = (i * SEG + j) * 3; pos[o] = Math.cos(a) * r; pos[o + 1] = r; pos[o + 2] = Math.sin(a) * r; } }
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SEG; j++) { const a = i * SEG + j, b = i * SEG + (j + 1) % SEG; idx.push(a, b, a + SEG, b, b + SEG, a + SEG); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
  // where each ship has been: a row to a ship, a point to a column, from the stern back: x, z, how hard she was driving there, and the wake's age in feet
  const trail = new THREE.DataTexture(new Float32Array((TRAIL + 1) * MAXS * 4), TRAIL + 1, MAXS, THREE.RGBAFormat, THREE.FloatType); trail.minFilter = trail.magFilter = THREE.NearestFilter;
  const V4 = n => Array.from({ length: n }, () => new THREE.Vector4());
  const u = { uSky: { value: null }, uMoon: { value: new THREE.Vector3(0, 1, 0) }, uTint: { value: new THREE.Color() }, uMoonK: { value: 1 }, uT: { value: 0 }, uCen: { value: new THREE.Vector2() }, uSlope: { value: rt.texture }, uNoise: { value: noise }, uLong: { value: LONG.map(w => new THREE.Vector4(w.x, w.z, w.a, w.p)) }, uW: { value: LONG.map(w => w.w) }, uPix: { value: .001 },
    uS: { value: V4(MAXS) }, uQ: { value: V4(MAXS) }, uNS: { value: 0 }, uB: { value: V4(MAXS) }, uTrail: { value: trail }, uK: { value: V4(MAXK) }, uKa: { value: V4(MAXK) }, uF: { value: V4(MAXF) }, uShadow: { value: null }, uShadowM: { value: new THREE.Matrix4() }, uMirror: { value: null }, uMirrorM: { value: new THREE.Matrix4() }, uAmb: { value: new THREE.Color(.05, .07, .09) }, uUnder: { value: 0 }, uFlash: { value: 0 }, uVis: { value: 60000 }, uFlat: { value: 0 }, uFlatK: { value: 1 }, uBang: { value: new THREE.Vector4() }, uBangA: { value: 0 }, uDay: DAY };
  const mat = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide,
    vertexShader: `uniform vec2 uCen; uniform float uT; uniform vec4 uLong[8]; uniform float uW[8]; varying vec3 vP;
      void main(){ float r=position.y; vec2 p=uCen+position.xz; float h=0.; vec2 q=vec2(0.); float sp=r*.014+.5;
        for(int i=0;i<8;i++){ vec4 w=uLong[i]; float k=length(w.xy); float f=w.z*(1.-smoothstep(.12,.34,sp*k/6.2831853)); float a=dot(w.xy,p)-uW[i]*uT+w.w; h+=f*sin(a); q+=w.xy/k*f*.8*cos(a); }
        vP=vec3(p.x+q.x,h,p.y+q.y); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: `${SKY_GLSL}${WATER_GLSL}
      #include <packing>
      varying vec3 vP; uniform vec3 uMoon,uTint,uAmb; uniform float uMoonK,uT,uPix,uUnder,uFlash,uVis,uFlat,uFlatK,uBangA; uniform vec4 uBang; uniform sampler2D uSlope,uNoise,uShadow,uMirror; uniform mat4 uShadowM,uMirrorM;
      uniform vec4 uLong[8]; uniform float uW[8]; uniform sampler2D uTrail; uniform vec4 uB[${MAXS}],uS[${MAXS}],uQ[${MAXS}],uK[${MAXK}],uKa[${MAXK}],uF[${MAXF}]; uniform int uNS;
      float shade(vec3 p){ vec4 c=uShadowM*vec4(p,1.); c.xyz/=c.w; if(c.x<.01||c.x>.99||c.y<.01||c.y>.99) return 1.; float s=0.; for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1)-.5,float(i>>1)-.5)/900.; s+=step(c.z-.002,unpackRGBAToDepth(texture2D(uShadow,c.xy+o))); } return s*.25; }
      void main(){
        vec3 V=cameraPosition-vP; float D=length(V); V/=D; float foot=D*uPix/max(abs(V.y),.05);
        vec2 s=vec2(0.); float var=.0062;
        for(int i=0;i<8;i++){ vec4 w=uLong[i]; float k=length(w.xy); float f=1.-smoothstep(.15,.5,foot*k/6.2831853); float a=dot(w.xy,vP.xz)-uW[i]*uT+w.w; float m=w.z*k; s+=w.xy/k*m*f*cos(a); var+=m*m*.5*(1.-f*f); }
        vec4 n1=texture2D(uNoise,vP.xz/61.), n2=texture2D(uNoise,vP.xz/213.+.37), n3=texture2D(uNoise,vP.xz/17.3); float wob=(n1.g-.5)*3.;
        float foam=0., calm=0.; vec2 extra=vec2(0.);
        for(int i=0;i<${MAXS};i++){ if(i>=uNS) break; vec4 X=uB[i]; if(vP.x<X.x||vP.z<X.y||vP.x>X.z||vP.z>X.w) continue; vec4 S=uS[i], Q=uQ[i]; vec2 d=vP.xz-S.xy, fw=S.zw; float l=dot(d,fw); if(l>Q.x+14.) continue; vec2 st=vec2(-fw.y,fw.x); float w=dot(d,st), b=Q.x-l, a=b-2.*Q.x, k=Q.z;
          if(a>0.||uFlat>.5){ // behind her the wake lies where she went: the nearest place on her path
            float best=1e18; vec4 p=texelFetch(uTrail,ivec2(0,i),0), T=p; for(int j=1;j<=${TRAIL};j++){ vec4 q=texelFetch(uTrail,ivec2(j,i),0); vec2 e=p.xy-q.xy, g=vP.xz-q.xy; float ee=dot(e,e); if(ee>.25){ float f=clamp(dot(g,e)/ee,0.,1.); vec2 r=g-e*f; float rr=dot(r,r); if(rr<best){ best=rr; T=mix(q,p,f); fw=e/sqrt(ee); w=dot(r,vec2(-fw.y,fw.x))<0.?-1.:1.; } } p=q; }
            if(best>1e17) continue; w*=sqrt(best); st=vec2(-fw.y,fw.x); a=T.w; b=a+2.*Q.x; k=T.z; }
          float h=abs(w); if(k<.01||h>14.+Q.y*1.6+max(b,0.)*.40) continue;
          float bb=max(b,0.), sg=sign(w), hb=Q.y;
          float hh=hb*smoothstep(0.,Q.x*.42,bb)*(1.-.45*smoothstep(Q.x*1.6,Q.x*2.,bb));
          float crest=1.2+hh+bb*.05*k, wd=1.4+bb*.035; float ridge=exp(-pow((h+wob*.5-crest)/wd,2.))*exp(-bb/(20.+150.*k))*smoothstep(-5.,7.,b);
          foam+=1.5*ridge*k; extra+=st*sg*(crest-h)/wd*ridge*.3*k;
          if(a<0.) foam+=k*.85*exp(-max(h-hh,0.)/(1.4+k*2.2))*step(0.,b)*(.45+.55*exp(-bb/(60.+90.*k)));
          float kel=bb*.34, kr=exp(-pow((h-kel)/(8.+bb*.05),2.))*exp(-bb/(1300.*k+50.))*smoothstep(30.,150.,bb)*k; float ph=(bb*.55+h*1.2)*.105/(.35+k*.65); extra+=normalize(fw*.6+st*sg)*cos(ph)*.075*kr; foam+=.22*kr*smoothstep(.6,1.,sin(ph));
          if(a>-10.){ float aa=max(a,0.), wd2=hb*.62+aa*.026+wob*(1.+aa*.003), in1=smoothstep(wd2,wd2*.5,h)*smoothstep(-10.,14.,a); foam+=k*(in1*(1.25*exp(-aa/(120.+330.*k))+.42*exp(-aa/(900.+1300.*k)))+.4*exp(-pow((h-wd2)/(2.2+aa*.006),2.))*exp(-aa/800.)*step(0.,a)); calm=max(calm,in1*.7*exp(-aa/3000.)); } }
        // the torpedoes' tracks: burnt gas coming up behind them, spreading as it ages
        for(int i=0;i<${MAXK};i++){ vec4 K=uK[i], A=uKa[i]; if(A.x<.5) continue; vec2 e=K.zw-K.xy; float len=length(e); if(len<1.) continue; e/=len; vec2 d=vP.xz-K.xy; float l=dot(d,e); if(l<-10.||l>len) continue; float h=abs(dot(d,vec2(-e.y,e.x))), back=len-l; float wd=1.6+back*.0032; float g=smoothstep(wd+1.2,wd*.3,h+wob*.28*(.4+back*.0006)); foam+=g*(.95*exp(-back/3800.))*smoothstep(0.,30.,back)*A.y; calm=max(calm,g*.6); }
        vec2 wp=vP.xz+(n2.rg-.5)*16.; vec4 t1=texture2D(uSlope,wp/${L}.); mat2 r2=mat2(.956,.292,-.292,.956); vec4 t2=texture2D(uSlope,r2*wp/47.3+.31);
        vec2 s1=t1.rg*2.-1., s2=t2.rg*2.-1.; float gust=.55+.75*n2.r;
        vec2 fs=(s1*1.05+transpose(r2)*s2*.8)*(1.-calm)*gust; float keep=mix(.30,.92,smoothstep(.0,.45,abs(V.y))); s=s*mix(.6,1.,keep)+fs*keep+extra; var+=dot(fs,fs)*(1.-keep*keep);
        var+=(max(t1.b*.25-dot(s1,s1),0.)*1.1+max(t2.b*.25-dot(s2,s2),0.)*.9)*(1.-calm)*gust*gust;
        vec3 n=normalize(vec3(-s.x,1.,-s.y));
        float tex=n1.r*.55+n3.g*.45, fa=clamp(foam,0.,1.12), cov=smoothstep(1.02-fa*.95,1.32-fa*.95,tex+.18)*min(fa*1.6,1.); cov=mix(cov,fa*.62,smoothstep(3.,18.,foot));
        vec3 c;
        if(uUnder>.5){ // the surface from below: a round window of sky overhead, and the dark water mirrored outside it
          vec3 up=-V; vec3 nn=normalize(mix(vec3(0,1,0),n,1.6)); vec3 q=refract(up,-nn,1.333); float ct=abs(dot(up,nn)); vec3 deep=deepAt(up.y);
          vec3 tir=mix(mix(vec3(.0022,.013,.021),vec3(.006,.026,.036),.5+s1.x*1.6),deepAt(.1)*(1.+s1.x*1.6),uDay); vec3 win=vec3(0.); float f=0.; if(dot(q,q)>.01){ q.y=abs(q.y); f=1.-pow(1.-clamp(q.y,0.,1.),4.); win=skyAt(q,4.)*vec3(.62,.95,1.)*1.25+uTint*uMoonK*.75*pow(max(dot(q,uMoon),0.),46.); win*=mix(1.,.35+.65*sunk(cameraPosition.y),uDay); }
          c=mix(tir,win,f); c=mix(c,(uAmb*.9+uTint*uMoonK*.10)*vec3(.6,.9,1.),clamp(cov,0.,.9)*.85); c+=vec3(.7,.35,.12)*uFlash*.2;
          if(uBang.w>0.){ float bd=length(vP-uBang.xyz), h0=-uBang.y, q=uBang.w-bd, fall=pow(h0/bd,1.6); float edge=exp(-pow(q/(10.+bd*.012),2.)), haze=step(0.,q)*smoothstep(0.,30.,q)*uBangA*(.40+.9*smoothstep(.25,.8,texture2D(uNoise,mat2(.8,.6,-.6,.8)*vP.xz/470.+.13).r*.65+texture2D(uNoise,mat2(.5,-.866,.866,.5)*vP.xz/131.).g*.35)); c+=vec3(.30,.62,.62)*fall*(edge*.55+haze*.34); }   /* the front meets the surface, and the water behind it cavitates */ c=mix(deep,c,exp(-D*.0021)); }
        else {
          float nv=dot(n,V); if(nv<.02){ n=normalize(n+V*(.02-nv)); nv=.02; } float sig=sqrt(var), F=.02+.98*pow(1.-nv,5.*exp(-2.69*sig))/(1.+22.7*pow(sig,1.5));
          vec3 r=reflect(-V,n); r.y=abs(r.y)+.25*sig; r=normalize(r); vec3 refl=skyAt(r,clamp(11.4+log2(sig),5.,7.7))*.96; float sh=shade(vP);
          vec4 mc=uMirrorM*vec4(vP.x,0.,vP.z,1.); vec2 mb=mc.xy/mc.w; float jx=(n.x+n.z)*.05; vec4 mr=vec4(0.); for(int i=0;i<5;i++){ float o=(float(i)-1.+n1.r)*.022*(.4+sig*6.); vec4 m=texture2D(uMirror,mb+vec2(jx*(1.+float(i)*.3),-abs(jx)*.8-o)); mr+=m*vec4(m.aaa,1.); } mr/=5.; refl=mix(refl,mr.rgb/max(mr.a,.01),mr.a*.70);
          vec3 body=(vec3(.0009,.0050,.0082)+vec3(.0015,.0075,.0105)*clamp(vP.y*.18+s1.y*.4+.3,0.,1.))*(.6+.6*uMoonK)+uAmb*vec3(.08,.35,.36)*foam*.10; if(uDay>.5) body=(mix(vec3(.004,.026,.046),vec3(.012,.075,.085),clamp(vP.y*.16+s1.y*.4+.25,0.,1.))+vec3(.05,.16,.16)*min(foam,1.)*.5)*(.35+.65*clamp(uMoon.y*2.2,0.,1.));
          vec3 H=normalize(uMoon+V); float hz=max(H.y,.05), al=max(var*2.,.0009); vec2 hs=-H.xz/H.y-s; float Dn=exp(-dot(hs,hs)/al)/(3.14159*al*hz*hz*hz*hz);
          vec3 lum=uTint*uMoonK*.30*min(Dn*(.02+.98*pow(1.-max(dot(H,V),0.),5.))/(4.*max(nv,.12)),9.)*sh;
          vec3 fire=vec3(0.); float near=0.; for(int i=0;i<${MAXF};i++){ vec4 f=uF[i]; if(f.w<=0.) continue; vec3 l=vec3(f.x,42.,f.y)+vec3(0,f.z,0)-vP; float d=length(l); l/=d; vec3 h=normalize(l+V); float hy=max(h.y,.05), a2=max(var*2.6,.002); vec2 q=-h.xz/h.y-s; float dn=exp(-dot(q,q)/a2)/(3.14159*a2*hy*hy*hy*hy); float at=f.w*26000./(d*d+9000.); fire+=vec3(1.,.40,.10)*at*(min(dn*(.02+.98*pow(1.-max(dot(h,V),0.),5.))/(4.*max(nv,.12)),6.)*1.6+.010*max(dot(n,l),0.)); near+=at*max(l.y,.05); }
          c=mix(body,refl,F)+lum+fire; c=mix(c,vec3(.0050,.0128,.0175)*uFlatK+fire,uFlat);   // from high up: an even sea, with no sky in it
          float cap=smoothstep(.83,.96,texture2D(uNoise,vec2(vP.x/150.,vP.z/64.)).g*.6+n1.b*.4+vP.y*.012)*.6*(1.-smoothstep(8.,60.,foot)); float fb=clamp(fa+cap,0.,1.12); cov=max(cov,smoothstep(1.02-fb*.95,1.32-fb*.95,tex+.18)*min(fb*1.6,1.)*(1.-smoothstep(3.,18.,foot)));
          vec3 fc=uAmb*2.1+uTint*uMoonK*.23*sh*clamp(uMoon.y*1.3+.25,0.,1.)*(.7+.3*n3.r)+vec3(1.,.42,.13)*min(near,3.)*.45+uFlash*vec3(.16,.13,.1); c=mix(c,fc,clamp(cov,0.,.95)*(.72+.28*smoothstep(.25,.7,tex)));
          float air=(1.-uFlat)*(1.-exp(-D/uVis)); c=mix(c,skyAt(normalize(vec3(-V.x,.012,-V.z)),3.),air); }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false;
  return { mesh, u, drawSlopes(t) { quad.material.uniforms.t.value = t; const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(qs, qc); renderer.setRenderTarget(old); } };
}
