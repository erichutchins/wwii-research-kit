// The convoy's ships and the torpedoes, built from measured plates. Frame: feet; x forward from amidships, y up from the
// water, z to starboard. The boats are the records' own model, models/ss-balao.glb.
//   Freighter: ONI 208-J Supplement 3, p. 10, Type K ore carrier (profile and plan, 403 ft on its scale bar, 59 ft beam)
//   Escort: ONI 222-J, p. 111, KAIBOKAN No. 1 class (220 ft, 28 ft beam)
//   Destroyer: ONI 222-J, p. 51, KAMIKAZE class (336 ft 6 in, 30 ft beam)
//   Coaster: ONI 208-J (Revised), p. 270, AMAKASU MARU No. 1 and 43 more (290 ft on its scale bar, 40 ft beam)
//   Small tanker: ONI 208-J Supplement 3, p. 13, Type TM (Modified) (315 ft on its scale bar, 50 ft beam)
// The last three are carried out from the profiles measured in records/silhouettes/silhouettes.yml by plateShip, below.
// Below the water, and every breadth above the deck that the plans don't show, is assumed.
function Mesher() {
  const P = [], N = [], C = [], c = new THREE.Color(); let col = [.2, .2, .2];
  const tri = (a, b, d) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(q => q / l); for (const p of [a, b, d]) { P.push(...p); N.push(...n); C.push(...col); } };
  const quad = (a, b, d, e) => { tri(a, b, d); tri(a, d, e); };
  const m = {
    paint(h) { c.set(h).convertSRGBToLinear(); col = [c.r, c.g, c.b]; return m; }, tri, quad,
    box(x0, x1, y0, y1, z0, z1) { return m.prism([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1); },
    // an outline seen from above, carried up; y may be a number or a function of x
    prism(o, y0, y1) { const f = typeof y0 === 'function' ? y0 : () => y0, g = typeof y1 === 'function' ? y1 : () => y1; let s = 0; o.forEach((p, i) => { const q = o[(i + 1) % o.length]; s += p[0] * q[1] - q[0] * p[1]; }); if (s < 0) o = o.slice().reverse(); const n = o.length; for (let i = 0; i < n; i++) { const a = o[i], b = o[(i + 1) % n]; quad([a[0], f(a[0]), a[1]], [a[0], g(a[0]), a[1]], [b[0], g(b[0]), b[1]], [b[0], f(b[0]), b[1]]); } for (let i = 1; i < n - 1; i++) { tri([o[0][0], g(o[0][0]), o[0][1]], [o[i + 1][0], g(o[i + 1][0]), o[i + 1][1]], [o[i][0], g(o[i][0]), o[i][1]]); } return m; },
    rod(a, b, r, r2 = r, k = 8) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), w = d.map(q => q / l), s = Math.abs(w[1]) < .9 ? [0, 1, 0] : [1, 0, 0]; let u = [w[1] * s[2] - w[2] * s[1], w[2] * s[0] - w[0] * s[2], w[0] * s[1] - w[1] * s[0]]; const ul = Math.hypot(...u); u = u.map(q => q / ul); const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]]; const at = (p, R, i) => { const t = i / k * 2 * Math.PI, c = Math.cos(t) * R, n = Math.sin(t) * R; return [p[0] + u[0] * c + v[0] * n, p[1] + u[1] * c + v[1] * n, p[2] + u[2] * c + v[2] * n]; }; for (let i = 0; i < k; i++) { quad(at(a, r, i), at(a, r, i + 1), at(b, r2, i + 1), at(b, r2, i)); tri(b, at(b, r2, i), at(b, r2, i + 1)); tri(a, at(a, r, i + 1), at(a, r, i)); } return m; },
    // sections from stern to bow: [[x, [[z, y], ...from the keel to the deck edge]], ...]
    loft(S, colourAt, capA, capB) { for (const side of [1, -1]) for (let i = 0; i < S.length - 1; i++) { const [xa, A] = S[i], [xb, B] = S[i + 1]; for (let j = 0; j < A.length - 1; j++) { const p = [xa, A[j][1], A[j][0] * side], q = [xb, B[j][1], B[j][0] * side], r = [xb, B[j + 1][1], B[j + 1][0] * side], s = [xa, A[j + 1][1], A[j + 1][0] * side]; m.paint(colourAt((p[1] + s[1]) / 2)); side > 0 ? quad(p, q, r, s) : quad(p, s, r, q); } }
      for (const [on, i, dirn] of [[capA, 0, 1], [capB, S.length - 1, -1]]) if (on) { const [x, A] = S[i]; m.paint(on === true ? colourAt(4) : on); for (let j = 0; j < A.length - 1; j++) { const a = [x, A[j][1], A[j][0]], b = [x, A[j + 1][1], A[j + 1][0]], a2 = [x, A[j][1], -A[j][0]], b2 = [x, A[j + 1][1], -A[j + 1][0]]; dirn > 0 ? quad(a, b, b2, a2) : quad(a, a2, b2, b); } } return m; },
    geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; },
  };
  return m;
}
const lerpT = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) return mix(T[i - 1][1], T[i][1], (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T[T.length - 1][1]; };
const SHIPMAT = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: .05, side: THREE.DoubleSide });

