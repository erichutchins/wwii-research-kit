// What the day looked like and how it is shown: the sky, fires and depth charges, and the cameras.
// The keys are in visualizations/README.md. Where the ships are is positions.js; the words are beats.js.
const smokeFrom = (fx, id, x, t0, t1, every, size) => { for (let t = t0; t < t1; t += every) { const p = fx.on(id, t, x + fx.G() * 40, 22 + fx.r() * 8, fx.G() * 14); fx.P.push({ p: p.toArray(), v: [fx.G() * 6, 15 + 11 * fx.r(), fx.G() * 6], t0: t, life: 12 + 9 * fx.r(), r0: 7 * size, r1: (44 + 26 * fx.r()) * size, kind: 4, seed: fx.r(), drag: .8, dens: .62 }); } };
const funnel = (fx, id, x, y, t0, t1, every, dens) => { for (let t = t0; t < t1; t += every) { const p = fx.on(id, t, x + fx.G(), y, fx.G()); fx.P.push({ p: p.toArray(), v: [fx.G() * 2, 5 + 4 * fx.r(), fx.G() * 2], t0: t, life: 8 + 6 * fx.r(), r0: 3, r1: 24 + 16 * fx.r(), kind: 4, seed: fx.r(), drag: .7, dens }); } };
const FIRST = 240, NEXT = 150;                                                   // the first charge of each pattern, seconds on its clock: four minutes after firing, and ours
const SKY = { cover: .30, veil: .05, seed: .42, squalls: [[215, 24, .8, 10]] };
const SHOW = {
  seed: 19440919, time: 'Tokyo time',
  names: { a: 'Bow target', b: 'Stern target', ao: 'Tanker', w15: 'Minesweeper No. 15', run: 'Attacking escort', p1: 'Listening escort', p2: 'Listening escort' },
  kinds: {
    // ONI 208-J (Revised), p. 189, Aden Maru and 42 more: 402 ft, 51 ft beam (records/silhouettes: aden-maru-class). What BANG took her targets for
    aden: { half: 201, wide: 25.5, heave: .7, column: 205, big: 3, merchant: true, name: 'Merchant ship', build: () => plateShip({
      L: 402, B: 51, draft: 25, breakAt: 222, house: '#7a7568', deck: [[0, 27.5], [52, 25.5], [54, 17.5], [148, 16], [148, 23], [272, 23], [274, 16], [370, 19.5], [402, 24.5]], bul: [[54, 148], [276, 368], [372, 400]],
      parts: [['box', 8, 48, 31.5, 26, 12], ['gun', 14, 31, -1, 14], ['hatch', 60, 92, 11], ['mast', 102.7, 102.5, 17, 1.7], ['box', 97, 109, 27, 16.5, 7], ['hatch', 113, 143, 11], ['box', 149, 193, 31, 23, 16], ['boat', 156, 182, 37, 19], ['stack', 194.5, 206, 68, 23, 5.6], ['box', 206.5, 217, 41, 23, 10], ['hatch', 222, 234, 9], ['box', 236, 272, 34, 23, 17], ['box', 239, 271, 41, 34, 14], ['box', 270.8, 271.2, 39.8, 36, 13, '#0a0c0d'], ['hatch', 279, 309, 11], ['box', 313, 323, 26, 16.5, 7], ['mast', 317.5, 101.5, 17, 1.7], ['hatch', 328, 362, 11], ['box', 381, 387, 26, 21, 4],
        ['rod', 102.7, 30, 3, 66, 60, 10, .5], ['rod', 102.7, 30, -3, 66, 60, -10, .5], ['rod', 102.7, 30, 3, 140, 58, 10, .5], ['rod', 102.7, 30, -3, 140, 58, -10, .5], ['rod', 317.5, 30, 3, 282, 58, 10, .5], ['rod', 317.5, 30, -3, 282, 58, -10, .5], ['rod', 317.5, 30, 3, 356, 60, 10, .5], ['rod', 317.5, 30, -3, 356, 60, -10, .5]] }) },
    bigtanker: { half: 223.5, wide: 28.5, heave: .6, column: 205, big: 3, merchant: true, name: 'Merchant ship', build: () => plateShip({
      L: 447, B: 57, draft: 28.5, deck: [[0, 25.5], [118, 25], [119, 16], [270, 16], [270, 25], [283, 25], [283, 16.5], [395, 18], [400, 24], [447, 30.5]], bul: [[405, 445]],
      parts: [['box', 38, 120, 30.5, 24.5, 24], ['box', 60, 90, 38, 30.5, 15], ['stack', 66, 76, 58, 30, 5], ['mast', 46, 40, 30, 1.4, 12], ['mast', 107.5, 40, 25, 1.6, 12], ['boat', 92, 114, 39, 21], ['hatch', 135, 250, 9], ['box', 262, 290, 33, 16.5, 24], ['box', 266, 289, 45, 33, 17], ['box', 288.8, 289.2, 43, 40.5, 15.5, '#0a0c0d'], ['mast', 268, 70, 45, 1], ['hatch', 300, 385, 9], ['mast', 195, 76, 16, 1.5], ['mast', 352, 80, 17, 1.5], ['mast', 420, 34, 25, 1.4, 6]] }) },
    // ONI 222-J, p. 117, KAIBOKAN No. 2 class, which lists No. 30: 260 ft, 31 ft beam (records/silhouettes: kaibokan2). Her draught isn't printed: 10 ft is ours
    kaibokan: { half: 130, wide: 15.5, heave: 1.4, column: 150, big: 5, name: 'Escort', build: () => plateShip({
      L: 260, B: 31, draft: 10, plan: WARSHIP_PLAN, hull: '#50575b', house: '#575e62', floor: '#33373a', deck: [[0, 9.4], [79.5, 8.9], [80, 15.4], [118.5, 15.4], [119, 8.9], [131.5, 8.9], [132, 12.7], [163, 12.7], [163.5, 15.6], [238, 15.6], [260, 17]],
      parts: [['box', 2, 11, 11, 9.4, 5, '#2b2e30'], ['mast', 6, 15.5, 9.4, .9, 4], ['box', 16, 41, 11.6, 9.3, 2, '#2b2e30'], ['gun', 57, 9.4, -1, 15], ['mast', 81.5, 40.6, 15, .8], ['box', 88, 97.5, 21.5, 15, 5], ['box', 90, 96, 25.2, 21.5, 2.6], ['box', 104, 118, 17, 15.4, 5], ['gun', 110, 15.6, 1, 5], ['stack', 134, 144, 28.4, 12, 4], ['box', 149, 157, 14.5, 12.5, 6], ['boat', 122, 142, 18, 12], ['mast', 160.4, 56.7, 15, .9], ['rod', 160.4, 48, -6, 160.4, 48, 6, .2], ['box', 161, 163, 40, 34, 2.4], ['box', 163.8, 189, 26, 15.4, 8], ['box', 171, 189, 31.5, 26, 6.6], ['box', 172.5, 183, 34.8, 31.5, 4], ['box', 188.9, 189.2, 30.4, 27.6, 6, '#0a0c0d'], ['box', 189, 197.6, 23.2, 15.4, 5], ['gun', 212, 16, 1, 17]] }) },
    chidori: { half: 134, wide: 12.1, heave: 1.4, column: 150, big: 5, name: 'Escort', build: () => plateShip({
      L: 268.5, B: 24.2, draft: 6, plan: WARSHIP_PLAN, hull: '#50575b', house: '#575e62', floor: '#33373a', deck: [[0, 6.3], [172, 6], [178.3, 11.4], [268.5, 14.6]],
      parts: [['box', 3.1, 20.3, 9.4, 6, 4, '#2b2e30'], ['box', 44.4, 50.1, 10.4, 6, 2], ['box', 60.2, 82.8, 14, 6, 5], ['box', 64, 68.1, 16.9, 14, 1.6], ['mast', 77, 35.3, 14, .7], ['gun', 97.5, 7, -1, 14], ['box', 109, 126, 12.9, 8.6, 3.2, '#3a3f42'], ['box', 114, 122, 8.6, 6, 2], ['box', 130.2, 145.3, 14.7, 6, 5], ['mast', 142, 18.4, 14.5, 1.5], ['box', 145.3, 176, 11, 6, 6], ['stack', 155, 164, 24, 10, 4], ['mast', 177.4, 55.4, 11, .7], ['box', 178.3, 185.5, 42.4, 32, .3], ['box', 183.4, 204.6, 16.9, 11, 6], ['box', 185.5, 204.6, 23.4, 16.5, 5.6], ['box', 204.4, 204.9, 22.4, 19, 5, '#0a0c0d'], ['box', 192, 197, 25.9, 23, 3], ['gun', 230, 13, 1, 13], ['boat', 150, 170, 14, 9]] }) },
    // ONI 41-42, No. 13 class: 236 ft 9 in, 25 ft beam, 6 ft 1 in draught (records/silhouettes: no13-minesweeper). The plate doesn't name No. 15
    sweeper: { half: 118.4, wide: 12.5, heave: 1.5, column: 150, big: 5, name: 'Minesweeper', build: () => plateShip({
      L: 236.75, B: 25, draft: 6.1, plan: WARSHIP_PLAN, hull: '#50575b', house: '#575e62', floor: '#33373a', deck: [[0, 5.6], [70, 5.6], [70.5, 11.7], [190, 11.5], [230, 13.2], [236.75, 14.2]],
      parts: [['mast', 15, 15.2, 5.6, .8, 5], ['box', 26, 30, 10, 5.6, 3], ['box', 37, 47, 10.6, 5.6, 4], ['gun', 50, 5.6, -1, 14], ['mast', 61, 15, 5.6, .7, 4], ['mast', 74, 31, 11.7, .8], ['box', 76, 95, 15, 11.7, 4], ['box', 110, 114, 18.2, 11.7, 4], ['mast', 116.2, 25, 11.7, .6, 4], ['box', 114, 129, 15.8, 11.7, 6], ['box', 119, 123.5, 20.6, 15.8, 1.8], ['stack', 129.8, 139, 30.4, 11.7, 3.8], ['box', 139, 168, 19.5, 11.7, 7], ['mast', 150.2, 62.6, 19, .9], ['rod', 150.2, 52, -5, 150.2, 52, 5, .2], ['box', 146.5, 167.3, 27.6, 19.5, 6], ['box', 153, 161.8, 31.6, 27.6, 4], ['box', 167.2, 167.5, 26.6, 23.4, 5.4, '#0a0c0d'], ['box', 168, 178, 20.4, 11.7, 4], ['gun', 190, 11.6, 1, 15], ['boat', 82, 102, 19, 9.5]] }) },
  },
  acts: {
    under: {
      boat: 'BANG', clock: 7 * 3600 + 55 * 60, hold: 700, sky: SKY, main: t => t < 356 ? 'e1' : 'ao',
      depth: t => mix(-47.6, -128, smooth((t - 14) / 120)),                       // 60 ft, then 140
      effects(A, fx) { funnel(fx, 'ao', -152, 60, -60, 760, .3, .5); funnel(fx, 'a0', -1, 70, -60, 200, .3, .45); funnel(fx, 'b0', -1, 70, -60, 200, .3, .45); },
    },
    fire: {
      boat: 'BANG', clock: 8 * 3600 + 15 * 60, hold: 190, sky: SKY, main: t => t < 80 ? 'a' : t < 210 ? 'b' : 'cd',
      depth: t => t < 84 ? -53 : t < 262 ? mix(-53, -388, smooth((t - 84) / 200) * 1.028) : mix(-388, -438, smooth((t - 262) / 60)),   // 65 ft, 400, 450
      effects(A, fx) {
        const [h, h2] = A.ships[0].hits.map(q => q[0]), [g, g2] = A.ships[1].hits.map(q => q[0]);
        for (const id of ['ao', 'm1', 'm4']) funnel(fx, id, id === 'ao' ? -152 : -90, 60, -80, 240, .5, .4); funnel(fx, 'a', -1, 70, -80, h, .15, .7); funnel(fx, 'b', -1, 70, -80, g, .15, .7);
        fx.ball('a', -78, h + .2, 50, 46); fx.ball('a', 78, h2 + .2, 50, 46); smokeFrom(fx, 'a', -60, h + 5, 330, .4, 1.2);
        fx.ball('b', -62, g + .2, 60, 60); fx.ball('b', 62, g2 + .2, 60, 60); fx.burn('b', 10, g2, g2 + 60, .7, .15); smokeFrom(fx, 'b', 0, g + 5, g + 90, .3, 1.5);
        A.torps.forEach((q, i) => fx.torpedoBubbles(q, i ? .16 : .08));
        for (const [t, x, y, z] of [[FIRST, 60, 172, 40], [FIRST + 2.3, -70, 190, -30], [FIRST + 4.9, 10, 165, -70]]) { fx.chargeNear(t, fx.on('boat', t, x, A.show.depth(t) + y, z)); }
        for (const d of [14, 16, 19, 33, 35, 38]) { const a = fx.r() * 6.283; fx.chargeFar(FIRST + d, fx.on('boat', FIRST + d, Math.cos(a) * 900, -230, Math.sin(a) * 900)); }
      },
    },
    hunt: {
      boat: 'BANG', clock: 10 * 3600, hold: 1e6, sky: { ...SKY, seed: .58 }, main: () => 'run', depth: () => -438,
      effects(A, fx) {
        [[0, 74, 160, 46], [1.7, -84, 178, -52], [3.6, 12, 150, 84], [5.2, 96, 186, -60], [7.3, -30, 156, 20], [9.4, -110, 170, 66]].forEach(([d, x, y, z]) => { fx.chargeNear(NEXT + d, fx.on('boat', NEXT + d, x, -438 + y, z)); });
        for (const d of [215, 217, 219.6]) fx.chargeFar(NEXT + d, fx.on('boat', NEXT + d, 700 * fx.G(), -270, 900 + 200 * fx.r()));
      },
    },
    end: {
      boat: 'BANG', clock: 16 * 3600 + 30 * 60, sky: { cover: .36, veil: .10, seed: .77, squalls: [[190, 30, .6, 8]] }, main: () => 'cd',
      depth: t => mix(-150, -47.6, smooth((t + 62) / 60)),
    },
  },
  cameras: ({ L, on, top }) => ({
    convoy: (A, t, q) => L(on(A, 'ao', -40, mix(1500, 1350, q), mix(210, 170, q), mix(1150, 1000, q)), on(A, 'ao', t, -700, 0, -1500), 38),
    scope: (A, t) => L(on(A, 'boat', t, 35.6, 3.6, 0), on(A, 'e1', t, 0, 26, 0), 9),
    down: (A, t, q) => L(on(A, 'boat', t, mix(270, 300, q), mix(-40, -96, q), mix(150, 190, q)), on(A, 'boat', t, 10, A.show.depth(t) - 4, 0), 56),
    pass1: (A, t, q) => L(on(A, 'boat', 330, mix(-250, -225, q), mix(-172, -166, q), mix(170, 150, q)), on(A, 'boat', 330, 30, mix(-52, -48, q), 0), 70),
    pass2: (A, t, q) => L(on(A, 'boat', 700, mix(300, 275, q), mix(-176, -166, q), mix(-190, -170, q)), on(A, 'boat', 700, 0, mix(-50, -44, q), 0), 74),
    inside: (A, t, q) => L(on(A, 'boat', t, mix(-620, -520, q), mix(150, 120, q), mix(-60, -30, q)), top(on(A, 'boat', t, 0, 0, 0), on(A, 'a', t, 0, 30, 0), .5), 27),
    scope2: (A, t) => L(on(A, 'boat', t, 35.6, 3.6, 0), on(A, 'a', t, 0, 34, 0), 9),
    bows: (A, t, q) => L(on(A, 'boat', t, mix(235, 262, q), mix(-62, -44, q), mix(92, 66, q)), on(A, 'boat', t, mix(95, 135, q), mix(-50, -40, q), 0), 54),
    scope3: (A, t, q) => { const p = on(A, 'boat', t, 35.6, 3.6, 0), a = brg([p.x, p.z], [on(A, 'a', t, 0, 0, 0).x, on(A, 'a', t, 0, 0, 0).z]), e = on(A, 'cd', t, 0, 0, 0), c = brg([p.x, p.z], [e.x, e.z]), u = dir(mix(a, c, smooth(q / .42))); return L(p, V3(p.x + u[0] * 5000, 24, p.z + u[1] * 5000), mix(12, 7, smooth((q - .3) / .3))); },
    stern: (A, t, q) => L(on(A, 'boat', t, mix(-232, -256, q), mix(-66, -50, q), mix(84, 62, q)), on(A, 'boat', t, mix(-95, -130, q), mix(-50, -40, q), 0), 54),
    hit1: (A, t, q) => L(on(A, 'a', 66, mix(260, 200, q), mix(38, 58, q), mix(620, 660, q)), on(A, 'a', t, 0, 62, 0), 48),
    hit2: (A, t, q) => L(on(A, 'b', 116, mix(330, 270, q), mix(38, 70, q), mix(-600, -650, q)), on(A, 'b', t, 0, 56, 0), 48),
    close: (A, t, q) => L(on(A, 'b', 140, mix(620, 520, q), mix(150, 120, q), mix(-820, -760, q)), on(A, 'b', 140, 0, mix(20, 6, q), 0), 44),
    dive: (A, t, q) => L(on(A, 'boat', t, mix(280, 310, q), A.show.depth(t) + mix(40, 26, q), mix(150, 200, q)), on(A, 'boat', t, 10, A.show.depth(t) - 4, 0), 56),
    deep1: (A, t) => { const y = A.show.depth(t), k = smooth((t - FIRST - .5) / 8); return L(on(A, 'boat', t, mix(250, 280, k), y + mix(6, 20, k), mix(370, 350, k)), on(A, 'boat', t, 0, y + mix(84, 60, k), 0), 62); },
    run: (A, t, q) => L(on(A, 'run', t, mix(-430, -330, q), mix(76, 60, q), mix(150, 120, q)), on(A, 'run', t, 700, 0, -40), 46),
    drop: (A, t, q) => L(on(A, 'boat', t, mix(-330, -300, q), -438 + mix(70, 46, q), mix(190, 160, q)), on(A, 'boat', t, 20, -430, 0), 56),
    deep2: (A, t) => { const k = smooth((t - NEXT - 1) / 11); return L(on(A, 'boat', t, mix(270, 310, k), -438 + mix(4, -14, k), mix(400, 380, k)), on(A, 'boat', t, 0, -438 + mix(88, 74, k), 0), 62); },
    below: (A, t, q) => L(on(A, 'boat', t, mix(150, 185, q), -438 + mix(-62, -50, q), mix(150, 175, q)), on(A, 'boat', t, 10, -438 + mix(40, 34, q), 0), 64),
    pair: (A, t, q) => L(on(A, 'cd', t, mix(760, 700, q), mix(80, 66, q), mix(620, 580, q)), top(on(A, 'cd', t, 0, 14, 0), on(A, 'w15', t, 0, 14, 0), .34), 50),
    rise: (A, t, q) => L(on(A, 'boat', t, mix(270, 300, q), A.show.depth(t) + mix(24, 14, q), mix(140, 170, q)), on(A, 'boat', t, 20, A.show.depth(t) + 14, 0), 54),
    look: (A, t, q) => { const p = on(A, 'boat', t, 35.6, 3.6, 0), u = dir(mix(20, 340, smooth(q * .92 + .04))); return L(p, V3(p.x + u[0] * 5000, 90, p.z + u[1] * 5000), 22); },
    last: (A, t, q) => L(on(A, 'boat', t, mix(-22, -170, q), mix(8, 46, q), mix(16, 60, q)), on(A, 'boat', t, mix(37, 60, q), 2, 0), 46),
  }),
};
