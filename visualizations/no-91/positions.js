// Where every ship, the two submarines and each torpedo are at each second. No drawing here; the frames are engine/maths.js's.
// REC holds what the attack sheets give: SEAHORSE's (NARA 74845019, scan pp. 29-36) and BANG's (74802784, pp. 32-33). The rest is worked out.
const REC = {
  a3: { own: 40, ownKn: 3, course: 320, speed: 7.5, range: 595, track: [62, 63], gyro: [162, 163], fire: [0, 10], hits: [36, 43] },
  a4: { course: 320, speed: 7.5, range: 2600, track: [57, 58, 58, 61, 62, 62], gyro: [31.5, 30.3, 30.2, 10.2, 7.5, 7.7], fire: [65, 74, 81, 128, 136, 144], hits: [148] },
  b3: { own: 155, ownKn: 3.5, course: 335, speed: 15, range: 1300, gyro: [0, .5, -.5], fire: [0, 8, 16] },
  a5: { own: 323, ownKn: 4, course: 307, speed: 8, range: 1175, run: 1100, track: [179, 178, 177], gyro: [344.2, 345.5, 347.3], fire: [0, 9, 17], hits: [45, 54, 62] },
  a6: { course: 296, speed: 8, range: 1003, track: [89, 91, 90], gyro: [239.9, 242, 236.1], fire: [62, 71, 81] },
};
const MK18 = 29 * KN, slow = (k, runYd) => ({ ...k, v: MK18, end: k.tf + runYd * YD / MK18 });   // the electric torpedo ran at about 29 knots; torpMiss assumes 46

