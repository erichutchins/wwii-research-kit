// Water thrown up, fire, smoke, bubbles and shot. Everything is a function of the attack's clock, so the clock can run
// backwards. When a ship was hit is the record's; the shape of every column, flame and trail of smoke is ours.
function rng(s) { return () => (s = s * 16807 % 2147483647) / 2147483647; }

function makeTracers(rounds) {              // rounds: {p:[x,y,z] muzzle, v:[ft/s], t0, life, w: width ft, c:[r,g,b], len: s of streak}
  const n = rounds.length, g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = (name, k, f) => { const a = new Float32Array(n * k); rounds.forEach((r, i) => a.set(f(r), i * k)); g.setAttribute(name, new THREE.InstancedBufferAttribute(a, k)); };
  A('p0', 3, r => r.p); A('vel', 3, r => r.v); A('tm', 4, r => [r.t0, r.life, r.w, r.len]); A('col', 3, r => r.c); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, px: { value: .001 } },
    vertexShader: `attribute vec3 p0,vel,col; attribute vec4 tm; uniform float t,px; varying vec2 q; varying vec3 c; varying float a;
      void main(){ float s=t-tm.x; q=vec2(position.x,position.y); c=col; a=1.; if(s<0.||s>tm.y){ gl_Position=vec4(2.,2.,2.,1.); return; }
        float tail=max(0.,s-tm.w); vec3 g=vec3(0.,-16.1,0.); vec3 h=p0+vel*s+g*s*s, b=p0+vel*tail+g*tail*tail; vec3 P=mix(b,h,position.x); vec3 V=cameraPosition-P; float D=length(V); vec3 side=normalize(cross(vel,V));
        float w=max(tm.z,D*px*1.35); a=clamp(tm.z/w*2.4,.75,1.)*(1.-smoothstep(tm.y*.8,tm.y,s)); gl_Position=projectionMatrix*viewMatrix*vec4(P+side*position.y*w,1.); }`,
    fragmentShader: `varying vec2 q; varying vec3 c; varying float a; void main(){ float e=1.-abs(q.y); float f=smoothstep(0.,1.,q.x)*smoothstep(0.,.7,e); gl_FragColor=vec4(mix(c*1.6,vec3(3.2,2.3,1.4),pow(q.x,4.)*e),f*a);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` }));
  m.frustumCulled = false; m.renderOrder = 6; return m;
}