function hullSections(L, beam, deck, draft, a, b, step) {          // a..b along the plate, measured from the stern
  const S = []; const N = Math.max(2, Math.round((b - a) / step));
  for (let i = 0; i <= N; i++) { const x = mix(a, b, i / N), w = beam(x), d = deck(x), end = Math.min(1, Math.min(x / (L * .24), (L - x) / (L * .20))), full = smooth(end), k = (z, y) => [Math.max(.05, z), y];
    const rake = x > L - 14 ? (x - L + 14) / 14 : 0, keel = -draft * (1 - rake * .9) * (x < 16 ? mix(.25, 1, x / 16) : 1);
    S.push([x - L / 2, [[.05, keel], k(w * mix(.05, .74, full), keel * .995), k(w * mix(.16, .93, full), keel * .86), k(w * mix(.34, 1, full), keel * .6), k(w * mix(.62, 1, full), keel * .22), k(w * mix(.80, 1, full), 1), k(w * mix(.9, 1, full), d * .5), k(w, d)]]); }
  return S;
}

const MARU = { L: 403, half: 29.5 };
function buildMaru() {
  const L = 403, X = x => x - L / 2;
  const beam = x => lerpT([[0, 5], [3, 10], [21, 21], [42, 26.5], [61, 29.5], [310, 29.5], [333, 27.5], [357, 23], [385, 10.5], [396, 4.5], [403, .4]], x);
  const deck = x => x < 28 ? 25 : x < 119 ? lerpT([[28, 23], [104, 18.4], [119, 18.4]], x) : x < 155 ? 18.6 : x < 253 ? 18.6 : x < 345 ? lerpT([[253, 18.6], [342, 22.7]], x) : lerpT([[345, 28.6], [375, 29], [393, 30.4], [403, 32.4]], x);
  const paintAt = y => y < 0 ? '#4d2a23' : y < 3 ? '#26292b' : '#5b6063';
  const half = (a, b, capA, capB, tops) => { const m = Mesher(); const cuts = [a, ...[28, 119, 155, 253, 345].filter(q => q > a + 1 && q < b - 1).flatMap(q => [q - .01, q + .01]), b]; let S = []; for (let i = 0; i < cuts.length - 1; i += 1) if (cuts[i + 1] - cuts[i] > .1) S = S.concat(hullSections(L, beam, deck, 24.5, cuts[i], cuts[i + 1], 9)); m.loft(S, paintAt, capA, capB);
    m.paint('#3b3833'); for (let i = 0; i < S.length - 1; i++) { const [xa, A] = S[i], [xb, B] = S[i + 1], p = A[A.length - 1], q = B[B.length - 1]; m.quad([xa, p[1], -p[0]], [xb, q[1], -q[0]], [xb, q[1], q[0]], [xa, p[1], p[0]]); }
    tops(m); return m.geo(); };
  const rows = (m, x0, x1, y, z, n) => { m.paint('#0a0c0d'); for (let i = 0; i < n; i++) { const x = mix(x0, x1, (i + .5) / n); for (const s of [1, -1]) m.box(X(x - .55), X(x + .55), y - .55, y + .55, s * z - .08, s * z + .08); } };
  const hatch = (m, x0, x1) => { const y = Math.min(deck(x0), deck(x1)); m.paint('#5a5f61').box(X(x0), X(x1), y - 1, y + 4.6, -12.2, 12.2); m.paint('#46453d').box(X(x0 + .6), X(x1 - .6), y + 4.5, y + 5.3, -12.7, 12.7); };
  const bul = (m, x0, x1) => { m.paint('#5b6063'); for (let x = x0; x < x1 - .1; x += 9) { const e = Math.min(x1, x + 9); for (const s of [1, -1]) m.quad([X(x), deck(x), s * beam(x)], [X(e), deck(e), s * beam(e)], [X(e), deck(e) + 3.4, s * beam(e)], [X(x), deck(x) + 3.4, s * beam(x)]); } };
  const gun = (m, x, y, f) => { m.paint('#33373a').rod([X(x), y, 0], [X(x), y + 3, 0], 2, 1.3, 10); m.box(X(x) - 2, X(x) + 2, y + 2.6, y + 5.6, -1.6, 1.6); m.rod([X(x), y + 4.6, 0], [X(x) + 15 * f, y + 5.8, 0], .42, .3); };
  const boom = (m, x, y, x2, y2, z) => m.paint('#4c5052').rod([X(x), y, z * .4], [X(x2), y2, z], .55, .35, 6);
  const mast = (m, x, y, top, r) => m.paint('#4c5052').rod([X(x), y, 0], [X(x), y + (top - y) * .62, 0], r, r * .8, 10).rod([X(x), y + (top - y) * .6, 0], [X(x), top, 0], r * .5, r * .22, 6);
  const post = (m, x, y, top) => { for (const z of [-11, 11]) m.paint('#4c5052').rod([X(x), y, z], [X(x), top, z], 1.25, 1, 10).rod([X(x) - 1.6, top, z], [X(x) + 1.6, top, z], .9, .9, 6); };
  const S = 201.5;                                                              // where a ship that breaks, breaks
  const aft = half(0, S, false, '#0b0b0b', m => {
    m.paint('#666b6d').prism([[X(3.6), -8], [X(3.6), 8], [X(25.4), 12], [X(25.4), -12]], 25, 33.8); m.paint('#3b3833').box(X(2), X(27), 33.8, 34.3, -13, 13); gun(m, 12, 34.3, -1);
    m.paint('#666b6d').box(X(43), X(53), 23, 29.6, -9, 9); mast(m, 49.3, 24, 91.2, 1.3); hatch(m, 61, 105); hatch(m, 113, 149); bul(m, 28, 119); bul(m, 119, 155);
    for (const z of [-14, 14]) { boom(m, 50, 29, 98, 40, z); boom(m, 156, 27, 108, 36, z); } post(m, 156.8, 20, 63.3);
    m.paint('#5b6063').prism([[X(155), -29.4], [X(155), 29.4], [X(S), 29.4], [X(S), -29.4]], 18, 25.2); m.paint('#6a6f71').box(X(157), X(S), 25, 33, -20, 20); m.paint('#3b3833').box(X(156), X(S), 33, 33.5, -24, 24); rows(m, 158, 200, 29.5, 20.05, 8); rows(m, 158, 200, 21.8, 29.45, 9);
    m.paint('#6a6f71').box(X(170), X(S), 33.4, 37.3, -9, 9); m.paint('#26292b').box(X(174), X(192), 37.2, 39, -5, 5);
    for (const s of [1, -1]) { m.paint('#8d9088'); for (let i = 0; i < 8; i++) { const a = X(165 + i * 3), b = X(168 + i * 3), wa = 3.3 * Math.sin(Math.PI * (i + .15) / 8.3), wb = 3.3 * Math.sin(Math.PI * Math.min(i + 1.15, 8.15) / 8.3); m.quad([a, 40.4, s * 22 - wa], [b, 40.4, s * 22 - wb], [b, 40.4, s * 22 + wb], [a, 40.4, s * 22 + wa]); for (const q of [1, -1]) m.quad([a, 40.4, s * 22 + q * wa], [b, 40.4, s * 22 + q * wb], [b, 36.6, s * 22 + q * wb * .25], [a, 36.6, s * 22 + q * wa * .25]); } m.paint('#4c5052').rod([X(167), 33.4, s * 19.5], [X(167), 43.6, s * 22.6], .4).rod([X(186), 33.4, s * 19.5], [X(186), 43.6, s * 22.6], .4); }
    for (const [x, z] of [[163, 9], [163, -9], [195, 14], [195, -14]]) m.paint('#5b6063').rod([X(x), 33, z], [X(x), 41, z], 1.1, 1.1).rod([X(x), 41, z], [X(x) + 2.4, 42.4, z], 1.5, 2.1);
  });
  const fore = half(S, 403, '#0b0b0b', false, m => {
    m.paint('#5b6063').prism([[X(S), -29.4], [X(S), 29.4], [X(253), 29.4], [X(253), -29.4]], 18, 25.2); m.paint('#6a6f71').box(X(S), X(212), 25, 33, -20, 20); m.paint('#3b3833').box(X(S), X(213), 33, 33.5, -24, 24); m.paint('#26282a').rod([X(206.5), 33, 0], [X(206.5), 66.5, 0], 5.9, 5.6, 22); m.paint('#33373a').rod([X(206.5), 63.6, 0], [X(206.5), 65, 0], 6.1, 6.1, 22);
    m.paint('#6a6f71').box(X(213), X(240), 25, 33.5, -22, 22).box(X(216), X(240), 33.5, 41, -18, 18).box(X(219), X(239.5), 41, 48, -13, 13); m.paint('#3b3833').box(X(214), X(241), 41, 41.5, -28.5, 28.5).box(X(218), X(240.5), 48, 48.5, -14.5, 14.5); m.paint('#6a6f71').box(X(240.3), X(241), 41.5, 45, -28.5, 28.5);
    m.paint('#090b0c').box(X(239.4), X(239.65), 43.4, 46, -12, 12); rows(m, 217, 238, 45, 13.05, 6); rows(m, 215, 239, 37.4, 18.05, 6); rows(m, 215, 239, 29.5, 22.05, 6); rows(m, 205, 250, 21.8, 29.45, 9);
    post(m, 245, 24, 64.1); hatch(m, 253.5, 299); hatch(m, 305, 341); bul(m, 253, 345); for (const z of [-14, 14]) { boom(m, 246, 28, 294, 38, z); boom(m, 349, 32, 304, 40, z); }
    mast(m, 349.7, 28, 96.7, 1.4); m.paint('#4c5052').rod([X(359), 28, 0], [X(359), 36, 0], 3, 4, 12).rod([X(359), 36, 0], [X(359), 36.8, 0], 8.3, 8.3, 18); gun(m, 359, 36.8, 1); m.paint('#33373a').box(X(376), X(381), 29, 32.4, -4, 4); bul(m, 372, 402);
    for (const s of [1, -1]) m.paint('#1d1f21').box(X(383), X(387), 18, 22, s * (beam(385) + .2) - .4, s * (beam(385) + .2) + .4);
  });
  return [aft, fore];
}

