// The people: each one a single smooth surface, grown round a skeleton of real proportions, so that clothes hang and joints
// bend as they do. Frame: feet; [forward, up, to his right]. All by eye. Nobody's likeness: no photograph of any of these men was
// used. Clothes, bare heads and the way the deck party stands follow two National Archives photographs of the same work in 1944:
// TANG's men taking airmen from rafts off Truk (80-G-227989) and FINBACK's (NAID 186382).
const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub3 = (a, b) => add3(a, b, -1), dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len3 = a => Math.hypot(a[0], a[1], a[2]), unit3 = a => add3([0, 0, 0], a, 1 / (len3(a) || 1)), cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

// ---- solids: each { d(p) distance, at, r a sphere round it, c colour, k how softly it joins }
const linear = h => { const c = new THREE.Color(h).convertSRGBToLinear(); return [c.r, c.g, c.b]; };
// a limb from a to b, its thickness changing evenly; w and s make it s times as wide along w
function limb(a, b, ra, rb, c, { k = .05, w = null, s = 1, fold = 0 } = {}) {
  const ab = sub3(b, a), l2 = dot3(ab, ab) || 1e-9;
  return { at: mix3(a, b, .5), r: Math.sqrt(l2) / 2 + Math.max(ra, rb) * Math.max(1, s) + .1, c, k, fold, d: p => { const q = sub3(p, a), t = clamp(dot3(q, ab) / l2, 0, 1); let e = add3(q, ab, -t); if (w) { const n = dot3(e, w); e = add3(e, w, n / s - n); } return (len3(e) - mix(ra, rb, t)); } };
}
// an egg: its half-lengths along the three axes of a frame [forward, up, right]
function egg(o, h, F, c, { k = .05, cut = null, fold = 0 } = {}) {
  const m = Math.min(...h);
  return { at: o, r: Math.max(...h) + .06, c, k, fold, d: p => { const q = sub3(p, o), a = F.map((v, i) => dot3(q, v)), l = Math.hypot(a[0] / h[0], a[1] / h[1], a[2] / h[2]), g = Math.hypot(a[0] / h[0] ** 2, a[1] / h[1] ** 2, a[2] / h[2] ** 2) || 1 / m; const d = l < .02 ? -m : l * (l - 1) / g; return cut ? Math.max(d, cut(a)) : d; } };
}
// cloth: uneven, long soft folds
const crease = p => { const a = p[0] * 3.1 + 1.9 * Math.sin(p[1] * 2.7 + p[2] * 4.1), b = p[2] * 3.7 + 1.6 * Math.sin(p[1] * 3.3 - p[0] * 2.9), c = p[1] * 4.3 + 1.4 * Math.sin(a * 1.3 + b); return Math.sin(a + c * 1.2) * Math.sin(b * 1.4 - c * .7) + .7 * Math.sin(c * 2.3 + a) * Math.sin(b * 2.1); };

