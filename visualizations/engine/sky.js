// The sky, worked out once for each attack and kept as a picture the sea can reflect: u = true bearing / 360,
// v = sqrt(elevation / 90), alpha = how much cloud is in the way. The sun's and moon's places are computed for the hour and
// position, and an attack with the sun up is drawn by day. The clouds and squalls follow the reports' words, their shapes
// are ours, and so is how blue the sky and the water are.
const DAY = { value: 0 };                       // 1 while the attack on the screen, or the sky being drawn, is a daylight one; every shader shares it
// The water seen from inside it. By day its light falls off with depth, to about a third for every 140 feet: open-ocean water.
const WATER_GLSL = `
uniform float uDay;
float sunk(float y){ return mix(1.,exp(min(y,0.)/140.),uDay); }
vec3 deepAt(float up){ return mix(mix(vec3(.0010,.0065,.0115),vec3(.0085,.040,.053),smoothstep(-.75,.6,up)),mix(vec3(.006,.050,.100),vec3(.055,.25,.35),smoothstep(-.85,.75,up))*sunk(cameraPosition.y),uDay); }`;
const SKY_GLSL = `
uniform sampler2D uSky;
vec4 skyRaw(vec3 d, float lod){ float az=atan(d.x,-d.z)/6.2831853; float el=asin(clamp(d.y,0.,1.))/1.5707963; return textureLod(uSky,vec2(fract(az),clamp(sqrt(el),.004,.996)),lod); }
vec3 skyAt(vec3 d, float lod){ return skyRaw(d,lod).rgb; }`;
const moonDir = ([al, az]) => new THREE.Vector3(Math.sin(az * RAD) * Math.cos(al * RAD), Math.sin(al * RAD), -Math.cos(az * RAD) * Math.cos(al * RAD));
const moonTint = al => new THREE.Color().setRGB(1, mix(.80, .96, smooth(al / 22)), mix(.56, 1.02, smooth(al / 26)));

const sunTint = al => new THREE.Color().setRGB(1, mix(.60, .97, smooth(al / 24)), mix(.30, .91, smooth(al / 30)));
// what a daylight attack gets where its own sky doesn't say: the sun's strength, the sky's light on things, and the exposure
const dayLight = al => { const h = smooth((al + 3) / 33); return { k: mix(.7, 2.3, h), amb: [mix(.08, .165, h), mix(.10, .215, h), mix(.13, .275, h)], expo: mix(1.35, .92, h), high: mix(.5, 1, h) }; };

