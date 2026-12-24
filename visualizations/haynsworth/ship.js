// USS Haynsworth. The hull is lofted from eleven cross sections traced from the Sumner class general plans and stretched
// to the traced deck edge. The superstructure is from the Bureau of Ships' general arrangement of the class's superstructure
// deck and bridges and its outboard profile (1947; Internet Archive dd710ga1947v2), set fore and aft by the kit's profile of
// her and checked against photographs of sister hulls in 1944-45; what is `assumed` below is ours. Local frame: feet,
// x forward from amidships, y up from the waterline, z to starboard. x below is feet from the stern, as on the plans.
const DWL = 13.1, MID = 188;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const table = (tab, x) => { if (x <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [a, b] = tab[i - 1], [c, d] = tab[i]; return lerp(b, d, (x - a) / ((c - a) || 1)); } return tab[tab.length - 1][1]; };
const SHEER = [[0, 22.6], [10.3, 22.6], ...STATIONS.map(s => [s.x, s.deck_z]), [376.2, 32.2]];
const deckY = x => table(SHEER, x) - DWL, deckHB = x => table(PLAN, x);
// the drawing puts the main deck at 11.5 ft all along; feet of structures come down (or up) to the plans' deck
const DRAWN_FWD = [[300, 19.6], [335, 22], [352, 23.4], [370, 24.9], [376, 25.3]];
function lift(x, h) { if (x >= 300) return h + deckY(x) - table(DRAWN_FWD, x) + 1.2; return h + (deckY(x) - 11.5) * (1 - clamp((h - 11.5) / 28, 0, 1)); }

// paint with a little weather in it, so large flats don't read as plastic
// one material to each kind of paint, however often it is asked for
const PAINTS = new Map();
function paint(color, rough = .62, o = {}) { const k = [color, rough, !!o.wall, o.hull || '', o.side || 0].join(); if (!PAINTS.has(k)) PAINTS.set(k, mixPaint(color, rough, o)); return PAINTS.get(k); }
function mixPaint(color, rough, { hull, wall, ...opt }) {
  const top = color === 0x858c92 && !hull;      // Measure 22 has the upright surfaces haze grey and everything seen from above deck blue
  if (wall) hull = 'float up=smoothstep(0.,3.2,q.y); diffuseColor.rgb*=mix(.62,1.,up); float sm=step(.988,fract(q.x/7.5))+step(.975,fract(q.y/4.2+.5)); diffuseColor.rgb*=1.-.13*min(sm,1.); float run=smoothstep(.62,.9,pn(vec3(q.x*1.9,q.y*.07,q.z*1.9+4.))); diffuseColor.rgb*=mix(vec3(1.),vec3(.86,.80,.74),run*.5);';
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).convertSRGBToLinear(), roughness: rough, metalness: 0, envMapIntensity: .9, ...opt }); m.userData = { paint: true, local: !!wall };
  m.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute vec3 q0; varying vec3 vL; varying float vUp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=q0; vUp=normal.y;');
    sh.fragmentShader = `varying vec3 vL; varying float vUp;
      float ph(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float pn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(ph(i),ph(i+vec3(1,0,0)),f.x),mix(ph(i+vec3(0,1,0)),ph(i+vec3(1,1,0)),f.x),f.y),mix(mix(ph(i+vec3(0,0,1)),ph(i+vec3(1,0,1)),f.x),mix(ph(i+vec3(0,1,1)),ph(i+vec3(1,1,1)),f.x),f.y),f.z); }
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 q=vL; float streak=pn(vec3(q.x*1.3,q.y*.09,q.z*1.3)), blot=pn(q*.11), fine=pn(q*2.1); diffuseColor.rgb*=.84+.16*streak+.12*blot+.05*fine; ${hull || ''} ${top ? 'diffuseColor.rgb*=mix(vec3(1.),vec3(.30,.36,.45),smoothstep(.72,.9,vUp));' : ''} }`);
  }; m.customProgramCacheKey = () => 'paint' + (top ? 'top' : '') + (wall ? 'wall' : hull ? 'hull' : ''); return m;
}

