// What it looked like and how it is shown: the sky, the hits and the depth charges, and the cameras.
// The keys are in visualizations/README.md. Where the ships are is positions.js; the words are beats.js.
const pattern = (A, fx, id, t0, n, h) => { for (let i = 0; i < n; i++) { const t = t0 + i * 1.05 + fx.r() * .3, s = [0, 1, -1][i % 3]; const p = fx.on(id, t - 3.2, -150, 0, s * 95 + fx.G() * 16); fx.column(p, t, h * (.85 + .3 * fx.r()), 58); } };
const SHOW = {
  seed: 19450217, time: 'the escorts’ time, zone A', waves: 40,
  names: { rl: 'REGENT LION', ms: 'MICHAEL J. STONE', rob: 'F. M. ROBINSON', kea: 'KEARNY', sol: 'SOLAR', knx: 'KNOXVILLE', fow: 'FOWLER', tug: 'ROLLICKER' },
  key: '<p>Merchant ships are drawn three times life size,<br>escorts and the tug five times.</p>',
  kinds: {
    liberty: { half: 219, wide: 28.5, heave: .6, column: 200, big: 3, merchant: true, name: '', build: () => buildLiberty() },
    tank: { half: 223.5, wide: 28.5, heave: .6, column: 200, big: 3, merchant: true, name: '', build: () => tanker(GREY) },
    lion: { half: 223.5, wide: 28.5, heave: .5, column: 200, big: 3, merchant: true, name: 'Tanker', build: () => tanker(GREY) },
    de: { half: 153, wide: 18.4, heave: 1, big: 5, tag: 100, name: 'Escort', build: () => buildBuckley() },
    dd: { half: 174, wide: 18, heave: 1, big: 5, name: 'Destroyer', build: () => buildBenson() },
    tug: { half: 100, wide: 19, heave: .9, big: 3, tag: 88, name: 'Tug', build: () => buildTug() },
    strait: { half: 1, wide: 1, heave: 0, big: 1, land: true, name: 'The shores of the Strait', build: () => buildGround(STRAIT, 36.0, -5.6, ROCK) },
    rock: { half: 1, wide: 1, heave: 0, big: 1, land: true, name: 'Gibraltar', build: () => buildGround(ROCK, 36.13, -5.3525) },
  },
  acts: {
    hit: {
      boat: 'Convoy', away: true, clock: 10 * 3600 + 55 * 60, hold: 1e6, main: t => t < 215 ? 'rl' : 'ms',
      sky: { cover: .34, veil: .12, seed: .47, squalls: [[285, 30, .3, 5]] },
      effects(A, fx) {
        pattern(A, fx, 'rob', 180, 9, 74);
        for (const [t, f, s] of [[290, -420, -330], [294.6, -640, -250]]) fx.column(fx.on('rob', 196, f, 0, s), t, 105, 90);
      },
    },
    search: {
      boat: 'Search', away: true, clock: 11 * 3600 + 45 * 60, hold: 1e6, main: () => 'rl',
      sky: { cover: .36, veil: .12, seed: .51, squalls: [[290, 30, .3, 5]] },
      effects(A, fx) { pattern(A, fx, 'rob', 4, 9, 74); },
    },
    tarifa: { boat: 'Stone', away: true, clock: 13 * 3600 + 10 * 60, hold: 1e6, main: () => 'ms', sky: { cover: .38, veil: .12, seed: .55, squalls: [[280, 30, .3, 5]] } },
    tanker: { boat: 'Tanker', away: true, clock: 15 * 3600 + 25 * 60, hold: 1e6, main: () => 'rl', sky: { cover: .38, veil: .14, seed: .6, squalls: [[300, 30, .3, 5]] } },
    bay: { boat: 'Stone', away: true, clock: 15 * 3600 + 45 * 60, hold: 1e6, main: () => 'ms', sky: { cover: .36, veil: .14, seed: .62, squalls: [[60, 30, .3, 5]] } },
  },
  cameras: ({ L, on, top }) => {
    const w = (a, b, y) => { const p = P(a, b); return V3(p[0], y, p[1]); };         // along and across the convoy
    return {
      strait: (A, t, q) => L(w(mix(-13500, -11500, q) + V * t, mix(-2600, -2000, q), mix(1500, 1250, q)), w(9000 + V * t, 3200, 0), 46),
      first: (A, t, q) => L(on(A, 'rl', 0, mix(-420, -390, q), mix(74, 66, q), mix(430, 410, q)), on(A, 'rl', 0, 40, 42, 0), 44),
      astern: (A, t, q) => L(on(A, 'rl', t, mix(-560, -500, q), mix(120, 90, q), mix(-300, -330, q)), on(A, 'rl', t, 60, 20, 60), 46),
      pattern: (A, t, q) => L(on(A, 'rob', 184, mix(520, 470, q), mix(105, 90, q), mix(-420, -390, q)), on(A, 'rob', 189, -120, 24, 0), 44),
      second: (A, t, q) => L(on(A, 'ms', 236, mix(-330, -305, q), mix(70, 62, q), mix(430, 410, q)), on(A, 'ms', 240, 20, 38, 0), 44),
      counter: (A, t, q) => { const c = on(A, 'rob', 196, -530, 0, -290); return L(V3(c.x - 700, mix(120, 105, q), c.z + 800), c.setY(40), 42); },
      going: (A, t, q) => L(on(A, 'ms', t, mix(520, 480, q), mix(64, 54, q), mix(330, 300, q)), on(A, 'ms', t, -30, 26, 0), 42),
      shallow: (A, t, q) => L(on(A, 'rob', 10, mix(300, 270, q), mix(86, 74, q), mix(430, 400, q)), on(A, 'rob', 12, -190, 22, 0), 46),
      dye: (A, t, q) => L(on(A, 'rob', t, mix(-520, -480, q), mix(150, 130, q), mix(250, 220, q)), on(A, 'rob', t, 60, 16, 0), 44),
      nothing: (A, t, q) => L(on(A, 'rl', t, mix(-820, -760, q), mix(150, 120, q), mix(620, 560, q)), on(A, 'rl', t, 40, 26, 0), 40),
      tarifa: (A, t, q) => L(on(A, 'ms', t, mix(-620, -560, q), mix(120, 100, q), mix(520, 480, q)), on(A, 'ms', t, 90, 34, 0), 46),
      pumps: (A, t, q) => L(on(A, 'rl', t, mix(800, 760, q), mix(290, 260, q), mix(330, 300, q)), on(A, 'rl', t, 130, 10, 0), 42),
      quarter: (A, t, q) => L(on(A, 'rl', t, mix(-330, -300, q), mix(92, 78, q), mix(260, 235, q)), on(A, 'rl', t, -80, 22, 30), 48),
      bay: (A, t, q) => L(on(A, 'ms', t, mix(-560, -470, q), mix(64, 50, q), mix(-430, -390, q)), on(A, 'ms', t, 160, mix(100, 125, q), 60), 50),
    };
  },
};
