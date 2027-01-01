// Gunfire, bursts, water, fire and smoke. Everything is a function of the clock, so the scene can be run backwards.
// The numbers of rounds are the AA action form's (300 of 20 mm, 150 of 40 mm, 25 of 5-inch); when each left its gun, how
// far it missed, and every shape of smoke, water and fire are assumed.
function rng(s) { return () => (s = s * 16807 % 2147483647) / 2147483647; }

function makeTracers(rounds) {              // rounds: {p:[x,y,z] muzzle, v:[ft/s], t0, life, w: width ft, c:[r,g,b], len: s of streak}
  const n = rounds.length, g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = (name, k, f) => { const a = new Float32Array(n * k); rounds.forEach((r, i) => a.set(f(r), i * k)); g.setAttribute(name, new THREE.InstancedBufferAttribute(a, k)); };
  A('p0', 3, r => r.p); A('vel', 3, r => r.v); A('tm', 4, r => [r.t0, r.life, r.w, r.len]); A('col', 3, r => r.c); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, px: { value: .001 } },
    vertexShader: `attribute vec3 p0,vel,col; attribute vec4 tm; uniform float t,px; varying vec2 q; varying vec3 c; varying float a;
      void main(){ float s=t-tm.x; q=vec2(position.x,position.y); c=col; a=1.; if(s<0.||s>tm.y){ gl_Position=vec4(2.,2.,2.,1.); return; }
        float tail=max(0.,s-tm.w); vec3 h=p0+vel*s, b=p0+vel*tail; vec3 P=mix(b,h,position.x); vec3 V=cameraPosition-P; float D=length(V); vec3 side=normalize(cross(vel,V));
        float w=max(tm.z,D*px*.85); a=clamp(tm.z/w*2.2,.35,1.)*(1.-smoothstep(tm.y*.8,tm.y,s)); gl_Position=projectionMatrix*viewMatrix*vec4(P+side*position.y*w,1.); }`,
    fragmentShader: `varying vec2 q; varying vec3 c; varying float a; void main(){ float e=1.-abs(q.y); float f=smoothstep(0.,1.,q.x)*smoothstep(0.,.7,e); gl_FragColor=vec4(mix(c,vec3(1.6,1.45,1.1),pow(q.x,6.)*e),f*a);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` }));
  m.frustumCulled = false; m.renderOrder = 6; return m;
}