const rad0 = d => d * Math.PI / 180;
function buildShip() {
  const ship = new THREE.Group(), C = { blue: 0x3d4550, grey: 0x858c92, deck: 0x38424d, dark: 0x303438 };
  const wallM = paint(C.grey, .62, { wall: true }), grey = paint(C.grey), blue = paint(C.deck, .85), dark = paint(C.dark, .55), black = paint(0x17181a, .5);
  const add = (m, parent = ship) => { m.castShadow = m.receiveShadow = true; parent.add(m); return m; };

  function rod0(a, b, r0, r1 = r0, mat = dark) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = add(new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, A.distanceTo(B), 8), mat)); m.position.copy(A).lerp(B, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return m; }
  // ---- hull
  const N = STATIONS[0].pts.length, f206 = [];
  for (let j = 0; j < N; j++) { const t = j / (N - 1); f206.push([t < .55 ? lerp(0, 12.6, t / .55) : lerp(12.6, 14.6, Math.sqrt((t - .55) / .45)), t < .55 ? lerp(10.2, 11.4, t / .55) : lerp(11.4, 22.6, (t - .55) / .45)]); }
  const st = [{ x: 10.3, pts: f206 }, ...STATIONS].map(s => ({ x: s.x, p: s.pts.map(([h, z]) => [h / s.pts[N - 1][0], z]) }));
  const at = x => { let i = 0; while (i < st.length - 2 && x > st[i + 1].x) i++; const a = st[i], b = st[i + 1], t = clamp((x - a.x) / (b.x - a.x), 0, 1); return a.p.map((q, j) => [lerp(q[0], b.p[j][0], t), lerp(q[1], b.p[j][1], t)]); };
  const rows = [], xs = []; for (let x = 0; x < 363.8; x += x < 12 ? 1 : 2) xs.push(x); xs.push(363.8);
  for (const x of xs) { const sp = at(Math.max(x, 10.3)), W = deckHB(x), D = table(SHEER, x), zt = sp[N - 1][1]; rows.push(sp.map(([h, z], j) => { let q = z + (D - zt) * (j / (N - 1)) ** 2; if (x < 10.3) q = lerp(11.6, q, Math.min(1, x / 10.3) * .6 + .4); return [x, h * W, q]; })); }
  const STEM = [[0, 369.6], [3, 370.7], [8, 371.3], [15, 372.4], [24, 374.2], [32.2, 376.2]], last = rows[rows.length - 1];
  for (const t of [.2, .4, .6, .8, 1]) rows.push(last.map(([x, h, z]) => [lerp(x, table(STEM, z), t), h * (1 - t), z]));
  const pos = [], idx = [];
  for (const s of [1, -1]) { const base = pos.length / 3; for (const r of rows) for (const [x, h, z] of r) pos.push(x - MID, z - DWL, s * h);
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < N - 1; j++) { const a = base + i * N + j, b = a + N; s > 0 ? idx.push(a, b, a + 1, a + 1, b, b + 1) : idx.push(a, a + 1, b, a + 1, b + 1, b); } }
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hg.setIndex(idx); hg.computeVertexNormals();
  const low = Math.min(...xs.map(deckY));
  const v3 = c => { const k = new THREE.Color(c).convertSRGBToLinear(); return `vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`; };
  // navy blue to the lowest point of the main deck, haze grey above (the October 1945 photograph's two tones); boot top black
  add(new THREE.Mesh(hg, paint(0xffffff, .5, { side: THREE.DoubleSide, hull: `vec3 base=vL.y<-2.6?${v3(0x6d2a20)}:vL.y<2.?${v3(0x1c1e20)}:vL.y<${low.toFixed(2)}?${v3(C.blue)}:${v3(C.grey)}; diffuseColor.rgb*=base; float seam=smoothstep(.10,.0,abs(fract(vL.x/20.)-.5)*20.-9.92)*.0; float st2=step(.985,fract(vL.x/20.))+step(.97,fract(vL.y/6.5)); diffuseColor.rgb*=1.-.10*min(st2,1.); float wet=smoothstep(7.,0.,vL.y); diffuseColor.rgb*=1.-.28*wet;` })));
  const dp = [], di = []; rows.forEach((r, i) => { const [x, h, z] = r[N - 1]; dp.push(x - MID, z - DWL + .04, h, x - MID, z - DWL + .55, 0, x - MID, z - DWL + .04, -h); if (i) { const a = 3 * (i - 1); di.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); } });
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3)); dg.setIndex(di); dg.computeVertexNormals();
  add(new THREE.Mesh(dg, paint(C.deck, .85, { side: THREE.DoubleSide })));

  // guard rails round every weather deck (assumed): posts and two wires
  const posts = [], wires = [];
  function rail(p) { for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 6)); for (let k = 0; k < n; k++) posts.push([lerp(a[0], b[0], k / n), a[1], lerp(a[2], b[2], k / n)]); for (const h of [1.5, 3.1]) wires.push(a[0], a[1] + h, a[2], b[0], b[1] + h, b[2]); } }

  // ---- houses: a bevelled block from drawn heights, its deck painted blue
  function plan(pts, y0, y1, mat = wallM, cap = blue) {          // pts: [x from stern, z] round the block, seen from above
    const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x - MID, -z)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: true, bevelThickness: .12, bevelSize: .12, bevelSegments: 1 }); g.rotateX(-Math.PI / 2);
    const m = add(new THREE.Mesh(g, [mat, mat])); m.position.y = y0;
    if (cap) { const c = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2((x - MID), -z * .985)))); c.rotateX(-Math.PI / 2); const q = add(new THREE.Mesh(c, cap)); q.position.y = y1 + .32; q.scale.set(1, 1, 1);
      const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, lip = pts.map(([x, z]) => new THREE.Vector2(x - MID + Math.sign(x - cx) * .45, -(z + Math.sign(z) * .45))), l = new THREE.ExtrudeGeometry(new THREE.Shape(lip), { depth: .28, bevelEnabled: false }); l.rotateX(-Math.PI / 2); const e = add(new THREE.Mesh(l, grey)); e.position.y = y1; if (y1 - y0 > 2) rail(lip.map(v => [v.x, y1 + .28, -v.y])); } return m;
  }
  const rect = (x0, x1, hw, c = 0) => c ? [[x0, -hw], [x1 - c, -hw], [x1, -hw + c], [x1, hw - c], [x1 - c, hw], [x0, hw]] : [[x0, -hw], [x1, -hw], [x1, hw], [x0, hw]];
  const both = p => [...p, ...p.slice().reverse().map(([x, z]) => [x, -z])];               // one side of an outline, mirrored
  const two = { side: THREE.DoubleSide }, wall2 = paint(C.grey, .62, { wall: true, ...two }), grey2 = paint(C.grey, .62, two), blue2 = paint(C.deck, .85, two);
  function mesh(p, ix, mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); const q = g.toNonIndexed(); q.computeVertexNormals(); return add(new THREE.Mesh(q, mat)); }
  // a plated edge standing on a deck: a bulwark or a gun shield, with thickness enough to catch the light on its top
  function shield(pts, y, h, close = false, mat = grey2) { const q = close ? [...pts, pts[0]] : pts, p = [], ix = [], n = q.length, cx = q.reduce((a, b) => a + b[0], 0) / n, cz = q.reduce((a, b) => a + b[1], 0) / n;
    q.forEach(([x, z], i) => { const a = q[Math.max(i - 1, 0)], b = q[Math.min(i + 1, n - 1)]; let nx = b[1] - a[1], nz = a[0] - b[0]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; if (nx * (cx - x) + nz * (cz - z) < 0) { nx = -nx; nz = -nz; } const Y = typeof y === 'function' ? y(x) : y, H = typeof h === 'function' ? h(x) : Y + h; for (const [d, yy] of [[0, Y], [0, H], [.22, H], [.22, Y]]) p.push(x - MID + nx * d, yy, z + nz * d); if (i) { const s = 4 * (i - 1), e = 4 * i; for (let k = 0; k < 3; k++) ix.push(s + k, e + k, s + k + 1, s + k + 1, e + k, e + k + 1); } });
    return mesh(p, ix, mat); }
  const slab = (pts, y, th = .4) => plan(pts, y - th, y - .3, grey, blue);

  // ---- the superstructure, from the Navy's general arrangement of this class's superstructure deck and bridges (its long
  // hull's sheet; the short hull differs by the fourteen feet let in amidships) and the outboard profile with it
  const D01 = x => deckY(x) + table([[72, 7.3], [160, 7.4], [260, 7.9], [300, 8.1]], x);      // the superstructure deck follows the sheer
  const W01 = [[72, 5], [80, 10.4], [160, 10.3], [222, 10.2], [286, 9.9], [289, 9.7], [299, 3.4]];
  { const X = []; for (let x = 72; x <= 299; x += 4) X.push(x); X.push(80, 289, 299); X.sort((a, b) => a - b); const p = [], ix = [], q = [], iq = [];
    X.forEach((x, i) => { const w = table(W01, x), a = deckY(x) - .6, b = D01(x); p.push(x - MID, a, w, x - MID, b, w, x - MID, a, -w, x - MID, b, -w); q.push(x - MID, b + .02, w + .5, x - MID, b + .12, 0, x - MID, b + .02, -w - .5, x - MID, b - .3, w + .5, x - MID, b - .3, -w - .5); if (i) { const s = 4 * (i - 1); ix.push(s, s + 4, s + 1, s + 1, s + 4, s + 5, s + 2, s + 3, s + 6, s + 3, s + 7, s + 6); const u = 5 * (i - 1); iq.push(u, u + 5, u + 1, u + 1, u + 5, u + 6, u + 1, u + 6, u + 2, u + 2, u + 6, u + 7, u, u + 3, u + 5, u + 3, u + 8, u + 5, u + 2, u + 7, u + 4, u + 4, u + 7, u + 9); } });
    const n = 4 * (X.length - 1); ix.push(0, 1, 2, 1, 3, 2, n, n + 2, n + 1, n + 1, n + 2, n + 3); mesh(p, ix, wall2); mesh(q, iq, blue2);
    for (const s of [1, -1]) { const run = (x0, x1) => { const l = []; for (let x = x0; x <= x1; x += 6) { posts.push([x - MID, D01(x), s * (table(W01, x) + .3)]); l.push(x); } for (let i = 1; i < l.length; i++) for (const h of [1.5, 3.1]) wires.push(l[i - 1] - MID, D01(l[i - 1]) + h, s * (table(W01, l[i - 1]) + .3), l[i] - MID, D01(l[i]) + h, s * (table(W01, l[i]) + .3)); }; run(78, s > 0 ? 108 : 106); run(s > 0 ? 122 : 126, 212); run(274, 296); } }
  const H25 = 25.75, NAV = 29.05, PHT = 37.4;                                                  // feet above the water: 40 mm guns' deck, bridge deck, pilot house top
  // the bridge house, narrowing to the front, and the open bridge round the pilot house
  plan(both([[221.6, 10.1], [230, 10.1]]), D01(224) - .8, H25 - .3);
  plan(both([[229.8, 10.1], [257, 10.1], [268.2, 3.4]]), D01(236) - 1.2, NAV - .4, wallM, null);
  const NAVP = [[229.8, 12.4], [254.9, 11.4], [267.9, 3.4]]; { const c = add(new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(both(NAVP).map(([x, z]) => new THREE.Vector2(x - MID, -z)))).rotateX(-Math.PI / 2), blue)); c.position.y = NAV; const b = add(new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(both(NAVP).map(([x, z]) => new THREE.Vector2(x - MID, -z)))).rotateX(-Math.PI / 2), grey2)); b.position.y = NAV - .8; }
  shield(both([[229.8, 12.4], [254.9, 11.4]]).slice(0, 2), NAV - .85, 7.1); shield([[229.8, -12.4], [254.9, -11.4]], NAV - .85, 7.1); shield(both([[253.5, 11.45], [254.9, 11.4], [267.9, 3.4]]), x => D01(258) - .6, x => NAV + 6.25, false, wall2);
  shield([[229.8, 12.4], [229.8, 4]], NAV - .4, 4); shield([[229.8, -12.4], [229.8, -4]], NAV - .4, 4);
  plan(both([[247.8, 6.2], [256.8, 6.2], [261.2, 3.9]]), NAV, PHT - .3); plan([[234, -4.4], [241.5, -4.4], [241.5, 5], [234, 5]], NAV, PHT - .5);      // pilot house; sea cabin
  add(new THREE.Mesh(new THREE.CylinderGeometry(4.7, 4.7, PHT - NAV, 36), grey)).position.set(245.4 - MID, (PHT + NAV) / 2, 0);
  { const ring = both([[248, 6.36], [256.9, 6.36], [261.36, 3.95]]).slice(0, 6), pr = [[250, 6.36, 0], [252.4, 6.36, 0], [254.8, 6.36, 0], [258, 5.7, .48], [260, 4.65, .48]], R = new THREE.CylinderGeometry(.62, .62, .16, 18).rotateX(Math.PI / 2), Q = new THREE.CylinderGeometry(.8, .8, .1, 18).rotateX(Math.PI / 2);     // round ports, as in the photographs of her sisters
    const put = (x, z, a) => { for (const [g, m] of [[Q, grey], [R, black]]) { const o = add(new THREE.Mesh(g, m)); o.position.set(x - MID, NAV + 6.5, z); o.rotation.y = a; } };
    for (const s of [1, -1]) for (const [x, z, a] of pr) put(x, s * z, s * a * 1.02 + (s < 0 ? Math.PI : 0)); for (const z of [-2.8, -1.4, 0, 1.4, 2.8]) put(261.4, z, Math.PI / 2); void ring; }
  // pelorus, lookouts' seats, signal lamps and the flag bags on the open bridge (places from the plan)
  for (const s of [1, -1]) { for (const [x, z, h, r] of [[235.5, 10.2, 4.4, .5], [240.6, 10, 3.6, .6], [250.8, 9.8, 4, .55], [254.4, 9.6, 4.3, .35], [261.4, 5.4, 4.2, .4]]) { const m = add(new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.3, h, 14), dark)); m.position.set(x - MID, NAV + h / 2, s * z); }
    const fb = add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.8, 5.4), dark)); fb.position.set(228.6 - MID, H25 + 2, s * 7.6);
    for (const [x, z] of [[231.6, 13.4], [263.6, 7.4]]) { const m = add(new THREE.Mesh(new THREE.CylinderGeometry(.75, .75, 1.1, 18), dark)); m.rotation.z = Math.PI / 2; m.position.set(x - MID, NAV + 7, s * z); } }

  // mounts 41 and 42: a gun deck and shield on a tall block at the ship's side, open beneath at the main deck
  const TUB = [[230.2, 19.4], [214, 19.6], [212.4, 13.4], [214, 7.7], [221.2, 7], [230.2, 12.7]];
  for (const s of [1, -1]) { const t = TUB.map(([x, z]) => [x, s * z]), lo = [[230.3, 19.5], [213.9, 19.7], [213.9, 10], [230.3, 10]].map(([x, z]) => [x, s * z]), y0 = D01(222) - .5;
    plan(lo, y0, H25 - .1, wallM, null); { const c = add(new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(t.map(([x, z]) => new THREE.Vector2(x - MID, -z)))).rotateX(-Math.PI / 2), blue2)); c.position.y = H25 + .1; }
    shield(t, H25 - .9, 5, true); 
    // the plating below, with its lightening holes, and the bulwark that curves up to the 20 mm platform
    const y1 = deckY(222) - .3, sh = new THREE.Shape([[214, y1], [230.3, y1 + .5], [230.3, y0 + .2], [214, y0 + .2]].map(([x, y]) => new THREE.Vector2(x - MID, y)));
    for (const [x, r] of [[215.8, .85], [218.1, .55], [220, .55], [223.1, 1.05], [226, .55], [228.4, 1.05]]) { const h = new THREE.Path(); h.absellipse(x - MID, y1 + 4.6, r, 1.7, 0, Math.PI * 2, true); sh.holes.push(h); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: .2, bevelEnabled: false, curveSegments: 14 }); add(new THREE.Mesh(g, grey)).position.z = s * 19.45 - .1;
    const b = []; for (let x = 230.3; x <= 253; x += 1) b.push([x, s * (deckHB(x) - .25)]); shield(b, x => deckY(x) - .1, x => x < 243.5 ? deckY(x) + 3.5 : lerp(deckY(x) + 3.5, D01(253), 1 - Math.sqrt(1 - Math.min(1, (x - 243.5) / 7) ** 2))); }

  // the 20 mm platforms either side of the bridge, their round-fronted bulwarks; posts below
  for (const s of [1, -1]) { const arc = []; for (let a = 90; a >= -8; a -= 12) arc.push([267.2 + 5 * Math.cos(rad0(a)), 10.9 + 4.9 * Math.sin(rad0(a))]); const o = [[240.4, 10], [240.4, 18.2], [241.4, 19.1], [262.6, 17.7], [263.2, 15.8], ...arc].map(([x, z]) => [x, s * Math.min(z, 19.2)]), y = D01(256);
    slab([...o, [272.1, s * 9.7]], y + .05, .7); shield(o.slice(3), y, 3.4); shield(o.slice(1, 4), y, 3.4); for (const x of [255.5, 261, 266.5, 271]) { const z = s * Math.min(table(PLAN, x) - .6, x > 263 ? 14 : 17.4); rod0([x - MID, deckY(x), z], [x - MID, y - .5, z], .16); }
    // plating closing in the passage below, with its door
    const pl = add(new THREE.Mesh(new THREE.BoxGeometry(3.6, y - deckY(255) + .2, .2), grey)); pl.position.set(253.2 - MID, (y + deckY(255)) / 2, s * (deckHB(254) - .3)); }

  const doorG = new THREE.BoxGeometry(2.4, 5.4, .16), doorM = paint(0x868d92);
  for (const s of [1, -1]) for (const x of [88, 112, 134, 160, 190, 244, 279]) { const m = add(new THREE.Mesh(doorG, doorM)); m.position.set(x - MID, deckY(x) + 3.7, s * (table(W01, x) + .1)); const h = add(new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .08, 14).rotateX(Math.PI / 2), black)); h.position.set(x + 4 - MID, deckY(x) + 5.2, s * (table(W01, x) + .06)); }

  // ---- stacks: oval, raked, with the class's hooded cap: the opening looks up and aft
  function stack(xc, yc, foot) {                     // centre and height of the collar round the top; height of the foot
    const n = 44, A = 5.7, B = 4.6, rk = .134, pos = [], ix = [], ring = (cx, y, a, b, tilt) => { for (let i = 0; i < n; i++) { const t = i / n * 2 * Math.PI; pos.push(cx + a * Math.cos(t) - MID, y + tilt * a * Math.cos(t), b * Math.sin(t)); } };
    const R = [[foot, 1.1, 0], [foot + 1.2, 1.02, 0], [foot + 2.2, 1, .05], [yc - .5, 1, .13], [yc - .45, 1.05, .13], [yc + .45, 1.05, .13], [yc + .5, 1, .13]]; for (const [y, k, tl] of R) ring(xc + (yc - y) * rk, y, A * k, B * k, tl);
    ring(xc - 2.3, yc + 3.7, 4.35, 4.15, .62); ring(xc - 2.3, yc + 3.75, 4.0, 3.8, .62); ring(xc - 1.4, yc + 1.2, 3.9, 3.7, .5);
    const m = R.length + 3; for (let r = 0; r < m - 1; r++) for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n; ix.push(a, a + n, b, b, a + n, b + n); }
    const split = 6 * (R.length - 1) * n, g = (from, to, mat) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(ix.slice(from, to)); q.computeVertexNormals(); return add(new THREE.Mesh(q, mat)); };
    g(0, split, wall2); g(split, split + 12 * n, paint(C.dark, .6, two)); g(split + 12 * n, ix.length, paint(0x0c0d0e, .9, two));
    const mouth = add(new THREE.Mesh(new THREE.CircleGeometry(1, 32), paint(0x050506, 1, two))); mouth.rotation.x = -Math.PI / 2; mouth.scale.set(3.9, 3.7, 1); mouth.position.set(xc - 1.4 - MID, yc + 1.2, 0);
    // a footrail round the collar, the ladder up the front and the steam pipe behind
    for (let i = 0; i < 24; i++) { const t = i / 24 * 2 * Math.PI, u = (i + 1) / 24 * 2 * Math.PI, f = q => [xc + 6.5 * Math.cos(q) - MID, yc - 1.2 + .13 * 6 * Math.cos(q), 5.4 * Math.sin(q)]; rod0(f(t), f(u), .06); }
    const at = (y, o, z) => [xc + (yc - y) * rk + o - MID, y, z]; for (const z of [-.6, .6]) rod0(at(foot + 1, 6, z), at(yc + 1, 6, z), .07); for (let y = foot + 2; y < yc; y += 1.3) rod0(at(y, 6, -.6), at(y, 6, .6), .05);
    rod0(at(foot + 9, -6.5, 1.2), at(yc + 1.5, -6.6, 1.2), .42, .42, grey); }
  stack(213, 40, D01(213)); stack(165, 35.6, D01(165));
  // round the after stack: the 20 mm platform to port and the searchlight ahead of it
  { const y = 24.65, o = [[170.5, -13.6], [157, -11.6], [155.2, -9.5], [155.2, -4.6]]; slab([...o, [162, -4.8], [172.4, -4.6], [172.4, -13]], y, .6); shield([[172.4, -4.8], [172.4, -12.4], ...o], y, 3.5); for (const [x, z] of [[157, -10.8], [171.5, -12.4], [164, -12]]) rod0([x - MID, D01(x), z * .82], [x - MID, y - .5, z], .2);
    const p = add(new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, .4, 28), grey)); p.position.set(175.8 - MID, 23.3, 0); for (const [a, b] of [[-2, -2], [2, 2], [-2, 2], [2, -2]]) rod0([175.8 - MID + a, D01(175), b], [175.8 - MID + a, 23.2, b], .16); const c = []; for (let k = 0; k <= 24; k++) c.push([175.8 + 3.3 * Math.cos(k / 24 * 2 * Math.PI), 3.3 * Math.sin(k / 24 * 2 * Math.PI)]); shield(c, 23.3, 1.1);
    const sl = add(new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.5, 2, 28), grey)); sl.rotation.x = Math.PI / 2; sl.position.set(175.8 - MID, 27.4, 0); const gl = add(new THREE.Mesh(new THREE.CircleGeometry(1.55, 28), new THREE.MeshStandardMaterial({ color: 0xaab4b8, roughness: .08, metalness: .5 }))); gl.position.set(175.8 - MID, 27.4, 1.02); rod0([175.8 - MID, 23.4, 0], [175.8 - MID, 25.7, 0], .6); }

  // ---- the pole mast, raked, with its yard and radar (her war diary names the SC-3), and the stays
  const rod = rod0, mastX = y => 229.4 - (y - 25) * .062 - MID, mtop = 84;
  rod([mastX(21), 21, 0], [mastX(mtop), mtop, 0], .95, .42, grey); for (const s of [1, -1]) rod([mastX(20) - 9, 25, s * 6], [mastX(58), 58, 0], .32, .22, grey);
  const mx = mastX(mtop); rod([mastX(62) + .7, 62, -10], [mastX(62) + .7, 62, 10], .24, .14); rod([mastX(62) + .7, 62, 10], [mastX(62) + .7, 62, 0], .14, .24); rod([mastX(79) + .5, 79, -4.4], [mastX(79) + .5, 79, 4.4], .16); for (let y = 28; y < 78; y += 1.3) rod([mastX(y) + .8, y, -.55], [mastX(y) + .8, y, .55], .05); for (const z of [-.55, .55]) rod([mastX(27) + .8, 27, z], [mastX(78) + .7, 78, z], .06);
  { const p = add(new THREE.Mesh(new THREE.CylinderGeometry(2, 1.7, .25, 20), grey)); p.position.set(mastX(73) + 1.6, 73, 0); const m = add(new THREE.Mesh(new THREE.SphereGeometry(1.9, 18, 8, 0, Math.PI * 2, 0, .9), grey)); m.rotation.z = -Math.PI / 2; m.position.set(mastX(75) + .3, 75.4, 0); const q = add(new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.9, .3, 20), grey)); q.position.set(mx, mtop - .3, 0); }
  const radar = new THREE.Group(); radar.position.set(mx, mtop + 2.6, 0); ship.add(radar);
  { const f = (a, b, r = .09) => radar.add(rod(a, b, r)); for (let i = 0; i <= 10; i++) f([.7, -1.9, -7.5 + i * 1.5], [.5, 2.1, -7.5 + i * 1.5]); for (const y of [-1.9, -.9, .1, 1.1, 2.1]) f([.7 - (y + 1.9) * .05, y, -7.5], [.7 - (y + 1.9) * .05, y, 7.5]); for (const z of [-5, -1.6, 1.6, 5]) { f([-.9, 0, z], [.6, 1.6, z]); f([-.9, 0, z], [.6, -1.6, z]); } f([-.9, 0, -6], [-.9, 0, 6], .14); f([0, -2.8, 0], [-.4, 0, 0], .4); }
  const wireM = new THREE.LineBasicMaterial({ color: 0x22262a, transparent: true, opacity: .75 }), stays = [];
  const wire = pts => { for (let i = 1; i < pts.length; i++) stays.push(...pts[i - 1], ...pts[i]); };
  const ax = 164 - MID; rod([165.5 - MID, 40, 0], [ax, 55, 0], .28, .16);
  for (const s of [1, -1]) { wire([[mastX(79) + .5, 79, s * 4.2], [ax, 54.8, s * .3]]); wire([[mastX(62) + .7, 62, s * 9.6], [250 - MID, PHT + .5, s * 5]]); wire([[mastX(62) + .7, 62, s * 7.6], [246 - MID, PHT + .5, s * 5]]); wire([[mastX(62) + .7, 62, s * 9.6], [232 - MID, NAV + 5, s * 11.6]]); wire([[mastX(76), 76, 0], [203 - MID, D01(203), s * 9.6]]); wire([[mastX(60), 60, 0], [212 - MID, D01(212), s * 9.4]]); wire([[mastX(76), 76, 0], [236 - MID, NAV, s * 11.8]]); wire([[ax, 50, 0], [150 - MID, D01(150), s * 9]]); }
  wire([[mastX(74), 74, 0], [374.6 - MID, deckY(374) + 5, 0]]);
  rod([374.6 - MID, deckY(374), 0], [374.6 - MID, deckY(374) + 6, 0], .1); rod([1.2 - MID, deckY(1), 0], [.4 - MID, deckY(1) + 9, 0], .12);

  // ---- the lifelines round the main deck
  const stn = posts;
  for (const s of [1, -1]) { const a = [], b = []; for (let x = 6; x <= 368; x += 7) { const p = [x - MID, deckY(x), s * (deckHB(x) - .35)]; stn.push(p); a.push([p[0], p[1] + 3.3, p[2]]); b.push([p[0], p[1] + 1.8, p[2]]); } wire(a); wire(b); }
  const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(.07, .07, 3.3, 5), dark, stn.length), M4 = new THREE.Matrix4(); stn.forEach((p, i) => im.setMatrixAt(i, M4.makeTranslation(p[0], p[1] + 1.65, p[2]))); ship.add(im);

  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); ship.add(new THREE.LineSegments(g, wireM)); }

  // ---- what makes a ship look lived in. Rafts and net baskets stand where the plans put them; lockers and vents are assumed
  const raftM = paint(0x747b7f, .8), netM = paint(0x4b4f4e, .9, two);
  const raftG = (() => { const c = new THREE.CurvePath(), w = 3.7, h = 1.9, r = 1.2, P = [[-w + r, -h], [w - r, -h], [w, -h + r], [w, h - r], [w - r, h], [-w + r, h], [-w, h - r], [-w, -h + r]].map(([x, y]) => new THREE.Vector3(x, y, 0)); const pts = []; const cn = [[w - r, -h + r, -90], [w - r, h - r, 0], [-w + r, h - r, 90], [-w + r, -h + r, 180]]; for (const [x, y, a] of cn) for (let k = 0; k <= 6; k++) { const t = rad0(a + k * 15); pts.push(new THREE.Vector3(x + r * Math.cos(t), y + r * Math.sin(t), 0)); } void P; void c; return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'centripetal'), 64, .56, 9, true); })();
  const raft = (x, y, z, tilt = 0) => { const q = new THREE.Group(); q.position.set(x - MID, y, z); q.rotation.x = tilt; ship.add(q); add(new THREE.Mesh(raftG, raftM), q); for (let k = -4; k <= 4; k++) { const b = add(new THREE.Mesh(new THREE.BoxGeometry(.1, 3.2, .1), netM), q); b.position.x = k * .7; } for (let k = -2; k <= 2; k++) { const b = add(new THREE.Mesh(new THREE.BoxGeometry(6.6, .1, .1), netM), q); b.position.y = k * .65; } };
  const basket = (x0, x1, y, z, h = 2.6, d = 1.7) => { const n = Math.round((x1 - x0) / 1.4); for (const zz of [z - d / 2, z + d / 2]) { for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n) - MID; rod0([x, y, zz], [x, y + h, zz], .06); } for (const k of [0, .5, 1]) rod0([x0 - MID, y + h * k, zz], [x1 - MID, y + h * k, zz], .07); } const m = add(new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 - .3, h * .7, d - .3), netM)); m.position.set((x0 + x1) / 2 - MID, y + h * .38, z); };
  const locker = (x, y, z, l = 3.6, h = 2.3, w = 1.8) => { const m = add(new THREE.Mesh(new THREE.BoxGeometry(l, h, w), grey)); m.position.set(x - MID, y + h / 2, z); const t = add(new THREE.Mesh(new THREE.BoxGeometry(l + .2, .14, w + .2), grey)); t.position.set(x - MID, y + h, z); };
  const vent = (x, y, z, r, h = 2.6) => { const m = add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 16), grey)); m.position.set(x - MID, y + h / 2, z); const c = add(new THREE.Mesh(new THREE.SphereGeometry(r * 1.65, 18, 7, 0, Math.PI * 2, 0, Math.PI / 2), grey)); c.scale.y = .6; c.position.set(x - MID, y + h, z); const u = add(new THREE.Mesh(new THREE.CircleGeometry(r * 1.6, 18), dark)); u.rotation.x = Math.PI / 2; u.position.copy(c.position); };
  for (const s of [1, -1]) {
    raft(235.4, D01(235) + .3, s * 17.6, s * -.32); raft(267.6, D01(267) - 3, s * 17.4, s * -.3); raft(159, deckY(159) + 5, s * 11.6, s * -.12);
    basket(274, 286, D01(280) + .2, s * 11.2); basket(238.4, 250, NAV - .3, s * 13.2, 1.9, 2); basket(92, 101, D01(96) + .1, s * 11.4, 2); basket(128, 138, D01(133) + .1, s * 11.4, 2);
    for (const [x, z] of [[150, 8.6], [178, 8.4], [203, 8.6], [208.5, 8.8], [110, s > 0 ? 3 : 1.4], [94.5, 8.6], [243, 12.6], [248, 12.8]]) locker(x, D01(x), s * z); for (const [x, z, r] of [[181, 5, .7], [206, 6.4, .8], [153, 5.6, .8], [122, s > 0 ? 6 : 4, .7], [98, 5, .6], [233, 13, 1]]) vent(x, D01(x), s * z, r);
    locker(38, deckY(38), s * 7, 4, 2.4); locker(300.6, deckY(300), s * 6.4, 2.6, 3, 2); vent(43, deckY(43), s * 8.5, .6, 2);
    // pipes, ladders and cable runs up the houses
    for (const x of [92, 118, 146, 172, 198, 210]) rod0([x - MID, deckY(x), s * 10.6], [x - MID, D01(x), s * 10.6], .14, .14, grey);
    for (const [x, z] of [[107, 10.6], [184, 10.6], [276, 10.6]]) { const y0 = deckY(x), y1 = D01(x) + 3; for (const d of [-.7, .7]) rod0([x - MID + d, y0, s * (z + .4)], [x - MID + d, y1, s * (z + .4)], .08); for (let y = y0 + 1; y < y1; y += 1.1) rod0([x - MID - .7, y, s * (z + .4)], [x - MID + .7, y, s * (z + .4)], .05); }
    for (let y = D01(258) + 1; y < NAV + 5.6; y += 1.15) { const x = 260, z = 8.5; rod0([x - MID - .55, y, s * (z + .35)], [x - MID + .55, y, s * (z - .35)], .05); }
    // the bulge of the fuelling trunk and the scuttles along the bridge house
    for (const x of [234, 240, 247]) { const o = add(new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .1, 16).rotateX(Math.PI / 2), black)); o.position.set(x - MID, D01(x) + 5, s * 10.24); }
    // depth charge throwers along the after deck, breakwater, anchor, bitts
    for (const x of [82, 91, 100]) { const z = s * (deckHB(x) - 3.2), y = deckY(x); const b = add(new THREE.Mesh(new THREE.CylinderGeometry(.85, .85, 2.3, 16), dark)); b.rotation.z = Math.PI / 2; b.position.set(x - MID, y + 2.9, z + s * .9); rod0([x - MID, y, z], [x - MID, y + 2.3, z + s * .8], .42); locker(x + 2.6, y, z - s * .6, 1.4, 3, 2.6); }
    const bw = add(new THREE.Mesh(new THREE.BoxGeometry(.25, 2.6, 15), grey)); bw.position.set(327 - MID, deckY(327) + 1.2, s * 6.6); bw.rotation.y = s * .5;
    const an = add(new THREE.Mesh(new THREE.BoxGeometry(1.8, 3, .6), dark)); an.position.set(357 - MID, deckY(357) - 5.2, s * (deckHB(357) - 1.6)); an.rotation.y = s * .28;
    for (const x of [24, 64, 140, 205, 306, 350]) for (const d of [-.8, .8]) rod0([x + d - MID, deckY(x), s * (deckHB(x) - 1.6)], [x + d - MID, deckY(x) + 1.7, s * (deckHB(x) - 1.6)], .32);
  }
  { const cap = add(new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.1, 2.6, 20), dark)); cap.position.set(344 - MID, deckY(344) + 1.4, 0); for (const s of [1, -1]) rod0([344 - MID, deckY(344) + .5, s * 2], [360 - MID, deckY(360) + .5, s * 2.6], .28); }
  // the 40 mm guns' directors, each in its tub on legs
  const tubC = (x, z, r, y, h) => { const c = []; for (let k = 0; k <= 26; k++) c.push([x + r * Math.cos(k / 26 * 2 * Math.PI), z + r * Math.sin(k / 26 * 2 * Math.PI)]); shield(c, y, h); const f = add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, .3, 26), grey)); f.position.set(x - MID, y + .1, z); };
  tubC(104.7, 0, 3.5, D01(105) + 3.7, 3.7); { const m = add(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 3.8, 24), grey)); m.position.set(104.7 - MID, D01(105) + 1.9, 0); }
  tubC(127.7, -5.7, 3.5, D01(128) + 8.2, 3.7); for (const [a, b] of [[-2, -2], [2, 2], [-2, 2], [2, -2]]) { rod0([127.7 + a - MID, D01(128), -5.7 + b], [127.7 + a - MID, D01(128) + 8.3, -5.7 + b], .22); rod0([127.7 + a - MID, D01(128) + .4, -5.7 + b], [127.7 - a - MID, D01(128) + 8, -5.7 + b], .1); }
  for (const [x, y, z] of [[104.7, D01(105) + 3.8, 0], [127.7, D01(128) + 8.3, -5.7]]) { rod0([x - MID, y, z], [x - MID, y + 3.8, z], .4); const m = add(new THREE.Mesh(new THREE.BoxGeometry(2, .9, 1.8), dark)); m.position.set(x - MID, y + 4.2, z); }

  // her number on the bow
  { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const q = cv.getContext('2d'); q.fillStyle = '#e9ebe8'; q.font = 'bold 112px "Arial Narrow",Arial,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('700', 128, 70); const tx = new THREE.CanvasTexture(cv); tx.anisotropy = 8; tx.encoding = THREE.sRGBEncoding;
    for (const s of [1, -1]) { const n = 8, p = [], uv = [], ix = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= 4; j++) { const x = 340 + 9.4 * i / n, y = lerp(deckY(344) - 9.6, deckY(344) - 4.6, j / 4), row = rows.reduce((b, k) => Math.abs(k[0][0] - x) < Math.abs(b[0][0] - x) ? k : b); let hb = 0; for (let k = 0; k < N - 1; k++) { const y0 = row[k][2] - DWL, y1 = row[k + 1][2] - DWL; if (y >= y0 && y <= y1) hb = lerp(row[k][1], row[k + 1][1], (y - y0) / ((y1 - y0) || 1)); } p.push(x - MID, y, s * (hb + .14)); uv.push(s > 0 ? i / n : 1 - i / n, j / 4); if (i && j) { const a = (i - 1) * 5 + j - 1; ix.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: .6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })); ship.add(m); } }

  // ---- torpedo tubes: two quintuple mounts
  for (const [xc, h, len] of [[191, 0, 24], [138, 0, 22]]) { const y = D01(xc) + 1.9, b = add(new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.6, 2.2, 28), grey)); b.position.set(xc - MID, y - .5, 0);
    for (let k = -2; k <= 2; k++) { const t = add(new THREE.Mesh(new THREE.CylinderGeometry(.95, .95, len, 14), grey)); t.rotation.z = Math.PI / 2; t.position.set(xc - MID, y + 1.6, k * 2.05); const c = add(new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, .5, 14), dark)); c.rotation.z = Math.PI / 2; c.position.set(xc - MID + len / 2, y + 1.6, k * 2.05); }
    const hd = add(new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.6, 3), grey)); hd.position.set(xc - MID - 4, y + 3.4, 0); }

  // ---- guns that train and elevate. {group, elev, x, y, z, kind, rest}
  const guns = [], barrel = (len, r, parent, x, y, z, mat = dark) => { const g = new THREE.CylinderGeometry(r * .72, r, len, 12); g.rotateZ(-Math.PI / 2); g.translate(len / 2, 0, 0); const m = add(new THREE.Mesh(g, mat), parent); m.position.set(x, y, z); return m; };
  function gun(kind, x, y, z, rest, name) { const g = new THREE.Group(), e = new THREE.Group(); g.position.set(x - MID, y, z); g.add(e); ship.add(g); const o = { kind, name, group: g, elev: e, rest, local: g.position, len: 0 }; guns.push(o); return o; }
  // 5-inch/38 twin mounts: the side view on the outboard profile, 14½ ft across. The front plate slopes back; canvas round each gun
  const canvas = paint(0x222427, .95), five = (x, y, rest, name) => { const o = gun('5in', x, y, 0, rest, name), G = o.group;
    const side = [[-9, .6], [-9, 9.7], [-3.7, 9.9], [3, 8.5], [6, 2.6], [4.9, .5]], hw = [[6.6], [6.6], [6.7], [6.2], [6.6], [6.8]], p = [], ix = [], n = side.length;       // the walls lean in a little toward the top and the roof's edges are cut off
    for (const s of [1, -1]) side.forEach(([a, b], i) => p.push(a, b, s * hw[i][0])); for (let i = 0; i < n; i++) { const a = i, b = (i + 1) % n; ix.push(a, b, a + n, b, b + n, a + n); } for (const k of [0, n]) for (let i = 1; i < n - 1; i++) k ? ix.push(k, k + i, k + i + 1) : ix.push(0, i + 1, i);
    { const g = new THREE.Shape(side.map(q => new THREE.Vector2(...q))), e = new THREE.ExtrudeGeometry(g, { depth: 12.3, bevelEnabled: true, bevelThickness: .95, bevelSize: .28, bevelOffset: -.28, bevelSegments: 2 }); e.translate(0, 0, -6.15); add(new THREE.Mesh(e, grey), G); }
    add(new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.4, 1.6, 40), grey), G).position.y = -.1;
    const hd = add(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 1.3, 16), grey), G); hd.position.set(-5.6, 10.4, 3.2); const hc = add(new THREE.Mesh(new THREE.BoxGeometry(1.7, .9, 1.7), grey), G); hc.position.set(-5.2, 11, 3.2);
    for (const s of [1, -1]) { const d = add(new THREE.Mesh(new THREE.BoxGeometry(2.5, 5, .12), grey), G); d.position.set(-5.6, 4, s * 7.12); for (const [a, b, w, h] of [[-1.2, 6.2, 1.5, 1.1], [.4, 6.2, .9, .8]]) { const v = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, .3), dark), G); v.position.set(a, b, s * 7.15); } for (const a of [-7.2, -4]) rod0R(G, [a, 1, s * 7.25], [a, 7.4, s * 7.25], .05); }
    for (const z of [3.4, -3.4]) { const m = add(new THREE.Mesh(new THREE.BoxGeometry(.22, 5, 2.5), canvas), G); m.rotation.z = .47; m.position.set(4.62, 5.8, z); }
    o.elev.position.set(2.4, 6.1, 0); for (const z of [3.4, -3.4]) { barrel(12.8, .46, o.elev, 0, 0, z); const b = add(new THREE.Mesh(new THREE.CylinderGeometry(.62, 1.15, 2.6, 16).rotateZ(-Math.PI / 2), canvas), o.elev); b.position.set(3.1, 0, z); } o.len = 12.8; o.sep = 3.4; };
  function rod0R(parent, a, b, r) { const m = rod0(a, b, r, r, grey); parent.add(m); }
  five(313, deckY(313) + .7, 0, 'Mount 51'); five(284.3, D01(284) + 1.7, 0, 'Mount 52'); five(59.5, deckY(59) + .7, 180, 'Mount 53');
  { const b = add(new THREE.Mesh(new THREE.CylinderGeometry(6.6, 6.6, 2.4, 40), grey)); b.position.set(284.3 - MID, D01(284) + .8, 0); }
  // 40 mm Bofors: carriage, gun cradle, loaders' platform and rails, flash hiders
  const forty = (x, y, z, n, rest, name) => { const o = gun('40mm', x, y, z, rest, name), G = o.group, w = n === 2 ? 2 : 3.8, off = k => (k - (n - 1) / 2) * (n === 2 ? 1 : .95);
    add(new THREE.Mesh(new THREE.CylinderGeometry(n === 2 ? 2.4 : 3, n === 2 ? 2.6 : 3.2, .7, 28), dark), G).position.y = .5; const pf = add(new THREE.Mesh(new THREE.BoxGeometry(n === 2 ? 4.6 : 6.6, .25, n === 2 ? 6 : 8.2), dark), G); pf.position.set(-1.6, 1.1, 0);
    for (const s of [1, -1]) { const c = add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, .3), grey), G); c.position.set(.2, 2.3, s * (w / 2 + .5)); const seat = add(new THREE.Mesh(new THREE.BoxGeometry(.9, .25, .9), dark), G); seat.position.set(.8, 2.5, s * (w / 2 + 1.7)); const col = add(new THREE.Mesh(new THREE.CylinderGeometry(.3, .4, 2, 10), dark), G); col.position.set(1.6, 2.2, s * (w / 2 + 1.5)); const sg = add(new THREE.Mesh(new THREE.TorusGeometry(.5, .05, 6, 18), dark), G); sg.rotation.y = Math.PI / 2; sg.position.set(2.2, 4.2, s * (w / 2 + 1.5)); }
    for (const q of [-1, 1]) for (const zz of [-2.6, 0, 2.6].map(v => v * (n === 2 ? .9 : 1.3))) if (q < 0) rod0R(G, [-3.6, 1.2, zz], [-3.6, 4.4, zz], .07); rod0R(G, [-3.6, 4.4, n === 2 ? -2.4 : -3.4], [-3.6, 4.4, n === 2 ? 2.4 : 3.4], .07);
    o.elev.position.set(0, 3.5, 0); add(new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.1, w), dark), o.elev).position.x = -.6;
    for (let k = 0; k < n; k++) { const zz = off(k); barrel(8, .19, o.elev, 1.2, .15, zz); barrel(2.4, .3, o.elev, 1.1, .15, zz, black); const c = add(new THREE.Mesh(new THREE.CylinderGeometry(.32, .2, .9, 12).rotateZ(-Math.PI / 2), dark), o.elev); c.position.set(9.4, .15, zz); const l = add(new THREE.Mesh(new THREE.BoxGeometry(1, 1.5, .5), dark), o.elev); l.position.set(-.9, 1.1, zz); } o.len = 9.6; o.n = n; };
  for (const s of [1, -1]) forty(221.4, H25 + .1, s * 14.2, 2, s * 90, s > 0 ? 'Mount 41' : 'Mount 42');
  // the quads aft: one on the centre line, one hung out over the port side, as the class's superstructure deck plan has them
  tubC(83.5, 0, 8.6, D01(83) + .2, 4.1); tubC(115.5, -11.4, 8.8, D01(115) + .1, 4.1); forty(83.5, D01(83) + .4, 0, 4, 180, 'Mount 43'); forty(115.5, D01(115) + .3, -11.4, 4, -90, 'Mount 44');
  for (const x of [110, 121]) { rod([x - MID, deckY(x), -18.8], [x - MID, D01(x), -18.6], .3, .3, grey); rod([x - MID, deckY(x) + .5, -18.8], [231 - x - MID, D01(x) - .2, -18.6], .14, .14, grey); }
  // 20 mm singles, eleven in all: the bridge platforms from the plan, the rest assumed so that five bear to starboard, as her form counts
  const twenty = (x, y, z) => { const o = gun('20mm', x, y, z, z > 0 ? 90 : -90, '20 mm'); rod([x - MID, y, z], [x - MID, y + 3, z], .62, .36); const G = o.group; for (const s of [1, -1]) { const sh = add(new THREE.Mesh(new THREE.BoxGeometry(.1, 3, 1.5), grey), G); sh.position.set(1.1, 4.2, s * 1.0); sh.rotation.y = -s * .18; } o.elev.position.y = 4; barrel(4.2, .11, o.elev, 1.3, 0, 0); barrel(2.6, .2, o.elev, -1.2, 0, 0); const m = add(new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, .55, 16), dark), o.elev); m.position.set(.1, .55, 0); m.rotation.x = Math.PI / 2; for (const s of [1, -1]) { const r = add(new THREE.Mesh(new THREE.BoxGeometry(1.2, .1, .1), dark), o.elev); r.position.set(-1.7, -.1, s * .5); } o.len = 5.5; };
  for (const s of [1, -1]) { twenty(257.9, D01(256) + .1, s * 15); twenty(266.8, D01(256) + .1, s * 11.4); }
  { const y = D01(114), c = []; for (let a = -200; a <= 20; a += 11) c.push([114.3 + 5.8 * Math.cos(rad0(a)), 10.2 - 5.4 * Math.sin(rad0(a))]); slab(c.concat([[120, 7], [108.6, 7]]), y + .2, .6); shield(c, y + .1, 3.5); twenty(111.6, y + .2, 11.6); twenty(117, y + .2, 11.6); for (const x of [110.6, 118]) rod([x - MID, deckY(x), 14.4], [x - MID, y - .3, 14.4], .2, .2, grey); }
  twenty(159, 24.75, -8.2); twenty(168.6, 24.75, -9.4); twenty(33, deckY(33) + .3, 9.2); twenty(33, deckY(33) + .3, -9.2); twenty(27, deckY(27) + .3, -4.6);
  // depth charge racks with their charges, the whaleboat at its davits to port (place from the plan, the boat's lines generic)
  for (const s of [1, -1]) { for (const z of [-1.5, 1.5]) for (const h of [.4, 2.9]) rod([4 - MID, deckY(4) + h, s * 5.8 + z], [24 - MID, deckY(24) + h + .5, s * 5.8 + z], .13); for (let x = 5; x < 24; x += 2.35) { const m = add(new THREE.Mesh(new THREE.CylinderGeometry(.88, .88, 2.4, 16).rotateX(Math.PI / 2), dark)); m.position.set(x - MID, deckY(x) + 1.7, s * 5.8); } for (let x = 4; x <= 24; x += 4) for (const z of [-1.5, 1.5]) rod([x - MID, deckY(x), s * 5.8 + z], [x - MID, deckY(x) + 3.2, s * 5.8 + z], .1); }
  { const p = [], ix = [], X = 14, Y = 7, bx = 146 - MID, by = deckY(146) + 8.6, bz = -15.6; for (let i = 0; i <= X; i++) { const u = i / X * 2 - 1, w = 3.5 * Math.pow(Math.max(0, 1 - Math.abs(u) ** 2.4), .62), sh = 1 * u * u; for (let j = 0; j <= Y * 2; j++) { const a = (j / Y - 1) * Math.PI / 2; p.push(bx + u * 13, by + sh - 3.3 * Math.pow(Math.cos(a), .75) * (1 - .3 * u * u), bz + w * Math.sin(a)); if (i && j) { const s = (i - 1) * (2 * Y + 1) + j - 1, e = s + 2 * Y + 1; ix.push(s, e, s + 1, s + 1, e, e + 1); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); add(new THREE.Mesh(g, paint(0x9aa1a6, .6, two)));
    for (const x of [-7, -2, 3, 8]) { const t = add(new THREE.Mesh(new THREE.BoxGeometry(1, .15, 5.6), paint(0x6d5b43, .85))); t.position.set(bx + x, by - .6, bz); } const eng = add(new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.6, 2), grey)); eng.position.set(bx + .4, by - .4, bz);
    for (const x of [135, 157.5]) { const q = []; for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI / 2; q.push([x - MID, deckY(146) + 12.4 + 3.4 * Math.sin(a), -12.2 - 3.4 * (1 - Math.cos(a))]); } rod([x - MID, deckY(x), -12.2], q[0], .42, .36, grey); for (let k = 1; k < q.length; k++) rod(q[k - 1], q[k], .34, .3, grey); wire([q[8], [x + (x < 146 ? 1.5 : -1.5) - MID, by + .4, bz]]); } }
  // the main battery director, turned with the guns: body, rangefinder, the fire control radar above
  const dir = new THREE.Group(); dir.position.set(245.4 - MID, PHT, 0); ship.add(dir);
  { const s = new THREE.Shape([[-4.7, .3], [-4.7, 7.1], [1.6, 7.3], [4.6, 4.2], [4.6, .3]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: 7.6, bevelEnabled: true, bevelThickness: .7, bevelSize: .3, bevelOffset: -.3, bevelSegments: 2 }); g.translate(0, 0, -3.8); add(new THREE.Mesh(g, grey), dir); add(new THREE.Mesh(new THREE.CylinderGeometry(4.7, 4.7, .5, 36), grey), dir).position.y = .1;
    const f = add(new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, 15, 16).rotateX(Math.PI / 2), grey), dir); f.position.set(.8, 4.6, 0); for (const z of [-6.6, 6.6]) { const e = add(new THREE.Mesh(new THREE.CylinderGeometry(.85, .85, 1.7, 16).rotateX(Math.PI / 2), dark), dir); e.position.set(.8, 4.6, z); }
    for (const [x, z] of [[-2.8, 2.2], [-2.8, -2.2]]) { const h = add(new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, .5, 16), grey), dir); h.position.set(x, 7.5, z); } for (const z of [-1.8, 0, 1.8]) { const w = add(new THREE.Mesh(new THREE.BoxGeometry(.12, .8, 1), black), dir); w.position.set(3.4, 5.7, z); w.rotation.z = .77; }
    const R = (a, b, r = .08) => rod0R(dir, a, b, r); for (const s of [1, -1]) { R([-1.8, 7.2, s * 1.4], [-.4, 10.6, s * .6], .16); R([1, 7.2, s * 1.4], [-.4, 10.6, s * .6], .16); }
    for (let i = 0; i <= 7; i++) R([.9 - 1.5, 9.2, -3.5 + i], [.9 - 2.6, 14.4, -3.5 + i], .06); for (let j = 0; j <= 6; j++) R([-.6 - j * .183, 9.2 + j * .867, -3.5], [-.6 - j * .183, 9.2 + j * .867, 3.5], .07); for (const z of [-3.5, 3.5]) R([-.6, 9.2, z], [-1.7, 14.4, z], .14); R([-.9, 11.8, -4.2], [-.9, 11.8, 4.2], .3); }

  // everything still is drawn as one body to each paint: hundreds of small parts, a few draws
  { const bake = G => { const by = new Map(); for (const c of [...G.children]) { if (c.isGroup) { bake(c); continue; } const m = Array.isArray(c.material) ? c.material[0] : c.material; if (!c.isMesh || c.isInstancedMesh || !m.userData.paint) continue; c.updateMatrix(); if (!by.has(m)) by.set(m, []); by.get(m).push(c); }
      for (const [m, list] of by) { let n = 0; const gs = list.map(c => { const g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry; n += g.attributes.position.count; return g; }), P = new Float32Array(n * 3), N = new Float32Array(n * 3), Q = new Float32Array(n * 3); let o = 0; const nm = new THREE.Matrix3(), v = new THREE.Vector3();
        gs.forEach((g, k) => { const a = g.attributes.position, b = g.attributes.normal, M = list[k].matrix, L = !!m.userData.local; nm.getNormalMatrix(M); for (let i = 0; i < a.count; i++, o++) { v.fromBufferAttribute(a, i); v.toArray(Q, o * 3); v.applyMatrix4(M).toArray(P, o * 3); if (!L) v.toArray(Q, o * 3); v.fromBufferAttribute(b, i).applyMatrix3(nm).normalize().toArray(N, o * 3); } G.remove(list[k]); });
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('q0', new THREE.BufferAttribute(Q, 3)); add(new THREE.Mesh(g, m), G); } }; bake(ship);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(stays, 3)); ship.add(new THREE.LineSegments(g, wireM)); }

  const M41 = new THREE.Vector3(221.4 - MID, H25 + 2.5, 14.2);
  // half breadth at the waterline, for the foam along her side
  const wl = l => { const x = l + MID; if (x < 6 || x > 371) return 0; const r = rows.reduce((b, q) => Math.abs(q[N - 1][0] - x) < Math.abs(b[N - 1][0] - x) ? q : b); for (let j = 0; j < N - 1; j++) if (r[j][2] <= DWL && r[j + 1][2] > DWL) return lerp(r[j][1], r[j + 1][1], (DWL - r[j][2]) / (r[j + 1][2] - r[j][2])); return 0; };
  return { ship, guns, dir, M41, wl, radar };
}
