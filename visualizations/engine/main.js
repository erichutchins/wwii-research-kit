// The scene: one renderer, every attack on the page. Everything is worked out from one clock, F, so it can be run either way.
// Nothing here belongs to one battle. What does is in the page's own folder: ACTS, BEATS, NIGHT and SHOW (README.md).
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), $ = s => document.querySelector(s), stage = $('#stage'), canvas = $('#c'), small = Math.min(innerWidth, innerHeight) < 600;

// is it in the picture at this second? A ship can come and go (seen), and a part of the page can have no submarine in it (away)
const shown = (A, s, t) => !(s.kind === 'boat' && A.show.away) && !(s.seen && !s.seen(t));

function start(boatScene) {
  Object.assign(KINDS, SHOW.kinds); runningOrder();
  for (const [k, A] of Object.entries(ACTS)) { A.key = k; A.show = SHOW.acts[k]; A.sub = { id: 'boat', kind: 'boat', at: A.boat }; A.all = [A.sub, ...A.ships]; A.day = NIGHT[k].sun[0] > 0; A.light = A.day ? NIGHT[k].sun : NIGHT[k].moon; A.sky = A.day ? { ...dayLight(A.light[0]), ...A.show.sky } : A.show.sky; }
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  if (!R.capabilities.isWebGL2 || !R.extensions.has('EXT_color_buffer_float') && !R.extensions.has('EXT_color_buffer_half_float')) throw new Error('WebGL 2 with half-float targets');
  R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 1, 260000), noise = noiseTexture(); scene.fog = new THREE.FogExp2(0x0a1016, 1e-5);
  const sky = makeSky(), sea = makeSea(R, noise); scene.add(sky, sea.mesh); const stars = {}; for (const k in ACTS) scene.add(stars[k] = makeStars(NIGHT[k], SHOW.acts[k].stars || 5.4));
  const moon = new THREE.DirectionalLight(0xffffff, 1); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, near: 10, far: 1600 }); moon.shadow.bias = -.0008; moon.shadow.normalBias = .25; scene.add(moon, moon.target); const lamp = new THREE.HemisphereLight(0xdfe8ec, 0x26343a, 0); scene.add(lamp);
  const glows = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xff7a2c, 0, 1500, 1.6); scene.add(l); return l; });

  // ---- the skies, and the light each gives the ships
  const PM = new THREE.PMREMGenerator(R), LIT = {};
  for (const k in ACTS) { const { sky: s, light, day } = ACTS[k], tex = bakeSky(R, { ...s, light, day }), sc = new THREE.Scene(), d = makeSky(); d.material.uniforms.uSky.value = tex; d.material.uniforms.uDisc.value = 0; d.material.uniforms.uLod.value = 3; d.material.toneMapped = false; DAY.value = day ? 1 : 0; sc.add(d); const tm = R.toneMapping; R.toneMapping = THREE.NoToneMapping; const env = PM.fromScene(sc, 0, .1, 1000).texture; R.toneMapping = tm; LIT[k] = { tex, env, dir: moonDir(light), tint: (day ? sunTint : moonTint)(light[0]), amb: new THREE.Color(...s.amb) }; }

  // ---- the ships
  const mat = SHIPMAT(), shadowy = m => { m.castShadow = m.receiveShadow = true; return m; }, pool = {};
  for (const [k, K] of Object.entries(KINDS)) { const n = most(A => A.ships.filter(s => s.kind === k).length); if (!n) continue; const parts = [K.build()].flat(); pool[k] = Array.from({ length: n }, () => { const g = new THREE.Group(); g.userData.parts = parts.map(p => { const m = shadowy(new THREE.Mesh(p, mat)); g.add(m); return m; }); scene.add(g); return g; }); }
  const boat = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(1 / .3048); inner.rotation.y = Math.PI / 2; inner.add(boatScene); boat.add(inner); scene.add(boat);
  const steel = new Set(), WATERY = new THREE.Color(.38, .85, 1); boatScene.traverse(o => { if (o.isMesh) steel.add(o.material); });     // the hull, dimmed and tinted by the water in daylight
  const scopes = [], screws = [], radar = []; boatScene.traverse(o => { const n = (o.userData.name || o.name || '').replace(/_/g, ' '); if (o.isMesh) { shadowy(o); o.material.envMapIntensity = 1; } if (/periscope/i.test(n) && !scopes.includes(o.parent)) scopes.push(o); if (/screw|propeller/i.test(n) && !screws.includes(o.parent)) screws.push(o); if (/^SJ/i.test(n)) radar.push(o); });
  scopes.forEach(o => o.userData.y0 = o.position.y);
  const fish = Array.from({ length: MAXK }, () => { const m = buildTorpedo(); scene.add(m); return m; });

  // ---- how a hit ship goes down. The end is the record's; the way there is ours. y feet, p bow up, r to starboard, degrees
  const S = (t, a, b) => smooth((t - a) / (b - a));
  function fate(s, t) {
    const h = s.hits ? s.hits[0][0] : 1e9, d = t - h, one = (y, p, r) => [[y, p, r], [y, p, r]]; if (d < 0) return one(0, 0, 0); if (typeof s.fate === 'function') return s.fate(d);     // a page's own: seconds since the first hit to [after part, fore part]
    switch (s.fate) {
      case 'fast': return one(-176 * S(t, h + 25, 260), -26 * S(t, h + 4, 210), 7 * S(t, h, h + 60));
      case 'hurt': return one(-2.5 * S(d, 2, 60), -.8 * S(d, 0, 40), 3.5 * S(d, 0, 50));
      case 'fire': return one(-3 * S(d, 2, 90), .6 * S(d, 0, 40), 3 * S(d, 0, 50));
      case 'break': { const k = S(d, 9, 62), y = -150 * S(d, 24, 104); return [[y - 26 * k, -31 * k, 9 * k], [y - 26 * k, 27 * k, -6 * k]]; }
      case 'stern': return one(-14 * S(d, 0, 200) - 170 * S(d, 200, 470), 5 * S(d, 0, 90) + 30 * S(d, 100, 420), 5 * S(d, 0, 100));
      case 'list': return one(-13 * S(d, 0, 520), 3.4 * S(d, 0, 300), -34 * S(d, 10, 560));
      case 'blaze': return one(-12 * S(d, 6, 90) - 170 * S(d, 95, 195), 4 * S(d, 5, 70) + 24 * S(d, 80, 185), -9 * S(d, 5, 110));
      case 'gone': { const k = S(d, 10, 34), y = -165 * S(d, 14, 58); return [[y, -44 * k, 26 * k], [y - 10 * k, 39 * k, -30 * k]]; }
      default: return one(0, 0, 0);
    }
  }
  const depth = (A, t) => A.show.depth ? A.show.depth(t) : 0;                     // the submarine's keel line, feet; none = on the surface
  const past = (s, q) => { const p = s.at(Math.max(q, -399)); if (q >= -399) return p; const v = dir(p.h), b = p.kn * KN * (q + 399); return { ...p, x: p.x + v[0] * b, z: p.z + v[1] * b }; };   // before an attack's clock begins a ship is taken to have come straight on
  // on the chart a hull is drawn over size, so in a turn it is laid along her track, with the stern on it, and not swung across it
  function chartYaw(s, t, half) { const p = past(s, t); let a = p, d = 0; for (let q = 2; q <= 240; q += 2) { const b = past(s, t - q), e = Math.hypot(p.x - b.x, p.z - b.z); if (e >= half) { const f = (half - d) / Math.max(e - d, .01); a = { x: mix(a.x, b.x, f), z: mix(a.z, b.z, f) }; d = half; break; } a = b; d = e; } return d < half * .5 ? (90 - p.h) * RAD : (90 - brg([a.x, a.z], [p.x, p.z])) * RAD; }
  // a ship's wake: the water her stern has crossed, each place keeping the speed she had there. It stays where it was laid and fades with age.
  // On the chart, where hulls are drawn over size, it is the line her middle took
  function wake(A, s, t, i, big, afloat, near = 1) {
    const sub = s.kind === 'boat', K = KINDS[s.kind], half = (K.half - (sub ? 2 : 6)) * big, wide = (sub ? 8.5 : K.wide) * big, u = sea.u, T = u.uTrail.value.image.data, full = sub ? 17 : 14;
    const was = q => past(s, q);
    const wet = q => sub && depth(A, q) < -20 ? 0 : 1, now = was(t), v0 = dir(now.h), from = chart() ? 0 : half, long = 3600 / (KN * Math.max(6, now.kn, was(t - 60).kn, was(t - 150).kn)); let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, any = afloat && wet(t) > 0;
    const o = i * (TRAIL + 1) * 4, box = (x, z, r) => { x0 = Math.min(x0, x - r); z0 = Math.min(z0, z - r); x1 = Math.max(x1, x + r); z1 = Math.max(z1, z + r); };
    for (let j = 0; j <= TRAIL; j++) {
      const f = j / TRAIL, ago = long * Math.pow(f, 1.35), p = was(t - ago), v = dir(p.h), k = clamp(p.kn / full, 0, 1.25) * near * wet(t - ago) * (1 - smooth((f - .75) / .25)), old = Math.max(0, ago * p.kn * KN - (chart() ? half : 0)) + (chart() ? 16 : 0);
      T.set([p.x - v[0] * from, p.z - v[1] * from, k, old], o + j * 4); if (k > .01) { any = true; box(p.x - v[0] * from, p.z - v[1] * from, 30 + wide * 1.6 + (old + 2 * half) * .4); }
    }
    if (!any) return false; box(now.x, now.z, half + 60 + wide * 2);
    u.uB.value[i].set(x0, z0, x1, z1); u.uS.value[i].set(now.x, now.z, v0[0], v0[1]); u.uQ.value[i].set(half, wide, afloat && wet(t) ? clamp(now.kn / full, 0, 1.25) * near : 0, 0); return true;
  }
  function pose(A, s, t, F) {                    // the ship's own motion in the sea, on the running clock so that it never races
    if (s.rides) return pose(A, shipOf(A, s.rides), t, F);                          // men and things on another ship's deck
    if (s.air || s.floats) {                       // an aircraft: feet up, degrees nose up, degrees of bank to starboard, and 1 if she is on the water; or something small that rides the waves
      const p = s.at(t), q = s.air ? s.air(t) : [0, 0, 0, 1], u = dir(p.h), y = (a, b) => q[3] ? seaHeight(p.x + u[0] * a - u[1] * b, p.z + u[1] * a + u[0] * b, F + 40) * q[3] : 0;
      return { x: p.x, z: p.z, h: p.h, y: q[0] + y(0, 0), yaw: (90 - p.h) * RAD, pitch: q[1] * RAD + Math.atan((y(4, 0) - y(-4, 0)) / 8), roll: q[2] * RAD - Math.atan((y(0, 4) - y(0, -4)) / 8), kn: p.kn, turn: p.turn };
    }
    const p = s.at(t), boaty = s.kind === 'boat', big = KINDS[s.kind].merchant, still = boaty && depth(A, t) < -20, q = still ? 0 : KINDS[s.kind].heave, ph = (s.id.charCodeAt(0) * 7 + s.id.length) % 6;
    return { x: p.x, z: p.z, h: p.h, y: (boaty ? depth(A, t) : 0) + q * .5 * Math.sin(F * .62 + ph), yaw: (90 - p.h) * RAD, roll: (q * 1.7 * Math.sin(F * .55 + ph * 2) - clamp(p.turn, -1.5, 1.5) * (big ? 1 : 3)) * RAD, pitch: q * .7 * Math.sin(F * .74 + ph) * RAD, kn: p.kn, turn: p.turn };
  }
  const shipOf = (A, id) => A.all.find(s => s.id === id);
  // a place in a ship's frame, without her roll; and with her sinking, for fires
  const on = (A, id, t, x, y, z) => { const s = shipOf(A, id).at(t), u = dir(s.h); return V3(s.x + u[0] * x - u[1] * z, y, s.z + u[1] * x + u[0] * z); };
  function onHull(A, s, t, x, y, z) { const w = fate(s, t)[x < 0 ? 0 : 1], v = V3(x, y, z).applyEuler(new THREE.Euler(w[2] * RAD, 0, w[1] * RAD, 'ZYX')); return on(A, s.id, t, v.x, v.y + w[0], v.z); }

  // ---- water, fire and shot, attack by attack
  const bubble = makeBubble(), shock = makeShock(R), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; scene.add(bubble);
  for (const [k, A] of Object.entries(ACTS)) {
    const r = rng(SHOW.seed + k.length * 77), G = () => r() + r() + r() - 1.5, P = [], T = []; A.fires = [];
    const column = (p, t, h, n = 95) => { for (let i = 0; i < n; i++) { const a = r() * 6.283, c = r(), sp = 5 + 30 * c * c, up = Math.sqrt(2 * 30 * h) * (1 - c * .72) * (.55 + .5 * r()); P.push({ p: [p.x + Math.cos(a) * 11 * r(), 0, p.z + Math.sin(a) * 11 * r()], v: [Math.cos(a) * sp, up, Math.sin(a) * sp], t0: t + r() * .2, life: 5 + 3.4 * r(), r0: 5, r1: 17 + 15 * r(), kind: 2, seed: r(), grav: 28, floor: 1 }); } for (let i = 0; i < 26; i++) { const a = r() * 6.283; P.push({ p: [p.x, 3, p.z], v: [Math.cos(a) * 44, 5, Math.sin(a) * 44], t0: t + .05, life: 5 + 3 * r(), r0: 8, r1: 30, kind: 2, seed: r(), drag: 1.1 }); } for (let i = 0; i < 24; i++) P.push({ p: [p.x + G() * 14, 30 + r() * 40, p.z + G() * 14], v: [G() * 9, 26 * r(), G() * 9], t0: t + 1 + r() * 2, life: 9 + 7 * r(), r0: 12, r1: 42 + 22 * r(), kind: 2, seed: r(), drag: .5, dens: .3 }); };
    const ball = (s, x, t, n, size) => { for (let i = 0; i < n; i++) { const p = onHull(A, s, t, x + G() * size * .8, 22 + r() * 16, G() * 20), a = r() * 6.283, e = size * (.5 + r()); P.push({ p: p.toArray(), v: [Math.cos(a) * e, 26 + size * 1.7 * r(), Math.sin(a) * e], t0: t + r() * .5, life: 2.6 + 3.4 * r(), r0: size * .16, r1: size * (.45 + .4 * r()), kind: 3, seed: r(), drag: 1.25, dens: .95 }); } };
    const burn = (s, x, t0, t1, power, every) => { A.fires.push({ s, x, t0, t1, power }); for (let t = t0; t < t1; t += every) { const p = onHull(A, s, t, x + G() * 40 * power, 27 + r() * 8, G() * 22), wet = p.y < 4; if (p.y < -14) continue; const f = r() < .55, z = .55 + power * .5; P.push({ p: [p.x, Math.max(p.y, 2), p.z], v: [G() * 7, (f ? 20 : 26) + 15 * r(), G() * 7], t0: t, life: f ? 1.3 + 1.2 * r() : 13 + 9 * r(), r0: (f ? 5 : 8) * z, r1: (f ? 15 : 62 + 34 * r()) * z, kind: f && !wet ? 3 : 4, seed: r(), drag: .8, dens: f ? .95 : .5 }); } };
    for (const s of A.ships) if (s.hits) s.hits.forEach(([t, x], i) => {
      const q = A.torps.find(o => o.hit && o.hit.ship === s.at && Math.abs(o.th - t) < .6), side = q ? q.hit.side : 1, p = on(A, s.id, t, x, 0, side * (KINDS[s.kind].wide + 3));
      P.push({ p: [p.x, 9, p.z], v: [0, 0, 0], t0: t, life: .34, r0: 75, r1: 120, kind: 5, seed: r() }); column(p, t, KINDS[s.kind].column); P.push({ p: [p.x, -12, p.z], v: [0, 0, 0], t0: t, life: .5, r0: 60, r1: 140, kind: 7, seed: r(), dens: 1 });
      if (s.fate === 'blaze') { ball(s, x, t + .25, i ? 80 : 46, i ? 95 : 60); } if (s.fate === 'gone') ball(s, x, t + .2, i === 2 ? 130 : 48, i === 2 ? 135 : 62); if (s.fate === 'break') ball(s, x, t + .2, 34, 60); if (s.fate === 'fire') ball(s, x, t + .3, 22, 40); if (s.fate === 'list') ball(s, x, t + .3, 20, 40);
      A.fires.push({ s, x, t0: t, t1: t + 1.6, power: 1.3, blink: 1 });
      // the sea boiling where a ship goes under
      if (i === 0 && (typeof s.fate === 'function' || ['fast', 'break', 'stern', 'blaze', 'gone'].includes(s.fate))) for (let u = t + 12; u < t + (s.fate === 'stern' ? 470 : 200); u += s.fate === 'stern' ? 1.6 : .5) { const y = fate(s, u)[0][0]; if (y > -34 || y < -168) continue; const c = on(A, s.id, u, G() * 150, 0, G() * 26); P.push({ p: c.toArray(), v: [G() * 5, 7 + 13 * r(), G() * 5], t0: u, life: 3 + 3 * r(), r0: 4, r1: 15 + 12 * r(), kind: 2, seed: r(), grav: 9, floor: 1, dens: .75 }); } });

    // guns: one round from p towards q, and a gun crew's bursts at the submarine from places on a ship
    const shot = (p, q, t, v, w, c, life, spread, fl = 9) => { const D = p.distanceTo(q), tf = D / v, d = q.clone().sub(p).multiplyScalar(1 / tf); d.y += 16.1 * tf; d.x += G() * v * spread; d.y += G() * v * spread * .7; d.z += G() * v * spread; T.push({ p: p.toArray(), v: d.toArray(), t0: t, life: Math.min(life, tf * 1.25), w, len: .1, c }); P.push({ p: p.toArray(), v: [0, 0, 0], t0: t, life: fl > 9 ? .11 : .07, r0: w * fl, r1: w * fl * 1.3, kind: 5, seed: r() }); };
    const bursts = (id, xs, t0, t1, { w = .32, spread = .0045, flash = 26 } = {}) => { xs.forEach(([x, z], j) => { let t = t0 + j * .31; while (t < t1) { const n = 5 + Math.floor(r() * 9); for (let i = 0; i < n && t < t1; i++, t += .13) shot(on(A, id, t, x, 40, z), on(A, 'boat', t, -130 + G() * 90, 16 + 14 * r(), G() * 30), t, 2500, w, [1.7, .5, .12], 3.6, spread, flash); t += .5 + r() * 1.2; } }); };
    // bubbles behind a torpedo and out of her tube, for the shots under water
    const torpedoBubbles = (q, every) => { for (let t = q.tf; t < Math.min(q.end, q.tf + 62); t += every) { const e = torpAt(q, t); P.push({ p: [e[0] + G() * .8, -9 + G() * .8, e[1] + G() * .8], v: [G() * 1.4, 1 + 1.4 * r(), G() * 1.4], t0: t + .15, life: 4 + 3.5 * r(), r0: .8, r1: 4.2 + 3 * r(), kind: 6, seed: r(), floor: 2, dens: .8 }); } for (let j = 0; j < 40; j++) { const e = point(A.boat(q.tf), 152 + r() * 14, G() * 5); P.push({ p: [e[0], -58 + G() * 5, e[1]], v: [G() * 5, 6 + 9 * r(), G() * 5], t0: q.tf + r() * .5, life: 3 + 4 * r(), r0: 1, r1: 5 + 5 * r(), kind: 6, seed: r(), dens: .9, floor: 2 }); } };
    // depth charges: one near enough to watch (the wave and bubble of the last to go off are drawn, so leave a second between two), and any number far off, seen as a glow and felt
    A.dist = []; A.nears = [];
    const chargeNear = (t0, p) => { A.nears.push({ t0, p }); A.nears.sort((a, b) => a.t0 - b.t0); for (let i = 0; i < 240; i++) { const a = r() * 6.283, y = r() * 2 - 1, c = Math.sqrt(1 - y * y), b = Math.cbrt(r()), d = [Math.cos(a) * c, y, Math.sin(a) * c], big = i % 6 === 0; P.push({ p: [p.x + d[0] * 5 * b, p.y + 5 + d[1] * 4 * b, p.z + d[2] * 5 * b], v: [d[0] * 13 * b, 4 + d[1] * 9 * b + (big ? 0 : 5 * r()), d[2] * 13 * b], t0: t0 + BROKEN - .14 + r() * .25, life: 7 + 8 * r(), r0: big ? 3 : .9 + r(), r1: big ? 13 + 7 * r() : 2.5 + 5 * r(), kind: 6, seed: r(), drag: .9, dens: big ? .42 : .75 }); } };
    const chargeFar = (t0, p) => { A.dist.push({ t0, p }); P.push({ p: p.toArray(), v: [0, 0, 0], t0, life: .2, r0: 420, r1: 900, kind: 7, seed: r(), dens: .8 }); };
    if (A.show.effects) A.show.effects(A, { r, G, P, T, on: (id, t, x, y, z) => on(A, id, t, x, y, z), ship: id => shipOf(A, id), burn: (id, ...a) => burn(shipOf(A, id), ...a), ball: (id, ...a) => ball(shipOf(A, id), ...a), column, shot, bursts, torpedoBubbles, chargeNear, chargeFar });
    const L = LIT[k]; A.puffs = makePuffs(P, noise, { moon: L.dir, tint: L.tint, k: ACTS[k].sky.k, amb: L.amb }); A.shots = makeTracers(T.length ? T : [{ p: [0, -99, 0], v: [1, 0, 0], t0: -1e6, life: 1, w: .1, len: .1, c: [0, 0, 0] }]); A.count = P.length; scene.add(A.puffs, A.shots);
  }

  // ---- the torpedoes' paths marked for the reader, a thin line that keeps its width on the screen
  const paths = (() => { const g = new THREE.BufferGeometry(), a = [], b = [], ix = []; const M = 60; for (let i = 0; i < MAXK; i++) for (let e = 0; e <= M; e++) { for (const s of [-1, 1]) { a.push(i, e / M, s); b.push(0, 0, 0); } const k = (i * (M + 1) + e) * 2; if (e < M) ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(b, 3)); g.setAttribute('w', new THREE.Float32BufferAttribute(a, 3)); g.setIndex(ix);
    const u = { K: { value: Array.from({ length: MAXK }, () => new THREE.Vector4()) }, H: { value: new Float32Array(MAXK) }, px: { value: .001 }, y: { value: 2 }, o: { value: 1 } };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader: `attribute vec3 w; uniform vec4 K[${MAXK}]; uniform float H[${MAXK}],px,y; varying float a,s,d,L; void main(){ int i=int(w.x+.5); vec4 k=K[i]; s=w.z; a=w.y; if(H[i]<.5){ gl_Position=vec4(2.); return; } vec3 A=vec3(k.x,y,k.y),B=vec3(k.z,y,k.w),P=mix(A,B,a); L=length(B-A)*a; vec3 V=cameraPosition-P; d=length(V); vec3 q=normalize(cross(B-A,V)); gl_Position=projectionMatrix*viewMatrix*vec4(P+q*s*d*px*1.6,1.); }`,
      fragmentShader: `uniform float o; varying float a,s,d,L; void main(){ gl_FragColor=vec4(1.,.47,.33,o*(1.-pow(abs(s),3.))*(.25+.75*pow(a,3.))*smoothstep(150.,900.,d)); }` })); m.frustumCulled = false; m.renderOrder = 4; scene.add(m); return { m, u }; })();

  // ---- the cameras: a place, a point to look at, a field of view in degrees. q runs 0 to 1 through the beat
  const L = (p, q, f, up) => ({ p, q, f, up }), tall = () => cam.aspect < 1.2, top = (a, b, k) => a.clone().lerp(b, k);
  // over the submarine from the far side of her, looking at a ship: back and side in feet
  const behind = (A, t, id, back, side, h, f, k = 1, y = 40) => { const b = on(A, 'boat', t, 0, 0, 0), m = on(A, id, t, 0, 0, 0), d = m.clone().sub(b).normalize(); return L(V3(b.x - d.x * back - d.z * side, h, b.z - d.z * back + d.x * side), top(b, m, k).setY(y), f); };
  const HOLD = A => A.show.hold || 250;                                          // the overhead chart stays still until about this second, then draws back
  const CAM = {
    // the cameras a viewer can choose. A page can have its own of the same name
    boat: (A, t) => { const m = main(A, t), b = on(A, 'boat', t, 0, 0, 0), under = b.y + depth(A, t) < -20, d = depth(A, t), h = (brg([b.x, b.z], [m.x, m.z]) - A.boat(t).h) * RAD, x = under ? 35.6 : 14 + 30 * Math.cos(h); if (d < -56) return L(on(A, 'boat', t, -270, d + 54, 130), on(A, 'boat', t, 60, d + 10, 0), 50); return L(under ? on(A, 'boat', t, x, 3.6, 0) : on(A, 'boat', t, x, 27, 0), m.setY(40), 24); },
    // straight down with north at the top, as on a chart, and held still while the torpedoes run, then drawn back as the ships scatter. The words cover the foot of a wide screen
    over: (A, t) => { const n = extent(A, 1), a = extent(A, 0), g = smooth((t - HOLD(A) + 20) / 130), e = { cx: mix(n.cx, a.cx, g), cz: mix(n.cz, a.cz, g), x: mix(n.x, a.x, g), z: mix(n.z, a.z, g) }, f = 24, k = Math.tan(f / 2 * RAD), H = stage.clientHeight, W = stage.clientWidth, wide = innerWidth > 820, top = wide ? 60 : 78, foot = wide ? 150 : 64, side = wide ? 70 : 34, ft = Math.max(2 * e.z / (H - top - foot), 2 * e.x / (W - 2 * side)), h = ft * H / 2 / k, z = e.cz + (foot - top) / 2 * ft; return L(V3(e.cx, h, z), V3(e.cx, 0, z), f, V3(0, 0, -1)); },
    sky: (A, t) => { const m = main(A, t), b = on(A, 'boat', t, 0, 0, 0).setY(26), d = m.sub(b).setY(0).normalize(), a = 31 * RAD; return L(b.clone().addScaledVector(d, -60), b.clone().add(V3(d.x * 1000, Math.tan(a) * 1000, d.z * 1000)), 76); },
    target: (A, t) => { const s = mainShip(A, t), k = A.torps.find(k => k.hit && k.hit.ship === s.at), z = k ? k.hit.side : 1; return L(on(A, s.id, t, 330, 60, z * 470), on(A, s.id, t, 0, 34, 0), 44); },
    ...SHOW.cameras({ L, on, top, behind }),
  };
  // the ship the viewer's own cameras look at: the page's choice, or the first one hit
  const mainShip = (A, t) => A.show.main ? shipOf(A, A.show.main(t)) : A.ships.find(s => s.hits) || A.ships[0];
  // the ground each attack covers: the submarine and the merchant ships throughout, and the escorts that come near
  function extent(A, early) {
    const kept = A.extents || (A.extents = []); if (kept[early]) return kept[early]; const P = [], ts = BEATS.filter(b => b.a === A.key).flatMap(b => [0, .25, .5, .75, 1].map(q => mix(b.t[0], b.t[1], q))).filter(t => !(t < A.show.from)).map(t => early ? Math.min(t, HOLD(A)) : t), m = A.boat(0), c = main(A, 0), mx = (m.x + c.x) / 2, mz = (m.z + c.z) / 2;
    for (const t of ts) for (const s of A.all) { if (!shown(A, s, t) || s.rides) continue; const p = s.at(t); if (s.kind !== 'boat' && !KINDS[s.kind].merchant && Math.hypot(p.x - mx, p.z - mz) > 9000) continue; P.push([p.x, p.z]); }
    const lo = i => Math.min(...P.map(p => p[i])) - 700, hi = i => Math.max(...P.map(p => p[i])) + 700; return kept[early] = { cx: (lo(0) + hi(0)) / 2, cz: (lo(1) + hi(1)) / 2, x: (hi(0) - lo(0)) / 2, z: (hi(1) - lo(1)) / 2 };
  }
  const chart = () => !free && (mode === 'over' || mode === 'directed' && beatAt(F).cam === 'over');                             // ships are drawn larger than life on the chart view: three times, the small ones five
  const main = (A, t) => on(A, mainShip(A, t).id, t, 0, 0, 0);

  // ---- the frame
  let F = 0, playing = false, rate = 1, mode = 'directed', free = null, dirty = true, marks = true, dark = false, quality = 1, now = 0; const dpr = Math.min(devicePixelRatio || 1, small ? 1.75 : 2); let actNow = null;
  const mrt = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), mcam = new THREE.PerspectiveCamera(), bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); sea.u.uMirror.value = mrt.texture;
  const _e = new THREE.Euler(), track0 = V3();
  function setAct(k) { if (actNow === k) return; actNow = k; const l = LIT[k], u = sea.u, s = ACTS[k].sky; DAY.value = ACTS[k].day ? 1 : 0; scene.environment = l.env; for (const x of [sky.material.uniforms, u]) { x.uSky.value = l.tex; x.uMoon.value.copy(l.dir); x.uTint.value.copy(l.tint); } u.uMoonK.value = s.k; u.uAmb.value.copy(l.amb); moon.color.copy(l.tint); sky.material.uniforms.uSun.value.copy(moonDir(NIGHT[k].sun)); moon.intensity = .95 * s.k; for (const [q, A] of Object.entries(ACTS)) { A.puffs.visible = A.shots.visible = stars[q].visible = q === k; if (A.day) stars[q].visible = false; stars[q].material.uniforms.uSky.value = LIT[q].tex; } }
  function state() { const b = beatAt(F), n = b.a ? b : b.next, A = ACTS[n.a], q = b.a ? clamp((F - b.f0) / b.dur, 0, 1) : 0, t = b.a ? mix(b.t[0], b.t[1], q) : n.t[0]; return { b, n, A, q, t }; }
  const nearest = (A, t) => A.nears.filter(c => c.t0 <= t).pop();                 // the near charge that went off last
  let lastPos = new Map();
  function setWorld(s) {
    const { A, t, n } = s, W = []; setAct(A.key); const used = {}; const u = sea.u; s.wakes = W; for (const g of Object.values(pool).flat()) g.visible = false; lastPos.clear();
    boat.visible = false;
    for (const s of A.all) { if (!shown(A, s, t)) continue; const p = pose(A, s, t, F), g = s.kind === 'boat' ? boat : pool[s.kind][used[s.kind] = (used[s.kind] ?? -1) + 1], w = s.parts ? s.parts(t, F) : fate(s, t), dry = s.air || s.floats || s.rides; big = chart() ? KINDS[s.kind].big : 1; if (chart()) { if (s.kind === 'boat') p.y = Math.max(p.y, 0); else if (!dry) p.yaw = chartYaw(s, t, KINDS[s.kind].half * big); } g.scale.setScalar(big); g.visible = w[0][0] > -168; g.position.set(p.x, p.y, p.z); g.rotation.set(p.roll, p.yaw, p.pitch, 'YZX'); if (Math.max(w[0][0], w[1][0]) > -75 && !s.rides) lastPos.set(s.id, V3(p.x, p.y, p.z));
      if (s.kind !== 'boat') g.userData.parts.forEach((m, i) => { m.position.y = w[i][0]; m.rotation.set(w[i][2] * RAD, 0, w[i][1] * RAD, 'ZYX'); });
      if (!dry) W.push([s, big, w[0][0] > -30, p]); }
    const subm = !!A.show.depth; scopes.forEach((o, i) => { o.position.y = o.userData.y0 - (subm && i === 0 ? 0 : 5.55); }); const kn = A.boat(t).kn; screws.forEach((o, i) => { o.rotation.z = (i ? 1 : -1) * F * (.4 + kn * .5); }); radar.forEach(o => { o.rotation.y = F * 1.1; });
    A.torps.forEach((k, i) => { const m = fish[i], live = t >= k.tf && t < k.end, went = t >= k.tf; m.visible = live && s.cu; const e = torpAt(k, Math.max(t, k.tf)); m.position.set(e[0], subm ? mix(depth(A, k.tf) - 10.4, -9, smooth((t - k.tf) / 6)) : -8, e[1]); m.rotation.set(0, (90 - k.c) * RAD, 0); const K = u.uK.value[i], age = t - k.end; K.set(k.S[0], k.S[1], e[0], e[1]); u.uKa.value[i].set(went ? 1 : 0, clamp(1 - age / 260, 0, 1), 0, 0); paths.u.K.value[i].copy(K); paths.u.H.value[i] = went && age < (chart() ? 30 : 6) ? 1 : 0; });
    for (let i = A.torps.length; i < MAXK; i++) { fish[i].visible = false; u.uKa.value[i].x = 0; paths.u.H.value[i] = 0; }
    // the fires' light
    const live = A.fires.filter(f => t >= f.t0 && t < f.t1).map(f => { const p = onHull(A, f.s, t, f.x, 26, 0), k = f.blink ? Math.pow(1 - (t - f.t0) / 1.6, 2) * 2.2 : smooth((t - f.t0) / 3) * smooth((f.t1 - t) / 14) * (.86 + .09 * Math.sin(F * 11 + f.x) + .07 * Math.sin(F * 17.3)); return { p, i: f.power * k * clamp((p.y + 16) / 30, 0, 1) }; }).map(f => A.day ? { ...f, i: f.i * .16 } : f).filter(f => f.i > .003).sort((a, b) => b.i - a.i).slice(0, 3);
    for (let i = 0; i < 3; i++) { const f = live[i], l = glows[i], a = u.uF.value[i], c = A.puffs.material.uniforms.uF.value[i]; if (f) { a.set(f.p.x, f.p.z, clamp(f.p.y, 0, 40), f.i); l.position.set(f.p.x, Math.max(f.p.y, 8) + 34, f.p.z); l.intensity = f.i * 4.2; } else { a.set(0, 0, 0, 0); l.intensity = 0; } c.copy(a); }
    const fl = A.fires.filter(f => f.blink && t >= f.t0 && t < f.t0 + .5).length ? 1 : 0; sky.material.uniforms.uFlash.value = fl * (A.day ? .1 : .35); u.uFlash.value = fl * (A.day ? .15 : .5);
    // the near depth charge: its light on the hull, its bubble, and its front on the underside of the sea
    const N = nearest(A, t), s1 = N ? t - N.t0 : -1, br = s1 >= 0 ? bubbleR(s1) : 0; bubble.visible = br > 0; u.uBang.value.w = 0; glows[0].color.setHex(0xff7a2c);
    if (br) { bubble.position.copy(N.p); bubble.position.y += 5 * smooth((s1 - .2) / .5); const m = bubble.material.uniforms; bubble.rotation.y = 1; m.r.value = br; m.s.value = s1; m.lit.value = Math.exp(-s1 / .02) * 2 + .03 * Math.exp(-Math.pow((s1 - .28) / .01, 2)); m.o.value = 1 - .9 * smooth((s1 - .56) / .12); }
    if (s1 >= 0 && s1 < 4) { u.uBang.value.set(N.p.x, N.p.y, N.p.z, s1 * SEA_C); u.uBangA.value = Math.exp(-s1 / 1.3); glows[0].color.setHex(0xaef4ff); glows[0].position.copy(N.p); glows[0].intensity = 9 * Math.exp(-s1 / .03); }
    A.shots.material.uniforms.t.value = t; u.uT.value = F + 40;
  }
  // the wakes, once the camera is known: in a convoy with more ships than the sea can carry wakes for, the nearest have them, fading out with distance.
  // On the chart it is the escorts and the ships that were hit
  function wakes({ A, t, wakes: W }) {
    const u = sea.u; let ns = 0, far = 0; if (W.length > MAXS && chart()) W = W.filter(w => w[0].hits || !KINDS[w[0].kind].merchant); if (W.length > MAXS) { for (const w of W) w[4] = Math.hypot(w[3].x - cam.position.x, w[3].z - cam.position.z); W.sort((a, b) => a[4] - b[4]); far = W[MAXS][4]; }
    for (const [o, big, afloat, , d] of W) if (ns < MAXS && wake(A, o, t, ns, big, afloat, far ? smooth((far - d) / (far * .3)) : 1)) ns++;
    u.uNS.value = ns; u.uTrail.value.needsUpdate = true;
  }
  let shotNow = null;
  function setCam(s) {
    const { A, t, q, b, n } = s, name = mode === 'directed' ? n.cam : mode; const v = CAM[name](A, t, q); shotNow = name; const wide = tall();
    if (!free) { cam.position.copy(v.p); cam.up.copy(v.up || V3(0, 1, 0)); cam.lookAt(v.q); cam.fov = v.up ? v.f : wide ? Math.min(v.f * (n.scope && mode === 'directed' ? 1.5 : 1.42), 82) : v.f; track0.copy(v.q); }
    else { const c = on(A, free.id, t, free.o.x, 0, free.o.z); c.y = free.o.y; cam.position.set(c.x + free.r * Math.cos(free.el) * Math.sin(free.az), c.y + free.r * Math.sin(free.el), c.z + free.r * Math.cos(free.el) * Math.cos(free.az)); if (!free.under) cam.position.y = Math.max(cam.position.y, 7); else cam.position.y = Math.min(cam.position.y, -8); cam.up.set(0, 1, 0); cam.lookAt(c); cam.fov = wide ? 60 : 44; }
    if (A.nears.length && !free && !calm && mode === 'directed' && n.shake) { let x = 0, y = 0; for (const c of [...A.nears, ...A.dist]) { const D = cam.position.distanceTo(c.p), z = t - c.t0 - D / SEA_C; if (z < 0 || z > .8) continue; const a = clamp(6 / D, .0012, .009) * Math.exp(-z * 7); x += a * Math.sin(z * 74); y += a * Math.sin(z * 91 + 1); } cam.rotateX(x); cam.rotateY(y * .7); }
    const under = mode !== 'sky' && cam.position.y < 0 && !(n.scope); if (!under && cam.position.y < 6.5) cam.position.y = Math.max(cam.position.y, seaHeight(cam.position.x, cam.position.z, F + 40) + 1.6);
    let near = 1e9; for (const p of lastPos.values()) near = Math.min(near, cam.position.distanceTo(p)); cam.near = v.up && !free ? cam.position.y * .5 : under ? 1 : clamp((near - 170) * .3, 1.2, clamp(cam.position.y * .5, 1.2, 60)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const px = 2 * Math.tan(cam.fov * RAD / 2) / canvas.height, pr = R.getPixelRatio(), u = sea.u;
    u.uPix.value = px; paths.u.px.value = px * pr; A.shots.material.uniforms.px.value = px * pr; paths.m.visible = marks && !(n.tracks === 0 && mode === 'directed' && !free) && !(n.scope && mode === 'directed' && !free) && !under; u.uCen.value.set(cam.position.x, cam.position.z);
    for (const x of [u.uUnder, sky.material.uniforms.uUnder, A.puffs.material.uniforms.uUnder]) x.value = under ? 1 : 0; const vis = mode === 'directed' && !free && n.vis ? n.vis : chart() ? 1e9 : 62000; u.uFlat.value = chart() ? 1 : free ? smooth((cam.position.y - 500) / 1500) : 0; u.uFlatK.value = chart() ? (A.day ? 2.4 : 1) : 2 / A.sky.expo; A.puffs.material.uniforms.uBig.value = chart() ? 2.6 : 1; lamp.intensity = chart() ? 2.4 : 0; { const w = chart() ? 760 : 260, k = moon.shadow.camera; if (k.right !== w) { Object.assign(k, { left: -w, right: w, top: w, bottom: -w }); k.updateProjectionMatrix(); } } u.uVis.value = vis;
    if (under) { if (A.day) scene.fog.color.setRGB(.030, .150, .225).multiplyScalar(Math.exp(cam.position.y / 140)); else scene.fog.color.setRGB(.0052, .026, .036); scene.fog.density = .00135; } else { const f = LIT[A.key].amb; if (A.day) scene.fog.color.setRGB(.42, .54, .67).multiplyScalar(A.sky.high || 1); else scene.fog.color.setRGB(f.r * .9, f.g * .9, f.b * .9); scene.fog.density = .62 / vis; }
    moon.intensity = .95 * A.sky.k * (under ? .55 * (A.day ? Math.exp(cam.position.y / 140) : 1) : chart() && A.day ? .5 : 1); fish.forEach((m, i) => { if (!under) m.visible = false; }); if (under && !chart() && mode !== 'target' && depth(A, t) < -150) for (const g of Object.values(pool).flat()) g.visible = false; moon.color.copy(LIT[A.key].tint); if (under && A.day) moon.color.multiply(WATERY); steel.forEach(m => { m.envMapIntensity = under && A.day ? .38 * Math.max(.6, Math.exp(cam.position.y / 140)) : 1; }); R.toneMappingExposure = (under ? (A.day ? mix(3.1, 1.25, Math.exp(cam.position.y / 140)) : 3.1) : chart() ? (A.day ? 1.1 : 2.6) : A.sky.expo) * (dark && !A.day ? .2 : 1);
    // moonlight's shadow falls round whatever the camera is looking at
    let best = null, bd = 1e9; const f = V3(); cam.getWorldDirection(f); for (const p of lastPos.values()) { const d = p.clone().sub(cam.position), l = d.length(), a = l * (1.25 - d.dot(f) / l); if (a < bd) { bd = a; best = p; } } moon.target.position.set(best.x, 0, best.z); moon.position.copy(moon.target.position).addScaledVector(LIT[A.key].dir, 800); moon.target.updateMatrixWorld(); s.under = under; stars[A.key].visible = !under && !A.day; stars[A.key].material.uniforms.uPr.value = pr * (tall() ? .85 : 1);
  }
  function mirror(A) {
    const f = V3(); cam.getWorldDirection(f); mcam.position.set(cam.position.x, -cam.position.y, cam.position.z); mcam.up.set(0, -1, 0); mcam.lookAt(cam.position.x + f.x, -(cam.position.y + f.y), cam.position.z + f.z); mcam.near = cam.near; mcam.far = cam.far; mcam.updateMatrixWorld(); mcam.matrixWorldInverse.copy(mcam.matrixWorld).invert(); mcam.projectionMatrix.copy(cam.projectionMatrix); sea.u.uMirrorM.value.copy(bias).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse);
    const pl = new THREE.Plane(V3(0, 1, 0), 0).applyMatrix4(mcam.matrixWorldInverse), c = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant + .4), P = mcam.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(c.x) + P[8]) / P[0], (Math.sign(c.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); c.multiplyScalar(2 / c.dot(q)); P[2] = c.x; P[6] = c.y; P[10] = c.z + 1; P[14] = c.w; mcam.projectionMatrixInverse.copy(mcam.projectionMatrix).invert();
    const hid = [sky, sea.mesh, paths.m, stars[A.key], ...A.ships.filter(s => s.floats).flatMap(s => pool[s.kind])], was = hid.map(o => o.visible); hid.forEach(o => o.visible = false); const tm = R.toneMapping, oe = R.outputEncoding; R.toneMapping = THREE.NoToneMapping; R.outputEncoding = THREE.LinearEncoding; R.setClearColor(0, 0); R.setRenderTarget(mrt); R.clear(); R.render(scene, mcam); R.setRenderTarget(null); R.toneMapping = tm; R.outputEncoding = oe; hid.forEach((o, i) => o.visible = was[i]);
  }
  function draw() {
    const s = state(), A = s.A; s.cu = true; setWorld(s); setCam(s); wakes(s); A.puffs.userData.update(s.t, cam); sea.drawSlopes(F + 40); R.shadowMap.needsUpdate = true;
    if (!s.under && !chart()) mirror(A); sea.u.uShadow.value = moon.shadow.map ? moon.shadow.map.texture : null; sea.u.uShadowM.value.copy(moon.shadow.matrix); R.render(scene, cam); const N = nearest(A, s.t); if (N && s.under) shock(cam, N.p, s.t - N.t0); now = s; window.onTick(s, cam, api);
  }
  function size() { const w = stage.clientWidth, h = stage.clientHeight; R.setPixelRatio(dpr * quality); R.setSize(w, h, false); cam.aspect = w / h; const k = Math.min(1, 800 / w); mrt.setSize(Math.round(w * k), Math.round(h * k)); dirty = true; }
  new ResizeObserver(size).observe(stage); size();
  const api = {
    get F() { return F; }, set F(v) { F = clamp(v, 0, BEATS.total - .001); dirty = true; }, get playing() { return playing; }, set playing(v) { playing = v; dirty = true; }, get rate() { return rate; }, set rate(v) { rate = v; dirty = true; }, get mode() { return mode; }, set mode(v) { mode = v; free = null; dirty = true; }, get isFree() { return !!free; }, get chart() { return chart(); }, ftPx: () => 2 * cam.position.y * Math.tan(cam.fov * RAD / 2) / stage.clientHeight, set marks(v) { marks = v; dirty = true; }, get marks() { return marks; }, set dark(v) { dark = v; dirty = true; }, get quality() { return quality; }, redraw() { dirty = true; }, posOf: id => lastPos.get(id), on: (A, id, t, x, y, z) => on(A, id, t, x, y, z),
    look(dx, dy, dz) { const s = state(), A = s.A; if (!free) { let id = 'boat', bd = 1e9; const f = V3(); cam.getWorldDirection(f); for (const [k, p] of lastPos) { const d = p.clone().sub(cam.position), l = d.length(), a = l * (1.12 - d.dot(f) / l); if (a < bd) { bd = a; id = k; } } const under = cam.position.y < 0, o = shipOf(A, id), c = V3(0, id === 'boat' ? Math.max(lastPos.get('boat').y, -400) + 12 : o.air || o.floats ? lastPos.get(id).y + 2 : 30, 0), w = on(A, id, s.t, 0, 0, 0).setY(c.y), d = cam.position.clone().sub(w), min = o.floats ? 16 : o.air ? 50 : 90, rr = clamp(d.length(), min, 9000); free = { min, id, o: c, r: rr, az: mode === 'over' ? 0 : Math.atan2(d.x, d.z), el: mode === 'over' ? .9 : Math.asin(clamp(d.y / d.length(), -1, 1)), under }; } free.az -= dx * .006; free.el = clamp(free.el + dy * .005, free.under ? -1.4 : .01, free.under ? .6 : 1.5); free.r = clamp(free.r * Math.exp(dz), free.min, 16000); dirty = true; },
  };
  UI(api);
  let last = 0, slow = 0, fast = 0; const times = [];
  function frame(n) { requestAnimationFrame(frame); const dt = Math.min((n - last) / 1000, .1); last = n; if (document.hidden) return; if (playing) { F += dt * rate; if (F >= BEATS.total - .001) { F = BEATS.total - .001; playing = false; } dirty = true; times.push(dt); if (dt > 1 / 40) { slow++; fast = 0; } else if (++fast > 60) slow = 0; if (slow > 20 && quality > .42) { quality *= .85; slow = 0; size(); } } if (dirty) { dirty = false; draw(); } }
  window.__viz = { api, times, shot(f, m) { F = f; mode = m || 'directed'; free = null; playing = false; draw(); dirty = false; return { calls: R.info.render.calls, tris: R.info.render.triangles, puffs: now.A.puffs.userData.live, cam: shotNow, t: now.t }; }, gpu(f, n = 20) { const g = R.getContext(), px = new Uint8Array(4), t = performance.now(); for (let i = 0; i < n; i++) { F = f + i * .01; draw(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); } return (performance.now() - t) / n; } };
  draw(); requestAnimationFrame(frame); stage.dataset.ready = '1';
}