const ESC = { L: 220, half: 14 };
function buildEscort() {
  const L = 220, X = x => x - L / 2, m = Mesher(), beam = x => lerpT([[0, 7.6], [30, 10.6], [70, 13.4], [95, 14], [130, 13.8], [160, 11.6], [190, 6.6], [210, 2.4], [220, .3]], x), deck = x => x < 145.5 ? 8.1 : lerpT([[145.5, 8.4], [148.8, 13.8], [220, 15.4]], x);
  let S = []; for (const [a, b] of [[0, 145], [145.2, 149], [149.2, 220]]) S = S.concat(hullSections(L, beam, deck, 11, a, b, 6)); m.loft(S, y => y < 0 ? '#43261f' : y < 1.5 ? '#1f2224' : '#555b5f', true, false);
  m.paint('#34383a'); for (let i = 0; i < S.length - 1; i++) { const [xa, A] = S[i], [xb, B] = S[i + 1], p = A[A.length - 1], q = B[B.length - 1]; m.quad([xa, p[1], -p[0]], [xb, q[1], -q[0]], [xb, q[1], q[0]], [xa, p[1], p[0]]); }
  const g = '#5c6266'; m.paint('#2b2e30').box(X(.5), X(13.8), 8, 10.8, -1.6, 1.6); for (let i = 0; i < 6; i++) for (const s of [1, -1]) m.rod([X(18 + i * 4), 8, s * 5.6], [X(18 + i * 4), 10.6, s * 6.4], .8, .8, 8);
  m.paint(g).rod([X(61), 8, 0], [X(61), 9, 0], 7.6, 7.6, 20).rod([X(58), 9, 0], [X(58), 12.4, 0], 1.6, 1.4, 10).box(X(56), X(61.3), 12.2, 15.5, -1.8, 1.8).rod([X(56.5), 14, 0], [X(43.3), 14, 0], .42, .3);
  m.box(X(71.6), X(87), 8, 11, -7, 7).box(X(77.5), X(87), 11, 14.6, -6, 6).box(X(86.7), X(105), 8, 15.8, -7.4, 7.4); m.paint('#3b4043').prism([[X(87.9), -2], [X(89.2), -3.2], [X(94.6), -3.2], [X(95.9), -2], [X(95.9), 2], [X(94.6), 3.2], [X(89.2), 3.2], [X(87.9), 2]], 15, 25.8);
  for (const s of [1, -1]) m.paint('#2b2e30').rod([X(97), 15.8, s * 5], [X(97), 17.4, s * 5], .7).rod([X(97), 17.4, s * 5], [X(102), 19.2, s * 5.8], .28, .18);
  m.paint(g).box(X(104), X(131.6), 8, 10.6, -6.4, 6.4).rod([X(112.7), 10, 0], [X(112.7), 17, 0], 2, 1.8, 10).rod([X(112.7), 17, 0], [X(112.7), 19, 0], 3.6, 3.6, 14).rod([X(110.8), 20.2, 0], [X(114.6), 20.2, 0], 1.9, 1.9, 12);
  m.box(X(131.6), X(148.6), 8, 23.4, -6.6, 6.6).box(X(132), X(148.8), 23.4, 29.8, -6, 6).box(X(133), X(143.6), 29.8, 33.8, -4.6, 4.6); m.paint('#0a0c0d').box(X(148.7), X(148.95), 26, 28.2, -5.4, 5.4); m.paint(g).box(X(148.6), X(155), 13, 21.6, -3.6, 3.6); m.paint('#2b2e30').rod([X(151), 22, 0], [X(156), 25.4, 0], .3, .2);
  m.paint(g).box(X(169.5), X(177), 13.8, 15.5, -4, 4).prism([[X(167.5), -4.6], [X(178.6), -3.8], [X(178.6), 3.8], [X(167.5), 4.6]], 15.4, 23.2).rod([X(178), 21.6, 0], [X(191.2), 21.6, 0], .44, .3);
  m.paint('#3b4043'); for (const s of [1, -1]) m.rod([X(124.5), 10.5, s * 2.6], [X(126.4), 35.6, s * .5], .4, .3); m.rod([X(129.5), 10.5, 0], [X(127.6), 35.6, 0], .4, .3).rod([X(123.2), 34, 0], [X(121.8), 53.9, 0], .34, .16).box(X(124.6), X(129), 35, 36.2, -2, 2).box(X(124.1), X(128.9), 38, 39.5, -2.4, 2.4).rod([X(126.4), 36, 0], [X(126.4), 38, 0], .5).rod([X(76.8), 10.8, 0], [X(75.5), 38.8, 0], .4, .18);
  for (let x = 2; x < 214; x += 7) for (const s of [1, -1]) { const x2 = Math.min(x + 7, 214), a = [X(x), deck(x), s * beam(x) * .97], b = [X(x2), deck(x2), s * beam(x2) * .97]; if (Math.abs(a[1] - b[1]) > 3) continue; m.rod(a, [a[0], a[1] + 3, a[2]], .07, .07, 3).rod([a[0], a[1] + 3, a[2]], [b[0], b[1] + 3, b[2]], .05, .05, 3); }
  return m.geo();
}

