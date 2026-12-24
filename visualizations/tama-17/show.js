// What the night looked like and how it is shown: each attack's sky, fires and depth charges, and the cameras.
// The keys are in visualizations/README.md. Where the ships are is positions.js; the words are beats.js.
const NEAR = 540.02;                                                             // the first of the two charges over BANG, seconds on the first clock
const smokeFrom = (fx, id, x, t0, t1, every, size) => { for (let t = t0; t < t1; t += every) { const p = fx.on(id, t, x + fx.G() * 40, 22 + fx.r() * 8, fx.G() * 14); fx.P.push({ p: p.toArray(), v: [fx.G() * 6, 15 + 11 * fx.r(), fx.G() * 6], t0: t, life: 12 + 9 * fx.r(), r0: 7 * size, r1: (44 + 26 * fx.r()) * size, kind: 4, seed: fx.r(), drag: .8, dens: .62 }); } };
const SHOW = {
  seed: 19440429, time: 'Tokyo time',
  names: { ak1: 'Takegawa Maru', ao: 'Tanker', nit: 'Nittatsu Maru', haru: 'Harukaze' },
  kinds: {
    // ONI 208-J (Revised), p. 287, the plate that lists San Luis Maru: 447 ft, 57 ft beam (records/silhouettes: dai-iti-ogura-maru-class)
    bigtanker: { half: 223.5, wide: 28.5, heave: .6, column: 205, big: 3, merchant: true, name: 'Merchant ship', build: () => plateShip({
      L: 447, B: 57, draft: 28.5, deck: [[0, 25.5], [118, 25], [119, 16], [270, 16], [270, 25], [283, 25], [283, 16.5], [395, 18], [400, 24], [447, 30.5]], bul: [[405, 445]],
      parts: [['box', 38, 120, 30.5, 24.5, 24], ['box', 60, 90, 38, 30.5, 15], ['stack', 66, 76, 58, 30, 5], ['mast', 46, 40, 30, 1.4, 12], ['mast', 107.5, 40, 25, 1.6, 12], ['boat', 92, 114, 39, 21], ['hatch', 135, 250, 9], ['box', 262, 290, 33, 16.5, 24], ['box', 266, 289, 45, 33, 17], ['box', 288.8, 289.2, 43, 40.5, 15.5, '#0a0c0d'], ['mast', 268, 70, 45, 1], ['hatch', 300, 385, 9], ['mast', 195, 76, 16, 1.5], ['mast', 352, 80, 17, 1.5], ['mast', 420, 34, 25, 1.4, 6]] }) },
  },
  acts: {
    first: {
      boat: 'BANG', clock: 21 * 3600 + 56 * 60, stars: 5.2, hold: 380,
      sky: { cover: .36, veil: .08, seed: .27, k: .82, squalls: [[70, 26, .55, 6], [200, 20, .5, 6]], expo: 1.95, amb: [.029, .041, .057] },
      depth: t => t < 425 ? -47.6 : t < 540 ? mix(-47.6, -288, smooth((t - 425) / 230) * 2) : mix(-288, -388, clamp((t - 540) / 55, 0, 1)),   // 60 ft, 300 ft at 2205, then 400
      main: t => t < 30 ? 'dd' : t < 146 ? 'ak1' : t < 215 ? 'ao' : 'dd',
      effects(A, fx) {
        fx.ball('ak1', 105, 130.2, 45, 26); smokeFrom(fx, 'ak1', 90, 131, 640, .3, 1);
        A.torps.slice(0, 4).forEach((q, i) => fx.torpedoBubbles(q, i === 1 ? .075 : .16));
        // the destroyer's charges, seen as water thrown up in her wake, then the two over BANG
        for (const t of [231, 240, 249, 262, 275, 292, 312, 338, 366, 396]) { fx.column(fx.on('dd', t - 6, -190, 0, 0), t, 62, 34); fx.chargeFar(t, fx.on('dd', t - 6, -190, -90, 0)); }
        fx.chargeNear(NEAR, fx.on('boat', NEAR, 24, -112, 16)); fx.chargeNear(NEAR + 1.7, fx.on('boat', NEAR, -66, -96, -22));
        [6.2, 8.1, 9.4, 12.6].forEach(d => { const a = fx.r() * 6.283, R0 = 1500 + 1800 * fx.r(), b = fx.on('boat', NEAR + d, Math.cos(a) * R0, 0, Math.sin(a) * R0); fx.chargeFar(NEAR + d, V3(b.x, -140 - 160 * fx.r(), b.z)); });
      },
    },
    second: {
      boat: 'BANG', clock: 2 * 3600 + 53 * 60, stars: 5.8, hold: 420, main: () => 'nit',
      sky: { cover: .44, veil: .10, seed: .61, k: 0, squalls: [[250, 30, .8, 9], [40, 22, .6, 7]], expo: 2.5, amb: [.031, .042, .058] },
    },
    third: {
      boat: 'BANG', clock: 4 * 3600 + 18 * 60, stars: 5.8, hold: 300, main: () => 'nit',
      sky: { cover: .48, veil: .12, seed: .19, k: 0, squalls: [[285, 26, .85, 10], [140, 24, .6, 7]], expo: 2.5, amb: [.031, .042, .058] },
      effects(A, fx) {
        fx.ball('nit', 20, 75.2, 150, 118); fx.ball('nit', -20, 83.2, 70, 60); for (const x of [-120, -80, -40, 0, 40, 80, 120]) fx.ball('nit', x, 83.3 + Math.abs(x) * .004, 34, 34);
        fx.burn('nit', -30, 76, 190, 1.15, .1); smokeFrom(fx, 'nit', -20, 84, 300, .35, 1.7);
        for (const t of [205, 213, 222]) fx.column(fx.on('haru', t - 6, -190, 0, 0), t, 62, 34);
        // "four of what appeared to be small lights in the water": where she passes the wreck, burning until the end
        [300, 308, 317, 325].forEach(t0 => { const p = fx.on('haru', t0, -150, 2.4, 26); for (let t = t0; t < 700; t += .8) fx.P.push({ p: p.toArray(), v: [0, 0, 0], t0: t, life: 1.7, r0: 8, r1: 8, kind: 5, seed: fx.r() }); });
      },
    },
  },
  cameras: ({ L, on, top, behind }) => ({
    convoy: (A, t, q) => L(on(A, 'ak1', -80, mix(1250, 1000, q), mix(300, 230, q), mix(1050, 850, q)), on(A, 'ak1', t, -1500, 0, -900), 34),
    big: (A, t) => L(on(A, 'boat', t, 35.6, 3.6, 0), on(A, 'dd', t, 0, 34, 0), 8),
    under: (A, t, q) => L(on(A, 'boat', t, mix(240, 268, q), mix(-64, -46, q), mix(-96, -70, q)), on(A, 'boat', t, mix(95, 135, q), mix(-46, -36, q), 0), 54),
    pass: (A, t, q) => { const s = on(A, 'boat', 0, 0, 0, 0), m = on(A, 'ak1', t, 0, 0, 0), d = on(A, 'dd', t, 0, 0, 0); return L(V3(mix(s.x, d.x, .55), mix(170, 130, q), mix(s.z, d.z, .55) + mix(900, 760, q)), top(d, m, .42).setY(10), 42); },
    hit1: (A, t, q) => L(on(A, 'ak1', 134, mix(430, 480, q), mix(28, 44, q), mix(430, 480, q)), on(A, 'ak1', t, 40, 58, 0), 42),
    tank: (A, t, q) => L(on(A, 'ao', 159, mix(330, 260, q), mix(60, 84, q), mix(720, 800, q)), on(A, 'ao', t, 0, 50, 0), 42),
    take: (A, t, q) => L(on(A, 'ak1', 200, mix(270, 380, q), mix(46, 70, q), mix(560, 640, q)), on(A, 'ak1', t, 20, 34, 0), 40),
    drops: (A, t) => L(on(A, 'boat', t, 35.6, 3.6, 0), on(A, 'dd', t, -230, 42, 0), 14.5),
    turn: (A, t, q) => { const b = on(A, 'boat', t, 0, 0, 0), d = on(A, 'dd', t, 0, 0, 0), u = d.clone().sub(b).normalize(); return L(V3(b.x - u.x * mix(420, 330, q) - u.z * 150, mix(90, 74, q), b.z - u.z * mix(420, 330, q) + u.x * 150), top(b, d, .8).setY(16), 17); },
    deep: (A, t) => { const k = smooth((t - NEAR - .5) / 12), y = A.show.depth(t); return L(on(A, 'boat', t, mix(235, 285, k), y + mix(-52, -8, k), mix(330, 300, k)), on(A, 'boat', t, mix(-10, 0, k), y + mix(62, 20, k), 0), 60); },
    astern: (A, t, q) => behind(A, t, 'nit', mix(1500, 1100, q), mix(-300, -230, q), mix(210, 150, q), 15, .9, 10),
    bow2: (A, t, q) => L(on(A, 'boat', t, mix(-105, -70, q), mix(35, 46, q), mix(-46, -38, q)), top(on(A, 'boat', t, 400, 0, 0), on(A, 'nit', t, 0, 40, 0), .4), 40),
    zig: (A, t, q) => L(on(A, 'nit', t, mix(-620, -420, q), mix(170, 130, q), mix(860, 760, q)), on(A, 'nit', t, 120, 0, -420), 44),
    stern2: (A, t, q) => behind(A, t, 'nit', mix(330, 420, q), mix(170, 130, q), mix(90, 130, q), 36, .7, 0),
    away2: (A, t, q) => L(on(A, 'nit', 250, mix(700, 560, q), mix(90, 60, q), mix(620, 520, q)), on(A, 'nit', t, 0, 24, 0), 38),
    ahead: (A, t, q) => behind(A, t, 'nit', mix(520, 330, q), mix(-190, -120, q), mix(120, 76, q), 24, .95, 24),
    bow3: (A, t, q) => L(on(A, 'boat', t, mix(-110, -70, q), mix(34, 44, q), mix(46, 40, q)), top(on(A, 'boat', t, 400, 0, 0), on(A, 'nit', t, 0, 40, 0), .4), 40),
    lookout: (A, t) => L(on(A, 'nit', t, -92, 52, -34), on(A, 'nit', t, mix(110, 60, clamp((t - 60) / 15, 0, 1)), 0, 330), 60),
    hit3: (A, t, q) => L(on(A, 'nit', 78, mix(300, 380, q), mix(44, 70, q), mix(960, 1080, q)), on(A, 'nit', t, 0, 110, 0), 46),
    upright: (A, t, q) => L(on(A, 'nit', 200, mix(-420, -300, q), mix(50, 34, q), mix(520, 430, q)), on(A, 'nit', t, -10, mix(60, 34, q), 0), 42),
    lights: (A, t, q) => L(on(A, 'nit', 200, mix(-250, -120, q), mix(90, 60, q), mix(1050, 900, q)), top(on(A, 'nit', t, 0, 0, 0), on(A, 'haru', t, 0, 0, 0), .6).setY(20), 40),
    leave: (A, t, q) => behind(A, t, 'nit', mix(-300, -360, q), mix(120, 160, q), mix(56, 100, q), 40, 0, 20),
  }),
};