// One draw of soft billboards. Each: p, v, birth, life, r0, r1, kind, seed, grav, drag, dens
// kinds: 0 grey gun smoke, 1 black burst, 2 water, 3 burning petrol turning to smoke, 4 fire's dark smoke, 5 flash
const PK = 4;
function makePuffs(list, noise, sun, wind) {
  const n = list.length, d = new Float32Array(n * PK * 4);
  list.forEach((q, i) => d.set([...q.p, q.t0, ...q.v, q.life, q.r0, q.r1, q.kind, q.seed, q.grav || 0, q.drag || 0, q.dens === undefined ? 1 : q.dens, q.floor || 0], i * PK * 4));
  const tex = new THREE.DataTexture(d, PK, n, THREE.RGBAFormat, THREE.FloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true;
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const order = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); order.setUsage(THREE.DynamicDrawUsage); g.setAttribute('id', order); g.instanceCount = 0;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
    uniforms: { D: { value: tex }, t: { value: 0 }, uNoise: { value: noise }, uSun: { value: sun }, wind: { value: wind } },
    vertexShader: `attribute float id; uniform sampler2D D; uniform float t; uniform vec3 wind; varying vec2 q; varying vec4 k; varying vec3 R,U,F; varying float dn;
      void main(){ int i=int(id+.5); vec4 a=texelFetch(D,ivec2(0,i),0), b=texelFetch(D,ivec2(1,i),0), c=texelFetch(D,ivec2(2,i),0), e=texelFetch(D,ivec2(3,i),0);
        float s=t-a.w, f=s/b.w; float dr=e.y>0.?(1.-exp(-e.y*s))/e.y:s; vec3 P=a.xyz+(b.xyz-wind*step(.001,e.y))*dr+wind*step(.001,e.y)*s; P.y-=.5*e.x*s*s; if(e.w>.5) P.y=max(P.y,0.);
        float r=mix(c.x,c.y,1.-pow(1.-clamp(f,0.,1.),2.2)); q=position.xy; k=vec4(f,c.z,c.w,s); dn=e.z;
        R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); F=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
        gl_Position=projectionMatrix*viewMatrix*vec4(P+(R*position.x+U*position.y)*r,1.); }`,
    fragmentShader: `uniform sampler2D uNoise; uniform vec3 uSun; varying vec2 q; varying vec4 k; varying vec3 R,U,F; varying float dn;
      void main(){ float r=length(q); if(r>1.) discard; float f=k.x; vec2 o=vec2(fract(k.z*7.13),fract(k.z*3.71)); float ca=cos(k.z*6.28),sa=sin(k.z*6.28); vec2 u=mat2(ca,sa,-sa,ca)*q;
        vec4 n=texture2D(uNoise,u*.17+o+vec2(0.,-k.w*.012)), m=texture2D(uNoise,u*.42+o.yx+k.w*.02); float nn=n.g*.62+m.r*.38;
        float body=1.-r; float a=smoothstep(.04,int(k.y+.5)>2?.95:.62,body*1.25+(nn-.52)*1.35); a*=smoothstep(1.,.86,r);
        vec3 N=normalize(R*(q.x+(n.r-.5)*.9)+U*(q.y+(n.b-.5)*.9)+F*sqrt(max(1.-r*r,0.05))); float li=.5+.5*dot(N,uSun); li=li*li*1.15; vec3 amb=vec3(.42,.50,.60);
        int kd=int(k.y+.5); vec3 c; float al;
        if(kd==0){ al=a*.55*pow(1.-f,1.5); c=vec3(.55,.53,.50)*(li*1.2+amb*.6); }
        else if(kd==1){ al=a*.9*pow(1.-f,.8)*smoothstep(0.,.02,f); c=vec3(.050,.050,.054)*(li*1.7+amb)+vec3(2.6,1.2,.35)*exp(-k.w*26.)*(1.-r); }
        else if(kd==2){ float br=smoothstep(.30,.78,nn+body*.35); al=a*br*pow(1.-f,.7); c=vec3(.80,.86,.90)*(li*1.05+amb*.55); }
        else if(kd==5){ al=0.; c=vec3(5.,2.9,1.1)*pow(max(1.-r,0.),2.4)*(1.-f); }
        else { float smoke=kd==4?1.:smoothstep(.08,.44,f+(.5-nn)*.6); float heat=kd==4?0.:(1.-smoke); al=a*dn*pow(1.-f,kd==4?.9:.65)*smoothstep(0.,.03,f);
          vec3 sc=mix(vec3(.026,.025,.026),vec3(.13,.13,.135),smoothstep(.1,1.,f)*.7)*(li*1.9+amb); vec3 fc=mix(vec3(.62,.085,.012),vec3(2.5,1.02,.20),smoothstep(.42,.80,nn+body*.25-f*.35)); c=sc*(1.-heat)+fc*heat; }
        c*=max(al,kd==5?1.:0.); vec4 z=vec4(c,al); gl_FragColor=vec4(al>.001?c/al:c,1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
        gl_FragColor=vec4(gl_FragColor.rgb*(kd==5?min(dot(c,vec3(.5)),1.):al),al); }` }));
  m.frustumCulled = false; m.renderOrder = 5;
  const key = new Float32Array(n);
  m.userData.update = (t, cam) => {
    m.material.uniforms.t.value = t; const live = [], cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
    for (let i = 0; i < n; i++) { const q = list[i], s = t - q.t0; if (s < 0 || s >= q.life) continue; const dr = q.drag ? (1 - Math.exp(-q.drag * s)) / q.drag : s, k = q.drag ? 1 : 0;
      const x = q.p[0] + (q.v[0] - wind.x * k) * dr + wind.x * k * s, y = q.p[1] + q.v[1] * dr - .5 * (q.grav || 0) * s * s, z = q.p[2] + (q.v[2] - wind.z * k) * dr + wind.z * k * s; key[i] = (x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2; live.push(i); }
    live.sort((a, b) => key[b] - key[a]); live.forEach((v, i) => order.array[i] = v); order.needsUpdate = true; g.instanceCount = live.length; m.visible = live.length > 0;
  };
  return m;
}