// A ship carried out from a plate's profile. deck: the hull's top edge from stern to bow, a step being two points at one x;
// plan: her half breadth as a share of the greatest, along her length; parts, x from the stern and y from the water:
//   ['box', x0, x1, top, base, half breadth, colour], ['stack', x0, x1, top, base, half breadth], ['hatch', x0, x1, half breadth],
//   ['mast', x, top, base, radius, z], ['rod', x, y, z, x2, y2, z2, r], ['gun', x, y, 1 forward or -1 aft, barrel], ['boat', x0, x1, y, z]
// breakAt: where she parts, for a ship that breaks in two. The breadths of the parts, and all below the water, are assumed.
const MERCHANT_PLAN = [[0, .2], [.02, .5], [.06, .8], [.12, .96], [.17, 1], [.8, 1], [.87, .9], [.93, .62], [.97, .3], [1, .02]], WARSHIP_PLAN = [[0, .5], [.05, .7], [.2, .92], [.4, 1], [.55, 1], [.72, .84], [.85, .54], [.95, .2], [1, .02]];
function plateShip({ L, B, draft, deck: D, plan = MERCHANT_PLAN, parts, breakAt, hull = '#5b6063', house = '#666b6d', floor = '#3b3833', bul = [] }) {
  const X = x => x - L / 2, deck = x => { let y = D[0][1]; for (let i = 1; i < D.length; i++) if (x >= D[i - 1][0]) y = D[i][0] === D[i - 1][0] ? D[i][1] : mix(D[i - 1][1], D[i][1], clamp((x - D[i - 1][0]) / (D[i][0] - D[i - 1][0]), 0, 1)); return y; }, beam = x => B / 2 * lerpT(plan, x / L);
  const steps = D.slice(1).filter((p, i) => p[0] === D[i][0]).map(p => p[0]), dark = '#0a0c0d', grey = '#4c5052';
  const half = (a, b) => {
    const m = Mesher(), cuts = [a, ...steps.filter(q => q > a + 1 && q < b - 1).flatMap(q => [q - .01, q + .01]), b]; let S = []; for (let i = 0; i < cuts.length - 1; i++) if (cuts[i + 1] - cuts[i] > .1) S = S.concat(hullSections(L, beam, deck, draft, cuts[i], cuts[i + 1], 7));
    m.loft(S, y => y < 0 ? '#4a2a23' : y < 2 ? '#25282a' : hull, a > 0 ? '#0b0b0b' : true, b < L ? '#0b0b0b' : false); m.paint(floor); for (let i = 0; i < S.length - 1; i++) { const [xa, A] = S[i], [xb, C] = S[i + 1], p = A[A.length - 1], q = C[C.length - 1]; m.quad([xa, p[1], -p[0]], [xb, q[1], -q[0]], [xb, q[1], q[0]], [xa, p[1], p[0]]); }
    for (const [x0, x1] of bul) for (let x = Math.max(x0, a); x < Math.min(x1, b) - .1; x += 7) { const e = Math.min(x1, b, x + 7); m.paint(hull); for (const s of [1, -1]) m.quad([X(x), deck(x + .1), s * beam(x)], [X(e), deck(e - .1), s * beam(e)], [X(e), deck(e - .1) + 3.3, s * beam(e)], [X(x), deck(x + .1) + 3.3, s * beam(x)]); }
    for (const [kind, ...q] of parts) {
      if (kind === 'box') { let [x0, x1, top, base, w, c] = q; x0 = Math.max(x0, a); x1 = Math.min(x1, b); if (x1 - x0 < .2) continue; m.paint(c || house).box(X(x0), X(x1), base, top, -w, w); if (w > 4 && top - base > 4) { m.paint(floor).box(X(x0) - .6, X(x1) + .6, top, top + .4, -w - .8, w + .8); m.paint(dark); const n = Math.floor((x1 - x0) / 7); for (let y = base + 5; y < top - 1; y += 8) for (let i = 0; i < n; i++) { const x = X(mix(x0, x1, (i + .5) / n)); for (const s of [1, -1]) m.box(x - .55, x + .55, y - .55, y + .55, s * (w + .02) - .08, s * (w + .02) + .08); } } continue; }
      const at = kind === 'hatch' || kind === 'stack' || kind === 'boat' ? (q[0] + q[1]) / 2 : q[0]; if (at < a || at >= b) continue;
      if (kind === 'stack') { const [x0, x1, top, base, w] = q, o = [], c = (x0 + x1) / 2, r = (x1 - x0) / 2; for (let i = 0; i < 18; i++) o.push([X(c) + r * Math.cos(i * Math.PI / 9), w * Math.sin(i * Math.PI / 9)]); m.paint('#2a2c2e').prism(o, base, top); m.paint('#101112').prism(o.map(p => [X(c) + (p[0] - X(c)) * .8, p[1] * .8]), top - .2, top + .25); }
      if (kind === 'hatch') { const [x0, x1, w] = q, y = Math.min(deck(x0), deck(x1)); m.paint('#5a5f61').box(X(x0), X(x1), y - 1, y + 3.2, -w, w); m.paint('#46453d').box(X(x0) + .5, X(x1) - .5, y + 3.1, y + 3.9, -w - .4, w + .4); }
      if (kind === 'mast') { const [x, top, base, r, z = 0] = q; for (const s of z ? [1, -1] : [1]) m.paint(grey).rod([X(x), base, s * z], [X(x), mix(base, top, .62), s * z], r, r * .8, 8).rod([X(x), mix(base, top, .6), s * z], [X(x), top, s * z], r * .55, r * .25, 6); }
      if (kind === 'rod') m.paint(grey).rod([X(q[0]), q[1], q[2]], [X(q[3]), q[4], q[5]], q[6], q[6] * .7, 6);
      if (kind === 'gun') { const [x, y, f, len] = q; m.paint('#33373a').rod([X(x), y, 0], [X(x), y + 3, 0], 2, 1.4, 10).box(X(x) - 3, X(x) + 3, y + 2.4, y + 7, -2.6, 2.6).rod([X(x), y + 5, 0], [X(x) + len * f, y + 5.6, 0], .42, .3); }
      if (kind === 'boat') { const [x0, x1, y, z] = q, n = 8; m.paint('#8d9088'); for (const s of [1, -1]) for (let i = 0; i < n; i++) { const xa = X(mix(x0, x1, i / n)), xb = X(mix(x0, x1, (i + 1) / n)), wa = .2 + 3 * Math.sin(Math.PI * i / n), wb = .2 + 3 * Math.sin(Math.PI * (i + 1) / n); m.quad([xa, y, s * z - wa], [xb, y, s * z - wb], [xb, y, s * z + wb], [xa, y, s * z + wa]); for (const k of [1, -1]) m.quad([xa, y, s * z + k * wa], [xb, y, s * z + k * wb], [xb, y - 3.4, s * z + k * wb * .25], [xa, y - 3.4, s * z + k * wa * .25]); } }
    }
    return m.geo();
  };
  return breakAt ? [half(0, breakAt), half(breakAt, L)] : half(0, L);
}

