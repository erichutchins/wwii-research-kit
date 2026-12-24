// The scene: where everything is at each moment of the clock, the cameras, and the controls.
// Clock: seconds from her first shot. World: feet, x east, y up, z south; the origin is the ship at the first shot.
const FIT = attackFit(ATTACK), REC = k => ATTACK.recorded[k].value, HIT = FIT.tEnd, T0 = -10.9, T1 = HIT + 16;
const rad = d => d * Math.PI / 180, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const FTYD = 3, VS = REC('speed_kn') * 6076.12 / 3600, VJ = REC('approach_kn') * 6076.12 / 3600;
const mixA = (a, b, t) => a + (b - a) * t;

// ---- the ship's track: straight at 020 before the first shot, the fit's swing, then she steadies
const after = (() => { const e = FIT.ship(HIT); return s => { const h = e.h + 1.6 * 2.5 * (1 - Math.exp(-s / 2.5)); return { x: e.x + Math.sin(rad(e.h + 2.4)) * VS / 3 * s, y: e.y + Math.cos(rad(e.h + 2.4)) * VS / 3 * s, h }; }; })();
function shipAt(t) { if (t < 0) { const c = REC('course'); return { x: Math.sin(rad(c)) * VS / 3 * t, y: Math.cos(rad(c)) * VS / 3 * t, h: c }; } if (t > HIT) return after(t - HIT); const dt = .05, i = Math.floor(t / dt), a = FIT.ship(i * dt), b = FIT.ship((i + 1) * dt), f = t / dt - i; return { x: mixA(a.x, b.x, f), y: mixA(a.y, b.y, f), h: mixA(a.h, b.h, f) }; }
// ---- the blow: the Judy's momentum given to the ship all at once, at the height of mount 41. The weights and the speed are
// recorded or published; the roll period, damping and radius of roll are assumed, ordinary for a destroyer of her size
const BLOW = { lb: 8080 - 550, tons: 3200, period: 9.5, damp: .09, radius: 17.2, arm: 25.3 };      // pounds without the bomb, long tons, seconds, share of critical, feet, feet above her centre of gravity
const JOLT = (() => { const u = FIT.plane(HIT - .05), rel = rad(u.h - FIT.ship(HIT).h), m = BLOW.lb / 32.174, M = BLOW.tons * 2240 / 32.174, across = -Math.sin(rel), J = m * VJ * across, w = 2 * Math.PI / BLOW.period, wd = w * Math.sqrt(1 - BLOW.damp ** 2), w0 = J * BLOW.arm / (M * BLOW.radius ** 2);
  const roll = s => s <= 0 ? 0 : w0 / wd * Math.exp(-BLOW.damp * w * s) * Math.sin(wd * s) * 180 / Math.PI, sway = s => s <= 0 ? 0 : J / (M * 1.9) * 5 * (1 - Math.exp(-s / 5)); let peak = 0, at = 0; for (let s = 0; s < 6; s += .02) if (roll(s) > peak) { peak = roll(s); at = s; } return { roll, sway, peak, at, across, push: J / (M * 1.9) * 12 }; })();
function shipPose(t) { const s = shipAt(t), rate = (shipAt(t + .6).h - shipAt(t - .6).h) / 1.2; const k = JOLT.sway(t - HIT), h = rad(s.h); return { p: V3(s.x * 3 - Math.cos(h) * k, .55 * Math.sin(t * .7) - .3, -s.y * 3 - Math.sin(h) * k), yaw: rad(90 - s.h), roll: rad(-rate * 2.1 + .8 * Math.sin(t * .62 + 1) - JOLT.roll(t - HIT)), pitch: rad(.35 * Math.sin(t * .83)), h: s.h }; }
const _e = new THREE.Euler(0, 0, 0, 'YZX'), _q = new THREE.Quaternion(), ONE = V3(1, 1, 1);
function shipM(t) { const s = shipPose(t); return new THREE.Matrix4().compose(s.p, _q.setFromEuler(_e.set(s.roll, s.yaw, s.pitch, 'YZX')), ONE); }
const onShip = (t, x, y, z) => V3(x, y, z).applyMatrix4(shipM(t));
function flat(t, x, y, z) { const s = shipAt(t), a = rad(90 - s.h), c = Math.cos(a), n = Math.sin(a); return V3(s.x * 3 + x * c + z * n, y, -s.y * 3 - x * n + z * c); }   // ship frame, without her roll