// the surface where the joined solids end, on a grid of step h: one point to a cell the surface crosses ("surface nets")
function skin(S, h) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const s of S) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], s.at[i] - s.r); hi[i] = Math.max(hi[i], s.at[i] + s.r); }
  const field = (list, p) => { let d = 1e9; for (const s of list) { let e = s.d(p); if (s.fold) e += s.fold * crease(p); const k = s.k, q = clamp(.5 + .5 * (d - e) / k, 0, 1); d = d > 1e8 ? e : mix(d, e, q) - k * q * (1 - q); } return d; };
  const B = 5, n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / (h * B)) * B + 1), P = [], N = [], C = [], I = [], cell = new Map(), val = new Float32Array(n[0] * n[1] * n[2]).fill(NaN), key = (i, j, k) => (i * n[1] + j) * n[2] + k;
  const blocks = []; for (let i = 0; i < n[0] - 1; i += B) for (let j = 0; j < n[1] - 1; j += B) for (let k = 0; k < n[2] - 1; k += B) {
    const m = [lo[0] + (i + B / 2) * h, lo[1] + (j + B / 2) * h, lo[2] + (k + B / 2) * h], R = h * B * .87, near = S.filter(s => len3(sub3(m, s.at)) < s.r + R + .12); if (!near.length) continue;
    if (Math.abs(field(near, m)) > R * 1.6 + .12) continue; blocks.push([i, j, k, near]);
  }
  for (const [bi, bj, bk, near] of blocks) {
    const v = (i, j, k) => { const q = key(i, j, k); let x = val[q]; if (x !== x) val[q] = x = field(near, [lo[0] + i * h, lo[1] + j * h, lo[2] + k * h]); return x; };
    for (let i = bi; i < bi + B; i++) for (let j = bj; j < bj + B; j++) for (let k = bk; k < bk + B; k++) {
      const c = [v(i, j, k), v(i + 1, j, k), v(i, j + 1, k), v(i + 1, j + 1, k), v(i, j, k + 1), v(i + 1, j, k + 1), v(i, j + 1, k + 1), v(i + 1, j + 1, k + 1)]; let m = 0; for (let q = 0; q < 8; q++) if (c[q] < 0) m |= 1 << q; if (!m || m === 255) continue;
      let s = [0, 0, 0], e = 0; for (const [a, b] of EDGES) if ((c[a] < 0) !== (c[b] < 0)) { const t = c[a] / (c[a] - c[b]); s[0] += (a & 1) + t * ((b & 1) - (a & 1)); s[1] += (a >> 1 & 1) + t * ((b >> 1 & 1) - (a >> 1 & 1)); s[2] += (a >> 2) + t * ((b >> 2) - (a >> 2)); e++; }
      const p = [lo[0] + (i + s[0] / e) * h, lo[1] + (j + s[1] / e) * h, lo[2] + (k + s[2] / e) * h], nrm = TETRA.reduce((m, o) => add3(m, o, field(near, add3(p, o, .02))), [0, 0, 0]), nl = len3(nrm) || 1; for (let a = 0; a < 3; a++) nrm[a] /= nl;
      let best = 1e9, col = S[0].c; for (const q of near) { const d = q.d(p); if (d < best) { best = d; col = q.c; } } if (typeof col === 'function') col = col(p);
      const open = clamp(field(near, add3(p, nrm, .16)) / .16, 0, 1), ao = .42 + .58 * open;      // darker where a fold or a limb shuts out the sky
      cell.set(key(i, j, k), P.length / 3); P.push(...p); N.push(...nrm); C.push(col[0] * ao, col[1] * ao, col[2] * ao);
    }
  }
  for (const [q] of cell) { const k = q % n[2], j = (q - k) / n[2] % n[1], i = ((q - k) / n[2] - j) / n[1], a = val[q];
    [[1, 0, 0, 0, 1, 0, 0, 0, 1], [0, 1, 0, 0, 0, 1, 1, 0, 0], [0, 0, 1, 1, 0, 0, 0, 1, 0]].forEach(([x, y, z, x1, y1, z1, x2, y2, z2]) => { const b = val[key(i + x, j + y, k + z)]; if (b !== b || (a < 0) === (b < 0)) return; const A = cell.get(q), D = cell.get(key(i - x1, j - y1, k - z1)), E = cell.get(key(i - x1 - x2, j - y1 - y2, k - z1 - z2)), G = cell.get(key(i - x2, j - y2, k - z2)); if (D === undefined || E === undefined || G === undefined) return; a < 0 ? I.push(A, D, E, A, E, G) : I.push(A, E, D, A, G, E); }); }
  return { P, N, C, I };
}
const TETRA = [[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]];
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
// several surfaces as one, each turned to face a and set at o
function gather(list) {
  const P = [], N = [], C = [], I = []; for (const [s, o = [0, 0, 0], a = 0] of list) { const c = Math.cos(a), n = Math.sin(a), b = P.length / 3; for (let i = 0; i < s.P.length; i += 3) { P.push(o[0] + s.P[i] * c - s.P[i + 2] * n, o[1] + s.P[i + 1], o[2] + s.P[i] * n + s.P[i + 2] * c); N.push(s.N[i] * c - s.N[i + 2] * n, s.N[i + 1], s.N[i] * n + s.N[i + 2] * c); } for (const v of s.C) C.push(v); for (const v of s.I) I.push(v + b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}

// ---- a man. pose: hips, how far he leans forward, to his right and turns (degrees), where he looks, and where hands and feet go
const joint = (a, b, l1, l2, pole) => { const ab = sub3(b, a), L = Math.min(len3(ab), (l1 + l2) * .995), u = unit3(ab), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), q = unit3(sub3(pole, add3([0, 0, 0], u, dot3(pole, u)))); return [add3(add3(a, u, x), q, y), add3(a, u, L)]; };
function person({ hip = [0, 3.0, 0], lean = 4, side = 0, turn = 0, look = [0, 0], hands, feet = [[.12, 0, -.42], [-.1, 0, .42]], knees = [[1, 0, -.18], [1, 0, .18]], elbows = [[-.7, -.5, -.6], [-.7, -.5, .6]], toes = [-12, 14] }, { skinTone = '#96705a', hair = '#2c2019', shirt = '#6d7f92', trousers = '#2f3c50', shoes = '#2e2119', torso = 'shirt', sleeves = 'rolled', helmet = null, vest = 0, big = 1, girth = 1, fine = 1 } = {}) {
  const K = linear, S = [], T = [], sk = K(skinTone), sh = K(shirt), tr = K(trousers), bt = shoes ? K(shoes) : sk, R3 = (y, q) => { const a = y * RAD, b = q * RAD; return [[Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)], [-Math.cos(a) * Math.sin(b), Math.cos(b), -Math.sin(a) * Math.sin(b)], [-Math.sin(a), 0, Math.cos(a)]]; };
  const belt = K('#241c16'), bareTop = torso === 'bare', top = bareTop ? sk : sh, cloth = bareTop ? 0 : .016;
  const up = unit3([Math.sin(lean * RAD), Math.cos(lean * RAD), Math.sin(side * RAD)]), yaw = turn * RAD, r0 = [-Math.sin(yaw), 0, Math.cos(yaw)], right = unit3(sub3(r0, add3([0, 0, 0], up, dot3(r0, up)))), fwd = cross3(up, right), F = [fwd, up, right], on = (f, u, r) => add3(add3(add3(hip, fwd, f), up, u), right, r);
  // the trunk: pelvis, waist, ribs, shoulders
  S.push(limb(on(-.03, .02, -.17), on(-.03, .02, .17), .39 * girth, .39 * girth, tr, { k: .1, fold: .014 }), limb(on(0, .2, 0), on(.02, .5, 0), .345 * girth, .33 * girth, top, { k: .12, w: right, s: 1.36, fold: cloth }), limb(on(.02, .55, 0), on(.03, 1.18, 0), .35 * girth, .4, top, { k: .12, w: right, s: 1.5, fold: cloth }), limb(on(-.04, 1.42, -.4), on(-.04, 1.42, .4), .235, .235, top, { k: .16, fold: cloth }));
  if (bareTop) for (const s of [-1, 1]) S.push(egg(on(.27, 1.12, .24 * s), [.14, .17, .24], F, sk, { k: .1 }));
  S.push(limb(on(.0, .27, -.02), on(.0, .29, .02), .372 * girth, .372 * girth, p => { const u = dot3(sub3(p, hip), up); return u > .235 && u < .335 ? belt : u > .3 ? top : tr; }, { k: .015, w: right, s: 1.36 }));   // his belt
  // legs
  for (const i of [0, 1]) {
    const s = i ? 1 : -1, h = on(-.02, 0, .28 * s), f = feet[i], an = [f[0], f[1] + .3, f[2]], [kn, end] = joint(h, an, 1.45, 1.42, knees[i]), shin = unit3(sub3(end, kn)), t = toes[i] * RAD, ahead = feet[i][3] ? unit3(feet[i][3]) : [Math.cos(t), 0, Math.sin(t)], sole = add3(end, shin, .1);
    S.push(limb(h, kn, .345 * girth, .255, tr, { k: .1, fold: .026 }), limb(kn, add3(end, shin, -.08), .25, .235, tr, { k: .07, fold: .032 }), limb(add3(end, shin, -.12), sole, .13, .13, shoes ? bt : sk, { k: .04 }));
    S.push(limb(add3(sole, ahead, -.12), add3(add3(sole, ahead, .3 * big), [0, -.06, 0]), .15, .15, bt, { k: .06 }), limb(add3(add3(sole, ahead, .3 * big), [0, -.06, 0]), add3(add3(sole, ahead, .62 * big), [0, -.1, 0]), .15, .115, bt, { k: .06, w: unit3(cross3(ahead, [0, 1, 0])), s: 1.25 }));
  }
  // arms
  for (const i of [0, 1]) {
    const s = i ? 1 : -1, a = on(-.03, 1.4, .6 * s), pole = add3(add3(add3([0, 0, 0], fwd, elbows[i][0]), up, elbows[i][1]), right, elbows[i][2]), [el, w] = joint(a, hands[i], 1.0, .9, pole), u = unit3(sub3(w, el)), g = hands[i][3] ? unit3(hands[i][3]) : u, sl = torso === 'shirt' ? sh : sk, long = sleeves === 'long';
    S.push(limb(a, el, torso === 'shirt' ? .215 : .2, torso === 'shirt' ? .175 : .145, sl, { k: .1, fold: torso === 'shirt' ? .02 : 0 }));
    if (long) S.push(limb(el, add3(w, u, -.06), .17, .135, sh, { k: .06, fold: .018 })); else { if (torso === 'shirt') S.push(limb(mix3(a, el, .82), mix3(a, el, .97), .19, .19, sh, { k: .02 })); S.push(limb(el, w, .148, .098, sk, { k: .06 })); }
    const palm = add3(w, g, .2), v = unit3(cross3(g, Math.abs(g[1]) > .8 ? [1, 0, 0] : [0, 1, 0])); S.push(limb(w, palm, .085, .1, sk, { k: .05, w: v, s: 1.4 }), limb(palm, add3(add3(palm, g, .3), up, -.05), .085, .05, sk, { k: .05, w: v, s: 1.7 }), limb(add3(w, g, .1), add3(add3(add3(w, g, .28), v, -.12 * s), [0, .05, 0]), .045, .035, sk, { k: .03 }));
  }
  // neck and head
  const H = R3(turn + look[0], look[1]), nk = on(0, 1.52, 0), hd = add3(add3(nk, up, .3), H[1], .3), at = (f, u, r) => add3(add3(add3(hd, H[0], f), H[1], u), H[2], r), A = p => { const q = sub3(p, hd); return H.map(v => dot3(q, v)); }, X = [];
  X.push(limb(add3(nk, up, -.2), at(-.05, -.2, 0), .2, .175, sk, { k: .08 }));
  if (!bareTop) S.push(limb(on(.0, 1.53, -.09), on(.0, 1.53, .09), .235, .235, p => { const q = sub3(p, on(0, 1.3, 0)), f = dot3(q, fwd), r = Math.abs(dot3(q, right)), u = dot3(q, up); return f > .1 && r < .02 + u * .36 ? sk : sh; }, { k: .03, fold: .01 }));      // collar
  const lips = mix3(linear(skinTone), linear('#7a4438'), .55), dark = linear(skinTone).map(v => v * .3), shadow = linear(skinTone).map(v => v * .62), face = p => { const [f, u, r] = A(p); if (Math.abs(Math.abs(r) - .105) < .036 && Math.abs(u - .008) < .014 && f > .15) return dark; if (Math.abs(Math.abs(r) - .105) < .06 && u > .06 && u < .085 && f > .15) return mix3(sk, hairC, .6); if (Math.abs(r) < .075 && Math.abs(u + .197) < .014 && f > .15) return lips; return u < -.12 && f > -.02 ? shadow.map((v, i) => mix(sk[i], v, .28)) : sk; }, hairC = K(hair);
  X.push(egg(at(-.03, .08, 0), [.33, .3, .255], H, face, { k: .06 }), egg(at(.06, -.1, 0), [.235, .25, .195], H, face, { k: .09 }), egg(at(.185, -.28, 0), [.085, .07, .1], H, face, { k: .08 }), limb(at(.255, .07, -.12), at(.255, .07, .12), .045, .045, face, { k: .06 }), limb(at(.275, .03, 0), at(.36, -.085, 0), .028, .044, sk, { k: .035 }), limb(at(.285, -.195, -.05), at(.285, -.195, .05), .028, .028, face, { k: .03 }), egg(at(.18, -.07, -.13), [.07, .06, .06], H, face, { k: .06 }), egg(at(.18, -.07, .13), [.07, .06, .06], H, face, { k: .06 }));
  if (helmet) {                                    // a cotton flying helmet, its earphones, and his goggles pushed up
    const hc = K(helmet), rub = K('#1a1a1a'); X.push(egg(at(-.05, .085, 0), [.36, .335, .29], H, hc, { k: .02, cut: a => Math.max(a[0] - .235 + Math.max(0, -a[1]) * .35, 0 - a[1] - .3) }), limb(at(-.02, -.02, .265), at(-.02, -.02, .31), .115, .1, rub, { k: .02 }), limb(at(-.02, -.02, -.265), at(-.02, -.02, -.31), .115, .1, rub, { k: .02 }));
    for (const s of [-1, 1]) X.push(limb(at(.03, -.12, .245 * s), at(.13, -.31, .1 * s), .045, .035, hc, { k: .03 }), limb(at(.262, .24, .05 * s), at(.225, .235, .165 * s), .066, .06, K('#33474a'), { k: .012 }), limb(at(.24, .235, .18 * s), at(-.05, .2, .325 * s), .03, .03, rub, { k: .012 }));
  } else {
    X.push(egg(at(-.055, .115, 0), [.345, .315, .285], H, hairC, { k: .02, fold: .012, cut: a => Math.max(a[0] - .16 - Math.max(0, a[1] - .1) * .9, a[0] > -.12 ? .02 - a[1] - .1 * (a[0] < .02) : -.2 - a[1]) }));
    for (const s of [-1, 1]) X.push(egg(at(-.03, -.02, .255 * s), [.06, .095, .03], H, sk, { k: .02 }));
  }
  if (vest) { const y = K('#d2a024'), d = K('#b0831b'), z = { k: .04, fold: .012 };      // a yellow life vest, blown up: two lobes and a collar
    for (const s of [-1, 1]) T.push(limb(on(.4, .5, .2 * s), on(.4, 1.2, .23 * s), .185, .2, y, z), limb(on(.4, 1.2, .23 * s), on(.16, 1.64, .27 * s), .2, .15, y, z), limb(on(.16, 1.64, .27 * s), on(-.2, 1.68, .12 * s), .15, .13, y, z));
    T.push(limb(on(0, .46, -.03), on(0, .5, .03), .4, .4, d, { k: .01, w: right, s: 1.42 })); }
  return [skin([...S, ...T], .062 * fine), skin(X, .034 * fine)];
}
const deckhand = (o, a, pose, look) => person(pose, look).map(s => [s, o, a]);
const DECK = x => lerpT([[40, 7.2], [60, 7.8], [70, 8.2], [80, 8.6], [90, 9.2], [100, 9.8]], x);          // the model's own deck, feet above the water

