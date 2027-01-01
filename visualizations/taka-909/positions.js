// Where every ship, the submarine and each torpedo are at each second. No drawing here; the frames are engine/maths.js's.
// REC holds what BANG's attack sheets give (NARA 74802831, scan pp. 17-20). The rest is worked out, or assumed where it says so.
const REC = {
  bow: { own: 340, ownKn: 2, course: 90, speed: 7, range: 1400, track: [61, 64, 67, 70], gyro: [351, 354, 357, 0], fire: [0, 8, 16, 24] },
  stern: { own: 349, course: 90, speed: 7, range: 1200, track: [76, 79, 82, 85], gyro: [205, 202, 199, 196], fire: [55, 63, 71, 79] },   // her sheet has 340 again: see the page
};
const MK = 46 * KN, IN = 1200;                                                    // she went below periscope depth twenty minutes before firing: the first clock starts there
{ // ---- 0815 I. Four from the bow at a ship to the north, then four from the stern at one to the south
  const r = REC.bow, q = REC.stern, boat = track([0, 0], 0, [[-400, 296, 2], [-230, r.own, r.ownKn, 0, 130], [25, q.own, 2, 0, 24], [84, 420, 6, 0, 170], [300, 420, 2.5, 0, 120]]);
  // aimed 3 and 1 degrees aft of her middle and 1 and 3 forward, so the middle lies between the second torpedo's course and the third's
  const middle = (end, f, c, range) => { const s = point(boat(f), end, 0); let run = range * YD, o; for (let i = 0; i < 12; i++) { o = placeTarget(s, c, 90, 7, range, f, f + run / MK); run = o.run; } return o.p; };
  const A = middle(BOW, 0, r.own + r.gyro[1] - 360 - .3, r.range), B = middle(STERN, 55, q.own + q.gyro[1] - 360 - .3, q.range);
  const a = track(A, 0, [[-400, 90, 7], [66, 78, 3, 0, 90], [190, -90, 3, 1, 420]]), b = track(B, 55, [[-400, 90, 7], [112, 84, 0, 0, 90]]);
  const when = (end, f, c, m, fwd) => { const s = point(boat(f), end, 0); let t = f + 50; for (let i = 0; i < 40; i++) { const p = m(t); t = f + dist(s, go([p.x, p.z], 90, fwd)) / MK; } return t; };
  const ha = [when(BOW, 8, 0, a, -78), when(BOW, 16, 0, a, 78)], hb = [when(STERN, 63, 0, b, -62), when(STERN, 71, 0, b, 62)];
  const ao = go([0, 0], 100, 2000 * YD), turn = [[140, 40, 8, 0, 130]], on7 = (p, l = []) => track(p, 0, [[-400, 90, 7], ...l]);   // the tanker: BANG was 170 degrees on her port bow. 2,000 yards is ours
  const col = (p, ahead, north) => [p[0] + ahead * YD, p[1] - north * YD];
  const e0 = go([boat(45).x, boat(45).z], 252, 1800 * YD), H = boat(236);         // the escort coming straight at her as she looked round; over her four minutes after firing
  const see = through([[-400, ...go(e0, 262, 1750 * YD)], [-150, ...go(e0, 262, 760 * YD)], [45, ...e0], [150, ...go(e0, 74, 900 * YD)], [236, H.x, H.z], [300, ...go([H.x, H.z], 74, 560 * YD)], [420, ...go([H.x, H.z], 110, 1050 * YD)]]);
  ACTS.fire = { boat, own: r.own, apart: dist(A, B) / YD, south: (B[1] - ao[1]) / YD, ships: [
      { id: 'a', kind: 'aden', at: a, hits: [[ha[0], -78], [ha[1], 78]], fate: 'hurt' }, { id: 'b', kind: 'aden', at: b, hits: [[hb[0], -62], [hb[1], 62]], fate: d => { const k = smooth((d - 9) / 80), y = -150 * smooth((d - 55) / 150); return [[y - 26 * k, -24 * k, 9 * k], [y - 26 * k, 20 * k, -6 * k]]; } }, { id: 'ao', kind: 'bigtanker', at: on7(ao, turn) },
      { id: 'm1', kind: 'maru', at: on7(col(A, 1000, 60), turn) }, { id: 'm2', kind: 'coaster', at: on7(col(A, -950, 0), [[130, -20, 7, 0, 140]]) }, { id: 'm3', kind: 'coaster', at: on7(col(ao, 950, 0), turn) }, { id: 'm4', kind: 'tanker', at: on7(col(A, 500, 1050), turn) }, { id: 'm5', kind: 'maru', at: on7(col(A, -500, 1100), turn) },
      { id: 'cd', kind: 'kaibokan', at: see }, { id: 'e2', kind: 'chidori', at: track(col(ao, -300, -1100), 0, [[-400, 90, 7.5], [120, 270, 15, 0, 110]]) }, { id: 'e3', kind: 'chidori', at: track(col(A, 2300, 500), 0, [[-400, 90, 7], [150, 200, 14, 0, 120]]) }],
    torps: [torpMiss(boat, BOW, 0, r.own + r.gyro[0] - 360), torpHit(boat, BOW, 8, ha[0], a, -78, 1, 24), torpHit(boat, BOW, 16, ha[1], a, 78, 1, 24), torpMiss(boat, BOW, 24, r.own), torpMiss(boat, STERN, 55, q.own + q.gyro[0] - 360), torpHit(boat, STERN, 63, hb[0], b, -62, -1, 24), torpHit(boat, STERN, 71, hb[1], b, 62, -1, 24), torpMiss(boat, STERN, 79, q.own + q.gyro[3] - 360)] };
}
{ // ---- 0755 I. The same ships twenty minutes earlier, straight back along their course: no zigzag is recorded. BANG, below, crosses from the south under two escorts and the tanker
  const F = ACTS.fire, was = id => { const p = F.ships.find(s => s.id === id).at(-400), k = 7 * KN; return { x: p.x - k * (IN - 400), z: p.z }; }, back = id => { const p = was(id); return track([p.x, p.z], 0, [[-400, 90, 7]]); };
  const ao = back('ao'), s0 = ao(0), P = go([s0.x, s0.z], 120, 3000 * YD), end = F.boat(-400), over = 700, lead = F.boat(-500 + 0), O = [ao(over).x + 20, s0.z];
  const boat = through([[-60, ...go(P, 190, 330)], [0, ...P], [330, mix(P[0], O[0], .5), mix(P[1], O[1], .5)], [over, ...O], [800, end.x, end.z], [IN - 330, F.boat(-330).x, F.boat(-330).z], [IN - 260, F.boat(-260).x, F.boat(-260).z]]);
  const b1 = boat(330), n1 = [b1.x, b1.z], c1 = boat(0), start = go([c1.x, c1.z], 296, 2000 * YD), dir1 = brg(start, n1);
  const b2 = boat(640), n2 = go([b2.x, b2.z], b2.h + 180, 600 * YD);
  ACTS.under = { boat, need: dist(P, O) / over / KN, ships: [{ id: 'ao', kind: 'bigtanker', at: ao }, ...['a', 'b', 'm1', 'm2', 'm3', 'm4', 'm5'].map(id => ({ id: id + '0', kind: F.ships.find(s => s.id === id).kind, at: back(id) })),
      { id: 'e1', kind: 'chidori', at: through([[-400, ...go(start, dir1 + 180, 1700 * YD)], [0, ...start], [330, ...n1], [700, ...go(n1, dir1 - 8, 2300 * YD)], [1000, ...go(n1, dir1 - 14, 4100 * YD)]]) },
      { id: 'e2', kind: 'kaibokan', at: track(n2, 640, [[-400, 90, 8]]) }, { id: 'e3', kind: 'chidori', at: back('e3') }], torps: [] };
}
{ // ---- one run of the many between 0819 and about 1250. All of it is ours but the way it was done: two listening while the third ran in
  const boat = track([0, 0], 0, [[-400, 58, 2.4], [74, 102, 2.6, 0, 130]]), D = 126, p = boat(D), n = [p.x, p.z], c = 338, at = yd => go(n, c, yd * YD);
  ACTS.hunt = { boat, D, ships: [{ id: 'run', kind: 'kaibokan', at: through([[-400, ...at(-3500)], [-160, ...at(-2150)], [18, ...at(-900)], [70, ...at(-470)], [D, ...at(0)], [D + 60, ...at(500)], [D + 110, ...at(850)], [D + 175, ...go(at(1130), c + 90, 330 * YD)], [D + 245, ...go(at(900), c + 90, 620 * YD)], [D + 340, ...go(at(480), c + 90, 700 * YD)]]) },
      { id: 'p1', kind: 'chidori', at: track(go(n, 262, 1000 * YD), 0, [[-400, 50, 2.5]]) }, { id: 'p2', kind: 'chidori', at: track(go(n, 58, 1250 * YD), 0, [[-400, 235, 2.5]]) }], torps: [] };
}
{ // ---- 1630 I. BANG alone. The two escorts are put eleven miles off, out of a periscope's sight; which way is ours
  const boat = track([0, 0], 0, [[-400, 75, 2.5]]), n = go([0, 0], 285, 11 * 6076);
  ACTS.end = { boat, ships: [{ id: 'cd', kind: 'kaibokan', at: track(n, 0, [[-400, 20, 6], [40, 80, 6, 0, 200]]) }, { id: 'w15', kind: 'sweeper', at: track(go(n, 200, 420 * YD), 0, [[-400, 16, 6.5], [60, 60, 7, 0, 160]]) }], torps: [] };
}