// ---- the Judy's dive, worked back from the first shot: out of cloud at 1,500 ft, about 50 degrees down, level five
// seconds before she opened fire (the form's tracking time). The heights and the pull-out are recorded in words only.
const DIVE = (() => { const pit = t => t > -5.2 ? 0 : t > -7.8 ? -52 * smooth((-5.2 - t) / 2.6) : -52, dt = .02, a = []; let x = 0, h = 0; for (let t = 0; t >= -16; t -= dt) { a.push([x, h, pit(t)]); x -= VJ * Math.cos(rad(pit(t))) * dt; h -= VJ * Math.sin(rad(pit(t))) * dt; } return t => { const f = Math.min(-t / dt, a.length - 1.001), i = Math.floor(f), k = f - i; return a[i].map((v, j) => mixA(v, a[i + 1][j], k)); }; })();
const HEAD0 = REC('course') + FIT.h0, P0 = V3(FIT.start.x * 3, REC('first_shot_ft'), -FIT.start.y * 3), M41L = V3();
function bankAt(t) { const b = FIT.bank; if (t > HIT - 1.5) return 45 * smooth((t - HIT + 1.5) / 1.1); return b * smooth((t - FIT.tTurn + .55) / 1.1) * (1 - smooth((t - FIT.tOut + .55) / 1.1)); }
function planeRaw(t) {
  if (t <= 0) { const [d, h, p] = DIVE(t); return { p: V3(P0.x + Math.sin(rad(HEAD0)) * d, P0.y + h - 40 * Math.exp(-(((t + 4.6) / 1.5) ** 2)), P0.z - Math.cos(rad(HEAD0)) * d), h: HEAD0, pitch: p, roll: 0 }; }
  const dt = .05, u = Math.min(t, HIT), i = Math.floor(u / dt), a = FIT.plane(i * dt), b = FIT.plane((i + 1) * dt), f = u / dt - i, y = mixA(REC('first_shot_ft'), REC('approach_ft'), smooth(u / 5));
  const p = V3(mixA(a.x, b.x, f) * 3, y, -mixA(a.y, b.y, f) * 3), k = smooth((u - HIT + 2.6) / 2.6); if (k > 0) { const m = onShip(HIT, M41L.x, M41L.y, M41L.z), s0 = shipAt(HIT); p.x += (m.x - s0.x * 3) * k; p.z += (m.z + s0.y * 3) * k; p.y = mixA(p.y, m.y, k); }
  return { p, h: mixA(a.h, b.h, f), pitch: 0, roll: bankAt(u) };
}
function planeAt(t) { const q = planeRaw(t); if (t > -4 && t < HIT) { const a = planeRaw(t - .06).p, b = planeRaw(Math.min(t + .06, HIT)).p, d = b.sub(a); q.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)) * 180 / Math.PI; q.h = Math.atan2(d.x, -d.z) * 180 / Math.PI; } return q; }
function corsairAt(t, s) {           // either side of her; both pull up short of the water and climb back into the cloud
  const lag = .1, u = Math.min(t - lag, -5.4), [d, h, p] = DIVE(u), w = t - lag + 5.4, off = 92 * s; let y = P0.y + h + 22, x = d, pitch = p;
  if (w > 0) { const a = 38 * smooth(w / 2.2); pitch = a; let X = 0, Y = 0; for (let q = 0; q < w; q += .1) { const k = Math.min(.1, w - q), z = rad(38 * smooth(q / 2.2)); X += Math.cos(z) * VJ * k * .95; Y += Math.sin(z) * VJ * k * .95; } x += X; y += Y; }
  const hd = rad(HEAD0); return { p: V3(P0.x + Math.sin(hd) * x + Math.cos(hd) * off, y, P0.z - Math.cos(hd) * x + Math.sin(hd) * off), h: HEAD0, pitch, roll: s * -6 };
}
const place = (o, q) => { o.position.copy(q.p); o.rotation.set(rad(q.roll), rad(90 - q.h), rad(q.pitch)); };
const inCloud = y => 1 - smooth((y - 1470) / 170);

// ---- the sun over her at 1250 Item, 6 April 1945 (0350 GMT, 26-55N 129-31E)
const SUN = (() => { const n = 96 - 1 + 3.83 / 24, g = rad(357.5291 + .98560028 * (Date.UTC(1945, 3, 6, 3, 50) / 864e5 - 10957.5)), D = Date.UTC(1945, 3, 6, 3, 50) / 864e5 - 10957.5, L = rad(280.459 + .98564736 * D) + rad(1.915) * Math.sin(g) + rad(.02) * Math.sin(2 * g), e = rad(23.439), ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), de = Math.asin(Math.sin(e) * Math.sin(L)), H = rad((18.697374558 + 24.06570982441908 * D) % 24 * 15 + 129.52) - ra, la = rad(26.92), al = Math.asin(Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(H)), az = Math.atan2(-Math.sin(H), Math.tan(de) * Math.cos(la) - Math.sin(la) * Math.cos(H)); return { al, az, dir: V3(Math.sin(az) * Math.cos(al), Math.sin(al), -Math.cos(az) * Math.cos(al)) }; })();