// ---- the raft: a one-man raft, about five and a half feet by three and a half, fatter at his back, with its hand line
function raftSkin() {
  const n = 64, k = 16, P = [], N = [], C = [], I = [], up = linear('#d8a126'), wet = linear('#8d6716'), seam = linear('#a87a1c'), mid = i => { const t = i / n * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t); return [2.32 * Math.sign(c) * Math.abs(c) ** .74 + .03, .36, 1.3 * Math.sign(s) * Math.abs(s) ** .82 * (c > 0 ? 1 - .16 * c * c : 1)]; }, R = i => .43 - .07 * Math.cos(i / n * 2 * Math.PI);
  for (let i = 0; i < n; i++) { const o = mid(i), u = unit3(sub3(mid(i + 1), mid(i - 1))), out = [u[2], 0, -u[0]], r = R(i); for (let j = 0; j < k; j++) { const t = j / k * 2 * Math.PI, v = add3(add3([0, 0, 0], out, Math.cos(t)), [0, 1, 0], Math.sin(t)), p = add3(o, v, r * (1 + .012 * Math.sin(i * 2.1 + j))), dry = smooth((p[1] - .1) / .35), c = i % 16 === 8 ? seam : wet.map((w, q) => mix(w, up[q], dry)), inner = Math.cos(t) < -.35 && Math.sin(t) < .3 ? .6 : 1; P.push(...p); N.push(...v); C.push(...c.map(x => x * inner)); const a = i * k + j, b = i * k + (j + 1) % k, d = (i + 1) % n * k + j, e = (i + 1) % n * k + (j + 1) % k; I.push(a, b, d, b, e, d); } }
  const b0 = P.length / 3; for (let i = 0; i <= n; i++) { const p = i < n ? mid(i) : [.03, .02, 0], f = i < n ? .96 : 1; P.push(p[0] * f, i < n ? .17 : .02, p[2] * f); N.push(0, 1, 0); const s = i < n ? .42 : .75; C.push(...linear('#a98022').map(x => x * s)); if (i < n) I.push(b0 + i, b0 + (i + 1) % n, b0 + n); }
  const rope = []; for (let i = 0; i < n; i++) { const q = j => { const o = mid(j), u = unit3(sub3(mid(j + 1), mid(j - 1))), out = [u[2], 0, -u[0]], sag = .5 + .5 * Math.cos(j / 8 * 2 * Math.PI), r = R(j) + .02 + .03 * (1 - sag), t = (.3 + .5 * sag) * 1.1 - .25; return add3(add3(o, out, Math.cos(t) * r), [0, 1, 0], Math.sin(t) * r); }; rope.push([q(i), q(i + 1)]); }
  const m = Mesher(); m.paint('#d9cfb4'); for (const [a, b] of rope) m.rod(a, b, .026, .026, 5); const g = m.geo(), G = { P: [...g.attributes.position.array], N: [...g.attributes.normal.array], C: [...g.attributes.color.array], I: [] }; for (let i = 0; i < G.P.length / 3; i++) G.I.push(i);
  return [[{ P, N, C, I }], [G]];
}