function bakeSky(R, a) {                       // a: {light:[alt, az] of the sun or moon, day, cover, squalls:[[bearing, half width, dark, height deg]], veil, seed}
  const rt = new THREE.WebGLRenderTarget(2048, 1024, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping, depthBuffer: false });
  const sq = Array.from({ length: 5 }, (_, i) => a.squalls[i] ? new THREE.Vector4(a.squalls[i][0] * RAD, a.squalls[i][1] * RAD, a.squalls[i][2], a.squalls[i][3] * RAD) : new THREE.Vector4(0, .01, 0, .1));
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { M: { value: moonDir(a.light) }, mc: { value: (a.day ? sunTint : moonTint)(a.light[0]).lerp(new THREE.Color(.74, .86, 1), a.glow ? .55 : 0) }, day: { value: a.day ? a.high : 0 }, cover: { value: a.cover }, veil: { value: a.veil }, seed: { value: a.seed }, glow: { value: a.glow || 1 }, sq: { value: sq } },
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 v; uniform vec3 M,mc; uniform float cover,veil,seed,glow,day; uniform vec4 sq[5];
      float h(vec2 p){ p=fract(p*vec2(123.34,456.21)+seed); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float s=0.,a=.5; mat2 r=mat2(.8,.6,-.6,.8); for(int i=0;i<7;i++){ s+=a*n(p); p=r*p*2.03+7.1; a*=.5; } return s; }
      void main(){ float az=v.x*6.2831853, el=v.y*v.y*1.5707963; vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el)); float g=max(dot(d,M),0.), up=smoothstep(-.02,.12,M.y);
        float low=1.-smoothstep(.0,.5,el);
        vec3 c=mix(vec3(.0095,.019,.040),vec3(.040,.066,.098),pow(low,2.2)); c+=mc*(.075*glow*pow(g,5.)+.16*mix(glow,1.,.3)*pow(g,40.)+.42*mix(glow,1.,.6)*pow(g,420.))*mix(.55,1.,up);
        if(day>0.) c=(mix(vec3(.050,.135,.36),vec3(.40,.55,.72),exp(-el*3.4))*mix(1.,.86,smoothstep(.2,-1.,dot(d,M)))+mc*(.10*pow(g,4.)+.26*pow(g,30.)+.8*pow(g,500.)))*day;
        vec2 p=d.xz/(d.y+.055); float big=fbm(p*.33+seed*3.), sm=fbm(p*1.15+big*1.7+9.); float den=smoothstep(1.-cover,1.-cover+.34,big*.62+sm*.52+.03); den=max(den,veil*smoothstep(.15,.8,big+.25)); den*=mix(.75,1.,smoothstep(.01,.10,el));
        float s2=fbm((p+normalize(M.xz+1e-4)*.16)*1.15+big*1.7+9.), rim=clamp((sm-s2)*3.2+.35,0.,1.);
        vec3 lit=mc*((.030+.12*rim)*mix(glow,1.,.45)+.50*glow*pow(g,9.)*(1.-den*.55)+.9*mix(glow,1.,.35)*pow(g,120.)*(1.-den*.8)); vec3 cl=mix(vec3(.014,.022,.034),lit,mix(.45,.9,up)); if(day>0.) cl=(mix(vec3(.30,.36,.44),mc*.98,clamp(rim*1.1-den*.25+.12,0.,1.))+mc*.5*pow(g,14.)*(1.-den*.7))*day; c=mix(c,cl,den*.93); if(day>0.) c=mix(c,vec3(.44,.56,.69)*day,.75*exp(-el*16.));
        float A=den;
        for(int i=0;i<5;i++){ float da=abs(mod(az-sq[i].x+3.1415927,6.2831853)-3.1415927); float e=n(vec2(az*9.+float(i)*3.,1.))*.35; float w=1.-smoothstep(sq[i].y*(.62+e),sq[i].y*(1.02+e),da+el*.12); float hgt=1.-smoothstep(sq[i].w*.7,sq[i].w*1.5,el+.05*fbm(vec2(az*7.,el*4.)));
          float st=.86+.28*n(vec2(az*95.+el*22.,el*3.)); vec3 rc=mix(vec3(.0062,.0105,.016),vec3(.020,.030,.041),.35+.4*fbm(vec2(az*6.,el*5.)))*st; if(day>0.) rc=mix(vec3(.13,.17,.21),vec3(.27,.33,.39),.35+.4*fbm(vec2(az*6.,el*5.)))*st*day; float k=w*hgt*sq[i].z; c=mix(c,rc,k); A=max(A,k); }
        gl_FragColor=vec4(c,A); }` }));
  const s = new THREE.Scene(); s.add(q); const old = R.getRenderTarget(), tm = R.toneMapping, oe = R.outputEncoding; R.toneMapping = THREE.NoToneMapping; R.setRenderTarget(rt); R.render(s, new THREE.Camera()); R.setRenderTarget(old); R.toneMapping = tm; q.material.dispose(); return rt.texture;
}

function makeSky() {
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uSky: { value: null }, uMoon: { value: new THREE.Vector3(0, 1, 0) }, uTint: { value: new THREE.Color(1, 1, 1) }, uLod: { value: 0 }, uDisc: { value: 1 }, uSun: { value: new THREE.Vector3(0, -1, 0) }, uUnder: { value: 0 }, uFlash: { value: 0 }, uDay: DAY },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `${SKY_GLSL}${WATER_GLSL} varying vec3 d; uniform vec3 uMoon,uTint,uSun; uniform float uLod,uDisc,uUnder,uFlash;
      float hh(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      void main(){ vec3 v=normalize(d);
        if(uUnder>.5){ gl_FragColor=vec4(deepAt(v.y),1.); }
        else { vec4 s=skyRaw(v,uLod); vec3 c=s.rgb; if(v.y<0.) c=mix(c,mix(vec3(.006,.012,.018),vec3(.05,.11,.16),uDay),smoothstep(0.,-.05,v.y));
          if(uDisc>.5){ vec3 X=normalize(cross(vec3(0,1,0),uMoon)), Y=cross(uMoon,X); vec2 m=vec2(dot(v,X),dot(v,Y))/.00465; if(dot(v,uMoon)>0.){ float rr=length(m); float a=1.-smoothstep(1.-fwidth(rr)*1.4,1.,rr); if(uDay>.5) c+=uTint*(1.-s.a*.96)*(a*40.+1.6*exp(-max(rr-1.,0.)*.55)); else { vec2 sd=normalize(vec2(dot(uSun,X),dot(uSun,Y))); float x=dot(m,sd), y=dot(m,vec2(-sd.y,sd.x)); float li=smoothstep(-.18,.12,x+.6*sqrt(max(1.-y*y,0.))); float mare=.82+.18*sin(m.x*4.+1.)*sin(m.y*3.7+.4); c+=uTint*a*(1.-s.a*.93)*(li*mare*2.6+.01); } } }
          c+=vec3(.05,.055,.07)*uFlash; gl_FragColor=vec4(c,1.); }
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), mat); m.frustumCulled = false; m.renderOrder = -10; return m;
}