const buildCoaster = () => plateShip({
  L: 290, B: 40, draft: 17.5, breakAt: 170, deck: [[0, 19], [100, 19], [100, 14.5], [188, 14.5], [188, 21.5], [222, 21.5], [222, 14.5], [252, 14.5], [252, 20], [290, 23.6]], bul: [[100, 188], [222, 252], [262, 289]],
  parts: [['box', 26.5, 89, 25.5, 18.5, 14], ['box', 27, 54.5, 35.5, 25.5, 11], ['stack', 65.5, 74.5, 55.5, 25, 4.2], ['mast', 56, 40.5, 25, 1.4, 7], ['mast', 63.5, 39, 25, 1.5, 9], ['mast', 86, 39, 25, 1.5, 7], ['boat', 36, 58, 34, 15], ['mast', 91, 58, 19, 1.4, 9], ['mast', 95.5, 72, 19, 1.4],
    ['hatch', 106, 138, 10], ['hatch', 150, 182, 10], ['box', 189, 222, 25.5, 21, 16], ['box', 206.5, 222, 40.5, 25.5, 12], ['stack', 202, 205.5, 57, 25, 1.7], ['box', 221.8, 222.2, 38.5, 36, 10.5, '#0a0c0d'], ['hatch', 226, 249, 9], ['mast', 259, 96.7, 21, 1.4], ['box', 268, 273, 25.5, 21.5, 4],
    ['rod', 97, 24, 3, 142, 38, 9, .5], ['rod', 97, 24, -3, 142, 38, -9, .5], ['rod', 257, 26, 3, 228, 40, 8, .45], ['rod', 257, 26, -3, 228, 40, -8, .45], ['gun', 12, 19, -1, 13]] });
