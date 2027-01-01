// The depth charges. The order of events is the Bureau of Ships' (War Damage Report 58, section XV): a shock front that runs
// out at about 4,900 feet a second and comes back from the surface as a tension wave, and a bubble of gas that swells to some
// 13 feet, falls in, swells again, and breaks up. The bubble's timing is Cole's formula for the charge taken as 300 lb of TNT.
// Where a charge went off is ours; so is how far you can see.
const SEA_C = 4900, PULSE = [[0, .28, 13], [.28, .22, 9.2], [.50, .18, 6.6]], BROKEN = .68;
const bubbleR = s => { for (const [a, d, r] of PULSE) if (s >= a && s < a + d) { const u = (s - a) / d; return Math.max(r * Math.pow(Math.sin(Math.PI * u), .5), a === 0 && u < .5 ? .8 : 2.6); } return 0; };

function makeBubble() {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 24), new THREE.ShaderMaterial({ transparent: true, uniforms: { r: { value: 1 }, s: { value: 0 }, lit: { value: 0 }, o: { value: 1 }, uDay: DAY },
    vertexShader: `uniform float r,s; varying vec3 N,W; varying float h;
      float n(vec3 p){ return sin(p.x*1.7+sin(p.y*2.3+s*9.))*sin(p.y*1.9+sin(p.z*2.1))*sin(p.z*1.6+sin(p.x*2.7-s*7.)); }
      void main(){ vec3 p=position; h=n(p*2.6)*.6+n(p*6.1+3.)*.3+n(p*13.+7.)*.16; float k=.05+.16*smoothstep(.2,.6,s); vec3 q=p*(1.+h*k); q.y*=1.-.12*smoothstep(.25,.6,s); W=(modelMatrix*vec4(q*r,1.)).xyz; N=normalize(p+h*k*.8); gl_Position=projectionMatrix*viewMatrix*vec4(W,1.); }`,
    fragmentShader: `${WATER_GLSL} uniform float s,lit,o; varying vec3 N,W; varying float h;
      void main(){ vec3 V=normalize(cameraPosition-W); vec3 n=normalize(N); float e=1.-abs(dot(n,V)), up=.5+.5*n.y; float foam=smoothstep(-.25,.55,h)*mix(.35,1.,smoothstep(.1,.5,s));
        vec3 c=mix(vec3(.004,.022,.030),vec3(.050,.165,.190),up*up); c=mix(c,vec3(.11,.27,.29)*(.35+.9*up),foam*.7); c+=vec3(.12,.32,.34)*pow(e,3.)*(.3+up); c+=vec3(1.6,2.1,2.0)*lit;
        float D=length(cameraPosition-W); c*=1.+uDay*5.*sunk(W.y); vec3 deep=deepAt(-V.y); c=mix(deep,c,exp(-D*.0014)); gl_FragColor=vec4(c,o);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` })); m.visible = false; m.frustumCulled = false; return m;
}

// The wave is seen only by what it bends: the picture is copied, then drawn again through the front, a shell of pressed water.
function makeShock(R) {
  const tex = new THREE.DataTexture(null, 4, 4, THREE.RGBFormat); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false; let W = 0, H = 0;
  const u = { T: { value: tex }, C: { value: [new THREE.Vector4(), new THREE.Vector4()] }, A: { value: new THREE.Vector2() }, eye: { value: new THREE.Vector3() }, inv: { value: new THREE.Matrix4() }, foc: { value: new THREE.Vector2() }, right: { value: new THREE.Vector3() }, up: { value: new THREE.Vector3() }, B: { value: new THREE.Vector3() }, F: { value: 0 } };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: u, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 v; uniform sampler2D T; uniform vec4 C[2]; uniform vec2 A,foc; uniform vec3 eye,right,up,B; uniform mat4 inv; uniform float F;
      void main(){ vec4 q=inv*vec4(v*2.-1.,1.,1.); vec3 d=normalize(q.xyz/q.w-eye); vec2 off=vec2(0.); float glow=0.;
        for(int i=0;i<2;i++){ float a=i==0?A.x:A.y, r=C[i].w; if(a<=0.||r<2.) continue; vec3 e=C[i].xyz-eye; float tc=dot(d,e); if(tc<=0.||dot(e,e)<r*r) continue; vec3 P=eye+d*tc; vec3 m=P-C[i].xyz; float b=length(m); if(b>=r||P.y>0.) continue;
          float w=min(10.+r*.045,r*.6), ri=r-w, L=2.*sqrt(max(r*r-b*b,0.)); if(b<ri) L-=2.*sqrt(max(ri*ri-b*b,0.)); float x=(b-ri)/(w*.55), g=-2.3*x*exp(-x*x)-.5*exp(-x*x*.35);
          float edge=smoothstep(0.,.45,(r-b)/w); g*=edge; vec3 dirn=m/max(b,.01); off+=vec2(dot(dirn,right),dot(dirn,up))*g*a*foc*9./tc; glow+=(i==0?1.:-.45)*a*edge*min(L/r,1.3); }
        vec3 c=vec3(texture2D(T,v+off*vec2(1.)).r,texture2D(T,v+off*1.05).g,texture2D(T,v+off*1.10).b); c+=vec3(.10,.17,.17)*glow;
        if(F>.001){ vec3 e=B-eye; float tc=dot(d,e), b=length(e-d*tc); c+=vec3(.62,.95,.92)*F*(1.6*exp(-b*b/260.)+.55*exp(-b/42.)+.20*exp(-b/190.))*step(0.,tc); }
        gl_FragColor=vec4(c,1.); }` }));
  const sc = new THREE.Scene(); sc.add(quad); const cm = new THREE.Camera(), O = new THREE.Vector2(), Z = new THREE.Vector2();
  return (cam, near, s) => {                     // near: the one charge close enough to watch, s seconds since it went off
    const r = Math.max(0, s) * SEA_C, live = s >= 0 && r < 2600; if (!live) return; R.getDrawingBufferSize(Z); if (Z.x !== W || Z.y !== H) { W = Z.x; H = Z.y; tex.dispose(); tex.image = { data: null, width: W, height: H }; tex.needsUpdate = true; }
    R.copyFramebufferToTexture(O, tex); u.C.value[0].set(near.x, near.y, near.z, r); u.C.value[1].set(near.x, -near.y, near.z, r); const a = Math.min(1, Math.pow(130 / Math.max(r, 1), .75)); u.A.value.set(a, r > -near.y ? a * .8 : 0);
    u.eye.value.copy(cam.position); u.inv.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse); u.right.value.setFromMatrixColumn(cam.matrixWorld, 0); u.up.value.setFromMatrixColumn(cam.matrixWorld, 1); const f = .5 / Math.tan(cam.fov * RAD / 2); u.foc.value.set(f / cam.aspect, f); u.B.value.copy(near); u.F.value = Math.exp(-s / .022) * 1.1 + .05 * Math.exp(-Math.pow((s - .28) / .008, 2));
    const old = R.autoClear; R.autoClear = false; R.render(sc, cm); R.autoClear = old;
  };
}
