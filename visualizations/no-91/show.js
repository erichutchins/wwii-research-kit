// What the night and the day looked like and how they are shown: each attack's sky, fires and depth charges, and the cameras.
// The keys are in visualizations/README.md. Where the ships are is positions.js; the words are beats.js.
const smokeFrom = (fx, id, x, t0, t1, every, size) => { for (let t = t0; t < t1; t += every) { const p = fx.on(id, t, x + fx.G() * 40, 22 + fx.r() * 8, fx.G() * 14); fx.P.push({ p: p.toArray(), v: [fx.G() * 6, 15 + 11 * fx.r(), fx.G() * 6], t0: t, life: 12 + 9 * fx.r(), r0: 7 * size, r1: (44 + 26 * fx.r()) * size, kind: 4, seed: fx.r(), drag: .8, dens: .62 }); } };
const funnel = (fx, id, x, y, t0, t1, every, dens) => { for (let t = t0; t < t1; t += every) { const p = fx.on(id, t, x + fx.G(), y, fx.G()); fx.P.push({ p: p.toArray(), v: [fx.G() * 2, 5 + 4 * fx.r(), fx.G() * 2], t0: t, life: 8 + 6 * fx.r(), r0: 3, r1: 24 + 16 * fx.r(), kind: 4, seed: fx.r(), drag: .7, dens }); } };
const TARP = '#6a5638', load = (a, b, y, w) => [['box', a, b, y + 3.9, y, w, TARP], ['box', a + 4, b - 6, y + 7.7, y + 3.9, w * .8, TARP], ['box', a + 12, b - 14, y + 11, y + 7.7, w * .5, TARP]];
const C2 = 240;                                                                   // 0510, the first charge over BANG, on the second clock
const D3 = 432;                                                                   // Kuri over SEAHORSE in the afternoon, seconds on the third clock: assumed
const SHOW = {
  seed: 19440704, time: 'Tokyo time',
  names: { t1: 'First target', t2: 'Second target', kuri: 'Kuri', ak: 'Freighter', m1: 'Leader', m2: 'Second ship', m3: 'Third ship' },
  kinds: {
    // ONI 222-J, p. 69, KURI-WAKATAKE class, which lists Kuri: 287 ft, 26 ft 6 in beam (records/silhouettes: wakatake)
    kuri: { half: 143.5, wide: 13.2, heave: 1.3, column: 155, big: 5, name: 'Destroyer', build: () => plateShip({
      L: 287, B: 26.5, draft: 8.3, plan: WARSHIP_PLAN, hull: '#50575b', house: '#575e62', floor: '#33373a', deck: [[0, 8.4], [227, 8.8], [236, 16.6], [287, 16.6]],
      parts: [['mast', 24, 12, 8, 1.2, 4], ['box', 39.8, 53.3, 11, 8.4, 4], ['box', 59.8, 86, 14.6, 8.4, 5], ['box', 61.8, 84.1, 17.3, 14.6, 4], ['gun', 72, 17, -1, 14], ['box', 78.7, 82.9, 21.9, 17, 1.6], ['mast', 84, 54.6, 8.4, .6], ['box', 89.1, 111.8, 14.2, 8.4, 5], ['gun', 101, 14.2, -1, 12], ['box', 105.2, 111.8, 19.5, 14, 3], ['box', 111.8, 131, 18.5, 8.4, 6], ['mast', 124.4, 23.7, 18.5, 1.6], ['stack', 131.4, 139.1, 28.8, 8.4, 3.6], ['box', 139.1, 159.5, 11.5, 8.4, 5],
        ['box', 147.2, 164.8, 18.5, 15, 3.4, '#3a3f42'], ['box', 151, 157, 15, 11.5, 2], ['stack', 167.2, 178.7, 31, 8.4, 4], ['box', 182.5, 205.6, 19.7, 8.4, 6], ['box', 190.2, 209.8, 30.1, 19.5, 6.5], ['box', 209.6, 210, 29, 25, 5.6, '#0a0c0d'], ['box', 190.2, 199.5, 33.6, 30, 4], ['mast', 188.5, 72.5, 9, .7], ['rod', 188.5, 56, -7, 188.5, 56, 7, .22], ['box', 241.8, 252, 18.6, 16.5, 4], ['gun', 247, 17.6, 1, 14], ['boat', 114, 130, 15, 10]] }) },
    // ONI 222-J, p. 73, CHIDORI class, which lists Hatsukari: 268 ft 6 in, 24 ft 2 in beam (records/silhouettes: chidori)
    chidori: { half: 134, wide: 12.1, heave: 1.4, column: 150, big: 5, name: 'Escort', build: () => plateShip({
      L: 268.5, B: 24.2, draft: 6, plan: WARSHIP_PLAN, hull: '#50575b', house: '#575e62', floor: '#33373a', deck: [[0, 6.3], [172, 6], [178.3, 11.4], [268.5, 14.6]],
      parts: [['box', 3.1, 20.3, 9.4, 6, 4, '#2b2e30'], ['box', 44.4, 50.1, 10.4, 6, 2], ['box', 60.2, 82.8, 14, 6, 5], ['box', 64, 68.1, 16.9, 14, 1.6], ['mast', 77, 35.3, 14, .7], ['gun', 97.5, 7, -1, 14], ['box', 109, 126, 12.9, 8.6, 3.2, '#3a3f42'], ['box', 114, 122, 8.6, 6, 2], ['box', 130.2, 145.3, 14.7, 6, 5], ['mast', 142, 18.4, 14.5, 1.5], ['box', 145.3, 176, 11, 6, 6], ['stack', 155, 164, 24, 10, 4], ['mast', 177.4, 55.4, 11, .7], ['box', 178.3, 185.5, 42.4, 32, .3], ['box', 183.4, 204.6, 16.9, 11, 6], ['box', 185.5, 204.6, 23.4, 16.5, 5.6], ['box', 204.4, 204.9, 22.4, 19, 5, '#0a0c0d'], ['box', 192, 197, 25.9, 23, 3], ['gun', 230, 13, 1, 13], ['boat', 150, 170, 14, 9]] }) },
    // ONI 208-J (Revised), p. 37, Amakusa Maru, 1901, 2,340 tons: 283.6 ft, 41 ft beam. The size of the ships lost, not one of them
    amakusa: { half: 141.8, wide: 20.5, heave: .9, column: 190, big: 3, merchant: true, name: 'Merchant ship', build: () => plateShip({
      L: 283.6, B: 41, draft: 20, house: '#77705f', deck: [[0, 18.4], [31.1, 18.4], [35, 13.2], [81.7, 13.2], [81.7, 23.5], [190.9, 23.5], [190.9, 13.2], [250, 13.2], [254, 18.4], [283.6, 22.8]], bul: [[35, 81], [191, 250], [258, 282]],
      parts: [['box', 6, 14, 24, 18.4, 5], ...load(38, 77, 13.2, 14), ['mast', 84, 104.2, 16.9, 1.3], ['box', 89.7, 145.5, 31, 23.5, 13], ['boat', 92, 114, 35, 17], ['boat', 118, 140, 35, 17], ['stack', 125.7, 135.2, 61.7, 29, 4.6], ['mast', 141, 46.3, 29, 1.3, 7], ['mast', 117.6, 37.4, 29, 1.1, 7], ['box', 146.2, 190.9, 32, 23.5, 13], ['box', 163, 176, 43.3, 32, 12], ['box', 175.8, 176.2, 42, 38, 11, '#0a0c0d'], ...load(194, 218, 13.2, 14), ['mast', 221.7, 106.1, 13.2, 1.3], ...load(225, 249, 13.2, 13),
        ['rod', 221.7, 24, 2, 196, 50, 9, .5], ['rod', 221.7, 24, -2, 196, 50, -9, .5], ['rod', 84, 27, 2, 48, 52, 9, .5], ['rod', 84, 27, -2, 48, 52, -9, .5]] }) },
    // ONI 208-J (Revised), p. 149, Tokiwasan Maru, 1937, 1,805 tons: 278 ft, 38 ft beam. The size of the ships lost, not one of them
    tokiwa: { half: 139, wide: 19, heave: .9, column: 190, big: 3, merchant: true, name: 'Merchant ship', build: () => plateShip({
      L: 278, B: 38, draft: 18, house: '#7b7768', deck: [[0, 15], [38.2, 15], [42, 9.7], [110.2, 9.7], [110.2, 20.5], [175.1, 20.5], [175.1, 10.4], [247, 10.4], [249.3, 19], [278, 25.5]], bul: [[42, 110], [175.5, 247], [252, 276]],
      parts: [['box', 8.6, 35, 20, 15, 8], ...load(45, 66, 9.7, 13), ['box', 67.7, 74.9, 13.3, 9.5, 5], ['mast', 72, 79.3, 13, 1.2], ...load(78, 107, 9.7, 13), ['box', 110.2, 119.6, 29.4, 20, 12], ['box', 119.6, 157, 26, 20.5, 11], ['boat', 121, 141, 31, 15], ['stack', 144.1, 154.9, 62.6, 20, 5.4], ['mast', 156, 43.6, 20, 1.2, 7], ['box', 157.8, 175.1, 37.5, 20, 12], ['box', 174.9, 175.3, 36, 32, 11, '#0a0c0d'], ...load(179, 208, 10.4, 13), ['box', 210.4, 218.3, 16.2, 10, 5], ['mast', 213.6, 81.4, 16, 1.2], ...load(221, 245, 10.4, 12),
        ['rod', 213.6, 24, 2, 184, 48, 9, .5], ['rod', 213.6, 24, -2, 184, 48, -9, .5], ['rod', 72, 22, 2, 104, 46, 9, .5], ['rod', 72, 22, -2, 104, 46, -9, .5]] }) },
    // ONI 208-J (Revised), p. 232, Nissei Maru, 1900, 2,876 tons: 331 ft, 46 ft beam. Can part 95 ft from the stern
    nissei: { half: 165.5, wide: 23, heave: .8, column: 200, big: 3, merchant: true, name: 'Merchant ship', build: () => plateShip({
      L: 331, B: 46, draft: 20.7, breakAt: 95, house: '#6f6a5e', deck: [[0, 17.4], [43, 17.4], [47, 12.2], [133.2, 12.2], [133.2, 18.2], [187.3, 18.2], [187.3, 12.2], [289, 16.6], [293, 19.9], [331, 28.5]], bul: [[47, 133], [188, 289], [297, 329]],
      parts: [['box', 20.6, 31.8, 25.4, 17, 8], ['box', 31.8, 37.8, 19.6, 17, 6], ['hatch', 52, 78, 10], ['mast', 85.3, 82, 12.2, 1.3], ...load(98, 130, 12.2, 15), ['box', 133, 157.2, 25.9, 18, 15], ['boat', 134, 156, 31, 18], ['box', 160, 187.3, 25.4, 18, 15], ['box', 171.8, 187.3, 34, 25.4, 13], ['box', 187.1, 187.5, 32.6, 29, 12, '#0a0c0d'], ['stack', 160, 168.6, 55.2, 25, 4.3], ['mast', 158.4, 36.3, 18, 1.2, 8], ...load(190, 211, 12.5, 15), ['box', 213, 219.9, 22, 12, 6], ...load(222, 254, 13, 15), ['mast', 258.2, 83.5, 12.5, 1.3], ['hatch', 262, 286, 10],
        ['rod', 258.2, 26, 2, 226, 52, 9, .5], ['rod', 258.2, 26, -2, 226, 52, -9, .5], ['rod', 85.3, 24, 2, 122, 48, 9, .5], ['rod', 85.3, 24, -2, 122, 48, -9, .5]] }) },
  },
  acts: {
    first: {
      boat: 'SEAHORSE', clock: 54 * 60, stars: 5, hold: 260,
      sky: { cover: .22, veil: .06, seed: .33, k: 1, squalls: [[120, 26, .5, 6]], expo: 1.7, amb: [.029, .041, .057] },
      depth: t => t < 184 ? -48 : mix(-48, -300, smooth((t - 184) / 380) * 1.25),
      main: t => t < 62 ? 't1' : 't2',
      effects(A, fx) {
        fx.ball('t1', -16, 36.2, 60, 46); fx.ball('t1', -100, 43.2, 60, 52); fx.burn('t1', -40, 45, 420, .75, .12); smokeFrom(fx, 't1', 0, 50, 440, .3, 1.4);
        // "the many explosions heard in both targets": when each came isn't given
        for (const [t, x] of [[62, 20], [79, -30], [97, 50], [118, 10], [139, -20], [171, 40], [206, 0], [238, 30], [281, -10]]) fx.ball('t1', x, t, 26, 34);
        fx.ball('t2', 60, 148.2, 30, 34); for (const [t, x] of [[193, 0], [209, -60], [226, 20], [247, 60], [270, -30]]) fx.ball('t2', x, t, 24, 32); fx.burn('t2', 10, 190, 460, .6, .14); smokeFrom(fx, 't2', 0, 192, 460, .35, 1.3);
        A.torps.forEach((q, i) => fx.torpedoBubbles(q, i ? .16 : .09)); funnel(fx, 'esc', 26, 25, 60, 330, .12, .8);
      },
    },
    second: {
      boat: 'BANG', clock: 5 * 3600 + 6 * 60, stars: 5.4, hold: 90, main: () => 'kuri',
      sky: { cover: .82, veil: .3, seed: .71, k: 0, squalls: [[270, 60, .7, 14], [95, 30, .5, 7]], expo: 3.5, amb: [.031, .042, .058] },
      depth: t => t < 18 ? 0 : t < 70 ? mix(0, -48, smooth((t - 18) / 46)) : mix(-48, -438, clamp((t - 70) / 219, 0, 1)),   // 350 ft, that is -338 here, as the first charge goes off
      effects(A, fx) {
        const w = [[C2, 80, 62, 40], [C2 + 3.4, -70, 78, -46], [C2 + 9, 30, -58, 70], [C2 + 14.5, -40, 90, 30]];
        for (const [t, x, y, z] of w) fx.chargeNear(t, fx.on('boat', t, x, A.show.depth(t) + y, z));
        for (const d of [1.8, 5.2, 6.6, 11.2, 12.7, 17, 19, 23.5, 27, 33, 39]) { const p = fx.on('kuri', C2 + d - 5, -160, 0, 0); fx.column(p, C2 + d, 58, 30); fx.chargeFar(C2 + d, V3(p.x + fx.G() * 700, -200 - 120 * fx.r(), p.z + fx.G() * 700)); }
      },
    },
    third: {
      boat: 'SEAHORSE', clock: 13 * 3600 + 37 * 60 + 45, hold: 200,
      sky: { cover: .4, veil: .05, seed: .52, squalls: [[190, 30, .7, 9]] },
      depth: t => t < -205 ? -63 : t < 84 ? mix(-63, -50, smooth((t + 205) / 100)) : mix(-50, -458, smooth((t - 84) / 420) * 1.12),
      main: t => t < 62 ? 'm2' : t < 270 ? 'm3' : 'kuri',
      effects(A, fx) {
        funnel(fx, 'm2', -11, 60, -400, 60, .1, .8); funnel(fx, 'm1', -11, 60, -400, 700, .22, .5);
        fx.ball('m2', -125, 45.2, 50, 50); fx.ball('m2', -75, 54.2, 60, 60); fx.ball('m2', 55, 62.2, 70, 70); fx.burn('m2', -50, 47, 190, .9, .12); smokeFrom(fx, 'm2', -20, 52, 250, .3, 1.5);
        for (const [t, x] of [[78, 40], [96, -20], [117, 60], [139, 10], [164, 50]]) fx.ball('m2', x, t, 26, 36);
        const g = A.ships.find(s => s.id === 'm3').hits; fx.ball('m3', 10, g[0][0] + .2, 60, 56); fx.ball('m3', -70, g[1][0] + .2, 60, 56); fx.burn('m3', -20, g[0][0] + 1, 640, .8, .14); smokeFrom(fx, 'm3', -20, g[0][0] + 4, 400, .3, 1.5);
        for (const [t, x] of [[158, 30], [177, -40], [201, 50], [233, 0], [262, -60], [301, 30], [344, 10]]) fx.ball('m3', x, t, 26, 36);
        A.torps.forEach((q, i) => fx.torpedoBubbles(q, i ? .16 : .08));
        for (const [t, x, z] of [[D3, 70, 40], [D3 + 2.1, -50, -36], [D3 + 5.4, 20, 60]]) fx.chargeNear(t, fx.on('boat', t, x, A.show.depth(t) - 92, z));
        for (const d of [0, 1.2, 2.8, 4.4, 6.5, 9]) fx.column(fx.on('kuri', D3 + d - 5, -160, 0, 0), D3 + d, 62, 34);
        for (const d of [3.6, 8.2, 13]) fx.chargeFar(D3 + d, fx.on('boat', D3 + d, 900 * fx.G(), -300, 1100 + 500 * fx.r()));
      },
    },
  },
  cameras: ({ L, on, top, behind }) => ({
    convoy: (A, t, q) => L(on(A, 't1', -80, mix(1350, 1100, q), mix(330, 260, q), mix(-1500, -1300, q)), on(A, 't1', t, -1300, 0, 2200), 40),
    scope1: (A, t) => L(on(A, 'boat', t, 35.6, 3.6, 0), on(A, 't1', t, 0, 34, 0), 16),
    tail: (A, t, q) => L(on(A, 'boat', t, mix(-232, -256, q), mix(-64, -48, q), mix(80, 60, q)), on(A, 'boat', t, mix(-95, -130, q), mix(-46, -36, q), 0), 54),
    hit1: (A, t, q) => L(on(A, 't1', 40, mix(260, 330, q), mix(34, 52, q), mix(520, 580, q)), on(A, 't1', t, -10, 60, 0), 46),
    hit2: (A, t, q) => L(on(A, 't2', 150, mix(-190, -260, q), mix(34, 54, q), mix(-560, -620, q)), on(A, 't2', t, 20, 56, 0), 46),
    eye: (A, t) => L(on(A, 'boat', t, 35.6, 3.6, 0), on(A, 'esc', t, 0, 20, 0), 14),
    pass: (A, t, q) => L(on(A, 'boat', 190, mix(40, 90, q), mix(46, 34, q), mix(430, 390, q)), on(A, 'boat', 188, -330, 10, 0), 56),
    after: (A, t, q) => L(on(A, 't1', 200, mix(520, 400, q), mix(90, 66, q), mix(640, 560, q)), on(A, 't1', t, -30, 30, 0), 42),
    ahead: (A, t, q) => behind(A, t, 'kuri', mix(980, 800, q), mix(-120, -100, q), mix(112, 92, q), 14, 1, -430),
    facing: (A, t, q) => L(on(A, 'kuri', t, mix(-820, -700, q), mix(112, 95, q), mix(-105, -92, q)), on(A, 'boat', t, 0, -400, 0), 13),
    bow: (A, t, q) => L(on(A, 'boat', t, mix(-560, -500, q), mix(104, 100, q), mix(-95, -84, q)), top(on(A, 'boat', t, 400, 0, 0), on(A, 'kuri', t, 0, 40, 0), .5).setY(-60), 17),
    turn: (A, t, q) => { const p = A.ships[0].at(30); return L(V3(p.x + mix(330, 260, q), mix(230, 200, q), p.z + mix(560, 520, q)), top(on(A, 'kuri', t, 0, 0, 0), V3(p.x, 0, p.z), .35), 46); },
    dive: (A, t, q) => L(on(A, 'boat', t, mix(250, 280, q), mix(-30, -44, q), mix(120, 150, q)), on(A, 'boat', t, 20, A.show.depth(t) - 6, 0), 56),
    deep2: (A, t) => { const y = A.show.depth(t), k = smooth((t - C2 - .5) / 14); return L(on(A, 'boat', t, mix(250, 290, k), y + mix(-44, -10, k), mix(320, 300, k)), on(A, 'boat', t, 0, y + mix(48, 20, k), 0), 60); },
    away: (A, t, q) => L(on(A, 'ak', t, mix(520, 440, q), mix(120, 90, q), mix(560, 480, q)), on(A, 'ak', t, -120, 20, -160), 44),
    column: (A, t, q) => L(on(A, 'm2', t, mix(620, 520, q), mix(150, 110, q), mix(620, 520, q)), on(A, 'm2', t, -300, 20, -160), 46),
    under: (A, t, q) => L(on(A, 'boat', -256, mix(240, 190, q), mix(-150, -140, q), mix(-210, -170, q)), on(A, 'boat', -256, 0, -26, 0), 66),
    scope3: (A, t) => L(on(A, 'boat', t, 35.6, 3.6, 0), on(A, 'm2', t, 0, 34, 0), 9),
    bows: (A, t, q) => L(on(A, 'boat', t, mix(235, 262, q), mix(-62, -44, q), mix(92, 66, q)), on(A, 'boat', t, mix(95, 135, q), mix(-46, -36, q), 0), 54),
    hit3: (A, t, q) => L(on(A, 'm2', 50, mix(-330, -260, q), mix(44, 66, q), mix(-520, -590, q)), on(A, 'm2', t, -10, 62, 0), 48),
    hit4: (A, t, q) => L(on(A, 'm3', 128, mix(320, 260, q), mix(44, 70, q), mix(560, 640, q)), on(A, 'm3', t, -10, 60, 0), 46),
    sink: (A, t, q) => L(on(A, 'm2', 100, mix(420, 330, q), mix(120, 90, q), mix(700, 620, q)), top(on(A, 'm2', t, 0, 10, 0), on(A, 'm3', t, 0, 10, 0), .12), 46),
    back: (A, t, q) => L(on(A, 'kuri', t, mix(330, 260, q), mix(46, 34, q), mix(120, 90, q)), on(A, 'kuri', t, 0, 24, 0), 46),
    deep3: (A, t) => { const y = A.show.depth(t), k = smooth((t - D3 - 6) / 12); return L(on(A, 'boat', t, mix(270, 300, k), y + mix(46, 30, k), mix(330, 320, k)), on(A, 'boat', t, 0, y + mix(-46, -16, k), 0), 60); },
    leave: (A, t, q) => { const p = A.ships[3].at(530), m = A.ships[2].at(530), d = V3(m.x - p.x, 0, m.z - p.z).normalize(); return L(V3(p.x - d.x * 1500 - d.z * 500, mix(120, 90, q), p.z - d.z * 1500 + d.x * 500), top(on(A, 'kuri', t, 0, 0, 0), V3(m.x, 0, m.z), .1).setY(20), 30); },
  }),
};