// One draw of soft billboards. Each: p, v, t0, life, r0, r1, kind, seed, grav, drag, dens, floor
// kinds: 2 water, 3 fire turning to smoke, 4 fire's dark smoke, 5 flash, 6 bubbles under water, 7 flash under water
const PK = 4;
function makePuffs(list, noise, L) {        // L: {moon, tint, k, amb} for the attack; lights the water and the smoke
  const n = Math.max(list.length, 1), rows = Math.ceil(n / 256), d = new Float32Array(rows * 256 * PK * 4);   // 256 to a row: a graphics card has a limit to a texture's height
  list.forEach((q, i) => d.set([...q.p, q.t0, ...q.v, q.life, q.r0, q.r1, q.kind, q.seed, q.grav || 0, q.drag || 0, q.dens === undefined ? 1 : q.dens, q.floor || 0], i * PK * 4));
  const tex = new THREE.DataTexture(d, PK * 256, rows, THREE.RGBAFormat, THREE.FloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true;
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const order = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); order.setUsage(THREE.DynamicDrawUsage); g.setAttribute('id', order); g.instanceCount = 0;
  const wind = new THREE.Vector3(Math.sin(37 * RAD) * 14, 0, -Math.cos(37 * RAD) * 14);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
    uniforms: { D: { value: tex }, t: { value: 0 }, uNoise: { value: noise }, uMoon: { value: L.moon }, uTint: { value: L.tint }, uK: { value: L.k }, uAmb: { value: L.amb }, wind: { value: wind }, uF: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] }, uUnder: { value: 0 }, uBig: { value: 1 }, uDay: DAY },
    vertexShader: `attribute float id; uniform sampler2D D; uniform float t,uBig; uniform vec3 wind; varying vec2 q; varying vec4 k; varying vec3 R,U,F,W; varying float dn;
      void main(){ int i=int(id+.5); ivec2 o=ivec2((i%256)*4,i/256); vec4 a=texelFetch(D,o,0), b=texelFetch(D,o+ivec2(1,0),0), c=texelFetch(D,o+ivec2(2,0),0), e=texelFetch(D,o+ivec2(3,0),0);
        float s=t-a.w, f=s/b.w; vec3 wd=c.z>5.5?vec3(0.):wind*step(.001,e.y); if(c.z>2.5&&c.z<4.5) wd.y=c.z>3.5?17.:11.; float dr=e.y>0.?(1.-exp(-e.y*s))/e.y:s; vec3 P=a.xyz+(b.xyz-wd)*dr+wd*s; P.y-=.5*e.x*s*s; if(e.w>.5&&e.w<1.5) P.y=max(P.y,0.); if(e.w>1.5) P.y=min(P.y,-1.);
        float r=mix(c.x,c.y,1.-pow(1.-clamp(f,0.,1.),2.2))*uBig; q=position.xy; k=vec4(f,c.z,c.w,s); dn=e.z;
        R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); F=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
        W=P+(R*position.x+U*position.y)*r; gl_Position=projectionMatrix*viewMatrix*vec4(W,1.); }`,
    fragmentShader: `${WATER_GLSL} uniform sampler2D uNoise; uniform vec3 uMoon,uTint,uAmb; uniform float uK,uUnder; uniform vec4 uF[3]; varying vec2 q; varying vec4 k; varying vec3 R,U,F,W; varying float dn;
      void main(){ float r=length(q); if(r>1.) discard; float f=k.x; vec2 o=vec2(fract(k.z*7.13),fract(k.z*3.71)); float ca=cos(k.z*6.28),sa=sin(k.z*6.28); vec2 u=mat2(ca,sa,-sa,ca)*q;
        vec4 n=texture2D(uNoise,u*.17+o+vec2(0.,-k.w*.012)), m=texture2D(uNoise,u*.42+o.yx+k.w*.02); float nn=n.g*.62+m.r*.38; int kd=int(k.y+.5);
        float body=1.-r; float a=smoothstep(.04,kd>2?.95:.62,body*1.25+(nn-.52)*1.35); a*=smoothstep(1.,.86,r);
        vec3 N=normalize(R*(q.x+(n.r-.5)*.9)+U*(q.y+(n.b-.5)*.9)+F*sqrt(max(1.-r*r,0.05))); float li=.5+.5*dot(N,uMoon); li=li*li*1.15; vec3 L=uAmb*2.2+uTint*uK*li*.30;
        for(int i=0;i<3;i++){ if(uF[i].w<=0.) continue; vec3 l=vec3(uF[i].x,36.+uF[i].z,uF[i].y)-W; float d=length(l); L+=vec3(1.,.42,.12)*uF[i].w*22000./(d*d+7000.)*(.35+.65*max(dot(N,l/d),0.)); }
        vec3 c; float al;
        if(kd==2){ float br=smoothstep(.30,.78,nn+body*.35); al=a*br*pow(1.-f,.7)*dn; c=vec3(.86,.92,.96)*L; if(uDay>.5){ al=min(al*1.9,1.); c*=1.3*(.72+.4*nn); } }
        else if(kd==5||kd==7){ al=0.; c=(kd==5?vec3(6.,3.1,1.1)*dn:vec3(.30,.75,.62)*dn)*pow(max(1.-r,0.),kd==5?2.4:3.)*(1.-f); }
        else if(kd==6){ al=a*pow(1.-f,.8)*.5*dn; c=(uAmb*3.+uTint*uK*.13+.02)*vec3(.55,.95,1.)*(.55+.9*nn)*mix(1.,.55*sunk(W.y),uDay); float D=length(cameraPosition-W); al*=exp(-D*.0021); }
        else { float smoke=kd==4?1.:smoothstep(.10,.50,f+(.5-nn)*.6); float heat=kd==4?0.:(1.-smoke); al=a*dn*pow(1.-f,kd==4?.9:.65)*smoothstep(0.,.03,f);
          vec3 sc=mix(vec3(.05),vec3(.20,.20,.21),smoothstep(.1,1.,f))*(uAmb*2.2+(L-uAmb*2.2)*.55)*(.35+1.35*smoothstep(.3,.75,nn))*1.2; vec3 fc=mix(vec3(.55,.070,.010),vec3(2.6,1.0,.20),smoothstep(.42,.80,nn+body*.25-f*.35)); c=sc*(1.-heat)+fc*heat; }
        float g=(kd==5||kd==7)?1.:0.; if(g<.5&&al<.002) discard; gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
        gl_FragColor=vec4(gl_FragColor.rgb*(g>.5?min(dot(c,vec3(.5)),1.):al),al); }` }));
  m.frustumCulled = false; m.renderOrder = 5; const key = new Float32Array(n);
  m.userData.update = (t, cam) => { m.material.uniforms.t.value = t; const live = [], cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
    for (let i = 0; i < list.length; i++) { const q = list[i], s = t - q.t0; if (s < 0 || s >= q.life) continue; const dr = q.drag ? (1 - Math.exp(-q.drag * s)) / q.drag : s, k = q.drag && q.kind < 6 ? 1 : 0;
      const x = q.p[0] + (q.v[0] - wind.x * k) * dr + wind.x * k * s, up = q.kind === 4 ? 17 : q.kind === 3 ? 11 : 0, y = q.p[1] + (q.v[1] - up) * dr + up * s - .5 * (q.grav || 0) * s * s, z = q.p[2] + (q.v[2] - wind.z * k) * dr + wind.z * k * s; key[i] = (x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2; live.push(i); }
    live.sort((a, b) => key[b] - key[a]); live.forEach((v, i) => order.array[i] = v); order.needsUpdate = true; g.instanceCount = live.length; m.userData.live = live.length; m.visible = live.length > 0; };
  return m;
}