const buildTanker = () => plateShip({
  L: 315, B: 50, draft: 19.7, breakAt: 168, deck: [[0, 17.5], [100, 17.5], [108.7, 11.9], [260, 14.5], [265, 15], [272, 21.6], [306, 22.5], [315, 24.4]], bul: [[280, 314]],
  parts: [['box', 14.6, 21.4, 21.5, 17, 6], ['box', 26.2, 100, 26, 17, 17], ['box', 83.7, 100, 39.8, 26, 13], ['box', 99.8, 100.2, 38, 35.4, 11.5, '#0a0c0d'], ['stack', 50.2, 57.3, 51.3, 25.5, 3.6], ['mast', 38.8, 33.3, 26, .9, 9], ['mast', 59.4, 35.7, 25.5, 1.5, 7], ['mast', 67.5, 33.8, 25.5, 1.5, 8], ['mast', 79.6, 35, 25.5, 1.5, 6], ['mast', 83.2, 63.3, 39.5, 1.2], ['boat', 44, 66, 33, 18],
    ['mast', 198.5, 52.9, 12.5, 1.4], ['mast', 166.2, 24, 12.5, 1.5, 8], ['box', 178, 184, 16.5, 12, 6], ['hatch', 118, 156, 11], ['hatch', 206, 246, 11], ['box', 274, 278, 25, 21.5, 3], ['box', 283, 290, 25, 21.8, 4], ['rod', 198.5, 22, 2, 160, 32, 8, .5], ['rod', 198.5, 22, -2, 238, 32, -8, .5], ['gun', 9, 17.5, -1, 13]] });