// The stars where they stood: the catalogue's places, turned for each attack's sidereal time and latitude. How bright they
// look is ours: a moonlit sky hides the faint ones, and air near the horizon dims the rest.
function starDir(ra, de, n) { const H = (n.lst - ra) * RAD, d = de * RAD, f = n.lat * RAD, y = Math.sin(d) * Math.sin(f) + Math.cos(d) * Math.cos(f) * Math.cos(H); return [-Math.cos(d) * Math.sin(H), y, -(Math.sin(d) * Math.cos(f) - Math.cos(d) * Math.sin(f) * Math.cos(H))]; }
function makeStars(n, limit) {
  const P = [], C = [], add = (d, mag, bv) => { if (d[1] < .005) return; const m = mag + .22 * (1 / (d[1] + .035) - 1), w = clamp((bv + .1) / 1.7, 0, 1); if (m > limit) return; P.push(...d); C.push(mix(.78, 1, clamp(w * 2.2, 0, 1)), mix(.88, .80, w), mix(1, .56, w), limit - m); };
  for (let i = 0; i < STARS.length; i += 4) add(starDir(STARS[i], STARS[i + 1], n), STARS[i + 2], STARS[i + 3]);
  for (const [name, al, az, mag] of n.planets) { const v = moonDir([al, az]); add([v.x, v.y, v.z], mag, name === 'Mars' ? 1.4 : .7); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('c', new THREE.Float32BufferAttribute(C, 4));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uSky: { value: null }, uPr: { value: 1 } },
    vertexShader: `${SKY_GLSL} attribute vec4 c; uniform float uPr; varying vec3 k; void main(){ float A=skyRaw(position,1.).a, b=c.w; k=c.rgb*(.34+.9*smoothstep(0.,3.4,b))*smoothstep(0.,.5,b)*pow(1.-clamp(A,0.,1.),1.25); vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; gl_PointSize=uPr*(2.1+.75*max(b-1.2,0.)); }`,
    fragmentShader: `varying vec3 k; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(k*smoothstep(1.,.15,r),1.); }` }));
  m.frustumCulled = false; m.renderOrder = -9; return m;
}