{ // ---- 0054 I. SEAHORSE, submerged between the two columns, swinging right: two from the stern to port of the convoy, six from the bow to starboard
  const r = REC.a3, q = REC.a4, boat = track([0, 0], 0, [[-400, 88, 4], [-300, 40, 3.5, 0, 220], [-10, 102, 4, 0, 300], [330, 60, 4, 0, 120]]);
  const legs = (stop, d = 150) => stop ? [[-400, r.course, r.speed], [stop, r.course - 12, 0, 0, d]] : [[-400, r.course, r.speed], [110, r.course - 35, r.speed + .5, 0, 90]];
  const S = point(boat(0), STERN, 0), A = placeTarget(S, r.course + r.track[0] - 180, r.course, r.speed, r.range + 25, 0, r.hits[0]);
  const t1 = track(A.p, 0, legs(r.hits[0], 110));
  // the second target's range was "not accurately known": hers is the place that a 46-knot torpedo reaches at the time a hit was heard
  const S2 = point(boat(81), BOW, 0), C2 = q.course - q.track[2] - 180 + 360, run = 46 * KN * (q.hits[0] - 81), H2 = go(S2, C2, run), t2 = track(H2, q.hits[0], legs(q.hits[0] + 1, 100));
  const a = t1(0), b = t2(0), P1 = [a.x, a.z], P2 = [b.x, b.z], back = (p, yd, side = 0) => go(go(p, 140, yd * YD), 230, side * YD), at = (p, l = legs()) => track(p, 0, l);
  const h3 = q.fire.map((f, i) => { const s = point(boat(f), BOW, 0), c = q.course - q.track[i] + 180; let t = f + 30; for (let k = 0; k < 60; k++) { const p = t2(t); t = f + dist(s, [p.x, p.z]) / (46 * KN); } return t; });   // when the last ones would reach her
  const seen = (t, rel, yd) => { const p = boat(t); return [t, ...go([p.x, p.z], p.h + rel, yd * YD)]; };
  const E = go([0, 0], 188, 930 * YD), smoky = through([[-400, ...go(E, 142, 1850 * YD)], [-200, ...go(E, 144, 1000 * YD)], [-60, ...go(E, 146, 420 * YD)], [40, ...E], seen(150, 140, 330), seen(185, 184, 115), seen(225, 250, 330), seen(300, 300, 900), seen(400, 320, 1900), seen(520, 300, 2600)]);
  const kuri = track(go([0, 0], 330, 750 * YD), 0, [[-400, 185, 11], [-210, 318, 11, 0, 90], [60, 90, 14, 0, 80], [330, 200, 12, 0, 90]]);
  ACTS.first = { boat, own: r.own, runYd: run / YD, apart: dist(P1, P2) / YD, bearing: brg(P1, P2), h3, ships: [
      { id: 't1', kind: 'nissei', at: t1, hits: [[r.hits[0], -16], [r.hits[1], -112]], fate: d => { const s = smooth((d - 6) / 26), k = smooth((d - 14) / 120); return [[-70 * smooth((d - 9) / 34) - 110 * smooth((d - 32) / 60), -28 * s, 9 * s], [-9 * k, 3.2 * k, 4 * k]]; } },
      { id: 't2', kind: 'amakusa', at: t2, hits: [[q.hits[0], 60], [h3[3], -10], [h3[5], -75]], fate: d => { const k = smooth(d / 240), w = [-11 * k, -2.4 * k, 7 * k]; return [w, w]; } },
      { id: 'm6', kind: 'tokiwa', at: at(back(P1, 3000)) }, { id: 'm4', kind: 'amakusa', at: at(back(P2, 3000)) }, { id: 'm5', kind: 'tokiwa', at: at(back([(P1[0] + P2[0]) / 2, (P1[1] + P2[1]) / 2], 1500)) },
      { id: 'kuri', kind: 'kuri', at: kuri }, { id: 'esc', kind: 'chidori', at: smoky }, { id: 'e3', kind: 'escort', at: track(go(P2, 60, 1100 * YD), 0, [[-400, 320, 7.5], [170, 230, 12, 0, 60]]) }],
    torps: [torpHit(boat, STERN, 0, r.hits[0], t1, -16, 1, 23), torpHit(boat, STERN, 10, r.hits[1], t1, -112, 1, 18), torpMiss(boat, BOW, 65, q.course - q.track[0] + 180 - 360 + 1.8, 3400), torpMiss(boat, BOW, 74, q.course - q.track[1] + 180 - 360 + 2.2, 3400), torpHit(boat, BOW, 81, q.hits[0], t2, 60, -1, 20.5), torpHit(boat, BOW, 128, h3[3], t2, -10, -1, 20.5), torpMiss(boat, BOW, 136, q.course - q.track[4] + 180 - 360 + 2.6, 3400), torpHit(boat, BOW, 144, h3[5], t2, -75, -1, 20.5)] };
}
{ // ---- 0506 I. BANG, on the surface, bow to bow with Kuri: three straight ahead, and under
  const r = REC.b3, boat = track([0, 0], 0, [[-400, 120, 11], [-250, r.own, r.ownKn, 0, 160], [20, r.own, 7, 0, 40], [90, 205, 6, 0, 120]]);
  // round to the left and back over BANG, with the turn found by trial to bring her there as the first charges go off
  const k0 = go([0, 0], r.own, r.range * YD), kuri = track(k0, 0, [[-400, 285, 11], [-240, 330, 11, 0, 90], [-110, r.course, r.speed, 0, 60], [9, r.course - 50, 17, 0, 34], [70, 15, 15, 1, 140], [262, -120, 16, 1, 150]]);
  const ak = track(go(k0, 118, 2500 * YD), 0, [[-400, 305, 7], [120, 350, 8, 0, 90]]), m = ak(0), side = (b, f) => track(go(go([m.x, m.z], 305, f * YD), b, 1050 * YD), 0, [[-400, 305, 7], [140, 350, 9, 0, 90]]);
  ACTS.second = { boat, own: r.own, ships: [{ id: 'kuri', kind: 'kuri', at: kuri }, { id: 'ak', kind: 'amakusa', at: ak }, { id: 'e1', kind: 'chidori', at: side(215, 1050) }, { id: 'e2', kind: 'escort', at: side(35, 1050) }],
    torps: r.fire.map((t, i) => torpMiss(boat, BOW, t, r.own + r.gyro[i], 4000)) };
}
{ // ---- 1338 I. SEAHORSE, submerged in daylight, astern of the second ship of three: three up her wake, then three from the stern at the third ship
  const r = REC.a5, q = REC.a6, boat = track([0, 0], 0, [[-400, 160, 6], [-240, r.own, 2.5, 0, 200], [-60, r.own, r.ownKn, 0, 40], [50, 400, 5, 0, 200], [270, 470, 4, 0, 160]]);
  const S = point(boat(0), BOW, 0), run = 46 * KN * r.hits[0], H = go(S, r.course + 1, run), e = go(H, r.course, 132), P = go(e, r.course, -r.speed * KN * r.hits[0]);
  const m2 = track(P, 0, [[-400, 286, r.speed], [-130, r.course, r.speed, 0, 70], [r.hits[0] + 2, r.course + 8, 0, 0, 90]]);
  const s0 = boat(62), S6 = point(s0, STERN, 0), h6 = 62 + 1010 * YD / MK18, H6 = go(S6, q.course + q.track[0] - 180, 1010 * YD), m3 = track(H6, h6, [[-400, 335, q.speed], [-150, q.course, q.speed, 0, 80], [h6 + 3, q.course + 10, 0, 0, 130]]);
  const c = m3(62), M3 = [c.x, c.z], d = m2(62), M2 = [d.x, d.z], axis = brg(M3, M2), m1 = track(go([m2(0).x, m2(0).z], axis, 2700 * YD), 0, [[-400, 335, 8], [110, 300, 8.5, 0, 90]]), h8 = 81 + 990 * YD / MK18;
  const S8 = point(boat(81), STERN, 0), n = t => { const p = m1(t); return [p.x, p.z]; };
  const w = go(n(50), 245, 800 * YD), z = boat(430), home = f => [mix(w[0], z.x, f), mix(w[1], z.z, f)];
  const kuri = through([[-400, ...go(n(-400), 325, 1000 * YD)], [-170, ...go(n(-170), 290, 850 * YD)], [50, ...w], [110, ...home(.09)], [200, ...home(.34)], [320, ...home(.68)], [400, ...home(.915)], [430, z.x, z.z], [470, ...home(1.12)], [540, ...go(home(1.2), 30, 260 * YD)], [620, ...go(home(1.1), 20, 620 * YD)], [760, ...go(home(.7), 20, 700 * YD)]]);
  ACTS.third = { boat, own: r.own, axis, apart: dist(M3, M2) / YD, M3: brg([s0.x, s0.z], M3), range3: dist([s0.x, s0.z], M3) / YD, range2: dist([0, 0], P) / YD, ships: [
      { id: 'm2', kind: 'amakusa', at: m2, hits: [[r.hits[0], -132], [r.hits[1], -80], [r.hits[2], 55]], fate: d => { const k = smooth(d / 150), v = smooth((d - 110) / 190), w = [-9 * k - 175 * v, 5 * k + 17 * v, -7 * k]; return [w, w]; } },
      { id: 'm3', kind: 'tokiwa', at: m3, hits: [[h6, 10], [h8, -70]], fate: d => { const k = smooth(d / 200), v = smooth((d - 130) / 190), w = [-9 * k - 175 * v, 1.8 * k + 12 * v, 8 * k]; return [w, w]; } },
      { id: 'm1', kind: 'amakusa', at: m1 }, { id: 'kuri', kind: 'kuri', at: kuri }],
    torps: [...r.fire.map((f, i) => torpHit(boat, BOW, f, r.hits[i], m2, [-132, -80, 55][i], -1, [9, 17, 20.5][i])), slow(torpHit(boat, STERN, 62, h6, m3, 10, 1, 19), 1010), slow(torpMiss(boat, STERN, 71, q.course + q.track[1] - 180 + 6.5), 2600), torpHit(boat, STERN, 81, h8, m3, -70, 1, 19)] };
}