const buildDestroyer = () => plateShip({
  L: 336.5, B: 30, draft: 9.6, plan: WARSHIP_PLAN, hull: '#50575b', house: '#575e62', floor: '#33373a', deck: [[0, 8.4], [249.6, 8.4], [268, 9.1], [270, 16.5], [272.5, 18.1], [336.5, 18.8]],
  parts: [['mast', 27.6, 12.3, 8, 1.2, 5], ['mast', 33.4, 12.3, 8, 1.2, 5], ['box', 46.5, 87.8, 15.6, 8, 6], ['gun', 54.5, 15.8, -1, 15], ['box', 62.7, 71.6, 22.1, 15.6, 3.5], ['gun', 77, 15.8, 1, 15], ['mast', 67.4, 58.3, 22, .6], ['box', 89.1, 112.9, 14, 10.8, 3.6, '#3a3f42'], ['box', 96.3, 106.2, 11, 8, 2.5], ['box', 118.8, 142.1, 14, 10.8, 3.6, '#3a3f42'], ['box', 126.8, 134.9, 11, 8, 2.5],
    ['box', 143, 161.8, 19.9, 8, 5], ['mast', 146, 26.6, 19.5, 1.4], ['mast', 156.5, 35, 20, 1.3], ['box', 161.8, 226.3, 14.9, 8, 8], ['stack', 163, 176.6, 35.6, 14.5, 4.4], ['gun', 195, 15, 1, 14], ['stack', 209.6, 221.6, 35.4, 14.5, 4.4], ['box', 226.3, 249.6, 29.2, 8, 7.5], ['box', 234.4, 251.9, 32.5, 29.4, 6], ['box', 251.8, 252.1, 31.6, 29.6, 5.2, '#0a0c0d'], ['mast', 230, 71.7, 29.2, .75], ['rod', 230, 58, -7, 230, 58, 7, .22],
    ['box', 251.6, 268, 14, 10.8, 3.6, '#3a3f42'], ['box', 271.6, 293.6, 20.3, 18, 4.5], ['gun', 281, 19.4, 1, 15], ['box', 2, 14, 11, 8.4, 2, '#2b2e30'], ['mast', 20, 11, 8.4, .9, 7], ['boat', 180, 200, 17, 12]] });

