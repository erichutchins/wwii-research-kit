// What the night looked like and how it is shown: each attack's sky, fires, guns and depth charges, and the cameras.
// The keys are in visualizations/README.md. Where the ships are is positions.js; the words are beats.js.
const DCT = 650.02;                                                              // the near depth charge goes off, seconds on TINOSA's first clock
const SHOW = {
  seed: 19440504, time: 'Tokyo time',
  // names on the overhead chart, for ships a beat's tags don't name
  names: { taiyoku: 'Taiyoku Maru', shoryu: 'Shoryu Maru', ak: 'Second target', d1: 'Escort', far: 'Ship in the far column' },
  acts: {
    tinosa2: {
      boat: 'TINOSA', clock: 9 * 60 + 16, stars: 5,
      sky: { cover: .30, veil: 0, seed: .13, k: 1, squalls: [[5, 24, .85, 9]], expo: 1.75, amb: [.030, .043, .060] },
      depth: t => -47.6 - 252 * smooth((t - 170) / 390),                         // periscope depth, then 300 feet, assumed
      main: t => t < 85 ? 'toyohi' : t < 125 ? 'ak' : 'far',
      effects(A, fx) {
        fx.burn('far', 0, 157, 330, .75, .22);
        A.torps.slice(0, 3).forEach((q, i) => fx.torpedoBubbles(q, i ? .16 : .075));
        // one charge drawn near enough to watch, the rest at the one to two thousand yards she judged
        fx.chargeNear(DCT, fx.on('boat', DCT, -205, -212, -290));
        [1.9, 2.8, 3.3, 5.2, 6.6, 7.0, 7.9, 9.7, 11.0].forEach((d, i) => { const t0 = DCT + d, a = -2.05 + [.35, -.5, .1, .62, -.2, .45, -.75, .05, -.4][i], R0 = 3000 + 3000 * fx.r(), b = fx.on('boat', t0, Math.cos(a) * R0, 0, Math.sin(a) * R0); fx.chargeFar(t0, V3(b.x, -140 - 230 * fx.r(), b.z)); });
      },
    },
    parche2: {
      boat: 'PARCHE', clock: 66 * 60, stars: 5.2, gunfire: true,
      sky: { cover: .60, veil: .55, seed: .47, k: .42, squalls: [[355, 30, .95, 15], [178, 20, .9, 11]], expo: 2.15, amb: [.030, .040, .053] },
      main: t => t < 97 ? 'first' : 'second',
      effects(A, { r, P, burn, shot, on }) {
        burn('first', -20, 76, 150, .8, .12); burn('second', -60, 184, 480, .35, .5);
        // "other ships were firing deck guns at random"
        for (let t = 215; t < 660; t += 1.1 + r() * 2.2) { const id = r() < .7 ? 'third' : 'e1', a = r() * 6.283, p = on(id, t, id === 'e1' ? 80 : r() < .5 ? 165 : -185, id === 'e1' ? 22 : 41, 0); shot(p, p.clone().add(V3(Math.cos(a) * 7000, -30, Math.sin(a) * 7000)), t, 2200, .6, [1.8, .8, .3], 4, .02); P.push({ p: p.toArray(), v: [0, 0, 0], t0: t, life: .5, r0: 34, r1: 60, kind: 5, seed: r() }); }
      },
    },
    parche3: {
      boat: 'PARCHE', clock: 87 * 60, stars: 5.3, gunfire: true,
      sky: { cover: .58, veil: .55, seed: .47, k: .42, squalls: [[350, 28, .95, 15], [185, 22, .9, 11]], expo: 2.15, amb: [.030, .040, .053] },
      effects(A, fx) { fx.burn('third', -60, 78, 190, .5, .2); fx.bursts('third', [[25, -18], [-40, -19]], 86, 126); },                         // "fires out" by 0130
    },
    bang5: {
      boat: 'BANG', clock: 152 * 60, stars: 5.4,
      sky: { cover: .42, veil: .12, seed: .81, k: .85, squalls: [[238, 17, .97, 12], [128, 16, .7, 9], [325, 14, .5, 7]], expo: 1.95, amb: [.028, .040, .055] },
      effects(A, fx) { fx.burn('taiyoku', -10, 135, 322, 1.25, .11); },
    },
    tinosa3: {
      boat: 'TINOSA', clock: 229 * 60 + 31, stars: 5.7, gunfire: true,
      sky: { cover: .50, veil: .45, seed: .33, k: .26, glow: .12, squalls: [[318, 24, .97, 15], [226, 26, .97, 13], [95, 60, .9, 20]], expo: 1.7, amb: [.021, .028, .038] },
      effects(A, fx) { fx.burn('shoryu', 20, 146, 196, 1.2, .07); fx.bursts('shoryu', [[160, 6], [30, 24], [-25, 20], [-185, 6]], 13, 146, { w: 3.4, spread: .014, flash: 6 }); },
    },
  },
  cameras: ({ L, on, top, behind }) => ({
    convoy: (A, t, q) => L(on(A, 'toyohi', -50, mix(620, 470, q), mix(150, 95, q), mix(560, 480, q)), on(A, 'toyohi', t, -420, 25, -420), 40),
    scope: (A, t) => { const s = on(A, 'boat', t, 35.6, 3.6, 0), m = on(A, 'toyohi', t, -10, 34, 0); return L(s, m, 9.5); },
    scopeB: (A, t) => L(on(A, 'boat', t, 35.6, 3.6, 0), on(A, 'ak', t, 0, 40, 0), 10),
    under: (A, t, q) => L(on(A, 'boat', t, mix(235, 262, q), mix(-62, -44, q), mix(92, 66, q)), on(A, 'boat', t, mix(95, 135, q), mix(-46, -36, q), 0), 54),
    chase: (A, t, q) => { const k = A.torps[0], e = torpAt(k, t), u = dir(k.c), c = V3(e[0] - u[0] * mix(34, 22, q) - u[1] * mix(11, 15, q), mix(-13.5, -7, q), e[1] - u[1] * mix(34, 22, q) + u[0] * mix(11, 15, q)); return L(c, V3(e[0] + u[0] * 60, mix(-7, -5, q), e[1] + u[1] * 60), 52); },
    hitA: (A, t, q) => L(on(A, 'toyohi', 70, mix(420, 455, q), mix(26, 38, q), mix(330, 370, q)), on(A, 'toyohi', t, 50, 62, 0), 42),
    far: (A, t, q) => L(on(A, 'toyohi', 160, mix(-330, -230, q), mix(150, 185, q), mix(620, 660, q)), top(on(A, 'toyohi', 160, 40, 0, 0), on(A, 'far', 160, 60, 0, 0), .36), 44),
    // from beyond the depth charge, looking past its bubble to the submarine
    bubble: (A, t) => { const k = clamp((t - 650.25) / 1.1, 0, 1); return L(on(A, 'boat', 650.3, mix(-318, -300, k), -222, mix(-372, -382, k)), on(A, 'boat', 650.3, mix(-160, -150, k), mix(-222, -219, k), -200), 44); },
    deep: (A, t) => { const k = smooth((t - 650.6) / 13); return L(on(A, 'boat', t, mix(185, 235, k), mix(-356, -338, k), mix(425, 380, k)), on(A, 'boat', t, mix(-25, 0, k), mix(-226, -246, k), -20), 56); },
    cross: (A, t, q) => { const b = on(A, 'boat', t, 0, 0, 0), f = on(A, 'first', t, 0, 0, 0), e = dir(mix(82, 100, q)), r = mix(2300, 1500, q); return L(V3(b.x + e[0] * r, mix(760, 430, q), b.z + e[1] * r), top(b, f, .4), 40); },
    bow: (A, t, q) => L(on(A, 'boat', t, mix(-95, -60, q), mix(33, 44, q), mix(-46, -40, q)), top(on(A, 'boat', t, 400, 0, 0), on(A, 'first', t, 0, 40, 0), .4), 46),
    break: (A, t, q) => L(on(A, 'first', 80, mix(150, 60, q), mix(40, 62, q), mix(640, 690, q)), on(A, 'first', t, 0, 62, 0), 46),
    bridgeP: (A, t) => L(on(A, 'boat', t, -30, 40, 20), top(on(A, 'second', t, 0, 30, 0), on(A, 'boat', t, 300, 10, 0), .12), 26),
    hitB: (A, t, q) => L(on(A, 'second', 190, mix(-460, -430, q), 34, mix(330, 380, q)), on(A, 'second', t, -30, 66, 0), 44),
    random: (A, t, q) => { const s = on(A, 'second', 330, 0, 0, 0), m = on(A, 'third', t, 0, 0, 0), d = m.clone().sub(s).normalize(); return L(V3(s.x - d.x * 820 - d.z * 220, mix(130, 95, q), s.z - d.z * 820 + d.x * 220), top(s, m, .5).setY(20), 40); },
    port: (A, t, q) => behind(A, t, 'third', mix(330, 300, q), mix(-150, -110, q), mix(80, 70, q), 27, 1, 10),
    tracer: (A, t, q) => behind(A, t, 'third', mix(300, 250, q), mix(-90, -80, q), mix(62, 54, q), 27, 1, 40),
    list: (A, t, q) => L(on(A, 'third', 200, mix(420, 360, q), mix(46, 60, q), mix(-470, -430, q)), on(A, 'third', t, 0, 26, 0), 42),
    wait: (A, t, q) => L(on(A, 'boat', t, mix(225, 262, q), mix(20, 34, q), mix(92, 128, q)), on(A, 'boat', t, mix(-20, -60, q), 16, mix(0, -20, q)), 44),
    line: (A, t, q) => { const u = dir(A.line), n = [-u[1], u[0]], P = (d, s, y) => V3(u[0] * d + n[0] * s, y, u[1] * d + n[1] * s); return L(P(mix(7300, 7700, q), mix(2500, 2200, q), mix(330, 250, q)), P(12600, 0, 0), 36); },
    stern: (A, t, q) => L(on(A, 'boat', t, mix(70, 20, q), mix(38, 46, q), mix(-52, -44, q)), top(on(A, 'boat', t, -420, 0, 0), on(A, 'taiyoku', t, 0, 40, 0), .3), 40),
    away: (A, t, q) => behind(A, t, 'taiyoku', mix(1000, 800, q), mix(-200, -140, q), mix(330, 230, q), 32, .16, 0),
    hitT: (A, t, q) => L(on(A, 'taiyoku', 138, mix(-300, -350, q), mix(30, 46, q), mix(-560, -610, q)), on(A, 'taiyoku', t, -8, 78, 0), 44),
    squall: (A, t, q) => behind(A, t, 'taiyoku', 470, mix(-60, -40, q), 74, 19, 1, 40),
    burn: (A, t, q) => L(on(A, 'taiyoku', 200, mix(560, 470, q), mix(60, 42, q), mix(-620, -540, q)), on(A, 'taiyoku', t, 0, mix(64, 34, q), 0), 44),
    moonset: (A, t, q) => L(on(A, 'boat', t, mix(168, 150, q), mix(24, 28, q), mix(-46, -40, q)), top(on(A, 'boat', t, -170, 14, 0), on(A, 'shoryu', t, 0, 60, 0), .5), 34),
    sternT: (A, t, q) => behind(A, t, 'shoryu', mix(330, 300, q), mix(-80, -66, q), 58, 27, 1, 20),
    gone: (A, t, q) => L(on(A, 'shoryu', 150, mix(-120, -190, q), mix(32, 44, q), mix(730, 800, q)), on(A, 'shoryu', t, 20, 92, 0), 46),
    goneFar: (A, t, q) => L(on(A, 'shoryu', 175, mix(330, 390, q), mix(60, 90, q), mix(760, 860, q)), on(A, 'shoryu', t, 0, 40, 0), 44),
    end: (A, t, q) => L(on(A, 'boat', t, mix(260, 380, q), mix(30, 90, q), mix(-120, -230, q)), on(A, 'boat', t, mix(0, -200, q), 14, 0), 44),
  }),
};
