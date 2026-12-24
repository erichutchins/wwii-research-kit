// What it looked like and how it is shown: each attack's sky, fires, guns and depth charges, and the cameras.
// The keys are in visualizations/README.md; te-04/show.js uses all of them.
const SHOW = {
  seed: 19440101, time: 'TODO time',
  names: {},
  acts: {
    first: {
      boat: 'TODO', clock: 0, stars: 5.2,
      sky: { cover: .4, veil: .1, seed: .3, k: .85, squalls: [[300, 24, .9, 10]], expo: 1.9, amb: [.030, .042, .057] },
      effects(A, fx) { fx.burn('target', 0, 76, 240, .8, .15); },
    },
  },
  cameras: ({ L, on, top }) => ({
    convoy: (A, t, q) => L(on(A, 'target', -40, mix(620, 470, q), mix(150, 95, q), mix(560, 480, q)), on(A, 'target', t, -420, 25, -420), 40),
    bow: (A, t, q) => L(on(A, 'boat', t, mix(-95, -60, q), mix(33, 44, q), mix(-46, -40, q)), top(on(A, 'boat', t, 400, 0, 0), on(A, 'target', t, 0, 40, 0), .4), 46),
    hit: (A, t, q) => L(on(A, 'target', 78, mix(150, 60, q), mix(40, 62, q), mix(-640, -690, q)), on(A, 'target', t, 0, 62, 0), 46),
  }),
};