function buildTorpedo() {                                                        // Mark 14 and 23: 21 inches by 20 ft 6 in
  const m = Mesher(), r = .875, T = [[-10.25, .12], [-9.6, .26], [-8.4, .52], [-6.6, .8], [-5, r], [7.6, r], [8.8, .8], [9.6, .58], [10.05, .3], [10.25, .05]];
  for (let i = 0; i < T.length - 1; i++) m.paint(T[i][0] >= 4.4 ? '#8a7443' : '#8b9295').rod([T[i][0], 0, 0], [T[i + 1][0], 0, 0], T[i][1], T[i + 1][1], 20);
  m.paint('#8a7443'); for (const [y, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) m.box(-9.7, -8.5, y ? Math.min(0, y) * .9 : -.05, y ? Math.max(0, y) * .9 : .05, z ? Math.min(0, z) * .9 : -.05, z ? Math.max(0, z) * .9 : .05);
  const g = m.geo(); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .55 }));
}

// What the engine needs to know of each kind of ship. half and wide are half her length and half her breadth in feet; heave is
// how much the sea moves her; column is how high the water goes up when she is hit; big is how many times life size she is on
// the overhead chart. build returns [after part, fore part] for a ship that can break in two, or one shape.
// A page adds its own ships in SHOW.kinds, in the same form.
const KINDS = {
  boat: { half: 155, wide: 13, heave: .75, big: 5 },
  maru: { half: 201.5, wide: 29.5, heave: .7, column: 205, big: 3, merchant: true, name: 'Merchant ship', build: buildMaru },
  escort: { half: 110, wide: 14, heave: 1.5, column: 150, big: 5, name: 'Escort', build: buildEscort },
  destroyer: { half: 168, wide: 15, heave: 1.1, column: 165, big: 5, name: 'Destroyer', build: buildDestroyer },
  coaster: { half: 145, wide: 20, heave: .9, column: 190, big: 3, merchant: true, name: 'Merchant ship', build: buildCoaster },
  tanker: { half: 157.5, wide: 25, heave: .8, column: 195, big: 3, merchant: true, name: 'Merchant ship', build: buildTanker },
};