const $ = s => document.querySelector(s), stage = $('#stage'), canvas = $('#c'), small = Math.min(innerWidth, innerHeight) < 600;
function start(skyTex, clearTex) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  if (!R.capabilities.isWebGL2) throw new Error('WebGL 2');
  R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .92; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.autoClear = true;
  for (const x of [skyTex, clearTex]) if (x) { x.wrapS = THREE.RepeatWrapping; x.minFilter = THREE.LinearMipmapLinearFilter; x.anisotropy = 4; x.needsUpdate = true; }
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 1, 260000), noise = noiseTexture();
  const sky = makeSky(skyTex, SUN.dir), sea = makeSea(R, skyTex, SUN.dir, noise); scene.add(sky, sea.mesh);
  { const s = new THREE.Scene(), k = makeSky(skyTex, SUN.dir); k.material.uniforms.uDisc.value = 0; k.material.uniforms.uLod.value = 3; k.material.toneMapped = false; s.add(k); const p = new THREE.PMREMGenerator(R), tm = R.toneMapping; R.toneMapping = THREE.NoToneMapping; scene.environment = p.fromScene(s, 0, .1, 1000).texture; R.toneMapping = tm; }
  const sun = new THREE.DirectionalLight(0xfff3e0, 3.1); sun.castShadow = true; sun.shadow.mapSize.set(small ? 2048 : 4096, small ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -215, right: 215, top: 215, bottom: -215, near: 50, far: 1200 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .12; scene.add(sun, sun.target);

  const S = buildShip(); scene.add(S.ship); S.ship.rotation.order = 'YZX'; M41L.copy(S.M41);
  const judy = buildAircraft('judy', { top: 0x2b3627, bottom: 0x868c84 });
  const cor = [1, -1].map(s => ({ s, m: buildAircraft('corsair', { top: 0x182338, bottom: 0x1a263c }) })); scene.add(judy, ...cor.map(c => c.m));

  // ---- the guns: train and elevation in the ship's frame
  const aim = (g, t, lead = 0) => { const q = planeAt(clamp(t + lead, T0, HIT)).p.applyMatrix4(shipM(t).invert()).sub(g.local); return { tr: Math.atan2(q.z, q.x), el: Math.atan2(q.y, Math.hypot(q.x, q.z)), d: q.length() }; };
  const bears = g => g.local.z > .5 || Math.abs(g.local.z) < .5;                                   // the starboard battery and the mounts on the centre line
  const VEL = { '20mm': 2740, '40mm': 2890, '5in': 2600 };
  function trained(g, t) { const rest = rad(g.rest), base = g.kind === '20mm' ? .06 : .05; if (!bears(g)) return { tr: rest, el: base }; const u = Math.min(t, HIT - .35), a = aim(g, u, aim(g, u).d / VEL[g.kind]); let d = a.tr - rest; d = Math.atan2(Math.sin(d), Math.cos(d)); const k = smooth((t + 6.5) / 4.5); return { tr: rest + d * k, el: mixA(base, clamp(a.el, -.12, 1.4), k) }; }
  const pose = (g, t) => { const a = trained(g, t); g.group.rotation.y = -a.tr; g.elev.rotation.z = a.el; };

  // ---- the rounds
  const rounds = [], puffs = [], r = rng(20450406), G = () => r() + r() + r() - 1.5;
  const wind = V3(0, 0, 20);                                           // northerly, 12 knots
  const dirOf = (g, t) => { const a = trained(g, t); return V3(Math.cos(a.el) * Math.cos(a.tr), Math.sin(a.el), Math.cos(a.el) * Math.sin(a.tr)); };
  function fire(kind, t0, g, sep) {
    const d = dirOf(g, t0), up = kind === '5in' ? 6.1 : kind === '40mm' ? 3.4 : 4, m = g.local.clone().add(V3(0, up, 0)).addScaledVector(d, g.len + (kind === '5in' ? 2.4 : 0)).add(V3(-d.z, 0, d.x).multiplyScalar(sep)), M = shipM(t0), p = m.applyMatrix4(M), w = d.transformDirection(M);
    const D = planeAt(Math.min(t0, HIT)).p.distanceTo(p), sc = kind === '20mm' ? .011 : kind === '40mm' ? .0075 : .004; w.x += G() * sc; w.y += G() * sc * .8 + .002; w.z += G() * sc; w.normalize(); const v = w.clone().multiplyScalar(VEL[kind]);
    rounds.push({ p: p.toArray(), v: v.toArray(), t0, life: Math.min(2.4, D / VEL[kind] + .55), w: { '20mm': .22, '40mm': .34, '5in': .6 }[kind], len: { '20mm': .035, '40mm': .042, '5in': .03 }[kind], c: { '20mm': [1.5, .62, .16], '40mm': [1.7, .42, .10], '5in': [1.3, .9, .5] }[kind] });
    const big = kind === '5in', sz = big ? 9 : kind === '40mm' ? 2.6 : 1.3, sv = V3(shipAt(t0 + .5).x - shipAt(t0 - .5).x, 0, -(shipAt(t0 + .5).y - shipAt(t0 - .5).y)).multiplyScalar(3);
    puffs.push({ p: p.toArray(), v: sv.toArray(), t0, life: big ? .09 : .05, r0: sz, r1: sz * 1.3, kind: 5, seed: r() });
    if (big) for (let i = 0; i < 4; i++) puffs.push({ p: p.toArray(), v: sv.clone().multiplyScalar(.6).addScaledVector(w, 60 + 90 * r()).add(V3(G() * 9, G() * 7, G() * 9)).toArray(), t0, life: 2 + r(), r0: 2.5, r1: 11 + 7 * r(), kind: 0, seed: r(), drag: 3.2 });
    else if (kind === '40mm' && r() < .6) puffs.push({ p: p.toArray(), v: sv.addScaledVector(w, 22).toArray(), t0, life: .8 + r() * .5, r0: .7, r1: 3.4, kind: 0, seed: r(), drag: 3 });
    if (big) { const tb = t0 + D / VEL[kind], q = planeAt(Math.min(tb, HIT)).p.add(V3(G() * 190, G() * 85 + 25, G() * 190)); if (tb < HIT - .5) for (let i = 0; i < 3; i++) puffs.push({ p: [q.x + G() * 7, Math.max(q.y, 30) + G() * 7, q.z + G() * 7], v: [G() * 26, G() * 26, G() * 26], t0: tb, life: 7 + 3 * r(), r0: 5, r1: 21 + 8 * r(), kind: 1, seed: r(), drag: 2.4 }); }
  }
  // bursts of fire: each gun's rounds shared out over short bursts, the 20 mm first, then the 40 mm, then the 5-inch
  const by = k => S.guns.filter(g => g.kind === k && bears(g)), g20 = by('20mm').filter(g => g.local.z > 0), g40 = by('40mm'), g5 = by('5in');
  const COUNT = { '20mm': 300, '40mm': 150, '5in': 25 }, share = (n, k, i) => Math.floor(n / k) + (i < n % k ? 1 : 0);
  g20.forEach((g, i) => { const n = share(COUNT['20mm'], g20.length, i), bursts = 6; for (let b = 0, j = 0; b < bursts; b++) { const t = b === 0 ? i * .13 : (b + (r() - .5) * .5) * 19.0 / bursts, m = share(n, bursts, b); for (let k = 0; k < m; k++, j++) fire('20mm', Math.min(t + k / 7.5, 19.7), g, 0); } });
  const b40 = g40.flatMap(g => Array.from({ length: g.n }, (_, k) => ({ g, s: (k - (g.n - 1) / 2) * (g.n === 2 ? 1 : .95) }))).filter((_, i, a) => a.length <= 6 || _.g.name !== 'Mount 44');
  b40.forEach((b, i) => { const n = share(COUNT['40mm'], b40.length, i); for (let k = 0; k < n; k++) { const clip = Math.floor(k / 4); fire('40mm', Math.min(1.4 + clip * 2.72 + (k % 4) * .42 + i * .07 + r() * .05, 19.6), b.g, b.s); } });
  for (let i = 0; i < COUNT['5in']; i++) { const g = g5[i % 3]; fire('5in', 6.2 + Math.floor(i / 6) * 2.85 + (i % 6) * .16 + r() * .2, g, i % 6 < 3 ? 3.4 : -3.4); }

  // ---- the bomb, about 1,000 yards abeam: ours in its fall, the record's in its place
  const TB = FIT.tBomb, BP = V3(FIT.bomb.x * 3, 0, -FIT.bomb.y * 3), bomb = new THREE.Mesh(new THREE.CylinderGeometry(.7, .4, 5, 12), new THREE.MeshStandardMaterial({ color: 0x2a2c2c })); scene.add(bomb);
  for (let i = 0; i < 150; i++) { const a = r() * 6.283, c = r(), s = 6 + 34 * c * c; puffs.push({ p: [BP.x + Math.cos(a) * 9 * r(), 0, BP.z + Math.sin(a) * 9 * r()], v: [Math.cos(a) * s, 150 * (1 - c * .75) * (.55 + .5 * r()), Math.sin(a) * s], t0: TB + r() * .18, life: 4.4 + 2.4 * r(), r0: 5, r1: 17 + 13 * r(), kind: 2, seed: r(), grav: 27, floor: 1 }); }
  for (let i = 0; i < 40; i++) { const a = r() * 6.283; puffs.push({ p: [BP.x, 3, BP.z], v: [Math.cos(a) * 46, 5, Math.sin(a) * 46], t0: TB + .05, life: 5 + 3 * r(), r0: 9, r1: 34, kind: 2, seed: r(), drag: 1.1 }); }

  // ---- the hit: petrol, then the fire's smoke, carried by the wind and her own speed
  for (let i = 0; i < 120; i++) { const t0 = HIT + r() * .35, p = onShip(HIT, M41L.x - 2 + G() * 9, M41L.y + 2 + r() * 8, M41L.z - 6 + G() * 8), s = shipAt(HIT), h = rad(s.h), a = r() * 6.283, e = 14 + 34 * r(); puffs.push({ p: p.toArray(), v: [Math.sin(h) * VS + Math.cos(a) * e, 16 + 46 * r(), -Math.cos(h) * VS + Math.sin(a) * e], t0, life: 2.2 + 2.6 * r(), r0: 3, r1: 12 + 9 * r(), kind: 3, seed: r(), drag: 1.5, dens: .92 }); }
  for (let t0 = HIT + .3; t0 < T1; t0 += .045) { const p = onShip(t0, M41L.x + G() * 11, M41L.y - 3 + r() * 6, M41L.z - 7 + G() * 8), h = rad(shipAt(t0).h), f = r() < .34; puffs.push({ p: p.toArray(), v: [Math.sin(h) * VS * .8 + G() * 8, 22 + 16 * r(), -Math.cos(h) * VS * .8 + G() * 8], t0, life: f ? .9 + r() * .7 : 7 + 5 * r(), r0: f ? 3 : 5, r1: f ? 8 : 34 + 22 * r(), kind: f ? 3 : 4, seed: r(), drag: .9, dens: f ? .9 : .62 }); }
  const tr = makeTracers(rounds), pf = makePuffs(puffs, noise, SUN.dir, wind); scene.add(tr, pf);

  // ---- the path in the air: as wide as her wings and banked as she was
  const path = (() => {
    const g = new THREE.Group(), n = 720, pos = [], at = [], sd = [], ix = [], line = [], ta = T0 + .9; const f = V3(), M = new THREE.Matrix4();
    for (let i = 0; i <= n; i++) { const t = mixA(ta, HIT, i / n), q = planeAt(t); M.makeRotationFromEuler(_e.set(rad(q.roll), rad(90 - q.h), rad(q.pitch), 'YZX')); f.set(0, 0, 1).applyMatrix4(M).multiplyScalar(AIR.judy.span / 2); const a = q.p.clone().add(f), b = q.p.clone().sub(f); pos.push(...a.toArray(), ...b.toArray()); at.push(t, t); sd.push(1, -1); line.push(q.p); if (i) { const k = 2 * i; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } }
    const G2 = new THREE.BufferGeometry(); G2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G2.setAttribute('at', new THREE.Float32BufferAttribute(at, 1)); G2.setAttribute('sd', new THREE.Float32BufferAttribute(sd, 1)); G2.setIndex(ix);
    const u = { t: { value: 0 }, all: { value: 0 }, near: { value: 0 }, fade: { value: 1 }, px: { value: .001 } };
    const rib = new THREE.Mesh(G2, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader: 'attribute float at,sd; varying float a,s,d; void main(){ a=at; s=sd; vec4 p=viewMatrix*vec4(position,1.); d=-p.z; gl_Position=projectionMatrix*p; }',
      fragmentShader: `varying float a,s,d; uniform float t,all,near,fade; void main(){ float past=step(a,t-.22); float o=mix(all*.30,1.,past); if(o<.01) discard; float e=abs(s), w=fwidth(s); float edge=smoothstep(1.-w*2.2,1.-w*.6,e); float sec=1.-smoothstep(0.,fwidth(a)*1.2+.012,abs(fract(a+.5)-.5)); float ours=a<0.?step(.5,fract(a*4.)):1.; float body=.12+.05*(1.-e); float al=(body*mix(.45,1.,ours)+edge*.42*ours+sec*.4)*o*fade; al*=mix(1.,smoothstep(20.,190.,d),near); vec3 c=mix(vec3(1.,.86,.58),vec3(1.,.96,.86),max(edge,sec)); gl_FragColor=vec4(c,al); }` })); rib.renderOrder = 4; rib.frustumCulled = false; g.add(rib);
    // the line down the middle keeps a width on the screen, so the path reads from two miles off
    const lp = [], la = [], ls = [], ld = [], li = []; line.forEach((p, i) => { const d = line[Math.min(i + 1, n)].clone().sub(line[Math.max(i - 1, 0)]).normalize(), t = mixA(ta, HIT, i / n); for (const s of [1, -1]) { lp.push(...p.toArray()); ld.push(...d.toArray()); la.push(t); ls.push(s); } if (i) { const k = 2 * i; li.push(k - 2, k - 1, k, k, k - 1, k + 1); } });
    const G3 = new THREE.BufferGeometry(); G3.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); G3.setAttribute('dir', new THREE.Float32BufferAttribute(ld, 3)); G3.setAttribute('at', new THREE.Float32BufferAttribute(la, 1)); G3.setAttribute('sd', new THREE.Float32BufferAttribute(ls, 1)); G3.setIndex(li);
    const ln = new THREE.Mesh(G3, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader: 'attribute vec3 dir; attribute float at,sd; uniform float px; varying float a,s,d; void main(){ a=at; s=sd; vec3 V=cameraPosition-position; d=length(V); vec3 w=normalize(cross(dir,V))*d*px*1.7; gl_Position=projectionMatrix*viewMatrix*vec4(position+w*sd,1.); }', fragmentShader: 'varying float a,s,d; uniform float t,all,near,fade; void main(){ float o=mix(all*.4,1.,step(a,t-.2))*fade; if(a<0.) o*=step(.5,fract(a*4.)); o*=smoothstep(60.,400.,d); if(o<.01) discard; gl_FragColor=vec4(1.,.90,.66,o*(1.-pow(abs(s),4.))*.9); }' })); ln.renderOrder = 4; ln.frustumCulled = false; g.add(ln);
    scene.add(g); return { g, u };
  })();
  const drops = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: .75 })); drops.renderOrder = 4; scene.add(drops); drops.frustumCulled = false;
  const MARKS = [...document.querySelectorAll('#marks [data-at]')].map(el => { const t = el.dataset.at === 'bomb' ? TB : +el.dataset.at; return { el, t, p: el.dataset.at === 'bomb' ? BP.clone() : planeAt(t).p, sea: el.dataset.at === 'bomb' }; });

  // ---- the cameras. Each gives a place, a point to look at and a field of view (degrees, across the shorter need)
  const look = (p, q, f, up) => ({ p, q, f, up }), tall = () => cam.aspect < 1.25;
  const pl = t => planeAt(clamp(t, T0, HIT));
  const SHOTS = {
    dive(t) { const q = pl(t), h = rad(q.h), p = rad(q.pitch * .9), f = V3(Math.sin(h) * Math.cos(p), Math.sin(p), -Math.cos(h) * Math.cos(p)), up = V3(-Math.sin(h) * Math.sin(p), Math.cos(p), Math.cos(h) * Math.sin(p)), st = V3(Math.cos(h), 0, Math.sin(h)), k = smooth((t + 12) / 8); const c = q.p.clone().addScaledVector(f, mixA(-185, -145, k)).addScaledVector(st, mixA(-90, -58, k)).addScaledVector(up, mixA(42, 25, k)); c.y = Math.max(c.y, 48); const a = q.p.clone().sub(c).normalize(), b = flat(t, 0, 40, 0).sub(c).normalize(); return look(c, c.clone().addScaledVector(a.multiplyScalar(mixA(.8, .6, k)).addScaledVector(b, mixA(.2, .4, k)), 300), 54); },
    bridge(t) { const e = onShip(t, 250.5 - MID, 43.4, 1.5), q = pl(Math.min(t, HIT - .25)).p, d = q.clone().sub(e).normalize(); return look(e, e.clone().addScaledVector(d, 100).add(V3(0, -19, 0)), 50); },
    wing(t) { const q = pl(t), s = flat(t, 0, 40, 0), to = Math.atan2(s.x - q.p.x, -(s.z - q.p.z)), h = rad(q.h), r = Math.atan2(Math.sin(to - h), Math.cos(to - h)), a = h + r * mixA(.30, .62, smooth((t - 3) / 3)), D = V3(Math.sin(a), 0, -Math.cos(a)); const c = q.p.clone().addScaledVector(D, -66).add(V3(0, 20, 0)); return look(c, q.p.clone().addScaledVector(D, 260).add(V3(0, -8, 0)), 48); },
    wide(t) { const k = (t - 9) / 6; return look(tall() ? V3(-3100 + 160 * k, 2300 - 60 * k, 60) : V3(-1500 + 120 * k, 1180 - 60 * k, 60), V3(2150, 0, 40 - 60 * k), 45); },
    across(t) { const u = Math.min(t, HIT), a = pl(u).p, k = smooth((t - 14.9) / 5), c = (tall() ? onShip(t, mixA(690, 600, k), mixA(78, 66, k), 6) : onShip(t, mixA(500, 425, k), mixA(60, 50, k), mixA(30, 44, k))), m = flat(t, M41L.x - 10, 40, 6), d1 = m.sub(c).normalize(), d2 = a.sub(c).normalize(), w = t > HIT ? 0 : .47; const D = d1.multiplyScalar(1 - w).addScaledVector(d2, w).normalize(); D.y = -.012; return look(c, c.clone().addScaledVector(D, 300), mixA(39, 31, k) + (tall() ? 7 : 0)); },
    after(t) { const o = smooth((t - HIT - 4) / 12); return look(flat(t, mixA(330, 560, o), mixA(52, 170, o), mixA(-300, -640, o)), flat(t, mixA(-20, -60, o), mixA(48, 70, o), 20), mixA(33, 38, o)); },
    close(t) { if (t > HIT - .02) return SHOTS.ahead(t); const q = pl(t), M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rad(q.roll), rad(90 - q.h), rad(q.pitch), 'YZX')), k = smooth((t + 4) / 6), o = V3(mixA(30, 20, k), 13, mixA(-34, -36, k)).multiplyScalar(tall() ? 1.35 : 1).applyMatrix4(M); const c = q.p.clone().add(o); c.y = Math.max(c.y, 9); return look(c, q.p.clone().add(V3(0, 1, 0)), 40); },
    ahead(t) { return look(flat(t, tall() ? 460 : 400, 30, 34), flat(t, 0, 44, 2), tall() ? 24 : 21); },
    beside(t) { return look(flat(t, 170, 52, 320), flat(t, 0, 34, 0), 42); },
  };
  const CUTS = [[-99, 'dive'], [-4.4, 'bridge'], [3.2, 'wing'], [9.6, 'wide'], [14.9, 'across'], [HIT + .7, 'ahead'], [HIT + 7.5, 'after']];
  const directed = t => { let n = CUTS[0][1]; for (const [a, b] of CUTS) if (t >= a) n = b; return n; };

  let t = 18.55, mode = 'directed', playing = false, rate = 1, showPath = true, dirty = true, free = null, dpr = Math.min(devicePixelRatio || 1, small ? 1.75 : 2), quality = 1;
  const mrt = new THREE.WebGLRenderTarget(512, 512, { type: sea.type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), mcam = new THREE.PerspectiveCamera(), bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  sea.u.uMirror.value = mrt.texture;
  const wlTab = Array.from({ length: 200 }, (_, i) => S.wl(-200 + i * 2)), hbAt = l => { const f = (l + 200) / 2, i = Math.floor(f); return i < 0 || i > 198 ? 0 : mixA(wlTab[i], wlTab[i + 1], f - i); };

  function setWorld(t) {
    const s = shipPose(t); S.ship.position.copy(s.p); S.ship.rotation.set(s.roll, s.yaw, s.pitch); S.guns.forEach(g => pose(g, t)); { const a = trained({ kind: '5in', local: S.dir.position, rest: 0, name: 'd' }, t); S.dir.rotation.y = -a.tr; } S.radar.rotation.y = -t * .5;
    const q = planeAt(t); place(judy, q); judy.userData.fade(t < HIT ? inCloud(q.p.y) : 0); judy.userData.disc.material.uniforms.a.value = t * 23;
    for (const c of cor) { const w = corsairAt(t, c.s); place(c.m, w); c.m.userData.fade(t < 8 ? inCloud(w.p.y) : 0); c.m.userData.disc.material.uniforms.a.value = t * 19; }
    const f = 2.35, bt = t - (TB - f); bomb.visible = bt > 0 && bt < f; if (bomb.visible) { const a = planeAt(TB - f).p, k = bt / f; bomb.position.set(mixA(a.x, BP.x, k), a.y * (1 - k * k), mixA(a.z, BP.z, k)); bomb.rotation.z = 1.2; }
    // the sea's knowledge of her
    const u = sea.u, sh = shipAt(t), h = rad(sh.h); u.uT.value = t + 40; u.uShip.value.set(sh.x * 3, -sh.y * 3); u.uFwd.value.set(Math.sin(h), -Math.cos(h));
    const fx = Math.sin(h), fz = -Math.cos(h), L = WAKE_L1 - WAKE_L0; let j = 0; const trail = []; for (let b = 0; b <= 120; b++) { const p = shipAt(t - b * 38 / VS), dx = (p.x - sh.x) * 3, dz = -(p.y - sh.y) * 3; trail.push([dx * fx + dz * fz, -dx * fz + dz * fx]); }
    for (let i = WAKE_N - 1; i >= 0; i--) { const l = WAKE_L0 + L * i / (WAKE_N - 1); let lat = 0; if (l < 0) { while (j < trail.length - 2 && trail[j + 1][0] > l) j++; const a = trail[j], b = trail[j + 1]; lat = mixA(a[1], b[1], clamp((l - a[0]) / (b[0] - a[0]), 0, 1)) * smooth((-l - 100) / 160); } sea.wake[i * 4] = lat; sea.wake[i * 4 + 1] = hbAt(l); }
    sea.wakeTex.needsUpdate = true;
    if (t < HIT) u.uPlane.value.set(q.p.x, q.p.y < 900 ? q.p.y : -1, q.p.z, rad(90 - q.h)); else u.uPlane.value.y = -1;
    const k = t - HIT; u.uGlow.value.set(S.ship.position.x, S.ship.position.z, k > 0 ? 1.2 * Math.exp(-k * 1.1) + .04 : 0, 110);
    sun.target.position.copy(S.ship.position); sun.position.copy(S.ship.position).addScaledVector(SUN.dir, 600);
    tr.material.uniforms.t.value = t; path.u.t.value = t;
  }
  function setCam(t) {
    const name = mode === 'directed' ? directed(t) : mode; const v = free ? null : SHOTS[name](t);
    if (v) { cam.position.copy(v.p); cam.up.set(0, 1, 0); cam.lookAt(v.q); cam.fov = tall() ? Math.min(v.f * (1.28 + .25 * (.8 - cam.aspect)), 80) : v.f; free0 = { target: v.q.clone(), name }; }
    else { const c = flat(t, free.c.x, free.c.y, free.c.z); cam.position.set(c.x + free.r * Math.cos(free.el) * Math.sin(free.az), Math.max(6, c.y + free.r * Math.sin(free.el)), c.z + free.r * Math.cos(free.el) * Math.cos(free.az)); cam.lookAt(c); cam.fov = tall() ? 62 : 45; }
    const d = Math.min(cam.position.distanceTo(S.ship.position), judy.visible ? cam.position.distanceTo(judy.position) : 1e9); cam.near = clamp(d * .02, .8, 30); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const h = canvas.height, px = 2 * Math.tan(rad(cam.fov / 2)) / h; sea.u.uPix.value = px; tr.material.uniforms.px.value = px * R.getPixelRatio(); path.u.px.value = px * R.getPixelRatio();
    path.u.all.value = name === 'wide' || free ? 1 : 0; path.u.near.value = 1; path.u.fade.value = mode === 'directed' && !free ? (name === 'dive' ? .0 : 1) * (1 - .999 * smooth((t - HIT) / 1.4)) : 1; path.g.visible = showPath && (name !== 'wing' || true);
    // the grid snaps so its rings don't swim
    sea.u.uCen.value.set(cam.position.x, cam.position.z);
  }
  let free0 = null;
  function mirror() {
    const f = V3(); cam.getWorldDirection(f); mcam.position.set(cam.position.x, -cam.position.y, cam.position.z); mcam.up.set(0, -1, 0); mcam.lookAt(cam.position.x + f.x, -(cam.position.y + f.y), cam.position.z + f.z);
    mcam.near = cam.near; mcam.far = cam.far; mcam.updateMatrixWorld(); mcam.matrixWorldInverse.copy(mcam.matrixWorld).invert(); mcam.projectionMatrix.copy(cam.projectionMatrix);
    sea.u.uMirrorM.value.copy(bias).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse);
    const pl = new THREE.Plane(V3(0, 1, 0), 0).applyMatrix4(mcam.matrixWorldInverse), c = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant + .4), P = mcam.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(c.x) + P[8]) / P[0], (Math.sign(c.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); c.multiplyScalar(2 / c.dot(q)); P[2] = c.x; P[6] = c.y; P[10] = c.z + 1; P[14] = c.w; mcam.projectionMatrixInverse.copy(mcam.projectionMatrix).invert();
    const hid = [sky, sea.mesh, tr, pf, path.g, drops], was = hid.map(o => o.visible); hid.forEach(o => o.visible = false); const au = R.shadowMap.autoUpdate, col = R.getClearAlpha(); R.setClearColor(0, 0); R.setRenderTarget(mrt); R.clear(); R.render(scene, mcam); R.setRenderTarget(null); hid.forEach((o, i) => o.visible = was[i]);
  }
  const _p = V3();
  function labels() {
    const name = free ? 'free' : mode === 'directed' ? directed(t) : mode, W = stage.clientWidth, H = stage.clientHeight, dp = [], pr = $('#plan'), taken = pr ? [[pr.offsetLeft - 4, pr.offsetTop, pr.offsetLeft + pr.offsetWidth, pr.offsetTop + pr.offsetHeight + 4]] : []; const on = showPath && ['wide', 'free', 'beside'].includes(name);
    for (const m of MARKS) { const all = name === 'wide' && mode !== 'directed'; const show = on && (t >= m.t - .02 || all) && (name === 'wide' || name === 'free'); if (show || (on && t >= m.t)) dp.push(m.p.x, m.p.y, m.p.z, m.p.x, 0, m.p.z); _p.copy(m.p).project(cam); const vis = show && _p.z < 1 && Math.abs(_p.x) < .98 && Math.abs(_p.y) < .95; m.el.hidden = !vis; if (vis) { const x = (_p.x + 1) / 2 * W, y = (1 - _p.y) / 2 * H, w = m.el.offsetWidth; const h = m.el.offsetHeight, lx = clamp(x + (m.el.dataset.side === 'l' ? -w - 10 : 10), 8, W - w - 8), y0 = y + (+m.el.dataset.dy || -12); let ly = y0; for (const k of [0, -1, 1, -2, 2, 3, 4]) { ly = y0 + k * (h + 4); if (!taken.some(q => lx < q[2] && lx + w > q[0] && ly < q[3] && ly + h > q[1])) break; } taken.push([lx, ly, lx + w, ly + h]); m.el.style.transform = `translate(${lx.toFixed(1)}px,${ly.toFixed(1)}px)`; } }
    drops.geometry.dispose(); drops.geometry = new THREE.BufferGeometry(); drops.geometry.setAttribute('position', new THREE.Float32BufferAttribute(dp.length ? dp : [0, -9, 0, 0, -9, 0], 3)); drops.visible = dp.length > 0;
  }
  function draw() {
    setWorld(t); setCam(t); S.ship.updateMatrixWorld(); pf.userData.update(t, cam); sea.drawSlopes(sea.u.uT.value); labels(); R.shadowMap.autoUpdate = true; mirror(); R.shadowMap.autoUpdate = false;
    sea.u.uShadow.value = sun.shadow.map.texture; sea.u.uShadowM.value.copy(sun.shadow.matrix); R.render(scene, cam);
  }
  function size() { const w = stage.clientWidth, h = stage.clientHeight; R.setPixelRatio(dpr * quality); R.setSize(w, h, false); cam.aspect = w / h; const k = Math.min(1, 900 / w); mrt.setSize(Math.round(w * k), Math.round(h * k)); dirty = true; }
  addEventListener('resize', size); size();

  UI({ T0, T1, HIT, TB, blow: s => JOLT.roll(s), get t() { return t; }, set t(v) { t = clamp(v, T0, T1); dirty = true; }, get playing() { return playing; }, set playing(v) { playing = v; dirty = true; }, set rate(v) { rate = v; }, set mode(v) { mode = v; free = null; dirty = true; }, get mode() { return mode; }, get isFree() { return !!free; }, set path(v) { showPath = v; dirty = true; }, set clear(v) { const x = v ? clearTex : skyTex; if (!x) return; sky.material.uniforms.uSky.value = x; sea.u.uSky.value = x; dirty = true; },
    look(dx, dy, dz) { if (!free) { const c = cam.position, s = shipAt(t), inv = q => { const a = rad(90 - s.h), x = q.x - s.x * 3, z = q.z + s.y * 3; return V3(x * Math.cos(a) - z * Math.sin(a), q.y, x * Math.sin(a) + z * Math.cos(a)); }; let g = free0.target; const far = c.distanceTo(g); const ctr = far > 1500 && mode !== 'wide' && free0.name !== 'wide' ? V3(s.x * 3, 30, -s.y * 3) : g; const d = c.clone().sub(ctr), rr = Math.max(d.length(), 60); free = { c: inv(ctr), r: rr, az: Math.atan2(d.x, d.z), el: Math.asin(clamp(d.y / rr, -1, 1)) }; } free.az -= dx * .006; free.el = clamp(free.el + dy * .005, .01, 1.5); free.r = clamp(free.r * Math.exp(dz), 60, 9000); dirty = true; },
    plane: planeAt, ship: shipAt, fit: FIT, counts: { r20: rounds.length } });

  let last = 0, slow = 0, fast = 0;
  function frame(now) { requestAnimationFrame(frame); const dt = Math.min((now - last) / 1000, .1); last = now; if (document.hidden) return; if (playing) { t += dt * rate; if (t >= T1) { t = T1; playing = false; } dirty = true;
      if (dt > 1 / 34) { slow++; fast = 0; } else { fast++; if (fast > 60) slow = 0; } if (slow > 24 && quality > .45) { quality *= .82; slow = 0; size(); } }
    if (dirty) { dirty = false; draw(); window.onTick(); } }
  window.__shot = (tt, m, path = true) => { t = tt; mode = m || 'directed'; free = null; playing = false; showPath = path; draw(); window.onTick(); dirty = false; return { calls: R.info.render.calls, tris: R.info.render.triangles, rounds: rounds.length, puffs: puffs.length, jolt: [JOLT.peak, JOLT.at, JOLT.across, JOLT.push], sun: [SUN.al * 57.2958, (SUN.az * 57.2958 + 360) % 360] }; };
  requestAnimationFrame(frame); stage.dataset.ready = '1';
}
