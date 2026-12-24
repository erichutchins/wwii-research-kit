// What it looked like and how it is shown: the sky, the water where the aircraft came down, the flashes, and the cameras.
// The keys are in visualizations/README.md. Where everything is is positions.js; the words are beats.js.
const SHOW = {
  seed: 19450421, time: 'Tokyo time', waves: 150, barRight: true,                                // the wind had been from the north
  names: { c: 'Corzine', w1: 'Hellcat', w2: 'Hellcat', w3: 'Hellcat', f1: 'Hellcat', f2: 'Hellcat', f3: 'Hellcat', f4: 'Hellcat', raft: 'Corzine’s raft', empty: 'Raft, empty' },
  key: '<p>The raft is drawn 60 times life size,<br>aircraft eight times, BANG five times.</p>',
  kinds: {
    hellcat: { half: 16.75, wide: 21.4, heave: 0, big: 8, tag: 26, name: 'Hellcat', build: () => buildHellcat() },
    raft: { half: 2.8, wide: 1.8, heave: 0, big: 60, tag: 7, merchant: true, name: 'Raft', build: () => buildRaft() },
    nightraft: { half: 2.8, wide: 1.8, heave: 0, big: 60, tag: 7, merchant: true, name: 'Raft', build: () => dusk(buildRaft()) },
    emptyraft: { half: 2.8, wide: 1.8, heave: 0, big: 60, tag: 5, merchant: true, name: 'Raft', build: () => buildEmpty() },
    hands: { half: 150, wide: 13, heave: 0, big: 5, name: 'BANG’s men', build: () => buildHands() },
    round: { half: 150, wide: 13, heave: 0, big: 5, name: 'BANG’s men', build: () => buildRound() },
    aboard: { half: 150, wide: 13, heave: 0, big: 5, tag: 18, name: 'Corzine', build: () => buildAboard() },
    ishigaki: { half: 1, wide: 1, heave: 0, big: 1, land: true, name: 'Ishigaki', build: () => buildIshigaki() },
  },
  acts: {
    down: {
      boat: 'Raft', away: true, clock: 17 * 3600 + 25 * 60, hold: 1e6, main: t => t < 92 ? 'c' : 'w1',
      sky: { cover: .4, veil: .08, seed: .36, squalls: [[262, 40, .35, 5]] },
      effects(A, fx) {                             // where she touches, slides and stops
        for (let t = -.35; t < 3.4; t += .035) { const k = 1 - Math.max(0, t) / 3.4, s = A.ships[0].at(t); for (const z of [-1, 1]) { const p = fx.on('c', t, -3 + fx.G() * 5, .5, z * (2 + 5 * fx.r())), h = s.h + z * (38 + 30 * fx.r()), u = dir(h), v = (12 + 34 * fx.r()) * k; fx.P.push({ p: p.toArray(), v: [u[0] * v, (13 + 24 * fx.r()) * k, u[1] * v], t0: t, life: 1.6 + 1.5 * fx.r(), r0: 1.2, r1: 5 + 7 * fx.r() * k, kind: 2, seed: fx.r(), grav: 27, floor: 1, dens: .8 }); } }
        for (let i = 0; i < 46; i++) { const p = fx.on('c', 1.5 + i * .07, 8 + fx.G() * 6, .5, fx.G() * 14); fx.P.push({ p: p.toArray(), v: [fx.G() * 8, 9 + 13 * fx.r(), fx.G() * 8], t0: 1.5 + i * .05, life: 2 + 1.4 * fx.r(), r0: 1.5, r1: 7 + 5 * fx.r(), kind: 2, seed: fx.r(), grav: 22, floor: 1, dens: .7 }); }
        for (let t = 52; t < 96; t += .28) { const p = fx.on('c', t, fx.G() * 13, 0, fx.G() * 12); fx.P.push({ p: p.toArray(), v: [fx.G() * 2, 2.5 + 2.5 * fx.r(), fx.G() * 2], t0: t, life: 2 + 2 * fx.r(), r0: .7, r1: 1.6 + 1.6 * fx.r(), kind: 2, seed: fx.r(), grav: 5, floor: 1, dens: .3 }); }
      },
    },
    night: {
      boat: 'BANG', clock: 23.5 * 3600, stars: 5.1, hold: 1e6, main: () => 'raft',
      sky: { cover: .18, veil: .04, seed: .29, k: .8, squalls: [[330, 26, .4, 5]], expo: 1.95, amb: [.029, .041, .057] },
    },
    early: {
      boat: 'BANG', clock: 5 * 3600, stars: 5.8, hold: 1e6, main: () => 'raft',
      sky: { cover: .2, veil: .06, seed: .52, k: 0, squalls: [[318, 36, .45, 5]], expo: 2.6, amb: [.031, .042, .058] },
      effects(A, fx) {                             // bombs on the two islands, seen from the sea below the horizon
        const b = A.boat(0), at = (q, k) => { const d = brg([b.x, b.z], q); return go([b.x, b.z], d + fx.G() * 5, k); }, I = AT(24.34, 124.19), M = AT(24.78, 125.29);
        for (const [t, q, z] of [[2, I, 1], [2.7, I, .7], [5.6, M, .5], [9, I, 1.1], [9.5, I, .8], [13, I, .6], [16.4, M, .55], [20, I, 1], [20.4, I, 1.2], [26, M, .5], [30, I, .8], [37, I, 1], [38, I, .7], [44, M, .5], [50, I, 1]]) { const p = at(q, 56000); for (const [r, d] of [[5200, .04], [2000, .13], [420, .6]]) fx.P.push({ p: [p[0], 60, p[1]], v: [0, 0, 0], t0: t, life: 1.3, r0: r * z, r1: r * z * 1.4, kind: 5, seed: fx.r(), dens: d }); }
      },
    },
    rescue: {
      boat: 'BANG', clock: 7 * 3600 + 15 * 60, hold: 1e6, main: t => t < 1320 ? 'raft' : 'empty', from: 230,
      sky: { cover: .2, veil: .2, seed: .63, squalls: [[320, 40, .35, 5]] },
    },
  },
  cameras: ({ L, on, top }) => {
    const air = (A, id, t, x, y, z) => { const s = A.ships.find(s => s.id === id); return on(A, id, t, x, s.air(t)[0] + y, z); }, me = A => A.key === 'rescue' ? 'raft' : 'raft';
    return {
      // from the raft, at the height of his eyes: what he could see of whoever was nearest. After he is taken off, from BANG's deck
      raft: (A, t) => { if (A.key === 'rescue' && t >= A.T) return L(on(A, 'boat', t, 66, 15.5, -4), on(A, 'boat', t, 104, 11, 9), 58); const p = on(A, me(A), t, -1.2, 3.4, 0); const q = A.key === 'down' ? (t < 40 ? on(A, 'c', t, 0, Math.max(3, A.ships[0].air(t)[0]), 0) : air(A, 'w1', t, 0, 0, 0)) : A.key === 'rescue' ? on(A, 'boat', t, 40, 18, 0) : V3(p.x + dir(265)[0] * 1000, 260, p.z + dir(265)[1] * 1000), d = q.clone().sub(p).setY(0).normalize(); return L(V3(p.x - d.x * 9, A.key === 'down' && t < 22 ? 12 : 6.4, p.z - d.z * 9), q.setY(A.key === 'down' && t >= 40 ? q.y * .55 : Math.max(q.y, 8)), A.key === 'rescue' ? 34 : 58); },
      island: (A, t, q) => L(air(A, 'c', t, mix(190, 165, q), mix(46, 38, q), mix(140, 118, q)), air(A, 'c', t, -260, 34, -40), 42),
      glide: (A, t, q) => L(air(A, 'c', t, mix(-96, -80, q), mix(30, 24, q), mix(74, 62, q)), air(A, 'c', t, 60, -6, 0), 48),
      touch: (A, t, q) => { const e = on(A, 'c', 3, 0, 0, 0); return L(on(A, 'c', 6, mix(120, 104, q), mix(17, 14, q), 128), top(on(A, 'c', t, 0, 7, 0), e.setY(5), .35), mix(17, 40, smooth(q / .62))); },
      leaving: (A, t, q) => L(on(A, 'raft', t, mix(17, 14, q), mix(8, 7, q), mix(-19, -15, q)), top(on(A, 'raft', t, 0, 2, 0), on(A, 'c', 30, 0, 2, 0), .26), 58),
      circle: (A, t) => { const a = air(A, 'w1', t, 0, 0, 0), k = Math.hypot(a.x, a.z), u = [a.x / k, a.z / k]; return L(V3(-u[0] * 15 + u[1] * 3.4, 5.6, -u[1] * 15 - u[0] * 3.4), V3(u[0] * 1000, 70, u[1] * 1000), 40); },
      above: (A, t, q) => { const k = mix(0, 1, q); return L(air(A, 'w2', t, mix(-20, -8, k), 31, 70), air(A, 'w2', t, 4, 9, 0), 48); },
      away: (A, t) => { const a = air(A, 'w3', t, 0, 0, 0), k = Math.hypot(a.x, a.z), u = [a.x / k, a.z / k]; return L(V3(-u[0] * 15 + u[1] * 3.5, 5.6, -u[1] * 15 - u[0] * 3.5), V3(u[0] * 1000, 60, u[1] * 1000), 36); },
      alone: (A, t, q) => L(on(A, 'raft', t, mix(20, 27, q), mix(6.6, 8.6, q), mix(8, 13, q)), on(A, 'raft', t, -8, mix(4, 6, q), -4), 54),
      under: (A, t, q) => { const u = dir(mix(236, 258, q)); return L(V3(-u[0] * 62, 9, -u[1] * 62), V3(u[0] * 800, mix(150, 260, q), u[1] * 800), 62); },
      looking: (A, t, q) => L(on(A, 'boat', t, mix(250, 215, q), mix(26, 20, q), mix(120, 100, q)), on(A, 'boat', t, 10, 16, 0), 44),
      bridge: (A, t, q) => { const p = on(A, 'boat', t, -60, 44, 26), h = A.boat(t).h, u = dir(mix(h - 24, h + 6, q)); return L(p, V3(p.x + u[0] * 2000, 90, p.z + u[1] * 2000), 60); },
      speed: (A, t, q) => L(on(A, 'boat', t, mix(330, 290, q), mix(30, 24, q), mix(120, 104, q)), on(A, 'boat', t, 0, mix(60, 84, q), -40), 50),
      escort: (A, t, q) => { const p = air(A, 'f3', t, -70, 26, 36); return L(p, p.clone().add(top(air(A, 'f3', t, 14, 0, -4).sub(p).normalize(), on(A, 'boat', t, 0, 0, 0).sub(p).normalize(), .42)), 58); },
      coming: (A, t, q) => { const b = on(A, 'boat', t, 0, 14, 0), d = b.clone().setY(0).normalize(); return L(V3(-d.x * 22 + d.z * 4, 6.8, -d.z * 22 - d.x * 4), V3(d.x * 1000 + d.z * 60, -66, d.z * 1000 - d.x * 60), 36); },
      close: (A, t, q) => L(on(A, 'boat', A.T, mix(150, 136, q), mix(17, 15, q), mix(74, 62, q)), on(A, 'boat', A.T, 74, 8, 8), 44),
      aboard: (A, t, q) => L(on(A, 'boat', t, mix(108, 103, q), mix(16, 15.2, q), mix(25, 22, q)), on(A, 'boat', t, 81.5, 10.6, 4.4), 38),
      last: (A, t, q) => L(V3(mix(150, 162, q), mix(13, 17, q), mix(96, 104, q)), on(A, 'boat', t, 0, 16, 0), 48),
    };
  },
};
